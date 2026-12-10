import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import {
  requireKita, gruppenzugang, zugriffFesthalten, KITA_TEAM,
} from '@/lib/kita/zugang'
import { tageslisteLaden, jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { nichtErschienenPruefen, fehlendFuerListe } from '@/lib/kita/nichterschienen-lauf'
import { getAppOrigin } from '@/lib/app-url'
import { gruppeSiehtEinwilligungen } from '@/lib/kita/einwilligungsdaten'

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

  const { tag, uhrzeit } = jetztImBetrieb()
  /*
   * §307 Vor dem Laden nachsehen, wer fehlt. Das Öffnen der Liste ist einer
   * der Augenblicke, an denen dieser Lauf hängt — das Programm hat keinen
   * Zeitgeber. Höchstens alle zwei Minuten; scheitert er, kommt die Liste
   * trotzdem.
   */
  await nichtErschienenPruefen(k.customerId, getAppOrigin(req)).catch(fehler => {
    console.error('[kita] „Nicht erschienen" konnte nicht geprüft werden:', fehler)
  })
  const liste = await tageslisteLaden(
    z.unit.id, tag, await fehlendFuerListe(k.customerId, z.unit.locationId))

  await zugriffFesthalten(k, z.weg === 'notausgang' ? 'notausgang' : 'liste', {
    unitId: z.unit.id,
  })

  return NextResponse.json({
    gruppe: { id: z.unit.id, name: z.unit.name },
    weg: z.weg,
    jetzt: uhrzeit,
    /*
     * §328 Führt der Träger Felder, die auch die Gruppe sieht? Nur OB — kein Feld, kein Eintrag. Damit auf dem
     * Knopf am Kind steht, was dahinter liegt („Kontakte und weitere Angaben"), bevor jemand ihn drückt.
     */
    mitAngaben: await prisma.kitaAktenfeld.count({ where: { customerId: k.customerId, sichtbarFuer: 'gruppe' } }) > 0,
    /*
     * §351 Führt dieser Träger überhaupt feste Heimwege? Nur OB. Davon hängt ab, ob das Blatt eines Kindes
     * dazusagt, dass für heute KEINER eingetragen ist: In einem Hort ist das eine Warnung, in einer Krippe, in
     * der nie ein Kind allein geht, wäre es ein Satz, den nach drei Tagen niemand mehr liest.
     */
    mitHeimweg: await prisma.kindHeimweg.count({ where: { customerId: k.customerId } }) > 0,
    /*
     * §369 Hat die Leitung für dieses Haus ein Thema freigegeben, dessen Stand die Gruppe sieht? Nur OB — davon
     * hängt ab, ob die Liste den Knopf „Einwilligungen" zeigt. Der Stand selbst kommt erst mit dem Öffnen, über
     * eine eigene Anfrage, die für sich im Zugriffsprotokoll steht.
     */
    mitEinwilligungen: await gruppeSiehtEinwilligungen(k.customerId, z.unit.locationId),
    ...liste,
  })
}
