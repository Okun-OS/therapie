import { prisma } from '../prisma'
import { kitaEntschluesseln } from './kinderschluessel'
import {
  tagesstand, gruppeAm, betreuungAm, darfAbholen, nurGemeldet, abholungGemeldet,
  type Tagesstand,
} from './tagesliste'
import type { ElternSitzung } from './elternzugang'

/**
 * §305 Was Eltern über ihre Kinder sehen.
 *
 * Eigene Lesefunktion, nicht die der Tagesliste: Die Liste zeigt eine GRUPPE
 * und ist für die Fachkraft gebaut. Eltern sehen ihr Kind — und nichts über
 * irgendein anderes. Deshalb wird hier nicht „die Gruppe geladen und
 * gefiltert", sondern von vornherein nur nach den eigenen Kindern gefragt.
 * Ein Filter, den man vergisst, zeigt alles; eine Abfrage, die nur das
 * Eigene kennt, kann nichts anderes zeigen.
 */

export interface Elternkind {
  id: string
  vorname: string
  nachname: string
  gruppe: string | null
  heute: {
    stand: Tagesstand
    betreuung: { von: string; bis: string } | null
    aufenthalte: { kommen: string; gehen: string | null; bestaetigt: boolean }[]
    /** Die eigene, noch unbestätigte Meldung — sie lässt sich zurücknehmen. */
    gemeldet: boolean
    /**
     * §310 Die Abholung ist gemeldet, die Gruppe hat noch nicht bestätigt.
     * `vonMir`: Dann lässt sie sich zurücknehmen. Wer der andere war, steht
     * hier nicht — nur, dass es nicht dieses Konto war.
     */
    abholungGemeldet: { um: string; vonMir: boolean } | null
    abgemeldet: { id: string; von: string; bis: string; grund: string | null } | null
    /** §307 Die Einrichtung vermisst das Kind — und was darauf geantwortet wurde. */
    nichtErschienen: { antwort: string | null } | null
  }
  /** Abmeldungen ab heute. */
  abwesenheiten: { id: string; von: string; bis: string; grund: string | null }[]
  /**
   * §351 Was die Einrichtung als festen Heimweg führt — die ganze Woche, nur
   * zum Lesen. Eltern sollen sehen, was über ihr Kind eingetragen ist: Steht
   * hier „Mo 15:00 allein" und stimmt das nicht mehr, erfahren sie es so,
   * nicht erst, wenn das Kind vor der Tür steht. Ändern lässt es die
   * Einrichtung (nach dem unterschriebenen Formular).
   */
  heimweg: { wochentag: number; um: string; art: string; hinweis: string | null }[]
  kontakte: {
    id: string; name: string | null; verhaeltnis: string | null
    /** Nur bei eigenen Einträgen und beim eigenen Kontakt — sonst `null`. */
    telefon: string | null
    sorgeberechtigt: boolean; abholberechtigt: boolean; notfallkontakt: boolean
    abholenVon: string | null; abholenBis: string | null
    status: string; darfHeuteAbholen: boolean
    /** Von diesem Konto eingetragen? */
    vonMir: boolean
    /** Der eigene Kontakt — der, über den dieses Konto am Kind hängt. */
    ichSelbst: boolean
  }[]
}

export async function elternuebersicht(e: ElternSitzung, tag: string): Promise<Elternkind[]> {
  const ids = e.kinder.map(k => k.kindId)
  const [kinder, zugehoerig, aufenthalte, abwesenheiten, zeiten, kontakte, meldungen, heimwege] =
    await Promise.all([
      prisma.kind.findMany({
        where: { id: { in: ids }, customerId: e.customerId },
        orderBy: [{ vorname: 'asc' }, { nachname: 'asc' }],
      }),
      prisma.kindGruppe.findMany({
        where: { kindId: { in: ids } }, select: { kindId: true, unitId: true, von: true, bis: true },
      }),
      prisma.kindAufenthalt.findMany({
        where: { kindId: { in: ids }, datum: tag }, orderBy: { kommen: 'asc' },
      }),
      prisma.kindAbwesenheit.findMany({
        where: { kindId: { in: ids }, bis: { gte: tag } }, orderBy: { von: 'asc' },
      }),
      prisma.kindBetreuungszeit.findMany({ where: { kindId: { in: ids } } }),
      prisma.kindKontakt.findMany({
        // Widerrufenes steht nicht mehr da: Es gilt nicht, und ein Name, der
        // nicht mehr gilt, hat in der App der Eltern nichts mehr zu suchen.
        where: { kindId: { in: ids }, status: { not: 'widerrufen' } },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.kindMeldung.findMany({
        where: { kindId: { in: ids }, datum: tag, art: 'nicht_erschienen' },
      }),
      // §351 Nur nach den eigenen Kindern gefragt — wie alles hier.
      prisma.kindHeimweg.findMany({
        where: { kindId: { in: ids }, customerId: e.customerId }, orderBy: { wochentag: 'asc' },
      }),
    ])

  const einheiten = await prisma.planningUnit.findMany({
    where: { id: { in: Array.from(new Set(zugehoerig.map(z => z.unitId))) } },
    select: { id: true, name: true },
  })

  return kinder.map(kind => {
    const eigene = aufenthalte.filter(a => a.kindId === kind.id)
    const fehlt = abwesenheiten.filter(a => a.kindId === kind.id)
    const heuteFehlt = fehlt.filter(a => a.von <= tag && tag <= a.bis)
    const unitId = gruppeAm(zugehoerig.filter(z => z.kindId === kind.id), tag)
    const stand = tagesstand(eigene, heuteFehlt, tag)
    const meldung = meldungen.find(m => m.kindId === kind.id)
    const abmeldung = heuteFehlt[0]
    const abholung = eigene.find(abholungGemeldet)

    return {
      id: kind.id,
      vorname: kind.vorname,
      nachname: kind.nachname,
      gruppe: einheiten.find(u => u.id === unitId)?.name ?? null,
      heute: {
        stand,
        betreuung: betreuungAm(zeiten.filter(z => z.kindId === kind.id), tag),
        aufenthalte: eigene.map(a => ({
          kommen: a.kommen, gehen: a.gehen, bestaetigt: !nurGemeldet(a),
        })),
        gemeldet: eigene.some(a => !a.gehen && nurGemeldet(a) && a.kommenVon === e.session.userId),
        abholungGemeldet: abholung ? {
          um: abholung.gehenGemeldet!, vonMir: abholung.gehenGemeldetVon === e.session.userId,
        } : null,
        abgemeldet: abmeldung ? {
          id: abmeldung.id, von: abmeldung.von, bis: abmeldung.bis,
          grund: kitaEntschluesseln(abmeldung.grundVerschluesselt),
        } : null,
        // Nur solange es noch stimmt: Ist das Kind inzwischen da oder
        // abgemeldet, steht die Frage nicht mehr im Raum.
        nichtErschienen: meldung && stand === 'erwartet' ? { antwort: meldung.antwort } : null,
      },
      abwesenheiten: fehlt.map(a => ({
        id: a.id, von: a.von, bis: a.bis, grund: kitaEntschluesseln(a.grundVerschluesselt),
      })),
      heimweg: heimwege.filter(h => h.kindId === kind.id).map(h => ({
        wochentag: h.wochentag, um: h.um, art: h.art, hinweis: kitaEntschluesseln(h.hinweisVerschluesselt),
      })),
      kontakte: kontakte.filter(c => c.kindId === kind.id).map(c => ({
        id: c.id,
        name: kitaEntschluesseln(c.nameVerschluesselt),
        verhaeltnis: kitaEntschluesseln(c.verhaeltnisVerschluesselt),
        /*
         * Die Nummer nur bei Einträgen, die von diesem Konto stammen, und
         * beim eigenen. Die erste Fassung gab jede Nummer heraus — und damit
         * dem Vater die der Mutter, der Mutter die der Schwiegermutter. WER
         * abholen darf, sollen beide Eltern sehen; das ist der Sinn der
         * Sache. Unter welcher Nummer jemand zu erreichen ist, hat der eine
         * Elternteil nicht aus der App der Kita über den anderen zu
         * erfahren. Bei getrennt lebenden Eltern ist das keine Feinheit.
         */
        telefon: c.eingetragenVon === e.session.userId || c.userId === e.session.userId
          ? kitaEntschluesseln(c.telefonVerschluesselt) : null,
        sorgeberechtigt: c.sorgeberechtigt,
        abholberechtigt: c.abholberechtigt,
        notfallkontakt: c.notfallkontakt,
        abholenVon: c.abholenVon,
        abholenBis: c.abholenBis,
        status: c.status,
        darfHeuteAbholen: darfAbholen(c, tag),
        vonMir: c.eingetragenVon === e.session.userId,
        ichSelbst: c.userId === e.session.userId,
      })),
    }
  })
}
