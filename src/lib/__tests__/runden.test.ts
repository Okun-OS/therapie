import { describe, it, expect } from 'vitest'
import { kaufmaennisch } from '@/lib/runden'

/**
 * §329 Kaufmännisch runden. Geprüft wird gegen eine Rechnung in ganzen
 * Zahlen — die kann sich nicht verrechnen, wo der Rechner mit Kommazahlen
 * rauscht.
 */

/** Minuten × Stundenlohn (Cent) × Prozent / 6000 = Betrag in Cent — exakt, kaufmännisch gerundet, in ganzen Zahlen. */
function centExakt(minuten: number, lohnCent: number, prozent: number): number {
  const zaehler = BigInt(minuten) * BigInt(lohnCent) * BigInt(prozent)
  const nenner = BigInt(6000)
  // (2·Zähler + Nenner) / (2·Nenner), abgerundet — das ist „halb und mehr nach oben".
  return Number((BigInt(2) * zaehler + nenner) / (BigInt(2) * nenner))
}
const alsKommazahl = (minuten: number, lohnCent: number, prozent: number) => (minuten / 60) * (lohnCent / 100) * (prozent / 100)

describe('§329 kaufmaennisch — der halbe Cent', () => {
  it('rundet einen halben Cent nach oben, auch wo der Rechner ihn knapp darunter ablegt', () => {
    expect(kaufmaennisch(1.005)).toBe(1.01)
    expect(kaufmaennisch(2.675)).toBe(2.68)
    expect(kaufmaennisch(8.475)).toBe(8.48)
    expect(kaufmaennisch(0.005)).toBe(0.01)
    expect(kaufmaennisch(237.115)).toBe(237.12)
    expect(kaufmaennisch(1.015)).toBe(1.02)
  })

  it('WARUM es die Funktion gibt: Die alte Schreibweise rundet 1,005 auf 1,00', () => {
    expect(Math.round(1.005 * 100) / 100).toBe(1)
    expect(Math.round(1.015 * 100) / 100).toBe(1.01)
    expect(Math.round(0.145 * 100) / 100).toBe(0.14)
    // Nicht jeder halbe Cent: 2,675 und 8,475 trifft sie. Unter den zehntausend halben Cent bis 100 € verfehlt sie 572 —
    // welche, hängt an der Binärdarstellung und ist von außen nicht zu erraten.
    expect(Math.round(2.675 * 100) / 100).toBe(2.68)
    let verfehlt = 0
    for (let k = 5; k < 100000; k += 10) if (Math.round((k / 1000) * 100) !== (k + 5) / 10) verfehlt++
    expect(verfehlt).toBe(572)
  })

  it('… und `kaufmaennisch` trifft jeden dieser zehntausend', () => {
    for (let k = 5; k < 100000; k += 10) {
      const ist = Math.round(kaufmaennisch(k / 1000) * 100)
      if (ist !== (k + 5) / 10) throw new Error(`${k / 1000}: ${ist} statt ${(k + 5) / 10} Cent`)
    }
  })

  it('das Rauschen einer Summe ändert nichts: knapp darunter und knapp darüber ergeben denselben Cent', () => {
    expect(kaufmaennisch(8.474999999999998)).toBe(8.48)
    expect(kaufmaennisch(8.475000000000001)).toBe(8.48)
    // Dieselben drei Tage, in zwei Reihenfolgen summiert.
    const tage = [2.825, 2.825, 2.825]
    const vorwaerts = tage.reduce((s, x) => s + x, 0)
    const rueckwaerts = [...tage].reverse().reduce((s, x) => x + s, 0)
    expect(kaufmaennisch(vorwaerts)).toBe(8.48)
    expect(kaufmaennisch(rueckwaerts)).toBe(8.48)
  })

  it('GEGENPROBE: Was NICHT auf dem halben Cent liegt, bleibt auf seiner Seite — auch ganz knapp daneben', () => {
    expect(kaufmaennisch(8.4749)).toBe(8.47)
    expect(kaufmaennisch(8.4751)).toBe(8.48)
    // Der kleinste Abstand, den ein Zuschlag von einem halben Cent haben kann: ein Sechstausendstel Cent.
    expect(kaufmaennisch(8.475 - 1 / 600000)).toBe(8.47)
    expect(kaufmaennisch(8.475 + 1 / 600000)).toBe(8.48)
    expect(kaufmaennisch(0.004999)).toBe(0)
  })

  it('negative Beträge runden von der Null weg — und aus einer negativen Null wird keine', () => {
    expect(kaufmaennisch(-1.005)).toBe(-1.01)
    expect(kaufmaennisch(-8.475)).toBe(-8.48)
    expect(kaufmaennisch(-8.4749)).toBe(-8.47)
    expect(Object.is(kaufmaennisch(-0.004), 0)).toBe(true)
    expect(Object.is(kaufmaennisch(0), 0)).toBe(true)
  })

  it('was schon auf den Cent steht, bleibt, wie es ist', () => {
    for (const betrag of [0, 0.01, 0.1, 1, 8.48, 12.34, 237.12, 1999.99, 100000, 123456.78]) expect(kaufmaennisch(betrag), String(betrag)).toBe(betrag)
  })

  it('andere Stellenzahlen: Stunden auf zwei, ganze Euro auf null', () => {
    expect(kaufmaennisch(1.25, 1)).toBe(1.3)
    expect(kaufmaennisch(2.5, 0)).toBe(3)
    expect(kaufmaennisch(0.125, 2)).toBe(0.13)
    expect(kaufmaennisch(7.0049999, 2)).toBe(7)
  })

  it('was keine Zahl ist, bleibt, was es ist', () => {
    expect(kaufmaennisch(Number.NaN)).toBeNaN()
    expect(kaufmaennisch(Number.POSITIVE_INFINITY)).toBe(Number.POSITIVE_INFINITY)
  })
})

describe('§329 kaufmaennisch — gegen die Rechnung in ganzen Zahlen', () => {
  it('jeder Zuschlag aus Minuten, Stundenlohn und Prozent: derselbe Cent wie in ganzen Zahlen gerechnet', () => {
    const loehne = [1250, 1341, 1500, 1750, 2000, 2150, 2198, 2260, 2499, 3333]
    const prozente = [20, 25, 40, 50, 100, 125, 150]
    let geprueft = 0
    let halbeCent = 0
    for (const lohn of loehne) {
      for (const prozent of prozente) {
        for (let minuten = 1; minuten <= 600; minuten += 1) {
          const erwartet = centExakt(minuten, lohn, prozent)
          const ist = Math.round(kaufmaennisch(alsKommazahl(minuten, lohn, prozent)) * 100)
          if (ist !== erwartet) throw new Error(`${minuten} min × ${lohn} ct × ${prozent} %: ${ist} statt ${erwartet} Cent`)
          geprueft++
          // Der Betrag in Cent ist (Minuten × Lohn × Prozent) / 6000 — ein halber Cent, wenn dabei genau 3000 übrig bleiben.
          if ((minuten * lohn * prozent) % 6000 === 3000) halbeCent++
        }
      }
    }
    expect(geprueft).toBe(10 * 7 * 600)
    // Unter diesen Fällen sind genug EXAKTE halbe Cent — sonst prüfte der Test die Stelle nicht, um die es geht.
    expect(halbeCent).toBeGreaterThan(300)
  })

  it('GEGENPROBE: Die alte Schreibweise verfehlt unter denselben Fällen mindestens einen Cent', () => {
    let verfehlt = 0
    for (const lohn of [1250, 1341, 2000, 2150, 2260]) {
      for (const prozent of [25, 50]) {
        for (let minuten = 1; minuten <= 600; minuten++) {
          const alt = Math.round(Math.round(alsKommazahl(minuten, lohn, prozent) * 100) / 100 * 100)
          if (alt !== centExakt(minuten, lohn, prozent)) verfehlt++
        }
      }
    }
    expect(verfehlt).toBeGreaterThan(0)
  })

  it('die Summe eines Monats: zwanzig Tage in jeder Reihenfolge — derselbe Cent wie in ganzen Zahlen', () => {
    // Zwanzig Dienste mit je 30 Minuten Nachtarbeit zu 22,60 € und 25 %: 20 × 2,825 = 56,50 € — und Teilsummen liegen auf halben Cent.
    const minutenJeTag = Array.from({ length: 20 }, (_, i) => 30 + (i % 3) * 15)
    const exakt = centExakt(minutenJeTag.reduce((s, m) => s + m, 0), 2260, 25)
    const betraege = minutenJeTag.map(m => alsKommazahl(m, 2260, 25))
    const reihenfolgen = [
      betraege, [...betraege].reverse(),
      [...betraege].sort((a, b) => a - b), [...betraege].sort((a, b) => b - a),
      betraege.filter((_, i) => i % 2 === 0).concat(betraege.filter((_, i) => i % 2 === 1)),
    ]
    for (const reihe of reihenfolgen) expect(Math.round(kaufmaennisch(reihe.reduce((s, x) => s + x, 0)) * 100)).toBe(exakt)
  })
})
