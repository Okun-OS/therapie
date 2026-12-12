import { prisma } from '../prisma'
import { tagIn, uhrzeitIn } from '../zeitzone'
import { kitaEntschluesseln } from './kinderschluessel'
import {
  tagesstand, gruppeAm, betreuungAm, darfAbholen, heuteVereinbart, nurGemeldet,
  abholungGemeldet, wochentagVon, type Tagesstand,
} from './tagesliste'
import type { Heimwegart } from './heimweg'
import { geburtstagAm, geburtstageAb, type Geburtstagszeile } from './geburtstag'
import { teilnahmenAm } from './teilnahmedaten'
import type { Tagestermin } from './termine'
import { VORFALL, ersteHilfeFuerListe } from './vorfall'
import { tagPlus } from './gruppenbuch'
import {
  faelligAb, istNichtErschienen, type NichtErschienenRegel,
} from './nichterschienen'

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
    /** §306 Von einer Fachkraft bestätigt? Sonst ist es nur eine Meldung der Eltern. */
    bestaetigt: boolean
    /** Name der abholenden Person — oder null (allein gegangen / nicht erfasst). */
    abgeholtVon: string | null
  }[]
  /**
   * §307 Weder da noch abgemeldet, und die Zeit ist um. `null`, solange die
   * Regel nicht greift (oder aus ist).
   */
  nichtErschienen: { seit: string; antwort: string | null } | null
  abgemeldet: { id: string; von: string; bis: string; grund: string | null } | null
  hinweis: string | null
  /**
   * §310 Eltern haben „ist weg" gemeldet, die Gruppe hat die Abholung noch
   * nicht bestätigt. Das Kind steht weiter unter „da". `von` ist, wer nach
   * eigener Angabe abholt — der Name steht hier, weil die Fachkraft genau
   * diese Person vor sich haben sollte.
   *
   * `darf`: Darf, wer gemeldet hat, das Kind JETZT noch abholen? Zwischen
   * dem Tipp der Eltern und der Übergabe kann ein Widerruf liegen. Die erste
   * Fassung zeigte die Meldung dann unverändert — mit Namen und einem Knopf
   * „Abgeholt", der erst beim Antippen scheiterte. Gerade in dem einen Fall,
   * in dem es darauf ankommt, sah die Zeile aus wie jede andere.
   */
  abholungGemeldet: { um: string; von: string | null; kontaktId: string | null; darf: boolean } | null
  /** Wer das Kind HEUTE abholen darf. Ohne Telefonnummern — die gibt es je Kind. */
  abholer: { id: string; name: string; verhaeltnis: string | null; sorgeberechtigt: boolean }[]
  /**
   * §351 Was für HEUTE fest vereinbart ist: Das Kind geht zu einer Uhrzeit
   * allein oder wird abgeholt. `null`, wenn für diesen Wochentag nichts
   * eingetragen ist. Nur der heutige Tag — die Woche steht in der Akte.
   */
  heimweg: { um: string; art: Heimwegart; hinweis: string | null } | null
  /**
   * §353 Woran das Kind HEUTE teilnimmt: die Termine mit Liste, auf der es
   * steht und die heute stattfinden (die Schach-AG um 14 Uhr). Leer, wenn
   * nichts ansteht. Nur der heutige Tag, und nur dieses Kind — die ganze
   * Liste eines Termins führt die Leitung.
   */
  termine: Tagestermin[]
  /**
   * §351 Hat das Kind heute Geburtstag? Nur DASS, und wie alt es wird. Das
   * Geburtsdatum selbst bleibt in der Akte: Die Gruppe braucht den Tag, nicht
   * das Jahr auf einem Bildschirm an der Tür.
   */
  geburtstag: { wird: number } | null
  /**
   * §396 Steht für das Kind heute etwas im Verbandbuch — oder ist aus den
   * letzten Tagen noch offen, dass die Eltern es erfahren? Nur DASS, wann
   * und ob offen (`ersteHilfeFuerListe`); kein Inhalt. `null`, wenn nichts
   * ansteht.
   */
  ersteHilfe: { um: string | null; offen: boolean } | null
}

export interface Tagesliste {
  tag: string
  kinder: Listenkind[]
  zahlen: {
    gesamt: number; da: number
    /** §306 Von den Eltern gemeldet, noch nicht bestätigt — zählt NICHT als da. */
    gemeldet: number
    gegangen: number; abgemeldet: number; erwartet: number
    /** §307 Von den Erwarteten: wie viele schon als nicht erschienen gelten. */
    nichtErschienen: number
    /** §310 Von den Anwesenden: für wie viele eine Abholung gemeldet, aber nicht bestätigt ist. */
    abholungGemeldet: number
  }
  /** Das letzte Durchzählen heute — oder null. */
  bestaetigt: { uhrzeit: string; anwesend: number } | null
  /**
   * §351 Die Geburtstage dieser Gruppe, heute und in den nächsten sieben
   * Tagen — damit die Krone fertig ist, bevor das Kind zur Tür hereinkommt.
   * Tag und Alter, kein Geburtsdatum.
   */
  geburtstage: Geburtstagszeile[]
}

/** §351 So weit sieht die Gruppe voraus. */
export const GEBURTSTAGE_GRUPPE_TAGE = 7

/**
 * Die Tagesliste einer Gruppe.
 *
 * Entschlüsselt wird hier, an EINER Stelle, und nur was die Liste braucht:
 * Hinweise und die Namen derer, die heute abholen dürfen. Telefonnummern
 * verlassen die Datenbank nur über die Kontakte eines einzelnen Kindes — das
 * ist der Unterschied zwischen „die Gruppe im Blick" und „alle Nummern der
 * Gruppe auf einem Bildschirm".
 */
export async function tageslisteLaden(
  unitId: string, tag: string,
  /**
   * §307 Die Regel für „nicht erschienen" und die Uhrzeit jetzt. Ohne sie
   * wird nichts hervorgehoben — so ruft sie, wer nur zählen will, und so
   * bleibt ein Standort still, an dem heute niemand im Dienstplan steht.
   */
  fehlend?: { regel: NichtErschienenRegel; jetzt: string } | null,
): Promise<Tagesliste> {
  const kinder = await kinderDerGruppe(unitId, tag)
  const ids = kinder.map(k => k.id)

  const [aufenthalte, abwesenheiten, zeiten, kontakte, letzte, meldungen, heimwege, vorfaelle] = await Promise.all([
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
    ids.length ? prisma.kindMeldung.findMany({
      where: { kindId: { in: ids }, datum: tag, art: 'nicht_erschienen' },
      select: { kindId: true, antwort: true },
    }) : [],
    // §351 Nur die Zeile dieses Wochentags — je Kind höchstens eine.
    ids.length ? prisma.kindHeimweg.findMany({
      where: { kindId: { in: ids }, wochentag: wochentagVon(tag) },
      select: { kindId: true, um: true, art: true, hinweisVerschluesselt: true },
    }) : [],
    /*
     * §396 Das Verbandbuch DIESER Gruppe, so weit die Gruppe es sieht: heute und die letzten Tage, ohne die
     * zurückgezogenen. Gelesen werden nur Tag, Uhrzeit und ob die Eltern informiert sind — der Inhalt bleibt
     * verschlüsselt, wo er ist.
     */
    ids.length ? prisma.kindVorfall.findMany({
      where: {
        unitId, kindId: { in: ids }, zurueckgezogenAm: null,
        datum: { gte: tagPlus(tag, -VORFALL.offenTage), lte: tag },
      },
      select: { kindId: true, datum: true, um: true, elternInformiertAm: true },
    }) : [],
  ])

  const namen = new Map<string, string>()
  for (const kt of kontakte) {
    namen.set(kt.id, kitaEntschluesseln(kt.nameVerschluesselt) ?? '—')
  }
  // §353 Wer von diesen Kindern heute an einem Termin mit Liste teilnimmt.
  const termineHeute = kinder.length
    ? await teilnahmenAm(kinder[0].customerId, kinder, tag)
    : new Map<string, Tagestermin[]>()

  const zahlen = {
    gesamt: 0, da: 0, gemeldet: 0, gegangen: 0, abgemeldet: 0, erwartet: 0, nichtErschienen: 0,
    abholungGemeldet: 0,
  }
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

    const faellig = fehlend ? faelligAb(zeitenDesKindes, tag, fehlend.regel) : null
    const vermisst = !!fehlend && istNichtErschienen(stand, faellig, fehlend.jetzt)
    if (vermisst) zahlen.nichtErschienen++

    const wartet = eigene.find(abholungGemeldet)
    // Gezählt wird nur bei ANWESENDEN. Hängt die Abholmeldung an einer
    // Ankunft, die selbst noch niemand bestätigt hat, steht das Kind unter
    // „von Eltern gemeldet" und ist dort schon mitgezählt — zweimal dasselbe
    // Kind in „es warten noch Meldungen" wäre eines zu viel.
    if (wartet && stand === 'da') zahlen.abholungGemeldet++

    const abmeldung = fehlt[0]
    const weg = heimwege.find(h => h.kindId === kind.id)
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
        bestaetigt: !nurGemeldet(a),
        abgeholtVon: a.abgeholtVonKontaktId
          ? namen.get(a.abgeholtVonKontaktId) ?? null : null,
      })),
      abgemeldet: abmeldung ? {
        id: abmeldung.id, von: abmeldung.von, bis: abmeldung.bis,
        grund: kitaEntschluesseln(abmeldung.grundVerschluesselt),
      } : null,
      hinweis: kitaEntschluesseln(kind.hinweisVerschluesselt),
      abholungGemeldet: wartet ? {
        um: wartet.gehenGemeldet!,
        von: wartet.gehenGemeldetKontakt ? namen.get(wartet.gehenGemeldetKontakt) ?? null : null,
        kontaktId: wartet.gehenGemeldetKontakt,
        darf: kontakte.some(kt => kt.id === wartet.gehenGemeldetKontakt
          && kt.kindId === kind.id && darfAbholen(kt, tag)),
      } : null,
      nichtErschienen: vermisst && faellig ? {
        seit: faellig,
        antwort: meldungen.find(m => m.kindId === kind.id)?.antwort ?? null,
      } : null,
      abholer: kontakte
        .filter(kt => kt.kindId === kind.id && darfAbholen(kt, tag))
        .map(kt => ({
          id: kt.id,
          name: namen.get(kt.id) ?? '—',
          verhaeltnis: kitaEntschluesseln(kt.verhaeltnisVerschluesselt),
          sorgeberechtigt: kt.sorgeberechtigt,
        })),
      /*
       * §351 Stünde in der Datenbank je eine Art, die es nicht gibt, gilt sie
       * als „wird abgeholt": Im Zweifel schickt die Liste kein Kind allein
       * los. Schreiben lässt sich so etwas nicht (`heimwegPruefen`).
       */
      heimweg: weg ? {
        um: weg.um, art: weg.art === 'allein' ? 'allein' : 'abholung',
        hinweis: kitaEntschluesseln(weg.hinweisVerschluesselt),
      } : null,
      termine: termineHeute.get(kind.id) ?? [],
      geburtstag: geburtstagAm(kind.geburtsdatum, tag),
      ersteHilfe: ersteHilfeFuerListe(
        vorfaelle.filter(v => v.kindId === kind.id)
          .map(v => ({ datum: v.datum, um: v.um, elternInformiert: v.elternInformiertAm !== null })),
        tag),
    }
  })

  return {
    tag, kinder: liste, zahlen, bestaetigt: letzte ?? null,
    geburtstage: geburtstageAb(kinder, tag, GEBURTSTAGE_GRUPPE_TAGE),
  }
}
