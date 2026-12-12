import { NextRequest, NextResponse } from 'next/server'
import { sperren } from '@/lib/kita/geraetedaten'
import { geraetemarkeLoeschen, requireGeraet } from '@/lib/kita/geraetezugang'

export const dynamic = 'force-dynamic'

/**
 * §382 Das Gruppengerät sperren.
 *
 *   POST /api/geraet/sperren
 *
 * Von Hand („Fertig") oder von der Seite selbst, wenn niemand mehr tippt.
 * Sperren kann JEDER, der vor dem Gerät steht — dafür braucht es keine PIN,
 * und es schadet niemandem: Zu ist der sichere Zustand.
 */
export async function POST(req: NextRequest) {
  const g = await requireGeraet(req)
  if (g instanceof NextResponse) return g
  await sperren(g.geraet.id)
  const res = NextResponse.json({ ok: true })
  geraetemarkeLoeschen(res)
  return res
}
