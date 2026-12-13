import { describe, it, expect, beforeEach } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { BEENDET_SITZUNGEN, mitSitzungsende, prisma } from '../prisma'
import { createSessionToken, verifySessionToken } from '../session'
import { kontoBekannt, ladenAnmelden, sitzungGilt, tabelleLeeren, tabelleSetzen } from '../sitzungstabelle'

/**
 * §407 Sitzungen lassen sich beenden.
 *
 * Am laufenden Programm prüft es `pruefungen/a9-sitzungen.mjs` (ein gelöschtes Konto, ein neues Passwort, eine
 * abgelöste Leitung). Hier steht, was dort nicht herzustellen ist: die Regeln der Tabelle für sich — auch die
 * drei Fälle, in denen sie nicht entscheiden kann — und die Wächter am Quelltext.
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

beforeEach(() => {
  tabelleLeeren()
  // In einem Testlauf lädt niemand aus der Datenbank — auch nicht, wenn die Tabelle es anstößt.
  ladenAnmelden(async () => undefined)
})

describe('§407 Die Tabelle der Sitzungen', () => {
  const T = 1_800_000_000_000   // der Augenblick, in dem die Tabelle gelesen wurde

  it('vor dem ersten Laden gilt jede Marke — sonst wäre nach jedem Ausrollen jede:r abgemeldet', () => {
    expect(sitzungGilt({ userId: 'irgendwer', iat: 1 })).toBe(true)
  })

  it('ein Konto ohne Zeitpunkt: Alle seine Marken gelten', () => {
    tabelleSetzen([{ id: 'a', sitzungenAb: null }], T)
    expect(sitzungGilt({ userId: 'a', iat: T - 1_000_000 })).toBe(true)
    expect(sitzungGilt({ userId: 'a', iat: T + 5 })).toBe(true)
  })

  it('ein Konto mit Zeitpunkt: Was DAVOR ausgestellt wurde, gilt nicht mehr — was ab dann ausgestellt wurde, gilt', () => {
    tabelleSetzen([{ id: 'a', sitzungenAb: new Date(T - 500) }], T)
    expect(sitzungGilt({ userId: 'a', iat: T - 501 })).toBe(false)
    expect(sitzungGilt({ userId: 'a', iat: T - 500 })).toBe(true)   // die neue Marke nach dem Passwortwechsel
    expect(sitzungGilt({ userId: 'a', iat: T + 1 })).toBe(true)
  })

  it('ein Konto, das es nicht mehr gibt: Seine Marke gilt nicht', () => {
    tabelleSetzen([{ id: 'a', sitzungenAb: null }], T)
    expect(sitzungGilt({ userId: 'geloescht', iat: T - 60_000 })).toBe(false)
  })

  it('ein unbekanntes Konto, dessen Marke JÜNGER ist als die Tabelle, gilt — es ist danach entstanden', () => {
    tabelleSetzen([{ id: 'a', sitzungenAb: null }], T)
    expect(sitzungGilt({ userId: 'neu', iat: T + 1 })).toBe(true)
  })

  it('wer gerade eine Marke bekommt, steht in der Tabelle — auch wenn das Konto nach dem Laden entstand', () => {
    tabelleSetzen([{ id: 'a', sitzungenAb: null }], T)
    kontoBekannt('neu')
    expect(sitzungGilt({ userId: 'neu', iat: T - 10 })).toBe(true)
  })

  it('`kontoBekannt` überschreibt keinen Zeitpunkt, der schon dasteht', () => {
    tabelleSetzen([{ id: 'a', sitzungenAb: new Date(T - 500) }], T)
    kontoBekannt('a')
    expect(sitzungGilt({ userId: 'a', iat: T - 501 })).toBe(false)
  })

  it('ein Lesen, das früher begann als das schon eingesetzte, kommt zu spät und ändert nichts', () => {
    tabelleSetzen([{ id: 'a', sitzungenAb: null }], T)
    tabelleSetzen([{ id: 'a', sitzungenAb: null }, { id: 'geloescht', sitzungenAb: null }], T - 1)
    expect(sitzungGilt({ userId: 'geloescht', iat: T - 60_000 })).toBe(false)
  })
})

describe('§407 Was eine Sitzung beendet', () => {
  const JETZT = new Date('2026-12-13T10:00:00Z')

  it('Passwort, Rolle, Person, Standort, Unternehmen, Bereiche — und sonst nichts', () => {
    expect([...BEENDET_SITZUNGEN].sort()).toEqual(['bereichIds', 'customerId', 'employeeId', 'locationId', 'passwordHash', 'role'])
  })

  it('jedes dieser Felder zieht `sitzungenAb` nach sich — auch in der Schreibweise mit `set`', () => {
    for (const feld of BEENDET_SITZUNGEN) {
      expect(mitSitzungsende({ [feld]: 'x' }, JETZT), feld).toEqual({ [feld]: 'x', sitzungenAb: JETZT })
    }
    expect(mitSitzungsende({ bereichIds: { set: ['b1'] } }, JETZT)).toEqual({ bereichIds: { set: ['b1'] }, sitzungenAb: JETZT })
  })

  it('ein neuer Name, ein Bild, der zweite Faktor: Die Sitzungen bleiben', () => {
    for (const daten of [{ name: 'Neu' }, { avatarUrl: 'x' }, { totpEnabled: true }, { faktorBeimOeffnen: true }, { email: 'a@b.de' }]) {
      expect(mitSitzungsende(daten, JETZT)).toBe(daten)
    }
  })

  it('wer den Zeitpunkt selbst setzt, behält seinen — und ohne Angaben geschieht nichts', () => {
    const eigen = { role: 'admin', sitzungenAb: new Date(0) }
    expect(mitSitzungsende(eigen, JETZT)).toBe(eigen)
    expect(mitSitzungsende(undefined, JETZT)).toBeUndefined()
  })
})

describe('§407 Die Marke selbst', () => {
  it('eine gültige Unterschrift genügt nicht mehr: Ist das Konto gelöscht, gilt die Marke nicht', async () => {
    const marke = createSessionToken({ userId: 'u1', email: 'u1@pruefung.invalid', role: 'admin', locationId: 'haus' })
    expect(verifySessionToken(marke)?.userId).toBe('u1')          // vor dem ersten Laden
    await new Promise(r => setTimeout(r, 5))
    tabelleSetzen([{ id: 'u1', sitzungenAb: null }], Date.now())
    expect(verifySessionToken(marke)?.role).toBe('admin')         // das Konto gibt es
    tabelleSetzen([], Date.now())
    expect(verifySessionToken(marke)).toBeNull()                  // das Konto ist weg
  })

  it('nach einem neuen Passwort gilt die ALTE Marke nicht mehr, die danach ausgestellte gilt', async () => {
    const alt = createSessionToken({ userId: 'u2', email: 'u2@pruefung.invalid', role: 'employee' })
    await new Promise(r => setTimeout(r, 5))
    const wechsel = new Date()
    await new Promise(r => setTimeout(r, 5))
    const neu = createSessionToken({ userId: 'u2', email: 'u2@pruefung.invalid', role: 'employee' })
    tabelleSetzen([{ id: 'u2', sitzungenAb: wechsel }], Date.now())
    expect(verifySessionToken(alt)).toBeNull()
    expect(verifySessionToken(neu)?.userId).toBe('u2')
  })
})

describe('§407 Wächter am Quelltext', () => {
  it('jede Sitzung geht durch die Tabelle — an der untersten Stelle', () => {
    const q = quelle('src/lib/session.ts')
    const pruefen = q.slice(q.indexOf('export function verifySessionToken'), q.indexOf('export function getSessionFromRequest'))
    expect(pruefen).toContain('if (!sitzungGilt(payload)) return null')
    expect(q).toContain('kontoBekannt(payload.userId)')
  })

  it('der Haken sitzt am Klienten der Datenbank — fehlt `$use` (Prisma 6), wird diese Zeile rot und der Haken muss eine Erweiterung werden', () => {
    expect(typeof prisma.$use).toBe('function')
    const q = quelle('src/lib/prisma.ts')
    expect(q).toContain("if (params.model !== 'User' || !SCHREIBT.includes(params.action)) return next(params)")
    expect(q).toContain('params.args.data = mitSitzungsende(params.args.data)')
    expect(q).toContain('params.args.update = mitSitzungsende(params.args.update)')
    expect(q).toMatch(/const ergebnis = await next\(params\)\s*\n\s*tabelleNeuLaden\(\)/)
    expect(q).toContain('prisma.$use((params, next) => (globalForPrisma.okunSitzungshakenJetzt ?? sitzungshaken)(params, next))')
  })

  it('im Browser fasst `prisma.ts` den Klienten nicht an — dort ist er eine Attrappe, die bei jedem Zugriff wirft', () => {
    // Ohne die Kommentare — dort steht `prisma.$use` auch, als Beschreibung.
    const q = quelle('src/lib/prisma.ts').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    const bedingung = q.indexOf("if (typeof window === 'undefined') {")
    expect(bedingung).toBeGreaterThan(0)
    // Alles, was den Klienten anfasst, steht HINTER der Bedingung.
    for (const zugriff of ['prisma.$use', 'prisma.user.findMany(', 'mitHaken.has(prisma)']) {
      expect(q.indexOf(zugriff, 0), zugriff).toBeGreaterThan(bedingung)
      expect(q.slice(0, bedingung), zugriff).not.toContain(zugriff)
    }
  })

  it('an Prisma vorbei wird kein Konto geschrieben — das sähe der Haken nicht', () => {
    const treffer = dateien(join(WURZEL, 'src'))
      .filter(p => /\$(executeRaw|queryRaw)(Unsafe)?[\s\S]{0,400}?"User"/.test(readFileSync(p, 'utf8')))
      .map(p => p.slice(WURZEL.length + 1))
    expect(treffer).toEqual([])
  })

  it('jede Marke wird aus `sitzungsangabenAus` gebaut (§289) — nur die Ersteinrichtung baut die ihre selbst', () => {
    const eigene = dateien(join(WURZEL, 'src', 'app'))
      .filter(p => /setSessionCookie\(res, \{/.test(readFileSync(p, 'utf8')))
      .map(p => p.slice(WURZEL.length + 1))
    expect(eigene).toEqual(['src/app/api/setup/route.ts'])
  })

  it('nach einem neuen Passwort bekommt das Gerät, an dem es geändert wurde, eine neue Marke', () => {
    expect(quelle('src/app/api/auth/profile/route.ts')).toMatch(/if \(updates\.name \|\| updates\.passwordHash\) \{\s*setSessionCookie\(res, sitzungsangabenAus\(updated\)\)/)
  })
})
