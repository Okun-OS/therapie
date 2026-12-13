/**
 * §385 Die Gruppengeräte auf der Seite der Leitung und die Karte für die
 * eigene PIN — ihre Regeln für sich, ohne Browser und ohne Datenbank.
 *
 * Was hier steht, entscheidet nichts: Der Server prüft jeden Namen, jeden
 * Code und jede PIN noch einmal. Hier steht, was ein Mensch LIEST — und das
 * soll sich prüfen lassen, ohne eine Seite aufzubauen.
 */
import { BEZEICHNUNG_MAX, pinPruefen, type Pinpruefung } from './geraet'

/** Alle Uhrzeiten dieser Seite sind die der Einrichtung, nicht die des Geräts, das sie anzeigt. */
const BERLIN = 'Europe/Berlin'
const uhrzeit = (d: Date) => d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: BERLIN })
const datum = (d: Date) => d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: BERLIN })
const zeit = (iso: string | null | undefined): Date | null => {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

// ── 1. Der Name eines Geräts ─────────────────────────────────────────────

/**
 * Der Vorschlag für den Namen: „Tablet" und die Gruppe. Gekürzt auf das, was
 * der Server annimmt — ein Vorschlag, den er abweist, wäre keiner.
 */
export function geraetevorschlag(gruppe: string | null | undefined): string {
  const g = (gruppe ?? '').trim().replace(/\s+/g, ' ')
  return (g ? `Tablet ${g}` : 'Tablet').slice(0, BEZEICHNUNG_MAX).trim()
}

/** Was abgeschickt wird: das Getippte — oder, leer gelassen, der Vorschlag. */
export function geraetename(getippt: string, gruppe: string | null | undefined): string {
  return getippt.trim().replace(/\s+/g, ' ') || geraetevorschlag(gruppe)
}

// ── 2. Was die Leitung zu einem Gerät liest ──────────────────────────────

export interface GeraetFuerLeitung {
  zustand: 'wartet' | 'gekoppelt' | 'offen'
  codeBis: string | null
  gekoppeltAm: string | null
  zuletztAm: string | null
  entsperrt: boolean
}

export interface Geraetestand {
  /** Für die Farbe des Schildchens. */
  marke: 'wartet' | 'verbunden' | 'entsperrt' | 'abgelaufen'
  schild: string
  satz: string
}

/**
 * Das Schildchen und der Satz zu einem Gerät.
 *
 * „Zuletzt benutzt" steht nur da, wenn es NACH dem Verbinden war: Bekommt ein
 * Gerät einen neuen Code und ein neues Tablet, bleibt in der Datenbank der
 * Zeitpunkt des alten stehen — und „zuletzt benutzt am Dienstag" unter einem
 * Tablet, das seit Mittwoch verbunden ist, wäre eine Auskunft über ein
 * anderes Tablet.
 *
 * OHNE UHR. Zu einem wartenden Gerät steht, BIS WANN sein Code gilt, nicht
 * „noch N Minuten": Die Zeile wird einmal geladen und bleibt stehen, und ein
 * „noch 12 Minuten", das eine halbe Stunde alt ist, ist falsch — „bis 14:32
 * Uhr" bleibt wahr, wie lange die Seite auch offen ist, und hängt nicht an
 * der Uhr des Rechners, der sie zeigt.
 */
export function geraetestand(g: GeraetFuerLeitung): Geraetestand {
  if (g.zustand === 'gekoppelt') {
    const seit = zeit(g.gekoppeltAm)
    const zuletzt = zeit(g.zuletztAm)
    const benutzt = zuletzt && (!seit || zuletzt.getTime() >= seit.getTime())
    const satz = [
      seit ? `Verbunden seit dem ${datum(seit)}.` : 'Verbunden.',
      benutzt
        ? `Zuletzt benutzt am ${datum(zuletzt)} um ${uhrzeit(zuletzt)} Uhr.`
        : 'Seitdem hat es noch niemand entsperrt.',
    ].join(' ')
    return g.entsperrt
      ? { marke: 'entsperrt', schild: 'gerade entsperrt', satz }
      : { marke: 'verbunden', schild: 'verbunden', satz }
  }
  if (g.zustand === 'wartet') {
    const bis = zeit(g.codeBis)
    return {
      marke: 'wartet', schild: 'wartet auf das Tablet',
      satz: `${bis ? `Der Code gilt bis ${uhrzeit(bis)} Uhr.` : 'Der Code gilt noch.'} Wer ihn nicht mehr hat, holt einen neuen.`,
    }
  }
  return {
    marke: 'abgelaufen', schild: 'Code abgelaufen',
    satz: 'Der Code ist abgelaufen, bevor ein Tablet ihn eingelöst hat. Mit „Neuer Code“ geht es weiter.',
  }
}

// ── 3. Der Code, den die Leitung am Tablet eintippt ──────────────────────

/**
 * Die Adresse, die am Tablet geöffnet wird — ohne „https://": So tippt man
 * sie ab, und der Browser ergänzt den Rest.
 */
export function geraeteadresse(ursprung: string): string {
  return `${ursprung.replace(/^https?:\/\//, '').replace(/\/+$/, '')}/geraet`
}

/**
 * Wie lange der gezeigte Code noch gilt.
 *
 * `abgelaufen` schon bei null Sekunden: Ein Code, der „noch 3 Sekunden"
 * gilt, ist am Tablet nicht mehr zu tippen.
 */
export function codefrist(bisIso: string | null | undefined, jetzt: Date): { abgelaufen: boolean; satz: string } {
  const bis = zeit(bisIso)
  if (!bis) return { abgelaufen: true, satz: 'Der Code gilt nicht mehr.' }
  const sekunden = Math.floor((bis.getTime() - jetzt.getTime()) / 1000)
  if (sekunden <= 0) return { abgelaufen: true, satz: `Der Code ist seit ${uhrzeit(bis)} Uhr abgelaufen.` }
  const minuten = Math.ceil(sekunden / 60)
  return {
    abgelaufen: false,
    satz: `Gilt noch ${minuten === 1 ? 'eine Minute' : `${minuten} Minuten`} (bis ${uhrzeit(bis)} Uhr) — und ein einziges Mal.`,
  }
}

/**
 * Die Uhr des SERVERS, so gut die Seite sie kennt — für die Frist eines Codes.
 *
 * Der Server setzt `codeBis` auf „jetzt + `codeMinuten`" und schickt beides
 * mit. Daraus folgt, wie spät es bei ihm war, als er den Code ausgab; von da
 * an zählt die Seite mit ihrer eigenen Uhr nur noch die VERSTRICHENE Zeit
 * (`lokalJetzt − lokalBeimZeigen`). Geht die Uhr des Rechners zehn Minuten
 * vor oder nach, stimmt die Frist trotzdem — mit `new Date()` gegen
 * `codeBis` gerechnet stünde dort „abgelaufen" unter einem Code, der noch
 * fünf Minuten gilt, oder umgekehrt.
 */
export function serveruhr(bisIso: string | null | undefined, codeMinuten: number, lokalBeimZeigen: number, lokalJetzt: number): Date {
  const bis = zeit(bisIso)
  if (!bis) return new Date(lokalJetzt)
  return new Date(bis.getTime() - codeMinuten * 60_000 + Math.max(0, lokalJetzt - lokalBeimZeigen))
}

/** Der Code, den die Seite gerade zeigt. Er steht nur im Speicher dieser Seite — neu geladen, ist er fort. */
export interface Codeblatt {
  geraetId: string
  bezeichnung: string
  code: string
  /** `codeBis` aus der Antwort des Servers. */
  bis: string | null
  /** `codeMinuten` aus derselben Antwort. */
  minuten: number
  /** Die Uhr dieses Rechners, als die Antwort kam. */
  gezeigtUm: number
}

export interface Blattstand {
  /**
   *   wartet       der Code gilt, noch hat ihn kein Tablet eingelöst
   *   verbunden    ein Tablet hat sich verbunden, NACHDEM dieser Code ausgegeben wurde
   *   abgelaufen   die Frist ist um
   *   ersetzt      jemand hat für dasselbe Gerät inzwischen einen neueren Code geholt
   *   fort         das Gerät wurde inzwischen ausgeschaltet
   */
  art: 'wartet' | 'verbunden' | 'abgelaufen' | 'ersetzt' | 'fort'
  satz: string
}

/**
 * Was unter dem gezeigten Code steht — aus dem Blatt und der Zeile des Geräts
 * in der Liste.
 *
 * „VERBUNDEN" HEISST: NACH DIESEM CODE. Ein Gerät, das schon ein Tablet hatte,
 * steht in der Liste als „gekoppelt" — bis der neue Code es abmeldet. Käme
 * eine Auskunft von VOR dem neuen Code hier an, stünde unter dem frischen
 * Code „Das Tablet ist verbunden", und die Leitung ginge weg, während das
 * Tablet im Gruppenraum nach einem Code fragt. Deshalb zählt nicht der
 * Zustand allein, sondern der Zeitpunkt: verbunden frühestens, als der Code
 * ausgegeben wurde. Beide Zeiten stammen vom Server (`gekoppeltAm`, und
 * `bis − minuten` — so setzt er die Frist); die Uhr dieses Rechners kommt
 * darin nicht vor.
 *
 * `geraet` ist `undefined`, wenn das Gerät nicht mehr in der Liste steht.
 */
export function blattstand(
  blatt: Codeblatt, geraet: (GeraetFuerLeitung) | undefined, lokalJetzt: number,
): Blattstand {
  if (!geraet) return { art: 'fort', satz: 'Dieses Gerät wurde inzwischen ausgeschaltet. Der Code gilt nicht mehr.' }
  const bis = zeit(blatt.bis)
  const ausgabe = bis ? bis.getTime() - blatt.minuten * 60_000 : null
  const gekoppelt = zeit(geraet.gekoppeltAm)
  if (geraet.zustand === 'gekoppelt' && gekoppelt && ausgabe !== null && gekoppelt.getTime() >= ausgabe) {
    return {
      art: 'verbunden',
      satz: 'Das Tablet ist verbunden. Entsperren kann es jede Fachkraft dieses Hauses, die eine PIN festgelegt hat.',
    }
  }
  if (geraet.zustand === 'wartet' && geraet.codeBis !== blatt.bis) {
    return { art: 'ersetzt', satz: 'Für dieses Gerät wurde inzwischen ein neuer Code geholt. Dieser hier gilt nicht mehr.' }
  }
  const frist = codefrist(blatt.bis, serveruhr(blatt.bis, blatt.minuten, blatt.gezeigtUm, lokalJetzt))
  if (frist.abgelaufen) return { art: 'abgelaufen', satz: frist.satz }
  // Der Server sagt „abgelaufen", die Rechnung hier noch nicht: Es gilt, was der Server sagt.
  if (geraet.zustand === 'offen') return { art: 'abgelaufen', satz: 'Der Code gilt nicht mehr.' }
  return { art: 'wartet', satz: frist.satz }
}

// ── 4. Wer eine PIN hat ──────────────────────────────────────────────────

/**
 * Die Zeile zu einer Person mit PIN: seit wann — und ob sie gerade ruht.
 *
 * OB sie ruht, sagt der Server (`pauseBis` ist nur gesetzt, solange die Pause
 * läuft). Hier wird nicht noch einmal gegen die Uhr des Rechners verglichen:
 * Ginge die zwanzig Minuten vor, verschwände eine Pause, die es gibt.
 */
export function pinzeile(p: { gesetztAm: string | null; pauseBis: string | null }): { seit: string; ruht: string | null } {
  const gesetzt = zeit(p.gesetztAm)
  const pause = zeit(p.pauseBis)
  return {
    seit: gesetzt ? `PIN seit dem ${datum(gesetzt)}` : 'hat eine PIN',
    ruht: pause ? `ruht bis ${uhrzeit(pause)} Uhr` : null,
  }
}

// ── 5. Die eigene PIN ────────────────────────────────────────────────────

export const PIN_LEER = 'Bitte tipp eine PIN ein.'
export const PIN_UNGLEICH = 'Die beiden Eingaben sind nicht gleich. Bitte tipp die PIN noch einmal.'

/**
 * Die eigene PIN vor dem Abschicken: dieselben Regeln wie am Server
 * (`pinPruefen`) — und dass beide Eingaben gleich sind. Die PIN steht beim
 * Tippen als Punkte da; ein Vertipper fiele sonst erst am Tablet auf, vor
 * einer Gruppe Kinder, nach dem fünften Versuch.
 *
 * Die Regeln zuerst: Wer „1111" zweimal richtig tippt, soll lesen, warum es
 * nicht geht, und wer sich bei einer zu kurzen PIN vertippt, erst das.
 *
 * Ein leeres Feld bekommt seinen eigenen Satz: `pinPruefen('')` sagt „Die PIN
 * besteht nur aus Ziffern" — richtig, aber keine Antwort für jemanden, der
 * noch gar nichts getippt hat.
 */
export function pinEingabe(pin: string, wiederholung: string): Pinpruefung {
  if (pin === '') return { ok: false, fehler: PIN_LEER }
  const p = pinPruefen(pin)
  if (!p.ok) return p
  if (pin !== wiederholung) return { ok: false, fehler: PIN_UNGLEICH }
  return p
}

/**
 * Was auf der Karte steht, bevor jemand etwas tippt.
 *
 *   zeigen   Die Karte gibt es nur, wo sie zu etwas führt: wenn im Haus ein
 *            Gerät steht — oder schon eine PIN da ist (die soll man auch dann
 *            löschen können, wenn das letzte Tablet abgebaut wurde). Auf der
 *            Seite der Leitung steht sie immer (`immer`): Dort richtet jemand
 *            gerade das erste Gerät ein.
 */
export function pinkarte(
  stand: { moeglich: boolean; gesetzt: boolean; gesetztAm: string | null; pauseBis: string | null; geraetImHaus: boolean },
  immer = false,
): { zeigen: boolean; titel: string; satz: string; ruht: string | null } {
  const zeigen = immer || (stand.moeglich && (stand.geraetImHaus || stand.gesetzt))
  if (!stand.moeglich) {
    return {
      zeigen, titel: 'Deine PIN fürs Gruppengerät', ruht: null,
      satz: 'Dieser Zugang gehört zu keiner Person im Team. Eine PIN gehört immer zu einer Person — am Gruppengerät steht ihr Name an allem, was sie bucht.',
    }
  }
  const gesetzt = zeit(stand.gesetztAm)
  const pause = zeit(stand.pauseBis)
  return {
    zeigen,
    titel: 'Deine PIN fürs Gruppengerät',
    satz: stand.gesetzt
      ? `Du hast eine PIN${gesetzt ? ` (festgelegt am ${datum(gesetzt)})` : ''}. Sehen kann sie niemand, auch du nicht — wer sie vergessen hat, legt eine neue fest.`
      : 'Du hast noch keine PIN. Ohne PIN kannst du das Tablet im Gruppenraum nicht entsperren.',
    // Ob sie ruht, sagt der Server — siehe `pinzeile`.
    ruht: pause
      ? `Deine PIN ruht bis ${uhrzeit(pause)} Uhr — am Tablet wurde sie zu oft falsch eingegeben. Eine neue PIN gilt sofort.`
      : null,
  }
}
