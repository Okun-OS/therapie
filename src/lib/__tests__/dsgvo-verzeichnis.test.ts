import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { DATENARTEN, datenartenFuer } from '../dsgvo-katalog'
import { KINDER_DATENARTEN } from '../kita/loeschkonzept'
import {
  MASSNAHMEN, RUBRIKEN, offenePunkte, zusammenfassung, nachRubrik,
} from '../dsgvo-tom'
import {
  verzeichnisAlsAuftragsverarbeiter, verzeichnisFuerKunden,
  taetigkeitenOhneZweck, UNTERAUFTRAEGE, offeneVertraege, fehltAmAnbieter,
} from '../dsgvo-verzeichnis'

/**
 * §152 Der Sinn dieser Tests: Ein Verarbeitungsverzeichnis und eine TOM-Liste
 * veralten still. Sie stehen irgendwo, niemand liest sie, und bei der Prüfung
 * stellt sich heraus, dass sie den Stand von vorgestern beschreiben — was
 * schlimmer ist als gar kein Dokument, weil es Sorgfalt behauptet.
 *
 * Deshalb wird hier geprüft, was sich prüfen lässt: dass jede Maßnahme auf
 * eine Datei zeigt, die es wirklich gibt, dass jede Datenart einen Zweck und
 * eine Rechtsgrundlage hat, und dass eine Lücke als Lücke dasteht.
 */

describe('Die TOM beschreiben die Wirklichkeit', () => {
  it('zeigt mit jedem Beleg auf eine Datei, die es gibt', () => {
    const fehlend = MASSNAHMEN
      .filter(m => m.beleg)
      .filter(m => !existsSync(join(process.cwd(), m.beleg!)))
      .map(m => `${m.id} → ${m.beleg}`)

    expect(fehlend,
      'Diese Maßnahmen berufen sich auf Dateien, die es nicht (mehr) gibt.\n'
      + 'Entweder wurde die Maßnahme entfernt und der Eintrag vergessen, oder\n'
      + 'der Pfad stimmt nicht. Beides macht das Dokument unbrauchbar:\n  '
      + fehlend.join('\n  '),
    ).toEqual([])
  })

  it('belegt jede umgesetzte Maßnahme', () => {
    // „Umgesetzt" ohne Fundstelle ist eine Behauptung.
    const ohne = MASSNAHMEN.filter(m => m.stand === 'umgesetzt' && !m.beleg)
    expect(ohne.map(m => m.id)).toEqual([])
  })

  it('benennt zu jeder nicht umgesetzten Maßnahme die Lücke', () => {
    const stumm = MASSNAHMEN
      .filter(m => m.stand !== 'umgesetzt' && !m.luecke)
      .map(m => m.id)
    expect(stumm,
      'Wer „teilweise" oder „offen" schreibt, muss sagen, was fehlt — sonst '
      + 'ist der Eintrag für einen Prüfer wertlos.',
    ).toEqual([])
  })

  it('kennt jede Rubrik, die es benutzt', () => {
    for (const m of MASSNAHMEN) {
      expect(RUBRIKEN[m.rubrik], `${m.id}: unbekannte Rubrik`).toBeTruthy()
    }
  })

  it('füllt jede Rubrik mit mindestens einer Maßnahme', () => {
    const leer = (Object.keys(RUBRIKEN) as (keyof typeof RUBRIKEN)[])
      .filter(r => nachRubrik(r).length === 0)
    expect(leer,
      'Eine leere Rubrik fällt bei jeder Prüfung auf. Entweder gehört eine '
      + 'Maßnahme hinein oder die Rubrik heraus.',
    ).toEqual([])
  })

  it('erklärt jede Maßnahme in Sätzen, nicht in Stichworten', () => {
    for (const m of MASSNAHMEN) {
      expect(m.beschreibung.length, `${m.id}: zu knapp`).toBeGreaterThan(60)
      expect(m.bezeichnung.length, `${m.id}: keine Bezeichnung`).toBeGreaterThan(5)
    }
  })

  it('hat eindeutige Kennungen', () => {
    const ids = MASSNAHMEN.map(m => m.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('zählt richtig zusammen', () => {
    const z = zusammenfassung()
    expect(z.umgesetzt + z.betreiber + z.teilweise + z.offen)
      .toBe(MASSNAHMEN.length)
    expect(offenePunkte().length).toBe(MASSNAHMEN.length - z.umgesetzt)
  })

  it('behauptet nicht, alles sei erledigt', () => {
    // Eine TOM-Liste ohne offene Punkte glaubt niemand — zu Recht. Sie sagt
    // nur, dass niemand genau hingesehen hat.
    expect(offenePunkte().length).toBeGreaterThan(0)
  })
})

describe('Art. 30 Abs. 2 — OKUN als Auftragsverarbeiter', () => {
  const v = verzeichnisAlsAuftragsverarbeiter(new Date('2026-09-22T00:00:00Z'))

  it('trägt einen Stand', () => {
    expect(v.stand).toBe('2026-09-22')
  })

  it('nennt die Kategorien der Verarbeitungen (lit. b)', () => {
    expect(v.kategorien.length).toBeGreaterThan(3)
    for (const k of v.kategorien) {
      expect(k.beschreibung.length).toBeGreaterThan(30)
    }
  })

  it('führt jeden Unterauftragsverarbeiter mit Zweck und Ort', () => {
    expect(UNTERAUFTRAEGE.length).toBeGreaterThan(0)
    for (const u of UNTERAUFTRAEGE) {
      expect(u.zweck.length, `${u.name}: kein Zweck`).toBeGreaterThan(10)
      expect(u.ort.length, `${u.name}: kein Ort`).toBeGreaterThan(2)
      expect(u.daten.length, `${u.name}: keine Datenkategorien`).toBeGreaterThan(15)
    }
  })

  it('nennt zu jeder Drittlandübermittlung eine Grundlage (lit. c)', () => {
    for (const u of UNTERAUFTRAEGE.filter(x => x.drittland)) {
      expect(u.drittland!.length, `${u.name}`).toBeGreaterThan(20)
    }
    // Und die Liste im Verzeichnis stimmt mit den Dienstleistern überein.
    expect(v.drittlaender.length)
      .toBe(UNTERAUFTRAEGE.filter(u => u.drittland).length)
  })

  it('verweist auf die TOM (lit. d)', () => {
    expect(v.massnahmen.length).toBe(MASSNAHMEN.length)
  })

  it('sagt offen, was noch fehlt', () => {
    // Die offenen Dienstleisterverträge stehen drin, solange sie offen sind.
    expect(v.offen.length).toBeGreaterThan(0)
    for (const u of offeneVertraege()) {
      expect(v.offen.some(o => o.includes(u.name)), u.name).toBe(true)
    }
  })

  it('führt einen geschlossenen Vertrag NICHT als offen', () => {
    /*
     * §211 Die Gegenprobe zum Test darüber. Seit dem 21.10. ist kein
     * Dienstleistervertrag mehr offen — die Schleife oben läuft also ins
     * Leere und bewiese von sich aus nichts mehr. Entscheidend ist jetzt die
     * andere Richtung: Ein abgeschlossener Vertrag darf dem Kunden nicht
     * weiter als Lücke vorgelegt werden.
     */
    const geschlossen = UNTERAUFTRAEGE.filter(u => u.vertrag === 'geschlossen')
    expect(geschlossen.length).toBeGreaterThan(0)
    for (const u of geschlossen) {
      expect(v.offen.some(o => o.includes(u.name)), u.name).toBe(false)
    }
  })

  it('zählt keinen Vertrag als nötig, der nicht nötig ist', () => {
    // Twilio ist nicht in Benutzung. Ein Vertrag dafür wäre eine Aufgabe,
    // die nie jemand erledigen kann, weil es nichts zu regeln gibt.
    const nichtNoetig = UNTERAUFTRAEGE.filter(u => u.vertrag === 'nicht_noetig')
    for (const u of nichtNoetig) {
      expect(offeneVertraege().includes(u), u.name).toBe(false)
    }
  })

  it('meldet fehlende Angaben zum Anbieter, statt sie zu verschweigen', () => {
    // In der Entwicklungsumgebung sind die Umgebungswerte nicht gesetzt —
    // genau dann muss das Verzeichnis es sagen.
    const fehlt = fehltAmAnbieter({
      name: 'X', anschrift: null, vertreten: null, kontakt: null,
      datenschutzbeauftragter: null,
    })
    expect(fehlt.length).toBe(3)
    expect(fehlt.join(' ')).toMatch(/OKUN_ANSCHRIFT/)
  })
})

describe('Art. 30 Abs. 1 — das Verzeichnis für den Kunden', () => {
  const v = verzeichnisFuerKunden(
    { name: 'Kita Sonnenschein', anschrift: 'Musterweg 1' },
    new Date('2026-09-22T00:00:00Z'),
  )

  it('führt jede Datenart aus dem Katalog als Tätigkeit', () => {
    // §300 Ohne Kita-Edition: alle Datenarten, die es bei diesem Kunden geben
    // kann. Vorher stand hier `DATENARTEN.length` — das war richtig, solange
    // jede Datenart bei jedem Kunden vorkam.
    expect(v.taetigkeiten.length).toBe(datenartenFuer({ kita: false }).length)
    expect(datenartenFuer({ kita: false }).length).toBeLessThan(DATENARTEN.length)
  })

  it('gibt jeder Tätigkeit Zweck und Rechtsgrundlage', () => {
    const ohne = taetigkeitenOhneZweck()
    expect(ohne,
      'Diese Datenarten stehen im Katalog, haben aber keinen Zweck und keine '
      + 'Rechtsgrundlage in dsgvo-verzeichnis.ts. Art. 30 Abs. 1 lit. b '
      + 'verlangt beides — ohne sie ist das Verzeichnis unvollständig.',
    ).toEqual([])
    for (const t of v.taetigkeiten) {
      expect(t.zweck, t.id).not.toBe('—')
      expect(t.rechtsgrundlage, t.id).not.toBe('—')
    }
  })

  it('nennt zu jeder Rechtsgrundlage eine Vorschrift', () => {
    for (const t of v.taetigkeiten) {
      expect(t.rechtsgrundlage, `${t.id}: keine Fundstelle`)
        .toMatch(/Art\.|§/)
    }
  })

  it('nennt die Löschung samt Frist', () => {
    const lohn = v.taetigkeiten.find(t => t.id === 'lohnkonto')!
    expect(lohn.loeschung).toMatch(/6 Jahre/)
    expect(lohn.loeschung).toMatch(/EStG/)
  })

  it('unterscheidet Bewerber von Beschäftigten', () => {
    expect(v.taetigkeiten.find(t => t.id === 'bewerbungen')!.betroffene)
      .toMatch(/Bewerber/)
    expect(v.taetigkeiten.find(t => t.id === 'lohnkonto')!.betroffene)
      .toMatch(/Beschäftigte/)
  })

  it('behandelt Gesundheitsdaten mit eigener Grundlage', () => {
    const bem = v.taetigkeiten.find(t => t.id === 'bem')!
    expect(bem.rechtsgrundlage).toMatch(/Art\. 9/)
    expect(bem.rechtsgrundlage).toMatch(/SGB IX/)
  })

  it('gibt sich nicht für vollständig aus', () => {
    // Der Betrieb verarbeitet auch außerhalb dieses Programms. Ein erzeugtes
    // Verzeichnis, das das verschweigt, ist gefährlich.
    expect(v.ergaenzen.length).toBeGreaterThan(2)
    expect(v.ergaenzen.join(' ')).toMatch(/außerhalb dieses Programms/)
  })

  it('merkt an, was der Kunde selbst nicht mitgegeben hat', () => {
    const ohne = verzeichnisFuerKunden({ name: 'X' })
    expect(ohne.ergaenzen.join(' ')).toMatch(/Anschrift/)
    expect(ohne.ergaenzen.join(' ')).toMatch(/Kontaktadresse/)
  })
})

describe('§300 Das Verzeichnis eines Trägers mit Kita-Edition', () => {
  const mit = verzeichnisFuerKunden(
    { name: 'Kita Sonnenschein', anschrift: 'Musterweg 1', kitaEdition: true },
    new Date('2026-12-07T00:00:00Z'),
  )
  const ohne = verzeichnisFuerKunden(
    { name: 'Pflegeheim Am Park', anschrift: 'Musterweg 2' },
    new Date('2026-12-07T00:00:00Z'),
  )
  const kinder = mit.taetigkeiten.filter(t => t.id.startsWith('kind_'))

  it('führt jede Datenart der Kinder als eigene Tätigkeit', () => {
    expect(kinder.length).toBe(KINDER_DATENARTEN.length)
    expect(kinder.length).toBeGreaterThan(3)
  })

  it('GEGENPROBE: ohne Edition steht keine Verarbeitung von Kinderdaten drin', () => {
    // Ein Verzeichnis, das Verarbeitungen nennt, die es im Betrieb nicht
    // gibt, ist genauso falsch wie eines, dem welche fehlen.
    expect(ohne.taetigkeiten.filter(t => t.id.startsWith('kind_'))).toEqual([])
    expect(ohne.taetigkeiten.find(t => t.id === 'kita_zugriffe')).toBeUndefined()
    expect(JSON.stringify(ohne.taetigkeiten)).not.toMatch(/Kind|Kita/)
  })

  it('nennt mit Edition auch das Zugriffsprotokoll der Beschäftigten', () => {
    const zeile = mit.taetigkeiten.find(t => t.id === 'kita_zugriffe')!
    expect(zeile.betroffene).toBe('Beschäftigte')
    expect(zeile.rechtsgrundlage).toMatch(/§87 Abs\. 1 Nr\. 6 BetrVG/)
  })

  it('§324 nennt bei den Arbeitszeiten den zweiten Zweck: den Nachweis der Besetzung — als Zahl, ohne Namen', () => {
    const zeit = mit.taetigkeiten.find(t => t.id === 'zeiterfassung')!
    expect(zeit.zweck).toMatch(/Nachweis der Arbeitszeit/)                      // der erste Zweck bleibt stehen
    expect(zeit.zweck).toMatch(/In der Kita-Edition außerdem: Nachweis, an welchen Tagen in einer Gruppe/)
    expect(zeit.zweck).toMatch(/als Zahl je Gruppe und Tag, ohne Namen/)
    expect(zeit.rechtsgrundlage).toMatch(/§16 Abs\. 2 ArbZG/)                   // die erste Grundlage auch
    expect(zeit.rechtsgrundlage).toMatch(/§47 Abs\. 2 SGB VIII/)
    expect(zeit.rechtsgrundlage).toMatch(/§87 Abs\. 1 Nr\. 6 BetrVG/)
  })

  it('GEGENPROBE: ohne Edition steht bei den Arbeitszeiten nichts von einer Besetzung', () => {
    const zeit = ohne.taetigkeiten.find(t => t.id === 'zeiterfassung')!
    expect(zeit.zweck).toMatch(/Nachweis der Arbeitszeit/)
    expect(zeit.zweck).not.toMatch(/Besetzung|Gruppe/)
    expect(zeit.rechtsgrundlage).not.toMatch(/SGB VIII|BetrVG/)
  })

  it('gibt jeder Tätigkeit Zweck, Rechtsgrundlage und Empfänger', () => {
    for (const t of kinder) {
      expect(t.zweck, t.id).not.toBe('—')
      expect(t.rechtsgrundlage, `${t.id}: keine Fundstelle`).toMatch(/Art\.|§/)
      expect(t.empfaenger.length, `${t.id}: keine Empfänger`).toBeGreaterThan(0)
      expect(t.loeschung.length, `${t.id}: keine Löschung`).toBeGreaterThan(10)
    }
  })

  it('§326 führt die Notizen im Gruppenbuch — mit den Beschäftigten als Betroffenen, weil an jeder Notiz ein Name steht', () => {
    const buch = mit.taetigkeiten.find(t => t.id === 'kind_gruppenbuch')!
    expect(buch).toBeDefined()
    expect(buch.bezeichnung).toBe('Kinder — Notizen im Gruppenbuch')
    expect(buch.betroffene).toMatch(/^Beschäftigte \(als Verfasser der Notizen\)/)
    // Kinder sollen nicht vorkommen — das Verzeichnis verschweigt trotzdem nicht, dass ein freies Feld frei ist.
    expect(buch.betroffene).toMatch(/Kinder und Dritte nur, wenn eine Notiz sie entgegen der Regel nennt/)
    expect(buch.zweck).toMatch(/Übergabe innerhalb der Gruppe/)
    expect(buch.rechtsgrundlage).toMatch(/Art\. 6 Abs\. 1 lit\. f DSGVO/)
    expect(buch.rechtsgrundlage).toMatch(/§47 Abs\. 2 SGB VIII/)
    expect(buch.empfaenger.join(' ')).toMatch(/vierzehn Tage zurück/)
    expect(buch.loeschung).toMatch(/Aufbewahrungsfrist/)
    expect(buch.loeschung).toMatch(/zurückgezogen/)
  })

  it('GEGENPROBE: ohne Edition gibt es keine Zeile zum Gruppenbuch', () => {
    expect(ohne.taetigkeiten.find(t => t.id === 'kind_gruppenbuch')).toBeUndefined()
  })

  /*
   * §328 Die freien Felder. Bis zur Gegenprobe stand hier nur, DASS es die Zeile gibt (jede Datenart hat eine) —
   * nicht, was in ihr steht. Gerade bei dieser Zeile kommt es darauf an: Sie darf keine Rechtsgrundlage
   * behaupten, die das Programm nicht kennt.
   */
  it('§328 führt die freien Felder — und behauptet keine Rechtsgrundlage, die erst der Träger festlegt', () => {
    const f = kinder.find(t => t.id === 'kind_aktenfelder')!
    expect(f).toBeDefined()
    expect(f.bezeichnung).toBe('Kinder — Weitere Angaben in der Akte')
    expect(f.rechtsgrundlage).toMatch(/^Je Feld vom Träger festzulegen\./)
    expect(f.rechtsgrundlage).toMatch(/Art\. 9 Abs\. 2 lit\. a DSGVO/)
    expect(f.rechtsgrundlage).toMatch(/das Programm verlangt zu jedem Eintrag deren Tag/)
    expect(f.rechtsgrundlage).toMatch(/§ 20 Abs\. 9 IfSG/)
    expect(f.betroffene).toMatch(/^Betreute Kinder/)
    expect(f.empfaenger.join(' | ')).toMatch(/Fachkräfte der Gruppe während ihres Dienstes — nur Felder, die der Träger für die Gruppe freigegeben hat/)
    expect(f.loeschung).toMatch(/Mit dem Ende der Betreuung/)
  })

  it('§369 nennt bei den Einwilligungen die Fachkräfte der Gruppe — mit der Einschränkung, unter der sie etwas sehen', () => {
    const e = kinder.find(t => t.id === 'kind_einwilligungen')!
    expect(e).toBeDefined()
    expect(e.empfaenger).toHaveLength(3)
    expect(e.empfaenger[0]).toBe('Die Leitung der Einrichtung')
    expect(e.empfaenger[2]).toBe(
      'Die Fachkräfte der Gruppe während ihres Dienstes — nur zu Themen, die die Leitung dafür freigibt, und nur, ob für ein Kind '
      + 'eingewilligt ist (nicht, wer geantwortet hat oder wann); jedes Öffnen steht im Zugriffsprotokoll',
    )
  })

  it('GEGENPROBE: ohne Edition gibt es keine Zeile zu den freien Feldern', () => {
    expect(ohne.taetigkeiten.find(t => t.id === 'kind_aktenfelder')).toBeUndefined()
  })

  it('stützt die Anwesenheit auf den Vertrag UND auf §47 SGB VIII', () => {
    const a = kinder.find(t => t.id === 'kind_anwesenheit')!
    expect(a.rechtsgrundlage).toMatch(/lit\. b/)
    expect(a.rechtsgrundlage).toMatch(/§47 Abs\. 2 SGB VIII/)
    expect(a.loeschung).toMatch(/fünf Jahre/)
  })

  it('verschweigt beim Abwesenheitsgrund das Gesundheitsdatum nicht', () => {
    const a = kinder.find(t => t.id === 'kind_abmeldungen')!
    expect(a.rechtsgrundlage).toMatch(/Art\. 9 Abs\. 2 lit\. a/)
    expect(a.rechtsgrundlage).toMatch(/Einwilligung/)
  })

  it('nennt bei den Kontakten die Dritten als Betroffene', () => {
    // Abholberechtigte sind nicht Vertragspartner — sie stehen im
    // Verzeichnis, weil ihre Namen und Nummern verarbeitet werden.
    const k = kinder.find(t => t.id === 'kind_kontakte')!
    expect(k.betroffene).toMatch(/Abholberechtigte/)
    expect(k.rechtsgrundlage).toMatch(/lit\. f/)
  })

  it('unterscheidet Kinder von Beschäftigten', () => {
    expect(kinder.find(t => t.id === 'kind_stammdaten')!.betroffene).toMatch(/Kinder/)
    expect(mit.taetigkeiten.find(t => t.id === 'lohnkonto')!.betroffene)
      .toMatch(/Beschäftigte/)
  })
})
