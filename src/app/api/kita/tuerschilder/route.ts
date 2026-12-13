import { randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { getAppOrigin } from '@/lib/app-url'
import { requireKita, KITA_LEITUNG } from '@/lib/kita/zugang'
import { freitext } from '@/lib/kita/kinderdaten'
import { tueradresse } from '@/lib/kita/tuer'

export const dynamic = 'force-dynamic'

/**
 * §311 Die Türschilder eines Hauses.
 *
 *   GET   die Schilder der eigenen Standorte, mit ihrer Adresse
 *   POST  { locationId, unitId?, bezeichnung }   ein neues Schild
 *
 * WAS EIN SCHILD IST
 * Eine Adresse (`/t/<kennung>`), die auf einem NFC-Aufkleber und in einem
 * QR-Code an einer Tür steht. Wer sie als Elternteil öffnet, meldet sein
 * Kind. Das Schild selbst enthält nichts über irgendein Kind.
 *
 * WER SIE VERWALTET
 * Die Leitung, für ihr Haus. Die Fachkraft braucht sie nicht — sie hängt
 * keine Schilder auf, und eine Adresse, die sie nicht kennt, kann sie auch
 * nicht weitergeben.
 *
 * `unitId` leer heißt: der Eingang, keiner Gruppe zugeordnet. Dann gilt das
 * Schild für jedes Kind des Hauses; mit Gruppe nur für deren Kinder.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const [schilder, orte, gruppen] = await Promise.all([
    prisma.kitaTuerschild.findMany({
      where: { customerId: k.customerId, locationId: { in: k.standortIds } },
      orderBy: [{ aktiv: 'desc' }, { createdAt: 'asc' }],
    }),
    prisma.location.findMany({
      where: { id: { in: k.standortIds } }, select: { id: true, name: true }, orderBy: { name: 'asc' },
    }),
    prisma.planningUnit.findMany({
      where: { locationId: { in: k.standortIds }, type: 'gruppe' },
      select: { id: true, name: true, locationId: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    }),
  ])
  const basis = getAppOrigin(req)
  return NextResponse.json({
    standorte: orte,
    gruppen,
    schilder: schilder.map(s => ({
      id: s.id, bezeichnung: s.bezeichnung, locationId: s.locationId, unitId: s.unitId,
      gruppe: s.unitId ? gruppen.find(g => g.id === s.unitId)?.name ?? 'Gruppe entfernt' : null,
      aktiv: s.aktiv, erstelltAm: s.createdAt,
      adresse: tueradresse(basis, s.kennung),
    })),
  })
}

export async function POST(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string, status = 400) => NextResponse.json({ error: text }, { status })

  // Ein fremder Standort und einer, den es nicht gibt, sehen gleich aus.
  if (typeof b.locationId !== 'string' || !k.standortIds.includes(b.locationId)) {
    return fehler('Standort nicht gefunden', 404)
  }
  const name = freitext(b.bezeichnung, 80)
  if (!name.ok || !name.wert) return fehler('Wie heißt die Tür? (höchstens 80 Zeichen)')

  let unitId: string | null = null
  if (b.unitId !== undefined && b.unitId !== null && b.unitId !== '') {
    const gruppe = typeof b.unitId === 'string' ? await prisma.planningUnit.findFirst({
      where: { id: b.unitId, locationId: b.locationId, type: 'gruppe' }, select: { id: true },
    }) : null
    if (!gruppe) return fehler('Diese Gruppe gehört nicht zu diesem Standort.')
    unitId = gruppe.id
  }

  const schild = await prisma.kitaTuerschild.create({
    data: {
      customerId: k.customerId, locationId: b.locationId, unitId,
      bezeichnung: name.wert,
      // 16 zufällige Bytes: nicht zu erraten, nicht hochzuzählen.
      kennung: randomBytes(16).toString('base64url'),
      erstelltVon: k.session.userId,
    },
  })
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'create', entityType: 'KitaTuerschild', entityId: schild.id,
    customerId: k.customerId, details: { locationId: schild.locationId, unitId },
  })
  return NextResponse.json({ schild: { id: schild.id } }, { status: 201 })
}
