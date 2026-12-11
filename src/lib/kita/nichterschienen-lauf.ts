import { prisma } from '../prisma'
import { sendPushToEmployee } from '../push'
import { tagIn, uhrzeitIn } from '../zeitzone'
import { tagesstand, gruppeAm } from './tagesliste'
import {
  faelligAb, istNichtErschienen, nachrichtAnEltern,
  NICHT_ERSCHIENEN_VOREINSTELLUNG, type NichtErschienenRegel,
} from './nichterschienen'
import { fachkraefteImDienst } from './zugang'
import { nichtErschienenAnGruppe } from './elterntexte'
import { postAnEltern } from './elternversand'

/**
 * §307 „Nicht erschienen" — der Lauf, der aus der Regel eine Meldung macht.
 *
 * WANN ER LÄUFT
 * Das Programm hat keinen Zeitgeber. Der Lauf hängt deshalb an dem, was im
 * Betrieb ohnehin geschieht: Öffnet eine Fachkraft ihre Liste, die Leitung
 * ihre Übersicht oder ein Elternteil die App, wird nachgesehen — höchstens
 * alle zwei Minuten je Träger, und dann für alle seine Häuser, jedes nach
 * seiner eigenen Regel. In der Bringzeit öffnet ständig jemand die
 * Liste; in einem Haus, in dem den ganzen Vormittag niemand hineinsieht,
 * läse auch niemand eine Meldung.
 *
 * WAS ER TUT
 * Je Kind und Tag entsteht HÖCHSTENS EINE Zeile (`KindMeldung`). Sie ist der
 * Merker, dass die Nachricht schon hinausging — ohne ihn bekämen Eltern bei
 * jedem Öffnen der Gruppenliste eine weitere. Die eindeutige Kennung in der
 * Datenbank stellt das sicher, auch wenn zwei Läufe gleichzeitig laufen.
 *
 * WER ETWAS ERFÄHRT
 *   • Die Gruppe sieht es in ihrer Liste, sobald die Regel greift — dafür
 *     braucht es diesen Lauf nicht einmal.
 *   • Die Fachkräfte im Dienst bekommen einen Hinweis aufs Telefon, OHNE
 *     Namen: Er erscheint auf einem Sperrbildschirm.
 *   • Die Eltern bekommen eine Nachricht NUR, wenn die Einrichtung das
 *     eingeschaltet hat — und dann die mit einem Eltern-Zugang: die E-Mail
 *     mit dem Vornamen und, seit §378, einen Hinweis aufs Telefon ohne ihn.
 *
 * WANN ER GAR NICHTS TUT
 * An einem Standort, an dem heute niemand im Dienstplan steht. Ohne das
 * gälte am Samstag jedes Kind ohne eingetragene Betreuungszeit ab der
 * Hausuhrzeit als nicht erschienen. Der Dienstplan ist auch hier das Tor:
 * Wo niemand arbeitet, wird niemand erwartet.
 */

/**
 * Die Regeln der Häuser — je Standort eine, die Voreinstellung, solange ein
 * Haus nichts eingestellt hat.
 *
 * JE HAUS, nicht je Träger: Jede Kita hat ihre eigene Gepflogenheit, und die
 * Leitung des einen Hauses stellt nicht die Regel des anderen (siehe
 * `KitaStandort` im Schema — die erste Fassung hatte genau das zugelassen).
 */
export async function regelnDerStandorte(
  locationIds: string[],
): Promise<Map<string, NichtErschienenRegel>> {
  const zeilen = locationIds.length ? await prisma.kitaStandort.findMany({
    where: { locationId: { in: locationIds } },
  }) : []
  const regeln = new Map<string, NichtErschienenRegel>()
  for (const id of locationIds) {
    const z = zeilen.find(x => x.locationId === id)
    regeln.set(id, z ? {
      an: z.nichtErschienenAn,
      karenzMinuten: z.nichtErschienenKarenz,
      hausUhrzeit: z.nichtErschienenUhr,
      elternBenachrichtigen: z.nichtErschienenEltern,
    } : NICHT_ERSCHIENEN_VOREINSTELLUNG)
  }
  return regeln
}

/** Die Regel EINES Hauses. */
export async function nichtErschienenRegel(locationId: string): Promise<NichtErschienenRegel> {
  return (await regelnDerStandorte([locationId])).get(locationId)!
}

/** Die Standorte, an denen heute überhaupt jemand im Dienstplan steht. */
export async function standorteInBetrieb(customerId: string, tag: string): Promise<string[]> {
  const orte = await prisma.location.findMany({
    where: { customerId }, select: { id: true },
  })
  if (orte.length === 0) return []
  const geplant = await prisma.scheduleEntry.groupBy({
    by: ['locationId'],
    where: {
      locationId: { in: orte.map(o => o.id) }, date: tag, status: { not: 'cancelled' },
    },
  })
  return geplant.map(g => g.locationId)
}

/**
 * Was eine Liste braucht, um Fehlende hervorzuheben — oder `null`, wenn an
 * diesem Standort heute niemand im Dienstplan steht.
 */
export async function fehlendFuerListe(
  customerId: string, locationId: string, jetzt: Date = new Date(),
): Promise<{ regel: NichtErschienenRegel; jetzt: string } | null> {
  const regel = await nichtErschienenRegel(locationId)
  if (!regel.an) return null
  const offen = await standorteInBetrieb(customerId, tagIn(jetzt))
  return offen.includes(locationId) ? { regel, jetzt: uhrzeitIn(jetzt) } : null
}

const TAKT_MS = 2 * 60 * 1000
const zuletzt = new Map<string, number>()

/** Den Takt zurücksetzen — nur für Prüfungen, die nicht zwei Minuten warten können. */
export function taktVergessen(customerId?: string) {
  if (customerId) zuletzt.delete(customerId)
  else zuletzt.clear()
}

export interface Laufergebnis {
  /** Kinder, für die in diesem Lauf eine Meldung NEU entstanden ist. */
  neu: number
  /** Davon mit Nachricht an die Eltern. */
  elternBenachrichtigt: number
}

/**
 * Nachsehen, wer fehlt — und es einmal sagen.
 *
 * `basis` ist die Adresse des Programms, für den Verweis in der Nachricht an
 * die Eltern. Sie kommt aus der Anfrage, die den Lauf ausgelöst hat.
 */
export async function nichtErschienenPruefen(
  customerId: string, basis: string, jetzt: Date = new Date(),
  opts: { ohneTakt?: boolean } = {},
): Promise<Laufergebnis> {
  const leer = { neu: 0, elternBenachrichtigt: 0 }
  const letzter = zuletzt.get(customerId) ?? 0
  if (!opts.ohneTakt && jetzt.getTime() - letzter < TAKT_MS) return leer
  zuletzt.set(customerId, jetzt.getTime())

  const tag = tagIn(jetzt)
  const uhrzeit = uhrzeitIn(jetzt)
  // Nur Häuser, in denen heute jemand im Dienstplan steht UND die Regel an ist.
  const inBetrieb = await standorteInBetrieb(customerId, tag)
  const regeln = await regelnDerStandorte(inBetrieb)
  const offen = inBetrieb.filter(id => regeln.get(id)!.an)
  if (offen.length === 0) return leer

  const kinder = await prisma.kind.findMany({
    where: {
      customerId, locationId: { in: offen },
      betreuungVon: { lte: tag },
      OR: [{ betreuungBis: null }, { betreuungBis: { gte: tag } }],
    },
    select: { id: true, vorname: true, locationId: true },
  })
  if (kinder.length === 0) return leer
  const ids = kinder.map(k => k.id)

  const [zeiten, aufenthalte, abwesenheiten, zugehoerig, schon] = await Promise.all([
    prisma.kindBetreuungszeit.findMany({ where: { kindId: { in: ids } } }),
    prisma.kindAufenthalt.findMany({ where: { kindId: { in: ids }, datum: tag } }),
    prisma.kindAbwesenheit.findMany({
      where: { kindId: { in: ids }, von: { lte: tag }, bis: { gte: tag } },
    }),
    prisma.kindGruppe.findMany({
      where: { kindId: { in: ids } }, select: { kindId: true, unitId: true, von: true, bis: true },
    }),
    prisma.kindMeldung.findMany({
      where: { kindId: { in: ids }, datum: tag, art: 'nicht_erschienen' },
      select: { kindId: true },
    }),
  ])
  const gemeldet = new Set(schon.map(m => m.kindId))

  const ergebnis = { neu: 0, elternBenachrichtigt: 0 }
  const betroffeneGruppen = new Map<string, string>()   // unitId → locationId

  for (const kind of kinder) {
    if (gemeldet.has(kind.id)) continue
    // Ein Kind ohne Gruppe steht in keiner Liste; ihm nachzugehen ist Sache
    // der Leitung, und die sieht es in ihrer Übersicht ausdrücklich.
    const unitId = gruppeAm(zugehoerig.filter(z => z.kindId === kind.id), tag)
    if (!unitId) continue

    const regel = regeln.get(kind.locationId)!
    const stand = tagesstand(
      aufenthalte.filter(a => a.kindId === kind.id),
      abwesenheiten.filter(a => a.kindId === kind.id), tag)
    const faellig = faelligAb(zeiten.filter(z => z.kindId === kind.id), tag, regel)
    if (!istNichtErschienen(stand, faellig, uhrzeit)) continue

    let meldungId: string
    try {
      meldungId = (await prisma.kindMeldung.create({
        data: { kindId: kind.id, customerId, datum: tag, art: 'nicht_erschienen' },
        select: { id: true },
      })).id
    } catch {
      // Die eindeutige Kennung hat zugeschlagen: Ein anderer Lauf war
      // schneller. Dann hat DER die Nachricht geschickt, nicht dieser.
      continue
    }
    ergebnis.neu++
    betroffeneGruppen.set(unitId, kind.locationId)

    if (!regel.elternBenachrichtigen) continue
    const eltern = await prisma.kindKontakt.findMany({
      where: {
        kindId: kind.id, sorgeberechtigt: true, status: 'bestaetigt', userId: { not: null },
      },
      select: { userId: true },
    })
    const konten = await prisma.user.findMany({
      where: { id: { in: eltern.map(e => e.userId!) } }, select: { id: true, email: true },
    })
    if (konten.length === 0) continue

    const nachricht = nachrichtAnEltern(kind.vorname)
    await postAnEltern(konten, 'nicht_erschienen', () => ({
      subject: nachricht.titel, text: nachricht.text, options: { ctaUrl: `${basis}/eltern`, ctaLabel: 'Antworten' },
    }))
    await prisma.kindMeldung.update({
      where: { id: meldungId }, data: { elternBenachrichtigtAm: new Date() },
    })
    ergebnis.elternBenachrichtigt++
  }

  // Je Gruppe EIN Hinweis an die, die dort gerade im Dienst sind — ohne Namen.
  for (const [unitId, locationId] of Array.from(betroffeneGruppen.entries())) {
    const imDienst = await fachkraefteImDienst(locationId, unitId).catch(() => [])
    const n = nichtErschienenAnGruppe()
    await Promise.all(imDienst.map(employeeId => sendPushToEmployee(employeeId, {
      title: n.titel, body: n.text, url: '/employee/gruppe',
    }).catch(() => undefined)))
  }

  return ergebnis
}
