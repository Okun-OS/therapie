import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, gruppenzugang, zugriffFesthalten, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { istMonat, monatstage } from '@/lib/kita/gruppenbuch'
import { fruehesterTagVon, gruppenbuchMonat } from '@/lib/kita/gruppenbuchdaten'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/**
 * §326 Ein Monat einer Gruppe als Blatt — die Anwesenheitsliste.
 *
 *   GET /api/kita/gruppenbuch/monat?unitId=…&monat=JJJJ-MM
 *
 * Kinder mal Tage: an welchem Tag wer da war, abgemeldet war oder fehlte.
 * Dazu die Notizen des Monats, die noch dastehen.
 *
 * NUR DIE LEITUNG. Ein Monat mit Namen ist kein Blick in die eigene Gruppe
 * mehr, sondern eine Unterlage — die Fachkraft liest im Dienst vierzehn Tage
 * zurück, Tag für Tag (`GET /api/kita/gruppenbuch`).
 *
 * Jeder Abruf steht im Zugriffsprotokoll.
 *
 * WAS DAS BLATT NICHT IST
 * Kein Formular einer Behörde und keine Abrechnung. Es zeigt, was im
 * Gruppenbuch steht — auch das, was darin fehlt: einen Aufenthalt ohne
 * Gehzeit, eine Meldung der Eltern, die nie jemand bestätigt hat.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const p = new URL(req.url).searchParams

  const { tag: heute } = jetztImBetrieb()
  const monat = p.get('monat') || heute.slice(0, 7)
  if (!istMonat(monat)) return fehler('Der Monat muss die Form JJJJ-MM haben.')
  if (monat > heute.slice(0, 7)) return fehler('Dieser Monat hat noch nicht begonnen.')

  const z = await gruppenzugang(k, { unitId: p.get('unitId') })
  if (!z.offen) return z.antwort

  const fruehestens = await fruehesterTagVon(k.customerId, heute)
  const tage = monatstage(monat, heute, fruehestens)
  if (tage.length === 0) {
    return fehler(
      'So weit zurück reicht das Gruppenbuch nicht: Von diesem Monat sind nach Ablauf der Aufbewahrungsfrist nur noch '
      + 'die Zahlen gespeichert — sie stehen unter „Nachweise".',
      409, { grund: 'nur_zahlen', fruehestens })
  }

  const [blatt, ort, kunde] = await Promise.all([
    gruppenbuchMonat(k.customerId, z.unit, tage, heute),
    prisma.location.findUnique({ where: { id: z.unit.locationId }, select: { name: true } }),
    prisma.customer.findUnique({ where: { id: k.customerId }, select: { name: true } }),
  ])
  await zugriffFesthalten(k, 'gruppenbuch', { unitId: z.unit.id })

  return NextResponse.json({
    gruppe: { id: z.unit.id, name: z.unit.name },
    standort: ort?.name ?? '', traeger: kunde?.name ?? null,
    monat, heute, fruehestens,
    // Reicht das Blatt nicht bis zum Monatsende (der laufende Monat) oder beginnt es nicht am Ersten
    // (der Monat, in dem die Aufbewahrungsfrist endet), sagt die Seite das dazu.
    von: tage[0], bis: tage[tage.length - 1],
    erstelltAm: new Date().toISOString(),
    ...blatt,
  })
}
