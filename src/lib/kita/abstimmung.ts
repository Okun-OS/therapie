import { istTag } from './auswertung'
import { tagPlus } from './termine'

/**
 * §348 Die Regeln der Abstimmungen — reine Rechnung, ohne Datenbank.
 *
 * Die Maske der Leitung, das Formular der Eltern und beide Schnittstellen
 * lesen dieselbe Datei: Was eine Frage sein darf, wann eine Folgefrage
 * gestellt ist und was als Antwort gilt, steht genau einmal da. Rechnete der
 * Bildschirm für sich, wann die Folgefrage erscheint, und der Server für
 * sich, ob sie beantwortet sein muss, gäbe es über kurz oder lang eine
 * Pflichtfrage, die niemand zu sehen bekommt.
 *
 * WAS ES NICHT GIBT — UND WARUM
 * Freien Text als Antwort. Was Eltern über ihr Kind in ein Textfeld
 * schreiben, ist nicht vorhersehbar („darf keine Nüsse" ist eine Angabe zur
 * Gesundheit) und läge hier unverschlüsselt neben „kommt zum Sommerfest".
 * Für so etwas gibt es die Akte und die Nachricht an die Einrichtung.
 * Gefragt wird zum Ankreuzen.
 */

export const FRAGEARTEN = ['eine', 'mehrere'] as const
export type Frageart = typeof FRAGEARTEN[number]

export const FRAGEART_TEXT: Record<Frageart, string> = {
  eine: 'eine Antwort',
  mehrere: 'mehrere Antworten möglich',
}

export const ABSTIMMUNG = {
  titel: { min: 3, max: 120 },
  beschreibung: 1000,
  fragenHoechstens: 10,
  frage: { min: 3, max: 200 },
  optionenMindestens: 2,
  optionenHoechstens: 10,
  option: { min: 1, max: 80 },
  /** So weit voraus darf der letzte Tag liegen. */
  tageHoechstens: 365,
  /**
   * So viele Tage nach ihrem letzten Tag bleibt eine Abstimmung mit ihren
   * Antworten stehen. Kürzer als bei den Terminen (365): Hier hängen Angaben
   * je Kind daran, und ihr Zweck ist mit dem Anlass erledigt.
   */
  aufbewahrungTage: 90,
} as const

export interface Antwortmoeglichkeit {
  id: string
  text: string
}

export interface Frage {
  id: string
  text: string
  art: Frageart
  /** Muss beantwortet sein — wenn die Frage gestellt ist. */
  pflicht: boolean
  optionen: Antwortmoeglichkeit[]
  /**
   * Die Folgefrage: nur gestellt, wenn bei einer FRÜHEREN Frage diese
   * Möglichkeit gewählt ist. Früher, damit es keinen Kreis geben kann.
   */
  wenn: { frage: string; option: string } | null
}

export interface Abstimmungseingabe {
  titel: string
  beschreibung: string | null
  unitIds: string[]
  bisTag: string
  fragen: Frage[]
}

/** Die Antwort für ein Kind: je gestellter Frage die gewählten Möglichkeiten. */
export type Antwort = Record<string, string[]>

/**
 * Kennungen von Fragen und Möglichkeiten vergibt die Maske — sie braucht
 * sie, um eine Folgefrage an eine Möglichkeit zu hängen, bevor irgendetwas
 * gespeichert ist. Der Server nimmt sie nur in dieser Form.
 */
const KENNUNG = /^[a-z0-9]{4,24}$/

/** Eine neue Kennung für die Maske. */
export function neueKennung(): string {
  let k = ''
  while (k.length < 8) k += Math.random().toString(36).slice(2)
  return k.slice(0, 8)
}

type Ergebnis<T> = { ok: true; wert: T } | { ok: false; text: string }
const nein = (text: string): { ok: false; text: string } => ({ ok: false, text })

const istObjekt = (w: unknown): w is Record<string, unknown> =>
  typeof w === 'object' && w !== null && !Array.isArray(w)

/** Die Fragen einer Eingabe prüfen und in die gespeicherte Form bringen. */
export function fragenPruefen(roh: unknown): Ergebnis<Frage[]> {
  if (!Array.isArray(roh) || roh.length === 0) return nein('Eine Abstimmung braucht mindestens eine Frage.')
  if (roh.length > ABSTIMMUNG.fragenHoechstens) {
    return nein(`Eine Abstimmung hat höchstens ${ABSTIMMUNG.fragenHoechstens} Fragen.`)
  }
  const fragen: Frage[] = []
  for (let i = 0; i < roh.length; i++) {
    const r = roh[i]
    const nr = `Frage ${i + 1}`
    if (!istObjekt(r)) return nein(`${nr} ist nicht lesbar.`)
    if (typeof r.id !== 'string' || !KENNUNG.test(r.id)) return nein(`${nr} hat keine gültige Kennung.`)
    if (fragen.some(f => f.id === r.id)) return nein(`${nr} trägt dieselbe Kennung wie eine andere Frage.`)
    const text = typeof r.text === 'string' ? r.text.trim() : ''
    if (text.length < ABSTIMMUNG.frage.min) return nein(`${nr} braucht einen Text (mindestens ${ABSTIMMUNG.frage.min} Zeichen).`)
    if (text.length > ABSTIMMUNG.frage.max) return nein(`${nr} ist zu lang (höchstens ${ABSTIMMUNG.frage.max} Zeichen).`)
    if (typeof r.art !== 'string' || !(FRAGEARTEN as readonly string[]).includes(r.art)) {
      return nein(`${nr}: Eine Antwort oder mehrere?`)
    }
    if (typeof r.pflicht !== 'boolean') return nein(`${nr}: Muss sie beantwortet werden — ja oder nein?`)

    if (!Array.isArray(r.optionen) || r.optionen.length < ABSTIMMUNG.optionenMindestens) {
      return nein(`${nr} braucht mindestens ${ABSTIMMUNG.optionenMindestens} Möglichkeiten zum Ankreuzen.`)
    }
    if (r.optionen.length > ABSTIMMUNG.optionenHoechstens) {
      return nein(`${nr} hat höchstens ${ABSTIMMUNG.optionenHoechstens} Möglichkeiten.`)
    }
    const optionen: Antwortmoeglichkeit[] = []
    for (const o of r.optionen) {
      if (!istObjekt(o)) return nein(`${nr}: Eine Möglichkeit ist nicht lesbar.`)
      if (typeof o.id !== 'string' || !KENNUNG.test(o.id)) return nein(`${nr}: Eine Möglichkeit hat keine gültige Kennung.`)
      if (optionen.some(x => x.id === o.id)) return nein(`${nr}: Zwei Möglichkeiten tragen dieselbe Kennung.`)
      const ot = typeof o.text === 'string' ? o.text.trim() : ''
      if (ot.length < ABSTIMMUNG.option.min) return nein(`${nr}: Eine Möglichkeit ist leer.`)
      if (ot.length > ABSTIMMUNG.option.max) return nein(`${nr}: Eine Möglichkeit ist zu lang (höchstens ${ABSTIMMUNG.option.max} Zeichen).`)
      // Zwei gleichlautende Möglichkeiten sind ein Versehen — und in der Auszählung nicht zu unterscheiden.
      if (optionen.some(x => x.text.toLocaleLowerCase('de') === ot.toLocaleLowerCase('de')) ) {
        return nein(`${nr}: „${ot}" steht zweimal da.`)
      }
      optionen.push({ id: o.id, text: ot })
    }

    let wenn: Frage['wenn'] = null
    if (r.wenn !== null && r.wenn !== undefined) {
      if (!istObjekt(r.wenn) || typeof r.wenn.frage !== 'string' || typeof r.wenn.option !== 'string') {
        return nein(`${nr}: Die Bedingung ist nicht lesbar.`)
      }
      // Nur eine FRÜHERE Frage — `fragen` enthält an dieser Stelle genau die davor.
      const davor = fragen.find(f => f.id === (r.wenn as Record<string, unknown>).frage)
      if (!davor) return nein(`${nr} kann nur von einer Frage abhängen, die vor ihr steht.`)
      if (!davor.optionen.some(o => o.id === (r.wenn as Record<string, unknown>).option)) {
        return nein(`${nr} hängt an einer Möglichkeit, die es bei „${davor.text}" nicht gibt.`)
      }
      wenn = { frage: r.wenn.frage, option: r.wenn.option }
    }
    fragen.push({ id: r.id, text, art: r.art as Frageart, pflicht: r.pflicht, optionen, wenn })
  }
  return { ok: true, wert: fragen }
}

/**
 * Eine Abstimmung prüfen — für Anlegen und Ändern dieselbe Funktion.
 *
 * `bisherBisTag`: Beim Ändern darf der letzte Tag stehen bleiben, auch wenn
 * er vorbei ist — sonst ließe sich an einer beendeten Abstimmung kein
 * Tippfehler im Titel mehr berichtigen. Ein NEUER letzter Tag liegt nie in
 * der Vergangenheit.
 */
export function abstimmungPruefen(
  roh: Record<string, unknown>, heute: string, bisherBisTag: string | null = null,
): Ergebnis<Abstimmungseingabe> {
  const titel = typeof roh.titel === 'string' ? roh.titel.trim() : ''
  if (titel.length < ABSTIMMUNG.titel.min) return nein(`Die Abstimmung braucht einen Titel (mindestens ${ABSTIMMUNG.titel.min} Zeichen).`)
  if (titel.length > ABSTIMMUNG.titel.max) return nein(`Der Titel ist zu lang (höchstens ${ABSTIMMUNG.titel.max} Zeichen).`)

  let beschreibung: string | null = null
  if (roh.beschreibung !== undefined && roh.beschreibung !== null) {
    if (typeof roh.beschreibung !== 'string') return nein('Die Beschreibung ist nicht lesbar.')
    const b = roh.beschreibung.trim()
    if (b.length > ABSTIMMUNG.beschreibung) return nein(`Die Beschreibung ist zu lang (höchstens ${ABSTIMMUNG.beschreibung} Zeichen).`)
    beschreibung = b || null
  }

  let unitIds: string[] = []
  if (roh.unitIds !== undefined && roh.unitIds !== null) {
    if (!Array.isArray(roh.unitIds) || roh.unitIds.some(u => typeof u !== 'string' || !u)) {
      return nein('Die Gruppen sind nicht lesbar.')
    }
    unitIds = Array.from(new Set(roh.unitIds as string[]))
  }

  if (!istTag(roh.bisTag)) return nein('Bis wann kann geantwortet werden? Der Tag muss die Form JJJJ-MM-TT haben.')
  if (roh.bisTag !== bisherBisTag) {
    if (roh.bisTag < heute) return nein('Der letzte Tag zum Antworten liegt in der Vergangenheit.')
    if (roh.bisTag > tagPlus(heute, ABSTIMMUNG.tageHoechstens)) {
      return nein('Der letzte Tag zum Antworten liegt mehr als ein Jahr voraus.')
    }
  }

  const fragen = fragenPruefen(roh.fragen)
  if (!fragen.ok) return fragen
  return { ok: true, wert: { titel, beschreibung, unitIds, bisTag: roh.bisTag, fragen: fragen.wert } }
}

/**
 * Sind zwei Fassungen der Fragen dieselben?
 *
 * Feld für Feld verglichen. Vorher stand hier `JSON.stringify(a) ===
 * JSON.stringify(b)` — und das war falsch: Die eine Fassung kommt aus der
 * Eingabe, die andere aus der Datenbank, und die gibt die Felder eines
 * gespeicherten Objekts in IHRER Reihenfolge zurück, nicht in der, in der
 * sie geschrieben wurden. Die beiden Zeichenketten waren deshalb nie gleich:
 * Ab der ersten Antwort ließ sich an einer Abstimmung nichts mehr ändern,
 * auch nicht der Titel. Gefunden hat es die Systemprüfung
 * (`al-kita-abstimmungen.mjs`), nicht der Modultest — der verglich zwei
 * Fassungen, die beide aus der Eingabe kamen.
 */
export function fragenGleich(a: Frage[], b: Frage[]): boolean {
  return a.length === b.length && a.every((f, i) => {
    const g = b[i]
    return f.id === g.id && f.text === g.text && f.art === g.art && f.pflicht === g.pflicht
      && (f.wenn?.frage ?? null) === (g.wenn?.frage ?? null)
      && (f.wenn?.option ?? null) === (g.wenn?.option ?? null)
      && f.optionen.length === g.optionen.length
      && f.optionen.every((o, j) => o.id === g.optionen[j].id && o.text === g.optionen[j].text)
  })
}

/** Ist diese Frage gestellt — bei dem, was bisher angekreuzt ist? */
export function istGestellt(frage: Frage, antwort: Antwort): boolean {
  return frage.wenn === null || (antwort[frage.wenn.frage] ?? []).includes(frage.wenn.option)
}

/**
 * §349 Welche Fragen sind gestellt — und was von dem, was angekreuzt ist, zählt?
 *
 * Für das Formular. In der Reihenfolge der Fragen gerechnet, genau wie
 * `antwortPruefen` es tut: Ob eine Folgefrage gestellt ist, hängt an dem, was
 * bei der früheren WIRKSAM angekreuzt ist — nicht an einem Kreuz von vorhin
 * bei einer Frage, die inzwischen selbst nicht mehr gestellt ist. Fragte das
 * Formular nur `istGestellt` mit allem, was je angekreuzt wurde, bliebe bei
 * einer Kette (C hängt an B, B an A) die Frage C stehen, nachdem A umgestellt
 * ist und B verschwunden — und der Server nähme sie nicht an.
 *
 * `wirksam` ist, was das Formular schickt: nur Kreuze bei gestellten Fragen.
 */
export function gestellteFragen(fragen: Frage[], antwort: Antwort): { fragen: Frage[]; wirksam: Antwort } {
  const wirksam: Antwort = {}
  const gestellt: Frage[] = []
  for (const f of fragen) {
    if (!istGestellt(f, wirksam)) continue
    gestellt.push(f)
    const gewaehlt = f.optionen.filter(o => (antwort[f.id] ?? []).includes(o.id)).map(o => o.id)
    if (gewaehlt.length > 0) wirksam[f.id] = gewaehlt
  }
  return { fragen: gestellt, wirksam }
}

/**
 * Eine Antwort prüfen und in die gespeicherte Form bringen.
 *
 * In der Reihenfolge der Fragen: Ob eine Folgefrage gestellt ist, hängt an
 * der schon GEPRÜFTEN Antwort auf die frühere. Was zu einer nicht gestellten
 * Frage mitkommt, fällt weg — das Formular blendet sie aus, ihre Kreuze von
 * vorhin dürfen die Antwort nicht aufhalten und sollen nicht gespeichert
 * werden. Eine Frage oder Möglichkeit, die es NICHT GIBT, ist dagegen ein
 * Fehler: Die Antwort gehört dann zu einer anderen Fassung.
 */
export function antwortPruefen(fragen: Frage[], roh: unknown): Ergebnis<Antwort> {
  if (!istObjekt(roh)) return nein('Die Antwort ist nicht lesbar.')
  for (const k of Object.keys(roh)) {
    if (!fragen.some(f => f.id === k)) return nein('Die Antwort passt nicht zu dieser Abstimmung — bitte die Seite neu laden.')
  }
  const antwort: Antwort = {}
  for (const f of fragen) {
    if (!istGestellt(f, antwort)) continue
    const r = roh[f.id]
    if (r !== undefined && r !== null && (!Array.isArray(r) || r.some(x => typeof x !== 'string'))) {
      return nein(`Die Antwort auf „${f.text}" ist nicht lesbar.`)
    }
    const gewaehlt = Array.from(new Set((r ?? []) as string[]))
    if (gewaehlt.some(id => !f.optionen.some(o => o.id === id))) {
      return nein('Die Antwort passt nicht zu dieser Abstimmung — bitte die Seite neu laden.')
    }
    if (f.art === 'eine' && gewaehlt.length > 1) return nein(`Bei „${f.text}" ist nur eine Antwort möglich.`)
    if (f.pflicht && gewaehlt.length === 0) return nein(`Bitte beantworten Sie „${f.text}".`)
    // In der Reihenfolge der Möglichkeiten, nicht der des Ankreuzens — dieselbe Antwort sieht immer gleich aus.
    if (gewaehlt.length > 0) antwort[f.id] = f.optionen.filter(o => gewaehlt.includes(o.id)).map(o => o.id)
  }
  if (Object.keys(antwort).length === 0) return nein('Es ist nichts angekreuzt.')
  return { ok: true, wert: antwort }
}

/** Eine gespeicherte Antwort lesen — was nicht die Form hat, zählt als leer. */
export function antwortAus(json: unknown): Antwort {
  if (!istObjekt(json)) return {}
  const a: Antwort = {}
  for (const [k, v] of Object.entries(json)) {
    if (Array.isArray(v) && v.every(x => typeof x === 'string')) a[k] = v as string[]
  }
  return a
}

/** Eine Antwort in Worten: je beantworteter Frage ihr Text und die Texte des Angekreuzten. */
export function antwortInWorten(fragen: Frage[], antwort: Antwort): { frage: string; antworten: string[] }[] {
  return fragen.flatMap(f => {
    const texte = f.optionen.filter(o => (antwort[f.id] ?? []).includes(o.id)).map(o => o.text)
    return texte.length > 0 ? [{ frage: f.text, antworten: texte }] : []
  })
}

export interface Auszaehlung {
  id: string
  text: string
  /** Bei wie vielen Antworten diese Frage gestellt war. */
  gestellt: number
  /** Bei wie vielen davon etwas angekreuzt ist. */
  beantwortet: number
  optionen: { id: string; text: string; stimmen: number }[]
}

/** Die Antworten auszählen — je Frage und Möglichkeit. */
export function auszaehlen(fragen: Frage[], antworten: Antwort[]): Auszaehlung[] {
  return fragen.map(f => ({
    id: f.id,
    text: f.text,
    gestellt: antworten.filter(a => istGestellt(f, a)).length,
    beantwortet: antworten.filter(a => (a[f.id] ?? []).length > 0).length,
    optionen: f.optionen.map(o => ({
      id: o.id, text: o.text, stimmen: antworten.filter(a => (a[f.id] ?? []).includes(o.id)).length,
    })),
  }))
}

/** Der Tag, an dem zählt, wen eine Abstimmung betrifft: heute — oder ihr letzter Tag, wenn der vorbei ist. */
export function stichtagVon(bisTag: string, heute: string): string {
  return heute < bisTag ? heute : bisTag
}
