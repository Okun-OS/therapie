/**
 * §301 Wann eine Fachkraft die Kinder ihrer Gruppe sehen darf.
 *
 * DIE VORGABE
 * „Der Mitarbeiter kann nicht privat auf seinem Handy die Daten vom Kind, von
 * den Namen und sowas sehen." — und zugleich: kein Tablet muss angeschafft
 * werden; die Fachkraft nimmt die App, die sie für die Zeiterfassung ohnehin
 * hat.
 *
 * DIE LÖSUNG: NICHT DAS GERÄT ENTSCHEIDET, SONDERN DER DIENST
 * Drei Bedingungen, alle drei:
 *
 *   1. Der Dienstplan weist mich heute dieser Gruppe zu.   → das Tor
 *   2. Ich bin eingestempelt.                               → der Schalter
 *   3. Es ist innerhalb meiner Dienstzeit, mit Karenz.      → das Fenster
 *
 * „UND WENN ICH MICH ZU HAUSE EINSTEMPELE?"
 * Die Frage kam aus der Besprechung und traf die Schwachstelle. Die Antwort:
 * Wer ohne Dienst einstempelt, hat keine Gruppe — und sieht deshalb nichts.
 * Kein Sonderfall, keine zusätzliche Sperre; es gibt schlicht nichts, was
 * sich öffnen ließe. Das Einstempeln ohne Dienst bleibt erlaubt (§203 fragt
 * nach einem Grund, den die Leitung sieht) — es öffnet nur keine Kinderdaten.
 *
 * Ortsdaten der Beschäftigten werden dafür NICHT erhoben. Wo eine Fachkraft
 * sich aufhält, geht das System nichts an; eine Standortüberwachung wäre ein
 * ungleich größerer Eingriff als der Schaden, den sie verhindert. Den
 * schmalen Rest — heute wirklich Dienst, aber vom Sofa aus nachgesehen —
 * fängt das Zugriffsprotokoll.
 *
 * DER NOTAUSGANG
 * Geht das Einstempeln nicht durch, darf die Fachkraft die Liste trotzdem
 * öffnen — innerhalb ihrer Dienstzeit, ausdrücklich, und es wird als
 * Notausgang protokolliert. Eine Fachkraft, die um 6:30 mit zwanzig
 * ankommenden Kindern vor einer leeren App steht, ist das schlechtere
 * Ergebnis. Der Notausgang öffnet NIE außerhalb der Dienstzeit und nie ohne
 * Dienst: Er überbrückt eine technische Panne, keine fehlende Berechtigung.
 *
 * Reine Rechnung, ohne Datenbank — damit jede der Bedingungen einzeln
 * prüfbar ist, samt Gegenprobe.
 */

/** Wie lange vor Dienstbeginn und nach Dienstende die Liste offen ist. */
export const KARENZ_MINUTEN = 30

export interface Plandienst {
  /** Beginn "HH:MM" */
  von: string
  /** Ende "HH:MM" — kleiner oder gleich `von` heißt: über Mitternacht */
  bis: string
  /** Die Gruppe, in der dieser Dienst geleistet wird — Kennung der Einheit */
  gruppeId: string | null
}

export interface Dienstlage {
  /** Der Dienst, der HEUTE beginnt — oder `null`. */
  heute: Plandienst | null
  /** Ein Dienst, der GESTERN begann und über Mitternacht läuft — oder `null`. */
  gestern?: Plandienst | null
  eingestempelt: boolean
  /** Die Uhrzeit jetzt, "HH:MM", in der Zeitzone des Betriebs. */
  jetzt: string
}

export type Schliessgrund =
  | 'kein_dienst'
  | 'keine_gruppe'
  | 'ausserhalb'
  | 'nicht_eingestempelt'

export type Zugang =
  | { offen: true; gruppeId: string; weg: 'dienst' | 'notausgang' }
  | {
    offen: false
    grund: Schliessgrund
    /** Im Klartext, so wie es der Fachkraft gezeigt wird. */
    text: string
    /** Darf sie die Liste ausdrücklich trotzdem öffnen? */
    notausgangMoeglich: boolean
  }

function minuten(uhr: string): number {
  const [h, m] = uhr.split(':').map(Number)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return NaN
  return h * 60 + m
}

/** Läuft dieser Dienst über Mitternacht? */
export function ueberMitternacht(d: Plandienst): boolean {
  return minuten(d.bis) <= minuten(d.von)
}

/**
 * Das Zeitfenster eines Dienstes am heutigen Tag, in Minuten seit Mitternacht.
 *
 * `vomVortag` meint einen Dienst, der gestern begann: Von ihm liegt heute nur
 * noch das Ende. Ein Dienst von heute, der über Mitternacht läuft, reicht
 * heute bis zum Tagesende — sein Rest gehört dem morgigen Tag, an dem er der
 * „Dienst von gestern" ist.
 */
export function fenster(
  d: Plandienst, vomVortag: boolean,
): { ab: number; bis: number } | null {
  const von = minuten(d.von)
  const bis = minuten(d.bis)
  if (Number.isNaN(von) || Number.isNaN(bis)) return null
  const nachts = bis <= von

  if (vomVortag) {
    // Ein Dienst von gestern, der nicht über Mitternacht läuft, ist vorbei.
    if (!nachts) return null
    return { ab: 0, bis: Math.min(1440, bis + KARENZ_MINUTEN) }
  }
  return {
    ab: Math.max(0, von - KARENZ_MINUTEN),
    bis: nachts ? 1440 : Math.min(1440, bis + KARENZ_MINUTEN),
  }
}

/**
 * Die Entscheidung.
 *
 * `notausgangVerlangt` ist die ausdrückliche Handlung der Fachkraft („Trotzdem
 * öffnen"). Sie wirkt nur dort, wo `notausgangMoeglich` wahr wäre — also
 * allein beim fehlenden Einstempeln, nie bei fehlendem Dienst.
 *
 * `was` ist das, was sich öffnet oder nicht — mit Artikel, als Satzanfang.
 * §326 Seit dieselbe Bindung auch für das Gruppenbuch gilt: Dessen Karte sagte
 * zuerst „Das Gruppenbuch ist geschlossen" und darunter „Die GRUPPENLISTE
 * öffnet sich nur im Dienst". Gesehen auf dem Bildschirmfoto; die Prüfung
 * dazu hatte nur nach der Überschrift gefragt.
 */
export function zugangZurGruppe(lage: Dienstlage, notausgangVerlangt = false, was = 'Die Gruppenliste'): Zugang {
  const jetzt = minuten(lage.jetzt)

  const kandidaten: Plandienst[] = []
  if (lage.heute) {
    const f = fenster(lage.heute, false)
    if (f && jetzt >= f.ab && jetzt <= f.bis) kandidaten.push(lage.heute)
  }
  if (lage.gestern) {
    const f = fenster(lage.gestern, true)
    if (f && jetzt >= f.ab && jetzt <= f.bis) kandidaten.push(lage.gestern)
  }

  if (kandidaten.length === 0) {
    const hatDienst = !!lage.heute
      || (!!lage.gestern && ueberMitternacht(lage.gestern))
    if (!hatDienst) {
      return {
        offen: false, grund: 'kein_dienst', notausgangMoeglich: false,
        text: `Für heute ist kein Dienst für dich geplant. ${was} öffnet sich nur im Dienst.`,
      }
    }
    return {
      offen: false, grund: 'ausserhalb', notausgangMoeglich: false,
      text: `${was} öffnet sich eine halbe Stunde vor Dienstbeginn und schließt eine halbe Stunde nach Dienstende.`,
    }
  }

  // Der heutige Dienst geht vor: Wer gerade von der Nacht in den Tag wechselt,
  // gehört in die Gruppe, in der er jetzt anfängt.
  const dienst = kandidaten[0]
  if (!dienst.gruppeId) {
    return {
      offen: false, grund: 'keine_gruppe', notausgangMoeglich: false,
      text: 'Dein heutiger Dienst ist keiner Gruppe zugeordnet. Die Leitung '
        + 'kann das im Dienstplan nachtragen.',
    }
  }

  if (lage.eingestempelt) {
    return { offen: true, gruppeId: dienst.gruppeId, weg: 'dienst' }
  }
  if (notausgangVerlangt) {
    return { offen: true, gruppeId: dienst.gruppeId, weg: 'notausgang' }
  }
  return {
    offen: false, grund: 'nicht_eingestempelt', notausgangMoeglich: true,
    text: `Du bist noch nicht eingestempelt. ${was} öffnet sich mit dem Einstempeln.`,
  }
}

/** Eine Einheit, so viel wie zum Auflösen einer Gruppenangabe nötig ist. */
export interface Einheit {
  id: string
  name: string
  type: string
}

/**
 * Welche Einheit meint die Gruppenangabe am Dienst?
 *
 * WARUM DAS NÖTIG IST
 * Im Bestand steht an dieser Stelle zweierlei, nachgesehen am 07.12.2026:
 * Der Rechendienst schreibt die KENNUNG der Einheit in `ScheduleEntry.gruppe`
 * (`gruppe: eintrag.einheitId`), von Hand gepflegte Pläne und
 * `Employee.gruppe` tragen den NAMEN („Bärenbande", „Gruppe 1"). Wer nur
 * eines davon kennt, findet für die Hälfte der Dienste keine Gruppe — und
 * hält das für „keinem zugeordnet".
 *
 * Gesucht wird erst über die Kennung, dann über den Namen. Ist der Name nicht
 * eindeutig, wird NICHT geraten: Zwei Gruppen gleichen Namens an einem
 * Standort sind ein Datenfehler, und im Zweifel die falsche Gruppenliste zu
 * öffnen wäre genau das Leck, das diese Datei verhindern soll.
 */
export function gruppeAufloesen(
  angabe: string | null | undefined, einheiten: Einheit[],
): Einheit | null {
  const wert = (angabe ?? '').trim()
  if (!wert) return null
  const gruppen = einheiten.filter(e => e.type === 'gruppe')

  const nachKennung = gruppen.find(e => e.id === wert)
  if (nachKennung) return nachKennung

  const nachName = gruppen.filter(
    e => e.name.trim().toLowerCase() === wert.toLowerCase())
  return nachName.length === 1 ? nachName[0] : null
}
