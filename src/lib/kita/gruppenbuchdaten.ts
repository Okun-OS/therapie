/**
 * §326 Das Gruppenbuch — das Lesen und Schreiben. Die Regeln stehen in
 * `gruppenbuch.ts`.
 *
 * WARUM NICHT `tageslisteLaden`
 * Die Tagesliste entschlüsselt, was an der Tür gebraucht wird: Hinweise,
 * Abholberechtigte, den Grund einer Abmeldung. Wer zurückblättert, braucht
 * davon nichts — und was niemand braucht, verlässt die Datenbank nicht.
 * Deshalb liest diese Datei selbst, und sie liest nur Namen, Zeiten und ob
 * abgemeldet war.
 */

import { prisma } from '@/lib/prisma'
import { tagIn } from '@/lib/zeitzone'
import { kitaEntschluesseln, kitaVerschluesseln } from './kinderschluessel'
import { kinderDerGruppe, gruppeDesKindes } from './kinderdaten'
import { tageOhneBetrieb } from './personalbedarf'
import { stichtag } from './loeschkonzept'
import { zeitenAus } from './betreuungszeit'
import {
  ANWESEND, buchRechnen, buchzahlen, fruehesterTag, ueberschneidung,
  type Buchstand, type Buchzahlen, type Buchzeile, type Buchzelle,
} from './gruppenbuch'

interface Gruppe { id: string; locationId: string }

/** Der früheste Tag, den das Gruppenbuch dieses Trägers öffnet — der Tag nach dem Stichtag des Löschkonzepts. */
export async function fruehesterTagVon(customerId: string, heute: string): Promise<string> {
  const e = await prisma.orgSettings.findUnique({
    where: { customerId }, select: { kitaAufbewahrungJahre: true },
  })
  return fruehesterTag(stichtag(heute, e?.kitaAufbewahrungJahre ?? 0))
}

/**
 * Das Buch einer Gruppe für aufeinanderfolgende Tage: lesen, dann rechnen
 * lassen. Die EINE Stelle, an der Tagesansicht und Monatsblatt ihre Daten
 * holen.
 */
async function buchLaden(
  customerId: string, gruppe: Gruppe, tage: string[], heute: string,
): Promise<{ zeilen: Buchzeile[]; ohneBetrieb: Record<string, string> }> {
  if (tage.length === 0) return { zeilen: [], ohneBetrieb: {} }
  const von = tage[0]
  const bis = tage[tage.length - 1]

  // Wer im Zeitraum zur Gruppe gehören KÖNNTE (irgendeine Zugehörigkeit berührt ihn) — und wer in ihr
  // gebucht war. Ob ein Kind an einem bestimmten Tag wirklich dazugehört, entscheidet `buchRechnen`.
  const [kandidaten, gebucht, ohneBetrieb] = await Promise.all([
    prisma.kindGruppe.findMany({
      where: { unitId: gruppe.id, von: { lte: bis }, OR: [{ bis: null }, { bis: { gte: von } }] },
      select: { kindId: true },
    }),
    prisma.kindAufenthalt.findMany({
      where: { unitId: gruppe.id, datum: { gte: von, lte: bis } }, select: { kindId: true }, distinct: ['kindId'],
    }),
    tageOhneBetrieb(customerId, gruppe.locationId, von, bis),
  ])
  const ids = Array.from(new Set([...kandidaten, ...gebucht].map(x => x.kindId)))
  if (ids.length === 0) return { zeilen: [], ohneBetrieb }

  const [kinder, zugehoerigkeiten, aufenthalte, abwesenheiten, zeiten, staende] = await Promise.all([
    prisma.kind.findMany({
      where: { id: { in: ids }, customerId },
      select: { id: true, vorname: true, nachname: true, betreuungVon: true, betreuungBis: true },
    }),
    prisma.kindGruppe.findMany({
      where: { kindId: { in: ids } }, select: { kindId: true, unitId: true, von: true, bis: true },
    }),
    // In ALLEN Gruppen: Wer an dem Tag woanders gebucht war, fehlt hier nicht.
    prisma.kindAufenthalt.findMany({
      where: { kindId: { in: ids }, datum: { gte: von, lte: bis } },
      select: {
        id: true, kindId: true, unitId: true, datum: true, kommen: true, gehen: true,
        kommenQuelle: true, gehenQuelle: true, bestaetigtAm: true,
      },
    }),
    prisma.kindAbwesenheit.findMany({
      where: { kindId: { in: ids }, von: { lte: bis }, bis: { gte: von } },
      select: { kindId: true, von: true, bis: true },
    }),
    prisma.kindBetreuungszeit.findMany({
      where: { kindId: { in: ids } }, select: { kindId: true, wochentag: true, von: true, bis: true },
    }),
    // §327 Was FRÜHER vereinbart war — nur die Fassungen, die in den Zeitraum hineinreichen.
    prisma.kindBetreuungsstand.findMany({
      where: { kindId: { in: ids }, gueltigBis: { gte: von } }, select: { kindId: true, gueltigBis: true, zeiten: true },
    }),
  ])

  return {
    zeilen: buchRechnen({
      unitId: gruppe.id, tage, heute, kinder, zugehoerigkeiten, aufenthalte, abwesenheiten, zeiten, ohneBetrieb,
      staende: staende.map(s => ({ kindId: s.kindId, gueltigBis: s.gueltigBis, zeiten: zeitenAus(s.zeiten) })),
    }),
    ohneBetrieb,
  }
}

// ── Der Tag ────────────────────────────────────────────────────────────────

export interface Buchkind extends Buchzelle {
  id: string
  vorname: string
  nachname: string
  /** Für den Tag wurde „nicht erschienen" gemeldet (§307). Nur innerhalb der Frist der Meldungen. */
  nichtErschienen: boolean
}

export interface Buchnotiz {
  id: string
  /** `null`: zurückgezogen. */
  text: string | null
  verfasser: string
  verfasstAm: string
  /** Erst nach dem Tag geschrieben, zu dem sie gehört. */
  nachgetragen: boolean
  zurueckgezogen: { von: string; am: string } | null
}

export interface Buchtag {
  tag: string
  /** War das Haus an dem Tag nicht offen — und warum (Feiertag, Schließzeit)? */
  ohneBetrieb: string | null
  kinder: Buchkind[]
  zahlen: Buchzahlen
  bestaetigt: { uhrzeit: string; anwesend: number } | null
  /**
   * §325 Steht die Besetzung dieses Tages im Rückblick schon fest? Dann
   * ändert eine Berichtigung die Anwesenheit — und die Besetzung nicht mehr.
   */
  besetzungFest: boolean
  notizen: (Buchnotiz & { verfasstVon: string })[]
}

/** Ein Konto, das es nicht mehr gibt, hat keinen Namen mehr — und soll auch keinen behalten. */
const OHNE_KONTO = 'nicht mehr im Haus'

async function namenVon(konten: (string | null)[]): Promise<(id: string) => string> {
  const ids = Array.from(new Set(konten.filter((x): x is string => !!x)))
  const namen = new Map((ids.length
    ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })
    : []).map(u => [u.id, u.name]))
  return id => namen.get(id) ?? OHNE_KONTO
}

/** Ein Tag einer Gruppe, wie er im Gruppenbuch steht. Ohne Hinweise, Kontakte und Gründe. */
export async function gruppenbuchTag(
  customerId: string, gruppe: Gruppe, tag: string, heute: string,
): Promise<Buchtag> {
  const [{ zeilen, ohneBetrieb }, letzte, notizen, fest] = await Promise.all([
    buchLaden(customerId, gruppe, [tag], heute),
    prisma.kitaGruppenbestaetigung.findFirst({
      where: { unitId: gruppe.id, datum: tag }, orderBy: { createdAt: 'desc' }, select: { uhrzeit: true, anwesend: true },
    }),
    prisma.kitaGruppenbuchnotiz.findMany({ where: { unitId: gruppe.id, datum: tag }, orderBy: { verfasstAm: 'asc' } }),
    prisma.kitaBesetzungstag.findUnique({
      where: { locationId_datum: { locationId: gruppe.locationId, datum: tag } }, select: { id: true },
    }),
  ])
  const ids = zeilen.map(z => z.id)
  const meldungen = ids.length
    ? await prisma.kindMeldung.findMany({
      where: { kindId: { in: ids }, datum: tag, art: 'nicht_erschienen' }, select: { kindId: true },
    })
    : []

  const kinder: Buchkind[] = zeilen.map(z => ({
    id: z.id, vorname: z.vorname, nachname: z.nachname,
    ...z.tage[tag],
    nichtErschienen: meldungen.some(m => m.kindId === z.id),
  }))
  const wer = await namenVon(notizen.flatMap(n => [n.verfasstVon, n.zurueckgezogenVon]))

  return {
    tag, ohneBetrieb: ohneBetrieb[tag] ?? null, kinder,
    zahlen: buchzahlen(kinder.map(k => k.stand)),
    bestaetigt: letzte ?? null,
    besetzungFest: !!fest,
    notizen: notizen.map(n => ({
      id: n.id,
      text: n.zurueckgezogenAm ? null : kitaEntschluesseln(n.textVerschluesselt),
      verfasser: wer(n.verfasstVon), verfasstVon: n.verfasstVon,
      verfasstAm: n.verfasstAm.toISOString(),
      // Der Tag des BETRIEBS, an dem geschrieben wurde — nicht der des Servers.
      nachgetragen: tagIn(n.verfasstAm) > tag,
      zurueckgezogen: n.zurueckgezogenAm && n.zurueckgezogenVon
        ? { von: wer(n.zurueckgezogenVon), am: n.zurueckgezogenAm.toISOString() } : null,
    })),
  }
}

// ── Der Monat ──────────────────────────────────────────────────────────────

export interface Monatsblatt {
  /** Die Tage des Blatts, mit dem Grund, wenn das Haus nicht offen war, und der Zahl der anwesenden Kinder. */
  tage: { tag: string; ohneBetrieb: string | null; anwesend: number }[]
  kinder: {
    id: string; vorname: string; nachname: string
    /** Je Tag der Stand — fehlt ein Tag, stand das Kind an ihm nicht im Buch dieser Gruppe. */
    zellen: Record<string, Buchstand>
    anwesend: number; abgemeldet: number; fehlt: number
  }[]
  /** Die Notizen des Monats, die noch dastehen — zurückgezogene nicht. */
  notizen: { id: string; tag: string; text: string; verfasser: string; nachgetragen: boolean }[]
}

/**
 * Ein Monat einer Gruppe als Blatt: Kinder mal Tage.
 *
 * Aus derselben Rechnung wie der einzelne Tag — die Zelle eines Kindes an
 * einem Tag ist der Stand, den die Tagesansicht für denselben Tag zeigt.
 */
export async function gruppenbuchMonat(
  customerId: string, gruppe: Gruppe, tage: string[], heute: string,
): Promise<Monatsblatt> {
  if (tage.length === 0) return { tage: [], kinder: [], notizen: [] }
  const [{ zeilen, ohneBetrieb }, notizen] = await Promise.all([
    buchLaden(customerId, gruppe, tage, heute),
    prisma.kitaGruppenbuchnotiz.findMany({
      where: { unitId: gruppe.id, datum: { gte: tage[0], lte: tage[tage.length - 1] }, zurueckgezogenAm: null },
      orderBy: [{ datum: 'asc' }, { verfasstAm: 'asc' }],
    }),
  ])
  const wer = await namenVon(notizen.map(n => n.verfasstVon))
  const zaehle = (z: Buchzeile, wie: (s: Buchstand) => boolean) =>
    Object.values(z.tage).filter(t => wie(t.stand)).length

  return {
    tage: tage.map(tag => ({
      tag, ohneBetrieb: ohneBetrieb[tag] ?? null,
      anwesend: zeilen.filter(z => z.tage[tag] && ANWESEND.includes(z.tage[tag].stand)).length,
    })),
    kinder: zeilen.map(z => ({
      id: z.id, vorname: z.vorname, nachname: z.nachname,
      zellen: Object.fromEntries(Object.entries(z.tage).map(([tag, zelle]) => [tag, zelle.stand])),
      anwesend: zaehle(z, s => ANWESEND.includes(s)),
      abgemeldet: zaehle(z, s => s === 'abgemeldet'),
      // „Erwartet" ist der heutige Tag, solange das Kind noch kommen kann — er zählt nicht als gefehlt.
      fehlt: zaehle(z, s => s === 'fehlt'),
    })),
    notizen: notizen.flatMap(n => {
      const text = kitaEntschluesseln(n.textVerschluesselt)
      return text ? [{
        id: n.id, tag: n.datum, text, verfasser: wer(n.verfasstVon), nachgetragen: tagIn(n.verfasstAm) > n.datum,
      }] : []
    }),
  }
}

// ── Notizen ────────────────────────────────────────────────────────────────

/** Die Nachnamen der Kinder, die an dem Tag zur Gruppe gehören — für `nachnameImText`. */
export async function nachnamenDerGruppe(unitId: string, tag: string): Promise<string[]> {
  return Array.from(new Set((await kinderDerGruppe(unitId, tag)).map(k => k.nachname)))
}

/** Eine Notiz anlegen. Geprüft ist zu diesem Zeitpunkt alles — hier wird nur verschlüsselt und geschrieben. */
export async function notizAnlegen(eingabe: {
  customerId: string; locationId: string; unitId: string; datum: string; text: string; verfasstVon: string
}): Promise<string> {
  const n = await prisma.kitaGruppenbuchnotiz.create({
    data: {
      customerId: eingabe.customerId, locationId: eingabe.locationId, unitId: eingabe.unitId, datum: eingabe.datum,
      textVerschluesselt: kitaVerschluesseln(eingabe.text), verfasstVon: eingabe.verfasstVon,
    },
    select: { id: true },
  })
  return n.id
}

/**
 * Eine Notiz zurückziehen: Die Zeile bleibt, der Text geht.
 *
 * Mit `updateMany` und der Bedingung „noch nicht zurückgezogen" — zwei
 * gleichzeitige Versuche ziehen sie einmal zurück, und der zweite erfährt es.
 */
export async function notizZurueckziehen(id: string, von: string): Promise<boolean> {
  const r = await prisma.kitaGruppenbuchnotiz.updateMany({
    where: { id, zurueckgezogenAm: null },
    data: { textVerschluesselt: null, zurueckgezogenVon: von, zurueckgezogenAm: new Date() },
  })
  return r.count === 1
}

// ── Einen Aufenthalt nachtragen ────────────────────────────────────────────

export type Nachtrag =
  | { ok: true; id: string; unitId: string }
  | { ok: false; status: number; text: string; grund: string }

/**
 * Einen Aufenthalt für einen VERGANGENEN Tag nachtragen: Das Kind war da, und
 * niemand hat es gebucht.
 *
 * WARUM ES DAS BRAUCHT
 * Berichtigen ließ sich bisher nur, was dastand. Fehlte ein Aufenthalt ganz,
 * blieb das Kind an dem Tag „nicht da" — in der Belegung, auf dem
 * Monatsblatt, und in der Auskunft an die Eltern. Unvollständige Daten zu
 * vervollständigen gehört zum Berichtigen (Art. 16 DSGVO, Satz 2).
 *
 * WAS ENTSTEHT
 * Ein bestätigter Aufenthalt mit der Quelle `nachtrag` für Kommen und Gehen —
 * so steht an ihm selbst, dass er nicht an dem Tag gebucht wurde. In der
 * Gruppe, zu der das Kind AN DEM TAG gehörte, und in deren Haus. Mit Gehzeit:
 * Ein offener Aufenthalt an einem vergangenen Tag wäre ein Kind, das seit
 * gestern im Haus ist.
 *
 * Gelesen und geschrieben wird in einer Transaktion, je Kind gesperrt — mit
 * derselben Sperre wie das Buchen (§301): Zwei Nachträge im selben Augenblick
 * legen nicht zwei Aufenthalte übereinander.
 */
export async function aufenthaltNachtragen(e: {
  customerId: string; standortIds: string[]
  kind: { id: string; betreuungVon: string; betreuungBis: string | null }
  tag: string; kommen: string; gehen: string; von: string
}): Promise<Nachtrag> {
  const nein = (text: string, grund: string, status = 409): Nachtrag => ({ ok: false, status, text, grund })

  if (e.kind.betreuungVon > e.tag || (e.kind.betreuungBis && e.kind.betreuungBis < e.tag)) {
    return nein('An diesem Tag wurde das Kind nicht betreut — die Betreuung hatte noch nicht begonnen oder war beendet.', 'nicht_betreut')
  }
  const unitId = await gruppeDesKindes(e.kind.id, e.tag)
  const gruppe = unitId
    ? await prisma.planningUnit.findFirst({
      where: { id: unitId, type: 'gruppe', locationId: { in: e.standortIds } }, select: { id: true, locationId: true },
    })
    : null
  // Ohne Gruppe — oder in einer, die nicht (mehr) zu den Häusern dieser Sitzung gehört — gibt es kein Buch,
  // in dem der Aufenthalt stünde.
  if (!gruppe) {
    return nein('Das Kind gehörte an diesem Tag zu keiner Gruppe dieses Hauses. Die Zugehörigkeit steht in der Kinderakte.', 'keine_gruppe')
  }

  return prisma.$transaction(async (db): Promise<Nachtrag> => {
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-aufenthalt:' + e.kind.id}))`
    // Nach dem Kommen geordnet: Überschneidet sich der Nachtrag mit mehreren, nennt die Meldung immer den frühesten.
    const andere = await db.kindAufenthalt.findMany({
      where: { kindId: e.kind.id, datum: e.tag }, select: { kommen: true, gehen: true }, orderBy: { kommen: 'asc' },
    })
    const x = ueberschneidung(andere, e.kommen, e.gehen)
    if (x) return nein(`Das überschneidet sich mit dem Aufenthalt ${x.kommen}–${x.gehen ?? 'offen'}.`, 'ueberschneidung')

    const a = await db.kindAufenthalt.create({
      data: {
        kindId: e.kind.id, customerId: e.customerId, locationId: gruppe.locationId, unitId: gruppe.id, datum: e.tag,
        kommen: e.kommen, kommenQuelle: 'nachtrag', kommenVon: e.von,
        gehen: e.gehen, gehenQuelle: 'nachtrag', gehenVon: e.von,
        // Wer nachträgt, steht dafür ein, dass das Kind da war — der Aufenthalt zählt zur Belegung.
        bestaetigtVon: e.von, bestaetigtAm: new Date(),
      },
      select: { id: true },
    })
    return { ok: true, id: a.id, unitId: gruppe.id }
  })
}
