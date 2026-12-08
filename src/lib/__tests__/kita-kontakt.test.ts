/**
 * §301 Was ein Kontakt sein darf.
 *
 * Die Gegenproben sind hier der Inhalt: Ein Kontakt, der durchgeht, obwohl
 * er nicht durchgehen dürfte, steht am Ende an der Tür und bekommt ein Kind.
 */

import { describe, it, expect } from 'vitest'
import { kontaktPruefen } from '../kita/kontakt'
import { darfAbholen } from '../kita/tagesliste'

const mutter = {
  name: 'Aylin Demir', verhaeltnis: 'Mutter', telefon: '030 123456',
  sorgeberechtigt: true,
}
const oma = {
  name: 'Gerda Schulz', verhaeltnis: 'Großmutter', telefon: '0171 5550100',
  abholberechtigt: true, abholenVon: '2026-12-01', abholenBis: '2027-07-31',
}

describe('kontaktPruefen — was durchgeht', () => {
  it('eine Sorgeberechtigte ohne Laufzeit', () => {
    const p = kontaktPruefen(mutter)
    expect(p.ok).toBe(true)
    if (p.ok) {
      expect(p.kontakt.sorgeberechtigt).toBe(true)
      expect(p.kontakt.abholenVon).toBeNull()
      expect(p.kontakt.abholenBis).toBeNull()
    }
  })

  it('eine Abholberechtigte mit Vollmacht', () => {
    const p = kontaktPruefen(oma)
    expect(p.ok).toBe(true)
    if (p.ok) {
      expect(p.kontakt.abholenVon).toBe('2026-12-01')
      expect(p.kontakt.abholenBis).toBe('2027-07-31')
    }
  })

  it('ein reiner Notfallkontakt mit Nummer', () => {
    const p = kontaktPruefen({ name: 'Praxis Dr. Weber', telefon: '030-9876', notfallkontakt: true })
    expect(p.ok).toBe(true)
  })

  it('schneidet Leerraum ab und macht aus leer: nichts', () => {
    const p = kontaktPruefen({ ...mutter, name: '  Aylin Demir ', verhaeltnis: '   ' })
    expect(p.ok).toBe(true)
    if (p.ok) {
      expect(p.kontakt.name).toBe('Aylin Demir')
      expect(p.kontakt.verhaeltnis).toBeNull()
    }
  })
})

describe('kontaktPruefen — was NICHT durchgeht', () => {
  it('ohne Namen', () => {
    expect(kontaktPruefen({ ...mutter, name: '  ' }).ok).toBe(false)
    expect(kontaktPruefen({ sorgeberechtigt: true }).ok).toBe(false)
  })

  it('ohne jede Aufgabe', () => {
    // Nur ein Name mit Nummer — dafür gibt es keinen Zweck.
    const p = kontaktPruefen({ name: 'Irgendwer', telefon: '030 12345' })
    expect(p.ok).toBe(false)
    if (!p.ok) expect(p.text).toMatch(/Wofür/)
  })

  it('abholberechtigt ohne Laufzeit', () => {
    const p = kontaktPruefen({ name: 'Nachbarin', abholberechtigt: true })
    expect(p.ok).toBe(false)
    if (!p.ok) expect(p.text).toMatch(/ersten Tag/)
  })

  it('abholberechtigt ohne Ende — auch die Dauervollmacht endet', () => {
    const p = kontaktPruefen({ name: 'Nachbarin', abholberechtigt: true, abholenVon: '2026-12-01' })
    expect(p.ok).toBe(false)
    if (!p.ok) expect(p.text).toMatch(/letzten Tag/)
  })

  it('eine Vollmacht über mehr als ein Jahr', () => {
    const p = kontaktPruefen({ ...oma, abholenBis: '2028-01-15' })
    expect(p.ok).toBe(false)
    if (!p.ok) expect(p.text).toMatch(/höchstens ein Jahr/)
  })

  it('eine Vollmacht, die vor ihrem Anfang endet', () => {
    expect(kontaktPruefen({ ...oma, abholenBis: '2026-11-01' }).ok).toBe(false)
  })

  it('ein Notfallkontakt ohne Nummer', () => {
    const p = kontaktPruefen({ name: 'Tante', notfallkontakt: true })
    expect(p.ok).toBe(false)
    if (!p.ok) expect(p.text).toMatch(/Telefonnummer/)
  })

  it('eine Telefonnummer mit Buchstaben', () => {
    expect(kontaktPruefen({ ...mutter, telefon: 'ruf mich an' }).ok).toBe(false)
  })

  it('„false" als Zeichenkette — wäre sonst wahr', () => {
    const p = kontaktPruefen({ name: 'X', sorgeberechtigt: 'false', notfallkontakt: true, telefon: '0301234' })
    expect(p.ok).toBe(false)
  })

  it('ein überlanger Name wird abgewiesen, nicht abgeschnitten', () => {
    expect(kontaktPruefen({ ...mutter, name: 'A'.repeat(121) }).ok).toBe(false)
  })
})

describe('Sorgeberechtigte tragen keine Laufzeit', () => {
  it('eine mitgeschickte Laufzeit wird verworfen', () => {
    // Stünde sie da, sähe es aus, als liefe das Sorgerecht ab — und
    // `darfAbholen` fragt bei Sorgeberechtigten ohnehin nicht danach.
    const p = kontaktPruefen({
      ...mutter, abholberechtigt: true, abholenVon: '2026-01-01', abholenBis: '2026-02-01',
    })
    expect(p.ok).toBe(true)
    if (p.ok) {
      expect(p.kontakt.abholenVon).toBeNull()
      expect(p.kontakt.abholenBis).toBeNull()
    }
  })

  it('und sie darf trotzdem abholen — auch nach dem verworfenen Ende', () => {
    const p = kontaktPruefen({
      ...mutter, abholberechtigt: true, abholenVon: '2026-01-01', abholenBis: '2026-02-01',
    })
    expect(p.ok).toBe(true)
    if (p.ok) expect(darfAbholen({ ...p.kontakt, status: 'bestaetigt' }, '2026-12-07')).toBe(true)
  })
})

describe('Geprüft heißt noch nicht: darf abholen', () => {
  it('GEGENPROBE: derselbe Kontakt, nur gemeldet, darf nicht', () => {
    const p = kontaktPruefen(oma)
    expect(p.ok).toBe(true)
    if (p.ok) {
      expect(darfAbholen({ ...p.kontakt, status: 'bestaetigt' }, '2026-12-07')).toBe(true)
      expect(darfAbholen({ ...p.kontakt, status: 'gemeldet' }, '2026-12-07')).toBe(false)
      expect(darfAbholen({ ...p.kontakt, status: 'widerrufen' }, '2026-12-07')).toBe(false)
    }
  })

  it('GEGENPROBE: nach dem letzten Tag der Vollmacht darf sie nicht mehr', () => {
    const p = kontaktPruefen(oma)
    if (p.ok) {
      expect(darfAbholen({ ...p.kontakt, status: 'bestaetigt' }, '2027-07-31')).toBe(true)
      expect(darfAbholen({ ...p.kontakt, status: 'bestaetigt' }, '2027-08-01')).toBe(false)
    }
  })
})
