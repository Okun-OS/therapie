import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireEltern } from '@/lib/kita/elternzugang'
import { kennwortBestaetigen } from '@/lib/kita/elternkennwort'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { namePruefen } from '@/lib/kita/erklaerung'
import { gefuehrterName } from '@/lib/kita/erklaerungsdaten'
import { istFassung } from '@/lib/kita/heimwegfassung'
import { antwortPruefen } from '@/lib/kita/einwilligung'
import { themaFassung } from '@/lib/kita/einwilligungsfassung'
import { TEXT_GEAENDERT, einwilligungAntworten, einwilligungenFuerEltern } from '@/lib/kita/einwilligungsdaten'

export const dynamic = 'force-dynamic'

/**
 * §366 Sorgeberechtigte antworten auf die Themen ihrer Einrichtung.
 *
 *   GET                                               je Kind die offenen Themen: was gilt, was ich geantwortet habe
 *   POST { kindId, themaId, antwort: 'ja', fassung, name, passwort }   einwilligen — mit Unterschrift
 *   POST { kindId, themaId, antwort: 'nein' }                          nicht einwilligen oder widerrufen — ohne
 *
 * §1 DAS JA BRAUCHT NAMEN UND KENNWORT, DAS NEIN NICHT
 * Siehe `einwilligung.ts`, §1. Ein Nein mit mitgeschicktem Kennwort wird
 * angenommen, ohne das Kennwort anzusehen — es kostet keinen Versuch.
 *
 * §2 ERST DIE REGELN, DANN DAS KENNWORT
 * Wie beim Heimweg (§356): Ein Thema, das es nicht gibt oder das beendet
 * ist, und ein falscher Name kosten keinen Versuch. Unter der Sperre wird
 * danach alles noch einmal gelesen — das Vorab-Lesen ist nur für die
 * Reihenfolge der Fehler da.
 *
 * §3 WAS IM PROTOKOLL STEHT
 * DASS geantwortet wurde und zu welchem Thema — nicht, was. Die Antwort
 * liegt bei der Einwilligung selbst.
 *
 * §4 WER EINWILLIGT, SAGT, WELCHEN TEXT ER GELESEN HAT
 * Das Ja kommt mit der Fassung des Themas aus dem GET (`einwilligungsfassung.ts`).
 * Fehlt sie: 400. Steht inzwischen etwas anderes da: 409 — vor dem Namen und
 * vor dem Kennwort, es kostet keinen Versuch. Unter der Sperre wird noch
 * einmal verglichen; DAS ist die Stelle, auf die es ankommt.
 */
export async function GET(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e
  return NextResponse.json({
    kinder: await einwilligungenFuerEltern({ customerId: e.customerId, userId: e.session.userId, kinder: e.kinder }),
  })
}

export async function POST(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string, status = 400, mehr: object = {}) =>
    NextResponse.json({ error: text, ...mehr }, { status })

  // Ein fremdes Kind und eines, das es nicht gibt, sehen gleich aus.
  const eigenes = typeof b.kindId === 'string' ? e.kinder.find(k => k.kindId === b.kindId) : undefined
  if (!eigenes) return fehler('Kind nicht gefunden', 404)
  const antwort = antwortPruefen(b.antwort)
  if (!antwort) return fehler('Bitte wählen Sie: einwilligen oder nicht einwilligen.')

  // Vorab, ohne Sperre — nur damit ein Thema, das es nicht (mehr) gibt, kein Kennwort kostet (§2).
  const kind = await prisma.kind.findFirst({
    where: { id: eigenes.kindId, customerId: e.customerId }, select: { locationId: true },
  })
  const thema = kind && typeof b.themaId === 'string'
    ? await prisma.kitaEinwilligungsthema.findFirst({
      where: { id: b.themaId, customerId: e.customerId, locationId: kind.locationId },
      select: { id: true, beendetAm: true, titel: true, text: true },
    })
    : null
  if (!thema) return fehler('Thema nicht gefunden', 404, { grund: 'nicht_gefunden' })
  if (thema.beendetAm) {
    return fehler('Zu diesem Thema wird nicht mehr gefragt — es ist beendet.', 409, { grund: 'beendet' })
  }

  const gefuehrt = await gefuehrterName(eigenes.kontaktId)
  let name = gefuehrt ?? '(Name nicht lesbar)'
  if (antwort === 'ja') {
    if (!istFassung(b.fassung)) {
      return fehler('Es fehlt, welche Fassung des Themas Sie gelesen haben. Bitte laden Sie die Seite neu.', 400, { code: 'FASSUNG_FEHLT' })
    }
    if (themaFassung(thema) !== b.fassung) return fehler(TEXT_GEAENDERT.text, TEXT_GEAENDERT.status, { grund: TEXT_GEAENDERT.grund })
    const n = namePruefen(b.name, gefuehrt)
    if (!n.ok) return fehler(n.text, 400, { code: n.code })
    const abgewiesen = await kennwortBestaetigen(req, e, b.passwort, {
      entityType: 'KindEinwilligung', wo: 'Einwilligung erteilen',
      bitte: 'Bitte bestätigen Sie die Einwilligung mit Ihrem Kennwort.',
    })
    if (abgewiesen) return abgewiesen
    name = n.name
  }

  const { tag } = jetztImBetrieb()
  const ergebnis = await einwilligungAntworten({
    customerId: e.customerId, kindId: eigenes.kindId, userId: e.session.userId, themaId: thema.id,
    antwort, name, heute: tag, fassung: istFassung(b.fassung) ? b.fassung : undefined,
  })
  if (!ergebnis.ok) return fehler(ergebnis.text, ergebnis.status, { grund: ergebnis.grund })

  if (ergebnis.id) {
    await logAudit({
      userId: e.session.userId, userEmail: e.session.email, userRole: e.session.role,
      action: 'create', entityType: 'KindEinwilligung', entityId: ergebnis.id, customerId: e.customerId,
      details: { themaId: ergebnis.thema.id },
    })
  }
  return NextResponse.json({
    ok: true, id: ergebnis.id, unveraendert: ergebnis.unveraendert, widerruf: ergebnis.widerruf, stand: ergebnis.stand,
  }, { status: ergebnis.unveraendert ? 200 : 201 })
}
