/**
 * §342 Die einzelne Abrechnung von Hand — was sie darf, und was sie dazu sagt.
 *
 * WAS VORHER GALT
 * Auf der Abrechnungsseite gibt es neben dem Lohnlauf („Abrechnung vorbereiten")
 * einen zweiten Weg zu einer Abrechnung: „Einzelne Abrechnung von Hand"
 * (`POST /api/payroll`). Er baute die Eingabe des Rechenkerns aus dem, was die
 * Maske schickt, und nahm aus den Lohn-Stammdaten nur einen Teil. Die
 * Beschäftigungsart gehörte nicht dazu. Gemessen am 09.12.2026: Stammdaten
 * „Minijob, 550 €, Pauschsteuer" — von Hand gerechnet 116,33 € Abzug (Rente
 * 51,15 €, Kranken 48,13 €, Pflege 9,90 €, Arbeitslosen 7,15 €), netto
 * 433,67 €; im Lohnlauf dieselbe Person: 19,80 € Abzug, netto 530,20 €.
 * Daneben stand „… ist aber als reguläre Beschäftigung geführt. Bitte prüfen,
 * ob ein Minijob vorliegt" — obwohl es in den Stammdaten steht. Gefunden beim
 * Durchlesen von §335, mit der Frage, wer den Rechenkern sonst noch aufruft;
 * jede Prüfung zum Minijob hatte den Lauf geprüft.
 *
 * Und es war nicht nur die Beschäftigungsart. Der Einzelweg kannte auch nicht
 * den Abrechnungsmonat, die Umlagesätze der Kasse, eine weitere Beschäftigung,
 * den Teilmonat — und ging an allem vorbei, was der Lauf sonst noch
 * berücksichtigt: Einmalzahlungen, Korrekturen aus aufgerollten Monaten,
 * Pfändungen, betriebliche Altersvorsorge, Kurzarbeit. Gespeichert wurde nur
 * ein Teil der Felder; überschrieb der Einzelweg einen Entwurf des Laufs,
 * blieben dessen übrige Felder stehen (die Beschäftigungsart, die
 * Pauschsteuer, die Umlagen, die Einmalzahlung) — neben einem neuen Brutto.
 *
 * WAS JETZT GILT
 * Der Einzelweg bleibt, was er ist: eine Abrechnung aus EINGEGEBENEN Stunden
 * und Beträgen. Aber:
 *   1. Was die Stammdaten wissen und die Maske nicht fragt, kommt aus den
 *      Stammdaten — Beschäftigungsart, Befreiung, Pauschsteuer, weitere
 *      Beschäftigung, Ein- und Austritt (Teilmonat), die Kasse (Umlagen).
 *      Was die Maske fragt, gilt, wie es eingegeben ist; was sie leer lässt,
 *      kommt ebenfalls aus den Stammdaten (`eingabeVonHand`).
 *   2. Wo der Lauf etwas berücksichtigt, das dieser Weg nicht rechnen kann,
 *      rechnet er NICHT daran vorbei, sondern lehnt ab und sagt, warum
 *      (`sperrgruende`).
 *   3. An der Abrechnung steht, dass sie von Hand gerechnet ist, was dieser
 *      Weg nicht rechnet, und wo die Eingabe von den Stammdaten abweicht
 *      (`hinweiseVonHand`).
 *   4. Gespeichert wird die ganze Abrechnung — kein Feld des Entwurfs davor
 *      bleibt stehen.
 *   5. Die Abrechnung trägt das Merkmal „von Hand" (`PayrollEntry.vonHand`).
 *      Der Lohnlauf rechnet einen solchen Entwurf weiterhin neu — aber er sagt
 *      es, statt ihn stillschweigend zu ersetzen.
 *
 * Ob dieser Weg ein freier Rechner bleiben soll oder zur Neuberechnung EINER
 * Person aus Stammdaten und Zeiterfassung wird, ist eine Entscheidung des
 * Betreibers (`DEINE-LISTE.md`). Reine Funktionen; die Zugriffe auf die
 * Datenbank stehen in der Schnittstelle.
 */

import type { PayrollInput } from './payroll-engine'
import type { Umlagesaetze } from './umlagen'

const euro = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Was es für diese Person in diesem Monat gibt, das nur der Lohnlauf berücksichtigt. */
export interface Besonderheiten {
  /** Summe der Einmalzahlungen, die für diesen Monat erfasst sind */
  einmalzahlung: number
  /** Korrekturen aus aufgerollten Monaten, die in diesem Monat ausgeglichen werden */
  korrekturen: number
  /** Laufende Lohnpfändungen */
  pfaendungen: number
  /** Es gibt einen laufenden Vertrag zur betrieblichen Altersvorsorge */
  altersvorsorge: boolean
  /** Für diesen Monat ist Kurzarbeit erfasst */
  kurzarbeit: boolean
}

export const NICHT_BESCHAEFTIGT =
  'Die Person ist in diesem Monat nicht beschäftigt (vor dem Eintritt oder nach dem Austritt laut Lohn-Stammdaten) — '
  + 'für diesen Monat gibt es keine Abrechnung.'

/**
 * Warum diese Abrechnung nicht von Hand gerechnet wird — jeder Grund als Satzteil. Leer heißt: nichts steht im Weg.
 *
 * Die Reihenfolge ist fest (wie die Abrechnung sie durchläuft), damit dieselbe Lage immer denselben Satz ergibt.
 */
export function sperrgruende(b: Besonderheiten): string[] {
  const gruende: string[] = []
  if (b.einmalzahlung > 0) gruende.push(`für diesen Monat ist eine Einmalzahlung erfasst (${euro(b.einmalzahlung)} €)`)
  if (b.korrekturen > 0) {
    gruende.push(b.korrekturen === 1
      ? 'in diesem Monat wird eine Korrektur aus einem aufgerollten Monat ausgeglichen'
      : `in diesem Monat werden ${b.korrekturen} Korrekturen aus aufgerollten Monaten ausgeglichen`)
  }
  if (b.pfaendungen > 0) gruende.push(b.pfaendungen === 1 ? 'es läuft eine Lohnpfändung' : `es laufen ${b.pfaendungen} Lohnpfändungen`)
  if (b.altersvorsorge) gruende.push('es gibt einen Vertrag zur betrieblichen Altersvorsorge')
  if (b.kurzarbeit) gruende.push('für diesen Monat ist Kurzarbeit erfasst')
  return gruende
}

/** Der Satz, mit dem die Schnittstelle ablehnt. */
export function sperrtext(gruende: string[]): string {
  return `Diese Abrechnung lässt sich nicht von Hand rechnen: ${gruende.join('; ')}. `
    + 'Das berücksichtigt nur „Abrechnung vorbereiten" — von Hand gerechnet ginge es verloren.'
}

/** Was die Lohn-Stammdaten zu dem sagen, was die Maske auch fragt. */
export interface StammVergleich {
  steuerklasse?: number | null
  kinderfreibetraege?: number | null
  versicherungsart?: string | null
  pkvBeitrag?: number | null
  konfession?: string | null
  bundesland?: string | null
  lohnart?: string | null
  stundenlohn?: number | null
  monatsgehalt?: number | null
}

/** … und was nur sie wissen: Die Maske fragt nicht danach. */
export interface StammFuerHand extends StammVergleich {
  zusatzbeitrag?: number | null
  hatKinder?: boolean | null
  kinderUnter25?: number | null
  rentenversicherungspflichtig?: boolean | null
  freibetragMonat?: number | null
  hinzurechnungMonat?: number | null
  faktor?: number | null
  beschaeftigungsart?: string | null
  rvBefreiung?: boolean | null
  pauschalsteuer?: boolean | null
  weiteresEntgelt?: number | null
  nebenbeschaeftigung?: boolean | null
}

/** Was zum Abrechnungsmonat gehört und weder in der Maske noch in den Stammdaten der Person steht. */
export interface Monatslage {
  jahr: number
  monat: number
  /** SV-Tage des Monats aus Ein- und Austritt — weniger als 30 heißt Teilmonat */
  svTage: number
  /** Die Umlagesätze der Kasse für diesen Monat */
  umlagesaetze?: Umlagesaetze
  umlagepflichtigU1?: boolean
  /** „Hat Kinder" laut Personalakte — gilt, wenn die Lohn-Stammdaten nichts sagen */
  hatKinderLautAkte?: boolean | null
}

/** Eine Angabe der Maske zählt, wenn sie dasteht — ein leeres Feld ist keine. */
const gegeben = (v: unknown) => v !== undefined && v !== null && v !== ''
const zahl = (v: unknown) => {
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : 0
}
const mitKirche = (konfession: string | null | undefined) => !!konfession && konfession !== 'keine'

/**
 * Die Eingabe für den Rechenkern: was eingegeben ist, gilt; was fehlt, kommt aus den Lohn-Stammdaten.
 *
 * Hier stand (in der Schnittstelle) eine Liste, die aus den Stammdaten sieben Felder nahm und die übrigen nicht.
 * Ein leeres Bundesland galt als eingegeben — die Maske schickt es immer, auch leer —, und damit rechnete eine
 * Person aus Sachsen ihre Pflegeversicherung wie überall sonst. Eine fehlende Steuerklasse war die Klasse 1.
 *
 * Stunden sind keine Stammdaten: Was nicht eingegeben ist, ist null. Zuschläge gibt es auf diesem Weg nur als
 * eingegebene BETRÄGE (die Maske fragt sie nicht; die Schnittstelle nimmt sie an) — aus Stunden rechnet er keine.
 */
export function eingabeVonHand(
  maske: Record<string, unknown>,
  stamm: StammFuerHand | null | undefined,
  lage: Monatslage,
): PayrollInput {
  // Der Lohn: Nennt die Maske einen, gilt genau der — sonst der vereinbarte, nach der Lohnart der Stammdaten.
  const lohnGenannt = gegeben(maske.hourlyWage) || gegeben(maske.monthlyWage)
  const stundenlohn = lohnGenannt
    ? (gegeben(maske.hourlyWage) ? zahl(maske.hourlyWage) : undefined)
    : (stamm?.lohnart === 'stunde' ? (stamm.stundenlohn ?? undefined) : undefined)
  const monatsgehalt = lohnGenannt
    ? (gegeben(maske.monthlyWage) ? zahl(maske.monthlyWage) : undefined)
    : (stamm?.lohnart === 'monat' ? (stamm.monatsgehalt ?? undefined) : undefined)

  const klasse = Number(maske.taxClass)
  const betrag = (v: unknown) => (gegeben(v) ? zahl(v) : undefined)

  return {
    jahr: lage.jahr,
    monat: lage.monat,
    svTage: lage.svTage,
    hourlyWage: stundenlohn,
    monthlyWage: monatsgehalt,
    regularHours: zahl(maske.regularHours),
    overtimeHours: zahl(maske.overtimeHours),
    nightHours: zahl(maske.nightHours),
    sundayHours: zahl(maske.sundayHours),
    holidayHours: zahl(maske.holidayHours),
    saturdayHours: zahl(maske.saturdayHours),
    vacationDays: zahl(maske.vacationDays),
    sickDays: zahl(maske.sickDays),
    nightSurcharge: betrag(maske.nightSurcharge),
    sundaySurcharge: betrag(maske.sundaySurcharge),
    holidaySurcharge: betrag(maske.holidaySurcharge),
    saturdaySurcharge: betrag(maske.saturdaySurcharge),
    taxClass: (gegeben(maske.taxClass) && [1, 2, 3, 4, 5, 6].includes(klasse)
      ? klasse : (stamm?.steuerklasse ?? 1)) as PayrollInput['taxClass'],
    childCount: gegeben(maske.childCount) ? zahl(maske.childCount) : (stamm?.kinderfreibetraege ?? 0),
    insuranceType: gegeben(maske.insuranceType)
      ? (maske.insuranceType === 'PKV' ? 'PKV' : 'GKV')
      : (stamm?.versicherungsart === 'PKV' ? 'PKV' : 'GKV'),
    pkvMonthly: gegeben(maske.pkv) ? zahl(maske.pkv) : (stamm?.pkvBeitrag ?? undefined),
    churchTax: typeof maske.churchTax === 'boolean' ? maske.churchTax : mitKirche(stamm?.konfession),
    bundesland: typeof maske.bundesland === 'string' && maske.bundesland.trim() !== ''
      ? maske.bundesland.trim() : (stamm?.bundesland ?? undefined),
    // Ab hier: was nur die Stammdaten wissen.
    hasChildren: stamm?.hatKinder ?? lage.hatKinderLautAkte ?? undefined,
    childrenUnder25: stamm?.kinderUnter25 ?? undefined,
    zusatzbeitragPercent: stamm?.zusatzbeitrag ?? undefined,
    rvExempt: stamm?.rentenversicherungspflichtig === false,
    freibetragMonat: stamm?.freibetragMonat ?? undefined,
    hinzurechnungMonat: stamm?.hinzurechnungMonat ?? undefined,
    faktor: stamm?.faktor ?? undefined,
    beschaeftigungsart: stamm?.beschaeftigungsart ?? undefined,
    rvBefreiung: stamm?.rvBefreiung ?? undefined,
    pauschalsteuer: stamm?.pauschalsteuer ?? undefined,
    weiteresEntgelt: stamm?.weiteresEntgelt ?? undefined,
    nebenbeschaeftigung: stamm?.nebenbeschaeftigung ?? undefined,
    umlagesaetze: lage.umlagesaetze,
    umlagepflichtigU1: lage.umlagepflichtigU1,
  }
}

/**
 * Ein Bundesland in EINER Schreibweise — nur für den Vergleich. Die Stammdaten führen den Namen, die Maske nimmt
 * auch das Kürzel, und der Rechenkern kennt beides: „BY statt Bayern" ist keine Abweichung.
 */
const LAENDER: Record<string, string> = {
  BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg',
  HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen',
  RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein',
  TH: 'Thüringen',
}
const land = (b: string) => LAENDER[b.trim().toUpperCase()] ?? b.trim()

/**
 * Wo die Eingabe von den Lohn-Stammdaten abweicht — jeder Unterschied als „Eingabe statt Stammdaten".
 *
 * Verglichen wird nur, was die Stammdaten SAGEN: Ein leeres Feld dort ist kein Widerspruch. Gerechnet wird mit der
 * Eingabe (das ist der Sinn dieses Wegs); aber ein Unterschied, den niemand sieht, ist meist ein Tippfehler.
 */
export function abweichungenVonStammdaten(
  stamm: StammVergleich | null | undefined,
  e: Pick<PayrollInput, 'taxClass' | 'childCount' | 'insuranceType' | 'pkvMonthly' | 'churchTax' | 'bundesland' | 'hourlyWage' | 'monthlyWage'>,
): string[] {
  if (!stamm) return []
  const a: string[] = []
  const komma = (n: number) => String(n).replace('.', ',')
  if (stamm.steuerklasse != null && stamm.steuerklasse !== e.taxClass) {
    a.push(`Steuerklasse ${e.taxClass} statt ${stamm.steuerklasse}`)
  }
  if (stamm.kinderfreibetraege != null && stamm.kinderfreibetraege !== e.childCount) {
    a.push(`Kinderfreibeträge ${komma(e.childCount)} statt ${komma(stamm.kinderfreibetraege)}`)
  }
  const privat = (art: string | null | undefined) => art === 'PKV'
  if (stamm.versicherungsart && privat(stamm.versicherungsart) !== privat(e.insuranceType)) {
    a.push(`${privat(e.insuranceType) ? 'privat' : 'gesetzlich'} versichert statt ${privat(stamm.versicherungsart) ? 'privat' : 'gesetzlich'}`)
  } else if (privat(e.insuranceType) && stamm.pkvBeitrag != null && e.pkvMonthly != null && stamm.pkvBeitrag !== e.pkvMonthly) {
    a.push(`Beitrag zur privaten Krankenversicherung ${euro(e.pkvMonthly)} € statt ${euro(stamm.pkvBeitrag)} €`)
  }
  if (stamm.konfession != null && stamm.konfession !== '' && mitKirche(stamm.konfession) !== e.churchTax) {
    a.push(e.churchTax ? 'mit Kirchensteuer statt ohne' : 'ohne Kirchensteuer statt mit')
  }
  if (stamm.bundesland && e.bundesland && land(stamm.bundesland) !== land(e.bundesland)) {
    a.push(`Bundesland ${e.bundesland} statt ${stamm.bundesland}`)
  }
  const stammMonat = stamm.lohnart === 'monat' ? stamm.monatsgehalt : null
  const stammStunde = stamm.lohnart === 'stunde' ? stamm.stundenlohn : null
  if (e.monthlyWage != null) {
    if (stammMonat != null && stammMonat !== e.monthlyWage) a.push(`Monatsgehalt ${euro(e.monthlyWage)} € statt ${euro(stammMonat)} €`)
    else if (stammStunde != null) a.push(`Monatsgehalt ${euro(e.monthlyWage)} € statt eines Stundenlohns von ${euro(stammStunde)} €`)
  } else if (e.hourlyWage != null) {
    if (stammStunde != null && stammStunde !== e.hourlyWage) a.push(`Stundenlohn ${euro(e.hourlyWage)} € statt ${euro(stammStunde)} €`)
    else if (stammMonat != null) a.push(`Stundenlohn ${euro(e.hourlyWage)} € statt eines Monatsgehalts von ${euro(stammMonat)} €`)
  }
  return a
}

/**
 * Der Satz, der an JEDER von Hand gerechneten Abrechnung steht (Art `vonHand`).
 *
 * Er sagt, woher die Zahlen stammen, was dieser Weg nicht rechnet — und was mit dem Entwurf geschieht, wenn danach
 * der Lohnlauf läuft: Er rechnet ihn neu. Das war immer so und stand nirgends.
 */
export function vonHandText(zuschlaege: number): string {
  return 'Entgelt und Stunden stammen aus der Eingabe, nicht aus der Zeiterfassung. '
    + (zuschlaege > 0
      ? `Die Zuschläge (${euro(zuschlaege)} €) sind als Beträge eingegeben, nicht aus den erfassten Zeiten gerechnet. `
      : 'Zuschläge für Nacht-, Sonntags-, Feiertags- und Samstagsarbeit rechnet dieser Weg nicht — sie entstehen im '
        + 'Lohnlauf („Abrechnung vorbereiten") aus den erfassten Zeiten. ')
    + 'Solange diese Abrechnung ein Entwurf ist, rechnet der Lohnlauf sie neu; freigegeben bleibt sie, wie sie ist.'
}

export const OHNE_STAMMDATEN =
  'Für diese Person gibt es keine Lohn-Stammdaten: Gerechnet wurde als reguläre Beschäftigung. Minijob, kurzfristige '
  + 'Beschäftigung, Befreiungen und der Eintritt stehen in den Stammdaten — ohne sie kennt die Abrechnung sie nicht.'

export const OHNE_KASSE =
  'In den Lohn-Stammdaten steht keine Krankenkasse: Die Umlagen U1 und U2 wurden nicht gerechnet — ihre Sätze hängen '
  + 'an der Kasse.'

/**
 * Die Meldungen des Rechenkerns, verteilt: was an der Abrechnung steht und was den Betrieb betrifft.
 *
 * „Der U1-Satz ist nicht hinterlegt" ist eine Sache des Betriebs — wenn die Kasse der Person feststeht und ihr Satz
 * fehlt. Steht an der Person gar keine Kasse, fehlt dem Betrieb nichts: Der Satz wäre über ihn nicht wahr, und
 * gesagt wird es an der Person (`OHNE_KASSE`).
 */
export function meldungenVerteilen(
  meldungen: string[],
  istBetriebssache: (text: string) => boolean,
  ohneKasse: boolean,
): { abrechnung: string[]; betrieb: string[] } {
  return {
    abrechnung: meldungen.filter(m => !istBetriebssache(m)),
    betrieb: meldungen.filter(m => istBetriebssache(m) && !(ohneKasse && /^Der U[12]-Satz/.test(m))),
  }
}

/** Was der Lohnlauf sagt, wenn er einen von Hand gerechneten Entwurf neu rechnet. */
export function ersetztText(vorher: { brutto: number; netto: number }): string {
  return `Diese Abrechnung war von Hand gerechnet (Brutto ${euro(vorher.brutto)} €, Netto ${euro(vorher.netto)} €). `
    + 'Der Lohnlauf hat sie neu gerechnet — aus den Lohn-Stammdaten und der Zeiterfassung.'
}

/**
 * Was an einer von Hand gerechneten Abrechnung steht — zusätzlich zu dem, was der Rechenkern meldet.
 *
 * Der erste Satz hat seine eigene Art (`vonHand`): Die Seite stellt ihn voran. Die übrigen sind Hinweise wie alle.
 */
export function hinweiseVonHand(
  stamm: (StammVergleich & { krankenkasse?: string | null }) | null | undefined,
  eingabe: Parameters<typeof abweichungenVonStammdaten>[1],
  zuschlaege: number,
): { art: 'vonHand' | 'hinweis'; text: string }[] {
  const zeilen: { art: 'vonHand' | 'hinweis'; text: string }[] = [{ art: 'vonHand', text: vonHandText(zuschlaege) }]
  if (!stamm) zeilen.push({ art: 'hinweis', text: OHNE_STAMMDATEN })
  if (!stamm?.krankenkasse) zeilen.push({ art: 'hinweis', text: OHNE_KASSE })
  const a = abweichungenVonStammdaten(stamm, eingabe)
  if (a.length > 0) zeilen.push({ art: 'hinweis', text: `Abweichend von den Lohn-Stammdaten: ${a.join(' · ')}.` })
  return zeilen
}
