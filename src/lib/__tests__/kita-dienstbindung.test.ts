/**
 * §301 Wann die Gruppenliste aufgeht — und vor allem: wann nicht.
 *
 * Diese Datei hält die Antwort auf eine Frage aus der Besprechung fest:
 * „Wie machen wir das, wenn ich mich einstemple, obwohl ich keinen Dienst
 * eingetragen habe — wenn ich mich einfach zu Hause einstemple?"
 *
 * Jede Bedingung steht einzeln da, mit ihrer Gegenprobe. Bei einer Sperre
 * zählt die Gegenprobe doppelt: Eine Liste, die nie aufgeht, besteht jede
 * Prüfung auf „bleibt zu".
 */

import { describe, it, expect } from 'vitest'
import {
  KARENZ_MINUTEN, zugangZurGruppe, fenster, ueberMitternacht, gruppeAufloesen,
  type Plandienst, type Einheit,
} from '../kita/dienstbindung'

const FRUEH: Plandienst = { von: '07:00', bis: '15:30', gruppeId: 'g-baeren' }
const NACHT: Plandienst = { von: '21:00', bis: '06:30', gruppeId: 'g-nacht' }

describe('zugangZurGruppe — die drei Bedingungen', () => {
  it('Dienst in der Gruppe, eingestempelt, in der Dienstzeit: offen', () => {
    const z = zugangZurGruppe({ heute: FRUEH, eingestempelt: true, jetzt: '09:00' })
    expect(z).toEqual({ offen: true, gruppeId: 'g-baeren', weg: 'dienst' })
  })

  /*
   * DIE FRAGE AUS DER BESPRECHUNG. Eingestempelt, aber kein Dienst im Plan —
   * also zu Hause eingestempelt oder ungeplant erschienen. Es geht nichts
   * auf, und es gibt auch keinen Notausgang: Wo kein Dienst ist, gibt es
   * keine Gruppe, die sich öffnen ließe.
   */
  it('eingestempelt OHNE Dienst: zu, und kein Notausgang', () => {
    const z = zugangZurGruppe({ heute: null, eingestempelt: true, jetzt: '09:00' })
    expect(z.offen).toBe(false)
    if (!z.offen) {
      expect(z.grund).toBe('kein_dienst')
      expect(z.notausgangMoeglich).toBe(false)
    }
  })

  /*
   * §326 Dieselbe Bindung gilt für das Gruppenbuch — und der Satz, warum es zu
   * ist, muss dann auch vom Gruppenbuch sprechen. Zuerst stand unter „Das
   * Gruppenbuch ist geschlossen": „Die Gruppenliste öffnet sich nur im Dienst."
   */
  it('nennt in jedem Satz, WAS sich öffnet — ohne Angabe die Gruppenliste', () => {
    const lagen = [
      { heute: null, eingestempelt: true, jetzt: '09:00' },
      { heute: FRUEH, eingestempelt: true, jetzt: '05:00' },
      { heute: FRUEH, eingestempelt: false, jetzt: '09:00' },
    ]
    const texte = (was?: string) => lagen.map(l => {
      const z = zugangZurGruppe(l, false, was)
      return z.offen ? '(offen)' : z.text
    })
    expect(texte()).toEqual([
      'Für heute ist kein Dienst für dich geplant. Die Gruppenliste öffnet sich nur im Dienst.',
      'Die Gruppenliste öffnet sich eine halbe Stunde vor Dienstbeginn und schließt eine halbe Stunde nach Dienstende.',
      'Du bist noch nicht eingestempelt. Die Gruppenliste öffnet sich mit dem Einstempeln.',
    ])
    expect(texte('Das Gruppenbuch')).toEqual([
      'Für heute ist kein Dienst für dich geplant. Das Gruppenbuch öffnet sich nur im Dienst.',
      'Das Gruppenbuch öffnet sich eine halbe Stunde vor Dienstbeginn und schließt eine halbe Stunde nach Dienstende.',
      'Du bist noch nicht eingestempelt. Das Gruppenbuch öffnet sich mit dem Einstempeln.',
    ])
  })

  it('ohne Dienst hilft auch der ausdrückliche Notausgang nicht', () => {
    // Der Notausgang überbrückt eine technische Panne beim Einstempeln —
    // keine fehlende Berechtigung.
    const z = zugangZurGruppe({ heute: null, eingestempelt: false, jetzt: '09:00' }, true)
    expect(z.offen).toBe(false)
  })

  it('Dienst, aber nicht eingestempelt: zu — mit möglichem Notausgang', () => {
    const z = zugangZurGruppe({ heute: FRUEH, eingestempelt: false, jetzt: '09:00' })
    expect(z.offen).toBe(false)
    if (!z.offen) {
      expect(z.grund).toBe('nicht_eingestempelt')
      expect(z.notausgangMoeglich).toBe(true)
    }
  })

  it('der Notausgang öffnet — und heißt im Ergebnis auch so', () => {
    // „weg: notausgang" ist das, was ins Protokoll geht. Ginge er als
    // gewöhnlicher Zugang durch, wäre er nicht mehr nachzuvollziehen.
    const z = zugangZurGruppe({ heute: FRUEH, eingestempelt: false, jetzt: '09:00' }, true)
    expect(z).toEqual({ offen: true, gruppeId: 'g-baeren', weg: 'notausgang' })
  })

  it('wer eingestempelt ist, braucht keinen Notausgang und bekommt auch keinen', () => {
    const z = zugangZurGruppe({ heute: FRUEH, eingestempelt: true, jetzt: '09:00' }, true)
    expect(z).toEqual({ offen: true, gruppeId: 'g-baeren', weg: 'dienst' })
  })

  it('Dienst ohne Gruppe: zu, und der Text sagt, wer es beheben kann', () => {
    const z = zugangZurGruppe({
      heute: { ...FRUEH, gruppeId: null }, eingestempelt: true, jetzt: '09:00',
    })
    expect(z.offen).toBe(false)
    if (!z.offen) {
      expect(z.grund).toBe('keine_gruppe')
      expect(z.text).toMatch(/Leitung/)
      expect(z.notausgangMoeglich).toBe(false)
    }
  })
})

describe('zugangZurGruppe — das Zeitfenster', () => {
  it('eine halbe Stunde vor Dienstbeginn geht es auf', () => {
    const z = zugangZurGruppe({ heute: FRUEH, eingestempelt: true, jetzt: '06:30' })
    expect(z.offen).toBe(true)
  })

  it('GEGENPROBE: eine Minute davor noch nicht', () => {
    const z = zugangZurGruppe({ heute: FRUEH, eingestempelt: true, jetzt: '06:29' })
    expect(z.offen).toBe(false)
    if (!z.offen) expect(z.grund).toBe('ausserhalb')
  })

  it('eine halbe Stunde nach Dienstende ist es noch offen', () => {
    const z = zugangZurGruppe({ heute: FRUEH, eingestempelt: true, jetzt: '16:00' })
    expect(z.offen).toBe(true)
  })

  it('GEGENPROBE: eine Minute danach nicht mehr', () => {
    const z = zugangZurGruppe({ heute: FRUEH, eingestempelt: true, jetzt: '16:01' })
    expect(z.offen).toBe(false)
  })

  /*
   * Der schmale Fall aus der Besprechung: Heute wirklich Dienst, aber um
   * fünf Uhr vom Sofa aus eingestempelt. Das Fenster hält ihn draußen.
   */
  it('früh morgens eingestempelt, Dienst erst um sieben: zu', () => {
    const z = zugangZurGruppe({ heute: FRUEH, eingestempelt: true, jetzt: '05:00' })
    expect(z.offen).toBe(false)
    if (!z.offen) {
      expect(z.grund).toBe('ausserhalb')
      // Außerhalb der Dienstzeit gibt es keinen Notausgang.
      expect(z.notausgangMoeglich).toBe(false)
    }
  })

  it('abends nach dem Dienst hilft auch der Notausgang nicht', () => {
    const z = zugangZurGruppe({ heute: FRUEH, eingestempelt: false, jetzt: '20:00' }, true)
    expect(z.offen).toBe(false)
  })

  it('die Karenz ist die, die im Text steht', () => {
    // Der Text an die Fachkraft sagt „eine halbe Stunde". Ändert jemand die
    // Zahl, muss er den Text mitändern — diese Zeile erinnert daran.
    expect(KARENZ_MINUTEN).toBe(30)
  })
})

describe('Dienste über Mitternacht', () => {
  it('erkennt einen Nachtdienst', () => {
    expect(ueberMitternacht(NACHT)).toBe(true)
    expect(ueberMitternacht(FRUEH)).toBe(false)
  })

  it('am Abend des Beginns ist die Liste offen', () => {
    const z = zugangZurGruppe({ heute: NACHT, eingestempelt: true, jetzt: '23:00' })
    expect(z.offen).toBe(true)
  })

  it('am Morgen danach ebenfalls — als Dienst von gestern', () => {
    const z = zugangZurGruppe({
      heute: null, gestern: NACHT, eingestempelt: true, jetzt: '05:00',
    })
    expect(z).toEqual({ offen: true, gruppeId: 'g-nacht', weg: 'dienst' })
  })

  it('GEGENPROBE: nach dem Ende plus Karenz ist Schluss', () => {
    const z = zugangZurGruppe({
      heute: null, gestern: NACHT, eingestempelt: true, jetzt: '07:01',
    })
    expect(z.offen).toBe(false)
  })

  it('GEGENPROBE: ein gestriger TAGdienst öffnet heute nichts', () => {
    // Sonst sähe jeder am Morgen nach seinem Dienst noch die Gruppe von
    // gestern.
    const z = zugangZurGruppe({
      heute: null, gestern: FRUEH, eingestempelt: true, jetzt: '08:00',
    })
    expect(z.offen).toBe(false)
    if (!z.offen) expect(z.grund).toBe('kein_dienst')
  })

  it('das Fenster eines Nachtdienstes reicht am Starttag bis Mitternacht', () => {
    expect(fenster(NACHT, false)).toEqual({ ab: 21 * 60 - 30, bis: 1440 })
    expect(fenster(NACHT, true)).toEqual({ ab: 0, bis: 6 * 60 + 30 + 30 })
  })

  it('eine unlesbare Uhrzeit ergibt kein Fenster statt eines falschen', () => {
    expect(fenster({ von: 'früh', bis: '15:30', gruppeId: 'x' }, false)).toBeNull()
  })
})

describe('gruppeAufloesen', () => {
  const EINHEITEN: Einheit[] = [
    { id: 'u-1', name: 'Bärenbande', type: 'gruppe' },
    { id: 'u-2', name: 'Igelgruppe', type: 'gruppe' },
    { id: 'u-3', name: 'Obergeschoss', type: 'etage' },
  ]

  it('findet die Gruppe über die Kennung — so schreibt sie der Rechendienst', () => {
    expect(gruppeAufloesen('u-2', EINHEITEN)?.name).toBe('Igelgruppe')
  })

  it('findet sie über den Namen — so steht sie in handgepflegten Plänen', () => {
    expect(gruppeAufloesen('Bärenbande', EINHEITEN)?.id).toBe('u-1')
    expect(gruppeAufloesen('  bärenbande ', EINHEITEN)?.id).toBe('u-1')
  })

  it('eine Etage ist keine Gruppe', () => {
    // Wer „Obergeschoss" am Dienst stehen hat, bekommt nicht die Kinder
    // aller Gruppen dieser Etage.
    expect(gruppeAufloesen('Obergeschoss', EINHEITEN)).toBeNull()
    expect(gruppeAufloesen('u-3', EINHEITEN)).toBeNull()
  })

  it('nichts angegeben ergibt nichts', () => {
    expect(gruppeAufloesen(null, EINHEITEN)).toBeNull()
    expect(gruppeAufloesen('', EINHEITEN)).toBeNull()
    expect(gruppeAufloesen('   ', EINHEITEN)).toBeNull()
  })

  it('eine unbekannte Angabe ergibt nichts', () => {
    expect(gruppeAufloesen('Station 1', EINHEITEN)).toBeNull()
  })

  /*
   * DIE WICHTIGSTE GEGENPROBE. Zwei Gruppen gleichen Namens am selben
   * Standort sind ein Datenfehler. Dann wird nicht geraten — im Zweifel die
   * falsche Gruppenliste zu öffnen wäre genau das Leck, das diese Datei
   * verhindern soll.
   */
  it('ist der Name nicht eindeutig, wird NICHT geraten', () => {
    const doppelt: Einheit[] = [
      ...EINHEITEN,
      { id: 'u-9', name: 'Bärenbande', type: 'gruppe' },
    ]
    expect(gruppeAufloesen('Bärenbande', doppelt)).toBeNull()
    // Über die Kennung bleibt sie eindeutig.
    expect(gruppeAufloesen('u-9', doppelt)?.id).toBe('u-9')
  })
})
