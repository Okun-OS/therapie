import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendPushToEmployee } from '@/lib/push'
import { requireGeraet } from '@/lib/kita/geraetezugang'
import { fachkraefteImDienst } from '@/lib/kita/zugang'
import { jetztImBetrieb, gruppeDesKindes } from '@/lib/kita/kinderdaten'
import { kommenPruefen, tagesstand } from '@/lib/kita/tagesliste'
import { meldungAnGruppe } from '@/lib/kita/elterntexte'
import { chipMeldetAn, chipnummerPruefen } from '@/lib/kita/chip'
import { kindZumChip } from '@/lib/kita/chipdaten'

export const dynamic = 'force-dynamic'

/**
 * §391 Ein Chip wird am Tablet der Gruppe vorgehalten.
 *
 *   POST /api/geraet/chip   { nummer }
 *
 * §1 EINE MELDUNG, DIE DIE GRUPPE BESTÄTIGT
 * Angelegt wird, was auch ein Tipp der Eltern anlegt: ein Aufenthalt ohne
 * Bestätigung, mit der Quelle „chip". In der Liste steht das Kind dann unter
 * „gemeldet" und nicht unter „da" (`chipMeldetAn` sagt, wann überhaupt etwas
 * geschieht, und warum ein Chip nicht abmeldet).
 *
 * §2 DAS GEHT AUCH AM GESPERRTEN TABLET
 * Ein Kind, das allein aus der Schule kommt, steht vor einem Tablet, das
 * niemand entsperrt hat. Deshalb genügt das Gerät (`requireGeraet`), und
 * deshalb gilt hier, was für jede Schnittstelle unter `/api/geraet` gilt:
 * KEINE ANTWORT NENNT EIN KIND. Nicht den Vornamen, nicht die Kennung — nur,
 * ob gemeldet wurde, und wenn nicht: ob schon eine Meldung da ist (`schon`)
 * oder ob das Kind bitte jemandem Bescheid sagt. Mehr nicht — auch nicht, ob
 * es abgemeldet ist oder schon gegangen war. Wer gemeint ist, steht in der
 * Liste, und die öffnet sich erst mit einer PIN.
 *
 * §3 UNBEKANNT IST UNBEKANNT
 * Ein Chip, den es nicht gibt, einer aus einer anderen Gruppe, einer von
 * einem Kind, das nicht mehr betreut wird: dieselbe Antwort (404). Wer einen
 * Chip gefunden hat und ihn an ein Tablet hält, erfährt nicht einmal, ob er
 * hier irgendwem gehört.
 *
 * §4 DAS VORHALTEN VERLÄNGERT NICHTS UND STEHT IN KEINEM ZUGRIFFSPROTOKOLL
 * Es ist keine Berührung einer Fachkraft, und es zeigt niemandem etwas.
 *
 * §5 DER HINWEIS AN DIE GRUPPE
 * wie bei den Eltern (§306): Wartet die erste Meldung der Gruppe, bekommen
 * die Fachkräfte im Dienst einen Hinweis aufs Telefon — ohne Namen.
 */
export async function POST(req: NextRequest) {
  const g = await requireGeraet(req)
  if (g instanceof NextResponse) return g
  const { geraet } = g

  const roh = await req.json().catch(() => ({})) as Record<string, unknown>
  const p = chipnummerPruefen(roh.nummer)
  if (!p.ok) return NextResponse.json({ error: p.text, grund: 'keine_nummer' }, { status: 400 })

  const unbekannt = () => NextResponse.json(
    { error: 'Dieser Chip gehört zu keinem Kind dieser Gruppe.', grund: 'unbekannt' }, { status: 404 })
  const { tag, uhrzeit } = jetztImBetrieb()
  const kindId = await kindZumChip(prisma, geraet.customerId, p.nummer)
  if (!kindId) return unbekannt()
  const kind = await prisma.kind.findFirst({
    where: { id: kindId, customerId: geraet.customerId, locationId: geraet.locationId },
    select: { id: true, betreuungVon: true, betreuungBis: true },
  })
  if (!kind || kind.betreuungVon > tag || (kind.betreuungBis !== null && kind.betreuungBis < tag)) return unbekannt()
  if (await gruppeDesKindes(kind.id, tag) !== geraet.unitId) return unbekannt()

  type Ausgang = { status: number; rumpf: Record<string, unknown>; erste?: boolean }
  const ausgang = await prisma.$transaction(async (db): Promise<Ausgang> => {
    // Dieselbe Sperre wie beim Buchen und bei der Meldung der Eltern: Hält das Kind den Chip zweimal hin, während
    // die Mutter am Türschild tippt, entsteht EINE Meldung.
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-aufenthalt:' + kind.id}))`
    const heute = await db.kindAufenthalt.findMany({ where: { kindId: kind.id, datum: tag }, orderBy: { kommen: 'asc' } })
    const abwesend = await db.kindAbwesenheit.findMany({
      where: { kindId: kind.id, von: { lte: tag }, bis: { gte: tag } }, select: { von: true, bis: true },
    })
    const stand = tagesstand(heute, abwesend, tag)
    const nichts = (schon: boolean): Ausgang => ({ status: 200, rumpf: { ok: true, gemeldet: false, schon } })
    if (!chipMeldetAn(stand)) return nichts(stand === 'gemeldet' || stand === 'da')
    if (!kommenPruefen(heute, uhrzeit).ok) return nichts(false)

    const wartendVorher = await db.kindAufenthalt.count({
      where: { unitId: geraet.unitId, datum: tag, gehen: null, bestaetigtAm: null },
    })
    await db.kindAufenthalt.create({
      data: {
        kindId: kind.id, customerId: geraet.customerId, locationId: geraet.locationId, unitId: geraet.unitId, datum: tag,
        // Wer gemeldet hat: das Gerät, an dem der Chip vorgehalten wurde — kein Konto eines Menschen.
        kommen: uhrzeit, kommenQuelle: 'chip', kommenVon: `geraet:${geraet.id}`,
        bestaetigtVon: null, bestaetigtAm: null,
      },
    })
    return { status: 201, rumpf: { ok: true, gemeldet: true, um: uhrzeit }, erste: wartendVorher === 0 }
  })

  if (ausgang.erste) {
    const n = meldungAnGruppe()
    void (async () => {
      const imDienst = await fachkraefteImDienst(geraet.locationId, geraet.unitId)
      await Promise.all(imDienst.map(employeeId => sendPushToEmployee(employeeId, {
        title: n.titel, body: n.text, url: '/employee/gruppe',
      }).catch(() => undefined)))
    })().catch(() => undefined)
  }
  return NextResponse.json(ausgang.rumpf, { status: ausgang.status })
}
