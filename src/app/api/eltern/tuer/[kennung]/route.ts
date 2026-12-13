import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireEltern } from '@/lib/kita/elternzugang'
import { elternuebersicht } from '@/lib/kita/elterndaten'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { gruppeAm, tuerschritt, minutenZwischen } from '@/lib/kita/tagesliste'
import { istTuerkennung } from '@/lib/kita/tuer'

export const dynamic = 'force-dynamic'

/**
 * §312 Was ein Elternteil an dieser Tür tun kann.
 *
 *   GET /api/eltern/tuer/<kennung>
 *
 * NUR LESEN. Diese Adresse ändert nichts — auch nicht, wenn das Telefon sie
 * beim Dranhalten von selbst öffnet, ein Messenger eine Vorschau lädt oder
 * ein Browser sie vorausholt. Gemeldet wird erst mit einer eigenen Anfrage
 * (`POST /api/eltern/meldung`), die die Seite nach dem Laden stellt.
 *
 * WAS SIE ANTWORTET
 * Die eigenen Kinder, die an diese Tür gehören, und für jedes den Schritt,
 * den ein Tipp bedeuten würde: „ist da", „ist weg" oder „fragen". Gehört das
 * Schild zu einer Gruppe, sind es die Kinder dieser Gruppe; hängt es am
 * Eingang, alle Kinder des Hauses.
 *
 * WAS SIE NICHT VERRÄT
 * Ohne Anmeldung nichts (401). Einem Angemeldeten ohne Kind nichts (403).
 * Und ein Schild eines ANDEREN Trägers gibt es für diesen Zugang nicht
 * (404) — genau wie eines, das abgeschaltet ist, und eine Kennung, die
 * nie vergeben wurde. Alle drei sehen gleich aus.
 */
export async function GET(req: NextRequest, { params }: { params: { kennung: string } }) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  const ungueltig = NextResponse.json({
    error: 'Dieses Schild ist nicht (mehr) gültig. Bitte in der Einrichtung Bescheid sagen.',
    code: 'SCHILD_UNGUELTIG',
  }, { status: 404 })
  if (!istTuerkennung(params.kennung)) return ungueltig
  const schild = await prisma.kitaTuerschild.findFirst({
    where: { kennung: params.kennung, customerId: e.customerId, aktiv: true },
  })
  if (!schild) return ungueltig

  const { tag, uhrzeit } = jetztImBetrieb()
  const ids = e.kinder.map(k => k.kindId)
  const [uebersicht, orte, zugehoerig, gruppe] = await Promise.all([
    elternuebersicht(e, tag),
    prisma.kind.findMany({ where: { id: { in: ids } }, select: { id: true, locationId: true } }),
    prisma.kindGruppe.findMany({
      where: { kindId: { in: ids } }, select: { kindId: true, unitId: true, von: true, bis: true },
    }),
    schild.unitId
      ? prisma.planningUnit.findUnique({ where: { id: schild.unitId }, select: { name: true } }) : null,
  ])

  const anDieserTuer = (kindId: string) => {
    if (orte.find(o => o.id === kindId)?.locationId !== schild.locationId) return false
    if (!schild.unitId) return true
    return gruppeAm(zugehoerig.filter(z => z.kindId === kindId), tag) === schild.unitId
  }

  const kinder = uebersicht.filter(k => anDieserTuer(k.id)).map(k => {
    // Wie lange das Kind schon da ist: vom bestätigten offenen Aufenthalt an.
    const offen = k.heute.aufenthalte.find(a => !a.gehen && a.bestaetigt)
    return {
      id: k.id, vorname: k.vorname, nachname: k.nachname, gruppe: k.gruppe,
      stand: k.heute.stand,
      aufenthalte: k.heute.aufenthalte,
      gemeldet: k.heute.gemeldet,
      abholungGemeldet: k.heute.abholungGemeldet,
      abgemeldet: k.heute.abgemeldet ? { bis: k.heute.abgemeldet.bis } : null,
      schritt: tuerschritt(k.heute.stand, !!k.heute.abholungGemeldet,
        offen ? minutenZwischen(offen.kommen, uhrzeit) : NaN),
    }
  })

  return NextResponse.json({
    tag, jetzt: uhrzeit,
    schild: { bezeichnung: schild.bezeichnung, gruppe: gruppe?.name ?? null },
    kinder,
    // Eigene Kinder, die nicht an diese Tür gehören — eine Zahl, damit die
    // Seite sagen kann: „Ihre anderen Kinder finden Sie unter Meine Kinder."
    andere: uebersicht.length - kinder.length,
  })
}
