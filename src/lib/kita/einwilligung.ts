/**
 * §366 Einwilligungen der Sorgeberechtigten — die Regeln, ohne Datenbank.
 *
 * WORUM ES GEHT
 * Für manches braucht eine Einrichtung die Einwilligung der Eltern: das Foto
 * im Gruppenraum, die Sonnencreme, den Ausflug in den Wald. Bis hierher lag
 * das auf Papier — und wer wissen wollte, ob Mia fotografiert werden darf,
 * ging zum Ordner. Jetzt legt die Einrichtung THEMEN an, und
 * Sorgeberechtigte antworten im Elternbereich, für jedes ihrer Kinder
 * einzeln.
 *
 * §1 DAS JA IST EINE UNTERSCHRIFT, DAS NEIN NICHT
 * Eingewilligt wird mit getipptem Namen und dem Kennwort, wie beim festen
 * Heimweg (§356): Der Server schreibt den Satz, unter dem der Name steht —
 * mit dem Titel und dem ganzen Text des Themas, damit der Nachweis lesbar
 * bleibt, auch wenn es das Thema nicht mehr gibt. Nicht einwilligen und
 * widerrufen geht OHNE beides. Art. 7 Abs. 3 DSGVO verlangt, dass der
 * Widerruf so einfach ist wie die Einwilligung; hier ist er einfacher, und
 * das ist die sichere Richtung — wie beim „geht allein" (§356, §3).
 *
 * §2 WAS GILT: JE MENSCH DIE NEUESTE ANTWORT — UND EIN NEIN GENÜGT
 * Je Kind und Thema zählt von jedem Menschen, der HEUTE sorgeberechtigt ist,
 * die neueste Antwort. Eingewilligt ist, wenn mindestens eine:r Ja sagt und
 * niemand Nein. Das Nein des einen hebt das Ja der anderen auf, nicht
 * umgekehrt: Sagt die Mutter Ja und der Vater danach Nein, gilt Nein — und
 * es bleibt dabei, auch wenn die Mutter ihr Ja wiederholt. Im Zweifel gibt
 * es keine Einwilligung.
 *
 * Anders als beim Heimweg, wo die neuere Erklärung die ältere ERSETZT: Dort
 * entscheidet am Ende die Einrichtung, hier niemand mehr. Wer nicht mehr
 * sorgeberechtigt ist, zählt nicht mehr mit — weder mit seinem Ja noch mit
 * seinem Nein. Seine Antworten bleiben als Nachweis liegen.
 *
 * Was das Programm NICHT weiß: ob es weitere Sorgeberechtigte gibt, die
 * keinen Zugang haben, und ob für ein Thema beide einwilligen müssen. Es
 * zeigt, WER geantwortet hat; ob das genügt, entscheidet der Träger.
 *
 * §3 KEINE ÜBERNAHME
 * Die Einrichtung FRAGT (das Thema) — antworten können nur Eltern. Eine
 * Einwilligung gilt, sobald sie erteilt ist, und endet mit dem Widerruf.
 * Niemand in der Einrichtung kann ein Ja eintragen.
 *
 * §4 DER TEXT EINES THEMAS STEHT FEST, SOBALD JEMAND GEANTWORTET HAT
 * Unter einem geänderten Text stünde sonst ein altes Ja. Wer etwas anderes
 * fragen will, beendet das Thema und legt ein neues an; die Eltern werden
 * dann neu gefragt. Bis zur ersten Antwort darf sich der Text ändern —
 * deshalb sagt, wer einwilligt, welchen Text er gelesen hat
 * (`einwilligungsfassung.ts`).
 *
 * §5 EIN BEENDETES THEMA
 * Niemand antwortet mehr, und die Einrichtung stützt sich auf keine Antwort
 * mehr: Der Stand heißt für jedes Kind „wird nicht mehr gefragt". Die
 * Antworten bleiben als Nachweis für die Zeit, in der gefragt wurde.
 */

export const EINWILLIGUNG_TITEL_MAX = 80
export const EINWILLIGUNG_TEXT_MAX = 2000
/** Offene Themen je Haus. Mehr liest niemand — und jede Frage ist eine Bitte an alle Eltern. */
export const EINWILLIGUNG_THEMEN_JE_HAUS = 30
/**
 * So oft lässt sich für ein Kind und ein Thema in 24 Stunden einwilligen —
 * gleich von wem. Das Nein zählt nicht mit und scheitert an keiner Zählung.
 */
export const EINWILLIGUNG_JA_JE_TAG = 5

export const UNTERSCHRIFT_OHNE = 'ohne'

export type Antwort = 'ja' | 'nein'
/** Was für ein Kind und ein Thema gilt (§2). */
export type Stand = 'ja' | 'nein' | 'offen'

export interface Themaeingabe { titel: string; text: string; fuerGruppe: boolean }
export type Themapruefung = { ok: true; wert: Themaeingabe } | { ok: false; text: string }

/**
 * Prüft, was die Einrichtung als Thema anlegt.
 *
 * Der Titel ist eine Zeile; der Text behält seine Absätze (er ist, worin
 * eingewilligt wird, und darf gegliedert sein), aber keine Leerzeilen in
 * Folge und keinen Rand.
 *
 * DIE ANREDE (§367)
 * Diese Sätze liest die Leitung in ihrer Maske. Zuerst standen sie in der
 * Du-Form („Bitte gib dem Thema einen Titel") — die Seiten der Leitung
 * sagen aber überall „Sie", auch in den Sätzen des Servers. Aufgefallen ist
 * es erst, als die Seite dazu entstand: Vorher hatte die Sätze kein Mensch
 * gesehen, und keine Prüfung las sie im Wortlaut. Dasselbe galt für zwei
 * Sätze in `einwilligungsdaten.ts` (dreißig offene Themen; Titel und Text
 * stehen fest).
 */
export function themaPruefen(roh: unknown): Themapruefung {
  const b = (roh && typeof roh === 'object' ? roh : {}) as Record<string, unknown>
  if (typeof b.titel !== 'string' || !b.titel.trim()) {
    return { ok: false, text: 'Bitte geben Sie dem Thema einen Titel — etwa „Fotos im Gruppenraum".' }
  }
  const titel = b.titel.replace(/\s+/g, ' ').trim()
  if (titel.length > EINWILLIGUNG_TITEL_MAX) {
    return { ok: false, text: `Der Titel ist zu lang (höchstens ${EINWILLIGUNG_TITEL_MAX} Zeichen).` }
  }
  if (typeof b.text !== 'string' || !b.text.trim()) {
    return { ok: false, text: 'Bitte schreiben Sie dazu, worin die Eltern einwilligen — das ist der Text, unter den sie ihren Namen setzen.' }
  }
  const text = b.text.replace(/\r\n?/g, '\n').split('\n').map(z => z.replace(/[ \t]+/g, ' ').trim()).join('\n')
    .replace(/\n{3,}/g, '\n\n').trim()
  if (text.length > EINWILLIGUNG_TEXT_MAX) {
    return { ok: false, text: `Der Text ist zu lang (höchstens ${EINWILLIGUNG_TEXT_MAX} Zeichen).` }
  }
  if (b.fuerGruppe !== undefined && typeof b.fuerGruppe !== 'boolean') {
    return { ok: false, text: '„Die Gruppe sieht den Stand" ist ja oder nein.' }
  }
  return { ok: true, wert: { titel, text, fuerGruppe: b.fuerGruppe === true } }
}

export function antwortPruefen(roh: unknown): Antwort | null {
  return roh === 'ja' || roh === 'nein' ? roh : null
}

/**
 * Der Satz, unter dem der Name steht (§1) — beim Nein der Satz, der zur
 * Antwort gelegt wird.
 *
 * Der Server schreibt ihn; die Seite zeigt ihn vorher mit derselben Funktion.
 * `davorJa`: Die neueste Antwort DIESES Menschen war ein Ja — dann ist das
 * Nein ein Widerruf, und so heißt es auch.
 */
export function einwilligungWortlaut(
  vorname: string, thema: { titel: string; text: string }, antwort: Antwort, davorJa = false,
): string {
  const kopf = `Ich erkläre als Sorgeberechtigte:r für ${vorname}`
  if (antwort === 'ja') {
    return `${kopf}: Ich willige ein — „${thema.titel}“.\n\n${thema.text}\n\n`
      + 'Diese Einwilligung ist freiwillig. Ich kann sie jederzeit für die Zukunft widerrufen — hier im '
      + 'Elternbereich oder bei der Einrichtung.'
  }
  return davorJa
    ? `${kopf}: Ich widerrufe meine Einwilligung — „${thema.titel}“. Der Widerruf gilt ab jetzt.`
    : `${kopf}: Ich willige NICHT ein — „${thema.titel}“.`
}

export interface Antwortzeile { userId: string; antwort: Antwort; am: Date }

/**
 * Je Konto die neueste Antwort. Bei gleichem Zeitpunkt gilt die, die in der
 * Liste später steht — die Datenschicht liefert sie nach Zeit und Kennung
 * geordnet.
 */
export function neuesteJeKonto<T extends Antwortzeile>(antworten: readonly T[]): T[] {
  const je = new Map<string, T>()
  for (const a of antworten) {
    const bisher = je.get(a.userId)
    if (!bisher || a.am.getTime() >= bisher.am.getTime()) je.set(a.userId, a)
  }
  return Array.from(je.values())
}

/**
 * Was gilt (§2): Ja, wenn von den Menschen, die heute sorgeberechtigt sind,
 * mindestens eine:r Ja sagt und niemand Nein. Ein Nein genügt für Nein.
 * Antworten von Konten, die nicht (mehr) sorgeberechtigt sind, zählen nicht.
 */
export function einwilligungsstand(antworten: readonly Antwortzeile[], sorgeberechtigt: readonly string[]): Stand {
  const zaehlt = neuesteJeKonto(antworten).filter(a => sorgeberechtigt.includes(a.userId))
  if (zaehlt.some(a => a.antwort === 'nein')) return 'nein'
  return zaehlt.some(a => a.antwort === 'ja') ? 'ja' : 'offen'
}

export function standInWorten(stand: Stand): string {
  return stand === 'ja' ? 'eingewilligt' : stand === 'nein' ? 'nicht eingewilligt' : 'noch keine Antwort'
}

/** Eine Antwort in Worten — für die Auskunft und die Listen. `widerruf`: Davor stand vom selben Menschen ein Ja. */
export function einwilligungInWorten(antwort: string, widerruf = false): string {
  return antwort === 'ja' ? 'eingewilligt' : widerruf ? 'widerrufen' : 'nicht eingewilligt'
}

/**
 * §368 Der Satz, den Eltern nach dem Antworten lesen.
 *
 * Aus der ANTWORT DES SERVERS, nicht aus dem, was die Seite vorher wusste:
 * Was für das Kind gilt, hängt auch an den anderen Sorgeberechtigten (§2) —
 * und ob ein Nein ein Widerruf war, daran, was unter der Sperre als die
 * neueste eigene Antwort dastand. Beides steht erst nach dem Schreiben fest.
 *
 * Ein Ja, nach dem für das Kind trotzdem „nicht eingewilligt" gilt, wird
 * nicht als Erfolg ohne Zusatz gemeldet: Wer „gespeichert" liest und nichts
 * weiter, verlässt sich darauf, dass es nun gilt.
 */
export function gespeichertInWorten(
  vorname: string, titel: string, antwort: Antwort,
  ergebnis: { unveraendert?: unknown; widerruf?: unknown; stand?: unknown },
): string {
  if (ergebnis.unveraendert === true) return `Das war schon Ihre Antwort zu „${titel}“ — es hat sich nichts geändert.`
  if (antwort === 'ja') {
    if (ergebnis.stand === 'ja') return `Ihre Einwilligung ist gespeichert. Für ${vorname} gilt jetzt: eingewilligt — „${titel}“.`
    if (ergebnis.stand === 'nein') {
      return `Ihre Einwilligung ist gespeichert. Für ${vorname} gilt „${titel}“ trotzdem als nicht eingewilligt: `
        + 'Jemand anderes, der sorgeberechtigt ist, hat nicht eingewilligt.'
    }
    // Was gilt, hat der Server nicht gesagt — dann behauptet die Seite es auch nicht.
    return `Ihre Einwilligung ist gespeichert — „${titel}“.`
  }
  return ergebnis.widerruf === true
    ? `Ihr Widerruf ist gespeichert. Für ${vorname} gilt ab jetzt: nicht eingewilligt — „${titel}“.`
    : `Gespeichert: Sie willigen nicht ein. Für ${vorname} gilt: nicht eingewilligt — „${titel}“.`
}

/**
 * Welche Nein eines Kontos ein WIDERRUF sind: die, vor denen vom selben
 * Konto zuletzt ein Ja stand. Erwartet die Antworten EINES Kindes und EINES
 * Themas, nach Zeit geordnet; liefert die Kennungen.
 */
export function widerrufe<T extends { id: string; userId: string; antwort: string }>(antworten: readonly T[]): Set<string> {
  const zuletzt = new Map<string, string>()
  const ids = new Set<string>()
  for (const a of antworten) {
    if (a.antwort === 'nein' && zuletzt.get(a.userId) === 'ja') ids.add(a.id)
    zuletzt.set(a.userId, a.antwort)
  }
  return ids
}

/**
 * §371 Für die Akte des Kindes: ALLE Antworten zu einem Kind und einem
 * Thema, in der Reihenfolge, in der sie kamen — und zu jeder, was sie HEUTE
 * bedeutet.
 *
 *   widerruf  ein Nein desselben Kontos nach seinem Ja (`widerrufe`)
 *   zaehlt    sie ist die neueste ihres Kontos, das Konto ist heute als
 *             sorgeberechtigt eingetragen, und es wird noch geführt
 *             (`gefuehrt`: das Thema ist offen, die Betreuung nicht beendet)
 *
 * Aus genau den Antworten mit `zaehlt` ergibt sich der Stand
 * (`einwilligungsstand`) — die Akte zeigt damit nicht nur, WAS gilt, sondern
 * auch, WORAUS. Alle anderen sind überholt oder stammen von jemandem, der
 * nicht mehr eingetragen ist; sie bleiben als Nachweis stehen.
 */
export function antwortenImVerlauf<T extends Antwortzeile & { id: string }>(
  antworten: readonly T[], sorgeberechtigt: readonly string[], gefuehrt: boolean,
): (T & { widerruf: boolean; zaehlt: boolean })[] {
  const widerrufen = widerrufe(antworten)
  const zaehlen = new Set(gefuehrt
    ? neuesteJeKonto(antworten).filter(a => sorgeberechtigt.includes(a.userId)).map(a => a.id)
    : [])
  return antworten.map(a => ({ ...a, widerruf: widerrufen.has(a.id), zaehlt: zaehlen.has(a.id) }))
}
