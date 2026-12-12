// §404 Einen Standort löschen — nur, wenn nichts mehr an ihm hängt.
//
// WARUM ES DIESE DATEI GIBT
// `DELETE /api/locations/[id]` (nur der Betreiber) löschte bis hierher die ZEILE des Standorts, und sonst
// nichts. Das Schema kennt mit Absicht fast keine Verknüpfungen der Datenbank: Rund sechzig Tabellen tragen den
// Standort als bloße Kennung. Ihre Zeilen blieben stehen — Beschäftigte, Konten, Pläne, Zeiten, Kinder, das
// Verbandbuch —, und keine Seite zeigte sie mehr, weil jede nach den Standorten der Sitzung fragt: nicht für
// eine Auskunft, nicht fürs Entfernen, nicht am Ende einer Aufbewahrungsfrist. Die Maske des Betreibers sagte
// dazu „Dieser Standort und alle zugehörigen Daten werden endgültig gelöscht". Das stimmte nicht. (§350 —
// aufgefallen bei den Abstimmungen der Kita-Edition und dort nur für deren Tabellen notiert; betroffen waren
// alle.)
//
// WAS JETZT GILT
// Gelöscht wird nur ein Standort, an dem nichts mehr hängt. Hängt etwas an ihm, wird NICHTS gelöscht, und die
// Antwort sagt, was es ist (`haengt`). Mit dem Standort gehen seine EINSTELLUNGEN (`GEHT_MIT`): Regeln,
// Dienste, Gruppen, Schließzeiten, Türschild und Gruppengeräte, der Chatraum des Hauses — Zeilen, die ohne ihn
// nichts bedeuten.
//
// WARUM NICHT „ALLES MITLÖSCHEN", WIE DIE MASKE ES VERSPRACH
// Arbeitszeiten, Abrechnungen und Kinderakten haben Aufbewahrungsfristen. Ein Knopf, der sie mit dem Haus
// wegnimmt, nähme sie VOR der Frist weg. Was mit einem Haus geschieht, das schließt, ist eine Frage an den
// Betreiber (`DEINE-LISTE.md`). Bis sie beantwortet ist, lehnt das Programm ab, statt still Reste zu
// hinterlassen.
//
// WOHER DIE LISTE DER TABELLEN KOMMT
// Aus dem Bauplan der Datenbank, zur Laufzeit: jede Tabelle mit einem Feld `locationId`. Eine Tabelle, die
// morgen dazukommt, hält das Löschen damit von selbst auf — so lange, bis jemand entscheidet, dass sie zu den
// Einstellungen gehört, und sie in `GEHT_MIT` einträgt. Andersherum (eine Liste der Tabellen, die AUFHALTEN)
// würde jede vergessene Tabelle wieder zu einem stillen Rest.
//
// Nur für den Server: Diese Datei greift auf die Datenbank zu.

import { Prisma } from '@prisma/client'
import { prisma } from './prisma'

/**
 * Tabellen, deren Zeilen EINSTELLUNGEN des Standorts sind — sie gehen mit ihm.
 *
 * Aufgenommen ist nur, was ohne den Standort nichts bedeutet und worüber niemand eine Auskunft verlangen kann,
 * der nicht selbst schon aufhält: Ein Chatraum hat Nachrichten, ein Planungslauf einen Planentwurf mit Namen —
 * aber beide gibt es nur, solange es Konten und Beschäftigte am Standort gibt, und die halten das Löschen auf.
 * Sind sie weg, sind Raum und Entwurf Reste, die mitgehen sollen.
 *
 * NICHT aufgenommen, mit Absicht: `PlanChange` (wer wann was am Plan geändert hat) und `PlanungsMassnahme` —
 * das sind Aufzeichnungen über Entscheidungen. Sie halten auf.
 */
export const GEHT_MIT: readonly string[] = [
  // Einrichtung und Regeln
  'LocationOnboarding', 'LocationPlanningRules', 'LocationRuleModelRecord', 'VacationRules', 'PlanningPolicy',
  'CustomConstraint', 'PlanningRuleFeedback', 'WorkflowLearning',
  // Dienste, Bedarf, Einheiten (in der Kita-Edition: die Gruppen), Schließzeiten, Zuschlagsregeln
  'Shift', 'ShiftDemand', 'PlanningUnit', 'ClosurePeriod', 'SurchargeRuleSet',
  // Kita-Edition: Einstellungen des Hauses, Türschild, angemeldete Gruppengeräte
  'KitaStandort', 'KitaTuerschild', 'KitaGeraet',
  // Reste, die es nur mit Menschen am Standort gab
  'ChatRaum', 'PlanningSession',
]

/** Wie eine Tabelle heißt, wenn sie dem Betreiber genannt wird. Was hier fehlt, steht mit seinem Namen da. */
const NAME: Record<string, string> = {
  User: 'Konten', InvitationToken: 'Einladungen', Employee: 'Beschäftigte',
  ScheduleEntry: 'Dienstplan-Einträge', PlanChange: 'Planänderungen (Verlauf)', PlanungsMassnahme: 'Maßnahmen zur Planung',
  SubstitutionRequest: 'Vertretungsanfragen', SwapRequest: 'Tauschanfragen', WishSubmission: 'Dienstwünsche',
  TimeLog: 'Arbeitszeiten', TimeClockEntry: 'Stempelungen', TimesheetApproval: 'Freigaben von Stundenzetteln',
  MonthlyClosing: 'Monatsabschlüsse', OvertimeRequest: 'Überstundenanträge', EmployeeRequest: 'Anträge',
  Absence: 'Abwesenheiten', VacationRequest: 'Urlaubsanträge', SchedulingPeriodNote: 'Notizen zum Planungszeitraum',
  PayrollEntry: 'Lohnabrechnungen', PayrollBonus: 'Zulagen', PayrollCorrection: 'Lohnkorrekturen',
  PayrollHinweis: 'Hinweise zur Abrechnung', Zahllauf: 'Zahlläufe', Kurzarbeit: 'Kurzarbeit-Zeiträume',
  StoredFile: 'Dateien', SupportTicket: 'Support-Anfragen', Stelle: 'Stellenanzeigen', Bewerbung: 'Bewerbungen',
  Anforderung: 'Anforderungen (Nachweise)', BelehrungBestaetigung: 'Bestätigte Belehrungen',
  Kind: 'Kinder', KindVorfall: 'Einträge im Verbandbuch', KindAufenthalt: 'Anwesenheiten der Kinder',
  KitaEinwilligungsthema: 'Themen der Einwilligungen', KitaGruppenbestaetigung: 'Bestätigte Gruppenlisten',
  KitaTagesbelegung: 'Tagesbelegungen', KitaBesetzungstag: 'Besetzungsnachweise', KitaGruppenbuchnotiz: 'Notizen im Gruppenbuch',
  KitaJahresmeldung: 'Jahresmeldungen', KitaTermin: 'Termine', KitaAbstimmung: 'Abstimmungen',
}

export interface Haengt { tabelle: string; was: string; zahl: number }

export type LoeschErgebnis =
  | { ok: true; name: string; mitgegangen: { tabelle: string; zahl: number }[] }
  | { ok: false; grund: 'unbekannt' }
  | { ok: false; grund: 'haengt'; name: string; haengt: Haengt[] }

/** Jede Tabelle, die einen Standort als Kennung trägt — aus dem Bauplan der Datenbank. */
export function tabellenAmStandort(): string[] {
  return Prisma.dmmf.datamodel.models
    .filter(m => m.fields.some(f => f.kind === 'scalar' && f.name === 'locationId'))
    .map(m => m.name)
}

type Tabelle = {
  count: (a: { where: { locationId: string } }) => Promise<number>
  deleteMany: (a: { where: { locationId: string } }) => Promise<{ count: number }>
}
/** Der Zugriff auf eine Tabelle über ihren Namen: `KitaStandort` heißt am Klienten `kitaStandort`. */
const tabelle = (klient: unknown, modell: string): Tabelle =>
  (klient as Record<string, Tabelle>)[modell.charAt(0).toLowerCase() + modell.slice(1)]

/**
 * Löscht den Standort — oder sagt, was an ihm hängt.
 *
 * Zählen und Löschen laufen in EINER Transaktion: Was zwischen beidem dazukäme, soll nicht als Rest
 * zurückbleiben. Ganz schließt das die Lücke nicht (die Datenbank sperrt dafür keine Tabellen) — aber es
 * macht aus Minuten einen Augenblick, und der Betreiber löscht keinen Standort, an dem gerade gearbeitet wird.
 */
export async function standortLoeschen(locationId: string): Promise<LoeschErgebnis> {
  const alle = tabellenAmStandort()
  const haltenAuf = alle.filter(t => !GEHT_MIT.includes(t))
  const gehenMit = alle.filter(t => GEHT_MIT.includes(t))

  return prisma.$transaction(async tx => {
    const standort = await tx.location.findUnique({ where: { id: locationId }, select: { name: true } })
    if (!standort) return { ok: false, grund: 'unbekannt' } as const

    const haengt: Haengt[] = []
    for (const t of haltenAuf) {
      const zahl = await tabelle(tx, t).count({ where: { locationId } })
      if (zahl > 0) haengt.push({ tabelle: t, was: NAME[t] ?? t, zahl })
    }
    if (haengt.length > 0) return { ok: false, grund: 'haengt', name: standort.name, haengt } as const

    const mitgegangen: { tabelle: string; zahl: number }[] = []
    for (const t of gehenMit) {
      const { count } = await tabelle(tx, t).deleteMany({ where: { locationId } })
      if (count > 0) mitgegangen.push({ tabelle: t, zahl: count })
    }
    await tx.location.delete({ where: { id: locationId } })
    return { ok: true, name: standort.name, mitgegangen } as const
  }, { timeout: 30000, maxWait: 10000 })
}
