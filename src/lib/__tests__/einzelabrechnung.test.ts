import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { calculatePayroll } from '../payroll-engine'
import { istBetriebssache } from '../lohnhinweise'
import {
  sperrgruende, sperrtext, NICHT_BESCHAEFTIGT, eingabeVonHand, abweichungenVonStammdaten, vonHandText,
  hinweiseVonHand, meldungenVerteilen, ersetztText, OHNE_STAMMDATEN, OHNE_KASSE,
  type StammFuerHand, type Monatslage,
} from '../einzelabrechnung'

/**
 * §342 Die einzelne Abrechnung von Hand.
 *
 * WAS DASTAND
 * Der Einzelweg nahm aus den Lohn-Stammdaten sieben Felder; die Beschäftigungsart war nicht darunter. Gemessen am
 * 09.12.2026 an einem Minijob über 550 € mit Pauschsteuer: von Hand 116,33 € Abzug, im Lohnlauf 19,80 €. Jede
 * Prüfung zum Minijob hatte den Lauf geprüft — keine den zweiten Weg zu derselben Abrechnung.
 *
 * WORAN HIER GEPRÜFT WIRD
 * An den Sätzen des Gesetzes, nicht an Zahlen aus dem Programm: Minijob 3,6 % Eigenanteil zur Rente (19,80 € von
 * 550 €), 15 % und 13 % beim Arbeitgeber, 2 % Pauschsteuer; der Regelfall 9,3 % Rente, 7,3 % + 1,45 % Kranken,
 * 1,8 % Pflege (ein Kind), 1,3 % Arbeitslosen — zusammen die 116,33 €, die vorher herauskamen.
 */

const lage: Monatslage = { jahr: 2026, monat: 11, svTage: 30 }

const minijob: StammFuerHand = {
  lohnart: 'monat', monatsgehalt: 550, steuerklasse: 1, kinderfreibetraege: 0, versicherungsart: 'GKV',
  konfession: 'keine', bundesland: 'Berlin', zusatzbeitrag: 2.9, hatKinder: true, kinderUnter25: 1,
  beschaeftigungsart: 'minijob', pauschalsteuer: true,
}
const fest: StammFuerHand = {
  lohnart: 'monat', monatsgehalt: 3000, steuerklasse: 3, kinderfreibetraege: 1.5, versicherungsart: 'GKV',
  konfession: 'ev', bundesland: 'Sachsen', zusatzbeitrag: 2.9, hatKinder: true, kinderUnter25: 2,
}

describe('Was nur der Lohnlauf rechnen kann — `sperrgruende`', () => {
  const nichts = { einmalzahlung: 0, korrekturen: 0, pfaendungen: 0, altersvorsorge: false, kurzarbeit: false }

  it('nichts davon: Der Weg ist frei', () => {
    expect(sperrgruende(nichts)).toEqual([])
  })

  it('jeder Grund für sich, mit dem, was ihn ausmacht', () => {
    expect(sperrgruende({ ...nichts, einmalzahlung: 1234.5 })).toEqual(['für diesen Monat ist eine Einmalzahlung erfasst (1.234,50 €)'])
    expect(sperrgruende({ ...nichts, korrekturen: 1 })).toEqual(['in diesem Monat wird eine Korrektur aus einem aufgerollten Monat ausgeglichen'])
    expect(sperrgruende({ ...nichts, korrekturen: 3 })).toEqual(['in diesem Monat werden 3 Korrekturen aus aufgerollten Monaten ausgeglichen'])
    expect(sperrgruende({ ...nichts, pfaendungen: 1 })).toEqual(['es läuft eine Lohnpfändung'])
    expect(sperrgruende({ ...nichts, pfaendungen: 2 })).toEqual(['es laufen 2 Lohnpfändungen'])
    expect(sperrgruende({ ...nichts, altersvorsorge: true })).toEqual(['es gibt einen Vertrag zur betrieblichen Altersvorsorge'])
    expect(sperrgruende({ ...nichts, kurzarbeit: true })).toEqual(['für diesen Monat ist Kurzarbeit erfasst'])
  })

  it('alle zusammen, in fester Reihenfolge — dieselbe Lage ergibt immer denselben Satz', () => {
    const alle = sperrgruende({ einmalzahlung: 500, korrekturen: 1, pfaendungen: 1, altersvorsorge: true, kurzarbeit: true })
    expect(alle.map(g => g.split(' ').slice(0, 3).join(' '))).toEqual([
      'für diesen Monat', 'in diesem Monat', 'es läuft eine', 'es gibt einen', 'für diesen Monat',
    ])
    expect(alle).toHaveLength(5)
  })

  it('der Satz der Ablehnung nennt jeden Grund und sagt, welcher Weg ihn berücksichtigt', () => {
    const text = sperrtext(sperrgruende({ ...nichts, pfaendungen: 1, altersvorsorge: true }))
    expect(text).toBe('Diese Abrechnung lässt sich nicht von Hand rechnen: es läuft eine Lohnpfändung; es gibt einen Vertrag zur '
      + 'betrieblichen Altersvorsorge. Das berücksichtigt nur „Abrechnung vorbereiten" — von Hand gerechnet ginge es verloren.')
  })

  it('wer im Monat nicht beschäftigt ist, bekommt einen eigenen Satz', () => {
    expect(NICHT_BESCHAEFTIGT).toContain('nicht beschäftigt')
    expect(NICHT_BESCHAEFTIGT).toContain('keine Abrechnung')
  })
})

describe('Die Eingabe für den Rechenkern — `eingabeVonHand`', () => {
  it('DER FALL: Ein Minijob laut Stammdaten wird als Minijob gerechnet — 19,80 € Abzug, nicht 116,33 €', () => {
    const r = calculatePayroll(eingabeVonHand({ monthlyWage: 550, taxClass: 1, childCount: 0, insuranceType: 'GKV', churchTax: false }, minijob, lage))
    expect(r.beschaeftigungsart).toBe('minijob')
    expect([r.rvAN, r.kvAN, r.pvAN, r.avAN]).toEqual([19.8, 0, 0, 0])
    expect([r.rvAG, r.kvAG]).toEqual([82.5, 71.5])
    expect(r.pauschsteuerAG).toBe(11)
    expect(r.lohnsteuerMonthly).toBe(0)
    expect(r.totalDeductions).toBe(19.8)
    expect(r.netto).toBe(530.2)
  })

  it('GEGENPROBE: Dieselbe Eingabe OHNE die Stammdaten ist der Regelfall — die 116,33 €, die vorher von Hand herauskamen', () => {
    // So rechnete der Weg: Beschäftigungsart und Pauschsteuer kamen nicht an. Zusatzbeitrag und Kinder schon.
    const r = calculatePayroll(eingabeVonHand(
      { monthlyWage: 550, taxClass: 1, childCount: 0, insuranceType: 'GKV', churchTax: false },
      { ...minijob, beschaeftigungsart: undefined, pauschalsteuer: undefined }, lage))
    expect(r.beschaeftigungsart).toBe('regulaer')
    expect([r.rvAN, r.kvAN, r.pvAN, r.avAN]).toEqual([51.15, 48.13, 9.9, 7.15])
    expect(r.rvAN + r.kvAN + r.pvAN + r.avAN).toBeCloseTo(116.33, 2)
    expect(r.pauschsteuerAG).toBe(0)
  })

  it('was die Maske nicht fragt, kommt aus den Stammdaten — jedes Feld', () => {
    const e = eingabeVonHand({}, {
      ...fest, beschaeftigungsart: 'kurzfristig', rvBefreiung: true, pauschalsteuer: false, weiteresEntgelt: 800,
      nebenbeschaeftigung: true, rentenversicherungspflichtig: false, freibetragMonat: 120, hinzurechnungMonat: 30, faktor: 0.9,
    }, lage)
    expect(e).toMatchObject({
      beschaeftigungsart: 'kurzfristig', rvBefreiung: true, pauschalsteuer: false, weiteresEntgelt: 800, nebenbeschaeftigung: true,
      rvExempt: true, freibetragMonat: 120, hinzurechnungMonat: 30, faktor: 0.9,
      zusatzbeitragPercent: 2.9, hasChildren: true, childrenUnder25: 2,
    })
  })

  it('was die Maske LEER lässt, kommt ebenfalls aus den Stammdaten: Lohn, Steuerklasse, Freibeträge, Versicherung, Kirchensteuer, Bundesland', () => {
    const e = eingabeVonHand({ regularHours: 160 }, { ...fest, versicherungsart: 'PKV', pkvBeitrag: 480 }, lage)
    expect(e).toMatchObject({
      monthlyWage: 3000, hourlyWage: undefined, taxClass: 3, childCount: 1.5, insuranceType: 'PKV', pkvMonthly: 480,
      churchTax: true, bundesland: 'Sachsen',
    })
  })

  it('ein leeres Feld ist keine Eingabe — das leere Bundesland, das die Maske immer mitschickt, verdrängt das der Stammdaten nicht', () => {
    // Vorher galt `''` als eingegeben: Eine Person aus Sachsen rechnete ihre Pflegeversicherung wie überall sonst.
    const e = eingabeVonHand({ bundesland: '', taxClass: '', childCount: null, insuranceType: '', pkv: '' }, { ...fest, pkvBeitrag: 480 }, lage)
    expect(e).toMatchObject({ bundesland: 'Sachsen', taxClass: 3, childCount: 1.5, insuranceType: 'GKV', pkvMonthly: 480 })
    expect(eingabeVonHand({ bundesland: '   ' }, fest, lage).bundesland).toBe('Sachsen')
  })

  it('was eingegeben ist, gilt — auch gegen die Stammdaten', () => {
    const e = eingabeVonHand(
      { monthlyWage: 3400, taxClass: 1, childCount: 0, insuranceType: 'PKV', pkv: 510, churchTax: false, bundesland: 'BY' }, fest, lage)
    expect(e).toMatchObject({
      monthlyWage: 3400, taxClass: 1, childCount: 0, insuranceType: 'PKV', pkvMonthly: 510, churchTax: false, bundesland: 'BY',
    })
  })

  it('der Lohn: Nennt die Maske einen, gilt GENAU der — ein eingegebener Stundenlohn steht nicht neben dem Monatsgehalt der Stammdaten', () => {
    const e = eingabeVonHand({ hourlyWage: 18.5, regularHours: 40 }, fest, lage)
    expect([e.hourlyWage, e.monthlyWage]).toEqual([18.5, undefined])
    const stunde = eingabeVonHand({ regularHours: 40 }, { ...fest, lohnart: 'stunde', stundenlohn: 16, monatsgehalt: 3000 }, lage)
    expect([stunde.hourlyWage, stunde.monthlyWage]).toEqual([16, undefined])
  })

  it('eine Steuerklasse, die es nicht gibt, ist keine Eingabe; Kirchensteuer zählt nur als Ja oder Nein', () => {
    expect(eingabeVonHand({ taxClass: 9 }, fest, lage).taxClass).toBe(3)
    expect(eingabeVonHand({ taxClass: '5' }, fest, lage).taxClass).toBe(5)
    expect(eingabeVonHand({ churchTax: 'ja' }, fest, lage).churchTax).toBe(true)
    expect(eingabeVonHand({ churchTax: false }, fest, lage).churchTax).toBe(false)
    expect(eingabeVonHand({}, { ...fest, konfession: 'keine' }, lage).churchTax).toBe(false)
    expect(eingabeVonHand({}, { ...fest, konfession: null }, lage).churchTax).toBe(false)
  })

  it('Stunden sind keine Stammdaten: Was nicht eingegeben ist, ist null — und eine negative Zahl auch', () => {
    const e = eingabeVonHand({ regularHours: 151.67, overtimeHours: -3, nightHours: 'abc' }, fest, lage)
    expect([e.regularHours, e.overtimeHours, e.nightHours, e.sundayHours, e.holidayHours, e.saturdayHours, e.vacationDays, e.sickDays])
      .toEqual([151.67, 0, 0, 0, 0, 0, 0, 0])
  })

  it('Zuschläge gibt es nur als eingegebene Beträge — aus Stunden entsteht keiner', () => {
    const ohne = eingabeVonHand({ nightHours: 20, sundayHours: 8 }, fest, lage)
    expect([ohne.nightSurcharge, ohne.sundaySurcharge, ohne.holidaySurcharge, ohne.saturdaySurcharge]).toEqual([undefined, undefined, undefined, undefined])
    expect(calculatePayroll(ohne).surchargesTotal).toBe(0)
    const mit = eingabeVonHand({ nightHours: 20, nightSurcharge: 75 }, fest, lage)
    expect(mit.nightSurcharge).toBe(75)
    expect(calculatePayroll(mit).surchargesTotal).toBe(75)
  })

  it('der Monat kommt mit: Abrechnungsmonat, SV-Tage, die Umlagesätze der Kasse und die Teilnahme an der U1', () => {
    const saetze = { u1: 0.024, u2: 0.0044, u1Erstattung: 0.7, kasse: 'AOK Nordost' }
    const e = eingabeVonHand({}, fest, { jahr: 2026, monat: 3, svTage: 15, umlagesaetze: saetze, umlagepflichtigU1: true })
    expect(e).toMatchObject({ jahr: 2026, monat: 3, svTage: 15, umlagesaetze: saetze, umlagepflichtigU1: true })
    const r = calculatePayroll(e)
    // Teilmonat: das halbe Gehalt — und darauf die Umlagen der Kasse.
    expect(r.brutto).toBe(1500)
    expect([r.umlageU1, r.umlageU2]).toEqual([36, 6.6])
  })

  it('GEGENPROBE: Ohne Umlagesätze — so rechnete der Weg — sind U1 und U2 null, und der Rechenkern meldet es', () => {
    const r = calculatePayroll(eingabeVonHand({}, fest, lage))
    expect([r.umlageU1, r.umlageU2]).toEqual([0, 0])
    expect(r.warnings.filter(w => /U1-Satz|U2-Satz/.test(w))).toHaveLength(2)
  })

  it('„hat Kinder": Die Lohn-Stammdaten gehen vor; sagen sie nichts, gilt die Personalakte', () => {
    expect(eingabeVonHand({}, { ...fest, hatKinder: false }, { ...lage, hatKinderLautAkte: true }).hasChildren).toBe(false)
    expect(eingabeVonHand({}, { ...fest, hatKinder: null }, { ...lage, hatKinderLautAkte: true }).hasChildren).toBe(true)
    expect(eingabeVonHand({}, { ...fest, hatKinder: null }, lage).hasChildren).toBeUndefined()
  })

  it('ohne Stammdaten: Klasse 1, gesetzlich, keine Kirchensteuer, reguläre Beschäftigung — und nur, was eingegeben ist', () => {
    const e = eingabeVonHand({ monthlyWage: 2000 }, null, lage)
    expect(e).toMatchObject({ monthlyWage: 2000, taxClass: 1, childCount: 0, insuranceType: 'GKV', churchTax: false, rvExempt: false })
    expect([e.beschaeftigungsart, e.bundesland, e.pkvMonthly, e.hasChildren]).toEqual([undefined, undefined, undefined, undefined])
    expect(eingabeVonHand({}, undefined, lage).monthlyWage).toBeUndefined()
  })
})

describe('Wo die Eingabe von den Stammdaten abweicht — `abweichungenVonStammdaten`', () => {
  const wie = (maske: Record<string, unknown>, stamm: StammFuerHand | null = fest) =>
    abweichungenVonStammdaten(stamm, eingabeVonHand(maske, stamm, lage))

  it('nichts eingegeben oder dasselbe eingegeben: keine Abweichung', () => {
    expect(wie({})).toEqual([])
    expect(wie({ monthlyWage: 3000, taxClass: 3, childCount: 1.5, insuranceType: 'GKV', churchTax: true, bundesland: 'Sachsen' })).toEqual([])
  })

  it('jede Abweichung als „Eingabe statt Stammdaten"', () => {
    expect(wie({ taxClass: 1 })).toEqual(['Steuerklasse 1 statt 3'])
    expect(wie({ childCount: 0.5 })).toEqual(['Kinderfreibeträge 0,5 statt 1,5'])
    expect(wie({ insuranceType: 'PKV' })).toEqual(['privat versichert statt gesetzlich'])
    expect(wie({ churchTax: false })).toEqual(['ohne Kirchensteuer statt mit'])
    expect(wie({ churchTax: true }, { ...fest, konfession: 'keine' })).toEqual(['mit Kirchensteuer statt ohne'])
    expect(wie({ bundesland: 'Bayern' })).toEqual(['Bundesland Bayern statt Sachsen'])
    expect(wie({ monthlyWage: 3400 })).toEqual(['Monatsgehalt 3.400,00 € statt 3.000,00 €'])
    expect(wie({ hourlyWage: 18.5 })).toEqual(['Stundenlohn 18,50 € statt eines Monatsgehalts von 3.000,00 €'])
    expect(wie({ hourlyWage: 17 }, { ...fest, lohnart: 'stunde', stundenlohn: 16 })).toEqual(['Stundenlohn 17,00 € statt 16,00 €'])
    expect(wie({ monthlyWage: 2800 }, { ...fest, lohnart: 'stunde', stundenlohn: 16 })).toEqual(['Monatsgehalt 2.800,00 € statt eines Stundenlohns von 16,00 €'])
  })

  it('privat versichert mit einem anderen Beitrag: nur der Beitrag weicht ab', () => {
    const privat = { ...fest, versicherungsart: 'PKV', pkvBeitrag: 480 }
    expect(wie({ pkv: 510 }, privat)).toEqual(['Beitrag zur privaten Krankenversicherung 510,00 € statt 480,00 €'])
    expect(wie({}, privat)).toEqual([])
    // Wer von privat auf gesetzlich wechselt, hat EINE Abweichung — nicht noch eine zum Beitrag.
    expect(wie({ insuranceType: 'GKV' }, privat)).toEqual(['gesetzlich versichert statt privat'])
  })

  it('das Kürzel ist dasselbe Land: „BY statt Bayern" ist keine Abweichung — „BY statt Sachsen" schon', () => {
    expect(wie({ bundesland: 'SN' })).toEqual([])
    expect(wie({ bundesland: 'sn' })).toEqual([])
    expect(wie({ bundesland: 'BY' })).toEqual(['Bundesland BY statt Sachsen'])
  })

  it('wo die Stammdaten nichts sagen, gibt es keinen Widerspruch', () => {
    const leer: StammFuerHand = { lohnart: null, steuerklasse: null, kinderfreibetraege: null, versicherungsart: null, konfession: null, bundesland: null }
    expect(wie({ monthlyWage: 2000, taxClass: 5, childCount: 2, insuranceType: 'PKV', churchTax: true, bundesland: 'Hessen' }, leer)).toEqual([])
    expect(wie({ monthlyWage: 2000, taxClass: 5 }, null)).toEqual([])
  })

  it('mehrere Abweichungen stehen in fester Reihenfolge', () => {
    expect(wie({ monthlyWage: 3400, taxClass: 1, churchTax: false })).toEqual([
      'Steuerklasse 1 statt 3', 'ohne Kirchensteuer statt mit', 'Monatsgehalt 3.400,00 € statt 3.000,00 €',
    ])
  })
})

describe('Was an einer von Hand gerechneten Abrechnung steht', () => {
  const eingabe = (maske: Record<string, unknown>, stamm: StammFuerHand | null) => eingabeVonHand(maske, stamm, lage)

  it('der erste Satz: woher die Zahlen stammen, was der Weg nicht rechnet, und was der Lohnlauf mit dem Entwurf tut', () => {
    const text = vonHandText(0)
    expect(text).toContain('aus der Eingabe, nicht aus der Zeiterfassung')
    expect(text).toContain('Zuschläge für Nacht-, Sonntags-, Feiertags- und Samstagsarbeit rechnet dieser Weg nicht')
    expect(text).toContain('Solange diese Abrechnung ein Entwurf ist, rechnet der Lohnlauf sie neu')
  })

  it('sind Zuschläge als Beträge eingegeben, steht DAS da — und nicht, dass keine gerechnet wurden', () => {
    const text = vonHandText(1275.5)
    expect(text).toContain('Die Zuschläge (1.275,50 €) sind als Beträge eingegeben')
    expect(text).not.toContain('rechnet dieser Weg nicht')
  })

  it('mit Stammdaten samt Kasse und ohne Abweichung: genau der eine Satz, in seiner eigenen Art', () => {
    const stamm = { ...fest, krankenkasse: 'AOK Nordost' }
    expect(hinweiseVonHand(stamm, eingabe({}, stamm), 0)).toEqual([{ art: 'vonHand', text: vonHandText(0) }])
  })

  it('eine Abweichung steht als eigener Hinweis darunter', () => {
    const stamm = { ...fest, krankenkasse: 'AOK Nordost' }
    expect(hinweiseVonHand(stamm, eingabe({ taxClass: 1, monthlyWage: 3400 }, stamm), 0)).toEqual([
      { art: 'vonHand', text: vonHandText(0) },
      { art: 'hinweis', text: 'Abweichend von den Lohn-Stammdaten: Steuerklasse 1 statt 3 · Monatsgehalt 3.400,00 € statt 3.000,00 €.' },
    ])
  })

  it('ohne Stammdaten: Es steht da, als was gerechnet wurde — und dass ohne Kasse keine U1 und U2 gerechnet sind', () => {
    expect(hinweiseVonHand(null, eingabe({ monthlyWage: 2000 }, null), 0).map(h => [h.art, h.text])).toEqual([
      ['vonHand', vonHandText(0)], ['hinweis', OHNE_STAMMDATEN], ['hinweis', OHNE_KASSE],
    ])
    expect(OHNE_STAMMDATEN).toContain('reguläre Beschäftigung')
    expect(OHNE_KASSE).toContain('Umlagen U1 und U2')
  })

  it('Stammdaten ohne Krankenkasse: nur der Satz zur Kasse', () => {
    expect(hinweiseVonHand({ ...fest, krankenkasse: '' }, eingabe({}, fest), 0).map(h => h.text)).toEqual([vonHandText(0), OHNE_KASSE])
    expect(hinweiseVonHand(fest, eingabe({}, fest), 0).map(h => h.text)).toEqual([vonHandText(0), OHNE_KASSE])
  })

  it('was der Lohnlauf sagt, wenn er einen solchen Entwurf neu rechnet: mit den Zahlen, die dort standen', () => {
    expect(ersetztText({ brutto: 3400, netto: 2210.47 })).toBe(
      'Diese Abrechnung war von Hand gerechnet (Brutto 3.400,00 €, Netto 2.210,47 €). '
      + 'Der Lohnlauf hat sie neu gerechnet — aus den Lohn-Stammdaten und der Zeiterfassung.')
  })
})

describe('Was der Rechenkern meldet, verteilt — `meldungenVerteilen`', () => {
  const meldungen = [
    'Teilmonat: gerechnet mit 15 von 30 SV-Tagen.',
    'Der U1-Satz der AOK Nordost ist nicht hinterlegt. Es wurde keine U1 gerechnet.',
    'Der U2-Satz der AOK Nordost ist nicht hinterlegt. Es wurde keine U2 gerechnet.',
    'Der Satz der Insolvenzgeldumlage für 2031 (0,15 %) ist aus dem Vorjahr fortgeschrieben.',
  ]

  it('steht die Kasse fest, sind fehlende Sätze eine Sache des Betriebs — der Teilmonat gehört zur Abrechnung', () => {
    expect(meldungenVerteilen(meldungen, istBetriebssache, false)).toEqual({ abrechnung: [meldungen[0]], betrieb: meldungen.slice(1) })
  })

  it('steht an der Person KEINE Kasse, fehlt dem Betrieb kein Satz: U1 und U2 gehen nicht an den Betrieb — die Insolvenzgeldumlage hängt nicht an der Kasse und bleibt', () => {
    expect(meldungenVerteilen(meldungen, istBetriebssache, true)).toEqual({ abrechnung: [meldungen[0]], betrieb: [meldungen[3]] })
  })

  it('an der Abrechnung steht nie, was den Betrieb betrifft — auch nicht, wenn es dort nicht hingeht', () => {
    expect(meldungenVerteilen(meldungen, istBetriebssache, true).abrechnung.some(istBetriebssache)).toBe(false)
  })
})

/**
 * WÄCHTER — am Quelltext.
 *
 * Der Fehler war keiner der Rechnung, sondern einer der Verdrahtung: ein zweiter Weg zum selben Ergebnis, der seine
 * eigene Liste führte — von Feldern der Stammdaten, von gespeicherten Feldern — und in beiden Fällen die kürzere.
 * Der Wächter hält fest, dass es je EINE Liste gibt. Dass der Weg damit richtig rechnet, prüft `d29` am laufenden
 * Programm.
 */
describe('Wächter: Der Einzelweg führt keine eigenen Listen', () => {
  const ohneKommentare = (quelle: string) => quelle.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const lies = (pfad: string) => ohneKommentare(readFileSync(join(process.cwd(), pfad), 'utf8'))
  const einzeln = lies('src/app/api/payroll/route.ts')
  const lauf = lies('src/app/api/payroll/vorbereiten/route.ts')
  const seite = lies('src/app/admin/payroll/page.tsx')
  const post = einzeln.slice(einzeln.indexOf('export async function POST'), einzeln.indexOf('export async function PATCH'))

  it('die Eingabe des Rechenkerns baut `eingabeVonHand` — in der Schnittstelle steht kein Feld der Stammdaten mehr einzeln', () => {
    expect(post).toMatch(/const eingabe = eingabeVonHand\(body, profil, \{/)
    expect(post).not.toMatch(/profil\?\.(zusatzbeitrag|hatKinder|kinderUnter25|freibetragMonat|faktor|beschaeftigungsart|pauschalsteuer|steuerklasse)/)
    expect(post.match(/calculatePayroll\(/g)).toHaveLength(1)
  })

  it('gespeichert wird die Liste des Lohnlaufs (`abrechnungsFelder`) — und jede Spalte der Abrechnung ist genannt', () => {
    expect(post).toMatch(/\.\.\.abrechnungsFelder\(\{/)
    expect(lauf).toMatch(/const gerechnet = abrechnungsFelder\(grundlage, ergebnis\)/)
    // Jede Spalte des Modells steht entweder in der gemeinsamen Liste, in dem, was dieser Weg selbst setzt, oder
    // hier — mit dem Grund, warum sie beim Überschreiben stehen bleiben darf.
    const schema = readFileSync(join(process.cwd(), 'prisma/schema.prisma'), 'utf8')
    const modell = schema.slice(schema.indexOf('model PayrollEntry {'), schema.indexOf('\n}', schema.indexOf('model PayrollEntry {')))
    const spalten = Array.from(modell.matchAll(/^\s{2}([a-zA-Z][a-zA-Z0-9]*)\s+(?:String|Int|Float|Boolean|DateTime)/gm)).map(m => m[1])
    expect(spalten.length).toBeGreaterThan(60)
    const monat = lies('src/lib/payroll-monat.ts')
    const gemeinsam = monat.slice(monat.indexOf('export function abrechnungsFelder'))
    const BLEIBT: Record<string, string> = {
      id: 'Schlüssel', employeeId: 'Schlüssel', year: 'Schlüssel', month: 'Schlüssel',
      createdAt: 'führt die Datenbank', updatedAt: 'führt die Datenbank',
      approvedBy: 'ein Entwurf hat keine Freigabe', approvedAt: 'ein Entwurf hat keine Freigabe',
      notes: 'von einem Menschen geschrieben, nicht gerechnet', zahllaufId: 'ein Entwurf steht in keinem Zahllauf',
    }
    const daten = post.slice(post.indexOf('const daten = {'), post.indexOf('const entry = await prisma.payrollEntry.upsert'))
    const fehlt = spalten.filter(s => !(s in BLEIBT) && !new RegExp(`\\b${s}\\b`).test(daten) && !new RegExp(`\\b${s}:`).test(gemeinsam))
    expect(fehlt).toEqual([])
  })

  it('GEGENPROBE: Der Wächter sieht eine Spalte, die niemand schreibt', () => {
    const daten = post.slice(post.indexOf('const daten = {'), post.indexOf('const entry = await prisma.payrollEntry.upsert'))
    expect(daten).toMatch(/\bkugFiktivEntgelt: 0,/)
    expect(daten.replace(/\bkugFiktivEntgelt: 0,/, '')).not.toMatch(/\bkugFiktivEntgelt\b/)
    for (const feld of ['korrekturNetto: 0', 'pfaendungBetrag: 0', 'bavMinderungSteuer: 0', 'bavMinderungSv: 0', 'bavZuschussAG: 0', 'auszahlungsbetrag: r.netto', 'vonHand: true']) {
      expect(daten, feld).toContain(feld)
    }
  })

  it('abgelehnt wird VOR dem Rechnen, und die Vorschau endet vor dem Speichern', () => {
    const stelle = (text: string) => { const i = post.indexOf(text); expect(i, text).toBeGreaterThan(-1); return i }
    expect(stelle('NICHT_BESCHAEFTIGT')).toBeLessThan(stelle('calculatePayroll('))
    expect(stelle('sperrtext(gruende)')).toBeLessThan(stelle('calculatePayroll('))
    expect(stelle('if (vorschau) {')).toBeGreaterThan(stelle('calculatePayroll('))
    expect(stelle('if (vorschau) {')).toBeLessThan(stelle('prisma.payrollEntry.upsert'))
    expect(stelle('if (vorschau) {')).toBeLessThan(stelle('hinweiseErsetzen('))
  })

  it('die Umlagen fragen beide Wege an derselben Stelle', () => {
    expect(post).toMatch(/const umlagen = await umlageGrundlagen\(customerId, year, month\)/)
    expect(lauf).toMatch(/const umlagen = await umlageGrundlagen\(customerId, year, month\)/)
    expect(lauf).not.toMatch(/betriebsgroesse\(|saetzeFuerMonat\(/)
  })

  it('der Lohnlauf sagt, wenn er einen von Hand gerechneten Entwurf ersetzt — und nimmt das Merkmal zurück', () => {
    expect(lauf).toMatch(/select: \{ id: true, status: true, vonHand: true, brutto: true, netto: true \}/)
    expect(lauf).toMatch(/if \(vorhanden\?\.vonHand\) sage\(m, ersetztText\(vorhanden\)\)/)
    expect(lauf).toMatch(/update: \{[\s\S]{0,400}vonHand: false,\s*\},/)
  })

  it('die Maske rechnet nicht mehr selbst: kein Rechenkern im Browser, und geschlossen wird nur nach einer Zustimmung', () => {
    expect(seite).not.toMatch(/calculatePayroll/)
    expect(seite).toMatch(/body: JSON\.stringify\(\{ \.\.\.werte\(\), vorschau: true \}\)/)
    expect(seite).toMatch(/if \(!res\.ok\) \{\s*setVorschau\(null\)\s*setMeldung\(fehlertext\(antwort, 'Die Abrechnung ließ sich nicht speichern\.'\)\)\s*return\s*\}\s*onGespeichert\(\)/)
    expect(seite).toContain('data-lohn="marke-von-hand"')
  })
})
