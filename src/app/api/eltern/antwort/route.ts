import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireEltern, elternKind } from '@/lib/kita/elternzugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { tagesstand } from '@/lib/kita/tagesliste'

export const dynamic = 'force-dynamic'

/**
 * §307 Die Antwort der Eltern auf „ist noch nicht angekommen".
 *
 *   POST /api/eltern/antwort  { kindId, antwort: 'spaeter' | 'abgemeldet' }
 *
 *   spaeter      Die Gruppe sieht „Eltern: kommen später" neben dem Kind.
 *   abgemeldet   Das Kind wird für heute abgemeldet — dieselbe Abmeldung,
 *                die es auch ohne die Nachricht gegeben hätte.
 *
 * Eine Antwort gibt es nur, solange die Frage im Raum steht: Ist das Kind
 * inzwischen da oder schon abgemeldet, ist nichts mehr zu beantworten.
 */
export async function POST(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  if (b.antwort !== 'spaeter' && b.antwort !== 'abgemeldet') {
    return NextResponse.json({ error: 'antwort muss spaeter oder abgemeldet sein' }, { status: 400 })
  }
  const kind = await elternKind(e, b.kindId)
  if (kind instanceof NextResponse) return kind

  const { tag } = jetztImBetrieb()
  const [aufenthalte, abwesenheiten] = await Promise.all([
    prisma.kindAufenthalt.findMany({ where: { kindId: kind.id, datum: tag } }),
    prisma.kindAbwesenheit.findMany({
      where: { kindId: kind.id, von: { lte: tag }, bis: { gte: tag } },
    }),
  ])
  const stand = tagesstand(aufenthalte, abwesenheiten, tag)
  if (stand !== 'erwartet') {
    return NextResponse.json({
      ok: true, schonSo: true,
      text: stand === 'abgemeldet'
        ? 'Das Kind ist für heute bereits abgemeldet.'
        : 'Das Kind ist inzwischen angekommen.',
    })
  }

  const jetzt = new Date()
  await prisma.$transaction(async db => {
    await db.kindMeldung.upsert({
      where: { kindId_datum_art: { kindId: kind.id, datum: tag, art: 'nicht_erschienen' } },
      // Die Zeile entsteht notfalls hier: Antwortet jemand, bevor der Lauf
      // sie angelegt hat, soll die Antwort nicht ins Leere gehen.
      create: {
        kindId: kind.id, customerId: e.customerId, datum: tag, art: 'nicht_erschienen',
        antwort: b.antwort as string, antwortVon: e.session.userId, antwortAm: jetzt,
      },
      update: { antwort: b.antwort as string, antwortVon: e.session.userId, antwortAm: jetzt },
    })
    if (b.antwort === 'abgemeldet') {
      await db.kindAbwesenheit.create({
        data: {
          kindId: kind.id, customerId: e.customerId, von: tag, bis: tag,
          gemeldetVon: e.session.userId,
        },
      })
    }
  })
  return NextResponse.json({ ok: true, antwort: b.antwort })
}
