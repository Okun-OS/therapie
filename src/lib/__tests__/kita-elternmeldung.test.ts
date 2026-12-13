import { describe, it, expect, beforeEach } from 'vitest'
import {
  kinderMerken, gemerkteKinder, gemerkteKinderVergessen, wartendeMeldungen, tuerSchluessel,
  KINDER_SCHLUESSEL, FRIST_MS,
} from '../kita/elternmeldung'
import { einreihen, alle } from '../warteschlange'

/**
 * §313 Was sich das Telefon für den Fall ohne Netz merkt — und was nicht.
 *
 * Gemerkt wird das Nötigste, damit sich ohne Netz überhaupt melden lässt:
 * Kennung und Vorname. Diese Tests halten fest, dass es dabei bleibt, auch
 * wenn jemand später mehr in die Funktion hineinreicht.
 */

// Ein Speicher, wie ihn der Browser hat — mit `key` und `length`, weil das
// Vergessen alle Einträge durchgeht.
class Speicher {
  private daten = new Map<string, string>()
  get length() { return this.daten.size }
  key(i: number) { return Array.from(this.daten.keys())[i] ?? null }
  getItem(k: string) { return this.daten.get(k) ?? null }
  setItem(k: string, v: string) { this.daten.set(k, v) }
  removeItem(k: string) { this.daten.delete(k) }
}
let speicher: Speicher

beforeEach(() => {
  speicher = new Speicher()
  // @ts-expect-error — im Test steht kein echtes Fenster zur Verfügung
  globalThis.window = { localStorage: speicher }
})

describe('Die Kinder, die das Telefon kennt', () => {
  const mia = {
    id: 'k1', vorname: 'Mia', nachname: 'Beispiel', gruppe: 'Bären', stand: 'da',
    kontakte: [{ name: 'Oma', telefon: '030 123' }],
  }

  it('merkt Kennung und Vornamen — und NICHTS sonst', () => {
    kinderMerken(KINDER_SCHLUESSEL, [mia])
    expect(gemerkteKinder(KINDER_SCHLUESSEL)).toEqual([{ id: 'k1', vorname: 'Mia' }])
    const roh = speicher.getItem(KINDER_SCHLUESSEL)!
    for (const zuviel of ['Beispiel', 'Bären', 'Oma', '030', 'stand', 'kontakte']) {
      expect(roh, zuviel).not.toContain(zuviel)
    }
  })

  it('je Tür eigens — die Kinder einer Tür sind nicht die einer anderen', () => {
    kinderMerken(tuerSchluessel('AAAAAAAAAAAAAAAAAAAAAA'), [mia])
    expect(gemerkteKinder(tuerSchluessel('AAAAAAAAAAAAAAAAAAAAAA'))).toHaveLength(1)
    expect(gemerkteKinder(tuerSchluessel('BBBBBBBBBBBBBBBBBBBBBB'))).toEqual([])
    expect(gemerkteKinder(KINDER_SCHLUESSEL)).toEqual([])
  })

  it('übersteht Unsinn im Speicher', () => {
    for (const unsinn of ['kein json', '{"a":1}', '[1, null, {"id": 5}, {"id":"k","vorname":"Ben"}]', 'null']) {
      speicher.setItem(KINDER_SCHLUESSEL, unsinn)
      const liste = gemerkteKinder(KINDER_SCHLUESSEL)
      expect(Array.isArray(liste)).toBe(true)
      expect(liste.every(k => typeof k.id === 'string' && typeof k.vorname === 'string')).toBe(true)
    }
    speicher.setItem(KINDER_SCHLUESSEL, '[1, null, {"id": 5}, {"id":"k","vorname":"Ben"}]')
    expect(gemerkteKinder(KINDER_SCHLUESSEL)).toEqual([{ id: 'k', vorname: 'Ben' }])
  })

  it('beim Abmelden ist alles weg: „Meine Kinder" und jede Tür', () => {
    kinderMerken(KINDER_SCHLUESSEL, [mia])
    kinderMerken(tuerSchluessel('AAAAAAAAAAAAAAAAAAAAAA'), [mia])
    kinderMerken(tuerSchluessel('BBBBBBBBBBBBBBBBBBBBBB'), [mia])
    gemerkteKinderVergessen()
    expect(gemerkteKinder(KINDER_SCHLUESSEL)).toEqual([])
    expect(gemerkteKinder(tuerSchluessel('AAAAAAAAAAAAAAAAAAAAAA'))).toEqual([])
    expect(gemerkteKinder(tuerSchluessel('BBBBBBBBBBBBBBBBBBBBBB'))).toEqual([])
  })

  it('GEGENPROBE: Das Vergessen fasst nichts anderes an — die Warteschlange bleibt', () => {
    kinderMerken(KINDER_SCHLUESSEL, [mia])
    einreihen('kindmeldung', '/api/eltern/meldung', { kindId: 'k1', aktion: 'da' })
    speicher.setItem('okun_tour_done_v6:employee', '1')
    gemerkteKinderVergessen()
    expect(alle()).toHaveLength(1)
    expect(speicher.getItem('okun_tour_done_v6:employee')).toBe('1')
  })

  it('ohne Speicher stürzt nichts ab', () => {
    // @ts-expect-error — ein Fenster, dessen Speicher wirft (privates Fenster)
    globalThis.window = { get localStorage() { throw new Error('gesperrt') } }
    expect(() => kinderMerken(KINDER_SCHLUESSEL, [mia])).not.toThrow()
    expect(gemerkteKinder(KINDER_SCHLUESSEL)).toEqual([])
    expect(() => gemerkteKinderVergessen()).not.toThrow()
  })
})

describe('Was noch im Telefon wartet', () => {
  it('zeigt die Meldungen der Eltern — mit Kind, Richtung und der Uhrzeit des Tippens', () => {
    const getippt = new Date(2026, 11, 8, 7, 42, 10)
    einreihen('kindmeldung', '/api/eltern/meldung', { kindId: 'k1', aktion: 'da', getipptAm: getippt.toISOString() })
    einreihen('kindmeldung', '/api/eltern/meldung', { kindId: 'k2', aktion: 'weg', getipptAm: getippt.toISOString() })
    const w = wartendeMeldungen()
    expect(w.map(x => [x.kindId, x.aktion, x.um])).toEqual([['k1', 'da', '07:42'], ['k2', 'weg', '07:42']])
    expect(w.every(x => typeof x.vorgangId === 'string' && x.vorgangId.length > 0)).toBe(true)
  })

  it('GEGENPROBE: Stempel und Krankmeldungen der Beschäftigten gehören nicht dazu', () => {
    einreihen('stempeln', '/api/time-tracking/stempeln', { aktion: 'kommen' })
    einreihen('krankmeldung', '/api/absences', { kindId: 'k1', aktion: 'da' })
    expect(wartendeMeldungen()).toEqual([])
  })

  it('ein Eintrag ohne lesbare Uhrzeit wird gezeigt — ohne Uhrzeit, nicht mit einer erfundenen', () => {
    einreihen('kindmeldung', '/api/eltern/meldung', { kindId: 'k1', aktion: 'da', getipptAm: 'irgendwann' })
    expect(wartendeMeldungen()).toMatchObject([{ kindId: 'k1', um: '' }])
  })

  it('ein verstümmelter Eintrag (kein Kind, keine Richtung) wird nicht gezeigt', () => {
    einreihen('kindmeldung', '/api/eltern/meldung', { aktion: 'da' })
    einreihen('kindmeldung', '/api/eltern/meldung', { kindId: 'k1', aktion: 'zurueck' })
    expect(wartendeMeldungen()).toEqual([])
  })
})

describe('Die Frist einer Meldung', () => {
  it('ist kurz genug für jemanden mit einem Kind auf dem Arm — und lang genug für schwaches Netz', () => {
    expect(FRIST_MS).toBeGreaterThanOrEqual(5000)
    expect(FRIST_MS).toBeLessThanOrEqual(10000)
  })
})
