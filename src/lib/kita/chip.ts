/**
 * §390 Der Chip eines Kindes — die Regel für sich, ohne Datenbank.
 *
 * WOZU EIN CHIP
 * Für Kinder, die allein kommen (Hort): ein Anhänger am Schlüsselbund oder
 * Ranzen, den das Kind am Lesegerät der Gruppe vorhält. Auf dem Chip steht
 * nichts über das Kind — nur eine Nummer. Wem sie gehört, steht bei uns
 * (`KindChip`), und dort auch nicht die Nummer selbst, sondern ihr Siegel.
 *
 * WAS EINE NUMMER IST
 * Was das Lesegerät liefert, wenn der Chip davorgehalten wird: Ziffern
 * (zehn bei den gängigen 125-kHz-Chips) oder Ziffern und Buchstaben (die
 * Kennung eines 13,56-MHz-Chips, acht bis zwanzig Zeichen). Manche Geräte
 * setzen Trennzeichen dazwischen oder schreiben die Buchstaben klein —
 * dieselbe Nummer bleibt dieselbe, deshalb fallen Leerzeichen, Doppelpunkte,
 * Bindestriche, Punkte und Kommas weg, und aus klein wird groß.
 *
 * WARUM MINDESTENS ACHT ZEICHEN
 * Die letzten vier stehen im Klartext in der Tabelle, damit die Leitung zwei
 * Chips auseinanderhalten kann. Der Rest ist das, was jemand erraten müsste,
 * der aus der Tabelle einen Chip nachmachen wollte: bei acht Zeichen noch
 * vier. Kürzere Nummern hätten zu wenig davon. Die gängigen Chips liegen
 * alle darüber.
 *
 * WAS HIER NICHT ENTSCHIEDEN WIRD
 * Ob zwei Lesegeräte denselben Chip gleich schreiben. Ein Gerät, das die
 * Kennung rückwärts oder als Dezimalzahl ausgibt, liefert für denselben Chip
 * eine andere Nummer — der Chip muss an derselben Art Gerät zugewiesen
 * werden, an der er später gelesen wird.
 */
import type { Tagesstand } from './tagesliste'

export const CHIP_MIN = 8
export const CHIP_MAX = 32
export const CHIP_ENDUNG = 4

export type Chipnummer =
  | { ok: true; nummer: string; endung: string }
  | { ok: false; text: string }

/** Macht aus dem, was getippt oder eingelesen wurde, die Nummer — oder sagt, warum es keine ist. */
export function chipnummerPruefen(roh: unknown): Chipnummer {
  if (typeof roh !== 'string') return { ok: false, text: 'Bitte die Nummer des Chips eintragen.' }
  const nummer = roh.replace(/[\s:.,-]/g, '').toUpperCase()
  if (nummer === '') return { ok: false, text: 'Bitte die Nummer des Chips eintragen.' }
  if (!/^[0-9A-Z]+$/.test(nummer)) {
    return { ok: false, text: 'Eine Chipnummer besteht nur aus Ziffern und Buchstaben (A bis Z).' }
  }
  if (nummer.length < CHIP_MIN || nummer.length > CHIP_MAX) {
    return { ok: false, text: `Eine Chipnummer hat ${CHIP_MIN} bis ${CHIP_MAX} Zeichen — diese hat ${nummer.length}.` }
  }
  return { ok: true, nummer, endung: nummer.slice(-CHIP_ENDUNG) }
}

/**
 * §391 Was ein Chip bedeutet, der am Tablet der Gruppe vorgehalten wird: Er
 * meldet AN — und nur dann, wenn es nichts zu deuten gibt.
 *
 * EINE MELDUNG, KEIN NACHWEIS (§10.6.3 des Konzepts). Ein Chip kann
 * weitergegeben, vertauscht oder gefunden werden. Was er auslöst, ist
 * dasselbe wie ein Tipp der Eltern am Türschild: ein Aufenthalt, dem die
 * Bestätigung fehlt. „Da" ist das Kind erst, wenn eine Fachkraft es gesehen
 * hat.
 *
 * NUR, WENN DAS KIND ERWARTET WIRD. In jeder anderen Lage geschieht nichts:
 *
 *   gemeldet     Die Meldung wartet schon. Ein zweites Vorhalten ändert nichts.
 *   da           Es ist bestätigt da. Ein Chip meldet nicht AB: Wer ein Kind
 *                gehen lässt, sieht nach, ob es allein gehen darf und wann —
 *                das ist eine Entscheidung der Fachkraft, kein Piepton.
 *   gegangen     War da und ist weg. Kommt es wieder, oder hält es den Chip
 *                beim Hinausgehen noch einmal hin? Das Türschild fragt in
 *                dieser Lage nach (`tuerschritt`) — ein Chip kann nicht
 *                gefragt werden, also sagt es jemand der Gruppe.
 *   abgemeldet   Für heute abgemeldet und steht doch da: ebenso.
 */
export function chipMeldetAn(stand: Tagesstand): boolean {
  return stand === 'erwartet'
}

/**
 * §392 Was die Akte über einen Chip schreibt. Das Datum ist das von Berlin,
 * wo auch immer der Rechner steht, an dem die Akte offen ist (§385, §386).
 */
export function chipInWorten(chip: { endung: string; ausgegebenAm: string }): string {
  const am = new Date(chip.ausgegebenAm).toLocaleDateString('de-DE', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin',
  })
  return `Die Nummer endet auf ${chip.endung} · zugewiesen am ${am}`
}
