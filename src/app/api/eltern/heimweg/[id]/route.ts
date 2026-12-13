import { NextRequest, NextResponse } from 'next/server'
import { logAudit } from '@/lib/audit'
import { requireEltern } from '@/lib/kita/elternzugang'
import { erklaerungZurueckziehen } from '@/lib/kita/erklaerungsdaten'

export const dynamic = 'force-dynamic'

/**
 * §356 Die eigene, noch offene Erklärung zurückziehen.
 *
 *   PATCH { aktion: 'zurueckziehen' }
 *
 * OHNE Kennwort — wie das Zurücknehmen einer Abholberechtigung (§308): Danach
 * wartet nichts mehr auf die Einrichtung, und es gilt weiter, was in der Akte
 * steht. Wer das Kennwort gerade nicht weiß, soll daran nicht scheitern.
 *
 * Niemand wird benachrichtigt: Für das Kind ändert sich nichts. (Was beim
 * Einreichen sofort entfallen ist, hatte seine Nachricht schon — und kommt
 * mit dem Zurückziehen nicht zurück.)
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  if (b.aktion !== 'zurueckziehen') {
    return NextResponse.json({ error: 'Unbekannte Aktion.' }, { status: 400 })
  }
  const ergebnis = await erklaerungZurueckziehen({
    customerId: e.customerId, id: params.id, userId: e.session.userId, kindIds: e.kinder.map(k => k.kindId),
  })
  if (!ergebnis.ok) {
    return NextResponse.json({ error: ergebnis.text, grund: ergebnis.grund }, { status: ergebnis.status })
  }
  await logAudit({
    userId: e.session.userId, userEmail: e.session.email, userRole: e.session.role,
    action: 'update', entityType: 'KindErklaerung', entityId: params.id, customerId: e.customerId,
    details: { status: 'zurueckgezogen' },
  })
  return NextResponse.json({ ok: true })
}
