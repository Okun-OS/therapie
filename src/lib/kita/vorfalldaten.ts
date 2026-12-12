/**
 * §394 Vorfälle und Erste Hilfe — das Lesen und Schreiben. Die Regeln stehen
 * in `vorfall.ts`.
 *
 * WAS DIE DATENBANK VERLÄSST
 * Entschlüsselt wird erst, was die Regel durchgelassen hat. Die Gruppe sieht
 * den heutigen Tag und was noch offen ist — die erledigten Einträge der
 * letzten Woche werden für sie gar nicht erst lesbar gemacht.
 */

import { prisma } from '@/lib/prisma'
import { tagIn } from '@/lib/zeitzone'
import { kitaEntschluesseln, kitaVerschluesseln } from './kinderschluessel'
import { aktenfelderSperren } from './aktenfelderdaten'
import { aufraeumenSperren } from './loeschkonzept'
import { tagPlus } from './gruppenbuch'
import { VORFALL, fuerGruppeSichtbar, inhaltLesen, inhaltPacken, type Vorfallinhalt } from './vorfall'

export interface Vorfallzeile {
  id: string
  kindId: string
  /** Vor- und Nachname des Kindes. */
  kind: string
  datum: string
  um: string
  /** `null`, wenn sich der Inhalt nicht lesen lässt. */
  inhalt: Vorfallinhalt | null
  eingetragenVon: string
  eingetragenAm: string
  /** An einem späteren Tag eingetragen, als der Vorfall war. */
  nachgetragen: boolean
  elternInformiert: { am: string; von: string } | null
  nachtraege: { id: string; text: string | null; von: string; am: string }[]
}

const OHNE_KONTO = 'nicht mehr im Haus'

interface Rohzeile {
  id: string; kindId: string; datum: string; um: string; inhaltVerschluesselt: string
  eingetragenVon: string; eingetragenAm: Date; elternInformiertAm: Date | null; elternInformiertVon: string | null
}

/** Aus Zeilen der Datenbank das machen, was eine Antwort zeigt: Namen dazu, Inhalt lesbar, Nachträge darunter. */
async function lesbar(customerId: string, zeilen: Rohzeile[]): Promise<Vorfallzeile[]> {
  if (zeilen.length === 0) return []
  const nachtraege = await prisma.kindVorfallNachtrag.findMany({
    where: { customerId, vorfallId: { in: zeilen.map(z => z.id) } },
    orderBy: [{ verfasstAm: 'asc' }, { id: 'asc' }],
  })
  const kontoIds = Array.from(new Set([
    ...zeilen.flatMap(z => [z.eingetragenVon, z.elternInformiertVon]), ...nachtraege.map(n => n.verfasstVon),
  ].filter((x): x is string => !!x)))
  const [konten, kinder] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: kontoIds } }, select: { id: true, name: true } }),
    prisma.kind.findMany({
      where: { customerId, id: { in: Array.from(new Set(zeilen.map(z => z.kindId))) } },
      select: { id: true, vorname: true, nachname: true },
    }),
  ])
  const wer = (id: string) => konten.find(u => u.id === id)?.name ?? OHNE_KONTO
  const kindname = (id: string) => {
    const k = kinder.find(x => x.id === id)
    return k ? `${k.vorname} ${k.nachname}` : '—'
  }
  return zeilen.map(z => ({
    id: z.id, kindId: z.kindId, kind: kindname(z.kindId), datum: z.datum, um: z.um,
    inhalt: inhaltLesen(kitaEntschluesseln(z.inhaltVerschluesselt)),
    eingetragenVon: wer(z.eingetragenVon), eingetragenAm: z.eingetragenAm.toISOString(),
    // Der Tag des BETRIEBS, an dem eingetragen wurde — nicht der des Servers.
    nachgetragen: tagIn(z.eingetragenAm) > z.datum,
    elternInformiert: z.elternInformiertAm
      ? { am: z.elternInformiertAm.toISOString(), von: z.elternInformiertVon ? wer(z.elternInformiertVon) : OHNE_KONTO }
      : null,
    nachtraege: nachtraege.filter(n => n.vorfallId === z.id).map(n => ({
      id: n.id, text: kitaEntschluesseln(n.textVerschluesselt), von: wer(n.verfasstVon), am: n.verfasstAm.toISOString(),
    })),
  }))
}

const NEUESTE_ZUERST = [{ datum: 'desc' as const }, { um: 'desc' as const }, { id: 'desc' as const }]

/** Alle Einträge zu einem Kind — für die Leitung. */
export async function vorfaelleDesKindes(customerId: string, kindId: string): Promise<Vorfallzeile[]> {
  return lesbar(customerId, await prisma.kindVorfall.findMany({ where: { customerId, kindId }, orderBy: NEUESTE_ZUERST }))
}

/** Was die Gruppe im Dienst sieht: heute, und was aus den letzten Tagen noch offen ist (`fuerGruppeSichtbar`). */
export async function vorfaelleDerGruppe(customerId: string, unitId: string, heute: string): Promise<Vorfallzeile[]> {
  const zeilen = await prisma.kindVorfall.findMany({
    where: { customerId, unitId, datum: { gte: tagPlus(heute, -VORFALL.offenTage), lte: heute } },
    orderBy: NEUESTE_ZUERST,
  })
  return lesbar(customerId, zeilen.filter(z =>
    fuerGruppeSichtbar({ datum: z.datum, elternInformiert: z.elternInformiertAm !== null }, heute)))
}

/** Ein Eintrag, so weit die Schnittstelle ihn braucht, um zu entscheiden, wer an ihn darf. */
export async function vorfallHolen(customerId: string, id: string) {
  return prisma.kindVorfall.findFirst({
    where: { id, customerId },
    select: { id: true, kindId: true, unitId: true, locationId: true, datum: true, elternInformiertAm: true },
  })
}

export type Anlegeergebnis =
  | { ok: true; id: string; schonDa: boolean }
  | { ok: false; grund: 'kind_weg' | 'nicht_betreut' }

/**
 * Einen Vorfall festhalten.
 *
 * UNTER ZWEI SPERREN, UND DAS KIND WIRD DARUNTER NOCH EINMAL GELESEN
 * Ein Eintrag ohne Kind wäre eine Pflichtaufzeichnung ohne Namen — fünf Jahre
 * lang. Zwei Wege nehmen ein Kind weg: die Leitung, die ein irrtümlich
 * angelegtes restlos entfernt (`kindRestlosEntfernen`, unter der Sperre der
 * Aktenfelder), und der tägliche Lauf, der die Stammdaten löscht, wenn nichts
 * Namentliches mehr aufzubewahren ist (unter seiner eigenen). Beide sehen
 * vorher nach, ob es einen Vorfall gibt — das hilft nur, wenn keiner im
 * selben Augenblick entsteht. Wer hier wartet, findet das Kind danach noch
 * vor oder nicht mehr; dazwischen gibt es nichts.
 *
 * Die Reihenfolge ist fest: erst die Sperre des Laufs, dann die der
 * Aktenfelder. Kein anderer Weg nimmt sie andersherum.
 *
 * Die Wartezeit ist länger als üblich: Läuft gerade der tägliche Lauf eines
 * großen Trägers, soll der Eintrag warten und nicht scheitern.
 *
 * ZWEIMAL DASSELBE IST EINMAL
 * Ein doppelter Tipp, oder ein zweiter Versuch, weil die Antwort auf sich
 * warten ließ: Beide schicken denselben Vorfall. In einem Buch, aus dem sich
 * nichts löschen lässt, stünde er dann fünf Jahre lang zweimal. Steht für
 * dieses Kind, diesen Tag und diese Uhrzeit schon ein Eintrag mit demselben
 * Inhalt da, ist es DIESER (`schonDa`) — unter der Sperre gelesen, also auch
 * bei zwei Anfragen im selben Augenblick. Verglichen wird der entschlüsselte
 * Inhalt; den verschlüsselten kann man nicht vergleichen, er sieht jedes Mal
 * anders aus.
 *
 * Sagt der zweite Versuch „Eltern informiert" und der erste sagte es nicht,
 * wird es am vorhandenen Eintrag festgehalten. Die erste Fassung gab nur die
 * Kennung zurück — das Häkchen wäre still verloren gegangen (aufgefallen an
 * der Systemprüfung, die zwei Einträge anlegen wollte und einen bekam).
 */
export async function vorfallAnlegen(e: {
  customerId: string; kindId: string; unitId: string | null; datum: string; um: string
  inhalt: Vorfallinhalt; eingetragenVon: string; elternInformiert: boolean
}): Promise<Anlegeergebnis> {
  return prisma.$transaction(async (db): Promise<Anlegeergebnis> => {
    await aufraeumenSperren(db, e.customerId)
    await aktenfelderSperren(db, e.customerId)
    const kind = await db.kind.findFirst({
      where: { id: e.kindId, customerId: e.customerId },
      select: { locationId: true, betreuungVon: true, betreuungBis: true },
    })
    if (!kind) return { ok: false, grund: 'kind_weg' }
    if (kind.betreuungVon > e.datum || (kind.betreuungBis !== null && kind.betreuungBis < e.datum)) {
      return { ok: false, grund: 'nicht_betreut' }
    }
    const packung = inhaltPacken(e.inhalt)
    const gleiche = await db.kindVorfall.findMany({
      where: { customerId: e.customerId, kindId: e.kindId, datum: e.datum, um: e.um },
      select: { id: true, inhaltVerschluesselt: true },
    })
    const schonDa = gleiche.find(g => kitaEntschluesseln(g.inhaltVerschluesselt) === packung)
    if (schonDa) {
      if (e.elternInformiert) {
        await db.kindVorfall.updateMany({
          where: { id: schonDa.id, customerId: e.customerId, elternInformiertAm: null },
          data: { elternInformiertAm: new Date(), elternInformiertVon: e.eingetragenVon },
        })
      }
      return { ok: true, id: schonDa.id, schonDa: true }
    }
    const jetzt = new Date()
    const v = await db.kindVorfall.create({
      data: {
        customerId: e.customerId, locationId: kind.locationId, unitId: e.unitId, kindId: e.kindId,
        datum: e.datum, um: e.um, inhaltVerschluesselt: kitaVerschluesseln(packung),
        eingetragenVon: e.eingetragenVon, eingetragenAm: jetzt,
        elternInformiertAm: e.elternInformiert ? jetzt : null,
        elternInformiertVon: e.elternInformiert ? e.eingetragenVon : null,
      },
      select: { id: true },
    })
    return { ok: true, id: v.id, schonDa: false }
  }, { maxWait: 10_000, timeout: 30_000 })
}

export type Ergaenzergebnis =
  | { ok: true; nachtragId: string | null }
  | { ok: false; grund: 'schon_informiert' | 'weg' }

/**
 * Einen Eintrag ergänzen: ein Nachtrag, das Festhalten „Eltern informiert",
 * oder beides — in EINER Transaktion, damit nicht das eine steht und das
 * andere nicht.
 *
 * „Eltern informiert" wird einmal festgehalten: `updateMany` mit der
 * Bedingung „noch nicht". Zwei gleichzeitige Versuche halten es einmal fest,
 * und der zweite erfährt es — sein Nachtrag wird dann auch nicht geschrieben.
 *
 * Der Nachtrag trägt den Tag des VORFALLS mit sich. Löscht der tägliche Lauf
 * in diesem Augenblick den Vorfall, bleibt der Nachtrag einen Tag liegen —
 * und geht beim nächsten Lauf, der ihn an diesem Tag erkennt.
 */
export async function vorfallErgaenzen(e: {
  customerId: string; vorfall: { id: string; kindId: string; datum: string }
  text: string | null; elternInformiert: boolean; von: string
}): Promise<Ergaenzergebnis> {
  return prisma.$transaction(async (db): Promise<Ergaenzergebnis> => {
    if (e.elternInformiert) {
      const r = await db.kindVorfall.updateMany({
        where: { id: e.vorfall.id, customerId: e.customerId, elternInformiertAm: null },
        data: { elternInformiertAm: new Date(), elternInformiertVon: e.von },
      })
      if (r.count === 0) {
        const gibtEs = await db.kindVorfall.count({ where: { id: e.vorfall.id, customerId: e.customerId } })
        return { ok: false, grund: gibtEs > 0 ? 'schon_informiert' : 'weg' }
      }
    }
    if (e.text === null) return { ok: true, nachtragId: null }
    const n = await db.kindVorfallNachtrag.create({
      data: {
        customerId: e.customerId, vorfallId: e.vorfall.id, kindId: e.vorfall.kindId, datum: e.vorfall.datum,
        textVerschluesselt: kitaVerschluesseln(e.text), verfasstVon: e.von,
      },
      select: { id: true },
    })
    return { ok: true, nachtragId: n.id }
  })
}
