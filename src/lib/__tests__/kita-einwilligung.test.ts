import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import {
  EINWILLIGUNG_JA_JE_TAG, EINWILLIGUNG_TEXT_MAX, EINWILLIGUNG_THEMEN_JE_HAUS, EINWILLIGUNG_TITEL_MAX, UNTERSCHRIFT_OHNE,
  antwortPruefen, antwortenImVerlauf, einwilligungInWorten, einwilligungWortlaut, einwilligungsstand, gespeichertInWorten, neuesteJeKonto,
  standInWorten, themaPruefen, widerrufe, type Antwort,
} from '@/lib/kita/einwilligung'
import { TEXT_GEAENDERT, staendeZaehlen } from '@/lib/kita/einwilligungsdaten'
import { themaFassung } from '@/lib/kita/einwilligungsfassung'
import { istFassung } from '@/lib/kita/heimwegfassung'
import { AUFGERAEUMTE_MODELLE, AUSKUNFT_LESER, KINDER_DATENARTEN } from '@/lib/kita/loeschkonzept'
import { auskunftsfeld, auskunftsfeldBekannt } from '@/lib/kita/auskunftsworte'
import { ZUGRIFFSARTEN } from '@/lib/kita/zugriffsarten'

/*
 * §366 Einwilligungen — die Regeln ohne Datenbank, und Wächter am Quelltext
 * für das, was sich nur dort festhalten lässt: die Reihenfolge der Prüfungen
 * in der Schnittstelle, die Sperre, und dass es GENAU EINE Stelle gibt, an
 * der eine Antwort entsteht. Was die Datenbank wirklich tut, prüft
 * `pruefungen/aq-kita-einwilligung.mjs`.
 */

const lies = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')

/** Das Stück zwischen zwei Marken — beide müssen da sein, sonst prüfte der Wächter einen leeren Text. */
function zwischen(text: string, von: string, bis: string): string {
  const a = text.indexOf(von)
  expect(a, `Marke fehlt: ${von}`).toBeGreaterThan(0)
  const b = text.indexOf(bis, a + von.length)
  expect(b, `Marke fehlt: ${bis}`).toBeGreaterThan(a)
  return text.slice(a, b)
}

/** Alle Quelltexte unter einem Ordner — ohne die Tests selbst. */
function quelltexte(ordner: string): { pfad: string; text: string }[] {
  const raus: { pfad: string; text: string }[] = []
  for (const name of readdirSync(join(process.cwd(), ordner))) {
    const pfad = `${ordner}/${name}`
    if (name === '__tests__') continue
    if (statSync(join(process.cwd(), pfad)).isDirectory()) raus.push(...quelltexte(pfad))
    else if (/\.tsx?$/.test(name)) raus.push({ pfad, text: lies(pfad) })
  }
  return raus
}

const zeile = (userId: string, antwort: Antwort, minute: number) =>
  ({ userId, antwort, am: new Date(Date.UTC(2026, 11, 10, 8, minute)) })

describe('§366 Ein Thema anlegen', () => {
  const gut = { titel: 'Fotos im Gruppenraum', text: 'Wir hängen Fotos der Kinder im Gruppenraum auf.' }

  it('der Titel wird eine Zeile, der Text behält seine Absätze', () => {
    const p = themaPruefen({
      titel: '  Fotos \n im   Gruppenraum ',
      text: ' Erster  Absatz. \r\n\r\n\r\n\r\nZweiter\tAbsatz.  \n ',
    })
    expect(p).toEqual({
      ok: true, wert: { titel: 'Fotos im Gruppenraum', text: 'Erster Absatz.\n\nZweiter Absatz.', fuerGruppe: false },
    })
  })

  it('ohne Titel und ohne Text geht es nicht — auch nicht mit lauter Leerzeichen', () => {
    for (const titel of [undefined, '', '   ', 5, null]) expect(themaPruefen({ ...gut, titel }).ok, String(titel)).toBe(false)
    for (const text of [undefined, '', ' \n ', 5, null]) expect(themaPruefen({ ...gut, text }).ok, String(text)).toBe(false)
    for (const roh of [null, undefined, 'x', 5]) expect(themaPruefen(roh).ok, String(roh)).toBe(false)
  })

  it('die Längen: genau an der Grenze geht es, ein Zeichen darüber nicht', () => {
    expect(themaPruefen({ ...gut, titel: 'a'.repeat(EINWILLIGUNG_TITEL_MAX) }).ok).toBe(true)
    expect(themaPruefen({ ...gut, titel: 'a'.repeat(EINWILLIGUNG_TITEL_MAX + 1) }).ok).toBe(false)
    expect(themaPruefen({ ...gut, text: 'a'.repeat(EINWILLIGUNG_TEXT_MAX) }).ok).toBe(true)
    expect(themaPruefen({ ...gut, text: 'a'.repeat(EINWILLIGUNG_TEXT_MAX + 1) }).ok).toBe(false)
    // Gemessen wird NACH dem Aufräumen: Rand und doppelte Leerzeichen zählen nicht mit.
    expect(themaPruefen({ ...gut, titel: `  ${'a'.repeat(EINWILLIGUNG_TITEL_MAX)}  ` }).ok).toBe(true)
  })

  it('„die Gruppe sieht den Stand" ist ja oder nein — nichts dazwischen', () => {
    const wert = (fuerGruppe: unknown) => themaPruefen({ ...gut, fuerGruppe })
    expect(wert(true)).toMatchObject({ ok: true, wert: { fuerGruppe: true } })
    expect(wert(false)).toMatchObject({ ok: true, wert: { fuerGruppe: false } })
    expect(wert(undefined)).toMatchObject({ ok: true, wert: { fuerGruppe: false } })
    for (const falsch of ['ja', 1, null]) expect(wert(falsch).ok, String(falsch)).toBe(false)
  })

  it('die Grenzen stehen fest', () => {
    expect([EINWILLIGUNG_TITEL_MAX, EINWILLIGUNG_TEXT_MAX, EINWILLIGUNG_THEMEN_JE_HAUS, EINWILLIGUNG_JA_JE_TAG])
      .toEqual([80, 2000, 30, 5])
  })
})

describe('§366 Die Antwort', () => {
  it('nur „ja" und „nein" sind Antworten', () => {
    expect(antwortPruefen('ja')).toBe('ja')
    expect(antwortPruefen('nein')).toBe('nein')
    for (const falsch of ['Ja', 'NEIN', 'vielleicht', '', true, false, 1, null, undefined, {}]) {
      expect(antwortPruefen(falsch), String(falsch)).toBeNull()
    }
  })

  const thema = { titel: 'Fotos im Gruppenraum', text: 'Wir hängen Fotos auf.\n\nNur im Haus.' }

  it('das Ja: der Satz nennt das Kind, den Titel und den GANZEN Text — und dass es freiwillig ist', () => {
    const satz = einwilligungWortlaut('Mia', thema, 'ja')
    expect(satz).toContain('Ich erkläre als Sorgeberechtigte:r für Mia: Ich willige ein — „Fotos im Gruppenraum“.')
    expect(satz).toContain('\n\nWir hängen Fotos auf.\n\nNur im Haus.\n\n')
    expect(satz).toContain('freiwillig')
    expect(satz).toContain('jederzeit für die Zukunft widerrufen')
  })

  it('das Nein: ein Satz, der NICHT einwilligt — und nach einem Ja heißt er Widerruf', () => {
    expect(einwilligungWortlaut('Mia', thema, 'nein'))
      .toBe('Ich erkläre als Sorgeberechtigte:r für Mia: Ich willige NICHT ein — „Fotos im Gruppenraum“.')
    expect(einwilligungWortlaut('Mia', thema, 'nein', true))
      .toBe('Ich erkläre als Sorgeberechtigte:r für Mia: Ich widerrufe meine Einwilligung — „Fotos im Gruppenraum“. Der Widerruf gilt ab jetzt.')
  })

  it('GEGENPROBE: ein Ja wird nie ein Widerruf, gleich was davor stand', () => {
    expect(einwilligungWortlaut('Mia', thema, 'ja', true)).toBe(einwilligungWortlaut('Mia', thema, 'ja', false))
    expect(einwilligungWortlaut('Mia', thema, 'ja', true)).not.toContain('widerrufe meine')
  })

  it('in Worten', () => {
    expect(einwilligungInWorten('ja')).toBe('eingewilligt')
    expect(einwilligungInWorten('nein')).toBe('nicht eingewilligt')
    expect(einwilligungInWorten('nein', true)).toBe('widerrufen')
    // Ein Ja ist nie „widerrufen".
    expect(einwilligungInWorten('ja', true)).toBe('eingewilligt')
    expect([standInWorten('ja'), standInWorten('nein'), standInWorten('offen')])
      .toEqual(['eingewilligt', 'nicht eingewilligt', 'noch keine Antwort'])
  })
})

describe('§366 Was gilt: je Mensch die neueste Antwort — und ein Nein genügt', () => {
  const beide = ['mutter', 'vater']

  it('je Konto zählt die neueste Antwort', () => {
    const neu = neuesteJeKonto([zeile('mutter', 'ja', 1), zeile('vater', 'nein', 2), zeile('mutter', 'nein', 3)])
    expect(neu.map(z => `${z.userId}:${z.antwort}`).sort()).toEqual(['mutter:nein', 'vater:nein'])
    expect(neuesteJeKonto([])).toEqual([])
  })

  it('bei gleichem Zeitpunkt gilt die, die später in der Liste steht', () => {
    expect(neuesteJeKonto([zeile('mutter', 'ja', 1), zeile('mutter', 'nein', 1)])[0].antwort).toBe('nein')
    expect(neuesteJeKonto([zeile('mutter', 'nein', 1), zeile('mutter', 'ja', 1)])[0].antwort).toBe('ja')
  })

  it('GEGENPROBE: eine ÄLTERE Antwort, die später in der Liste steht, ersetzt die neuere nicht', () => {
    expect(neuesteJeKonto([zeile('mutter', 'ja', 5), zeile('mutter', 'nein', 1)])[0].antwort).toBe('ja')
  })

  it('niemand hat geantwortet: offen', () => {
    expect(einwilligungsstand([], beide)).toBe('offen')
  })

  it('eine:r sagt Ja, niemand Nein: eingewilligt', () => {
    expect(einwilligungsstand([zeile('mutter', 'ja', 1)], beide)).toBe('ja')
    expect(einwilligungsstand([zeile('mutter', 'ja', 1), zeile('vater', 'ja', 2)], beide)).toBe('ja')
  })

  it('das Nein des einen hebt das Ja der anderen auf — in BEIDEN Reihenfolgen', () => {
    expect(einwilligungsstand([zeile('mutter', 'ja', 1), zeile('vater', 'nein', 2)], beide)).toBe('nein')
    // Die Mutter wiederholt ihr Ja NACH dem Nein des Vaters: Es bleibt beim Nein.
    expect(einwilligungsstand([zeile('vater', 'nein', 1), zeile('mutter', 'ja', 2)], beide)).toBe('nein')
    expect(einwilligungsstand([zeile('mutter', 'nein', 1)], beide)).toBe('nein')
  })

  it('GEGENPROBE: wer sein eigenes Nein durch ein Ja ersetzt, steht nicht mehr im Weg', () => {
    expect(einwilligungsstand([zeile('vater', 'nein', 1), zeile('mutter', 'ja', 2), zeile('vater', 'ja', 3)], beide)).toBe('ja')
  })

  it('ein Widerruf beendet die Einwilligung — auch wenn die andere beim Ja bleibt', () => {
    expect(einwilligungsstand([zeile('mutter', 'ja', 1), zeile('vater', 'ja', 2), zeile('vater', 'nein', 3)], beide)).toBe('nein')
    expect(einwilligungsstand([zeile('mutter', 'ja', 1), zeile('mutter', 'nein', 2)], beide)).toBe('nein')
  })

  it('wer nicht mehr sorgeberechtigt ist, zählt nicht — weder mit dem Ja noch mit dem Nein', () => {
    // Das Ja eines Kontos, das nicht mehr zählt, ist keine Einwilligung …
    expect(einwilligungsstand([zeile('vater', 'ja', 1)], ['mutter'])).toBe('offen')
    // … und sein Nein steht dem Ja der Mutter nicht im Weg.
    expect(einwilligungsstand([zeile('vater', 'nein', 1), zeile('mutter', 'ja', 2)], ['mutter'])).toBe('ja')
    expect(einwilligungsstand([zeile('mutter', 'ja', 1)], [])).toBe('offen')
  })

  it('die Kinder je Stand', () => {
    expect(staendeZaehlen([{ stand: 'ja' }, { stand: 'ja' }, { stand: 'nein' }, { stand: 'offen' }]))
      .toEqual({ ja: 2, nein: 1, offen: 1 })
    expect(staendeZaehlen([])).toEqual({ ja: 0, nein: 0, offen: 0 })
  })
})

describe('§366 Welches Nein ein Widerruf ist', () => {
  const a = (id: string, userId: string, antwort: string) => ({ id, userId, antwort })

  it('ein Nein nach dem eigenen Ja ist ein Widerruf, ein erstes Nein nicht', () => {
    expect(Array.from(widerrufe([a('1', 'mutter', 'ja'), a('2', 'mutter', 'nein')]))).toEqual(['2'])
    expect(Array.from(widerrufe([a('1', 'mutter', 'nein')]))).toEqual([])
  })

  it('das Ja der ANDEREN macht mein Nein nicht zum Widerruf', () => {
    expect(Array.from(widerrufe([a('1', 'mutter', 'ja'), a('2', 'vater', 'nein'), a('3', 'mutter', 'nein')]))).toEqual(['3'])
  })

  it('nur das Nein direkt nach dem Ja — ein zweites Nein danach widerruft nichts mehr', () => {
    const ids = widerrufe([a('1', 'm', 'ja'), a('2', 'm', 'nein'), a('3', 'm', 'nein'), a('4', 'm', 'ja'), a('5', 'm', 'nein')])
    expect(Array.from(ids)).toEqual(['2', '5'])
  })
})

describe('§366 Die Schnittstelle der Eltern (Quelltext)', () => {
  const route = lies('src/app/api/eltern/einwilligungen/route.ts')
  const post = route.slice(route.indexOf('export async function POST'))

  it('erst die Regeln, dann das Kennwort, dann das Schreiben', () => {
    expect(route.indexOf('export async function POST')).toBeGreaterThan(0)
    const stellen = [
      'e.kinder.find(k => k.kindId === b.kindId)', 'antwortPruefen(b.antwort)', 'kitaEinwilligungsthema.findFirst',
      'if (thema.beendetAm)', 'namePruefen(b.name, gefuehrt)', 'await kennwortBestaetigen(', 'await einwilligungAntworten(',
    ].map(s => post.indexOf(s))
    for (const s of stellen) expect(s).toBeGreaterThan(0)
    expect(stellen).toEqual([...stellen].sort((x, y) => x - y))
  })

  it('das Kennwort wird NUR beim Ja angesehen — ein Nein kostet keinen Versuch', () => {
    const ja = zwischen(post, "if (antwort === 'ja') {", 'const { tag } = jetztImBetrieb()')
    expect(ja).toContain('await kennwortBestaetigen(')
    expect(ja).toContain('namePruefen(')
    // Außerhalb dieses Blocks kommt es nicht noch einmal vor.
    expect(post.split('kennwortBestaetigen(').length - 1).toBe(1)
    expect(post.split('b.passwort').length - 1).toBe(1)
  })

  it('im Protokoll steht, DASS geantwortet wurde und wozu — nicht, was', () => {
    const audit = zwischen(post, 'await logAudit({', '})\n  }')
    expect(audit).toContain("entityType: 'KindEinwilligung'")
    expect(audit).toContain('details: { themaId: ergebnis.thema.id }')
    expect(audit).not.toMatch(/antwort|stand|widerruf/)
    // Nur wenn wirklich eine Zeile entstanden ist.
    expect(post).toMatch(/if \(ergebnis\.id\) \{\s+await logAudit\(/)
  })

  it('das fremde Kind und das fremde Thema sehen aus wie keines', () => {
    expect(post).toContain("if (!eigenes) return fehler('Kind nicht gefunden', 404)")
    expect(post).toContain('customerId: e.customerId, locationId: kind.locationId')
    expect(post).toContain("if (!thema) return fehler('Thema nicht gefunden', 404")
  })
})

describe('§366 Die Datenschicht (Quelltext)', () => {
  const daten = lies('src/lib/kita/einwilligungsdaten.ts')
  const stueck = (name: string) => zwischen(daten, `export async function ${name}(`, '\n}\n')

  it('wer schreibt, sperrt zuerst — vor dem ersten Lesen in der Transaktion', () => {
    for (const name of ['themaAnlegen', 'themaAendern', 'themaBeenden', 'themaLoeschen', 'einwilligungAntworten']) {
      const s = stueck(name)
      const transaktion = s.slice(s.indexOf('prisma.$transaction(async db => {'))
      expect(s.indexOf('prisma.$transaction(async db => {'), name).toBeGreaterThan(0)
      const sperre = transaktion.indexOf('await aktenfelderSperren(db, e.customerId)')
      const erstesLesen = transaktion.search(/await db\./)
      expect(sperre, `${name}: keine Sperre`).toBeGreaterThan(0)
      expect(sperre, `${name}: liest vor der Sperre`).toBeLessThan(erstesLesen)
    }
  })

  it('ob schon geantwortet wurde, wird UNTER der Sperre gezählt — beim Ändern und beim Löschen', () => {
    for (const name of ['themaAendern', 'themaLoeschen']) {
      const s = stueck(name)
      const sperre = s.indexOf('await aktenfelderSperren(db, e.customerId)')
      const zaehlen = s.indexOf('db.kindEinwilligung.count({ where: { themaId: t.id } })')
      expect(sperre, name).toBeGreaterThan(0)
      expect(zaehlen, `${name}: zählt nicht`).toBeGreaterThan(sperre)
      // Und nirgends über den Client ohne Transaktion.
      expect(s, name).not.toContain('prisma.kindEinwilligung.count')
    }
  })

  it('Titel und Text stehen fest, sobald jemand geantwortet hat — „die Gruppe sieht den Stand" nicht', () => {
    const s = stueck('themaAendern')
    const fest = zwischen(s, "if (geaendert.includes('titel') || geaendert.includes('text')) {", 'await db.kitaEinwilligungsthema.update(')
    expect(fest).toContain("grund: 'hat_antworten'")
    expect(fest).not.toContain("'fuerGruppe'")
  })

  it('eine Antwort: Kind, Thema des HAUSES, offen — dann erst geschrieben; dieselbe Antwort schreibt nichts', () => {
    const s = stueck('einwilligungAntworten')
    const stellen = [
      'await aktenfelderSperren(db, e.customerId)', 'kind.betreuungBis < e.heute', 'locationId: kind.locationId',
      'if (thema.beendetAm) return THEMA_BEENDET', 'if (meine?.antwort === e.antwort) {', 'heuteSchon >= EINWILLIGUNG_JA_JE_TAG',
      'await db.kindEinwilligung.create(',
    ].map(x => s.indexOf(x))
    for (const x of stellen) expect(x).toBeGreaterThan(0)
    expect(stellen).toEqual([...stellen].sort((x, y) => x - y))
  })

  it('der Zeitpunkt einer Antwort entsteht UNTER der Sperre — und liegt nach der letzten Antwort', () => {
    const s = stueck('einwilligungAntworten')
    const sperre = s.indexOf('await aktenfelderSperren(db, e.customerId)')
    expect(sperre).toBeGreaterThan(0)
    expect(s.indexOf('const jetzt = new Date(Math.max(Date.now(), letzte + 1))')).toBeGreaterThan(sperre)
    // Vor der Sperre wird keine Uhr gelesen: Sonst könnte ein Widerruf, der NACH einem Ja verarbeitet wird, als der ältere gelten.
    expect(s.slice(0, sperre)).not.toMatch(/new Date\(|Date\.now\(/)
    expect(s).toContain('createdAt: jetzt,')
    expect(s).toContain('bisher[bisher.length - 1].createdAt.getTime()')
  })

  it('gezählt wird nur das Ja — das Nein scheitert an keiner Zählung', () => {
    const s = stueck('einwilligungAntworten')
    const zaehlung = zwischen(s, "if (e.antwort === 'ja') {", 'const widerruf =')
    expect(zaehlung).toContain("b.antwort === 'ja' && b.createdAt > seit")
    expect(zaehlung).toContain('status: 429')
    expect(s.split('status: 429').length - 1).toBe(1)
  })

  it('den Satz schreibt der Server, aus dem Thema, wie es unter der Sperre lautet — und die Unterschrift folgt der Antwort', () => {
    const s = stueck('einwilligungAntworten')
    expect(s).toContain('kitaVerschluesseln(einwilligungWortlaut(kind.vorname, thema, e.antwort, widerruf))')
    expect(s).toContain("unterschrift: e.antwort === 'ja' ? UNTERSCHRIFT_NAME_KENNWORT : UNTERSCHRIFT_OHNE")
    expect(UNTERSCHRIFT_OHNE).toBe('ohne')
  })

  it('Eltern sehen nur OFFENE Themen des Hauses ihres Kindes', () => {
    const s = stueck('einwilligungenFuerEltern')
    expect(s).toContain('locationId: { in: kinder.map(k => k.locationId) }, beendetAm: null')
    expect(s).toContain('themen.filter(t => t.locationId === kind.locationId)')
  })

  it('die Liste der Leitung führt nur Kinder, deren Betreuung nicht beendet ist', () => {
    for (const name of ['kinderZumThema', 'zahlenJeThema']) {
      expect(stueck(name), name).toContain('OR: [{ betreuungBis: null }, { betreuungBis: { gte: heute } }]')
    }
  })
})

describe('§366 Niemand in der Einrichtung kann ein Ja eintragen (Quelltext)', () => {
  const alle = quelltexte('src')

  it('eine Antwort entsteht an GENAU EINER Stelle', () => {
    const schreiber = alle.filter(q => /kindEinwilligung\.(create|createMany|update|updateMany|upsert)\(/.test(q.text))
    expect(schreiber.map(q => q.pfad)).toEqual(['src/lib/kita/einwilligungsdaten.ts'])
    expect(schreiber[0].text.split('kindEinwilligung.create(').length - 1).toBe(1)
    // Geändert wird eine Antwort nie — sie ist ein Nachweis.
    expect(schreiber[0].text).not.toMatch(/kindEinwilligung\.(update|updateMany|upsert)\(/)
  })

  it('und nur die Schnittstelle der Eltern ruft sie auf', () => {
    const rufer = alle.filter(q => q.pfad !== 'src/lib/kita/einwilligungsdaten.ts' && q.text.includes('einwilligungAntworten('))
    expect(rufer.map(q => q.pfad)).toEqual(['src/app/api/eltern/einwilligungen/route.ts'])
  })

  it('die Schnittstellen der Einrichtung verlangen die Leitung — jede einzelne', () => {
    for (const pfad of ['src/app/api/kita/einwilligungen/route.ts', 'src/app/api/kita/einwilligungen/[id]/route.ts']) {
      const text = lies(pfad)
      const handler = text.split(/export async function (?:GET|POST|PATCH|DELETE)\(/).slice(1)
      expect(handler.length, pfad).toBe(pfad.includes('[id]') ? 3 : 2)
      for (const h of handler) {
        expect(h.trimStart().split('\n')[1], pfad).toContain('const k = await requireKita(req, KITA_LEITUNG)')
      }
    }
  })

  it('wer die Namen zu einem Thema öffnet, steht im Zugriffsprotokoll — die Liste mit den Zahlen nicht', () => {
    expect(lies('src/app/api/kita/einwilligungen/[id]/route.ts')).toContain("await zugriffFesthalten(k, 'einwilligung')")
    expect(lies('src/app/api/kita/einwilligungen/route.ts')).not.toContain('zugriffFesthalten')
    expect(ZUGRIFFSARTEN.einwilligung.leitung.length).toBeGreaterThan(10)
    expect(ZUGRIFFSARTEN.einwilligung.eltern.length).toBeGreaterThan(10)
  })

  it('ein beendetes Thema nennt für kein Kind mehr „eingewilligt"', () => {
    const text = lies('src/app/api/kita/einwilligungen/[id]/route.ts')
    expect(text).toContain("kinder: t.beendetAm ? kinder.map(kind => ({ ...kind, stand: 'beendet' as const })) : kinder")
    expect(text).toContain('zahlen: t.beendetAm ? null : staendeZaehlen(kinder)')
  })
})

describe('§366 Löschen und Auskunft', () => {
  const konzept = lies('src/lib/kita/loeschkonzept.ts')

  it('die Antwort steht im Katalog, das Thema nicht', () => {
    const eintrag = KINDER_DATENARTEN.find(d => d.id === 'einwilligungen')!
    expect(eintrag.modelle).toEqual(['KindEinwilligung'])
    expect(eintrag.behandlung).toBe('loeschen')
    expect(eintrag.wann).toContain('Stammdaten')
    expect(KINDER_DATENARTEN.flatMap(d => d.modelle)).not.toContain('KitaEinwilligungsthema')
    expect(AUFGERAEUMTE_MODELLE).toContain('KindEinwilligung')
    expect(typeof AUSKUNFT_LESER.KindEinwilligung).toBe('function')
  })

  it('gelöscht wird an GENAU drei Stellen — mit dem Kind, mit dem Kind, mit dem Träger — und nie nach Antwort oder Thema', () => {
    const stellen = konzept.match(/db\.kindEinwilligung\.deleteMany\(\{ where: \{[^}]*\} \}\)/g) ?? []
    expect(stellen).toEqual([
      'db.kindEinwilligung.deleteMany({ where: { kindId: kind.id } })',
      'db.kindEinwilligung.deleteMany({ where: { kindId } })',
      'db.kindEinwilligung.deleteMany({ where: { customerId } })',
    ])
    // Sonst nirgends im Programm.
    const andere = quelltexte('src').filter(q => q.pfad !== 'src/lib/kita/loeschkonzept.ts' && /kindEinwilligung\.(delete|deleteMany)\(/.test(q.text))
    expect(andere.map(q => q.pfad)).toEqual([])
    expect(konzept.split('kindEinwilligung.delete').length - 1).toBe(3)
  })

  it('der tägliche Lauf löscht sie erst mit den Stammdaten — hinter der Frage, ob noch Namentliches aufzubewahren ist', () => {
    const lauf = zwischen(konzept, 'export async function kitaAufraeumen', 'const unterwegs = new Set')
    expect(lauf.split('kindEinwilligung').length - 1).toBe(1)
    const stammdaten = zwischen(lauf, '// 5 ── Stammdaten', '// 6 ── ')
    const frage = stammdaten.indexOf('if (rest > 0) continue')
    expect(frage).toBeGreaterThan(0)
    expect(stammdaten.indexOf('db.kindEinwilligung.deleteMany({ where: { kindId: kind.id } })')).toBeGreaterThan(frage)
  })

  it('geht der Träger, gehen erst die Antworten, dann die Themen', () => {
    const traeger = zwischen(konzept, 'export async function kitaDatenEntfernen(', 'export const AUFGERAEUMTE_MODELLE')
    const antworten = traeger.indexOf('entfernt.KindEinwilligung = (await db.kindEinwilligung.deleteMany({ where: { customerId } })).count')
    const themen = traeger.indexOf('entfernt.KitaEinwilligungsthema = (await db.kitaEinwilligungsthema.deleteMany({ where: { customerId } })).count')
    expect(antworten).toBeGreaterThan(0)
    expect(themen).toBeGreaterThan(antworten)
  })

  it('die Auskunft nennt jedes Feld beim Namen', () => {
    const leser = zwischen(konzept, 'KindEinwilligung: async id => {', '\n  },\n')
    const felder = Array.from(leser.slice(leser.indexOf('return {')).matchAll(/^ {8}([a-zA-Z]+):/gm)).map(m => m[1])
    expect(felder).toEqual(['thema', 'antwort', 'am', 'erklaertVon', 'unterschrift', 'wortlaut', 'gefragtBis'])
    for (const feld of felder) {
      expect(auskunftsfeldBekannt('einwilligungen', feld), feld).toBe(true)
      expect(/^[a-zäöü]|[a-zäöü][A-ZÄÖÜ]|_/.test(auskunftsfeld('einwilligungen', feld)), feld).toBe(false)
    }
    expect(auskunftsfeld('einwilligungen', 'antwort')).toBe('Antwort')
    expect(auskunftsfeld('einwilligungen', 'am')).toBe('Erklärt am')
  })

  it('GEGENPROBE: anderswo heißt „antwort" weiter, was es dort ist', () => {
    expect(auskunftsfeld('meldungen', 'antwort')).toBe('Antwort der Eltern')
    expect(auskunftsfeld('zugriffe', 'am')).toBe('Zeitpunkt')
  })

  it('„widerrufen" wird je Thema gerechnet — das Ja zu einem Thema macht das Nein zu einem anderen nicht zum Widerruf', () => {
    const leser = zwischen(konzept, 'KindEinwilligung: async id => {', '\n  },\n')
    expect(leser).toContain('themaIds.flatMap(t => Array.from(widerrufe(zeilen.filter(z => z.themaId === t))))')
  })

  it('der Aufräumbericht hat für die Zahl ein Wort', () => {
    expect(konzept).toContain('einwilligungenGeloescht: number')
    expect(lies('src/components/kita/KitaFristen.tsx')).toContain("einwilligungenGeloescht: 'Antworten auf Einwilligungen gelöscht'")
  })
})

describe('§366 Wer einwilligt, sagt, welchen Text er gelesen hat', () => {
  const thema = { titel: 'Fotos im Gruppenraum', text: 'Wir hängen Fotos der Kinder auf.\n\nNur im Haus.' }
  const route = lies('src/app/api/eltern/einwilligungen/route.ts')
  const post = route.slice(route.indexOf('export async function POST'))
  const daten = lies('src/lib/kita/einwilligungsdaten.ts')
  const jaBlock = () => zwischen(post, "if (antwort === 'ja') {", 'const { tag } = jetztImBetrieb()')
  const antworten = () => zwischen(daten, 'export async function einwilligungAntworten(', '\n}\n')

  it('die Fassung: sechzehn Stellen — dieselbe für denselben Titel und Text', () => {
    expect(istFassung(themaFassung(thema))).toBe(true)
    expect(themaFassung({ ...thema })).toBe(themaFassung(thema))
  })

  it('sie ändert sich mit dem Titel und mit dem Text — schon mit einem Zeichen', () => {
    expect(themaFassung({ ...thema, titel: `${thema.titel}.` })).not.toBe(themaFassung(thema))
    expect(themaFassung({ ...thema, text: `${thema.text}.` })).not.toBe(themaFassung(thema))
  })

  it('Titel und Text lassen sich nicht gegeneinander verschieben', () => {
    expect(themaFassung({ titel: 'ab', text: 'c' })).not.toBe(themaFassung({ titel: 'a', text: 'bc' }))
  })

  it('nur Titel und Text gehen hinein — „die Gruppe sieht den Stand" und alles andere an der Zeile nicht', () => {
    const zeile = { ...thema, id: 't1', fuerGruppe: true, beendetAm: null, updatedAt: new Date(0) }
    expect(themaFassung(zeile)).toBe(themaFassung(thema))
    const umgestellt = { ...zeile, fuerGruppe: false, updatedAt: new Date(1) }
    expect(themaFassung(umgestellt)).toBe(themaFassung(thema))
  })

  it('Eltern bekommen zu jedem Thema die Fassung — gerechnet aus dem Thema, wie es dasteht', () => {
    const s = zwischen(daten, 'export async function einwilligungenFuerEltern(', '\n}\n')
    expect(s).toContain('themaId: t.id, titel: t.titel, text: t.text, fassung: themaFassung(t),')
  })

  it('die Schnittstelle: ohne Fassung kein Ja — und verglichen wird VOR dem Namen und VOR dem Kennwort', () => {
    expect(route.indexOf('export async function POST')).toBeGreaterThan(0)
    const stellen = [
      'if (!istFassung(b.fassung)) {', "{ code: 'FASSUNG_FEHLT' }", 'if (themaFassung(thema) !== b.fassung) return fehler(TEXT_GEAENDERT.text, TEXT_GEAENDERT.status',
      'namePruefen(b.name, gefuehrt)', 'await kennwortBestaetigen(',
    ].map(x => jaBlock().indexOf(x))
    for (const x of stellen) expect(x).toBeGreaterThan(0)
    expect(stellen).toEqual([...stellen].sort((x, y) => x - y))
    // Verglichen wird mit dem Thema, das eben gelesen wurde — Titel und Text müssen dafür mitkommen.
    expect(post).toContain('select: { id: true, beendetAm: true, titel: true, text: true },')
  })

  it('… und reicht sie weiter: Unter der Sperre wird noch einmal verglichen — nach dem Thema, vor dem Schreiben', () => {
    expect(post).toContain('fassung: istFassung(b.fassung) ? b.fassung : undefined,')
    const stellen = [
      'await aktenfelderSperren(db, e.customerId)', 'if (thema.beendetAm) return THEMA_BEENDET',
      'themaFassung(thema) !== e.fassung) return TEXT_GEAENDERT', 'await db.kindEinwilligung.create(',
    ].map(x => antworten().indexOf(x))
    for (const x of stellen) expect(x).toBeGreaterThan(0)
    expect(stellen).toEqual([...stellen].sort((x, y) => x - y))
  })

  it('das Nein sieht die Fassung nicht an — weder in der Schnittstelle noch in der Datenschicht', () => {
    expect(antworten()).toContain("if (e.antwort === 'ja' && themaFassung(thema) !== e.fassung) return TEXT_GEAENDERT")
    // In der Schnittstelle steht beides nur im Block des Ja.
    expect(jaBlock()).toContain('themaFassung(thema) !== b.fassung')
    expect(post.split('themaFassung(thema)').length - 1).toBe(1)
    expect(post.split("'FASSUNG_FEHLT'").length - 1).toBe(1)
  })

  it('die Meldung sagt, was zu tun ist — und dass noch nicht eingewilligt ist', () => {
    expect(TEXT_GEAENDERT.status).toBe(409)
    expect(TEXT_GEAENDERT.grund).toBe('text_geaendert')
    expect(TEXT_GEAENDERT.text).toContain('noch einmal')
    expect(TEXT_GEAENDERT.text).toContain('eingewilligt ist noch nicht')
  })
})

describe('§366 Unter der Sperre wird noch einmal gelesen (Quelltext)', () => {
  const daten = lies('src/lib/kita/einwilligungsdaten.ts')

  it('wer antwortet, muss JETZT sorgeberechtigt sein — gelesen nach der Sperre, geprüft vor dem Schreiben', () => {
    const s = zwischen(daten, 'export async function einwilligungAntworten(', '\n}\n')
    const stellen = [
      'await aktenfelderSperren(db, e.customerId)', 'const konten = kontenVon(await sorgeberechtigte(db, e.customerId, [kind.id]), kind.id)',
      "if (!konten.includes(e.userId)) return { ok: false as const, status: 404, grund: 'nicht_gefunden', text: 'Kind nicht gefunden' }",
      'await db.kindEinwilligung.create(',
    ].map(x => s.indexOf(x))
    for (const x of stellen) expect(x).toBeGreaterThan(0)
    expect(stellen).toEqual([...stellen].sort((x, y) => x - y))
    // Gelesen über die Transaktion, nicht daneben.
    expect(s).not.toContain('sorgeberechtigte(prisma,')
  })

  it('ein Thema ändern: was nicht mitgeschickt ist, wird unter der Sperre aus der Zeile ergänzt, die DORT gelesen ist', () => {
    const s = zwischen(daten, 'export async function themaAendern(', '\n}\n')
    const anfang = s.indexOf('prisma.$transaction(async db => {')
    expect(anfang).toBeGreaterThan(0)
    const transaktion = s.slice(anfang)
    expect(transaktion).toContain('const p = eingabe(t)')
    // Nichts von dem, was VOR der Sperre gelesen oder gerechnet wurde, kommt in der Transaktion noch vor.
    expect(transaktion).not.toMatch(/\bvorab\b|\bv\.wert\b|\btextNeu\b/)
    // Und davor wird nichts gespeichert.
    expect(s.slice(0, anfang)).not.toMatch(/\.update\(|\.create\(|\.delete\(/)
  })
})

/*
 * §367 Die Seite der Leitung. Was ein Mensch auf dem Bildschirm vorfindet,
 * zeigt `pruefungen/browser/kita-einwilligungen.mjs` — die läuft aber nur
 * hier, nicht im automatischen Lauf. Diese Wächter halten dort fest, woran
 * die Seite hängt.
 */
describe('§367 Die Sätze an die Leitung stehen in der Sie-Form', () => {
  it('die Eingabeprüfung eines Themas sagt „Sie"', () => {
    expect(themaPruefen({})).toEqual({ ok: false, text: 'Bitte geben Sie dem Thema einen Titel — etwa „Fotos im Gruppenraum".' })
    expect(themaPruefen({ titel: 'Fotos' })).toEqual({
      ok: false, text: 'Bitte schreiben Sie dazu, worin die Eltern einwilligen — das ist der Text, unter den sie ihren Namen setzen.',
    })
  })

  it('auch die Sätze zu dreißig offenen Themen und zum feststehenden Text — und nirgends ein „du"', () => {
    const daten = lies('src/lib/kita/einwilligungsdaten.ts'), regeln = lies('src/lib/kita/einwilligung.ts')
    expect(daten).toContain('Bitte beenden Sie eines, bevor Sie ein neues anlegen.')
    expect(daten).toContain("'anderes fragen wollen: Beenden Sie das Thema und legen Sie ein neues an; die Eltern werden dann neu gefragt.'")
    for (const quelle of [daten, regeln]) expect(quelle).not.toMatch(/\b(du|dir|dich|dein|deine|deinen|willst|kannst)\b/)
  })
})

describe('§367 Die Seite der Leitung (Quelltext)', () => {
  const seite = lies('src/components/kita/KitaEinwilligungen.tsx')
  /** Ohne Kommentare — damit ein Wort in einer Erklärung nicht als Programm zählt. */
  const programm = seite.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

  it('die Maske schickt beim Ändern nur, was sich seit dem Öffnen geändert hat — und ohne Änderung nichts', () => {
    const s = zwischen(seite, 'const speichern = async (trotzdem: boolean) => {', '\n  }\n')
    expect(s).toContain('...(maske.titel !== maske.vorher.titel ? { titel: maske.titel } : {}),')
    expect(s).toContain('...(maske.text !== maske.vorher.text ? { text: maske.text } : {}),')
    expect(s).toContain("r = await anfrage(`/api/kita/einwilligungen/${maske.id}`, 'PATCH', { ...geaendert, ...dennoch })")
    // Genau EIN PATCH in dieser Funktion — keiner daneben, der Titel und Text ungefragt mitnimmt.
    expect(s.match(/'PATCH'/g)).toHaveLength(1)
    const leer = s.indexOf('if (Object.keys(geaendert).length === 0) {'), patch = s.indexOf("'PATCH'")
    expect(leer).toBeGreaterThan(0)
    expect(leer).toBeLessThan(patch)
  })

  it('die Seite spricht nur mit der Schnittstelle der Themen — eine Antwort kann sie nicht eintragen', () => {
    const pfade = Array.from(programm.matchAll(/anfrage\((`[^`]*`|'[^']*')/g)).map(m => m[1].slice(1, -1))
    // Sieben seit §369 (davor sechs): Dazugekommen ist das Umschalten der Freigabe für die Gruppe.
    expect(pfade).toHaveLength(7)
    for (const p of pfade) expect(p).toMatch(/^\/api\/kita\/einwilligungen(\/\$\{[a-z.]+\})?$/)
    expect(programm).not.toContain('/api/eltern/')
    expect(programm).not.toMatch(/antwort: '(ja|nein)'/)
    // Und kein `fetch` an `anfrage` vorbei.
    expect(programm.match(/\bfetch\(/g)).toHaveLength(1)
  })

  /*
   * §369 — UMGEDREHT. Bis dahin stand hier: „Die Gruppe sieht den Stand" bietet die Seite nicht an, solange es
   * die Ansicht dazu nicht gibt (`not.toContain('fuerGruppe')`, kein Haken). Das war richtig, solange der Haken
   * nichts bewirkt hätte: Eine Leitung, die ihn setzt und glaubt, die Gruppe wisse nun Bescheid, wäre getäuscht
   * gewesen. Seit §369 gibt es die Ansicht (`Gruppeneinwilligungen`) — nun wäre es falsch, ihn NICHT anzubieten.
   */
  it('§369 „Die Gruppe sieht, ob eingewilligt ist": ein Haken in der Maske — beim Anlegen geht er immer mit, beim Ändern nur, wenn er sich geändert hat', () => {
    const s = zwischen(seite, 'const speichern = async (trotzdem: boolean) => {', '\n  }\n')
    expect(s).toContain('...(maske.fuerGruppe !== maske.vorher.fuerGruppe ? { fuerGruppe: maske.fuerGruppe } : {}),')
    expect(s).toContain('locationId: maske.locationId, titel: maske.titel, text: maske.text, fuerGruppe: maske.fuerGruppe, ...dennoch,')
    // Ein neues Thema beginnt OHNE den Haken: Freigeben ist eine Entscheidung, kein Vorschlag.
    expect(programm).toContain("titel: '', text: '', fuerGruppe: false, vorher: null })")
    // Beim Bearbeiten steht da, was gilt — und dasselbe als Vergleichswert.
    expect(programm).toContain('fuerGruppe: t.fuerGruppe,\n      vorher: { titel: t.titel, text: t.text, fuerGruppe: t.fuerGruppe },')
    expect(programm.match(/type="checkbox"/g)).toHaveLength(1)
    expect(programm).toContain('<input type="checkbox" id="thema-gruppe"')
    expect(programm).toContain('checked={maske.fuerGruppe}')
  })

  it('§369 das Umschalten in der Zeile schickt NUR dieses Feld, mit dem Zielwert — und freigegeben wird nur aus der Rückfrage', () => {
    const s = zwischen(seite, 'const gruppeSchalten = async (t: Zeile, an: boolean) => {', '\n  }\n')
    expect(s).toContain("await anfrage(`/api/kita/einwilligungen/${t.id}`, 'PATCH', { fuerGruppe: an })")
    expect(s.match(/anfrage\(/g)).toHaveLength(1)
    // Nach einem Nein des Servers wie nach einem Ja: neu laden — die Zeile zeigt dann, was gilt.
    expect(s).toContain('await laden()')
    // Genau zwei Aufrufe: „nicht mehr zeigen" sofort (false), „freigeben" aus der Rückfrage (true). Nirgends
    // ein `!t.fuerGruppe`: Wer auf eine veraltete Zeile tippt, schaltete sonst das Gegenteil dessen, was dasteht.
    const aufrufe = programm.match(/gruppeSchalten\([^)]*\)/g) ?? []
    expect([...aufrufe].sort()).toEqual(['gruppeSchalten(freigeben, true)', 'gruppeSchalten(t, false)'])
    expect(programm).toContain('onClick={() => (t.fuerGruppe ? void gruppeSchalten(t, false) : setFreigeben(t))}')
    expect(programm).toContain('open={!!freigeben} onClose={() => setFreigeben(null)} onConfirm={() => { if (freigeben) void gruppeSchalten(freigeben, true) }}')
  })

  /** Die 160 Zeichen vor einer Marke — dort steht die Bedingung, unter der etwas erscheint. */
  const davor = (marke: string) => {
    const i = programm.indexOf(marke)
    expect(i, `Marke fehlt: ${marke}`).toBeGreaterThan(0)
    return programm.slice(i - 160, i)
  }

  it('§369 freigeben und zurücknehmen gibt es nur bei einem offenen Thema — und nur dort steht, dass die Gruppe es sieht', () => {
    expect(davor('data-kita="thema-gruppe-schalten"')).toContain('{!t.beendetAm && (')
    expect(davor('data-kita="thema-gruppe"')).toContain('{!t.beendetAm && t.fuerGruppe && (')
  })

  it('„Bearbeiten" gibt es nur ohne Antworten bei einem offenen Thema, „Beenden" nur bei einem offenen, „Löschen" nur ohne Antworten', () => {
    expect(davor('data-kita="thema-bearbeiten"')).toContain('{!t.beendetAm && t.antworten === 0 && (')
    expect(davor('data-kita="thema-beenden"')).toContain('{!t.beendetAm && (')
    expect(davor('data-kita="thema-loeschen"')).toContain('{t.antworten === 0 && (')
  })

  it('der Reiter steht bei der Leitung hinter den Abstimmungen und vor den Kindern', () => {
    const leitung = lies('src/components/kita/KitaLeitung.tsx')
    expect(leitung).toContain("['heute', 'Heute'], ['gruppenbuch', 'Gruppenbuch'], ['termine', 'Termine'], ['abstimmungen', 'Abstimmungen'],\n          ['einwilligungen', 'Einwilligungen'], ['kinder', 'Kinder'],")
    expect(leitung).toContain("{reiter === 'einwilligungen' && <KitaEinwilligungen />}")
  })
})

describe('§368 Was nach dem Antworten dasteht — aus der Antwort des Servers', () => {
  it('ein Ja, das gilt: „eingewilligt"', () => {
    expect(gespeichertInWorten('Anna', 'Fotos', 'ja', { stand: 'ja' }))
      .toBe('Ihre Einwilligung ist gespeichert. Für Anna gilt jetzt: eingewilligt — „Fotos“.')
  })

  it('ein Ja, gegen das ein anderes Nein steht: gespeichert — und es gilt TROTZDEM „nicht eingewilligt"', () => {
    const satz = gespeichertInWorten('Anna', 'Fotos', 'ja', { stand: 'nein' })
    expect(satz).toBe('Ihre Einwilligung ist gespeichert. Für Anna gilt „Fotos“ trotzdem als nicht eingewilligt: '
      + 'Jemand anderes, der sorgeberechtigt ist, hat nicht eingewilligt.')
    // Der Satz darf nicht nach „es gilt" klingen: kein „gilt jetzt: eingewilligt".
    expect(satz).not.toContain('gilt jetzt: eingewilligt')
  })

  it('ein Ja ohne Auskunft, was gilt: Der Satz behauptet darüber nichts', () => {
    for (const ergebnis of [{}, { stand: 'offen' }, { stand: null }, { stand: 'JA' }]) {
      const satz = gespeichertInWorten('Anna', 'Fotos', 'ja', ergebnis)
      expect(satz).toBe('Ihre Einwilligung ist gespeichert — „Fotos“.')
      expect(satz).not.toContain('gilt')
    }
  })

  it('ein Nein nach einem Ja heißt Widerruf, ein Nein ohne Ja nicht', () => {
    expect(gespeichertInWorten('Ben', 'Fotos', 'nein', { widerruf: true, stand: 'nein' }))
      .toBe('Ihr Widerruf ist gespeichert. Für Ben gilt ab jetzt: nicht eingewilligt — „Fotos“.')
    expect(gespeichertInWorten('Ben', 'Fotos', 'nein', { widerruf: false, stand: 'nein' }))
      .toBe('Gespeichert: Sie willigen nicht ein. Für Ben gilt: nicht eingewilligt — „Fotos“.')
    // Nur ein wörtliches `true` ist ein Widerruf — kein Text, keine 1.
    for (const widerruf of ['true', 1, undefined, null]) {
      expect(gespeichertInWorten('Ben', 'Fotos', 'nein', { widerruf })).toContain('Sie willigen nicht ein')
    }
  })

  it('dieselbe Antwort noch einmal: „es hat sich nichts geändert" — beim Ja wie beim Nein, und nur bei einem wörtlichen `true`', () => {
    const satz = 'Das war schon Ihre Antwort zu „Fotos“ — es hat sich nichts geändert.'
    expect(gespeichertInWorten('Anna', 'Fotos', 'ja', { unveraendert: true, stand: 'ja' })).toBe(satz)
    expect(gespeichertInWorten('Anna', 'Fotos', 'nein', { unveraendert: true, stand: 'nein' })).toBe(satz)
    expect(gespeichertInWorten('Anna', 'Fotos', 'ja', { unveraendert: 'true', stand: 'ja' })).toContain('ist gespeichert')
    expect(gespeichertInWorten('Anna', 'Fotos', 'ja', { unveraendert: false, stand: 'ja' })).toContain('ist gespeichert')
  })
})

describe('§368 Die Seite der Eltern (Quelltext)', () => {
  const seite = lies('src/components/eltern/ElternEinwilligung.tsx')
  /** Ohne Kommentare — damit ein Wort in einer Erklärung nicht als Programm zählt. */
  const programm = seite.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const kinder = lies('src/components/eltern/MeineKinder.tsx')

  it('geschickt wird die Fassung dessen, was im Fenster STEHT — nie die, die die Seite nachgeladen hat', () => {
    const s = zwischen(seite, 'const senden = async () => {', '\n  }\n')
    expect(s).toContain("? { kindId: kind.kindId, themaId, antwort: 'ja', fassung: gelesen.fassung, name, passwort }")
    expect(s).not.toContain('frisch.fassung')
    // `frisch.fassung` kommt im Programm genau dreimal vor: beim Festhalten, beim Vergleich, beim Aufrufen des neuen Textes.
    expect(programm.match(/frisch\.fassung/g)).toHaveLength(3)
    expect(programm).toContain('const neuerTextDa = frisch.fassung !== gelesen.fassung')
  })

  it('gezeigt wird Titel und Text, wie sie beim Öffnen dastanden — der Satz kommt aus derselben Funktion wie beim Server', () => {
    expect(programm).toContain("{einwilligungWortlaut(vorname, gelesen, 'ja')}")
    expect(programm).toContain("{einwilligungWortlaut(vorname, gelesen, 'nein', davorJa)}")
    expect(programm.match(/einwilligungWortlaut\(/g)).toHaveLength(2)
    expect(programm).toContain('{gelesen.text}')
    // Der frische Titel und der frische Text stehen nur da, wo sie FESTGEHALTEN werden: beim Öffnen und bei „Neuen Text anzeigen".
    expect(programm.match(/frisch\.text/g)).toHaveLength(2)
    expect(programm.match(/frisch\.titel/g)).toHaveLength(2)
    const zeigen = zwischen(seite, 'const neuenTextZeigen = () => {', '\n  }\n')
    expect(zeigen).toContain('setGelesen({ titel: frisch.titel, text: frisch.text, fassung: frisch.fassung })')
    // Name und Kennwort standen unter einem anderen Satz.
    expect(zeigen).toContain("setSchritt(1); setName(''); setPasswort(''); setFehler('')")
  })

  it('das Nein schickt weder Namen noch Kennwort, und sein Schritt hat kein Feld', () => {
    const s = zwischen(seite, 'const senden = async () => {', '\n  }\n')
    expect(s).toContain(": { kindId: kind.kindId, themaId, antwort: 'nein' })")
    const nein = zwischen(seite, "if (wahl === 'nein') {", '\n  }\n')
    expect(nein).not.toContain('<Input')
    expect(nein).not.toContain('passwort')
  })

  it('das Fenster spricht nur mit der Schnittstelle der Eltern — und an genau einer Stelle', () => {
    expect(programm.match(/\bfetch\(/g)).toHaveLength(1)
    expect(programm).toContain("await fetch('/api/eltern/einwilligungen', {")
    expect(programm).not.toContain('/api/kita/')
  })

  it('wird gesendet, schließt weder das Kreuz noch „Abbrechen" das Fenster — und jedes Fenster schließt über diese eine Stelle', () => {
    expect(programm).toContain('const schliessen = () => { if (!sendet) onSchliessen() }')
    expect(programm.match(/onSchliessen\(\)/g)).toHaveLength(1)
    const fenster = programm.match(/<Modal open onClose=\{([a-zA-Z]+)\}/g) ?? []
    expect(fenster).toHaveLength(5)
    for (const f of fenster) expect(f).toBe('<Modal open onClose={schliessen}')
  })

  it('ein Nachladen, das scheitert, während das Fenster offen ist, nimmt dem Fenster nicht den Boden', () => {
    expect(kinder).toContain('formOffen.current = erklaerenStand !== null || einwilligenStand !== null')
    expect(kinder).toContain('else if (!formOffen.current) setEinwilligungen(null)')
  })

  it('das Fenster wird je Kind und Thema neu eingehängt — sonst hielte es fest, was beim VORIGEN Öffnen dastand', () => {
    expect(kinder).toContain('key={`${einwilligenFuer.kindId}:${einwilligenFuer.themaId}`}')
    expect(kinder).toContain('{einwilligenFuer && einwilligenStand && (')
  })
})

describe('§369 Die Gruppe sieht, ob eingewilligt ist (Quelltext)', () => {
  /** Ohne Kommentare — damit ein Wort in einer Erklärung nicht als Programm zählt. */
  const ohneKommentare = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const weg = ohneKommentare(lies('src/app/api/kita/gruppe/einwilligungen/route.ts'))
  const liste = ohneKommentare(lies('src/app/api/kita/gruppe/route.ts'))
  // §359 Was die Liste enthält, stellt seitdem EINE Stelle zusammen — für die Liste und für die Abfrage nach ihrem Stand.
  const inhalt = ohneKommentare(lies('src/lib/kita/listeninhalt.ts'))
  const daten = lies('src/lib/kita/einwilligungsdaten.ts')
  const fenster = lies('src/components/kita/Gruppeneinwilligungen.tsx')
  const fensterProgramm = ohneKommentare(fenster)

  it('die Schnittstelle: erst das Team, dann der Zugang zur Gruppe, dann erst gelesen — und ohne Notausgang', () => {
    const team = weg.indexOf('const k = await requireKita(req, KITA_TEAM)')
    const zugang = weg.indexOf('const z = await gruppenzugang(k, {')
    const zu = weg.indexOf('if (!z.offen) return z.antwort')
    const lesen = weg.indexOf('await einwilligungenFuerGruppe({')
    expect(team).toBeGreaterThan(0)
    expect(zugang).toBeGreaterThan(team)
    expect(zu).toBeGreaterThan(zugang)
    expect(lesen).toBeGreaterThan(zu)
    // Der Notausgang ist für die Tür da — nicht für die Frage, ob fotografiert werden darf.
    expect(weg).not.toContain('notausgang')
    // Haus und Gruppe kommen aus dem geprüften Zugang, nicht aus der Anfrage.
    expect(weg).toContain('customerId: k.customerId, locationId: z.unit.locationId, unitId: z.unit.id, heute: jetztImBetrieb().tag,')
  })

  it('jedes Öffnen steht im Zugriffsprotokoll, mit der Gruppe — aber nur, wenn es etwas zu sehen gab', () => {
    expect(weg).toContain("if (themen.length > 0) await zugriffFesthalten(k, 'einwilligungsstand', { unitId: z.unit.id })")
    expect(weg.match(/zugriffFesthalten\(/g)).toHaveLength(1)
    expect(ZUGRIFFSARTEN.einwilligungsstand.leitung).toBe('Stand der Einwilligungen einer Gruppe geöffnet')
    expect(ZUGRIFFSARTEN.einwilligungsstand.eltern).toBe('In der Gruppe wurde nachgesehen, wozu für die Kinder eingewilligt ist')
  })

  it('die Tagesliste sagt nur, OB es etwas zu sehen gibt — den Stand lädt sie nicht, und dafür hält sie nichts fest', () => {
    expect(inhalt).toContain('mitEinwilligungen: await gruppeSiehtEinwilligungen(k.customerId, z.unit.locationId),')
    for (const quelle of [liste, inhalt]) {
      expect(quelle).not.toContain('einwilligungenFuerGruppe')
      expect(quelle).not.toContain("'einwilligungsstand'")
    }
    const ob = zwischen(daten, 'export async function gruppeSiehtEinwilligungen(', '\n}\n')
    expect(ob).toContain('prisma.kitaEinwilligungsthema.count({ where: { customerId, locationId, beendetAm: null, fuerGruppe: true } }) > 0')
  })

  it('gelesen werden nur OFFENE, FREIGEGEBENE Themen des Hauses, nur die Kinder der Gruppe von heute — und der Stand kommt aus der einen Regel', () => {
    const f = zwischen(daten, 'export async function einwilligungenFuerGruppe(e: {', '\n}\n')
    expect(f).toContain('where: { customerId: e.customerId, locationId: e.locationId, beendetAm: null, fuerGruppe: true },')
    expect(f).toContain('await kinderDerGruppe(e.unitId, e.heute)')
    expect(f).toContain('eingewilligt: einwilligungsstand(')
    expect(f).toContain(") === 'ja',")
  })

  /*
   * Die Gruppe hat der Aufrufer geprüft (`gruppenzugang`) — sie gehört dem Träger. Diese drei Stellen sind die
   * ZWEITE Sicherung. An der Schnittstelle lässt sich ihr Fehlen nicht zeigen (dort greift die erste); deshalb
   * hält sie nur dieser Wächter fest.
   */
  it('der Träger wird beim Lesen noch einmal verlangt — bei den Kindern, den Antworten und den Sorgeberechtigten', () => {
    const f = zwischen(daten, 'export async function einwilligungenFuerGruppe(e: {', '\n}\n')
    expect(f).toContain('(await kinderDerGruppe(e.unitId, e.heute)).filter(k => k.customerId === e.customerId)')
    expect(f).toContain('where: { customerId: e.customerId, themaId: { in: themen.map(t => t.id) }, kindId: { in: ids } },')
    expect(f).toContain('sorgeberechtigte(prisma, e.customerId, ids),')
  })

  it('das Fenster: Was dasteht, verschwindet, BEVOR neu geladen wird — und nur die Antwort auf die letzte Anfrage zählt', () => {
    // §383: Gefragt wird über `abruf` (am Gruppengerät trägt er den Kopf des Geräts, `lib/kita/abruf.ts`) — vorher stand hier `fetch`.
    const l = zwischen(fenster, 'const laden = useCallback(async (vonSelbst = false) => {', '\n  }, [unitId, abruf])')
    const leeren = l.indexOf('setStand(null)'), holen = l.indexOf('await abruf(')
    expect(leeren).toBeGreaterThan(0)
    expect(leeren).toBeLessThan(holen)
    expect(l).toContain('const meiner = ++lauf.current')
    // MIT dem Zeilenanfang: Vor `setStand(neu)` steht keine Bedingung — nach einem Fehler ist `neu` leer, und
    // genau das wird gesetzt. Bis zur Gegenprobe G16 stand hier nur der Befehl selbst; ein davorgesetztes
    // `if (neu)` (der alte Stand bliebe nach einem Fehler stehen) enthielt ihn weiter und fiel nicht auf.
    const letzter = l.indexOf('if (meiner !== lauf.current) return'), setzen = l.indexOf('\n    setStand(neu); setFehler(grund); setLaedt(false)')
    expect(letzter).toBeGreaterThan(holen)
    expect(setzen).toBeGreaterThan(letzter)
    // Ein Stand kommt nur aus einer Antwort, die in Ordnung war — nach einem Fehler bleibt `neu` leer.
    expect(l).toContain('if (r.ok && Array.isArray(d.themen)) neu = { themen: d.themen as Thema[], um: uhrzeit(new Date()) }')
    expect(fensterProgramm.match(/\babruf\(/g)).toHaveLength(1)
  })

  it('jedes Öffnen lädt neu, das Schließen hebt nichts auf — und zurück in der App wird neu geladen', () => {
    expect(fensterProgramm).toContain('const oeffnen = () => { setOffen(true); void laden() }')
    expect(fensterProgramm).toContain("const schliessen = () => { lauf.current++; setOffen(false); setStand(null); setFehler(''); setLaedt(false) }")
    expect(fensterProgramm).toContain("const sichtbar = () => { if (document.visibilityState === 'visible') void laden(true) }")
    expect(fensterProgramm).toContain('<Modal open={offen} onClose={schliessen} title="Einwilligungen" size="lg">')
  })

  it('über den Notausgang gibt es keinen Knopf — und der äußere Baustein hält keinen Zustand, der einen Wechsel überlebte', () => {
    const aussen = zwischen(fenster, 'export function Gruppeneinwilligungen({ unitId, weg }: {', '\nfunction Einwilligungsstand(')
    const zu = aussen.indexOf("if (weg === 'notausgang') {"), innen = aussen.indexOf("return <Einwilligungsstand key={unitId ?? ''} unitId={unitId} />")
    expect(zu).toBeGreaterThan(0)
    expect(innen).toBeGreaterThan(zu)
    expect(aussen).not.toMatch(/use(State|Ref|Effect|Callback)\(/)
    expect(aussen).not.toContain('einwilligungsstand-oeffnen')
    // In die Liste kommt es nur, wenn der Server sagt, dass es etwas zu sehen gibt.
    expect(lies('src/components/kita/Gruppenliste.tsx')).toContain('{liste.mitEinwilligungen && <Gruppeneinwilligungen unitId={unitId} weg={liste.weg} />}')
  })

  it('Eltern erfahren es: Ihre Schnittstelle sagt, ob die Gruppe es sieht — und der Satz im Fenster kommt aus dem FRISCHEN Stand', () => {
    const f = zwischen(daten, 'export async function einwilligungenFuerEltern(e: {', '\n}\n')
    expect(f).toContain('fassung: themaFassung(t), fuerGruppe: t.fuerGruppe,')
    const seite = ohneKommentare(lies('src/components/eltern/ElternEinwilligung.tsx'))
    expect(seite).toContain('{frisch.fuerGruppe && (')
    // Einmal im Typ, einmal an dieser Stelle — nicht aus `gelesen`: Das hält fest, was beim Öffnen dastand.
    expect(seite.match(/fuerGruppe/g)).toHaveLength(2)
  })
})

describe('§371 Die Akte des Kindes: jede Antwort — und welche zählt', () => {
  const z = (id: string, userId: string, antwort: Antwort, minute: number) => ({ id, ...zeile(userId, antwort, minute) })
  const beide = ['mutter', 'vater']
  /** „1 2! 3!w": die Antworten in ihrer Reihenfolge; `!` zählt, `w` ist ein Widerruf. */
  const bild = (v: readonly { id: string; zaehlt: boolean; widerruf: boolean }[]) =>
    v.map(a => `${a.id}${a.zaehlt ? '!' : ''}${a.widerruf ? 'w' : ''}`).join(' ')

  // Die Reihenfolge der Tests ist gewollt: Jeder hält nur fest, was sein Name sagt — die Folgen davor sind so
  // gewählt, dass ein Fehler an der Reihenfolge, am Zählen oder am Widerruf zuerst an SEINEM Test auffällt.
  it('nichts geht verloren und nichts wird umgestellt: so viele Antworten hinaus wie hinein, in derselben Reihenfolge, mit ihren Feldern', () => {
    const rein = [z('c', 'vater', 'nein', 1), z('a', 'mutter', 'ja', 2), z('b', 'vater', 'ja', 3), z('d', 'mutter', 'ja', 4)]
    const v = antwortenImVerlauf(rein, beide, true)
    expect(v.map(a => a.id)).toEqual(['c', 'a', 'b', 'd'])
    expect(v.map(a => `${a.userId}:${a.antwort}:${a.am.toISOString()}`)).toEqual(rein.map(a => `${a.userId}:${a.antwort}:${a.am.toISOString()}`))
  })

  it('je sorgeberechtigtem Konto zählt die neueste Antwort — die anderen stehen da und zählen nicht', () => {
    // Erst Nein, dann Ja: kein Widerruf dabei — der hat seinen eigenen Test.
    const v = antwortenImVerlauf([z('1', 'mutter', 'nein', 1), z('2', 'vater', 'ja', 2), z('3', 'mutter', 'ja', 3)], beide, true)
    expect(bild(v)).toBe('1 2! 3!')
  })

  it('wer nicht (mehr) sorgeberechtigt ist: Die Antwort steht da, zählt aber nicht', () => {
    expect(bild(antwortenImVerlauf([z('1', 'mutter', 'ja', 1), z('2', 'tante', 'nein', 2)], ['mutter'], true))).toBe('1! 2')
  })

  it('GEGENPROBE: dieselbe Antwort zählt, sobald das Konto als sorgeberechtigt gilt', () => {
    expect(bild(antwortenImVerlauf([z('1', 'mutter', 'ja', 1), z('2', 'tante', 'nein', 2)], ['mutter', 'tante'], true))).toBe('1! 2!')
  })

  it('ein Nein nach dem eigenen Ja ist als Widerruf gekennzeichnet — ob es zählt oder nicht', () => {
    expect(bild(antwortenImVerlauf([z('1', 'mutter', 'ja', 1), z('2', 'mutter', 'nein', 2)], beide, true))).toBe('1 2!w')
    // Danach wieder Ja: Der Widerruf zählt nicht mehr, bleibt aber als Widerruf zu lesen.
    expect(bild(antwortenImVerlauf([z('1', 'mutter', 'ja', 1), z('2', 'mutter', 'nein', 2), z('3', 'mutter', 'ja', 3)], beide, true))).toBe('1 2w 3!')
    // GEGENPROBE: Ein erstes Nein ist keiner.
    expect(bild(antwortenImVerlauf([z('1', 'mutter', 'nein', 1)], beide, true))).toBe('1!')
  })

  it('wird nichts mehr geführt, zählt keine', () => {
    const rein = [z('1', 'mutter', 'nein', 1), z('2', 'vater', 'ja', 2), z('3', 'mutter', 'ja', 3)]
    expect(bild(antwortenImVerlauf(rein, beide, false))).toBe('1 2 3')
    // GEGENPROBE: dieselben Antworten, geführt.
    expect(bild(antwortenImVerlauf(rein, beide, true))).toBe('1 2! 3!')
  })

  it('ohne Antworten: leer — und ohne Sorgeberechtigte zählt keine', () => {
    expect(antwortenImVerlauf([], beide, true)).toEqual([])
    expect(bild(antwortenImVerlauf([z('1', 'mutter', 'ja', 1)], [], true))).toBe('1')
  })

  it('EIGENSCHAFT: Aus den Antworten, die zählen, ergibt sich derselbe Stand wie aus allen — und je Konto zählt höchstens eine', () => {
    const konten = ['mutter', 'vater', 'tante']
    const wahl: [string, Antwort][] = konten.flatMap(k => [[k, 'ja'], [k, 'nein']] as [string, Antwort][])
    const sorgen = [[], ['mutter'], ['mutter', 'vater'], ['vater', 'tante'], konten]
    let folgen = 0, mitNein = 0, mitJa = 0, offen = 0
    // Jede Folge aus bis zu vier Antworten: 6 + 36 + 216 + 1296.
    const gehe = (bisher: { id: string; userId: string; antwort: Antwort; am: Date }[]) => {
      if (bisher.length > 0) {
        for (const sorge of sorgen) {
          const v = antwortenImVerlauf(bisher, sorge, true)
          const zaehlen = v.filter(a => a.zaehlt)
          const soll = einwilligungsstand(bisher, sorge)
          expect(einwilligungsstand(zaehlen, sorge), `${bild(v)} · ${sorge.join('+')}`).toBe(soll)
          expect(new Set(zaehlen.map(a => a.userId)).size, bild(v)).toBe(zaehlen.length)
          expect(zaehlen.every(a => sorge.includes(a.userId)), bild(v)).toBe(true)
          // Wer sorgeberechtigt ist und geantwortet hat, von dem zählt GENAU eine.
          expect(zaehlen.length, bild(v)).toBe(sorge.filter(k => bisher.some(a => a.userId === k)).length)
          folgen++
          if (soll === 'nein') mitNein++; else if (soll === 'ja') mitJa++; else offen++
        }
      }
      if (bisher.length === 4) return
      for (const [userId, antwort] of wahl) gehe([...bisher, z(String(bisher.length + 1), userId, antwort, bisher.length + 1)])
    }
    gehe([])
    expect(folgen).toBe((6 + 36 + 216 + 1296) * sorgen.length)
    // Die Eigenschaft ist nicht leer bewiesen: Alle drei Stände kommen vor.
    expect(mitNein).toBeGreaterThan(100)
    expect(mitJa).toBeGreaterThan(100)
    expect(offen).toBeGreaterThan(100)
  })
})

describe('§371 Die Einwilligungen in der Akte (Quelltext)', () => {
  const ohneKommentare = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
  const daten = lies('src/lib/kita/einwilligungsdaten.ts')
  const akte = ohneKommentare(lies('src/app/api/kita/kinder/[id]/route.ts'))
  const abschnitt = ohneKommentare(lies('src/components/kita/Kindereinwilligungen.tsx'))

  it('die Akte liest sie in IHRER Anfrage — nach der Leitung und dem Kind, mit dem Tag des Betriebs — und hält das Öffnen einmal fest', () => {
    const lesen = zwischen(akte, 'export async function GET(', '\nconst tagNach = ')
    const leitung = lesen.indexOf('const k = await requireKita(req, KITA_LEITUNG)')
    const kind = lesen.indexOf('const kind = await kindHolen(k, params.id)')
    const zu = lesen.indexOf('if (kind instanceof NextResponse) return kind')
    const holen = lesen.indexOf('    einwilligungenZumKind(kind, tag),\n')
    expect(leitung).toBeGreaterThan(0)
    expect(kind).toBeGreaterThan(leitung)
    expect(zu).toBeGreaterThan(kind)
    expect(holen).toBeGreaterThan(zu)
    expect(lesen).toContain('\n    einwilligungen,\n')
    expect(lesen.match(/zugriffFesthalten\(/g)).toHaveLength(1)
    expect(lesen).toContain("await zugriffFesthalten(k, 'kontakte', { kindId: kind.id })")
    // Der Tag, mit dem der Server „beendet" entscheidet, ist der, den die Seite als `heute` bekommt.
    expect(lesen).toContain('const { tag } = jetztImBetrieb()')
    expect(lesen).toContain('\n    heute: tag,\n')
  })

  it('die Datenschicht: Themen des Hauses, Antworten DIESES Kindes — beides mit dem Träger', () => {
    const f = zwischen(daten, 'export async function einwilligungenZumKind(', '\n  const konten = kontenVon(sorge, kind.id)')
    expect(f).toContain('where: { customerId: kind.customerId, locationId: kind.locationId },')
    expect(f).toContain('where: { customerId: kind.customerId, kindId: kind.id },')
    expect(f).toContain('sorgeberechtigte(prisma, kind.customerId, [kind.id]),')
  })

  it('die Datenschicht: Geführt wird nur, solange das Kind betreut wird UND das Thema offen ist — sonst kein Stand, niemand „ohne Antwort"', () => {
    const f = zwischen(daten, 'export async function einwilligungenZumKind(', '\nexport async function zahlenJeThema(')
    // Der letzte Tag zählt noch — wie in den Listen (`kinderZumThema`).
    expect(f).toContain('const betreut = !kind.betreuungBis || kind.betreuungBis >= heute')
    expect(f).toContain('const gefuehrt = betreut && !t.beendetAm')
    expect(f).toContain('stand: gefuehrt ? einwilligungsstand(verlauf, konten) : null,')
    expect(f).toContain('ohneAntwort: gefuehrt\n')
  })

  it('die Datenschicht: Was nicht mehr geführt wird, steht nur da, wo es eine Antwort gibt — und zuletzt', () => {
    const f = zwischen(daten, 'export async function einwilligungenZumKind(', '\nexport async function zahlenJeThema(')
    expect(f).toContain('}).filter(z => z.gefuehrt || z.zeile.antworten.length > 0)')
    expect(f).toContain('return [...zeilen.filter(z => z.gefuehrt), ...zeilen.filter(z => !z.gefuehrt)].map(z => z.zeile)')
  })

  it('der Abschnitt hat nichts zum Antippen außer dem Aufklappen — und lädt nichts selbst', () => {
    expect(abschnitt).not.toMatch(/<button|<input|<textarea|<select|<form|<a /)
    expect(abschnitt).not.toMatch(/onClick|onChange|onSubmit|fetch\(|useState|useEffect/)
    // Zwei Zeilen zum Aufklappen, beide mit derselben Klasse.
    expect(abschnitt.match(/<summary /g)).toHaveLength(2)
    expect(abschnitt.match(/<summary className=\{AUFKLAPPEN\}>/g)).toHaveLength(2)
  })

  it('der Abschnitt rechnet nichts nach: „geführt" ist, was der Server mit einem Stand schickt', () => {
    expect(abschnitt).toContain('const gefuehrt = e.stand !== null')
    expect(abschnitt).toContain('const zaehlen = e.antworten.filter(a => a.zaehlt)')
    expect(abschnitt).toContain('const frueher = e.antworten.filter(a => !a.zaehlt)')
    expect(abschnitt).not.toMatch(/einwilligungsstand\(|neuesteJeKonto\(|widerrufe\(/)
  })

  it('die Zeilen zum Aufklappen sind 44 Punkte hoch — hier und im Fenster der Gruppe', () => {
    // 0,875 rem oben und unten (py-3.5) + eine Zeile von 1 rem (text-xs) = 44 Punkte.
    expect(abschnitt).toContain("const AUFKLAPPEN = 'cursor-pointer text-xs font-semibold text-gray-600 py-3.5'")
    // In §369 stand im Fenster der Gruppe `py-1`: 24 Punkte.
    const fenster = lies('src/components/kita/Gruppeneinwilligungen.tsx')
    expect(fenster).toContain('<summary className="cursor-pointer text-xs font-semibold text-gray-600 py-3.5">Wozu genau? — den Text lesen</summary>')
    expect(fenster.match(/<summary /g)).toHaveLength(1)
  })

  it('in der Akte steht der Abschnitt nach den Erklärungen — und „beendet" kommt vom Tag des Servers', () => {
    const seite = lies('src/components/kita/Kinderverwaltung.tsx')
    const erkl = seite.indexOf('<Kindererklaerungen ')
    const einw = seite.indexOf('<Kindereinwilligungen vorname={a.kind.vorname} einwilligungen={a.einwilligungen ?? []}\n')
    expect(erkl).toBeGreaterThan(0)
    expect(einw).toBeGreaterThan(erkl)
    expect(seite).toContain('beendet={!!a.kind.betreuungBis && a.kind.betreuungBis < a.heute} geladenUm={geladenUm} />')
    expect(seite.match(/<Kindereinwilligungen /g)).toHaveLength(1)
  })

  it('von wann der Stand ist: Die Uhrzeit wird im selben Zug gesetzt wie die Daten der Akte — und nur dort', () => {
    const seite = lies('src/components/kita/Kinderverwaltung.tsx')
    // Mit dem Zeilenanfang: Ein vorangestelltes `if (…)` enthielte die Anweisung auch.
    expect(seite).toContain("\n    setA(d); setFehler(''); setGeladenUm(new Date().toISOString())\n")
    expect(seite.match(/setGeladenUm\(/g)).toHaveLength(1)
    // Der Abschnitt zeigt sie nur, solange noch jemand antworten kann.
    expect(abschnitt).toContain('{!beendet && geladenUm && (')
    expect(abschnitt).toContain('Stand vom {zeitpunkt(geladenUm)} Uhr. Was Eltern danach antworten, steht hier, wenn die Akte neu geöffnet wird.')
  })
})
