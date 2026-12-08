import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, kindHolen, zugriffFesthalten, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { istMonat, monatstage } from '@/lib/kita/gruppenbuch'
import { fruehesterTagVon } from '@/lib/kita/gruppenbuchdaten'
import { kindVerlauf } from '@/lib/kita/kinderverlaufdaten'
import { ABGLEICH } from '@/lib/kita/betreuungszeit'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/**
 * §327 Der Verlauf der Anwesenheit eines Kindes — ein Monat, Tag für Tag.
 *
 *   GET /api/kita/kinder/[id]/verlauf?monat=JJJJ-MM
 *
 * Je Tag: was war (da, abgemeldet, fehlte, kein Betreuungstag), von wann bis
 * wann, in welcher Gruppe — und daneben, was für den Tag vereinbart war und
 * ob das Kind länger da war. Darunter die Summe des Monats.
 *
 * NUR DIE LEITUNG, und jeder Abruf steht im Zugriffsprotokoll — je Kind, wie
 * das Öffnen der Akte. Eine Fachkraft liest im Dienst im Gruppenbuch ihrer
 * Gruppe vierzehn Tage zurück; ein Monat eines einzelnen Kindes ist eine
 * Unterlage.
 *
 * WAS NICHT IN DER ANTWORT STEHT
 * Kein Hinweis, kein Kontakt, kein Grund einer Abmeldung.
 *
 * WIE WEIT ZURÜCK
 * Bis zum Tag nach dem Stichtag des Löschkonzepts — wie das Gruppenbuch.
 * Davor gibt es zu dem Kind keine Aufenthalte mehr, und ein Verlauf, der
 * deshalb lauter „fehlt" zeigte, behauptete etwas Falsches.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const kind = await kindHolen(k, params.id)
  if (kind instanceof NextResponse) return kind

  const { tag: heute } = jetztImBetrieb()
  const monat = new URL(req.url).searchParams.get('monat') || heute.slice(0, 7)
  if (!istMonat(monat)) return fehler('Der Monat muss die Form JJJJ-MM haben.')
  if (monat > heute.slice(0, 7)) return fehler('Dieser Monat hat noch nicht begonnen.')

  const fruehestens = await fruehesterTagVon(k.customerId, heute)
  const tage = monatstage(monat, heute, fruehestens)
  if (tage.length === 0) {
    return fehler(
      'So weit zurück reicht der Verlauf nicht: Von diesem Monat sind nach Ablauf der Aufbewahrungsfrist nur noch '
      + 'die Zahlen des Hauses gespeichert, keine Anwesenheit einzelner Kinder.',
      409, { grund: 'nur_zahlen', fruehestens })
  }

  const [verlauf, erster] = await Promise.all([
    kindVerlauf(k.customerId, kind, tage, heute),
    // Der erste Aufenthalt — er kann vor dem eingetragenen Beginn der Betreuung liegen.
    prisma.kindAufenthalt.findFirst({ where: { kindId: kind.id }, orderBy: { datum: 'asc' }, select: { datum: true } }),
  ])
  await zugriffFesthalten(k, 'verlauf', { kindId: kind.id })

  const beginn = erster && erster.datum < kind.betreuungVon ? erster.datum : kind.betreuungVon
  return NextResponse.json({
    kind: {
      id: kind.id, vorname: kind.vorname, nachname: kind.nachname,
      betreuungVon: kind.betreuungVon, betreuungBis: kind.betreuungBis,
    },
    monat, heute, fruehestens,
    /** Der früheste Monat, in den sich blättern lässt: der erste des Kindes, soweit der Verlauf zurückreicht. */
    ersterMonat: (beginn > fruehestens ? beginn : fruehestens).slice(0, 7),
    // Reicht der Monat nicht bis zu seinem Ende (der laufende) oder beginnt er nicht am Ersten (der Monat,
    // in dem die Aufbewahrungsfrist endet), sagt die Seite das dazu.
    von: tage[0], bis: tage[tage.length - 1],
    toleranzMinuten: ABGLEICH.toleranzMinuten,
    ...verlauf,
  })
}
