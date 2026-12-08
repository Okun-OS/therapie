import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest, setSessionCookie, type SessionRole } from '@/lib/session'
import { hashPassword, verifyPassword, validatePassword } from '@/lib/auth'
import {
  kennungAus, pruefeSperre, zaehleFehlversuch, versucheLoeschen,
  alteVersucheWegraeumen,
} from '@/lib/anmeldeschutz-db'

export const dynamic = 'force-dynamic'

export async function PUT(req: NextRequest) {
  const session = getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Nicht angemeldet' }, { status: 401 })

  let body: { name?: string; currentPassword?: string; newPassword?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Ungültige Anfrage' }, { status: 400 })
  }

  const user = await prisma.user.findUnique({ where: { id: session.userId } })
  if (!user) return NextResponse.json({ error: 'Nutzer nicht gefunden' }, { status: 404 })

  const updates: { name?: string; passwordHash?: string } = {}

  if (body.name !== undefined) {
    const name = body.name.trim()
    if (!name) return NextResponse.json({ error: 'Name darf nicht leer sein' }, { status: 400 })
    updates.name = name
  }

  if (body.newPassword !== undefined) {
    if (!body.currentPassword) {
      return NextResponse.json({ error: 'Aktuelles Passwort erforderlich' }, { status: 400 })
    }
    /*
     * §308 Zwei Lücken, beide an dieser Stelle, beide beim Bau der
     * Dauervollmacht aufgefallen.
     *
     * 1. Das ALTE Kennwort wurde ohne jede Bremse geprüft. Wer an ein
     *    entsperrtes Gerät kam, konnte es hier beliebig oft durchprobieren —
     *    und hatte damit genau das Kennwort, das an anderer Stelle „noch
     *    einmal" verlangt wird, um zu beweisen, dass der Mensch am Gerät der
     *    Inhaber ist: vor der Lohnabrechnung (§201) und vor dem Eintragen
     *    einer Abholperson (§308). Die Sicherung dort war so stark wie diese
     *    Stelle hier, also gar nicht. Jetzt gilt dieselbe Sperre wie bei der
     *    Anmeldung, mit derselben Kennung: Fehlversuche zählen zusammen.
     *
     * 2. Das NEUE Kennwort musste nur acht Zeichen lang sein. Beim Annehmen
     *    einer Einladung und beim Zurücksetzen gelten die vollen Regeln
     *    (`validatePassword`) — über das Profil ließ sich direkt danach
     *    „aaaaaaaa" setzen. Jetzt gilt überall dieselbe Regel.
     */
    const kennung = kennungAus(user.email, req.headers)
    const sperre = await pruefeSperre(kennung)
    if (sperre.gesperrt) {
      return NextResponse.json(
        { error: sperre.meldung, gesperrtBis: sperre.bis?.toISOString() },
        {
          status: 429,
          headers: sperre.bis
            ? {
              'Retry-After': String(Math.max(1, Math.ceil(
                (sperre.bis.getTime() - Date.now()) / 1000))),
            }
            : {},
        },
      )
    }
    const valid = await verifyPassword(body.currentPassword, user.passwordHash)
    if (!valid) {
      await zaehleFehlversuch(kennung)
      alteVersucheWegraeumen().catch(() => undefined)
      return NextResponse.json({ error: 'Aktuelles Passwort ist falsch' }, { status: 400 })
    }
    await versucheLoeschen(kennung)
    const regel = validatePassword(String(body.newPassword))
    if (!regel.valid) {
      return NextResponse.json({
        error: `Das neue Passwort erfüllt die Anforderungen nicht: ${regel.errors.join(', ')}.`,
        anforderungen: regel.errors,
      }, { status: 400 })
    }
    updates.passwordHash = await hashPassword(body.newPassword)
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ ok: true })
  }

  const updated = await prisma.user.update({ where: { id: session.userId }, data: updates })

  const res = NextResponse.json({
    ok: true,
    user: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      avatarUrl: updated.avatarUrl ?? undefined,
    },
  })

  // Refresh session cookie if name changed
  if (updates.name) {
    setSessionCookie(res, {
      userId: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role as SessionRole,
      employeeId: updated.employeeId ?? undefined,
      locationId: updated.locationId ?? undefined,
      customerId: updated.customerId ?? undefined,
      customerName: updated.customerName ?? undefined,
      bereichIds: updated.bereichIds,
    })
  }

  return res
}
