import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import {
  PIN_LEER, PIN_UNGLEICH, blattstand, codefrist, geraeteadresse, geraetename, geraetestand, geraetevorschlag,
  pinEingabe, pinkarte, pinzeile, serveruhr, type Codeblatt, type GeraetFuerLeitung,
} from '../kita/geraeteverwaltung'
import { KINDER_DATENARTEN } from '../kita/loeschkonzept'

/**
 * §385 Die Gruppengeräte auf der Seite der Leitung und die Karte für die
 * eigene PIN — ihre Regeln (`geraeteverwaltung.ts`) und die Stellen im
 * Quelltext der beiden Karten, an denen sich ein Fehler nicht am Bildschirm
 * zeigt.
 *
 * Was am Bildschirm steht (anlegen, der Code, „verbunden", die PIN, das
 * Entziehen), prüft `pruefungen/browser/kita-geraete-leitung.mjs` in einem
 * echten Browser; was der Server antwortet, `pruefungen/au-kita-gruppengeraet.mjs`.
 *
 * Zahlen, Daten und Uhrzeiten stehen hier ausgeschrieben. Die Uhrzeiten sind
 * die von Berlin; dass sie es auf JEDEM Rechner sind, zeigt der Abschnitt
 * „Uhrzeit und Datum sind die von Berlin" — er stellt die Zeitzone selbst um.
 */

const lies = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')
const ohneKommentare = (t: string) => t
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '')
const eng = (t: string) => t.replace(/\s+/g, ' ').trim()

/** Das Stück Quelltext von `anfang` bis `ende`. Beide muss es geben. */
function stueck(quelle: string, anfang: string, ende: string): string {
  const a = quelle.indexOf(anfang)
  expect(a, `„${anfang}" nicht gefunden`).toBeGreaterThan(0)
  const e = quelle.indexOf(ende, a + anfang.length)
  expect(e, `„${ende}" nicht gefunden`).toBeGreaterThan(a)
  return quelle.slice(a, e)
}

const geraet = (teil: Partial<GeraetFuerLeitung>): GeraetFuerLeitung => ({
  zustand: 'gekoppelt', codeBis: null, gekoppeltAm: null, zuletztAm: null, entsperrt: false, ...teil,
})

describe('§385 Der Name eines Geräts', () => {
  it('der Vorschlag ist „Tablet" und die Gruppe', () => {
    expect(geraetevorschlag('Igelgruppe')).toBe('Tablet Igelgruppe')
    expect(geraetevorschlag('  Igel   gruppe ')).toBe('Tablet Igel gruppe')
  })

  it('ohne Gruppe bleibt „Tablet" — nie ein leerer Name', () => {
    expect(geraetevorschlag(null)).toBe('Tablet')
    expect(geraetevorschlag(undefined)).toBe('Tablet')
    expect(geraetevorschlag('   ')).toBe('Tablet')
  })

  it('der Vorschlag ist nie länger als 60 Zeichen — sonst wiese der Server ihn ab', () => {
    const v = geraetevorschlag('G'.repeat(80))
    expect(v.length).toBe(60)
    expect(v).toBe('Tablet ' + 'G'.repeat(53))
  })

  it('und endet nach dem Kürzen nicht auf ein Leerzeichen', () => {
    // „Tablet " (7) + 52 Zeichen = 59; das 60. wäre das Leerzeichen vor „BBBB".
    expect(geraetevorschlag('A'.repeat(52) + ' BBBB')).toBe('Tablet ' + 'A'.repeat(52))
  })

  it('abgeschickt wird das Getippte — leer gelassen der Vorschlag', () => {
    expect(geraetename('  Flur   Tablet ', 'Igel')).toBe('Flur Tablet')
    expect(geraetename('', 'Igel')).toBe('Tablet Igel')
    expect(geraetename('   ', 'Igel')).toBe('Tablet Igel')
    expect(geraetename('', null)).toBe('Tablet')
  })
})

describe('§385 Was die Leitung zu einem Gerät liest', () => {
  it('verbunden: seit wann, und wann zuletzt benutzt', () => {
    expect(geraetestand(geraet({
      gekoppeltAm: '2026-12-09T08:15:00.000Z', zuletztAm: '2026-12-11T06:42:00.000Z',
    }))).toEqual({
      marke: 'verbunden', schild: 'verbunden',
      satz: 'Verbunden seit dem 09.12.2026. Zuletzt benutzt am 11.12.2026 um 07:42 Uhr.',
    })
  })

  it('seit wann: im Winter wie im Sommer der Tag von Berlin', () => {
    expect(geraetestand(geraet({ gekoppeltAm: '2026-12-09T23:30:00.000Z' })).satz)
      .toBe('Verbunden seit dem 10.12.2026. Seitdem hat es noch niemand entsperrt.')
    expect(geraetestand(geraet({ gekoppeltAm: '2026-07-01T22:30:00.000Z' })).satz)
      .toBe('Verbunden seit dem 02.07.2026. Seitdem hat es noch niemand entsperrt.')
  })

  it('gerade entsperrt: ein anderes Schildchen, derselbe Satz', () => {
    const s = geraetestand(geraet({
      gekoppeltAm: '2026-12-09T08:15:00.000Z', zuletztAm: '2026-12-11T06:42:00.000Z', entsperrt: true,
    }))
    expect(s.marke).toBe('entsperrt')
    expect(s.schild).toBe('gerade entsperrt')
    expect(s.satz).toBe('Verbunden seit dem 09.12.2026. Zuletzt benutzt am 11.12.2026 um 07:42 Uhr.')
  })

  it('„zuletzt benutzt" von VOR dem Verbinden gehört zu einem anderen Tablet und steht nicht da', () => {
    expect(geraetestand(geraet({
      gekoppeltAm: '2026-12-10T09:00:00.000Z', zuletztAm: '2026-12-08T07:30:00.000Z',
    })).satz).toBe('Verbunden seit dem 10.12.2026. Seitdem hat es noch niemand entsperrt.')
  })

  it('GEGENPROBE: eine Minute NACH dem Verbinden benutzt — das steht da', () => {
    expect(geraetestand(geraet({
      gekoppeltAm: '2026-12-10T09:00:00.000Z', zuletztAm: '2026-12-10T09:01:00.000Z',
    })).satz).toBe('Verbunden seit dem 10.12.2026. Zuletzt benutzt am 10.12.2026 um 10:01 Uhr.')
  })

  it('wartet: BIS WANN der Code gilt', () => {
    expect(geraetestand(geraet({ zustand: 'wartet', codeBis: '2026-12-11T13:32:00.000Z' }))).toEqual({
      marke: 'wartet', schild: 'wartet auf das Tablet',
      satz: 'Der Code gilt bis 14:32 Uhr. Wer ihn nicht mehr hat, holt einen neuen.',
    })
  })

  it('ohne Uhr: Die Zeile rechnet nicht mit „jetzt" und nennt keine Minuten — sie bleibt wahr, solange sie dasteht', () => {
    expect(geraetestand.length).toBe(1)
    expect(geraetestand(geraet({ zustand: 'wartet', codeBis: '2026-12-11T13:32:00.000Z' })).satz).not.toMatch(/Minute/)
  })

  it('abgelaufen: Mit „Neuer Code" geht es weiter', () => {
    const s = geraetestand(geraet({ zustand: 'offen' }))
    expect(s.marke).toBe('abgelaufen')
    expect(s.schild).toBe('Code abgelaufen')
    expect(s.satz).toBe('Der Code ist abgelaufen, bevor ein Tablet ihn eingelöst hat. Mit „Neuer Code“ geht es weiter.')
  })
})

describe('§385 Die Adresse fürs Tablet', () => {
  it('ohne „https://" und mit /geraet — so tippt man sie ab', () => {
    expect(geraeteadresse('https://okun-workforce.com')).toBe('okun-workforce.com/geraet')
    expect(geraeteadresse('http://localhost:3000/')).toBe('localhost:3000/geraet')
  })
})

describe('§385 Die Frist eines Codes', () => {
  const BIS = '2026-12-11T13:32:00.000Z'   // 14:32 Uhr in Berlin

  it('eine Viertelstunde vorher: „noch 15 Minuten", und ein einziges Mal', () => {
    expect(codefrist(BIS, new Date('2026-12-11T13:17:00.000Z'))).toEqual({
      abgelaufen: false, satz: 'Gilt noch 15 Minuten (bis 14:32 Uhr) — und ein einziges Mal.',
    })
  })

  it('angebrochene Minuten zählen voll — „noch 14 Minuten" erst nach einer ganzen', () => {
    expect(codefrist(BIS, new Date('2026-12-11T13:17:01.000Z')).satz).toMatch(/^Gilt noch 15 Minuten /)
    expect(codefrist(BIS, new Date('2026-12-11T13:18:00.000Z')).satz).toMatch(/^Gilt noch 14 Minuten /)
  })

  it('die letzte Minute heißt „eine Minute"', () => {
    expect(codefrist(BIS, new Date('2026-12-11T13:31:00.000Z')).satz).toMatch(/^Gilt noch eine Minute /)
    expect(codefrist(BIS, new Date('2026-12-11T13:31:59.000Z')).satz).toMatch(/^Gilt noch eine Minute /)
  })

  it('zur vollen Frist ist er abgelaufen — und es steht da, seit wann', () => {
    expect(codefrist(BIS, new Date('2026-12-11T13:32:00.000Z'))).toEqual({
      abgelaufen: true, satz: 'Der Code ist seit 14:32 Uhr abgelaufen.',
    })
    expect(codefrist(BIS, new Date('2026-12-11T15:00:00.000Z')).abgelaufen).toBe(true)
  })

  it('schon in der letzten halben Sekunde: Was „noch null Sekunden" gilt, tippt niemand mehr', () => {
    expect(codefrist(BIS, new Date('2026-12-11T13:31:59.500Z')).abgelaufen).toBe(true)
  })

  it('ohne Frist gilt er nicht', () => {
    expect(codefrist(null, new Date('2026-12-11T13:17:00.000Z'))).toEqual({ abgelaufen: true, satz: 'Der Code gilt nicht mehr.' })
    expect(codefrist('kein Datum', new Date('2026-12-11T13:17:00.000Z')).abgelaufen).toBe(true)
  })
})

describe('§385 Die Uhr des Servers — die Frist hängt nicht an der Uhr des Rechners', () => {
  const BIS = '2026-12-11T13:32:00.000Z'

  it('als die Antwort kam, war es am Server „bis" minus 15 Minuten', () => {
    expect(serveruhr(BIS, 15, 1_000_000, 1_000_000).toISOString()).toBe('2026-12-11T13:17:00.000Z')
  })

  it('gilt ein Code nur 5 Minuten, rechnet die Seite mit 5 — wie lange er gilt, sagt die Antwort', () => {
    expect(serveruhr(BIS, 5, 1_000_000, 1_000_000).toISOString()).toBe('2026-12-11T13:27:00.000Z')
  })

  it('danach zählt nur, wie viel Zeit seitdem VERGANGEN ist', () => {
    expect(serveruhr(BIS, 15, 1_000_000, 1_090_000).toISOString()).toBe('2026-12-11T13:18:30.000Z')
  })

  it('wie spät es auf dem Rechner ist, spielt keine Rolle: 1970 oder 2286, dieselbe Auskunft', () => {
    expect(serveruhr(BIS, 15, 5, 65_005).toISOString()).toBe('2026-12-11T13:18:05.000Z')
    expect(serveruhr(BIS, 15, 9_999_999_000_000, 9_999_999_065_000).toISOString()).toBe('2026-12-11T13:18:05.000Z')
  })

  it('wird die Uhr des Rechners zurückgestellt, läuft die Frist nicht rückwärts', () => {
    expect(serveruhr(BIS, 15, 1_000_000, 400_000).toISOString()).toBe('2026-12-11T13:17:00.000Z')
  })
})

describe('§385 Das Blatt mit dem Code', () => {
  // Ausgegeben um 13:17:00 Weltzeit (14:17 in Berlin), gültig bis 14:32 Uhr.
  const blatt: Codeblatt = {
    geraetId: 'g1', bezeichnung: 'Tablet Igel', code: 'ABCD-EFGH',
    bis: '2026-12-11T13:32:00.000Z', minuten: 15, gezeigtUm: 1_000_000,
  }
  const wartend = geraet({ zustand: 'wartet', codeBis: '2026-12-11T13:32:00.000Z' })
  const MINUTE = 60_000

  it('wartet: die Frist, mitgezählt', () => {
    expect(blattstand(blatt, wartend, 1_000_000)).toEqual({
      art: 'wartet', satz: 'Gilt noch 15 Minuten (bis 14:32 Uhr) — und ein einziges Mal.',
    })
    expect(blattstand(blatt, wartend, 1_000_000 + MINUTE).satz).toMatch(/^Gilt noch 14 Minuten /)
  })

  it('verbunden: sobald sich ein Tablet NACH diesem Code verbunden hat', () => {
    const s = blattstand(blatt, geraet({ gekoppeltAm: '2026-12-11T13:20:00.000Z' }), 1_000_000 + 3 * MINUTE)
    expect(s.art).toBe('verbunden')
    expect(s.satz).toBe('Das Tablet ist verbunden. Entsperren kann es jede Fachkraft dieses Hauses, die eine PIN festgelegt hat.')
  })

  it('eine Auskunft von VOR dem Code — das Gerät war da noch mit dem alten Tablet verbunden — macht das Blatt nicht „verbunden"', () => {
    // Eine Sekunde vor der Ausgabe gekoppelt: das alte Tablet, das der neue Code gerade abgemeldet hat.
    const s = blattstand(blatt, geraet({ gekoppeltAm: '2026-12-11T13:16:59.000Z' }), 1_000_000 + MINUTE)
    expect(s.art).toBe('wartet')
    expect(blattstand(blatt, geraet({ gekoppeltAm: '2026-12-08T09:00:00.000Z' }), 1_000_000 + MINUTE).art).toBe('wartet')
  })

  it('„gekoppelt" ohne Zeitpunkt ist kein Beleg', () => {
    expect(blattstand(blatt, geraet({ gekoppeltAm: null }), 1_000_000 + MINUTE).art).toBe('wartet')
  })

  it('wann der Code ausgegeben wurde, folgt aus der Frist DIESER Antwort — nicht aus einer festen Viertelstunde', () => {
    // Derselbe Code, aber der Server nennt 5 Minuten: ausgegeben um 13:27. Um 13:20 gekoppelt war also das ALTE Tablet.
    const kurz = { ...blatt, minuten: 5 }
    expect(blattstand(kurz, geraet({ gekoppeltAm: '2026-12-11T13:20:00.000Z' }), 1_000_000 + MINUTE).art).toBe('wartet')
    expect(blattstand(kurz, geraet({ gekoppeltAm: '2026-12-11T13:28:00.000Z' }), 1_000_000 + MINUTE).art).toBe('verbunden')
    expect(blattstand(kurz, wartend, 1_000_000).satz).toBe('Gilt noch 5 Minuten (bis 14:32 Uhr) — und ein einziges Mal.')
  })

  it('verbunden bleibt verbunden, auch wenn die Frist danach verstreicht', () => {
    expect(blattstand(blatt, geraet({ gekoppeltAm: '2026-12-11T13:20:00.000Z' }), 1_000_000 + 60 * MINUTE).art).toBe('verbunden')
  })

  it('abgelaufen nach 15 Minuten — gezählt ab dem Zeigen, nicht nach der Uhr des Rechners', () => {
    expect(blattstand(blatt, wartend, 1_000_000 + 15 * MINUTE)).toEqual({
      art: 'abgelaufen', satz: 'Der Code ist seit 14:32 Uhr abgelaufen.',
    })
    expect(blattstand(blatt, wartend, 1_000_000 + 15 * MINUTE - 1_000).art).toBe('wartet')
  })

  it('sagt der Server „abgelaufen", gilt das — auch wenn die Rechnung hier noch Zeit sieht', () => {
    expect(blattstand(blatt, geraet({ zustand: 'offen' }), 1_000_000 + MINUTE)).toEqual({
      art: 'abgelaufen', satz: 'Der Code gilt nicht mehr.',
    })
  })

  it('ersetzt: Für dasselbe Gerät gilt inzwischen ein anderer Code', () => {
    const s = blattstand(blatt, geraet({ zustand: 'wartet', codeBis: '2026-12-11T13:40:00.000Z' }), 1_000_000 + MINUTE)
    expect(s.art).toBe('ersetzt')
    expect(s.satz).toBe('Für dieses Gerät wurde inzwischen ein neuer Code geholt. Dieser hier gilt nicht mehr.')
  })

  it('fort: Das Gerät steht nicht mehr in der Liste', () => {
    expect(blattstand(blatt, undefined, 1_000_000 + MINUTE)).toEqual({
      art: 'fort', satz: 'Dieses Gerät wurde inzwischen ausgeschaltet. Der Code gilt nicht mehr.',
    })
  })
})

describe('§385 Wer eine PIN hat', () => {
  it('die Zeile nennt, seit wann jemand eine PIN hat', () => {
    expect(pinzeile({ gesetztAm: '2026-12-03T10:00:00.000Z', pauseBis: null })).toEqual({ seit: 'PIN seit dem 03.12.2026', ruht: null })
  })

  it('und bis wann sie ruht — in der Zeit von Berlin', () => {
    // Ein Tag im Sommer weit voraus: zwei Stunden vor der Weltzeit — und an keinem Tag, an dem dieser Test läuft, vorbei.
    expect(pinzeile({ gesetztAm: '2026-12-03T10:00:00.000Z', pauseBis: '2099-06-11T12:47:00.000Z' }).ruht).toBe('ruht bis 14:47 Uhr')
  })

  it('OB sie ruht, sagt der Server: Die Zeile vergleicht nicht mit der Uhr des Rechners', () => {
    expect(pinzeile.length).toBe(1)
    // Eine Pause, die nach der Uhr dieses Rechners längst vorbei wäre — der Server hat sie geschickt, also steht sie da.
    expect(pinzeile({ gesetztAm: null, pauseBis: '2001-01-01T11:00:00.000Z' })).toEqual({ seit: 'hat eine PIN', ruht: 'ruht bis 12:00 Uhr' })
  })
})

describe('§385 Die eigene PIN vor dem Abschicken', () => {
  it('zweimal dasselbe, und es gilt', () => {
    expect(pinEingabe('2580', '2580')).toEqual({ ok: true, pin: '2580' })
    expect(pinEingabe('258036', '258036')).toEqual({ ok: true, pin: '258036' })
  })

  it('nichts getippt: ein eigener Satz', () => {
    expect(PIN_LEER).toBe('Bitte tipp eine PIN ein.')
    expect(pinEingabe('', '')).toEqual({ ok: false, fehler: 'Bitte tipp eine PIN ein.' })
    expect(pinEingabe('', '2580')).toEqual({ ok: false, fehler: 'Bitte tipp eine PIN ein.' })
  })

  it('zwei verschiedene Eingaben gehen nicht hinaus', () => {
    expect(PIN_UNGLEICH).toBe('Die beiden Eingaben sind nicht gleich. Bitte tipp die PIN noch einmal.')
    expect(pinEingabe('2580', '2581')).toEqual({ ok: false, fehler: PIN_UNGLEICH })
    expect(pinEingabe('2580', '')).toEqual({ ok: false, fehler: PIN_UNGLEICH })
    expect(pinEingabe('2580', '25800')).toEqual({ ok: false, fehler: PIN_UNGLEICH })
  })

  it('die Regeln des Servers zuerst: Wer „1111" zweimal richtig tippt, liest, WARUM es nicht geht', () => {
    expect(pinEingabe('1111', '1111')).toEqual({ ok: false, fehler: 'Lauter gleiche Ziffern sind zu leicht zu erraten. Bitte wähl eine andere PIN.' })
    expect(pinEingabe('1234', '1234')).toEqual({ ok: false, fehler: 'Eine Zahlenreihe wie 1234 ist zu leicht zu erraten. Bitte wähl eine andere PIN.' })
    expect(pinEingabe('12ab', '12ab')).toEqual({ ok: false, fehler: 'Die PIN besteht nur aus Ziffern.' })
    expect(pinEingabe('2580369', '2580369')).toEqual({ ok: false, fehler: 'Die PIN hat 4 bis 6 Ziffern.' })
  })

  it('auch vor „nicht gleich": Eine zu kurze PIN mit Vertipper nennt die Länge', () => {
    expect(pinEingabe('258', '259')).toEqual({ ok: false, fehler: 'Die PIN hat 4 bis 6 Ziffern.' })
  })

  it('nichts wird zurechtgeschnitten — geprüft wird, was getippt wurde', () => {
    expect(pinEingabe(' 2580', ' 2580')).toEqual({ ok: false, fehler: 'Die PIN besteht nur aus Ziffern.' })
  })
})

describe('§385 Die Karte für die eigene PIN', () => {
  const stand = { moeglich: true, gesetzt: false, gesetztAm: null, pauseBis: null, geraetImHaus: true }

  it('bei der Fachkraft steht sie nur, wo im Haus ein Gerät steht', () => {
    expect(pinkarte(stand).zeigen).toBe(true)
    expect(pinkarte({ ...stand, geraetImHaus: false }).zeigen).toBe(false)
  })

  it('oder wo schon eine PIN da ist — die soll man auch löschen können, wenn das letzte Tablet fort ist', () => {
    expect(pinkarte({ ...stand, geraetImHaus: false, gesetzt: true, gesetztAm: '2026-12-03T10:00:00.000Z' }).zeigen).toBe(true)
  })

  it('ein Zugang ohne Person sieht sie nicht — außer auf der Seite der Leitung, und dort steht, warum es nicht geht', () => {
    const ohne = { ...stand, moeglich: false }
    expect(pinkarte(ohne).zeigen).toBe(false)
    const k = pinkarte(ohne, true)
    expect(k.zeigen).toBe(true)
    expect(k.satz).toBe('Dieser Zugang gehört zu keiner Person im Team. Eine PIN gehört immer zu einer Person — am Gruppengerät steht ihr Name an allem, was sie bucht.')
  })

  it('auf der Seite der Leitung steht sie immer', () => {
    expect(pinkarte({ ...stand, geraetImHaus: false }, true).zeigen).toBe(true)
  })

  it('ohne PIN: was fehlt', () => {
    expect(pinkarte(stand).satz).toBe('Du hast noch keine PIN. Ohne PIN kannst du das Tablet im Gruppenraum nicht entsperren.')
    expect(pinkarte(stand).ruht).toBeNull()
  })

  it('mit PIN: seit wann — und dass niemand sie sehen kann', () => {
    expect(pinkarte({ ...stand, gesetzt: true, gesetztAm: '2026-12-03T23:30:00.000Z' }).satz)
      .toBe('Du hast eine PIN (festgelegt am 04.12.2026). Sehen kann sie niemand, auch du nicht — wer sie vergessen hat, legt eine neue fest.')
  })

  it('ruht sie, steht da bis wann, warum, und was sofort hilft', () => {
    expect(pinkarte({ ...stand, gesetzt: true, gesetztAm: '2026-12-03T10:00:00.000Z', pauseBis: '2099-06-11T12:47:00.000Z' }).ruht)
      .toBe('Deine PIN ruht bis 14:47 Uhr — am Tablet wurde sie zu oft falsch eingegeben. Eine neue PIN gilt sofort.')
  })

  it('OB sie ruht, sagt der Server: Auch die Karte vergleicht nicht mit der Uhr des Rechners', () => {
    expect(pinkarte.length).toBe(1)   // der Stand — `immer` hat einen Vorgabewert und zählt nicht
    expect(pinkarte({ ...stand, gesetzt: true, gesetztAm: null, pauseBis: '2001-01-01T11:00:00.000Z' }).ruht)
      .toBe('Deine PIN ruht bis 12:00 Uhr — am Tablet wurde sie zu oft falsch eingegeben. Eine neue PIN gilt sofort.')
  })
})

describe('§385 Das Verzeichnis der Kinderdaten nennt das Gerät', () => {
  it('beim Zugriffsprotokoll steht, dass auch das Gruppengerät festgehalten wird', () => {
    // Der Satz steht ausgeschrieben: So steht er in der Auskunft für die Eltern und auf dem Blatt der Leitung.
    // Seit §382 hält eine Zeile des Protokolls fest, an welchem Gerät etwas geöffnet wurde; das Verzeichnis
    // sagte es bis §385 nicht — und der neue Halbsatz stand zuerst da, ohne dass ein Test ihn hielt.
    expect(KINDER_DATENARTEN.find(a => a.id === 'zugriffe')?.beschreibung)
      .toBe('Wer aus der Einrichtung wann die Daten Ihres Kindes geöffnet hat — und an welchem Gruppengerät, wenn es an einem geschah.')
  })
})

describe('§385 Uhrzeit und Datum sind die von Berlin — wo auch immer der Rechner steht', () => {
  /*
   * Die übrigen Tests dieser Datei schreiben Berliner Zeiten aus. Ob sie eine
   * Formatierung OHNE Zeitzone bemerken, hängt aber am Rechner: In Weltzeit
   * (so läuft die Prüfung beim Einchecken) ja, auf einem Rechner in Berlin
   * nein — dort ist die Zeit des Rechners ja die von Berlin. Erste Fassung
   * der Gegenproben: zwei „Zeit des Rechners statt Berlin" blieben unentdeckt,
   * weil der Läufer der Gegenproben selbst auf Berliner Zeit steht. Deshalb
   * stellen diese beiden Tests die Zeitzone selbst um — auf drei, die nicht
   * Berlin sind.
   *
   * Der Abschnitt steht NACH den Tests der einzelnen Sätze. Zuerst stand er
   * davor, und die Gegenprobe „die Zeile nennt nicht, seit wann" wurde hier
   * gefunden statt bei dem Test, der so heißt: Fehlt ein Satz ganz, wird auch
   * sein Datum falsch. Von zwei Tests mit demselben Fall steht der engere
   * vorn.
   */
  const woanders = (tun: (zone: string) => void) => {
    const vorher = process.env.TZ
    try {
      for (const zone of ['UTC', 'America/Los_Angeles', 'Asia/Tokyo']) { process.env.TZ = zone; tun(zone) }
    } finally {
      if (vorher === undefined) delete process.env.TZ
      else process.env.TZ = vorher
    }
  }

  it('die Uhrzeit: 06:42 Weltzeit ist im Dezember 07:42 Uhr und im Juli 08:42 Uhr', () => {
    // Nur Sätze OHNE Datum: Was hier rot wird, ist die Uhrzeit.
    woanders(zone => {
      expect(codefrist('2026-12-11T06:42:00.000Z', new Date('2026-12-11T06:40:00.000Z')).satz, zone)
        .toBe('Gilt noch 2 Minuten (bis 07:42 Uhr) — und ein einziges Mal.')
      expect(codefrist('2026-07-01T06:42:00.000Z', new Date('2026-07-01T06:40:00.000Z')).satz, zone)
        .toBe('Gilt noch 2 Minuten (bis 08:42 Uhr) — und ein einziges Mal.')
    })
  })

  it('das Datum: eine halbe Stunde vor Mitternacht Weltzeit ist in Berlin schon der nächste Tag', () => {
    // Nur Sätze OHNE Uhrzeit.
    woanders(zone => {
      expect(geraetestand(geraet({ gekoppeltAm: '2026-12-09T23:30:00.000Z' })).satz, zone)
        .toBe('Verbunden seit dem 10.12.2026. Seitdem hat es noch niemand entsperrt.')
      expect(pinzeile({ gesetztAm: '2026-07-01T22:30:00.000Z', pauseBis: null }).seit, zone).toBe('PIN seit dem 02.07.2026')
    })
  })
})

describe('§385 WÄCHTER: Die Karte der Leitung — eine Auskunft gilt nur, wenn seit ihrer Frage nichts Neueres begann', () => {
  const q = ohneKommentare(lies('src/components/kita/KitaGruppengeraete.tsx'))

  it('die Liste: Jede Frage bekommt eine Nummer, und eine überholte Antwort wird verworfen, BEVOR sie etwas setzt', () => {
    const laden = eng(stueck(q, 'const laden = useCallback(', 'const abgebaut = useCallback('))
    expect(laden).toContain("const nummer = ++folge.current const r = await anfrage('/api/kita/geraete', 'GET') if (nummer !== folge.current) return if (r.ok)")
    expect(laden.indexOf('if (nummer !== folge.current) return')).toBeLessThan(laden.indexOf('setD('))
    expect(laden.indexOf('if (nummer !== folge.current) return')).toBeLessThan(laden.indexOf('setFehler('))
  })

  it('beim Laden gilt EINE Auskunft: Der Aufbau, den es nicht mehr gibt, zählt weiter', () => {
    const t = eng(stueck(q, 'const abgebaut = useCallback(', "document.addEventListener('visibilitychange'"))
    expect(t).toContain('const abgebaut = useCallback(() => { folge.current++ }, []) useEffect(() => { void laden() return abgebaut }, [laden, abgebaut])')
  })

  it('eine Handlung zählt zweimal weiter — bevor sie fragt und wenn die Antwort da ist', () => {
    const h = eng(stueck(q, 'const handlung = async (', 'const zeigeCode = ('))
    expect(h).toContain('beschaeftigt.current = true; setLaeuft(true); folge.current++ const r = await anfrage(pfad, methode, daten) folge.current++; beschaeftigt.current = false; setLaeuft(false) return r')
  })

  it('eine Handlung nach der anderen: Läuft schon eine, geht keine zweite hinaus', () => {
    const h = eng(stueck(q, 'const handlung = async (', 'const zeigeCode = ('))
    expect(h).toContain('=> { if (beschaeftigt.current) return null beschaeftigt.current = true;')
    expect(h.indexOf('if (beschaeftigt.current) return null')).toBeLessThan(h.indexOf('await anfrage('))
  })

  it('jeder Weg, der etwas ändert, geht durch `handlung` — nur die Liste holt `anfrage` selbst', () => {
    expect(q.split('await anfrage(').length - 1).toBe(2)   // in `laden` und in `handlung`
    expect(q.split('await handlung(').length - 1).toBe(4)  // anlegen, neuer Code, ausschalten, PIN entziehen
    expect(q).not.toMatch(/(^|[^.\w])fetch\([^)]*\)\s*\.then/)
    expect(q.split('fetch(').length - 1).toBe(1)           // in `anfrage`
  })

  it('der Code aus einer Antwort kommt zusammen mit dem Stand des Geräts aus DERSELBEN Antwort in die Seite', () => {
    const z = eng(stueck(q, 'const zeigeCode = (', 'const anlegen = async'))
    expect(z).toContain('const g = r.body.geraet as Geraet setD(alt => alt && {')
    expect(z).toContain('alt.geraete.map(x => x.id === g.id ? g : x)')
    expect(z.indexOf('setD(')).toBeLessThan(z.indexOf('setBlatt('))
    expect(z).toContain('bis: g.codeBis')
  })

  it('unter einem offenen Code wird nur nachgesehen, solange gewartet wird', () => {
    const t = eng(stueck(q, "const wartet = stand?.art === 'wartet'", 'if (!d) {'))
    expect(t).toContain('useEffect(() => { if (!wartet) return const uhr = setInterval(() => setJetzt(Date.now()), 1_000)')
    expect(t).toContain('return () => { clearInterval(uhr); clearInterval(nachsehen) } }, [wartet, laden])')
  })
})

describe('§385 WÄCHTER: Die Karte der Leitung — abgeschickt wird, was im Formular steht', () => {
  const q = ohneKommentare(lies('src/components/kita/KitaGruppengeraete.tsx'))

  it('Haus und Gruppe: Das Auswahlfeld zeigt denselben Wert, der hinausgeht', () => {
    expect(q).toContain('<select value={hier} ')
    expect(q).toContain('<select value={gewaehlt} ')
    expect(eng(q)).toContain("await handlung('/api/kita/geraete', 'POST', { unitId: gewaehlt, bezeichnung: geraetename(name, gruppenname) })")
    expect(q).not.toMatch(/unitId: gruppe\b/)
  })

  it('der Name: Das Feld zeigt den Vorschlag, der leer gelassen auch abgeschickt wird', () => {
    expect(q).toContain('placeholder={geraetevorschlag(gruppenname)}')
  })
})

describe('§385 WÄCHTER: Code und PIN bleiben, wo sie hingehören', () => {
  const leitung = ohneKommentare(lies('src/components/kita/KitaGruppengeraete.tsx'))
  const karte = ohneKommentare(lies('src/components/kita/KitaPinKarte.tsx'))

  it('keine der beiden Karten legt etwas im Browser ab oder schreibt in die Konsole', () => {
    for (const q of [leitung, karte]) {
      expect(q).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie|console\./)
    }
  })

  it('die PIN-Felder sind keine Passwortfelder — sonst böte der Browser an, das Passwort der Seite durch die PIN zu ersetzen', () => {
    expect(karte).not.toMatch(/type="password"/)
    expect(karte.split('type="text" inputMode="numeric"').length - 1).toBe(2)
    // … und der Browser merkt sich nicht, was getippt wurde: Sonst schlüge er die PIN beim nächsten Mal vor.
    expect(karte.split('autoComplete="off"').length - 1).toBe(3)   // beide Felder und das Formular
    expect(karte).toContain('[-webkit-text-security:disc]')
  })

  it('nach dem Festlegen sind beide Felder leer — auf der Seite steht keine PIN mehr', () => {
    const f = eng(stueck(karte, 'const festlegen = async', 'const loeschen = async'))
    expect(f).toContain("setPin(''); setWdh('')")
    expect(f.indexOf("if (!r.ok) {")).toBeLessThan(f.indexOf("setPin('')"))
  })

  it('hinaus geht nur, was `pinEingabe` durchgelassen hat', () => {
    const f = eng(stueck(karte, 'const festlegen = async', 'const loeschen = async'))
    expect(f).toContain("const p = pinEingabe(pin, wdh) if (!p.ok) { setMeldung(p.fehler); return }")
    expect(f).toContain("await schreiben('PUT', { pin: p.pin })")
    expect(f.indexOf('if (!p.ok)')).toBeLessThan(f.indexOf('await schreiben('))
  })
})

describe('§385 WÄCHTER: Die Karte für die eigene PIN — eine Auskunft gilt nur, wenn seit ihrer Frage nichts Neueres begann', () => {
  const q = ohneKommentare(lies('src/components/kita/KitaPinKarte.tsx'))

  it('eine überholte Auskunft über die PIN wird verworfen, bevor sie etwas setzt', () => {
    const l = eng(stueck(q, 'const lesen = useCallback(', 'const abgebaut = useCallback('))
    expect(l).toContain("const nummer = ++folge.current const r = await anfrage('GET') if (nummer !== folge.current) return if (r.ok)")
    expect(l.indexOf('if (nummer !== folge.current) return')).toBeLessThan(l.indexOf('setStand('))
  })

  it('auch die Antwort an einen Aufbau der Karte, den es nicht mehr gibt, zählt nicht', () => {
    const t = eng(stueck(q, 'const abgebaut = useCallback(', 'if (!stand) {'))
    expect(t).toContain('const abgebaut = useCallback(() => { folge.current++ }, []) useEffect(() => { void lesen() return abgebaut }, [')
  })

  it('entzieht die Leitung nebenan eine PIN — vielleicht die eigene —, liest die Karte neu', () => {
    const t = eng(stueck(q, 'const abgebaut = useCallback(', 'if (!stand) {'))
    expect(t).toContain('}, [lesen, abgebaut, anstoss])')
    const leitung = ohneKommentare(lies('src/components/kita/KitaGruppengeraete.tsx'))
    expect(leitung).toContain('<KitaPinKarte immer anstoss={anstoss} ')
    expect(eng(stueck(leitung, 'const pinEntziehen = async', 'const mitPins ='))).toContain('setAnstoss(n => n + 1)')
  })

  it('Festlegen und Löschen zählen zweimal weiter — davor und danach', () => {
    const s = eng(stueck(q, 'const schreiben = async (', 'const festlegen = async'))
    expect(s).toContain('beschaeftigt.current = true; setLaeuft(true); folge.current++ const r = await anfrage(methode, daten) folge.current++; beschaeftigt.current = false; setLaeuft(false) return r')
  })

  it('Festlegen und Löschen nacheinander: Läuft schon eines, geht kein zweites hinaus — auch nicht mit der Eingabetaste', () => {
    const s = eng(stueck(q, 'const schreiben = async (', 'const festlegen = async'))
    expect(s).toContain('=> { if (beschaeftigt.current) return null beschaeftigt.current = true;')
    expect(s.indexOf('if (beschaeftigt.current) return null')).toBeLessThan(s.indexOf('await anfrage('))
    expect(q.split('await anfrage(').length - 1).toBe(2)     // in `lesen` und in `schreiben`
    expect(q.split('await schreiben(').length - 1).toBe(2)   // festlegen und löschen
    expect(q.split('fetch(').length - 1).toBe(1)             // in `anfrage`
  })
})
