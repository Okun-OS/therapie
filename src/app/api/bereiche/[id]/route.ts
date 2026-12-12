import { NextRequest, NextResponse } from 'next/server'
import { updateBereich, deleteBereich } from '@/lib/entities'
import { requireRole, type SessionPayload } from '@/lib/session'
import { prisma } from '@/lib/prisma'
import { assertCustomerAccess } from '@/lib/scope'

export const dynamic = 'force-dynamic'

/**
 * §399 Nur ein Bereich des EIGENEN Unternehmens. Hier stand nur die Rolle: Die Geschäftsführung eines Unternehmens
 * konnte die Bereiche eines fremden umbenennen und löschen (beim Löschen verlieren dessen Standorte ihre
 * Zuordnung). Fremd und unbekannt sehen gleich aus.
 */
async function fremd(session: SessionPayload, id: string): Promise<NextResponse | null> {
  const bereich = await prisma.bereich.findUnique({ where: { id }, select: { customerId: true } })
  if (!bereich || (await assertCustomerAccess(session, bereich.customerId))) {
    return NextResponse.json({ error: 'Bereich nicht gefunden' }, { status: 404 })
  }
  return null
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = requireRole(req, ['company', 'okun'])
  if (session instanceof NextResponse) return session

  const verwehrt = await fremd(session, params.id)
  if (verwehrt) return verwehrt

  const { name, description } = await req.json()
  const updates: { name?: string; description?: string } = {}
  if (name !== undefined) updates.name = name.trim()
  if (description !== undefined) updates.description = description?.trim() || undefined

  const bereich = await updateBereich(params.id, updates)
  if (!bereich) return NextResponse.json({ error: 'Bereich nicht gefunden' }, { status: 404 })
  return NextResponse.json({ bereich })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = requireRole(req, ['company', 'okun'])
  if (session instanceof NextResponse) return session

  const verwehrt = await fremd(session, params.id)
  if (verwehrt) return verwehrt

  const ok = await deleteBereich(params.id)
  if (!ok) return NextResponse.json({ error: 'Bereich nicht gefunden' }, { status: 404 })
  return NextResponse.json({ deleted: true })
}
