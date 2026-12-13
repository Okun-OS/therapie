import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { calculatePayroll, type PayrollInput } from '../payroll-engine'
import { beitraegeNachArt, uebergangsbereichBemessung, uebergangsbereichBemessungAN } from '../beschaeftigungsart'
import { einmalbezugBeitraege } from '../einmalbezug'
import { lohnjahr } from '../lohnjahre'
import { runde as rundeUmlagen, berechne as umlagenBerechnen } from '../umlagen'
import { anteiligesEntgelt, anteiligeBbg } from '../teilmonat'

/**
 * §332 Die Abrechnung geht auf — und rechnet, wie die Beitragsverfahrensverordnung es vorschreibt.
 *
 * Die Bausteine (`beitragsrechnung.ts`) sind an den veröffentlichten Beispielen geprüft. Hier geht es um die
 * ganze Rechenmaschine: Ergeben die Zeilen einer Abrechnung ihre Summe? Ist das Netto das Brutto minus dem, was
 * dasteht? Kommen die Beispiele auch dann heraus, wenn man nicht die Bausteine fragt, sondern die Abrechnung?
 */

const J = lohnjahr(2026)!
const basis: PayrollInput = {
  regularHours: 160, overtimeHours: 0, nightHours: 0, sundayHours: 0, holidayHours: 0, saturdayHours: 0,
  vacationDays: 0, sickDays: 0, jahr: 2026, monat: 6, taxClass: 1, childCount: 0, insuranceType: 'GKV',
  churchTax: false, bundesland: 'BE', hasChildren: true, childrenUnder25: 1, zusatzbeitragPercent: 2.9,
}
const cent = (n: number) => Math.round(n * 100)
/** Der kaufmännisch gerundete Betrag in ganzen Zahlen — die zweite, unabhängige Rechnung. */
const exakt = (c: number, millionstel: number) =>
  Number((BigInt(c) * BigInt(millionstel) * BigInt(2) + BigInt(1000000)) / BigInt(2000000)) / 100

describe('Die Zeilen ergeben die Summe', () => {
  it('für JEDES Brutto zwischen 1.500 und 5.500 € (jeder siebte Cent): vier Beitragszeilen = Summe der Abzüge, und Netto = Brutto minus dem, was dasteht', () => {
    let geprueft = 0
    for (const merkmale of [
      { hasChildren: true, childrenUnder25: 1, zusatzbeitragPercent: 2.9 },
      { hasChildren: false, childrenUnder25: 0, zusatzbeitragPercent: 2.5 },
      { hasChildren: true, childrenUnder25: 3, zusatzbeitragPercent: 3.29, churchTax: true },
    ]) {
      for (let c = 150000; c <= 550000; c += 7) {
        const r = calculatePayroll({ ...basis, ...merkmale, monthlyWage: c / 100 })
        const zeilen = cent(r.rvAN) + cent(r.kvAN) + cent(r.pvAN) + cent(r.avAN)
        const abzuege = zeilen + cent(r.lohnsteuerMonthly) + cent(r.soliMonthly) + cent(r.kirchensteuerMonthly)
        if (zeilen !== cent(r.svTotal) || abzuege !== cent(r.totalDeductions) || cent(r.brutto) - abzuege !== cent(r.netto)) {
          throw new Error(`${c / 100} €: Zeilen ${zeilen / 100}, Summe ${r.svTotal}, Abzüge ${r.totalDeductions}, Netto ${r.netto}`)
        }
        geprueft++
      }
    }
    expect(geprueft).toBe(3 * 57143)
  }, 180000)

  it('GEGENPROBE: Die alte Rechnung — die Summe aus den ungerundeten Zweigen — ging bei 2.000,15 € nicht auf: 423,03 € über Zeilen von 423,02 €', () => {
    const b = 2000.15
    const alt = [b * 0.093, b * 0.0875, b * 0.018, b * 0.013]
    const rund = (n: number) => Math.round(n * 100) / 100
    expect(alt.map(rund)).toEqual([186.01, 175.01, 36, 26])
    expect(rund(alt.map(rund).reduce((s, x) => s + x, 0))).toBe(423.02)
    expect(rund(alt.reduce((s, x) => s + x, 0))).toBe(423.03)
    // … und so steht es jetzt da:
    const r = calculatePayroll({ ...basis, monthlyWage: b })
    expect([r.rvAN, r.kvAN, r.pvAN, r.avAN, r.svTotal]).toEqual([186.01, 175.01, 36, 26, 423.02])
    expect(r.netto).toBe(1486.05)   // 2.000,15 − 423,02 − 91,08 Lohnsteuer
    expect(r.lohnsteuerMonthly).toBe(91.08)
  })

  it('auch die Seite des Arbeitgebers: Brutto + seine vier Zeilen + Umlagen = seine Kosten', () => {
    for (let c = 180000; c <= 480000; c += 1009) {
      const r = calculatePayroll({ ...basis, monthlyWage: c / 100 })
      const kosten = cent(r.brutto) + cent(r.rvAG) + cent(r.kvAG) + cent(r.pvAG) + cent(r.avAG)
        + cent(r.umlageU1) + cent(r.umlageU2) + cent(r.insolvenzgeldUmlage) + cent(r.pauschsteuerAG) + cent(r.kugSvAG)
      expect(kosten).toBe(cent(r.totalAgCost))
    }
  })

  it('ein Stundenlohn: Das Brutto ist ein Betrag in Cent, BEVOR darauf gerechnet wird — 13,90 € mal 151,67 Stunden sind 2.108,21 €', () => {
    const r = calculatePayroll({ ...basis, hourlyWage: 13.9, regularHours: 151.67 })
    expect(13.9 * 151.67).not.toBe(2108.21)   // 2.108,213 — so stand es als „regulärer Lohn" im Ergebnis
    expect(r.regularPay).toBe(2108.21)
    expect(r.brutto).toBe(2108.21)
    expect(r.svBrutto).toBe(2108.21)
    // Die Beiträge rechnen mit 2.108,21 € — nicht mit 2.108,213 €.
    expect(r.rvAN).toBe(exakt(210821, 93000))
    expect(r.kvAN).toBe(Math.round((exakt(210821, 73000) + exakt(210821, 14500)) * 100) / 100)
    expect(cent(r.rvAN) + cent(r.kvAN) + cent(r.pvAN) + cent(r.avAN)).toBe(cent(r.svTotal))
  })
})

describe('Die veröffentlichten Beispiele — durch die ganze Abrechnung', () => {
  /* Barmer, Sozialversicherungslexikon „Beitragsberechnung" (16.06.2026): 2.500 Euro, Zusatzbeitragssatz 3,29 %. */
  it('Barmer: 2.500 € ergeben für den Arbeitnehmer 232,50 Rente, 223,63 Kranken (182,50 + 41,13), 45,00 Pflege, 32,50 Arbeitslosen — zusammen 533,63 €, und der Arbeitgeber trägt dasselbe', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 2500, zusatzbeitragPercent: 3.29 })
    expect([r.rvAN, r.kvAN, r.pvAN, r.avAN]).toEqual([232.5, 223.63, 45, 32.5])
    expect(r.svTotal).toBe(533.63)
    expect([r.rvAG, r.kvAG, r.pvAG, r.avAG]).toEqual([232.5, 223.63, 45, 32.5])
  })

  it('der Zusatzbeitrag für sich gerundet: 2.345,67 € ergeben 205,24 € Krankenbeitrag — nicht 205,25 €', () => {
    expect(calculatePayroll({ ...basis, monthlyWage: 2345.67 }).kvAN).toBe(205.24)
  })

  it('der Zuschlag für Kinderlose gesondert: 2.345,67 € ergeben 56,29 € Pflege für den Arbeitnehmer und 42,22 € für den Arbeitgeber — nicht 56,30 €', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 2345.67, hasChildren: false, childrenUnder25: 0 })
    expect(r.pvAN).toBe(56.29)
    expect(r.pvAG).toBe(42.22)
  })

  it('der halbe Cent: 2.755,00 € ergeben 256,22 € Rentenbeitrag (256,215), 2.106,00 € ergeben 184,28 € Krankenbeitrag, 2.115,00 € ergeben 27,50 € zur Arbeitslosenversicherung', () => {
    expect(calculatePayroll({ ...basis, monthlyWage: 2755 }).rvAN).toBe(256.22)
    expect(calculatePayroll({ ...basis, monthlyWage: 2106 }).kvAN).toBe(184.28)   // 153,74 + 30,54
    expect(calculatePayroll({ ...basis, monthlyWage: 2115 }).avAN).toBe(27.5)
  })

  /* Haufe, Lexikon „Übergangsbereich" 5 und 5.2 (2026): 1.400 EUR, Einnahmen 1.312,44 und 1.141,02 EUR. */
  it('Haufe, Übergangsbereich: 1.400 € führen auf die Einnahmen 1.312,44 € und 1.141,02 € — Krankenbeitrag 83,29 € für den Arbeitnehmer, 108,33 € für den Arbeitgeber, der Zusatzbeitrag von 2,8 % für sich', () => {
    expect(uebergangsbereichBemessung(1400, J)).toBe(1312.44)
    expect(uebergangsbereichBemessungAN(1400, J)).toBe(1141.02)
    const ohneZusatz = beitraegeNachArt({ jahr: 2026, entgelt: 1400, art: 'uebergangsbereich', versicherung: 'GKV', zusatzbeitragProzent: 0, hatKinder: true, kinderUnter25: 1 })!
    expect([ohneZusatz.kvAN, ohneZusatz.kvAG]).toEqual([83.29, 108.33])
    const r = calculatePayroll({ ...basis, monthlyWage: 1400, zusatzbeitragPercent: 2.8 })
    expect(r.beschaeftigungsart).toBe('uebergangsbereich')
    expect(r.kvAN).toBe(99.26)             // 83,29 + 15,97
    expect(r.kvAG).toBe(129.1)             // 108,33 + (36,74 − 15,97)
    expect(Math.round((r.kvAN + r.kvAG) * 100) / 100).toBe(228.36)   // 191,62 + 36,74
  })

  /*
   * Derselbe Fall, ALLE Zweige und BEIDE Seiten — von Hand gerechnet aus den Einnahmen 1.312,44 € und 1.141,02 €:
   *   Rente          gesamt 2 × (1.312,44 × 9,3 % = 122,05692 → 122,06) = 244,12 · Arbeitnehmer 1.141,02 × 9,3 % =
   *                  106,11486 → 106,11 · Arbeitgeber 138,01
   *   Arbeitslosen   gesamt 2 × (17,06172 → 17,06) = 34,12 · Arbeitnehmer 14,83326 → 14,83 · Arbeitgeber 19,29
   *   Pflege         gesamt 2 × (23,62392 → 23,62) = 47,24 · Arbeitnehmer 20,53836 → 20,54 · Arbeitgeber 26,70
   * Eine Gegenprobe (die Rente für beide Seiten aus der KLEINEN Einnahme gerechnet) blieb in der ersten Runde
   * unentdeckt: Den Anteil des Arbeitgebers an der Rente hielt kein Test fest. Jetzt steht jede Zahl da.
   */
  it('Übergangsbereich, 1.400 €: alle vier Zweige für beide Seiten — Arbeitnehmer 106,11 · 99,26 · 20,54 · 14,83 €, Arbeitgeber 138,01 · 129,10 · 26,70 · 19,29 €', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 1400, zusatzbeitragPercent: 2.8 })
    expect([r.rvAN, r.kvAN, r.pvAN, r.avAN]).toEqual([106.11, 99.26, 20.54, 14.83])
    expect([r.rvAG, r.kvAG, r.pvAG, r.avAG]).toEqual([138.01, 129.1, 26.7, 19.29])
    expect(cent(r.rvAN) + cent(r.rvAG)).toBe(24412)
    expect(cent(r.avAN) + cent(r.avAG)).toBe(3412)
    expect(cent(r.pvAN) + cent(r.pvAG)).toBe(4724)
  })

  /* Haufe, „Minijob und Midijob im Vergleich" (2026): Ein kinderloser Midijobber mit 604 Euro trägt 2,70 Euro. */
  it('Haufe, Übergangsbereich: Ein Kinderloser mit 604 € trägt 2,70 € — davon 2,40 € Zuschlag auf die GRÖSSERE Einnahme von 400,27 €', () => {
    expect(uebergangsbereichBemessung(604, J)).toBe(400.27)
    expect(uebergangsbereichBemessungAN(604, J)).toBe(1.43)
    const r = calculatePayroll({ ...basis, monthlyWage: 604, hasChildren: false, childrenUnder25: 0 })
    expect(r.beschaeftigungsart).toBe('uebergangsbereich')
    expect([r.rvAN, r.kvAN, r.pvAN, r.avAN]).toEqual([0.13, 0.12, 2.43, 0.02])
    expect(r.svTotal).toBe(2.7)
    // Der Arbeitgeber, von Hand aus 400,27 € und 1,43 €: Rente 2 × 37,23 − 0,13 = 74,33 · Kranken (2 × 29,22 − 0,10)
    // + (2 × 5,80 − 0,02) = 69,92 · Pflege 2 × 7,20 − 0,03 = 14,37 · Arbeitslosen 2 × 5,20 − 0,02 = 10,38
    expect([r.rvAG, r.kvAG, r.pvAG, r.avAG]).toEqual([74.33, 69.92, 14.37, 10.38])
    // Der Arbeitgeber trägt vom Zuschlag nichts: sein Pflegebeitrag ist „gesamt minus rechnerischer Anteil".
    expect(r.pvAG).toBe(Math.round((2 * exakt(40027, 18000) - exakt(143, 18000)) * 100) / 100)
  })

  /*
   * GKV-Spitzenverband, Grundsätzliche Hinweise vom 28.03.2024, 3.3: 950,00 € Entgelt, zwei Kinder unter 25. Das
   * Beispiel rechnet mit den Größen von 2023; an die Formel für die Einnahmen kommt man mit dem Lohnjahr 2026
   * nicht. Was es über die VERTEILUNG sagt, gilt aber für jedes Jahr — und das wird hier an 2026 geprüft:
   * Der Abschlag kürzt nur, was der Arbeitnehmer zahlt.
   */
  it('der Abschlag für Kinder kürzt den Anteil des ARBEITNEHMERS — der Arbeitgeber zahlt dasselbe wie bei einem Kind', () => {
    const mit = (kinder: number) => beitraegeNachArt({ jahr: 2026, entgelt: 950, art: 'uebergangsbereich', versicherung: 'GKV', hatKinder: true, kinderUnter25: kinder })!
    const eins = mit(1), drei = mit(3)
    expect(drei.pvAG).toBe(eins.pvAG)
    const beAN = uebergangsbereichBemessungAN(950, J)
    const abschlag = exakt(cent(beAN), 5000)                   // zwei Abschläge zu 0,25 %
    expect(cent(eins.pvAN) - cent(drei.pvAN)).toBe(cent(abschlag))
    expect(abschlag).toBeGreaterThan(1)
  })

  it('GEGENPROBE: Bis §332 zahlte der Arbeitgeber den Abschlag — „gesamt minus schon gekürzter Anteil"', () => {
    const be = uebergangsbereichBemessung(950, J), beAN = uebergangsbereichBemessungAN(950, J)
    const rund = (n: number) => Math.round(n * 100) / 100
    const agAlt = rund(rund(be * 0.036) - rund(beAN * (0.018 - 0.005)))
    const agNeu = beitraegeNachArt({ jahr: 2026, entgelt: 950, art: 'uebergangsbereich', versicherung: 'GKV', hatKinder: true, kinderUnter25: 3 })!.pvAG
    expect(cent(agAlt) - cent(agNeu)).toBeGreaterThan(100)     // mehr als ein Euro im Monat
  })

  it('im Übergangsbereich ist der Gesamtbeitrag jedes je zur Hälfte getragenen Zweigs eine gerade Zahl Cent', () => {
    for (let entgelt = 610; entgelt < 2000; entgelt += 13.37) {
      const b = beitraegeNachArt({ jahr: 2026, entgelt: Math.round(entgelt * 100) / 100, art: 'uebergangsbereich', versicherung: 'GKV', zusatzbeitragProzent: 0, hatKinder: true, kinderUnter25: 1 })!
      for (const [an, ag] of [[b.rvAN, b.rvAG], [b.avAN, b.avAG], [b.kvAN, b.kvAG], [b.pvAN, b.pvAG]]) {
        expect((cent(an) + cent(ag)) % 2).toBe(0)
      }
    }
  })
})

describe('Sachsen und der Minijob — auf den Cent', () => {
  it('Sachsen: Der Arbeitnehmer trägt 2,3 % Pflege, der Arbeitgeber 1,3 % — bei 2.345,67 € sind das 53,95 € und 30,49 €; kinderlos kommt der Zuschlag gesondert dazu', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 2345.67, bundesland: 'SN' })
    expect(J.pvSachsenAn).toBe(0.023)
    expect(J.pvSachsenAg).toBe(0.013)
    expect(r.pvAN).toBe(exakt(234567, 23000))
    expect(r.pvAN).toBe(53.95)
    expect(r.pvAG).toBe(30.49)
    const kinderlos = calculatePayroll({ ...basis, monthlyWage: 2345.67, bundesland: 'SN', hasChildren: false, childrenUnder25: 0 })
    expect(kinderlos.pvAN).toBe(Math.round((53.95 + 14.07) * 100) / 100)
    expect(kinderlos.pvAG).toBe(30.49)
    // Außerhalb Sachsens tragen beide 1,8 %.
    expect(calculatePayroll({ ...basis, monthlyWage: 2345.67 }).pvAG).toBe(42.22)
  })

  it('Minijob mit 537,77 €: Rente Arbeitgeber 15 % = 80,67 €, Kranken 13 % = 69,91 €, der Arbeitnehmer 3,6 % = 19,36 €, Pauschsteuer 2 % = 10,76 € — jede Zeile für sich gerundet', () => {
    const m = beitraegeNachArt({ jahr: 2026, entgelt: 537.77, art: 'minijob', versicherung: 'GKV', pauschalsteuer: true })!
    expect([m.rvAG, m.kvAG, m.rvAN, m.pauschsteuerAG]).toEqual([80.67, 69.91, 19.36, 10.76])
    expect(m.svAG).toBe(150.58)
    expect(m.svAN).toBe(19.36)
    // 537,77 × 15 % = 80,6655 · × 13 % = 69,9101 · × 3,6 % = 19,35972 · × 2 % = 10,7554
    expect([exakt(53777, 150000), exakt(53777, 130000), exakt(53777, 36000), exakt(53777, 20000)]).toEqual([80.67, 69.91, 19.36, 10.76])
  })
})

describe('Die Einmalzahlung — EINE Rechnung je Zweig', () => {
  it('laufend 3.000,11 € und einmalig 1.000,16 €: Der Rentenbeitrag ist 9,3 % von 4.000,27 € = 372,03 € — getrennt gerundet waren es 372,02 €', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 3000.11, sonstigeBezuege: 1000.16, bisherBeitragspflichtig: 0 })
    expect(r.rvAN).toBe(exakt(400027, 93000))
    expect(r.rvAN).toBe(372.03)
    // GEGENPROBE: so stand es da — der laufende Lohn ungerundet, die Einmalzahlung für sich gerundet
    const alt = Math.round((3000.11 * 0.093 + Math.round(1000.16 * 0.093 * 100) / 100) * 100) / 100
    expect(alt).toBe(372.02)
    expect(cent(r.rvAN) + cent(r.kvAN) + cent(r.pvAN) + cent(r.avAN)).toBe(cent(r.svTotal))
  })

  it('„laufend" und „auf die Einmalzahlung" ergeben zusammen genau die Zeile, die dasteht', () => {
    for (const [l, b] of [[3000.11, 1000.16], [2444.44, 777.77], [1999.99, 5000.01], [4100, 3333.33]]) {
      const mit = calculatePayroll({ ...basis, monthlyWage: l, sonstigeBezuege: b, bisherBeitragspflichtig: 0 })
      const ohne = calculatePayroll({ ...basis, monthlyWage: l })
      expect(cent(ohne.svTotal) + cent(mit.svANSonstige)).toBe(cent(mit.svTotal))
      const ag = (r: typeof mit) => cent(r.rvAG) + cent(r.kvAG) + cent(r.pvAG) + cent(r.avAG)
      expect(ag(ohne) + cent(mit.svAGSonstige)).toBe(ag(mit))
    }
  })

  it('wer nur über seine Kinderfreibeträge als Elternteil erkennbar ist, zahlt auch auf die Einmalzahlung keinen Zuschlag für Kinderlose', () => {
    // Vorher: laufend ohne Zuschlag (die Freibeträge zählten), auf das Weihnachtsgeld MIT (dort zählten sie nicht).
    const r = calculatePayroll({ ...basis, hasChildren: undefined, childrenUnder25: undefined, childCount: 1, monthlyWage: 3000, sonstigeBezuege: 1000, bisherBeitragspflichtig: 0 })
    expect(r.pvAN).toBe(72)                 // 4.000 × 1,8 % — ohne die 0,6 % auf die 1.000 €
    const allein = einmalbezugBeitraege({ jahr: 2026, monat: 6, betrag: 1000, bisherBeitragspflichtig: 0, laufendesEntgelt: 3000, versicherung: 'GKV', kinderfreibetraege: 1 })
    expect(allein.pvAN).toBe(18)
    expect(allein.pflichtigRv).toBe(1000)
    expect(allein.pflichtigKv).toBe(1000)
  })

  it('über der Beitragsbemessungsgrenze der Krankenversicherung ist nur der Teil darunter beitragspflichtig — und nur der geht in die eine Rechnung', () => {
    // Juni, seit Januar dabei: Jahresgrenze bis Juni 6 × 5.812,50 = 34.875 €. Schon verbeitragt: 5 × 5.500 + 5.500.
    const r = calculatePayroll({ ...basis, monthlyWage: 5500, sonstigeBezuege: 3000, bisherBeitragspflichtig: 27500 })
    const raumKv = 6 * J.bbgKvPvMonat - 33000        // 1.875 €
    expect(raumKv).toBe(1875)
    expect(r.kvAN).toBe(Math.round((exakt(cent(5500 + raumKv), 73000) + exakt(cent(5500 + raumKv), 14500)) * 100) / 100)
    expect(r.rvAN).toBe(exakt(cent(8500), 93000))    // unter der Rentengrenze zählt alles
  })
})

describe('Die Kirchenlohnsteuer wird abgeschnitten, nicht gerundet', () => {
  it('für jedes Brutto: 9 % der Bemessung, Bruchteile eines Cents bleiben weg — und in rund der Hälfte der Fälle hätte Runden einen Cent mehr ergeben', () => {
    let n = 0, verschieden = 0
    for (let c = 250000; c <= 450000; c += 137) {
      const r = calculatePayroll({ ...basis, monthlyWage: c / 100, churchTax: true })
      // Ohne Kinderfreibetrag ist die Bemessung die Lohnsteuer selbst.
      const produkt = cent(r.lohnsteuerMonthly) * 9
      expect(cent(r.kirchensteuerMonthly)).toBe(Math.floor(produkt / 100))
      if (produkt % 100 >= 50) verschieden++
      n++
    }
    expect(n).toBe(1460)
    expect(verschieden).toBeGreaterThan(600)   // nichts Gedeckeltes: Der Fall, um den es geht, kommt wirklich vor
  })

  it('191,75 € Lohnsteuer zu 9 % sind 17,2575 € — einbehalten werden 17,25 €, nicht 17,26 €', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 2502.74, churchTax: true })
    expect(r.lohnsteuerMonthly).toBe(191.75)
    expect(r.kirchensteuerMonthly).toBe(17.25)
  })

  it('in Bayern und Baden-Württemberg 8 %, ebenfalls abgeschnitten', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 2502.74, churchTax: true, bundesland: 'BY' })
    expect(cent(r.kirchensteuerMonthly)).toBe(Math.floor(cent(r.lohnsteuerMonthly) * 8 / 100))
  })

  it('ohne Kirchensteuermerkmal: nichts', () => {
    expect(calculatePayroll({ ...basis, monthlyWage: 2502.74 }).kirchensteuerMonthly).toBe(0)
  })
})

describe('Die übrigen Lohn-Module runden mit derselben Funktion', () => {
  /*
   * Die Beispiele hier hat der Rechner gesucht, nicht ich: Meine ersten (8,475 € und 1.666,665 €) rundet auch die
   * alte Zeile richtig — der Rechner legt gerade diese Zahlen günstig ab. Dasselbe war mir in §329 mit 2,675 €
   * passiert. Welcher halbe Cent kippt, sieht man der Zahl nicht an.
   */
  it('der Zusatz `+ Number.EPSILON` rettete den halben Cent nur bei kleinen Beträgen: 1,005 € ja, 256,215 € und 4,515 € nicht', () => {
    const alt = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
    expect(alt(1.005)).toBe(1.01)
    expect(alt(256.215)).toBe(256.21)
    expect(alt(3010 * 0.0015)).toBe(4.51)
    expect(rundeUmlagen(1.005)).toBe(1.01)
    expect(rundeUmlagen(256.215)).toBe(256.22)
    expect(rundeUmlagen(3010 * 0.0015)).toBe(4.52)
  })

  it('Umlagen an der Abrechnung: die Insolvenzgeldumlage auf 3.010,00 € zu 0,15 % ist 4,515 € → 4,52 € (vorher 4,51 €)', () => {
    expect(J.insolvenzgeldUmlage).toBe(0.0015)
    expect(umlagenBerechnen(3010, { u1: null, u2: null }, J, true, true, 'regulaer').insolvenzgeld).toBe(4.52)
    expect(calculatePayroll({ ...basis, monthlyWage: 3010 }).insolvenzgeldUmlage).toBe(4.52)
  })

  it('die Summe der Umlagen ist die Summe ihrer Zeilen', () => {
    const u = umlagenBerechnen(2300, { u1: 0.011, u2: 0.0022 }, J, true, true, 'regulaer')
    expect(cent(u.u1) + cent(u.u2) + cent(u.insolvenzgeld)).toBe(cent(u.gesamt))
  })

  it('Teilmonat: 2.000,85 € für 11 von 30 Tagen sind 733,645 € → 733,65 € (vorher 733,64 €); die anteilige Grenze ebenso kaufmännisch', () => {
    const teil = { svTage: 11, anteil: 11 / 30, vollerMonat: false, beschaeftigt: true }
    expect(anteiligesEntgelt(2000.85, teil)).toBe(733.65)
    expect(Math.round(2000.85 * (11 / 30) * 100) / 100).toBe(733.64)   // so stand es da
    expect(anteiligeBbg(5812.5, { ...teil, svTage: 7, anteil: 7 / 30 })).toBe(1356.25)
    // … und durch die Abrechnung: Das Brutto des Teilmonats ist der aufgerundete Betrag.
    expect(calculatePayroll({ ...basis, monthlyWage: 2000.85, svTage: 11 }).brutto).toBe(733.65)
  })

  /*
   * Der Wächter: Im Lohn steht keine zweite Geldrundung mehr. Erlaubt bleibt `Math.round(x * 100) / 100` dort,
   * wo STUNDEN gerundet werden — eine Summe ganzer Minuten, durch sechzig geteilt, kann keinen halben Hundertstel
   * treffen (M/60 × 1000 endet nie auf 5) —, und in dieser Liste steht jede solche Stelle mit ihrem Grund.
   */
  it('WÄCHTER: Unter `src/lib` und `src/app/api/payroll` rundet nur noch `runden.ts` Geld — jede andere Stelle mit der alten Zeile steht hier mit ihrem Grund', () => {
    const ERLAUBT: Record<string, string> = {
      'src/lib/payroll-monat.ts': 'Stunden (ausfallHours, regularHours, overtimeHours)',
      'src/lib/ausfallstunden.ts': 'Stunden',
      'src/lib/tagesmuster.ts': 'Stunden, für die Anzeige',
      'src/lib/kita/bedarf.ts': 'Kinder je Fachkraft — ein Schlüssel, kein Geld',
      'src/app/api/payroll/bescheinigung/route.ts': 'Stunden',
    }
    const dateien: string[] = []
    const sammle = (ordner: string) => {
      for (const name of readdirSync(ordner)) {
        const pfad = join(ordner, name)
        if (statSync(pfad).isDirectory()) { if (name !== '__tests__') sammle(pfad) } else if (/\.tsx?$/.test(name)) dateien.push(pfad)
      }
    }
    sammle(join(process.cwd(), 'src/lib'))
    sammle(join(process.cwd(), 'src/app/api/payroll'))
    // Nur der Code zählt: In den Kommentaren steht die alte Zeile mit Absicht — als das, was vorher da war.
    const ohneKommentare = (quelle: string) => quelle.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '')
    const ALTE_ZEILE = /Math\.round\([^;\n]*\*\s*100\s*\)\s*\/\s*100/
    const treffer = dateien
      .filter(d => ALTE_ZEILE.test(ohneKommentare(readFileSync(d, 'utf8'))))
      .map(d => d.slice(process.cwd().length + 1))
    expect(treffer.filter(d => !(d in ERLAUBT))).toEqual([])
    // … und die Liste ist nicht länger als nötig: Wer dort steht, enthält die Zeile auch.
    expect(Object.keys(ERLAUBT).filter(d => !treffer.includes(d))).toEqual([])
    // GEGENPROBE: Der Wächter erkennt die alte Zeile, wenn sie im Code steht — in beiden Schreibweisen.
    expect(ALTE_ZEILE.test(ohneKommentare('const r = Math.round(n * 100) / 100'))).toBe(true)
    expect(ALTE_ZEILE.test(ohneKommentare('  return Math.round((betrag + Number.EPSILON) * 100) / 100'))).toBe(true)
    expect(ALTE_ZEILE.test(ohneKommentare('// Hier stand `Math.round(n * 100) / 100`\nconst r = kaufmaennisch(n)'))).toBe(false)
  })

  it('WÄCHTER: In `payroll-monat.ts` runden nur die drei Stundenzeilen mit der alten Zeile — keine Summe von Beträgen', () => {
    const quelle = readFileSync(join(process.cwd(), 'src/lib/payroll-monat.ts'), 'utf8')
    const zeilen = quelle.split('\n').filter(z => /Math\.round\(/.test(z) && !z.trim().startsWith('*'))
    expect(zeilen.map(z => z.trim().split(' = ')[0])).toEqual([
      'g.ausfallHours', 'g.regularHours', 'g.overtimeHours', 'vacationDays: Math.round(g.vacationDays),', 'sickDays: Math.round(g.sickDays),',
    ])
  })
})
