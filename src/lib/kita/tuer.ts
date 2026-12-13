import { tagIn, uhrzeitIn } from '../zeitzone'

/**
 * §311–§313 Die Tür: das Schild und die Uhrzeit des Tippens. Reine Rechnung,
 * ohne Datenbank.
 */

// ── Die Kennung eines Türschilds ───────────────────────────────────────────

/**
 * So sieht die Kennung in der Adresse eines Schilds aus (`/t/<kennung>`):
 * 22 Zeichen aus dem URL-sicheren Alphabet — 16 zufällige Bytes.
 *
 * Geprüft wird die FORM, bevor irgendetwas nachgeschlagen wird: Was nicht so
 * aussieht, ist kein Schild, und dafür braucht es keine Anfrage an die
 * Datenbank.
 */
const KENNUNG = /^[A-Za-z0-9_-]{22}$/

export function istTuerkennung(wert: unknown): wert is string {
  return typeof wert === 'string' && KENNUNG.test(wert)
}

/** Die Adresse, die auf dem Aufkleber und im QR-Code steht. */
export function tueradresse(basis: string, kennung: string): string {
  return `${basis.replace(/\/+$/, '')}/t/${kennung}`
}

// ── Die Uhrzeit einer Meldung ──────────────────────────────────────────────

/** So viel darf die Uhr eines Telefons vorgehen, ohne dass es auffällt. */
export const UHREN_TOLERANZ_MINUTEN = 2

export type Tippzeit =
  /** `nachgereicht`: Die Meldung ist nicht von jetzt, sondern von vorhin. */
  | { ok: true; uhrzeit: string; nachgereicht: boolean }
  /** `grund`: `unlesbar` — kein Zeitpunkt; `nicht_heute` — von einem anderen Tag. */
  | { ok: false; grund: 'unlesbar' | 'nicht_heute'; text: string }

/**
 * §313 Welche Uhrzeit gilt für eine Meldung der Eltern?
 *
 * Kein Netz an der Tür ist der Normalfall, nicht die Ausnahme — das WLAN
 * einer Kita reicht selten bis in die Garderobe. Die Meldung wird dann auf
 * dem Telefon gemerkt und nachgereicht, sobald es wieder Netz hat. Gelten
 * muss dabei die Uhrzeit des TIPPENS: Wer um 7:42 an der Tür stand und
 * dessen Telefon um 8:15 im Büro wieder Netz findet, hat sein Kind um 7:42
 * gebracht.
 *
 * DREI FÄLLE
 *
 *   ohne Angabe            es gilt jetzt
 *   von heute, vergangen   es gilt die Uhrzeit des Tippens
 *   aus der Zukunft        es gilt jetzt — die Uhr des Telefons geht vor,
 *                          oder jemand hat an ihr gedreht. Beides ändert
 *                          nichts daran, dass die Meldung JETZT ankommt.
 *
 * UND EINER, DER ABGEWIESEN WIRD
 * Eine Meldung von GESTERN. „Mia ist da" von gestern Morgen, heute
 * nachgereicht, ist für die Liste von heute falsch und für die von gestern
 * zu spät — bestätigen kann sie niemand mehr. Sie wird nicht stillschweigend
 * zu einer Meldung von heute umgedeutet, sondern mit Begründung abgewiesen;
 * vergangene Tage berichtigt die Leitung, damit es jemand ansieht.
 *
 * Bestätigen muss die Gruppe in jedem Fall. Die mitgeschickte Uhrzeit
 * entscheidet also nie darüber, OB ein Kind als anwesend gilt — nur darüber,
 * welche Uhrzeit dabei steht.
 */
export function tippzeit(getipptAm: unknown, jetzt: Date = new Date()): Tippzeit {
  const uhrJetzt = uhrzeitIn(jetzt)
  if (getipptAm === undefined || getipptAm === null || getipptAm === '') {
    return { ok: true, uhrzeit: uhrJetzt, nachgereicht: false }
  }
  if (typeof getipptAm !== 'string') {
    return { ok: false, grund: 'unlesbar', text: 'Der Zeitpunkt der Meldung ist unlesbar.' }
  }
  const wert = new Date(getipptAm)
  if (Number.isNaN(wert.getTime())) {
    return { ok: false, grund: 'unlesbar', text: 'Der Zeitpunkt der Meldung ist unlesbar.' }
  }

  const minutenVoraus = (wert.getTime() - jetzt.getTime()) / 60000
  if (minutenVoraus > UHREN_TOLERANZ_MINUTEN) {
    return { ok: true, uhrzeit: uhrJetzt, nachgereicht: false }
  }

  if (tagIn(wert) !== tagIn(jetzt)) {
    return {
      ok: false,
      grund: 'nicht_heute',
      text: 'Diese Meldung stammt nicht von heute und wird nicht mehr '
        + 'übernommen. Bitte sagen Sie in der Einrichtung Bescheid.',
    }
  }

  const uhr = uhrzeitIn(wert)
  return {
    ok: true,
    // Innerhalb der Toleranz kann die Uhr des Telefons eine Minute vorgehen —
    // eine Uhrzeit NACH jetzt steht trotzdem nie in der Liste.
    uhrzeit: uhr > uhrJetzt ? uhrJetzt : uhr,
    nachgereicht: jetzt.getTime() - wert.getTime() > UHREN_TOLERANZ_MINUTEN * 60000,
  }
}

// ── Ist dieser Seitenaufruf ein Tipp? ──────────────────────────────────────

/** Was der Browser über das Zustandekommen eines Seitenaufrufs weiß. */
export interface Seitenaufruf {
  /**
   * `PerformanceNavigationTiming.type`: `navigate`, `reload`, `back_forward`,
   * `prerender` — oder `undefined`, wenn der Browser es nicht sagt.
   */
  art: string | undefined
  /** Steht die Seite im Vordergrund (`document.visibilityState === 'visible'`)? */
  sichtbar: boolean
  /** Lädt der Browser sie nur voraus (`document.prerendering`)? */
  vorausgeladen: boolean
  /** Hatte der Browser den Tab verworfen und holt ihn zurück (`document.wasDiscarded`)? */
  wiederhergestellt: boolean
  /**
   * Führte der Weg über die Anmeldung: vor wie vielen Minuten stand jemand an
   * der Tür? `null`, wenn es keinen Umweg gab.
   */
  umwegMinuten: number | null
  /**
   * Kam der Aufruf über einen Verweis auf einer FREMDEN Seite
   * (`document.referrer` nennt eine andere Herkunft)? Ein Aufkleber, ein
   * gescannter Code und eine von Hand eingetippte Adresse nennen keine.
   */
  fremdeHerkunft: boolean
}

/** So lange darf der Umweg über die Anmeldung dauern. */
export const UMWEG_MINUTEN = 10

/**
 * §312 Darf die Seite an der Tür VON SELBST melden?
 *
 * Sie tut es, damit an der Tür ein Handgriff genügt. Dafür muss der Aufruf
 * aber ein Handgriff GEWESEN sein — und nicht alles, was die Seite lädt, ist
 * einer:
 *
 *   NEU GELADEN, WIEDERHERGESTELLT   Der Tab von heute Morgen liegt noch im
 *       Browser. Mittags öffnet jemand den Browser, um etwas nachzusehen —
 *       das Telefon hat den Tab inzwischen aus dem Speicher geworfen und lädt
 *       ihn neu. Das Kind ist inzwischen bestätigt „da", ein Tipp hieße also
 *       „wird abgeholt": eine Abholmeldung, die niemand abgegeben hat, mit
 *       einem Hinweis auf dem Telefon der Fachkraft. Am nächsten Morgen wäre
 *       es umgekehrt — „ist da", gemeldet vom Küchentisch aus.
 *
 *   VORAUSGELADEN   Browser laden Seiten, die sie für wahrscheinlich halten,
 *       im Voraus und führen dabei ihr Programm aus — schon beim Tippen in
 *       die Adresszeile, ohne dass je jemand die Seite sieht.
 *
 *   IM HINTERGRUND   „In neuem Tab öffnen": geladen, aber nicht angesehen.
 *
 *   NACH LANGEM UMWEG   Wer abgemeldet ans Schild kam, wird nach dem
 *       Anmelden zur Tür zurückgeführt. Meldet er sich erst abends an, steht
 *       er nicht mehr an der Tür.
 *
 *   ÜBER EINEN VERWEIS AUF EINER FREMDEN SEITE   Die Adresse eines Schilds
 *       hängt öffentlich an einer Tür. Setzt jemand sie als Verweis auf eine
 *       Seite, meldete jeder angemeldete Elternteil, der darauf klickt, sein
 *       Kind — ohne an der Tür zu stehen und ohne es zu wollen. Ein Verweis in
 *       einer Nachricht (Messenger, E-Mail-Programm) nennt keine Herkunft und
 *       sieht aus wie ein Tipp; das lässt sich nicht unterscheiden, und
 *       deshalb bleibt die Bestätigung durch die Gruppe die eigentliche
 *       Sicherung.
 *
 * In all diesen Fällen zeigt die Seite den Stand und die Knöpfe und meldet
 * nichts. Das kostet schlimmstenfalls einen Tipp mehr; die falsche Richtung
 * kostete eine Meldung, die nicht stimmt.
 *
 * Ein Browser, der die Art des Aufrufs gar nicht nennt, gilt als „nicht
 * frisch" — im Zweifel fragt die Seite.
 */
export function istFrischerTipp(a: Seitenaufruf): boolean {
  if (a.art !== 'navigate') return false
  if (!a.sichtbar || a.vorausgeladen || a.wiederhergestellt) return false
  if (a.umwegMinuten !== null && !(a.umwegMinuten >= 0 && a.umwegMinuten <= UMWEG_MINUTEN)) return false
  if (a.fremdeHerkunft) return false
  return true
}

/**
 * Nennt der Browser eine FREMDE Herkunft für diesen Aufruf?
 *
 * Leer heißt: keine genannt (Aufkleber, Code, eingetippt, aus einer anderen
 * App). Dieselbe Herkunft heißt: von einer eigenen Seite — etwa nach dem
 * Anmelden. Was sich nicht lesen lässt, gilt als fremd.
 */
export function istFremdeHerkunft(referrer: string, eigene: string): boolean {
  if (!referrer) return false
  try {
    return new URL(referrer).origin !== eigene
  } catch { return true }
}
