import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import {
  TEILNAHMEN, terminPruefen, terminBetrifftKind, kannTeilnehmen, teilnahmeAenderung, findetStattAm,
  tagesteilnahmen, type Terminregel, type Tagestermin,
} from '../kita/termine'
import { KINDER_DATENARTEN, AUFGERAEUMTE_MODELLE } from '../kita/loeschkonzept'
import { ZUGRIFFSARTEN } from '../kita/zugriffsarten'
import { auskunftsfeldBekannt, auskunftswert } from '../kita/auskunftsworte'

/**
 * §353 Wer an einem Termin teilnimmt — die Regeln, und was die Schnittstellen
 * und das Löschkonzept damit tun müssen.
 *
 * Was eine Datenbank braucht (wer wirklich was sieht, was wirklich gelöscht
 * wird), beweist `pruefungen/an-kita-teilnahme.mjs`. Hier steht, was sich
 * rechnen lässt — und als Wächter am Quelltext, was sich dort nicht auslösen
 * lässt, ohne den Demo-Träger zu entfernen.
 */

const HEUTE = '2026-12-10'
const gut = { titel: 'Schach-AG', datum: '2026-12-15' }
const wert = (roh: Record<string, unknown>) => {
  const p = terminPruefen(roh, HEUTE)
  if (!p.ok) throw new Error(p.text)
  return p.wert
}
const nein = (roh: Record<string, unknown>) => {
  const p = terminPruefen(roh, HEUTE)
  return p.ok ? '' : p.text
}

describe('Wen ein Termin betrifft — die Eingabe', () => {
  it('ohne Angabe betrifft er alle; „auswahl" muss dastehen', () => {
    expect(TEILNAHMEN).toEqual(['alle', 'auswahl'])
    expect(wert(gut).teilnahme).toBe('alle')
    expect(wert({ ...gut, teilnahme: null }).teilnahme).toBe('alle')
    expect(wert({ ...gut, teilnahme: '' }).teilnahme).toBe('alle')
    expect(wert({ ...gut, teilnahme: 'alle' }).teilnahme).toBe('alle')
    expect(wert({ ...gut, teilnahme: 'auswahl' }).teilnahme).toBe('auswahl')
  })
  it('etwas anderes als die beiden Worte wird abgewiesen, nicht zu „alle" gemacht', () => {
    for (const falsch of ['liste', 'ALLE', 'Auswahl', 1, true, ['auswahl'], {}]) {
      expect(nein({ ...gut, teilnahme: falsch })).toMatch(/alle oder ausgewählte Kinder/)
    }
  })
})

describe('Betrifft ein Termin dieses Kind? (was Eltern sehen)', () => {
  const haus = 'haus-1'
  const z = (mehr: Partial<Parameters<typeof terminBetrifftKind>[0]> = {}) => ({
    locationId: haus, tag: '2026-12-15', bisTag: null, ganzesHaus: true, unitIds: [] as string[], teilnahme: 'alle', ...mehr,
  })
  const kind = (mehr: Partial<Parameters<typeof terminBetrifftKind>[1]> = {}) => ({
    locationId: haus, betreuungVon: '2025-08-01', betreuungBis: null, ...mehr,
  })

  it('ohne Liste: das ganze Haus — oder die Gruppe am Tag; die Liste spielt keine Rolle', () => {
    expect(terminBetrifftKind(z(), kind(), null, false)).toBe(true)
    expect(terminBetrifftKind(z({ ganzesHaus: false, unitIds: ['g1'] }), kind(), 'g1', false)).toBe(true)
    expect(terminBetrifftKind(z({ ganzesHaus: false, unitIds: ['g1'] }), kind(), 'g2', false)).toBe(false)
    expect(terminBetrifftKind(z({ ganzesHaus: false, unitIds: ['g1'] }), kind(), null, false)).toBe(false)
    // Stünde das Kind (aus welchem Grund auch immer) auf einer Liste, macht das aus dem Gruppentermin keinen für es.
    expect(terminBetrifftKind(z({ ganzesHaus: false, unitIds: ['g1'] }), kind(), 'g2', true)).toBe(false)
  })
  it('mit Liste zählt die Liste — und nur sie', () => {
    const ag = z({ teilnahme: 'auswahl' })
    expect(terminBetrifftKind(ag, kind(), 'g1', true)).toBe(true)
    // Das ganze Haus ist gemeint, das Kind steht nicht darauf: betrifft es nicht.
    expect(terminBetrifftKind(ag, kind(), 'g1', false)).toBe(false)
    // Für die Bären gedacht; das Fuchskind steht darauf, das Bärenkind nicht.
    const fuerBaeren = z({ teilnahme: 'auswahl', ganzesHaus: false, unitIds: ['baeren'] })
    expect(terminBetrifftKind(fuerBaeren, kind(), 'fuechse', true)).toBe(true)
    expect(terminBetrifftKind(fuerBaeren, kind(), 'baeren', false)).toBe(false)
  })
  it('ein Wort, das es nicht gibt, gilt als Liste — nicht als „alle"', () => {
    expect(terminBetrifftKind(z({ teilnahme: 'kaputt' }), kind(), 'g1', false)).toBe(false)
    expect(terminBetrifftKind(z({ teilnahme: 'kaputt' }), kind(), 'g1', true)).toBe(true)
  })
  it('das Haus und die Betreuung gelten immer — auch für ein Kind auf der Liste', () => {
    const ag = z({ teilnahme: 'auswahl' })
    expect(terminBetrifftKind(ag, kind({ locationId: 'haus-2' }), null, true)).toBe(false)
    expect(terminBetrifftKind(ag, kind({ betreuungBis: '2026-12-14' }), null, true)).toBe(false)
    expect(terminBetrifftKind(ag, kind({ betreuungBis: '2026-12-15' }), null, true)).toBe(true)
    expect(terminBetrifftKind(ag, kind({ betreuungVon: '2026-12-16' }), null, true)).toBe(false)
    expect(terminBetrifftKind(ag, kind({ betreuungVon: '2026-12-15' }), null, true)).toBe(true)
  })
  it('über mehrere Tage: betreut an wenigstens einem davon', () => {
    const fahrt = z({ teilnahme: 'auswahl', tag: '2026-12-14', bisTag: '2026-12-18' })
    expect(terminBetrifftKind(fahrt, kind({ betreuungVon: '2026-12-18' }), null, true)).toBe(true)
    expect(terminBetrifftKind(fahrt, kind({ betreuungVon: '2026-12-19' }), null, true)).toBe(false)
    expect(terminBetrifftKind(fahrt, kind({ betreuungBis: '2026-12-14' }), null, true)).toBe(true)
    expect(terminBetrifftKind(fahrt, kind({ betreuungBis: '2026-12-13' }), null, true)).toBe(false)
  })
})

describe('Wer auf die Liste kann', () => {
  const t = { locationId: 'haus-1', datum: '2026-09-01', letzterTag: '2027-06-30' }   // eine Serie, die läuft
  const kind = (mehr: Record<string, unknown> = {}) => ({
    locationId: 'haus-1', betreuungVon: '2025-08-01', betreuungBis: null as string | null, ...mehr,
  })
  it('ein Kind des Hauses, das noch betreut wird', () => {
    expect(kannTeilnehmen(t, kind(), HEUTE)).toBe(true)
    expect(kannTeilnehmen(t, kind({ locationId: 'haus-2' }), HEUTE)).toBe(false)
  })
  it('läuft der Termin schon, zählt die Betreuung von HEUTE an — nicht die im Herbst', () => {
    expect(kannTeilnehmen(t, kind({ betreuungBis: '2026-12-09' }), HEUTE)).toBe(false)   // gestern gegangen
    expect(kannTeilnehmen(t, kind({ betreuungBis: '2026-12-10' }), HEUTE)).toBe(true)    // heute der letzte Tag
    expect(kannTeilnehmen(t, kind({ betreuungBis: '2026-10-31' }), HEUTE)).toBe(false)
  })
  it('wer erst kommt, kann schon daraufstehen — solange der Termin dann noch läuft', () => {
    expect(kannTeilnehmen(t, kind({ betreuungVon: '2027-01-11' }), HEUTE)).toBe(true)
    expect(kannTeilnehmen(t, kind({ betreuungVon: '2027-06-30' }), HEUTE)).toBe(true)
    expect(kannTeilnehmen(t, kind({ betreuungVon: '2027-07-01' }), HEUTE)).toBe(false)
  })
  it('steht der Termin noch bevor, zählt sein erster Tag', () => {
    const bald = { locationId: 'haus-1', datum: '2027-02-01', letzterTag: '2027-02-01' }
    expect(kannTeilnehmen(bald, kind({ betreuungBis: '2027-01-31' }), HEUTE)).toBe(false)
    expect(kannTeilnehmen(bald, kind({ betreuungBis: '2027-02-01' }), HEUTE)).toBe(true)
    expect(kannTeilnehmen(bald, kind({ betreuungVon: '2027-02-02' }), HEUTE)).toBe(false)
  })
  it('ist er vorbei: wer damals schon betreut wurde und es heute noch wird', () => {
    const vorbei = { locationId: 'haus-1', datum: '2026-12-01', letzterTag: '2026-12-03' }
    expect(kannTeilnehmen(vorbei, kind(), HEUTE)).toBe(true)
    expect(kannTeilnehmen(vorbei, kind({ betreuungVon: '2026-12-04' }), HEUTE)).toBe(false)   // kam erst danach
    expect(kannTeilnehmen(vorbei, kind({ betreuungBis: '2026-12-09' }), HEUTE)).toBe(false)   // ist schon gegangen
  })
})

describe('Die Liste ersetzen', () => {
  const sortiert = (a: { dazu: string[]; weg: string[] }) => ({ dazu: [...a.dazu].sort(), weg: [...a.weg].sort() })
  it('geschrieben wird nur der Unterschied', () => {
    expect(sortiert(teilnahmeAenderung(['a', 'b', 'c'], ['b', 'c', 'd']))).toEqual({ dazu: ['d'], weg: ['a'] })
    expect(sortiert(teilnahmeAenderung([], ['a', 'b']))).toEqual({ dazu: ['a', 'b'], weg: [] })
    expect(sortiert(teilnahmeAenderung(['a', 'b'], []))).toEqual({ dazu: [], weg: ['a', 'b'] })
    expect(sortiert(teilnahmeAenderung(['a', 'b'], ['b', 'a']))).toEqual({ dazu: [], weg: [] })
  })
  it('dieselbe Kennung zweimal ist ein Kind, nicht zwei', () => {
    expect(teilnahmeAenderung([], ['a', 'a', 'a'])).toEqual({ dazu: ['a'], weg: [] })
    expect(teilnahmeAenderung(['a'], ['a', 'a'])).toEqual({ dazu: [], weg: [] })
  })
})

describe('Findet der Termin heute statt?', () => {
  const regel = (mehr: Partial<Terminregel>): Terminregel => ({
    datum: '2026-12-08', bisDatum: null, wiederholung: 'keine', serieBis: null, ausfaelle: [], ...mehr,
  })
  it('ein einzelner Tag, ein Tag einer Serie, mitten in einem mehrtägigen', () => {
    expect(findetStattAm(regel({}), '2026-12-08')).toBe(true)
    expect(findetStattAm(regel({}), '2026-12-09')).toBe(false)
    const serie = regel({ wiederholung: 'woechentlich', serieBis: '2027-01-31' })
    expect(findetStattAm(serie, '2026-12-15')).toBe(true)
    expect(findetStattAm(serie, '2026-12-16')).toBe(false)
    expect(findetStattAm(serie, '2027-02-02')).toBe(false)   // nach dem Ende der Serie
    expect(findetStattAm(regel({ bisDatum: '2026-12-11' }), '2026-12-10')).toBe(true)
  })
  it('ein Tag, der ausfällt, findet nicht statt — die Woche darauf wieder', () => {
    const serie = regel({ wiederholung: 'woechentlich', serieBis: '2027-01-31', ausfaelle: ['2026-12-15'] })
    expect(findetStattAm(serie, '2026-12-15')).toBe(false)
    expect(findetStattAm(serie, '2026-12-22')).toBe(true)
  })
})

describe('„Wer geht heute wohin" — die Zeile über der Tagesliste', () => {
  const termin = (id: string, titel: string, von: string | null): Tagestermin => ({
    id, art: 'ag', titel, ort: null, tag: HEUTE, bisTag: null, von, bis: null,
  })
  const schach = termin('t-schach', 'Schach-AG', '14:00')
  const chor = termin('t-chor', 'Chor', '10:00')
  const kind = (vorname: string, stand: string, termine?: Tagestermin[]) => ({
    id: `k-${vorname}`, vorname, nachname: 'Muster', stand, termine,
  })

  it('je Termin eine Zeile, der frühere zuerst, die Kinder in der Reihenfolge der Liste', () => {
    const zeilen = tagesteilnahmen([
      kind('Anna', 'da', [schach]), kind('Bodo', 'da', [chor, schach]), kind('Cleo', 'da'), kind('Dora', 'da', []),
    ])
    expect(zeilen.map(z => z.titel)).toEqual(['Chor', 'Schach-AG'])
    expect(zeilen[0].kinder.map(k => k.vorname)).toEqual(['Bodo'])
    expect(zeilen[1].kinder.map(k => k.vorname)).toEqual(['Anna', 'Bodo'])
    expect(zeilen.every(z => z.nichtDa === 0)).toBe(true)
  })
  it('wer abgemeldet oder schon gegangen ist, steht nicht bei den Namen — aber in der Zahl', () => {
    const [zeile] = tagesteilnahmen([
      kind('Anna', 'da', [schach]), kind('Bodo', 'abgemeldet', [schach]), kind('Cleo', 'gegangen', [schach]),
      kind('Dora', 'erwartet', [schach]), kind('Emil', 'gemeldet', [schach]),
    ])
    expect(zeile.kinder.map(k => k.vorname)).toEqual(['Anna', 'Dora', 'Emil'])
    expect(zeile.nichtDa).toBe(2)
  })
  it('sind alle abgemeldet, bleibt die Zeile stehen — ohne Namen, mit der Zahl', () => {
    const zeilen = tagesteilnahmen([kind('Anna', 'abgemeldet', [schach])])
    expect(zeilen).toHaveLength(1)
    expect(zeilen[0].kinder).toEqual([])
    expect(zeilen[0].nichtDa).toBe(1)
  })
  it('ohne Termine keine Zeile', () => {
    expect(tagesteilnahmen([kind('Anna', 'da'), kind('Bodo', 'da', [])])).toEqual([])
  })
})

describe('Die Teilnahme im Löschkonzept, im Protokoll und in der Auskunft', () => {
  const lies = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')
  /** Jede Quelldatei unter `src` (ohne die Tests) als [Pfad, Text]. */
  const alleQuellen = (ordner = join(process.cwd(), 'src')): [string, string][] => readdirSync(ordner).flatMap(name => {
    const pfad = join(ordner, name)
    if (statSync(pfad).isDirectory()) return name === '__tests__' ? [] : alleQuellen(pfad)
    return /\.tsx?$/.test(name) ? [[relative(process.cwd(), pfad).split(sep).join('/'), readFileSync(pfad, 'utf8')] as [string, string]] : []
  })
  const zwischen = (text: string, von: string, bis: string) => {
    const a = text.indexOf(von)
    if (a < 0) throw new Error(`nicht gefunden: ${von}`)
    const e = text.indexOf(bis, a + von.length)
    if (e < 0) throw new Error(`nicht gefunden: ${bis}`)
    return text.slice(a, e)
  }
  const konzept = lies('src/lib/kita/loeschkonzept.ts')

  it('steht als eigene Datenart da: gelöscht, nicht aufbewahrt — und das Aufräumen kennt das Modell', () => {
    const d = KINDER_DATENARTEN.find(x => x.id === 'teilnahmen')!
    expect(d.modelle).toEqual(['KindTerminTeilnahme'])
    expect(d.behandlung).toBe('loeschen')
    expect(d.wann).toMatch(/Ende der Betreuung/)
    expect(d.wann).toMatch(/365 Tage/)
    expect(AUFGERAEUMTE_MODELLE).toContain('KindTerminTeilnahme')
    // Der Termin selbst bleibt, was er war: kein Datum eines Kindes.
    expect(KINDER_DATENARTEN.flatMap(x => x.modelle)).not.toContain('KitaTermin')
  })
  it('der tägliche Lauf: mit dem Ende der Betreuung — und mit dem alten Termin, die Liste VOR ihm', () => {
    const lauf = zwischen(konzept, 'export async function kitaAufraeumen(', 'return bericht')
    expect(lauf).toMatch(
      /bericht\.teilnahmenGeloescht = \(await db\.kindTerminTeilnahme\.deleteMany\(\{\s*where: \{ kindId: \{ in: beendetIds \} \},\s*\}\)\)\.count/)
    const listen = lauf.indexOf('where: { customerId, terminId: { in: alteTermine } },')
    const termine = lauf.indexOf('where: { customerId, id: { in: alteTermine } },')
    expect(listen).toBeGreaterThan(0)
    expect(termine).toBeGreaterThan(listen)
    // Addiert, nicht überschrieben: Sonst verschwände aus dem Bericht, was mit dem Ende der Betreuung ging.
    expect(lauf).toContain('bericht.teilnahmenGeloescht += (await db.kindTerminTeilnahme.deleteMany({')
  })
  it('ein Kind restlos entfernen nimmt seine Zeilen mit — vor dem Kind', () => {
    const restlos = zwischen(konzept, 'export async function kindRestlosEntfernen(', 'return { ok: true }')
    const zeilen = restlos.indexOf('await db.kindTerminTeilnahme.deleteMany({ where: { kindId } })')
    expect(zeilen).toBeGreaterThan(0)
    expect(zeilen).toBeLessThan(restlos.indexOf('await db.kind.delete({ where: { id: kindId } })'))
  })
  it('den Träger entfernen nimmt die Listen mit — vor den Terminen', () => {
    const traeger = zwischen(konzept, 'export async function kitaDatenEntfernen(', 'AUFGERAEUMTE_MODELLE')
    const listen = traeger.indexOf('entfernt.KindTerminTeilnahme = (await db.kindTerminTeilnahme.deleteMany({ where: { customerId } })).count')
    expect(listen).toBeGreaterThan(0)
    expect(listen).toBeLessThan(traeger.indexOf('entfernt.KitaTermin = '))
  })
  it('GEGENPROBE: fehlte eine der Zeilen, fiele es an genau diesen Prüfungen auf', () => {
    // Jede der vier Stellen steht genau einmal da — eine Prüfung auf „enthält" fände sonst die falsche.
    for (const zeile of [
      'where: { kindId: { in: beendetIds } },\n      })).count\n\n      const mitNachlauf',
      'where: { customerId, terminId: { in: alteTermine } },',
      'await db.kindTerminTeilnahme.deleteMany({ where: { kindId } })',
      'entfernt.KindTerminTeilnahme = ',
    ]) expect(konzept.split(zeile).length, zeile).toBe(2)
  })

  it('die Liste setzen: erst die Sperre, dann der Termin, dann die Kinder — in EINER Transaktion', () => {
    const setzen = zwischen(lies('src/lib/kita/teilnahmedaten.ts'), 'export async function teilnahmeSetzen(', '\n}\n')
    const stellen = [
      'prisma.$transaction(', 'await abstimmungenSperren(db, e.customerId)', 'db.kitaTermin.findFirst(',
      'db.kindTerminTeilnahme.findMany(', 'db.kind.findMany(', 'db.kindTerminTeilnahme.createMany(',
      'db.kindTerminTeilnahme.deleteMany(',
    ].map(s => setzen.indexOf(s))
    expect(stellen.every(n => n > 0)).toBe(true)
    expect([...stellen].sort((a, b) => a - b)).toEqual(stellen)
    // Nichts darin geht an der Transaktion vorbei.
    expect(setzen.replace('prisma.$transaction(', '')).not.toMatch(/\bprisma\./)
  })
  it('den Termin ändern und löschen: unter derselben Sperre, die Liste vor dem Termin', () => {
    const quelle = lies('src/app/api/kita/termine/[id]/route.ts')
    const patch = zwischen(quelle, 'export async function PATCH(', 'export async function DELETE(')
    const aendern = patch.slice(patch.indexOf('const erg = await prisma.$transaction('))
    expect(aendern.indexOf('await abstimmungenSperren(db, k.customerId)')).toBeGreaterThan(0)
    expect(aendern.indexOf('db.kindTerminTeilnahme.deleteMany(')).toBeGreaterThan(aendern.indexOf('await abstimmungenSperren('))
    expect(aendern.indexOf('db.kitaTermin.update(')).toBeGreaterThan(aendern.indexOf('db.kindTerminTeilnahme.deleteMany('))
    // Die Liste geht nur, wenn der Termin AUSDRÜCKLICH wieder allen gilt.
    expect(aendern).toMatch(/a\.wert\.teilnahme === 'alle'\s*\? \(await db\.kindTerminTeilnahme\.deleteMany/)
    expect(patch).toContain("const roh = ohneAngabe ? { ...b, teilnahme: termin.teilnahme } : b")

    const loeschen = quelle.slice(quelle.indexOf('export async function DELETE('))
    const stellen = [
      'prisma.$transaction(', 'await abstimmungenSperren(db, k.customerId)', 'db.kitaTermin.findFirst(',
      'db.kindTerminTeilnahme.deleteMany(', 'db.kitaTermin.delete(',
    ].map(s => loeschen.indexOf(s))
    expect(stellen.every(n => n > 0)).toBe(true)
    expect([...stellen].sort((a, b) => a - b)).toEqual(stellen)
  })
  it('die Liste lesen und setzen darf nur die Leitung — und das Lesen steht im Protokoll', () => {
    const quelle = lies('src/app/api/kita/termine/[id]/teilnahme/route.ts')
    expect(quelle.match(/requireKita\(req, KITA_LEITUNG\)/g)).toHaveLength(2)
    expect(quelle).not.toContain('KITA_TEAM')
    expect(quelle).toContain("await zugriffFesthalten(k, 'teilnahme')")
    expect(ZUGRIFFSARTEN.teilnahme.leitung).toMatch(/Teilnehmerliste/)
    expect(ZUGRIFFSARTEN.teilnahme.eltern).toMatch(/Teilnehmerliste/)
  })
  it('in der Auskunft steht sie in Worten: jedes Feld hat einen Namen, die Wiederholung ein Wort', () => {
    const leser = zwischen(konzept, 'KindTerminTeilnahme: async id => {', '\n  },')
    const felder = Array.from(leser.slice(leser.indexOf('return {')).matchAll(/^\s+(\w+):/gm)).map(m => m[1])
    expect(felder).toEqual(['termin', 'ersterTag', 'letzterTag', 'wiederholung', 'eingetragenAm'])
    for (const feld of felder) expect(auskunftsfeldBekannt('teilnahmen', feld), feld).toBe(true)
    expect(auskunftswert('teilnahmen', 'wiederholung', 'woechentlich')).toBe('jede Woche')
    expect(auskunftswert('teilnahmen', 'wiederholung', 'keine')).toBe('einmalig')
    expect(auskunftswert('teilnahmen', 'ersterTag', '2026-09-01')).toBe('01.09.2026')
    // Wer eingetragen hat, steht nicht in der Auskunft.
    expect(leser).not.toContain('eingetragenVon')
  })
  it('die Liste der Termine nennt eine ZAHL, keinen Namen — und die Eltern bekommen auch die nicht', () => {
    const daten = lies('src/lib/kita/terminedaten.ts')
    const lesen = zwischen(daten, 'export async function termineLesen(', 'export async function teilnehmerzahlen(')
    expect(lesen).toContain("teilnehmer: t.teilnahme === 'alle' ? null : zahlen.get(t.id) ?? 0")
    expect(lesen).not.toMatch(/vorname|nachname|prisma\.kind\./)
    // §354 Der Abschnitt endet an der NÄCHSTEN Funktion. Vorher endete er an `nachnamenImHaus` — seit dazwischen
    // `terminFuerEltern` steht (wen eine Nachricht der Leitung betrifft; das liest die Liste EINES Termins, und
    // das soll es), griff dieser Wächter in eine Funktion, die den Eltern nichts ausliefert, und wurde rot.
    const eltern = zwischen(daten, 'export async function elterntermine(', 'export async function terminFuerEltern(')
    expect(eltern).not.toContain('teilnehmer')
    // Gefragt wird nach den Zeilen der EIGENEN Kinder — nie nach der Liste eines Termins.
    expect(eltern).toContain('where: { customerId: e.customerId, kindId: { in: ids } }')
    expect(eltern).not.toMatch(/kindTerminTeilnahme\.findMany\(\{\s*where: \{[^}]*terminId/)
    // … und die Funktion, die das darf, ruft nur der Versand auf — keine Route, keine Seite der Eltern.
    const aufrufer = alleQuellen().filter(([pfad, text]) => pfad !== 'src/lib/kita/terminedaten.ts' && text.includes('terminFuerEltern'))
    expect(aufrufer.map(([pfad]) => pfad)).toEqual(['src/lib/kita/elternpost.ts'])
  })
})
