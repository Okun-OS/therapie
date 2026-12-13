import { prisma } from '../prisma'
import { gruppeAm } from './tagesliste'
import { findetStattAm, kannTeilnehmen, teilnahmeAenderung, vorkommen, type Tagestermin } from './termine'
import { abstimmungenSperren } from './abstimmungsdaten'

/**
 * §353 Wer an einem Termin teilnimmt — die Liste der AG.
 *
 * DER TERMIN SAGT NICHTS ÜBER EIN KIND, DIE LISTE SCHON
 * Ein Termin gehört dem Haus (§346): Titel, Tag, Ort — das lesen das Team und
 * die Eltern. WER teilnimmt, ist eine Angabe über ein Kind. Sie steht deshalb
 * in einer eigenen Tabelle (`KindTerminTeilnahme`), hat eine Löschfrist und
 * steht in der Auskunft über das Kind (`loeschkonzept.ts`).
 *
 * WER SIE SIEHT
 *   die Leitung      die ganze Liste, zum Führen (dieser Abruf steht im
 *                    Zugriffsprotokoll, Art „teilnahme")
 *   die Fachkraft    in der Tagesliste ihrer Gruppe, während ihres Dienstes:
 *                    welche Kinder DIESER Gruppe heute wohin gehen
 *   die Eltern       am Termin: dass ihr eigenes Kind teilnimmt — kein
 *                    anderes Kind, keine Zahl
 *
 * DIE SPERRE
 * Geschrieben wird unter der Sperre, die auch die Antworten auf Abstimmungen
 * nehmen (`abstimmungenSperren`). Nicht, weil eine Teilnahme eine Antwort
 * wäre — sondern weil sie an denselben zwei Dingen hängt wie jene: an einem
 * Kind und an etwas, das dem Haus gehört. Genau diese Sperre nehmen die drei
 * Stellen, die eines von beiden löschen: der tägliche Lauf (alte Termine,
 * Kinder nach der Frist), das Entfernen eines Kindes und das Entfernen des
 * Trägers. Eine zweite Sperre daneben hätte an allen dreien nachgetragen
 * werden müssen — und mit ihr die Frage, in welcher Reihenfolge man beide
 * nimmt. Wer sie hat, liest Termin und Kinder DANACH.
 */

/** So viele Kennungen nimmt die Schnittstelle höchstens an — mehr Kinder hat kein Haus. */
export const TEILNAHME_HOECHSTENS = 500

export interface Teilnahmezeile {
  kindId: string
  vorname: string
  nachname: string
  /** Die Gruppe des Kindes — heute, oder am ersten Tag des Termins, wenn der noch bevorsteht. */
  gruppe: string | null
  dabei: boolean
  /**
   * Steht auf der Liste, könnte aber nicht mehr daraufgesetzt werden — das
   * Haus gewechselt, die Betreuung endet vor dem nächsten Tag des Termins.
   * Die Zeile bleibt sichtbar, damit die Leitung sie herunternehmen kann;
   * verschwände sie einfach, bliebe das Kind für immer auf einer Liste, die
   * niemand mehr sieht.
   */
  kannNicht: boolean
}

interface TerminKurz {
  id: string
  customerId: string
  locationId: string
  datum: string
  letzterTag: string
}

/**
 * Die Liste eines Termins, für die Leitung: jedes Kind des Hauses, das
 * teilnehmen kann, mit dem Haken — und dazu, wer daraufsteht, obwohl es nicht
 * mehr ginge.
 */
export async function teilnahmeLesen(t: TerminKurz, heute: string): Promise<Teilnahmezeile[]> {
  const dabei = (await prisma.kindTerminTeilnahme.findMany({
    where: { terminId: t.id, customerId: t.customerId }, select: { kindId: true },
  })).map(z => z.kindId)
  const kinder = await prisma.kind.findMany({
    where: { customerId: t.customerId, OR: [{ locationId: t.locationId }, { id: { in: dabei } }] },
    select: { id: true, vorname: true, nachname: true, locationId: true, betreuungVon: true, betreuungBis: true },
    orderBy: [{ nachname: 'asc' }, { vorname: 'asc' }],
  })
  const zugehoerig = kinder.length
    ? await prisma.kindGruppe.findMany({
      where: { kindId: { in: kinder.map(k => k.id) } }, select: { kindId: true, unitId: true, von: true, bis: true },
    })
    : []
  const unitIds = Array.from(new Set(zugehoerig.map(z => z.unitId)))
  const einheiten = unitIds.length
    ? await prisma.planningUnit.findMany({ where: { id: { in: unitIds } }, select: { id: true, name: true } })
    : []

  const stichtag = t.datum > heute ? t.datum : heute
  const zeilen: Teilnahmezeile[] = []
  for (const k of kinder) {
    const kann = kannTeilnehmen(t, k, heute)
    const steht = dabei.includes(k.id)
    if (!kann && !steht) continue
    const unitId = gruppeAm(zugehoerig.filter(z => z.kindId === k.id), stichtag)
    zeilen.push({
      kindId: k.id, vorname: k.vorname, nachname: k.nachname,
      gruppe: einheiten.find(e => e.id === unitId)?.name ?? null,
      dabei: steht, kannNicht: steht && !kann,
    })
  }
  return zeilen
}

/**
 * Die Liste eines Termins setzen — die ganze auf einmal, wie die Maske sie
 * schickt.
 *
 * GEPRÜFT WIRD, WER NEU DAZUKOMMT. Ein Kind, das schon daraufsteht und
 * inzwischen nicht mehr daraufgesetzt werden könnte, darf stehen bleiben —
 * sonst ließe sich die Liste nicht mehr speichern, ohne dass die Leitung
 * erst herausfindet, welches Kind das Programm meint.
 *
 * EIN FREMDES KIND UND EINES, DAS ES NICHT GIBT, SEHEN GLEICH AUS (404) —
 * wie überall in der Edition. Auch das Kind eines anderen Hauses desselben
 * Trägers: Eine Leitung, die nur ihr Haus sieht, soll aus der Antwort nicht
 * lesen können, dass es die Kennung anderswo gibt.
 */
export async function teilnahmeSetzen(e: {
  customerId: string; standortIds: string[]; terminId: string; kindIds: string[]; userId: string; heute: string
}): Promise<
  | { ok: true; dazu: number; weg: number; jetzt: number; dazuIds: string[] }
  | { ok: false; status: number; text: string; mehr?: Record<string, unknown> }
> {
  return prisma.$transaction(async db => {
    await abstimmungenSperren(db, e.customerId)
    const termin = await db.kitaTermin.findFirst({
      where: { id: e.terminId, customerId: e.customerId, locationId: { in: e.standortIds } },
      select: { id: true, locationId: true, datum: true, letzterTag: true, teilnahme: true },
    })
    if (!termin) return { ok: false as const, status: 404, text: 'Termin nicht gefunden' }
    if (termin.teilnahme !== 'auswahl') {
      return {
        ok: false as const, status: 409,
        text: 'Dieser Termin führt keine Liste: Er betrifft alle, für die er gilt. Wer ihn nur für ausgewählte '
          + 'Kinder will, stellt das am Termin um.',
        mehr: { grund: 'keine_liste' },
      }
    }

    const bisher = await db.kindTerminTeilnahme.findMany({
      where: { terminId: termin.id }, select: { kindId: true },
    })
    const { dazu, weg } = teilnahmeAenderung(bisher.map(z => z.kindId), e.kindIds)

    if (dazu.length > 0) {
      const kinder = await db.kind.findMany({
        where: { id: { in: dazu }, customerId: e.customerId, locationId: termin.locationId },
        select: { id: true, vorname: true, nachname: true, locationId: true, betreuungVon: true, betreuungBis: true },
      })
      if (kinder.length !== dazu.length) {
        return { ok: false as const, status: 404, text: 'Eines der Kinder gibt es in diesem Haus nicht.' }
      }
      const nicht = kinder.find(k => !kannTeilnehmen(termin, k, e.heute))
      if (nicht) {
        return {
          ok: false as const, status: 400,
          text: `${nicht.vorname} ${nicht.nachname} wird an keinem Tag betreut, an dem der Termin noch stattfindet.`,
        }
      }
      await db.kindTerminTeilnahme.createMany({
        data: dazu.map(kindId => ({
          customerId: e.customerId, kindId, terminId: termin.id, eingetragenVon: e.userId,
        })),
      })
    }
    if (weg.length > 0) {
      await db.kindTerminTeilnahme.deleteMany({ where: { terminId: termin.id, kindId: { in: weg } } })
    }
    // §354 `dazuIds`: Die Nachricht an die Eltern geht an die, deren Kind NEU auf der Liste steht — nicht an alle.
    return {
      ok: true as const, dazu: dazu.length, weg: weg.length, jetzt: bisher.length + dazu.length - weg.length,
      dazuIds: dazu,
    }
  })
}

/**
 * Was diese Kinder an diesem Tag an Terminen mit Liste haben — für die
 * Tagesliste der Gruppe.
 *
 * NUR, WAS STATTFINDET. Ein Tag, der ausfällt, steht nicht da: Die Liste
 * sagt der Gruppe, wen sie wohin schickt, und an einem ausgefallenen
 * Dienstag schickt sie niemanden.
 *
 * NUR TERMINE DES HAUSES, IN DEM DAS KIND HEUTE IST. Wechselt ein Kind das
 * Haus, bleibt seine Zeile an der AG des alten zunächst stehen (die Leitung
 * dort sieht sie und nimmt sie herunter) — in der Tagesliste des neuen
 * Hauses hat sie nichts verloren.
 */
export async function teilnahmenAm(
  customerId: string, kinder: { id: string; locationId: string }[], tag: string,
): Promise<Map<string, Tagestermin[]>> {
  const jeKind = new Map<string, Tagestermin[]>()
  if (kinder.length === 0) return jeKind
  const zeilen = await prisma.kindTerminTeilnahme.findMany({
    where: { customerId, kindId: { in: kinder.map(k => k.id) } }, select: { kindId: true, terminId: true },
  })
  if (zeilen.length === 0) return jeKind
  const termine = await prisma.kitaTermin.findMany({
    where: {
      id: { in: Array.from(new Set(zeilen.map(z => z.terminId))) }, customerId,
      teilnahme: 'auswahl', datum: { lte: tag }, letzterTag: { gte: tag },
    },
  })
  for (const z of zeilen) {
    const t = termine.find(x => x.id === z.terminId)
    const kind = kinder.find(k => k.id === z.kindId)
    if (!t || !kind || kind.locationId !== t.locationId || !findetStattAm(t, tag)) continue
    const v = vorkommen(t, tag, tag)[0]
    const liste = jeKind.get(z.kindId) ?? []
    liste.push({
      id: t.id, art: t.art, titel: t.titel, ort: t.ort, tag: v.tag, bisTag: v.bisTag, von: t.von, bis: t.bis,
    })
    jeKind.set(z.kindId, liste)
  }
  jeKind.forEach(liste => {
    liste.sort((a, b) => (a.von ?? '').localeCompare(b.von ?? '') || a.titel.localeCompare(b.titel, 'de')
      || a.id.localeCompare(b.id))
  })
  return jeKind
}
