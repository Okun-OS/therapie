import { createHash } from 'crypto'

/**
 * §357 Die FASSUNG einer Heimweg-Woche — ein kurzer Fingerabdruck dessen, was
 * gerade in der Akte steht.
 *
 * §1 WOZU
 * Die Akte speichert den Heimweg als GANZE Woche: Was nicht mitkommt, gilt
 * nicht mehr. Bis §356 konnte das nur schiefgehen, wenn zwei Leitungen
 * zugleich an derselben Akte saßen. Seit Eltern ein „geht allein" selbst
 * zurücknehmen können — und das sofort gilt —, reicht EINE offene Akte: Die
 * Leitung hat sie um acht geöffnet, um halb neun nimmt die Mutter den Montag
 * zurück, um neun ändert die Leitung den Hinweis am Mittwoch und speichert.
 * In ihren Zeilen steht der Montag noch — und mit dem Speichern stünde er
 * wieder in der Akte, ohne dass irgendjemand das gewollt hat.
 *
 * Deshalb schickt, wer speichert, die Fassung mit, die er eingelesen hat. Der
 * Server vergleicht sie unter der Sperre des Trägers mit dem, was dasteht, und
 * lehnt ab, wenn es nicht mehr dasselbe ist.
 *
 * §2 WAS HINEINGEHT
 * Wochentag, Uhrzeit, Art und Hinweis jeder Zeile — auch der Hinweis: Wer ihn
 * überschriebe, ohne die neue Fassung gesehen zu haben, nähme der Gruppe eine
 * Angabe. Die Reihenfolge der Zeilen zählt nicht (die Datenbank gibt sie in
 * ihrer eigenen zurück). Ein leerer Hinweis und keiner sind dasselbe.
 *
 * §3 AUCH „NICHTS" HAT EINE FASSUNG
 * Eine Akte ohne Heimweg ist ein Stand wie jeder andere — wer von ihm aus
 * speichert, während inzwischen etwas eingetragen wurde, überschriebe es
 * genauso. Eine leere Zeichenkette als Fassung gibt es deshalb nicht.
 *
 * §4 KEIN GEHEIMNIS, KEINE UNTERSCHRIFT
 * Der Fingerabdruck geht nur an die Leitung, die die Zeilen ohnehin liest, und
 * er beweist nichts — er macht einen überholten Stand erkennbar. Sechzehn
 * Stellen genügen dafür.
 */
export interface Fassungszeile { wochentag: number; um: string; art: string; hinweis?: string | null }

export function heimwegFassung(zeilen: readonly Fassungszeile[]): string {
  const text = [...zeilen]
    .sort((a, b) => a.wochentag - b.wochentag)
    .map(z => JSON.stringify([z.wochentag, z.um, z.art, z.hinweis || null]))
    .join('\n')
  return createHash('sha256').update(`heimweg\n${text}`).digest('hex').slice(0, 16)
}

/** Was ein Aufrufer als Fassung mitschicken kann — alles andere ist keine. */
export function istFassung(wert: unknown): wert is string {
  return typeof wert === 'string' && /^[0-9a-f]{16}$/.test(wert)
}
