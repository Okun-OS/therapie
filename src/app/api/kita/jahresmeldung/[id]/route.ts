import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, KITA_LEITUNG } from '@/lib/kita/zugang'
import { ALTERSGRUPPEN } from '@/lib/kita/auswertung'

export const dynamic = 'force-dynamic'

/**
 * §316 Eine festgehaltene Jahresmeldung — zum Ansehen und Ausdrucken.
 *
 *   GET /api/kita/jahresmeldung/<id>
 *
 * Gelesen wird, was beim Festhalten gespeichert wurde. Hier wird NICHT neu
 * gezählt: Die Meldung von damals soll die von damals bleiben, auch wenn
 * seither Kinder nachgetragen, Gruppen umbenannt oder Akten gelöscht wurden.
 *
 * Ändern und Löschen gibt es nicht. Eine Aufzeichnung darüber, was gemeldet
 * wurde, die sich nachträglich anpassen lässt, ist keine.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  // Eine fremde Meldung und eine, die es nicht gibt, sehen gleich aus.
  const m = await prisma.kitaJahresmeldung.findFirst({
    where: { id: params.id, customerId: k.customerId, locationId: { in: k.standortIds } },
  })
  if (!m) return NextResponse.json({ error: 'Meldung nicht gefunden' }, { status: 404 })

  const [ort, kunde] = await Promise.all([
    prisma.location.findUnique({ where: { id: m.locationId }, select: { name: true } }),
    prisma.customer.findUnique({ where: { id: m.customerId }, select: { name: true } }),
  ])
  const nachAlter = Array.isArray(m.nachAlter) ? m.nachAlter as { gruppe: string; belegt: number }[] : []
  return NextResponse.json({
    meldung: {
      id: m.id, stichtag: m.stichtag, belegt: m.belegt,
      festgehaltenAm: m.createdAt,
      standort: ort?.name ?? 'Standort entfernt',
      traeger: kunde?.name ?? null,
      nachGruppe: Array.isArray(m.nachGruppe) ? m.nachGruppe : [],
      nachAlter: nachAlter.map(a => ({
        ...a, text: ALTERSGRUPPEN.find(x => x.id === a.gruppe)?.text ?? a.gruppe,
      })),
    },
  })
}
