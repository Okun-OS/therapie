import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, zugriffFesthalten, KITA_LEITUNG } from '@/lib/kita/zugang'
import { kitaVerschluesselnOderNull } from '@/lib/kita/kinderschluessel'
import { istDatum, freitext, jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { gruppeAm } from '@/lib/kita/tagesliste'

export const dynamic = 'force-dynamic'

/**
 * §301 Die Kinder einer Einrichtung — für die Leitung.
 *
 *   GET  /api/kita/kinder?locationId=&status=aktiv|beendet|alle
 *   POST /api/kita/kinder   ein Kind aufnehmen
 *
 * WAS DIE LISTE NICHT ENTHÄLT
 * Hinweise und Kontakte. Die Liste ist zum Finden da; was über ein einzelnes
 * Kind gespeichert ist, steht auf dessen eigener Seite — und deren Öffnen
 * wird je Kind festgehalten. Eine Liste mit allen Telefonnummern aller
 * Familien wäre genau das Dokument, das nicht auf einem Bildschirm stehen
 * soll, an dem jemand vorbeigeht.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const { searchParams } = new URL(req.url)
  const locationId = searchParams.get('locationId')
  if (locationId && !k.standortIds.includes(locationId)) {
    return NextResponse.json({ error: 'Keine Berechtigung für diesen Standort' }, { status: 403 })
  }
  const status = searchParams.get('status') ?? 'aktiv'
  const { tag } = jetztImBetrieb()
  const standorte = locationId ? [locationId] : k.standortIds

  const kinder = await prisma.kind.findMany({
    where: {
      customerId: k.customerId,
      locationId: { in: standorte },
      ...(status === 'aktiv'
        ? { OR: [{ betreuungBis: null }, { betreuungBis: { gte: tag } }] }
        : status === 'beendet' ? { betreuungBis: { lt: tag } } : {}),
    },
    orderBy: [{ nachname: 'asc' }, { vorname: 'asc' }],
  })
  const ids = kinder.map(x => x.id)

  const [zugehoerig, kontakte, zeiten, gruppen, orte] = await Promise.all([
    ids.length ? prisma.kindGruppe.findMany({
      where: { kindId: { in: ids } },
      select: { kindId: true, unitId: true, von: true, bis: true },
    }) : [],
    ids.length ? prisma.kindKontakt.groupBy({
      by: ['kindId'], where: { kindId: { in: ids }, status: { not: 'widerrufen' } },
      _count: { _all: true },
    }) : [],
    ids.length ? prisma.kindBetreuungszeit.groupBy({
      by: ['kindId'], where: { kindId: { in: ids } }, _count: { _all: true },
    }) : [],
    prisma.planningUnit.findMany({
      where: { locationId: { in: k.standortIds }, type: 'gruppe' },
      select: { id: true, name: true, locationId: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    }),
    prisma.location.findMany({
      where: { id: { in: k.standortIds } },
      select: { id: true, name: true }, orderBy: { name: 'asc' },
    }),
  ])

  await zugriffFesthalten(k, 'uebersicht')

  return NextResponse.json({
    heute: tag,
    standorte: orte,
    gruppen,
    kinder: kinder.map(x => ({
      id: x.id,
      vorname: x.vorname,
      nachname: x.nachname,
      geburtsdatum: x.geburtsdatum,
      betreuungVon: x.betreuungVon,
      betreuungBis: x.betreuungBis,
      locationId: x.locationId,
      unitId: gruppeAm(zugehoerig.filter(z => z.kindId === x.id), tag),
      // Ob es einen Hinweis GIBT — nicht, was darin steht.
      hatHinweis: !!x.hinweisVerschluesselt,
      kontakte: kontakte.find(c => c.kindId === x.id)?._count._all ?? 0,
      betreuungstage: zeiten.find(c => c.kindId === x.id)?._count._all ?? 0,
    })),
  })
}

export async function POST(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string, status = 400) =>
    NextResponse.json({ error: text }, { status })

  if (typeof b.locationId !== 'string' || !k.standortIds.includes(b.locationId)) {
    return fehler('Keine Berechtigung für diesen Standort', 403)
  }
  const vorname = freitext(b.vorname, 80)
  const nachname = freitext(b.nachname, 80)
  if (!vorname.ok || !vorname.wert) return fehler('Der Vorname fehlt.')
  if (!nachname.ok || !nachname.wert) return fehler('Der Nachname fehlt.')

  const { tag } = jetztImBetrieb()
  let geburtsdatum: string | null = null
  if (b.geburtsdatum !== undefined && b.geburtsdatum !== null && b.geburtsdatum !== '') {
    if (!istDatum(b.geburtsdatum)) return fehler('Das Geburtsdatum ist kein gültiges Datum.')
    if (b.geburtsdatum > tag) return fehler('Das Geburtsdatum liegt in der Zukunft.')
    geburtsdatum = b.geburtsdatum
  }
  if (!istDatum(b.betreuungVon)) return fehler('Der Beginn der Betreuung fehlt.')
  let betreuungBis: string | null = null
  if (b.betreuungBis !== undefined && b.betreuungBis !== null && b.betreuungBis !== '') {
    if (!istDatum(b.betreuungBis)) return fehler('Das Ende der Betreuung ist kein gültiges Datum.')
    if (b.betreuungBis < b.betreuungVon) return fehler('Das Ende der Betreuung liegt vor dem Beginn.')
    betreuungBis = b.betreuungBis
  }
  const hinweis = freitext(b.hinweis, 500)
  if (!hinweis.ok) return fehler('Der Hinweis ist zu lang (höchstens 500 Zeichen).')

  let unitId: string | null = null
  if (typeof b.unitId === 'string' && b.unitId) {
    const gruppe = await prisma.planningUnit.findFirst({
      where: { id: b.unitId, type: 'gruppe', locationId: b.locationId },
      select: { id: true },
    })
    if (!gruppe) return fehler('Diese Gruppe gibt es an diesem Standort nicht.')
    unitId = gruppe.id
  }

  const kind = await prisma.$transaction(async db => {
    const neu = await db.kind.create({
      data: {
        customerId: k.customerId, locationId: b.locationId as string,
        vorname: vorname.wert!, nachname: nachname.wert!, geburtsdatum,
        betreuungVon: b.betreuungVon as string, betreuungBis,
        hinweisVerschluesselt: kitaVerschluesselnOderNull(hinweis.wert),
      },
    })
    if (unitId) {
      await db.kindGruppe.create({
        data: { kindId: neu.id, unitId, von: b.betreuungVon as string },
      })
    }
    return neu
  })

  // Im Protokoll steht die Kennung, NIE der Name: Das Protokoll bleibt drei
  // Jahre, und ein Name darin überlebte das Löschkonzept der Kinder.
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'create', entityType: 'Kind', entityId: kind.id, customerId: k.customerId,
    details: { locationId: kind.locationId, gruppe: unitId },
  })

  return NextResponse.json({ kind: { id: kind.id } }, { status: 201 })
}
