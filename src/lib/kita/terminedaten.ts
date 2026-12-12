import { prisma } from '../prisma'
import { gruppeAm } from './tagesliste'
import { nachnameImText } from './gruppenbuch'
import {
  vorkommen, terminBetrifftKind, terminVergleich, terminPruefen, tagPlus, TERMIN_VORAUS_TAGE,
  type Terminzeile, type Termineingabe,
} from './termine'
import type { ElternSitzung } from './elternzugang'

/**
 * §346 Das Lesen der Termine — eine Stelle für die Leitung, das Team und die
 * Eltern.
 *
 * Alle drei sehen dieselben Zeilen aus derselben Rechnung; sie unterscheiden
 * sich nur darin, WELCHE Termine gefragt werden. Rechnete jede Schnittstelle
 * die Tage einer Serie für sich, stünde die AG über kurz oder lang bei den
 * Eltern an einem anderen Tag als im Dienstzimmer.
 */

export interface Terminfrage {
  customerId: string
  locationIds: string[]
  von: string
  bis: string
  /** Nur, was die Leitung für die Eltern bestimmt hat. */
  nurFuerEltern?: boolean
}

/**
 * Die Termine dieser Häuser zwischen zwei Tagen — jedes Vorkommen eine Zeile,
 * dazu die Schließzeiten der Häuser.
 *
 * Gefragt wird die Datenbank nach allem, was den Zeitraum berühren KANN
 * (erster Tag bis letzter Tag); welche Tage einer Serie es sind, rechnet
 * `vorkommen`.
 */
export async function termineLesen(f: Terminfrage): Promise<Terminzeile[]> {
  if (f.locationIds.length === 0) return []
  const [termine, schliesszeiten] = await Promise.all([
    prisma.kitaTermin.findMany({
      where: {
        customerId: f.customerId, locationId: { in: f.locationIds },
        datum: { lte: f.bis }, letzterTag: { gte: f.von },
        ...(f.nurFuerEltern ? { fuerEltern: true } : {}),
      },
    }),
    /*
     * Die Schließzeiten kommen aus der Tabelle, mit der der Dienstplan
     * rechnet. Sie haben keinen Kunden an der Zeile — die Häuser, nach denen
     * hier gefragt wird, sind aber schon die der Sitzung.
     */
    prisma.closurePeriod.findMany({
      where: { locationId: { in: f.locationIds }, startDate: { lte: f.bis }, endDate: { gte: f.von } },
    }),
  ])

  const unitIds = Array.from(new Set(termine.flatMap(t => t.unitIds)))
  const einheiten = unitIds.length
    ? await prisma.planningUnit.findMany({ where: { id: { in: unitIds } }, select: { id: true, name: true } })
    : []
  // §353 Wie viele Kinder auf den Listen stehen — eine Zahl je Termin, kein Kind.
  const zahlen = await teilnehmerzahlen(f.customerId, termine.filter(t => t.teilnahme !== 'alle').map(t => t.id))

  const zeilen: Terminzeile[] = []
  for (const t of termine) {
    for (const v of vorkommen(t, f.von, f.bis)) {
      zeilen.push({
        id: t.id, quelle: 'termin', art: t.art, titel: t.titel, beschreibung: t.beschreibung, ort: t.ort,
        tag: v.tag, bisTag: v.bisTag, datum: t.datum, von: t.von, bis: t.bis,
        wiederholung: t.wiederholung, serieBis: t.serieBis, faelltAus: v.faelltAus,
        fuerEltern: t.fuerEltern, locationId: t.locationId,
        /*
         * `ganzesHaus` steht ausdrücklich da und wird nicht aus „keine
         * Gruppen" geschlossen: Wird die einzige Gruppe eines Termins
         * aufgelöst, hätte er sonst plötzlich dem ganzen Haus gegolten.
         */
        ganzesHaus: t.unitIds.length === 0,
        unitIds: t.unitIds,
        gruppen: t.unitIds.flatMap(id => {
          const u = einheiten.find(e => e.id === id)
          return u ? [{ id: u.id, name: u.name }] : []
        }),
        teilnahme: t.teilnahme,
        teilnehmer: t.teilnahme === 'alle' ? null : zahlen.get(t.id) ?? 0,
      })
    }
  }
  for (const s of schliesszeiten) {
    zeilen.push({
      id: `schliesszeit:${s.id}`, quelle: 'schliesszeit', art: 'geschlossen', titel: s.name,
      beschreibung: null, ort: null,
      tag: s.startDate, bisTag: s.endDate > s.startDate ? s.endDate : null, datum: s.startDate, von: null, bis: null,
      wiederholung: 'keine', serieBis: null, faelltAus: false,
      fuerEltern: true, locationId: s.locationId, ganzesHaus: true, unitIds: [], gruppen: [],
      teilnahme: 'alle', teilnehmer: null,
    })
  }
  return zeilen.sort(terminVergleich)
}

/** §353 Wie viele Kinder auf den Listen dieser Termine stehen — eine Zahl je Termin, kein Kind. */
export async function teilnehmerzahlen(customerId: string, terminIds: string[]): Promise<Map<string, number>> {
  const zahlen = new Map<string, number>()
  if (terminIds.length === 0) return zahlen
  const gruppen = await prisma.kindTerminTeilnahme.groupBy({
    by: ['terminId'], where: { customerId, terminId: { in: terminIds } }, _count: { _all: true },
  })
  for (const g of gruppen) zahlen.set(g.terminId, g._count._all)
  return zahlen
}

export interface Elterntermin {
  id: string
  quelle: 'termin' | 'schliesszeit'
  art: string
  titel: string
  beschreibung: string | null
  ort: string | null
  tag: string
  bisTag: string | null
  von: string | null
  bis: string | null
  wiederholung: string
  faelltAus: boolean
  ganzesHaus: boolean
  /**
   * §353 `auswahl`: Der Termin führt eine Liste, und `kinder` sind die
   * eigenen Kinder, die DARAUF stehen — die Seite sagt dann „nimmt teil"
   * statt „für". Wie viele andere daraufstehen, geht nicht mit.
   */
  teilnahme: string
  /** Die Vornamen der EIGENEN Kinder, die der Termin betrifft. */
  kinder: string[]
}

/**
 * §346 Was Eltern an Terminen sehen.
 *
 * Von den eigenen Kindern aus gefragt, wie überall bei den Eltern (§305):
 * Erst die Häuser der eigenen Kinder, dann je Termin, welches eigene Kind er
 * betrifft — ein Termin, der keines betrifft, verlässt den Server nicht.
 *
 * DIE GRUPPE AM TAG DES TERMINS, nicht die von heute: Wechselt ein Kind im
 * August die Gruppe, gilt ihm ab August der Elternabend der neuen. Und ein
 * Termin nach dem Ende der Betreuung betrifft das Kind nicht mehr.
 *
 * WAS NICHT MITGEHT: die Namen der Gruppen (die eigene steht ohnehin bei
 * „Meine Kinder") und alles, was nur das Team lesen soll.
 *
 * §353 EIN TERMIN MIT LISTE betrifft nur die eigenen Kinder, die auf ihr
 * stehen (`terminBetrifftKind`). Die AG, an der das eigene Kind nicht
 * teilnimmt, verlässt den Server nicht — auch nicht, wenn sie für seine
 * Gruppe gedacht ist. Gefragt wird nach den Zeilen der EIGENEN Kinder; die
 * Liste eines Termins liest diese Funktion nie.
 */
export async function elterntermine(e: ElternSitzung, von: string, bis: string): Promise<Elterntermin[]> {
  const ids = e.kinder.map(k => k.kindId)
  const [kinder, zugehoerig, listen] = await Promise.all([
    prisma.kind.findMany({
      where: { id: { in: ids }, customerId: e.customerId },
      select: { id: true, vorname: true, locationId: true, betreuungVon: true, betreuungBis: true },
      orderBy: [{ vorname: 'asc' }, { nachname: 'asc' }],
    }),
    prisma.kindGruppe.findMany({
      where: { kindId: { in: ids } }, select: { kindId: true, unitId: true, von: true, bis: true },
    }),
    prisma.kindTerminTeilnahme.findMany({
      where: { customerId: e.customerId, kindId: { in: ids } }, select: { kindId: true, terminId: true },
    }),
  ])
  const zeilen = await termineLesen({
    customerId: e.customerId, locationIds: Array.from(new Set(kinder.map(k => k.locationId))),
    von, bis, nurFuerEltern: true,
  })

  const ergebnis: Elterntermin[] = []
  for (const z of zeilen) {
    const betroffen = kinder.filter(k => terminBetrifftKind(
      z, k, gruppeAm(zugehoerig.filter(g => g.kindId === k.id), z.tag),
      listen.some(l => l.kindId === k.id && l.terminId === z.id),
    ))
    if (betroffen.length === 0) continue
    ergebnis.push({
      id: z.id, quelle: z.quelle, art: z.art, titel: z.titel, beschreibung: z.beschreibung, ort: z.ort,
      tag: z.tag, bisTag: z.bisTag, von: z.von, bis: z.bis, wiederholung: z.wiederholung,
      faelltAus: z.faelltAus, ganzesHaus: z.ganzesHaus,
      teilnahme: z.teilnahme === 'alle' ? 'alle' : 'auswahl',
      kinder: betroffen.map(k => k.vorname),
    })
  }
  return ergebnis
}

/**
 * §354 Wen ein Termin betrifft — für die Nachricht an die Eltern.
 *
 * Gerechnet wird mit DENSELBEN Zeilen und DERSELBEN Regel wie auf der Seite
 * der Eltern (`elterntermine`): das Fenster, „für Eltern sichtbar", die Tage,
 * die ausfallen, die Gruppe am Tag, die Liste. Eine eigene Rechnung hier
 * schriebe über kurz oder lang jemandem von einem Termin, den er unter
 * „Termine" dann nicht findet — oder umgekehrt.
 *
 * `null` heißt: Die Eltern sehen von diesem Termin nichts (er ist nur für das
 * Team, er liegt weiter voraus als das Fenster, oder jeder Tag darin fällt
 * aus). Dann bekommt niemand eine Nachricht.
 *
 * Je Kind steht dabei, an welchem Tag es der Termin das NÄCHSTE Mal betrifft:
 * Ein Kind, dessen Betreuung erst im Januar beginnt, geht nicht schon im
 * Dezember zur AG.
 */
export async function terminFuerEltern(
  customerId: string, terminId: string, heute: string, nurKinder?: string[],
): Promise<{ zeile: Terminzeile; kinder: { id: string; vorname: string; naechsterTag: string }[] } | null> {
  const termin = await prisma.kitaTermin.findFirst({
    where: { id: terminId, customerId }, select: { locationId: true },
  })
  if (!termin) return null
  const zeilen = (await termineLesen({
    customerId, locationIds: [termin.locationId], von: heute, bis: tagPlus(heute, TERMIN_VORAUS_TAGE),
    nurFuerEltern: true,
  }))
    .filter(z => z.quelle === 'termin' && z.id === terminId && !z.faelltAus)
    .sort((a, b) => a.tag.localeCompare(b.tag))
  if (zeilen.length === 0) return null

  const kinder = await prisma.kind.findMany({
    where: {
      customerId, locationId: termin.locationId,
      ...(nurKinder ? { id: { in: nurKinder } } : {}),
      OR: [{ betreuungBis: null }, { betreuungBis: { gte: heute } }],
    },
    select: { id: true, vorname: true, locationId: true, betreuungVon: true, betreuungBis: true },
  })
  const [zugehoerig, listen] = await Promise.all([
    prisma.kindGruppe.findMany({
      where: { kindId: { in: kinder.map(k => k.id) } }, select: { kindId: true, unitId: true, von: true, bis: true },
    }),
    prisma.kindTerminTeilnahme.findMany({ where: { customerId, terminId }, select: { kindId: true } }),
  ])
  const aufDerListe = new Set(listen.map(l => l.kindId))
  const betroffen: { id: string; vorname: string; naechsterTag: string }[] = []
  for (const k of kinder) {
    const eigene = zugehoerig.filter(g => g.kindId === k.id)
    const erste = zeilen.find(z => terminBetrifftKind(z, k, gruppeAm(eigene, z.tag), aufDerListe.has(k.id)))
    if (erste) betroffen.push({ id: k.id, vorname: k.vorname, naechsterTag: erste.tag })
  }
  return { zeile: zeilen[0], kinder: betroffen }
}

/** Die Nachnamen der Kinder, die in diesem Haus heute betreut werden — für die Rückfrage beim Speichern. */
export async function nachnamenImHaus(customerId: string, locationId: string, heute: string): Promise<string[]> {
  const kinder = await prisma.kind.findMany({
    where: { customerId, locationId, OR: [{ betreuungBis: null }, { betreuungBis: { gte: heute } }] },
    select: { nachname: true },
  })
  return Array.from(new Set(kinder.map(k => k.nachname)))
}

/**
 * Eine Eingabe annehmen: die Regeln (`terminPruefen`), dann das, wofür es die
 * Datenbank braucht — gibt es die Gruppen in DIESEM Haus, und steht im Text
 * der Nachname eines Kindes.
 *
 * EINE Stelle für Anlegen und Ändern. Zwei Schnittstellen, die jede für sich
 * prüfen, prüfen irgendwann Verschiedenes — und der zweite Weg ist dann der,
 * auf dem ein Termin für die Gruppe eines fremden Hauses entsteht.
 *
 * NICHTS ÜBER EIN EINZELNES KIND
 * Steht im Titel, im Ort oder in der Beschreibung der Nachname eines Kindes
 * des Hauses, kommt 409 mit dem Namen zurück — und mit `trotzdem: true` lässt
 * sich derselbe Termin noch einmal schicken (dieselbe Regel wie im
 * Gruppenbuch, §326: Das Programm weiß nicht, ob „beim Fischer" das Kind
 * meint). Hier wiegt sie schwerer als dort: Diesen Text lesen die Eltern.
 */
export async function terminAnnehmen(e: {
  customerId: string; locationId: string; roh: Record<string, unknown>; heute: string
}): Promise<
  | { ok: true; wert: Termineingabe }
  | { ok: false; status: number; text: string; mehr?: Record<string, unknown> }
> {
  const p = terminPruefen(e.roh, e.heute)
  if (!p.ok) return { ok: false, status: 400, text: p.text }

  if (p.wert.unitIds.length > 0) {
    const da = await prisma.planningUnit.count({
      where: { id: { in: p.wert.unitIds }, locationId: e.locationId, type: 'gruppe' },
    })
    if (da !== p.wert.unitIds.length) {
      return { ok: false, status: 400, text: 'Eine der Gruppen gibt es in diesem Haus nicht.' }
    }
  }

  if (e.roh.trotzdem !== true) {
    const worte = [p.wert.titel, p.wert.ort, p.wert.beschreibung].filter(Boolean).join('\n')
    const name = nachnameImText(worte, await nachnamenImHaus(e.customerId, e.locationId, e.heute))
    if (name) {
      return {
        ok: false, status: 409,
        text: `Im Termin steht „${name}" — so heißt ein Kind dieses Hauses. In einen Termin gehört nichts über ein `
          + 'einzelnes Kind: Ihn lesen das Team und die Eltern. Wenn das Wort hier etwas anderes meint, lässt sich '
          + 'der Termin trotzdem speichern.',
        mehr: { grund: 'name_im_text', name },
      }
    }
  }
  return { ok: true, wert: p.wert }
}
