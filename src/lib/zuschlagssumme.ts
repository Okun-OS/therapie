/**
 * §329 Die Summe der Zuschläge eines Menschen — so gebildet, wie die
 * Abrechnung sie bildet. Reine Rechnung, ohne Datenbank.
 *
 * WORUM ES GEHT
 * Zuschläge entstehen je REGEL („Nachtzuschlag 20–24 Uhr", „Nachtzuschlag
 * 0–6 Uhr", „Sonntagszuschlag"). Auf der Abrechnung und in der Übergabe an
 * das Lohnbüro stehen sie je ART (Nacht, Samstag, Sonntag, Feiertag,
 * Mehrarbeit, Sonstige): Die Beträge aller Regeln einer Art werden
 * zusammengezählt, auf den Cent gerundet — und die Summe ist die Summe dieser
 * gerundeten Zeilen. Nur so ergeben die Zeilen eines Blatts seine Summe.
 *
 * WAS VORHER WAR
 * Die Zuschlagsübersicht auf dem Bildschirm zählte die ungerundeten Beträge
 * aller Regeln zusammen und rundete EINMAL am Ende. Nacht 2,58333 € und
 * Sonntag 5,33333 € ergaben dort 7,92 € — in der Datei für das Lohnbüro
 * 2,58 + 5,33 = 7,91 €. Ein Cent Unterschied für denselben Menschen im selben
 * Monat, sobald zwei Zuschlagsarten zusammenkamen.
 *
 * Die Zuordnung einer Regel zu ihrer Art stand in `payroll-monat.ts`; sie
 * steht jetzt hier, damit beide Wege DIESELBE benutzen und nicht eine zweite.
 */
import { kaufmaennisch } from './runden'

export type Zuschlagsart = 'night' | 'saturday' | 'sunday' | 'holiday' | 'overtime' | 'other'

/** Zuschlagsart einer Regel — bestimmt, in welcher Zeile sie auf der Abrechnung landet. */
export function zuschlagsart(typ: string, name: string): Zuschlagsart {
  const t = `${typ} ${name}`.toLowerCase()
  if (t.includes('night') || t.includes('nacht')) return 'night'
  if (t.includes('holiday') || t.includes('feiertag')) return 'holiday'
  if (t.includes('sunday') || t.includes('sonntag')) return 'sunday'
  if (t.includes('saturday') || t.includes('samstag')) return 'saturday'
  if (t.includes('overtime') || t.includes('überstunde') || t.includes('ueberstunde')) return 'overtime'
  return 'other'
}

/** Die Beträge je Art: zusammengezählt, dann auf den Cent gerundet. */
export function betraegeJeArt(posten: { art: Zuschlagsart; euros: number }[]): Map<Zuschlagsart, number> {
  const roh = new Map<Zuschlagsart, number>()
  for (const p of posten) roh.set(p.art, (roh.get(p.art) ?? 0) + p.euros)
  return new Map(Array.from(roh.entries()).map(([art, betrag]) => [art, kaufmaennisch(betrag)]))
}

/** Die Summe wie auf der Abrechnung: die Summe der gerundeten Zeilen je Art. */
export function summeWieAbrechnung(posten: { art: Zuschlagsart; euros: number }[]): number {
  return kaufmaennisch(Array.from(betraegeJeArt(posten).values()).reduce((summe, betrag) => summe + betrag, 0))
}
