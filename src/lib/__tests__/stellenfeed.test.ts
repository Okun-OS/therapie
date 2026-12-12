/**
 * §295 Der Stellenfeed für die Börsen.
 *
 * Jede Prüfung richtet ihren Ausgangszustand selbst ein, und zu jeder
 * Fähigkeit steht die Gegenprobe daneben. Bei einem Feed ist das besonders
 * wichtig: Was fehlt, fällt niemandem auf — die Börse zeigt die Anzeige
 * einfach ohne Gehalt an, und man hält es für normal.
 */

import { describe, it, expect } from 'vitest'
import {
  xmlSicher, cdata, alsFeedDatum, vertragsart, startText,
  jobBlock, stellenFeedXml, type FeedStelle, type FeedBetrieb,
} from '../stellenfeed'

const BETRIEB: FeedBetrieb = {
  name: 'Reha-Zentrum Köln GmbH',
  strasse: 'Bonner Straße 212',
  plz: '50968',
  ort: 'Köln',
}

function stelle(ueber: Partial<FeedStelle> = {}): FeedStelle {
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
    beschreibung: 'Wir suchen eine Pflegefachkraft.',
    aufgaben: ['Grundpflege'],
    profil: ['Examen'],
    wirBieten: ['Dienstplan vier Wochen im Voraus'],
    verguetungVon: 3400,
    verguetungBis: 3900,
    verguetungZeit: 'monat',
    veroeffentlichtAm: new Date('2026-11-20T08:30:00Z'),
    ...ueber,
  }
}

describe('xmlSicher', () => {
  it('entschärft die fünf Zeichen, die XML zerlegen', () => {
    expect(xmlSicher('a & b < c > d "e"'))
      .toBe('a &amp; b &lt; c &gt; d &quot;e&quot;')
  })

  it('das kaufmännische Und zuerst — sonst wird aus &lt; ein &amp;lt;', () => {
    // Die Reihenfolge ist der ganze Trick: Wird `<` vor `&` ersetzt,
    // trifft die &-Regel danach das eben erzeugte `&lt;` noch einmal.
    expect(xmlSicher('<')).toBe('&lt;')
    expect(xmlSicher('&lt;')).toBe('&amp;lt;')
  })
})

describe('cdata', () => {
  it('legt Text in einen CDATA-Abschnitt', () => {
    expect(cdata('Hallo')).toBe('<![CDATA[Hallo]]>')
  })

  it('lässt Sonderzeichen in Ruhe — dafür ist CDATA da', () => {
    expect(cdata('Pflege & Betreuung <stark>')).toContain('Pflege & Betreuung <stark>')
  })

  it('DER WICHTIGE FALL: ]]> im Text beendet den Abschnitt nicht', () => {
    /*
     * Stünde `]]>` unverändert im Text, endete der CDATA-Abschnitt mitten
     * in der Anzeige — und alles danach wäre für den Leser Markup. Aus
     * einer Anzeige würde ein kaputter Feed, und zwar für ALLE Anzeigen
     * dahinter.
     */
    const roh = 'Vorher ]]> Nachher'
    const raus = cdata(roh)
    expect(raus.startsWith('<![CDATA[')).toBe(true)
    expect(raus.endsWith(']]>')).toBe(true)
    // Zusammengesetzt steht wieder genau der Originaltext da.
    const inhalt = raus.split(/<!\[CDATA\[|]]>/).join('')
    expect(inhalt).toBe(roh)
  })
})

describe('alsFeedDatum', () => {
  it('schreibt Datum und Uhrzeit mit Leerzeichen statt T', () => {
    expect(alsFeedDatum(new Date('2026-11-20T08:30:00Z'))).toBe('2026-11-20 08:30:00')
  })

  it('nimmt auch eine Zeichenkette', () => {
    expect(alsFeedDatum('2026-11-20T08:30:00Z')).toBe('2026-11-20 08:30:00')
  })

  it('GEGENPROBE: ein unlesbares Datum ergibt kein „Invalid Date" im Feed', () => {
    // Ein `Invalid Date` im XML lässt die Börse die ganze Anzeige verwerfen,
    // und zwar stillschweigend. Lieber das heutige Datum als Unsinn.
    const raus = alsFeedDatum('irgendwann')
    expect(raus).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
  })

  it('ohne Angabe steht das heutige Datum da', () => {
    expect(alsFeedDatum(null)).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
  })
})

describe('vertragsart', () => {
  it('unbefristet', () => {
    expect(vertragsart({ befristung: 'unbefristet', befristetBis: null }))
      .toBe('unbefristet')
  })

  it('befristet MIT Enddatum — die Frage, die ein Bewerber stellt', () => {
    expect(vertragsart({ befristung: 'befristet', befristetBis: '2030-08-31' }))
      .toBe('befristet bis 31.8.2030')
  })

  it('befristet ohne Enddatum bleibt „befristet" und erfindet keines', () => {
    expect(vertragsart({ befristung: 'befristet', befristetBis: null }))
      .toBe('befristet')
  })
})

describe('startText', () => {
  it('ein Datum wird deutsch geschrieben', () => {
    expect(startText('2027-02-01')).toBe('1.2.2027')
  })

  it('leer heißt „ab sofort" — so steht es am Datenmodell', () => {
    // Ein leeres Element wäre für die Börse keine Angabe, und die Anzeige
    // sähe unfertig aus.
    expect(startText(null)).toBe('ab sofort')
    expect(startText('')).toBe('ab sofort')
  })

  it('GEGENPROBE: was kein Datum ist, geht unverändert durch', () => {
    expect(startText('nach Absprache')).toBe('nach Absprache')
  })
})

describe('jobBlock', () => {
  const block = jobBlock(stelle(), BETRIEB, 'https://example.org/karriere/x/pflegefachkraft')

  it('trägt Titel, Kennung und Adresse der Anzeige', () => {
    expect(block).toContain('<title><![CDATA[Pflegefachkraft (m/w/d)]]></title>')
    expect(block).toContain('<referencenumber>stelle-1</referencenumber>')
    expect(block).toContain('<url><![CDATA[https://example.org/karriere/x/pflegefachkraft]]></url>')
  })

  /*
   * §295 Die sechs Angaben, die vorher fehlten. Jede einzeln, damit beim
   * nächsten Umbau auffällt, welche verschwunden ist.
   */
  it('trägt das GEHALT', () => {
    expect(block).toContain('<salary><![CDATA[3.400 – 3.900 € pro Monat]]></salary>')
  })

  it('trägt die WOCHENSTUNDEN', () => {
    expect(block).toContain('<hoursperweek>30</hoursperweek>')
  })

  it('trägt die VERTRAGSART', () => {
    expect(block).toContain('<contracttype><![CDATA[unbefristet]]></contracttype>')
  })

  it('trägt den BEGINN', () => {
    expect(block).toContain('<startdate><![CDATA[1.2.2027]]></startdate>')
  })

  it('trägt die STRASSE des Betriebs', () => {
    expect(block).toContain('<street><![CDATA[Bonner Straße 212]]></street>')
  })

  it('trägt die Beschäftigungsart ZWEIMAL — deutsch und maschinenlesbar', () => {
    // Eines von beidem wegzulassen hieße, sich für eine Seite zu
    // entscheiden, ohne zu wissen, welche die Börse liest.
    expect(block).toContain('<jobtype><![CDATA[Teilzeit]]></jobtype>')
    expect(block).toContain('<employmenttype>PART_TIME</employmenttype>')
  })

  it('der Fließtext enthält Aufgaben, Profil und Angebot', () => {
    expect(block).toContain('Grundpflege')
    expect(block).toContain('Examen')
    expect(block).toContain('Dienstplan vier Wochen im Voraus')
  })

  /*
   * §295 WAS BEWUSST NICHT DRINSTEHT. Ohne diese Gegenproben wäre es eine
   * Frage der Zeit, bis jemand „der Vollständigkeit halber" den
   * Ansprechpartner mitschickt.
   */
  it('GEGENPROBE: kein Ansprechpartner und keine Kontakt-E-Mail im Feed', () => {
    const mitKontakt = jobBlock(
      { ...stelle(), ...{ kontaktName: 'Frau Meyer', kontaktEmail: 'f.meyer@example.org' } } as FeedStelle,
      BETRIEB, 'https://example.org/x')
    expect(mitKontakt).not.toContain('Meyer')
    expect(mitKontakt).not.toContain('@example.org')
  })

  it('GEGENPROBE: kein Ablaufdatum aus der Befristung', () => {
    // Eine Ausbildung bis 2030 stünde sonst bis 2030 online.
    const azubi = jobBlock(
      stelle({ befristung: 'befristet', befristetBis: '2030-08-31', umfang: 'ausbildung' }),
      BETRIEB, 'https://example.org/x')
    expect(azubi).not.toContain('<expirationdate>')
    // Als VERTRAGSART steht das Datum sehr wohl da — das ist die Angabe,
    // die der Bewerber braucht.
    expect(azubi).toContain('<contracttype><![CDATA[befristet bis 31.8.2030]]></contracttype>')
  })

  it('eine AUSBILDUNG ist kein Praktikum', () => {
    /*
     * §295 Google kennt acht Werte für `employmentType`, und keiner davon
     * heißt „Ausbildung" (nachgelesen am 29.11.2026). Hier stand INTERN —
     * also „internship position". Eine dreijährige, vergütete duale
     * Ausbildung landete damit in den Praktikumsfiltern. OTHER ist der
     * Auffangwert, den Google dafür ausdrücklich vorsieht.
     */
    const azubi = jobBlock(stelle({ umfang: 'ausbildung' }), BETRIEB, 'https://example.org/x')
    expect(azubi).toContain('<employmenttype>OTHER</employmenttype>')
    expect(azubi).not.toContain('INTERN')
    // GEGENPROBE: Ein Praktikum IST ein Praktikum — INTERN muss bleiben.
    const praktikum = jobBlock(stelle({ umfang: 'praktikum' }), BETRIEB, 'https://example.org/x')
    expect(praktikum).toContain('<employmenttype>INTERN</employmenttype>')
  })

  it('nur die acht von Google dokumentierten Werte kommen vor', () => {
    const ERLAUBT = ['FULL_TIME', 'PART_TIME', 'CONTRACTOR', 'TEMPORARY',
      'INTERN', 'VOLUNTEER', 'PER_DIEM', 'OTHER']
    for (const umfang of ['vollzeit', 'teilzeit', 'minijob', 'aushilfe', 'ausbildung', 'praktikum']) {
      const b = jobBlock(stelle({ umfang }), BETRIEB, 'https://example.org/x')
      const treffer = b.match(/<employmenttype>([^<]+)</)
      expect(treffer, `kein employmenttype für ${umfang}`).toBeTruthy()
      expect(ERLAUBT, `unbekannter Wert für ${umfang}`).toContain(treffer![1])
    }
  })

  it('ohne Gehalt steht kein leeres Gehalts-Element da', () => {
    // Ein leeres `<salary/>` liest sich bei manchen Börsen als „0 €".
    const ohne = jobBlock(
      stelle({ verguetungVon: null, verguetungBis: null }), BETRIEB, 'https://example.org/x')
    expect(ohne).not.toContain('<salary>')
  })

  it('ohne Wochenstunden steht kein leeres Element da', () => {
    const ohne = jobBlock(stelle({ stundenProWoche: null }), BETRIEB, 'https://example.org/x')
    expect(ohne).not.toContain('<hoursperweek>')
  })

  it('ohne Straße am Betrieb steht kein leeres Element da', () => {
    const ohne = jobBlock(stelle(), { ...BETRIEB, strasse: null }, 'https://example.org/x')
    expect(ohne).not.toContain('<street>')
  })

  it('fehlt der Ort an der Anzeige, kommt er vom Betrieb', () => {
    const ohne = jobBlock(
      stelle({ ort: null, plz: null }), BETRIEB, 'https://example.org/x')
    expect(ohne).toContain('<city><![CDATA[Köln]]></city>')
    expect(ohne).toContain('<postalcode><![CDATA[50968]]></postalcode>')
  })
})

describe('stellenFeedXml', () => {
  it('ein Feed ohne Anzeigen ist gültiges XML und keine Fehlermeldung', () => {
    // Ein Betrieb, der gerade nichts sucht, soll einen leeren Feed liefern.
    // Ein Fehler stattdessen würde die Börse den Feed abschalten lassen.
    const xml = stellenFeedXml([], BETRIEB, 'https://example.org', 'reha')
    expect(xml).toContain('<?xml version="1.0" encoding="utf-8"?>')
    expect(xml).toContain('<source>')
    expect(xml).toContain('</source>')
    expect(xml).not.toContain('<job>')
  })

  it('jede Anzeige bekommt einen eigenen Block', () => {
    const xml = stellenFeedXml(
      [stelle(), stelle({ id: 'stelle-2', slug: 'zweite', titel: 'Zweite' })],
      BETRIEB, 'https://example.org', 'reha')
    expect((xml.match(/<job>/g) ?? []).length).toBe(2)
    expect(xml).toContain('<referencenumber>stelle-1</referencenumber>')
    expect(xml).toContain('<referencenumber>stelle-2</referencenumber>')
  })

  it('die Adresse der Anzeige wird aus Basis, Kunde und Slug gebaut', () => {
    const xml = stellenFeedXml([stelle()], BETRIEB, 'https://okun-workforce.com', 'reha')
    expect(xml).toContain('https://okun-workforce.com/karriere/reha/pflegefachkraft')
    expect(xml).toContain(
      '<publisherurl><![CDATA[https://okun-workforce.com/karriere/reha]]></publisherurl>')
  })

  it('die Kennung im Feed ist unsere Stellen-Kennung — der Rückweg zu §292', () => {
    /*
     * Die Tracking-Schnittstelle der Börsen ordnet eine Anzeige über
     * `externalOrderNr` unserer Stelle zu. Trägt die Börse die Nummer aus
     * dem Feed dorthin durch, schließt sich der Kreis ohne Handarbeit.
     * Würde hier der Slug oder ein laufender Zähler stehen, ginge das nicht.
     */
    const xml = stellenFeedXml([stelle({ id: 'cmx-echte-kennung' })],
      BETRIEB, 'https://example.org', 'reha')
    expect(xml).toContain('<referencenumber>cmx-echte-kennung</referencenumber>')
  })

  it('ein Titel mit kaufmännischem Und zerlegt den Feed nicht', () => {
    const xml = stellenFeedXml(
      [stelle({ titel: 'Pflege & Betreuung <m/w/d>' })],
      BETRIEB, 'https://example.org', 'reha')
    // In CDATA bleibt der Text, wie er ist — und das XML bleibt heil.
    expect(xml).toContain('<![CDATA[Pflege & Betreuung <m/w/d>]]>')
    expect((xml.match(/<title>/g) ?? []).length).toBe(1)
  })
})
