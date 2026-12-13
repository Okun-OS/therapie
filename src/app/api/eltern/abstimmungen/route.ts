import { NextRequest, NextResponse } from 'next/server'
import { requireEltern } from '@/lib/kita/elternzugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { elternabstimmungen } from '@/lib/kita/abstimmungsdaten'

export const dynamic = 'force-dynamic'

/**
 * §348 Die Abstimmungen, die die eigenen Kinder betreffen.
 *
 *   GET /api/eltern/abstimmungen
 *
 * Wie bei „Meine Kinder" (§305) und den Terminen (§346) gibt es in dieser
 * Anfrage keine Angabe, mit der sich ein Haus, eine Gruppe oder ein Kind
 * auswählen ließe: Welche Abstimmungen es sind, folgt aus der Sitzung. Zu
 * jeder stehen die eigenen Kinder da, die sie betrifft, mit ihrer Antwort —
 * nichts über andere Kinder, auch keine Zahlen.
 */
export async function GET(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e
  const { tag: heute } = jetztImBetrieb()
  return NextResponse.json({ heute, abstimmungen: await elternabstimmungen(e, heute) })
}
