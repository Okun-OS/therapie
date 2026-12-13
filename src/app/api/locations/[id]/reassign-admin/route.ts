import { NextRequest, NextResponse } from 'next/server'
import { reassignLocationAdmin } from '@/lib/entities'
import { requireRole } from '@/lib/session'
import { prisma } from '@/lib/prisma'
import { assertCustomerAccess } from '@/lib/scope'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = requireRole(req, ['company', 'okun'])
  if (session instanceof NextResponse) return session

  const body = await req.json()
  const { newAdminEmployeeId } = body
  if (!newAdminEmployeeId?.trim()) {
    return NextResponse.json({ error: 'newAdminEmployeeId ist erforderlich' }, { status: 400 })
  }

  /*
   * §399 Der Standort UND die Person müssen zum selben Unternehmen gehören — und, außer für OKUN, zum eigenen.
   * Hier stand nichts davon: Jede Geschäftsführung konnte an JEDEM Standort jedes Unternehmens die Leitung
   * austauschen. Die bisherige wurde dabei zur Beschäftigten zurückgestuft, eine beliebige Person zur Leitung.
   */
  const [standort, person] = await Promise.all([
    prisma.location.findUnique({ where: { id: params.id }, select: { customerId: true } }),
    prisma.employee.findUnique({ where: { id: String(newAdminEmployeeId) }, select: { customerId: true, locationId: true } }),
  ])
  if (!standort || (await assertCustomerAccess(session, standort.customerId))) {
    return NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })
  }
  if (!person || !person.customerId || person.customerId !== standort.customerId) {
    return NextResponse.json({ error: 'Mitarbeiter nicht gefunden' }, { status: 404 })
  }
  // §407 Leitung eines Standorts wird, wer dort arbeitet. Die Seite bietet nur diese Personen an; hier stand
  // die Regel nicht — und das Konto der neuen Leitung zeigt seit §407 auf diesen Standort.
  if (person.locationId !== params.id) {
    return NextResponse.json({ error: 'Die neue Leitung muss an diesem Standort beschäftigt sein.' }, { status: 400 })
  }

  await reassignLocationAdmin(params.id, newAdminEmployeeId)
  return NextResponse.json({ success: true })
}
