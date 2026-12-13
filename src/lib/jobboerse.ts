/**
 * §292 Die Schnittstelle der drei Jobbörsen — Stellenanzeigen mit Tracking.
 *
 * AUFTRAG: „Das in den Links muss komplett umgesetzt werden für unser
 * Recruiting-Modul."
 *
 *   https://www.stellenanzeigen.de/kundenportal/api-docs/
 *   https://www.regio-jobanzeiger.de/kundenportal/api-docs/
 *   https://www.yourfirm.de/kundenportal/api-docs/
 *
 * WAS DIESE SCHNITTSTELLE IST — UND WAS SIE NICHT IST
 * Sie LIEST. Wörtlich aus der Beschreibung: „Über diese Schnittstelle können
 * Sie Ihre veröffentlichten Stellenanzeigen inklusive Tracking-Daten
 * automatisiert abrufen." Es gibt genau zwei Wege, beide `GET`:
 *
 *     GET /accounts                Welche Konten gehören zu meinem Schlüssel?
 *     GET /job-ads-with-tracking   Meine Anzeigen samt Zählern
 *
 * Eine Anzeige VERÖFFENTLICHEN kann man darüber nicht. Das ist kein
 * Versehen in dieser Umsetzung, sondern der Umfang der Schnittstelle; wer
 * Anzeigen schalten will, braucht von denselben Anbietern einen anderen Weg.
 * Es steht hier, damit niemand später sucht, wo das Veröffentlichen
 * geblieben ist.
 *
 * WAS SIE DAFÜR KANN, UND WARUM DAS VIEL IST
 * Je Anzeige fünf Zähler: Impressions, Job View, Qualified Jobview,
 * Application Action, Job Apply Completed. Damit lässt sich zum ersten Mal
 * die Frage beantworten, die jede Personalleitung stellt und bisher niemand
 * beantworten konnte: Welche Börse bringt tatsächlich Bewerbungen — und
 * welche nur Sichtkontakte?
 *
 * WORAUF DIESE DATEI AUFBAUT
 * Auf der veröffentlichten OpenAPI-Beschreibung, Fassung 3.1.0, Titel „User
 * Portal", Version 1.0.0. Sie steckt in der Dokumentationsseite selbst
 * (Stoplight Elements, `docs.apiDescriptionDocument`) und ist hier Feld für
 * Feld abgebildet — auch die eigenwilligen Stellen: `hydra:member` ist eine
 * LISTE von Umschlägen, nicht die Liste der Anzeigen, und die Zähler heißen
 * mit Leerzeichen „Job View" statt `jobView`.
 *
 * EINE EINSCHRÄNKUNG, DIE DAZUGEHÖRT
 * Lesbar war von hier aus nur die Beschreibung von `regio-jobanzeiger.de`.
 * `stellenanzeigen.de` und `yourfirm.de` antworten aus diesem Land nicht
 * („Unfortunately, our service is not available in your country") — die
 * Adressen der beiden sind deshalb nach demselben Muster gebildet und NICHT
 * nachgelesen. Geprüft wird das beim ersten echten Schlüssel; bis dahin
 * steht es als Vermutung hier und in `JOBBOERSEN-SCHNITTSTELLE.md`.
 */

/** Die drei Börsen. `id` steht so in der Datenbank. */
export type BoersenId = 'stellenanzeigen' | 'regio-jobanzeiger' | 'yourfirm'

export interface Boerse {
  id: BoersenId
  name: string
  /** Basisadresse der Schnittstelle, ohne abschließenden Schrägstrich. */
  basis: string
  /** Wo der Kunde seinen Schlüssel findet. */
  schluesselQuelle: string
  /**
   * Ist diese Adresse aus der veröffentlichten Beschreibung ABGELESEN —
   * oder nach dem Muster der anderen gebildet? Siehe Kopf.
   */
  adresseGeprueft: boolean
}

export const BOERSEN: Boerse[] = [
  {
    id: 'stellenanzeigen',
    name: 'stellenanzeigen.de',
    basis: 'https://www.stellenanzeigen.de/kundenportal/api',
    schluesselQuelle: 'Kundenportal von stellenanzeigen.de',
    adresseGeprueft: false,
  },
  {
    id: 'regio-jobanzeiger',
    name: 'Regio-Jobanzeiger',
    basis: 'https://www.regio-jobanzeiger.de/kundenportal/api',
    schluesselQuelle: 'Kundenportal von regio-jobanzeiger.de',
    adresseGeprueft: true,
  },
  {
    id: 'yourfirm',
    name: 'Yourfirm',
    basis: 'https://www.yourfirm.de/kundenportal/api',
    schluesselQuelle: 'Kundenportal von yourfirm.de',
    adresseGeprueft: false,
  },
]

export function boerse(id: string): Boerse | null {
  return BOERSEN.find(b => b.id === id) ?? null
}

export function istBoersenId(wert: unknown): wert is BoersenId {
  return typeof wert === 'string' && BOERSEN.some(b => b.id === wert)
}

/* ── Was die Schnittstelle zurückgibt ──────────────────────────────────── */

/** Ein Konto aus `GET /accounts`. */
export interface Konto {
  identifier: string
  display: string
}

/** Die fünf Zähler je Anzeige, so wie sie heißen. */
export const ZAEHLER = [
  'Impressions',
  'Job View',
  'Qualified Jobview',
  'Application Action',
  'Job Apply Completed',
] as const

export type Zaehlername = typeof ZAEHLER[number]

/**
 * Wie die Zähler bei uns heißen.
 *
 * Übersetzt, weil „Qualified Jobview" in einer deutschen Oberfläche nichts
 * erklärt — und weil ein Feldname mit Leerzeichen in jeder zweiten
 * Verarbeitung stolpert.
 */
export const ZAEHLER_TEXT: Record<Zaehlername, string> = {
  'Impressions': 'Eingeblendet',
  'Job View': 'Anzeige geöffnet',
  'Qualified Jobview': 'Länger gelesen',
  'Application Action': 'Bewerbung begonnen',
  'Job Apply Completed': 'Bewerbung abgeschickt',
}

export interface Zaehlerstand {
  eingeblendet: number
  geoeffnet: number
  gelesen: number
  begonnen: number
  abgeschickt: number
}

export const KEINE_ZAEHLER: Zaehlerstand = {
  eingeblendet: 0, geoeffnet: 0, gelesen: 0, begonnen: 0, abgeschickt: 0,
}

/** Eine Anzeige, wie wir sie weiterverarbeiten. */
export interface Anzeige {
  jobId: string
  accountId: string
  accountName: string
  /** Die eigene Bestellnummer beim Anbieter — unser Anker zur eigenen Stelle. */
  externalOrderNr: string | null
  jobTitle: string
  /** „YYYY-MM-DD" oder was der Anbieter liefert; nicht umgerechnet. */
  fromDate: string | null
  toDate: string | null
  displayLink: string | null
  company: string
  location: string
  hasAddons: boolean
  zaehler: Zaehlerstand
}

/* ── Lesen, was zurückkommt ────────────────────────────────────────────── */

function alsText(wert: unknown): string {
  return typeof wert === 'string' ? wert : ''
}

function alsTextOderNull(wert: unknown): string | null {
  return typeof wert === 'string' && wert.length > 0 ? wert : null
}

function alsZahl(wert: unknown): number {
  return typeof wert === 'number' && Number.isFinite(wert) ? Math.trunc(wert) : 0
}

/**
 * Die Konten aus der Antwort von `GET /accounts`.
 *
 * Gibt eine leere Liste zurück, wenn die Antwort nicht die erwartete Form
 * hat. Ein Absturz wäre hier das Falsche: Die Schnittstelle gehört uns
 * nicht, sie kann sich ändern, und dann soll die Seite sagen „keine Konten
 * gefunden" statt weiß zu bleiben.
 */
export function kontenLesen(antwort: unknown): Konto[] {
  const roh = (antwort as { accounts?: unknown })?.accounts
  if (!Array.isArray(roh)) return []
  return roh
    .map(k => ({
      identifier: alsText((k as Konto)?.identifier),
      display: alsText((k as Konto)?.display),
    }))
    .filter(k => k.identifier.length > 0)
}

/**
 * Die Zähler einer Anzeige.
 *
 * `trackingDataByPortal.onlyPortal` — so heißt es in der Beschreibung. Der
 * Name lässt vermuten, dass dort später weitere Schlüssel neben `onlyPortal`
 * stehen können (etwa je Partnerportal). Deshalb wird hier über ALLE
 * Schlüssel summiert und nicht nur `onlyPortal` gelesen: Käme eines Tages
 * ein zweites dazu, zählten wir sonst zu wenig und niemand merkte es.
 */
export function zaehlerLesen(roh: unknown): Zaehlerstand {
  const portale = roh && typeof roh === 'object' ? roh as Record<string, unknown> : {}
  const summe = { ...KEINE_ZAEHLER }
  for (const eintrag of Object.values(portale)) {
    if (!eintrag || typeof eintrag !== 'object') continue
    const e = eintrag as Record<string, unknown>
    summe.eingeblendet += alsZahl(e['Impressions'])
    summe.geoeffnet += alsZahl(e['Job View'])
    summe.gelesen += alsZahl(e['Qualified Jobview'])
    summe.begonnen += alsZahl(e['Application Action'])
    summe.abgeschickt += alsZahl(e['Job Apply Completed'])
  }
  return summe
}

/**
 * Die Anzeigen aus einer Antwort von `GET /job-ads-with-tracking`.
 *
 * ACHTUNG, und das ist die Stelle, an der man sich vertut: `hydra:member`
 * ist NICHT die Liste der Anzeigen. Es ist eine Liste von Umschlägen, und
 * jeder Umschlag trägt `amountOfJobs`, `amountOfPages` und erst darin das
 * `data` mit den Anzeigen. So steht es in der Beschreibung, und so wird es
 * hier gelesen.
 */
export function anzeigenLesen(antwort: unknown): Anzeige[] {
  const mitglieder = (antwort as { 'hydra:member'?: unknown })?.['hydra:member']
  if (!Array.isArray(mitglieder)) return []

  const raus: Anzeige[] = []
  for (const umschlag of mitglieder) {
    const daten = (umschlag as { data?: unknown })?.data
    if (!Array.isArray(daten)) continue
    for (const a of daten) {
      const roh = a as Record<string, unknown>
      const jobId = alsText(roh?.jobId)
      if (!jobId) continue
      raus.push({
        jobId,
        accountId: alsText(roh.accountId),
        accountName: alsText(roh.accountName),
        externalOrderNr: alsTextOderNull(roh.externalOrderNr),
        jobTitle: alsText(roh.jobTitle),
        fromDate: alsTextOderNull(roh.fromDate),
        toDate: alsTextOderNull(roh.toDate),
        displayLink: alsTextOderNull(roh.displayLink),
        company: alsText(roh.company),
        location: alsText(roh.location),
        hasAddons: roh.hasAddons === true,
        zaehler: zaehlerLesen(roh.trackingDataByPortal),
      })
    }
  }
  return raus
}

/** Wie viele Anzeigen es insgesamt gibt — für die Anzeige des Fortschritts. */
export function gesamtzahl(antwort: unknown): number {
  return alsZahl((antwort as { 'hydra:totalItems'?: unknown })?.['hydra:totalItems'])
}

/**
 * Die nächste Seite — oder `null`.
 *
 * Der Anbieter liefert in `hydra:view` fertige Adressen. Gelesen wird daraus
 * nur die SEITENZAHL und nicht die Adresse selbst: Eine Adresse, die aus
 * einer fremden Antwort kommt und die wir dann mit unserem Schlüssel
 * aufrufen, ist eine Einladung, uns woanders hinzuschicken. Die Zahl ist
 * harmlos, die Adresse bauen wir selbst.
 */
export function naechsteSeite(antwort: unknown): number | null {
  const sicht = (antwort as { 'hydra:view'?: unknown })?.['hydra:view']
  const weiter = (sicht as { 'hydra:next'?: unknown })?.['hydra:next']
  if (typeof weiter !== 'string' || !weiter) return null
  const treffer = weiter.match(/[?&]page=(\d+)/)
  if (!treffer) return null
  const seite = Number(treffer[1])
  return Number.isFinite(seite) && seite > 1 ? seite : null
}

/* ── Anfragen bauen ────────────────────────────────────────────────────── */

export interface Abfrage {
  accountId: string
  page?: number
  itemsPerPage?: number
  jobTitle?: string
  fromDate?: string
  toDate?: string
  company?: string
  location?: string
  jobId?: string
  jobIds?: string[]
}

/** Die Beschreibung erlaubt höchstens 100 je Seite. */
export const MAX_JE_SEITE = 100

/**
 * Die Adresse für `GET /job-ads-with-tracking`.
 *
 * Alle Filter aus der Beschreibung sind hier abgebildet — auch die, die die
 * Oberfläche heute nicht benutzt. „Komplett umgesetzt" heißt, dass der
 * nächste, der einen Filter braucht, ihn vorfindet und nicht nachbaut.
 */
/**
 * §292 Die Basisadresse — fest, mit genau einer Ausnahme.
 *
 * Im Betrieb steht die Adresse im Programm und nirgends sonst. Für die
 * Prüfung braucht es trotzdem eine nachgebaute Börse auf demselben Rechner.
 *
 * ERSTER VERSUCH, UND WARUM ER NICHT TAUGTE
 * „Umleiten nur, wenn `NODE_ENV` nicht `production` ist." Klingt sicher, ist
 * aber beides nicht: `next start` setzt `production`, also griff die
 * Umleitung ausgerechnet dort nicht, wo geprüft wird — und als Riegel taugt
 * sie ohnehin wenig. Wer Umgebungsvariablen setzen kann, hat auch
 * `DATABASE_URL` und `SESSION_SECRET`; vor dem schützt keine Abfrage auf
 * `NODE_ENV`.
 *
 * DER RIEGEL IST DESHALB DAS ZIEL, NICHT DIE UMGEBUNG
 * Umgeleitet werden darf ausschließlich auf den eigenen Rechner — 127.0.0.1,
 * ::1 oder `localhost`. Damit kann diese Einstellung einen Zugangsschlüssel
 * niemals an einen fremden Server schicken, gleich wer sie setzt und in
 * welcher Umgebung. Das ist eine Eigenschaft der Sache und nicht eine
 * Vereinbarung, an die sich jemand halten muss.
 */
const EIGENER_RECHNER = /^(127\.0\.0\.1|\[::1\]|localhost)$/

export function basisAdresse(b: Boerse): string {
  const name = `JOBBOERSE_BASIS_${b.id.toUpperCase().replace(/-/g, '_')}`
  const roh = process.env[name]
  if (!roh) return b.basis
  try {
    const u = new URL(roh)
    if (!EIGENER_RECHNER.test(u.hostname) && u.host !== '[::1]') return b.basis
    return roh.replace(/\/+$/, '')
  } catch {
    return b.basis
  }
}

export function anzeigenAdresse(b: Boerse, abfrage: Abfrage): string {
  const u = new URL(`${basisAdresse(b)}/job-ads-with-tracking`)
  u.searchParams.set('accountId', abfrage.accountId)
  if (abfrage.page && abfrage.page > 1) u.searchParams.set('page', String(abfrage.page))
  // Null oder negativ ist keine Seitengröße, sondern eine fehlende Angabe:
  // Dann entscheidet der Anbieter. Auf 1 zu klemmen hieße eine Anfrage je
  // Anzeige.
  if (abfrage.itemsPerPage && abfrage.itemsPerPage > 0) {
    const n = Math.min(MAX_JE_SEITE, Math.trunc(abfrage.itemsPerPage))
    u.searchParams.set('itemsPerPage', String(n))
  }
  for (const [name, wert] of [
    ['jobTitle', abfrage.jobTitle], ['fromDate', abfrage.fromDate],
    ['toDate', abfrage.toDate], ['company', abfrage.company],
    ['location', abfrage.location], ['jobId', abfrage.jobId],
  ] as const) {
    if (wert) u.searchParams.set(name, wert)
  }
  // `jobIds[]` steht mit den eckigen Klammern im Namen — so verlangt es die
  // Beschreibung, und so erwartet es ein PHP-Server.
  for (const id of abfrage.jobIds ?? []) u.searchParams.append('jobIds[]', id)
  return u.toString()
}

export function kontenAdresse(b: Boerse): string {
  return `${basisAdresse(b)}/accounts`
}

/* ── Fehler ────────────────────────────────────────────────────────────── */

/**
 * Was dem Menschen gesagt wird, wenn die Börse nicht mitspielt.
 *
 * Die Beschreibung kennt zwei eigene Fehler: 401 mit `{message}` und 422 mit
 * `{message, errors}`. Beides wird hier zu einem Satz, der eine Handlung
 * nahelegt — „Unauthenticated" allein hilft niemandem weiter.
 */
export function fehlerText(status: number, koerper: unknown, name: string): string {
  const meldung = alsText((koerper as { message?: unknown })?.message)

  if (status === 401) {
    return `${name}: Der API-Schlüssel wurde nicht angenommen. Bitte im `
      + 'Kundenportal der Börse neu kopieren und hier erneut eintragen.'
  }
  if (status === 422) {
    const felder = (koerper as { errors?: Record<string, string[]> })?.errors
    const einzeln = felder && typeof felder === 'object'
      ? Object.entries(felder).map(([f, t]) => `${f}: ${(t ?? []).join(', ')}`).join('; ')
      : ''
    return `${name}: Die Abfrage wurde abgelehnt${einzeln ? ` — ${einzeln}` : ''}.`
  }
  if (status === 429) {
    return `${name}: Zu viele Abfragen. Bitte es später noch einmal versuchen.`
  }
  if (status >= 500) {
    return `${name}: Die Börse antwortet gerade nicht (Fehler ${status}). `
      + 'Das liegt nicht an den eigenen Daten — später erneut versuchen.'
  }
  return `${name}: Unerwartete Antwort (${status})${meldung ? ` — ${meldung}` : ''}.`
}

/* ── Die eigene Stelle dazu finden ─────────────────────────────────────── */

/** Für den Vergleich: Kleinschreibung, keine doppelten Leerzeichen, kein Rand. */
export function vereinfacht(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim()
}

export interface StelleKurz {
  id: string
  titel: string
  ort: string | null
}

/**
 * Welche eigene Stelle gehört zu dieser Anzeige?
 *
 * Zwei Wege, und die Reihenfolge ist wichtig:
 *
 *   1. Die Bestellnummer. Wer beim Schalten der Anzeige unsere Stellen-ID in
 *      das Feld „externe Bestellnummer" schreibt, bekommt eine eindeutige
 *      Verbindung — das ist der Weg, der auch dann trägt, wenn zwei Stellen
 *      gleich heißen.
 *   2. Titel und Ort. Der Notnagel für alles, was schon läuft. Er verlangt
 *      BEIDES: Zwei Filialen suchen dieselbe „Pflegefachkraft", und eine
 *      Zuordnung allein über den Titel würde die Zahlen der einen der
 *      anderen zuschreiben.
 *
 * Bleibt es mehrdeutig, wird NICHT zugeordnet. Eine falsche Zuordnung ist
 * schlimmer als keine: Sie sieht aus wie eine Antwort.
 */
export function stelleZuAnzeige(
  anzeige: Pick<Anzeige, 'externalOrderNr' | 'jobTitle' | 'location'>,
  stellen: StelleKurz[],
): string | null {
  const nummer = (anzeige.externalOrderNr ?? '').trim()
  if (nummer) {
    const treffer = stellen.find(s => s.id === nummer)
    if (treffer) return treffer.id
  }

  const titel = vereinfacht(anzeige.jobTitle)
  const ort = vereinfacht(anzeige.location)
  if (!titel) return null

  const passend = stellen.filter(s =>
    vereinfacht(s.titel) === titel && vereinfacht(s.ort ?? '') === ort)
  return passend.length === 1 ? passend[0].id : null
}

/**
 * Läuft die Anzeige an diesem Tag noch?
 *
 * `toDate` ist der letzte Tag, nicht der erste danach — eine Anzeige mit
 * `toDate` von heute läuft heute noch.
 */
export function laeuftNoch(anzeige: Pick<Anzeige, 'fromDate' | 'toDate'>, heute: string): boolean {
  const von = (anzeige.fromDate ?? '').slice(0, 10)
  const bis = (anzeige.toDate ?? '').slice(0, 10)
  if (von && heute < von) return false
  if (bis && heute > bis) return false
  return Boolean(von || bis)
}

/**
 * Wie viele von hundert Einblendungen zu einer abgeschickten Bewerbung
 * geführt haben — auf zwei Stellen.
 *
 * Null Einblendungen ergeben null und nicht „unendlich": Eine Anzeige, die
 * niemand gesehen hat, hat keine schlechte Quote, sondern keine.
 */
export function bewerbungsquote(z: Zaehlerstand): number {
  if (z.eingeblendet <= 0) return 0
  return Math.round((z.abgeschickt / z.eingeblendet) * 10000) / 100
}
