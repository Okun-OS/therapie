import { describe, it, expect } from 'vitest'
import { verschluesseln, entschluesseln, schluesselEnde } from '../geheimnis'

/**
 * §292 Fremde Zugangsschlüssel verschlüsselt ablegen.
 *
 * Geprüft wird vor allem, was passieren MUSS, wenn etwas nicht stimmt:
 * Ein verändertes Geheimnis darf nicht halb entschlüsselt werden, und ein
 * Fehler darf nicht als Ausnahme aus einer Schnittstelle fallen.
 */

describe('§292 Verschlüsseln und zurück', () => {
  it('kommt heil zurück', () => {
    const k = 'sk_live_4f8a2b91c7d3e6f0'
    expect(entschluesseln(verschluesseln(k))).toBe(k)
  })

  it('auch mit Umlauten und Leerzeichen', () => {
    const k = 'Schlüssel mit Ümlaut und  zwei Leerzeichen'
    expect(entschluesseln(verschluesseln(k))).toBe(k)
  })

  it('und leer bleibt leer', () => {
    expect(entschluesseln(verschluesseln(''))).toBe('')
  })

  /*
   * Zweimal derselbe Schlüssel darf nicht zweimal denselben Geheimtext
   * ergeben — sonst ließe sich an der Tabelle ablesen, welche Kunden
   * denselben Schlüssel benutzen.
   */
  it('zweimal dasselbe ergibt zweimal etwas anderes', () => {
    const a = verschluesseln('gleich')
    const b = verschluesseln('gleich')
    expect(a).not.toBe(b)
    expect(entschluesseln(a)).toBe('gleich')
    expect(entschluesseln(b)).toBe('gleich')
  })

  it('der Klartext steht nirgends im Geheimtext', () => {
    const k = 'ZUGANGSSCHLUESSEL'
    expect(verschluesseln(k)).not.toContain(k)
  })

  it('die Fassungsnummer steht vorn', () => {
    expect(verschluesseln('x').startsWith('v1.')).toBe(true)
  })
})

describe('§292 Was nicht stimmt, gibt null', () => {
  it('nichts, leer, Unsinn', () => {
    expect(entschluesseln(null)).toBeNull()
    expect(entschluesseln(undefined)).toBeNull()
    expect(entschluesseln('')).toBeNull()
    expect(entschluesseln('einfach text')).toBeNull()
    expect(entschluesseln('v1.zu.wenig')).toBeNull()
  })

  it('eine unbekannte Fassung wird nicht geraten', () => {
    const echt = verschluesseln('geheim')
    expect(entschluesseln(echt.replace(/^v1\./, 'v2.'))).toBeNull()
  })

  /*
   * DER PUNKT, FÜR DEN ES GCM IST: Ein veränderter Geheimtext wird erkannt
   * und NICHT halb entschlüsselt. Bei einem Zugangsschlüssel ist das der
   * Unterschied zwischen „geht nicht" und „geht woandershin".
   */
  it('ein verändertes Geheimnis wird erkannt', () => {
    const echt = verschluesseln('sk_live_echt')
    const teile = echt.split('.')
    const verdreht = [...teile]
    // Ein einziges Zeichen im Geheimtext tauschen.
    const roh = Buffer.from(teile[3], 'base64url')
    roh[0] = roh[0] ^ 0x01
    verdreht[3] = roh.toString('base64url')
    expect(entschluesseln(verdreht.join('.'))).toBeNull()
  })

  it('und eine veränderte Prüfmarke ebenso', () => {
    const teile = verschluesseln('sk_live_echt').split('.')
    const roh = Buffer.from(teile[2], 'base64url')
    roh[0] = roh[0] ^ 0x01
    teile[2] = roh.toString('base64url')
    expect(entschluesseln(teile.join('.'))).toBeNull()
  })

  /*
   * Die Gegenprobe zu allem oben: Ein UNVERÄNDERTER Geheimtext muss
   * durchkommen. Ohne sie wäre „alles gibt null" auch dann grün, wenn gar
   * nichts mehr entschlüsselt würde.
   */
  it('der unveränderte kommt durch', () => {
    const echt = verschluesseln('sk_live_echt')
    expect(entschluesseln(echt)).toBe('sk_live_echt')
  })
})

describe('§292 Das Ende zum Wiedererkennen', () => {
  it('zeigt die letzten vier Zeichen', () => {
    expect(schluesselEnde('sk_live_4f8a2b91c7d3e6f0')).toBe('…e6f0')
  })

  /* Bei einem kurzen Schlüssel stünde sonst die Hälfte da. */
  it('bei einem kurzen gar nichts', () => {
    expect(schluesselEnde('kurz')).toBe('…')
    expect(schluesselEnde('elfzeichen')).toBe('…')
    expect(schluesselEnde('zwoelfzeiche')).toBe('…iche')
  })

  it('und Leerraum zählt nicht mit', () => {
    expect(schluesselEnde('  sk_live_4f8a2b91c7d3e6f0  ')).toBe('…e6f0')
  })
})
