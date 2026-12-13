/**
 * §375 Mitteilungen aufs Telefon der Eltern — die Regeln.
 *
 * Ohne Datenbank, ohne Versand: Was hier steht, lässt sich für sich prüfen,
 * und die Seite der Eltern darf es einbinden (sie läuft im Browser).
 *
 * §1 WAS EINE MITTEILUNG IST — UND WAS NICHT
 * Ein Hinweis auf dem Sperrbildschirm: „Es gibt etwas Neues." Sie ersetzt
 * keine E-Mail — die geht weiter hinaus, und nur sie kommt verlässlich an.
 * Ein Push-Dienst darf eine Mitteilung verwerfen, ein Telefon im
 * Stromsparmodus zeigt sie Stunden später, und niemand erfährt davon.
 *
 * §2 WOHIN DER SERVER SCHICKT — NUR ZU BEKANNTEN PUSH-DIENSTEN
 * Die Adresse eines Geräts kommt vom Browser, also von außen, und der Server
 * ruft sie später AUF. Nähme er jede an, ließe sich mit einem Eltern-Zugang
 * eine Adresse eintragen, die nur der Server erreicht — eine im eigenen Netz,
 * die von außen niemand sieht. Deshalb: nur https, nur die Dienste der
 * Browser-Hersteller, kein eigener Port, keine Zugangsdaten in der Adresse.
 *
 * Geprüft wird an ZWEI Stellen mit dieser einen Funktion: beim Eintragen
 * (dort bekommt der Mensch einen Satz) und vor jedem Versand (dort wird die
 * Adresse aufgerufen — eine Zeile, die auf anderem Weg in die Tabelle kam,
 * wird nicht angerufen).
 *
 * Die Liste stammt nicht aus einer Norm, sondern aus dem, was die Browser
 * heute tun. Kommt ein Dienst dazu, sagt die Schnittstelle „kennen wir
 * nicht" (kein stilles Scheitern) und schreibt den Namen des Dienstes ins
 * Protokoll des Servers — dort sieht der Betreiber, was fehlt.
 *
 * §3 EIN GERÄT, EIN KONTO
 * Die Adresse gehört zu einem Browser, nicht zu einem Menschen. Meldet sich
 * an demselben Browser jemand anderes an und schaltet die Mitteilungen ein,
 * wechselt das Gerät zu diesem Konto — sonst bekäme es weiter, was für den
 * Vorgänger bestimmt war.
 *
 * §4 WIE EIN GERÄT HEISST
 * Gar nicht. Die Seite zeigt „dieses Gerät" und das Datum, an dem es
 * eingeschaltet wurde; mehr weiß das Programm nicht und will es nicht wissen
 * (welcher Browser, welches Telefon). Damit die Seite „dieses" erkennt, ohne
 * dass die Adresse durch eine Anfrage wandert, vergleichen beide Seiten eine
 * Kennung: den Anfang ihrer Prüfsumme.
 */

import {
  abholpersonenAufsTelefon, abstimmungAufsTelefon, heimwegAufsTelefon, nichtErschienenAufsTelefon,
  teilnahmeAufsTelefon, terminAufsTelefon, type Nachricht,
} from './elterntexte'

/** So viele Geräte kann ein Konto zugleich eingeschaltet haben. */
export const ELTERN_GERAETE_HOECHSTENS = 5

/** Länger ist keine Adresse eines Push-Dienstes (die längsten liegen bei rund 400 Zeichen). */
export const ENDPUNKT_MAX = 1024

/** So lange muss zwischen zwei Proben desselben Kontos liegen. */
export const PROBE_ABSTAND_MS = 20_000

/**
 * Die Push-Dienste, zu denen der Server schickt.
 *
 * `mitUnterdomains`: Apple und Microsoft verteilen auf wechselnde Rechner
 * unterhalb ihres Namens; Google und Mozilla haben genau einen.
 */
export const PUSH_DIENSTE: readonly { host: string; mitUnterdomains: boolean; von: string }[] = [
  { host: 'fcm.googleapis.com', mitUnterdomains: false, von: 'Google' },
  { host: 'updates.push.services.mozilla.com', mitUnterdomains: false, von: 'Mozilla' },
  { host: 'push.apple.com', mitUnterdomains: true, von: 'Apple' },
  { host: 'notify.windows.com', mitUnterdomains: true, von: 'Microsoft' },
]

export type Endpunkt =
  | { ok: true; endpoint: string; host: string }
  /** `host`: der Name des Rechners, wenn sich einer lesen ließ — für das Protokoll des Servers. */
  | { ok: false; host: string | null }

/**
 * Ist das die Adresse eines Push-Dienstes, zu dem der Server schicken darf?
 *
 * Die Adresse muss schon in ihrer Grundform dastehen (`href`): Ein Browser
 * liefert sie so. Alles andere — Großbuchstaben im Rechnernamen, ein
 * Zeilenumbruch mittendrin, den das Lesen stillschweigend entfernt — ist
 * keine Adresse aus einem Browser.
 */
export function endpunktPruefen(wert: unknown): Endpunkt {
  if (typeof wert !== 'string' || wert.length === 0 || wert.length > ENDPUNKT_MAX) return { ok: false, host: null }
  let u: URL
  try { u = new URL(wert) } catch { return { ok: false, host: null } }
  const host = u.hostname
  if (u.protocol !== 'https:' || u.username !== '' || u.password !== '' || u.port !== '' || u.href !== wert) {
    return { ok: false, host: host || null }
  }
  const bekannt = PUSH_DIENSTE.some(d => host === d.host || (d.mitUnterdomains && host.endsWith('.' + d.host)))
  return bekannt ? { ok: true, endpoint: wert, host } : { ok: false, host }
}

/*
 * Die zwei Schlüssel eines Geräts, wie der Browser sie liefert (base64url):
 * der öffentliche Punkt auf der Kurve P-256 (65 Bytes, unkomprimiert — das
 * erste Byte ist 4, das erste Zeichen deshalb immer „B") und das Geheimnis
 * der Anmeldung (16 Bytes).
 */
const P256DH = /^B[A-Za-z0-9_-]{86}$/
const AUTH = /^[A-Za-z0-9_-]{22}$/
const ohneFuellung = (s: string) => s.replace(/=+$/, '')

export interface Abo { endpoint: string; p256dh: string; auth: string }

export type Abopruefung =
  | { ok: true; abo: Abo }
  | { ok: false; code: 'ungueltig' | 'dienst'; text: string; host: string | null }

export const TEXT_UNGUELTIG = 'Die Anmeldung dieses Geräts ist unvollständig. Bitte schalten Sie die Mitteilungen noch einmal ein.'
export const TEXT_DIENST = 'Dieser Browser nutzt einen Mitteilungsdienst, den wir nicht kennen. Auf diesem Gerät lassen sich '
  + 'die Mitteilungen deshalb nicht einschalten — Ihre E-Mails bekommen Sie wie bisher.'
export const TEXT_ZU_VIELE = `Die Mitteilungen sind schon auf ${ELTERN_GERAETE_HOECHSTENS} Geräten eingeschaltet. `
  + 'Bitte schalten Sie sie zuerst auf einem davon aus.'
export const TEXT_ZU_SCHNELL = 'Gerade ist schon eine Probe hinausgegangen. Bitte warten Sie einen Moment.'

/**
 * Was der Browser beim Einschalten schickt (`PushSubscription.toJSON()`):
 * `{ endpoint, keys: { p256dh, auth } }`. Erst die Form, dann der Dienst —
 * „unvollständig" und „kennen wir nicht" sind zwei verschiedene Sätze.
 */
export function aboPruefen(roh: unknown): Abopruefung {
  const ungueltig = { ok: false as const, code: 'ungueltig' as const, text: TEXT_UNGUELTIG, host: null }
  if (!roh || typeof roh !== 'object') return ungueltig
  const r = roh as { endpoint?: unknown; keys?: unknown }
  if (typeof r.endpoint !== 'string' || !r.keys || typeof r.keys !== 'object') return ungueltig
  const k = r.keys as { p256dh?: unknown; auth?: unknown }
  if (typeof k.p256dh !== 'string' || typeof k.auth !== 'string') return ungueltig
  const p256dh = ohneFuellung(k.p256dh), auth = ohneFuellung(k.auth)
  if (!P256DH.test(p256dh) || !AUTH.test(auth)) return ungueltig
  const e = endpunktPruefen(r.endpoint)
  if (!e.ok) return { ok: false, code: 'dienst', text: TEXT_DIENST, host: e.host }
  return { ok: true, abo: { endpoint: e.endpoint, p256dh, auth } }
}

/** So sieht eine Gerätekennung aus (§4): 16 Zeichen, die ersten acht Bytes der Prüfsumme. */
export const GERAETEKENNUNG = /^[0-9a-f]{16}$/

/**
 * Die Kennung eines Geräts — der Anfang der SHA-256-Summe seiner Adresse.
 * Dieselbe Funktion auf beiden Seiten: Der Server nennt die Kennungen der
 * Geräte eines Kontos, die Seite rechnet die ihres eigenen Browsers aus und
 * weiß, welches „dieses Gerät" ist. Aus der Kennung lässt sich die Adresse
 * nicht zurückrechnen.
 */
export async function geraetekennung(endpoint: string): Promise<string> {
  const summe = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint))
  return Array.from(new Uint8Array(summe).slice(0, 8), b => b.toString(16).padStart(2, '0')).join('')
}

// ── §378 Die Anlässe ────────────────────────────────────────────────────────

/**
 * Zu diesen Anlässen bekommen Eltern einen Hinweis aufs Telefon. Es sind
 * dieselben, zu denen sie eine E-Mail bekommen — und dieselben Konten
 * (`elternversand.ts`).
 */
export type Hinweisart = 'nicht_erschienen' | 'abholpersonen' | 'heimweg' | 'termin' | 'abstimmung' | 'teilnahme'

export interface Hinweis {
  nachricht: Nachricht
  /** Wohin das Antippen führt — dieselbe Seite wie der Knopf in der E-Mail. */
  url: string
  /** So lange hebt der Push-Dienst den Hinweis für ein Telefon auf, das gerade nicht erreichbar ist. */
  ttlSekunden: number
  /** Der Push-Dienst darf ein schlafendes Telefon dafür wecken. */
  dringend: boolean
}

/**
 * Zwei Haltbarkeiten. Was HEUTE zu beantworten ist, hat am Nachmittag auf
 * einem Telefon nichts mehr zu suchen, das den Vormittag über aus war: Dann
 * ist das Kind längst da oder die Einrichtung hat angerufen. Alles andere
 * darf einen Tag warten — danach sagt es die E-Mail.
 */
export const HINWEIS_HEUTE_SEKUNDEN = 2 * 60 * 60
export const HINWEIS_SONST_SEKUNDEN = 24 * 60 * 60

/**
 * Je Anlass EIN Eintrag: Text, Ziel, Haltbarkeit, Dringlichkeit. Kein
 * Aufrufer schreibt sich einen eigenen Text aufs Telefon — was dort steht,
 * steht hier, und was hier steht, nimmt keinen Namen entgegen
 * (`elterntexte.ts`).
 *
 * Dringend ist nur die Frage nach einem Kind, das nicht da ist.
 */
export const HINWEISE: Record<Hinweisart, Hinweis> = {
  nicht_erschienen: { nachricht: nichtErschienenAufsTelefon(), url: '/eltern', ttlSekunden: HINWEIS_HEUTE_SEKUNDEN, dringend: true },
  abholpersonen: { nachricht: abholpersonenAufsTelefon(), url: '/eltern', ttlSekunden: HINWEIS_SONST_SEKUNDEN, dringend: false },
  heimweg: { nachricht: heimwegAufsTelefon(), url: '/eltern', ttlSekunden: HINWEIS_SONST_SEKUNDEN, dringend: false },
  termin: { nachricht: terminAufsTelefon(), url: '/eltern/termine', ttlSekunden: HINWEIS_SONST_SEKUNDEN, dringend: false },
  abstimmung: { nachricht: abstimmungAufsTelefon(), url: '/eltern/abstimmungen', ttlSekunden: HINWEIS_SONST_SEKUNDEN, dringend: false },
  teilnahme: { nachricht: teilnahmeAufsTelefon(), url: '/eltern/termine', ttlSekunden: HINWEIS_SONST_SEKUNDEN, dringend: false },
}
