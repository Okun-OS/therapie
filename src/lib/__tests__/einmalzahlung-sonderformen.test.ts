import { describe, it, expect } from 'vitest'
import { calculatePayroll, type PayrollInput } from '../payroll-engine'
import { beitraegeNachArt, einmalzahlungInSonderform } from '../beschaeftigungsart'
import { lohnjahr, geringfuegigkeitsgrenze } from '../lohnjahre'

/**
 * §335 Eine Einmalzahlung im Minijob, in der kurzfristigen Beschäftigung und im Übergangsbereich.
 *
 * WAS DASTAND
 * Für diese drei Arten hatte das laufende Entgelt seine eigene Rechnung; eine Einmalzahlung lief DANEBEN durch die
 * Rechnung des Regelfalls, und beides wurde addiert. Kein Test prüfte eine Einmalzahlung in einer dieser Arten —
 * als der Rechenkern geändert wurde, fielen genau drei Tests, und alle drei betrafen die Pauschsteuer.
 *
 * WORAN HIER GEPRÜFT WIRD — an Zahlen, die nicht aus dem Programm stammen
 *   Minijob            die Sätze des Gesetzes (15 % und 13 % Arbeitgeber, 3,6 % Eigenanteil, 2 % Pauschsteuer) und
 *                      die Minijob-Zentrale: für Einmalzahlungen „grundsätzlich die gleichen Abgaben wie für den
 *                      laufenden Verdienst"; ihre Beispiele 1 und 2 für den regelmäßigen Verdienst (650 € / 600 €)
 *   Übergangsbereich   Gemeinsames Rundschreiben der Spitzenverbände vom 20.12.2022: Beispiel 26 (die Beiträge aus
 *                      der beitragspflichtigen Einnahme, „ermittelt aus" laufendem Entgelt UND Einmalzahlung),
 *                      Ziffer 4.3.3.3 und Beispiel 27 (über der Obergrenze: das tatsächliche Entgelt, allgemeine
 *                      Regeln); die Werte für 2026 aus der Tabelle der Deutschen Rentenversicherung (Lexikon,
 *                      „Übergangsbereich") und das durchgerechnete Beispiel 7 des TK-Beratungsblatts (1.000 €)
 *   kurzfristig        versicherungsfrei in allen Zweigen — auch für die Einmalzahlung
 */

const J = lohnjahr(2026)!
const G = geringfuegigkeitsgrenze(J)

const basis: PayrollInput = {
  regularHours: 0, overtimeHours: 0, nightHours: 0, sundayHours: 0, holidayHours: 0, saturdayHours: 0,
  vacationDays: 0, sickDays: 0,
  jahr: 2026, monat: 11, eintrittsMonat: 1, taxClass: 1, childCount: 0, hasChildren: true, childrenUnder25: 1,
  insuranceType: 'GKV', zusatzbeitragPercent: 2.9, churchTax: false, bundesland: 'Berlin',
}
const zweige = (r: ReturnType<typeof calculatePayroll>) => ({
  an: [r.rvAN, r.kvAN, r.pvAN, r.avAN], ag: [r.rvAG, r.kvAG, r.pvAG, r.avAG],
})
const ohneUmlagen = (w: string[]) => w.filter(x => !/U1-Satz|U2-Satz/.test(x))

describe('Worauf die Zahlen stehen — 2026', () => {
  it('Geringfügigkeitsgrenze 603 €, Obergrenze 2.000 €', () => {
    expect([G, J.uebergangsbereichObergrenze]).toEqual([603, 2000])
  })
})

describe('Minijob mit Einmalzahlung — 550 € im Monat, 300 € Weihnachtsgeld', () => {
  const mini = { ...basis, monthlyWage: 550, beschaeftigungsart: 'minijob', pauschalsteuer: true }
  const ohne = calculatePayroll(mini)
  const mit = calculatePayroll({ ...mini, sonstigeBezuege: 300, bisherBeitragspflichtig: 5500 })

  it('der Arbeitnehmer zahlt 3,6 % zur Rente aus dem GANZEN Betrag — 30,60 € — und sonst nichts', () => {
    expect(zweige(mit).an).toEqual([30.6, 0, 0, 0])
    expect(mit.svTotal).toBe(30.6)
    expect(mit.netto).toBe(819.4)
    // So stand es da: 47,70 € Rente, 26,25 € Kranken, 5,40 € Pflege, 3,90 € Arbeitslosen — 83,25 €.
    expect(mit.svTotal).not.toBe(83.25)
  })

  it('der Arbeitgeber zahlt die Pauschalen aus dem ganzen Betrag: 15 % = 127,50 € zur Rente, 13 % = 110,50 € zur Krankenversicherung — und 2 % Pauschsteuer = 17,00 €', () => {
    expect(zweige(mit).ag).toEqual([127.5, 110.5, 0, 0])
    expect(mit.pauschsteuerAG).toBe(17)
    expect(mit.lohnsteuerMonthly).toBe(0)
  })

  it('was auf die Einmalzahlung entfällt, ist der Unterschied zum Monat ohne sie: 10,80 € beim Arbeitnehmer, 84,00 € beim Arbeitgeber', () => {
    expect(zweige(ohne).an).toEqual([19.8, 0, 0, 0])
    expect(zweige(ohne).ag).toEqual([82.5, 71.5, 0, 0])
    expect(mit.svANSonstige).toBe(10.8)
    expect(mit.svAGSonstige).toBe(84)
  })

  it('mit Befreiung von der Rentenpflicht wird dem Arbeitnehmer NICHTS abgezogen — auch nicht auf das Weihnachtsgeld', () => {
    const befreit = calculatePayroll({ ...mini, rvBefreiung: true, sonstigeBezuege: 300, bisherBeitragspflichtig: 5500 })
    expect(zweige(befreit).an).toEqual([0, 0, 0, 0])
    expect(befreit.netto).toBe(850)
    expect(zweige(befreit).ag).toEqual([127.5, 110.5, 0, 0])
  })

  it('privat versichert: keine Pauschale zur Krankenversicherung — auch nicht auf das Weihnachtsgeld', () => {
    const pkv = calculatePayroll({ ...mini, insuranceType: 'PKV', sonstigeBezuege: 300, bisherBeitragspflichtig: 5500 })
    expect(zweige(pkv).ag).toEqual([127.5, 0, 0, 0])
    expect(zweige(pkv).an).toEqual([30.6, 0, 0, 0])
  })

  it('die Jahresgrenze des Regelfalls spielt hier nicht mit: keine Angabe dazu, keine Warnung dazu', () => {
    expect(mit.einmalzahlungJahresgrenze).toBeNull()
    expect(mit.warnings.some(w => /Jahres-Beitragsbemessungsgrenze/.test(w))).toBe(false)
    expect(mit.beschaeftigungsart).toBe('minijob')
  })

  it('GEGENPROBE: Im Regelfall läuft dieselbe Einmalzahlung weiter durch die Jahresgrenze', () => {
    const regel = calculatePayroll({ ...basis, monthlyWage: 3000, sonstigeBezuege: 300, bisherBeitragspflichtig: 30000 })
    expect(regel.einmalzahlungJahresgrenze).not.toBeNull()
    expect(regel.kvAN).toBeGreaterThan(0)
  })

  it('eine beitragsfreie Abfindung bleibt beitragsfrei — und zur Pauschsteuer wird gesagt, was NICHT entschieden ist', () => {
    const r = calculatePayroll({ ...mini, sonstigeBezuege: 2000, sonstigeBezuegeBeitragsfrei: 2000 })
    expect(zweige(r).an).toEqual([19.8, 0, 0, 0])
    expect(zweige(r).ag).toEqual([82.5, 71.5, 0, 0])
    expect(r.pauschsteuerAG).toBe(11)
    expect(r.warnings.some(w => w.startsWith('Beitragsfreie Einmalzahlung im Minijob (2.000,00 €)') && /NICHT entschieden/.test(w))).toBe(true)
  })
})

describe('Minijob OHNE gewählte Pauschsteuer', () => {
  const mini = { ...basis, monthlyWage: 550, beschaeftigungsart: 'minijob', taxClass: 6 as const }

  it('es gibt keine: 0,00 € beim Arbeitgeber, die Lohnsteuer nach den Steuermerkmalen beim Arbeitnehmer', () => {
    const r = calculatePayroll({ ...mini, pauschalsteuer: false })
    expect(r.pauschsteuerAG).toBe(0)
    expect(r.lohnsteuerMonthly).toBeGreaterThan(0)
    expect(r.warnings.some(w => /Minijob mit Pauschsteuer/.test(w))).toBe(false)
    // So stand es da: Lohnsteuer einbehalten UND 11,00 € Pauschsteuer gebucht.
    const mitHaken = calculatePayroll({ ...mini, pauschalsteuer: true })
    expect(mitHaken.pauschsteuerAG).toBe(11)
    expect(mitHaken.lohnsteuerMonthly).toBe(0)
    expect(Math.round((mitHaken.totalAgCost - r.totalAgCost) * 100)).toBe(1100)
  })

  it('auch ohne Angabe (der Haken ist anfangs nicht gesetzt) gibt es keine', () => {
    expect(calculatePayroll(mini).pauschsteuerAG).toBe(0)
    expect(calculatePayroll({ ...mini, pauschalsteuer: null as unknown as undefined }).pauschsteuerAG).toBe(0)
  })

  it('an der Abrechnung steht, was daraus folgt und wo man es ändert — mit dem Haken steht dieser Satz nicht da', () => {
    const satz = /^Minijob ohne Pauschsteuer: Besteuert wird nach den Steuermerkmalen \(ELStAM\); der Lohn wird bescheinigt und gehört in die Steuererklärung\./
    expect(calculatePayroll(mini).warnings.filter(w => satz.test(w))).toHaveLength(1)
    expect(calculatePayroll({ ...mini, pauschalsteuer: true }).warnings.some(w => satz.test(w))).toBe(false)
    // … und nur beim Minijob: Im Regelfall und im Übergangsbereich gibt es die Wahl nicht.
    expect(calculatePayroll({ ...basis, monthlyWage: 1200 }).warnings.some(w => satz.test(w))).toBe(false)
    expect(calculatePayroll({ ...basis, monthlyWage: 3000 }).warnings.some(w => satz.test(w))).toBe(false)
  })
})

describe('Kurzfristige Beschäftigung mit Einmalzahlung — 1.500 € und 400 € Prämie', () => {
  it('beitragsfrei in allen Zweigen, auch die Prämie — vorher je 84,60 € Beiträge neben dem Satz „beitragsfrei in allen Zweigen"', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 1500, beschaeftigungsart: 'kurzfristig', sonstigeBezuege: 400 })
    expect(zweige(r).an).toEqual([0, 0, 0, 0])
    expect(zweige(r).ag).toEqual([0, 0, 0, 0])
    expect(r.svANSonstige).toBe(0)
    expect(r.svAGSonstige).toBe(0)
    expect(r.warnings.some(w => /beitragsfrei in allen Zweigen/.test(w))).toBe(true)
  })
})

describe('Übergangsbereich mit Einmalzahlung — die Formel auf laufendes Entgelt und Einmalzahlung ZUSAMMEN', () => {
  /*
   * Rundschreiben vom 20.12.2022, Beispiel 26: 900 € im Monat, 300 € im November — „Die Beiträge … werden unter
   * Berücksichtigung der Einmalzahlung aus der BE GSV-Beitrag (ermittelt aus 1.200,00 €) berechnet."
   * Die Werte für 2026 (Deutsche Rentenversicherung): 1.200 € → 1.083,25 € / 854,69 €.
   */
  it('Beispiel 26 mit den Werten von 2026: 900 € + 300 € — die beitragspflichtige Einnahme wird aus 1.200 € ermittelt: 1.083,25 €, für den Arbeitnehmer 854,69 €', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 900, sonstigeBezuege: 300, bisherBeitragspflichtig: 9000 })
    expect(r.beschaeftigungsart).toBe('uebergangsbereich')
    expect(ohneUmlagen(r.warnings)).toContain(
      'Übergangsbereich: Beiträge auf 1.083,25 € statt auf 1.200,00 €; der Arbeitnehmeranteil bemisst sich nach 854,69 €.')
    // Rente: 2 × (1.083,25 × 9,3 %) = 2 × 100,74 = 201,48; Arbeitnehmer 854,69 × 9,3 % = 79,49; Arbeitgeber der Rest.
    expect([r.rvAN, r.rvAG]).toEqual([79.49, 121.99])
    // … und in jedem Zweig dasselbe wie 1.200 € laufendes Entgelt.
    const laufend = calculatePayroll({ ...basis, monthlyWage: 1200 })
    expect(zweige(r)).toEqual(zweige(laufend))
  })

  /*
   * TK-Beratungsblatt (2026), Beispiel 7: 1.000 € — 854,06 € / 568,36 €; kinderlos, Zusatzbeitrag 2,69 %.
   *   Krankenversicherung 124,70 € (Arbeitgeber 83,21 · Arbeitnehmer 41,49), Zusatzbeitrag 22,98 € (15,34 · 7,64),
   *   Pflege 30,74 € (20,51 · 10,23) und der Zuschlag 5,12 € beim Arbeitnehmer, Rente 158,86 € (106,00 · 52,86),
   *   Arbeitslosen 22,20 € (14,81 · 7,39). Zusammen 364,60 € — Arbeitgeber 239,87 €, Arbeitnehmer 124,73 €.
   */
  it('700 € + 300 € Einmalzahlung sind 1.000 € — und ergeben auf den Cent das durchgerechnete Beispiel der TK', () => {
    const r = calculatePayroll({
      ...basis, monthlyWage: 700, sonstigeBezuege: 300, bisherBeitragspflichtig: 7000,
      hasChildren: false, childrenUnder25: 0, zusatzbeitragPercent: 2.69,
    })
    expect(zweige(r).an).toEqual([52.86, 41.49 + 7.64, 10.23 + 5.12, 7.39].map(x => Math.round(x * 100) / 100))
    expect(zweige(r).ag).toEqual([106, 83.21 + 15.34, 20.51, 14.81].map(x => Math.round(x * 100) / 100))
    expect(r.svTotal).toBe(124.73)
    expect(Math.round((r.rvAG + r.kvAG + r.pvAG + r.avAG) * 100)).toBe(23987)
  })

  it('so stand es da: die Formel auf 1.200 € und DANEBEN der Regelbeitrag auf 600 € — 307,66 € statt 362,45 € beim Arbeitnehmer', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 1200, sonstigeBezuege: 600, bisherBeitragspflichtig: 12000 })
    expect(r.svTotal).toBe(362.45)
    expect(r.svTotal).not.toBe(307.66)
    // 1.800 € → 1.770,81 € / 1.713,67 € (Tabelle der Rentenversicherung)
    expect(ohneUmlagen(r.warnings)).toContain(
      'Übergangsbereich: Beiträge auf 1.770,81 € statt auf 1.800,00 €; der Arbeitnehmeranteil bemisst sich nach 1.713,67 €.')
    expect(ohneUmlagen(r.warnings)).toContain(
      'Einmalzahlung im Übergangsbereich: Die Formel ist auf laufendes Entgelt und Einmalzahlung zusammen angewandt (1.800,00 €).')
    expect(Math.round((r.rvAG + r.kvAG + r.pvAG + r.avAG) * 100)).toBe(38661)
  })

  it('was auf die Einmalzahlung entfällt: der Unterschied zum Monat ohne sie, beim Arbeitnehmer wie beim Arbeitgeber', () => {
    const ohne = calculatePayroll({ ...basis, monthlyWage: 1200 })
    const mit = calculatePayroll({ ...basis, monthlyWage: 1200, sonstigeBezuege: 600, bisherBeitragspflichtig: 12000 })
    const cent = (n: number) => Math.round(n * 100)
    expect(cent(mit.svANSonstige)).toBe(cent(mit.svTotal) - cent(ohne.svTotal))
    expect(cent(mit.svANSonstige)).toBe(36245 - 18076)
    expect(cent(mit.svAGSonstige)).toBe(cent(mit.rvAG + mit.kvAG + mit.pvAG + mit.avAG) - cent(ohne.rvAG + ohne.kvAG + ohne.pvAG + ohne.avAG))
  })
})

describe('Übergangsbereich — die Einmalzahlung hebt den Monat ÜBER die Obergrenze', () => {
  /*
   * Rundschreiben, Ziffer 4.3.3.3: „In den Monaten des Überschreitens der oberen Entgeltgrenze … sind die Beiträge
   * nach den allgemeinen Regelungen zu berechnen." Beispiel 27: 1.900 € + 300 € Weihnachtsgeld — „werden die
   * Beiträge … aus dem tatsächlichen Arbeitsentgelt in Höhe von 2.200,00 € berechnet."
   */
  it('Beispiel 27: 1.900 € + 300 € = 2.200 € — Beiträge aus dem tatsächlichen Entgelt, je zur Hälfte', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 1900, sonstigeBezuege: 300, bisherBeitragspflichtig: 19000 })
    expect(r.beschaeftigungsart).toBe('uebergangsbereich')
    // 2.200 €: Rente 9,3 % = 204,60 · Kranken 7,3 % + 1,45 % = 160,60 + 31,90 · Pflege 1,8 % = 39,60 · Arbeitslosen 1,3 % = 28,60
    expect(zweige(r).an).toEqual([204.6, 192.5, 39.6, 28.6])
    expect(zweige(r).ag).toEqual([204.6, 192.5, 39.6, 28.6])
    expect(ohneUmlagen(r.warnings).some(w => w.startsWith('Einmalzahlung im Übergangsbereich: Mit ihr liegt das Entgelt dieses Monats bei 2.200,00 € — über 2.000,00 €.'))).toBe(true)
    expect(r.warnings.some(w => /Beiträge auf .* statt auf/.test(w))).toBe(false)
  })

  it('in DIESEM Monat steht nicht da, der Arbeitnehmeranteil sei vermindert — im Monat ohne die Einmalzahlung schon', () => {
    const satz = 'Das Entgelt liegt im Übergangsbereich (603 € bis 2.000 €). Der Arbeitnehmeranteil ist deshalb vermindert (§20 Abs.2a SGB IV).'
    const mit = calculatePayroll({ ...basis, monthlyWage: 1900, sonstigeBezuege: 300, bisherBeitragspflichtig: 19000 })
    expect(mit.warnings).not.toContain(satz)
    expect(calculatePayroll({ ...basis, monthlyWage: 1900 }).warnings).toContain(satz)
    // … und bleibt die Einmalzahlung unter der Obergrenze, gilt die Ermäßigung, und der Satz steht da.
    expect(calculatePayroll({ ...basis, monthlyWage: 1200, sonstigeBezuege: 600 }).warnings).toContain(satz)
  })

  it('ein VEREINBARTER Minijob über der Grenze behält seinen Hinweis auch in so einem Monat — er sagt etwas anderes', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 1900, beschaeftigungsart: 'minijob', sonstigeBezuege: 300 })
    expect(r.beschaeftigungsart).toBe('uebergangsbereich')
    expect(r.warnings.some(w => w.startsWith('Das Entgelt liegt mit 1.900,00 € über der Geringfügigkeitsgrenze von 603 €. Gerechnet wurde daher nicht als Minijob.'))).toBe(true)
  })

  it('so stand es da: 1.500 € + 1.000 € — 483,11 € beim Arbeitnehmer; richtig sind je 528,75 €', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 1500, sonstigeBezuege: 1000, bisherBeitragspflichtig: 15000 })
    expect(r.svTotal).toBe(528.75)
    expect(Math.round((r.rvAG + r.kvAG + r.pvAG + r.avAG) * 100)).toBe(52875)
  })

  it('„allgemeine Regeln" heißt auch: mit der Jahresgrenze. 1.500 € + 5.000 € im JANUAR — in der Krankenversicherung sind nur 4.312,50 € der Einmalzahlung beitragspflichtig', () => {
    const r = calculatePayroll({
      ...basis, monat: 1, monthlyWage: 1500, sonstigeBezuege: 5000,
      bisherBeitragspflichtigRv: 0, bisherBeitragspflichtigKv: 0, bisherSvTageRv: 0, bisherSvTageKv: 0,
    })
    // Jahresgrenze bis Ende Januar: 5.812,50 €; laufend 1.500 € — es bleiben 4.312,50 €.
    expect(r.einmalzahlungJahresgrenze?.pflichtigKv).toBe(4312.5)
    expect(r.einmalzahlungJahresgrenze?.pflichtigRv).toBe(5000)
    // Kranken: 5.812,50 × 7,3 % = 424,31 + 5.812,50 × 1,45 % = 84,28
    expect(r.kvAN).toBe(508.59)
    // Rente aus dem Ganzen: 6.500 × 9,3 %
    expect(r.rvAN).toBe(604.5)
  })

  it('GENAU an der Obergrenze — 1.500 € + 500 € = 2.000 € — gilt noch die Formel, und sie ergibt dasselbe wie die allgemeinen Regeln: kein Sprung', () => {
    const an = calculatePayroll({ ...basis, monthlyWage: 1500, sonstigeBezuege: 500, bisherBeitragspflichtig: 15000 })
    expect(ohneUmlagen(an.warnings)).toContain(
      'Übergangsbereich: Beiträge auf 2.000,00 € statt auf 2.000,00 €; der Arbeitnehmeranteil bemisst sich nach 2.000,00 €.')
    // 2.000 €: Rente 186,00 · Kranken 146,00 + 29,00 · Pflege 36,00 · Arbeitslosen 26,00
    expect(zweige(an).an).toEqual([186, 175, 36, 26])
    expect(zweige(an).ag).toEqual([186, 175, 36, 26])
  })
})

describe('Was das Programm dazu SAGT — ob die Art durch die Zahlung eine andere wird, entscheidet ein Mensch', () => {
  const sage = (art: 'minijob' | 'uebergangsbereich' | 'kurzfristig' | 'regulaer', laufend: number, einmal: number, mehr = {}) =>
    einmalzahlungInSonderform({
      art, jahr: J, laufend, einmal, beitragsfrei: 0, regelmaessig: laufend,
      ueberDerObergrenze: art === 'uebergangsbereich' && laufend + einmal > 2000, pauschalsteuer: true, ...mehr,
    })

  it('Minijob-Zentrale, Beispiel 1: 600 € im Monat und 600 € zugesichertes Weihnachtsgeld sind 650 € im Schnitt — über der Grenze, „von Beginn an kein Minijob"', () => {
    const h = sage('minijob', 600, 600)
    expect(h).toHaveLength(2)
    expect(h[0]).toMatch(/^Einmalzahlung im Minijob: Laufendes Entgelt und Einmalzahlung sind zusammen als Minijob verbeitragt \(1\.200,00 €\)/)
    expect(h[1]).toContain('(12 × 600,00 € + 600,00 €) ÷ 12 = 650,00 € — ÜBER der Geringfügigkeitsgrenze von 603 €')
    expect(h[1]).toContain('von Beginn an KEIN Minijob')
    expect(h[1]).toContain('solange der Monat 1.206,00 € nicht übersteigt')
    expect(h[1]).toContain('gerechnet wurde als Minijob')
  })

  it('Minijob-Zentrale, Beispiel 2: 550 € im Monat und 600 € Weihnachtsgeld sind 600 € im Schnitt — die Grenze wird eingehalten', () => {
    const h = sage('minijob', 550, 600)
    expect(h).toHaveLength(2)
    expect(h[1]).toContain('Als regelmäßiger Verdienst gerechnet bleibt es darunter: (12 × 550,00 € + 600,00 €) ÷ 12 = 600,00 €')
    expect(h[1]).not.toMatch(/KEIN Minijob/)
  })

  it('bleibt auch der Monat selbst unter der Grenze, gibt es dazu nichts zu sagen — 300 € im Monat und 200 € Prämie', () => {
    expect(sage('minijob', 300, 200)).toHaveLength(1)
  })

  it('GENAU an der Grenze ist es noch ein Minijob: 553 € im Monat und 600 € sind 603,00 € im Schnitt — „bleibt darunter", nicht „KEIN Minijob"', () => {
    const h = sage('minijob', 553, 600)
    expect(h[1]).toContain('(12 × 553,00 € + 600,00 €) ÷ 12 = 603,00 €')
    expect(h[1]).not.toMatch(/KEIN Minijob/)
    // … ein Euro mehr im Jahr, und es ist darüber: 553 € und 612 € sind 604,00 €.
    expect(sage('minijob', 553, 612)[1]).toContain('= 604,00 € — ÜBER der Geringfügigkeitsgrenze von 603 €')
  })

  it('TK, Beispiel 1: 1.900 € im Monat und 2.200 € Weihnachtsgeld sind 2.083,33 € im Schnitt — kein Übergangsbereich, in KEINEM Monat', () => {
    const h = sage('uebergangsbereich', 1900, 2200)
    expect(h).toHaveLength(2)
    expect(h[0]).toMatch(/^Einmalzahlung im Übergangsbereich: Mit ihr liegt das Entgelt dieses Monats bei 4\.100,00 € — über 2\.000,00 €/)
    expect(h[1]).toContain('(12 × 1.900,00 € + 2.200,00 €) ÷ 12 = 2.083,33 € — über 2.000,00 €')
    expect(h[1]).toContain('in KEINEM Monat im Übergangsbereich')
  })

  it('Rundschreiben, Beispiel 27: 1.900 € und 300 € sind 1.925 € im Schnitt — es bleibt der Übergangsbereich, nur dieser Monat nicht', () => {
    const h = sage('uebergangsbereich', 1900, 300)
    expect(h).toHaveLength(1)
    expect(h[0]).toContain('Für diesen Monat gelten die allgemeinen Regeln')
  })

  it('GENAU an der Obergrenze bleibt es der Übergangsbereich: 1.900 € und 1.200 € sind 2.000,00 € im Schnitt — kein Satz dazu; mit 1.212 € sind es 2.001,00 €', () => {
    expect(sage('uebergangsbereich', 1900, 1200)).toHaveLength(1)
    expect(sage('uebergangsbereich', 1900, 1212)[1]).toContain('(12 × 1.900,00 € + 1.212,00 €) ÷ 12 = 2.001,00 € — über 2.000,00 €')
  })

  it('im Regelfall und in der kurzfristigen Beschäftigung gibt es dazu nichts zu sagen; ohne Einmalzahlung auch nicht', () => {
    expect(sage('regulaer', 3000, 1000)).toEqual([])
    expect(sage('kurzfristig', 1500, 400)).toEqual([])
    expect(sage('minijob', 550, 0)).toEqual([])
    expect(sage('uebergangsbereich', 1200, 0)).toEqual([])
  })

  it('die Abrechnung trägt diese Sätze — beim Minijob mit 600 € und 600 € steht die Warnung an der Abrechnung', () => {
    const r = calculatePayroll({ ...basis, monthlyWage: 600, beschaeftigungsart: 'minijob', pauschalsteuer: true, sonstigeBezuege: 600 })
    expect(r.warnings.some(w => w.includes('= 650,00 € — ÜBER der Geringfügigkeitsgrenze von 603 €'))).toBe(true)
    expect(r.beschaeftigungsart).toBe('minijob')
  })
})

describe('Was der Monat als beitragspflichtig festhält — für eine spätere Einmalzahlung desselben Jahres', () => {
  it('in der Sonderform zählt die Einmalzahlung ganz, wie bisher: 550 € + 300 € sind 850 €; im Übergangsbereich 1.200 € + 600 € sind 1.800 €', () => {
    const mini = calculatePayroll({ ...basis, monthlyWage: 550, beschaeftigungsart: 'minijob', pauschalsteuer: true, sonstigeBezuege: 300 })
    expect([mini.beitragspflichtigRv, mini.beitragspflichtigKv]).toEqual([850, 850])
    const midi = calculatePayroll({ ...basis, monthlyWage: 1200, sonstigeBezuege: 600 })
    expect([midi.beitragspflichtigRv, midi.beitragspflichtigKv]).toEqual([1800, 1800])
  })

  it('über der Obergrenze kommt die Zahl aus der Jahresgrenze: 1.500 € + 5.000 € im Januar — Rente 6.500 €, Kranken 5.812,50 €', () => {
    const r = calculatePayroll({
      ...basis, monat: 1, monthlyWage: 1500, sonstigeBezuege: 5000,
      bisherBeitragspflichtigRv: 0, bisherBeitragspflichtigKv: 0, bisherSvTageRv: 0, bisherSvTageKv: 0,
    })
    expect([r.beitragspflichtigRv, r.beitragspflichtigKv]).toEqual([6500, 5812.5])
  })
})

describe('Die Rechnung der Art — eine Stelle, ein Entgelt', () => {
  it('`beitraegeNachArt` bekommt das Entgelt des MONATS: 850 € im Minijob sind 127,50 € / 110,50 € / 30,60 €', () => {
    const m = beitraegeNachArt({ jahr: 2026, entgelt: 850, art: 'minijob', versicherung: 'GKV', pauschalsteuer: true })!
    expect([m.rvAG, m.kvAG, m.rvAN, m.pauschsteuerAG]).toEqual([127.5, 110.5, 30.6, 17])
  })

  it('Beträge in den Hinweisen stehen in deutscher Schreibweise — „1.083,25 €", nicht „1083.25 €"', () => {
    const m = beitraegeNachArt({ jahr: 2026, entgelt: 1200, art: 'uebergangsbereich', versicherung: 'GKV' })!
    expect(m.hinweise).toContain(
      'Übergangsbereich: Beiträge auf 1.083,25 € statt auf 1.200,00 €; der Arbeitnehmeranteil bemisst sich nach 854,69 €.')
  })
})
