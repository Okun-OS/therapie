import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole, resolveCustomerId } from '@/lib/session'
import { logAudit } from '@/lib/audit'
import { verschluesseln, schluesselEnde } from '@/lib/geheimnis'
import { BOERSEN, boerse, istBoersenId } from '@/lib/jobboerse'
import { kontenHolen, BoersenFehler } from '@/lib/jobboerse-abruf'

export const dynamic = 'force-dynamic'

/**
 * §292 Die Zugänge zu den drei Jobbörsen.
 *
 *   GET     Welche Börsen gibt es, und welche sind eingerichtet?
 *   PUT     { boerse, schluessel, accountId? } — Schlüssel hinterlegen
 *   DELETE  ?boerse=… — Zugang entfernen
 *
 * WER DARF DAS
 * Dieselben Rollen wie beim Ausschreiben einer Stelle: Standortleitung,
 * Unternehmensebene, OKUN. Ein Schlüssel für eine Jobbörse gehört zum
 * Recruiting, nicht zur Verwaltung des Systems.
 *
 * WAS NIE HERAUSGEHT
 * Der Schlüssel selbst. Weder im GET noch sonst wo — es gibt keinen Weg, ihn
 * über diese Schnittstelle wieder zu lesen. Gezeigt werden die letzten vier
 * Zeichen, damit jemand erkennt, welcher hinterlegt ist. Wer ihn ändern
 * will, trägt einen neuen ein; wer ihn nachlesen will, holt ihn im
 * Kundenportal der Börse.
 */

export async function GET(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  const customerId = await resolveCustomerId(session)
  if (!customerId) {
    return NextResponse.json({ error: 'Dieser Zugang gehört zu keinem Unternehmen.' },
      { status: 400 })
  }

  const zugaenge = await prisma.jobboersenZugang.findMany({ where: { customerId } })

  return NextResponse.json({
    boersen: BOERSEN.map(b => {
      const z = zugaenge.find(x => x.boerse === b.id)
      return {
        id: b.id,
        name: b.name,
        schluesselQuelle: b.schluesselQuelle,
        /*
         * §292 Dass die Adresse zweier Börsen nicht nachgelesen, sondern
         * nach dem Muster gebildet ist, steht in der Oberfläche. Eine
         * Vermutung, die wie eine Tatsache aussieht, ist die teuerste Sorte
         * Fehler — hier kostet sie einen Abend Fehlersuche beim Kunden.
         */
        adresseGeprueft: b.adresseGeprueft,
        eingerichtet: Boolean(z),
        schluesselEnde: z?.schluesselEnde ?? null,
        accountId: z?.accountId ?? null,
        accountName: z?.accountName ?? null,
        aktiv: z?.aktiv ?? false,
        zuletztGeholt: z?.zuletztGeholt ?? null,
        letzterFehler: z?.letzterFehler ?? null,
      }
    }),
  })
}

export async function PUT(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  const customerId = await resolveCustomerId(session)
  if (!customerId) {
    return NextResponse.json({ error: 'Dieser Zugang gehört zu keinem Unternehmen.' },
      { status: 400 })
  }

  const body = await req.json().catch(() => ({})) as {
    boerse?: string; schluessel?: string; accountId?: string; aktiv?: boolean
  }

  if (!istBoersenId(body.boerse)) {
    return NextResponse.json({ error: 'Unbekannte Jobbörse.' }, { status: 400 })
  }
  const b = boerse(body.boerse)!

  /*
   * Nur umschalten (aktiv/inaktiv), ohne neuen Schlüssel — dafür muss schon
   * einer hinterlegt sein.
   */
  if (typeof body.aktiv === 'boolean' && !body.schluessel) {
    const vorhanden = await prisma.jobboersenZugang.findUnique({
      where: { customerId_boerse: { customerId, boerse: b.id } },
    })
    if (!vorhanden) {
      return NextResponse.json({ error: 'Für diese Börse ist kein Schlüssel hinterlegt.' },
        { status: 404 })
    }
    await prisma.jobboersenZugang.update({
      where: { id: vorhanden.id }, data: { aktiv: body.aktiv },
    })
    return NextResponse.json({ gespeichert: true, aktiv: body.aktiv })
  }

  const schluessel = String(body.schluessel ?? '').trim()
  if (!schluessel) {
    return NextResponse.json({ error: 'Bitte den API-Schlüssel eintragen.' }, { status: 400 })
  }

  /*
   * §292 ERST PROBIEREN, DANN SPEICHERN.
   *
   * Ein Schlüssel, der nicht funktioniert, wird gar nicht erst abgelegt.
   * Sonst stünde in der Oberfläche „eingerichtet", und erst beim nächsten
   * Abruf — womöglich Tage später — fiele auf, dass nie etwas kam. Das ist
   * dieselbe Überlegung wie bei der Gerätesperre in §288: keine Einrichtung,
   * die erst später zeigt, ob sie taugt.
   */
  let konten
  try {
    konten = await kontenHolen(b, schluessel)
  } catch (fehler) {
    if (fehler instanceof BoersenFehler) {
      return NextResponse.json({ error: fehler.klartext }, { status: 400 })
    }
    return NextResponse.json({ error: `${b.name}: Der Schlüssel ließ sich nicht prüfen.` },
      { status: 400 })
  }

  if (konten.length === 0) {
    return NextResponse.json({
      error: `${b.name}: Der Schlüssel wurde angenommen, aber es hängt kein Konto `
        + 'daran. Bitte im Kundenportal der Börse nachsehen.',
    }, { status: 400 })
  }

  /*
   * Welches Konto? Steht eines in der Anfrage, muss es dem Schlüssel
   * gehören — sonst könnte jemand eine fremde Kennung hineinschreiben.
   * Sonst das erste; bei mehreren wählt die Oberfläche danach.
   */
  const gewuenscht = String(body.accountId ?? '').trim()
  const konto = gewuenscht
    ? konten.find(k => k.identifier === gewuenscht)
    : konten[0]
  if (!konto) {
    return NextResponse.json({
      error: `${b.name}: Dieses Konto gehört nicht zu dem Schlüssel.`,
    }, { status: 400 })
  }

  await prisma.jobboersenZugang.upsert({
    where: { customerId_boerse: { customerId, boerse: b.id } },
    create: {
      customerId, boerse: b.id,
      schluessel: verschluesseln(schluessel),
      schluesselEnde: schluesselEnde(schluessel),
      accountId: konto.identifier, accountName: konto.display,
      aktiv: body.aktiv ?? true, letzterFehler: null,
    },
    update: {
      schluessel: verschluesseln(schluessel),
      schluesselEnde: schluesselEnde(schluessel),
      accountId: konto.identifier, accountName: konto.display,
      aktiv: body.aktiv ?? true, letzterFehler: null,
    },
  })

  await logAudit({
    userId: session.userId, userEmail: session.email, userRole: session.role,
    action: 'update', entityType: 'jobboersen_zugang', entityId: b.id,
    customerId,
    // Der Schlüssel gehört nirgendwohin, auch nicht ins Protokoll.
    details: { boerse: b.id, konto: konto.identifier },
  })

  return NextResponse.json({
    gespeichert: true,
    konten,
    gewaehlt: { accountId: konto.identifier, accountName: konto.display },
  })
}

export async function DELETE(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  const customerId = await resolveCustomerId(session)
  if (!customerId) {
    return NextResponse.json({ error: 'Dieser Zugang gehört zu keinem Unternehmen.' },
      { status: 400 })
  }

  const id = req.nextUrl.searchParams.get('boerse')
  if (!istBoersenId(id)) {
    return NextResponse.json({ error: 'Unbekannte Jobbörse.' }, { status: 400 })
  }

  await prisma.jobboersenZugang.deleteMany({ where: { customerId, boerse: id } })
  /*
   * Die abgerufenen Anzeigen gehen mit. Sie stammen aus diesem Zugang; sie
   * stehenzulassen hieße, Zahlen zu zeigen, die niemand mehr auffrischen
   * kann — und die mit jedem Tag weiter danebenliegen.
   */
  await prisma.jobboersenAnzeige.deleteMany({ where: { customerId, boerse: id } })

  await logAudit({
    userId: session.userId, userEmail: session.email, userRole: session.role,
    action: 'delete', entityType: 'jobboersen_zugang', entityId: id,
    customerId, details: { boerse: id },
  })

  return NextResponse.json({ geloescht: true })
}
