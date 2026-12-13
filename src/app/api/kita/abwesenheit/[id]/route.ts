import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, kindImZugriff, KITA_TEAM } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'

export const dynamic = 'force-dynamic'

/**
 * §301 Eine Abmeldung zurücknehmen.
 *
 *   DELETE /api/kita/abwesenheit/[id]?notausgang=1
 *
 * Dieselben Rechte wie beim Abmelden: die Fachkraft für Kinder ihrer Gruppe
 * im Dienst, die Leitung für jedes Kind. Eine Abmeldung, die schon ganz in
 * der Vergangenheit liegt, nimmt nur die Leitung zurück.
 */
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k

  const { tag } = jetztImBetrieb()
  const nichtDa = NextResponse.json({ error: 'Abmeldung nicht gefunden' }, { status: 404 })

  /*
   * Für die Fachkraft kommt der Dienst VOR der Abmeldung: Erst wenn sie die
   * Liste überhaupt sehen darf, wird nachgesehen, ob es die Abmeldung gibt.
   * Sonst wäre diese Adresse außerhalb des Dienstes ein Weg, Kennungen
   * durchzuprobieren.
   */
  const a = await prisma.kindAbwesenheit.findFirst({
    where: { id: params.id, customerId: k.customerId },
  })
  const notausgang = new URL(req.url).searchParams.get('notausgang') === '1'
  const z = await kindImZugriff(k, a?.kindId ?? 'unbekannt', tag, { notausgang })
  if (!z.ok) {
    // Ist der Dienst zu oder die Gruppe eine fremde, gilt dessen Antwort.
    // „Kind nicht gefunden" heißt hier: Diese Abmeldung gibt es (für diese
    // Sitzung) nicht — fremd und unbekannt sehen gleich aus.
    return z.antwort.status === 404 ? nichtDa : z.antwort
  }
  if (!a) return nichtDa

  if (k.session.role === 'employee' && a.bis < tag) {
    return NextResponse.json({
      error: 'Eine vergangene Abmeldung kann nur die Leitung zurücknehmen.',
    }, { status: 403 })
  }

  await prisma.kindAbwesenheit.delete({ where: { id: a.id } })
  return NextResponse.json({ ok: true })
}
