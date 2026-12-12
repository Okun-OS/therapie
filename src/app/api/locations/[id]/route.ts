import { NextRequest, NextResponse } from 'next/server'
import { getLocationById, updateLocation, deleteLocation } from '@/lib/entities'
import { requireRole } from '@/lib/session'
import { prisma } from '@/lib/prisma'
import { assertCustomerAccess } from '@/lib/scope'

/*
 * §399 EIN STANDORT — NUR DER DES EIGENEN UNTERNEHMENS.
 *
 * WAS HIER STAND, UND WARUM ES FALSCH WAR
 * Lesen durfte jede:r Angemeldete jeden Standort jedes Unternehmens; ändern durfte ihn jede Geschäftsführung —
 * auch den eines FREMDEN Unternehmens, und zwar mit allem, was in der Anfrage stand: Der Rumpf ging ungefiltert
 * an die Datenbank. Damit ließ sich ein fremder Standort umbenennen, dem eigenen Unternehmen zuschlagen
 * (`customerId`) oder die Freischaltung der Dienstplanung setzen, die OKUN vergibt (`dienstplanungFrei`).
 * Gefunden bei der Durchsicht nach der Kita-Edition, als ich hier wegen §350 las.
 *
 * WAS JETZT GILT
 * Lesen: Beschäftigte des Unternehmens, zu dem der Standort gehört (sein Name und seine Anschrift sind dort kein
 * Geheimnis). Ändern: die Geschäftsführung dieses Unternehmens, und nur die Angaben zur Anschrift und den
 * Bereich; alles andere setzt OKUN. Fremd und unbekannt sehen gleich aus (404).
 */
const DARF_DIE_GESCHAEFTSFUEHRUNG = ['name', 'address', 'city', 'state', 'zip', 'street', 'houseNumber', 'country', 'bundesland', 'bereichId'] as const

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = requireRole(req)
  if (session instanceof NextResponse) return session

  const location = await getLocationById(params.id)
  const verwehrt = await assertCustomerAccess(session, location?.customerId)
  if (!location || verwehrt) return NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })
  return NextResponse.json({ location })
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = requireRole(req, ['company', 'okun'])
  if (session instanceof NextResponse) return session

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Es fehlt, was geändert werden soll.' }, { status: 400 })
  }
  let updates: Record<string, unknown> = body
  if (session.role !== 'okun') {
    const bisher = await getLocationById(params.id)
    if (!bisher || (await assertCustomerAccess(session, bisher.customerId))) {
      return NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })
    }
    updates = Object.fromEntries(DARF_DIE_GESCHAEFTSFUEHRUNG.filter(f => f in body).map(f => [f, body[f]]))
    // Der Bereich muss einer des eigenen Unternehmens sein — oder keiner.
    if (typeof updates.bereichId === 'string') {
      const bereich = await prisma.bereich.findUnique({ where: { id: updates.bereichId }, select: { customerId: true } })
      if (!bereich || bereich.customerId !== bisher.customerId) {
        return NextResponse.json({ error: 'Bereich nicht gefunden' }, { status: 404 })
      }
    }
  }
  const location = await updateLocation(params.id, updates)
  if (!location) return NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })
  return NextResponse.json({ location })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = requireRole(req, ['okun'])
  if (session instanceof NextResponse) return session

  try {
    const deleted = await deleteLocation(params.id)
    if (!deleted) return NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })

    await prisma.adminAuditLog.create({
      data: {
        id: crypto.randomUUID(),
        action: 'DELETE_LOCATION',
        entityType: 'Location',
        entityId: params.id,
        entityName: deleted.name,
        actorId: session.userId,
        actorName: session.name ?? session.email,
      },
    })

    return NextResponse.json({ deleted: true })
  } catch (err: unknown) {
    console.error('locations DELETE', err)
    const message = err instanceof Error ? err.message : 'Unbekannter Fehler'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
