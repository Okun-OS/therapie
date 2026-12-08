import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { sendEmail } from '@/lib/email'
import { getAppOrigin } from '@/lib/app-url'
import { requireKita, kontaktHolen, KITA_LEITUNG } from '@/lib/kita/zugang'
import { kitaVerschluesseln } from '@/lib/kita/kinderschluessel'
import { neueEinladung, emailOderNull, EINLADUNG_TAGE } from '@/lib/kita/elternzugang'
import { elternzugangLoesen } from '@/lib/kita/loeschkonzept'
import { einladungstext } from '@/lib/kita/elterntexte'

export const dynamic = 'force-dynamic'

/**
 * §305 Den Eltern-Zugang eines Kontakts einladen oder entziehen.
 *
 *   POST   { email }   die Einladung verschicken (oder erneut verschicken)
 *   DELETE             den Zugang entziehen
 *
 * WER EINEN ZUGANG BEKOMMEN KANN
 * Nur ein BESTÄTIGTER SORGEBERECHTIGTER Kontakt. Eine Abholberechtigte holt
 * ab — sie meldet das Kind nicht ab und trägt keine weiteren Abholer ein.
 *
 * WAS IN DER E-MAIL STEHT, UND WAS NICHT
 * Der Name der Einrichtung und der Verweis. NICHT der Name des Kindes: Die
 * Adresse tippt ein Mensch ein, und ein Tippfehler schickt die Nachricht an
 * einen Fremden. Der erfährt dann, dass eine Kita ihn anschreibt — nicht,
 * wessen Kind dort ist.
 *
 * WAS DIE ANTWORT NICHT ENTHÄLT
 * Den Verweis selbst. Die Einladung beweist, dass ihr Empfänger das Postfach
 * lesen kann. Stünde der Verweis auch in der Antwort an die Leitung, bewiese
 * er das nicht mehr.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const kontakt = await kontaktHolen(k, params.id)
  if (kontakt instanceof NextResponse) return kontakt

  const fehler = (text: string, status = 400) =>
    NextResponse.json({ error: text }, { status })

  if (kontakt.status !== 'bestaetigt' || !kontakt.sorgeberechtigt) {
    return fehler('Einen Zugang bekommen nur bestätigte Sorgeberechtigte.', 409)
  }
  if (kontakt.userId) {
    return fehler('Dieser Kontakt hat bereits einen Zugang.', 409)
  }

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const email = emailOderNull(b.email)
  if (!email) return fehler('Bitte eine gültige E-Mail-Adresse angeben.')

  const einladung = neueEinladung()
  await prisma.kindKontakt.update({
    where: { id: kontakt.id },
    data: {
      emailVerschluesselt: kitaVerschluesseln(email),
      einladungHash: einladung.hash,
      einladungBis: einladung.bis,
      eingeladenAm: new Date(),
    },
  })

  const einrichtung = (await prisma.orgSettings.findUnique({
    where: { customerId: k.customerId }, select: { organizationName: true },
  }))?.organizationName
    || (await prisma.customer.findUnique({
      where: { id: k.customerId }, select: { name: true },
    }))?.name
    || 'Ihre Einrichtung'

  let gesendet = true
  try {
    const n = einladungstext(einrichtung, EINLADUNG_TAGE)
    await sendEmail(email, n.titel, n.text, {
      ctaUrl: `${getAppOrigin(req)}/eltern/einladung/${einladung.schluessel}`,
      ctaLabel: 'Zugang einrichten',
      ablehnungMelden: true,
    })
  } catch {
    gesendet = false
  }

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KindKontakt', entityId: kontakt.id,
    customerId: k.customerId,
    // Weder die Adresse noch ein Name — nur, dass eingeladen wurde.
    details: { kindId: kontakt.kindId, aktion: 'zugang_eingeladen', gesendet },
  })

  return NextResponse.json({
    ok: true, gesendet,
    gueltigBis: einladung.bis,
    ...(gesendet ? {} : {
      hinweis: 'Die E-Mail konnte nicht zugestellt werden. Bitte die Adresse '
        + 'prüfen und noch einmal einladen.',
    }),
  })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const kontakt = await kontaktHolen(k, params.id)
  if (kontakt instanceof NextResponse) return kontakt

  // Verknüpfung, Adresse und offene Einladung fallen; ein reines
  // Eltern-Konto, an dem jetzt kein Kind mehr hängt, verschwindet.
  const kontoEntfernt = await elternzugangLoesen(kontakt.id)

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KindKontakt', entityId: kontakt.id,
    customerId: k.customerId,
    details: { kindId: kontakt.kindId, aktion: 'zugang_entzogen', kontoEntfernt },
  })
  return NextResponse.json({ ok: true, kontoEntfernt })
}
