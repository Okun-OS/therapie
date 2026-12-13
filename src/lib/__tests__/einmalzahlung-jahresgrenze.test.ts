import { describe, it, expect } from 'vitest'
import {
  einmalbezugBeitraege, bisherJeGrenze, jahresgrenzeNachTagen, anteiligeJahresgrenze,
  zaehltZurKrankenversicherung, type Vormonat,
} from '../einmalbezug'
import { calculatePayroll, type PayrollInput, type PayrollResult } from '../payroll-engine'
import { lohnjahr } from '../lohnjahre'

/**
 * §334 Die anteilige Jahresgrenze einer Einmalzahlung.
 *
 * §23a Abs. 3 SGB IV: Eine Einmalzahlung ist beitragspflichtig, „soweit das bisher gezahlte beitragspflichtige
 * Arbeitsentgelt die anteilige Beitragsbemessungsgrenze nicht erreicht". Drei Dinge stecken in dem Satz, und in
 * jedem lag das Programm daneben:
 *
 *   BISHER BEITRAGSPFLICHTIG — je Grenze das, worauf wirklich Beiträge erhoben wurden: ein Monat höchstens bis
 *   zu seiner Grenze, eine frühere Einmalzahlung nur mit ihrem beitragspflichtigen Teil. Das Programm zählte das
 *   ganze Entgelt, eine Zahl für beide Grenzen.
 *
 *   DIE ANTEILIGE GRENZE — aus den SV-Tagen, an denen eine versicherungspflichtige Beschäftigung bestand. Das
 *   Programm zählte volle Monate ab dem Eintrittsmonat.
 *
 *   JE ZWEIG — wer in einem Zweig nur einen Teil des Jahres versicherungspflichtig war, hat für diesen Zweig nur
 *   die Grenze dieses Teils. Das Programm kannte eine Zeit für alle.
 *
 * Die Beispiele stammen aus veröffentlichten Quellen und stehen mit ihrer Quelle da. Wo eine Zahl MEINE Rechnung
 * nach dem Wortlaut ist (die Lösung steht hinter einer Bezahlschranke, oder die Quelle rechnet den Fall nicht
 * vor), steht das dabei.
 */

const J = lohnjahr(2026)!
const KV = J.bbgKvPvMonat   // 5.812,50 €
const RV = J.bbgRvAvMonat   // 8.450,00 €
const grenzen = { rvMonat: RV, kvMonat: KV }
const person = { jahr: 2026, versicherung: 'GKV' as const, hatKinder: true, kinderUnter25: 1, zusatzbeitragProzent: 2.9 }
const basis: PayrollInput = {
  regularHours: 160, overtimeHours: 0, nightHours: 0, sundayHours: 0, holidayHours: 0, saturdayHours: 0,
  vacationDays: 0, sickDays: 0, jahr: 2026, monat: 12, taxClass: 1, childCount: 0, insuranceType: 'GKV',
  churchTax: false, bundesland: 'BE', hasChildren: true, childrenUnder25: 1, zusatzbeitragPercent: 2.9,
}
const cent = (n: number) => Math.round(n * 100)
/** Der Krankenbeitrag je Seite: 7,3 % und der halbe Zusatzbeitrag (1,45 %), jeder für sich gerundet. */
const kvJeSeite = (bemessung: number) =>
  (Math.round(bemessung * 0.073 * 100 + 1e-7) + Math.round(bemessung * 0.0145 * 100 + 1e-7)) / 100

/**
 * Ein Jahr durch den Rechenkern, Monat für Monat — so, wie die Vorbereitung eines Monats es tut: Was die früheren
 * Monate als beitragspflichtig und an SV-Tagen melden, wird zusammengezählt (`bisherJeGrenze`) und dem nächsten
 * Monat mitgegeben. (Die wirkliche Kette, mit der Datenbank dazwischen, prüft `pruefungen/d26`.)
 */
function jahrRechnen(von: number, bis: number, je: (m: number) => Partial<PayrollInput>, vorher: Vormonat[] = []) {
  const vormonate = [...vorher]
  const monate = new Map<number, PayrollResult>()
  for (let m = von; m <= bis; m++) {
    const b = bisherJeGrenze(vormonate, new Map(), grenzen, { von, bis: m - 1 })
    const angaben = je(m)
    const r = calculatePayroll({
      ...basis, monat: m, eintrittsMonat: von,
      bisherBeitragspflichtigRv: b.rv, bisherBeitragspflichtigKv: b.kv,
      bisherSvTageRv: b.tageRv, bisherSvTageKv: b.tageKv,
      bisherErsatzMonate: b.ersatzMonate, bisherFehlendeMonate: b.fehlendeMonate,
      ...angaben,
    })
    monate.set(m, r)
    vormonate.push({
      monat: m, svBrutto: r.svBrutto, sonstigeBezuege: r.sonstigeBezuege, svTage: r.svTage,
      beitragspflichtigRv: r.beitragspflichtigRv, beitragspflichtigKv: r.beitragspflichtigKv,
      versicherung: angaben.insuranceType ?? basis.insuranceType,
    })
  }
  return { monate, vormonate }
}

describe('Die Grenzen des Jahres 2026 — worauf die Beispiele rechnen', () => {
  it('Krankenversicherung 5.812,50 € im Monat, Rente 8.450,00 €', () => {
    expect([KV, RV]).toEqual([5812.5, 8450])
  })
})

describe('Die veröffentlichten Beispiele — kein Monat über einer Grenze', () => {
  /* Haufe, „Sozialversicherungsbeiträge aus Weihnachtsgeld berechnen" (25.11.2026). */
  it('Haufe: 5.400 € im Monat, 5.400 € Weihnachtsgeld im November — zur Krankenversicherung sind 4.537,50 € beitragspflichtig (63.937,50 − 59.400), zur Rente alles', () => {
    const e = einmalbezugBeitraege({ ...person, monat: 11, betrag: 5400, bisherBeitragspflichtig: 54000, laufendesEntgelt: 5400 })
    expect(e.pflichtigKv).toBe(4537.5)
    expect(e.pflichtigRv).toBe(5400)
    // Die Zahlen dahinter — an der gekappten allein sähe man nicht, ob die Grenze stimmt.
    expect([e.grenzeKv, e.raumKv]).toEqual([63937.5, 4537.5])
    expect([e.grenzeRv, e.raumRv]).toEqual([92950, 33550])
  })

  /* lohn-info.de, „Einmalige Zuwendungen", Abrechnungsjahr 2026. */
  it('lohn-info: 5.000 € laufend, 4.000 € Urlaubsgeld im April — Krankenversicherung 3.250 € (23.250 − 20.000), Rente alles', () => {
    const e = einmalbezugBeitraege({ ...person, monat: 4, betrag: 4000, bisherBeitragspflichtig: 15000, laufendesEntgelt: 5000 })
    expect(e.pflichtigKv).toBe(3250)
    expect(e.pflichtigRv).toBe(4000)
    expect([e.grenzeKv, e.raumKv]).toEqual([23250, 3250])
  })

  /* Haufe, „Praxis-Beispiele: Einmalzahlungen", 9 (Werte 2026): das Urlaubsgeld im Mai. */
  it('Haufe, Praxis-Beispiel 9: 5.075 € im Monat, 5.075 € Urlaubsgeld im Mai — Krankenversicherung 3.687,50 € (29.062,50 − 25.375), Rente alles', () => {
    const e = einmalbezugBeitraege({ ...person, monat: 5, betrag: 5075, bisherBeitragspflichtig: 20300, laufendesEntgelt: 5075 })
    expect(e.pflichtigKv).toBe(3687.5)
    expect(e.pflichtigRv).toBe(5075)
  })
})

describe('Ein Monat über der Grenze zählt nur bis zur Grenze', () => {
  /*
   * Der Fall, an dem es am 09.12.2026 gemessen wurde: elf Monate zu 5.000 €, im Dezember 7.000 € Gehalt und
   * 8.500 € Prämie. Jahresgrenze der Krankenversicherung 12 × 5.812,50 = 69.750 €. Beitragspflichtig waren bisher
   * 55.000 € und im Dezember 5.812,50 € (nicht 7.000 €) — Raum 8.937,50 €, die Prämie ist ganz beitragspflichtig.
   */
  it('7.000 € Gehalt und 8.500 € Prämie im Dezember nach elf Monaten zu 5.000 €: Die Prämie ist GANZ beitragspflichtig — der Krankenbeitrag ist 1.252,34 € je Seite', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 7000, sonstigeBezuege: 8500, bisherBeitragspflichtig: 55000 })
    expect(r.kvAN).toBe(kvJeSeite(KV + 8500))
    expect(r.kvAN).toBe(1252.34)
    expect(r.kvAG).toBe(1252.34)
    expect(r.beitragspflichtigKv).toBe(KV + 8500)
    expect(r.beitragspflichtigRv).toBe(7000 + 8500)
    expect(r.einmalzahlungJahresgrenze?.raumKv).toBe(8937.5)
    // … und die Abrechnung behauptet nicht mehr, die Prämie liege über der Jahresgrenze.
    expect(r.warnings.some(w => /über der anteiligen Jahres/.test(w))).toBe(false)
  })

  it('GEGENPROBE: Mit dem ganzen Gehalt gezählt — so stand es da — blieben 750 € der Prämie frei und der Krankenbeitrag wäre 1.186,72 € gewesen', () => {
    const raumAlt = 12 * KV - (55000 + 7000)
    expect(raumAlt).toBe(7750)
    expect(kvJeSeite(KV + raumAlt)).toBe(1186.72)
    expect(cent(1252.34) - cent(1186.72)).toBe(6562)
  })

  it('je Grenze eine eigene Rechnung: 9.000 € Gehalt liegen über BEIDEN Grenzen — zur Rente zählen 8.450 €, zur Krankenversicherung 5.812,50 €', () => {
    // Zehn Monate zu 4.000 €, im November 9.000 € Gehalt und 30.000 € Prämie.
    const e = einmalbezugBeitraege({ ...person, monat: 11, betrag: 30000, bisherBeitragspflichtig: 40000, laufendesEntgelt: 9000 })
    expect(e.pflichtigKv).toBe(11 * KV - (40000 + KV))      // 18.125,00 €
    expect(e.pflichtigRv).toBe(30000)
    expect(e.pflichtigKv).toBe(18125)
    expect(e.raumRv).toBe(11 * RV - (40000 + RV))            // 44.500,00 € — nicht 43.950 € wie mit 9.000 € gezählt
    expect(e.raumRv).toBe(44500)
    // GEGENPROBE: mit 9.000 € gezählt wären es 14.937,50 € gewesen
    expect(11 * KV - (40000 + 9000)).toBe(14937.5)
  })

  it('durch den Rechenkern: 9.000 € Gehalt und 30.000 € Prämie im November — der Raum zur Rente ist 44.500 €, gespeichert werden 38.450 € und 23.937,50 €', () => {
    const r = calculatePayroll({ ...basis, monat: 11, monthlyWage: 9000, sonstigeBezuege: 30000, bisherBeitragspflichtigRv: 40000, bisherBeitragspflichtigKv: 40000 })
    expect(r.einmalzahlungJahresgrenze).toMatchObject({ raumRv: 44500, raumKv: 18125, pflichtigRv: 30000, pflichtigKv: 18125 })
    expect([r.beitragspflichtigRv, r.beitragspflichtigKv]).toEqual([RV + 30000, KV + 18125])
  })

  it('ist eine Grenze schon überschritten, ist der Raum null — nicht negativ: Von der Einmalzahlung ist dann nichts beitragspflichtig', () => {
    const e = einmalbezugBeitraege({ ...person, monat: 12, betrag: 5000, bisherBeitragspflichtig: 0, bisherRv: 99000, bisherKv: 68000, laufendesEntgelt: 7000 })
    expect([e.raumRv, e.raumKv, e.pflichtigRv, e.pflichtigKv, e.beitragspflichtig]).toEqual([0, 0, 0, 0, 0])
    expect([e.rvAN, e.avAN, e.kvAN, e.pvAN, e.svAN, e.svAG]).toEqual([0, 0, 0, 0, 0, 0])
  })

  it('der Rechenkern nennt die Grenze des Monats — bei einem Teilmonat die anteilige: `laufendKv` geht vor', () => {
    const e = einmalbezugBeitraege({ ...person, monat: 12, betrag: 8500, bisherBeitragspflichtig: 55000, laufendesEntgelt: 7000, laufendRv: 4225, laufendKv: 2906.25 })
    expect(e.raumKv).toBe(11843.75)                          // 69.750 − 55.000 − 2.906,25
    expect(e.raumRv).toBe(42175)                             // 101.400 − 55.000 − 4.225
    expect(e.pflichtigKv).toBe(8500)
  })
})

describe('Eine frühere Einmalzahlung zählt mit ihrem beitragspflichtigen Teil', () => {
  /*
   * Haufe, Praxis-Beispiel 9, zu Ende gerechnet: 5.075 € im Monat; im Mai 5.075 € Urlaubsgeld, davon zur
   * Krankenversicherung 3.687,50 € beitragspflichtig (gedruckt); im August 900 € Mehrarbeit, davon zur
   * Krankenversicherung 737,50 € beitragspflichtig (gedruckt: „beitragspflichtig bis zur Beitragsbemessungsgrenze
   * des Monats in der KV/PV waren noch 737,50 EUR"); im Dezember 5.000 € Weihnachtsgeld.
   *
   * Die Dezember-Zeile steht bei Haufe hinter einer Bezahlschranke. Was folgt, ist MEINE Rechnung nach dem
   * Wortlaut von §23a Abs. 3 SGB IV: bisher beitragspflichtig zur Krankenversicherung 12 × 5.075 + 737,50 +
   * 3.687,50 = 65.325 €, Raum bis 69.750 € also 4.425 €.
   */
  const bisherKv = 11 * 5075 + 737.5 + 3687.5      // 60.250 € bis einschließlich November
  const bisherRv = 11 * 5075 + 900 + 5075          // 61.800 €

  it('Haufe, Praxis-Beispiel 9, Dezember: Von 5.000 € Weihnachtsgeld sind zur Krankenversicherung 4.425 € beitragspflichtig, zur Rente alles', () => {
    expect([bisherKv, bisherRv]).toEqual([60250, 61800])
    const e = einmalbezugBeitraege({ ...person, monat: 12, betrag: 5000, bisherBeitragspflichtig: 0, bisherKv, bisherRv, laufendesEntgelt: 5075 })
    expect(e.pflichtigKv).toBe(4425)
    expect(e.raumKv).toBe(4425)
    expect(e.pflichtigRv).toBe(5000)
  })

  it('GEGENPROBE: Mit dem ganzen Urlaubsgeld und der ganzen Mehrarbeit gezählt — so stand es da — wären es 2.875 € gewesen, 1.550 € zu wenig', () => {
    const ganz = 11 * 5075 + 900 + 5075             // 61.800 €: eine Zahl für beide Grenzen
    expect(12 * KV - (ganz + 5075)).toBe(2875)
    expect(4425 - 2875).toBe(1550)
  })

  it('durch die Abrechnung, Monat für Monat: Was jeder Monat als beitragspflichtig meldet, ergibt im Dezember genau diese 4.425 €', () => {
    const { monate, vormonate } = jahrRechnen(1, 12, m =>
      ({ monthlyWage: m === 8 ? 5975 : 5075, ...(m === 5 ? { sonstigeBezuege: 5075 } : m === 12 ? { sonstigeBezuege: 5000 } : {}) }))
    expect(monate.get(5)!.beitragspflichtigKv).toBe(5075 + 3687.5)
    expect([monate.get(8)!.beitragspflichtigKv, monate.get(8)!.beitragspflichtigRv]).toEqual([KV, 5975])
    const bisNovember = bisherJeGrenze(vormonate.filter(v => v.monat <= 11), new Map(), grenzen, { von: 1, bis: 11 })
    expect(bisNovember).toEqual({ rv: 61800, kv: 60250, tageRv: 330, tageKv: 330, ersatzMonate: [], fehlendeMonate: [] })
    const dezember = monate.get(12)!
    expect(dezember.einmalzahlungJahresgrenze).toEqual({ grenzeRv: 101400, grenzeKv: 69750, raumRv: 34525, raumKv: 4425, pflichtigRv: 5000, pflichtigKv: 4425 })
    expect(dezember.beitragspflichtigKv).toBe(5075 + 4425)
    expect(dezember.kvAN).toBe(kvJeSeite(9500))
    expect(dezember.kvAN).toBe(831.25)                // 693,50 + 137,75
    expect(dezember.beitragspflichtigRv).toBe(5075 + 5000)
  })
})

describe('Die anteilige Jahresgrenze wird aus SV-Tagen gebildet', () => {
  /*
   * Techniker Krankenkasse, Beratungsblatt „Beiträge aus Einmalzahlungen" (Stand 06/2026), Beispiel 5:
   * Herr Viktor arbeitet seit dem 1. Januar 2026 bei Firma E (Monatsgehalt 3.500 €, ab 1. Juni 4.200 €). Im April
   * erhält er Urlaubsgeld (4.200 €), im November Weihnachtsgeld (4.200 €). Vom 17. bis zum 31. März bezieht er
   * Krankengeld und ist daher beitragsfrei — der März hat 16 SV-Tage und 1.866,67 € laufendes Entgelt.
   *
   * Gedruckt sind: für April 106 Tage, Grenze 20.537,50 € (KV/PV) und 29.856,67 € (RV/ALV), beitragspflichtiges
   * Entgelt 12.366,67 €, Unterschiedsbetrag 8.170,83 € und 17.490,00 €; für November 316 Tage, Grenze 61.225 €
   * und 89.006,67 €, beitragspflichtiges Entgelt 45.266,67 €, Unterschiedsbetrag 15.958,33 € und 43.740,00 €; und
   * für die Jahresmeldung ein rentenversicherungspflichtiges Entgelt von 53.666,67 €.
   */
  const viktor = () => jahrRechnen(1, 12, m => ({
    monthlyWage: m >= 6 ? 4200 : 3500,
    ...(m === 3 ? { svTage: 16 } : {}),
    ...(m === 4 || m === 11 ? { sonstigeBezuege: 4200 } : {}),
  }))

  it('die Rechenweise: Jahresgrenze × Tage ÷ 360 — 106 Tage sind 20.537,50 € und 29.856,67 €, 316 Tage 61.225 € und 89.006,67 €', () => {
    expect([jahresgrenzeNachTagen(KV, 106), jahresgrenzeNachTagen(RV, 106)]).toEqual([20537.5, 29856.67])
    expect([jahresgrenzeNachTagen(KV, 316), jahresgrenzeNachTagen(RV, 316)]).toEqual([61225, 89006.67])
    // Ein volles Jahr ist die Jahresgrenze, kein Tag ist keine Grenze — und weniger als kein Tag auch nicht.
    expect([jahresgrenzeNachTagen(KV, 360), jahresgrenzeNachTagen(RV, 360)]).toEqual([69750, 101400])
    expect([jahresgrenzeNachTagen(KV, 0), jahresgrenzeNachTagen(KV, -5)]).toEqual([0, 0])
  })

  it('TK, Beispiel 5, der März: 16 SV-Tage, 1.866,67 € laufendes Entgelt', () => {
    const maerz = viktor().monate.get(3)!
    expect([maerz.svTage, maerz.svBrutto]).toEqual([16, 1866.67])
    expect([maerz.beitragspflichtigRv, maerz.beitragspflichtigKv]).toEqual([1866.67, 1866.67])
  })

  it('TK, Beispiel 5, das Urlaubsgeld im April: Grenze 20.537,50 € und 29.856,67 €, Unterschiedsbetrag 8.170,83 € und 17.490,00 € — ganz beitragspflichtig', () => {
    const april = viktor().monate.get(4)!
    expect(april.einmalzahlungJahresgrenze).toEqual({
      grenzeKv: 20537.5, raumKv: 8170.83, pflichtigKv: 4200,
      grenzeRv: 29856.67, raumRv: 17490, pflichtigRv: 4200,
    })
  })

  it('GEGENPROBE: In vollen Monaten gerechnet — so stand es da — wäre die Grenze im April 23.250 € gewesen und der Unterschiedsbetrag 10.883,33 € statt 8.170,83 €', () => {
    expect(anteiligeJahresgrenze(KV, 4, 1)).toBe(23250)
    expect(cent(23250) - cent(12366.67)).toBe(1088333)
    expect(cent(20537.5) - cent(12366.67)).toBe(817083)
  })

  it('TK, Beispiel 5, das Weihnachtsgeld im November: 316 Tage, Grenze 61.225 € und 89.006,67 €, Unterschiedsbetrag 15.958,33 € und 43.740,00 € — ganz beitragspflichtig', () => {
    const { monate, vormonate } = viktor()
    const bisOktober = bisherJeGrenze(vormonate.filter(v => v.monat <= 10), new Map(), grenzen, { von: 1, bis: 10 })
    expect([bisOktober.tageRv, bisOktober.tageKv]).toEqual([286, 286])
    // 12.366,67 € bis April, 4.200 € Urlaubsgeld, 3.500 € im Mai, fünfmal 4.200 € — der November kommt dazu.
    expect([bisOktober.rv, bisOktober.kv]).toEqual([41066.67, 41066.67])
    expect(monate.get(11)!.einmalzahlungJahresgrenze).toEqual({
      grenzeKv: 61225, raumKv: 15958.33, pflichtigKv: 4200,
      grenzeRv: 89006.67, raumRv: 43740, pflichtigRv: 4200,
    })
  })

  it('TK, Beispiel 5, die Jahresmeldung: Was die zwölf Monate als rentenversicherungspflichtig melden, sind zusammen 53.666,67 €', () => {
    const summe = Array.from(viktor().monate.values()).reduce((s, r) => s + cent(r.beitragspflichtigRv), 0)
    expect(summe).toBe(5366667)
  })

  /*
   * Wo es Geld kostet — MEINE Rechnung nach derselben Rechenweise: Eintritt am 16. März 2026, 6.500 € im Monat,
   * 6.500 € Weihnachtsgeld im Dezember. Der März hat 15 SV-Tage (16. bis 30.; der 31. zählt nicht), das Gehalt
   * ist 3.250 €, beitragspflichtig zur Krankenversicherung bis zur anteiligen Grenze des Monats: 2.906,25 €.
   * Bis Dezember 285 Tage → Grenze 55.218,75 €; beitragspflichtig waren 2.906,25 + 9 × 5.812,50 = 55.218,75 € —
   * die Grenze ist ausgeschöpft, das Weihnachtsgeld ist zur Krankenversicherung beitragsfrei.
   */
  const eintrittImMaerz = () => jahrRechnen(3, 12, m => ({
    monthlyWage: 6500, ...(m === 3 ? { svTage: 15 } : {}), ...(m === 12 ? { sonstigeBezuege: 6500 } : {}),
  }))

  it('Eintritt am 16. März, Gehalt über der Grenze: Die Jahresgrenze der Krankenversicherung ist im Dezember ausgeschöpft — auf das Weihnachtsgeld fällt KEIN Krankenbeitrag an', () => {
    const dezember = eintrittImMaerz().monate.get(12)!
    expect(dezember.einmalzahlungJahresgrenze).toEqual({
      grenzeKv: 55218.75, raumKv: 0, pflichtigKv: 0,
      grenzeRv: 80275, raumRv: 18525, pflichtigRv: 6500,
    })
    expect(dezember.kvAN).toBe(kvJeSeite(KV))
    expect(dezember.kvAN).toBe(508.59)
    expect(dezember.beitragspflichtigKv).toBe(KV)
    // Zur Rente ist es ganz beitragspflichtig: 13.000 € × 9,3 %
    expect(dezember.rvAN).toBe(1209)
  })

  it('… und der Hinweis nennt die Zahlen, an denen es sich nachrechnen lässt — nur für den Zweig, in dem etwas frei bleibt', () => {
    const hinweis = eintrittImMaerz().monate.get(12)!.warnings.find(w => /über der anteiligen Jahres/.test(w))!
    expect(hinweis).toContain('Kranken- und Pflegeversicherung: Jahresgrenze 55.218,75 € (285 SV-Tage), davon bisher beitragspflichtig 55.218,75 € — beitragspflichtig sind 0,00 € von 6.500,00 €.')
    expect(hinweis).not.toContain('Renten- und Arbeitslosenversicherung:')
  })

  it('GEGENPROBE: In vollen Monaten ab März gerechnet — so stand es da — wären 2.906,25 € des Weihnachtsgelds beitragspflichtig gewesen: 254,30 € Krankenbeitrag je Seite, die nicht geschuldet sind', () => {
    const alt = einmalbezugBeitraege({
      ...person, monat: 12, eintrittsMonat: 3, betrag: 6500, bisherBeitragspflichtig: 0,
      bisherKv: 2906.25 + 8 * KV, bisherRv: 3250 + 8 * 6500, laufendesEntgelt: 6500,
    })
    expect([alt.grenzeKv, alt.pflichtigKv]).toEqual([58125, 2906.25])
    expect(cent(kvJeSeite(KV + 2906.25)) - cent(kvJeSeite(KV))).toBe(25430)
  })

  /*
   * Der LAUFENDE Monat als Teilmonat — MEINE Rechnung: 6.000 € im Monat seit Januar, Austritt am 15. Dezember,
   * dazu 5.000 € Urlaubsabgeltung. Der Dezember hat 15 SV-Tage und 3.000 € Gehalt, beitragspflichtig zur
   * Krankenversicherung bis 2.906,25 €. 345 Tage → 66.843,75 €; beitragspflichtig waren 11 × 5.812,50 + 2.906,25 =
   * 66.843,75 € — ausgeschöpft. Zur Rente: 97.175 € − 66.000 € − 3.000 € = 28.175 € Raum.
   */
  it('Austritt am 15. Dezember mit Urlaubsabgeltung: Der laufende Monat zählt mit SEINEN 15 Tagen — die Grenze der Krankenversicherung ist 66.843,75 € und ausgeschöpft', () => {
    const dezember = jahrRechnen(1, 12, m => ({ monthlyWage: 6000, ...(m === 12 ? { svTage: 15, sonstigeBezuege: 5000 } : {}) })).monate.get(12)!
    expect(dezember.einmalzahlungJahresgrenze).toEqual({
      grenzeKv: 66843.75, raumKv: 0, pflichtigKv: 0,
      grenzeRv: 97175, raumRv: 28175, pflichtigRv: 5000,
    })
    // GEGENPROBE: Mit 30 Tagen für den Dezember wäre die Grenze 69.750 € gewesen und 2.906,25 € der Abgeltung beitragspflichtig.
    expect(12 * KV - (11 * KV + 2906.25)).toBe(2906.25)
  })

  it('ohne die Tage des Jahres bleibt es bei vollen Monaten ab dem Eintritt — der Rückfall für einen Aufruf, der die Vormonate nicht kennt', () => {
    const e = einmalbezugBeitraege({ ...person, monat: 4, eintrittsMonat: 2, betrag: 1000, bisherBeitragspflichtig: 0, laufendesEntgelt: 3000 })
    expect([e.grenzeKv, e.grenzeRv]).toEqual([anteiligeJahresgrenze(KV, 4, 2), anteiligeJahresgrenze(RV, 4, 2)])
    expect([e.grenzeKv, e.grenzeRv]).toEqual([17437.5, 25350])
    // … und nur EINE der beiden Angaben genügt für ihre Grenze: die andere bleibt beim Rückfall.
    const halb = einmalbezugBeitraege({ ...person, monat: 4, eintrittsMonat: 2, betrag: 1000, bisherBeitragspflichtig: 0, laufendesEntgelt: 3000, svTageKv: 75 })
    expect([halb.grenzeKv, halb.grenzeRv]).toEqual([14531.25, 25350])
  })
})

describe('Je Zweig getrennt: Ein privat versicherter Monat zählt für die Krankenversicherung nicht', () => {
  /*
   * TK, a. a. O., Abschnitt 5: „Besteht die Versicherungspflicht in den einzelnen Zweigen (KV/PV, RV/ALV) für
   * unterschiedliche Zeiträume, berechnen Sie die anteilige Jahresbeitragsbemessungsgrenze getrennt für jeden
   * Zweig." Ein Beispiel dazu rechnet das Blatt nicht vor; was folgt, ist MEINE Rechnung nach diesem Satz.
   *
   * Januar bis Juni 6.400 € und privat versichert; ab Juli Teilzeit mit 4.000 €, damit versicherungspflichtig;
   * im Dezember 15.000 € Prämie. Für die Krankenversicherung zählen Juli bis Dezember: 180 Tage, Grenze 34.875 €,
   * beitragspflichtig waren 6 × 4.000 = 24.000 € — Raum 10.875 €.
   */
  const wechsel = () => jahrRechnen(1, 12, m => ({
    ...(m <= 6 ? { insuranceType: 'PKV' as const, pkvMonthly: 600, monthlyWage: 6400 } : { monthlyWage: 4000 }),
    ...(m === 12 ? { sonstigeBezuege: 15000 } : {}),
  }))

  it('die Regel an einer Stelle: privat versichert zählt nicht, alles andere zählt', () => {
    expect([zaehltZurKrankenversicherung('PKV'), zaehltZurKrankenversicherung('GKV'), zaehltZurKrankenversicherung(null), zaehltZurKrankenversicherung(undefined)])
      .toEqual([false, true, true, true])
  })

  it('ein privat versicherter Monat meldet zur Krankenversicherung nichts als beitragspflichtig — zur Rente das Entgelt bis zur Grenze', () => {
    const juni = wechsel().monate.get(6)!
    expect([juni.beitragspflichtigKv, juni.beitragspflichtigRv]).toEqual([0, 6400])
  })

  it('Wechsel zur Jahresmitte: Für die Krankenversicherung gilt die Grenze von Juli bis Dezember (34.875 €) — von 15.000 € Prämie sind 10.875 € beitragspflichtig, zur Rente alles', () => {
    const { monate, vormonate } = wechsel()
    const bisNovember = bisherJeGrenze(vormonate.filter(v => v.monat <= 11), new Map(), grenzen, { von: 1, bis: 11 })
    expect([bisNovember.tageRv, bisNovember.tageKv]).toEqual([330, 150])
    expect([bisNovember.rv, bisNovember.kv]).toEqual([6 * 6400 + 5 * 4000, 5 * 4000])
    const dezember = monate.get(12)!
    expect(dezember.einmalzahlungJahresgrenze).toEqual({
      grenzeKv: 34875, raumKv: 10875, pflichtigKv: 10875,
      grenzeRv: 101400, raumRv: 39000, pflichtigRv: 15000,
    })
    expect(dezember.kvAN).toBe(kvJeSeite(4000 + 10875))
    expect(dezember.kvAN).toBe(1301.57)                // 1.085,88 + 215,69
    expect(dezember.warnings.find(w => /über der anteiligen Jahres/.test(w)))
      .toContain('Kranken- und Pflegeversicherung: Jahresgrenze 34.875,00 € (180 SV-Tage), davon bisher beitragspflichtig 24.000,00 € — beitragspflichtig sind 10.875,00 € von 15.000,00 €.')
  })

  it('GEGENPROBE: Zählten die privat versicherten Monate mit ihren Tagen, wäre die ganze Prämie beitragspflichtig — 4.125 € zu viel; und so, wie es dastand (das ganze Entgelt des Jahres), wären es nur 7.350 € gewesen', () => {
    const mitTagen = einmalbezugBeitraege({ ...person, monat: 12, betrag: 15000, bisherBeitragspflichtig: 0, bisherKv: 20000, bisherRv: 58400, laufendesEntgelt: 4000, svTageRv: 360, svTageKv: 360 })
    expect(mitTagen.pflichtigKv).toBe(15000)
    expect(15000 - 10875).toBe(4125)
    const wieVorher = 12 * KV - (6 * 6400 + 5 * 4000 + 4000)
    expect(wieVorher).toBe(7350)
  })

  it('wer privat versichert IST, bekommt keinen Hinweis auf die Grenze der Krankenversicherung — sie betrifft ihn nicht', () => {
    const e = einmalbezugBeitraege({ ...person, versicherung: 'PKV', monat: 12, betrag: 5000, bisherBeitragspflichtig: 0, bisherRv: 60000, bisherKv: 0, laufendesEntgelt: 7000, svTageRv: 360, svTageKv: 0 })
    expect([e.grenzeKv, e.raumKv, e.pflichtigKv]).toEqual([0, 0, 0])
    expect([e.kvAN, e.pvAN]).toEqual([0, 0])
    expect(e.pflichtigRv).toBe(5000)
    expect(e.warnungen.some(w => /über der anteiligen Jahres/.test(w))).toBe(false)
    // … auch ohne die Tage des Jahres, wo die Rechnung dahinter eine Grenze von 69.750 € bildet: Gemeldet wird null.
    const ohneTage = einmalbezugBeitraege({ ...person, versicherung: 'PKV', monat: 12, betrag: 5000, bisherBeitragspflichtig: 0, laufendesEntgelt: 3000 })
    expect([ohneTage.grenzeKv, ohneTage.raumKv, ohneTage.pflichtigKv]).toEqual([0, 0, 0])
    expect(ohneTage.warnungen.some(w => /über der anteiligen Jahres/.test(w))).toBe(false)
  })

  it('GEGENPROBE: Bleibt bei ihm zur RENTE ein Teil frei, steht der Hinweis da — und nennt nur die Rente', () => {
    const e = einmalbezugBeitraege({ ...person, versicherung: 'PKV', monat: 12, betrag: 5000, bisherBeitragspflichtig: 0, bisherRv: 91000, bisherKv: 0, laufendesEntgelt: 7000, svTageRv: 360, svTageKv: 0 })
    expect(e.pflichtigRv).toBe(3400)                   // 101.400 − 98.000
    const hinweis = e.warnungen.find(w => /über der anteiligen Jahres/.test(w))!
    expect(hinweis).toContain('Renten- und Arbeitslosenversicherung: Jahresgrenze 101.400,00 € (360 SV-Tage), davon bisher beitragspflichtig 98.000,00 € — beitragspflichtig sind 3.400,00 € von 5.000,00 €.')
    expect(hinweis).not.toContain('Kranken- und Pflegeversicherung:')
  })
})

describe('Was in den Vormonaten beitragspflichtig war — `bisherJeGrenze`', () => {
  it('gespeicherte Angaben werden zusammengezählt, wie sie dastehen — und die SV-Tage dazu', () => {
    const v: Vormonat[] = [
      { monat: 1, svBrutto: 7000, sonstigeBezuege: 0, beitragspflichtigRv: 7000, beitragspflichtigKv: 5812.5 },
      { monat: 2, svBrutto: 5000, sonstigeBezuege: 4000, beitragspflichtigRv: 9000, beitragspflichtigKv: 6625, svTage: 30 },
    ]
    expect(bisherJeGrenze(v, new Map(), grenzen))
      .toEqual({ rv: 16000, kv: 12437.5, tageRv: 60, tageKv: 60, ersatzMonate: [], fehlendeMonate: [] })
  })

  it('ältere Abrechnungen ohne die Angabe: das laufende Entgelt wird an der Grenze des Monats gekappt — je Grenze', () => {
    const v: Vormonat[] = [
      { monat: 1, svBrutto: 7000, sonstigeBezuege: 0 },   // über der Krankengrenze
      { monat: 2, svBrutto: 9000, sonstigeBezuege: 0 },   // über beiden
      { monat: 3, svBrutto: 5000, sonstigeBezuege: 0 },   // unter beiden
    ]
    const r = bisherJeGrenze(v, new Map(), grenzen)
    expect([r.rv, r.kv]).toEqual([7000 + 8450 + 5000, 5812.5 + 5812.5 + 5000])
    expect(r.ersatzMonate).toEqual([])
  })

  it('… bei einem Teilmonat an der ANTEILIGEN Grenze: 15 von 30 Tagen sind die halbe — und der Monat zählt mit 15 Tagen', () => {
    const r = bisherJeGrenze([{ monat: 1, svBrutto: 4000, sonstigeBezuege: 0, svTage: 15 }], new Map(), grenzen)
    expect([r.rv, r.kv]).toEqual([4000, 2906.25])
    expect([r.tageRv, r.tageKv]).toEqual([15, 15])
  })

  it('… und eine Einmalzahlung zählt dann GANZ, abzüglich ihres beitragsfreien Teils — und der Monat wird gemeldet', () => {
    const v: Vormonat[] = [
      { monat: 5, svBrutto: 5075, sonstigeBezuege: 5075 },
      { monat: 6, svBrutto: 5075, sonstigeBezuege: 3000 },   // davon 3.000 € echte Abfindung, beitragsfrei
    ]
    const r = bisherJeGrenze(v, new Map([[6, 3000]]), grenzen)
    expect([r.rv, r.kv, r.ersatzMonate]).toEqual([5075 + 5075 + 5075, 5075 + 5075 + 5075, [5]])
  })

  it('GEGENPROBE: Derselbe Mai MIT gespeicherter Angabe zählt zur Krankenversicherung 8.762,50 € — der Ersatz zählt 10.150 €, 1.387,50 € zu viel', () => {
    const mit = bisherJeGrenze([{ monat: 5, svBrutto: 5075, sonstigeBezuege: 5075, beitragspflichtigRv: 10150, beitragspflichtigKv: 8762.5 }], new Map(), grenzen)
    const ohne = bisherJeGrenze([{ monat: 5, svBrutto: 5075, sonstigeBezuege: 5075 }], new Map(), grenzen)
    expect(mit.kv).toBe(8762.5)
    expect(ohne.kv).toBe(10150)
    expect(mit.ersatzMonate).toEqual([])
    expect(ohne.ersatzMonate).toEqual([5])
  })

  it('nur wenn BEIDE Angaben gespeichert sind, gelten sie — eine halbe Angabe fällt auf den Ersatz zurück', () => {
    const r = bisherJeGrenze([{ monat: 1, svBrutto: 7000, sonstigeBezuege: 0, beitragspflichtigRv: 7000, beitragspflichtigKv: null }], new Map(), grenzen)
    expect([r.rv, r.kv]).toEqual([7000, 5812.5])
  })

  it('eine ältere Abrechnung eines privat Versicherten: Der Ersatz zählt zur Krankenversicherung nichts — weder Entgelt noch Tage', () => {
    const r = bisherJeGrenze([{ monat: 1, svBrutto: 7000, sonstigeBezuege: 2000, versicherung: 'PKV' }], new Map(), grenzen)
    expect([r.rv, r.kv]).toEqual([9000, 0])
    expect([r.tageRv, r.tageKv]).toEqual([30, 0])
  })

  /*
   * Wiedereintritt — MEINE Rechnung: Januar bis März 5.000 €, ausgeschieden, im September wiedergekommen,
   * 5.000 € im Monat, im Dezember 5.000 € Weihnachtsgeld. Es zählen die Tage und das Entgelt BEIDER Abschnitte:
   * 210 Tage → 40.687,50 €, beitragspflichtig 7 × 5.000 = 35.000 € — Raum 5.687,50 €, das Weihnachtsgeld ist ganz
   * beitragspflichtig.
   */
  it('Wiedereintritt im selben Jahr: Die Abrechnungen von VOR dem Austritt zählen mit Tagen und Entgelt — und sind keine „fehlenden Monate"', () => {
    const gespeichert = (monat: number): Vormonat => ({ monat, svBrutto: 5000, sonstigeBezuege: 0, svTage: 30, beitragspflichtigRv: 5000, beitragspflichtigKv: 5000 })
    const b = bisherJeGrenze([1, 2, 3, 9, 10, 11].map(gespeichert), new Map(), grenzen, { von: 9, bis: 11 })
    expect(b).toEqual({ rv: 30000, kv: 30000, tageRv: 180, tageKv: 180, ersatzMonate: [], fehlendeMonate: [] })
    const dezember = calculatePayroll({
      ...basis, monthlyWage: 5000, sonstigeBezuege: 5000, eintrittsMonat: 9,
      bisherBeitragspflichtigRv: b.rv, bisherBeitragspflichtigKv: b.kv, bisherSvTageRv: b.tageRv, bisherSvTageKv: b.tageKv,
    })
    expect(dezember.einmalzahlungJahresgrenze).toMatchObject({ grenzeKv: 40687.5, raumKv: 5687.5, pflichtigKv: 5000 })
  })

  it('GEGENPROBE: So, wie es dastand — die Grenze erst ab September, das Entgelt ab Januar — wäre von dem Weihnachtsgeld NICHTS beitragspflichtig gewesen', () => {
    const alt = einmalbezugBeitraege({ ...person, monat: 12, eintrittsMonat: 9, betrag: 5000, bisherBeitragspflichtig: 30000, laufendesEntgelt: 5000 })
    expect([alt.grenzeKv, alt.pflichtigKv]).toEqual([23250, 0])
  })
})

describe('Monate ohne Abrechnung — der Betrieb kam erst im Lauf des Jahres zu diesem Programm', () => {
  const gespeichert = (monat: number, entgelt: number): Vormonat =>
    ({ monat, svBrutto: entgelt, sonstigeBezuege: 0, svTage: 30, beitragspflichtigRv: Math.min(entgelt, RV), beitragspflichtigKv: Math.min(entgelt, KV) })
  const seitSeptember = (entgelt: number) =>
    bisherJeGrenze([9, 10, 11].map(m => gespeichert(m, entgelt)), new Map(), grenzen, { von: 1, bis: 11 })
  const dezember = (entgelt: number, praemie: number) => {
    const b = seitSeptember(entgelt)
    return calculatePayroll({
      ...basis, monthlyWage: entgelt, sonstigeBezuege: praemie, eintrittsMonat: 1,
      bisherBeitragspflichtigRv: b.rv, bisherBeitragspflichtigKv: b.kv, bisherSvTageRv: b.tageRv, bisherSvTageKv: b.tageKv,
      bisherFehlendeMonate: b.fehlendeMonate,
    })
  }
  const ohneAbrechnung = (r: PayrollResult) => r.warnings.find(w => /keine Abrechnung vor/.test(w))

  it('sie werden genannt und mit 30 Tagen gezählt, ohne beitragspflichtiges Entgelt — eine Zahl wird nicht erfunden', () => {
    expect(seitSeptember(6000)).toEqual({
      rv: 18000, kv: 3 * KV, tageRv: 330, tageKv: 330, ersatzMonate: [], fehlendeMonate: [1, 2, 3, 4, 5, 6, 7, 8],
    })
  })

  it('ohne Zeitraum gibt es keine fehlenden Monate — und Monate außerhalb des Jahres zählt niemand', () => {
    expect(bisherJeGrenze([gespeichert(9, 3000)], new Map(), grenzen).fehlendeMonate).toEqual([])
    expect(bisherJeGrenze([], new Map(), grenzen, { von: -3, bis: 14 }).fehlendeMonate).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(bisherJeGrenze([], new Map(), grenzen, { von: 5, bis: 4 })).toEqual({ rv: 0, kv: 0, tageRv: 0, tageKv: 0, ersatzMonate: [], fehlendeMonate: [] })
  })

  it('6.000 € im Monat, 6.000 € Weihnachtsgeld: Gerechnet wird wie zuvor (die Prämie ganz beitragspflichtig) — aber die Abrechnung SAGT jetzt, dass sie die Monate Januar bis August nicht kennt', () => {
    const r = dezember(6000, 6000)
    expect(r.einmalzahlungJahresgrenze).toMatchObject({ grenzeKv: 69750, raumKv: 46500, pflichtigKv: 6000 })
    expect(r.kvAN).toBe(kvJeSeite(KV + 6000))
    const hinweis = ohneAbrechnung(r)!
    expect(hinweis).toContain('(01, 02, 03, 04, 05, 06, 07, 08)')
    expect(hinweis).toContain('zu hoch verbeitragt')
  })

  it('3.000 € im Monat, 3.000 € Weihnachtsgeld: KEIN Hinweis — selbst wenn jeder der acht Monate seine Grenze ganz verbraucht hätte, bliebe die Prämie ganz beitragspflichtig', () => {
    const r = dezember(3000, 3000)
    expect(r.einmalzahlungJahresgrenze).toMatchObject({ raumKv: 57750, pflichtigKv: 3000 })   // 57.750 − 8 × 5.812,50 = 11.250 € ≥ 3.000 €
    expect(ohneAbrechnung(r)).toBeUndefined()
  })

  it('GEGENPROBE: Dieselbe Person mit 15.000 € Prämie — jetzt KÖNNTE es etwas ausmachen (11.250 € < 15.000 €), und der Hinweis steht da', () => {
    expect(ohneAbrechnung(dezember(3000, 15000))).toBeDefined()
  })

  it('ohne Einmalzahlung im Monat steht der Hinweis nie da', () => {
    const b = seitSeptember(6000)
    const r = calculatePayroll({ ...basis, monthlyWage: 6000, bisherBeitragspflichtigRv: b.rv, bisherBeitragspflichtigKv: b.kv, bisherSvTageRv: b.tageRv, bisherSvTageKv: b.tageKv, bisherFehlendeMonate: b.fehlendeMonate })
    expect(ohneAbrechnung(r)).toBeUndefined()
    expect(r.einmalzahlungJahresgrenze).toBeNull()
  })
})

describe('Was die Abrechnung als beitragspflichtig meldet', () => {
  it('ohne Einmalzahlung: das laufende Entgelt bis zur Grenze — 7.000 € sind zur Rente 7.000 €, zur Krankenversicherung 5.812,50 €', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 7000 })
    expect([r.beitragspflichtigRv, r.beitragspflichtigKv]).toEqual([7000, 5812.5])
    expect(r.einmalzahlungJahresgrenze).toBeNull()
    const klein = calculatePayroll({ ...basis, monthlyWage: 3000 })
    expect([klein.beitragspflichtigRv, klein.beitragspflichtigKv]).toEqual([3000, 3000])
    // … und über BEIDEN Grenzen: 9.000 € sind zur Rente 8.450 €
    const gross = calculatePayroll({ ...basis, monthlyWage: 9000 })
    expect([gross.beitragspflichtigRv, gross.beitragspflichtigKv]).toEqual([8450, 5812.5])
  })

  it('privat versichert: Zur Krankenversicherung ist nichts beitragspflichtig', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 7000, insuranceType: 'PKV', pkvMonthly: 600 })
    expect(r.beitragspflichtigKv).toBe(0)
    expect(r.beitragspflichtigRv).toBe(7000)
  })

  it('wer nur EINE Zahl für das bisher Beitragspflichtige angibt, bekommt sie für beide Grenzen — und der laufende Monat wird trotzdem gekappt', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 7000, sonstigeBezuege: 8500, bisherBeitragspflichtig: 55000 })
    const getrennt = calculatePayroll({ ...basis, monthlyWage: 7000, sonstigeBezuege: 8500, bisherBeitragspflichtigRv: 55000, bisherBeitragspflichtigKv: 55000 })
    expect([r.kvAN, r.rvAN]).toEqual([getrennt.kvAN, getrennt.rvAN])
  })

  it('der Ersatz für ältere Monate wird weitergesagt, wenn er etwas ausmachen KANN — mit den Monaten, um die es geht', () => {
    // 61.800 € statt 60.250 € gezählt: der Raum reicht nicht für die ganzen 5.000 € — hier kann der Ersatz schaden.
    const mit = calculatePayroll({ ...basis, monthlyWage: 5075, sonstigeBezuege: 5000, bisherBeitragspflichtigRv: 61800, bisherBeitragspflichtigKv: 61800, bisherErsatzMonate: [5] })
    expect(mit.einmalzahlungJahresgrenze?.pflichtigKv).toBe(2875)
    expect(mit.warnings.some(w => /nicht gespeichert/.test(w) && /\(05\)/.test(w))).toBe(true)
    // Ohne Einmalzahlung im laufenden Monat nicht, und ohne Ersatzmonat nicht.
    const ohne = calculatePayroll({ ...basis, monthlyWage: 5075, bisherErsatzMonate: [5] })
    expect(ohne.warnings.some(w => /nicht gespeichert/.test(w))).toBe(false)
    const sauber = calculatePayroll({ ...basis, monthlyWage: 5075, sonstigeBezuege: 5000, bisherBeitragspflichtigRv: 61800, bisherBeitragspflichtigKv: 60250, bisherErsatzMonate: [] })
    expect(sauber.warnings.some(w => /nicht gespeichert/.test(w))).toBe(false)
  })

  it('GEGENPROBE: Ist die heutige Einmalzahlung ohnehin GANZ beitragspflichtig, kann der Ersatz nichts verfälschen — kein Hinweis, obwohl ein Ersatzmonat genannt ist', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 3000, sonstigeBezuege: 3000, bisherBeitragspflichtigRv: 36000, bisherBeitragspflichtigKv: 36000, bisherErsatzMonate: [5] })
    expect(r.einmalzahlungJahresgrenze).toMatchObject({ pflichtigKv: 3000, pflichtigRv: 3000 })
    expect(r.warnings.some(w => /nicht gespeichert/.test(w))).toBe(false)
  })

  it('die Abrechnung geht auch mit Einmalzahlung über der Grenze auf', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 7000, sonstigeBezuege: 8500, bisherBeitragspflichtig: 55000 })
    expect(cent(r.rvAN) + cent(r.kvAN) + cent(r.pvAN) + cent(r.avAN)).toBe(cent(r.svTotal))
    expect(cent(r.brutto) - cent(r.totalDeductions)).toBe(cent(r.netto))
  })
})
