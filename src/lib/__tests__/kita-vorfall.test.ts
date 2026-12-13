import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  VORFALL, vorfallPruefen, nachtragPruefen, vorfallStichtag, tagErlaubt, fuerGruppeSichtbar,
  inhaltPacken, inhaltLesen, UNFALLANZEIGE_HINWEIS, rueckzugPruefen, rueckzugErlaubt,
  ersteHilfeFuerListe, ersteHilfeInWorten, buchjahre,
} from '@/lib/kita/vorfall'
import { KINDER_DATENARTEN, AUFGERAEUMTE_MODELLE, AUSKUNFT_LESER } from '@/lib/kita/loeschkonzept'
import { zugriffFuerEltern, zugriffFuerLeitung } from '@/lib/kita/zugriffsarten'

/*
 * §394 Vorfälle und Erste Hilfe — die Regel. Was die Schnittstelle daraus
 * macht (wer schreibt, wer liest, was der tägliche Lauf löscht), prüft
 * `pruefungen/az-kita-vorfall.mjs` am laufenden Server.
 */

const quelle = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')

const JETZT = { tag: '2026-12-12', uhrzeit: '10:30' }
const GUT = {
  um: '10:05', ort: ' Garten, an der Rutsche ', hergang: 'Beim Rennen gestolpert und auf das Knie gefallen.',
  verletzung: 'Schürfwunde am linken Knie', ersteHilfe: 'Wunde gereinigt, Pflaster', ersthelfer: 'Dana Fischer',
  arzt: false,
}

describe('§394 Eine Eingabe wird geprüft — nichts wird geraten', () => {
  it('eine vollständige Eingabe geht durch: Texte ohne Rand, die Hilfe zur Zeit des Vorfalls, keine Zeugen, Eltern noch nicht informiert', () => {
    const p = vorfallPruefen(GUT, '2026-12-12', JETZT)
    expect(p).toEqual({
      ok: true, um: '10:05', elternInformiert: false,
      inhalt: {
        ort: 'Garten, an der Rutsche', hergang: 'Beim Rennen gestolpert und auf das Knie gefallen.',
        verletzung: 'Schürfwunde am linken Knie', ersteHilfe: 'Wunde gereinigt, Pflaster', hilfeUm: '10:05',
        ersthelfer: 'Dana Fischer', zeugen: null, arzt: false,
      },
    })
  })

  it('fehlt die Uhrzeit bei einem Vorfall von HEUTE, ist es die jetzige', () => {
    const p = vorfallPruefen({ ...GUT, um: undefined }, '2026-12-12', JETZT)
    expect(p.ok && p.um).toBe('10:30')
    expect(p.ok && p.inhalt.hilfeUm).toBe('10:30')
  })

  it('GEGENPROBE: für einen vergangenen Tag muss sie dastehen', () => {
    const p = vorfallPruefen({ ...GUT, um: '' }, '2026-12-11', JETZT)
    expect(p).toMatchObject({ ok: false, feld: 'um' })
  })

  it('eine Uhrzeit in der Zukunft wird für heute abgewiesen — für gestern ist dieselbe Uhrzeit richtig', () => {
    expect(vorfallPruefen({ ...GUT, um: '10:31' }, '2026-12-12', JETZT)).toMatchObject({ ok: false, feld: 'um' })
    expect(vorfallPruefen({ ...GUT, um: '10:30' }, '2026-12-12', JETZT).ok).toBe(true)
    expect(vorfallPruefen({ ...GUT, um: '16:45' }, '2026-12-11', JETZT).ok).toBe(true)
  })

  it('Unsinn als Uhrzeit wird abgewiesen', () => {
    for (const um of ['25:00', '9:5', 'mittags', 1005]) {
      expect(vorfallPruefen({ ...GUT, um }, '2026-12-12', JETZT), String(um)).toMatchObject({ ok: false, feld: 'um' })
    }
  })

  it('die Erste Hilfe hat ihre eigene Uhrzeit — nicht vor dem Vorfall und heute nicht in der Zukunft', () => {
    const p = vorfallPruefen({ ...GUT, hilfeUm: '10:10' }, '2026-12-12', JETZT)
    expect(p.ok && p.inhalt.hilfeUm).toBe('10:10')
    expect(vorfallPruefen({ ...GUT, hilfeUm: '10:04' }, '2026-12-12', JETZT)).toMatchObject({ ok: false, feld: 'hilfeUm' })
    expect(vorfallPruefen({ ...GUT, hilfeUm: '10:31' }, '2026-12-12', JETZT)).toMatchObject({ ok: false, feld: 'hilfeUm' })
    expect(vorfallPruefen({ ...GUT, hilfeUm: '10:31' }, '2026-12-11', JETZT).ok).toBe(true)
    expect(vorfallPruefen({ ...GUT, hilfeUm: 'gleich' }, '2026-12-12', JETZT)).toMatchObject({ ok: false, feld: 'hilfeUm' })
  })

  it('jeder der fünf Pflichttexte fehlt einzeln — und der Fehler nennt sein Feld', () => {
    for (const feld of ['ort', 'hergang', 'verletzung', 'ersteHilfe', 'ersthelfer']) {
      for (const leer of [undefined, null, '', '   ', 7]) {
        const p = vorfallPruefen({ ...GUT, [feld]: leer }, '2026-12-12', JETZT)
        expect(p, `${feld} = ${String(leer)}`).toMatchObject({ ok: false, feld })
      }
    }
  })

  it('zu lang wird abgewiesen, nicht abgeschnitten: 120 Zeichen für den Ort gehen, 121 nicht', () => {
    expect(vorfallPruefen({ ...GUT, ort: 'x'.repeat(120) }, '2026-12-12', JETZT).ok).toBe(true)
    expect(vorfallPruefen({ ...GUT, ort: 'x'.repeat(121) }, '2026-12-12', JETZT)).toMatchObject({ ok: false, feld: 'ort' })
    expect(vorfallPruefen({ ...GUT, hergang: 'x'.repeat(2000) }, '2026-12-12', JETZT).ok).toBe(true)
    expect(vorfallPruefen({ ...GUT, hergang: 'x'.repeat(2001) }, '2026-12-12', JETZT)).toMatchObject({ ok: false, feld: 'hergang' })
  })

  it('Zeugen sind freiwillig: ein Text bleibt, ein leerer wird „keine", etwas anderes wird abgewiesen', () => {
    const mit = vorfallPruefen({ ...GUT, zeugen: ' Jonas Weber ' }, '2026-12-12', JETZT)
    expect(mit.ok && mit.inhalt.zeugen).toBe('Jonas Weber')
    const leer = vorfallPruefen({ ...GUT, zeugen: '  ' }, '2026-12-12', JETZT)
    expect(leer.ok && leer.inhalt.zeugen).toBe(null)
    expect(vorfallPruefen({ ...GUT, zeugen: ['Jonas'] }, '2026-12-12', JETZT)).toMatchObject({ ok: false, feld: 'zeugen' })
    expect(vorfallPruefen({ ...GUT, zeugen: 'x'.repeat(241) }, '2026-12-12', JETZT)).toMatchObject({ ok: false, feld: 'zeugen' })
  })

  it('„ärztliche Behandlung nötig" muss ausdrücklich Ja oder Nein sein — ein fehlendes Häkchen ist kein Nein', () => {
    const { arzt: _weg, ...ohne } = GUT
    expect(vorfallPruefen(ohne, '2026-12-12', JETZT)).toMatchObject({ ok: false, feld: 'arzt' })
    for (const arzt of ['ja', 1, null]) {
      expect(vorfallPruefen({ ...GUT, arzt }, '2026-12-12', JETZT), String(arzt)).toMatchObject({ ok: false, feld: 'arzt' })
    }
    const ja = vorfallPruefen({ ...GUT, arzt: true }, '2026-12-12', JETZT)
    expect(ja.ok && ja.inhalt.arzt).toBe(true)
  })

  it('„Eltern informiert" beim Eintragen: nur ein echtes Ja zählt, und etwas anderes als Ja oder Nein wird abgewiesen', () => {
    const ja = vorfallPruefen({ ...GUT, elternInformiert: true }, '2026-12-12', JETZT)
    expect(ja.ok && ja.elternInformiert).toBe(true)
    const nein = vorfallPruefen({ ...GUT, elternInformiert: false }, '2026-12-12', JETZT)
    expect(nein.ok && nein.elternInformiert).toBe(false)
    expect(vorfallPruefen({ ...GUT, elternInformiert: 'ja' }, '2026-12-12', JETZT)).toMatchObject({ ok: false, feld: 'elternInformiert' })
  })

  it('der Hinweis zur Unfallanzeige entscheidet nichts — er nennt die Leitung', () => {
    expect(UNFALLANZEIGE_HINWEIS).toMatch(/kann .* fällig sein/)
    expect(UNFALLANZEIGE_HINWEIS).toMatch(/entscheidet die Leitung/)
  })
})

describe('§394 Ein Nachtrag ist ein Text — nicht leer, nicht zu lang', () => {
  it('leer und nur Leerzeichen gehen nicht; tausend Zeichen gehen, eines mehr nicht', () => {
    expect(nachtragPruefen('')).toMatchObject({ ok: false })
    expect(nachtragPruefen('   ')).toMatchObject({ ok: false })
    expect(nachtragPruefen(undefined)).toMatchObject({ ok: false })
    expect(nachtragPruefen(42)).toMatchObject({ ok: false })
    expect(nachtragPruefen(' Schwellung ist zurückgegangen. ')).toEqual({ ok: true, text: 'Schwellung ist zurückgegangen.' })
    expect(nachtragPruefen('x'.repeat(1000)).ok).toBe(true)
    expect(nachtragPruefen('x'.repeat(1001)).ok).toBe(false)
  })
})

describe('§394 Fünf Jahre — in ganzen Jahren gerechnet', () => {
  it('die Frist ist fünf Jahre und keine Einstellung', () => {
    expect(VORFALL.aufbewahrungJahre).toBe(5)
  })

  it('am 12.12.2026 gehen die Einträge bis 31.12.2020; am 01.01.2027 die bis 31.12.2021', () => {
    expect(vorfallStichtag('2026-12-12')).toBe('2020-12-31')
    expect(vorfallStichtag('2026-01-01')).toBe('2020-12-31')
    expect(vorfallStichtag('2027-01-01')).toBe('2021-12-31')
  })
})

describe('§394 Für welchen Tag wer einen Vorfall festhält', () => {
  it('die Gruppe für heute', () => {
    expect(tagErlaubt('2026-12-12', '2026-12-12', false)).toEqual({ ok: true })
  })

  it('GEGENPROBE: für gestern nicht (403, nur_heute) — die Leitung schon', () => {
    expect(tagErlaubt('2026-12-11', '2026-12-12', false)).toMatchObject({ ok: false, status: 403, grund: 'nur_heute' })
    expect(tagErlaubt('2026-12-11', '2026-12-12', true)).toEqual({ ok: true })
  })

  it('für morgen niemand (400, zukunft)', () => {
    expect(tagErlaubt('2026-12-13', '2026-12-12', false)).toMatchObject({ ok: false, status: 400, grund: 'zukunft' })
    expect(tagErlaubt('2026-12-13', '2026-12-12', true)).toMatchObject({ ok: false, status: 400, grund: 'zukunft' })
  })

  it('die Leitung trägt bis zum 01.01.2021 zurück nach — für den 31.12.2020 nicht mehr (409, zu_alt): Der nächste Lauf würde ihn löschen', () => {
    expect(tagErlaubt('2021-01-01', '2026-12-12', true)).toEqual({ ok: true })
    expect(tagErlaubt('2020-12-31', '2026-12-12', true)).toMatchObject({ ok: false, status: 409, grund: 'zu_alt' })
  })
})

describe('§394 Was die Gruppe im Dienst sieht', () => {
  const heute = '2026-12-12'

  it('den Eintrag von heute — auch wenn die Eltern schon informiert sind', () => {
    expect(fuerGruppeSichtbar({ datum: heute, elternInformiert: false, zurueckgezogen: false }, heute)).toBe(true)
    expect(fuerGruppeSichtbar({ datum: heute, elternInformiert: true, zurueckgezogen: false }, heute)).toBe(true)
  })

  it('den von gestern nur, solange die Eltern noch nicht informiert sind', () => {
    expect(fuerGruppeSichtbar({ datum: '2026-12-11', elternInformiert: false, zurueckgezogen: false }, heute)).toBe(true)
    expect(fuerGruppeSichtbar({ datum: '2026-12-11', elternInformiert: true, zurueckgezogen: false }, heute)).toBe(false)
  })

  it('einen offenen sieben Tage lang: der vom 05.12. steht noch da, der vom 04.12. nicht mehr', () => {
    expect(VORFALL.offenTage).toBe(7)
    expect(fuerGruppeSichtbar({ datum: '2026-12-05', elternInformiert: false, zurueckgezogen: false }, heute)).toBe(true)
    expect(fuerGruppeSichtbar({ datum: '2026-12-04', elternInformiert: false, zurueckgezogen: false }, heute)).toBe(false)
  })

  it('und keinen aus der Zukunft', () => {
    expect(fuerGruppeSichtbar({ datum: '2026-12-13', elternInformiert: false, zurueckgezogen: false }, heute)).toBe(false)
  })

  it('§395 einen zurückgezogenen sieht sie HEUTE noch (als zurückgezogen) — an den Tagen danach nicht, auch wenn die Eltern nie informiert wurden', () => {
    expect(fuerGruppeSichtbar({ datum: heute, elternInformiert: false, zurueckgezogen: true }, heute)).toBe(true)
    expect(fuerGruppeSichtbar({ datum: '2026-12-11', elternInformiert: false, zurueckgezogen: true }, heute)).toBe(false)
  })
})

describe('§395 Einen Eintrag zurückziehen', () => {
  const um10 = new Date('2026-12-12T10:00:00.000Z')

  it('ohne Begründung geht es nicht: leer und nur Leerzeichen werden abgewiesen; dreihundert Zeichen gehen, eines mehr nicht', () => {
    expect(rueckzugPruefen('')).toMatchObject({ ok: false })
    expect(rueckzugPruefen('   ')).toMatchObject({ ok: false })
    expect(rueckzugPruefen(undefined)).toMatchObject({ ok: false })
    expect(rueckzugPruefen(true)).toMatchObject({ ok: false })
    expect(rueckzugPruefen(' Beim falschen Kind eingetragen. ')).toEqual({ ok: true, grund: 'Beim falschen Kind eingetragen.' })
    expect(rueckzugPruefen('x'.repeat(300)).ok).toBe(true)
    expect(rueckzugPruefen('x'.repeat(301)).ok).toBe(false)
  })

  it('die Leitung darf es jederzeit — auch nach Wochen, auch bei einem fremden Eintrag', () => {
    expect(rueckzugErlaubt({ leitung: true, eigen: false, eingetragenAm: um10, jetzt: new Date('2027-01-20T09:00:00.000Z') })).toBe(true)
  })

  it('wer den Eintrag geschrieben hat, eine halbe Stunde lang: um 10:30 noch, einen Augenblick später nicht mehr', () => {
    expect(VORFALL.rueckzugMinuten).toBe(30)
    expect(rueckzugErlaubt({ leitung: false, eigen: true, eingetragenAm: um10, jetzt: new Date('2026-12-12T10:00:05.000Z') })).toBe(true)
    expect(rueckzugErlaubt({ leitung: false, eigen: true, eingetragenAm: um10, jetzt: new Date('2026-12-12T10:30:00.000Z') })).toBe(true)
    expect(rueckzugErlaubt({ leitung: false, eigen: true, eingetragenAm: um10, jetzt: new Date('2026-12-12T10:30:00.001Z') })).toBe(false)
  })

  it('GEGENPROBE: eine Kollegin nie — auch nicht in der ersten Minute', () => {
    expect(rueckzugErlaubt({ leitung: false, eigen: false, eingetragenAm: um10, jetzt: new Date('2026-12-12T10:00:30.000Z') })).toBe(false)
  })
})

describe('§396 Was die Zeile eines Kindes in der Gruppenliste vom Verbandbuch zeigt', () => {
  const heute = '2026-12-12'

  it('nichts, wenn nichts festgehalten ist', () => {
    expect(ersteHilfeFuerListe([], heute)).toBe(null)
  })

  it('ein Eintrag von heute: die Uhrzeit — und dass die Eltern es noch nicht wissen', () => {
    expect(ersteHilfeFuerListe([{ datum: heute, um: '11:40', elternInformiert: false }], heute)).toEqual({ um: '11:40', offen: true })
  })

  it('sind die Eltern informiert, steht die Uhrzeit weiter da — offen ist nichts mehr', () => {
    expect(ersteHilfeFuerListe([{ datum: heute, um: '11:40', elternInformiert: true }], heute)).toEqual({ um: '11:40', offen: false })
  })

  it('zwei von heute: die Uhrzeit des LETZTEN — und offen, sobald einer offen ist', () => {
    expect(ersteHilfeFuerListe([
      { datum: heute, um: '14:05', elternInformiert: true }, { datum: heute, um: '09:15', elternInformiert: false },
    ], heute)).toEqual({ um: '14:05', offen: true })
  })

  it('einer von gestern, bei dem die Eltern noch nicht informiert sind: keine Uhrzeit, aber offen', () => {
    expect(ersteHilfeFuerListe([{ datum: '2026-12-11', um: '15:30', elternInformiert: false }], heute)).toEqual({ um: null, offen: true })
  })

  it('GEGENPROBE: ein erledigter von gestern und ein offener von vor acht Tagen zeigen nichts', () => {
    expect(ersteHilfeFuerListe([
      { datum: '2026-12-11', um: '15:30', elternInformiert: true }, { datum: '2026-12-04', um: '10:00', elternInformiert: false },
    ], heute)).toBe(null)
  })

  it('in Worten: heute mit Uhrzeit, mit oder ohne den Zusatz — und für die letzten Tage ein eigener Satz', () => {
    expect(ersteHilfeInWorten({ um: '11:40', offen: true })).toBe('Erste Hilfe heute, 11:40 Uhr — Eltern noch nicht informiert')
    expect(ersteHilfeInWorten({ um: '11:40', offen: false })).toBe('Erste Hilfe heute, 11:40 Uhr')
    expect(ersteHilfeInWorten({ um: null, offen: true })).toBe('Erste Hilfe an einem der letzten Tage — Eltern noch nicht informiert')
  })
})

describe('§396 Die Seite: was im Quelltext so stehen muss', () => {
  it('die Gruppenliste fragt nie selbst nach dem Verbandbuch — das tut nur der Baustein hinter dem Knopf', () => {
    const liste = quelle('src/components/kita/Gruppenliste.tsx')
    expect(liste.indexOf('<Verbandbuch ')).toBeGreaterThan(0)
    // Die Adresse kommt in der Liste gar nicht vor: Festgehalten wird im Formular, gelesen hinter dem Knopf.
    expect(liste.match(/\/api\/kita\/vorfaelle/g) ?? []).toEqual([])
    const baustein = quelle('src/components/kita/Verbandbuch.tsx')
    expect(baustein.match(/abruf\(`\/api\/kita\/vorfaelle\?/g)).toHaveLength(1)
  })

  it('der Zeile des Kindes gibt der Server nur Tag, Uhrzeit und ob die Eltern informiert sind — den Inhalt liest er dafür nicht', () => {
    const q = quelle('src/lib/kita/kinderdaten.ts')
    const anfang = q.indexOf('ids.length ? prisma.kindVorfall.findMany({')
    expect(anfang).toBeGreaterThan(0)
    const stueck = q.slice(anfang, q.indexOf('}) : [],', anfang))
    expect(stueck).toContain('select: { kindId: true, datum: true, um: true, elternInformiertAm: true },')
    expect(stueck).toContain('zurueckgezogenAm: null')
    expect(stueck).not.toContain('inhaltVerschluesselt')
  })

  it('beim Arzt ist im Formular nichts vorgewählt, und abgeschickt wird „arzt" nur, wenn jemand gewählt hat', () => {
    const q = quelle('src/components/kita/Verbandbuch.tsx')
    expect(q).toContain('const [arzt, setArzt] = useState<boolean | null>(null)')
    expect(q).toContain('...(arzt === null ? {} : { arzt })')
  })

  it('im Fenster des Verbandbuchs läuft eine Handlung zur Zeit', () => {
    const q = quelle('src/components/kita/Verbandbuch.tsx')
    const anfang = q.indexOf('const handeln = async (')
    expect(anfang).toBeGreaterThan(0)
    expect(q.slice(anfang, anfang + 260)).toContain('if (arbeitet) return false')
  })
})

describe('§394 Der Inhalt liegt als EIN Text im verschlüsselten Feld', () => {
  const inhalt = {
    ort: 'Garten', hergang: 'Gestolpert.', verletzung: 'Schürfwunde', ersteHilfe: 'Pflaster', hilfeUm: '10:10',
    ersthelfer: 'Dana Fischer', zeugen: 'Jonas Weber', arzt: true,
  }

  it('gepackt und wieder gelesen ist er derselbe', () => {
    expect(inhaltLesen(inhaltPacken(inhalt))).toEqual(inhalt)
  })

  it('was sich nicht lesen lässt, ist „kein Inhalt" — und wirft nicht', () => {
    for (const kaputt of [null, undefined, '', 'kein JSON', '"nur ein Text"', 'null', '42']) {
      expect(inhaltLesen(kaputt as string | null), String(kaputt)).toBe(null)
    }
  })

  it('ein Feld, das fehlt, steht leer da — und „Arzt" ist nur bei einem echten Ja ein Ja', () => {
    expect(inhaltLesen('{"ort":"Flur","arzt":"ja"}')).toEqual({
      ort: 'Flur', hergang: '', verletzung: '', ersteHilfe: '', hilfeUm: '', ersthelfer: '', zeugen: null, arzt: false,
    })
  })
})

describe('§394 Die Einträge stehen im Löschkonzept, in der Auskunft und im Zugriffsprotokoll', () => {
  it('der Katalog nennt beide Tabellen, löscht (statt zu anonymisieren) und nennt die Vorschrift', () => {
    const art = KINDER_DATENARTEN.find(d => d.id === 'vorfaelle')!
    expect(art.modelle).toEqual(['KindVorfall', 'KindVorfallNachtrag'])
    expect(art.behandlung).toBe('loeschen')
    expect(art.grundlage).toMatch(/§ 24 Abs\. 6 DGUV Vorschrift 1/)
    expect(art.wann).toMatch(/fünften Jahres/)
  })

  it('beide Tabellen werden aufgeräumt und haben einen Leser für die Auskunft', () => {
    expect(AUFGERAEUMTE_MODELLE).toContain('KindVorfall')
    expect(AUFGERAEUMTE_MODELLE).toContain('KindVorfallNachtrag')
    expect(typeof AUSKUNFT_LESER.KindVorfall).toBe('function')
    expect(typeof AUSKUNFT_LESER.KindVorfallNachtrag).toBe('function')
  })

  it('der Abruf hat im Zugriffsprotokoll Worte für die Leitung und für die Eltern', () => {
    expect(zugriffFuerLeitung('vorfaelle')).toBe('Aufzeichnungen über Erste Hilfe geöffnet')
    expect(zugriffFuerEltern('vorfaelle')).toBe('Die Aufzeichnungen über Erste Hilfe wurden geöffnet')
  })
})

describe('§394 Was im Quelltext so stehen muss, weil es sich von außen nicht zeigen lässt', () => {
  it('ein Eintrag wird ergänzt, nie überschrieben: Die Schnittstellen kennen kein PUT, kein PATCH und kein DELETE', () => {
    for (const pfad of [
      'src/app/api/kita/vorfaelle/route.ts', 'src/app/api/kita/vorfaelle/[id]/route.ts',
      'src/app/api/kita/vorfaelle/[id]/zurueckziehen/route.ts',
    ]) {
      const q = quelle(pfad)
      expect(q.indexOf('export async function POST('), pfad).toBeGreaterThan(0)
      expect(q, pfad).not.toMatch(/export async function (PUT|PATCH|DELETE)\(/)
    }
    const daten = quelle('src/lib/kita/vorfalldaten.ts')
    expect(daten.indexOf('db.kindVorfall.create(')).toBeGreaterThan(0)
    // Geändert wird an einem Eintrag nur „Eltern informiert" — an zwei Stellen (beim Ergänzen, und wenn derselbe
    // Vorfall noch einmal kommt), und an beiden nur, solange es noch nicht dasteht. Die dritte Stelle ist das
    // Zurückziehen (§395): Dort geht der Inhalt, und nichts kommt an seine Stelle.
    expect(daten.match(/kindVorfall\.(update|updateMany|delete|deleteMany|upsert)\(/g))
      .toEqual(['kindVorfall.updateMany(', 'kindVorfall.updateMany(', 'kindVorfall.update('])
    expect(daten).toContain('inhaltVerschluesselt: null, zurueckgezogenAm: new Date(), zurueckgezogenVon: e.von,')
    // Einen Inhalt schreibt genau EINE Stelle: das Anlegen.
    expect(daten.match(/inhaltVerschluesselt: kitaVerschluesseln\(/g)).toHaveLength(1)
    expect(daten).toContain('where: { id: e.vorfall.id, customerId: e.customerId, elternInformiertAm: null }')
    expect(daten).toContain('where: { id: schonDa.id, customerId: e.customerId, elternInformiertAm: null }')
    expect(daten.match(/data: \{ elternInformiertAm: new Date\(\), elternInformiertVon: /g)).toHaveLength(2)
  })

  it('das Anlegen nimmt erst die Sperre des täglichen Laufs, dann die der Aktenfelder — und liest das Kind DARUNTER', () => {
    const q = quelle('src/lib/kita/vorfalldaten.ts')
    const anfang = q.indexOf('export async function vorfallAnlegen(')
    expect(anfang).toBeGreaterThan(0)
    const stueck = q.slice(anfang, q.indexOf('export type Ergaenzergebnis'))
    const lauf = stueck.indexOf('await aufraeumenSperren(db, e.customerId)')
    const akten = stueck.indexOf('await aktenfelderSperren(db, e.customerId)')
    const kind = stueck.indexOf('await db.kind.findFirst(')
    const schreiben = stueck.indexOf('await db.kindVorfall.create(')
    expect(lauf).toBeGreaterThan(0)
    expect(akten).toBeGreaterThan(lauf)
    expect(kind).toBeGreaterThan(akten)
    expect(schreiben).toBeGreaterThan(kind)
  })

  it('ob derselbe Vorfall schon dasteht, wird unter den Sperren nachgesehen — vor dem Schreiben', () => {
    const q = quelle('src/lib/kita/vorfalldaten.ts')
    const anfang = q.indexOf('export async function vorfallAnlegen(')
    expect(anfang).toBeGreaterThan(0)
    const stueck = q.slice(anfang, q.indexOf('export type Ergaenzergebnis'))
    const akten = stueck.indexOf('await aktenfelderSperren(db, e.customerId)')
    const nachsehen = stueck.indexOf('const gleiche = await db.kindVorfall.findMany(')
    const schreiben = stueck.indexOf('await db.kindVorfall.create(')
    expect(akten).toBeGreaterThan(0)
    expect(nachsehen).toBeGreaterThan(akten)
    expect(schreiben).toBeGreaterThan(nachsehen)
  })

  it('das restlose Entfernen zählt die Vorfälle unter der Sperre, die auch das Anlegen nimmt', () => {
    const q = quelle('src/lib/kita/loeschkonzept.ts')
    const anfang = q.indexOf('export async function kindRestlosEntfernen(')
    expect(anfang).toBeGreaterThan(0)
    const stueck = q.slice(anfang, q.indexOf('export const AUSKUNFT_LESER'))
    const sperre = stueck.indexOf('await aktenfelderSperren(db, customerId)')
    // §395 Gezählt werden die, die noch gelten — ein zurückgezogener hält kein Kind fest.
    const zaehlen = stueck.indexOf('await db.kindVorfall.count({ where: { kindId, zurueckgezogenAm: null } })')
    const weg = stueck.indexOf('await db.kind.delete(')
    expect(sperre).toBeGreaterThan(0)
    expect(zaehlen).toBeGreaterThan(sperre)
    expect(weg).toBeGreaterThan(zaehlen)
  })

  it('der tägliche Lauf löscht mit EIGENER Grenze — nicht mit der Frist, die der Träger für die Anwesenheit einstellt — und VOR den Stammdaten', () => {
    const q = quelle('src/lib/kita/loeschkonzept.ts')
    const anfang = q.indexOf('export async function kitaAufraeumen(')
    expect(anfang).toBeGreaterThan(0)
    const lauf = q.slice(anfang, q.indexOf('const unterwegs = new Set'))
    const grenze = lauf.indexOf('const vorfallGrenze = vorfallStichtag(heute)')
    const nachtraege = lauf.indexOf('await db.kindVorfallNachtrag.deleteMany({ where: { customerId, datum: { lte: vorfallGrenze } } })')
    const eintraege = lauf.indexOf('await db.kindVorfall.deleteMany({\n      where: { customerId, datum: { lte: vorfallGrenze } },')
    const stammdaten = lauf.indexOf('// 5 ── Stammdaten')
    expect(grenze).toBeGreaterThan(0)
    expect(nachtraege).toBeGreaterThan(grenze)
    expect(eintraege).toBeGreaterThan(nachtraege)
    expect(stammdaten).toBeGreaterThan(eintraege)
  })

  it('die Stammdaten eines Kindes bleiben, solange ein Eintrag aufzubewahren ist: Gezählt wird, bevor das Erste gelöscht wird', () => {
    const q = quelle('src/lib/kita/loeschkonzept.ts')
    const anfang = q.indexOf('// 5 ── Stammdaten')
    expect(anfang).toBeGreaterThan(0)
    const stueck = q.slice(anfang, q.indexOf('const unterwegs = new Set'))
    const zaehlen = stueck.indexOf('if (await db.kindVorfall.count({ where: { kindId: kind.id, zurueckgezogenAm: null } }) > 0) continue')
    const erstesLoeschen = stueck.indexOf('.deleteMany(')
    expect(zaehlen).toBeGreaterThan(0)
    expect(erstesLoeschen).toBeGreaterThan(zaehlen)
  })

  it('„alle Kinderdaten entfernen" nimmt die Einträge und die Nachträge mit', () => {
    const q = quelle('src/lib/kita/loeschkonzept.ts')
    const anfang = q.indexOf('export async function kitaDatenEntfernen(')
    expect(anfang).toBeGreaterThan(0)
    const stueck = q.slice(anfang, q.indexOf('export const AUFGERAEUMTE_MODELLE'))
    expect(stueck).toContain('await db.kindVorfallNachtrag.deleteMany({ where: { customerId } })')
    expect(stueck).toContain('await db.kindVorfall.deleteMany({ where: { customerId } })')
  })

  it('beim Ergänzen wird für die Fachkraft ZUERST der Dienst geprüft und erst dann der Eintrag angefasst', () => {
    const q = quelle('src/app/api/kita/vorfaelle/[id]/route.ts')
    const dienst = q.indexOf('await gruppenzugang(k, {')
    const eintrag = q.indexOf('await vorfallHolen(k.customerId, params.id)')
    expect(dienst).toBeGreaterThan(0)
    expect(eintrag).toBeGreaterThan(dienst)
  })

  it('§395 beim Zurückziehen ebenso — und die Begründung wird erst verlangt, wenn feststeht, dass diese Sitzung zurückziehen darf', () => {
    const q = quelle('src/app/api/kita/vorfaelle/[id]/zurueckziehen/route.ts')
    const dienst = q.indexOf('await gruppenzugang(k, {')
    const eintrag = q.indexOf('await vorfallHolen(k.customerId, params.id)')
    const darf = q.indexOf('if (!rueckzugErlaubt({')
    const grund = q.indexOf('const g = rueckzugPruefen(b.grund)')
    expect(dienst).toBeGreaterThan(0)
    expect(eintrag).toBeGreaterThan(dienst)
    expect(darf).toBeGreaterThan(eintrag)
    expect(grund).toBeGreaterThan(darf)
  })

  it('§395 Ergänzen und Zurückziehen sperren die Zeile des Eintrags und sehen DARUNTER nach, ob er zurückgezogen ist', () => {
    const q = quelle('src/lib/kita/vorfalldaten.ts')
    for (const [kopf, ende] of [
      ['export async function vorfallErgaenzen(', 'export type Rueckzugergebnis'],
      ['export async function vorfallZurueckziehen(', '\n}\n'],
    ]) {
      const anfang = q.indexOf(kopf)
      expect(anfang, kopf).toBeGreaterThan(0)
      const stueck = q.slice(anfang, q.indexOf(ende, anfang))
      const sperre = stueck.indexOf('await eintragSperren(db, ')
      const lesen = stueck.indexOf('select: { zurueckgezogenAm: true },')
      const schreiben = Math.min(...['.updateMany(', '.update(', '.create(', '.deleteMany('].map(w => stueck.indexOf(w)).filter(i => i > 0))
      expect(sperre, kopf).toBeGreaterThan(0)
      expect(lesen, kopf).toBeGreaterThan(sperre)
      expect(schreiben, kopf).toBeGreaterThan(lesen)
    }
  })

  it('fragt eine Fachkraft nach allen Einträgen eines Kindes, kommt die Absage, BEVOR nach dem Kind gesehen wird', () => {
    const q = quelle('src/app/api/kita/vorfaelle/route.ts')
    const absage = q.indexOf("grund: 'nur_leitung'")
    const kind = q.indexOf('await kindHolen(k, kindId)')
    expect(absage).toBeGreaterThan(0)
    expect(kind).toBeGreaterThan(absage)
  })
})

describe('§398 Das Verbandbuch eines Hauses', () => {
  it('ein Buch gibt es für das laufende Jahr und die fünf davor — genau die Jahre, aus denen noch etwas aufbewahrt wird', () => {
    expect(buchjahre('2026-12-12')).toEqual([2026, 2025, 2024, 2023, 2022, 2021])
    expect(buchjahre('2027-01-01')).toEqual([2027, 2026, 2025, 2024, 2023, 2022])
    // Das älteste Buchjahr beginnt am Tag nach der Löschgrenze: davor ist nichts mehr da, danach noch alles.
    for (const heute of ['2026-12-12', '2027-01-01', '2028-02-29']) {
      const jahre = buchjahre(heute)
      expect(`${jahre[jahre.length - 1] - 1}-12-31`, heute).toBe(vorfallStichtag(heute))
      expect(tagErlaubt(`${jahre[jahre.length - 1]}-01-01`, heute, true).ok, heute).toBe(true)
    }
  })

  it('fragt eine Fachkraft nach dem Buch eines Hauses, kommt die Absage, BEVOR nach dem Haus gesehen wird — und gelesen wird erst, wenn es eines der eigenen ist', () => {
    const q = quelle('src/app/api/kita/vorfaelle/route.ts')
    const zweig = q.indexOf("const locationId = p.get('locationId')")
    const absage = q.indexOf("grund: 'nur_leitung'", zweig)
    const eigen = q.indexOf('k.standortIds.includes(locationId)', zweig)
    const lesen = q.indexOf('vorfaelleDesHauses(k.customerId, ort.id, jahr)', zweig)
    expect(zweig).toBeGreaterThan(0)
    expect(absage).toBeGreaterThan(zweig)
    expect(eigen).toBeGreaterThan(absage)
    expect(lesen).toBeGreaterThan(eigen)
    // Und der Zweig der Gruppe kommt erst danach: Mit `locationId` fällt niemand in ihn durch.
    expect(q.indexOf('await gruppenzugang(k, {', zweig)).toBeGreaterThan(lesen)
  })

  it('der Abruf hat im Zugriffsprotokoll eine EIGENE Art — „Aufzeichnungen geöffnet" ohne Gruppe und Kind ließe offen, wie viel gelesen wurde', () => {
    expect(zugriffFuerLeitung('verbandbuch')).toMatch(/Verbandbuch eines Hauses/)
    expect(zugriffFuerLeitung('verbandbuch')).not.toBe(zugriffFuerLeitung('vorfaelle'))
    expect(quelle('src/app/api/kita/vorfaelle/route.ts')).toContain("await zugriffFesthalten(k, 'verbandbuch')")
  })

  it('der Reiter „Nachweise" VERWEIST auf das Blatt und ruft das Buch nicht selbst ab — gelesen und protokolliert wird erst beim Öffnen', () => {
    const q = quelle('src/components/kita/KitaNachweise.tsx')
    expect(q).toContain('href={`/verbandbuch/${a.locationId}/${a.jahr}`}')
    expect(q).not.toContain('/api/kita/vorfaelle')
  })
})
