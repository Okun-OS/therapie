import { NextRequest, NextResponse } from 'next/server'
import { requireRole, resolveCustomerId } from '@/lib/session'
import { prisma } from '@/lib/prisma'
import { assertEmployeeAccess, standorteDerSitzung } from '@/lib/scope'

/*
 * §399 ANTRÄGE DER BESCHÄFTIGTEN — WER WELCHE SIEHT UND STELLT.
 *
 * Hier wurde nur nach dem Unternehmen gefragt. Innerhalb eines Unternehmens hieß das: Jede Fachkraft las die
 * Anträge aller Kolleg:innen aller Häuser samt Begründung, konnte in fremdem Namen Anträge stellen und jeden
 * offenen Antrag löschen; jede Leitung entschied über die Anträge des Nachbarhauses.
 *
 *   Fachkraft          ihre eigenen.
 *   Standortleitung    die ihres Standorts.
 *   Geschäftsführung   die ihres Unternehmens.
 */

// GET /api/employee-requests?employeeId=xxx&locationId=xxx&status=pending
export async function GET(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'employee'])
  if (session instanceof NextResponse) return session

  const customerId = await resolveCustomerId(session)
  if (!customerId) {
    return NextResponse.json({ error: 'Kein Mandant zugeordnet' }, { status: 403 })
  }

  const params = req.nextUrl.searchParams
  const employeeId = params.get('employeeId')
  const locationId = params.get('locationId')
  const status = params.get('status')

  let eigenes: Record<string, unknown>
  if (session.role === 'employee') {
    if (employeeId && employeeId !== session.employeeId) {
      return NextResponse.json({ error: 'Kein Zugriff auf Daten anderer Personen' }, { status: 403 })
    }
    eigenes = { employeeId: session.employeeId ?? '—' }
  } else {
    const standorte = await standorteDerSitzung(session)
    if (locationId && standorte !== undefined && !standorte.includes(locationId)) {
      return NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })
    }
    eigenes = {
      // Die Standortleitung: nur ihr Standort. (Die Geschäftsführung grenzt schon das Unternehmen ein.)
      ...(session.role === 'admin' && standorte !== undefined && { locationId: { in: standorte } }),
      ...(locationId && { locationId }),
      ...(employeeId && { employeeId }),
    }
  }
  const requests = await prisma.employeeRequest.findMany({
    where: {
      customerId,
      ...eigenes,
      ...(status && { status }),
    },
    orderBy: { submittedAt: 'desc' },
  })

  return NextResponse.json({ requests })
}

// POST /api/employee-requests
export async function POST(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'employee'])
  if (session instanceof NextResponse) return session

  const customerId = await resolveCustomerId(session)
  if (!customerId) {
    return NextResponse.json({ error: 'Kein Mandant zugeordnet' }, { status: 403 })
  }

  const body = await req.json()
  const { employeeId, locationId, type, priority, date, dateFrom, dateTo, shiftId, reason } = body

  if (!employeeId || !locationId || !type) {
    return NextResponse.json({ error: 'employeeId, locationId und type sind erforderlich' }, { status: 400 })
  }

  // Für wen? Für sich selbst — oder, als Leitung, für jemanden, an den man darf. Der Standort ist der der Person.
  const verwehrt = await assertEmployeeAccess(session, String(employeeId))
  if (verwehrt) return verwehrt
  const person = await prisma.employee.findUnique({ where: { id: String(employeeId) }, select: { customerId: true, locationId: true } })
  if (!person || person.customerId !== customerId || person.locationId !== locationId) {
    return NextResponse.json({ error: 'Die Person gehört nicht zu diesem Standort.' }, { status: 400 })
  }

  const validTypes = ['shift_wish', 'day_off_wish', 'vacation', 'absence', 'overtime_reduce', 'overtime_compensate']
  if (!validTypes.includes(type)) {
    return NextResponse.json({ error: `Unbekannter Antragstyp: ${type}` }, { status: 400 })
  }

  const request = await prisma.employeeRequest.create({
    data: {
      employeeId,
      locationId,
      customerId,
      type,
      priority: priority ?? 'normal',
      date: date ?? null,
      dateFrom: dateFrom ?? null,
      dateTo: dateTo ?? null,
      shiftId: shiftId ?? null,
      reason: reason ?? null,
    },
  })

  return NextResponse.json({ request }, { status: 201 })
}
