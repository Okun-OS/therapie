import type { Prisma } from '@prisma/client'
import { prisma } from '../prisma'
import { kennungAus } from '../anmeldeschutz-db'
import { fensterBeginn, sperrlage } from '../anmeldeschutz'
import {
  BEZEICHNUNG_MAX, CODE_MINUTEN, GERAETE_JE_HAUS,
  entsperrtBis, geraetEntsperrt, nachFehlversuch, pinPause, sperrnamen,
} from './geraet'
import {
  codeErzeugen, codeSiegel, geheimnisAbdruck, geheimnisErzeugen, markenAbdruck, pinSiegel, pinStimmt,
} from './geraetesiegel'

/**
 * §382 Das Gruppengerät in der Datenbank: anlegen, koppeln, entsperren,
 * sperren — und die PIN der Fachkraft.
 *
 * DREI DINGE, DIE HIER NICHT VERHANDELBAR SIND
 *
 *   1. Ein Code gilt EINMAL. Das Einlösen ist ein einziger Befehl an die
 *      Datenbank (`koppeln`): Zwei Tablets, die denselben Code im selben
 *      Augenblick eintippen, bekommen nicht beide ein Gerät.
 *   2. Falsche PINs werden unter einer SPERRE gezählt (`entsperren`). Ohne
 *      sie läsen zwanzig gleichzeitige Versuche alle dieselbe Zahl, und aus
 *      „fünf Versuche" würden zwanzig.
 *   3. Nichts hier gibt einen Abdruck oder ein Siegel heraus. Was die
 *      Leitung von einem Gerät sieht, steht in `Geraetesicht` — und dort
 *      steht keins von beiden.
 */

type DB = Prisma.TransactionClient

export type Geraetezeile = NonNullable<Awaited<ReturnType<typeof prisma.kitaGeraet.findUnique>>>

/** Wer etwas an den Geräten verwaltet: die Leitung, mit ihren Standorten. */
export interface Verwalter {
  customerId: string
  standortIds: string[]
}

/**
 * Was die Leitung von einem Gerät sieht.
 *
 *   wartet      es gibt einen Code, der noch gilt — das Tablet ist noch nicht gekoppelt
 *   gekoppelt   ein Tablet weist sich als dieses Gerät aus
 *   offen       weder gekoppelt noch ein gültiger Code: Der Code ist abgelaufen.
 *               Die Leitung holt einen neuen.
 */
export interface Geraetesicht {
  id: string
  bezeichnung: string
  locationId: string
  unitId: string
  gruppe: string | null
  zustand: 'wartet' | 'gekoppelt' | 'offen'
  codeBis: string | null
  gekoppeltAm: string | null
  zuletztAm: string | null
  entsperrt: boolean
}

function sicht(g: Geraetezeile, gruppe: string | null, jetzt: Date): Geraetesicht {
  const codeGilt = !!g.codeHash && !!g.codeBis && g.codeBis.getTime() > jetzt.getTime()
  return {
    id: g.id, bezeichnung: g.bezeichnung, locationId: g.locationId, unitId: g.unitId, gruppe,
    zustand: g.geheimnisHash ? 'gekoppelt' : codeGilt ? 'wartet' : 'offen',
    codeBis: codeGilt ? g.codeBis!.toISOString() : null,
    gekoppeltAm: g.geheimnisHash ? g.gekoppeltAm?.toISOString() ?? null : null,
    zuletztAm: g.zuletztAm?.toISOString() ?? null,
    entsperrt: geraetEntsperrt(g, jetzt),
  }
}

/** Die eingeschalteten Geräte an den Standorten der Leitung. Ausgeschaltete stehen nur noch fürs Protokoll da. */
export async function geraeteListe(
  customerId: string, standortIds: string[], jetzt: Date = new Date(),
): Promise<Geraetesicht[]> {
  const zeilen = await prisma.kitaGeraet.findMany({
    where: { customerId, locationId: { in: standortIds }, aktiv: true },
    orderBy: [{ bezeichnung: 'asc' }, { id: 'asc' }],
  })
  const gruppen = await prisma.planningUnit.findMany({
    where: { id: { in: Array.from(new Set(zeilen.map(z => z.unitId))) }, type: 'gruppe' },
    select: { id: true, name: true },
  })
  const name = new Map(gruppen.map(g => [g.id, g.name]))
  return zeilen.map(z => sicht(z, name.get(z.unitId) ?? null, jetzt))
}

export type Geraeteergebnis =
  | { ok: true; geraet: Geraetesicht; code: string }
  | { ok: false; status: number; error: string }

/** Gesperrt: niemand hat entsperrt, und keine Marke passt mehr. */
const ZU = { entsperrtVon: null, entsperrtBis: null, entsperrtHash: null } as const

/** Ein neuer Code — und alles, was vorher galt, gilt nicht mehr. */
function frischerCode(jetzt: Date) {
  const code = codeErzeugen()
  return {
    code,
    daten: {
      codeHash: codeSiegel(code),
      codeBis: new Date(jetzt.getTime() + CODE_MINUTEN * 60_000),
      // Ein neuer Code heißt: Das Tablet, das bisher dieses Gerät war, ist es nicht mehr.
      geheimnisHash: null, gekoppeltAm: null, ...ZU,
    },
  }
}

/**
 * Ein Gerät anlegen. Zurück kommt der Code — dieses eine Mal. In der
 * Datenbank steht nur sein Siegel; wer ihn nicht aufgeschrieben hat, holt
 * einen neuen.
 */
export async function geraetAnlegen(
  wer: Verwalter, eingabe: { unitId: unknown; bezeichnung: unknown }, jetzt: Date = new Date(),
): Promise<Geraeteergebnis> {
  const bezeichnung = typeof eingabe.bezeichnung === 'string'
    ? eingabe.bezeichnung.trim().replace(/\s+/g, ' ') : ''
  if (bezeichnung.length < 2) {
    return { ok: false, status: 400, error: 'Bitte gib dem Gerät einen Namen — etwa „Tablet Igelgruppe".' }
  }
  if (bezeichnung.length > BEZEICHNUNG_MAX) {
    return { ok: false, status: 400, error: `Der Name ist zu lang (höchstens ${BEZEICHNUNG_MAX} Zeichen).` }
  }
  const unit = typeof eingabe.unitId === 'string'
    ? await prisma.planningUnit.findFirst({
      where: { id: eingabe.unitId, type: 'gruppe', locationId: { in: wer.standortIds } },
      select: { id: true, name: true, locationId: true },
    })
    : null
  if (!unit) return { ok: false, status: 404, error: 'Gruppe nicht gefunden' }

  const { code, daten } = frischerCode(jetzt)
  const zeile = await prisma.$transaction(async db => {
    // Gezählt wird unter einer Sperre je Haus: Sonst legten zwei Anfragen zugleich das 30. Gerät an.
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-geraete:' + unit.locationId}))`
    const zahl = await db.kitaGeraet.count({ where: { locationId: unit.locationId, aktiv: true } })
    if (zahl >= GERAETE_JE_HAUS) return null
    return db.kitaGeraet.create({
      data: {
        customerId: wer.customerId, locationId: unit.locationId, unitId: unit.id,
        // WER es angelegt hat, steht im Protokoll (`AuditLog`) und nicht noch einmal hier.
        bezeichnung, ...daten,
      },
    })
  })
  if (!zeile) {
    return {
      ok: false, status: 409,
      error: `In diesem Haus sind schon ${GERAETE_JE_HAUS} Geräte eingerichtet. Bitte schalte eines aus, das nicht mehr gebraucht wird.`,
    }
  }
  return { ok: true, geraet: sicht(zeile, unit.name, jetzt), code }
}

/**
 * Einen neuen Code holen: für ein Gerät, dessen Code abgelaufen ist — oder
 * um ein Tablet zu ersetzen. Das bisherige ist damit abgemeldet.
 */
export async function codeErneuern(wer: Verwalter, id: string, jetzt: Date = new Date()): Promise<Geraeteergebnis> {
  const { code, daten } = frischerCode(jetzt)
  const n = await prisma.kitaGeraet.updateMany({
    where: { id, customerId: wer.customerId, locationId: { in: wer.standortIds }, aktiv: true },
    data: daten,
  })
  if (n.count !== 1) return { ok: false, status: 404, error: 'Gerät nicht gefunden' }
  const zeile = await prisma.kitaGeraet.findUnique({ where: { id } })
  if (!zeile) return { ok: false, status: 404, error: 'Gerät nicht gefunden' }
  const gruppe = await prisma.planningUnit.findFirst({ where: { id: zeile.unitId, type: 'gruppe' }, select: { name: true } })
  return { ok: true, geraet: sicht(zeile, gruppe?.name ?? null, jetzt), code }
}

/** Was an einem ausgeschalteten Gerät stehen bleibt: nichts, womit es sich noch ausweisen könnte. */
export const AUSGESCHALTET = {
  aktiv: false, geheimnisHash: null, codeHash: null, codeBis: null, ...ZU,
} as const

/**
 * Ein Gerät ausschalten. Die Zeile bleibt — das Zugriffsprotokoll nennt sie
 * (`KitaZugriff.geraetId`), und „an welchem Gerät" soll sich beantworten
 * lassen, solange das Protokoll steht. Der Tageslauf räumt sie weg, sobald
 * keine Zeile des Protokolls mehr auf sie zeigt.
 */
export async function geraetAusschalten(wer: Verwalter, id: string): Promise<boolean> {
  const n = await prisma.kitaGeraet.updateMany({
    where: { id, customerId: wer.customerId, locationId: { in: wer.standortIds }, aktiv: true },
    data: AUSGESCHALTET,
  })
  return n.count === 1
}

// ── Koppeln ──────────────────────────────────────────────────────────────

/**
 * Einen Code einlösen. Zurück kommt das Geheimnis für den Keks — oder `null`.
 *
 * EIN Befehl, mit dem Code und seiner Frist in der Bedingung: Nachsehen und
 * dann schreiben wären zwei Schritte, und zwischen ihnen passte ein zweites
 * Tablet mit demselben Code. So gewinnt genau eines.
 */
export async function koppeln(code: string, jetzt: Date = new Date()): Promise<{ geheimnis: string } | null> {
  const geheimnis = geheimnisErzeugen()
  const n = await prisma.kitaGeraet.updateMany({
    where: { codeHash: codeSiegel(code), codeBis: { gt: jetzt }, aktiv: true },
    data: {
      codeHash: null, codeBis: null,
      geheimnisHash: geheimnisAbdruck(geheimnis), gekoppeltAm: jetzt, ...ZU,
    },
  })
  return n.count === 1 ? { geheimnis } : null
}

/**
 * Die Bremse vor dem Koppeln: zu viele falsche Codes von einer Verbindung.
 *
 * Sie zählt in derselben Tabelle wie die Anmeldung (§152) und unter derselben
 * Kennung der Verbindung — wer dort schon aufgefallen ist, fängt hier nicht
 * bei null an. Eine BREMSE, keine harte Grenze: Gezählt wird ohne Sperre,
 * gleichzeitige Anfragen können sie um ihre eigene Zahl überschreiten. Bei
 * gut einer Billion möglicher Codes, die eine Viertelstunde gelten, ist das
 * ohne Belang; die harte Grenze dieser Datei steht an der PIN.
 */
export async function koppelbremse(
  kopf: { get(n: string): string | null }, jetzt: Date = new Date(),
): Promise<Date | null> {
  const kennung = kennungAus('', kopf).adresse
  const wo = { art: 'adresse', kennung, createdAt: { gte: fensterBeginn(jetzt) } }
  const [zahl, aeltester] = await Promise.all([
    prisma.anmeldeversuch.count({ where: wo }),
    prisma.anmeldeversuch.findFirst({ where: wo, orderBy: { createdAt: 'asc' }, select: { createdAt: true } }),
  ])
  const lage = sperrlage({ konto: 0, adresse: zahl, aeltester: aeltester?.createdAt ?? null }, jetzt)
  return lage.gesperrt ? lage.bis ?? jetzt : null
}

export async function koppelFehlversuch(kopf: { get(n: string): string | null }): Promise<void> {
  await prisma.anmeldeversuch.create({
    data: { art: 'adresse', kennung: kennungAus('', kopf).adresse },
  }).catch(() => undefined)
}

/** Das Gerät zu einem Keks — oder `null`. Ein ausgeschaltetes gibt es nicht mehr. */
export async function geraetAusKeks(wert: string | null | undefined): Promise<Geraetezeile | null> {
  if (!wert || wert.length < 40 || wert.length > 100) return null
  const g = await prisma.kitaGeraet.findUnique({ where: { geheimnisHash: geheimnisAbdruck(wert) } })
  return g && g.aktiv ? g : null
}

// ── Die PIN ──────────────────────────────────────────────────────────────

/** Die Sperre, unter der alles geschieht, was die PIN EINER Person zählt oder ändert. */
const pinSperre = (db: DB, employeeId: string) =>
  db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-pin:' + employeeId}))`

export interface Pinstand {
  gesetzt: boolean
  gesetztAm: string | null
  /** Ruht die PIN nach zu vielen falschen Versuchen — bis wann? */
  pauseBis: string | null
}

export async function pinStand(employeeId: string, jetzt: Date = new Date()): Promise<Pinstand> {
  const zeile = await prisma.kitaPin.findUnique({
    where: { employeeId }, select: { gesetztAm: true, gesperrtBis: true },
  })
  return {
    gesetzt: !!zeile,
    gesetztAm: zeile?.gesetztAm.toISOString() ?? null,
    pauseBis: pinPause(zeile?.gesperrtBis, jetzt)?.toISOString() ?? null,
  }
}

/**
 * §385 Steht im Haus dieser Person ein Gruppengerät?
 *
 * Davon hängt ab, ob ihr die Karte für die eigene PIN gezeigt wird: Wo kein
 * Tablet steht, braucht niemand eine PIN, und eine Karte, die zu nichts
 * führt, liest nach dem dritten Mal niemand mehr. Gezählt werden die
 * eingeschalteten Geräte des Hauses — auch eines, das noch auf sein Tablet
 * wartet: Die Leitung richtet es gerade ein, und die PINs sollen dann schon
 * da sein.
 *
 * Mehr als „ja" oder „nein" kommt hier nicht heraus. Wie viele Geräte es
 * sind und in welcher Gruppe sie stehen, geht nur die Leitung etwas an.
 */
export async function geraetImHausVon(customerId: string, employeeId: string): Promise<boolean> {
  const person = await prisma.employee.findFirst({
    where: { id: employeeId, customerId }, select: { locationId: true },
  })
  if (!person?.locationId) return false
  return (await prisma.kitaGeraet.count({
    where: { customerId, locationId: person.locationId, aktiv: true },
  })) > 0
}

/**
 * Die eigene PIN festlegen. Wer das tut, ist mit Passwort angemeldet — eine
 * neue PIN räumt deshalb auch die Fehlversuche und eine laufende Pause weg.
 */
export async function pinSetzen(customerId: string, employeeId: string, pin: string): Promise<void> {
  const pinHash = pinSiegel(employeeId, pin)
  await prisma.$transaction(async db => {
    await pinSperre(db, employeeId)
    await db.kitaPin.upsert({
      where: { employeeId },
      create: { customerId, employeeId, pinHash },
      update: { pinHash, fehlversuche: 0, gesperrtBis: null, gesetztAm: new Date() },
    })
  })
}

/**
 * Eine PIN entfernen — und jedes Gerät sperren, das mit ihr gerade offen
 * steht. Ohne den zweiten Schritt bliebe ein Tablet bis zu fünf Minuten unter
 * dem Namen einer Person offen, der die PIN eben entzogen wurde.
 */
export async function pinEntfernen(db: DB, employeeId: string): Promise<number> {
  // Dieselbe Sperre wie beim Entsperren: Ein Versuch, der gerade läuft, liest die PIN ganz oder gar nicht.
  await pinSperre(db, employeeId)
  const n = (await db.kitaPin.deleteMany({ where: { employeeId } })).count
  await db.kitaGeraet.updateMany({ where: { entsperrtVon: employeeId }, data: ZU })
  return n
}

/** Die PIN einer Person entziehen — für die Leitung, und für die Person selbst. */
export async function pinEntziehen(employeeId: string): Promise<number> {
  return prisma.$transaction(db => pinEntfernen(db, employeeId))
}

/**
 * Wer an den Standorten der Leitung eine PIN hat — damit sie eine entziehen
 * kann. Die PIN selbst kennt auch die Leitung nicht: Hier steht nur, DASS es
 * eine gibt, seit wann, und ob sie gerade ruht.
 */
export async function pinsImHaus(customerId: string, standortIds: string[], jetzt: Date = new Date()) {
  const pins = await prisma.kitaPin.findMany({
    where: { customerId }, select: { employeeId: true, gesetztAm: true, gesperrtBis: true },
  })
  if (pins.length === 0) return []
  const leute = await prisma.employee.findMany({
    where: { id: { in: pins.map(p => p.employeeId) }, customerId, locationId: { in: standortIds } },
    select: { id: true, name: true, locationId: true },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
  })
  const nach = new Map(pins.map(p => [p.employeeId, p]))
  return leute.map(e => ({
    employeeId: e.id, name: e.name, locationId: e.locationId,
    gesetztAm: nach.get(e.id)!.gesetztAm.toISOString(),
    pauseBis: pinPause(nach.get(e.id)!.gesperrtBis, jetzt)?.toISOString() ?? null,
  }))
}

/**
 * Wer an diesem Gerät entsperren kann: die aktiven Beschäftigten DIESES
 * Hauses, die eine PIN festgelegt haben. Nicht „wer heute hier Dienst hat" —
 * am Gerät ersetzt der Ort den Dienstplan: Wer im Gruppenraum steht und sich
 * ausweist, ist da. Dafür öffnet das Gerät nur seine eine Gruppe.
 */
export async function fachkraefteMitPin(g: { customerId: string; locationId: string }) {
  const pins = await prisma.kitaPin.findMany({ where: { customerId: g.customerId }, select: { employeeId: true } })
  if (pins.length === 0) return []
  const leute = await prisma.employee.findMany({
    where: { id: { in: pins.map(p => p.employeeId) }, customerId: g.customerId, locationId: g.locationId, active: true },
    select: { id: true, name: true },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
  })
  return sperrnamen(leute).map(p => ({ id: p.id, name: p.anzeige }))
}

/** Die Person hinter einer PIN, wenn sie an DIESEM Gerät (noch) entsperren darf — sonst `null`. */
export async function personAmGeraet(db: DB, g: { customerId: string; locationId: string }, employeeId: string) {
  const person = await db.employee.findFirst({
    where: { id: employeeId, customerId: g.customerId, locationId: g.locationId, active: true },
    select: { id: true, name: true },
  })
  if (!person) return null
  // Ohne Konto gäbe es niemanden, der im Protokoll stehen könnte.
  const konto = await db.user.findFirst({
    where: { employeeId }, select: { id: true, email: true }, orderBy: { createdAt: 'asc' },
  })
  return konto ? { ...person, userId: konto.id, email: konto.email } : null
}

export type Entsperrergebnis =
  /**
   * `marke` gehört in den Keks des Browsers, der entsperrt hat (`GERAET_OFFEN_KEKS`).
   * `fehlversucheZuvor`: so oft wurde seit dem letzten richtigen Entsperren unter
   * diesem Namen eine falsche PIN versucht — die Person soll es erfahren.
   */
  | { art: 'offen'; bis: Date; name: string; marke: string; fehlversucheZuvor: number }
  /** `uebrig` fehlt, wenn es zu dieser Person an diesem Gerät gar nichts zu zählen gibt. */
  | { art: 'falsch'; uebrig: number | null }
  | { art: 'pause'; bis: Date }
  | { art: 'entzogen' }

/**
 * Das Gerät mit einer PIN entsperren.
 *
 * DIE REIHENFOLGE
 *   1. Die Sperre je Person — alles Weitere liest einen Stand, den kein
 *      gleichzeitiger Versuch mehr ändert.
 *   2. Gehört die Person zu diesem Haus, ist sie aktiv, hat sie eine PIN? Wenn
 *      nicht: „falsch", OHNE zu zählen. An einem Gerät in Haus A lässt sich
 *      die PIN einer Kollegin aus Haus B nicht in die Pause tippen.
 *   3. Ruht die PIN, wird sie nicht geprüft — auch die richtige nicht.
 *   4. Erst dann der Vergleich. Falsch zählt; richtig setzt die Zahl auf null.
 *   5. Das Gerät wird nur geöffnet, wenn es in diesem Augenblick noch
 *      eingeschaltet ist und noch DASSELBE Tablet daran hängt, das gefragt
 *      hat — als Bedingung im Befehl, nicht aus der Zeile, die vor der Sperre
 *      gelesen wurde. Hat die Leitung inzwischen einen neuen Code geholt und
 *      ein anderes Tablet gekoppelt, öffnet dieser Aufruf nichts.
 *
 * WAS DER ZÄHLER NICHT KANN — und was stattdessen geschieht
 * Eine richtige PIN setzt die Zahl auf null. Wer jeden Tag nur zwei, drei
 * PINs rät, bleibt deshalb unter der Pause, solange die Person selbst täglich
 * entsperrt. Das lässt sich nicht wegzählen, ohne dass spielende Kinder ganze
 * Gruppen aussperren. Dafür ERFÄHRT es die Person: `fehlversucheZuvor` steht
 * in der Antwort auf ihr nächstes Entsperren, und die Seite sagt es ihr.
 */
export async function entsperren(
  geraet: Pick<Geraetezeile, 'id' | 'customerId' | 'locationId' | 'geheimnisHash'>,
  employeeId: string, pin: string, jetzt: Date = new Date(),
): Promise<Entsperrergebnis> {
  return prisma.$transaction(async db => {
    await pinSperre(db, employeeId)

    const person = await personAmGeraet(db, geraet, employeeId)
    const zeile = person ? await db.kitaPin.findUnique({ where: { employeeId } }) : null
    if (!person || !zeile) return { art: 'falsch', uebrig: null }

    const pause = pinPause(zeile.gesperrtBis, jetzt)
    if (pause) return { art: 'pause', bis: pause }

    if (!pinStimmt(employeeId, pin, zeile.pinHash)) {
      const danach = nachFehlversuch(zeile.fehlversuche, jetzt)
      if (danach.art === 'entzogen') {
        await pinEntfernen(db, employeeId)
        return { art: 'entzogen' }
      }
      await db.kitaPin.update({
        where: { employeeId },
        data: { fehlversuche: danach.fehlversuche, gesperrtBis: danach.art === 'pause' ? danach.bis : null },
      })
      return danach.art === 'pause' ? { art: 'pause', bis: danach.bis } : { art: 'falsch', uebrig: danach.uebrig }
    }

    await db.kitaPin.update({ where: { employeeId }, data: { fehlversuche: 0, gesperrtBis: null } })
    const bis = entsperrtBis(jetzt)
    const marke = geheimnisErzeugen()
    const n = await db.kitaGeraet.updateMany({
      where: { id: geraet.id, aktiv: true, geheimnisHash: geraet.geheimnisHash },
      data: { entsperrtVon: employeeId, entsperrtBis: bis, entsperrtHash: markenAbdruck(marke), zuletztAm: jetzt },
    })
    if (n.count !== 1) return { art: 'falsch', uebrig: null }
    return { art: 'offen', bis, name: person.name, marke, fehlversucheZuvor: zeile.fehlversuche }
  })
}

/** Das Gerät sperren — von Hand, oder weil die Person dahinter nicht mehr entsperren dürfte. */
export async function sperren(geraetId: string): Promise<void> {
  await prisma.kitaGeraet.updateMany({ where: { id: geraetId }, data: ZU })
}

/**
 * Ist das Gerät offen — für DIESEN Browser? Zwei Dinge müssen stimmen: Es ist
 * entsperrt und noch nicht abgelaufen, und der Browser trägt die Marke, die
 * beim Entsperren ausgegeben wurde.
 */
export function offenFuer(
  g: Pick<Geraetezeile, 'entsperrtVon' | 'entsperrtBis' | 'entsperrtHash'>,
  marke: string | null | undefined, jetzt: Date,
): boolean {
  return geraetEntsperrt(g, jetzt) && !!g.entsperrtHash && !!marke && markenAbdruck(marke) === g.entsperrtHash
}

/**
 * Das Entsperren verlängern, weil jemand das Gerät benutzt.
 *
 * Mit der Bedingung im Befehl: nur, wenn es JETZT noch von derselben Person
 * und mit derselben Marke entsperrt ist. Zwischen dem Lesen der Zeile und diesem Befehl kann jemand
 * auf „Sperren" getippt haben — dann darf dieser Aufruf das Gerät nicht
 * wieder öffnen. `false` heißt: Es ist zu.
 */
export async function entsperrenVerlaengern(
  g: Pick<Geraetezeile, 'id' | 'entsperrtVon' | 'entsperrtHash'>, jetzt: Date = new Date(),
): Promise<boolean> {
  if (!g.entsperrtVon || !g.entsperrtHash) return false
  const n = await prisma.kitaGeraet.updateMany({
    where: {
      id: g.id, aktiv: true, entsperrtVon: g.entsperrtVon, entsperrtHash: g.entsperrtHash,
      entsperrtBis: { gt: jetzt },
    },
    data: { entsperrtBis: entsperrtBis(jetzt), zuletztAm: jetzt },
  })
  return n.count === 1
}
