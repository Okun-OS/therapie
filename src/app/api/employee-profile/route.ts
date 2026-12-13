import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/session'
import { assertEmployeeAccess, standorteDerSitzung } from '@/lib/scope'

/*
 * §399 Hier stand: ohne `employeeId` ALLE Profile ALLER Unternehmen, mit einer jedes beliebige — für jede:n
 * Angemeldete:n. Und ändern ließ sich das Profil jeder Person jedes Unternehmens. Jetzt: das einer Person nur,
 * wer an sie darf; die Liste nur für die Standorte der Sitzung, und für Beschäftigte nur das eigene.
 */
export async function GET(req: NextRequest) {
  const session = requireRole(req)
  if (session instanceof NextResponse) return session

  const employeeId = req.nextUrl.searchParams.get('employeeId')
  if (employeeId) {
    const verwehrt = await assertEmployeeAccess(session, employeeId)
    if (verwehrt) return verwehrt
    return NextResponse.json({ profiles: await prisma.employeeProfile.findMany({ where: { employeeId } }) })
  }
  if (session.role === 'employee') {
    const profiles = session.employeeId
      ? await prisma.employeeProfile.findMany({ where: { employeeId: session.employeeId } })
      : []
    return NextResponse.json({ profiles })
  }
  const standorte = await standorteDerSitzung(session)
  const personen = standorte === undefined ? undefined
    : (await prisma.employee.findMany({ where: { locationId: { in: standorte } }, select: { id: true } })).map(e => e.id)
  const profiles = await prisma.employeeProfile.findMany({
    where: personen === undefined ? undefined : { employeeId: { in: personen } },
  })
  return NextResponse.json({ profiles })
}

export async function PATCH(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  const { employeeId, isSpringer, qualifications, groupId } = await req.json()
  if (!employeeId) return NextResponse.json({ error: 'employeeId ist erforderlich' }, { status: 400 })
  const verwehrt = await assertEmployeeAccess(session, String(employeeId))
  if (verwehrt) return verwehrt

  const profile = await prisma.employeeProfile.upsert({
    where: { employeeId },
    update: {
      ...(isSpringer !== undefined && { isSpringer }),
      ...(qualifications !== undefined && { qualifications }),
      ...(groupId !== undefined && { groupId }),
    },
    create: {
      employeeId,
      isSpringer: isSpringer ?? false,
      qualifications: qualifications ?? [],
      groupId: groupId ?? null,
    },
  })

  return NextResponse.json({ profile })
}
