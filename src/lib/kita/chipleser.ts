import { CHIP_MIN } from './chip'

/**
 * §392 Ein Lesegerät am Tablet — die Regel für sich, ohne Browser.
 *
 * WAS EIN LESEGERÄT FÜR DEN BROWSER IST
 * Eine Tastatur. Die gängigen Geräte (per USB oder Bluetooth) melden sich
 * so an, an jedem Tablet, ohne App und ohne Treiber: Wird ein Chip
 * vorgehalten, „tippen" sie seine Nummer und drücken Enter. Die Seite sieht
 * Tastendrücke — dieselben, die auch ein Mensch macht, der eine PIN eintippt.
 *
 * WORAN MAN ES ERKENNT
 * An der Geschwindigkeit, und an sonst nichts. Ein Gerät tippt eine Nummer
 * in wenigen Hundertstelsekunden; ein Mensch braucht für zwei Tasten länger
 * als `LESER_PAUSE_MS`. Deshalb wird jede Taste, die zu einer Nummer gehören
 * KÖNNTE, einen Augenblick zurückgehalten:
 *
 *   • Folgt nichts mehr, war es ein Mensch — die Taste geht weiter, als wäre
 *     nichts gewesen (die PIN bekommt ihre Ziffer, die Berührung zählt).
 *   • Folgt Taste auf Taste und am Ende Enter, und sind es mindestens so
 *     viele Zeichen, wie eine Chipnummer hat, war es ein Chip. Dann geht
 *     KEINE dieser Tasten weiter: Die Ziffern landen nicht im PIN-Feld, und
 *     das Vorhalten zählt nicht als Berührung, die das Tablet offen hält.
 *
 * WARUM DAS NICHT MIT EINER PIN ZUSAMMENSTÖSST
 * Eine PIN hat höchstens sechs Ziffern, eine Chipnummer mindestens acht
 * Zeichen (`CHIP_MIN`). Auch wer seine PIN blitzschnell tippt und sofort
 * Enter drückt, ist deshalb kein Chip.
 *
 * WAS DIE REGEL VORAUSSETZT, UND WAS SIE NICHT KANN
 * Das Gerät muss nach der Nummer Enter senden (das ist die übliche
 * Einstellung). Eines, das langsamer tippt als `LESER_PAUSE_MS`, wird nicht
 * erkannt — seine Ziffern kämen an wie von Hand getippt. Ob das auf die
 * Geräte passt, die es am Ende werden, zeigt erst eines auf dem Tisch.
 */
export const LESER_PAUSE_MS = 50

/** Was gerade zurückgehalten wird: die Tasten in ihrer Reihenfolge, und wann die letzte kam. */
export interface Leserpuffer { tasten: string[]; zuletzt: number }

export interface Leserschritt {
  /** Diese Tasten hat ein Mensch getippt — sie gehen jetzt weiter, in dieser Reihenfolge. */
  weiter: string[]
  /** Was weiter zurückgehalten wird. */
  puffer: Leserpuffer | null
  /** Die Nummer eines Chips, wenn eben einer vollständig eingelesen wurde. */
  chip: string | null
}

/** Ein Zeichen, das in einer Chipnummer stehen kann. */
export const istLeserzeichen = (taste: string): boolean => /^[0-9A-Za-z]$/.test(taste)
/** Die Umschalttaste gehört dazu: Manche Geräte drücken sie für Großbuchstaben. */
const haltbar = (taste: string): boolean => istLeserzeichen(taste) || taste === 'Shift'
const zeichen = (p: Leserpuffer): string => p.tasten.filter(istLeserzeichen).join('')

/** Wird diese Taste zurückgehalten, statt gleich weiterzugehen? Nur dann schluckt die Seite sie. */
export function leserHaelt(puffer: Leserpuffer | null, taste: string, um: number): boolean {
  if (haltbar(taste)) return true
  return taste === 'Enter' && lesertaste(puffer, taste, um).chip !== null
}

/**
 * Eine Taste kommt an.
 *
 * `weiter` nennt nur, was VORHER zurückgehalten war und jetzt als von Hand
 * getippt gilt. Die Taste selbst steht nie darin: Wird sie nicht
 * zurückgehalten (`leserHaelt`), läuft sie ohnehin ihren gewöhnlichen Weg —
 * nach den Tasten in `weiter`, damit die Reihenfolge stimmt.
 */
export function lesertaste(puffer: Leserpuffer | null, taste: string, um: number): Leserschritt {
  // Was länger liegt als die Pause, hat ein Mensch getippt — auch wenn der Zeitgeber der Seite noch nicht dran war.
  const frisch = puffer && um - puffer.zuletzt <= LESER_PAUSE_MS ? puffer : null
  const abgelaufen = puffer && !frisch ? puffer.tasten : []
  if (haltbar(taste)) {
    return { weiter: abgelaufen, puffer: { tasten: [...(frisch?.tasten ?? []), taste], zuletzt: um }, chip: null }
  }
  if (taste === 'Enter' && frisch && zeichen(frisch).length >= CHIP_MIN) {
    return { weiter: abgelaufen, puffer: null, chip: zeichen(frisch) }
  }
  return { weiter: [...abgelaufen, ...(frisch?.tasten ?? [])], puffer: null, chip: null }
}

/** Die Pause ist um, ohne dass etwas folgte: Was zurückgehalten war, hat ein Mensch getippt. */
export function leserpause(puffer: Leserpuffer | null): string[] {
  return puffer?.tasten ?? []
}

/** Was das Tablet dem Kind sagt — nie einen Namen (die Antwort des Servers nennt keinen). */
export type Chipbild = 'angemeldet' | 'schon' | 'bescheid' | 'unbekannt' | 'stoerung'

export function chipbild(status: number, rumpf: { gemeldet?: unknown; schon?: unknown }): Chipbild {
  if (status === 201 && rumpf.gemeldet === true) return 'angemeldet'
  if (status === 200) return rumpf.schon === true ? 'schon' : 'bescheid'
  if (status === 404) return 'unbekannt'
  return 'stoerung'
}

export const CHIPBILD_TEXT: Record<Chipbild, { titel: string; text: string }> = {
  angemeldet: { titel: 'Angemeldet', text: 'Schön, dass du da bist!' },
  schon: { titel: 'Du bist schon angemeldet', text: 'Du musst den Chip nicht noch einmal vorhalten.' },
  bescheid: { titel: 'Bitte sag in der Gruppe Bescheid', text: 'Der Chip allein reicht gerade nicht.' },
  unbekannt: { titel: 'Diesen Chip kennt das Tablet nicht', text: 'Bitte sag in der Gruppe Bescheid.' },
  stoerung: { titel: 'Das hat nicht geklappt', text: 'Bitte halte den Chip noch einmal vor — oder sag in der Gruppe Bescheid.' },
}

/** So lange steht die Meldung auf dem Bildschirm. */
export const CHIPBILD_MS = 4000
