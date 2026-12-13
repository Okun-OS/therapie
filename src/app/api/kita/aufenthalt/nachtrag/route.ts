import { NextRequest, NextResponse } from 'next/server'
import { logAudit } from '@/lib/audit'
import { requireKita, kindHolen, KITA_LEITUNG } from '@/lib/kita/zugang'
import { freitext, istDatum, jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { istUhrzeit } from '@/lib/kita/tagesliste'
import { GRUPPENBUCH } from '@/lib/kita/gruppenbuch'
import { aufenthaltNachtragen, fruehesterTagVon } from '@/lib/kita/gruppenbuchdaten'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/**
 * §326 Einen Aufenthalt für einen vergangenen Tag nachtragen.
 *
 *   POST /api/kita/aufenthalt/nachtrag   { kindId, tag, kommen, gehen, grund }
 *
 * Das Kind war da, und niemand hat es gebucht. Bisher ließ sich nur
 * berichtigen, was dastand (`PATCH /api/kita/aufenthalt/[id]`) — ein
 * Aufenthalt, der ganz fehlte, blieb verloren.
 *
 * NUR DIE LEITUNG, NUR MIT BEGRÜNDUNG, NUR FÜR EINEN VERGANGENEN TAG
 * Für heute wird gebucht (`POST /api/kita/aufenthalt`): Dort gelten die
 * Regeln der Tür — wer bringt, wer abholt, wer bestätigt. Ein Nachtrag
 * umgeht sie alle und ist deshalb das, was eine zweite Person mit einem Grund
 * tut. Beides steht hinterher im Protokoll, und am Aufenthalt selbst steht
 * als Quelle `nachtrag`.
 *
 * WIE WEIT ZURÜCK
 * Solange es den Tag im Gruppenbuch gibt — also bis zum Stichtag des
 * Löschkonzepts. Davor sind die Aufenthalte zu Zahlen geworden (§300); ein
 * einzelner mit Namen dazwischen wäre beim nächsten Aufräumen wieder weg und
 * stünde bis dahin neben einer Zahl, die ihn nicht kennt.
 */
export async function POST(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const b = await req.json().catch(() => ({})) as Record<string, unknown>

  if (typeof b.kindId !== 'string' || !b.kindId) return fehler('kindId fehlt')
  const kind = await kindHolen(k, b.kindId)
  if (kind instanceof NextResponse) return kind

  const { tag: heute } = jetztImBetrieb()
  if (!istDatum(b.tag)) return fehler('Der Tag muss die Form JJJJ-MM-TT haben.')
  if (b.tag >= heute) {
    return fehler('Nachgetragen wird für einen vergangenen Tag. Für heute wird in der Tagesliste gebucht.', 400, { grund: 'nicht_vergangen' })
  }
  const fruehestens = await fruehesterTagVon(k.customerId, heute)
  if (b.tag < fruehestens) {
    return fehler(
      'So weit zurück lässt sich nichts nachtragen: Von diesem Tag sind nach Ablauf der Aufbewahrungsfrist nur noch die Zahlen gespeichert.',
      409, { grund: 'nur_zahlen', fruehestens })
  }

  if (!istUhrzeit(b.kommen)) return fehler('Die Kommzeit ist keine gültige Uhrzeit.')
  if (!istUhrzeit(b.gehen)) return fehler('Ein Aufenthalt an einem vergangenen Tag braucht eine Gehzeit.')
  if (b.gehen < b.kommen) return fehler('Das Gehen liegt vor dem Kommen.')

  const g = freitext(b.grund, 300)
  if (!g.ok || !g.wert || g.wert.length < GRUPPENBUCH.grundVon) {
    return fehler('Bitte begründen Sie den Nachtrag (mindestens fünf Zeichen).')
  }

  const r = await aufenthaltNachtragen({
    customerId: k.customerId, standortIds: k.standortIds, kind,
    tag: b.tag, kommen: b.kommen, gehen: b.gehen, von: k.session.userId,
  })
  if (!r.ok) return fehler(r.text, r.status, { grund: r.grund })

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'create', entityType: 'KindAufenthalt', entityId: r.id, customerId: k.customerId,
    details: {
      kindId: kind.id, datum: b.tag, grund: g.wert, nachgetragen: true,
      jetzt: { kommen: b.kommen, gehen: b.gehen },
    },
  })
  return NextResponse.json({ ok: true, id: r.id, unitId: r.unitId }, { status: 201 })
}
