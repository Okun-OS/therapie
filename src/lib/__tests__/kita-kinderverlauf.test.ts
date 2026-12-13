import { describe, it, expect } from 'vitest'
import { verlaufRechnen, mehrbetreuungRechnen, type Verlaufsstand } from '@/lib/kita/kinderverlauf'
import { ANWESEND, buchRechnen, tagPlus } from '@/lib/kita/gruppenbuch'

// 2026: Der 30. November ist ein Montag, der 5. Dezember ein Samstag, der 7. ein Montag.
const MO = '2026-11-30', DI = '2026-12-01', MI = '2026-12-02', DO = '2026-12-03', FR = '2026-12-04', SA = '2026-12-05', SO = '2026-12-06'
const WOCHE = [MO, DI, MI, DO, FR, SA, SO]
const WERKTAGS = [1, 2, 3, 4, 5].map(w => ({ wochentag: w, von: '08:00', bis: '14:00' }))

let nr = 0
const da = (datum: string, kommen: string, gehen: string | null, mehr: { unitId?: string; bestaetigt?: boolean; id?: string } = {}) => ({
  id: mehr.id ?? `a${++nr}`, datum, kommen, gehen, unitId: mehr.unitId ?? 'g1',
  kommenQuelle: 'fachkraft', gehenQuelle: gehen ? 'fachkraft' : null,
  bestaetigtAm: mehr.bestaetigt === false ? null : new Date('2026-12-01T08:00:00Z'),
})

const rechne = (teil: Partial<Parameters<typeof verlaufRechnen>[0]> = {}) => verlaufRechnen({
  tage: WOCHE, heute: '2026-12-20',
  kind: { betreuungVon: '2025-08-01', betreuungBis: null },
  zugehoerigkeiten: [{ unitId: 'g1', von: '2025-08-01', bis: null }],
  aufenthalte: [], abwesenheiten: [], zeiten: WERKTAGS, staende: [], ohneBetrieb: {},
  ...teil,
})
const staende = (v: ReturnType<typeof verlaufRechnen>) => v.tage.map(t => t.stand)

describe('§327 verlaufRechnen — eine Woche eines Kindes', () => {
  const woche = () => rechne({
    aufenthalte: [
      da(MO, '08:00', '14:00'),
      da(DI, '08:00', '15:00'),
      da(FR, '08:10', null, { bestaetigt: false }),
    ],
    abwesenheiten: [{ von: DO, bis: DO }],
  })

  it('je Tag, was war: da, da, fehlt, abgemeldet, nur gemeldet — und am Wochenende nichts', () => {
    expect(staende(woche())).toEqual<Verlaufsstand[]>(['anwesend', 'anwesend', 'fehlt', 'abgemeldet', 'gemeldet', 'frei', 'frei'])
  })

  it('die Summe: zwei Tage da, einer abgemeldet, einer gefehlt, eine Meldung ohne Bestätigung', () => {
    const { summe } = woche()
    expect([summe.tage, summe.abgemeldet, summe.fehlt, summe.nurGemeldet, summe.ohneGruppe]).toEqual([2, 1, 1, 1, 0])
  })

  it('der Abgleich: dreizehn Stunden da, zwölf vereinbart, an einem Tag eine Stunde länger', () => {
    const { summe, tage } = woche()
    expect([summe.anwesend, summe.vereinbart, summe.tageUeberschritten, summe.mehr, summe.ausserhalb]).toEqual([780, 720, 1, 60, 60])
    expect(tage[1].abgleich).toMatchObject({ anwesend: 420, mehr: 60, ausserhalb: 60, ueberschritten: true, vereinbart: { von: '08:00', bis: '14:00' } })
  })

  it('die Aufenthalte stehen dabei — mit Gruppe, Quelle und ob bestätigt', () => {
    const { tage } = woche()
    expect(tage[0].aufenthalte).toEqual([{
      id: expect.any(String), unitId: 'g1', kommen: '08:00', gehen: '14:00', kommenQuelle: 'fachkraft', gehenQuelle: 'fachkraft', bestaetigt: true,
    }])
    expect(tage[4].aufenthalte[0].bestaetigt).toBe(false)
    expect(tage[2].aufenthalte).toEqual([])
  })

  it('GEGENPROBE: die unbestätigte Meldung zählt nicht als Tag und nicht als Zeit', () => {
    const mit = woche().summe
    const ohne = rechne({ aufenthalte: [da(MO, '08:00', '14:00'), da(DI, '08:00', '15:00')], abwesenheiten: [{ von: DO, bis: DO }] }).summe
    expect([mit.tage, mit.anwesend]).toEqual([ohne.tage, ohne.anwesend])
    // … ohne sie hätte das Kind am Freitag gefehlt.
    expect([mit.fehlt, ohne.fehlt]).toEqual([1, 2])
  })

  it('„Tage da" sind genau die Tage, die das Gruppenbuch anwesend nennt — auch null Minuten und eine fehlende Gehzeit', () => {
    const v = rechne({
      aufenthalte: [da(MO, '08:00', '08:00'), da(DI, '08:00', null), da(MI, '08:00', '14:00'), da(DO, '09:00', '10:00', { bestaetigt: false })],
    })
    expect(staende(v).slice(0, 4)).toEqual(['anwesend', 'ohne_gehzeit', 'anwesend', 'gemeldet'])
    expect(v.summe.tage).toBe(v.tage.filter(t => (ANWESEND as readonly string[]).includes(t.stand)).length)
    expect([v.summe.tage, v.summe.tageOhneGehzeit, v.summe.anwesend]).toEqual([3, 1, 360])
  })
})

describe('§327 verlaufRechnen — welche Tage im Verlauf stehen', () => {
  it('vor dem ersten und nach dem letzten Tag der Betreuung steht nichts — der erste und der letzte zählen', () => {
    const v = rechne({ kind: { betreuungVon: DI, betreuungBis: DO } })
    expect(v.tage.map(t => t.tag)).toEqual([DI, MI, DO])
    expect(staende(v)).toEqual(['fehlt', 'fehlt', 'fehlt'])
  })

  it('ein Aufenthalt außerhalb der Betreuung steht trotzdem da: Er ist die Unterlage', () => {
    const v = rechne({ kind: { betreuungVon: DI, betreuungBis: DO }, aufenthalte: [da(MO, '08:00', '12:00')] })
    expect(v.tage.map(t => t.tag)).toEqual([MO, DI, MI, DO])
    expect(v.tage[0].stand).toBe('anwesend')
  })

  it('GEGENPROBE: ohne Aufenthalt steht der Tag vor der Betreuung nicht da — auch nicht als „fehlt"', () => {
    const v = rechne({ kind: { betreuungVon: DI, betreuungBis: null } })
    expect(v.tage.find(t => t.tag === MO)).toBeUndefined()
    expect(v.summe.fehlt).toBe(4)
  })

  it('ein leerer Zeitraum ergibt nichts', () => {
    const v = rechne({ tage: [] })
    expect(v.tage).toEqual([])
    expect([v.summe.tage, v.summe.fehlt, v.summe.abgemeldet, v.summe.vereinbart]).toEqual([0, 0, 0, null])
  })
})

describe('§327 verlaufRechnen — das Haus war zu, das Kind hatte keine Gruppe, der Tag ist heute', () => {
  it('an einem Feiertag fehlt niemand — und der Grund steht dabei', () => {
    const v = rechne({ ohneBetrieb: { [MI]: 'Buß- und Bettag' } })
    expect(v.tage[2]).toMatchObject({ stand: 'frei', ohneBetrieb: 'Buß- und Bettag' })
    expect(v.tage[1]).toMatchObject({ stand: 'fehlt', ohneBetrieb: null })
    expect(v.summe.fehlt).toBe(4)
  })

  it('zwei Wochen abgemeldet sind ZEHN Tage — Wochenenden zählen nicht, ein Feiertag dazwischen auch nicht', () => {
    const tage = Array.from({ length: 14 }, (_, i) => tagPlus(MO, i))
    const v = rechne({ tage, abwesenheiten: [{ von: MO, bis: tagPlus(MO, 13) }] })
    expect(v.summe.abgemeldet).toBe(10)
    const mitFeiertag = rechne({ tage, abwesenheiten: [{ von: MO, bis: tagPlus(MO, 13) }], ohneBetrieb: { [DI]: 'Feiertag' } })
    expect(mitFeiertag.summe.abgemeldet).toBe(9)
    expect(mitFeiertag.tage[1].stand).toBe('frei')
  })

  it('ein Betreuungstag ohne Gruppe ist nicht „fehlt": Das Kind stand in keiner Liste', () => {
    const v = rechne({ zugehoerigkeiten: [{ unitId: 'g1', von: DO, bis: null }] })
    expect(staende(v)).toEqual(['ohne_gruppe', 'ohne_gruppe', 'ohne_gruppe', 'fehlt', 'fehlt', 'frei', 'frei'])
    expect([v.summe.ohneGruppe, v.summe.fehlt]).toEqual([3, 2])
    expect(v.tage[0].unitId).toBeNull()
  })

  it('… mit einem Aufenthalt an so einem Tag war es da — und die Gruppe ist die, in der es gebucht war', () => {
    const v = rechne({ zugehoerigkeiten: [], aufenthalte: [da(MO, '08:00', '12:00', { unitId: 'g7' })] })
    expect(v.tage[0]).toMatchObject({ stand: 'anwesend', unitId: 'g7' })
    expect(v.tage[5].stand).toBe('frei')   // Samstag: kein Betreuungstag, also auch kein „ohne Gruppe"
  })

  it('heute: noch nicht da heißt „erwartet" und zählt nicht als gefehlt; ein offener Aufenthalt heißt „da"', () => {
    const offen = rechne({ heute: DI, tage: [MO, DI] })
    expect(staende(offen)).toEqual(['fehlt', 'erwartet'])
    expect(offen.summe.fehlt).toBe(1)
    const da1 = rechne({ heute: DI, tage: [MO, DI], aufenthalte: [da(DI, '08:00', null)] })
    expect(staende(da1)).toEqual(['fehlt', 'da'])
    expect([da1.summe.tage, da1.summe.tageOhneGehzeit]).toEqual([1, 1])
  })
})

describe('§327 verlaufRechnen — die Gruppe des Tages', () => {
  it('ohne Aufenthalt die, zu der das Kind gehörte — auch über einen Wechsel hinweg', () => {
    const v = rechne({ zugehoerigkeiten: [{ unitId: 'g1', von: '2025-08-01', bis: DI }, { unitId: 'g2', von: MI, bis: null }] })
    expect(v.tage.map(t => t.unitId)).toEqual(['g1', 'g1', 'g2', 'g2', 'g2', 'g2', 'g2'])
  })

  it('mit Aufenthalt die, in der es gebucht war — die bestätigte vor der nur gemeldeten', () => {
    const v = rechne({
      aufenthalte: [da(MO, '07:30', null, { unitId: 'g9', bestaetigt: false }), da(MO, '08:00', '14:00', { unitId: 'g2' })],
    })
    expect(v.tage[0].unitId).toBe('g2')
    expect(v.tage[0].aufenthalte.map(a => a.unitId)).toEqual(['g9', 'g2'])
  })

  it('zwei Aufenthalte in zwei Gruppen am selben Tag: beide stehen da, nach dem Kommen geordnet, und zählen zusammen', () => {
    const v = rechne({ aufenthalte: [da(MO, '12:00', '15:00', { unitId: 'g2' }), da(MO, '08:00', '11:30')] })
    expect(v.tage[0].aufenthalte.map(a => [a.unitId, a.kommen])).toEqual([['g1', '08:00'], ['g2', '12:00']])
    expect(v.tage[0].abgleich).toMatchObject({ anwesend: 390, mehr: 30, ausserhalb: 60, ueberschritten: true })
  })
})

describe('§327 verlaufRechnen — gerechnet wird mit den Zeiten, die an dem Tag galten', () => {
  // Bis Dienstag waren acht Stunden vereinbart, seit Mittwoch sind es vier.
  const ACHT = [1, 2, 3, 4, 5].map(w => ({ wochentag: w, von: '08:00', bis: '16:00' }))
  const VIER = [1, 2, 3, 4, 5].map(w => ({ wochentag: w, von: '08:00', bis: '12:00' }))
  const lage = {
    zeiten: VIER, staende: [{ gueltigBis: DI, zeiten: ACHT }],
    aufenthalte: [da(DI, '08:00', '15:00'), da(MI, '08:00', '15:00')],
  }

  it('derselbe Tag von acht bis drei: am Dienstag im Rahmen, am Mittwoch drei Stunden länger', () => {
    const v = rechne(lage)
    expect(v.tage[1].abgleich).toMatchObject({ vereinbart: { von: '08:00', bis: '16:00' }, mehr: 0, ueberschritten: false })
    expect(v.tage[2].abgleich).toMatchObject({ vereinbart: { von: '08:00', bis: '12:00' }, mehr: 180, ueberschritten: true })
    expect([v.summe.tageUeberschritten, v.summe.mehr, v.summe.vereinbart]).toEqual([1, 180, 480 + 240])
  })

  it('GEGENPROBE: ohne die frühere Fassung wäre auch der Dienstag drei Stunden zu lang', () => {
    const v = rechne({ ...lage, staende: [] })
    expect([v.summe.tageUeberschritten, v.summe.mehr]).toEqual([2, 360])
  })

  it('auch der Betreuungstag selbst: Früher kam das Kind samstags, heute nicht mehr', () => {
    const v = rechne({ zeiten: WERKTAGS, staende: [{ gueltigBis: SA, zeiten: [{ wochentag: 6, von: '08:00', bis: '12:00' }] }] })
    // Bis Samstag galt NUR der Samstag: Die Werktage davor waren keine Betreuungstage, der Samstag schon.
    expect(staende(v)).toEqual(['frei', 'frei', 'frei', 'frei', 'frei', 'fehlt', 'frei'])
  })
})

describe('§327 Die Akte und das Gruppenbuch sagen über denselben Tag dasselbe', () => {
  it('für ein Kind in einer Gruppe steht im Verlauf je Tag, was in der Zeile des Buchs steht', () => {
    const tage = Array.from({ length: 21 }, (_, i) => tagPlus(MO, i))
    const aufenthalte = [
      da(MO, '08:00', '14:00'), da(DI, '08:00', null), da(DO, '08:05', null, { bestaetigt: false }),
      da(tagPlus(MO, 7), '08:00', '13:00'), da(tagPlus(MO, 12), '09:00', '11:00'),
    ]
    const abwesenheiten = [{ von: tagPlus(MO, 8), bis: tagPlus(MO, 15) }]
    const ohneBetrieb = { [tagPlus(MO, 9)]: 'Schließzeit: Brückentag' }
    const staendeFrueher = [{ gueltigBis: tagPlus(MO, 6), zeiten: [1, 2, 3].map(w => ({ wochentag: w, von: '08:00', bis: '14:00' })) }]

    const verlauf = rechne({ tage, heute: tagPlus(MO, 20), aufenthalte, abwesenheiten, ohneBetrieb, staende: staendeFrueher })
    const buch = buchRechnen({
      unitId: 'g1', tage, heute: tagPlus(MO, 20),
      kinder: [{ id: 'k', vorname: 'Anton', nachname: 'Auer', betreuungVon: '2025-08-01', betreuungBis: null }],
      zugehoerigkeiten: [{ kindId: 'k', unitId: 'g1', von: '2025-08-01', bis: null }],
      aufenthalte: aufenthalte.map(a => ({ ...a, kindId: 'k' })),
      abwesenheiten: abwesenheiten.map(a => ({ ...a, kindId: 'k' })),
      zeiten: WERKTAGS.map(z => ({ ...z, kindId: 'k' })),
      staende: staendeFrueher.map(s => ({ ...s, kindId: 'k' })),
      ohneBetrieb,
    })
    expect(verlauf.tage.map(t => t.stand)).toEqual(tage.map(t => buch[0].tage[t].stand))
    // Der Fall soll nicht aus lauter gleichen Tagen bestehen.
    expect(new Set(verlauf.tage.map(t => t.stand)).size).toBeGreaterThanOrEqual(6)
  })
})

describe('§327 mehrbetreuungRechnen — wer im Haus länger da war als vereinbart', () => {
  const kinder = [
    { id: 'a', vorname: 'Anton', nachname: 'Auer' },
    { id: 'b', vorname: 'Berta', nachname: 'Busch' },
    { id: 'c', vorname: 'Cem', nachname: 'Celik' },
    { id: 'd', vorname: 'Dora', nachname: 'Dietz' },
  ]
  const zeit = (kindId: string) => WERKTAGS.map(z => ({ ...z, kindId }))
  const fuer = (kindId: string, a: ReturnType<typeof da>) => ({ ...a, kindId })
  const rechneHaus = (teil: Partial<Parameters<typeof mehrbetreuungRechnen>[0]>) =>
    mehrbetreuungRechnen({ tage: WOCHE, kinder, aufenthalte: [], zeiten: [], staende: [], ...teil })

  it('in der Liste steht nur, wer an mindestens einem Tag über der Toleranz lag — die meisten Minuten zuerst', () => {
    const m = rechneHaus({
      zeiten: [...zeit('a'), ...zeit('b'), ...zeit('c')],
      aufenthalte: [
        fuer('a', da(MO, '08:00', '14:30')), fuer('a', da(DI, '08:00', '14:10')),          // 30 über, dann 10 (zählt nicht)
        fuer('b', da(MO, '08:00', '16:00')), fuer('b', da(MI, '07:00', '15:00')),          // zweimal 120
        fuer('c', da(MO, '08:00', '14:15')),                                               // genau die Toleranz
      ],
    })
    expect(m.zeilen.map(z => [z.vorname, z.abgleich.tageUeberschritten, z.abgleich.mehr])).toEqual([['Berta', 2, 240], ['Anton', 1, 30]])
    expect(m.kinderAnwesend).toBe(3)
  })

  it('bei gleich vielen Minuten nach dem Namen', () => {
    const m = rechneHaus({
      zeiten: [...zeit('a'), ...zeit('b')],
      aufenthalte: [fuer('b', da(MO, '08:00', '15:00')), fuer('a', da(MO, '08:00', '15:00'))],
    })
    expect(m.zeilen.map(z => z.vorname)).toEqual(['Anton', 'Berta'])
  })

  it('ein Kind ohne eingetragene Zeiten steht nicht in der Liste — es wird gezählt, damit die Liste nichts verschweigt', () => {
    const m = rechneHaus({ zeiten: zeit('a'), aufenthalte: [fuer('a', da(MO, '08:00', '14:00')), fuer('d', da(MO, '06:00', '19:00'))] })
    expect(m.zeilen).toEqual([])
    expect([m.kinderAnwesend, m.kinderOhneZeiten]).toEqual([2, 1])
  })

  it('als „ohne Zeiten" zählt nur, für wen an KEINEM seiner Tage Zeiten eingetragen waren', () => {
    // Bis Montag war nichts eingetragen, seit Dienstag sechs Stunden: Am Dienstag gibt es etwas abzugleichen.
    const m = rechneHaus({
      zeiten: zeit('a'), staende: [{ kindId: 'a', gueltigBis: MO, zeiten: [] }],
      aufenthalte: [fuer('a', da(MO, '06:00', '19:00')), fuer('a', da(DI, '08:00', '14:00'))],
    })
    expect([m.kinderAnwesend, m.kinderOhneZeiten, m.zeilen.length]).toEqual([1, 0, 0])
  })

  it('Tage ohne Gehzeit werden gezählt — ihre Dauer fehlt in den Minuten', () => {
    const m = rechneHaus({
      zeiten: [...zeit('a'), ...zeit('b')],
      aufenthalte: [fuer('a', da(MO, '08:00', null)), fuer('a', da(DI, '08:00', '15:00')), fuer('b', da(MO, '08:00', null))],
    })
    expect(m.tageOhneGehzeit).toBe(2)
    expect(m.zeilen.map(z => [z.vorname, z.abgleich.tage, z.abgleich.anwesend, z.abgleich.tageOhneGehzeit])).toEqual([['Anton', 2, 420, 1]])
  })

  it('wer nur gemeldet und nie bestätigt wurde, kommt gar nicht vor', () => {
    const m = rechneHaus({ zeiten: zeit('a'), aufenthalte: [fuer('a', da(MO, '06:00', '20:00', { bestaetigt: false }))] })
    expect([m.zeilen.length, m.kinderAnwesend]).toEqual([0, 0])
  })

  it('gerechnet wird mit den Zeiten, die an dem Tag galten', () => {
    const lage = {
      zeiten: [1, 2, 3, 4, 5].map(w => ({ kindId: 'a', wochentag: w, von: '08:00', bis: '12:00' })),
      aufenthalte: [fuer('a', da(MO, '08:00', '14:00'))],
    }
    expect(rechneHaus(lage).zeilen.map(z => z.abgleich.mehr)).toEqual([120])
    // Am Montag galten noch sechs Stunden.
    expect(rechneHaus({ ...lage, staende: [{ kindId: 'a', gueltigBis: MO, zeiten: WERKTAGS }] }).zeilen).toEqual([])
    // GEGENPROBE: Die frühere Fassung eines ANDEREN Kindes ändert nichts.
    expect(rechneHaus({ ...lage, staende: [{ kindId: 'b', gueltigBis: MO, zeiten: WERKTAGS }] }).zeilen).toHaveLength(1)
  })

  it('die Gruppe ist die des jüngsten bestätigten Aufenthalts im Zeitraum', () => {
    const m = rechneHaus({
      zeiten: zeit('a'),
      aufenthalte: [
        fuer('a', da(MO, '08:00', '16:00', { unitId: 'g1' })), fuer('a', da(MI, '08:00', '14:00', { unitId: 'g2' })),
        fuer('a', da(DO, '08:00', null, { unitId: 'g3', bestaetigt: false })),
        fuer('a', da('2026-12-14', '08:00', '14:00', { unitId: 'g4' })),   // außerhalb des Zeitraums
      ],
    })
    expect(m.zeilen.map(z => z.unitId)).toEqual(['g2'])
  })

  it('ein Aufenthalt außerhalb des Zeitraums zählt nicht', () => {
    const m = rechneHaus({ zeiten: zeit('a'), aufenthalte: [fuer('a', da('2026-12-14', '06:00', '20:00'))] })
    expect([m.zeilen.length, m.kinderAnwesend]).toEqual([0, 0])
  })

  it('ohne Kinder und ohne Aufenthalte ist die Liste leer', () => {
    expect(rechneHaus({})).toEqual({ zeilen: [], kinderAnwesend: 0, kinderOhneZeiten: 0, tageOhneGehzeit: 0 })
    expect(rechneHaus({ kinder: [] })).toEqual({ zeilen: [], kinderAnwesend: 0, kinderOhneZeiten: 0, tageOhneGehzeit: 0 })
  })
})
