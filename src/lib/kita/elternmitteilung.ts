/**
 * §379 Mitteilungen aufs Telefon der Eltern — was die Seite zeigt.
 *
 * Ohne Browser, ohne Netz: Aus dem, was der Server sagt, und dem, was das
 * Gerät in der Hand kann, wird hier EINE Sicht, und nur sie zeichnet die
 * Seite (`ElternMitteilungen.tsx`). So lässt sich jeder Zustand prüfen, ohne
 * ein Telefon zu haben — auch die, die sich an keinem Prüfstand herstellen
 * lassen (ein iPhone, eine gesperrte Erlaubnis).
 *
 * §1 FÜNF ZUSTÄNDE, UND IHRE REIHENFOLGE
 *
 *   an                   dieses Gerät steht beim Server
 *   nicht_eingerichtet   dem Server fehlt das Schlüsselpaar — niemand kann einschalten
 *   kann_nicht           der Browser kann es nicht (iPhone im Browser, verpackte App, alter Browser)
 *   gesperrt             der Mensch hat dem Browser Mitteilungen für diese Seite verboten
 *   aus                  es ginge — eingeschaltet ist es nicht
 *
 * „an" steht vorn: Ein Gerät, das beim Server steht, muss sich AUSSCHALTEN
 * lassen, was immer sonst gilt — auch wenn der Server seine Schlüssel
 * verloren hat oder die Erlaubnis inzwischen entzogen ist.
 *
 * §2 EINE EINLADUNG, EINE KARTE
 * Oben auf „Meine Kinder" steht eine Einladung — nur im Zustand „aus", und
 * nur, bis jemand „Nicht jetzt" tippt oder die Mitteilungen selbst wieder
 * ausschaltet. Unten steht die Karte mit allem: dem Stand, den Knöpfen, den
 * anderen Geräten. Die Karte fehlt nur, wenn es nichts zu sagen und nichts
 * zu tun gibt: Der Server ist nicht eingerichtet und kein Gerät steht da.
 * (So sieht die Seite in jeder Umgebung ohne Schlüssel aus wie vor §379.)
 *
 * §3 WAS HIER NICHT STEHT
 * Der Name eines Geräts. Das Programm kennt keinen (siehe `elternpush.ts`,
 * §4): Es gibt „dieses Gerät" und „ein anderes Gerät", je mit dem Tag, an
 * dem es eingeschaltet wurde.
 */

export interface Geraetzeile {
  /** Der Anfang der Prüfsumme der Adresse — daran erkennt die Seite „dieses Gerät". */
  kennung: string
  /** Seit wann, als Zeitpunkt in Weltzeit (so kommt er vom Server). */
  seit: string
}

/** Was `GET /api/eltern/push` sagt. */
export interface Serverlage {
  eingerichtet: boolean
  /** Der öffentliche Schlüssel des Servers — mit ihm meldet der Browser sich beim Mitteilungsdienst an. */
  schluessel: string | null
  hoechstens: number
  geraete: Geraetzeile[]
}

/** Was die Seite über das Gerät in der Hand weiß — alles, was nicht vom Server kommt. */
export interface Geraetelage {
  /** Der Browser kennt Service Worker, Push und Mitteilungen, und sein Service Worker ist da. */
  kann: boolean
  /** iPhone oder iPad, und die Seite läuft NICHT vom Home-Bildschirm. */
  iosImBrowser: boolean
  /** Die verpackte App: Dort gibt es Mitteilungen für Eltern nicht. */
  inApp: boolean
  erlaubnis: 'default' | 'granted' | 'denied'
  /** Die Kennung der Anmeldung dieses Browsers beim Mitteilungsdienst — oder keine. */
  eigeneKennung: string | null
}

export type Art = 'an' | 'nicht_eingerichtet' | 'kann_nicht' | 'gesperrt' | 'aus'

export interface Sicht {
  art: Art
  /** Die Einladung oben auf der Seite. */
  einladung: boolean
  /** Die Karte unten. */
  karte: boolean
  /** Der eine Satz, der sagt, wie es um dieses Gerät steht. */
  satz: string
  dieses: Geraetzeile | null
  andere: Geraetzeile[]
  /** Der Knopf „Einschalten". */
  einschaltbar: boolean
  /** Der Knopf „Probe schicken": nur, wenn sie auf DIESEM Gerät ankommen kann. */
  probe: boolean
  /** Steht ein Gerät da, obwohl der Server gerade nichts verschicken kann? Dann sagt die Karte das dazu. */
  serverStumm: boolean
}

export const TEXT_WOZU = 'Wenn es zu Ihrem Kind etwas Neues gibt, meldet sich dieses Gerät — mit einem Hinweis ohne Namen. '
  + 'Ihre E-Mails bekommen Sie weiter.'
export const TEXT_AUS = 'Auf diesem Gerät sind die Mitteilungen ausgeschaltet.'
export const TEXT_GESPERRT = 'Ihr Browser lässt Mitteilungen von dieser Seite nicht zu. Erlauben Sie sie in den Einstellungen '
  + 'des Browsers für diese Seite — danach können Sie sie hier einschalten.'
export const TEXT_OHNE_ERLAUBNIS = 'Ohne Ihre Erlaubnis bleiben die Mitteilungen ausgeschaltet.'
export const TEXT_KANN_NICHT = 'Dieser Browser kann keine Mitteilungen anzeigen. Ihre E-Mails bekommen Sie wie bisher.'
export const TEXT_IOS = 'Auf dem iPhone und dem iPad zeigt nur eine Seite vom Home-Bildschirm Mitteilungen an. Tippen Sie in '
  + 'Safari auf „Teilen" und dann auf „Zum Home-Bildschirm". Öffnen Sie die Seite von dort — dann können Sie die '
  + 'Mitteilungen hier einschalten.'
export const TEXT_APP = 'In der App gibt es die Mitteilungen für Eltern noch nicht. Im Browser Ihres Telefons können Sie sie '
  + 'einschalten.'
export const TEXT_NICHT_EINGERICHTET = 'Mitteilungen aufs Telefon können gerade nicht verschickt werden. '
  + 'Ihre E-Mails bekommen Sie wie bisher.'
export const TEXT_EINGESCHALTET = 'Eingeschaltet. Mit „Probe schicken" unten auf dieser Seite sehen Sie, ob eine Mitteilung '
  + 'auf diesem Gerät ankommt.'
export const TEXT_AUSGESCHALTET = 'Ausgeschaltet. Ihre E-Mails bekommen Sie weiter.'
export const TEXT_ANDERES_AUS = 'Auf dem anderen Gerät sind die Mitteilungen ausgeschaltet.'
export const TEXT_FEHLER = 'Das hat gerade nicht geklappt. Bitte versuchen Sie es noch einmal.'

const TAG = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric' })

/**
 * „11.12.2026" — der Tag im Betrieb, nicht der in Weltzeit: Wer abends um
 * halb zwölf einschaltet, soll nicht den Tag davor lesen. Was sich nicht
 * lesen lässt, ergibt keinen Tag (und der Satz kommt ohne ihn aus).
 */
export function tagImBetrieb(zeitpunkt: string): string | null {
  const d = new Date(zeitpunkt)
  return Number.isNaN(d.getTime()) ? null : TAG.format(d)
}

/** Der Satz zu einem eingeschalteten Gerät. */
export function seitSatz(wer: 'dieses' | 'anderes', seit: string): string {
  const tag = tagImBetrieb(seit)
  if (wer === 'dieses') return tag ? `Auf diesem Gerät eingeschaltet seit ${tag}.` : 'Auf diesem Gerät eingeschaltet.'
  return tag ? `Ein anderes Gerät · seit ${tag}` : 'Ein anderes Gerät'
}

/** Aus dem, was Server und Gerät sagen, die eine Sicht (§1, §2). */
export function sicht(s: Serverlage, g: Geraetelage, spaeter: boolean): Sicht {
  const dieses = g.eigeneKennung ? s.geraete.find(x => x.kennung === g.eigeneKennung) ?? null : null
  const andere = s.geraete.filter(x => x !== dieses)
  const art: Art = dieses ? 'an'
    : !s.eingerichtet || !s.schluessel ? 'nicht_eingerichtet'
      : !g.kann ? 'kann_nicht'
        : g.erlaubnis === 'denied' ? 'gesperrt'
          : 'aus'
  const satz = art === 'an' ? seitSatz('dieses', dieses!.seit)
    : art === 'nicht_eingerichtet' ? TEXT_NICHT_EINGERICHTET
      : art === 'kann_nicht' ? (g.inApp ? TEXT_APP : g.iosImBrowser ? TEXT_IOS : TEXT_KANN_NICHT)
        : art === 'gesperrt' ? TEXT_GESPERRT
          : TEXT_AUS
  const stumm = !s.eingerichtet || !s.schluessel
  return {
    art, satz, dieses, andere,
    einladung: art === 'aus' && !spaeter,
    karte: art !== 'nicht_eingerichtet' || s.geraete.length > 0,
    einschaltbar: art === 'aus',
    probe: art === 'an' && !stumm,
    serverStumm: stumm && art === 'an',
  }
}

/**
 * Der öffentliche Schlüssel des Servers, wie der Browser ihn haben will: als
 * Bytes. Er kommt als base64url (mit `-` und `_`, ohne Füllzeichen). Was sich
 * nicht lesen lässt, ergibt eine leere Folge — der Browser lehnt sie ab, und
 * die Seite sagt, dass es nicht geklappt hat.
 */
export function schluesselBytes(base64url: string): Uint8Array {
  try {
    const b = base64url.replace(/-/g, '+').replace(/_/g, '/')
    const roh = atob(b + '='.repeat((4 - (b.length % 4)) % 4))
    return Uint8Array.from(roh, z => z.charCodeAt(0))
  } catch {
    return new Uint8Array(0)
  }
}

/**
 * Ist der Browser mit DIESEM Schlüssel beim Mitteilungsdienst angemeldet?
 *
 * Eine Anmeldung gehört zu dem Schlüssel, mit dem sie entstand. Hat der
 * Server inzwischen einen neuen, nimmt der Dienst unter der alten nichts mehr
 * von ihm an — die Seite meldet den Browser dann ab und neu an.
 *
 * Nennt der Browser den Schlüssel seiner Anmeldung nicht (`null`), gilt sie
 * als passend: Eine Anmeldung, die womöglich funktioniert, wird nicht auf
 * Verdacht weggeworfen — bei einer Mitarbeiterin mit Kind hängen daran auch
 * die Mitteilungen aus dem Dienst.
 */
export function gleicherSchluessel(vorhanden: ArrayBuffer | null | undefined, soll: Uint8Array): boolean {
  if (vorhanden == null) return true
  const a = new Uint8Array(vorhanden)
  return a.length === soll.length && a.every((z, i) => z === soll[i])
}

/** Was nach einer Probe dasteht — aus der Antwort von `POST /api/eltern/push/probe`. */
export function probeSatz(a: { eingerichtet: boolean; geraete: number; angenommen: number }): { text: string; gut: boolean } {
  if (!a.eingerichtet) return { text: TEXT_NICHT_EINGERICHTET, gut: false }
  if (a.geraete === 0) return { text: 'Es ist kein Gerät eingeschaltet — eine Probe hätte kein Ziel.', gut: false }
  if (a.angenommen === 0) {
    return {
      text: 'Der Mitteilungsdienst hat die Probe nicht angenommen. Bitte schalten Sie die Mitteilungen aus und wieder ein.',
      gut: false,
    }
  }
  const danach = ' Erscheint sie nicht gleich, sehen Sie in den Einstellungen Ihres Telefons nach, ob Mitteilungen '
    + 'für den Browser erlaubt sind.'
  if (a.angenommen < a.geraete) return { text: `Die Probe ist an ${a.angenommen} von ${a.geraete} Geräten unterwegs.${danach}`, gut: true }
  return { text: (a.geraete === 1 ? 'Die Probe ist unterwegs.' : `Die Probe ist an ${a.geraete} Geräte unterwegs.`) + danach, gut: true }
}

/**
 * iPhone oder iPad im Browser — nicht vom Home-Bildschirm geöffnet? Nur von
 * dort zeigt iOS Mitteilungen einer Seite an. Ein iPad gibt sich als Mac aus;
 * verraten wird es durch die Berührpunkte.
 */
export function iosImBrowser(kennung: string, plattform: string, beruehrpunkte: number, vomHomeBildschirm: boolean): boolean {
  const ios = /iphone|ipad|ipod/i.test(kennung) || (plattform === 'MacIntel' && beruehrpunkte > 1)
  return ios && !vomHomeBildschirm
}

/** Unter diesem Namen merkt sich der Browser „Nicht jetzt" — je Konto: Am selben Telefon kann sich auch der Vater anmelden. */
export function spaeterSchluessel(userId: string): string {
  return `okun_eltern_mitteilungen_spaeter:${userId}`
}
