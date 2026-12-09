import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { euroZahl, formatEuros } from '@/lib/surcharge-engine'

/**
 * §328 Ein Betrag steht auf der Zuschlagsübersicht zweimal: auf dem Bildschirm
 * (`formatEuros`) und in der CSV-Datei derselben Seite (`euroZahl`). An einem
 * halben Cent nannten die beiden verschiedene Zahlen — die Datei rundete mit
 * `toFixed` die Binärzahl. Gefunden am 09.12.2026 an einem Nachtzuschlag von
 * genau 8,475 €.
 */
const HALBE_CENT = [8.475, 1.005, 2.675, 0.125, 10.235, 0.005, 237.115, 4.565]
const ziffern = (text: string) => text.replace(/[^0-9]/g, '')

describe('§328 Bildschirm und Datei runden einen Betrag gleich', () => {
  it('8,475 € sind 8,48 € — auf dem Bildschirm und in der Datei', () => {
    expect(formatEuros(8.475)).toMatch(/^8,48\s€$/)
    expect(euroZahl(8.475)).toBe('8.48')
  })

  it('WARUM es `euroZahl` gibt: `toFixed` macht aus demselben Betrag 8,47', () => {
    expect((8.475).toFixed(2)).toBe('8.47')
  })

  it('an jedem halben Cent nennen beide dieselben Ziffern', () => {
    for (const betrag of HALBE_CENT) expect(ziffern(euroZahl(betrag)), String(betrag)).toBe(ziffern(formatEuros(betrag)))
  })

  it('… und an gewöhnlichen Beträgen auch: zwei Stellen, Punkt, keine Tausendertrennung', () => {
    expect(euroZahl(0)).toBe('0.00')
    expect(euroZahl(12)).toBe('12.00')
    expect(euroZahl(1234.5)).toBe('1234.50')
    expect(euroZahl(237.12)).toBe('237.12')
    for (const betrag of [0, 12, 1234.5, 237.12, 99.994, 99.996]) expect(ziffern(euroZahl(betrag)), String(betrag)).toBe(ziffern(formatEuros(betrag)))
  })

  it('GEGENPROBE: Mit `toFixed` gäbe es unter diesen Beträgen mindestens einen, bei dem Datei und Bildschirm auseinanderliegen', () => {
    expect(HALBE_CENT.filter(betrag => ziffern(betrag.toFixed(2)) !== ziffern(formatEuros(betrag))).length).toBeGreaterThan(0)
  })

  /*
   * §329 Und das Rauschen einer Summe: Derselbe Zuschlag, aus denselben Tagen in anderer Reihenfolge summiert,
   * ist einmal 8,475000000000001 und einmal 8,474999999999998. Das Werkzeug des Browsers allein macht aus dem
   * zweiten 8,47 € — erst die gemeinsame Rundung davor (`runden.ts`) nennt für beide 8,48 €.
   */
  it('§329 das Rauschen einer Summe ändert nicht, was dasteht — auf dem Bildschirm und in der Datei', () => {
    for (const betrag of [8.474999999999998, 8.475, 8.475000000000001]) {
      expect(formatEuros(betrag), String(betrag)).toMatch(/^8,48\s€$/)
      expect(euroZahl(betrag), String(betrag)).toBe('8.48')
    }
    expect(formatEuros(1.275)).toMatch(/^1,28\s€$/)
    expect(euroZahl(1.0049999999999999)).toBe('1.01')
  })

  it('GEGENPROBE: Das Werkzeug des Browsers allein macht aus 8,474999999999998 eine 8,47', () => {
    expect(new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(8.474999999999998)).toBe('8.47')
  })

  it('die Zuschlagsübersicht schreibt keinen Betrag mehr mit `toFixed` in die Datei', () => {
    const seite = readFileSync(join(process.cwd(), 'src/app/admin/surcharges/page.tsx'), 'utf8')
    expect(seite).not.toMatch(/[eE]uros\.toFixed\(/)
    expect(seite).toContain('euroZahl(totalEuros)')
    expect(seite).toContain('euroZahl(r.euros)')
  })
})
