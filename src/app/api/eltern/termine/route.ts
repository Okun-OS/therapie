import { NextRequest, NextResponse } from 'next/server'
import { requireEltern } from '@/lib/kita/elternzugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { zeitraumPruefen } from '@/lib/kita/termine'
import { elterntermine } from '@/lib/kita/terminedaten'

export const dynamic = 'force-dynamic'

/** So weit voraus sehen Eltern, wenn sie nichts anderes fragen. */
const VORAUS_TAGE = 120

/**
 * §346 Die Termine, die die eigenen Kinder betreffen.
 *
 *   GET /api/eltern/termine?von=JJJJ-MM-TT&bis=JJJJ-MM-TT
 *
 * Wie bei „Meine Kinder" (§305) gibt es in dieser Anfrage keine Angabe, mit
 * der sich ein Haus, eine Gruppe oder ein Kind auswählen ließe: Welche
 * Termine es sind, folgt aus der Sitzung. Was die Leitung nur für das Team
 * angelegt hat, ist nicht dabei.
 */
export async function GET(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e
  const p = new URL(req.url).searchParams
  const { tag: heute } = jetztImBetrieb()
  const z = zeitraumPruefen(p.get('von'), p.get('bis'), heute, VORAUS_TAGE)
  if (!z.ok) return NextResponse.json({ error: z.text }, { status: 400 })
  return NextResponse.json({ heute, von: z.von, bis: z.bis, termine: await elterntermine(e, z.von, z.bis) })
}
