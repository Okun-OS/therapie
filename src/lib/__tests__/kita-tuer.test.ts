import { describe, it, expect } from 'vitest'
import {
  istTuerkennung, tueradresse, tippzeit, UHREN_TOLERANZ_MINUTEN, istFrischerTipp, UMWEG_MINUTEN,
  istFremdeHerkunft, type Seitenaufruf,
} from '../kita/tuer'

/**
 * §311–§313 Die Tür: die Form der Kennung und die Uhrzeit des Tippens.
 *
 * Die Zeiten unten sind in UTC geschrieben; der Betrieb rechnet in Berliner
 * Zeit (im Dezember UTC+1, im Juli UTC+2). Wo es auf die Tagesgrenze ankommt,
 * steht es dabei.
 */

describe('Die Kennung eines Türschilds', () => {
  const echt = 'AbCdEfGhIjKlMnOpQrStUv'   // 22 Zeichen

  it('erkennt die Form: 22 Zeichen, URL-sicher', () => {
    expect(echt.length).toBe(22)
    expect(istTuerkennung(echt)).toBe(true)
    expect(istTuerkennung('abcdefghij_-0123456789')).toBe(true)
  })

  it('GEGENPROBE: alles andere ist kein Schild', () => {
    for (const wert of [
      '', 'kurz', echt + 'x', echt.slice(1), `${echt.slice(0, 21)}/`, `${echt.slice(0, 21)}.`,
      `${echt.slice(0, 20)}%2`, '../../../etc/passwd....', ' ' + echt.slice(1), null, undefined, 42, {},
    ]) {
      expect(istTuerkennung(wert), JSON.stringify(wert)).toBe(false)
    }
  })

  it('die Adresse auf dem Aufkleber', () => {
    expect(tueradresse('https://okun-workforce.com', echt)).toBe(`https://okun-workforce.com/t/${echt}`)
    // Ein Schrägstrich am Ende der Basis macht keine doppelte Adresse.
    expect(tueradresse('https://okun-workforce.com/', echt)).toBe(`https://okun-workforce.com/t/${echt}`)
  })
})

describe('§313 Die Uhrzeit einer Meldung', () => {
  // 08.12.2026, 08:15 in Berlin
  const jetzt = new Date('2026-12-08T07:15:00Z')

  it('ohne Angabe gilt jetzt', () => {
    for (const leer of [undefined, null, '']) {
      expect(tippzeit(leer, jetzt)).toEqual({ ok: true, uhrzeit: '08:15', nachgereicht: false })
    }
  })

  it('nachgereicht gilt die Uhrzeit des TIPPENS, nicht die des Hochladens', () => {
    // Um 7:42 an der Tür getippt, um 8:15 wieder Netz.
    expect(tippzeit('2026-12-08T06:42:00Z', jetzt)).toEqual({ ok: true, uhrzeit: '07:42', nachgereicht: true })
  })

  it('eine Meldung von eben ist nicht „nachgereicht"', () => {
    expect(tippzeit('2026-12-08T07:14:30Z', jetzt)).toEqual({ ok: true, uhrzeit: '08:14', nachgereicht: false })
  })

  it('geht die Uhr des Telefons vor, gilt jetzt — nie eine Uhrzeit aus der Zukunft', () => {
    // Eine Stunde voraus: verstellte Uhr.
    expect(tippzeit('2026-12-08T08:15:00Z', jetzt)).toEqual({ ok: true, uhrzeit: '08:15', nachgereicht: false })
    // Eine Minute voraus, innerhalb der Toleranz: trotzdem nicht nach jetzt.
    const knapp = tippzeit('2026-12-08T07:16:00Z', jetzt)
    expect(knapp.ok && knapp.uhrzeit).toBe('08:15')
  })

  it('die Toleranz ist klein — Minuten, nicht Stunden', () => {
    expect(UHREN_TOLERANZ_MINUTEN).toBeLessThanOrEqual(5)
  })

  it('eine Meldung von GESTERN wird abgewiesen, nicht umgedeutet', () => {
    const p = tippzeit('2026-12-07T06:42:00Z', jetzt)
    expect(p.ok).toBe(false)
    if (!p.ok) {
      expect(p.text).toMatch(/nicht von heute/)
      expect(p.grund).toBe('nicht_heute')
    }
  })

  it('die Tagesgrenze ist die des Betriebs, nicht die von UTC', () => {
    // 00:30 in Berlin am 08.12. ist 23:30 UTC am 07.12. — das ist HEUTE.
    const frueh = new Date('2026-12-08T05:00:00Z')    // 06:00 in Berlin
    expect(tippzeit('2026-12-07T23:30:00Z', frueh)).toEqual({ ok: true, uhrzeit: '00:30', nachgereicht: true })
    // 23:30 in Berlin am 07.12. ist 22:30 UTC am 07.12. — das ist GESTERN.
    expect(tippzeit('2026-12-07T22:30:00Z', frueh).ok).toBe(false)
  })

  it('im Sommer genauso (UTC+2)', () => {
    const sommer = new Date('2026-07-01T06:15:00Z')   // 08:15 in Berlin
    expect(tippzeit('2026-07-01T05:42:00Z', sommer)).toEqual({ ok: true, uhrzeit: '07:42', nachgereicht: true })
  })

  it('Unlesbares wird abgewiesen', () => {
    for (const wert of ['gestern', '2026-13-45', 42, {}, true]) {
      const p = tippzeit(wert, jetzt)
      expect(p.ok, JSON.stringify(wert)).toBe(false)
      // Unlesbar ist etwas anderes als „von gestern" — der Grund sagt, was.
      if (!p.ok) expect(p.grund, JSON.stringify(wert)).toBe('unlesbar')
    }
  })
})

describe('§312 Darf die Seite an der Tür von selbst melden?', () => {
  // Der Normalfall: Telefon ans Schild gehalten, die Seite öffnet sich vorn.
  const tipp: Seitenaufruf = {
    art: 'navigate', sichtbar: true, vorausgeladen: false, wiederhergestellt: false, umwegMinuten: null,
    fremdeHerkunft: false,
  }

  it('ein frischer Aufruf im Vordergrund ist ein Tipp', () => {
    expect(istFrischerTipp(tipp)).toBe(true)
  })

  it('GEGENPROBE: neu geladen, zurückgeblättert, vorausgeladen — kein Tipp', () => {
    for (const art of ['reload', 'back_forward', 'prerender']) {
      expect(istFrischerTipp({ ...tipp, art }), art).toBe(false)
    }
  })

  it('ein Browser, der die Art nicht nennt, gilt als nicht frisch', () => {
    expect(istFrischerTipp({ ...tipp, art: undefined })).toBe(false)
    expect(istFrischerTipp({ ...tipp, art: '' })).toBe(false)
  })

  it('im Hintergrund geladen: kein Tipp', () => {
    expect(istFrischerTipp({ ...tipp, sichtbar: false })).toBe(false)
  })

  it('vom Browser vorausgeladen oder aus dem Speicher zurückgeholt: kein Tipp', () => {
    expect(istFrischerTipp({ ...tipp, vorausgeladen: true })).toBe(false)
    expect(istFrischerTipp({ ...tipp, wiederhergestellt: true })).toBe(false)
  })

  it('der Umweg über die Anmeldung zählt — solange er kurz war', () => {
    expect(istFrischerTipp({ ...tipp, umwegMinuten: 0 })).toBe(true)
    expect(istFrischerTipp({ ...tipp, umwegMinuten: 2.5 })).toBe(true)
    expect(istFrischerTipp({ ...tipp, umwegMinuten: UMWEG_MINUTEN })).toBe(true)
  })

  it('GEGENPROBE: wer sich erst abends anmeldet, steht nicht mehr an der Tür', () => {
    expect(istFrischerTipp({ ...tipp, umwegMinuten: UMWEG_MINUTEN + 0.1 })).toBe(false)
    expect(istFrischerTipp({ ...tipp, umwegMinuten: 12 * 60 })).toBe(false)
  })

  it('ein unsinniger Umweg (Uhr verstellt, kein Wert) ist kein Tipp', () => {
    expect(istFrischerTipp({ ...tipp, umwegMinuten: -5 })).toBe(false)
    expect(istFrischerTipp({ ...tipp, umwegMinuten: NaN })).toBe(false)
    expect(istFrischerTipp({ ...tipp, umwegMinuten: Infinity })).toBe(false)
  })

  it('der Umweg ist kurz bemessen', () => {
    expect(UMWEG_MINUTEN).toBeLessThanOrEqual(15)
  })

  it('über einen Verweis auf einer fremden Seite geöffnet: kein Tipp', () => {
    expect(istFrischerTipp({ ...tipp, fremdeHerkunft: true })).toBe(false)
  })
})

describe('§312 Von wo kam der Aufruf?', () => {
  const EIGENE = 'https://okun-workforce.com'

  it('keine Herkunft genannt (Aufkleber, Code, eingetippt, aus einer App): nicht fremd', () => {
    expect(istFremdeHerkunft('', EIGENE)).toBe(false)
  })

  it('von einer eigenen Seite — etwa nach dem Anmelden: nicht fremd', () => {
    expect(istFremdeHerkunft('https://okun-workforce.com/login', EIGENE)).toBe(false)
    expect(istFremdeHerkunft('https://okun-workforce.com/', EIGENE)).toBe(false)
  })

  it('GEGENPROBE: von einer anderen Seite: fremd', () => {
    expect(istFremdeHerkunft('https://beispiel.de/eine-seite', EIGENE)).toBe(true)
    expect(istFremdeHerkunft('https://www.google.com/', EIGENE)).toBe(true)
  })

  it('eine ähnlich aussehende Adresse ist nicht die eigene', () => {
    expect(istFremdeHerkunft('https://okun-workforce.com.beispiel.de/', EIGENE)).toBe(true)
    expect(istFremdeHerkunft('http://okun-workforce.com/', EIGENE)).toBe(true)          // ohne s
    expect(istFremdeHerkunft('https://app.okun-workforce.com/', EIGENE)).toBe(true)     // andere Unteradresse
  })

  it('was sich nicht lesen lässt, gilt als fremd — im Zweifel fragt die Seite', () => {
    expect(istFremdeHerkunft('kein verweis', EIGENE)).toBe(true)
  })
})
