import { describe, it, expect } from 'vitest'
import { DATENARTEN, datenart } from '../dsgvo-katalog'
import {
  PRUEFUNGEN, pruefungZu, offeneFragen, befunde, ungeprueft, SICHERHEIT_TEXT,
  KINDER_PRUEFUNGEN, kinderUngeprueft, pruefungenFuer,
} from '../dsgvo-fristenpruefung'
import { KINDER_DATENARTEN } from '../kita/loeschkonzept'

/**
 * §154 Diese Tests halten die Prüfung an den Katalog. Eine neue Datenart ohne
 * geprüfte Frist ist genau der Fall, der bei einer Aufsichtsprüfung auffällt:
 * Man hat ein Löschkonzept, aber für eine Tabelle weiß niemand, woher die Zahl
 * kommt.
 */

describe('Jede Datenart ist geprüft', () => {
  it('lässt keine ungeprüft', () => {
    expect(ungeprueft(),
      'Diese Datenarten stehen im Katalog, wurden aber nie gegen ihre\n'
      + 'Vorschrift geprüft. Eine Frist ohne Herleitung ist geraten:\n  '
      + ungeprueft().join('\n  '),
    ).toEqual([])
  })

  it('prüft nichts, was es nicht gibt', () => {
    const erfunden = PRUEFUNGEN
      .filter(p => !datenart(p.id))
      .map(p => p.id)
    expect(erfunden).toEqual([])
  })

  it('hat zu jeder Datenart genau eine Prüfung', () => {
    const ids = PRUEFUNGEN.map(p => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.length).toBe(DATENARTEN.length)
  })
})

describe('Jede Prüfung sagt etwas', () => {
  it('leitet die Frist in Sätzen her', () => {
    for (const p of PRUEFUNGEN) {
      expect(p.herleitung.length, `${p.id}: zu knapp`).toBeGreaterThan(80)
    }
  })

  it('nennt in der Herleitung eine Fundstelle', () => {
    for (const p of PRUEFUNGEN) {
      expect(p.herleitung, `${p.id}: keine Vorschrift genannt`)
        .toMatch(/§|Art\.|Erwägungsgrund/)
    }
  })

  it('stellt zu jedem „klaeren" auch wirklich eine Frage', () => {
    for (const p of PRUEFUNGEN.filter(x => x.sicherheit === 'klaeren')) {
      expect(p.frage, `${p.id}: als zu klären markiert, aber ohne Frage`)
        .toBeTruthy()
      expect(p.frage!.length).toBeGreaterThan(50)
      // Eine Frage, die man so stellen kann — also mit Adressat.
      expect(p.frage!, `${p.id}: ohne Adressat`)
        .toMatch(/Steuerberater|Datenschutzbeauftragten|Anwalt/)
    }
  })

  it('kennt nur die drei vereinbarten Stufen', () => {
    for (const p of PRUEFUNGEN) {
      expect(SICHERHEIT_TEXT[p.sicherheit], `${p.id}`).toBeTruthy()
    }
  })

  it('findet eine Prüfung über ihre Kennung', () => {
    expect(pruefungZu('lohnkonto')?.sicherheit).toBe('klaeren')
    expect(pruefungZu('gibt-es-nicht')).toBeUndefined()
  })
})

describe('Was die Prüfung gefunden hat', () => {
  it('hat offene Fragen — eine Prüfung ganz ohne wäre verdächtig', () => {
    expect(offeneFragen().length).toBeGreaterThan(0)
  })

  it('merkt an, dass die Zeiterfassung zu kurz sein könnte', () => {
    const z = pruefungZu('zeiterfassung')!
    expect(z.befund).toMatch(/ZU KURZ/)
    expect(z.befund).toMatch(/§147/)
  })

  it('merkt die Verkürzung für Buchungsbelege an', () => {
    const u = pruefungZu('unterlagen')!
    expect(u.befund).toMatch(/ACHT/)
    expect(u.befund).toMatch(/Bürokratieentlastungsgesetz/)
  })

  it('merkt an, dass die Personalakte zu grob behandelt wird', () => {
    expect(pruefungZu('unterlagen')!.befund).toMatch(/Art\. 5 Abs\. 1 lit\. e/)
  })

  it('führt jeden Befund einzeln auf', () => {
    expect(befunde().length).toBeGreaterThan(3)
    for (const b of befunde()) {
      expect(b.befund!.length, `${b.id}`).toBeGreaterThan(80)
    }
  })
})

describe('Der Nachweis der Belehrung wird nicht mehr sofort gelöscht', () => {
  const d = datenart('belehrungsnachweis')

  it('ist eine eigene Datenart', () => {
    expect(d).toBeTruthy()
    expect(d!.modelle).toEqual(['BelehrungBestaetigung'])
  })

  it('wird gesperrt statt gelöscht', () => {
    // Er ist der Nachweis des Betriebs. Ihn mit dem Austritt zu löschen hieße,
    // genau den Beleg wegzuwerfen, für den das Modul gebaut wurde.
    expect(d!.behandlung).toBe('sperren')
    expect(d!.fristJahre).toBe(3)
  })

  it('stützt sich auf die Ausnahme in Art. 17', () => {
    expect(d!.grundlage).toMatch(/Art\. 17 Abs\. 3 lit\. e/)
    expect(d!.grundlage).toMatch(/§195 BGB/)
  })

  it('erklärt in der Begründung, warum das kein Horten ist', () => {
    expect(d!.begruendung).toMatch(/§12 ArbSchG|§43 IfSG/)
    expect(d!.begruendung).toMatch(/nie unterwiesen/)
  })

  it('steht nicht mehr bei den Nachweisen', () => {
    expect(datenart('nachweise')!.modelle).not.toContain('BelehrungBestaetigung')
  })
})

describe('§300 Die Fristen der Kinderdaten sind geprüft', () => {
  it('lässt keine Datenart der Kinder ungeprüft', () => {
    expect(kinderUngeprueft(),
      'Diese Datenarten der Kinder haben keine geprüfte Frist:\n  '
      + kinderUngeprueft().join('\n  '),
    ).toEqual([])
  })

  it('prüft nichts, was es nicht gibt, und nichts doppelt', () => {
    const erlaubt = new Set(KINDER_DATENARTEN.map(d => `kind_${d.id}`))
    expect(KINDER_PRUEFUNGEN.filter(p => !erlaubt.has(p.id)).map(p => p.id)).toEqual([])
    const ids = KINDER_PRUEFUNGEN.map(p => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.length).toBe(KINDER_DATENARTEN.length)
  })

  it('leitet jede Frist in Sätzen und mit Fundstelle her', () => {
    for (const p of KINDER_PRUEFUNGEN) {
      expect(p.herleitung.length, `${p.id}: zu knapp`).toBeGreaterThan(80)
      expect(p.herleitung, `${p.id}: keine Vorschrift genannt`).toMatch(/§|Art\./)
    }
  })

  it('stellt die offenen Fragen an den Träger, nicht an den Steuerberater', () => {
    const offen = KINDER_PRUEFUNGEN.filter(p => p.sicherheit === 'klaeren')
    expect(offen.length).toBeGreaterThan(0)
    for (const p of offen) {
      expect(p.frage, `${p.id}: als zu klären markiert, aber ohne Frage`).toBeTruthy()
      expect(p.frage!.length).toBeGreaterThan(50)
      expect(p.frage!, `${p.id}: ohne Adressat`).toMatch(/Träger/)
    }
  })

  it('gibt die fünf Jahre nicht als geklärt aus', () => {
    // §47 nennt die Zahl — aber nicht, ob die tagesgenaue Anwesenheit dazu
    // gehört. Das steht als Frage da, nicht als Feststellung.
    const a = KINDER_PRUEFUNGEN.find(p => p.id === 'kind_anwesenheit')!
    expect(a.sicherheit).toBe('klaeren')
    expect(a.herleitung).toMatch(/§47 Abs\. 2 SGB VIII/)
    expect(a.frage).toMatch(/Finanzierungsvereinbarung|Zuwendungsbescheid/)
  })

  /*
   * §328 Die freien Felder. Die Gegenprobe („gilt als gesichert") fiel nicht auf — nichts hielt fest, dass diese
   * Frist eine FRAGE an den Träger ist. Sie ist es aus einem Grund, den es bei keiner anderen Datenart gibt: Was
   * in den Feldern steht, bestimmt der Träger, und das Programm kennt es nicht.
   */
  it('§328 gibt die Löschung der freien Felder nicht als geklärt aus — was darin steht, weiß nur der Träger', () => {
    const a = KINDER_PRUEFUNGEN.find(p => p.id === 'kind_aktenfelder')!
    expect(a.sicherheit).toBe('klaeren')
    expect(a.herleitung).toMatch(/Art\. 5 Abs\. 1 lit\. e DSGVO/)
    expect(a.herleitung).toMatch(/Art\. 7 Abs\. 3 DSGVO/)
    expect(a.frage).toMatch(/bestimmt der Träger/)
    expect(a.frage).toMatch(/nach dem\s+Ende der Betreuung noch gebraucht/)
    expect(a.frage).toMatch(/gehört sie nicht in ein\s+freies Feld/)
  })

  it('zeigt einem Kunden ohne Kita-Edition keine Kinder-Fristen', () => {
    const ohne = pruefungenFuer({ kita: false })
    expect(ohne.filter(p => p.id.startsWith('kind_'))).toEqual([])
    expect(ohne.find(p => p.id === 'kita_zugriffe')).toBeUndefined()
    // §382 Die zweite Datenart der Beschäftigten, die es nur mit der Edition gibt: die PIN fürs Gruppengerät.
    expect(ohne.find(p => p.id === 'kita_pin')).toBeUndefined()
    // Hier stand „- 1", solange `kita_zugriffe` die einzige war.
    expect(ohne.length).toBe(PRUEFUNGEN.length - 2)
  })

  it('GEGENPROBE: mit Edition stehen sie alle da', () => {
    const mit = pruefungenFuer({ kita: true })
    expect(mit.filter(p => p.id.startsWith('kind_')).length).toBe(KINDER_PRUEFUNGEN.length)
    expect(mit.find(p => p.id === 'kita_zugriffe')).toBeDefined()
    expect(mit.find(p => p.id === 'kita_pin')).toBeDefined()
  })
})

