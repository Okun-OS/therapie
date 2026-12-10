import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, kindHolen, zugriffFesthalten, KITA_LEITUNG } from '@/lib/kita/zugang'
import { kitaEntschluesseln } from '@/lib/kita/kinderschluessel'
import { erklaerungenVon } from '@/lib/kita/erklaerungsdaten'

export const dynamic = 'force-dynamic'

/**
 * §356 Die Erklärungen der Eltern — für die Leitung.
 *
 *   GET              was wartet, in den Häusern dieser Sitzung
 *   GET ?kindId=…    alle Erklärungen zu EINEM Kind, mit Inhalt
 *
 * ZWEI ABRUFE, ZWEI EINTRÄGE IM ZUGRIFFSPROTOKOLL
 * Die Liste ohne Kind sagt nur, WO etwas wartet: Kind und Zeitpunkt, kein
 * Inhalt, kein Name eines Elternteils — sie ist ein Blick in die Übersicht.
 * Wer den Inhalt liest, öffnet die Akte dieses Kindes, und so steht es dann
 * auch im Protokoll.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const kindId = req.nextUrl.searchParams.get('kindId')
  if (kindId) {
    const kind = await kindHolen(k, kindId)
    if (kind instanceof NextResponse) return kind
    const zeilen = await erklaerungenVon(k.customerId, [kind.id])
    // Unter welchem Namen die Einrichtung das Konto führt, das erklärt hat —
    // daneben steht der getippte. Gibt es den Zugang nicht mehr: `null`.
    const kontakte = await prisma.kindKontakt.findMany({
      where: { kindId: kind.id, userId: { in: Array.from(new Set(zeilen.map(z => z.userId))) } },
      select: { userId: true, nameVerschluesselt: true },
    })
    await zugriffFesthalten(k, 'kontakte', { kindId: kind.id })
    return NextResponse.json({
      erklaerungen: zeilen.map(({ userId, ...z }) => ({
        ...z,
        gefuehrtAls: kitaEntschluesseln(kontakte.find(c => c.userId === userId)?.nameVerschluesselt),
      })),
    })
  }

  const offen = await prisma.kindErklaerung.findMany({
    where: { customerId: k.customerId, status: 'eingereicht' },
    select: { id: true, kindId: true, art: true, createdAt: true, sofortEntfallen: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })
  const kinder = await prisma.kind.findMany({
    where: { id: { in: offen.map(o => o.kindId) }, customerId: k.customerId, locationId: { in: k.standortIds } },
    select: { id: true, vorname: true, nachname: true, locationId: true },
  })
  await zugriffFesthalten(k, 'uebersicht')
  return NextResponse.json({
    offen: offen.flatMap(o => {
      // Ein Kind an einem Standort, den diese Sitzung nicht sieht, steht nicht in der Liste.
      const kind = kinder.find(c => c.id === o.kindId)
      return kind ? [{
        id: o.id, art: o.art, kindId: kind.id, vorname: kind.vorname, nachname: kind.nachname,
        locationId: kind.locationId, eingereichtAm: o.createdAt.toISOString(),
        sofortEntfallen: o.sofortEntfallen.length > 0,
      }] : []
    }),
  })
}
