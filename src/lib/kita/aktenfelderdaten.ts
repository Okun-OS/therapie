/**
 * §328 Die freien Felder des Trägers — das Lesen und Schreiben. Die Regeln
 * stehen in `aktenfelder.ts`.
 */

import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { kitaEntschluesseln, kitaVerschluesseln } from './kinderschluessel'
import { wertText, type Aktenfeld, type Feldart, type Grundlage, type Sichtbarkeit } from './aktenfelder'

type DB = Prisma.TransactionClient
/** Die Datenbank — oder eine laufende Transaktion, wenn unter der Sperre gelesen wird. */
type Leser = DB | typeof prisma

/**
 * EINE Sperre je Träger: für alles, was Felder anlegt, ändert oder streicht —
 * und für das Schreiben der Einträge.
 *
 * WARUM ES SIE GIBT
 * Zuerst gab es sie nicht; jede Schnittstelle las, prüfte und schrieb für
 * sich. Das hält, solange niemand gleichzeitig arbeitet. Tun es zwei — der
 * Träger richtet die Felder ein, während die Leitung schon Akten füllt —,
 * gibt es zwei Augenblicke, in denen die Akte Unsinn speichert:
 *
 *   – Der Träger STREICHT ein Feld, während ein Eintrag dazu gespeichert
 *     wird: Der Eintrag bliebe ohne Feld liegen — verschlüsselt, in keiner
 *     Akte zu sehen und in keiner Auskunft genannt, bis die Betreuung endet.
 *   – Der Träger ändert die ART eines Feldes („noch nichts eingetragen"),
 *     während der erste Eintrag entsteht: Unter einem Datum stünde „ja"; und
 *     ebenso bei der Grundlage — ein Eintrag ohne Tag der Einwilligung unter
 *     einem Feld, das ihn verlangt.
 *
 * Dazu zwei harmlose: ein sechsundzwanzigstes Feld, und derselbe Name
 * zweimal im selben Augenblick (den zweiten wiese die Datenbank ab — mit
 * einem Fehler statt mit einem Satz).
 *
 * WIE
 * Die Sperre gilt bis zum Ende der Transaktion. Wer sie nimmt, liest die
 * Felder DANACH — was er davor gelesen hat, kann schon überholt sein.
 */
export const aktenfelderSperren = (db: DB, customerId: string) =>
  db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-aktenfelder:' + customerId}))`

export interface Feldzeile extends Aktenfeld {
  id: string
}

const alsFeld = (f: {
  id: string; name: string; art: string; auswahl: unknown; sichtbarFuer: string
  besonders: boolean; grundlage: string | null; vorschrift: string | null
}): Feldzeile => ({
  id: f.id, name: f.name, art: f.art as Feldart,
  auswahl: Array.isArray(f.auswahl) ? f.auswahl.filter((x): x is string => typeof x === 'string') : [],
  sichtbarFuer: f.sichtbarFuer as Sichtbarkeit,
  besonders: f.besonders, grundlage: f.grundlage as Grundlage | null, vorschrift: f.vorschrift,
})

/** Die Felder eines Trägers, in der Reihenfolge, in der sie in der Akte stehen. */
export async function felderVon(customerId: string, db: Leser = prisma): Promise<Feldzeile[]> {
  const felder = await db.kitaAktenfeld.findMany({
    where: { customerId }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  })
  return felder.map(alsFeld)
}

/** Zu wie vielen Kindern es je Feld einen Eintrag gibt. */
export async function eintraegeJeFeld(customerId: string): Promise<Record<string, number>> {
  const zahlen = await prisma.kindAktenwert.groupBy({ by: ['feldId'], where: { customerId }, _count: { _all: true } })
  return Object.fromEntries(zahlen.map(z => [z.feldId, z._count._all]))
}

export interface Angabe extends Feldzeile {
  /** Der Eintrag dieses Kindes — `null`: keiner. */
  wert: string | null
  einwilligungAm: string | null
}

/** Alle Felder des Trägers mit dem, was für dieses Kind eingetragen ist — für die Akte der Leitung. */
export async function angabenVon(customerId: string, kindId: string): Promise<Angabe[]> {
  const [felder, werte] = await Promise.all([
    felderVon(customerId),
    prisma.kindAktenwert.findMany({ where: { kindId, customerId } }),
  ])
  return felder.map(feld => {
    const w = werte.find(x => x.feldId === feld.id)
    return { ...feld, wert: w ? kitaEntschluesseln(w.wertVerschluesselt) : null, einwilligungAm: w?.einwilligungAm ?? null }
  })
}

/**
 * Was die GRUPPE im Dienst zu einem Kind sieht: nur Felder, die der Träger
 * für die Gruppe freigegeben hat, nur die mit einem Eintrag — und nur Name
 * und Wert. Weder die Grundlage noch der Tag der Einwilligung gehören an die
 * Garderobe.
 */
export async function angabenFuerDieGruppe(customerId: string, kindId: string): Promise<{ name: string; wert: string }[]> {
  const felder = await prisma.kitaAktenfeld.findMany({
    where: { customerId, sichtbarFuer: 'gruppe' }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  })
  if (felder.length === 0) return []
  const werte = await prisma.kindAktenwert.findMany({
    where: { kindId, customerId, feldId: { in: felder.map(f => f.id) } },
  })
  return felder.flatMap(feld => {
    const w = werte.find(x => x.feldId === feld.id)
    const wert = w ? kitaEntschluesseln(w.wertVerschluesselt) : null
    return wert ? [{ name: feld.name, wert: wertText(feld.art as Feldart, wert) }] : []
  })
}

/**
 * Die Einträge eines Kindes schreiben: Was `wert: null` trägt, geht; was sich
 * nicht geändert hat, bleibt unberührt (sonst stünde an jedem Eintrag der Tag
 * des letzten Speicherns der ganzen Akte). Gibt die Namen der Felder zurück,
 * an denen sich etwas geändert hat — für das Protokoll, ohne die Werte.
 *
 * Läuft IN der Transaktion dessen, der ruft — und der hält die Sperre
 * (`aktenfelderSperren`) und hat die Felder unter ihr gelesen.
 */
export async function angabenSchreiben(db: DB, e: {
  customerId: string; kindId: string; von: string
  angaben: { feld: Feldzeile; wert: string | null; einwilligungAm: string | null }[]
}): Promise<string[]> {
  const vorhanden = await db.kindAktenwert.findMany({ where: { kindId: e.kindId, customerId: e.customerId } })
  const geaendert: string[] = []
  for (const a of e.angaben) {
    const alt = vorhanden.find(x => x.feldId === a.feld.id)
    if (a.wert === null) {
      if (alt) {
        await db.kindAktenwert.delete({ where: { id: alt.id } })
        geaendert.push(a.feld.name)
      }
      continue
    }
    if (alt && kitaEntschluesseln(alt.wertVerschluesselt) === a.wert && alt.einwilligungAm === a.einwilligungAm) continue
    const daten = { wertVerschluesselt: kitaVerschluesseln(a.wert), einwilligungAm: a.einwilligungAm, eingetragenVon: e.von }
    if (alt) await db.kindAktenwert.update({ where: { id: alt.id }, data: daten })
    else await db.kindAktenwert.create({ data: { kindId: e.kindId, customerId: e.customerId, feldId: a.feld.id, ...daten } })
    geaendert.push(a.feld.name)
  }
  return geaendert
}

/** In wie vielen Einträgen eines Auswahlfelds eine der Möglichkeiten steht — für die Frage, ob sie sich streichen lässt. */
export async function inGebrauch(customerId: string, feldId: string, moeglichkeiten: string[], db: Leser = prisma): Promise<number> {
  if (moeglichkeiten.length === 0) return 0
  const werte = await db.kindAktenwert.findMany({ where: { customerId, feldId }, select: { wertVerschluesselt: true } })
  return werte.filter(w => moeglichkeiten.includes(kitaEntschluesseln(w.wertVerschluesselt) ?? '')).length
}
