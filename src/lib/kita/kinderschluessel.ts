import { createHash, createHmac } from 'crypto'
import { verschluesselnMit, entschluesselnMit } from '../geheimnis'

/**
 * §299 Der eigene Schlüssel der Kita-Edition.
 *
 * WOFÜR
 * Für die Felder, die weh tun und nie durchsucht werden: Hinweise zu einem
 * Kind, der freiwillige Grund einer Abwesenheit, Namen und Telefonnummern von
 * Abholberechtigten. Nicht für den Namen des Kindes (die Gruppenliste muss
 * sortieren) und nicht für die Anwesenheiten.
 *
 * WARUM EIN EIGENER SCHLÜSSEL UND NICHT `SESSION_SECRET`
 * `geheimnis.ts` leitet seinen Schlüssel aus `SESSION_SECRET` ab, und für
 * einen Börsen-Zugang ist das richtig begründet: Wer `SESSION_SECRET` hat,
 * kann ohnehin jede Sitzung fälschen. Für Kinderdaten gilt die Begründung
 * nicht — da wäre ein einziges Geheimnis der Schlüssel zu allem. Zwei
 * Geheimnisse trennen zwei Schadensfälle: Wird `SESSION_SECRET` bekannt,
 * sind die Kontakte der Kinder noch zu.
 *
 * WAS BEI VERLUST GESCHIEHT — UND WARUM DIE ANWESENHEITEN DESHALB OFFEN LIEGEN
 * Geht dieser Schlüssel verloren, sind Hinweise, Gründe und Kontakte
 * unlesbar und müssen neu eingetragen werden. Das ist ärgerlich, aber kein
 * Rechtsverstoß. Die Anwesenheiten selbst liegen NICHT hinter diesem
 * Schlüssel: Sie müssen nach §47 Abs. 2 SGB VIII mindestens fünf Jahre lesbar
 * bleiben, und ein verlorener Schlüssel wäre dort eine verletzte
 * Aufbewahrungspflicht — die niemand bemerkt, bis die Behörde fragt.
 *
 * FORM
 *     k1.<iv>.<marke>.<geheim>
 * Mit `k1` statt `v1` vorn. Ein Wert aus `geheimnis.ts` lässt sich damit
 * nicht über diesen Weg öffnen und umgekehrt — die Verwechslung scheitert an
 * der Form, bevor sie am Schlüssel scheitern müsste.
 */

const FASSUNG = 'k1'

/** So lang muss der Schlüssel mindestens sein, damit er als gesetzt gilt. */
export const MINDESTLAENGE = 32

/**
 * Ist der Schlüssel so eingerichtet, dass damit gearbeitet werden darf?
 *
 * In der Entwicklung gilt ein fester Ersatz, damit niemand eine `.env`
 * pflegen muss, um die Prüfungen laufen zu lassen. Im Betrieb gibt es keinen
 * Ersatz: Ein erratbarer Schlüssel wäre schlimmer als keiner, weil er nach
 * Schutz aussieht.
 */
export function kinderschluesselEingerichtet(): boolean {
  const roh = process.env.KITA_SCHLUESSEL
  if (roh && roh.trim().length >= MINDESTLAENGE) return true
  return process.env.NODE_ENV !== 'production'
}

function schluessel(): Buffer {
  const roh = process.env.KITA_SCHLUESSEL?.trim()
  if (roh && roh.length >= MINDESTLAENGE) {
    return createHash('sha256').update(`kita:${roh}`).digest()
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'KITA_SCHLUESSEL ist nicht gesetzt oder kürzer als '
      + `${MINDESTLAENGE} Zeichen. Ohne ihn werden keine Kinderdaten `
      + 'verschlüsselt abgelegt.')
  }
  return createHash('sha256').update('kita:dev-insecure').digest()
}

/**
 * §382 Ein zweiter Schlüssel aus demselben Geheimnis — zum SIEGELN, nicht zum
 * Verschlüsseln.
 *
 * Gebraucht wird er für das, was zu kurz ist, um es bloß abzudrucken: die PIN
 * am Gruppengerät (`geraetesiegel.ts` erklärt, warum ein Abdruck dort nichts
 * schützt). Er wird ABGELEITET und ist nicht der Schlüssel selbst: Was mit
 * dem einen geschieht, soll über den anderen nichts verraten. Der `zweck`
 * trennt die Siegel voneinander — ein Code zum Koppeln ist nie zugleich das
 * Siegel einer PIN.
 */
export function kitaSiegelschluessel(zweck: string): Buffer {
  return createHmac('sha256', schluessel()).update(`siegel:${zweck}`).digest()
}

/** Verschlüsseln. Wirft im Betrieb ohne Schlüssel — still Klartext ablegen wäre das Schlimmste. */
export function kitaVerschluesseln(klartext: string): string {
  return verschluesselnMit(schluessel(), klartext, FASSUNG)
}

/**
 * Leere Angaben werden gar nicht erst verschlossen.
 *
 * Ein verschlüsseltes Nichts sähe in der Datenbank aus wie eine Angabe —
 * und „hat einen Hinweis" wäre dann für jedes Kind wahr.
 */
export function kitaVerschluesselnOderNull(
  klartext: string | null | undefined,
): string | null {
  const t = (klartext ?? '').trim()
  return t ? kitaVerschluesseln(t) : null
}

/** Entschlüsseln — oder `null` bei allem, was nicht stimmt. */
export function kitaEntschluesseln(marke: string | null | undefined): string | null {
  if (!marke) return null
  const teile = marke.split('.')
  if (teile.length !== 4 || teile[0] !== FASSUNG) return null
  try {
    return entschluesselnMit(schluessel(), marke, FASSUNG)
  } catch {
    return null
  }
}
