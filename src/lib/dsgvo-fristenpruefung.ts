import { DATENARTEN } from './dsgvo-katalog'
import { KINDER_DATENARTEN } from './kita/loeschkonzept'

/**
 * §154 Die Prüfung der Löschfristen — Stück für Stück gegen die Vorschrift.
 *
 * WARUM DAS EIN EIGENES MODUL IST
 * Im Katalog (§128) steht, WAS gilt. Hier steht, WARUM — und vor allem, wie
 * belastbar es ist. Die beiden Dinge gehören getrennt: Der Katalog wird bei
 * jedem neuen Feature angefasst, diese Prüfung bei jeder Gesetzesänderung.
 *
 * DIE DREI STUFEN
 * Eine Frist ist selten einfach „richtig". Es gibt drei Sorten:
 *
 *   sicher      Die Vorschrift nennt die Zahl ausdrücklich. §41 Abs. 1 Satz 9
 *               EStG sagt „sechs Kalenderjahre" — da ist nichts auszulegen.
 *
 *   auslegung   Die Frist folgt aus einer Wertung, die vertretbar, aber nicht
 *               zwingend ist. Drei Jahre für Protokolle etwa folgen der
 *               Regelverjährung, nicht einer Aufbewahrungsvorschrift.
 *
 *   klaeren     Hier gehört die Antwort eines Steuerberaters oder
 *               Datenschutzbeauftragten her, bevor ein echter Kunde damit
 *               arbeitet. Diese Punkte stehen ausdrücklich als Frage da,
 *               nicht als Feststellung.
 *
 * WARUM „ZU LANG" AUCH EIN FEHLER IST
 * Der Reflex ist, im Zweifel länger aufzubewahren — dem Finanzamt kann man
 * dann nichts vorwerfen. Art. 5 Abs. 1 lit. e DSGVO sieht das anders: Daten
 * dürfen nur so lange gespeichert werden, wie es der Zweck erfordert. Eine zu
 * lange Frist ist deshalb genauso ein Verstoß wie eine zu kurze — nur einer,
 * den niemand bemerkt.
 */

export type Sicherheit = 'sicher' | 'auslegung' | 'klaeren'

export const SICHERHEIT_TEXT: Record<Sicherheit, string> = {
  sicher: 'Die Vorschrift nennt die Zahl ausdrücklich',
  auslegung: 'Aus einer Wertung hergeleitet — vertretbar, nicht zwingend',
  klaeren: 'Muss vor dem ersten echten Kunden fachlich geklärt werden',
}

export interface Fristpruefung {
  /** Die Kennung der Datenart aus dem Katalog */
  id: string
  /** Wie die Frist zustande kommt — in Sätzen */
  herleitung: string
  sicherheit: Sicherheit
  /** Nur bei `klaeren`: die Frage, so wie man sie stellen würde */
  frage?: string
  /** Wenn die Prüfung einen Mangel gefunden hat */
  befund?: string
}

export const PRUEFUNGEN: Fristpruefung[] = [
  {
    id: 'lohnkonto',
    sicherheit: 'klaeren',
    herleitung:
      '§41 Abs. 1 Satz 9 EStG: Das Lohnkonto ist bis zum Ablauf des sechsten '
      + 'Kalenderjahres aufzubewahren, das auf die zuletzt eingetragene '
      + 'Lohnzahlung folgt. Die sechs Jahre stehen dort wörtlich, und die '
      + 'Rechnung ab Jahresende bildet das Programm richtig ab.',
    frage:
      '§28f Abs. 1 SGB IV knüpft NICHT an sechs Jahre an, sondern an die '
      + 'letzte Betriebsprüfung: Entgeltunterlagen sind bis zum Ablauf des '
      + 'auf die letzte Prüfung nach §28p folgenden Kalenderjahres '
      + 'aufzubewahren. Prüfungen finden etwa alle vier Jahre statt, also '
      + 'liegt man mit sechs Jahren meist richtig — aber eben nur meist. '
      + 'Frage an den Steuerberater: Genügen die sechs Jahre, oder muss die '
      + 'Frist an das Datum der letzten Betriebsprüfung gekoppelt werden?',
  },
  {
    id: 'lohnstammdaten',
    sicherheit: 'sicher',
    herleitung:
      'Steuerklasse, Steuer-ID, Krankenkasse und Stundensatz sind Teil des '
      + 'Lohnkontos (§4 LStDV) und teilen dessen Frist aus §41 Abs. 1 EStG. '
      + 'Bankverbindung und Anschrift stehen NICHT in §4 LStDV; sie werden '
      + 'deshalb sofort entfernt — ihr Zweck (Überweisung, Postversand) '
      + 'entfällt mit dem Austritt.',
  },
  {
    id: 'zeiterfassung',
    sicherheit: 'klaeren',
    herleitung:
      '§16 Abs. 2 ArbZG und §17 Abs. 1 MiLoG verlangen beide „mindestens zwei '
      + 'Jahre". Das Wort „mindestens" ist hier der Haken: Es ist eine '
      + 'Untergrenze, keine Obergrenze.',
    befund:
      'Die zwei Jahre könnten ZU KURZ sein. Die Arbeitszeitaufzeichnungen sind '
      + 'die Grundlage der Lohnabrechnung, und die wird sechs Jahre '
      + 'aufbewahrt. Nach §147 Abs. 1 Nr. 5 AO sind „sonstige Unterlagen, '
      + 'soweit sie für die Besteuerung von Bedeutung sind" sechs Jahre '
      + 'aufzubewahren — darunter fallen Stundenzettel, aus denen sich das '
      + 'abgerechnete Entgelt ergibt. Kommt die Betriebsprüfung im vierten '
      + 'Jahr, liegt die Abrechnung vor, aber ihr Nachweis ist gelöscht.',
    frage:
      'An den Steuerberater: Sind die Arbeitszeitaufzeichnungen hier '
      + 'Unterlagen im Sinne des §147 Abs. 1 Nr. 5 AO und deshalb sechs Jahre '
      + 'aufzubewahren? Wenn ja, ist die Frist im Katalog von zwei auf sechs '
      + 'Jahre zu heben.',
  },
  {
    id: 'abwesenheiten',
    sicherheit: 'auslegung',
    herleitung:
      'Fehlzeiten wirken auf das abgerechnete Entgelt — bezahlter Urlaub, '
      + 'Entgeltfortzahlung, unbezahlte Unterbrechung (Großbuchstabe U nach '
      + '§41 Abs. 1 Satz 6 EStG). Als Bestandteil der Lohnabrechnung teilen '
      + 'sie deren sechs Jahre.',
    befund:
      'Krankheitszeiten sind Gesundheitsdaten nach Art. 9 DSGVO. Gespeichert '
      + 'wird bewusst nur der Zeitraum, nie eine Diagnose — damit ist die '
      + 'Verarbeitung auf das beschränkt, was §41 EStG verlangt. Die '
      + 'Bescheinigung selbst liegt getrennt in der Personalakte und folgt '
      + 'deren Regeln.',
  },
  {
    id: 'unterlagen',
    sicherheit: 'klaeren',
    herleitung:
      'Die Personalakte wird derzeit als EIN Block mit der längsten denkbaren '
      + 'Frist behandelt: zehn Jahre nach §147 Abs. 3 AO und §257 Abs. 4 HGB '
      + 'für Buchungsbelege.',
    befund:
      'Zwei Mängel. ERSTENS ist die Akte kein einheitlicher Block: Eine '
      + 'Lohnabrechnung ist ein Buchungsbeleg, ein Arbeitszeugnis nicht und '
      + 'ein Arbeitsvertrag auch nicht. Für alles über einen Kamm die längste '
      + 'Frist zu nehmen, ist gegenüber dem Finanzamt sicher und verstößt '
      + 'gegen Art. 5 Abs. 1 lit. e DSGVO — Daten dürfen nur so lange bleiben, '
      + 'wie der Zweck es verlangt. ZWEITENS: Die Frist für Buchungsbelege '
      + 'wurde durch das Vierte Bürokratieentlastungsgesetz von zehn auf ACHT '
      + 'Jahre verkürzt (§147 Abs. 3 AO, §257 Abs. 4 HGB, in Kraft seit dem '
      + '1. Januar 2025). Zehn Jahre sind damit zwei Jahre zu lang.',
    frage:
      'An den Steuerberater und den Datenschutzbeauftragten: Bestätigt sich '
      + 'die Verkürzung auf acht Jahre für Buchungsbelege? Und welche Fristen '
      + 'gelten je Unterlagenart — Arbeitsvertrag, Zeugnis, Bescheinigung, '
      + 'Arbeitsunfähigkeitsbescheinigung, Lohnabrechnung? Die Kategorien sind '
      + 'im Programm bereits vorhanden, die Unterscheidung lässt sich sofort '
      + 'umsetzen, sobald die Zahlen feststehen.',
  },
  {
    id: 'dienstplan',
    sicherheit: 'auslegung',
    herleitung:
      'Für Dienstpläne gibt es keine Aufbewahrungsvorschrift. Der Betrieb hat '
      + 'aber ein nachvollziehbares Interesse an seiner Plangeschichte — etwa '
      + 'um Besetzungen früherer Jahre zu belegen. Die Anonymisierung löst '
      + 'beides: Der Plan bleibt, der Personenbezug geht. Die Zufallskennung '
      + 'wird nirgends gespeichert, die Verbindung ist damit zerstört und '
      + 'nicht wiederherstellbar — das unterscheidet Anonymisierung von '
      + 'Pseudonymisierung und nimmt die Daten aus dem Anwendungsbereich der '
      + 'DSGVO heraus (Erwägungsgrund 26).',
  },
  {
    id: 'punkte',
    sicherheit: 'sicher',
    herleitung:
      'Freiwillige Daten ohne Aufbewahrungspflicht. Mit dem Ausscheiden '
      + 'entfällt der Zweck vollständig, also Löschung nach Art. 17 Abs. 1 '
      + 'lit. a DSGVO.',
  },
  {
    id: 'nachrichten',
    sicherheit: 'sicher',
    herleitung:
      'Benachrichtigungen und Geräteanmeldungen dienen allein der Zustellung. '
      + 'Ohne Beschäftigungsverhältnis gibt es nichts zuzustellen — der Zweck '
      + 'entfällt, und damit greift Art. 17 Abs. 1 lit. a DSGVO. Keine '
      + 'Vorschrift verlangt die Aufbewahrung.',
  },
  {
    id: 'chat',
    sicherheit: 'auslegung',
    herleitung:
      'Dienstliche Nachrichten zwischen Beschäftigten sind keine Handelsbriefe '
      + 'im Sinne des §257 Abs. 1 Nr. 2 HGB — sie betreffen die '
      + 'Arbeitsorganisation, nicht ein Handelsgeschäft. Damit keine '
      + 'Aufbewahrungspflicht.',
    befund:
      'Dass ein Gespräch zu zweit GANZ verschwindet, ist bewusst so: Was dort '
      + 'stünde, wäre nur noch ein einseitiger Verlauf über die ausgeschiedene '
      + 'Person. In Gruppen bleiben die Beiträge der anderen — deren Daten '
      + 'gehören ihnen.',
  },
  {
    id: 'wuensche',
    sicherheit: 'sicher',
    herleitung:
      'Dienstwünsche und Vorlieben beruhen auf Einwilligung (Art. 6 Abs. 1 '
      + 'lit. a). Mit dem Austritt entfällt der Zweck; eine Aufbewahrung wäre '
      + 'durch nichts gedeckt.',
  },
  {
    id: 'vertretung',
    sicherheit: 'sicher',
    herleitung:
      'Wer für eine Vertretung angefragt wurde und ob er zugesagt hat, ist '
      + 'Organisation des Tagesgeschäfts. Keine Vorschrift verlangt die '
      + 'Aufbewahrung, also greift Art. 17 Abs. 1 lit. a DSGVO mit dem '
      + 'Wegfall des Zwecks. Der Dienstplan selbst bleibt davon unberührt.',
  },
  {
    id: 'zugang',
    sicherheit: 'sicher',
    herleitung:
      'Das Benutzerkonto dient der Anmeldung. Ohne Beschäftigungsverhältnis '
      + 'gibt es nichts anzumelden; der Zweck entfällt, und Art. 17 Abs. 1 '
      + 'lit. a DSGVO verlangt die Löschung. Die Lohnunterlagen hängen nicht '
      + 'am Konto, sondern am Mitarbeiterdatensatz — die Löschung des Kontos '
      + 'nimmt ihnen also nichts.',
  },
  {
    id: 'nachweise',
    sicherheit: 'klaeren',
    herleitung:
      'Die Frist selbst ist nur eine Erinnerung („bis wann gilt die '
      + 'Belehrung"). Der Nachweis liegt als Dokument in der Personalakte und '
      + 'folgt deren Regeln. Für den Eintrag hier gibt es keine eigene '
      + 'Aufbewahrungsvorschrift, also greift Art. 17 Abs. 1 lit. a DSGVO — '
      + 'insofern ist die sofortige Löschung richtig.',
    befund:
      'Für die BESTÄTIGUNG einer Belehrung gilt das NICHT. Sie ist der '
      + 'Nachweis des Arbeitgebers, dass unterwiesen wurde — genau das, wofür '
      + 'das Modul gebaut wurde. Wird sie mit dem Austritt gelöscht, steht der '
      + 'Betrieb ohne Beleg da, wenn ein ehemaliger Beschäftigter später '
      + 'behauptet, nie unterwiesen worden zu sein. Art. 17 Abs. 3 lit. e '
      + 'DSGVO nimmt die Löschung ausdrücklich zurück, soweit sie zur '
      + 'Geltendmachung oder Verteidigung von Rechtsansprüchen erforderlich '
      + 'ist. Die Bestätigungen sind deshalb in eine eigene Datenart mit drei '
      + 'Jahren Sperre überführt worden (§195 BGB, Regelverjährung).',
    frage:
      'An den Datenschutzbeauftragten: Genügen drei Jahre? Bei Personenschäden '
      + 'aus einer unterbliebenen Unterweisung reicht §199 Abs. 2 BGB bis zu '
      + 'dreißig Jahre — für den Arbeitsschutz könnte eine längere Frist '
      + 'angemessen sein.',
  },
  {
    id: 'pfaendung',
    sicherheit: 'auslegung',
    herleitung:
      'Der einbehaltene Betrag steht auf der Entgeltabrechnung und gehört '
      + 'damit zum Lohnkonto (§41 Abs. 1 EStG, sechs Jahre). Hinzu kommt §840 '
      + 'ZPO: Der Arbeitgeber muss dem Gläubiger auf Verlangen erklären, ob '
      + 'und wie viel er einbehalten hat — ohne Aufzeichnung ginge das nicht.',
    befund:
      'Eine Pfändung sagt etwas über die wirtschaftliche Lage einer Person. '
      + 'Sie ist deshalb auf die Unternehmensebene beschränkt und für die '
      + 'Standortleitung nicht sichtbar — anders als der Rest der '
      + 'Entgeltabrechnung, den sie sehen darf.',
  },
  {
    id: 'kurzarbeit',
    sicherheit: 'sicher',
    herleitung:
      'Sechs Jahre wie das Lohnkonto (§41 Abs. 1 EStG). Die Agentur für '
      + 'Arbeit prüft die Abrechnungslisten nach (§§108, 320 SGB III), und '
      + 'das Kurzarbeitergeld steht wegen des Progressionsvorbehalts in der '
      + 'Lohnsteuerbescheinigung.',
    befund:
      'Die Anzeige über Arbeitsausfall selbst hängt am Betrieb und nicht an '
      + 'einer Person. Sie enthält keine Personendaten und bleibt beim '
      + 'Ausscheiden eines Beschäftigten unberührt.',
  },
  {
    id: 'bav',
    sicherheit: 'sicher',
    herleitung:
      'Die Entgeltumwandlung verändert Steuer- und Beitragsbrutto und gehört '
      + 'deshalb zu den Unterlagen, aus denen sich die Abrechnung erklärt '
      + '(§41 Abs. 1 EStG, §4 LStDV, §28f SGB IV). Sie teilt die Frist des '
      + 'Lohnkontos: sechs Jahre.',
    befund:
      'Der Vertrag mit der Versorgungseinrichtung selbst liegt nicht hier. '
      + 'Gelöscht wird nur die Abrechnungsgrundlage — die Anwartschaft der '
      + 'Person bleibt davon unberührt, und das steht so auch in der Auskunft.',
  },
  {
    id: 'belehrungsnachweis',
    sicherheit: 'auslegung',
    herleitung:
      'Drei Jahre nach §195 BGB (Regelverjährung), gestützt auf Art. 17 '
      + 'Abs. 3 lit. e DSGVO: Die Löschung entfällt, soweit die Daten zur '
      + 'Verteidigung von Rechtsansprüchen erforderlich sind. Gespeichert '
      + 'bleibt nur, WAS wann bestätigt wurde — keine Inhalte über die Person.',
  },
  {
    id: 'bem',
    sicherheit: 'auslegung',
    herleitung:
      'Gesundheitsbezogene Angaben nach Art. 9 DSGVO werden nicht länger '
      + 'aufbewahrt als nötig. Mit dem Ausscheiden endet der Zweck des '
      + 'Verfahrens — es soll die Beschäftigung erhalten, und die gibt es '
      + 'nicht mehr. Gespeichert wird ohnehin nur das Verfahren, nie eine '
      + 'Diagnose.',
    befund:
      'Eine Ausnahme bleibt zu bedenken: Stützt der Betrieb eine '
      + 'krankheitsbedingte Kündigung darauf, dass ein Eingliederungsmanagement '
      + 'angeboten wurde, braucht er diesen Beleg im Kündigungsschutzprozess. '
      + 'Art. 17 Abs. 3 lit. e DSGVO deckt das. Das Programm löscht derzeit '
      + 'beim Ausscheiden — bei laufendem Verfahren ist das zu früh.',
  },
  {
    id: 'bewerbungen',
    sicherheit: 'auslegung',
    herleitung:
      'Sechs Monate ab Ende des Verfahrens. Hergeleitet aus §15 Abs. 4 AGG '
      + '(zwei Monate zur Geltendmachung) und §61b Abs. 1 ArbGG (drei Monate '
      + 'Klagefrist danach), zuzüglich der Zeit bis zur Zustellung. Sechs '
      + 'Monate sind der Wert, der in den Orientierungshilfen der '
      + 'Aufsichtsbehörden steht.',
  },
  {
    id: 'kita_zugriffe',
    sicherheit: 'auslegung',
    herleitung:
      'Für das Zugriffsprotokoll auf Kinderdaten gibt es keine gesetzliche '
      + 'Frist. Art. 32 Abs. 1 DSGVO verlangt, die Vertraulichkeit sichern und '
      + 'überprüfen zu können; Art. 5 Abs. 1 lit. e DSGVO begrenzt die '
      + 'Speicherung auf das Erforderliche. Die Voreinstellung von 90 Tagen ist '
      + 'eine Wertung: lang genug, um einer Beschwerde nachzugehen, kurz genug, '
      + 'dass daraus kein Verhaltensprofil wird. Der Träger kann sie ändern.',
    befund:
      'Das Protokoll ist eine technische Einrichtung, die zur Überwachung des '
      + 'Verhaltens geeignet ist (§87 Abs. 1 Nr. 6 BetrVG). Wo es einen '
      + 'Betriebsrat gibt, gehört es vor dem ersten Einsatz mit ihm vereinbart.',
  },
  {
    id: 'kita_pin',
    sicherheit: 'sicher',
    herleitung:
      'Die PIN weist eine Fachkraft am Gruppengerät aus. Ohne '
      + 'Beschäftigungsverhältnis gibt es niemanden auszuweisen; der Zweck '
      + 'entfällt, und Art. 17 Abs. 1 lit. a DSGVO verlangt die Löschung. '
      + 'Gespeichert ist ohnehin nur ein Siegel — die PIN selbst lässt sich '
      + 'daraus nicht lesen.',
  },
  {
    id: 'protokolle',
    sicherheit: 'auslegung',
    herleitung:
      'Für Zugriffsprotokolle gibt es keine feste Frist. Art. 5 Abs. 2 DSGVO '
      + 'verlangt, die Einhaltung nachweisen zu können; drei Jahre folgen der '
      + 'Regelverjährung des §195 BGB und damit dem Zeitraum, in dem Ansprüche '
      + 'noch erhoben werden können.',
    befund:
      'Der Löschantrag steht bewusst mit in dieser Datenart und nicht bei den '
      + 'Kontodaten: Er ist der Nachweis, dass jemand von seinem Recht '
      + 'Gebrauch gemacht hat. Würde er mitgelöscht, bliebe von einer '
      + 'abgelehnten Löschung keine Spur — weder für die Person noch für die '
      + 'Aufsicht.',
  },
]

export function pruefungZu(id: string): Fristpruefung | undefined {
  return PRUEFUNGEN.find(p => p.id === id)
}

/** Die Punkte, die vor dem ersten echten Kunden beantwortet sein müssen. */
export function offeneFragen(): Fristpruefung[] {
  return PRUEFUNGEN.filter(p => p.sicherheit === 'klaeren')
}

/** Alles, wo die Prüfung einen Mangel gefunden hat. */
export function befunde(): Fristpruefung[] {
  return PRUEFUNGEN.filter(p => !!p.befund)
}

/** Datenarten, für die noch keine Prüfung vorliegt. */
export function ungeprueft(): string[] {
  return DATENARTEN
    .filter(d => !PRUEFUNGEN.some(p => p.id === d.id))
    .map(d => d.id)
}

// ── §300 Die Fristen der Kinderdaten ───────────────────────────────────────

/**
 * Dieselbe Prüfung für das Löschkonzept der Kinder (`kita/loeschkonzept.ts`).
 *
 * Eigene Liste, eigene Kennungen (`kind_…`, wie im Verzeichnis): Die Fragen
 * gehen an jemand anderen. Über Lohnfristen entscheidet der Steuerberater —
 * über die Aufbewahrung von Anwesenheiten der TRÄGER, zusammen mit seiner
 * Aufsicht und seinem Zuwendungsgeber.
 *
 * ZWEI PUNKTE STEHEN AUSDRÜCKLICH ALS FRAGE DA
 * Sie sind nicht beantwortet, und ein Programm, das so täte, als wären sie
 * es, würde dem Träger eine Sicherheit verkaufen, die es nicht gibt.
 */
export const KINDER_PRUEFUNGEN: Fristpruefung[] = [
  {
    id: 'kind_anwesenheit',
    sicherheit: 'klaeren',
    herleitung:
      '§47 Abs. 2 SGB VIII verlangt eine „mindestens fünfjährige Aufbewahrung" '
      + 'der einrichtungsbezogenen Aufzeichnungen und nennt ausdrücklich die '
      + 'Unterlagen „zur Belegung der Einrichtung". Die fünf Jahre stehen dort '
      + 'wörtlich. Gerechnet wird je Aufzeichnung ab dem Ende des Kalenderjahres, '
      + 'aus dem sie stammt; danach bleibt nur die Zahl je Gruppe und Tag '
      + '(Art. 5 Abs. 1 lit. e DSGVO: begrenzt ist die Identifizierung).',
    frage:
      'Zwei Dinge sagt §47 nicht. Erstens, ob zur „Belegung" die tagesgenaue '
      + 'Anwesenheit jedes einzelnen Kindes gehört oder nur die Zahl der '
      + 'belegten Plätze. Zweitens, ob Landesrecht oder der Zuwendungsbescheid '
      + 'eine längere Frist verlangen. Frage an den Träger und dessen '
      + 'Datenschutzbeauftragten: Welche Anwesenheitsnachweise verlangt die '
      + 'Finanzierungsvereinbarung, und wie lange? Die Frist lässt sich im '
      + 'Programm nach oben stellen, nie unter fünf Jahre.',
  },
  {
    id: 'kind_abmeldungen',
    sicherheit: 'auslegung',
    herleitung:
      'Für Abmeldungen gibt es keine eigene Aufbewahrungsvorschrift. Sie '
      + 'gehören zum Bild der Belegung und folgen deshalb der Frist der '
      + 'Anwesenheiten (§47 Abs. 2 SGB VIII). Der GRUND folgt ihr nicht: Er ist '
      + 'freiwillig, oft ein Gesundheitsdatum (Art. 9 DSGVO), und mit dem Ende '
      + 'der Betreuung entfällt jeder Zweck (Art. 5 Abs. 1 lit. e DSGVO).',
  },
  {
    id: 'kind_kontakte',
    sicherheit: 'klaeren',
    herleitung:
      'Keine Aufbewahrungsvorschrift. Mit dem Ende der Betreuung entfällt der '
      + 'Zweck, und die Daten sind zu löschen (Art. 17 Abs. 1 lit. a DSGVO). Die '
      + '30 Tage Nachlauf sind eine Wertung — sie fangen ein versehentlich '
      + 'eingetragenes Enddatum auf, bevor Namen und Nummern verloren sind.',
    frage:
      'Mit dem Kontakt geht auch der Verweis „abgeholt von" in den '
      + 'aufbewahrten Anwesenheiten. Danach lässt sich nicht mehr nachweisen, '
      + 'WEM ein Kind übergeben wurde. Frage an den Träger und dessen '
      + 'Datenschutzbeauftragten: Soll das für die Dauer möglicher Ansprüche '
      + 'aus der Aufsichtspflicht nachweisbar bleiben (Regelverjährung drei '
      + 'Jahre, §195 BGB) — oder genügt der Monat?',
  },
  {
    id: 'kind_stammdaten',
    sicherheit: 'auslegung',
    herleitung:
      'Keine eigene Vorschrift. Solange namentliche Anwesenheiten nach §47 '
      + 'Abs. 2 SGB VIII aufzubewahren sind, muss es den Namen dazu geben; mit '
      + 'der letzten entfällt der Zweck (Art. 5 Abs. 1 lit. e DSGVO). Die '
      + 'Hinweise für die Gruppe gehen schon mit dem Ende der Betreuung — in '
      + 'ihnen steht erfahrungsgemäß Gesundheitliches.',
  },
  {
    /*
     * §328 Die freien Felder. Keine Vorschrift sagt, wie lange eine
     * Schwimmerlaubnis bleibt; die Frist folgt dem Zweck. „Klären", weil der
     * Träger selbst festlegt, was er in diesen Feldern führt — und damit
     * auch, ob es etwas gibt, das er länger braucht.
     */
    id: 'kind_aktenfelder',
    sicherheit: 'klaeren',
    herleitung:
      'Keine eigene Vorschrift. Die weiteren Angaben dienen der Betreuung des '
      + 'Kindes; mit deren Ende entfällt der Zweck (Art. 5 Abs. 1 lit. e DSGVO). '
      + 'Sie gehen deshalb mit dem Ende der Betreuung — wie die Hinweise für die '
      + 'Gruppe, und aus demselben Grund: In ihnen kann Gesundheitliches '
      + 'stehen. Beruht eine Angabe auf der Einwilligung, endet ihre Grundlage '
      + 'ohnehin mit dem Widerruf (Art. 7 Abs. 3 DSGVO); dann leert die Leitung '
      + 'den Eintrag in der Akte.',
    frage:
      'Welche Angaben in den freien Feldern stehen, bestimmt der Träger — das '
      + 'Programm kennt sie nicht. Frage an den Träger und dessen '
      + 'Datenschutzbeauftragten: Gibt es darunter eine Angabe, die nach dem '
      + 'Ende der Betreuung noch gebraucht wird (zum Beispiel ein Nachweis, den '
      + 'eine Behörde später verlangen kann)? Dann gehört sie nicht in ein '
      + 'freies Feld, sondern in die Unterlagen des Trägers — hier wird sie mit '
      + 'dem Ende der Betreuung gelöscht.',
  },
  {
    /*
     * §351 Der feste Heimweg. Keine Vorschrift nennt eine Frist; sie folgt
     * dem Zweck. „Klären", weil das Programm nur festhält, was GERADE gilt —
     * und ob frühere Fassungen gebraucht werden, entscheidet nicht das
     * Programm.
     */
    id: 'kind_heimweg',
    sicherheit: 'klaeren',
    herleitung:
      'Keine Aufbewahrungsvorschrift. Die Vereinbarung sagt der Gruppe, wen '
      + 'sie an welchem Wochentag wann losschickt; mit dem Ende der Betreuung '
      + 'entfällt dieser Zweck (Art. 5 Abs. 1 lit. e DSGVO), und der Eintrag '
      + 'wird gelöscht. Wird die Vereinbarung vorher geändert, ersetzt die neue '
      + 'Fassung die alte — eine Geschichte führt das Programm nicht. Was an '
      + 'einem Tag wirklich geschah (wann das Kind ging, wer es abgeholt hat), '
      + 'steht bei der Anwesenheit und folgt deren Frist.',
    frage:
      'Wird ein Heimweg geändert oder zurückgenommen, lässt sich aus dem '
      + 'Programm nicht mehr zeigen, was an einem früheren Tag vereinbart war. '
      + 'Frage an den Träger und dessen Datenschutzbeauftragten: Wird die '
      + 'unterschriebene Erklärung der Sorgeberechtigten in den Unterlagen des '
      + 'Trägers aufbewahrt — und wie lange (mögliche Ansprüche aus der '
      + 'Aufsichtspflicht: Regelverjährung drei Jahre, §195 BGB)? Genügt das, '
      + 'oder soll das Programm frühere Fassungen aufheben? (Seit §356 hebt es '
      + 'auf, was Eltern im Elternbereich erklärt haben — siehe die Erklärungen '
      + 'zum Heimweg. Für das, was die Leitung von einem Zettel überträgt, '
      + 'bleibt die Frage.)',
  },
  {
    /*
     * §394 Vorfälle und Erste Hilfe. Die Zahl steht in der Vorschrift — und
     * trotzdem „klären": Dass sie auch für die betreuten KINDER gilt, ist nur
     * aus einer Zusammenfassung gelesen, und worauf sich die Verarbeitung
     * dieser Gesundheitsdaten stützt, entscheidet der Träger, nicht wir.
     */
    id: 'kind_vorfaelle',
    sicherheit: 'klaeren',
    herleitung:
      'Jede Erste-Hilfe-Leistung ist aufzuzeichnen und die Aufzeichnung fünf '
      + 'Jahre aufzubewahren (§ 24 Abs. 6 DGUV Vorschrift 1); die Daten sind '
      + 'gegen den Zugriff Unbefugter zu sichern. Kinder in '
      + 'Tageseinrichtungen sind gesetzlich unfallversichert (§ 2 Abs. 1 '
      + 'Nr. 8 SGB VII). Gelöscht wird mit dem Ablauf des fünften Jahres nach '
      + 'dem Jahr des Vorfalls — auch nach dem Ende der Betreuung nicht '
      + 'früher, und unabhängig von der Frist, die der Träger für die '
      + 'Anwesenheit einstellt. Solange ein Eintrag aufzubewahren ist, bleibt '
      + 'der Name des Kindes dazu stehen. Grundlage ist die Pflicht (Art. 6 '
      + 'Abs. 1 lit. c DSGVO), nicht eine Einwilligung der Eltern.',
    frage:
      'Frage an den Träger, dessen Unfallkasse und dessen '
      + 'Datenschutzbeauftragten: Gilt die Pflicht zur Aufzeichnung nach § 24 '
      + 'Abs. 6 DGUV Vorschrift 1 auch für die betreuten Kinder, und reichen '
      + 'fünf Jahre — oder verlangt die Unfallkasse für Kinder eine längere '
      + 'Aufbewahrung? Und auf welche Ausnahme des Art. 9 Abs. 2 DSGVO stützt '
      + 'sich die Verarbeitung der Gesundheitsdaten in diesen Einträgen?',
  },
  {
    /*
     * §390 Der Chip. Keine Vorschrift nennt eine Frist, und es gibt nichts
     * aufzubewahren: Die Zuordnung ist ein Schlüssel, kein Beleg. „Auslegung",
     * nicht „klären" — eine Frage an den Träger bleibt hier nicht offen.
     */
    id: 'kind_chip',
    sicherheit: 'auslegung',
    herleitung:
      'Keine Aufbewahrungsvorschrift. Die Zuordnung eines Chips zu einem Kind '
      + 'dient allein dazu, dass sich das Kind selbst anmelden kann. Dieser '
      + 'Zweck entfällt in dem Augenblick, in dem das Kind den Chip nicht mehr '
      + 'hat (verloren, zurückgegeben, ersetzt), spätestens mit dem Ende der '
      + 'Betreuung (Art. 5 Abs. 1 lit. e DSGVO) — die Zuordnung wird dann '
      + 'sofort gelöscht und nicht „gesperrt" weitergeführt. Gespeichert ist '
      + 'nie die Nummer des Chips, nur ein Siegel und ihre letzten vier '
      + 'Zeichen. Wann ein Kind kam und ging, steht bei der Anwesenheit und '
      + 'folgt deren Frist.',
  },
  {
    /*
     * §356 Die Erklärungen der Eltern zum Heimweg. „Klären", weil die Frist
     * GESETZT ist: Keine Vorschrift nennt eine, und ob der Nachweis so lange
     * gebraucht wird wie die namentliche Anwesenheit, kürzer (Verjährung)
     * oder gar nicht über das Ende der Betreuung hinaus, entscheidet der
     * Träger. Gesetzt wurde die LÄNGERE Frist — eine zu kurze lässt sich
     * nicht zurücknehmen: Was gelöscht ist, belegt nichts mehr.
     */
    id: 'kind_erklaerungen',
    sicherheit: 'klaeren',
    herleitung:
      'Keine Aufbewahrungsvorschrift. Eine übernommene Erklärung belegt, dass '
      + 'ein Kind allein gehen durfte; sie bleibt, solange die namentliche '
      + 'Anwesenheit aufbewahrt wird, die sie erklärt (dort steht, wann das '
      + 'Kind ging), und wird mit den Stammdaten gelöscht. Eine Erklärung, die '
      + 'nie übernommen wurde (abgelehnt, zurückgezogen, ersetzt), war nie '
      + 'Grundlage von etwas und bleibt die eingestellte Protokollfrist, in '
      + 'der Voreinstellung 90 Tage. Eine, über die bis zum Ende der Betreuung '
      + 'nicht entschieden wurde, wird mit diesem gelöscht (Art. 5 Abs. 1 '
      + 'lit. e DSGVO).',
    frage:
      'Unterschrieben wird mit dem getippten Namen und dem Kennwort des '
      + 'Eltern-Zugangs — nicht mit einer handschriftlichen oder qualifizierten '
      + 'elektronischen Unterschrift. Fragen an den Träger und dessen '
      + 'Datenschutzbeauftragten: (1) Genügt diese Form für die Erklärung, dass '
      + 'ein Kind allein gehen darf, oder verlangt der Träger (Satzung, '
      + 'Betreuungsvertrag, Versicherer) Schriftform auf Papier? (2) Wie lange '
      + 'soll eine übernommene Erklärung nach dem Ende der Betreuung bleiben — '
      + 'so lange wie die Anwesenheiten (so ist es gesetzt), nur bis zur '
      + 'Regelverjährung möglicher Ansprüche aus der Aufsichtspflicht (drei '
      + 'Jahre, §§195, 199 BGB), oder gar nicht? (3) Im Hinweis eines Tages '
      + 'können Namen Dritter stehen („mit der großen Schwester"); sie bleiben '
      + 'so lange wie die Erklärung.',
  },
  {
    /*
     * §366 Die Antworten auf Einwilligungen. „Klären" aus demselben Grund wie
     * bei den Erklärungen zum Heimweg — die Frist ist GESETZT, und gesetzt
     * wurde die längere —, und aus einem zweiten: WAS als eingewilligt gilt
     * (eine sorgeberechtigte Person sagt Ja, keine sagt Nein), ist eine Regel
     * des Programms. Ob sie für jedes Thema genügt, kann nur der Träger sagen.
     */
    id: 'kind_einwilligungen',
    sicherheit: 'klaeren',
    herleitung:
      'Keine Vorschrift nennt eine Frist. Wo eine Einwilligung die '
      + 'Verarbeitung personenbezogener Daten trägt, muss der Verantwortliche '
      + 'sie nachweisen können (Art. 7 Abs. 1 DSGVO) — wie lange, sagt die '
      + 'Vorschrift nicht. Jede Antwort bleibt, bis die Stammdaten des Kindes '
      + 'gelöscht werden, und geht mit ihnen: das Ja als Nachweis, das Nein '
      + 'und der Widerruf als Beleg dafür, ab wann etwas nicht mehr erlaubt '
      + 'war. Dass die Einrichtung nach einem Thema nicht mehr fragt, ändert '
      + 'daran nichts.',
    frage:
      'Fragen an den Träger und dessen Datenschutzbeauftragten: (1) Als '
      + 'eingewilligt gilt, wenn mindestens eine sorgeberechtigte Person mit '
      + 'Eltern-Zugang Ja sagt und keine Nein. Genügt das für jedes Thema — '
      + 'oder müssen bei manchen beide Sorgeberechtigten einwilligen (die '
      + 'Eltern vertreten das Kind gemeinschaftlich, §1629 Abs. 1 BGB; bei '
      + 'getrennt lebenden Eltern §1687 BGB)? Das Programm zeigt, wer '
      + 'geantwortet hat und wer nicht; ob das genügt, entscheidet es nicht. '
      + '(2) Unterschrieben wird mit dem getippten Namen und dem Kennwort des '
      + 'Eltern-Zugangs. Genügt diese Form, oder verlangt der Träger für '
      + 'einzelne Themen Schriftform auf Papier? (3) Wie lange sollen die '
      + 'Antworten nach dem Ende der Betreuung bleiben — so lange wie die '
      + 'Stammdaten (so ist es gesetzt), nur bis zur Regelverjährung (drei '
      + 'Jahre, §§195, 199 BGB), oder so lange, wie etwa Fotos des Kindes noch '
      + 'verwendet werden? (4) Ob ein Thema eine Einwilligung im Sinne der '
      + 'DSGVO ist (Fotos) oder eine andere Erlaubnis (Sonnencreme, Ausflug), '
      + 'unterscheidet das Programm nicht; beides wird gleich geführt.',
  },
  {
    /*
     * §375 Die Geräte, auf denen Eltern Mitteilungen eingeschaltet haben.
     * „Klären", obwohl keine Frist offen ist (die Zeile geht mit ihrem Zweck):
     * Der Hinweis läuft über den Mitteilungsdienst des Browsers, und das ist
     * ein Empfänger, den der Träger in seiner Datenschutzerklärung nennen
     * muss — das kann das Programm nicht für ihn tun.
     */
    id: 'kind_geraete',
    sicherheit: 'klaeren',
    herleitung:
      'Keine Aufbewahrungsvorschrift. Die Adresse eines Geräts und seine '
      + 'Schlüssel dienen allein dazu, Mitteilungen dorthin zu schicken; sie '
      + 'werden gelöscht, sobald dieser Zweck endet (Art. 5 Abs. 1 lit. e, '
      + 'Art. 17 Abs. 1 lit. a und b DSGVO): sofort beim Ausschalten, sobald '
      + 'der Mitteilungsdienst meldet, dass es das Gerät nicht mehr gibt, und '
      + 'sobald am Zugang kein Kind mehr hängt. Eine Frist nach Tagen gibt es '
      + 'nicht: Ein Gerät bleibt eingetragen, solange es eingeschaltet ist.',
    frage:
      'Fragen an den Träger und dessen Datenschutzbeauftragten: (1) Eine '
      + 'Mitteilung erreicht das Gerät über den Mitteilungsdienst seines '
      + 'Browsers — je nach Browser Google, Mozilla, Apple oder Microsoft. Der '
      + 'Dienst erfährt, dass und wann eine Mitteilung an ein Gerät geht; den '
      + 'Inhalt kann nur das Gerät entschlüsseln. Diese Dienste sind in der '
      + 'Datenschutzerklärung des Trägers als Empfänger zu nennen; ob die '
      + 'Übermittlung in ein Drittland für jeden von ihnen gedeckt ist '
      + '(Art. 44 ff. DSGVO), prüft der Träger. (2) Als Grundlage ist die '
      + 'Einwilligung gesetzt: Die sorgeberechtigte Person schaltet die '
      + 'Mitteilungen je Gerät selbst ein und wieder aus. Trägt das — oder '
      + 'ordnet der Träger es anders ein? (3) Ein eingeschaltetes Gerät, das '
      + 'lange nicht benutzt wurde, bleibt eingetragen, bis der Dienst es '
      + 'abmeldet. Soll es nach einer festen Zeit von selbst entfallen?',
  },
  {
    id: 'kind_zugriffe',
    sicherheit: 'auslegung',
    herleitung:
      'Dieselbe Aufzeichnung wie das Zugriffsprotokoll der Beschäftigten, von '
      + 'der Seite des Kindes her. Keine gesetzliche Frist; sie dient der '
      + 'Sicherheit der Verarbeitung (Art. 32 Abs. 1 DSGVO) und bleibt die '
      + 'eingestellte Protokollfrist, in der Voreinstellung 90 Tage.',
  },
  {
    id: 'kind_meldungen',
    sicherheit: 'auslegung',
    herleitung:
      'Keine Aufbewahrungsvorschrift. Die Meldung „nicht erschienen" erfüllt '
      + 'ihren Zweck am selben Tag; danach belegt sie nur noch, dass die '
      + 'Einrichtung nachgefragt hat. Sie ist keine Unterlage zur Belegung im '
      + 'Sinne von §47 Abs. 2 SGB VIII — sie sagt gerade, dass ein Kind NICHT '
      + 'da war. Sie bleibt die eingestellte Protokollfrist (Voreinstellung '
      + '90 Tage). Dasselbe gilt für eine Meldung der Eltern („ist da"), die '
      + 'die Einrichtung nie bestätigt hat: Sie ist keine Anwesenheit, wird '
      + 'nicht gezählt und geht nach derselben Frist.',
  },
  {
    /*
     * §326 Die Notizen im Gruppenbuch. Die Frist ist eine WERTUNG, und sie
     * steht als Frage da: §47 verlangt Aufzeichnungen über den Betrieb — ob
     * das Gruppenbuch eines Hauses dazu zählt, entscheidet nicht das Programm.
     * (Der Wortlaut ist am 08.12.2026 auf gesetze-im-internet.de nachgelesen.)
     */
    id: 'kind_gruppenbuch',
    sicherheit: 'klaeren',
    herleitung:
      'Für Notizen einer Gruppe zum Tag gibt es keine eigene '
      + 'Aufbewahrungsvorschrift. §47 Abs. 2 SGB VIII verlangt „Aufzeichnungen '
      + 'über den Betrieb der Einrichtung und deren Ergebnisse" und ihre '
      + 'mindestens fünfjährige Aufbewahrung; ein Gruppenbuch lässt sich dazu '
      + 'zählen. Deshalb folgen die Notizen der Frist der Anwesenheiten und '
      + 'werden danach GANZ gelöscht — von einem freien Satz bleibt keine Zahl '
      + '(Art. 5 Abs. 1 lit. e DSGVO). Wird eine Notiz zurückgezogen, ist ihr '
      + 'Text sofort gelöscht.',
    frage:
      'Ob das Gruppenbuch zu den Aufzeichnungen nach §47 Abs. 2 SGB VIII '
      + 'zählt, sagt die Vorschrift nicht. Zählt es nicht dazu, gibt es für '
      + 'fünf Jahre keinen Grund — an jeder Notiz steht, wer sie geschrieben '
      + 'hat, und das ist ein Datum der Beschäftigten. Frage an den Träger und '
      + 'dessen Datenschutzbeauftragten: Sollen die Notizen so lange bleiben '
      + 'wie die Anwesenheiten, oder kürzer? Länger als die Anwesenheiten '
      + 'bleiben sie in keinem Fall.',
  },
  {
    /*
     * §346 Die Termine. Die Frist ist GESETZT: Es gibt keine Vorschrift, die
     * einen Elternabend aufzubewahren verlangte — und keine, die ein Jahr
     * verböte.
     */
    id: 'kind_termine',
    sicherheit: 'auslegung',
    herleitung:
      'Keine Aufbewahrungsvorschrift. Ein Termin der Einrichtung hat seinen '
      + 'Zweck erfüllt, wenn er vorbei ist; er nennt kein Kind, aber das Konto, '
      + 'das ihn angelegt hat. Er bleibt 365 Tage nach seinem letzten Tag '
      + 'stehen — damit sich im laufenden Kita-Jahr nachsehen lässt, wann etwas '
      + 'war — und wird dann gelöscht (Art. 5 Abs. 1 lit. e DSGVO). Die Frist '
      + 'ist gesetzt, nicht hergeleitet; löscht die Einrichtung einen Termin, '
      + 'ist er sofort weg.',
  },
  {
    /*
     * §348 Die Antworten auf Abstimmungen. Die Frist ist GESETZT, wie bei den
     * Terminen — aber kürzer, weil hier Angaben je Kind hängen.
     */
    id: 'kind_abstimmungen',
    sicherheit: 'auslegung',
    herleitung:
      'Keine Aufbewahrungsvorschrift. Eine Antwort auf eine Abstimmung der '
      + 'Einrichtung hat ihren Zweck erfüllt, wenn der Anlass vorbei ist, nach '
      + 'dem gefragt wurde. Sie bleibt 90 Tage nach dem letzten Tag der '
      + 'Abstimmung stehen — damit die Einrichtung nachsehen kann, wer zugesagt '
      + 'hatte — und wird dann mit ihr gelöscht (Art. 5 Abs. 1 lit. e DSGVO). '
      + 'Die Frist ist gesetzt, nicht hergeleitet; löscht die Einrichtung die '
      + 'Abstimmung, ist die Antwort sofort weg, ebenso mit dem Kind.',
  },
  {
    /*
     * §353 Wer an einem Termin teilnimmt. Die Frist folgt dem Zweck — dem
     * Ende der Betreuung —, spätestens der des Termins, an dem die Zeile
     * hängt.
     */
    id: 'kind_teilnahmen',
    sicherheit: 'auslegung',
    herleitung:
      'Keine Aufbewahrungsvorschrift. Dass ein Kind auf der Liste eines '
      + 'Termins steht (einer AG, eines Ausflugs für einen Teil der Kinder), '
      + 'sagt der Gruppe, wen sie wohin schickt, und den Sorgeberechtigten, dass '
      + 'ihr Kind teilnimmt. Mit dem Ende der Betreuung entfällt dieser Zweck '
      + '(Art. 5 Abs. 1 lit. e DSGVO), und der Eintrag wird gelöscht. Vorher '
      + 'geht er, sobald die Einrichtung das Kind von der Liste nimmt oder den '
      + 'Termin löscht — und spätestens mit dem Termin, 365 Tage nach dessen '
      + 'letztem Tag. Diese Frist ist gesetzt, nicht hergeleitet.',
  },
  {
    id: 'kind_elternzugang',
    sicherheit: 'auslegung',
    herleitung:
      'Keine Aufbewahrungsvorschrift. Der Zugang dient allein dem '
      + 'Betreuungsverhältnis; ohne ein Kind, an dem er hängt, entfällt der '
      + 'Zweck, und das Konto ist zu löschen (Art. 17 Abs. 1 lit. a DSGVO). Das '
      + 'geschieht sofort beim Entziehen oder Widerrufen, sonst mit den '
      + 'Kontakten. Im Protokoll bleibt die Handlung stehen, die Adresse wird '
      + 'entfernt — die Rechenschaft (Art. 5 Abs. 2 DSGVO) braucht die Tatsache, '
      + 'nicht die Adresse.',
  },
]

/** Datenarten der Kinder, für die noch keine Prüfung vorliegt. */
export function kinderUngeprueft(): string[] {
  return KINDER_DATENARTEN
    .map(d => `kind_${d.id}`)
    .filter(id => !KINDER_PRUEFUNGEN.some(p => p.id === id))
}

/**
 * Die Prüfungen, die bei einem Kunden überhaupt zutreffen. Ohne Kita-Edition
 * steht weder eine Kinder-Frist darin noch das Zugriffsprotokoll auf
 * Kinderdaten — eine Frage an den Träger hat im Verzeichnis eines Pflegeheims
 * nichts zu suchen.
 */
export function pruefungenFuer(editionen: { kita: boolean }): Fristpruefung[] {
  const nurKita = new Set(DATENARTEN.filter(d => d.edition === 'kita').map(d => d.id))
  return editionen.kita
    ? [...PRUEFUNGEN, ...KINDER_PRUEFUNGEN]
    : PRUEFUNGEN.filter(p => !nurKita.has(p.id))
}

