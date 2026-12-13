import { NextRequest, NextResponse } from 'next/server'
import { updateCustomer, softDeleteCustomer } from '@/lib/entities'
import { requireRole } from '@/lib/session'
import { prisma } from '@/lib/prisma'
import { unternehmenRestlosLoeschen } from '@/lib/unternehmen-loeschen'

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
    const kunde = await prisma.customer.findUnique({ where: { id: params.id }, select: { name: true } })
    if (!kunde) return NextResponse.json({ error: 'Kunde nicht gefunden' }, { status: 404 })
    /*
     * §412 Der eingegebene Name muss der des Unternehmens SEIN. Hier stand nur „er darf nicht leer sein" — den
     * Vergleich machte allein die Maske. Wer die Schnittstelle selbst aufrief, löschte mit jedem beliebigen Wort.
     */
    if (String(confirmName).trim() !== kunde.name.trim()) {
      return NextResponse.json({ error: 'Der eingegebene Name stimmt nicht mit dem des Unternehmens überein.' }, { status: 400 })
    }
    /*
     * §412 (§405) MIT ALLEM. Hier standen `kitaDatenEntfernen` (§302) und `hardDeleteCustomer`: die Kinderdaten
     * und die Zeile des Unternehmens. 79 weitere Tabellen tragen das Unternehmen als bloße Kennung — Konten,
     * Beschäftigte, Standorte, Zeiten, Abrechnungen, Chat, Dateien blieben stehen, und die Konten konnten sich
     * weiter anmelden. Was jetzt in welcher Reihenfolge geht und was mit Absicht bleibt, steht in
     * `src/lib/unternehmen-loeschen.ts`. Die Kinderdaten gehen dort weiterhin ZUERST (§302): Ein Abbruch
     * dazwischen hinterlässt ein Unternehmen ohne Kinderdaten und nicht umgekehrt.
     */
    const entfernt = await unternehmenRestlosLoeschen(params.id)
    if (!entfernt) return NextResponse.json({ error: 'Kunde nicht gefunden' }, { status: 404 })
    // Im Protokoll des Betreibers steht, DASS gelöscht wurde, von wem und wie viel — das bleibt.
    await prisma.adminAuditLog.create({
      data: {
        id: crypto.randomUUID(),
        action: 'DELETE_CUSTOMER',
        entityType: 'Customer',
        entityId: params.id,
        entityName: kunde.name,
        actorId: session.userId,
        actorName: session.name ?? session.email,
        details: `Endgültig gelöscht: ${entfernt.reduce((s, e) => s + e.zahl, 0)} Zeilen in ${entfernt.length} Tabellen`,
      },
    })
    return NextResponse.json({ deleted: true, mode: 'hard', entfernt })
  }

  const ok = await softDeleteCustomer(params.id)
  if (!ok) return NextResponse.json({ error: 'Kunde nicht gefunden' }, { status: 404 })
  return NextResponse.json({ deleted: true, mode: 'soft' })
}
