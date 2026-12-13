import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, zugriffFesthalten, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { istMonat, monatstage } from '@/lib/kita/gruppenbuch'
import { fruehesterTagVon } from '@/lib/kita/gruppenbuchdaten'
import { hausabgleich } from '@/lib/kita/kinderverlaufdaten'
import { ABGLEICH } from '@/lib/kita/betreuungszeit'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/**
 * §327 Der Abgleich mit den Betreuungszeiten — ein Haus, ein Monat.
 *
 *   GET /api/kita/abgleich?locationId=…&monat=JJJJ-MM
 *
 * Die Kinder, die an mindestens einem Tag des Monats länger da waren, als für
 * den Tag vereinbart war (über die Toleranz hinaus) — mit der Zahl dieser
 * Tage und den Minuten darüber. Dazu, was die Liste NICHT sagen kann: für wie
 * viele Kinder keine Zeiten eingetragen sind und an wie vielen Tagen eine
 * Gehzeit fehlt.
 *
 * NUR DIE LEITUNG, für ihr Haus; die Träger-Ebene für jedes. Jeder Abruf
 * steht im Zugriffsprotokoll: Die Liste nennt Kinder beim Namen.
 *
 * WAS SIE NICHT IST
 * Keine Abrechnung und keine Meldung an ein Amt. Sie sagt, wo die Akte und
 * der Alltag auseinanderliegen — ob daraus ein Gespräch mit den Eltern wird
 * oder eine Änderung der Betreuungszeit, entscheidet die Leitung.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const p = new URL(req.url).searchParams

  const orte = await prisma.location.findMany({
    where: { id: { in: k.standortIds } }, select: { id: true, name: true }, orderBy: { name: 'asc' },
  })
  const locationId = p.get('locationId') || orte[0]?.id
  // Ein fremdes Haus und eines, das es nicht gibt, sehen gleich aus.
  if (!locationId || !orte.some(o => o.id === locationId)) return fehler('Standort nicht gefunden', 404)

  const { tag: heute } = jetztImBetrieb()
  const monat = p.get('monat') || heute.slice(0, 7)
  if (!istMonat(monat)) return fehler('Der Monat muss die Form JJJJ-MM haben.')
  if (monat > heute.slice(0, 7)) return fehler('Dieser Monat hat noch nicht begonnen.')

  const fruehestens = await fruehesterTagVon(k.customerId, heute)
  const tage = monatstage(monat, heute, fruehestens)
  if (tage.length === 0) {
    return fehler(
      'So weit zurück reicht der Abgleich nicht: Von diesem Monat sind nach Ablauf der Aufbewahrungsfrist nur noch '
      + 'die Zahlen des Hauses gespeichert, keine Anwesenheit einzelner Kinder.',
      409, { grund: 'nur_zahlen', fruehestens })
  }

  const abgleich = await hausabgleich(k.customerId, locationId, tage)
  await zugriffFesthalten(k, 'abgleich')

  return NextResponse.json({
    standorte: orte, locationId,
    monat, heute, fruehestens,
    von: tage[0], bis: tage[tage.length - 1],
    toleranzMinuten: ABGLEICH.toleranzMinuten,
    ...abgleich,
  })
}
