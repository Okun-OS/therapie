import { createHash } from 'crypto'

/**
 * §366 Die FASSUNG eines Themas — ein kurzer Fingerabdruck von Titel und Text.
 *
 * §1 WOZU
 * Beim Ja schreibt der Server den Satz, unter dem der Name steht, aus dem
 * Thema, wie es IN DIESEM AUGENBLICK lautet. Gelesen haben die Eltern aber,
 * was ihre Seite geladen hat — und solange niemand geantwortet hat, darf die
 * Einrichtung Titel und Text ändern (`einwilligung.ts`, §4). Die Leitung legt
 * ein Thema an, sieht eine Minute später einen Fehler und bessert nach; eine
 * Mutter, die das Thema schon offen hat, unterschreibt. Ihr Name stünde unter
 * einem Text, den sie nie gesehen hat.
 *
 * Deshalb schickt, wer einwilligt, die Fassung mit, die er gelesen hat. Der
 * Server vergleicht sie unter der Sperre des Trägers mit dem, was dasteht,
 * und lehnt ab, wenn es nicht mehr dasselbe ist — wie die Akte beim festen
 * Heimweg (§357, `heimwegfassung.ts`).
 *
 * Im ersten Entwurf gab es das nicht: Das Ja nannte nur das Thema. Gefunden
 * beim Durchlesen vor dem Einchecken, an der Frage „wer ruft das auf, und
 * WANN?" — kein Test war rot.
 *
 * §2 WAS HINEINGEHT
 * Titel und Text — das, worin eingewilligt wird. „Die Gruppe sieht den Stand"
 * nicht: Daran hängt keine Unterschrift, und es lässt sich auch nach der
 * ersten Antwort noch ändern.
 *
 * §3 DAS NEIN BRAUCHT KEINE
 * Nicht einwilligen und widerrufen ist die sichere Richtung, gleich wie der
 * Text gerade lautet.
 *
 * §4 KEIN GEHEIMNIS, KEINE UNTERSCHRIFT
 * Der Fingerabdruck geht nur an Eltern, die Titel und Text ohnehin lesen, und
 * er beweist nichts — er macht einen überholten Stand erkennbar. Was
 * unterschrieben wurde, steht im Wortlaut bei der Antwort.
 */
export function themaFassung(thema: { titel: string; text: string }): string {
  return createHash('sha256').update(`einwilligungsthema\n${JSON.stringify([thema.titel, thema.text])}`).digest('hex').slice(0, 16)
}
