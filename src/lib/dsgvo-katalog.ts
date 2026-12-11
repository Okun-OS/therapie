/**
 * §128 Der Datenkatalog: wo Personendaten liegen, wie lange sie bleiben müssen
 * und was beim Löschen mit ihnen geschieht.
 *
 * Warum ein Katalog und nicht Code an dreißig Stellen
 * ----------------------------------------------------
 * Personendaten liegen bei uns in rund dreißig Tabellen. Eine Auskunft nach
 * Art.15 DSGVO ist nur vollständig, wenn wirklich alle gemeint sind — und eine
 * Löschung ist nur richtig, wenn jede Tabelle einzeln beurteilt wird. Steht das
 * verstreut im Code, fehlt nach der nächsten neuen Tabelle garantiert eine.
 *
 * Der schwierigste Teil: LÖSCHEN IST OFT VERBOTEN
 * ------------------------------------------------
 * „Recht auf Löschung" heißt nicht „alles weg". Lohnunterlagen müssen sechs
 * Jahre aufbewahrt werden, Buchungsbelege zehn, Arbeitszeitnachweise zwei. Wer
 * sie auf Zuruf löscht, verstößt gegen Steuer- und Sozialrecht — und kann bei
 * der nächsten Betriebsprüfung nichts vorlegen.
 *
 * Richtig ist stattdessen die EINSCHRÄNKUNG DER VERARBEITUNG (Art.18 DSGVO):
 * die Daten bleiben, werden aber gesperrt und nur noch für den Zweck verwendet,
 * für den das Gesetz sie verlangt. Genau das macht dieser Katalog sichtbar —
 * für jede Datenart steht, was passiert und warum.
 *
 * ACHTUNG BEI DEN FRISTEN
 * -----------------------
 * Die Fristen unten sind nach bestem Wissen eingetragen und mit der Vorschrift
 * belegt, aus der sie stammen. Sie sind NICHT von einem Steuerberater oder
 * Datenschutzbeauftragten geprüft. Vor dem ersten echten Kunden gehört genau
 * das gemacht — es ist eine Datei und eine Stunde Arbeit.
 */

export type Behandlung =
  /** Wird gelöscht — keine Aufbewahrungspflicht */
  | 'loeschen'
  /** Bleibt, aber ohne Personenbezug — für Auswertungen und Statistik */
  | 'anonymisieren'
  /** Bleibt unverändert und wird gesperrt (Art.18 DSGVO) — gesetzliche Pflicht */
  | 'sperren'

export interface Datenart {
  /** Kurzname, wie er in der Auskunft steht */
  id: string
  bezeichnung: string
  /** Was der Betroffene darunter versteht — kein Tabellenname */
  beschreibung: string
  /** Die Prisma-Modelle, in denen diese Daten liegen */
  modelle: string[]
  behandlung: Behandlung
  /** Aufbewahrungsfrist in Jahren nach Ende der Beschäftigung, 0 = keine */
  fristJahre: number
  /** Die Vorschrift, aus der die Frist folgt */
  grundlage?: string
  /** Warum diese Behandlung — steht so auch im Löschbericht */
  begruendung: string
  /**
   * §300 Gibt es diese Datenart nur in einer Edition?
   *
   * Beim LÖSCHEN zählt das Kennzeichen nicht — dort wird immer alles
   * abgearbeitet. Es entscheidet nur, ob eine LEERE Datenart genannt wird:
   * In der Auskunft an die Pflegekraft eines Heims hat „Zugriffe auf
   * Kinderdaten: keine" nichts verloren, und im Verzeichnis eines Betriebs
   * ohne Kita-Edition stünde eine Verarbeitung, die es dort nicht gibt.
   */
  edition?: 'kita'
}

export const DATENARTEN: Datenart[] = [
  // ── Was bleiben muss ─────────────────────────────────────────────────────
  {
    id: 'lohnkonto',
    bezeichnung: 'Lohnabrechnungen',
    // §338 … und was das Programm zu einer Abrechnung angemerkt hat: Die Hinweise erklären die Rechnung und
    // teilen deshalb ihre Frist.
    beschreibung: 'Ihre monatlichen Abrechnungen, Einmalzahlungen und Korrekturen — und die Hinweise des Programms dazu.',
    modelle: ['PayrollEntry', 'PayrollBonus', 'PayrollCorrection', 'PayrollHinweis'],
    behandlung: 'sperren',
    fristJahre: 6,
    grundlage: '§41 Abs.1 EStG (Lohnkonto), §28f SGB IV (Beitragsunterlagen)',
    begruendung:
      'Das Lohnkonto muss bis zum Ablauf des sechsten Kalenderjahres nach der letzten '
      + 'Lohnzahlung aufbewahrt werden. Es wird gesperrt und nur noch für Prüfungen '
      + 'von Finanzamt und Rentenversicherung verwendet.',
  },
  {
    id: 'lohnstammdaten',
    bezeichnung: 'Steuer- und Sozialversicherungsdaten',
    beschreibung:
      'Steuerklasse, Steuer-ID, Krankenkasse, Sozialversicherungsnummer und der '
      + 'Stundensatz, mit dem Ihre Zuschläge gerechnet wurden.',
    modelle: ['EmployeePayrollProfile', 'SurchargeWageConfig'],
    behandlung: 'sperren',
    fristJahre: 6,
    grundlage: '§41 Abs.1 EStG',
    begruendung:
      'Diese Angaben gehören zum Lohnkonto und teilen dessen Frist. Bankverbindung und '
      + 'Anschrift werden jedoch sofort entfernt — sie werden nach dem Austritt nicht '
      + 'mehr gebraucht.',
  },
  {
    id: 'zeiterfassung',
    bezeichnung: 'Arbeitszeiten',
    beschreibung: 'Ihre Stempelzeiten, Pausen und Monatsabschlüsse.',
    modelle: ['TimeLog', 'TimeClockEntry', 'MonthlyClosing', 'TimesheetApproval', 'OvertimeRequest'],
    behandlung: 'sperren',
    fristJahre: 2,
    grundlage: '§16 Abs.2 ArbZG, §17 MiLoG',
    begruendung:
      'Aufzeichnungen über die Arbeitszeit sind zwei Jahre aufzubewahren. Danach werden '
      + 'sie gelöscht.',
  },
  {
    id: 'abwesenheiten',
    bezeichnung: 'Urlaub und Fehlzeiten',
    beschreibung: 'Urlaubsanträge, Krankmeldungen und sonstige Abwesenheiten.',
    modelle: ['Absence', 'VacationRequest'],
    behandlung: 'sperren',
    fristJahre: 6,
    grundlage: '§41 Abs.1 EStG',
    begruendung:
      'Fehlzeiten wirken auf die Lohnabrechnung und teilen deren Frist. '
      + 'Krankheitsdaten sind besonders geschützt und werden ausschließlich gesperrt '
      + 'aufbewahrt, nie ausgewertet.',
  },
  {
    id: 'unterlagen',
    bezeichnung: 'Personalakte',
    beschreibung: 'Arbeitsvertrag, Zeugnisse, Bescheinigungen, Lohnbelege, Krankmeldungen.',
    modelle: ['StoredFile'],
    behandlung: 'sperren',
    fristJahre: 10,
    grundlage: '§147 AO, §257 HGB (Buchungsbelege), Nachweispflichten',
    begruendung:
      'Lohnbelege sind Buchungsbelege und zehn Jahre aufzubewahren. Unterlagen ohne '
      + 'Aufbewahrungspflicht — etwa freiwillig eingereichte Nachweise — werden gelöscht.',
  },

  // ── Was ohne Personenbezug bleibt ────────────────────────────────────────
  {
    id: 'dienstplan',
    bezeichnung: 'Dienstplaneinträge',
    beschreibung: 'In welchen Schichten Sie eingeteilt waren.',
    // §169 Die Maßnahme gehört hierher, obwohl sie keine `employeeId` trägt:
    // Sie hält fest, WER entschieden hat, eine Gruppe aufzuteilen. Die
    // Vollständigkeitsprüfung sucht nach `employeeId` und hätte diese Tabelle
    // übersehen — genau der stille Fehler, vor dem §128 warnt.
    modelle: ['ScheduleEntry', 'PlanChange', 'PlanungsMassnahme'],
    behandlung: 'anonymisieren',
    fristJahre: 0,
    begruendung:
      'Der Betrieb braucht seine Plangeschichte weiter — etwa um Besetzungen früherer '
      + 'Jahre nachzuvollziehen, oder warum eine Gruppe an einem Tag aufgeteilt war. '
      + 'Ihr Name wird dabei entfernt, die Schicht und die Entscheidung bleiben.',
  },
  {
    id: 'punkte',
    bezeichnung: 'Punkte und Auszeichnungen',
    beschreibung: 'Punkte aus dem Workforce Score.',
    modelle: ['ScoreEvent'],
    behandlung: 'loeschen',
    fristJahre: 0,
    begruendung: 'Rein freiwillige Daten ohne Aufbewahrungspflicht.',
  },

  // ── Was sofort verschwindet ──────────────────────────────────────────────
  {
    id: 'nachrichten',
    bezeichnung: 'Nachrichten und Benachrichtigungen',
    beschreibung: 'Ihr Postfach und die Anmeldung Ihres Geräts für Push-Nachrichten.',
    // §139 `Geraet` ist die Kennung des Telefons, auf dem die App aus dem Store
    // läuft. Sie sagt, welches Gerät einer Person gehört — das ist ein
    // Personenbezug und gehört deshalb genauso in die Auskunft wie die
    // Anmeldung über den Browser.
    modelle: ['Notification', 'PushSubscription', 'Geraet'],
    behandlung: 'loeschen',
    fristJahre: 0,
    begruendung: 'Keine Aufbewahrungspflicht — wird sofort gelöscht.',
  },
  {
    id: 'chat',
    bezeichnung: 'Nachrichten an Kollegen',
    beschreibung:
      'Ihre Gespräche mit Kolleginnen und Kollegen und die Gruppen, in denen Sie waren.',
    modelle: ['ChatNachricht', 'ChatMitglied'],
    behandlung: 'loeschen',
    fristJahre: 0,
    begruendung:
      'Nachrichten unterliegen keiner Aufbewahrungspflicht. Ihre eigenen Nachrichten '
      + 'werden gelöscht; Gespräche, die nur zwischen Ihnen und einer anderen Person '
      + 'geführt wurden, verschwinden ganz — was dort stünde, wäre nur noch ein '
      + 'einseitiger Verlauf über Sie. In Gruppen bleiben die Beiträge der anderen.',
  },
  {
    id: 'wuensche',
    bezeichnung: 'Wünsche und Vorlieben',
    beschreibung:
      'Ihre Dienstwünsche, Schichtvorlieben und Ihr Planungsprofil.',
    // §231 `VacationPlanPreference` ist entfallen: Die Jahresplanung arbeitet
    // mit den Urlaubsanträgen, und die stehen unter „Anträge und Abwesenheiten".
    // §235 `EmployeeHumanContext` ist entfallen — die freiwilligen
    // persönlichen Angaben werden nicht mehr erhoben.
    modelle: [
      'EmployeeRequest', 'WishSubmission',
      'EmployeePlanningProfile', 'EmployeeProfile',
    ],
    behandlung: 'loeschen',
    fristJahre: 0,
    begruendung:
      'Freiwillige Angaben ohne Aufbewahrungspflicht. Sie werden sofort und '
      + 'vollständig gelöscht.',
  },
  {
    id: 'vertretung',
    bezeichnung: 'Vertretungsanfragen',
    beschreibung: 'Anfragen zum Einspringen, an denen Sie beteiligt waren.',
    modelle: ['SubstitutionCandidate'],
    behandlung: 'loeschen',
    fristJahre: 0,
    begruendung:
      'Wer für eine Vertretung angefragt wurde und ob er zugesagt hat, muss nicht '
      + 'aufbewahrt werden. Der Dienstplan selbst bleibt davon unberührt.',
  },
  {
    id: 'zugang',
    bezeichnung: 'Zugangsdaten',
    beschreibung: 'Ihr Benutzerkonto, Einladungen und Kalenderabonnements.',
    modelle: ['User', 'InvitationToken', 'EmployeeCalendarSync', 'PasswordResetToken', 'SmsTotpCode'],
    behandlung: 'loeschen',
    fristJahre: 0,
    begruendung:
      'Das Konto wird gelöscht, die Anmeldung ist damit nicht mehr möglich. '
      + 'Die Lohnunterlagen bleiben davon unberührt.',
  },
  {
    id: 'nachweise',
    bezeichnung: 'Qualifikationen und Pflichtnachweise',
    beschreibung:
      'Ihre Schulungen, Unterweisungen und Zeugnisse samt Gültigkeitsdauer — '
      + 'etwa Erste Hilfe, Infektionsschutz oder das Führungszeugnis. Dazu die '
      + 'Aufforderungen, etwas einzureichen, und was dazu geschrieben wurde.',
    // §149 Die Reihenfolge zaehlt: Das Gespraech haengt an der Kennung der
    // Aufforderung und muss vor ihr weg.
    modelle: ['AnforderungBeitrag', 'Anforderung', 'Frist'],
    behandlung: 'loeschen',
    fristJahre: 0,
    begruendung:
      'Die Unterlagen selbst liegen in Ihrer Personalakte und folgen deren '
      + 'Aufbewahrung. Die Einträge hier sind die Erinnerung daran, wann etwas '
      + 'aufgefrischt werden muss, und der Schriftwechsel darüber, was '
      + 'eingereicht werden sollte — beides wird gelöscht.',
  },
  {
    id: 'pfaendung',
    bezeichnung: 'Lohnpfändungen',
    beschreibung:
      'Ob und für welchen Gläubiger ein Teil Ihres Entgelts einbehalten wurde, '
      + 'und wie viel in welchem Monat.',
    modelle: ['PfaendungsAbzug', 'Pfaendung'],
    behandlung: 'sperren',
    fristJahre: 6,
    grundlage: '§41 Abs.1 EStG (Lohnkonto), §840 ZPO (Drittschuldnererklärung)',
    begruendung:
      'Der einbehaltene Betrag gehört zur Entgeltabrechnung und teilt deren '
      + 'Frist. Der Arbeitgeber muss dem Gläubiger außerdem auf Verlangen '
      + 'erklären, was er einbehalten hat (§840 ZPO) — ohne die Aufzeichnung '
      + 'könnte er das nicht. Der Kreis der Mitwissenden ist bewusst klein: '
      + 'Eine Pfändung sagt etwas über Ihre wirtschaftliche Lage, und das geht '
      + 'die Standortleitung nichts an.',
  },
  {
    id: 'kurzarbeit',
    bezeichnung: 'Kurzarbeit',
    beschreibung:
      'Für welche Monate Kurzarbeit abgerechnet wurde: Soll- und Iststunden, '
      + 'Soll- und Istentgelt und das ausgezahlte Kurzarbeitergeld.',
    modelle: ['KurzarbeitMonat'],
    behandlung: 'sperren',
    fristJahre: 6,
    grundlage: '§41 Abs.1 EStG (Lohnkonto), §§108, 320 SGB III, §28f SGB IV',
    begruendung:
      'Die Agentur für Arbeit prüft die Abrechnungslisten nach — teils Jahre '
      + 'später. Ohne diese Zeilen könnte der Betrieb nicht belegen, wofür er '
      + 'eine Erstattung bekommen hat, und müsste sie zurückzahlen. Das '
      + 'Kurzarbeitergeld steht außerdem in Ihrer Lohnsteuerbescheinigung, '
      + 'weil es dem Progressionsvorbehalt unterliegt. Beides bindet die '
      + 'Angaben an die Frist des Lohnkontos.',
  },
  {
    id: 'bav',
    bezeichnung: 'Betriebliche Altersvorsorge',
    beschreibung:
      'Ihre Entgeltumwandlung: welcher Anbieter, welcher Durchführungsweg, '
      + 'welcher Monatsbetrag und welcher Zuschuss vereinbart ist.',
    modelle: ['BavVertrag'],
    behandlung: 'sperren',
    fristJahre: 6,
    grundlage: '§41 Abs.1 EStG (Lohnkonto), §4 LStDV, §28f SGB IV',
    begruendung:
      'Der umgewandelte Betrag hat Ihr Steuer- und Beitragsbrutto verändert '
      + 'und steht deshalb auf jeder Abrechnung. Ohne den Vertrag dahinter '
      + 'ließe sich bei einer Lohnsteuer-Außenprüfung oder einer '
      + 'Betriebsprüfung der Rentenversicherung nicht mehr erklären, warum. '
      + 'Er teilt darum die Frist der Entgeltabrechnung. Die Anwartschaft '
      + 'selbst liegt bei der Versorgungseinrichtung, nicht hier — was hier '
      + 'nach der Frist entfernt wird, ist nur die Abrechnungsgrundlage.',
  },
  {
    id: 'belehrungsnachweis',
    bezeichnung: 'Bestätigte Belehrungen',
    beschreibung:
      'Welche Unterweisung Sie wann zur Kenntnis genommen haben — mit dem '
      + 'Wortlaut, den Sie damals bestätigt haben. Keine Inhalte über Sie, '
      + 'nur die Tatsache und der Zeitpunkt.',
    modelle: ['BelehrungBestaetigung'],
    behandlung: 'sperren',
    fristJahre: 3,
    grundlage: 'Art. 17 Abs. 3 lit. e DSGVO, §195 BGB (Regelverjährung)',
    begruendung:
      'Diese Bestätigung ist der Nachweis des Betriebs, dass er seiner '
      + 'Unterweisungspflicht nachgekommen ist (§12 ArbSchG, §43 IfSG, DGUV '
      + 'Vorschrift 1). Würde sie mit dem Ausscheiden gelöscht, stünde er ohne '
      + 'Beleg da, wenn später behauptet wird, es sei nie unterwiesen worden. '
      + 'Art. 17 Abs. 3 lit. e DSGVO nimmt die Löschung genau dafür zurück. '
      + 'Sie wird deshalb nicht gelöscht, sondern drei Jahre gesperrt — so '
      + 'lange, wie Ansprüche regelmäßig verjähren — und danach entfernt.',
  },
  {
    id: 'bem',
    bezeichnung: 'Betriebliches Eingliederungsmanagement',
    beschreibung:
      'Wurde Ihnen ein Eingliederungsmanagement angeboten, ob Sie zugestimmt '
      + 'haben und was dabei vereinbart wurde. Keine Diagnosen — nur das '
      + 'Verfahren selbst.',
    modelle: ['BemVorgang'],
    behandlung: 'loeschen',
    fristJahre: 0,
    grundlage: 'Art.9 DSGVO (Gesundheitsdaten), §167 Abs.2 SGB IX',
    begruendung:
      'Gesundheitsbezogene Angaben werden nicht länger aufbewahrt als nötig. '
      + 'Nach dem Ausscheiden werden sie gelöscht.',
  },
  {
    id: 'bewerbungen',
    bezeichnung: 'Bewerbungen',
    beschreibung:
      'Wie Sie zu uns gekommen sind: Ihre Unterlagen aus dem '
      + 'Einstellungsverfahren und was dabei festgehalten wurde — wann etwas '
      + 'eingegangen ist, wann eingeladen wurde, wie entschieden wurde.',
    // Die Reihenfolge zaehlt: Der Verlauf haengt an der Kennung der Bewerbung
    // und muss vor ihr weg, sonst findet ihn niemand mehr.
    modelle: ['BewerbungEreignis', 'Bewerbung'],
    behandlung: 'loeschen',
    fristJahre: 0,
    grundlage: '§15 Abs.4 AGG, §61b ArbGG, Art.6 Abs.1 lit.b DSGVO',
    begruendung:
      'Bewerbungsdaten werden nur für die Entscheidung über die Bewerbung '
      + 'verarbeitet. Ist das Verfahren beendet, werden sie nach sechs Monaten '
      + 'gelöscht — so lange, wie Ansprüche nach dem Allgemeinen '
      + 'Gleichbehandlungsgesetz geltend gemacht werden können. Wer in die '
      + 'Aufnahme in den Bewerberpool eingewilligt hat, bleibt so lange '
      + 'gespeichert, wie die Einwilligung gilt. Wurde jemand eingestellt, '
      + 'gehören die Unterlagen zur Personalakte und folgen deren Aufbewahrung.',
  },
  /*
   * §300 Das Zugriffsprotokoll der Kita-Edition, von der Seite der
   * Beschäftigten her.
   *
   * Dieselbe Tabelle steht auch im Löschkonzept der Kinder
   * (`kita/loeschkonzept.ts`) — dort als „wer hat die Daten meines Kindes
   * geöffnet". Hier steht sie, weil sie zugleich aufzeichnet, was eine
   * Fachkraft wann getan hat: Das ist Beschäftigtendatenverarbeitung, und wo
   * es einen Betriebsrat gibt, mitbestimmungspflichtig (§87 Abs. 1 Nr. 6
   * BetrVG). Eine Auskunft an die Fachkraft, in der dieses Protokoll fehlt,
   * wäre unvollständig.
   *
   * ANONYMISIEREN, nicht löschen: Dass die Liste geöffnet wurde, bleibt für
   * das Kind eine Tatsache. Wer es war, verschwindet.
   */
  {
    id: 'kita_zugriffe',
    bezeichnung: 'Zugriffe auf Kinderdaten',
    beschreibung:
      'Wann Sie in der Kita-Edition die Liste einer Gruppe, die Übersicht, die Akte '
      + 'oder die Kontakte eines Kindes geöffnet haben — und ob über den Notausgang.',
    modelle: ['KitaZugriff'],
    behandlung: 'anonymisieren',
    fristJahre: 0,
    edition: 'kita',
    begruendung:
      'Das Protokoll weist nach, dass die Daten der Kinder nur im Dienst geöffnet '
      + 'wurden. Es wird ohnehin nach kurzer Frist gelöscht (Voreinstellung 90 Tage). '
      + 'Bis dahin bleibt der Zugriff als Tatsache stehen, aber ohne Verbindung zu Ihnen.',
  },
  /*
   * §382 Die PIN für das Gruppengerät.
   *
   * Sie steht HIER und nicht im Katalog der Kinder: Es ist ein Zugangsmerkmal
   * der Beschäftigten, wie ihr Passwort — und wie beim Passwort liegt nie der
   * Wert selbst in der Datenbank.
   *
   * WARUM EINE EIGENE DATENART UND NICHT EINE ZEILE BEI „Zugangsdaten"
   * So stand es im ersten Anlauf: `KitaPin` als weiteres Modell bei `zugang`,
   * mit einem Halbsatz in der Beschreibung. Damit stand „in der
   * Kita-Edition …" im Verzeichnis JEDES Kunden — auch eines Pflegeheims, das
   * keine hat (`dsgvo-verzeichnis.test.ts` wurde rot). Eine Verarbeitung, die
   * es bei einem Kunden nicht gibt, gehört nicht in sein Verzeichnis; dafür
   * ist das Kennzeichen `edition` da.
   */
  {
    id: 'kita_pin',
    bezeichnung: 'PIN für das Gruppengerät',
    beschreibung:
      'Ob und seit wann Sie eine PIN festgelegt haben, mit der Sie sich am Tablet im '
      + 'Gruppenraum ausweisen. Die PIN selbst ist nicht gespeichert — nur ein Siegel, '
      + 'mit dem sich eine Eingabe prüfen lässt.',
    modelle: ['KitaPin'],
    behandlung: 'loeschen',
    fristJahre: 0,
    edition: 'kita',
    begruendung:
      'Die PIN hat einen einzigen Zweck: Sie am Gruppengerät auszuweisen, damit jede '
      + 'Bestätigung Ihren Namen trägt. Mit dem Ende der Beschäftigung entfällt er.',
  },
  {
    id: 'protokolle',
    bezeichnung: 'Zugriffsprotokolle',
    beschreibung: 'Aufzeichnungen darüber, wer wann auf welche Daten zugegriffen hat.',
    // §139 Der Löschantrag gehört hierher und nicht zu den Kontodaten: Er ist
    // der Nachweis, dass jemand von seinem Recht Gebrauch gemacht hat und was
    // daraufhin geschah. Löschte man ihn mit, bliebe von einer abgelehnten
    // Löschung keine Spur — weder für die Person noch für die Aufsicht.
    modelle: ['AuditLog', 'SupportAccessLog', 'Loeschvorgang', 'Loeschantrag'],
    behandlung: 'sperren',
    fristJahre: 3,
    grundlage: 'Art.5 Abs.2 DSGVO (Rechenschaftspflicht)',
    begruendung:
      'Die Protokolle weisen nach, dass mit Ihren Daten korrekt umgegangen wurde — '
      + 'einschließlich des Nachweises, was bei einer Löschung entfernt wurde und was '
      + 'bleiben musste. Sie zu löschen würde genau diesen Nachweis zerstören.',
  },
]

/** Eine Datenart nachschlagen. */
export function datenart(id: string): Datenart | undefined {
  return DATENARTEN.find(d => d.id === id)
}

/** Alle Modelle, die irgendwo im Katalog vorkommen — für die Vollständigkeitsprüfung. */
export function erfassteModelle(): string[] {
  return Array.from(new Set(DATENARTEN.flatMap(d => d.modelle))).sort()
}

/**
 * §300 Die Datenarten, die es bei einem Kunden überhaupt geben kann.
 * Nur für Auskunft und Verzeichnis — nie für das Löschen.
 */
export function datenartenFuer(editionen: { kita: boolean }): Datenart[] {
  return DATENARTEN.filter(d => !d.edition || (d.edition === 'kita' && editionen.kita))
}

/**
 * Wann läuft die Aufbewahrung ab?
 *
 * Gerechnet ab dem Ende des Kalenderjahres, in dem die Beschäftigung endete —
 * so zählen die steuerlichen Fristen. Wer am 3. Februar ausscheidet, dessen
 * Sechsjahresfrist beginnt am 31. Dezember desselben Jahres.
 */
export function aufbewahrungBis(austritt: Date, fristJahre: number): string | null {
  if (fristJahre <= 0) return null
  const jahresende = new Date(Date.UTC(austritt.getUTCFullYear(), 11, 31))
  jahresende.setUTCFullYear(jahresende.getUTCFullYear() + fristJahre)
  return jahresende.toISOString().slice(0, 10)
}

export const BEHANDLUNG_TEXT: Record<Behandlung, string> = {
  loeschen: 'wird gelöscht',
  anonymisieren: 'wird anonymisiert',
  sperren: 'bleibt gesperrt aufbewahrt',
}
