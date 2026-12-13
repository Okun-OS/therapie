import { NextRequest, NextResponse } from 'next/server'
import { getLeaderboardByLocation, getOrganizationLeaderboard } from '@/lib/workforce-score-service'
import { requireRole, resolveCustomerId } from '@/lib/session'
import { assertLocationAccess } from '@/lib/scope'

export async function GET(req: NextRequest) {
  const session = requireRole(req)
  if (session instanceof NextResponse) return session

  const scope = req.nextUrl.searchParams.get('scope')
  const locationId = req.nextUrl.searchParams.get('locationId')

  if (scope === 'organization') {
    const customerId = session.role === 'okun' ? undefined : await resolveCustomerId(session)
    if (session.role !== 'okun' && !customerId) {
      return NextResponse.json({ leaderboard: [] })
    }
    const leaderboard = await getOrganizationLeaderboard(customerId)
    return NextResponse.json({ leaderboard })
  }

  if (!locationId) return NextResponse.json({ error: 'locationId ist erforderlich' }, { status: 400 })
  // §399 Nur ein Standort der Sitzung. Hier stand nichts: Mit der Kennung eines fremden Standorts kam dessen
  // Rangliste — Namen und Punkte der Beschäftigten eines anderen Unternehmens.
  const verwehrt = await assertLocationAccess(session, locationId)
  if (verwehrt) return verwehrt
  const leaderboard = await getLeaderboardByLocation(locationId)
  return NextResponse.json({ leaderboard })
}
