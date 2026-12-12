import { alle, einreihen, type Vorgang } from '../warteschlange'

/**
 * §313 Eine Meldung der Eltern absenden — und merken, wenn kein Netz da ist.
 *
 * Läuft im Browser. Benutzt von „Meine Kinder" und von der Seite an der Tür;
 * beide sollen sich gleich verhalten, wenn das Telefon gerade kein Netz hat.
 *
 * WANN DIE UHRZEIT DES TELEFONS MITGEHT — UND WANN NICHT
 * Nur bei einer GEMERKTEN Meldung. Geht die Meldung sofort durch, gilt die
 * Uhr des Servers: Ein Telefon, dessen Uhr zehn Minuten nachgeht, soll nicht
 * jede Ankunft zehn Minuten früher eintragen. Erst wenn die Meldung wirklich
 * später ankommt als sie entstand, ist die Uhr des Telefons die bessere
 * Auskunft — eine ungenaue Uhrzeit des Tippens schlägt eine genaue Uhrzeit
 * des Hochladens.
 *
 * EINE ANFRAGE, DIE HÄNGT, IST WIE KEINE
 * Das Netz an einer Kita-Tür ist selten ganz weg — es ist fast weg: Das WLAN
 * reicht mit einem Balken bis in die Garderobe, und die Anfrage hängt, statt
 * zu scheitern. Wer ein Kind auf dem Arm hat, wartet darauf keine halbe
 * Minute. Nach `FRIST_MS` gilt die Anfrage als nicht angekommen und wird
 * gemerkt.
 *
 * Kam sie doch an und nur die Antwort nicht zurück, schickt die
 * Warteschlange dieselbe Meldung ein zweites Mal. Das ist ungefährlich: Der
 * Server beantwortet eine Meldung, die schon steht, mit „schon so" und
 * ändert nichts.
 */

/** So lange darf eine Meldung unterwegs sein, bevor sie als nicht angekommen gilt. */
export const FRIST_MS = 8000

/**
 * Was Eltern lesen, wenn die Seite den Stand nicht abrufen kann — an der Tür
 * und in „Meine Kinder" derselbe Satz. Er sagt nicht „offline" und nicht
 * „Fehler", sondern was das für sie heißt und was sie tun können.
 */
export const OHNE_NETZ_HINWEIS = 'Die Einrichtung ist gerade nicht zu erreichen. Das Telefon weiß '
  + 'deshalb nicht, ob Ihr Kind schon gemeldet ist — tippen Sie, was zutrifft. Die Meldung wird '
  + 'nachgereicht, sobald wieder Netz da ist.'

export interface Elternmeldung {
  kindId: string
  aktion: 'da' | 'weg'
  /** Die Kennung des Türschilds, wenn dort getippt wurde. */
  tuer?: string
}

export type Meldeausgang =
  /** Der Server hat geantwortet — mit Erfolg oder mit einer Begründung. */
  | { art: 'gesendet'; ok: boolean; status: number; body: Record<string, any> }
  /**
   * Kein Netz: gemerkt, wird nachgereicht. `um` ist die Uhrzeit des Tippens,
   * `vorgangId` der Eintrag in der Warteschlange — damit sich ein Versehen
   * zurücknehmen lässt, solange es das Telefon noch nicht verlassen hat.
   */
  | { art: 'gemerkt'; um: string; vorgangId: string }
  /** Kein Netz, und merken ließ es sich auch nicht (privates Fenster, voller Speicher). */
  | { art: 'verloren' }

/** „HH:MM" nach der Uhr dieses Telefons — nur für die Anzeige „gemerkt um …". */
function uhrzeitHier(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export async function elternMelden(meldung: Elternmeldung): Promise<Meldeausgang> {
  const getippt = new Date()
  const abbruch = new AbortController()
  const frist = setTimeout(() => abbruch.abort(), FRIST_MS)
  try {
    const r = await fetch('/api/eltern/meldung', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(meldung),
      signal: abbruch.signal,
    })
    const body = await r.json().catch(() => ({})) as Record<string, any>
    // 503 mit „offline" ist die Antwort des Zwischenspeichers der App, wenn
    // die Anfrage das Telefon gar nicht verlassen hat — dasselbe wie kein Netz.
    if (!(r.status === 503 && body.error === 'offline')) {
      return { art: 'gesendet', ok: r.ok, status: r.status, body }
    }
  } catch { /* kein Netz, oder die Frist ist um — unten wird gemerkt */ }
  finally { clearTimeout(frist) }

  const { ok, vorgang } = einreihen('kindmeldung', '/api/eltern/meldung', {
    ...meldung, getipptAm: getippt.toISOString(),
  })
  return ok && vorgang
    ? { art: 'gemerkt', um: uhrzeitHier(getippt), vorgangId: vorgang.id }
    : { art: 'verloren' }
}

// ── Was das Telefon sich über die Kinder merkt ─────────────────────────────

/**
 * §313 Ohne Netz weiß die Seite nicht, welche Kinder zu diesem Zugang
 * gehören — die Antwort darauf kommt vom Server. Damit sich trotzdem melden
 * lässt, merkt sich das Telefon beim letzten Besuch MIT Netz das Nötigste:
 * die Kennung und den VORNAMEN. Sonst nichts — keinen Nachnamen, keine
 * Gruppe, keinen Stand, keine Kontakte.
 *
 * Gemerkt wird an zwei Stellen: für „Meine Kinder" alle eigenen Kinder, für
 * jede Tür die Kinder, die an diese Tür gehören. Beim Abmelden wird beides
 * gelöscht (`gemerkteKinderVergessen`) — das Telefon kann danach jemand
 * anderem gehören.
 */
export interface GemerktesKind { id: string; vorname: string }

/** Unter diesem Namen liegen die eigenen Kinder für „Meine Kinder". */
export const KINDER_SCHLUESSEL = 'okun_eltern_kinder'
const TUER_VORSATZ = 'okun_tuer_'
/** Unter diesem Namen liegen die Kinder, die an eine bestimmte Tür gehören. */
export const tuerSchluessel = (kennung: string) => `${TUER_VORSATZ}${kennung}`

export function kinderMerken(schluessel: string, kinder: GemerktesKind[]): void {
  try {
    window.localStorage.setItem(schluessel,
      JSON.stringify(kinder.map(k => ({ id: k.id, vorname: k.vorname }))))
  } catch { /* ohne Speicher gibt es ohne Netz eben keine Namen */ }
}

export function gemerkteKinder(schluessel: string): GemerktesKind[] {
  try {
    const wert = JSON.parse(window.localStorage.getItem(schluessel) ?? '[]')
    return Array.isArray(wert)
      ? wert.filter(k => k && typeof k.id === 'string' && typeof k.vorname === 'string')
      : []
  } catch { return [] }
}

/** Beim Abmelden: Was dieses Telefon über Kinder weiß, geht mit. */
export function gemerkteKinderVergessen(): void {
  try {
    const speicher = window.localStorage
    const weg: string[] = []
    for (let i = 0; i < speicher.length; i++) {
      const name = speicher.key(i)
      if (name && (name === KINDER_SCHLUESSEL || name.startsWith(TUER_VORSATZ))) weg.push(name)
    }
    weg.forEach(name => speicher.removeItem(name))
  } catch { /* nichts gemerkt, nichts zu vergessen */ }
}

/** Die Meldungen der Eltern, die noch im Telefon warten — für die Anzeige. */
export function wartendeMeldungen(): {
  vorgangId: string; kindId: string; aktion: 'da' | 'weg'; um: string
}[] {
  return alle()
    .filter((v: Vorgang) => v.art === 'kindmeldung'
      && typeof v.daten.kindId === 'string' && (v.daten.aktion === 'da' || v.daten.aktion === 'weg'))
    .map(v => {
      const getippt = new Date(String(v.daten.getipptAm ?? v.erzeugtAm))
      return {
        vorgangId: v.id, kindId: v.daten.kindId as string, aktion: v.daten.aktion as 'da' | 'weg',
        um: Number.isNaN(getippt.getTime()) ? '' : uhrzeitHier(getippt),
      }
    })
}
