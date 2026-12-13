import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto'
import { CODE_LAENGE, CODE_ZEICHEN } from './geraet'
import { kitaSiegelschluessel } from './kinderschluessel'

/**
 * §382 Die drei Geheimnisse des Gruppengeräts — und was davon in der
 * Datenbank steht: von keinem der Wert selbst.
 *
 *   das Geheimnis des Geräts   steht im Keks des Tablets. In der Datenbank
 *                              liegt nur sein Abdruck. Es ist zufällig und
 *                              256 Bit lang — ein Abdruck genügt, er lässt
 *                              sich nicht zurückrechnen.
 *   der Code zum Koppeln       gilt 15 Minuten und einmal. Abgelegt ist ein
 *                              SIEGEL — siehe unten.
 *   die PIN einer Fachkraft    abgelegt ist ein SIEGEL.
 *
 * WARUM FÜR CODE UND PIN EIN SIEGEL UND KEIN ABDRUCK
 * Eine PIN hat höchstens eine Million Möglichkeiten. Jeder Abdruck davon —
 * auch ein absichtlich langsamer — ist in Sekunden durchprobiert, sobald
 * jemand die Tabelle in der Hand hat. Ein Siegel braucht zusätzlich einen
 * Schlüssel, und der steht NICHT in der Datenbank, sondern in der Umgebung
 * des Servers (`KITA_SCHLUESSEL`, derselbe, der die Kontakte der Kinder
 * verschlüsselt). Wer nur die Datenbank hat, kann keine einzige PIN prüfen.
 *
 * Die Folge, die man kennen muss: Wird `KITA_SCHLUESSEL` gewechselt, stimmt
 * kein Siegel mehr. Jede Fachkraft legt dann einmal eine neue PIN fest. Die
 * Geräte bleiben gekoppelt — ihr Abdruck hängt nicht am Schlüssel.
 */

/** Ein neues Geheimnis für ein Gerät. Verlässt den Server genau einmal: im Keks. */
export const geheimnisErzeugen = (): string => randomBytes(32).toString('base64url')

export const geheimnisAbdruck = (geheimnis: string): string =>
  createHash('sha256').update(`geraet:${geheimnis}`).digest('hex')

/** Der Abdruck der Marke, die beim Entsperren in den Browser gelegt wird (`GERAET_OFFEN_KEKS`). */
export const markenAbdruck = (marke: string): string =>
  createHash('sha256').update(`entsperrt:${marke}`).digest('hex')

/** Ein neuer Code. `randomInt` und nicht `Math.random` — der Code ist ein Schlüssel. */
export function codeErzeugen(): string {
  let code = ''
  for (let i = 0; i < CODE_LAENGE; i++) code += CODE_ZEICHEN.charAt(randomInt(CODE_ZEICHEN.length))
  return code
}

export const codeSiegel = (code: string): string =>
  createHmac('sha256', kitaSiegelschluessel('geraete-code')).update(code).digest('hex')

/**
 * Das Siegel einer PIN. Die Kennung der Person steckt mit drin: Zwei
 * Kolleginnen mit derselben PIN haben verschiedene Siegel — an der Tabelle
 * ist nicht abzulesen, wer dieselbe gewählt hat.
 */
export const pinSiegel = (employeeId: string, pin: string): string =>
  createHmac('sha256', kitaSiegelschluessel('geraete-pin')).update(`${employeeId}:${pin}`).digest('hex')

/** Vergleich ohne Abkürzung — die Dauer verrät nicht, wie viele Stellen stimmen. */
export function pinStimmt(employeeId: string, pin: string, siegel: string): boolean {
  const a = Buffer.from(pinSiegel(employeeId, pin), 'hex')
  const b = Buffer.from(siegel, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}
