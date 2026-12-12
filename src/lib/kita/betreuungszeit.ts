/**
 * §327 Die Betreuungszeit bekommt eine Geschichte — und der Abgleich mit ihr.
 * Reine Rechnung, ohne Datenbank.
 *
 * WARUM EINE GESCHICHTE
 * `KindBetreuungszeit` ist, was HEUTE vereinbart ist: je Wochentag eine Zeile.
 * Wer die Zeiten änderte, überschrieb sie — und alles, was über vergangene
 * Tage rechnet, rechnete danach mit den neuen. Das Gruppenbuch (§326) sagte
 * das auf dem Bildschirm („wie sie heute in der Kinderakte stehen"); für den
 * Abgleich, um den es hier geht, reicht ein Hinweis nicht: „Im März war das
 * Kind an zwölf Tagen länger da als vereinbart" ist falsch, wenn im März
 * etwas anderes vereinbart war.
 *
 * WIE
 * Die geltenden Zeiten bleiben, wo sie sind — alle, die HEUTE lesen
 * (Tagesliste, Personalbedarf, „nicht erschienen"), ändern sich nicht. Wird
 * die Woche geändert, wandert die ALTE Fassung in `KindBetreuungsstand`:
 * „galt bis einschließlich …". Gelesen wird rückwärts: Für einen Tag gilt die
 * älteste abgelegte Fassung, die bis zu diesem Tag oder länger galt — gibt es
 * keine, die von heute.
 *
 * WAS DAS NICHT WEISS
 * Änderungen aus der Zeit, bevor es diese Geschichte gab. Wer die Zeiten im
 * Sommer überschrieben hat, hat die alten nicht mehr; für die Monate davor
 * rechnet auch diese Datei mit dem, was seither in der Akte steht.
 */

import { wochentagVon, type BetreuungszeitKurz } from './tagesliste'

/** Eine abgelegte Fassung: Diese Zeiten galten bis einschließlich `gueltigBis`. */
export interface Betreuungsstand {
  gueltigBis: string
  zeiten: BetreuungszeitKurz[]
}

const UHRZEIT = /^([01]\d|2[0-3]):[0-5]\d$/

/**
 * Die Zeiten aus einer abgelegten Fassung lesen. Was nicht nach einer Zeit
 * aussieht, zählt nicht — eine beschädigte Zeile darf keine Rechnung umwerfen.
 */
export function zeitenAus(gespeichert: unknown): BetreuungszeitKurz[] {
  if (!Array.isArray(gespeichert)) return []
  const zeiten: BetreuungszeitKurz[] = []
  for (const roh of gespeichert) {
    if (!roh || typeof roh !== 'object') continue
    const { wochentag, von, bis } = roh as Record<string, unknown>
    if (typeof wochentag !== 'number' || !Number.isInteger(wochentag) || wochentag < 1 || wochentag > 7) continue
    if (typeof von !== 'string' || typeof bis !== 'string' || !UHRZEIT.test(von) || !UHRZEIT.test(bis)) continue
    zeiten.push({ wochentag, von, bis })
  }
  return zeiten
}

/**
 * Die Betreuungszeiten, die an diesem Tag galten.
 *
 * Von den abgelegten Fassungen, die bis zu diesem Tag oder länger galten, die
 * ÄLTESTE: Sie ist die, die an dem Tag in der Akte stand. Gibt es keine, hat
 * sich seither nichts geändert — dann gelten die von heute.
 */
export function zeitenAm(aktuell: BetreuungszeitKurz[], staende: Betreuungsstand[], tag: string): BetreuungszeitKurz[] {
  let treffer: Betreuungsstand | null = null
  for (const s of staende) {
    if (s.gueltigBis >= tag && (!treffer || s.gueltigBis < treffer.gueltigBis)) treffer = s
  }
  return treffer ? treffer.zeiten : aktuell
}

const schluessel = (zeiten: BetreuungszeitKurz[]) =>
  zeiten.map(z => `${z.wochentag}|${z.von}|${z.bis}`).sort().join(' ')

/** Sind das dieselben Zeiten — gleich in welcher Reihenfolge? */
export function gleicheZeiten(a: BetreuungszeitKurz[], b: BetreuungszeitKurz[]): boolean {
  return schluessel(a) === schluessel(b)
}

/**
 * Darf die Woche zu diesem Tag geändert werden — und muss die alte Fassung
 * abgelegt werden?
 *
 *   `ab`   der erste Tag, an dem die NEUEN Zeiten gelten. Heute oder früher:
 *          Eine Änderung „ab nächstem Monat" trägt die Leitung ein, wenn der
 *          Monat da ist — bis dahin gelten für die Tagesliste und den
 *          Personalbedarf die Zeiten von heute, und eine Fassung, die erst
 *          morgen gilt, hätte dort keinen Platz.
 *
 * Liegt `ab` am ersten Tag der Betreuung oder davor, hat die alte Fassung nie
 * gegolten: Sie wird ersetzt, nicht abgelegt.
 *
 * Dasselbe gilt, wenn `ab` der Tag NACH der jüngsten abgelegten Fassung ist —
 * die Leitung ändert die Zeiten und bessert am selben Tag einen Tippfehler
 * nach. Die Fassung dazwischen galt keinen einzigen Tag.
 *
 * WAS HIER VORHER STAND, UND WARUM ES FALSCH WAR
 * In diesem Fall kam „ablegen bis zum Vortag" zurück — also bis zu demselben
 * Tag wie die Fassung davor. In der Akte hätten zwei Fassungen mit demselben
 * „galt bis" gelegen, und welche von beiden `zeitenAm` für die Tage davor
 * nimmt, hing an der Reihenfolge, in der die Datenbank sie liefert: Der
 * Tippfehler hätte rückwirkend für Monate gelten können, in denen er nie in
 * der Akte stand. Aufgefallen beim Wiederlesen, vor dem ersten Commit; der
 * Test, der das Falsche festschrieb, hieß „GEGENPROBE: einen Tag nach der
 * letzten Änderung geht es". Die Datenbank verweigert seither außerdem eine
 * zweite Fassung mit demselben Tag (eindeutiger Index).
 */
export function aenderungPruefen(e: {
  ab: string; heute: string; betreuungVon: string
  /** Bis wann die jüngste abgelegte Fassung galt — `null`, wenn es keine gibt. */
  letzterStandBis: string | null
}): { ok: true; ablegenBis: string | null } | { ok: false; text: string } {
  if (e.ab > e.heute) {
    return { ok: false, text: 'Neue Betreuungszeiten gelten ab heute oder früher. Eine Änderung für später lässt sich erst eintragen, wenn sie gilt.' }
  }
  if (e.letzterStandBis && e.ab <= e.letzterStandBis) {
    const [j, m, t] = e.letzterStandBis.split('-')
    return {
      ok: false,
      text: `Die Betreuungszeiten wurden zuletzt nach dem ${t}.${m}.${j} geändert. Eine Änderung, die davor gelten soll, ist nicht möglich.`,
    }
  }
  if (e.ab <= e.betreuungVon) return { ok: true, ablegenBis: null }
  const vortag = new Date(Date.parse(`${e.ab}T00:00:00Z`) - 86400000).toISOString().slice(0, 10)
  if (e.letzterStandBis && vortag <= e.letzterStandBis) return { ok: true, ablegenBis: null }
  return { ok: true, ablegenBis: vortag }
}

/**
 * Ab wann neue Zeiten gelten, wenn die Leitung keinen Tag nennt: ab heute.
 *
 * Eine Ausnahme: Sind noch gar keine eingetragen und gibt es keine frühere
 * Fassung, gelten sie seit Beginn der Betreuung — das ist der Fall „die
 * Zeiten werden zum ersten Mal eingetragen", und eine abgelegte leere Fassung
 * („bis gestern war nichts vereinbart") wäre dann fast immer falsch.
 *
 * Beginnt die Betreuung erst noch, bleibt es bei heute.
 *
 * WAS HIER VORHER STAND, UND WARUM ES FALSCH WAR
 * Die Ausnahme nahm den Beginn der Betreuung, wo immer er lag. Für ein Kind,
 * das erst im nächsten Monat kommt, war das ein Tag in der Zukunft — und
 * `aenderungPruefen` wies ihn ab: Für ein angemeldetes Kind hätten sich
 * überhaupt keine Betreuungszeiten eintragen lassen. Aufgefallen beim
 * Wiederlesen, vor dem ersten Commit.
 */
export function standardAb(e: { heute: string; betreuungVon: string; erstesMal: boolean }): string {
  return e.erstesMal && e.betreuungVon < e.heute ? e.betreuungVon : e.heute
}

// ── Der Abgleich ───────────────────────────────────────────────────────────

export const ABGLEICH = {
  /**
   * So viele Minuten über der vereinbarten Dauer zählen an einem Tag nicht —
   * die Viertelstunde, die ein Kind an der Garderobe steht. Gesetzt, nicht
   * hergeleitet; sie steht als Frage in `DEINE-LISTE.md`.
   */
  toleranzMinuten: 15,
} as const

const minuten = (uhr: string) => Number(uhr.slice(0, 2)) * 60 + Number(uhr.slice(3, 5))

export interface Tagesabgleich {
  /**
   * Es gibt an dem Tag einen bestätigten Aufenthalt — das Kind war da, wie
   * lange auch immer. Dieselbe Frage, die das Gruppenbuch mit „anwesend"
   * beantwortet: Ein Aufenthalt von null Minuten (gekommen und in derselben
   * Minute gegangen) ist dort ein Tag, also ist er es auch hier.
   */
  da: boolean
  /** Minuten bestätigter Anwesenheit mit Kommen UND Gehen. */
  anwesend: number
  /** Ein bestätigter Aufenthalt hat keine Gehzeit — die Dauer des Tages ist dann eine Untergrenze. */
  ohneGehzeit: boolean
  /** Was für den Wochentag vereinbart war — `null`: nichts. */
  vereinbart: { von: string; bis: string; minuten: number } | null
  /** Für das Kind waren GAR KEINE Zeiten eingetragen: Es gibt nichts abzugleichen. */
  ohneZeiten: boolean
  /** Minuten über der vereinbarten Dauer — `null`, wenn es nichts abzugleichen gibt. */
  mehr: number | null
  /** Minuten außerhalb der vereinbarten Uhrzeiten — `null`, wenn es nichts abzugleichen gibt. */
  ausserhalb: number | null
  /** Länger da als vereinbart, über die Toleranz hinaus. */
  ueberschritten: boolean
}

/**
 * Ein Tag eines Kindes gegen das, was für den Tag vereinbart war.
 *
 * ZWEI ZAHLEN, WEIL ES ZWEI FRAGEN SIND
 *   `mehr`        Wie viel LÄNGER war das Kind da, als vereinbart ist? Das ist
 *                 die Frage des Vertrags (in Berlin: des Betreuungsumfangs auf
 *                 dem Gutschein). Wer von neun bis drei kommt statt von acht
 *                 bis zwei, war nicht länger da.
 *   `ausserhalb`  Wie viele Minuten lagen AUSSERHALB der vereinbarten
 *                 Uhrzeiten? Das ist die Frage des Dienstplans: Dasselbe Kind
 *                 war eine Stunde da, als niemand mit ihm gerechnet hat.
 *
 * Gezählt wird nur Bestätigtes mit Kommen und Gehen. Eine Meldung der Eltern,
 * die niemand bestätigt hat, ist keine Anwesenheit (§306); ein Aufenthalt
 * ohne Gehzeit hat keine Dauer — er wird ausgewiesen statt geschätzt.
 *
 * An einem Wochentag, für den NICHTS vereinbart ist (bei einem Kind, das
 * Zeiten hat), ist jede Minute mehr und jede Minute außerhalb.
 */
export function tagesabgleich(
  aufenthalte: { kommen: string; gehen: string | null; bestaetigt: boolean }[],
  zeiten: BetreuungszeitKurz[],
  tag: string,
): Tagesabgleich {
  const bestaetigt = aufenthalte.filter(a => a.bestaetigt)
  const geschlossen = bestaetigt.filter((a): a is { kommen: string; gehen: string; bestaetigt: boolean } => !!a.gehen && a.gehen >= a.kommen)
  const anwesend = geschlossen.reduce((s, a) => s + minuten(a.gehen) - minuten(a.kommen), 0)
  const ohneGehzeit = bestaetigt.some(a => !a.gehen)
  const da = bestaetigt.length > 0

  // Eine Zeit, die vor ihrem Beginn endet, ist keine — wie im Gruppenbuch und im Personalbedarf.
  const gueltig = zeiten.filter(z => z.von < z.bis)
  if (gueltig.length === 0) {
    return { da, anwesend, ohneGehzeit, vereinbart: null, ohneZeiten: true, mehr: null, ausserhalb: null, ueberschritten: false }
  }
  const z = gueltig.find(x => x.wochentag === wochentagVon(tag))
  if (!z) {
    return { da, anwesend, ohneGehzeit, vereinbart: null, ohneZeiten: false, mehr: anwesend, ausserhalb: anwesend, ueberschritten: anwesend > ABGLEICH.toleranzMinuten }
  }
  const von = minuten(z.von)
  const bis = minuten(z.bis)
  const mehr = Math.max(0, anwesend - (bis - von))
  const ausserhalb = geschlossen.reduce((s, a) => {
    const k = minuten(a.kommen)
    const g = minuten(a.gehen)
    return s + Math.max(0, Math.min(g, von) - k) + Math.max(0, g - Math.max(k, bis))
  }, 0)
  return {
    da, anwesend, ohneGehzeit, vereinbart: { von: z.von, bis: z.bis, minuten: bis - von }, ohneZeiten: false,
    mehr, ausserhalb, ueberschritten: mehr > ABGLEICH.toleranzMinuten,
  }
}

export interface Monatsabgleich {
  /** Tage mit bestätigter Anwesenheit. */
  tage: number
  /** Minuten bestätigter Anwesenheit. */
  anwesend: number
  /** Die vereinbarte Dauer an den Tagen, an denen das Kind da war — `null`, wenn nie etwas vereinbart war. */
  vereinbart: number | null
  /** Tage, an denen das Kind über die Toleranz hinaus länger da war als vereinbart. */
  tageUeberschritten: number
  /** Die Minuten darüber, an diesen Tagen zusammen. */
  mehr: number
  /** Minuten außerhalb der vereinbarten Uhrzeiten, alle Tage zusammen. */
  ausserhalb: number
  /** Tage mit einem Aufenthalt ohne Gehzeit — ihre Dauer fehlt in allen Zahlen. */
  tageOhneGehzeit: number
  /** Tage, an denen das Kind da war, ohne dass für den Wochentag etwas vereinbart war. */
  tageOhneVereinbarung: number
  /** Tage, an denen gar keine Zeiten eingetragen waren — für sie gibt es keinen Abgleich. */
  tageOhneZeiten: number
}

/** Die Tage eines Zeitraums zusammengezählt. Gezählt werden Tage mit bestätigter Anwesenheit. */
export function monatsabgleich(tage: Tagesabgleich[]): Monatsabgleich {
  const da = tage.filter(t => t.da)
  const mitZeiten = da.filter(t => !t.ohneZeiten)
  return {
    tage: da.length,
    anwesend: da.reduce((s, t) => s + t.anwesend, 0),
    vereinbart: mitZeiten.length > 0 ? mitZeiten.reduce((s, t) => s + (t.vereinbart?.minuten ?? 0), 0) : null,
    tageUeberschritten: da.filter(t => t.ueberschritten).length,
    mehr: da.filter(t => t.ueberschritten).reduce((s, t) => s + (t.mehr ?? 0), 0),
    ausserhalb: da.reduce((s, t) => s + (t.ausserhalb ?? 0), 0),
    tageOhneGehzeit: da.filter(t => t.ohneGehzeit).length,
    tageOhneVereinbarung: da.filter(t => !t.ohneZeiten && !t.vereinbart).length,
    tageOhneZeiten: da.filter(t => t.ohneZeiten).length,
  }
}

const TAGE_KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

/**
 * Eine Woche in einer Zeile: „Mo–Fr 08:00–14:00", „Mo, Mi 08:00–12:00 · Fr
 * 08:00–14:00". Tage mit derselben Zeit stehen zusammen; drei und mehr in
 * Folge als Spanne.
 *
 * Leer: „keine Zeiten eingetragen" — nicht ein leerer Text. In der Liste der
 * früheren Fassungen ist das eine Auskunft: Bis dahin stand nichts in der Akte.
 */
export function wocheKurz(zeiten: BetreuungszeitKurz[]): string {
  const gueltig = zeiten.filter(z => z.wochentag >= 1 && z.wochentag <= 7 && z.von < z.bis)
    .sort((a, b) => a.wochentag - b.wochentag)
  if (gueltig.length === 0) return 'keine Zeiten eingetragen'

  const jeZeit = new Map<string, number[]>()
  for (const z of gueltig) {
    const zeit = `${z.von}–${z.bis}`
    if (!jeZeit.has(zeit)) jeZeit.set(zeit, [])
    if (!jeZeit.get(zeit)!.includes(z.wochentag)) jeZeit.get(zeit)!.push(z.wochentag)
  }
  return Array.from(jeZeit.entries()).map(([zeit, tage]) => {
    const folgen: number[][] = []
    for (const t of tage) {
      const letzte = folgen[folgen.length - 1]
      if (letzte && letzte[letzte.length - 1] === t - 1) letzte.push(t)
      else folgen.push([t])
    }
    const namen = folgen.flatMap(f => (f.length >= 3
      ? [`${TAGE_KURZ[f[0] - 1]}–${TAGE_KURZ[f[f.length - 1] - 1]}`]
      : f.map(t => TAGE_KURZ[t - 1])))
    return `${namen.join(', ')} ${zeit}`
  }).join(' · ')
}

/** „6 Std 45 Min", „45 Min", „6 Std" — für Menschen, nicht für Tabellenkalkulationen. */
export function dauerText(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h === 0) return `${m} Min`
  return m === 0 ? `${h} Std` : `${h} Std ${m} Min`
}
