import { describe, it, expect } from 'vitest'
import {
  zuschlagSteuerfrei, FREI_NACHT, FREI_SONNTAG, FREI_FEIERTAG,
  GRUNDLOHN_GRENZE_STEUER, GRUNDLOHN_GRENZE_SV,
} from '../zuschlag-steuerfrei'

/**
 * §275 Die Steuerfreiheit der Zuschläge, geprüft an der Vorschrift.
 *
 * Diese Rechnung war bisher nur mittelbar geprüft — über ganze Abrechnungen,
 * in denen sie eine Zwischenzahl war. Wer dort einen Fehler einbaut, sieht
 * im Ergebnis ein um ein paar Euro verschobenes Netto und hält es für die
 * Steuertabelle. Seit sie ein eigenes Modul ist, wird sie einzeln geprüft.
 */

const LEER = {
  grundlohn: 0,
  nachtBetrag: 0, nachtStunden: 0,
  sonntagBetrag: 0, sonntagStunden: 0,
  feiertagBetrag: 0, feiertagStunden: 0,
}

describe('§275 zuschlagSteuerfrei — die Höchstsätze', () => {
  it('stellt den Nachtzuschlag bis 25 % des Grundlohns frei', () => {
    // 20 €/h, 10 Nachtstunden → Höchstbetrag 20 × 10 × 0,25 = 50 €
    const r = zuschlagSteuerfrei({
      ...LEER, grundlohn: 20, nachtBetrag: 50, nachtStunden: 10,
    })
    expect(r.steuerfrei).toBe(50)
  })

  it('und was darüber gezahlt wird, bleibt steuerpflichtig', () => {
    // Derselbe Fall, aber es werden 80 € gezahlt. Frei bleiben trotzdem 50.
    const r = zuschlagSteuerfrei({
      ...LEER, grundlohn: 20, nachtBetrag: 80, nachtStunden: 10,
    })
    expect(r.steuerfrei).toBe(50)
  })

  it('zahlt jemand WENIGER als erlaubt, ist nur das Gezahlte frei', () => {
    /*
     * Die Gegenprobe zu „nimm immer den Höchstsatz": Freigestellt wird der
     * tatsächlich gezahlte Zuschlag, nicht der mögliche. Wer hier den
     * Höchstsatz einsetzt, stellt Geld frei, das nie geflossen ist.
     */
    const r = zuschlagSteuerfrei({
      ...LEER, grundlohn: 20, nachtBetrag: 12, nachtStunden: 10,
    })
    expect(r.steuerfrei).toBe(12)
  })

  it('Sonntag 50 %, Feiertag 125 %', () => {
    const sonntag = zuschlagSteuerfrei({
      ...LEER, grundlohn: 20, sonntagBetrag: 999, sonntagStunden: 8,
    })
    expect(sonntag.steuerfrei).toBe(20 * 8 * FREI_SONNTAG)

    const feiertag = zuschlagSteuerfrei({
      ...LEER, grundlohn: 20, feiertagBetrag: 999, feiertagStunden: 8,
    })
    expect(feiertag.steuerfrei).toBe(20 * 8 * FREI_FEIERTAG)
  })

  it('die Sätze sind die des Gesetzes', () => {
    expect(FREI_NACHT).toBe(0.25)
    expect(FREI_SONNTAG).toBe(0.5)
    expect(FREI_FEIERTAG).toBe(1.25)
  })
})

describe('§275 Die beiden Grundlohngrenzen greifen getrennt', () => {
  /*
   * Der Fall, auf den es ankommt und den eine einzige Zahl nicht abbilden
   * kann: Bei 40 €/h Grundlohn ist der Zuschlag voll STEUERfrei (Grenze 50),
   * aber nur bis 25 €/h BEITRAGSfrei. Wer beide Grenzen gleichsetzt, rechnet
   * entweder zu viel Steuer oder zu wenig Beitrag — und beides fällt erst
   * bei einer Prüfung auf, Jahre später.
   */
  it('über 25 €/h ist mehr steuerfrei als beitragsfrei', () => {
    const r = zuschlagSteuerfrei({
      ...LEER, grundlohn: 40, nachtBetrag: 500, nachtStunden: 20,
    })
    expect(r.steuerfrei).toBe(40 * 20 * 0.25)        // 200
    expect(r.svfrei).toBe(GRUNDLOHN_GRENZE_SV * 20 * 0.25)  // 125
    expect(r.svfrei).toBeLessThan(r.steuerfrei)
  })

  it('unter 25 €/h sind beide gleich', () => {
    const r = zuschlagSteuerfrei({
      ...LEER, grundlohn: 18, nachtBetrag: 500, nachtStunden: 20,
    })
    expect(r.svfrei).toBe(r.steuerfrei)
  })

  it('über 50 €/h wird bei 50 gedeckelt', () => {
    const r = zuschlagSteuerfrei({
      ...LEER, grundlohn: 90, nachtBetrag: 9999, nachtStunden: 10,
    })
    expect(r.steuerfrei).toBe(GRUNDLOHN_GRENZE_STEUER * 10 * 0.25)  // 125
  })
})

describe('§275 Was NICHT freigestellt wird', () => {
  /*
   * Für Samstagszuschläge gibt es keine Vorschrift. Das Modul kennt sie
   * deshalb gar nicht — diese Prüfung hält fest, dass das Absicht ist und
   * nicht eine vergessene Zeile.
   */
  it('Samstagszuschläge kommen gar nicht vor', () => {
    const lage = { ...LEER, grundlohn: 20 }
    expect(Object.keys(lage)).not.toContain('samstagBetrag')
    expect(zuschlagSteuerfrei(lage).steuerfrei).toBe(0)
  })

  it('ohne Grundlohn wird nichts freigestellt — und es wird gesagt, warum', () => {
    const r = zuschlagSteuerfrei({
      ...LEER, grundlohn: 0, nachtBetrag: 80, nachtStunden: 10,
    })
    expect(r.steuerfrei).toBe(0)
    expect(r.svfrei).toBe(0)
    expect(r.hinweis).toMatch(/§3b/)
  })

  it('ohne Grundlohn UND ohne Zuschlag gibt es auch nichts zu erklären', () => {
    expect(zuschlagSteuerfrei(LEER).hinweis).toBeUndefined()
  })

  it('ein negativer Grundlohn wird wie keiner behandelt', () => {
    const r = zuschlagSteuerfrei({
      ...LEER, grundlohn: -5, nachtBetrag: 80, nachtStunden: 10,
    })
    expect(r.steuerfrei).toBe(0)
  })

  it('Zuschlag ohne Stunden stellt nichts frei', () => {
    /*
     * Die Grenze ist ein Produkt aus Stunden. Ohne Stunden ist sie null —
     * ein Betrag, der ohne zugehörige Stunden dasteht, ist entweder falsch
     * erfasst oder kein §3b-Zuschlag. In beiden Fällen wäre Freistellen die
     * teurere Antwort.
     */
    const r = zuschlagSteuerfrei({
      ...LEER, grundlohn: 20, nachtBetrag: 80, nachtStunden: 0,
    })
    expect(r.steuerfrei).toBe(0)
  })
})

describe('§276 Je Art getrennt', () => {
  /*
   * Der Grund, warum die Summe nicht reicht: Zwei Monate mit demselben
   * steuerpflichtigen Gesamtbetrag, der einmal aus der Nacht und einmal vom
   * Feiertag stammt. Das Lohnprogramm bucht sie auf verschiedene Lohnarten —
   * aus der Summe allein ist nicht zu sagen, auf welche.
   */
  it('unterscheidet, woher der steuerpflichtige Teil kommt', () => {
    const ausNacht = zuschlagSteuerfrei({
      ...LEER, grundlohn: 20, nachtBetrag: 100, nachtStunden: 10,   // frei 50, pflichtig 50
    })
    const ausFeiertag = zuschlagSteuerfrei({
      ...LEER, grundlohn: 20, feiertagBetrag: 150, feiertagStunden: 4, // frei 100, pflichtig 50
    })

    const pflichtig = (r: ReturnType<typeof zuschlagSteuerfrei>) =>
      r.jeArt.nacht.pflichtig + r.jeArt.sonntag.pflichtig + r.jeArt.feiertag.pflichtig
    expect(pflichtig(ausNacht)).toBe(pflichtig(ausFeiertag))   // dieselbe Summe …

    expect(ausNacht.jeArt.nacht.pflichtig).toBe(50)            // … verschiedene Herkunft
    expect(ausNacht.jeArt.feiertag.pflichtig).toBe(0)
    expect(ausFeiertag.jeArt.feiertag.pflichtig).toBe(50)
    expect(ausFeiertag.jeArt.nacht.pflichtig).toBe(0)
  })

  it('frei und pflichtig ergeben je Art den gezahlten Betrag', () => {
    const r = zuschlagSteuerfrei({
      grundlohn: 19.5,
      nachtBetrag: 77.77, nachtStunden: 11,
      sonntagBetrag: 123.45, sonntagStunden: 9,
      feiertagBetrag: 55.55, feiertagStunden: 2,
    })
    expect(r.jeArt.nacht.frei + r.jeArt.nacht.pflichtig).toBeCloseTo(77.77, 2)
    expect(r.jeArt.sonntag.frei + r.jeArt.sonntag.pflichtig).toBeCloseTo(123.45, 2)
    expect(r.jeArt.feiertag.frei + r.jeArt.feiertag.pflichtig).toBeCloseTo(55.55, 2)
  })

  it('und die Teile summieren sich zum Gesamtwert', () => {
    const r = zuschlagSteuerfrei({
      grundlohn: 20,
      nachtBetrag: 100, nachtStunden: 10,
      sonntagBetrag: 50, sonntagStunden: 8,
      feiertagBetrag: 150, feiertagStunden: 4,
    })
    const summeFrei = r.jeArt.nacht.frei + r.jeArt.sonntag.frei + r.jeArt.feiertag.frei
    expect(summeFrei).toBeCloseTo(r.steuerfrei, 2)
  })

  it('ohne Grundlohn ist je Art alles steuerpflichtig', () => {
    const r = zuschlagSteuerfrei({
      ...LEER, grundlohn: 0,
      nachtBetrag: 40, nachtStunden: 5,
      feiertagBetrag: 60, feiertagStunden: 2,
    })
    expect(r.jeArt.nacht).toEqual({ frei: 0, pflichtig: 40 })
    expect(r.jeArt.feiertag).toEqual({ frei: 0, pflichtig: 60 })
    expect(r.jeArt.sonntag).toEqual({ frei: 0, pflichtig: 0 })
  })

  it('ein Betrag ohne Stunden bleibt steuerpflichtig — und verschwindet nicht', () => {
    /*
     * Die Gegenprobe zum Überspringen: Vorher wurde ein Posten ohne Stunden
     * einfach übergangen. In der Summe fiel das nicht auf (steuerfrei blieb
     * 0, richtig) — je Art wäre der Betrag aber spurlos weg gewesen, und das
     * Lohnbüro hätte ihn nie gebucht.
     */
    const r = zuschlagSteuerfrei({
      ...LEER, grundlohn: 20, nachtBetrag: 80, nachtStunden: 0,
    })
    expect(r.steuerfrei).toBe(0)
    expect(r.jeArt.nacht.pflichtig).toBe(80)
  })
})

describe('§275 Mehrere Arten zugleich', () => {
  it('werden einzeln begrenzt und dann addiert', () => {
    /*
     * Nicht ein gemeinsamer Topf: Jede Art hat ihren eigenen Höchstsatz.
     * Wer die Beträge zusammenwirft und einmal begrenzt, verschiebt Geld
     * zwischen Nacht und Feiertag — und bekommt bei genau derselben Arbeit
     * ein anderes Ergebnis.
     */
    const r = zuschlagSteuerfrei({
      grundlohn: 20,
      nachtBetrag: 999, nachtStunden: 10,       // frei: 20×10×0,25 = 50
      sonntagBetrag: 999, sonntagStunden: 8,    // frei: 20×8×0,50  = 80
      feiertagBetrag: 999, feiertagStunden: 4,  // frei: 20×4×1,25  = 100
    })
    expect(r.steuerfrei).toBe(230)
  })

  it('und auf zwei Stellen gerundet', () => {
    const r = zuschlagSteuerfrei({
      ...LEER, grundlohn: 17.37, nachtBetrag: 999, nachtStunden: 7,
    })
    expect(r.steuerfrei).toBe(30.40)   // 17,37 × 7 × 0,25 = 30,3975
  })
})

/*
 * §329 Der halbe Cent in der Aufteilung.
 *
 * Bis hierher prüfte EIN Fall, dass „frei" und „pflichtig" zusammen den gezahlten Betrag ergeben — und der ging
 * mit der alten Rundung nur deshalb auf, weil sie die eine Hälfte zufällig auf- und die andere abrundete. Als die
 * Rundung richtig wurde, schlug genau dieser Test an: Beide Hälften lagen auf einem halben Cent, beide wurden
 * aufgerundet, die Summe war einen Cent zu hoch.
 */
describe('§329 frei und pflichtig ergeben den gezahlten Betrag — auch am halben Cent', () => {
  const cent = (betrag: number) => Math.round(betrag * 100)

  it('die Grenze liegt auf einem halben Cent: 19,50 € × 11 Stunden × 25 % = 53,625 €', () => {
    const r = zuschlagSteuerfrei({ ...LEER, grundlohn: 19.5, nachtBetrag: 77.77, nachtStunden: 11 })
    expect(r.jeArt.nacht.frei).toBe(53.63)
    expect(r.jeArt.nacht.pflichtig).toBe(24.14)
    expect(cent(r.jeArt.nacht.frei) + cent(r.jeArt.nacht.pflichtig)).toBe(7777)
    expect(r.steuerfrei).toBe(53.63)
  })

  it('für jeden Grundlohn, jede Stundenzahl und jeden gezahlten Betrag: die beiden Teile sind zusammen der Betrag — auf den Cent', () => {
    let geprueft = 0, anDerGrenzeHalb = 0
    for (const grundlohn of [12.5, 13.41, 17.37, 19.5, 20, 21.98, 22.6, 24.99, 25, 31.5]) {
      for (let viertel = 1; viertel <= 160; viertel++) {
        const stunden = viertel / 4
        for (const gezahlt of [0.01, 5, 12.34, 53.63, 77.77, 123.45, 999]) {
          const r = zuschlagSteuerfrei({ ...LEER, grundlohn, nachtBetrag: gezahlt, nachtStunden: stunden })
          if (cent(r.jeArt.nacht.frei) + cent(r.jeArt.nacht.pflichtig) !== cent(gezahlt)) {
            throw new Error(`${grundlohn} €/h, ${stunden} h, gezahlt ${gezahlt}: frei ${r.jeArt.nacht.frei} + pflichtig ${r.jeArt.nacht.pflichtig}`)
          }
          if (r.jeArt.nacht.frei < 0 || r.jeArt.nacht.pflichtig < 0) throw new Error('negativer Teil')
          geprueft++
        }
        // Die Grenze in Zehntausendstel Euro: Grundlohn (Cent) × Viertelstunden × 25 % ÷ 4 = Cent × Viertel × 6,25.
        if ((Math.round(Math.min(grundlohn, 50) * 100) * viertel * 625) % 10000 === 5000) anDerGrenzeHalb++
      }
    }
    expect(geprueft).toBe(10 * 160 * 7)
    // Unter den Fällen sind genug, deren Grenze GENAU auf einem halben Cent liegt — sonst prüfte der Test die Stelle nicht.
    expect(anDerGrenzeHalb).toBeGreaterThan(50)
  })

  it('die Summe „steuerfrei" ist die Summe der drei Zeilen, die dastehen — nicht einen Cent daneben', () => {
    for (const grundlohn of [13.41, 17.37, 19.5, 21.98, 22.6]) {
      for (const stunden of [0.25, 0.75, 1.5, 7, 11, 13.25, 40.75]) {
        const r = zuschlagSteuerfrei({
          grundlohn,
          nachtBetrag: 999, nachtStunden: stunden,
          sonntagBetrag: 999, sonntagStunden: stunden + 0.25,
          feiertagBetrag: 999, feiertagStunden: stunden + 0.5,
        })
        expect(cent(r.steuerfrei), `${grundlohn} €/h, ${stunden} h`).toBe(cent(r.jeArt.nacht.frei) + cent(r.jeArt.sonntag.frei) + cent(r.jeArt.feiertag.frei))
      }
    }
  })

  it('GEGENPROBE: Beide Hälften für sich kaufmännisch gerundet — das ergäbe an der Grenze 53,625 € einen Cent zu viel', () => {
    const grenze = 19.5 * 11 * 0.25
    const beideGerundet = Math.round(grenze * 100 + 1e-7) + Math.round((77.77 - grenze) * 100 + 1e-7)
    expect(beideGerundet).toBe(7778)
  })
})
