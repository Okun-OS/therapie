import { NextRequest, NextResponse } from 'next/server'
import { requireKita, kindHolen, zugriffFesthalten, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { erklaerungenFuerLeitung, offeneErklaerungen } from '@/lib/kita/erklaerungsdaten'

export const dynamic = 'force-dynamic'

/**
 * §356 Die Erklärungen der Eltern — für die Leitung.
 *
 *   GET              was wartet, in den Häusern dieser Sitzung
 *   GET ?kindId=…    alle Erklärungen zu EINEM Kind, mit Inhalt
 *
 * ZWEI ABRUFE, ZWEI EINTRÄGE IM ZUGRIFFSPROTOKOLL
 * Die Liste ohne Kind sagt nur, WO etwas wartet: Kind und Zeitpunkt, kein
 * Inhalt, kein Name eines Elternteils — sie ist ein Blick in die Übersicht.
 * Wer den Inhalt liest, öffnet die Akte dieses Kindes, und so steht es dann
 * auch im Protokoll.
 *
 * §360 Beides bringen inzwischen auch die Übersicht der Leitung (was wartet)
 * und die Akte (die Erklärungen des Kindes) mit — aus denselben zwei
 * Funktionen. Das Lesen stand vorher hier in der Route; es liegt jetzt in
 * `erklaerungsdaten.ts`, damit es EINE Stelle gibt.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const kindId = req.nextUrl.searchParams.get('kindId')
  if (kindId) {
    const kind = await kindHolen(k, kindId)
    if (kind instanceof NextResponse) return kind
    const erklaerungen = await erklaerungenFuerLeitung(k.customerId, kind.id)
    await zugriffFesthalten(k, 'kontakte', { kindId: kind.id })
    return NextResponse.json({ erklaerungen })
  }

  const offen = await offeneErklaerungen(k.customerId, k.standortIds, jetztImBetrieb().tag)
  await zugriffFesthalten(k, 'uebersicht')
  return NextResponse.json({ offen })
}
