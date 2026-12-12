/**
 * §351 Der Heimweg — was an einem Wochentag für ein Kind FEST vereinbart ist.
 *
 * WORUM ES GEHT
 * Im Hort gehen Kinder zu einer festen Zeit allein nach Hause („montags um
 * 15 Uhr"), in der Kita wird ein „Mittagskind" vor dem Schlafen abgeholt.
 * Beides ist eine Angabe über EIN Kind an EINEM Wochentag — und beides
 * braucht die Gruppe im richtigen Augenblick: wen sie wann losschickt, wen
 * sie nicht hinlegt.
 *
 * §1 WARUM DAS NICHT IN DEN TERMINEN STEHT
 * Ein Termin gilt einem Haus oder einer Gruppe und steht bei allen Eltern
 * (§346). „Mia geht allein" ist eine Angabe über Mia. Sie gehört an das Kind:
 * mit dessen Löschfrist, in dessen Auskunft, und nur vor die Augen derer, die
 * heute für Mia da sind.
 *
 * §2 WARUM ES NICHT „GEHZEIT" HEISST
 * „Gehzeit" ist in diesem Programm schon vergeben: die Uhrzeit, zu der ein
 * Kind an einem Tag WIRKLICH gegangen ist (Gruppenbuch, Nachweise). Das hier
 * ist die Vereinbarung davor. Zwei Dinge mit einem Namen liefen in den
 * Auswertungen irgendwann durcheinander.
 *
 * §3 ZWEI ARTEN, NICHT MEHR
 *   allein     das Kind wird zur Uhrzeit losgeschickt und geht ohne Begleitung
 *   abholung   das Kind wird zur Uhrzeit abgeholt (das „Mittagskind")
 * Alles Weitere („mit der großen Schwester", „zum Bus") ist ein Hinweis in
 * Worten. Eine dritte Art müsste etwas ANDERES auslösen als diese beiden —
 * solange sie das nicht tut, wäre sie nur ein zweites Feld für den Hinweis.
 *
 * §4 WAS ES NICHT IST
 * Keine Abholberechtigung: WER abholen darf, steht bei den Kontakten (§300),
 * mit Zwei-Augen-Prinzip. Und keine Sperre: Geht ein Kind allein, für das
 * nichts eingetragen ist, sagt die Liste das — buchen lässt es sich trotzdem.
 * Ein Programm, das an der Tür „geht nicht" sagt, während das Kind schon auf
 * dem Heimweg ist, hinterlässt ein Kind, das im Protokoll noch da ist.
 */
import { istUhrzeit, wochentagVon, type Tagesstand } from './tagesliste'

export const HEIMWEG_ARTEN = ['allein', 'abholung'] as const
export type Heimwegart = typeof HEIMWEG_ARTEN[number]

/** Länge des Hinweises. Er steht in einer Zeile der Tagesliste — mehr passt dort nicht hin. */
export const HEIMWEG_HINWEIS_MAX = 120

export const WOCHENTAG_NAMEN = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'] as const
export const WOCHENTAG_KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const

export interface Heimweg {
  /** 1 = Montag … 7 = Sonntag, wie bei den Betreuungszeiten. */
  wochentag: number
  um: string
  art: Heimwegart
  hinweis: string | null
}

export type Heimwegpruefung = { ok: true; woche: Heimweg[] } | { ok: false; text: string }

/**
 * Prüft eine ganze Woche, so wie die Maske sie schickt.
 *
 * Die GANZE Woche auf einmal, nicht Tag für Tag: Was nicht mitkommt, gilt
 * nicht mehr. Bei einzelnen Zeilen bliebe ein vergessener Mittwoch stehen —
 * und ein Kind ginge mittwochs weiter allein, obwohl die Eltern es
 * zurückgenommen haben.
 */
export function heimwegPruefen(roh: unknown): Heimwegpruefung {
  if (!Array.isArray(roh)) return { ok: false, text: 'Der Heimweg fehlt.' }
  if (roh.length > 7) return { ok: false, text: 'Eine Woche hat sieben Tage.' }
  const woche: Heimweg[] = []
  for (const zeile of roh as unknown[]) {
    if (!zeile || typeof zeile !== 'object') return { ok: false, text: 'Der Heimweg ist nicht lesbar.' }
    const z = zeile as Record<string, unknown>
    const w = z.wochentag
    if (typeof w !== 'number' || !Number.isInteger(w) || w < 1 || w > 7) {
      return { ok: false, text: 'Der Wochentag ist ungültig.' }
    }
    const name = WOCHENTAG_NAMEN[w - 1]
    if (woche.some(x => x.wochentag === w)) return { ok: false, text: `${name} steht zweimal da.` }
    if (!istUhrzeit(z.um)) return { ok: false, text: `${name}: Die Uhrzeit fehlt oder ist keine gültige Zeit.` }
    if (!HEIMWEG_ARTEN.includes(z.art as Heimwegart)) {
      return { ok: false, text: `${name}: Geht das Kind allein, oder wird es abgeholt?` }
    }
    let hinweis: string | null = null
    if (z.hinweis !== undefined && z.hinweis !== null) {
      if (typeof z.hinweis !== 'string') return { ok: false, text: `${name}: Der Hinweis ist nicht lesbar.` }
      const text = z.hinweis.replace(/\s+/g, ' ').trim()
      if (text.length > HEIMWEG_HINWEIS_MAX) {
        return { ok: false, text: `${name}: Der Hinweis ist zu lang (höchstens ${HEIMWEG_HINWEIS_MAX} Zeichen).` }
      }
      hinweis = text || null
    }
    woche.push({ wochentag: w, um: z.um, art: z.art as Heimwegart, hinweis })
  }
  return { ok: true, woche: woche.sort((a, b) => a.wochentag - b.wochentag) }
}

/** Was für diesen Tag vereinbart ist — oder `null`. */
export function heimwegAm<T extends { wochentag: number }>(woche: T[], tag: string): T | null {
  return woche.find(h => h.wochentag === wochentagVon(tag)) ?? null
}

/** In Worten, wie es in der Liste steht: „geht um 15:00 allein", „wird um 12:30 abgeholt". */
export function heimwegInWorten(h: { um: string; art: Heimwegart }): string {
  return h.art === 'allein' ? `geht um ${h.um} allein` : `wird um ${h.um} abgeholt`
}

/**
 * Wo ein Kind mit seinem Heimweg gerade steht.
 *
 *   kommt      noch nicht da (erwartet, oder nur von den Eltern gemeldet)
 *   spaeter    da, die Uhrzeit ist noch nicht erreicht
 *   jetzt      da, und es ist so weit — das ist die Zeile, auf die es ankommt
 *   weg        heute schon gegangen
 *   entfaellt  für heute abgemeldet
 *
 * „Jetzt" beginnt MIT der Uhrzeit, nicht fünf Minuten davor: Eine Liste, die
 * vorher schon ruft, wird nach einer Woche überlesen.
 */
export type Heimweglage = 'kommt' | 'spaeter' | 'jetzt' | 'weg' | 'entfaellt'

export function heimweglage(um: string, stand: Tagesstand, jetzt: string): Heimweglage {
  if (stand === 'abgemeldet') return 'entfaellt'
  if (stand === 'gegangen') return 'weg'
  if (stand !== 'da') return 'kommt'
  return jetzt >= um ? 'jetzt' : 'spaeter'
}

/**
 * Die Uhrzeit im Betrieb, `minuten` nach einem Stand des Servers.
 *
 * Die Gruppenliste lädt nicht ständig nach (jeder Abruf steht im
 * Zugriffsprotokoll, §302). „Jetzt" darf deshalb nicht der Stand des letzten
 * Abrufs bleiben — sonst leuchtete die Zeile von 15 Uhr erst auf, wenn jemand
 * zufällig etwas bucht. Gerechnet wird vom Stand des SERVERS aus und nur die
 * vergangene Zeit dazu: Die Uhr des Geräts braucht dann weder zu stimmen
 * noch in der Zeitzone des Betriebs zu stehen.
 *
 * Über Mitternacht hinaus wird nicht gezählt („23:59" bleibt stehen): Der
 * Tag der Liste ist dann vorbei, und ein „00:10" stünde vor jeder Uhrzeit
 * von heute — alle Zeilen fielen auf „später" zurück.
 */
export function uhrzeitNach(stand: string, minuten: number): string {
  if (!istUhrzeit(stand)) return stand
  const [h, m] = stand.split(':').map(Number)
  const summe = Math.min(23 * 60 + 59, h * 60 + m + Math.max(0, Math.floor(minuten)))
  return `${String(Math.floor(summe / 60)).padStart(2, '0')}:${String(summe % 60).padStart(2, '0')}`
}

export interface Heimwegzeile {
  kindId: string
  vorname: string
  nachname: string
  um: string
  art: Heimwegart
  hinweis: string | null
  lage: Heimweglage
}

/**
 * „Wer geht wann": die Kinder einer Liste mit einem Heimweg heute, nach
 * Uhrzeit, dann nach Namen.
 *
 * Abgemeldete stehen NICHT darin — sie kommen heute nicht, also geht auch
 * niemand. Wer schon gegangen ist, bleibt stehen (als „weg"): Die Liste soll
 * zeigen, dass niemand vergessen wurde, nicht nur, wer noch aussteht.
 */
export function heimwegliste(
  kinder: { id: string; vorname: string; nachname: string; stand: Tagesstand; heimweg: { um: string; art: Heimwegart; hinweis: string | null } | null }[],
  jetzt: string,
): Heimwegzeile[] {
  return kinder
    .filter(k => k.heimweg && k.stand !== 'abgemeldet')
    .map(k => ({
      kindId: k.id, vorname: k.vorname, nachname: k.nachname,
      um: k.heimweg!.um, art: k.heimweg!.art, hinweis: k.heimweg!.hinweis,
      lage: heimweglage(k.heimweg!.um, k.stand, jetzt),
    }))
    .sort((a, b) => a.um.localeCompare(b.um) || a.vorname.localeCompare(b.vorname, 'de') || a.nachname.localeCompare(b.nachname, 'de'))
}

/**
 * Welche Zeilen von „Wer geht wann" zuerst zu sehen sind, bevor jemand
 * „alle zeigen" antippt: ALLE fälligen — auch wenn es mehr sind als
 * `hoechstens` —, dazu die nächsten, die noch ausstehen, bis `hoechstens`
 * voll ist. Wer schon gegangen ist, steht erst unter „alle".
 *
 * Ein fälliges Kind hinter „alle zeigen" wäre genau das eine, das vergessen
 * wird. Und es steht nicht von selbst vorn: Fünf frühere Kinder, die heute
 * noch gar nicht gekommen sind, stünden nach der Uhrzeit vor ihm.
 *
 * Die Regel stand zuerst in der Gruppenliste selbst. Dort ließ sie sich nur
 * im Browser prüfen, und dessen Prüfung hat keinen Fall, in dem das fällige
 * Kind NICHT ohnehin das früheste ist — sie wäre mit einem schlichten „die
 * ersten fünf" grün geblieben. Hier hat sie ihre Tests.
 */
export function heimwegeZuerst(zeilen: Heimwegzeile[], hoechstens: number): Heimwegzeile[] {
  const faellige = zeilen.filter(z => z.lage === 'jetzt')
  const ausstehend = zeilen.filter(z => z.lage !== 'jetzt' && z.lage !== 'weg')
  const dazu = ausstehend.slice(0, Math.max(0, hoechstens - faellige.length))
  return zeilen.filter(z => faellige.includes(z) || dazu.includes(z))
}

/** Eine Woche in einer Zeile, für die Akte und für Eltern: „Mo 15:00 allein · Mi 12:30 wird abgeholt". */
export function heimwegwocheInWorten(woche: { wochentag: number; um: string; art: Heimwegart }[]): string {
  return [...woche]
    .sort((a, b) => a.wochentag - b.wochentag)
    .map(h => `${WOCHENTAG_KURZ[h.wochentag - 1]} ${h.um} ${h.art === 'allein' ? 'allein' : 'wird abgeholt'}`)
    .join(' · ')
}
