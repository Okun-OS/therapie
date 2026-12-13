import { NextRequest, NextResponse } from 'next/server'
import {
  requireKita, gruppenzugang, zugriffFesthalten, KITA_TEAM,
} from '@/lib/kita/zugang'
import { nichtErschienenPruefen } from '@/lib/kita/nichterschienen-lauf'
import { getAppOrigin } from '@/lib/app-url'
import { listeninhalt, listenstand } from '@/lib/kita/listeninhalt'

export const dynamic = 'force-dynamic'

/**
 * §301 Die Tagesliste einer Gruppe.
 *
 *   GET /api/kita/gruppe                 Fachkraft: die Gruppe ihres Dienstes
 *   GET /api/kita/gruppe?notausgang=1    … ausdrücklich, ohne eingestempelt zu sein
 *   GET /api/kita/gruppe?unitId=…        Leitung: eine Gruppe ihrer Standorte
 *
 * DIE DIENSTBINDUNG
 * Eine Fachkraft sieht Kinder nur, wenn drei Dinge zusammenkommen: Sie steht
 * heute im Dienstplan (das Tor), die Dienstzeit läuft (das Fenster, eine
 * halbe Stunde davor und danach) und sie ist eingestempelt (der Schalter).
 * Welche Gruppe es ist, sagt der Dienstplan — eine mitgeschickte `unitId`
 * wird für sie nicht beachtet.
 *
 * Ist die Liste zu, sagt die Antwort WARUM (`grund`) und ob der Notausgang
 * offensteht. Der Notausgang gilt allein beim fehlenden Einstempeln — nie
 * ohne Dienst und nie außerhalb der Dienstzeit — und jeder Gebrauch steht
 * als eigener Eintrag im Zugriffsprotokoll.
 *
 * §359 DER STAND
 * Mit der Liste kommt ein Siegel über ihren Inhalt (`stand`). Eine offene
 * Liste fragt damit nach, ob sich etwas geändert hat, ohne die Liste zu holen
 * (`gruppe/stand/route.ts`) — und lädt erst neu, wenn es so ist. WAS die Liste
 * enthält, steht deshalb nicht mehr hier, sondern an der einen Stelle, die
 * beide Schnittstellen benutzen (`listeninhalt`).
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k

  const { searchParams } = new URL(req.url)
  const z = await gruppenzugang(k, {
    unitId: searchParams.get('unitId'),
    notausgang: searchParams.get('notausgang') === '1',
  })
  if (!z.offen) return z.antwort

  /*
   * §307 Vor dem Laden nachsehen, wer fehlt. Das Öffnen der Liste ist einer
   * der Augenblicke, an denen dieser Lauf hängt — das Programm hat keinen
   * Zeitgeber. Höchstens alle zwei Minuten; scheitert er, kommt die Liste
   * trotzdem.
   */
  await nichtErschienenPruefen(k.customerId, getAppOrigin(req)).catch(fehler => {
    console.error('[kita] „Nicht erschienen" konnte nicht geprüft werden:', fehler)
  })
  const { inhalt, uhrzeit } = await listeninhalt(k, z)

  await zugriffFesthalten(k, z.weg === 'notausgang' ? 'notausgang' : 'liste', {
    unitId: z.unit.id,
  })

  // `jetzt` gehört nicht zum Stand: Die Uhrzeit ändert sich jede Minute, die Liste nicht (`NICHT_IM_STAND`).
  return NextResponse.json({ ...inhalt, jetzt: uhrzeit, stand: listenstand(inhalt) })
}
