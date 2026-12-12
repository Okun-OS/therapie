import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { BESCHAEFTIGTE_GERAETE_HOECHSTENS } from '../push'

/**
 * §404 Wächter an der Anmeldung eines Browsers für die Mitteilungen der Beschäftigten (§376).
 *
 * Am laufenden Programm prüft es `pruefungen/e-kommunikation.mjs` (wer anmelden darf, welche Adressen gehen,
 * die Höchstzahl, das Aufräumen beim Versand). Was sich dort NICHT zeigen lässt: dass eine unzulässige Adresse
 * nicht AUFGERUFEN wird — in den Prüfumgebungen ist der Versand nicht eingerichtet, es wird nie etwas
 * aufgerufen. Das hält diese Datei an der Reihenfolge im Quelltext fest. Die Regel selbst (welche Adresse
 * zulässig ist) prüft `kita-elternpush.test.ts`; hier gilt dieselbe Funktion.
 */
const quelle = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')

describe('§404 Ein Gerät gehört der Person, die es anmeldet', () => {
  const route = quelle('src/app/api/push/subscribe/route.ts')

  it('die Person kommt aus der Sitzung — die Angabe in der Anfrage muss die eigene sein', () => {
    expect(route).toContain('if (!session.employeeId || roh.employeeId !== session.employeeId) {')
    expect(route).toContain('const employeeId = session.employeeId')
  })

  it('`assertEmployeeAccess` entscheidet hier NICHT mehr: Es lässt eine Leitung an die Daten ihrer Leute — und damit an deren Mitteilungen', () => {
    expect(route).not.toMatch(/import \{[^}]*assertEmployeeAccess/)
    expect(route).not.toMatch(/await assertEmployeeAccess\(/)
  })

  it('erst die Person, dann die Adresse, dann das Eintragen', () => {
    const person = route.indexOf('roh.employeeId !== session.employeeId')
    const adresse = route.indexOf('const p = aboPruefen(roh.subscription)')
    const eintragen = route.indexOf('prisma.pushSubscription.upsert(')
    expect(person).toBeGreaterThan(0)
    expect(adresse).toBeGreaterThan(person)
    expect(eintragen).toBeGreaterThan(adresse)
  })

  it('eingetragen wird, was die Prüfung zurückgibt — nicht, was in der Anfrage stand', () => {
    expect(route).toContain('where: { endpoint: p.abo.endpoint },')
    expect(route).not.toMatch(/endpoint: (roh|subscription)\./)
  })

  it('höchstens zehn Geräte je Person', () => {
    expect(BESCHAEFTIGTE_GERAETE_HOECHSTENS).toBe(10)
    expect(route).toContain('if (alle.length > BESCHAEFTIGTE_GERAETE_HOECHSTENS) {')
  })
})

describe('§404 Vor dem Versand wird jede Adresse noch einmal geprüft', () => {
  const versand = quelle('src/lib/push.ts')

  it('aussortiert wird VOR dem Aufruf — und vor der Frage, ob der Versand eingerichtet ist', () => {
    const pruefen = versand.indexOf('gespeichert.filter(sub => !endpunktPruefen(sub.endpoint).ok)')
    const eingerichtet = versand.indexOf('if (!configured) {')
    const aufruf = versand.indexOf('webpush.sendNotification(')
    expect(pruefen).toBeGreaterThan(0)
    expect(eingerichtet).toBeGreaterThan(pruefen)
    expect(aufruf).toBeGreaterThan(eingerichtet)
  })

  it('angerufen werden nur die Zeilen, die übrig bleiben', () => {
    expect(versand).toContain('const subs = gespeichert.filter(sub => !unzulaessig.includes(sub))')
    expect(versand).toMatch(/subs\.map\(async sub => \{\s*try \{\s*await webpush\.sendNotification\(/)
  })
})

describe('§404 Die Seite sagt nur „aktiviert", wenn der Server das Gerät angenommen hat', () => {
  it('eine Ablehnung nimmt die Anmeldung im Browser zurück und meldet „nicht möglich"', () => {
    const haken = quelle('src/lib/use-push.ts')
    expect(haken).toMatch(/if \(!antwort\?\.ok\) \{\s*await subscription\.unsubscribe\(\)\.catch\(\(\) => undefined\)\s*return false\s*\}/)
  })
})
