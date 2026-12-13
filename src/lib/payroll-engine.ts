/**
 * §116 Lohnabrechnung: Brutto, Sozialabgaben, Netto.
 *
 * Die Lohnsteuer rechnet dieses Modul NICHT selbst — dafür ist der amtliche
 * Programmablaufplan des BMF zuständig (`lohnsteuer-pap.ts`). Der Versuch, sie
 * nachzubauen, hat uns fünf Fehler eingebracht, die einer Zahl nicht anzusehen
 * waren. Hier bleibt: Brutto und Zuschläge, die Steuerfreiheit nach §3b EStG,
 * die Sozialversicherungsbeiträge und daraus das Netto.
 *
 * Alle Jahreswerte kommen aus `lohnjahre.ts` — dieselbe Quelle wie die Steuer,
 * damit beide Seiten nicht auseinanderlaufen. Für ein Jahr ohne geprüfte Werte
 * wird nicht gerechnet, sondern abgebrochen.
 *
 * Deckt das übliche Arbeitsverhältnis ab (Steuerklassen 1–6, GKV oder PKV,
 * Kirchensteuer, Sachsen, Kinderabschläge in der Pflegeversicherung).
 * Braucht weiterhin einen Steuerberater: Minijob und Midijob (Übergangsbereich),
 * Kurzarbeitergeld, mehrere Arbeitgeber, sonstige Bezüge.
 */

import { lohnjahrOderFehler, type Lohnjahr } from './lohnjahre'
import { lohnsteuerBerechnen, pflegesaetze } from './lohnsteuer-pap'
import { einmalbezugBeitraege, zaehltZurKrankenversicherung } from './einmalbezug'
import { artBestimmen, beitraegeNachArt, individuellBesteuert, einmalzahlungInSonderform } from './beschaeftigungsart'
import { anteiligeBbg, type TeilmonatErgebnis } from './teilmonat'
import { anteiligeGrenze, lage as mehrfachLage } from './mehrfachbeschaeftigung'
import { berechne as umlagenBerechnen, type Umlagesaetze } from './umlagen'
import { zuschlagSteuerfrei, type ZuschlagAufteilung } from './zuschlag-steuerfrei'
import { kaufmaennisch } from './runden'
import { jeZurHaelfte, krankenbeitrag, pflegebeitrag, type Zweig } from './beitragsrechnung'

// Kirchensteuer: 8 % in Bayern und Baden-Württemberg, sonst 9 %.
// Die Feiertagslogik nutzt ausgeschriebene Ländernamen — beide Schreibweisen
// werden erkannt, damit nicht am Datenformat ein falscher Satz herauskommt.
const KIRCHENSTEUER_ACHT_PROZENT = ['BY', 'Bayern', 'BW', 'Baden-Württemberg', 'Baden-Wuerttemberg']
function kirchensteuerRate(bl?: string): number {
  return KIRCHENSTEUER_ACHT_PROZENT.includes(bl ?? '') ? 0.08 : 0.09
}

// ── Steuerfreie Zuschläge (§3b EStG, §1 SvEV) ───────────────────────────────
//
// §275 Die Rechnung selbst steht in `zuschlag-steuerfrei.ts`. Sie stand früher
// hier und war damit nur der Abrechnung zugänglich — gebraucht wird sie aber
// auch in der Übergabe ans Lohnbüro, die ohne Abrechnung auskommen muss.
// Abschreiben wäre die schlechtere Lösung gewesen: Zwei Kopien einer
// Steuervorschrift laufen auseinander, und welche der beiden Zahlen dann
// stimmt, sieht man ihnen nicht an.
//
// Was hier bleibt, ist das Einzige, was wirklich zur Abrechnung gehört: woher
// der Grundlohn kommt, wenn er nicht ausdrücklich angegeben wurde.

/**
 * Den Grundlohn je Stunde bestimmen — angegeben, vereinbart, oder
 * zurückgerechnet aus dem laufenden Entgelt.
 */
function grundlohnJeStunde(input: PayrollInput, regularPay: number): number {
  const stunden = input.regularHours + input.overtimeHours
  return input.grundlohnHourly
    ?? input.hourlyWage
    ?? (stunden > 0 ? regularPay / stunden : 0)
}

function steuerfreieZuschlaege(
  input: PayrollInput,
  regularPay: number,
): ZuschlagAufteilung {
  return zuschlagSteuerfrei({
    grundlohn: grundlohnJeStunde(input, regularPay),
    nachtBetrag: input.nightSurcharge ?? 0,
    nachtStunden: input.nightHours,
    sonntagBetrag: input.sundaySurcharge ?? 0,
    sonntagStunden: input.sundayHours,
    feiertagBetrag: input.holidaySurcharge ?? 0,
    feiertagStunden: input.holidayHours,
  })
}

// ── Main calculation ─────────────────────────────────────────────────────────

export interface PayrollInput {
  // Labour
  hourlyWage?: number       // If set, brutto = hourlyWage * totalHours
  monthlyWage?: number      // Fixed monthly salary (overrides hourlyWage)
  regularHours: number
  overtimeHours: number
  nightHours: number        // Overlap hours (counted in regular/overtime already)
  sundayHours: number
  holidayHours: number
  saturdayHours: number
  vacationDays: number
  sickDays: number
  // Surcharges from surcharge-engine (pre-calculated €)
  nightSurcharge?: number
  sundaySurcharge?: number
  holidaySurcharge?: number
  saturdaySurcharge?: number
  overtimeSurcharge?: number
  otherSurcharge?: number   // Zuschläge aus eigenen Regeln des Kunden
  // Tax/insurance
  /** Abrechnungsjahr — bestimmt Rechengrößen und Steuerformel. Pflicht. */
  jahr: number
  /** Abrechnungsmonat 1–12 — nötig für die anteilige Jahresgrenze bei Einmalzahlungen */
  monat?: number
  /** §120 Einmalzahlungen dieses Monats (Weihnachtsgeld, Prämie, …) */
  sonstigeBezuege?: number
  /** Davon beitragsfrei (z. B. echte Abfindungen) */
  sonstigeBezuegeBeitragsfrei?: number
  /**
   * §156 Entgeltumwandlung zur betrieblichen Altersvorsorge.
   *
   * Der Betrag verlaesst das Entgelt und geht an die Versorgungseinrichtung —
   * deshalb mindert er das Brutto. Steuer- und Beitragsbemessung sinken aber
   * UNTERSCHIEDLICH: steuerfrei bis 8 % der Beitragsbemessungsgrenze
   * (§3 Nr. 63 EStG), beitragsfrei nur bis 4 % (§1 Abs. 1 Satz 1 Nr. 9 SvEV).
   * Deshalb drei Zahlen und nicht eine.
   */
  bavUmwandlung?: number
  bavMinderungSteuer?: number
  bavMinderungSv?: number
  /**
   * §157 Kurzarbeitergeld dieses Monats.
   *
   * Es ist steuerfrei (§3 Nr. 2a EStG) und beitragsfrei — es geht deshalb
   * weder ins Steuer- noch ins Beitragsbrutto und auch nicht ins Netto. Es
   * kommt zur AUSZAHLUNG hinzu, und es gehoert in die Lohnsteuer-
   * bescheinigung, weil der Progressionsvorbehalt (§32b EStG) daran haengt.
   */
  kug?: number
  /** Die Beitraege auf das fiktive Entgelt — der Arbeitgeber traegt sie allein */
  kugSvAG?: number
  /**
   * §157 Das Istentgelt aus der Kurzarbeit-Zeile: das tatsaechlich erzielte
   * Bruttoarbeitsentgelt des Monats (§106 Abs. 1 SGB III).
   *
   * Es TRITT AN DIE STELLE des vertraglichen Entgelts. Wer in Kurzarbeit das
   * volle Monatsgehalt abrechnet und obendrein Kurzarbeitergeld auszahlt,
   * zahlt zweimal — und bekommt das zweite nicht erstattet.
   */
  kurzarbeitIstEntgelt?: number
  /**
   * §158 Monatliches Arbeitsentgelt aus einer WEITEREN Beschaeftigung bei
   * einem anderen Arbeitgeber.
   *
   * Die Beitragsbemessungsgrenze gilt je Person, nicht je Arbeitgeber. Wer
   * sie nur auf das eigene Entgelt anwendet, fuehrt zusammen zu viel ab —
   * §22 Abs. 2 SGB IV teilt sie im Verhaeltnis der Entgelte auf.
   */
  weiteresEntgelt?: number
  /** §158 Ist dies das zweite (oder spaetere) Dienstverhaeltnis der Person? */
  nebenbeschaeftigung?: boolean
  /**
   * §159 Die Umlagesaetze der Krankenkasse und ob der Betrieb am
   * U1-Verfahren teilnimmt. Sie stehen in der Satzung jeder Kasse und werden
   * deshalb uebergeben, nicht geraten.
   */
  umlagesaetze?: Umlagesaetze
  umlagepflichtigU1?: boolean
  /** Oeffentliche Arbeitgeber zahlen keine Insolvenzgeldumlage (§358 SGB III) */
  insolvenzgeldpflichtig?: boolean
  /** Voraussichtlicher Jahresarbeitslohn ohne die Einmalzahlung */
  jahresArbeitslohn?: number
  /** Bisher beitragspflichtiges Entgelt des Jahres bis zum Vormonat */
  bisherBeitragspflichtig?: number
  /**
   * §334 … je Bemessungsgrenze: Was beitragspflichtig WAR, ist für die
   * Krankenversicherung eine andere Zahl als für die Rente, sobald ein Monat
   * über einer Grenze lag oder eine frühere Einmalzahlung nur zum Teil
   * beitragspflichtig war. Fehlen sie, gilt `bisherBeitragspflichtig` für beide.
   */
  bisherBeitragspflichtigRv?: number
  bisherBeitragspflichtigKv?: number
  /** §334 Frühere Monate, für die nur ein Ersatz gerechnet werden konnte — wird als Hinweis weitergesagt */
  bisherErsatzMonate?: number[]
  /**
   * §334 Die SV-Tage der früheren Monate dieses Jahres, je Grenze. Mit den
   * Tagen des laufenden Monats ergeben sie die Tage, aus denen die anteilige
   * Jahresgrenze gebildet wird. Fehlen sie, wird in vollen Monaten ab
   * `eintrittsMonat` gerechnet.
   */
  bisherSvTageRv?: number
  bisherSvTageKv?: number
  /** §334 Frühere Monate seit dem Eintritt, für die keine Abrechnung vorliegt — wird als Hinweis weitergesagt */
  bisherFehlendeMonate?: number[]
  /** Erster Beschäftigungsmonat im Jahr — für die anteilige Jahresgrenze */
  eintrittsMonat?: number
  /**
   * §122 SV-Tage des Monats, 1–30. Weniger als 30 heißt Teilmonat: das
   * Monatsgehalt wird anteilig gezahlt und die Beitragsbemessungsgrenzen
   * gelten nur anteilig.
   */
  svTage?: number
  /** §121 Vereinbarte Beschäftigungsart: regulaer | minijob | kurzfristig */
  beschaeftigungsart?: string | null
  /** Minijob: Befreiung von der Rentenversicherungspflicht */
  rvBefreiung?: boolean
  /** Minijob: 2 % Pauschsteuer statt Besteuerung nach ELStAM */
  pauschalsteuer?: boolean
  taxClass: 1 | 2 | 3 | 4 | 5 | 6
  childCount: number        // Zahl der Kinderfreibeträge laut ELStAM (0, 0.5, 1, …)
  /** Hat der Arbeitnehmer Kinder? Entscheidet über den Zuschlag zur Pflegeversicherung. */
  hasChildren?: boolean
  /** Kinder unter 25 — ab dem zweiten mindert jedes den Pflegebeitrag. */
  childrenUnder25?: number
  insuranceType: 'GKV' | 'PKV'
  pkvMonthly?: number       // Beitrag zur privaten Basisversicherung, Monat
  pkvEmployerSubsidy?: number  // Arbeitgeberzuschuss dazu, Monat
  zusatzbeitragPercent?: number  // Zusatzbeitrag der Krankenkasse in Prozentpunkten
  /** Nicht rentenversicherungspflichtig (z. B. berufsständisches Versorgungswerk) */
  rvExempt?: boolean
  /** Freibetrag und Hinzurechnungsbetrag laut ELStAM, Monatsbetrag */
  freibetragMonat?: number
  hinzurechnungMonat?: number
  /** Faktor laut ELStAM — nur Steuerklasse IV */
  faktor?: number
  grundlohnHourly?: number  // Grundlohn je Stunde — Maßstab der Steuerfreiheit (§3b EStG)
  churchTax: boolean
  bundesland?: string
}

export interface PayrollResult {
  // Brutto
  brutto: number
  regularPay: number
  overtimePay: number
  surchargesTotal: number   // sum of all surcharges
  // §3b EStG: Zuschläge für Nacht-, Sonntags- und Feiertagsarbeit sind bis zu
  // festen Grenzen steuerfrei — und bis 25 €/h Grundlohn auch beitragsfrei.
  steuerfreieZuschlaege: number
  svfreieZuschlaege: number
  steuerBrutto: number      // Brutto, auf das Lohnsteuer erhoben wird
  svBrutto: number          // Brutto, auf das Sozialabgaben erhoben werden
  /**
   * §334 Was davon in diesem Monat BEITRAGSPFLICHTIG war, je Grenze: das
   * laufende Entgelt bis zur Grenze des Monats plus der beitragspflichtige
   * Teil der Einmalzahlung. Die nächste Einmalzahlung des Jahres braucht genau
   * diese beiden Zahlen (§23a Abs. 3 SGB IV).
   */
  beitragspflichtigRv: number
  beitragspflichtigKv: number
  /**
   * §334 Die Jahresgrenze der Einmalzahlung dieses Monats, zum Nachrechnen: die
   * anteilige Grenze je Zweig, was unter ihr noch frei war, und der Teil der
   * Einmalzahlung, auf den Beiträge erhoben wurden. `null`, wenn der Monat
   * keine beitragspflichtige Einmalzahlung hat.
   */
  einmalzahlungJahresgrenze: {
    grenzeRv: number; grenzeKv: number
    raumRv: number; raumKv: number
    pflichtigRv: number; pflichtigKv: number
  } | null
  /** §156 Was zur betrieblichen Altersvorsorge umgewandelt wurde */
  bavUmwandlung: number
  /** §157 Kurzarbeitergeld — steuerfrei, beitragsfrei, kommt zur Auszahlung hinzu */
  kug: number
  /** §157 Beitraege auf das fiktive Entgelt, allein vom Arbeitgeber getragen */
  kugSvAG: number
  /** §159 Umlage U1 (Entgeltfortzahlung), nur fuer kleine Betriebe */
  umlageU1: number
  /** §159 Umlage U2 (Mutterschaft), fuer alle Arbeitgeber */
  umlageU2: number
  /** §159 Insolvenzgeldumlage (§358 SGB III) */
  insolvenzgeldUmlage: number
  // §120 Einmalzahlungen und ihr Anteil an Steuer und Beitrag. Die Gesamtwerte
  // unten enthalten sie bereits — das hier ist die Aufgliederung, die der
  // Steuerberater und der Beleg brauchen.
  sonstigeBezuege: number
  lohnsteuerSonstige: number
  kirchensteuerSonstige: number
  soliSonstige: number
  svANSonstige: number
  svAGSonstige: number
  // Social security (Arbeitnehmer)
  rvAN: number
  kvAN: number
  pvAN: number
  avAN: number
  svTotal: number
  // Income tax
  lohnsteuerMonthly: number
  kirchensteuerMonthly: number
  soliMonthly: number
  // Totals
  totalDeductions: number
  netto: number
  // Employer contributions (AG-Anteile)
  rvAG: number
  kvAG: number
  pvAG: number
  avAG: number
  totalAgCost: number       // brutto + all AG-Anteile (true labour cost)
  /** §122 SV-Tage, auf denen gerechnet wurde — 30 heißt voller Monat */
  svTage: number
  // §121 Welche Beschäftigungsart tatsächlich gegolten hat, und die Pauschsteuer
  // des Arbeitgebers beim Minijob (sie ist kein Abzug beim Arbeitnehmer).
  beschaeftigungsart: string
  pauschsteuerAG: number
  // Meta
  /** Woher die Jahreswerte stammen — steht so auch im Prüfprotokoll. */
  grundlage: string
  warnings: string[]
}

export function calculatePayroll(input: PayrollInput): PayrollResult {
  const warnings: string[] = []
  // Für ein Jahr ohne geprüfte Rechengrößen wird nicht geschätzt — hier bricht es ab.
  const jahr: Lohnjahr = lohnjahrOderFehler(input.jahr)

  // ─ 1. Brutto ──────────────────────────────────────────────────────────────
  // §122 Ein Teilmonat kürzt das Monatsgehalt und die Bemessungsgrenzen.
  // Stundenlöhner betrifft das nicht — sie werden ohnehin nach Stunden bezahlt.
  const svTage = Math.max(0, Math.min(30, Math.round(input.svTage ?? 30)))
  const teil: TeilmonatErgebnis = {
    svTage, anteil: svTage / 30, vollerMonat: svTage >= 30,
    beschaeftigt: svTage > 0,
  }
  if (svTage < 30) {
    warnings.push(
      `Teilmonat: gerechnet mit ${svTage} von 30 SV-Tagen. Monatsgehalt und `
      + `Beitragsbemessungsgrenzen gelten anteilig.`,
    )
  }

  /*
   * §332 Jeder Teil des Bruttos ist ein Betrag in Cent, BEVOR darauf Steuer und Beitrag gerechnet werden.
   *
   * Hier stand `regularPay = input.hourlyWage * totalHours` — ungerundet. 13,90 € mal 151,67 Stunden sind
   * 2.108,213 €; ausgezahlt und ausgewiesen wurden 2.108,21 €, die Beiträge aber rechneten mit den drei
   * Stellen dahinter. Arbeitsentgelt ist, was gezahlt wird, und gezahlt werden ganze Cent.
   */
  const totalHours = input.regularHours + input.overtimeHours
  let regularPay = 0
  if (input.monthlyWage != null) {
    regularPay = cent(input.monthlyWage * teil.anteil)
  } else if (input.hourlyWage != null) {
    regularPay = cent(input.hourlyWage * totalHours)
  } else {
    warnings.push('Kein Stundenlohn oder Monatsgehalt angegeben – Brutto = 0.')
  }

  const surchargesTotal = cent(
    cent(input.nightSurcharge ?? 0)
    + cent(input.sundaySurcharge ?? 0)
    + cent(input.holidaySurcharge ?? 0)
    + cent(input.saturdaySurcharge ?? 0)
    + cent(input.overtimeSurcharge ?? 0)
    + cent(input.otherSurcharge ?? 0),
  )

  // §157 In einem Monat mit Kurzarbeit wird nicht das vertragliche Entgelt
  // abgerechnet, sondern das tatsächlich erzielte. Die Zuschläge stehen schon
  // darin — sie werden abgezogen, damit das laufende Brutto am Ende genau dem
  // Istentgelt entspricht und Abrechnung und Abrechnungsliste dieselbe Zahl
  // zeigen.
  if (input.kurzarbeitIstEntgelt != null) {
    const ist = Math.max(0, input.kurzarbeitIstEntgelt)
    regularPay = cent(Math.max(0, ist - surchargesTotal))
    warnings.push(
      `Kurzarbeit: Abgerechnet wurde das Istentgelt von ${ist.toFixed(2)} € `
      + 'aus der Kurzarbeit-Zeile, nicht das vertragliche Entgelt '
      + '(§106 Abs. 1 SGB III). Es ist das tatsächlich erzielte Brutto und '
      + 'enthält Zuschläge und Mehrarbeit.',
    )
  }

  const overtimePay = cent((input.hourlyWage ?? 0) * input.overtimeHours)
  // §120 Einmalzahlungen gehören ins Gesamtbrutto, werden aber getrennt
  // besteuert. (Verbeitragt werden sie seit §332 MIT dem laufenden Entgelt in
  // einer Rechnung je Zweig — siehe unten.)
  const sonstigeBezuege = cent(Math.max(0, input.sonstigeBezuege ?? 0))
  const laufendesBrutto = cent(regularPay + surchargesTotal)
  const brutto = cent(laufendesBrutto + sonstigeBezuege)

  // §3b EStG: der steuer- und beitragsfreie Anteil der Zuschläge
  const frei = steuerfreieZuschlaege(input, regularPay)
  if (frei.hinweis) warnings.push(frei.hinweis)
  // Steuer- und Beitragsbrutto meinen den LAUFENDEN Lohn: die Einmalzahlung
  // hat ihre eigene Bemessung und würde die Monatsgrenzen sonst verfälschen.
  // §156 Die Entgeltumwandlung mindert beide Bemessungen — aber verschieden
  // stark. Wer hier mit einer Zahl rechnet, zieht im Bereich zwischen der
  // Beitrags- und der Steuergrenze zu wenig Sozialversicherung ab.
  const bavUmwandlung = cent(Math.max(0, input.bavUmwandlung ?? 0))
  const bavMinderungSteuer = cent(Math.max(0, input.bavMinderungSteuer ?? 0))
  const bavMinderungSv = cent(Math.max(0, input.bavMinderungSv ?? 0))

  const steuerBrutto = cent(Math.max(
    0, laufendesBrutto - frei.steuerfrei - bavMinderungSteuer))
  const svBrutto = cent(Math.max(0, laufendesBrutto - frei.svfrei - bavMinderungSv))

  // §121 Welche Beschäftigungsart gilt wirklich? Der Übergangsbereich ist keine
  // Wahl, sondern folgt aus dem Entgelt.
  // §122 Klassifiziert wird nach dem REGELMÄSSIGEN Monatsentgelt, nicht nach dem
  // gekürzten Betrag eines Teilmonats — sonst würde jemand mit 3.400 € Gehalt in
  // seinem ersten halben Monat fälschlich zum Übergangsbereich gehören.
  const regelmaessigesEntgelt = input.monthlyWage != null
    ? input.monthlyWage
    : laufendesBrutto
  const artErgebnis = artBestimmen(input.beschaeftigungsart, regelmaessigesEntgelt, jahr)
  // Der Hinweis zur Art folgt weiter unten (§335): Ob er in DIESEM Monat stimmt, steht erst fest, wenn die
  // Einmalzahlung bekannt ist.
  const art = artErgebnis.art

  // ─ 2. Sozialversicherung ──────────────────────────────────────────────────
  // Bemessungsgrundlage ist das SV-Brutto: beitragsfreie Zuschläge zählen nicht.
  const bbgRvMonat = anteiligeBbg(jahr.bbgRvAvMonat, teil)
  const bbgKvMonat = anteiligeBbg(jahr.bbgKvPvMonat, teil)

  // §158 Mehrfachbeschäftigung: Die Grenze gehört der Person, nicht dem
  // Arbeitgeber. Liegt das Gesamtentgelt darüber, verbeitragt jeder nur
  // seinen Anteil (§22 Abs. 2 SGB IV).
  const weiteresEntgelt = Math.max(0, input.weiteresEntgelt ?? 0)
  const teilungRv = anteiligeGrenze(svBrutto, weiteresEntgelt, bbgRvMonat)
  const teilungKv = anteiligeGrenze(svBrutto, weiteresEntgelt, bbgKvMonat)
  const bbgRv = teilungRv.grenze
  const bbgKv = teilungKv.grenze
  if (weiteresEntgelt > 0 || input.nebenbeschaeftigung) {
    warnings.push(...mehrfachLage(
      svBrutto, weiteresEntgelt, input.taxClass, jahr,
      input.nebenbeschaeftigung === true,
    ).hinweise)
  }

  /*
   * §332 Die Beiträge — je Zweig EINE Rechnung nach der Beitragsverfahrensverordnung (`beitragsrechnung.ts`).
   *
   * WAS HIER STAND
   *   const rvAN = rvBase * (jahr.rvSatz / 2)                       // ungerundet, und so für jeden Zweig
   *   const svTotal = anRv + anKv + anPv + anAv + …                 // die Summe der UNGERUNDETEN Zweige
   *   … rvAN: round2(anRv + …), …, svTotal: round2(svTotal)         // jede Zeile und die Summe für sich gerundet
   *
   * Vier Zeilen, jede für sich gerundet, und darunter eine Summe aus den ungerundeten Zahlen: Die Zeilen ergaben
   * nicht die Summe, und das Netto folgte der Summe. Gemessen am 09.12.2026 über 57 143 Bruttobeträge zwischen
   * 1.500 und 5.500 €: bei 34,8 % wich die Summe von ihren Zeilen ab, bei 0,3 % um zwei Cent. Bei 2.000,15 €:
   * 186,01 + 175,01 + 36,00 + 26,00 = 423,02 €, ausgewiesen 423,03 € — ein Cent weniger Netto, als die
   * Abrechnung selbst vorrechnet.
   *
   * WIE JETZT
   * Jeder Zweig wird auf sein Entgelt gerechnet und gerundet, wie §2 der Verordnung es sagt; die Summe ist die
   * Summe dieser Zeilen; das Netto ist das Brutto minus dem, was dasteht. Nichts wird später noch einmal gerundet.
   */
  const rvBase = cent(Math.min(svBrutto, bbgRv))
  const kvBase = cent(Math.min(svBrutto, bbgKv))
  const gkv = input.insuranceType === 'GKV'
  // §334 Zählt dieser Monat für die Jahresgrenze der Kranken- und Pflegeversicherung? Eine Regel, eine Stelle.
  const zurKv = zaehltZurKrankenversicherung(input.insuranceType)

  // Krankenversicherung — der Zusatzbeitrag der jeweiligen Kasse zählt, nicht
  // der Durchschnitt; der ist nur die Rückfallebene, wenn er nicht hinterlegt ist.
  const kvZusatz = (input.zusatzbeitragPercent ?? jahr.kvZusatzSatzDurchschnitt * 100) / 100
  // Pflegeversicherung — Zuschlag für Kinderlose und Abschlag ab dem 2. Kind
  // nach denselben Merkmalen wie in der Steuer, damit beides zusammenpasst.
  const pvSaetze = pflegesaetze(jahr, {
    hatKinder: input.hasChildren,
    kinderUnter25: input.childrenUnder25,
    kinderfreibetraege: input.childCount,
    bundesland: input.bundesland,
  })

  /**
   * Alle vier Zweige auf einem Entgelt je Grenze. Eine Funktion, weil sie zweimal gebraucht wird: für das
   * laufende Entgelt allein und für laufendes Entgelt MIT Einmalzahlung — der Unterschied ist der Anteil, der
   * auf die Einmalzahlung entfällt, und nur der Gesamtwert wird gerundet (keine Zwischenergebnisse, §1 Abs. 2).
   */
  const zweigeAuf = (rvEntgelt: number, kvEntgelt: number): Zweige => ({
    rv: input.rvExempt ? KEIN : jeZurHaelfte(rvEntgelt, jahr.rvSatz),
    av: jeZurHaelfte(rvEntgelt, jahr.avSatz),
    kv: gkv ? krankenbeitrag(kvEntgelt, jahr.kvBasisSatz, kvZusatz) : KEIN,
    pv: gkv ? pflegebeitrag(kvEntgelt, pvSaetze) : KEIN,
  })
  const laufend = zweigeAuf(rvBase, kvBase)

  // Privat versichert: der Arbeitgeber zahlt höchstens den halben Satz auf die
  // Bemessungsgrenze, den Rest des Beitrags trägt der Arbeitnehmer selbst.
  let pkv: Zweig | null = null
  if (!gkv) {
    const zuschussGrenze = cent(kvBase * ((jahr.kvBasisSatz + kvZusatz) / 2))
    const ag = cent(Math.min(input.pkvEmployerSubsidy ?? zuschussGrenze, zuschussGrenze))
    pkv = { ag, an: cent(Math.max(0, (input.pkvMonthly ?? 0) - ag)) }
  }
  const kvAG = pkv ? pkv.ag : laufend.kv.ag

  // §120 Beiträge auf die Einmalzahlung — anteilige Jahresgrenze statt Monatsgrenze
  const beitragspflichtigerBonus = Math.max(
    0, sonstigeBezuege - Math.max(0, input.sonstigeBezuegeBeitragsfrei ?? 0))

  /*
   * §335 Im Monat einer Einmalzahlung gibt es EINE Rechnung — nach der Art, die gilt.
   *
   * WAS HIER STAND
   * Die Einmalzahlung lief IMMER durch die Rechnung des Regelfalls (`einmalbezugBeitraege`), und ihr Ergebnis
   * wurde zu dem der Sonderform addiert:
   *
   *   rv: { an: cent(s.rvAN + (bonusSv?.rvAN ?? 0)), … }     // s = Minijob, kurzfristig oder Übergangsbereich
   *
   * Gemessen am 09.12.2026 (2026, gesetzlich versichert, ein Kind, Zusatzbeitrag 2,9 %):
   *   Minijob 550 € + 300 € Weihnachtsgeld: dem Arbeitnehmer 83,25 € abgezogen statt 30,60 € — Kranken-, Pflege-,
   *     Arbeitslosen- und der halbe Rentenbeitrag auf das Weihnachtsgeld, die es im Minijob nicht gibt; mit
   *     Befreiung von der Rentenpflicht trotzdem 27,90 € Rente. Der Arbeitgeber: der halbe Regelbeitrag statt der
   *     Pauschalen, und die Pauschsteuer nur auf 550 €.
   *   Kurzfristig 1.500 € + 400 € Prämie: je 84,60 € Beiträge — in einer Beschäftigung, die in allen Zweigen
   *     versicherungsfrei ist; der Hinweis „beitragsfrei in allen Zweigen" stand daneben.
   *   Übergangsbereich 1.200 € + 600 €: die Formel auf 1.200 € und daneben der Regelbeitrag auf 600 € —
   *     Arbeitnehmer 307,66 € statt 362,45 €, Arbeitgeber 404,36 € statt 386,61 €.
   *
   * WIE JETZT
   * Minijob und kurzfristige Beschäftigung: laufendes Entgelt und Einmalzahlung ZUSAMMEN in die Rechnung der Art
   * (Minijob-Zentrale: für Einmalzahlungen „grundsätzlich die gleichen Abgaben wie für den laufenden Verdienst").
   * Übergangsbereich: die Formel auf beides zusammen (Gemeinsames Rundschreiben vom 20.12.2022, Beispiel 26: „aus
   * der BE … ermittelt aus 1.200,00 €"); hebt die Einmalzahlung den Monat über die Obergrenze, gelten für diesen
   * Monat die allgemeinen Regeln auf das tatsächliche Entgelt (Ziffer 4.3.3.3) — also die Rechnung des Regelfalls
   * samt Jahresgrenze, wie sie für alle anderen dasteht.
   */
  const entgeltMitEinmalzahlung = cent(svBrutto + beitragspflichtigerBonus)
  const ueberDerObergrenze = art === 'uebergangsbereich' && beitragspflichtigerBonus > 0
    && entgeltMitEinmalzahlung > jahr.uebergangsbereichObergrenze
  const nachAllgemeinenRegeln = art === 'regulaer' || ueberDerObergrenze
  /*
   * Der Hinweis zur Art. Der Satz „Das Entgelt liegt im Übergangsbereich … Der Arbeitnehmeranteil ist deshalb
   * vermindert" stimmt in einem Monat über der Obergrenze nicht — dort steht stattdessen, dass die allgemeinen
   * Regeln gelten (`einmalzahlungInSonderform`). Gesehen in der Ausgabe der Prüfung `d28`: beide Sätze
   * nebeneinander. (Der andere Hinweis zur Art — ein vereinbarter Minijob über der Grenze — bleibt immer stehen.)
   */
  const ermaessigungGiltNicht = ueberDerObergrenze && input.beschaeftigungsart !== 'minijob'
  if (artErgebnis.hinweis && !ermaessigungGiltNicht) warnings.push(artErgebnis.hinweis)

  const bonusSv = beitragspflichtigerBonus > 0 && nachAllgemeinenRegeln
    ? einmalbezugBeitraege({
        jahr: input.jahr,
        monat: input.monat ?? 12,
        betrag: beitragspflichtigerBonus,
        bisherBeitragspflichtig: input.bisherBeitragspflichtig ?? 0,
        bisherRv: input.bisherBeitragspflichtigRv,
        bisherKv: input.bisherBeitragspflichtigKv,
        laufendesEntgelt: svBrutto,
        // §334 Beitragspflichtig ist das laufende Entgelt nur bis zur Grenze des Monats — je Grenze, und so,
        // wie der Rechenkern sie für diesen Menschen gebildet hat (Teilmonat, Mehrfachbeschäftigung).
        laufendRv: rvBase,
        laufendKv: zurKv ? kvBase : 0,
        eintrittsMonat: input.eintrittsMonat,
        // §334 Die Tage des Jahres: die der früheren Monate und die dieses Monats — ein privat versicherter
        // Monat zählt für die Krankenversicherung nicht mit.
        svTageRv: input.bisherSvTageRv != null ? input.bisherSvTageRv + svTage : undefined,
        svTageKv: input.bisherSvTageKv != null ? input.bisherSvTageKv + (zurKv ? svTage : 0) : undefined,
        ersatzMonate: input.bisherErsatzMonate,
        monateOhneAbrechnung: input.bisherFehlendeMonate,
        versicherung: input.insuranceType,
        zusatzbeitragProzent: input.zusatzbeitragPercent,
        bundesland: input.bundesland,
        hatKinder: input.hasChildren,
        kinderUnter25: input.childrenUnder25,
        kinderfreibetraege: input.childCount,
        rvExempt: input.rvExempt,
      })
    : null
  if (bonusSv) warnings.push(...bonusSv.warnungen)
  // §158 Die anteilige JAHRESgrenze für Einmalzahlungen wird hier noch mit der
  // vollen Grenze gebildet. Bei Mehrfachbeschäftigung ist auch sie zu teilen —
  // die Zahl dafür (das Gesamtentgelt des ganzen Jahres) liegt dem Betrieb
  // nicht vor, sie kommt von der Krankenkasse (§28i SGB IV). Deshalb wird
  // gesagt, was gerechnet wurde, statt eine Zahl zu erfinden.
  if (bonusSv && weiteresEntgelt > 0) {
    warnings.push(
      'Einmalzahlung bei Mehrfachbeschäftigung: Die anteilige Jahres-'
      + 'Beitragsbemessungsgrenze wurde mit der vollen Grenze gebildet. Das '
      + 'Gesamtentgelt des Jahres stellt die Krankenkasse fest '
      + '(§28i SGB IV) — der Beitrag auf diese Einmalzahlung gehört danach '
      + 'geprüft.',
    )
  }
  if (sonstigeBezuege > 0 && input.monat == null) {
    warnings.push(
      'Ohne Abrechnungsmonat lässt sich die anteilige Jahres-Beitragsbemessungsgrenze '
      + 'für die Einmalzahlung nicht bilden — gerechnet wurde mit dem vollen Jahr.',
    )
  }

  // §121 Minijob, kurzfristige Beschäftigung und Übergangsbereich rechnen
  // anders. Für sie ersetzt das Ergebnis die reguläre Beitragsrechnung.
  // §335 … auf das GANZE Entgelt des Monats: laufend und einmalig zusammen.
  const nachArt = (entgelt: number) => beitraegeNachArt({
    jahr: input.jahr,
    entgelt,
    art,
    versicherung: input.insuranceType,
    zusatzbeitragProzent: input.zusatzbeitragPercent,
    bundesland: input.bundesland,
    hatKinder: input.hasChildren,
    kinderUnter25: input.childrenUnder25,
    rvExempt: input.rvExempt,
    rvBefreiung: input.rvBefreiung,
    pauschalsteuer: input.pauschalsteuer,
  })
  const sonderBeitraege = ueberDerObergrenze ? null : nachArt(entgeltMitEinmalzahlung)
  // Was dieselbe Art OHNE die Einmalzahlung gekostet hätte — nur um auszuweisen, was auf sie entfällt.
  const sonderOhneEinmalzahlung = art !== 'regulaer' && beitragspflichtigerBonus > 0 ? nachArt(svBrutto) : null
  if (sonderBeitraege) warnings.push(...sonderBeitraege.hinweise)
  warnings.push(...einmalzahlungInSonderform({
    art, jahr, laufend: svBrutto, einmal: beitragspflichtigerBonus,
    beitragsfrei: Math.max(0, input.sonstigeBezuegeBeitragsfrei ?? 0),
    regelmaessig: regelmaessigesEntgelt, ueberDerObergrenze, pauschalsteuer: input.pauschalsteuer === true,
  }))

  /*
   * §332 Was am Ende je Zweig dasteht.
   *
   * REGELFALL: EINE Rechnung je Zweig auf laufendes Entgelt und Einmalzahlung zusammen. Vorher wurde das
   * Weihnachtsgeld für sich verbeitragt und gerundet und der laufende Lohn für sich, und beides addiert — zwei
   * Rundungen, wo die Verordnung eine vorsieht.
   *
   * SONDERFORMEN (Minijob, kurzfristig, Übergangsbereich): EINE Rechnung der Art auf laufendes Entgelt und
   * Einmalzahlung zusammen (§335, siehe oben bei `entgeltMitEinmalzahlung`). Hier stand die Summe aus der Rechnung
   * der Art und der des Regelfalls für die Einmalzahlung.
   */
  let zweige: Zweige
  let svANSonstige = 0
  let svAGSonstige = 0
  // Der Anteil der Einmalzahlung: was MIT ihr mehr anfällt als ohne sie. So ergeben „laufend" und „auf die
  // Einmalzahlung" zusammen genau die Zeile, die dasteht — in jeder Art.
  const ohneEinmalzahlung = (): Zweige => {
    const o = sonderOhneEinmalzahlung
    if (o) return {
      rv: { an: o.rvAN, ag: o.rvAG }, kv: { an: o.kvAN, ag: o.kvAG },
      pv: { an: o.pvAN, ag: o.pvAG }, av: { an: o.avAN, ag: o.avAG },
    }
    return pkv ? { ...laufend, kv: pkv } : laufend
  }
  if (sonderBeitraege) {
    const s = sonderBeitraege
    zweige = {
      rv: { an: s.rvAN, ag: s.rvAG }, kv: { an: s.kvAN, ag: s.kvAG },
      pv: { an: s.pvAN, ag: s.pvAG }, av: { an: s.avAN, ag: s.avAG },
    }
  } else {
    zweige = bonusSv
      ? zweigeAuf(cent(rvBase + bonusSv.pflichtigRv), cent(kvBase + bonusSv.pflichtigKv))
      : laufend
    if (pkv) zweige = { ...zweige, kv: pkv }
  }
  if (beitragspflichtigerBonus > 0) {
    svANSonstige = cent(summeAN(zweige) - summeAN(ohneEinmalzahlung()))
    svAGSonstige = cent(summeAG(zweige) - summeAG(ohneEinmalzahlung()))
  }

  // Die Summe der Abzüge ist die Summe der Zeilen, die dastehen — nicht noch einmal gerechnet.
  const svTotal = summeAN(zweige)

  // ─ 3. Lohnsteuer nach dem amtlichen Programmablaufplan ────────────────────
  // Grundlage ist das Steuerbrutto — steuerfreie Zuschläge bleiben draußen.
  if (input.taxClass === 6) {
    warnings.push('Steuerklasse 6: volle Besteuerung ohne Freibeträge.')
  }
  // §121 Beim Minijob mit Pauschsteuer wird NICHT nach ELStAM besteuert — die
  // 2 % des Arbeitgebers decken alles ab, auch Soli und Kirchensteuer. Der
  // Verdienst taucht dann in der Steuererklärung gar nicht auf.
  const individuell = individuellBesteuert(art, input.pauschalsteuer)
  const steuer = individuell ? lohnsteuerBerechnen({
    jahr: input.jahr,
    steuerBruttoMonat: steuerBrutto,
    steuerklasse: input.taxClass,
    kinderfreibetraege: input.childCount,
    zusatzbeitragProzent: input.zusatzbeitragPercent ?? jahr.kvZusatzSatzDurchschnitt * 100,
    versicherung: input.insuranceType,
    pkvBeitragMonat: input.pkvMonthly,
    pkvZuschussMonat: input.insuranceType === 'PKV' ? kvAG : undefined,
    kirchensteuer: input.churchTax,
    bundesland: input.bundesland,
    hatKinder: input.hasChildren,
    kinderUnter25: input.childrenUnder25,
    rentenversicherungspflichtig: !input.rvExempt,
    freibetragMonat: input.freibetragMonat,
    hinzurechnungMonat: input.hinzurechnungMonat,
    faktor: input.faktor,
    sonstigeBezuege,
    jahresArbeitslohn: input.jahresArbeitslohn ?? steuerBrutto * 12,
  }) : {
    lohnsteuer: 0, soli: 0, kirchensteuerBasis: 0,
    lohnsteuerSonstige: 0, soliSonstige: 0, kirchensteuerBasisSonstige: 0,
  }
  if (!individuell) {
    warnings.push(
      'Minijob mit Pauschsteuer: Der Arbeitgeber trägt 2 % Pauschsteuer (§40a Abs.2 EStG). '
      + 'Beim Arbeitnehmer wird keine Lohnsteuer einbehalten.',
    )
  } else if (art === 'minijob') {
    /*
     * §335 Der Minijob OHNE Pauschsteuer sagt, was er ist. Bis hierher rechnete das Programm für ihn beides: die
     * Lohnsteuer nach den Steuermerkmalen UND 2 % Pauschsteuer beim Arbeitgeber — der Haken in den Stammdaten ist
     * anfangs nicht gesetzt, und kaum jemand wird gemerkt haben, dass er etwas bedeutet. Jetzt gilt er; deshalb
     * steht an jeder solchen Abrechnung, was daraus folgt und wo man es ändert.
     */
    warnings.push(
      'Minijob ohne Pauschsteuer: Besteuert wird nach den Steuermerkmalen (ELStAM); der Lohn wird bescheinigt und '
      + 'gehört in die Steuererklärung. Soll stattdessen der Arbeitgeber 2 % pauschal tragen (§40a Abs. 2 EStG), '
      + 'gehört in den Lohn-Stammdaten der Haken „2 % Pauschsteuer" gesetzt.',
    )
  }

  // Die Gesamtwerte enthalten die Einmalzahlung — abgezogen wird beides zusammen.
  const lohnsteuerMonthly = cent(steuer.lohnsteuer + steuer.lohnsteuerSonstige)
  const soliMonthly = cent(steuer.soli + steuer.soliSonstige)
  // Der Ablaufplan liefert die Bemessungsgrundlage nach §51a EStG, also mit
  // Kinderfreibetrag. Der Landessatz kommt von uns — er steht nicht im Plan.
  /*
   * §332 Bei der Kirchenlohnsteuer bleiben Bruchteile eines Cents UNBERÜCKSICHTIGT — sie wird abgeschnitten, nicht
   * gerundet.
   *
   * Hier stand `round2(basis * satz)`. 123,50 € Bemessung zu 9 % sind 11,115 €: einbehalten werden 11,11 €, das
   * Programm behielt 11,12 € ein — bei rund der Hälfte aller Abrechnungen mit Kirchensteuer ein Cent zu viel.
   *
   * Die Quelle: Für Bayern steht es im Gesetz (§9 Abs. 2 AVKirchStG: „Bei der Berechnung der Kircheneinkommensteuer
   * und der Kirchenlohnsteuer bleiben Bruchteile von Cent unberücksichtigt"). Für die anderen Länder ist es die
   * durchweg beschriebene Praxis; an deren Gesetzen ist es NICHT nachgelesen (`STAND.md`). Für kaufmännisches
   * Runden gibt es keine Quelle.
   *
   * Gerechnet in ganzen Cent: Die Bemessung kommt als Cent-Betrag aus dem Ablaufplan, der Satz ist 8 oder 9 —
   * so entsteht keine Kommazahl, die knapp neben der Grenze liegen könnte.
   */
  const kirchensteuerProzent = Math.round(kirchensteuerRate(input.bundesland) * 100)
  const kirchensteuerAuf = (bemessung: number) => Math.floor(Math.round(bemessung * 100) * kirchensteuerProzent / 100) / 100
  const kirchensteuerSonstige = input.churchTax ? kirchensteuerAuf(steuer.kirchensteuerBasisSonstige) : 0
  const kirchensteuerMonthly = input.churchTax
    ? cent(kirchensteuerAuf(steuer.kirchensteuerBasis) + kirchensteuerSonstige)
    : 0

  // ─ 4. Net ─────────────────────────────────────────────────────────────────
  // §332 Lauter Cent-Beträge, die so auf der Abrechnung stehen — das Netto ist ihre Differenz, nicht mehr die
  // einer ungerundeten Nebenrechnung.
  const totalDeductions = cent(svTotal + lohnsteuerMonthly + soliMonthly + kirchensteuerMonthly)
  // §156 Der umgewandelte Betrag ist bereits an die Versorgungseinrichtung
  // geflossen — er steht nicht mehr zur Auszahlung. Der Zuschuss des
  // Arbeitgebers mindert das Netto NICHT: Er kommt obendrauf und war nie Teil
  // des Entgelts.
  const netto = cent(Math.max(0, brutto - bavUmwandlung - totalDeductions))

  // ─ 5. Employer costs ──────────────────────────────────────────────────────
  // §156 Das umgewandelte Entgelt ist für den Arbeitgeber weiterhin Aufwand —
  // es fließt nur an die Versorgungseinrichtung statt an den Beschäftigten.
  // Deshalb bleibt es in den Arbeitgeberkosten stehen.
  // §157 Die Beiträge auf das fiktive Entgelt sind echter Aufwand des
  // Betriebs: Er trägt sie allein und bekommt sie nicht erstattet. Sie hier
  // wegzulassen ließe Kurzarbeit billiger aussehen, als sie ist.
  const kug = cent(Math.max(0, input.kug ?? 0))
  const kugSvAG = cent(Math.max(0, input.kugSvAG ?? 0))

  // §159 Die Umlagen. Sie sind keine Sozialversicherungsbeiträge und tauchen
  // beim Arbeitnehmer nirgends auf — es sind reine Arbeitgeberkosten, die
  // jeden Monat anfallen. Wer sie weglässt, rechnet die Personalkosten zu
  // niedrig und führt Geld nicht ab, das die Prüfung nachfordert.
  const umlagen = umlagenBerechnen(
    svBrutto,
    input.umlagesaetze ?? { u1: null, u2: null },
    jahr,
    input.umlagepflichtigU1 !== false,
    input.insolvenzgeldpflichtig !== false,
    art,
  )
  warnings.push(...umlagen.hinweise)

  const totalAgCost = cent(brutto + summeAG(zweige)
    + (sonderBeitraege?.pauschsteuerAG ?? 0)
    + kugSvAG
    + umlagen.gesamt)

  return {
    brutto,
    regularPay,
    overtimePay,
    surchargesTotal,
    grundlage: `${jahr.quelle} · geprüft ${jahr.geprueft}`,
    steuerfreieZuschlaege: frei.steuerfrei,
    svfreieZuschlaege: frei.svfrei,
    steuerBrutto,
    svBrutto,
    // §335 In der Sonderform läuft die Einmalzahlung nicht durch die Jahresgrenze — sie zählt hier ganz, wie
    // bisher (was ein Minijob-Monat für die Jahresgrenze einer SPÄTEREN Einmalzahlung bedeutet, ist offen, §341).
    beitragspflichtigRv: cent(rvBase + (bonusSv ? bonusSv.pflichtigRv : beitragspflichtigerBonus)),
    // Privat Versicherte zahlen keinen entgeltabhängigen Krankenbeitrag — für diese Grenze ist nichts
    // beitragspflichtig, und der Monat zählt für sie auch nicht mit seinen Tagen (`zaehltZurKrankenversicherung`).
    beitragspflichtigKv: zurKv ? cent(kvBase + (bonusSv ? bonusSv.pflichtigKv : beitragspflichtigerBonus)) : 0,
    einmalzahlungJahresgrenze: bonusSv ? {
      grenzeRv: bonusSv.grenzeRv, grenzeKv: bonusSv.grenzeKv,
      raumRv: bonusSv.raumRv, raumKv: bonusSv.raumKv,
      pflichtigRv: bonusSv.pflichtigRv, pflichtigKv: bonusSv.pflichtigKv,
    } : null,
    bavUmwandlung,
    kug,
    kugSvAG,
    umlageU1: umlagen.u1,
    umlageU2: umlagen.u2,
    insolvenzgeldUmlage: umlagen.insolvenzgeld,
    sonstigeBezuege,
    lohnsteuerSonstige: steuer.lohnsteuerSonstige,
    kirchensteuerSonstige,
    soliSonstige: steuer.soliSonstige,
    svANSonstige,
    svAGSonstige,
    rvAN: zweige.rv.an,
    kvAN: zweige.kv.an,
    pvAN: zweige.pv.an,
    avAN: zweige.av.an,
    svTotal,
    lohnsteuerMonthly,
    kirchensteuerMonthly,
    soliMonthly,
    totalDeductions,
    netto,
    rvAG: zweige.rv.ag,
    kvAG: zweige.kv.ag,
    pvAG: zweige.pv.ag,
    avAG: zweige.av.ag,
    svTage,
    beschaeftigungsart: art,
    pauschsteuerAG: sonderBeitraege?.pauschsteuerAG ?? 0,
    totalAgCost,
    warnings,
  }
}

/** §332 Auf Cent — mit der EINEN Rundung (`runden.ts`). Hier stand `Math.round(n * 100) / 100`. */
const cent = (n: number) => kaufmaennisch(n)

/** Die vier Zweige einer Abrechnung. */
interface Zweige { rv: Zweig; av: Zweig; kv: Zweig; pv: Zweig }
const KEIN: Zweig = { an: 0, ag: 0 }
const summeAN = (z: Zweige) => cent(z.rv.an + z.kv.an + z.pv.an + z.av.an)
const summeAG = (z: Zweige) => cent(z.rv.ag + z.kv.ag + z.pv.ag + z.av.ag)


// ── DATEV CSV export ─────────────────────────────────────────────────────────

export interface DATEVRow {
  employeeId: string
  employeeName: string
  year: number
  month: number
  brutto: number
  netto: number
  lohnsteuer: number
  rv: number
  kv: number
  pv: number
  av: number
  totalAgCost: number
}

export function toDATEVCsv(rows: DATEVRow[]): string {
  const header = [
    'Personalnummer', 'Name', 'Jahr', 'Monat',
    'Brutto', 'Netto', 'Lohnsteuer',
    'RV-AN', 'KV-AN', 'PV-AN', 'AV-AN',
    'AG-Gesamtkosten',
  ].join(';')
  const lines = rows.map(r => [
    r.employeeId, r.employeeName, r.year, r.month,
    fmt(r.brutto), fmt(r.netto), fmt(r.lohnsteuer),
    fmt(r.rv), fmt(r.kv), fmt(r.pv), fmt(r.av),
    fmt(r.totalAgCost),
  ].join(';'))
  return [header, ...lines].join('\r\n')
}

function fmt(n: number): string {
  return n.toFixed(2).replace('.', ',')
}
