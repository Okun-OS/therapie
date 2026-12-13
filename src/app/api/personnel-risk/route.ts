import { NextRequest, NextResponse } from 'next/server'
import { getBurnoutRisks, getFluctuationRisks, getUnderstaffingRisk } from '@/lib/personnel-risk-service'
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
  const [burnout, fluctuation] = await Promise.all([
    getBurnoutRisks(locationId, customerId),
    getFluctuationRisks(locationId, customerId),
  ])
  const understaffing = await getUnderstaffingRisk(locationId, customerId)

  return NextResponse.json({ burnout, fluctuation, understaffing })
}
