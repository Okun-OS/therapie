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
