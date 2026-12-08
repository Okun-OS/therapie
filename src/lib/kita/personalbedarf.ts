/**
 * §322 Der Personalbedarf eines Hauses — die Daten dazu.
 *
 * Die Rechnung steht in `bedarf.ts` und kennt keine Datenbank; hier wird
 * geholt, was sie braucht, und nichts gerechnet, was dort hingehört.
 *
 * ZWEI AUFRUFER, EINE RECHNUNG
 * Die Oberfläche der Leitung („Personalbedarf") und der Dienstplan
 * (`rule-model-service.ts`) bekommen ihre Zahlen aus derselben Funktion.
 * Gäbe es zwei, zeigte die Seite irgendwann einen anderen Bedarf, als der
 * Plan gerechnet hat.
 */

import { prisma } from '@/lib/prisma'
import { getPublicHolidayName } from '@/lib/holidays'
import { tageZwischen } from './auswertung'
import {
  besetzungsregelAus, tagesbedarf, bedarfFuerDenPlan,
  type Besetzungsregel, type Tagesbedarf, type Gruppendienst,
} from './bedarf'
import { gruppeAufloesen } from './dienstbindung'

export interface Bedarfsgruppe {
  id: string
  name: string
  unterwegsVon: string | null
  unterwegsBis: string | null
}

export interface Hausbedarf {
  /** `null`: Für dieses Haus ist keine Besetzungsregel eingestellt — dann ist `tage` leer. */
  regel: Besetzungsregel | null
  gruppen: Bedarfsgruppe[]
  tage: Tagesbedarf[]
  /** Je Tag: Kinder mit Vertrag, die in keiner Gruppe dieses Hauses stehen. */
  ohneGruppe: Record<string, number>
  /**
   * Die Tage im Zeitraum, an denen das Haus nicht offen ist — mit dem Grund:
   * der Name des Feiertags oder der Schließzeit. An ihnen wird niemand
   * erwartet, und für sie wird kein Bedarf gerechnet.
   */
  ohneBetrieb: Record<string, string>
}

/** Die Besetzungsregel eines Hauses — `null`, wenn keine (gültige) eingestellt ist. */
export async function besetzungsregelVon(locationId: string): Promise<Besetzungsregel | null> {
  const s = await prisma.kitaStandort.findUnique({ where: { locationId }, select: { besetzung: true } })
  return besetzungsregelAus(s?.besetzung)
}

/** Ist diese Gruppe an dem Tag unterwegs (§182)? */
export function istUnterwegs(gruppe: { unterwegsVon: string | null; unterwegsBis: string | null }, tag: string): boolean {
  return !!gruppe.unterwegsVon && !!gruppe.unterwegsBis && gruppe.unterwegsVon <= tag && tag <= gruppe.unterwegsBis
}

/**
 * Was jede Gruppe des Hauses an jedem Tag des Zeitraums braucht.
 *
 * Ohne eingestellte Regel kommt eine leere Liste zurück — kein Bedarf von 0.
 * Der Unterschied ist der zwischen „nicht eingestellt" und „niemand nötig",
 * und der Dienstplan muss ihn kennen.
 *
 * WANN DAS HAUS NICHT OFFEN IST
 * An einem gesetzlichen Feiertag (im Land des Standorts) und in einer
 * Schließzeit des Hauses (`ClosurePeriod` — Betriebsferien, Brückentage)
 * wird niemand erwartet. Die Schließzeit fehlte zuerst: Zwischen den Jahren
 * hätte die Seite für jede Gruppe Kinder erwartet und „fehlt" gemeldet —
 * während das ganze Haus im Pflichturlaub ist —, und der Dienstplan hätte
 * für ein geschlossenes Haus Besetzung verlangt. Aufgefallen beim
 * Durchdenken, nicht in einer Prüfung: Keine von ihnen kannte Schließzeiten.
 *
 * Eine GRUPPENFAHRT steht an der Gruppe (`unterwegsVon`/`unterwegsBis`) und
 * wird hier NICHT herausgerechnet: Auf der Fahrt sind die Kinder ja da, nur
 * woanders — was das für die Besetzung heißt, entscheidet der Dienstplan
 * (§182), nicht diese Rechnung.
 */
export async function bedarfDesHauses(
  customerId: string, locationId: string, von: string, bis: string,
): Promise<Hausbedarf> {
  const [ort, gruppen, einstellung, schliesszeiten] = await Promise.all([
    prisma.location.findFirst({ where: { id: locationId, customerId }, select: { state: true } }),
    prisma.planningUnit.findMany({
      where: { locationId, type: 'gruppe' },
      select: { id: true, name: true, unterwegsVon: true, unterwegsBis: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    }),
    prisma.kitaStandort.findUnique({ where: { locationId }, select: { besetzung: true } }),
    prisma.closurePeriod.findMany({
      where: { locationId, startDate: { lte: bis }, endDate: { gte: von } },
      select: { name: true, startDate: true, endDate: true },
    }),
  ])
  const regel = besetzungsregelAus(einstellung?.besetzung)
  const ohneBetrieb: Record<string, string> = {}
  if (ort) {
    for (const tag of tageZwischen(von, bis)) {
      const feiertag = getPublicHolidayName(tag, ort.state)
      const zu = schliesszeiten.find(z => z.startDate <= tag && tag <= z.endDate)
      if (feiertag) ohneBetrieb[tag] = feiertag
      else if (zu) ohneBetrieb[tag] = `Schließzeit: ${zu.name}`
    }
  }
  if (!ort || !regel) return { regel: null, gruppen, tage: [], ohneGruppe: {}, ohneBetrieb }

  const kinder = await prisma.kind.findMany({
    where: {
      customerId, locationId, betreuungVon: { lte: bis },
      OR: [{ betreuungBis: null }, { betreuungBis: { gte: von } }],
    },
    select: { id: true, geburtsdatum: true, betreuungVon: true, betreuungBis: true },
  })
  const ids = kinder.map(k => k.id)
  const [zugehoerigkeiten, zeiten, abwesenheiten] = ids.length === 0 ? [[], [], []] : await Promise.all([
    prisma.kindGruppe.findMany({ where: { kindId: { in: ids } }, select: { kindId: true, unitId: true, von: true, bis: true } }),
    prisma.kindBetreuungszeit.findMany({ where: { kindId: { in: ids } }, select: { kindId: true, wochentag: true, von: true, bis: true } }),
    prisma.kindAbwesenheit.findMany({
      where: { kindId: { in: ids }, von: { lte: bis }, bis: { gte: von } },
      select: { kindId: true, von: true, bis: true },
    }),
  ])

  const { tage, ohneGruppe } = tagesbedarf({
    von, bis, gruppen: gruppen.map(g => g.id), kinder, zugehoerigkeiten, zeiten, abwesenheiten, regel,
    ohneBetrieb: tag => tag in ohneBetrieb,
  })
  return { regel, gruppen, tage, ohneGruppe: Object.fromEntries(ohneGruppe), ohneBetrieb }
}

/**
 * §323 Der Bedarf je Gruppe und Tag, so wie ihn der Dienstplan bekommt.
 *
 * LEER, WENN ES NICHTS ZU RECHNEN GIBT — und das ist der Normalfall: Der
 * Kunde hat die Kita-Edition nicht, für das Haus ist keine Besetzungsregel
 * eingestellt, oder in keiner Gruppe sind Kinder geführt. Dann bekommt der
 * Rechendienst genau das Regelmodell, das er vorher bekam.
 *
 * Die Edition wird HIER geprüft und nicht dem Aufrufer überlassen: Ein
 * abgeschalteter Kunde, dessen Regel noch in der Datenbank liegt, darf nicht
 * weiter danach geplant werden.
 */
export async function bedarfFuerDenDienstplan(
  customerId: string, locationId: string, von: string, bis: string,
): Promise<Map<string, Record<string, number>>> {
  const kunde = await prisma.customer.findUnique({ where: { id: customerId }, select: { kitaEdition: true } })
  if (!kunde?.kitaEdition) return new Map()
  const haus = await bedarfDesHauses(customerId, locationId, von, bis)
  return haus.regel ? bedarfFuerDenPlan(haus.tage) : new Map()
}

/**
 * Wer an welchem Tag in welcher Gruppe eingeteilt ist — aus dem Dienstplan.
 *
 * DIESELBE REGEL WIE BEIM ÖFFNEN DER GRUPPENLISTE (`dienstlageVon`, §301):
 * Die Gruppe am Eintrag geht vor; ohne sie gilt die Stammgruppe der Person.
 * Die Zeit kommt vom Eintrag, sonst von der Schicht. Es gibt keine zweite
 * Vorstellung davon, wer „in der Gruppe ist".
 *
 * Wer keiner Gruppe zuzuordnen ist (die Leitung, ein Springer ohne Gruppe),
 * steht in keiner. Ein Eintrag ohne jede Zeit zählt den ganzen Tag: Er sagt,
 * dass der Mensch da ist — eine Lücke daraus zu machen, wäre geraten.
 *
 * WER ABWESEND GEMELDET IST, ZÄHLT NICHT — auch wenn sein Dienst noch im Plan
 * steht. Genehmigter Urlaub und jede Abwesenheit (krank, Fortbildung …)
 * nehmen den Menschen an dem Tag aus der Gruppe; so rechnet auch der
 * Dienstplan selbst. Ohne das stünde bei einer Gruppe „reicht", in der am
 * Morgen jemand krank geworden ist — genau an dem Tag, an dem die Leitung
 * auf diese Seite sieht.
 *
 * `jeGruppe`: Schlüssel `<Tag>|<Gruppe>`.
 * `tageMitPlan`: die Tage, für die es ÜBERHAUPT einen Dienstplan gibt (auch
 * nur einen Eintrag ohne Gruppe). Der Unterschied zählt: „Für nächste Woche
 * ist noch nichts geplant" ist etwas anderes als „es ist zu knapp geplant" —
 * und eine Seite, die beides rot anmalt, wird beim dritten Mal nicht mehr
 * gelesen.
 */
export async function diensteDesHauses(
  locationId: string, von: string, bis: string,
): Promise<{ jeGruppe: Map<string, Gruppendienst[]>; tageMitPlan: Set<string> }> {
  const [eintraege, einheiten] = await Promise.all([
    prisma.scheduleEntry.findMany({
      where: { locationId, date: { gte: von, lte: bis }, status: { not: 'cancelled' } },
      select: { employeeId: true, shiftId: true, date: true, startTime: true, endTime: true, gruppe: true },
    }),
    prisma.planningUnit.findMany({
      where: { locationId, type: 'gruppe' }, select: { id: true, name: true, type: true },
    }),
  ])
  const jeGruppe = new Map<string, Gruppendienst[]>()
  const tageMitPlan = new Set(eintraege.map(e => e.date))
  if (eintraege.length === 0) return { jeGruppe, tageMitPlan }

  const personenIds = Array.from(new Set(eintraege.map(e => e.employeeId)))
  const zeitraum = { startDate: { lte: bis }, endDate: { gte: von } }
  const [personen, schichten, urlaube, abwesenheiten] = await Promise.all([
    prisma.employee.findMany({
      where: { id: { in: personenIds } },
      select: { id: true, gruppe: true },
    }),
    prisma.shift.findMany({
      where: { id: { in: Array.from(new Set(eintraege.map(e => e.shiftId))) } },
      select: { id: true, startTime: true, endTime: true },
    }),
    prisma.vacationRequest.findMany({
      where: { employeeId: { in: personenIds }, status: 'approved', ...zeitraum },
      select: { employeeId: true, startDate: true, endDate: true },
    }),
    prisma.absence.findMany({
      where: { employeeId: { in: personenIds }, ...zeitraum },
      select: { employeeId: true, startDate: true, endDate: true },
    }),
  ])
  const stamm = new Map(personen.map(p => [p.id, p.gruppe]))
  const schicht = new Map(schichten.map(s => [s.id, s]))
  const weg = [...urlaube, ...abwesenheiten]
  const abwesend = (employeeId: string, tag: string) =>
    weg.some(a => a.employeeId === employeeId && a.startDate <= tag && tag <= a.endDate)

  for (const e of eintraege) {
    if (abwesend(e.employeeId, e.date)) continue
    const gruppe = gruppeAufloesen(e.gruppe, einheiten) ?? gruppeAufloesen(stamm.get(e.employeeId), einheiten)
    if (!gruppe) continue
    const s = schicht.get(e.shiftId)
    const beginn = e.startTime ?? s?.startTime
    const ende = e.endTime ?? s?.endTime
    const dienst: Gruppendienst = beginn && ende
      ? { employeeId: e.employeeId, von: beginn, bis: ende }
      : { employeeId: e.employeeId, von: '00:00', bis: '24:00' }
    const schluessel = `${e.date}|${gruppe.id}`
    const liste = jeGruppe.get(schluessel)
    if (liste) liste.push(dienst); else jeGruppe.set(schluessel, [dienst])
  }
  return { jeGruppe, tageMitPlan }
}
