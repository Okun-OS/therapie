/**
 * §301 Die Regeln der Tagesliste — wer da ist, wer fehlt, wer abholen darf.
 *
 * Reine Rechnung, ohne Datenbank. Die Schnittstellen holen die Daten, diese
 * Datei entscheidet, was sie bedeuten — damit dieselbe Frage in der Liste der
 * Fachkraft, in der Übersicht der Leitung und später in der Eltern-App
 * dieselbe Antwort bekommt.
 */

/** Ein Aufenthalt: von Kommen bis Gehen. Offen, solange `gehen` fehlt. */
export interface AufenthaltKurz {
  kommen: string
  gehen: string | null
  /**
   * §306 Wann eine Fachkraft den Aufenthalt bestätigt hat. `null` heißt: Es
   * ist bisher nur eine MELDUNG der Eltern. Fehlt das Feld ganz, gilt der
   * Aufenthalt als bestätigt — so bleibt alles, was vor Stufe 2 geschrieben
   * wurde und nur `kommen`/`gehen` kennt, was es war.
   */
  bestaetigtAm?: Date | string | null
  /**
   * §310 Die Uhrzeit, zu der Eltern „ist weg" gemeldet haben — solange die
   * Gruppe die Abholung noch nicht bestätigt hat. Leer, wenn nichts wartet.
   */
  gehenGemeldet?: string | null
}

/** Ist das bisher nur eine Meldung der Eltern, die noch niemand bestätigt hat? */
export function nurGemeldet(a: AufenthaltKurz): boolean {
  return a.bestaetigtAm === null
}

/**
 * §310 Wartet an diesem Aufenthalt eine gemeldete Abholung auf Bestätigung?
 *
 * Nur an einem OFFENEN Aufenthalt. Ist das Gehen gebucht, ist die Frage
 * erledigt — gleich, was in dem Feld noch stünde.
 */
export function abholungGemeldet(a: AufenthaltKurz): boolean {
  return !a.gehen && !!a.gehenGemeldet
}

/**
 * §312 Was ein Tipp an der Tür bedeutet.
 *
 * EIN Schild je Tür — das Programm weiß, ob das Kind gerade da ist, und
 * schaltet um. Aber nur in den beiden Lagen, in denen es nichts zu deuten
 * gibt:
 *
 *   erwartet                       → „ist da" melden
 *   da, keine Abholung gemeldet    → „ist weg" melden
 *
 * In jeder anderen Lage wird NICHTS gemeldet, sondern gezeigt und gefragt.
 * Ein Tipp ist schnell getan — auch aus Versehen, auch zweimal. Wo er zwei
 * Dinge heißen kann, entscheidet nicht das Programm, welches gemeint war:
 *
 *   gemeldet     Die Ankunft ist gemeldet, die Gruppe hat noch nicht
 *                bestätigt. Ein zweiter Tipp heißt entweder „doch nicht"
 *                oder „wird schon wieder abgeholt".
 *   da, Abholung gemeldet   Dasselbe von der anderen Seite.
 *   gegangen     War da und ist weg. Kommt es wieder — oder wurde nur noch
 *                einmal gegen das Schild gekommen?
 *   abgemeldet   Für heute abgemeldet und steht doch an der Tür? Dann sagt
 *                es jemand ausdrücklich.
 *   da, aber erst seit Minuten   Beide Eltern bringen das Kind, beide halten
 *                ihr Telefon ans Schild — „sicher ist sicher". Hat die
 *                Fachkraft an der Tür die erste Meldung schon bestätigt, wäre
 *                der zweite Tipp eine Abholung, zwanzig Sekunden nach der
 *                Ankunft. In der Bringzeit ist das der wahrscheinlichste
 *                Doppeltipp überhaupt, und er sähe aus wie eine echte Meldung.
 *                Wer sein Kind wirklich nach fünf Minuten wieder mitnimmt,
 *                tippt einmal mehr.
 */
export type Tuerschritt = 'da' | 'weg' | 'fragen'

/** So lange nach dem Kommen heißt ein Tipp an der Tür noch nicht „wird abgeholt". */
export const TUER_BEDENKZEIT_MINUTEN = 10

/**
 * `minutenDa`: wie lange der offene Aufenthalt schon läuft. Nur in der Lage
 * „da" von Belang; überall sonst wird ohnehin gefragt oder „ist da" gemeldet.
 */
export function tuerschritt(
  stand: Tagesstand, wartendeAbholung: boolean, minutenDa: number,
): Tuerschritt {
  if (stand === 'erwartet') return 'da'
  if (stand === 'da' && !wartendeAbholung) {
    // Eine unlesbare Dauer (NaN) fällt mit Absicht auf „fragen": Im Zweifel
    // handelt das Programm nicht.
    return minutenDa >= TUER_BEDENKZEIT_MINUTEN ? 'weg' : 'fragen'
  }
  return 'fragen'
}

/** Minuten zwischen zwei Uhrzeiten desselben Tages („HH:MM"). */
export function minutenZwischen(von: string, bis: string): number {
  const m = (uhr: string) => {
    const [h, min] = uhr.split(':').map(Number)
    return h * 60 + min
  }
  return m(bis) - m(von)
}

export interface AbwesenheitKurz {
  von: string
  bis: string
}

export type Tagesstand =
  /** Ist jetzt da — ein Aufenthalt ist offen UND von einer Fachkraft bestätigt. */
  | 'da'
  /** §306 Die Eltern haben „ist da" gemeldet; bestätigt hat es noch niemand. */
  | 'gemeldet'
  /** War heute da und ist wieder gegangen. */
  | 'gegangen'
  /** Für heute abgemeldet. */
  | 'abgemeldet'
  /** Weder da noch abgemeldet. */
  | 'erwartet'

/**
 * Der Stand eines Kindes an einem Tag.
 *
 * WARUM MEHRERE AUFENTHALTE AM TAG
 * Ein Kind geht mittags zum Arzt und kommt wieder. Mit einem einzigen
 * Eintrag je Tag gäbe es dafür nur zwei schlechte Möglichkeiten: die erste
 * Gehzeit überschreiben (dann fehlt die Lücke in der Dokumentation) oder das
 * Wiederkommen nicht erfassen (dann steht ein anwesendes Kind als gegangen
 * da). Deshalb ist ein Aufenthalt eine eigene Zeile.
 *
 * WARUM DIE WIRKLICHKEIT DIE MELDUNG SCHLÄGT
 * Ist ein Kind abgemeldet und steht trotzdem in der Tür, gilt „da". Eine
 * Abmeldung ist eine Ankündigung; der offene Aufenthalt ist eine Tatsache,
 * für die jemand die Aufsicht trägt.
 *
 * §306 WARUM „GEMELDET" NICHT „DA" IST
 * Die Aufsichtspflicht beginnt nicht, wenn ein Elternteil auf einen Knopf
 * tippt. Sie beginnt, wenn eine Fachkraft das Kind übernimmt. Zählte die
 * Meldung als Anwesenheit, behauptete die Liste etwas über die Aufsicht, das
 * nicht stimmt — und bei einer Räumung stünde ein Kind auf dem Zettel, das
 * noch im Auto sitzt. Deshalb zwei Stände: Die Eltern MELDEN, die Fachkraft
 * BESTÄTIGT, und erst das Bestätigte ist „da".
 */
export function tagesstand(
  aufenthalte: AufenthaltKurz[],
  abwesenheiten: AbwesenheitKurz[],
  tag: string,
): Tagesstand {
  const offen = aufenthalte.filter(a => !a.gehen)
  // Ein bestätigter offener Aufenthalt geht vor: Steht daneben noch eine
  // unbestätigte Meldung, ist das Kind trotzdem da.
  if (offen.some(a => !nurGemeldet(a))) return 'da'
  if (offen.length > 0) return 'gemeldet'
  if (aufenthalte.length > 0) return 'gegangen'
  if (abwesenheiten.some(a => a.von <= tag && tag <= a.bis)) return 'abgemeldet'
  return 'erwartet'
}

const UHRZEIT = /^([01]\d|2[0-3]):[0-5]\d$/

/** Ist das eine Uhrzeit „HH:MM"? */
export function istUhrzeit(wert: unknown): wert is string {
  return typeof wert === 'string' && UHRZEIT.test(wert)
}

export type Buchungspruefung =
  | { ok: true }
  /** Nichts zu tun — der gewünschte Zustand besteht schon. Kein Fehler. */
  | { ok: false; schonSo: true; text: string }
  | { ok: false; schonSo: false; text: string }

/**
 * Darf „Kommen" gebucht werden?
 *
 * Zweimal Kommen ist einmal Kommen. Bringt der Vater das Kind und tippt die
 * Fachkraft es zehn Sekunden später ebenfalls an, ist das kein Fehler und
 * kein zweiter Aufenthalt — es ist dieselbe Tatsache, zweimal bemerkt.
 */
export function kommenPruefen(
  aufenthalte: AufenthaltKurz[], uhrzeit: string,
): Buchungspruefung {
  if (!istUhrzeit(uhrzeit)) {
    return { ok: false, schonSo: false, text: 'Die Uhrzeit ist keine gültige Zeit.' }
  }
  if (aufenthalte.some(a => !a.gehen)) {
    return { ok: false, schonSo: true, text: 'Das Kind ist bereits angemeldet.' }
  }
  const spaetestesGehen = aufenthalte
    .map(a => a.gehen!).sort().pop()
  if (spaetestesGehen && uhrzeit < spaetestesGehen) {
    return {
      ok: false, schonSo: false,
      text: `Das Kind ist heute erst um ${spaetestesGehen} gegangen — ein `
        + 'neues Kommen kann nicht davor liegen.',
    }
  }
  return { ok: true }
}

/** Darf „Gehen" gebucht werden? */
export function gehenPruefen(
  aufenthalte: AufenthaltKurz[], uhrzeit: string,
): Buchungspruefung {
  if (!istUhrzeit(uhrzeit)) {
    return { ok: false, schonSo: false, text: 'Die Uhrzeit ist keine gültige Zeit.' }
  }
  const offen = aufenthalte.find(a => !a.gehen)
  if (!offen) {
    return aufenthalte.length > 0
      ? { ok: false, schonSo: true, text: 'Das Kind ist bereits abgemeldet.' }
      : { ok: false, schonSo: false, text: 'Das Kind ist heute nicht angemeldet.' }
  }
  if (uhrzeit < offen.kommen) {
    /*
     * Eine Gehzeit vor der Kommzeit ist immer ein Tippfehler — und in einem
     * Dokument nach §47 SGB VIII schlimmer als eine fehlende: Sie sieht aus
     * wie eine Angabe.
     */
    return {
      ok: false, schonSo: false,
      text: `Das Kind ist um ${offen.kommen} gekommen — das Gehen kann nicht `
        + 'davor liegen.',
    }
  }
  return { ok: true }
}

/** Ein Kontakt, so viel wie für die Abholfrage nötig ist. */
export interface KontaktKurz {
  sorgeberechtigt: boolean
  abholberechtigt: boolean
  abholenVon: string | null
  abholenBis: string | null
  status: string
}

/**
 * Darf dieser Mensch das Kind an diesem Tag abholen?
 *
 * Nur BESTÄTIGTE Kontakte zählen — das ist das Zwei-Augen-Prinzip aus dem
 * Konzept: Eltern tragen ein, die Einrichtung bestätigt. Wer die App eines
 * Elternteils übernimmt, bekommt damit kein Kind mit, weil die Kita niemanden
 * herausgibt, den sie nicht bestätigt hat.
 *
 * Sorgeberechtigte brauchen keine Frist: Ihr Recht kommt aus der Sorge, nicht
 * aus einer Vollmacht. Alle anderen brauchen eine Vollmacht mit Anfang UND
 * Ende — auch die „Dauervollmacht".
 */
export function darfAbholen(k: KontaktKurz, tag: string): boolean {
  if (k.status !== 'bestaetigt') return false
  if (k.sorgeberechtigt) return true
  if (!k.abholberechtigt) return false
  if (!k.abholenVon || !k.abholenBis) return false
  return k.abholenVon <= tag && tag <= k.abholenBis
}

/** Die längste Laufzeit einer Vollmacht in Tagen — ein Jahr. */
export const HOECHSTE_VOLLMACHT_TAGE = 366

function alsTage(iso: string): number {
  const [j, m, t] = iso.slice(0, 10).split('-').map(Number)
  const d = Date.UTC(j, m - 1, t)
  // Der 31. Februar wird sonst stillschweigend zum 3. März.
  const zurueck = new Date(d)
  if (zurueck.getUTCFullYear() !== j || zurueck.getUTCMonth() !== m - 1
    || zurueck.getUTCDate() !== t) return NaN
  return d / 86400000
}

/**
 * Prüft die Laufzeit einer Abholvollmacht. Gibt den Grund im Klartext zurück
 * oder `null`, wenn sie in Ordnung ist.
 *
 * WARUM JEDE VOLLMACHT EIN ENDE HAT
 * Die Lehre steht im Programm schon zweimal (Abgabesperre §166, Gruppenfahrt
 * §182): Etwas ohne Ende steht in zwei Jahren noch da. Bei einer
 * Abholvollmacht ist das keine Unordnung, sondern ein Risiko — die Nachbarin
 * von vor drei Jahren, mit der man sich zerstritten hat, steht noch auf der
 * Liste. Ein Jahr ist die Obergrenze; danach wird neu bestätigt.
 */
export function vollmachtFehler(
  von: string | null | undefined, bis: string | null | undefined,
): string | null {
  if (!von) return 'Die Vollmacht braucht einen ersten Tag.'
  if (!bis) return 'Die Vollmacht braucht einen letzten Tag — auch eine Dauervollmacht.'
  const a = alsTage(von)
  const b = alsTage(bis)
  if (Number.isNaN(a)) return 'Der erste Tag ist kein gültiges Datum.'
  if (Number.isNaN(b)) return 'Der letzte Tag ist kein gültiges Datum.'
  if (b < a) return 'Der letzte Tag liegt vor dem ersten.'
  if (b - a + 1 > HOECHSTE_VOLLMACHT_TAGE) {
    return 'Eine Vollmacht gilt höchstens ein Jahr. Danach wird sie neu bestätigt.'
  }
  return null
}

/** Eine Gruppenzugehörigkeit mit Anfang und optionalem Ende. */
export interface ZugehoerigkeitKurz {
  unitId: string
  von: string
  bis: string | null
}

/**
 * In welcher Gruppe ist das Kind an diesem Tag?
 *
 * Mit Anfang und Ende, weil Kinder im Sommer die Gruppe wechseln — und die
 * Anwesenheiten des Vorjahres bei der alten Gruppe bleiben müssen. Gibt es
 * (durch einen Eingabefehler) zwei gleichzeitig, gilt die jüngere: Sie ist
 * die, die jemand zuletzt gemeint hat.
 */
export function gruppeAm(
  zugehoerigkeiten: ZugehoerigkeitKurz[], tag: string,
): string | null {
  const passend = zugehoerigkeiten
    .filter(z => z.von <= tag && (!z.bis || tag <= z.bis))
    .sort((a, b) => b.von.localeCompare(a.von))
  return passend[0]?.unitId ?? null
}

/** Eine vereinbarte Betreuungszeit an einem Wochentag (1 = Montag … 7 = Sonntag). */
export interface BetreuungszeitKurz {
  wochentag: number
  von: string
  bis: string
}

/** Der Wochentag eines Datums: 1 = Montag … 7 = Sonntag. */
export function wochentagVon(tag: string): number {
  const [j, m, t] = tag.slice(0, 10).split('-').map(Number)
  const w = new Date(Date.UTC(j, m - 1, t)).getUTCDay()
  return w === 0 ? 7 : w
}

/**
 * Die vereinbarte Betreuungszeit an diesem Tag — oder `null`.
 *
 * WOFÜR DER DIENSTPLAN DAS BRAUCHT
 * Die Anwesenheit sagt erst hinterher, wie viele Kinder da waren. Die
 * Betreuungszeit sagt es vorher: Von 22 Kindern einer Gruppe haben vielleicht
 * nur sechs einen Platz über 15 Uhr hinaus — dann reicht nachmittags eine
 * Kraft statt zwei. Ohne diese Angabe rechnet ein Plan den ganzen Tag mit 22.
 */
export function betreuungAm(
  zeiten: BetreuungszeitKurz[], tag: string,
): { von: string; bis: string } | null {
  const z = zeiten.find(x => x.wochentag === wochentagVon(tag))
  return z ? { von: z.von, bis: z.bis } : null
}

/**
 * Hat das Kind an diesem Tag einen vereinbarten Betreuungstag?
 *
 * Sind GAR KEINE Zeiten hinterlegt, gilt jeder Tag. Die Angabe ist freiwillig
 * — und ein Kind, bei dem sie noch niemand eingetragen hat, darf deshalb
 * nicht aus der Liste der Erwarteten fallen. Das wäre die gefährliche
 * Richtung des Fehlers: Ein fehlendes Kind, nach dem niemand fragt.
 */
export function heuteVereinbart(zeiten: BetreuungszeitKurz[], tag: string): boolean {
  return zeiten.length === 0 || betreuungAm(zeiten, tag) !== null
}

