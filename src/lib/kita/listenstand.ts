/**
 * §359 Woran eine offene Gruppenliste merkt, dass sich etwas geändert hat.
 *
 * WAS VORHER WAR
 * Die Liste lud beim Öffnen, beim Aufwecken des Telefons, nach einer eigenen
 * Buchung und auf Knopfdruck — nie von selbst, denn jeder Abruf steht im
 * Zugriffsprotokoll, und ein Bildschirm, der alle halbe Minute die ganze
 * Liste holt, schriebe hundertzwanzig Zeilen in der Stunde, hinter denen
 * kein Blick steht. Der Preis: Was eine Kollegin am anderen Gerät buchte,
 * was Eltern meldeten, dass „geht allein" seit eben nicht mehr gilt (§356) —
 * das wusste der Server sofort und der offene Bildschirm erst beim nächsten
 * Tippen.
 *
 * WAS JETZT GILT
 * Zur Liste gehört ein STAND: ein Siegel über alles, was sie zeigt. Die
 * offene Liste fragt alle halbe Minute nur nach diesem Stand
 * (`GET /api/kita/gruppe/stand`). Die Antwort nennt kein Kind und steht in
 * keinem Protokoll — es wurde nichts geöffnet. Erst wenn der Stand ein
 * anderer ist als der auf dem Bildschirm, lädt die Liste neu, und DIESER
 * Abruf steht im Zugriffsprotokoll wie jeder andere: Da hat der Bildschirm
 * wirklich etwas Neues gezeigt.
 *
 * Diese Datei ist die Regel dazu — ohne Datenbank und ohne Schlüssel, damit
 * sie sich für sich prüfen lässt und auch im Browser läuft. Das Siegel selbst
 * drückt der Server auf (`listeninhalt.ts`).
 */

/** Wie oft eine offene Liste nach dem Stand fragt, in Sekunden. */
export const STAND_ABFRAGE_SEKUNDEN = 30

/**
 * Was an einer Antwort der Liste NICHT zum Stand gehört.
 *
 *   `jetzt`  die Uhrzeit des Abrufs. Sie ist jede Minute eine andere, ohne
 *            dass sich an der Liste etwas geändert hätte — mit ihr im Stand
 *            lüde jede offene Liste einmal in der Minute neu.
 *   `stand`  das Siegel selbst.
 *
 * Alles andere gehört dazu, und zwar ohne Liste der Felder: Was die Antwort
 * künftig mehr enthält, steht von selbst im Stand. Ein Feld, das jemand hier
 * einzutragen vergisst, kostet überflüssige Abrufe; ein Feld, das jemand
 * dort einzutragen vergäße, ließe einen Bildschirm das Alte zeigen.
 */
export const NICHT_IM_STAND: readonly string[] = ['jetzt', 'stand']

/**
 * Ein Wert in EINER Schreibweise: die Schlüssel sortiert. Er kommt hier schon
 * in der Form an, in der er über die Leitung ginge (`standgrundlage`). Die
 * Reihenfolge einer Aufzählung bleibt — sie ist in der Liste überall Inhalt
 * (wer zuerst kam, wer zuerst geht).
 */
function einheitlich(wert: unknown): string {
  if (wert === null || typeof wert !== 'object') return JSON.stringify(wert)
  if (Array.isArray(wert)) return `[${wert.map(einheitlich).join(',')}]`
  const feld = wert as Record<string, unknown>
  return `{${Object.keys(feld).sort().map(name => `${JSON.stringify(name)}:${einheitlich(feld[name])}`).join(',')}}`
}

/**
 * Worüber das Siegel geht: die Antwort der Liste ohne das Flüchtige
 * (`NICHT_IM_STAND`) — nur auf der obersten Ebene. Hieße weiter unten, an
 * einem Kind, je ein Feld `jetzt`, gehörte es zum Stand.
 */
export function standgrundlage(antwort: Record<string, unknown>): string {
  const ohne: Record<string, unknown> = {}
  for (const name of Object.keys(antwort)) {
    if (!NICHT_IM_STAND.includes(name)) ohne[name] = antwort[name]
  }
  // Erst die Form der Leitung, dann sortieren: So zählt, was der Bildschirm bekäme, nicht was im Speicher steht.
  return einheitlich(JSON.parse(JSON.stringify(ohne)))
}

/** Abgewiesen: nicht (mehr) angemeldet, nicht (mehr) berechtigt, oder das Gerät ist gesperrt. */
export function abgewiesen(status: number): boolean {
  return status === 401 || status === 403 || status === 423
}

export type Abfragefolge = 'nichts' | 'laden'

/**
 * Was die Liste nach einer Abfrage tut.
 *
 *   derselbe Stand            → nichts. Das ist der gewöhnliche Fall, und er
 *                               hinterlässt nirgends eine Spur.
 *   ein anderer Stand         → neu laden.
 *   abgewiesen (401/403/423)  → neu laden. Die Liste selbst bekommt dann
 *                               dieselbe Absage und zeigt, WARUM sie zu ist —
 *                               der Dienst ist vorbei, es wurde ausgestempelt,
 *                               das Gerät ist gesperrt. Sie bleibt nicht
 *                               stehen, wenn der Server sie nicht mehr
 *                               herausgäbe: Das ist dieselbe Regel wie beim
 *                               Aufwecken des Telefons, nur ohne das Aufwecken.
 *   alles andere              → nichts. Ein Server, der die Abfrage noch nicht
 *                               kennt (404, während eine neue Fassung anläuft),
 *                               einer, der gerade nicht kann (5xx), eine
 *                               Antwort ohne Stand: Die Liste bleibt stehen
 *                               und fragt in einer halben Minute wieder. Eine
 *                               Störung der ABFRAGE wirft keine Liste hinaus,
 *                               die gerade jemand braucht.
 *
 * `gezeigt` ist der Stand der Liste auf dem Bildschirm. Ohne ihn wird gar
 * nicht erst gefragt; kommt die Regel trotzdem ohne ihn an, tut sie nichts.
 */
export function abfragefolge(gezeigt: string | null | undefined, status: number, stand: unknown): Abfragefolge {
  if (!gezeigt) return 'nichts'
  if (abgewiesen(status)) return 'laden'
  if (status !== 200) return 'nichts'
  if (typeof stand !== 'string' || stand === '') return 'nichts'
  return stand === gezeigt ? 'nichts' : 'laden'
}

/**
 * §359 Wie lange die Knöpfe der Liste ruhen, nachdem sie sich VON SELBST
 * geändert hat — in Millisekunden.
 *
 * WARUM
 * Bis §359 änderte sich eine offene Liste nur in einem Augenblick, den die
 * Person vor dem Bildschirm selbst gewählt hatte: nach ihrer Buchung, auf
 * Knopfdruck, beim Aufwecken. Jetzt kann sie sich unter dem Finger ändern:
 * Eine Zeile rückt, im offenen Blatt wird aus „Kommt" ein „Geht", die Zahl
 * auf „durchgezählt" springt um. Wer in diesem Augenblick tippt, bucht etwas,
 * das er nicht gelesen hat — das falsche Kind, das Gehen statt des Kommens,
 * eine Zahl, die er nicht gezählt hat. Deshalb nehmen die Knöpfe einen
 * Augenblick lang keinen Tipp an. Sieben Zehntelsekunden: lang genug, um zu
 * sehen, dass sich etwas geändert hat, und den Finger anzuhalten — und so
 * kurz, dass niemand darauf wartet.
 */
export const INNEHALTEN_MS = 700

/**
 * §359 Ruhen die Knöpfe nach diesem Abruf der Liste?
 *
 * Nur, wenn niemand ihn ausgelöst hat (`vonSelbst`), vorher schon eine Liste
 * dastand und die neue eine andere ist. Wer selbst gebucht oder auf „neu
 * laden" getippt hat, erwartet die Änderung; eine Liste, die gleich geblieben
 * ist, hat niemanden überrascht. Trägt die neue Liste keinen Stand, lässt
 * sich nicht sagen, dass sie gleich geblieben ist — dann ruhen die Knöpfe.
 */
export function ruhtNachAbruf(vonSelbst: boolean, gezeigt: string | null | undefined, neu: unknown): boolean {
  return vonSelbst && !!gezeigt && neu !== gezeigt
}
