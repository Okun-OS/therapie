import { NextRequest, NextResponse } from 'next/server'
import { requireKita, gruppenzugang, KITA_TEAM } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { logAudit } from '@/lib/audit'
import { VORFALL, fuerGruppeSichtbar, rueckzugErlaubt, rueckzugPruefen } from '@/lib/kita/vorfall'
import { vorfallHolen, vorfallZurueckziehen } from '@/lib/kita/vorfalldaten'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/**
 * §395 Einen Eintrag im Verbandbuch zurückziehen.
 *
 *   POST /api/kita/vorfaelle/[id]/zurueckziehen  { grund, notausgang? }
 *
 * WOFÜR
 * Für den Eintrag, der beim falschen Kind steht (zwei Kinder heißen Mia), oder
 * der doppelt geschrieben wurde. Er ist dann ein falsches Datum über ein Kind
 * und muss dort weg — und ein Verbandbuch radiert trotzdem nicht: Die Zeile
 * bleibt, mit Zeitpunkt, Konto und Begründung; der Inhalt und die Nachträge
 * gehen (`vorfallZurueckziehen`). Der richtige Eintrag wird danach neu
 * geschrieben.
 *
 * WER
 * Die Leitung jeden Eintrag ihrer Häuser, jederzeit. Wer ihn geschrieben hat,
 * in der ersten halben Stunde (`rueckzugErlaubt`) — und nur, solange sie ihn
 * sieht: im Dienst, in ihrer Gruppe. Für die Fachkraft wird ZUERST der Dienst
 * geprüft und erst dann der Eintrag angefasst; was sie nicht sieht, ist für
 * sie „nicht gefunden".
 *
 * OHNE BEGRÜNDUNG GEHT ES NICHT, und es geht einmal. Jedes Zurückziehen steht
 * im Änderungsprotokoll — ohne die Begründung, die liegt verschlüsselt am
 * Eintrag.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k
  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const { tag: heute } = jetztImBetrieb()
  const leitung = k.session.role !== 'employee'
  const nichtDa = () => fehler('Eintrag nicht gefunden', 404)

  let eigeneGruppe: string | null = null
  if (!leitung) {
    const z = await gruppenzugang(k, { notausgang: b.notausgang === true, was: 'Das Verbandbuch der Gruppe' })
    if (!z.offen) return z.antwort
    eigeneGruppe = z.unit.id
  }

  const v = await vorfallHolen(k.customerId, params.id)
  if (!v) return nichtDa()
  if (leitung) {
    if (!k.standortIds.includes(v.locationId)) return nichtDa()
  } else if (v.unitId !== eigeneGruppe
    || !fuerGruppeSichtbar({ datum: v.datum, elternInformiert: v.elternInformiertAm !== null, zurueckgezogen: v.zurueckgezogenAm !== null }, heute)) {
    return nichtDa()
  }

  if (!rueckzugErlaubt({ leitung, eigen: v.eingetragenVon === k.session.userId, eingetragenAm: v.eingetragenAm, jetzt: new Date() })) {
    return fehler(
      `Zurückziehen kann, wer den Eintrag geschrieben hat, in den ersten ${VORFALL.rueckzugMinuten} Minuten — danach die Leitung. `
      + 'Was zu ergänzen ist, lässt sich als Nachtrag dazuschreiben.',
      403, { grund: 'nicht_mehr' })
  }
  const g = rueckzugPruefen(b.grund)
  if (!g.ok) return fehler(g.text, 400, { feld: 'grund' })

  const r = await vorfallZurueckziehen({ customerId: k.customerId, id: v.id, von: k.session.userId, grund: g.grund })
  // Ob er schon zurückgezogen ist, wird an EINER Stelle nachgesehen: beim Schreiben, unter der Sperre der Zeile.
  if (!r.ok) {
    return r.grund === 'weg' ? nichtDa() : fehler('Dieser Eintrag ist schon zurückgezogen.', 409, { grund: 'schon_zurueckgezogen' })
  }

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KindVorfall', entityId: v.id, customerId: k.customerId,
    details: { art: 'zurueckgezogen', nachtraegeEntfernt: r.nachtraegeEntfernt },
  })
  return NextResponse.json({ ok: true, nachtraegeEntfernt: r.nachtraegeEntfernt })
}
