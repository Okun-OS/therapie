/**
 * §296 Der Befund zum Stellenfeed.
 *
 * Die wichtigste Eigenschaft dieser Datei ist eine TRENNUNG: Ein Hindernis
 * verhindert den Abruf, ein Hinweis nicht. Jede Prüfung unten hält fest, auf
 * welcher Seite dieser Linie etwas steht — denn wenn die Linie verrutscht,
 * meldet die Oberfläche „3 Probleme", wo zwei davon Geschmacksfragen sind,
 * und beim dritten Mal liest es niemand mehr.
 */

import { describe, it, expect } from 'vitest'
import {
  KURZE_BESCHREIBUNG, LANGER_TITEL,
  hindernisse, anzeigenhinweise, feedBefund, anschreiben,
} from '../feedpruefung'
import type { FeedStelle, FeedBetrieb } from '../stellenfeed'

const BETRIEB: FeedBetrieb = {
  name: 'Reha-Zentrum Köln GmbH',
  strasse: 'Bonner Straße 212',
  plz: '50968',
  ort: 'Köln',
}

/** Eine Anzeige, an der nichts zu beanstanden ist. */
function gute(ueber: Partial<FeedStelle> = {}): FeedStelle {
  return {
    id: 'stelle-1',
    titel: 'Pflegefachkraft (m/w/d)',
    slug: 'pflegefachkraft',
    ort: 'Köln',
    plz: '50968',
    umfang: 'teilzeit',
    stundenProWoche: 30,
    befristung: 'unbefristet',
    befristetBis: null,
    beginn: '2027-02-01',
    beschreibung: 'Wir suchen eine Pflegefachkraft für unsere Tagespflege in '
      + 'Köln-Bayenthal. Das Team besteht aus acht Personen, der Dienstplan '
      + 'steht vier Wochen im Voraus, und Wünsche werden vor der Planung '
      + 'entschieden statt hinterher.',
    aufgaben: ['Grund- und Behandlungspflege'],
    profil: ['Examen in der Pflege'],
    wirBieten: ['Zuschläge nach Tarif'],
    verguetungVon: 3400,
    verguetungBis: 3900,
    verguetungZeit: 'monat',
    veroeffentlichtAm: new Date('2026-11-20T08:30:00Z'),
    ...ueber,
  }
}

const FERTIG = { slug: 'reha', aktiv: true, impressum: 'Reha-Zentrum Köln GmbH, …' }

describe('hindernisse', () => {
  it('ist alles eingerichtet, steht nichts im Weg', () => {
    expect(hindernisse({ ...FERTIG, veroeffentlichte: 2 })).toEqual([])
  })

  it('ohne Adresse der Seite geht es nicht', () => {
    const h = hindernisse({ ...FERTIG, slug: null, veroeffentlichte: 2 })
    expect(h).toHaveLength(1)
    expect(h[0].was).toMatch(/keine Adresse/)
  })

  it('ohne Impressum geht es nicht — und §5 DDG steht dabei', () => {
    const h = hindernisse({ ...FERTIG, impressum: '', veroeffentlichte: 2 })
    expect(h).toHaveLength(1)
    expect(h[0].abhilfe).toContain('DDG')
  })

  it('eine ausgeschaltete Seite ist ein Hindernis', () => {
    const h = hindernisse({ ...FERTIG, aktiv: false, veroeffentlichte: 2 })
    expect(h).toHaveLength(1)
    expect(h[0].was).toMatch(/ausgeschaltet/)
  })

  it('keine veröffentlichte Anzeige ist ebenfalls ein Hindernis', () => {
    /*
     * Streng genommen wäre der Feed gültig — nur leer. Er steht trotzdem
     * hier: Eine Börse, die einen leeren Feed bekommt, meldet sich nicht,
     * sie wartet. Von außen sieht das aus wie „die Anbindung läuft noch".
     */
    const h = hindernisse({ ...FERTIG, veroeffentlichte: 0 })
    expect(h).toHaveLength(1)
    expect(h[0].was).toMatch(/veröffentlicht/)
  })

  it('mehrere Hindernisse werden alle genannt und nicht nur das erste', () => {
    // Sonst räumt jemand eines weg, drückt wieder und findet das nächste —
    // dreimal hintereinander.
    const h = hindernisse({ slug: null, aktiv: false, impressum: '', veroeffentlichte: 0 })
    expect(h).toHaveLength(4)
  })

  it('zu jedem Hindernis steht, was zu tun ist', () => {
    const h = hindernisse({ slug: null, aktiv: false, impressum: '', veroeffentlichte: 0 })
    for (const e of h) expect(e.abhilfe.length).toBeGreaterThan(20)
  })

  it('GEGENPROBE: Leerzeichen zählen nicht als Adresse oder Impressum', () => {
    const h = hindernisse({ slug: '   ', aktiv: true, impressum: '  ', veroeffentlichte: 1 })
    expect(h).toHaveLength(2)
  })
})

describe('anzeigenhinweise', () => {
  it('an einer vollständigen Anzeige ist nichts zu beanstanden', () => {
    expect(anzeigenhinweise(gute(), BETRIEB)).toEqual([])
  })

  it('fehlendes Gehalt wird genannt — mit dem Grund', () => {
    const h = anzeigenhinweise(gute({ verguetungVon: null, verguetungBis: null }), BETRIEB)
    expect(h).toHaveLength(1)
    expect(h[0]).toMatch(/seltener angeklickt/)
  })

  it('eine zu kurze Beschreibung wird genannt, mit ihrer Länge', () => {
    const h = anzeigenhinweise(gute({ beschreibung: 'Zu kurz.' }), BETRIEB)
    expect(h.some(x => x.includes('8 Zeichen'))).toBe(true)
  })

  it('GEGENPROBE: genau an der Grenze wird nicht gemeckert', () => {
    const h = anzeigenhinweise(
      gute({ beschreibung: 'x'.repeat(KURZE_BESCHREIBUNG) }), BETRIEB)
    expect(h.some(x => x.includes('sehr kurz'))).toBe(false)
    // Ein Zeichen darunter schon.
    const knapp = anzeigenhinweise(
      gute({ beschreibung: 'x'.repeat(KURZE_BESCHREIBUNG - 1) }), BETRIEB)
    expect(knapp.some(x => x.includes('sehr kurz'))).toBe(true)
  })

  it('leere Aufgaben UND leeres Profil werden genannt', () => {
    const h = anzeigenhinweise(gute({ aufgaben: [], profil: [] }), BETRIEB)
    expect(h.some(x => x.includes('Weder Aufgaben noch Anforderungen'))).toBe(true)
  })

  it('GEGENPROBE: eines von beiden reicht', () => {
    // Eine Anzeige mit Aufgaben, aber ohne Anforderungsliste, ist in Ordnung.
    const h = anzeigenhinweise(gute({ profil: [] }), BETRIEB)
    expect(h.some(x => x.includes('Weder Aufgaben'))).toBe(false)
  })

  it('fehlt der Ort überall, wird er genannt', () => {
    const h = anzeigenhinweise(gute({ ort: null }), { ...BETRIEB, ort: null })
    expect(h.some(x => x.includes('Kein Ort'))).toBe(true)
  })

  it('GEGENPROBE: fehlt er nur an der Anzeige, springt der Betrieb ein', () => {
    // Genau so baut `stellenfeed.ts` den Feed — der Befund muss dieselbe
    // Rechnung anstellen, sonst meldet er einen Mangel, den es nicht gibt.
    const h = anzeigenhinweise(gute({ ort: null, plz: null }), BETRIEB)
    expect(h.some(x => x.includes('Kein Ort'))).toBe(false)
    expect(h.some(x => x.includes('Postleitzahl'))).toBe(false)
  })

  it('ein überlanger Titel wird genannt', () => {
    const h = anzeigenhinweise(gute({ titel: 'A'.repeat(LANGER_TITEL + 1) }), BETRIEB)
    expect(h.some(x => x.includes('abgeschnitten'))).toBe(true)
  })

  it('GEGENPROBE: genau die Grenze ist noch in Ordnung', () => {
    const h = anzeigenhinweise(gute({ titel: 'A'.repeat(LANGER_TITEL) }), BETRIEB)
    expect(h.some(x => x.includes('abgeschnitten'))).toBe(false)
  })

  it('mehrere Mängel an einer Anzeige werden alle genannt', () => {
    const h = anzeigenhinweise(
      gute({ verguetungVon: null, beschreibung: 'kurz', aufgaben: [], profil: [] }),
      BETRIEB)
    expect(h.length).toBeGreaterThanOrEqual(3)
  })
})

describe('feedBefund', () => {
  it('alles in Ordnung: bereit, Anzahl stimmt, keine Hinweise', () => {
    const b = feedBefund(FERTIG, [gute(), gute({ id: 'stelle-2' })], BETRIEB)
    expect(b.bereit).toBe(true)
    expect(b.anzahl).toBe(2)
    expect(b.hinweise).toEqual([])
  })

  /*
   * §296 DIE ENTSCHEIDENDE TRENNUNG. Ohne diese beiden Prüfungen könnte
   * jemand „bereit" an die Hinweise koppeln, und dann hieße eine Anzeige
   * ohne Gehalt plötzlich „der Feed geht nicht raus".
   */
  it('ein Mangel an einer Anzeige macht den Feed NICHT unbereit', () => {
    const b = feedBefund(FERTIG, [gute({ verguetungVon: null })], BETRIEB)
    expect(b.bereit).toBe(true)
    expect(b.hinweise).toHaveLength(1)
  })

  it('ein Hindernis macht ihn unbereit, auch wenn die Anzeigen tadellos sind', () => {
    const b = feedBefund({ ...FERTIG, aktiv: false }, [gute()], BETRIEB)
    expect(b.bereit).toBe(false)
    expect(b.hinweise).toEqual([])
  })

  it('jeder Hinweis nennt die Anzeige, zu der er gehört', () => {
    // Sonst steht in der Maske „Kein Gehalt angegeben", und bei zwölf
    // Anzeigen weiß niemand, bei welcher.
    const b = feedBefund(FERTIG, [
      gute({ id: 'a', titel: 'Erste', verguetungVon: null }),
      gute({ id: 'b', titel: 'Zweite' }),
    ], BETRIEB)
    expect(b.hinweise).toHaveLength(1)
    expect(b.hinweise[0].stelleId).toBe('a')
    expect(b.hinweise[0].titel).toBe('Erste')
  })

  it('ohne Anzeigen ist er nicht bereit und hat keine Hinweise', () => {
    const b = feedBefund(FERTIG, [], BETRIEB)
    expect(b.bereit).toBe(false)
    expect(b.anzahl).toBe(0)
    expect(b.hinweise).toEqual([])
  })
})

describe('anschreiben', () => {
  const text = anschreiben('Reha-Zentrum Köln GmbH',
    'https://okun-workforce.com/karriere/reha/stellen.xml', 3)

  it('nennt Betrieb, Adresse und Anzahl', () => {
    expect(text).toContain('Reha-Zentrum Köln GmbH')
    expect(text).toContain('https://okun-workforce.com/karriere/reha/stellen.xml')
    expect(text).toContain('3 Anzeigen')
  })

  it('bei einer Anzeige steht die Einzahl', () => {
    expect(anschreiben('X', 'https://y/z.xml', 1)).toContain('1 Anzeige\n')
  })

  it('bittet darum, die Referenznummer zu übernehmen', () => {
    /*
     * Das ist der Satz, an dem die Zuordnung der Tracking-Daten aus §292
     * hängt. Fällt er beim nächsten Umformulieren heraus, trägt die Börse
     * keine Bestellnummer ein, und jede Anzeige muss von Hand zugeordnet
     * werden — oder gar nicht.
     */
    expect(text).toContain('referencenumber')
    expect(text).toMatch(/Bestellnummer/)
  })

  it('verspricht nichts, was wir nicht halten — es ist eine Bitte um Rückmeldung', () => {
    expect(text).toMatch(/Bitte prüfen Sie den Feed/)
  })
})
