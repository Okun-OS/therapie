import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { istTag, tageZwischen } from '@/lib/kita/auswertung'
import { abgleichen, wochentagVon, type Tagesbedarf } from '@/lib/kita/bedarf'
import { bedarfDesHauses, diensteDesHauses, istUnterwegs } from '@/lib/kita/personalbedarf'

export const dynamic = 'force-dynamic'

/** Länger als sechs Wochen plant niemand auf einen Blick — und es bleibt eine Anfrage, kein Bericht. */
const HOECHSTENS_TAGE = 42

const tagPlus = (tag: string, n: number) =>
  new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
/** Der Montag der Woche, in der dieser Tag liegt. */
const montagVon = (tag: string) => tagPlus(tag, 1 - wochentagVon(tag))

/**
 * §322 Der Personalbedarf eines Hauses: erwartet, gebraucht, eingeteilt.
 *
 *   GET /api/kita/bedarf?locationId=…&von=JJJJ-MM-TT&bis=JJJJ-MM-TT
 *
 * Ohne `von`: die laufende Woche, ab Montag. Ohne `bis`: sieben Tage ab `von`.
 *
 * WAS SIE ZEIGT
 * Je Tag und Gruppe: wie viele Kinder erwartet werden (aus Verträgen,
 * vereinbarten Betreuungszeiten und Abmeldungen), wie viele Fachkräfte das
 * nach der Besetzungsregel des Hauses braucht, wie viele im Dienstplan für
 * die Gruppe eingeteilt sind — und wann am Tag jemand fehlt.
 *
 * WAS SIE NICHT ZEIGT
 * Kein Kind. Nur Zahlen je Gruppe und Tag — auch „abgemeldet: 1" nennt
 * niemanden. Und sie zeigt, was VEREINBART ist, nicht was war: Wer wirklich
 * da war, steht in den Nachweisen.
 *
 * `geplant` je Tag sagt, ob es für den Tag überhaupt schon einen Dienstplan
 * gibt. Die Zahlen daneben bleiben ehrlich (niemand eingeteilt heißt: es
 * fehlen alle) — aber die Seite kann damit „noch nicht geplant" von „zu
 * knapp geplant" unterscheiden.
 *
 * OHNE REGEL
 * Ist für das Haus keine Besetzungsregel eingestellt, kommt `regel: null` und
 * eine leere Liste — kein Bedarf von 0. Die Seite sagt dann, dass etwas
 * einzustellen ist, statt zu behaupten, es werde niemand gebraucht.
 *
 * WER SIE SIEHT
 * Die Leitung für ihr Haus, die Träger-Ebene für jedes. Eine Fachkraft nicht.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const p = new URL(req.url).searchParams
  const fehler = (text: string, status = 400) => NextResponse.json({ error: text }, { status })

  const orte = await prisma.location.findMany({
    where: { id: { in: k.standortIds } }, select: { id: true, name: true, state: true }, orderBy: { name: 'asc' },
  })
  const locationId = p.get('locationId') ?? orte[0]?.id
  const ort = orte.find(o => o.id === locationId)
  // Ein fremdes Haus und eines, das es nicht gibt, sehen gleich aus.
  if (!ort) return fehler('Standort nicht gefunden', 404)

  const { tag: heute } = jetztImBetrieb()
  const von = p.get('von') ?? montagVon(heute)
  if (!istTag(von)) return fehler('von muss ein Datum in der Form JJJJ-MM-TT sein.')
  const bis = p.get('bis') ?? tagPlus(von, 6)
  if (!istTag(bis)) return fehler('bis muss ein Datum in der Form JJJJ-MM-TT sein.')
  if (bis < von) return fehler('Der Zeitraum endet vor seinem Beginn.')
  const tage = tageZwischen(von, bis)
  if (tage.length > HOECHSTENS_TAGE) return fehler(`Höchstens ${HOECHSTENS_TAGE} Tage auf einmal.`)

  const [haus, dienste] = await Promise.all([
    bedarfDesHauses(k.customerId, ort.id, von, bis),
    diensteDesHauses(ort.id, von, bis),
  ])
  const jeTagUndGruppe = new Map<string, Tagesbedarf>(haus.tage.map(t => [`${t.datum}|${t.unitId}`, t]))

  return NextResponse.json({
    heute, von, bis,
    standorte: orte.map(o => ({ id: o.id, name: o.name })),
    locationId: ort.id,
    regel: haus.regel,
    darfEinstellen: k.traeger,
    gruppen: haus.gruppen.map(g => ({ id: g.id, name: g.name })),
    tage: !haus.regel ? [] : tage.map(datum => {
      const geschlossen = haus.ohneBetrieb[datum]
      if (geschlossen) {
        return {
          // Ein Feiertag oder eine Schließzeit des Hauses — mit dem Namen.
          datum, wochentag: wochentagVon(datum), geschlossen,
          geplant: dienste.tageMitPlan.has(datum),
          ohneGruppe: 0, gruppen: [], haus: { erwartet: 0, bedarf: 0, eingeteilt: 0, fehlt: 0 },
        }
      }
      const gruppen = haus.gruppen.map(g => {
        const t = jeTagUndGruppe.get(`${datum}|${g.id}`)!
        const unterwegs = istUnterwegs(g, datum)
        const a = abgleichen(t, dienste.jeGruppe.get(`${datum}|${g.id}`) ?? [])
        return {
          unitId: g.id, unterwegs,
          erwartet: t.erwartet, abgemeldet: t.abgemeldet, ohneZeit: t.ohneZeit, ohneGeburtsdatum: t.ohneGeburtsdatum,
          spitze: t.spitze, bedarf: t.bedarf, von: t.von, bis: t.bis, verlauf: t.verlauf,
          eingeteilt: a.eingeteilt,
          // Eine Gruppe, die unterwegs ist, hat keine Lücke: Wer mitfährt,
          // regelt die Fahrt, nicht der Dienstplan des Hauses (§182).
          fehlt: unterwegs ? 0 : a.fehlt,
          luecken: unterwegs ? [] : a.luecken,
        }
      })
      const summe = (feld: 'erwartet' | 'bedarf' | 'eingeteilt' | 'fehlt') => gruppen.reduce((s, g) => s + g[feld], 0)
      return {
        datum, wochentag: wochentagVon(datum), geschlossen: null,
        // Gibt es für den Tag überhaupt schon einen Dienstplan? Ohne einen
        // ist „fehlt" keine Lücke, sondern ein leeres Blatt.
        geplant: dienste.tageMitPlan.has(datum),
        ohneGruppe: haus.ohneGruppe[datum] ?? 0, gruppen,
        haus: { erwartet: summe('erwartet'), bedarf: summe('bedarf'), eingeteilt: summe('eingeteilt'), fehlt: summe('fehlt') },
      }
    }),
  })
}
