import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import { chipInWorten } from '@/lib/kita/chip'
import {
  CHIPBILD_MS, CHIPBILD_TEXT, LESER_PAUSE_MS, chipbild, leserHaelt, leserpause, lesertaste, type Leserpuffer,
} from '@/lib/kita/chipleser'

/**
 * §392 Ein Lesegerät am Tablet: Mensch oder Gerät — und was das Tablet dem
 * Kind sagt. Die Regel für sich; die Seite prüft `browser/kita-chip.mjs`.
 */

/** Tippt eine Folge von Tasten mit festem Abstand und gibt zurück, was danach gehalten wird — und was unterwegs weiterging. */
function tippe(tasten: string[], abstand: number, ab = 1000, start: Leserpuffer | null = null) {
  let puffer = start
  const weiter: string[] = []
  let um = ab
  for (const taste of tasten) {
    const s = lesertaste(puffer, taste, um)
    weiter.push(...s.weiter)
    puffer = s.puffer
    um += abstand
  }
  return { puffer, weiter, um }
}
const ZIFFERN = (n: number) => '1234567890'.slice(0, n).split('')

describe('§392 Mensch oder Lesegerät', () => {
  it('eine Ziffer wird zurückgehalten — sie könnte der Anfang einer Nummer sein', () => {
    expect(lesertaste(null, '4', 1000)).toEqual({ weiter: [], puffer: { tasten: ['4'], zuletzt: 1000 }, chip: null })
    expect(leserHaelt(null, '4', 1000)).toBe(true)
  })

  it('folgt nichts mehr, hat sie ein Mensch getippt', () => {
    expect(leserpause({ tasten: ['4'], zuletzt: 1000 })).toEqual(['4'])
    expect(leserpause(null)).toEqual([])
  })

  it('acht Zeichen Schlag auf Schlag und dann Enter: ein Chip — keine Taste geht weiter', () => {
    const { puffer, weiter, um } = tippe(ZIFFERN(8), 5)
    expect(weiter).toEqual([])
    expect(leserHaelt(puffer, 'Enter', um)).toBe(true)
    expect(lesertaste(puffer, 'Enter', um)).toEqual({ weiter: [], puffer: null, chip: '12345678' })
  })

  it('sieben Zeichen und Enter: kein Chip — die Ziffern gehen weiter, und Enter läuft seinen gewöhnlichen Weg', () => {
    const { puffer, um } = tippe(ZIFFERN(7), 5)
    expect(lesertaste(puffer, 'Enter', um)).toEqual({ weiter: ZIFFERN(7), puffer: null, chip: null })
    expect(leserHaelt(puffer, 'Enter', um)).toBe(false)
  })

  it('eine PIN, blitzschnell getippt und sofort bestätigt, ist kein Chip: Sie hat höchstens sechs Ziffern', () => {
    const { puffer, um } = tippe(ZIFFERN(6), 1)
    expect(lesertaste(puffer, 'Enter', um)).toEqual({ weiter: ZIFFERN(6), puffer: null, chip: null })
  })

  it('genau an der Pause gilt die Folge noch', () => {
    const { puffer, um } = tippe(ZIFFERN(8), 5)
    expect(lesertaste(puffer, 'Enter', um - 5 + 50).chip).toBe('12345678')
  })

  it('kommt Enter eine Tausendstelsekunde später, war es kein Chip — die acht Ziffern hat ein Mensch getippt', () => {
    const { puffer, um } = tippe(ZIFFERN(8), 5)
    expect(lesertaste(puffer, 'Enter', um - 5 + 51)).toEqual({ weiter: ZIFFERN(8), puffer: null, chip: null })
    expect(leserHaelt(puffer, 'Enter', um - 5 + 51)).toBe(false)
  })

  it('eine Lücke mitten in der Nummer trennt sie: Was davor lag, geht weiter, und der Rest allein ist zu kurz', () => {
    const erst = tippe(ZIFFERN(4), 5)
    const dann = tippe(['5', '6', '7', '8'], 5, erst.um - 5 + 60, erst.puffer)
    expect(dann.weiter).toEqual(ZIFFERN(4))
    expect(lesertaste(dann.puffer, 'Enter', dann.um)).toEqual({ weiter: ['5', '6', '7', '8'], puffer: null, chip: null })
  })

  it('Buchstaben gehören zur Nummer, klein wie groß', () => {
    const { puffer, um } = tippe('a1B2c3D4'.split(''), 5)
    expect(lesertaste(puffer, 'Enter', um).chip).toBe('a1B2c3D4')
  })

  it('die Umschalttaste wird mitgehalten und zählt nicht als Zeichen', () => {
    const acht = tippe(['Shift', 'A', '1', '2', '3', '4', '5', '6', '7'], 5)
    expect(lesertaste(acht.puffer, 'Enter', acht.um).chip).toBe('A1234567')
    const sieben = tippe(['Shift', 'A', '1', '2', '3', '4', '5', '6'], 5)
    expect(lesertaste(sieben.puffer, 'Enter', sieben.um).chip).toBeNull()
    expect(leserHaelt(null, 'Shift', 1000)).toBe(true)
  })

  it('eine andere Taste lässt Gehaltenes weitergehen — sie selbst wird nicht angefasst', () => {
    const { puffer, um } = tippe(['1', '2'], 5)
    expect(lesertaste(puffer, 'Backspace', um)).toEqual({ weiter: ['1', '2'], puffer: null, chip: null })
    expect(leserHaelt(puffer, 'Backspace', um)).toBe(false)
  })

  it('Enter ohne etwas davor wird nicht angefasst — ein Knopf, der mit der Tastatur gedrückt wird, bleibt einer', () => {
    expect(lesertaste(null, 'Enter', 1000)).toEqual({ weiter: [], puffer: null, chip: null })
    expect(leserHaelt(null, 'Enter', 1000)).toBe(false)
  })

  it('die Pause: ein Zwanzigstel einer Sekunde', () => {
    expect(LESER_PAUSE_MS).toBe(50)
  })
})

describe('§392 Was das Tablet dem Kind sagt', () => {
  it('gemeldet: „Angemeldet"', () => {
    expect(chipbild(201, { gemeldet: true })).toBe('angemeldet')
  })

  it('nichts gemeldet, weil schon eine Meldung da ist: „schon angemeldet"', () => {
    expect(chipbild(200, { gemeldet: false, schon: true })).toBe('schon')
  })

  it('nichts gemeldet, und es ist auch keine da: „bitte Bescheid sagen"', () => {
    expect(chipbild(200, { gemeldet: false, schon: false })).toBe('bescheid')
  })

  it('ein Chip, den das Tablet nicht kennt', () => {
    expect(chipbild(404, {})).toBe('unbekannt')
  })

  it('alles andere ist eine Störung — auch eine Antwort, die „gemeldet" nicht sagt', () => {
    for (const status of [0, 400, 401, 403, 500, 503]) expect(chipbild(status, {}), String(status)).toBe('stoerung')
    expect(chipbild(201, {})).toBe('stoerung')
  })

  it('zu jedem Bild gibt es zwei Zeilen, und keine spricht ein Kind mit Namen an', () => {
    const bilder = Object.keys(CHIPBILD_TEXT)
    expect(bilder.sort()).toEqual(['angemeldet', 'bescheid', 'schon', 'stoerung', 'unbekannt'])
    for (const b of Object.values(CHIPBILD_TEXT)) {
      expect(b.titel.length).toBeGreaterThan(5)
      expect(b.text.length).toBeGreaterThan(5)
      expect(`${b.titel} ${b.text}`).not.toMatch(/\$\{|Hallo/)
    }
  })

  it('die Meldung steht vier Sekunden', () => {
    expect(CHIPBILD_MS).toBe(4000)
  })
})

// ── Wächter am Quelltext der Seiten ──────────────────────────────────────────
const quelle = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')
/** Der Text von `von` (einschließlich) bis `bis` (ausschließlich) — und beides muss dastehen. */
function stueck(text: string, von: string, bis: string): string {
  const a = text.indexOf(von)
  expect(a, von).toBeGreaterThan(0)
  const b = text.indexOf(bis, a + von.length)
  expect(b, bis).toBeGreaterThan(a)
  return text.slice(a, b)
}

describe('§392 Das Lesegerät auf der Seite des Tablets (Wächter am Quelltext)', () => {
  const seite = quelle('src/components/kita/Gruppengeraet.tsx')
  // Erst IM Test ausgeschnitten: Fehlte eine der beiden Marken, bräche sonst die ganze Datei ab statt des Tests, der
  // sagt, was fehlt (so fiel eine Gegenprobe zuerst an der Datei auf und nicht an ihrem Test).
  const lauscher = () => stueck(seite, '    const taste = (e: KeyboardEvent) => {\n      if (gibtWeiter', "    window.addEventListener('keydown', taste, true)")

  it('der Lauscher des Lesegeräts steht vor dem der Berührungen — und fängt wie er schon beim Hinweg', () => {
    const leser = seite.indexOf("    window.addEventListener('keydown', taste, true)\n    return () => { window.removeEventListener('keydown', taste, true); if (pause) clearTimeout(pause) }")
    const beruehrung = seite.indexOf("window.addEventListener('keydown', beruehrt, true)")
    expect(leser).toBeGreaterThan(0)
    expect(beruehrung).toBeGreaterThan(leser)
  })

  it('gelesen wird nur am gesperrten oder am offenen Tablet — nicht beim Koppeln, nicht beim Laden', () => {
    expect(lauscher()).toContain("if (sicht.current !== 'gesperrt' && sicht.current !== 'offen') return")
  })

  it('was gehalten wird, geht nicht weiter: weder zur PIN noch zu den Berührungen', () => {
    expect(lauscher()).toContain('if (haelt) { e.preventDefault(); e.stopImmediatePropagation() }')
    // Was die Seite selbst weitergibt, hält sie nicht noch einmal auf.
    expect(lauscher()).toContain('if (gibtWeiter || e.ctrlKey || e.metaKey || e.altKey) return')
  })

  it('in einem Eingabefeld wird nichts zurückgehalten — nur das Enter eines Chips geht nicht weiter', () => {
    expect(lauscher()).toContain('const imFeld = ziel instanceof HTMLElement && (ziel.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(ziel.tagName))')
    expect(lauscher().replace(/\s+/g, ' ')).toContain(
      'if (imFeld) { // Getippt ist getippt. Nur das Enter eines Chips geht nicht weiter. if (s.chip) { e.preventDefault(); e.stopImmediatePropagation(); void chipSendenRef.current(s.chip) } return }')
  })

  it('die Nummer geht still zum Server und bleibt nirgends stehen: Sie kommt in der Meldung genau zweimal vor — an ihrem Eingang und in der Anfrage', () => {
    const melden = stueck(seite, 'const chipSenden = useCallback(async (nummer: string) => {', '}, [frage])')
    expect(melden.match(/nummer/g)).toHaveLength(2)
    expect(melden.replace(/\s+/g, ' ')).toContain(
      "const r = await frage('/api/geraet/chip', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nummer }), }, true)")
  })
})

describe('§392 Der Chip in der Akte und in den Texten (Wächter am Quelltext)', () => {
  const akte = quelle('src/components/kita/Kinderchip.tsx')

  it('ersetzt wird nur, was die Leitung gesehen hat: „ersetzen" geht mit, wenn ein Chip dastand UND sie ersetzen wollte', () => {
    expect(akte).toContain("const r = await schicke('PUT', { nummer: p.nummer, ...(chip && ersetzt ? { ersetzen: true } : {}) })")
  })

  it('die Akte nennt das Datum von Berlin — auch auf einem Rechner, an dem noch gestern ist', () => {
    // 23:30 Weltzeit: in Berlin schon der 12., in Los Angeles noch der 11. Die Zeitzone stellt der Test SELBST um —
    // der Läufer der Gegenproben steht auf Berliner Zeit, und dort fiele „Zeit des Rechners" nicht auf (§385).
    const vorher = process.env.TZ
    process.env.TZ = 'America/Los_Angeles'
    try {
      expect(new Date('2026-12-11T23:30:00.000Z').getDate()).toBe(11)
      expect(chipInWorten({ endung: 'C3D4', ausgegebenAm: '2026-12-11T23:30:00.000Z' })).toBe('Die Nummer endet auf C3D4 · zugewiesen am 12.12.2026')
    } finally {
      if (vorher === undefined) delete process.env.TZ
      else process.env.TZ = vorher
    }
  })

  it('eine Handlung zur Zeit — auch über die Eingabetaste', () => {
    expect(akte.match(/if \(laeuft\.current\) return\n/g)).toHaveLength(2)
    expect(akte).toContain('    if (laeuft.current) return\n    const p = chipnummerPruefen(nummer)\n')
  })

  it('im Gruppenbuch steht bei einer Meldung vom Chip, dass es ein Chip war', () => {
    expect(quelle('src/components/kita/Gruppenbuch.tsx')).toContain("else if (a.kommenQuelle === 'chip') z.push('mit dem Chip gemeldet')")
  })
})
