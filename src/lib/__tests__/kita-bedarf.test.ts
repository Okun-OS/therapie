import { describe, it, expect } from 'vitest'
import {
  besetzungsregelPruefen, besetzungsregelAus, stufeFuer, fachkraefteFuer, wochentagVon,
  tagesbedarf, abgleichen, bedarfFuerDenPlan, tagesnachweis, monateZumRueckblick,
  zeitraumZumRueckblick, festschreibenBis, monatsende, monatDavor, besetzungsprofil, profilBewerten,
  type Besetzungsregel, type KindImBedarf, type BetreuungszeitZahl, type Tagesbedarf,
} from '@/lib/kita/bedarf'

/** Eine Regel mit runden Zahlen: unter 3 fünf Kinder je Fachkraft, darüber zehn. */
const REGEL: Besetzungsregel = {
  stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 5 }, { bisUnterJahre: null, kinderJeFachkraft: 10 }],
  mindestens: 1,
}
/** Eine Regel mit kleinen Zahlen, damit sich im Tagesverlauf etwas ändert. */
const ENG: Besetzungsregel = {
  stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 2 }, { bisUnterJahre: null, kinderJeFachkraft: 3 }],
  mindestens: 1,
}

describe('§320 besetzungsregelPruefen', () => {
  it('nimmt eine vollständige Regel an und gibt sie sauber zurück', () => {
    const p = besetzungsregelPruefen({
      stufen: [{ bisUnterJahre: 2, kinderJeFachkraft: 3.75 }, { bisUnterJahre: 3, kinderJeFachkraft: 5 }, { kinderJeFachkraft: 10 }],
      mindestens: 2, zusatz: 'wird nicht übernommen',
    })
    expect(p).toEqual({
      ok: true,
      regel: {
        stufen: [
          { bisUnterJahre: 2, kinderJeFachkraft: 3.75 },
          { bisUnterJahre: 3, kinderJeFachkraft: 5 },
          { bisUnterJahre: null, kinderJeFachkraft: 10 },
        ],
        mindestens: 2,
      },
    })
  })

  it('eine einzige Stufe für alle Kinder genügt', () => {
    expect(besetzungsregelPruefen({ stufen: [{ bisUnterJahre: null, kinderJeFachkraft: 8 }], mindestens: 1 }).ok).toBe(true)
  })

  const stufen = [{ bisUnterJahre: 3, kinderJeFachkraft: 5 }, { bisUnterJahre: null, kinderJeFachkraft: 10 }]
  const faelle: [string, unknown][] = [
    ['nichts', null],
    ['eine Liste statt eines Objekts', [stufen]],
    ['ohne Stufen', { stufen: [], mindestens: 1 }],
    ['sieben Stufen', {
      stufen: [1, 2, 3, 4, 5, 6].map(n => ({ bisUnterJahre: n, kinderJeFachkraft: 5 })).concat([{ bisUnterJahre: null as unknown as number, kinderJeFachkraft: 5 }]),
      mindestens: 1,
    }],
    ['die letzte Stufe mit Höchstalter', { stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 5 }, { bisUnterJahre: 6, kinderJeFachkraft: 10 }], mindestens: 1 }],
    ['eine mittlere Stufe ohne Höchstalter', { stufen: [{ bisUnterJahre: null, kinderJeFachkraft: 5 }, { bisUnterJahre: null, kinderJeFachkraft: 10 }], mindestens: 1 }],
    ['absteigende Stufen', { stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 5 }, { bisUnterJahre: 2, kinderJeFachkraft: 6 }, { bisUnterJahre: null, kinderJeFachkraft: 10 }], mindestens: 1 }],
    ['zweimal dasselbe Alter', { stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 5 }, { bisUnterJahre: 3, kinderJeFachkraft: 6 }, { bisUnterJahre: null, kinderJeFachkraft: 10 }], mindestens: 1 }],
    ['ein Alter von 0', { stufen: [{ bisUnterJahre: 0, kinderJeFachkraft: 5 }, { bisUnterJahre: null, kinderJeFachkraft: 10 }], mindestens: 1 }],
    ['ein Alter von 15', { stufen: [{ bisUnterJahre: 15, kinderJeFachkraft: 5 }, { bisUnterJahre: null, kinderJeFachkraft: 10 }], mindestens: 1 }],
    ['ein halbes Jahr', { stufen: [{ bisUnterJahre: 1.5, kinderJeFachkraft: 5 }, { bisUnterJahre: null, kinderJeFachkraft: 10 }], mindestens: 1 }],
    ['0 Kinder je Fachkraft', { stufen: [{ bisUnterJahre: null, kinderJeFachkraft: 0 }], mindestens: 1 }],
    ['31 Kinder je Fachkraft', { stufen: [{ bisUnterJahre: null, kinderJeFachkraft: 31 }], mindestens: 1 }],
    ['Kinder als Text', { stufen: [{ bisUnterJahre: null, kinderJeFachkraft: '5' }], mindestens: 1 }],
    ['keine Zahl', { stufen: [{ bisUnterJahre: null, kinderJeFachkraft: Number.NaN }], mindestens: 1 }],
    ['drei Nachkommastellen', { stufen: [{ bisUnterJahre: null, kinderJeFachkraft: 3.755 }], mindestens: 1 }],
    ['mindestens 0', { stufen, mindestens: 0 }],
    ['mindestens 5', { stufen, mindestens: 5 }],
    ['mindestens anderthalb', { stufen, mindestens: 1.5 }],
    ['ohne „mindestens"', { stufen }],
  ]
  for (const [name, wert] of faelle) {
    it(`lehnt ab: ${name}`, () => {
      const p = besetzungsregelPruefen(wert)
      expect(p.ok).toBe(false)
      if (!p.ok) expect(p.text.length).toBeGreaterThan(10)
    })
  }

  it('besetzungsregelAus liest eine gespeicherte Regel — und gibt für Unbrauchbares null', () => {
    expect(besetzungsregelAus(JSON.parse(JSON.stringify(REGEL)))).toEqual(REGEL)
    expect(besetzungsregelAus(null)).toBeNull()
    expect(besetzungsregelAus({ stufen: [] })).toBeNull()
  })
})

describe('§320 stufeFuer und fachkraefteFuer', () => {
  it('ordnet nach vollendeten Jahren zu — die Grenze gehört zur ÄLTEREN Stufe', () => {
    expect(stufeFuer(REGEL, 0).kinderJeFachkraft).toBe(5)
    expect(stufeFuer(REGEL, 2).kinderJeFachkraft).toBe(5)
    expect(stufeFuer(REGEL, 3).kinderJeFachkraft).toBe(10)   // „bis unter 3": mit drei ist es vorbei
    expect(stufeFuer(REGEL, 12).kinderJeFachkraft).toBe(10)
  })

  it('ohne Geburtsdatum zählt ein Kind nach der STRENGSTEN Stufe — auch wenn die nicht die erste ist', () => {
    expect(stufeFuer(REGEL, null).kinderJeFachkraft).toBe(5)
    const verkehrt: Besetzungsregel = {
      stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 8 }, { bisUnterJahre: null, kinderJeFachkraft: 4 }], mindestens: 1,
    }
    expect(stufeFuer(verkehrt, null).kinderJeFachkraft).toBe(4)
  })

  it('rundet auf: das sechste Kind bei „fünf je Fachkraft" braucht die zweite', () => {
    expect(fachkraefteFuer(REGEL, [1, 1, 1, 1, 1])).toBe(1)
    expect(fachkraefteFuer(REGEL, [1, 1, 1, 1, 1, 1])).toBe(2)
  })

  it('niemand da: niemand gebraucht — auch nicht das Minimum', () => {
    expect(fachkraefteFuer({ ...REGEL, mindestens: 2 }, [])).toBe(0)
  })

  it('ein Kind da: das Minimum gilt', () => {
    expect(fachkraefteFuer({ ...REGEL, mindestens: 2 }, [4])).toBe(2)
    expect(fachkraefteFuer(REGEL, [4])).toBe(1)
  })

  it('GEGENPROBE: Über dem Minimum zählt die Rechnung, nicht das Minimum', () => {
    expect(fachkraefteFuer({ ...REGEL, mindestens: 2 }, Array(11).fill(1))).toBe(3)
  })

  it('mischt Altersstufen: drei unter 3 (0,6) und sechs darüber (0,6) brauchen zwei', () => {
    expect(fachkraefteFuer(REGEL, [1, 2, 2, 3, 4, 4, 5, 5, 5])).toBe(2)
  })

  it('rechnet glatt, wo der Rechner es nicht tut: zehnmal ein Zehntel ist EINE Fachkraft', () => {
    expect(fachkraefteFuer(REGEL, Array(10).fill(4))).toBe(1)
    expect(fachkraefteFuer(REGEL, Array(30).fill(4))).toBe(3)
    for (const k of [3, 6, 7, 9, 11, 13]) {
      const regel: Besetzungsregel = { stufen: [{ bisUnterJahre: null, kinderJeFachkraft: k }], mindestens: 1 }
      expect(fachkraefteFuer(regel, Array(k).fill(4))).toBe(1)
      expect(fachkraefteFuer(regel, Array(k * 4).fill(4))).toBe(4)
      expect(fachkraefteFuer(regel, Array(k * 4 + 1).fill(4))).toBe(5)   // GEGENPROBE: eins mehr kippt
    }
  })

  it('kommt mit Nachkommastellen zurecht: 15 Kinder bei 3,75 je Fachkraft sind genau vier', () => {
    const regel: Besetzungsregel = { stufen: [{ bisUnterJahre: null, kinderJeFachkraft: 3.75 }], mindestens: 1 }
    expect(fachkraefteFuer(regel, Array(15).fill(1))).toBe(4)
    expect(fachkraefteFuer(regel, Array(16).fill(1))).toBe(5)
  })

  it('wochentagVon zählt wie die Betreuungszeiten: Montag 1, Sonntag 7', () => {
    expect(wochentagVon('2026-03-02')).toBe(1)
    expect(wochentagVon('2026-03-06')).toBe(5)
    expect(wochentagVon('2026-03-07')).toBe(6)
    expect(wochentagVon('2026-03-08')).toBe(7)
  })
})

// ── Der Tagesbedarf ────────────────────────────────────────────────────────
//
// Montag, der 02.03.2026. Geboren am 01.01.2022 ist man an dem Tag vier,
// am 01.06.2023 zwei.
const MO = '2026-03-02', DI = '2026-03-03', SA = '2026-03-07'
const VIER = '2022-01-01', ZWEI = '2023-06-01'
const kind = (id: string, geb: string | null = VIER, von = '2025-08-01', bis: string | null = null): KindImBedarf =>
  ({ id, geburtsdatum: geb, betreuungVon: von, betreuungBis: bis })
const inG = (kindId: string, unitId = 'G', von = '2025-08-01', bis: string | null = null) => ({ kindId, unitId, von, bis })
const zeit = (kindId: string, von: string, bis: string, wochentag = 1): BetreuungszeitZahl => ({ kindId, wochentag, von, bis })
const rechne = (teil: Partial<Parameters<typeof tagesbedarf>[0]>) => tagesbedarf({
  von: MO, bis: MO, gruppen: ['G'], kinder: [], zugehoerigkeiten: [], zeiten: [], abwesenheiten: [], regel: ENG, ...teil,
})
const tagVon = (e: ReturnType<typeof tagesbedarf>, datum = MO, unitId = 'G') => e.tage.find(t => t.datum === datum && t.unitId === unitId)!

describe('§321 tagesbedarf — der Verlauf eines Tages', () => {
  // A 07–15 · B 08–16 · C 08–12 (alle vier Jahre) · D 09–14 (zwei Jahre).
  // Regel ENG: unter 3 zwei je Fachkraft, darüber drei.
  //   07–08  A            1/3            → 1
  //   08–09  A B C        3/3            → 1
  //   09–12  A B C D      3/3 + 1/2      → 2
  //   12–14  A B D        2/3 + 1/2      → 2
  //   14–15  A B          2/3            → 1
  //   15–16  B            1/3            → 1
  const kinder = [kind('A'), kind('B'), kind('C'), kind('D', ZWEI)]
  const zugehoerigkeiten = kinder.map(k => inG(k.id))
  const zeiten = [zeit('A', '07:00', '15:00'), zeit('B', '08:00', '16:00'), zeit('C', '08:00', '12:00'), zeit('D', '09:00', '14:00')]
  const e = rechne({ kinder, zugehoerigkeiten, zeiten })
  const t = tagVon(e)

  it('zählt, wer erwartet wird, und findet die Spitze', () => {
    expect(t).toMatchObject({ erwartet: 4, abgemeldet: 0, ohneZeit: 0, ohneGeburtsdatum: 0, spitze: 4, bedarf: 2, von: '07:00', bis: '16:00' })
  })

  it('teilt den Tag in Abschnitte gleicher Belegung', () => {
    expect(t.verlauf).toEqual([
      { von: '07:00', bis: '08:00', kinder: 1, bedarf: 1 },
      { von: '08:00', bis: '09:00', kinder: 3, bedarf: 1 },
      { von: '09:00', bis: '12:00', kinder: 4, bedarf: 2 },
      { von: '12:00', bis: '14:00', kinder: 3, bedarf: 2 },
      { von: '14:00', bis: '15:00', kinder: 2, bedarf: 1 },
      { von: '15:00', bis: '16:00', kinder: 1, bedarf: 1 },
    ])
  })

  it('fasst Nachbarn mit derselben Belegung zusammen — ein Kind geht, eines kommt', () => {
    const f = rechne({
      kinder: [kind('A'), kind('B')], zugehoerigkeiten: [inG('A'), inG('B')],
      zeiten: [zeit('A', '08:00', '12:00'), zeit('B', '12:00', '16:00')],
    })
    expect(tagVon(f).verlauf).toEqual([{ von: '08:00', bis: '16:00', kinder: 1, bedarf: 1 }])
  })

  it('zeigt eine Lücke im Tag als Abschnitt ohne Kinder und ohne Bedarf', () => {
    const f = rechne({
      kinder: [kind('A'), kind('B')], zugehoerigkeiten: [inG('A'), inG('B')],
      zeiten: [zeit('A', '08:00', '11:00'), zeit('B', '13:00', '16:00')],
    })
    expect(tagVon(f).verlauf).toEqual([
      { von: '08:00', bis: '11:00', kinder: 1, bedarf: 1 },
      { von: '11:00', bis: '13:00', kinder: 0, bedarf: 0 },
      { von: '13:00', bis: '16:00', kinder: 1, bedarf: 1 },
    ])
  })

  it('eine leere Gruppe braucht niemanden', () => {
    expect(tagVon(rechne({}))).toMatchObject({ erwartet: 0, spitze: 0, bedarf: 0, von: null, bis: null, verlauf: [] })
  })
})

describe('§321 tagesbedarf — wer erwartet wird', () => {
  it('ein Kind ohne jede Betreuungszeit zählt montags bis freitags den ganzen Tag — nicht am Samstag', () => {
    const e = rechne({
      von: MO, bis: SA, kinder: [kind('A'), kind('X')], zugehoerigkeiten: [inG('A'), inG('X')],
      zeiten: [zeit('A', '08:00', '12:00')],
    })
    expect(tagVon(e)).toMatchObject({ erwartet: 2, ohneZeit: 1, spitze: 2 })
    expect(tagVon(e).verlauf).toEqual([{ von: '08:00', bis: '12:00', kinder: 2, bedarf: 1 }])
    // Dienstag: A hat nur montags eine Zeit, X zählt weiter.
    expect(tagVon(e, DI)).toMatchObject({ erwartet: 1, ohneZeit: 1, von: null, verlauf: [] })
    expect(tagVon(e, SA)).toMatchObject({ erwartet: 0, bedarf: 0 })
  })

  it('ist für KEIN Kind eine Zeit vereinbart, zählen alle zugleich — ohne Verlauf', () => {
    const kinder = ['A', 'B', 'C', 'D'].map(id => kind(id))
    const e = rechne({ kinder, zugehoerigkeiten: kinder.map(k => inG(k.id)) })
    expect(tagVon(e)).toMatchObject({ erwartet: 4, ohneZeit: 4, spitze: 4, bedarf: 2, von: null, bis: null, verlauf: [] })
  })

  it('ein Kind mit Zeiten nur für Montag wird am Dienstag NICHT erwartet', () => {
    const e = rechne({ von: MO, bis: DI, kinder: [kind('A')], zugehoerigkeiten: [inG('A')], zeiten: [zeit('A', '08:00', '12:00')] })
    expect(tagVon(e).erwartet).toBe(1)        // GEGENPROBE: am Montag schon
    expect(tagVon(e, DI).erwartet).toBe(0)
  })

  it('eine Zeit, die vor ihrem Beginn endet, gilt nicht — das Kind zählt dann wie eines ohne Zeit', () => {
    const e = rechne({ kinder: [kind('A')], zugehoerigkeiten: [inG('A')], zeiten: [zeit('A', '12:00', '08:00')] })
    expect(tagVon(e)).toMatchObject({ erwartet: 1, ohneZeit: 1 })
  })

  it('wer abgemeldet ist, zählt nicht — am ersten und am letzten Tag der Abmeldung, und danach wieder', () => {
    const basis = { von: '2026-03-02', bis: '2026-03-05', kinder: [kind('A'), kind('B')], zugehoerigkeiten: [inG('A'), inG('B')] }
    const e = rechne({ ...basis, abwesenheiten: [{ kindId: 'A', von: '2026-03-03', bis: '2026-03-04' }] })
    expect(tagVon(e, '2026-03-02')).toMatchObject({ erwartet: 2, abgemeldet: 0 })
    expect(tagVon(e, '2026-03-03')).toMatchObject({ erwartet: 1, abgemeldet: 1 })
    expect(tagVon(e, '2026-03-04')).toMatchObject({ erwartet: 1, abgemeldet: 1 })
    expect(tagVon(e, '2026-03-05')).toMatchObject({ erwartet: 2, abgemeldet: 0 })
  })

  it('eine Abmeldung an einem Tag, an dem das Kind ohnehin nicht kommt, zählt nicht als abgemeldet', () => {
    const e = rechne({
      von: DI, bis: DI, kinder: [kind('A')], zugehoerigkeiten: [inG('A')], zeiten: [zeit('A', '08:00', '12:00')],
      abwesenheiten: [{ kindId: 'A', von: DI, bis: DI }],
    })
    expect(tagVon(e, DI)).toMatchObject({ erwartet: 0, abgemeldet: 0 })
  })

  it('der Vertrag: erster und letzter Tag zählen, der Tag davor und danach nicht', () => {
    const e = rechne({
      von: '2026-03-02', bis: '2026-03-06', kinder: [kind('A', VIER, '2026-03-03', '2026-03-05')], zugehoerigkeiten: [inG('A', 'G', '2026-03-03')],
    })
    expect(['2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06'].map(d => tagVon(e, d).erwartet)).toEqual([0, 1, 1, 1, 0])
  })

  it('der Gruppenwechsel: bis Dienstag in der einen Gruppe, ab Mittwoch in der anderen', () => {
    const e = rechne({
      von: '2026-03-03', bis: '2026-03-04', gruppen: ['G', 'H'], kinder: [kind('A')],
      zugehoerigkeiten: [inG('A', 'G', '2025-08-01', '2026-03-03'), inG('A', 'H', '2026-03-04')],
    })
    expect([tagVon(e, '2026-03-03', 'G').erwartet, tagVon(e, '2026-03-03', 'H').erwartet]).toEqual([1, 0])
    expect([tagVon(e, '2026-03-04', 'G').erwartet, tagVon(e, '2026-03-04', 'H').erwartet]).toEqual([0, 1])
  })

  it('ein Kind ohne Gruppe steht in keinem Bedarf — und wird gezählt, damit es nicht stillschweigend fehlt', () => {
    const e = rechne({ kinder: [kind('A'), kind('B'), kind('C')], zugehoerigkeiten: [inG('A'), inG('C', 'fremdes-haus')] })
    expect(tagVon(e).erwartet).toBe(1)
    expect(e.ohneGruppe.get(MO)).toBe(2)
  })

  it('ohne Geburtsdatum zählt ein Kind nach der strengsten Stufe — und das steht dabei', () => {
    // Drei Vierjährige: 3/3 → eine Fachkraft. Fehlt bei einem das Geburtsdatum: 2/3 + 1/2 → zwei.
    const mit = rechne({ kinder: [kind('A'), kind('B'), kind('C')], zugehoerigkeiten: ['A', 'B', 'C'].map(id => inG(id)) })
    const ohne = rechne({ kinder: [kind('A'), kind('B'), kind('C', null)], zugehoerigkeiten: ['A', 'B', 'C'].map(id => inG(id)) })
    expect(tagVon(mit)).toMatchObject({ bedarf: 1, ohneGeburtsdatum: 0 })
    expect(tagVon(ohne)).toMatchObject({ bedarf: 2, ohneGeburtsdatum: 1 })
  })

  it('das Alter gilt am TAG: Wer am Dienstag drei wird, zählt ab Dienstag zur älteren Stufe', () => {
    // Zwei Kinder unter 3 (2/2 → 1) und eines, das am Dienstag drei wird: Montag 3/2 → 2, Dienstag 2/2 + 1/3 → 2 … also knapper gewählt:
    const regel: Besetzungsregel = { stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 1 }, { bisUnterJahre: null, kinderJeFachkraft: 10 }], mindestens: 1 }
    const e = rechne({
      von: MO, bis: DI, regel, kinder: [kind('A', '2023-03-03'), kind('B', '2023-03-03')], zugehoerigkeiten: [inG('A'), inG('B')],
    })
    expect(tagVon(e, MO).bedarf).toBe(2)   // beide zwei Jahre alt: je eine Fachkraft
    expect(tagVon(e, DI).bedarf).toBe(1)   // beide drei: zusammen eine
  })

  it('an einem Tag ohne Betrieb gibt es keinen Eintrag', () => {
    const e = rechne({ von: MO, bis: DI, kinder: [kind('A')], zugehoerigkeiten: [inG('A')], ohneBetrieb: tag => tag === MO })
    expect(e.tage.map(t => t.datum)).toEqual([DI])
  })
})

describe('§321 abgleichen — gebraucht gegen eingeteilt', () => {
  const bedarf: Tagesbedarf = {
    datum: MO, unitId: 'G', erwartet: 4, abgemeldet: 0, ohneZeit: 0, ohneGeburtsdatum: 0, spitze: 4, bedarf: 2, von: '07:00', bis: '16:00',
    verlauf: [
      { von: '07:00', bis: '09:00', kinder: 3, bedarf: 1 },
      { von: '09:00', bis: '14:00', kinder: 4, bedarf: 2 },
      { von: '14:00', bis: '16:00', kinder: 2, bedarf: 1 },
    ],
  }
  const dienst = (employeeId: string, von: string, bis: string) => ({ employeeId, von, bis })

  it('genug Menschen und zur richtigen Zeit: nichts fehlt', () => {
    expect(abgleichen(bedarf, [dienst('E1', '06:30', '14:30'), dienst('E2', '09:00', '16:30')]))
      .toEqual({ eingeteilt: 2, fehlt: 0, luecken: [] })
  })

  it('genug Menschen, aber nicht zur richtigen Zeit: Am Tag fehlt niemand — von 13 bis 14 Uhr schon', () => {
    expect(abgleichen(bedarf, [dienst('E1', '07:00', '13:00'), dienst('E2', '09:00', '16:00')])).toEqual({
      eingeteilt: 2, fehlt: 0, luecken: [{ von: '13:00', bis: '14:00', bedarf: 2, eingeteilt: 1 }],
    })
  })

  it('niemand eingeteilt: Es fehlen so viele, wie die Spitze braucht — und der ganze Tag ist eine Lücke', () => {
    expect(abgleichen(bedarf, [])).toEqual({
      eingeteilt: 0, fehlt: 2,
      luecken: [
        { von: '07:00', bis: '09:00', bedarf: 1, eingeteilt: 0 },
        { von: '09:00', bis: '14:00', bedarf: 2, eingeteilt: 0 },
        { von: '14:00', bis: '16:00', bedarf: 1, eingeteilt: 0 },
      ],
    })
  })

  it('zwei Dienste desselben Menschen zählen als EIN Mensch', () => {
    const a = abgleichen(bedarf, [dienst('E1', '07:00', '11:00'), dienst('E1', '12:00', '16:00')])
    expect(a.eingeteilt).toBe(1)
    expect(a.fehlt).toBe(1)
    expect(a.luecken).toEqual([
      { von: '09:00', bis: '11:00', bedarf: 2, eingeteilt: 1 },
      { von: '11:00', bis: '12:00', bedarf: 2, eingeteilt: 0 },
      { von: '12:00', bis: '14:00', bedarf: 2, eingeteilt: 1 },
    ])
  })

  it('ein Dienst über Mitternacht zählt an seinem Anfangstag bis 24 Uhr — am Vormittag ist er nicht da', () => {
    const a = abgleichen(bedarf, [dienst('N', '22:00', '06:00'), dienst('E1', '07:00', '16:00')])
    expect(a.eingeteilt).toBe(2)   // am Tag sind es zwei Menschen …
    expect(a.luecken).toEqual([{ von: '09:00', bis: '14:00', bedarf: 2, eingeteilt: 1 }])   // … zur Zeit der Kinder einer
  })

  it('ohne Verlauf (keine Zeiten vereinbart) gibt es nur die Rechnung über den Tag', () => {
    const ohneZeiten: Tagesbedarf = { ...bedarf, von: null, bis: null, verlauf: [] }
    expect(abgleichen(ohneZeiten, [dienst('E1', '07:00', '16:00')])).toEqual({ eingeteilt: 1, fehlt: 1, luecken: [] })
  })

  it('ein Abschnitt ohne Kinder ist keine Lücke, auch wenn niemand da ist', () => {
    const mitPause: Tagesbedarf = {
      ...bedarf, bedarf: 1,
      verlauf: [{ von: '08:00', bis: '11:00', kinder: 1, bedarf: 1 }, { von: '11:00', bis: '13:00', kinder: 0, bedarf: 0 }, { von: '13:00', bis: '16:00', kinder: 1, bedarf: 1 }],
    }
    expect(abgleichen(mitPause, [dienst('E1', '08:00', '11:00'), dienst('E2', '13:00', '16:00')]).luecken).toEqual([])
  })
})

describe('§321 bedarfFuerDenPlan — was der Dienstplan bekommt', () => {
  it('eine Gruppe mit Kindern bekommt für jeden Tag ihren Bedarf — auch die 0, wenn alle abgemeldet sind', () => {
    const e = rechne({
      von: MO, bis: DI, kinder: [kind('A')], zugehoerigkeiten: [inG('A')],
      abwesenheiten: [{ kindId: 'A', von: DI, bis: DI }],
    })
    expect(bedarfFuerDenPlan(e.tage).get('G')).toEqual({ [MO]: 1, [DI]: 0 })
  })

  it('eine Gruppe, in der kein Kind geführt wird, bekommt KEINEN Bedarf — sie behält ihre feste Mindestbesetzung', () => {
    const e = rechne({ von: MO, bis: DI, gruppen: ['G', 'LEER'], kinder: [kind('A')], zugehoerigkeiten: [inG('A')] })
    const plan = bedarfFuerDenPlan(e.tage)
    expect(plan.has('G')).toBe(true)      // GEGENPROBE
    expect(plan.has('LEER')).toBe(false)
  })

  it('sind die Kinder einer Gruppe den ganzen Zeitraum abgemeldet, ist das eine geführte Gruppe mit Bedarf 0 — nicht eine ohne Kinder', () => {
    const e = rechne({
      von: MO, bis: DI, kinder: [kind('A')], zugehoerigkeiten: [inG('A')],
      abwesenheiten: [{ kindId: 'A', von: MO, bis: DI }],
    })
    expect(bedarfFuerDenPlan(e.tage).get('G')).toEqual({ [MO]: 0, [DI]: 0 })
  })
})

describe('§324 tagesnachweis — was eine Gruppe gebraucht HAT', () => {
  const kinder = [
    { id: 'K1', geburtsdatum: ZWEI }, { id: 'K2', geburtsdatum: ZWEI }, { id: 'K3', geburtsdatum: ZWEI },
    { id: 'K4', geburtsdatum: VIER }, { id: 'K5', geburtsdatum: null },
  ]
  const war = (kindId: string, kommen: string, gehen: string | null, unitId = 'G', datum = MO) => ({ kindId, unitId, datum, kommen, gehen })
  const nachweis = (aufenthalte: ReturnType<typeof war>[], regel = ENG) => tagesnachweis({ kinder, aufenthalte, regel })

  // K1 08:00–15:00 · K2 08:30–12:00 · K3 09:00–11:00 UND 13:00–14:00 — alle zwei Jahre alt, je eine halbe Fachkraft.
  //   08:00–08:30  K1         → 1      11:00–12:00  K1 K2      → 1      13:00–14:00  K1 K3  → 1
  //   08:30–09:00  K1 K2      → 1      12:00–13:00  K1         → 1      14:00–15:00  K1     → 1
  //   09:00–11:00  K1 K2 K3   → 2
  const tag = nachweis([war('K1', '08:00', '15:00'), war('K2', '08:30', '12:00'), war('K3', '09:00', '11:00'), war('K3', '13:00', '14:00')])

  it('zählt Kinder, nicht Aufenthalte: Wer mittags geht und wiederkommt, ist EIN Kind', () => {
    expect(tag).toHaveLength(1)
    expect(tag[0]).toMatchObject({ datum: MO, unitId: 'G', anwesend: 3, ohneGehzeit: 0, spitze: 3, bedarf: 2, von: '08:00', bis: '15:00' })
  })

  it('rechnet den Tag in Abschnitten — in der Mittagslücke ist das Kind nicht da', () => {
    expect(tag[0].verlauf).toEqual([
      { von: '08:00', bis: '08:30', kinder: 1, bedarf: 1 },
      { von: '08:30', bis: '09:00', kinder: 2, bedarf: 1 },
      { von: '09:00', bis: '11:00', kinder: 3, bedarf: 2 },
      { von: '11:00', bis: '12:00', kinder: 2, bedarf: 1 },
      { von: '12:00', bis: '13:00', kinder: 1, bedarf: 1 },
      { von: '13:00', bis: '14:00', kinder: 2, bedarf: 1 },
      { von: '14:00', bis: '15:00', kinder: 1, bedarf: 1 },
    ])
  })

  it('ein Aufenthalt ohne Gehzeit zählt bis zum spätesten Gehen der Gruppe — vorsichtig, und ausgewiesen', () => {
    const t = nachweis([war('K1', '08:00', '15:00'), war('K2', '10:00', null)])[0]
    expect(t).toMatchObject({ anwesend: 2, ohneGehzeit: 1, spitze: 2 })
    expect(t.verlauf).toEqual([{ von: '08:00', bis: '10:00', kinder: 1, bedarf: 1 }, { von: '10:00', bis: '15:00', kinder: 2, bedarf: 1 }])
  })

  it('„spätestes" heißt spätestes: Gehen andere Kinder früher, zählt es trotzdem bis zum LETZTEN Gehen des Tages', () => {
    // K1 geht um 09:00, K3 um 15:00, K4 um 12:00; K2 kommt um 10:00 und hat keine Gehzeit → zählt bis 15:00.
    // Bis zum FRÜHESTEN Gehen (09:00) gerechnet, wäre K2 nie da gewesen — es kam ja erst um zehn.
    const t = nachweis([war('K1', '08:00', '09:00'), war('K3', '08:00', '15:00'), war('K4', '08:00', '12:00'), war('K2', '10:00', null)])[0]
    expect(t).toMatchObject({ anwesend: 4, ohneGehzeit: 1, spitze: 3, bis: '15:00' })
    expect(t.verlauf).toEqual([
      { von: '08:00', bis: '09:00', kinder: 3, bedarf: 2 },   // K1 K3 je eine halbe, K4 ein Drittel
      { von: '09:00', bis: '10:00', kinder: 2, bedarf: 1 },   // K3 K4
      { von: '10:00', bis: '12:00', kinder: 3, bedarf: 2 },   // K3 K4 und K2
      { von: '12:00', bis: '15:00', kinder: 2, bedarf: 1 },   // K3 und K2 — bis zuletzt
    ])
  })

  it('kommt es erst NACH dem letzten bekannten Gehen, zählt es als anwesend — aber in keinem Abschnitt', () => {
    const t = nachweis([war('K1', '08:00', '15:00'), war('K2', '16:00', null)])[0]
    expect(t).toMatchObject({ anwesend: 2, ohneGehzeit: 1, spitze: 1, bis: '15:00' })
    expect(t.verlauf).toEqual([{ von: '08:00', bis: '15:00', kinder: 1, bedarf: 1 }])
  })

  it('ist es das einzige Kind des Tages, gibt es keinen Verlauf — gebraucht wurde trotzdem jemand', () => {
    expect(nachweis([war('K1', '08:00', null)])[0]).toMatchObject({ anwesend: 1, ohneGehzeit: 1, spitze: 1, bedarf: 1, von: null, bis: null, verlauf: [] })
  })

  it('ohne Geburtsdatum zählt ein Kind nach der strengsten Stufe — und das steht dabei', () => {
    // Unter 3: ein Kind je Fachkraft; darüber zehn. Ein Vierjähriges und ein Kind ohne Geburtsdatum: 1/10 + 1 → zwei.
    const regel: Besetzungsregel = { stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 1 }, { bisUnterJahre: null, kinderJeFachkraft: 10 }], mindestens: 1 }
    expect(nachweis([war('K4', '08:00', '12:00'), war('K5', '08:00', '12:00')], regel)[0]).toMatchObject({ bedarf: 2, ohneGeburtsdatum: 1 })
    expect(nachweis([war('K4', '08:00', '12:00')], regel)[0]).toMatchObject({ bedarf: 1, ohneGeburtsdatum: 0 })   // GEGENPROBE
  })

  it('trennt Gruppen und Tage — und gibt nur Tage zurück, an denen ein Kind da war', () => {
    const t = nachweis([war('K1', '08:00', '12:00'), war('K2', '08:00', '12:00', 'H'), war('K1', '08:00', '12:00', 'G', DI)])
    expect(t.map(x => `${x.datum}|${x.unitId}|${x.anwesend}`)).toEqual([`${MO}|G|1`, `${MO}|H|1`, `${DI}|G|1`])
  })

  it('ein Aufenthalt, der vor seinem Beginn endet, hat kein Fenster — das Kind zählt trotzdem als anwesend', () => {
    expect(nachweis([war('K1', '12:00', '08:00')])[0]).toMatchObject({ anwesend: 1, ohneGehzeit: 0, verlauf: [] })
  })

  it('lässt sich mit denselben Mitteln abgleichen wie der Bedarf im Voraus: wer wann da war', () => {
    // Gebraucht 09:00–11:00 zwei. Eine Kraft 07:30–16:00, eine zweite erst ab 10:00.
    const a = abgleichen(tag[0], [{ employeeId: 'E1', von: '07:30', bis: '16:00' }, { employeeId: 'E2', von: '10:00', bis: '14:00' }])
    expect(a).toEqual({ eingeteilt: 2, fehlt: 0, luecken: [{ von: '09:00', bis: '10:00', bedarf: 2, eingeteilt: 1 }] })
  })
})

describe('§324 monateZumRueckblick — worauf sich zurückblicken lässt', () => {
  it('im laufenden Jahr nur bis zum laufenden Monat, der jüngste zuerst — kein künftiger', () => {
    expect(monateZumRueckblick(2026, '2026-03-15')).toEqual(['2026-03', '2026-02', '2026-01'])
  })
  it('im Januar genau ein Monat, im Dezember alle zwölf', () => {
    expect(monateZumRueckblick(2026, '2026-01-01')).toEqual(['2026-01'])
    const dezember = monateZumRueckblick(2026, '2026-12-31')
    expect(dezember).toHaveLength(12)
    expect(dezember[0]).toBe('2026-12')
    expect(dezember[11]).toBe('2026-01')
  })
  it('ein vergangenes Jahr hat alle zwölf — gleich in welchem Monat heute ist', () => {
    const alt = monateZumRueckblick(2025, '2026-03-15')
    expect(alt).toHaveLength(12)
    expect(alt[0]).toBe('2025-12')
    expect(alt[11]).toBe('2025-01')
  })
  it('ein Jahr, das noch nicht begonnen hat, hat keinen Monat zum Zurückblicken', () => {
    expect(monateZumRueckblick(2027, '2026-12-31')).toEqual([])
  })
  it('an jedem Tag des Jahres gilt: Kein angebotener Monat liegt nach heute', () => {
    for (let m = 1; m <= 12; m++) {
      const heute = `2026-${String(m).padStart(2, '0')}-15`
      const monate = monateZumRueckblick(2026, heute)
      expect(monate).toHaveLength(m)
      expect(monate.every(x => x <= heute.slice(0, 7))).toBe(true)
    }
  })
})

describe('§324 zeitraumZumRueckblick — bis gestern', () => {
  it('ein vergangener Monat reicht vom Ersten bis zu seinem letzten Tag', () => {
    expect(zeitraumZumRueckblick('2026-11', '2026-12-08')).toEqual({ von: '2026-11-01', bis: '2026-11-30' })
    expect(zeitraumZumRueckblick('2026-02', '2026-12-08')).toEqual({ von: '2026-02-01', bis: '2026-02-28' })
  })
  it('der Februar eines Schaltjahrs hat 29 Tage', () => {
    expect(zeitraumZumRueckblick('2028-02', '2028-03-05')).toEqual({ von: '2028-02-01', bis: '2028-02-29' })
  })
  it('der laufende Monat reicht bis GESTERN — der laufende Tag ist nicht dabei', () => {
    expect(zeitraumZumRueckblick('2026-12', '2026-12-08')).toEqual({ von: '2026-12-01', bis: '2026-12-07' })
    expect(zeitraumZumRueckblick('2026-12', '2026-12-31')).toEqual({ von: '2026-12-01', bis: '2026-12-30' })
  })
  it('am Ersten eines Monats ist in ihm noch kein Tag abgeschlossen', () => {
    expect(zeitraumZumRueckblick('2026-12', '2026-12-01')).toEqual({ von: '2026-12-01', bis: null })
  })
  it('GEGENPROBE: am Zweiten gibt es genau einen — den Ersten', () => {
    expect(zeitraumZumRueckblick('2026-12', '2026-12-02')).toEqual({ von: '2026-12-01', bis: '2026-12-01' })
  })
  it('am Ersten ist der VERGANGENE Monat vollständig, bis zu seinem letzten Tag', () => {
    expect(zeitraumZumRueckblick('2026-11', '2026-12-01')).toEqual({ von: '2026-11-01', bis: '2026-11-30' })
  })
})

describe('§325 festschreibenBis — der laufende und der vergangene Monat werden gerechnet, alles davor steht fest', () => {
  it('im Dezember steht alles bis Ende Oktober fest', () => {
    expect(festschreibenBis('2026-12-08')).toBe('2026-10-31')
    expect(festschreibenBis('2026-12-01')).toBe('2026-10-31')
    expect(festschreibenBis('2026-12-31')).toBe('2026-10-31')
  })
  it('über den Jahreswechsel: im Januar bis Ende November, im Februar bis Ende Dezember', () => {
    expect(festschreibenBis('2027-01-15')).toBe('2026-11-30')
    expect(festschreibenBis('2027-02-01')).toBe('2026-12-31')
  })
  it('im April eines Schaltjahrs bis zum 29. Februar', () => {
    expect(festschreibenBis('2028-04-30')).toBe('2028-02-29')
  })
  it('an jedem Tag gilt: Der vergangene Monat liegt GANZ nach der Grenze, der davor ganz davor', () => {
    for (let tag = Date.parse('2026-01-01T00:00:00Z'); tag <= Date.parse('2028-12-31T00:00:00Z'); tag += 86400000) {
      const heute = new Date(tag).toISOString().slice(0, 10)
      const grenze = festschreibenBis(heute)
      const vergangen = monatDavor(heute.slice(0, 7))
      expect(`${vergangen}-01` > grenze).toBe(true)
      expect(monatsende(monatDavor(vergangen))).toBe(grenze)
    }
  })
})

describe('§325 besetzungsprofil und profilBewerten — was bleibt, reicht zum Nachrechnen', () => {
  const kinder = [
    { id: 'K1', geburtsdatum: ZWEI }, { id: 'K2', geburtsdatum: ZWEI }, { id: 'K3', geburtsdatum: ZWEI },
    { id: 'K4', geburtsdatum: VIER }, { id: 'K5', geburtsdatum: null },
  ]
  const war = (kindId: string, kommen: string, gehen: string | null) => ({ kindId, unitId: 'G', datum: MO, kommen, gehen })

  // Der vorgerechnete Tag von oben: K1 08:00–15:00 · K2 08:30–12:00 · K3 09:00–11:00 und 13:00–14:00.
  // Kräfte: E1 07:30–15:30 · E2 09:00–11:30.
  const tag = tagesnachweis({
    kinder, regel: ENG,
    aufenthalte: [war('K1', '08:00', '15:00'), war('K2', '08:30', '12:00'), war('K3', '09:00', '11:00'), war('K3', '13:00', '14:00')],
  })[0]
  const dienste = [{ employeeId: 'E1', von: '07:30', bis: '15:30' }, { employeeId: 'E2', von: '09:00', bis: '11:30' }]
  const profil = besetzungsprofil(tag.fenster, dienste)

  it('das Profil des vorgerechneten Tages: Abschnitte mit dem Alter der Kinder und der Zahl der Kräfte', () => {
    expect(profil).toEqual([
      { von: '08:00', bis: '08:30', alter: [2], kraefte: 1 },
      { von: '08:30', bis: '09:00', alter: [2, 2], kraefte: 1 },
      { von: '09:00', bis: '11:00', alter: [2, 2, 2], kraefte: 2 },
      { von: '11:00', bis: '11:30', alter: [2, 2], kraefte: 2 },     // E2 ist noch da — eine eigene Lage
      { von: '11:30', bis: '12:00', alter: [2, 2], kraefte: 1 },
      { von: '12:00', bis: '13:00', alter: [2], kraefte: 1 },
      { von: '13:00', bis: '14:00', alter: [2, 2], kraefte: 1 },
      { von: '14:00', bis: '15:00', alter: [2], kraefte: 1 },
    ])
  })

  it('im Profil steht kein Kind und keine Kraft: nur Uhrzeiten, Alter in Jahren und Zahlen', () => {
    const text = JSON.stringify(profil)
    expect(text).not.toMatch(/K\d|E\d|kindId|employeeId|geburtsdatum|2023|2022/)
    expect(Object.keys(profil[0]).sort()).toEqual(['alter', 'bis', 'kraefte', 'von'])
  })

  it('bewertet mit der Regel von damals ergibt es, was die Rechnung aus den Rohdaten ergibt', () => {
    const a = abgleichen(tag, dienste)
    expect(profilBewerten(profil, tag.alter, a.eingeteilt, ENG)).toEqual({ spitze: tag.spitze, bedarf: tag.bedarf, fehlt: a.fehlt, luecken: a.luecken })
    expect(profilBewerten(profil, tag.alter, a.eingeteilt, ENG)).toEqual({ spitze: 3, bedarf: 2, fehlt: 0, luecken: [] })
  })

  it('bewertet mit einer ANDEREN Regel ergibt es etwas anderes — ohne dass es die Aufenthalte dazu noch braucht', () => {
    const streng: Besetzungsregel = { stufen: [{ bisUnterJahre: null, kinderJeFachkraft: 1 }], mindestens: 1 }
    expect(profilBewerten(profil, tag.alter, 2, streng)).toEqual({
      spitze: 3, bedarf: 3, fehlt: 1,
      luecken: [
        { von: '08:30', bis: '09:00', bedarf: 2, eingeteilt: 1 },
        { von: '09:00', bis: '11:00', bedarf: 3, eingeteilt: 2 },
        { von: '11:30', bis: '12:00', bedarf: 2, eingeteilt: 1 },
        { von: '13:00', bis: '14:00', bedarf: 2, eingeteilt: 1 },
      ],
    })
  })

  it('ohne ein einziges Fenster gibt es kein Profil — bewertet wird dann nach dem Alter aller Kinder, wie in der Rechnung', () => {
    const t = tagesnachweis({ kinder, regel: ENG, aufenthalte: [war('K1', '09:00', null), war('K4', '09:30', null)] })[0]
    expect(t.fenster).toEqual([])
    expect(t.alter).toEqual([2, 4])
    expect(besetzungsprofil(t.fenster, [{ employeeId: 'E1', von: '08:00', bis: '14:00' }])).toEqual([])
    expect(profilBewerten([], t.alter, 1, ENG)).toEqual({ spitze: 2, bedarf: t.bedarf, fehlt: 0, luecken: [] })
    expect(profilBewerten([], t.alter, 0, ENG)).toMatchObject({ fehlt: t.bedarf })
  })

  it('ein Kind ohne Geburtsdatum steht mit „kein Alter" im Profil — und zählt bei jeder Regel nach der strengsten Stufe', () => {
    const t = tagesnachweis({ kinder, regel: ENG, aufenthalte: [war('K4', '08:00', '12:00'), war('K5', '08:00', '12:00')] })[0]
    const p = besetzungsprofil(t.fenster, [])
    expect(p).toEqual([{ von: '08:00', bis: '12:00', alter: [4, null], kraefte: 0 }])
    // ENG: ein Drittel und eine halbe → eine. Niemand da → es fehlt eine, den ganzen Tag.
    expect(profilBewerten(p, t.alter, 0, ENG)).toEqual({ spitze: 2, bedarf: 1, fehlt: 1, luecken: [{ von: '08:00', bis: '12:00', bedarf: 1, eingeteilt: 0 }] })
  })

  it('ein Dienst über Mitternacht zählt bis 24 Uhr — wie beim Abgleichen', () => {
    const t = tagesnachweis({ kinder, regel: ENG, aufenthalte: [war('K1', '20:00', '23:00')] })[0]
    const nacht = [{ employeeId: 'E1', von: '22:00', bis: '06:00' }]
    expect(besetzungsprofil(t.fenster, nacht)).toEqual([
      { von: '20:00', bis: '22:00', alter: [2], kraefte: 0 },
      { von: '22:00', bis: '23:00', alter: [2], kraefte: 1 },
    ])
    const a = abgleichen(t, nacht)
    expect(profilBewerten(besetzungsprofil(t.fenster, nacht), t.alter, a.eingeteilt, ENG)).toEqual({ spitze: 1, bedarf: 1, fehlt: a.fehlt, luecken: a.luecken })
  })

  it('an 400 erwürfelten Tagen, mit zwei Regeln: Profil + Bewertung ergeben dasselbe wie die Rechnung aus den Rohdaten', () => {
    // Ein fester Zufall — der Test ist bei jedem Lauf derselbe.
    let saat = 20261208
    const zufall = (n: number) => { saat = (saat * 48271) % 2147483647; return saat % n }   // bleibt unter 2^53: überall dieselbe Folge
    const uhr = (minuten: number) => `${String(Math.floor(minuten / 60)).padStart(2, '0')}:${String(minuten % 60).padStart(2, '0')}`
    const regeln = [ENG, REGEL]
    let mitLuecke = 0, ohneProfil = 0
    for (let lauf = 0; lauf < 400; lauf++) {
      const zahl = 1 + zufall(6)
      const viele = Array.from({ length: zahl }, (_, i) => {
        const alter = zufall(8)          // 0–6 Jahre, 7 heißt: ohne Geburtsdatum
        return { id: `X${i}`, geburtsdatum: alter === 7 ? null : `${2026 - alter - 1}-06-01` }
      })
      const aufenthalte: ReturnType<typeof war>[] = []
      for (const k of viele) {
        let ab = 420 + 15 * zufall(13)                       // 07:00–10:00
        for (let teil = 0; teil < 1 + zufall(2); teil++) {
          const dauer = 30 + 15 * zufall(28)                 // 0:30–7:15
          const offen = zufall(5) === 0
          aufenthalte.push(war(k.id, uhr(ab), offen ? null : uhr(Math.min(ab + dauer, 1320))))
          ab = Math.min(ab + dauer, 1320) + 30 + 15 * zufall(4)
          if (ab >= 1300) break
        }
      }
      const schichten = Array.from({ length: zufall(5) }, (_, i) => {
        const von = 390 + 15 * zufall(20)
        return { employeeId: `P${zufall(3) === 0 ? 0 : i}`, von: uhr(von), bis: uhr(Math.min(von + 60 + 15 * zufall(30), 1380)) }
      })
      for (const regel of regeln) {
        const t = tagesnachweis({ kinder: viele, aufenthalte, regel })[0]
        const a = abgleichen(t, schichten)
        const p = besetzungsprofil(t.fenster, schichten)
        expect(profilBewerten(p, t.alter, a.eingeteilt, regel), `Lauf ${lauf}`).toEqual({ spitze: t.spitze, bedarf: t.bedarf, fehlt: a.fehlt, luecken: a.luecken })
        if (a.luecken.length > 0) mitLuecke++
        if (p.length === 0) ohneProfil++
      }
    }
    // Sonst wäre „alles gleich" auch das Ergebnis von Tagen, an denen nichts zu vergleichen war.
    expect(mitLuecke).toBeGreaterThan(100)
    expect(ohneProfil).toBeGreaterThan(3)
    expect(ohneProfil).toBeLessThan(400)
  })
})
