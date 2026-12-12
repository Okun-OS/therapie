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
