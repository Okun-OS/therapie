import { describe, it, expect } from 'vitest'
import {
  ABGLEICH, zeitenAus, zeitenAm, gleicheZeiten, aenderungPruefen, standardAb, tagesabgleich, monatsabgleich, dauerText, wocheKurz,
  type Betreuungsstand,
} from '@/lib/kita/betreuungszeit'

// 2026: Der 7. Dezember ist ein Montag.
const MO = '2026-12-07', DI = '2026-12-08', SA = '2026-12-05'
const zeit = (wochentag: number, von = '08:00', bis = '14:00') => ({ wochentag, von, bis })
const FUENF = [1, 2, 3, 4, 5].map(w => zeit(w))
const DREI = [1, 2, 3].map(w => zeit(w, '09:00', '15:00'))

describe('§327 zeitenAus — eine abgelegte Fassung lesen', () => {
  it('liest, was nach Zeiten aussieht', () => {
    expect(zeitenAus([{ wochentag: 1, von: '08:00', bis: '14:00' }, { wochentag: 5, von: '07:30', bis: '12:00' }]))
      .toEqual([{ wochentag: 1, von: '08:00', bis: '14:00' }, { wochentag: 5, von: '07:30', bis: '12:00' }])
  })

  it('lässt weg, was keine Zeit ist — und nimmt nichts mit, was nicht dazugehört', () => {
    expect(zeitenAus([
      { wochentag: 0, von: '08:00', bis: '14:00' }, { wochentag: 8, von: '08:00', bis: '14:00' },
      { wochentag: 1.5, von: '08:00', bis: '14:00' }, { wochentag: '1', von: '08:00', bis: '14:00' },
      { wochentag: 1, von: '8:00', bis: '14:00' }, { wochentag: 1, von: '08:00', bis: '24:00' },
      { wochentag: 1, von: '08:00' }, null, 'Montag', 7,
      { wochentag: 2, von: '08:00', bis: '14:00', kindId: 'geheim', id: 'x' },
    ])).toEqual([{ wochentag: 2, von: '08:00', bis: '14:00' }])
  })

  it('aus nichts wird nichts', () => {
    expect([null, undefined, 'x', 5, {}, []].map(zeitenAus)).toEqual([[], [], [], [], [], []])
  })
})

describe('§327 zeitenAm — welche Betreuungszeiten an einem Tag galten', () => {
  const HEUTE = [zeit(1), zeit(2)]

  it('ohne abgelegte Fassung gelten die von heute — für jeden Tag', () => {
    expect(zeitenAm(HEUTE, [], '2020-01-01')).toBe(HEUTE)
    expect(zeitenAm(HEUTE, [], '2026-12-08')).toBe(HEUTE)
  })

  it('bis zum letzten Tag einer Fassung gilt sie — am Tag danach die nächste', () => {
    const staende: Betreuungsstand[] = [{ gueltigBis: '2026-07-31', zeiten: FUENF }]
    expect(zeitenAm(HEUTE, staende, '2026-03-12')).toBe(FUENF)
    expect(zeitenAm(HEUTE, staende, '2026-07-31')).toBe(FUENF)
    expect(zeitenAm(HEUTE, staende, '2026-08-01')).toBe(HEUTE)
  })

  it('bei mehreren Fassungen gilt die ÄLTESTE, die den Tag noch erreicht — gleich in welcher Reihenfolge sie kommen', () => {
    const staende: Betreuungsstand[] = [
      { gueltigBis: '2026-07-31', zeiten: DREI },
      { gueltigBis: '2025-12-31', zeiten: FUENF },
    ]
    expect(zeitenAm(HEUTE, staende, '2025-06-01')).toBe(FUENF)
    expect(zeitenAm(HEUTE, staende, '2025-12-31')).toBe(FUENF)
    expect(zeitenAm(HEUTE, staende, '2026-01-01')).toBe(DREI)
    expect(zeitenAm(HEUTE, staende, '2026-07-31')).toBe(DREI)
    expect(zeitenAm(HEUTE, staende, '2026-08-01')).toBe(HEUTE)
    expect(zeitenAm(HEUTE, [...staende].reverse(), '2025-06-01')).toBe(FUENF)
  })

  it('eine abgelegte LEERE Fassung heißt: Damals war nichts eingetragen', () => {
    expect(zeitenAm(HEUTE, [{ gueltigBis: '2026-07-31', zeiten: [] }], '2026-03-12')).toEqual([])
  })
})

describe('§327 gleicheZeiten', () => {
  it('dieselben Zeiten in anderer Reihenfolge sind dieselben', () => {
    expect(gleicheZeiten([zeit(1), zeit(2)], [zeit(2), zeit(1)])).toBe(true)
    expect(gleicheZeiten([], [])).toBe(true)
  })

  it('GEGENPROBE: ein anderer Tag, eine andere Uhrzeit, einer mehr oder weniger sind andere', () => {
    expect(gleicheZeiten([zeit(1)], [zeit(2)])).toBe(false)
    expect(gleicheZeiten([zeit(1)], [zeit(1, '08:00', '14:30')])).toBe(false)
    expect(gleicheZeiten([zeit(1)], [zeit(1, '07:45', '14:00')])).toBe(false)
    expect(gleicheZeiten([zeit(1)], [zeit(1), zeit(2)])).toBe(false)
    expect(gleicheZeiten([zeit(1)], [])).toBe(false)
  })
})

describe('§327 aenderungPruefen — ab wann neue Zeiten gelten dürfen', () => {
  const lage = { heute: '2026-12-08', betreuungVon: '2025-08-01', letzterStandBis: null as string | null }

  it('ab heute: Die alte Fassung galt bis gestern', () => {
    expect(aenderungPruefen({ ...lage, ab: '2026-12-08' })).toEqual({ ok: true, ablegenBis: '2026-12-07' })
  })

  it('rückwirkend: Die alte Fassung galt bis zum Tag davor — auch über Monat und Jahr', () => {
    expect(aenderungPruefen({ ...lage, ab: '2026-12-01' })).toEqual({ ok: true, ablegenBis: '2026-11-30' })
    expect(aenderungPruefen({ ...lage, ab: '2026-01-01' })).toEqual({ ok: true, ablegenBis: '2025-12-31' })
  })

  it('für morgen nicht — wer später ändern will, trägt es ein, wenn es gilt', () => {
    const p = aenderungPruefen({ ...lage, ab: '2026-12-09' })
    expect(p.ok).toBe(false)
    if (!p.ok) expect(p.text).toMatch(/ab heute oder früher/)
  })

  it('nicht vor der letzten Änderung — und am selben Tag auch nicht', () => {
    const mit = { ...lage, letzterStandBis: '2026-07-31' }
    const davor = aenderungPruefen({ ...mit, ab: '2026-06-01' })
    expect(davor.ok).toBe(false)
    if (!davor.ok) expect(davor.text).toMatch(/nach dem 31\.07\.2026 geändert/)
    expect(aenderungPruefen({ ...mit, ab: '2026-07-31' }).ok).toBe(false)
  })

  it('GEGENPROBE: einen Tag nach der letzten Änderung geht es — aber abgelegt wird NICHTS: Die Fassung dazwischen galt keinen Tag', () => {
    expect(aenderungPruefen({ ...lage, letzterStandBis: '2026-07-31', ab: '2026-08-01' })).toEqual({ ok: true, ablegenBis: null })
    // Am selben Tag zweimal geändert — der Tippfehler von vorhin darf nicht rückwirkend in der Akte landen.
    expect(aenderungPruefen({ ...lage, letzterStandBis: '2026-12-07', ab: '2026-12-08' })).toEqual({ ok: true, ablegenBis: null })
  })

  it('… zwei Tage danach hat sie einen Tag gegolten und wird abgelegt', () => {
    expect(aenderungPruefen({ ...lage, letzterStandBis: '2026-07-31', ab: '2026-08-02' })).toEqual({ ok: true, ablegenBis: '2026-08-01' })
  })

  it('nie liegen zwei Fassungen mit demselben „galt bis" in der Akte — wie auch immer geändert wird', () => {
    // Jede denkbare Folge von Änderungen in zwei Wochen: Was abgelegt wird, liegt immer NACH der jüngsten Fassung.
    const tage = Array.from({ length: 14 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`)
    for (const letzter of [null, ...tage]) {
      for (const ab of tage) {
        const p = aenderungPruefen({ heute: '2026-12-14', betreuungVon: '2026-11-01', letzterStandBis: letzter, ab })
        if (p.ok && p.ablegenBis && letzter) expect(p.ablegenBis > letzter, `${letzter} → ${ab}`).toBe(true)
      }
    }
  })

  it('ab dem ersten Tag der Betreuung oder davor: Die alte Fassung hat nie gegolten — sie wird ersetzt, nicht abgelegt', () => {
    expect(aenderungPruefen({ ...lage, ab: '2025-08-01' })).toEqual({ ok: true, ablegenBis: null })
    expect(aenderungPruefen({ ...lage, ab: '2025-01-01' })).toEqual({ ok: true, ablegenBis: null })
    expect(aenderungPruefen({ ...lage, ab: '2025-08-02' })).toEqual({ ok: true, ablegenBis: '2025-08-01' })
  })
})

describe('§327 standardAb — ab wann Zeiten gelten, wenn niemand einen Tag nennt', () => {
  it('eine Änderung gilt ab heute', () => {
    expect(standardAb({ heute: '2026-12-08', betreuungVon: '2025-08-01', erstesMal: false })).toBe('2026-12-08')
  })

  it('das ERSTE Eintragen gilt seit Beginn der Betreuung', () => {
    expect(standardAb({ heute: '2026-12-08', betreuungVon: '2025-08-01', erstesMal: true })).toBe('2025-08-01')
  })

  it('beginnt die Betreuung erst noch, bleibt es bei heute — sonst wiese die Prüfung das erste Eintragen ab', () => {
    const ab = standardAb({ heute: '2026-12-08', betreuungVon: '2027-01-04', erstesMal: true })
    expect(ab).toBe('2026-12-08')
    expect(aenderungPruefen({ ab, heute: '2026-12-08', betreuungVon: '2027-01-04', letzterStandBis: null })).toEqual({ ok: true, ablegenBis: null })
  })

  it('GEGENPROBE: mit dem Beginn der Betreuung als Tag wäre es abgewiesen', () => {
    expect(aenderungPruefen({ ab: '2027-01-04', heute: '2026-12-08', betreuungVon: '2027-01-04', letzterStandBis: null }).ok).toBe(false)
  })

  it('beginnt die Betreuung heute, ist es gleich', () => {
    expect(standardAb({ heute: '2026-12-08', betreuungVon: '2026-12-08', erstesMal: true })).toBe('2026-12-08')
  })
})

describe('§327 tagesabgleich — ein Tag gegen das, was vereinbart war', () => {
  const da = (kommen: string, gehen: string | null, bestaetigt = true) => ({ kommen, gehen, bestaetigt })
  const WOCHE = [zeit(1, '08:00', '14:00'), zeit(2, '08:00', '14:00')]

  it('genau wie vereinbart: nichts mehr, nichts außerhalb', () => {
    expect(tagesabgleich([da('08:00', '14:00')], WOCHE, MO)).toEqual({
      da: true, anwesend: 360, ohneGehzeit: false, vereinbart: { von: '08:00', bis: '14:00', minuten: 360 }, ohneZeiten: false,
      mehr: 0, ausserhalb: 0, ueberschritten: false,
    })
  })

  it('kürzer da: nichts mehr', () => {
    const t = tagesabgleich([da('09:00', '12:00')], WOCHE, MO)
    expect([t.anwesend, t.mehr, t.ausserhalb, t.ueberschritten]).toEqual([180, 0, 0, false])
  })

  it('früher gekommen und später gegangen: mehr UND außerhalb', () => {
    const t = tagesabgleich([da('07:30', '14:45')], WOCHE, MO)
    expect([t.anwesend, t.mehr, t.ausserhalb, t.ueberschritten]).toEqual([435, 75, 75, true])
  })

  it('verschoben — neun bis drei statt acht bis zwei: NICHT länger da, aber eine Stunde außerhalb', () => {
    const t = tagesabgleich([da('09:00', '15:00')], WOCHE, MO)
    expect([t.anwesend, t.mehr, t.ausserhalb, t.ueberschritten]).toEqual([360, 0, 60, false])
  })

  it('die Toleranz: fünfzehn Minuten mehr zählen nicht, sechzehn schon', () => {
    expect(ABGLEICH.toleranzMinuten).toBe(15)
    expect(tagesabgleich([da('08:00', '14:15')], WOCHE, MO).ueberschritten).toBe(false)
    expect(tagesabgleich([da('08:00', '14:16')], WOCHE, MO).ueberschritten).toBe(true)
    expect(tagesabgleich([da('08:00', '14:16')], WOCHE, MO).mehr).toBe(16)
  })

  it('zwei Aufenthalte am Tag zählen zusammen — die Lücke dazwischen nicht', () => {
    const t = tagesabgleich([da('08:00', '11:00'), da('12:00', '15:00')], WOCHE, MO)
    expect([t.anwesend, t.mehr, t.ausserhalb]).toEqual([360, 0, 60])
  })

  it('ein Aufenthalt ganz vor oder ganz nach der vereinbarten Zeit liegt ganz außerhalb', () => {
    expect(tagesabgleich([da('06:00', '07:30')], WOCHE, MO).ausserhalb).toBe(90)
    expect(tagesabgleich([da('15:00', '16:00')], WOCHE, MO).ausserhalb).toBe(60)
    expect(tagesabgleich([da('06:00', '07:30'), da('15:00', '16:00')], WOCHE, MO).mehr).toBe(0)   // zusammen 150 Minuten — weniger als vereinbart
  })

  it('eine Meldung der Eltern, die niemand bestätigt hat, zählt nicht', () => {
    const t = tagesabgleich([da('07:00', '18:00', false)], WOCHE, MO)
    expect([t.anwesend, t.mehr, t.ausserhalb, t.ohneGehzeit]).toEqual([0, 0, 0, false])
  })

  it('ein Aufenthalt ohne Gehzeit hat keine Dauer — er wird ausgewiesen, nicht geschätzt', () => {
    const t = tagesabgleich([da('08:00', null)], WOCHE, MO)
    expect([t.anwesend, t.ohneGehzeit, t.mehr, t.ueberschritten]).toEqual([0, true, 0, false])
    const zwei = tagesabgleich([da('08:00', '12:00'), da('13:00', null)], WOCHE, MO)
    expect([zwei.anwesend, zwei.ohneGehzeit]).toEqual([240, true])
  })

  it('GEGENPROBE: eine UNBESTÄTIGTE Meldung ohne Gehzeit ist kein „ohne Gehzeit"', () => {
    expect(tagesabgleich([da('08:00', null, false)], WOCHE, MO).ohneGehzeit).toBe(false)
  })

  it('da an einem Wochentag, für den nichts vereinbart ist: jede Minute ist mehr und außerhalb', () => {
    const t = tagesabgleich([da('08:00', '12:00')], WOCHE, '2026-12-09')   // Mittwoch
    expect(t).toEqual({
      da: true, anwesend: 240, ohneGehzeit: false, vereinbart: null, ohneZeiten: false, mehr: 240, ausserhalb: 240, ueberschritten: true,
    })
  })

  it('… aber zehn Minuten an so einem Tag überschreiten nichts', () => {
    expect(tagesabgleich([da('08:00', '08:10')], WOCHE, '2026-12-09').ueberschritten).toBe(false)
  })

  it('ohne eingetragene Zeiten gibt es NICHTS abzugleichen — auch am Samstag nicht', () => {
    for (const tag of [MO, SA]) {
      expect(tagesabgleich([da('07:00', '18:00')], [], tag)).toEqual({
        da: true, anwesend: 660, ohneGehzeit: false, vereinbart: null, ohneZeiten: true, mehr: null, ausserhalb: null, ueberschritten: false,
      })
    }
  })

  it('eine Zeit, die vor ihrem Beginn endet, ist keine: Steht nur sie da, gibt es nichts abzugleichen', () => {
    expect(tagesabgleich([da('08:00', '12:00')], [zeit(1, '14:00', '08:00')], MO).ohneZeiten).toBe(true)
    // Neben einer gültigen zählt sie einfach nicht — der Montag ist dann ein Tag ohne Vereinbarung.
    const t = tagesabgleich([da('08:00', '12:00')], [zeit(1, '14:00', '08:00'), zeit(2)], MO)
    expect([t.ohneZeiten, t.vereinbart, t.mehr]).toEqual([false, null, 240])
  })

  it('ein Tag ohne Aufenthalt: nichts da, nichts mehr — die Vereinbarung steht trotzdem da', () => {
    expect(tagesabgleich([], WOCHE, DI)).toEqual({
      da: false, anwesend: 0, ohneGehzeit: false, vereinbart: { von: '08:00', bis: '14:00', minuten: 360 }, ohneZeiten: false,
      mehr: 0, ausserhalb: 0, ueberschritten: false,
    })
  })
})

describe('§327 monatsabgleich', () => {
  const tag = (anwesend: number, mehr: number | null, mehrDazu: Partial<ReturnType<typeof tagesabgleich>> = {}) => ({
    da: anwesend > 0 || !!mehrDazu.ohneGehzeit, anwesend, ohneGehzeit: false, vereinbart: { von: '08:00', bis: '14:00', minuten: 360 }, ohneZeiten: false,
    mehr, ausserhalb: mehr, ueberschritten: (mehr ?? 0) > 15, ...mehrDazu,
  })

  it('zählt Tage mit Anwesenheit, die Minuten, die vereinbarte Dauer an diesen Tagen', () => {
    const m = monatsabgleich([tag(360, 0), tag(300, 0), tag(0, 0)])
    expect([m.tage, m.anwesend, m.vereinbart]).toEqual([2, 660, 720])
  })

  it('„mehr" zählt nur an Tagen über der Toleranz — dort aber ganz', () => {
    const m = monatsabgleich([tag(370, 10), tag(375, 15), tag(376, 16), tag(420, 60)])
    expect([m.tageUeberschritten, m.mehr]).toEqual([2, 76])
  })

  it('„außerhalb" zählt alle Tage zusammen', () => {
    const m = monatsabgleich([tag(360, 0, { ausserhalb: 60 }), tag(370, 10, { ausserhalb: 10 })])
    expect(m.ausserhalb).toBe(70)
  })

  it('ein Tag nur mit einem Aufenthalt ohne Gehzeit zählt als Tag — und steht für sich', () => {
    const m = monatsabgleich([tag(0, 0, { ohneGehzeit: true }), tag(360, 0)])
    expect([m.tage, m.tageOhneGehzeit, m.anwesend]).toEqual([2, 1, 360])
  })

  it('ein bestätigter Aufenthalt von null Minuten ist ein Tag — das Gruppenbuch zählt ihn auch', () => {
    const t = tagesabgleich([{ kommen: '08:00', gehen: '08:00', bestaetigt: true }], [{ wochentag: 1, von: '08:00', bis: '14:00' }], '2026-12-07')
    expect([t.da, t.anwesend, t.ohneGehzeit]).toEqual([true, 0, false])
    expect(monatsabgleich([t]).tage).toBe(1)
  })

  it('GEGENPROBE: eine unbestätigte Meldung macht keinen Tag — mit oder ohne Gehzeit', () => {
    const zeiten = [{ wochentag: 1, von: '08:00', bis: '14:00' }]
    const offen = tagesabgleich([{ kommen: '08:00', gehen: null, bestaetigt: false }], zeiten, '2026-12-07')
    const zu = tagesabgleich([{ kommen: '08:00', gehen: '14:00', bestaetigt: false }], zeiten, '2026-12-07')
    expect([offen.da, zu.da, monatsabgleich([offen, zu]).tage]).toEqual([false, false, 0])
  })

  it('Tage ohne Vereinbarung für den Wochentag und Tage ganz ohne Zeiten stehen getrennt', () => {
    const m = monatsabgleich([
      tag(240, 240, { vereinbart: null }),
      tag(300, null, { vereinbart: null, ohneZeiten: true, ausserhalb: null }),
      tag(360, 0),
    ])
    expect([m.tage, m.tageOhneVereinbarung, m.tageOhneZeiten, m.vereinbart, m.tageUeberschritten, m.mehr]).toEqual([3, 1, 1, 360, 1, 240])
  })

  it('waren nie Zeiten eingetragen, gibt es keine vereinbarte Dauer — nicht null Minuten', () => {
    const m = monatsabgleich([tag(300, null, { vereinbart: null, ohneZeiten: true, ausserhalb: null })])
    expect([m.vereinbart, m.mehr, m.ausserhalb, m.tageUeberschritten]).toEqual([null, 0, 0, 0])
  })

  it('ein leerer Monat ergibt lauter Nullen', () => {
    expect(monatsabgleich([])).toEqual({
      tage: 0, anwesend: 0, vereinbart: null, tageUeberschritten: 0, mehr: 0, ausserhalb: 0,
      tageOhneGehzeit: 0, tageOhneVereinbarung: 0, tageOhneZeiten: 0,
    })
  })
})

describe('§327 dauerText', () => {
  it('schreibt Stunden und Minuten, wie man sie sagt', () => {
    expect([0, 45, 60, 405, 600].map(dauerText)).toEqual(['0 Min', '45 Min', '1 Std', '6 Std 45 Min', '10 Std'])
  })
})

describe('§327 wocheKurz — eine Woche in einer Zeile', () => {
  const z = (wochentag: number, von = '08:00', bis = '14:00') => ({ wochentag, von, bis })

  it('fünf gleiche Tage sind eine Spanne', () => {
    expect(wocheKurz([1, 2, 3, 4, 5].map(w => z(w)))).toBe('Mo–Fr 08:00–14:00')
  })

  it('zwei Tage in Folge werden aufgezählt, erst drei sind eine Spanne', () => {
    expect(wocheKurz([z(1), z(2)])).toBe('Mo, Di 08:00–14:00')
    expect(wocheKurz([z(1), z(2), z(3)])).toBe('Mo–Mi 08:00–14:00')
  })

  it('Tage mit derselben Zeit stehen zusammen — auch wenn sie nicht aufeinanderfolgen', () => {
    expect(wocheKurz([z(1), z(3), z(5)])).toBe('Mo, Mi, Fr 08:00–14:00')
    expect(wocheKurz([z(1), z(2), z(3), z(5), z(6), z(7)])).toBe('Mo–Mi, Fr–So 08:00–14:00')
  })

  it('verschiedene Zeiten stehen nebeneinander, in der Reihenfolge der Woche', () => {
    expect(wocheKurz([z(5, '08:00', '12:00'), z(1), z(2), z(3), z(4)])).toBe('Mo–Do 08:00–14:00 · Fr 08:00–12:00')
    expect(wocheKurz([z(2, '09:00', '15:00'), z(1), z(3)])).toBe('Mo, Mi 08:00–14:00 · Di 09:00–15:00')
  })

  it('die Reihenfolge der Eingabe ist gleich', () => {
    expect(wocheKurz([z(5), z(3), z(1), z(4), z(2)])).toBe('Mo–Fr 08:00–14:00')
  })

  it('nichts eingetragen steht da — nicht ein leerer Text', () => {
    expect(wocheKurz([])).toBe('keine Zeiten eingetragen')
    // Eine Zeit, die vor ihrem Beginn endet, ist keine.
    expect(wocheKurz([z(1, '14:00', '08:00')])).toBe('keine Zeiten eingetragen')
  })

  it('ein doppelter Wochentag steht nur einmal da', () => {
    expect(wocheKurz([z(1), z(1), z(2)])).toBe('Mo, Di 08:00–14:00')
  })
})
