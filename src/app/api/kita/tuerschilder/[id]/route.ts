import { randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import QRCode from 'qrcode'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { getAppOrigin } from '@/lib/app-url'
import { requireKita, KITA_LEITUNG, type KitaSitzung } from '@/lib/kita/zugang'
import { freitext } from '@/lib/kita/kinderdaten'
import { tueradresse } from '@/lib/kita/tuer'

export const dynamic = 'force-dynamic'

/**
 * §311 Ein einzelnes Türschild.
 *
 *   GET    das Schild mit seinem QR-Code — zum Ausdrucken
 *   PATCH  { bezeichnung? }       umbenennen
 *          { aktiv: false|true }  abschalten, wieder einschalten
 *          { erneuern: true }     eine NEUE Kennung — die alte öffnet nichts mehr
 *
 * WARUM NICHT LÖSCHEN
 * Ein abgeschaltetes Schild bleibt als Zeile stehen: In der Liste der Leitung
 * steht dann, dass es dieses Schild gab und dass es aus ist. Ein Aufkleber,
 * der noch an einer Tür hängt und zu nichts mehr führt, soll sich erklären
 * lassen.
 *
 * WANN ERNEUERN
 * Wenn die Adresse dorthin gelangt ist, wo sie nicht hinsoll — ein Foto des
 * QR-Codes in einer Chatgruppe genügt. Sie beweist ohnehin nichts (die Gruppe
 * bestätigt jede Meldung), aber ein Schild, das jeder vom Sofa aus öffnet,
 * hat seinen Sinn verloren. Erneuern heißt: neuer Aufkleber, neuer Ausdruck.
 */
async function schildHolen(k: KitaSitzung, id: string) {
  return prisma.kitaTuerschild.findFirst({
    where: { id, customerId: k.customerId, locationId: { in: k.standortIds } },
  })
}
const nichtDa = () => NextResponse.json({ error: 'Türschild nicht gefunden' }, { status: 404 })

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const schild = await schildHolen(k, params.id)
  if (!schild) return nichtDa()

  const [ort, gruppe] = await Promise.all([
    prisma.location.findUnique({ where: { id: schild.locationId }, select: { name: true } }),
    schild.unitId
      ? prisma.planningUnit.findUnique({ where: { id: schild.unitId }, select: { name: true } }) : null,
  ])
  const adresse = tueradresse(getAppOrigin(req), schild.kennung)
  return NextResponse.json({
    schild: {
      id: schild.id, bezeichnung: schild.bezeichnung, aktiv: schild.aktiv,
      standort: ort?.name ?? null, gruppe: gruppe?.name ?? null,
      adresse,
    },
    // Fehlerkorrektur „M": Der Code hängt an einer Tür und bekommt Kratzer.
    qr: await QRCode.toDataURL(adresse, { errorCorrectionLevel: 'M', margin: 2, width: 640 }),
  })
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const schild = await schildHolen(k, params.id)
  if (!schild) return nichtDa()

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string) => NextResponse.json({ error: text }, { status: 400 })
  const daten: { bezeichnung?: string; aktiv?: boolean; kennung?: string } = {}

  if ('bezeichnung' in b) {
    const name = freitext(b.bezeichnung, 80)
    if (!name.ok || !name.wert) return fehler('Wie heißt die Tür? (höchstens 80 Zeichen)')
    daten.bezeichnung = name.wert
  }
  if ('aktiv' in b) {
    // Streng: „false" als Zeichenkette wäre wahr.
    if (typeof b.aktiv !== 'boolean') return fehler('aktiv muss ja oder nein sein.')
    daten.aktiv = b.aktiv
  }
  if ('erneuern' in b) {
    if (b.erneuern !== true) return fehler('erneuern muss true sein.')
    daten.kennung = randomBytes(16).toString('base64url')
  }
  if (Object.keys(daten).length === 0) return fehler('Nichts zu ändern.')

  await prisma.kitaTuerschild.update({ where: { id: schild.id }, data: daten })
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KitaTuerschild', entityId: schild.id,
    customerId: k.customerId,
    // Nie die Kennung selbst — nur, DASS sie erneuert wurde.
    details: {
      ...('bezeichnung' in daten ? { umbenannt: true } : {}),
      ...('aktiv' in daten ? { aktiv: daten.aktiv } : {}),
      ...('kennung' in daten ? { erneuert: true } : {}),
    },
  })
  return NextResponse.json({ ok: true })
}
