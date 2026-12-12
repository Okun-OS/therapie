import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  tagInWorten, aufzaehlung, wannInWorten, neuerTerminAnEltern, neueAbstimmungAnEltern, teilnahmeAnEltern,
} from '../kita/elterntexte'
import { empfaengerliste, postInWorten, postAus } from '../kita/elternnachricht'
import { TERMIN_VORAUS_TAGE } from '../kita/termine'

/**
 * §354 Die Nachricht an die Eltern — was darin steht, wer sie bekommt, und
 * was die Leitung danach liest.
 *
 * Was eine Datenbank braucht (welche Konten zu welchem Kind gehören, welche
 * Gruppe ein Termin betrifft), beweist `pruefungen/ao-kita-elternpost.mjs`.
 * Hier steht, was sich rechnen lässt — und als Wächter am Quelltext, was sich
 * an einer laufenden Anwendung nicht auslösen lässt.
 */

const quelle = (pfad: string) => readFileSync(join(process.cwd(), pfad), 'utf8')

describe('§354 Der Tag in Worten', () => {
  it('nennt Wochentag und Datum — mit Nullen, wie es auf einem Aushang steht', () => {
    expect(tagInWorten('2026-06-12')).toBe('Freitag, 12.06.2026')
    expect(tagInWorten('2026-12-15')).toBe('Dienstag, 15.12.2026')
    expect(tagInWorten('2026-03-01')).toBe('Sonntag, 01.03.2026')
  })
  it('rechnet über den Jahreswechsel und den Schalttag richtig', () => {
    expect(tagInWorten('2027-01-01')).toBe('Freitag, 01.01.2027')
    expect(tagInWorten('2028-02-29')).toBe('Dienstag, 29.02.2028')
  })
  it('verschiebt den Tag nicht mit der Zeitzone des Rechners — gerechnet wird ohne sie', () => {
    const vorher = process.env.TZ
    try {
      for (const zone of ['Pacific/Kiritimati', 'Pacific/Pago_Pago', 'Europe/Berlin']) {
        process.env.TZ = zone
        expect(tagInWorten('2026-12-15')).toBe('Dienstag, 15.12.2026')
      }
    } finally {
      if (vorher === undefined) delete process.env.TZ
      else process.env.TZ = vorher
    }
  })
})

describe('§354 Die Aufzählung', () => {
  it('ein Name, zwei mit „und", drei mit Komma und „und"', () => {
    expect(aufzaehlung(['Mia'])).toBe('Mia')
    expect(aufzaehlung(['Ben', 'Mia'])).toBe('Ben und Mia')
    expect(aufzaehlung(['Ben', 'Lina', 'Mia'])).toBe('Ben, Lina und Mia')
    expect(aufzaehlung([])).toBe('')
  })
})

describe('§354 Wann ein Termin ist', () => {
  const einmal = { tag: '2026-06-12', bisTag: null, von: null, bis: null, wiederholung: 'keine' }
  it('ein Tag ohne Uhrzeit: nur der Tag', () => {
    expect(wannInWorten(einmal)).toBe('Freitag, 12.06.2026')
  })
  it('mit Beginn und Ende; nur mit Beginn heißt es „ab"', () => {
    expect(wannInWorten({ ...einmal, von: '15:00', bis: '18:00' })).toBe('Freitag, 12.06.2026, 15:00–18:00 Uhr')
    expect(wannInWorten({ ...einmal, von: '15:00' })).toBe('Freitag, 12.06.2026, ab 15:00 Uhr')
  })
  it('mehrere Tage: vom ersten bis zum letzten', () => {
    expect(wannInWorten({ ...einmal, tag: '2026-06-08', bisTag: '2026-06-12' }))
      .toBe('Montag, 08.06.2026 bis Freitag, 12.06.2026')
  })
  it('ein „letzter Tag", der der erste ist, steht nicht zweimal da', () => {
    expect(wannInWorten({ ...einmal, bisTag: '2026-06-12' })).toBe('Freitag, 12.06.2026')
  })
  it('eine Serie: „ab" dem nächsten Mal, mit dem Takt', () => {
    expect(wannInWorten({ tag: '2026-12-15', bisTag: null, von: '14:00', bis: '15:00', wiederholung: 'woechentlich' }))
      .toBe('ab Dienstag, 15.12.2026, jede Woche, 14:00–15:00 Uhr')
    expect(wannInWorten({ tag: '2026-12-15', bisTag: null, von: null, bis: null, wiederholung: 'zweiwoechentlich' }))
      .toBe('ab Dienstag, 15.12.2026, alle zwei Wochen')
  })
  it('GEGENPROBE: Ein einmaliger Termin trägt weder „ab" noch einen Takt', () => {
    const text = wannInWorten({ ...einmal, von: '15:00', bis: '18:00' })
    expect(text.startsWith('ab ')).toBe(false)
    expect(text).not.toContain('einmalig')
  })
})

describe('§354 Der neue Termin — ein Aushang', () => {
  const n = neuerTerminAnEltern('Kita Regenbogen', { titel: 'Sommerfest', wann: 'Freitag, 12.06.2026, 15:00–18:00 Uhr', ort: 'Garten' })
  it('nennt Einrichtung, Titel, Tag und Ort', () => {
    expect(n.titel).toBe('Neuer Termin: Sommerfest')
    expect(n.text).toContain('Kita Regenbogen hat einen Termin eingetragen.')
    expect(n.text).toContain('Sommerfest\nFreitag, 12.06.2026, 15:00–18:00 Uhr\nOrt: Garten')
  })
  it('ohne Ort steht keine leere Zeile „Ort:" da', () => {
    const ohne = neuerTerminAnEltern('Kita Regenbogen', { titel: 'Sommerfest', wann: 'Freitag, 12.06.2026', ort: null })
    expect(ohne.text).not.toContain('Ort:')
    expect(ohne.text).toContain('Sommerfest\nFreitag, 12.06.2026\n\n')
  })
  it('spricht mit „Sie" und zeigt auf „Termine"', () => {
    expect(n.text).toContain('sehen Sie')
    expect(n.text).toContain('„Termine"')
    expect(n.text).not.toMatch(/\b(du|dein|deine|dich|dir)\b/i)
  })
  it('REGEL 4: Die Funktion nimmt kein Kind entgegen — und keine Beschreibung', () => {
    expect(neuerTerminAnEltern.length).toBe(2)
    const mehr = neuerTerminAnEltern('Kita', {
      titel: 'Ausflug', wann: 'Montag', ort: null,
      // Was nicht im Typ steht, darf auch dann nicht im Text landen, wenn es jemand hineinreicht.
      ...({ beschreibung: 'GEHEIM-BESCHREIBUNG', vornamen: ['GEHEIM-KIND'] } as object),
    })
    expect(`${mehr.titel}\n${mehr.text}`).not.toContain('GEHEIM')
  })
})

describe('§354 Die neue Abstimmung — ebenfalls ein Aushang', () => {
  const n = neueAbstimmungAnEltern('Kita Regenbogen', { titel: 'Wer kommt zum Laternenfest?', bisTag: '2026-06-12' })
  it('nennt Titel und Frist — den letzten Tag ausdrücklich eingeschlossen', () => {
    expect(n.titel).toBe('Neue Abstimmung: Wer kommt zum Laternenfest?')
    expect(n.text).toContain('Kita Regenbogen bittet um Ihre Antwort.')
    expect(n.text).toContain('Antworten können Sie bis einschließlich Freitag, 12.06.2026.')
    expect(n.text).toContain('„Abstimmungen"')
  })
  it('REGEL 4: kein Kind, keine Fragen', () => {
    expect(neueAbstimmungAnEltern.length).toBe(2)
    const mehr = neueAbstimmungAnEltern('Kita', {
      titel: 'Fest', bisTag: '2026-06-12', ...({ fragen: [{ text: 'GEHEIM-FRAGE' }], vornamen: ['GEHEIM-KIND'] } as object),
    })
    expect(`${mehr.titel}\n${mehr.text}`).not.toContain('GEHEIM')
  })
})

describe('§354 Das Kind steht auf einer Liste — mit dem Kind, ohne den Termin', () => {
  it('ein Kind: „ist", mit dem nächsten Tag', () => {
    const n = teilnahmeAnEltern('Kita Regenbogen', ['Mia'], '2026-12-15', true)
    expect(n.titel).toBe('Mia ist für einen Termin eingetragen')
    expect(n.text).toContain('Kita Regenbogen hat Mia für einen Termin eingetragen, an dem nur ausgewählte Kinder teilnehmen.')
    expect(n.text).toContain('Er findet das nächste Mal am Dienstag, 15.12.2026 statt.')
  })
  it('zwei Kinder desselben Kontos: „sind", in EINER Nachricht', () => {
    const n = teilnahmeAnEltern('Kita Regenbogen', ['Ben', 'Mia'], '2026-12-15', true)
    expect(n.titel).toBe('Ben und Mia sind für einen Termin eingetragen')
    expect(n.text).toContain('hat Ben und Mia für einen Termin eingetragen')
  })
  it('ein einmaliger Termin findet nicht „das nächste Mal" statt', () => {
    const n = teilnahmeAnEltern('Kita Regenbogen', ['Mia'], '2026-12-15', false)
    expect(n.text).toContain('Er findet am Dienstag, 15.12.2026 statt.')
    expect(n.text).not.toContain('nächste Mal')
  })
  it('REGEL 4: Die Funktion nimmt weder Titel noch Ort entgegen — vier Angaben, keine davon der Termin', () => {
    expect(teilnahmeAnEltern.length).toBe(4)
    const n = teilnahmeAnEltern('Kita Regenbogen', ['Mia'], '2026-12-15', true)
    expect(n.text).toContain('Welcher Termin es ist, sehen Sie nach dem Anmelden unter „Termine".')
  })
})

describe('§354 Wer die Nachricht bekommt', () => {
  const MIA = { id: 'k-mia', vorname: 'Mia' }
  const BEN = { id: 'k-ben', vorname: 'Ben' }
  const ÄNNE = { id: 'k-aenne', vorname: 'Änne' }
  const MUTTER = { id: 'u-mutter', email: 'mutter@example.org' }
  const VATER = { id: 'u-vater', email: 'vater@example.org' }
  const FREMD = { id: 'u-fremd', email: 'fremd@example.org' }

  it('je Konto EINE Zeile — mit seinen Kindern, nach dem Vornamen geordnet', () => {
    const liste = empfaengerliste(
      [MIA, BEN],
      [{ kindId: 'k-mia', userId: 'u-mutter' }, { kindId: 'k-ben', userId: 'u-mutter' }],
      [MUTTER],
    )
    expect(liste).toEqual([{ userId: 'u-mutter', email: 'mutter@example.org', kindIds: ['k-ben', 'k-mia'], vornamen: ['Ben', 'Mia'] }])
  })
  it('zwei Elternteile desselben Kindes bekommen je eine — geordnet nach der Adresse', () => {
    const liste = empfaengerliste(
      [MIA],
      [{ kindId: 'k-mia', userId: 'u-vater' }, { kindId: 'k-mia', userId: 'u-mutter' }],
      [VATER, MUTTER],
    )
    expect(liste.map(e => e.email)).toEqual(['mutter@example.org', 'vater@example.org'])
    expect(liste.every(e => e.vornamen.join() === 'Mia')).toBe(true)
  })
  it('ein Konto, zu dem KEIN betroffenes Kind gehört, steht nicht darin — auch wenn es mitgegeben wurde', () => {
    const liste = empfaengerliste(
      [MIA],
      [{ kindId: 'k-mia', userId: 'u-mutter' }, { kindId: 'k-ben', userId: 'u-fremd' }],
      [MUTTER, FREMD],
    )
    expect(liste.map(e => e.userId)).toEqual(['u-mutter'])
  })
  it('KEIN Konto bekommt ein fremdes Kind genannt: Bens Vater liest nichts von Mia', () => {
    const liste = empfaengerliste(
      [MIA, BEN],
      [{ kindId: 'k-mia', userId: 'u-mutter' }, { kindId: 'k-ben', userId: 'u-vater' }],
      [MUTTER, VATER],
    )
    expect(liste.find(e => e.userId === 'u-vater')).toEqual(
      { userId: 'u-vater', email: 'vater@example.org', kindIds: ['k-ben'], vornamen: ['Ben'] })
    expect(liste.find(e => e.userId === 'u-mutter')!.vornamen).toEqual(['Mia'])
  })
  it('ein Kontakt ohne Zugang zählt nicht, und derselbe Kontakt doppelt nennt das Kind einmal', () => {
    const liste = empfaengerliste(
      [MIA],
      [{ kindId: 'k-mia', userId: null }, { kindId: 'k-mia', userId: 'u-mutter' }, { kindId: 'k-mia', userId: 'u-mutter' }],
      [MUTTER],
    )
    expect(liste).toHaveLength(1)
    expect(liste[0].vornamen).toEqual(['Mia'])
  })
  it('ein Kontakt, dessen Konto fehlt, ergibt keine Zeile ohne Adresse', () => {
    expect(empfaengerliste([MIA], [{ kindId: 'k-mia', userId: 'u-weg' }], [])).toEqual([])
  })
  it('ordnet die Vornamen wie im Deutschen: Änne vor Ben', () => {
    const liste = empfaengerliste(
      [BEN, ÄNNE],
      [{ kindId: 'k-ben', userId: 'u-mutter' }, { kindId: 'k-aenne', userId: 'u-mutter' }],
      [MUTTER],
    )
    expect(liste[0].vornamen).toEqual(['Änne', 'Ben'])
  })
  it('niemand betroffen: niemand bekommt etwas', () => {
    expect(empfaengerliste([], [{ kindId: 'k-mia', userId: 'u-mutter' }], [MUTTER])).toEqual([])
  })
})

describe('§354 Was die Leitung nach dem Speichern liest', () => {
  it('ohne Haken: nichts', () => {
    expect(postInWorten(undefined)).toEqual({ text: '', gut: true })
    expect(postInWorten(null)).toEqual({ text: '', gut: true })
  })
  it('ein Konto, mehrere Konten', () => {
    expect(postInWorten({ konten: 1, angenommen: 1 })).toEqual({ text: 'Ein Eltern-Konto bekommt eine E-Mail.', gut: true })
    expect(postInWorten({ konten: 12, angenommen: 12 })).toEqual({ text: '12 Eltern-Konten bekommen eine E-Mail.', gut: true })
  })
  it('niemand hat einen Zugang: Das steht da — und sieht nicht aus wie „verschickt"', () => {
    const p = postInWorten({ konten: 0, angenommen: 0 })
    expect(p.text).toBe('Niemand bekommt eine E-Mail: Unter den Eltern, die es betrifft, hat noch niemand einen Zugang.')
    expect(p.gut).toBe(true)
  })
  it('die Eltern sehen den Termin gar nicht: ein ANDERER Satz als „niemand hat einen Zugang"', () => {
    const p = postInWorten({ konten: 0, angenommen: 0, grund: 'nicht_sichtbar' })
    expect(p.text).toContain('Die Eltern sehen diesen Termin zurzeit nicht')
    expect(p.text).not.toContain('Zugang')
  })
  it('Teilnehmerliste, niemand kam dazu: auch das ist ein eigener Satz', () => {
    expect(postInWorten({ konten: 0, angenommen: 0 }, 0).text)
      .toBe('Niemand bekommt eine E-Mail: Es ist kein Kind neu auf die Liste gekommen.')
    // GEGENPROBE: Kam jemand dazu, gilt der Satz nicht.
    expect(postInWorten({ konten: 2, angenommen: 2 }, 2).text).toBe('2 Eltern-Konten bekommen eine E-Mail.')
  })
  it('der Versanddienst nahm nicht alle an: Das ist KEIN Erfolg', () => {
    const p = postInWorten({ konten: 12, angenommen: 9 })
    expect(p.text).toContain('nur 9 von 12 E-Mails angenommen')
    expect(p.gut).toBe(false)
  })
  it('der Versand ist gescheitert: KEIN Erfolg, und das geht allem anderen vor', () => {
    const p = postInWorten({ konten: 0, angenommen: 0, gescheitert: true }, 0)
    expect(p.text).toContain('NICHT hinausgegangen')
    expect(p.gut).toBe(false)
  })
})

describe('§354 Was aus der Antwort des Servers gelesen wird', () => {
  it('Zahlen ergeben ein Ergebnis; alles andere keines', () => {
    expect(postAus({ konten: 3, angenommen: 3 })).toEqual({ konten: 3, angenommen: 3 })
    for (const roh of [undefined, null, 'ja', 3, {}, { konten: '3', angenommen: 3 }, { konten: 3 }]) {
      expect(postAus(roh)).toBeNull()
    }
  })
  it('„gescheitert" und der Grund kommen nur durch, wenn sie genau das sind', () => {
    expect(postAus({ konten: 0, angenommen: 0, gescheitert: true, grund: 'nicht_sichtbar' }))
      .toEqual({ konten: 0, angenommen: 0, gescheitert: true, grund: 'nicht_sichtbar' })
    expect(postAus({ konten: 0, angenommen: 0, gescheitert: 'ja', grund: 'irgendwas' })).toEqual({ konten: 0, angenommen: 0 })
  })
})

describe('§354 Wächter am Quelltext', () => {
  it('die Seite der Eltern und die Nachricht rechnen mit DEMSELBEN Fenster', () => {
    expect(TERMIN_VORAUS_TAGE).toBe(120)
    for (const pfad of ['src/app/api/eltern/termine/route.ts', 'src/app/api/kita/termine/route.ts', 'src/lib/kita/terminedaten.ts']) {
      const text = quelle(pfad)
      expect(text, pfad).toContain('TERMIN_VORAUS_TAGE')
      expect(text, pfad).not.toMatch(/VORAUS_TAGE\s*=\s*\d/)
    }
    // Gefragt ist die STELLE, an der gerechnet wird. Vorher endete dieser Test hier: Er sah nur, dass der Name in
    // der Datei vorkommt — und das tut er schon in der Zeile, die ihn einführt. Eine Zahl an der Stelle selbst
    // (Gegenprobe P24: 365 Tage auf der Seite der Eltern) blieb grün.
    for (const pfad of ['src/app/api/eltern/termine/route.ts', 'src/app/api/kita/termine/route.ts']) {
      const aufrufe = quelle(pfad).match(/zeitraumPruefen\([^\n]*/g) ?? []
      expect(aufrufe.length, pfad).toBeGreaterThan(0)
      for (const a of aufrufe) expect(a, pfad).toMatch(/, heute, TERMIN_VORAUS_TAGE\)$/)
    }
    const daten = quelle('src/lib/kita/terminedaten.ts')
    const a = daten.indexOf('export async function terminFuerEltern('), e = daten.indexOf('export async function nachnamenImHaus(')
    expect(a).toBeGreaterThan(0)
    expect(e).toBeGreaterThan(a)
    const betroffen = daten.slice(a, e)
    expect(betroffen).toContain('von: heute, bis: tagPlus(heute, TERMIN_VORAUS_TAGE),')
    expect(betroffen.match(/tagPlus\(/g)).toHaveLength(1)
  })
  it('die drei Routen verschicken NUR auf ausdrücklichen Wunsch — `=== true`, nicht „wenn nichts dagegen spricht"', () => {
    for (const pfad of [
      'src/app/api/kita/termine/route.ts', 'src/app/api/kita/abstimmungen/route.ts',
      'src/app/api/kita/termine/[id]/teilnahme/route.ts',
    ]) {
      const text = quelle(pfad)
      const aufrufe = text.match(/await (terminMelden|abstimmungMelden|teilnahmeMelden)\(/g) ?? []
      expect(aufrufe, pfad).toHaveLength(1)
      const davor = text.slice(0, text.indexOf(aufrufe[0] ?? '\u0000'))
      // Die letzte Bedingung vor dem Aufruf ist der Haken.
      expect(davor.slice(davor.lastIndexOf('if (')), pfad).toMatch(/^if \(b\.benachrichtigen === true\) \{/)
    }
  })
  it('die Nachricht geht über den Stapelversand — nicht in einer Schleife einzelner Aufrufe', () => {
    /*
     * §378 Der Stapel geht seither über `sammelpostAnEltern` (`elternversand.ts`) hinaus: derselbe
     * Stapelversand — und an dieselben Konten der Hinweis aufs Telefon. Davor stand hier
     * `expect(neu).toContain('sendEmails(')`; das hielt den Aufruf an seinem alten Ort fest.
     */
    const text = quelle('src/lib/kita/elternpost.ts')
    const ab = text.indexOf('§354 Termine, Abstimmungen, Teilnehmerlisten')
    expect(ab).toBeGreaterThan(0)
    const neu = text.slice(ab)
    expect(neu.match(/await sammelpostAnEltern\(/g) ?? []).toHaveLength(3)
    expect(neu).not.toMatch(/\bsendEmail\(/)
    expect(neu).not.toMatch(/\bpostAnEltern\(/)
    const weg = quelle('src/lib/kita/elternversand.ts')
    const stapelAb = weg.indexOf('export async function sammelpostAnEltern')
    expect(stapelAb).toBeGreaterThan(0)
    expect(weg.slice(stapelAb)).toContain('mit.gesammelt ?? sendEmails')
    expect(weg.slice(stapelAb)).not.toContain('einzeln')
  })
  it('die Empfänger sind bestätigte Sorgeberechtigte mit Zugang beim SELBEN Träger', () => {
    const text = quelle('src/lib/kita/elternpost.ts')
    const fn = text.slice(text.indexOf('async function empfaengerFuer('), text.indexOf('/** Ein neuer Termin'))
    for (const stueck of ['customerId,', 'sorgeberechtigt: true', "status: 'bestaetigt'", 'userId: { not: null }']) {
      expect(fn, stueck).toContain(stueck)
    }
  })
})
