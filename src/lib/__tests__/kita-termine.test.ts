import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  TERMIN, tagPlus, monatePlus, vorkommen, letzterTagVon, istSerientag, terminPruefen, zeitraumPruefen,
  giltFuerGruppe, terminVergleich, type Terminregel, type Terminzeile,
} from '../kita/termine'
import { KINDER_DATENARTEN, tagVor } from '../kita/loeschkonzept'

/**
 * §346 Die Regeln der Termine — die Tage einer Serie, was eine Eingabe sein
 * darf, und was die Schnittstellen damit tun müssen.
 */

const HEUTE = '2026-12-09'
const regel = (mehr: Partial<Terminregel>): Terminregel => ({
  datum: '2026-12-09', bisDatum: null, wiederholung: 'keine', serieBis: null, ausfaelle: [], ...mehr,
})
const tage = (r: Terminregel, von: string, bis: string) => vorkommen(r, von, bis).map(v => v.tag)

describe('Tage zählen', () => {
  it('rechnet über Monats- und Jahresgrenzen', () => {
    expect(tagPlus('2026-12-31', 1)).toBe('2027-01-01')
    expect(tagPlus('2028-03-01', -1)).toBe('2028-02-29')
    expect(tagPlus('2026-03-29', 7)).toBe('2026-04-05')   // über die Zeitumstellung hinweg
  })
  it('„ein Monat später" ist derselbe Tag — oder der letzte des Monats, wenn es ihn nicht gibt', () => {
    expect(monatePlus('2026-01-15', 1)).toBe('2026-02-15')
    expect(monatePlus('2026-01-31', 1)).toBe('2026-02-28')
    expect(monatePlus('2026-01-31', 2)).toBe('2026-03-31')   // vom ERSTEN Tag aus — nicht am 28. hängen geblieben
    expect(monatePlus('2026-11-30', 3)).toBe('2027-02-28')
    expect(monatePlus('2028-02-29', 12)).toBe('2029-02-28')
    expect(monatePlus('2028-02-29', 48)).toBe('2032-02-29')
  })
})

describe('Die Tage eines Termins', () => {
  it('ein einzelner Termin: genau sein Tag, wenn er im Zeitraum liegt', () => {
    expect(tage(regel({}), '2026-12-09', '2026-12-09')).toEqual(['2026-12-09'])
    expect(tage(regel({}), '2026-12-01', '2026-12-31')).toEqual(['2026-12-09'])
    expect(tage(regel({}), '2026-12-10', '2026-12-31')).toEqual([])
    expect(tage(regel({}), '2026-12-01', '2026-12-08')).toEqual([])
  })
  it('ein mehrtägiger Termin zählt, sobald er den Zeitraum berührt — und steht einmal da, an seinem ersten Tag', () => {
    const fahrt = regel({ datum: '2026-06-08', bisDatum: '2026-06-12' })
    expect(vorkommen(fahrt, '2026-06-10', '2026-06-10')).toEqual([{ tag: '2026-06-08', bisTag: '2026-06-12', faelltAus: false }])
    expect(tage(fahrt, '2026-06-12', '2026-06-30')).toEqual(['2026-06-08'])
    expect(tage(fahrt, '2026-06-13', '2026-06-30')).toEqual([])
    expect(tage(fahrt, '2026-06-01', '2026-06-07')).toEqual([])
  })
  it('jede Woche: derselbe Wochentag, bis einschließlich zum Ende der Serie', () => {
    const ag = regel({ datum: '2026-12-09', wiederholung: 'woechentlich', serieBis: '2027-01-06' })
    expect(tage(ag, '2026-12-01', '2027-12-31')).toEqual(['2026-12-09', '2026-12-16', '2026-12-23', '2026-12-30', '2027-01-06'])
    // Das Ende liegt zwischen zwei Vorkommen: Das nächste findet nicht mehr statt.
    expect(tage({ ...ag, serieBis: '2027-01-05' }, '2026-12-01', '2027-12-31')).toHaveLength(4)
    // Der Zeitraum schneidet die Serie an beiden Seiten.
    expect(tage(ag, '2026-12-16', '2026-12-29')).toEqual(['2026-12-16', '2026-12-23'])
  })
  it('alle zwei Wochen, jeden Monat, jedes Jahr', () => {
    expect(tage(regel({ wiederholung: 'zweiwoechentlich', serieBis: '2027-01-20' }), '2026-01-01', '2027-12-31'))
      .toEqual(['2026-12-09', '2026-12-23', '2027-01-06', '2027-01-20'])
    expect(tage(regel({ datum: '2026-10-31', wiederholung: 'monatlich', serieBis: '2027-03-31' }), '2026-01-01', '2027-12-31'))
      .toEqual(['2026-10-31', '2026-11-30', '2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31'])
    expect(tage(regel({ datum: '2024-02-29', wiederholung: 'jaehrlich', serieBis: '2026-02-28' }), '2020-01-01', '2030-12-31'))
      .toEqual(['2024-02-29', '2025-02-28', '2026-02-28'])
  })
  it('ein ausgefallener Tag bleibt in der Liste — mit dem Vermerk', () => {
    const ag = regel({ wiederholung: 'woechentlich', serieBis: '2026-12-30', ausfaelle: ['2026-12-23'] })
    expect(vorkommen(ag, '2026-12-01', '2026-12-31')).toEqual([
      { tag: '2026-12-09', bisTag: null, faelltAus: false },
      { tag: '2026-12-16', bisTag: null, faelltAus: false },
      { tag: '2026-12-23', bisTag: null, faelltAus: true },
      { tag: '2026-12-30', bisTag: null, faelltAus: false },
    ])
  })
  it('ein verkehrter Zeitraum ergibt nichts, eine Serie ohne Ende hält nichts auf', () => {
    expect(tage(regel({}), '2026-12-31', '2026-12-01')).toEqual([])
    const ohneEnde = regel({ wiederholung: 'woechentlich', serieBis: null })
    expect(tage(ohneEnde, '2026-12-09', '2099-12-31').length).toBeLessThanOrEqual(TERMIN.serieTageHoechstens / 7 + 2)
  })
  it('nur ein Tag der Serie kann ausfallen', () => {
    const ag = regel({ wiederholung: 'woechentlich', serieBis: '2027-01-06' })
    expect(istSerientag(ag, '2026-12-16')).toBe(true)
    expect(istSerientag(ag, '2026-12-17')).toBe(false)
    expect(istSerientag(ag, '2027-01-13')).toBe(false)             // nach dem Ende
    expect(istSerientag({ ...ag, ausfaelle: ['2026-12-16'] }, '2026-12-16')).toBe(true)   // schon ausgefallen: weiter ein Serientag
    expect(istSerientag(regel({}), '2026-12-09')).toBe(false)      // ein einzelner Termin fällt nicht „aus" — er wird gelöscht
  })
})

describe('Der letzte Tag — daran hängt die Löschung', () => {
  it('einzeln: der Tag, mehrtägig: der letzte', () => {
    expect(letzterTagVon(regel({}))).toBe('2026-12-09')
    expect(letzterTagVon(regel({ bisDatum: '2026-12-12' }))).toBe('2026-12-12')
  })
  it('Serie: das letzte VORKOMMEN, nicht das eingetragene Ende', () => {
    expect(letzterTagVon(regel({ wiederholung: 'woechentlich', serieBis: '2027-01-08' }))).toBe('2027-01-06')
    expect(letzterTagVon(regel({ wiederholung: 'woechentlich', serieBis: '2027-01-06' }))).toBe('2027-01-06')
    expect(letzterTagVon(regel({ datum: '2026-01-31', wiederholung: 'monatlich', serieBis: '2026-03-15' }))).toBe('2026-02-28')
  })
})

describe('Was eine Eingabe sein darf', () => {
  const gut = { titel: 'Elternabend', datum: '2026-12-15' }
  const ok = (roh: Record<string, unknown>) => {
    const p = terminPruefen(roh, HEUTE)
    if (!p.ok) throw new Error(p.text)
    return p.wert
  }
  const nein = (roh: Record<string, unknown>) => {
    const p = terminPruefen(roh, HEUTE)
    return p.ok ? null : p.text
  }

  it('das Wenigste genügt — und bekommt die Voreinstellungen', () => {
    expect(ok(gut)).toEqual({
      art: 'termin', titel: 'Elternabend', beschreibung: null, ort: null, datum: '2026-12-15', bisDatum: null,
      von: null, bis: null, wiederholung: 'keine', serieBis: null, fuerEltern: true, teilnahme: 'alle', unitIds: [],
    })
  })
  it('Text wird getrimmt, Leeres wird leer, zu Langes wird abgewiesen statt gekürzt', () => {
    expect(ok({ ...gut, titel: '  Sommerfest  ', ort: '   ', beschreibung: ' Bitte Kuchen mitbringen. ' }))
      .toMatchObject({ titel: 'Sommerfest', ort: null, beschreibung: 'Bitte Kuchen mitbringen.' })
    expect(nein({ ...gut, titel: 'ab' })).toMatch(/Titel/)
    expect(nein({ ...gut, titel: 'x'.repeat(TERMIN.titel.bis + 1) })).toMatch(/höchstens 120/)
    expect(ok({ ...gut, titel: 'x'.repeat(TERMIN.titel.bis) }).titel).toHaveLength(120)
    expect(nein({ ...gut, beschreibung: 'x'.repeat(TERMIN.beschreibung.bis + 1) })).toMatch(/Beschreibung/)
    expect(nein({ ...gut, ort: 'x'.repeat(TERMIN.ort.bis + 1) })).toMatch(/Ort/)
    expect(nein({ ...gut, titel: 17 })).toMatch(/Titel/)
  })
  it('der Tag muss ein Tag sein', () => {
    expect(nein({ titel: 'Elternabend' })).toMatch(/Tag/)
    expect(nein({ ...gut, datum: '2026-02-31' })).toMatch(/Tag/)
    expect(nein({ ...gut, datum: '15.12.2026' })).toMatch(/Tag/)
  })
  it('über mehrere Tage: der letzte nicht vor dem ersten, höchstens 42 Tage, derselbe Tag ist kein „bis"', () => {
    expect(ok({ ...gut, bisDatum: '2026-12-18' }).bisDatum).toBe('2026-12-18')
    expect(ok({ ...gut, bisDatum: '2026-12-15' }).bisDatum).toBeNull()
    expect(nein({ ...gut, bisDatum: '2026-12-14' })).toMatch(/vor dem ersten/)
    expect(ok({ ...gut, bisDatum: tagPlus('2026-12-15', 41) }).bisDatum).toBe('2027-01-25')
    expect(nein({ ...gut, bisDatum: tagPlus('2026-12-15', 42) })).toMatch(/höchstens 42 Tage/)
  })
  it('Uhrzeiten: ein Beginn allein geht, ein Ende allein nicht, und das Ende liegt nach dem Beginn', () => {
    expect(ok({ ...gut, von: '19:00' })).toMatchObject({ von: '19:00', bis: null })
    expect(ok({ ...gut, von: '19:00', bis: '20:30' })).toMatchObject({ von: '19:00', bis: '20:30' })
    expect(nein({ ...gut, bis: '20:30' })).toMatch(/ohne Beginn/)
    expect(nein({ ...gut, von: '19:00', bis: '19:00' })).toMatch(/nicht nach dem Beginn/)
    expect(nein({ ...gut, von: '19:00', bis: '18:00' })).toMatch(/nicht nach dem Beginn/)
    expect(nein({ ...gut, von: '25:00' })).toMatch(/Beginn/)
    expect(nein({ ...gut, von: '19:00', bis: '7 Uhr' })).toMatch(/Ende/)
    // Über mehrere Tage gilt der Beginn am ersten, das Ende am letzten Tag.
    expect(ok({ ...gut, bisDatum: '2026-12-18', von: '08:00', bis: '07:30' })).toMatchObject({ von: '08:00', bis: '07:30' })
  })
  it('eine Serie braucht ein Ende — nach dem ersten Tag, höchstens zwei Jahre, und nicht über mehrere Tage', () => {
    expect(ok({ ...gut, wiederholung: 'woechentlich', serieBis: '2027-03-31' })).toMatchObject({ wiederholung: 'woechentlich', serieBis: '2027-03-31' })
    expect(nein({ ...gut, wiederholung: 'woechentlich' })).toMatch(/braucht ein Ende/)
    expect(nein({ ...gut, wiederholung: 'woechentlich', serieBis: '2026-12-15' })).toMatch(/nicht nach ihrem ersten Tag/)
    expect(ok({ ...gut, wiederholung: 'woechentlich', serieBis: tagPlus('2026-12-15', 731) }).serieBis).toBe('2028-12-15')
    expect(nein({ ...gut, wiederholung: 'woechentlich', serieBis: tagPlus('2026-12-15', 732) })).toMatch(/höchstens zwei Jahre/)
    expect(nein({ ...gut, wiederholung: 'woechentlich', serieBis: '2027-03-31', bisDatum: '2026-12-17' })).toMatch(/lässt sich nicht wiederholen/)
    expect(nein({ ...gut, wiederholung: 'taeglich', serieBis: '2027-03-31' })).toMatch(/Wiederholung/)
    // Ohne Wiederholung wird ein mitgeschicktes Ende nicht gespeichert.
    expect(ok({ ...gut, serieBis: '2027-03-31' }).serieBis).toBeNull()
  })
  it('Art, Sichtbarkeit und Gruppen', () => {
    expect(ok({ ...gut, art: 'ag' }).art).toBe('ag')
    expect(nein({ ...gut, art: 'schliesstag' })).toMatch(/Art/)
    expect(ok({ ...gut, fuerEltern: false }).fuerEltern).toBe(false)
    expect(nein({ ...gut, fuerEltern: 'nein' })).toMatch(/ja oder nein/)
    expect(ok({ ...gut, unitIds: ['g1', 'g2', 'g1'] }).unitIds).toEqual(['g1', 'g2'])
    expect(nein({ ...gut, unitIds: 'g1' })).toMatch(/Gruppen/)
    expect(nein({ ...gut, unitIds: ['g1', 7] })).toMatch(/Gruppen/)
    expect(nein({ ...gut, unitIds: [''] })).toMatch(/Gruppen/)
  })
  it('was der tägliche Lauf sofort wieder löschen würde, wird nicht angenommen', () => {
    const grenze = tagPlus(HEUTE, -TERMIN.aufbewahrungTage)
    expect(ok({ ...gut, datum: grenze }).datum).toBe(grenze)
    expect(nein({ ...gut, datum: tagPlus(grenze, -1) })).toMatch(/mehr als ein Jahr zurück/)
    // Eine alte Serie, die noch läuft, ist kein alter Termin.
    expect(ok({ ...gut, datum: '2025-09-03', wiederholung: 'woechentlich', serieBis: '2027-07-14' }).datum).toBe('2025-09-03')
  })
})

describe('Der Zeitraum einer Abfrage', () => {
  it('ohne Angabe: von heute an so viele Tage voraus', () => {
    expect(zeitraumPruefen(null, null, HEUTE, 120)).toEqual({ ok: true, von: HEUTE, bis: tagPlus(HEUTE, 120) })
    expect(zeitraumPruefen('2026-11-01', '', HEUTE, 30)).toEqual({ ok: true, von: '2026-11-01', bis: '2026-12-01' })
  })
  it('weist ab, was kein Tag ist, was verkehrt herum ist und was zu lang ist', () => {
    expect(zeitraumPruefen('gestern', null, HEUTE, 120).ok).toBe(false)
    expect(zeitraumPruefen(null, '2026-13-01', HEUTE, 120).ok).toBe(false)
    expect(zeitraumPruefen('2026-12-10', '2026-12-09', HEUTE, 120).ok).toBe(false)
    expect(zeitraumPruefen('2026-01-01', tagPlus('2026-01-01', TERMIN.spanneHoechstens), HEUTE, 120).ok).toBe(true)
    expect(zeitraumPruefen('2026-01-01', tagPlus('2026-01-01', TERMIN.spanneHoechstens + 1), HEUTE, 120).ok).toBe(false)
  })
})

describe('Für wen ein Termin gilt, und in welcher Reihenfolge er steht', () => {
  it('ohne Gruppen gilt er dem ganzen Haus — auch einem Kind ohne Gruppe', () => {
    expect(giltFuerGruppe([], 'g1')).toBe(true)
    expect(giltFuerGruppe([], null)).toBe(true)
    expect(giltFuerGruppe(['g1', 'g2'], 'g2')).toBe(true)
    expect(giltFuerGruppe(['g1', 'g2'], 'g3')).toBe(false)
    expect(giltFuerGruppe(['g1'], null)).toBe(false)
  })
  it('nach Tag, darin Ganztägiges zuerst, dann nach Beginn, dann nach Titel', () => {
    const z = (id: string, tag: string, von: string | null, titel: string) => ({ id, tag, von, titel }) as Terminzeile
    const liste = [z('d', '2026-12-10', null, 'Zoo'), z('c', '2026-12-09', '15:00', 'AG'), z('b', '2026-12-09', '08:00', 'Frühstück'),
      z('a', '2026-12-09', null, 'Projekttag'), z('e', '2026-12-09', '08:00', 'Ausflug')]
    expect(liste.sort(terminVergleich).map(x => x.id)).toEqual(['a', 'e', 'b', 'c', 'd'])
  })
})

describe('Wächter am Quelltext der Schnittstellen', () => {
  const lies = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')
  const sammeln = lies('src/app/api/kita/termine/route.ts')
  const einzeln = lies('src/app/api/kita/termine/[id]/route.ts')
  const eltern = lies('src/app/api/eltern/termine/route.ts')
  const daten = lies('src/lib/kita/terminedaten.ts')

  it('Anlegen und Ändern prüfen mit DERSELBEN Funktion', () => {
    expect(sammeln).toContain('terminAnnehmen(')
    expect(einzeln).toContain('terminAnnehmen(')
    // … und keine der beiden ruft die Regeln daran vorbei auf.
    expect(sammeln).not.toContain('terminPruefen(')
    expect(einzeln).not.toContain('terminPruefen(')
  })
  it('geschrieben wird nur von der Leitung, gelesen vom Team — und nie an der Edition vorbei', () => {
    expect(sammeln.match(/requireKita\(req, KITA_TEAM\)/g)).toHaveLength(1)      // GET
    expect(sammeln.match(/requireKita\(req, KITA_LEITUNG\)/g)).toHaveLength(1)   // POST
    expect(einzeln.match(/requireKita\(req, KITA_LEITUNG\)/g)).toHaveLength(2)   // PATCH, DELETE
    expect(einzeln).not.toContain('KITA_TEAM')
    expect(eltern).toContain('requireEltern(req)')
    for (const quelle of [sammeln, einzeln, eltern]) expect(quelle).not.toContain('requireRole(')
  })
  it('ein einzelner Termin wird nur über Träger UND Haus gefunden', () => {
    expect(einzeln).toMatch(/findFirst\(\{\s*where: \{ id, customerId: k\.customerId, locationId: \{ in: k\.standortIds \} \},?\s*\}\)/)
    // Kein zweiter Weg zu einer Zeile an dieser Prüfung vorbei.
    expect(einzeln).not.toMatch(/kitaTermin\.findUnique/)
  })
  it('die Eltern bekommen nur, was für Eltern bestimmt ist — und die Anfrage wählt nichts aus', () => {
    expect(daten).toMatch(/nurFuerEltern: true/)
    expect(eltern).not.toMatch(/locationId|unitId|kindId/)
  })
  it('das Haus eines Termins lässt sich beim Ändern nicht wechseln', () => {
    expect(einzeln).toContain('locationId: termin.locationId')
    expect(einzeln).not.toMatch(/b\.locationId/)
  })
})

describe('Termine im Löschkonzept', () => {
  /*
   * `KitaTermin` hat keine `kindId` — der Wächter über die Modelle mit Personenbezug (`dsgvo-katalog.test.ts`)
   * sieht es deshalb nicht. Dass die Termine trotzdem auf jedem Weg verschwinden, steht hier.
   */
  const quelle = readFileSync(join(process.cwd(), 'src/lib/kita/loeschkonzept.ts'), 'utf8')
  const stueck = (anfang: string, ende: string) => {
    const a = quelle.indexOf(anfang)
    const e = quelle.indexOf(ende, a + anfang.length)
    expect(a, `„${anfang}" nicht gefunden`).toBeGreaterThan(-1)
    expect(e, `„${ende}" nicht gefunden`).toBeGreaterThan(a)
    return quelle.slice(a, e)
  }
  const aufraeumen = stueck('export async function kitaAufraeumen', 'const unterwegs = new Set')
  const alles = stueck('export async function kitaDatenEntfernen', '\n}\n')
  const d = KINDER_DATENARTEN.find(x => x.id === 'termine')!

  it('der Katalog nennt sie, mit ihrer Frist — und verspricht nichts über ein einzelnes Kind', () => {
    expect(d).toBeTruthy()
    expect(d.modelle).toEqual([])
    expect(d.behandlung).toBe('loeschen')
    expect(d.beschreibung).toMatch(/nicht zu einem einzelnen Kind/)
    expect(d.wann).toContain(`${TERMIN.aufbewahrungTage} Tage nach dem letzten Tag`)
    // Die Frist ist gesetzt, nicht hergeleitet — und der Katalog sagt das.
    expect(d.grundlage).toBeUndefined()
    expect(d.begruendung).toMatch(/gesetzt, nicht aus einem Gesetz hergeleitet/)
  })

  /*
   * §353 Bis dahin stand hier EINE Anweisung: `deleteMany` mit der Grenze am
   * letzten Tag. Seit an einem Termin eine Liste von Kindern hängen kann,
   * werden erst die alten Termine GESUCHT (mit derselben Grenze), dann ihre
   * Listen gelöscht, dann sie selbst — nach ihren Kennungen. Die Grenze steht
   * weiter an genau einer Stelle; stünde sie an zweien, liefe eine davon
   * irgendwann anders, und es blieben Listen ohne Termin liegen.
   */
  const muster = /const alteTermine = \(await db\.kitaTermin\.findMany\(\{\s*where: \{ customerId, letzterTag: \{ lt: terminGrenze \} \}, select: \{ id: true \},\s*\}\)\)\.map\(t => t\.id\)/
  it('das tägliche Aufräumen löscht, was länger als die Frist vorbei ist — in der Transaktion, am LETZTEN Tag gemessen', () => {
    expect(aufraeumen).toMatch(muster)
    expect(aufraeumen).toMatch(
      /bericht\.termineGeloescht = \(await db\.kitaTermin\.deleteMany\(\{\s*where: \{ customerId, id: \{ in: alteTermine \} \},?\s*\}\)\)\.count/)
    expect(aufraeumen).toContain('const terminGrenze = tagVor(heute, TERMIN.aufbewahrungTage)')
    expect(aufraeumen.indexOf('db.kitaTermin.deleteMany(')).toBeGreaterThan(aufraeumen.indexOf('prisma.$transaction('))
    expect(aufraeumen.indexOf('db.kitaTermin.deleteMany(')).toBeLessThan(aufraeumen.indexOf('return bericht'))
  })
  it('GEGENPROBE: am ersten Tag gemessen, mit „bis einschließlich" oder ohne den Träger fiele es auf', () => {
    const zeile = 'where: { customerId, letzterTag: { lt: terminGrenze } }, select: { id: true },'
    expect(aufraeumen.split(zeile).length).toBe(2)
    expect(muster.test(aufraeumen.replace(zeile, zeile.replace('letzterTag', 'datum')))).toBe(false)
    expect(muster.test(aufraeumen.replace(zeile, zeile.replace('lt:', 'lte:')))).toBe(false)
    expect(muster.test(aufraeumen.replace(zeile, zeile.replace('customerId, ', '')))).toBe(false)
  })
  it('die Grenze des Aufräumens ist die Grenze des Anlegens: Was angenommen wird, bleibt bis morgen', () => {
    const heute = '2026-12-09'
    const grenze = tagVor(heute, TERMIN.aufbewahrungTage)
    expect(grenze).toBe(tagPlus(heute, -TERMIN.aufbewahrungTage))
    // Der älteste Tag, den die Schnittstelle annimmt, ist genau die Grenze — gelöscht wird erst, was DAVOR liegt.
    expect(terminPruefen({ titel: 'Elternabend', datum: grenze }, heute).ok).toBe(true)
    expect(grenze < grenze).toBe(false)
    expect(terminPruefen({ titel: 'Elternabend', datum: tagPlus(grenze, -1) }, heute).ok).toBe(false)
  })
  it('wird der Bestand eines Trägers entfernt, gehen alle', () => {
    expect(alles).toMatch(/entfernt\.KitaTermin = \(await db\.kitaTermin\.deleteMany\(\{ where: \{ customerId \} \}\)\)\.count/)
  })
})

describe('Wächter an den Oberflächen', () => {
  const lies = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')
  const lesen = lies('src/lib/kita/terminedaten.ts')
  const leitung = lies('src/components/kita/KitaTermine.tsx')
  const elternseite = lies('src/components/eltern/ElternTermine.tsx')
  const rahmen = lies('src/components/eltern/ElternRahmen.tsx')

  it('die Zeile der Liste trägt den ERSTEN Tag des Termins — und die Maske zum Ändern nimmt ihn, nicht den Tag der Zeile', () => {
    // Mit dem Tag der Zeile gefüllt, verschöbe die Maske den Anfang einer Serie auf den Tag, auf den jemand geklickt hat.
    expect(lesen).toContain('tag: v.tag, bisTag: v.bisTag, datum: t.datum,')
    expect(leitung).toContain('datum: t.datum, bisDatum:')
    expect(leitung).not.toMatch(/datum: t\.tag\b/)
  })

  it('was an die Eltern geht, wird Feld für Feld aufgezählt — ohne Gruppen, Haus, „für Eltern" und den ersten Tag', () => {
    const block = lesen.slice(lesen.indexOf('ergebnis.push({'), lesen.indexOf('return ergebnis'))
    expect(block).toContain('kinder: betroffen.map(k => k.vorname)')
    for (const feld of ['unitIds', 'gruppen', 'locationId', 'fuerEltern', 'serieBis', 'datum:']) expect(block).not.toContain(feld)
    // Aufgezählt, nicht durchgereicht: Mit `...z` ginge jedes neue Feld der Zeile von selbst an die Eltern.
    expect(block).not.toContain('...z')
  })

  it('EINE Darstellung für Leitung, Team und Eltern', () => {
    expect(leitung).toContain("import { Terminliste, type Terminanzeige } from './Terminliste'")
    expect(elternseite).toContain("import { Terminliste, type Terminanzeige } from '@/components/kita/Terminliste'")
    expect(lies('src/app/employee/gruppe/page.tsx')).toContain('<KitaTermine kompakt />')
  })

  it('die Knöpfe der Leitung hängen an der Antwort des Servers UND an der Fassung — die kurze Fassung des Teams hat keine', () => {
    expect(leitung).toContain('aktionen={d.darfSchreiben && !kompakt ? t => {')
    expect(leitung).toContain('{d.darfSchreiben && !kompakt && (')
  })

  // §349 Bis dahin drei Einträge in drei Spalten; mit den Abstimmungen sind es vier.
  it('Eltern haben „Termine" in ihrer Leiste — vier Einträge in vier Spalten', () => {
    expect(rahmen).toContain("{ href: '/eltern/termine', text: 'Termine', icon: CalendarDays, aktiv: pfad.startsWith('/eltern/termine') }")
    expect(rahmen).toContain('grid grid-cols-4')
    expect(rahmen).not.toContain('grid grid-cols-3')
  })

  it('die Seite der Eltern fragt ohne jede Angabe — kein Haus, keine Gruppe, kein Kind in der Adresse', () => {
    expect(elternseite).toContain("fetch('/api/eltern/termine')")
    expect(elternseite).not.toMatch(/api\/eltern\/termine\?/)
  })
})
