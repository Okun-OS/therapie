import { createHmac } from 'crypto'
import { prisma } from '@/lib/prisma'
import type { KitaSitzung, Gruppenzugang } from './zugang'
import { tageslisteLaden, jetztImBetrieb } from './kinderdaten'
import { fehlendFuerListe } from './nichterschienen-lauf'
import { gruppeSiehtEinwilligungen } from './einwilligungsdaten'
import { kitaSiegelschluessel } from './kinderschluessel'
import { standgrundlage } from './listenstand'

/**
 * §359 Was die Liste einer Gruppe enthält — an EINER Stelle für die zwei
 * Schnittstellen, die es wissen müssen.
 *
 *   GET /api/kita/gruppe         gibt den Inhalt heraus (und protokolliert es)
 *   GET /api/kita/gruppe/stand   gibt nur das Siegel darüber heraus
 *
 * WARUM NICHT ZWEIMAL
 * Die offene Liste vergleicht den Stand, den sie mit der Liste bekam, mit
 * dem, den die Abfrage nennt. Stellten zwei Dateien den Inhalt je für sich
 * zusammen, genügte ein Feld, das nur die eine kennt: Die Abfrage nennte
 * dann immer einen anderen Stand als die Liste, und jeder offene Bildschirm
 * lüde alle halbe Minute neu — hundertzwanzig Zeilen im Zugriffsprotokoll je
 * Stunde, also genau das, was die Abfrage verhindern soll. Oder umgekehrt:
 * Die Abfrage übersähe eine Änderung, die die Liste zeigt.
 *
 * Wer hier ankommt, ist durch die Tür (`requireKita`) und an der Gruppe
 * vorbei (`gruppenzugang`) — geprüft wird hier nichts mehr.
 */
export async function listeninhalt(
  k: KitaSitzung, z: Extract<Gruppenzugang, { offen: true }>,
) {
  // EIN Augenblick für den Tag, die Uhrzeit und die Frage, wer schon fehlt.
  const augenblick = new Date()
  const { tag, uhrzeit } = jetztImBetrieb(augenblick)
  const liste = await tageslisteLaden(
    z.unit.id, tag, await fehlendFuerListe(k.customerId, z.unit.locationId, augenblick))

  const inhalt = {
    gruppe: { id: z.unit.id, name: z.unit.name },
    weg: z.weg,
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
  }
  return { inhalt, uhrzeit }
}

/**
 * Der Stand einer Liste: ein Siegel über ihren Inhalt.
 *
 * EIN SIEGEL, KEIN BLOSSER ABDRUCK
 * In der Liste stehen Namen, Hinweise zu Allergien, wer abholen darf. Ein
 * einfacher Abdruck davon ließe sich prüfen: Wer ihn in die Hand bekäme und
 * eine Vermutung über den Inhalt hätte, könnte nachrechnen, ob sie stimmt.
 * Das Siegel braucht dazu den Schlüssel des Servers (`kitaSiegelschluessel`,
 * abgeleitet, mit eigenem Zweck) — außerhalb sagt der Wert nur eines: gleich
 * oder nicht gleich. Mehr braucht die Abfrage nicht.
 *
 * 32 Zeichen (128 Bit) reichen dafür weit; verglichen wird nur auf Gleichheit.
 */
export function listenstand(inhalt: Record<string, unknown>): string {
  return createHmac('sha256', kitaSiegelschluessel('listenstand'))
    .update(standgrundlage(inhalt)).digest('hex').slice(0, 32)
}
