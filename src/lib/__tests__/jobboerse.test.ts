import { describe, it, expect } from 'vitest'
import {
  BOERSEN, boerse, istBoersenId, kontenLesen, anzeigenLesen, zaehlerLesen,
  basisAdresse,
  gesamtzahl, naechsteSeite, anzeigenAdresse, kontenAdresse, fehlerText,
  stelleZuAnzeige, laeuftNoch, bewerbungsquote, vereinfacht,
  MAX_JE_SEITE, KEINE_ZAEHLER, ZAEHLER,
} from '../jobboerse'

/**
 * §292 Die Schnittstelle der drei Jobbörsen.
 *
 * Geprüft wird gegen die veröffentlichte Beschreibung (OpenAPI 3.1.0, „User
 * Portal" 1.0.0) — vor allem die Stellen, an denen sie eigenwillig ist:
 * `hydra:member` ist eine Liste von UMSCHLÄGEN und nicht die Liste der
 * Anzeigen, und die Zähler heißen mit Leerzeichen („Job View").
 *
 * Genau solche Stellen schreibt man beim ersten Lesen falsch ab, und
 * auffallen würde es erst an echten Daten — also beim Kunden.
 */

/** Eine Antwort, Feld für Feld so gebaut, wie die Beschreibung sie verlangt. */
const ANTWORT = {
  'hydra:member': [{
    amountOfJobs: 2,
    amountOfPages: 1,
    data: [
      {
        jobId: 'J-1', accountId: 'A-7', accountName: 'Beispielbetrieb',
        externalOrderNr: 'stelle-abc', jobTitle: 'Pflegefachkraft (m/w/d)',
        fromDate: '2026-11-01', toDate: '2026-12-01',
        displayLink: 'https://www.regio-jobanzeiger.de/job/J-1',
        company: 'Beispielbetrieb GmbH', location: 'Köln', hasAddons: true,
        trackingDataByPortal: {
          onlyPortal: {
            'Impressions': 1000, 'Job View': 120, 'Qualified Jobview': 40,
            'Application Action': 9, 'Job Apply Completed': 4,
          },
        },
      },
      {
        jobId: 'J-2', accountId: 'A-7', accountName: 'Beispielbetrieb',
        externalOrderNr: null, jobTitle: 'Pflegehilfskraft',
        fromDate: null, toDate: null, displayLink: null,
        company: 'Beispielbetrieb GmbH', location: 'Bonn', hasAddons: false,
        trackingDataByPortal: {
          onlyPortal: {
            'Impressions': 10, 'Job View': 1, 'Qualified Jobview': 0,
            'Application Action': 0, 'Job Apply Completed': 0,
          },
        },
      },
    ],
  }],
  'hydra:totalItems': 2,
  'hydra:view': {
    'hydra:first': '/job-ads-with-tracking?accountId=A-7&page=1',
    'hydra:last': '/job-ads-with-tracking?accountId=A-7&page=1',
    'hydra:previous': null,
    'hydra:next': null,
  },
}

describe('§292 Die Börsen', () => {
  it('es sind genau die drei aus dem Auftrag', () => {
    expect(BOERSEN.map(b => b.id).sort())
      .toEqual(['regio-jobanzeiger', 'stellenanzeigen', 'yourfirm'])
  })

  it('jede hat eine Adresse unter ihrer eigenen Domain', () => {
    for (const b of BOERSEN) {
      expect(b.basis, b.id).toMatch(/^https:\/\/www\.[a-z-]+\.de\/kundenportal\/api$/)
    }
  })

  /*
   * Die Adresse von Regio ist ABGELESEN, die beiden anderen sind nach dem
   * Muster gebildet — aus diesem Land antworten sie nicht. Das steht als
   * Merkmal am Datensatz, damit die Oberfläche es sagen kann und niemand es
   * für geprüft hält.
   */
  it('und sagt, ob ihre Adresse nachgelesen oder vermutet ist', () => {
    expect(boerse('regio-jobanzeiger')?.adresseGeprueft).toBe(true)
    expect(boerse('stellenanzeigen')?.adresseGeprueft).toBe(false)
    expect(boerse('yourfirm')?.adresseGeprueft).toBe(false)
  })

  it('eine unbekannte Kennung gibt es nicht', () => {
    expect(boerse('indeed')).toBeNull()
    expect(istBoersenId('indeed')).toBe(false)
    expect(istBoersenId('yourfirm')).toBe(true)
    expect(istBoersenId(null)).toBe(false)
  })
})

describe('§292 Konten lesen', () => {
  it('liest, was die Beschreibung verspricht', () => {
    expect(kontenLesen({ accounts: [{ identifier: 'A-7', display: 'Betrieb' }] }))
      .toEqual([{ identifier: 'A-7', display: 'Betrieb' }])
  })

  it('und stürzt an allem anderen nicht ab', () => {
    for (const unsinn of [null, undefined, {}, { accounts: 'nein' }, { accounts: [null] }]) {
      expect(kontenLesen(unsinn), JSON.stringify(unsinn)).toEqual([])
    }
  })

  it('ein Konto ohne Kennung ist keins', () => {
    expect(kontenLesen({ accounts: [{ display: 'ohne Kennung' }] })).toEqual([])
  })
})

describe('§292 Anzeigen lesen', () => {
  /*
   * DIE STELLE, AN DER MAN SICH VERTUT: `hydra:member` ist eine Liste von
   * Umschlägen. Wer sie für die Liste der Anzeigen hält, bekommt null
   * Anzeigen — und würde das für „keine Anzeigen geschaltet" halten.
   */
  it('holt die Anzeigen aus den Umschlägen heraus', () => {
    const a = anzeigenLesen(ANTWORT)
    expect(a).toHaveLength(2)
    expect(a[0].jobId).toBe('J-1')
    expect(a[1].jobId).toBe('J-2')
  })

  it('und überträgt jedes Feld der Beschreibung', () => {
    const [erste] = anzeigenLesen(ANTWORT)
    expect(erste).toMatchObject({
      jobId: 'J-1', accountId: 'A-7', accountName: 'Beispielbetrieb',
      externalOrderNr: 'stelle-abc', jobTitle: 'Pflegefachkraft (m/w/d)',
      fromDate: '2026-11-01', toDate: '2026-12-01',
      displayLink: 'https://www.regio-jobanzeiger.de/job/J-1',
      company: 'Beispielbetrieb GmbH', location: 'Köln', hasAddons: true,
    })
  })

  it('leere Angaben werden zu null und nicht zu „"', () => {
    const [, zweite] = anzeigenLesen(ANTWORT)
    expect(zweite.externalOrderNr).toBeNull()
    expect(zweite.fromDate).toBeNull()
    expect(zweite.displayLink).toBeNull()
    expect(zweite.hasAddons).toBe(false)
  })

  it('eine Anzeige ohne jobId wird übergangen', () => {
    const kaputt = { 'hydra:member': [{ data: [{ jobTitle: 'ohne Kennung' }] }] }
    expect(anzeigenLesen(kaputt)).toEqual([])
  })

  it('und an Unsinn stürzt nichts ab', () => {
    for (const unsinn of [null, undefined, {}, { 'hydra:member': 'nein' },
      { 'hydra:member': [{ data: 'nein' }] }]) {
      expect(anzeigenLesen(unsinn), JSON.stringify(unsinn)).toEqual([])
    }
  })

  it('die Gesamtzahl kommt aus hydra:totalItems', () => {
    expect(gesamtzahl(ANTWORT)).toBe(2)
    expect(gesamtzahl({})).toBe(0)
  })
})

describe('§292 Die Zähler', () => {
  it('heißen in der Antwort mit Leerzeichen', () => {
    // Wer `jobView` liest statt `'Job View'`, bekommt überall Nullen — und
    // eine Auswertung voller Nullen sieht aus wie „die Börse bringt nichts".
    expect(ZAEHLER).toContain('Job View')
    expect(ZAEHLER).toContain('Job Apply Completed')
  })

  it('werden vollständig übernommen', () => {
    expect(anzeigenLesen(ANTWORT)[0].zaehler).toEqual({
      eingeblendet: 1000, geoeffnet: 120, gelesen: 40, begonnen: 9, abgeschickt: 4,
    })
  })

  /*
   * `onlyPortal` heißt so, als könnte später etwas daneben stehen. Dann darf
   * nicht die Hälfte fehlen — summiert wird über alle Schlüssel.
   */
  it('mehrere Portale werden zusammengezählt', () => {
    expect(zaehlerLesen({
      onlyPortal: { 'Impressions': 100, 'Job View': 10, 'Qualified Jobview': 2, 'Application Action': 1, 'Job Apply Completed': 1 },
      partner: { 'Impressions': 50, 'Job View': 5, 'Qualified Jobview': 1, 'Application Action': 1, 'Job Apply Completed': 0 },
    })).toEqual({ eingeblendet: 150, geoeffnet: 15, gelesen: 3, begonnen: 2, abgeschickt: 1 })
  })

  it('und Fehlendes zählt als null', () => {
    expect(zaehlerLesen(undefined)).toEqual(KEINE_ZAEHLER)
    expect(zaehlerLesen({ onlyPortal: {} })).toEqual(KEINE_ZAEHLER)
    expect(zaehlerLesen({ onlyPortal: { 'Impressions': 'viele' } })).toEqual(KEINE_ZAEHLER)
  })
})

describe('§292 Blättern', () => {
  it('ohne nächste Seite ist Schluss', () => {
    expect(naechsteSeite(ANTWORT)).toBeNull()
    expect(naechsteSeite({})).toBeNull()
  })

  it('aus der Adresse wird nur die Seitenzahl gelesen', () => {
    expect(naechsteSeite({
      'hydra:view': { 'hydra:next': '/job-ads-with-tracking?accountId=A-7&page=3' },
    })).toBe(3)
  })

  /*
   * Und zwar NUR die Zahl. Eine Adresse aus einer fremden Antwort, die wir
   * danach mit unserem Schlüssel aufrufen, wäre eine Einladung, uns
   * woandershin zu schicken — die Zahl ist harmlos.
   */
  it('eine fremde Adresse wird nicht übernommen', () => {
    expect(naechsteSeite({
      'hydra:view': { 'hydra:next': 'https://boeser-server.example/abgreifen?page=2' },
    })).toBe(2)
    expect(naechsteSeite({ 'hydra:view': { 'hydra:next': 'https://boeser-server.example/' } }))
      .toBeNull()
  })

  it('Seite 1 ist keine nächste Seite', () => {
    expect(naechsteSeite({ 'hydra:view': { 'hydra:next': '?page=1' } })).toBeNull()
  })
})

describe('§292 Adressen bauen', () => {
  const b = boerse('regio-jobanzeiger')!

  it('die Konten-Adresse', () => {
    expect(kontenAdresse(b)).toBe('https://www.regio-jobanzeiger.de/kundenportal/api/accounts')
  })

  it('die Anzeigen-Adresse mit dem Pflichtfeld', () => {
    expect(anzeigenAdresse(b, { accountId: 'A-7' }))
      .toBe('https://www.regio-jobanzeiger.de/kundenportal/api/job-ads-with-tracking?accountId=A-7')
  })

  it('alle Filter der Beschreibung sind da', () => {
    const u = new URL(anzeigenAdresse(b, {
      accountId: 'A-7', page: 2, itemsPerPage: 50, jobTitle: 'Pflege',
      fromDate: '2026-01-01', toDate: '2026-12-31', company: 'Betrieb',
      location: 'Köln', jobId: 'J-1',
    }))
    expect(u.searchParams.get('page')).toBe('2')
    expect(u.searchParams.get('itemsPerPage')).toBe('50')
    expect(u.searchParams.get('jobTitle')).toBe('Pflege')
    expect(u.searchParams.get('fromDate')).toBe('2026-01-01')
    expect(u.searchParams.get('toDate')).toBe('2026-12-31')
    expect(u.searchParams.get('company')).toBe('Betrieb')
    expect(u.searchParams.get('location')).toBe('Köln')
    expect(u.searchParams.get('jobId')).toBe('J-1')
  })

  it('mehrere Kennungen stehen als jobIds[] darin', () => {
    const u = anzeigenAdresse(b, { accountId: 'A-7', jobIds: ['J-1', 'J-2'] })
    expect(u).toContain('jobIds%5B%5D=J-1')
    expect(u).toContain('jobIds%5B%5D=J-2')
  })

  /* Die Beschreibung erlaubt höchstens 100 — mehr zu verlangen gibt 422. */
  it('mehr als hundert je Seite werden gekappt', () => {
    const u = new URL(anzeigenAdresse(b, { accountId: 'A-7', itemsPerPage: 500 }))
    expect(u.searchParams.get('itemsPerPage')).toBe(String(MAX_JE_SEITE))
    /*
     * Null ist keine Seitengröße, sondern eine fehlende Angabe — dann wird
     * der Wert WEGGELASSEN und der Anbieter entscheidet. Ihn auf 1 zu
     * klemmen hieße: eine Anfrage je Anzeige.
     */
    const klein = new URL(anzeigenAdresse(b, { accountId: 'A-7', itemsPerPage: 0 }))
    expect(klein.searchParams.has('itemsPerPage')).toBe(false)
  })

  it('und Sonderzeichen werden verpackt', () => {
    const u = anzeigenAdresse(b, { accountId: 'A/7 &x', location: 'Köln' })
    expect(u).toContain('accountId=A%2F7+%26x')
    expect(u).not.toContain('Köln')
  })
})

describe('§292 Fehler erklären', () => {
  it('401 nennt den Schlüssel und sagt, was zu tun ist', () => {
    const t = fehlerText(401, { message: 'Unauthenticated' }, 'Yourfirm')
    expect(t).toContain('Yourfirm')
    expect(t).toContain('Schlüssel')
    expect(t).toContain('Kundenportal')
    // Und NICHT das englische Rohwort.
    expect(t).not.toContain('Unauthenticated')
  })

  it('422 nennt die Felder, die abgelehnt wurden', () => {
    const t = fehlerText(422, {
      message: 'Validation error', errors: { accountId: ['Pflichtfeld'] },
    }, 'Regio-Jobanzeiger')
    expect(t).toContain('accountId')
    expect(t).toContain('Pflichtfeld')
  })

  it('500 sagt, dass es nicht an den eigenen Daten liegt', () => {
    expect(fehlerText(503, {}, 'stellenanzeigen.de')).toMatch(/nicht an den eigenen Daten/)
  })

  it('und alles andere bleibt verständlich', () => {
    expect(fehlerText(418, { message: 'Teapot' }, 'Yourfirm'))
      .toBe('Yourfirm: Unerwartete Antwort (418) — Teapot.')
  })
})

describe('§292 Die eigene Stelle dazu finden', () => {
  const stellen = [
    { id: 'stelle-abc', titel: 'Pflegefachkraft (m/w/d)', ort: 'Köln' },
    { id: 'stelle-def', titel: 'Pflegefachkraft (m/w/d)', ort: 'Bonn' },
    { id: 'stelle-ghi', titel: 'Koch', ort: null },
  ]

  it('die Bestellnummer gewinnt', () => {
    expect(stelleZuAnzeige(
      { externalOrderNr: 'stelle-def', jobTitle: 'Pflegefachkraft (m/w/d)', location: 'Köln' },
      stellen)).toBe('stelle-def')
  })

  it('sonst Titel UND Ort', () => {
    expect(stelleZuAnzeige(
      { externalOrderNr: null, jobTitle: 'pflegefachkraft (M/W/D)', location: ' köln ' },
      stellen)).toBe('stelle-abc')
  })

  /*
   * DER FALL, DER WEH TUT: Zwei Filialen suchen dieselbe Pflegefachkraft.
   * Eine Zuordnung allein über den Titel schriebe die Zahlen der einen der
   * anderen zu — und das sähe aus wie eine Antwort.
   */
  it('bei zwei gleichen Titeln an verschiedenen Orten wird nicht geraten', () => {
    expect(stelleZuAnzeige(
      { externalOrderNr: null, jobTitle: 'Pflegefachkraft (m/w/d)', location: 'Aachen' },
      stellen)).toBeNull()
  })

  it('und gar kein Treffer bleibt ohne Zuordnung', () => {
    expect(stelleZuAnzeige(
      { externalOrderNr: null, jobTitle: 'Hausmeister', location: 'Köln' }, stellen)).toBeNull()
    expect(stelleZuAnzeige(
      { externalOrderNr: 'gibt-es-nicht', jobTitle: 'Hausmeister', location: 'Köln' }, stellen))
      .toBeNull()
  })

  it('eine Stelle ohne Ort passt zu einer Anzeige ohne Ort', () => {
    expect(stelleZuAnzeige(
      { externalOrderNr: null, jobTitle: 'Koch', location: '' }, stellen)).toBe('stelle-ghi')
  })

  it('vereinfacht räumt Groß- und Leerzeichen weg', () => {
    expect(vereinfacht('  Pflegefachkraft   (M/W/D) ')).toBe('pflegefachkraft (m/w/d)')
  })
})

describe('§292 Läuft die Anzeige noch?', () => {
  const a = { fromDate: '2026-11-01', toDate: '2026-12-01' }

  it('mittendrin ja', () => {
    expect(laeuftNoch(a, '2026-11-15')).toBe(true)
  })

  it('am ersten und am letzten Tag auch', () => {
    expect(laeuftNoch(a, '2026-11-01')).toBe(true)
    // `toDate` ist der letzte Tag, nicht der erste danach.
    expect(laeuftNoch(a, '2026-12-01')).toBe(true)
  })

  it('davor und danach nicht', () => {
    expect(laeuftNoch(a, '2026-10-31')).toBe(false)
    expect(laeuftNoch(a, '2026-12-02')).toBe(false)
  })

  it('ohne jede Angabe lässt sich nichts behaupten', () => {
    expect(laeuftNoch({ fromDate: null, toDate: null }, '2026-11-15')).toBe(false)
  })

  it('und ein Zeitstempel wird auf den Tag gekürzt', () => {
    expect(laeuftNoch(
      { fromDate: '2026-11-01T08:00:00+01:00', toDate: '2026-12-01T23:59:59+01:00' },
      '2026-11-15')).toBe(true)
  })
})

describe('§292 Die Bewerbungsquote', () => {
  it('rechnet abgeschickte Bewerbungen je hundert Einblendungen', () => {
    expect(bewerbungsquote({ ...KEINE_ZAEHLER, eingeblendet: 1000, abgeschickt: 4 })).toBe(0.4)
  })

  /*
   * Ohne Einblendungen gibt es keine Quote — und schon gar keine unendliche.
   * Eine Anzeige, die niemand gesehen hat, ist nicht schlecht, sondern
   * ungemessen.
   */
  it('ohne Einblendungen ist sie null und nicht unendlich', () => {
    expect(bewerbungsquote({ ...KEINE_ZAEHLER, abgeschickt: 3 })).toBe(0)
    expect(Number.isFinite(bewerbungsquote({ ...KEINE_ZAEHLER, abgeschickt: 3 }))).toBe(true)
  })

  it('und wird auf zwei Stellen gerundet', () => {
    expect(bewerbungsquote({ ...KEINE_ZAEHLER, eingeblendet: 3, abgeschickt: 1 })).toBe(33.33)
  })
})

/**
 * §292 Die Umleitung für die Prüfung — und ihr Riegel.
 *
 * Der Riegel ist das ZIEL und nicht die Umgebung: Umgeleitet werden darf nur
 * auf den eigenen Rechner. Damit kann diese Einstellung einen
 * Zugangsschlüssel niemals an einen fremden Server schicken, gleich wer sie
 * setzt. Ein erster Entwurf prüfte stattdessen `NODE_ENV` — der griff
 * ausgerechnet unter `next start` nicht und schützte obendrein vor nichts.
 */
describe('§292 Die Umleitung auf den eigenen Rechner', () => {
  const b = boerse('yourfirm')!
  const name = 'JOBBOERSE_BASIS_YOURFIRM'
  const vorher = process.env[name]
  const danach = (wert?: string) => {
    if (wert === undefined) delete process.env[name]
    else process.env[name] = wert
  }

  it('ohne Angabe gilt die echte Adresse', () => {
    danach(undefined)
    expect(basisAdresse(b)).toBe('https://www.yourfirm.de/kundenportal/api')
    danach(vorher)
  })

  it('auf den eigenen Rechner wird umgeleitet', () => {
    for (const ziel of [
      'http://127.0.0.1:4599/kundenportal/api',
      'http://localhost:4599/kundenportal/api',
    ]) {
      danach(ziel)
      expect(basisAdresse(b), ziel).toBe(ziel)
    }
    danach(vorher)
  })

  /*
   * DER KERN: Auf einen fremden Server NICHT. Sonst ließe sich über eine
   * Umgebungsvariable der Zugangsschlüssel jedes Kunden abgreifen, ohne dass
   * an der Oberfläche etwas zu sehen wäre.
   */
  it('auf einen fremden Server nicht', () => {
    for (const ziel of [
      'https://boeser-server.example/kundenportal/api',
      'http://127.0.0.1.boeser-server.example/api',
      'http://10.0.0.5/api',
      'kein-url',
      '',
    ]) {
      danach(ziel)
      expect(basisAdresse(b), ziel).toBe('https://www.yourfirm.de/kundenportal/api')
    }
    danach(vorher)
  })

  it('und der abschließende Schrägstrich fällt weg', () => {
    danach('http://127.0.0.1:4599/kundenportal/api/')
    expect(basisAdresse(b)).toBe('http://127.0.0.1:4599/kundenportal/api')
    danach(vorher)
  })
})
