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

/** Verschlüsseln. Zweimal dasselbe ergibt zweimal etwas anderes (eigener IV). */
export function verschluesseln(klartext: string): string {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', schluessel(), iv)
  const geheim = Buffer.concat([c.update(klartext, 'utf8'), c.final()])
  const marke = c.getAuthTag()
  return [
    FASSUNG,
    iv.toString('base64url'),
    marke.toString('base64url'),
    geheim.toString('base64url'),
  ].join('.')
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
  const teile = marke.split('.')
  if (teile.length !== 4 || teile[0] !== FASSUNG) return null
  try {
    const iv = Buffer.from(teile[1], 'base64url')
    const pruefmarke = Buffer.from(teile[2], 'base64url')
    const geheim = Buffer.from(teile[3], 'base64url')
    const d = createDecipheriv('aes-256-gcm', schluessel(), iv)
    d.setAuthTag(pruefmarke)
    return Buffer.concat([d.update(geheim), d.final()]).toString('utf8')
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
