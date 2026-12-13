import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { jahresauswertung } from '@/lib/kita/nachweise'
import { belegungAlsCsv } from '@/lib/kita/auswertung'

export const dynamic = 'force-dynamic'

/**
 * §316 Die Belegungsauswertung eines Hauses.
 *
 *   GET /api/kita/auswertung?jahr=2026&locationId=…          die Zahlen
 *   GET /api/kita/auswertung?jahr=2026&locationId=…&format=csv   die Datei
 *
 * WAS SIE ZEIGT
 * Je Monat für das Haus und jede Gruppe: an wie vielen Tagen Betrieb war, wie
 * viele Plätze im Schnitt belegt und wie viele Kinder im Schnitt da waren,
 * die Quote daraus und die Betreuungsstunden. Die Datei enthält dasselbe
 * tageweise — die Aufzeichnung „zur Belegung der Einrichtung" aus §47 Abs. 2
 * SGB VIII.
 *
 * WAS SIE NICHT ZEIGT
 * Kein Kind. Auch nicht mittelbar: Es gibt keine Zeile je Kind und keine
 * Uhrzeit — nur Summen je Gruppe und Tag.
 *
 * WER SIE SIEHT
 * Die Leitung für ihr Haus, die Träger-Ebene für jedes. Eine Fachkraft
 * nicht: Sie hat ihre Gruppe heute im Blick, nicht das Jahr des Hauses.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const p = new URL(req.url).searchParams
  const fehler = (text: string, status = 400) => NextResponse.json({ error: text }, { status })

  const orte = await prisma.location.findMany({
    where: { id: { in: k.standortIds } }, select: { id: true, name: true }, orderBy: { name: 'asc' },
  })
  const locationId = p.get('locationId') ?? orte[0]?.id
  // Ein fremdes Haus und eines, das es nicht gibt, sehen gleich aus.
  if (!locationId || !orte.some(o => o.id === locationId)) return fehler('Standort nicht gefunden', 404)

  const { tag: heute } = jetztImBetrieb()
  const jahrJetzt = Number(heute.slice(0, 4))
  const roh = p.get('jahr') ?? String(jahrJetzt)
  if (!/^\d{4}$/.test(roh)) return fehler('jahr muss eine vierstellige Jahreszahl sein')
  const jahr = Number(roh)
  // Ein künftiges Jahr gibt es noch nicht — und vor 2000 gab es dieses Programm nicht.
  if (jahr < 2000 || jahr > jahrJetzt) return fehler(`Auswerten lässt sich 2000 bis ${jahrJetzt}.`)

  const a = await jahresauswertung(k.customerId, locationId, jahr, heute)

  if (p.get('format') === 'csv') {
    const name = new Map(a.gruppen.map(g => [g.id, g.name]))
    const haus = orte.find(o => o.id === locationId)!.name.replace(/[^A-Za-z0-9ÄÖÜäöüß-]+/g, '-')
    return new NextResponse(belegungAlsCsv(a.tage, id => name.get(id) ?? 'Gruppe entfernt'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        // Der Dateiname ohne Umlaute im einfachen Feld, mit ihnen im erweiterten.
        'Content-Disposition': `attachment; filename="Belegung-${jahr}.csv"; `
          + `filename*=UTF-8''${encodeURIComponent(`Belegung-${haus}-${jahr}.csv`)}`,
        'Cache-Control': 'private, no-store',
      },
    })
  }

  return NextResponse.json({
    jahr, heute, bis: a.bis,
    /** Die Jahre für die Auswahl — das gezeigte ist immer darunter. */
    jahre: await jahreMitZahlen(k.customerId, locationId, jahrJetzt, jahr),
    standorte: orte, locationId,
    gruppen: a.gruppen, monate: a.monate, gesamt: a.gesamt,
  })
}

/**
 * Welche Jahre zur Auswahl stehen: vom ersten Jahr, in dem dieses Haus ein
 * Kind betreut hat oder aus dem noch eine Zahl da ist, bis heute — und
 * immer auch das Jahr, das gerade GEZEIGT wird.
 *
 * Der Zusatz fehlte zuerst. Wer bei einem Träger mit zwei Häusern das ältere
 * im Jahr 2021 ansah und dann auf das Haus wechselte, das es erst seit
 * diesem Jahr gibt, bekam dessen 2021 gezeigt (lauter leere Monate — das
 * stimmt ja) — aber das Auswahlfeld kannte 2021 nicht und zeigte deshalb
 * seinen ersten Eintrag: das laufende Jahr. Über der Tabelle stand
 * „Belegung 2021", im Feld daneben das laufende Jahr.
 */
async function jahreMitZahlen(
  customerId: string, locationId: string, jahrJetzt: number, gezeigt: number,
): Promise<number[]> {
  const [erstesKind, ersteZahl] = await Promise.all([
    prisma.kind.findFirst({
      where: { customerId, locationId }, orderBy: { betreuungVon: 'asc' }, select: { betreuungVon: true },
    }),
    prisma.kitaTagesbelegung.findFirst({
      where: { customerId, locationId }, orderBy: { datum: 'asc' }, select: { datum: true },
    }),
  ])
  const anfaenge = [erstesKind?.betreuungVon, ersteZahl?.datum]
    .filter((t): t is string => !!t).map(t => Number(t.slice(0, 4)))
  const erstes = Math.max(2000, Math.min(jahrJetzt, gezeigt, ...anfaenge))
  const jahre: number[] = []
  for (let j = jahrJetzt; j >= erstes; j--) jahre.push(j)
  return jahre
}
