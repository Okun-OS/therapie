import { describe, it, expect } from 'vitest'
import {
  einladungstext, eintragungAnEltern, eintragungAnLeitung, bestaetigungAnEltern,
  ruecknahmeAnEltern, ruecknahmeAnLeitung, ruecknahmeAnGruppe, meldungAnGruppe,
  nichtErschienenAnGruppe, abholungAnGruppe, probeAufsTelefon,
  nichtErschienenAufsTelefon, abholpersonenAufsTelefon, heimwegAufsTelefon,
  terminAufsTelefon, abstimmungAufsTelefon, teilnahmeAufsTelefon, type Nachricht,
} from '../kita/elterntexte'
import { nachrichtAnEltern } from '../kita/nichterschienen'

/**
 * §305–§308 Was das Programm schreibt.
 *
 * Die Zustellung selbst lässt sich hier nicht beobachten — wohl aber der
 * Text, der hinausgeht. Drei Dinge werden festgehalten: die Anrede, der Ton
 * und was NICHT darin steht.
 */

const KIND = 'Mia'
const ganz = (n: Nachricht) => `${n.titel}\n${n.text}`

/** Jede Nachricht, die an ELTERN geht. */
const AN_ELTERN: [string, Nachricht][] = [
  ['Einladung', einladungstext('Kita Regenbogen', 7)],
  ['Eintragung', eintragungAnEltern(KIND)],
  ['Bestätigung', bestaetigungAnEltern(KIND)],
  ['Rücknahme durch Eltern, galt schon', ruecknahmeAnEltern(KIND, 'eltern', true)],
  ['Rücknahme durch Eltern, galt noch nicht', ruecknahmeAnEltern(KIND, 'eltern', false)],
  ['Rücknahme durch die Einrichtung', ruecknahmeAnEltern(KIND, 'einrichtung', true)],
  ['Ablehnung durch die Einrichtung', ruecknahmeAnEltern(KIND, 'einrichtung', false)],
  ['Nicht erschienen', nachrichtAnEltern(KIND)],
  // §375 Was aufs Telefon der Eltern geht, spricht wie jede andere Nachricht an sie.
  ['Probe aufs Telefon', probeAufsTelefon()],
  // §378 — die sechs Hinweise zu den Anlässen.
  ['Telefon: nicht erschienen', nichtErschienenAufsTelefon()],
  ['Telefon: Abholpersonen', abholpersonenAufsTelefon()],
  ['Telefon: Heimweg', heimwegAufsTelefon()],
  ['Telefon: Termin', terminAufsTelefon()],
  ['Telefon: Abstimmung', abstimmungAufsTelefon()],
  ['Telefon: Teilnehmerliste', teilnahmeAufsTelefon()],
]

/** Jede Nachricht, die aufs Telefon einer Fachkraft oder an die Leitung geht. */
const OHNE_NAMEN: [string, Nachricht][] = [
  ['Eintragung an die Leitung', eintragungAnLeitung()],
  ['Rücknahme an die Leitung', ruecknahmeAnLeitung()],
  ['Rücknahme an die Gruppe', ruecknahmeAnGruppe()],
  ['Meldung an die Gruppe', meldungAnGruppe()],
  ['Abholung an die Gruppe', abholungAnGruppe()],
  ['Nicht erschienen an die Gruppe', nichtErschienenAnGruppe()],
]

describe('Mit Eltern spricht die Einrichtung — mit „Sie"', () => {
  // Als ganze Wörter: „du" steckt auch in „durch", „ihr" in „Ihre".
  const B = 'A-Za-zÄÖÜäöüß'
  const DUZEN = new RegExp(
    `(^|[^${B}])(du|dich|dir|dein|deine|deinen|deiner|deinem|ihr|euch|euer|eure)([^${B}]|$)`)

  for (const [name, n] of AN_ELTERN) {
    it(`${name}: kein „du", kein „ihr"`, () => {
      expect(DUZEN.test(ganz(n)), ganz(n)).toBe(false)
    })
  }

  it('GEGENPROBE: die Suche erkennt das Duzen, wenn es dastünde', () => {
    expect(DUZEN.test('Kommt ihr später?')).toBe(true)
    expect(DUZEN.test('Bitte melde dich an.')).toBe(true)
    expect(DUZEN.test('In deiner Gruppe')).toBe(true)
    expect(DUZEN.test('Das ist dein Kind')).toBe(true)
    // … und die großgeschriebene Anrede ist erlaubt.
    expect(DUZEN.test('Ihr Zugang und Ihre Adresse, sehen Sie dort.')).toBe(false)
    expect(DUZEN.test('durch die Einrichtung')).toBe(false)
  })

  it('die Hinweise an die GRUPPE duzen — das sind Beschäftigte', () => {
    expect(ganz(ruecknahmeAnGruppe())).toContain('deiner Gruppe')
    expect(ganz(meldungAnGruppe())).toContain('deiner Gruppe')
  })
})

describe('Der Ton', () => {
  it('kein Ausrufezeichen — in keiner einzigen Nachricht', () => {
    for (const [name, n] of [...AN_ELTERN, ...OHNE_NAMEN]) {
      expect(ganz(n), name).not.toContain('!')
    }
  })

  it('wer bestätigt bekommt oder abgelehnt wird, erfährt, was als Nächstes gilt', () => {
    expect(eintragungAnEltern(KIND).text).toContain('erst, wenn die Einrichtung sie bestätigt hat')
    expect(ruecknahmeAnEltern(KIND, 'eltern', true).text).toContain('ab sofort nicht mehr')
    expect(ruecknahmeAnEltern(KIND, 'einrichtung', false).text).toContain('nicht bestätigt')
  })

  it('die vier Lagen der Rücknahme sind vier verschiedene Sätze', () => {
    const texte = [
      ruecknahmeAnEltern(KIND, 'eltern', true), ruecknahmeAnEltern(KIND, 'eltern', false),
      ruecknahmeAnEltern(KIND, 'einrichtung', true), ruecknahmeAnEltern(KIND, 'einrichtung', false),
    ].map(n => n.text)
    expect(new Set(texte).size).toBe(4)
  })
})

describe('Was NICHT darin steht', () => {
  it('die Einladung nennt die Einrichtung und die Frist — und kein Kind', () => {
    const n = einladungstext('Kita Regenbogen', 7)
    expect(ganz(n)).toContain('Kita Regenbogen')
    expect(n.text).toContain('7 Tage')
    // Die Funktion bekommt den Namen des Kindes gar nicht — zwei Angaben,
    // Einrichtung und Frist, mehr nimmt sie nicht entgegen.
    expect(einladungstext.length).toBe(2)
    expect(n.text).toContain('Ihres Kindes')
  })

  it('an Eltern steht der Vorname ihres Kindes — sonst wüssten sie bei zwei Kindern nicht, um welches es geht', () => {
    for (const n of [eintragungAnEltern(KIND), bestaetigungAnEltern(KIND), ruecknahmeAnEltern(KIND, 'eltern', true)]) {
      expect(ganz(n)).toContain(KIND)
    }
  })

  it('keine Funktion nimmt den Namen einer Abholperson entgegen', () => {
    // Die Zahl der Angaben je Funktion: Wäre irgendwo ein Name dazugekommen,
    // stünde hier eine andere.
    expect(eintragungAnEltern.length).toBe(1)        // der Vorname des Kindes
    expect(bestaetigungAnEltern.length).toBe(1)      // der Vorname des Kindes
    expect(ruecknahmeAnEltern.length).toBe(3)        // Vorname, wer, ob sie schon galt
  })

  it('was aufs Telefon oder an die Leitung geht, nimmt gar keinen Namen entgegen', () => {
    // §375 Dazu die Probe aufs Telefon der ELTERN: Auch ein Sperrbildschirm nennt niemanden.
    // §378 Und die sechs Hinweise zu den Anlässen: Sie bekommen weder Kind noch Einrichtung noch Termin.
    for (const f of [eintragungAnLeitung, ruecknahmeAnLeitung, ruecknahmeAnGruppe,
      meldungAnGruppe, abholungAnGruppe, nichtErschienenAnGruppe, probeAufsTelefon,
      nichtErschienenAufsTelefon, abholpersonenAufsTelefon, heimwegAufsTelefon,
      terminAufsTelefon, abstimmungAufsTelefon, teilnahmeAufsTelefon]) {
      expect(f.length, f.name).toBe(0)
    }
    // … und nennt „ein Kind", nicht dieses.
    for (const [name, n] of OHNE_NAMEN) {
      expect(ganz(n), name).toMatch(/ein Kind|eine Abholberechtigung/)
      expect(ganz(n), name).not.toContain(KIND)
    }
  })
})
