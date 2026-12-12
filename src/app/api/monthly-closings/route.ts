import { NextRequest, NextResponse } from 'next/server'
import { getMonthlyClosingsByLocation, getMonthlyClosingsByEmployee } from '@/lib/time-tracking-entities'
import { requireRole } from '@/lib/session'
import { assertEmployeeAccess, locationFilter } from '@/lib/scope'

export async function GET(req: NextRequest) {
  const session = requireRole(req)
  if (session instanceof NextResponse) return session

  const locationId = req.nextUrl.searchParams.get('locationId')
  const employeeId = req.nextUrl.searchParams.get('employeeId')

  /*
   * §399 Eine FACHKRAFT bekommt ihre eigenen — was immer in der Anfrage steht. Mit `locationId` kam für sie die
   * Liste des ganzen Standorts: die Monatsabschlüsse und Überstundenanträge aller Kolleg:innen, mit Krankentagen
   * und Begründungen. (Ihr Standort ist „ihr Bereich", und danach allein wurde gefragt.)
   */
  if (session.role === 'employee') {
    if (employeeId && employeeId !== session.employeeId) {
      return NextResponse.json({ error: 'Kein Zugriff auf Daten anderer Personen' }, { status: 403 })
    }
    const closings = session.employeeId ? await getMonthlyClosingsByEmployee(session.employeeId) : []
    return NextResponse.json({ closings })
  }

  // §109 Vorher konnte jeder Angemeldete die Abschluesse jedes Standorts lesen.
  if (locationId) {
    const erlaubt = await locationFilter(session, locationId)
    if (erlaubt instanceof NextResponse) return erlaubt
  } else if (employeeId) {
    const verweigert = await assertEmployeeAccess(session, employeeId)
    if (verweigert) return verweigert
  }
  if (!locationId && !employeeId) {
    return NextResponse.json({ error: 'locationId oder employeeId ist erforderlich' }, { status: 400 })
  }

  const closings = locationId ? await getMonthlyClosingsByLocation(locationId) : await getMonthlyClosingsByEmployee(employeeId!)
  return NextResponse.json({ closings })
}
