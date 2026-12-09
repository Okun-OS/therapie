import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, KITA_TEAM, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { letzterTagVon, zeitraumPruefen } from '@/lib/kita/termine'
import { termineLesen, terminAnnehmen } from '@/lib/kita/terminedaten'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/** So weit voraus zeigt die Liste, wenn niemand etwas anderes fragt. */
const VORAUS_TAGE = 120

/**
 * §346 Die Termine der Einrichtung.
 *
 *   GET  /api/kita/termine?von=JJJJ-MM-TT&bis=JJJJ-MM-TT&locationId=…
 *   POST /api/kita/termine  { locationId, titel, datum, … , trotzdem? }
 *
 * WER LIEST
 * Die Leitung die Termine ihrer Häuser. Die Fachkraft die Termine IHRES
 * Hauses — und zwar OHNE die Bindung an den Dienst, die sonst für alles in
 * der Edition gilt (§301): Ein Termin enthält nichts über ein Kind, und wann
 * der Elternabend ist, muss man wissen, bevor man an dem Tag im Dienst ist.
 * Deshalb steht dieser Abruf auch nicht im Zugriffsprotokoll — es zeichnet
 * auf, wer KINDERDATEN geöffnet hat.
 *
 * WER SCHREIBT
 * Die Leitung, für ihre Häuser. Ein Termin, den die Eltern lesen, ist eine
 * Mitteilung der Einrichtung — für die steht die Leitung ein.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k
  const p = new URL(req.url).searchParams
  const { tag: heute } = jetztImBetrieb()

  const z = zeitraumPruefen(p.get('von'), p.get('bis'), heute, VORAUS_TAGE)
  if (!z.ok) return fehler(z.text)

  let locationIds = k.standortIds
  const gefragt = p.get('locationId')
  if (gefragt) {
    // Ein fremdes Haus und eines, das es nicht gibt, sehen gleich aus.
    if (!k.standortIds.includes(gefragt)) return fehler('Standort nicht gefunden', 404)
    locationIds = [gefragt]
  }

  const [standorte, gruppen, termine] = await Promise.all([
    prisma.location.findMany({ where: { id: { in: k.standortIds } }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    prisma.planningUnit.findMany({
      where: { locationId: { in: k.standortIds }, type: 'gruppe' },
      select: { id: true, name: true, locationId: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    }),
    termineLesen({ customerId: k.customerId, locationIds, von: z.von, bis: z.bis }),
  ])
  return NextResponse.json({
    heute, von: z.von, bis: z.bis, standorte, gruppen,
    // Ob diese Sitzung anlegen und ändern darf — die Oberfläche zeigt danach ihre Knöpfe; entschieden wird beim Schreiben.
    darfSchreiben: k.session.role !== 'employee',
    termine,
  })
}

export async function POST(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const b = await req.json().catch(() => ({})) as Record<string, unknown>

  if (typeof b.locationId !== 'string' || !k.standortIds.includes(b.locationId)) {
    return fehler('Standort nicht gefunden', 404)
  }
  const { tag: heute } = jetztImBetrieb()
  const a = await terminAnnehmen({ customerId: k.customerId, locationId: b.locationId, roh: b, heute })
  if (!a.ok) return fehler(a.text, a.status, a.mehr)

  const termin = await prisma.kitaTermin.create({
    data: {
      customerId: k.customerId, locationId: b.locationId, ...a.wert,
      letzterTag: letzterTagVon(a.wert), angelegtVon: k.session.userId,
    },
    select: { id: true },
  })
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'create', entityType: 'KitaTermin', entityId: termin.id,
    customerId: k.customerId, details: { locationId: b.locationId, datum: a.wert.datum, wiederholung: a.wert.wiederholung },
  })
  return NextResponse.json({ id: termin.id }, { status: 201 })
}
