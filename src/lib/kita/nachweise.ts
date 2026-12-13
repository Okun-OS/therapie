import { prisma } from '../prisma'
import {
  tageswerte, hausreihe, zusammenfassen, jahresmeldung, alsStunden, OHNE_GRUPPE, ALTERSGRUPPEN,
  type Tageswert, type Zeitraumwert,
} from './auswertung'

/**
 * §316 Die Nachweise lesen — eine Stelle für die Auswertung auf dem
 * Bildschirm, die Datei zum Herunterladen und die Jahresmeldung.
 *
 * Gelesen werden Kennungen und Daten; Namen von Kindern fasst diese Datei
 * nicht an. Was sie zurückgibt, sind Zahlen je Gruppe und Tag.
 *
 * NUR BESTÄTIGTE AUFENTHALTE
 * Eine Meldung der Eltern, die niemand bestätigt hat, ist keine Anwesenheit
 * (§306) — sie zählt hier so wenig wie in der Tagesliste. Die Bedingung steht
 * an der Abfrage und nicht in der Rechnung dahinter: Was nicht gelesen wird,
 * kann nicht versehentlich mitgezählt werden.
 */

export const OHNE_GRUPPE_TEXT = 'ohne Gruppe'

export interface Zeitraumzeile extends Zeitraumwert { stunden: number }
const zeile = (tage: Tageswert[]): Zeitraumzeile => {
  const w = zusammenfassen(tage)
  return { ...w, stunden: alsStunden(w.minuten) }
}

async function gruppenDesHauses(locationId: string) {
  return prisma.planningUnit.findMany({
    where: { locationId, type: 'gruppe' },
    select: { id: true, name: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })
}

/** Kinder des Hauses, deren Vertrag den Zeitraum berührt — mit ihren Gruppen. */
async function kinderImZeitraum(customerId: string, locationId: string, von: string, bis: string) {
  const kinder = await prisma.kind.findMany({
    where: {
      customerId, locationId, betreuungVon: { lte: bis },
      OR: [{ betreuungBis: null }, { betreuungBis: { gte: von } }],
    },
    select: { id: true, betreuungVon: true, betreuungBis: true, geburtsdatum: true },
  })
  const zugehoerigkeiten = kinder.length ? await prisma.kindGruppe.findMany({
    where: { kindId: { in: kinder.map(k => k.id) } },
    select: { kindId: true, unitId: true, von: true, bis: true },
  }) : []
  return { kinder, zugehoerigkeiten }
}

/** Die Tageswerte eines Hauses für einen Zeitraum — je Gruppe und Tag. */
export async function tageswerteDesHauses(
  customerId: string, locationId: string, von: string, bis: string,
): Promise<{ tage: Tageswert[]; gruppen: { id: string; name: string }[] }> {
  const [{ kinder, zugehoerigkeiten }, aufenthalte, bereinigt, gruppen] = await Promise.all([
    kinderImZeitraum(customerId, locationId, von, bis),
    prisma.kindAufenthalt.findMany({
      where: { customerId, locationId, datum: { gte: von, lte: bis }, bestaetigtAm: { not: null } },
      select: { kindId: true, unitId: true, datum: true, kommen: true, gehen: true },
    }),
    prisma.kitaTagesbelegung.findMany({
      where: { customerId, locationId, datum: { gte: von, lte: bis } },
      select: { unitId: true, datum: true, kinder: true, minuten: true },
    }),
    gruppenDesHauses(locationId),
  ])
  const tage = von <= bis
    ? tageswerte({ von, bis, kinder, zugehoerigkeiten, aufenthalte, bereinigt }) : []

  // Die Namen: die Gruppen des Hauses, dazu alles, was in den Zahlen
  // vorkommt und heute keine Gruppe dieses Hauses (mehr) ist.
  const bekannt = new Map(gruppen.map(g => [g.id, g.name]))
  const vorhanden = Array.from(new Set(tage.map(t => t.unitId)))
  const liste = [
    ...gruppen,
    ...vorhanden.filter(id => id !== OHNE_GRUPPE && !bekannt.has(id))
      .map(id => ({ id, name: 'Gruppe entfernt' })),
    ...(vorhanden.includes(OHNE_GRUPPE) ? [{ id: OHNE_GRUPPE, name: OHNE_GRUPPE_TEXT }] : []),
  ]
  return { tage, gruppen: liste }
}

export interface Jahresauswertung {
  jahr: number
  /** Der letzte ausgewertete Tag — heute, im laufenden Jahr. */
  bis: string
  gruppen: { id: string; name: string }[]
  monate: { monat: string; haus: Zeitraumzeile; gruppen: ({ unitId: string } & Zeitraumzeile)[] }[]
  gesamt: { haus: Zeitraumzeile; gruppen: ({ unitId: string } & Zeitraumzeile)[] }
  tage: Tageswert[]
}

/**
 * Ein Jahr eines Hauses: je Monat das Haus und seine Gruppen, dazu das Jahr
 * im Ganzen. Im laufenden Jahr endet die Auswertung HEUTE — die Tage danach
 * hat es noch nicht gegeben, und ein Mittel über sie wäre eine Vorhersage.
 */
export async function jahresauswertung(
  customerId: string, locationId: string, jahr: number, heute: string,
): Promise<Jahresauswertung> {
  const von = `${jahr}-01-01`
  const ende = `${jahr}-12-31`
  const bis = ende < heute ? ende : heute
  const { tage, gruppen } = await tageswerteDesHauses(customerId, locationId, von, bis)

  const jeGruppe = (liste: Tageswert[]) => gruppen
    .map(g => ({ unitId: g.id, ...zeile(liste.filter(t => t.unitId === g.id)) }))
  const monate: Jahresauswertung['monate'] = []
  for (let m = 1; m <= 12; m++) {
    const monat = `${jahr}-${String(m).padStart(2, '0')}`
    if (`${monat}-01` > bis) break
    const imMonat = tage.filter(t => t.datum.startsWith(monat))
    monate.push({ monat, haus: zeile(hausreihe(imMonat)), gruppen: jeGruppe(imMonat) })
  }
  return {
    jahr, bis, gruppen, monate,
    gesamt: { haus: zeile(hausreihe(tage)), gruppen: jeGruppe(tage) },
    tage,
  }
}

export interface Meldungsvorschau {
  stichtag: string
  belegt: number
  nachGruppe: { gruppe: string; belegt: number }[]
  nachAlter: { gruppe: string; text: string; belegt: number }[]
}

/** Die Jahresmeldung eines Hauses zum Stichtag — mit den NAMEN der Gruppen. */
export async function meldungZumStichtag(
  customerId: string, locationId: string, stichtag: string,
): Promise<Meldungsvorschau> {
  const [{ kinder, zugehoerigkeiten }, gruppen] = await Promise.all([
    kinderImZeitraum(customerId, locationId, stichtag, stichtag),
    gruppenDesHauses(locationId),
  ])
  const m = jahresmeldung(kinder, zugehoerigkeiten, stichtag)
  const name = new Map(gruppen.map(g => [g.id, g.name]))
  // In der Reihenfolge der Gruppen des Hauses; Entferntes und „ohne Gruppe" am Ende.
  const reihenfolge = (unitId: string) => {
    const i = gruppen.findIndex(g => g.id === unitId)
    return i >= 0 ? i : unitId === OHNE_GRUPPE ? gruppen.length + 1 : gruppen.length
  }
  return {
    stichtag: m.stichtag,
    belegt: m.belegt,
    nachGruppe: m.nachGruppe
      .sort((a, b) => reihenfolge(a.unitId) - reihenfolge(b.unitId))
      .map(g => ({
        gruppe: g.unitId === OHNE_GRUPPE ? OHNE_GRUPPE_TEXT : name.get(g.unitId) ?? 'Gruppe entfernt',
        belegt: g.belegt,
      })),
    nachAlter: m.nachAlter.map(a => ({
      gruppe: a.gruppe, text: ALTERSGRUPPEN.find(x => x.id === a.gruppe)!.text, belegt: a.belegt,
    })),
  }
}
