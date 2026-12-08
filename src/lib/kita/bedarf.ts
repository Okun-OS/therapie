/**
 * §320/§321 Der Personalbedarf einer Gruppe — gerechnet aus dem, was
 * vereinbart ist, statt geschätzt.
 *
 * Reine Rechnung, ohne Datenbank: Was hineingeht, sind Verträge,
 * Gruppenzugehörigkeiten, vereinbarte Betreuungszeiten, Abmeldungen und die
 * Besetzungsregel des Hauses; was herauskommt, sind Zahlen.
 *
 * ZWEI DINGE, DIE BEIDE „SCHLÜSSEL" HEISSEN — UND DIE DIESES MODUL TRENNT
 *
 *   Der Personalschlüssel des Landes ist eine STELLENBEMESSUNG. Berlin
 *   schreibt (§ 11 Abs. 2 KitaFöG, gelesen in der Lesefassung von 2011):
 *   „38,5 Wochenarbeitsstunden pädagogischen Fachpersonals sind vorzusehen …
 *   für jeweils fünf Kinder bei Ganztagsförderung" — nach Alter und nach
 *   Betreuungsumfang, und: „In den Vorgaben … sind alle Ausfallzeiten bereits
 *   abschließend berücksichtigt." Das ist eine Zahl von Stellen für ein Haus
 *   über ein Jahr, mit Urlaub, Krankheit und Vorbereitung darin. Sie sagt
 *   nicht, wie viele Erwachsene um 10 Uhr in einem Raum stehen.
 *
 *   Die Besetzung im Raum ist das, was der Dienstplan braucht: Wie viele
 *   Fachkräfte müssen DA sein, wenn so viele Kinder dieses Alters da sind?
 *   Das legt der Träger fest (und die Betriebserlaubnis). Nur damit lässt
 *   sich ein Tag planen — und nur das lässt sich je Tag und Gruppe belegen.
 *
 * Dieses Modul rechnet das ZWEITE. Im Konzept stand beides unter einem Wort
 * („der Fachkraft-Kind-Schlüssel wird belegbar … pro Tag, pro Gruppe") — das
 * war ungenau, und der Wortlaut des Gesetzes hat es gezeigt. Die Zahlen des
 * Landes stehen deshalb nirgends in diesem Programm: Sie ändern sich (in
 * Berlin 2026 zweimal), und sie wären hier die falsche Größe.
 *
 * WARUM DIE REGEL EINE EINSTELLUNG IST
 * „Berlin zuerst" und „überall verkaufen" vertragen sich nur, wenn nichts
 * davon im Programm steht (Konzept §12.1). Ohne eingestellte Regel rechnet
 * dieses Modul nichts — es erfindet keine.
 */

import {
  alterAm, gruppeVon, tageZwischen, wirdBetreut, type ZugehoerigkeitZahl,
} from './auswertung'

// ── Die Besetzungsregel ────────────────────────────────────────────────────

export interface Besetzungsstufe {
  /** Gilt für Kinder, die jünger sind als so viele Jahre. `null`: alle älteren. */
  bisUnterJahre: number | null
  /** So viele Kinder dieser Stufe kommen auf EINE Fachkraft im Raum. */
  kinderJeFachkraft: number
}

export interface Besetzungsregel {
  /** Aufsteigend nach Alter; die letzte Stufe hat kein Höchstalter. */
  stufen: Besetzungsstufe[]
  /** Weniger Fachkräfte stehen nie in einer Gruppe, solange ein Kind da ist. */
  mindestens: number
}

export const BESETZUNG_GRENZEN = {
  stufen: 6,
  alter: { von: 1, bis: 14 },
  kinder: { von: 1, bis: 30 },
  mindestens: { von: 1, bis: 4 },
} as const

/**
 * Eine Regel aus einer Eingabe — oder der Grund, warum sie keine ist.
 *
 * Streng, weil aus dieser Tabelle Dienste werden: Eine Stufe „0 Kinder je
 * Fachkraft" ergäbe unendlich viele, zwei Stufen in falscher Reihenfolge
 * ließen ein Alter zweimal oder gar nicht zählen.
 */
export function besetzungsregelPruefen(
  roh: unknown,
): { ok: true; regel: Besetzungsregel } | { ok: false; text: string } {
  const nein = (text: string) => ({ ok: false as const, text })
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) return nein('Die Besetzungsregel fehlt.')
  const { stufen, mindestens } = roh as { stufen?: unknown; mindestens?: unknown }
  const g = BESETZUNG_GRENZEN

  if (!Array.isArray(stufen) || stufen.length === 0) return nein('Die Regel braucht mindestens eine Altersstufe.')
  if (stufen.length > g.stufen) return nein(`Mehr als ${g.stufen} Altersstufen lassen sich nicht einstellen.`)
  if (!Number.isInteger(mindestens) || (mindestens as number) < g.mindestens.von || (mindestens as number) > g.mindestens.bis) {
    return nein(`„Mindestens anwesend" muss eine ganze Zahl von ${g.mindestens.von} bis ${g.mindestens.bis} sein.`)
  }

  const sauber: Besetzungsstufe[] = []
  let davor = 0
  for (let i = 0; i < stufen.length; i++) {
    const s = stufen[i] as { bisUnterJahre?: unknown; kinderJeFachkraft?: unknown } | null
    if (!s || typeof s !== 'object') return nein('Eine Altersstufe ist unvollständig.')
    const letzte = i === stufen.length - 1
    const alter = s.bisUnterJahre

    if (letzte) {
      if (alter !== null && alter !== undefined) {
        return nein('Die letzte Stufe gilt für alle älteren Kinder — sie hat kein Höchstalter.')
      }
    } else {
      if (!Number.isInteger(alter) || (alter as number) < g.alter.von || (alter as number) > g.alter.bis) {
        return nein(`„Bis unter … Jahre" muss eine ganze Zahl von ${g.alter.von} bis ${g.alter.bis} sein.`)
      }
      if ((alter as number) <= davor) return nein('Die Altersstufen müssen aufsteigend sein, jede älter als die davor.')
      davor = alter as number
    }

    const kinder = s.kinderJeFachkraft
    if (typeof kinder !== 'number' || !Number.isFinite(kinder) || kinder < g.kinder.von || kinder > g.kinder.bis) {
      return nein(`„Kinder je Fachkraft" muss eine Zahl von ${g.kinder.von} bis ${g.kinder.bis} sein.`)
    }
    // Zwei Nachkommastellen genügen (3,75 kommt vor) — mehr wäre Scheingenauigkeit.
    if (Math.abs(kinder * 100 - Math.round(kinder * 100)) > 1e-6) {
      return nein('„Kinder je Fachkraft" hat höchstens zwei Stellen nach dem Komma.')
    }
    sauber.push({ bisUnterJahre: letzte ? null : (alter as number), kinderJeFachkraft: Math.round(kinder * 100) / 100 })
  }
  return { ok: true, regel: { stufen: sauber, mindestens: mindestens as number } }
}

/** Eine gespeicherte Regel lesen — `null`, wenn keine (gültige) eingestellt ist. */
export function besetzungsregelAus(gespeichert: unknown): Besetzungsregel | null {
  const p = besetzungsregelPruefen(gespeichert)
  return p.ok ? p.regel : null
}

/**
 * Die Stufe, nach der ein Kind dieses Alters zählt.
 *
 * OHNE GEBURTSDATUM zählt ein Kind nach der STRENGSTEN Stufe (den wenigsten
 * Kindern je Fachkraft). Das Geburtsdatum ist freiwillig (§300); fehlt es,
 * darf die Rechnung nicht so tun, als sei das Kind schon groß. Wie viele
 * Kinder so gezählt wurden, steht im Ergebnis — damit die Leitung es
 * nachtragen kann, statt sich über die Zahl zu wundern.
 */
export function stufeFuer(regel: Besetzungsregel, alter: number | null): Besetzungsstufe {
  if (alter === null) {
    return regel.stufen.reduce((a, b) => (b.kinderJeFachkraft < a.kinderJeFachkraft ? b : a))
  }
  return regel.stufen.find(s => s.bisUnterJahre === null || alter < s.bisUnterJahre)
    ?? regel.stufen[regel.stufen.length - 1]
}

/**
 * Wie viele Fachkräfte für diese Kinder im Raum sein müssen.
 *
 * Jedes Kind braucht den Bruchteil einer Fachkraft, der seiner Stufe
 * entspricht; die Summe wird AUFGERUNDET — das sechste Kind bei „fünf je
 * Fachkraft" braucht die zweite. Und nie weniger als `mindestens`, solange
 * überhaupt ein Kind da ist.
 *
 * Der kleine Abzug vor dem Aufrunden ist kein Kulanzbetrag: Zehnmal ein
 * Zehntel ergibt im Rechner manchmal 1,0000000000000002, und daraus würde
 * eine zweite Fachkraft für zehn Kinder bei „zehn je Fachkraft".
 */
export function fachkraefteFuer(regel: Besetzungsregel, alter: (number | null)[]): number {
  if (alter.length === 0) return 0
  const summe = alter.reduce<number>((s, a) => s + 1 / stufeFuer(regel, a).kinderJeFachkraft, 0)
  return Math.max(regel.mindestens, Math.ceil(summe - 1e-9))
}

// ── Wer wird erwartet ──────────────────────────────────────────────────────

export interface KindImBedarf {
  id: string
  geburtsdatum: string | null
  betreuungVon: string
  betreuungBis: string | null
}
/** Die vereinbarte Zeit an einem Wochentag (1 = Montag … 7 = Sonntag). */
export interface BetreuungszeitZahl { kindId: string; wochentag: number; von: string; bis: string }
export interface AbwesenheitZahl { kindId: string; von: string; bis: string }

/** 1 = Montag … 7 = Sonntag — dieselbe Zählung wie `KindBetreuungszeit`. */
export function wochentagVon(tag: string): number {
  const n = new Date(`${tag}T00:00:00Z`).getUTCDay()
  return n === 0 ? 7 : n
}

/** Ein Stück des Tages, in dem sich an der Belegung nichts ändert. */
export interface Abschnitt { von: string; bis: string; kinder: number; bedarf: number }

export interface Tagesbedarf {
  datum: string
  unitId: string
  /** Kinder, die an diesem Tag erwartet werden (irgendwann am Tag). */
  erwartet: number
  /** Kinder, die an diesem Tag da wären, aber abgemeldet sind. Sie zählen nicht. */
  abgemeldet: number
  /** Erwartete Kinder ohne jede vereinbarte Betreuungszeit — sie zählen den ganzen Tag. */
  ohneZeit: number
  /** Erwartete Kinder ohne Geburtsdatum — sie zählen nach der strengsten Stufe. */
  ohneGeburtsdatum: number
  /** Die meisten Kinder, die zur selben Zeit da sind. */
  spitze: number
  /** Die meisten Fachkräfte, die zur selben Zeit gebraucht werden. */
  bedarf: number
  /** Von wann bis wann Kinder erwartet werden — `null`, wenn keine Zeit vereinbart ist. */
  von: string | null
  bis: string | null
  /** Der Tag in Abschnitten gleicher Belegung. Leer, wenn keine Zeit vereinbart ist. */
  verlauf: Abschnitt[]
}

interface Erwartet { alter: number | null; fenster: { von: string; bis: string } | null }

/**
 * Der Bedarf jeder Gruppe an jedem Tag des Zeitraums.
 *
 * WER ERWARTET WIRD
 *   – Der Vertrag läuft an dem Tag (erster und letzter Tag zählen).
 *   – Das Kind ist an dem Tag in dieser Gruppe.
 *   – Für den Wochentag ist eine Betreuungszeit vereinbart. Hat ein Kind
 *     GAR KEINE Betreuungszeiten eingetragen, zählt es montags bis freitags
 *     den ganzen Tag: Fehlende Angaben dürfen den Bedarf nicht senken.
 *   – Es ist für den Tag nicht abgemeldet.
 *
 * WAS NICHT HIER ENTSCHIEDEN WIRD
 * Ob das Haus an dem Tag überhaupt offen ist (Feiertag, Schließzeit) — das
 * weiß der Aufrufer und reicht es als `ohneBetrieb` herein. Für solche Tage
 * gibt es keinen Eintrag.
 *
 * Kinder ohne Gruppe stehen in keinem Bedarf. Wie viele das sind, sagt
 * `ohneGruppe` — sonst fehlten sie stillschweigend.
 */
export function tagesbedarf(eingabe: {
  von: string
  bis: string
  /** Die Gruppen des Hauses — nur für sie wird gerechnet. */
  gruppen: string[]
  kinder: KindImBedarf[]
  zugehoerigkeiten: ZugehoerigkeitZahl[]
  zeiten: BetreuungszeitZahl[]
  abwesenheiten: AbwesenheitZahl[]
  regel: Besetzungsregel
  ohneBetrieb?: (tag: string) => boolean
}): { tage: Tagesbedarf[]; ohneGruppe: Map<string, number> } {
  const { regel } = eingabe
  const gruppen = new Set(eingabe.gruppen)

  const zugJeKind = new Map<string, ZugehoerigkeitZahl[]>()
  for (const z of eingabe.zugehoerigkeiten) {
    const liste = zugJeKind.get(z.kindId)
    if (liste) liste.push(z); else zugJeKind.set(z.kindId, [z])
  }
  const zeitenJeKind = new Map<string, Map<number, { von: string; bis: string }>>()
  for (const z of eingabe.zeiten) {
    if (!(z.von < z.bis)) continue   // eine Zeit, die vor ihrem Beginn endet, ist keine
    let woche = zeitenJeKind.get(z.kindId)
    if (!woche) { woche = new Map(); zeitenJeKind.set(z.kindId, woche) }
    woche.set(z.wochentag, { von: z.von, bis: z.bis })
  }
  const wegJeKind = new Map<string, AbwesenheitZahl[]>()
  for (const a of eingabe.abwesenheiten) {
    const liste = wegJeKind.get(a.kindId)
    if (liste) liste.push(a); else wegJeKind.set(a.kindId, [a])
  }

  const tage: Tagesbedarf[] = []
  const ohneGruppe = new Map<string, number>()

  for (const tag of tageZwischen(eingabe.von, eingabe.bis)) {
    if (eingabe.ohneBetrieb?.(tag)) continue
    const wochentag = wochentagVon(tag)
    const jeGruppe = new Map<string, { da: Erwartet[]; abgemeldet: number }>()
    gruppen.forEach(id => jeGruppe.set(id, { da: [], abgemeldet: 0 }))

    for (const kind of eingabe.kinder) {
      if (!wirdBetreut(kind, tag)) continue

      // Wird das Kind an diesem Wochentag überhaupt betreut?
      const woche = zeitenJeKind.get(kind.id)
      let fenster: { von: string; bis: string } | null
      if (woche && woche.size > 0) {
        const vereinbart = woche.get(wochentag)
        if (!vereinbart) continue
        fenster = vereinbart
      } else {
        if (wochentag > 5) continue
        fenster = null
      }

      const unitId = gruppeVon(zugJeKind.get(kind.id) ?? [], tag)
      const gruppe = jeGruppe.get(unitId)
      if (!gruppe) {
        ohneGruppe.set(tag, (ohneGruppe.get(tag) ?? 0) + 1)
        continue
      }
      if ((wegJeKind.get(kind.id) ?? []).some(a => a.von <= tag && tag <= a.bis)) {
        gruppe.abgemeldet++
        continue
      }
      gruppe.da.push({ alter: alterAm(kind.geburtsdatum, tag), fenster })
    }

    jeGruppe.forEach(({ da, abgemeldet }, unitId) => {
      tage.push({ datum: tag, unitId, abgemeldet, ...verlaufVon(da, regel) })
    })
  }
  return { tage, ohneGruppe }
}

/** Aus den erwarteten Kindern einer Gruppe: die Abschnitte des Tages und ihre Spitzen. */
function verlaufVon(da: Erwartet[], regel: Besetzungsregel): Omit<Tagesbedarf, 'datum' | 'unitId' | 'abgemeldet'> {
  const mitZeit = da.filter(k => k.fenster)
  const ohneZeit = da.filter(k => !k.fenster)
  const kopf = {
    erwartet: da.length,
    ohneZeit: ohneZeit.length,
    ohneGeburtsdatum: da.filter(k => k.alter === null).length,
  }

  // Keine einzige Zeit vereinbart: Alle zählen zugleich, einen Verlauf gibt es nicht.
  if (mitZeit.length === 0) {
    return {
      ...kopf, spitze: da.length, bedarf: fachkraefteFuer(regel, da.map(k => k.alter)),
      von: null, bis: null, verlauf: [],
    }
  }

  const zeiten = Array.from(new Set(mitZeit.flatMap(k => [k.fenster!.von, k.fenster!.bis]))).sort()
  const roh: Abschnitt[] = []
  for (let i = 0; i < zeiten.length - 1; i++) {
    const von = zeiten[i], bis = zeiten[i + 1]
    // Wer keine Zeit vereinbart hat, zählt in jedem Abschnitt.
    const hier = [...mitZeit.filter(k => k.fenster!.von <= von && k.fenster!.bis >= bis), ...ohneZeit]
    roh.push({ von, bis, kinder: hier.length, bedarf: fachkraefteFuer(regel, hier.map(k => k.alter)) })
  }
  // Nachbarn mit derselben Belegung sind EIN Abschnitt.
  const verlauf: Abschnitt[] = []
  for (const a of roh) {
    const letzter = verlauf[verlauf.length - 1]
    if (letzter && letzter.kinder === a.kinder && letzter.bedarf === a.bedarf) letzter.bis = a.bis
    else verlauf.push({ ...a })
  }

  return {
    ...kopf,
    spitze: Math.max(...verlauf.map(a => a.kinder)),
    bedarf: Math.max(...verlauf.map(a => a.bedarf)),
    von: zeiten[0], bis: zeiten[zeiten.length - 1], verlauf,
  }
}

// ── Gebraucht gegen eingeteilt ─────────────────────────────────────────────

/** Ein Dienst in einer Gruppe: wer, von wann bis wann. `bis` ≤ `von` heißt über Mitternacht. */
export interface Gruppendienst { employeeId: string; von: string; bis: string }

/** Ein Stück des Tages, in dem weniger Fachkräfte eingeteilt sind, als gebraucht werden. */
export interface Luecke { von: string; bis: string; bedarf: number; eingeteilt: number }

export interface Abgleich {
  /** So viele VERSCHIEDENE Menschen sind an dem Tag in der Gruppe eingeteilt. */
  eingeteilt: number
  /** Um so viele Menschen ist die Gruppe an dem Tag zu knapp besetzt (Spitzenbedarf gegen Eingeteilte). */
  fehlt: number
  /** Wann genau jemand fehlt — auch wenn über den Tag gerechnet genug eingeteilt sind. */
  luecken: Luecke[]
}

/**
 * Der Bedarf eines Tages gegen die Dienste, die für die Gruppe eingeteilt sind.
 *
 * ZWEI FRAGEN, ZWEI ANTWORTEN
 *   „Sind genug Menschen eingeteilt?"  — `fehlt`. So rechnet auch der
 *       Dienstplan: je Tag und Gruppe, nicht je Stunde.
 *   „Sind sie zur richtigen Zeit da?"  — `luecken`. Drei Kräfte im Frühdienst
 *       sind am Tag genug und um 16 Uhr keine.
 *
 * Ein Dienst über Mitternacht zählt an seinem Anfangstag bis 24 Uhr.
 */
export function abgleichen(bedarf: Pick<Tagesbedarf, 'bedarf' | 'verlauf'>, dienste: Gruppendienst[]): Abgleich {
  const eingeteilt = new Set(dienste.map(d => d.employeeId)).size
  const fehlt = Math.max(0, bedarf.bedarf - eingeteilt)
  if (bedarf.verlauf.length === 0) return { eingeteilt, fehlt, luecken: [] }

  const fenster = dienste.map(d => ({ id: d.employeeId, von: d.von, bis: d.bis > d.von ? d.bis : '24:00' }))
  const anfang = bedarf.verlauf[0].von
  const ende = bedarf.verlauf[bedarf.verlauf.length - 1].bis
  const zeiten = Array.from(new Set([
    ...bedarf.verlauf.flatMap(a => [a.von, a.bis]),
    ...fenster.flatMap(f => [f.von, f.bis]).filter(z => z > anfang && z < ende),
  ])).sort()

  const roh: Luecke[] = []
  for (let i = 0; i < zeiten.length - 1; i++) {
    const von = zeiten[i], bis = zeiten[i + 1]
    const abschnitt = bedarf.verlauf.find(a => a.von <= von && a.bis >= bis)
    if (!abschnitt || abschnitt.bedarf === 0) continue
    const da = new Set(fenster.filter(f => f.von <= von && f.bis >= bis).map(f => f.id)).size
    if (da < abschnitt.bedarf) roh.push({ von, bis, bedarf: abschnitt.bedarf, eingeteilt: da })
  }
  const luecken: Luecke[] = []
  for (const l of roh) {
    const letzte = luecken[luecken.length - 1]
    if (letzte && letzte.bis === l.von && letzte.bedarf === l.bedarf && letzte.eingeteilt === l.eingeteilt) letzte.bis = l.bis
    else luecken.push({ ...l })
  }
  return { eingeteilt, fehlt, luecken }
}

// ── Was war: die Besetzung im Rückblick ────────────────────────────────────

/** Ein BESTÄTIGTER Aufenthalt eines Kindes. `gehen` fehlt, wenn niemand das Gehen eingetragen hat. */
export interface AufenthaltImNachweis {
  kindId: string
  unitId: string
  datum: string
  kommen: string
  gehen: string | null
}

/** Ein Kind an einem Tag, ohne das Kind: sein Alter und von wann bis wann es da war. */
export interface Kinderfenster { alter: number | null; von: string; bis: string }

export interface Tagesnachweis {
  datum: string
  unitId: string
  /** So viele VERSCHIEDENE Kinder waren an dem Tag in der Gruppe. */
  anwesend: number
  /** Aufenthalte, bei denen niemand das Gehen eingetragen hat. */
  ohneGehzeit: number
  /** Anwesende Kinder ohne Geburtsdatum — sie zählen nach der strengsten Stufe. */
  ohneGeburtsdatum: number
  /** Die meisten Kinder, die zur selben Zeit da waren. */
  spitze: number
  /** Die meisten Fachkräfte, die zur selben Zeit gebraucht wurden. */
  bedarf: number
  von: string | null
  bis: string | null
  verlauf: Abschnitt[]
  /**
   * §325 Alter und Zeiten der Anwesenden, ohne Kennung — der Stoff, aus dem
   * `besetzungsprofil` das macht, was festgeschrieben wird. Ein Kind, für das
   * sich kein Ende bemessen ließ, steht hier nicht (nur in `alter`).
   */
  fenster: Kinderfenster[]
  /** §325 Das Alter jedes Kindes, das an dem Tag da war — je Kind einmal. */
  alter: (number | null)[]
}

/**
 * §324 Was eine Gruppe an einem Tag GEBRAUCHT HAT — aus den Kindern, die
 * wirklich da waren.
 *
 * Dieselbe Rechnung wie für den Bedarf im Voraus (`tagesbedarf`), nur mit den
 * bestätigten Aufenthalten statt mit den vereinbarten Zeiten: Vorher steht,
 * was kommen soll; hier, was war.
 *
 * EIN AUFENTHALT OHNE GEHZEIT
 * Das Kind war da, und niemand hat eingetragen, wann es ging. Für den
 * Nachweis zählt es bis zum SPÄTESTEN Gehen, das an dem Tag in der Gruppe
 * eingetragen ist. Das ist die vorsichtige Annahme, und Absicht: Ein
 * Nachweis darf eher einen Bedarf zu viel ausweisen als eine Besetzung
 * bescheinigen, die es so nicht gab. Wie oft das vorkam, steht dabei.
 * Kommt das Kind erst NACH dem letzten bekannten Gehen (oder ist es das
 * einzige Kind des Tages), gibt es nichts, woran sich sein Aufenthalt
 * bemessen ließe — dann zählt es als anwesend, aber in keinem Abschnitt.
 *
 * Ein Kind, das mittags geht und wiederkommt, ist EIN Kind mit zwei
 * Aufenthalten: einmal anwesend gezählt, in der Lücke dazwischen nicht da.
 *
 * Nur für Gruppen-Tage, an denen überhaupt ein Kind da war.
 */
export function tagesnachweis(eingabe: {
  kinder: { id: string; geburtsdatum: string | null }[]
  aufenthalte: AufenthaltImNachweis[]
  regel: Besetzungsregel
}): Tagesnachweis[] {
  const geboren = new Map(eingabe.kinder.map(k => [k.id, k.geburtsdatum]))
  const jeTagUndGruppe = new Map<string, AufenthaltImNachweis[]>()
  for (const a of eingabe.aufenthalte) {
    const schluessel = `${a.datum}|${a.unitId}`
    const liste = jeTagUndGruppe.get(schluessel)
    if (liste) liste.push(a); else jeTagUndGruppe.set(schluessel, [a])
  }

  const tage: Tagesnachweis[] = []
  jeTagUndGruppe.forEach(aufenthalte => {
    const { datum, unitId } = aufenthalte[0]
    const alter = (kindId: string) => alterAm(geboren.get(kindId) ?? null, datum)
    const letztesGehen = aufenthalte
      .filter(a => a.gehen && a.gehen > a.kommen)
      .reduce<string | null>((spaetestes, a) => (!spaetestes || a.gehen! > spaetestes ? a.gehen : spaetestes), null)

    const da: Erwartet[] = []
    for (const a of aufenthalte) {
      const ende = a.gehen ?? letztesGehen
      if (ende && ende > a.kommen) da.push({ alter: alter(a.kindId), fenster: { von: a.kommen, bis: ende } })
    }
    const kinder = Array.from(new Set(aufenthalte.map(a => a.kindId)))
    const kopf = {
      datum, unitId, anwesend: kinder.length,
      ohneGehzeit: aufenthalte.filter(a => !a.gehen).length,
      ohneGeburtsdatum: kinder.filter(id => alter(id) === null).length,
      fenster: da.map(k => ({ alter: k.alter, von: k.fenster!.von, bis: k.fenster!.bis })),
      alter: kinder.map(alter),
    }
    if (da.length === 0) {
      // Kein einziger Aufenthalt mit Anfang und Ende: alle zugleich, ohne Verlauf.
      tage.push({ ...kopf, spitze: kinder.length, bedarf: fachkraefteFuer(eingabe.regel, kinder.map(alter)), von: null, bis: null, verlauf: [] })
      return
    }
    const v = verlaufVon(da, eingabe.regel)
    tage.push({ ...kopf, spitze: v.spitze, bedarf: v.bedarf, von: v.von, bis: v.bis, verlauf: v.verlauf })
  })
  return tage.sort((a, b) => a.datum.localeCompare(b.datum) || a.unitId.localeCompare(b.unitId))
}

// ── §325 Was von einem Tag bleibt ──────────────────────────────────────────

/**
 * Ein Stück eines Tages in einer Gruppe: das Alter der Kinder, die da waren,
 * und wie viele Kräfte. Kein Kind, keine Kraft — nur Alter und Zahl.
 */
export interface Profilabschnitt { von: string; bis: string; alter: (number | null)[]; kraefte: number }

const nachAlter = (a: number | null, b: number | null) => (a ?? 999) - (b ?? 999)

/**
 * §325 Das Profil eines Tages: in Abschnitten gleicher Lage, wer da war —
 * ohne dass jemand darin vorkommt.
 *
 * WARUM DAS FESTGESCHRIEBEN WIRD UND NICHT NUR DAS URTEIL
 * Ein Urteil („eingehalten") ist die Antwort auf eine Regel. Stellt der
 * Träger die Regel zuerst falsch ein, oder ändert sie sich, lässt sich aus
 * einem gespeicherten Urteil nichts mehr nachrechnen — die Aufenthalte und
 * Zeitbuchungen dahinter sind dann vielleicht schon gesperrt oder
 * ausgedünnt. Aus dem Profil schon: Es sagt, wie viele Kinder welchen Alters
 * wann da waren und wie viele Kräfte, und `profilBewerten` rechnet daraus mit
 * JEDER Regel dasselbe, was `tagesnachweis` und `abgleichen` aus den Rohdaten
 * rechnen. Das Alter steht in ganzen Jahren da — genauer braucht es keine
 * Regel, und genauer soll es nicht bleiben.
 *
 * Die Grenzen der Abschnitte sind die Kommen- und Gehzeiten der Kinder und,
 * dazwischen, die der Kräfte. Ein Dienst über Mitternacht zählt bis 24 Uhr
 * (wie in `abgleichen`). Nachbarn mit derselben Lage sind EIN Abschnitt.
 */
export function besetzungsprofil(fenster: Kinderfenster[], dienste: Gruppendienst[]): Profilabschnitt[] {
  if (fenster.length === 0) return []
  const kinderzeiten = Array.from(new Set(fenster.flatMap(f => [f.von, f.bis]))).sort()
  const anfang = kinderzeiten[0]
  const ende = kinderzeiten[kinderzeiten.length - 1]
  const schichten = dienste.map(d => ({ id: d.employeeId, von: d.von, bis: d.bis > d.von ? d.bis : '24:00' }))
  const grenzen = Array.from(new Set([
    ...kinderzeiten,
    ...schichten.flatMap(s => [s.von, s.bis]).filter(z => z > anfang && z < ende),
  ])).sort()

  const profil: Profilabschnitt[] = []
  for (let i = 0; i < grenzen.length - 1; i++) {
    const von = grenzen[i], bis = grenzen[i + 1]
    const alter = fenster.filter(f => f.von <= von && f.bis >= bis).map(f => f.alter).sort(nachAlter)
    const kraefte = new Set(schichten.filter(s => s.von <= von && s.bis >= bis).map(s => s.id)).size
    const letzter = profil[profil.length - 1]
    if (letzter && letzter.kraefte === kraefte && JSON.stringify(letzter.alter) === JSON.stringify(alter)) letzter.bis = bis
    else profil.push({ von, bis, alter, kraefte })
  }
  return profil
}

/**
 * §325 Ein Profil mit einer Regel bewerten.
 *
 * `alter`: das Alter jedes Kindes des Tages — gebraucht, wenn es kein Profil
 * gibt (für kein Kind ließ sich eine Zeit bemessen): Dann zählen alle
 * zugleich, wie in `tagesnachweis`.
 * `kraefte`: wie viele VERSCHIEDENE Kräfte an dem Tag für die Gruppe
 * eingestempelt waren — daran hängt `fehlt`, die Frage über den ganzen Tag.
 */
export function profilBewerten(
  profil: Profilabschnitt[], alter: (number | null)[], kraefte: number, regel: Besetzungsregel,
): { spitze: number; bedarf: number; fehlt: number; luecken: Luecke[] } {
  if (profil.length === 0) {
    const bedarf = fachkraefteFuer(regel, alter)
    return { spitze: alter.length, bedarf, fehlt: Math.max(0, bedarf - kraefte), luecken: [] }
  }
  const mitBedarf = profil.map(p => ({ ...p, bedarf: fachkraefteFuer(regel, p.alter) }))
  const bedarf = Math.max(...mitBedarf.map(p => p.bedarf))
  const luecken: Luecke[] = []
  for (const p of mitBedarf) {
    if (p.bedarf === 0 || p.kraefte >= p.bedarf) continue
    const letzte = luecken[luecken.length - 1]
    if (letzte && letzte.bis === p.von && letzte.bedarf === p.bedarf && letzte.eingeteilt === p.kraefte) letzte.bis = p.bis
    else luecken.push({ von: p.von, bis: p.bis, bedarf: p.bedarf, eingeteilt: p.kraefte })
  }
  return {
    spitze: Math.max(...profil.map(p => p.alter.length)),
    bedarf, fehlt: Math.max(0, bedarf - kraefte), luecken,
  }
}

const tagDanach = (tag: string, n: number) =>
  new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

/** Der letzte Tag eines Monats „JJJJ-MM". */
export function monatsende(monat: string): string {
  const [jahr, m] = monat.split('-').map(Number)
  return new Date(Date.UTC(jahr, m, 0)).toISOString().slice(0, 10)
}

/** Der Monat vor einem Monat „JJJJ-MM". */
export function monatDavor(monat: string): string {
  return tagDanach(`${monat}-01`, -1).slice(0, 7)
}

/**
 * Der Zeitraum, den der Rückblick auf einen Monat umfasst: vom Ersten bis zum
 * Monatsende — im laufenden Monat bis GESTERN. Der laufende Tag ist nicht
 * dabei: Solange Kinder da sind und Kräfte eingestempelt, ist er nicht
 * fertig.
 *
 * `bis: null`: In diesem Monat ist noch kein Tag abgeschlossen — am Ersten.
 *
 * Hier und nicht in der Schnittstelle, damit sich der Erste eines Monats
 * prüfen lässt, ohne auf ihn zu warten.
 */
export function zeitraumZumRueckblick(monat: string, heute: string): { von: string; bis: string | null } {
  const von = `${monat}-01`
  const gestern = tagDanach(heute, -1)
  const ende = monatsende(monat)
  const bis = ende < gestern ? ende : gestern
  return { von, bis: bis < von ? null : bis }
}

/**
 * §325 Bis zu welchem Tag die Zahlen des Rückblicks FESTGESCHRIEBEN werden:
 * bis zum Ende des vorvergangenen Monats.
 *
 * Der laufende und der vergangene Monat werden gerechnet — in ihnen wird noch
 * berichtigt (eine vergessene Gehzeit, der Monatsabschluss der Zeiten). Alles
 * davor steht fest. Die Grenze ist ein Kalendermonat und keine Zahl von
 * Tagen, weil der Rückblick in Monaten gelesen wird: Ein Monat ist entweder
 * ganz gerechnet oder ganz festgeschrieben, nie halb.
 */
export function festschreibenBis(heute: string): string {
  return monatsende(monatDavor(monatDavor(heute.slice(0, 7))))
}

/**
 * Die Monate eines Jahres, auf die sich zurückblicken lässt — der jüngste
 * zuerst. Im laufenden Jahr bis zum laufenden Monat, in einem vergangenen
 * alle zwölf, in einem künftigen keiner.
 *
 * Hier und nicht in der Karte, damit es sich prüfen lässt: Ob die Auswahl
 * einen künftigen Monat anbietet, zeigt eine Prüfung im Browser nur elf
 * Monate im Jahr — im Dezember stehen so oder so zwölf da.
 */
export function monateZumRueckblick(jahr: number, heute: string): string[] {
  const jahrHeute = Number(heute.slice(0, 4))
  if (jahr > jahrHeute) return []
  const letzter = jahr === jahrHeute ? Number(heute.slice(5, 7)) : 12
  return Array.from({ length: letzter }, (_, i) => `${jahr}-${String(letzter - i).padStart(2, '0')}`)
}

/**
 * Der Bedarf je Gruppe und Tag, so wie ihn der Dienstplan bekommt.
 *
 * NUR FÜR GRUPPEN, IN DENEN KINDER GEFÜHRT WERDEN. Eine Gruppe, für die im
 * ganzen Zeitraum kein einziges Kind eingetragen ist, bekommt keinen Bedarf
 * — sie behält ihre feste Mindestbesetzung. Sonst hieße „die Kinder sind
 * noch nicht eingepflegt" für den Dienstplan „diese Gruppe braucht niemanden".
 */
export function bedarfFuerDenPlan(tage: Tagesbedarf[]): Map<string, Record<string, number>> {
  const gefuehrt = new Set(tage.filter(t => t.erwartet + t.abgemeldet > 0).map(t => t.unitId))
  const jeGruppe = new Map<string, Record<string, number>>()
  for (const t of tage) {
    if (!gefuehrt.has(t.unitId)) continue
    let tageDerGruppe = jeGruppe.get(t.unitId)
    if (!tageDerGruppe) { tageDerGruppe = {}; jeGruppe.set(t.unitId, tageDerGruppe) }
    tageDerGruppe[t.datum] = t.bedarf
  }
  return jeGruppe
}
