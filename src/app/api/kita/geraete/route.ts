import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, gruppenAm, KITA_LEITUNG } from '@/lib/kita/zugang'
import { CODE_MINUTEN, codeZeigen } from '@/lib/kita/geraet'
import { geraeteListe, geraetAnlegen, pinsImHaus } from '@/lib/kita/geraetedaten'

export const dynamic = 'force-dynamic'

/**
 * §382 Die Gruppengeräte eines Hauses — für die Leitung.
 *
 *   GET  /api/kita/geraete                         die Geräte, die Häuser und Gruppen zur Auswahl, und wer eine PIN hat
 *   POST /api/kita/geraete  { unitId, bezeichnung } ein Gerät anlegen; zurück kommt der Code zum Koppeln
 *
 * Der Code steht in der Antwort auf das Anlegen und NUR dort. In der
 * Datenbank liegt sein Siegel; `GET` kann ihn nicht mehr zeigen. Wer ihn
 * nicht am Tablet eingetippt hat, bevor er abläuft, holt einen neuen
 * (`/api/kita/geraete/[id]/code`).
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const [geraete, fachkraefte, gruppen, standorte] = await Promise.all([
    geraeteListe(k.customerId, k.standortIds),
    pinsImHaus(k.customerId, k.standortIds),
    Promise.all(k.standortIds.map(async locationId =>
      (await gruppenAm(locationId)).map(g => ({ id: g.id, name: g.name, locationId })))),
    // §385 Die Namen der Häuser — wer mehrere sieht, muss wissen, in welchem ein Gerät steht. Welche Häuser das
    // sind, hat `requireKita` eben für diese Sitzung bestimmt; aus der Anfrage kommt hier nichts.
    prisma.location.findMany({
      where: { id: { in: k.standortIds } }, select: { id: true, name: true }, orderBy: { name: 'asc' },
    }),
  ])
  return NextResponse.json({ geraete, fachkraefte, gruppen: gruppen.flat(), standorte, codeMinuten: CODE_MINUTEN })
}

export async function POST(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const b = await req.json().catch(() => ({}))
  const e = await geraetAnlegen(
    { customerId: k.customerId, standortIds: k.standortIds },
    { unitId: b?.unitId, bezeichnung: b?.bezeichnung },
  )
  if (!e.ok) return NextResponse.json({ error: e.error }, { status: e.status })

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'create', entityType: 'KitaGeraet', entityId: e.geraet.id, customerId: k.customerId,
    // Kennungen — nie der Code.
    details: { unitId: e.geraet.unitId, locationId: e.geraet.locationId },
  })
  return NextResponse.json({ geraet: e.geraet, code: codeZeigen(e.code), codeMinuten: CODE_MINUTEN }, { status: 201 })
}
