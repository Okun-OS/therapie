import { createHmac } from 'crypto'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { kitaSiegelschluessel } from './kinderschluessel'

type DB = Prisma.TransactionClient | typeof prisma

/**
 * §390 Das Siegel einer Chipnummer.
 *
 * Der Träger steckt mit drin: Derselbe Chip hätte bei zwei Trägern zwei
 * verschiedene Siegel — an der Tabelle ist nicht abzulesen, dass es derselbe
 * ist, und ein Siegel des einen passt nie auf eine Zeile des anderen.
 */
export const chipSiegel = (customerId: string, nummer: string): string =>
  createHmac('sha256', kitaSiegelschluessel('chip')).update(`${customerId}:${nummer}`).digest('hex')

/** Was die Akte über den Chip eines Kindes zeigt — nie die Nummer, nie das Siegel. */
export type Chipauskunft = { endung: string; ausgegebenAm: Date }

export async function chipDesKindes(db: DB, kindId: string): Promise<Chipauskunft | null> {
  return db.kindChip.findUnique({ where: { kindId }, select: { endung: true, ausgegebenAm: true } })
}

export type Chipzuweisung =
  | { ok: true; geaendert: boolean; ersetzt: boolean; chip: Chipauskunft }
  | { ok: false; grund: 'vergeben' }
  | { ok: false; grund: 'hat_schon'; chip: Chipauskunft }

/**
 * Weist einem Kind einen Chip zu — unter der Sperre des Trägers, die der
 * Aufrufer hält.
 *
 * DERSELBE CHIP NOCH EINMAL ändert nichts: Das Datum der Ausgabe bleibt das
 * der Ausgabe. EINER, DER SCHON EINEM ANDEREN KIND GEHÖRT, wird abgelehnt,
 * und zwar ohne zu sagen, wem: Das andere Kind kann in einem Haus sein, das
 * die Leitung nichts angeht.
 *
 * EIN ANDERER CHIP ERSETZT DEN BISHERIGEN NUR AUSDRÜCKLICH (`ersetzen`). Wer
 * zuweist, hat eine Akte vor sich, in der „kein Chip" stand — oder ein
 * bestimmter. Hat inzwischen jemand anderes dem Kind einen gegeben, würde
 * ein stilles Ersetzen ihn wegnehmen, ohne dass es jemand wollte: Der eben
 * ausgegebene Chip meldete am nächsten Morgen niemanden mehr an. Die erste
 * Fassung ersetzte immer; gefunden beim Wiederlesen mit der Frage „Was hat
 * die Person gesehen, als sie das abschickte?", von keiner Prüfung.
 */
export async function chipZuweisen(db: DB, p: {
  customerId: string; kindId: string; nummer: string; endung: string; userId: string; ersetzen: boolean
}): Promise<Chipzuweisung> {
  const siegel = chipSiegel(p.customerId, p.nummer)
  const traegt = await db.kindChip.findUnique({
    where: { customerId_siegel: { customerId: p.customerId, siegel } },
    select: { kindId: true, endung: true, ausgegebenAm: true },
  })
  if (traegt && traegt.kindId !== p.kindId) return { ok: false, grund: 'vergeben' }
  if (traegt) return { ok: true, geaendert: false, ersetzt: false, chip: { endung: traegt.endung, ausgegebenAm: traegt.ausgegebenAm } }

  const bisher = await db.kindChip.findUnique({
    where: { kindId: p.kindId }, select: { id: true, endung: true, ausgegebenAm: true },
  })
  if (bisher && !p.ersetzen) return { ok: false, grund: 'hat_schon', chip: { endung: bisher.endung, ausgegebenAm: bisher.ausgegebenAm } }
  const jetzt = new Date()
  const chip = bisher
    ? await db.kindChip.update({
      where: { id: bisher.id },
      data: { siegel, endung: p.endung, ausgegebenAm: jetzt, ausgegebenVon: p.userId },
      select: { endung: true, ausgegebenAm: true },
    })
    : await db.kindChip.create({
      data: { customerId: p.customerId, kindId: p.kindId, siegel, endung: p.endung, ausgegebenAm: jetzt, ausgegebenVon: p.userId },
      select: { endung: true, ausgegebenAm: true },
    })
  return { ok: true, geaendert: true, ersetzt: !!bisher, chip }
}

/** Nimmt einem Kind seinen Chip — verloren, zurückgegeben, vertauscht. Sagt, ob es einen gab. */
export async function chipEntfernen(db: DB, kindId: string): Promise<boolean> {
  return (await db.kindChip.deleteMany({ where: { kindId } })).count > 0
}

/** §391 Zu welchem Kind dieses Trägers gehört die Nummer? Gefunden wird es am Siegel — die Nummer selbst kennt die Tabelle nicht. */
export async function kindZumChip(db: DB, customerId: string, nummer: string): Promise<string | null> {
  const zeile = await db.kindChip.findUnique({
    where: { customerId_siegel: { customerId, siegel: chipSiegel(customerId, nummer) } }, select: { kindId: true },
  })
  return zeile?.kindId ?? null
}
