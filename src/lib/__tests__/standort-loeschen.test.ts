import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { Prisma } from '@prisma/client'
import { GEHT_MIT, tabellenAmStandort } from '../standort-loeschen'

/**
 * §404 Wächter zum Löschen eines Standorts (§350).
 *
 * WAS HIER FESTSTEHT — und was nicht
 * Am laufenden Programm prüft `pruefungen/a8-standort-loeschen.mjs`: ein leerer Standort geht, einer mit einem
 * Kind oder einer Beschäftigten nicht, und mit ihm gehen seine Einstellungen. Diese Datei hält fest, was sich
 * dort nicht für jede Tabelle einzeln herstellen lässt: dass die Einteilung „geht mit / hält auf" zum Bauplan
 * der Datenbank passt und dass es nur EINEN Weg gibt, einen Standort zu löschen.
 */
const WURZEL = process.cwd()
const quelle = (pfad: string) => readFileSync(join(WURZEL, pfad), 'utf8')

function dateien(ordner: string, aus: string[] = []): string[] {
  for (const name of readdirSync(ordner)) {
    const p = join(ordner, name)
    if (statSync(p).isDirectory()) dateien(p, aus)
    else if (/\.tsx?$/.test(name) && !p.includes('__tests__')) aus.push(p)
  }
  return aus
}

describe('§404 Welche Tabellen an einem Standort hängen, sagt der Bauplan der Datenbank', () => {
  const alle = tabellenAmStandort()

  it('es sind die Tabellen mit einem Feld `locationId` — und es sind viele (die Liste ist nicht leer gelesen)', () => {
    const erwartet = Prisma.dmmf.datamodel.models.filter(m => m.fields.some(f => f.name === 'locationId')).map(m => m.name)
    expect(alle).toEqual(erwartet)
    expect(alle.length).toBeGreaterThanOrEqual(55)
  })

  it('jeder Name in `GEHT_MIT` ist eine Tabelle, die es gibt und die einen Standort trägt — kein Tippfehler geht still durch', () => {
    for (const t of GEHT_MIT) expect(alle, t).toContain(t)
    expect(new Set(GEHT_MIT).size).toBe(GEHT_MIT.length)
  })

  it('was über Menschen etwas sagt, HÄLT AUF: Konten, Beschäftigte, Zeiten, Abrechnungen, Kinder, das Verbandbuch', () => {
    const haltenAuf = alle.filter(t => !GEHT_MIT.includes(t))
    for (const t of ['User', 'InvitationToken', 'Employee', 'ScheduleEntry', 'TimeLog', 'TimeClockEntry', 'Absence',
      'VacationRequest', 'MonthlyClosing', 'PayrollEntry', 'StoredFile', 'Bewerbung', 'Kind', 'KindVorfall',
      'KindAufenthalt', 'KitaEinwilligungsthema', 'KitaTermin', 'KitaAbstimmung', 'KitaJahresmeldung', 'PlanChange']) {
      expect(haltenAuf, t).toContain(t)
    }
  })

  /*
   * Die Einteilung ist eine Entscheidung. Wer eine Tabelle zu den Einstellungen zählt, lässt ihre Zeilen mit
   * dem Standort verschwinden — das soll niemand nebenbei tun. Darum steht die Liste hier ein zweites Mal.
   */
  it('`GEHT_MIT` ist genau diese Liste — eine Tabelle kommt nur mit Absicht dazu', () => {
    expect([...GEHT_MIT].sort()).toEqual([
      'ChatRaum', 'ClosurePeriod', 'CustomConstraint', 'KitaGeraet', 'KitaStandort', 'KitaTuerschild',
      'LocationOnboarding', 'LocationPlanningRules', 'LocationRuleModelRecord', 'PlanningPolicy',
      'PlanningRuleFeedback', 'PlanningSession', 'PlanningUnit', 'Shift', 'ShiftDemand', 'SurchargeRuleSet',
      'VacationRules', 'WorkflowLearning',
    ])
  })

  it('an die Tabellen, die mitgehen, ist nichts mit einer Verknüpfung gebunden, die das Löschen ABLEHNT', () => {
    // Was per Verknüpfung an ihnen hängt, geht mit ihnen (`Cascade`) — sonst bräche das Löschen mittendrin ab.
    for (const m of Prisma.dmmf.datamodel.models) {
      for (const f of m.fields) {
        if (f.kind !== 'object' || !(f.relationFromFields ?? []).length || !GEHT_MIT.includes(f.type)) continue
        expect(f.relationOnDelete, `${m.name}.${f.name} → ${f.type}`).toBe('Cascade')
      }
    }
  })
})

describe('§404 Es gibt nur EINEN Weg, einen Standort zu löschen', () => {
  it('`location.delete` steht im ganzen Programm an genau ZWEI Stellen — hinter der Frage, was am Standort hängt, und beim Löschen eines ganzen Unternehmens (§412)', () => {
    const treffer = dateien(join(WURZEL, 'src'))
      .filter(p => /\blocation\.(delete|deleteMany)\(/.test(readFileSync(p, 'utf8')))
      .map(p => p.slice(WURZEL.length + 1))
    // Dort gehen die Standorte NACH allem, was auf sie zeigt — und nur die des einen Unternehmens.
    expect(treffer.sort()).toEqual(['src/lib/standort-loeschen.ts', 'src/lib/unternehmen-loeschen.ts'])
  })

  it('gelöscht wird erst NACH dem Zählen, und nur wenn nichts aufhält', () => {
    const q = quelle('src/lib/standort-loeschen.ts')
    const zaehlen = q.indexOf("if (haengt.length > 0) return { ok: false, grund: 'haengt'")
    const loeschen = q.indexOf('await tx.location.delete(')
    expect(zaehlen).toBeGreaterThan(0)
    expect(loeschen).toBeGreaterThan(zaehlen)
  })

  it('die Schnittstelle antwortet mit 409 und nennt, was hängt', () => {
    const q = quelle('src/app/api/locations/[id]/route.ts')
    expect(q).toContain('const ergebnis = await standortLoeschen(params.id)')
    expect(q).toContain("grund: 'haengt',")
    expect(q).toContain('{ status: 409 }')
  })

  it('und die Maske des Betreibers verspricht nicht mehr, dass „alle zugehörigen Daten" gelöscht werden', () => {
    const q = quelle('src/app/okun/customers/page.tsx')
    expect(q).not.toMatch(/<p[^>]*>[^<]*Dieser Standort und alle zugehörigen Daten werden endgültig gelöscht/)
    expect(q).toContain('data-okun="standort-haengt"')
  })
})
