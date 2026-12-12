import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'fs'
import { join } from 'path'
import {
  ERKLAERUNG_GRUND_MAX, ERKLAERUNG_JE_TAG, ERKLAERUNG_NAME_MAX, ERKLAERUNG_STATUS,
  aendertEtwas, aenderungenFuerEltern, andereErklaerungDavor, eingereichtInWorten, erklaerungAusgang, erklaerungInWorten,
  grundPruefen, heimwegAenderungen, heimwegWortlaut,
  inhaltAusWoche, namePruefen, nameVergleichbar, sofortEntfallend, sofortInWorten, statusInWorten, wocheAusInhalt,
} from '../kita/erklaerung'
import {
  entscheidungAnEltern, erklaerungAnEltern, erklaerungAnLeitung, heimwegEntfaelltAnGruppe,
} from '../kita/elterntexte'
import { heimwegPruefen, WOCHENTAG_NAMEN, type Heimweg } from '../kita/heimweg'
import { auskunftsfeldBekannt } from '../kita/auskunftsworte'
import { KINDER_DATENARTEN } from '../kita/loeschkonzept'

/**
 * §356 Die Erklärung der Eltern zum Heimweg — die Regeln, und Wächter über
 * die Stellen im Quelltext, an denen es auf die Reihenfolge ankommt.
 */

const lies = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')
const tag = (wochentag: number, um: string, art: 'allein' | 'abholung', hinweis: string | null = null): Heimweg =>
  ({ wochentag, um, art, hinweis })

describe('Der Name unter der Erklärung', () => {
  it('ist der, unter dem die Einrichtung das Konto führt — Groß, Klein und Lücken zählen nicht', () => {
    expect(namePruefen('Anna Beispiel', 'Anna Beispiel')).toEqual({ ok: true, name: 'Anna Beispiel' })
    expect(namePruefen('  anna   BEISPIEL ', 'Anna Beispiel')).toEqual({ ok: true, name: 'anna BEISPIEL' })
    expect(nameVergleichbar(' Änne  Öl ')).toBe('änne öl')
  })

  it('gespeichert wird der GETIPPTE Name, bereinigt — nicht der geführte', () => {
    const p = namePruefen('anna beispiel', 'Anna Beispiel')
    expect(p.ok && p.name).toBe('anna beispiel')
  })

  it('GEGENPROBE: Ein anderer Name wird abgewiesen — und die Antwort nennt den, der erwartet wird', () => {
    const p = namePruefen('Bernd Beispiel', 'Anna Beispiel')
    expect(p).toMatchObject({ ok: false, code: 'NAME_STIMMT_NICHT' })
    expect(!p.ok && p.text).toContain('Anna Beispiel')
    // Auch nicht „fast": Ein Umlaut ist kein „ue", ein Vorname ist nicht der ganze Name.
    expect(namePruefen('Anna Mueller', 'Anna Müller').ok).toBe(false)
    expect(namePruefen('Anna', 'Anna Beispiel').ok).toBe(false)
    expect(namePruefen('Anna Beispiel Meier', 'Anna Beispiel').ok).toBe(false)
  })

  it('fehlt er, ist das ein eigener Fehler — auch bei Leerzeichen, einer Zahl, nichts', () => {
    for (const roh of ['', '   ', undefined, null, 7, {}]) {
      expect(namePruefen(roh, 'Anna Beispiel')).toMatchObject({ ok: false, code: 'NAME_FEHLT' })
    }
  })

  it('führt die Einrichtung keinen Namen, kann niemand unterschreiben — auch nicht mit einem beliebigen', () => {
    for (const gefuehrt of [null, '']) {
      const p = namePruefen('Anna Beispiel', gefuehrt)
      expect(p).toMatchObject({ ok: false, code: 'NAME_STIMMT_NICHT' })
      expect(!p.ok && p.text).toContain('Einrichtung')
    }
  })

  it('hat eine Länge', () => {
    const lang = 'a'.repeat(ERKLAERUNG_NAME_MAX)
    expect(namePruefen(lang, lang).ok).toBe(true)
    expect(namePruefen(lang + 'a', lang + 'a')).toMatchObject({ ok: false, code: 'NAME_FEHLT' })
  })
})

describe('Der Satz beim Ablehnen', () => {
  it('muss dastehen', () => {
    for (const roh of ['', '  \n ', undefined, null, 5]) expect(grundPruefen(roh).ok).toBe(false)
  })
  it('wird bereinigt und hat eine Länge', () => {
    expect(grundPruefen('  Bitte   sprechen Sie uns an. ')).toEqual({ ok: true, grund: 'Bitte sprechen Sie uns an.' })
    expect(grundPruefen('a'.repeat(ERKLAERUNG_GRUND_MAX)).ok).toBe(true)
    expect(grundPruefen('a'.repeat(ERKLAERUNG_GRUND_MAX + 1)).ok).toBe(false)
  })
})

describe('Was sofort entfällt — die sichere Richtung wartet nicht', () => {
  const bisher = [tag(1, '15:00', 'allein'), tag(3, '12:30', 'abholung'), tag(5, '14:00', 'allein')]

  it('ein „allein", das nicht mehr erklärt wird', () => {
    expect(sofortEntfallend(bisher, [tag(3, '12:30', 'abholung'), tag(5, '14:00', 'allein')])).toEqual([1])
  })
  it('ein „allein", aus dem „wird abgeholt" wird', () => {
    expect(sofortEntfallend(bisher, [tag(1, '15:00', 'abholung'), tag(5, '14:00', 'allein')])).toEqual([1])
  })
  it('die leere Woche nimmt jedes „allein" — und nur die', () => {
    expect(sofortEntfallend(bisher, [])).toEqual([1, 5])
  })
  it('sortiert, auch wenn die Akte es nicht ist', () => {
    expect(sofortEntfallend([tag(5, '14:00', 'allein'), tag(1, '15:00', 'allein')], [])).toEqual([1, 5])
  })

  it('GEGENPROBE: Eine andere Uhrzeit für „allein" entfällt NICHT — das Kind geht weiter allein', () => {
    expect(sofortEntfallend(bisher, [tag(1, '16:00', 'allein'), tag(5, '14:00', 'allein')])).toEqual([])
  })
  it('GEGENPROBE: Ein „wird abgeholt", das wegfällt, ist kein „allein" — nichts entfällt sofort', () => {
    expect(sofortEntfallend(bisher, [tag(1, '15:00', 'allein'), tag(5, '14:00', 'allein')])).toEqual([])
  })
  it('GEGENPROBE: Ein NEUES „allein" entsteht hier nie — die Funktion kennt nur Tage, die es schon gab', () => {
    const neu = sofortEntfallend(bisher, [...bisher, tag(2, '15:00', 'allein')])
    expect(neu).toEqual([])
    for (const w of sofortEntfallend(bisher, [tag(2, '15:00', 'allein')])) {
      expect(bisher.some(b => b.wochentag === w && b.art === 'allein')).toBe(true)
    }
  })
  it('wo nichts steht, entfällt nichts', () => {
    expect(sofortEntfallend([], [tag(1, '15:00', 'allein')])).toEqual([])
  })
})

describe('Der Satz, unter dem der Name steht', () => {
  it('nennt das Kind und jeden Tag, in der Reihenfolge der Woche', () => {
    const satz = heimwegWortlaut('Mia', [tag(3, '12:30', 'abholung'), tag(1, '15:00', 'allein')])
    expect(satz).toContain('für Mia:')
    expect(satz).toContain('Montag 15:00 Uhr geht allein; Mittwoch 12:30 Uhr wird abgeholt')
    expect(satz).toContain('An den übrigen Tagen ist nichts fest vereinbart.')
  })
  it('sagt, was sofort gilt und was erst mit der Einrichtung', () => {
    for (const woche of [[], [tag(1, '15:00', 'allein')]]) {
      const satz = heimwegWortlaut('Mia', woche)
      expect(satz).toContain('sobald die Einrichtung sie übernommen hat')
      expect(satz).toContain('gilt sofort')
      expect(satz).toContain('ersetzt, was bisher als fester Heimweg galt')
    }
  })
  it('die leere Woche hat ihren eigenen Satz — sie ist eine Erklärung, keine fehlende', () => {
    const satz = heimwegWortlaut('Mia', [])
    expect(satz).toContain('Es soll kein fester Heimweg mehr gelten.')
    for (const name of WOCHENTAG_NAMEN) expect(satz).not.toContain(name)
  })
  it('der Hinweis eines Tages steht NICHT im Satz — er liegt beim Inhalt', () => {
    const satz = heimwegWortlaut('Mia', [tag(1, '15:00', 'allein', 'mit der großen Schwester Lena')])
    expect(satz).not.toContain('Lena')
    expect(satz).not.toContain('Schwester')
  })
  it('GEGENPROBE: Zwei verschiedene Wochen ergeben zwei verschiedene Sätze', () => {
    expect(heimwegWortlaut('Mia', [tag(1, '15:00', 'allein')]))
      .not.toBe(heimwegWortlaut('Mia', [tag(1, '15:00', 'abholung')]))
    expect(heimwegWortlaut('Mia', [tag(1, '15:00', 'allein')]))
      .not.toBe(heimwegWortlaut('Mia', [tag(1, '15:30', 'allein')]))
    expect(heimwegWortlaut('Mia', [tag(1, '15:00', 'allein')]))
      .not.toBe(heimwegWortlaut('Mia', [tag(2, '15:00', 'allein')]))
  })
})

describe('Der Inhalt in der Zeile', () => {
  const woche = [tag(1, '15:00', 'allein', 'mit Lena'), tag(3, '12:30', 'abholung')]

  it('kommt so zurück, wie er hineinging — und besteht die Prüfung der Woche noch einmal', () => {
    const zurueck = wocheAusInhalt(inhaltAusWoche(woche))
    expect(zurueck).toEqual(woche)
    expect(heimwegPruefen(zurueck)).toEqual({ ok: true, woche })
  })
  it('die leere Woche bleibt eine leere Woche', () => {
    expect(wocheAusInhalt(inhaltAusWoche([]))).toEqual([])
  })
  it('GEGENPROBE: Was sich nicht lesen lässt, ist KEINE leere Woche — sonst würde aus einem Lesefehler „kein Heimweg"', () => {
    for (const kaputt of [null, '', 'kein json', '{}', 'null', '[]', '{"heimweg":"x"}', '{"heimweg":null}']) {
      expect(wocheAusInhalt(kaputt), String(kaputt)).toBeNull()
    }
    expect(heimwegPruefen(wocheAusInhalt('kaputt')).ok).toBe(false)
    expect(erklaerungInWorten(null)).toBe('nicht lesbar')
    expect(erklaerungInWorten([])).toBe('kein fester Heimweg')
    expect(erklaerungInWorten(woche)).toBe('Mo 15:00 allein · Mi 12:30 wird abgeholt')
  })
})

describe('Der Stand in Worten', () => {
  it('jeder Stand hat Worte — keiner zeigt sein Kennwort', () => {
    for (const status of ERKLAERUNG_STATUS) {
      const worte = statusInWorten(status)
      expect(worte, status).not.toBe(status)
      expect(worte).not.toContain('_')
      expect(worte.length).toBeGreaterThan(8)
    }
    expect(new Set(ERKLAERUNG_STATUS.map(statusInWorten)).size).toBe(ERKLAERUNG_STATUS.length)
  })
  it('GEGENPROBE: Ein Stand, den es nicht gibt, bleibt stehen, wie er ist', () => {
    expect(statusInWorten('vielleicht')).toBe('vielleicht')
  })
  it('die Grenze je Tag ist klein, aber nicht eins', () => {
    expect(ERKLAERUNG_JE_TAG).toBeGreaterThanOrEqual(3)
    expect(ERKLAERUNG_JE_TAG).toBeLessThanOrEqual(10)
  })
})

describe('Was das Programm dazu schreibt (Regel 5: kein Tag, keine Uhrzeit)', () => {
  const alle = [
    erklaerungAnEltern('Mia', false), erklaerungAnEltern('Mia', true),
    erklaerungAnLeitung(false), erklaerungAnLeitung(true), heimwegEntfaelltAnGruppe(),
    entscheidungAnEltern('Mia', 'uebernehmen', false), entscheidungAnEltern('Mia', 'ablehnen', false),
    entscheidungAnEltern('Mia', 'ablehnen', true), entscheidungAnEltern('Mia', 'uebernehmen', true),
  ]

  it('keine der Funktionen nimmt die Woche oder den Satz der Einrichtung entgegen', () => {
    expect(erklaerungAnEltern.length).toBe(2)
    expect(erklaerungAnLeitung.length).toBe(1)
    expect(heimwegEntfaelltAnGruppe.length).toBe(0)
    // Vorname, Entscheidung und OB etwas sofort entfiel — nicht was, nicht wann.
    expect(entscheidungAnEltern.length).toBe(3)
  })
  it('in keiner Nachricht steht ein Wochentag oder eine Uhrzeit', () => {
    for (const n of alle) {
      const text = `${n.titel} ${n.text}`
      for (const name of WOCHENTAG_NAMEN) expect(text).not.toContain(name)
      expect(text).not.toMatch(/\d{1,2}:\d{2}/)
      expect(text).not.toMatch(/\bmontags|dienstags|mittwochs|donnerstags|freitags\b/i)
    }
  })
  it('an Eltern mit dem Vornamen und mit „Sie"; an Leitung und Gruppe ohne Namen; die Gruppe wird geduzt', () => {
    for (const n of [alle[0], alle[1], alle[5], alle[6], alle[7], alle[8]]) {
      expect(`${n.titel} ${n.text}`).toContain('Mia')
      expect(n.text).not.toMatch(/\b(du|dein|deine|deiner|dir)\b/i)
    }
    for (const n of [alle[2], alle[3], alle[4]]) expect(`${n.titel} ${n.text}`).not.toContain('Mia')
    expect(alle[4].text).toContain('deiner Gruppe')
  })
  it('sagt den anderen Eltern, dass es erst mit der Einrichtung gilt — und was schon sofort', () => {
    expect(alle[0].text).toContain('gilt erst, wenn die Einrichtung')
    expect(alle[0].text).not.toContain('Ab sofort')
    expect(alle[1].text).toContain('Ab sofort gilt aber')
    expect(alle[1].text).toContain('allein')
  })
  it('auch die Leitung liest, wenn mit dem Einreichen schon ein „allein" entfallen ist — sonst hielte sie die Akte für unverändert', () => {
    expect(alle[3].text).toContain('schon entfallen')
    expect(alle[3].text).toContain('das gilt sofort')
    expect(alle[2].text).not.toContain('entfallen')
    expect(alle[2].text).toContain('übernehmen oder ablehnen')
  })
  it('GEGENPROBE: Übernommen und abgelehnt sind zwei verschiedene Nachrichten', () => {
    expect(alle[5].titel).not.toBe(alle[6].titel)
    expect(alle[5].text).toContain('übernommen')
    expect(alle[6].text).toContain('nicht übernommen')
    expect(alle[6].text).toContain('Es gilt weiter, was bisher galt')
  })
  it('war mit dem Einreichen schon ein „allein" entfallen, sagt die Ablehnung NICHT „es gilt weiter, was bisher galt" — das Entfallene bleibt entfallen', () => {
    expect(alle[7].text).toContain('bleibt entfallen')
    expect(alle[7].text).toContain('geht allein')
    expect(alle[7].text).not.toContain('Es gilt weiter, was bisher galt')
    // GEGENPROBE: Ohne das steht der einfache Satz da — und beim Übernehmen ändert es nichts.
    expect(alle[6].text).not.toContain('bleibt entfallen')
    expect(alle[8]).toEqual(alle[5])
  })
})

describe('Im Löschkonzept und in der Auskunft', () => {
  const art = KINDER_DATENARTEN.find(d => d.id === 'erklaerungen')!

  it('steht als eigene Datenart da — gelöscht, mit drei Fristen, in der Sprache der Eltern', () => {
    expect(art.modelle).toEqual(['KindErklaerung'])
    expect(art.behandlung).toBe('loeschen')
    expect(art.wann).toContain('zusammen mit den Stammdaten')
    expect(art.wann).toContain('Protokollfrist')
    expect(art.wann).toContain('mit dem Ende der Betreuung')
    expect(art.begruendung).toContain('gesetzt, nicht aus einem Gesetz hergeleitet')
    expect(`${art.bezeichnung} ${art.beschreibung} ${art.wann}`).not.toMatch(/KindErklaerung|status|userId/)
  })

  it('jedes Feld der Auskunft hat einen Namen', () => {
    const leser = lies('src/lib/kita/loeschkonzept.ts')
    const a = leser.indexOf('KindErklaerung: async id => {')
    const stueck = leser.slice(a, leser.indexOf('\n  },', a))
    const felder = Array.from(stueck.slice(stueck.indexOf('return {')).matchAll(/^\s{8}([a-zA-Z]+):/gm)).map(m => m[1])
    expect(felder).toEqual([
      'eingereichtAm', 'erklaertVon', 'unterschrift', 'wortlaut', 'erklaert', 'hinweise', 'sofortEntfallen',
      'stand', 'seit', 'grund',
    ])
    for (const feld of felder) expect(auskunftsfeldBekannt('erklaerungen', feld), feld).toBe(true)
    // Die Kennung des Kontos steht NICHT in der Auskunft — der Name steht in der Zeile.
    expect(stueck).not.toMatch(/userId|entschiedenVon/)
  })

  const lauf = lies('src/lib/kita/loeschkonzept.ts')
  it('der tägliche Lauf nennt die drei Stände, die nach der kurzen Frist gehen, beim Namen', () => {
    expect(lauf).toContain("customerId, status: { in: ['abgelehnt', 'zurueckgezogen', 'ersetzt'] },")
    expect(lauf).toContain('erledigtAm: { lt: protokollGrenze },')
    expect(lauf).toContain("where: { kindId: { in: beendetIds }, status: 'eingereicht' },")
  })
  it('GEGENPROBE: „alles außer übernommen" steht nirgends — ein neuer Stand fiele sonst von selbst unter die kurze Frist', () => {
    expect(lauf).not.toMatch(/status: \{ not: 'uebernommen' \}/)
    expect(lauf).not.toMatch(/status: \{ notIn:/)
    // Und die kurze Frist fasst „uebernommen" nicht an: In ihrer Liste steht es nicht.
    const kurz = lauf.slice(lauf.indexOf('7a ── §356'), lauf.indexOf('7b ── §346'))
    expect(kurz).toContain('db.kindErklaerung.deleteMany')
    expect(kurz).not.toContain("'uebernommen'")
    expect(kurz).not.toContain("'eingereicht'")
  })
})

describe('Wächter: Wer einen Heimweg schreiben kann', () => {
  const dateien = (ordner: string): string[] => readdirSync(join(process.cwd(), ordner)).flatMap(name => {
    const pfad = `${ordner}/${name}`
    if (statSync(join(process.cwd(), pfad)).isDirectory()) return name === '__tests__' ? [] : dateien(pfad)
    return /\.tsx?$/.test(name) ? [pfad] : []
  })
  const alle = dateien('src')
  const daten = lies('src/lib/kita/erklaerungsdaten.ts')
  const funktion = (name: string) => {
    const a = daten.indexOf(`export async function ${name}(`)
    expect(a, name).toBeGreaterThan(0)
    const e = daten.indexOf('\nexport ', a + 10)
    return daten.slice(a, e > a ? e : undefined)
  }

  it('es gibt GENAU EINE Stelle, die eine Zeile in `KindHeimweg` anlegt: `heimwegSchreiben`', () => {
    const anlegen = alle.filter(p => /kindHeimweg\s*\.\s*(create|createMany|update|updateMany|upsert)\(/.test(lies(p)))
    expect(anlegen).toEqual(['src/lib/kita/erklaerungsdaten.ts'])
    expect(daten.match(/kindHeimweg\s*\.\s*(create|createMany|update|updateMany|upsert)\(/g)).toHaveLength(1)
    expect(funktion('heimwegSchreiben')).toContain('await db.kindHeimweg.create(')
  })

  it('`heimwegSchreiben` rufen nur die Akte der Leitung und die Entscheidung — nie etwas aus dem Bereich der Eltern', () => {
    const rufer = alle.filter(p => p !== 'src/lib/kita/erklaerungsdaten.ts' && lies(p).includes('heimwegSchreiben('))
    expect(rufer).toEqual(['src/app/api/kita/kinder/[id]/heimweg/route.ts'])
    expect(daten.match(/heimwegSchreiben\(/g)).toHaveLength(2)      // die Erklärung der Funktion und EIN Aufruf
    expect(funktion('erklaerungEntscheiden')).toContain('await heimwegSchreiben(db, {')
    expect(funktion('erklaerungEinreichen')).not.toContain('heimwegSchreiben')
    expect(funktion('erklaerungZurueckziehen')).not.toContain('heimwegSchreiben')
    for (const p of alle.filter(x => x.startsWith('src/app/api/eltern/') || x.startsWith('src/app/eltern/'))) {
      expect(lies(p), p).not.toMatch(/heimwegSchreiben|erklaerungEntscheiden|kindHeimweg\s*\.\s*(create|update|upsert|delete)/)
    }
  })

  it('das Einreichen fasst die Tabelle nur auf EINE Art an: Es löscht „allein" an den Tagen, die sofort entfallen', () => {
    const f = funktion('erklaerungEinreichen')
    expect(f.match(/db\.kindHeimweg\.(?!findMany)/g)).toHaveLength(1)
    expect(f).toContain("where: { kindId: e.kindId, art: 'allein', wochentag: { in: sofort } },")
    expect(f).toContain('const sofort = sofortEntfallend(bisher, e.woche)')
    // Der Satz kommt vom Server, aus der geprüften Woche — nicht aus der Anfrage.
    expect(f).toContain('wortlautVerschluesselt: kitaVerschluesseln(heimwegWortlaut(k.kind.vorname, e.woche)),')
  })

  it('die Grenze je Tag gilt nicht für die sichere Richtung: Erst wird gefragt, was entfiele — gezählt wird nur, wenn nichts entfällt', () => {
    const f = funktion('erklaerungEinreichen')
    const sofort = f.indexOf('const sofort = sofortEntfallend(bisher, e.woche)')
    const nurDann = f.indexOf('if (sofort.length === 0) {')
    const zaehlen = f.indexOf('if (heuteSchon >= ERKLAERUNG_JE_TAG) {')
    const ersetzen = f.indexOf("data: { status: 'ersetzt', erledigtAm: jetzt },")
    expect(sofort).toBeGreaterThan(0)
    expect(nurDann).toBeGreaterThan(sofort)
    expect(zaehlen).toBeGreaterThan(nurDann)
    // Und abgewiesen wird, BEVOR irgendetwas geschrieben ist: Das Ersetzen steht dahinter.
    expect(ersetzen).toBeGreaterThan(zaehlen)
    expect(f.slice(0, zaehlen)).not.toMatch(/\.(update|updateMany|delete|deleteMany|create)\(/)
  })

  it('das Zurückziehen fasst die Tabelle gar nicht an — was sofort entfiel, kommt so nicht zurück', () => {
    expect(funktion('erklaerungZurueckziehen')).not.toContain('kindHeimweg')
  })

  it('alle drei schreiben unter der Sperre des Trägers — sie steht vor dem ersten Lesen', () => {
    for (const name of ['erklaerungEinreichen', 'erklaerungZurueckziehen', 'erklaerungEntscheiden']) {
      const f = funktion(name)
      const sperre = f.indexOf('await aktenfelderSperren(db, e.customerId)')
      const erstes = f.search(/await (db\.\w+\.\w+|kindInBetreuung)\(/)
      expect(sperre, name).toBeGreaterThan(0)
      expect(erstes, name).toBeGreaterThan(sperre)
    }
  })

  it('entschieden wird nur, was noch offen ist — und geschrieben erst nach dieser Frage und nach der Prüfung der Woche', () => {
    const f = funktion('erklaerungEntscheiden')
    const offen = f.indexOf("if (zeile.status !== 'eingereicht')")
    const beendet = f.indexOf('if (kind.betreuungBis && kind.betreuungBis < e.heute) return BEENDET')
    const pruefen = f.indexOf('heimwegPruefen(wocheAusInhalt(')
    const schreiben = f.indexOf('await heimwegSchreiben(db, {')
    expect(offen).toBeGreaterThan(0)
    expect(beendet).toBeGreaterThan(offen)
    expect(pruefen).toBeGreaterThan(beendet)
    expect(schreiben).toBeGreaterThan(pruefen)
    // Das Kind wird im Zugriff der Sitzung gesucht — ein Haus, das sie nicht sieht, ist „nicht gefunden".
    expect(f).toContain('locationId: { in: e.standortIds } }')
  })

  it('übernommen wird nur, wenn das erklärende Konto JETZT noch bestätigt sorgeberechtigt ist — ablehnen geht immer', () => {
    const f = funktion('erklaerungEntscheiden')
    const ablehnen = f.indexOf("if (e.aktion === 'ablehnen') {")
    const frage = f.indexOf("where: { kindId: kind.id, userId: zeile.userId, sorgeberechtigt: true, status: 'bestaetigt' },")
    const nein = f.indexOf('if (berechtigt === 0) {')
    const schreiben = f.indexOf('await heimwegSchreiben(db, {')
    expect(ablehnen).toBeGreaterThan(0)
    // Die Frage steht HINTER dem Ablehnen (das soll sie nicht aufhalten) und VOR dem Schreiben.
    expect(frage).toBeGreaterThan(ablehnen)
    expect(nein).toBeGreaterThan(frage)
    expect(schreiben).toBeGreaterThan(nein)
    expect(f.slice(nein, schreiben)).toContain("grund: 'nicht_mehr_berechtigt'")
  })
})

describe('Wächter: die Schnittstellen', () => {
  const einreichen = lies('src/app/api/eltern/heimweg/route.ts')
  const zurueck = lies('src/app/api/eltern/heimweg/[id]/route.ts')
  const liste = lies('src/app/api/kita/erklaerungen/route.ts')
  const entscheiden = lies('src/app/api/kita/erklaerungen/[id]/route.ts')

  it('erst die Regeln, dann das Kennwort, dann das Schreiben', () => {
    const post = einreichen.slice(einreichen.indexOf('export async function POST'))
    const stellen = ['heimwegPruefen(b.heimweg)', 'namePruefen(b.name,', 'kennwortBestaetigen(req, e, b.passwort,', 'erklaerungEinreichen({']
      .map(s => post.indexOf(s))
    expect(stellen.every(s => s > 0)).toBe(true)
    expect([...stellen].sort((a, b) => a - b)).toEqual(stellen)
  })

  it('das Kennwort prüft für Eltern nur noch EINE Stelle — beide Wege gehen hindurch', () => {
    const vollmacht = lies('src/app/api/eltern/kontakte/route.ts')
    expect(vollmacht).toContain('kennwortBestaetigen(req, e, b.passwort,')
    for (const quelle of [vollmacht, einreichen]) {
      expect(quelle).not.toMatch(/verifyPassword|zaehleFehlversuch|pruefeSperre/)
    }
    const helfer = lies('src/lib/kita/elternkennwort.ts')
    const sperre = helfer.indexOf('await pruefeSperre(kennung)')
    const vergleich = helfer.indexOf('await verifyPassword(')
    expect(sperre).toBeGreaterThan(0)
    expect(vergleich).toBeGreaterThan(sperre)
    expect(helfer).toContain('await zaehleFehlversuch(kennung)')
    expect(helfer).toContain("action: 'login_failed'")
  })

  it('zurückgezogen wird ohne Kennwort — und nur über die eigenen Kinder', () => {
    expect(zurueck).not.toContain('kennwortBestaetigen')
    expect(zurueck).toContain('kindIds: e.kinder.map(k => k.kindId)')
  })

  it('die Nachricht nach der Entscheidung erfährt, ob etwas sofort entfallen war', () => {
    expect(entscheiden).toContain('entscheidungMelden(ergebnis.kind, ergebnis.aktion, ergebnis.sofortEntfallen, getAppOrigin(req))')
  })

  it('entscheiden dürfen Leitung und Träger, nicht die Fachkraft', () => {
    expect(entscheiden).toContain('await requireKita(req, KITA_LEITUNG)')
    expect(liste).toContain('await requireKita(req, KITA_LEITUNG)')
    expect(`${entscheiden}${liste}`).not.toContain('KITA_TEAM')
  })

  it('die Liste über alle Häuser liest keinen Inhalt — den gibt es nur mit dem Kind, und das steht im Zugriffsprotokoll', () => {
    /*
     * §360 Das Lesen ist aus der Route nach `erklaerungsdaten.ts` gezogen
     * (`offeneErklaerungen`, `erklaerungenFuerLeitung`), weil die Übersicht
     * der Leitung und die Akte dasselbe brauchen. Hier stand der Blick in
     * die Route selbst (`const offen = await prisma.kindErklaerung…`); der
     * Wächter geht mit dem Quelltext mit: keine verschlüsselte Spalte und
     * kein Konto in der Liste — und die Route hält weiter fest, WAS geöffnet
     * wurde.
     */
    const daten = lies('src/lib/kita/erklaerungsdaten.ts')
    const offene = daten.slice(daten.indexOf('export async function offeneErklaerungen('), daten.indexOf('export async function erklaerungenFuerLeitung('))
    expect(offene).toContain("where: { customerId, status: 'eingereicht' }")
    expect(offene).not.toContain('Verschluesselt')
    expect(offene).not.toContain('userId')
    const ohneKind = liste.slice(liste.indexOf('const offen = await offeneErklaerungen('))
    expect(ohneKind).toContain("await zugriffFesthalten(k, 'uebersicht')")
    expect(liste.slice(0, liste.indexOf('const offen ='))).toContain("await zugriffFesthalten(k, 'kontakte', { kindId: kind.id })")
    // Die Route selbst fasst keine Tabelle mehr an.
    expect(liste).not.toContain('prisma.')
  })

  it('im Protokoll steht, welche Tage — nie die Woche, nie der Name, nie der Satz', () => {
    for (const quelle of [einreichen, zurueck, entscheiden]) {
      const details = Array.from(quelle.matchAll(/details: ([^\n]+(?:\n\s+[?:][^\n]+)*)/g)).map(m => m[1]).join(' ')
      expect(details.length).toBeGreaterThan(10)
      expect(details).not.toMatch(/woche|name|grund|wortlaut|hinweis/i)
    }
  })
})

/**
 * §360 Die Seite der Leitung — was sich rechnen lässt, und die Stellen im
 * Quelltext, an denen hängt, was sie vom Server bekommt.
 */
describe('§360 Was sich mit der Übernahme in der Akte ändert', () => {
  const kurz = (akte: Heimweg[], erklaert: Heimweg[]) =>
    heimwegAenderungen(akte, erklaert).map(a => `${a.wochentag} ${a.was}${a.neuAllein ? ' ALLEIN' : ''}${a.nurHinweis ? ' hinweis' : ''}`).join(' | ')

  it('ein Tag, der nur erklärt ist, ist neu — einer, der nur in der Akte steht, entfällt', () => {
    const a = heimwegAenderungen([tag(1, '15:00', 'abholung')], [tag(3, '12:30', 'abholung', 'mit Oma')])
    expect(a).toEqual([
      { wochentag: 1, was: 'entfaellt', vorher: tag(1, '15:00', 'abholung'), nachher: null, neuAllein: false, nurHinweis: false },
      { wochentag: 3, was: 'neu', vorher: null, nachher: tag(3, '12:30', 'abholung', 'mit Oma'), neuAllein: false, nurHinweis: false },
    ])
  })

  it('gleicher Tag mit anderer Uhrzeit oder anderer Art ist „anders" — mit anderem Hinweis auch, dann aber „nur der Hinweis"', () => {
    expect(kurz([tag(1, '15:00', 'abholung')], [tag(1, '15:30', 'abholung')])).toBe('1 anders')
    expect(kurz([tag(1, '15:00', 'allein')], [tag(1, '15:00', 'abholung')])).toBe('1 anders')
    expect(kurz([tag(1, '15:00', 'abholung', 'mit Oma')], [tag(1, '15:00', 'abholung', 'mit Opa')])).toBe('1 anders hinweis')
    expect(kurz([tag(1, '15:00', 'abholung', 'mit Oma')], [tag(1, '15:00', 'abholung')])).toBe('1 anders hinweis')
    // Uhrzeit UND Hinweis anders: nicht „nur der Hinweis".
    expect(kurz([tag(1, '15:00', 'abholung', 'mit Oma')], [tag(1, '15:30', 'abholung', 'mit Opa')])).toBe('1 anders')
  })

  it('was gleich ist, bleibt — ein leerer Hinweis ist dabei keiner', () => {
    expect(kurz([tag(2, '14:00', 'allein', 'bis zur Ecke')], [tag(2, '14:00', 'allein', 'bis zur Ecke')])).toBe('2 bleibt')
    expect(kurz([tag(2, '14:00', 'allein', null)], [{ wochentag: 2, um: '14:00', art: 'allein', hinweis: '' }])).toBe('2 bleibt')
    expect(heimwegAenderungen([tag(2, '14:00', 'allein')], [{ wochentag: 2, um: '14:00', art: 'allein', hinweis: '' }])[0].nachher?.hinweis).toBeNull()
  })

  it('„neu allein" steht GENAU dort, wo das Kind bisher nicht allein ging und es dann dürfte', () => {
    expect(kurz([], [tag(1, '15:00', 'allein')])).toBe('1 neu ALLEIN')
    expect(kurz([tag(1, '15:00', 'abholung')], [tag(1, '15:00', 'allein')])).toBe('1 anders ALLEIN')
    // Es ging schon allein — nur wann, ändert sich.
    expect(kurz([tag(1, '15:00', 'allein')], [tag(1, '16:00', 'allein')])).toBe('1 anders')
    expect(kurz([tag(1, '15:00', 'allein')], [tag(1, '15:00', 'abholung')])).toBe('1 anders')
    expect(kurz([tag(1, '15:00', 'allein')], [])).toBe('1 entfaellt')
    expect(kurz([], [tag(1, '15:00', 'abholung')])).toBe('1 neu')
  })

  it('die Tage kommen in der Reihenfolge der Woche, jeder einmal — gleich, wie die Zeilen hereinkommen', () => {
    const akte = [tag(5, '13:00', 'abholung'), tag(1, '15:00', 'allein')]
    const erklaert = [tag(3, '12:00', 'allein'), tag(1, '15:00', 'allein'), tag(2, '11:00', 'abholung')]
    expect(kurz(akte, erklaert)).toBe('1 bleibt | 2 neu | 3 neu ALLEIN | 5 entfaellt')
    // Die hereingegebenen Felder bleiben, wie sie waren.
    expect(akte.map(z => z.wochentag)).toEqual([5, 1])
  })

  it('eine Art, die es nicht gibt, gilt als „wird abgeholt" — im Zweifel geht kein Kind allein', () => {
    const a = heimwegAenderungen([{ wochentag: 1, um: '15:00', art: 'irgendwas' }], [{ wochentag: 1, um: '15:00', art: 'allein' }])
    expect(a[0].vorher?.art).toBe('abholung')
    expect(a[0].neuAllein).toBe(true)
    expect(heimwegAenderungen([], [{ wochentag: 1, um: '15:00', art: 'ALLEIN' }])[0]).toMatchObject({ was: 'neu', neuAllein: false })
  })

  it('aendertEtwas: Nur „bleibt" ist keine Änderung — und zwei leere Wochen ändern nichts', () => {
    expect(heimwegAenderungen([], [])).toEqual([])
    expect(aendertEtwas(heimwegAenderungen([], []))).toBe(false)
    expect(aendertEtwas(heimwegAenderungen([tag(1, '15:00', 'allein')], [tag(1, '15:00', 'allein')]))).toBe(false)
    expect(aendertEtwas(heimwegAenderungen([tag(1, '15:00', 'allein')], []))).toBe(true)
    expect(aendertEtwas(heimwegAenderungen([], [tag(1, '15:00', 'abholung')]))).toBe(true)
    expect(aendertEtwas(heimwegAenderungen([tag(1, '15:00', 'abholung', 'x')], [tag(1, '15:00', 'abholung', 'y')]))).toBe(true)
  })
})

describe('§360 Wächter: was die Seite der Leitung vom Server bekommt', () => {
  const daten = lies('src/lib/kita/erklaerungsdaten.ts')

  it('die Übersicht fragt nach den Erklärungen der Häuser, die sie gerade ZEIGT — nicht aller Häuser der Sitzung', () => {
    const quelle = lies('src/app/api/kita/uebersicht/route.ts')
    expect(quelle).toContain('const offeneErkl = await offeneErklaerungen(k.customerId, standorte, tag)')
    expect(quelle).toContain('offeneErklaerungen: offeneErkl,')
    expect(quelle).not.toContain('offeneErklaerungen(k.customerId, k.standortIds')
  })

  it('als „wartet" zählt nur, worüber sich noch entscheiden lässt: kein Kind, dessen Betreuung beendet ist — der Tag des Endes selbst gehört noch dazu', () => {
    const offene = daten.slice(daten.indexOf('export async function offeneErklaerungen('), daten.indexOf('export async function erklaerungenFuerLeitung('))
    expect(offene).toContain('OR: [{ betreuungBis: null }, { betreuungBis: { gte: heute } }],')
    // Dieselbe Grenze wie beim Entscheiden: Dort ist „beendet", was VOR heute endete.
    expect(daten).toContain('if (kind.betreuungBis && kind.betreuungBis < e.heute) return BEENDET')
    expect(lies('src/app/api/kita/erklaerungen/route.ts')).toContain('await offeneErklaerungen(k.customerId, k.standortIds, jetztImBetrieb().tag)')
  })

  it('die Akte bringt die Erklärungen mit — aus derselben Funktion wie die eigene Abfrage, und nur für Leitung und Träger', () => {
    const akte = lies('src/app/api/kita/kinder/[id]/route.ts')
    const get = akte.slice(akte.indexOf('export async function GET'), akte.indexOf('export async function PATCH'))
    expect(get).toContain('const k = await requireKita(req, KITA_LEITUNG)')
    expect(get).toContain('erklaerungenFuerLeitung(k.customerId, kind.id),')
    expect(get).toMatch(/\n    erklaerungen,\n/)
    expect(lies('src/app/api/kita/erklaerungen/route.ts')).toContain('const erklaerungen = await erklaerungenFuerLeitung(k.customerId, kind.id)')
  })

  it('die Kennung des Kontos geht nicht hinaus — an ihrer Stelle steht eine laufende Nummer, gezählt von der ÄLTESTEN Erklärung an', () => {
    const lesen = daten.slice(daten.indexOf('export async function erklaerungenFuerLeitung('), daten.indexOf('/** Der Name, unter dem die Einrichtung dieses Konto'))
    expect(lesen).toContain('const konten = Array.from(new Set([...zeilen].reverse().map(z => z.userId)))')
    expect(lesen).toContain('return zeilen.map(({ userId, ...z }) => ({')
    expect(lesen).toContain('zugang: konten.indexOf(userId) + 1,')
    // Gesucht wird der Kontakt an DIESEM Kind — nicht irgendein Kontakt des Kontos.
    expect(lesen).toContain('where: { kindId, userId: { in: konten } }')
  })
})

describe('§360 Hat ein anderer Zugang davor etwas anderes erklärt?', () => {
  // Wie die Akte sie liefert: die neueste zuerst.
  const e = (status: string, zugang: number, woche: Heimweg[] | null) => ({ status, zugang, woche })
  const MO_ALLEIN = [tag(1, '15:00', 'allein')], MO_ABGEHOLT = [tag(1, '15:00', 'abholung')]

  it('die Mutter erklärt „allein", der Vater danach „wird abgeholt": Bei der offenen des Vaters steht die ersetzte der Mutter', () => {
    const mutter = e('ersetzt', 1, MO_ALLEIN)
    expect(andereErklaerungDavor([e('eingereicht', 2, MO_ABGEHOLT), mutter])).toBe(mutter)
  })

  it('GEGENPROBE: Derselbe Zugang berichtigt sich selbst — das ist kein Widerspruch', () => {
    expect(andereErklaerungDavor([e('eingereicht', 1, MO_ABGEHOLT), e('ersetzt', 1, MO_ALLEIN)])).toBeNull()
  })

  it('GEGENPROBE: Beide erklären DASSELBE — auch das ist keiner; ein leerer Hinweis zählt dabei nicht als Unterschied', () => {
    expect(andereErklaerungDavor([e('eingereicht', 2, MO_ALLEIN), e('ersetzt', 1, [tag(1, '15:00', 'allein', '')])])).toBeNull()
  })

  it('berichtigt der Vater seine Erklärung noch einmal, bleibt die der Mutter im Blick — über sie hat niemand entschieden', () => {
    const mutter = e('ersetzt', 1, MO_ALLEIN)
    const liste = [e('eingereicht', 2, [tag(1, '16:00', 'abholung')]), e('ersetzt', 2, MO_ABGEHOLT), mutter]
    expect(andereErklaerungDavor(liste)).toBe(mutter)
  })

  it('von mehreren abweichenden die JÜNGSTE', () => {
    const juengere = e('ersetzt', 3, [tag(2, '12:00', 'abholung')])
    expect(andereErklaerungDavor([e('eingereicht', 2, MO_ABGEHOLT), juengere, e('ersetzt', 1, MO_ALLEIN)])).toBe(juengere)
  })

  it('eine Entscheidung beendet die Kette: Was davor ersetzt wurde, gehört zu einer Erklärung, über die entschieden ist', () => {
    for (const entschieden of ['uebernommen', 'abgelehnt', 'zurueckgezogen']) {
      expect(andereErklaerungDavor([e('eingereicht', 2, MO_ABGEHOLT), e(entschieden, 2, MO_ABGEHOLT), e('ersetzt', 1, MO_ALLEIN)])).toBeNull()
    }
  })

  it('lässt sich eine der beiden nicht lesen, steht der Hinweis da — im Zweifel', () => {
    const unlesbar = e('ersetzt', 1, null)
    expect(andereErklaerungDavor([e('eingereicht', 2, MO_ABGEHOLT), unlesbar])).toBe(unlesbar)
    const lesbar = e('ersetzt', 1, MO_ALLEIN)
    expect(andereErklaerungDavor([e('eingereicht', 2, null), lesbar])).toBe(lesbar)
  })

  it('wartet nichts, gibt es nichts zu vergleichen — auch wenn Ersetzte in der Liste stehen', () => {
    expect(andereErklaerungDavor([])).toBeNull()
    expect(andereErklaerungDavor([e('abgelehnt', 2, MO_ABGEHOLT), e('ersetzt', 1, MO_ALLEIN)])).toBeNull()
  })
})

describe('§360 Wächter: Übernommen wird von dem Stand der Akte aus, neben dem die Erklärung stand', () => {
  const daten = lies('src/lib/kita/erklaerungsdaten.ts')
  const entscheiden = daten.slice(daten.indexOf('export async function erklaerungEntscheiden('), daten.indexOf('/** Eine Erklärung, wie Eltern und Leitung sie sehen'))
  const route = lies('src/app/api/kita/erklaerungen/[id]/route.ts')

  it('die Schnittstelle verlangt die Fassung für das Übernehmen — und NUR dafür; eine, die keine ist, kommt gar nicht erst bis zur Datenbank', () => {
    const uebernehmen = route.slice(route.indexOf("if (b.aktion === 'uebernehmen') {"), route.indexOf("} else if (b.aktion === 'ablehnen') {"))
    const pflicht = uebernehmen.indexOf('if (!istFassung(b.fassung)) {')
    expect(pflicht).toBeGreaterThan(0)
    expect(uebernehmen.indexOf("grund: 'fassung_fehlt'")).toBeGreaterThan(pflicht)
    expect(uebernehmen.indexOf("aktion: 'uebernehmen', gesehen: b.fassung })")).toBeGreaterThan(uebernehmen.indexOf('{ status: 400 }'))
    const ablehnen = route.slice(route.indexOf("} else if (b.aktion === 'ablehnen') {"), route.indexOf('if (!ergebnis.ok) {'))
    expect(ablehnen).not.toContain('fassung')
  })

  it('verglichen wird unter der Sperre — nach allem, was die Erklärung selbst betrifft, und VOR dem Schreiben', () => {
    const sperre = entscheiden.indexOf('await aktenfelderSperren(db, e.customerId)')
    const ablehnen = entscheiden.indexOf("if (e.aktion === 'ablehnen') {")
    const berechtigt = entscheiden.indexOf('if (berechtigt === 0) {')
    const lesbar = entscheiden.indexOf('if (!p.ok) {')
    const vergleich = entscheiden.indexOf('if (e.gesehen !== await heimwegFassungLesen(db, kind.id)) {')
    const schreiben = entscheiden.indexOf('await heimwegSchreiben(db, {')
    expect(sperre).toBeGreaterThan(0)
    // Ablehnen kehrt vorher zurück: Es schreibt nichts in die Akte und braucht keinen Stand.
    expect(ablehnen).toBeGreaterThan(sperre)
    expect(berechtigt).toBeGreaterThan(ablehnen)
    expect(lesbar).toBeGreaterThan(berechtigt)
    expect(vergleich).toBeGreaterThan(lesbar)
    expect(schreiben).toBeGreaterThan(vergleich)
    expect(entscheiden.slice(vergleich, schreiben)).toContain("grund: 'inzwischen_geaendert'")
    // Die eine Stelle, die den Abdruck der Akte liest — dieselbe wie beim Speichern in der Akte (§357).
    expect(lies('src/app/api/kita/kinder/[id]/heimweg/route.ts')).toContain('if (gesehen !== await heimwegFassungLesen(db, kind.id)) {')
  })
})

describe('§360 Wächter: die Seite der Leitung', () => {
  const seite = lies('src/components/kita/Kindererklaerungen.tsx')
  const abschnitt = seite.slice(seite.indexOf('export function Kindererklaerungen('), seite.indexOf('function Wartende('))
  const wartende = seite.slice(seite.indexOf('function Wartende('), seite.indexOf('function Aenderungszeile('))
  const akte = lies('src/components/kita/Kinderverwaltung.tsx')

  it('mit dem Übernehmen geht die Fassung der Akte mit, GEGEN die verglichen wurde — beide kommen aus demselben Ladevorgang', () => {
    expect(abschnitt).toContain("body: JSON.stringify(aktion === 'uebernehmen' ? { aktion, fassung } : { aktion, grund }),")
    expect(wartende).toContain('heimwegAenderungen(akteAlsWoche(heimweg), offen.woche)')
    // Die Akte gibt Zeilen und Abdruck aus EINEM Objekt weiter.
    expect(akte).toMatch(/<Kindererklaerungen [^\n]*heimweg=\{a\.heimweg \?\? \[\]\}\n\s+fassung=\{a\.heimwegFassung \?\? ''\}/)
  })

  it('die Meldung gehört zum Abschnitt, nicht zum Kasten — sie bleibt stehen, wenn der Kasten mit dem Nachladen verschwindet', () => {
    expect(abschnitt).toContain("const [meldung, setMeldung] = useState('')")
    expect(abschnitt).toContain('data-kita="erklaerung-fehler"')
    expect(wartende).not.toContain('setMeldung')
    expect(abschnitt).toContain("if (r.body.grund === 'nicht_mehr_offen' || r.body.grund === 'inzwischen_geaendert') await onEntschieden(false)")
  })

  it('steht nach dem Nachladen eine ANDERE Erklärung im Kasten, sagt die Meldung das dazu — und nur dann', () => {
    // Die Meldung merkt sich, zu welcher Erklärung sie gehört …
    expect(abschnitt.indexOf('setMeldungZu(offen.id)')).toBeGreaterThan(abschnitt.indexOf("setMeldung(fehlertext(r.body, 'Die Entscheidung konnte nicht gespeichert werden.'))"))
    expect(abschnitt).toContain("setMeldung(''); setMeldungZu(''); setSendet(aktion)")
    // … und der Zusatz steht nur da, wenn JETZT eine wartet, die eine andere ist.
    expect(abschnitt).toContain('{offen && meldungZu && offen.id !== meldungZu && (')
    expect(abschnitt).toContain('data-kita="erklaerung-fehler-andere">Darunter steht die Erklärung, die JETZT wartet')
  })

  it('der Kasten ist an die Kennung der Erklärung gebunden: Ein Satz, der unter einer anderen getippt wurde, steht nicht unter dieser', () => {
    expect(abschnitt).toContain('<Wartende key={offen.id} ')
    expect(wartende).toContain("const [grund, setGrund] = useState('')")
  })

  it('wo das Kind damit neu allein gehen dürfte, fragt die Seite nach — und ohne Satz geht keine Ablehnung hinaus', () => {
    const uebernehmen = wartende.slice(wartende.indexOf('const uebernehmen = () => {'), wartende.indexOf('const ablehnen = () => {'))
    expect(uebernehmen.indexOf('if (neuAllein.length > 0) {')).toBeGreaterThan(0)
    expect(uebernehmen.indexOf('window.confirm(')).toBeLessThan(uebernehmen.indexOf("void onEntscheiden('uebernehmen')"))
    const ablehnen = wartende.slice(wartende.indexOf('const ablehnen = () => {'), wartende.indexOf('return ('))
    expect(ablehnen.indexOf('if (!g.ok) {')).toBeLessThan(ablehnen.indexOf("void onEntscheiden('ablehnen', g.grund)"))
    expect(ablehnen.slice(ablehnen.indexOf('if (!g.ok) {'), ablehnen.indexOf("void onEntscheiden('ablehnen', g.grund)"))).toContain('return')
  })

  it('nach einer Übernahme stößt die Akte das Neueinlesen des Heimwegs an — nach einer Ablehnung und nach einer Abweisung nicht', () => {
    expect(abschnitt).toContain("await onEntschieden(aktion === 'uebernehmen')")
    expect(akte).toContain("onEntschieden={geaendert => laden(geaendert ? ['heimweg'] : [])}")
    expect(akte).toContain("if (neu.includes('heimweg')) setHeimwegEinlesen(n => n + 1)")
    expect(akte).toContain('einlesen={heimwegEinlesen}')
  })

  it('… und der Abschnitt „Fester Heimweg" füllt auf diesen Anstoß nur neu, wenn dort nichts getippt ist', () => {
    const heimweg = lies('src/components/kita/Kinderheimweg.tsx')
    const ende = heimweg.indexOf('}, [kindId, stand, einlesen])')
    expect(ende).toBeGreaterThan(0)
    const fuellen = heimweg.slice(heimweg.indexOf('useEffect(() => {'), ende)
    const anstoss = fuellen.indexOf('if (eingelesen.current !== einlesen) {')
    expect(anstoss).toBeGreaterThan(0)
    expect(fuellen.indexOf('if (beruehrt.current) return')).toBeGreaterThan(anstoss)
    // Erst danach wird gefüllt — und mit dem Füllen gilt der Abschnitt wieder als unberührt.
    expect(fuellen.indexOf('beruehrt.current = false')).toBeGreaterThan(fuellen.indexOf('if (beruehrt.current) return'))
    expect(fuellen.indexOf('setEingaben(e)')).toBeGreaterThan(fuellen.indexOf('beruehrt.current = false'))
    // Jede Eingabe geht durch `setze` — dort wird der Abschnitt „berührt".
    const setze = heimweg.slice(heimweg.indexOf('const setze = '), heimweg.indexOf('const woche = tage'))
    expect(setze).toContain('beruehrt.current = true')
    expect(heimweg.match(/setEingaben\(/g)).toHaveLength(2)
  })

  it('die Übersicht zeigt, FÜR WEN etwas wartet — aus dem, was der Server dazu liefert, ohne eigenen Abruf', () => {
    const uebersicht = lies('src/components/kita/KitaLeitung.tsx')
    expect(uebersicht).toContain('data-kita="offene-erklaerungen"')
    // Kam dazu, nachdem die Gegenprobe L21 (der Block hinter `false &&`) hier unbemerkt blieb: Dass der
    // Block im Quelltext STEHT, heißt nicht, dass er gezeigt wird.
    expect(uebersicht).toContain('{(daten.offeneErklaerungen?.length ?? 0) > 0 && (')
    expect(uebersicht).toContain('onClick={() => onKindOeffnen(e.kindId)} data-kita="erklaerung-oeffnen"')
    expect(uebersicht).not.toContain('/api/kita/erklaerungen')
  })
})

describe('§361 Von welcher Woche das Formular der Eltern ausgeht', () => {
  const akte = [{ wochentag: 1, um: '15:00', art: 'allein', hinweis: 'mit Lena' }, { wochentag: 3, um: '13:00', art: 'abholung', hinweis: null }]

  it('wartet nichts: von dem, was in der Akte gilt', () => {
    expect(erklaerungAusgang(akte, null)).toEqual({ von: 'akte', woche: [tag(1, '15:00', 'allein', 'mit Lena'), tag(3, '13:00', 'abholung')] })
  })

  it('wartet die EIGENE Erklärung: von ihr — wer berichtigt, trägt nicht alles neu ein', () => {
    const eigene = { vonMir: true, woche: [tag(5, '12:00', 'abholung')] }
    expect(erklaerungAusgang(akte, eigene)).toEqual({ von: 'eigene', woche: [tag(5, '12:00', 'abholung')] })
  })

  it('wartet die Erklärung des ANDEREN Zugangs: von der Akte — nicht von dem, was der andere erklärt hat', () => {
    const andere = { vonMir: false, woche: [tag(1, '15:00', 'allein'), tag(2, '15:00', 'allein')] }
    const a = erklaerungAusgang(akte, andere)
    expect(a.von).toBe('akte')
    expect(a.woche.map(h => h.wochentag)).toEqual([1, 3])
  })

  it('die eigene Erklärung „kein fester Heimweg" ist ein Ausgang: das leere Formular, nicht die Akte', () => {
    expect(erklaerungAusgang(akte, { vonMir: true, woche: [] })).toEqual({ von: 'eigene', woche: [] })
  })

  it('lässt sich die eigene nicht lesen, geht es von der Akte aus — aus einem Lesefehler wird kein leeres Formular', () => {
    expect(erklaerungAusgang(akte, { vonMir: true, woche: null }).von).toBe('akte')
    expect(erklaerungAusgang(akte, { vonMir: true, woche: null }).woche).toHaveLength(2)
  })

  it('eine Art, die es nicht gibt, heißt im Formular „wird abgeholt" — und ein leerer Hinweis ist keiner', () => {
    const a = erklaerungAusgang([{ wochentag: 2, um: '14:00', art: 'irgendwas', hinweis: '' }], null)
    expect(a.woche).toEqual([tag(2, '14:00', 'abholung')])
  })
})

describe('§361 Was die Eltern vor der Unterschrift als Vergleich sehen', () => {
  const akte = [tag(1, '15:00', 'allein', 'mit Lena'), tag(3, '13:00', 'abholung'), tag(4, '12:00', 'abholung')]

  it('nennt nur die Tage, an denen sich etwas ändert — neu, anders und entfällt, in Worten', () => {
    const a = aenderungenFuerEltern(akte, [tag(1, '15:00', 'abholung', 'mit Lena'), tag(4, '12:00', 'abholung'), tag(5, '12:30', 'allein')])
    expect(a).toEqual([
      { wochentag: 1, sofort: true, text: '15:00 Uhr, wird abgeholt — bisher 15:00 Uhr, geht allein' },
      { wochentag: 3, sofort: false, text: 'entfällt — bisher 13:00 Uhr, wird abgeholt' },
      { wochentag: 5, sofort: false, text: 'neu: 12:30 Uhr, geht allein' },
    ])
  })

  it('ändert sich nichts, ist die Liste leer', () => {
    expect(aenderungenFuerEltern(akte, akte)).toEqual([])
  })

  it('ändert sich nur der Hinweis, steht genau das da — und sofort gilt davon nichts', () => {
    expect(aenderungenFuerEltern(akte, [tag(1, '15:00', 'allein', 'mit Tom'), tag(3, '13:00', 'abholung'), tag(4, '12:00', 'abholung')]))
      .toEqual([{ wochentag: 1, sofort: false, text: 'nur der Hinweis für die Gruppe ändert sich' }])
  })

  it('eine andere Uhrzeit für „allein" gilt NICHT sofort — das Kind geht weiter allein', () => {
    const a = aenderungenFuerEltern([tag(1, '15:00', 'allein')], [tag(1, '16:00', 'allein')])
    expect(a).toEqual([{ wochentag: 1, sofort: false, text: '16:00 Uhr, geht allein — bisher 15:00 Uhr, geht allein' }])
  })

  it('entfällt ein „allein" ganz, gilt das sofort; entfällt ein „wird abgeholt", wartet es', () => {
    const a = aenderungenFuerEltern([tag(1, '15:00', 'allein'), tag(2, '15:00', 'abholung')], [])
    expect(a.map(x => `${x.wochentag}:${x.sofort}`)).toEqual(['1:true', '2:false'])
    expect(a[0].text).toBe('entfällt — bisher 15:00 Uhr, geht allein')
  })

  it('„sofort" trägt genau die Tage, die beim Einreichen wirklich entfallen — dieselbe Regel wie der Server', () => {
    const wochen = [
      [], [tag(1, '15:00', 'allein')], [tag(1, '15:00', 'abholung')], [tag(1, '16:00', 'allein'), tag(2, '12:00', 'allein')],
      [tag(2, '12:00', 'abholung'), tag(3, '12:00', 'allein')], [tag(1, '15:00', 'allein'), tag(2, '12:00', 'allein'), tag(3, '12:00', 'allein')],
    ]
    for (const bisher of wochen) {
      for (const erklaert of wochen) {
        const vorschau = aenderungenFuerEltern(bisher, erklaert).filter(a => a.sofort).map(a => a.wochentag)
        expect(vorschau).toEqual(sofortEntfallend(bisher, erklaert))
      }
    }
  })
})

describe('§361 Die Sätze der Elternseite', () => {
  it('was sofort gilt, in einem Satz — ein Tag, zwei, drei; in der Reihenfolge der Woche', () => {
    expect(sofortInWorten('Mia', [1])).toBe('Am Montag geht Mia nicht mehr allein.')
    expect(sofortInWorten('Mia', [3, 1])).toBe('Am Montag und Mittwoch geht Mia nicht mehr allein.')
    expect(sofortInWorten('Mia', [5, 1, 3])).toBe('Am Montag, Mittwoch und Freitag geht Mia nicht mehr allein.')
  })

  it('die Bestätigung ohne etwas, das sofort gilt: Die Erklärung wartet, und bis dahin gilt, was eingetragen ist', () => {
    expect(eingereichtInWorten('Mia', { sofortEntfallen: [], ersetzt: 0 }))
      .toBe('Ihre Erklärung ist eingereicht. Sie gilt, sobald die Einrichtung sie übernommen hat — bis dahin gilt, was jetzt eingetragen ist.')
  })

  it('die Bestätigung nennt, was die ANTWORT des Servers als sofort entfallen meldet', () => {
    expect(eingereichtInWorten('Mia', { sofortEntfallen: [1, 3], ersetzt: 0 }))
      .toBe('Ihre Erklärung ist eingereicht. Schon jetzt gilt: Am Montag und Mittwoch geht Mia nicht mehr allein. '
        + 'Alles andere gilt, sobald die Einrichtung die Erklärung übernommen hat.')
  })

  it('wurde eine wartende Erklärung ersetzt, steht das dabei — in beiden Fassungen', () => {
    expect(eingereichtInWorten('Mia', { sofortEntfallen: [], ersetzt: 1 })).toMatch(/eingetragen ist\. Die Erklärung, die bisher wartete, ist damit ersetzt\.$/)
    expect(eingereichtInWorten('Mia', { sofortEntfallen: [2], ersetzt: 1 })).toMatch(/übernommen hat\. Die Erklärung, die bisher wartete, ist damit ersetzt\.$/)
    expect(eingereichtInWorten('Mia', { sofortEntfallen: [], ersetzt: 0 })).not.toContain('ersetzt')
  })

  it('aus einer Antwort, die sich nicht lesen lässt, wird kein Tag: Die Seite behauptet nichts, was der Server nicht gesagt hat', () => {
    const ohne = eingereichtInWorten('Mia', {})
    expect(eingereichtInWorten('Mia', { sofortEntfallen: 'Montag', ersetzt: 'ja' })).toBe(ohne)
    expect(eingereichtInWorten('Mia', { sofortEntfallen: [0, 8, 1.5, '1', null] })).toBe(ohne)
    expect(ohne).not.toContain('Schon jetzt')
  })
})

describe('§361 Wächter: die Seite der Eltern', () => {
  const seite = lies('src/components/eltern/ElternHeimweg.tsx')
  const kinder = lies('src/components/eltern/MeineKinder.tsx')

  it('der Satz vor der Unterschrift und die Prüfung der Woche kommen aus denselben Funktionen wie beim Server', () => {
    expect(seite).toContain('{p.ok ? heimwegWortlaut(vorname, p.woche) : \'\'}')
    expect(lies('src/lib/kita/erklaerungsdaten.ts')).toContain('heimwegWortlaut(k.kind.vorname, e.woche)')
    expect(seite).toContain('const p = heimwegPruefen(tage.filter(w => eingaben[w]?.an)')
    expect(lies('src/app/api/eltern/heimweg/route.ts')).toContain('const p = heimwegPruefen(b.heimweg)')
    // Gesendet wird die GEPRÜFTE Woche — dieselbe, aus der der Satz gebaut ist.
    expect(seite).toContain('einreichen({ kindId: stand.kindId, heimweg: p.woche, name, passwort })')
  })

  it('ein neuer Tag heißt zuerst „wird abgeholt" — der Haken allein erklärt kein „geht allein"', () => {
    expect(seite).toContain("const LEER: Eingabe = { an: false, um: '15:00', art: 'abholung', hinweis: '' }")
    // … und in der Auswahl steht „wird abgeholt" oben.
    expect(seite.indexOf('<option value="abholung">wird abgeholt</option>')).toBeGreaterThan(0)
    expect(seite.indexOf('<option value="allein">geht allein</option>')).toBeGreaterThan(seite.indexOf('<option value="abholung">wird abgeholt</option>'))
  })

  it('in Schritt zwei gibt es kein Feld der Woche — und „Woche ändern" leert Namen und Kennwort', () => {
    const zwei = seite.slice(seite.indexOf('data-eltern="erklaerformular" data-schritt="2"'))
    expect(seite.indexOf('data-eltern="erklaerformular" data-schritt="2"')).toBeGreaterThan(0)
    expect(zwei).not.toContain('setze(')
    expect(zwei).toContain("onClick={() => { setSchritt(1); setName(''); setPasswort(''); setFehler('') }}")
  })

  it('gefüllt wird beim ÖFFNEN, nicht bei jedem Nachladen: Was getippt ist, bleibt', () => {
    const ende = seite.indexOf('  }, [kindId])')
    expect(ende).toBeGreaterThan(0)
    const fuellen = seite.slice(seite.indexOf('  useEffect(() => {'), ende)
    expect(seite.indexOf('  useEffect(() => {')).toBeGreaterThan(0)
    expect(fuellen).toContain('const s = standJetzt.current')
    expect(fuellen).toContain('erklaerungAusgang(s?.heimweg ?? [], s?.offen ?? null)')
    expect(fuellen).toContain("setSchritt(1); setName(''); setPasswort(''); setFehler('')")
    // Es gibt nur diese eine Stelle, an der die Zeilen als Ganzes gesetzt werden.
    expect(seite.match(/setEingaben\(/g)).toHaveLength(2)
  })

  it('ein falsches Kennwort bleibt nicht im Feld; die Bestätigung kommt aus der Antwort des Servers', () => {
    expect(seite).toContain("if (r.status === 401) setPasswort('')")
    expect(seite).toContain('if (r.ok) { await onFertig(eingereichtInWorten(vorname, r.body)); return }')
  })

  it('„NICHT eingereicht" steht nur da, wo es feststeht — keine Antwort ist nicht „nicht eingereicht"', () => {
    const senden = seite.slice(seite.indexOf('  const senden = async () => {'), seite.indexOf('  const ersetzt = offen && ('))
    expect(seite.indexOf('  const senden = async () => {')).toBeGreaterThan(0)
    // Vor dem Absenden: Der Browser meldet selbst „kein Netz".
    const vorher = senden.indexOf('navigator.onLine === false) { setFehler(KEIN_NETZ); return }')
    expect(vorher).toBeGreaterThan(0)
    expect(senden.indexOf('await einreichen(')).toBeGreaterThan(vorher)
    // Danach: Nur die Antwort „offline" (sie kommt vom Telefon selbst) heißt „nicht eingereicht".
    expect(senden).toMatch(/r\.status === 503 && r\.body\.error === 'offline'\s+\? KEIN_NETZ\s+: r\.status === 0/)
    expect(senden).toContain("'Keine Antwort — ob die Erklärung angekommen ist, steht nicht fest.")
    expect(seite).toContain("const KEIN_NETZ = 'Kein Netz — die Erklärung ist NICHT eingereicht.")
  })

  it('ohne einen Namen, den die Einrichtung führt, lässt sich nicht unterschreiben — und das steht da', () => {
    expect(seite).toContain('disabled={sendet || !p.ok || !stand.meinName || !name.trim() || !passwort}')
    expect(seite).toContain('data-eltern="erklaerung-kein-name"')
  })

  it('zurückziehen lässt sich nur die EIGENE wartende Erklärung — bei der des anderen steht, warum nicht', () => {
    const kasten = seite.slice(seite.indexOf('data-eltern="erklaerung-wartet"'), seite.indexOf('{letzte && ('))
    expect(seite.indexOf('data-eltern="erklaerung-wartet"')).toBeGreaterThan(0)
    const eigene = kasten.indexOf('{offen.vonMir\n            ? (')
    expect(eigene).toBeGreaterThan(0)
    expect(kasten.indexOf('data-eltern="erklaerung-zurueckziehen"')).toBeGreaterThan(eigene)
    expect(kasten.indexOf('data-eltern="erklaerung-nicht-meine"')).toBeGreaterThan(kasten.indexOf('data-eltern="erklaerung-zurueckziehen"'))
    expect(seite.match(/data-eltern="erklaerung-zurueckziehen"/g)).toHaveLength(1)
  })

  it('ein misslungenes Nachladen räumt ein offenes Formular nicht ab — und beim Schließen gilt das Laden wieder', () => {
    const laden = kinder.slice(kinder.indexOf('  const laden = useCallback(async () => {'), kinder.indexOf('  useEffect(() => { void laden() }, [laden])'))
    expect(kinder.indexOf('  const laden = useCallback(async () => {')).toBeGreaterThan(0)
    const schutz = laden.indexOf('if (!r.ok && formOffen.current) { setLaedt(false); return }')
    expect(schutz).toBeGreaterThan(0)
    // VOR allem, was die Ansicht wechselt („kein Netz", „nicht erreichbar").
    expect(laden.indexOf('setOhneNetz(true)')).toBeGreaterThan(schutz)
    expect(laden.indexOf('setDaten(null)')).toBeGreaterThan(schutz)
    // Kommt nur die zweite Antwort nicht, verliert das offene Formular sein Kind nicht.
    expect(laden).toContain('else if (!formOffen.current) setHeimwege(null)')
    expect(kinder).toContain('const erklaerungZu = () => { formOffen.current = false; setErklaerenFuer(null) }')
    expect(kinder).toContain('onSchliessen={() => { erklaerungZu(); void laden() }}')
    expect(kinder).toContain('onFertig={async text => { erklaerungZu(); setMeldung({ text, gut: true }); await laden() }}')
  })

  it('„offen" heißt: Das Formular STEHT da — verliert es sein Kind, ist es zu und geht nicht von selbst wieder auf', () => {
    // Der Zeiger folgt dem, was gezeichnet wird, nicht dem, was jemand geöffnet hat.
    expect(kinder).toContain('const erklaerenStand = erklaerenFuer ? heimwege?.find(x => x.kindId === erklaerenFuer) ?? null : null')
    expect(kinder).toContain('formOffen.current = erklaerenStand !== null')
    expect(kinder).not.toContain('formOffen.current = erklaerenFuer !== null')
    // … und das Formular bekommt genau dieses Kind, kein zweites Mal gesucht.
    expect(kinder).toContain('stand={erklaerenStand}')
    // Ohne Kind wird das Öffnen zurückgenommen — sonst ginge das Formular wieder auf, sobald das Kind zurückkäme.
    const stelle = kinder.indexOf('if (erklaerenFuer !== null && erklaerenStand === null) setErklaerenFuer(null)')
    expect(stelle).toBeGreaterThan(0)
    expect(kinder.slice(stelle, stelle + 200)).toContain('}, [erklaerenFuer, erklaerenStand])')
  })

  it('Route und Seite teilen sich die Form der Antwort (`HeimwegFuerEltern`)', () => {
    expect(lies('src/app/api/eltern/heimweg/route.ts')).toContain('kinder: kinder.map((kind): HeimwegFuerEltern => {')
    expect(kinder).toContain('useState<HeimwegFuerEltern[] | null>(null)')
    expect(seite).toContain('stand: HeimwegFuerEltern | null')
  })
})
