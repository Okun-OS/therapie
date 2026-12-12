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

import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getPublicHolidayName } from '@/lib/holidays'
import { tageZwischen } from './auswertung'
import {
  besetzungsregelAus, tagesbedarf, bedarfFuerDenPlan, tagesnachweis, abgleichen, festschreibenBis, monatsende,
  besetzungsprofil,
  type Besetzungsregel, type Tagesbedarf, type Gruppendienst, type Tagesnachweis, type Luecke, type Profilabschnitt,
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
 * Die Tage im Zeitraum, an denen das Haus nicht offen ist — mit dem Grund:
 * ein gesetzlicher Feiertag (im Land des Standorts) oder eine Schließzeit des
 * Hauses (`ClosurePeriod` — Betriebsferien, Brückentage).
 *
 * §326 Eine eigene Funktion, seit es zwei Stellen gibt, die das wissen
 * müssen: der Personalbedarf (an so einem Tag wird niemand erwartet) und das
 * Gruppenbuch (an so einem Tag fehlt niemand). Vorher stand die Rechnung in
 * `bedarfDesHauses` — eine zweite Fassung daneben hätte früher oder später
 * einen Brückentag gekannt, den die erste nicht kennt.
 *
 * Für ein Haus, das es bei diesem Träger nicht gibt, ist die Antwort leer.
 */
export async function tageOhneBetrieb(
  customerId: string, locationId: string, von: string, bis: string,
): Promise<Record<string, string>> {
  const [ort, schliesszeiten] = await Promise.all([
    prisma.location.findFirst({ where: { id: locationId, customerId }, select: { state: true } }),
    prisma.closurePeriod.findMany({
      where: { locationId, startDate: { lte: bis }, endDate: { gte: von } },
      select: { name: true, startDate: true, endDate: true },
    }),
  ])
  const ohneBetrieb: Record<string, string> = {}
  if (!ort) return ohneBetrieb
  for (const tag of tageZwischen(von, bis)) {
    const feiertag = getPublicHolidayName(tag, ort.state)
    const zu = schliesszeiten.find(z => z.startDate <= tag && tag <= z.endDate)
    if (feiertag) ohneBetrieb[tag] = feiertag
    else if (zu) ohneBetrieb[tag] = `Schließzeit: ${zu.name}`
  }
  return ohneBetrieb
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
  const [ort, gruppen, einstellung, ohneBetrieb] = await Promise.all([
    prisma.location.findFirst({ where: { id: locationId, customerId }, select: { id: true } }),
    prisma.planningUnit.findMany({
      where: { locationId, type: 'gruppe' },
      select: { id: true, name: true, unterwegsVon: true, unterwegsBis: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    }),
    prisma.kitaStandort.findUnique({ where: { locationId }, select: { besetzung: true } }),
    tageOhneBetrieb(customerId, locationId, von, bis),
  ])
  const regel = besetzungsregelAus(einstellung?.besetzung)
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

// ── §324 Der Nachweis im Rückblick ─────────────────────────────────────────

export interface Nachweistag extends Tagesnachweis {
  /** So viele verschiedene Kräfte waren an dem Tag für die Gruppe eingestempelt. */
  kraefte: number
  /** Um so viele war die Gruppe zur stärksten Zeit zu knapp besetzt (über den Tag gerechnet). */
  fehlt: number
  /** Wann genau weniger Kräfte da waren, als gebraucht wurden. */
  luecken: Luecke[]
  /** Zeitbuchungen ohne Ausstempeln — sie zählen bis zum geplanten Dienstende, sonst gar nicht. */
  ohneAusstempeln: number
  /**
   * Gab es an DIESEM Tag im Haus überhaupt eine Zeitbuchung — von wem auch
   * immer? Wenn nicht, sagt „niemand eingestempelt" nichts über die Gruppe:
   * Kinder waren da, also war jemand da; es hat nur niemand gestempelt (die
   * Zeiterfassung wird nicht benutzt, war gestört, kam erst später).
   */
  gestempelt: boolean
  /** §325 Steht dieser Tag FEST — gelesen, nicht gerechnet? */
  fest: boolean
}

export interface Besetzungsnachweis {
  regel: Besetzungsregel | null
  gruppen: Bedarfsgruppe[]
  /**
   * §325 Gruppen, die es nicht mehr gibt, von denen aber festgeschriebene
   * Tage im Zeitraum liegen — mit dem Namen, den sie beim Festschreiben
   * hatten. Ihre Tage stehen in `tage`: Die Zahlen sind vollständig, nur die
   * Gruppe ist inzwischen aufgelöst.
   */
  ehemalige: { id: string; name: string }[]
  /** Je Gruppe und Tag, an dem ein Kind da war. Leer ohne Regel. */
  tage: Nachweistag[]
  /** Gab es an wenigstens einem dieser Tage im Haus eine Zeitbuchung? Ohne sie lässt sich nichts belegen. */
  mitStempeln: boolean
  /**
   * Zeitbuchungen, die sich keiner Gruppe zuordnen ließen: Die Person stand an
   * dem Tag in keinem Dienst mit Gruppe und hat keine Stammgruppe. Sie zählen
   * nirgends — und erklären der Leitung, warum eine Gruppe „niemand da" zeigt,
   * in der jemand war.
   */
  ohneZuordnung: number
  /**
   * Gruppen-Tage mit bestätigten Kindern in einer Gruppe, die es schon beim
   * Rechnen nicht mehr gab. Sie stehen NICHT in `tage`: Einer gelöschten
   * Gruppe lässt sich keine Fachkraft mehr zuordnen, jeder dieser Tage stünde
   * als „niemand da" im Nachweis. Verschwiegen werden sie aber auch nicht.
   */
  ohneGruppe: number
  /**
   * Gruppen-Tage, von denen nach der Aufbewahrungsfrist nur die Zahl der
   * Kinder geblieben ist (`KitaTagesbelegung`, §315) und für die NICHTS
   * festgeschrieben ist. Für sie gibt es nichts mehr zu rechnen — und „an
   * keinem Tag war ein Kind da" wäre für so einen Monat gelogen.
   */
  nurZahlen: number
  /** §325 Bis zu diesem Tag sind die Zahlen des Hauses festgeschrieben. */
  festBis: string | null
  /** §325 Festgeschriebene Gruppen-Tage im Zeitraum, die mit einer ANDEREN Regel gerechnet wurden als der von heute. */
  mitAndererRegel: number
}

/** Ein Tag einer Gruppe, wie er GERECHNET wird — noch nicht festgeschrieben. Mit dem Profil, das dann bleibt. */
type GerechneterTag = Omit<Nachweistag, 'fest'> & { profil: Profilabschnitt[] }

interface Gerechnet {
  /** Je Gruppe und Tag — auch für Gruppen, die es in diesem Haus nicht (mehr) gibt. */
  tage: GerechneterTag[]
  /** Je Tag: Zeitbuchungen, die sich keiner Gruppe zuordnen ließen. */
  ohneZuordnung: Map<string, number>
  /** Die Tage, an denen im Haus überhaupt jemand gestempelt hat. */
  tageMitStempel: Set<string>
}

type Gruppe = Bedarfsgruppe & { type: string }

const tagPlus = (tag: string, n: number) =>
  new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

/**
 * Was jede Gruppe an jedem Tag des Zeitraums GEBRAUCHT hat — und wer da war.
 * Gerechnet aus dem, was heute in der Datenbank steht.
 *
 * BEIDES IST, WAS WAR
 *   Kinder      die BESTÄTIGTEN Aufenthalte (§306), mit Kommen und Gehen —
 *               nicht die vereinbarten Zeiten. Was die Gruppe nicht
 *               bestätigt hat, zählt nicht.
 *   Fachkräfte  wer EINGESTEMPELT war, mit seinen Stempelzeiten — nicht, wer
 *               im Dienstplan stand. In welcher Gruppe jemand war, sagt der
 *               Dienstplan des Tages (die Gruppe am Eintrag, sonst die
 *               Stammgruppe): dieselbe Regel wie beim Öffnen der Gruppenliste
 *               (§301) — und die öffnet sich ohnehin nur eingestempelt.
 *
 * Der Dienstplan allein wäre der falsche Zeuge: Er sagt, wer kommen sollte.
 * Für die Planung im Voraus ist das richtig (`diensteDesHauses`); ein
 * Nachweis darüber, was war, braucht die Stempeluhr.
 *
 * WAS DIE RECHNUNG NICHT WEISS
 *   – Pausen. Wer eingestempelt ist, zählt als im Raum.
 *   – Wer gestempelt hat, ohne im Plan zu stehen und ohne Stammgruppe, steht
 *     in keiner Gruppe.
 *   – Einen Wechsel der Gruppe im Lauf des Tages. Wer morgens in der einen
 *     und nachmittags in der anderen war, zählt den ganzen Tag in der Gruppe
 *     seines ERSTEN Dienstes — so entscheidet auch `dienstlageVon` (§301),
 *     und zwei Vorstellungen davon, in welcher Gruppe jemand an einem Tag
 *     ist, wären schlimmer als eine grobe.
 *   – Eine Zeitbuchung ohne Ausstempeln zählt bis zum geplanten Dienstende;
 *     ohne Plan gar nicht. Beides wird gezählt und ausgewiesen.
 *
 * WER GESPERRT IST, ZÄHLT NICHT (§325)
 * Sind die Daten eines ausgeschiedenen Beschäftigten gelöscht, bleiben seine
 * Zeitbuchungen bis zum Ende ihrer Frist GESPERRT liegen (§128) — sie dürfen
 * nur noch für den Zweck verwendet werden, für den das Gesetz sie verlangt
 * (Art. 18 DSGVO). Zuerst hat diese Rechnung sie einfach mitgelesen. Jetzt
 * sind sie für sie nicht da; was mit ihnen gerechnet wurde, steht vorher fest
 * (`besetzungVorDemSperrenFestschreiben`).
 */
async function besetzungRechnen(
  customerId: string, locationId: string, von: string, bis: string,
  regel: Besetzungsregel, gruppen: Gruppe[],
): Promise<Gerechnet> {
  const zeitraum = { gte: von, lte: bis }
  const [aufenthalte, buchungen, eintraege] = await Promise.all([
    prisma.kindAufenthalt.findMany({
      where: { customerId, locationId, datum: zeitraum, bestaetigtAm: { not: null } },
      select: { kindId: true, unitId: true, datum: true, kommen: true, gehen: true },
    }),
    prisma.timeLog.findMany({
      where: { locationId, date: zeitraum },
      select: { employeeId: true, date: true, clockIn: true, clockOut: true },
    }),
    prisma.scheduleEntry.findMany({
      where: { locationId, date: zeitraum, status: { not: 'cancelled' } },
      select: { employeeId: true, shiftId: true, date: true, endTime: true, gruppe: true },
      orderBy: { createdAt: 'asc' },
    }),
  ])
  const kindIds = Array.from(new Set(aufenthalte.map(a => a.kindId)))
  const personenIds = Array.from(new Set(buchungen.map(s => s.employeeId)))
  const [kinder, personen, schichten] = await Promise.all([
    kindIds.length ? prisma.kind.findMany({ where: { id: { in: kindIds } }, select: { id: true, geburtsdatum: true } }) : [],
    personenIds.length ? prisma.employee.findMany({
      where: { id: { in: personenIds } }, select: { id: true, gruppe: true, datenGesperrtAm: true },
    }) : [],
    eintraege.length ? prisma.shift.findMany({
      where: { id: { in: Array.from(new Set(eintraege.map(e => e.shiftId))) } }, select: { id: true, endTime: true },
    }) : [],
  ])
  // Nur wer noch als Beschäftigter geführt wird und nicht gesperrt ist — siehe oben.
  const stamm = new Map(personen.filter(p => !p.datenGesperrtAm).map(p => [p.id, p.gruppe]))
  const stempel = buchungen.filter(s => stamm.has(s.employeeId))
  const schichtende = new Map(schichten.map(s => [s.id, s.endTime]))
  // Der ERSTE Dienst des Tages zählt — wie in `dienstlageVon`. Zuerst stand hier
  // `new Map(eintraege.map(…))`: Bei zwei Diensten am selben Tag gewann damit der
  // LETZTE, in keiner festgelegten Reihenfolge. Dann hätte jemand die Liste der
  // einen Gruppe geöffnet und wäre im Rückblick in der anderen gezählt worden.
  const eintrag = new Map<string, (typeof eintraege)[number]>()
  for (const e of eintraege) {
    const schluessel = `${e.date}|${e.employeeId}`
    if (!eintrag.has(schluessel)) eintrag.set(schluessel, e)
  }

  // Wer war wann in welcher Gruppe eingestempelt?
  const jeGruppe = new Map<string, Gruppendienst[]>()
  const offen = new Map<string, number>()
  const tageMitStempel = new Set(stempel.map(s => s.date))
  const ohneZuordnung = new Map<string, number>()
  for (const s of stempel) {
    const plan = eintrag.get(`${s.date}|${s.employeeId}`)
    const gruppe = gruppeAufloesen(plan?.gruppe, gruppen) ?? gruppeAufloesen(stamm.get(s.employeeId), gruppen)
    if (!gruppe) { ohneZuordnung.set(s.date, (ohneZuordnung.get(s.date) ?? 0) + 1); continue }
    const schluessel = `${s.date}|${gruppe.id}`
    let ende = s.clockOut
    if (!ende) {
      offen.set(schluessel, (offen.get(schluessel) ?? 0) + 1)
      ende = plan ? (plan.endTime ?? schichtende.get(plan.shiftId) ?? null) : null
      // Ohne Plan — oder mit einem Dienstende vor dem Einstempeln — gibt es nichts, woran sich die Zeit bemessen ließe.
      if (!ende || ende <= s.clockIn) continue
    }
    const liste = jeGruppe.get(schluessel)
    const dienst = { employeeId: s.employeeId, von: s.clockIn, bis: ende }
    if (liste) liste.push(dienst); else jeGruppe.set(schluessel, [dienst])
  }

  const tage = tagesnachweis({ kinder, aufenthalte, regel }).map(t => {
    const schluessel = `${t.datum}|${t.unitId}`
    const dienste = jeGruppe.get(schluessel) ?? []
    const a = abgleichen(t, dienste)
    return {
      ...t, kraefte: a.eingeteilt, fehlt: a.fehlt, luecken: a.luecken,
      ohneAusstempeln: offen.get(schluessel) ?? 0, gestempelt: tageMitStempel.has(t.datum),
      profil: besetzungsprofil(t.fenster, dienste),
    }
  })
  return { tage, ohneZuordnung, tageMitStempel }
}

// ── §325 Die Zahlen bleiben ────────────────────────────────────────────────

/**
 * Eine Gruppe an einem festgeschriebenen Tag: ihre Kennung, ihr Name von
 * damals und Zahlen. `name: null`: Die Gruppe gab es schon beim Festschreiben
 * nicht mehr — dann sind nur die Kinder gezählt.
 *
 * ZWEI SCHICHTEN
 *   das Urteil   `spitze`, `bedarf`, `fehlt`, `luecken` — gerechnet mit der
 *                Regel, die an der Zeile steht.
 *   der Stoff    `verlauf` und `alter` — wie viele Kinder welchen Alters wann
 *                da waren und wie viele Kräfte (`besetzungsprofil`). Daraus
 *                lässt sich das Urteil mit jeder Regel neu rechnen
 *                (`profilBewerten`), auch wenn es die Aufenthalte und
 *                Zeitbuchungen dahinter längst nicht mehr gibt.
 */
interface FesteGruppe {
  unitId: string
  name: string | null
  anwesend: number; spitze: number; bedarf: number
  von: string | null; bis: string | null
  kraefte: number; fehlt: number; luecken: Luecke[]
  ohneGehzeit: number; ohneGeburtsdatum: number; ohneAusstempeln: number
  verlauf: Profilabschnitt[]
  alter: (number | null)[]
}

const alsFesteGruppen = (wert: unknown): FesteGruppe[] => (Array.isArray(wert) ? wert as FesteGruppe[] : [])

/** Haus, Gruppen und Regel — was jede der Funktionen unten zuerst braucht. */
async function hausLaden(customerId: string, locationId: string) {
  const [ort, gruppen, einstellung] = await Promise.all([
    prisma.location.findFirst({ where: { id: locationId, customerId }, select: { id: true } }),
    prisma.planningUnit.findMany({
      where: { locationId, type: 'gruppe' },
      select: { id: true, name: true, type: true, unterwegsVon: true, unterwegsBis: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    }),
    prisma.kitaStandort.findUnique({ where: { locationId }, select: { besetzung: true, besetzungFestBis: true } }),
  ])
  return {
    ort, gruppen,
    regel: ort ? besetzungsregelAus(einstellung?.besetzung) : null,
    festBis: einstellung?.besetzungFestBis ?? null,
  }
}

/**
 * Die Tage eines Zeitraums rechnen und FESTSCHREIBEN — je Haus und Tag eine
 * Zeile, nur für Tage, an denen ein Kind bestätigt war.
 *
 * Geschrieben wird mit `skipDuplicates`: Was schon feststeht, bleibt, wie es
 * ist — auch wenn zwei Läufe zur selben Zeit kommen oder ein Tag früher
 * festgeschrieben wurde als sein Monat.
 *
 * IN DER ZEILE STEHT KEIN MENSCH: je Gruppe ihre Kennung, ihr Name und Zahlen.
 */
async function tageFestschreiben(
  customerId: string, locationId: string, von: string, bis: string,
  regel: Besetzungsregel, gruppen: Gruppe[], nurTage?: Set<string>,
): Promise<number> {
  const g = await besetzungRechnen(customerId, locationId, von, bis, regel, gruppen)
  const name = new Map(gruppen.map(x => [x.id, x.name]))
  const jeTag = new Map<string, FesteGruppe[]>()
  for (const t of g.tage) {
    if (nurTage && !nurTage.has(t.datum)) continue
    const eintrag: FesteGruppe = {
      unitId: t.unitId, name: name.get(t.unitId) ?? null,
      anwesend: t.anwesend, spitze: t.spitze, bedarf: t.bedarf, von: t.von, bis: t.bis,
      kraefte: t.kraefte, fehlt: t.fehlt, luecken: t.luecken,
      ohneGehzeit: t.ohneGehzeit, ohneGeburtsdatum: t.ohneGeburtsdatum, ohneAusstempeln: t.ohneAusstempeln,
      verlauf: t.profil, alter: t.alter,
    }
    const liste = jeTag.get(t.datum)
    if (liste) liste.push(eintrag); else jeTag.set(t.datum, [eintrag])
  }
  const zeilen = Array.from(jeTag).map(([datum, eintraege]) => ({
    customerId, locationId, datum,
    gruppen: eintraege as unknown as Prisma.InputJsonValue,
    ohneZuordnung: g.ohneZuordnung.get(datum) ?? 0,
    gestempelt: g.tageMitStempel.has(datum),
    regel: regel as unknown as Prisma.InputJsonValue,
  }))
  if (zeilen.length === 0) return 0
  return (await prisma.kitaBesetzungstag.createMany({ data: zeilen, skipDuplicates: true })).count
}

/**
 * §325 Die Zahlen eines Hauses bis zur Grenze festschreiben: bis zum Ende
 * des vorvergangenen Monats (`festschreibenBis`).
 *
 * WANN DAS LÄUFT
 *   – wenn jemand den Rückblick ansieht (vor dem Lesen),
 *   – im täglichen Lauf der Kita-Edition, VOR dem Ausdünnen alter Aufenthalte,
 *   – bevor die Zeitbuchungen eines ausgeschiedenen Beschäftigten gesperrt
 *     werden (`besetzungVorDemSperrenFestschreiben`).
 * Ist das Haus schon auf dem Stand, kostet es eine Abfrage.
 *
 * OHNE REGEL WIRD NICHTS FESTGESCHRIEBEN. Es gäbe nichts zu rechnen — und der
 * Stand rückt dann auch nicht vor: Stellt der Träger die Regel später ein,
 * werden die Monate davor mit ihr gerechnet.
 *
 * Beim ersten Mal beginnt es beim frühesten bestätigten Aufenthalt des
 * Hauses, Monat für Monat.
 */
export async function besetzungFestschreiben(
  customerId: string, locationId: string, heute: string,
): Promise<{ festBis: string | null; neu: number }> {
  const haus = await hausLaden(customerId, locationId)
  if (!haus.ort || !haus.regel) return { festBis: haus.festBis, neu: 0 }
  const grenze = festschreibenBis(heute)
  if (haus.festBis && haus.festBis >= grenze) return { festBis: haus.festBis, neu: 0 }

  const von = haus.festBis
    ? tagPlus(haus.festBis, 1)
    : (await prisma.kindAufenthalt.findFirst({
      where: { customerId, locationId, bestaetigtAm: { not: null } }, orderBy: { datum: 'asc' }, select: { datum: true },
    }))?.datum
  let neu = 0
  for (let anfang = von; anfang && anfang <= grenze;) {
    // Monate ohne ein bestätigtes Kind werden übersprungen — beim ersten Lauf eines Hauses mit Jahren an
    // Bestand wären es sonst Dutzende Runden, die nichts finden.
    const naechster = (await prisma.kindAufenthalt.findFirst({
      where: { customerId, locationId, bestaetigtAm: { not: null }, datum: { gte: anfang, lte: grenze } },
      orderBy: { datum: 'asc' }, select: { datum: true },
    }))?.datum
    if (!naechster) break
    const ende = monatsende(naechster.slice(0, 7))
    neu += await tageFestschreiben(customerId, locationId, naechster, ende < grenze ? ende : grenze, haus.regel, haus.gruppen)
    anfang = tagPlus(ende, 1)
  }
  // Der Stand rückt nur VOR — ein zweiter Lauf zur selben Zeit setzt ihn nicht zurück.
  await prisma.kitaStandort.updateMany({
    where: { locationId, OR: [{ besetzungFestBis: null }, { besetzungFestBis: { lt: grenze } }] },
    data: { besetzungFestBis: grenze },
  })
  return { festBis: grenze, neu }
}

/** §325 Alle Häuser eines Trägers, die eine Besetzungsregel haben — für den täglichen Lauf. */
export async function besetzungAllerHaeuserFestschreiben(customerId: string, heute: string): Promise<number> {
  const haeuser = await prisma.kitaStandort.findMany({ where: { customerId }, select: { locationId: true, besetzung: true } })
  let neu = 0
  for (const h of haeuser) {
    if (!besetzungsregelAus(h.besetzung)) continue
    neu += (await besetzungFestschreiben(customerId, h.locationId, heute)).neu
  }
  return neu
}

/**
 * §325 Bevor die Zeitbuchungen eines Beschäftigten gesperrt werden: die Tage
 * festschreiben, an denen er gestempelt hat.
 *
 * Die Löschung nach Art. 17 (§128) sperrt die Zeitbuchungen und nimmt dem
 * Dienstplan den Namen — von da an fehlte dieser Mensch in jedem Tag, den
 * der Rückblick noch RECHNET, und eine Gruppe, die besetzt war, stünde als
 * „niemand da" im Nachweis. Deshalb werden seine Tage vorher festgeschrieben,
 * auch wenn ihr Monat noch nicht an der Reihe ist. Der laufende Tag nicht:
 * Er ist nicht fertig.
 *
 * Nur für Häuser mit einer Besetzungsregel; ohne sie gibt es keinen Rückblick.
 */
export async function besetzungVorDemSperrenFestschreiben(employeeId: string, heute: string): Promise<number> {
  const person = await prisma.employee.findUnique({ where: { id: employeeId }, select: { customerId: true } })
  if (!person?.customerId) return 0
  const buchungen = await prisma.timeLog.findMany({
    where: { employeeId, date: { lt: heute } }, select: { locationId: true, date: true },
  })
  const jeHaus = new Map<string, Set<string>>()
  for (const b of buchungen) {
    const tage = jeHaus.get(b.locationId)
    if (tage) tage.add(b.date); else jeHaus.set(b.locationId, new Set([b.date]))
  }

  let neu = 0
  for (const [locationId, tage] of Array.from(jeHaus)) {
    // Erst den Stand des Hauses nachziehen — dann bleiben nur Tage aus dem laufenden und dem vergangenen Monat.
    const stand = await besetzungFestschreiben(person.customerId, locationId, heute)
    neu += stand.neu
    const haus = await hausLaden(person.customerId, locationId)
    if (!haus.ort || !haus.regel) continue
    const offen = Array.from(tage).filter(t => !stand.festBis || t > stand.festBis).sort()
    const jeMonat = new Map<string, string[]>()
    for (const t of offen) {
      const liste = jeMonat.get(t.slice(0, 7))
      if (liste) liste.push(t); else jeMonat.set(t.slice(0, 7), [t])
    }
    for (const liste of Array.from(jeMonat.values())) {
      neu += await tageFestschreiben(
        person.customerId, locationId, liste[0], liste[liste.length - 1], haus.regel, haus.gruppen, new Set(liste))
    }
  }
  return neu
}

/**
 * §324/§325 Der Rückblick auf die Besetzung eines Hauses in einem Zeitraum.
 *
 * ZWEI QUELLEN, EINE ANTWORT
 *   bis zur Grenze    FESTGESCHRIEBEN — gelesen aus `KitaBesetzungstag`. Die
 *                     Zahlen ändern sich nicht mehr, gleich was seither
 *                     berichtigt, gesperrt oder gelöscht wurde.
 *   danach            GERECHNET — aus dem, was heute in der Datenbank steht
 *                     (`besetzungRechnen`), mit der Regel von heute.
 * Ein Tag nach der Grenze, der schon eine eigene Zeile hat (er wurde vor dem
 * Sperren eines Beschäftigten festgeschrieben), wird gelesen, nicht gerechnet.
 *
 * Vor dem Lesen wird der Stand des Hauses nachgezogen: Wer den Rückblick
 * ansieht, sieht ihn immer nach derselben Regel — der laufende und der
 * vergangene Monat gerechnet, alles davor fest.
 *
 * OHNE REGEL wird nichts gerechnet und nichts festgeschrieben — aber was
 * feststeht, steht fest und wird gezeigt. Zuerst kam ohne Regel gar nichts
 * zurück: Ein Träger, der die Regel herausnimmt, hätte damit seine
 * festgeschriebenen Nachweise aus der Ansicht gelöscht, obwohl sie in der
 * Datenbank liegen. Ein Nachweis verschwindet nicht, weil eine Einstellung
 * leer ist.
 *
 * Kein Kind und kein Mensch in der Antwort — nur Zahlen je Gruppe und Uhrzeit.
 */
export async function besetzungsnachweis(
  customerId: string, locationId: string, von: string, bis: string, heute: string,
): Promise<Besetzungsnachweis> {
  const haus = await hausLaden(customerId, locationId)
  const leer: Besetzungsnachweis = {
    regel: haus.regel, gruppen: haus.gruppen, ehemalige: [], tage: [], mitStempeln: false,
    ohneZuordnung: 0, ohneGruppe: 0, nurZahlen: 0, festBis: haus.festBis, mitAndererRegel: 0,
  }
  if (!haus.ort || bis < von) return leer
  const { regel, gruppen } = haus

  const festBis = regel ? (await besetzungFestschreiben(customerId, locationId, heute)).festBis : haus.festBis
  const zeitraum = { gte: von, lte: bis }
  const [zeilen, belegung] = await Promise.all([
    prisma.kitaBesetzungstag.findMany({ where: { locationId, datum: zeitraum }, orderBy: { datum: 'asc' } }),
    prisma.kitaTagesbelegung.findMany({ where: { customerId, locationId, datum: zeitraum }, select: { datum: true } }),
  ])
  const festeTage = new Set(zeilen.map(z => z.datum))
  const rechnenAb = festBis && festBis >= von ? tagPlus(festBis, 1) : von
  const g: Gerechnet = regel && rechnenAb <= bis
    ? await besetzungRechnen(customerId, locationId, rechnenAb, bis, regel, gruppen)
    : { tage: [], ohneZuordnung: new Map(), tageMitStempel: new Set() }

  const heutigeRegel = JSON.stringify(regel)
  const gibtEs = new Set(gruppen.map(x => x.id))
  const ehemalige = new Map<string, string>()
  const tage: Nachweistag[] = []
  let ohneGruppe = 0, ohneZuordnung = 0, mitAndererRegel = 0

  for (const z of zeilen) {
    ohneZuordnung += z.ohneZuordnung
    // Ohne Regel von heute gibt es keine „andere" — dann steht nur da, dass keine eingestellt ist.
    const andereRegel = !!regel && JSON.stringify(besetzungsregelAus(z.regel)) !== heutigeRegel
    for (const e of alsFesteGruppen(z.gruppen)) {
      // Die Gruppe gab es schon beim Festschreiben nicht mehr: gezählt, aber ohne Zeile.
      if (e.name === null) { ohneGruppe++; continue }
      if (!gibtEs.has(e.unitId)) ehemalige.set(e.unitId, e.name)
      if (andereRegel) mitAndererRegel++
      tage.push({
        datum: z.datum, unitId: e.unitId, anwesend: e.anwesend, spitze: e.spitze, bedarf: e.bedarf,
        von: e.von, bis: e.bis, verlauf: [], fenster: [], alter: e.alter ?? [],
        kraefte: e.kraefte, fehlt: e.fehlt, luecken: e.luecken,
        ohneGehzeit: e.ohneGehzeit, ohneGeburtsdatum: e.ohneGeburtsdatum, ohneAusstempeln: e.ohneAusstempeln,
        gestempelt: z.gestempelt, fest: true,
      })
    }
  }
  for (const t of g.tage) {
    if (festeTage.has(t.datum)) continue
    if (!gibtEs.has(t.unitId)) { ohneGruppe++; continue }
    tage.push({ ...t, fest: false })
  }
  Array.from(g.ohneZuordnung).forEach(([datum, zahl]) => { if (!festeTage.has(datum)) ohneZuordnung += zahl })
  tage.sort((a, b) => a.datum.localeCompare(b.datum) || a.unitId.localeCompare(b.unitId))

  return {
    regel, gruppen,
    ehemalige: Array.from(ehemalige).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
    tage,
    mitStempeln: tage.some(t => t.gestempelt),
    ohneZuordnung, ohneGruppe,
    nurZahlen: belegung.filter(b => !festeTage.has(b.datum)).length,
    festBis, mitAndererRegel,
  }
}
