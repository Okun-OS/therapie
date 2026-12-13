import { NextRequest, NextResponse } from 'next/server'
import { requireEltern, elternKind } from '@/lib/kita/elternzugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { antwortSchreiben } from '@/lib/kita/abstimmungsdaten'

export const dynamic = 'force-dynamic'

/**
 * §348 Eltern antworten für ihr Kind.
 *
 *   PUT /api/eltern/abstimmungen/<id>/antwort  { kindId, antworten }        antworten oder ändern
 *   PUT /api/eltern/abstimmungen/<id>/antwort  { kindId, antworten: null }  die Antwort zurücknehmen
 *
 * EINE Antwort je Kind. Sorgeberechtigte teilen sie sich: Wer zuletzt
 * speichert, dessen Antwort gilt — und die andere Person sieht, dass sie
 * geändert wurde.
 *
 * Erst das eigene Kind (`elternKind` — ein fremdes sieht aus wie eines, das
 * es nicht gibt), dann die Abstimmung: Eine, die dieses Kind nicht betrifft,
 * sieht aus wie eine, die es nicht gibt. Nach dem letzten Tag nimmt die
 * Schnittstelle nichts mehr an.
 */
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e
  const b = await req.json().catch(() => ({})) as Record<string, unknown>

  const kind = await elternKind(e, b.kindId)
  if (kind instanceof NextResponse) return kind
  if (b.antworten === undefined) {
    return NextResponse.json({ error: 'Die Antwort fehlt.' }, { status: 400 })
  }
  const { tag: heute } = jetztImBetrieb()
  const erg = await antwortSchreiben({
    customerId: e.customerId, abstimmungId: params.id, kindId: kind.id, roh: b.antworten,
    quelle: 'eltern', userId: e.session.userId, heute,
  })
  if (!erg.ok) return NextResponse.json({ error: erg.text }, { status: erg.status })
  return NextResponse.json({ ok: true, antwort: erg.antwort })
}
