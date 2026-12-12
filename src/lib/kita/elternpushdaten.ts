import webpush, { type PushSubscription as PushAdresse, type RequestOptions } from 'web-push'
import { Prisma } from '@prisma/client'
import { prisma } from '../prisma'
import {
  ELTERN_GERAETE_HOECHSTENS, HINWEISE, PROBE_ABSTAND_MS, endpunktPruefen, geraetekennung, type Abo, type Hinweisart,
} from './elternpush'

/**
 * §375 Mitteilungen aufs Telefon der Eltern — Tabelle und Versand.
 * Die Regeln stehen in `elternpush.ts`; hier wird gelesen, geschrieben und
 * hinausgeschickt.
 */

// ── Der Schlüssel des Servers ───────────────────────────────────────────────

export interface Serverschluessel { subject: string; publicKey: string; privateKey: string }

/**
 * Das Schlüsselpaar, mit dem der Server sich bei den Push-Diensten ausweist
 * (VAPID) — dasselbe wie für die Mitteilungen an Beschäftigte (`push.ts`).
 * Fehlt es, geht nichts hinaus. Die Schnittstelle nimmt ein Gerät auch dann
 * an — nur kommt ohne den öffentlichen Teil kein Browser so weit, sich
 * beim Push-Dienst anzumelden.
 */
export function serverschluessel(env: Record<string, string | undefined> = process.env): Serverschluessel | null {
  const publicKey = env.VAPID_PUBLIC_KEY, privateKey = env.VAPID_PRIVATE_KEY
  if (!publicKey || !privateKey) return null
  return { subject: env.VAPID_SUBJECT ?? 'mailto:admin@example.com', publicKey, privateKey }
}

// ── Die Geräte eines Kontos ─────────────────────────────────────────────────

export interface Geraet {
  /** §4 in `elternpush.ts` — daran erkennt die Seite „dieses Gerät". */
  kennung: string
  seit: Date
}

/** Die Geräte, auf denen dieses Konto Mitteilungen eingeschaltet hat — das älteste zuerst. */
export async function geraeteVon(userId: string): Promise<Geraet[]> {
  const zeilen = await prisma.kitaElterngeraet.findMany({
    where: { userId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { endpoint: true, createdAt: true },
  })
  return Promise.all(zeilen.map(async z => ({ kennung: await geraetekennung(z.endpoint), seit: z.createdAt })))
}

/**
 * Ein Gerät einschalten.
 *
 * `neu: false` heißt: Dieses Konto hatte dieses Gerät schon — der Browser hat
 * nur seine Schlüssel erneuert. Das zählt nicht gegen die Höchstzahl und
 * steht nicht noch einmal im Protokoll.
 *
 * Gehörte das Gerät einem ANDEREN Konto, wechselt es (§3 in
 * `elternpush.ts`), und zwar mit dem Datum von heute: Für dieses Konto ist
 * es neu.
 *
 * Die Sperre je Konto steht vor dem Zählen. Davor stand hier keine: Zwei
 * Anfragen desselben Kontos im selben Augenblick lasen beide „vier Geräte"
 * und trugen beide eines ein — die Höchstzahl galt dann nur für den, der
 * nacheinander tippt, und gerade nicht für ein Skript, vor dem sie schützen
 * soll. Gefunden beim Durchlesen vor dem Einchecken, nicht im Betrieb.
 */
export async function geraetEinschalten(
  konto: { userId: string; customerId: string }, abo: Abo,
): Promise<{ ok: true; neu: boolean } | { ok: false; code: 'zu_viele' }> {
  const einmal = () => prisma.$transaction(async db => {
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-elterngeraet:' + konto.userId}))`
    const da = await db.kitaElterngeraet.findUnique({ where: { endpoint: abo.endpoint }, select: { id: true, userId: true } })
    if (da?.userId === konto.userId) {
      await db.kitaElterngeraet.update({
        where: { id: da.id }, data: { customerId: konto.customerId, p256dh: abo.p256dh, auth: abo.auth },
      })
      return { ok: true as const, neu: false }
    }
    const schon = await db.kitaElterngeraet.count({ where: { userId: konto.userId } })
    if (schon >= ELTERN_GERAETE_HOECHSTENS) return { ok: false as const, code: 'zu_viele' as const }
    if (da) {
      await db.kitaElterngeraet.update({
        where: { id: da.id },
        data: { userId: konto.userId, customerId: konto.customerId, p256dh: abo.p256dh, auth: abo.auth, createdAt: new Date() },
      })
    } else {
      await db.kitaElterngeraet.create({ data: { ...konto, ...abo } })
    }
    return { ok: true as const, neu: true }
  })
  try {
    return await einmal()
  } catch (err) {
    // Zwei Anfragen desselben Browsers zugleich: Die zweite findet die Zeile der ersten vor.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') return einmal()
    throw err
  }
}

/**
 * Ein Gerät ausschalten — oder alle. Nur EIGENE: Die Bedingung `userId`
 * steht auch am Löschen selbst, nicht nur an der Suche davor.
 * Gibt zurück, wie viele Zeilen gingen; ein Gerät, das es nicht (mehr) gibt,
 * ist kein Fehler.
 */
export async function geraetAusschalten(userId: string, was: { kennung: string } | { alle: true }): Promise<number> {
  const zeilen = await prisma.kitaElterngeraet.findMany({ where: { userId }, select: { id: true, endpoint: true } })
  const ids: string[] = []
  for (const z of zeilen) {
    if ('alle' in was || await geraetekennung(z.endpoint) === was.kennung) ids.push(z.id)
  }
  if (ids.length === 0) return 0
  return (await prisma.kitaElterngeraet.deleteMany({ where: { userId, id: { in: ids } } })).count
}

// ── Versand ─────────────────────────────────────────────────────────────────

export interface Mitteilung {
  titel: string
  text: string
  /** Wohin das Antippen führt — ein Pfad im Programm. */
  url: string
}

export interface Versand {
  /** So viele Geräte haben die Konten eingeschaltet. */
  geraete: number
  /** So viele Mitteilungen hat ein Push-Dienst angenommen. Ob sie erscheinen, weiß hier niemand. */
  angenommen: number
}

/**
 * Schweigt ein Push-Dienst so lange, bricht der Server die Verbindung ab —
 * eine Anfrage hängt sonst an einem fremden Rechner.
 *
 * Die Frist gilt für das SCHWEIGEN der Verbindung (`web-push` reicht sie als
 * `timeout` an die Verbindung weiter), nicht für die ganze Anfrage. Davor
 * stand hier „länger wartet der Server auf keinen Push-Dienst" — das war
 * mehr, als das Programm hält: Ein Dienst, der alle paar Sekunden ein Stück
 * schickt, hielte die Anfrage länger offen. Bei vier bekannten Diensten und
 * einer Antwort ohne Inhalt ist das kein Fall, den es gibt — nur stand es
 * falsch da.
 */
export const SENDE_FRIST_MS = 5000

type Senden = (an: PushAdresse, inhalt: string, optionen: RequestOptions) => Promise<{ statusCode: number }>

interface Lager {
  finden(userIds: string[]): Promise<{ id: string; endpoint: string; p256dh: string; auth: string }[]>
  entfernen(id: string): Promise<unknown>
}

const TABELLE: Lager = {
  finden: userIds => prisma.kitaElterngeraet.findMany({
    where: { userId: { in: userIds } }, select: { id: true, endpoint: true, p256dh: true, auth: true },
  }),
  entfernen: id => prisma.kitaElterngeraet.deleteMany({ where: { id } }),
}

/**
 * Eine Mitteilung an alle Geräte dieser Konten.
 *
 * WER DAS AUFRUFT, ENTSCHEIDET, WER ES BEKOMMT
 * Diese Funktion fragt nicht, ob ein Konto zu einem Kind gehört — sie
 * schickt an die Konten, die sie bekommt. Der Aufrufer nimmt dieselbe Liste,
 * an die auch die E-Mail geht.
 *
 * WAS SIE NIE TUT
 * Scheitern. Eine Mitteilung ist ein Hinweis neben der E-Mail; geht sie
 * nicht hinaus, ändert das nichts an dem, was der Aufrufer gerade tut.
 *
 * WAS MIT EINEM GERÄT GESCHIEHT, DAS ES NICHT MEHR GIBT
 * Der Push-Dienst sagt es (404 oder 410): Die Zeile geht. Bei jedem anderen
 * Fehler bleibt sie — ein Dienst, der gerade nicht antwortet, ist kein
 * Grund, ein Telefon auszutragen.
 *
 * `ttlSekunden`: So lange hebt der Dienst die Mitteilung für ein Telefon
 * auf, das gerade nicht erreichbar ist. Ohne Angabe wären es vier Wochen —
 * ein „noch nicht angekommen" vom Montag hat am Dienstag nichts zu suchen.
 *
 * `mit` ist für die Modultests: ein Lager und ein Versand, die nichts
 * anfassen. Im Betrieb übergibt es niemand.
 */
export async function sendeAnEltern(
  userIds: readonly string[], m: Mitteilung, opts: { ttlSekunden: number; dringend?: boolean },
  mit: { lager?: Lager; senden?: Senden; schluessel?: Serverschluessel | null } = {},
): Promise<Versand> {
  const lager = mit.lager ?? TABELLE
  const senden: Senden = mit.senden ?? ((an, inhalt, optionen) => webpush.sendNotification(an, inhalt, optionen))
  const schluessel = mit.schluessel === undefined ? serverschluessel() : mit.schluessel
  try {
    const konten = Array.from(new Set(userIds))
    if (konten.length === 0) return { geraete: 0, angenommen: 0 }
    const zeilen = await lager.finden(konten)
    if (!schluessel) return { geraete: zeilen.length, angenommen: 0 }

    const inhalt = JSON.stringify({ title: m.titel, body: m.text, url: m.url })
    const optionen: RequestOptions = {
      TTL: opts.ttlSekunden, urgency: opts.dringend ? 'high' : 'normal',
      timeout: SENDE_FRIST_MS, vapidDetails: schluessel,
    }
    const angenommen = await Promise.all(zeilen.map(async z => {
      // §2 in `elternpush.ts`: Aufgerufen wird nur die Adresse eines bekannten Dienstes.
      if (!endpunktPruefen(z.endpoint).ok) return false
      try {
        const antwort = await senden({ endpoint: z.endpoint, keys: { p256dh: z.p256dh, auth: z.auth } }, inhalt, optionen)
        return antwort.statusCode >= 200 && antwort.statusCode < 300
      } catch (err) {
        const status = (err as { statusCode?: number } | null)?.statusCode
        if (status === 404 || status === 410) await lager.entfernen(z.id).catch(() => undefined)
        return false
      }
    }))
    return { geraete: zeilen.length, angenommen: angenommen.filter(Boolean).length }
  } catch {
    return { geraete: 0, angenommen: 0 }
  }
}

// ── §378 Der Hinweis zu einem Anlass ────────────────────────────────────────

/**
 * Der Hinweis zu einem Anlass an die Geräte dieser Konten. Text, Ziel,
 * Haltbarkeit und Dringlichkeit kommen aus der einen Tabelle (`HINWEISE`).
 *
 * Gibt zurück, wie viele Geräte die Konten eingeschaltet haben — für den
 * Aufrufer im Server. In eine Antwort gehört die Zahl nicht: Wer eine
 * Nachricht auslöst, die Leitung mit einem Termin oder ein Elternteil mit
 * einer Erklärung, erfährt nicht, ob der andere Mitteilungen eingeschaltet
 * hat (`elternversand.ts` gibt sie deshalb nicht weiter).
 */
export async function hinweisAnEltern(
  userIds: readonly string[], art: Hinweisart, mit: Parameters<typeof sendeAnEltern>[3] = {},
): Promise<number> {
  const h = HINWEISE[art]
  const versand = await sendeAnEltern(
    userIds, { titel: h.nachricht.titel, text: h.nachricht.text, url: h.url },
    { ttlSekunden: h.ttlSekunden, dringend: h.dringend }, mit)
  return versand.geraete
}

// ── Die Probe ───────────────────────────────────────────────────────────────

const letzteProbe = new Map<string, number>()

/**
 * Darf dieses Konto jetzt eine Probe schicken? Eine je `PROBE_ABSTAND_MS` —
 * jede Probe ruft bis zu fünf fremde Rechner auf, und ein Push-Dienst
 * drosselt einen Absender, der drängelt.
 *
 * Im Arbeitsspeicher, nicht in der Datenbank: Nach einem Neustart ist die
 * Sperre weg. Das ist hier recht — sie schützt vor einem Finger, der
 * mehrmals tippt, nicht vor einem Angriff.
 */
export function probeErlaubt(userId: string, jetzt: number = Date.now()): boolean {
  const zuletzt = letzteProbe.get(userId)
  if (zuletzt !== undefined && jetzt - zuletzt < PROBE_ABSTAND_MS) return false
  if (letzteProbe.size > 5000) {
    for (const [id, wann] of Array.from(letzteProbe.entries())) {
      if (jetzt - wann >= PROBE_ABSTAND_MS) letzteProbe.delete(id)
    }
  }
  letzteProbe.set(userId, jetzt)
  return true
}
