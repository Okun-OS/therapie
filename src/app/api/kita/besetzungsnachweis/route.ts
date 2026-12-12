import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { besetzungsnachweis, type Nachweistag } from '@/lib/kita/personalbedarf'
import { zeitraumZumRueckblick } from '@/lib/kita/bedarf'

export const dynamic = 'force-dynamic'

/**
 * Eingehalten heißt: zu KEINER Zeit weniger da als gebraucht. Ein Urteil gibt
 * es nur, wenn es etwas zu vergleichen gibt — eine Zeitbuchung an dem Tag im
 * Haus UND einen Verlauf des Tages. Sonst `null`, mit dem Grund.
 */
function urteil(t: Nachweistag): { eingehalten: boolean | null; offenWeil: 'keine-zeitbuchung' | 'keine-gehzeit' | null } {
  if (!t.gestempelt) return { eingehalten: null, offenWeil: 'keine-zeitbuchung' }
  if (t.von === null) return { eingehalten: null, offenWeil: 'keine-gehzeit' }
  return { eingehalten: t.fehlt === 0 && t.luecken.length === 0, offenWeil: null }
}

/**
 * §324 Die Besetzung im Rückblick: an welchen Tagen sie eingehalten war.
 *
 *   GET /api/kita/besetzungsnachweis?locationId=…&monat=JJJJ-MM
 *
 * WAS SIE ZEIGT
 * Je Gruppe und Tag eines Monats: wie viele Kinder da waren (bestätigt), wie
 * viele Fachkräfte das nach der Besetzungsregel des Hauses gebraucht hat, wie
 * viele eingestempelt waren — und wann am Tag weniger da waren als gebraucht.
 * Dazu je Gruppe die Summe: an wie vielen Tagen eingehalten, an wie vielen
 * nicht.
 *
 * BIS GESTERN
 * Der laufende Tag ist nicht dabei: Solange Kinder da sind und Kräfte
 * eingestempelt, ist er nicht fertig — „heute nicht eingehalten" wäre um
 * zehn Uhr eine Behauptung über den Nachmittag.
 *
 * OHNE STEMPELUHR KEIN URTEIL
 * Gibt es an einem Tag im ganzen Haus keine einzige Zeitbuchung, steht bei
 * „eingehalten" nichts (`null`) — nicht „nein". Kinder waren da, also war
 * jemand da; dass niemand gestempelt hat, heißt nicht, dass niemand da war.
 * Zuerst galt das nur für einen Monat GANZ ohne Zeitbuchungen: Ein Haus, das
 * die Zeiterfassung am 15. einführt, hätte für den 1. bis 14. an jedem Tag
 * „nicht eingehalten — niemand eingestempelt" gelesen.
 *
 * OHNE GEHZEIT AUCH KEINES
 * Ist an einem Tag für KEIN Kind der Gruppe eine Gehzeit eingetragen, weiß
 * niemand, wann wie viele Kinder da waren — der Tag hat keinen Verlauf
 * (`von: null`). Zuerst hieß so ein Tag „eingehalten", sobald irgendwann am
 * Tag genug Kräfte gestempelt hatten: Eine Kraft von 8 bis 10 hätte einen
 * Tag bescheinigt, an dem die Kinder bis 16 Uhr da waren. Ein Nachweis darf
 * eher einen Tag offen lassen als eine Besetzung bescheinigen, die es so
 * vielleicht nicht gab — auch dieser Tag bekommt `null`.
 *
 * WAS FESTSTEHT (§325)
 * Der laufende und der vergangene Monat werden gerechnet; alles davor ist
 * festgeschrieben und wird nur noch gelesen (`fest: true`, `festBis`). Sonst
 * zeigte der Nachweis andere Zahlen, sobald die Zeitbuchungen eines
 * ausgeschiedenen Beschäftigten gesperrt oder alte Aufenthalte ausgedünnt
 * werden. Diese Adresse zieht den Stand des Hauses vor dem Lesen nach — sie
 * LIEST also nicht nur: Beim ersten Aufruf nach einem Monatswechsel schreibt
 * sie die Zahlen des Monats fest, der gerade aus dem Fenster gefallen ist.
 *
 * WAS SIE NICHT ZEIGT
 * Kein Kind und keinen Beschäftigten: nur Zahlen je Gruppe und Uhrzeit. Wer
 * wann gestempelt hat, steht in der Zeiterfassung und gehört nicht hierher.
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
    where: { id: { in: k.standortIds } }, select: { id: true, name: true }, orderBy: { name: 'asc' },
  })
  const locationId = p.get('locationId') ?? orte[0]?.id
  const ort = orte.find(o => o.id === locationId)
  // Ein fremdes Haus und eines, das es nicht gibt, sehen gleich aus.
  if (!ort) return fehler('Standort nicht gefunden', 404)

  const { tag: heute } = jetztImBetrieb()
  const monat = p.get('monat') ?? heute.slice(0, 7)
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monat)) return fehler('monat muss die Form JJJJ-MM haben.')
  if (monat < '2000-01' || monat > heute.slice(0, 7)) {
    return fehler(`Zurückblicken lässt sich von 2000-01 bis ${heute.slice(0, 7)}.`)
  }

  const { von, bis } = zeitraumZumRueckblick(monat, heute)
  // Am Ersten eines Monats ist in ihm noch kein Tag abgeschlossen (`bis: null`): Dann gibt es nichts zu lesen.
  const n = await besetzungsnachweis(k.customerId, ort.id, von, bis ?? '', heute)
  const tage = n.tage.map(t => ({
    datum: t.datum, unitId: t.unitId, fest: t.fest,
    anwesend: t.anwesend, spitze: t.spitze, bedarf: t.bedarf, von: t.von, bis: t.bis,
    kraefte: t.kraefte, fehlt: t.fehlt, luecken: t.luecken,
    ohneGehzeit: t.ohneGehzeit, ohneGeburtsdatum: t.ohneGeburtsdatum, ohneAusstempeln: t.ohneAusstempeln,
    ...urteil(t),
  }))

  // Gruppen, die es nicht mehr gibt, deren Tage aber feststehen: unter ihrem Namen von damals.
  const gruppen = [
    ...n.gruppen.map(g => ({ id: g.id, name: g.name, aufgeloest: false })),
    ...n.ehemalige.map(g => ({ id: g.id, name: g.name, aufgeloest: true })),
  ]

  return NextResponse.json({
    monat, heute, von, bis,
    standorte: orte, locationId: ort.id,
    regel: n.regel,
    gruppen,
    festBis: n.festBis,
    mitAndererRegel: n.mitAndererRegel,
    mitStempeln: n.mitStempeln,
    ohneZuordnung: n.ohneZuordnung,
    ohneGruppe: n.ohneGruppe,
    nurZahlen: n.nurZahlen,
    tage,
    summe: gruppen.map(g => {
      const eigene = tage.filter(t => t.unitId === g.id)
      return {
        unitId: g.id,
        tage: eigene.length,
        // Drei Antworten, nicht zwei: `!t.eingehalten` hätte jeden Tag ohne Urteil zu „nicht eingehalten" gezählt.
        eingehalten: n.mitStempeln ? eigene.filter(t => t.eingehalten === true).length : null,
        nichtEingehalten: n.mitStempeln ? eigene.filter(t => t.eingehalten === false).length : null,
        ohneUrteil: eigene.filter(t => t.eingehalten === null).length,
      }
    }),
  })
}
