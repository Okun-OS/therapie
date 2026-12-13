import { CODE_LAENGE, CODE_ZEICHEN, GERAET_CODES, GERAET_KOPF, GERAET_STILL, codeLesen } from './geraet'
import { fehlertext } from './fehlertext'

/**
 * §383 Die Seite des Gruppengeräts — ihre Regeln, ohne Bildschirm.
 *
 * Was die Seite ZEIGT (koppeln, gesperrt, offen) und WANN sie von selbst
 * sperrt, steht hier und nicht in der Komponente: So lässt es sich prüfen,
 * ohne ein Tablet zu bedienen.
 *
 * DIE EINE REGEL ÜBER ALLEM
 * Die Seite entscheidet nichts über den Zugang. Ob das Gerät offen ist, weiß
 * der Server (`geraetesitzung`, §382); die Seite zeigt es nur. Und sie sperrt
 * den BILDSCHIRM lieber einen Augenblick zu früh als einen zu spät: Jede
 * Frist rechnet sie von dem Augenblick an, in dem sie GEFRAGT hat — nicht von
 * dem, in dem die Antwort kam. Der Server hat seine Frist erst danach
 * gesetzt, sie endet also nie vor der der Seite.
 */

// ── 1. Der Kopf jeder Anfrage ────────────────────────────────────────────

/**
 * Der Kopf, an dem der Server die Geräteseite erkennt. „Still" ist ein
 * Aufruf, den niemand ausgelöst hat (die Seite sieht von selbst nach) — er
 * verlängert das Entsperren nicht.
 */
export const geraetekopf = (still: boolean): Record<string, string> =>
  ({ [GERAET_KOPF]: still ? GERAET_STILL : '1' })

// ── 2. Der Code zum Koppeln ──────────────────────────────────────────────

/**
 * Was im Feld steht, während jemand den Code tippt: groß geschrieben, nur
 * Zeichen, die es in einem Code gibt, und nach dem vierten ein Strich — so,
 * wie er bei der Leitung auf dem Bildschirm steht. Was kein Zeichen eines
 * Codes ist (auch 0, O, 1 und I), erscheint gar nicht erst.
 */
export function codeTippen(eingabe: string): string {
  const gross = eingabe.toUpperCase()
  let roh = ''
  for (let i = 0; i < gross.length && roh.length < CODE_LAENGE; i++) {
    if (CODE_ZEICHEN.indexOf(gross.charAt(i)) >= 0) roh += gross.charAt(i)
  }
  return roh.length > 4 ? `${roh.slice(0, 4)}-${roh.slice(4)}` : roh
}

/** Lässt sich das abschicken? Dieselbe Regel wie am Server (`codeLesen`). */
export const codeVollstaendig = (feld: string): boolean => codeLesen(feld) !== null

// ── 3. Was die Seite zeigt ───────────────────────────────────────────────

export type Seitenlage =
  | { art: 'koppeln' }
  | { art: 'gesperrt' }
  | { art: 'offen' }
  | { art: 'stoerung'; text: string; voruebergehend: boolean }

/**
 * Aus der Auskunft des Geräts über sich selbst (`GET /api/geraet`).
 *
 *   200, entsperrt        offen — für DIESEN Browser
 *   200                   gesperrt
 *   401                   kein Gerät: Der Code fehlt noch, oder die Leitung hat
 *                         es ausgeschaltet oder neu vergeben
 *   alles andere          eine Störung, mit dem Satz des Servers
 *
 * „Offen" ist nur, was der Server ausdrücklich so nennt. Eine Antwort, die
 * dazu nichts sagt, zeigt den gesperrten Bildschirm.
 *
 * VORÜBERGEHEND ist eine Störung, bei der der Server selbst nicht konnte
 * (500 und höher — etwa die Sekunden, in denen eine neue Fassung anläuft).
 * Ein Tablet, das gerade die Namen zeigt, lässt sie dann stehen und fragt
 * später wieder. Bei allem anderen (403: die Kita-Edition ist nicht mehr
 * eingerichtet) wäre der gesperrte Bildschirm eine falsche Auskunft.
 */
export function lageAus(status: number, rumpf: unknown): Seitenlage {
  if (status === 401) return { art: 'koppeln' }
  if (status === 200) {
    const offen = !!rumpf && typeof rumpf === 'object' && (rumpf as { entsperrt?: unknown }).entsperrt === true
    return offen ? { art: 'offen' } : { art: 'gesperrt' }
  }
  return {
    art: 'stoerung', text: fehlertext(rumpf, 'Das Gruppengerät konnte nicht geladen werden.'),
    voruebergehend: status >= 500,
  }
}

/**
 * Was eine Auskunft „200" für den Bildschirm heißt.
 *
 * DIE REGEL: DIE SEITE MACHT NIE VON SELBST AUF
 *
 *   auf                nur die ERSTE Auskunft nach dem Laden der Seite öffnet
 *                      die Liste: Wer mitten im Arbeiten neu lädt, soll nicht
 *                      noch einmal tippen müssen. Jede spätere Auskunft „das
 *                      Gerät ist offen" lässt den gesperrten Bildschirm stehen
 *                      — von dort führt nur eine PIN zur Liste, die in DIESER
 *                      Seite eingegeben wurde
 *   bleibt-auf         die Liste steht schon da
 *   zu                 der gesperrte Bildschirm
 *   zu-und-nachholen   an diesem Tablet hat seit der letzten PIN jemand
 *                      gesperrt (`zuGemerkt`), der Server nennt das Gerät aber
 *                      offen: Das Sperren hat ihn nicht erreicht. Der
 *                      Bildschirm bleibt zu — auch nach einem Neuladen, auch
 *                      in einem zweiten Fenster —, und das Sperren wird
 *                      nachgeholt
 *
 * Ohne die letzte Zeile stünden nach einem „Fertig" ohne Netz die Namen der
 * Kinder wieder da, sobald jemand die Seite neu lädt.
 */
export type Auskunftsfolge = 'auf' | 'bleibt-auf' | 'zu' | 'zu-und-nachholen'

export function auskunftsfolge(
  serverOffen: boolean, seite: { zeigtListe: boolean; ersteAuskunft: boolean; zuGemerkt: boolean },
): Auskunftsfolge {
  if (!serverOffen) return 'zu'
  if (seite.zuGemerkt) return 'zu-und-nachholen'
  if (seite.zeigtListe) return 'bleibt-auf'
  return seite.ersteAuskunft ? 'auf' : 'zu'
}

/**
 * GEHT EINE ANFRAGE DER LISTE „STILL" HINAUS?
 * Still heißt: Der Server verlängert das Entsperren nicht. Das gilt für
 * alles, was die Liste von selbst nachlädt (`vonSelbst`, zurück im
 * Vordergrund) — und für alles, was hinausgeht, solange seit dem Öffnen der
 * Liste niemand getippt hat.
 *
 * Das zweite braucht es wegen des Neuladens: Lädt die Seite neu, während das
 * Gerät offen ist, steht die Liste ohne PIN wieder da (`auskunftsfolge`:
 * „auf"), und ihr erstes Laden hat kein Mensch ausgelöst. Zählte es als
 * Berührung, hielte ein Browser, der die Seite von selbst neu lädt — ein
 * Kiosk-Browser alle paar Minuten, ein Tablet beim Aufwecken —, das Gerät
 * offen, ohne dass je jemand tippt. Nach einer PIN ist getippt worden: Da
 * zählt das erste Laden der Liste.
 */
export function stilleAnfrage(vonSelbst: boolean, getipptSeitOeffnen: boolean): boolean {
  return vonSelbst || !getipptSeitOeffnen
}

/**
 * Was eine Antwort auf einen der Wege für die Seite heißt — gefragt wird bei
 * JEDER Antwort, die die Gruppenliste bekommt.
 *
 * Nur die beiden Kennungen des Geräts selbst zählen. Ein 423 mit `PIN_PAUSE`
 * (beim Entsperren) oder ein 403 einer Schnittstelle ist keine Aussage
 * darüber, ob das Gerät offen ist.
 */
export function antwortlage(status: number, code: unknown): 'weiter' | 'gesperrt' | 'koppeln' {
  if (status === 401 && code === GERAET_CODES.unbekannt) return 'koppeln'
  if (status === 423 && code === GERAET_CODES.gesperrt) return 'gesperrt'
  return 'weiter'
}

// ── 4. Die Frist ─────────────────────────────────────────────────────────

/**
 * Wie lange das Gerät laut Server noch offen ist, in Millisekunden — aus
 * SEINER Uhr gerechnet (`bis` minus `jetzt`), nie aus der des Tablets: Die
 * kann um Minuten falsch gehen. `null`, wenn die Antwort es nicht sagt.
 */
export function restAus(rumpf: unknown): number | null {
  if (!rumpf || typeof rumpf !== 'object') return null
  const r = rumpf as { bis?: unknown; entsperrtBis?: unknown; jetzt?: unknown }
  const ende = typeof r.bis === 'string' ? r.bis : typeof r.entsperrtBis === 'string' ? r.entsperrtBis : null
  if (!ende || typeof r.jetzt !== 'string') return null
  const bis = Date.parse(ende)
  const jetzt = Date.parse(r.jetzt)
  if (isNaN(bis) || isNaN(jetzt)) return null
  return Math.max(0, bis - jetzt)
}

/** Bis wann (Uhr des Tablets) die Seite den Bildschirm offen lässt: von der FRAGE an gerechnet. */
export const offenBisNach = (gefragtUm: number, restMs: number): number => gefragtUm + Math.max(0, restMs)

/** So lange vor dem Sperren sagt die Seite es an. */
export const VORWARNUNG_MS = 30_000

export interface Frist {
  /** Die Zeit ist um — der Bildschirm wird gesperrt. */
  abgelaufen: boolean
  /** Gleich ist es so weit — die Seite zeigt, wie viele Sekunden noch. */
  warnen: boolean
  /** Aufgerundet: „noch 1 Sekunde" steht da, bis sie wirklich um ist. */
  sekunden: number
}

export function frist(offenBis: number, jetzt: number): Frist {
  const rest = offenBis - jetzt
  return {
    abgelaufen: rest <= 0,
    warnen: rest > 0 && rest <= VORWARNUNG_MS,
    sekunden: Math.max(0, Math.ceil(rest / 1000)),
  }
}

// ── 5. Das Lebenszeichen ─────────────────────────────────────────────────

/**
 * Frühestens so oft meldet die Seite, dass jemand tippt. Ohne die Grenze
 * schickte jedes Wischen eine Anfrage.
 *
 * WAS DARAUS FOLGT
 * Eine Berührung, die in diese halbe Minute fällt, meldet die Seite an ihrem
 * Ende nach. „Fünf Minuten nach der letzten Berührung" sind deshalb fünf bis
 * fünfeinhalb — nie weniger.
 */
export const LEBENSZEICHEN_ABSTAND_MS = 30_000

/**
 * Ist ein Lebenszeichen dran?
 *
 *   beruehrtUm      wann zuletzt jemand getippt hat
 *   verlaengertUm   wann der Server zuletzt verlängert hat (jede Anfrage, die
 *                   jemand ausgelöst hat, tut das — auch das Lebenszeichen)
 *   versuchtUm      wann zuletzt eines VERSUCHT wurde, auch vergeblich: Ohne
 *                   Netz soll die Seite es nicht jede Sekunde neu schicken
 */
export function lebenszeichenFaellig(
  z: { beruehrtUm: number; verlaengertUm: number; versuchtUm: number }, jetzt: number,
): boolean {
  if (z.beruehrtUm <= z.verlaengertUm) return false
  return jetzt - Math.max(z.verlaengertUm, z.versuchtUm) >= LEBENSZEICHEN_ABSTAND_MS
}

// ── 6. Das Feld für die PIN ──────────────────────────────────────────────

/** Eine Taste des Ziffernfelds: eine Ziffer kommt dazu (bis `max`), „zurück" nimmt die letzte weg. */
export function pinTaste(pin: string, taste: string, max: number): string {
  if (taste === 'zurueck') return pin.slice(0, -1)
  if (/^[0-9]$/.test(taste) && pin.length < max) return pin + taste
  return pin
}

/** Lässt sich die PIN abschicken? Kürzer als `min` wäre nie die richtige — und kostete am Server auch keinen Versuch. */
export const pinBereit = (pin: string, min: number, max: number): boolean =>
  /^[0-9]+$/.test(pin) && pin.length >= min && pin.length <= max

/**
 * Wie es nach einem gescheiterten Entsperren weitergeht.
 *
 *   nochmal    die PIN war falsch — das Feld wird geleert, der Name bleibt
 *   zurueck    unter diesem Namen geht gerade nichts: Die PIN ruht, sie ist
 *              gelöscht, oder die Person steht nicht (mehr) auf der Liste.
 *              Zurück zu den Namen, und die Liste wird neu gelesen
 *   koppeln    das Tablet ist kein Gerät mehr
 */
export function nachEntsperrfehler(status: number, rumpf: unknown): 'nochmal' | 'zurueck' | 'koppeln' {
  const r = rumpf && typeof rumpf === 'object' ? rumpf as { code?: unknown; uebrig?: unknown } : {}
  if (status === 401) return 'koppeln'
  if (r.code === GERAET_CODES.pinPause || r.code === GERAET_CODES.pinEntzogen) return 'zurueck'
  // „Falsch" ohne eine Zahl übriger Versuche: Zu dieser Person gibt es an diesem Gerät nichts zu zählen (§382).
  if (r.code === GERAET_CODES.pinFalsch && typeof r.uebrig !== 'number') return 'zurueck'
  return 'nochmal'
}

/**
 * Der Satz nach dem Entsperren, wenn seit dem letzten Mal unter diesem Namen
 * falsche PINs versucht wurden. Der Zähler am Server kann langsames Raten
 * nicht aufhalten (§382) — dafür erfährt es die Person, und zwar hier.
 */
export function fehlversuchshinweis(zahl: unknown): string | null {
  const n = typeof zahl === 'number' && zahl >= 1 ? Math.floor(zahl) : 0
  if (n === 0) return null
  return `Seit deinem letzten Entsperren wurde unter deinem Namen ${n === 1 ? 'einmal' : `${n}-mal`} `
    + 'eine falsche PIN eingegeben. Warst du das nicht selbst, leg bitte an deinem eigenen Gerät eine neue PIN fest '
    + 'und sag der Leitung Bescheid.'
}

/** So oft sieht der gesperrte Bildschirm von selbst nach, wer inzwischen eine PIN hat. */
export const SPERRBILD_NACHSEHEN_MS = 60_000

/** So oft versucht es der Bildschirm „Störung" von selbst wieder — ein Tablet an der Wand tippt niemand an. */
export const STOERUNG_NACHSEHEN_MS = 15_000
