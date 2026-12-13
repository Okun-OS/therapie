import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, KITA_LEITUNG, type KitaSitzung } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { meldungZumStichtag } from '@/lib/kita/nachweise'
import { istTag } from '@/lib/kita/auswertung'

export const dynamic = 'force-dynamic'

/**
 * §316 Die Jahresmeldung nach §47 Abs. 1 SGB VIII.
 *
 *   GET  ?locationId=…&stichtag=JJJJ-MM-TT   die Zahl zum Stichtag — eine Vorschau,
 *                                            dazu die schon festgehaltenen Meldungen
 *   POST { locationId, stichtag[, gesehen] } festhalten
 *
 * „Die Zahl der belegten Plätze ist jährlich einmal zu melden." Gezählt
 * werden die Betreuungsverträge, die am Stichtag laufen — nicht, wer an dem
 * Tag da war.
 *
 * WELCHER STICHTAG
 * Den nennt die Behörde, an die gemeldet wird, nicht dieses Programm. Die
 * Oberfläche schlägt den 1. März vor (der Stichtag der Kinder- und
 * Jugendhilfestatistik); verbindlich ist das nicht, und deshalb lässt er
 * sich frei wählen.
 *
 * VORSCHAU UND FESTHALTEN SIND ZWEIERLEI
 * Die Vorschau rechnet jedes Mal neu — aus dem, was HEUTE in den Akten
 * steht. Trägt die Leitung morgen ein Kind rückwirkend nach, ändert sich die
 * Zahl für denselben Stichtag. Was gemeldet WURDE, muss aber stehen bleiben:
 * Deshalb wird die Meldung beim Festhalten als Zahl gespeichert und danach
 * nicht mehr angefasst. Je Haus und Stichtag gibt es genau eine.
 *
 * GERECHNET WIRD AUF DEM SERVER
 * `POST` nimmt Haus und Stichtag entgegen. Was festgehalten wird, hat der
 * Server im selben Augenblick selbst gezählt — eine mitgeschickte Zahl wird
 * nie gespeichert.
 *
 * … ABER NICHT AN DEM VORBEI, WAS DIE LEITUNG GESEHEN HAT
 * Die Seite schickt die Zahl mit, die sie zeigt (`gesehen`). Zählt der
 * Server inzwischen anders — die Seite stand seit dem Vormittag offen, und
 * eine Kollegin hat ein Kind nachgetragen —, dann wird NICHT festgehalten:
 * 409, mit der neuen Zahl. Sonst stünde unwiderruflich eine Meldung da, die
 * die Leitung so nie vor sich hatte; und ändern lässt sie sich danach nicht.
 * `gesehen` ist ein Vergleichswert, kein Auftrag: Gespeichert wird in jedem
 * Fall die Zählung des Servers. Ohne `gesehen` zählt er wie zuvor allein.
 */

async function haus(k: KitaSitzung, locationId: unknown) {
  if (typeof locationId !== 'string' || !k.standortIds.includes(locationId)) return null
  return prisma.location.findFirst({
    where: { id: locationId, customerId: k.customerId }, select: { id: true, name: true },
  })
}
const nichtDa = () => NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })

/** Ein Stichtag muss ein Kalendertag sein und darf nicht in der Zukunft liegen. */
function stichtagPruefen(wert: unknown, heute: string): { ok: true; tag: string } | { ok: false; text: string } {
  if (!istTag(wert)) return { ok: false, text: 'Der Stichtag muss ein Datum in der Form JJJJ-MM-TT sein.' }
  if (wert > heute) {
    return { ok: false, text: 'Der Stichtag liegt in der Zukunft — gemeldet wird, was war, nicht was sein wird.' }
  }
  if (wert < '2000-01-01') return { ok: false, text: 'Der Stichtag liegt zu weit zurück.' }
  return { ok: true, tag: wert }
}

export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const p = new URL(req.url).searchParams
  const orte = await prisma.location.findMany({
    where: { id: { in: k.standortIds } }, select: { id: true, name: true }, orderBy: { name: 'asc' },
  })
  const ort = await haus(k, p.get('locationId') ?? orte[0]?.id)
  if (!ort) return nichtDa()

  const { tag: heute } = jetztImBetrieb()
  const festgehalten = await prisma.kitaJahresmeldung.findMany({
    where: { customerId: k.customerId, locationId: ort.id },
    orderBy: { stichtag: 'desc' },
    select: { id: true, stichtag: true, belegt: true, createdAt: true },
  })

  // Ohne Stichtag: nur die Liste — die Seite fragt dann mit ihrem Vorschlag nach.
  const roh = p.get('stichtag')
  if (roh === null) {
    return NextResponse.json({ heute, standorte: orte, locationId: ort.id, vorschau: null, festgehalten })
  }
  const s = stichtagPruefen(roh, heute)
  if (!s.ok) return NextResponse.json({ error: s.text }, { status: 400 })

  return NextResponse.json({
    heute, standorte: orte, locationId: ort.id,
    vorschau: await meldungZumStichtag(k.customerId, ort.id, s.tag),
    /** Gibt es für diesen Stichtag schon eine festgehaltene Meldung? */
    schonFestgehalten: festgehalten.find(f => f.stichtag === s.tag)?.id ?? null,
    festgehalten,
  })
}

export async function POST(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const ort = await haus(k, b.locationId)
  if (!ort) return nichtDa()

  const { tag: heute } = jetztImBetrieb()
  const s = stichtagPruefen(b.stichtag, heute)
  if (!s.ok) return NextResponse.json({ error: s.text }, { status: 400 })

  if (b.gesehen !== undefined && !(Number.isInteger(b.gesehen) && (b.gesehen as number) >= 0)) {
    return NextResponse.json({ error: 'gesehen muss eine ganze Zahl sein.' }, { status: 400 })
  }

  const m = await meldungZumStichtag(k.customerId, ort.id, s.tag)
  if (b.gesehen !== undefined && b.gesehen !== m.belegt) {
    // Gibt es die Meldung schon, ist DAS die Auskunft — nicht der Unterschied
    // zu einer Zählung, die ohnehin nichts mehr ändert.
    const da = await prisma.kitaJahresmeldung.findFirst({
      where: { locationId: ort.id, stichtag: s.tag }, select: { id: true },
    })
    if (!da) {
      return NextResponse.json({
        error: `Die Zahl hat sich geändert: jetzt ${m.belegt}, eben noch ${b.gesehen}. An den Akten wurde `
          + 'inzwischen etwas geändert — bitte die neue Zahl ansehen und dann festhalten.',
        grund: 'zahl_geaendert', belegt: m.belegt,
      }, { status: 409 })
    }
  }
  try {
    const zeile = await prisma.kitaJahresmeldung.create({
      data: {
        customerId: k.customerId, locationId: ort.id, stichtag: s.tag, belegt: m.belegt,
        nachGruppe: m.nachGruppe, nachAlter: m.nachAlter.map(a => ({ gruppe: a.gruppe, belegt: a.belegt })),
        erstelltVon: k.session.userId,
      },
    })
    await logAudit({
      userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
      action: 'create', entityType: 'KitaJahresmeldung', entityId: zeile.id,
      customerId: k.customerId, details: { locationId: ort.id, stichtag: s.tag, belegt: m.belegt },
    })
    return NextResponse.json({ meldung: { id: zeile.id, stichtag: zeile.stichtag, belegt: zeile.belegt } }, { status: 201 })
  } catch (e) {
    // Die Eindeutigkeit je Haus und Stichtag hält die DATENBANK — zwei
    // gleichzeitige Klicks ergeben eine Meldung und eine Absage, nicht zwei.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      const da = await prisma.kitaJahresmeldung.findFirst({
        where: { locationId: ort.id, stichtag: s.tag }, select: { id: true, belegt: true },
      })
      return NextResponse.json({
        error: 'Für diesen Stichtag ist schon eine Meldung festgehalten. Sie bleibt, wie sie ist — '
          + 'was gemeldet wurde, lässt sich nicht nachträglich ändern.',
        grund: 'schon_festgehalten', id: da?.id ?? null, belegt: da?.belegt ?? null,
      }, { status: 409 })
    }
    throw e
  }
}
