/**
 * §296 Was einer Börse am Feed auffallen wird — bevor man ihn schickt.
 *
 * ANLASS
 * „Cool wäre, wenn du das Ganze bis zum Absenden des Testfeeds einrichten
 * könntest."
 *
 * Konnte ich nicht: Diese Sitzung hat keinen Zugriff auf den Bildschirm des
 * Betriebs und keine Anmeldung an der laufenden Anlage. Was sich statt
 * dessen bauen lässt, nimmt dem Einrichten die eigentliche Arbeit ab — das
 * Suchen, woran es liegt.
 *
 * WARUM ES DAS BRAUCHT
 * Ein Feed scheitert nicht laut. Er antwortet mit 404, weil das Impressum
 * fehlt, oder er liefert null Anzeigen, weil alle noch Entwürfe sind, oder
 * er liefert Anzeigen ohne Gehalt, und die Börse stellt sie online, wo sie
 * niemand anklickt. In allen drei Fällen sieht man dasselbe: nichts.
 *
 * Diese Datei beantwortet deshalb zwei verschiedene Fragen getrennt:
 *
 *   KANN der Feed überhaupt abgerufen werden?  → `fehlt`  (sonst 404)
 *   LOHNT sich, was drinsteht?                 → `hinweise` je Anzeige
 *
 * Das erste ist ein Hindernis, das zweite ein Rat. Beides in einen Topf zu
 * werfen wäre der bequeme Fehler: Dann steht „3 Probleme" da, wo zwei davon
 * Geschmacksfragen sind — und beim dritten Mal liest es niemand mehr.
 *
 * Ohne Datenbank und ohne Netz, damit es prüfbar bleibt.
 */

import { verguetungText } from './recruiting'
import type { FeedStelle, FeedBetrieb } from './stellenfeed'

/** Ein Hindernis: Solange es besteht, antwortet der Feed mit 404. */
export interface Hindernis {
  was: string
  abhilfe: string
}

/** Ein Rat zu einer einzelnen Anzeige. Sie geht auch ohne ihn hinaus. */
export interface Anzeigenhinweis {
  stelleId: string
  titel: string
  hinweis: string
}

export interface Feedbefund {
  /** Kann der Feed abgerufen werden? */
  bereit: boolean
  /** Was dem im Weg steht — leer, wenn nichts. */
  hindernisse: Hindernis[]
  /** Wie viele Anzeigen hinausgehen. */
  anzahl: number
  /** Ratschläge je Anzeige. */
  hinweise: Anzeigenhinweis[]
}

/**
 * Wie kurz eine Beschreibung sein darf, bevor es auffällt.
 *
 * 200 Zeichen sind ungefähr drei Sätze. Darunter liest sich eine Anzeige
 * wie ein Platzhalter, und mehrere Börsen lehnen sie ab. Die Zahl ist
 * gegriffen und als solche benannt — sie stammt aus keiner Spezifikation,
 * weil es für die drei Börsen aus §292 keine lesbare gibt.
 */
export const KURZE_BESCHREIBUNG = 200

/**
 * Ab wann ein Titel in der Trefferliste abgeschnitten wird.
 *
 * Auch das eine Erfahrungszahl, keine Vorschrift. Sie steht hier, damit
 * jemand sie ändern kann, statt sie in einer Bedingung zu suchen.
 */
export const LANGER_TITEL = 80

/** Was dem Abruf des Feeds im Weg steht. */
export function hindernisse(stand: {
  slug: string | null | undefined
  aktiv: boolean
  impressum: string | null | undefined
  veroeffentlichte: number
}): Hindernis[] {
  const liste: Hindernis[] = []
  if (!stand.slug?.trim()) {
    liste.push({
      was: 'Die Karriereseite hat noch keine Adresse.',
      abhilfe: 'Oben unter „Adresse der Seite" eine vergeben und speichern.',
    })
  }
  if (!stand.impressum?.trim()) {
    liste.push({
      was: 'Es fehlt das Impressum.',
      abhilfe: 'Ohne Impressum darf die Seite nach §5 DDG nicht online — '
        + 'und ohne Seite gibt es keinen Feed.',
    })
  }
  if (!stand.aktiv) {
    liste.push({
      was: 'Die Karriereseite ist ausgeschaltet.',
      abhilfe: 'Unten einschalten. Solange sie aus ist, antwortet der Feed '
        + 'mit „nicht gefunden" — genauso wie eine Adresse, die es nicht gibt.',
    })
  }
  if (stand.veroeffentlichte < 1) {
    liste.push({
      was: 'Keine einzige Anzeige steht auf „veröffentlicht".',
      abhilfe: 'Der Feed wäre gültig, aber leer. Eine Börse, die einen leeren '
        + 'Feed bekommt, meldet sich nicht — sie wartet.',
    })
  }
  return liste
}

/**
 * Was an einer einzelnen Anzeige fehlt.
 *
 * Alles hier ist ein RAT und kein Hindernis: Die Anzeige geht auch so
 * hinaus. Der Unterschied steht ausdrücklich in jedem Satz, damit niemand
 * glaubt, der Feed sei kaputt.
 */
export function anzeigenhinweise(s: FeedStelle, betrieb: FeedBetrieb): string[] {
  const raus: string[] = []

  if (!verguetungText(s)) {
    raus.push('Kein Gehalt angegeben. Das ist freiwillig — aber eine Anzeige '
      + 'ohne Zahl wird deutlich seltener angeklickt.')
  }
  const text = (s.beschreibung ?? '').trim()
  if (text.length < KURZE_BESCHREIBUNG) {
    raus.push(`Die Beschreibung ist mit ${text.length} Zeichen sehr kurz. `
      + 'Mehrere Börsen lehnen Anzeigen unter etwa drei Sätzen ab.')
  }
  if (s.aufgaben.length === 0 && s.profil.length === 0) {
    raus.push('Weder Aufgaben noch Anforderungen sind eingetragen. Im Feed '
      + 'steht dann nur der Fließtext.')
  }
  if (!(s.ort ?? betrieb.ort)) {
    raus.push('Kein Ort — weder an der Anzeige noch am Betrieb. Börsen '
      + 'ordnen danach der Umkreissuche zu; ohne Ort findet sie niemand.')
  }
  if (!(s.plz ?? betrieb.plz)) {
    raus.push('Keine Postleitzahl. Die Umkreissuche der Börsen rechnet damit.')
  }
  if (s.titel.length > LANGER_TITEL) {
    raus.push(`Der Titel ist ${s.titel.length} Zeichen lang und wird in `
      + 'Trefferlisten abgeschnitten.')
  }
  return raus
}

/** Der ganze Befund. */
export function feedBefund(
  stand: {
    slug: string | null | undefined
    aktiv: boolean
    impressum: string | null | undefined
  },
  stellen: FeedStelle[],
  betrieb: FeedBetrieb,
): Feedbefund {
  const h = hindernisse({ ...stand, veroeffentlichte: stellen.length })
  const hinweise: Anzeigenhinweis[] = stellen.flatMap(s =>
    anzeigenhinweise(s, betrieb).map(hinweis => ({
      stelleId: s.id, titel: s.titel, hinweis,
    })))
  return {
    /*
     * „Bereit" heißt: Die Börse bekommt etwas. Nicht: Es ist perfekt. Diese
     * Trennung ist der Zweck der ganzen Datei — eine Anzeige ohne Gehalt
     * darf hinausgehen, eine fehlende Adresse nicht.
     */
    bereit: h.length === 0,
    hindernisse: h,
    anzahl: stellen.length,
    hinweise,
  }
}

/**
 * Der Text, den man der Börse schickt.
 *
 * Er steht hier und nicht in der Oberfläche, weil er die Adresse des Feeds
 * enthält und damit genau das ist, was schiefgehen kann: ein Link, der auf
 * `localhost` zeigt, oder einer ohne `https`. Beides fällt in einer Prüfung
 * auf und in einem Textfeld nicht.
 */
export function anschreiben(betrieb: string, feedUrl: string, anzahl: number): string {
  return `Guten Tag,

wir möchten unsere Stellenanzeigen über Ihren Dienst ausspielen und haben
dafür einen Feed vorbereitet.

Betrieb:        ${betrieb}
Feed-Adresse:   ${feedUrl}
Format:         XML (Indeed-Schema, <source><job>…)
Aktuell enthalten: ${anzahl} ${anzahl === 1 ? 'Anzeige' : 'Anzeigen'}

Der Feed ist öffentlich abrufbar und wird bei jedem Abruf neu erzeugt; er
gibt immer den aktuellen Stand wieder. Geschlossene Anzeigen verschwinden
daraus, neue erscheinen ohne weiteres Zutun.

Je Anzeige enthalten sind: Titel, Veröffentlichungsdatum, unsere
Referenznummer, Link zur Anzeige, Betrieb, Straße, Ort, PLZ, Land,
Beschäftigungsart (deutsch und als schema.org-Wert), Gehalt, Wochenstunden,
Vertragsart, Eintrittstermin und der Anzeigentext.

Bitte prüfen Sie den Feed und sagen Sie uns, ob Ihr System weitere Felder
benötigt oder eine andere Form erwartet — wir passen das gern an.

Eine Bitte noch: Falls Ihr System eine externe Bestellnummer je Anzeige
führt, übernehmen Sie dort bitte den Inhalt von <referencenumber>. Dann
können wir Ihre Tracking-Daten automatisch der richtigen Stelle zuordnen.

Mit freundlichen Grüßen
`
}
