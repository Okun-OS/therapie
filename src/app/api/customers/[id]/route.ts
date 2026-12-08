import { NextRequest, NextResponse } from 'next/server'
import { updateCustomer, softDeleteCustomer, hardDeleteCustomer } from '@/lib/entities'
import { requireRole } from '@/lib/session'
import { kitaDatenEntfernen } from '@/lib/kita/loeschkonzept'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = requireRole(req, ['okun'])
  if (session instanceof NextResponse) return session

  const updates = await req.json()
  const customer = await updateCustomer(params.id, updates)
  if (!customer) return NextResponse.json({ error: 'Kunde nicht gefunden' }, { status: 404 })
  return NextResponse.json({ customer })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = requireRole(req, ['okun'])
  if (session instanceof NextResponse) return session

  const { mode, confirmName } = await req.json().catch(() => ({ mode: 'soft', confirmName: '' }))

  if (mode === 'hard') {
    if (!confirmName) return NextResponse.json({ error: 'confirmName fehlt' }, { status: 400 })
    /*
     * §302 Die Kinderdaten gehen VOR dem Kunden.
     *
     * Die Tabellen der Kita-Edition hängen an der Kennung des Kunden, nicht
     * an einer Verknüpfung der Datenbank — sie verschwinden nicht von selbst
     * mit ihm. Ohne diese Zeile blieben nach dem Löschen eines Trägers die
     * Namen seiner Kinder liegen, ohne dass sie je wieder jemand öffnen oder
     * aufräumen könnte. In dieser Reihenfolge, damit ein Abbruch dazwischen
     * einen Kunden OHNE Kinderdaten hinterlässt und nicht umgekehrt.
     */
    await kitaDatenEntfernen(params.id)
    const ok = await hardDeleteCustomer(params.id)
    if (!ok) return NextResponse.json({ error: 'Kunde nicht gefunden' }, { status: 404 })
    return NextResponse.json({ deleted: true, mode: 'hard' })
  }

  const ok = await softDeleteCustomer(params.id)
  if (!ok) return NextResponse.json({ error: 'Kunde nicht gefunden' }, { status: 404 })
  return NextResponse.json({ deleted: true, mode: 'soft' })
}
