import { sendEmail, sendEmails, type SendEmailOptions } from '../email'
import type { Hinweisart } from './elternpush'
import { hinweisAnEltern } from './elternpushdaten'

/**
 * §378 Der eine Weg an Eltern: die E-Mail — und der Hinweis aufs Telefon an
 * GENAU dieselben Konten.
 *
 * §1 WARUM EIN WEG
 * Wer zu einem Kind eine E-Mail bekommt, ist an neun Stellen ausgerechnet:
 * bestätigte Sorgeberechtigte mit Zugang, ohne den, der gerade selbst
 * gehandelt hat, nur die, deren Kind es betrifft. Stünde der Hinweis aufs
 * Telefon daneben als eigener Aufruf mit eigener Liste, wären es achtzehn
 * Stellen, an denen zwei Listen auseinanderlaufen können — und einen Hinweis
 * am falschen Telefon bemerkt niemand, der ihn nicht bekommt. Hier gibt es
 * die Liste EINMAL: Die Funktion nimmt die Konten, schreibt jedem und schickt
 * den Hinweis an dieselben.
 *
 * §2 WAS NICHT ZURÜCKKOMMT
 * Wie viele Geräte den Hinweis bekommen haben. Wer eine Nachricht auslöst —
 * die Leitung mit einem Termin, ein Elternteil mit einer Erklärung —, soll
 * nicht erfahren, ob der andere Mitteilungen eingeschaltet hat. Deshalb
 * steht die Zahl in keinem Ergebnis dieser Datei, und damit in keiner
 * Antwort und in keinem Protokoll.
 *
 * §3 WORAUF NIEMAND WARTET
 * Auf den Hinweis. Er geht los, und die Funktion kehrt zurück, sobald die
 * E-Mails übergeben sind. Ein Push-Dienst, der nicht antwortet, hält sonst
 * auf, was gar nichts mit ihm zu tun hat: „Nicht erschienen" wird geprüft,
 * während eine Fachkraft ihre Gruppenliste öffnet — bei zehn fehlenden
 * Kindern und einem Dienst, der schweigt, wartete sie fast eine Minute auf
 * ihre Liste. Die erste Fassung dieser Datei wartete; gefunden beim
 * Durchlesen vor dem Einchecken, nicht im Betrieb.
 *
 * Das verlässt sich auf einen Server, der nach der Antwort weiterläuft — so
 * läuft die Anlage (`next start`). Auf einer Plattform, die den Prozess mit
 * der Antwort anhält, ginge der Hinweis verloren; die E-Mail nicht, auf sie
 * wird gewartet.
 *
 * Der Hinweis fängt seinen Fehler selbst (es wartet ja niemand, der ihn
 * fangen könnte), und eine E-Mail, die scheitert, hält weder die anderen
 * E-Mails noch den Hinweis auf.
 *
 * §4 WAS NICHT HIER DURCHGEHT
 * Die Einladung zum Zugang: Wer sie bekommt, hat noch kein Konto und kein
 * Gerät. Und alles an die Leitung und an die Gruppe — das sind andere Wege
 * (`leitungKonten`, `sendPushToEmployee`).
 */

export interface Brief { subject: string; text: string; options?: SendEmailOptions }

type Einzeln = (to: string, subject: string, text: string, options?: SendEmailOptions) => Promise<unknown>
type Gesammelt = (liste: ({ to: string } & Brief)[]) => Promise<number>
type Hinweisweg = (userIds: readonly string[], art: Hinweisart) => Promise<number>

/** Für die Modultests: Wege, die nichts anfassen. Im Betrieb übergibt sie niemand. */
export interface Wege { einzeln?: Einzeln; gesammelt?: Gesammelt; hinweis?: Hinweisweg }

/** Den Hinweis losschicken, ohne auf ihn zu warten (§3). */
function hinweisLos(weg: Hinweisweg, userIds: string[], art: Hinweisart): void {
  try {
    void weg(userIds, art).catch(() => 0)
  } catch {
    // Ein Weg, der schon beim Aufruf wirft: Auch das hält keine E-Mail auf.
  }
}

/**
 * Jedem Konto seine E-Mail, jede für sich — und der Hinweis an dieselben.
 *
 * Für die Nachrichten, die sofort hinausmüssen und an wenige gehen (eine
 * Abholperson, der Heimweg, „nicht erschienen"). Scheitert eine E-Mail,
 * gehen die anderen trotzdem.
 */
export async function postAnEltern<K extends { id: string; email: string }>(
  konten: readonly K[], art: Hinweisart, brief: (konto: K) => Brief, mit: Wege = {},
): Promise<void> {
  if (konten.length === 0) return
  const einzeln = mit.einzeln ?? sendEmail
  const hinweis = mit.hinweis ?? hinweisAnEltern
  hinweisLos(hinweis, konten.map(k => k.id), art)
  await Promise.all(konten.map(k => {
    const b = brief(k)
    return einzeln(k.email, b.subject, b.text, b.options).catch(() => undefined)
  }))
}

/**
 * Dasselbe als Stapel — für die Nachrichten an ein ganzes Haus (ein Termin,
 * eine Abstimmung, eine Teilnehmerliste). Zurück kommt, wie viele E-MAILS
 * der Versanddienst angenommen hat; das liest die Leitung (§2).
 */
export async function sammelpostAnEltern<K extends { userId: string; email: string }>(
  konten: readonly K[], art: Hinweisart, brief: (konto: K) => Brief, mit: Wege = {},
): Promise<number> {
  if (konten.length === 0) return 0
  const gesammelt = mit.gesammelt ?? sendEmails
  const hinweis = mit.hinweis ?? hinweisAnEltern
  hinweisLos(hinweis, konten.map(k => k.userId), art)
  return gesammelt(konten.map(k => ({ to: k.email, ...brief(k) })))
}
