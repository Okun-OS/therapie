import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createSubstitutionRequest } from '@/lib/substitution-service'
import { requireRole, resolveCustomerId } from '@/lib/session'
import { locationFilter } from '@/lib/scope'

export async function GET(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  const locationId = req.nextUrl.searchParams.get('locationId')

  // §111 Standortpruefung: Vorher liessen sich die Vertretungsanfragen jedes
  // beliebigen Standorts abrufen.
  if (locationId) {
    const erlaubt = await locationFilter(session, locationId)
    if (erlaubt instanceof NextResponse) return erlaubt
  }

  // If a specific locationId is requested, use it directly
  if (locationId) {
    const requests = await prisma.substitutionRequest.findMany({
      where: { locationId },
      include: { candidates: { orderBy: { matchScore: 'desc' } } },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json({ requests })
  }

  // For company role: scope to all locations belonging to their customer
  if (session.role === 'company') {
    const customerId = await resolveCustomerId(session)
    if (!customerId) {
      return NextResponse.json({ error: 'Kein Mandant zugewiesen' }, { status: 400 })
    }
    const locations = await prisma.location.findMany({
      where: { customerId },
      select: { id: true, name: true },
    })
    const locationIds = locations.map(l => l.id)
    const requests = await prisma.substitutionRequest.findMany({
      where: { locationId: { in: locationIds } },
      include: { candidates: { orderBy: { matchScore: 'desc' } } },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json({ requests, locations })
  }

  /*
   * §399 Die Standortleitung OHNE `locationId`: ihr eigener Standort. Sie fiel hier in den Zweig darunter, über
   * dem „für OKUN: alle" steht — und bekam die Vertretungsanfragen ALLER Unternehmen samt den Namen der
   * Angefragten. Gefunden von `a7-mandantentrennung.mjs`, sobald das Opfer dort eine Zeile hatte.
   */
  if (session.role !== 'okun') {
    const erlaubt = await locationFilter(session, null)
    if (erlaubt instanceof NextResponse) return erlaubt
    const requests = await prisma.substitutionRequest.findMany({
      where: { locationId: { in: erlaubt ?? [] } },
      include: { candidates: { orderBy: { matchScore: 'desc' } } },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json({ requests })
  }

  // For okun: all requests
  const requests = await prisma.substitutionRequest.findMany({
    include: { candidates: { orderBy: { matchScore: 'desc' } } },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({ requests })
}

export async function POST(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company'])
  if (session instanceof NextResponse) return session

  const body = await req.json()
  const { locationId, groupId, date, startTime, endTime, qualification, priority, note, createdBy } = body

  if (!locationId || !date || !startTime || !endTime || !createdBy) {
    return NextResponse.json({ error: 'locationId, date, startTime, endTime und createdBy sind erforderlich' }, { status: 400 })
  }

  // §111 Eine fremde Leitung konnte an diesem Standort Anfragen anlegen.
  const erlaubtPost = await locationFilter(session, locationId)
  if (erlaubtPost instanceof NextResponse) return erlaubtPost

  const request = await createSubstitutionRequest({
    locationId,
    groupId: groupId || undefined,
    date,
    startTime,
    endTime,
    qualification: qualification || undefined,
    priority: priority ?? 'normal',
    note: note || undefined,
    createdBy,
  })

  return NextResponse.json({ request })
}
