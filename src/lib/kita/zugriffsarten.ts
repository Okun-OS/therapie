/**
 * §327 Was im Zugriffsprotokoll stehen kann — an EINER Stelle, mit den Worten
 * für die Leitung (Seite „Fristen und Zugriffe") und für die Eltern (Auskunft
 * nach Art. 15 DSGVO).
 *
 * WAS HIER VORHER WAR, UND WARUM ES FALSCH WAR
 * Die Arten standen als Aufzählung in `zugriffFesthalten`, die Worte für die
 * Leitung in `KitaFristen.tsx` — und für die Eltern nirgends. In der Auskunft
 * stand „Art des Zugriffs: kontakte": das Kennwort aus der Datenbank, in einem
 * Blatt, das an Eltern geht. Aufgefallen, als mit dem Verlauf (§327) ein
 * weiteres Kennwort dazukam, das dort genauso gestanden hätte.
 *
 * Die Art ist jetzt der Schlüssel dieser Tabelle. Wer eine neue festhalten
 * will, trägt sie hier ein — mit beiden Texten —, sonst übersetzt TypeScript
 * den Aufruf von `zugriffFesthalten` nicht.
 */
export const ZUGRIFFSARTEN = {
  liste: {
    leitung: 'Gruppenliste geöffnet',
    eltern: 'Die Tagesliste der Gruppe wurde geöffnet',
  },
  notausgang: {
    leitung: 'über den Notausgang geöffnet',
    eltern: 'Die Daten Ihres Kindes wurden außerhalb eines Dienstes geöffnet (Zugang für den Notfall)',
  },
  /*
   * §328 „Akte oder Kontakte" — auch für die Leitung. Hier stand „Kontakte eines Kindes geöffnet", und das
   * sagte zu wenig: Unter dieser Art wird auch festgehalten, wenn die Leitung die ganze AKTE öffnet, und seit
   * §328 kommen mit den Kontakten die Angaben mit, die der Träger für die Gruppe freigegeben hat (eine
   * Allergie zum Beispiel). Ein Protokoll, das „Kontakte" sagt, wo mehr geöffnet wurde, beruhigt an der
   * falschen Stelle. Den Eltern stand es schon richtig da.
   */
  kontakte: {
    leitung: 'Akte oder Kontakte eines Kindes geöffnet',
    eltern: 'Die Akte oder die Kontakte Ihres Kindes wurden geöffnet',
  },
  uebersicht: {
    leitung: 'Übersicht der Leitung geöffnet',
    eltern: 'Die Übersicht der Leitung wurde geöffnet',
  },
  gruppenbuch: {
    leitung: 'Gruppenbuch geöffnet',
    eltern: 'Das Gruppenbuch der Gruppe wurde geöffnet',
  },
  auskunft: {
    leitung: 'Auskunft erstellt',
    eltern: 'Eine Auskunft wie diese wurde erstellt',
  },
  verlauf: {
    leitung: 'Anwesenheit eines Kindes geöffnet',
    eltern: 'Die Anwesenheit Ihres Kindes wurde Tag für Tag angesehen',
  },
  abgleich: {
    leitung: 'Abgleich mit den Betreuungszeiten geöffnet',
    eltern: 'Der Abgleich der Anwesenheit mit den Betreuungszeiten wurde geöffnet',
  },
  // §348 Die Antworten einer Abstimmung — eine Liste mit Kindern wie die anderen.
  abstimmung: {
    leitung: 'Antworten einer Abstimmung geöffnet',
    eltern: 'Die Antworten einer Abstimmung wurden geöffnet',
  },
  // §353 Wer an einem Termin teilnimmt — die Liste der AG, mit den Kindern des Hauses zum Ankreuzen.
  teilnahme: {
    leitung: 'Teilnehmerliste eines Termins geöffnet',
    eltern: 'Die Teilnehmerliste eines Termins wurde geöffnet',
  },
  // §366 Wer zu einem Thema eingewilligt hat — die Kinder des Hauses mit dem Stand und den Namen der Eltern.
  einwilligung: {
    leitung: 'Antworten zu einer Einwilligung geöffnet',
    eltern: 'Die Antworten zu einer Einwilligung wurden geöffnet',
  },
  // §369 Ob für die Kinder einer Gruppe eingewilligt ist — Ja oder Nein je Kind, ohne die Namen der Eltern.
  einwilligungsstand: {
    leitung: 'Stand der Einwilligungen einer Gruppe geöffnet',
    eltern: 'In der Gruppe wurde nachgesehen, wozu für die Kinder eingewilligt ist',
  },
  // §394 Aufzeichnungen über Erste Hilfe — die eines Kindes (Leitung) oder die der Gruppe von heute.
  vorfaelle: {
    leitung: 'Aufzeichnungen über Erste Hilfe geöffnet',
    eltern: 'Die Aufzeichnungen über Erste Hilfe wurden geöffnet',
  },
  /*
   * §398 Das Verbandbuch eines HAUSES für ein Jahr — eine eigene Art und nicht „vorfaelle": Dort steht die Gruppe
   * oder das Kind dabei, hier keines von beiden, und eine Zeile „Aufzeichnungen über Erste Hilfe geöffnet" ohne
   * beides ließe offen, ob einer oder alle Einträge eines Jahres gelesen wurden.
   */
  verbandbuch: {
    leitung: 'Verbandbuch eines Hauses geöffnet (alle Einträge eines Jahres)',
    eltern: 'Das Verbandbuch des Hauses für ein Jahr wurde geöffnet',
  },
} as const satisfies Record<string, { leitung: string; eltern: string }>

export type Zugriffsart = keyof typeof ZUGRIFFSARTEN

const eintrag = (art: string) => (ZUGRIFFSARTEN as Record<string, { leitung: string; eltern: string } | undefined>)[art]

/** Die Art eines Zugriffs in den Worten der Leitung. Eine unbekannte bleibt stehen, wie sie ist — lieber ein Kennwort als nichts. */
export const zugriffFuerLeitung = (art: string): string => eintrag(art)?.leitung ?? art

/** Die Art eines Zugriffs in den Worten der Eltern. */
export const zugriffFuerEltern = (art: string): string => eintrag(art)?.eltern ?? art
