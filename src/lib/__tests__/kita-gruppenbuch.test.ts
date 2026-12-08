import { describe, it, expect } from 'vitest'
import {
  GRUPPENBUCH, ANWESEND, tagPlus, fruehesterTagFuerFachkraft, fruehesterTag, imNachtragsfenster, nachnameImText,
  istBetreuungstag, buchstand, buchzahlen, buchRechnen, istMonat, monatstage, monatPlus, ueberschneidung,
  type Buchstand,
} from '@/lib/kita/gruppenbuch'
import { tagesbedarf, type Besetzungsregel } from '@/lib/kita/bedarf'
import { stichtag } from '@/lib/kita/loeschkonzept'

// 2026: Der 1. Dezember ist ein Dienstag, der 5. ein Samstag, der 7. ein Montag.
const MO = '2026-12-07', DI = '2026-12-08', MI = '2026-12-09', FR = '2026-12-04', SA = '2026-12-05', SO = '2026-12-06'

describe('§326 Wie weit das Gruppenbuch zurückreicht', () => {
  it('die Fachkraft liest vierzehn Tage zurück — über den Monatswechsel und das Jahr', () => {
    expect(GRUPPENBUCH.tageZurueckFachkraft).toBe(14)
    expect(fruehesterTagFuerFachkraft('2026-12-08')).toBe('2026-11-24')
    expect(fruehesterTagFuerFachkraft('2027-01-05')).toBe('2026-12-22')
    expect(fruehesterTagFuerFachkraft('2028-03-10')).toBe('2028-02-25')   // Schaltjahr: Der Februar hat 29 Tage
  })

  it('das Buch beginnt am Tag NACH dem Stichtag des Löschkonzepts', () => {
    expect(fruehesterTag('2020-12-31')).toBe('2021-01-01')
    // Mit der Frist des Trägers gerechnet: fünf Jahre am 08.12.2026 → alles bis 31.12.2020 ist weg.
    expect(fruehesterTag(stichtag('2026-12-08', 5))).toBe('2021-01-01')
    expect(fruehesterTag(stichtag('2026-12-08', 7))).toBe('2019-01-01')
    // Unter der gesetzlichen Untergrenze gibt es keine Frist — drei Jahre zählen wie fünf.
    expect(fruehesterTag(stichtag('2026-12-08', 3))).toBe('2021-01-01')
  })

  it('am 1. Januar rückt die Grenze ein Jahr weiter', () => {
    expect(fruehesterTag(stichtag('2026-12-31', 5))).toBe('2021-01-01')
    expect(fruehesterTag(stichtag('2027-01-01', 5))).toBe('2022-01-01')
  })

  it('tagPlus rechnet über Monats- und Jahresgrenzen, vorwärts und rückwärts', () => {
    expect(tagPlus('2026-12-31', 1)).toBe('2027-01-01')
    expect(tagPlus('2027-01-01', -1)).toBe('2026-12-31')
    expect(tagPlus('2028-02-28', 1)).toBe('2028-02-29')
    expect(tagPlus('2026-03-29', 1)).toBe('2026-03-30')   // der Tag der Zeitumstellung hat 23 Stunden
    expect(tagPlus('2026-12-08', 0)).toBe('2026-12-08')
  })
})

describe('§326 imNachtragsfenster — eine Notiz lässt sich im laufenden und im vergangenen Monat nachtragen', () => {
  it('der laufende Monat und der vergangene: ja', () => {
    expect(imNachtragsfenster('2026-12-08', '2026-12-08')).toBe(true)
    expect(imNachtragsfenster('2026-12-01', '2026-12-08')).toBe(true)
    expect(imNachtragsfenster('2026-11-30', '2026-12-08')).toBe(true)
    expect(imNachtragsfenster('2026-11-01', '2026-12-08')).toBe(true)
  })

  it('GEGENPROBE: der Letzte des Monats davor nicht mehr', () => {
    expect(imNachtragsfenster('2026-10-31', '2026-12-08')).toBe(false)
    expect(imNachtragsfenster('2025-12-08', '2026-12-08')).toBe(false)
  })

  it('morgen nicht', () => {
    expect(imNachtragsfenster('2026-12-09', '2026-12-08')).toBe(false)
  })

  it('über den Jahreswechsel: Im Januar zählt der Dezember noch, der November nicht', () => {
    expect(imNachtragsfenster('2026-12-01', '2027-01-31')).toBe(true)
    expect(imNachtragsfenster('2026-11-30', '2027-01-01')).toBe(false)
  })

  it('am Ersten eines Monats beginnt das Fenster am Ersten des Vormonats', () => {
    expect(imNachtragsfenster('2026-11-01', '2026-12-01')).toBe(true)
    expect(imNachtragsfenster('2026-10-31', '2026-12-01')).toBe(false)
  })
})

describe('§326 nachnameImText — nichts über ein einzelnes Kind', () => {
  const NAMEN = ['Fischer', 'Klein', 'Yıldız', 'Müller-Lüdenscheidt', "O'Brien", 'Weiß', 'Li']

  it('findet den Nachnamen als ganzes Wort — am Anfang, in der Mitte, am Ende, vor einem Satzzeichen', () => {
    expect(nachnameImText('Fischer hat heute Geburtstag', NAMEN)).toBe('Fischer')
    expect(nachnameImText('Heute kam Herr Fischer vom Amt', NAMEN)).toBe('Fischer')
    expect(nachnameImText('Abgeholt von Frau Fischer.', NAMEN)).toBe('Fischer')
    expect(nachnameImText('Fischer, Klein und die anderen', NAMEN)).toBe('Fischer')
    expect(nachnameImText('(Klein)', NAMEN)).toBe('Klein')
  })

  it('ohne Rücksicht auf Groß- und Kleinschreibung', () => {
    expect(nachnameImText('der fischer war da', NAMEN)).toBe('Fischer')
    expect(nachnameImText('FISCHER', NAMEN)).toBe('Fischer')
  })

  it('GEGENPROBE: Ein Wort, das den Namen nur enthält, zählt nicht', () => {
    expect(nachnameImText('Besuch in der Fischerei', NAMEN)).toBeNull()
    expect(nachnameImText('Kleingruppe heute, die Kleinen schlafen', NAMEN)).toBeNull()
    expect(nachnameImText('Angelfischer am See', NAMEN)).toBeNull()
    expect(nachnameImText('Weißbrot und Weißkohl', NAMEN)).toBeNull()
    expect(nachnameImText('Fischer2 ist der Name des Druckers', NAMEN)).toBeNull()   // eine Ziffer gehört zum Wort
  })

  it('kennt Buchstaben jenseits von a bis z — ein Umlaut davor oder dahinter ist ein Buchstabe', () => {
    expect(nachnameImText('Familie Yıldız bringt Kuchen', NAMEN)).toBe('Yıldız')
    expect(nachnameImText('Weiß noch jemand, wo der Schlüssel ist?', NAMEN)).toBe('Weiß')   // gemeint ist das Verb — deshalb wird nachgefragt, nicht verboten
    expect(nachnameImText('Kleinägypten', NAMEN)).toBeNull()
    expect(nachnameImText('Überfischer', NAMEN)).toBeNull()
  })

  it('Sonderzeichen im Namen sind Zeichen und kein Muster', () => {
    expect(nachnameImText('Frau Müller-Lüdenscheidt ruft zurück', NAMEN)).toBe('Müller-Lüdenscheidt')
    expect(nachnameImText("Herr O'Brien holt ab", NAMEN)).toBe("O'Brien")
    expect(nachnameImText('Frau Müller ruft zurück', NAMEN)).toBeNull()
    expect(nachnameImText('a.b', ['a.b'])).toBe('a.b')
    expect(nachnameImText('axb', ['a.b'])).toBeNull()
    expect(nachnameImText('(x)', ['(x)'])).toBe('(x)')
  })

  it('ein Name aus einem einzigen Zeichen wird nicht gesucht — er stünde in jedem Satz', () => {
    expect(nachnameImText('A und O', ['A', 'O'])).toBeNull()
    expect(nachnameImText('Frau Li kommt später', NAMEN)).toBe('Li')
    expect(nachnameImText('Liste der Kinder', NAMEN)).toBeNull()
  })

  it('Leerzeichen um den Namen stören nicht; ohne Namen und ohne Text gibt es keinen Treffer', () => {
    expect(nachnameImText('Fischer war da', ['  Fischer  '])).toBe('Fischer')
    expect(nachnameImText('Fischer war da', [])).toBeNull()
    expect(nachnameImText('', NAMEN)).toBeNull()
  })

  it('nennt den ERSTEN Namen der Liste, der vorkommt', () => {
    expect(nachnameImText('Klein und Fischer', ['Fischer', 'Klein'])).toBe('Fischer')
    expect(nachnameImText('Klein und Fischer', ['Klein', 'Fischer'])).toBe('Klein')
  })
})

describe('§326 istBetreuungstag — hätte das Kind kommen sollen?', () => {
  const zeit = (wochentag: number, von = '08:00', bis = '14:00') => ({ wochentag, von, bis })

  it('ohne eingetragene Zeiten: Montag bis Freitag', () => {
    expect([MO, DI, MI, FR].map(t => istBetreuungstag([], t))).toEqual([true, true, true, true])
    expect([SA, SO].map(t => istBetreuungstag([], t))).toEqual([false, false])
  })

  it('mit Zeiten: genau die Wochentage, für die eine steht — auch ein Samstag', () => {
    expect(istBetreuungstag([zeit(1), zeit(3)], MO)).toBe(true)
    expect(istBetreuungstag([zeit(1), zeit(3)], DI)).toBe(false)
    expect(istBetreuungstag([zeit(1), zeit(3)], MI)).toBe(true)
    expect(istBetreuungstag([zeit(6)], SA)).toBe(true)
    expect(istBetreuungstag([zeit(6)], MO)).toBe(false)
  })

  it('eine Zeit, die vor ihrem Beginn endet, ist keine: Steht nur sie da, gilt Montag bis Freitag', () => {
    expect(istBetreuungstag([zeit(6, '14:00', '08:00')], SA)).toBe(false)
    expect(istBetreuungstag([zeit(6, '14:00', '08:00')], MO)).toBe(true)
    expect(istBetreuungstag([zeit(6, '08:00', '08:00')], MO)).toBe(true)   // null Minuten sind auch keine Zeit
    // Neben einer gültigen zählt die ungültige einfach nicht.
    expect(istBetreuungstag([zeit(1), zeit(2, '14:00', '08:00')], DI)).toBe(false)
  })

  /*
   * Die Gegenprobe über den Weg: Das Gruppenbuch und der Personalbedarf (§321) müssen dieselbe Antwort
   * geben. Rechnete das eine Kind am Samstag mit und das andere nicht, stünde es im Bedarf als erwartet und
   * im Buch als „kein Betreuungstag" — oder umgekehrt.
   */
  it('GEGENPROBE: Es ist dieselbe Regel, nach der der Personalbedarf ein Kind erwartet', () => {
    const REGEL: Besetzungsregel = { stufen: [{ bisUnterJahre: null, kinderJeFachkraft: 10 }], mindestens: 1 }
    const faelle = [
      [],
      [zeit(1)], [zeit(2), zeit(4)], [zeit(6)], [zeit(7)],
      [zeit(6, '14:00', '08:00')], [zeit(1), zeit(2, '14:00', '08:00')], [zeit(3, '09:00', '09:00')],
    ]
    for (const zeiten of faelle) {
      for (const tag of ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', FR, SA, SO]) {
        const { tage } = tagesbedarf({
          von: tag, bis: tag, gruppen: ['g'],
          kinder: [{ id: 'k', geburtsdatum: null, betreuungVon: '2020-01-01', betreuungBis: null }],
          zugehoerigkeiten: [{ kindId: 'k', unitId: 'g', von: '2020-01-01', bis: null }],
          zeiten: zeiten.map(z => ({ kindId: 'k', ...z })), abwesenheiten: [], regel: REGEL,
        })
        const erwartet = (tage[0].spitze ?? 0) > 0 || tage[0].ohneZeit > 0
        expect(istBetreuungstag(zeiten, tag), `${JSON.stringify(zeiten)} am ${tag}`).toBe(erwartet)
      }
    }
  })
})

describe('§326 buchstand — was an einem Tag bei einem Kind steht', () => {
  const HEUTE = DI
  const da = (gehen: string | null, bestaetigt = true) => ({ kommen: '08:00', gehen, bestaetigtAm: bestaetigt ? new Date() : null })
  const stand = (teil: Partial<Parameters<typeof buchstand>[0]>) =>
    buchstand({ hier: [], woanders: false, abgemeldet: false, betreuungstag: true, tag: MO, heute: HEUTE, ...teil })

  it('war da und ist gegangen', () => {
    expect(stand({ hier: [da('15:00')] })).toBe('anwesend')
    expect(stand({ hier: [da('12:00'), da('15:00')] })).toBe('anwesend')
  })

  it('ein offener Aufenthalt heißt HEUTE „da" — an einem vergangenen Tag fehlt die Gehzeit', () => {
    expect(stand({ hier: [da(null)], tag: HEUTE })).toBe('da')
    expect(stand({ hier: [da(null)], tag: MO })).toBe('ohne_gehzeit')
    // Mittags gegangen und wiedergekommen, das zweite Gehen fehlt.
    expect(stand({ hier: [da('12:00'), da(null)], tag: MO })).toBe('ohne_gehzeit')
  })

  it('nur von den Eltern gemeldet ist keine Anwesenheit', () => {
    expect(stand({ hier: [da(null, false)] })).toBe('gemeldet')
    expect(stand({ hier: [da(null, false)], tag: HEUTE })).toBe('gemeldet')
  })

  it('Bestätigtes geht vor Gemeldetem: morgens da gewesen, nachmittags eine Meldung, die niemand bestätigt hat', () => {
    expect(stand({ hier: [da('12:00'), da(null, false)] })).toBe('anwesend')
    expect(stand({ hier: [da(null, false), da('12:00')] })).toBe('anwesend')
  })

  it('ein Aufenthalt ohne das Feld „bestätigt" gilt als bestätigt — wie alles, was vor Stufe 2 geschrieben wurde', () => {
    expect(stand({ hier: [{ kommen: '08:00', gehen: '15:00' }] })).toBe('anwesend')
  })

  it('woanders gebucht: weder hier da noch hier fehlend — auch wenn abgemeldet', () => {
    expect(stand({ woanders: true })).toBe('woanders')
    expect(stand({ woanders: true, abgemeldet: true })).toBe('woanders')
    expect(stand({ woanders: true, betreuungstag: false })).toBe('woanders')
  })

  it('GEGENPROBE: Ein Aufenthalt HIER geht vor dem woanders', () => {
    expect(stand({ hier: [da('12:00')], woanders: true })).toBe('anwesend')
  })

  it('abgemeldet — an einem Tag, an dem das Kind erwartet wurde, auch heute', () => {
    expect(stand({ abgemeldet: true })).toBe('abgemeldet')
    expect(stand({ abgemeldet: true, tag: HEUTE })).toBe('abgemeldet')
  })

  it('§327 an einem Tag, an dem niemand das Kind erwartet, steht auch keine Abmeldung', () => {
    expect(stand({ abgemeldet: true, betreuungstag: false })).toBe('frei')
    expect(stand({ abgemeldet: true, betreuungstag: false, tag: HEUTE })).toBe('frei')
  })

  it('GEGENPROBE: Die Tatsache schlägt die Ankündigung — abgemeldet und trotzdem da ist da', () => {
    expect(stand({ hier: [da('15:00')], abgemeldet: true })).toBe('anwesend')
  })

  it('weder da noch abgemeldet: an einem Betreuungstag „fehlt" — heute „erwartet"', () => {
    expect(stand({})).toBe('fehlt')
    expect(stand({ tag: HEUTE })).toBe('erwartet')
  })

  it('GEGENPROBE: kein Betreuungstag — dann fehlt niemand, auch heute nicht', () => {
    expect(stand({ betreuungstag: false })).toBe('frei')
    expect(stand({ betreuungstag: false, tag: HEUTE })).toBe('frei')
  })
})

describe('§326 buchzahlen', () => {
  it('zählt jeden Stand an der richtigen Stelle', () => {
    const alle: Buchstand[] = ['da', 'anwesend', 'ohne_gehzeit', 'gemeldet', 'woanders', 'abgemeldet', 'erwartet', 'fehlt', 'frei']
    expect(buchzahlen(alle)).toEqual({ gefuehrt: 9, anwesend: 3, abgemeldet: 1, fehlt: 2, ohneGehzeit: 1, nurGemeldet: 1, woanders: 1 })
  })

  it('anwesend sind genau: da, anwesend, ohne Gehzeit — nicht gemeldet, nicht woanders', () => {
    expect([...ANWESEND].sort()).toEqual(['anwesend', 'da', 'ohne_gehzeit'])
    expect(buchzahlen(['gemeldet', 'woanders', 'frei']).anwesend).toBe(0)
  })

  it('ein leerer Tag ergibt lauter Nullen', () => {
    expect(buchzahlen([])).toEqual({ gefuehrt: 0, anwesend: 0, abgemeldet: 0, fehlt: 0, ohneGehzeit: 0, nurGemeldet: 0, woanders: 0 })
  })
})

describe('§326 buchRechnen — wer an welchem Tag im Buch einer Gruppe steht', () => {
  const kind = (id: string, vorname: string, mehr: { von?: string; bis?: string | null; nachname?: string } = {}) =>
    ({ id, vorname, nachname: mehr.nachname ?? 'Prüfkind', betreuungVon: mehr.von ?? '2026-01-01', betreuungBis: mehr.bis ?? null })
  const zug = (kindId: string, unitId: string, von = '2026-01-01', bis: string | null = null) => ({ kindId, unitId, von, bis })
  const aufenthalt = (id: string, kindId: string, unitId: string, datum: string, kommen: string, gehen: string | null, bestaetigt = true) =>
    ({ id, kindId, unitId, datum, kommen, gehen, kommenQuelle: 'fachkraft', gehenQuelle: gehen ? 'fachkraft' : null, bestaetigtAm: bestaetigt ? new Date() : null })
  const rechne = (teil: Partial<Parameters<typeof buchRechnen>[0]>) => buchRechnen({
    unitId: 'g1', tage: [MO], heute: MI, kinder: [], zugehoerigkeiten: [], aufenthalte: [], abwesenheiten: [], zeiten: [], ohneBetrieb: {},
    ...teil,
  })

  it('ein Kind der Gruppe ohne Aufenthalt fehlt an einem Werktag', () => {
    const z = rechne({ kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g1')] })
    expect(z).toHaveLength(1)
    expect(z[0].tage[MO]).toEqual({ gefuehrt: true, stand: 'fehlt', aufenthalte: [] })
  })

  it('die Aufenthalte stehen nach dem Kommen geordnet, mit Quelle und Bestätigung — und ohne die Kennung der Gruppe', () => {
    const z = rechne({
      kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g1')],
      aufenthalte: [aufenthalt('x2', 'a', 'g1', MO, '13:00', '15:00'), aufenthalt('x1', 'a', 'g1', MO, '08:00', '12:00')],
    })
    expect(z[0].tage[MO].stand).toBe('anwesend')
    expect(z[0].tage[MO].aufenthalte).toEqual([
      { id: 'x1', kommen: '08:00', gehen: '12:00', kommenQuelle: 'fachkraft', gehenQuelle: 'fachkraft', bestaetigt: true },
      { id: 'x2', kommen: '13:00', gehen: '15:00', kommenQuelle: 'fachkraft', gehenQuelle: 'fachkraft', bestaetigt: true },
    ])
  })

  it('eine Meldung der Eltern, die niemand bestätigt hat, steht als solche da — am Aufenthalt und am Stand', () => {
    const z = rechne({
      kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g1')],
      aufenthalte: [aufenthalt('x1', 'a', 'g1', MO, '07:50', null, false)],
    })
    expect(z[0].tage[MO].stand).toBe('gemeldet')
    expect(z[0].tage[MO].aufenthalte).toEqual([
      { id: 'x1', kommen: '07:50', gehen: null, kommenQuelle: 'fachkraft', gehenQuelle: null, bestaetigt: false },
    ])
  })

  it('wer an dem Tag in einer anderen Gruppe gebucht war, fehlt hier nicht — und seine Zeiten dort stehen hier nicht', () => {
    const z = rechne({
      kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g1')],
      aufenthalte: [aufenthalt('x1', 'a', 'g2', MO, '08:00', '12:00')],
    })
    expect(z[0].tage[MO]).toEqual({ gefuehrt: true, stand: 'woanders', aufenthalte: [] })
  })

  it('wer hier gebucht war, steht im Buch — auch wenn er nach den heutigen Angaben nicht zur Gruppe gehört', () => {
    const z = rechne({
      tage: [FR, MO],
      kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g2')],
      aufenthalte: [aufenthalt('x1', 'a', 'g1', MO, '08:00', '12:00')],
    })
    expect(Object.keys(z[0].tage)).toEqual([MO])   // am Freitag war er nicht hier gebucht — dann steht er an dem Tag nicht hier
    expect(z[0].tage[MO]).toMatchObject({ gefuehrt: false, stand: 'anwesend' })
  })

  it('GEGENPROBE: Ein Kind einer anderen Gruppe ohne Aufenthalt hier kommt gar nicht vor', () => {
    expect(rechne({ kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g2')] })).toEqual([])
  })

  it('der erste und der letzte Tag der Betreuung zählen — der Tag davor und danach nicht', () => {
    const z = rechne({
      tage: ['2026-12-01', '2026-12-02', '2026-12-03', FR],
      kinder: [kind('a', 'Anton', { von: '2026-12-02', bis: '2026-12-03' })], zugehoerigkeiten: [zug('a', 'g1')],
    })
    expect(Object.keys(z[0].tage)).toEqual(['2026-12-02', '2026-12-03'])
  })

  it('beim Wechsel der Gruppe steht das Kind bis zum letzten Tag in der alten, ab dem ersten in der neuen', () => {
    const eingabe = {
      tage: ['2026-12-01', '2026-12-02', '2026-12-03'],
      kinder: [kind('a', 'Anton')],
      zugehoerigkeiten: [zug('a', 'g1', '2026-01-01', '2026-12-02'), zug('a', 'g2', '2026-12-03')],
    }
    expect(Object.keys(rechne({ ...eingabe, unitId: 'g1' })[0].tage)).toEqual(['2026-12-01', '2026-12-02'])
    expect(Object.keys(rechne({ ...eingabe, unitId: 'g2' })[0].tage)).toEqual(['2026-12-03'])
  })

  it('stehen (durch einen Eingabefehler) zwei Zugehörigkeiten zugleich da, gilt die jüngere — das Kind steht in EINEM Buch', () => {
    const eingabe = { kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g1', '2026-01-01'), zug('a', 'g2', '2026-06-01')] }
    expect(rechne({ ...eingabe, unitId: 'g1' })).toEqual([])
    expect(rechne({ ...eingabe, unitId: 'g2' })).toHaveLength(1)
  })

  it('am Wochenende, am Feiertag und in der Schließzeit fehlt niemand', () => {
    const z = rechne({
      tage: [FR, SA, SO, MO, DI],
      kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g1')],
      ohneBetrieb: { [MO]: 'Schließzeit: Teamtag' },
    })
    expect(Object.values(z[0].tage).map(t => t.stand)).toEqual(['fehlt', 'frei', 'frei', 'frei', 'fehlt'])
  })

  it('GEGENPROBE: Wer in der Schließzeit trotzdem da war, steht als anwesend im Buch', () => {
    const z = rechne({
      kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g1')], ohneBetrieb: { [MO]: 'Schließzeit: Teamtag' },
      aufenthalte: [aufenthalt('x1', 'a', 'g1', MO, '09:00', '11:00')],
    })
    expect(z[0].tage[MO].stand).toBe('anwesend')
  })

  it('die Betreuungszeiten gelten je Kind', () => {
    const z = rechne({
      tage: [MO, DI],
      kinder: [kind('a', 'Anton'), kind('b', 'Berta')], zugehoerigkeiten: [zug('a', 'g1'), zug('b', 'g1')],
      zeiten: [{ kindId: 'b', wochentag: 2, von: '08:00', bis: '14:00' }],
    })
    expect(z.map(k => [k.vorname, k.tage[MO].stand, k.tage[DI].stand])).toEqual([['Anton', 'fehlt', 'fehlt'], ['Berta', 'frei', 'fehlt']])
  })

  /*
   * §327 Die Betreuungszeit hat eine Geschichte. 2026-12-01 ist ein Dienstag, der 2. ein Mittwoch, der 3. ein
   * Donnerstag. Bis zum 2. kam das Kind an fünf Tagen; seit dem 3. nur noch montags.
   */
  const FUENF = [1, 2, 3, 4, 5].map(w => ({ wochentag: w, von: '08:00', bis: '14:00' }))
  const NUR_MONTAGS = [{ kindId: 'a', wochentag: 1, von: '08:00', bis: '14:00' }]
  const WOCHE = ['2026-12-01', '2026-12-02', '2026-12-03', FR, MO]

  it('§327 gerechnet wird mit den Zeiten, die an dem Tag GALTEN — nicht mit denen von heute', () => {
    const z = rechne({
      tage: WOCHE, kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g1')],
      zeiten: NUR_MONTAGS, staende: [{ kindId: 'a', gueltigBis: '2026-12-02', zeiten: FUENF }],
    })
    expect(Object.values(z[0].tage).map(t => t.stand)).toEqual(['fehlt', 'fehlt', 'frei', 'frei', 'fehlt'])
  })

  it('GEGENPROBE: ohne die frühere Fassung wären der Dienstag und der Mittwoch „kein Betreuungstag"', () => {
    const z = rechne({ tage: WOCHE, kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g1')], zeiten: NUR_MONTAGS })
    expect(Object.values(z[0].tage).map(t => t.stand)).toEqual(['frei', 'frei', 'frei', 'frei', 'fehlt'])
  })

  it('§327 die frühere Fassung eines ANDEREN Kindes gilt nicht', () => {
    const z = rechne({
      tage: WOCHE, kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g1')],
      zeiten: NUR_MONTAGS, staende: [{ kindId: 'b', gueltigBis: '2026-12-02', zeiten: FUENF }],
    })
    expect(Object.values(z[0].tage).map(t => t.stand)).toEqual(['frei', 'frei', 'frei', 'frei', 'fehlt'])
  })

  it('§327 eine abgelegte LEERE Fassung heißt: Damals war nichts eingetragen — also Montag bis Freitag', () => {
    const z = rechne({
      tage: ['2026-12-02', '2026-12-03', SA], kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g1')],
      zeiten: [{ kindId: 'a', wochentag: 6, von: '08:00', bis: '12:00' }],   // seit dem 3. nur noch samstags
      staende: [{ kindId: 'a', gueltigBis: '2026-12-02', zeiten: [] }],
    })
    expect(Object.values(z[0].tage).map(t => t.stand)).toEqual(['fehlt', 'frei', 'fehlt'])
  })

  it('§327 zwei Wochen abgemeldet sind ZEHN Tage — die Wochenenden und der Feiertag dazwischen zählen nicht', () => {
    // 2026-11-30 ist ein Montag; abgemeldet vom 30.11. bis zum 13.12., der 8.12. ist in diesem Fall ein Feiertag.
    const tage = Array.from({ length: 14 }, (_, i) => tagPlus('2026-11-30', i))
    const z = rechne({
      tage, heute: '2026-12-20', kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g1')],
      abwesenheiten: [{ kindId: 'a', von: '2026-11-30', bis: '2026-12-13' }],
      ohneBetrieb: { '2026-12-08': 'Feiertag' },
    })
    const staende = tage.map(t => z[0].tage[t].stand)
    expect(staende.filter(s => s === 'abgemeldet')).toHaveLength(9)
    expect(staende.filter(s => s === 'frei')).toHaveLength(5)
    expect(tage.filter((t, i) => staende[i] === 'frei')).toEqual(['2026-12-05', '2026-12-06', '2026-12-08', '2026-12-12', '2026-12-13'])
  })

  it('eine Abmeldung gilt vom ersten bis zum letzten Tag — und nur für das Kind, das abgemeldet ist', () => {
    const z = rechne({
      tage: ['2026-12-01', '2026-12-02', '2026-12-03', FR],
      kinder: [kind('a', 'Anton'), kind('b', 'Berta')], zugehoerigkeiten: [zug('a', 'g1'), zug('b', 'g1')],
      abwesenheiten: [{ kindId: 'a', von: '2026-12-02', bis: '2026-12-03' }],
    })
    expect(Object.values(z[0].tage).map(t => t.stand)).toEqual(['fehlt', 'abgemeldet', 'abgemeldet', 'fehlt'])
    expect(Object.values(z[1].tage).map(t => t.stand)).toEqual(['fehlt', 'fehlt', 'fehlt', 'fehlt'])
  })

  it('heute heißt „noch nicht da" statt „nicht da", und ein offener Aufenthalt „da"', () => {
    const z = rechne({
      tage: [DI, MI], heute: MI,
      kinder: [kind('a', 'Anton'), kind('b', 'Berta')], zugehoerigkeiten: [zug('a', 'g1'), zug('b', 'g1')],
      aufenthalte: [aufenthalt('x1', 'b', 'g1', MI, '08:00', null), aufenthalt('x2', 'b', 'g1', DI, '08:00', null)],
    })
    expect(z.map(k => [k.tage[DI].stand, k.tage[MI].stand])).toEqual([['fehlt', 'erwartet'], ['ohne_gehzeit', 'da']])
  })

  it('geordnet nach Vorname, dann Nachname — mit Umlauten an der richtigen Stelle', () => {
    const z = rechne({
      kinder: [kind('1', 'Zoe'), kind('2', 'Özlem'), kind('3', 'Anna', { nachname: 'Zander' }), kind('4', 'Anna', { nachname: 'Ahrens' }), kind('5', 'Ärmel')],
      zugehoerigkeiten: ['1', '2', '3', '4', '5'].map(id => zug(id, 'g1')),
    })
    expect(z.map(k => `${k.vorname} ${k.nachname}`)).toEqual(['Anna Ahrens', 'Anna Zander', 'Ärmel Prüfkind', 'Özlem Prüfkind', 'Zoe Prüfkind'])
  })

  it('ohne Tage und ohne Kinder: nichts', () => {
    expect(rechne({ tage: [], kinder: [kind('a', 'Anton')], zugehoerigkeiten: [zug('a', 'g1')] })).toEqual([])
    expect(rechne({})).toEqual([])
  })
})

describe('§326 Der Monat', () => {
  it('istMonat: „JJJJ-MM", und den Monat gibt es', () => {
    expect(['2026-01', '2026-12', '1999-09'].map(istMonat)).toEqual([true, true, true])
    expect(['2026-00', '2026-13', '2026-1', '26-01', '2026-12-01', 'Dezember', '', null, undefined, 202612].map(istMonat))
      .toEqual([false, false, false, false, false, false, false, false, false, false])
  })

  it('ein vergangener Monat: vom Ersten bis zum Letzten', () => {
    const t = monatstage('2026-11', '2026-12-08', '2021-01-01')
    expect(t).toHaveLength(30)
    expect([t[0], t[29]]).toEqual(['2026-11-01', '2026-11-30'])
  })

  it('der laufende Monat: bis heute, nicht weiter', () => {
    const t = monatstage('2026-12', '2026-12-08', '2021-01-01')
    expect(t).toEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08'])
  })

  it('der Februar hat 28 Tage — im Schaltjahr 29', () => {
    expect(monatstage('2026-02', '2026-12-08', '2021-01-01')).toHaveLength(28)
    expect(monatstage('2028-02', '2028-12-08', '2021-01-01')).toHaveLength(29)
  })

  it('der Monat, in dem die Aufbewahrungsfrist endet: erst ab dem frühesten Tag', () => {
    expect(monatstage('2021-01', '2026-12-08', '2021-01-01')).toHaveLength(31)
    const t = monatstage('2021-01', '2026-12-08', '2021-01-20')
    expect([t[0], t.length]).toEqual(['2021-01-20', 12])
  })

  it('GEGENPROBE: ein Monat ganz vor dem frühesten Tag oder ganz nach heute ist leer', () => {
    expect(monatstage('2020-12', '2026-12-08', '2021-01-01')).toEqual([])
    expect(monatstage('2027-01', '2026-12-08', '2021-01-01')).toEqual([])
  })

  it('am Ersten eines Monats hat der laufende Monat einen Tag', () => {
    expect(monatstage('2026-12', '2026-12-01', '2021-01-01')).toEqual(['2026-12-01'])
  })

  it('monatPlus rechnet über den Jahreswechsel', () => {
    expect(monatPlus('2026-12', 1)).toBe('2027-01')
    expect(monatPlus('2027-01', -1)).toBe('2026-12')
    expect(monatPlus('2026-06', 0)).toBe('2026-06')
    expect(monatPlus('2026-03', -14)).toBe('2025-01')
  })
})

describe('§326 ueberschneidung — passt ein nachgetragener Aufenthalt neben die anderen des Tages?', () => {
  const ANDERE = [{ kommen: '08:00', gehen: '12:00' }, { kommen: '13:00', gehen: '15:00' }]

  it('überschneidet sich: mittendrin, über den Anfang, über das Ende, um einen herum', () => {
    expect(ueberschneidung(ANDERE, '09:00', '10:00')).toEqual(ANDERE[0])
    expect(ueberschneidung(ANDERE, '07:00', '08:01')).toEqual(ANDERE[0])
    expect(ueberschneidung(ANDERE, '11:59', '12:30')).toEqual(ANDERE[0])
    expect(ueberschneidung(ANDERE, '12:30', '16:00')).toEqual(ANDERE[1])
  })

  it('nennt den ERSTEN der Liste, mit dem es sich überschneidet', () => {
    expect(ueberschneidung(ANDERE, '11:00', '13:30')).toEqual(ANDERE[0])
  })

  it('GEGENPROBE: Genau anschließend ist keine Überschneidung — davor, in der Lücke, danach', () => {
    expect(ueberschneidung(ANDERE, '07:00', '08:00')).toBeNull()
    expect(ueberschneidung(ANDERE, '12:00', '13:00')).toBeNull()
    expect(ueberschneidung(ANDERE, '15:00', '16:00')).toBeNull()
  })

  it('ein offener Aufenthalt reicht bis zum Ende des Tages', () => {
    const OFFEN = [{ kommen: '08:30', gehen: null }]
    expect(ueberschneidung(OFFEN, '16:00', '17:00')).toEqual(OFFEN[0])
    expect(ueberschneidung(OFFEN, '23:00', '23:59')).toEqual(OFFEN[0])
    expect(ueberschneidung(OFFEN, '07:00', '08:30')).toBeNull()
  })

  it('ist der NEUE offen, reicht er bis zum Ende des Tages', () => {
    expect(ueberschneidung(ANDERE, '06:00', null)).toEqual(ANDERE[0])
    expect(ueberschneidung(ANDERE, '15:00', null)).toBeNull()
  })

  it('ohne andere Aufenthalte überschneidet sich nichts', () => {
    expect(ueberschneidung([], '08:00', '16:00')).toBeNull()
  })
})
