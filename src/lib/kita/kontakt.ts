/**
 * §301 Was ein Kontakt sein darf — geprüft an einer Stelle, ohne Datenbank.
 *
 * Ein Kontakt ist das heikelste Stück der Kinderakte: Er entscheidet, wem
 * ein Kind an der Tür übergeben wird. Deshalb ist hier jede Regel einzeln
 * ausgeschrieben und einzeln geprüft (`kita-kontakt.test.ts`).
 */

import { vollmachtFehler } from './tagesliste'

export interface Kontakteingabe {
  name: string
  verhaeltnis: string | null
  telefon: string | null
  sorgeberechtigt: boolean
  abholberechtigt: boolean
  notfallkontakt: boolean
  abholenVon: string | null
  abholenBis: string | null
}

export type Kontaktpruefung =
  | { ok: true; kontakt: Kontakteingabe }
  | { ok: false; text: string }

/** Ziffern, Leerzeichen und die Zeichen, die in Telefonnummern vorkommen. */
const TELEFON = /^[0-9+()/\- .]{4,40}$/

function alsText(wert: unknown, hoechstens: number): string | null | undefined {
  if (wert === null || wert === undefined) return null
  if (typeof wert !== 'string') return undefined
  const t = wert.trim()
  if (t.length > hoechstens) return undefined
  return t || null
}

/**
 * Prüft eine Eingabe und bringt sie in die Form, in der sie gespeichert wird.
 *
 * VIER REGELN, DIE NICHT VERHANDELBAR SIND
 *
 *   1. Ein Kontakt ohne Aufgabe wird nicht gespeichert. Weder
 *      sorgeberechtigt noch abholberechtigt noch Notfallkontakt — dann ist
 *      es nur ein Name mit Telefonnummer, und für den gibt es keinen Zweck.
 *
 *   2. Wer NICHT sorgeberechtigt ist und abholen soll, braucht eine
 *      Vollmacht mit Anfang und Ende. Auch die „Dauervollmacht" endet nach
 *      höchstens einem Jahr.
 *
 *   3. Bei Sorgeberechtigten wird eine mitgeschickte Laufzeit VERWORFEN,
 *      nicht gespeichert. Ihr Recht kommt aus der Sorge; stünde daneben ein
 *      Enddatum, sähe es aus, als liefe es ab.
 *
 *   4. Ein Notfallkontakt ohne Telefonnummer ist keiner.
 */
export function kontaktPruefen(roh: Record<string, unknown>): Kontaktpruefung {
  const name = alsText(roh.name, 120)
  if (name === undefined) return { ok: false, text: 'Der Name ist zu lang.' }
  if (!name) return { ok: false, text: 'Der Name fehlt.' }

  const verhaeltnis = alsText(roh.verhaeltnis, 60)
  if (verhaeltnis === undefined) {
    return { ok: false, text: 'Die Angabe zum Verhältnis ist zu lang.' }
  }

  const telefon = alsText(roh.telefon, 40)
  if (telefon === undefined) return { ok: false, text: 'Die Telefonnummer ist zu lang.' }
  if (telefon && !TELEFON.test(telefon)) {
    return { ok: false, text: 'Die Telefonnummer enthält Zeichen, die keine Nummer hat.' }
  }

  // Streng: „false" als Zeichenkette wäre wahr.
  for (const feld of ['sorgeberechtigt', 'abholberechtigt', 'notfallkontakt'] as const) {
    if (roh[feld] !== undefined && typeof roh[feld] !== 'boolean') {
      return { ok: false, text: `${feld} muss ja oder nein sein.` }
    }
  }
  const sorgeberechtigt = roh.sorgeberechtigt === true
  const abholberechtigt = roh.abholberechtigt === true
  const notfallkontakt = roh.notfallkontakt === true

  if (!sorgeberechtigt && !abholberechtigt && !notfallkontakt) {
    return {
      ok: false,
      text: 'Wofür ist dieser Kontakt? Sorgeberechtigt, abholberechtigt oder '
        + 'Notfallkontakt — mindestens eines davon.',
    }
  }
  if (notfallkontakt && !telefon) {
    return { ok: false, text: 'Ein Notfallkontakt braucht eine Telefonnummer.' }
  }

  let abholenVon: string | null = null
  let abholenBis: string | null = null
  if (abholberechtigt && !sorgeberechtigt) {
    const von = typeof roh.abholenVon === 'string' ? roh.abholenVon : null
    const bis = typeof roh.abholenBis === 'string' ? roh.abholenBis : null
    const f = vollmachtFehler(von, bis)
    if (f) return { ok: false, text: f }
    abholenVon = von
    abholenBis = bis
  }

  return {
    ok: true,
    kontakt: {
      name, verhaeltnis, telefon,
      sorgeberechtigt, abholberechtigt, notfallkontakt,
      abholenVon, abholenBis,
    },
  }
}

/**
 * §308 Was ELTERN eintragen dürfen — dieselbe Prüfung, mit zwei Zusätzen.
 *
 *   1. Niemand erklärt einen anderen Menschen zum Sorgeberechtigten. Das
 *      Sorgerecht stellt die Einrichtung fest, anhand von Unterlagen; in der
 *      App eines Elternteils ist es keine Angabe, die man ankreuzt. Eine
 *      Anfrage, die es trotzdem mitschickt, wird ABGEWIESEN und nicht
 *      stillschweigend bereinigt — sonst entstünde aus „sorgeberechtigt und
 *      abholberechtigt" ein Kontakt, den so niemand eingegeben hat.
 *
 *   2. Eine Vollmacht, die schon abgelaufen ist, wird nicht mehr gemeldet.
 *      Die Einrichtung müsste etwas bestätigen, das an keinem Tag mehr gilt.
 *
 * Alles andere — Laufzeit, Höchstdauer, Notfallkontakt nur mit Nummer —
 * gilt für Eltern genauso wie für die Leitung und steht deshalb nicht noch
 * einmal hier.
 */
export function elternKontaktPruefen(
  roh: Record<string, unknown>, heute: string,
): Kontaktpruefung {
  if (roh.sorgeberechtigt !== undefined && roh.sorgeberechtigt !== false) {
    return {
      ok: false,
      text: 'Sorgeberechtigte trägt die Einrichtung ein. Bitte dort melden.',
    }
  }
  const p = kontaktPruefen({ ...roh, sorgeberechtigt: false })
  if (!p.ok) return p
  if (p.kontakt.abholenBis && p.kontakt.abholenBis < heute) {
    return { ok: false, text: 'Diese Vollmacht wäre schon abgelaufen.' }
  }
  return p
}

/** Wie viele unbestätigte Eintragungen je Kind höchstens warten dürfen. */
export const HOECHSTENS_WARTEND = 10
