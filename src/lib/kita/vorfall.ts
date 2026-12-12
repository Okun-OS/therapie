/**
 * §394 Vorfälle und Erste Hilfe — die Regel. Reine Rechnung; gelesen und
 * geschrieben wird in `vorfalldaten.ts`.
 *
 * WOHER DIE PFLICHT KOMMT
 * Jede Erste-Hilfe-Leistung ist aufzuzeichnen, auch die kleinste, und die
 * Aufzeichnung fünf Jahre aufzubewahren (§ 24 Abs. 6 DGUV Vorschrift 1) —
 * vertraulich. Für die Kinder einer Kindertageseinrichtung gilt das wie für
 * Beschäftigte (sie sind nach § 2 Abs. 1 Nr. 8 SGB VII versichert). Die
 * Quellen und was davon nur aus zweiter Hand gelesen ist, stehen im Konzept
 * (`KONZEPT-KINDER-ANWESENHEIT.md`, §12.1.19).
 *
 * DREI DINGE, DIE DARAUS FOLGEN
 *
 *   1. Die Grundlage ist die Pflicht, nicht die Einwilligung der Eltern. Ein
 *      Vorfall wird festgehalten, ob jemand eingewilligt hat oder nicht.
 *   2. Ein Eintrag wird nicht geändert, nur ergänzt. Ein Verbandbuch radiert
 *      nicht — was später dazukommt, steht als Nachtrag darunter. Die eine
 *      Ausnahme ist das Zurückziehen (§395): Steht ein Eintrag beim falschen
 *      Kind, muss er dort weg. Dann bleibt die Zeile — wer, wann, warum —,
 *      und der Inhalt geht. Etwas anderes kommt nie an seine Stelle.
 *   3. Ein Verbandbuch ist kein Lesebuch. Die Gruppe sieht im Dienst, was sie
 *      heute wissen muss (`fuerGruppeSichtbar`); alles andere sieht die
 *      Leitung.
 */

import { istUhrzeit } from './tagesliste'
import { tagPlus } from './gruppenbuch'

export const VORFALL = {
  /** Fünf Jahre, fest — keine Einstellung des Trägers. Gerechnet in ganzen Jahren, siehe `vorfallStichtag`. */
  aufbewahrungJahre: 5,
  /**
   * So viele Tage sieht die Gruppe im Dienst einen Eintrag noch, bei dem
   * nicht festgehalten ist, dass die Eltern informiert sind. Wer abends von
   * der Oma abgeholt wurde, dessen Eltern erfahren es am nächsten Morgen —
   * und die Kollegin vom Frühdienst muss sehen, dass das noch aussteht.
   */
  offenTage: 7,
  /**
   * §395 So lange kann einen Eintrag zurückziehen, wer ihn geschrieben hat —
   * für den Fall, dass er gleich merkt: falsches Kind. Danach nur die Leitung.
   */
  rueckzugMinuten: 30,
  /** Die Höchstlängen der Texte. Zu lang wird abgewiesen, nicht abgeschnitten. */
  laenge: { ort: 120, hergang: 2000, verletzung: 500, ersteHilfe: 500, ersthelfer: 120, zeugen: 240, nachtrag: 1000, rueckzugGrund: 300 },
} as const

/** Was ein Eintrag festhält — alles davon liegt verschlüsselt in EINEM Feld. */
export interface Vorfallinhalt {
  ort: string
  hergang: string
  /** Art und Umfang — auch „keine sichtbare Verletzung" ist eine Angabe. */
  verletzung: string
  ersteHilfe: string
  /** Wann geholfen wurde, „HH:MM". */
  hilfeUm: string
  /** Wer geholfen hat. */
  ersthelfer: string
  zeugen: string | null
  /** War eine ärztliche Behandlung nötig? */
  arzt: boolean
}

/** Die Pflichttexte, mit dem Wort, das im Fehlersatz steht. */
const PFLICHT: [keyof typeof VORFALL.laenge, string][] = [
  ['ort', 'der Ort'],
  ['hergang', 'was geschehen ist'],
  ['verletzung', 'die Verletzung (auch „keine sichtbare")'],
  ['ersteHilfe', 'welche Erste Hilfe geleistet wurde'],
  ['ersthelfer', 'wer geholfen hat'],
]

export type Vorfallpruefung =
  | { ok: true; um: string; inhalt: Vorfallinhalt; elternInformiert: boolean }
  | { ok: false; feld: string; text: string }

/**
 * Eine Eingabe prüfen. `tag` ist der Tag des Vorfalls, `jetzt` Tag und
 * Uhrzeit im Betrieb.
 *
 * Nichts wird ergänzt oder geraten — bis auf die Uhrzeit: Fehlt sie bei einem
 * Vorfall von HEUTE, ist es die jetzige (wer am Tablet tippt, steht neben dem
 * Kind). Für einen vergangenen Tag muss sie dastehen.
 *
 * `arzt` muss ausdrücklich Ja oder Nein sein. Ein fehlendes Häkchen ist kein
 * Nein: An der Antwort hängt, ob die Leitung an eine Unfallanzeige denken
 * muss.
 */
export function vorfallPruefen(
  roh: Record<string, unknown>, tag: string, jetzt: { tag: string; uhrzeit: string },
): Vorfallpruefung {
  const nein = (feld: string, text: string): Vorfallpruefung => ({ ok: false, feld, text })
  const heute = tag === jetzt.tag

  const um = roh.um === undefined || roh.um === null || roh.um === '' ? (heute ? jetzt.uhrzeit : null) : roh.um
  if (um === null) return nein('um', 'Für einen vergangenen Tag gehört die Uhrzeit des Vorfalls dazu.')
  if (!istUhrzeit(um)) return nein('um', 'Die Uhrzeit muss die Form HH:MM haben.')
  if (heute && um > jetzt.uhrzeit) return nein('um', 'Die Uhrzeit des Vorfalls liegt in der Zukunft.')

  const hilfeUm = roh.hilfeUm === undefined || roh.hilfeUm === null || roh.hilfeUm === '' ? um : roh.hilfeUm
  if (!istUhrzeit(hilfeUm)) return nein('hilfeUm', 'Die Uhrzeit der Ersten Hilfe muss die Form HH:MM haben.')
  if (hilfeUm < um) return nein('hilfeUm', 'Die Erste Hilfe kann nicht vor dem Vorfall liegen.')
  if (heute && hilfeUm > jetzt.uhrzeit) return nein('hilfeUm', 'Die Uhrzeit der Ersten Hilfe liegt in der Zukunft.')

  const texte: Record<string, string> = {}
  for (const [feld, wort] of PFLICHT) {
    const wert = roh[feld]
    if (typeof wert !== 'string' || !wert.trim()) return nein(feld, `Es fehlt: ${wort}.`)
    if (wert.trim().length > VORFALL.laenge[feld]) {
      return nein(feld, `Zu lang: ${wort} — höchstens ${VORFALL.laenge[feld]} Zeichen.`)
    }
    texte[feld] = wert.trim()
  }

  let zeugen: string | null = null
  if (roh.zeugen !== undefined && roh.zeugen !== null) {
    if (typeof roh.zeugen !== 'string') return nein('zeugen', 'Wer es gesehen hat, ist ein Text.')
    if (roh.zeugen.trim().length > VORFALL.laenge.zeugen) {
      return nein('zeugen', `Zu lang: wer es gesehen hat — höchstens ${VORFALL.laenge.zeugen} Zeichen.`)
    }
    zeugen = roh.zeugen.trim() || null
  }

  if (typeof roh.arzt !== 'boolean') {
    return nein('arzt', 'Bitte angeben, ob eine ärztliche Behandlung nötig war — Ja oder Nein.')
  }
  if (roh.elternInformiert !== undefined && typeof roh.elternInformiert !== 'boolean') {
    return nein('elternInformiert', 'Ob die Eltern informiert sind, ist Ja oder Nein.')
  }

  return {
    ok: true, um,
    inhalt: {
      ort: texte.ort, hergang: texte.hergang, verletzung: texte.verletzung, ersteHilfe: texte.ersteHilfe,
      hilfeUm, ersthelfer: texte.ersthelfer, zeugen, arzt: roh.arzt,
    },
    elternInformiert: roh.elternInformiert === true,
  }
}

/** Ein Nachtrag: ein Text, nicht leer, nicht zu lang. */
export function nachtragPruefen(wert: unknown): { ok: true; text: string } | { ok: false; text: string } {
  if (typeof wert !== 'string' || !wert.trim()) return { ok: false, text: 'Der Nachtrag ist leer.' }
  if (wert.trim().length > VORFALL.laenge.nachtrag) {
    return { ok: false, text: `Ein Nachtrag hat höchstens ${VORFALL.laenge.nachtrag} Zeichen.` }
  }
  return { ok: true, text: wert.trim() }
}

/** §395 Die Begründung eines Zurückziehens: ein Text, nicht leer, nicht zu lang. Ohne sie geht es nicht. */
export function rueckzugPruefen(wert: unknown): { ok: true; grund: string } | { ok: false; text: string } {
  if (typeof wert !== 'string' || !wert.trim()) {
    return { ok: false, text: 'Bitte kurz begründen, warum der Eintrag zurückgezogen wird.' }
  }
  if (wert.trim().length > VORFALL.laenge.rueckzugGrund) {
    return { ok: false, text: `Die Begründung hat höchstens ${VORFALL.laenge.rueckzugGrund} Zeichen.` }
  }
  return { ok: true, grund: wert.trim() }
}

/**
 * §395 Wer darf einen Eintrag zurückziehen?
 *
 * Die Leitung jeden ihrer Häuser, jederzeit — ein Eintrag beim falschen Kind
 * ist ein falsches Datum über dieses Kind und muss weg können, auch nach
 * Wochen. Wer ihn geschrieben hat, in der ersten halben Stunde. Sonst
 * niemand: Ein Verbandbuch, aus dem jede Kollegin streichen kann, ist keines.
 */
export function rueckzugErlaubt(e: { leitung: boolean; eigen: boolean; eingetragenAm: Date; jetzt: Date }): boolean {
  if (e.leitung) return true
  return e.eigen && e.jetzt.getTime() - e.eingetragenAm.getTime() <= VORFALL.rueckzugMinuten * 60_000
}

/**
 * Bis einschließlich dieses Tages gehen die Einträge.
 *
 * Ein Eintrag aus dem Jahr J bleibt bis zum Ablauf von J + 5 — dieselbe
 * Jahresrechnung wie bei der Anwesenheit (`stichtag` im Löschkonzept). Am
 * 12.12.2026 heißt das: alles bis 31.12.2020. „Mindestens fünf Jahre" ist
 * damit für jeden Eintrag erfüllt; der vom 1. Januar bleibt fast sechs.
 */
export function vorfallStichtag(heute: string): string {
  return `${Number(heute.slice(0, 4)) - VORFALL.aufbewahrungJahre - 1}-12-31`
}

/**
 * §398 Für welche Jahre es das Verbandbuch eines Hauses geben kann: das
 * laufende und die davor, aus denen noch etwas aufbewahrt wird — was älter
 * ist, hat der tägliche Lauf gelöscht (`vorfallStichtag`). Das neueste zuerst.
 */
export function buchjahre(heute: string): number[] {
  const jahr = Number(heute.slice(0, 4))
  const erstes = Number(vorfallStichtag(heute).slice(0, 4)) + 1
  return Array.from({ length: jahr - erstes + 1 }, (_, i) => jahr - i)
}

export type Tagpruefung =
  | { ok: true }
  | { ok: false; status: number; grund: 'zukunft' | 'nur_heute' | 'zu_alt'; text: string }

/**
 * Für welchen Tag darf wer einen Vorfall festhalten?
 *
 * Die Gruppe für HEUTE. Für einen vergangenen Tag trägt die Leitung nach —
 * ein später Eintrag ist besser als keiner, und er zeigt von selbst, dass er
 * später kam (der Zeitpunkt des Eintragens steht dabei). Nur nicht für einen
 * Tag, dessen Einträge der nächste tägliche Lauf schon wieder löschen würde.
 */
export function tagErlaubt(tag: string, heute: string, leitung: boolean): Tagpruefung {
  if (tag > heute) return { ok: false, status: 400, grund: 'zukunft', text: 'Der Tag des Vorfalls liegt in der Zukunft.' }
  if (!leitung && tag !== heute) {
    return {
      ok: false, status: 403, grund: 'nur_heute',
      text: 'Im Dienst wird ein Vorfall für heute festgehalten. Für einen vergangenen Tag trägt die Leitung nach.',
    }
  }
  if (tag <= vorfallStichtag(heute)) {
    return {
      ok: false, status: 409, grund: 'zu_alt',
      text: `Dieser Tag liegt zu weit zurück: Aufzeichnungen über Erste Hilfe werden ${VORFALL.aufbewahrungJahre} Jahre aufbewahrt.`,
    }
  }
  return { ok: true }
}

/**
 * Sieht die Gruppe im Dienst diesen Eintrag?
 *
 * Den von heute — und, bis zu sieben Tage zurück, den, bei dem noch nicht
 * festgehalten ist, dass die Eltern informiert sind. Was älter ist oder
 * erledigt, sieht die Leitung.
 *
 * §395 Ein zurückgezogener steht HEUTE noch da (als zurückgezogen — die
 * Kollegin, die ihn vorhin gelesen hat, soll sehen, dass er nicht mehr
 * gilt). An den Tagen danach nicht: An ihm ist nichts mehr offen.
 */
export function fuerGruppeSichtbar(
  v: { datum: string; elternInformiert: boolean; zurueckgezogen: boolean }, heute: string,
): boolean {
  if (v.datum === heute) return true
  if (v.zurueckgezogen) return false
  return !v.elternInformiert && v.datum < heute && v.datum >= tagPlus(heute, -VORFALL.offenTage)
}

/**
 * §396 Was die Zeile eines Kindes in der Gruppenliste vom Verbandbuch zeigt.
 *
 * DASS heute Erste Hilfe geleistet wurde (`um`: die Uhrzeit des letzten
 * Eintrags von heute, sonst `null`), und OB noch offen ist, dass die Eltern
 * es erfahren. Kein Inhalt — die Liste lädt bei jedem Buchen neu und liegt
 * offen im Gruppenraum; was geschah, steht erst hinter dem Knopf
 * „Verbandbuch", und dessen Öffnen steht im Zugriffsprotokoll.
 *
 * Gerechnet wird aus denselben Einträgen, die die Gruppe sehen darf
 * (`fuerGruppeSichtbar`), ohne die zurückgezogenen: An denen ist nichts
 * mehr zu tun. `null`, wenn es nichts zu zeigen gibt.
 */
export function ersteHilfeFuerListe(
  eintraege: { datum: string; um: string; elternInformiert: boolean }[], heute: string,
): { um: string | null; offen: boolean } | null {
  const sichtbar = eintraege.filter(e => fuerGruppeSichtbar({ ...e, zurueckgezogen: false }, heute))
  if (sichtbar.length === 0) return null
  const vonHeute = sichtbar.filter(e => e.datum === heute).map(e => e.um).sort()
  return { um: vonHeute.length > 0 ? vonHeute[vonHeute.length - 1] : null, offen: sichtbar.some(e => !e.elternInformiert) }
}

/** §396 Dasselbe in einem Satz — so steht es in der Zeile des Kindes. */
export function ersteHilfeInWorten(e: { um: string | null; offen: boolean }): string {
  if (e.um === null) return 'Erste Hilfe an einem der letzten Tage — Eltern noch nicht informiert'
  return `Erste Hilfe heute, ${e.um} Uhr${e.offen ? ' — Eltern noch nicht informiert' : ''}`
}

/** Der Inhalt als Text für das verschlüsselte Feld. */
export const inhaltPacken = (inhalt: Vorfallinhalt): string => JSON.stringify(inhalt)

/**
 * Den Inhalt aus dem entschlüsselten Text lesen. `null`, wenn er sich nicht
 * lesen lässt — etwa nach einem Wechsel des Schlüssels. Dann steht am Eintrag
 * „nicht lesbar", und die Zeile mit Tag und Uhrzeit bleibt.
 */
export function inhaltLesen(klartext: string | null | undefined): Vorfallinhalt | null {
  if (!klartext) return null
  try {
    const i = JSON.parse(klartext) as Partial<Vorfallinhalt> | null
    if (!i || typeof i !== 'object') return null
    const text = (w: unknown) => (typeof w === 'string' ? w : '')
    return {
      ort: text(i.ort), hergang: text(i.hergang), verletzung: text(i.verletzung), ersteHilfe: text(i.ersteHilfe),
      hilfeUm: text(i.hilfeUm), ersthelfer: text(i.ersthelfer),
      zeugen: typeof i.zeugen === 'string' && i.zeugen ? i.zeugen : null, arzt: i.arzt === true,
    }
  } catch {
    return null
  }
}

/**
 * Was die Antwort dazusagt, wenn eine ärztliche Behandlung nötig war. Das
 * Programm entscheidet NICHT, ob eine Unfallanzeige fällig ist (§ 193
 * SGB VII) — es erinnert daran.
 */
export const UNFALLANZEIGE_HINWEIS =
  'Bei ärztlicher Behandlung kann eine Unfallanzeige an die Unfallkasse fällig sein. Ob und bis wann, entscheidet die Leitung.'
