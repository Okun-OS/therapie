import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { hashPassword, validatePassword } from '@/lib/auth'
import {
  getSessionFromRequest, setSessionCookie, sitzungsangabenAus,
} from '@/lib/session'
import { kitaEntschluesseln } from '@/lib/kita/kinderschluessel'
import { einladungHash } from '@/lib/kita/elternzugang'

export const dynamic = 'force-dynamic'

/**
 * §305 Die Einladung zum Eltern-Zugang ansehen und annehmen.
 *
 *   GET   wozu eingeladen wird — die Einrichtung und die eingeladene Adresse
 *   POST  { passwort }   annehmen
 *
 * OHNE ANMELDUNG ERREICHBAR, und das ist richtig so: Wer eingeladen wird,
 * hat noch kein Konto. Gesichert ist die Adresse durch den Schlüssel aus der
 * E-Mail — 256 Bit Zufall, von dem in der Datenbank nur der Hash steht.
 *
 * WARUM NICHT DIE ALLGEMEINE EINLADUNG
 * Deren Annahme schreibt das Konto zur eingeladenen Adresse NEU: Rolle,
 * Kennwort, Mitarbeiterbezug. Gibt es das Konto schon, wird es überschrieben.
 * In einer Kita ist das kein Randfall — die Erzieherin, deren eigenes Kind
 * die Einrichtung besucht, hätte beim Annehmen ihr Mitarbeiterkonto verloren.
 *
 * Deshalb zwei Fälle:
 *
 *   Es gibt noch kein Konto zu dieser Adresse → es entsteht eines, mit der
 *   Rolle `sorgeberechtigt` und dem gewählten Kennwort.
 *
 *   Es gibt schon eines → nichts daran wird angefasst. Die Person meldet sich
 *   an und bestätigt die Verknüpfung; ihr Konto behält Rolle und Kennwort
 *   und bekommt die Elternfunktionen dazu.
 *
 * WAS DIE SEITE NICHT VERRÄT
 * Den Namen des Kindes. Der Schlüssel ist ein Inhaberpapier; bis die
 * Verknüpfung steht, erfährt sein Inhaber nur, welche Einrichtung einlädt.
 */

async function einladungHolen(schluessel: string) {
  const kontakt = await prisma.kindKontakt.findUnique({
    where: { einladungHash: einladungHash(schluessel) },
  })
  if (!kontakt) return { fehler: 404 as const, text: 'Diese Einladung gibt es nicht.' }
  if (kontakt.userId) {
    return { fehler: 410 as const, text: 'Diese Einladung wurde bereits angenommen.' }
  }
  if (!kontakt.einladungBis || kontakt.einladungBis.getTime() < Date.now()) {
    return {
      fehler: 410 as const,
      text: 'Diese Einladung ist abgelaufen. Bitte die Einrichtung um eine neue.',
    }
  }
  if (kontakt.status !== 'bestaetigt' || !kontakt.sorgeberechtigt) {
    // Zwischen Einladung und Annahme widerrufen: Dann gilt sie nicht mehr.
    return { fehler: 410 as const, text: 'Diese Einladung gilt nicht mehr.' }
  }
  const email = kitaEntschluesseln(kontakt.emailVerschluesselt)
  if (!email) return { fehler: 410 as const, text: 'Diese Einladung gilt nicht mehr.' }
  return { kontakt, email }
}

async function einrichtungsname(customerId: string): Promise<string> {
  return (await prisma.orgSettings.findUnique({
    where: { customerId }, select: { organizationName: true },
  }))?.organizationName
    || (await prisma.customer.findUnique({
      where: { id: customerId }, select: { name: true },
    }))?.name
    || 'die Einrichtung'
}

export async function GET(req: NextRequest, { params }: { params: { token: string } }) {
  const e = await einladungHolen(params.token)
  if ('fehler' in e) return NextResponse.json({ error: e.text }, { status: e.fehler })

  const vorhanden = await prisma.user.findUnique({
    where: { email: e.email }, select: { id: true, customerId: true },
  })
  const sitzung = getSessionFromRequest(req)
  return NextResponse.json({
    einrichtung: await einrichtungsname(e.kontakt.customerId),
    email: e.email,
    // Gibt es das Konto schon? Das erfährt nur, wer den Schlüssel hat — also
    // wer das Postfach dieser Adresse lesen kann.
    kontoVorhanden: !!vorhanden,
    angemeldetAlsDieses: !!vorhanden && sitzung?.userId === vorhanden.id,
  })
}

export async function POST(req: NextRequest, { params }: { params: { token: string } }) {
  const e = await einladungHolen(params.token)
  if ('fehler' in e) return NextResponse.json({ error: e.text }, { status: e.fehler })
  const { kontakt, email } = e

  const vorhanden = await prisma.user.findUnique({ where: { email } })

  // ── Es gibt das Konto schon: nichts überschreiben, nur verknüpfen ───────
  if (vorhanden) {
    if (vorhanden.customerId !== kontakt.customerId || vorhanden.role === 'okun') {
      return NextResponse.json({
        error: 'Zu dieser Adresse gibt es bereits ein Konto bei einem anderen '
          + 'Unternehmen. Bitte nennen Sie der Einrichtung eine andere Adresse.',
        code: 'ANDERES_UNTERNEHMEN',
      }, { status: 409 })
    }
    const sitzung = getSessionFromRequest(req)
    if (sitzung?.userId !== vorhanden.id) {
      /*
       * Der Schlüssel allein reicht hier NICHT. Er beweist, dass jemand das
       * Postfach lesen kann — nicht, dass es die Inhaberin des Kontos ist.
       * Und anders als beim neuen Konto wählt hier niemand ein Kennwort: Die
       * Verknüpfung hinge Kinder an ein bestehendes Konto, ohne dass dessen
       * Inhaberin irgendetwas getan hätte. Verknüpft wird deshalb nur, wenn
       * sie selbst angemeldet ist.
       */
      return NextResponse.json({
        error: 'Zu dieser Adresse gibt es bereits ein Konto. Bitte melden Sie '
          + 'sich damit an und nehmen Sie die Einladung danach an.',
        code: 'ANMELDEN',
      }, { status: 401 })
    }
    await prisma.kindKontakt.update({
      where: { id: kontakt.id },
      data: { userId: vorhanden.id, einladungHash: null, einladungBis: null },
    })
    await logAudit({
      userId: vorhanden.id, userEmail: vorhanden.email, userRole: vorhanden.role,
      action: 'update', entityType: 'KindKontakt', entityId: kontakt.id,
      customerId: kontakt.customerId,
      details: { kindId: kontakt.kindId, aktion: 'zugang_verknuepft' },
    })
    return NextResponse.json({ ok: true, verknuepft: true })
  }

  // ── Es gibt noch keines: ein Eltern-Zugang entsteht ─────────────────────
  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const passwort = typeof b.passwort === 'string' ? b.passwort : ''
  const pruefung = validatePassword(passwort)
  if (!pruefung.valid) {
    return NextResponse.json({
      error: pruefung.errors?.[0] ?? 'Das Kennwort erfüllt die Anforderungen nicht.',
      anforderungen: pruefung.errors,
    }, { status: 400 })
  }

  const kunde = await prisma.customer.findUnique({
    where: { id: kontakt.customerId }, select: { name: true },
  })
  const konto = await prisma.$transaction(async db => {
    const neu = await db.user.create({
      data: {
        email,
        name: kitaEntschluesseln(kontakt.nameVerschluesselt) ?? email,
        role: 'sorgeberechtigt',
        passwordHash: await hashPassword(passwort),
        customerId: kontakt.customerId,
        customerName: kunde?.name ?? null,
      },
    })
    await db.kindKontakt.update({
      where: { id: kontakt.id },
      data: { userId: neu.id, einladungHash: null, einladungBis: null },
    })
    return neu
  })

  await logAudit({
    userId: konto.id, userEmail: konto.email, userRole: konto.role,
    action: 'create', entityType: 'Elternzugang', entityId: konto.id,
    customerId: kontakt.customerId,
    details: { kindId: kontakt.kindId, kontaktId: kontakt.id },
  })

  const res = NextResponse.json({
    ok: true, verknuepft: false,
    user: {
      id: konto.id, name: konto.name, email: konto.email, role: konto.role,
      customerId: konto.customerId ?? undefined,
    },
  }, { status: 201 })
  setSessionCookie(res, sitzungsangabenAus(konto))
  return res
}
