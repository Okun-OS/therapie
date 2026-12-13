/**
 * §293 Welche Tage ein Dienstwunsch meint.
 *
 * Jede Prüfung richtet ihren Ausgangszustand selbst ein, und zu jeder
 * Fähigkeit steht die Gegenprobe daneben: Eine Prüfung, die nur zeigt, dass
 * etwas angenommen wird, zeigt nicht, dass etwas anderes abgelehnt wird.
 */

import { describe, it, expect } from 'vitest'
import {
  HOECHSTE_WUNSCHTAGE,
  istZeitraum,
  wunschTage,
  beruehrtZeitraum,
  wunschtageText,
  wunschspanneFehler,
} from '../wunschtage'

describe('istZeitraum', () => {
  it('ein Wunsch ohne dateTo ist ein einzelner Tag', () => {
    expect(istZeitraum({ date: '2026-12-01' })).toBe(false)
    expect(istZeitraum({ date: '2026-12-01', dateTo: null })).toBe(false)
  })

  it('dateTo gleich date ist ebenfalls ein einzelner Tag', () => {
    // Die Oberfläche schickt bei einem Einzeltag mitunter beide Felder gleich.
    // Daraus darf kein „Zeitraum" werden, sonst steht „01.12. – 01.12. (1 Tage)".
    expect(istZeitraum({ date: '2026-12-01', dateTo: '2026-12-01' })).toBe(false)
  })

  it('ein späterer letzter Tag ist ein Zeitraum', () => {
    expect(istZeitraum({ date: '2026-12-01', dateTo: '2026-12-02' })).toBe(true)
  })

  it('GEGENPROBE: ein FRÜHERER letzter Tag ist kein Zeitraum', () => {
    // Umgekehrt eingegeben ergibt das keinen Zeitraum, sondern einen Tag —
    // und nicht etwa eine Schleife, die rückwärts läuft.
    expect(istZeitraum({ date: '2026-12-05', dateTo: '2026-12-01' })).toBe(false)
  })
})

describe('wunschTage', () => {
  it('ein einzelner Tag ergibt genau diesen Tag', () => {
    expect(wunschTage({ date: '2026-12-01' })).toEqual(['2026-12-01'])
  })

  it('ein Zeitraum ergibt alle Tage einschließlich der Grenzen', () => {
    expect(wunschTage({ date: '2026-12-01', dateTo: '2026-12-04' }))
      .toEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'])
  })

  it('über den Monatswechsel hinweg', () => {
    expect(wunschTage({ date: '2026-11-29', dateTo: '2026-12-02' }))
      .toEqual(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02'])
  })

  it('über den Jahreswechsel hinweg', () => {
    expect(wunschTage({ date: '2026-12-31', dateTo: '2027-01-02' }))
      .toEqual(['2026-12-31', '2027-01-01', '2027-01-02'])
  })

  it('der 29. Februar eines Schaltjahres fehlt nicht', () => {
    expect(wunschTage({ date: '2028-02-28', dateTo: '2028-03-01' }))
      .toEqual(['2028-02-28', '2028-02-29', '2028-03-01'])
  })

  it('kein Schaltjahr: der 29. Februar kommt nicht vor', () => {
    expect(wunschTage({ date: '2027-02-27', dateTo: '2027-03-01' }))
      .toEqual(['2027-02-27', '2027-02-28', '2027-03-01'])
  })

  it('die Grenze schneidet auf den geplanten Zeitraum zu', () => {
    expect(wunschTage(
      { date: '2026-11-28', dateTo: '2026-12-03' },
      { von: '2026-12-01', bis: '2026-12-31' },
    )).toEqual(['2026-12-01', '2026-12-02', '2026-12-03'])
  })

  it('liegt der Wunsch ganz außerhalb, kommt nichts zurück', () => {
    expect(wunschTage(
      { date: '2026-10-01', dateTo: '2026-10-05' },
      { von: '2026-12-01', bis: '2026-12-31' },
    )).toEqual([])
  })

  /*
   * §293 Diese drei sind der Grund, warum diese Funktion eine LISTE
   * zurückgibt und keinen Tag: Ein unlesbarer Wunsch ergibt nichts — und
   * zwar sichtbar nichts, statt einen erfundenen Tag.
   */
  it('ein unlesbares Datum ergibt eine leere Liste und keinen Fehler', () => {
    expect(wunschTage({ date: 'morgen' })).toEqual([])
    expect(wunschTage({ date: '' })).toEqual([])
    expect(wunschTage({ date: '2026-02-31' })).toEqual([])
  })

  it('ein umgekehrter Zeitraum ergibt den ersten Tag und läuft nicht rückwärts', () => {
    expect(wunschTage({ date: '2026-12-05', dateTo: '2026-12-01' }))
      .toEqual(['2026-12-05'])
  })

  it('ein unlesbarer letzter Tag ergibt eine leere Liste', () => {
    // Nicht „dann halt nur der erste Tag": Wer einen Zeitraum eingereicht
    // hat, soll nicht stillschweigend einen Tag bekommen.
    expect(wunschTage({ date: '2026-12-01', dateTo: 'bis Weihnachten' })).toEqual([])
  })

  it('ein maßlos langer Zeitraum wird auf die Obergrenze gekappt', () => {
    const tage = wunschTage({ date: '2026-01-01', dateTo: '2036-01-01' })
    expect(tage).toHaveLength(HOECHSTE_WUNSCHTAGE)
    expect(tage[0]).toBe('2026-01-01')
  })

  it('GEGENPROBE: genau die Obergrenze wird NICHT gekappt', () => {
    // Sonst wäre die Grenze faktisch um einen Tag kleiner als angegeben, und
    // der letzte zulässige Tag fiele still heraus.
    const letzter = wunschTage({ date: '2026-01-01' })[0]
    expect(letzter).toBe('2026-01-01')
    const voll = wunschTage({ date: '2026-01-01', dateTo: '2026-04-02' })
    expect(voll).toHaveLength(HOECHSTE_WUNSCHTAGE)
    expect(voll[voll.length - 1]).toBe('2026-04-02')
  })
})

describe('beruehrtZeitraum', () => {
  it('ein Zeitraum, der in den geplanten hineinragt, berührt ihn', () => {
    // Genau der Fall, der vorher herausfiel: Der Wunsch BEGINNT im November,
    // gehört aber in die Planung des Dezembers.
    expect(beruehrtZeitraum(
      { date: '2026-11-28', dateTo: '2026-12-05' }, '2026-12-01', '2026-12-31',
    )).toBe(true)
  })

  it('ein Zeitraum, der den geplanten umspannt, berührt ihn', () => {
    expect(beruehrtZeitraum(
      { date: '2026-11-01', dateTo: '2027-01-31' }, '2026-12-01', '2026-12-07',
    )).toBe(true)
  })

  it('ein Einzeltag im Zeitraum berührt ihn', () => {
    expect(beruehrtZeitraum({ date: '2026-12-15' }, '2026-12-01', '2026-12-31')).toBe(true)
  })

  it('GEGENPROBE: der Tag unmittelbar vor dem Zeitraum berührt ihn nicht', () => {
    expect(beruehrtZeitraum({ date: '2026-11-30' }, '2026-12-01', '2026-12-31')).toBe(false)
  })

  it('GEGENPROBE: der Tag unmittelbar nach dem Zeitraum berührt ihn nicht', () => {
    expect(beruehrtZeitraum({ date: '2027-01-01' }, '2026-12-01', '2026-12-31')).toBe(false)
  })
})

describe('wunschtageText', () => {
  it('ein Einzeltag steht mit Wochentag', () => {
    // Der 1. Dezember 2026 ist ein Dienstag.
    expect(wunschtageText({ date: '2026-12-01' })).toBe('Di, 01.12.')
  })

  it('der Wochentag ist nicht um einen Tag verschoben', () => {
    // §283 Die ganze Datumsrechnung läuft in UTC, weil `new Date('2026-12-01')`
    // örtlich östlich von Greenwich sonst der 30. November wird.
    expect(wunschtageText({ date: '2026-12-05' })).toBe('Sa, 05.12.')
    expect(wunschtageText({ date: '2026-12-06' })).toBe('So, 06.12.')
  })

  it('ein Zeitraum steht mit Anzahl der Tage', () => {
    expect(wunschtageText({ date: '2026-12-01', dateTo: '2026-12-05' }))
      .toBe('01.12. – 05.12. (5 Tage)')
  })

  it('GEGENPROBE: ein Zeitraum von einem Tag wird als Tag geschrieben', () => {
    expect(wunschtageText({ date: '2026-12-01', dateTo: '2026-12-01' })).toBe('Di, 01.12.')
  })
})

describe('wunschspanneFehler', () => {
  it('ein einzelner gültiger Tag ist in Ordnung', () => {
    expect(wunschspanneFehler('2026-12-01')).toBeNull()
    expect(wunschspanneFehler('2026-12-01', null)).toBeNull()
  })

  it('ein gültiger Zeitraum ist in Ordnung', () => {
    expect(wunschspanneFehler('2026-12-01', '2026-12-10')).toBeNull()
  })

  it('ein unlesbarer erster Tag wird benannt', () => {
    expect(wunschspanneFehler('irgendwann')).toMatch(/erste Tag/)
  })

  it('ein unlesbarer letzter Tag wird benannt', () => {
    expect(wunschspanneFehler('2026-12-01', 'irgendwann')).toMatch(/letzte Tag/)
  })

  it('ein umgekehrter Zeitraum wird benannt und nicht stillschweigend gedreht', () => {
    // Gedreht würde aus „vom 10. bis zum 1." ein Wunsch über zehn Tage, den
    // niemand eingereicht hat.
    expect(wunschspanneFehler('2026-12-10', '2026-12-01')).toMatch(/vor dem ersten/)
  })

  it('ein zu langer Zeitraum wird benannt und sagt, was zu tun ist', () => {
    const fehler = wunschspanneFehler('2026-01-01', '2026-12-31')
    expect(fehler).toContain(String(HOECHSTE_WUNSCHTAGE))
    expect(fehler).toMatch(/mehrere Wünsche/)
  })

  it('GEGENPROBE: genau die Obergrenze wird nicht beanstandet', () => {
    // 1.1. bis 2.4.2026 sind 92 Tage.
    expect(wunschspanneFehler('2026-01-01', '2026-04-02')).toBeNull()
    // Einen Tag mehr nicht.
    expect(wunschspanneFehler('2026-01-01', '2026-04-03')).not.toBeNull()
  })
})
