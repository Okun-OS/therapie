import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { betraegeJeArt, summeWieAbrechnung, zuschlagsart } from '@/lib/zuschlagssumme'
import { uebergabeZeile } from '@/lib/lohnuebergabe'
import { kaufmaennisch } from '@/lib/runden'

/**
 * §329 Die Summe der Zuschläge eines Menschen, wie die Abrechnung sie bildet:
 * je Art gerundet, dann zusammengezählt. Der Bildschirm und die Datei für das
 * Lohnbüro benutzen dieselbe Rechnung — hier wird sie von Hand nachgerechnet.
 */
describe('§329 summeWieAbrechnung', () => {
  it('zwei Arten: Die Summe ist die Summe der GERUNDETEN Zeilen — 2,58 + 5,33 = 7,91, nicht 7,92', () => {
    // 31 Minuten Nacht zu 20 € und 25 % = 2,58333 €; 32 Minuten Sonntag zu 20 € und 50 % = 5,33333 €.
    const nacht = (31 / 60) * 20 * 0.25, sonntag = (32 / 60) * 20 * 0.5
    expect(summeWieAbrechnung([{ art: 'night', euros: nacht }, { art: 'sunday', euros: sonntag }])).toBe(7.91)
  })

  it('GEGENPROBE: Erst zusammenzählen, dann runden — die alte Rechnung der Übersicht — ergäbe 7,92', () => {
    const nacht = (31 / 60) * 20 * 0.25, sonntag = (32 / 60) * 20 * 0.5
    expect(kaufmaennisch(nacht + sonntag)).toBe(7.92)
  })

  it('mehrere Regeln EINER Art werden vor dem Runden zusammengezählt — zwei Nachtregeln sind eine Zeile', () => {
    // Zweimal 2,58333 € Nacht: zusammen 5,16667 → 5,17. Einzeln gerundet wären es 2,58 + 2,58 = 5,16.
    const eine = (31 / 60) * 20 * 0.25
    expect(summeWieAbrechnung([{ art: 'night', euros: eine }, { art: 'night', euros: eine }])).toBe(5.17)
    expect(betraegeJeArt([{ art: 'night', euros: eine }, { art: 'night', euros: eine }]).get('night')).toBe(5.17)
  })

  it('ein halber Cent wird aufgerundet — 90 Minuten Nacht zu 22,60 € und 25 % sind 8,48 €', () => {
    expect((90 / 60) * 22.6 * 0.25).toBeCloseTo(8.475, 10)
    expect(summeWieAbrechnung([{ art: 'night', euros: (90 / 60) * 22.6 * 0.25 }])).toBe(8.48)
    // … auch wenn derselbe Betrag aus drei Diensten zu je 30 Minuten entsteht, in beliebiger Reihenfolge.
    const dienst = (30 / 60) * 22.6 * 0.25
    expect(summeWieAbrechnung([{ art: 'night', euros: dienst }, { art: 'night', euros: dienst }, { art: 'night', euros: dienst }])).toBe(8.48)
  })

  it('ohne Zuschläge: null', () => {
    expect(summeWieAbrechnung([])).toBe(0)
    expect(betraegeJeArt([]).size).toBe(0)
  })

  it('die Summe ist dieselbe wie „Zuschläge gesamt" in der Übergabe an das Lohnbüro — für dieselben Beträge', () => {
    const faelle = [
      { nacht: (31 / 60) * 20 * 0.25, sonntag: (32 / 60) * 20 * 0.5, samstag: 0, feiertag: 0 },
      { nacht: (90 / 60) * 22.6 * 0.25, sonntag: 0, samstag: 0, feiertag: 0 },
      { nacht: 12.344, sonntag: 7.774, samstag: 3.334, feiertag: 20.004 },
      { nacht: 12.345, sonntag: 7.775, samstag: 3.335, feiertag: 20.005 },
      { nacht: 237.115, sonntag: 0.005, samstag: 0, feiertag: 0 },
    ]
    for (const f of faelle) {
      const bildschirm = summeWieAbrechnung([
        { art: 'night', euros: f.nacht }, { art: 'sunday', euros: f.sonntag },
        { art: 'saturday', euros: f.samstag }, { art: 'holiday', euros: f.feiertag },
      ])
      // Die Monatsgrundlage trägt die Beträge je Art schon gerundet (`payroll-monat.ts`).
      const datei = uebergabeZeile({ personalnummer: '1', name: 'Prüfung' }, {
        regularHours: 0, overtimeHours: 0, ausfallHours: 0, nightHours: 4, saturdayHours: 2, sundayHours: 2, holidayHours: 1,
        nightSurcharge: kaufmaennisch(f.nacht), saturdaySurcharge: kaufmaennisch(f.samstag),
        sundaySurcharge: kaufmaennisch(f.sonntag), holidaySurcharge: kaufmaennisch(f.feiertag),
        overtimeSurcharge: 0, otherSurcharge: 0, zuschlagsStundenlohn: 20,
      } as never).zuschlaegeGesamt
      expect(bildschirm, JSON.stringify(f)).toBe(datei)
    }
  })
})

describe('§329 zuschlagsart — welche Regel in welcher Zeile der Abrechnung landet', () => {
  it('nach der Art der Regel, und wo die nichts sagt, nach ihrem Namen', () => {
    expect(zuschlagsart('night', 'Zuschlag 1')).toBe('night')
    expect(zuschlagsart('', 'Nachtzuschlag 20–24 Uhr')).toBe('night')
    expect(zuschlagsart('holiday', 'Feiertagszuschlag')).toBe('holiday')
    expect(zuschlagsart('sunday', 'Sonntagszuschlag')).toBe('sunday')
    expect(zuschlagsart('saturday', 'Samstagszuschlag')).toBe('saturday')
    expect(zuschlagsart('custom', 'Überstundenzuschlag')).toBe('overtime')
    expect(zuschlagsart('custom', 'Schmutzzulage')).toBe('other')
  })

  it('ein Feiertag in der Nacht ist Nacht — die Reihenfolge der Abfragen ist die der Abrechnung seit jeher', () => {
    expect(zuschlagsart('', 'Feiertag Nacht')).toBe('night')
    expect(zuschlagsart('', 'Sonntag Feiertag')).toBe('holiday')
  })

  it('es gibt die Zuordnung EINMAL: Die Monatsgrundlagen und die Übersicht holen sie von hier', () => {
    const monat = readFileSync(join(process.cwd(), 'src/lib/payroll-monat.ts'), 'utf8')
    const uebersicht = readFileSync(join(process.cwd(), 'src/app/api/surcharges/route.ts'), 'utf8')
    expect(monat).toContain("import { zuschlagsart } from './zuschlagssumme'")
    expect(monat).not.toMatch(/function kategorie\(/)
    expect(uebersicht).toContain("from '@/lib/zuschlagssumme'")
    expect(uebersicht).toContain('zeile.gesamt = summeWieAbrechnung(')
  })
})

describe('§329 Die Seite zählt nicht mehr selbst', () => {
  const seite = readFileSync(join(process.cwd(), 'src/app/admin/surcharges/page.tsx'), 'utf8')

  it('die Summe eines Menschen ist die, die die Schnittstelle liefert', () => {
    expect(seite).toContain('const summeVon = (row: EmployeeSurchargeRow) => row.gesamt ?? row.byRule.reduce((s, r) => s + r.euros, 0)')
  })

  it('in der Tabelle, in der Datei und in der Fußzeile steht diese Summe — die alte Rechnung steht nur noch im Rückfall', () => {
    expect(seite.split('summeVon(row)').length - 1).toBe(3)
    expect(seite.split('row.byRule.reduce((s, r) => s + r.euros, 0)').length - 1).toBe(1)
    expect(seite).toContain('formatEuros(rows.reduce((s, row) => s + summeVon(row), 0))')
    // Die Fußzeile zählte die Spalten der Regeln zusammen — eine dritte Rechnung neben Zeile und Datei.
    expect(seite).not.toContain('Array.from(ruleColTotals.values()).reduce((s, t) => s + t.euros, 0)')
  })
})

describe('§329 Kein Betrag der Zuschlagskette wird mehr von Hand gerundet', () => {
  it('in den Monatsgrundlagen, der Übergabe, der Aufteilung steuerfrei/pflichtig und der Übersicht steht die EINE Rundung', () => {
    const dateien = ['src/lib/lohnuebergabe.ts', 'src/lib/zuschlag-steuerfrei.ts', 'src/lib/surcharge-engine.ts', 'src/app/api/surcharges/route.ts', 'src/lib/zuschlagssumme.ts']
    for (const pfad of dateien) {
      const quelle = readFileSync(join(process.cwd(), pfad), 'utf8')
      expect(quelle, pfad).toContain('kaufmaennisch')
      expect(quelle.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''), `${pfad}: rundet noch von Hand`).not.toMatch(/Math\.round\([^)]*\*\s*100\)\s*\/\s*100/)
    }
  })

  it('die Zuschlagsbeträge und der Stundenlohn der Monatsgrundlagen gehen durch dieselbe Funktion', () => {
    const monat = readFileSync(join(process.cwd(), 'src/lib/payroll-monat.ts'), 'utf8')
    expect(monat).toContain('g[feld] = kaufmaennisch(g[feld])')
    expect(monat).toContain('const satz = satzRoh != null ? kaufmaennisch(satzRoh) : null')
  })

  it('die Tage eines Monats werden in fester Reihenfolge gelesen', () => {
    const monat = readFileSync(join(process.cwd(), 'src/lib/payroll-monat.ts'), 'utf8')
    expect(monat).toMatch(/clockOut: \{ not: null \} \},[\s\S]{0,400}orderBy: \[\{ date: 'asc' \}, \{ clockIn: 'asc' \}, \{ id: 'asc' \}\]/)
  })

  it('… und in der Übersicht in DERSELBEN — nicht nur nach dem Datum', () => {
    const uebersicht = readFileSync(join(process.cwd(), 'src/app/api/surcharges/route.ts'), 'utf8')
    const abfrage = uebersicht.slice(uebersicht.indexOf('prisma.timeLog.findMany('), uebersicht.indexOf('const employeeIds'))
    expect(abfrage).toContain("orderBy: [{ date: 'asc' }, { clockIn: 'asc' }, { id: 'asc' }],")
    expect(abfrage).not.toContain("orderBy: { date: 'asc' }")
  })
})
