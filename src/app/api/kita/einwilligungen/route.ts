import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { themaAnlegen, themenLesen, zahlenJeThema } from '@/lib/kita/einwilligungsdaten'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/**
 * §366 Die Themen, zu denen die Einrichtung die Einwilligung der Eltern einholt.
 *
 *   GET  /api/kita/einwilligungen[?locationId=…]   die Themen der Häuser, mit Zahlen je Stand
 *   POST /api/kita/einwilligungen                  { locationId, titel, text, fuerGruppe?, trotzdem? }
 *
 * Nur Leitung und Träger. Die Liste nennt ZAHLEN (wie viele Kinder
 * eingewilligt haben), keine Namen — die Namen stehen hinter
 * `GET /api/kita/einwilligungen/<id>`, und jener Abruf wird festgehalten.
 *
 * Ein Ja kann hier niemand eintragen (`einwilligung.ts`, §3): Die
 * Einrichtung fragt, antworten können nur Sorgeberechtigte.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const { tag: heute } = jetztImBetrieb()

  let locationIds = k.standortIds
  const gefragt = new URL(req.url).searchParams.get('locationId')
  if (gefragt) {
    // Ein fremdes Haus und eines, das es nicht gibt, sehen gleich aus.
    if (!k.standortIds.includes(gefragt)) return fehler('Standort nicht gefunden', 404)
    locationIds = [gefragt]
  }
  const [standorte, themen] = await Promise.all([
    prisma.location.findMany({ where: { id: { in: k.standortIds } }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    themenLesen(k.customerId, locationIds),
  ])
  const zahlen = await zahlenJeThema(k.customerId, themen, heute)
  return NextResponse.json({
    heute, standorte,
    // Ein beendetes Thema hat keine Zahlen: Darauf stützt sich niemand mehr (§5).
    themen: themen.map(t => ({ ...t, zahlen: zahlen.get(t.id) ?? null })),
  })
}

export async function POST(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  if (typeof b.locationId !== 'string' || !k.standortIds.includes(b.locationId)) {
    return fehler('Standort nicht gefunden', 404)
  }
  const { tag: heute } = jetztImBetrieb()
  const a = await themaAnlegen({
    customerId: k.customerId, locationId: b.locationId, userId: k.session.userId, roh: b, heute,
  })
  if (!a.ok) return fehler(a.text, a.status, { grund: a.grund, ...a.mehr })

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'create', entityType: 'KitaEinwilligungsthema', entityId: a.id, customerId: k.customerId,
    // Der Titel steht im Protokoll — er ist eine Einstellung der Einrichtung, kein Datum eines Kindes.
    details: { locationId: b.locationId, titel: a.wert.titel, fuerGruppe: a.wert.fuerGruppe },
  })
  return NextResponse.json({ id: a.id }, { status: 201 })
}
