import { DATENARTEN, BEHANDLUNG_TEXT, datenartenFuer, type Datenart } from './dsgvo-katalog'
import { KINDER_DATENARTEN, type KinderDatenart } from './kita/loeschkonzept'
import { MASSNAHMEN, offenePunkte } from './dsgvo-tom'

/**
 * §152 Verzeichnis von Verarbeitungstätigkeiten (Art. 30 DSGVO).
 *
 * ZWEI VERZEICHNISSE, NICHT EINS
 * Art. 30 kennt zwei Rollen, und wir sind beide:
 *
 *   Abs. 1 — DER VERANTWORTLICHE. Das ist der KUNDE. Er entscheidet, warum
 *   die Daten seiner Mitarbeiter verarbeitet werden. Sein Verzeichnis muss er
 *   führen, nicht wir — aber wir wissen als Einzige genau, was in welcher
 *   Tabelle liegt und wie lange. Deshalb erzeugen wir es ihm. Das ist kein
 *   Gefallen, sondern der Grund, warum ein Betrieb ein solches Programm
 *   überhaupt kauft: Er bekommt eine Pflicht erledigt, statt eine neue zu
 *   bekommen.
 *
 *   Abs. 2 — DER AUFTRAGSVERARBEITER. Das sind WIR. Unser Verzeichnis ist
 *   kürzer und sagt andere Dinge: für wen wir verarbeiten, welche Arten von
 *   Verarbeitung wir übernehmen, wen wir als Unterauftragnehmer einsetzen und
 *   ob Daten in Drittländer gehen.
 *
 * WARUM DAS AUS DEM DATENKATALOG WÄCHST
 * Weil ein von Hand gepflegtes Verzeichnis nach dem dritten neuen Feature
 * unvollständig ist — und ein unvollständiges Verzeichnis ist bei einer
 * Prüfung schlechter als ein fehlendes, weil es Sorgfalt behauptet, die nicht
 * stattgefunden hat. Der Katalog (§128) wird schon durch einen Test gegen das
 * Datenbankschema gehalten. Was dort fehlt, fällt auf; was dort steht, steht
 * damit auch hier.
 */

// ── Wer wir sind ───────────────────────────────────────────────────────────

/**
 * Die Angaben über OKUN selbst.
 *
 * Aus der Umgebung und nicht einprogrammiert: Anschrift und
 * Vertretungsberechtigter ändern sich, und ein Firmensitz im Quelltext wird
 * beim Umzug garantiert vergessen. Fehlt etwas, sagt das Verzeichnis das
 * ausdrücklich — statt eine Lücke als Leerzeile zu tarnen.
 */
export interface Anbieter {
  name: string
  anschrift: string | null
  vertreten: string | null
  kontakt: string | null
  datenschutzbeauftragter: string | null
}

export function anbieter(): Anbieter {
  const wert = (n: string) => process.env[n]?.trim() || null
  return {
    name: wert('OKUN_FIRMA') ?? 'OKUN Workforce',
    anschrift: wert('OKUN_ANSCHRIFT'),
    // §177 Beide Schreibweisen gelten.
    //
    // Die Variable hieß von Anfang an `OKUN_VERTRETEN` („vertreten durch"),
    // und prompt wurde beim Einrichten `OKUN_VERTRETER` gesetzt — die Person,
    // nicht die Eigenschaft. Beides ist naheliegend, und das Impressum
    // meldete sich als unvollständig, obwohl der Wert längst da war.
    // Eine Variable, deren Name man raten muss, ist ein Konstruktionsfehler:
    // hier werden beide gelesen.
    vertreten: wert('OKUN_VERTRETEN') ?? wert('OKUN_VERTRETER'),
    kontakt: wert('OKUN_KONTAKT') ?? wert('OKUN_SUPPORT_EMAIL'),
    datenschutzbeauftragter: wert('OKUN_DSB'),
  }
}

/** Was dem Anbieterblock noch fehlt, damit das Verzeichnis vollständig ist. */
export function fehltAmAnbieter(a = anbieter()): string[] {
  const fehlt: string[] = []
  if (!a.anschrift) fehlt.push('Anschrift des Anbieters (OKUN_ANSCHRIFT)')
  if (!a.vertreten) fehlt.push('Vertretungsberechtigte Person (OKUN_VERTRETEN oder OKUN_VERTRETER)')
  if (!a.kontakt) fehlt.push('Kontaktadresse für Betroffene (OKUN_KONTAKT)')
  // Der Datenschutzbeauftragte ist nicht für jeden Betrieb Pflicht (§38 BDSG:
  // ab zwanzig Personen mit ständiger automatisierter Verarbeitung). Deshalb
  // ein Hinweis und keine Fehlmeldung.
  return fehlt
}

// ── Unterauftragsverarbeiter ───────────────────────────────────────────────

export type Vertragsstand = 'geschlossen' | 'offen' | 'nicht_noetig'

export interface Unterauftrag {
  name: string
  zweck: string
  /** Wo die Daten liegen bzw. verarbeitet werden */
  ort: string
  /** Welche Daten ihn überhaupt erreichen */
  daten: string
  vertrag: Vertragsstand
  /** Wo der Vertrag zu finden ist */
  quelle?: string
  /** Nur wenn Daten die EU verlassen: worauf sich die Übermittlung stützt */
  drittland?: string
}

/**
 * Die Dienstleister, die Kundendaten sehen können.
 *
 * WER HIER NICHT STEHT
 * Dienste, die keine Personendaten erreichen. Das ist kein Weglassen, sondern
 * die richtige Abgrenzung — Art. 28 gilt für die Verarbeitung von
 * Personendaten, nicht für jedes eingekaufte Werkzeug.
 *
 * WARUM DER VERTRAGSSTAND DRINSTEHT
 * Damit die Lücke sichtbar ist, solange sie besteht. Ein Verzeichnis, in dem
 * alle Dienstleister ohne Stand aufgezählt sind, liest sich wie „alles
 * geregelt" — und genau das war es zum Zeitpunkt dieser Zeile nicht.
 */
export const UNTERAUFTRAEGE: Unterauftrag[] = [
  {
    name: 'Railway Corp.',
    zweck: 'Betrieb des Programms und der Datenbank (Hosting)',
    ort: 'Rechenzentrum in der EU',
    daten:
      'Alle im Programm gespeicherten Daten — Stammdaten, Arbeitszeiten, '
      + 'Abwesenheiten, Lohndaten, Personalunterlagen.',
    // §194 Unterzeichnet am 18.10.2026 vom Eigentümer.
    vertrag: 'geschlossen',
    quelle: 'https://railway.com/legal/dpa',
  },
  {
    /*
     * §262 Neu mit dem Objektspeicher (§256–§261).
     *
     * WAS SICH DAMIT WIRKLICH ÄNDERT
     * Vorher lagen alle Dateien als Spalte in der Datenbank bei Railway. Jetzt
     * liegen sie bei einem zweiten Dienstleister — und darunter sind
     * Arbeitsunfähigkeitsbescheinigungen. Das sind Gesundheitsdaten nach
     * Art. 9 DSGVO, also die empfindlichste Kategorie, die dieses Programm
     * führt. Ein neuer Empfänger dafür ist nicht eine Zeile Verwaltung, er ist
     * der Kern dessen, was ein Verzeichnis überhaupt leisten soll.
     *
     * WARUM DER EIMER AUF DIE EU FESTGELEGT IST
     * Cloudflare bietet an, einen Eimer an einen Rechtsraum zu binden. Der
     * Eimer `okun-dateien` ist mit `eu` angelegt (§256), und das ist keine
     * Einstellung, die sich später nachholen lässt — sie geht nur beim
     * Anlegen. Damit bleiben Speicherung und Verarbeitung in der
     * Europäischen Union, und es gibt für die Dateien keine Übermittlung in
     * ein Drittland, die zu begründen wäre.
     *
     * WARUM „offen" UND NICHT „geschlossen"
     * Der Auftragsverarbeitungsvertrag von Cloudflare ist Teil des
     * Hauptvertrags und nennt dort ausdrücklich die
     * „Self-Serve Subscription Agreement" (nachgesehen am 29.10.2026). Er
     * sagt aber auch, er gelte „from the date Customer signed or the parties
     * otherwise agreed to this DPA" — und wie ein Selbstbedienungskunde dieses
     * Einverständnis gibt, steht dort NICHT.
     *
     * Daraus „gilt automatisch" zu machen, wäre eine Annahme. Bei Railway,
     * Resend und Firebase steht hier „geschlossen", weil der Eigentümer das
     * jeweils gemeldet hat — nicht, weil ich es erschlossen habe. Dieselbe
     * Latte gilt hier.
     */
    name: 'Cloudflare, Inc. (R2 Objektspeicher)',
    zweck:
      'Ablage der hochgeladenen Dateien: Personalunterlagen, '
      + 'Arbeitsunfähigkeitsbescheinigungen, Anhänge aus Gesprächen',
    ort: 'Eimer auf den Rechtsraum „EU" festgelegt — Speicherung und '
      + 'Verarbeitung ausschließlich in der Europäischen Union',
    daten:
      'Der Inhalt der hochgeladenen Dateien samt Dateinamen. Darunter sind '
      + 'Gesundheitsdaten nach Art. 9 DSGVO (Arbeitsunfähigkeits-'
      + 'bescheinigungen). Keine Stammdaten, keine Arbeitszeiten, keine '
      + 'Lohndaten — die bleiben in der Datenbank.',
    vertrag: 'offen',
    quelle: 'https://www.cloudflare.com/cloudflare-customer-dpa/',
    drittland:
      'Für die Dateien keine Übermittlung in ein Drittland: Der Eimer ist auf '
      + 'den Rechtsraum „EU" festgelegt (nachgesehen am 29.10.2026, Cloudflare '
      + 'antwortet nur über die EU-Adresse). Zu erledigen ist der Vertrag: Der '
      + 'Auftragsverarbeitungsvertrag ist Teil des Hauptvertrags und nennt die '
      + '„Self-Serve Subscription Agreement" — wie ein Selbstbedienungskunde '
      + 'ihm zustimmt, sagt er nicht. Zu klären ist, ob die Zustimmung mit dem '
      + 'Konto bereits vorliegt oder ob sie eigens zu erteilen ist; danach ist '
      + 'dieser Eintrag umzustellen.',
  },
  {
    name: 'Resend, Inc.',
    zweck: 'Versand von E-Mails (Einladungen, Benachrichtigungen, Lohnbelege)',
    ort: 'USA',
    daten: 'Name, E-Mail-Adresse und der Inhalt der jeweiligen Nachricht.',
    // §211 Abgeschlossen; vom Eigentümer am 21.10.2026 gemeldet.
    vertrag: 'geschlossen',
    drittland:
      'Übermittlung in die USA. Zu stützen auf das EU-US Data Privacy '
      + 'Framework, soweit der Anbieter zertifiziert ist, sonst auf '
      + 'Standardvertragsklauseln samt Folgenabschätzung.',
  },
  {
    name: 'Twilio Inc.',
    zweck: 'SMS für den zweiten Anmeldefaktor',
    ort: 'USA',
    daten: 'Mobilfunknummer und der einmalige Zahlencode.',
    /*
     * §195 „nicht nötig" — aber nur, solange der Versand aus ist.
     *
     * Nachgesehen am 18.10.2026: Es ist kein Twilio-Paket installiert, der
     * Aufruf geht unmittelbar an deren Schnittstelle, und er läuft NUR, wenn
     * TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN und SMS_FROM gesetzt sind. Sie
     * stehen nirgends — nicht einmal in `.env.example`. Es fließt also heute
     * keine einzige Telefonnummer dorthin, und ohne Verarbeitung gibt es
     * nichts zu vereinbaren.
     *
     * Der Eintrag bleibt trotzdem stehen, und das ist der Punkt: Wer die drei
     * Variablen setzt, schaltet eine Übermittlung in die USA ein. Der Vertrag
     * gehört VORHER geschlossen, nicht hinterher. Ein Verzeichnis, das den
     * Dienst erst nennt, wenn er läuft, kommt immer einen Tag zu spät.
     */
    vertrag: 'nicht_noetig',
    quelle: 'https://www.twilio.com/legal/data-protection-addendum',
    drittland:
      'Zurzeit keine Übermittlung — der SMS-Versand ist nicht eingerichtet. '
      + 'Wird er eingeschaltet (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, '
      + 'SMS_FROM), gehen Telefonnummern in die USA. Grundlage ist dann das '
      + 'EU-US Data Privacy Framework: Twilio Inc. ist dafür selbstzertifiziert '
      + '(nachgesehen am 19.10.2026), und der Vertrag gilt mit dem Anlegen des '
      + 'Kontos — zu unterschreiben ist nichts. Vor dem Einschalten ist die '
      + 'Zertifizierung auf dataprivacyframework.gov nachzusehen und dieser '
      + 'Eintrag umzustellen.',
  },
  {
    name: 'Anthropic PBC',
    zweck:
      'Sprachmodell für den Hilfe-Assistenten und die Unterstützung bei der '
      + 'Einrichtung',
    ort: 'USA',
    daten:
      'Der Text der jeweiligen Frage. Der Assistent hat KEINEN Zugriff auf '
      + 'Betriebsdaten — er erklärt das Programm und liest keine Datenbank.',
    /*
     * §194 Hier stand „offen" und daneben die Aufgabe, eine Nutzung zum
     * Training vertraglich auszuschließen. Beides war falsch, und beides
     * hätte Arbeit erzeugt, die es nicht gibt.
     *
     * Nachgesehen am 18.10.2026 bei Anthropic selbst: Der
     * Auftragsverarbeitungsvertrag ist in die Commercial Terms
     * EINGEBUNDEN — „When you accept Anthropic's Commercial Terms of
     * Service, you also accept our DPA." Es gibt nichts zu unterschreiben;
     * die Standardvertragsklauseln gelten als geschlossen („deemed to have
     * been executed by the parties"). Mit dem Anlegen des Zugangs ist er in
     * Kraft.
     *
     * Und das Training ist bereits ausgeschlossen: Die Commercial Terms
     * sagen, Anthropic „may not train models on Customer Content from
     * Services" — Customer Content umfasst Ein- und Ausgaben.
     */
    vertrag: 'geschlossen',
    quelle: 'https://www.anthropic.com/legal/data-processing-addendum',
    drittland:
      'Übermittlung in die USA auf Grundlage der Standardvertragsklauseln, '
      + 'Modul 2 (Verantwortlicher an Auftragsverarbeiter). Anthropic stützt '
      + 'sich ausdrücklich NICHT auf das EU-US Data Privacy Framework — eine '
      + 'Folgenabschätzung für die Übermittlung bleibt deshalb nötig. Eine '
      + 'Nutzung der Inhalte zum Training ist vertraglich ausgeschlossen.',
  },
  {
    name: 'Google Ireland Ltd. (Firebase Cloud Messaging)',
    zweck: 'Benachrichtigungen an die App aus dem Store',
    ort: 'EU, mit Weiterleitung an Apple (APNs) für iPhones',
    daten:
      'Die Gerätekennung und der Text der Benachrichtigung. Personenbezogene '
      + 'Inhalte gehören deshalb nicht in den Text einer Benachrichtigung.',
    // §211 Abgeschlossen; vom Eigentümer am 21.10.2026 gemeldet.
    vertrag: 'geschlossen',
  },
]

export function offeneVertraege(): Unterauftrag[] {
  return UNTERAUFTRAEGE.filter(u => u.vertrag === 'offen')
}

// ── Art. 30 Abs. 2 — OKUN als Auftragsverarbeiter ──────────────────────────

export interface VerzeichnisAbs2 {
  stand: string
  auftragsverarbeiter: Anbieter
  /** Für wen verarbeitet wird */
  auftraggeber: string
  /** Art. 30 Abs. 2 lit. b — die Kategorien der Verarbeitungen */
  kategorien: { bezeichnung: string; beschreibung: string }[]
  /** Art. 30 Abs. 2 lit. c */
  drittlaender: { empfaenger: string; land: string; grundlage: string }[]
  unterauftraege: Unterauftrag[]
  /** Art. 30 Abs. 2 lit. d — allgemeine Beschreibung der TOM */
  massnahmen: { bezeichnung: string; beschreibung: string; stand: string }[]
  offen: string[]
}

export function verzeichnisAlsAuftragsverarbeiter(
  heute = new Date(),
): VerzeichnisAbs2 {
  return {
    stand: heute.toISOString().slice(0, 10),
    auftragsverarbeiter: anbieter(),
    auftraggeber:
      'Die Kunden von OKUN Workforce — Träger und Einrichtungen der Pflege, '
      + 'Kindertagesbetreuung und Eingliederungshilfe. Sie sind jeweils '
      + 'Verantwortliche im Sinne des Art. 4 Nr. 7 DSGVO.',
    kategorien: [
      {
        bezeichnung: 'Personalverwaltung',
        beschreibung:
          'Stammdaten, Qualifikationen, Pflichtnachweise und Fristen, '
          + 'Personalunterlagen, Bewerbungen.',
      },
      {
        bezeichnung: 'Arbeitszeit und Abwesenheit',
        beschreibung:
          'Dienstplanung, Zeiterfassung, Urlaub, Krankmeldungen und '
          + 'Arbeitsunfähigkeitsbescheinigungen.',
      },
      {
        bezeichnung: 'Entgeltabrechnung',
        beschreibung:
          'Berechnung des Entgelts, Erstellung der Belege, Bereitstellung der '
          + 'Datei für den Steuerberater und der Überweisungsdatei für die '
          + 'Bank. Die Meldungen an Sozialversicherung und Finanzamt gibt der '
          + 'Steuerberater ab, nicht dieses Programm.',
      },
      {
        bezeichnung: 'Kommunikation',
        beschreibung:
          'Benachrichtigungen, Nachrichten zwischen Beschäftigten, '
          + 'Anforderungen von Nachweisen und Belehrungen.',
      },
      {
        bezeichnung: 'Gesundheitsbezogene Verfahren',
        beschreibung:
          'Betriebliches Eingliederungsmanagement nach §167 Abs. 2 SGB IX. '
          + 'Besondere Kategorie nach Art. 9 DSGVO; eigener, engerer '
          + 'Zugriffskreis.',
      },
    ],
    drittlaender: UNTERAUFTRAEGE
      .filter(u => !!u.drittland)
      .map(u => ({
        empfaenger: u.name,
        land: u.ort,
        grundlage: u.drittland!,
      })),
    unterauftraege: UNTERAUFTRAEGE,
    massnahmen: MASSNAHMEN.map(m => ({
      bezeichnung: m.bezeichnung,
      beschreibung: m.beschreibung,
      stand: m.stand,
    })),
    offen: [
      ...fehltAmAnbieter(),
      ...offeneVertraege().map(u =>
        `Vertrag zur Auftragsverarbeitung mit ${u.name} noch nicht geschlossen`),
      ...offenePunkte().map(m => `${m.bezeichnung}: ${m.luecke ?? 'offen'}`),
    ],
  }
}

// ── Art. 30 Abs. 1 — für den Kunden als Verantwortlichen ───────────────────

export interface Taetigkeit {
  id: string
  bezeichnung: string
  /** Art. 30 Abs. 1 lit. b */
  zweck: string
  /** Die Rechtsgrundlage, auf die sich der Zweck stützt */
  rechtsgrundlage: string
  /** Art. 30 Abs. 1 lit. c — Kategorien betroffener Personen */
  betroffene: string
  /** Art. 30 Abs. 1 lit. c — Kategorien der Daten */
  daten: string
  /** Art. 30 Abs. 1 lit. d */
  empfaenger: string[]
  /** Art. 30 Abs. 1 lit. f */
  loeschung: string
}

/**
 * Der Zweck und die Rechtsgrundlage je Datenart.
 *
 * Der Datenkatalog sagt, WAS wo liegt und wie lange. Art. 30 verlangt
 * zusätzlich, WOZU und WORAUF GESTÜTZT. Das steht hier — bewusst getrennt,
 * damit der Katalog weiter das tut, wofür er gebaut ist, und nicht zum
 * Sammelbecken wird.
 */
const ZWECKE: Record<string, { zweck: string; rechtsgrundlage: string; empfaenger: string[] }> = {
  lohnkonto: {
    zweck: 'Berechnung und Auszahlung des Arbeitsentgelts.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b DSGVO (Arbeitsvertrag), Art. 6 Abs. 1 lit. c '
      + 'i.V.m. §41 EStG und §28f SGB IV, §26 BDSG',
    empfaenger: ['Steuerberater', 'Finanzamt', 'Krankenkassen', 'Hausbank'],
  },
  lohnstammdaten: {
    zweck: 'Zutreffende Besteuerung und Verbeitragung des Entgelts.',
    rechtsgrundlage: 'Art. 6 Abs. 1 lit. c DSGVO i.V.m. §41 EStG, §26 BDSG',
    empfaenger: ['Steuerberater', 'Finanzamt', 'Krankenkassen'],
  },
  zeiterfassung: {
    zweck:
      'Nachweis der Arbeitszeit, Einhaltung des Arbeitszeitgesetzes und '
      + 'Grundlage der Entgeltabrechnung.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. c DSGVO i.V.m. §16 Abs. 2 ArbZG und §17 MiLoG, §26 BDSG',
    empfaenger: ['Steuerberater', 'Aufsichtsbehörden bei Prüfung'],
  },
  abwesenheiten: {
    zweck:
      'Gewährung von Urlaub, Entgeltfortzahlung im Krankheitsfall und '
      + 'Dienstplanung.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b und c DSGVO i.V.m. BUrlG und EntgFG, §26 BDSG; '
      + 'für Krankheitsdaten zusätzlich Art. 9 Abs. 2 lit. b DSGVO',
    empfaenger: ['Steuerberater', 'Krankenkasse bei Entgeltfortzahlung'],
  },
  unterlagen: {
    zweck: 'Führung der Personalakte.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b DSGVO, §26 BDSG; Aufbewahrung nach §147 AO und '
      + '§257 HGB',
    empfaenger: ['Steuerberater', 'Prüfbehörden im Prüfungsfall'],
  },
  dienstplan: {
    zweck: 'Einsatzplanung und Sicherstellung der Besetzung.',
    rechtsgrundlage: 'Art. 6 Abs. 1 lit. b DSGVO, §26 BDSG',
    empfaenger: ['Beschäftigte des Standorts (eigener Plan und Besetzung)'],
  },
  punkte: {
    zweck: 'Freiwilliges Anerkennungsprogramm.',
    rechtsgrundlage: 'Art. 6 Abs. 1 lit. a DSGVO (Einwilligung)',
    empfaenger: [],
  },
  nachrichten: {
    zweck: 'Benachrichtigung über Dienstpläne, Anfragen und Fristen.',
    rechtsgrundlage: 'Art. 6 Abs. 1 lit. b DSGVO, §26 BDSG',
    empfaenger: ['Versanddienstleister für E-Mail und Push'],
  },
  chat: {
    zweck: 'Dienstliche Verständigung zwischen Beschäftigten.',
    rechtsgrundlage: 'Art. 6 Abs. 1 lit. b DSGVO, §26 BDSG',
    empfaenger: ['Die jeweiligen Gesprächsteilnehmer'],
  },
  wuensche: {
    zweck: 'Berücksichtigung persönlicher Wünsche bei der Dienstplanung.',
    rechtsgrundlage: 'Art. 6 Abs. 1 lit. a DSGVO (Einwilligung)',
    empfaenger: [],
  },
  vertretung: {
    zweck: 'Besetzung kurzfristiger Ausfälle.',
    rechtsgrundlage: 'Art. 6 Abs. 1 lit. b DSGVO, §26 BDSG',
    empfaenger: ['Angefragte Beschäftigte'],
  },
  zugang: {
    zweck: 'Anmeldung am Programm und Zuordnung der Berechtigungen.',
    rechtsgrundlage: 'Art. 6 Abs. 1 lit. b DSGVO, Art. 32 DSGVO',
    empfaenger: [],
  },
  nachweise: {
    zweck:
      'Nachweis der für die Tätigkeit vorgeschriebenen Qualifikationen, '
      + 'Belehrungen und Untersuchungen.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. c DSGVO i.V.m. §43 IfSG, §12 ArbSchG, §72a SGB VIII '
      + 'und ArbMedVV, §26 BDSG',
    empfaenger: ['Aufsichtsbehörden im Prüfungsfall', 'Unfallversicherungsträger'],
  },
  pfaendung: {
    zweck:
      'Erfüllung eines Pfändungs- und Überweisungsbeschlusses und Nachweis '
      + 'gegenüber dem Gläubiger.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. c DSGVO i.V.m. §§829, 835, 840, 850 ff. ZPO, §26 BDSG',
    empfaenger: ['Der jeweilige Gläubiger', 'Vollstreckungsgericht'],
  },
  kurzarbeit: {
    zweck:
      'Berechnung, Auszahlung und Abrechnung des Kurzarbeitergeldes gegenüber '
      + 'der Agentur für Arbeit.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. c DSGVO i.V.m. §§95 ff., 108, 320 SGB III, '
      + '§41 Abs. 1 EStG, §26 BDSG',
    empfaenger: [
      'Agentur für Arbeit (Leistungsantrag und Abrechnungsliste)',
      'Finanzamt über die Lohnsteuerbescheinigung (Progressionsvorbehalt)',
    ],
  },
  bav: {
    zweck:
      'Durchführung der Entgeltumwandlung zur betrieblichen Altersvorsorge '
      + 'und Nachweis der steuer- und beitragsrechtlichen Behandlung.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b DSGVO (Durchführung der Entgeltumwandlung) und '
      + 'lit. c i.V.m. §1a BetrAVG, §3 Nr. 63 EStG, §41 Abs. 1 EStG, '
      + '§1 Abs. 1 Satz 1 Nr. 9 SvEV, §26 BDSG',
    empfaenger: [
      'Die gewählte Versorgungseinrichtung',
      'Finanzamt und Rentenversicherung im Prüfungsfall',
    ],
  },
  belehrungsnachweis: {
    zweck:
      'Nachweis, dass die vorgeschriebenen Unterweisungen und Belehrungen '
      + 'durchgeführt wurden.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. c DSGVO i.V.m. §12 ArbSchG, §43 IfSG und DGUV '
      + 'Vorschrift 1; Aufbewahrung gestützt auf Art. 17 Abs. 3 lit. e DSGVO '
      + 'i.V.m. §195 BGB',
    empfaenger: ['Aufsichtsbehörden und Unfallversicherungsträger im Prüfungsfall'],
  },
  bem: {
    zweck:
      'Durchführung des betrieblichen Eingliederungsmanagements und Erhalt '
      + 'der Beschäftigungsfähigkeit.',
    rechtsgrundlage:
      'Art. 9 Abs. 2 lit. b DSGVO i.V.m. §167 Abs. 2 SGB IX, §26 Abs. 3 BDSG',
    empfaenger: [
      'Mit Einwilligung der betroffenen Person: Interessenvertretung, '
      + 'Betriebsarzt, Integrationsamt, Rehabilitationsträger',
    ],
  },
  bewerbungen: {
    zweck: 'Entscheidung über eine Bewerbung.',
    rechtsgrundlage: 'Art. 6 Abs. 1 lit. b DSGVO, §26 Abs. 1 BDSG',
    empfaenger: [],
  },
  protokolle: {
    zweck:
      'Nachweis des ordnungsgemäßen Umgangs mit Daten und Erkennung '
      + 'unbefugter Zugriffe.',
    rechtsgrundlage: 'Art. 5 Abs. 2, Art. 32 Abs. 1 DSGVO',
    empfaenger: ['Aufsichtsbehörde auf Verlangen'],
  },
  kita_zugriffe: {
    zweck:
      'Nachweis, dass die Daten der Kinder nur von Fachkräften im Dienst '
      + 'geöffnet werden, und Aufklärung eines Missbrauchs.',
    rechtsgrundlage:
      'Art. 32 Abs. 1, Art. 5 Abs. 2 DSGVO; §26 BDSG. Wo es einen Betriebsrat '
      + 'gibt, ist das Protokoll mitbestimmungspflichtig (§87 Abs. 1 Nr. 6 BetrVG).',
    empfaenger: [
      'Die Leitung der Einrichtung aus gegebenem Anlass',
      'Datenschutzbeauftragte(r)',
    ],
  },
  // §382 Die PIN, mit der sich eine Fachkraft am Gruppengerät ausweist.
  kita_pin: {
    zweck:
      'Ausweis der Fachkraft am Gruppengerät, damit jede Bestätigung an der '
      + 'Liste der Kinder ihren Namen trägt und nicht den des Geräts.',
    rechtsgrundlage: 'Art. 6 Abs. 1 lit. b DSGVO, Art. 32 Abs. 1 DSGVO; §26 BDSG',
    empfaenger: [],
  },
}

/**
 * §300 Zweck und Rechtsgrundlage der Verarbeitungen, die Kinder betreffen.
 *
 * Getrennt von den Zwecken oben, weil die Betroffenen andere sind und die
 * Rechtsgrundlage eine andere ist: nicht der Arbeitsvertrag, sondern der
 * Betreuungsvertrag — und für die Aufbewahrung §47 Abs. 2 SGB VIII.
 *
 * ZUM ABWESENHEITSGRUND
 * „Krank" ist ein Gesundheitsdatum (Art. 9 DSGVO). Das Programm verlangt
 * deshalb keinen Grund: Die Gruppe muss wissen, DASS ein Kind fehlt, nicht
 * warum. Wer trotzdem einen Grund erfasst, braucht dafür eine ausdrückliche
 * Einwilligung — das steht hier so im Verzeichnis, weil es eine Pflicht des
 * Trägers ist und keine Eigenschaft des Programms.
 */
const KINDER_ZWECKE: Record<string, {
  zweck: string; rechtsgrundlage: string; betroffene: string; empfaenger: string[]
}> = {
  anwesenheit: {
    zweck:
      'Erfüllung der Aufsichtspflicht — wer ist im Haus, wer wurde von wem '
      + 'abgeholt — und Aufzeichnung der Belegung der Einrichtung.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b DSGVO (Betreuungsvertrag); Art. 6 Abs. 1 lit. c DSGVO '
      + 'in Verbindung mit §47 Abs. 2 SGB VIII (Aufzeichnungen zur Belegung)',
    betroffene: 'Betreute Kinder',
    empfaenger: [
      'Die Fachkräfte der Gruppe während ihres Dienstes',
      'Die Leitung der Einrichtung',
      'Die Betriebserlaubnisbehörde auf Verlangen (§47 SGB VIII)',
    ],
  },
  abmeldungen: {
    zweck:
      'Planung des Tages und Unterscheidung zwischen abgemeldeten und '
      + 'unentschuldigt fehlenden Kindern.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b DSGVO (Betreuungsvertrag). Ein freiwillig genannter '
      + 'Grund kann ein Gesundheitsdatum sein; dafür ist eine ausdrückliche '
      + 'Einwilligung der Sorgeberechtigten nötig (Art. 9 Abs. 2 lit. a DSGVO).',
    betroffene: 'Betreute Kinder',
    empfaenger: [
      'Die Fachkräfte der Gruppe während ihres Dienstes',
      'Die Leitung der Einrichtung',
    ],
  },
  kontakte: {
    zweck:
      'Übergabe des Kindes nur an Berechtigte und Erreichbarkeit im Notfall.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b DSGVO (Betreuungsvertrag) für die Sorgeberechtigten; '
      + 'Art. 6 Abs. 1 lit. f DSGVO für Abholberechtigte und Notfallkontakte, die '
      + 'nicht Vertragspartner sind (berechtigtes Interesse an der sicheren Übergabe)',
    betroffene: 'Sorgeberechtigte, Abholberechtigte und Notfallkontakte',
    empfaenger: [
      'Die Fachkräfte der Gruppe während ihres Dienstes',
      'Die Leitung der Einrichtung',
    ],
  },
  stammdaten: {
    zweck: 'Durchführung der Betreuung: Zuordnung zur Gruppe und vereinbarte Zeiten.',
    rechtsgrundlage: 'Art. 6 Abs. 1 lit. b DSGVO (Betreuungsvertrag)',
    betroffene: 'Betreute Kinder',
    empfaenger: [
      'Die Fachkräfte der Gruppe während ihres Dienstes',
      'Die Leitung der Einrichtung',
    ],
  },
  zugriffe: {
    zweck:
      'Nachweis gegenüber den Sorgeberechtigten, wann die Daten ihres Kindes '
      + 'geöffnet wurden.',
    rechtsgrundlage: 'Art. 32 Abs. 1, Art. 5 Abs. 2 DSGVO',
    betroffene: 'Betreute Kinder',
    empfaenger: ['Die Leitung der Einrichtung aus gegebenem Anlass'],
  },
  meldungen: {
    zweck:
      'Erfüllung der Aufsichtspflicht: Ein Kind, das erwartet wird und weder '
      + 'ankommt noch abgemeldet ist, soll auffallen — der Gruppe und, wenn die '
      + 'Einrichtung das eingeschaltet hat, den Sorgeberechtigten.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b DSGVO (Betreuungsvertrag). Die Nachricht an die '
      + 'Sorgeberechtigten ist in der Voreinstellung ausgeschaltet; ob sie '
      + 'eingeschaltet wird, entscheidet die Einrichtung.',
    betroffene: 'Betreute Kinder und ihre Sorgeberechtigten',
    empfaenger: [
      'Die Fachkräfte der Gruppe während ihres Dienstes',
      'Die Leitung der Einrichtung',
      'Die Sorgeberechtigten mit Eltern-Zugang (nur wenn eingeschaltet)',
    ],
  },
  /*
   * §326 Die Notizen im Gruppenbuch. Betroffen sind zuerst die BESCHÄFTIGTEN:
   * An jeder Notiz steht, wer sie geschrieben hat. Kinder sollen darin nicht
   * vorkommen — das Verzeichnis sagt trotzdem, dass es geschehen kann, denn
   * ein freies Textfeld ist ein freies Textfeld.
   *
   * Die Rechtsgrundlage ist ein VORSCHLAG, wie beim Nachweis der Besetzung:
   * Ob das Gruppenbuch zu den Aufzeichnungen nach §47 Abs. 2 SGB VIII zählt
   * (dann lit. c) oder der Übergabe im Haus dient (dann lit. f), entscheidet
   * der Träger mit seinem Datenschutzbeauftragten.
   */
  /*
   * §328 Die freien Felder des Trägers. Die Rechtsgrundlage steht hier als
   * Rahmen — festgelegt wird sie JE FELD vom Träger, und für besondere
   * Kategorien verlangt das Programm sie (Einwilligung mit Tag oder die
   * Vorschrift). Was es nicht kann: beurteilen, ob sie trägt.
   */
  aktenfelder: {
    zweck:
      'Angaben, die der Träger für die Betreuung zusätzlich braucht und selbst '
      + 'festlegt (zum Beispiel Schwimmerlaubnis, Krankenkasse, Fotoerlaubnis).',
    rechtsgrundlage:
      'Je Feld vom Träger festzulegen. Für gewöhnliche Angaben Art. 6 Abs. 1 '
      + 'lit. b DSGVO (Betreuungsvertrag) oder lit. a (Einwilligung). Für '
      + 'besondere Kategorien — Gesundheit, Religion, Herkunft — Art. 9 Abs. 2 '
      + 'lit. a DSGVO (ausdrückliche Einwilligung der Sorgeberechtigten; das '
      + 'Programm verlangt zu jedem Eintrag deren Tag) oder eine gesetzliche '
      + 'Pflicht, die der Träger am Feld benennt (zum Beispiel § 20 Abs. 9 IfSG '
      + 'für den Nachweis des Masernschutzes)',
    betroffene: 'Betreute Kinder; mittelbar ihre Sorgeberechtigten',
    empfaenger: [
      'Die Leitung der Einrichtung',
      'Die Fachkräfte der Gruppe während ihres Dienstes — nur Felder, die der '
        + 'Träger für die Gruppe freigegeben hat',
    ],
  },
  /*
   * §351 Der feste Heimweg. Grundlage des einzelnen Eintrags ist, was die
   * Sorgeberechtigten der Einrichtung erklärt haben — die Leitung trägt es
   * ein. Ob diese Erklärung vorliegt und trägt, prüft das Programm nicht.
   */
  heimweg: {
    zweck:
      'Die Gruppe weiß, welches Kind an welchem Wochentag zu welcher Uhrzeit '
      + 'allein nach Hause geht oder abgeholt wird — damit kein Kind zu früh '
      + 'oder ohne Absprache losgeschickt wird.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b DSGVO (Betreuungsvertrag: die Übergabe am Ende '
      + 'der Betreuungszeit gehört zur Betreuung). Der einzelne Eintrag beruht '
      + 'auf der Erklärung der Sorgeberechtigten gegenüber der Einrichtung',
    betroffene: 'Betreute Kinder; mittelbar ihre Sorgeberechtigten',
    empfaenger: [
      'Die Leitung der Einrichtung',
      'Die Fachkräfte der Gruppe während ihres Dienstes — nur der Eintrag '
        + 'des heutigen Tages',
      'Die Sorgeberechtigten des Kindes in ihrer App (nur lesend)',
    ],
  },
  /*
   * §390 Der Chip. Die Zuordnung ist ein Schlüssel und kein Datum ÜBER das
   * Kind — aber sie zeigt auf ein bestimmtes Kind, also ist sie eines. Ob ein
   * Kind einen Chip bekommt, vereinbart die Einrichtung mit den
   * Sorgeberechtigten; das Programm prüft diese Vereinbarung nicht.
   */
  chip: {
    zweck:
      'Ein Kind, das allein kommt, meldet sich mit seinem Chip in der Gruppe '
      + 'selbst an und ab — ohne das Telefon der Eltern. Die Zuordnung sagt, '
      + 'welcher Chip zu welchem Kind gehört.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b DSGVO (Betreuungsvertrag: die Erfassung der '
      + 'Anwesenheit gehört zur Betreuung). Ob ein Kind einen Chip bekommt, '
      + 'vereinbart die Einrichtung mit den Sorgeberechtigten',
    betroffene: 'Betreute Kinder',
    empfaenger: [
      'Die Leitung der Einrichtung — sie sieht, ob ein Kind einen Chip hat, '
        + 'seit wann, und auf welche vier Zeichen seine Nummer endet; die Nummer '
        + 'selbst ist nicht gespeichert',
    ],
  },
  /*
   * §394 Vorfälle und Erste Hilfe — das Verbandbuch. Gesundheitsdaten
   * (Art. 9 DSGVO), verarbeitet, weil die Einrichtung es MUSS: Die Grundlage
   * ist die Pflicht zur Aufzeichnung, nicht eine Einwilligung. Welche
   * Ausnahme des Art. 9 Abs. 2 sie trägt, ist eine Frage an den Träger — sie
   * steht in `dsgvo-fristenpruefung.ts`.
   */
  vorfaelle: {
    zweck:
      'Festhalten, wenn einem Kind in der Einrichtung Erste Hilfe geleistet '
      + 'wurde: was geschah, welche Verletzung zu sehen war, wie geholfen '
      + 'wurde und ob eine ärztliche Behandlung nötig war — als Nachweis '
      + 'gegenüber der Unfallversicherung, falls sich später Folgen zeigen, '
      + 'und damit die Gruppe am selben Tag Bescheid weiß.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. c DSGVO in Verbindung mit § 24 Abs. 6 DGUV '
      + 'Vorschrift 1 (Aufzeichnung jeder Erste-Hilfe-Leistung, fünf Jahre). '
      + 'Für die Gesundheitsdaten darin eine Ausnahme nach Art. 9 Abs. 2 '
      + 'DSGVO — welche, legt der Träger mit seinem Datenschutzbeauftragten fest',
    betroffene: 'Betreute Kinder; Beschäftigte und andere, die als Ersthelfer oder Zeugen genannt sind',
    empfaenger: [
      'Die Leitung der Einrichtung und der Träger — alle Einträge zu den Kindern ihrer Häuser',
      'Die Fachkräfte der Gruppe während ihres Dienstes — die Einträge von '
        + 'heute und, bis zu sieben Tage zurück, die, bei denen noch nicht '
        + 'festgehalten ist, dass die Eltern informiert sind',
      'Die Unfallversicherung, wenn sie nach einem Vorfall fragt — die '
        + 'Einrichtung gibt ihr den Eintrag dann selbst weiter, das Programm '
        + 'übermittelt nichts',
    ],
  },
  /*
   * §356 Die Erklärungen der Eltern zum Heimweg. Bis hierher lag der Nachweis
   * auf Papier beim Träger; reichen die Eltern im Elternbereich ein, liegt er
   * hier. Zwei Zwecke, deshalb zwei Grundlagen: das Einreichen und Übernehmen
   * gehört zur Betreuung, das AUFBEWAHREN danach dient dem Nachweis. Ob die
   * zweite Grundlage trägt und wie lange, ist eine Frage an den Träger — sie
   * steht in `dsgvo-fristenpruefung.ts`.
   */
  erklaerungen: {
    zweck:
      'Sorgeberechtigte erklären der Einrichtung, an welchen Wochentagen ihr '
      + 'Kind zu welcher Uhrzeit allein nach Hause geht oder abgeholt wird; '
      + 'die Einrichtung übernimmt die Erklärung oder lehnt sie ab. Danach: '
      + 'nachweisen können, was erklärt wurde, von wem und wann.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b DSGVO (Betreuungsvertrag: die Übergabe am Ende '
      + 'der Betreuungszeit gehört zur Betreuung). Für das Aufbewahren einer '
      + 'übernommenen Erklärung Art. 6 Abs. 1 lit. f DSGVO (berechtigtes '
      + 'Interesse der Einrichtung, belegen zu können, dass ein Kind allein '
      + 'gehen durfte)',
    betroffene: 'Betreute Kinder und ihre Sorgeberechtigten; im Hinweis eines Tages genannte Dritte',
    empfaenger: [
      'Die Leitung der Einrichtung',
      'Die Sorgeberechtigten des Kindes in ihrer App — auch die Erklärung '
        + 'des jeweils anderen',
    ],
  },
  /*
   * §366 Die Antworten auf Einwilligungen. Hier steht nur das FÜHREN der
   * Antworten — die Verarbeitung, IN die eingewilligt wird (Fotos aufhängen
   * etwa), ist eine eigene Tätigkeit des Trägers und gehört in dessen
   * Verzeichnis, nicht in dieses. Empfänger sind Leitung und Eltern — und
   * seit §369 die Fachkräfte der Gruppe, aber nur für Themen, die die Leitung
   * dafür freigibt, und nur mit einem Ja oder Nein je Kind.
   */
  einwilligungen: {
    zweck:
      'Die Einrichtung fragt Sorgeberechtigte nach ihrer Einwilligung zu '
      + 'einem Thema, das sie selbst festlegt (zum Beispiel Fotos im '
      + 'Gruppenraum); Sorgeberechtigte willigen ein, willigen nicht ein oder '
      + 'widerrufen. Danach: nachweisen können, was erklärt wurde, von wem '
      + 'und wann.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse der Einrichtung, '
      + 'belegen zu können, was Sorgeberechtigte erlaubt und was sie nicht '
      + 'erlaubt haben); soweit ein Thema eine Verarbeitung personenbezogener '
      + 'Daten betrifft, Art. 6 Abs. 1 lit. c DSGVO in Verbindung mit Art. 7 '
      + 'Abs. 1 DSGVO (die Einwilligung muss sich nachweisen lassen)',
    betroffene: 'Betreute Kinder und ihre Sorgeberechtigten',
    empfaenger: [
      'Die Leitung der Einrichtung',
      'Die Sorgeberechtigten des Kindes in ihrer App — auch die Antwort '
        + 'des jeweils anderen',
      'Die Fachkräfte der Gruppe während ihres Dienstes — nur zu Themen, die '
        + 'die Leitung dafür freigibt, und nur, ob für ein Kind eingewilligt ist '
        + '(nicht, wer geantwortet hat oder wann); jedes Öffnen steht im '
        + 'Zugriffsprotokoll',
    ],
  },
  /*
   * §375 Die Geräte, auf denen Eltern Mitteilungen eingeschaltet haben.
   * Betroffen sind die Sorgeberechtigten, nicht die Kinder — die Tätigkeit
   * steht trotzdem hier, weil sie nur mit dem Eltern-Zugang der Kita-Edition
   * entsteht und mit dem letzten Kind des Zugangs endet. Der Empfänger, auf
   * den es ankommt, ist der Mitteilungsdienst des Browsers.
   */
  geraete: {
    zweck:
      'Sorgeberechtigte, die das auf einem Gerät selbst eingeschaltet haben, '
      + 'bekommen dort einen kurzen Hinweis des Eltern-Zugangs angezeigt; die '
      + 'E-Mails gehen unabhängig davon weiter. Gespeichert wird je Gerät die '
      + 'Adresse beim Mitteilungsdienst des Browsers und die Schlüssel, mit '
      + 'denen nur dieses Gerät den Inhalt lesen kann.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. a DSGVO (Einwilligung: Die sorgeberechtigte Person '
      + 'schaltet die Mitteilungen je Gerät selbst ein und kann sie jederzeit '
      + 'wieder ausschalten)',
    betroffene: 'Sorgeberechtigte mit Eltern-Zugang',
    empfaenger: [
      'Der Mitteilungsdienst des Browsers auf dem Gerät (je nach Browser '
        + 'Google, Mozilla, Apple oder Microsoft) — er erfährt, dass und wann '
        + 'eine Mitteilung an das Gerät geht, nicht ihren Inhalt',
      'Die Leitung der Einrichtung nur in der Auskunft zu einem Kind, und '
        + 'dort nur, seit wann ein Gerät eingeschaltet ist',
    ],
  },
  gruppenbuch: {
    zweck:
      'Übergabe innerhalb der Gruppe und Aufzeichnung über den Betrieb der '
      + 'Einrichtung: was an einem Tag in der Gruppe war.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einer geordneten '
      + 'Übergabe); soweit das Gruppenbuch zu den Aufzeichnungen über den '
      + 'Betrieb der Einrichtung zählt, Art. 6 Abs. 1 lit. c DSGVO in Verbindung '
      + 'mit §47 Abs. 2 SGB VIII',
    betroffene:
      'Beschäftigte (als Verfasser der Notizen). Kinder und Dritte nur, wenn '
      + 'eine Notiz sie entgegen der Regel nennt — das Programm fragt nach, wenn '
      + 'der Nachname eines Kindes der Gruppe im Text steht.',
    empfaenger: [
      'Die Fachkräfte der Gruppe während ihres Dienstes (vierzehn Tage zurück)',
      'Die Leitung der Einrichtung',
    ],
  },
  /*
   * §346 Die Termine der Einrichtung. Kein Datum eines Kindes — betroffen ist,
   * wer den Termin angelegt und geändert hat.
   */
  termine: {
    zweck:
      'Ankündigung von Terminen des Hauses oder einzelner Gruppen an das Team '
      + 'und an die Sorgeberechtigten: Elternabende, Feste, Ausflüge, AGs.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b DSGVO (Betreuungsvertrag — die Einrichtung '
      + 'unterrichtet die Sorgeberechtigten über den Betrieb) und Art. 6 Abs. 1 '
      + 'lit. f DSGVO (berechtigtes Interesse an der Organisation des Betriebs)',
    betroffene:
      'Beschäftigte (wer den Termin angelegt und zuletzt geändert hat). Kinder '
      + 'und Dritte nur, wenn ein Termin sie entgegen der Regel nennt — das '
      + 'Programm fragt nach, wenn der Nachname eines Kindes des Hauses im Text '
      + 'steht.',
    empfaenger: [
      'Die Leitung der Einrichtung',
      'Die Fachkräfte des Hauses',
      'Die Sorgeberechtigten der Kinder des Hauses oder der genannten Gruppen — '
        + 'nur Termine, die die Leitung für Eltern freigegeben hat',
    ],
  },
  /*
   * §348 Die Abstimmungen. Die Fragen sind eine Mitteilung der Einrichtung wie
   * ein Termin; die Antworten sind Angaben je Kind — betroffen sind das Kind
   * und die Sorgeberechtigten, die für es antworten.
   */
  abstimmungen: {
    zweck:
      'Organisation des Betriebs der Einrichtung: Die Leitung fragt die '
      + 'Sorgeberechtigten eines Hauses oder einzelner Gruppen etwas zum '
      + 'Ankreuzen — wer zu einem Fest kommt, welcher Tag für den Elternabend '
      + 'passt — und sieht je Kind, was geantwortet wurde.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b DSGVO (Betreuungsvertrag — Abstimmung des '
      + 'Betriebs mit den Sorgeberechtigten) und Art. 6 Abs. 1 lit. f DSGVO '
      + '(berechtigtes Interesse an der Planung). Die Teilnahme ist freiwillig; '
      + 'gefragt wird zum Ankreuzen, nicht in freiem Text, und nicht nach '
      + 'besonderen Kategorien (Art. 9 DSGVO).',
    betroffene:
      'Kinder der Einrichtung und ihre Sorgeberechtigten (die Antwort je Kind); '
      + 'Beschäftigte (wer die Abstimmung angelegt und zuletzt geändert hat, '
      + 'und wer eine Antwort für Eltern eingetragen hat).',
    empfaenger: [
      'Die Leitung der Einrichtung — Fragen und Antworten',
      'Die Sorgeberechtigten des Kindes — die Fragen und die Antwort für das eigene Kind, '
        + 'nichts über andere Kinder',
    ],
  },
  /*
   * §353 Wer an einem Termin teilnimmt. Anders als der Termin selbst ist das
   * ein Datum des Kindes. Grundlage des einzelnen Eintrags ist, was die
   * Sorgeberechtigten der Einrichtung erklärt haben (die Anmeldung zur AG) —
   * die Leitung trägt es ein. Ob diese Erklärung vorliegt, prüft das Programm
   * nicht.
   */
  teilnahmen: {
    zweck:
      'Die Einrichtung führt zu einem Termin, der nicht alle betrifft (eine '
      + 'AG, ein Ausflug für einen Teil der Kinder), welche Kinder teilnehmen — '
      + 'damit die Gruppe weiß, wen sie wohin schickt, und die '
      + 'Sorgeberechtigten sehen, dass ihr Kind dabei ist.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b DSGVO (Betreuungsvertrag: Angebote der '
      + 'Einrichtung während der Betreuungszeit). Der einzelne Eintrag beruht '
      + 'auf der Erklärung der Sorgeberechtigten gegenüber der Einrichtung',
    betroffene: 'Betreute Kinder; mittelbar ihre Sorgeberechtigten',
    empfaenger: [
      'Die Leitung der Einrichtung — die ganze Liste eines Termins',
      'Die Fachkräfte der Gruppe während ihres Dienstes — nur die Kinder '
        + 'ihrer Gruppe, und nur für den heutigen Tag',
      'Die Sorgeberechtigten des Kindes in ihrer App — dass ihr eigenes Kind '
        + 'teilnimmt, nichts über andere Kinder',
    ],
  },
  elternzugang: {
    zweck:
      'Sorgeberechtigte melden die Anwesenheit ihres Kindes selbst, tragen '
      + 'Abwesenheiten ein und benennen Abholberechtigte.',
    rechtsgrundlage:
      'Art. 6 Abs. 1 lit. b DSGVO (Betreuungsvertrag). Der Zugang ist '
      + 'freiwillig — wer ihn nicht nutzt, wird von der Einrichtung betreut wie '
      + 'bisher.',
    betroffene: 'Sorgeberechtigte',
    empfaenger: ['Die Leitung der Einrichtung (sieht, ob ein Zugang besteht)'],
  },
}

function alsKinderTaetigkeit(d: KinderDatenart): Taetigkeit {
  const z = KINDER_ZWECKE[d.id]
  return {
    // Eigener Namensraum: `zugriffe` und `kita_zugriffe` sind dieselbe
    // Tabelle von zwei Seiten, und im Verzeichnis stehen beide Zeilen.
    id: `kind_${d.id}`,
    bezeichnung: `Kinder — ${d.bezeichnung}`,
    zweck: z?.zweck ?? '—',
    rechtsgrundlage: z?.rechtsgrundlage ?? '—',
    betroffene: z?.betroffene ?? 'Betreute Kinder',
    daten: d.beschreibung,
    empfaenger: z?.empfaenger ?? [],
    loeschung: d.grundlage ? `${d.wann} (${d.grundlage})` : d.wann,
  }
}

function alsTaetigkeit(d: Datenart): Taetigkeit {
  const z = ZWECKE[d.id]
  return {
    id: d.id,
    bezeichnung: d.bezeichnung,
    zweck: z?.zweck ?? '—',
    rechtsgrundlage: z?.rechtsgrundlage ?? '—',
    betroffene:
      d.id === 'bewerbungen' ? 'Bewerberinnen und Bewerber' : 'Beschäftigte',
    daten: d.beschreibung,
    empfaenger: z?.empfaenger ?? [],
    loeschung: d.fristJahre > 0
      ? `${BEHANDLUNG_TEXT[d.behandlung]} — ${d.fristJahre} Jahre `
        + `(${d.grundlage ?? 'ohne Angabe'})`
      : BEHANDLUNG_TEXT[d.behandlung],
  }
}

/**
 * §324/§325 In der Kita-Edition haben die Arbeitszeiten einen zweiten Zweck.
 *
 * Der Rückblick auf die Besetzung wertet aus, wer wann eingestempelt war —
 * je Gruppe und Tag, als Zahl. Das ist nicht die Lohnabrechnung und nicht das
 * Arbeitszeitgesetz, sondern ein eigener Zweck, und er gehört ins Verzeichnis
 * des Trägers: Ein Verzeichnis, das eine Auswertung verschweigt, ist falsch.
 *
 * Die Rechtsgrundlage ist ein VORSCHLAG. Ob der Nachweis der Besetzung eine
 * Pflicht ist (dann lit. c) oder ein berechtigtes Interesse des Trägers,
 * entscheidet der Träger mit seinem Datenschutzbeauftragten; genannt ist die
 * vorsichtigere Lesart.
 */
function mitBesetzungsnachweis(t: Taetigkeit): Taetigkeit {
  return {
    ...t,
    zweck: t.zweck
      + ' In der Kita-Edition außerdem: Nachweis, an welchen Tagen in einer '
      + 'Gruppe so viele Kräfte anwesend waren, wie die anwesenden Kinder nach '
      + 'der Besetzungsregel des Trägers gebraucht haben — ausgewertet und '
      + 'aufbewahrt als Zahl je Gruppe und Tag, ohne Namen.',
    rechtsgrundlage: t.rechtsgrundlage
      + '; für den Nachweis der Besetzung: Art. 6 Abs. 1 lit. f DSGVO '
      + '(Nachweis der personellen Voraussetzungen gegenüber der '
      + 'Aufsichtsbehörde, vgl. §47 Abs. 2 SGB VIII). Wo es einen Betriebsrat '
      + 'gibt, ist die Auswertung mitbestimmungspflichtig (§87 Abs. 1 Nr. 6 BetrVG).',
  }
}

export interface VerzeichnisAbs1 {
  stand: string
  verantwortlicher: {
    name: string
    anschrift: string | null
    kontakt: string | null
  }
  auftragsverarbeiter: string
  taetigkeiten: Taetigkeit[]
  /** Hinweis auf die TOM des Auftragsverarbeiters */
  massnahmen: string
  /** Was der Kunde selbst noch ergänzen muss */
  ergaenzen: string[]
}

/**
 * Das Verzeichnis des Kunden — erzeugt, nicht abgetippt.
 *
 * Es ist bewusst ein ENTWURF und sagt das auch: Der Betrieb verarbeitet
 * Personendaten auch außerhalb dieses Programms — Bewerbungen auf Papier, eine
 * Videoanlage am Eingang, die Telefonliste im Flur. Was hier steht, ist der
 * Teil, den wir kennen. Ein erzeugtes Verzeichnis, das sich für vollständig
 * ausgibt, wäre schlimmer als keines.
 */
export function verzeichnisFuerKunden(
  betrieb: {
    name: string; anschrift?: string | null; kontakt?: string | null
    /** §300 Mit der Kita-Edition kommen die Verarbeitungen der Kinderdaten dazu. */
    kitaEdition?: boolean
  },
  heute = new Date(),
): VerzeichnisAbs1 {
  const kita = betrieb.kitaEdition === true
  return {
    stand: heute.toISOString().slice(0, 10),
    verantwortlicher: {
      name: betrieb.name,
      anschrift: betrieb.anschrift ?? null,
      kontakt: betrieb.kontakt ?? null,
    },
    auftragsverarbeiter: anbieter().name,
    taetigkeiten: [
      ...datenartenFuer({ kita }).map(alsTaetigkeit)
        .map(t => (kita && t.id === 'zeiterfassung' ? mitBesetzungsnachweis(t) : t)),
      ...(kita ? KINDER_DATENARTEN.map(alsKinderTaetigkeit) : []),
    ],
    massnahmen:
      'Die technischen und organisatorischen Maßnahmen des '
      + 'Auftragsverarbeiters sind als Anlage beigefügt (Art. 32 DSGVO).',
    ergaenzen: [
      ...(betrieb.anschrift ? [] : ['Anschrift des Verantwortlichen']),
      ...(betrieb.kontakt ? [] : ['Kontaktadresse für Betroffene']),
      'Datenschutzbeauftragter, soweit nach §38 BDSG erforderlich (in der '
      + 'Regel ab zwanzig Personen mit ständiger automatisierter Verarbeitung)',
      'Verarbeitungen außerhalb dieses Programms — etwa Bewerbungen auf '
      + 'Papier, Videoüberwachung, Besucherlisten, Telefonverzeichnisse',
      'Weitere Empfänger, die nur der Betrieb kennt — Berufsgenossenschaft, '
      + 'Betriebsarzt, Zeitarbeitsfirmen',
    ],
  }
}

/** Die Zeilen ohne Zweck — dort ist das Verzeichnis noch unvollständig. */
export function taetigkeitenOhneZweck(): string[] {
  return [
    ...DATENARTEN.filter(d => !ZWECKE[d.id]).map(d => d.id),
    ...KINDER_DATENARTEN.filter(d => !KINDER_ZWECKE[d.id]).map(d => `kind_${d.id}`),
  ]
}
