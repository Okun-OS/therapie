import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  KINDER_DATENARTEN, kinderModelle, aufbewahrungJahre, stichtag, tagVor,
  AUSKUNFT_LESER, AUFGERAEUMTE_MODELLE, MINDEST_AUFBEWAHRUNG_JAHRE,
  KONTAKT_NACHLAUF_TAGE, ZUGANG_ENTFERNT,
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


describe('§309 Eltern-Zugänge fallen auf jedem Weg', () => {
  /*
   * Ein Eltern-Zugang ist KEIN eigenes Modell — er ist eine Zeile in der
   * Kontentabelle der Beschäftigten. Die Wächter oben zählen Modelle und
   * sehen ihn deshalb nicht. Was sie nicht sehen können, wird hier eigens
   * festgehalten: Jeder Weg, auf dem Kontakte in Mengen verschwinden, muss
   * hinterher nach Zugängen ohne Kind fragen.
   *
   * Dass die Konten dann wirklich weg sind, prüft `pruefungen/ab-kita-eltern`
   * gegen eine echte Datenbank.
   */
  const quelle = readFileSync(join(process.cwd(), 'src/lib/kita/loeschkonzept.ts'), 'utf8')
  const stueck = (anfang: string, ende: string) => {
    const a = quelle.indexOf(anfang)
    const e = quelle.indexOf(ende, a + anfang.length)
    expect(a, `„${anfang}" nicht gefunden`).toBeGreaterThan(0)
    expect(e, `„${ende}" nicht gefunden`).toBeGreaterThan(a)
    return quelle.slice(a, e)
  }
  const aufraeumen = stueck('export async function kitaAufraeumen', 'const unterwegs = new Set')
  const einKind = stueck('export async function kindRestlosEntfernen', '/**\n * Was über ein Kind')
  const alles = stueck('export async function kitaDatenEntfernen', '\n}\n')
  const einKonto = stueck('export async function elternkontoAufraeumen', '\n}\n')

  it('steht im Katalog — in der Sprache der Eltern, ohne Modell', () => {
    const d = KINDER_DATENARTEN.find(x => x.id === 'elternzugang')!
    expect(d).toBeDefined()
    expect(d.modelle).toEqual([])
    expect(d.behandlung).toBe('loeschen')
    expect(d.wann).toContain(String(KONTAKT_NACHLAUF_TAGE))
  })

  it('das tägliche Aufräumen fragt nach Zugängen ohne Kind', () => {
    expect(aufraeumen).toMatch(/verwaisteElternkonten\(customerId\)/)
  })

  it('das restlose Entfernen eines Kindes auch', () => {
    expect(einKind).toMatch(/verwaisteElternkonten\(customerId\)/)
  })

  it('geht ein Träger, gehen die reinen Eltern-Zugänge mit', () => {
    expect(alles).toMatch(/db\.user\.deleteMany\(\{\s*where: \{ customerId, role: 'sorgeberechtigt' \}/)
  })

  it('GEGENPROBE: dabei wird NIE ein Konto ohne die Rolle gelöscht', () => {
    // Das Konto einer Erzieherin, die zugleich Mutter ist, gehört zum Betrieb.
    const loeschungen = Array.from(alles.matchAll(/db\.user\.deleteMany\(([^)]*)\)/g)).map(m => m[1])
    expect(loeschungen.length).toBeGreaterThan(0)
    for (const l of loeschungen) expect(l).toContain("role: 'sorgeberechtigt'")
    expect(einKonto).toMatch(/konto\.role !== 'sorgeberechtigt'\) return false/)
  })

  it('mit dem Konto geht die Adresse aus dem Protokoll — der Eintrag bleibt', () => {
    expect(einKonto).toMatch(/auditLog\.updateMany\(\{ where: \{ userId \}, data: \{ userEmail: ZUGANG_ENTFERNT \} \}\)/)
    expect(einKonto).not.toMatch(/auditLog\.deleteMany/)
    expect(alles).toMatch(/userEmail: ZUGANG_ENTFERNT/)
    // Der Platzhalter ist keine Adresse und lässt sich mit keiner verwechseln.
    expect(ZUGANG_ENTFERNT).not.toContain('@')
  })

  it('GEGENPROBE: die Suche im Quelltext findet einen fehlenden Schritt', () => {
    const ohne = aufraeumen.replace(/verwaisteElternkonten\(customerId\)/g, 'nichts()')
    expect(/verwaisteElternkonten\(customerId\)/.test(ohne)).toBe(false)
  })
})

describe('§309 Was nie bestätigt wurde, zählt nicht', () => {
  const quelle = readFileSync(join(process.cwd(), 'src/lib/kita/loeschkonzept.ts'), 'utf8')
  const anfang = quelle.indexOf('export async function kitaAufraeumen')
  const lauf = quelle.slice(anfang, quelle.indexOf('const unterwegs = new Set'))

  it('die dauerhafte Zahl entsteht nur aus bestätigten Aufenthalten', () => {
    // Die Abfrage, aus der die Belegungszahl wird, fragt nach „bestätigt".
    const zaehlung = lauf.slice(lauf.indexOf('const alt = await'), lauf.indexOf('const jeTag'))
    expect(zaehlung).toContain('bestaetigtAm: { not: null }')
  })

  it('Unbestätigtes geht VOR der Zählung, nach der Protokollfrist', () => {
    const weg = lauf.indexOf('bestaetigtAm: null, datum: { lt: protokollTag }')
    const zaehlung = lauf.indexOf('const alt = await')
    expect(weg).toBeGreaterThan(0)
    expect(weg).toBeLessThan(zaehlung)
  })

  it('die Meldung „nicht erschienen" steht im Katalog und hat eine kurze Frist', () => {
    const d = KINDER_DATENARTEN.find(x => x.id === 'meldungen')!
    expect(d.modelle).toEqual(['KindMeldung'])
    expect(d.behandlung).toBe('loeschen')
    expect(d.wann).toMatch(/Protokollfrist/)
  })
})

describe('§326 Notizen im Gruppenbuch fallen auf jedem Weg', () => {
  /*
   * Eine Notiz hängt an einer Gruppe und einem Tag, nicht an einem Kind — die
   * Wächter, die Modelle mit `kindId` zählen, sehen sie nicht. Was sie nicht
   * sehen können, wird hier eigens festgehalten. Dass die Notizen dann
   * wirklich weg sind, prüft `pruefungen/ah-kita-gruppenbuch` gegen eine
   * echte Datenbank.
   */
  const quelle = readFileSync(join(process.cwd(), 'src/lib/kita/loeschkonzept.ts'), 'utf8')
  const stueck = (anfang: string, ende: string) => {
    const a = quelle.indexOf(anfang)
    const e = quelle.indexOf(ende, a + anfang.length)
    expect(a, `„${anfang}" nicht gefunden`).toBeGreaterThan(0)
    expect(e, `„${ende}" nicht gefunden`).toBeGreaterThan(a)
    return quelle.slice(a, e)
  }
  const aufraeumen = stueck('export async function kitaAufraeumen', 'const unterwegs = new Set')
  const alles = stueck('export async function kitaDatenEntfernen', '\n}\n')
  const d = KINDER_DATENARTEN.find(x => x.id === 'gruppenbuch')!

  it('stehen im Katalog — ohne Modell am Kind, mit der Frist der Anwesenheiten', () => {
    expect(d).toBeDefined()
    expect(d.modelle).toEqual([])
    expect(d.behandlung).toBe('loeschen')
    expect(d.wann).toMatch(/Aufbewahrungsfrist/)
    expect(d.grundlage).toMatch(/§47 Abs\. 2 SGB VIII/)
  })

  it('der Katalog verspricht nichts über ein einzelnes Kind — und sagt, dass der Text beim Zurückziehen sofort geht', () => {
    expect(d.beschreibung).toMatch(/nicht zu einem einzelnen Kind/)
    expect(d.wann).toMatch(/zurückgezogen[^.]*sofort gelöscht/)
    // Wer geschrieben hat, steht dabei — das gehört in die Beschreibung, sonst fehlte es im Verzeichnis.
    expect(d.beschreibung).toMatch(/Name der\s+Person, die es geschrieben hat/)
  })

  it('das tägliche Aufräumen löscht sie bis zum Stichtag — in der Transaktion, nach den Aufenthalten', () => {
    expect(aufraeumen).toMatch(/db\.kitaGruppenbuchnotiz\.deleteMany\(\{\s*where: \{ customerId, datum: \{ lte: grenze \} \},?\s*\}\)/)
    expect(aufraeumen.indexOf('db.kitaGruppenbuchnotiz.deleteMany('))
      .toBeGreaterThan(aufraeumen.indexOf('bericht.aufenthalteAnonymisiert = '))
  })

  it('GEGENPROBE: Mit einer anderen Grenze oder ohne den Träger fiele es auf', () => {
    const muster = /db\.kitaGruppenbuchnotiz\.deleteMany\(\{\s*where: \{ customerId, datum: \{ lte: grenze \} \},?\s*\}\)/
    // Genau die Zeile der Notizen verändert — nicht „die vor Schritt 2": Ein neuer Schritt dazwischen (§327)
    // hat diese Gegenprobe einmal ins Leere laufen lassen, und sie ist dabei rot geworden, wie sie soll.
    const zeile = 'db.kitaGruppenbuchnotiz.deleteMany({\n      where: { customerId, datum: { lte: grenze } },'
    expect(aufraeumen.split(zeile).length).toBe(2)
    expect(muster.test(aufraeumen.replace(zeile, zeile.replace('lte', 'lt')))).toBe(false)
    expect(muster.test('db.kitaGruppenbuchnotiz.deleteMany({ where: { datum: { lte: grenze } } })')).toBe(false)
  })

  it('wird der Bestand eines Trägers entfernt, gehen alle', () => {
    expect(alles).toMatch(/db\.kitaGruppenbuchnotiz\.deleteMany\(\{\s*where: \{ customerId \},?\s*\}\)/)
  })
})

describe('§327 Frühere Betreuungszeiten gehen mit dem, wofür sie da sind', () => {
  const quelle = readFileSync(join(process.cwd(), 'src/lib/kita/loeschkonzept.ts'), 'utf8')
  const stueck = (anfang: string, ende: string) => {
    const a = quelle.indexOf(anfang)
    const e = quelle.indexOf(ende, a + anfang.length)
    expect(a, `„${anfang}" nicht gefunden`).toBeGreaterThan(0)
    expect(e, `„${ende}" nicht gefunden`).toBeGreaterThan(a)
    return quelle.slice(a, e)
  }
  const aufraeumen = stueck('export async function kitaAufraeumen', 'const unterwegs = new Set')
  const einKind = stueck('export async function kindRestlosEntfernen', '/**\n * Was über ein Kind')

  it('stehen bei den Stammdaten im Katalog — und in der Sprache der Eltern', () => {
    const d = KINDER_DATENARTEN.find(x => x.id === 'stammdaten')!
    expect(d.modelle).toContain('KindBetreuungsstand')
    expect(d.beschreibung).toMatch(/auch die früher vereinbarten/)
  })

  it('das tägliche Aufräumen löscht Fassungen, die nur für Tage bis zum Stichtag galten', () => {
    expect(aufraeumen).toMatch(/db\.kindBetreuungsstand\.deleteMany\(\{\s*where: \{ customerId, gueltigBis: \{ lte: grenze \} \},?\s*\}\)/)
  })

  it('GEGENPROBE: Eine Fassung, die bis NACH dem Stichtag galt, träfe das Muster nicht', () => {
    const muster = /db\.kindBetreuungsstand\.deleteMany\(\{\s*where: \{ customerId, gueltigBis: \{ lte: grenze \} \},?\s*\}\)/
    const zeile = 'db.kindBetreuungsstand.deleteMany({\n      where: { customerId, gueltigBis: { lte: grenze } },'
    expect(aufraeumen.split(zeile).length).toBe(2)
    expect(muster.test(aufraeumen.replace(zeile, zeile.replace('lte: grenze', 'lte: heute')))).toBe(false)
    expect(muster.test(aufraeumen.replace(zeile, zeile.replace('customerId, ', '')))).toBe(false)
  })

  it('geht ein Kind, gehen sie mit — beim täglichen Aufräumen und beim restlosen Entfernen', () => {
    expect(aufraeumen).toMatch(/db\.kindBetreuungsstand\.deleteMany\(\{ where: \{ kindId: kind\.id \} \}\)/)
    expect(einKind).toMatch(/db\.kindBetreuungsstand\.deleteMany\(\{ where: \{ kindId \} \}\)/)
  })

  it('die Auskunft nennt sie in Worten', () => {
    expect(typeof AUSKUNFT_LESER.KindBetreuungsstand).toBe('function')
    expect(quelle).toMatch(/keine eingetragen/)
  })
})

describe('§328 Die weiteren Angaben der Akte gehen mit dem Ende der Betreuung', () => {
  const quelle = readFileSync(join(process.cwd(), 'src/lib/kita/loeschkonzept.ts'), 'utf8')
  const stueck = (anfang: string, ende: string) => {
    const a = quelle.indexOf(anfang)
    const e = quelle.indexOf(ende, a + anfang.length)
    expect(a, `„${anfang}" nicht gefunden`).toBeGreaterThan(0)
    expect(e, `„${ende}" nicht gefunden`).toBeGreaterThan(a)
    return quelle.slice(a, e)
  }
  const aufraeumen = stueck('export async function kitaAufraeumen', 'const unterwegs = new Set')
  const einKind = stueck('export async function kindRestlosEntfernen', '/**\n * Was über ein Kind')
  const bestand = stueck('export async function kitaDatenEntfernen', 'export const AUFGERAEUMTE_MODELLE')

  it('stehen als eigene Datenart im Katalog — gelöscht, nicht anonymisiert, und in der Sprache der Eltern', () => {
    const d = KINDER_DATENARTEN.find(x => x.id === 'aktenfelder')!
    expect(d.modelle).toEqual(['KindAktenwert'])
    expect(d.behandlung).toBe('loeschen')
    expect(d.wann).toMatch(/Mit dem Ende der Betreuung/)
    expect(d.beschreibung).toMatch(/legt der Träger fest/)
    expect(d.beschreibung).toMatch(/Einwilligung/)
  })

  it('das Feld selbst ist KEIN Datum eines Kindes: Es steht in keiner Datenart — aber im Bestand des Trägers', () => {
    expect(KINDER_DATENARTEN.flatMap(d => d.modelle)).not.toContain('KitaAktenfeld')
    expect(bestand).toMatch(/entfernt\.KitaAktenfeld = \(await db\.kitaAktenfeld\.deleteMany\(\{ where: \{ customerId \} \}\)\)\.count/)
    expect(bestand).toMatch(/entfernt\.KindAktenwert = \(await db\.kindAktenwert\.deleteMany\(\{ where: \{ customerId \} \}\)\)\.count/)
  })

  it('GEGENPROBE: Im Bestand gehen die Einträge VOR den Feldern — sonst hingen sie einen Augenblick an nichts', () => {
    expect(bestand.indexOf('db.kindAktenwert.deleteMany')).toBeGreaterThan(0)
    expect(bestand.indexOf('db.kindAktenwert.deleteMany')).toBeLessThan(bestand.indexOf('db.kitaAktenfeld.deleteMany'))
  })

  it('der tägliche Lauf löscht sie für die Kinder, deren Betreuung geendet hat — nicht erst mit dem Kind', () => {
    const muster = /bericht\.aktenwerteGeloescht = \(await db\.kindAktenwert\.deleteMany\(\{\s*where: \{ kindId: \{ in: beendetIds \} \},?\s*\}\)\)\.count/
    expect(aufraeumen).toMatch(muster)
    // Im selben Schritt wie die Hinweise — vor der Frage, ob das Kind selbst schon gehen kann.
    expect(aufraeumen.search(muster)).toBeGreaterThan(aufraeumen.indexOf('bericht.hinweiseGeloescht'))
    expect(aufraeumen.search(muster)).toBeLessThan(aufraeumen.indexOf('// 5 ── Stammdaten'))
  })

  it('GEGENPROBE: Ohne die Einschränkung auf die beendeten Kinder träfe das Muster nicht', () => {
    const muster = /db\.kindAktenwert\.deleteMany\(\{\s*where: \{ kindId: \{ in: beendetIds \} \},?\s*\}\)/
    const zeile = 'where: { kindId: { in: beendetIds } },\n      })).count\n'
    expect(aufraeumen.split('bericht.aktenwerteGeloescht').length).toBe(2)
    const stelle = aufraeumen.slice(aufraeumen.indexOf('bericht.aktenwerteGeloescht'))
    expect(stelle.startsWith('bericht.aktenwerteGeloescht = (await db.kindAktenwert.deleteMany({\n        ' + zeile)).toBe(true)
    expect(muster.test(stelle.replace('{ kindId: { in: beendetIds } }', '{ customerId }'))).toBe(false)
  })

  it('geht ein Kind, gehen sie mit — beim täglichen Aufräumen und beim restlosen Entfernen', () => {
    expect(aufraeumen).toMatch(/db\.kindAktenwert\.deleteMany\(\{ where: \{ kindId: kind\.id \} \}\)/)
    expect(einKind).toMatch(/db\.kindAktenwert\.deleteMany\(\{ where: \{ kindId \} \}\)/)
  })

  it('die Auskunft nennt sie — unter dem Namen des Feldes, mit dem, worauf eine besondere Angabe beruht', () => {
    expect(typeof AUSKUNFT_LESER.KindAktenwert).toBe('function')
    const leser = stueck('  KindAktenwert: async id => {', '  KindKontakt: async id => {')
    for (const feld of ['angabe:', 'eintrag:', 'besondersGeschuetzt:', 'grundlage:', 'einwilligungAm:', 'eingetragenAm:']) expect(leser, feld).toContain(feld)
    expect(leser).toMatch(/'Einwilligung der Sorgeberechtigten'/)
  })
})

/*
 * §328 Der Bericht des täglichen Laufs auf dem Bildschirm.
 *
 * Die Seite „Fristen" zeigt nach „Jetzt aufräumen" je Zahl eine Zeile — aber nur für die Zahlen, die in ihrer
 * Liste der Beschriftungen stehen. Fehlt dort eine, löscht der Lauf, und niemand liest es. Die Gegenprobe (die
 * Beschriftung für die weiteren Angaben entfernt) fiel nicht auf: Nichts verband die Liste der Seite mit den
 * Zahlen des Laufs. Seit Stufe 2 ist jede neue Zahl von Hand in beide Listen eingetragen worden.
 */
describe('§328 Jede Zahl des täglichen Laufs steht mit Namen auf der Seite „Fristen"', () => {
  const lauf = readFileSync(join(process.cwd(), 'src/lib/kita/loeschkonzept.ts'), 'utf8')
  const seite = readFileSync(join(process.cwd(), 'src/components/kita/KitaFristen.tsx'), 'utf8')
  const zwischen = (quelle: string, anfang: string, ende: string) => {
    const a = quelle.indexOf(anfang)
    const e = quelle.indexOf(ende, a + anfang.length)
    expect(a, `„${anfang}" nicht gefunden`).toBeGreaterThan(-1)
    expect(e, `„${ende}" nicht gefunden`).toBeGreaterThan(a)
    return quelle.slice(a + anfang.length, e)
  }
  const zahlen = (stueck: string) => Array.from(stueck.matchAll(/^\s*(\w+): number$/gm), m => m[1])
  const namen = (stueck: string) => Array.from(stueck.matchAll(/^\s*(\w+): '/gm), m => m[1])
  const imBericht = zahlen(zwischen(lauf, 'export interface Aufraeumbericht {', '\n}'))
  const aufDerSeite = namen(zwischen(seite, 'const BERICHT_TEXT: Record<string, string> = {', '\n}'))

  it('der Lauf meldet Zahlen — und die Suche im Quelltext findet sie', () => {
    expect(imBericht.length).toBeGreaterThanOrEqual(15)
    expect(imBericht).toContain('aktenwerteGeloescht')
    expect(imBericht).toContain('aufenthalteAnonymisiert')
    expect(imBericht).not.toContain('customerId')
  })

  it('jede davon hat auf der Seite eine Beschriftung', () => {
    expect(imBericht.filter(z => !aufDerSeite.includes(z)), 'Diese Zahlen des Laufs zeigt die Seite nicht').toEqual([])
  })

  it('und die Seite beschriftet nichts, was der Lauf nicht meldet', () => {
    expect(aufDerSeite.filter(z => !imBericht.includes(z))).toEqual([])
    expect(new Set(aufDerSeite).size).toBe(aufDerSeite.length)
  })

  it('GEGENPROBE: Eine Zahl ohne Beschriftung fiele auf', () => {
    const ohne = namen(zwischen(seite, 'const BERICHT_TEXT: Record<string, string> = {', '\n}')
      .replace(/^\s*aktenwerteGeloescht: '.*\n/m, ''))
    expect(ohne.length).toBe(aufDerSeite.length - 1)
    expect(imBericht.filter(z => !ohne.includes(z))).toEqual(['aktenwerteGeloescht'])
  })

  it('die Seite zeigt GENAU die beschrifteten Zahlen — keine eigene, zweite Auswahl', () => {
    expect(seite).toContain('{Object.entries(BERICHT_TEXT).map(([feld, text]) => (')
  })
})

describe('§313 Was auf dem Telefon der Eltern liegt, steht im Verzeichnis', () => {
  const zugang = KINDER_DATENARTEN.find(d => d.id === 'elternzugang')!
  const anwesenheit = KINDER_DATENARTEN.find(d => d.id === 'anwesenheit')!

  it('beim Eltern-Zugang: die Vornamen und die wartenden Meldungen — und wie lange', () => {
    expect(zugang.beschreibung).toMatch(/Telefon/)
    expect(zugang.beschreibung).toMatch(/Vornamen/)
    expect(zugang.beschreibung).toMatch(/noch nicht übertragen/)
    expect(zugang.beschreibung).toMatch(/bis\s+zum Abmelden/)
  })

  it('es verspricht nicht mehr, als das Programm tut: Wartende Meldungen bleiben über das Abmelden hinaus', () => {
    // Sie gehen erst mit der Übertragung (oder der Abweisung) — nach dem
    // nächsten Anmelden. Stünde hier „beim Abmelden gelöscht", wäre es falsch.
    expect(zugang.beschreibung).toMatch(/bis sie übertragen oder abgewiesen ist/)
    expect(zugang.beschreibung).not.toMatch(/Meldungen?[^.]*beim Abmelden gelöscht/)
  })

  it('bei der Anwesenheit: dass vermerkt wird, WIE sie erfasst wurde — auch am Türschild', () => {
    expect(anwesenheit.beschreibung).toMatch(/Türschild/)
    expect(anwesenheit.beschreibung).toMatch(/von der Einrichtung/)
  })
})
