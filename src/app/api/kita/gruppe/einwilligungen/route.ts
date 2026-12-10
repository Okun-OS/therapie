import { NextRequest, NextResponse } from 'next/server'
import { requireKita, gruppenzugang, zugriffFesthalten, KITA_TEAM } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { einwilligungenFuerGruppe } from '@/lib/kita/einwilligungsdaten'

export const dynamic = 'force-dynamic'

/**
 * §369 Wozu für die Kinder einer Gruppe eingewilligt ist.
 *
 *   GET /api/kita/gruppe/einwilligungen            Fachkraft: die Gruppe ihres Dienstes
 *   GET /api/kita/gruppe/einwilligungen?unitId=…   Leitung: eine Gruppe ihrer Standorte
 *
 * Nur Themen, die die Leitung dafür freigegeben hat („die Gruppe sieht den
 * Stand"), und je Kind nur Ja oder Nein — siehe `einwilligungenFuerGruppe`.
 *
 * §1 DERSELBE ZUGANG WIE ZUR LISTE — OHNE DEN NOTAUSGANG
 * Dienst, Dienstzeit, eingestempelt (`gruppenzugang`). Der Notausgang gilt
 * hier nicht: Er ist für den Augenblick da, in dem ein Kind an der Tür steht
 * und die Liste zu ist. Ob ein Kind fotografiert werden darf, ist kein
 * Notfall; wer es wissen will, stempelt ein. Ein mitgeschicktes
 * `notausgang=1` wird deshalb nicht beachtet.
 *
 * §2 IM ZUGRIFFSPROTOKOLL STEHT DAS ÖFFNEN — NICHT DIE LISTE
 * Die Tagesliste sagt nur, OB es etwas zu sehen gibt (`mitEinwilligungen`).
 * Der Stand kommt erst hier, und jedes Öffnen steht als eigene Zeile im
 * Protokoll („Stand der Einwilligungen einer Gruppe geöffnet"). Gibt es
 * kein freigegebenes Thema, steht in der Antwort kein Kind — dann wird auch
 * nichts festgehalten.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k

  const z = await gruppenzugang(k, {
    unitId: new URL(req.url).searchParams.get('unitId'),
    was: 'Der Stand der Einwilligungen',
  })
  if (!z.offen) return z.antwort

  const themen = await einwilligungenFuerGruppe({
    customerId: k.customerId, locationId: z.unit.locationId, unitId: z.unit.id, heute: jetztImBetrieb().tag,
  })
  if (themen.length > 0) await zugriffFesthalten(k, 'einwilligungsstand', { unitId: z.unit.id })

  return NextResponse.json({ gruppe: { id: z.unit.id, name: z.unit.name }, themen })
}
