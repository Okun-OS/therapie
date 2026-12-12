import { describe, it, expect } from 'vitest'
import {
  istTag, tageZwischen, wirdBetreut, belegungAm, alterAm, altersgruppe, tageswerte,
  zusammenfassen, hausreihe, jahresmeldung, alsStunden, OHNE_GRUPPE, csvFeld, belegungAlsCsv,
  type KindZahl, type ZugehoerigkeitZahl, type AufenthaltZahl, type Tageswert,
} from '../kita/auswertung'

/**
 * §315 Die Nachweise: belegt, anwesend, Jahresmeldung.
 *
 * Diese Zahlen gehen an eine Behörde und in die Aufbewahrung nach §47
 * SGB VIII. Jede Regel steht deshalb mit ihrer Gegenprobe da — besonders die
 * Ränder: der erste und der letzte Tag eines Vertrags, der Geburtstag am
 * Stichtag, der Gruppenwechsel im Sommer.
 */

const kind = (id: string, von: string, bis: string | null = null, geb: string | null = null): KindZahl =>
  ({ id, betreuungVon: von, betreuungBis: bis, geburtsdatum: geb })
const in_ = (kindId: string, unitId: string, von: string, bis: string | null = null): ZugehoerigkeitZahl =>
  ({ kindId, unitId, von, bis })
const da = (kindId: string, unitId: string, datum: string, kommen = '08:00', gehen: string | null = '15:00'): AufenthaltZahl =>
  ({ kindId, unitId, datum, kommen, gehen })

describe('Tage', () => {
  it('erkennt einen Kalendertag — und den 31. Februar nicht', () => {
    expect(istTag('2026-03-01')).toBe(true)
    expect(istTag('2024-02-29')).toBe(true)      // Schaltjahr
    for (const falsch of ['2026-02-31', '2025-02-29', '2026-13-01', '2026-3-1', '01.03.2026', '', null, 20260301]) {
      expect(istTag(falsch), String(falsch)).toBe(false)
    }
  })

  it('zählt Tage mit beiden Rändern — auch über Monats- und Jahresgrenzen', () => {
    expect(tageZwischen('2026-02-27', '2026-03-02')).toEqual(['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02'])
    expect(tageZwischen('2026-12-31', '2027-01-01')).toEqual(['2026-12-31', '2027-01-01'])
    expect(tageZwischen('2026-03-01', '2026-03-01')).toEqual(['2026-03-01'])
    expect(tageZwischen('2026-03-02', '2026-03-01')).toEqual([])
    expect(tageZwischen('2026-01-01', '2026-12-31')).toHaveLength(365)
    expect(tageZwischen('2024-01-01', '2024-12-31')).toHaveLength(366)
  })

  it('die Umstellung auf Sommerzeit verschluckt keinen Tag', () => {
    // 29.03.2026 hat in Berlin nur 23 Stunden.
    expect(tageZwischen('2026-03-28', '2026-03-30')).toEqual(['2026-03-28', '2026-03-29', '2026-03-30'])
    expect(tageZwischen('2026-10-24', '2026-10-26')).toEqual(['2026-10-24', '2026-10-25', '2026-10-26'])
  })
})

describe('Belegt: Läuft der Vertrag an dem Tag?', () => {
  it('der erste und der letzte Tag zählen mit', () => {
    const k = kind('a', '2026-03-01', '2026-07-31')
    expect(wirdBetreut(k, '2026-03-01')).toBe(true)
    expect(wirdBetreut(k, '2026-07-31')).toBe(true)
    expect(wirdBetreut(k, '2026-05-15')).toBe(true)
  })

  it('GEGENPROBE: der Tag davor und der Tag danach nicht', () => {
    const k = kind('a', '2026-03-01', '2026-07-31')
    expect(wirdBetreut(k, '2026-02-28')).toBe(false)
    expect(wirdBetreut(k, '2026-08-01')).toBe(false)
  })

  it('ohne Ende läuft der Vertrag weiter', () => {
    expect(wirdBetreut(kind('a', '2020-08-01'), '2031-01-01')).toBe(true)
  })

  it('zählt je Gruppe — und Kinder ohne Gruppe eigens, nicht gar nicht', () => {
    const kinder = [kind('a', '2025-08-01'), kind('b', '2025-08-01'), kind('c', '2025-08-01'), kind('d', '2025-08-01')]
    const z = [in_('a', 'g1', '2025-08-01'), in_('b', 'g1', '2025-08-01'), in_('c', 'g2', '2025-08-01')]
    const zahl = belegungAm(kinder, z, '2026-03-01')
    expect(zahl.get('g1')).toBe(2)
    expect(zahl.get('g2')).toBe(1)
    expect(zahl.get(OHNE_GRUPPE)).toBe(1)
    expect(Array.from(zahl.values()).reduce((s, n) => s + n, 0)).toBe(4)
  })

  it('der Gruppenwechsel im Sommer: bis zum 31.07. in der alten, ab dem 01.08. in der neuen', () => {
    const kinder = [kind('a', '2025-08-01')]
    const z = [in_('a', 'krippe', '2025-08-01', '2026-07-31'), in_('a', 'elementar', '2026-08-01')]
    expect(belegungAm(kinder, z, '2026-07-31').get('krippe')).toBe(1)
    expect(belegungAm(kinder, z, '2026-07-31').get('elementar')).toBeUndefined()
    expect(belegungAm(kinder, z, '2026-08-01').get('elementar')).toBe(1)
    expect(belegungAm(kinder, z, '2026-08-01').get('krippe')).toBeUndefined()
  })

  it('zwei Zugehörigkeiten gleichzeitig (ein Eingabefehler): Es gilt die jüngere, gezählt wird EINMAL', () => {
    const kinder = [kind('a', '2025-08-01')]
    const z = [in_('a', 'g1', '2025-08-01'), in_('a', 'g2', '2026-01-01')]
    const zahl = belegungAm(kinder, z, '2026-03-01')
    expect(zahl.get('g2')).toBe(1)
    expect(zahl.get('g1')).toBeUndefined()
  })

  it('GEGENPROBE: Ein Kind, dessen Betreuung beendet ist, belegt keinen Platz mehr — auch nicht in seiner Gruppe', () => {
    const kinder = [kind('a', '2025-08-01', '2026-02-28')]
    expect(belegungAm(kinder, [in_('a', 'g1', '2025-08-01')], '2026-03-01').size).toBe(0)
  })
})

describe('Alter zum Stichtag', () => {
  it('am Geburtstag ist das Jahr vollendet', () => {
    expect(alterAm('2023-03-01', '2026-03-01')).toBe(3)
    expect(alterAm('2023-03-02', '2026-03-01')).toBe(2)   // einen Tag zu jung
    expect(alterAm('2023-02-28', '2026-03-01')).toBe(3)
  })

  it('der 29. Februar: im Nicht-Schaltjahr wird das Jahr am 1. März voll', () => {
    expect(alterAm('2024-02-29', '2027-02-28')).toBe(2)
    expect(alterAm('2024-02-29', '2027-03-01')).toBe(3)
    expect(alterAm('2024-02-29', '2028-02-29')).toBe(4)
  })

  it('ohne Geburtsdatum, mit unsinnigem oder künftigem: keine Angabe — nicht 0', () => {
    for (const geb of [null, '', '2026-02-31', '01.03.2023', '2027-01-01']) {
      expect(alterAm(geb as string | null, '2026-03-01'), String(geb)).toBeNull()
    }
  })

  it('die drei Gruppen — und ihre Grenzen', () => {
    const S = '2026-03-01'
    expect(altersgruppe('2023-03-02', S)).toBe('unter3')     // 2 Jahre, 364 Tage
    expect(altersgruppe('2023-03-01', S)).toBe('von3bis6')   // heute 3 geworden
    expect(altersgruppe('2020-03-02', S)).toBe('von3bis6')   // noch 5
    expect(altersgruppe('2020-03-01', S)).toBe('ab6')        // heute 6 geworden
    expect(altersgruppe('2025-12-24', S)).toBe('unter3')
    expect(altersgruppe(null, S)).toBe('ohne')
  })
})

describe('Tageswerte', () => {
  const kinder = [kind('a', '2026-03-01'), kind('b', '2026-03-01'), kind('c', '2026-03-03')]
  const z = [in_('a', 'g1', '2026-03-01'), in_('b', 'g1', '2026-03-01'), in_('c', 'g1', '2026-03-03')]
  const basis = { von: '2026-03-02', bis: '2026-03-04', kinder, zugehoerigkeiten: z, bereinigt: [] }
  const am = (tage: Tageswert[], datum: string, unitId = 'g1') => tage.find(t => t.datum === datum && t.unitId === unitId)

  it('belegt folgt dem Vertrag, anwesend den Aufenthalten', () => {
    const tage = tageswerte({ ...basis, aufenthalte: [da('a', 'g1', '2026-03-02'), da('a', 'g1', '2026-03-03'), da('b', 'g1', '2026-03-03')] })
    expect(am(tage, '2026-03-02')).toMatchObject({ belegt: 2, anwesend: 1, minuten: 420 })
    expect(am(tage, '2026-03-03')).toMatchObject({ belegt: 3, anwesend: 2, minuten: 840 })
    expect(am(tage, '2026-03-04')).toMatchObject({ belegt: 3, anwesend: 0, minuten: 0 })
  })

  it('ein Kind, das mittags beim Arzt war und wiederkam, ist EINMAL anwesend — mit den Minuten beider Aufenthalte', () => {
    const tage = tageswerte({
      ...basis,
      aufenthalte: [da('a', 'g1', '2026-03-02', '08:00', '11:00'), da('a', 'g1', '2026-03-02', '13:00', '15:30')],
    })
    expect(am(tage, '2026-03-02')).toMatchObject({ anwesend: 1, minuten: 180 + 150 })
  })

  it('ein Aufenthalt ohne Gehzeit zählt als anwesend, aber ohne Minuten — und wird ausgewiesen', () => {
    const tage = tageswerte({ ...basis, aufenthalte: [da('a', 'g1', '2026-03-02', '08:00', null)] })
    expect(am(tage, '2026-03-02')).toMatchObject({ anwesend: 1, minuten: 0, ohneGehzeit: 1 })
  })

  it('GEGENPROBE: Aufenthalte außerhalb des Zeitraums zählen nicht', () => {
    const tage = tageswerte({ ...basis, aufenthalte: [da('a', 'g1', '2026-03-01'), da('a', 'g1', '2026-03-05')] })
    expect(tage.every(t => t.anwesend === 0)).toBe(true)
    expect(tage.map(t => t.datum)).toEqual(['2026-03-02', '2026-03-03', '2026-03-04'])
  })

  it('ein bereinigter Tag: Die Zahl wird übernommen, „belegt" ist nicht mehr zu ermitteln', () => {
    const tage = tageswerte({
      ...basis, aufenthalte: [],
      bereinigt: [{ unitId: 'g1', datum: '2026-03-02', kinder: 14, minuten: 14 * 400 }],
    })
    expect(am(tage, '2026-03-02')).toMatchObject({ belegt: null, anwesend: 14, minuten: 5600 })
    // … und zwar NICHT 2, obwohl zwei Kinder von damals zufällig noch da sind.
    expect(am(tage, '2026-03-02')!.belegt).not.toBe(2)
    expect(am(tage, '2026-03-03')!.belegt).toBe(3)
  })

  it('liegt für einen Tag beides vor, wird zusammengezählt — wie beim Aufräumen', () => {
    const tage = tageswerte({
      ...basis, aufenthalte: [da('a', 'g1', '2026-03-02')],
      bereinigt: [{ unitId: 'g1', datum: '2026-03-02', kinder: 3, minuten: 600 }],
    })
    expect(am(tage, '2026-03-02')).toMatchObject({ anwesend: 4, minuten: 1020, belegt: null })
  })

  it('eine Gehzeit vor der Kommzeit (ein Tippfehler) ergibt keine negativen Minuten', () => {
    const tage = tageswerte({ ...basis, aufenthalte: [da('a', 'g1', '2026-03-02', '15:00', '08:00')] })
    expect(am(tage, '2026-03-02')!.minuten).toBe(0)
  })
})

describe('Zusammenfassen', () => {
  const t = (datum: string, belegt: number | null, anwesend: number, minuten = anwesend * 420): Tageswert =>
    ({ datum, unitId: 'g1', belegt, anwesend, minuten, ohneGehzeit: 0 })

  it('gemittelt wird über die Tage, an denen jemand da war — nicht über das Wochenende', () => {
    const w = zusammenfassen([
      t('2026-03-02', 20, 18), t('2026-03-03', 20, 16), t('2026-03-04', 20, 20),
      t('2026-03-07', 20, 0), t('2026-03-08', 20, 0),      // Wochenende
    ])
    expect(w.oeffnungstage).toBe(3)
    expect(w.anwesendMittel).toBe(18)
    expect(w.belegtMittel).toBe(20)
    expect(w.quote).toBe(0.9)
    expect(w.minuten).toBe(54 * 420)
  })

  it('GEGENPROBE: Über alle Kalendertage gemittelt, käme eine andere Zahl heraus', () => {
    const tage = [t('2026-03-02', 20, 18), t('2026-03-07', 20, 0)]
    expect(zusammenfassen(tage).anwesendMittel).toBe(18)
    expect(zusammenfassen(tage).anwesendMittel).not.toBe(9)
  })

  it('ohne einen einzigen Öffnungstag gibt es keine Mittel — nicht 0', () => {
    const w = zusammenfassen([t('2026-03-07', 20, 0)])
    expect(w).toMatchObject({ oeffnungstage: 0, anwesendMittel: null, belegtMittel: null, quote: null, minuten: 0 })
    expect(zusammenfassen([])).toMatchObject({ oeffnungstage: 0, anwesendMittel: null, quote: null })
  })

  it('Tage ohne bekannte Belegung gehen ins Mittel der Anwesenden ein, aber nicht in die Quote', () => {
    const w = zusammenfassen([t('2021-03-02', null, 14), t('2026-03-02', 20, 18)])
    expect(w.oeffnungstage).toBe(2)
    expect(w.anwesendMittel).toBe(16)
    expect(w.belegtMittel).toBe(20)
    expect(w.quote).toBe(0.9)              // 18 von 20 — die 14 ohne Belegung zählen hier nicht
    expect(w.tageOhneBelegung).toBe(1)
  })

  it('nur bereinigte Tage: Anwesende ja, Quote nein', () => {
    const w = zusammenfassen([t('2021-03-02', null, 14), t('2021-03-03', null, 12)])
    expect(w).toMatchObject({ oeffnungstage: 2, anwesendMittel: 13, belegtMittel: null, quote: null, tageOhneBelegung: 2 })
  })

  it('rundet auf eine Nachkommastelle', () => {
    const w = zusammenfassen([t('2026-03-02', 22, 19), t('2026-03-03', 22, 19), t('2026-03-04', 22, 20)])
    expect(w.anwesendMittel).toBe(19.3)
    expect(w.quote).toBe(0.879)            // 58 von 66 = 87,9 %
  })

  it('die Quote ist eine saubere Zahl mit drei Stellen — keine 0,5379999999999999', () => {
    // 7 von 13: Über „in Prozent runden und zurückteilen" kam genau das heraus.
    const w = zusammenfassen([t('2026-03-02', 4, 3), t('2026-03-03', 4, 2), t('2026-03-04', 5, 2)])
    expect(w.quote).toBe(0.538)
    expect(String(w.quote)).toBe('0.538')
    for (const [belegt, anwesend] of [[3, 1], [3, 2], [7, 5], [9, 7], [11, 6], [13, 7], [17, 9], [19, 12], [23, 17]]) {
      const q = zusammenfassen([t('2026-03-02', belegt, anwesend)]).quote!
      expect(String(q).length, `${anwesend} von ${belegt} → ${q}`).toBeLessThanOrEqual(5)
    }
  })

  it('mehr Anwesende als Belegte (ein Gastkind) ergibt eine Quote über 1 — sie wird nicht gekappt', () => {
    expect(zusammenfassen([t('2026-03-02', 10, 11)]).quote).toBe(1.1)
  })

  it('Betreuungsstunden aus Minuten', () => {
    expect(alsStunden(420)).toBe(7)
    expect(alsStunden(455)).toBe(7.6)
    expect(alsStunden(0)).toBe(0)
  })
})

describe('Das Haus aus seinen Gruppen', () => {
  const t = (datum: string, unitId: string, belegt: number | null, anwesend: number): Tageswert =>
    ({ datum, unitId, belegt, anwesend, minuten: anwesend * 60, ohneGehzeit: 0 })

  it('summiert je Tag', () => {
    const haus = hausreihe([t('2026-03-02', 'g1', 20, 18), t('2026-03-02', 'g2', 15, 12), t('2026-03-03', 'g1', 20, 19)])
    expect(haus).toHaveLength(2)
    expect(haus[0]).toMatchObject({ datum: '2026-03-02', belegt: 35, anwesend: 30, minuten: 1800 })
    expect(haus[1]).toMatchObject({ datum: '2026-03-03', belegt: 20, anwesend: 19 })
  })

  it('ist die Belegung EINER Gruppe an dem Tag unbekannt, ist es die des Hauses auch — keine halbe Summe', () => {
    const haus = hausreihe([t('2021-03-02', 'g1', null, 14), t('2021-03-02', 'g2', 15, 12)])
    expect(haus[0]).toMatchObject({ belegt: null, anwesend: 26 })
    const umgekehrt = hausreihe([t('2021-03-02', 'g2', 15, 12), t('2021-03-02', 'g1', null, 14)])
    expect(umgekehrt[0].belegt).toBeNull()
  })

  it('ein Öffnungstag des Hauses ist ein Tag, an dem IRGENDWO ein Kind da war', () => {
    const haus = hausreihe([t('2026-03-02', 'g1', 20, 0), t('2026-03-02', 'g2', 15, 3)])
    expect(zusammenfassen(haus).oeffnungstage).toBe(1)
  })

  it('verändert die übergebenen Tageswerte nicht', () => {
    const tage = [t('2026-03-02', 'g1', 20, 18), t('2026-03-02', 'g2', 15, 12)]
    hausreihe(tage)
    expect(tage[0]).toMatchObject({ unitId: 'g1', belegt: 20, anwesend: 18 })
  })
})

describe('Die Jahresmeldung nach §47 Abs. 1 SGB VIII', () => {
  const S = '2026-03-01'
  const kinder = [
    kind('a', '2025-08-01', null, '2023-06-10'),          // 2 Jahre
    kind('b', '2025-08-01', null, '2021-01-15'),          // 5 Jahre
    kind('c', '2024-08-01', null, null),                  // ohne Geburtsdatum
    kind('d', '2026-03-01', null, '2019-11-02'),          // beginnt AM Stichtag, 6 Jahre
    kind('e', '2024-08-01', '2026-02-28', '2020-05-05'),  // endete am Tag davor
    kind('f', '2026-03-02', null, '2023-01-01'),          // beginnt am Tag danach
  ]
  const z = [
    in_('a', 'krippe', '2025-08-01'), in_('b', 'elementar', '2025-08-01'),
    in_('c', 'elementar', '2024-08-01'), in_('e', 'elementar', '2024-08-01'),
  ]

  it('zählt die Verträge, die am Stichtag laufen', () => {
    expect(jahresmeldung(kinder, z, S).belegt).toBe(4)
  })

  it('wer am Stichtag anfängt, zählt; wer am Tag davor aufhörte oder am Tag danach anfängt, nicht', () => {
    expect(jahresmeldung(kinder, z, '2026-02-28').belegt).toBe(4)   // a, b, c, e
    expect(jahresmeldung(kinder, z, '2026-03-02').belegt).toBe(5)   // a, b, c, d, f
  })

  it('die Aufteilungen ergeben zusammen genau die Zahl — nach Gruppe wie nach Alter', () => {
    const m = jahresmeldung(kinder, z, S)
    expect(m.nachGruppe.reduce((s, g) => s + g.belegt, 0)).toBe(m.belegt)
    expect(m.nachAlter.reduce((s, g) => s + g.belegt, 0)).toBe(m.belegt)
  })

  it('nach Gruppe — mit dem Kind, das noch keine hat', () => {
    const m = jahresmeldung(kinder, z, S)
    expect(m.nachGruppe).toEqual([
      { unitId: OHNE_GRUPPE, belegt: 1 }, { unitId: 'elementar', belegt: 2 }, { unitId: 'krippe', belegt: 1 },
    ])
  })

  it('nach Alter — immer alle vier Zeilen, auch die leeren', () => {
    const m = jahresmeldung(kinder, z, S)
    expect(m.nachAlter).toEqual([
      { gruppe: 'unter3', belegt: 1 }, { gruppe: 'von3bis6', belegt: 1 },
      { gruppe: 'ab6', belegt: 1 }, { gruppe: 'ohne', belegt: 1 },
    ])
  })

  it('ob ein Kind am Stichtag DA war, spielt keine Rolle — es zählt der Vertrag', () => {
    // Die Funktion bekommt gar keine Aufenthalte; das ist die Eigenschaft.
    expect(jahresmeldung.length).toBe(3)
  })

  it('ein Haus ohne Kinder meldet 0 — und vier leere Altersgruppen', () => {
    const m = jahresmeldung([], [], S)
    expect(m.belegt).toBe(0)
    expect(m.nachGruppe).toEqual([])
    expect(m.nachAlter.every(a => a.belegt === 0)).toBe(true)
  })
})

describe('Die Datei zum Herunterladen', () => {
  it('Zahlen mit Komma, Leeres leer, Text wie er ist', () => {
    expect(csvFeld(7.5)).toBe('7,5')
    expect(csvFeld(20)).toBe('20')
    expect(csvFeld(null)).toBe('')
    expect(csvFeld(undefined)).toBe('')
    expect(csvFeld('Bärengruppe')).toBe('Bärengruppe')
  })

  it('ein Trennzeichen oder Anführungszeichen im Namen zerreißt die Zeile nicht', () => {
    expect(csvFeld('Krippe; Nest')).toBe('"Krippe; Nest"')
    expect(csvFeld('Die "Großen"')).toBe('"Die ""Großen"""')
    expect(csvFeld('zwei\nZeilen')).toBe('"zwei\nZeilen"')
  })

  it('ein Gruppenname, der wie eine Formel beginnt, wird als Text ausgegeben — nicht ausgerechnet', () => {
    expect(csvFeld('=1+1')).toBe("'=1+1")
    expect(csvFeld('+49 30 123')).toBe("'+49 30 123")
    expect(csvFeld('-Minis-')).toBe("'-Minis-")
    expect(csvFeld('@alle')).toBe("'@alle")
    expect(csvFeld('=HYPERLINK("http://x";"y")')).toBe(`"'=HYPERLINK(""http://x"";""y"")"`)
  })

  it('GEGENPROBE: Ein gewöhnlicher Name bekommt kein Hochkomma — auch nicht mit Bindestrich in der Mitte', () => {
    expect(csvFeld('Mini-Gruppe')).toBe('Mini-Gruppe')
    expect(csvFeld('A = B')).toBe('A = B')
  })

  it('eine Zeile je Gruppe und Tag, mit deutschem Datum und Stunden', () => {
    const datei = belegungAlsCsv([
      { datum: '2026-03-02', unitId: 'g1', belegt: 20, anwesend: 18, minuten: 18 * 455, ohneGehzeit: 0 },
      { datum: '2021-03-02', unitId: 'g1', belegt: null, anwesend: 14, minuten: 5600, ohneGehzeit: 0 },
    ], id => (id === 'g1' ? 'Bären; die Großen' : '?'))
    const zeilen = datei.replace('\uFEFF', '').split('\r\n')
    expect(zeilen[0]).toBe('Datum;Gruppe;Belegte Plätze;Anwesende Kinder;Betreuungsstunden')
    expect(zeilen[1]).toBe('02.03.2026;"Bären; die Großen";20;18;136,5')
    // Belegt unbekannt: das Feld ist LEER, nicht 0.
    expect(zeilen[2]).toBe('02.03.2021;"Bären; die Großen";;14;93,3')
    expect(zeilen[3]).toBe('')
    expect(datei.startsWith('\uFEFF')).toBe(true)
  })

  it('in der Datei steht kein Name eines Kindes — die Funktion bekommt gar keinen', () => {
    expect(belegungAlsCsv.length).toBe(2)
  })
})
