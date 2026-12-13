// §412 (§411) Eine Datei löschen heißt: die Zeile UND den Inhalt.
//
// WAS VORHER WAR
// Der Inhalt einer Datei liegt entweder in ihrer Zeile (Treiber „db") oder im Objektspeicher (Treiber „r2" — so
// läuft es live). Wo eine Zeile von `StoredFile` gelöscht wurde — eine zurückgenommene Chat-Datei, die
// Unterlagen einer nach der DSGVO gelöschten Person —, blieb beim Treiber „r2" das OBJEKT liegen: Niemand rief
// `objektWegraeumen` auf. Es lag dann im Speicher, ohne Zeile, die auf es zeigt; keine Seite, keine Auskunft und
// keine Frist erreichte es je wieder. Im Quelltext stand dazu „Hart löschen, nicht nur markieren: eine Datei,
// die als gelöscht gilt und trotzdem im Speicher liegt, ist nicht gelöscht" — der Satz ist älter als der
// Objektspeicher. Gefunden beim Lesen für §405.
//
// WAS JETZT GILT — IN ZWEI SCHRITTEN
// 1. `dateienZeilenLoeschen` (darf in einer Transaktion laufen): merkt sich die Schlüssel der Objekte in
//    `ObjektRest` und löscht die Zeilen. Scheitert die Transaktion, ist beides nicht geschehen.
// 2. `objektResteAbarbeiten` (danach, außerhalb): entfernt die gemerkten Objekte aus dem Speicher und streicht
//    sie aus `ObjektRest`. Was sich nicht entfernen ließ (der Speicher antwortet nicht), bleibt dort stehen und
//    kommt beim nächsten Mal wieder dran — es geht nicht still verloren.
//
// WARUM DER SCHLÜSSEL VOR DEM LÖSCHEN GEMERKT WIRD
// Nach dem Löschen der Zeile weiß niemand mehr, wo das Objekt liegt. Bricht der Server zwischen beiden
// Schritten ab, steht der Schlüssel in `ObjektRest` — und der nächste Lauf räumt auf.
//
// EINE ZEILE, EIN OBJEKT: Auf ein Objekt zeigt höchstens eine Zeile (eindeutiger Index, §261). Ein Objekt zu
// entfernen, nimmt deshalb keiner anderen Datei den Inhalt.
//
// Nur für den Server.

import type { Prisma, PrismaClient } from '@prisma/client'
import { prisma } from './prisma'
import { loeschAdresse } from './r2'

type Db = Pick<PrismaClient, 'storedFile' | 'objektRest'>

/** Schritt 1: Zeilen löschen, Schlüssel merken. Gibt die Zahl der gelöschten Zeilen zurück. */
export async function dateienZeilenLoeschen(db: Db, where: Prisma.StoredFileWhereInput): Promise<number> {
  // Eine leere Bedingung hieße: ALLE Dateien aller Unternehmen. Das will hier nie jemand.
  if (!where || Object.keys(where).length === 0) throw new Error('dateienZeilenLoeschen: ohne Bedingung wird nichts gelöscht')
  const zeilen = await db.storedFile.findMany({ where, select: { id: true, treiber: true, objektSchluessel: true } })
  if (zeilen.length === 0) return 0
  const schluessel = zeilen.filter(z => z.treiber === 'r2' && z.objektSchluessel).map(z => z.objektSchluessel as string)
  if (schluessel.length > 0) {
    await db.objektRest.createMany({ data: schluessel.map(s => ({ schluessel: s })), skipDuplicates: true })
  }
  const geloescht = await db.storedFile.deleteMany({ where: { id: { in: zeilen.map(z => z.id) } } })
  return geloescht.count
}

/** Ein Objekt aus dem Speicher entfernen. `true`: Es ist weg (oder war nie da). */
export async function objektEntfernen(schluessel: string): Promise<boolean> {
  const adresse = loeschAdresse(schluessel, 120, new Date(), 'dateien')
  if (!adresse) return false   // kein Speicher eingerichtet — der Schlüssel bleibt gemerkt
  const antwort = await fetch(adresse, { method: 'DELETE' }).catch(() => null)
  await antwort?.body?.cancel().catch(() => undefined)
  return !!antwort && (antwort.ok || antwort.status === 404)
}

/** Schritt 2: Die gemerkten Objekte entfernen. Gefahrlos wiederholbar. */
export async function objektResteAbarbeiten(hoechstens = 500): Promise<{ entfernt: number; offen: number }> {
  const reste = await prisma.objektRest.findMany({ orderBy: { seit: 'asc' }, take: hoechstens })
  let entfernt = 0
  for (const rest of reste) {
    // Zeigt inzwischen WIEDER eine Zeile auf diesen Schlüssel (das Löschen wurde zurückgerollt und der Vermerk
    // stammt aus einem früheren Versuch), bleibt das Objekt — und der Vermerk geht.
    const nochGebraucht = await prisma.storedFile.count({ where: { objektSchluessel: rest.schluessel } })
    if (nochGebraucht > 0 || await objektEntfernen(rest.schluessel)) {
      await prisma.objektRest.deleteMany({ where: { schluessel: rest.schluessel } })
      if (nochGebraucht === 0) entfernt++
    } else {
      await prisma.objektRest.updateMany({ where: { schluessel: rest.schluessel }, data: { versuche: { increment: 1 } } })
    }
  }
  return { entfernt, offen: await prisma.objektRest.count() }
}

/** Beides hintereinander — für Stellen ohne eigene Transaktion. */
export async function dateienEndgueltigLoeschen(where: Prisma.StoredFileWhereInput): Promise<number> {
  const zahl = await dateienZeilenLoeschen(prisma, where)
  if (zahl > 0) await objektResteAbarbeiten().catch(fehler => console.error('[dateien] Objekte ließen sich nicht entfernen — sie bleiben vorgemerkt:', fehler))
  return zahl
}
