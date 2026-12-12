import { describe, it, expect } from 'vitest'
import { createHash } from 'crypto'
import { readFileSync } from 'fs'
import { join } from 'path'
import { CHIP_ENDUNG, CHIP_MAX, CHIP_MIN, chipMeldetAn, chipnummerPruefen } from '@/lib/kita/chip'
import { chipSiegel } from '@/lib/kita/chipdaten'
import { codeSiegel } from '@/lib/kita/geraetesiegel'

/**
 * §390 Der Chip eines Kindes: was eine Nummer ist, was abgelegt wird, und
 * die Stellen im Quelltext, an denen die Nummer NICHT stehen darf.
 *
 * Was am laufenden Programm geprüft wird, steht in `ax-kita-chip.mjs`.
 */
const quelle = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')
const nummer = (roh: unknown) => {
  const p = chipnummerPruefen(roh)
  return p.ok ? p.nummer : null
}
const absage = (roh: unknown) => {
  const p = chipnummerPruefen(roh)
  return p.ok ? null : p.text
}

describe('§390 Was eine Chipnummer ist', () => {
  it('zehn Ziffern, wie sie ein gängiges Lesegerät liefert', () => {
    expect(nummer('4003845218')).toBe('4003845218')
  })

  it('führende Nullen gehören zur Nummer — sie ist ein Text, keine Zahl', () => {
    expect(nummer('0000000012')).toBe('0000000012')
  })

  it('Ziffern und Buchstaben, wie sie die Kennung eines Chips schreibt', () => {
    expect(nummer('04A1B2C3D4E5F6')).toBe('04A1B2C3D4E5F6')
  })

  it('klein geschrieben ist es dieselbe Nummer', () => {
    expect(nummer('04a1b2c3d4')).toBe('04A1B2C3D4')
  })

  it('Trennzeichen fallen weg: Leerzeichen, Doppelpunkt, Bindestrich, Punkt, Komma', () => {
    expect(nummer(' 04:A1-b2 c3.D4,e5 ')).toBe('04A1B2C3D4E5')
  })

  it('die Endung sind die letzten vier Zeichen — NACH dem Wegnehmen der Trennzeichen', () => {
    const p = chipnummerPruefen('04:A1:B2:C3:D4')
    expect(p.ok && p.endung).toBe('C3D4')
  })

  it('sieben Zeichen sind zu wenig', () => {
    expect(nummer('1234567')).toBeNull()
  })

  it('acht reichen', () => {
    expect(nummer('12345678')).toBe('12345678')
  })

  it('zweiunddreißig gehen noch', () => {
    expect(nummer('12345678901234567890123456789012')).toBe('12345678901234567890123456789012')
  })

  it('dreiunddreißig nicht mehr', () => {
    expect(nummer('123456789012345678901234567890123')).toBeNull()
  })

  it('gezählt wird ohne die Trennzeichen: sieben Ziffern mit Leerzeichen bleiben sieben', () => {
    expect(nummer('12 34 56 7')).toBeNull()
    expect(nummer('1234-5678')).toBe('12345678')
  })

  it('der Satz nennt, wie viele Zeichen es waren', () => {
    expect(absage('1234567')).toBe('Eine Chipnummer hat 8 bis 32 Zeichen — diese hat 7.')
  })

  it('ein anderes Zeichen als Ziffer oder Buchstabe von A bis Z macht aus der Eingabe keine Nummer', () => {
    expect(absage('1234567!')).toBe('Eine Chipnummer besteht nur aus Ziffern und Buchstaben (A bis Z).')
    expect(nummer('ÄBCDEFGH')).toBeNull()
    expect(nummer('1234_5678')).toBeNull()
  })

  it('nichts, Leeres, nur Trennzeichen', () => {
    for (const roh of [undefined, null, '', '   ', ' - : ']) expect(absage(roh), String(roh)).toBe('Bitte die Nummer des Chips eintragen.')
  })

  it('eine Zahl ist kein Text — sie hätte ihre führenden Nullen schon verloren', () => {
    expect(absage(12345678)).toBe('Bitte die Nummer des Chips eintragen.')
  })

  it('die Zahlen der Regel: acht, zweiunddreißig, vier', () => {
    expect([CHIP_MIN, CHIP_MAX, CHIP_ENDUNG]).toEqual([8, 32, 4])
  })
})

describe('§390 Das Siegel einer Chipnummer', () => {
  const N = '04A1B2C3D4'

  it('vierundsechzig Zeichen aus Ziffern und a bis f — und die Nummer steht nicht darin', () => {
    const siegel = chipSiegel('traeger-eins', N)
    expect(siegel).toMatch(/^[0-9a-f]{64}$/)
    expect(siegel.toUpperCase()).not.toContain(N)
  })

  it('dieselbe Nummer beim selben Träger: dasselbe Siegel — daran wird der Chip wiedererkannt', () => {
    expect(chipSiegel('traeger-eins', N)).toBe(chipSiegel('traeger-eins', N))
  })

  it('eine andere Nummer: ein anderes Siegel', () => {
    expect(chipSiegel('traeger-eins', '04A1B2C3D5')).not.toBe(chipSiegel('traeger-eins', N))
  })

  it('derselbe Chip bei einem anderen Träger: ein anderes Siegel', () => {
    expect(chipSiegel('traeger-zwei', N)).not.toBe(chipSiegel('traeger-eins', N))
  })

  it('es hat seinen eigenen Zweck: Derselbe Text, als Code eines Geräts gesiegelt, ergibt etwas anderes', () => {
    expect(chipSiegel('traeger-eins', N)).not.toBe(codeSiegel(`traeger-eins:${N}`))
  })

  it('es ist kein bloßer Abdruck: Ohne den Schlüssel des Servers lässt es sich nicht nachrechnen', () => {
    expect(chipSiegel('traeger-eins', N)).not.toBe(createHash('sha256').update(`traeger-eins:${N}`).digest('hex'))
    expect(chipSiegel('traeger-eins', N)).not.toBe(createHash('sha256').update(N).digest('hex'))
  })
})

describe('§390 Wo die Nummer nicht stehen darf (Wächter am Quelltext)', () => {
  const weg = quelle('src/app/api/kita/kinder/[id]/chip/route.ts')
  const daten = quelle('src/lib/kita/chipdaten.ts')
  const akte = quelle('src/app/api/kita/kinder/[id]/route.ts')

  it('abgelegt wird das Siegel und die Endung — die Nummer steht in keiner Zeile, die geschrieben wird', () => {
    const schreibt = daten.match(/data: \{[^}]*\}/g) ?? []
    expect(schreibt).toHaveLength(2)
    for (const zeile of schreibt) {
      expect(zeile).toContain('siegel, endung: p.endung')
      expect(zeile).not.toMatch(/nummer/)
    }
  })

  it('gelesen wird für die Akte nur die Endung und das Datum — nie das Siegel', () => {
    expect(daten).toContain("db.kindChip.findUnique({ where: { kindId }, select: { endung: true, ausgegebenAm: true } })")
    expect(akte).toContain('chip: chip ? { endung: chip.endung, ausgegebenAm: chip.ausgegebenAm } : null,')
  })

  it('im Protokoll der Änderungen steht, DASS — nie die Nummer, nie das Siegel', () => {
    const vermerke = weg.match(/details: \{[^}]*\}/g) ?? []
    expect(vermerke).toEqual(["details: { chip: ergebnis.ersetzt ? 'ersetzt' : 'zugewiesen' }", "details: { chip: 'entfernt' }"])
  })

  it('zuweisen und wegnehmen darf nur die Leitung, und nur für ein Kind, das sie sehen darf', () => {
    expect(weg.match(/const k = await requireKita\(req, KITA_LEITUNG\)/g)).toHaveLength(2)
    expect(weg.match(/const kind = await kindHolen\(k, params\.id\)/g)).toHaveLength(2)
  })

  it('beides geschieht unter der Sperre des Trägers', () => {
    expect(weg.match(/await aktenfelderSperren\(db, k\.customerId\)/g)).toHaveLength(2)
  })

  it('der tägliche Lauf nimmt nur die Chips der Kinder, deren Betreuung geendet hat — nicht die aller', () => {
    const lauf = quelle('src/lib/kita/loeschkonzept.ts').replace(/\s+/g, ' ')
    expect(lauf).toContain('bericht.chipsGeloescht = (await db.kindChip.deleteMany({ where: { kindId: { in: beendetIds } }, })).count')
    // Und sonst löscht dort nur, was EIN Kind betrifft oder den ganzen Träger auf dessen Weisung: vier Stellen.
    expect(lauf.match(/db\.kindChip\.deleteMany\(/g)).toHaveLength(4)
    expect(lauf).toContain('await db.kindChip.deleteMany({ where: { kindId: kind.id } })')
    expect(lauf).toContain('await db.kindChip.deleteMany({ where: { kindId } })')
    expect(lauf).toContain('entfernt.KindChip = (await db.kindChip.deleteMany({ where: { customerId } })).count')
  })
})

// ── §391 Ein Chip wird am Tablet der Gruppe vorgehalten ──────────────────────
const ohneKommentare = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

describe('§391 Was ein vorgehaltener Chip bedeutet', () => {
  it('ein Kind, das erwartet wird, meldet er an', () => {
    expect(chipMeldetAn('erwartet')).toBe(true)
  })

  it('ist die Meldung schon da, geschieht nichts', () => {
    expect(chipMeldetAn('gemeldet')).toBe(false)
  })

  it('ein Kind, das da ist, meldet er nicht ab', () => {
    expect(chipMeldetAn('da')).toBe(false)
  })

  it('nach dem Gehen meldet er nicht von selbst wieder an', () => {
    expect(chipMeldetAn('gegangen')).toBe(false)
  })

  it('ein Kind, das für heute abgemeldet ist, meldet er nicht an', () => {
    expect(chipMeldetAn('abgemeldet')).toBe(false)
  })
})

describe('§391 Die Schnittstelle fürs Vorhalten (Wächter am Quelltext)', () => {
  const lesen = quelle('src/app/api/geraet/chip/route.ts')
  const nackt = ohneKommentare(lesen)

  it('sie fragt als Erstes, welches Gerät es ist — und liest keine Sitzung eines Menschen', () => {
    const kopf = 'export async function POST(req: NextRequest) {\n'
    const anfang = lesen.indexOf(kopf)
    expect(anfang).toBeGreaterThan(0)
    expect(lesen.slice(anfang + kopf.length).startsWith('  const g = await requireGeraet(req)\n  if (g instanceof NextResponse) return g\n')).toBe(true)
    expect(nackt).not.toMatch(/requireRole|requireKita|getSessionFromRequest|okun_session/)
  })

  it('keine Antwort nennt ein Kind: Es gibt genau diese vier, und in keiner steht ein Name oder eine Kennung', () => {
    const antworten = [
      "{ error: p.text, grund: 'keine_nummer' }",
      "{ error: 'Dieser Chip gehört zu keinem Kind dieser Gruppe.', grund: 'unbekannt' }",
      'rumpf: { ok: true, gemeldet: false, schon }',
      'rumpf: { ok: true, gemeldet: true, um: uhrzeit }',
    ]
    for (const antwort of antworten) expect(nackt, antwort).toContain(antwort)
    expect(nackt.match(/rumpf: \{/g)).toHaveLength(2)
    expect(nackt.match(/NextResponse\.json\(/g)).toHaveLength(3)
    expect(nackt).not.toMatch(/vorname|nachname/)
  })

  it('unbekannt ist unbekannt: Kein Chip, fremdes Haus, nicht betreut, andere Gruppe — viermal dieselbe Antwort', () => {
    expect(nackt.match(/return unbekannt\(\)/g)).toHaveLength(3)
    expect(nackt).toContain('where: { id: kindId, customerId: geraet.customerId, locationId: geraet.locationId },')
    expect(nackt).toContain("if (!kind || kind.betreuungVon > tag || (kind.betreuungBis !== null && kind.betreuungBis < tag)) return unbekannt()")
    expect(nackt).toContain('if (await gruppeDesKindes(kind.id, tag) !== geraet.unitId) return unbekannt()')
  })

  it('angelegt wird eine Meldung, keine Anwesenheit — gemeldet hat das Gerät, kein Konto', () => {
    expect(nackt).toContain("kommen: uhrzeit, kommenQuelle: 'chip', kommenVon: `geraet:${geraet.id}`,")
    expect(nackt).toContain('bestaetigtVon: null, bestaetigtAm: null,')
  })

  it('unter derselben Sperre wie jede Buchung des Kindes, und die Lage wird DARIN gelesen', () => {
    const sperre = nackt.indexOf("await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-aufenthalt:' + kind.id}))`")
    expect(sperre).toBeGreaterThan(0)
    expect(nackt.indexOf('const stand = tagesstand(heute, abwesend, tag)')).toBeGreaterThan(sperre)
    expect(nackt.indexOf('await db.kindAufenthalt.create(')).toBeGreaterThan(nackt.indexOf('if (!chipMeldetAn(stand))'))
  })

  it('das Vorhalten verlängert nichts und steht in keinem Zugriffsprotokoll', () => {
    expect(nackt).not.toMatch(/entsperrenVerlaengern|zugriffFesthalten|geraetesitzung|kitaGeraet\.update/)
  })
})
