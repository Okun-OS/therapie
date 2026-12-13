/**
 * §328 Die freien Felder des Trägers in der Kinderakte — die Regeln.
 * Reine Rechnung, ohne Datenbank.
 *
 * WAS ES IST
 * Jeder Träger führt in der Akte eines Kindes Angaben, die kein Programm
 * vorhersieht: ob das Kind schwimmen darf, bei welcher Kasse es versichert
 * ist, ob die Eltern Fotos erlauben. Der Träger legt diese Felder selbst an;
 * die Leitung füllt sie je Kind.
 *
 * WAS DER TRÄGER ZU JEDEM FELD SAGEN MUSS
 *   – Wer es sieht: nur die Leitung — oder auch die Gruppe im Dienst. Eine
 *     Schwimmerlaubnis nützt nichts, wenn sie nur im Büro steht; die
 *     Krankenkasse geht an der Garderobe niemanden etwas an.
 *   – Ob es eine BESONDERE Angabe ist (Art. 9 DSGVO: Gesundheit, Religion,
 *     Herkunft). Dann braucht sie eine Grundlage, und die steht am Feld:
 *     die Einwilligung der Sorgeberechtigten (dann gehört zu jedem Wert der
 *     Tag, an dem sie erteilt wurde) oder ein Gesetz (dann steht die
 *     Vorschrift dabei).
 *
 * WAS DAS PROGRAMM NICHT KANN
 * Beurteilen, ob eine Angabe zulässig ist. Es stellt die Frage — und es
 * fragt nach, wenn ein Feld nach Gesundheit klingt und nicht so angelegt
 * wird (`klingtBesonders`). Entscheiden muss der Träger.
 */

export const AKTENFELDER = {
  /** So viele Felder je Träger. Eine Akte mit hundert freien Feldern füllt niemand mehr aus. */
  hoechstens: 25,
  name: { von: 2, bis: 60 },
  text: { bis: 200 },
  auswahl: { von: 2, bis: 12, laenge: 40 },
  vorschrift: { von: 5, bis: 200 },
} as const

export const FELDARTEN = ['text', 'ja_nein', 'datum', 'auswahl'] as const
export type Feldart = typeof FELDARTEN[number]
export const SICHTBARKEITEN = ['leitung', 'gruppe'] as const
export type Sichtbarkeit = typeof SICHTBARKEITEN[number]
export const GRUNDLAGEN = ['einwilligung', 'gesetz'] as const
export type Grundlage = typeof GRUNDLAGEN[number]

export interface Aktenfeld {
  name: string
  art: Feldart
  /** Die Möglichkeiten eines Auswahlfelds — sonst leer. */
  auswahl: string[]
  sichtbarFuer: Sichtbarkeit
  /** Eine besondere Angabe nach Art. 9 DSGVO. */
  besonders: boolean
  /** Nur bei einer besonderen Angabe: worauf sie sich stützt. */
  grundlage: Grundlage | null
  /** Nur bei `gesetz`: die Vorschrift, in Worten. */
  vorschrift: string | null
}

const eng = (text: string) => text.trim().replace(/\s+/g, ' ')
const gleich = (a: string, b: string) => eng(a).toLocaleLowerCase('de') === eng(b).toLocaleLowerCase('de')

/**
 * Wortstämme, bei denen das Programm nachfragt. Keine Rechtsauskunft — eine
 * Erinnerung. „Arzt" steht nicht darin: Der Name der Kinderärztin ist ein
 * Kontakt, keine Angabe zur Gesundheit. Und nicht „krank" allein — sonst
 * fragte das Programm bei „Krankenkasse" nach, dem häufigsten freien Feld
 * überhaupt, und wer bei jeder zweiten Eingabe gefragt wird, liest die Frage
 * nicht mehr.
 */
const STAEMME = [
  'allerg', 'unverträgl', 'krankheit', 'erkrank', 'chronisch', 'diagnos', 'impf', 'masern', 'medikament', 'behinder', 'förderbedarf',
  'integrationsstatus', 'therap', 'pflegegrad', 'gesundheit', 'asthma', 'epilep', 'diabet',
  'religion', 'konfession', 'glaube', 'herkunft', 'ethni',
]

/**
 * Klingt der Name eines Feldes nach einer besonderen Angabe? Gibt das Wort
 * zurück, an dem es hängt — oder `null`.
 *
 * IRGENDWO im Wort gesucht, nicht nur am Anfang: Im Deutschen steht das
 * Wort, um das es geht, am ENDE — „Nussallergie", „Schutzimpfung",
 * „Vorerkrankungen". Der Preis ist ein seltener Fehlalarm („Schimpfwort"
 * enthält „impf"); er kostet eine Antwort auf eine Rückfrage. Der umgekehrte
 * Fehler — „Lebensmittelallergien" ohne Rückfrage — kostet mehr.
 */
export function klingtBesonders(name: string): string | null {
  // Als `new RegExp`: Die Schreibweise mit /…/u lässt der Übersetzer für das Ziel dieses Projekts nicht zu.
  const worte = name.toLocaleLowerCase('de').split(new RegExp('[^\\p{L}]+', 'u')).filter(Boolean)
  for (const wort of worte) {
    if (STAEMME.some(s => wort.includes(s))) return wort
  }
  return null
}

type Ergebnis<T> = { ok: true } & T | { ok: false; text: string; grund?: string }

/**
 * Eine Felddefinition prüfen — beim Anlegen und beim Ändern.
 *
 *   `andereNamen`  die Namen der ANDEREN Felder des Trägers
 *   `trotzdem`     die Antwort auf die Rückfrage „klingt nach Gesundheit"
 */
export function feldPruefen(roh: unknown, andereNamen: string[], trotzdem = false): Ergebnis<{ feld: Aktenfeld }> {
  const e = (roh && typeof roh === 'object' ? roh : {}) as Record<string, unknown>

  const name = typeof e.name === 'string' ? eng(e.name) : ''
  if (name.length < AKTENFELDER.name.von) return { ok: false, text: 'Das Feld braucht einen Namen.' }
  if (name.length > AKTENFELDER.name.bis) return { ok: false, text: `Der Name ist zu lang (höchstens ${AKTENFELDER.name.bis} Zeichen).` }
  if (andereNamen.some(n => gleich(n, name))) return { ok: false, text: `Ein Feld „${name}" gibt es schon.` }

  if (!FELDARTEN.includes(e.art as Feldart)) return { ok: false, text: 'Welche Art von Angabe ist es — Text, Ja/Nein, Datum oder Auswahl?' }
  const art = e.art as Feldart

  let auswahl: string[] = []
  if (art === 'auswahl') {
    if (!Array.isArray(e.auswahl)) return { ok: false, text: 'Ein Auswahlfeld braucht seine Möglichkeiten.' }
    auswahl = e.auswahl.map(x => (typeof x === 'string' ? eng(x) : '')).filter(Boolean)
    if (auswahl.length < AKTENFELDER.auswahl.von) return { ok: false, text: 'Ein Auswahlfeld braucht mindestens zwei Möglichkeiten.' }
    if (auswahl.length > AKTENFELDER.auswahl.bis) return { ok: false, text: `Höchstens ${AKTENFELDER.auswahl.bis} Möglichkeiten.` }
    if (auswahl.some(x => x.length > AKTENFELDER.auswahl.laenge)) return { ok: false, text: `Eine Möglichkeit ist zu lang (höchstens ${AKTENFELDER.auswahl.laenge} Zeichen).` }
    if (auswahl.some((x, i) => auswahl.findIndex(y => gleich(x, y)) !== i)) return { ok: false, text: 'Eine Möglichkeit steht doppelt da.' }
  }

  if (!SICHTBARKEITEN.includes(e.sichtbarFuer as Sichtbarkeit)) return { ok: false, text: 'Wer soll das Feld sehen — nur die Leitung oder auch die Gruppe?' }
  const sichtbarFuer = e.sichtbarFuer as Sichtbarkeit

  const besonders = e.besonders === true
  if (!besonders) {
    const wort = klingtBesonders(name)
    if (wort && !trotzdem) {
      return {
        ok: false, grund: 'besonders_fragen',
        text: `„${name}" klingt nach einer Angabe zur Gesundheit, zur Religion oder zur Herkunft. Solche Angaben sind besonders geschützt `
          + '(Art. 9 DSGVO) und brauchen eine eigene Grundlage. Ist es keine, lässt sich das Feld trotzdem so anlegen.',
      }
    }
    return { ok: true, feld: { name, art, auswahl, sichtbarFuer, besonders: false, grundlage: null, vorschrift: null } }
  }

  if (!GRUNDLAGEN.includes(e.grundlage as Grundlage)) {
    return { ok: false, text: 'Eine besondere Angabe braucht eine Grundlage: die Einwilligung der Sorgeberechtigten oder ein Gesetz.' }
  }
  const grundlage = e.grundlage as Grundlage
  let vorschrift: string | null = null
  if (grundlage === 'gesetz') {
    vorschrift = typeof e.vorschrift === 'string' ? eng(e.vorschrift) : ''
    if (vorschrift.length < AKTENFELDER.vorschrift.von) return { ok: false, text: 'Welche Vorschrift verlangt die Angabe? Bitte nennen (z. B. „§ 20 Abs. 9 IfSG").' }
    if (vorschrift.length > AKTENFELDER.vorschrift.bis) return { ok: false, text: `Die Vorschrift ist zu lang (höchstens ${AKTENFELDER.vorschrift.bis} Zeichen).` }
  }
  return { ok: true, feld: { name, art, auswahl, sichtbarFuer, besonders: true, grundlage, vorschrift } }
}

const DATUM = /^\d{4}-\d{2}-\d{2}$/
function istDatum(wert: unknown): wert is string {
  if (typeof wert !== 'string' || !DATUM.test(wert)) return false
  const [j, m, t] = wert.split('-').map(Number)
  const d = new Date(Date.UTC(j, m - 1, t))
  return d.getUTCFullYear() === j && d.getUTCMonth() === m - 1 && d.getUTCDate() === t
}

/**
 * Den Wert eines Feldes für ein Kind prüfen.
 *
 * Leer heißt: Der Eintrag geht (`wert: null`). Bei einer besonderen Angabe,
 * die auf der Einwilligung beruht, gehört zu jedem Wert der Tag der
 * Einwilligung — ohne ihn wird nichts gespeichert.
 */
export function wertPruefen(
  feld: Pick<Aktenfeld, 'name' | 'art' | 'auswahl' | 'besonders' | 'grundlage'>,
  roh: unknown, einwilligungAm: unknown, heute: string,
): Ergebnis<{ wert: string | null; einwilligungAm: string | null }> {
  let wert: string
  if (roh === null || roh === undefined || roh === '') return { ok: true, wert: null, einwilligungAm: null }
  if (feld.art === 'ja_nein') {
    if (roh === true || roh === 'ja') wert = 'ja'
    else if (roh === false || roh === 'nein') wert = 'nein'
    else return { ok: false, text: `„${feld.name}": ja oder nein?` }
  } else if (typeof roh !== 'string') {
    return { ok: false, text: `„${feld.name}": Der Wert ist ungültig.` }
  } else if (feld.art === 'datum') {
    if (!istDatum(roh)) return { ok: false, text: `„${feld.name}": Das ist kein gültiges Datum.` }
    wert = roh
  } else if (feld.art === 'auswahl') {
    const treffer = feld.auswahl.find(x => x === roh)
    if (!treffer) return { ok: false, text: `„${feld.name}": Diese Möglichkeit gibt es nicht.` }
    wert = treffer
  } else {
    wert = roh.trim()
    if (!wert) return { ok: true, wert: null, einwilligungAm: null }
    if (wert.length > AKTENFELDER.text.bis) return { ok: false, text: `„${feld.name}": zu lang (höchstens ${AKTENFELDER.text.bis} Zeichen).` }
  }

  if (feld.besonders && feld.grundlage === 'einwilligung') {
    if (!istDatum(einwilligungAm)) {
      return {
        ok: false, grund: 'einwilligung_fehlt',
        text: `„${feld.name}" ist eine besonders geschützte Angabe. Sie darf nur mit der Einwilligung der Sorgeberechtigten gespeichert werden — `
          + 'bitte den Tag eintragen, an dem sie erteilt wurde.',
      }
    }
    if (einwilligungAm > heute) return { ok: false, text: `„${feld.name}": Der Tag der Einwilligung liegt in der Zukunft.` }
    return { ok: true, wert, einwilligungAm }
  }
  return { ok: true, wert, einwilligungAm: null }
}

/** Der Wert, wie er auf dem Bildschirm und in der Auskunft steht. */
export function wertText(art: Feldart, wert: string): string {
  if (art === 'datum' && DATUM.test(wert)) return `${wert.slice(8, 10)}.${wert.slice(5, 7)}.${wert.slice(0, 4)}`
  return wert
}
