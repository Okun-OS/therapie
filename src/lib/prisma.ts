import { PrismaClient } from '@prisma/client'
import { ladenAnmelden, tabelleNeuLaden, tabelleSetzen } from './sitzungstabelle'

type Haken = Parameters<PrismaClient['$use']>[0]
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient
  okunSitzungshaken?: WeakSet<PrismaClient>
  okunSitzungshakenJetzt?: Haken
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

/**
 * §407 Was eine Sitzung beendet — an EINER Stelle.
 *
 * In der Marke einer Sitzung stehen Rolle, Standort, Unternehmen, Person und Bereiche; geschützt ist sie durch
 * das Passwort. Ändert sich eines davon, gelten die bisher ausgestellten Marken dieses Kontos nicht mehr: Wer
 * als Leitung abgelöst ist, soll mit der alten Marke nicht weiter Leitung sein, und nach einem zurückgesetzten
 * Passwort soll niemand drinbleiben, der schon drin war. Warum es das braucht, steht in `sitzungstabelle.ts`.
 *
 * WARUM HIER UND NICHT IN DEN SCHNITTSTELLEN
 * Konten werden an einem guten Dutzend Stellen geändert (Profil, Passwort zurücksetzen, Einladung annehmen,
 * Leitung zuweisen, Bereiche setzen, Löschen nach der DSGVO, Eltern-Zugang entziehen …), und die nächste kommt
 * bestimmt. Eine Regel, die jede Stelle selbst befolgen muss, wird an einer vergessen (§112, §289, §297).
 * Durch diese Stelle müssen alle.
 *
 * WAS DER HAKEN TUT
 *  · Ändert ein Schreiben eines der Felder in `BEENDET_SITZUNGEN`, setzt er `sitzungenAb` mit — außer die Stelle
 *    setzt es selbst.
 *  · Nach JEDEM Schreiben an einem Konto (auch Anlegen und Löschen) lädt er die Tabelle der Sitzungen neu:
 *    sofort, und nach einer und fünf Sekunden noch einmal — ein Schreiben in einer Transaktion ist erst mit
 *    ihrem Abschluss zu sehen.
 *
 * WAS ER NICHT SIEHT
 * Was an Prisma vorbei geschrieben wird (`$executeRaw`, ein anderer Prozess, die Konsole der Datenbank): Das
 * findet erst das Neuladen jede Minute — und `sitzungenAb` setzt dann niemand. Im Programm gibt es keine solche
 * Stelle; ein Wächter (`sitzungen.test.ts`) hält das fest.
 *
 * `$use` ist seit Prisma 4.16 als veraltet markiert und bleibt in der 5er-Reihe erhalten; mit der 6er-Reihe
 * muss dieser Haken eine Erweiterung (`$extends`) werden. Derselbe Wächter wird rot, wenn `$use` fehlt.
 */
export const BEENDET_SITZUNGEN: readonly string[] =
  ['passwordHash', 'role', 'employeeId', 'locationId', 'customerId', 'bereichIds']

const SCHREIBT = ['create', 'createMany', 'update', 'updateMany', 'upsert', 'delete', 'deleteMany']

/** Die Angaben eines Schreibens um `sitzungenAb` ergänzen, wenn sie eine Sitzung beenden. Für sich prüfbar. */
export function mitSitzungsende<T extends Record<string, unknown> | undefined>(daten: T, jetzt: Date = new Date()): T {
  if (!daten || typeof daten !== 'object' || 'sitzungenAb' in daten) return daten
  if (!BEENDET_SITZUNGEN.some(feld => feld in daten)) return daten
  return { ...daten, sitzungenAb: jetzt }
}

const sitzungshaken: Haken = async (params, next) => {
  if (params.model !== 'User' || !SCHREIBT.includes(params.action)) return next(params)
  if (params.action === 'update' || params.action === 'updateMany') {
    if (params.args?.data) params.args.data = mitSitzungsende(params.args.data)
  } else if (params.action === 'upsert') {
    if (params.args?.update) params.args.update = mitSitzungsende(params.args.update)
  }
  const ergebnis = await next(params)
  tabelleNeuLaden()
  for (const ms of [1000, 5000]) {
    const uhr = setTimeout(tabelleNeuLaden, ms)
    ;(uhr as { unref?: () => void }).unref?.()
  }
  return ergebnis
}
/*
 * Angemeldet wird am Klienten EINMAL — in der Entwicklung überlebt er jedes Neuladen dieser Datei, und ein
 * zweites `$use` hinge den Haken ein zweites Mal ein. Was der Haken TUT, steht dagegen immer in der jüngsten
 * Fassung: Angemeldet ist nur ein Verweis, der bei jedem Aufruf nachsieht. (Ohne das liefe nach einer Änderung
 * an dieser Datei bis zum Neustart die alte Fassung weiter — eine Gegenprobe hier hätte unverändertes Programm
 * geprüft.)
 */
/*
 * NUR AUF DEM SERVER. Diese Datei landet über `entities.ts` auch in Bündeln für den Browser (dort warnt ein
 * Kommentar davor, es ist seit Langem so). Im Browser ist `prisma` eine Attrappe, die bei JEDEM Zugriff wirft —
 * bis §407 fasste hier niemand sie an, und es fiel nicht auf. Die erste Fassung dieses Hakens fragte
 * `typeof prisma.$use` ohne diese Bedingung: Auf jeder Seite, die das Bündel lädt, stand danach eine Ausnahme
 * in der Konsole („PrismaClient is unable to run in this browser environment"). Gefunden haben es sechs
 * Browser-Prüfungen in der Kette zu §407; die Systemprüfungen und die Modultests sehen keinen Browser.
 */
if (typeof window === 'undefined') {
  globalForPrisma.okunSitzungshakenJetzt = sitzungshaken
  const mitHaken = (globalForPrisma.okunSitzungshaken ??= new WeakSet())
  if (!mitHaken.has(prisma) && typeof prisma.$use === 'function') {
    mitHaken.add(prisma)
    prisma.$use((params, next) => (globalForPrisma.okunSitzungshakenJetzt ?? sitzungshaken)(params, next))
  }

  ladenAnmelden(async () => {
    const beginn = Date.now()
    const zeilen = await prisma.user.findMany({ select: { id: true, sitzungenAb: true } })
    tabelleSetzen(zeilen, beginn)
  })
}
