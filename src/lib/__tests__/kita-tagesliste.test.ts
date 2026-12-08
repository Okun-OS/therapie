/**
 * §301 Die Regeln der Tagesliste.
 *
 * Jede Regel mit ihrer Gegenprobe. Bei der Abholfrage sind die Gegenproben
 * der eigentliche Inhalt: „Darf abholen" ist leicht zu bauen — die Fälle, in
 * denen jemand NICHT abholen darf, sind das, worauf es ankommt.
 */

import { describe, it, expect } from 'vitest'
import {
  tagesstand, istUhrzeit, kommenPruefen, gehenPruefen, darfAbholen,
  vollmachtFehler, gruppeAm, betreuungAm, wochentagVon, heuteVereinbart, nurGemeldet,
  HOECHSTE_VOLLMACHT_TAGE, type KontaktKurz,
} from '../kita/tagesliste'

const TAG = '2026-12-07'

describe('tagesstand', () => {
  it('ein offener Aufenthalt heißt: da', () => {
    expect(tagesstand([{ kommen: '07:42', gehen: null }], [], TAG)).toBe('da')
  })

  it('gekommen und gegangen heißt: gegangen', () => {
    expect(tagesstand([{ kommen: '07:42', gehen: '15:10' }], [], TAG)).toBe('gegangen')
  })

  it('eine Abmeldung für heute heißt: abgemeldet', () => {
    expect(tagesstand([], [{ von: '2026-12-01', bis: '2026-12-12' }], TAG))
      .toBe('abgemeldet')
  })

  it('weder noch heißt: erwartet', () => {
    expect(tagesstand([], [], TAG)).toBe('erwartet')
  })

  it('die Abmeldung gilt an ihren Grenztagen', () => {
    expect(tagesstand([], [{ von: TAG, bis: TAG }], TAG)).toBe('abgemeldet')
  })

  it('GEGENPROBE: eine Abmeldung von gestern gilt heute nicht mehr', () => {
    expect(tagesstand([], [{ von: '2026-12-01', bis: '2026-12-06' }], TAG))
      .toBe('erwartet')
  })

  it('die Wirklichkeit schlägt die Meldung: abgemeldet, aber da', () => {
    // Für ein Kind, das in der Tür steht, trägt jemand die Aufsicht — egal,
    // was gemeldet wurde.
    expect(tagesstand(
      [{ kommen: '08:00', gehen: null }],
      [{ von: TAG, bis: TAG }], TAG,
    )).toBe('da')
  })

  it('mittags zum Arzt und wieder da: zwei Aufenthalte, Stand „da"', () => {
    expect(tagesstand([
      { kommen: '07:30', gehen: '11:00' },
      { kommen: '12:45', gehen: null },
    ], [], TAG)).toBe('da')
  })
})

describe('istUhrzeit', () => {
  it('nimmt HH:MM', () => {
    expect(istUhrzeit('07:42')).toBe(true)
    expect(istUhrzeit('00:00')).toBe(true)
    expect(istUhrzeit('23:59')).toBe(true)
  })

  it('GEGENPROBE: alles andere nicht', () => {
    for (const w of ['24:00', '7:42', '07:60', '0742', '', 'früh', null, 742]) {
      expect(istUhrzeit(w), String(w)).toBe(false)
    }
  })
})

describe('kommenPruefen', () => {
  it('ein Kind ohne Aufenthalt darf kommen', () => {
    expect(kommenPruefen([], '07:42')).toEqual({ ok: true })
  })

  it('zweimal Kommen ist einmal Kommen — und kein Fehler', () => {
    // Der Vater meldet an, die Fachkraft tippt zehn Sekunden später
    // ebenfalls. Dieselbe Tatsache, zweimal bemerkt.
    const p = kommenPruefen([{ kommen: '07:42', gehen: null }], '07:43')
    expect(p.ok).toBe(false)
    if (!p.ok) expect(p.schonSo).toBe(true)
  })

  it('nach dem Gehen darf es wiederkommen', () => {
    expect(kommenPruefen([{ kommen: '07:30', gehen: '11:00' }], '12:45'))
      .toEqual({ ok: true })
  })

  it('GEGENPROBE: das Wiederkommen kann nicht vor dem Gehen liegen', () => {
    const p = kommenPruefen([{ kommen: '07:30', gehen: '11:00' }], '10:00')
    expect(p.ok).toBe(false)
    if (!p.ok) expect(p.schonSo).toBe(false)
  })

  it('eine unlesbare Uhrzeit wird abgelehnt', () => {
    expect(kommenPruefen([], 'gleich').ok).toBe(false)
  })
})

describe('gehenPruefen', () => {
  it('ein anwesendes Kind darf gehen', () => {
    expect(gehenPruefen([{ kommen: '07:42', gehen: null }], '15:10'))
      .toEqual({ ok: true })
  })

  it('zweimal Gehen ist einmal Gehen', () => {
    const p = gehenPruefen([{ kommen: '07:42', gehen: '15:10' }], '15:11')
    expect(p.ok).toBe(false)
    if (!p.ok) expect(p.schonSo).toBe(true)
  })

  it('ein Kind, das nie kam, kann nicht gehen — und das ist ein echter Fehler', () => {
    const p = gehenPruefen([], '15:10')
    expect(p.ok).toBe(false)
    if (!p.ok) expect(p.schonSo).toBe(false)
  })

  it('GEGENPROBE: Gehen vor dem Kommen wird abgelehnt', () => {
    // Eine falsche Zeit in einem Dokument nach §47 SGB VIII ist schlimmer
    // als eine fehlende — sie sieht aus wie eine Angabe.
    const p = gehenPruefen([{ kommen: '07:42', gehen: null }], '07:00')
    expect(p.ok).toBe(false)
    if (!p.ok) expect(p.text).toContain('07:42')
  })

  it('Gehen zur selben Minute wie Kommen ist erlaubt', () => {
    // Vergessenes Turnzeug geholt und gleich wieder weg — kommt vor.
    expect(gehenPruefen([{ kommen: '07:42', gehen: null }], '07:42'))
      .toEqual({ ok: true })
  })
})

describe('darfAbholen', () => {
  const mutter: KontaktKurz = {
    sorgeberechtigt: true, abholberechtigt: true,
    abholenVon: null, abholenBis: null, status: 'bestaetigt',
  }
  const oma: KontaktKurz = {
    sorgeberechtigt: false, abholberechtigt: true,
    abholenVon: '2026-09-01', abholenBis: '2027-07-31', status: 'bestaetigt',
  }

  it('eine bestätigte Sorgeberechtigte darf — ohne Frist', () => {
    expect(darfAbholen(mutter, TAG)).toBe(true)
  })

  it('die Oma mit bestätigter, laufender Vollmacht darf', () => {
    expect(darfAbholen(oma, TAG)).toBe(true)
  })

  /*
   * Ab hier die Gegenproben — der eigentliche Inhalt dieser Funktion.
   */
  it('GEGENPROBE: ein nur GEMELDETER Kontakt darf nicht', () => {
    // Das Zwei-Augen-Prinzip: Eltern tragen ein, die Einrichtung bestätigt.
    // Wer die App eines Elternteils übernimmt und sich einträgt, bekommt
    // damit kein Kind mit.
    expect(darfAbholen({ ...oma, status: 'gemeldet' }, TAG)).toBe(false)
    expect(darfAbholen({ ...mutter, status: 'gemeldet' }, TAG)).toBe(false)
  })

  it('GEGENPROBE: ein WIDERRUFENER Kontakt darf nicht — auch kein Elternteil', () => {
    expect(darfAbholen({ ...oma, status: 'widerrufen' }, TAG)).toBe(false)
    expect(darfAbholen({ ...mutter, status: 'widerrufen' }, TAG)).toBe(false)
  })

  it('GEGENPROBE: nach Ablauf der Vollmacht nicht mehr', () => {
    expect(darfAbholen(oma, '2027-08-01')).toBe(false)
  })

  it('GEGENPROBE: vor Beginn der Vollmacht noch nicht', () => {
    expect(darfAbholen(oma, '2026-08-31')).toBe(false)
  })

  it('am ersten und am letzten Tag gilt sie', () => {
    expect(darfAbholen(oma, '2026-09-01')).toBe(true)
    expect(darfAbholen(oma, '2027-07-31')).toBe(true)
  })

  it('GEGENPROBE: ein Notfallkontakt ohne Abholrecht darf nicht', () => {
    expect(darfAbholen({
      sorgeberechtigt: false, abholberechtigt: false,
      abholenVon: null, abholenBis: null, status: 'bestaetigt',
    }, TAG)).toBe(false)
  })

  it('GEGENPROBE: eine Vollmacht ohne Ende gilt nicht', () => {
    // Kann durch die Eingabeprüfung nicht entstehen — aber wenn doch, dann
    // lieber niemand als für immer.
    expect(darfAbholen({ ...oma, abholenBis: null }, TAG)).toBe(false)
  })

  it('ein unbekannter Status zählt als nicht bestätigt', () => {
    expect(darfAbholen({ ...mutter, status: 'approved' }, TAG)).toBe(false)
  })
})

describe('vollmachtFehler', () => {
  it('eine Vollmacht für ein Betreuungsjahr ist in Ordnung', () => {
    expect(vollmachtFehler('2026-08-01', '2027-07-31')).toBeNull()
  })

  it('ein einzelner Tag ist in Ordnung — die Einzelvollmacht', () => {
    expect(vollmachtFehler(TAG, TAG)).toBeNull()
  })

  it('ohne Ende wird sie abgelehnt — auch die Dauervollmacht', () => {
    expect(vollmachtFehler('2026-08-01', null)).toMatch(/letzten Tag/)
  })

  it('ohne Anfang wird sie abgelehnt', () => {
    expect(vollmachtFehler(null, '2027-07-31')).toMatch(/ersten Tag/)
  })

  it('umgekehrt wird sie abgelehnt und nicht gedreht', () => {
    expect(vollmachtFehler('2027-07-31', '2026-08-01')).toMatch(/vor dem ersten/)
  })

  it('länger als ein Jahr wird abgelehnt', () => {
    expect(vollmachtFehler('2026-08-01', '2028-07-31')).toMatch(/höchstens ein Jahr/)
  })

  it('GEGENPROBE: genau die Obergrenze geht durch', () => {
    // 1.8.2026 bis 1.8.2027 sind 366 Tage.
    expect(HOECHSTE_VOLLMACHT_TAGE).toBe(366)
    expect(vollmachtFehler('2026-08-01', '2027-08-01')).toBeNull()
    expect(vollmachtFehler('2026-08-01', '2027-08-02')).not.toBeNull()
  })

  it('ein Datum, das es nicht gibt, wird abgelehnt', () => {
    expect(vollmachtFehler('2026-02-31', '2026-03-10')).toMatch(/kein gültiges Datum/)
  })
})

describe('gruppeAm', () => {
  const VERLAUF = [
    { unitId: 'krippe', von: '2025-08-01', bis: '2026-07-31' },
    { unitId: 'baeren', von: '2026-08-01', bis: null },
  ]

  it('findet die laufende Gruppe', () => {
    expect(gruppeAm(VERLAUF, TAG)).toBe('baeren')
  })

  it('findet für das Vorjahr die alte Gruppe', () => {
    // Die Anwesenheiten des Vorjahres bleiben bei der Gruppe von damals.
    expect(gruppeAm(VERLAUF, '2026-03-10')).toBe('krippe')
  })

  it('am Wechseltag gilt die neue', () => {
    expect(gruppeAm(VERLAUF, '2026-07-31')).toBe('krippe')
    expect(gruppeAm(VERLAUF, '2026-08-01')).toBe('baeren')
  })

  it('vor der Aufnahme gibt es keine Gruppe', () => {
    expect(gruppeAm(VERLAUF, '2025-07-31')).toBeNull()
  })

  it('überschneiden sich zwei, gilt die jüngere', () => {
    expect(gruppeAm([
      { unitId: 'alt', von: '2026-01-01', bis: null },
      { unitId: 'neu', von: '2026-09-01', bis: null },
    ], TAG)).toBe('neu')
  })
})

describe('betreuungAm', () => {
  const ZEITEN = [
    { wochentag: 1, von: '07:30', bis: '15:00' },
    { wochentag: 2, von: '07:30', bis: '15:00' },
    { wochentag: 5, von: '08:00', bis: '12:30' },
  ]

  it('der 7. Dezember 2026 ist ein Montag', () => {
    expect(wochentagVon(TAG)).toBe(1)
    expect(wochentagVon('2026-12-13')).toBe(7)
  })

  it('findet die Zeit des Wochentags', () => {
    expect(betreuungAm(ZEITEN, TAG)).toEqual({ von: '07:30', bis: '15:00' })
    expect(betreuungAm(ZEITEN, '2026-12-11')).toEqual({ von: '08:00', bis: '12:30' })
  })

  it('an einem Tag ohne Vereinbarung gibt es keine', () => {
    // Mittwoch — das Kind ist an diesem Tag nicht in der Einrichtung, und
    // es darf dann auch nicht als „nicht erschienen" gelten.
    expect(betreuungAm(ZEITEN, '2026-12-09')).toBeNull()
  })
})

describe('heuteVereinbart', () => {
  // 2026-12-07 ist ein Montag.
  const moBisMi = [
    { wochentag: 1, von: '08:00', bis: '14:00' },
    { wochentag: 2, von: '08:00', bis: '14:00' },
    { wochentag: 3, von: '08:00', bis: '16:00' },
  ]

  it('an einem vereinbarten Tag: ja', () => {
    expect(heuteVereinbart(moBisMi, '2026-12-07')).toBe(true)
  })

  it('GEGENPROBE: an einem Tag ohne Vereinbarung: nein', () => {
    // Donnerstag. Ein Kind, das donnerstags nie kommt, fehlt donnerstags nicht.
    expect(heuteVereinbart(moBisMi, '2026-12-10')).toBe(false)
  })

  it('ohne jede hinterlegte Zeit gilt jeder Tag', () => {
    // Die gefährliche Richtung wäre die andere: ein Kind, das fehlt und nach
    // dem niemand fragt, weil die Zeiten noch nicht eingetragen sind.
    expect(heuteVereinbart([], '2026-12-07')).toBe(true)
    expect(heuteVereinbart([], '2026-12-13')).toBe(true)
  })
})

describe('§306 Gemeldet ist nicht da', () => {
  const bestaetigt = new Date('2026-12-08T07:45:00Z')

  it('eine Meldung der Eltern ohne Bestätigung heißt: gemeldet', () => {
    expect(tagesstand([{ kommen: '07:42', gehen: null, bestaetigtAm: null }], [], TAG)).toBe('gemeldet')
  })

  it('GEGENPROBE: dieselbe Meldung, bestätigt, heißt: da', () => {
    expect(tagesstand([{ kommen: '07:42', gehen: null, bestaetigtAm: bestaetigt }], [], TAG)).toBe('da')
  })

  it('ein Aufenthalt ohne das Feld gilt als bestätigt — wie vor Stufe 2', () => {
    // Alles, was die Fachkraft selbst gebucht hat, und jede ältere Zeile.
    expect(tagesstand([{ kommen: '07:42', gehen: null }], [], TAG)).toBe('da')
    expect(nurGemeldet({ kommen: '07:42', gehen: null })).toBe(false)
  })

  it('eine Meldung schlägt die Abmeldung nicht zu „da", sondern zu „gemeldet"', () => {
    // Abgemeldet, und trotzdem melden die Eltern „ist da": Dann wartet eine
    // Bestätigung. Erst die Fachkraft macht daraus eine Anwesenheit.
    expect(tagesstand(
      [{ kommen: '07:42', gehen: null, bestaetigtAm: null }],
      [{ von: TAG, bis: TAG }], TAG)).toBe('gemeldet')
  })

  it('steht neben einer Meldung ein bestätigter Aufenthalt, ist das Kind da', () => {
    expect(tagesstand([
      { kommen: '07:42', gehen: null, bestaetigtAm: null },
      { kommen: '07:50', gehen: null, bestaetigtAm: bestaetigt },
    ], [], TAG)).toBe('da')
  })

  it('zweimal Melden ist einmal Melden', () => {
    const p = kommenPruefen([{ kommen: '07:42', gehen: null, bestaetigtAm: null }], '07:44')
    expect(p.ok).toBe(false)
    if (!p.ok) expect(p.schonSo).toBe(true)
  })
})

