import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import {
  requireKita, kindHolen, kindImZugriff, zugriffFesthalten,
  KITA_LEITUNG, KITA_TEAM,
} from '@/lib/kita/zugang'
import {
  kitaEntschluesseln, kitaVerschluesseln, kitaVerschluesselnOderNull,
} from '@/lib/kita/kinderschluessel'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { darfAbholen } from '@/lib/kita/tagesliste'
import { kontaktPruefen } from '@/lib/kita/kontakt'
import { angabenFuerDieGruppe } from '@/lib/kita/aktenfelderdaten'

export const dynamic = 'force-dynamic'

/**
 * §301 Die Kontakte eines Kindes.
 *
 *   GET   für die Fachkraft im Dienst und die Leitung — MIT Telefonnummern
 *   POST  die Leitung trägt einen Kontakt ein
 *
 * WARUM DIE NUMMERN HIER STEHEN UND NICHT IN DER GRUPPENLISTE
 * Die Liste braucht Namen: wer darf heute abholen. Nummern braucht man, wenn
 * ein Kind sich wehgetan hat oder um 17 Uhr noch da ist — für EIN Kind. Sie
 * stehen deshalb nur hier, und jeder Abruf wird mit dem Kind festgehalten.
 * So bleibt nachvollziehbar, wer wann wessen Nummer geöffnet hat.
 *
 * Die Fachkraft sieht nur BESTÄTIGTE Kontakte: Was Eltern gemeldet haben und
 * die Einrichtung noch nicht bestätigt hat, ist an der Tür ohne Bedeutung
 * und gehört nicht auf ihr Telefon.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k

  const { tag } = jetztImBetrieb()
  const notausgang = new URL(req.url).searchParams.get('notausgang') === '1'
  const z = await kindImZugriff(k, params.id, tag, { notausgang })
  if (!z.ok) return z.antwort

  const [kontakte, angaben] = await Promise.all([
    prisma.kindKontakt.findMany({
      where: { kindId: z.kind.id, status: 'bestaetigt' },
      orderBy: { createdAt: 'asc' },
    }),
    /*
     * §328 Was der Träger für die GRUPPE freigegeben hat (eine Schwimmerlaubnis, eine Allergie) — Name und
     * Eintrag, nicht mehr. Es steht hier und nicht in der Gruppenliste, aus demselben Grund wie die Nummern:
     * Man braucht es für EIN Kind, und der Abruf wird mit dem Kind festgehalten.
     */
    angabenFuerDieGruppe(k.customerId, z.kind.id),
  ])

  await zugriffFesthalten(k, z.weg === 'notausgang' ? 'notausgang' : 'kontakte', {
    kindId: z.kind.id, unitId: z.unitId,
  })

  return NextResponse.json({
    kind: { id: z.kind.id, vorname: z.kind.vorname, nachname: z.kind.nachname },
    angaben,
    kontakte: kontakte.map(c => ({
      id: c.id,
      name: kitaEntschluesseln(c.nameVerschluesselt),
      verhaeltnis: kitaEntschluesseln(c.verhaeltnisVerschluesselt),
      telefon: kitaEntschluesseln(c.telefonVerschluesselt),
      sorgeberechtigt: c.sorgeberechtigt,
      notfallkontakt: c.notfallkontakt,
      darfHeuteAbholen: darfAbholen(c, tag),
    })),
  })
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const kind = await kindHolen(k, params.id)
  if (kind instanceof NextResponse) return kind

  const roh = await req.json().catch(() => ({})) as Record<string, unknown>
  const p = kontaktPruefen(roh)
  if (!p.ok) return NextResponse.json({ error: p.text }, { status: 400 })

  /*
   * Trägt die LEITUNG ein, ist der Kontakt damit bestätigt — sie ist die
   * Einrichtung. Der Zustand „gemeldet" ist für das, was Eltern selbst
   * eintragen (Stufe 2): Dann steht zwischen der Meldung und der Tür eine
   * zweite Person.
   */
  const jetzt = new Date()
  const kontakt = await prisma.kindKontakt.create({
    data: {
      kindId: kind.id, customerId: k.customerId,
      nameVerschluesselt: kitaVerschluesseln(p.kontakt.name),
      verhaeltnisVerschluesselt: kitaVerschluesselnOderNull(p.kontakt.verhaeltnis),
      telefonVerschluesselt: kitaVerschluesselnOderNull(p.kontakt.telefon),
      sorgeberechtigt: p.kontakt.sorgeberechtigt,
      abholberechtigt: p.kontakt.abholberechtigt,
      notfallkontakt: p.kontakt.notfallkontakt,
      abholenVon: p.kontakt.abholenVon,
      abholenBis: p.kontakt.abholenBis,
      status: 'bestaetigt',
      eingetragenVon: k.session.userId,
      bestaetigtVon: k.session.userId,
      bestaetigtAm: jetzt,
    },
  })

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'create', entityType: 'KindKontakt', entityId: kontakt.id,
    customerId: k.customerId,
    // Kennungen und Schalter — nie Name oder Nummer.
    details: {
      kindId: kind.id,
      sorgeberechtigt: kontakt.sorgeberechtigt,
      abholberechtigt: kontakt.abholberechtigt,
      notfallkontakt: kontakt.notfallkontakt,
      abholenBis: kontakt.abholenBis,
    },
  })

  return NextResponse.json({ kontakt: { id: kontakt.id } }, { status: 201 })
}
