import { NextRequest, NextResponse } from 'next/server'
import { logAudit } from '@/lib/audit'
import { requireKita, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { antwortSchreiben } from '@/lib/kita/abstimmungsdaten'

export const dynamic = 'force-dynamic'

/**
 * §348 Die Leitung trägt für ein Kind ein, was Eltern ihr gesagt haben.
 *
 *   PUT /api/kita/abstimmungen/<id>/antwort  { kindId, antworten }        eintragen oder ersetzen
 *   PUT /api/kita/abstimmungen/<id>/antwort  { kindId, antworten: null }  zurücknehmen
 *
 * Nicht alle Eltern haben einen Zugang, und manche sagen es an der Tür. Die
 * Antwort trägt dann „einrichtung" als Quelle — Eltern mit Zugang sehen an
 * ihr, dass sie nicht von ihnen stammt, und können sie ersetzen, solange die
 * Abstimmung läuft.
 *
 * Auch NACH dem letzten Tag: Der gilt für die Eltern. Dieselben Regeln für
 * die Antwort selbst wie bei ihnen — dieselbe Funktion.
 *
 * Im Änderungsprotokoll steht, DASS eingetragen wurde und für welches Kind —
 * nicht, was.
 */
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  if (typeof b.kindId !== 'string' || !b.kindId) {
    return NextResponse.json({ error: 'Für welches Kind?' }, { status: 400 })
  }
  if (b.antworten === undefined) {
    return NextResponse.json({ error: 'Die Antwort fehlt.' }, { status: 400 })
  }
  const { tag: heute } = jetztImBetrieb()
  const erg = await antwortSchreiben({
    customerId: k.customerId, abstimmungId: params.id, kindId: b.kindId, roh: b.antworten,
    quelle: 'einrichtung', userId: k.session.userId, heute, locationIds: k.standortIds,
  })
  if (!erg.ok) return NextResponse.json({ error: erg.text }, { status: erg.status })

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KindAbstimmungsantwort', entityId: params.id,
    customerId: k.customerId, details: { kindId: b.kindId, zurueckgenommen: erg.antwort === null },
  })
  return NextResponse.json({ ok: true, antwort: erg.antwort })
}
