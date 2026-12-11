import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { ENTSPERRT_MINUTEN, PIN_MAX, PIN_MIN, sperrname } from '@/lib/kita/geraet'
import { fachkraefteMitPin } from '@/lib/kita/geraetedaten'
import { offenFuerAnfrage, requireGeraet } from '@/lib/kita/geraetezugang'

export const dynamic = 'force-dynamic'

/**
 * §382 Was das Gruppengerät über sich selbst weiß.
 *
 *   GET /api/geraet
 *
 * Geht auch am GESPERRTEN Gerät — daraus baut die Seite den gesperrten
 * Bildschirm. Deshalb steht hier kein Kind und keine Zahl von Kindern: nur
 * der Name der Gruppe, das Haus, ob gerade jemand entsperrt hat, und die
 * Fachkräfte, die es könnten (abgekürzt, siehe `sperrname`).
 */
export async function GET(req: NextRequest) {
  const g = await requireGeraet(req)
  if (g instanceof NextResponse) return g
  const { geraet } = g
  const jetzt = new Date()
  // Offen heißt: für DIESEN Browser. Ein zweiter mit demselben Gerätekeks sieht hier „gesperrt".
  const offen = offenFuerAnfrage(req, geraet, jetzt)

  const [gruppe, haus, fachkraefte, wer] = await Promise.all([
    prisma.planningUnit.findFirst({
      where: { id: geraet.unitId, type: 'gruppe', locationId: geraet.locationId }, select: { name: true },
    }),
    prisma.location.findUnique({ where: { id: geraet.locationId }, select: { name: true } }),
    fachkraefteMitPin(geraet),
    offen
      ? prisma.employee.findUnique({ where: { id: geraet.entsperrtVon! }, select: { name: true } })
      : Promise.resolve(null),
  ])

  return NextResponse.json({
    bezeichnung: geraet.bezeichnung,
    gruppe: gruppe?.name ?? null,
    haus: haus?.name ?? null,
    entsperrt: offen,
    entsperrtVon: wer ? sperrname(wer.name) : null,
    entsperrtBis: offen ? geraet.entsperrtBis!.toISOString() : null,
    // §383 Die Uhr des Servers dazu: Die Seite rechnet mit der DAUER bis dahin — die Uhr eines Tablets kann falsch gehen.
    jetzt: jetzt.toISOString(),
    fachkraefte,
    minuten: ENTSPERRT_MINUTEN,
    pin: { min: PIN_MIN, max: PIN_MAX },
  })
}
