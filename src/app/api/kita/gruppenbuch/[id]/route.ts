import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, gruppenzugang, KITA_TEAM } from '@/lib/kita/zugang'
import { freitext } from '@/lib/kita/kinderdaten'
import { GRUPPENBUCH } from '@/lib/kita/gruppenbuch'
import { notizZurueckziehen } from '@/lib/kita/gruppenbuchdaten'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/**
 * §326 Eine Notiz im Gruppenbuch zurückziehen.
 *
 *   DELETE /api/kita/gruppenbuch/<id>   { grund? }
 *
 * ZURÜCKZIEHEN, NICHT LÖSCHEN UND NICHT ÄNDERN
 * Die Zeile bleibt stehen — mit dem, der geschrieben hat, und dem, der
 * zurückgezogen hat —, der Text ist weg. So lässt sich sehen, dass etwas da
 * stand, ohne dass es weiter da steht. Geändert wird nie: Wer etwas anderes
 * sagen will, schreibt eine neue Notiz.
 *
 * WER
 *   Wer geschrieben hat    zehn Minuten lang, ohne Grund — der Tippfehler.
 *                          Im Dienst, in der Gruppe des Dienstes: wie alles,
 *                          was eine Fachkraft im Gruppenbuch tut.
 *   Die Leitung            jederzeit, MIT Grund. Der Grund steht im
 *                          Protokoll, der Text der Notiz nicht.
 * Eine fremde Notiz zieht eine Fachkraft nicht zurück, auch nicht im Dienst.
 *
 * DIE DIENSTBINDUNG GALT HIER ZUERST NICHT. Geprüft war, WER geschrieben hat
 * und wie lange es her ist — nicht, ob die Fachkraft im Dienst ist. Geöffnet
 * hat das nichts: Es ging um die eigene Notiz, zehn Minuten lang, und zu
 * lesen gab es dabei nichts. Aber es war die eine Stelle im Gruppenbuch, an
 * der die Regel „nur im Dienst" nicht galt, und solche Stellen werden später
 * für Absicht gehalten. Gefunden beim Durchlesen, nicht in einer Prüfung.
 */
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k

  const n = await prisma.kitaGruppenbuchnotiz.findFirst({ where: { id: params.id, customerId: k.customerId } })
  // Eine fremde Notiz und eine, die es nicht gibt, sehen gleich aus.
  const nichtDa = fehler('Notiz nicht gefunden', 404)
  if (!n) return nichtDa

  const leitung = k.session.role !== 'employee'
  if (leitung && !k.standortIds.includes(n.locationId)) return nichtDa
  if (!leitung) {
    if (n.verfasstVon !== k.session.userId) return nichtDa
    const z = await gruppenzugang(k, { was: 'Das Gruppenbuch' })
    if (!z.offen) return z.antwort
    // Heute in einer anderen Gruppe im Dienst: Das Buch, in dem die Notiz steht, ist für sie gerade zu.
    if (z.unit.id !== n.unitId) return nichtDa
  }

  if (n.zurueckgezogenAm) return fehler('Diese Notiz ist schon zurückgezogen.', 409, { grund: 'schon_zurueckgezogen' })

  let grund: string | null = null
  if (leitung) {
    const b = await req.json().catch(() => ({})) as Record<string, unknown>
    const g = freitext(b.grund, 300)
    if (!g.ok || !g.wert || g.wert.length < GRUPPENBUCH.grundVon) {
      return fehler('Bitte begründen Sie, warum die Notiz zurückgezogen wird (mindestens fünf Zeichen).')
    }
    grund = g.wert
  } else if (Date.now() - n.verfasstAm.getTime() > GRUPPENBUCH.rueckzugMinuten * 60000) {
    return fehler(
      `Die eigene Notiz lässt sich ${GRUPPENBUCH.rueckzugMinuten} Minuten lang zurückziehen. Danach bitte die Leitung.`,
      409, { grund: 'zu_spaet' })
  }

  // Zwei gleichzeitige Versuche ziehen einmal zurück — der zweite erfährt es.
  if (!(await notizZurueckziehen(n.id, k.session.userId))) {
    return fehler('Diese Notiz ist schon zurückgezogen.', 409, { grund: 'schon_zurueckgezogen' })
  }

  if (leitung) {
    await logAudit({
      userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
      action: 'delete', entityType: 'KitaGruppenbuchnotiz', entityId: n.id, customerId: k.customerId,
      // Der Grund, die Gruppe und der Tag — nicht der Text: Er wurde zurückgezogen, damit er nirgends mehr steht.
      details: { unitId: n.unitId, datum: n.datum, grund },
    })
  }
  return NextResponse.json({ ok: true })
}
