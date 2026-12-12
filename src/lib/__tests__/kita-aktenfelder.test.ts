import { describe, it, expect } from 'vitest'
import { AKTENFELDER, feldPruefen, klingtBesonders, wertPruefen, wertText } from '@/lib/kita/aktenfelder'

const feld = (teil: Record<string, unknown> = {}) => ({ name: 'Schwimmerlaubnis', art: 'ja_nein', sichtbarFuer: 'gruppe', ...teil })

describe('§328 feldPruefen — ein Feld der Kinderakte anlegen', () => {
  it('ein einfaches Feld: Name, Art, wer es sieht', () => {
    expect(feldPruefen(feld(), [])).toEqual({
      ok: true,
      feld: { name: 'Schwimmerlaubnis', art: 'ja_nein', auswahl: [], sichtbarFuer: 'gruppe', besonders: false, grundlage: null, vorschrift: null },
    })
  })

  it('der Name wird geglättet — Leerzeichen vorn, hinten und doppelte dazwischen', () => {
    const p = feldPruefen(feld({ name: '  Fotos   erlaubt ' }), [])
    expect(p.ok && p.feld.name).toBe('Fotos erlaubt')
  })

  it('ohne Namen, mit einem zu kurzen oder zu langen: abgewiesen', () => {
    expect(feldPruefen(feld({ name: '' }), []).ok).toBe(false)
    expect(feldPruefen(feld({ name: ' K ' }), []).ok).toBe(false)
    expect(feldPruefen(feld({ name: 'x'.repeat(61) }), []).ok).toBe(false)
    expect(feldPruefen(feld({ name: 'x'.repeat(60) }), []).ok).toBe(true)
    expect(feldPruefen(feld({ name: 42 }), []).ok).toBe(false)
  })

  it('einen Namen gibt es je Träger einmal — gleich wie er geschrieben ist', () => {
    const p = feldPruefen(feld({ name: 'schwimmerlaubnis ' }), ['Krankenkasse', 'Schwimmerlaubnis'])
    expect(p).toMatchObject({ ok: false })
    if (!p.ok) expect(p.text).toMatch(/gibt es schon/)
  })

  it('GEGENPROBE: Ein anderer Name geht — auch wenn er den vorhandenen enthält', () => {
    expect(feldPruefen(feld({ name: 'Schwimmerlaubnis im Freibad' }), ['Schwimmerlaubnis']).ok).toBe(true)
  })

  it('die Art muss eine der vier sein, die Sichtbarkeit eine der zwei', () => {
    for (const art of ['text', 'ja_nein', 'datum']) expect(feldPruefen(feld({ art }), []).ok).toBe(true)
    expect(feldPruefen(feld({ art: 'zahl' }), []).ok).toBe(false)
    expect(feldPruefen(feld({ art: undefined }), []).ok).toBe(false)
    expect(feldPruefen(feld({ sichtbarFuer: 'leitung' }), []).ok).toBe(true)
    expect(feldPruefen(feld({ sichtbarFuer: 'alle' }), []).ok).toBe(false)
    expect(feldPruefen(feld({ sichtbarFuer: undefined }), []).ok).toBe(false)
  })

  it('ein Auswahlfeld braucht zwei bis zwölf verschiedene Möglichkeiten — geglättet, leere fallen weg', () => {
    const p = feldPruefen(feld({ name: 'Abholung', art: 'auswahl', auswahl: [' zu Fuß ', '', 'mit dem   Bus'] }), [])
    expect(p.ok && p.feld.auswahl).toEqual(['zu Fuß', 'mit dem Bus'])
    expect(feldPruefen(feld({ name: 'Abholung', art: 'auswahl', auswahl: ['nur eine'] }), []).ok).toBe(false)
    expect(feldPruefen(feld({ name: 'Abholung', art: 'auswahl' }), []).ok).toBe(false)
    expect(feldPruefen(feld({ name: 'Abholung', art: 'auswahl', auswahl: ['A', 'a'] }), []).ok).toBe(false)
    expect(feldPruefen(feld({ name: 'Abholung', art: 'auswahl', auswahl: Array.from({ length: 13 }, (_, i) => `M${i}`) }), []).ok).toBe(false)
    expect(feldPruefen(feld({ name: 'Abholung', art: 'auswahl', auswahl: Array.from({ length: 12 }, (_, i) => `M${i}`) }), []).ok).toBe(true)
    expect(feldPruefen(feld({ name: 'Abholung', art: 'auswahl', auswahl: ['kurz', 'x'.repeat(41)] }), []).ok).toBe(false)
  })

  it('bei einer anderen Art werden mitgeschickte Möglichkeiten nicht übernommen', () => {
    const p = feldPruefen(feld({ auswahl: ['A', 'B'] }), [])
    expect(p.ok && p.feld.auswahl).toEqual([])
  })
})

describe('§328 feldPruefen — besondere Angaben (Art. 9 DSGVO)', () => {
  it('ein Feld, das nach Gesundheit klingt und nicht als besonders angelegt wird, wird nachgefragt — nicht verboten', () => {
    const p = feldPruefen(feld({ name: 'Allergien', art: 'text' }), [])
    expect(p).toMatchObject({ ok: false, grund: 'besonders_fragen' })
    if (!p.ok) expect(p.text).toMatch(/„Allergien" klingt nach einer Angabe zur Gesundheit/)
    expect(feldPruefen(feld({ name: 'Allergien', art: 'text' }), [], true).ok).toBe(true)
  })

  it('GEGENPROBE: Ein Feld, das nicht danach klingt, wird nicht nachgefragt', () => {
    expect(feldPruefen(feld({ name: 'Krankenkasse', art: 'text' }), []).ok).toBe(true)   // das häufigste freie Feld — und keine Angabe zur Gesundheit
    expect(feldPruefen(feld({ name: 'Geschwisterkind' }), []).ok).toBe(true)
    expect(feldPruefen(feld({ name: 'Fotos erlaubt' }), []).ok).toBe(true)
  })

  it('besonders, mit Einwilligung: Das genügt als Grundlage — eine Vorschrift braucht es nicht', () => {
    const p = feldPruefen(feld({ name: 'Allergien', art: 'text', besonders: true, grundlage: 'einwilligung', vorschrift: 'wird nicht übernommen' }), [])
    expect(p.ok && p.feld).toMatchObject({ besonders: true, grundlage: 'einwilligung', vorschrift: null })
  })

  it('besonders, mit Gesetz: Die Vorschrift muss dastehen', () => {
    expect(feldPruefen(feld({ name: 'Masernschutz nachgewiesen', besonders: true, grundlage: 'gesetz' }), []).ok).toBe(false)
    expect(feldPruefen(feld({ name: 'Masernschutz nachgewiesen', besonders: true, grundlage: 'gesetz', vorschrift: '§ 20' }), []).ok).toBe(false)
    const p = feldPruefen(feld({ name: 'Masernschutz nachgewiesen', besonders: true, grundlage: 'gesetz', vorschrift: ' § 20 Abs. 9  IfSG ' }), [])
    expect(p.ok && p.feld).toMatchObject({ besonders: true, grundlage: 'gesetz', vorschrift: '§ 20 Abs. 9 IfSG' })
    expect(feldPruefen(feld({ name: 'Masernschutz', besonders: true, grundlage: 'gesetz', vorschrift: 'x'.repeat(201) }), []).ok).toBe(false)
  })

  it('besonders ohne Grundlage: abgewiesen — „berechtigtes Interesse" gibt es hier nicht', () => {
    expect(feldPruefen(feld({ name: 'Allergien', besonders: true }), []).ok).toBe(false)
    expect(feldPruefen(feld({ name: 'Allergien', besonders: true, grundlage: 'interesse' }), []).ok).toBe(false)
  })

  it('nicht besonders: Eine mitgeschickte Grundlage wird nicht übernommen', () => {
    const p = feldPruefen(feld({ grundlage: 'gesetz', vorschrift: '§ 1 Irgendwas' }), [])
    expect(p.ok && p.feld).toMatchObject({ besonders: false, grundlage: null, vorschrift: null })
  })

  it('wer „besonders" ankreuzt, wird nicht noch einmal gefragt', () => {
    expect(feldPruefen(feld({ name: 'Allergien', besonders: true, grundlage: 'einwilligung' }), []).ok).toBe(true)
  })
})

describe('§328 klingtBesonders', () => {
  it('schlägt an, wo das Wort beginnt', () => {
    expect(klingtBesonders('Allergien')).toBe('allergien')
    expect(klingtBesonders('Bekannte Allergien / Unverträglichkeiten')).toBe('allergien')
    expect(klingtBesonders('Masern-Impfung')).toBe('masern')
    expect(klingtBesonders('Impfstatus')).toBe('impfstatus')
    expect(klingtBesonders('Konfession')).toBe('konfession')
    expect(klingtBesonders('Chronische Krankheiten')).toBe('chronische')
    expect(klingtBesonders('Erkrankungen')).toBe('erkrankungen')
  })

  it('… und wo es endet: Im Deutschen steht das Wort, um das es geht, hinten', () => {
    expect(klingtBesonders('Nussallergie')).toBe('nussallergie')
    expect(klingtBesonders('Lebensmittelallergien')).toBe('lebensmittelallergien')
    expect(klingtBesonders('Schutzimpfungen')).toBe('schutzimpfungen')
    expect(klingtBesonders('Vorerkrankungen')).toBe('vorerkrankungen')
    expect(klingtBesonders('Dauermedikamente')).toBe('dauermedikamente')
    expect(klingtBesonders('Religionszugehörigkeit')).toBe('religionszugehörigkeit')
  })

  it('nicht bei dem, was keine besondere Angabe ist — auch nicht bei der Krankenkasse', () => {
    for (const name of ['Schwimmerlaubnis', 'Kinderarzt', 'Krankenkasse', 'Fotos erlaubt', 'Geschwisterkind', 'Sonnencreme erlaubt', 'Abholung', 'Hausschuhe']) {
      expect(klingtBesonders(name), name).toBeNull()
    }
  })

  /*
   * Jeder Stamm der Liste mit einem Wort, das NUR an ihm hängt. Die Gegenprobe (ein Stamm aus der Liste
   * genommen) fand „Herkunft" nicht: Die Tests darüber nannten sieben der dreiundzwanzig Stämme — die übrigen
   * hätte jemand streichen können, ohne dass es auffällt.
   */
  it('JEDER Stamm der Liste schlägt an — Gesundheit, Religion und Herkunft', () => {
    const jeStamm: [string, string][] = [
      ['Allergien', 'allergien'], ['Unverträglichkeiten', 'unverträglichkeiten'], ['Krankheiten', 'krankheiten'],
      ['Erkrankungen', 'erkrankungen'], ['Chronisches Leiden', 'chronisches'], ['Diagnosen', 'diagnosen'],
      ['Impfstatus', 'impfstatus'], ['Masernschutz', 'masernschutz'], ['Medikamente', 'medikamente'],
      ['Behinderung', 'behinderung'], ['Förderbedarf', 'förderbedarf'], ['Integrationsstatus', 'integrationsstatus'],
      ['Therapien', 'therapien'], ['Pflegegrad', 'pflegegrad'], ['Gesundheitliches', 'gesundheitliches'],
      ['Asthma', 'asthma'], ['Epilepsie', 'epilepsie'], ['Diabetes', 'diabetes'],
      ['Religion', 'religion'], ['Konfession', 'konfession'], ['Glaube', 'glaube'],
      ['Herkunftsland', 'herkunftsland'], ['Ethnie', 'ethnie'],
    ]
    expect(jeStamm.length).toBe(23)
    for (const [name, wort] of jeStamm) expect(klingtBesonders(name), name).toBe(wort)
  })

  it('Groß- und Kleinschreibung spielen keine Rolle — und Satzzeichen trennen Wörter', () => {
    expect(klingtBesonders('ALLERGIEN')).toBe('allergien')
    expect(klingtBesonders('Essen: Unverträglichkeiten?')).toBe('unverträglichkeiten')
    expect(klingtBesonders('Name der Kasse (keine Diagnose!)')).toBe('diagnose')
  })

  it('der Preis: Ein Wort, das einen Stamm nur ENTHÄLT, löst die Rückfrage auch aus — sie lässt sich übergehen', () => {
    expect(klingtBesonders('Schimpfwort der Woche')).toBe('schimpfwort')
    expect(feldPruefen({ name: 'Schimpfwort der Woche', art: 'text', sichtbarFuer: 'leitung' }, [], true).ok).toBe(true)
  })
})

describe('§328 wertPruefen — der Eintrag eines Kindes', () => {
  const HEUTE = '2026-12-08'
  const f = (teil: Partial<Parameters<typeof wertPruefen>[0]> = {}) =>
    ({ name: 'Feld', art: 'text' as const, auswahl: [], besonders: false, grundlage: null, ...teil })

  it('Text wird geglättet an den Rändern — und darf zweihundert Zeichen haben', () => {
    expect(wertPruefen(f(), '  AOK Nordost ', null, HEUTE)).toEqual({ ok: true, wert: 'AOK Nordost', einwilligungAm: null })
    expect(wertPruefen(f(), 'x'.repeat(200), null, HEUTE).ok).toBe(true)
    expect(wertPruefen(f(), 'x'.repeat(201), null, HEUTE).ok).toBe(false)
  })

  it('leer heißt: Der Eintrag geht — auch nur aus Leerzeichen', () => {
    for (const leer of [null, undefined, '', '   ']) {
      expect(wertPruefen(f(), leer, null, HEUTE)).toEqual({ ok: true, wert: null, einwilligungAm: null })
    }
  })

  /*
   * Bei JEDER Art. Die Gegenprobe (der leere Text ist kein „geht" mehr) fiel nicht auf: Der Test darüber prüft
   * nur ein Textfeld, und dort fängt das Glätten den leeren Text ohnehin ab. Bei „ja oder nein", einem Datum und
   * einer Auswahl wäre aus „nicht eingetragen" ein Fehler geworden — und mit ihm aus jedem Speichern der Akte,
   * denn das Formular schickt für jedes leere Feld den leeren Text.
   */
  it('… bei jeder Art: „nicht eingetragen" ist kein Fehler', () => {
    const arten = [f({ art: 'ja_nein' }), f({ art: 'datum' }), f({ art: 'auswahl', auswahl: ['zu Fuß', 'mit dem Bus'] }),
      f({ art: 'ja_nein', besonders: true, grundlage: 'einwilligung' })]
    for (const feld of arten) {
      for (const leer of [null, undefined, '']) {
        expect(wertPruefen(feld, leer, null, HEUTE), `${feld.art}: ${JSON.stringify(leer)}`).toEqual({ ok: true, wert: null, einwilligungAm: null })
      }
    }
  })

  it('ja oder nein — als Wort oder als Wahrheitswert; nichts anderes', () => {
    expect(wertPruefen(f({ art: 'ja_nein' }), true, null, HEUTE)).toMatchObject({ ok: true, wert: 'ja' })
    expect(wertPruefen(f({ art: 'ja_nein' }), 'nein', null, HEUTE)).toMatchObject({ ok: true, wert: 'nein' })
    expect(wertPruefen(f({ art: 'ja_nein' }), false, null, HEUTE)).toMatchObject({ ok: true, wert: 'nein' })
    expect(wertPruefen(f({ art: 'ja_nein' }), 'vielleicht', null, HEUTE).ok).toBe(false)
  })

  it('ein Datum muss eines sein', () => {
    expect(wertPruefen(f({ art: 'datum' }), '2026-02-28', null, HEUTE)).toMatchObject({ ok: true, wert: '2026-02-28' })
    expect(wertPruefen(f({ art: 'datum' }), '2026-02-30', null, HEUTE).ok).toBe(false)
    expect(wertPruefen(f({ art: 'datum' }), '28.02.2026', null, HEUTE).ok).toBe(false)
  })

  it('eine Auswahl muss eine der Möglichkeiten sein — genau so geschrieben', () => {
    const feld = f({ art: 'auswahl', auswahl: ['zu Fuß', 'mit dem Bus'] })
    expect(wertPruefen(feld, 'mit dem Bus', null, HEUTE)).toMatchObject({ ok: true, wert: 'mit dem Bus' })
    expect(wertPruefen(feld, 'mit dem Rad', null, HEUTE).ok).toBe(false)
    expect(wertPruefen(feld, 'Mit dem Bus', null, HEUTE).ok).toBe(false)
  })

  it('etwas, das kein Text ist, wird abgewiesen', () => {
    expect(wertPruefen(f(), 42, null, HEUTE).ok).toBe(false)
    expect(wertPruefen(f({ art: 'datum' }), { tag: 1 }, null, HEUTE).ok).toBe(false)
  })

  it('eine besondere Angabe mit Einwilligung braucht deren Tag — ohne ihn wird NICHTS gespeichert', () => {
    const feld = f({ name: 'Allergien', besonders: true, grundlage: 'einwilligung' })
    const ohne = wertPruefen(feld, 'Nüsse', null, HEUTE)
    expect(ohne).toMatchObject({ ok: false, grund: 'einwilligung_fehlt' })
    if (!ohne.ok) expect(ohne.text).toMatch(/Einwilligung der Sorgeberechtigten/)
    expect(wertPruefen(feld, 'Nüsse', '2026-09-01', HEUTE)).toEqual({ ok: true, wert: 'Nüsse', einwilligungAm: '2026-09-01' })
    expect(wertPruefen(feld, 'Nüsse', HEUTE, HEUTE).ok).toBe(true)
  })

  it('… und der Tag darf nicht in der Zukunft liegen und muss ein Datum sein', () => {
    const feld = f({ name: 'Allergien', besonders: true, grundlage: 'einwilligung' })
    expect(wertPruefen(feld, 'Nüsse', '2026-12-09', HEUTE).ok).toBe(false)
    expect(wertPruefen(feld, 'Nüsse', 'gestern', HEUTE).ok).toBe(false)
  })

  it('GEGENPROBE: Beruht die Angabe auf einem Gesetz oder ist sie nicht besonders, braucht es keinen Tag — ein mitgeschickter wird nicht gespeichert', () => {
    expect(wertPruefen(f({ besonders: true, grundlage: 'gesetz', art: 'ja_nein' }), 'ja', null, HEUTE)).toEqual({ ok: true, wert: 'ja', einwilligungAm: null })
    expect(wertPruefen(f(), 'AOK', '2026-09-01', HEUTE)).toEqual({ ok: true, wert: 'AOK', einwilligungAm: null })
  })

  it('wird der Eintrag geleert, geht auch der Tag der Einwilligung', () => {
    const feld = f({ name: 'Allergien', besonders: true, grundlage: 'einwilligung' })
    expect(wertPruefen(feld, '', '2026-09-01', HEUTE)).toEqual({ ok: true, wert: null, einwilligungAm: null })
  })
})

describe('§328 wertText und die Grenzen', () => {
  it('ein Datum steht als Tag da, alles andere, wie es ist', () => {
    expect(wertText('datum', '2026-09-01')).toBe('01.09.2026')
    expect(wertText('text', '2026-09-01')).toBe('2026-09-01')
    expect(wertText('ja_nein', 'ja')).toBe('ja')
  })

  it('fünfundzwanzig Felder je Träger', () => {
    expect(AKTENFELDER.hoechstens).toBe(25)
  })
})
