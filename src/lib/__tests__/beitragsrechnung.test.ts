import { describe, it, expect } from 'vitest'
import {
  jeZurHaelfte, anteil, krankenbeitrag, pflegebeitrag,
  uebergangJeZurHaelfte, uebergangKrankenbeitrag, uebergangPflegebeitrag,
} from '../beitragsrechnung'

/**
 * §332 Die Beitragsrechnung an veröffentlichten Beispielen.
 *
 * Jede Zahl hier stammt aus einer Quelle, die NICHT dieses Programm ist — und steht mit ihrer Quelle da. Vorher
 * prüften die Tests der Beiträge Eigenschaften („der Arbeitnehmer zahlt an der Untergrenze nichts", „es steigt
 * durchgehend an"). Eigenschaften stimmten; die Beträge nicht. Im Übergangsbereich trug der Arbeitgeber den
 * Abschlag des Arbeitnehmers, und keine Eigenschaft hat es bemerkt.
 */

/** Der kaufmännisch gerundete Betrag in ganzen Zahlen — die zweite, unabhängige Rechnung. */
function exakt(cent: number, millionstel: number): number {
  return Number((BigInt(cent) * BigInt(millionstel) * BigInt(2) + BigInt(1000000)) / BigInt(2000000)) / 100
}

describe('Regelfall — §2 Abs. 1 BVV', () => {
  /*
   * Barmer, Sozialversicherungslexikon „Beitragsberechnung" (Stand 16.06.2026): 2.500 Euro, Zusatzbeitragssatz
   * 3,29 %. Die Zeilen des Beispiels sind die HALBEN Anteile; der Gesamtsozialversicherungsbeitrag ist ihre
   * Summe mal zwei.
   */
  it('das Beispiel der Barmer: 2.500 € ergeben je Seite 182,50 · 41,13 · 45,00 · 232,50 · 32,50 € — zusammen 533,63 €, der Gesamtbeitrag 1.067,26 €', () => {
    const kv = krankenbeitrag(2500, 0.146, 0.0329)
    const pv = pflegebeitrag(2500, { an: 0.018, ag: 0.018, zuschlag: 0, abschlag: 0 })
    const rv = jeZurHaelfte(2500, 0.186)
    const av = jeZurHaelfte(2500, 0.026)
    expect([kv.allgemein, kv.zusatz, pv.an, rv.an, av.an]).toEqual([182.5, 41.13, 45, 232.5, 32.5])
    const jeSeite = Math.round((kv.an + pv.an + rv.an + av.an) * 100) / 100
    expect(jeSeite).toBe(533.63)
    expect(Math.round(jeSeite * 2 * 100) / 100).toBe(1067.26)
    // Der Zusatzbeitrag liegt auf einem halben Cent (41,125 €) und wird FÜR SICH aufgerundet. Erst alles
    // zusammenzählen und dann runden ergäbe 1.067,25 € — einen Cent weniger als im Beispiel.
    expect(Math.round(2500 * (0.146 + 0.0329 + 0.036 + 0.186 + 0.026) * 100) / 100).toBe(1067.25)
  })

  it('der Zusatzbeitrag ist ein eigener Beitrag: 2.345,67 € ergeben 171,23 + 34,01 = 205,24 € — mit dem zusammengezählten Satz wären es 205,25 €', () => {
    const kv = krankenbeitrag(2345.67, 0.146, 0.029)
    expect(kv.allgemein).toBe(171.23)
    expect(kv.zusatz).toBe(34.01)
    expect(kv.an).toBe(205.24)
    expect(kv.ag).toBe(205.24)
    // GEGENPROBE: die alte Rechnung, ein Satz und eine Rundung
    expect(Math.round(2345.67 * 0.0875 * 100 + 1e-7) / 100).toBe(205.25)
  })

  it('der Zuschlag für Kinderlose wird gesondert gerechnet: 42,22 + 14,07 = 56,29 € — mit 2,4 % in einem Satz wären es 56,30 €', () => {
    const pv = pflegebeitrag(2345.67, { an: 0.018, ag: 0.018, zuschlag: 0.006, abschlag: 0 })
    expect(pv.ag).toBe(42.22)
    expect(pv.zuschlag).toBe(14.07)
    expect(pv.an).toBe(56.29)
    expect(Math.round(2345.67 * 0.024 * 100 + 1e-7) / 100).toBe(56.3)
  })

  it('Abschläge für Kinder kürzen den SATZ des Arbeitnehmers, nicht den des Arbeitgebers — drei Kinder unter 25: 1,3 % statt 1,8 %', () => {
    const pv = pflegebeitrag(3000, { an: 0.018, ag: 0.018, zuschlag: 0, abschlag: 0.005 })
    expect(pv.an).toBe(39)   // 3.000 × 1,3 %
    expect(pv.ag).toBe(54)   // 3.000 × 1,8 %
    expect(pv.zuschlag).toBe(0)
  })

  it('Sachsen: Der Arbeitnehmer trägt 2,3 %, der Arbeitgeber 1,3 % — zwei getrennte Anteile, jeder für sich gerundet', () => {
    const pv = pflegebeitrag(2345.67, { an: 0.023, ag: 0.013, zuschlag: 0.006, abschlag: 0 })
    expect(pv.ag).toBe(exakt(234567, 13000))
    expect(pv.an).toBe(Math.round((exakt(234567, 23000) + exakt(234567, 6000)) * 100) / 100)
  })

  it('der halbe Cent wird aufgerundet, wo die alte Zeile ihn abrundete: 2.755,00 € × 9,3 % = 256,215 € → 256,22 €', () => {
    expect(jeZurHaelfte(2755, 0.186)).toEqual({ an: 256.22, ag: 256.22 })
    expect(Math.round(2755 * (0.186 / 2) * 100) / 100).toBe(256.21)   // so stand es da
    expect(jeZurHaelfte(2115, 0.026).an).toBe(27.5)                    // 27,495 €
    expect(Math.round(2115 * (0.026 / 2) * 100) / 100).toBe(27.49)
  })

  it('jeder Zweig stimmt für JEDES Entgelt mit der Rechnung in ganzen Zahlen überein — 1.500,00 bis 5.500,00 €, jeder dritte Cent', () => {
    let geprueft = 0
    for (let cent = 150000; cent <= 550000; cent += 3) {
      const e = cent / 100
      const falsch: string[] = []
      if (jeZurHaelfte(e, 0.186).an !== exakt(cent, 93000)) falsch.push('RV')
      if (jeZurHaelfte(e, 0.026).an !== exakt(cent, 13000)) falsch.push('AV')
      const kv = krankenbeitrag(e, 0.146, 0.029)
      if (kv.allgemein !== exakt(cent, 73000) || kv.zusatz !== exakt(cent, 14500)) falsch.push('KV')
      if (anteil(e, 0.024) !== exakt(cent, 24000)) falsch.push('Anteil')
      if (falsch.length) throw new Error(`${e} €: ${falsch.join(', ')}`)
      geprueft++
    }
    expect(geprueft).toBe(133334)
  })

  it('der Beitrag eines je zur Hälfte getragenen Zweigs ist immer eine gerade Zahl Cent — und beide Seiten tragen dasselbe', () => {
    for (let cent = 100000; cent <= 400000; cent += 97) {
      const z = jeZurHaelfte(cent / 100, 0.186)
      expect(z.an).toBe(z.ag)
      expect(Math.round((z.an + z.ag) * 100) % 2).toBe(0)
    }
  })
})

describe('Übergangsbereich — §2 Abs. 2 BVV', () => {
  /*
   * GKV-Spitzenverband, Grundsätzliche Hinweise „Differenzierung der Beitragssätze in der Pflegeversicherung nach
   * Anzahl der Kinder" vom 28.03.2024, Abschnitt 3.3, „Beispiel (monatliche Werte)": Arbeitnehmer mit zwei
   * berücksichtigungsfähigen Kindern unter 25, Beschäftigungsort außerhalb Sachsens, Beitragssatz 3,4 %.
   */
  it('das amtliche Beispiel: 950,00 € Entgelt — Beitrag gesamt 28,44 €, Arbeitgeber 18,56 €, Abschlag 1,45 €, Arbeitnehmer 8,43 €', () => {
    const pv = uebergangPflegebeitrag(836.45, 581.08, { satz: 0.034, zuschlag: 0, abschlag: 0.0025 })
    expect(pv.ag).toBe(18.56)
    expect(pv.abschlag).toBe(1.45)
    expect(pv.an).toBe(8.43)
    expect(pv.gesamt).toBe(26.99)          // 28,44 € minus Abschlag: Der Abschlag fehlt der Kasse, nicht dem Arbeitgeber
    expect(pv.zuschlag).toBe(0)
  })

  it('GEGENPROBE: So rechnete das Programm bis §332 — der Arbeitgeber zahlte den Abschlag des Arbeitnehmers mit, 20,01 € statt 18,56 €', () => {
    const rund = (n: number) => Math.round(n * 100) / 100
    const gesamtAlt = rund(836.45 * 0.034)
    const anAlt = rund(581.08 * (0.017 - 0.0025))
    expect(anAlt).toBe(8.43)
    expect(rund(gesamtAlt - anAlt)).toBe(20.01)
  })

  /*
   * Haufe, Lexikon „Übergangsbereich", 5 und 5.2 (Werte 2026): 1.400 EUR Entgelt, beitragspflichtige Einnahme
   * 1.312,44 EUR, für den Arbeitnehmeranteil 1.141,02 EUR.
   */
  it('das Beispiel von Haufe für die Krankenversicherung: gesamt 191,62 €, Arbeitnehmer 83,29 €, Arbeitgeber 108,33 € — und der Zusatzbeitrag von 2,8 % für sich: 36,74 €', () => {
    const allgemein = uebergangJeZurHaelfte(1312.44, 1141.02, 0.146)
    expect(allgemein).toEqual({ gesamt: 191.62, an: 83.29, ag: 108.33 })
    const zusatz = uebergangJeZurHaelfte(1312.44, 1141.02, 0.028)
    expect(zusatz.gesamt).toBe(36.74)
    // GEGENPROBE: Den vollen Satz einmal runden — so stand es da — ergäbe 36,75 €.
    expect(Math.round(1312.44 * 0.028 * 100) / 100).toBe(36.75)
    const kv = uebergangKrankenbeitrag(1312.44, 1141.02, 0.146, 0.028)
    expect(kv.gesamt).toBe(228.36)
    expect(kv.an).toBe(99.26)              // 83,29 + 15,97 — mit EINEM Satz von 8,7 % wären es 99,27
    expect(Math.round((kv.an + kv.ag) * 100) / 100).toBe(kv.gesamt)
  })

  /* Haufe, „Midijob: Neue Formeln ab 1. Januar 2027" (04.11.2026): 800 Euro, Rentenversicherung. */
  it('das Beispiel von Haufe für die Rente: 671,25 € und 244,33 € ergeben gesamt 124,86 €, Arbeitnehmer 22,72 €, Arbeitgeber 102,14 €', () => {
    expect(uebergangJeZurHaelfte(671.25, 244.33, 0.186)).toEqual({ gesamt: 124.86, an: 22.72, ag: 102.14 })
    // GEGENPROBE: ungerundet verdoppelt wären es 124,85 € (62,42625 × 2).
    expect(Math.round(671.25 * 0.186 * 100) / 100).toBe(124.85)
  })

  /*
   * Haufe, „Minijob und Midijob im Vergleich" (2026): Ein kinderloser Midijobber mit 604 Euro trägt 2,70 Euro.
   * Die Einnahmen dazu (400,27 € und 1,43 €) folgen aus den Formeln für 2026; die Anteile des Arbeitnehmers
   * ohne Zuschlag sind zusammen 0,30 €, der Zuschlag von 0,6 % auf die GRÖSSERE Einnahme 2,40 €.
   */
  it('der Zuschlag für Kinderlose rechnet sich von der GRÖSSEREN Einnahme: Bei 604 € trägt der Arbeitnehmer 2,70 € — auf seine eigene Einnahme gerechnet wären es 0,30 €', () => {
    const [be, beAN] = [400.27, 1.43]
    const rv = uebergangJeZurHaelfte(be, beAN, 0.186)
    const av = uebergangJeZurHaelfte(be, beAN, 0.026)
    const kv = uebergangKrankenbeitrag(be, beAN, 0.146, 0.029)
    const pv = uebergangPflegebeitrag(be, beAN, { satz: 0.036, zuschlag: 0.006, abschlag: 0 })
    expect(pv.zuschlag).toBe(2.4)
    expect(Math.round((rv.an + av.an + kv.an + pv.an) * 100) / 100).toBe(2.7)
    // GEGENPROBE: der Zuschlag auf die Einnahme des Arbeitnehmers, wie das Programm bis §332 rechnete
    expect(Math.round((rv.an + av.an + kv.an + anteil(beAN, 0.018 + 0.006)) * 100) / 100).toBe(0.3)
    // Der Zuschlag kommt zum Gesamtbeitrag HINZU; der Arbeitgeber trägt davon nichts.
    expect(pv.gesamt).toBe(Math.round((2 * anteil(be, 0.018) + 2.4) * 100) / 100)
    expect(pv.ag).toBe(Math.round((2 * anteil(be, 0.018) - anteil(beAN, 0.018)) * 100) / 100)
  })

  it('ein Abschlag kann nicht größer werden als der Anteil, den er kürzt', () => {
    const pv = uebergangPflegebeitrag(400.27, 1.43, { satz: 0.036, zuschlag: 0, abschlag: 0.01 })
    expect(pv.an).toBeGreaterThanOrEqual(0)
    expect(pv.abschlag).toBeLessThanOrEqual(0.03)
  })

  it('an der Obergrenze sind beide Einnahmen gleich dem Entgelt — und es kommt heraus, was der Regelfall ergibt', () => {
    const u = uebergangJeZurHaelfte(2000, 2000, 0.186)
    expect(u.an).toBe(jeZurHaelfte(2000, 0.186).an)
    expect(u.ag).toBe(jeZurHaelfte(2000, 0.186).ag)
  })
})
