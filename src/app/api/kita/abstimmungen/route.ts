import { NextRequest, NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { abstimmungMelden } from '@/lib/kita/elternpost'
import type { Postergebnis } from '@/lib/kita/elternnachricht'
import { getAppOrigin } from '@/lib/app-url'
import { requireKita, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { abstimmungenLesen, abstimmungAnnehmen } from '@/lib/kita/abstimmungsdaten'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/**
 * §348 Die Abstimmungen der Einrichtung.
 *
 *   GET  /api/kita/abstimmungen?locationId=…
 *   POST /api/kita/abstimmungen  { locationId, titel, beschreibung?, unitIds?, bisTag, fragen, trotzdem? }
 *
 * NUR DIE LEITUNG — anders als bei den Terminen (§346), die das Team ohne
 * Dienstbindung liest. Der Unterschied ist, was dahinter steht: An einem
 * Termin hängt kein Kind, an einer Abstimmung die Antworten je Kind. Die
 * Liste hier nennt zwar nur Zahlen, aber sie ist der Eingang zu den
 * Antworten — und für die gilt, was für alle Kinderdaten gilt.
 *
 * Die Liste trägt kein einziges Kind: je Abstimmung, wie viele sie betrifft
 * und für wie viele geantwortet ist. Deshalb steht dieser Abruf nicht im
 * Zugriffsprotokoll; das Öffnen der Antworten steht dort (`[id]/route.ts`).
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

  const [standorte, gruppen, abstimmungen] = await Promise.all([
    prisma.location.findMany({ where: { id: { in: k.standortIds } }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    prisma.planningUnit.findMany({
      where: { locationId: { in: k.standortIds }, type: 'gruppe' },
      select: { id: true, name: true, locationId: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    }),
    abstimmungenLesen({ customerId: k.customerId, locationIds, heute }),
  ])
  return NextResponse.json({ heute, standorte, gruppen, abstimmungen })
}

export async function POST(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const b = await req.json().catch(() => ({})) as Record<string, unknown>

  if (typeof b.locationId !== 'string' || !k.standortIds.includes(b.locationId)) {
    return fehler('Standort nicht gefunden', 404)
  }
  // §354 Der Haken „Eltern eine E-Mail schicken". Geprüft, BEVOR etwas gespeichert wird.
  if (b.benachrichtigen !== undefined && typeof b.benachrichtigen !== 'boolean') {
    return fehler('„Eltern eine E-Mail schicken" ist ja oder nein.')
  }
  const { tag: heute } = jetztImBetrieb()
  const a = await abstimmungAnnehmen(prisma, { customerId: k.customerId, locationId: b.locationId, roh: b, heute })
  if (!a.ok) return fehler(a.text, a.status, a.mehr)

  const abstimmung = await prisma.kitaAbstimmung.create({
    data: {
      customerId: k.customerId, locationId: b.locationId,
      titel: a.wert.titel, beschreibung: a.wert.beschreibung, unitIds: a.wert.unitIds, bisTag: a.wert.bisTag,
      fragen: a.wert.fragen as unknown as Prisma.InputJsonValue,
      angelegtVon: k.session.userId,
    },
    select: { id: true },
  })
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'create', entityType: 'KitaAbstimmung', entityId: abstimmung.id,
    customerId: k.customerId, details: { locationId: b.locationId, bisTag: a.wert.bisTag, fragen: a.wert.fragen.length },
  })
  // §354 Erst gespeichert, dann geschrieben — wie bei den Terminen; ein Versand, der scheitert, nimmt nichts zurück.
  let nachricht: Postergebnis | undefined
  if (b.benachrichtigen === true) {
    nachricht = await abstimmungMelden({
      customerId: k.customerId, abstimmungId: abstimmung.id, heute, basis: getAppOrigin(req),
    }).catch(() => ({ konten: 0, angenommen: 0, gescheitert: true }))
    await logAudit({
      userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
      action: 'notify', entityType: 'KitaAbstimmung', entityId: abstimmung.id,
      customerId: k.customerId, details: { ...nachricht },
    })
  }
  return NextResponse.json({ id: abstimmung.id, ...(nachricht ? { nachricht } : {}) }, { status: 201 })
}
