// §412 (§405) Ein Unternehmen endgültig löschen — mit allem.
//
// WAS VORHER WAR
// „Endgültig löschen" in der Verwaltung des Betreibers (`DELETE /api/customers/[id]`, `mode: 'hard'`) entfernte
// die Kinderdaten (§302), die Texte zu den Stufen (§399) und die ZEILE des Unternehmens. Die Maske sagte dazu
// „Alle Daten werden unwiderruflich gelöscht". Das Schema kennt aber mit Absicht fast keine Verknüpfungen der
// Datenbank: 79 Tabellen tragen das Unternehmen als bloße Kennung, weitere hängen nur an Standort, Person oder
// Konto. Konten, Beschäftigte, Standorte, Zeiten, Abrechnungen, Chat und Dateien blieben stehen — und die Konten
// konnten sich weiter anmelden. Für ein Unternehmen, das geht, ist das Löschen aber Pflicht (Art. 28 Abs. 3
// lit. g DSGVO). Gefunden beim Lesen für §350.
//
// WIE JETZT GELÖSCHT WIRD
// Die Liste der Tabellen kommt zur Laufzeit aus dem Bauplan der Datenbank. Eine Tabelle gehört zum Unternehmen,
// wenn sie eine dieser Kennungen trägt: Unternehmen, Standort, Person, Konto. Gelöscht wird je Tabelle, was auf
// DIESES Unternehmen, einen seiner Standorte, eine seiner Personen oder eines seiner Konten zeigt.
//   • Was per Verknüpfung an einer solchen Tabelle hängt, geht mit ihr (`Cascade`).
//   • Ein paar Tabellen hängen über eine ANDERE Kennung (`UEBER_ANDERE_KENNUNG`) — sie haben eine eigene Zeile.
//   • Tabellen, die keinem Unternehmen gehören, stehen mit ihrem Grund in `OHNE_UNTERNEHMEN`.
//   • Eine Tabelle, die morgen dazukommt und in keine dieser Gruppen fällt, lässt den Modultest rot werden
//     (`einteilung()` nennt sie „unbekannt") — niemand vergisst sie still.
//
// DIE SICHERUNGEN — das ist die gefährlichste Funktion im Programm
//   • Ohne Kennung des Unternehmens geschieht nichts (eine leere Bedingung hieße bei Prisma: ALLES).
//   • Keine Tabelle wird ohne Bedingung geleert; eine leere Liste von Kennungen ist keine Bedingung.
//   • Ein Konto des BETREIBERS wird nie gelöscht, auch wenn es versehentlich am Unternehmen hängt.
//   • Die Zeile des Unternehmens geht ZULETZT: Bricht der Lauf ab, steht es noch in der Liste des Betreibers,
//     und derselbe Knopf räumt den Rest weg. Jeder Schritt ist gefahrlos wiederholbar.
//
// WAS BLEIBT, MIT ABSICHT
// Das Protokoll des Betreibers (`AdminAuditLog`): Dort steht, DASS gelöscht wurde, von wem und wie viel. Und
// frühere Einträge dort nennen Namen (etwa einer gelöschten Person) — das ist die Rechenschaft des Betreibers,
// nicht mehr die Datenhaltung des Unternehmens.
//
// Nur für den Server.

import { Prisma } from '@prisma/client'
import { prisma } from './prisma'
import { kitaDatenEntfernen } from './kita/loeschkonzept'
import { dateienZeilenLoeschen, objektResteAbarbeiten } from './dateien-loeschen'

/** An diesen Kennungen hängt eine Tabelle an einem Unternehmen. */
export const KENNUNGEN = ['customerId', 'locationId', 'employeeId', 'userId'] as const

/** Tabellen, die KEINEM Unternehmen gehören — jede mit ihrem Grund. Das Löschen fasst sie nicht an. */
export const OHNE_UNTERNEHMEN: Readonly<Record<string, string>> = {
  Customer: 'die Zeile des Unternehmens selbst — sie geht zuletzt und ausdrücklich',
  AdminAuditLog: 'das Protokoll des Betreibers; dort steht auch, DASS gelöscht wurde',
  LevelBonusConfig: 'die Vorgabe der Plattform zu den Stufen (je Unternehmen: KundenLevelBonus)',
  TaskType: 'der gemeinsame Katalog der Aufgabenarten',
  UmlageKatalog: 'der gemeinsame Katalog der Umlagesätze',
  TestAccount: 'Testzugänge, die der Betreiber vergibt — ohne Verweis auf ein Unternehmen',
  PlatformInvitation: 'Einladungen des Betreibers — ohne Verweis auf ein Unternehmen',
  SupportAccessLogEntry: 'das Protokoll des Betreibers über Support-Zugriffe (nur der Name des Unternehmens)',
  Kontaktanfrage: 'Anfragen über die Website',
  Behebung: 'was der Betreiber an einem gemeldeten Fund behoben hat — ohne Angaben zu Personen',
  ObjektRest: 'Schlüssel von Objekten im Speicher, deren Zeile schon gelöscht ist (§411)',
}

/** Tabellen ohne eine der vier Kennungen, die DOCH am Unternehmen hängen — über eine andere. */
export const UEBER_ANDERE_KENNUNG: Readonly<Record<string, string>> = {
  PasswordResetToken: 'über die E-Mail-Adresse eines Kontos',
  Anmeldeversuch: 'über die E-Mail-Adresse eines Kontos (Zähler fehlgeschlagener Anmeldungen)',
  BewerbungEreignis: 'über die Bewerbung',
  KindGruppe: 'über das Kind — geht mit den Kinderdaten (`kitaDatenEntfernen`)',
  KindBetreuungszeit: 'über das Kind — geht mit den Kinderdaten (`kitaDatenEntfernen`)',
}

export type Einteilung = 'kennung' | 'haengt_an' | 'andere_kennung' | 'ohne' | 'unbekannt'

const MODELLE = Prisma.dmmf.datamodel.models
const hatFeld = (m: (typeof MODELLE)[number], feld: string) => m.fields.some(f => f.kind === 'scalar' && f.name === feld)

/** Wie jede Tabelle des Bauplans zum Löschen eines Unternehmens steht. „unbekannt" darf es nicht geben. */
export function einteilung(): Record<string, Einteilung> {
  const aus: Record<string, Einteilung> = {}
  for (const m of MODELLE) {
    if (m.name in OHNE_UNTERNEHMEN) aus[m.name] = 'ohne'
    else if (KENNUNGEN.some(k => hatFeld(m, k))) aus[m.name] = 'kennung'
    else if (m.name in UEBER_ANDERE_KENNUNG) aus[m.name] = 'andere_kennung'
    else if (m.fields.some(f => f.kind === 'object' && (f.relationFromFields ?? []).length > 0 && f.relationOnDelete === 'Cascade')) aus[m.name] = 'haengt_an'
    else aus[m.name] = 'unbekannt'
  }
  return aus
}

type Tabelle = { deleteMany: (a: { where: Record<string, unknown> }) => Promise<{ count: number }> }
const tabelle = (modell: string): Tabelle =>
  (prisma as unknown as Record<string, Tabelle>)[modell.charAt(0).toLowerCase() + modell.slice(1)]

/** Die vier Tabellen, die zuletzt gehen — in dieser Reihenfolge, nach allem, was auf sie zeigt. */
const ZULETZT = ['User', 'Employee', 'Location', 'Customer']

export interface Loeschergebnis { tabelle: string; zahl: number }

/**
 * Löscht alles, was zu diesem Unternehmen gehört. Gibt je Tabelle zurück, wie viele Zeilen gingen — oder `null`,
 * wenn es das Unternehmen nicht gibt.
 */
export async function unternehmenRestlosLoeschen(customerId: string): Promise<Loeschergebnis[] | null> {
  if (typeof customerId !== 'string' || customerId.trim().length < 3) {
    throw new Error('unternehmenRestlosLoeschen: ohne Kennung des Unternehmens wird nichts gelöscht')
  }
  const kunde = await prisma.customer.findUnique({ where: { id: customerId }, select: { id: true } })
  if (!kunde) return null

  // ── Wer und was gehört dazu ──────────────────────────────────────────────────
  const orte = (await prisma.location.findMany({ where: { customerId }, select: { id: true } })).map(o => o.id)
  const personen = (await prisma.employee.findMany({
    where: { OR: [{ customerId }, ...(orte.length ? [{ locationId: { in: orte } }] : [])] }, select: { id: true },
  })).map(p => p.id)
  const konten = await prisma.user.findMany({
    where: {
      // Ein Konto des Betreibers geht nie — auch nicht, wenn es versehentlich an diesem Unternehmen hängt.
      role: { not: 'okun' },
      OR: [{ customerId }, ...(orte.length ? [{ locationId: { in: orte } }] : []), ...(personen.length ? [{ employeeId: { in: personen } }] : [])],
    },
    select: { id: true, email: true },
  })
  const kontoIds = konten.map(k => k.id)
  const adressen = Array.from(new Set(konten.map(k => k.email.toLowerCase()).concat(konten.map(k => k.email))))
  const liste: Record<(typeof KENNUNGEN)[number], string[]> = { customerId: [customerId], locationId: orte, employeeId: personen, userId: kontoIds }

  const zahlen = new Map<string, number>()
  const merke = (name: string, zahl: number) => { if (zahl > 0) zahlen.set(name, (zahlen.get(name) ?? 0) + zahl) }
  /** Die Bedingung für eine Tabelle: alles, was über eine ihrer Kennungen zu diesem Unternehmen gehört. */
  const bedingung = (modell: (typeof MODELLE)[number]): Record<string, unknown> | null => {
    const oder = KENNUNGEN.filter(k => hatFeld(modell, k) && liste[k].length > 0).map(k => ({ [k]: { in: liste[k] } }))
    return oder.length > 0 ? { OR: oder } : null
  }

  // ── 1. Die Kinderdaten: eigene Reihenfolge, eigene Sperren (§302) — auch die Konten der Eltern ───────────────
  for (const [name, zahl] of Object.entries(await kitaDatenEntfernen(customerId))) merke(name, zahl)

  // ── 2. Was über eine ANDERE Kennung hängt — bevor die Zeilen gehen, über die es zu finden ist ───────────────
  const bewerbungen = (await prisma.bewerbung.findMany({ where: { customerId }, select: { id: true } })).map(b => b.id)
  if (bewerbungen.length) merke('BewerbungEreignis', (await prisma.bewerbungEreignis.deleteMany({ where: { bewerbungId: { in: bewerbungen } } })).count)
  // Beiträge zu den Anforderungen: auch die des Betreibers — sie tragen SEIN Konto, nicht eines des Unternehmens.
  const anforderungen = (await prisma.anforderung.findMany({ where: { customerId }, select: { id: true } })).map(a => a.id)
  if (anforderungen.length) merke('AnforderungBeitrag', (await prisma.anforderungBeitrag.deleteMany({ where: { anforderungId: { in: anforderungen } } })).count)
  if (adressen.length) {
    merke('PasswordResetToken', (await prisma.passwordResetToken.deleteMany({ where: { email: { in: adressen } } })).count)
    merke('Anmeldeversuch', (await prisma.anmeldeversuch.deleteMany({ where: { art: 'konto', kennung: { in: adressen } } })).count)
  }

  // ── 3. Die Dateien: Zeilen weg, die Inhalte im Objektspeicher vorgemerkt (§411) ─────────────────────────────
  merke('StoredFile', await dateienZeilenLoeschen(prisma, {
    OR: [{ customerId }, ...(orte.length ? [{ locationId: { in: orte } }] : []), ...(personen.length ? [{ ownerType: 'employee', ownerId: { in: personen } }] : [])],
  }))

  // ── 4. Jede Tabelle mit einer der vier Kennungen ────────────────────────────────────────────────────────────
  const gruppe = einteilung()
  for (const m of MODELLE) {
    if (gruppe[m.name] !== 'kennung' || ZULETZT.includes(m.name) || m.name === 'StoredFile') continue
    const wo = bedingung(m)
    if (!wo) continue
    merke(m.name, (await tabelle(m.name).deleteMany({ where: wo })).count)
  }

  // ── 5. Konten, Personen, Standorte — und zuletzt das Unternehmen ────────────────────────────────────────────
  if (kontoIds.length) merke('User', (await prisma.user.deleteMany({ where: { id: { in: kontoIds }, role: { not: 'okun' } } })).count)
  // Ein Konto des Betreibers, das (versehentlich) an diesem Unternehmen hing, BLEIBT — aber es zeigt nicht länger
  // auf etwas, das es nicht mehr gibt.
  await prisma.user.updateMany({
    where: { role: 'okun', OR: [{ customerId }, ...(orte.length ? [{ locationId: { in: orte } }] : []), ...(personen.length ? [{ employeeId: { in: personen } }] : [])] },
    data: { customerId: null, customerName: null, locationId: null, employeeId: null },
  })
  if (personen.length) merke('Employee', (await prisma.employee.deleteMany({ where: { id: { in: personen } } })).count)
  if (orte.length) merke('Location', (await prisma.location.deleteMany({ where: { id: { in: orte } } })).count)
  merke('Customer', (await prisma.customer.deleteMany({ where: { id: customerId } })).count)

  // ── 6. Die Inhalte der Dateien aus dem Objektspeicher ───────────────────────────────────────────────────────
  // In Runden zu je 500, solange es vorangeht: Ein Unternehmen kann mehr Dateien haben, als eine Runde schafft.
  // Geht nichts mehr voran (der Speicher antwortet nicht, oder es gibt hier keinen), bleibt der Rest vorgemerkt.
  for (let runde = 0; runde < 20; runde++) {
    const stand = await objektResteAbarbeiten().catch(fehler => {
      console.error('[dateien] Objekte ließen sich nicht entfernen — sie bleiben vorgemerkt:', fehler)
      return null
    })
    if (!stand || stand.offen === 0 || stand.entfernt === 0) break
  }

  return Array.from(zahlen, ([name, zahl]) => ({ tabelle: name, zahl })).sort((a, b) => a.tabelle.localeCompare(b.tabelle))
}
