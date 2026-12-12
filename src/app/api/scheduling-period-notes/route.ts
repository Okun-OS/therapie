import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/session'
import { assertLocationAccess } from '@/lib/scope'

/*
 * §399 Die Notizen zum Planungszeitraum eines Standorts — nur für die, die an diesen Standort dürfen.
 * Hier stand nur die Rolle: Jede Leitung und jede Geschäftsführung konnte die Notizen JEDES Standorts jedes
 * Unternehmens lesen, dort welche anlegen und jede beliebige löschen.
 */
export async function GET(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company'])
  if (session instanceof NextResponse) return session

  const locationId = req.nextUrl.searchParams.get('locationId')
  const weekStart = req.nextUrl.searchParams.get('weekStart')
  if (!locationId || !weekStart) {
    return NextResponse.json({ error: 'locationId und weekStart sind erforderlich' }, { status: 400 })
  }
  const verwehrt = await assertLocationAccess(session, locationId)
  if (verwehrt) return verwehrt

  const notes = await prisma.schedulingPeriodNote.findMany({
    where: { locationId, weekStart },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json({ notes })
}

export async function POST(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company'])
  if (session instanceof NextResponse) return session

  const body = await req.json().catch(() => ({})) as { locationId?: unknown; weekStart?: unknown; note?: unknown }
  const { locationId, weekStart, note } = body
  if (typeof locationId !== 'string' || typeof weekStart !== 'string' || typeof note !== 'string' || !locationId || !weekStart || !note.trim()) {
    return NextResponse.json({ error: 'locationId, weekStart und note sind erforderlich' }, { status: 400 })
  }
  const verwehrt = await assertLocationAccess(session, locationId)
  if (verwehrt) return verwehrt

  const created = await prisma.schedulingPeriodNote.create({
    data: { locationId, weekStart, note: note.trim() },
  })
  return NextResponse.json({ note: created })
}

export async function DELETE(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company'])
  if (session instanceof NextResponse) return session

  const id = req.nextUrl.searchParams.get('id')
  if (!id) {
    return NextResponse.json({ error: 'id ist erforderlich' }, { status: 400 })
  }
  // Eine fremde Notiz und eine, die es nicht gibt, sehen gleich aus. (Vorher: 500, wenn es sie nicht gab.)
  const notiz = await prisma.schedulingPeriodNote.findUnique({ where: { id }, select: { locationId: true } })
  if (!notiz || (await assertLocationAccess(session, notiz.locationId))) {
    return NextResponse.json({ error: 'Notiz nicht gefunden' }, { status: 404 })
  }
  await prisma.schedulingPeriodNote.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
