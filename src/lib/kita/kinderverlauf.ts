/**
 * §327 Der Verlauf der Anwesenheit EINES Kindes — und je Haus die Kinder, die
 * länger da waren als vereinbart. Reine Rechnung, ohne Datenbank (gelesen
 * wird in `kinderverlaufdaten.ts`).
 *
 * WAS ES IST
 * Das Gruppenbuch (§326) zeigt einen Tag oder einen Monat EINER GRUPPE. Wer
 * wissen will, wie oft ein bestimmtes Kind im Oktober da war, musste dort
 * eine Zeile suchen — und fand sie nicht mehr vollständig, wenn das Kind im
 * Oktober die Gruppe gewechselt hat. Der Verlauf ist dieselbe Frage vom Kind
 * aus: je Tag, was war, in welcher Gruppe auch immer.
 *
 * EINE RECHNUNG MIT DEM GRUPPENBUCH
 * Was an einem Tag bei dem Kind steht, entscheidet `buchstand` — dieselbe
 * Funktion wie im Buch. Sonst stünde ein Tag in der Akte als „abgemeldet" und
 * im Buch als „kein Betreuungstag".
 *
 * WAS ES NICHT IST
 * Keine Abrechnung. Der Abgleich mit der Betreuungszeit sagt, an welchen
 * Tagen ein Kind länger da war, als in der Akte vereinbart ist — er sagt
 * nicht, was das kostet, und nicht, ob es zu Recht geschah (eine Fachkraft
 * hat das Kind behalten, weil niemand kam).
 */

import { buchstand, istBetreuungstag, type Buchaufenthalt, type Buchstand } from './gruppenbuch'
import { gruppeAm, nurGemeldet, type BetreuungszeitKurz } from './tagesliste'
import {
  monatsabgleich, tagesabgleich, zeitenAm,
  type Betreuungsstand, type Monatsabgleich, type Tagesabgleich,
} from './betreuungszeit'

/**
 * Was an einem Tag bei dem Kind steht.
 *
 * Die Stände des Gruppenbuchs — ohne „woanders" (vom Kind aus gibt es kein
 * Woanders) und mit einem, den das Buch nicht braucht:
 *
 *   `ohne_gruppe`  Das Kind wurde betreut, es war ein Betreuungstag, und es
 *                  gehörte an dem Tag zu KEINER Gruppe. Es stand in keiner
 *                  Tagesliste; niemand konnte es anwesend buchen. „Fehlt"
 *                  wäre eine Aussage über das Kind — es ist aber eine über
 *                  die Akte.
 */
export type Verlaufsstand = Exclude<Buchstand, 'woanders'> | 'ohne_gruppe'

export interface Verlaufsaufenthalt {
  id: string
  unitId: string
  kommen: string
  gehen: string | null
  kommenQuelle: string
  gehenQuelle: string | null
  bestaetigt: boolean
}

export interface Verlaufstag {
  tag: string
  stand: Verlaufsstand
  /** War das Haus an dem Tag nicht offen — und warum? */
  ohneBetrieb: string | null
  /** Die Gruppe des Tages: in der das Kind gebucht war, sonst die, zu der es gehörte. `null`: keine. */
  unitId: string | null
  /** Alle Aufenthalte des Tages, nach dem Kommen geordnet — in welcher Gruppe auch immer. */
  aufenthalte: Verlaufsaufenthalt[]
  /** Der Tag gegen das, was für ihn vereinbart war (§327, `tagesabgleich`). */
  abgleich: Tagesabgleich
}

export interface Verlaufssumme extends Monatsabgleich {
  /** Betreuungstage, an denen das Kind abgemeldet war. */
  abgemeldet: number
  /** Betreuungstage, an denen es weder da noch abgemeldet war. Der heutige Tag zählt nicht, solange es noch kommen kann. */
  fehlt: number
  /** Tage mit einer Meldung der Eltern, die nie jemand bestätigt hat — keine Anwesenheit. */
  nurGemeldet: number
  /** Betreuungstage ohne Gruppe. */
  ohneGruppe: number
}

type Aufenthalt = Buchaufenthalt & { unitId: string; datum: string }

const geordnet = (aufenthalte: Aufenthalt[]): Verlaufsaufenthalt[] =>
  [...aufenthalte].sort((a, b) => a.kommen.localeCompare(b.kommen) || a.id.localeCompare(b.id)).map(a => ({
    id: a.id, unitId: a.unitId, kommen: a.kommen, gehen: a.gehen,
    kommenQuelle: a.kommenQuelle, gehenQuelle: a.gehenQuelle, bestaetigt: !nurGemeldet(a),
  }))

/**
 * Der Verlauf eines Kindes über aufeinanderfolgende Tage.
 *
 * WELCHE TAGE DARIN STEHEN
 * Die Tage, an denen das Kind betreut wurde (erster und letzter Tag zählen) —
 * und jeder Tag mit einem Aufenthalt, auch außerhalb davon: Der Aufenthalt ist
 * die Unterlage, und er verschwindet nicht, weil jemand den Beginn der
 * Betreuung später eingetragen hat.
 */
export function verlaufRechnen(e: {
  tage: string[]
  heute: string
  kind: { betreuungVon: string; betreuungBis: string | null }
  zugehoerigkeiten: { unitId: string; von: string; bis: string | null }[]
  aufenthalte: Aufenthalt[]
  abwesenheiten: { von: string; bis: string }[]
  /** Die Betreuungszeiten, wie sie HEUTE in der Akte stehen. */
  zeiten: BetreuungszeitKurz[]
  /** Frühere Fassungen: was bis zu einem Tag galt. */
  staende: Betreuungsstand[]
  /** Die Tage, an denen das Haus nicht offen war — mit dem Grund. */
  ohneBetrieb: Record<string, string>
}): { tage: Verlaufstag[]; summe: Verlaufssumme } {
  const tage: Verlaufstag[] = []
  for (const tag of e.tage) {
    const amTag = geordnet(e.aufenthalte.filter(a => a.datum === tag))
    const betreut = e.kind.betreuungVon <= tag && (!e.kind.betreuungBis || tag <= e.kind.betreuungBis)
    if (!betreut && amTag.length === 0) continue

    const zeiten = zeitenAm(e.zeiten, e.staende, tag)
    const gruppe = gruppeAm(e.zugehoerigkeiten, tag)
    const erwartet = betreut && !e.ohneBetrieb[tag] && istBetreuungstag(zeiten, tag)
    const stand: Verlaufsstand = amTag.length === 0 && erwartet && !gruppe
      ? 'ohne_gruppe'
      // `woanders: false` — damit kommt „woanders" nie zurück.
      : buchstand({
        hier: amTag.map(a => ({ kommen: a.kommen, gehen: a.gehen, bestaetigtAm: a.bestaetigt ? 'bestaetigt' : null })),
        woanders: false,
        abgemeldet: e.abwesenheiten.some(a => a.von <= tag && tag <= a.bis),
        betreuungstag: erwartet,
        tag, heute: e.heute,
      }) as Verlaufsstand

    tage.push({
      tag, stand,
      ohneBetrieb: e.ohneBetrieb[tag] ?? null,
      unitId: (amTag.find(a => a.bestaetigt) ?? amTag[0])?.unitId ?? gruppe,
      aufenthalte: amTag,
      abgleich: tagesabgleich(amTag, zeiten, tag),
    })
  }

  const wie = (s: Verlaufsstand) => tage.filter(t => t.stand === s).length
  return {
    tage,
    summe: {
      ...monatsabgleich(tage.map(t => t.abgleich)),
      abgemeldet: wie('abgemeldet'),
      fehlt: wie('fehlt'),
      nurGemeldet: wie('gemeldet'),
      ohneGruppe: wie('ohne_gruppe'),
    },
  }
}

// ── Je Haus: wer länger da war als vereinbart ──────────────────────────────

export interface Mehrzeile {
  id: string
  vorname: string
  nachname: string
  /** Die Gruppe, in der das Kind im Zeitraum zuletzt bestätigt anwesend war. */
  unitId: string
  abgleich: Monatsabgleich
}

export interface Mehrbetreuung {
  /** Kinder, die an mindestens einem Tag über die Toleranz hinaus länger da waren als vereinbart — die mit den meisten Minuten zuerst. */
  zeilen: Mehrzeile[]
  /** Kinder mit bestätigter Anwesenheit im Zeitraum — die Grundgesamtheit der Liste. */
  kinderAnwesend: number
  /** Davon: Kinder, für die an KEINEM ihrer Tage Zeiten eingetragen waren. Für sie gibt es nichts abzugleichen. */
  kinderOhneZeiten: number
  /** Tage (über alle Kinder) mit einem Aufenthalt ohne Gehzeit — ihre Dauer fehlt in allen Zahlen. */
  tageOhneGehzeit: number
}

/**
 * Alle Kinder eines Hauses gegen ihre Betreuungszeiten, für einen Zeitraum.
 *
 * Gerechnet wird je Kind und Tag mit `tagesabgleich` — derselben Funktion wie
 * im Verlauf der Akte. Die Liste und die Akte, die sich aus ihr öffnet, zeigen
 * deshalb dieselben Zahlen.
 */
export function mehrbetreuungRechnen(e: {
  tage: string[]
  kinder: { id: string; vorname: string; nachname: string }[]
  aufenthalte: (Aufenthalt & { kindId: string })[]
  zeiten: (BetreuungszeitKurz & { kindId: string })[]
  staende: (Betreuungsstand & { kindId: string })[]
}): Mehrbetreuung {
  const zeilen: Mehrzeile[] = []
  const imZeitraum = new Set(e.tage)
  let kinderAnwesend = 0
  let kinderOhneZeiten = 0
  let tageOhneGehzeit = 0

  for (const kind of e.kinder) {
    const eigene = e.aufenthalte.filter(a => a.kindId === kind.id)
    if (eigene.length === 0) continue
    const zeiten = e.zeiten.filter(z => z.kindId === kind.id)
    const staende = e.staende.filter(s => s.kindId === kind.id)

    const abgleich = monatsabgleich(e.tage.map(tag =>
      tagesabgleich(geordnet(eigene.filter(a => a.datum === tag)), zeitenAm(zeiten, staende, tag), tag)))
    if (abgleich.tage === 0) continue

    kinderAnwesend++
    tageOhneGehzeit += abgleich.tageOhneGehzeit
    if (abgleich.tageOhneZeiten === abgleich.tage) kinderOhneZeiten++
    if (abgleich.tageUeberschritten === 0) continue

    // `abgleich.tage > 0` heißt: Es gibt im Zeitraum einen bestätigten Aufenthalt — der jüngste nennt die Gruppe.
    const letzter = eigene.filter(a => !nurGemeldet(a) && imZeitraum.has(a.datum))
      .reduce((m, a) => (a.datum > m.datum || (a.datum === m.datum && a.kommen > m.kommen) ? a : m))
    zeilen.push({ id: kind.id, vorname: kind.vorname, nachname: kind.nachname, unitId: letzter.unitId, abgleich })
  }

  zeilen.sort((a, b) =>
    b.abgleich.mehr - a.abgleich.mehr
    || a.vorname.localeCompare(b.vorname, 'de') || a.nachname.localeCompare(b.nachname, 'de') || a.id.localeCompare(b.id))
  return { zeilen, kinderAnwesend, kinderOhneZeiten, tageOhneGehzeit }
}
