import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { Prisma } from '@prisma/client'
import { KENNUNGEN, OHNE_UNTERNEHMEN, UEBER_ANDERE_KENNUNG, einteilung } from '../unternehmen-loeschen'
import { dateienZeilenLoeschen } from '../dateien-loeschen'

/**
 * §412 Wächter zum endgültigen Löschen eines Unternehmens (§405) und zum Löschen von Dateien (§411).
 *
 * Am laufenden Programm prüft `pruefungen/a90-unternehmen-loeschen.mjs`: ein Unternehmen mit einer Zeile in
 * jeder Tabelle wird gelöscht, nichts bleibt, und beim Nachbarn fehlt nichts. Hier steht, was dort nicht
 * herzustellen ist: dass JEDE Tabelle des Bauplans eingeteilt ist (auch die von morgen), und dass es je nur
 * einen Weg gibt, ein Unternehmen oder eine Datei zu löschen.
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
const wo = (muster: RegExp) => dateien(join(WURZEL, 'src')).filter(p => muster.test(readFileSync(p, 'utf8'))).map(p => p.slice(WURZEL.length + 1))
const MODELLE = Prisma.dmmf.datamodel.models.map(m => m.name)

describe('§412 Jede Tabelle des Bauplans ist eingeteilt', () => {
  const e = einteilung()

  it('keine ist „unbekannt" — eine neue Tabelle muss eine Kennung tragen oder mit Grund in einer der Listen stehen', () => {
    expect(Object.entries(e).filter(([, art]) => art === 'unbekannt').map(([name]) => name)).toEqual([])
    expect(Object.keys(e).sort()).toEqual([...MODELLE].sort())
  })

  it('die vier Kennungen: Unternehmen, Standort, Person, Konto', () => {
    expect([...KENNUNGEN]).toEqual(['customerId', 'locationId', 'employeeId', 'userId'])
  })

  it('was keinem Unternehmen gehört, ist GENAU diese Liste — jede Tabelle darin gibt es, und jede hat einen Grund', () => {
    expect(Object.keys(OHNE_UNTERNEHMEN).sort()).toEqual([
      'AdminAuditLog', 'Behebung', 'Customer', 'Kontaktanfrage', 'LevelBonusConfig', 'ObjektRest', 'PlatformInvitation',
      'SupportAccessLogEntry', 'TaskType', 'TestAccount', 'UmlageKatalog',
    ])
    for (const [name, grund] of Object.entries(OHNE_UNTERNEHMEN)) {
      expect(MODELLE, name).toContain(name)
      expect(grund.length, name).toBeGreaterThan(15)
    }
  })

  it('keine dieser Tabellen trägt eine der vier Kennungen — sonst gehörte sie doch einem Unternehmen', () => {
    for (const m of Prisma.dmmf.datamodel.models.filter(x => x.name in OHNE_UNTERNEHMEN)) {
      expect(m.fields.filter(f => (KENNUNGEN as readonly string[]).includes(f.name)).map(f => f.name), m.name).toEqual([])
    }
  })

  it('über eine andere Kennung hängen GENAU diese fünf', () => {
    expect(Object.keys(UEBER_ANDERE_KENNUNG).sort()).toEqual(['Anmeldeversuch', 'BewerbungEreignis', 'KindBetreuungszeit', 'KindGruppe', 'PasswordResetToken'])
    for (const name of Object.keys(UEBER_ANDERE_KENNUNG)) expect(e[name], name).toBe('andere_kennung')
  })

  it('was nur per Verknüpfung hängt, geht mit seiner Tabelle (`Cascade`) — das sind diese drei', () => {
    expect(Object.entries(e).filter(([, art]) => art === 'haengt_an').map(([name]) => name).sort())
      .toEqual(['PlanningIteration', 'SupportTicketMessage', 'SurchargeRule'])
  })
})

describe('§412 Die Sicherungen stehen im Quelltext', () => {
  const q = quelle('src/lib/unternehmen-loeschen.ts')

  it('ohne Kennung des Unternehmens geschieht nichts — eine leere Bedingung hieße: alles', () => {
    expect(q).toContain("if (typeof customerId !== 'string' || customerId.trim().length < 3) {")
    expect(q).toContain('const oder = KENNUNGEN.filter(k => hatFeld(modell, k) && liste[k].length > 0)')
    expect(q).toContain('return oder.length > 0 ? { OR: oder } : null')
    expect(q).toMatch(/const wo = bedingung\(m\)\s*\n\s*if \(!wo\) continue/)
  })

  it('ein Konto des Betreibers geht nie — beim Suchen nicht und beim Löschen nicht', () => {
    expect(q.match(/role: \{ not: 'okun' \}/g)?.length).toBe(2)
    // … es bleibt, zeigt aber nicht länger auf das gelöschte Unternehmen.
    expect(q).toMatch(/where: \{ role: 'okun', OR: \[\{ customerId \}[\s\S]{0,200}data: \{ customerId: null, customerName: null, locationId: null, employeeId: null \}/)
  })

  it('die Zeile des Unternehmens geht ZULETZT, nach Konten, Personen und Standorten', () => {
    const reihe = ['prisma.user.deleteMany(', 'prisma.employee.deleteMany(', 'prisma.location.deleteMany(', 'prisma.customer.deleteMany('].map(x => q.indexOf(x))
    expect(reihe.every(i => i > 0)).toBe(true)
    expect([...reihe].sort((a, b) => a - b)).toEqual(reihe)
    expect(q.indexOf('kitaDatenEntfernen(customerId)')).toBeLessThan(reihe[0])
  })

  it('es gibt nur EINEN Weg, ein Unternehmen zu löschen', () => {
    expect(wo(/\bcustomer\.(delete|deleteMany)\(/)).toEqual(['src/lib/unternehmen-loeschen.ts'])
  })

  it('die Schnittstelle vergleicht den eingegebenen Namen selbst — nicht nur die Maske', () => {
    const r = quelle('src/app/api/customers/[id]/route.ts')
    expect(r).toContain('if (String(confirmName).trim() !== kunde.name.trim()) {')
    expect(r.indexOf('String(confirmName).trim() !== kunde.name.trim()')).toBeLessThan(r.indexOf('unternehmenRestlosLoeschen(params.id)'))
    expect(r).toContain("action: 'DELETE_CUSTOMER',")
  })
})

describe('§412 Eine Datei löschen heißt: die Zeile UND den Inhalt (§411)', () => {
  /** Eine Datenbank-Attrappe, die mitschreibt, was in welcher Reihenfolge geschieht. */
  function attrappe(zeilen: { id: string; treiber: string; objektSchluessel: string | null }[]) {
    const ablauf: string[] = []
    const db = {
      storedFile: {
        findMany: async () => zeilen,
        deleteMany: async (a: { where: { id: { in: string[] } } }) => { ablauf.push(`zeilen:${a.where.id.in.join(',')}`); return { count: a.where.id.in.length } },
      },
      objektRest: {
        createMany: async (a: { data: { schluessel: string }[] }) => { ablauf.push(`vermerk:${a.data.map(d => d.schluessel).join(',')}`); return { count: a.data.length } },
      },
    }
    return { db: db as unknown as Parameters<typeof dateienZeilenLoeschen>[0], ablauf }
  }

  it('ohne Bedingung wird nichts gelöscht — sie hieße: alle Dateien aller Unternehmen', async () => {
    const { db, ablauf } = attrappe([{ id: 'a', treiber: 'r2', objektSchluessel: 'k/a' }])
    await expect(dateienZeilenLoeschen(db, {})).rejects.toThrow(/ohne Bedingung/)
    expect(ablauf).toEqual([])
  })

  it('der Schlüssel des Objekts wird VERMERKT, bevor die Zeile geht — danach wüsste niemand mehr, wo es liegt', async () => {
    const { db, ablauf } = attrappe([
      { id: 'a', treiber: 'r2', objektSchluessel: 'k/a' }, { id: 'b', treiber: 'db', objektSchluessel: null }, { id: 'c', treiber: 'r2', objektSchluessel: 'k/c' },
    ])
    expect(await dateienZeilenLoeschen(db, { customerId: 'x' })).toBe(3)
    expect(ablauf).toEqual(['vermerk:k/a,k/c', 'zeilen:a,b,c'])
  })

  it('liegt der Inhalt in der Zeile selbst (Treiber „db"), gibt es nichts zu vermerken', async () => {
    const { db, ablauf } = attrappe([{ id: 'b', treiber: 'db', objektSchluessel: null }])
    expect(await dateienZeilenLoeschen(db, { id: 'b' })).toBe(1)
    expect(ablauf).toEqual(['zeilen:b'])
  })

  it('Zeilen von Dateien löscht im ganzen Programm nur diese eine Funktion', () => {
    expect(wo(/\bstoredFile\.(delete|deleteMany)\(/)).toEqual(['src/lib/dateien-loeschen.ts'])
  })
})
