/**
 * §326 Das Gruppenbuch — ein Tag in einer Gruppe, auch wenn er vorbei ist.
 * Die Regeln: reine Rechnung, ohne Datenbank (gelesen wird in
 * `gruppenbuchdaten.ts`).
 *
 * WAS ES IST
 * Bis hierher zeigte jede Seite nur HEUTE. Was gestern in der Gruppe war,
 * stand in der Datenbank und nirgends auf dem Bildschirm — wer es brauchte
 * (die Kollegin, die aus dem Frei kommt; die Leitung, die eine vergessene
 * Gehzeit berichtigen will), hatte keinen Ort dafür. Das Gruppenbuch ist
 * dieser Ort: je Gruppe und Tag, wer da war und von wann bis wann, wer
 * abgemeldet war, und was die Gruppe sich zu dem Tag notiert hat. Und je
 * Monat dasselbe als ein Blatt — die Anwesenheitsliste, wie sie in jeder
 * Einrichtung an der Wand hängt.
 *
 * WAS ES NICHT ZEIGT
 * Hinweise zu einem Kind, Abholberechtigte, Gründe einer Abmeldung. Die
 * braucht, wer HEUTE die Tür aufmacht — dafür gibt es die Tagesliste. Wer
 * zurückblättert, braucht sie nicht, und was niemand braucht, verlässt die
 * Datenbank nicht.
 *
 * EINE RECHNUNG FÜR TAG UND MONAT
 * `buchRechnen` entscheidet für jedes Kind und jeden Tag, was im Buch steht.
 * Die Tagesansicht ist ein Zeitraum von einem Tag, das Monatsblatt einer von
 * bis zu einunddreißig — damit ein Kind nicht auf dem Bildschirm „da" ist und
 * auf dem Blatt „fehlt".
 *
 * DIE NOTIZEN
 * Zur Gruppe, nicht zu einem Kind — siehe das Modell `KitaGruppenbuchnotiz`.
 * Geschrieben wird nur angehängt; zurückgezogen wird, statt zu ändern.
 */

import { festschreibenBis, monatsende } from './bedarf'
import { gruppeAm, nurGemeldet, wochentagVon, type BetreuungszeitKurz } from './tagesliste'
import { zeitenAm, type Betreuungsstand } from './betreuungszeit'

export const GRUPPENBUCH = {
  /**
   * So weit zurück liest eine Fachkraft im Dienst. Für die Übergabe („was war,
   * während ich frei hatte"), nicht zum Blättern durch ein Jahr. Die Zahl ist
   * gesetzt, nicht hergeleitet — sie steht als Frage in `DEINE-LISTE.md`.
   */
  tageZurueckFachkraft: 14,
  /** So lange nimmt, wer geschrieben hat, die eigene Notiz selbst zurück — wie bei der eigenen Buchung (§301). */
  rueckzugMinuten: 10,
  text: { von: 3, bis: 1000 },
  /** Eine Begründung hat mindestens so viele Zeichen — wie beim Berichtigen (§301). */
  grundVon: 5,
} as const

/** Der Tag `n` Tage nach `tag` (oder davor, mit negativem `n`). */
export function tagPlus(tag: string, n: number): string {
  return new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
}

/** Der früheste Tag, bis zu dem eine Fachkraft zurücklesen darf. */
export function fruehesterTagFuerFachkraft(heute: string): string {
  return tagPlus(heute, -GRUPPENBUCH.tageZurueckFachkraft)
}

/**
 * Der früheste Tag, den das Gruppenbuch überhaupt öffnet: der Tag nach dem
 * Stichtag des Löschkonzepts (§300).
 *
 * Was am Stichtag oder davor liegt, hat seine Namen verloren oder verliert
 * sie beim nächsten Aufräumen — übrig ist die Zahl der Kinder je Gruppe und
 * Tag. Ein Gruppenbuch, das für so einen Tag jedes Kind als „fehlt" führte,
 * weil es keine Aufenthalte mehr findet, behauptete etwas Falsches über
 * einen Tag, an dem alle da waren. Deshalb gibt es diese Tage hier nicht.
 */
export function fruehesterTag(stichtag: string): string {
  return tagPlus(stichtag, 1)
}

/**
 * Lässt sich zu diesem Tag noch eine NOTIZ nachtragen?
 *
 * Im laufenden und im vergangenen Monat. Eine Notiz, die später dazukommt,
 * ist kein Gruppenbuch mehr, sondern eine Erinnerung.
 *
 * FÜR AUFENTHALTE GILT DAS NICHT — und so stand es zuerst hier. Die erste
 * Fassung hieß `imBerichtigungsfenster` und begrenzte auch das Berichtigen
 * einer Anwesenheit auf diese beiden Monate, mit der Begründung, dass der
 * Rückblick auf die Besetzung danach feststeht (§325). Das war falsch herum
 * gedacht: Eine Anwesenheit ist ein personenbezogenes Datum des Kindes, und
 * wer verlangt, dass ein falsches berichtigt wird, hat darauf ein Recht ohne
 * Frist (Art. 16 DSGVO). Ein Programm, das die Berichtigung nach zwei
 * Monaten nicht mehr zulässt, hindert den Träger daran, dieses Recht zu
 * erfüllen. Berichtigt wird deshalb, solange es den Aufenthalt gibt — mit
 * Begründung, im Protokoll, und mit dem Hinweis, wenn die Besetzung des
 * Tages schon feststeht und sich nicht mehr mitändert.
 */
export function imNachtragsfenster(tag: string, heute: string): boolean {
  return tag <= heute && tag > festschreibenBis(heute)
}

/**
 * Steht in dem Text der Nachname eines Kindes der Gruppe?
 *
 * Als ganzes Wort, ohne Rücksicht auf Groß- und Kleinschreibung. „Klein" in
 * „Kleine Gruppe heute" zählt nicht; „beim Fischer" schon — ob damit das Kind
 * gemeint ist, kann das Programm nicht wissen. Deshalb weist die
 * Schnittstelle so eine Notiz nicht endgültig ab, sondern fragt nach.
 *
 * Vornamen prüft das nicht: „Rose", „Kai" und „Ole" stehen in zu vielen
 * Sätzen, die von keinem Kind handeln.
 */
export function nachnameImText(text: string, nachnamen: string[]): string | null {
  for (const name of nachnamen) {
    const wort = name.trim()
    if (wort.length < 2) continue
    const muster = new RegExp(`(?<![\\p{L}\\p{N}])${wort.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu')
    if (muster.test(text)) return wort
  }
  return null
}

// ── Was an einem Tag bei einem Kind steht ──────────────────────────────────

export type Buchstand =
  /** Heute: jetzt da — ein bestätigter Aufenthalt ist offen. */
  | 'da'
  /** War da und ist gegangen. */
  | 'anwesend'
  /** Ein vergangener Tag: war da, und niemand hat das Gehen eingetragen. */
  | 'ohne_gehzeit'
  /** Von den Eltern gemeldet, von der Gruppe nie bestätigt — keine Anwesenheit (§306). */
  | 'gemeldet'
  /** An dem Tag in einer ANDEREN Gruppe gebucht. Weder hier da noch hier fehlend. */
  | 'woanders'
  | 'abgemeldet'
  /** Heute: ein Betreuungstag, und das Kind ist noch nicht da. */
  | 'erwartet'
  /** Ein vergangener Tag: ein Betreuungstag, und das Kind war weder da noch abgemeldet. */
  | 'fehlt'
  /** Kein Betreuungstag — oder das Haus war nicht offen. */
  | 'frei'

/** Diese Stände heißen: Das Kind war (oder ist) in dieser Gruppe anwesend. */
export const ANWESEND: readonly Buchstand[] = ['da', 'anwesend', 'ohne_gehzeit']

/**
 * Hat das Kind an diesem Wochentag einen Betreuungstag?
 *
 * Dieselbe Regel wie im Personalbedarf (§321, `tagesbedarf`): Sind Zeiten
 * vereinbart, zählen die Wochentage, für die eine steht. Sind GAR KEINE
 * eingetragen, zählt montags bis freitags.
 *
 * Nicht `heuteVereinbart` aus der Tagesliste: Dort gilt ohne eingetragene
 * Zeiten JEDER Tag — richtig für eine Liste, die nur an offenen Tagen jemand
 * aufschlägt, und falsch für ein Monatsblatt, auf dem das Kind sonst an jedem
 * Samstag und Sonntag „fehlt".
 *
 * WELCHE ZEITEN
 * Die, die an dem Tag GALTEN (§327, `zeitenAm`) — der Aufrufer reicht sie
 * herein. Zuerst hatte die Betreuungszeit keine Geschichte, und das Buch
 * rechnete jeden vergangenen Tag mit den Zeiten von heute: Kam ein Kind im
 * März noch an fünf Tagen und heute an dreien, stand ein versäumter Donnerstag
 * im März als „kein Betreuungstag" da statt als „fehlt". Das stand ehrlich
 * auf dem Bildschirm; richtig war es dadurch nicht.
 *
 * Was auch die Geschichte nicht weiß: Änderungen aus der Zeit, bevor es sie
 * gab. Sie sind überschrieben.
 */
export function istBetreuungstag(zeiten: BetreuungszeitKurz[], tag: string): boolean {
  // Eine Zeit, die vor ihrem Beginn endet, ist keine — wie in `tagesbedarf`.
  const gueltig = zeiten.filter(z => z.von < z.bis)
  const wochentag = wochentagVon(tag)
  if (gueltig.length === 0) return wochentag <= 5
  return gueltig.some(z => z.wochentag === wochentag)
}

export interface Buchaufenthalt {
  id: string
  kommen: string
  gehen: string | null
  kommenQuelle: string
  gehenQuelle: string | null
  bestaetigtAm?: Date | string | null
}

/**
 * Der Stand eines Kindes an einem Tag in EINER Gruppe.
 *
 * WAS VOR WAS GEHT
 *   1. Ein Aufenthalt in dieser Gruppe — die Tatsache schlägt alles andere.
 *      Bestätigtes vor Gemeldetem: War das Kind morgens da und steht daneben
 *      eine Meldung der Eltern vom Nachmittag, die niemand bestätigt hat, war
 *      es da.
 *   2. Ein Aufenthalt in einer anderen Gruppe. Das Kind gehört nach den
 *      heutigen Angaben hierher, gebucht war es an dem Tag woanders (die
 *      Zugehörigkeit ist seither berichtigt worden). „Fehlt" wäre gelogen.
 *   3. Die Frage, ob das Kind hätte kommen sollen. An einem Tag, an dem es
 *      nicht erwartet wurde (das Haus war zu, der Wochentag ist nicht
 *      vereinbart), steht nichts — auch keine Abmeldung.
 *   4. Erst dann die Abmeldung, und sonst „fehlt".
 *
 * WAS HIER VORHER STAND, UND WARUM ES FALSCH WAR (§327)
 * Die Abmeldung ging vor der Frage nach dem Betreuungstag: „Sie ist
 * eingetragen worden, also steht sie da — auch an einem Tag, der nach den
 * heutigen Betreuungszeiten gar keiner wäre." Gedacht war das als Vorsicht,
 * solange vergangene Tage mit den Zeiten von heute gerechnet wurden. Es hieß
 * aber auch: Wer zwei Wochen krank gemeldet war, stand im Monatsblatt an
 * beiden Wochenenden als abgemeldet, und in der Summe standen vierzehn Tage
 * statt zehn. Von einem Tag, an dem niemand das Kind erwartet, kann man es
 * nicht abmelden — so führt es auch keine Liste, die von Hand geschrieben
 * wird. Aufgefallen ist es erst, als der Verlauf in der Kinderakte dieselbe
 * Summe in Worten hinschrieb („abgemeldet an 14 Tagen").
 */
export function buchstand(e: {
  /** Die Aufenthalte des Kindes an dem Tag in DIESER Gruppe. */
  hier: Pick<Buchaufenthalt, 'kommen' | 'gehen' | 'bestaetigtAm'>[]
  /** Hat das Kind an dem Tag einen Aufenthalt in einer anderen Gruppe? */
  woanders: boolean
  abgemeldet: boolean
  /** Hätte das Kind kommen sollen: Es gehört zur Gruppe, das Haus war offen, der Wochentag ist vereinbart. */
  betreuungstag: boolean
  tag: string
  heute: string
}): Buchstand {
  const bestaetigt = e.hier.filter(a => !nurGemeldet(a))
  if (bestaetigt.length > 0) {
    if (bestaetigt.some(a => !a.gehen)) return e.tag === e.heute ? 'da' : 'ohne_gehzeit'
    return 'anwesend'
  }
  if (e.hier.length > 0) return 'gemeldet'
  if (e.woanders) return 'woanders'
  if (!e.betreuungstag) return 'frei'
  if (e.abgemeldet) return 'abgemeldet'
  return e.tag === e.heute ? 'erwartet' : 'fehlt'
}

export interface Buchzelle {
  stand: Buchstand
  /** Die Aufenthalte in dieser Gruppe an dem Tag, nach dem Kommen geordnet. */
  aufenthalte: (Omit<Buchaufenthalt, 'bestaetigtAm'> & { bestaetigt: boolean })[]
  /** Gehört das Kind an dem Tag zur Gruppe — oder steht es nur hier, weil es hier gebucht war? */
  gefuehrt: boolean
}

export interface Buchzeile {
  id: string
  vorname: string
  nachname: string
  /** Je Tag eine Zelle — nur für Tage, an denen das Kind zur Gruppe gehörte oder in ihr gebucht war. */
  tage: Record<string, Buchzelle>
}

export interface Buchzahlen {
  /** Kinder, die an dem Tag im Buch stehen. */
  gefuehrt: number
  anwesend: number
  abgemeldet: number
  /** Betreuungstag, weder da noch abgemeldet — heute: noch nicht da. */
  fehlt: number
  ohneGehzeit: number
  nurGemeldet: number
  woanders: number
}

/** Die Zahlen eines Tages aus den Ständen der Kinder, die an ihm im Buch stehen. */
export function buchzahlen(staende: Buchstand[]): Buchzahlen {
  const wie = (s: Buchstand) => staende.filter(x => x === s).length
  return {
    gefuehrt: staende.length,
    anwesend: staende.filter(s => ANWESEND.includes(s)).length,
    abgemeldet: wie('abgemeldet'),
    fehlt: wie('fehlt') + wie('erwartet'),
    ohneGehzeit: wie('ohne_gehzeit'),
    nurGemeldet: wie('gemeldet'),
    woanders: wie('woanders'),
  }
}

/**
 * Das Buch einer Gruppe für einen Zeitraum: für jedes Kind und jeden Tag, was
 * dasteht.
 *
 * WER IM BUCH STEHT
 *   – Wer an dem Tag zur Gruppe gehört und betreut wird (erster und letzter
 *     Tag der Betreuung zählen).
 *   – Wer an dem Tag in der Gruppe gebucht war, auch wenn er nach den
 *     heutigen Angaben nicht (mehr) zu ihr gehört: Der Aufenthalt trägt die
 *     Gruppe DES TAGES, und er ist die Unterlage.
 * Ein Kind ohne einen einzigen solchen Tag im Zeitraum kommt nicht vor.
 */
export function buchRechnen(e: {
  unitId: string
  tage: string[]
  heute: string
  kinder: { id: string; vorname: string; nachname: string; betreuungVon: string; betreuungBis: string | null }[]
  zugehoerigkeiten: { kindId: string; unitId: string; von: string; bis: string | null }[]
  /** Die Aufenthalte dieser Kinder im Zeitraum — in ALLEN Gruppen. */
  aufenthalte: (Buchaufenthalt & { kindId: string; unitId: string; datum: string })[]
  abwesenheiten: { kindId: string; von: string; bis: string }[]
  /** Die Betreuungszeiten, wie sie HEUTE in der Akte stehen. */
  zeiten: (BetreuungszeitKurz & { kindId: string })[]
  /** §327 Frühere Fassungen der Betreuungszeiten: was bis zu einem Tag galt. Fehlt die Angabe, gab es keine. */
  staende?: (Betreuungsstand & { kindId: string })[]
  /** Die Tage, an denen das Haus nicht offen war (Feiertag, Schließzeit) — mit dem Grund. */
  ohneBetrieb: Record<string, string>
}): Buchzeile[] {
  const zeilen: Buchzeile[] = []
  for (const kind of e.kinder) {
    const zug = e.zugehoerigkeiten.filter(z => z.kindId === kind.id)
    const eigene = e.aufenthalte.filter(a => a.kindId === kind.id)
    const weg = e.abwesenheiten.filter(a => a.kindId === kind.id)
    const zeiten = e.zeiten.filter(z => z.kindId === kind.id)
    const staende = (e.staende ?? []).filter(s => s.kindId === kind.id)
    const tage: Record<string, Buchzelle> = {}

    for (const tag of e.tage) {
      const amTag = eigene.filter(a => a.datum === tag)
      const hier = amTag.filter(a => a.unitId === e.unitId).sort((a, b) => a.kommen.localeCompare(b.kommen))
      const betreut = kind.betreuungVon <= tag && (!kind.betreuungBis || tag <= kind.betreuungBis)
      const gefuehrt = betreut && gruppeAm(zug, tag) === e.unitId
      if (!gefuehrt && hier.length === 0) continue

      tage[tag] = {
        gefuehrt,
        stand: buchstand({
          hier,
          woanders: amTag.length > hier.length,
          abgemeldet: weg.some(a => a.von <= tag && tag <= a.bis),
          betreuungstag: gefuehrt && !e.ohneBetrieb[tag] && istBetreuungstag(zeitenAm(zeiten, staende, tag), tag),
          tag, heute: e.heute,
        }),
        aufenthalte: hier.map(a => ({
          id: a.id, kommen: a.kommen, gehen: a.gehen,
          kommenQuelle: a.kommenQuelle, gehenQuelle: a.gehenQuelle,
          bestaetigt: !nurGemeldet(a),
        })),
      }
    }
    if (Object.keys(tage).length > 0) {
      zeilen.push({ id: kind.id, vorname: kind.vorname, nachname: kind.nachname, tage })
    }
  }
  return zeilen.sort((a, b) =>
    a.vorname.localeCompare(b.vorname, 'de') || a.nachname.localeCompare(b.nachname, 'de') || a.id.localeCompare(b.id))
}

// ── Der Monat ──────────────────────────────────────────────────────────────

const MONAT = /^\d{4}-(0[1-9]|1[0-2])$/

/** „JJJJ-MM", und den Monat gibt es. */
export function istMonat(wert: unknown): wert is string {
  return typeof wert === 'string' && MONAT.test(wert)
}

/**
 * Die Tage eines Monats, die im Gruppenbuch stehen können: vom Ersten — oder
 * vom frühesten Tag, den das Buch öffnet — bis zum Letzten, höchstens bis
 * heute. Leer, wenn der Monat ganz davor oder ganz danach liegt.
 */
export function monatstage(monat: string, heute: string, fruehestens: string): string[] {
  const von = `${monat}-01` < fruehestens ? fruehestens : `${monat}-01`
  const ende = monatsende(monat)
  const bis = ende > heute ? heute : ende
  const tage: string[] = []
  for (let tag = von; tag <= bis; tag = tagPlus(tag, 1)) tage.push(tag)
  return tage
}

/** Der Monat davor oder danach („JJJJ-MM"). */
export function monatPlus(monat: string, n: number): string {
  const [jahr, m] = monat.split('-').map(Number)
  return new Date(Date.UTC(jahr, m - 1 + n, 1)).toISOString().slice(0, 7)
}

// ── Einen Aufenthalt nachtragen ────────────────────────────────────────────

/**
 * Überschneidet sich ein Aufenthalt `kommen`–`gehen` mit einem der anderen
 * desselben Tages? Gibt den ersten zurück, mit dem er es tut.
 *
 * Dieselbe Rechnung wie beim Berichtigen (`PATCH /api/kita/aufenthalt/[id]`):
 * Ein offener Aufenthalt reicht bis zum Ende des Tages.
 */
export function ueberschneidung<A extends { kommen: string; gehen: string | null }>(
  andere: A[], kommen: string, gehen: string | null,
): A | null {
  const ende = gehen ?? '24:00'
  return andere.find(x => kommen < (x.gehen ?? '24:00') && x.kommen < ende) ?? null
}
