/**
 * §342 Die Umlagen eines Abrechnungsmonats — für jeden Weg, auf dem eine Abrechnung entsteht.
 *
 * Diese Zeilen standen im Lohnlauf (`api/payroll/vorbereiten`) und nur dort. Die einzelne Abrechnung von Hand
 * (`api/payroll`) rechnete deshalb OHNE Umlagesätze: U1, U2 und Insolvenzgeldumlage wurden als 0,00 € gespeichert,
 * die Kosten des Arbeitgebers waren zu niedrig, und die Übergabedatei kannte die Umlagen dieser Person nicht. Jetzt
 * fragen beide Wege hier.
 */

import { prisma } from './prisma'
import {
  betriebsgroesse, saetzeFuerMonat,
  type Umlagesaetze, type Katalogeintrag, type Kassenwahl,
} from './umlagen'

export interface Umlagegrundlagen {
  /** Die Sätze der Kasse für DIESEN Abrechnungsmonat — ohne Kasse: nichts hinterlegt */
  saetzeFuer: (kasse?: string | null) => Umlagesaetze
  /** Nimmt der Betrieb am U1-Verfahren teil? (§3 AAG: nach der Größe des ARBEITGEBERS) */
  u1Pflichtig: boolean
}

export async function umlageGrundlagen(customerId: string, year: number, month: number): Promise<Umlagegrundlagen> {
  // §159 Die Umlagen. Zwei Dinge werden einmal fuer den ganzen Lauf bestimmt:
  // die Saetze je Krankenkasse (sie stehen in deren Satzung) und die
  // Betriebsgroesse (sie entscheidet ueber die Teilnahme am U1-Verfahren).
  //
  // Gezaehlt wird ueber ALLE aktiven Beschaeftigten des Unternehmens, nicht
  // nur ueber die des abgerechneten Standorts: §3 AAG stellt auf den
  // Arbeitgeber ab, nicht auf den Betriebsteil.
  const alleFuerGroesse = await prisma.employee.findMany({
    where: { customerId, active: true },
    select: { weeklyHours: true },
  })
  const groesse = betriebsgroesse(
    alleFuerGroesse.map(e => ({ wochenstunden: e.weeklyHours ?? 0 })))

  // §175 Die Umlagesätze DIESES Abrechnungsmonats.
  //
  // Vorher stand hier „der eine Satz je Kasse". Das ging so lange gut, wie
  // keine Kasse ihre Sätze unterjährig ändert — allein 2026 tun das drei:
  // die DAK zum 1. September (U1 von 3,90 auf 1,80 % bei 80 % Erstattung),
  // die IKK classic zum 1. August, die AOK Sachsen-Anhalt die U2 zum 1. Juli.
  // Eine Augustabrechnung mit dem Januarsatz wäre falsch, ohne dass etwas
  // fehlt oder warnt.
  const [kassenwahlen, katalogRoh] = await Promise.all([
    prisma.krankenkassensatz.findMany({ where: { customerId } }),
    prisma.umlageKatalog.findMany(),
  ])
  const wahlListe: Kassenwahl[] = kassenwahlen.map(w => ({
    kasse: w.kasse, u1Erstattung: w.u1Erstattung, u1Satz: w.u1Satz,
    u2Satz: w.u2Satz, gueltigAb: w.gueltigAb,
  }))
  const katalogListe: Katalogeintrag[] = katalogRoh.map(k => ({
    kasse: k.kasse, u1Erstattung: k.u1Erstattung, u1Satz: k.u1Satz,
    u2Satz: k.u2Satz, gueltigAb: k.gueltigAb, geprueft: k.geprueft,
  }))
  const saetzeFuer = (kasse?: string | null): Umlagesaetze => {
    if (!kasse) return { u1: null, u2: null, u1Erstattung: null }
    return saetzeFuerMonat(kasse, wahlListe, katalogListe, year, month)
  }
  return { saetzeFuer, u1Pflichtig: groesse.u1Pflichtig }
}
