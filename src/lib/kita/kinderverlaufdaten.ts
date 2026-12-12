/**
 * §327 Der Verlauf eines Kindes und der Abgleich je Haus — das Lesen. Die
 * Regeln stehen in `kinderverlauf.ts` und `betreuungszeit.ts`.
 *
 * WAS HIER NICHT GELESEN WIRD
 * Hinweise, Kontakte, der Grund einer Abmeldung. Der Verlauf sagt, WANN ein
 * Kind da war — nicht, warum es einmal nicht da war. Was niemand braucht,
 * verlässt die Datenbank nicht (wie im Gruppenbuch, §326).
 */

import { prisma } from '@/lib/prisma'
import { tageOhneBetrieb } from './personalbedarf'
import { zeitenAus } from './betreuungszeit'
import {
  mehrbetreuungRechnen, verlaufRechnen,
  type Mehrbetreuung, type Verlaufssumme, type Verlaufstag,
} from './kinderverlauf'

const AUFENTHALT = {
  id: true, kindId: true, unitId: true, datum: true, kommen: true, gehen: true,
  kommenQuelle: true, gehenQuelle: true, bestaetigtAm: true,
} as const

/** Die Namen der Gruppen zu ihren Kennungen. Eine Gruppe, die es nicht mehr gibt, hat keinen. */
async function gruppennamen(ids: (string | null)[]): Promise<Record<string, string>> {
  const gesucht = Array.from(new Set(ids.filter((x): x is string => !!x)))
  if (gesucht.length === 0) return {}
  const einheiten = await prisma.planningUnit.findMany({ where: { id: { in: gesucht } }, select: { id: true, name: true } })
  return Object.fromEntries(einheiten.map(e => [e.id, e.name]))
}

export interface Kindverlauf {
  tage: Verlaufstag[]
  summe: Verlaufssumme
  /** Die Namen der Gruppen, die im Verlauf vorkommen. */
  gruppen: Record<string, string>
}

/** Der Verlauf eines Kindes über aufeinanderfolgende Tage: lesen, dann rechnen lassen. */
export async function kindVerlauf(
  customerId: string,
  kind: { id: string; locationId: string; betreuungVon: string; betreuungBis: string | null },
  tage: string[], heute: string,
): Promise<Kindverlauf> {
  const von = tage[0] ?? heute
  const bis = tage[tage.length - 1] ?? heute
  const [zugehoerigkeiten, aufenthalte, abwesenheiten, zeiten, staende, ohneBetrieb] = tage.length === 0
    ? [[], [], [], [], [], {}] as const
    : await Promise.all([
      prisma.kindGruppe.findMany({ where: { kindId: kind.id }, select: { unitId: true, von: true, bis: true } }),
      prisma.kindAufenthalt.findMany({ where: { kindId: kind.id, datum: { gte: von, lte: bis } }, select: AUFENTHALT }),
      prisma.kindAbwesenheit.findMany({
        where: { kindId: kind.id, von: { lte: bis }, bis: { gte: von } }, select: { von: true, bis: true },
      }),
      prisma.kindBetreuungszeit.findMany({ where: { kindId: kind.id }, select: { wochentag: true, von: true, bis: true } }),
      // Nur die Fassungen, die in den Zeitraum hineinreichen.
      prisma.kindBetreuungsstand.findMany({
        where: { kindId: kind.id, gueltigBis: { gte: von } }, select: { gueltigBis: true, zeiten: true },
      }),
      tageOhneBetrieb(customerId, kind.locationId, von, bis),
    ])

  const verlauf = verlaufRechnen({
    tage, heute, kind,
    zugehoerigkeiten: [...zugehoerigkeiten], aufenthalte: [...aufenthalte], abwesenheiten: [...abwesenheiten],
    zeiten: [...zeiten],
    staende: staende.map(s => ({ gueltigBis: s.gueltigBis, zeiten: zeitenAus(s.zeiten) })),
    ohneBetrieb,
  })
  return {
    ...verlauf,
    gruppen: await gruppennamen(verlauf.tage.flatMap(t => [t.unitId, ...t.aufenthalte.map(a => a.unitId)])),
  }
}

export interface Hausabgleich extends Mehrbetreuung {
  gruppen: Record<string, string>
}

/**
 * Alle Kinder, die im Zeitraum IN DIESEM HAUS anwesend waren, gegen ihre
 * Betreuungszeiten.
 *
 * Vom Aufenthalt aus gelesen, nicht von der Akte: Der Aufenthalt trägt das
 * Haus des Tages. Ein Kind, dessen Betreuung inzwischen beendet ist, steht
 * für den Monat, in dem es da war, weiter in der Liste.
 */
export async function hausabgleich(customerId: string, locationId: string, tage: string[]): Promise<Hausabgleich> {
  if (tage.length === 0) return { zeilen: [], kinderAnwesend: 0, kinderOhneZeiten: 0, tageOhneGehzeit: 0, gruppen: {} }
  const von = tage[0]
  const bis = tage[tage.length - 1]

  const aufenthalte = await prisma.kindAufenthalt.findMany({
    where: { customerId, locationId, datum: { gte: von, lte: bis } }, select: AUFENTHALT,
  })
  const ids = Array.from(new Set(aufenthalte.map(a => a.kindId)))
  if (ids.length === 0) return { zeilen: [], kinderAnwesend: 0, kinderOhneZeiten: 0, tageOhneGehzeit: 0, gruppen: {} }

  const [kinder, zeiten, staende] = await Promise.all([
    prisma.kind.findMany({ where: { id: { in: ids }, customerId }, select: { id: true, vorname: true, nachname: true } }),
    prisma.kindBetreuungszeit.findMany({
      where: { kindId: { in: ids } }, select: { kindId: true, wochentag: true, von: true, bis: true },
    }),
    prisma.kindBetreuungsstand.findMany({
      where: { kindId: { in: ids }, gueltigBis: { gte: von } }, select: { kindId: true, gueltigBis: true, zeiten: true },
    }),
  ])

  const ergebnis = mehrbetreuungRechnen({
    tage, kinder, aufenthalte, zeiten,
    staende: staende.map(s => ({ kindId: s.kindId, gueltigBis: s.gueltigBis, zeiten: zeitenAus(s.zeiten) })),
  })
  return { ...ergebnis, gruppen: await gruppennamen(ergebnis.zeilen.map(z => z.unitId)) }
}
