import type { Prisma } from '@prisma/client'
import { prisma } from '../prisma'
import { gruppeAm } from './tagesliste'
import { nachnameImText } from './gruppenbuch'
import { giltFuerGruppe } from './termine'
import { nachnamenImHaus } from './terminedaten'
import {
  abstimmungPruefen, antwortAus, antwortPruefen, auszaehlen, fragenGleich, stichtagVon,
  type Abstimmungseingabe, type Antwort, type Auszaehlung, type Frage,
} from './abstimmung'
import type { ElternSitzung } from './elternzugang'

/**
 * §348 Die Abstimmungen an der Datenbank — eine Stelle für die Leitung und
 * die Eltern.
 *
 * WEN EINE ABSTIMMUNG BETRIFFT
 * Die Kinder, die am STICHTAG im Haus betreut werden und — wenn sie nur
 * einzelnen Gruppen gilt — in einer dieser Gruppen sind. Der Stichtag ist
 * heute, solange die Abstimmung läuft, und danach ihr letzter Tag
 * (`stichtagVon`): Während sie läuft, sollen die Eltern des Kindes antworten
 * können, das gestern in die Gruppe kam; ist sie vorbei, soll sich das
 * Ergebnis nicht mehr ändern, weil im Sommer jemand die Gruppe wechselt.
 *
 * Dieselbe Rechnung für alle: für die Zahl in der Liste der Leitung, für die
 * Zeilen ihrer Auswertung, für das, was Eltern sehen, und für die Frage, ob
 * eine Antwort angenommen wird.
 */

type DB = Prisma.TransactionClient

/**
 * Die Sperre der Abstimmungen eines Trägers — bis zum Ende der Transaktion.
 *
 * Drei Abläufe dürfen sich nicht kreuzen, und jeder nimmt sie:
 *   – Eine Antwort entsteht, während die Leitung die FRAGEN ändert: Die
 *     Antwort wäre an den alten geprüft und läge unter den neuen.
 *   – Eine Antwort entsteht, während die Abstimmung GELÖSCHT wird (von der
 *     Leitung oder vom täglichen Lauf): Sie bliebe ohne Abstimmung liegen.
 *   – Eine Antwort entsteht, während das KIND entfernt wird: Sie bliebe ohne
 *     Kind liegen — in keiner Auskunft, von keinem Lauf mehr gefunden.
 * Wer sie nimmt, liest Abstimmung und Kind DANACH.
 */
export const abstimmungenSperren = (db: DB, customerId: string) =>
  db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-abstimmungen:' + customerId}))`

/** Die gespeicherten Fragen. Sie kamen durch `fragenPruefen` hinein; etwas anderes als eine Liste zählt als keine. */
export const fragenAus = (json: unknown): Frage[] => (Array.isArray(json) ? json as unknown as Frage[] : [])

interface KindKurz {
  id: string
  vorname: string
  nachname: string
  locationId: string
  betreuungVon: string
  betreuungBis: string | null
}
interface Zugehoerigkeit { kindId: string; unitId: string; von: string; bis: string | null }
interface Reichweite { locationId: string; unitIds: string[]; bisTag: string }

/** Betrifft die Abstimmung dieses Kind? Die EINE Stelle, die das entscheidet. */
export function betrifft(a: Reichweite, kind: KindKurz, zugehoerig: Zugehoerigkeit[], heute: string): boolean {
  const tag = stichtagVon(a.bisTag, heute)
  if (kind.locationId !== a.locationId) return false
  if (kind.betreuungVon > tag || (kind.betreuungBis !== null && kind.betreuungBis < tag)) return false
  /*
   * „Keine Gruppen" heißt das ganze Haus — aber nur, wenn wirklich keine
   * dasteht. Wird die einzige Gruppe einer Abstimmung aufgelöst, bleibt ihre
   * Kennung stehen, und die Abstimmung betrifft niemanden mehr, statt
   * plötzlich alle (wie bei den Terminen, §346).
   */
  if (a.unitIds.length === 0) return true
  return giltFuerGruppe(a.unitIds, gruppeAm(zugehoerig.filter(g => g.kindId === kind.id), tag))
}

const KIND_FELDER = {
  id: true, vorname: true, nachname: true, locationId: true, betreuungVon: true, betreuungBis: true,
} as const

async function kinderUndGruppen(db: DB | typeof prisma, wo: Prisma.KindWhereInput) {
  const kinder = await db.kind.findMany({
    where: wo, select: KIND_FELDER, orderBy: [{ nachname: 'asc' }, { vorname: 'asc' }],
  })
  const zugehoerig = kinder.length
    ? await db.kindGruppe.findMany({
      where: { kindId: { in: kinder.map(k => k.id) } }, select: { kindId: true, unitId: true, von: true, bis: true },
    })
    : []
  return { kinder, zugehoerig }
}

export interface Abstimmungszeile {
  id: string
  locationId: string
  titel: string
  beschreibung: string | null
  bisTag: string
  /** Eltern können noch antworten. */
  offen: boolean
  ganzesHaus: boolean
  unitIds: string[]
  gruppen: { id: string; name: string }[]
  fragen: Frage[]
  /** Wie viele Kinder sie betrifft — am Stichtag. */
  betroffen: number
  /** Für wie viele davon eine Antwort da ist. */
  beantwortet: number
  /** Wie viele Antworten überhaupt gespeichert sind. Ab der ersten stehen Fragen und Gruppen fest. */
  antworten: number
}

/**
 * Die Abstimmungen dieser Häuser, mit den Zahlen dazu — ohne ein einziges
 * Kind. Die laufenden zuerst (was zuerst endet, steht oben), dann die
 * beendeten, die jüngste zuerst.
 */
export async function abstimmungenLesen(f: {
  customerId: string; locationIds: string[]; heute: string
}): Promise<Abstimmungszeile[]> {
  if (f.locationIds.length === 0) return []
  const abstimmungen = await prisma.kitaAbstimmung.findMany({
    where: { customerId: f.customerId, locationId: { in: f.locationIds } },
  })
  if (abstimmungen.length === 0) return []
  const unitIds = Array.from(new Set(abstimmungen.flatMap(a => a.unitIds)))
  const [einheiten, { kinder, zugehoerig }, antworten] = await Promise.all([
    unitIds.length
      ? prisma.planningUnit.findMany({ where: { id: { in: unitIds } }, select: { id: true, name: true } })
      : Promise.resolve([]),
    kinderUndGruppen(prisma, {
      customerId: f.customerId, locationId: { in: Array.from(new Set(abstimmungen.map(a => a.locationId))) },
    }),
    prisma.kindAbstimmungsantwort.findMany({
      where: { customerId: f.customerId, abstimmungId: { in: abstimmungen.map(a => a.id) } },
      select: { abstimmungId: true, kindId: true },
    }),
  ])

  const zeilen = abstimmungen.map(a => {
    const betroffen = new Set(kinder.filter(k => betrifft(a, k, zugehoerig, f.heute)).map(k => k.id))
    const eigene = antworten.filter(x => x.abstimmungId === a.id)
    return {
      id: a.id, locationId: a.locationId, titel: a.titel, beschreibung: a.beschreibung, bisTag: a.bisTag,
      offen: a.bisTag >= f.heute,
      ganzesHaus: a.unitIds.length === 0, unitIds: a.unitIds,
      gruppen: a.unitIds.flatMap(id => {
        const u = einheiten.find(e => e.id === id)
        return u ? [{ id: u.id, name: u.name }] : []
      }),
      fragen: fragenAus(a.fragen),
      betroffen: betroffen.size,
      beantwortet: eigene.filter(x => betroffen.has(x.kindId)).length,
      antworten: eigene.length,
    }
  })
  return zeilen.sort((x, y) => {
    if (x.offen !== y.offen) return x.offen ? -1 : 1
    const nachTag = x.offen ? x.bisTag.localeCompare(y.bisTag) : y.bisTag.localeCompare(x.bisTag)
    return nachTag || x.titel.localeCompare(y.titel, 'de') || x.id.localeCompare(y.id)
  })
}

export interface Antwortzeile {
  kindId: string
  vorname: string
  nachname: string
  /** Die Gruppe des Kindes am Stichtag. */
  gruppe: string | null
  /**
   * Betrifft die Abstimmung das Kind (noch)? Eine Antwort kann von einem Kind
   * stammen, das seither die Gruppe gewechselt hat oder gegangen ist — sie
   * steht dann da, zählt aber nicht mit.
   */
  betroffen: boolean
  antwort: Antwort | null
  /** eltern | einrichtung */
  quelle: string | null
  am: Date | null
}

/**
 * Eine Abstimmung mit ihren Antworten — für die Leitung.
 *
 * Jedes betroffene Kind eine Zeile, mit oder ohne Antwort; dazu die Kinder,
 * von denen eine Antwort da ist, die die Abstimmung aber nicht mehr betrifft.
 * Gezählt werden nur die Antworten der betroffenen.
 */
export async function antwortenLesen(a: {
  id: string; customerId: string; locationId: string; unitIds: string[]; bisTag: string; fragen: unknown
}, heute: string): Promise<{ zeilen: Antwortzeile[]; auszaehlung: Auszaehlung[]; betroffen: number; beantwortet: number }> {
  const antworten = await prisma.kindAbstimmungsantwort.findMany({
    where: { abstimmungId: a.id, customerId: a.customerId },
  })
  const { kinder, zugehoerig } = await kinderUndGruppen(prisma, {
    customerId: a.customerId,
    OR: [{ locationId: a.locationId }, { id: { in: antworten.map(x => x.kindId) } }],
  })
  const tag = stichtagVon(a.bisTag, heute)
  const gruppenIds = Array.from(new Set(zugehoerig.map(g => g.unitId)))
  const einheiten = gruppenIds.length
    ? await prisma.planningUnit.findMany({ where: { id: { in: gruppenIds } }, select: { id: true, name: true } })
    : []

  const zeilen: Antwortzeile[] = []
  for (const k of kinder) {
    const betroffen = betrifft(a, k, zugehoerig, heute)
    const x = antworten.find(y => y.kindId === k.id)
    if (!betroffen && !x) continue
    const unitId = gruppeAm(zugehoerig.filter(g => g.kindId === k.id), tag)
    zeilen.push({
      kindId: k.id, vorname: k.vorname, nachname: k.nachname,
      gruppe: einheiten.find(e => e.id === unitId)?.name ?? null,
      betroffen,
      antwort: x ? antwortAus(x.antworten) : null,
      quelle: x?.quelle ?? null,
      am: x?.updatedAt ?? null,
    })
  }
  const gezaehlt = zeilen.filter(z => z.betroffen && z.antwort).map(z => z.antwort as Antwort)
  return {
    zeilen,
    auszaehlung: auszaehlen(fragenAus(a.fragen), gezaehlt),
    betroffen: zeilen.filter(z => z.betroffen).length,
    beantwortet: gezaehlt.length,
  }
}

/**
 * Eine Eingabe annehmen: die Regeln (`abstimmungPruefen`), dann das, wofür
 * es die Datenbank braucht. EINE Stelle für Anlegen und Ändern.
 *
 * `bisher` beim Ändern — mit der Zahl der Antworten, UNTER DER SPERRE
 * gelesen (`abstimmungenSperren`):
 *
 * AB DER ERSTEN ANTWORT STEHEN FRAGEN UND GRUPPEN FEST. Eine Antwort ist an
 * den Fragen geprüft, die es gab, als sie entstand; wird aus „Ja" hinterher
 * „Ja, mit Geschwistern", haben Eltern etwas angekreuzt, das so nicht
 * dastand. Und fiele eine Gruppe weg, lägen die Antworten ihrer Kinder
 * unter einer Abstimmung, die sie nicht mehr betrifft. Titel, Beschreibung
 * und der letzte Tag lassen sich immer ändern.
 *
 * NICHTS ÜBER EIN EINZELNES KIND IM TEXT — dieselbe Rückfrage wie bei den
 * Terminen (§346), über Titel, Beschreibung, Fragen und Möglichkeiten: Die
 * Fragen lesen alle Eltern der Gruppe.
 */
export async function abstimmungAnnehmen(db: DB | typeof prisma, e: {
  customerId: string; locationId: string; roh: Record<string, unknown>; heute: string
  bisher?: { bisTag: string; unitIds: string[]; fragen: unknown; antworten: number }
}): Promise<
  | { ok: true; wert: Abstimmungseingabe }
  | { ok: false; status: number; text: string; mehr?: Record<string, unknown> }
> {
  const p = abstimmungPruefen(e.roh, e.heute, e.bisher?.bisTag ?? null)
  if (!p.ok) return { ok: false, status: 400, text: p.text }

  if (e.bisher && e.bisher.antworten > 0) {
    const gruppenGleich = p.wert.unitIds.length === e.bisher.unitIds.length
      && p.wert.unitIds.every(u => e.bisher!.unitIds.includes(u))
    if (!gruppenGleich || !fragenGleich(p.wert.fragen, fragenAus(e.bisher.fragen))) {
      return {
        ok: false, status: 409,
        text: 'Zu dieser Abstimmung liegen schon Antworten vor — die Fragen und die Gruppen lassen sich nicht mehr '
          + 'ändern. Titel, Beschreibung und der letzte Tag zum Antworten schon.',
        mehr: { grund: 'hat_antworten' },
      }
    }
  }

  // Nur NEU genannte Gruppen müssen im Haus stehen: Eine, die schon an der Abstimmung hing und seither aufgelöst
  // wurde, darf beim Ändern stehen bleiben — sonst ließe sich an ihr nicht einmal der Titel berichtigen.
  const neu = p.wert.unitIds.filter(u => !(e.bisher?.unitIds ?? []).includes(u))
  if (neu.length > 0) {
    const da = await db.planningUnit.count({ where: { id: { in: neu }, locationId: e.locationId, type: 'gruppe' } })
    if (da !== neu.length) return { ok: false, status: 400, text: 'Eine der Gruppen gibt es in diesem Haus nicht.' }
  }

  if (e.roh.trotzdem !== true) {
    const worte = [
      p.wert.titel, p.wert.beschreibung,
      ...p.wert.fragen.flatMap(f => [f.text, ...f.optionen.map(o => o.text)]),
    ].filter(Boolean).join('\n')
    const name = nachnameImText(worte, await nachnamenImHaus(e.customerId, e.locationId, e.heute))
    if (name) {
      return {
        ok: false, status: 409,
        text: `In der Abstimmung steht „${name}" — so heißt ein Kind dieses Hauses. In eine Abstimmung gehört nichts `
          + 'über ein einzelnes Kind: Die Fragen lesen alle Eltern, die sie betrifft. Wenn das Wort hier etwas anderes '
          + 'meint, lässt sich die Abstimmung trotzdem speichern.',
        mehr: { grund: 'name_im_text', name },
      }
    }
  }
  return { ok: true, wert: p.wert }
}

export type Antwortergebnis =
  | { ok: true; antwort: Antwort | null }
  | { ok: false; status: number; text: string }

/**
 * Die Antwort für ein Kind schreiben — oder zurücknehmen (`roh: null`).
 *
 * EINE Stelle für Eltern und Leitung; sie unterscheiden sich in zwei Dingen:
 * Eltern antworten nur, solange die Abstimmung läuft, und nur für ein Kind,
 * das sie betrifft. Die Leitung trägt auch danach noch ein, was ihr an der
 * Tür gesagt wurde — aber ebenfalls nur für ein Kind, das die Abstimmung
 * betrifft. ZURÜCKNEHMEN kann sie außerdem, was für ein Kind dasteht, das die
 * Abstimmung nicht mehr betrifft (siehe unten).
 *
 * Alles unter der Sperre und in EINER Transaktion: Abstimmung und Kind
 * werden darin gelesen, die Antwort an den Fragen geprüft, die in diesem
 * Augenblick gelten.
 */
export async function antwortSchreiben(e: {
  customerId: string; abstimmungId: string; kindId: string; roh: unknown
  quelle: 'eltern' | 'einrichtung'; userId: string; heute: string
  /** Die Häuser, in denen diese Sitzung Abstimmungen sehen darf — nur bei der Leitung. */
  locationIds?: string[]
}): Promise<Antwortergebnis> {
  return prisma.$transaction(async (db: DB): Promise<Antwortergebnis> => {
    await abstimmungenSperren(db, e.customerId)
    // Fremd, unbekannt und „betrifft dieses Kind nicht" sehen von außen gleich aus.
    const nichtDa: Antwortergebnis = { ok: false, status: 404, text: 'Abstimmung nicht gefunden' }
    const a = await db.kitaAbstimmung.findFirst({
      where: {
        id: e.abstimmungId, customerId: e.customerId,
        ...(e.locationIds ? { locationId: { in: e.locationIds } } : {}),
      },
    })
    if (!a) return nichtDa
    const { kinder, zugehoerig } = await kinderUndGruppen(db, { id: e.kindId, customerId: e.customerId })
    const kind = kinder[0]
    const betroffen = !!kind && betrifft(a, kind, zugehoerig, e.heute)
    /*
     * Zurücknehmen darf die Einrichtung auch, was für ein Kind dasteht, das die
     * Abstimmung NICHT MEHR betrifft — es hat die Gruppe gewechselt, oder seine
     * Betreuung ist zu Ende. Die Antwort steht bei ihr in der Liste (als
     * „betrifft das Kind nicht mehr"), und solange sie dasteht, sind die
     * Fragen fest. In der ersten Fassung kam auch hier das 400 von unten: Die
     * Zeile war zu sehen, aber nicht wegzubekommen — außer mit der ganzen
     * Abstimmung. Es geht nur, wenn wirklich eine Antwort dasteht; sonst
     * bleibt es bei der Auskunft, dass die Abstimmung das Kind nicht betrifft.
     * Eltern nicht: Sie sehen eine Abstimmung, die ihr Kind nicht mehr
     * betrifft, gar nicht mehr.
     */
    if (kind && !betroffen && e.roh === null && e.quelle === 'einrichtung') {
      const weg = await db.kindAbstimmungsantwort.deleteMany({ where: { abstimmungId: a.id, kindId: kind.id } })
      if (weg.count > 0) return { ok: true, antwort: null }
    }
    if (!kind || !betroffen) {
      return e.quelle === 'eltern' ? nichtDa : { ok: false, status: 400, text: 'Diese Abstimmung betrifft das Kind nicht.' }
    }
    if (e.quelle === 'eltern' && a.bisTag < e.heute) {
      return { ok: false, status: 409, text: 'Die Abstimmung ist beendet — bitte wenden Sie sich an die Einrichtung.' }
    }

    const wo = { abstimmungId_kindId: { abstimmungId: a.id, kindId: kind.id } }
    if (e.roh === null) {
      await db.kindAbstimmungsantwort.deleteMany({ where: { abstimmungId: a.id, kindId: kind.id } })
      return { ok: true, antwort: null }
    }
    const p = antwortPruefen(fragenAus(a.fragen), e.roh)
    if (!p.ok) return { ok: false, status: 400, text: p.text }
    await db.kindAbstimmungsantwort.upsert({
      where: wo,
      create: {
        customerId: e.customerId, abstimmungId: a.id, kindId: kind.id,
        antworten: p.wert, quelle: e.quelle, beantwortetVon: e.userId,
      },
      update: { antworten: p.wert, quelle: e.quelle, beantwortetVon: e.userId },
    })
    return { ok: true, antwort: p.wert }
  })
}

export interface Elternabstimmung {
  id: string
  titel: string
  beschreibung: string | null
  bisTag: string
  offen: boolean
  fragen: Frage[]
  /** Die EIGENEN Kinder, die sie betrifft — je Kind die Antwort, wenn es eine gibt. */
  kinder: {
    kindId: string
    vorname: string
    antwort: Antwort | null
    am: Date | null
    /**
     * Von wem die Antwort stammt: selbst, andere (eine andere sorgeberechtigte
     * Person) oder einrichtung. Wer die andere Person ist, steht nicht da.
     */
    von: 'selbst' | 'andere' | 'einrichtung' | null
  }[]
}

/**
 * §348 Was Eltern an Abstimmungen sehen.
 *
 * Von den eigenen Kindern aus gefragt, wie überall bei den Eltern (§305):
 * Erst die Häuser der eigenen Kinder, dann je Abstimmung, welches eigene
 * Kind sie betrifft — eine, die keines betrifft, verlässt den Server nicht.
 * Nicht dabei: die Namen der Gruppen, das Haus, und alles über andere Kinder
 * — auch keine Zahlen.
 */
export async function elternabstimmungen(e: ElternSitzung, heute: string): Promise<Elternabstimmung[]> {
  const ids = e.kinder.map(k => k.kindId)
  const { kinder, zugehoerig } = await kinderUndGruppen(prisma, { id: { in: ids }, customerId: e.customerId })
  if (kinder.length === 0) return []
  const abstimmungen = await prisma.kitaAbstimmung.findMany({
    where: { customerId: e.customerId, locationId: { in: Array.from(new Set(kinder.map(k => k.locationId))) } },
  })
  const antworten = abstimmungen.length
    ? await prisma.kindAbstimmungsantwort.findMany({
      where: { customerId: e.customerId, abstimmungId: { in: abstimmungen.map(a => a.id) }, kindId: { in: ids } },
    })
    : []

  const ergebnis: Elternabstimmung[] = []
  for (const a of abstimmungen) {
    const betroffen = kinder.filter(k => betrifft(a, k, zugehoerig, heute))
    if (betroffen.length === 0) continue
    ergebnis.push({
      id: a.id, titel: a.titel, beschreibung: a.beschreibung, bisTag: a.bisTag, offen: a.bisTag >= heute,
      fragen: fragenAus(a.fragen),
      kinder: betroffen
        .sort((x, y) => x.vorname.localeCompare(y.vorname, 'de') || x.id.localeCompare(y.id))
        .map(k => {
          const x = antworten.find(y => y.abstimmungId === a.id && y.kindId === k.id)
          return {
            kindId: k.id, vorname: k.vorname,
            antwort: x ? antwortAus(x.antworten) : null,
            am: x?.updatedAt ?? null,
            von: !x ? null
              : x.quelle === 'einrichtung' ? 'einrichtung' as const
                : x.beantwortetVon === e.session.userId ? 'selbst' as const : 'andere' as const,
          }
        }),
    })
  }
  // Die laufenden zuerst — was zuerst endet, oben; dann die beendeten, die jüngste zuerst.
  return ergebnis.sort((x, y) => {
    if (x.offen !== y.offen) return x.offen ? -1 : 1
    const nachTag = x.offen ? x.bisTag.localeCompare(y.bisTag) : y.bisTag.localeCompare(x.bisTag)
    return nachTag || x.titel.localeCompare(y.titel, 'de') || x.id.localeCompare(y.id)
  })
}
