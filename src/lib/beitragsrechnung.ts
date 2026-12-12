/**
 * §332 Die Beitragsrechnung nach der Beitragsverfahrensverordnung — an EINER
 * Stelle, für den Regelfall und für den Übergangsbereich.
 *
 * WARUM ES DAS GIBT
 * Die Beiträge standen an drei Stellen (Rechenkern, Einmalbezug,
 * Beschäftigungsart), jede mit ihrer eigenen Rundung, und alle drei rechneten
 * anders, als die Verordnung es vorschreibt. Gemessen am 09.12.2026:
 *
 *   – Die Zeilen einer Abrechnung ergaben nicht ihre Summe. Jeder Zweig war
 *     für sich gerundet, die Summe der Abzüge aber die gerundete Summe der
 *     UNGERUNDETEN Zweige, und das Netto rechnete mit ihr. Bei 2.000,15 €
 *     brutto: 186,01 + 175,01 + 36,00 + 26,00 = 423,02 € — ausgewiesen
 *     423,03 €. So bei rund jedem dritten krummen Brutto.
 *   – Der Zusatzbeitrag der Krankenkasse wurde mit dem allgemeinen Beitrag in
 *     EINEM Satz gerechnet. Er ist gesondert zu berechnen und für sich zu
 *     runden — bei 2.345,67 € sind das 171,23 + 34,01 = 205,24 €, nicht
 *     205,25 €.
 *   – Im Übergangsbereich trug der ARBEITGEBER den Abschlag, den ein
 *     Arbeitnehmer für seine Kinder bekommt: Sein Anteil war „Gesamtbeitrag
 *     minus Arbeitnehmeranteil", und der Arbeitnehmeranteil war schon um den
 *     Abschlag gekürzt. Im amtlichen Beispiel 20,01 € statt 18,56 €.
 *
 * DIE REGELN (Beitragsverfahrensverordnung, gelesen am 09.12.2026 auf
 * gesetze-im-internet.de; dazu die Grundsätzlichen Hinweise des
 * GKV-Spitzenverbands vom 28.03.2024, Abschnitt 3.3)
 *
 *   §1 Abs. 2    Zwischenergebnisse werden NICHT gerundet. Das Ergebnis hat
 *                zwei Dezimalstellen; die zweite wird erhöht, wenn die dritte
 *                5 bis 9 ist — kaufmännisch (`runden.ts`).
 *   §2 Abs. 1    Satz 1: Tragen beide je die Hälfte, wird der HALBE
 *                Beitragssatz auf das Entgelt angewandt und das GERUNDETE
 *                Ergebnis verdoppelt. Satz 3: Tragen sie nicht je die Hälfte,
 *                ist der Beitrag die Summe der getrennt berechneten,
 *                gerundeten Anteile. Satz 4: Was der Beschäftigte allein
 *                trägt (der Zuschlag für Kinderlose), wird eigens berechnet.
 *   §2 Abs. 2    Übergangsbereich. Satz 1: der Gesamtbeitrag aus der
 *                beitragspflichtigen Einnahme (halber Satz, gerundet,
 *                verdoppelt). Satz 3: der Anteil des Arbeitnehmers aus SEINER,
 *                kleineren Einnahme (halber Satz, gerundet). Satz 4: Der
 *                Arbeitgeber trägt den Rest. Satz 6 und 7: Zuschlag und
 *                Abschlag eigens, jeder für sich gerundet.
 *
 * Der Zusatzbeitrag der Krankenkasse ist ein eigener Beitrag: gesondert zu
 * berechnen und im Beitragsnachweis gesondert auszuweisen. Deshalb hat die
 * Krankenversicherung hier zwei Rechnungen und nicht eine.
 *
 * Reine Rechnung, ohne Datenbank und ohne Kalender: Jede Funktion bekommt
 * Entgelt und Sätze und gibt Cent-Beträge zurück. Die amtlichen Beispiele
 * stehen als Tests daneben (`beitragsrechnung.test.ts`).
 */
import { kaufmaennisch } from './runden'

/** Ein Versicherungszweig: was der Arbeitnehmer trägt, was der Arbeitgeber. */
export interface Zweig {
  an: number
  ag: number
}

/** Die Summe zweier Cent-Beträge — ohne das Rauschen, das eine Kommazahl beim Addieren aufsammelt. */
const summe = (...betraege: number[]) => kaufmaennisch(betraege.reduce((s, b) => s + b, 0))

/**
 * §2 Abs. 1 Satz 1 BVV — je zur Hälfte getragen (Rente, Arbeitslosen-
 * versicherung, der allgemeine Beitrag und der Zusatzbeitrag der
 * Krankenversicherung, die Pflegeversicherung ohne Zuschlag und Abschlag).
 *
 * Der HALBE Satz auf das Entgelt, gerundet — das ist der Anteil jeder Seite.
 * Der Beitrag ist das Doppelte davon und deshalb immer eine gerade Zahl Cent.
 */
export function jeZurHaelfte(entgelt: number, satz: number): Zweig {
  const halb = kaufmaennisch(entgelt * (satz / 2))
  return { an: halb, ag: halb }
}

/** §2 Abs. 1 Satz 3 und 4 BVV — ein getrennt berechneter Anteil: Satz auf das Entgelt, gerundet. */
export function anteil(entgelt: number, satz: number): number {
  return kaufmaennisch(entgelt * satz)
}

// ── Krankenversicherung ─────────────────────────────────────────────────────

export interface Krankenbeitrag extends Zweig {
  /** Der Anteil je Seite aus dem allgemeinen Beitragssatz */
  allgemein: number
  /** Der Anteil je Seite aus dem Zusatzbeitragssatz der Kasse — ein eigener Beitrag */
  zusatz: number
}

/**
 * Der Krankenversicherungsbeitrag: ZWEI Rechnungen.
 *
 * Der allgemeine Beitrag (14,6 %) und der Zusatzbeitrag der Kasse werden je
 * zur Hälfte getragen — aber der Zusatzbeitrag ist gesondert zu berechnen und
 * im Beitragsnachweis gesondert auszuweisen. Jeder wird für sich gerundet.
 *
 * Hier stand EIN Satz (allgemein plus Zusatz) und eine Rundung. Bei
 * 2.345,67 € mit 2,9 % Zusatzbeitrag: 171,23 € + 34,01 € = 205,24 € je Seite;
 * mit dem zusammengezählten Satz von 8,75 % waren es 205,25 €.
 */
export function krankenbeitrag(entgelt: number, allgemeinerSatz: number, zusatzSatz: number): Krankenbeitrag {
  const allgemein = jeZurHaelfte(entgelt, allgemeinerSatz).an
  const zusatz = jeZurHaelfte(entgelt, zusatzSatz).an
  const jeSeite = summe(allgemein, zusatz)
  return { an: jeSeite, ag: jeSeite, allgemein, zusatz }
}

// ── Pflegeversicherung ──────────────────────────────────────────────────────

export interface Pflegesaetze {
  /** Der Satz des Arbeitnehmers OHNE Zuschlag und Abschlag (außerhalb Sachsens der halbe Beitragssatz) */
  an: number
  /** Der Satz des Arbeitgebers */
  ag: number
  /** Der Zuschlag für Kinderlose — 0, wenn er nicht anfällt */
  zuschlag: number
  /** Der Abschlag für Kinder, schon mit der Zahl der Kinder malgenommen — 0, wenn keiner anfällt */
  abschlag: number
}

export interface Pflegebeitrag extends Zweig {
  /** Der Zuschlag für Kinderlose, den der Arbeitnehmer allein trägt (in `an` enthalten) */
  zuschlag: number
  /** Der Abschlag für Kinder (in `an` schon abgezogen; im Regelfall steckt er im Satz und ist hier 0) */
  abschlag: number
}

/**
 * Der Pflegeversicherungsbeitrag im Regelfall (§2 Abs. 1 Satz 3 und 4 BVV).
 *
 * Arbeitgeber und Arbeitnehmer tragen hier fast nie dasselbe (Zuschlag für
 * Kinderlose, Abschläge für Kinder, Sachsen) — der Beitrag ist deshalb die
 * Summe der getrennt berechneten, gerundeten Anteile:
 *
 *   Arbeitgeber     Entgelt × sein Satz
 *   Arbeitnehmer    Entgelt × sein um die Abschläge GEKÜRZTER Satz — „maßgebender
 *                   Beitragssatz ist der um etwaige Beitragsabschläge reduzierte"
 *                   (Grundsätzliche Hinweise, 3.3)
 *   Zuschlag        für Kinderlose GESONDERT: Entgelt × Zuschlagssatz, für sich
 *                   gerundet, vom Arbeitnehmer allein getragen
 *
 * Hier stand der Zuschlag im Satz des Arbeitnehmers (1,8 % + 0,6 % = 2,4 %) —
 * eine Rechnung, eine Rundung. Bei 2.345,67 € sind 42,22 € + 14,07 € = 56,29 €
 * und 2,4 % davon 56,30 €.
 */
export function pflegebeitrag(entgelt: number, saetze: Pflegesaetze): Pflegebeitrag {
  const ag = anteil(entgelt, saetze.ag)
  const grund = anteil(entgelt, Math.max(0, saetze.an - saetze.abschlag))
  const zuschlag = saetze.zuschlag > 0 ? anteil(entgelt, saetze.zuschlag) : 0
  return { an: summe(grund, zuschlag), ag, zuschlag, abschlag: 0 }
}

// ── Übergangsbereich (§2 Abs. 2 BVV) ────────────────────────────────────────

/**
 * Ein je zur Hälfte finanzierter Zweig im Übergangsbereich.
 *
 *   Gesamtbeitrag   halber Satz × beitragspflichtige Einnahme, gerundet, VERDOPPELT (Satz 1)
 *   Arbeitnehmer    halber Satz × SEINE kleinere Einnahme, gerundet (Satz 3)
 *   Arbeitgeber     Gesamtbeitrag minus Arbeitnehmeranteil (Satz 4)
 *
 * Hier wurde der Gesamtbeitrag mit dem VOLLEN Satz einmal gerundet. Das
 * Ergebnis der Verordnung ist immer eine gerade Zahl Cent; das alte konnte
 * ungerade sein und lag dann einen Cent daneben.
 */
export function uebergangJeZurHaelfte(einnahme: number, einnahmeAN: number, satz: number): Zweig & { gesamt: number } {
  const gesamt = summe(2 * kaufmaennisch(einnahme * (satz / 2)))
  const an = kaufmaennisch(einnahmeAN * (satz / 2))
  return { an, ag: summe(Math.max(0, gesamt - an)), gesamt }
}

/** Der Krankenversicherungsbeitrag im Übergangsbereich — wieder zwei Rechnungen, allgemein und Zusatz. */
export function uebergangKrankenbeitrag(
  einnahme: number, einnahmeAN: number, allgemeinerSatz: number, zusatzSatz: number,
): Zweig & { gesamt: number } {
  const allgemein = uebergangJeZurHaelfte(einnahme, einnahmeAN, allgemeinerSatz)
  const zusatz = uebergangJeZurHaelfte(einnahme, einnahmeAN, zusatzSatz)
  return { an: summe(allgemein.an, zusatz.an), ag: summe(allgemein.ag, zusatz.ag), gesamt: summe(allgemein.gesamt, zusatz.gesamt) }
}

/**
 * Der Pflegeversicherungsbeitrag im Übergangsbereich.
 *
 * Das amtliche Beispiel (Grundsätzliche Hinweise vom 28.03.2024, Abschnitt 3.3;
 * zwei Kinder unter 25, außerhalb Sachsens, Beitragssatz 3,4 %):
 *
 *   Arbeitsentgelt                                  950,00 €
 *   beitragspflichtige Einnahme (Satz 1)            836,45 €
 *   Einnahme für den Arbeitnehmeranteil (Satz 6)    581,08 €
 *
 *   Beitrag gesamt        836,45 × 1,7 % × 2        28,44 €
 *   rechnerischer Anteil des Arbeitnehmers
 *                         581,08 × 1,7 %             9,88 €
 *   Arbeitgeber           28,44 − 9,88              18,56 €
 *   Abschlag              581,08 × 0,25 %            1,45 €
 *   Arbeitnehmer          9,88 − 1,45                8,43 €
 *
 * Der Arbeitgeber trägt „Gesamtbeitrag minus RECHNERISCHER Arbeitnehmeranteil"
 * — der Abschlag kürzt nur, was der Arbeitnehmer zahlt. Hier wurde der Anteil
 * des Arbeitnehmers erst um den Abschlag gekürzt und DANN vom Gesamtbeitrag
 * abgezogen: Der Arbeitgeber zahlte den Abschlag (20,01 € statt 18,56 €), und
 * bei einem Kinderlosen sparte er sich den Zuschlag.
 *
 * Abschlag (Satz 7): auf die Einnahme des Arbeitnehmeranteils, für sich gerundet.
 * Zuschlag (Satz 6): auf die beitragspflichtige Einnahme — die GRÖSSERE —, für
 * sich gerundet, vom Arbeitnehmer allein getragen und zusätzlich zum
 * Gesamtbeitrag.
 *
 * SACHSEN: Dort trägt der Arbeitnehmer mehr als die Hälfte. `anSatz` ist der
 * Satz, mit dem SEIN rechnerischer Anteil gebildet wird (sonst der halbe
 * Beitragssatz). So hat es das Programm schon vorher gerechnet; an einer Quelle
 * für den Übergangsbereich in Sachsen ist es NICHT geprüft (`STAND.md`).
 */
export function uebergangPflegebeitrag(
  einnahme: number, einnahmeAN: number,
  saetze: { satz: number; anSatz?: number; zuschlag: number; abschlag: number },
): Pflegebeitrag & { gesamt: number } {
  const gesamtOhne = summe(2 * kaufmaennisch(einnahme * (saetze.satz / 2)))
  const rechnerisch = kaufmaennisch(einnahmeAN * (saetze.anSatz ?? saetze.satz / 2))
  const ag = summe(Math.max(0, gesamtOhne - rechnerisch))
  const abschlag = saetze.abschlag > 0 ? Math.min(rechnerisch, anteil(einnahmeAN, saetze.abschlag)) : 0
  const zuschlag = saetze.zuschlag > 0 ? anteil(einnahme, saetze.zuschlag) : 0
  return {
    an: summe(rechnerisch - abschlag + zuschlag),
    ag,
    zuschlag, abschlag,
    gesamt: summe(gesamtOhne - abschlag + zuschlag),
  }
}
