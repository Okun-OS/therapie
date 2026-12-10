import { describe, it, expect } from 'vitest'
import {
  HEIMWEG_HINWEIS_MAX, heimwegAm, heimwegInWorten, heimweglage, heimwegliste, heimwegPruefen,
  heimwegeZuerst, heimwegwocheInWorten, type Heimweg, type Heimweglage, type Heimwegzeile,
} from '../kita/heimweg'
import { geburtstagAm, geburtstageAb, geburtstagIm, geburtstagWann } from '../kita/geburtstag'
import { uhrzeitNach } from '../kita/heimweg'
import { heimwegFassung, istFassung } from '../kita/heimwegfassung'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { alterAm } from '../kita/auswertung'
import { wochentagVon, type Tagesstand } from '../kita/tagesliste'

/**
 * §351 Der Heimweg und die Geburtstage — die Regeln.
 *
 * Was ein Mensch davon sieht, prüft der Browser; was der Server annimmt und
 * wem er es zeigt, die Prüfung an den Schnittstellen. Hier steht, was sich
 * ohne beides rechnen lässt.
 */

const MONTAG = '2026-12-07'
const DONNERSTAG = '2026-12-10'

describe('Der Heimweg — die Woche, wie die Maske sie schickt', () => {
  it('die Tage, auf denen die Tests stehen, sind die Wochentage, die sie nennen', () => {
    expect(wochentagVon(MONTAG)).toBe(1)
    expect(wochentagVon(DONNERSTAG)).toBe(4)
  })

  it('nimmt eine Woche an — nach Wochentag geordnet, der Hinweis ohne Ränder und doppelte Leerzeichen', () => {
    const p = heimwegPruefen([
      { wochentag: 3, um: '12:30', art: 'abholung', hinweis: '' },
      { wochentag: 1, um: '15:00', art: 'allein', hinweis: '  mit der   großen Schwester ' },
    ])
    expect(p).toEqual({ ok: true, woche: [
      { wochentag: 1, um: '15:00', art: 'allein', hinweis: 'mit der großen Schwester' },
      { wochentag: 3, um: '12:30', art: 'abholung', hinweis: null },
    ] })
  })

  it('eine leere Woche ist gültig — so nimmt die Leitung alles zurück', () => {
    expect(heimwegPruefen([])).toEqual({ ok: true, woche: [] })
  })

  it('der Hinweis darf fehlen oder leer sein — dann steht keiner da', () => {
    for (const hinweis of [undefined, null, '', '   ']) {
      const p = heimwegPruefen([{ wochentag: 2, um: '14:00', art: 'allein', hinweis }])
      expect(p.ok && p.woche[0].hinweis).toBe(null)
    }
  })

  it('lehnt ab, was keine Woche ist', () => {
    for (const roh of [undefined, null, 'Montag', {}, 7]) expect(heimwegPruefen(roh).ok).toBe(false)
    expect(heimwegPruefen([null]).ok).toBe(false)
    expect(heimwegPruefen(['Montag']).ok).toBe(false)
    const acht = Array.from({ length: 8 }, (_, i) => ({ wochentag: (i % 7) + 1, um: '15:00', art: 'allein' }))
    expect(heimwegPruefen(acht)).toEqual({ ok: false, text: 'Eine Woche hat sieben Tage.' })
  })

  it('lehnt einen Wochentag ab, den es nicht gibt — auch als Text oder halbe Zahl', () => {
    for (const wochentag of [0, 8, -1, 1.5, '1', null, undefined]) {
      expect(heimwegPruefen([{ wochentag, um: '15:00', art: 'allein' }])).toEqual({ ok: false, text: 'Der Wochentag ist ungültig.' })
    }
    // GEGENPROBE: 1 und 7 sind die Ränder und gelten.
    expect(heimwegPruefen([{ wochentag: 1, um: '15:00', art: 'allein' }, { wochentag: 7, um: '15:00', art: 'allein' }]).ok).toBe(true)
  })

  it('lehnt einen Tag ab, der zweimal dasteht — und nennt ihn', () => {
    const p = heimwegPruefen([{ wochentag: 2, um: '15:00', art: 'allein' }, { wochentag: 2, um: '16:00', art: 'abholung' }])
    expect(p).toEqual({ ok: false, text: 'Dienstag steht zweimal da.' })
  })

  it('lehnt eine Uhrzeit ab, die keine ist — und nennt den Tag', () => {
    for (const um of ['15', '9:00', '24:00', '15:60', '', null, undefined, 1500]) {
      expect(heimwegPruefen([{ wochentag: 5, um, art: 'allein' }]))
        .toEqual({ ok: false, text: 'Freitag: Die Uhrzeit fehlt oder ist keine gültige Zeit.' })
    }
    expect(heimwegPruefen([{ wochentag: 5, um: '00:00', art: 'allein' }]).ok).toBe(true)
    expect(heimwegPruefen([{ wochentag: 5, um: '23:59', art: 'allein' }]).ok).toBe(true)
  })

  it('lehnt eine Art ab, die es nicht gibt — es gibt genau zwei', () => {
    for (const art of ['bus', 'Allein', '', null, undefined, true]) {
      expect(heimwegPruefen([{ wochentag: 1, um: '15:00', art }]))
        .toEqual({ ok: false, text: 'Montag: Geht das Kind allein, oder wird es abgeholt?' })
    }
  })

  it('der Hinweis hat eine Länge — genau an der Grenze gilt er noch', () => {
    const genau = 'x'.repeat(HEIMWEG_HINWEIS_MAX)
    expect(heimwegPruefen([{ wochentag: 1, um: '15:00', art: 'allein', hinweis: genau }]).ok).toBe(true)
    expect(heimwegPruefen([{ wochentag: 1, um: '15:00', art: 'allein', hinweis: genau + 'x' }]))
      .toEqual({ ok: false, text: `Montag: Der Hinweis ist zu lang (höchstens ${HEIMWEG_HINWEIS_MAX} Zeichen).` })
    expect(heimwegPruefen([{ wochentag: 1, um: '15:00', art: 'allein', hinweis: 5 }]).ok).toBe(false)
  })
})

describe('Der Heimweg — an einem Tag', () => {
  const woche: Heimweg[] = [
    { wochentag: 1, um: '15:00', art: 'allein', hinweis: null },
    { wochentag: 4, um: '12:30', art: 'abholung', hinweis: 'Oma' },
  ]

  it('gilt am Wochentag des Datums — und an keinem anderen', () => {
    expect(heimwegAm(woche, MONTAG)).toEqual(woche[0])
    expect(heimwegAm(woche, DONNERSTAG)).toEqual(woche[1])
    expect(heimwegAm(woche, '2026-12-08')).toBe(null)
    expect(heimwegAm([], MONTAG)).toBe(null)
  })

  it('steht in Worten da, wie die Gruppe es liest', () => {
    expect(heimwegInWorten(woche[0])).toBe('geht um 15:00 allein')
    expect(heimwegInWorten(woche[1])).toBe('wird um 12:30 abgeholt')
    expect(heimwegwocheInWorten([woche[1], woche[0]])).toBe('Mo 15:00 allein · Do 12:30 wird abgeholt')
    expect(heimwegwocheInWorten([])).toBe('')
  })

  it('„jetzt" beginnt MIT der Uhrzeit — eine Minute davor ist es noch „später"', () => {
    expect(heimweglage('15:00', 'da', '14:59')).toBe('spaeter')
    expect(heimweglage('15:00', 'da', '15:00')).toBe('jetzt')
    expect(heimweglage('15:00', 'da', '17:30')).toBe('jetzt')
  })

  it('„jetzt" gilt nur für ein Kind, das DA ist — nie für eines, das nur gemeldet, schon weg oder abgemeldet ist', () => {
    const spaet = '16:00'
    const lagen: Record<Tagesstand, string> = {
      da: 'jetzt', gemeldet: 'kommt', erwartet: 'kommt', gegangen: 'weg', abgemeldet: 'entfaellt',
    }
    for (const [stand, lage] of Object.entries(lagen)) {
      expect(heimweglage('15:00', stand as Tagesstand, spaet)).toBe(lage)
    }
  })
})

describe('„Wer geht wann" — die Liste der Gruppe', () => {
  const kind = (vorname: string, stand: Tagesstand, heimweg: { um: string; art: 'allein' | 'abholung'; hinweis: string | null } | null) =>
    ({ id: vorname.toLowerCase(), vorname, nachname: 'Test', stand, heimweg })

  it('nach Uhrzeit, dann nach Namen — ohne die Kinder, für die heute nichts vereinbart ist', () => {
    const liste = heimwegliste([
      kind('Zoe', 'da', { um: '15:00', art: 'allein', hinweis: null }),
      kind('Ben', 'da', { um: '12:30', art: 'abholung', hinweis: 'Oma' }),
      kind('Carl', 'da', null),
      kind('Anna', 'da', { um: '15:00', art: 'allein', hinweis: null }),
    ], '13:00')
    expect(liste.map(z => `${z.um} ${z.vorname} ${z.lage}`)).toEqual(['12:30 Ben jetzt', '15:00 Anna spaeter', '15:00 Zoe spaeter'])
    expect(liste[0]).toMatchObject({ kindId: 'ben', art: 'abholung', hinweis: 'Oma' })
  })

  it('ein abgemeldetes Kind steht nicht darin — ein schon gegangenes bleibt stehen, als „weg"', () => {
    const liste = heimwegliste([
      kind('Mia', 'abgemeldet', { um: '15:00', art: 'allein', hinweis: null }),
      kind('Ben', 'gegangen', { um: '12:30', art: 'abholung', hinweis: null }),
      kind('Eva', 'erwartet', { um: '14:00', art: 'allein', hinweis: null }),
    ], '16:00')
    expect(liste.map(z => `${z.vorname} ${z.lage}`)).toEqual(['Ben weg', 'Eva kommt'])
  })

  // Was zuerst zu sehen ist, bevor jemand „alle zeigen" antippt.
  const zeile = (kindId: string, um: string, lage: Heimweglage): Heimwegzeile =>
    ({ kindId, vorname: kindId, nachname: 'Test', um, art: 'allein', hinweis: null, lage })

  it('zuerst die nächsten, die noch ausstehen — wer schon gegangen ist, steht erst unter „alle"', () => {
    const alle = [
      zeile('a', '12:00', 'weg'), zeile('b', '13:00', 'spaeter'), zeile('c', '13:30', 'kommt'), zeile('d', '14:00', 'spaeter'),
      zeile('e', '14:30', 'spaeter'), zeile('f', '15:00', 'spaeter'), zeile('g', '15:30', 'spaeter'),
    ]
    expect(heimwegeZuerst(alle, 5).map(z => z.kindId)).toEqual(['b', 'c', 'd', 'e', 'f'])
    // Sind es nicht mehr als die Grenze, stehen alle da, die ausstehen.
    expect(heimwegeZuerst(alle.slice(0, 4), 5).map(z => z.kindId)).toEqual(['b', 'c', 'd'])
  })

  it('ALLE fälligen stehen da — auch wenn es mehr sind, als die Liste zuerst zeigt', () => {
    const alle = [...['a', 'b', 'c', 'd', 'e', 'f'].map((k, i) => zeile(k, `12:0${i}`, 'jetzt')), zeile('g', '13:00', 'spaeter')]
    expect(heimwegeZuerst(alle, 5).map(z => z.kindId)).toEqual(['a', 'b', 'c', 'd', 'e', 'f'])
  })

  it('ein fälliges Kind steht da, auch wenn fünf frühere noch gar nicht gekommen sind — nach der Uhrzeit allein stünde es hinter „alle zeigen"', () => {
    const alle = [...['a', 'b', 'c', 'd', 'e'].map((k, i) => zeile(k, `12:0${i}`, 'kommt')), zeile('f', '13:00', 'jetzt'), zeile('g', '14:00', 'spaeter')]
    // In der Reihenfolge der Uhrzeit — das fällige zählt mit zu den fünf.
    expect(heimwegeZuerst(alle, 5).map(z => z.kindId)).toEqual(['a', 'b', 'c', 'd', 'f'])
  })
})

describe('Geburtstage', () => {
  it('der Tag im Jahr — der 29. Februar gilt ohne Schalttag am 1. März', () => {
    expect(geburtstagIm('2021-07-14', 2026)).toBe('2026-07-14')
    expect(geburtstagIm('2020-02-29', 2028)).toBe('2028-02-29')
    expect(geburtstagIm('2020-02-29', 2027)).toBe('2027-03-01')
    // Die Jahrhundertregel: 2100 hat keinen Schalttag, 2000 hatte einen.
    expect(geburtstagIm('2020-02-29', 2100)).toBe('2100-03-01')
    expect(geburtstagIm('1996-02-29', 2000)).toBe('2000-02-29')
  })

  it('am Tag selbst: Geburtstag, mit dem Alter, das das Kind WIRD — am Tag davor und danach nicht', () => {
    expect(geburtstagAm('2021-12-10', '2026-12-10')).toEqual({ wird: 5 })
    expect(geburtstagAm('2021-12-10', '2026-12-09')).toBe(null)
    expect(geburtstagAm('2021-12-10', '2026-12-11')).toBe(null)
  })

  it('ohne Geburtsdatum, mit einem ungültigen oder einem künftigen: kein Geburtstag — und der Tag der Geburt ist keiner', () => {
    expect(geburtstagAm(null, '2026-12-10')).toBe(null)
    expect(geburtstagAm('2021-13-40', '2026-12-10')).toBe(null)
    expect(geburtstagAm('10.12.2021', '2026-12-10')).toBe(null)
    expect(geburtstagAm('2027-12-10', '2026-12-10')).toBe(null)
    expect(geburtstagAm('2026-12-10', '2026-12-10')).toBe(null)
    expect(geburtstagAm('2021-12-10', 'heute')).toBe(null)
  })

  it('ein Kind vom 29. Februar: ohne Schalttag am 1. März, nicht am 28. Februar — mit Schalttag am 29.', () => {
    expect(geburtstagAm('2020-02-29', '2027-02-28')).toBe(null)
    expect(geburtstagAm('2020-02-29', '2027-03-01')).toEqual({ wird: 7 })
    expect(geburtstagAm('2020-02-29', '2028-02-29')).toEqual({ wird: 8 })
    expect(geburtstagAm('2020-02-29', '2028-03-01')).toBe(null)
    // GEGENPROBE: Ein Kind vom 1. März hat am 1. März Geburtstag, in jedem Jahr.
    expect(geburtstagAm('2020-03-01', '2027-03-01')).toEqual({ wird: 7 })
    expect(geburtstagAm('2020-03-01', '2028-03-01')).toEqual({ wird: 8 })
  })

  it('„wird 5" steht nie neben einem Kind, das in den Auswertungen des Tages noch 4 ist — dieselbe Rechnung wie beim Alter', () => {
    const tagVor = (tag: string) => new Date(Date.parse(`${tag}T00:00:00Z`) - 86400000).toISOString().slice(0, 10)
    for (const geboren of ['2021-12-10', '2020-02-29', '2020-03-01', '2019-01-01', '2018-12-31']) {
      for (const jahr of [2026, 2027, 2028, 2029]) {
        const tag = geburtstagIm(geboren, jahr)
        const g = geburtstagAm(geboren, tag)
        expect(g).not.toBe(null)
        expect(alterAm(geboren, tag)).toBe(g!.wird)
        expect(alterAm(geboren, tagVor(tag))).toBe(g!.wird - 1)
      }
    }
  })

  const kinder = [
    { id: 'a', vorname: 'Anna', nachname: 'Test', geburtsdatum: '2021-12-10' },
    { id: 'b', vorname: 'Ben', nachname: 'Test', geburtsdatum: '2022-01-02' },
    { id: 'c', vorname: 'Carl', nachname: 'Test', geburtsdatum: null },
    { id: 'd', vorname: 'Dana', nachname: 'Test', geburtsdatum: '2020-12-24' },
    { id: 'e', vorname: 'Ada', nachname: 'Test', geburtsdatum: '2019-12-24' },
  ]

  it('die nächsten Tage: heute zählt mit, der letzte Tag der Spanne auch — der danach nicht', () => {
    expect(geburtstageAb(kinder, '2026-12-10', 14).map(z => `${z.tag} ${z.vorname} ${z.wird} ${z.inTagen}`))
      .toEqual(['2026-12-10 Anna 5 0', '2026-12-24 Ada 7 14', '2026-12-24 Dana 6 14'])
    // GEGENPROBE: Einen Tag kürzer, und der 24. fehlt.
    expect(geburtstageAb(kinder, '2026-12-10', 13).map(z => z.vorname)).toEqual(['Anna'])
    expect(geburtstageAb(kinder, '2026-12-10', 0).map(z => z.vorname)).toEqual(['Anna'])
    expect(geburtstageAb(kinder, '2026-12-11', 12)).toEqual([])
  })

  it('über den Jahreswechsel: Wer am 2. Januar Geburtstag hat, steht am 28. Dezember schon da', () => {
    expect(geburtstageAb(kinder, '2026-12-28', 7).map(z => `${z.tag} ${z.vorname} ${z.wird} ${z.inTagen}`))
      .toEqual(['2027-01-02 Ben 5 5'])
  })

  it('ohne Geburtsdatum steht ein Kind nicht darin — und ein ungültiges „heute" ergibt nichts', () => {
    expect(geburtstageAb(kinder, '2026-12-10', 400).some(z => z.kindId === 'c')).toBe(false)
    expect(geburtstageAb(kinder, 'heute', 14)).toEqual([])
  })
})

describe('Die Uhr zwischen zwei Abrufen der Liste', () => {
  it('rechnet die vergangenen Minuten auf den Stand des Servers — angefangene Minuten zählen nicht', () => {
    expect(uhrzeitNach('14:58', 0)).toBe('14:58')
    expect(uhrzeitNach('14:58', 1.9)).toBe('14:59')
    expect(uhrzeitNach('14:58', 2)).toBe('15:00')
    expect(uhrzeitNach('09:05', 125)).toBe('11:10')
  })

  it('bleibt um 23:59 stehen — ein „00:10" stünde vor jeder Uhrzeit des Tages, und alles fiele auf „später" zurück', () => {
    expect(uhrzeitNach('23:50', 9)).toBe('23:59')
    expect(uhrzeitNach('23:50', 10)).toBe('23:59')
    expect(uhrzeitNach('23:50', 600)).toBe('23:59')
    // Die Gegenprobe zum Satz oben: Mit „00:10" wäre das Kind von 15 Uhr nicht mehr fällig.
    expect(heimweglage('15:00', 'da', uhrzeitNach('23:50', 600))).toBe('jetzt')
    expect(heimweglage('15:00', 'da', '00:10')).toBe('spaeter')
  })

  it('geht nie rückwärts (eine verstellte Geräteuhr) und lässt stehen, was keine Uhrzeit ist', () => {
    expect(uhrzeitNach('14:58', -30)).toBe('14:58')
    expect(uhrzeitNach('', 5)).toBe('')
    expect(uhrzeitNach('bald', 5)).toBe('bald')
  })
})

describe('Geburtstage — in Worten', () => {
  it('heute, morgen, danach der Wochentag mit dem Tag', () => {
    expect(geburtstagWann({ tag: '2026-12-10', inTagen: 0 })).toBe('heute')
    expect(geburtstagWann({ tag: '2026-12-11', inTagen: 1 })).toBe('morgen')
    // Der 14.12.2026 ist ein Montag, der 03.01.2027 ein Sonntag.
    expect(geburtstagWann({ tag: '2026-12-14', inTagen: 4 })).toBe('Mo 14.12.')
    expect(geburtstagWann({ tag: '2027-01-03', inTagen: 24 })).toBe('So 03.01.')
    expect(wochentagVon('2026-12-14')).toBe(1)
    expect(wochentagVon('2027-01-03')).toBe(7)
  })
})

/*
 * WÄCHTER — sie lesen den Quelltext. Was sie festhalten, lässt sich an der
 * laufenden Seite nur mit viel Aufwand zeigen, geht aber bei einem Umbau
 * leicht verloren.
 */
describe('Wächter: Heimweg und Geburtstage', () => {
  const lies = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf-8')

  it('die Übersicht der Leitung reicht bei den Kindern ohne Gruppe keinen ganzen Datensatz durch — seit das Geburtsdatum mitgelesen wird, gäbe sie es sonst heraus', () => {
    const quelle = lies('src/app/api/kita/uebersicht/route.ts')
    expect(quelle).toMatch(/geburtsdatum: true/)
    const ohneGruppe = quelle.slice(quelle.indexOf('const ohneGruppe'), quelle.indexOf('const wartend'))
    expect(ohneGruppe).toMatch(/\.map\(x => \(\{ id: x\.id, vorname: x\.vorname, nachname: x\.nachname, locationId: x\.locationId \}\)\)/)
    expect(ohneGruppe).not.toMatch(/geburtsdatum: x/)
  })

  it('die Tagesliste gibt vom Geburtstag nur das Alter heraus — nie das Geburtsdatum', () => {
    const quelle = lies('src/lib/kita/kinderdaten.ts')
    const zeile = quelle.slice(quelle.indexOf('const liste: Listenkind[]'), quelle.indexOf('return {\n    tag, kinder: liste'))
    expect(zeile).toMatch(/geburtstag: geburtstagAm\(kind\.geburtsdatum, tag\)/)
    expect(zeile).not.toMatch(/geburtsdatum: kind/)
  })

  it('eine Art, die es nicht gibt, gilt in der Tagesliste als „wird abgeholt" — im Zweifel geht kein Kind allein', () => {
    expect(lies('src/lib/kita/kinderdaten.ts')).toMatch(/art: weg\.art === 'allein' \? 'allein' : 'abholung'/)
  })

  it('der Heimweg wird unter der Sperre des Trägers geschrieben, und das Kind wird darin noch einmal gelesen', () => {
    const quelle = lies('src/app/api/kita/kinder/[id]/heimweg/route.ts')
    const sperre = quelle.indexOf('await aktenfelderSperren(db, k.customerId)')
    const kind = quelle.indexOf('await db.kind.findUnique(')
    /*
     * §356 Hier stand `await db.kindHeimweg.create(`. Das Schreiben liegt
     * jetzt in `heimwegSchreiben` (auch die Übernahme einer Erklärung der
     * Eltern geht dort hindurch) — geprüft wird deshalb der AUFRUF, und dass
     * die Route daneben keinen eigenen Weg in die Tabelle hat.
     */
    const schreiben = quelle.indexOf('await heimwegSchreiben(db, {')
    expect(sperre).toBeGreaterThan(0)
    expect(kind).toBeGreaterThan(sperre)
    expect(schreiben).toBeGreaterThan(kind)
    expect(quelle).not.toContain('db.kindHeimweg.')
    expect(lies('src/lib/kita/erklaerungsdaten.ts')).toContain('await db.kindHeimweg.create(')
  })

  it('die Gruppenliste rechnet „jetzt" vom Stand des Servers aus weiter — und ruft dafür nichts ab', () => {
    const quelle = lies('src/components/kita/Gruppenliste.tsx')
    expect(quelle).toMatch(/uhrzeitNach\(liste\.jetzt, \(Date\.now\(\) - geladenUm\) \/ 60000\)/)
    // Der Takt zeichnet nur neu: In seinem Rückruf steht kein Abruf.
    const takt = quelle.slice(quelle.indexOf('const takt = setInterval('), quelle.indexOf('return () => clearInterval(takt)'))
    expect(takt).toMatch(/setTakt\(n => n \+ 1\)/)
    expect(takt).not.toMatch(/laden\(|fetch\(/)
  })
})

/**
 * §357 Die Fassung des Heimwegs — der Abdruck, von dem aus gespeichert wird.
 *
 * Die Akte speichert die GANZE Woche. Seit Eltern ein „geht allein" selbst
 * zurücknehmen können (§356), trüge ein Speichern von einer älteren Abschrift
 * aus den zurückgenommenen Tag wieder ein. Die Fassung sagt dem Server, WAS
 * der Speichernde gesehen hat. Hier steht, was sich davon rechnen lässt, und
 * die Stellen im Quelltext, an denen die Regel hängt; dass der Server wirklich
 * abweist, zeigen `am-kita-heimweg` und `ap-kita-erklaerung`, was die Leitung
 * dann sieht, `browser/kita-heimweg`.
 */
describe('§357 Die Fassung des Heimwegs', () => {
  const lies = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf-8')
  const MO = { wochentag: 1, um: '15:00', art: 'allein', hinweis: null }
  const MI = { wochentag: 3, um: '12:30', art: 'abholung', hinweis: 'mit Lena aus der 4b' }

  it('ist sechzehn Zeichen aus 0–9 und a–f — auch für „nichts"', () => {
    expect(heimwegFassung([MO, MI])).toMatch(/^[0-9a-f]{16}$/)
    expect(heimwegFassung([])).toMatch(/^[0-9a-f]{16}$/)
  })

  it('dieselbe Woche hat denselben Abdruck — gleich, in welcher Reihenfolge die Zeilen kommen', () => {
    expect(heimwegFassung([MI, MO])).toBe(heimwegFassung([MO, MI]))
    expect(heimwegFassung([{ ...MO }, { ...MI }])).toBe(heimwegFassung([MO, MI]))
  })

  it('die Zeilen, die hineingegeben werden, bleiben in ihrer Reihenfolge — sortiert wird eine Abschrift', () => {
    const zeilen = [MI, MO]
    heimwegFassung(zeilen)
    expect(zeilen.map(z => z.wochentag)).toEqual([3, 1])
  })

  it('JEDES Feld zählt: Tag, Uhrzeit, Art und Hinweis — auch der Hinweis, weil die Gruppe ihn liest', () => {
    const grund = heimwegFassung([MO, MI])
    const andere = [
      [{ ...MO, wochentag: 2 }, MI],
      [{ ...MO, um: '15:01' }, MI],
      [{ ...MO, art: 'abholung' }, MI],
      [{ ...MO, hinweis: 'bis zur Ecke' }, MI],
      [MO, { ...MI, hinweis: 'mit Lena aus der 4a' }],
      [MO, { ...MI, hinweis: null }],
      [MO],
      [MI],
      [],
    ].map(w => heimwegFassung(w))
    for (const a of andere) expect(a).not.toBe(grund)
    expect(new Set(andere).size).toBe(andere.length)
  })

  it('kein Hinweis ist kein Hinweis — ob null, gar nicht angegeben oder leer', () => {
    const ohne = heimwegFassung([{ wochentag: 1, um: '15:00', art: 'allein' }])
    expect(heimwegFassung([{ wochentag: 1, um: '15:00', art: 'allein', hinweis: null }])).toBe(ohne)
    expect(heimwegFassung([{ wochentag: 1, um: '15:00', art: 'allein', hinweis: '' }])).toBe(ohne)
  })

  it('ein Hinweis kann sich nicht als zweite Zeile ausgeben — was in ihm steht, bleibt in ihm', () => {
    // Stünden die Felder nur mit einem Trennzeichen hintereinander, ergäbe der
    // Hinweis unten dieselbe Zeichenkette wie zwei echte Zeilen.
    const zwei = heimwegFassung([{ wochentag: 1, um: '15:00', art: 'allein', hinweis: 'a' }, { wochentag: 3, um: '12:30', art: 'abholung', hinweis: null }])
    for (const hinweis of ['a"]\n[3,"12:30","abholung",null', 'a\n3|12:30|abholung|', 'a\n3,12:30,abholung,']) {
      expect(heimwegFassung([{ wochentag: 1, um: '15:00', art: 'allein', hinweis }])).not.toBe(zwei)
    }
  })

  it('istFassung nimmt genau sechzehn kleine Hex-Zeichen — und sonst nichts', () => {
    expect(istFassung(heimwegFassung([]))).toBe(true)
    expect(istFassung('0123456789abcdef')).toBe(true)
    for (const falsch of ['', '0123456789abcde', '0123456789abcdef0', '0123456789ABCDEF', '0123456789abcdeg', ' 0123456789abcdef', '0123456789abcdef\n', null, undefined, 1234567890123456, ['0123456789abcdef'], { fassung: '0123456789abcdef' }]) {
      expect(istFassung(falsch)).toBe(false)
    }
  })

  it('die Route verlangt die Fassung, bevor sie die Sperre nimmt — und vergleicht sie UNTER der Sperre, nach dem Kind und vor dem Schreiben', () => {
    const quelle = lies('src/app/api/kita/kinder/[id]/heimweg/route.ts')
    const verlangt = quelle.indexOf('if (!istFassung(roh.fassung))')
    const sperre = quelle.indexOf('await aktenfelderSperren(db, k.customerId)')
    const kind = quelle.indexOf('await db.kind.findUnique(')
    const vergleich = quelle.indexOf('if (gesehen !== await heimwegFassungLesen(db, kind.id))')
    const schreiben = quelle.indexOf('await heimwegSchreiben(db, {')
    expect(verlangt).toBeGreaterThan(0)
    expect(sperre).toBeGreaterThan(verlangt)
    expect(kind).toBeGreaterThan(sperre)
    expect(vergleich).toBeGreaterThan(kind)
    expect(schreiben).toBeGreaterThan(vergleich)
    // Abgewiesen wird mit einem Grund, an dem die Maske es erkennt.
    expect(quelle).toContain("grund: 'inzwischen_geaendert'")
    expect(quelle).toContain("grund: 'fassung_fehlt'")
    // Und die Antwort nennt die neue Fassung — die der Woche, die jetzt dasteht.
    expect(quelle).toMatch(/fassung: heimwegFassung\(p\.woche\)/)
  })

  it('gelesen wird die Fassung aus den gespeicherten Zeilen, mit dem ENTSCHLÜSSELTEN Hinweis — sonst hätte dieselbe Woche bei jedem Lesen einen anderen Abdruck', () => {
    const quelle = lies('src/lib/kita/erklaerungsdaten.ts')
    const lesen = quelle.slice(quelle.indexOf('export async function heimwegFassungLesen('), quelle.indexOf('const BEENDET'))
    expect(lesen).toContain('db.kindHeimweg.findMany(')
    expect(lesen).toMatch(/hinweis: kitaEntschluesseln\(\w+\.hinweisVerschluesselt\)/)
    expect(lesen).toContain('return heimwegFassung(')
  })

  it('die Akte gibt die Fassung GENAU der Zeilen heraus, die sie zeigt', () => {
    const quelle = lies('src/app/api/kita/kinder/[id]/route.ts')
    expect(quelle).toMatch(/const heimwegzeilen = heimweg\.map\(/)
    expect(quelle).toMatch(/\n    heimweg: heimwegzeilen,\n/)
    expect(quelle).toMatch(/\n    heimwegFassung: heimwegFassung\(heimwegzeilen\),\n/)
    // Nur an dieser einen Stelle — eine zweite Rechnung aus anderen Zeilen wäre eine zweite Wahrheit.
    expect(quelle.match(/heimwegFassung\(/g)).toHaveLength(1)
  })

  it('der Abschnitt der Akte schickt die Fassung, mit der er GEFÜLLT wurde — nicht die jüngste, die die Akte nachgeladen hat', () => {
    const quelle = lies('src/components/kita/Kinderheimweg.tsx')
    expect(quelle).toContain('body: JSON.stringify({ heimweg: woche, fassung: gelesen })')
    // Die gemerkte Fassung wechselt nur dort, wo auch die Zeilen neu gefüllt werden.
    // §360 Die Abhängigkeiten haben einen dritten Eintrag bekommen (`einlesen`). Mit der alten Zeichenfolge
    // wäre `indexOf` hier -1 gewesen und der Ausschnitt fast die ganze Datei — der Wächter hätte bestanden,
    // ohne zu wachen. Deshalb steht die Stelle jetzt selbst unter Prüfung.
    const ende = quelle.indexOf('}, [kindId, stand, einlesen])')
    expect(ende).toBeGreaterThan(0)
    const fuellen = quelle.slice(quelle.indexOf('useEffect(() => {'), ende)
    expect(fuellen).toContain('setEingaben(e)')
    expect(fuellen).toContain('setGelesen(fassungAktuell.current)')
    expect(quelle.match(/setGelesen\(/g)).toHaveLength(1)
  })

  it('… und sperrt „Speichern", solange Akte und Zeilen auseinanderliegen; „Neu einlesen" füllt neu', () => {
    const quelle = lies('src/components/kita/Kinderheimweg.tsx')
    expect(quelle).toContain('const veraltet = fassung !== gelesen')
    expect(quelle).toContain('disabled={veraltet} onClick={() => void speichern()} data-kita="heimweg-speichern"')
    expect(quelle).toMatch(/data-kita="heimweg-neu-einlesen"\s+onClick=\{\(\) => setStand\(n => n \+ 1\)\}/)
    // Nach einer Ablehnung lädt die Akte nach — die Zeilen bleiben stehen (kein `setStand`).
    const abgelehnt = quelle.slice(quelle.indexOf('if (!r.ok) {'), quelle.indexOf("showToast('Heimweg gespeichert'"))
    expect(abgelehnt).toContain("if (r.body.grund === 'inzwischen_geaendert') await onGespeichert()")
    expect(abgelehnt).not.toContain('setStand')
  })
})
