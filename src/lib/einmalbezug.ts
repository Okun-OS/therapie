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
   *
   * §334 EINE Zahl für beide Grenzen ist nur der Rückfall. Was beitragspflichtig
   * WAR, hängt an der Grenze: Ein Monat mit 7.000 € war zur Krankenversicherung
   * mit 5.812,50 € beitragspflichtig und zur Rentenversicherung mit 7.000 €.
   * Wer die Zahlen je Grenze kennt, gibt `bisherRv` und `bisherKv` an.
   */
  bisherBeitragspflichtig: number
  /** §334 … unter der Grenze der Renten- und Arbeitslosenversicherung */
  bisherRv?: number
  /** §334 … und unter der Grenze der Kranken- und Pflegeversicherung */
  bisherKv?: number
  /** Beitragspflichtiges Entgelt des laufenden Monats (ohne die Einmalzahlung) */
  laufendesEntgelt: number
  /**
   * §334 Das laufende Entgelt dieses Monats, soweit es beitragspflichtig IST —
   * je Grenze, also höchstens die Grenze des Monats (bei Teilmonat und
   * Mehrfachbeschäftigung die anteilige; der Rechenkern kennt sie). Ohne Angabe
   * wird `laufendesEntgelt` an der vollen Monatsgrenze gekappt.
   */
  laufendRv?: number
  laufendKv?: number
  /** Erster Monat der Beschäftigung im Jahr, 1–12 — für die anteilige Grenze */
  eintrittsMonat?: number
  /**
   * §334 Die SV-Tage des Jahres bis einschließlich dieses Monats — je Grenze,
   * denn gezählt werden nur Tage, an denen in dem Zweig Versicherungspflicht
   * bestand. Aus ihnen wird die anteilige Jahresgrenze gebildet
   * (`jahresgrenzeNachTagen`). Ohne Angabe: volle Monate ab `eintrittsMonat`.
   */
  svTageRv?: number
  svTageKv?: number
  /** §334 Frühere Monate mit Einmalzahlung, für die nur ein Ersatz gerechnet werden konnte (`bisherJeGrenze`) */
  ersatzMonate?: number[]
  /** §334 Frühere Monate seit dem Eintritt, für die in diesem Programm keine Abrechnung liegt */
  monateOhneAbrechnung?: number[]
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
  /**
   * §334 Die anteilige Jahresgrenze und was unter ihr noch frei war, BEVOR die
   * Einmalzahlung kam — je Grenze (Krankenversicherung: 0 bei privat
   * Versicherten). Der beitragspflichtige Teil ist die Einmalzahlung, höchstens
   * dieser Raum. Zum Nachrechnen: An der gekappten Zahl allein sieht man nicht,
   * ob die Grenze richtig gebildet wurde.
   */
  grenzeRv: number
  grenzeKv: number
  raumRv: number
  raumKv: number
  rvAN: number; kvAN: number; pvAN: number; avAN: number
  rvAG: number; kvAG: number; pvAG: number; avAG: number
  svAN: number
  svAG: number
  warnungen: string[]
}

/**
 * Die anteilige Jahres-Beitragsbemessungsgrenze — in vollen Monaten.
 *
 * Gerechnet in vollen Monaten ab Beschäftigungsbeginn bis einschließlich des
 * Auszahlungsmonats. Die Vorschrift rechnet in SV-Tagen zu 30 je Monat — bei
 * vollen Monaten ist das dasselbe Ergebnis und deutlich verständlicher.
 *
 * §334 Das ist nur noch der RÜCKFALL für einen Aufruf ohne die Tage des Jahres.
 * Die Abrechnung rechnet mit `jahresgrenzeNachTagen` — siehe dort, warum volle
 * Monate nicht reichen.
 */
export function anteiligeJahresgrenze(
  monatsgrenze: number,
  auszahlungsMonat: number,
  eintrittsMonat = 1,
): number {
  const monate = Math.max(0, auszahlungsMonat - Math.max(1, eintrittsMonat) + 1)
  return kaufmaennisch(monatsgrenze * monate)
}

/**
 * §334 Die anteilige Jahres-Beitragsbemessungsgrenze nach SV-Tagen.
 *
 * Jahresgrenze × Tage ÷ 360 — das ist die Monatsgrenze × Tage ÷ 30. Gezählt
 * werden die Tage, an denen eine versicherungspflichtige Beschäftigung bestand:
 * ein voller Monat mit 30, ein angebrochener mit seinen SV-Tagen.
 *
 * WAS VORHER GALT
 * Volle Monate ab dem Eintrittsmonat. Wer am 16. März anfing, bekam den März
 * als ganzen Monat in die Grenze — 15 Tage zu viel, bei der Krankenversicherung
 * 2.906,25 € mehr Raum, als ihm zusteht, und auf so viel einer späteren
 * Einmalzahlung wurden Beiträge erhoben, die nicht geschuldet waren.
 *
 * Die Quelle für die Rechenweise und für das Beispiel in den Tests: Techniker
 * Krankenkasse, Beratungsblatt „Beiträge aus Einmalzahlungen" (Stand 06/2026),
 * Abschnitt 5 und Beispiel 5 — ein Jahr mit einem Teilmonat (16 SV-Tage im
 * März) und zwei Einmalzahlungen: 69.750 € × 106 ÷ 360 = 20.537,50 €.
 */
export function jahresgrenzeNachTagen(monatsgrenze: number, svTage: number): number {
  return kaufmaennisch(monatsgrenze * Math.max(0, svTage) / 30)
}

/**
 * §334 Zählt ein Monat für die Jahresgrenze der Kranken- und Pflegeversicherung?
 *
 * Die anteilige Jahresgrenze wird je Zweig aus den Tagen gebildet, an denen in
 * DIESEM Zweig Versicherungspflicht bestand (TK, a. a. O., Abschnitt 5:
 * „Besteht die Versicherungspflicht in den einzelnen Zweigen (KV/PV, RV/ALV)
 * für unterschiedliche Zeiträume, berechnen Sie die anteilige
 * Jahresbeitragsbemessungsgrenze getrennt für jeden Zweig."). Ein Monat, in dem
 * jemand privat versichert war, zählt für die Krankenversicherung deshalb
 * nicht: nicht mit seinen Tagen und nicht mit seinem Entgelt. Wer im Lauf des
 * Jahres versicherungspflichtig wird (das Gehalt sinkt unter die
 * Versicherungspflichtgrenze, etwa durch Teilzeit), hat für eine spätere
 * Einmalzahlung nur die Grenze der Monate SEIT dem Wechsel.
 *
 * Für die Renten- und Arbeitslosenversicherung zählt jeder Monat der
 * Beschäftigung. Minijob und kurzfristige Beschäftigung sind hier NICHT
 * unterschieden — siehe `STAND.md`, „nicht geprüft".
 */
export function zaehltZurKrankenversicherung(versicherung: string | null | undefined): boolean {
  return versicherung !== 'PKV'
}

// §332 Die EINE Rundung (`runden.ts`) — `Math.round(n * 100) / 100` rundet am halben Cent die Binärzahl, nicht den Betrag.
const rund = (n: number) => kaufmaennisch(n)

/** Ein Betrag, wie er in einem Hinweis steht: 55.218,75 € — von Hand gesetzt, damit er auf jedem Server gleich aussieht. */
const euro = (n: number) => {
  const [ganze, cent] = kaufmaennisch(n).toFixed(2).split('.')
  return `${ganze.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${cent} €`
}

export function einmalbezugBeitraege(e: EinmalbezugEingabe): EinmalbezugErgebnis {
  const jahr = lohnjahrOderFehler(e.jahr)
  const warnungen: string[] = []

  if (e.betrag <= 0) {
    return {
      beitragspflichtig: 0, pflichtigRv: 0, pflichtigKv: 0,
      grenzeRv: 0, grenzeKv: 0, raumRv: 0, raumKv: 0,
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

  /*
   * §334 Was bisher BEITRAGSPFLICHTIG war — je Grenze.
   *
   * WAS HIER STAND
   *   const schonVerbeitragt = bisherBeitragspflichtig + laufendesEntgelt      // EINE Zahl, das ganze Entgelt
   *   const raumRv = grenzeRv - schonVerbeitragt
   *   const raumKv = grenzeKv - schonVerbeitragt
   *
   * §23a Abs. 3 SGB IV zählt „das bisher gezahlte beitragspflichtige Arbeitsentgelt". Beitragspflichtig ist ein
   * Monat aber nur bis zu seiner Grenze, und die ist für die Krankenversicherung eine andere als für die Rente.
   * Mit dem ganzen Entgelt war ein Monat über der Grenze zu hoch gezählt, der Raum bis zur Jahresgrenze zu klein
   * — und ein Teil der Einmalzahlung blieb zu Unrecht beitragsfrei. Gemessen am 09.12.2026: elf Monate zu
   * 5.000 €, im Dezember 7.000 € Gehalt und 8.500 € Prämie. Beitragspflichtig zur Krankenversicherung waren
   * 55.000 € + 5.812,50 €, es bleibt Raum für 8.937,50 € — die Prämie ist ganz beitragspflichtig. Das Programm
   * zählte 62.000 €, ließ 750 € der Prämie frei und führte 65,62 € Krankenbeitrag je Seite zu wenig ab.
   */
  const laufendRv = Math.max(0, e.laufendRv ?? Math.min(e.laufendesEntgelt, jahr.bbgRvAvMonat))
  const laufendKv = Math.max(0, e.laufendKv ?? Math.min(e.laufendesEntgelt, jahr.bbgKvPvMonat))
  const schonRv = Math.max(0, e.bisherRv ?? e.bisherBeitragspflichtig) + laufendRv
  const schonKv = Math.max(0, e.bisherKv ?? e.bisherBeitragspflichtig) + laufendKv

  // Renten- und Arbeitslosenversicherung teilen sich eine Grenze,
  // Kranken- und Pflegeversicherung eine andere. Beide werden getrennt gerechnet.
  // §334 Aus den SV-Tagen des Jahres, wenn sie bekannt sind — sonst aus vollen Monaten ab dem Eintritt.
  const grenzeRv = e.svTageRv != null
    ? jahresgrenzeNachTagen(jahr.bbgRvAvMonat, e.svTageRv)
    : anteiligeJahresgrenze(jahr.bbgRvAvMonat, e.monat, e.eintrittsMonat)
  const grenzeKv = e.svTageKv != null
    ? jahresgrenzeNachTagen(jahr.bbgKvPvMonat, e.svTageKv)
    : anteiligeJahresgrenze(jahr.bbgKvPvMonat, e.monat, e.eintrittsMonat)

  const raumRv = Math.max(0, rund(grenzeRv - schonRv))
  const raumKv = Math.max(0, rund(grenzeKv - schonKv))

  const pflichtigRv = Math.min(e.betrag, raumRv)
  const pflichtigKv = Math.min(e.betrag, raumKv)

  /*
   * §334 Ob die Einmalzahlung GANZ beitragspflichtig ist — in jedem Zweig, in dem überhaupt Beiträge anfallen.
   *
   * Hier stand `pflichtigRv < e.betrag || pflichtigKv < e.betrag`, für jeden. Ein privat Versicherter zahlt auf
   * die Einmalzahlung keinen Krankenbeitrag; ob sie unter der Grenze der Krankenversicherung Platz hätte, ist für
   * ihn keine Frage — und der Hinweis „teilweise beitragsfrei" stand trotzdem da.
   */
  const gkv = e.versicherung === 'GKV'
  const nichtGanz = pflichtigRv < e.betrag || (gkv && pflichtigKv < e.betrag)
  if (nichtGanz) {
    // §334 … und mit den Zahlen, an denen es sich nachrechnen lässt — für jeden Zweig, in dem ein Teil frei bleibt.
    const woraus = (tage: number | undefined) => tage != null
      ? `${tage} SV-Tage`
      : `${Math.max(0, e.monat - Math.max(1, e.eintrittsMonat ?? 1) + 1)} volle Monate`
    const zeile = (zweig: string, grenze: number, tage: number | undefined, schon: number, pflichtig: number) =>
      ` ${zweig}: Jahresgrenze ${euro(grenze)} (${woraus(tage)}), davon bisher beitragspflichtig ${euro(schon)} — `
      + `beitragspflichtig sind ${euro(pflichtig)} von ${euro(e.betrag)}.`
    warnungen.push(
      'Die Einmalzahlung liegt teilweise über der anteiligen Jahres-'
      + 'Beitragsbemessungsgrenze und ist insoweit beitragsfrei.'
      + (gkv && pflichtigKv < e.betrag
        ? zeile('Kranken- und Pflegeversicherung', grenzeKv, e.svTageKv, schonKv, pflichtigKv) : '')
      + (pflichtigRv < e.betrag
        ? zeile('Renten- und Arbeitslosenversicherung', grenzeRv, e.svTageRv, schonRv, pflichtigRv) : ''),
    )
  }

  const monatsliste = (monate: number[]) => monate.map(m => String(m).padStart(2, '0')).join(', ')

  /*
   * §334 Zwei Hinweise auf das, was das Programm über die Vormonate NICHT weiß — jeder nur dort, wo es an der
   * heutigen Zahl etwas ändern KANN. Ein Hinweis, der bei jeder Einmalzahlung dasteht, wird nicht mehr gelesen.
   *
   * (1) Der Ersatz für ältere Abrechnungen zählt eine frühere Einmalzahlung GANZ. War sie nur zum Teil
   *     beitragspflichtig, ist „bisher" zu hoch und der Raum zu klein. Das schadet nur, wenn der Raum heute
   *     nicht reicht — ist die heutige Einmalzahlung ohnehin ganz beitragspflichtig, kann nichts fehlen.
   */
  if ((e.ersatzMonate?.length ?? 0) > 0 && nichtGanz) {
    warnungen.push(
      'Einmalzahlung: Für frühere Monate dieses Jahres mit einer Einmalzahlung '
      + `(${monatsliste(e.ersatzMonate!)}) ist nicht gespeichert, `
      + 'welcher Teil davon beitragspflichtig war — die Abrechnungen sind älter als diese Angabe. Gerechnet '
      + 'wurde, als wäre sie ganz beitragspflichtig gewesen. War sie es nur zum Teil, ist die heutige '
      + 'Einmalzahlung zu niedrig verbeitragt; bitte diese Monate noch einmal vorbereiten oder mit dem '
      + 'Steuerberater klären.',
    )
  }
  /*
   * (2) Monate ohne Abrechnung — der Betrieb ist im Lauf des Jahres zu diesem Programm gewechselt, oder ein Monat
   *     wurde nie vorbereitet. Gerechnet wird, als sei die Person in ihnen voll versichert gewesen und als sei
   *     nichts beitragspflichtig gewesen: Das ist die Annahme, die zu MEHR Beitrag führt, nicht zu weniger — zu
   *     viel Abgeführtes lässt sich erstatten, zu wenig Abgeführtes trägt nach drei Monaten der Betrieb allein
   *     (§28g SGB IV). Eine Zahl für diese Monate wird nicht erfunden.
   *
   *     Etwas ausmachen kann das, wenn der Raum auch dann nicht mehr reichte, wenn jeder dieser Monate seinen
   *     Teil der Grenze ganz verbraucht hätte — also bei einem Entgelt an oder über der Bemessungsgrenze. Eine
   *     frühere Einmalzahlung in einem solchen Monat deckt diese Schwelle NICHT ab; das Programm kennt sie nicht.
   */
  const ohne = e.monateOhneAbrechnung ?? []
  if (ohne.length > 0) {
    const engerRv = Math.max(0, rund(raumRv - ohne.length * jahr.bbgRvAvMonat))
    const engerKv = Math.max(0, rund(raumKv - ohne.length * jahr.bbgKvPvMonat))
    if (Math.min(e.betrag, engerRv) < pflichtigRv || (gkv && Math.min(e.betrag, engerKv) < pflichtigKv)) {
      warnungen.push(
        `Einmalzahlung: Für frühere Monate dieses Jahres (${monatsliste(ohne)}) liegt in diesem Programm keine `
        + 'Abrechnung vor. Gerechnet wurde, als sei in ihnen nichts beitragspflichtig gewesen — das führt zu '
        + 'mehr Beitrag, nicht zu weniger. Hat die Person in diesen Monaten Entgelt bezogen (etwa weil der '
        + 'Betrieb erst im Lauf des Jahres zu diesem Programm gewechselt ist), ist die heutige Einmalzahlung '
        + 'zu hoch verbeitragt; bitte mit dem Steuerberater klären, was bis dahin beitragspflichtig war.',
      )
    }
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
  if (gkv) {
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
    pflichtigRv: rund(pflichtigRv), pflichtigKv: gkv ? rund(pflichtigKv) : 0,
    grenzeRv, grenzeKv: gkv ? grenzeKv : 0,
    raumRv, raumKv: gkv ? raumKv : 0,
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


// ── §334 Was in den Vormonaten beitragspflichtig war ────────────────────────

/** Eine frühere Abrechnung desselben Jahres — so viel davon, wie für die Jahresgrenze gebraucht wird. */
export interface Vormonat {
  monat: number
  svBrutto: number
  /** Einmalzahlungen dieses Monats, mit ihrem GANZEN Betrag */
  sonstigeBezuege: number
  svTage?: number | null
  /** Was beitragspflichtig war, je Grenze — gespeichert seit §334, leer bei älteren Abrechnungen */
  beitragspflichtigRv?: number | null
  beitragspflichtigKv?: number | null
  /** Wie die Person in dem Monat versichert war — ein privat versicherter Monat zählt für die Krankenversicherung nicht */
  versicherung?: string | null
}

export interface BisherJeGrenze {
  /** Was in den früheren Monaten beitragspflichtig war, je Grenze */
  rv: number
  kv: number
  /** Die SV-Tage der früheren Monate, je Grenze — für die anteilige Jahresgrenze */
  tageRv: number
  tageKv: number
  /** Monate mit Einmalzahlung, für die nur der Ersatz gerechnet werden konnte */
  ersatzMonate: number[]
  /** Monate des Zeitraums ohne Abrechnung — gezählt mit 30 Tagen und ohne beitragspflichtiges Entgelt */
  fehlendeMonate: number[]
}

/**
 * Das bisher beitragspflichtige Entgelt des Jahres, je Grenze.
 *
 * Seit §334 speichert jede Abrechnung, was in ihrem Monat beitragspflichtig war
 * (laufendes Entgelt bis zur Grenze plus der beitragspflichtige Teil einer
 * Einmalzahlung) — das wird zusammengezählt, und mehr ist nicht zu tun.
 *
 * DER ERSATZ FÜR ÄLTERE ABRECHNUNGEN
 * Dort steht nur das ganze SV-Brutto und die ganze Einmalzahlung. Gerechnet
 * wird dann: das laufende Entgelt an der Grenze des Monats gekappt (bei einem
 * Teilmonat an der anteiligen), die Einmalzahlung GANZ, abzüglich dessen, was
 * davon beitragsfrei war (echte Abfindungen). Das Kappen ist sicher richtig.
 * Die Einmalzahlung ganz zu zählen ist es nur, wenn sie damals ganz
 * beitragspflichtig war — war sie es nur zum Teil, ist das zu viel gezählt, und
 * die nächste Einmalzahlung wird zu niedrig verbeitragt. Welcher Teil es war,
 * lässt sich aus dem Gespeicherten nicht mehr sagen; deshalb meldet die
 * Funktion, für welche Monate sie den Ersatz genommen hat, und die
 * Abrechnung sagt es weiter.
 *
 * DIE TAGE
 * Dieselben Abrechnungen tragen die SV-Tage ihres Monats. Zusammengezählt sind
 * sie die Tage, aus denen die anteilige Jahresgrenze gebildet wird — je Grenze,
 * weil ein privat versicherter Monat für die Krankenversicherung nicht zählt
 * (`zaehltZurKrankenversicherung`). Gezählt wird JEDE Abrechnung des Jahres,
 * auch eine aus einer früheren Beschäftigung beim selben Betrieb: Wer im März
 * ging und im September wiederkam, hat für das Weihnachtsgeld die Tage und das
 * Entgelt beider Abschnitte. Vorher zählte die Grenze erst ab dem neuen
 * Eintritt, das Entgelt aber ab Januar — der Raum war zu klein.
 *
 * MONATE OHNE ABRECHNUNG
 * `zeitraum` nennt die Monate, in denen die Person nach ihren Stammdaten
 * beschäftigt war (vom Eintrittsmonat bis zum Vormonat). Liegt für einen davon
 * keine Abrechnung vor, wird er mit 30 Tagen und ohne Entgelt gezählt und
 * gemeldet — warum so und nicht anders, steht bei `einmalbezugBeitraege`.
 */
export function bisherJeGrenze(
  vormonate: Vormonat[],
  beitragsfreiJeMonat: Map<number, number>,
  grenzen: { rvMonat: number; kvMonat: number },
  zeitraum?: { von: number; bis: number },
): BisherJeGrenze {
  let rv = 0, kv = 0, tageRv = 0, tageKv = 0
  const ersatzMonate: number[] = []
  const vorhanden = new Set<number>()
  for (const v of vormonate) {
    vorhanden.add(v.monat)
    const tage = Math.max(0, Math.min(30, v.svTage ?? 30))
    const zurKv = zaehltZurKrankenversicherung(v.versicherung)
    tageRv += tage
    if (zurKv) tageKv += tage

    if (v.beitragspflichtigRv != null && v.beitragspflichtigKv != null) {
      rv += v.beitragspflichtigRv
      kv += v.beitragspflichtigKv
      continue
    }
    const anteil = tage / 30
    const einmalig = Math.max(0, v.sonstigeBezuege - (beitragsfreiJeMonat.get(v.monat) ?? 0))
    rv += Math.min(Math.max(0, v.svBrutto), rund(grenzen.rvMonat * anteil)) + einmalig
    if (zurKv) kv += Math.min(Math.max(0, v.svBrutto), rund(grenzen.kvMonat * anteil)) + einmalig
    // Gemeldet wird der Ersatz nur, wo er etwas ausmachen KANN: bei einem Monat mit Einmalzahlung.
    if (einmalig > 0) ersatzMonate.push(v.monat)
  }

  const fehlendeMonate: number[] = []
  if (zeitraum) {
    for (let m = Math.max(1, zeitraum.von); m <= Math.min(12, zeitraum.bis); m++) {
      if (vorhanden.has(m)) continue
      fehlendeMonate.push(m)
      tageRv += 30
      tageKv += 30
    }
  }

  return {
    rv: rund(rv), kv: rund(kv), tageRv, tageKv,
    ersatzMonate: ersatzMonate.sort((a, b) => a - b),
    fehlendeMonate,
  }
}
