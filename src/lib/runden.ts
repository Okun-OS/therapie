/**
 * §329 Kaufmännisch runden — an EINER Stelle.
 *
 * WER SIE BENUTZT
 * Alles, was aus einem ZUSCHLAG einen Betrag in Cent macht: die
 * Monatsgrundlagen der Abrechnung, die Übergabe an das Lohnbüro, die
 * Aufteilung in steuerfrei und steuerpflichtig, die Zuschlagsübersicht auf
 * dem Bildschirm und ihre Datei.
 *
 * WER SIE NOCH NICHT BENUTZT — und das ist ein offener Punkt, kein Zustand
 * Die Rechenmaschine der Abrechnung (`payroll-engine.ts`) und dreizehn
 * weitere Lohn-Module runden weiter mit der alten Zeile. Gemessen am
 * 09.12.2026: 2.755,00 € × 9,3 % = 256,215 € werden dort 256,21 € Beitrag.
 * Dort ist mehr zu klären als diese Funktion (je Zweig runden, die Summe aus
 * den gerundeten Zweigen, die Rechtsquelle dazu) — deshalb ein eigener
 * Schritt: `STAND.md`, „Lohn: Die Abrechnung geht nicht auf".
 *
 * WAS HIER VORHER WAR
 * `Math.round(betrag * 100) / 100`, an jeder Stelle einzeln hingeschrieben.
 * Das sieht nach kaufmännischem Runden aus und ist es an genau der Stelle
 * nicht, an der es darauf ankommt — am halben Cent:
 *
 *   – 1,005 € sind im Rechner 1,00499999999999989… Mal hundert ergibt
 *     100,49999999999999, gerundet 100 — also 1,00 € statt 1,01 €.
 *   – Derselbe Betrag, aus denselben Tagen in anderer REIHENFOLGE summiert,
 *     ist einmal 8,475000000000001 und einmal 8,474999999999998 — also
 *     einmal 8,48 € und einmal 8,47 €.
 *
 * Der Bildschirm rundete währenddessen mit dem Werkzeug des Browsers, das
 * auf der Dezimalzahl rundet (1,005 → 1,01). Für denselben Zuschlag konnten
 * so zwei Zahlen dastehen: eine auf dem Bildschirm, eine in der Datei für
 * das Lohnbüro. Gefunden am 09.12.2026, als die Testdaten zum ersten Mal
 * einen Zuschlag von genau einem halben Cent ergaben.
 *
 * WIE JETZT
 * Ein Betrag, der bis auf ein Zehnmillionstel Cent auf einem halben Cent
 * liegt, IST der halbe Cent — und wird von der Null weg gerundet (aus
 * 8,475 werden 8,48, aus −8,475 werden −8,48).
 *
 * WARUM DIE TOLERANZ NIEMANDEN BETRÜGT
 * Ein Zuschlag ist Minuten × Stundenlohn (in Cent) × Prozent, geteilt durch
 * 600 000. Liegt so ein Betrag NICHT genau auf einem halben Cent, ist er
 * mindestens ein Sechstausendstel Cent davon entfernt — das Tausendfache
 * der Toleranz und mehr. Sie fängt also nur, was der Rechner an einem
 * EXAKTEN halben Cent verfälscht, und nichts sonst.
 */
const TOLERANZ = 1e-7

export function kaufmaennisch(betrag: number, stellen = 2): number {
  if (!Number.isFinite(betrag)) return betrag
  const faktor = 10 ** stellen
  const gerundet = Math.round(Math.abs(betrag) * faktor + TOLERANZ) / faktor
  // Aus −0,004 wird 0, nicht −0: Eine negative Null stünde als „-0,00 €" auf dem Bildschirm.
  return gerundet === 0 ? 0 : Math.sign(betrag) * gerundet
}
