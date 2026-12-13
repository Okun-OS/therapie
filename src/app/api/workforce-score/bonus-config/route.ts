import { NextRequest, NextResponse } from 'next/server'
import { getAllLevelBonusConfigs, setLevelBonusText } from '@/lib/workforce-score-service'
import { LEVEL_ORDER, type WorkforceLevel } from '@/lib/workforce-score-constants'
import { requireRole, resolveCustomerId } from '@/lib/session'

export const dynamic = 'force-dynamic'

/*
 * §399 Die Texte zu den Stufen — je Unternehmen.
 *
 * Hier schrieb jede Geschäftsführung in EINE Liste für alle Unternehmen (`setLevelBonusText(level, text)`), und
 * alle lasen sie: Was ein Unternehmen seinen Leuten zu „Gold" versprach, stand bei den Beschäftigten jedes
 * anderen. Jetzt liest und schreibt jede:r die Texte des eigenen Unternehmens; der Betreiber pflegt die Vorgabe,
 * die gilt, wo ein Unternehmen nichts Eigenes gesetzt hat.
 */
export async function GET(req: NextRequest) {
  const session = requireRole(req)
  if (session instanceof NextResponse) return session

  const customerId = session.role === 'okun' ? undefined : await resolveCustomerId(session)
  if (session.role !== 'okun' && !customerId) return NextResponse.json({ configs: [] })
  const configs = await getAllLevelBonusConfigs(customerId)
  return NextResponse.json({ configs })
}

export async function PATCH(req: NextRequest) {
  const session = requireRole(req, ['company', 'okun'])
  if (session instanceof NextResponse) return session

  const { level, bonusText } = await req.json().catch(() => ({}))
  if (!LEVEL_ORDER.includes(level)) {
    return NextResponse.json({ error: 'Ungültiges Level' }, { status: 400 })
  }
  if (bonusText !== undefined && bonusText !== null && typeof bonusText !== 'string') {
    return NextResponse.json({ error: 'Der Text hat nicht die erwartete Form.' }, { status: 400 })
  }

  const customerId = session.role === 'okun' ? undefined : await resolveCustomerId(session)
  if (session.role !== 'okun' && !customerId) {
    return NextResponse.json({ error: 'Kein Unternehmen zugeordnet' }, { status: 403 })
  }
  const config = await setLevelBonusText(level as WorkforceLevel, (bonusText ?? '').slice(0, 2000), customerId)
  return NextResponse.json({ config })
}
