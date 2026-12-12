import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, zugriffFesthalten, KITA_LEITUNG, type KitaSitzung } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import {
  kinderZumThema, staendeZaehlen, themaAendern, themaBeenden, themaLoeschen,
} from '@/lib/kita/einwilligungsdaten'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/** Fremd und unbekannt sehen von außen gleich aus (404) — wie bei Terminen und Abstimmungen. */
const wo = (k: KitaSitzung, id: string) => ({ id, customerId: k.customerId, locationId: { in: k.standortIds } })

/**
 * §366 Ein Thema mit den Kindern des Hauses.
 *
 *   GET    /api/kita/einwilligungen/<id>   je Kind: was gilt, wer was geantwortet hat, wer noch nicht
 *   PATCH  /api/kita/einwilligungen/<id>   { titel?, text?, fuerGruppe?, trotzdem? } | { aktion: 'beenden' }
 *   DELETE /api/kita/einwilligungen/<id>   nur, solange niemand geantwortet hat
 *
 * GET sind Kinderdaten mit den Namen der Eltern: Der Abruf steht im
 * Zugriffsprotokoll (Art „einwilligung").
 *
 * EIN BEENDETES THEMA nennt für kein Kind mehr „eingewilligt" (§5): Der
 * Stand heißt dann „beendet". Die Antworten stehen weiter dabei — als das,
 * was galt, solange gefragt wurde.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const t = await prisma.kitaEinwilligungsthema.findFirst({ where: wo(k, params.id) })
  if (!t) return fehler('Thema nicht gefunden', 404)
  const { tag: heute } = jetztImBetrieb()

  const kinder = await kinderZumThema(t, heute)
  await zugriffFesthalten(k, 'einwilligung')
  return NextResponse.json({
    heute,
    thema: {
      id: t.id, locationId: t.locationId, titel: t.titel, text: t.text, fuerGruppe: t.fuerGruppe,
      beendetAm: t.beendetAm, createdAt: t.createdAt,
    },
    zahlen: t.beendetAm ? null : staendeZaehlen(kinder),
    kinder: t.beendetAm ? kinder.map(kind => ({ ...kind, stand: 'beendet' as const })) : kinder,
  })
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const audit = { userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role, customerId: k.customerId }

  if (b.aktion !== undefined) {
    if (b.aktion !== 'beenden') return fehler('Unbekannte Aktion.')
    const r = await themaBeenden({ customerId: k.customerId, standortIds: k.standortIds, id: params.id, userId: k.session.userId })
    if (!r.ok) return fehler(r.text, r.status, { grund: r.grund })
    await logAudit({
      ...audit, action: 'update', entityType: 'KitaEinwilligungsthema', entityId: params.id,
      details: { beendet: true, antworten: r.antworten },
    })
    return NextResponse.json({ ok: true, beendet: true })
  }

  const { tag: heute } = jetztImBetrieb()
  const r = await themaAendern({ customerId: k.customerId, standortIds: k.standortIds, id: params.id, roh: b, heute })
  if (!r.ok) return fehler(r.text, r.status, { grund: r.grund, ...r.mehr })
  if (r.geaendert.length > 0) {
    await logAudit({
      ...audit, action: 'update', entityType: 'KitaEinwilligungsthema', entityId: params.id,
      details: { geaendert: r.geaendert },
    })
  }
  return NextResponse.json({ ok: true, geaendert: r.geaendert })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const r = await themaLoeschen({ customerId: k.customerId, standortIds: k.standortIds, id: params.id })
  if (!r.ok) return fehler(r.text, r.status, { grund: r.grund })
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'delete', entityType: 'KitaEinwilligungsthema', entityId: params.id, customerId: k.customerId,
    details: { locationId: r.locationId },
  })
  return NextResponse.json({ ok: true })
}
