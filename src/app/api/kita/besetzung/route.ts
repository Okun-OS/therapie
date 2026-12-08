import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, nurTraeger, KITA_LEITUNG } from '@/lib/kita/zugang'
import {
  BESETZUNG_GRENZEN, besetzungsregelAus, besetzungsregelPruefen, type Besetzungsregel,
} from '@/lib/kita/bedarf'

export const dynamic = 'force-dynamic'

/**
 * §320 Die Besetzungsregel eines Hauses.
 *
 *   GET   die Leitung liest, was für ihre Häuser gilt
 *   PUT   { locationId, regel }   die Träger-Ebene stellt sie — `regel: null` nimmt sie zurück
 *
 * WAS DIE REGEL IST
 * Wie viele Kinder welchen Alters auf EINE Fachkraft im Raum kommen, und wie
 * viele Fachkräfte mindestens da sind, solange ein Kind da ist. Daraus
 * rechnet das Programm, was eine Gruppe an einem Tag braucht (`kita/bedarf.ts`)
 * — und der Dienstplan plant damit statt mit einer geschätzten festen Zahl.
 *
 * WAS SIE NICHT IST
 * Nicht der Personalschlüssel des Landes. Der ist eine Stellenbemessung über
 * das Jahr („38,5 Wochenarbeitsstunden … für jeweils fünf Kinder", § 11
 * Abs. 2 KitaFöG Berlin, mit allen Ausfallzeiten darin) und sagt nichts
 * darüber, wie viele Erwachsene um zehn Uhr in einem Raum stehen. Deshalb
 * bringt dieses Programm KEINE Zahlen mit: Eine voreingestellte Regel sähe
 * aus wie Recht und wäre eine Schätzung.
 *
 * WARUM NUR DER TRÄGER
 * Aus dieser Tabelle werden Dienste — also Kosten und Verantwortung. Welche
 * Besetzung ein Haus fährt, entscheidet der Arbeitgeber (und begrenzt die
 * Betriebserlaubnis), nicht die einzelne Standortleitung. Sie sieht die
 * Regel; stellen kann sie nur die Träger-Ebene, und jede Änderung steht im
 * Protokoll.
 *
 * WARUM JE HAUS
 * Ein Träger mit einem Haus in Berlin und einem in Brandenburg hat zwei
 * Aufsichten und zwei Betriebserlaubnisse.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const [orte, zeilen] = await Promise.all([
    prisma.location.findMany({
      where: { id: { in: k.standortIds } }, select: { id: true, name: true }, orderBy: { name: 'asc' },
    }),
    prisma.kitaStandort.findMany({
      where: { locationId: { in: k.standortIds } }, select: { locationId: true, besetzung: true },
    }),
  ])
  const regel = new Map(zeilen.map(z => [z.locationId, besetzungsregelAus(z.besetzung)]))
  return NextResponse.json({
    darfAendern: k.traeger,
    grenzen: BESETZUNG_GRENZEN,
    haeuser: orte.map(o => ({ locationId: o.id, name: o.name, regel: regel.get(o.id) ?? null })),
  })
}

export async function PUT(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  // Vor allem anderen: Wer es nicht darf, erfährt auch nicht, welche Häuser es gibt.
  const gesperrt = nurTraeger(k)
  if (gesperrt) return gesperrt

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  // Ein fremdes Haus und eines, das es nicht gibt, sehen gleich aus.
  if (typeof b.locationId !== 'string' || !k.standortIds.includes(b.locationId)) {
    return NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })
  }
  // `regel` muss DASTEHEN. Ein leerer Rumpf nimmt keine Regel zurück — das
  // tut nur ein ausdrückliches `null`.
  if (!('regel' in b)) {
    return NextResponse.json({ error: 'Die Besetzungsregel fehlt.' }, { status: 400 })
  }
  let regel: Besetzungsregel | null = null
  if (b.regel !== null) {
    const p = besetzungsregelPruefen(b.regel)
    if (!p.ok) return NextResponse.json({ error: p.text }, { status: 400 })
    regel = p.regel
  }

  const vorher = besetzungsregelAus((await prisma.kitaStandort.findUnique({
    where: { locationId: b.locationId }, select: { besetzung: true },
  }))?.besetzung)
  const wert = regel ? (regel as unknown as Prisma.InputJsonValue) : Prisma.DbNull
  await prisma.kitaStandort.upsert({
    where: { locationId: b.locationId },
    create: { locationId: b.locationId, customerId: k.customerId, besetzung: wert },
    update: { besetzung: wert },
  })
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KitaBesetzung', entityId: b.locationId,
    customerId: k.customerId, details: { vorher, jetzt: regel },
  })
  return NextResponse.json({ ok: true, regel })
}
