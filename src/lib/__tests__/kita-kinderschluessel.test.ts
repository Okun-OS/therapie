/**
 * §299 Der eigene Schlüssel der Kita-Edition.
 *
 * Die wichtigste Eigenschaft ist die TRENNUNG vom Schlüssel aus
 * `geheimnis.ts`: Zwei Geheimnisse sollen zwei Schadensfälle bleiben. Jede
 * Prüfung unten, die mit `GEGENPROBE` beginnt, hält genau diese Trennung
 * fest.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  kitaVerschluesseln, kitaEntschluesseln, kitaVerschluesselnOderNull,
  kinderschluesselEingerichtet, MINDESTLAENGE,
} from '../kita/kinderschluessel'
import { verschluesseln, entschluesseln } from '../geheimnis'

const ALT = { ...process.env }
const LANG = 'ein-ausreichend-langer-schluessel-fuer-die-kita-edition'

/** NODE_ENV ist schreibgeschützt typisiert — hier wird es bewusst gesetzt. */
function setzeUmgebung(wert: string) {
  Object.defineProperty(process.env, 'NODE_ENV', {
    value: wert, configurable: true, writable: true, enumerable: true,
  })
}

beforeEach(() => {
  process.env = { ...ALT, KITA_SCHLUESSEL: LANG, SESSION_SECRET: 'sitzung-geheim' }
  setzeUmgebung('test')
})
afterEach(() => { process.env = { ...ALT } })

describe('kitaVerschluesseln / kitaEntschluesseln', () => {
  it('was hineingeht, kommt wieder heraus', () => {
    const marke = kitaVerschluesseln('Oma Gerda, 0151 2345678')
    expect(kitaEntschluesseln(marke)).toBe('Oma Gerda, 0151 2345678')
  })

  it('Umlaute und Zeilenumbrüche überstehen den Weg', () => {
    const text = 'Trägt Brille.\nNussallergie — Notfallset im Rucksack.'
    expect(kitaEntschluesseln(kitaVerschluesseln(text))).toBe(text)
  })

  it('der Klartext steht nicht in der Marke', () => {
    const marke = kitaVerschluesseln('Nussallergie')
    expect(marke).not.toContain('Nussallergie')
    expect(Buffer.from(marke.split('.')[3], 'base64url').toString('utf8'))
      .not.toContain('Nussallergie')
  })

  it('zweimal dasselbe ergibt zwei verschiedene Marken', () => {
    // Sonst sähe man an der Datenbank, welche zwei Kinder denselben Hinweis
    // tragen — und das ist schon eine Auskunft.
    expect(kitaVerschluesseln('krank')).not.toBe(kitaVerschluesseln('krank'))
  })

  it('die Marke beginnt mit k1 — nicht mit v1', () => {
    expect(kitaVerschluesseln('x').startsWith('k1.')).toBe(true)
  })

  it('eine veränderte Marke wird abgelehnt statt falsch entschlüsselt', () => {
    const teile = kitaVerschluesseln('Abholung nur durch die Mutter').split('.')
    const kaputt = Buffer.from(teile[3], 'base64url')
    kaputt[0] ^= 0xff
    teile[3] = kaputt.toString('base64url')
    expect(kitaEntschluesseln(teile.join('.'))).toBeNull()
  })

  it('Unsinn ergibt null und wirft nicht', () => {
    for (const w of [null, undefined, '', 'klartext', 'k1.nur.drei', 'a.b.c.d']) {
      expect(kitaEntschluesseln(w as string | null)).toBeNull()
    }
  })
})

describe('die Trennung der beiden Schlüssel', () => {
  it('GEGENPROBE: ein Wert aus geheimnis.ts lässt sich hier NICHT öffnen', () => {
    // Scheitert schon an der Form (v1 statt k1), bevor es am Schlüssel
    // scheitern müsste.
    const fremd = verschluesseln('API-Schlüssel der Jobbörse')
    expect(kitaEntschluesseln(fremd)).toBeNull()
  })

  it('GEGENPROBE: ein Kita-Wert lässt sich mit geheimnis.ts NICHT öffnen', () => {
    expect(entschluesseln(kitaVerschluesseln('Oma Gerda'))).toBeNull()
  })

  it('GEGENPROBE: auch mit getauschter Fassung passt der Schlüssel nicht', () => {
    /*
     * Die Form allein wäre ein dünner Schutz — wer „k1" durch „v1" ersetzt,
     * käme daran vorbei. Deshalb sind es wirklich zwei Schlüssel: Auch mit
     * der passenden Fassung vorn lässt sich der Wert nicht öffnen.
     */
    const marke = kitaVerschluesseln('Oma Gerda')
    const umetikettiert = 'v1.' + marke.split('.').slice(1).join('.')
    expect(entschluesseln(umetikettiert)).toBeNull()
  })

  it('GEGENPROBE: ein anderer KITA_SCHLUESSEL öffnet den Wert nicht', () => {
    const marke = kitaVerschluesseln('Oma Gerda')
    process.env.KITA_SCHLUESSEL = 'ein-ganz-anderer-aber-ebenso-langer-schluessel'
    expect(kitaEntschluesseln(marke)).toBeNull()
  })

  it('ein Wechsel von SESSION_SECRET lässt die Kita-Werte lesbar', () => {
    // Der Sinn der Trennung in die eine Richtung: `SESSION_SECRET` kann
    // gewechselt werden, ohne dass Kontakte und Hinweise unlesbar werden.
    const marke = kitaVerschluesseln('Oma Gerda')
    process.env.SESSION_SECRET = 'ein-neues-sitzungsgeheimnis'
    expect(kitaEntschluesseln(marke)).toBe('Oma Gerda')
  })
})

describe('kitaVerschluesselnOderNull', () => {
  it('eine Angabe wird verschlossen', () => {
    const marke = kitaVerschluesselnOderNull('  Arzttermin  ')
    expect(marke).not.toBeNull()
    // Und der Rand ist weg — „  Arzttermin  " und „Arzttermin" sind dasselbe.
    expect(kitaEntschluesseln(marke)).toBe('Arzttermin')
  })

  it('GEGENPROBE: nichts bleibt nichts', () => {
    // Ein verschlüsseltes Nichts sähe in der Datenbank aus wie eine Angabe.
    for (const w of [null, undefined, '', '   ']) {
      expect(kitaVerschluesselnOderNull(w)).toBeNull()
    }
  })
})

describe('im Betrieb ohne Schlüssel', () => {
  it('gilt der Schlüssel als NICHT eingerichtet', () => {
    setzeUmgebung('production')
    delete process.env.KITA_SCHLUESSEL
    expect(kinderschluesselEingerichtet()).toBe(false)
  })

  it('wird NICHT still mit einem Ersatz verschlüsselt', () => {
    // Das Schlimmste wäre ein erratbarer Schlüssel im Betrieb: Er sähe nach
    // Schutz aus.
    setzeUmgebung('production')
    delete process.env.KITA_SCHLUESSEL
    expect(() => kitaVerschluesseln('Oma Gerda')).toThrow(/KITA_SCHLUESSEL/)
  })

  it('ein zu kurzer Schlüssel zählt wie keiner', () => {
    setzeUmgebung('production')
    process.env.KITA_SCHLUESSEL = 'kita123'
    expect(kinderschluesselEingerichtet()).toBe(false)
    expect(() => kitaVerschluesseln('x')).toThrow()
  })

  it('GEGENPROBE: mit ausreichend langem Schlüssel geht es', () => {
    setzeUmgebung('production')
    process.env.KITA_SCHLUESSEL = 'x'.repeat(MINDESTLAENGE)
    expect(kinderschluesselEingerichtet()).toBe(true)
    expect(kitaEntschluesseln(kitaVerschluesseln('Oma Gerda'))).toBe('Oma Gerda')
  })

  it('entschlüsseln ohne Schlüssel ergibt null und reißt nichts um', () => {
    const marke = kitaVerschluesseln('Oma Gerda')
    setzeUmgebung('production')
    delete process.env.KITA_SCHLUESSEL
    expect(kitaEntschluesseln(marke)).toBeNull()
  })
})

describe('in der Entwicklung', () => {
  it('gilt ein fester Ersatz, damit die Prüfungen ohne .env laufen', () => {
    delete process.env.KITA_SCHLUESSEL
    expect(kinderschluesselEingerichtet()).toBe(true)
    expect(kitaEntschluesseln(kitaVerschluesseln('Oma Gerda'))).toBe('Oma Gerda')
  })
})
