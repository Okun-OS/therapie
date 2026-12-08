import { prisma } from '../prisma'
import { tagIn, uhrzeitIn } from '../zeitzone'
import { kitaEntschluesseln } from './kinderschluessel'
import {
  tagesstand, gruppeAm, betreuungAm, darfAbholen, heuteVereinbart,
  type Tagesstand,
} from './tagesliste'

/**
 * §301 Das Lesen der Kinderdaten — eine Stelle für die Liste der Fachkraft
 * und die Übersicht der Leitung.
 *
 * Beide zeigen dieselben Kinder. Würde jede Schnittstelle für sich lesen,
 * gäbe es über kurz oder lang zwei Antworten auf „ist Mia da" — und die
 * falsche steht dann ausgerechnet auf dem Gerät, das an der Tür hängt.
 */

/** Tag und Uhrzeit im Betrieb, nicht auf dem Server. */
export function jetztImBetrieb(d: Date = new Date()): { tag: string; uhrzeit: string } {
  return { tag: tagIn(d), uhrzeit: uhrzeitIn(d) }
}

/** „YYYY-MM-DD", und den Tag gibt es wirklich (kein 31. Februar). */
export function istDatum(wert: unknown): wert is string {
  if (typeof wert !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(wert)) return false
  const [j, m, t] = wert.split('-').map(Number)
  const d = new Date(Date.UTC(j, m - 1, t))
  return d.getUTCFullYear() === j && d.getUTCMonth() === m - 1 && d.getUTCDate() === t
}

/**
 * Freitext aus einer Anfrage: getrimmt, leer wird `null`, zu lang wird
 * abgewiesen statt abgeschnitten. Ein stillschweigend gekürzter Hinweis
 * („Nussallergie, im Notfall sofort …") wäre schlimmer als eine Fehlermeldung.
 */
export function freitext(
  wert: unknown, hoechstens: number,
): { ok: true; wert: string | null } | { ok: false } {
  if (wert === null || wert === undefined) return { ok: true, wert: null }
  if (typeof wert !== 'string') return { ok: false }
  const t = wert.trim()
  if (t.length > hoechstens) return { ok: false }
  return { ok: true, wert: t || null }
}

/**
 * Die Kinder, die an diesem Tag zu dieser Gruppe gehören und betreut werden.
 *
 * Zwei Schritte, weil eine Zugehörigkeit allein nicht reicht: Stehen (durch
 * einen Eingabefehler) zwei gleichzeitig da, gilt die jüngere — dieselbe
 * Regel wie in `gruppeAm`. Ein Kind darf nicht in zwei Listen zugleich
 * stehen; zwei Gruppen, die beide glauben, es sei bei der anderen, sind der
 * klassische Weg, auf dem ein Kind verloren geht.
 */
export async function kinderDerGruppe(unitId: string, tag: string) {
  const kandidaten = await prisma.kindGruppe.findMany({
    where: { unitId, von: { lte: tag }, OR: [{ bis: null }, { bis: { gte: tag } }] },
    select: { kindId: true },
  })
  const ids = Array.from(new Set(kandidaten.map(z => z.kindId)))
  if (ids.length === 0) return []

  const alle = await prisma.kindGruppe.findMany({
    where: { kindId: { in: ids } },
    select: { kindId: true, unitId: true, von: true, bis: true },
  })
  const hier = ids.filter(id =>
    gruppeAm(alle.filter(z => z.kindId === id), tag) === unitId)
  if (hier.length === 0) return []

  return prisma.kind.findMany({
    where: {
      id: { in: hier },
      betreuungVon: { lte: tag },
      OR: [{ betreuungBis: null }, { betreuungBis: { gte: tag } }],
    },
    orderBy: [{ vorname: 'asc' }, { nachname: 'asc' }],
  })
}

/** In welcher Gruppe ist dieses Kind an diesem Tag? */
export async function gruppeDesKindes(kindId: string, tag: string): Promise<string | null> {
  const z = await prisma.kindGruppe.findMany({
    where: { kindId }, select: { unitId: true, von: true, bis: true },
  })
  return gruppeAm(z, tag)
}

export interface Listenkind {
  id: string
  vorname: string
  nachname: string
  stand: Tagesstand
  /** Hat das Kind heute überhaupt einen vereinbarten Betreuungstag? */
  vereinbart: boolean
  betreuung: { von: string; bis: string } | null
  aufenthalte: {
    id: string; kommen: string; gehen: string | null
    kommenQuelle: string; gehenQuelle: string | null
    /** Name der abholenden Person — oder null (allein gegangen / nicht erfasst). */
    abgeholtVon: string | null
  }[]
  abgemeldet: { id: string; von: string; bis: string; grund: string | null } | null
  hinweis: string | null
  /** Wer das Kind HEUTE abholen darf. Ohne Telefonnummern — die gibt es je Kind. */
  abholer: { id: string; name: string; verhaeltnis: string | null; sorgeberechtigt: boolean }[]
}

export interface Tagesliste {
  tag: string
  kinder: Listenkind[]
  zahlen: { gesamt: number; da: number; gegangen: number; abgemeldet: number; erwartet: number }
  /** Das letzte Durchzählen heute — oder null. */
  bestaetigt: { uhrzeit: string; anwesend: number } | null
}

/**
 * Die Tagesliste einer Gruppe.
 *
 * Entschlüsselt wird hier, an EINER Stelle, und nur was die Liste braucht:
 * Hinweise und die Namen derer, die heute abholen dürfen. Telefonnummern
 * verlassen die Datenbank nur über die Kontakte eines einzelnen Kindes — das
 * ist der Unterschied zwischen „die Gruppe im Blick" und „alle Nummern der
 * Gruppe auf einem Bildschirm".
 */
export async function tageslisteLaden(unitId: string, tag: string): Promise<Tagesliste> {
  const kinder = await kinderDerGruppe(unitId, tag)
  const ids = kinder.map(k => k.id)

  const [aufenthalte, abwesenheiten, zeiten, kontakte, letzte] = await Promise.all([
    ids.length ? prisma.kindAufenthalt.findMany({
      where: { kindId: { in: ids }, datum: tag }, orderBy: { kommen: 'asc' },
    }) : [],
    ids.length ? prisma.kindAbwesenheit.findMany({
      where: { kindId: { in: ids }, von: { lte: tag }, bis: { gte: tag } },
      orderBy: { gemeldetAm: 'desc' },
    }) : [],
    ids.length ? prisma.kindBetreuungszeit.findMany({
      where: { kindId: { in: ids } },
    }) : [],
    // Ohne Filter auf den Status: Wer heute früh abgeholt hat und mittags
    // widerrufen wurde, steht am Aufenthalt trotzdem mit Namen. Wer abholen
    // DARF, entscheidet unten `darfAbholen` — und das zählt nur Bestätigte.
    ids.length ? prisma.kindKontakt.findMany({
      where: { kindId: { in: ids } },
      orderBy: { createdAt: 'asc' },
    }) : [],
    prisma.kitaGruppenbestaetigung.findFirst({
      where: { unitId, datum: tag }, orderBy: { createdAt: 'desc' },
      select: { uhrzeit: true, anwesend: true },
    }),
  ])

  const namen = new Map<string, string>()
  for (const kt of kontakte) {
    namen.set(kt.id, kitaEntschluesseln(kt.nameVerschluesselt) ?? '—')
  }

  const zahlen = { gesamt: 0, da: 0, gegangen: 0, abgemeldet: 0, erwartet: 0 }
  const liste: Listenkind[] = kinder.map(kind => {
    const eigene = aufenthalte.filter(a => a.kindId === kind.id)
    const fehlt = abwesenheiten.filter(a => a.kindId === kind.id)
    const zeitenDesKindes = zeiten.filter(z => z.kindId === kind.id)
    const stand = tagesstand(eigene, fehlt, tag)
    const vereinbart = heuteVereinbart(zeitenDesKindes, tag)

    zahlen.gesamt++
    // „Erwartet" zählt nur, wer heute einen Betreuungstag hat. Ein Kind, das
    // dienstags nie kommt, fehlt dienstags nicht.
    if (stand !== 'erwartet' || vereinbart) zahlen[stand]++

    const abmeldung = fehlt[0]
    return {
      id: kind.id,
      vorname: kind.vorname,
      nachname: kind.nachname,
      stand,
      vereinbart,
      betreuung: betreuungAm(zeitenDesKindes, tag),
      aufenthalte: eigene.map(a => ({
        id: a.id, kommen: a.kommen, gehen: a.gehen,
        kommenQuelle: a.kommenQuelle, gehenQuelle: a.gehenQuelle,
        abgeholtVon: a.abgeholtVonKontaktId
          ? namen.get(a.abgeholtVonKontaktId) ?? null : null,
      })),
      abgemeldet: abmeldung ? {
        id: abmeldung.id, von: abmeldung.von, bis: abmeldung.bis,
        grund: kitaEntschluesseln(abmeldung.grundVerschluesselt),
      } : null,
      hinweis: kitaEntschluesseln(kind.hinweisVerschluesselt),
      abholer: kontakte
        .filter(kt => kt.kindId === kind.id && darfAbholen(kt, tag))
        .map(kt => ({
          id: kt.id,
          name: namen.get(kt.id) ?? '—',
          verhaeltnis: kitaEntschluesseln(kt.verhaeltnisVerschluesselt),
          sorgeberechtigt: kt.sorgeberechtigt,
        })),
    }
  })

  return { tag, kinder: liste, zahlen, bestaetigt: letzte ?? null }
}
