import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { getOrgSettings } from '@/lib/okun-platform-entities'
import { requireKita, nurTraeger } from '@/lib/kita/zugang'
import { kitaAufraeumen } from '@/lib/kita/loeschkonzept'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'

export const dynamic = 'force-dynamic'

/**
 * §300 Die abgelaufenen Fristen der Kinderdaten räumen — ausdrücklich.
 *
 *   POST /api/kita/aufraeumen
 *
 * Der Lauf geschieht ohnehin einmal am Tag, angestoßen von der Übersicht
 * der Leitung. Diese Schnittstelle ist für den Träger, der es JETZT wissen
 * will: Sie räumt und sagt, was sie getan hat — in Zahlen, ohne einen Namen.
 *
 * Der Stichtag kommt vom Server und aus den Einstellungen des Trägers. Er
 * lässt sich nicht mitschicken: Eine Anfrage, die „räume alles bis gestern"
 * sagen könnte, wäre ein Löschknopf für die Unterlagen nach §47 SGB VIII.
 */
export async function POST(req: NextRequest) {
  const k = await requireKita(req, ['company'])
  if (k instanceof NextResponse) return k
  const gesperrt = nurTraeger(k)
  if (gesperrt) return gesperrt

  const { tag } = jetztImBetrieb()
  const bericht = await kitaAufraeumen(k.customerId, tag)

  await getOrgSettings(k.customerId)
  await prisma.orgSettings.update({
    where: { customerId: k.customerId }, data: { kitaAufgeraeumtAm: tag },
  })

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'delete', entityType: 'KitaAufraeumen', customerId: k.customerId,
    details: { ...bericht },
  })
  return NextResponse.json({ bericht })
}
