/**
 * §338 Die Hinweise der Abrechnung — gespeichert, damit sie jemand lesen kann.
 *
 * WAS VORHER GALT
 * Die Vorbereitung eines Monats (`POST /api/payroll/vorbereiten`) gab Hinweise
 * zurück: je Person, was der Rechenkern meldet — die Märzklausel („bitte mit
 * dem Steuerberater klären"), die Mehrfachbeschäftigung, den Teilmonat, eine
 * Einmalzahlung über der Jahresgrenze —, dazu Hinweise zur betrieblichen
 * Altersvorsorge, zur Abfindung, zu einer GESCHEITERTEN PFÄNDUNG; wer nicht
 * abgerechnet wurde und warum; und was den Betrieb betrifft. Die Seite zeigte
 * davon eine kurze Meldung mit der Zusammenfassung und, solange sie offen
 * blieb, die Liste „ohne Freigabe". Die Hinweise je Person zeigte sie nicht,
 * und die Zusammenfassung zählte sie nicht einmal. Im Quelltext stand „sie
 * wird gemeldet" — gemeldet wurde an niemanden. Gefunden am 09.12.2026 bei
 * §334, als ich nachsah, WO dessen neue Hinweise landen.
 *
 * WIE JETZT
 * Ein Hinweis ist eine Zeile (`PayrollHinweis`): zur Person oder zum Betrieb,
 * für einen Monat. Jeder Lauf ersetzt die Zeilen der Personen, die er
 * angefasst hat — nicht anhäufen, nicht stehenlassen: Was dasteht, ist das,
 * was der letzte Lauf zu sagen hatte. Die Zeilen einer freigegebenen
 * Abrechnung bleiben stehen, wie die Abrechnung selbst. Die Seite liest sie
 * mit den Abrechnungen des Monats; sie überstehen damit das Neuladen.
 *
 * Reine Funktionen oben, die beiden Zugriffe auf die Datenbank unten.
 */

import type { PrismaClient } from '@prisma/client'

/**
 * Was für ein Hinweis es ist. Die drei „nicht abgerechnet" sagen, dass es für
 * die Person in diesem Monat KEINE Abrechnung gibt — sie stehen auf der Seite
 * deshalb für sich und nicht an einer Zeile.
 */
export const HINWEISARTEN = {
  // §342 Die Abrechnung stammt aus der Eingabe, nicht aus dem Lohnlauf (`einzelabrechnung.ts`).
  vonHand: 'Von Hand gerechnet',
  hinweis: 'Hinweis zur Abrechnung',
  veraltet: 'Steuermerkmale veraltet',
  ausgeglichen: 'Korrektur ausgeglichen',
  verschoben: 'Korrektur verschoben',
  unvollstaendig: 'Nicht abgerechnet — Lohn-Stammdaten unvollständig',
  nichtBeschaeftigt: 'Nicht abgerechnet — in diesem Monat nicht beschäftigt',
  ohneFreigabe: 'Nicht abgerechnet — der Monat ist nicht freigegeben',
  betrieb: 'Hinweis zum Betrieb',
} as const
export type Hinweisart = keyof typeof HINWEISARTEN

const OHNE_ABRECHNUNG: ReadonlySet<string> = new Set(['unvollstaendig', 'nichtBeschaeftigt', 'ohneFreigabe'])
export const istOhneAbrechnung = (art: string) => OHNE_ABRECHNUNG.has(art)

export interface Hinweiszeile {
  /** `null`: Der Hinweis betrifft den Betrieb */
  employeeId: string | null
  employeeName: string | null
  locationId: string | null
  art: Hinweisart
  text: string
}

/**
 * §159 Hinweise, die den Betrieb betreffen und nicht die einzelne Person: fehlende Umlagesätze. Der Rechenkern
 * meldet sie bei jeder Abrechnung; einmal gesagt reicht — sonst steht derselbe Satz hundertmal in der Liste, und
 * niemand liest sie mehr. EINE Stelle für diese Unterscheidung: die Vorbereitung des Monats und der Einzelweg
 * fragen beide hier.
 */
const BETRIEBSSACHE = /U1-Satz|U2-Satz|Insolvenzgeldumlage für/
export const istBetriebssache = (text: string) => BETRIEBSSACHE.test(text)

interface Person { id: string; name: string; locationId?: string | null }

/** Ein Hinweis zu einer Person. */
export function zurPerson(person: Person, art: Exclude<Hinweisart, 'betrieb'>, text: string): Hinweiszeile {
  return { employeeId: person.id, employeeName: person.name, locationId: person.locationId ?? null, art, text }
}

/**
 * Ein Text mit seinem Betrag — „Nachzahlung aus Oktober 2026: +1.234,56 € netto".
 *
 * In der Schreibweise, in der Beträge überall sonst auf der Seite stehen: Tausenderpunkt und Komma. Die erste
 * Fassung schrieb `toFixed(2)` und tauschte den Punkt gegen ein Komma — „+1234,56 €". Gesehen beim Durchlesen vor
 * dem Einchecken; die Prüfung an der Schnittstelle rechnet mit 12,34 €, und dort sieht man es nicht.
 */
export function mitBetrag(text: string, netto: number): string {
  const betrag = Math.abs(netto).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return `${text}: ${netto < 0 ? '−' : '+'}${betrag} € netto`
}

/** Ein Hinweis zum Betrieb — er hängt an keiner Person und an keinem Standort. */
export function zumBetrieb(text: string): Hinweiszeile {
  return { employeeId: null, employeeName: null, locationId: null, art: 'betrieb', text }
}

/**
 * Was gespeichert wird: ohne leere Texte, und derselbe Satz zur selben Person
 * nur einmal. (Zwei Quellen können dasselbe melden — etwa der Rechenkern und
 * die Abfindung. Einmal gesagt reicht; doppelt Gesagtes liest niemand.)
 * Die Reihenfolge bleibt die des Laufs.
 */
export function bereinigen(zeilen: Hinweiszeile[]): Hinweiszeile[] {
  const gesehen = new Set<string>()
  const aus: Hinweiszeile[] = []
  for (const z of zeilen) {
    const text = (z.text ?? '').trim()
    if (!text) continue
    const schluessel = `${z.employeeId ?? ''}\u0000${z.art}\u0000${text}`
    if (gesehen.has(schluessel)) continue
    gesehen.add(schluessel)
    aus.push({ ...z, text })
  }
  return aus
}

export interface GespeicherterHinweis {
  id: string
  employeeId: string | null
  employeeName: string | null
  art: string
  text: string
  erstelltAm: string
}

/** Hinweise zu einer Abrechnung, deren Zeile die Seite nicht zeigt — sie brauchen trotzdem einen Ort. */
export const VERWAIST = 'verwaist'

export interface Hinweisgruppen {
  /** Was den Betrieb betrifft */
  betrieb: GespeicherterHinweis[]
  /**
   * Wer in diesem Monat KEINE Abrechnung hat — nach dem GRUND, und darin nach
   * dem Namen. Der Grund zuerst: „Der Monat ist nicht freigegeben" hat seine
   * eigene Erklärung und seinen eigenen nächsten Schritt, „Stammdaten
   * unvollständig" einen anderen. (Die erste Fassung ordnete nach der Person
   * und stellte die Erklärung zur Freigabe über alle — auch über die, die
   * ausgetreten waren. Gesehen am Bildschirmfoto.)
   */
  ohneAbrechnung: { art: string; personen: { employeeId: string; name: string; hinweise: GespeicherterHinweis[] }[] }[]
  /** Wie viele Menschen das sind — einer, der unter zwei Gründen steht, zählt einmal */
  personenOhneAbrechnung: number
  /** Hinweise zu einer Abrechnung, die es gibt — nach der Person */
  jeAbrechnung: Record<string, GespeicherterHinweis[]>
  /** Alle Hinweise zusammen — die Zahl, die über der Liste steht */
  anzahl: number
  /** Der jüngste Hinweis — „Stand" der Liste; `null`, wenn es keinen gibt */
  stand: string | null
}

/**
 * Die gespeicherten Hinweise, so geordnet, wie die Seite sie zeigt.
 *
 * `mitAbrechnung` sind die Personen, für die die Seite eine Abrechnung zeigt.
 * Ein Hinweis zu einer Abrechnung, deren Zeile es nicht gibt, darf nicht
 * verschwinden — er steht dann unter `VERWAIST`. Ein Hinweis ohne Ort auf der
 * Seite wäre wieder einer, den niemand liest.
 */
const GRUNDFOLGE = ['ohneFreigabe', 'unvollstaendig', 'nichtBeschaeftigt', VERWAIST]

export function gruppieren(zeilen: GespeicherterHinweis[], mitAbrechnung: Iterable<string>): Hinweisgruppen {
  const da = new Set(mitAbrechnung)
  const betrieb: GespeicherterHinweis[] = []
  const jeGrund = new Map<string, Map<string, { employeeId: string; name: string; hinweise: GespeicherterHinweis[] }>>()
  const ohneAbrechnung = new Set<string>()
  const jeAbrechnung: Record<string, GespeicherterHinweis[]> = {}
  let stand: string | null = null
  for (const z of zeilen) {
    if (stand === null || z.erstelltAm > stand) stand = z.erstelltAm
    if (!z.employeeId) { betrieb.push(z); continue }
    const ohne = istOhneAbrechnung(z.art)
    if (!ohne && da.has(z.employeeId)) {
      (jeAbrechnung[z.employeeId] ??= []).push(z)
      continue
    }
    if (ohne) ohneAbrechnung.add(z.employeeId)
    const grund = ohne ? z.art : VERWAIST
    const personen = jeGrund.get(grund) ?? new Map()
    const eintrag = personen.get(z.employeeId)
      ?? { employeeId: z.employeeId, name: z.employeeName ?? 'Ohne Namen', hinweise: [] }
    eintrag.hinweise.push(z)
    personen.set(z.employeeId, eintrag)
    jeGrund.set(grund, personen)
  }
  /*
   * §342 An einer von Hand gerechneten Abrechnung steht ZUERST, dass sie es ist — der Satz rahmt alles, was danach
   * kommt. Gelesen werden die Zeilen nach Art und Text geordnet; „vonHand" stünde damit hinter allem anderen.
   */
  for (const id of Object.keys(jeAbrechnung)) {
    const liste = jeAbrechnung[id]
    jeAbrechnung[id] = [...liste.filter(h => h.art === 'vonHand'), ...liste.filter(h => h.art !== 'vonHand')]
  }
  return {
    betrieb,
    // Feste Reihenfolge der Gründe — der zuerst, an dem jemand kein Geld bekommt, obwohl er gearbeitet hat (§136).
    ohneAbrechnung: GRUNDFOLGE.filter(g => jeGrund.has(g)).map(g => ({
      art: g,
      personen: Array.from(jeGrund.get(g)!.values()).sort((a, b) => a.name.localeCompare(b.name, 'de')),
    })),
    personenOhneAbrechnung: ohneAbrechnung.size,
    jeAbrechnung,
    anzahl: zeilen.length,
    stand,
  }
}

type Db = Pick<PrismaClient, 'payrollHinweis' | '$transaction'>

/**
 * Was ein Lauf mit den Hinweisen zum BETRIEB tut.
 *
 *   `ersetzen`   Der Lauf hat den ganzen Betrieb gerechnet: Was er zum Betrieb
 *                zu sagen hat, ist alles, was es zu sagen gibt.
 *   `ergaenzen`  Der Lauf hat nur einen Teil gerechnet (einen Standort, oder
 *                eine einzelne Abrechnung von Hand). Was er meldet, kommt
 *                dazu — aber er entfernt nichts: Ein Hinweis wie „der
 *                Umlagesatz der Kasse X ist nicht hinterlegt" stammt von den
 *                Menschen, die bei X versichert sind, und die können an einem
 *                anderen Standort arbeiten.
 *
 * Die erste Fassung kannte nur „ersetzen oder nicht" und ersetzte bei jedem
 * Lauf. Der Lauf eines Standorts hätte damit die Hinweise entfernt, die aus
 * den anderen Standorten stammten — aufgefallen beim Schreiben der
 * Dokumentation, vor dem Commit.
 *
 * §342 Es gab eine dritte Art, `lassen`, für die einzelne Abrechnung von Hand:
 * Was sie zum Betrieb meldete, wurde verworfen. Das war richtig, solange sie
 * ohne die Umlagesätze rechnete und der Rechenkern deshalb JEDES Mal meldete,
 * sie fehlten. Seit sie mit ihnen rechnet, stimmt, was sie meldet — und sie
 * ergänzt wie der Lauf eines Standorts. Niemand ruft `lassen` mehr auf; eine
 * Möglichkeit, die keiner benutzt und deren Beschreibung nicht mehr stimmt,
 * steht hier nicht mehr.
 */
export type Betriebshinweise = 'ersetzen' | 'ergaenzen'

/**
 * Die Hinweise eines Laufs speichern: Die Zeilen der genannten Personen werden
 * ERSETZT, nicht ergänzt.
 *
 * `personen` sind die, deren bisherige Zeilen für diesen Monat wegfallen —
 * alle, die der Lauf angefasst hat, auch die, zu denen er nichts mehr zu
 * sagen hat: Ein Hinweis, dessen Grund behoben ist, muss verschwinden. Wer
 * nicht genannt ist (eine freigegebene Abrechnung, ein anderer Standort),
 * behält seine Zeilen. Was mit den Hinweisen zum Betrieb geschieht, sagt
 * `betrieb`.
 *
 * Löschen und Anlegen in EINEM Vorgang: Scheitert das Anlegen, stehen die
 * alten Hinweise noch da — nicht keine.
 */
export async function hinweiseErsetzen(db: Db, lauf: {
  customerId: string
  year: number
  month: number
  erstelltVon?: string | null
  personen: string[]
  betrieb: Betriebshinweise
  zeilen: Hinweiszeile[]
}): Promise<number> {
  let zeilen = bereinigen(lauf.zeilen)
  if (lauf.betrieb === 'ergaenzen' && zeilen.some(z => z.employeeId === null)) {
    // Was zum Betrieb schon dasteht, wird nicht noch einmal angelegt.
    const da = new Set((await db.payrollHinweis.findMany({
      where: { customerId: lauf.customerId, year: lauf.year, month: lauf.month, employeeId: null },
      select: { text: true },
    })).map(h => h.text))
    zeilen = zeilen.filter(z => z.employeeId !== null || !da.has(z.text))
  }
  const weg = [
    ...(lauf.personen.length > 0 ? [{ employeeId: { in: lauf.personen } }] : []),
    ...(lauf.betrieb === 'ersetzen' ? [{ employeeId: null }] : []),
  ]
  if (weg.length === 0 && zeilen.length === 0) return 0
  await db.$transaction([
    ...(weg.length > 0
      ? [db.payrollHinweis.deleteMany({ where: { customerId: lauf.customerId, year: lauf.year, month: lauf.month, OR: weg } })]
      : []),
    ...(zeilen.length > 0
      ? [db.payrollHinweis.createMany({
          data: zeilen.map(z => ({
            customerId: lauf.customerId, year: lauf.year, month: lauf.month,
            employeeId: z.employeeId, employeeName: z.employeeName, locationId: z.locationId,
            art: z.art, text: z.text, erstelltVon: lauf.erstelltVon ?? null,
          })),
        })]
      : []),
  ])
  return zeilen.length
}

/**
 * Die Hinweise eines Monats, soweit der Aufrufer sie sehen darf.
 *
 * `standorte` wie bei den Abrechnungen selbst: `null` heißt alle; sonst nur
 * Hinweise zu Personen dieser Standorte. Hinweise zum Betrieb sieht jeder, der
 * Abrechnungen sehen darf — sie nennen keinen Menschen.
 */
export async function hinweiseLesen(db: Pick<PrismaClient, 'payrollHinweis'>, wo: {
  customerId: string
  year: number
  month: number
  standorte: string[] | null
}): Promise<GespeicherterHinweis[]> {
  const zeilen = await db.payrollHinweis.findMany({
    where: {
      customerId: wo.customerId, year: wo.year, month: wo.month,
      ...(wo.standorte === null ? {} : { OR: [{ employeeId: null }, { locationId: { in: wo.standorte } }] }),
    },
    // Eine feste Reihenfolge, unabhängig davon, in welcher die Zeilen angelegt wurden: erst der Betrieb,
    // dann nach Name — wer die Seite zweimal lädt, sieht zweimal dasselbe.
    orderBy: [{ employeeName: { sort: 'asc', nulls: 'first' } }, { art: 'asc' }, { text: 'asc' }, { id: 'asc' }],
    select: { id: true, employeeId: true, employeeName: true, art: true, text: true, erstelltAm: true },
  })
  return zeilen.map(z => ({ ...z, erstelltAm: z.erstelltAm.toISOString() }))
}
