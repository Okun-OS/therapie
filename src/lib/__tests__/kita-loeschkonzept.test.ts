import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  KINDER_DATENARTEN, kinderModelle, aufbewahrungJahre, stichtag, tagVor,
  AUSKUNFT_LESER, AUFGERAEUMTE_MODELLE, MINDEST_AUFBEWAHRUNG_JAHRE,
  KONTAKT_NACHLAUF_TAGE,
} from '../kita/loeschkonzept'

/**
 * §300 Das Löschkonzept der Kinder, soweit es sich ohne Datenbank prüfen
 * lässt: die Fristrechnung und die Vollständigkeit. Dass der Lauf selbst
 * anonymisiert und nichts Junges anfasst, prüft `pruefungen/aa-kita-edition`
 * gegen eine echte Datenbank.
 */

describe('Die Frist hat eine Untergrenze', () => {
  it('fünf Jahre, wenn nichts eingestellt ist', () => {
    expect(aufbewahrungJahre(undefined)).toBe(5)
    expect(aufbewahrungJahre(null)).toBe(5)
  })

  it('lässt sich nach oben stellen', () => {
    expect(aufbewahrungJahre(10)).toBe(10)
  })

  it('GEGENPROBE: lässt sich NICHT unter fünf Jahre stellen', () => {
    // §47 Abs. 2 SGB VIII: „mindestens fünfjährige Aufbewahrung". Ein Träger,
    // der hier 1 einträgt, löschte Unterlagen, die er aufbewahren muss.
    expect(aufbewahrungJahre(1)).toBe(MINDEST_AUFBEWAHRUNG_JAHRE)
    expect(aufbewahrungJahre(0)).toBe(MINDEST_AUFBEWAHRUNG_JAHRE)
    expect(aufbewahrungJahre(-3)).toBe(MINDEST_AUFBEWAHRUNG_JAHRE)
  })

  it('nimmt keinen Unsinn', () => {
    expect(aufbewahrungJahre(NaN)).toBe(5)
    expect(aufbewahrungJahre(Infinity)).toBe(5)
    expect(aufbewahrungJahre(7.9)).toBe(7)
  })
})

describe('Der Stichtag', () => {
  it('rechnet ab dem Ende des Kalenderjahres der Aufzeichnung', () => {
    // 2020er Einträge waren bis Ende 2025 aufzubewahren — am 07.12.2026 frei.
    expect(stichtag('2026-12-07', 5)).toBe('2020-12-31')
  })

  it('GEGENPROBE: ein Eintrag aus dem Jahr darauf ist noch NICHT frei', () => {
    // 2021 + 5 = bis Ende 2026. Am 07.12.2026 läuft die Frist noch.
    expect('2021-01-01' <= stichtag('2026-12-07', 5)).toBe(false)
  })

  it('springt am 1. Januar um ein Jahr, nicht vorher', () => {
    expect(stichtag('2026-12-31', 5)).toBe('2020-12-31')
    expect(stichtag('2027-01-01', 5)).toBe('2021-12-31')
  })

  it('eine längere Frist schiebt den Stichtag zurück', () => {
    expect(stichtag('2026-12-07', 10)).toBe('2015-12-31')
  })

  it('eine zu kurz eingestellte Frist zählt als fünf Jahre', () => {
    expect(stichtag('2026-12-07', 1)).toBe(stichtag('2026-12-07', 5))
  })
})

describe('tagVor', () => {
  it('zählt Kalendertage zurück', () => {
    expect(tagVor('2026-12-07', 30)).toBe('2026-11-07')
  })

  it('geht über den Jahreswechsel', () => {
    expect(tagVor('2026-01-10', 30)).toBe('2025-12-11')
  })

  it('kennt den Schalttag', () => {
    expect(tagVor('2028-03-01', 1)).toBe('2028-02-29')
  })

  it('der Nachlauf der Kontakte ist ein Monat, kein Jahr', () => {
    // Namen und Telefonnummern Dritter — die bleiben nicht „zur Sicherheit".
    expect(KONTAKT_NACHLAUF_TAGE).toBeGreaterThanOrEqual(14)
    expect(KONTAKT_NACHLAUF_TAGE).toBeLessThanOrEqual(60)
  })
})

describe('Der Katalog der Kinder ist vollständig beschrieben', () => {
  it('hat eindeutige Kennungen', () => {
    const ids = KINDER_DATENARTEN.map(d => d.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('nennt kein Modell zweimal', () => {
    const alle = KINDER_DATENARTEN.flatMap(d => d.modelle)
    expect(new Set(alle).size).toBe(alle.length)
  })

  it('erklärt sich in der Sprache der Eltern', () => {
    for (const d of KINDER_DATENARTEN) {
      expect(d.beschreibung.length, `${d.id}: Beschreibung fehlt`).toBeGreaterThan(20)
      expect(d.begruendung.length, `${d.id}: Begründung fehlt`).toBeGreaterThan(30)
      expect(d.wann.length, `${d.id}: kein Zeitpunkt`).toBeGreaterThan(10)
      for (const modell of d.modelle) {
        expect(d.beschreibung, `${d.id}: Tabellenname „${modell}" in der Beschreibung`)
          .not.toContain(modell)
      }
    }
  })

  it('belegt die eine gesetzliche Frist mit der Vorschrift', () => {
    const anwesenheit = KINDER_DATENARTEN.find(d => d.id === 'anwesenheit')!
    expect(anwesenheit.grundlage).toContain('§47')
    expect(anwesenheit.grundlage).toContain('SGB VIII')
    expect(anwesenheit.behandlung).toBe('anonymisieren')
  })

  it('löscht Kontakte, statt sie zu anonymisieren', () => {
    // Ein „anonymer" Abholberechtigter ist nichts, was jemand braucht.
    expect(KINDER_DATENARTEN.find(d => d.id === 'kontakte')!.behandlung).toBe('loeschen')
  })
})

describe('Kein Modell fällt durch', () => {
  it('jedes Modell des Katalogs hat einen Leser für die Auskunft', () => {
    const ohne = kinderModelle().filter(m => typeof AUSKUNFT_LESER[m] !== 'function')
    expect(ohne, `Ohne Auskunft: ${ohne}`).toEqual([])
  })

  it('jedes Modell des Katalogs wird vom Aufräumen behandelt', () => {
    const behandelt = new Set<string>(AUFGERAEUMTE_MODELLE)
    const ohne = kinderModelle().filter(m => !behandelt.has(m))
    expect(ohne, `Würde nie gelöscht: ${ohne}`).toEqual([])
  })

  it('das Aufräumen nennt kein Modell, das nicht im Katalog steht', () => {
    const imKatalog = new Set(kinderModelle())
    expect(AUFGERAEUMTE_MODELLE.filter(m => !imKatalog.has(m))).toEqual([])
  })

  /*
   * Die Liste `AUFGERAEUMTE_MODELLE` ist von Hand gepflegt — sie könnte also
   * ein Modell nennen, das der Lauf gar nicht anfasst. Deshalb wird der
   * Quelltext des Laufs gelesen: Zu jedem genannten Modell muss dort ein
   * Löschen oder Entkoppeln stehen.
   */
  it('und der Lauf fasst jedes genannte Modell wirklich an', () => {
    const quelle = readFileSync(join(process.cwd(), 'src/lib/kita/loeschkonzept.ts'), 'utf8')
    const anfang = quelle.indexOf('export async function kitaAufraeumen')
    const ende = quelle.indexOf('const unterwegs = new Set')
    expect(anfang).toBeGreaterThan(0)
    expect(ende).toBeGreaterThan(anfang)
    const lauf = quelle.slice(anfang, ende)
    for (const modell of AUFGERAEUMTE_MODELLE) {
      const zugriff = modell[0].toLowerCase() + modell.slice(1)
      const muster = new RegExp(`db\\.${zugriff}\\.(deleteMany|delete|updateMany)\\(`)
      expect(muster.test(lauf), `${modell} wird im Lauf nicht entfernt`).toBe(true)
    }
  })

  it('GEGENPROBE: die Suche im Quelltext findet ein fehlendes Modell', () => {
    const lauf = 'await db.kind.delete({ where: { id } })'
    expect(/db\.kindKontakt\.(deleteMany|delete|updateMany)\(/.test(lauf)).toBe(false)
    expect(/db\.kind\.(deleteMany|delete|updateMany)\(/.test(lauf)).toBe(true)
  })
})

describe('Das restlose Entfernen vergisst kein Modell', () => {
  /*
   * `kitaDatenEntfernen` läuft, wenn ein Träger geht. Ein Modell, das dort
   * fehlt, bleibt für immer liegen — Kinderdaten ohne Kunden, die niemand
   * mehr öffnen und niemand mehr aufräumen kann. Deshalb wird nicht eine
   * Liste gepflegt, sondern das Schema gelesen: Jedes Modell der
   * Kita-Edition muss im Quelltext der Funktion gelöscht werden.
   */
  const schema = readFileSync(join(process.cwd(), 'prisma/schema.prisma'), 'utf8')
  const kitaModelle = Array.from(schema.matchAll(/^model\s+((?:Kind|Kita)\w*)\s*\{/gm)).map(m => m[1])
  const quelle = readFileSync(join(process.cwd(), 'src/lib/kita/loeschkonzept.ts'), 'utf8')
  const anfang = quelle.indexOf('export async function kitaDatenEntfernen')
  const funktion = quelle.slice(anfang, quelle.indexOf('\n}\n', anfang))

  it('findet die Modelle der Kita-Edition im Schema', () => {
    // Sonst wäre „nichts fehlt" auch das Ergebnis einer Suche, die nichts findet.
    expect(kitaModelle).toContain('Kind')
    expect(kitaModelle).toContain('KindKontakt')
    expect(kitaModelle).toContain('KitaTagesbelegung')
    expect(kitaModelle.length).toBeGreaterThanOrEqual(9)
  })

  it('löscht jedes davon', () => {
    expect(anfang).toBeGreaterThan(0)
    const vergessen = kitaModelle.filter(m => {
      const zugriff = m[0].toLowerCase() + m.slice(1)
      return !new RegExp(`db\\.${zugriff}\\.deleteMany\\(`).test(funktion)
    })
    expect(vergessen, `Bliebe liegen, wenn ein Träger geht: ${vergessen}`).toEqual([])
  })

  it('GEGENPROBE: ein Modell, das nicht gelöscht wird, fiele auf', () => {
    const ohne = funktion.replace(/db\.kindKontakt\.deleteMany\(/g, 'db.irgendwas(')
    expect(/db\.kindKontakt\.deleteMany\(/.test(ohne)).toBe(false)
    expect(/db\.kindKontakt\.deleteMany\(/.test(funktion)).toBe(true)
  })
})

