import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import {
  INNEHALTEN_MS, NICHT_IM_STAND, STAND_ABFRAGE_SEKUNDEN, abfragefolge, abgewiesen, ruhtNachAbruf, standgrundlage,
} from '../kita/listenstand'
import { GERAETEWEGE, geraetewegOffen, geraetewegStill } from '../kita/geraet'

/**
 * §359 Die Abfrage, mit der eine offene Gruppenliste erfährt, dass sich
 * etwas geändert hat.
 *
 * WAS HIER GEPRÜFT WIRD
 *   - worüber das Siegel geht (alles außer der Uhrzeit und sich selbst),
 *   - was die Liste nach einer Abfrage tut,
 *   - wann ihre Knöpfe einen Augenblick ruhen (wenn sie sich von selbst
 *     geändert hat),
 *   - dass der Weg des Geräts dorthin nie verlängert,
 *   - und als Wächter am Quelltext: dieselbe Tür wie die Liste, kein
 *     Protokoll, kein Lauf — und die Stellen der Seite, die sich im Browser
 *     nicht herbeiführen lassen (zwei Antworten in verkehrter Reihenfolge
 *     prüft `browser/kita-listenstand.mjs` am lebenden Programm).
 *
 * WAS HIER NICHT GEPRÜFT WIRD
 * Das Siegel selbst (`listenstand`) braucht den Schlüssel und die Datenbank.
 * Dass Liste und Abfrage denselben Stand nennen und wann er sich ändert,
 * prüft `pruefungen/aw-kita-listenstand.mjs` an den Schnittstellen.
 */

const lies = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')
const ohneKommentare = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

/** Das Stück zwischen zwei Marken — beide müssen da sein, sonst prüfte der Wächter einen leeren Text. */
function zwischen(text: string, von: string, bis: string): string {
  const a = text.indexOf(von)
  expect(a, `Marke fehlt: ${von}`).toBeGreaterThan(0)
  const b = text.indexOf(bis, a + von.length)
  expect(b, `Marke fehlt: ${bis}`).toBeGreaterThan(a)
  return text.slice(a, b + bis.length)
}

/** Eine Antwort der Liste, klein: zwei Kinder, eines da, eines mit Hinweis. */
const antwort = () => ({
  gruppe: { id: 'g1', name: 'Igel' },
  weg: 'dienst',
  mitAngaben: false,
  mitHeimweg: true,
  mitEinwilligungen: false,
  tag: '2026-12-11',
  kinder: [
    {
      id: 'k1', vorname: 'Ada', nachname: 'Berg', stand: 'da', hinweis: null,
      aufenthalte: [{ id: 'a1', kommen: '07:45', gehen: null, bestaetigt: true }],
      abholer: [{ id: 'p1', name: 'Oma Berg' }],
    },
    {
      id: 'k2', vorname: 'Ben', nachname: 'Carl', stand: 'erwartet', hinweis: 'Nussallergie',
      aufenthalte: [], abholer: [],
    },
  ],
  zahlen: { gesamt: 2, da: 1, erwartet: 1 },
  bestaetigt: null,
  geburtstage: [],
})

describe('§359 Worüber das Siegel geht', () => {
  it('die Schreibweise: jeder Name in Anführungszeichen vor seinem Wert, nichts dazwischen', () => {
    // Nur das: Die Felder stehen hier schon in ihrer Reihenfolge, und ausgenommen ist nichts — beides hat unten seinen eigenen Test.
    expect(standgrundlage({ a: [{ c: 'x', d: null }], b: 1 })).toBe('{"a":[{"c":"x","d":null}],"b":1}')
  })

  it('die Uhrzeit des Abrufs gehört nicht dazu — sonst lüde jede offene Liste einmal in der Minute neu', () => {
    expect(standgrundlage({ ...antwort(), jetzt: '08:00' })).toBe(standgrundlage({ ...antwort(), jetzt: '08:01' }))
    expect(standgrundlage({ ...antwort(), jetzt: '08:00' })).toBe(standgrundlage(antwort()))
  })

  it('das Siegel selbst gehört nicht dazu', () => {
    expect(standgrundlage({ ...antwort(), stand: 'eins' })).toBe(standgrundlage({ ...antwort(), stand: 'zwei' }))
    expect(standgrundlage({ ...antwort(), stand: 'eins' })).toBe(standgrundlage(antwort()))
  })

  it('ausgenommen sind genau diese zwei', () => {
    expect(NICHT_IM_STAND).toEqual(['jetzt', 'stand'])
  })

  it('jedes andere Feld der Antwort zählt — ohne dass es jemand eintragen müsste', () => {
    const vorher = standgrundlage(antwort())
    const felder = Object.keys(antwort())
    expect(felder).toHaveLength(10)
    for (const feld of felder) {
      const anders: Record<string, unknown> = antwort()
      anders[feld] = 'etwas anderes'
      expect(standgrundlage(anders), feld).not.toBe(vorher)
    }
    // … auch eines, das es heute noch nicht gibt.
    expect(standgrundlage({ ...antwort(), neu: true })).not.toBe(vorher)
  })

  it('tief in der Liste: eine Buchung, ein Hinweis, ein Abholer, ein Kind mehr', () => {
    const vorher = standgrundlage(antwort())
    const gegangen = antwort(); gegangen.kinder[0].aufenthalte[0].gehen = '15:10' as never
    const hinweis = antwort(); hinweis.kinder[1].hinweis = 'Nussallergie, Notfallset im Fach'
    const abholer = antwort(); abholer.kinder[0].abholer[0].name = 'Opa Berg'
    const mehr = antwort(); mehr.kinder.push({ ...antwort().kinder[1], id: 'k3' })
    for (const anders of [gegangen, hinweis, abholer, mehr]) expect(standgrundlage(anders)).not.toBe(vorher)
  })

  it('die Reihenfolge einer Aufzählung ist Inhalt: Wer zuerst steht, zählt', () => {
    const getauscht = antwort(); getauscht.kinder.reverse()
    expect(standgrundlage(getauscht)).not.toBe(standgrundlage(antwort()))
  })

  it('die Reihenfolge der FELDER ist es nicht', () => {
    expect(standgrundlage({ a: 1, b: { c: 2, d: [{ e: 3, f: 4 }] } }))
      .toBe(standgrundlage({ b: { d: [{ f: 4, e: 3 }], c: 2 }, a: 1 }))
  })

  it('ausgenommen ist nur die oberste Ebene — ein `jetzt` an einem Kind gehörte dazu', () => {
    expect(standgrundlage({ kinder: [{ jetzt: '08:00' }] })).not.toBe(standgrundlage({ kinder: [{ jetzt: '08:01' }] }))
    expect(standgrundlage({ gruppe: { stand: 'a' } })).not.toBe(standgrundlage({ gruppe: { stand: 'b' } }))
  })

  it('es zählt, was über die Leitung ginge: `undefined` ist wie nicht da, `null` nicht', () => {
    expect(standgrundlage({ a: 1, b: undefined })).toBe(standgrundlage({ a: 1 }))
    expect(standgrundlage({ a: 1, b: null })).not.toBe(standgrundlage({ a: 1 }))
    expect(standgrundlage({ am: new Date('2026-12-11T08:00:00.000Z') })).toBe('{"am":"2026-12-11T08:00:00.000Z"}')
  })
})

describe('§359 Was die Liste nach einer Abfrage tut', () => {
  it('derselbe Stand: nichts', () => {
    expect(abfragefolge('abc', 200, 'abc')).toBe('nichts')
  })

  it('ein anderer Stand: neu laden', () => {
    expect(abfragefolge('abc', 200, 'abd')).toBe('laden')
  })

  it('abgewiesen — nicht angemeldet, nicht mehr im Dienst, Gerät gesperrt: neu laden, damit die Liste sagt, warum sie zu ist', () => {
    for (const status of [401, 403, 423]) {
      expect(abfragefolge('abc', status, undefined), String(status)).toBe('laden')
      // Auch dann, wenn die Absage zufällig einen Stand trüge, der passt.
      expect(abfragefolge('abc', status, 'abc'), String(status)).toBe('laden')
    }
  })

  it('abgewiesen sind genau diese drei', () => {
    const alle = [200, 204, 301, 400, 401, 402, 403, 404, 409, 410, 422, 423, 429, 500, 502, 503, 504]
    expect(alle.filter(abgewiesen)).toEqual([401, 403, 423])
  })

  it('ein Server, der die Abfrage nicht kennt oder gerade nicht kann, wirft keine Liste hinaus', () => {
    for (const status of [404, 400, 429, 500, 502, 503, 504]) {
      expect(abfragefolge('abc', status, undefined), String(status)).toBe('nichts')
      expect(abfragefolge('abc', status, 'ganz anders'), String(status)).toBe('nichts')
    }
  })

  it('eine Antwort ohne brauchbaren Stand: nichts', () => {
    for (const stand of [undefined, null, '', 0, 17, true, {}, ['abd']]) {
      expect(abfragefolge('abc', 200, stand), JSON.stringify(stand)).toBe('nichts')
    }
  })

  it('ohne eine Liste auf dem Bildschirm folgt nie etwas', () => {
    for (const gezeigt of [null, undefined, '']) {
      expect(abfragefolge(gezeigt, 200, 'abd')).toBe('nichts')
      expect(abfragefolge(gezeigt, 403, undefined)).toBe('nichts')
    }
  })

  it('gefragt wird alle halbe Minute', () => {
    expect(STAND_ABFRAGE_SEKUNDEN).toBe(30)
  })
})

describe('§359 Wann die Knöpfe einen Augenblick ruhen', () => {
  it('nach einem Abruf von selbst, der eine andere Liste gebracht hat', () => {
    expect(ruhtNachAbruf(true, 'abc', 'abd')).toBe(true)
  })

  it('nicht nach einem Abruf, den jemand ausgelöst hat — wer bucht oder neu lädt, erwartet die Änderung', () => {
    expect(ruhtNachAbruf(false, 'abc', 'abd')).toBe(false)
  })

  it('nicht, wenn die Liste dieselbe geblieben ist', () => {
    expect(ruhtNachAbruf(true, 'abc', 'abc')).toBe(false)
  })

  it('nicht, wenn vorher keine Liste dastand — da lag kein Finger über einem Knopf', () => {
    for (const gezeigt of [null, undefined, '']) expect(ruhtNachAbruf(true, gezeigt, 'abd')).toBe(false)
  })

  it('eine neue Liste ohne Stand kann nicht „dieselbe“ sein: Die Knöpfe ruhen', () => {
    for (const neu of [undefined, null, '']) expect(ruhtNachAbruf(true, 'abc', neu), JSON.stringify(neu)).toBe(true)
  })

  it('sieben Zehntelsekunden', () => {
    expect(INNEHALTEN_MS).toBe(700)
  })
})

describe('§359 Der Weg des Gruppengeräts zur Abfrage', () => {
  it('er steht in der Liste der Wege — mit GET und mit nichts sonst', () => {
    expect(geraetewegOffen('GET', '/api/kita/gruppe/stand')).toBe(true)
    for (const methode of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      expect(geraetewegOffen(methode, '/api/kita/gruppe/stand'), methode).toBe(false)
    }
  })

  it('er ist still: Auf ihm wird nie verlängert — auch klein geschrieben und mit Schrägstrich am Ende', () => {
    expect(geraetewegStill('GET', '/api/kita/gruppe/stand')).toBe(true)
    expect(geraetewegStill('get', '/api/kita/gruppe/stand/')).toBe(true)
  })

  it('er ist der EINZIGE stille Weg: Jeder andere verlängert, wenn jemand tippt — auch das Lebenszeichen, dafür ist es da', () => {
    expect(GERAETEWEGE.filter(w => w.still).map(w => `${w.methode} ${w.pfad}`)).toEqual(['GET /api/kita/gruppe/stand'])
    expect(geraetewegStill('GET', '/api/kita/gruppe')).toBe(false)
    expect(geraetewegStill('POST', '/api/kita/gruppe/lebenszeichen')).toBe(false)
    expect(geraetewegStill('POST', '/api/kita/aufenthalt')).toBe(false)
  })

  it('was nicht in der Liste steht, ist nicht still, sondern zu', () => {
    expect(geraetewegStill('POST', '/api/kita/gruppe/stand')).toBe(false)
    expect(geraetewegStill('GET', '/api/kita/gruppe/stand/mehr')).toBe(false)
    expect(geraetewegStill('GET', '/api/kita/uebersicht')).toBe(false)
  })
})

describe('§359 WÄCHTER: die Abfrage auf dem Server', () => {
  const abfrage = ohneKommentare(lies('src/app/api/kita/gruppe/stand/route.ts'))
  const liste = ohneKommentare(lies('src/app/api/kita/gruppe/route.ts'))
  const inhalt = lies('src/lib/kita/listeninhalt.ts')
  const geraetezugang = lies('src/lib/kita/geraetezugang.ts')

  const TUER_VON = 'const k = await requireKita(req, KITA_TEAM)'
  const TUER_BIS = 'if (!z.offen) return z.antwort'

  it('sie geht durch dieselbe Tür wie die Liste — Wort für Wort', () => {
    const tuer = zwischen(abfrage, TUER_VON, TUER_BIS)
    expect(tuer).toBe(zwischen(liste, TUER_VON, TUER_BIS))
    expect(tuer).toContain("unitId: searchParams.get('unitId'),")
    expect(tuer).toContain("notausgang: searchParams.get('notausgang') === '1',")
  })

  it('sie hält nichts fest, löst keinen Lauf aus und fasst die Datenbank nicht selbst an', () => {
    expect(abfrage).not.toContain('zugriffFesthalten')
    expect(abfrage).not.toContain('nichtErschienenPruefen')
    expect(abfrage).not.toContain('prisma')
  })

  it('zurück kommt der Stand und sonst nichts', () => {
    expect(abfrage.indexOf(TUER_BIS)).toBeGreaterThan(0)
    const nachDerTuer = abfrage.slice(abfrage.indexOf(TUER_BIS) + TUER_BIS.length)
    expect(nachDerTuer.replace(/\s+/g, ' ').trim())
      .toBe('const { inhalt } = await listeninhalt(k, z) return NextResponse.json({ stand: listenstand(inhalt) }) }')
  })

  it('die Liste stößt weiter den Lauf an, nimmt ihren Inhalt von derselben Stelle, siegelt DIESEN Inhalt — und hält das Öffnen weiter fest', () => {
    const nachDerTuer = liste.slice(liste.indexOf(TUER_BIS) + TUER_BIS.length)
    expect(liste.indexOf(TUER_BIS)).toBeGreaterThan(0)
    const stellen = [
      'await nichtErschienenPruefen(k.customerId, getAppOrigin(req))',
      'const { inhalt, uhrzeit } = await listeninhalt(k, z)',
      "await zugriffFesthalten(k, z.weg === 'notausgang' ? 'notausgang' : 'liste', {",
      'return NextResponse.json({ ...inhalt, jetzt: uhrzeit, stand: listenstand(inhalt) })',
    ]
    let ab = 0
    for (const stelle of stellen) {
      const i = nachDerTuer.indexOf(stelle, ab)
      expect(i, stelle).toBeGreaterThanOrEqual(ab)
      ab = i + stelle.length
    }
    expect(liste.match(/listeninhalt\(/g)).toHaveLength(1)
  })

  it('das Siegel braucht den Schlüssel des Servers, mit eigenem Zweck', () => {
    expect(inhalt).toContain("return createHmac('sha256', kitaSiegelschluessel('listenstand'))")
    expect(inhalt).toContain(".update(standgrundlage(inhalt)).digest('hex').slice(0, 32)")
  })

  it('am Gerät verlängert ein stiller Weg nie — was immer die Anfrage von sich behauptet', () => {
    const a = geraetezugang.indexOf('const still = req.headers.get(GERAET_KOPF) === GERAET_STILL || geraetewegStill(req.method, req.nextUrl.pathname)')
    expect(a).toBeGreaterThan(0)
    expect(geraetezugang.indexOf('if (!still && !(await entsperrenVerlaengern(geraet, jetzt))) {', a)).toBeGreaterThan(a)
    // Verlängert wird an genau dieser einen Stelle.
    expect(geraetezugang.match(/entsperrenVerlaengern\(/g)).toHaveLength(1)
  })
})

describe('§359 WÄCHTER: die Abfrage in der Liste', () => {
  const seite = lies('src/components/kita/Gruppenliste.tsx')

  it('gefragt wird nach dem Stand, nicht nach der Liste — und still', () => {
    expect(seite).toContain('const r = await abruf(`/api/kita/gruppe/stand?${frage}`, undefined, { vonSelbst: true })')
    expect(seite.match(/\/api\/kita\/gruppe\/stand/g)).toHaveLength(1)
  })

  it('mit denselben Angaben wie die Liste: die Gruppe der Leitung, der Notausgang der Fachkraft', () => {
    const takt = zwischen(seite, 'const fragen = async () => {', 'const takt = setInterval(')
    expect(takt).toContain("if (unitId) frage.set('unitId', unitId)")
    expect(takt).toContain("if (notausgangRef.current) frage.set('notausgang', '1')")
  })

  it('nicht ohne Liste, nicht im Hintergrund, nicht während einer Buchung, nicht zweimal zugleich — und nicht, während die Liste selbst geholt wird', () => {
    expect(seite).toContain("if (!gezeigt || unterwegs || offeneAbrufe.current > 0 || arbeitetRef.current || document.visibilityState !== 'visible') return")
  })

  it('unterwegs ist ein Abruf der Liste von der Frage bis zur Antwort — auch wenn sie ausbleibt', () => {
    const laden = zwischen(seite, 'const laden = useCallback(async (', '}, [unitId, abruf, innehalten])')
    const anfang = laden.indexOf('const nummer = ++gefragt.current')
    expect(anfang).toBeGreaterThan(0)
    expect(laden.indexOf('offeneAbrufe.current++', anfang)).toBeGreaterThan(anfang)
    expect(laden.indexOf('offeneAbrufe.current++', anfang)).toBeLessThan(laden.indexOf('try {'))
    const schluss = laden.indexOf('} finally {')
    expect(schluss).toBeGreaterThan(0)
    expect(laden.indexOf('offeneAbrufe.current--', schluss)).toBeGreaterThan(schluss)
    expect(seite.match(/offeneAbrufe\.current(\+\+|--)/g)).toHaveLength(2)
  })

  it('eine Antwort, die von einem Abruf oder einer Buchung überholt wurde, verfällt', () => {
    expect(seite).toContain('if (abgebaut || nummer !== gefragt.current || arbeitetRef.current) return')
  })

  it('was folgt, sagt die Regel — und neu geladen wird von selbst, mit einem Wink an die Übersicht', () => {
    const takt = zwischen(seite, 'const fragen = async () => {', 'const takt = setInterval(')
    expect(takt.replace(/\s+/g, ' ')).toContain(
      "if (abfragefolge(gezeigt, r.status, d.stand) === 'laden') { await laden(undefined, true) onAenderungRef.current?.() }")
  })

  it('der Takt ist der der Regel, und er endet mit der Liste', () => {
    expect(seite).toContain('const takt = setInterval(() => void fragen(), STAND_ABFRAGE_SEKUNDEN * 1000)')
    expect(seite).toContain('return () => { abgebaut = true; clearInterval(takt) }')
  })

  it('von zwei Antworten der Liste gilt die auf die spätere Frage — auch wenn die ältere zuletzt kommt', () => {
    const laden = zwischen(seite, 'const laden = useCallback(async (', '}, [unitId, abruf, innehalten])')
    const stellen = [
      'const nummer = ++gefragt.current',
      'const d = await r.json().catch(() => ({}))',
      'if (nummer < angewandt.current) return',
      'angewandt.current = nummer',
      'if (r.ok) {',
    ]
    let ab = 0
    for (const stelle of stellen) {
      const i = laden.indexOf(stelle, ab)
      expect(i, stelle).toBeGreaterThanOrEqual(ab)
      ab = i + stelle.length
    }
    expect(laden).toContain('if (nummer === gefragt.current) setLaedt(false)')
  })

  it('geruht wird MIT der neuen Liste — nicht schon, während sie geholt wird, und was „von selbst“ heißt, sagt die Regel', () => {
    const laden = zwischen(seite, 'const laden = useCallback(async (', '}, [unitId, abruf, innehalten])')
    expect(laden.replace(/\s+/g, ' ')).toContain(
      'if (r.ok) { if (ruhtNachAbruf(vonSelbst, standRef.current, d.stand)) innehalten() setListe(d)')
  })

  it('schließt sich die Liste von selbst, ruht der Knopf zum Notausgang — er steht, wo eben ein Kind stand', () => {
    const laden = zwischen(seite, 'const laden = useCallback(async (', '}, [unitId, abruf, innehalten])')
    expect(laden.replace(/\s+/g, ' ')).toContain(
      '} else if (r.status === 403 && d.grund) { if (ruhtNachAbruf(vonSelbst, standRef.current, undefined)) innehalten() setListe(null)')
    expect(seite).toContain('data-kita="notausgang" disabled={haeltInne}')
  })

  it('angehalten wird an genau diesen zwei Stellen — die Abfrage selbst hält nichts an, und niemand stellt die Pause am Zeitgeber vorbei', () => {
    expect(seite.match(/innehalten\(\)/g)).toHaveLength(2)
    expect(seite.match(/setHaeltInne\(true\)/g)).toHaveLength(1)
  })

  it('die Pause dauert, wie die Regel sagt — und beginnt mit jeder weiteren Änderung neu', () => {
    const halt = zwischen(seite, 'const innehalten = useCallback(() => {', '}, [])')
    expect(halt.replace(/\s+/g, ' ')).toContain(
      'setHaeltInne(true) if (innehaltenBis.current) clearTimeout(innehaltenBis.current) innehaltenBis.current = setTimeout(() => setHaeltInne(false), INNEHALTEN_MS)')
  })

  it('sie gilt für jeden Knopf, der bucht: in den Zeilen, im Blatt des Kindes, beim Durchzählen', () => {
    expect(seite.match(/arbeitet=\{arbeitet \|\| haeltInne\}/g)).toHaveLength(3)
    expect(seite).not.toContain('arbeitet={arbeitet}')
    expect(seite).toContain('disabled={arbeitet || haeltInne || offeneMeldungen > 0}')
  })

  it('§396 und für das Formular „Erste Hilfe" im Blatt: Es bekommt, was das Blatt bekommt — die Pause ist darin schon enthalten', () => {
    const blatt = seite.indexOf('function Kindblatt(')
    expect(blatt).toBeGreaterThan(0)
    // Nur IM Blatt, und dort einmal: Dessen `arbeitet` ist das hereingereichte (oben: `arbeitet || haeltInne`).
    expect(seite.match(/ruht=\{arbeitet\}/g)).toHaveLength(1)
    expect(seite.slice(blatt)).toContain('ruht={arbeitet}')
    expect(seite.slice(blatt)).toContain('onClick={() => setVorfall(true)} disabled={arbeitet}')
  })
})
