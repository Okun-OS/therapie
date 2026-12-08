import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto'

/**
 * §292 Fremde Zugangsschlüssel verschlüsselt ablegen.
 *
 * WOFÜR
 * Für den API-Schlüssel einer Jobbörse. Er gehört nicht uns, sondern dem
 * Kunden, und er öffnet dessen Konto bei einem Dritten. So etwas gehört
 * nicht im Klartext in eine Tabelle, die bei jedem Abzug der Datenbank
 * mitgeht — auch dann nicht, wenn die Datenbank selbst verschlüsselt ruht:
 * Wer eine Sicherung öffnet, hat sie entschlüsselt vor sich.
 *
 * WARUM DER SCHLÜSSEL AUS `SESSION_SECRET` KOMMT
 * Dieselbe Überlegung wie beim Lohnsiegel (§201) und beim Anmeldeschutz
 * (§152): Wer `SESSION_SECRET` hat, kann ohnehin jede Sitzung fälschen und
 * sich als beliebiger Mensch anmelden. Ein zweites Geheimnis wäre vor allem
 * eine zweite Sache, die beim Einrichten vergessen wird — und ein
 * vergessenes Geheimnis heißt hier: Die Schlüssel aller Kunden sind
 * unlesbar.
 *
 * Abgeleitet wird trotzdem, statt `SESSION_SECRET` roh zu verwenden: ein
 * SHA-256 über das Geheimnis MIT Zweckangabe. Dasselbe Geheimnis für zwei
 * Zwecke und dasselbe Verfahren wäre die Gelegenheit, das eine an der Stelle
 * des anderen zu benutzen.
 *
 * VERFAHREN
 * AES-256-GCM. Nicht CBC: GCM merkt, wenn jemand den Geheimtext verändert
 * hat, und verweigert dann die Entschlüsselung. Bei einem Zugangsschlüssel
 * ist das der Unterschied zwischen „geht nicht" und „geht woandershin".
 *
 * FORM
 *     v1.<iv base64url>.<marke base64url>.<geheim base64url>
 * Die Fassungsnummer steht vorn, damit sich das Verfahren später wechseln
 * lässt, ohne die vorhandenen Einträge zu verlieren.
 */

const FASSUNG = 'v1'

function schluessel(): Buffer {
  const roh = process.env.SESSION_SECRET
  if (!roh) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SESSION_SECRET ist nicht gesetzt')
    }
    return createHash('sha256').update('geheimnis:dev-insecure').digest()
  }
  return createHash('sha256').update(`geheimnis:${roh}`).digest()
}

/**
 * §299 Das Verfahren selbst — mit Schlüssel und Fassung als Eingabe.
 *
 * Herausgezogen, als die Kita-Edition einen ZWEITEN Schlüssel brauchte
 * (`kita/kinderschluessel.ts`). Die Alternative wäre gewesen, diese zwanzig
 * Zeilen abzuschreiben — und Kryptographie ist die Stelle, an der zwei
 * Abschriften auseinanderlaufen, ohne dass es jemand merkt.
 *
 * Die Fassung steht vorn im Ergebnis und wird beim Entschlüsseln verlangt.
 * Damit lässt sich ein Wert, der mit dem einen Schlüssel verschlossen wurde,
 * gar nicht erst über den Weg des anderen öffnen — auch nicht versehentlich.
 */
export function verschluesselnMit(
  schluesselBytes: Buffer, klartext: string, fassung: string,
): string {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', schluesselBytes, iv)
  const geheim = Buffer.concat([c.update(klartext, 'utf8'), c.final()])
  const marke = c.getAuthTag()
  return [
    fassung,
    iv.toString('base64url'),
    marke.toString('base64url'),
    geheim.toString('base64url'),
  ].join('.')
}

/** Das Gegenstück zu `verschluesselnMit` — oder `null` bei allem, was nicht stimmt. */
export function entschluesselnMit(
  schluesselBytes: Buffer, marke: string | null | undefined, fassung: string,
): string | null {
  if (!marke) return null
  const teile = marke.split('.')
  if (teile.length !== 4 || teile[0] !== fassung) return null
  try {
    const iv = Buffer.from(teile[1], 'base64url')
    const pruefmarke = Buffer.from(teile[2], 'base64url')
    const geheim = Buffer.from(teile[3], 'base64url')
    const d = createDecipheriv('aes-256-gcm', schluesselBytes, iv)
    d.setAuthTag(pruefmarke)
    return Buffer.concat([d.update(geheim), d.final()]).toString('utf8')
  } catch {
    return null
  }
}

/** Verschlüsseln. Zweimal dasselbe ergibt zweimal etwas anderes (eigener IV). */
export function verschluesseln(klartext: string): string {
  return verschluesselnMit(schluessel(), klartext, FASSUNG)
}

/**
 * Entschlüsseln — oder `null`.
 *
 * `null` bei allem, was nicht stimmt: falsche Fassung, verändertes
 * Geheimnis, anderes `SESSION_SECRET`. Kein Werfen, weil der Aufrufer in
 * jedem dieser Fälle dasselbe tun soll — den Schlüssel neu erfragen.
 */
export function entschluesseln(marke: string | null | undefined): string | null {
  if (!marke) return null
  /*
   * §299 Der Schlüssel wird erst geholt, wenn die Form stimmt — wie vorher.
   * `schluessel()` wirft im Betrieb ohne `SESSION_SECRET`; das soll eine
   * leere oder fremde Marke nicht auslösen können.
   */
  const teile = marke.split('.')
  if (teile.length !== 4 || teile[0] !== FASSUNG) return null
  try {
    return entschluesselnMit(schluessel(), marke, FASSUNG)
  } catch {
    return null
  }
}

/**
 * Die letzten vier Zeichen, damit ein Mensch erkennt, WELCHER Schlüssel
 * hinterlegt ist, ohne ihn lesen zu können.
 *
 * Vier, nicht mehr: Genug, um zwei Schlüssel zu unterscheiden, zu wenig, um
 * damit etwas anzufangen. Bei sehr kurzen Angaben wird gar nichts gezeigt —
 * sonst stünde bei einem achtstelligen Schlüssel die Hälfte da.
 */
export function schluesselEnde(klartext: string): string {
  const t = klartext.trim()
  return t.length >= 12 ? `…${t.slice(-4)}` : '…'
}
