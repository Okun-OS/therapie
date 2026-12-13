import { NextRequest, NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, zugriffFesthalten, KITA_LEITUNG, type KitaSitzung } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import {
  abstimmungAnnehmen, abstimmungenSperren, antwortenLesen, fragenAus,
} from '@/lib/kita/abstimmungsdaten'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/**
 * Die Abstimmung holen — aber nur, wenn sie zu diesem Träger gehört und in
 * einem Haus liegt, das diese Sitzung sehen darf. Fremd und unbekannt sehen
 * von außen gleich aus (404), wie bei den Terminen (`terminHolen`).
 */
const wo = (k: KitaSitzung, id: string) => ({ id, customerId: k.customerId, locationId: { in: k.standortIds } })

/**
 * §348 Eine Abstimmung mit ihren Antworten.
 *
 *   GET /api/kita/abstimmungen/<id>
 *
 * Je betroffenem Kind eine Zeile — mit oder ohne Antwort — und die
 * Auszählung je Frage. Das sind Kinderdaten: Der Abruf steht im
 * Zugriffsprotokoll (Art „abstimmung"), wie jede andere Liste mit Kindern.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const a = await prisma.kitaAbstimmung.findFirst({ where: wo(k, params.id) })
  if (!a) return fehler('Abstimmung nicht gefunden', 404)
  const { tag: heute } = jetztImBetrieb()

  const [einheiten, antworten] = await Promise.all([
    a.unitIds.length
      ? prisma.planningUnit.findMany({ where: { id: { in: a.unitIds } }, select: { id: true, name: true } })
      : Promise.resolve([]),
    antwortenLesen(a, heute),
  ])
  await zugriffFesthalten(k, 'abstimmung')
  return NextResponse.json({
    heute,
    abstimmung: {
      id: a.id, locationId: a.locationId, titel: a.titel, beschreibung: a.beschreibung, bisTag: a.bisTag,
      offen: a.bisTag >= heute, ganzesHaus: a.unitIds.length === 0,
      gruppen: a.unitIds.flatMap(id => {
        const u = einheiten.find(e => e.id === id)
        return u ? [{ id: u.id, name: u.name }] : []
      }),
      fragen: fragenAus(a.fragen),
    },
    ...antworten,
  })
}

/**
 * Eine Abstimmung ändern.
 *
 *   PATCH /api/kita/abstimmungen/<id>  { titel, beschreibung?, unitIds?, bisTag, fragen, trotzdem? }
 *
 * Die Maske schickt alles, und alles wird geprüft wie beim Anlegen — dieselbe
 * Funktion. Ab der ersten Antwort stehen Fragen und Gruppen fest (409,
 * `hat_antworten`); ob es eine gibt, wird UNTER DER SPERRE gezählt, in
 * derselben Transaktion wie das Speichern — sonst entstünde zwischen Zählen
 * und Speichern die Antwort, die dann an den alten Fragen geprüft unter den
 * neuen läge.
 *
 * DAS HAUS BLEIBT. `locationId` in der Anfrage wird nicht gelesen.
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const { id } = params
  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const { tag: heute } = jetztImBetrieb()

  const erg = await prisma.$transaction(async db => {
    await abstimmungenSperren(db, k.customerId)
    const a = await db.kitaAbstimmung.findFirst({ where: wo(k, id) })
    if (!a) return { ok: false as const, status: 404, text: 'Abstimmung nicht gefunden' }
    const antworten = await db.kindAbstimmungsantwort.count({ where: { abstimmungId: id } })
    const p = await abstimmungAnnehmen(db, {
      customerId: k.customerId, locationId: a.locationId, roh: b, heute,
      bisher: { bisTag: a.bisTag, unitIds: a.unitIds, fragen: a.fragen, antworten },
    })
    if (!p.ok) return p
    await db.kitaAbstimmung.update({
      where: { id },
      data: {
        titel: p.wert.titel, beschreibung: p.wert.beschreibung, unitIds: p.wert.unitIds, bisTag: p.wert.bisTag,
        fragen: p.wert.fragen as unknown as Prisma.InputJsonValue,
        geaendertVon: k.session.userId,
      },
    })
    return { ok: true as const, bisTag: p.wert.bisTag }
  })
  if (!erg.ok) return fehler(erg.text, erg.status, 'mehr' in erg ? erg.mehr : undefined)

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KitaAbstimmung', entityId: id,
    customerId: k.customerId, details: { bisTag: erg.bisTag },
  })
  return NextResponse.json({ ok: true })
}

/**
 * Eine Abstimmung löschen — mit allen Antworten.
 *
 * Erst die Antworten, dann die Abstimmung, unter der Sperre: Eine Antwort,
 * die in diesem Augenblick unterwegs ist, wartet — und findet danach keine
 * Abstimmung mehr vor.
 */
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const { id } = params

  const erg = await prisma.$transaction(async db => {
    await abstimmungenSperren(db, k.customerId)
    const a = await db.kitaAbstimmung.findFirst({ where: wo(k, id), select: { locationId: true, bisTag: true } })
    if (!a) return null
    const antworten = (await db.kindAbstimmungsantwort.deleteMany({ where: { abstimmungId: id } })).count
    await db.kitaAbstimmung.delete({ where: { id } })
    return { ...a, antworten }
  })
  if (!erg) return fehler('Abstimmung nicht gefunden', 404)

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'delete', entityType: 'KitaAbstimmung', entityId: id,
    customerId: k.customerId, details: { locationId: erg.locationId, bisTag: erg.bisTag, antworten: erg.antworten },
  })
  return NextResponse.json({ ok: true, antworten: erg.antworten })
}
