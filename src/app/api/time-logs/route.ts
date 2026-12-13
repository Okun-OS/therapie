import { NextRequest, NextResponse } from 'next/server'
import { getTimeLogsByEmployee, getTimeLogsByMonth, addTimeLog } from '@/lib/time-tracking-entities'
import { requireRole } from '@/lib/session'
import { allowedLocationScope, assertEmployeeAccess, assertLocationAccess } from '@/lib/scope'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const session = requireRole(req)
  if (session instanceof NextResponse) return session

  const employeeId = req.nextUrl.searchParams.get('employeeId')
  const year = req.nextUrl.searchParams.get('year')
  const month = req.nextUrl.searchParams.get('month')

  // §81 scope guard
  if (employeeId) {
    const denied = await assertEmployeeAccess(session, employeeId)
    if (denied) return denied
    const logs = year && month
      ? await getTimeLogsByMonth(employeeId, Number(year), Number(month))
      : await getTimeLogsByEmployee(employeeId)
    return NextResponse.json({ logs })
  }
  // §399 Ohne `employeeId` bekam auch eine FACHKRAFT die Zeiten aller Kolleg:innen ihres Standorts. Sie bekommt ihre eigenen.
  if (session.role === 'employee') {
    const logs = session.employeeId ? await getTimeLogsByEmployee(session.employeeId) : []
    return NextResponse.json({ logs })
  }
  const scope = await allowedLocationScope(session)
  const logs = await prisma.timeLog.findMany({
    where: scope.kind === 'all' ? {} : { locationId: { in: scope.ids } },
  })
  return NextResponse.json({ logs })
}

/*
 * §399 Eine Zeit von Hand anlegen — nur für eine Person, an die die Sitzung darf, und an einem ihrer Standorte.
 *
 * Hier stand nach der Anmeldung NICHTS: Jede:r Angemeldete konnte für jede Person jedes Unternehmens eine
 * Kommen-Zeit anlegen — auch eine Fachkraft für ihre Kollegin. (§109 hatte das Stempeln für andere an EINER
 * Stelle unterbunden, `assertEmployeeAccess`; dieser Weg rief sie nicht auf.) Die Stempeluhr geht einen anderen
 * Weg (`/api/time-tracking/…`); keine Seite ruft diesen hier auf.
 */
export async function POST(req: NextRequest) {
  const session = requireRole(req)
  if (session instanceof NextResponse) return session

  const { employeeId, date, clockIn, locationId } = await req.json().catch(() => ({}))
  if (!employeeId || !date || !clockIn || !locationId) {
    return NextResponse.json({ error: 'employeeId, date, clockIn und locationId sind erforderlich' }, { status: 400 })
  }
  const verwehrt = await assertEmployeeAccess(session, String(employeeId))
  if (verwehrt) return verwehrt
  const fremderOrt = await assertLocationAccess(session, String(locationId))
  if (fremderOrt) return fremderOrt

  const log = await addTimeLog({ employeeId, date, clockIn, locationId })
  return NextResponse.json({ log })
}
