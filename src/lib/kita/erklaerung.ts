import { heimwegwocheInWorten, WOCHENTAG_NAMEN, type Heimweg, type Heimwegart } from './heimweg'

/**
 * §356 Was Sorgeberechtigte im Elternbereich ERKLÄREN — die Regeln, ohne
 * Datenbank.
 *
 * WORUM ES GEHT
 * Bis hierher trug nur die Leitung den festen Heimweg ein, „nach dem, was die
 * Eltern unterschrieben haben" — der Zettel blieb beim Träger. Jetzt reichen
 * die Eltern die Woche selbst ein. Daraus wird nicht von selbst ein Heimweg:
 * Die Einrichtung übernimmt die Erklärung in die Akte oder lehnt sie mit
 * einem Satz ab.
 *
 * §1 WAS HIER „UNTERSCHRIFT" HEISST
 * Der getippte eigene Name unter einem Satz, den der Server schreibt, und
 * dazu noch einmal das Kennwort. Kein gemaltes Namenszeichen: Ein Strich auf
 * dem Telefon sagt weniger darüber, wer erklärt hat, als das Kennwort des
 * Kontos — und wäre ein Bild, das sich nicht prüfen lässt. Die Zeile trägt,
 * WOMIT unterschrieben wurde (`unterschrift`), damit eine andere Art später
 * dazukommen kann, ohne dass die alten Erklärungen umgedeutet werden.
 *
 * §2 DER NAME MUSS DER EIGENE SEIN
 * Er wird mit dem Namen verglichen, unter dem die Einrichtung dieses Konto am
 * Kind führt. Sonst könnte der Vater, an seinem Konto angemeldet, unter dem
 * Namen der Mutter erklären — und in der Akte stünde ihr Name unter etwas,
 * das sie nie gesehen hat.
 *
 * §3 DIE SICHERE RICHTUNG WARTET NICHT
 * Nehmen die Eltern ein „geht allein" zurück, gilt das mit dem Einreichen —
 * wie das Zurücknehmen einer Abholberechtigung (§308). Alles andere (ein
 * neuer Tag, eine andere Uhrzeit, „geht allein" statt „wird abgeholt") wartet
 * auf die Einrichtung. Der Grund ist derselbe wie dort: Wer am Sonntagabend
 * erklärt, dass sein Kind montags nicht mehr allein geht, verlässt sich
 * darauf — auch wenn die Leitung erst am Dienstag ins Programm sieht.
 */

export const ERKLAERUNG_ARTEN = ['heimweg'] as const
export type Erklaerungsart = typeof ERKLAERUNG_ARTEN[number]

export const ERKLAERUNG_STATUS = ['eingereicht', 'uebernommen', 'abgelehnt', 'zurueckgezogen', 'ersetzt'] as const
export type Erklaerungsstatus = typeof ERKLAERUNG_STATUS[number]

/** Womit unterschrieben wurde (§1). */
export const UNTERSCHRIFT_NAME_KENNWORT = 'name_kennwort'

export const ERKLAERUNG_NAME_MAX = 120
export const ERKLAERUNG_GRUND_MAX = 300
/**
 * Mehr Erklärungen nimmt das Programm für ein Kind innerhalb eines Tages
 * nicht an. Jede geht als Nachricht an die anderen Sorgeberechtigten und an
 * die Leitung — ohne Grenze wäre das Einreichen ein Weg, beiden das Postfach
 * zu füllen.
 */
export const ERKLAERUNG_JE_TAG = 5

/** So wird ein Name verglichen: ohne Rand, ohne doppelte Lücken, ohne Groß und Klein. */
export function nameVergleichbar(name: string): string {
  return name.replace(/\s+/g, ' ').trim().toLocaleLowerCase('de-DE')
}

export type Namenspruefung = { ok: true; name: string } | { ok: false; text: string; code: string }

/**
 * Prüft den getippten Namen gegen den, unter dem die Einrichtung das Konto
 * führt (§2). Gespeichert wird der getippte — bereinigt, sonst unverändert.
 */
export function namePruefen(roh: unknown, gefuehrt: string | null): Namenspruefung {
  if (typeof roh !== 'string' || !roh.trim()) {
    return { ok: false, code: 'NAME_FEHLT', text: 'Bitte setzen Sie Ihren Namen unter die Erklärung.' }
  }
  const name = roh.replace(/\s+/g, ' ').trim()
  if (name.length > ERKLAERUNG_NAME_MAX) {
    return { ok: false, code: 'NAME_FEHLT', text: `Der Name ist zu lang (höchstens ${ERKLAERUNG_NAME_MAX} Zeichen).` }
  }
  if (!gefuehrt || nameVergleichbar(name) !== nameVergleichbar(gefuehrt)) {
    return {
      ok: false, code: 'NAME_STIMMT_NICHT',
      text: gefuehrt
        ? `Bitte unterschreiben Sie mit Ihrem Namen, so wie die Einrichtung ihn führt: ${gefuehrt}.`
        : 'Für diesen Zugang ist kein Name eingetragen. Bitte sprechen Sie die Einrichtung an.',
    }
  }
  return { ok: true, name }
}

export type Grundpruefung = { ok: true; grund: string } | { ok: false; text: string }

/** Der Satz, mit dem die Einrichtung ablehnt. Ohne ihn erführen die Eltern nur, DASS — nicht, was fehlt. */
export function grundPruefen(roh: unknown): Grundpruefung {
  const grund = typeof roh === 'string' ? roh.replace(/\s+/g, ' ').trim() : ''
  if (!grund) return { ok: false, text: 'Bitte schreiben Sie den Eltern in einem Satz, warum.' }
  if (grund.length > ERKLAERUNG_GRUND_MAX) {
    return { ok: false, text: `Der Satz ist zu lang (höchstens ${ERKLAERUNG_GRUND_MAX} Zeichen).` }
  }
  return { ok: true, grund }
}

/**
 * Die Wochentage, an denen ein „geht allein" mit dieser Erklärung entfällt
 * (§3): Bisher stand es da, und die Eltern erklären es für diesen Tag nicht
 * mehr. Eine andere Uhrzeit für „allein" zählt NICHT dazu — das Kind geht
 * weiter allein, nur wann, ändert sich erst mit der Übernahme.
 */
export function sofortEntfallend(
  bisher: { wochentag: number; art: string }[], erklaert: { wochentag: number; art: string }[],
): number[] {
  return bisher
    .filter(b => b.art === 'allein')
    .filter(b => !erklaert.some(e => e.wochentag === b.wochentag && e.art === 'allein'))
    .map(b => b.wochentag)
    .sort((a, b) => a - b)
}

/**
 * Der Satz, unter den der Name gesetzt wird.
 *
 * Der Server schreibt ihn aus der geprüften Woche und legt ihn zur Erklärung
 * — die Seite zeigt denselben Satz, weil sie dieselbe Funktion ruft. Käme er
 * von der Seite, ließe sich unter einen Satz etwas anderes legen, als darin
 * steht.
 *
 * Die Hinweise der Tage stehen NICHT im Satz: Sie sind Zusätze für die Gruppe
 * („mit der großen Schwester"), keine Erklärung — und sie liegen beim Inhalt.
 */
export function heimwegWortlaut(vorname: string, woche: { wochentag: number; um: string; art: Heimwegart }[]): string {
  const kopf = `Ich erkläre als Sorgeberechtigte:r für ${vorname}:`
  const schluss = 'Diese Erklärung ersetzt, was bisher als fester Heimweg galt. Sie gilt, sobald die Einrichtung '
    + 'sie übernommen hat — dass ein Tag nicht mehr „allein" heißt, gilt sofort.'
  if (woche.length === 0) {
    return `${kopf} Es soll kein fester Heimweg mehr gelten. ${schluss}`
  }
  const tage = [...woche].sort((a, b) => a.wochentag - b.wochentag)
    .map(h => `${WOCHENTAG_NAMEN[h.wochentag - 1]} ${h.um} Uhr ${h.art === 'allein' ? 'geht allein' : 'wird abgeholt'}`)
    .join('; ')
  return `${kopf} Als fester Heimweg soll gelten — ${tage}. An den übrigen Tagen ist nichts fest vereinbart. ${schluss}`
}

/** Die Woche so, wie sie in der Zeile liegt (vor dem Verschlüsseln). */
export function inhaltAusWoche(woche: Heimweg[]): string {
  return JSON.stringify({ heimweg: woche })
}

/**
 * Liest den Inhalt zurück. Was sich nicht lesen lässt, ist keine Woche —
 * nicht eine leere: „Kein fester Heimweg" ist selbst eine Erklärung, und aus
 * einem Lesefehler darf keine werden.
 */
export function wocheAusInhalt(inhalt: string | null): Heimweg[] | null {
  if (!inhalt) return null
  try {
    const o = JSON.parse(inhalt) as { heimweg?: unknown }
    if (!o || !Array.isArray(o.heimweg)) return null
    return o.heimweg as Heimweg[]
  } catch {
    return null
  }
}

/** Der Stand in Worten — für Eltern und Leitung derselbe. */
export function statusInWorten(status: string): string {
  switch (status) {
    case 'eingereicht': return 'wartet auf die Einrichtung'
    case 'uebernommen': return 'von der Einrichtung übernommen'
    case 'abgelehnt': return 'von der Einrichtung nicht übernommen'
    case 'zurueckgezogen': return 'zurückgezogen'
    case 'ersetzt': return 'durch eine neuere Erklärung ersetzt'
    default: return status
  }
}

/** Eine Erklärung in einer Zeile, für Listen. */
export function erklaerungInWorten(woche: Heimweg[] | null): string {
  if (woche === null) return 'nicht lesbar'
  return woche.length === 0 ? 'kein fester Heimweg' : heimwegwocheInWorten(woche)
}

/**
 * §360 Was sich in der Akte ändert, wenn die Einrichtung eine Erklärung
 * übernimmt — Tag für Tag, BEVOR sie entscheidet.
 *
 * WARUM ES DAS GIBT
 * Übernehmen setzt die erklärte Woche an die Stelle dessen, was dasteht. Die
 * Erklärung allein zeigt nur das Neue; was damit ENTFÄLLT, sieht man erst
 * neben der Akte. Und die eine Richtung, die niemand übersehen darf, soll
 * nicht aus zwei Zeilen herausgelesen werden müssen: `neuAllein` sagt, dass
 * das Kind mit der Übernahme an einem Tag allein gehen dürfte, an dem es das
 * bisher nicht durfte.
 *
 * WIE VERGLICHEN WIRD
 * Wie beim Abdruck der Akte (`heimwegfassung.ts`): Uhrzeit, Art und Hinweis;
 * ein leerer Hinweis ist keiner. Eine Art, die es nicht gibt, gilt als „wird
 * abgeholt" — im Zweifel geht kein Kind allein (wie in der Tagesliste).
 *
 * Gerechnet wird gegen die Akte VON JETZT. Ein „allein", das mit dem
 * Einreichen schon entfallen ist (§3), steht dort nicht mehr — es erscheint
 * hier also nicht als „entfällt"; dafür trägt die Erklärung `sofortEntfallen`.
 */
export type Aenderungsart = 'neu' | 'anders' | 'entfaellt' | 'bleibt'

export interface Heimwegaenderung {
  wochentag: number
  was: Aenderungsart
  /** Was in der Akte steht — `null`: An dem Tag steht dort nichts. */
  vorher: Heimweg | null
  /** Was erklärt ist — `null`: Für den Tag ist nichts erklärt. */
  nachher: Heimweg | null
  /** Mit der Übernahme dürfte das Kind an diesem Tag allein gehen, was es bisher nicht durfte. */
  neuAllein: boolean
  /** Bei „anders": Uhrzeit und Art bleiben, nur der Hinweis für die Gruppe ist ein anderer. */
  nurHinweis: boolean
}

type Vergleichszeile = { wochentag: number; um: string; art: string; hinweis?: string | null }

export function heimwegAenderungen(
  akte: readonly Vergleichszeile[], erklaert: readonly Vergleichszeile[],
): Heimwegaenderung[] {
  const zeile = (z: Vergleichszeile | undefined): Heimweg | null => z
    ? { wochentag: z.wochentag, um: z.um, art: z.art === 'allein' ? 'allein' : 'abholung', hinweis: z.hinweis || null }
    : null
  const tage = Array.from(new Set([...akte, ...erklaert].map(z => z.wochentag))).sort((a, b) => a - b)
  return tage.map(wochentag => {
    const vorher = zeile(akte.find(z => z.wochentag === wochentag))
    const nachher = zeile(erklaert.find(z => z.wochentag === wochentag))
    const zeitUndArtGleich = !!vorher && !!nachher && vorher.um === nachher.um && vorher.art === nachher.art
    const was: Aenderungsart = !vorher ? 'neu' : !nachher ? 'entfaellt'
      : zeitUndArtGleich && vorher.hinweis === nachher.hinweis ? 'bleibt' : 'anders'
    return {
      wochentag, was, vorher, nachher,
      neuAllein: nachher?.art === 'allein' && vorher?.art !== 'allein',
      nurHinweis: was === 'anders' && zeitUndArtGleich,
    }
  })
}

/** Ändert die Übernahme überhaupt etwas an der Akte? */
export function aendertEtwas(aenderungen: readonly Heimwegaenderung[]): boolean {
  return aenderungen.some(a => a.was !== 'bleibt')
}

/**
 * §360 Wo eine Erklärung wartet — für die Übersicht der Leitung. Kind und
 * Zeitpunkt, kein Inhalt und kein Name eines Elternteils: Wer den Inhalt
 * liest, öffnet die Akte dieses Kindes, und so steht es dann im Protokoll.
 */
export interface OffeneErklaerung {
  /** Die Kennung der Erklärung. */
  id: string
  art: string
  kindId: string
  vorname: string
  nachname: string
  locationId: string
  eingereichtAm: string
  /** Mit dem Einreichen ist schon ein „geht allein" entfallen. */
  sofortEntfallen: boolean
}

/**
 * §360 Eine Erklärung, wie die Leitung sie in der Akte sieht.
 *
 * `gefuehrtAls`: unter welchem Namen die Einrichtung den Zugang führt, der
 * erklärt hat — daneben steht der getippte. `null`: Den Zugang gibt es an
 * diesem Kind nicht mehr.
 *
 * `zugang`: eine laufende Nummer je Zugang, der zu diesem Kind erklärt hat
 * (1 für den ersten, 2 für den zweiten …) — NIE die Kennung des Kontos. Sie
 * sagt nur, ob zwei Erklärungen vom selben Zugang stammen: Ersetzt die
 * Erklärung des einen Elternteils die des anderen, soll die Leitung das
 * sehen, bevor sie übernimmt.
 */
export interface ErklaerungFuerLeitung {
  id: string
  kindId: string
  art: string
  status: string
  eingereichtAm: string
  erledigtAm: string | null
  name: string | null
  unterschrift: string
  wortlaut: string | null
  /** `null`: nicht lesbar — nicht dasselbe wie eine leere Woche. */
  woche: Heimweg[] | null
  sofortEntfallen: number[]
  grund: string | null
  gefuehrtAls: string | null
  zugang: number
}

/**
 * §360 Hat vor der offenen Erklärung ein ANDERER Zugang etwas ANDERES erklärt,
 * ohne dass die Einrichtung darüber entschieden hat?
 *
 * WARUM ES DAS GIBT
 * Je Kind wartet höchstens eine Erklärung; eine neue ersetzt die offene (§2).
 * Erklärt die Mutter „Montag allein" und der Vater kurz darauf „Montag wird
 * abgeholt", sieht die Leitung nur noch die des Vaters — und übernähme sie,
 * ohne zu wissen, dass die beiden sich nicht einig sind. Wer die spätere
 * übernimmt, soll das vorher lesen.
 *
 * WIE WEIT ZURÜCK
 * Durch alle Erklärungen, die UNENTSCHIEDEN ersetzt wurden — die Kette direkt
 * vor der offenen. Eine übernommene, abgelehnte oder zurückgezogene beendet
 * sie: Darüber ist entschieden. Nur auf die EINE davor zu sehen reichte nicht:
 * Berichtigt der Vater seine eigene Erklärung noch einmal, stünde direkt
 * davor seine erste — und die der Mutter wäre aus dem Blick, obwohl niemand
 * über sie entschieden hat.
 *
 * Erwartet die Liste, wie die Akte sie liefert: die neueste zuerst. Gibt die
 * jüngste solche Erklärung zurück, sonst `null`. Lässt sich eine der beiden
 * nicht lesen, gilt sie als abweichend — im Zweifel steht der Hinweis da.
 */
export function andereErklaerungDavor<T extends { status: string; zugang: number; woche: Heimweg[] | null }>(
  erklaerungen: readonly T[],
): T | null {
  const i = erklaerungen.findIndex(e => e.status === 'eingereicht')
  if (i < 0) return null
  const offen = erklaerungen[i]
  for (let j = i + 1; j < erklaerungen.length && erklaerungen[j].status === 'ersetzt'; j++) {
    const davor = erklaerungen[j]
    if (davor.zugang === offen.zugang) continue
    if (davor.woche === null || offen.woche === null) return davor
    if (aendertEtwas(heimwegAenderungen(davor.woche, offen.woche))) return davor
  }
  return null
}

/**
 * §361 Eine Erklärung, wie SORGEBERECHTIGTE sie im Elternbereich sehen: mit
 * Inhalt und mit dem Namen, der darunter steht — auch bei der des anderen
 * Elternteils (beide sind sorgeberechtigt für dasselbe Kind). Die Kennung des
 * Kontos geht nicht hinaus; an ihrer Stelle steht, ob es das eigene war.
 */
export interface ErklaerungFuerEltern {
  id: string
  kindId: string
  art: string
  status: string
  eingereichtAm: string
  erledigtAm: string | null
  name: string | null
  unterschrift: string
  wortlaut: string | null
  /** `null`: nicht lesbar — nicht dasselbe wie eine leere Woche. */
  woche: Heimweg[] | null
  sofortEntfallen: number[]
  /** Der Satz, mit dem die Einrichtung abgelehnt hat. */
  grund: string | null
  /** Vom eigenen Zugang eingereicht — nur dann lässt sie sich zurückziehen. */
  vonMir: boolean
}

/** §361 Was `GET /api/eltern/heimweg` je Kind liefert — Route und Seite teilen sich diese Form. */
export interface HeimwegFuerEltern {
  kindId: string
  vorname: string
  /** Der Name, mit dem zu unterschreiben ist (§2) — `null`: Für den Zugang ist keiner eingetragen. */
  meinName: string | null
  /** Was in der Akte gilt. */
  heimweg: { wochentag: number; um: string; art: string; hinweis: string | null }[]
  /** Die EINE Erklärung, die wartet — gleich von wem. */
  offen: ErklaerungFuerEltern | null
  /** Alle anderen, die neueste zuerst. */
  verlauf: ErklaerungFuerEltern[]
}

/** „Montag", „Montag und Mittwoch", „Montag, Mittwoch und Freitag". */
function tageAufgezaehlt(tage: readonly number[]): string {
  const namen = [...tage].sort((a, b) => a - b).map(w => WOCHENTAG_NAMEN[w - 1] ?? `Tag ${w}`)
  return namen.length <= 1 ? namen.join('') : `${namen.slice(0, -1).join(', ')} und ${namen[namen.length - 1]}`
}

/**
 * §361 „Am Montag und Mittwoch geht Mia nicht mehr allein." — der Satz für
 * das, was mit dem Einreichen SOFORT gilt (§3). Er steht an drei Stellen der
 * Elternseite (vor der Unterschrift, in der Bestätigung, bei der wartenden
 * Erklärung) und soll an allen dreien derselbe sein.
 */
export function sofortInWorten(vorname: string, tage: readonly number[]): string {
  return `Am ${tageAufgezaehlt(tage)} geht ${vorname} nicht mehr allein.`
}

/**
 * §361 Von welcher Woche das Formular der Eltern ausgeht.
 *
 * Von der EIGENEN offenen Erklärung, wenn es eine gibt und sie sich lesen
 * lässt: Wer berichtigen will, was er gestern eingereicht hat, soll nicht
 * alles neu eintragen. Sonst von dem, was in der Akte gilt.
 *
 * NICHT von der offenen Erklärung des ANDEREN Zugangs: Was der andere erklärt
 * hat, stünde dann schon in den Feldern, und ein eiliges „Weiter" setzte den
 * eigenen Namen darunter. Wer sie übernehmen will, trägt sie ein.
 */
export function erklaerungAusgang(
  akte: readonly { wochentag: number; um: string; art: string; hinweis?: string | null }[],
  offen: { vonMir: boolean; woche: Heimweg[] | null } | null,
): { von: 'eigene' | 'akte'; woche: Heimweg[] } {
  if (offen?.vonMir && offen.woche !== null) {
    return { von: 'eigene', woche: offen.woche.map(h => ({ ...h, hinweis: h.hinweis || null })) }
  }
  return {
    von: 'akte',
    woche: akte.map(h => ({
      wochentag: h.wochentag, um: h.um, art: h.art === 'allein' ? 'allein' as const : 'abholung' as const,
      hinweis: h.hinweis || null,
    })),
  }
}

/** §361 Eine Zeile des Vergleichs, wie die Eltern ihn vor der Unterschrift sehen. */
export interface ElternAenderung {
  wochentag: number
  text: string
  /** An diesem Tag entfällt ein „geht allein" schon mit dem Einreichen (§3). */
  sofort: boolean
}

/**
 * §361 Was sich mit der Erklärung gegenüber dem ändert, was JETZT gilt — für
 * die Eltern, bevor sie unterschreiben. Nur die Tage, an denen sich etwas
 * ändert.
 *
 * Derselbe Vergleich wie auf der Seite der Leitung (`heimwegAenderungen`),
 * und für „sofort" dieselbe Regel wie beim Einreichen (`sofortEntfallend`):
 * Die Vorschau soll nichts anderes versprechen, als der Server dann tut. Sie
 * bleibt trotzdem eine Vorschau — gerechnet gegen die Akte, wie die Seite sie
 * zuletzt geladen hat. Was wirklich sofort entfallen ist, sagt die Antwort
 * auf das Einreichen (`eingereichtInWorten`).
 */
export function aenderungenFuerEltern(
  akte: readonly { wochentag: number; um: string; art: string; hinweis?: string | null }[],
  erklaert: readonly { wochentag: number; um: string; art: string; hinweis?: string | null }[],
): ElternAenderung[] {
  const sofort = sofortEntfallend([...akte], [...erklaert])
  const wie = (h: Heimweg) => `${h.um} Uhr, ${h.art === 'allein' ? 'geht allein' : 'wird abgeholt'}`
  return heimwegAenderungen(akte, erklaert).filter(a => a.was !== 'bleibt').map(a => ({
    wochentag: a.wochentag,
    sofort: sofort.includes(a.wochentag),
    text: a.was === 'neu' ? `neu: ${wie(a.nachher!)}`
      : a.was === 'entfaellt' ? `entfällt — bisher ${wie(a.vorher!)}`
        : a.nurHinweis ? 'nur der Hinweis für die Gruppe ändert sich'
          : `${wie(a.nachher!)} — bisher ${wie(a.vorher!)}`,
  }))
}

/**
 * §361 Was die Seite der Eltern nach dem Einreichen sagt — aus der ANTWORT
 * des Servers, nicht aus dem, was das Formular vorher angekündigt hat.
 *
 * Die Ankündigung ist gegen die Akte gerechnet, wie die Seite sie geladen
 * hatte. Trägt die Einrichtung in der Zwischenzeit ein „geht allein" ein (oder
 * nimmt eines heraus), entfällt mit dem Einreichen etwas anderes als
 * angekündigt — und die Eltern sollen lesen, was GESCHEHEN ist.
 */
export function eingereichtInWorten(vorname: string, antwort: { sofortEntfallen?: unknown; ersetzt?: unknown }): string {
  const sofort = Array.isArray(antwort.sofortEntfallen)
    ? antwort.sofortEntfallen.filter((w): w is number => typeof w === 'number' && Number.isInteger(w) && w >= 1 && w <= 7)
    : []
  const ersetzt = typeof antwort.ersetzt === 'number' && antwort.ersetzt > 0
    ? ' Die Erklärung, die bisher wartete, ist damit ersetzt.' : ''
  return sofort.length > 0
    ? `Ihre Erklärung ist eingereicht. Schon jetzt gilt: ${sofortInWorten(vorname, sofort)} Alles andere gilt, sobald `
      + `die Einrichtung die Erklärung übernommen hat.${ersetzt}`
    : `Ihre Erklärung ist eingereicht. Sie gilt, sobald die Einrichtung sie übernommen hat — bis dahin gilt, was jetzt `
      + `eingetragen ist.${ersetzt}`
}
