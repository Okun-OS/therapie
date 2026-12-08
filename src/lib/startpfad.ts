/**
 * §305 Wohin eine Rolle nach dem Anmelden gehört — an EINER Stelle.
 *
 * WAS HIER VORHER STAND
 * Nichts. An neun Stellen wurde die Adresse aus der Rolle zusammengesetzt
 * (`/${user.role}`) — auf der Anmeldeseite viermal, nach dem Registrieren,
 * nach dem Zurücksetzen des Passworts, im Rahmen jedes Bereichs, auf der
 * Startseite und am Logo. Das ging auf, solange jede Rolle zufällig so hieß
 * wie ihr Bereich.
 *
 * Mit der ersten Rolle, die anders heißt als ihr Bereich, wäre es an neun
 * Stellen zugleich gebrochen: Ein Eltern-Zugang wäre nach dem Anmelden auf
 * `/sorgeberechtigt` gelandet — eine Seite, die es nicht gibt. Und zwei der
 * neun Stellen hatten für „kenne ich nicht" einen Rückfall, der schlimmer
 * ist als eine Fehlerseite: die eine schickte in den Bereich der
 * Geschäftsführung, die andere zeigte das Menü der Standortleitung.
 *
 * DIE REGEL FÜR DAS UNBEKANNTE
 * Eine Rolle, die hier nicht steht, führt zur Anmeldeseite. Nie in den
 * Bereich einer anderen Rolle — auch wenn dort die Schnittstellen ohnehin
 * abweisen: Wer im falschen Bereich steht, sieht dessen Menü und dessen
 * leere Masken, und das ist schon zu viel.
 */

export const STARTPFADE: Record<string, string> = {
  employee: '/employee',
  admin: '/admin',
  company: '/company',
  okun: '/okun',
  sorgeberechtigt: '/eltern',
}

/**
 * Der Startpfad einer Rolle. Unbekannt führt zur Anmeldeseite.
 *
 * Mit `hasOwnProperty`, nicht mit einem bloßen Nachschlagen: `STARTPFADE`
 * ist ein gewöhnliches Objekt und ERBT Eigenschaften — `constructor`,
 * `toString` und so weiter. Die erste Fassung fragte `STARTPFADE[rolle]` und
 * gab für die „Rolle" `constructor` eine Funktion zurück statt einer
 * Adresse. Rollen kommen aus der Datenbank und heißen nicht so; aber „führt
 * zur Anmeldeseite" muss für JEDE Eingabe stimmen, nicht nur für die
 * erwarteten. Aufgefallen im eigenen Test, nicht im Betrieb.
 *
 * (Die alte Schreibweise über `Object.prototype`, nicht `Object.hasOwn`:
 * Diese Funktion läuft im Browser, gleich nach dem Anmelden — und auf einem
 * iPhone vor iOS 15.4 gibt es `Object.hasOwn` nicht.)
 */
export function startpfad(rolle: string | null | undefined): string {
  return rolle && Object.prototype.hasOwnProperty.call(STARTPFADE, rolle)
    ? STARTPFADE[rolle] : '/login'
}

/** Ist dieser Pfad der Start (das „Zuhause") irgendeiner Rolle? */
export function istStartpfad(pfad: string): boolean {
  return Object.values(STARTPFADE).includes(pfad)
}

// ── §305 Nach dem Anmelden zurück zur Einladung ───────────────────────────

/** Unter diesem Namen merkt sich der Browser, wohin es nach dem Anmelden gehen soll. */
export const RUECKWEG_SCHLUESSEL = 'okun_nach_anmeldung'

/**
 * Darf nach dem Anmelden dorthin zurückgeführt werden?
 *
 * GENAU ZWEI ZIELE sind erlaubt:
 *
 *   die Einladung zum Eltern-Zugang   Wer schon ein Konto hat — die
 *       Erzieherin mit eigenem Kind, die Mutter beim zweiten Kind — muss
 *       angemeldet sein, um sie anzunehmen. Ohne Rückweg hieße das: E-Mail
 *       öffnen, anmelden, auf der Startseite landen, zurück in die E-Mail,
 *       Verweis noch einmal antippen. Am Telefon gibt da die Hälfte auf.
 *
 *   das Türschild (§312)   Wer morgens das Telefon an die Tür hält und
 *       abgemeldet ist, soll nach dem Anmelden wieder AN DER TÜR stehen —
 *       nicht auf einer Übersicht, von der aus er die Tür noch einmal
 *       antippen muss.
 *
 * Eine Positivliste, kein „alles, was mit / beginnt": Ein allgemeiner
 * Rückweg ist die klassische Stelle, an der eine Anmeldeseite zum
 * Sprungbrett auf fremde Seiten wird. Hier kann der gemerkte Wert nur auf
 * eine Seite dieses Programms zeigen, und nur auf diese zwei Arten.
 */
const RUECKWEGE = [
  /^\/eltern\/einladung\/[A-Za-z0-9_-]{20,200}$/,
  /^\/t\/[A-Za-z0-9_-]{22}$/,
]
export function rueckwegErlaubt(pfad: unknown): pfad is string {
  return typeof pfad === 'string' && RUECKWEGE.some(muster => muster.test(pfad))
}

/**
 * Wohin nach dem Anmelden: zur gemerkten Einladung, sonst zum Start der Rolle.
 *
 * Der gemerkte Wert wird dabei VERBRAUCHT — er gilt für genau eine Anmeldung.
 * Gemerkt wird er im Browser-Fenster (`sessionStorage`) und nicht in der
 * Adresse: Was in der Adresse steht, kann jemand anderes dorthin geschrieben
 * haben; was im Fenster steht, hat nur dieses Programm in diesem Fenster
 * abgelegt.
 */
export function zielNachAnmeldung(rolle: string | null | undefined): string {
  try {
    const gemerkt = window.sessionStorage.getItem(RUECKWEG_SCHLUESSEL)
    window.sessionStorage.removeItem(RUECKWEG_SCHLUESSEL)
    if (rueckwegErlaubt(gemerkt)) return gemerkt
  } catch { /* ohne Speicher gibt es keinen Rückweg — dann eben zum Start */ }
  return startpfad(rolle)
}
