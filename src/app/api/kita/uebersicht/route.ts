import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, zugriffFesthalten, KITA_LEITUNG } from '@/lib/kita/zugang'
import { tageslisteLaden, jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { gruppeAm } from '@/lib/kita/tagesliste'
import { taeglichAufraeumen } from '@/lib/kita/loeschkonzept'

export const dynamic = 'force-dynamic'

/**
 * §301 „Heute" — die Übersicht der Leitung über alle Gruppen.
 *
 *   GET /api/kita/uebersicht?locationId=
 *
 * Die Leitung ist nicht an einen Dienst gebunden: Sie trägt die Aufsicht
 * über das ganze Haus und sitzt am Rechner im Büro, nicht mit dem privaten
 * Telefon auf dem Sofa. Festgehalten wird der Abruf trotzdem.
 *
 * Die Antwort nennt je Gruppe Zahlen — keine Namen. Namen stehen hier nur
 * an einer Stelle: bei den Kindern ohne Gruppe, weil genau die sonst
 * nirgends auftauchen.
 *
 * KINDER OHNE GRUPPE
 * Stehen ausdrücklich da. Ein Kind ohne Gruppe erscheint in keiner
 * Tagesliste — niemand vermisst es, wenn es fehlt, und niemand kann es
 * anmelden, wenn es kommt. Das ist ein Zustand, den die Leitung sehen muss,
 * nicht einer, der still bleibt.
 *
 * DAS AUFRÄUMEN
 * Hängt an diesem Aufruf: Öffnet die Leitung ihre Übersicht, werden einmal
 * am Tag die abgelaufenen Fristen geräumt (`kita/loeschkonzept.ts`). Der
 * Lauf wartet nicht auf die Antwort und darf sie nicht umwerfen.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const locationId = new URL(req.url).searchParams.get('locationId')
  if (locationId && !k.standortIds.includes(locationId)) {
    return NextResponse.json({ error: 'Keine Berechtigung für diesen Standort' }, { status: 403 })
  }
  const standorte = locationId ? [locationId] : k.standortIds
  const { tag, uhrzeit } = jetztImBetrieb()

  const [orte, einheiten, kinder, einstellung] = await Promise.all([
    prisma.location.findMany({
      where: { id: { in: k.standortIds } },
      select: { id: true, name: true }, orderBy: { name: 'asc' },
    }),
    prisma.planningUnit.findMany({
      where: { locationId: { in: standorte }, type: 'gruppe' },
      select: { id: true, name: true, locationId: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    }),
    prisma.kind.findMany({
      where: {
        customerId: k.customerId, locationId: { in: standorte },
        betreuungVon: { lte: tag },
        OR: [{ betreuungBis: null }, { betreuungBis: { gte: tag } }],
      },
      select: { id: true, vorname: true, nachname: true, locationId: true },
      orderBy: [{ nachname: 'asc' }, { vorname: 'asc' }],
    }),
    prisma.orgSettings.findUnique({
      where: { customerId: k.customerId }, select: { kitaAufgeraeumtAm: true },
    }),
  ])

  /*
   * Je Gruppe die ZAHLEN, nicht die Kinder. Die erste Fassung gab hier die
   * vollständigen Listen aller Gruppen auf einmal heraus — jedes Kind des
   * Hauses mit Hinweis und Abholberechtigten in einer Antwort, obwohl die
   * Übersicht nur zählt. Wer eine Gruppe öffnet, holt deren Liste eigens
   * (`/api/kita/gruppe?unitId=`), und dieser Abruf steht mit der Gruppe im
   * Protokoll.
   */
  const gruppen = []
  for (const e of einheiten) {
    const liste = await tageslisteLaden(e.id, tag)
    gruppen.push({ ...e, zahlen: liste.zahlen, bestaetigt: liste.bestaetigt })
  }

  const zugehoerig = kinder.length ? await prisma.kindGruppe.findMany({
    where: { kindId: { in: kinder.map(x => x.id) } },
    select: { kindId: true, unitId: true, von: true, bis: true },
  }) : []
  const bekannt = new Set(einheiten.map(e => e.id))
  const ohneGruppe = kinder.filter(x => {
    const g = gruppeAm(zugehoerig.filter(z => z.kindId === x.id), tag)
    // Auch eine Gruppe, die es nicht mehr gibt, ist keine Gruppe.
    return !g || !bekannt.has(g)
  })

  await zugriffFesthalten(k, 'uebersicht')

  void taeglichAufraeumen(k.customerId, tag).catch(fehler => {
    console.error('[kita] Der tägliche Aufräumlauf ist gescheitert:', fehler)
  })

  const summe = { gesamt: 0, da: 0, gegangen: 0, abgemeldet: 0, erwartet: 0 }
  for (const g of gruppen) {
    summe.gesamt += g.zahlen.gesamt
    summe.da += g.zahlen.da
    summe.gegangen += g.zahlen.gegangen
    summe.abgemeldet += g.zahlen.abgemeldet
    summe.erwartet += g.zahlen.erwartet
  }

  return NextResponse.json({
    tag, jetzt: uhrzeit,
    standorte: orte,
    gruppen,
    summe,
    ohneGruppe,
    // Wann zuletzt aufgeräumt wurde — leer oder alt ist ein Befund.
    aufgeraeumtAm: einstellung?.kitaAufgeraeumtAm ?? null,
  })
}
