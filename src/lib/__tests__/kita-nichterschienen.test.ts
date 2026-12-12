/**
 * §307 „Nicht erschienen".
 *
 * Die gefährliche Richtung ist hier ausnahmsweise NICHT das übersehene Kind,
 * sondern die falsche Meldung: eine Nachricht an Eltern, deren Kind erst
 * mittags kommt, oder an einem Tag, an dem es gar nicht betreut wird. Die
 * Gegenproben stehen deshalb bei „meldet NICHT".
 */

import { describe, it, expect } from 'vitest'
import {
  faelligAb, istNichtErschienen, nachrichtAnEltern,
  NICHT_ERSCHIENEN_VOREINSTELLUNG, KARENZ_GRENZEN, ELTERNANTWORT_TEXT,
  type NichtErschienenRegel,
} from '../kita/nichterschienen'

// 2026-12-08 ist ein Dienstag.
const DIENSTAG = '2026-12-08'
const SAMSTAG = '2026-12-12'
const regel: NichtErschienenRegel = { an: true, karenzMinuten: 60, hausUhrzeit: '09:30', elternBenachrichtigen: true }
const fruehkind = [1, 2, 3, 4, 5].map(wochentag => ({ wochentag, von: '07:30', bis: '15:00' }))
const hortkind = [1, 2, 3, 4, 5].map(wochentag => ({ wochentag, von: '12:00', bis: '17:00' }))

describe('faelligAb — ab wann ein Kind vermisst wird', () => {
  it('vereinbarter Beginn plus Karenz', () => {
    expect(faelligAb(fruehkind, DIENSTAG, regel)).toBe('08:30')
  })

  it('ein Hortkind wird erst nach seinem Beginn vermisst, nicht um neun', () => {
    // Der Grund, warum es keine feste Uhrzeit fürs ganze Haus gibt.
    expect(faelligAb(hortkind, DIENSTAG, regel)).toBe('13:00')
  })

  it('ohne eingetragene Betreuungszeit gilt die Hausuhrzeit', () => {
    expect(faelligAb([], DIENSTAG, regel)).toBe('09:30')
  })

  it('GEGENPROBE: an einem Tag ohne Betreuung wird nichts fällig', () => {
    expect(faelligAb(fruehkind, SAMSTAG, regel)).toBeNull()
  })

  it('GEGENPROBE: ist die Regel aus, wird nie etwas fällig', () => {
    expect(faelligAb(fruehkind, DIENSTAG, { ...regel, an: false })).toBeNull()
    expect(faelligAb([], DIENSTAG, { ...regel, an: false })).toBeNull()
  })

  it('eine andere Karenz verschiebt die Uhrzeit', () => {
    expect(faelligAb(fruehkind, DIENSTAG, { ...regel, karenzMinuten: 15 })).toBe('07:45')
    expect(faelligAb(fruehkind, DIENSTAG, { ...regel, karenzMinuten: 240 })).toBe('11:30')
  })

  it('rechnet nicht über Mitternacht hinaus', () => {
    const spaet = [{ wochentag: 2, von: '22:30', bis: '23:30' }]
    expect(faelligAb(spaet, DIENSTAG, { ...regel, karenzMinuten: 240 })).toBe('23:59')
  })
})

describe('istNichtErschienen', () => {
  it('erwartet und die Zeit ist um: ja', () => {
    expect(istNichtErschienen('erwartet', '08:30', '08:30')).toBe(true)
    expect(istNichtErschienen('erwartet', '08:30', '10:15')).toBe(true)
  })

  it('GEGENPROBE: eine Minute davor noch nicht', () => {
    expect(istNichtErschienen('erwartet', '08:30', '08:29')).toBe(false)
  })

  it('GEGENPROBE: wer da, gegangen oder abgemeldet ist, fehlt nicht', () => {
    for (const stand of ['da', 'gegangen', 'abgemeldet'] as const) {
      expect(istNichtErschienen(stand, '08:30', '12:00'), stand).toBe(false)
    }
  })

  it('GEGENPROBE: wen die Eltern als „ist da" gemeldet haben, den vermisst niemand', () => {
    // Dort wartet eine Bestätigung. Eine Nachricht „nicht angekommen" an
    // Eltern, die eben „ist da" getippt haben, wäre absurd.
    expect(istNichtErschienen('gemeldet', '08:30', '12:00')).toBe(false)
  })

  it('ohne Fälligkeit nie', () => {
    expect(istNichtErschienen('erwartet', null, '23:59')).toBe(false)
  })
})

describe('Voreinstellung und Grenzen', () => {
  it('die Gruppe sieht es von Haus aus, die Eltern bekommen von Haus aus NICHTS', () => {
    // Eine Nachricht nach außen schaltet das Programm nicht von sich aus ein.
    expect(NICHT_ERSCHIENEN_VOREINSTELLUNG.an).toBe(true)
    expect(NICHT_ERSCHIENEN_VOREINSTELLUNG.elternBenachrichtigen).toBe(false)
  })

  it('die Karenz hat ein Unten und ein Oben', () => {
    expect(KARENZ_GRENZEN.von).toBeGreaterThanOrEqual(5)
    expect(KARENZ_GRENZEN.bis).toBeLessThanOrEqual(360)
    expect(NICHT_ERSCHIENEN_VOREINSTELLUNG.karenzMinuten).toBeGreaterThanOrEqual(KARENZ_GRENZEN.von)
    expect(NICHT_ERSCHIENEN_VOREINSTELLUNG.karenzMinuten).toBeLessThanOrEqual(KARENZ_GRENZEN.bis)
  })
})

describe('Die Nachricht an die Eltern', () => {
  const n = nachrichtAnEltern('Mia')

  it('nennt das Kind beim Vornamen', () => {
    expect(n.titel).toContain('Mia')
    expect(n.text).toContain('Mia')
  })

  it('ist ruhig: kein Alarmwort, kein Ausrufezeichen', () => {
    const alles = `${n.titel} ${n.text}`
    expect(alles).not.toMatch(/vermisst|fehlt|Achtung|dringend|sofort|!/i)
  })

  it('macht keinen Vorwurf', () => {
    expect(`${n.titel} ${n.text}`).not.toMatch(/vergessen|versäumt|müssen|Pflicht/i)
  })

  it('nennt nicht den Nachnamen und keine Gruppe', () => {
    // Die Nachricht erscheint auf einem Sperrbildschirm.
    expect(nachrichtAnEltern('Mia').text).not.toMatch(/Gruppe \d|Bärenbande/)
  })

  it('es gibt genau die zwei Antworten', () => {
    expect(Object.keys(ELTERNANTWORT_TEXT).sort()).toEqual(['abgemeldet', 'spaeter'])
  })
})
