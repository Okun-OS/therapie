import { describe, it, expect, afterEach } from 'vitest'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'
import {
  CODE_LAENGE, CODE_MINUTEN, CODE_ZEICHEN, ENTSPERRT_MINUTEN, GERAETEWEGE, GERAET_KEKS, GERAET_OFFEN_KEKS,
  PIN_TEXT,
  codeLesen, codeZeigen, entsperrtBis, geraetEntsperrt, geraetewegOffen, nachFehlversuch, pinPause, pinPruefen,
  sperrname, sperrnamen,
} from '../kita/geraet'
import {
  codeErzeugen, codeSiegel, geheimnisAbdruck, geheimnisErzeugen, markenAbdruck, pinSiegel, pinStimmt,
} from '../kita/geraetesiegel'
import { offenFuer } from '../kita/geraetedaten'
import { DATENARTEN, datenartenFuer } from '../dsgvo-katalog'
import { kinderModelle } from '../kita/loeschkonzept'

/**
 * §382 Das Gruppengerät — die Regeln, die Siegel und die Stellen im Quelltext,
 * an denen die Reihenfolge zählt.
 *
 * Was an der Schnittstelle steht (koppeln, entsperren, die Wege, das
 * Zählen der Fehlversuche unter Last), prüft
 * `pruefungen/au-kita-gruppengeraet.mjs` gegen einen laufenden Server.
 */

const lies = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')
const ohneKommentare = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

/** Der Rumpf einer Funktion: von ihrem Kopf bis zur nächsten Zeile, die mit `export ` oder `const ` beginnt. */
function rumpf(quelle: string, kopf: string): string {
  const anfang = quelle.indexOf(kopf)
  expect(anfang, `„${kopf}" nicht gefunden`).toBeGreaterThan(0)
  const rest = quelle.slice(anfang + kopf.length)
  const ende = rest.search(/\n(export |const |function |\/\*\*)/)
  return ohneKommentare(ende < 0 ? rest : rest.slice(0, ende))
}

/** Die Stellen in der Reihenfolge, in der sie stehen müssen. Jede muss es geben. */
function inDieserReihenfolge(text: string, stellen: string[]) {
  let davor = -1
  for (const s of stellen) {
    const hier = text.indexOf(s)
    expect(hier, `„${s}" fehlt`).toBeGreaterThanOrEqual(0)
    expect(hier, `„${s}" steht zu früh`).toBeGreaterThan(davor)
    davor = hier
  }
}

const JETZT = new Date('2026-12-11T09:00:00.000Z')
const minuten = (n: number) => new Date(JETZT.getTime() + n * 60_000)

describe('§382 Der Code zum Koppeln', () => {
  it('hat 32 verschiedene Zeichen — und keines, das sich am Tablet verliest', () => {
    expect(new Set(CODE_ZEICHEN.split('')).size).toBe(32)
    for (const z of ['I', 'O', '0', '1']) expect(CODE_ZEICHEN, z).not.toContain(z)
  })

  it('wird gelesen, wie er getippt wird: klein, mit Strich, mit Leerzeichen', () => {
    expect(codeLesen('abcd-efgh')).toBe('ABCDEFGH')
    expect(codeLesen(' ABCD EFGH ')).toBe('ABCDEFGH')
    expect(codeLesen('ABCDEFGH')).toBe('ABCDEFGH')
  })

  it('GEGENPROBE: was kein Code sein kann, ist keiner', () => {
    expect(codeLesen('ABCDEFG')).toBeNull()        // zu kurz
    expect(codeLesen('ABCDEFGHJ')).toBeNull()      // zu lang
    expect(codeLesen('ABCDEFG1')).toBeNull()       // die 1 gibt es nicht
    expect(codeLesen('ABCDEFGO')).toBeNull()       // das O auch nicht
    expect(codeLesen('ABCD_EFGH')).toBeNull()
    expect(codeLesen('')).toBeNull()
    expect(codeLesen(12345678)).toBeNull()
    expect(codeLesen(null)).toBeNull()
  })

  it('steht für die Leitung in zwei Vierergruppen da', () => {
    expect(codeZeigen('ABCDEFGH')).toBe('ABCD-EFGH')
  })

  it('ein erzeugter Code hat die Länge, nur erlaubte Zeichen — und wird so gelesen, wie er gezeigt wird', () => {
    for (let i = 0; i < 50; i++) {
      const code = codeErzeugen()
      expect(code).toHaveLength(CODE_LAENGE)
      expect(codeLesen(codeZeigen(code))).toBe(code)
    }
  })

  it('gilt eine Viertelstunde', () => {
    expect(CODE_MINUTEN).toBe(15)
  })
})

describe('§382 Was als PIN taugt', () => {
  it('vier bis sechs Ziffern gehen durch', () => {
    // Die führende Null bleibt stehen: Eine PIN ist Text, keine Zahl. Was FAST eine Reihe ist, steht in der Gegenprobe unten.
    for (const pin of ['2580', '4711', '13579', '135790', '0258']) {
      expect(pinPruefen(pin), pin).toEqual({ ok: true, pin })
    }
  })

  it('zu kurz und zu lang nicht', () => {
    expect(pinPruefen('258')).toEqual({ ok: false, fehler: PIN_TEXT.laenge })
    expect(pinPruefen('2580147')).toEqual({ ok: false, fehler: PIN_TEXT.laenge })
  })

  it('nur Ziffern — kein Buchstabe, kein Leerzeichen, keine Zahl statt Text', () => {
    for (const pin of ['25a0', '25 80', '', ' 2580', '２５８０']) expect(pinPruefen(pin), pin).toEqual({ ok: false, fehler: PIN_TEXT.ziffern })
    expect(pinPruefen(2580)).toEqual({ ok: false, fehler: PIN_TEXT.ziffern })
    expect(pinPruefen(undefined)).toEqual({ ok: false, fehler: PIN_TEXT.ziffern })
  })

  it('lauter gleiche Ziffern nicht', () => {
    for (const pin of ['0000', '7777', '999999']) expect(pinPruefen(pin), pin).toEqual({ ok: false, fehler: PIN_TEXT.gleich })
  })

  it('die Reihe nicht — aufwärts wie abwärts', () => {
    for (const pin of ['1234', '0123', '6789', '456789', '4321', '9876', '987654']) {
      expect(pinPruefen(pin), pin).toEqual({ ok: false, fehler: PIN_TEXT.reihe })
    }
  })

  it('GEGENPROBE: fast eine Reihe ist keine', () => {
    for (const pin of ['1235', '0124', '1243', '2468', '8901']) expect(pinPruefen(pin).ok, pin).toBe(true)
  })
})

describe('§382 Falsche Versuche', () => {
  it('die ersten vier: falsch, mit der Zahl, die bleibt', () => {
    expect(nachFehlversuch(0, JETZT)).toEqual({ art: 'falsch', fehlversuche: 1, uebrig: 4 })
    expect(nachFehlversuch(3, JETZT)).toEqual({ art: 'falsch', fehlversuche: 4, uebrig: 1 })
  })

  it('der fünfte: Die PIN ruht eine Viertelstunde', () => {
    // Die Zahlen stehen hier ausgeschrieben: Mit den Konstanten des Programms gerechnet, bliebe der Test grün,
    // wenn jemand aus der Viertelstunde eine Minute macht — sein Name behauptete dann etwas, das er nicht prüft.
    expect(nachFehlversuch(4, JETZT)).toEqual({ art: 'pause', fehlversuche: 5, bis: minuten(15) })
  })

  it('nach der Pause geht es mit SECHS weiter, nicht mit eins — und der zehnte ruht wieder', () => {
    expect(nachFehlversuch(5, JETZT)).toEqual({ art: 'falsch', fehlversuche: 6, uebrig: 4 })
    expect(nachFehlversuch(9, JETZT)).toEqual({ art: 'pause', fehlversuche: 10, bis: minuten(15) })
  })

  it('der fünfzehnte in Folge: Die PIN ist weg', () => {
    expect(nachFehlversuch(13, JETZT)).toEqual({ art: 'falsch', fehlversuche: 14, uebrig: 1 })
    expect(nachFehlversuch(14, JETZT)).toEqual({ art: 'entzogen' })
    expect(nachFehlversuch(40, JETZT)).toEqual({ art: 'entzogen' })
  })

  it('eine Pause gilt bis zu ihrem Ende — und keinen Augenblick länger', () => {
    expect(pinPause(minuten(1), JETZT)).toEqual(minuten(1))
    expect(pinPause(JETZT, JETZT)).toBeNull()
    expect(pinPause(minuten(-1), JETZT)).toBeNull()
    expect(pinPause(null, JETZT)).toBeNull()
  })
})

describe('§382 Entsperrt — und für wen', () => {
  const offen = { entsperrtVon: 'e1', entsperrtBis: minuten(2), entsperrtHash: markenAbdruck('marke-eins') }

  it('fünf Minuten nach der letzten Berührung ist Schluss', () => {
    expect(ENTSPERRT_MINUTEN).toBe(5)
    expect(entsperrtBis(JETZT)).toEqual(minuten(5))
  })

  it('entsperrt ist, wer entsperrt hat UND noch nicht abgelaufen ist', () => {
    expect(geraetEntsperrt(offen, JETZT)).toBe(true)
    expect(geraetEntsperrt({ ...offen, entsperrtBis: JETZT }, JETZT)).toBe(false)
    expect(geraetEntsperrt({ ...offen, entsperrtBis: minuten(-1) }, JETZT)).toBe(false)
    expect(geraetEntsperrt({ ...offen, entsperrtVon: null }, JETZT)).toBe(false)
    expect(geraetEntsperrt({ ...offen, entsperrtBis: null }, JETZT)).toBe(false)
  })

  it('offen ist das Gerät nur für den Browser mit der Marke', () => {
    expect(offenFuer(offen, 'marke-eins', JETZT)).toBe(true)
  })

  it('GEGENPROBE: derselbe Gerätekeks ohne Marke, mit einer fremden oder einer alten — zu', () => {
    expect(offenFuer(offen, undefined, JETZT)).toBe(false)
    expect(offenFuer(offen, '', JETZT)).toBe(false)
    expect(offenFuer(offen, 'marke-zwei', JETZT)).toBe(false)
    expect(offenFuer({ ...offen, entsperrtHash: null }, 'marke-eins', JETZT)).toBe(false)
  })

  it('die richtige Marke hilft nicht über das Ablaufen hinweg', () => {
    expect(offenFuer({ ...offen, entsperrtBis: minuten(-1) }, 'marke-eins', JETZT)).toBe(false)
  })

  it('die beiden Kekse heißen verschieden', () => {
    expect(GERAET_KEKS).not.toBe(GERAET_OFFEN_KEKS)
  })
})

describe('§382 Die Wege, die ein entsperrtes Gerät gehen darf', () => {
  const ein = (pfad: string) => pfad.replace('[id]', 'cm4abc123')

  it('es sind genau sieben — als achter das Lebenszeichen der Seite, das nichts öffnet (§383), als neunter die Abfrage nach dem Stand der Liste (§359), und vier für das Verbandbuch (§395)', () => {
    expect(GERAETEWEGE.map(w => `${w.methode} ${w.pfad}`)).toEqual([
      'GET /api/kita/gruppe',
      'POST /api/kita/gruppe/bestaetigen',
      'GET /api/kita/gruppe/einwilligungen',
      'POST /api/kita/aufenthalt',
      'POST /api/kita/abwesenheit',
      'DELETE /api/kita/abwesenheit/[id]',
      'GET /api/kita/kinder/[id]/kontakte',
      'POST /api/kita/gruppe/lebenszeichen',
      'GET /api/kita/gruppe/stand',
      'GET /api/kita/vorfaelle',
      'POST /api/kita/vorfaelle',
      'POST /api/kita/vorfaelle/[id]',
      'POST /api/kita/vorfaelle/[id]/zurueckziehen',
    ])
  })

  it('jeder davon ist offen — auch klein geschrieben und mit Schrägstrich am Ende', () => {
    for (const w of GERAETEWEGE) {
      expect(geraetewegOffen(w.methode, ein(w.pfad)), `${w.methode} ${w.pfad}`).toBe(true)
      expect(geraetewegOffen(w.methode.toLowerCase(), `${ein(w.pfad)}/`), `${w.methode} ${w.pfad}/`).toBe(true)
    }
  })

  it('GEGENPROBE: dieselbe Adresse mit einer anderen Methode ist zu', () => {
    expect(geraetewegOffen('POST', '/api/kita/gruppe')).toBe(false)
    expect(geraetewegOffen('DELETE', '/api/kita/gruppe')).toBe(false)
    expect(geraetewegOffen('POST', '/api/kita/kinder/cm4abc123/kontakte')).toBe(false)  // Kontakte ANLEGEN
    expect(geraetewegOffen('GET', '/api/kita/aufenthalt')).toBe(false)
    expect(geraetewegOffen('GET', '/api/kita/abwesenheit/cm4abc123')).toBe(false)
    expect(geraetewegOffen('GET', '/api/kita/gruppe/lebenszeichen')).toBe(false)
  })

  it('GEGENPROBE: was nur so ähnlich heißt oder tiefer liegt, ist zu', () => {
    for (const pfad of [
      '/api/kita/gruppenbuch', '/api/kita/gruppe/bestaetigen/mehr', '/api/kita/gruppe/einwilligungen/x',
      '/api/kita/gruppe/lebenszeichen/x', '/api/kita/lebenszeichen',
      '/api/kita/kinder', '/api/kita/kinder/cm4abc123', '/api/kita/kinder/cm4abc123/kontakte/x',
      '/api/kita/kinder//kontakte', '/api/kita', '/api/kita/uebersicht', '/api/kita/pin', '/api/kita/geraete',
      '/api/kita/geraete/cm4abc123/code', '/api/eltern/kinder', '/api/geraet',
    ]) {
      for (const methode of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) {
        expect(geraetewegOffen(methode, pfad), `${methode} ${pfad}`).toBe(false)
      }
    }
  })

  it('die Korrektur eines Eintrags bleibt der Leitung: /api/kita/aufenthalt/[id] steht nicht drin', () => {
    for (const methode of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) {
      expect(geraetewegOffen(methode, '/api/kita/aufenthalt/cm4abc123'), methode).toBe(false)
    }
  })

  it('zu jedem Weg gibt es die Schnittstelle — und sie lässt das Team durch `requireKita`', () => {
    for (const w of GERAETEWEGE) {
      const datei = join('src/app', w.pfad, 'route.ts')
      expect(existsSync(join(process.cwd(), datei)), datei).toBe(true)
      const quelle = lies(datei)
      const kopf = `export async function ${w.methode}(`
      const anfang = quelle.indexOf(kopf)
      expect(anfang, `${datei}: ${w.methode} fehlt`).toBeGreaterThan(0)
      // Die erste Anweisung des Rumpfs — sonst liefe davor etwas ohne die Prüfung.
      const nachKopf = quelle.slice(quelle.indexOf('{\n', quelle.indexOf(')', anfang + kopf.length)) + 2)
      expect(nachKopf.trimStart().startsWith('const k = await requireKita(req, KITA_TEAM)'), `${datei}: ${w.methode}`).toBe(true)
    }
  })
})

describe('§382 Was auf dem gesperrten Bildschirm steht', () => {
  it('der Vorname und ein Buchstabe', () => {
    expect(sperrname('Anna Becker')).toBe('Anna B.')
    expect(sperrname('  Jan  van  der Berg ')).toBe('Jan B.')
    expect(sperrname('Mehmet')).toBe('Mehmet')
    expect(sperrname('')).toBe('')
  })

  it('wo zwei gleich abgekürzt würden, steht für BEIDE der volle Name', () => {
    const liste = sperrnamen([{ name: 'Anna Becker' }, { name: 'Anna Braun' }, { name: 'Cem Yilmaz' }])
    expect(liste.map(p => p.anzeige)).toEqual(['Anna Becker', 'Anna Braun', 'Cem Y.'])
  })
})

describe('§382 Die Siegel', () => {
  const vorher = process.env.KITA_SCHLUESSEL
  afterEach(() => {
    if (vorher === undefined) delete process.env.KITA_SCHLUESSEL
    else process.env.KITA_SCHLUESSEL = vorher
  })

  it('ein Geheimnis ist 256 Bit lang und jedes Mal ein anderes', () => {
    const a = geheimnisErzeugen()
    expect(Buffer.from(a, 'base64url')).toHaveLength(32)
    expect(geheimnisErzeugen()).not.toBe(a)
  })

  it('die richtige PIN stimmt, jede andere nicht', () => {
    const siegel = pinSiegel('e1', '2580')
    expect(pinStimmt('e1', '2580', siegel)).toBe(true)
    expect(pinStimmt('e1', '2581', siegel)).toBe(false)
    expect(pinStimmt('e1', '', siegel)).toBe(false)
  })

  it('dieselbe PIN bei einer anderen Person: ein anderes Siegel', () => {
    expect(pinSiegel('e2', '2580')).not.toBe(pinSiegel('e1', '2580'))
    expect(pinStimmt('e2', '2580', pinSiegel('e1', '2580'))).toBe(false)
  })

  it('ein kaputtes Siegel in der Datenbank stimmt mit nichts — und wirft nicht', () => {
    expect(pinStimmt('e1', '2580', '')).toBe(false)
    expect(pinStimmt('e1', '2580', 'kein-hex')).toBe(false)
    expect(pinStimmt('e1', '2580', pinSiegel('e1', '2580').slice(0, 20))).toBe(false)
  })

  it('das Siegel hängt am Schlüssel des Servers: Wer nur die Datenbank hat, kann keine PIN prüfen', () => {
    process.env.KITA_SCHLUESSEL = 'a'.repeat(40)
    const mitA = pinSiegel('e1', '2580')
    const codeMitA = codeSiegel('ABCDEFGH')
    process.env.KITA_SCHLUESSEL = 'b'.repeat(40)
    expect(pinSiegel('e1', '2580')).not.toBe(mitA)
    expect(pinStimmt('e1', '2580', mitA)).toBe(false)
    expect(codeSiegel('ABCDEFGH')).not.toBe(codeMitA)
  })

  it('GEGENPROBE: der Abdruck des Geräts hängt NICHT am Schlüssel — ein Schlüsselwechsel entkoppelt kein Tablet', () => {
    process.env.KITA_SCHLUESSEL = 'a'.repeat(40)
    const mitA = geheimnisAbdruck('geheim')
    process.env.KITA_SCHLUESSEL = 'b'.repeat(40)
    expect(geheimnisAbdruck('geheim')).toBe(mitA)
  })

  it('jedes Siegel hat seinen eigenen Zweck: Derselbe Text ergibt nie dasselbe', () => {
    expect(codeSiegel('e1:2580')).not.toBe(pinSiegel('e1', '2580'))
    expect(markenAbdruck('geheim')).not.toBe(geheimnisAbdruck('geheim'))
  })
})

describe('§382 Wächter: der Zugang eines Geräts', () => {
  const zugang = lies('src/lib/kita/zugang.ts')
  const geraetezugang = lies('src/lib/kita/geraetezugang.ts')
  const daten = lies('src/lib/kita/geraetedaten.ts')

  it('in `requireKita` steht der Abzweig zum Gerät VOR der Sitzung eines Menschen — und führt nicht zurück', () => {
    const r = rumpf(zugang, 'export async function requireKita(')
    inDieserReihenfolge(r, [
      'if (req.headers.get(GERAET_KOPF) !== null) return geraetesitzung(req, rollen)',
      'const session = requireRole(req, rollen)',
    ])
  })

  it('`geraetesitzung` prüft in dieser Reihenfolge: Gerät, Weg, entsperrt, Person, verlängern', () => {
    inDieserReihenfolge(rumpf(geraetezugang, 'export async function geraetesitzung('), [
      'await requireGeraet(req)',
      'geraetewegOffen(req.method, req.nextUrl.pathname)',
      'offenFuerAnfrage(req, geraet, jetzt)',
      'await personAmGeraet(prisma, geraet, geraet.entsperrtVon!)',
      'await entsperrenVerlaengern(geraet, jetzt)',
    ])
  })

  it('`requireGeraet` prüft in dieser Reihenfolge: Kopf, Keks, Edition, Schlüssel', () => {
    inDieserReihenfolge(rumpf(geraetezugang, 'export async function requireGeraet('), [
      'req.headers.get(GERAET_KOPF) === null',
      'await geraetAusKeks(req.cookies.get(GERAET_KEKS)?.value)',
      'kunde?.kitaEdition',
      'kinderschluesselEingerichtet()',
    ])
  })

  it('die Sitzung eines Geräts ist immer eine Fachkraft, an EINEM Standort, nie der Träger', () => {
    const r = rumpf(geraetezugang, 'export async function geraetesitzung(')
    expect(r).toContain("role: 'employee', employeeId: person.id,")
    expect(r).toContain('standortIds: [geraet.locationId],')
    expect(r).toContain('traeger: false,')
    expect(r).toContain("!rollen.includes('employee')")
  })

  it('ein Aufruf, den niemand ausgelöst hat, verlängert nicht', () => {
    // §359 Still ist, was es von sich sagt — oder was auf einem stillen Weg kommt (`kita-listenstand.test.ts`).
    inDieserReihenfolge(rumpf(geraetezugang, 'export async function geraetesitzung('), [
      'const still = req.headers.get(GERAET_KOPF) === GERAET_STILL || geraetewegStill(req.method, req.nextUrl.pathname)',
      'if (!still && !(await entsperrenVerlaengern(geraet, jetzt))) {',
    ])
  })

  it('in `gruppenzugang` entscheidet das Gerät die Gruppe, BEVOR der Dienstplan gefragt wird', () => {
    inDieserReihenfolge(rumpf(zugang, 'export async function gruppenzugang('), [
      'if (k.geraet) {',
      "where: { id: k.geraet.unitId, type: 'gruppe', locationId: k.geraet.locationId },",
      "return { offen: true, unit, weg: 'geraet' }",
      "if (k.session.role === 'employee') {",
    ])
  })

  it('im Protokoll steht, an welchem Gerät', () => {
    expect(rumpf(zugang, 'export async function zugriffFesthalten(')).toContain('geraetId: k.geraet?.id ?? null,')
  })

  it('die drei eigenen Schnittstellen des Geräts fragen als Erstes, welches Gerät es ist', () => {
    for (const [datei, methode] of [
      ['src/app/api/geraet/route.ts', 'GET'], ['src/app/api/geraet/entsperren/route.ts', 'POST'],
      ['src/app/api/geraet/sperren/route.ts', 'POST'],
    ]) {
      const quelle = lies(datei)
      const kopf = `export async function ${methode}(req: NextRequest) {\n`
      const anfang = quelle.indexOf(kopf)
      expect(anfang, datei).toBeGreaterThan(0)
      expect(quelle.slice(anfang + kopf.length).startsWith('  const g = await requireGeraet(req)\n  if (g instanceof NextResponse) return g\n'), datei).toBe(true)
    }
  })

  it('keine Schnittstelle unter /api/geraet liest die Sitzung eines Menschen', () => {
    for (const datei of ['route.ts', 'koppeln/route.ts', 'entsperren/route.ts', 'sperren/route.ts']) {
      const quelle = ohneKommentare(lies(join('src/app/api/geraet', datei)))
      expect(quelle, datei).not.toMatch(/requireRole|requireKita|getSessionFromRequest|okun_session/)
    }
  })

  it('das Koppeln verlangt den Kopf der Geräteseite, fragt die Bremse, bevor es den Code ansieht — und zählt erst danach', () => {
    inDieserReihenfolge(rumpf(lies('src/app/api/geraet/koppeln/route.ts'), 'export async function POST('), [
      'if (req.headers.get(GERAET_KOPF) === null) {',
      'if (await koppelbremse(req.headers)) {',
      'codeLesen(b?.code)',
      'await koppelFehlversuch(req.headers)',
    ])
  })

  it('der Code wird in EINEM Befehl eingelöst — mit dem Siegel, der Frist und „eingeschaltet" in der Bedingung', () => {
    const r = rumpf(daten, 'export async function koppeln(')
    expect(r).toContain('where: { codeHash: codeSiegel(code), codeBis: { gt: jetzt }, aktiv: true },')
    expect(r.match(/prisma\.kitaGeraet\./g)).toHaveLength(1)
    expect(r).toContain('codeHash: null, codeBis: null,')
  })

  it('beim Entsperren steht die Sperre je Person vor allem, was gelesen wird — und die Pause vor dem Vergleich', () => {
    inDieserReihenfolge(rumpf(daten, 'export async function entsperren('), [
      'await pinSperre(db, employeeId)',
      'await personAmGeraet(db, geraet, employeeId)',
      'await db.kitaPin.findUnique({ where: { employeeId } })',
      'pinPause(zeile.gesperrtBis, jetzt)',
      'pinStimmt(employeeId, pin, zeile.pinHash)',
    ])
  })

  it('geöffnet wird das Gerät nur, wenn es in dem Augenblick noch eingeschaltet ist und dasselbe Tablet daran hängt', () => {
    expect(rumpf(daten, 'export async function entsperren('))
      .toContain('where: { id: geraet.id, aktiv: true, geheimnisHash: geraet.geheimnisHash },')
  })

  it('ein ausgeschaltetes Gerät weist sich nicht mehr aus — auch wenn sein Abdruck stehen geblieben wäre', () => {
    // Beim Ausschalten geht der Abdruck ohnehin (`AUSGESCHALTET`); das hier ist die zweite Sicherung. An der
    // Schnittstelle zeigt sie sich nur, wenn BEIDE fehlen — dazu gibt es dort eine Gegenprobe mit zwei Eingriffen.
    expect(rumpf(daten, 'export async function geraetAusKeks(')).toContain('return g && g.aktiv ? g : null')
  })
  it('verlängert wird nur, was jetzt noch von derselben Person mit derselben Marke entsperrt ist', () => {
    const r = rumpf(daten, 'export async function entsperrenVerlaengern(')
    expect(r).toContain('id: g.id, aktiv: true, entsperrtVon: g.entsperrtVon, entsperrtHash: g.entsperrtHash,')
    expect(r).toContain('entsperrtBis: { gt: jetzt },')
  })

  it('was die Leitung von einem Gerät sieht, enthält keinen Abdruck und kein Siegel', () => {
    const anfang = daten.indexOf('export interface Geraetesicht {')
    expect(anfang).toBeGreaterThan(0)
    const sicht = daten.slice(anfang, daten.indexOf('\n}\n', anfang))
    expect(sicht).toContain('zustand:')
    expect(sicht).not.toMatch(/Hash|geheimnis|siegel/i)
  })

  it('ausgeschaltet, neuer Code, gekoppelt, PIN entzogen, gesperrt: Jedes Mal ist das Gerät danach ZU', () => {
    expect(daten).toContain('const ZU = { entsperrtVon: null, entsperrtBis: null, entsperrtHash: null } as const')
    expect(daten).toContain('aktiv: false, geheimnisHash: null, codeHash: null, codeBis: null, ...ZU,')
    expect(rumpf(daten, 'function frischerCode(')).toContain('geheimnisHash: null, gekoppeltAm: null, ...ZU,')
    expect(rumpf(daten, 'export async function koppeln(')).toContain('gekoppeltAm: jetzt, ...ZU,')
    expect(rumpf(daten, 'export async function pinEntfernen(')).toContain('where: { entsperrtVon: employeeId }, data: ZU')
    expect(rumpf(daten, 'export async function sperren(')).toContain('where: { id: geraetId }, data: ZU')
  })
})

describe('§382 Wächter: Löschen und Auskunft', () => {
  const konzept = lies('src/lib/kita/loeschkonzept.ts')

  it('die PIN ist eine Datenart der BESCHÄFTIGTEN — und nur in der Kita-Edition', () => {
    const art = DATENARTEN.find(d => d.id === 'kita_pin')!
    expect(art.modelle).toEqual(['KitaPin'])
    expect(art.behandlung).toBe('loeschen')
    expect(art.edition).toBe('kita')
    expect(kinderModelle()).not.toContain('KitaPin')
  })

  it('GEGENPROBE: ohne Edition steht sie nicht in Auskunft und Verzeichnis', () => {
    expect(datenartenFuer({ kita: false }).find(d => d.id === 'kita_pin')).toBeUndefined()
    expect(datenartenFuer({ kita: true }).find(d => d.id === 'kita_pin')).toBeDefined()
  })

  it('die Auskunft nennt, seit wann es eine PIN gibt — und liest das Siegel gar nicht erst', () => {
    expect(lies('src/lib/dsgvo-auskunft.ts'))
      .toContain('  KitaPin: id => prisma.kitaPin.findMany({ where: { employeeId: id }, select: { gesetztAm: true } }),')
  })

  it('mit den Daten einer Beschäftigten geht ihre PIN — und ein Gerät, das mit ihr offen steht, ist zu', () => {
    expect(lies('src/lib/dsgvo-loeschung.ts')).toContain('    loeschen: (db, k) => pinEntfernen(db, k.employeeId),')
  })

  it('mit den Kinderdaten eines Trägers gehen seine Geräte und die PINs', () => {
    const r = rumpf(konzept, 'export async function kitaDatenEntfernen(')
    expect(r).toContain('entfernt.KitaGeraet = (await db.kitaGeraet.deleteMany({ where: { customerId } })).count')
    expect(r).toContain('entfernt.KitaPin = (await db.kitaPin.deleteMany({ where: { customerId } })).count')
  })

  it('der Tageslauf löscht PINs ohne aktive Person und Geräte, die das Protokoll nicht mehr nennt', () => {
    const r = rumpf(konzept, 'export async function kitaAufraeumen(')
    expect(r).toContain('where: { customerId, employeeId: { notIn: aktive } },')
    expect(r).toContain('where: { customerId, aktiv: false, id: { notIn: imProtokoll } },')
    // Erst das Protokoll kürzen, dann fragen, welche Geräte es noch nennt.
    inDieserReihenfolge(r, ['bericht.zugriffeGeloescht =', 'const imProtokoll ='])
  })

  it('die Leitung liest beide Zahlen im Bericht des Laufs', () => {
    const seite = lies('src/components/kita/KitaFristen.tsx')
    expect(seite).toContain("pinsGeloescht: 'PINs für das Gruppengerät gelöscht, hinter denen niemand mehr im Haus arbeitet',")
    expect(seite).toContain("gruppengeraeteGeloescht: 'Ausgeschaltete Gruppengeräte entfernt, die kein Protokolleintrag mehr nennt',")
  })
})
