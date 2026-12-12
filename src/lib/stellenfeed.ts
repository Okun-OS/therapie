/**
 * §295 Der Stellenfeed für die Börsen — die Abbildung, ohne Datenbank.
 *
 * ANLASS
 * „Sind wir so weit, dass wir denen einen Testfeed senden können?"
 *
 * Der Feed gibt es seit §148, und er lief. Er ließ aber sechs Angaben weg,
 * die in den Daten längst stehen: Gehalt, Beginn, Befristung, Wochenstunden,
 * Straße und die Beschäftigungsart in der Sprache der Maschinen. Gerade das
 * Gehalt ist keine Kleinigkeit — am Datenmodell steht seit jeher „freiwillig,
 * aber eine Anzeige ohne Zahl wird deutlich seltener angeklickt". Ein
 * Testfeed ohne Gehalt sagt der Börse also das Gegenteil von dem, was wir
 * können.
 *
 * WARUM DAS HIER STEHT UND NICHT IN DER ROUTE
 * Weil eine Abbildung, die man nicht prüfen kann, irgendwann danebengeht,
 * ohne dass es jemand merkt — genau wie §281 bei den Dienstwünschen. Die
 * Route holt die Daten, diese Datei entscheidet, was daraus wird, und
 * `stellenfeed.test.ts` hält jede einzelne Entscheidung fest.
 *
 * WAS BEWUSST NICHT IM FEED STEHT
 *
 *   • ANSPRECHPARTNER UND KONTAKT-E-MAIL. Die Felder gibt es, aber sie
 *     standen bisher ausschließlich in der internen Stellenliste und waren
 *     nie öffentlich. Sie jetzt an drei fremde Portale zu schicken, wäre
 *     eine neue Weitergabe personenbezogener Daten, die niemand entschieden
 *     hat. Beworben wird über unsere Karriereseite — das ist ohnehin der
 *     Weg, der die Zähler aus §292 überhaupt erst füllt.
 *
 *   • EIN ABLAUFDATUM. Es gibt kein Feld „Anzeige läuft bis". Das Ende
 *     einer BEFRISTUNG dafür zu nehmen wäre falsch: Eine Ausbildung bis
 *     2030 stünde dann bis 2030 online. Eine geschlossene Anzeige
 *     verschwindet statt dessen aus dem Feed, und das ist die richtige
 *     Bedeutung — so lesen Börsen einen Feed.
 */

import { anzeigeText, verguetungText, UMFAENGE, UMFANG_SCHEMA, type Umfang } from './recruiting'

/** Was eine Anzeige für den Feed mitbringen muss. */
export interface FeedStelle {
  id: string
  titel: string
  slug: string
  ort?: string | null
  plz?: string | null
  umfang: string
  stundenProWoche?: number | null
  befristung: string
  befristetBis?: string | null
  beginn?: string | null
  beschreibung: string
  aufgaben: string[]
  profil: string[]
  wirBieten: string[]
  verguetungVon?: number | null
  verguetungBis?: number | null
  verguetungZeit: string
  veroeffentlichtAm?: Date | string | null
}

export interface FeedBetrieb {
  name: string
  strasse?: string | null
  plz?: string | null
  ort?: string | null
}

/**
 * Text für XML entschärfen.
 *
 * Nur für Werte, die NICHT in CDATA stehen. Was in CDATA geht, darf die
 * Zeichen behalten — dort ist allein `]]>` gefährlich, und das behandelt
 * `cdata()`.
 */
export function xmlSicher(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Einen Wert in CDATA legen.
 *
 * `]]>` darin würde den Abschnitt vorzeitig beenden und den Rest der Datei
 * zu Markup machen — aus einer Anzeige würde ein kaputter Feed. Der Trick
 * ist, genau an dieser Stelle zu teilen.
 */
export function cdata(text: string): string {
  return `<![CDATA[${String(text).replace(/]]>/g, ']]]]><![CDATA[>')}]]>`
}

/** In das Datumsformat, das die Börsen erwarten: `YYYY-MM-DD hh:mm:ss`. */
export function alsFeedDatum(d: Date | string | null | undefined): string {
  const datum = d ? new Date(d) : new Date()
  if (Number.isNaN(datum.getTime())) return alsFeedDatum(new Date())
  return datum.toISOString().replace('T', ' ').slice(0, 19)
}

/**
 * Die Vertragsart im Klartext.
 *
 * „befristet" allein beantwortet die Frage nicht, die ein Bewerber stellt.
 * Steht ein Enddatum da, gehört es dazu.
 */
export function vertragsart(s: Pick<FeedStelle, 'befristung' | 'befristetBis'>): string {
  if (s.befristung !== 'befristet') return 'unbefristet'
  return s.befristetBis
    ? `befristet bis ${new Date(s.befristetBis).toLocaleDateString('de-DE')}`
    : 'befristet'
}

/**
 * Wann es losgeht.
 *
 * Ein leeres Feld heißt „ab sofort" — so steht es am Datenmodell, und genau
 * das muss auch im Feed stehen. Ein leeres Element wäre für die Börse keine
 * Angabe, und die Anzeige sähe unfertig aus.
 */
export function startText(beginn: string | null | undefined): string {
  if (!beginn) return 'ab sofort'
  const d = new Date(beginn)
  return Number.isNaN(d.getTime()) ? beginn : d.toLocaleDateString('de-DE')
}

/**
 * Eine Anzeige als `<job>`-Block.
 *
 * Die Reihenfolge der Elemente ist die des Indeed-Schemas; die darüber
 * hinausgehenden stehen hinten. Börsen überlesen, was sie nicht kennen —
 * ein Feed mit mehr Angaben ist deshalb nie schlechter als einer mit
 * weniger, nur möglicherweise nicht überall ausgewertet.
 */
export function jobBlock(
  s: FeedStelle, betrieb: FeedBetrieb, anzeigenUrl: string,
): string {
  const zeilen: string[] = [
    `    <title>${cdata(s.titel)}</title>`,
    `    <date>${alsFeedDatum(s.veroeffentlichtAm)}</date>`,
    `    <referencenumber>${xmlSicher(s.id)}</referencenumber>`,
    `    <url>${cdata(anzeigenUrl)}</url>`,
    `    <company>${cdata(betrieb.name)}</company>`,
  ]

  // Die Straße des Betriebs — die Börsen setzen daraus die Karte.
  if (betrieb.strasse) zeilen.push(`    <street>${cdata(betrieb.strasse)}</street>`)
  zeilen.push(`    <city>${cdata(s.ort ?? betrieb.ort ?? '')}</city>`)
  zeilen.push(`    <postalcode>${cdata(s.plz ?? betrieb.plz ?? '')}</postalcode>`)
  zeilen.push('    <country>DE</country>')

  /*
   * Die Beschäftigungsart ZWEIMAL, und das ist Absicht.
   *
   * `<jobtype>` trägt das deutsche Wort („Teilzeit") — das lesen die
   * deutschen Portale und zeigen es an. `<employmenttype>` trägt den Wert
   * aus schema.org („PART_TIME"), den maschinelle Auswertungen erwarten.
   * Eines von beidem wegzulassen hieße, sich für eine Seite zu entscheiden,
   * ohne zu wissen, welche die Börse liest.
   */
  zeilen.push(`    <jobtype>${cdata(UMFAENGE[s.umfang as Umfang] ?? s.umfang)}</jobtype>`)
  zeilen.push(`    <employmenttype>${xmlSicher(UMFANG_SCHEMA[s.umfang as Umfang] ?? 'OTHER')}</employmenttype>`)

  const gehalt = verguetungText(s)
  if (gehalt) zeilen.push(`    <salary>${cdata(gehalt)}</salary>`)
  if (s.stundenProWoche) {
    zeilen.push(`    <hoursperweek>${s.stundenProWoche}</hoursperweek>`)
  }
  zeilen.push(`    <contracttype>${cdata(vertragsart(s))}</contracttype>`)
  zeilen.push(`    <startdate>${cdata(startText(s.beginn))}</startdate>`)
  zeilen.push(`    <description>${cdata(anzeigeText(s))}</description>`)

  return `  <job>\n${zeilen.join('\n')}\n  </job>`
}

/**
 * Der ganze Feed.
 *
 * `referencenumber` ist unsere eigene Stellen-Kennung, und das ist kein
 * Zufall: Die Tracking-Schnittstelle aus §292 ordnet eine Anzeige über
 * `externalOrderNr` unserer Stelle zu. Trägt die Börse die Nummer aus dem
 * Feed dorthin durch, schließt sich der Kreis von selbst — veröffentlicht
 * über den Feed, gemessen über die Schnittstelle, ohne dass jemand von Hand
 * zuordnen muss.
 */
export function stellenFeedXml(
  stellen: FeedStelle[],
  betrieb: FeedBetrieb,
  basis: string,
  kundeSlug: string,
): string {
  const seitenUrl = `${basis}/karriere/${kundeSlug}`
  const bloecke = stellen.map(s => jobBlock(s, betrieb, `${seitenUrl}/${s.slug}`))
  return `<?xml version="1.0" encoding="utf-8"?>
<source>
  <publisher>${cdata(betrieb.name)}</publisher>
  <publisherurl>${cdata(seitenUrl)}</publisherurl>
  <lastBuildDate>${alsFeedDatum(new Date())}</lastBuildDate>
${bloecke.join('\n')}
</source>
`
}
