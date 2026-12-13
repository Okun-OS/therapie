import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireEltern } from '@/lib/kita/elternzugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'

export const dynamic = 'force-dynamic'

/**
 * §306 Eine Abmeldung zurücknehmen.
 *
 *   DELETE /api/eltern/abwesenheit/[id]
 *
 * Jede Abmeldung des eigenen Kindes, die noch nicht ganz vorbei ist — gleich,
 * ob die Mutter, der Vater oder die Einrichtung sie eingetragen hat: „Mia
 * kommt doch" muss jeder der beiden sagen können. Was vollständig in der
 * Vergangenheit liegt, bleibt stehen.
 */
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  const nichtDa = NextResponse.json({ error: 'Abmeldung nicht gefunden' }, { status: 404 })
  const a = await prisma.kindAbwesenheit.findFirst({
    where: {
      id: params.id, customerId: e.customerId,
      // Das eigene Kind steht in der ABFRAGE, nicht in einer Prüfung danach:
      // Eine fremde Abmeldung wird gar nicht erst gefunden.
      kindId: { in: e.kinder.map(k => k.kindId) },
    },
  })
  if (!a) return nichtDa

  const { tag } = jetztImBetrieb()
  if (a.bis < tag) {
    return NextResponse.json({
      error: 'Diese Abmeldung liegt in der Vergangenheit und lässt sich nicht '
        + 'mehr zurücknehmen.',
    }, { status: 409 })
  }
  await prisma.kindAbwesenheit.delete({ where: { id: a.id } })
  return NextResponse.json({ ok: true })
}
