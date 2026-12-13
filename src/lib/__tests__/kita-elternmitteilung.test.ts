import { describe, it, expect, afterEach, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  TEXT_ANDERES_AUS, TEXT_APP, TEXT_AUS, TEXT_AUSGESCHALTET, TEXT_EINGESCHALTET, TEXT_FEHLER, TEXT_GESPERRT, TEXT_IOS,
  TEXT_KANN_NICHT, TEXT_NICHT_EINGERICHTET, TEXT_OHNE_ERLAUBNIS, TEXT_WOZU, gleicherSchluessel, iosImBrowser, probeSatz,
  schluesselBytes, seitSatz, sicht, spaeterSchluessel, tagImBetrieb, type Art, type Geraetelage, type Serverlage,
} from '../kita/elternmitteilung'
import { elternGeraetAbmelden, elternGeraetMerken } from '../eltern-geraet'

/**
 * §379 Die Seite, auf der Eltern die Mitteilungen aufs Telefon einschalten —
 * ihre Regeln, ohne Browser.
 *
 * WAS HIER STEHT UND WAS NICHT
 * Jeder Zustand der Seite, auch die, die sich an keinem Prüfstand herstellen
 * lassen (ein iPhone, die verpackte App). Was ein Browser dazu tut — fragen,
 * anmelden, eintragen —, zeigt `pruefungen/browser/kita-eltern-mitteilungen`;
 * am Ende dieser Datei stehen dazu nur Wächter am Quelltext, für das, was
 * sich im Browser nicht beobachten lässt (eine Reihenfolge, ein Aufruf, der
 * NICHT geschieht).
 */

const S = (ueber: Partial<Serverlage> = {}): Serverlage =>
  ({ eingerichtet: true, schluessel: 'BK-oeffentlich', hoechstens: 5, geraete: [], ...ueber })
const G = (ueber: Partial<Geraetelage> = {}): Geraetelage =>
  ({ kann: true, iosImBrowser: false, inApp: false, erlaubnis: 'default', eigeneKennung: null, ...ueber })
const EIGEN = { kennung: 'aaaaaaaaaaaaaaaa', seit: '2026-12-11T09:00:00.000Z' }
const FREMD = { kennung: 'bbbbbbbbbbbbbbbb', seit: '2026-12-03T09:00:00.000Z' }

describe('§379 Was die Seite zeigt — die fünf Zustände', () => {
  it('aus: Es ginge, eingeschaltet ist es nicht — Einladung oben, Karte unten, „Einschalten", keine Probe', () => {
    const s = sicht(S(), G(), false)
    expect(s).toMatchObject({ art: 'aus', einladung: true, karte: true, einschaltbar: true, probe: false })
    expect(s.satz).toBe(TEXT_AUS)
  })
  it('an: Dieses Gerät steht beim Server — keine Einladung, kein „Einschalten", die Probe, und der Satz nennt den Tag', () => {
    const s = sicht(S({ geraete: [EIGEN] }), G({ erlaubnis: 'granted', eigeneKennung: EIGEN.kennung }), false)
    expect(s).toMatchObject({ art: 'an', einladung: false, karte: true, einschaltbar: false, probe: true, dieses: EIGEN })
    expect(s.satz).toBe('Auf diesem Gerät eingeschaltet seit 11.12.2026.')
  })
  it('GEGENPROBE: Steht nur ein ANDERES Gerät beim Server, ist dieses „aus" — und das andere steht in der Liste', () => {
    const s = sicht(S({ geraete: [FREMD] }), G({ eigeneKennung: EIGEN.kennung }), false)
    expect(s).toMatchObject({ art: 'aus', einladung: true, einschaltbar: true, probe: false, dieses: null, andere: [FREMD] })
  })
  it('dieses und ein anderes: „an", und in der Liste steht nur das andere', () => {
    const s = sicht(S({ geraete: [FREMD, EIGEN] }), G({ erlaubnis: 'granted', eigeneKennung: EIGEN.kennung }), false)
    expect(s).toMatchObject({ art: 'an', dieses: EIGEN, andere: [FREMD] })
  })
  it('die Anmeldung des Browsers allein genügt nicht: Kennt der Server das Gerät nicht, ist es „aus"', () => {
    expect(sicht(S(), G({ erlaubnis: 'granted', eigeneKennung: EIGEN.kennung }), false).art).toBe('aus')
  })
  it('gesperrt: Der Mensch hat es dem Browser verboten — keine Einladung, kein „Einschalten", der Satz sagt, wo es sich ändern lässt', () => {
    const s = sicht(S(), G({ erlaubnis: 'denied' }), false)
    expect(s).toMatchObject({ art: 'gesperrt', einladung: false, karte: true, einschaltbar: false, probe: false })
    expect(s.satz).toBe(TEXT_GESPERRT)
  })
  it('kann nicht: kein „Einschalten" — und drei Sätze: die verpackte App, das iPhone im Browser, jeder andere Browser', () => {
    expect(sicht(S(), G({ kann: false }), false)).toMatchObject({ art: 'kann_nicht', satz: TEXT_KANN_NICHT, einschaltbar: false })
    expect(sicht(S(), G({ kann: false, iosImBrowser: true }), false).satz).toBe(TEXT_IOS)
    expect(sicht(S(), G({ kann: false, inApp: true }), false).satz).toBe(TEXT_APP)
    // Die App steht vorn: Auf einem iPhone IN der App hilft der Home-Bildschirm nicht.
    expect(sicht(S(), G({ kann: false, inApp: true, iosImBrowser: true }), false).satz).toBe(TEXT_APP)
  })
  it('nicht eingerichtet, kein Gerät: Es steht NICHTS da — keine Karte, keine Einladung', () => {
    const s = sicht(S({ eingerichtet: false, schluessel: null }), G(), false)
    expect(s).toMatchObject({ art: 'nicht_eingerichtet', karte: false, einladung: false, einschaltbar: false, probe: false })
  })
  it('nicht eingerichtet, aber ein Gerät steht da: Die Karte ist da — es muss sich ausschalten lassen; der Satz dazu steht EINMAL da', () => {
    const s = sicht(S({ eingerichtet: false, schluessel: null, geraete: [FREMD] }), G(), false)
    // `serverStumm` wäre derselbe Satz ein zweites Mal — er gehört nur zu „an", wo der Hauptsatz etwas anderes sagt.
    expect(s).toMatchObject({ art: 'nicht_eingerichtet', karte: true, einladung: false, einschaltbar: false, andere: [FREMD], serverStumm: false })
    expect(s.satz).toBe(TEXT_NICHT_EINGERICHTET)
  })
  it('ein Server, der „eingerichtet" sagt und keinen Schlüssel nennt, gilt als nicht eingerichtet — ohne Schlüssel meldet sich kein Browser an', () => {
    expect(sicht(S({ schluessel: null }), G(), false).art).toBe('nicht_eingerichtet')
  })
  it('die Reihenfolge: „an" schlägt alles — der Server ohne Schlüssel, der Browser gesperrt; dann sagt die Karte dazu, dass nichts verschickt wird, und bietet keine Probe an', () => {
    const s = sicht(
      S({ eingerichtet: false, schluessel: null, geraete: [EIGEN] }),
      G({ erlaubnis: 'denied', eigeneKennung: EIGEN.kennung }), false)
    expect(s).toMatchObject({ art: 'an', dieses: EIGEN, probe: false, serverStumm: true, einschaltbar: false })
  })
  it('GEGENPROBE: Mit Schlüssel ist bei „an" nichts stumm', () => {
    expect(sicht(S({ geraete: [EIGEN] }), G({ eigeneKennung: EIGEN.kennung }), false).serverStumm).toBe(false)
  })
  it('… „nicht eingerichtet" schlägt „kann nicht", und „kann nicht" schlägt „gesperrt"', () => {
    expect(sicht(S({ eingerichtet: false }), G({ kann: false, erlaubnis: 'denied' }), false).art).toBe('nicht_eingerichtet')
    expect(sicht(S(), G({ kann: false, erlaubnis: 'denied' }), false).art).toBe('kann_nicht')
  })
  it('„Nicht jetzt" nimmt NUR die Einladung weg — die Karte bietet weiter „Einschalten"', () => {
    expect(sicht(S(), G(), true)).toMatchObject({ art: 'aus', einladung: false, karte: true, einschaltbar: true })
  })
  it('die Einladung steht nur im Zustand „aus" — in keinem der vier anderen', () => {
    const andere: [Art, Serverlage, Geraetelage][] = [
      ['an', S({ geraete: [EIGEN] }), G({ eigeneKennung: EIGEN.kennung })],
      ['nicht_eingerichtet', S({ eingerichtet: false, geraete: [FREMD] }), G()],
      ['kann_nicht', S(), G({ kann: false })],
      ['gesperrt', S(), G({ erlaubnis: 'denied' })],
    ]
    for (const [art, s, g] of andere) {
      const x = sicht(s, g, false)
      expect(x.art, art).toBe(art)
      expect(x.einladung, art).toBe(false)
    }
  })
})

describe('§379 Seit wann ein Gerät eingeschaltet ist', () => {
  it('der Tag im Betrieb, nicht der in Weltzeit: 23:30 Uhr Weltzeit ist in Berlin schon der nächste Tag', () => {
    expect(tagImBetrieb('2026-12-10T23:30:00.000Z')).toBe('11.12.2026')
  })
  it('GEGENPROBE: eine Stunde früher ist es auch in Berlin noch derselbe Tag — und im Sommer sind es zwei Stunden', () => {
    expect(tagImBetrieb('2026-12-10T22:30:00.000Z')).toBe('10.12.2026')
    expect(tagImBetrieb('2026-06-30T22:30:00.000Z')).toBe('01.07.2026')
    expect(tagImBetrieb('2026-06-30T21:30:00.000Z')).toBe('30.06.2026')
  })
  it('was sich nicht lesen lässt, ergibt keinen Tag — und der Satz kommt ohne ihn aus', () => {
    expect(tagImBetrieb('irgendwann')).toBeNull()
    expect(seitSatz('dieses', 'irgendwann')).toBe('Auf diesem Gerät eingeschaltet.')
    expect(seitSatz('anderes', 'irgendwann')).toBe('Ein anderes Gerät')
  })
  it('ein anderes Gerät hat keinen Namen — nur den Tag', () => {
    expect(seitSatz('anderes', FREMD.seit)).toBe('Ein anderes Gerät · seit 03.12.2026')
  })
})

describe('§379 Der Schlüssel des Servers im Browser', () => {
  it('aus base64url werden Bytes — auch mit „-" und „_" und ohne Füllzeichen', () => {
    expect(Array.from(schluesselBytes('-_--'))).toEqual([251, 255, 190])
    expect(Array.from(schluesselBytes('AQI'))).toEqual([1, 2])
  })
  it('was sich nicht lesen lässt, ergibt eine leere Folge — kein Absturz', () => {
    expect(schluesselBytes('%%%').length).toBe(0)
  })
  it('dieselben Bytes: Der Browser ist mit diesem Schlüssel angemeldet', () => {
    expect(gleicherSchluessel(new Uint8Array([1, 2, 3]).buffer, new Uint8Array([1, 2, 3]))).toBe(true)
  })
  it('GEGENPROBE: ein Byte anders, eines zu wenig, eines zu viel — ein anderer Schlüssel', () => {
    expect(gleicherSchluessel(new Uint8Array([1, 2, 4]).buffer, new Uint8Array([1, 2, 3]))).toBe(false)
    expect(gleicherSchluessel(new Uint8Array([1, 2]).buffer, new Uint8Array([1, 2, 3]))).toBe(false)
    expect(gleicherSchluessel(new Uint8Array([1, 2, 3, 4]).buffer, new Uint8Array([1, 2, 3]))).toBe(false)
  })
  it('nennt der Browser den Schlüssel seiner Anmeldung nicht, gilt sie als passend — sie wird nicht auf Verdacht weggeworfen', () => {
    expect(gleicherSchluessel(null, new Uint8Array([1, 2, 3]))).toBe(true)
    expect(gleicherSchluessel(undefined, new Uint8Array([1, 2, 3]))).toBe(true)
  })
})

describe('§379 Was nach einer Probe dasteht', () => {
  it('ein Gerät, angenommen: „unterwegs" — und wo man nachsieht, wenn sie nicht erscheint', () => {
    const p = probeSatz({ eingerichtet: true, geraete: 1, angenommen: 1 })
    expect(p.gut).toBe(true)
    expect(p.text).toBe('Die Probe ist unterwegs. Erscheint sie nicht gleich, sehen Sie in den Einstellungen Ihres Telefons nach, '
      + 'ob Mitteilungen für den Browser erlaubt sind.')
  })
  it('drei Geräte, alle angenommen: Die Zahl steht da', () => {
    expect(probeSatz({ eingerichtet: true, geraete: 3, angenommen: 3 }).text.startsWith('Die Probe ist an 3 Geräte unterwegs.')).toBe(true)
  })
  it('drei Geräte, zwei angenommen: „an 2 von 3" — das ist noch gut', () => {
    const p = probeSatz({ eingerichtet: true, geraete: 3, angenommen: 2 })
    expect(p.gut).toBe(true)
    expect(p.text.startsWith('Die Probe ist an 2 von 3 Geräten unterwegs.')).toBe(true)
  })
  it('keines angenommen: Das ist NICHT gut — aus- und wieder einschalten', () => {
    const p = probeSatz({ eingerichtet: true, geraete: 2, angenommen: 0 })
    expect(p.gut).toBe(false)
    expect(p.text).toContain('nicht angenommen')
  })
  it('kein Gerät: Eine Probe hätte kein Ziel', () => {
    expect(probeSatz({ eingerichtet: true, geraete: 0, angenommen: 0 })).toEqual({ text: 'Es ist kein Gerät eingeschaltet — eine Probe hätte kein Ziel.', gut: false })
  })
  it('der Server kann nichts verschicken: Das steht da, was immer er sonst zählt', () => {
    expect(probeSatz({ eingerichtet: false, geraete: 2, angenommen: 0 })).toEqual({ text: TEXT_NICHT_EINGERICHTET, gut: false })
  })
})

describe('§379 iPhone und iPad im Browser', () => {
  const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
  const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15'
  const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'
  it('ein iPhone im Browser: ja', () => {
    expect(iosImBrowser(IPHONE, 'iPhone', 5, false)).toBe(true)
  })
  it('GEGENPROBE: dasselbe iPhone, vom Home-Bildschirm geöffnet: nein — dort geht es', () => {
    expect(iosImBrowser(IPHONE, 'iPhone', 5, true)).toBe(false)
  })
  it('ein iPad gibt sich als Mac aus — verraten wird es durch die Berührpunkte', () => {
    expect(iosImBrowser(MAC, 'MacIntel', 5, false)).toBe(true)
  })
  it('GEGENPROBE: ein Mac ohne Berührpunkte und ein Android-Telefon: nein', () => {
    expect(iosImBrowser(MAC, 'MacIntel', 0, false)).toBe(false)
    expect(iosImBrowser(ANDROID, 'Linux armv81', 5, false)).toBe(false)
  })
})

describe('§379 Die Sätze der Seite', () => {
  const ALLE: [string, string][] = [
    ['wozu', TEXT_WOZU], ['aus', TEXT_AUS], ['gesperrt', TEXT_GESPERRT], ['ohne Erlaubnis', TEXT_OHNE_ERLAUBNIS],
    ['kann nicht', TEXT_KANN_NICHT], ['iPhone', TEXT_IOS], ['App', TEXT_APP], ['nicht eingerichtet', TEXT_NICHT_EINGERICHTET],
    ['eingeschaltet', TEXT_EINGESCHALTET], ['ausgeschaltet', TEXT_AUSGESCHALTET], ['anderes aus', TEXT_ANDERES_AUS], ['Fehler', TEXT_FEHLER],
    ...([[1, 1], [3, 3], [3, 2], [2, 0], [0, 0]] as const).map(([g, a]): [string, string] =>
      [`Probe ${a}/${g}`, probeSatz({ eingerichtet: true, geraete: g, angenommen: a }).text]),
  ]
  for (const [name, text] of ALLE) {
    it(`${name}: kein „du", kein Ausrufezeichen, ein ganzer Satz`, () => {
      // Ohne den Schalter `u` (und ohne `\p{L}`): das Projekt übersetzt für ES5, dort gibt es ihn nicht.
      expect(text).not.toMatch(/(^|[^a-zäöüß])(du|dein|deine|deinen|deinem|dir|dich)([^a-zäöüß]|$)/i)
      expect(text).not.toContain('!')
      expect(text.endsWith('.')).toBe(true)
    })
  }
  it('wozu: Der Satz sagt, dass kein Name im Hinweis steht — und dass die E-Mails bleiben', () => {
    expect(TEXT_WOZU).toContain('ohne Namen')
    expect(TEXT_WOZU).toContain('E-Mails bekommen Sie weiter')
  })
  it('wer nicht einschalten KANN, liest in jedem der Sätze dazu, dass er nichts verliert oder was er tun kann', () => {
    expect(TEXT_KANN_NICHT).toContain('E-Mails bekommen Sie wie bisher')
    expect(TEXT_NICHT_EINGERICHTET).toContain('E-Mails bekommen Sie wie bisher')
    expect(TEXT_IOS).toContain('Zum Home-Bildschirm')
    expect(TEXT_GESPERRT).toContain('Einstellungen des Browsers')
  })
  it('„Nicht jetzt" wird je Konto gemerkt — am selben Telefon kann sich auch der Vater anmelden', () => {
    expect(spaeterSchluessel('konto-mutter')).not.toBe(spaeterSchluessel('konto-vater'))
    expect(spaeterSchluessel('konto-mutter')).toContain('konto-mutter')
  })
})

describe('§379 Beim Abmelden: das Gerät ausschalten', () => {
  const echtesFenster = (globalThis as { window?: unknown }).window
  const echtesFetch = globalThis.fetch
  afterEach(() => {
    (globalThis as { window?: unknown }).window = echtesFenster
    globalThis.fetch = echtesFetch
  })
  function fenster(anfang: Record<string, string> = {}) {
    const lager = new Map(Object.entries(anfang))
    ;(globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => lager.get(k) ?? null,
        setItem: (k: string, v: string) => { lager.set(k, v) },
        removeItem: (k: string) => { lager.delete(k) },
      },
    }
    return lager
  }
  const netz = (antwort: () => Promise<unknown> = async () => ({ ok: true })) => {
    const rufe: { url: string; init: RequestInit }[] = []
    globalThis.fetch = vi.fn(async (url: unknown, init?: RequestInit) => { rufe.push({ url: String(url), init: init ?? {} }); return antwort() }) as unknown as typeof fetch
    return rufe
  }

  it('merken und vergessen', () => {
    const lager = fenster()
    elternGeraetMerken('aaaaaaaaaaaaaaaa')
    expect(lager.get('okun_eltern_geraet')).toBe('aaaaaaaaaaaaaaaa')
    elternGeraetMerken(null)
    expect(lager.has('okun_eltern_geraet')).toBe(false)
  })
  it('mit gemerkter Kennung: EINE Anfrage — DELETE an /api/eltern/push, mit der Kennung und mit `keepalive`', async () => {
    fenster({ okun_eltern_geraet: 'aaaaaaaaaaaaaaaa' })
    const rufe = netz()
    await elternGeraetAbmelden()
    expect(rufe).toHaveLength(1)
    expect(rufe[0].url).toBe('/api/eltern/push')
    expect(rufe[0].init.method).toBe('DELETE')
    expect(rufe[0].init.keepalive).toBe(true)
    expect(JSON.parse(String(rufe[0].init.body))).toEqual({ kennung: 'aaaaaaaaaaaaaaaa' })
  })
  it('GEGENPROBE: ohne gemerkte Kennung geht keine Anfrage hinaus', async () => {
    fenster()
    const rufe = netz()
    await elternGeraetAbmelden()
    expect(rufe).toHaveLength(0)
  })
  it('… und danach ist die Kennung vergessen: Ein zweites Abmelden fragt nicht noch einmal', async () => {
    const lager = fenster({ okun_eltern_geraet: 'aaaaaaaaaaaaaaaa' })
    const rufe = netz()
    await elternGeraetAbmelden()
    expect(lager.has('okun_eltern_geraet')).toBe(false)
    await elternGeraetAbmelden()
    expect(rufe).toHaveLength(1)
  })
  it('scheitert die Anfrage, wirft das Abmelden nicht — eine Abmeldung hängt nicht an einem Gerät', async () => {
    fenster({ okun_eltern_geraet: 'aaaaaaaaaaaaaaaa' })
    netz(async () => { throw new Error('kein Netz') })
    // Nur „wirft nicht" — was zurückkommt, ist nicht Sache dieses Tests (die Lehre aus §378, J53).
    await elternGeraetAbmelden()
  })
})

describe('§379 Was sich im Browser nicht beobachten lässt (Quelltext)', () => {
  const lies = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')
  const SEITE = lies('src/components/eltern/ElternMitteilungen.tsx')
  /** Der Rumpf einer Handlung der Seite: von ihrem `useCallback` bis zum nächsten. */
  const handlung = (name: string, bis: string) => {
    const von = SEITE.indexOf(`const ${name} = useCallback(`)
    const ende = SEITE.indexOf(bis, von + 1)
    expect(von, name).toBeGreaterThan(0)
    expect(ende, `${name} bis ${bis}`).toBeGreaterThan(von)
    return SEITE.slice(von, ende)
  }

  it('Einschalten: Vor der Frage des Browsers steht kein Warten — sie muss aus dem Antippen heraus gestellt werden', () => {
    const rumpf = handlung('einschalten', 'const ausschalten = useCallback(')
    const frage = rumpf.indexOf('await Notification.requestPermission()')
    expect(frage).toBeGreaterThan(0)
    expect(rumpf.indexOf('await ')).toBe(frage)
  })
  it('Einschalten: erst die Frage, dann die Anmeldung beim Dienst, dann der Server — und angemeldet wird mit dem Schlüssel des Servers', () => {
    const rumpf = handlung('einschalten', 'const ausschalten = useCallback(')
    const frage = rumpf.indexOf('Notification.requestPermission()')
    const dienst = rumpf.indexOf('pushManager.subscribe(')
    const server = rumpf.indexOf("fetch('/api/eltern/push', { method: 'POST'")
    expect(frage).toBeGreaterThan(0)
    expect(dienst).toBeGreaterThan(frage)
    expect(server).toBeGreaterThan(dienst)
    expect(rumpf).toContain('const soll = schluesselBytes(server.schluessel)')
    expect(rumpf).toContain('pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: soll as BufferSource })')
  })
  it('Einschalten: Lehnt der Server ab, wird nur weggeräumt, was die Seite SELBST angelegt hat', () => {
    const rumpf = handlung('einschalten', 'const ausschalten = useCallback(')
    expect(rumpf).toContain('if (neu) await abo.unsubscribe()')
    // Zwei Stellen melden den Browser ab: der Schlüsselwechsel und dieses Aufräumen — keine dritte.
    expect(rumpf.split('.unsubscribe(').length - 1).toBe(2)
  })
  it('Ausschalten trägt beim Server aus — und meldet den Browser beim Mitteilungsdienst NICHT ab', () => {
    const rumpf = handlung('ausschalten', 'const probe = useCallback(')
    expect(rumpf).toContain("fetch('/api/eltern/push', { method: 'DELETE'")
    expect(rumpf).not.toContain('unsubscribe')
  })
  it('solange die Seite liest, sind ihre Knöpfe gesperrt — und das späte Nachsehen wartet auf eine laufende Handlung', () => {
    const rumpf = handlung('laden', 'useEffect(')
    const zaehlt = rumpf.indexOf('setLiest(n => n + 1)')
    const fragt = rumpf.indexOf("fetch('/api/eltern/push')")
    const fertig = rumpf.indexOf('setLiest(n => n - 1)')
    expect(zaehlt).toBeGreaterThan(0)
    expect(fragt).toBeGreaterThan(zaehlt)
    // Im `finally`: auch wenn die Abfrage scheitert, werden die Knöpfe wieder frei.
    expect(fertig).toBeGreaterThan(rumpf.indexOf('} finally {'))
    expect(rumpf.indexOf('} finally {')).toBeGreaterThan(fragt)
    expect(SEITE).toContain('arbeitet: arbeitet || liest > 0')
    expect(SEITE).toContain('if (!swFehlt || arbeitet) return')
    expect(SEITE).toContain('}, [swFehlt, arbeitet, laden])')
  })
  it('die Seite entscheidet nicht selbst, was sie zeigt: Die Sicht kommt aus `sicht()`', () => {
    expect(SEITE).toContain('sicht(server, geraet, spaeter)')
  })
  it('sie steht um „Meine Kinder" herum — auf der Seite, die jedes Konto mit Elternrechten sieht', () => {
    expect(lies('src/app/eltern/(bereich)/page.tsx')).toContain('<ElternMitteilungen><MeineKinder /></ElternMitteilungen>')
  })
  it('beim Abmelden: erst das Gerät, dann die Sitzung — danach könnte sich das Konto nicht mehr ausweisen', () => {
    const konto = lies('src/lib/auth-context.tsx')
    const von = konto.indexOf('const logout = () => {')
    expect(von).toBeGreaterThan(0)
    const rumpf = konto.slice(von, konto.indexOf('return (', von))
    const geraet = rumpf.indexOf('elternGeraetAbmelden()')
    const sitzung = rumpf.indexOf("fetch('/api/auth/logout'")
    expect(geraet).toBeGreaterThan(0)
    expect(sitzung).toBeGreaterThan(geraet)
    expect(rumpf).toContain('Promise.all([pushAbmelden(), elternGeraetAbmelden()]).finally(() => {')
  })
  it('das Abmelden meldet den Browser beim Mitteilungsdienst nicht ab — an seiner einen Anmeldung hängt bei manchen auch der Dienst', () => {
    const code = lies('src/lib/eltern-geraet.ts').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
    expect(code).toContain("method: 'DELETE'")
    expect(code).not.toContain('unsubscribe')
    expect(code).not.toContain('serviceWorker')
  })
})
