import type { Zugriffsart } from './zugriffsarten'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../prisma'
import {
  requireRole, resolveCustomerId, resolveBereichIds,
  type SessionPayload, type SessionRole,
} from '../session'
import { allowedLocationScope } from '../scope'
import { locationIdsForBereiche } from '../entities'
import { tagIn, uhrzeitIn } from '../zeitzone'
import { kinderschluesselEingerichtet } from './kinderschluessel'
import {
  zugangZurGruppe, gruppeAufloesen,
  type Dienstlage, type Plandienst, type Einheit, type Schliessgrund,
} from './dienstbindung'
import { gruppeAm } from './tagesliste'
import { GERAET_CODES, GERAET_KOPF } from './geraet'
import { geraetesitzung } from './geraetezugang'

/**
 * §299 Der Zugang zur Kita-Edition — die EINE Stelle, durch die jede
 * Schnittstelle unter `/api/kita` muss.
 *
 * WAS HIER GEPRÜFT WIRD, IN DIESER REIHENFOLGE
 *
 *   1. Die Rolle. `okun` steht in KEINER der Listen unten — und das ist
 *      Absicht: Es gibt keinen zweiten Weg hinein, auch nicht für uns selbst
 *      und auch nicht zur Fehlersuche. Wer Kinderdaten sieht, gehört zum
 *      Träger.
 *   2. Der Kunde. Ohne Kunden gibt es keine Kinder.
 *   3. Die Edition. Ein Kunde ohne Kita-Edition bekommt auf JEDER Adresse
 *      403 — nicht bloß einen fehlenden Menüpunkt. Die Lehre steht schon
 *      zweimal im Programm (§112, §289): Eine Sperre, die nur die Oberfläche
 *      verdeckt, lässt jede Adresse offen.
 *   4. Der Schlüssel. Ohne `KITA_SCHLUESSEL` wird nichts verarbeitet, statt
 *      Kontakte und Hinweise still im Klartext abzulegen.
 *
 * Eine Schnittstelle, die stattdessen `requireRole` direkt ruft, umginge 3
 * und 4. Dass keine das tut, hält `pruefungen/aa-kita-edition.mjs` fest.
 */

/** Die Leitung: Standortleitung und Träger-Ebene. */
export const KITA_LEITUNG: SessionRole[] = ['admin', 'company']
/** Alle, die mit Kindern arbeiten: Fachkräfte und Leitung. */
export const KITA_TEAM: SessionRole[] = ['employee', 'admin', 'company']

export interface KitaSitzung {
  session: SessionPayload
  customerId: string
  /** Die Standorte, an denen diese Sitzung überhaupt Kinder sehen darf. */
  standortIds: string[]
  /**
   * Die Träger-Ebene OHNE Einschränkung auf Bereiche. Nur sie stellt
   * Fristen, öffnet das Zugriffsprotokoll und löst das Aufräumen aus.
   */
  traeger: boolean
  /**
   * §382 Kommt die Anfrage von einem Gruppengerät, steht hier, von welchem.
   * `session` ist dann die Fachkraft, die es mit ihrer PIN entsperrt hat —
   * die GRUPPE aber sagt das Gerät, nicht ihr Dienstplan (`gruppenzugang`).
   */
  geraet?: { id: string; unitId: string; locationId: string }
}

export async function requireKita(
  req: NextRequest, rollen: SessionRole[],
): Promise<KitaSitzung | NextResponse> {
  /*
   * §382 Das Gruppengerät. Die Seite des Geräts kennzeichnet ihre Aufrufe mit
   * einem Kopf — und dann zählt NUR das Gerät. Liegt daneben noch die
   * Anmeldung eines Menschen im selben Browser, wird sie für diesen Aufruf
   * nicht angesehen: Ein Tablet, an dem sich die Leitung einmal angemeldet
   * hat, bleibt als Gruppengerät ein Gruppengerät.
   *
   * Der Abzweig steht VOR allem anderen und führt nicht zurück: Scheitert das
   * Gerät, gibt es keinen zweiten Versuch mit der Sitzung daneben.
   */
  if (req.headers.get(GERAET_KOPF) !== null) return geraetesitzung(req, rollen)

  const session = requireRole(req, rollen)
  if (session instanceof NextResponse) return session

  const customerId = await resolveCustomerId(session)
  if (!customerId) {
    return NextResponse.json(
      { error: 'Dieser Zugang gehört zu keinem Unternehmen.' }, { status: 403 })
  }

  const kunde = await prisma.customer.findUnique({
    where: { id: customerId }, select: { kitaEdition: true },
  })
  if (!kunde?.kitaEdition) {
    return NextResponse.json({
      error: 'Die Kita-Edition ist für dieses Unternehmen nicht freigeschaltet.',
      code: 'KEINE_KITA_EDITION',
    }, { status: 403 })
  }

  if (!kinderschluesselEingerichtet()) {
    /*
     * Zu, und mit Grund. Die Alternative — weiterarbeiten und beim ersten
     * Speichern eines Kontakts scheitern — ließe die Einrichtung mitten in
     * der Bringzeit vor einer halben Anwendung stehen.
     */
    return NextResponse.json({
      error: 'Die Kita-Edition ist noch nicht fertig eingerichtet: Der '
        + 'Schlüssel für die Kinderdaten fehlt. Bitte bei OKUN melden.',
      code: 'KITA_SCHLUESSEL_FEHLT',
    }, { status: 503 })
  }

  const scope = await allowedLocationScope(session)
  // `all` kann hier nicht vorkommen — das wäre die Rolle okun, und die ist
  // oben schon abgewiesen. Trotzdem leer statt „alles", falls sich das je
  // ändert: Im Zweifel sieht niemand etwas.
  let standortIds = scope.kind === 'locations' ? scope.ids : []
  let traeger = session.role === 'company'

  /*
   * §302 Die Bereichsleitung.
   *
   * Ein Zugang der Träger-Ebene kann auf einzelne Bereiche eingeschränkt
   * sein — so steht es am Modell `Bereich`: „Bereichsleiter sehen
   * ausschließlich Standorte und Mitarbeiter in ihren Bereichen".
   * `allowedLocationScope` kennt diese Einschränkung
   * nicht — es gibt jedem Zugang der Träger-Ebene ALLE Standorte. Für
   * Dienstpläne ist das ein Schönheitsfehler; hier wäre es ein Leck: Die
   * Bereichsleitung der Pflege sähe die Kinder der Kita nebenan.
   *
   * Deshalb wird die Einschränkung an dieser einen Stelle nachgezogen. Und
   * wer eingeschränkt ist, ist nicht „der Träger": Fristen, Protokoll und
   * Aufräumen gelten für das ganze Haus und bleiben der uneingeschränkten
   * Ebene vorbehalten.
   */
  if (session.role === 'company') {
    const bereichIds = await resolveBereichIds(session)
    if (bereichIds.length > 0) {
      const erlaubt = new Set(await locationIdsForBereiche(bereichIds))
      standortIds = standortIds.filter(id => erlaubt.has(id))
      traeger = false
    }
  }

  return { session, customerId, standortIds, traeger }
}

/**
 * Sperrt, was nur die uneingeschränkte Träger-Ebene darf. Gibt die Antwort
 * zurück, mit der abzuweisen ist — oder `null`.
 */
export function nurTraeger(k: KitaSitzung): NextResponse | null {
  if (k.traeger) return null
  return NextResponse.json({
    error: 'Das ist der Träger-Ebene vorbehalten — ohne Einschränkung auf '
      + 'einzelne Bereiche.',
    code: 'NUR_TRAEGER',
  }, { status: 403 })
}

/**
 * Ein Kind holen — aber nur, wenn es zu diesem Träger gehört und an einem
 * Standort liegt, den diese Sitzung sehen darf.
 *
 * Ein fremdes Kind und ein Kind, das es nicht gibt, sehen von außen gleich
 * aus (404). Sonst ließe sich durchprobieren, welche Kennungen vergeben sind.
 */
export async function kindHolen(k: KitaSitzung, kindId: string) {
  const kind = await prisma.kind.findFirst({
    where: { id: kindId, customerId: k.customerId, locationId: { in: k.standortIds } },
  })
  if (!kind) {
    return NextResponse.json({ error: 'Kind nicht gefunden' }, { status: 404 })
  }
  return kind
}

/**
 * Einen Kontakt holen — über sein Kind. Ein Kontakt hat keinen eigenen
 * Standort; ob diese Sitzung ihn sehen darf, entscheidet das Kind, zu dem er
 * gehört. Fremd und unbekannt sehen gleich aus (404).
 */
export async function kontaktHolen(k: KitaSitzung, id: string) {
  const nichtDa = NextResponse.json({ error: 'Kontakt nicht gefunden' }, { status: 404 })
  const kontakt = await prisma.kindKontakt.findFirst({
    where: { id, customerId: k.customerId },
  })
  if (!kontakt) return nichtDa
  const kind = await kindHolen(k, kontakt.kindId)
  return kind instanceof NextResponse ? nichtDa : kontakt
}

/** Die Gruppen (Einheiten vom Typ „gruppe") eines Standorts. */
export async function gruppenAm(locationId: string): Promise<Einheit[]> {
  return prisma.planningUnit.findMany({
    where: { locationId, type: 'gruppe' },
    select: { id: true, name: true, type: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })
}

/**
 * Die Dienstlage einer Fachkraft in diesem Augenblick.
 *
 * Woher die Angaben kommen:
 *   • der Dienst aus `ScheduleEntry` (die Zeiten am Eintrag gehen vor denen
 *     der Schicht — dieselbe Regel wie beim Einstempeln, §203)
 *   • die Gruppe aus dem Eintrag, sonst die Stammgruppe der Person
 *   • eingestempelt: ein offener `TimeLog`
 *
 * Es gibt keine zweite Berechtigungsliste. Wer heute in Gruppe 3 aushilft,
 * steht im Dienstplan in Gruppe 3 — und sieht deshalb heute Gruppe 3.
 */
export async function dienstlageVon(
  employeeId: string, jetzt: Date = new Date(),
): Promise<{ lage: Dienstlage; locationId: string | null }> {
  const heute = tagIn(jetzt)
  const gesternDatum = tagIn(new Date(jetzt.getTime() - 86400000))

  const [person, eintraege, offen] = await Promise.all([
    prisma.employee.findUnique({
      where: { id: employeeId }, select: { gruppe: true, locationId: true },
    }),
    prisma.scheduleEntry.findMany({
      where: {
        employeeId, date: { in: [heute, gesternDatum] },
        status: { not: 'cancelled' },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.timeLog.findFirst({
      where: { employeeId, clockOut: null }, select: { id: true },
    }),
  ])

  const einheiten = person?.locationId ? await gruppenAm(person.locationId) : []
  const schichtIds = Array.from(new Set(eintraege.map(e => e.shiftId)))
  const schichten = schichtIds.length
    ? await prisma.shift.findMany({
      where: { id: { in: schichtIds } },
      select: { id: true, startTime: true, endTime: true },
    })
    : []

  const alsDienst = (datum: string): Plandienst | null => {
    const e = eintraege.find(x => x.date === datum)
    if (!e) return null
    const s = schichten.find(x => x.id === e.shiftId)
    const von = e.startTime ?? s?.startTime
    const bis = e.endTime ?? s?.endTime
    if (!von || !bis) return null
    // Die Gruppe am Eintrag geht vor; ohne sie gilt die Stammgruppe.
    const gruppe = gruppeAufloesen(e.gruppe, einheiten)
      ?? gruppeAufloesen(person?.gruppe, einheiten)
    return { von, bis, gruppeId: gruppe?.id ?? null }
  }

  return {
    locationId: person?.locationId ?? null,
    lage: {
      heute: alsDienst(heute),
      gestern: alsDienst(gesternDatum),
      eingestempelt: !!offen,
      jetzt: uhrzeitIn(jetzt),
    },
  }
}

/**
 * §306 Die Fachkräfte, für die diese Gruppe JETZT offen ist — im Dienst, in
 * der Dienstzeit, eingestempelt.
 *
 * Dieselbe Entscheidung wie beim Öffnen der Liste (`zugangZurGruppe`), nur
 * von der anderen Seite gefragt: nicht „darf diese Person", sondern „wer
 * darf gerade". Es gibt deshalb keine zweite Regel dafür, wer einen Hinweis
 * aufs Telefon bekommt — es sind genau die, die die Liste öffnen könnten.
 */
export async function fachkraefteImDienst(locationId: string, unitId: string): Promise<string[]> {
  const jetzt = new Date()
  const tage = [tagIn(jetzt), tagIn(new Date(jetzt.getTime() - 86400000))]
  const geplant = await prisma.scheduleEntry.findMany({
    where: { locationId, date: { in: tage }, status: { not: 'cancelled' } },
    select: { employeeId: true },
  })
  const imDienst: string[] = []
  for (const employeeId of Array.from(new Set(geplant.map(e => e.employeeId)))) {
    const { lage } = await dienstlageVon(employeeId, jetzt)
    const z = zugangZurGruppe(lage)
    if (z.offen && z.gruppeId === unitId) imDienst.push(employeeId)
  }
  return imDienst
}

export type Gruppenzugang =
  | { offen: true; unit: Einheit & { locationId: string }; weg: 'dienst' | 'notausgang' | 'leitung' | 'geraet' }
  | { offen: false; antwort: NextResponse }

/**
 * Darf diese Sitzung die Kinder dieser Gruppe sehen?
 *
 *   Fachkraft  → nur die Gruppe ihres heutigen Dienstes, nur in der
 *                Dienstzeit, nur eingestempelt (oder ausdrücklich über den
 *                Notausgang). Eine mitgeschickte `unitId` wird für sie NICHT
 *                beachtet: Welche Gruppe es ist, sagt der Dienstplan, nicht
 *                die Anfrage.
 *   Leitung    → jede Gruppe an ihren Standorten; `unitId` ist Pflicht.
 *   Gerät      → §382 die EINE Gruppe, für die es gekoppelt wurde. Weder der
 *                Dienstplan der Person, die entsperrt hat, noch eine
 *                mitgeschickte `unitId` oder der Notausgang ändern daran
 *                etwas: Am Gerät ersetzt der Ort den Dienstplan.
 */
export async function gruppenzugang(
  k: KitaSitzung,
  opts: {
    unitId?: string | null; notausgang?: boolean
    /** Was sich hier öffnet — für den Satz, warum es zu ist. Ohne Angabe: „Die Gruppenliste". */
    was?: string
  },
): Promise<Gruppenzugang> {
  const zu = (status: number, rumpf: Record<string, unknown>): Gruppenzugang =>
    ({ offen: false, antwort: NextResponse.json(rumpf, { status }) })

  if (k.geraet) {
    const unit = await prisma.planningUnit.findFirst({
      where: { id: k.geraet.unitId, type: 'gruppe', locationId: k.geraet.locationId },
      select: { id: true, name: true, type: true, locationId: true },
    })
    if (!unit) {
      return zu(403, { error: 'Die Gruppe dieses Geräts gibt es nicht mehr.', code: GERAET_CODES.ohneGruppe })
    }
    return { offen: true, unit, weg: 'geraet' }
  }

  if (k.session.role === 'employee') {
    if (!k.session.employeeId) {
      return zu(403, { error: 'Dieser Zugang ist keinem Mitarbeiter zugeordnet.' })
    }
    const { lage } = await dienstlageVon(k.session.employeeId)
    const z = zugangZurGruppe(lage, !!opts.notausgang, opts.was)
    if (!z.offen) {
      return zu(403, {
        error: z.text, grund: z.grund satisfies Schliessgrund,
        notausgangMoeglich: z.notausgangMoeglich,
      })
    }
    const unit = await prisma.planningUnit.findFirst({
      where: { id: z.gruppeId, type: 'gruppe', locationId: { in: k.standortIds } },
      select: { id: true, name: true, type: true, locationId: true },
    })
    if (!unit) return zu(403, { error: 'Die Gruppe deines Dienstes gibt es nicht mehr.' })
    return { offen: true, unit, weg: z.weg }
  }

  if (!opts.unitId) {
    return zu(400, { error: 'Welche Gruppe? (unitId fehlt)' })
  }
  const unit = await prisma.planningUnit.findFirst({
    where: { id: opts.unitId, type: 'gruppe', locationId: { in: k.standortIds } },
    select: { id: true, name: true, type: true, locationId: true },
  })
  if (!unit) return zu(404, { error: 'Gruppe nicht gefunden' })
  return { offen: true, unit, weg: 'leitung' }
}

export type Kindzugang =
  | {
    ok: true
    kind: NonNullable<Awaited<ReturnType<typeof prisma.kind.findFirst>>>
    /** Die Gruppe des Kindes an diesem Tag — oder null, wenn es keine hat. */
    unitId: string | null
    weg: 'dienst' | 'notausgang' | 'leitung' | 'geraet'
  }
  | { ok: false; antwort: NextResponse }

/**
 * Darf diese Sitzung an DIESEM Kind etwas tun?
 *
 *   Leitung    → jedes Kind an ihren Standorten.
 *   Fachkraft  → nur ein Kind, das heute zur Gruppe ihres Dienstes gehört.
 *
 * DIE REIHENFOLGE IST ABSICHT
 * Für die Fachkraft wird ZUERST der Dienst geprüft und erst dann das Kind
 * angefasst. Andersherum ließe sich außerhalb des Dienstes durchprobieren,
 * welche Kennungen es gibt: „nicht gefunden" hieße dann „gibt es nicht",
 * „kein Dienst" hieße „gibt es".
 */
export async function kindImZugriff(
  k: KitaSitzung, kindId: string, tag: string,
  opts: { notausgang?: boolean } = {},
): Promise<Kindzugang> {
  let eigeneGruppe: string | null = null
  let weg: 'dienst' | 'notausgang' | 'leitung' | 'geraet' = 'leitung'

  if (k.session.role === 'employee') {
    const z = await gruppenzugang(k, { notausgang: opts.notausgang })
    if (!z.offen) return { ok: false, antwort: z.antwort }
    eigeneGruppe = z.unit.id
    weg = z.weg
  }

  const kind = await kindHolen(k, kindId)
  if (kind instanceof NextResponse) return { ok: false, antwort: kind }

  const zugehoerig = await prisma.kindGruppe.findMany({
    where: { kindId }, select: { unitId: true, von: true, bis: true },
  })
  const unitId = gruppeAm(zugehoerig, tag)

  if (k.session.role === 'employee' && unitId !== eigeneGruppe) {
    return {
      ok: false,
      antwort: NextResponse.json({
        error: 'Dieses Kind gehört heute nicht zu deiner Gruppe.',
        grund: 'fremde_gruppe',
      }, { status: 403 }),
    }
  }
  return { ok: true, kind, unitId, weg }
}

/**
 * §300 Einen Zugriff festhalten.
 *
 * Entschieden am 07.12.2026: Auch das bloße Öffnen der Liste wird
 * protokolliert. Das Schreiben darf den Aufruf nicht umwerfen — aber es darf
 * auch nicht still ausfallen. Scheitert es, steht es im Serverprotokoll.
 */
export async function zugriffFesthalten(
  k: KitaSitzung,
  art: Zugriffsart,
  bezug: { unitId?: string | null; kindId?: string | null } = {},
): Promise<void> {
  try {
    await prisma.kitaZugriff.create({
      data: {
        customerId: k.customerId, userId: k.session.userId, art,
        unitId: bezug.unitId ?? null, kindId: bezug.kindId ?? null,
        // §382 Am Gruppengerät steht dabei, an welchem — `userId` ist die Fachkraft, die es entsperrt hatte.
        geraetId: k.geraet?.id ?? null,
      },
    })
  } catch (fehler) {
    console.error('[kita] Zugriff konnte nicht protokolliert werden:', fehler)
  }
}
