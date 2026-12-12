import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import {
  LEBENSZEICHEN_ABSTAND_MS, SPERRBILD_NACHSEHEN_MS, STOERUNG_NACHSEHEN_MS, VORWARNUNG_MS,
  antwortlage, auskunftsfolge, stilleAnfrage, codeTippen, codeVollstaendig, fehlversuchshinweis, frist, geraetekopf, lageAus,
  lebenszeichenFaellig, nachEntsperrfehler, offenBisNach, pinBereit, pinTaste, restAus,
} from '../kita/geraeteseite'

/**
 * §383 Die Seite des Gruppengeräts — ihre Regeln (`geraeteseite.ts`) und die
 * Stellen im Quelltext, an denen sich ein Fehler nicht am Bildschirm zeigt.
 *
 * Was am Bildschirm steht (koppeln, die Namen, das Ziffernfeld, die Liste,
 * das Sperren von selbst), prüft `pruefungen/browser/kita-gruppengeraet.mjs`
 * in einem echten Browser; was der Server zum Lebenszeichen sagt,
 * `pruefungen/au-kita-gruppengeraet.mjs`.
 *
 * Die Zahlen stehen hier ausgeschrieben und nicht als Name aus dem Programm:
 * Ein Test, der mit der Konstanten rechnet, prüft die Konstante nicht.
 */

const lies = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')
const ohneKommentare = (t: string) => t
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '')

/** Das Stück Quelltext von `anfang` bis `ende` (ohne Kommentare). Beide muss es geben. */
function stueck(quelle: string, anfang: string, ende: string): string {
  const a = quelle.indexOf(anfang)
  expect(a, `„${anfang}" nicht gefunden`).toBeGreaterThan(0)
  const e = quelle.indexOf(ende, a + anfang.length)
  expect(e, `„${ende}" nicht gefunden`).toBeGreaterThan(a)
  return quelle.slice(a, e)
}

/** Ein Aufruf von `fetch` selbst — nicht `abruf(`, nicht `x.fetch(`. */
const NACKTER_ABRUF = /(^|[^.\w])fetch\(/

describe('§383 Der Kopf jeder Anfrage der Geräteseite', () => {
  it('heißt x-kita-geraet — mit „1", wenn jemand getippt hat, und „still", wenn die Seite von selbst fragt', () => {
    expect(geraetekopf(false)).toEqual({ 'x-kita-geraet': '1' })
    expect(geraetekopf(true)).toEqual({ 'x-kita-geraet': 'still' })
  })
})

describe('§383 Das Feld für den Code', () => {
  it('schreibt groß und setzt nach dem vierten Zeichen den Strich', () => {
    expect(codeTippen('abcd')).toBe('ABCD')
    expect(codeTippen('abcde')).toBe('ABCD-E')
    expect(codeTippen('abcdefgh')).toBe('ABCD-EFGH')
  })

  it('lässt weg, was in keinem Code vorkommt: 0, O, 1, I, Leerzeichen, Striche', () => {
    expect(codeTippen('a0o1ib')).toBe('AB')
    expect(codeTippen(' ab cd-ef gh ')).toBe('ABCD-EFGH')
    expect(codeTippen('---')).toBe('')
  })

  it('hört nach acht Zeichen auf', () => {
    expect(codeTippen('ABCDEFGHJKLM')).toBe('ABCD-EFGH')
  })

  it('was schon im Feld steht, bleibt beim Weitertippen, wie es ist', () => {
    for (const feld of ['', 'AB', 'ABCD', 'ABCD-E', 'ABCD-EFGH']) expect(codeTippen(feld), feld).toBe(feld)
  })

  it('abschicken lässt sich erst der ganze Code', () => {
    expect(codeVollstaendig('ABCD-EFGH')).toBe(true)
    expect(codeVollstaendig('ABCDEFGH')).toBe(true)
    expect(codeVollstaendig('ABCD-EFG')).toBe(false)
    expect(codeVollstaendig('')).toBe(false)
  })
})

describe('§383 Was die Seite nach der Auskunft des Geräts zeigt', () => {
  it('401: das Tablet ist kein Gerät — koppeln', () => {
    expect(lageAus(401, { error: 'x', code: 'GERAET_UNBEKANNT' })).toEqual({ art: 'koppeln' })
  })

  it('200 und entsperrt: offen', () => {
    expect(lageAus(200, { entsperrt: true })).toEqual({ art: 'offen' })
  })

  it('GEGENPROBE: 200 ohne ein ausdrückliches „entsperrt" ist gesperrt', () => {
    for (const rumpf of [{ entsperrt: false }, {}, { entsperrt: 'true' }, { entsperrt: 1 }, null, 'offen']) {
      expect(lageAus(200, rumpf), JSON.stringify(rumpf)).toEqual({ art: 'gesperrt' })
    }
  })

  it('alles andere ist eine Störung — mit dem Satz des Servers, sonst mit einem eigenen', () => {
    expect(lageAus(403, { error: 'Die Kita-Edition ist nicht eingerichtet.' }))
      .toMatchObject({ art: 'stoerung', text: 'Die Kita-Edition ist nicht eingerichtet.' })
    expect(lageAus(503, {}))
      .toMatchObject({ art: 'stoerung', text: 'Das Gruppengerät konnte nicht geladen werden.' })
  })

  it('vorübergehend ist eine Störung ab 500 — darunter nicht', () => {
    for (const status of [500, 502, 503, 504]) expect(lageAus(status, {}), String(status)).toMatchObject({ voruebergehend: true })
    for (const status of [400, 403, 404, 429, 499]) expect(lageAus(status, {}), String(status)).toMatchObject({ voruebergehend: false })
  })
})

describe('§383 Die Seite macht nie von selbst auf', () => {
  const jede = [true, false]

  it('nennt der Server das Gerät gesperrt, ist der Bildschirm zu — was immer sonst gilt', () => {
    for (const zeigtListe of jede) for (const ersteAuskunft of jede) for (const zuGemerkt of jede) {
      expect(auskunftsfolge(false, { zeigtListe, ersteAuskunft, zuGemerkt })).toBe('zu')
    }
  })

  it('die erste Auskunft nach dem Laden öffnet die Liste', () => {
    expect(auskunftsfolge(true, { zeigtListe: false, ersteAuskunft: true, zuGemerkt: false })).toBe('auf')
  })

  it('GEGENPROBE: jede spätere Auskunft „offen" lässt den gesperrten Bildschirm stehen', () => {
    expect(auskunftsfolge(true, { zeigtListe: false, ersteAuskunft: false, zuGemerkt: false })).toBe('zu')
  })

  it('steht die Liste schon da, bleibt sie', () => {
    expect(auskunftsfolge(true, { zeigtListe: true, ersteAuskunft: false, zuGemerkt: false })).toBe('bleibt-auf')
    expect(auskunftsfolge(true, { zeigtListe: true, ersteAuskunft: true, zuGemerkt: false })).toBe('bleibt-auf')
  })

  it('wurde hier seit der letzten PIN gesperrt, öffnet auch die erste Auskunft nicht — und das Sperren wird nachgeholt', () => {
    expect(auskunftsfolge(true, { zeigtListe: false, ersteAuskunft: true, zuGemerkt: true })).toBe('zu-und-nachholen')
    expect(auskunftsfolge(true, { zeigtListe: false, ersteAuskunft: false, zuGemerkt: true })).toBe('zu-und-nachholen')
  })

  it('das gilt auch für ein zweites Fenster, das die Liste noch zeigt', () => {
    expect(auskunftsfolge(true, { zeigtListe: true, ersteAuskunft: false, zuGemerkt: true })).toBe('zu-und-nachholen')
    expect(auskunftsfolge(true, { zeigtListe: true, ersteAuskunft: true, zuGemerkt: true })).toBe('zu-und-nachholen')
  })
})

describe('§383 Was eine Antwort an die Liste für die Seite heißt', () => {
  it('423 mit der Kennung des Geräts: gesperrt', () => {
    expect(antwortlage(423, 'GERAET_GESPERRT')).toBe('gesperrt')
  })

  it('401 mit der Kennung des Geräts: koppeln', () => {
    expect(antwortlage(401, 'GERAET_UNBEKANNT')).toBe('koppeln')
  })

  it('GEGENPROBE: dieselben Zahlen mit einer anderen Kennung sagen nichts über das Gerät', () => {
    expect(antwortlage(423, 'PIN_PAUSE')).toBe('weiter')
    expect(antwortlage(423, undefined)).toBe('weiter')
    expect(antwortlage(401, undefined)).toBe('weiter')
    expect(antwortlage(401, 'GERAET_GESPERRT')).toBe('weiter')
  })

  it('GEGENPROBE: die Kennung mit einer anderen Zahl auch nicht', () => {
    expect(antwortlage(403, 'GERAET_GESPERRT')).toBe('weiter')
    expect(antwortlage(200, 'GERAET_GESPERRT')).toBe('weiter')
    expect(antwortlage(403, 'GERAET_UNBEKANNT')).toBe('weiter')
  })
})

describe('§383 Die Frist — aus der Uhr des Servers, von der Frage an', () => {
  const um9 = '2026-12-11T09:00:00.000Z'
  const fuenfNach = '2026-12-11T09:05:00.000Z'

  it('der Rest ist „bis" minus „jetzt" des Servers: fünf Minuten sind 300 000 ms', () => {
    expect(restAus({ bis: fuenfNach, jetzt: um9 })).toBe(300000)
    expect(restAus({ entsperrtBis: fuenfNach, jetzt: um9 })).toBe(300000)
  })

  it('„bis" geht vor „entsperrtBis"', () => {
    expect(restAus({ bis: '2026-12-11T09:01:00.000Z', entsperrtBis: fuenfNach, jetzt: um9 })).toBe(60000)
  })

  it('ist die Zeit schon um, ist der Rest 0 — nie negativ', () => {
    expect(restAus({ bis: um9, jetzt: fuenfNach })).toBe(0)
  })

  it('GEGENPROBE: ohne die Uhrzeit des Servers gibt es keinen Rest — mit der des Tablets wird nicht gerechnet', () => {
    expect(restAus({ bis: fuenfNach })).toBeNull()
    expect(restAus({ jetzt: um9 })).toBeNull()
    expect(restAus({ bis: 'bald', jetzt: um9 })).toBeNull()
    expect(restAus({ bis: fuenfNach, jetzt: 12 })).toBeNull()
    expect(restAus(null)).toBeNull()
    expect(restAus('x')).toBeNull()
  })

  it('offen bleibt der Bildschirm von der FRAGE an so lange — nicht von der Antwort an', () => {
    expect(offenBisNach(1000, 300000)).toBe(301000)
    expect(offenBisNach(1000, -5)).toBe(1000)
  })

  it('die Vorwarnung beginnt 30 Sekunden vor dem Ende', () => {
    expect(VORWARNUNG_MS).toBe(30000)
    expect(frist(100000, 69999)).toMatchObject({ abgelaufen: false, warnen: false })
    expect(frist(100000, 70000)).toMatchObject({ abgelaufen: false, warnen: true })
  })

  it('die letzte Sekunde steht da, bis sie um ist — dann ist abgelaufen', () => {
    expect(frist(100000, 99001)).toEqual({ abgelaufen: false, warnen: true, sekunden: 1 })
    expect(frist(100000, 99999)).toEqual({ abgelaufen: false, warnen: true, sekunden: 1 })
    expect(frist(100000, 100000)).toEqual({ abgelaufen: true, warnen: false, sekunden: 0 })
    expect(frist(100000, 100001)).toEqual({ abgelaufen: true, warnen: false, sekunden: 0 })
  })
})

describe('§383 Das Lebenszeichen', () => {
  it('höchstens alle 30 Sekunden', () => {
    expect(LEBENSZEICHEN_ABSTAND_MS).toBe(30000)
    const z = { beruehrtUm: 10000, verlaengertUm: 5000, versuchtUm: 0 }
    expect(lebenszeichenFaellig(z, 34999)).toBe(false)
    expect(lebenszeichenFaellig(z, 35000)).toBe(true)
  })

  it('GEGENPROBE: ohne eine Berührung seit der letzten Verlängerung keines — auch nach Stunden nicht', () => {
    expect(lebenszeichenFaellig({ beruehrtUm: 5000, verlaengertUm: 5000, versuchtUm: 0 }, 9_000_000)).toBe(false)
    expect(lebenszeichenFaellig({ beruehrtUm: 4000, verlaengertUm: 5000, versuchtUm: 0 }, 9_000_000)).toBe(false)
  })

  it('ein vergeblicher Versuch zählt für den Abstand mit — ohne Netz nicht jede Sekunde eines', () => {
    const z = { beruehrtUm: 50000, verlaengertUm: 10000, versuchtUm: 45000 }
    expect(lebenszeichenFaellig(z, 74999)).toBe(false)
    expect(lebenszeichenFaellig(z, 75000)).toBe(true)
  })

  /*
   * Die Folge daraus, durchgespielt: Der Server verlängert, wenn das
   * Lebenszeichen ankommt, um fünf Minuten (300 s). Die Seite sieht jede
   * Sekunde nach. Gesperrt wird also 300 s nach dem letzten Lebenszeichen —
   * und das ist nie FRÜHER als 300 s nach der letzten Berührung.
   */
  function gesperrtNach(beruehrungen: number[]): number {
    const z = { beruehrtUm: 0, verlaengertUm: 0, versuchtUm: 0 }
    let offenBis = 300_000
    for (let jetzt = 0; jetzt <= 3_600_000; jetzt += 1000) {
      if (jetzt >= offenBis) return jetzt
      if (beruehrungen.indexOf(jetzt) >= 0) z.beruehrtUm = jetzt
      if (lebenszeichenFaellig(z, jetzt)) { z.versuchtUm = jetzt; z.verlaengertUm = jetzt; offenBis = jetzt + 300_000 }
    }
    return -1
  }

  it('ohne Berührung ist nach genau fünf Minuten zu', () => {
    expect(gesperrtNach([])).toBe(300000)
  })

  it('fünf Minuten nach der LETZTEN Berührung — die Berührung in Sekunde 10 wird in Sekunde 30 gemeldet', () => {
    expect(gesperrtNach([10000])).toBe(330000)
  })

  it('eine Berührung nach einer halben Minute Ruhe wird sofort gemeldet: genau 300 s danach ist zu', () => {
    expect(gesperrtNach([200000])).toBe(500000)
    expect(gesperrtNach([10000, 200000, 299000])).toBe(599000)
  })

  it('nie früher als 300 s und nie später als 330 s nach der letzten Berührung', () => {
    for (const letzte of [1000, 29000, 30000, 31000, 59000, 150000, 299000]) {
      const dauer = gesperrtNach([letzte]) - letzte
      expect(dauer, String(letzte)).toBeGreaterThanOrEqual(300000)
      expect(dauer, String(letzte)).toBeLessThanOrEqual(330000)
    }
  })
})

describe('§383 Das Ziffernfeld', () => {
  it('eine Ziffer kommt dazu, „zurück" nimmt die letzte weg', () => {
    expect(pinTaste('', '1', 6)).toBe('1')
    expect(pinTaste('12', '0', 6)).toBe('120')
    expect(pinTaste('123', 'zurueck', 6)).toBe('12')
    expect(pinTaste('', 'zurueck', 6)).toBe('')
  })

  it('nach sechs Ziffern nimmt es keine mehr an', () => {
    expect(pinTaste('123456', '7', 6)).toBe('123456')
    expect(pinTaste('12345', '6', 6)).toBe('123456')
  })

  it('GEGENPROBE: was keine einzelne Ziffer ist, ändert nichts', () => {
    for (const taste of ['a', '12', '', ' ', 'Enter', '١']) expect(pinTaste('12', taste, 6), taste).toBe('12')
  })

  it('abschicken lässt sich eine PIN von vier bis sechs Ziffern', () => {
    expect(pinBereit('123', 4, 6)).toBe(false)
    expect(pinBereit('1234', 4, 6)).toBe(true)
    expect(pinBereit('123456', 4, 6)).toBe(true)
    expect(pinBereit('1234567', 4, 6)).toBe(false)
    expect(pinBereit('12a4', 4, 6)).toBe(false)
    expect(pinBereit('', 4, 6)).toBe(false)
  })
})

describe('§383 Nach einem gescheiterten Entsperren', () => {
  it('falsche PIN mit übrigen Versuchen: noch einmal, der Name bleibt', () => {
    expect(nachEntsperrfehler(403, { code: 'PIN_FALSCH', uebrig: 4 })).toBe('nochmal')
    expect(nachEntsperrfehler(403, { code: 'PIN_FALSCH', uebrig: 1 })).toBe('nochmal')
  })

  it('die PIN ruht oder ist gelöscht: zurück zu den Namen', () => {
    expect(nachEntsperrfehler(423, { code: 'PIN_PAUSE', bis: '2026-12-11T09:15:00.000Z' })).toBe('zurueck')
    expect(nachEntsperrfehler(410, { code: 'PIN_ENTZOGEN' })).toBe('zurueck')
  })

  it('„falsch" ohne eine Zahl übriger Versuche — die Person steht nicht (mehr) auf der Liste: zurück zu den Namen', () => {
    expect(nachEntsperrfehler(403, { code: 'PIN_FALSCH', uebrig: null })).toBe('zurueck')
    expect(nachEntsperrfehler(403, { code: 'PIN_FALSCH' })).toBe('zurueck')
  })

  it('401: das Tablet ist kein Gerät mehr — koppeln', () => {
    expect(nachEntsperrfehler(401, { code: 'GERAET_UNBEKANNT' })).toBe('koppeln')
  })

  it('alles andere (eine Eingabe, die keine PIN ist; ein Fehler des Servers): noch einmal', () => {
    expect(nachEntsperrfehler(400, { error: 'Bitte wähl deinen Namen.' })).toBe('nochmal')
    expect(nachEntsperrfehler(500, null)).toBe('nochmal')
  })
})

describe('§383 Der Hinweis auf falsche PINs seit dem letzten Entsperren', () => {
  it('ohne Fehlversuch keiner', () => {
    for (const zahl of [0, undefined, null, '3', -1, 0.5]) expect(fehlversuchshinweis(zahl), String(zahl)).toBeNull()
  })

  it('der ganze Satz bei einem Fehlversuch', () => {
    expect(fehlversuchshinweis(1)).toBe(
      'Seit deinem letzten Entsperren wurde unter deinem Namen einmal eine falsche PIN eingegeben. '
      + 'Warst du das nicht selbst, leg bitte an deinem eigenen Gerät eine neue PIN fest und sag der Leitung Bescheid.',
    )
  })

  it('bei mehreren steht die Zahl da', () => {
    expect(fehlversuchshinweis(3)).toContain('unter deinem Namen 3-mal eine falsche PIN')
    expect(fehlversuchshinweis(14)).toContain('14-mal')
  })
})

describe('§383 Wie oft die Seite von selbst nachsieht', () => {
  it('gesperrt jede Minute, bei einer Störung alle 15 Sekunden', () => {
    expect(SPERRBILD_NACHSEHEN_MS).toBe(60000)
    expect(STOERUNG_NACHSEHEN_MS).toBe(15000)
  })
})

// ── Wächter über den Quelltext ─────────────────────────────────────────────

const LISTE = 'src/components/kita/Gruppenliste.tsx'
const EINWILLIGUNGEN = 'src/components/kita/Gruppeneinwilligungen.tsx'
// §396 Das Verbandbuch der Gruppe — der dritte Baustein, der am Gruppengerät erscheint.
const VERBANDBUCH = 'src/components/kita/Verbandbuch.tsx'
const SEITE = 'src/components/kita/Gruppengeraet.tsx'

describe('§383 WÄCHTER: Was am Gruppengerät erscheint, fragt über den Abruf der Seite', () => {
  it('die Seite zeigt offen genau die Gruppenliste — eingebettet in ihren Abruf', () => {
    const q = ohneKommentare(lies(SEITE))
    const offen = stueck(q, '<KitaAbrufContext.Provider value={abruf}>', '</KitaAbrufContext.Provider>')
    expect(offen.replace(/\s+/g, '')).toBe('<KitaAbrufContext.Providervalue={abruf}><Gruppenliste/>')
    expect(q.split('<Gruppenliste').length - 1).toBe(1)
  })

  for (const datei of [LISTE, EINWILLIGUNGEN, VERBANDBUCH]) {
    it(`${datei.split('/').pop()} ruft fetch nicht selbst auf`, () => {
      const q = ohneKommentare(lies(datei))
      expect(q).toContain('const abruf = useKitaAbruf()')
      expect(NACKTER_ABRUF.test(q)).toBe(false)
    })
  }

  it('GEGENPROBE: der Wächter erkennt einen Aufruf von fetch — und hält abruf( nicht dafür', () => {
    expect(NACKTER_ABRUF.test('const r = await fetch(`/api/kita/gruppe`)')).toBe(true)
    expect(NACKTER_ABRUF.test('fetch(pfad)')).toBe(true)
    expect(NACKTER_ABRUF.test('const r = await abruf(`/api/kita/gruppe`)')).toBe(false)
    expect(NACKTER_ABRUF.test('const r = await window.fetch(pfad)')).toBe(false)
  })

  it('die Liste bettet aus ihrem Ordner nur ein, was dieser Wächter kennt', () => {
    const eingebettet = (datei: string) => {
      const treffer: string[] = []
      const muster = /^import .* from '(\.\/[^']+)'$/gm
      const q = lies(datei)
      let m = muster.exec(q)
      while (m) { treffer.push(m[0]); m = muster.exec(q) }
      return treffer
    }
    expect(eingebettet(LISTE)).toEqual([
      "import { terminzeit } from './Terminliste'",
      "import { Gruppeneinwilligungen } from './Gruppeneinwilligungen'",
      "import { Verbandbuch, Vorfallformular } from './Verbandbuch'",
    ])
    expect(eingebettet(EINWILLIGUNGEN)).toEqual([])
    expect(eingebettet(VERBANDBUCH)).toEqual([])
  })

  it('in der Seite selbst steht fetch an genau einer Stelle — dort, wo der Kopf des Geräts gesetzt wird', () => {
    const q = ohneKommentare(lies(SEITE))
    expect(q.split('fetch(').length - 1).toBe(1)
    const frage = stueck(q, 'const frage = useCallback(', 'const zu = useCallback(')
    expect(frage).toContain('const eigen = geraetekopf(still)')
    expect(frage).toContain('Object.keys(eigen).forEach(name => kopf.set(name, eigen[name]))')
    expect(frage).toContain('return fetch(pfad, { ...init, headers: kopf, cache: \'no-store\' })')
  })
})

describe('§383 WÄCHTER: Was eine Ansicht von selbst nachlädt, verlängert das Entsperren nicht', () => {
  it('die Liste: zurück im Vordergrund lädt sie mit `vonSelbst`', () => {
    const q = ohneKommentare(lies(LISTE))
    expect(q.split("'visibilitychange', sichtbar)").length - 1).toBe(2)   // anmelden und abmelden — also genau EIN Lauscher
    expect(q).toContain("const sichtbar = () => { if (document.visibilityState === 'visible') void laden(undefined, true) }")
    expect(q).toContain('const r = await abruf(`/api/kita/gruppe?${frage}`, undefined, { vonSelbst })')
  })

  it('die Einwilligungen ebenso', () => {
    const q = ohneKommentare(lies(EINWILLIGUNGEN))
    expect(q.split("'visibilitychange', sichtbar)").length - 1).toBe(2)
    expect(q).toContain("const sichtbar = () => { if (document.visibilityState === 'visible') void laden(true) }")
    expect(q.replace(/\s+/g, ' ')).toContain("undefined, { vonSelbst }, )")
  })

  it('§396 das Verbandbuch ebenso — und nach einer eigenen Handlung lädt es als getippt, nicht als von selbst', () => {
    const q = ohneKommentare(lies(VERBANDBUCH))
    expect(q.split("'visibilitychange', sichtbar)").length - 1).toBe(2)
    expect(q).toContain("const sichtbar = () => { if (document.visibilityState === 'visible') void laden(true) }")
    expect(q).toContain('const r = await abruf(`/api/kita/vorfaelle?${frage}`, undefined, { vonSelbst })')
    expect(q.match(/laden\(true\)/g)).toHaveLength(1)
  })

  it('keine der drei lädt nach einer Uhr nach', () => {
    for (const datei of [LISTE, EINWILLIGUNGEN, VERBANDBUCH]) {
      const q = ohneKommentare(lies(datei))
      const uhren = q.match(/set(Interval|Timeout)\([^\n]*/g) ?? []
      for (const u of uhren) expect(u, `${datei}: ${u}`).not.toMatch(/laden|abruf/)
    }
  })

  it('die Seite schickt, was `vonSelbst` ist, als „still" — und rechnet dafür keine Verlängerung', () => {
    const abruf = stueck(ohneKommentare(lies(SEITE)), 'const abruf = useCallback<KitaAbruf>(', 'const lebenszeichen = useCallback(')
    expect(abruf).toContain('const still = stilleAnfrage(!!art?.vonSelbst, getippt.current)')
    expect(abruf).toContain('const r = await frage(pfad, init, still)')
    expect(abruf).toContain('} else if (r.ok && !still) {')
  })

  it('still ist auch, was hinausgeht, bevor seit dem Öffnen jemand getippt hat', () => {
    expect(stilleAnfrage(false, false)).toBe(true)
    expect(stilleAnfrage(true, false)).toBe(true)
  })

  it('GEGENPROBE: hat jemand getippt, ist nur noch still, was die Liste von selbst nachlädt', () => {
    expect(stilleAnfrage(false, true)).toBe(false)
    expect(stilleAnfrage(true, true)).toBe(true)
  })

  it('getippt hat jemand nach einer PIN und nach einer Berührung — nach einem Neuladen der Seite noch niemand', () => {
    const q = ohneKommentare(lies(SEITE))
    expect(q).toContain('const getippt = useRef(false)')
    // Drei Stellen schreiben es, in dieser Reihenfolge im Quelltext: die Auskunft „auf", die Berührung, die PIN.
    expect(q.match(/getippt\.current = \w+/g)).toEqual(['getippt.current = false', 'getippt.current = true', 'getippt.current = true'])
    // Wo sie stehen — gemessen an den beiden Stellen, die die Liste öffnen. (Nicht an deren Bedingungen: Die hält
    // der Wächter darunter fest, und ein Fehler DORT soll dort auffallen, nicht hier.)
    const nein = q.indexOf('getippt.current = false')
    expect(nein).toBeGreaterThan(q.indexOf('const folgt = auskunftsfolge('))
    expect(nein).toBeLessThan(q.indexOf("zeige('offen')"))
    expect(q).toContain('const beruehrt = () => { getippt.current = true; zeiten.current.beruehrtUm = Date.now(); if (pruefen()) setVerdeckt(false) }')
    const ja = q.lastIndexOf('getippt.current = true')
    expect(ja).toBeGreaterThan(q.indexOf('const entsperren = async () => {'))
    expect(ja).toBeLessThan(q.lastIndexOf("zeige('offen')"))
  })

  it('als Berührung zählen Finger, Taste, Rad und der ausgelöste Knopf — abgehört, bevor der Knopf selbst es erfährt', () => {
    const q = ohneKommentare(lies(SEITE))
    const an = (q.match(/window\.addEventListener\('(\w+)', beruehrt, [^)]*\)/g) ?? [])
    expect(an).toEqual([
      "window.addEventListener('pointerdown', beruehrt, true)",
      "window.addEventListener('keydown', beruehrt, true)",
      "window.addEventListener('click', beruehrt, true)",
      "window.addEventListener('wheel', beruehrt, { capture: true, passive: true })",
    ])
    expect((q.match(/window\.removeEventListener\('\w+', beruehrt, true\)/g) ?? [])).toHaveLength(4)
  })

  it('die Auskunft über das Gerät fragt die Seite immer still', () => {
    const q = ohneKommentare(lies(SEITE))
    expect(q.split("frage('/api/geraet'").length - 1).toBe(1)
    expect(q).toContain("r = await frage('/api/geraet', {}, true)")
  })
})

describe('§383 WÄCHTER: Die Seite öffnet die Liste an genau zwei Stellen', () => {
  const q = ohneKommentare(lies(SEITE))

  it('es gibt zwei — und die Ansicht wechselt nur über `zeige`', () => {
    expect(q.split("zeige('offen')").length - 1).toBe(2)
    expect(q.split('setAnsicht(').length - 1).toBe(1)
    expect(q).toContain('const zeige = useCallback((a: Ansicht) => { sicht.current = a; setAnsicht(a) }, [])')
  })

  it('nach einer Auskunft nur, wenn `auskunftsfolge` „auf" sagt', () => {
    const lesen = stueck(q, 'const standLesen = useCallback(', 'const sperren = useCallback(')
    const auf = lesen.indexOf("zeige('offen')")
    expect(auf).toBeGreaterThan(0)
    const bedingung = lesen.lastIndexOf('if (', auf)
    expect(lesen.slice(bedingung, auf).split('\n')[0].trim()).toBe("if (folgt === 'auf') {")
    expect(lesen).toContain('zeigtListe: sicht.current === \'offen\', ersteAuskunft, zuGemerkt: zuGemerkt(),')
    expect(lesen).toContain('const folgt = auskunftsfolge(rest > 0, {')
  })

  it('nach einer PIN nur, wenn der Server sie angenommen hat — und dann ist der Merker gelöscht', () => {
    const pin = stueck(q, 'const entsperren = async () => {', 'const tippen = useRef')
    const auf = pin.indexOf("zeige('offen')")
    expect(auf).toBeGreaterThan(0)
    const bedingung = pin.lastIndexOf('if (', auf)
    expect(pin.slice(bedingung, auf).split('\n')[0].trim()).toBe('if (r.ok) {')
    expect(pin.slice(bedingung, auf)).toContain('zuMerken(false)')
    expect(q.split('zuMerken(false)').length - 1).toBe(1)
  })

  it('jedes Sperren setzt den Merker, bevor irgendetwas gefragt wird', () => {
    const zu = stueck(q, 'const zu = useCallback(', 'const stoert = useCallback(')
    expect(zu.indexOf('zuMerken(true)')).toBeGreaterThan(0)
    expect(zu.indexOf('zuMerken(true)')).toBeLessThan(zu.indexOf("zeige('gesperrt')"))
    const sperren = stueck(q, 'const sperren = useCallback(', 'const abruf = useCallback<KitaAbruf>(')
    expect(sperren.indexOf('zu(selbst)')).toBeGreaterThan(0)
    expect(sperren.indexOf('zu(selbst)')).toBeLessThan(sperren.indexOf("frage('/api/geraet/sperren'"))
  })

  it('im Speicher des Browsers steht nichts als dieser Merker', () => {
    expect(q.split('localStorage.').length - 1).toBe(3)   // setzen, löschen, lesen
    expect(q.split('ZU_MERKER').length - 1).toBe(4)       // der Name und dieselben drei Stellen
    expect(q).toContain("window.localStorage.setItem(ZU_MERKER, '1')")
    expect(q).not.toContain('sessionStorage')
    expect(q).not.toContain('indexedDB')
    for (const datei of ['src/lib/kita/geraeteseite.ts', 'src/lib/kita/abruf.ts']) {
      expect(ohneKommentare(lies(datei)), datei).not.toMatch(/localStorage|sessionStorage|indexedDB/)
    }
  })
})

describe('§383 WÄCHTER: Was die Liste vom Server hört, gilt sofort', () => {
  const abruf = stueck(ohneKommentare(lies(SEITE)), 'const abruf = useCallback<KitaAbruf>(', 'const lebenszeichen = useCallback(')

  it('„gesperrt" (423) macht den Bildschirm zu — nicht erst nach der nächsten Auskunft', () => {
    expect(abruf).toContain("if (lage === 'gesperrt') { zu(false); void standLesen() }")
    expect(abruf).toContain('const lage = antwortlage(r.status, d.code)')
  })

  it('gelesen wird eine Abschrift der Antwort — die Liste bekommt ihre unangetastet', () => {
    expect(abruf).toContain('const d = await r.clone().json().catch(() => ({})) as { code?: unknown }')
    expect(abruf.split('r.json()').length - 1).toBe(0)
  })
})

/*
 * Lesen und Tippen überlappen sich: Eine Antwort, die vor einem Tippen
 * angefragt wurde, kann nach ihm ankommen. Den Augenblick kann keine Prüfung
 * am laufenden Programm herstellen — es bleibt der Blick in den Quelltext.
 */
describe('§383 WÄCHTER: Eine Antwort, die von einer Handlung überholt wurde, gilt nicht mehr', () => {
  const q = ohneKommentare(lies(SEITE))

  it('die Auskunft über das Gerät: verworfen, wenn inzwischen etwas geschehen ist — oder ein Sperren noch läuft', () => {
    const lesen = stueck(q, 'const standLesen = useCallback(', 'const sperren = useCallback(')
    expect(lesen.indexOf('const nummer = folge.current')).toBeGreaterThan(0)
    expect(lesen.indexOf('const nummer = folge.current')).toBeLessThan(lesen.indexOf("frage('/api/geraet'"))
    expect(lesen).toContain('if (nummer !== folge.current || schliesst.current > 0) return')
    expect(lesen.indexOf('if (nummer !== folge.current || schliesst.current > 0) return')).toBeLessThan(lesen.indexOf('lageAus('))
  })

  it('auch die Antwort an einen Aufbau der Seite, den es nicht mehr gibt: Beim Laden gilt EINE Auskunft', () => {
    // Der Entwicklungsserver baut jede Seite zur Probe zweimal auf und fragt damit zweimal. Ohne das Abräumen
    // galten dort beide Antworten — die zweite deckte zu, was die erste falsch machte (X234 und X250 blieben
    // im Browser unbemerkt).
    const laden = stueck(q, 'const standLesen = useCallback(', 'const sperren = useCallback(')
    const anfang = laden.indexOf('const abgebaut = useCallback(')
    expect(anfang).toBeGreaterThan(0)
    expect(laden.slice(anfang).replace(/\s+/g, ' ')).toContain(
      'const abgebaut = useCallback(() => { folge.current++ }, []) useEffect(() => { void standLesen() return abgebaut }, [standLesen, abgebaut])',
    )
  })

  it('die Antwort an die Liste: Sie ändert dann nichts mehr an Bildschirm und Frist', () => {
    const abruf = stueck(q, 'const abruf = useCallback<KitaAbruf>(', 'const lebenszeichen = useCallback(')
    expect(abruf.indexOf('const nummer = folge.current')).toBeLessThan(abruf.indexOf('await frage(pfad, init, still)'))
    const verworfen = abruf.indexOf('if (nummer !== folge.current) return r')
    expect(verworfen).toBeGreaterThan(0)
    expect(verworfen).toBeLessThan(abruf.indexOf('if (r.status === 401 || r.status === 423) {'))
  })

  it('gezählt wird, wenn eine Handlung beginnt UND wenn sie gelungen ist', () => {
    for (const [name, anfang, ende] of [
      ['entsperren', 'const entsperren = async () => {', 'const tippen = useRef'],
      ['koppeln', 'const koppeln = async () => {', 'const grenzen = '],
    ] as const) {
      const f = stueck(q, anfang, ende)
      expect(f.split('folge.current++').length - 1, name).toBe(2)
      expect(f.indexOf('folge.current++'), name).toBeLessThan(f.indexOf('await frage('))
      expect(f.lastIndexOf('folge.current++'), name).toBeGreaterThan(f.indexOf('if (r.ok) {'))
    }
    const zu = stueck(q, 'const zu = useCallback(', 'const stoert = useCallback(')
    expect(zu.split('\n')[1].trim()).toBe('folge.current++')
    const sperren = stueck(q, 'const sperren = useCallback(', 'const abruf = useCallback<KitaAbruf>(')
    expect(sperren.replace(/\s+/g, ' ')).toContain('schliesst.current-- folge.current++ void standLesen()')
  })

  it('eine Auskunft von vor der letzten Verlängerung stellt die Frist nicht zurück', () => {
    expect(q).toContain('if (gefragtUm >= zeiten.current.verlaengertUm) offenBis.current = offenBisNach(gefragtUm, rest)')
  })
})

describe('§383 WÄCHTER: Ein doppelter Tipp ist ein Versuch', () => {
  const q = ohneKommentare(lies(SEITE))

  for (const [name, anfang, ende] of [
    ['Entsperren', 'const entsperren = async () => {', 'const tippen = useRef'],
    ['Koppeln', 'const koppeln = async () => {', 'const grenzen = '],
  ] as const) {
    it(`${name}: gesperrt wird sofort, nicht erst beim nächsten Zeichnen — und wieder frei in jedem Fall`, () => {
      const f = stueck(q, anfang, ende)
      const erste = f.split('\n')[1].trim()
      expect(erste.endsWith('|| beschaeftigt.current) return')).toBe(true)
      expect(f.split('\n')[2].trim()).toBe('beschaeftigt.current = true')
      const zuletzt = f.slice(f.lastIndexOf('} finally {'))
      expect(zuletzt).toContain('beschaeftigt.current = false')
    })
  }
})

describe('§383 WÄCHTER: Das Lebenszeichen tut am Server nichts', () => {
  const quelle = lies('src/app/api/kita/gruppe/lebenszeichen/route.ts')
  const q = ohneKommentare(quelle)

  it('es schreibt nichts — verlängert wird in `requireKita`, an derselben Stelle wie bei jedem anderen Weg', () => {
    expect(q).not.toMatch(/\.(update|updateMany|create|createMany|upsert|delete|deleteMany)\(|\$transaction|\$executeRaw/)
    expect(q.split('prisma.').length - 1).toBe(1)
    expect(q).toContain('prisma.kitaGeraet.findUnique(')
  })

  it('es liest nur die Frist des Geräts, das gefragt hat — kein Kind, keine Gruppe', () => {
    expect(q).toContain('where: { id: k.geraet.id }, select: { entsperrtBis: true },')
    expect(q).not.toMatch(/kind|unit|zugriff/i)
  })

  it('ist das Gerät in diesem Augenblick gesperrt worden, sagt es das (423) — und meldet nicht „ok"', () => {
    expect(q).toContain('if (!zeile?.entsperrtBis || zeile.entsperrtBis.getTime() <= jetzt.getTime()) {')
    expect(q).toContain('return NextResponse.json({ error: GERAET_TEXT.gesperrt, code: GERAET_CODES.gesperrt }, { status: 423 })')
  })

  it('ohne Gerät gibt es nichts zu verlängern: 400, bevor irgendetwas gelesen wird', () => {
    const ohne = q.indexOf('if (!k.geraet) {')
    expect(ohne).toBeGreaterThan(0)
    expect(ohne).toBeLessThan(q.indexOf('prisma.'))
    expect(q.slice(ohne, q.indexOf('prisma.'))).toContain('{ status: 400 }')
  })
})

describe('§383 WÄCHTER: Am Tablet bleibt keine Antwort der Kita-Edition liegen', () => {
  const sw = lies('public/sw.js')

  it('der Dienst im Browser hebt genau fünf Antworten auf — keine der Kita-Edition, keine des Geräts', () => {
    const liste = stueck(sw, 'const OFFLINE_LESBAR = [', ']')
    expect(liste.match(/'[^']+'/g)).toEqual([
      "'/api/schedule-entries'", "'/api/shifts'", "'/api/time-tracking/stempeln'", "'/api/absences'", "'/api/vacation-requests'",
    ])
    expect(sw).toContain('const darfLiegenbleiben = OFFLINE_LESBAR.some(p => url.pathname === p)')
  })

  it('was gebucht, gesperrt oder entsperrt wird, fasst er gar nicht an: Er greift nur beim Lesen ein', () => {
    const anfang = sw.indexOf("self.addEventListener('fetch', event => {")
    expect(anfang).toBeGreaterThan(0)
    const erste = sw.slice(anfang).split('\n').map(z => z.trim()).filter(z => z.startsWith('if (')).slice(0, 1)
    expect(erste).toEqual(["if (request.method !== 'GET') return"])
  })
})

describe('§383 WÄCHTER: Die Adresse /geraet', () => {
  const q = ohneKommentare(lies('src/app/geraet/page.tsx'))

  it('steht in keiner Suchmaschine und gibt ihre Adresse nicht weiter', () => {
    expect(q).toContain("referrer: 'no-referrer'")
    expect(q).toContain('robots: { index: false, follow: false }')
  })

  it('zeigt nichts als die Seite des Geräts — ohne Anmeldung, ohne eigene Daten', () => {
    expect(q).toContain('return <Gruppengeraet />')
    expect(q).not.toMatch(/prisma|cookies\(|getSession|redirect\(/)
  })
})
