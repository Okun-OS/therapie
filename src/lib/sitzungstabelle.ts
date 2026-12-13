/**
 * §407 Welche Sitzungen noch gelten — die Tabelle im Arbeitsspeicher.
 *
 * WAS VORHER WAR
 * Eine Sitzung ist eine unterschriebene Marke im Keks: Wer sie vorzeigt, ist drin, dreißig Tage lang. Geprüft
 * wurden Unterschrift und Alter — sonst nichts, denn `requireRole` läuft an jeder Schnittstelle und soll dort
 * keine Datenbank fragen (§289). Die Folge: Nichts konnte eine Sitzung beenden. Ein GELÖSCHTES Konto kam an den
 * Schnittstellen weiter, bis seine Marke ablief; wer als Leitung abgelöst wurde, behielt mit der alten Marke
 * Rolle und Standort; ein zurückgesetztes Passwort sperrte niemanden aus, der schon drin war. Die Seiten selbst
 * merkten es (sie fragen `/api/auth/me`, und das sieht in die Datenbank) — die Schnittstellen dahinter nicht.
 * Gefunden beim Lesen für §405: Nach dem Löschen eines Unternehmens hätten sich seine Konten nicht nur weiter
 * anmelden können, ihre offenen Sitzungen hätten auch einfach weitergearbeitet.
 *
 * WAS JETZT GILT
 * Am Konto steht `sitzungenAb`: Marken, die davor ausgestellt wurden, gelten nicht mehr. Gesetzt wird es, wenn
 * sich etwas ändert, das in der Marke steht oder sie schützt (Passwort, Rolle, Standort, Unternehmen, Person,
 * Bereiche) — an EINER Stelle, in `prisma.ts`, damit es keine Schnittstelle vergessen kann. Und ein Konto, das
 * es nicht mehr gibt, hat keine gültige Marke.
 *
 * WARUM EINE TABELLE IM ARBEITSSPEICHER
 * Damit `requireRole` bleiben kann, was es ist: ohne Warten, ohne Datenbank. Die Tabelle (je Konto ein
 * Zeitpunkt) wird beim ersten Gebrauch geladen, nach jedem Schreiben an einem Konto sofort neu, und sonst jede
 * Minute — das fängt ab, was ein anderer Prozess geändert hat.
 *
 * DREI FÄLLE, IN DENEN SIE NICHT ENTSCHEIDEN KANN — und was dann gilt
 * 1. Noch nichts geladen (die ersten Augenblicke nach dem Start): Die Marke gilt. Sonst wäre nach jedem
 *    Ausrollen jede:r abgemeldet.
 * 2. Das Konto steht nicht in der Tabelle, die Marke ist aber JÜNGER als die Tabelle: Sie gilt — das Konto ist
 *    nach dem letzten Laden entstanden (in einem anderen Prozess), und es wird sofort neu geladen.
 * 3. Das Laden scheitert: Die alte Tabelle gilt weiter.
 *
 * Diese Datei kennt die Datenbank nicht — sie wird auch dort eingebunden, wo es keine gibt (`session.ts` läuft
 * in jeder Umgebung). Das Laden meldet `prisma.ts` an.
 */

interface Zustand {
  /** Konto → Sitzungen gelten ab (Millisekunden; 0: alle). */
  konten: Map<string, number>
  /** Beginn des letzten vollständigen Ladens (Millisekunden). 0: noch nie. */
  geladenUm: number
  /** Lädt die Tabelle neu. Angemeldet von `prisma.ts`; fehlt, wo es keine Datenbank gibt. */
  laden: (() => Promise<void>) | null
  laeuft: boolean
  uhr: ReturnType<typeof setTimeout> | null
}

const anker = globalThis as unknown as { okunSitzungstabelle?: Zustand }
/** EIN Zustand je Prozess — auch wenn der Bau diese Datei in mehrere Bündel legt. */
const zustand = (): Zustand =>
  (anker.okunSitzungstabelle ??= { konten: new Map(), geladenUm: 0, laden: null, laeuft: false, uhr: null })

/** So oft wird neu geladen, ohne dass in diesem Prozess etwas geschrieben wurde. */
export const NEU_LADEN_NACH_MS = 60_000

/** Die frisch gelesene Tabelle einsetzen. `beginn`: wann das Lesen ANFING — was danach entstand, steht nicht drin. */
export function tabelleSetzen(zeilen: readonly { id: string; sitzungenAb: Date | null }[], beginn: number): void {
  const z = zustand()
  // Ein Lesen, das VOR einem schon eingesetzten begann, kommt zu spät: Es trüge einen älteren Stand ein.
  if (beginn < z.geladenUm) return
  z.konten = new Map(zeilen.map(k => [k.id, k.sitzungenAb ? k.sitzungenAb.getTime() : 0]))
  z.geladenUm = beginn
}

/** Wer gerade eine Marke bekommt, den gibt es: Das Konto kam eben aus der Datenbank. */
export function kontoBekannt(userId: string): void {
  const z = zustand()
  if (z.geladenUm !== 0 && !z.konten.has(userId)) z.konten.set(userId, 0)
}

/** `prisma.ts` meldet an, wie geladen wird. */
export function ladenAnmelden(laden: () => Promise<void>): void {
  zustand().laden = laden
}

/** Jetzt neu laden — und danach wieder in einer Minute. Läuft schon ein Laden, wird danach noch einmal geladen. */
export function tabelleNeuLaden(): void {
  const z = zustand()
  if (!z.laden) return
  if (z.laeuft) { naechstesLaden(250); return }
  z.laeuft = true
  z.laden()
    .catch(fehler => console.error('[sitzung] Die Tabelle der Sitzungen ließ sich nicht laden — die bisherige gilt weiter:', fehler))
    .finally(() => { z.laeuft = false; naechstesLaden(NEU_LADEN_NACH_MS) })
}

function naechstesLaden(inMs: number): void {
  const z = zustand()
  if (z.uhr) clearTimeout(z.uhr)
  z.uhr = setTimeout(tabelleNeuLaden, inMs)
  // Die Uhr hält keinen Prozess am Leben, der sonst fertig wäre (ein Skript, ein Testlauf).
  ;(z.uhr as { unref?: () => void }).unref?.()
}

/**
 * Gilt diese Marke noch? Ohne Warten — die Antwort kommt aus dem Arbeitsspeicher.
 *
 * Wird vor dem ersten Laden gefragt, stößt die Frage das Laden an (nicht in einem Testlauf: dort gibt es keine
 * Datenbank, die antworten müsste).
 */
export function sitzungGilt(marke: { userId: string; iat: number }): boolean {
  const z = zustand()
  if (z.geladenUm === 0) {
    if (z.laden && !z.laeuft && !z.uhr && !process.env.VITEST) tabelleNeuLaden()
    return true
  }
  const ab = z.konten.get(marke.userId)
  if (ab === undefined) {
    if (marke.iat > z.geladenUm) { tabelleNeuLaden(); return true }
    return false
  }
  return marke.iat >= ab
}

/** Nur für Tests: den Zustand zurücksetzen. */
export function tabelleLeeren(): void {
  const z = zustand()
  if (z.uhr) clearTimeout(z.uhr)
  anker.okunSitzungstabelle = undefined
}
