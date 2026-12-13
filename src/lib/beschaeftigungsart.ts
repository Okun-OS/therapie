/**
 * §121 Minijob, kurzfristige Beschäftigung und Übergangsbereich.
 *
 * In Kita und Reha sind geringfügig Beschäftigte der Normalfall, nicht die
 * Ausnahme. Bisher hat das Programm bei kleinen Beträgen nur gewarnt und
 * ansonsten wie bei einem regulären Arbeitsverhältnis gerechnet — also falsch,
 * und zwar in beide Richtungen: dem Minijobber wurden Beiträge abgezogen, die
 * er nicht schuldet, und der Arbeitgeber zahlte nicht die Pauschalen, die er
 * schuldet.
 *
 * Drei Arten, drei völlig verschiedene Rechnungen:
 *
 *   MINIJOB (§8 Abs.1 Nr.1 SGB IV) — bis zur Geringfügigkeitsgrenze.
 *   Der Arbeitgeber zahlt Pauschalen (15 % Rente, 13 % Kranken), der
 *   Arbeitnehmer nur seinen Rentenanteil von 3,6 % — und auch den nur, wenn er
 *   sich nicht davon befreien lässt. Keine Kranken-, Pflege- oder
 *   Arbeitslosenversicherung für ihn.
 *
 *   KURZFRISTIG (§8 Abs.1 Nr.2 SGB IV) — höchstens drei Monate oder 70
 *   Arbeitstage im Kalenderjahr. Völlig beitragsfrei, unabhängig vom Verdienst.
 *
 *   ÜBERGANGSBEREICH (§20 Abs.2a SGB IV) — von der Geringfügigkeitsgrenze bis
 *   2.000 €. Keine Wahl, sondern Gesetz: wer da hineinfällt, wird so gerechnet.
 *   Der Arbeitnehmeranteil steigt von null an der unteren Grenze langsam auf
 *   den vollen Satz an der oberen; die Differenz trägt der Arbeitgeber.
 *
 * Die Geringfügigkeitsgrenze steht bewusst nicht als Zahl im Code: sie folgt
 * seit 2022 dem Mindestlohn und wird in `lohnjahre.ts` aus ihm gerechnet.
 */

import {
  lohnjahrOderFehler, geringfuegigkeitsgrenze, uebergangsbereichFaktor,
  type Lohnjahr,
} from './lohnjahre'
import { pflegesaetze } from './lohnsteuer-pap'
import { kaufmaennisch } from './runden'
import { uebergangJeZurHaelfte, uebergangKrankenbeitrag, uebergangPflegebeitrag } from './beitragsrechnung'

export type Beschaeftigungsart = 'regulaer' | 'minijob' | 'kurzfristig' | 'uebergangsbereich'

export const BESCHAEFTIGUNGSARTEN: { wert: Beschaeftigungsart; label: string }[] = [
  { wert: 'regulaer', label: 'Reguläre Beschäftigung' },
  { wert: 'minijob', label: 'Minijob (geringfügig entlohnt)' },
  { wert: 'kurzfristig', label: 'Kurzfristige Beschäftigung' },
]

// §249b SGB V und §172 Abs.3 SGB VI — die Pauschalen des Arbeitgebers
const MINIJOB_PAUSCHAL_KV = 0.13
const MINIJOB_PAUSCHAL_RV = 0.15
/** §40a Abs.2 EStG — einheitliche Pauschsteuer inklusive Soli und Kirchensteuer */
const MINIJOB_PAUSCHSTEUER = 0.02

/**
 * Welche Art gilt tatsächlich?
 *
 * Vereinbart wird eine Art, aber das Gesetz entscheidet: wer als „regulär"
 * geführt wird und im Übergangsbereich verdient, wird nach dessen Regeln
 * gerechnet — das ist keine Wahl. Und wer als Minijobber geführt wird, aber
 * über der Grenze liegt, ist keiner mehr.
 */
export function artBestimmen(
  vereinbart: string | null | undefined,
  monatsEntgelt: number,
  jahr: Lohnjahr,
): { art: Beschaeftigungsart; hinweis?: string } {
  const grenze = geringfuegigkeitsgrenze(jahr)

  if (vereinbart === 'kurzfristig') return { art: 'kurzfristig' }

  if (vereinbart === 'minijob') {
    if (monatsEntgelt > grenze) {
      // Ein gelegentliches Überschreiten ist erlaubt (bis zu zwei Monate im
      // Jahr), ein dauerhaftes nicht. Das kann nur ein Mensch entscheiden.
      return {
        art: monatsEntgelt > jahr.uebergangsbereichObergrenze ? 'regulaer' : 'uebergangsbereich',
        hinweis: `Das Entgelt liegt mit ${euro(monatsEntgelt)} € über der `
          + `Geringfügigkeitsgrenze von ${grenze} €. Gerechnet wurde daher nicht als `
          + `Minijob. Ein gelegentliches Überschreiten ist zulässig (§8 Abs.1b SGB IV) — `
          + `bei dauerhaftem Überschreiten endet der Minijob und muss umgemeldet werden.`,
      }
    }
    return { art: 'minijob' }
  }

  // Regulär vereinbart: der Übergangsbereich greift von selbst
  if (monatsEntgelt > grenze && monatsEntgelt <= jahr.uebergangsbereichObergrenze) {
    return {
      art: 'uebergangsbereich',
      hinweis: `Das Entgelt liegt im Übergangsbereich (${grenze} € bis `
        + `${jahr.uebergangsbereichObergrenze.toLocaleString('de-DE')} €). Der Arbeitnehmeranteil ist deshalb `
        + `vermindert (§20 Abs.2a SGB IV).`,
    }
  }
  if (monatsEntgelt > 0 && monatsEntgelt <= grenze) {
    return {
      art: 'regulaer',
      hinweis: `Das Entgelt liegt mit ${euro(monatsEntgelt)} € unter der `
        + `Geringfügigkeitsgrenze von ${grenze} €, ist aber als reguläre `
        + `Beschäftigung geführt. Bitte prüfen, ob ein Minijob vorliegt.`,
    }
  }
  return { art: 'regulaer' }
}

export interface BeitragsEingabe {
  jahr: number
  /**
   * Das beitragspflichtige Entgelt des MONATS — laufendes Entgelt und, wenn es eine gibt, die beitragspflichtige
   * Einmalzahlung zusammen (§335). Für die Sonderformen gibt es im Monat EINE Rechnung, nicht eine für den Lohn
   * und daneben eine zweite für das Weihnachtsgeld.
   */
  entgelt: number
  art: Beschaeftigungsart
  versicherung: 'GKV' | 'PKV'
  zusatzbeitragProzent?: number
  bundesland?: string
  hatKinder?: boolean
  kinderUnter25?: number
  rvExempt?: boolean
  /** Minijob: Befreiung von der Rentenversicherungspflicht auf Antrag */
  rvBefreiung?: boolean
  /**
   * Minijob: Hat der Arbeitgeber die einheitliche Pauschsteuer von 2 % gewählt (§40a Abs. 2 EStG)? Nur dann fällt
   * sie an. Ohne sie wird nach den Steuermerkmalen besteuert, und der Lohn gehört in die Bescheinigung.
   */
  pauschalsteuer?: boolean | null
}

export interface BeitragsErgebnis {
  rvAN: number; kvAN: number; pvAN: number; avAN: number
  rvAG: number; kvAG: number; pvAG: number; avAG: number
  svAN: number
  svAG: number
  /** §40a EStG — die Pauschsteuer trägt der Arbeitgeber, nicht der Arbeitnehmer */
  pauschsteuerAG: number
  /** Die Bemessungsgrundlage, auf der gerechnet wurde — für den Nachweis */
  bemessung: number
  hinweise: string[]
}

// §332 Die EINE Rundung (`runden.ts`) — `Math.round(n * 100) / 100` rundet am halben Cent die Binärzahl, nicht den Betrag.
const rund = (n: number) => kaufmaennisch(n)

/**
 * Ein Betrag, wie er in einem Hinweis steht: 1.083,25. (§335 Die Hinweise dieser Datei schrieben `toFixed(2)` —
 * „Beiträge auf 1083.25 € statt auf 1200.00 €". Seit §338 stehen sie auf dem Bildschirm; dort fiel es auf.)
 */
const euro = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/**
 * Die beitragspflichtige Einnahme im Übergangsbereich (§20 Abs.2a SGB IV).
 *
 * Sie ist nicht das Entgelt, sondern ein kleinerer, gestaffelter Betrag: an der
 * unteren Grenze rund zwei Drittel, an der oberen das volle Entgelt. Auf ihr
 * wird der GESAMTbeitrag gebildet.
 */
export function uebergangsbereichBemessung(entgelt: number, jahr: Lohnjahr): number {
  const G = geringfuegigkeitsgrenze(jahr)
  const OG = jahr.uebergangsbereichObergrenze
  const F = uebergangsbereichFaktor(jahr)
  if (entgelt <= G) return entgelt
  if (entgelt > OG) return entgelt
  const faktorOben = OG / (OG - G)
  return rund(F * G + (faktorOben - (G / (OG - G)) * F) * (entgelt - G))
}

/**
 * Die Bemessung für den Arbeitnehmeranteil im Übergangsbereich.
 *
 * Eine zweite, andere Größe: an der unteren Grenze null, an der oberen das
 * volle Entgelt. Daraus folgt, dass der Arbeitnehmer an der Untergrenze gar
 * nichts zahlt — der Arbeitgeber trägt dort den ganzen Beitrag.
 */
export function uebergangsbereichBemessungAN(entgelt: number, jahr: Lohnjahr): number {
  const G = geringfuegigkeitsgrenze(jahr)
  const OG = jahr.uebergangsbereichObergrenze
  if (entgelt <= G) return 0
  if (entgelt > OG) return entgelt
  return rund((OG / (OG - G)) * (entgelt - G))
}

/**
 * Beiträge nach Beschäftigungsart.
 *
 * Für `regulaer` liefert diese Funktion bewusst nichts — der Regelfall bleibt
 * im Rechenkern, wo auch die Beitragsbemessungsgrenzen greifen. Hier stehen nur
 * die Sonderformen.
 */
export function beitraegeNachArt(e: BeitragsEingabe): BeitragsErgebnis | null {
  const jahr = lohnjahrOderFehler(e.jahr)
  const hinweise: string[] = []
  const leer = {
    rvAN: 0, kvAN: 0, pvAN: 0, avAN: 0,
    rvAG: 0, kvAG: 0, pvAG: 0, avAG: 0,
    svAN: 0, svAG: 0, pauschsteuerAG: 0,
  }

  if (e.art === 'regulaer') return null

  // ── Kurzfristige Beschäftigung ───────────────────────────────────────────
  if (e.art === 'kurzfristig') {
    hinweise.push(
      'Kurzfristige Beschäftigung: beitragsfrei in allen Zweigen. Die Zeitgrenze '
      + '(drei Monate oder 70 Arbeitstage im Kalenderjahr) muss überwacht werden — '
      + 'bei Überschreiten wird die Beschäftigung rückwirkend beitragspflichtig.',
    )
    return { ...leer, bemessung: 0, hinweise }
  }

  // ── Minijob ──────────────────────────────────────────────────────────────
  if (e.art === 'minijob') {
    // Der Arbeitgeber zahlt Pauschalen, der Arbeitnehmer nur seinen Rentenanteil.
    const rvAG = rund(e.entgelt * MINIJOB_PAUSCHAL_RV)
    // Die Krankenversicherungspauschale fällt nur an, wenn der Minijobber
    // gesetzlich versichert ist — privat Versicherte lösen sie nicht aus.
    const kvAG = e.versicherung === 'GKV' ? rund(e.entgelt * MINIJOB_PAUSCHAL_KV) : 0
    if (e.versicherung !== 'GKV') {
      hinweise.push(
        'Privat versicherter Minijobber: Die Krankenversicherungspauschale von 13 % '
        + 'fällt nicht an.',
      )
    }

    // §172 Abs.3 SGB VI: der Arbeitnehmer stockt auf den vollen Rentenbeitrag auf
    const eigenanteilSatz = Math.max(0, jahr.rvSatz - MINIJOB_PAUSCHAL_RV)
    const rvAN = (e.rvBefreiung || e.rvExempt) ? 0 : rund(e.entgelt * eigenanteilSatz)
    if (e.rvBefreiung) {
      hinweise.push(
        'Von der Rentenversicherungspflicht befreit — der Arbeitnehmer erwirbt '
        + 'dadurch keine vollen Rentenanwartschaften.',
      )
    }

    return {
      ...leer,
      rvAN, rvAG, kvAG,
      svAN: rvAN,
      svAG: rund(rvAG + kvAG),
      /*
       * §40a Abs. 2 EStG — trägt der Arbeitgeber zusätzlich, WENN er die Pauschsteuer gewählt hat.
       *
       * §335 Hier stand `rund(e.entgelt * MINIJOB_PAUSCHSTEUER)` ohne Bedingung. Die Stammdaten haben dafür einen
       * Haken, und der ist anfangs NICHT gesetzt. Ohne ihn wurde nach den Steuermerkmalen besteuert (in
       * Steuerklasse 6 mit einbehaltener Lohnsteuer) — und trotzdem standen 2 % Pauschsteuer bei den Kosten des
       * Arbeitgebers, der Beleg sagte dem Beschäftigten „dieser Verdienst gehört nicht in Ihre Steuererklärung",
       * und der Jahresabschluss ließ den Monat aus der Lohnsteuerbescheinigung, weil er an diesem Betrag erkennt,
       * was pauschal versteuert ist. Gemessen am 09.12.2026: 550 € Minijob, Steuerklasse 6, ohne Haken —
       * 61,91 € Lohnsteuer einbehalten UND 11,00 € Pauschsteuer gebucht.
       */
      pauschsteuerAG: e.pauschalsteuer === true ? rund(e.entgelt * MINIJOB_PAUSCHSTEUER) : 0,
      bemessung: e.entgelt,
      hinweise,
    }
  }

  // ── Übergangsbereich ─────────────────────────────────────────────────────
  const gesamtBemessung = uebergangsbereichBemessung(e.entgelt, jahr)
  const anBemessung = uebergangsbereichBemessungAN(e.entgelt, jahr)

  /*
   * §332 Je Zweig nach §2 Abs. 2 der Beitragsverfahrensverordnung (`beitragsrechnung.ts`).
   *
   * WAS HIER STAND, UND WAS DARAN FALSCH WAR
   *   const pvAN = rund(anBemessung * pvAnSatz)      // pvAnSatz: halber Satz PLUS Zuschlag MINUS Abschläge
   *   const pvGesamt = rund(gesamtBemessung * pvGesamtSatz)
   *   const pvAG = rund(pvGesamt - pvAN)
   *
   * 1. Der ARBEITGEBER trug den Abschlag. Sein Anteil ist „Gesamtbeitrag minus Arbeitnehmeranteil" — gemeint ist
   *    der RECHNERISCHE Anteil des Arbeitnehmers, vor dem Abschlag. Hier war er schon gekürzt, also blieb für den
   *    Arbeitgeber mehr. Im amtlichen Beispiel (950,00 € Entgelt, zwei Kinder unter 25): 20,01 € statt 18,56 €.
   * 2. Beim Kinderlosen war es umgekehrt: Der Zuschlag stand im Anteil des Arbeitnehmers und minderte den des
   *    Arbeitgebers — und er wurde auf die KLEINE Einnahme des Arbeitnehmers gerechnet statt auf die
   *    beitragspflichtige. Bei 604 € Entgelt 0,01 € statt 2,40 €; der Gesamtbeitrag war um den Zuschlag zu klein.
   * 3. Der Gesamtbeitrag jedes Zweigs wurde mit dem VOLLEN Satz einmal gerundet. Die Verordnung rundet den halben
   *    und verdoppelt — das Ergebnis ist immer eine gerade Zahl Cent, das alte nicht.
   * 4. Der Zusatzbeitrag der Kasse stand mit dem allgemeinen Beitrag in EINEM Satz. Er ist ein eigener Beitrag.
   *
   * Dass es nicht auffiel: Die Tests dazu prüften Eigenschaften (der Arbeitgeber trägt an der Untergrenze alles,
   * es steigt durchgehend an) — die stimmen auch mit falschen Beträgen. Jetzt stehen die veröffentlichten
   * Beispiele als Tests da (`beitragsrechnung.test.ts`).
   */
  const zusatz = (e.zusatzbeitragProzent ?? jahr.kvZusatzSatzDurchschnitt * 100) / 100
  const pflege = pflegesaetze(jahr, { hatKinder: e.hatKinder, kinderUnter25: e.kinderUnter25, bundesland: e.bundesland })
  const gkv = e.versicherung === 'GKV'
  const KEIN = { an: 0, ag: 0 }

  const rv = e.rvExempt ? KEIN : uebergangJeZurHaelfte(gesamtBemessung, anBemessung, jahr.rvSatz)
  const av = uebergangJeZurHaelfte(gesamtBemessung, anBemessung, jahr.avSatz)
  const kv = gkv ? uebergangKrankenbeitrag(gesamtBemessung, anBemessung, jahr.kvBasisSatz, zusatz) : KEIN
  const pv = gkv
    ? uebergangPflegebeitrag(gesamtBemessung, anBemessung, {
        satz: pflege.gesamt,
        // Sachsen: Der Arbeitnehmer trägt mehr als die Hälfte. So gerechnet wie bisher; für den Übergangsbereich
        // in Sachsen an keiner Quelle geprüft (`STAND.md`).
        anSatz: pflege.sachsen ? pflege.an : undefined,
        zuschlag: pflege.zuschlag, abschlag: pflege.abschlag,
      })
    : KEIN
  const rvAN = rv.an, avAN = av.an, kvAN = kv.an, pvAN = pv.an
  const rvAG = rv.ag, avAG = av.ag, kvAG = kv.ag, pvAG = pv.ag

  hinweise.push(
    `Übergangsbereich: Beiträge auf ${euro(gesamtBemessung)} € statt auf `
    + `${euro(e.entgelt)} €; der Arbeitnehmeranteil bemisst sich nach `
    + `${euro(anBemessung)} €.`,
  )

  return {
    rvAN, kvAN, pvAN, avAN,
    rvAG, kvAG, pvAG, avAG,
    svAN: rund(rvAN + kvAN + pvAN + avAN),
    svAG: rund(rvAG + kvAG + pvAG + avAG),
    pauschsteuerAG: 0,
    bemessung: gesamtBemessung,
    hinweise,
  }
}

/**
 * §335 Was zu einer Einmalzahlung in einer Sonderform zu SAGEN ist.
 *
 * Gerechnet wird sie mit dem laufenden Entgelt zusammen (`payroll-engine.ts`). Ob die Beschäftigung durch sie eine
 * andere wird, entscheidet das Programm NICHT: Das hängt daran, ob die Zahlung „mit hinreichender Sicherheit
 * mindestens einmal jährlich zu erwarten ist" (Gemeinsames Rundschreiben vom 20.12.2022, Ziffer 4.2.1.2) — dann
 * zählt sie zum regelmäßigen Entgelt, und das weiß nur, wer sie zahlt. Das Programm rechnet vor, was es ausmachen
 * würde, und sagt dazu, womit es gerechnet hat.
 *
 * Die Zahlen dahinter: Minijob-Zentrale, „Weihnachtsgeld im Minijob" (600 € im Monat + 600 € zugesichertes
 * Weihnachtsgeld = 650 € im Schnitt — „von Beginn an kein Minijob"; unvorhersehbar ist es unschädlich in bis zu
 * zwei Monaten eines Zeitjahres, wenn der Monat das Doppelte der Grenze nicht übersteigt); TK-Beratungsblatt zum
 * Übergangsbereich, Beispiel 1 (1.900 € + 2.200 € Weihnachtsgeld = 2.083,33 € — kein Übergangsbereich).
 */
export function einmalzahlungInSonderform(e: {
  art: Beschaeftigungsart
  jahr: Lohnjahr
  /** Laufendes beitragspflichtiges Entgelt des Monats */
  laufend: number
  /** Beitragspflichtige Einmalzahlung des Monats */
  einmal: number
  /** Beitragsfreier Teil der Einmalzahlungen des Monats (eine echte Abfindung) */
  beitragsfrei: number
  /** Das regelmäßige Monatsentgelt, nach dem die Art bestimmt wurde */
  regelmaessig: number
  /** Übergangsbereich: Die Einmalzahlung hebt den Monat über die Obergrenze */
  ueberDerObergrenze: boolean
  pauschalsteuer: boolean
}): string[] {
  const hinweise: string[] = []
  if (e.art === 'regulaer') return hinweise
  const G = geringfuegigkeitsgrenze(e.jahr)
  const OG = e.jahr.uebergangsbereichObergrenze

  if (e.art === 'minijob' && e.pauschalsteuer && e.beitragsfrei > 0) {
    hinweise.push(
      `Beitragsfreie Einmalzahlung im Minijob (${euro(e.beitragsfrei)} €): Die Pauschsteuer von 2 % gilt für das `
      + 'Arbeitsentgelt der geringfügigen Beschäftigung. Ob sie eine Zahlung abdeckt, die kein Arbeitsentgelt im '
      + 'Sinne der Sozialversicherung ist (eine echte Abfindung), ist hier NICHT entschieden — auf diese Zahlung '
      + 'wurde keine Steuer gerechnet. Bitte mit dem Steuerberater klären.')
  }
  if (e.einmal <= 0 || e.art === 'kurzfristig') return hinweise

  const zusammen = rund(e.laufend + e.einmal)
  // Was die Zahlung ausmacht, WENN sie jedes Jahr zu erwarten ist: (12 × regelmäßiges Entgelt + sie) ÷ 12.
  const schnitt = rund((12 * e.regelmaessig + e.einmal) / 12)
  const rechnung = `(12 × ${euro(e.regelmaessig)} € + ${euro(e.einmal)} €) ÷ 12 = ${euro(schnitt)} €`

  if (e.art === 'minijob') {
    hinweise.push(
      `Einmalzahlung im Minijob: Laufendes Entgelt und Einmalzahlung sind zusammen als Minijob verbeitragt `
      + `(${euro(zusammen)} €) — die Pauschalen des Arbeitgebers und der Eigenanteil zur Rente aus dem ganzen `
      + 'Betrag, keine Beiträge zur Kranken-, Pflege- und Arbeitslosenversicherung für den Arbeitnehmer.')
    if (schnitt > G) {
      hinweise.push(
        `Ist diese Einmalzahlung jedes Jahr zu erwarten (zugesichert oder üblich), zählt sie zum regelmäßigen `
        + `Verdienst: ${rechnung} — ÜBER der Geringfügigkeitsgrenze von ${G} €. Dann ist die Beschäftigung von `
        + 'Beginn an KEIN Minijob. War die Zahlung nicht vorhersehbar, bleibt es beim Minijob, solange der Monat '
        + `${euro(2 * G)} € nicht übersteigt und das in höchstens zwei Monaten eines Zeitjahres vorkommt. Das `
        + 'entscheidet ein Mensch — gerechnet wurde als Minijob.')
    } else if (zusammen > G) {
      hinweise.push(
        `Mit der Einmalzahlung liegt dieser Monat über der Geringfügigkeitsgrenze von ${G} €. Als regelmäßiger `
        + `Verdienst gerechnet bleibt es darunter: ${rechnung}. Weitere Einmalzahlungen desselben Jahres zählen `
        + 'dabei mit — sie kennt diese Rechnung nicht.')
    }
    return hinweise
  }

  // Übergangsbereich
  if (e.ueberDerObergrenze) {
    hinweise.push(
      `Einmalzahlung im Übergangsbereich: Mit ihr liegt das Entgelt dieses Monats bei ${euro(zusammen)} € — über `
      + `${euro(OG)} €. Für diesen Monat gelten die allgemeinen Regeln: Beiträge aus dem tatsächlichen Entgelt, `
      + 'ohne die Ermäßigung des Übergangsbereichs.')
  } else {
    hinweise.push(
      `Einmalzahlung im Übergangsbereich: Die Formel ist auf laufendes Entgelt und Einmalzahlung zusammen `
      + `angewandt (${euro(zusammen)} €).`)
  }
  if (schnitt > OG) {
    hinweise.push(
      `Ist diese Einmalzahlung jedes Jahr zu erwarten, zählt sie zum regelmäßigen Entgelt: ${rechnung} — über `
      + `${euro(OG)} €. Dann liegt die Beschäftigung in KEINEM Monat im Übergangsbereich. Das entscheidet ein `
      + 'Mensch — gerechnet wurde nach dem Monatsentgelt.')
  }
  return hinweise
}

/**
 * Wird für diese Beschäftigungsart Lohnsteuer nach ELStAM erhoben?
 *
 * Beim Minijob mit Pauschsteuer nicht: die 2 % des Arbeitgebers gelten alles ab,
 * einschließlich Soli und Kirchensteuer. Der Verdienst taucht dann in der
 * Steuererklärung des Arbeitnehmers gar nicht auf.
 */
export function individuellBesteuert(
  art: Beschaeftigungsart,
  pauschalsteuer: boolean | null | undefined,
): boolean {
  if (art === 'minijob' && pauschalsteuer) return false
  return true
}
