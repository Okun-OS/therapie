import { NextRequest, NextResponse } from 'next/server'
import { logAudit } from '@/lib/audit'
import { requireKita, KITA_LEITUNG } from '@/lib/kita/zugang'
import { geraetAusschalten } from '@/lib/kita/geraetedaten'

export const dynamic = 'force-dynamic'

/**
 * §382 Ein Gruppengerät ausschalten.
 *
 *   DELETE /api/kita/geraete/[id]
 *
 * Das Tablet ist damit sofort abgemeldet — sein Keks passt zu nichts mehr.
 * Die Zeile bleibt stehen, solange das Zugriffsprotokoll sie nennt
 * (`geraetAusschalten`). Ein fremdes Gerät und eines, das es nicht gibt,
 * sehen gleich aus (404).
 */
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const weg = await geraetAusschalten(
    { customerId: k.customerId, standortIds: k.standortIds }, params.id)
  if (!weg) return NextResponse.json({ error: 'Gerät nicht gefunden' }, { status: 404 })

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'delete', entityType: 'KitaGeraet', entityId: params.id, customerId: k.customerId,
  })
  return NextResponse.json({ ok: true })
}
