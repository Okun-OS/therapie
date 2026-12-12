import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  ABSTIMMUNG, abstimmungPruefen, antwortAus, antwortInWorten, antwortPruefen, auszaehlen, fragenGleich,
  fragenPruefen, gestellteFragen, istGestellt, neueKennung, stichtagVon, type Frage,
} from '../kita/abstimmung'
import { KINDER_DATENARTEN, AUFGERAEUMTE_MODELLE } from '../kita/loeschkonzept'
import { auskunftsfeldBekannt, auskunftswert } from '../kita/auskunftsworte'
import { ZUGRIFFSARTEN } from '../kita/zugriffsarten'

/**
 * §348 Die Regeln der Abstimmungen — was eine Frage sein darf, wann eine
 * Folgefrage gestellt ist, was als Antwort gilt, und was die Schnittstellen
 * damit tun müssen.
 */

const HEUTE = '2026-12-10'
const lies = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')

const o = (id: string, text: string) => ({ id, text })
/** „Kommt Ihr Kind mit?" → bei „Ja" die Folgefrage nach dem Essen (mehrere), dazu eine freiwillige Frage. */
const ROH = [
  { id: 'kommt', text: 'Kommt Ihr Kind mit?', art: 'eine', pflicht: true, optionen: [o('ja00', 'Ja'), o('nein', 'Nein')] },
  {
    id: 'essen', text: 'Was isst es?', art: 'mehrere', pflicht: true,
    optionen: [o('brot', 'Brot'), o('obst', 'Obst'), o('saft', 'Saft')], wenn: { frage: 'kommt', option: 'ja00' },
  },
  { id: 'hilfe', text: 'Können Sie helfen?', art: 'eine', pflicht: false, optionen: [o('auf0', 'Aufbau'), o('ab00', 'Abbau')] },
]
const FRAGEN = (() => {
  const p = fragenPruefen(ROH)
  if (!p.ok) throw new Error(p.text)
  return p.wert
})()
const eingabe = (mehr: Record<string, unknown> = {}) => ({ titel: 'Sommerfest', bisTag: '2026-12-20', fragen: ROH, ...mehr })
const text = (p: { ok: boolean; text?: string }) => (p.ok ? '(angenommen)' : p.text)

describe('Was eine Frage sein darf', () => {
  it('nimmt drei Fragen an und bringt sie in EINE Form — ohne Bedingung steht „wenn: null" da', () => {
    expect(FRAGEN).toHaveLength(3)
    expect(FRAGEN[0]).toEqual({
      id: 'kommt', text: 'Kommt Ihr Kind mit?', art: 'eine', pflicht: true,
      optionen: [{ id: 'ja00', text: 'Ja' }, { id: 'nein', text: 'Nein' }], wenn: null,
    })
    expect(FRAGEN[1].wenn).toEqual({ frage: 'kommt', option: 'ja00' })
  })

  it('schneidet Leerraum ab und lässt weg, was nicht dazugehört', () => {
    const p = fragenPruefen([{ ...ROH[0], text: '  Kommt es?  ', extra: 'x', optionen: [{ id: 'ja00', text: ' Ja ', farbe: 'rot' }, o('nein', 'Nein')] }])
    expect(p.ok && p.wert[0]).toEqual({
      id: 'kommt', text: 'Kommt es?', art: 'eine', pflicht: true,
      optionen: [{ id: 'ja00', text: 'Ja' }, { id: 'nein', text: 'Nein' }], wenn: null,
    })
  })

  const mit = (aenderung: Record<string, unknown>, stelle = 0) => ROH.map((f, i) => (i === stelle ? { ...f, ...aenderung } : f))
  const FAELLE: [string, unknown, RegExp][] = [
    ['keine Liste', 'x', /mindestens eine Frage/],
    ['keine Frage', [], /mindestens eine Frage/],
    ['elf Fragen', Array.from({ length: 11 }, (_, i) => ({ ...ROH[0], id: `frage${i}` })), /höchstens 10 Fragen/],
    ['eine Frage, die kein Objekt ist', [ROH[0], 'x'], /Frage 2 ist nicht lesbar/],
    ['eine Kennung mit Großbuchstaben', mit({ id: 'Kommt' }), /keine gültige Kennung/],
    ['eine zu kurze Kennung', mit({ id: 'abc' }), /keine gültige Kennung/],
    ['dieselbe Kennung zweimal', mit({ id: 'kommt' }, 2), /dieselbe Kennung/],
    ['ein Text aus zwei Zeichen', mit({ text: 'Ja' }), /braucht einen Text/],
    ['ein Text aus 201 Zeichen', mit({ text: 'x'.repeat(201) }), /zu lang/],
    ['eine unbekannte Art', mit({ art: 'text' }), /Eine Antwort oder mehrere/],
    ['„pflicht" als Wort', mit({ pflicht: 'ja' }), /ja oder nein/],
    ['eine einzige Möglichkeit', mit({ optionen: [o('ja00', 'Ja')] }), /mindestens 2 Möglichkeiten/],
    ['elf Möglichkeiten', mit({ optionen: Array.from({ length: 11 }, (_, i) => o(`opt${i}0`, `M ${i}`)) }), /höchstens 10 Möglichkeiten/],
    ['eine Möglichkeit ohne gültige Kennung', mit({ optionen: [o('ja', 'Ja'), o('nein', 'Nein')] }), /keine gültige Kennung/],
    ['zwei Möglichkeiten mit derselben Kennung', mit({ optionen: [o('ja00', 'Ja'), o('ja00', 'Nein')] }), /dieselbe Kennung/],
    ['eine leere Möglichkeit', mit({ optionen: [o('ja00', '  '), o('nein', 'Nein')] }), /ist leer/],
    ['eine Möglichkeit aus 81 Zeichen', mit({ optionen: [o('ja00', 'x'.repeat(81)), o('nein', 'Nein')] }), /zu lang/],
    ['dieselbe Möglichkeit zweimal, anders geschrieben', mit({ optionen: [o('ja00', 'Ja'), o('nein', 'JA')] }), /steht zweimal da/],
    ['eine Bedingung an einer SPÄTEREN Frage', mit({ wenn: { frage: 'hilfe', option: 'auf0' } }, 1), /die vor ihr steht/],
    ['eine Bedingung an sich selbst', mit({ wenn: { frage: 'essen', option: 'brot' } }, 1), /die vor ihr steht/],
    ['eine Bedingung an einer Möglichkeit, die es nicht gibt', mit({ wenn: { frage: 'kommt', option: 'viel' } }, 1), /nicht gibt/],
    ['eine Bedingung, die kein Objekt ist', mit({ wenn: 'kommt' }, 1), /Bedingung ist nicht lesbar/],
  ]
  it.each(FAELLE)('lehnt ab: %s', (_name, roh, muster) => {
    const p = fragenPruefen(roh)
    expect(p.ok).toBe(false)
    expect(text(p)).toMatch(muster)
  })

  it('GEGENPROBE an den Grenzen: 10 Fragen, 10 Möglichkeiten, 200 und 80 Zeichen, eine Kennung aus 24 Zeichen', () => {
    expect(fragenPruefen(Array.from({ length: 10 }, (_, i) => ({ ...ROH[0], id: `frage${i}` }))).ok).toBe(true)
    // An der dritten Frage — an der ersten hängt die Folgefrage, und mit zehn neuen Möglichkeiten gäbe es ihre nicht mehr.
    expect(fragenPruefen(mit({ optionen: Array.from({ length: 10 }, (_, i) => o(`opt${i}0`, `M ${i}`)) }, 2)).ok).toBe(true)
    expect(fragenPruefen(mit({ text: 'x'.repeat(200) })).ok).toBe(true)
    expect(fragenPruefen(mit({ optionen: [o('ja00', 'x'.repeat(80)), o('nein', 'Nein')] })).ok).toBe(true)
    expect(fragenPruefen(mit({ id: 'a'.repeat(24) }, 2)).ok).toBe(true)
    expect(text(fragenPruefen(mit({ id: 'a'.repeat(25) }, 2)))).toMatch(/keine gültige Kennung/)
  })

  it('eine neue Kennung hat die Form, die der Server annimmt — und ist jedes Mal eine andere', () => {
    const viele = Array.from({ length: 200 }, neueKennung)
    expect(viele.every(k => /^[a-z0-9]{8}$/.test(k))).toBe(true)
    expect(new Set(viele).size).toBe(200)
  })

  it('zwei Fassungen sind gleich, wenn nichts anders ist — und verschieden bei einem einzigen Buchstaben', () => {
    const noch = fragenPruefen(JSON.parse(JSON.stringify(ROH)))
    expect(noch.ok && fragenGleich(FRAGEN, noch.wert)).toBe(true)
    const anders = fragenPruefen(ROH.map((f, i) => (i === 0 ? { ...f, optionen: [o('ja00', 'Ja!'), o('nein', 'Nein')] } : f)))
    expect(anders.ok && fragenGleich(FRAGEN, anders.wert)).toBe(false)
    const pflicht = fragenPruefen(ROH.map((f, i) => (i === 2 ? { ...f, pflicht: true } : f)))
    expect(pflicht.ok && fragenGleich(FRAGEN, pflicht.wert)).toBe(false)
  })

  it('gleich bleibt gleich, wenn die Felder in ANDERER Reihenfolge stehen — so kommen sie aus der Datenbank zurück', () => {
    // Die erste Fassung verglich Zeichenketten; damit war eine gespeicherte Fassung nie gleich der eingegebenen.
    const ausDerDatenbank = FRAGEN.map(f => ({
      wenn: f.wenn ? { option: f.wenn.option, frage: f.wenn.frage } : null,
      optionen: f.optionen.map(x => ({ text: x.text, id: x.id })),
      pflicht: f.pflicht, text: f.text, art: f.art, id: f.id,
    }))
    expect(JSON.stringify(ausDerDatenbank)).not.toBe(JSON.stringify(FRAGEN))
    expect(fragenGleich(FRAGEN, ausDerDatenbank)).toBe(true)
    expect(fragenGleich(ausDerDatenbank, FRAGEN)).toBe(true)
  })

  it('verschieden ist: eine Frage mehr, eine Möglichkeit mehr, eine andere Reihenfolge, eine andere Bedingung, eine andere Art', () => {
    const anders = (wie: (f: Frage[]) => Frage[]) => fragenGleich(FRAGEN, wie(JSON.parse(JSON.stringify(FRAGEN))))
    expect(anders(f => f)).toBe(true)
    expect(anders(f => [...f, { ...f[2], id: 'neu0' }])).toBe(false)
    expect(anders(f => f.slice(0, 2))).toBe(false)
    expect(anders(f => { f[2].optionen.push({ id: 'neu0', text: 'Neu' }); return f })).toBe(false)
    expect(anders(f => { f[2].optionen.reverse(); return f })).toBe(false)
    expect(anders(f => { f[1].wenn = { frage: 'kommt', option: 'nein' }; return f })).toBe(false)
    expect(anders(f => { f[1].wenn = null; return f })).toBe(false)
    expect(anders(f => { f[0].art = 'mehrere'; return f })).toBe(false)
    expect(anders(f => { f[0].id = 'kommt2'; return f })).toBe(false)
  })
})

describe('Was eine Abstimmung sein darf', () => {
  it('nimmt die kleinste an — ohne Beschreibung, ohne Gruppen (das ganze Haus)', () => {
    const p = abstimmungPruefen(eingabe(), HEUTE)
    expect(p.ok && p.wert).toMatchObject({ titel: 'Sommerfest', beschreibung: null, unitIds: [], bisTag: '2026-12-20' })
    expect(p.ok && p.wert.fragen).toEqual(FRAGEN)
  })

  it('nennt jede Gruppe nur einmal, und eine leere Beschreibung ist keine', () => {
    const p = abstimmungPruefen(eingabe({ unitIds: ['g1', 'g2', 'g1'], beschreibung: '   ' }), HEUTE)
    expect(p.ok && p.wert.unitIds).toEqual(['g1', 'g2'])
    expect(p.ok && p.wert.beschreibung).toBeNull()
  })

  const FAELLE: [string, Record<string, unknown>, RegExp][] = [
    ['ein Titel aus zwei Zeichen', { titel: 'ab' }, /braucht einen Titel/],
    ['ein Titel aus 121 Zeichen', { titel: 'x'.repeat(121) }, /Titel ist zu lang/],
    ['eine Beschreibung aus 1001 Zeichen', { beschreibung: 'x'.repeat(1001) }, /Beschreibung ist zu lang/],
    ['eine Beschreibung, die eine Zahl ist', { beschreibung: 7 }, /nicht lesbar/],
    ['Gruppen als Wort', { unitIds: 'g1' }, /Gruppen sind nicht lesbar/],
    ['eine leere Gruppe', { unitIds: ['g1', ''] }, /Gruppen sind nicht lesbar/],
    ['kein letzter Tag', { bisTag: undefined }, /Bis wann/],
    ['ein Tag, den es nicht gibt', { bisTag: '2026-02-30' }, /Bis wann/],
    ['ein letzter Tag gestern', { bisTag: '2026-12-09' }, /Vergangenheit/],
    ['ein letzter Tag in 366 Tagen', { bisTag: '2027-12-11' }, /mehr als ein Jahr/],
    ['keine Fragen', { fragen: [] }, /mindestens eine Frage/],
  ]
  it.each(FAELLE)('lehnt ab: %s', (_name, mehr, muster) => {
    const p = abstimmungPruefen(eingabe(mehr), HEUTE)
    expect(p.ok).toBe(false)
    expect(text(p)).toMatch(muster)
  })

  it('GEGENPROBE an den Grenzen: heute und in 365 Tagen gehen, 120 und 1000 Zeichen auch', () => {
    expect(abstimmungPruefen(eingabe({ bisTag: HEUTE }), HEUTE).ok).toBe(true)
    expect(abstimmungPruefen(eingabe({ bisTag: '2027-12-10' }), HEUTE).ok).toBe(true)
    expect(abstimmungPruefen(eingabe({ titel: 'x'.repeat(120), beschreibung: 'y'.repeat(1000) }), HEUTE).ok).toBe(true)
  })

  it('beim Ändern darf der letzte Tag stehen bleiben, auch wenn er vorbei ist — ein NEUER liegt nie in der Vergangenheit', () => {
    expect(abstimmungPruefen(eingabe({ bisTag: '2026-11-30' }), HEUTE, '2026-11-30').ok).toBe(true)
    expect(text(abstimmungPruefen(eingabe({ bisTag: '2026-12-01' }), HEUTE, '2026-11-30'))).toMatch(/Vergangenheit/)
    // Wieder öffnen heißt: einen neuen letzten Tag setzen, heute oder später.
    expect(abstimmungPruefen(eingabe({ bisTag: '2026-12-15' }), HEUTE, '2026-11-30').ok).toBe(true)
  })
})

describe('Wann eine Folgefrage gestellt ist, und was als Antwort gilt', () => {
  const [kommt, essen, hilfe] = FRAGEN as [Frage, Frage, Frage]

  it('die Folgefrage ist gestellt, wenn die Möglichkeit angekreuzt ist — sonst nicht', () => {
    expect(istGestellt(kommt, {})).toBe(true)
    expect(istGestellt(essen, {})).toBe(false)
    expect(istGestellt(essen, { kommt: ['nein'] })).toBe(false)
    expect(istGestellt(essen, { kommt: ['ja00'] })).toBe(true)
    expect(istGestellt(hilfe, {})).toBe(true)
  })

  it('nimmt „Ja" mit Essen an — in der Reihenfolge der Möglichkeiten, nicht der des Ankreuzens', () => {
    const p = antwortPruefen(FRAGEN, { kommt: ['ja00'], essen: ['saft', 'brot'] })
    expect(p.ok && p.wert).toEqual({ kommt: ['ja00'], essen: ['brot', 'saft'] })
  })

  it('bei „Nein" ist die Folgefrage nicht gestellt: Sie muss nicht beantwortet sein, und was zu ihr mitkommt, fällt weg', () => {
    expect(antwortPruefen(FRAGEN, { kommt: ['nein'] })).toEqual({ ok: true, wert: { kommt: ['nein'] } })
    expect(antwortPruefen(FRAGEN, { kommt: ['nein'], essen: ['obst'] })).toEqual({ ok: true, wert: { kommt: ['nein'] } })
  })

  it('eine freiwillige Frage darf leer bleiben — und steht dann nicht in der Antwort', () => {
    const p = antwortPruefen(FRAGEN, { kommt: ['nein'], hilfe: [] })
    expect(p.ok && Object.keys(p.wert)).toEqual(['kommt'])
    const mit = antwortPruefen(FRAGEN, { kommt: ['nein'], hilfe: ['ab00'] })
    expect(mit.ok && mit.wert).toEqual({ kommt: ['nein'], hilfe: ['ab00'] })
  })

  const FAELLE: [string, unknown, RegExp][] = [
    ['keine Antwort', null, /nicht lesbar/],
    ['eine Liste statt eines Objekts', [['ja00']], /nicht lesbar/],
    ['nichts angekreuzt', {}, /Bitte beantworten Sie „Kommt Ihr Kind mit\?"/],
    ['die Pflichtfrage leer', { kommt: [], hilfe: ['auf0'] }, /Bitte beantworten Sie „Kommt Ihr Kind mit\?"/],
    ['die gestellte Folgefrage leer', { kommt: ['ja00'] }, /Bitte beantworten Sie „Was isst es\?"/],
    ['zwei Kreuze bei „eine Antwort"', { kommt: ['ja00', 'nein'], essen: ['brot'] }, /nur eine Antwort möglich/],
    ['eine Frage, die es nicht gibt', { kommt: ['nein'], wetter: ['gut0'] }, /passt nicht zu dieser Abstimmung/],
    ['eine Möglichkeit, die es nicht gibt', { kommt: ['vielleicht'] }, /passt nicht zu dieser Abstimmung/],
    ['die Möglichkeit einer ANDEREN Frage', { kommt: ['brot'] }, /passt nicht zu dieser Abstimmung/],
    ['ein Wort statt einer Liste', { kommt: 'ja00' }, /ist nicht lesbar/],
    ['eine Zahl in der Liste', { kommt: [1] }, /ist nicht lesbar/],
  ]
  it.each(FAELLE)('lehnt ab: %s', (_name, roh, muster) => {
    const p = antwortPruefen(FRAGEN, roh)
    expect(p.ok).toBe(false)
    expect(text(p)).toMatch(muster)
  })

  it('sind alle Fragen freiwillig und nichts ist angekreuzt, ist das keine Antwort', () => {
    const freiwillig = FRAGEN.map(f => ({ ...f, pflicht: false }))
    expect(text(antwortPruefen(freiwillig, {}))).toMatch(/nichts angekreuzt/)
    expect(antwortPruefen(freiwillig, { hilfe: ['auf0'] }).ok).toBe(true)
  })

  it('dasselbe Kreuz zweimal zählt einmal', () => {
    const p = antwortPruefen(FRAGEN, { kommt: ['ja00', 'ja00'], essen: ['obst', 'obst'] })
    expect(p.ok && p.wert).toEqual({ kommt: ['ja00'], essen: ['obst'] })
  })

  it('eine gespeicherte Antwort wird gelesen — was nicht die Form hat, zählt als leer', () => {
    expect(antwortAus({ kommt: ['ja00'], essen: ['brot'] })).toEqual({ kommt: ['ja00'], essen: ['brot'] })
    expect(antwortAus(null)).toEqual({})
    expect(antwortAus(['ja00'])).toEqual({})
    expect(antwortAus({ kommt: 'ja00', essen: [1], hilfe: ['auf0'] })).toEqual({ hilfe: ['auf0'] })
  })

  it('in Worten: je beantworteter Frage ihr Text und das Angekreuzte — eine Kennung, die es nicht mehr gibt, fällt weg', () => {
    expect(antwortInWorten(FRAGEN, { kommt: ['ja00'], essen: ['brot', 'saft'] })).toEqual([
      { frage: 'Kommt Ihr Kind mit?', antworten: ['Ja'] },
      { frage: 'Was isst es?', antworten: ['Brot', 'Saft'] },
    ])
    expect(antwortInWorten(FRAGEN, { kommt: ['weg0'], alt0: ['x000'] })).toEqual([])
  })
})

/*
 * §349 Eine Kette: C hängt an B, B hängt an A. In §348 stand an vier Stellen
 * der Doku „eine Stufe tief" — die Regeln haben das nie verlangt, und geprüft
 * war weder die eine noch die andere Aussage. Jetzt steht fest, was gilt: Eine
 * Folgefrage darf an einer Folgefrage hängen, und Formular und Server rechnen
 * dabei dasselbe.
 */
describe('Eine Kette von Folgefragen — Formular und Server rechnen dasselbe', () => {
  const KETTE = (() => {
    const p = fragenPruefen([
      { id: 'kommt', text: 'Kommt Ihr Kind mit?', art: 'eine', pflicht: true, optionen: [o('ja00', 'Ja'), o('nein', 'Nein')] },
      { id: 'isst', text: 'Isst es mit?', art: 'eine', pflicht: true, optionen: [o('ja01', 'Ja'), o('nei1', 'Nein')], wenn: { frage: 'kommt', option: 'ja00' } },
      { id: 'was0', text: 'Was isst es?', art: 'mehrere', pflicht: true, optionen: [o('brot', 'Brot'), o('obst', 'Obst')], wenn: { frage: 'isst', option: 'ja01' } },
      { id: 'hilfe', text: 'Können Sie helfen?', art: 'eine', pflicht: false, optionen: [o('auf0', 'Aufbau'), o('ab00', 'Abbau')] },
    ])
    if (!p.ok) throw new Error(p.text)
    return p.wert
  })()
  const ids = (a: Record<string, string[]>) => gestellteFragen(KETTE, a).fragen.map(f => f.id)

  it('die Regeln nehmen eine Folgefrage an, die an einer Folgefrage hängt', () => {
    expect(KETTE[2].wenn).toEqual({ frage: 'isst', option: 'ja01' })
  })

  it('gestellt ist Schritt für Schritt: erst A, mit „Ja" auch B, mit „Ja" bei B auch C', () => {
    expect(ids({})).toEqual(['kommt', 'hilfe'])
    expect(ids({ kommt: ['ja00'] })).toEqual(['kommt', 'isst', 'hilfe'])
    expect(ids({ kommt: ['ja00'], isst: ['ja01'] })).toEqual(['kommt', 'isst', 'was0', 'hilfe'])
    expect(ids({ kommt: ['ja00'], isst: ['nei1'] })).toEqual(['kommt', 'isst', 'hilfe'])
  })

  it('wird A umgestellt, verschwinden B UND C — auch wenn bei B noch das Kreuz von vorhin steht', () => {
    const vorhin = { kommt: ['nein'], isst: ['ja01'], was0: ['brot'] }
    // Mit `istGestellt` allein und allem, was je angekreuzt wurde, bliebe C stehen:
    expect(istGestellt(KETTE[2], vorhin)).toBe(true)
    // … gerechnet in der Reihenfolge der Fragen nicht:
    expect(ids(vorhin)).toEqual(['kommt', 'hilfe'])
    expect(gestellteFragen(KETTE, vorhin).wirksam).toEqual({ kommt: ['nein'] })
  })

  it('was das Formular schickt, nimmt der Server genau so an — für jede Belegung der Kette', () => {
    const moeglich: Record<string, string[][]> = {
      kommt: [[], ['ja00'], ['nein']], isst: [[], ['ja01'], ['nei1']], was0: [[], ['brot'], ['brot', 'obst']], hilfe: [[], ['auf0']],
    }
    let geprueft = 0
    for (const k of moeglich.kommt) for (const i of moeglich.isst) for (const w of moeglich.was0) for (const h of moeglich.hilfe) {
      const angekreuzt = { kommt: k, isst: i, was0: w, hilfe: h }
      const { fragen, wirksam } = gestellteFragen(KETTE, angekreuzt)
      const p = antwortPruefen(KETTE, wirksam)
      // Vollständig ist die Belegung, wenn jede gestellte Pflichtfrage ein Kreuz hat.
      const vollstaendig = fragen.every(f => !f.pflicht || (wirksam[f.id] ?? []).length > 0)
      expect(p.ok, JSON.stringify(angekreuzt)).toBe(vollstaendig)
      // Und gespeichert wird genau, was das Formular für wirksam hält — nicht mehr, nicht weniger.
      if (p.ok) expect(p.wert).toEqual(wirksam)
      // Der Server lässt dieselben Kreuze fallen, wenn ALLES mitkommt, was je angekreuzt wurde.
      const roh = antwortPruefen(KETTE, Object.fromEntries(Object.entries(angekreuzt).filter(([, v]) => v.length > 0)))
      expect(roh.ok, JSON.stringify(angekreuzt)).toBe(vollstaendig)
      if (roh.ok) expect(roh.wert).toEqual(wirksam)
      geprueft++
    }
    expect(geprueft).toBe(54)
  })

  it('ein Kreuz bei einer Möglichkeit, die es nicht gibt, schickt das Formular nicht mit', () => {
    expect(gestellteFragen(KETTE, { kommt: ['ja00', 'weg0'], hilfe: ['x000'] }).wirksam).toEqual({ kommt: ['ja00'] })
  })
})

describe('Die Auszählung und der Stichtag', () => {
  it('zählt je Möglichkeit — und bei der Folgefrage nur die, denen sie gestellt war', () => {
    const z = auszaehlen(FRAGEN, [
      { kommt: ['ja00'], essen: ['brot', 'obst'] },
      { kommt: ['ja00'], essen: ['obst'], hilfe: ['auf0'] },
      { kommt: ['nein'] },
    ])
    expect(z[0]).toMatchObject({ id: 'kommt', gestellt: 3, beantwortet: 3 })
    expect(z[0].optionen.map(x => x.stimmen)).toEqual([2, 1])
    expect(z[1]).toMatchObject({ id: 'essen', gestellt: 2, beantwortet: 2 })
    expect(z[1].optionen.map(x => `${x.text} ${x.stimmen}`)).toEqual(['Brot 1', 'Obst 2', 'Saft 0'])
    expect(z[2]).toMatchObject({ id: 'hilfe', gestellt: 3, beantwortet: 1 })
  })

  it('ohne Antworten steht überall null — und jede Möglichkeit ist trotzdem da', () => {
    const z = auszaehlen(FRAGEN, [])
    expect(z.map(f => f.gestellt)).toEqual([0, 0, 0])
    expect(z.flatMap(f => f.optionen.map(x => x.stimmen))).toEqual([0, 0, 0, 0, 0, 0, 0])
  })

  it('der Stichtag ist heute, solange die Abstimmung läuft — danach ihr letzter Tag', () => {
    expect(stichtagVon('2026-12-20', HEUTE)).toBe(HEUTE)
    expect(stichtagVon(HEUTE, HEUTE)).toBe(HEUTE)
    expect(stichtagVon('2026-12-01', HEUTE)).toBe('2026-12-01')
  })
})

describe('Wächter am Quelltext der Schnittstellen', () => {
  const sammeln = lies('src/app/api/kita/abstimmungen/route.ts')
  const einzeln = lies('src/app/api/kita/abstimmungen/[id]/route.ts')
  const eintragen = lies('src/app/api/kita/abstimmungen/[id]/antwort/route.ts')
  const elternListe = lies('src/app/api/eltern/abstimmungen/route.ts')
  const elternAntwort = lies('src/app/api/eltern/abstimmungen/[id]/antwort/route.ts')
  const daten = lies('src/lib/kita/abstimmungsdaten.ts')

  it('NUR die Leitung — an allen fünf Stellen der Einrichtung, auch beim Lesen der Liste', () => {
    for (const quelle of [sammeln, einzeln, eintragen]) {
      const zugaenge = quelle.match(/requireKita\(req, (\w+)\)/g) ?? []
      expect(zugaenge.length).toBeGreaterThan(0)
      expect(zugaenge.every(z => z === 'requireKita(req, KITA_LEITUNG)'), zugaenge.join()).toBe(true)
      expect(quelle).not.toContain('KITA_TEAM')
    }
    expect((sammeln.match(/requireKita\(/g) ?? []).length).toBe(2)
    expect((einzeln.match(/requireKita\(/g) ?? []).length).toBe(3)
  })

  it('Anlegen und Ändern prüfen mit DERSELBEN Funktion, und das Haus kommt beim Ändern aus der Abstimmung', () => {
    expect(sammeln).toContain('abstimmungAnnehmen(prisma, {')
    expect(einzeln).toContain('abstimmungAnnehmen(db, {')
    expect(einzeln).toContain('locationId: a.locationId, roh: b, heute,')
    expect(einzeln).not.toMatch(/b\.locationId/)
  })

  it('Ändern und Löschen nehmen die Sperre, BEVOR sie die Abstimmung lesen und die Antworten zählen', () => {
    const patch = einzeln.slice(einzeln.indexOf('export async function PATCH'), einzeln.indexOf('export async function DELETE'))
    const loeschen = einzeln.slice(einzeln.indexOf('export async function DELETE'))
    for (const teil of [patch, loeschen]) {
      const sperre = teil.indexOf('await abstimmungenSperren(db, k.customerId)')
      expect(sperre).toBeGreaterThan(0)
      expect(teil.indexOf('db.kitaAbstimmung.findFirst(')).toBeGreaterThan(sperre)
    }
    expect(patch.indexOf('db.kindAbstimmungsantwort.count(')).toBeGreaterThan(patch.indexOf('await abstimmungenSperren('))
    // Erst die Antworten, dann die Abstimmung.
    expect(loeschen.indexOf('db.kindAbstimmungsantwort.deleteMany(')).toBeLessThan(loeschen.indexOf('db.kitaAbstimmung.delete('))
  })

  it('das Öffnen der Antworten steht im Zugriffsprotokoll — die Liste mit den Zahlen nicht', () => {
    expect(einzeln).toContain("await zugriffFesthalten(k, 'abstimmung')")
    expect(sammeln).not.toContain('zugriffFesthalten')
    expect(ZUGRIFFSARTEN.abstimmung.leitung.length).toBeGreaterThan(10)
    expect(ZUGRIFFSARTEN.abstimmung.eltern.length).toBeGreaterThan(10)
  })

  it('Eltern: Die Liste fragt ohne jede Angabe; die Antwort holt ZUERST das eigene Kind', () => {
    expect(elternListe).toContain('await requireEltern(req)')
    expect(elternListe).toContain('elternabstimmungen(e, heute)')
    expect(elternListe).not.toContain('searchParams')
    expect(elternAntwort.indexOf('await elternKind(e, b.kindId)')).toBeGreaterThan(elternAntwort.indexOf('await requireEltern(req)'))
    expect(elternAntwort.indexOf('antwortSchreiben({')).toBeGreaterThan(elternAntwort.indexOf('await elternKind(e, b.kindId)'))
    expect(elternAntwort).toContain("quelle: 'eltern', userId: e.session.userId, heute,")
    // Eltern bekommen keine Häuser mit — die Abstimmung folgt aus dem Kind.
    expect(elternAntwort).not.toContain('locationIds')
  })

  it('die Leitung trägt als „einrichtung" ein — in ihren Häusern, mit derselben Funktion wie die Eltern', () => {
    expect(eintragen).toContain("quelle: 'einrichtung', userId: k.session.userId, heute, locationIds: k.standortIds,")
    // Im Änderungsprotokoll steht, DASS — nicht, was.
    const protokoll = eintragen.slice(eintragen.indexOf('await logAudit('))
    expect(protokoll).toContain('details: { kindId: b.kindId, zurueckgenommen: erg.antwort === null }')
    expect(protokoll).not.toContain('antworten:')
  })

  it('das Schreiben einer Antwort: Sperre, dann Abstimmung und Kind lesen, dann prüfen — in EINER Transaktion', () => {
    const f = daten.slice(daten.indexOf('export async function antwortSchreiben'), daten.indexOf('export interface Elternabstimmung'))
    const stellen = [
      'prisma.$transaction(', 'await abstimmungenSperren(db, e.customerId)', 'db.kitaAbstimmung.findFirst(',
      'kinderUndGruppen(db,', 'betrifft(a, kind, zugehoerig, e.heute)', 'if (!kind || !betroffen) {',
      "e.quelle === 'eltern' && a.bisTag < e.heute",
      'antwortPruefen(fragenAus(a.fragen), e.roh)', 'db.kindAbstimmungsantwort.upsert(',
    ].map(s => f.indexOf(s))
    expect(stellen.every(i => i > 0), stellen.join()).toBe(true)
    expect([...stellen].sort((x, y) => x - y)).toEqual(stellen)
    // Nichts an der Transaktion vorbei.
    expect(f).not.toMatch(/[^.\w]prisma\.(kitaAbstimmung|kindAbstimmungsantwort|kind)\./)
  })

  it('zurücknehmen, was das Kind nicht mehr betrifft: nur die Einrichtung, nur wenn etwas dasteht — und erst NACH dem Lesen von Abstimmung und Kind', () => {
    const f = daten.slice(daten.indexOf('export async function antwortSchreiben'), daten.indexOf('export interface Elternabstimmung'))
    const zweig = "if (kind && !betroffen && e.roh === null && e.quelle === 'einrichtung') {"
    expect(f).toContain(zweig)
    expect(f).toContain('if (weg.count > 0) return { ok: true, antwort: null }')
    // Der Zweig steht hinter dem Lesen (mit dem Haus der Sitzung in der Frage) und vor der Ablehnung „betrifft nicht".
    expect(f.indexOf(zweig)).toBeGreaterThan(f.indexOf('...(e.locationIds ? { locationId: { in: e.locationIds } } : {}),'))
    expect(f.indexOf(zweig)).toBeGreaterThan(f.indexOf('kinderUndGruppen(db,'))
    expect(f.indexOf(zweig)).toBeLessThan(f.indexOf('if (!kind || !betroffen) {'))
    // Gelöscht wird in ihm genau die Antwort DIESES Kindes auf DIESE Abstimmung.
    const stueck = f.slice(f.indexOf(zweig), f.indexOf('if (!kind || !betroffen) {'))
    expect(stueck).toContain('db.kindAbstimmungsantwort.deleteMany({ where: { abstimmungId: a.id, kindId: kind.id } })')
  })

  it('was an die Eltern geht, wird Feld für Feld aufgezählt — ohne Haus, Gruppen und Zahlen', () => {
    const f = daten.slice(daten.indexOf('export async function elternabstimmungen'))
    const block = f.slice(f.indexOf('ergebnis.push({'), f.indexOf('// Die laufenden zuerst'))
    for (const feld of ['locationId', 'unitIds', 'gruppen', 'betroffen:', 'beantwortet:', 'nachname', 'beantwortetVon:', '...a']) {
      expect(block, feld).not.toContain(feld)
    }
    expect(block).toContain("x.beantwortetVon === e.session.userId ? 'selbst' as const : 'andere' as const")
    // Gefragt wird nach den eigenen Kindern, und Antworten kommen nur für sie zurück.
    expect(f).toContain('kindId: { in: ids } },')
  })

  it('ab der ersten Antwort stehen Fragen und Gruppen fest — und nur NEUE Gruppen müssen im Haus stehen', () => {
    const f = daten.slice(daten.indexOf('export async function abstimmungAnnehmen'), daten.indexOf('export type Antwortergebnis'))
    expect(f).toContain('if (e.bisher && e.bisher.antworten > 0) {')
    expect(f).toContain('if (!gruppenGleich || !fragenGleich(p.wert.fragen, fragenAus(e.bisher.fragen))) {')
    expect(f).toContain("mehr: { grund: 'hat_antworten' },")
    expect(f).toContain('const neu = p.wert.unitIds.filter(u => !(e.bisher?.unitIds ?? []).includes(u))')
    expect(f).toContain("where: { id: { in: neu }, locationId: e.locationId, type: 'gruppe' }")
    expect(f).toContain("mehr: { grund: 'name_im_text', name },")
  })
})

describe('Antworten im Löschkonzept — sie gehen auf jedem Weg', () => {
  const quelle = lies('src/lib/kita/loeschkonzept.ts')
  const lauf = quelle.slice(quelle.indexOf('export async function kitaAufraeumen'), quelle.indexOf('const unterwegs = new Set'))
  const restlos = quelle.slice(quelle.indexOf('export async function kindRestlosEntfernen'), quelle.indexOf('async function gruppenNamen'))
  const traeger = quelle.slice(quelle.indexOf('export async function kitaDatenEntfernen'))

  it('stehen als eigene Datenart im Katalog — gelöscht, mit der Frist aus den Regeln, in der Sprache der Eltern', () => {
    const d = KINDER_DATENARTEN.find(x => x.id === 'abstimmungen')!
    expect(d.modelle).toEqual(['KindAbstimmungsantwort'])
    expect(d.behandlung).toBe('loeschen')
    expect(d.wann).toContain(`${ABSTIMMUNG.aufbewahrungTage} Tage nach dem letzten Tag`)
    expect(d.beschreibung).toContain('Ihr Kind')
    expect(AUFGERAEUMTE_MODELLE).toContain('KindAbstimmungsantwort')
    // Die Abstimmung selbst ist kein Datum eines Kindes — sie steht in keiner Datenart.
    expect(KINDER_DATENARTEN.flatMap(x => x.modelle)).not.toContain('KitaAbstimmung')
  })

  it('die Frist steht in Verzeichnis und Fristenprüfung mit derselben Zahl wie in den Regeln', () => {
    expect(ABSTIMMUNG.aufbewahrungTage).toBe(90)
    expect(lies('src/lib/dsgvo-fristenpruefung.ts')).toContain(`Sie bleibt ${ABSTIMMUNG.aufbewahrungTage} Tage nach dem letzten Tag der '\n      + 'Abstimmung stehen`)
    expect(lies('src/lib/dsgvo-verzeichnis.ts')).toContain('abstimmungen: {')
  })

  it('der tägliche Lauf nimmt die Sperre und löscht nach der Frist — erst die Antworten, dann die Abstimmungen, beides nur beim eigenen Träger', () => {
    expect(lauf).toContain('const abstimmungGrenze = tagVor(heute, ABSTIMMUNG.aufbewahrungTage)')
    expect(lauf).toContain('await abstimmungenSperren(db, customerId)')
    expect(lauf).toContain('where: { customerId, bisTag: { lt: abstimmungGrenze } }, select: { id: true },')
    const antworten = lauf.indexOf('where: { customerId, abstimmungId: { in: alteAbstimmungen } },')
    const abstimmungen = lauf.indexOf('where: { customerId, id: { in: alteAbstimmungen } },')
    expect(antworten).toBeGreaterThan(0)
    expect(abstimmungen).toBeGreaterThan(antworten)
  })

  it('GEGENPROBE: Mit „bis einschließlich" oder ohne den Träger träfe das Muster nicht', () => {
    expect('where: { customerId, bisTag: { lte: abstimmungGrenze } }, select: { id: true },')
      .not.toContain('where: { customerId, bisTag: { lt: abstimmungGrenze } }, select: { id: true },')
    expect('where: { bisTag: { lt: abstimmungGrenze } }, select: { id: true },')
      .not.toContain('where: { customerId, bisTag: { lt: abstimmungGrenze } }, select: { id: true },')
  })

  it('geht ein Kind, gehen seine Antworten mit — im täglichen Lauf VOR dem Kind, beim restlosen Entfernen unter der Sperre', () => {
    const imLauf = lauf.indexOf('await db.kindAbstimmungsantwort.deleteMany({ where: { kindId: kind.id } })')
    expect(imLauf).toBeGreaterThan(0)
    expect(lauf.indexOf('await db.kind.delete({ where: { id: kind.id } })')).toBeGreaterThan(imLauf)
    const sperre = restlos.indexOf('await abstimmungenSperren(db, customerId)')
    expect(sperre).toBeGreaterThan(0)
    expect(restlos.indexOf('const kind = await db.kind.findFirst(')).toBeGreaterThan(sperre)
    const weg = restlos.indexOf('await db.kindAbstimmungsantwort.deleteMany({ where: { kindId } })')
    expect(weg).toBeGreaterThan(sperre)
    expect(restlos.indexOf('await db.kind.delete({ where: { id: kindId } })')).toBeGreaterThan(weg)
  })

  it('geht ein Träger, gehen beide — die Antworten zuerst', () => {
    const antworten = traeger.indexOf('entfernt.KindAbstimmungsantwort = (await db.kindAbstimmungsantwort.deleteMany({ where: { customerId } })).count')
    const abstimmungen = traeger.indexOf('entfernt.KitaAbstimmung = (await db.kitaAbstimmung.deleteMany({ where: { customerId } })).count')
    expect(antworten).toBeGreaterThan(0)
    expect(abstimmungen).toBeGreaterThan(antworten)
    expect(traeger.indexOf('await abstimmungenSperren(db, customerId)')).toBeGreaterThan(0)
    expect(traeger.indexOf('await abstimmungenSperren(db, customerId)')).toBeLessThan(antworten)
  })

  it('die Auskunft nennt die Antwort in Worten — jedes Feld hat einen Namen, die Quelle ein Wort', () => {
    for (const feld of ['abstimmung', 'antworten', 'beantwortetDurch', 'beantwortetAm']) {
      expect(auskunftsfeldBekannt('abstimmungen', feld), feld).toBe(true)
    }
    expect(auskunftswert('abstimmungen', 'beantwortetDurch', 'eltern')).toBe('Eltern')
    expect(auskunftswert('abstimmungen', 'beantwortetDurch', 'einrichtung')).toBe('die Einrichtung')
    const leser = quelle.slice(quelle.indexOf('KindAbstimmungsantwort: async id => {'), quelle.indexOf('export async function kinderAuskunft'))
    expect(leser).toContain('abstimmung: a?.titel')
    // Wer geantwortet hat, steht nicht da — nur, ob Eltern oder die Einrichtung.
    expect(leser).not.toContain('beantwortetVon')
  })
})

// ── §349 Die Oberfläche ─────────────────────────────────────────────────────
// Was ein Mensch sieht, prüft `pruefungen/browser/kita-abstimmungen.mjs` mit
// einem echten Browser. Hier steht fest, was sich am Bildschirm NICHT ablesen
// lässt: dass Formular und Server dieselbe Rechnung benutzen, was genau über
// die Leitung geht, und dass die Seite der Eltern nichts auswählen kann.
describe('Wächter am Quelltext der Oberfläche (§349)', () => {
  const felder = lies('src/components/kita/Abstimmungsantwort.tsx')
  const leitung = lies('src/components/kita/KitaAbstimmungen.tsx')
  const eltern = lies('src/components/eltern/ElternAbstimmungen.tsx')
  const rahmen = lies('src/components/eltern/ElternRahmen.tsx')
  const reiter = lies('src/components/kita/KitaLeitung.tsx')

  it('EIN Formular für Eltern und Leitung — und welche Frage gestellt ist, rechnet die Regel, nicht das Formular', () => {
    expect(felder).toContain("import { antwortInWorten, gestellteFragen, type Antwort, type Frage } from '@/lib/kita/abstimmung'")
    expect(felder).toContain('const { fragen: gestellt } = gestellteFragen(fragen, antwort)')
    // Kein zweites `istGestellt` und keine eigene Bedingung im Formular.
    expect(felder).not.toContain('f.wenn')
    expect(leitung).toContain("import { Antwortfelder, AntwortInWorten, tagInWorten } from './Abstimmungsantwort'")
    expect(eltern).toContain("import { Antwortfelder, AntwortInWorten, tagInWorten } from '@/components/kita/Abstimmungsantwort'")
  })

  it('gesendet wird an beiden Stellen nur, was zu einer GESTELLTEN Frage angekreuzt ist', () => {
    expect(eltern).toContain('void senden(a, k, gestellteFragen(a.fragen, kreuze).wirksam)')
    expect(leitung).toContain('kindId: eintrag.kindId, antworten: gestellteFragen(detail.abstimmung.fragen, eintrag.antwort).wirksam,')
  })

  it('die Seite der Eltern fragt ohne jede Angabe — kein Haus, keine Gruppe, kein Kind in der Adresse', () => {
    expect(eltern).toContain("fetch('/api/eltern/abstimmungen')")
    expect(eltern).not.toMatch(/api\/eltern\/abstimmungen\?/)
    expect(rahmen).toContain("fetch('/api/eltern/abstimmungen')")
    expect(rahmen).not.toMatch(/api\/eltern\/abstimmungen\?/)
  })

  it('Eltern haben „Abstimmungen" in ihrer Leiste — mit einem Punkt nur für LAUFENDE, zu denen eine Antwort fehlt', () => {
    expect(rahmen).toContain("{ href: '/eltern/abstimmungen', text: 'Abstimmungen', icon: ListChecks, aktiv: pfad.startsWith('/eltern/abstimmungen'), offen },")
    expect(rahmen).toContain('setOffen((b.abstimmungen ?? []).filter(a => a.offen && a.kinder.some(k => !k.antwort)).length)')
    // Die Seite meldet dem Rahmen, wenn geantwortet wurde — sonst stünde der Punkt bis zum nächsten Seitenwechsel.
    expect(rahmen).toContain("window.addEventListener('eltern:abstimmungen', fragen)")
    expect(eltern).toContain("window.dispatchEvent(new Event('eltern:abstimmungen'))")
  })

  it('der Reiter der Leitung steht gleich hinter den Terminen', () => {
    // §367 Was DAHINTER steht, ist nicht Sache dieses Wächters: Bis dahin stand hier auch „dann die Kinder" — und
    // der Wächter wurde rot, als die Einwilligungen dazwischenkamen, obwohl an den Abstimmungen nichts geändert war.
    expect(reiter).toContain("['termine', 'Termine'], ['abstimmungen', 'Abstimmungen'],")
    expect(reiter).toContain("{reiter === 'abstimmungen' && <KitaAbstimmungen />}")
  })

  it('die Antworten werden EINMAL je Öffnen geladen — danach rechnet die Seite selbst, mit der Auszählung des Servers', () => {
    // Jedes Laden der Antworten schreibt einen Eintrag ins Zugriffsprotokoll; zehn Zettel von der Tür wären sonst elf.
    // Gezählt wird JEDES Lesen einer einzelnen Abstimmung, wie auch immer die Kennung dort heißt — die erste Fassung
    // dieses Wächters zählte nur die Schreibweise mit `a.id` und hätte ein zweites Laden mit `detail.abstimmung.id` übersehen.
    expect(leitung.match(/`\/api\/kita\/abstimmungen\/\$\{[^}]+\}`, 'GET'/g)?.length).toBe(1)
    const oeffnen = leitung.slice(leitung.indexOf('const oeffnen = async'), leitung.indexOf('const schliessen = '))
    expect(oeffnen).toContain("`/api/kita/abstimmungen/${a.id}`, 'GET'")
    const uebernehmen = leitung.slice(leitung.indexOf('const uebernehmen = '), leitung.indexOf('const eintragen = async'))
    expect(uebernehmen).not.toContain('anfrage(')
    expect(uebernehmen).toContain('.filter(z => z.betroffen || z.antwort)')
    expect(uebernehmen).toContain('const gezaehlt = neueZeilen.filter(z => z.betroffen && z.antwort).map(z => z.antwort as Antwort)')
    expect(uebernehmen).toContain('auszaehlung: auszaehlen(dt.abstimmung.fragen, gezaehlt)')
  })

  it('beim Ändern gehen ALLE Gruppen zurück an den Server, auch eine aufgelöste — sonst würde aus einer Gruppe das ganze Haus', () => {
    const bearbeiten = leitung.slice(leitung.indexOf('const bearbeiten = '), leitung.indexOf('const feld = '))
    expect(bearbeiten).toContain('unitIds: a.unitIds, fragen: a.fragen, antworten: a.antworten, beendet: !a.offen,')
    // Nicht `a.gruppen.map(g => g.id)`: In `gruppen` stehen nur die, die es noch gibt.
    expect(bearbeiten).not.toContain('a.gruppen')
    expect(leitung).toContain('titel: maske.titel, beschreibung: maske.beschreibung, bisTag: maske.bisTag, unitIds: maske.unitIds,')
  })

  it('liegt eine Antwort vor, sind Fragen und Gruppen in der Maske gesperrt — beide Feldgruppen', () => {
    expect(leitung).toContain('const fest = !!maske && maske.antworten > 0')
    expect(leitung.split('<fieldset disabled={fest}').length - 1).toBe(2)
  })

  // Nachbesserung: Die Karten hingen an `!fehler` — scheiterte das Auffrischen, verschwand das Formular, in dem
  // jemand gerade ankreuzte. Im Browser ist beides geprüft; hier steht es fest, damit es auch auf GitHub auffällt.
  it('scheitert das Auffrischen, bleiben die Karten der Eltern stehen — nur eine Ablehnung des Servers räumt sie weg', () => {
    expect(eltern).toContain('{d?.abstimmungen.map(a => (')
    expect(eltern).not.toContain('!fehler && d?.abstimmungen.map')
    expect(eltern).toContain('if (r.status === 401 || r.status === 403) setD(null)')
    // „Es wird nichts gefragt" steht NICHT unter einer Fehlermeldung: Das wäre eine Auskunft, die gerade niemand bestätigt.
    expect(eltern).toContain('{!fehler && d && d.abstimmungen.length === 0 && (')
  })
})
