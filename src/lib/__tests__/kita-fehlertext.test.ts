import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'

describe('§318 fehlertext — was eine Seite schreibt, wenn eine Anfrage scheitert', () => {
  it('nimmt den Text des Servers', () => {
    expect(fehlertext({ error: 'Standort nicht gefunden' }, 'Ersatz')).toBe('Standort nicht gefunden')
  })

  it('nimmt den Ersatz, wenn der Server keinen Text mitgibt', () => {
    expect(fehlertext({}, 'Ersatz')).toBe('Ersatz')
    expect(fehlertext({ error: '' }, 'Ersatz')).toBe('Ersatz')
    expect(fehlertext({ error: '   ' }, 'Ersatz')).toBe('Ersatz')
    expect(fehlertext({ error: 404 }, 'Ersatz')).toBe('Ersatz')
    expect(fehlertext(null, 'Ersatz')).toBe('Ersatz')
    expect(fehlertext(undefined, 'Ersatz')).toBe('Ersatz')
    expect(fehlertext('offline', 'Ersatz')).toBe('Ersatz')   // ein Text ist kein Rumpf
  })

  it('macht aus dem Kennwort des Dienstes im Browser einen Satz — nie steht „offline" auf der Seite', () => {
    expect(fehlertext({ error: 'offline' }, 'Ersatz')).toBe(KEINE_VERBINDUNG)
    expect(KEINE_VERBINDUNG).not.toMatch(/offline/i)
    expect(KEINE_VERBINDUNG).toMatch(/noch einmal/)
  })

  it('GEGENPROBE: Nur das Kennwort allein wird ersetzt — ein Satz des Servers, in dem das Wort vorkommt, bleibt', () => {
    expect(fehlertext({ error: 'Das Gerät war offline.' }, 'Ersatz')).toBe('Das Gerät war offline.')
    expect(fehlertext({ error: 'Offline' }, 'Ersatz')).toBe('Offline')
  })
})

/**
 * Der Wächter. Er sieht nicht nach, ob `fehlertext` benutzt wird, sondern ob
 * die Abkürzung, die es ersetzt, wieder irgendwo steht.
 */
describe('§318 Wächter: Die Oberflächen der Leitung zeigen keinen rohen Fehlertext', () => {
  const ROH = /\.error\s*(\?\?|\|\|)/
  const wurzel = process.cwd()
  const dateien = [
    ...readdirSync(join(wurzel, 'src/components/kita')).filter(n => n.endsWith('.tsx')).map(n => `src/components/kita/${n}`),
    'src/app/tuerschild/[id]/page.tsx',
    'src/app/jahresmeldung/[id]/page.tsx',
    // §398 Das Verbandbuch eines Hauses zum Ausdrucken.
    'src/app/verbandbuch/[haus]/[jahr]/page.tsx',
    // §326 Das Monatsblatt des Gruppenbuchs und die Seite der Fachkraft, auf der es sich aufschlagen lässt.
    'src/app/gruppenbuch/[unitId]/[monat]/page.tsx',
    'src/app/employee/gruppe/page.tsx',
  ]

  it('findet die Oberflächen überhaupt (sonst prüfte er nichts)', () => {
    expect(dateien.length).toBeGreaterThanOrEqual(8)
    expect(dateien).toContain('src/components/kita/KitaNachweise.tsx')
    expect(dateien).toContain('src/components/kita/Gruppenliste.tsx')
  })

  it('GEGENPROBE: Das Muster erkennt die alten Schreibweisen', () => {
    expect(ROH.test("setFehler(d.error ?? 'Das hat nicht geklappt.')")).toBe(true)
    expect(ROH.test("setFehler(r?.body.error ?? 'x')")).toBe(true)
    expect(ROH.test("showToast(d.error || 'x', 'error')")).toBe(true)
    expect(ROH.test("setFehler(fehlertext(d, 'Das hat nicht geklappt.'))")).toBe(false)
  })

  for (const datei of dateien) {
    it(`${datei} schreibt Fehler über fehlertext()`, () => {
      const zeilen = readFileSync(join(wurzel, datei), 'utf8').split('\n')
      const treffer = zeilen.map((z, i) => (ROH.test(z) ? `${i + 1}: ${z.trim()}` : '')).filter(Boolean)
      expect(treffer).toEqual([])
    })
  }
})
