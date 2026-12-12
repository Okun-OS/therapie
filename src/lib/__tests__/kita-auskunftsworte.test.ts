import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { auskunftsfeld, auskunftsfeldBekannt, auskunftswert, inWorten } from '@/lib/kita/auskunftsworte'
import { ZUGRIFFSARTEN, zugriffFuerEltern, zugriffFuerLeitung, type Zugriffsart } from '@/lib/kita/zugriffsarten'

/*
 * §327 Die Felder, die die Auskunft je Abschnitt liefert — abgeschrieben aus
 * `AUSKUNFT_LESER` (`loeschkonzept.ts`). Die Systemprüfung
 * (`ai-kita-kinderakte.mjs`) liest dieselben Felder aus der wirklichen
 * Antwort und verlangt, dass es GENAU diese sind: Kommt dort eines dazu,
 * fällt es dort auf, und sein Name gehört hierher.
 */
const FELDER: Record<string, string[]> = {
  stammdaten: [
    'vorname', 'nachname', 'geburtsdatum', 'betreuungVon', 'betreuungBis', 'hinweis', 'angelegtAm',
    'gruppe', 'von', 'bis', 'wochentag', 'gueltigBis', 'betreuungszeiten',
  ],
  kontakte: [
    'name', 'verhaeltnis', 'telefon', 'sorgeberechtigt', 'abholberechtigt', 'notfallkontakt', 'abholenVon', 'abholenBis',
    'status', 'eingetragenAm', 'bestaetigtAm', 'widerrufenAm', 'elternzugang',
  ],
  anwesenheit: [
    'datum', 'gruppe', 'kommen', 'erfasstDurch', 'bestaetigt', 'bestaetigtAm', 'gehen', 'gehenErfasstDurch',
    'abholungGemeldetUm', 'abgeholtVon',
  ],
  abmeldungen: ['von', 'bis', 'grund', 'gemeldetAm'],
  zugriffe: ['art', 'am'],
  meldungen: ['datum', 'art', 'createdAt', 'elternBenachrichtigtAm', 'antwort', 'antwortAm'],
  // §328 — die Systemprüfung dazu ist `aj-kita-aktenfelder.mjs`.
  aktenfelder: ['angabe', 'eintrag', 'besondersGeschuetzt', 'grundlage', 'einwilligungAm', 'eingetragenAm'],
  // §375 — die Systemprüfung dazu ist `at-kita-eltern-push.mjs`.
  geraete: ['eingeschaltetAm'],
  // §390 — die Systemprüfung dazu ist `ax-kita-chip.mjs`.
  chip: ['nummerEndetAuf', 'ausgegebenAm'],
  // §394 — die Systemprüfung dazu ist `az-kita-vorfall.mjs`. Erst der Eintrag, dann der Nachtrag.
  vorfaelle: [
    'datum', 'um', 'ort', 'hergang', 'verletzung', 'ersteHilfe', 'hilfeUm', 'arzt', 'eingetragenAm', 'elternInformiertAm',
    'zumVorfallVom', 'nachtrag', 'nachgetragenAm',
    // §395 — von einem zurückgezogenen Eintrag: `datum`, `um`, `eingetragenAm` und dies.
    'zurueckgezogenAm',
  ],
}

/** Sieht ein Text aus wie ein Feldname aus der Datenbank? Kleinbuchstabe am Anfang, ein Höcker oder ein Unterstrich. */
const kennwort = (text: string) => /^[a-zäöü]/.test(text) || /[a-zäöü][A-ZÄÖÜ]/.test(text) || text.includes('_')

describe('§327 Die Auskunft nennt jedes Feld beim Namen', () => {
  it('jedes Feld jedes Abschnitts hat einen Namen — und keiner sieht aus wie ein Feld der Datenbank', () => {
    for (const [datenart, felder] of Object.entries(FELDER)) {
      for (const feld of felder) {
        expect(auskunftsfeldBekannt(datenart, feld), `${datenart}.${feld}`).toBe(true)
        expect(kennwort(auskunftsfeld(datenart, feld)), `${datenart}.${feld} → „${auskunftsfeld(datenart, feld)}"`).toBe(false)
      }
    }
  })

  it('GEGENPROBE: ein Feld, das niemand eingetragen hat, behält seinen Namen — und die Probe erkennt ihn als Kennwort', () => {
    expect(auskunftsfeldBekannt('stammdaten', 'neuesFeld')).toBe(false)
    expect(auskunftsfeld('stammdaten', 'neuesFeld')).toBe('neuesFeld')
    for (const roh of ['neuesFeld', 'createdAt', 'elternzugang', 'nicht_erschienen']) expect(kennwort(roh), roh).toBe(true)
    for (const gut of ['Eltern-Zugang', 'Festgestellt am', 'Von der Einrichtung bestätigt']) expect(kennwort(gut), gut).toBe(false)
  })

  it('dasselbe Feld heißt je Abschnitt, was es dort ist: „art" ist bei den Zugriffen kein „Art der Meldung"', () => {
    expect(auskunftsfeld('zugriffe', 'art')).toBe('Was geschah')
    expect(auskunftsfeld('meldungen', 'art')).toBe('Meldung')
    expect(auskunftsfeld('meldungen', 'createdAt')).toBe('Festgestellt am')
    expect(auskunftsfeld('meldungen', 'datum')).toBe('Tag')
    expect(auskunftsfeld('anwesenheit', 'datum')).toBe('Datum')
  })
})

describe('§327 Die Auskunft schreibt Werte in Worten', () => {
  it('ja und nein, ein Strich für nichts', () => {
    expect(auskunftswert('kontakte', 'sorgeberechtigt', true)).toBe('ja')
    expect(auskunftswert('kontakte', 'sorgeberechtigt', false)).toBe('nein')
    for (const leer of [null, undefined, '']) expect(auskunftswert('kontakte', 'telefon', leer)).toBe('—')
  })

  it('ein Tag steht als Tag, ein Wochentag beim Namen', () => {
    expect(auskunftswert('stammdaten', 'betreuungVon', '2026-08-01')).toBe('01.08.2026')
    expect(auskunftswert('stammdaten', 'wochentag', 1)).toBe('Montag')
    expect(auskunftswert('stammdaten', 'wochentag', 7)).toBe('Sonntag')
  })

  it('ein Zeitpunkt steht mit der Uhr des Betriebs da — gleich, ob er als Datum oder als Text ankommt', () => {
    // 13:05 Uhr Weltzeit im Dezember ist 14:05 Uhr in Berlin; im Juli sind es zwei Stunden.
    expect(auskunftswert('zugriffe', 'am', new Date('2026-12-08T13:05:00Z'))).toBe('08.12.2026, 14:05 Uhr')
    expect(auskunftswert('zugriffe', 'am', '2026-12-08T13:05:00.000Z')).toBe('08.12.2026, 14:05 Uhr')
    expect(auskunftswert('zugriffe', 'am', new Date('2026-07-08T13:05:00Z'))).toBe('08.07.2026, 15:05 Uhr')
    // Kurz vor Mitternacht Weltzeit ist in Berlin schon der nächste Tag.
    expect(auskunftswert('zugriffe', 'am', new Date('2026-12-08T23:30:00Z'))).toBe('09.12.2026, 00:30 Uhr')
  })

  it('wer gebucht hat, steht in Worten — auch der Nachtrag und der Chip', () => {
    expect(auskunftswert('anwesenheit', 'erfasstDurch', 'fachkraft')).toBe('die Einrichtung')
    expect(auskunftswert('anwesenheit', 'erfasstDurch', 'eltern')).toBe('Eltern')
    expect(auskunftswert('anwesenheit', 'erfasstDurch', 'tuer')).toBe('Eltern, am Türschild')
    expect(auskunftswert('anwesenheit', 'erfasstDurch', 'nachtrag')).toBe('die Einrichtung, nachgetragen')
    expect(auskunftswert('anwesenheit', 'gehenErfasstDurch', 'chip')).toBe('das Kind selbst, mit seinem Chip')
  })

  it('GEGENPROBE: „eltern" ist nur dort eine Quelle, wo nach der Quelle gefragt ist — ein Verhältnis bleibt, wie es eingetragen wurde', () => {
    expect(auskunftswert('kontakte', 'verhaeltnis', 'eltern')).toBe('eltern')
    expect(auskunftswert('kontakte', 'name', 'fachkraft')).toBe('fachkraft')
  })

  it('der Stand einer Eintragung und der Eltern-Zugang', () => {
    expect(auskunftswert('kontakte', 'status', 'gemeldet')).toBe('von den Eltern eingetragen, noch nicht bestätigt')
    expect(auskunftswert('kontakte', 'status', 'bestaetigt')).toBe('bestätigt')
    expect(auskunftswert('kontakte', 'status', 'widerrufen')).toBe('widerrufen')
    expect(auskunftswert('kontakte', 'elternzugang', 'eingeladen')).toBe('eingeladen, noch nicht angenommen')
  })

  it('die Meldung „nicht erschienen" und die Antwort der Eltern', () => {
    expect(auskunftswert('meldungen', 'art', 'nicht_erschienen')).toBe('Das Kind war zur erwarteten Zeit nicht da')
    expect(auskunftswert('meldungen', 'antwort', 'spaeter')).toBe('Das Kind kommt später')
    expect(auskunftswert('meldungen', 'antwort', 'abgemeldet')).toBe('Für den Tag abgemeldet')
  })

  it('GEGENPROBE: die Art einer MELDUNG wird nicht als Art eines Zugriffs gelesen — und umgekehrt', () => {
    expect(auskunftswert('zugriffe', 'art', 'nicht_erschienen')).toBe('nicht_erschienen')
    expect(auskunftswert('meldungen', 'art', 'kontakte')).toBe('kontakte')
  })

  it('eine ganze Zeile: Namen und Werte in der Reihenfolge der Zeile', () => {
    expect(inWorten('zugriffe', { art: 'verlauf', am: new Date('2026-12-08T13:05:00Z') })).toEqual([
      { name: 'Was geschah', wert: 'Die Anwesenheit Ihres Kindes wurde Tag für Tag angesehen' },
      { name: 'Zeitpunkt', wert: '08.12.2026, 14:05 Uhr' },
    ])
  })
})

describe('§328 Die weiteren Angaben in der Auskunft', () => {
  it('eine besondere Angabe: der Name des Feldes, der Eintrag, worauf sie beruht und wann eingewilligt wurde', () => {
    expect(inWorten('aktenfelder', {
      angabe: 'Allergien', eintrag: 'Nüsse', besondersGeschuetzt: true, grundlage: 'Einwilligung der Sorgeberechtigten',
      einwilligungAm: '2026-09-01', eingetragenAm: new Date('2026-12-08T13:05:00Z'),
    })).toEqual([
      { name: 'Angabe', wert: 'Allergien' }, { name: 'Eintrag', wert: 'Nüsse' },
      { name: 'Besonders geschützt (Art. 9 DSGVO)', wert: 'ja' }, { name: 'Beruht auf', wert: 'Einwilligung der Sorgeberechtigten' },
      { name: 'Einwilligung erteilt am', wert: '01.09.2026' }, { name: 'Eingetragen am', wert: '08.12.2026, 14:05 Uhr' },
    ])
  })

  it('eine gewöhnliche Angabe: Wo es keine Grundlage und keine Einwilligung gibt, steht ein Strich', () => {
    const zeile = inWorten('aktenfelder', { angabe: 'Krankenkasse', eintrag: 'AOK', besondersGeschuetzt: false, grundlage: null, einwilligungAm: null })
    expect(zeile.map(f => f.wert)).toEqual(['Krankenkasse', 'AOK', 'nein', '—', '—'])
  })

  it('GEGENPROBE: Ein Eintrag, der wie ein Kennwort aussieht, bleibt, was die Leitung geschrieben hat', () => {
    // „eltern" und „gemeldet" sind anderswo Kennwörter — hier sind es Worte der Einrichtung.
    expect(auskunftswert('aktenfelder', 'eintrag', 'eltern')).toBe('eltern')
    expect(auskunftswert('aktenfelder', 'eintrag', 'gemeldet')).toBe('gemeldet')
    expect(auskunftswert('aktenfelder', 'angabe', 'kontakte')).toBe('kontakte')
  })
})

describe('§327 Jede Art von Zugriff hat Worte — für die Leitung und für die Eltern', () => {
  const arten = Object.keys(ZUGRIFFSARTEN) as Zugriffsart[]

  it('keine Art steht als Kennwort da', () => {
    for (const art of arten) {
      expect(zugriffFuerLeitung(art), art).not.toBe(art)
      expect(zugriffFuerEltern(art), art).not.toBe(art)
      expect(zugriffFuerEltern(art).length, art).toBeGreaterThan(15)
      // In der Auskunft steht sie als Wert bei „Was geschah".
      expect(auskunftswert('zugriffe', 'art', art), art).toBe(zugriffFuerEltern(art))
    }
  })

  /*
   * §328 Unter „kontakte" wird festgehalten, wenn die Leitung die AKTE öffnet — und seit §328 kommen mit den
   * Kontakten die Angaben mit, die der Träger für die Gruppe freigegeben hat. Für die Leitung stand
   * „Kontakte eines Kindes geöffnet": zu wenig. Beide Texte nennen jetzt die Akte.
   */
  it('§328 wer die Akte oder die Kontakte öffnet, steht mit BEIDEM im Protokoll — für die Leitung wie für die Eltern', () => {
    expect(zugriffFuerLeitung('kontakte')).toBe('Akte oder Kontakte eines Kindes geöffnet')
    expect(zugriffFuerEltern('kontakte')).toBe('Die Akte oder die Kontakte Ihres Kindes wurden geöffnet')
  })

  it('eine unbekannte Art bleibt stehen, wie sie ist — lieber ein Kennwort als nichts', () => {
    expect(zugriffFuerLeitung('gibt_es_nicht')).toBe('gibt_es_nicht')
    expect(zugriffFuerEltern('gibt_es_nicht')).toBe('gibt_es_nicht')
  })

  it('jede Art, die irgendwo festgehalten wird, steht in der Tabelle — und jede aus der Tabelle wird irgendwo festgehalten', () => {
    const dateien: string[] = []
    const sammle = (ordner: string) => {
      for (const e of readdirSync(ordner, { withFileTypes: true })) {
        if (e.isDirectory()) sammle(join(ordner, e.name))
        else if (/\.tsx?$/.test(e.name)) dateien.push(join(ordner, e.name))
      }
    }
    sammle(join(process.cwd(), 'src/app/api/kita'))
    sammle(join(process.cwd(), 'src/lib/kita'))
    const verwendet = new Set<string>()
    for (const datei of dateien) {
      const text = readFileSync(datei, 'utf8')
      const aufrufe = Array.from(text.matchAll(/zugriffFesthalten\(\s*k,\s*([^,)]+(?:\?[^,)]+:[^,)]+)?)/g))
      for (const [, ausdruck] of aufrufe) {
        for (const [, art] of Array.from(ausdruck.matchAll(/'([a-z_]+)'/g))) verwendet.add(art)
      }
    }
    expect(Array.from(verwendet).sort()).toEqual([...arten].sort())
  })
})
