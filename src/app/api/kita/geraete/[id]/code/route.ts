import { NextRequest, NextResponse } from 'next/server'
import { logAudit } from '@/lib/audit'
import { requireKita, KITA_LEITUNG } from '@/lib/kita/zugang'
import { CODE_MINUTEN, codeZeigen } from '@/lib/kita/geraet'
import { codeErneuern } from '@/lib/kita/geraetedaten'

export const dynamic = 'force-dynamic'

/**
 * §382 Einen neuen Code für ein Gruppengerät holen.
 *
 *   POST /api/kita/geraete/[id]/code
 *
 * Für ein Gerät, dessen Code abgelaufen ist — oder um das Tablet zu
 * ersetzen. Ein neuer Code meldet das bisherige Tablet AB: Es gibt zu einem
 * Gerät immer nur eines, und ein verlorenes ist mit diesem einen Aufruf
 * draußen.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const e = await codeErneuern(
    { customerId: k.customerId, standortIds: k.standortIds }, params.id)
  if (!e.ok) return NextResponse.json({ error: e.error }, { status: e.status })

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KitaGeraet', entityId: params.id, customerId: k.customerId,
    details: { neuerCode: true },
  })
  return NextResponse.json({ geraet: e.geraet, code: codeZeigen(e.code), codeMinuten: CODE_MINUTEN })
}
