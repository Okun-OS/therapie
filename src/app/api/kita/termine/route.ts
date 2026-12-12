import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, KITA_TEAM, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { letzterTagVon, zeitraumPruefen, TERMIN_VORAUS_TAGE } from '@/lib/kita/termine'
import { termineLesen, terminAnnehmen } from '@/lib/kita/terminedaten'
import { terminMelden } from '@/lib/kita/elternpost'
import type { Postergebnis } from '@/lib/kita/elternnachricht'
import { getAppOrigin } from '@/lib/app-url'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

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

  const z = zeitraumPruefen(p.get('von'), p.get('bis'), heute, TERMIN_VORAUS_TAGE)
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
  // §354 Der Haken „Eltern eine E-Mail schicken". Geprüft, BEVOR etwas gespeichert wird.
  if (b.benachrichtigen !== undefined && typeof b.benachrichtigen !== 'boolean') {
    return fehler('„Eltern eine E-Mail schicken" ist ja oder nein.')
  }
  const { tag: heute } = jetztImBetrieb()
  const a = await terminAnnehmen({ customerId: k.customerId, locationId: b.locationId, roh: b, heute })
  if (!a.ok) return fehler(a.text, a.status, a.mehr)
  /*
   * §354 Zwei Wünsche, die sich widersprechen — abgelehnt, bevor der Termin
   * entsteht. Stillschweigend niemandem zu schreiben, hieße: Die Leitung hat
   * den Haken gesetzt, liest „angelegt" und glaubt, die Eltern wüssten es.
   */
  if (b.benachrichtigen === true && !a.wert.fuerEltern) {
    return fehler('Diesen Termin sehen die Eltern nicht — dann kann ihnen auch niemand davon schreiben. '
      + 'Entweder den Haken „Eltern sehen diesen Termin" setzen oder ohne E-Mail speichern.')
  }
  if (b.benachrichtigen === true && a.wert.teilnahme !== 'alle') {
    return fehler('Bei einem Termin mit Teilnehmerliste steht noch niemand darauf, dem zu schreiben wäre. '
      + 'Die E-Mail gibt es in der Teilnehmerliste — für die Eltern der Kinder, die dort eingetragen werden.')
  }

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
  /*
   * §354 Erst gespeichert, dann geschrieben — und ein Versand, der scheitert,
   * nimmt den Termin nicht zurück: Die Antwort sagt dann, dass die E-Mail
   * nicht hinausging, und die Leitung liest es (`postInWorten`).
   */
  let nachricht: Postergebnis | undefined
  if (b.benachrichtigen === true) {
    nachricht = await terminMelden({
      customerId: k.customerId, terminId: termin.id, heute, basis: getAppOrigin(req),
    }).catch(() => ({ konten: 0, angenommen: 0, gescheitert: true }))
    await logAudit({
      userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
      action: 'notify', entityType: 'KitaTermin', entityId: termin.id,
      customerId: k.customerId, details: { ...nachricht },
    })
  }
  return NextResponse.json({ id: termin.id, ...(nachricht ? { nachricht } : {}) }, { status: 201 })
}
