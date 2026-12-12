import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  DATENARTEN, datenart, erfassteModelle, aufbewahrungBis, BEHANDLUNG_TEXT,
} from '../dsgvo-katalog'
import { kinderModelle } from '../kita/loeschkonzept'

/**
 * §128 Der gefährlichste Fehler bei einem Löschkonzept ist eine Tabelle, die
 * niemand kennt. Dieser Test liest deshalb das Datenbankschema und hält es
 * gegen den Katalog: kommt ein neues Modell mit Personenbezug dazu und wird
 * nicht eingetragen, schlägt der Test fehl.
 *
 * Das ist der einzige Weg, ein Löschkonzept aktuell zu halten. Alles andere
 * veraltet beim nächsten Feature, ohne dass es jemandem auffällt.
 */

const SCHEMA = readFileSync(join(process.cwd(), 'prisma/schema.prisma'), 'utf8')

/**
 * §298 Die Felder, an denen ein Modell als personenbezogen erkannt wird.
 *
 * HIER STAND NUR `employeeId` — und das war so lange richtig, wie jeder
 * Mensch im System ein Beschäftigter war. Mit der Kita-Edition kommen Kinder
 * dazu, und deren Modelle tragen `kindId`. Die Prüfung hätte sie nicht
 * gefunden: Das ganze neue Modul wäre für Auskunft und Löschung unsichtbar
 * geblieben, ohne dass eine einzige Zeile rot geworden wäre. Genau die Art
 * Fehler, gegen die diese Prüfung gebaut wurde — nur eine Tabellenspalte
 * daneben.
 *
 * Erweitert, BEVOR das erste Kind-Modell entsteht. Danach erzwingt die
 * Prüfung den Rest von selbst.
 */
const PERSONEN_KENNUNGEN = ['employeeId', 'kindId'] as const

/**
 * Modelle, die selbst der Mensch SIND und deshalb keine solche Kennung
 * tragen. `Kind` hat kein `kindId` — es wäre der Prüfung sonst entgangen,
 * ausgerechnet der Kern.
 */
const PERSONEN_MODELLE = ['Kind'] as const

/** Alle Modelle mit direktem Personenbezug. Nimmt das Schema als Text, damit
 *  sich die Erkennung selbst prüfen lässt. */
function modelleMitPersonenbezug(schema: string = SCHEMA): string[] {
  const zeilen = schema.split('\n')
  const gefunden: string[] = []
  let aktuell: string | null = null
  const kennung = new RegExp(`^\\s*(${PERSONEN_KENNUNGEN.join('|')})\\s`)
  for (const zeile of zeilen) {
    const modell = zeile.match(/^model\s+(\w+)\s*\{/)
    if (modell) {
      aktuell = modell[1]
      if ((PERSONEN_MODELLE as readonly string[]).includes(aktuell)
        && !gefunden.includes(aktuell)) gefunden.push(aktuell)
      continue
    }
    if (zeile.startsWith('}')) { aktuell = null; continue }
    if (!aktuell) continue
    if (kennung.test(zeile) && !gefunden.includes(aktuell)) {
      gefunden.push(aktuell)
    }
  }
  return gefunden.sort()
}

describe('Die Erkennung selbst', () => {
  /*
   * §298 Eine Prüfung, die Modelle sucht, muss zeigen, dass sie welche
   * findet. Sonst ist „nichts fehlt" auch dann das Ergebnis, wenn die Suche
   * gar nichts mehr erkennt.
   */
  const PROBE = `
model Lohnzettel {
  id         String @id
  employeeId String
}

model KindAnwesenheit {
  id     String @id
  kindId String
  datum  String
}

model Kind {
  id      String @id
  vorname String
}

model Schicht {
  id   String @id
  name String
}
`

  it('findet ein Modell mit employeeId', () => {
    expect(modelleMitPersonenbezug(PROBE)).toContain('Lohnzettel')
  })

  it('findet ein Modell mit kindId', () => {
    // Vor §298 fiel genau dieses Modell durch.
    expect(modelleMitPersonenbezug(PROBE)).toContain('KindAnwesenheit')
  })

  it('findet das Modell Kind, obwohl es keine Kennung trägt', () => {
    expect(modelleMitPersonenbezug(PROBE)).toContain('Kind')
  })

  it('GEGENPROBE: ein Modell ohne Personenbezug wird nicht gemeldet', () => {
    // Sonst müsste jede Tabelle ins Löschkonzept, und es würde unlesbar.
    expect(modelleMitPersonenbezug(PROBE)).not.toContain('Schicht')
  })

  it('ein Feld, das nur so ähnlich heißt, zählt nicht', () => {
    const aehnlich = 'model X {\n  id String @id\n  kindIdAlt String\n  employeeIdent String\n}\n'
    expect(modelleMitPersonenbezug(aehnlich)).toEqual([])
  })
})

describe('Vollständigkeit des Katalogs', () => {
  /*
   * §300 ZWEI KATALOGE, EINE PRÜFUNG
   * Beschäftigte und Kinder haben je ein eigenes Löschkonzept — andere
   * Rechtsgrundlage, andere Fristen, andere Auskunftsberechtigte
   * (`kita/loeschkonzept.ts` erklärt, warum sie nicht in einen Katalog
   * gehören). Geprüft wird trotzdem an EINER Stelle gegen das ganze Schema:
   * Ein Modell mit Personenbezug muss in einem der beiden stehen. Zwei
   * getrennte Prüfungen hätten jede für sich „vollständig" gemeldet und
   * gemeinsam eine Lücke gelassen.
   */
  it('erfasst jedes Modell mit Personenbezug — Beschäftigte wie Kinder', () => {
    const imSchema = modelleMitPersonenbezug()
    const imKatalog = new Set([...erfassteModelle(), ...kinderModelle()])
    const fehlend = imSchema.filter(m => !imKatalog.has(m))

    expect(fehlend,
      `Diese Modelle enthalten Personendaten, stehen aber nicht im Löschkonzept:\n`
      + `  ${fehlend.join('\n  ')}\n\n`
      + `Ein neues Modell mit employeeId gehört in src/lib/dsgvo-katalog.ts, eines `
      + `mit kindId in src/lib/kita/loeschkonzept.ts — mit Behandlung, Frist und `
      + `Begründung. Sonst bleibt es bei einer Auskunft unsichtbar und bei einer `
      + `Löschung liegen.`,
    ).toEqual([])
  })

  it('GEGENPROBE: ohne den Katalog der Kinder fehlen genau die Kinder-Modelle', () => {
    // Zeigt, dass die Vereinigung oben etwas TUT. Stünden die Kinder-Modelle
    // versehentlich auch im Katalog der Beschäftigten, wäre die Prüfung grün,
    // ohne dass das Löschkonzept der Kinder je gefragt worden wäre.
    const nurBeschaeftigte = new Set(erfassteModelle())
    const fehlend = modelleMitPersonenbezug().filter(m => !nurBeschaeftigte.has(m))
    expect(fehlend).toEqual([
      // §327 `KindBetreuungsstand`: frühere Fassungen der Betreuungszeiten.
      // §328 `KindAktenwert`: die Einträge in den freien Feldern des Trägers.
      // §348 `KindAbstimmungsantwort`: was für ein Kind auf eine Abstimmung geantwortet wurde.
      'Kind', 'KindAbstimmungsantwort', 'KindAbwesenheit', 'KindAktenwert', 'KindAufenthalt', 'KindBetreuungsstand',
      'KindBetreuungszeit',
      // §390 `KindChip`: welcher Chip zu welchem Kind gehört — rot, solange
      // das Modell nur im Schema stand.
      'KindChip',
      // §366 `KindEinwilligung`: was Sorgeberechtigte auf ein Thema der
      // Einrichtung geantwortet haben. Das Thema selbst (`KitaEinwilligungsthema`)
      // ist eine Frage des Hauses und kein Datum eines Kindes.
      'KindEinwilligung',
      // §307 `KindMeldung` kam mit Stufe 2 dazu — und genau diese Prüfung
      // wurde rot, bevor es im Katalog stand.
      // §351 `KindHeimweg`: was je Wochentag fest vereinbart ist. Auch hier
      // war diese Prüfung rot, solange das Modell nur im Schema stand.
      // §353 `KindTerminTeilnahme`: wer auf der Liste eines Termins steht —
      // ebenso rot, bis es im Katalog der Kinder stand.
      // §356 `KindErklaerung`: was Eltern zum Heimweg erklärt haben — dasselbe
      // noch einmal: rot, solange das Modell nur im Schema stand.
      'KindErklaerung', 'KindGruppe', 'KindHeimweg', 'KindKontakt', 'KindMeldung', 'KindTerminTeilnahme',
      // §394 `KindVorfall` und `KindVorfallNachtrag`: das Verbandbuch — rot,
      // solange die beiden nur im Schema standen.
      'KindVorfall', 'KindVorfallNachtrag',
    ])
  })

  it('nennt keine Modelle, die es gar nicht gibt', () => {
    const vorhanden = new Set(
      Array.from(SCHEMA.matchAll(/^model\s+(\w+)\s*\{/gm)).map(m => m[1]),
    )
    const erfunden = [...erfassteModelle(), ...kinderModelle()]
      .filter(m => !vorhanden.has(m))
    expect(erfunden, `Im Katalog stehen Modelle, die es im Schema nicht gibt: ${erfunden}`)
      .toEqual([])
  })
})

describe('Jede Datenart ist vollständig beschrieben', () => {
  it('hat eine eindeutige Kennung', () => {
    const ids = DATENARTEN.map(d => d.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('erklärt sich in einer Sprache, die ein Mitarbeiter versteht', () => {
    for (const d of DATENARTEN) {
      expect(d.bezeichnung.length, `${d.id}: Bezeichnung fehlt`).toBeGreaterThan(3)
      expect(d.beschreibung.length, `${d.id}: Beschreibung fehlt`).toBeGreaterThan(20)
      // Kein Tabellenname in der Beschreibung — der Betroffene kennt sie nicht
      for (const modell of d.modelle) {
        expect(d.beschreibung, `${d.id}: Tabellenname „${modell}" in der Beschreibung`)
          .not.toContain(modell)
      }
    }
  })

  it('begründet jede Behandlung', () => {
    for (const d of DATENARTEN) {
      expect(d.begruendung.length, `${d.id}: keine Begründung`).toBeGreaterThan(30)
    }
  })

  it('nennt zu jeder Aufbewahrungsfrist die Vorschrift', () => {
    // Eine Frist ohne Rechtsgrundlage ist geraten — und geraten wird hier nicht
    for (const d of DATENARTEN.filter(x => x.fristJahre > 0)) {
      expect(d.grundlage, `${d.id}: Frist von ${d.fristJahre} Jahren ohne Vorschrift`)
        .toBeTruthy()
      expect(d.grundlage!.length).toBeGreaterThan(5)
    }
  })

  it('gibt keiner Datenart ohne Frist eine Sperre', () => {
    // Sperren heißt aufbewahren — das braucht immer einen gesetzlichen Grund
    for (const d of DATENARTEN.filter(x => x.behandlung === 'sperren')) {
      expect(d.fristJahre, `${d.id}: gesperrt, aber ohne Frist`).toBeGreaterThan(0)
    }
  })

  it('gibt keiner Datenart mit Frist ein sofortiges Löschen', () => {
    for (const d of DATENARTEN.filter(x => x.behandlung === 'loeschen')) {
      expect(d.fristJahre, `${d.id}: wird gelöscht, hat aber eine Frist`).toBe(0)
    }
  })
})

describe('Die Lohndaten sind geschützt', () => {
  it('löscht das Lohnkonto nicht', () => {
    // Der teuerste Fehler überhaupt: auf Zuruf löschen, was das Steuerrecht verlangt
    const lohn = datenart('lohnkonto')!
    expect(lohn.behandlung).toBe('sperren')
    expect(lohn.fristJahre).toBe(6)
    expect(lohn.grundlage).toContain('EStG')
  })

  it('bewahrt Arbeitszeiten zwei Jahre auf', () => {
    const zeit = datenart('zeiterfassung')!
    expect(zeit.behandlung).toBe('sperren')
    expect(zeit.fristJahre).toBe(2)
    expect(zeit.grundlage).toMatch(/ArbZG|MiLoG/)
  })

  it('löscht Zugangsdaten sofort — das Konto muss weg können', () => {
    const zugang = datenart('zugang')!
    expect(zugang.behandlung).toBe('loeschen')
    expect(zugang.modelle).toContain('User')
  })

  it('löscht freiwillige Angaben vollständig', () => {
    const wuensche = datenart('wuensche')!
    expect(wuensche.behandlung).toBe('loeschen')
    expect(wuensche.fristJahre).toBe(0)
  })

  it('behält die Zugriffsprotokolle — sie beweisen den korrekten Umgang', () => {
    const protokolle = datenart('protokolle')!
    expect(protokolle.behandlung).toBe('sperren')
    expect(protokolle.begruendung).toMatch(/Nachweis/)
  })
})

describe('Ende der Aufbewahrung', () => {
  it('rechnet ab dem Ende des Kalenderjahres, nicht ab dem Austrittstag', () => {
    // Austritt am 3. Februar 2026, sechs Jahre → Ende 2032, nicht Februar 2032
    expect(aufbewahrungBis(new Date('2026-02-03'), 6)).toBe('2032-12-31')
  })

  it('rechnet auch am Jahresende richtig', () => {
    expect(aufbewahrungBis(new Date('2026-12-31'), 6)).toBe('2032-12-31')
  })

  it('liefert ohne Frist kein Datum', () => {
    expect(aufbewahrungBis(new Date('2026-02-03'), 0)).toBeNull()
  })

  it('rechnet die kurze Frist der Arbeitszeiten', () => {
    expect(aufbewahrungBis(new Date('2026-06-15'), 2)).toBe('2028-12-31')
  })
})

describe('Anzeigetexte', () => {
  it('hat für jede Behandlung einen Text', () => {
    for (const d of DATENARTEN) {
      expect(BEHANDLUNG_TEXT[d.behandlung]).toBeTruthy()
    }
  })
})
