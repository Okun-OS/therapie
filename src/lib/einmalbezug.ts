/**
 * §120 Einmalzahlungen in der Sozialversicherung.
 *
 * Weihnachtsgeld, Urlaubsgeld und Prämien werden anders verbeitragt als
 * laufender Lohn. Der Unterschied ist keine Feinheit, sondern der Kern:
 *
 *   Beim laufenden Lohn gilt die MONATLICHE Beitragsbemessungsgrenze. Wer über
 *   ihr liegt, zahlt nur bis zu ihr — jeden Monat neu.
 *
 *   Bei einer Einmalzahlung gilt die ANTEILIGE JAHRESGRENZE: die monatliche
 *   Grenze mal der Zahl der SV-Tage des Jahres bis einschließlich des
 *   Auszahlungsmonats, abzüglich des schon verbeitragten Entgelts. Wer im Jahr
 *   noch Luft unter der Jahresgrenze hat, zahlt auf die Einmalzahlung Beiträge,
 *   auch wenn er im Auszahlungsmonat längst über der Monatsgrenze liegt.
 *
 * Wer das mit der Monatsgrenze rechnet, verbeitragt bei Gutverdienern deutlich
 * zu wenig — und das fällt erst bei der Betriebsprüfung auf, Jahre später.
 *
 * Was hier bewusst NICHT gerechnet wird, sondern gemeldet: die Märzklausel
 * (§23a Abs.4 SGB IV). Sie ordnet eine Einmalzahlung aus Januar bis März dem
 * Vorjahr zu, wenn die Jahresgrenze des Vorjahres noch nicht ausgeschöpft war.
 * Das braucht die vollständigen Vorjahresdaten; solange die nicht sicher
 * vorliegen, wird gewarnt statt geraten.
 */

import { lohnjahrOderFehler } from './lohnjahre'
import { pflegesaetze } from './lohnsteuer-pap'
import { kaufmaennisch } from './runden'
import { jeZurHaelfte, krankenbeitrag, pflegebeitrag } from './beitragsrechnung'

const KEIN = { an: 0, ag: 0 }

export interface EinmalbezugEingabe {
  jahr: number
  /** Auszahlungsmonat, 1–12 */
  monat: number
  /** Summe der Einmalzahlungen dieses Monats, die beitragspflichtig sind */
  betrag: number
  /**
   * Bereits beitragspflichtiges Entgelt dieses Jahres bis einschließlich des
   * Vormonats — laufender Lohn und frühere Einmalzahlungen zusammen.
   */
  bisherBeitragspflichtig: number
  /** Beitragspflichtiges Entgelt des laufenden Monats (ohne die Einmalzahlung) */
  laufendesEntgelt: number
  /** Erster Monat der Beschäftigung im Jahr, 1–12 — für die anteilige Grenze */
  eintrittsMonat?: number
  versicherung: 'GKV' | 'PKV'
  zusatzbeitragProzent?: number
  bundesland?: string
  hatKinder?: boolean
  kinderUnter25?: number
  /** §332 Kinderfreibeträge laut ELStAM — wie in der laufenden Abrechnung der Hinweis auf Kinder, wenn nichts anderes gesagt ist */
  kinderfreibetraege?: number
  rvExempt?: boolean
}

export interface EinmalbezugErgebnis {
  /** Der Teil der Einmalzahlung, auf den Beiträge erhoben werden */
  beitragspflichtig: number
  /** §332 … davon unter der Grenze der Renten- und Arbeitslosenversicherung */
  pflichtigRv: number
  /** §332 … und unter der Grenze der Kranken- und Pflegeversicherung (0 bei privat Versicherten) */
  pflichtigKv: number
  rvAN: number; kvAN: number; pvAN: number; avAN: number
  rvAG: number; kvAG: number; pvAG: number; avAG: number
  svAN: number
  svAG: number
  warnungen: string[]
}

/**
 * Die anteilige Jahres-Beitragsbemessungsgrenze.
 *
 * Gerechnet in vollen Monaten ab Beschäftigungsbeginn bis einschließlich des
 * Auszahlungsmonats. Die Vorschrift rechnet in SV-Tagen zu 30 je Monat — bei
 * vollen Monaten ist das dasselbe Ergebnis und deutlich verständlicher.
 */
export function anteiligeJahresgrenze(
  monatsgrenze: number,
  auszahlungsMonat: number,
  eintrittsMonat = 1,
): number {
  const monate = Math.max(0, auszahlungsMonat - Math.max(1, eintrittsMonat) + 1)
  return kaufmaennisch(monatsgrenze * monate)
}

// §332 Die EINE Rundung (`runden.ts`) — `Math.round(n * 100) / 100` rundet am halben Cent die Binärzahl, nicht den Betrag.
const rund = (n: number) => kaufmaennisch(n)

export function einmalbezugBeitraege(e: EinmalbezugEingabe): EinmalbezugErgebnis {
  const jahr = lohnjahrOderFehler(e.jahr)
  const warnungen: string[] = []

  if (e.betrag <= 0) {
    return {
      beitragspflichtig: 0, pflichtigRv: 0, pflichtigKv: 0,
      rvAN: 0, kvAN: 0, pvAN: 0, avAN: 0,
      rvAG: 0, kvAG: 0, pvAG: 0, avAG: 0,
      svAN: 0, svAG: 0, warnungen,
    }
  }

  // §23a Abs.4 SGB IV — die Märzklausel wird nicht geraten, sondern gemeldet.
  if (e.monat <= 3) {
    warnungen.push(
      'Einmalzahlung im ersten Quartal: Die Märzklausel (§23a Abs.4 SGB IV) kann '
      + 'sie dem Vorjahr zuordnen, wenn dessen Beitragsbemessungsgrenze noch nicht '
      + 'ausgeschöpft war. Das wird hier NICHT geprüft — bitte mit dem '
      + 'Steuerberater klären.',
    )
  }

  const schonVerbeitragt = Math.max(0, e.bisherBeitragspflichtig) + Math.max(0, e.laufendesEntgelt)

  // Renten- und Arbeitslosenversicherung teilen sich eine Grenze,
  // Kranken- und Pflegeversicherung eine andere. Beide werden getrennt gerechnet.
  const grenzeRv = anteiligeJahresgrenze(jahr.bbgRvAvMonat, e.monat, e.eintrittsMonat)
  const grenzeKv = anteiligeJahresgrenze(jahr.bbgKvPvMonat, e.monat, e.eintrittsMonat)

  const raumRv = Math.max(0, grenzeRv - schonVerbeitragt)
  const raumKv = Math.max(0, grenzeKv - schonVerbeitragt)

  const pflichtigRv = Math.min(e.betrag, raumRv)
  const pflichtigKv = Math.min(e.betrag, raumKv)

  if (pflichtigRv < e.betrag || pflichtigKv < e.betrag) {
    warnungen.push(
      'Die Einmalzahlung liegt teilweise über der anteiligen Jahres-'
      + 'Beitragsbemessungsgrenze und ist insoweit beitragsfrei.',
    )
  }

  /*
   * §332 Dieselbe Rechnung wie für das laufende Entgelt (`beitragsrechnung.ts`): je Zweig der halbe Satz,
   * gerundet; der Zusatzbeitrag der Kasse und der Zuschlag für Kinderlose für sich.
   *
   * Im Regelfall benutzt der Rechenkern diese Beträge NICHT mehr — er rechnet jeden Zweig EINMAL auf laufendes
   * Entgelt und Einmalzahlung zusammen (`pflichtigRv`, `pflichtigKv` unten), wie es die Verordnung will: Die
   * Rechengänge werden ohne Rundung der Zwischenergebnisse durchgeführt. Zwei Rundungen, eine für den Lohn und
   * eine für das Weihnachtsgeld, sind zwei Zwischenergebnisse. Gebraucht werden die Beträge hier noch für die
   * Vorschau einer Einmalzahlung und für die Sonderformen (Minijob, Übergangsbereich).
   */
  const rv = e.rvExempt ? KEIN : jeZurHaelfte(pflichtigRv, jahr.rvSatz)
  const av = jeZurHaelfte(pflichtigRv, jahr.avSatz)
  const rvAN = rv.an, rvAG = rv.ag, avAN = av.an, avAG = av.ag

  let kvAN = 0, kvAG = 0, pvAN = 0, pvAG = 0
  if (e.versicherung === 'GKV') {
    const zusatz = (e.zusatzbeitragProzent ?? jahr.kvZusatzSatzDurchschnitt * 100) / 100
    const kv = krankenbeitrag(pflichtigKv, jahr.kvBasisSatz, zusatz)
    kvAN = kv.an
    kvAG = kv.ag
    const pv = pflegebeitrag(pflichtigKv, pflegesaetze(jahr, {
      hatKinder: e.hatKinder, kinderUnter25: e.kinderUnter25, kinderfreibetraege: e.kinderfreibetraege,
      bundesland: e.bundesland,
    }))
    pvAN = pv.an
    pvAG = pv.ag
  } else {
    // Privat Versicherte zahlen ihren Beitrag unabhängig vom Entgelt — eine
    // Einmalzahlung erhöht ihn nicht.
    warnungen.push(
      'Privat versichert: Die Einmalzahlung erhöht den Kranken- und '
      + 'Pflegeversicherungsbeitrag nicht.',
    )
  }

  return {
    beitragspflichtig: rund(Math.max(pflichtigRv, pflichtigKv)),
    pflichtigRv: rund(pflichtigRv), pflichtigKv: e.versicherung === 'GKV' ? rund(pflichtigKv) : 0,
    rvAN, kvAN, pvAN, avAN,
    rvAG, kvAG, pvAG, avAG,
    svAN: rund(rvAN + kvAN + pvAN + avAN),
    svAG: rund(rvAG + kvAG + pvAG + avAG),
    warnungen,
  }
}

/**
 * Der voraussichtliche Jahresarbeitslohn für die Steuerberechnung.
 *
 * Der Ablaufplan braucht ihn, weil die Steuer auf eine Einmalzahlung der
 * Unterschied zwischen der Jahressteuer mit und ohne sie ist. Gerechnet wird:
 * das bereits abgerechnete Steuerbrutto des Jahres, plus der laufende Monat
 * hochgerechnet auf die verbleibenden Monate, plus bereits gezahlte
 * Einmalzahlungen — so schreibt es §39b Abs.3 EStG vor.
 */
export function voraussichtlicherJahreslohn(opts: {
  bisherSteuerBrutto: number
  laufendesSteuerBrutto: number
  monat: number
  bisherigeEinmalzahlungen: number
  /**
   * §134 Der erste Monat des Jahres, in dem die Person beschäftigt war (1–12).
   * Ohne Angabe: seit Januar.
   */
  seitMonat?: number
}): number {
  const verbleibendeMonate = Math.max(0, 12 - opts.monat + 1)

  /*
   * §134 Warum hier hochgerechnet und nicht nur addiert wird.
   *
   * Bisher zählte allein, was in DIESEM System schon abgerechnet wurde. Bei
   * einem Kunden, der im September zu uns wechselt, ist das nichts — und der
   * voraussichtliche Jahresarbeitslohn eines Mitarbeiters mit 3.400 € im Monat
   * fiel damit von 40.800 € auf 13.600 €. Auf ein Weihnachtsgeld wäre dann
   * fast keine Steuer einbehalten worden, und der Mitarbeiter hätte im
   * Folgejahr eine Nachzahlung bekommen, mit der er nicht rechnet.
   *
   * §39b Abs.3 EStG stellt auf den voraussichtlichen JahresARBEITSLOHN ab,
   * nicht auf das, was zufällig schon in einer Software steht. Fehlt die
   * Historie, werden die vergangenen Monate aus dem laufenden Lohn
   * hochgerechnet — ab dem Eintritt, nicht ab Januar.
   *
   * Genommen wird der GRÖSSERE der beiden Werte. Zu viel einbehaltene Steuer
   * holt sich der Mitarbeiter mit der Steuererklärung zurück; zu wenig
   * einbehaltene wird zur Nachzahlung. Von den beiden Fehlern ist nur einer
   * zumutbar.
   */
  const seit = Math.min(Math.max(opts.seitMonat ?? 1, 1), opts.monat)
  const vergangene = Math.max(0, opts.monat - seit)
  const bisher = Math.max(
    opts.bisherSteuerBrutto,
    opts.laufendesSteuerBrutto * vergangene,
  )

  return rund(
    bisher
    + opts.laufendesSteuerBrutto * verbleibendeMonate
    + opts.bisherigeEinmalzahlungen,
  )
}

/**
 * §134 Ab welchem Monat des Jahres jemand beschäftigt war.
 *
 * Vor dem Jahr eingetreten heißt: seit Januar. Im Jahr eingetreten: ab dem
 * Eintrittsmonat. Kein Eintrittsdatum hinterlegt: vorsichtshalber seit Januar —
 * das führt zu mehr einbehaltener Steuer, nicht zu weniger.
 */
export function beschaeftigtSeitMonat(
  eintrittsdatum: string | null | undefined, jahr: number,
): number {
  if (!eintrittsdatum) return 1
  const eintrittsJahr = Number(eintrittsdatum.slice(0, 4))
  if (!Number.isFinite(eintrittsJahr) || eintrittsJahr < jahr) return 1
  if (eintrittsJahr > jahr) return 12
  const monat = Number(eintrittsdatum.slice(5, 7))
  return Number.isFinite(monat) && monat >= 1 && monat <= 12 ? monat : 1
}
