import { NextRequest, NextResponse } from 'next/server'
import {
  getAbsenceInsights,
  getPunctualityInsights,
  getSubstitutionInsights,
  getWorkloadInsights,
} from '@/lib/workforce-insights-service'
import { requireRole, resolveCustomerId } from '@/lib/session'
import { auswertungsStandort } from '@/lib/scope'

export async function GET(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company'])
  if (session instanceof NextResponse) return session

  // §399 Für welchen Standort gefragt werden darf, entscheidet die Sitzung — nicht die Anfrage (`auswertungsStandort`).
  const p = req.nextUrl.searchParams
  const bereich = await auswertungsStandort(session, { scope: p.get('scope'), locationId: p.get('locationId') })
  if (bereich instanceof NextResponse) return bereich
  const locationId = bereich.locationId

  const customerId = await resolveCustomerId(session)
  const [punctuality, substitutions, absence, workload] = await Promise.all([
    getPunctualityInsights(locationId, customerId),
    getSubstitutionInsights(locationId, customerId),
    Promise.resolve(getAbsenceInsights(locationId, customerId)),
    getWorkloadInsights(locationId, customerId),
  ])

  return NextResponse.json({ punctuality, substitutions, absence, workload })
}
