import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { startpfad, istStartpfad, STARTPFADE, rueckwegErlaubt } from '../startpfad'

/**
 * §305 Wohin eine Rolle gehört.
 *
 * Der Anlass: Mit `sorgeberechtigt` gibt es zum ersten Mal eine Rolle, die
 * anders heißt als ihr Bereich. Vorher wurde die Adresse an neun Stellen aus
 * der Rolle zusammengesetzt (`/${user.role}`).
 */

describe('startpfad', () => {
  it('kennt jede Rolle', () => {
    expect(startpfad('employee')).toBe('/employee')
    expect(startpfad('admin')).toBe('/admin')
    expect(startpfad('company')).toBe('/company')
    expect(startpfad('okun')).toBe('/okun')
  })

  it('Eltern landen in ihrem Bereich — nicht auf /sorgeberechtigt', () => {
    expect(startpfad('sorgeberechtigt')).toBe('/eltern')
  })

  it('GEGENPROBE: Unbekanntes führt zur Anmeldung, nie in einen fremden Bereich', () => {
    for (const rolle of ['', 'chef', 'Admin', 'eltern', null, undefined]) {
      expect(startpfad(rolle as string), `Rolle ${JSON.stringify(rolle)}`).toBe('/login')
    }
    // Ausdrücklich: kein Rückfall auf die Bereiche, in die frühere Fassungen
    // das Unbekannte geschickt haben.
    expect(startpfad('irgendwas')).not.toBe('/company')
    expect(startpfad('irgendwas')).not.toBe('/admin')
  })

  it('eine Eigenschaft des Objekts ist keine Rolle', () => {
    // `STARTPFADE['constructor']` ist eine Funktion und damit „wahr" — ohne
    // Vorsicht käme hier etwas anderes als eine Adresse heraus.
    for (const rolle of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
      expect(typeof startpfad(rolle), rolle).toBe('string')
      expect(startpfad(rolle), rolle).toBe('/login')
    }
  })

  it('erkennt das Zuhause jeder Rolle', () => {
    for (const pfad of Object.values(STARTPFADE)) expect(istStartpfad(pfad)).toBe(true)
    expect(istStartpfad('/eltern')).toBe(true)
    expect(istStartpfad('/employee/gruppe')).toBe(false)
    expect(istStartpfad('/')).toBe(false)
  })
})

describe('Die Leiste einer unbekannten Rolle', () => {
  /*
   * `getDockItems` lässt sich hier nicht aufrufen: Die Datei zieht die
   * Symbole der Leiste nach (JSX), und die lädt dieser Testlauf nicht. Also
   * wird gelesen, was im Quelltext steht — der Rückfall der Verzweigung.
   * Dass Eltern im Browser wirklich keine Leiste der Beschäftigten sehen,
   * prüft `pruefungen/browser/kita-eltern.mjs`.
   */
  const quelle = readFileSync(join(process.cwd(), 'src/components/nav/navData.ts'), 'utf8')
  const funktion = quelle.slice(quelle.indexOf('export function getDockItems'))

  it('ist leer — Eltern bekommen nicht das Menü einer Standortleitung', () => {
    expect(funktion).toMatch(/default:\s+return \[\]/)
  })

  it('GEGENPROBE: kein Rückfall auf die Leiste einer anderen Rolle', () => {
    expect(funktion).not.toMatch(/default:\s+return \w+Dock/)
    // … und die Suche erkennt den alten Zustand, wenn er wiederkäme.
    expect(/default:\s+return \w+Dock/.test('    default:         return adminDock')).toBe(true)
  })
})

describe('Niemand setzt die Adresse mehr aus der Rolle zusammen', () => {
  /*
   * Die neun Stellen sind bereinigt — diese Prüfung hält sie sauber. Gesucht
   * wird im Quelltext nach `/${…role}` in einer Zeichenkette: genau das
   * Muster, das mit der Rolle `sorgeberechtigt` auf eine Seite geführt
   * hätte, die es nicht gibt.
   */
  const dateien: string[] = []
  const sammeln = (ordner: string) => {
    for (const name of readdirSync(ordner)) {
      const pfad = join(ordner, name)
      if (statSync(pfad).isDirectory()) {
        if (name === 'node_modules' || name === '__tests__' || name === 'api') continue
        sammeln(pfad)
      // Die Datei, die das Muster in ihrer Erklärung zitiert, zählt nicht.
      } else if (/\.(ts|tsx)$/.test(name) && name !== 'startpfad.ts') dateien.push(pfad)
    }
  }
  sammeln(join(process.cwd(), 'src'))
  const MUSTER = /`\/\$\{[^}]*\brole\b[^}]*\}`/

  it('findet Quelltext', () => {
    // Sonst wäre „nichts gefunden" auch das Ergebnis einer Suche ohne Dateien.
    expect(dateien.length).toBeGreaterThan(200)
  })

  it('kein `/${role}` mehr in Seiten und Bausteinen', () => {
    const treffer = dateien.filter(d => MUSTER.test(readFileSync(d, 'utf8')))
      .map(d => d.replace(process.cwd() + '/', ''))
    expect(treffer, `Hier wird die Adresse aus der Rolle gebaut — bitte startpfad() nehmen:\n  ${treffer.join('\n  ')}`)
      .toEqual([])
  })

  it('GEGENPROBE: das Muster erkennt, wonach es sucht', () => {
    expect(MUSTER.test('router.replace(`/${user.role}`)')).toBe(true)
    expect(MUSTER.test('window.location.href = `/${data.user.role}`')).toBe(true)
    expect(MUSTER.test('router.replace(startpfad(user.role))')).toBe(false)
    expect(MUSTER.test('fetch(`/api/${id}`)')).toBe(false)
  })
})

describe('§305 Der Rückweg nach dem Anmelden', () => {
  const schluessel = 'A'.repeat(43)

  it('führt zur Einladung zurück', () => {
    expect(rueckwegErlaubt(`/eltern/einladung/${schluessel}`)).toBe(true)
    expect(rueckwegErlaubt('/eltern/einladung/abcDEF012_-abcDEF012_-abc')).toBe(true)
  })

  it('GEGENPROBE: und nirgendwohin sonst', () => {
    for (const pfad of [
      '/eltern', '/admin', '/company/kita', '/employee/lohn',
      `/eltern/einladung/${schluessel}/weiter`,
      `/eltern/einladung/${schluessel}?x=1`,
      `/eltern/einladung/${schluessel}#x`,
      '/eltern/einladung/kurz',
      '/eltern/einladung/',
    ]) {
      expect(rueckwegErlaubt(pfad), pfad).toBe(false)
    }
  })

  it('GEGENPROBE: keine fremde Seite — auf keine der üblichen Arten', () => {
    for (const pfad of [
      `https://boese.example/eltern/einladung/${schluessel}`,
      `//boese.example/eltern/einladung/${schluessel}`,
      `/\\boese.example/eltern/einladung/${schluessel}`,
      `/eltern/einladung/../../admin`,
      `/eltern/einladung/${'A'.repeat(20)}%2F..%2Fadmin`,
      `javascript:alert(1)//eltern/einladung/${schluessel}`,
      ` /eltern/einladung/${schluessel}`,
      `/eltern/einladung/${schluessel}\n`,
    ]) {
      expect(rueckwegErlaubt(pfad), JSON.stringify(pfad)).toBe(false)
    }
  })

  it('§312 führt auch zum Türschild zurück — und nur zu einer Kennung in der richtigen Form', () => {
    const kennung = 'AbCdEfGhIjKlMnOpQrStUv'
    expect(rueckwegErlaubt(`/t/${kennung}`)).toBe(true)
    for (const pfad of [
      '/t/', '/t/kurz', `/t/${kennung}x`, `/t/${kennung}/weiter`, `/t/${kennung}?x=1`,
      `//boese.example/t/${kennung}`, `/t/../admin/kita........`, `/tt/${kennung}`,
    ]) {
      expect(rueckwegErlaubt(pfad), pfad).toBe(false)
    }
  })

  it('nimmt nichts, was kein Text ist', () => {
    for (const wert of [null, undefined, 0, {}, [], true]) {
      expect(rueckwegErlaubt(wert)).toBe(false)
    }
  })
})
