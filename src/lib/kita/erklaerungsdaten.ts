import type { Prisma } from '@prisma/client'
import { prisma } from '../prisma'
import { kitaEntschluesseln, kitaVerschluesseln, kitaVerschluesselnOderNull } from './kinderschluessel'
import { aktenfelderSperren } from './aktenfelderdaten'
import { heimwegPruefen, type Heimweg } from './heimweg'
import { heimwegFassung } from './heimwegfassung'
import {
  ERKLAERUNG_JE_TAG, UNTERSCHRIFT_NAME_KENNWORT,
  heimwegWortlaut, inhaltAusWoche, sofortEntfallend, wocheAusInhalt,
  type ErklaerungFuerLeitung, type OffeneErklaerung,
} from './erklaerung'

/**
 * §356 Die Erklärungen der Eltern — das Lesen und Schreiben. Die Regeln
 * stehen in `erklaerung.ts`.
 *
 * ZWEI TABELLEN, EINE WAHRHEIT
 * Was GILT, steht in `KindHeimweg` — dort liest die Gruppe, dort lesen die
 * Eltern, und daran ändert dieses Modul nichts. `KindErklaerung` ist der
 * Nachweis daneben: was erklärt wurde, von wem, mit welchem Satz, und was die
 * Einrichtung daraus gemacht hat. Deshalb muss keine der Stellen, die den
 * Heimweg lesen, etwas von Erklärungen wissen.
 *
 * ALLES UNTER DER SPERRE DES TRÄGERS
 * Einreichen, zurückziehen, entscheiden — dieselbe Sperre wie beim Heimweg
 * in der Akte (§351) und beim restlosen Entfernen eines Kindes. Sie stellt
 * zwei Erklärungen für dasselbe Kind hintereinander (es bleibt bei EINER
 * offenen), und sie verhindert, dass die Leitung eine Erklärung übernimmt,
 * die im selben Augenblick zurückgezogen wird.
 */

type DB = Prisma.TransactionClient

/**
 * Schreibt die Woche eines Kindes in `KindHeimweg`.
 *
 * Stand bis §356 im Rumpf von `PUT /api/kita/kinder/[id]/heimweg`. Seit die
 * Einrichtung auch eine Erklärung der Eltern übernehmen kann, gibt es zwei
 * Wege zum selben Schreiben — und die Regel aus §351 gilt für beide: Was sich
 * nicht geändert hat, bleibt liegen, mit dem Namen und dem Tag von damals.
 *
 * Der Aufrufer hält die Sperre und hat das Kind darin gelesen.
 */
export async function heimwegSchreiben(db: DB, e: {
  customerId: string; kindId: string; woche: Heimweg[]; userId: string
}): Promise<{ geaendert: number[]; entfernt: number[] }> {
  const bisher = await db.kindHeimweg.findMany({ where: { kindId: e.kindId } })
  const geaendert: number[] = []
  const entfernt: number[] = []
  for (const alt of bisher) {
    const neu = e.woche.find(h => h.wochentag === alt.wochentag)
    const gleich = !!neu && neu.um === alt.um && neu.art === alt.art
      && neu.hinweis === kitaEntschluesseln(alt.hinweisVerschluesselt)
    if (gleich) continue
    await db.kindHeimweg.delete({ where: { id: alt.id } })
    if (!neu) entfernt.push(alt.wochentag)
  }
  for (const neu of e.woche) {
    const alt = bisher.find(h => h.wochentag === neu.wochentag)
    const gleich = !!alt && neu.um === alt.um && neu.art === alt.art
      && neu.hinweis === kitaEntschluesseln(alt.hinweisVerschluesselt)
    if (gleich) continue
    await db.kindHeimweg.create({
      data: {
        customerId: e.customerId, kindId: e.kindId, wochentag: neu.wochentag, um: neu.um, art: neu.art,
        hinweisVerschluesselt: kitaVerschluesselnOderNull(neu.hinweis),
        eingetragenVon: e.userId,
      },
    })
    geaendert.push(neu.wochentag)
  }
  return { geaendert, entfernt }
}

/**
 * §357 Die Fassung dessen, was gerade in der Tabelle steht (`heimwegfassung.ts`).
 * Gelesen wird in DERSELBEN Transaktion, die danach schreibt, und unter der
 * Sperre des Trägers — sonst läge zwischen Vergleichen und Schreiben wieder
 * die Lücke, die der Vergleich schließen soll.
 */
export async function heimwegFassungLesen(db: DB, kindId: string): Promise<string> {
  const zeilen = await db.kindHeimweg.findMany({ where: { kindId } })
  return heimwegFassung(zeilen.map(z => ({
    wochentag: z.wochentag, um: z.um, art: z.art, hinweis: kitaEntschluesseln(z.hinweisVerschluesselt),
  })))
}

/** Die Antwort, wenn die Betreuung beendet ist — dieselbe wie beim Heimweg in der Akte. */
const BEENDET = {
  ok: false as const, status: 409, grund: 'betreuung_beendet',
  text: 'Die Betreuung dieses Kindes ist beendet. Ein Heimweg wird dann nicht mehr geführt — er wird mit dem '
    + 'Ende der Betreuung gelöscht.',
}
const NICHT_DA = { ok: false as const, status: 404, grund: 'nicht_gefunden', text: 'Kind nicht gefunden' }

export type Schreibfehler = { ok: false; status: number; grund: string; text: string }

async function kindInBetreuung(db: DB, kindId: string, customerId: string, heute: string) {
  const kind = await db.kind.findFirst({
    where: { id: kindId, customerId },
    select: { id: true, vorname: true, customerId: true, locationId: true, betreuungBis: true },
  })
  if (!kind) return NICHT_DA
  if (kind.betreuungBis && kind.betreuungBis < heute) return BEENDET
  return { ok: true as const, kind }
}

/**
 * Eltern reichen den Heimweg ein.
 *
 * In EINER Transaktion, unter der Sperre:
 *   1. Das Kind wird gelesen (nach dem Ende der Betreuung: 409).
 *   2. Was entfiele sofort? (§3 in `erklaerung.ts`)
 *   3. Nicht mehr als `ERKLAERUNG_JE_TAG` für dieses Kind in 24 Stunden —
 *      es sei denn, es entfällt ein „allein".
 *   4. Eine noch offene Erklärung wird zu „ersetzt" — es bleibt bei EINER
 *      offenen je Kind, gleich von wem.
 *   5. Wo bisher „allein" stand und die Eltern es nicht mehr erklären, geht
 *      die Zeile SOFORT.
 *   6. Die Erklärung entsteht — mit dem Satz, den der Server schreibt.
 */
export async function erklaerungEinreichen(e: {
  customerId: string; kindId: string; userId: string; name: string; woche: Heimweg[]; heute: string; jetzt?: Date
}): Promise<Schreibfehler | {
  ok: true; id: string; sofortEntfallen: number[]; ersetzt: number
  kind: { id: string; vorname: string; customerId: string; locationId: string }
}> {
  const jetzt = e.jetzt ?? new Date()
  return prisma.$transaction(async db => {
    await aktenfelderSperren(db, e.customerId)
    const k = await kindInBetreuung(db, e.kindId, e.customerId, e.heute)
    if (!k.ok) return k

    const bisher = await db.kindHeimweg.findMany({
      where: { kindId: e.kindId }, select: { id: true, wochentag: true, art: true },
    })
    const sofort = sofortEntfallend(bisher, e.woche)

    /*
     * Die Grenze je Tag gilt NICHT, wenn mit dieser Erklärung ein „geht
     * allein" entfällt. Sie zählt je Kind, gleich von wem — ohne diese
     * Ausnahme könnte ein Elternteil mit fünf Erklärungen am Vormittag
     * verhindern, dass der andere am Nachmittag ein „allein" zurücknimmt.
     * Die sichere Richtung darf an keiner Zählung scheitern. (Ausnutzen
     * lässt sich die Ausnahme nicht: Jedes Mal muss ein „allein" in der Akte
     * stehen, und dorthin kommt es nur durch die Einrichtung.)
     */
    if (sofort.length === 0) {
      const seit = new Date(jetzt.getTime() - 24 * 3600 * 1000)
      const heuteSchon = await db.kindErklaerung.count({
        where: { kindId: e.kindId, art: 'heimweg', createdAt: { gt: seit } },
      })
      if (heuteSchon >= ERKLAERUNG_JE_TAG) {
        return {
          ok: false as const, status: 429, grund: 'zu_viele',
          text: 'Für dieses Kind sind heute schon mehrere Erklärungen eingegangen. Bitte sprechen Sie die Einrichtung an.',
        }
      }
    }

    const ersetzt = (await db.kindErklaerung.updateMany({
      where: { kindId: e.kindId, art: 'heimweg', status: 'eingereicht' },
      data: { status: 'ersetzt', erledigtAm: jetzt },
    })).count

    if (sofort.length > 0) {
      await db.kindHeimweg.deleteMany({
        where: { kindId: e.kindId, art: 'allein', wochentag: { in: sofort } },
      })
    }

    const zeile = await db.kindErklaerung.create({
      data: {
        customerId: e.customerId, kindId: e.kindId, art: 'heimweg',
        inhaltVerschluesselt: kitaVerschluesseln(inhaltAusWoche(e.woche)),
        wortlautVerschluesselt: kitaVerschluesseln(heimwegWortlaut(k.kind.vorname, e.woche)),
        nameVerschluesselt: kitaVerschluesseln(e.name),
        unterschrift: UNTERSCHRIFT_NAME_KENNWORT,
        userId: e.userId, status: 'eingereicht', sofortEntfallen: sofort, createdAt: jetzt,
      },
      select: { id: true },
    })
    const { betreuungBis: _bis, ...kind } = k.kind
    void _bis
    return { ok: true as const, id: zeile.id, sofortEntfallen: sofort, ersetzt, kind }
  })
}

/**
 * Die eigene, noch offene Erklärung zurückziehen — ohne Kennwort: Danach
 * wartet nichts mehr auf die Einrichtung, das ist die sichere Richtung.
 *
 * Was beim Einreichen SOFORT entfallen ist, kommt damit nicht zurück. Ein
 * „geht allein" entsteht nur auf einem Weg: Die Einrichtung übernimmt es.
 */
export async function erklaerungZurueckziehen(e: {
  customerId: string; id: string; userId: string; kindIds: string[]; jetzt?: Date
}): Promise<Schreibfehler | { ok: true; kindId: string }> {
  return prisma.$transaction(async db => {
    await aktenfelderSperren(db, e.customerId)
    const zeile = await db.kindErklaerung.findFirst({
      where: { id: e.id, customerId: e.customerId, kindId: { in: e.kindIds } },
      select: { id: true, kindId: true, userId: true, status: true },
    })
    // Eine fremde Erklärung und eine, die es nicht gibt, sehen gleich aus.
    if (!zeile) return { ok: false as const, status: 404, grund: 'nicht_gefunden', text: 'Erklärung nicht gefunden' }
    if (zeile.userId !== e.userId) {
      return {
        ok: false as const, status: 403, grund: 'nicht_die_eigene',
        text: 'Zurückziehen kann nur, wer die Erklärung eingereicht hat. Sie können selbst eine neue einreichen — '
          + 'sie tritt an die Stelle dieser.',
      }
    }
    if (zeile.status !== 'eingereicht') {
      return {
        ok: false as const, status: 409, grund: 'nicht_mehr_offen',
        text: 'Diese Erklärung wartet nicht mehr auf die Einrichtung.',
      }
    }
    await db.kindErklaerung.update({
      where: { id: zeile.id }, data: { status: 'zurueckgezogen', erledigtAm: e.jetzt ?? new Date() },
    })
    return { ok: true as const, kindId: zeile.kindId }
  })
}

/**
 * Die Einrichtung entscheidet: übernehmen oder ablehnen.
 *
 * ÜBERNOMMEN WIRD GENAU DAS ERKLÄRTE
 * Die ganze Woche, so wie sie unterschrieben wurde — nichts davon, nichts
 * dazu. Will die Einrichtung etwas anderes, lehnt sie mit einem Satz ab, und
 * die Eltern erklären neu. Eine Unterschrift deckt den Satz, unter dem sie
 * steht; eine von der Leitung angepasste Woche stünde unter keinem.
 *
 * Der Inhalt wird beim Übernehmen NOCH EINMAL geprüft: Er lag in der
 * Datenbank, und zwischen Einreichen und Übernehmen können sich die Regeln
 * geändert haben. Was nicht mehr als Woche gilt, wird nicht geschrieben.
 *
 * §360 ÜBERNOMMEN WIRD VON DEM STAND DER AKTE AUS, DER DANEBEN STAND
 * Übernehmen ersetzt die GANZE Woche der Akte. Die Seite der Leitung zeigt
 * deshalb vor der Entscheidung, was sich damit ändert — auch, was entfällt.
 * Das ist ein Versprechen, und es stimmt nur für die Akte, mit der verglichen
 * wurde: Trägt ein zweites Gerät inzwischen den Freitag ein, entfiele er mit
 * dem Klick, ohne dass ihn jemand unter „entfällt" gelesen hat. Deshalb sagt,
 * wer übernimmt, welche Fassung der Akte er gesehen hat (`gesehen`, wie beim
 * Speichern in der Akte seit §357) — steht inzwischen etwas anderes da, wird
 * nichts geschrieben. Vorher gab es die Angabe nicht; solange keine Seite
 * einen Vergleich zeigte, versprach auch niemand etwas.
 *
 * Ablehnen braucht sie nicht: Es schreibt nichts in die Akte.
 */
export async function erklaerungEntscheiden(e: {
  customerId: string; id: string; standortIds: string[]; userId: string; heute: string; jetzt?: Date
} & ({ aktion: 'uebernehmen'; gesehen: string } | { aktion: 'ablehnen'; grund: string })): Promise<Schreibfehler | {
  ok: true; aktion: 'uebernehmen' | 'ablehnen'; geaendert: number[]; entfernt: number[]
  /** Ist mit dem Einreichen schon ein „allein" entfallen? Dann stimmt „es gilt weiter, was bisher galt" nicht ganz. */
  sofortEntfallen: boolean
  kind: { id: string; vorname: string; customerId: string; locationId: string }
}> {
  const jetzt = e.jetzt ?? new Date()
  return prisma.$transaction(async db => {
    await aktenfelderSperren(db, e.customerId)
    const zeile = await db.kindErklaerung.findFirst({ where: { id: e.id, customerId: e.customerId } })
    const nichtDa = { ok: false as const, status: 404, grund: 'nicht_gefunden', text: 'Erklärung nicht gefunden' }
    if (!zeile) return nichtDa
    const kind = await db.kind.findFirst({
      where: { id: zeile.kindId, customerId: e.customerId, locationId: { in: e.standortIds } },
      select: { id: true, vorname: true, customerId: true, locationId: true, betreuungBis: true },
    })
    // Ein Kind an einem Standort, den diese Sitzung nicht sieht: wie nicht vorhanden.
    if (!kind) return nichtDa
    if (zeile.status !== 'eingereicht') {
      return {
        ok: false as const, status: 409, grund: 'nicht_mehr_offen',
        text: 'Diese Erklärung wartet nicht mehr auf eine Entscheidung — sie wurde inzwischen zurückgezogen, '
          + 'ersetzt oder schon entschieden.',
      }
    }
    if (kind.betreuungBis && kind.betreuungBis < e.heute) return BEENDET

    const { betreuungBis: _bis, ...kindangabe } = kind
    void _bis
    if (e.aktion === 'ablehnen') {
      await db.kindErklaerung.update({
        where: { id: zeile.id },
        data: {
          status: 'abgelehnt', entschiedenVon: e.userId, erledigtAm: jetzt,
          grundVerschluesselt: kitaVerschluesseln(e.grund),
        },
      })
      return {
        ok: true as const, aktion: 'ablehnen' as const, geaendert: [], entfernt: [],
        sofortEntfallen: zeile.sofortEntfallen.length > 0, kind: kindangabe,
      }
    }

    /*
     * Wer erklärt hat, muss JETZT noch sorgeberechtigt sein — bestätigt, an
     * diesem Kind, mit diesem Konto. Zwischen Einreichen und Übernehmen kann
     * die Einrichtung das Sorgerecht aus der Akte genommen haben (ein
     * Beschluss, eine Trennung); die Erklärung von damals läge dann noch
     * hier, und mit einem Klick stünde in der Akte, was jemand erklärt hat,
     * der es nicht mehr erklären darf. Ablehnen bleibt möglich.
     */
    const berechtigt = await db.kindKontakt.count({
      where: { kindId: kind.id, userId: zeile.userId, sorgeberechtigt: true, status: 'bestaetigt' },
    })
    if (berechtigt === 0) {
      return {
        ok: false as const, status: 409, grund: 'nicht_mehr_berechtigt',
        text: 'Wer diese Erklärung eingereicht hat, ist für dieses Kind nicht mehr als sorgeberechtigt eingetragen. '
          + 'Sie lässt sich nicht übernehmen — nur ablehnen.',
      }
    }

    const p = heimwegPruefen(wocheAusInhalt(kitaEntschluesseln(zeile.inhaltVerschluesselt)))
    if (!p.ok) {
      return {
        ok: false as const, status: 409, grund: 'nicht_lesbar',
        text: 'Diese Erklärung lässt sich nicht übernehmen: Ihr Inhalt ist nicht lesbar. Bitte lehnen Sie sie ab '
          + 'und bitten Sie die Eltern, neu einzureichen.',
      }
    }
    // §360 Unter der Sperre, nach allem, was die Erklärung selbst betrifft, VOR
    // dem Schreiben — an derselben Stelle wie beim Speichern in der Akte (§357).
    if (e.gesehen !== await heimwegFassungLesen(db, kind.id)) {
      return {
        ok: false as const, status: 409, grund: 'inzwischen_geaendert',
        text: 'Übernommen ist nichts: In der Akte steht inzwischen ein anderer fester Heimweg als der, mit dem diese '
          + 'Erklärung verglichen wurde. Bitte noch einmal ansehen, was sich mit der Übernahme ändert, und dann '
          + 'erneut entscheiden.',
      }
    }
    const { geaendert, entfernt } = await heimwegSchreiben(db, {
      customerId: e.customerId, kindId: kind.id, woche: p.woche, userId: e.userId,
    })
    await db.kindErklaerung.update({
      where: { id: zeile.id },
      data: { status: 'uebernommen', entschiedenVon: e.userId, erledigtAm: jetzt },
    })
    return {
      ok: true as const, aktion: 'uebernehmen' as const, geaendert, entfernt,
      sofortEntfallen: zeile.sofortEntfallen.length > 0, kind: kindangabe,
    }
  })
}

/** Eine Erklärung, wie Eltern und Leitung sie sehen — entschlüsselt. */
export interface Erklaerungszeile {
  id: string
  kindId: string
  art: string
  status: string
  eingereichtAm: string
  erledigtAm: string | null
  /** Der Name unter der Erklärung. */
  name: string | null
  unterschrift: string
  wortlaut: string | null
  /** `null`: nicht lesbar — nicht dasselbe wie eine leere Woche. */
  woche: Heimweg[] | null
  sofortEntfallen: number[]
  grund: string | null
  userId: string
}

type Roh = {
  id: string; kindId: string; art: string; status: string; createdAt: Date; erledigtAm: Date | null
  nameVerschluesselt: string; unterschrift: string; wortlautVerschluesselt: string; inhaltVerschluesselt: string
  sofortEntfallen: number[]; grundVerschluesselt: string | null; userId: string
}

export function erklaerungLesen(z: Roh): Erklaerungszeile {
  return {
    id: z.id, kindId: z.kindId, art: z.art, status: z.status,
    eingereichtAm: z.createdAt.toISOString(), erledigtAm: z.erledigtAm?.toISOString() ?? null,
    name: kitaEntschluesseln(z.nameVerschluesselt), unterschrift: z.unterschrift,
    wortlaut: kitaEntschluesseln(z.wortlautVerschluesselt),
    woche: wocheAusInhalt(kitaEntschluesseln(z.inhaltVerschluesselt)),
    sofortEntfallen: [...z.sofortEntfallen].sort((a, b) => a - b),
    grund: kitaEntschluesseln(z.grundVerschluesselt), userId: z.userId,
  }
}

/** Alle Erklärungen zu diesen Kindern, die neueste zuerst. Nur nach den eigenen Kindern gefragt. */
export async function erklaerungenVon(customerId: string, kindIds: string[]): Promise<Erklaerungszeile[]> {
  if (kindIds.length === 0) return []
  const zeilen = await prisma.kindErklaerung.findMany({
    where: { customerId, kindId: { in: kindIds }, art: 'heimweg' },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  })
  return zeilen.map(erklaerungLesen)
}

/**
 * §360 Wo etwas wartet, in diesen Häusern — die älteste zuerst.
 *
 * Stand bis hierher in der Route `GET /api/kita/erklaerungen`. Jetzt fragt
 * auch die Übersicht der Leitung danach; beide bekommen dieselbe Antwort aus
 * derselben Funktion. Ein Kind an einem Standort, der nicht dabei ist, steht
 * nicht in der Liste — und keines, dessen Betreuung beendet ist.
 */
export async function offeneErklaerungen(
  customerId: string, standortIds: string[], heute: string,
): Promise<OffeneErklaerung[]> {
  const offen = await prisma.kindErklaerung.findMany({
    where: { customerId, status: 'eingereicht' },
    select: { id: true, kindId: true, art: true, createdAt: true, sofortEntfallen: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })
  if (offen.length === 0) return []
  const kinder = await prisma.kind.findMany({
    where: {
      id: { in: offen.map(o => o.kindId) }, customerId, locationId: { in: standortIds },
      // Ist die Betreuung beendet, gibt es nichts mehr zu entscheiden (`erklaerungEntscheiden` weist
      // beides ab), und der nächste tägliche Lauf löscht die offene Erklärung. Hier stünde sie bis
      // dahin als „wartet" — mit einer Schaltfläche, hinter der sich nichts tun lässt.
      OR: [{ betreuungBis: null }, { betreuungBis: { gte: heute } }],
    },
    select: { id: true, vorname: true, nachname: true, locationId: true },
  })
  return offen.flatMap(o => {
    const kind = kinder.find(c => c.id === o.kindId)
    return kind ? [{
      id: o.id, art: o.art, kindId: kind.id, vorname: kind.vorname, nachname: kind.nachname,
      locationId: kind.locationId, eingereichtAm: o.createdAt.toISOString(),
      sofortEntfallen: o.sofortEntfallen.length > 0,
    }] : []
  })
}

/**
 * §360 Alle Erklärungen zu EINEM Kind, wie die Leitung sie sieht — die
 * neueste zuerst, mit Inhalt (`ErklaerungFuerLeitung`).
 *
 * Stand bis hierher in der Route `GET /api/kita/erklaerungen?kindId=`. Jetzt
 * bringt auch die Akte sie mit — dieselben Zeilen aus derselben Funktion,
 * damit die Akte nicht ein zweites Mal fragen muss (und das Öffnen nicht
 * zweimal im Zugriffsprotokoll steht). Die Kennung des Kontos geht nicht
 * hinaus; an ihrer Stelle steht eine laufende Nummer je Zugang, gezählt von
 * der ÄLTESTEN Erklärung an — so behält ein Zugang seine Nummer, wenn neue
 * Erklärungen dazukommen.
 *
 * Wer das ruft, hat das Kind schon geprüft (`kindHolen`) und hält den Zugriff
 * selbst fest.
 */
export async function erklaerungenFuerLeitung(customerId: string, kindId: string): Promise<ErklaerungFuerLeitung[]> {
  const zeilen = await erklaerungenVon(customerId, [kindId])
  if (zeilen.length === 0) return []
  const konten = Array.from(new Set([...zeilen].reverse().map(z => z.userId)))
  const kontakte = await prisma.kindKontakt.findMany({
    where: { kindId, userId: { in: konten } },
    select: { userId: true, nameVerschluesselt: true },
  })
  return zeilen.map(({ userId, ...z }) => ({
    ...z,
    gefuehrtAls: kitaEntschluesseln(kontakte.find(c => c.userId === userId)?.nameVerschluesselt),
    zugang: konten.indexOf(userId) + 1,
  }))
}

/** Der Name, unter dem die Einrichtung dieses Konto an diesem Kind führt — oder `null`. */
export async function gefuehrterName(kontaktId: string): Promise<string | null> {
  const kontakt = await prisma.kindKontakt.findUnique({
    where: { id: kontaktId }, select: { nameVerschluesselt: true },
  })
  return kitaEntschluesseln(kontakt?.nameVerschluesselt)
}
