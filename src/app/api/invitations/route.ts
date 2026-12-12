import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createAndSendInvitation } from '@/lib/invitations'
import { requireRole, resolveCustomerId } from '@/lib/session'
import { allowedLocationScope, assertEmployeeAccess, assertLocationAccess } from '@/lib/scope'
import { getAppOrigin } from '@/lib/app-url'
import { istPlatzhalter } from '@/lib/belegschaft-import'
import type { Role } from '@/lib/types'

export const dynamic = 'force-dynamic'

const VALID_ROLES: Role[] = ['employee', 'admin', 'company', 'okun']

export async function GET(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  // §132 Die Liste war nicht auf den Mandanten eingegrenzt: Eine Standortleitung
  // sah die offenen Einladungen ALLER Kunden — mit Namen und E-Mail-Adressen.
  // Das ist ein Datenschutzvorfall, kein Schoenheitsfehler.
  const customerId = session.role === 'okun' ? undefined : await resolveCustomerId(session)
  if (session.role !== 'okun' && !customerId) {
    return NextResponse.json({ invitations: [] })
  }

  // Die Standortleitung sieht zusaetzlich nur ihren eigenen Standort.
  const scope = await allowedLocationScope(session)

  const invitations = await prisma.invitationToken.findMany({
    where: {
      ...(customerId ? { customerId } : {}),
      /*
       * Einladungen ohne Standort sind Verwaltungszugänge des Unternehmens.
       *
       * §399 Die Standortleitung sieht nur die Einladungen an Beschäftigte IHRES Standorts — keine ohne Standort.
       * Hier stand für alle „… oder ohne Standort": Damit sah eine Leitung auch die offene Einladung an eine neue
       * Geschäftsführung, samt dem Link, mit dem man sie annimmt.
       */
      ...(scope.kind === 'locations'
        ? (session.role === 'company'
          ? { OR: [{ locationId: { in: scope.ids } }, { locationId: null }] }
          : { locationId: { in: scope.ids }, role: 'employee' })
        : {}),
    },
    orderBy: { createdAt: 'desc' },
  })

  const origin = getAppOrigin(req)
  return NextResponse.json({
    invitations: invitations.map(inv => ({
      id: inv.id,
      email: inv.email,
      role: inv.role,
      customerName: inv.customerName,
      status: inv.usedAt ? 'accepted' : inv.expiresAt < new Date() ? 'expired' : 'pending',
      sentAt: inv.createdAt.toISOString().split('T')[0],
      // §132 Der Link gehoert dazu: Wenn die E-Mail nicht ankommt — Spamfilter,
      // Tippfehler, kein Postfach im Betrieb —, muss die Leitung ihn weitergeben
      // koennen. Sonst steht der neue Kollege vor einer Tuer ohne Klinke.
      // Nur solange die Einladung noch offen ist.
      ...(inv.usedAt ? {} : { token: inv.token, link: `${origin}/register/${inv.token}` }),
    })),
  })
}

export async function POST(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  const body = await req.json()
  const { email, role, name, customerName, customerId, employeeId, locationId } = body

  if (!email || typeof email !== 'string' || !email.trim()) {
    return NextResponse.json({ error: 'E-Mail ist erforderlich' }, { status: 400 })
  }

  /*
   * §183 An eine Platzhalteradresse wird nicht eingeladen.
   *
   * Beim Einrichten legt OKUN die Belegschaft an, bevor es die Adressen gibt —
   * mit einer Adresse auf `.invalid`, an die nichts zugestellt werden kann.
   * Wer sie in der Mitarbeiterliste anklickt und auf „Einladen" drückt, würde
   * sonst eine Einladung ins Nichts erzeugen: Der Eintrag stünde als
   * „versendet" da, bei niemandem käme etwas an, und in zwei Wochen fragt sich
   * die Leitung, warum die Kollegin sich nicht anmeldet.
   */
  if (istPlatzhalter(email.trim())) {
    return NextResponse.json({
      error: 'Für diese Person ist noch keine E-Mail-Adresse hinterlegt. '
        + 'Tragen Sie zuerst die richtige Adresse in der Personalakte ein — '
        + 'danach kann die Einladung raus.',
      code: 'KEINE_ADRESSE',
    }, { status: 400 })
  }
  if (!VALID_ROLES.includes(role)) {
    return NextResponse.json({ error: 'Ungültige Rolle' }, { status: 400 })
  }

  /*
   * §399 WER WEN WOHIN EINLADEN DARF.
   *
   * WAS HIER STAND, UND WARUM ES FALSCH WAR
   * Geprüft wurde, dass die Rolle eine der vier ist — nicht, ob die Sitzung sie vergeben darf, und Unternehmen,
   * Standort und Person kamen ungeprüft aus der Anfrage. Eine Standortleitung konnte damit eine Einladung für
   * die Rolle des BETREIBERS an ihre eigene Adresse schicken, oder eine für die Geschäftsführung eines fremden
   * Unternehmens: Wer die Einladung annimmt, ist es. Gefunden bei der Durchsicht nach der Kita-Edition
   * (`a7-mandantentrennung.mjs`); ob es je ausgenutzt wurde, weiß ich nicht.
   *
   * WAS JETZT GILT
   *   Betreiber           jede Rolle, jedes Unternehmen.
   *   Geschäftsführung    Leitung oder Beschäftigte — im EIGENEN Unternehmen, an einem seiner Standorte.
   *   Standortleitung     Beschäftigte — am EIGENEN Standort.
   * Das Unternehmen kommt für die beiden nie aus der Anfrage, sondern aus der Sitzung.
   */
  let zielKunde: string | undefined = customerId || undefined
  let zielStandort: string | undefined = locationId || undefined
  if (session.role !== 'okun') {
    const darf: Role[] = session.role === 'company' ? ['admin', 'employee'] : ['employee']
    if (!darf.includes(role)) {
      return NextResponse.json({ error: 'Diese Rolle vergibt nur OKUN.', code: 'ROLLE_NICHT_ERLAUBT' }, { status: 403 })
    }
    zielKunde = await resolveCustomerId(session)
    if (!zielKunde) return NextResponse.json({ error: 'Kein Unternehmen zugeordnet' }, { status: 403 })
    if (customerId && customerId !== zielKunde) {
      return NextResponse.json({ error: 'Unternehmen nicht gefunden' }, { status: 404 })
    }
    if (session.role === 'admin' && !zielStandort) zielStandort = session.locationId ?? undefined
    if (zielStandort) {
      const verwehrt = await assertLocationAccess(session, zielStandort)
      if (verwehrt) return verwehrt
    }
    if (employeeId) {
      const verwehrt = await assertEmployeeAccess(session, employeeId)
      if (verwehrt) return verwehrt
    }
  }

  let resolvedCustomerName = customerName
  if (zielKunde) {
    const customer = await prisma.customer.findUnique({ where: { id: zielKunde } })
    if (!customer) {
      return NextResponse.json({ error: 'Unternehmen nicht gefunden' }, { status: 400 })
    }
    resolvedCustomerName = customer.name
  }

  const invitation = await createAndSendInvitation(getAppOrigin(req), {
    email,
    role,
    name,
    customerName: resolvedCustomerName,
    customerId: zielKunde,
    employeeId,
    locationId: zielStandort,
  })

  return NextResponse.json({
    invitation: {
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      customerName: invitation.customerName,
      status: 'pending',
      sentAt: invitation.createdAt.toISOString().split('T')[0],
    },
    emailSent: invitation.emailSent,
  })
}
