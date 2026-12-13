import { NextRequest, NextResponse } from 'next/server'
import { getWishSubmissionsByEmployee, getWishSubmissionsByLocation, addWishSubmission } from '@/lib/schedule-entities'
import { requireRole } from '@/lib/session'
import { locationFilter, assertEmployeeAccess } from '@/lib/scope'
import { prisma } from '@/lib/prisma'
import { wunschspanneFehler } from '@/lib/wunschtage'

export async function GET(req: NextRequest) {
  const session = requireRole(req)
  if (session instanceof NextResponse) return session

  const employeeId = req.nextUrl.searchParams.get('employeeId')
  const locationId = req.nextUrl.searchParams.get('locationId')
  if (!employeeId && !locationId) {
    return NextResponse.json({ error: 'employeeId oder locationId ist erforderlich' }, { status: 400 })
  }

  // §112 Vorher liessen sich die Dienstwuensche jeder Person und jedes
  // Standorts einsehen.
  if (employeeId) {
    const verweigert = await assertEmployeeAccess(session, employeeId)
    if (verweigert) return verweigert
  } else {
    const erlaubt = await locationFilter(session, locationId!)
    if (erlaubt instanceof NextResponse) return erlaubt
  }

  const wishes = employeeId ? await getWishSubmissionsByEmployee(employeeId) : await getWishSubmissionsByLocation(locationId!)
  return NextResponse.json({ wishes })
}

export async function POST(req: NextRequest) {
  const session = requireRole(req)
  if (session instanceof NextResponse) return session

  const body = await req.json()
  const { employeeId, employeeName, locationId, date, dateTo, preferredShiftType, reason, importance } = body
  if (!employeeId || !locationId || !date || !preferredShiftType || !importance) {
    return NextResponse.json({ error: 'Erforderliche Felder fehlen' }, { status: 400 })
  }

  /*
   * §293 Der Zeitraum wird HIER geprüft und nicht nur in der App.
   *
   * Nicht aus Misstrauen gegen die App, sondern weil ein umgekehrter oder
   * unlesbarer Zeitraum sonst in der Datenbank steht und von dort aus jede
   * Ansicht und jede Planung begleitet. Der Grund kommt im Klartext zurück:
   * „ungültig" lässt den Mitarbeiter raten, was er falsch gemacht hat.
   */
  const spannenFehler = wunschspanneFehler(date, dateTo)
  if (spannenFehler) {
    return NextResponse.json({ error: spannenFehler }, { status: 400 })
  }

  // §112 Ein Dienstwunsch liess sich auf fremden Namen eintragen.
  const zugriffVerweigert = await assertEmployeeAccess(session, employeeId)
  if (zugriffVerweigert) return zugriffVerweigert

  // Enforce request deadline if one is set for this location
  const policy = await prisma.planningPolicy.findUnique({ where: { locationId } })
  if (policy?.requestDeadline && new Date() > policy.requestDeadline) {
    return NextResponse.json({
      error: `Einreichungsfrist abgelaufen. Wünsche konnten nur bis ${policy.requestDeadline.toLocaleDateString('de-DE')} eingereicht werden.`,
    }, { status: 403 })
  }

  const wish = await addWishSubmission({
    employeeId, employeeName, locationId, date,
    // §293 Ein Zeitraum, der genauso lang ist wie ein Tag, ist ein Tag.
    dateTo: dateTo && dateTo > date ? dateTo : null,
    preferredShiftType, reason, importance,
  })
  return NextResponse.json({ wish })
}
