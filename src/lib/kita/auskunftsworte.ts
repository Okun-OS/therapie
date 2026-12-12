/**
 * §327 Die Auskunft über ein Kind in Worten — Feldnamen und Werte, wie Eltern
 * sie lesen. Reine Rechnung.
 *
 * WAS HIER VORHER WAR, UND WARUM ES FALSCH WAR
 * Die Worte standen im Bildschirm (`Kinderverwaltung.tsx`): eine Liste von
 * Feldnamen und eine Handvoll übersetzter Werte. Was dort fehlte, stand auf
 * dem Blatt, wie es in der Datenbank heißt — und es fehlte mit jeder Stufe
 * mehr, weil niemand beim Bauen eines neuen Feldes an diese Liste dachte:
 *
 *   „elternzugang", „bestaetigt", „abholungGemeldetUm", „createdAt",
 *   „elternBenachrichtigtAm", „antwort", „antwortAm" als Feldnamen;
 *   „kontakte", „auskunft", „nicht_erschienen", „spaeter", „bestaetigt",
 *   „gemeldet" als Werte; und über der Meldung „nicht erschienen" stand
 *   „Art des Zugriffs".
 *
 * Dazu schrieb der BROWSER die Zeitpunkte, in seiner Sprache und seiner
 * Zeitzone: Auf einem englisch eingestellten Gerät stand „Dec 8, 2026" in
 * einem deutschen Blatt.
 *
 * Jetzt schreibt der Server die Worte (`inWorten`), mit der Uhr des Betriebs,
 * und liefert sie neben den Rohdaten aus. Die Systemprüfung liest die Antwort
 * für ein Kind, zu dem in jedem Abschnitt etwas steht, und verlangt für jedes
 * Feld einen Namen — ein neues Feld ohne Namen fällt dort auf, nicht erst
 * den Eltern.
 */

import { tagIn, uhrzeitIn } from '@/lib/zeitzone'
import { zugriffFuerEltern } from './zugriffsarten'
import { WIEDERHOLUNG_TEXT } from './termine'

const WOCHENTAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']

const FELDNAMEN: Record<string, string> = {
  vorname: 'Vorname', nachname: 'Nachname', geburtsdatum: 'Geburtsdatum',
  betreuungVon: 'Betreuung ab', betreuungBis: 'Betreuung bis', hinweis: 'Hinweis',
  angelegtAm: 'Angelegt am', gruppe: 'Gruppe', von: 'Von', bis: 'Bis', wochentag: 'Wochentag',
  gueltigBis: 'Galt bis', betreuungszeiten: 'Betreuungszeiten',
  name: 'Name', verhaeltnis: 'Verhältnis', telefon: 'Telefon',
  sorgeberechtigt: 'Sorgeberechtigt', abholberechtigt: 'Abholberechtigt',
  notfallkontakt: 'Notfallkontakt', abholenVon: 'Vollmacht ab', abholenBis: 'Vollmacht bis',
  status: 'Stand der Eintragung', eingetragenAm: 'Eingetragen am', bestaetigtAm: 'Bestätigt am',
  widerrufenAm: 'Widerrufen am', elternzugang: 'Eltern-Zugang',
  datum: 'Datum', kommen: 'Gekommen', gehen: 'Gegangen',
  erfasstDurch: 'Erfasst durch', gehenErfasstDurch: 'Gehen erfasst durch',
  bestaetigt: 'Von der Einrichtung bestätigt', abholungGemeldetUm: 'Abholung von den Eltern gemeldet um',
  abgeholtVon: 'Abgeholt von', grund: 'Grund', gemeldetAm: 'Gemeldet am',
  art: 'Art', am: 'Zeitpunkt',
  createdAt: 'Festgehalten am', elternBenachrichtigtAm: 'Eltern benachrichtigt am',
  antwort: 'Antwort der Eltern', antwortAm: 'Geantwortet am',
  // §328 Die weiteren Angaben in der Akte.
  angabe: 'Angabe', eintrag: 'Eintrag', besondersGeschuetzt: 'Besonders geschützt (Art. 9 DSGVO)',
  grundlage: 'Beruht auf', einwilligungAm: 'Einwilligung erteilt am',
  // §348 Die Antworten auf Abstimmungen.
  abstimmung: 'Abstimmung', antworten: 'Antwort',
  // §351 Der feste Heimweg.
  um: 'Uhrzeit',
  // §353 Die Teilnahme an Terminen.
  termin: 'Termin', ersterTag: 'Erster Tag', letzterTag: 'Letzter Tag', wiederholung: 'Wiederholung',
  beantwortetDurch: 'Eingetragen durch', beantwortetAm: 'Zuletzt geändert am',
  // §356 Die Erklärungen der Eltern zum Heimweg.
  eingereichtAm: 'Eingereicht am', erklaertVon: 'Erklärt von', unterschrift: 'Unterschrieben mit',
  // §394 Vorfälle und Erste Hilfe.
  ort: 'Ort', hergang: 'Was geschehen ist', verletzung: 'Verletzung', ersteHilfe: 'Erste Hilfe',
  hilfeUm: 'Geholfen um', arzt: 'Ärztliche Behandlung nötig',
  elternInformiertAm: 'Dass die Eltern informiert sind, festgehalten am',
  zumVorfallVom: 'Nachtrag zum Vorfall vom', nachtrag: 'Nachtrag', nachgetragenAm: 'Nachgetragen am',
  // §395 Ein zurückgezogener Eintrag: nur noch, wann.
  zurueckgezogenAm: 'Zurückgezogen (der Inhalt ist gelöscht) am',
  // §390 Der Chip.
  nummerEndetAuf: 'Die Nummer endet auf', ausgegebenAm: 'Zugewiesen am',
  wortlaut: 'Wortlaut', erklaert: 'Erklärt wurde', hinweise: 'Hinweise zu den Tagen',
  sofortEntfallen: '„Geht allein" sofort entfallen am', stand: 'Stand', seit: 'Seit',
  // §366 Die Antworten auf Einwilligungen.
  thema: 'Thema', gefragtBis: 'Die Einrichtung fragt danach nicht mehr seit',
  // §375 Die Geräte, auf denen der Eltern-Zugang Mitteilungen zeigt — in der Auskunft steht nur, seit wann.
  eingeschaltetAm: 'Eingeschaltet am',
}

/** Wo dasselbe Feld in einem Abschnitt etwas anderes heißt. */
const JE_DATENART: Record<string, Record<string, string>> = {
  zugriffe: { art: 'Was geschah' },
  heimweg: { art: 'Vereinbart' },
  // §356 Der Satz, mit dem die Einrichtung abgelehnt hat — nicht der Grund einer Abmeldung.
  erklaerungen: { grund: 'Begründung der Einrichtung' },
  // §366 Bei einer Einwilligung ist die „Antwort" keine auf eine Meldung, und der Zeitpunkt ist der der Erklärung.
  einwilligungen: { antwort: 'Antwort', am: 'Erklärt am' },
  meldungen: { art: 'Meldung', datum: 'Tag', createdAt: 'Festgestellt am' },
}

const QUELLEN: Record<string, string> = {
  fachkraft: 'die Einrichtung',
  eltern: 'Eltern',
  tuer: 'Eltern, am Türschild',
  chip: 'das Kind selbst, mit seinem Chip',
  // §326 Von der Leitung für einen vergangenen Tag nachgetragen — nicht an dem Tag gebucht.
  nachtrag: 'die Einrichtung, nachgetragen',
}

/** Werte, die in der Datenbank ein Kennwort sind — je Feld, wo nötig je Abschnitt (`abschnitt.feld`). */
const WERTE: Record<string, Record<string, string>> = {
  erfasstDurch: QUELLEN,
  gehenErfasstDurch: QUELLEN,
  status: {
    gemeldet: 'von den Eltern eingetragen, noch nicht bestätigt',
    bestaetigt: 'bestätigt',
    widerrufen: 'widerrufen',
  },
  elternzugang: {
    eingerichtet: 'eingerichtet',
    eingeladen: 'eingeladen, noch nicht angenommen',
    keiner: 'keiner',
  },
  beantwortetDurch: { eltern: 'Eltern', einrichtung: 'die Einrichtung' },
  'heimweg.art': { allein: 'geht allein', abholung: 'wird abgeholt' },
  // §353 Dieselben Worte wie in der Liste der Termine — „einmalig", „jede Woche".
  'teilnahmen.wiederholung': WIEDERHOLUNG_TEXT,
  'meldungen.art': { nicht_erschienen: 'Das Kind war zur erwarteten Zeit nicht da' },
  'meldungen.antwort': { spaeter: 'Das Kind kommt später', abgemeldet: 'Für den Tag abgemeldet' },
}

/** Hat das Feld einen Namen? Die Prüfungen fragen das — die Auskunft selbst zeigt ein namenloses Feld trotzdem. */
export function auskunftsfeldBekannt(datenart: string, feld: string): boolean {
  return !!(JE_DATENART[datenart]?.[feld] ?? FELDNAMEN[feld])
}

/** Der Name eines Feldes, wie er auf dem Blatt steht. Ein unbekanntes behält seinen — lieber ein Kennwort als ein fehlendes Datum. */
export function auskunftsfeld(datenart: string, feld: string): string {
  return JE_DATENART[datenart]?.[feld] ?? FELDNAMEN[feld] ?? feld
}

const datumKurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`

/** Ein Zeitpunkt, wie er auf dem Blatt steht: „08.12.2026, 14:05 Uhr" — in der Uhr des Betriebs. */
export const zeitpunkt = (d: Date) => `${datumKurz(tagIn(d))}, ${uhrzeitIn(d)} Uhr`

/** Der Wert eines Feldes in Worten. */
export function auskunftswert(datenart: string, feld: string, wert: unknown): string {
  if (wert === null || wert === undefined || wert === '') return '—'
  if (typeof wert === 'boolean') return wert ? 'ja' : 'nein'
  if (wert instanceof Date) return Number.isNaN(wert.getTime()) ? '—' : zeitpunkt(wert)
  if (feld === 'wochentag' && typeof wert === 'number') return WOCHENTAGE[wert - 1] ?? String(wert)
  if (typeof wert === 'string') {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(wert)) {
      const d = new Date(wert)
      if (!Number.isNaN(d.getTime())) return zeitpunkt(d)
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(wert)) return datumKurz(wert)
    if (datenart === 'zugriffe' && feld === 'art') return zugriffFuerEltern(wert)
    const worte = WERTE[`${datenart}.${feld}`] ?? WERTE[feld]
    if (worte && worte[wert]) return worte[wert]
  }
  return String(wert)
}

/** Eine Zeile der Auskunft in Worten: je Feld der Name und der Wert, in der Reihenfolge der Zeile. */
export function inWorten(datenart: string, zeile: Record<string, unknown>): { name: string; wert: string }[] {
  return Object.entries(zeile).map(([feld, wert]) => ({
    name: auskunftsfeld(datenart, feld),
    wert: auskunftswert(datenart, feld, wert),
  }))
}
