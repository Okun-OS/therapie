import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  HINWEISARTEN, VERWAIST, istOhneAbrechnung, istBetriebssache, zurPerson, zumBetrieb, mitBetrag, bereinigen, gruppieren,
  hinweiseErsetzen, hinweiseLesen, type Hinweiszeile, type GespeicherterHinweis,
} from '../lohnhinweise'

/**
 * §338 Die Hinweise der Abrechnung — gespeichert, damit sie jemand lesen kann.
 *
 * Die Vorbereitung eines Monats gab Hinweise zurück, und die Seite zeigte sie nicht: nicht die Märzklausel, nicht
 * die gescheiterte Pfändung, seit §334 nicht die Jahresgrenze einer Einmalzahlung. Was hier geprüft wird, ist das
 * Stück dazwischen: welche Zeilen gespeichert werden, was ein Lauf ersetzt und was er stehen lässt, wer was sieht,
 * und wie die Seite sie ordnet. Dass sie dann wirklich DASTEHEN, prüft `pruefungen/browser/lohn-hinweise.mjs`.
 */

const anna = { id: 'e-anna', name: 'Anna Beispiel', locationId: 'ort-1' }
const bert = { id: 'e-bert', name: 'Bert Beispiel', locationId: 'ort-2' }
const g = (id: string, employeeId: string | null, art: string, text: string, erstelltAm = '2026-12-09T10:00:00.000Z', employeeName: string | null = null): GespeicherterHinweis =>
  ({ id, employeeId, employeeName: employeeName ?? (employeeId === anna.id ? anna.name : employeeId === bert.id ? bert.name : null), art, text, erstelltAm })

describe('Was für Hinweise es gibt', () => {
  it('neun Arten, jede mit einem Wort für die Seite', () => {
    // §342 Die neunte: „vonHand" — die Abrechnung stammt aus der Eingabe, nicht aus dem Lohnlauf.
    expect(Object.keys(HINWEISARTEN).sort()).toEqual(
      ['ausgeglichen', 'betrieb', 'hinweis', 'nichtBeschaeftigt', 'ohneFreigabe', 'unvollstaendig', 'veraltet', 'verschoben', 'vonHand'])
    for (const wort of Object.values(HINWEISARTEN)) expect(wort.length).toBeGreaterThan(5)
  })

  it('drei davon sagen, dass es KEINE Abrechnung gibt — die anderen sechs nicht', () => {
    expect(Object.keys(HINWEISARTEN).filter(istOhneAbrechnung).sort()).toEqual(['nichtBeschaeftigt', 'ohneFreigabe', 'unvollstaendig'])
    expect(istOhneAbrechnung('hinweis')).toBe(false)
    expect(istOhneAbrechnung('vonHand')).toBe(false)
    expect(istOhneAbrechnung('gibt-es-nicht')).toBe(false)
  })

  it('fehlende Umlagesätze betreffen den Betrieb — die Märzklausel betrifft eine Person', () => {
    expect(istBetriebssache('Für die Krankenkasse ist kein U1-Satz hinterlegt.')).toBe(true)
    expect(istBetriebssache('Für die Krankenkasse ist kein U2-Satz hinterlegt.')).toBe(true)
    expect(istBetriebssache('Die Insolvenzgeldumlage für 2031 ist nicht hinterlegt.')).toBe(true)
    expect(istBetriebssache('Einmalzahlung im ersten Quartal: Die Märzklausel (§23a Abs.4 SGB IV) kann sie dem Vorjahr zuordnen.')).toBe(false)
  })
})

describe('Eine Zeile', () => {
  it('zur Person: mit ihrem Namen und ihrem Standort — nach dem richtet sich, wer sie sehen darf', () => {
    expect(zurPerson(anna, 'hinweis', 'Teilmonat: gerechnet mit 15 von 30 SV-Tagen.')).toEqual({
      employeeId: 'e-anna', employeeName: 'Anna Beispiel', locationId: 'ort-1', art: 'hinweis', text: 'Teilmonat: gerechnet mit 15 von 30 SV-Tagen.',
    })
    expect(zurPerson({ id: 'e-ohne', name: 'Ohne Standort' }, 'unvollstaendig', 'Es fehlt: Steuerklasse.').locationId).toBeNull()
  })

  it('zum Betrieb: ohne Person und ohne Standort', () => {
    expect(zumBetrieb('Für die Krankenkasse ist kein U1-Satz hinterlegt.')).toEqual({
      employeeId: null, employeeName: null, locationId: null, art: 'betrieb', text: 'Für die Krankenkasse ist kein U1-Satz hinterlegt.',
    })
  })

  it('ein Betrag steht da wie überall auf der Seite: mit Vorzeichen, Tausenderpunkt und Komma', () => {
    expect(mitBetrag('Nachzahlung aus Oktober 2026', 12.34)).toBe('Nachzahlung aus Oktober 2026: +12,34 € netto')
    // Dort stand `toFixed(2)` mit getauschtem Punkt: „+1234,50 €".
    expect(mitBetrag('Nachzahlung aus Oktober 2026', 1234.5)).toBe('Nachzahlung aus Oktober 2026: +1.234,50 € netto')
    expect(mitBetrag('Rückforderung aus März 2026', -2050)).toBe('Rückforderung aus März 2026: −2.050,00 € netto')
  })
})

describe('Was gespeichert wird — `bereinigen`', () => {
  it('derselbe Satz zur selben Person steht einmal da; die Reihenfolge des Laufs bleibt', () => {
    const zeilen: Hinweiszeile[] = [
      zurPerson(anna, 'hinweis', 'Steuerklasse 6: volle Besteuerung ohne Freibeträge.'),
      zurPerson(anna, 'hinweis', 'Teilmonat: gerechnet mit 15 von 30 SV-Tagen.'),
      zurPerson(anna, 'hinweis', 'Steuerklasse 6: volle Besteuerung ohne Freibeträge.'),
    ]
    expect(bereinigen(zeilen).map(z => z.text)).toEqual([
      'Steuerklasse 6: volle Besteuerung ohne Freibeträge.', 'Teilmonat: gerechnet mit 15 von 30 SV-Tagen.',
    ])
  })

  it('GEGENPROBE: Derselbe Satz zu ZWEI Personen steht zweimal da, und derselbe Satz in zwei Arten auch', () => {
    const satz = 'Steuerklasse 6: volle Besteuerung ohne Freibeträge.'
    expect(bereinigen([zurPerson(anna, 'hinweis', satz), zurPerson(bert, 'hinweis', satz)])).toHaveLength(2)
    expect(bereinigen([zurPerson(anna, 'hinweis', satz), zurPerson(anna, 'veraltet', satz)])).toHaveLength(2)
    expect(bereinigen([zumBetrieb(satz), zurPerson(anna, 'hinweis', satz)])).toHaveLength(2)
  })

  it('ein leerer Text ist kein Hinweis; Leerraum am Rand fällt weg — und macht aus einem Satz nicht zwei', () => {
    const zeilen = bereinigen([
      zurPerson(anna, 'hinweis', ''), zurPerson(anna, 'hinweis', '   '),
      zurPerson(anna, 'hinweis', '  Teilmonat.  '), zurPerson(anna, 'hinweis', 'Teilmonat.'),
    ])
    expect(zeilen).toEqual([zurPerson(anna, 'hinweis', 'Teilmonat.')])
  })
})

describe('Wie die Seite sie ordnet — `gruppieren`', () => {
  const zeilen: GespeicherterHinweis[] = [
    g('1', null, 'betrieb', 'Für die Krankenkasse ist kein U1-Satz hinterlegt.'),
    g('2', 'e-anna', 'hinweis', 'Teilmonat: gerechnet mit 15 von 30 SV-Tagen.'),
    g('3', 'e-anna', 'veraltet', 'Die Steuermerkmale sind älter als drei Monate.', '2026-12-09T11:30:00.000Z'),
    g('4', 'e-bert', 'ohneFreigabe', 'Der Monatsabschluss ist nicht freigegeben.'),
    g('5', 'e-zoe', 'unvollstaendig', 'Es fehlt: Steuerklasse.', '2026-12-09T10:00:00.000Z', 'Zoe Beispiel'),
    g('6', 'e-cem', 'nichtBeschaeftigt', 'Vor dem Eintritt oder nach dem Austritt.', '2026-12-09T10:00:00.000Z', 'Cem Beispiel'),
  ]

  /** Die Gruppen „ohne Abrechnung", kurz: [Grund, [[Name, [Kennungen]], …]] */
  const kurz = (gr: ReturnType<typeof gruppieren>) =>
    gr.ohneAbrechnung.map(g => [g.art, g.personen.map(p => [p.name, p.hinweise.map(h => h.id)])])

  it('drei Orte: der Betrieb, wer keine Abrechnung hat, und die Hinweise an einer Abrechnung', () => {
    const gr = gruppieren(zeilen, ['e-anna'])
    expect(gr.betrieb.map(h => h.id)).toEqual(['1'])
    expect(gr.jeAbrechnung).toEqual({ 'e-anna': [zeilen[1], zeilen[2]] })
    expect(kurz(gr)).toEqual([
      ['ohneFreigabe', [['Bert Beispiel', ['4']]]],
      ['unvollstaendig', [['Zoe Beispiel', ['5']]]],
      ['nichtBeschaeftigt', [['Cem Beispiel', ['6']]]],
    ])
    expect(gr.personenOhneAbrechnung).toBe(3)
    expect(gr.anzahl).toBe(6)
  })

  it('wer keine Abrechnung hat, steht nach dem GRUND — „nicht freigegeben" zuerst —, und darin nach dem Namen; nicht in der Reihenfolge, in der die Zeilen kamen', () => {
    const mehr = [
      zeilen[5], zeilen[4],
      g('7', 'e-zoe2', 'ohneFreigabe', 'Der Monatsabschluss ist nicht freigegeben.', '2026-12-09T10:00:00.000Z', 'Zoe Zweite'),
      zeilen[3],
      g('8', 'e-adam', 'ohneFreigabe', 'Der Monatsabschluss ist nicht freigegeben.', '2026-12-09T10:00:00.000Z', 'Adam Erster'),
    ]
    const gr = gruppieren(mehr, [])
    expect(gr.ohneAbrechnung.map(g => g.art)).toEqual(['ohneFreigabe', 'unvollstaendig', 'nichtBeschaeftigt'])
    expect(gr.ohneAbrechnung[0].personen.map(p => p.name)).toEqual(['Adam Erster', 'Bert Beispiel', 'Zoe Zweite'])
    expect(gr.personenOhneAbrechnung).toBe(5)
  })

  it('wer unter ZWEI Gründen steht, zählt als ein Mensch — die Überschrift nennt Personen, nicht Zeilen', () => {
    const gr = gruppieren([zeilen[3], g('7', 'e-bert', 'unvollstaendig', 'Es fehlt: Bundesland.')], [])
    expect(gr.ohneAbrechnung.map(g => [g.art, g.personen.length])).toEqual([['ohneFreigabe', 1], ['unvollstaendig', 1]])
    expect(gr.personenOhneAbrechnung).toBe(1)
  })

  it('der Stand ist der jüngste Hinweis — und ohne Hinweise gibt es keinen', () => {
    expect(gruppieren(zeilen, ['e-anna']).stand).toBe('2026-12-09T11:30:00.000Z')
    expect(gruppieren([], ['e-anna'])).toEqual({ betrieb: [], ohneAbrechnung: [], personenOhneAbrechnung: 0, jeAbrechnung: {}, anzahl: 0, stand: null })
  })

  it('ein Hinweis zu einer Abrechnung, die die Seite NICHT zeigt, geht nicht verloren — er steht für sich, als letzter Grund', () => {
    // Annas Abrechnung ist nicht (mehr) in der Liste: Ihre beiden Hinweise haben keine Zeile, an der sie stehen könnten.
    const gr = gruppieren(zeilen, [])
    expect(gr.jeAbrechnung).toEqual({})
    expect(gr.ohneAbrechnung.map(g => g.art)).toEqual(['ohneFreigabe', 'unvollstaendig', 'nichtBeschaeftigt', VERWAIST])
    expect(gr.ohneAbrechnung[3].personen.map(p => [p.name, p.hinweise.map(h => h.id)])).toEqual([['Anna Beispiel', ['2', '3']]])
    // … und sie zählt nicht zu denen „ohne Abrechnung": Dass es keine gibt, hat zu ihr niemand gesagt.
    expect(gr.personenOhneAbrechnung).toBe(3)
    // Kein Hinweis fehlt: Betrieb und die Gründe zusammen sind alle sechs.
    expect(gr.betrieb.length + gr.ohneAbrechnung.reduce((s, grund) => s + grund.personen.reduce((n, p) => n + p.hinweise.length, 0), 0)).toBe(6)
  })

  it('„nicht abgerechnet" steht NIE an einer Abrechnung — auch wenn es zu der Person eine gibt', () => {
    // Bert hat eine Abrechnung (etwa von Hand gerechnet) UND den Vermerk „ohne Freigabe" aus dem Lauf.
    const gr = gruppieren(zeilen, ['e-anna', 'e-bert'])
    expect(gr.jeAbrechnung['e-bert']).toBeUndefined()
    expect(gr.ohneAbrechnung[0].personen.map(p => p.employeeId)).toEqual(['e-bert'])
  })

  /*
   * §342 An einer von Hand gerechneten Abrechnung steht ZUERST, dass sie es ist. Gelesen werden die Zeilen nach Art
   * und Text geordnet („ausgeglichen", „hinweis", „veraltet", „vonHand") — der Satz, der alles andere rahmt, stünde
   * am Ende.
   */
  it('an einer Abrechnung steht „von Hand gerechnet" zuerst — die übrigen in der Reihenfolge, in der sie kamen', () => {
    const anAnna = [
      g('a', 'e-anna', 'ausgeglichen', 'Nachzahlung aus Oktober 2026: +12,34 € netto'),
      g('b', 'e-anna', 'hinweis', 'Abweichend von den Lohn-Stammdaten: Steuerklasse 3 statt 1.'),
      g('c', 'e-anna', 'veraltet', 'Die Steuermerkmale sind älter als drei Monate.'),
      g('d', 'e-anna', 'vonHand', 'Entgelt und Stunden stammen aus der Eingabe, nicht aus der Zeiterfassung.'),
    ]
    expect(gruppieren(anAnna, ['e-anna']).jeAbrechnung['e-anna'].map(h => h.id)).toEqual(['d', 'a', 'b', 'c'])
  })

  it('GEGENPROBE: Ohne eine solche Zeile bleibt die Reihenfolge, wie sie kam — umgestellt wird nur für „vonHand"', () => {
    const anAnna = [
      g('a', 'e-anna', 'veraltet', 'Die Steuermerkmale sind älter als drei Monate.'),
      g('b', 'e-anna', 'hinweis', 'Teilmonat: gerechnet mit 15 von 30 SV-Tagen.'),
      g('c', 'e-anna', 'ausgeglichen', 'Nachzahlung aus Oktober 2026: +12,34 € netto'),
    ]
    expect(gruppieren(anAnna, ['e-anna']).jeAbrechnung['e-anna'].map(h => h.id)).toEqual(['a', 'b', 'c'])
  })

  it('eine Zeile ohne Namen bekommt einen — sie darf nicht als leere Zeile dastehen', () => {
    const gr = gruppieren([{ id: '9', employeeId: 'e-x', employeeName: null, art: 'unvollstaendig', text: 'Es fehlt: Lohnart.', erstelltAm: '2026-12-09T10:00:00.000Z' }], [])
    expect(gr.ohneAbrechnung[0].personen[0].name).toBe('Ohne Namen')
  })
})

/** Eine Datenbank, die nur aufschreibt, was man von ihr will — und auf Nachfrage sagt, was zum Betrieb schon dasteht. */
function merkDb(zumBetriebDa: string[] = []) {
  const aufrufe: { art: string; args: unknown }[] = []
  const db = {
    payrollHinweis: {
      deleteMany: (args: unknown) => ({ art: 'deleteMany', args }),
      createMany: (args: unknown) => ({ art: 'createMany', args }),
      findMany: async (args: unknown) => { aufrufe.push({ art: 'findMany', args }); return zumBetriebDa.map(text => ({ text })) },
    },
    $transaction: async (schritte: { art: string; args: unknown }[]) => { aufrufe.push({ art: 'transaction', args: schritte }); return schritte.map(() => ({ count: 0 })) },
  }
  return { db: db as never, aufrufe }
}
const lauf = { customerId: 'kunde-1', year: 2026, month: 12, erstelltVon: 'Geschäftsführung' }
type Schritt = { art: string; args: { where?: { OR?: unknown[] }; data?: { employeeId: string | null; art: string; text: string }[] } }
const schritteVon = (aufrufe: { art: string; args: unknown }[]) => (aufrufe.find(a => a.art === 'transaction')?.args ?? []) as Schritt[]

describe('Ein Lauf ersetzt, was er angefasst hat — `hinweiseErsetzen`', () => {
  it('löschen und anlegen in EINEM Vorgang: erst die Zeilen der genannten Personen und (beim Lauf über den ganzen Betrieb) des Betriebs, dann die neuen', async () => {
    const { db, aufrufe } = merkDb()
    const n = await hinweiseErsetzen(db, {
      ...lauf, personen: ['e-anna', 'e-bert'], betrieb: 'ersetzen',
      zeilen: [zurPerson(anna, 'hinweis', 'Teilmonat.'), zumBetrieb('Kein U1-Satz hinterlegt.')],
    })
    expect(n).toBe(2)
    expect(aufrufe).toHaveLength(1)
    const schritte = schritteVon(aufrufe)
    expect(schritte.map(s => s.art)).toEqual(['deleteMany', 'createMany'])
    expect(schritte[0].args.where).toEqual({
      customerId: 'kunde-1', year: 2026, month: 12,
      OR: [{ employeeId: { in: ['e-anna', 'e-bert'] } }, { employeeId: null }],
    })
    expect(schritte[1].args.data).toEqual([
      { customerId: 'kunde-1', year: 2026, month: 12, employeeId: 'e-anna', employeeName: 'Anna Beispiel', locationId: 'ort-1', art: 'hinweis', text: 'Teilmonat.', erstelltVon: 'Geschäftsführung' },
      { customerId: 'kunde-1', year: 2026, month: 12, employeeId: null, employeeName: null, locationId: null, art: 'betrieb', text: 'Kein U1-Satz hinterlegt.', erstelltVon: 'Geschäftsführung' },
    ])
  })

  it('wer angefasst wurde und zu wem es nichts mehr zu sagen gibt, verliert seine Zeilen — ein behobener Hinweis verschwindet', async () => {
    const { db, aufrufe } = merkDb()
    const n = await hinweiseErsetzen(db, { ...lauf, personen: ['e-anna'], betrieb: 'ergaenzen', zeilen: [] })
    expect(n).toBe(0)
    const schritte = schritteVon(aufrufe)
    expect(schritte.map(s => s.art)).toEqual(['deleteMany'])
    expect(schritte[0].args.where).toEqual({ customerId: 'kunde-1', year: 2026, month: 12, OR: [{ employeeId: { in: ['e-anna'] } }] })
  })

  /*
   * §342 Hier stand der Test zu `lassen`: Die einzelne Abrechnung von Hand rührte die Hinweise zum Betrieb nicht an
   * und verwarf, was sie selbst dazu meldete. Die Art gibt es nicht mehr — der Einzelweg rechnet jetzt mit den
   * Umlagesätzen und ergänzt wie der Lauf eines Standorts (der Test darunter). Dass er es tut, prüft `d29`.
   */
  it('eine einzelne Abrechnung von Hand ergänzt die Hinweise zum Betrieb — ihre Zeile zur Person ersetzt sie, den Hinweis zum Betrieb legt sie an, wenn er noch nicht dasteht', async () => {
    const { db, aufrufe } = merkDb(['Kein U1-Satz hinterlegt.'])
    const n = await hinweiseErsetzen(db, {
      ...lauf, personen: ['e-anna'], betrieb: 'ergaenzen',
      zeilen: [zurPerson(anna, 'vonHand', 'Entgelt und Stunden stammen aus der Eingabe.'), zumBetrieb('Kein U1-Satz hinterlegt.'), zumBetrieb('Kein U2-Satz hinterlegt.')],
    })
    expect(n).toBe(2)
    const schritte = schritteVon(aufrufe)
    expect(schritte[0].args.where?.OR).toEqual([{ employeeId: { in: ['e-anna'] } }])
    expect(schritte[1].args.data?.map(d => [d.art, d.text])).toEqual([
      ['vonHand', 'Entgelt und Stunden stammen aus der Eingabe.'], ['betrieb', 'Kein U2-Satz hinterlegt.'],
    ])
  })

  /*
   * Der Lauf EINES Standorts. Was er zum Betrieb meldet, kommt dazu; was schon dasteht — auch aus den anderen
   * Häusern —, bleibt. Die erste Fassung ersetzte bei jedem Lauf: Der Hinweis „der Umlagesatz der Kasse X fehlt"
   * wäre verschwunden, sobald ein Haus rechnet, in dem niemand bei X versichert ist.
   */
  it('der Lauf eines Standorts („ergänzen") entfernt KEINEN Hinweis zum Betrieb — und legt nur an, was noch nicht dasteht', async () => {
    const { db, aufrufe } = merkDb(['Der U2-Satz der Kasse X ist nicht hinterlegt.'])
    const n = await hinweiseErsetzen(db, {
      ...lauf, personen: ['e-anna'], betrieb: 'ergaenzen',
      zeilen: [
        zurPerson(anna, 'hinweis', 'Teilmonat.'),
        zumBetrieb('Der U2-Satz der Kasse X ist nicht hinterlegt.'),    // steht schon da
        zumBetrieb('Der U2-Satz der Kasse Y ist nicht hinterlegt.'),    // neu
      ],
    })
    expect(n).toBe(2)
    expect(aufrufe.map(a => a.art)).toEqual(['findMany', 'transaction'])
    expect((aufrufe[0].args as { where: unknown }).where).toEqual({ customerId: 'kunde-1', year: 2026, month: 12, employeeId: null })
    const schritte = schritteVon(aufrufe)
    expect(schritte[0].args.where?.OR).toEqual([{ employeeId: { in: ['e-anna'] } }])
    expect(schritte[1].args.data?.map(d => [d.employeeId, d.text])).toEqual([
      ['e-anna', 'Teilmonat.'], [null, 'Der U2-Satz der Kasse Y ist nicht hinterlegt.'],
    ])
  })

  it('GEGENPROBE: Derselbe Lauf über den GANZEN Betrieb („ersetzen") entfernt die Hinweise zum Betrieb und legt beide an — er fragt nicht, was dasteht', async () => {
    const { db, aufrufe } = merkDb(['Der U2-Satz der Kasse X ist nicht hinterlegt.'])
    const n = await hinweiseErsetzen(db, {
      ...lauf, personen: ['e-anna'], betrieb: 'ersetzen',
      zeilen: [zumBetrieb('Der U2-Satz der Kasse X ist nicht hinterlegt.'), zumBetrieb('Der U2-Satz der Kasse Y ist nicht hinterlegt.')],
    })
    expect(n).toBe(2)
    expect(aufrufe.map(a => a.art)).toEqual(['transaction'])
    expect(schritteVon(aufrufe)[0].args.where?.OR).toEqual([{ employeeId: { in: ['e-anna'] } }, { employeeId: null }])
  })

  it('„ergänzen" ohne einen Hinweis zum Betrieb fragt die Datenbank nicht danach', async () => {
    const { db, aufrufe } = merkDb(['Der U2-Satz der Kasse X ist nicht hinterlegt.'])
    await hinweiseErsetzen(db, { ...lauf, personen: ['e-anna'], betrieb: 'ergaenzen', zeilen: [zurPerson(anna, 'hinweis', 'Teilmonat.')] })
    expect(aufrufe.map(a => a.art)).toEqual(['transaction'])
  })

  it('wer NICHT genannt ist, behält seine Zeilen — eine freigegebene Abrechnung, ein anderer Standort; neue Zeilen zu ihm kommen dazu', async () => {
    const { db, aufrufe } = merkDb()
    await hinweiseErsetzen(db, {
      ...lauf, personen: ['e-anna'], betrieb: 'ersetzen',
      zeilen: [zurPerson(bert, 'verschoben', 'Korrektur für 10/2026 — Dezember ist bereits freigegeben.')],
    })
    const schritte = schritteVon(aufrufe)
    expect(JSON.stringify(schritte[0].args.where?.OR)).not.toContain('e-bert')
    expect(schritte[1].args.data?.map(d => d.employeeId)).toEqual(['e-bert'])
  })

  it('nichts zu löschen und nichts anzulegen: Die Datenbank wird nicht gefragt', async () => {
    const { db, aufrufe } = merkDb()
    expect(await hinweiseErsetzen(db, { ...lauf, personen: [], betrieb: 'ergaenzen', zeilen: [] })).toBe(0)
    expect(aufrufe).toEqual([])
  })

  it('gespeichert wird das Bereinigte — derselbe Satz nicht zweimal, kein leerer', async () => {
    const { db, aufrufe } = merkDb()
    const n = await hinweiseErsetzen(db, {
      ...lauf, personen: ['e-anna'], betrieb: 'ersetzen',
      zeilen: [zurPerson(anna, 'hinweis', 'Teilmonat.'), zurPerson(anna, 'hinweis', ' Teilmonat. '), zurPerson(anna, 'hinweis', '')],
    })
    expect(n).toBe(1)
    expect(schritteVon(aufrufe)[1].args.data).toHaveLength(1)
  })
})

describe('Wer was sieht — `hinweiseLesen`', () => {
  const wo = { customerId: 'kunde-1', year: 2026, month: 12 }

  it('die Unternehmensebene ohne Einschränkung: alle Hinweise des Betriebs in diesem Monat', async () => {
    const { db, aufrufe } = merkDb()
    await hinweiseLesen(db, { ...wo, standorte: null })
    expect((aufrufe[0].args as { where: unknown }).where).toEqual({ customerId: 'kunde-1', year: 2026, month: 12 })
  })

  it('eine Standortleitung: die Hinweise zu den Menschen IHRER Standorte — und die zum Betrieb, die keinen Menschen nennen', async () => {
    const { db, aufrufe } = merkDb()
    await hinweiseLesen(db, { ...wo, standorte: ['ort-1'] })
    expect((aufrufe[0].args as { where: unknown }).where).toEqual({
      customerId: 'kunde-1', year: 2026, month: 12,
      OR: [{ employeeId: null }, { locationId: { in: ['ort-1'] } }],
    })
  })

  it('GEGENPROBE: ohne einen einzigen Standort sieht sie keinen Hinweis zu einem Menschen — die leere Liste ist nicht „alle"', async () => {
    const { db, aufrufe } = merkDb()
    await hinweiseLesen(db, { ...wo, standorte: [] })
    expect((aufrufe[0].args as { where: { OR: unknown[] } }).where.OR).toEqual([{ employeeId: null }, { locationId: { in: [] } }])
  })

  it('eine feste Reihenfolge: erst der Betrieb, dann nach Name, Art und Text', async () => {
    const { db, aufrufe } = merkDb()
    await hinweiseLesen(db, { ...wo, standorte: null })
    expect((aufrufe[0].args as { orderBy: unknown }).orderBy).toEqual([
      { employeeName: { sort: 'asc', nulls: 'first' } }, { art: 'asc' }, { text: 'asc' }, { id: 'asc' },
    ])
  })

  it('der Zeitpunkt kommt als Text zurück — so, wie er durch die Schnittstelle geht', async () => {
    const db = { payrollHinweis: { findMany: async () => [{ id: '1', employeeId: null, employeeName: null, art: 'betrieb', text: 'x', erstelltAm: new Date('2026-12-09T10:00:00.000Z') }] } }
    expect(await hinweiseLesen(db as never, { ...wo, standorte: null })).toEqual([
      { id: '1', employeeId: null, employeeName: null, art: 'betrieb', text: 'x', erstelltAm: '2026-12-09T10:00:00.000Z' },
    ])
  })
})

/**
 * WÄCHTER — am Quelltext.
 *
 * Der Fehler, den §338 behebt, war keiner der Rechnung: An elf Stellen der Vorbereitung wurde ein Hinweis in eine
 * Liste der Antwort gelegt, und keine davon führte auf den Bildschirm. Damit es nicht wieder einreißt, hält der
 * Wächter fest, dass es EINEN Weg gibt, zu einer Person etwas auszusprechen (`sage`), und dass jede Liste der
 * Antwort ihre gespeicherte Zeile hat. Er sagt nur, DASS die Zeilen dastehen — dass der Hinweis ankommt, prüfen
 * `d27` und die Prüfung im Browser.
 */
describe('Wächter: Kein Hinweis nur in der Antwort', () => {
  const ohneKommentare = (quelle: string) => quelle.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const vorbereitung = ohneKommentare(readFileSync(join(process.cwd(), 'src/app/api/payroll/vorbereiten/route.ts'), 'utf8'))
  const einzeln = ohneKommentare(readFileSync(join(process.cwd(), 'src/app/api/payroll/route.ts'), 'utf8'))
  const seite = ohneKommentare(readFileSync(join(process.cwd(), 'src/app/admin/payroll/page.tsx'), 'utf8'))

  it('in der Vorbereitung steht `hinweise.push(` genau zweimal: in `sage` und für den Betrieb — beide Male mit einer Zeile daneben', () => {
    expect(vorbereitung.match(/hinweise\.push\(/g)).toHaveLength(2)
    expect(vorbereitung).toMatch(/const sage = [\s\S]{0,160}hinweise\.push\(\{ name: m\.name, text \}\)\s*zeilen\.push\(zurPerson\(m, 'hinweis', text\)\)/)
    expect(vorbereitung).toMatch(/hinweise\.push\(\{ name: "Unternehmen", text: t \}\)\s*zeilen\.push\(zumBetrieb\(t\)\)/)
  })

  it('jede Liste der Antwort hat ihre gespeicherte Zeile', () => {
    for (const [liste, art] of [
      ['unvollstaendig', 'unvollstaendig'], ['verschoben', 'verschoben'], ['veralteteMerkmale', 'veraltet'],
      ['nichtBeschaeftigt', 'nichtBeschaeftigt'], ['ohneFreigabe', 'ohneFreigabe'],
    ]) {
      expect(vorbereitung, liste).toMatch(new RegExp(`${liste}\\.push\\([^\\n]*\\)\\s*zeilen\\.push\\(zurPerson\\(m, '${art}'`))
    }
    expect(vorbereitung).toMatch(/for \(const k of korrekturen\) \{\s*zeilen\.push\(zurPerson\(m, 'ausgeglichen', mitBetrag\(korrekturText\(k\.jahr, k\.monat, k\.differenzNetto\), k\.differenzNetto\)\)\)/)
  })

  it('die Texte der Pfändung gehen in die Hinweise — sie wurden vorher nirgends hingeschrieben', () => {
    expect(vorbereitung).toMatch(/for \(const h of pfaendung\.hinweise\) sage\(m, `Pfändung: \$\{h\}`\)/)
  })

  it('am Ende des Laufs wird gespeichert — für alle außer den freigegebenen; die Hinweise zum Betrieb ERSETZT nur ein Lauf über den ganzen Betrieb', () => {
    expect(vorbereitung).toMatch(/await hinweiseErsetzen\(prisma, \{[\s\S]{0,260}personen: mitarbeiter\.filter\(m => !gesperrtIds\.has\(m\.id\)\)\.map\(m => m\.id\),\s*betrieb: ganzerBetrieb \? 'ersetzen' : 'ergaenzen',\s*zeilen,/)
    expect(vorbereitung).toMatch(/const ganzerBetrieb = !locationId && \(scope\.kind === 'all' \|\| session\.role === 'company'\)/)
  })

  it('der Einzelweg speichert seine Hinweise — die zur Person ersetzt er, die zum Betrieb ergänzt er — und liest die des Monats mit den Abrechnungen', () => {
    // §342 Hier stand `betrieb: 'lassen'`: Was dieser Weg zum Betrieb meldete, wurde verworfen (siehe `lohnhinweise.ts`).
    expect(einzeln).toMatch(/await hinweiseErsetzen\(prisma, \{[\s\S]{0,220}personen: \[employeeId\],\s*betrieb: 'ergaenzen',\s*zeilen: \[\s*\.\.\.hinweise\.map\(h => zurPerson\(mitarbeiter, h\.art, h\.text\)\),\s*\.\.\.meldungen\.betrieb\.map\(zumBetrieb\),/)
    expect(einzeln).toMatch(/const hinweise = await hinweiseLesen\(prisma, \{[\s\S]{0,120}standorte: scope\.kind === 'all' \? null : scope\.ids,/)
    expect(einzeln).toMatch(/NextResponse\.json\(\{ entries, hinweise, year, month \}\)/)
  })

  it('die Seite zeigt sie: der Kasten über der Liste, die Marke an der Zeile — und nichts mehr aus der Antwort auf den Knopf', () => {
    expect(seite).toMatch(/<Laufhinweise\s+gruppen=\{gruppen\}/)
    expect(seite).toContain('data-lohn="hinweise-marke"')
    expect(seite).toContain('data-lohn="hinweise-zeile"')
    expect(seite).not.toMatch(/setOhneFreigabe|d\.hinweise\b/)
  })

  it('GEGENPROBE: Der Wächter sieht eine Zeile, die nur in die Antwort schreibt', () => {
    const kaputt = vorbereitung.replace("for (const h of bav.hinweise) sage(m, h)", "for (const h of bav.hinweise) hinweise.push({ name: m.name, text: h })")
    expect(kaputt).not.toBe(vorbereitung)
    expect(kaputt.match(/hinweise\.push\(/g)).toHaveLength(3)
  })

  it('der Lohnlauf steht IMMER da: Der Knopf „Abrechnung vorbereiten" liegt nicht in der Gruppe, die erst mit einer Abrechnung erscheint', () => {
    // Dort stand er — und in einem neuen Monat, dem einzigen, in dem man ihn braucht, gab es ihn nicht.
    const nurMitAbrechnungen = seite.match(/\{entries\.length > 0 && \(\s*<>[\s\S]*?<\/>\s*\)\}/)?.[0] ?? ''
    expect(nurMitAbrechnungen).toContain('exportCSV')
    expect(nurMitAbrechnungen).not.toContain('vorbereiten')
    expect(seite).toContain('data-lohn="vorbereiten"')
    expect(seite).toContain('data-lohn="vorbereiten-leer"')
    expect(seite.match(/onClick=\{vorbereiten\}/g)).toHaveLength(2)
  })

  it('beim Laden und nach einem Fehler steht statt der Summen ein Strich', () => {
    expect(seite).toMatch(/data-lohn="summe">\{loading \|\| fehler \? '—' : value\}/)
  })

  it('beim Erfassen einer Einmalzahlung liest die Maske ALLE Hinweise der Antwort, nicht nur die Bestätigung', () => {
    const maske = ohneKommentare(readFileSync(join(process.cwd(), 'src/components/payroll/Einmalzahlungen.tsx'), 'utf8'))
    expect(maske).toMatch(/setHinweise\(Array\.isArray\(d\.hinweise\)/)
    expect(maske).toContain('data-lohn="einmalzahlung-hinweise"')
  })

  it('unter den Abrechnungen steht kein festes Jahr mehr', () => {
    expect(seite).not.toMatch(/Stand 20\d\d/)
    expect(seite).toContain('data-lohn="grundlage"')
  })

  it('die Seite lädt den Monat, der DASTEHT: `load` liest ihn aus `gezeigt` und hängt nicht an Jahr und Monat des Augenblicks, in dem geklickt wurde', () => {
    // Dort stand `useCallback(…, [year, month])`. Wer „Abrechnung vorbereiten" drückte und während des Laufs
    // weiterblätterte, bekam danach die Abrechnungen des ALTEN Monats unter die Überschrift des neuen — es war die
    // letzte Anfrage, nur für den falschen Monat. Am laufenden Programm: `browser/lohn-hinweise.mjs`, Abschnitt 5b.
    const laden = seite.match(/const load = useCallback\(async[\s\S]*?\n  \}, \[([^\]]*)\]\)/)
    expect(laden?.[1]).toBe('')
    expect(laden?.[0]).toContain('const zeitraum = gezeigt.current')
    expect(laden?.[0]).toContain('fetch(`/api/payroll?year=${zeitraum.year}&month=${zeitraum.month}`)')
    expect(laden?.[0]).not.toMatch(/\$\{year\}|\$\{month\}/)
    expect(seite).toMatch(/useEffect\(\(\) => \{\s*gezeigt\.current = \{ year, month \}\s*void load\(\)\s*\}, \[year, month, load\]\)/)
  })

  it('nach einem Lauf klappen die Hinweise nur auf, wenn noch der Monat dasteht, für den gerechnet wurde', () => {
    expect(seite).toMatch(/const geladen = await load\(\)\s*if \(geladen && geladen\.year === year && geladen\.month === month\) \{\s*setOffen\(/)
  })

  it('die Maske der Einmalzahlungen gehört zu IHREM Monat: Wechselt er, fängt sie neu an', () => {
    // Ohne `key` blieben Auskunft und Bestätigung der letzten Eingabe unter dem nächsten Monat stehen, und eine
    // Eingabe, deren Antwort erst nach dem Blättern kam, stellte die Liste des alten Monats in die Maske des neuen.
    expect(seite).toMatch(/<Einmalzahlungen key=\{`\$\{year\}-\$\{month\}`\} jahr=\{year\} monat=\{month\}/)
  })

  it('was NACH einem Warten gemeldet wird, nennt seinen Monat — den des Klicks, nicht den, der dasteht', () => {
    expect(seite).toMatch(/const fuerDiesenMonat = \(text: string\) => `\$\{MONTH_NAMES\[month - 1\]\} \$\{year\}: \$\{text\}`/)
    for (const name of ['vorbereiten', 'belegeZustellen']) {
      const rumpf = seite.match(new RegExp(`async function ${name}\\(\\) \\{[\\s\\S]*?\\n  \\}\\n`))?.[0] ?? ''
      const meldungen = rumpf.match(/showToast\(\s*[^\n]*/g) ?? []
      expect(meldungen, name).toHaveLength(3)
      for (const m of meldungen) expect(m, name).toMatch(/^showToast\(\s*fuerDiesenMonat\(/)
    }
  })
})
