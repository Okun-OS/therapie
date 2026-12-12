import { NextRequest, NextResponse } from 'next/server'
import { updateWishSubmission } from '@/lib/schedule-entities'
import { requireRole } from '@/lib/session'
import { prisma } from '@/lib/prisma'
import { assertEmployeeAccess } from '@/lib/scope'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = requireRole(req, ['admin', 'company'])
  if (session instanceof NextResponse) return session

  // §112 Ein Wunsch liess sich allein ueber seine ID bescheiden.
  const wunsch = await prisma.wishSubmission.findUnique({
    where: { id: params.id }, select: { employeeId: true },
  })
  if (!wunsch) return NextResponse.json({ error: 'Wunsch nicht gefunden' }, { status: 404 })
  const zugriffVerweigert = await assertEmployeeAccess(session, wunsch.employeeId)
  if (zugriffVerweigert) return zugriffVerweigert

  /*
   * §293 Nur bekannte Werte. Vorher ging der ganze Rumpf an die Datenbank,
   * und der Zwischenschritt vor dem Planen schrieb „approved" in `status` —
   * ein Wert, den die Mitarbeiter-App nicht kennt; sie brach daran ab.
   *
   * Die Entscheidung der Leitung gehört in `entscheidung`, das Ergebnis im
   * Plan in `status`. Was nicht in diese Listen passt, wird abgelehnt statt
   * gespeichert: Ein unbekannter Zustand in der Datenbank wird später von
   * jeder Ansicht anders ausgelegt.
   */
  const updates = await req.json() as Record<string, unknown>
  const erlaubt: Parameters<typeof updateWishSubmission>[1] = {}

  if ('entscheidung' in updates) {
    const e = updates.entscheidung
    if (e !== 'offen' && e !== 'genehmigt' && e !== 'abgelehnt') {
      return NextResponse.json(
        { error: 'entscheidung muss offen, genehmigt oder abgelehnt sein' }, { status: 400 })
    }
    erlaubt.entscheidung = e
  }
  if ('status' in updates) {
    const s = updates.status
    if (s !== 'pending' && s !== 'fulfilled' && s !== 'not_fulfilled') {
      return NextResponse.json(
        { error: 'status muss pending, fulfilled oder not_fulfilled sein' }, { status: 400 })
    }
    erlaubt.status = s
  }
  if (Object.keys(erlaubt).length === 0) {
    return NextResponse.json({ error: 'Nichts zu ändern' }, { status: 400 })
  }

  await updateWishSubmission(params.id, erlaubt)
  return NextResponse.json({ success: true })
}
