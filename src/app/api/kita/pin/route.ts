import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, KITA_LEITUNG, KITA_TEAM } from '@/lib/kita/zugang'
import { PIN_MAX, PIN_MIN, pinPruefen } from '@/lib/kita/geraet'
import { geraetImHausVon, pinEntziehen, pinSetzen, pinStand } from '@/lib/kita/geraetedaten'

export const dynamic = 'force-dynamic'

/**
 * §382 Die PIN für das Gruppengerät.
 *
 *   GET    /api/kita/pin                  habe ich eine, ruht sie gerade — und steht in meinem Haus ein Gerät?
 *   PUT    /api/kita/pin  { pin }         die eigene PIN festlegen oder ändern
 *   DELETE /api/kita/pin                  die eigene PIN löschen
 *   DELETE /api/kita/pin?employeeId=…     Leitung: die PIN einer Fachkraft ihres Hauses entziehen
 *
 * Festlegen kann eine PIN nur, wer selbst angemeldet ist — mit Passwort, an
 * einem eigenen Gerät. Am Gruppengerät geht keiner dieser Wege: Sie stehen
 * nicht in `GERAETEWEGE`. Sonst ließe sich an einem entsperrten Tablet die
 * PIN der Kollegin überschreiben, die es offen gelassen hat.
 *
 * Die PIN selbst kommt nie zurück und steht in keinem Protokoll.
 */
const OHNE_PERSON = 'Dieser Zugang ist keinem Mitarbeiter zugeordnet — eine PIN gehört immer zu einer Person.'

export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k
  if (!k.session.employeeId) {
    return NextResponse.json({
      moeglich: false, gesetzt: false, gesetztAm: null, pauseBis: null, geraetImHaus: false, min: PIN_MIN, max: PIN_MAX,
    })
  }
  // §385 `geraetImHaus`: Die Karte für die eigene PIN zeigt sich nur, wo ein Tablet steht (oder schon eine PIN da ist).
  const [stand, geraetImHaus] = await Promise.all([
    pinStand(k.session.employeeId), geraetImHausVon(k.customerId, k.session.employeeId),
  ])
  return NextResponse.json({ moeglich: true, ...stand, geraetImHaus, min: PIN_MIN, max: PIN_MAX })
}

export async function PUT(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k
  if (!k.session.employeeId) return NextResponse.json({ error: OHNE_PERSON }, { status: 403 })

  const b = await req.json().catch(() => ({}))
  const p = pinPruefen(b?.pin)
  if (!p.ok) return NextResponse.json({ error: p.fehler }, { status: 400 })

  await pinSetzen(k.customerId, k.session.employeeId, p.pin)
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KitaPin', entityId: k.session.employeeId, customerId: k.customerId,
  })
  return NextResponse.json({ ok: true, ...(await pinStand(k.session.employeeId)) })
}

export async function DELETE(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k

  const fremd = new URL(req.url).searchParams.get('employeeId')
  let employeeId = k.session.employeeId ?? null
  if (fremd && fremd !== employeeId) {
    if (!KITA_LEITUNG.includes(k.session.role)) {
      return NextResponse.json({ error: 'Die PIN einer anderen Person kann nur die Leitung entziehen.' }, { status: 403 })
    }
    // Fremd und unbekannt sehen gleich aus.
    const person = await prisma.employee.findFirst({
      where: { id: fremd, customerId: k.customerId, locationId: { in: k.standortIds } }, select: { id: true },
    })
    if (!person) return NextResponse.json({ error: 'Person nicht gefunden' }, { status: 404 })
    employeeId = person.id
  }
  if (!employeeId) return NextResponse.json({ error: OHNE_PERSON }, { status: 403 })

  const entfernt = await pinEntziehen(employeeId)
  if (entfernt > 0) {
    await logAudit({
      userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
      action: 'delete', entityType: 'KitaPin', entityId: employeeId, customerId: k.customerId,
    })
  }
  return NextResponse.json({ ok: true, entfernt })
}
