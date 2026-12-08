export type ModulTyp =
  | 'dienstplanung'
  | 'einsatzplanung'
  | 'zeiterfassung'
  | 'urlaubsplanung'
  | 'vertretungsmanagement'
  | 'aufgabenmanagement'
  | 'tourenplanung'
  | 'objektplanung'
  | 'fahrzeugverwaltung'
  | 'inventur'
  | 'qualitaetsmanagement'
  | 'teamsitzungen'
  | 'dokumentation'
  | 'materialverwaltung'

export type BetriebsTyp =
  | 'mon_fri'
  | 'mon_sat'
  | '7_tage'
  | '24_7'
  | 'schichtbetrieb'
  | 'bedarfsgesteuert'
  | 'bereitschaft'

export type EinheitTyp = 'gruppe' | 'bereich' | 'station' | 'tour' | 'objekt' | 'fahrzeug' | 'raum' | 'etage'

export type SchichtTyp =
  | 'frueh'
  | 'spaet'
  | 'nacht'
  | 'mittel'
  | 'bereitschaft'
  | 'rufbereitschaft'
  | 'sonderdienst'

export type WochentagKuerzel = 'Mo' | 'Di' | 'Mi' | 'Do' | 'Fr' | 'Sa' | 'So'

export interface PlanungsEinheit {
  id: string
  name: string
  typ: EinheitTyp
  mindestbesetzung: number
  /**
   * §323 Was diese Gruppe an einzelnen Tagen nach der BELEGUNG braucht —
   * `{ "2026-03-02": 3 }`. Gerechnet von der Kita-Edition aus Verträgen,
   * Betreuungszeiten und Abmeldungen, nach der Besetzungsregel des Hauses.
   *
   * Fehlt das Feld oder ein Tag darin, gilt `mindestbesetzung` wie bisher.
   * `0` heißt: An dem Tag wird in der Gruppe niemand erwartet.
   */
  bedarfJeTag?: Record<string, number>
  maximalbesetzung?: number
  erforderlicheQualifikationen: string[]
  aufgaben: string[]
  // §71 hierarchy: for typ 'gruppe' the parent Etage/Bereich unit id
  etageId?: string
  /**
   * §166 Diese Gruppe gibt bis zu diesem Tag niemanden an andere Gruppen ab.
   *
   * Eine Kita in der Eingewöhnung gibt niemanden ab — die Kinder lernen
   * gerade ein Gesicht. Mit Ablaufdatum, weil eine Sperre ohne eines in zwei
   * Jahren noch dasteht.
   */
  abgabeGesperrtBis?: string
  /**
   * §182 Zeitraum, in dem diese Gruppe unterwegs ist — Fahrt, Projektwoche,
   * Schließzeit. Sie braucht dann keine Mindestbesetzung, und es wird ihr
   * niemand von außen zugeteilt; ihre eigenen Kräfte sind mit unterwegs und
   * arbeiten ganz normal.
   */
  unterwegsVon?: string
  unterwegsBis?: string
  unterwegsGrund?: string
  abgabeGrund?: string
}

export interface SchichtDefinition {
  id: string
  name: string
  typ: SchichtTyp
  von: string
  bis: string
  uebernacht: boolean
  minBesetzungGesamt: number
  aufgaben: string[]
  erforderlicheQualifikationen?: string[]
}

export interface PausenRegelung {
  automatisch: boolean
  nachMinuten: number
  dauertMinuten: number
}

export interface Schichtmodell {
  arbeitstage: WochentagKuerzel[]
  schichten: SchichtDefinition[]
  pausenRegelung: PausenRegelung
}

export interface HarteRegel {
  id: string
  kategorie: 'arbeitszeit' | 'ruhezeit' | 'qualifikation' | 'besetzung' | 'folgetag' | 'gesetz'
  beschreibung: string
  typ: string
  wert?: number
  einheit?: string
  quelle: 'gesetz' | 'tarifvertrag' | 'betriebsvereinbarung' | 'unternehmen'
}

export interface WeicheRegel {
  id: string
  kategorie: 'fairness' | 'wunsch' | 'praeferenz' | 'belastung' | 'kontinuitaet'
  beschreibung: string
  gewicht: number
}

export interface PlanungsRegelSet {
  hart: HarteRegel[]
  weich: WeicheRegel[]
}

export interface FairnessKonfig {
  wochenendArbeit: boolean
  wochenendLimitProMonat?: number
  nachtdienstFair: boolean
  schichttypFairness: boolean
  belastungsgleichverteilung: boolean
}

export interface VertretungsKonfig {
  eskalationsReihenfolge: ('gruppe' | 'standort' | 'organisation' | 'springerpool')[]
  qualifikationsPflicht: boolean
  maxWartezeitMinuten?: number
}

export interface TagesablaufElement {
  uhrzeit: string
  beschreibung: string
  einheit?: string
  aufgabe?: string
}

export interface StandortModell {
  locationId: string
  locationName: string
  planungsEinheiten: PlanungsEinheit[]
  schichtmodell: Schichtmodell
  planungsRegeln: PlanungsRegelSet
  fairnessKonfig: FairnessKonfig
  vertretungsKonfig: VertretungsKonfig
  tagesablauf?: TagesablaufElement[]
}

export interface OrganisationConfig {
  name: string
  branche: string
  betriebsTyp: BetriebsTyp
  beschreibung: string
  bundesland?: string
  gesetzlicherRahmen: string[]
}

export interface CompanyModel {
  schemaVersion: '1.0'
  customerId: string
  organisation: OrganisationConfig
  standortModelle: StandortModell[]
  aktivierteModule: ModulTyp[]
  erkannteModule: ModulTyp[]
}

// Per-location planning model — primary unit for solver configuration.
// Each Standort owns an independent LocationModel stored in LocationRuleModelRecord.
export interface LocationModel extends StandortModell {
  customerId: string
  betriebsTyp: BetriebsTyp
  bundesland?: string
}

export interface PlanungsWunsch {
  datum: string
  schichtId: string
  /**
   * §229 Die gewünschte DIENSTART, wenn es um eine Art geht und nicht um
   * einen bestimmten Dienst.
   *
   * Die dauerhafte Vorliebe („ich mag Frühdienste") meint jeden Frühdienst.
   * Übersetzt wurde sie in den ERSTEN gefundenen — im Paket der Kita also in
   * „Frühdienst 8". Wer ein Tagesmuster von sieben Stunden hat, kann den nie
   * bekommen: Der Wunsch war strukturell unerfüllbar, und in der Zelle stand
   * jeden Tag ein rotes Kreuz. Die Oberfläche hat schon immer über die ART
   * geurteilt (`shift.type === w.preferredShiftType`) — nur der Rechendienst
   * bekam eine einzelne Kennung.
   *
   * Ein Wunsch für einen bestimmten Tag bleibt eine Kennung: Wer „am Freitag
   * den Spätdienst" beantragt, meint den und nicht irgendeinen.
   */
  schichtTyp?: SchichtTyp
  typ: 'wunsch' | 'wunschfrei'
  prioritaet: 1 | 2 | 3
  // §73 first-come tie-break: ISO timestamp of submission — among equal-priority
  // wishes for the same slot, the earlier submission wins
  eingereichtAm?: string
  /**
   * §293 Die Leitung hat diesen Wunsch GENEHMIGT.
   *
   * Dann ist er keine Vorliebe mehr, die gegen Stundenziel und Fairness
   * antritt, sondern eine Zusage: Der Rechendienst hält sie und plant den
   * Rest darum herum.
   *
   * Vorher gab es diese Unterscheidung nicht. Ein genehmigter Wunsch wog
   * genauso viel wie ein offener — 500 bis 3.000 gegen 10.000 für eine
   * Unterbesetzung. Die Genehmigung war damit eine Geste ohne Wirkung, und
   * genau so wurde es gemeldet.
   */
  genehmigt?: boolean
  /** §293 Welcher Wunsch das war — damit die Rückmeldung ihn benennen kann. */
  wunschId?: string
}

export interface PlanungsMitarbeiter {
  id: string
  name: string
  /**
   * §171 Die Funktion im Betrieb — „Erzieher", „Standortleitung", „Springer".
   *
   * Sie fehlte, und das war der teuerste stille Fehler dieser Schnittstelle:
   * Ein Regelpaket fragt nach der Rolle („die Leitung springt nur im
   * Notfall ein", „die Springerin hat keine Frühdienste"). Der Rechendienst
   * sucht dafür in `rolle`, `position` und `funktion` — die App schickte
   * keins davon. Jede rollenbasierte Regel lief damit ins Leere. In der
   * Abnahme am Rechendienst fiel es nicht auf, weil deren Prüfmodell die
   * Felder von Hand setzt.
   */
  position?: string
  funktion?: string
  einheiten: string[]
  // §71 home group: preferred unit; assignments elsewhere count as "Springer"
  stammEinheitId?: string
  verfuegbareSchichtTypen: SchichtTyp[]
  wochenstundenSoll: number
  arbeitstageProWoche: number
  /**
   * §181 Wie sich die Wochenstunden auf die Tage verteilen — `[{stunden, tage}]`.
   *
   * Stand bis zum 02.10.2026 als Namenstabelle im Regelpaket der Kita. Das war
   * eine Angabe aus dem Arbeitsvertrag am falschen Ort: Sie konnte der
   * Stundenzahl in den Stammdaten widersprechen, und dann kam kein schlechterer
   * Plan heraus, sondern gar keiner. Jetzt stehen beide nebeneinander und
   * werden zusammen geprüft, bevor gespeichert wird.
   *
   * Leer heißt: kein festes Muster, der Rechendienst verteilt wie bisher.
   */
  tagesmuster?: Array<{ stunden: number; tage: number }>
  /**
   * §236 Die dauerhafte Schichtvorliebe ist entfallen.
   *
   * Das Feld bleibt im Vertrag, damit ein älterer Rechendienst an einer
   * Nachricht ohne es nicht scheitert — die App schickt es nicht mehr, und
   * `vorlieben_aus_stammdaten` wertet es nicht mehr aus. Ein Wunsch, der an
   * jedem Tag gilt, verschiebt die Verteilung über Monate; genau die soll die
   * Fairness regeln.
   */
  vorliebe?: string
  qualifikationen: string[]
  /**
   * §233 Welche Tätigkeiten dieser Mensch übernehmen darf.
   *
   * Aus `Employee.allowedTasks`, gepflegt unter „Aufgaben". Verlangt ein
   * Dienst eine Tätigkeit, die hier fehlt, darf er nicht zugeteilt werden —
   * dieselbe Form wie bei den Qualifikationen.
   *
   * Eine LEERE Liste heißt „nichts zugeordnet", nicht „darf alles". Deshalb
   * greift die Regel nur an Diensten, die ausdrücklich etwas verlangen: Sonst
   * hätte ein Betrieb, der die Seite nie benutzt hat, über Nacht keinen Plan
   * mehr.
   */
  erlaubteAufgaben?: string[]
  nichtVerfuegbarAn: string[]
  urlaubAn: string[]
  wuensche: PlanungsWunsch[]
  besonderheiten?: string
  letzteSchichten?: Array<{ datum: string; schichtId: string }>
  belastungsHistorie?: {
    nachtSchichten: number    // count in last 5 weeks
    wochenendDienste: number  // count in last 5 weeks
    spaetDienste: number      // count in last 5 weeks
    // §163 Der Rechendienst gleicht nur INNERHALB des geplanten Zeitraums aus.
    // Diese Zähler tragen die Vorgeschichte über die Zeitraumgrenze.
    fruehDienste?: number
    freitagFrueh?: number
    freitagSpaet?: number
    /*
     * §268 Nicht nur WIE OFT, sondern WANN ZULETZT.
     *
     * Die Zähler darüber tragen die Vorgeschichte als Menge: „vier
     * Spätdienste in fünf Wochen". Für zwei Regeln reicht das nicht, weil sie
     * nach einem ABSTAND fragen und nicht nach einer Menge:
     *
     *   „Keiner darf den Freitagsfrüh- oder -spätdienst zweimal in Folge
     *    haben."
     *   „Den Spätdienst möglichst nur einmal in vier Wochen."
     *
     * Wer vier Spätdienste hatte, kann sie vor fünf Wochen gehabt haben oder
     * gestern. Für diese beiden Regeln ist das der ganze Unterschied, und
     * eine Zahl allein kann ihn nicht ausdrücken.
     *
     * Leer heißt: in den letzten fünf Wochen nicht vorgekommen.
     */
    letzterFreitagFrueh?: string | null
    letzterFreitagSpaet?: string | null
    letzterSpaet?: string | null
  }
}

export type PlanVariante = 'ausgewogen' | 'mitarbeiterfreundlich' | 'maximal_fair'

export interface CustomConstraintEntry {
  id: string
  name: string
  description: string
  code: string
}

export interface PlanningRuleModel {
  sessionId: string
  locationId: string
  customerId: string
  zeitraum: { von: string; bis: string; arbeitstage: string[] }
  einheiten: PlanungsEinheit[]
  schichten: SchichtDefinition[]
  harteRegeln: HarteRegel[]
  weicheRegeln: WeicheRegel[]
  fairness: FairnessKonfig
  mitarbeiter: PlanungsMitarbeiter[]
  kontext?: string
  vorherigeBewertung?: string
  existingSchedule?: Array<{ mitarbeiterId: string; datum: string; schichtId: string }>
  frozenDates?: string[]
  /**
   * §293 Wünsche, die in diesem Zeitraum gar nicht planbar sind.
   *
   * Sie gehen NICHT an den Rechendienst — für den sind sie Rauschen. Sie
   * stehen hier, damit die Leitung sie auf dem Bildschirm sieht. Vorher
   * landete derselbe Fall nur in der Serverausgabe, und die liest niemand,
   * der einen Dienstplan erstellt.
   */
  unerfuellbareWuensche?: Array<{
    mitarbeiter: string
    datum: string
    gewuenscht: string
    grund: string
    genehmigt: boolean
  }>
  planVariante?: PlanVariante
  customConstraints?: CustomConstraintEntry[]
  /**
   * §126 Regelpaket des Standorts — die von OKUN programmierte Dienstplanlogik.
   * Sie liegt als versionierter Code im Rechendienst, nicht in der Datenbank.
   * Der Unterschied zu `customConstraints`: die schreibt der Kunde, das Paket
   * schreiben wir.
   */
  rulePackId?: string
  /**
   * §169 Genehmigte Maßnahmen für diesen Zeitraum.
   *
   * Das Regelpaket fragt sie über `massnahme_aktiv` ab: Eine Gruppe, deren
   * Aufteilung die Leitung genehmigt hat, muss am nächsten Morgen nicht mehr
   * besetzt werden. Nur genehmigte kommen hier an — ein Vorschlag, den
   * niemand entschieden hat, ändert nichts an der Rechnung.
   */
  massnahmen?: Array<{ typ: string; ziel: string; tag: string }>
  // §72 break rules: presence time above threshold contains an unpaid break,
  // so net working time = presence − deduction. Solver uses NET for all hour math.
  pausenRegeln?: { thresholdMinutes: number; deductionMinutes: number }
}

export interface PlanEintrag {
  mitarbeiterId: string
  datum: string
  schichtId: string
  einheitId?: string
  funktion?: string
  aufgaben?: string[]
  istVertretung: boolean
  startzeit?: string
  endzeit?: string
  hinweis?: string
  // §66 assignment role within the shift (e.g. "Springer", "Gruppenleitung")
  role?: string
  // §67 how the assignment was created: 'solver' | 'manual' | 're-optimize' | 'frozen'
  source?: 'solver' | 'manual' | 're-optimize' | 'frozen'
  // §67 previous assignment that this entry replaced (for change minimization diff)
  changedFrom?: { schichtId: string; datum: string }
  // §68 natural-language explanation of why this employee was assigned here
  whyAssigned?: string
}

export interface PlanDecision {
  typ: string
  beschreibung: string
  betroffeneMitarbeiter?: string[]
  betroffenesDatum?: string
}

/**
 * §167/§169 Was zu tun wäre, wenn eine harte Regel gerissen ist — und ob es
 * dann aufgeht. Eigener Typ, weil die Oberfläche ihn braucht: Maßnahmen
 * werden dort entschieden, nicht nur gelesen.
 */
export interface PaketVorschlag {
  massnahmen: Array<{ typ: string; ziel: string; tag: string; text: string }>
  /**
   * Keine Vermutung: Der Rechendienst hat mit diesen Maßnahmen ein zweites
   * Mal gerechnet. Ein Vorschlag, den man nicht nachprüfen kann, hilft um
   * sechs Uhr morgens niemandem.
   */
  loest: boolean
  restVerletzungen: Array<{ art: string; text: string; anzahl: number }>
}

export interface GenerierterPlan {
  eintraege: PlanEintrag[]
  decisions: PlanDecision[]
  metadaten: {
    erstelltAm: string
    solver: string
    regelmodellVersion: string
    solverSeed?: number
  }
  // §68: per-day/employee explanations for unassigned slots
  whyNotAssigned?: Array<{
    mitarbeiterId: string
    datum: string
    grund: string
  }>
  // §96: Soll/Ist der Wochenstunden — Abweichungen werden benannt statt
  // durch gekürzte Dienstzeiten kaschiert.
  stundenbilanz?: Array<{
    mitarbeiterId: string
    woche: string
    sollStunden: number
    istStunden: number
    abweichungStunden: number
  }>
  // §96: welche individuellen Regeln tatsächlich angewendet wurden
  regelReport?: Array<{
    id?: string
    name: string
    angewendet: boolean
    fehler?: string
  }>
  // §126: das Regelpaket des Kunden — von OKUN programmierte Dienstplanlogik.
  // `regeln` listet auf, was es wirklich getan hat; ein leeres Protokoll bei
  // angewendet=true heißt: das Paket lief, hat aber nichts bewirkt.
  regelpaket?: {
    id: string
    name: string
    angewendet: boolean
    fehler?: string
    regeln?: string[]
    // §163 Was der fertige Plan an Regeln reißen musste. Erst nach dem Lösen
    // bekannt — vorher ist es eine Möglichkeit, keine Tatsache.
    //
    // „hart" heißt: etwas, das nicht passieren darf, ist passiert (eine Etage
    // ohne Frühdienst, eine Gruppe unter der Mindestbesetzung). „weich" heißt:
    // eine Regel musste weichen, damit es überhaupt einen Plan gibt (jemand
    // bekam zwei Spätdienste in einer Woche). Wer beides gleich anzeigt, sorgt
    // dafür, dass das Erste übersehen wird.
    verletzungen?: Array<{ art: 'hart' | 'weich'; text: string; anzahl: number }>
    hartVerletzt?: number
    weichVerletzt?: number
    // §164 Angaben, die IMMER in den Bericht gehören — auch wenn nichts
    // schiefging. „Die Leitung hat an allen zehn Tagen Leitungsdienst" ist
    // keine Verletzung, aber genau das, was die Leitung wissen will.
    hinweise?: string[]
    /**
     * §167 Was zu tun wäre, wenn eine harte Regel gerissen ist — und ob es
     * dann aufgeht.
     *
     * `loest` ist keine Vermutung: Der Rechendienst hat mit diesen Maßnahmen
     * ein zweites Mal gerechnet. Ein Vorschlag, den man nicht nachprüfen
     * kann, hilft um sechs Uhr morgens niemandem.
     */
    vorschlag?: PaketVorschlag | null
  } | null
}

// §13: PlanningSnapshot — immutable snapshot of a completed planning session
export type PlanningSnapshot = {
  sessionId: string
  locationId: string
  customerId: string
  zeitraumVon: string
  zeitraumBis: string
  plan: GenerierterPlan
  bewertung: PlanBewertung
  createdAt: string
}

export type FreigabeEmpfehlung = 'freigeben' | 'optimieren' | 'ueberarbeiten'

export interface RegelVerletzung {
  schwere: 'kritisch' | 'hoch' | 'mittel' | 'niedrig'
  regelId: string
  beschreibung: string
  betrifft: string[]
}

export interface OptimierungsVorschlag {
  typ: 'tausch' | 'verschiebung' | 'anpassung' | 'regel'
  beschreibung: string
  erwarteteVerbesserung: number
}

export interface PlanBewertung {
  gesamtScore: number
  kategorien: {
    regelkonformitaet: number
    fairness: number
    abdeckung: number
    wunscherfuellung: number
    qualitaet: number
  }
  verletzungen: RegelVerletzung[]
  optimierungsVorschlaege: OptimierungsVorschlag[]
  freigabeEmpfehlung: FreigabeEmpfehlung
  zusammenfassung: string
}

// ─── §34 Legal Jurisdiction ───────────────────────────────────────────────────
// Enum of supported legal jurisdictions for labor law compliance.
// Configurable per location; determines which statutory defaults apply.

export type LegalJurisdiction =
  | 'DE_ARBZG'         // German Arbeitszeitgesetz (default)
  | 'DE_BW'            // Baden-Württemberg (state-specific additions)
  | 'DE_BAY'           // Bavaria
  | 'DE_NRW'           // North Rhine-Westphalia
  | 'AT_ARBZG'         // Austrian Arbeitszeitgesetz
  | 'CH_OR'            // Swiss Code of Obligations
  | 'CUSTOM'           // Customer-defined rules only

export interface LegalPolicy {
  jurisdiction: LegalJurisdiction
  // Override individual statutory limits (leave null to use jurisdiction defaults)
  maxWeeklyHoursOverride?: number    // e.g. 40 for company policy stricter than law
  minRestHoursOverride?: number
  maxConsecutiveDaysOverride?: number
}

// ─── Planning Policy ─────────────────────────────────────────────────────────
// Human-readable admin configuration that governs how the solver is run.

export interface PlanningPolicy {
  locationId: string
  // How to handle employees with excess hours before the planning run
  defaultOvertimeHandling: 'reduce' | 'normal' | 'compensate'
  // Minimum acceptable quality score for auto-approval
  minAutoApproveScore: number
  // Whether to skip planning when staffing is provably infeasible
  failFastOnInfeasible: boolean
  updatedAt: string
}

// ─── Employee Requests ────────────────────────────────────────────────────────
// Structured employee requests that the solver considers.

export type EmployeeRequestType =
  | 'shift_wish'        // wants a specific shift
  | 'day_off_wish'      // wants a day off (wunschfrei)
  | 'vacation'          // approved vacation (hard block)
  | 'absence'           // approved absence (hard block)
  | 'overtime_reduce'   // wants fewer hours this period
  | 'overtime_compensate' // wants more hours this period

export type EmployeeRequestStatus = 'pending' | 'approved' | 'rejected' | 'expired'
export type EmployeeRequestPriority = 'low' | 'normal' | 'high' | 'critical'

export interface EmployeeRequest {
  id: string
  employeeId: string
  type: EmployeeRequestType
  status: EmployeeRequestStatus
  priority: EmployeeRequestPriority
  date?: string            // for day-specific requests
  dateRange?: { from: string; to: string }
  shiftId?: string         // for shift_wish
  reason?: string
  submittedAt: string
  respondedAt?: string
}
