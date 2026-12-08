import { NextRequest, NextResponse } from 'next/server'
import { requireEltern } from '@/lib/kita/elternzugang'
import { elternuebersicht } from '@/lib/kita/elterndaten'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { nichtErschienenPruefen } from '@/lib/kita/nichterschienen-lauf'
import { getAppOrigin } from '@/lib/app-url'

export const dynamic = 'force-dynamic'

/**
 * §305 „Meine Kinder" — was Eltern sehen.
 *
 *   GET /api/eltern/kinder
 *
 * Nur die eigenen Kinder: die, an denen dieses Konto als bestätigte:r
 * Sorgeberechtigte:r steht. Es gibt keine Angabe in dieser Anfrage, mit der
 * sich ein anderes Kind auswählen ließe — welche Kinder es sind, folgt aus
 * der Sitzung und aus nichts sonst.
 */
export async function GET(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  // §307 Auch hier wird nachgesehen, wer fehlt: Öffnen die Eltern die App,
  // bevor in der Einrichtung jemand die Liste angesehen hat, sollen sie die
  // Frage trotzdem vorfinden.
  await nichtErschienenPruefen(e.customerId, getAppOrigin(req)).catch(() => undefined)

  const { tag, uhrzeit } = jetztImBetrieb()
  return NextResponse.json({
    tag, jetzt: uhrzeit,
    kinder: await elternuebersicht(e, tag),
  })
}
