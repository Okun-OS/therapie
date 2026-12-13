/**
 * §346 Die Termine der Einrichtung — die Regeln, ohne Datenbank.
 *
 * WAS EIN TERMIN IST
 * Etwas, das ein Haus oder einzelne Gruppen betrifft und einen Tag hat: der
 * Elternabend, das Sommerfest, der Ausflug, die AG am Mittwoch. Die Leitung
 * legt ihn an; das Team und — wenn sie es so einstellt — die Eltern der
 * betroffenen Gruppen lesen ihn.
 *
 * EINE ZEILE, VIELE TAGE
 * Eine Serie ist EIN Termin mit einer Wiederholung. Ihre Tage werden hier
 * gerechnet (`vorkommen`), nirgends gespeichert. Die Folge: Wer die AG
 * verlegt, ändert eine Zeile; und es gibt keinen Weg, auf dem die Tage einer
 * Serie auseinanderlaufen könnten.
 *
 * WAS HIER NICHT STEHT
 * Wer was sehen darf — das entscheidet die Schnittstelle. Und Schließzeiten:
 * Die gibt es schon (`ClosurePeriod`); die Terminliste liest sie von dort.
 */

// Beide ohne Datenbank — diese Datei wird auch im Browser geladen (für die Worte an den Zeilen).
import { istTag } from './auswertung'
import { istUhrzeit } from './tagesliste'

export const TERMINARTEN = ['termin', 'elternabend', 'fest', 'ausflug', 'ag'] as const
export type Terminart = typeof TERMINARTEN[number]

/** Das Wort, das an der Zeile steht. */
export const TERMINART_TEXT: Record<Terminart, string> = {
  termin: 'Termin', elternabend: 'Elternabend', fest: 'Fest', ausflug: 'Ausflug', ag: 'AG',
}

export const WIEDERHOLUNGEN = ['keine', 'woechentlich', 'zweiwoechentlich', 'monatlich', 'jaehrlich'] as const
export type Wiederholung = typeof WIEDERHOLUNGEN[number]

export const WIEDERHOLUNG_TEXT: Record<Wiederholung, string> = {
  keine: 'einmalig', woechentlich: 'jede Woche', zweiwoechentlich: 'alle zwei Wochen',
  monatlich: 'jeden Monat', jaehrlich: 'jedes Jahr',
}

/**
 * §353 Wen ein Termin betrifft.
 *
 *   alle     jedes Kind, für das er gilt — das ganze Haus oder die Gruppen
 *   auswahl  nur die Kinder auf seiner Liste (die AG)
 *
 * AUSDRÜCKLICH, nicht aus „die Liste ist leer" geschlossen: Sonst gälte eine
 * AG, von deren Liste das letzte Kind genommen wird, plötzlich dem ganzen
 * Haus — und stünde bei allen Eltern (dieselbe Überlegung wie bei
 * `ganzesHaus`, das auch nicht aus „keine Gruppen mehr da" folgt).
 */
export const TEILNAHMEN = ['alle', 'auswahl'] as const
export type Teilnahmeart = typeof TEILNAHMEN[number]

export const TEILNAHME_TEXT: Record<Teilnahmeart, string> = {
  alle: 'Alle, für die der Termin gilt',
  auswahl: 'Nur ausgewählte Kinder (zum Beispiel eine AG)',
}

export const TERMIN = {
  titel: { von: 3, bis: 120 },
  beschreibung: { bis: 2000 },
  ort: { bis: 120 },
  /** Ein mehrtägiger Termin dauert höchstens so lange — eine Ferienfahrt, eine Projektwoche. */
  tageHoechstens: 42,
  /**
   * Eine Serie endet spätestens so viele Tage nach ihrem ersten Tag — zwei
   * Jahre. Eine Serie ohne Ende gibt es nicht: Jede AG hört irgendwann auf,
   * und ein Termin, der für immer in der Liste der Eltern stünde, wäre der,
   * den niemand mehr pflegt.
   */
  serieTageHoechstens: 731,
  /** So viele Tage nach seinem letzten Tag bleibt ein Termin stehen — danach löscht ihn der tägliche Lauf. */
  aufbewahrungTage: 365,
  /** So viele Tage auf einmal lassen sich abfragen. */
  spanneHoechstens: 400,
} as const

/**
 * §354 So weit voraus zeigen die Listen der Termine, wenn niemand einen
 * Zeitraum nennt — bei der Leitung, im Team und bei den Eltern.
 *
 * Die Zahl stand bis §354 zweimal da, einmal in jeder der beiden Routen. Seit
 * eine Nachricht an die Eltern sagt „sehen Sie unter Termine", muss sie mit
 * derselben Zahl rechnen wie die Seite, auf die sie zeigt: Ein Termin, der
 * weiter voraus liegt, als die Seite zeigt, wäre angekündigt und nicht zu
 * finden.
 */
export const TERMIN_VORAUS_TAGE = 120

/** Der Tag `n` Tage nach `tag` (oder davor, wenn `n` negativ ist). */
export function tagPlus(tag: string, n: number): string {
  const [j, m, t] = tag.split('-').map(Number)
  return new Date(Date.UTC(j, m - 1, t) + n * 86400000).toISOString().slice(0, 10)
}

const zwei = (n: number) => String(n).padStart(2, '0')
const tageImMonat = (jahr: number, monat: number) => new Date(Date.UTC(jahr, monat, 0)).getUTCDate()

/**
 * Derselbe Tag, `n` Monate später.
 *
 * Gibt es den Tag in dem Monat nicht — der 31. im Juni, der 29. Februar in
 * einem gewöhnlichen Jahr —, ist es der LETZTE Tag des Monats. Übersprungen
 * wird nichts: „jeden Monat am 31." hieße sonst sieben Termine im Jahr, und
 * niemand, der das einstellt, meint das.
 *
 * Gerechnet wird immer vom ERSTEN Tag aus, nicht vom vorigen Vorkommen:
 * Sonst bliebe eine Serie vom 31. Januar nach dem Februar für immer am 28.
 */
export function monatePlus(tag: string, n: number): string {
  const [j, m, t] = tag.split('-').map(Number)
  const ab = j * 12 + (m - 1) + n
  const jahr = Math.floor(ab / 12)
  const monat = (ab % 12) + 1
  return `${jahr}-${zwei(monat)}-${zwei(Math.min(t, tageImMonat(jahr, monat)))}`
}

export interface Terminregel {
  datum: string
  bisDatum: string | null
  wiederholung: string
  serieBis: string | null
  ausfaelle: string[]
}

/** Das `n`-te Vorkommen einer Serie (0 = der erste Tag) — oder `null`, wenn es keine Serie ist. */
function serientag(t: Pick<Terminregel, 'datum' | 'wiederholung'>, n: number): string | null {
  switch (t.wiederholung) {
    case 'woechentlich': return tagPlus(t.datum, 7 * n)
    case 'zweiwoechentlich': return tagPlus(t.datum, 14 * n)
    case 'monatlich': return monatePlus(t.datum, n)
    case 'jaehrlich': return monatePlus(t.datum, 12 * n)
    default: return null
  }
}

export interface Vorkommen {
  tag: string
  /** Der letzte Tag, wenn der Termin über mehrere geht. */
  bisTag: string | null
  /** Dieser Tag der Serie fällt aus. Er steht trotzdem in der Liste — mit dem Wort dazu. */
  faelltAus: boolean
}

/**
 * Die Tage, an denen ein Termin zwischen `von` und `bis` (beide
 * einschließlich) stattfindet.
 *
 * Ein mehrtägiger Termin zählt, sobald er den Zeitraum BERÜHRT — wer am
 * dritten Tag der Ferienfahrt nachsieht, soll sie finden.
 *
 * Die Schleife ist begrenzt (`serieTageHoechstens` Tage, also höchstens
 * 105 Wochen): Eine Zeile mit einem unsinnigen Ende, wie auch immer sie in
 * die Datenbank käme, hält keinen Aufruf auf.
 */
export function vorkommen(t: Terminregel, von: string, bis: string): Vorkommen[] {
  if (von > bis) return []
  if (serientag(t, 0) === null) {
    const ende = t.bisDatum ?? t.datum
    return t.datum <= bis && ende >= von ? [{ tag: t.datum, bisTag: t.bisDatum, faelltAus: false }] : []
  }
  const ende = t.serieBis && t.serieBis < bis ? t.serieBis : bis
  const aus = new Set(t.ausfaelle)
  const tage: Vorkommen[] = []
  for (let n = 0; n <= TERMIN.serieTageHoechstens / 7 + 1; n++) {
    const tag = serientag(t, n)!
    if (tag > ende) break
    if (tag >= von) tage.push({ tag, bisTag: null, faelltAus: aus.has(tag) })
  }
  return tage
}

/**
 * Der letzte Tag, an dem ein Termin stattfindet — daran hängt seine Löschung.
 *
 * Bei einer Serie das letzte VORKOMMEN bis zu ihrem Ende, nicht das Ende
 * selbst: Eine Serie „jeden Mittwoch bis Freitag, den 18." endet am 16. Ob
 * ein Tag ausfällt, zählt dabei nicht — ausgefallen ist er trotzdem gewesen.
 */
export function letzterTagVon(t: Omit<Terminregel, 'ausfaelle'>): string {
  if (serientag(t, 0) === null || !t.serieBis) return t.bisDatum ?? t.datum
  const alle = vorkommen({ ...t, ausfaelle: [] }, t.datum, t.serieBis)
  return alle.length ? alle[alle.length - 1].tag : t.datum
}

/** Gehört `tag` zu den Tagen dieser Serie? Nur ein solcher kann ausfallen. */
export function istSerientag(t: Terminregel, tag: string): boolean {
  return serientag(t, 0) !== null && vorkommen({ ...t, ausfaelle: [] }, tag, tag).length === 1
}

export interface Termineingabe {
  art: Terminart
  titel: string
  beschreibung: string | null
  ort: string | null
  datum: string
  bisDatum: string | null
  von: string | null
  bis: string | null
  wiederholung: Wiederholung
  serieBis: string | null
  fuerEltern: boolean
  /** §353 `auswahl`: Der Termin betrifft nur die Kinder auf seiner Liste. */
  teilnahme: Teilnahmeart
  /** Leer heißt: das ganze Haus. Ob es die Gruppen gibt, prüft die Schnittstelle. */
  unitIds: string[]
}

const text = (wert: unknown, hoechstens: number): string | null | false => {
  if (wert === null || wert === undefined) return null
  if (typeof wert !== 'string') return false
  const t = wert.trim()
  return t.length > hoechstens ? false : t || null
}

/**
 * Eine Eingabe prüfen — und in die Form bringen, in der sie gespeichert wird.
 *
 * ZU LANG WIRD ABGEWIESEN, NICHT ABGESCHNITTEN (wie überall in der Edition):
 * Ein still gekürzter Satz „Bitte Wechselsachen und …" wäre schlimmer als
 * eine Fehlermeldung.
 *
 * WAS NICHT ZUSAMMEN GEHT
 * Eine Serie aus mehrtägigen Terminen. „Jede Woche drei Tage" kann niemand
 * mehr lesen, und in der Liste der Eltern stünde es als zwölf Zeilen, die
 * sich überlappen. Wer das braucht, legt drei Serien an.
 */
export function terminPruefen(
  roh: Record<string, unknown>, heute: string,
): { ok: true; wert: Termineingabe } | { ok: false; text: string } {
  const nein = (t: string) => ({ ok: false as const, text: t })

  const art = roh.art === undefined || roh.art === null ? 'termin' : roh.art
  if (!TERMINARTEN.includes(art as Terminart)) return nein('Diese Art von Termin gibt es nicht.')

  const titel = text(roh.titel, TERMIN.titel.bis)
  if (titel === false) return nein(`Der Titel hat höchstens ${TERMIN.titel.bis} Zeichen.`)
  if (!titel || titel.length < TERMIN.titel.von) return nein('Der Termin braucht einen Titel.')
  const beschreibung = text(roh.beschreibung, TERMIN.beschreibung.bis)
  if (beschreibung === false) return nein(`Die Beschreibung hat höchstens ${TERMIN.beschreibung.bis} Zeichen.`)
  const ort = text(roh.ort, TERMIN.ort.bis)
  if (ort === false) return nein(`Der Ort hat höchstens ${TERMIN.ort.bis} Zeichen.`)

  if (!istTag(roh.datum)) return nein('Der Tag fehlt oder hat nicht die Form JJJJ-MM-TT.')
  const datum = roh.datum
  let bisDatum: string | null = null
  if (roh.bisDatum !== null && roh.bisDatum !== undefined && roh.bisDatum !== '') {
    if (!istTag(roh.bisDatum)) return nein('Der letzte Tag hat nicht die Form JJJJ-MM-TT.')
    if (roh.bisDatum < datum) return nein('Der letzte Tag liegt vor dem ersten.')
    if (roh.bisDatum > tagPlus(datum, TERMIN.tageHoechstens - 1)) {
      return nein(`Ein Termin dauert höchstens ${TERMIN.tageHoechstens} Tage.`)
    }
    // Derselbe Tag noch einmal ist kein „bis".
    bisDatum = roh.bisDatum === datum ? null : roh.bisDatum
  }

  const leer = (w: unknown) => w === null || w === undefined || w === ''
  let von: string | null = null
  let bis: string | null = null
  if (!leer(roh.von)) {
    if (!istUhrzeit(roh.von)) return nein('Der Beginn hat nicht die Form HH:MM.')
    von = roh.von
  }
  if (!leer(roh.bis)) {
    if (!istUhrzeit(roh.bis)) return nein('Das Ende hat nicht die Form HH:MM.')
    if (!von) return nein('Ein Ende ohne Beginn: Bitte auch den Beginn angeben.')
    // Über mehrere Tage gilt der Beginn am ersten und das Ende am letzten Tag — da darf 16 Uhr vor 8 Uhr liegen.
    if (!bisDatum && roh.bis <= von) return nein('Das Ende liegt nicht nach dem Beginn.')
    bis = roh.bis
  }

  const wiederholung = leer(roh.wiederholung) ? 'keine' : roh.wiederholung
  if (!WIEDERHOLUNGEN.includes(wiederholung as Wiederholung)) return nein('Diese Wiederholung gibt es nicht.')
  let serieBis: string | null = null
  if (wiederholung !== 'keine') {
    if (bisDatum) return nein('Eine Serie besteht aus einzelnen Tagen — ein Termin über mehrere Tage lässt sich nicht wiederholen.')
    if (!istTag(roh.serieBis)) return nein('Bis wann wiederholt sich der Termin? Eine Serie braucht ein Ende.')
    if (roh.serieBis <= datum) return nein('Das Ende der Serie liegt nicht nach ihrem ersten Tag.')
    if (roh.serieBis > tagPlus(datum, TERMIN.serieTageHoechstens)) {
      return nein('Eine Serie läuft höchstens zwei Jahre. Danach lässt sie sich neu anlegen.')
    }
    serieBis = roh.serieBis
  }

  if (roh.fuerEltern !== undefined && typeof roh.fuerEltern !== 'boolean') return nein('„Für Eltern sichtbar" ist ja oder nein.')
  if (roh.unitIds !== undefined && roh.unitIds !== null
    && !(Array.isArray(roh.unitIds) && roh.unitIds.every(u => typeof u === 'string' && u.length > 0))) {
    return nein('Die Gruppen sind keine Liste von Kennungen.')
  }
  const unitIds = Array.from(new Set((roh.unitIds as string[] | null | undefined) ?? []))

  /*
   * §353 Fehlt die Angabe, gilt „alle" — das ist ein NEUER Termin ohne Liste.
   * Beim ÄNDERN setzt die Schnittstelle vorher ein, was am Termin steht
   * (`termine/[id]`): Sonst machte eine Maske, die das Feld noch nicht
   * kennt, aus der AG einen Termin für alle und löschte ihre Liste.
   */
  const teilnahme = leer(roh.teilnahme) ? 'alle' : roh.teilnahme
  if (!TEILNAHMEN.includes(teilnahme as Teilnahmeart)) {
    return nein('Wen der Termin betrifft: alle oder ausgewählte Kinder — etwas anderes gibt es nicht.')
  }

  const wert: Termineingabe = {
    art: art as Terminart, titel, beschreibung, ort, datum, bisDatum, von, bis,
    wiederholung: wiederholung as Wiederholung, serieBis,
    fuerEltern: roh.fuerEltern !== false, teilnahme: teilnahme as Teilnahmeart, unitIds,
  }
  /*
   * Was der tägliche Lauf heute Nacht schon wieder löschen würde, wird gar
   * nicht erst angenommen — sonst stünde der Termin einen Tag lang da und
   * wäre dann ohne ein Wort verschwunden.
   */
  if (letzterTagVon(wert) < tagPlus(heute, -TERMIN.aufbewahrungTage)) {
    return nein('Dieser Termin liegt mehr als ein Jahr zurück — so alte Termine führt das Programm nicht.')
  }
  return { ok: true, wert }
}

/**
 * Der Zeitraum einer Abfrage: ohne Angabe von heute an `voraus` Tage.
 *
 * Begrenzt, weil jede Serie für jeden Tag des Zeitraums gerechnet wird — eine
 * Anfrage über zehn Jahre soll nicht gerechnet, sondern abgewiesen werden.
 */
export function zeitraumPruefen(
  vonRoh: unknown, bisRoh: unknown, heute: string, voraus: number,
): { ok: true; von: string; bis: string } | { ok: false; text: string } {
  const leer = (w: unknown) => w === null || w === undefined || w === ''
  if (!leer(vonRoh) && !istTag(vonRoh)) return { ok: false, text: 'Der erste Tag muss die Form JJJJ-MM-TT haben.' }
  if (!leer(bisRoh) && !istTag(bisRoh)) return { ok: false, text: 'Der letzte Tag muss die Form JJJJ-MM-TT haben.' }
  const von = leer(vonRoh) ? heute : vonRoh as string
  const bis = leer(bisRoh) ? tagPlus(von, voraus) : bisRoh as string
  if (bis < von) return { ok: false, text: 'Der letzte Tag liegt vor dem ersten.' }
  if (bis > tagPlus(von, TERMIN.spanneHoechstens)) {
    return { ok: false, text: `Auf einmal lassen sich höchstens ${TERMIN.spanneHoechstens} Tage abfragen.` }
  }
  return { ok: true, von, bis }
}

/** Gilt ein Termin für eine dieser Gruppen? Ohne Gruppen am Termin gilt er dem ganzen Haus. */
export function giltFuerGruppe(terminUnitIds: string[], unitId: string | null): boolean {
  return terminUnitIds.length === 0 || (unitId !== null && terminUnitIds.includes(unitId))
}

export interface Terminzeile {
  /** Die Kennung des Termins — bei einer Serie für jedes Vorkommen dieselbe. */
  id: string
  /** `termin`: aus der Terminliste. `schliesszeit`: aus den Schließzeiten des Hauses — nur zum Lesen. */
  quelle: 'termin' | 'schliesszeit'
  art: string
  titel: string
  beschreibung: string | null
  ort: string | null
  tag: string
  bisTag: string | null
  /**
   * Der erste Tag, wie er am Termin steht — bei einer Serie ihr erster Tag,
   * während `tag` der Tag DIESES Vorkommens ist. Die Maske zum Ändern braucht
   * ihn: Mit `tag` gefüllt, verschöbe sie den Anfang der Serie auf den Tag,
   * auf den jemand zufällig geklickt hat.
   */
  datum: string
  von: string | null
  bis: string | null
  wiederholung: string
  serieBis: string | null
  faelltAus: boolean
  fuerEltern: boolean
  locationId: string
  /** Der Termin gilt dem ganzen Haus — an ihm hängt keine Gruppe. */
  ganzesHaus: boolean
  /** Die Kennungen der Gruppen, wie sie am Termin stehen — auch die einer Gruppe, die es nicht mehr gibt. */
  unitIds: string[]
  /** Die Gruppen, die es noch gibt, mit Namen. */
  gruppen: { id: string; name: string }[]
  /** §353 `auswahl`: nur die Kinder auf der Liste. */
  teilnahme: string
  /**
   * §353 Wie viele Kinder auf der Liste stehen — `null`, wenn der Termin
   * keine führt. Eine ZAHL, kein Name: Die Liste der Termine lesen auch
   * Fachkräfte außerhalb ihres Dienstes; wer teilnimmt, steht in der
   * Tagesliste der Gruppe und bei der Leitung.
   */
  teilnehmer: number | null
}

/**
 * §353 Betrifft dieses Vorkommen eines Termins dieses Kind? Die EINE Stelle,
 * die das für die Eltern entscheidet.
 *
 * Das Haus und die Betreuung gelten immer: Ein Termin nach dem letzten Tag
 * der Betreuung betrifft das Kind nicht mehr, auch wenn es noch auf einer
 * Liste steht.
 *
 * MIT LISTE ZÄHLT DIE LISTE — und nur sie. Die Gruppen des Termins sagen
 * dann, für wen er GEDACHT ist; ob das Kind teilnimmt, sagt die Liste. Eine
 * AG „für die Bären und die Füchse" betrifft nicht jedes Bärenkind, und das
 * Vorschulkind aus der dritten Gruppe, das die Leitung dazugenommen hat,
 * betrifft sie doch.
 *
 * Alles, was nicht „alle" heißt, gilt als Liste: Stünde je ein Wort am
 * Termin, das es nicht gibt, sähen ihn nur die Kinder auf der Liste — nicht
 * das ganze Haus.
 */
export function terminBetrifftKind(
  z: { locationId: string; tag: string; bisTag: string | null; ganzesHaus: boolean; unitIds: string[]; teilnahme: string },
  kind: { locationId: string; betreuungVon: string; betreuungBis: string | null },
  /** Die Gruppe des Kindes AM TAG DES TERMINS, nicht die von heute. */
  gruppeAmTag: string | null,
  aufDerListe: boolean,
): boolean {
  if (kind.locationId !== z.locationId) return false
  // Betreut an wenigstens einem Tag des Termins.
  const letzter = z.bisTag ?? z.tag
  if (kind.betreuungVon > letzter || (kind.betreuungBis !== null && kind.betreuungBis < z.tag)) return false
  if (z.teilnahme !== 'alle') return aufDerListe
  if (z.ganzesHaus) return true
  return giltFuerGruppe(z.unitIds, gruppeAmTag)
}

/**
 * §353 Kann dieses Kind auf die Liste dieses Termins?
 *
 * Ein Kind des Hauses, das an wenigstens einem Tag betreut wird, an dem der
 * Termin noch stattfindet — von heute an gerechnet, wenn er schon läuft. Wer
 * im Juli gegangen ist, kommt im September nicht mehr auf die Liste einer AG,
 * die seit dem Frühjahr läuft; der tägliche Lauf nähme die Zeile in der
 * nächsten Nacht ohnehin wieder weg (`kitaAufraeumen`).
 *
 * Bei einem Termin, der schon vorbei ist: wer damals schon betreut wurde und
 * es heute noch wird. Die Liste des Ausflugs von letzter Woche lässt sich so
 * noch berichtigen — aber ein Kind, das erst danach gekommen ist, war nicht
 * dabei.
 */
export function kannTeilnehmen(
  t: { locationId: string; datum: string; letzterTag: string },
  kind: { locationId: string; betreuungVon: string; betreuungBis: string | null },
  heute: string,
): boolean {
  if (kind.locationId !== t.locationId) return false
  const ab = t.datum > heute ? t.datum : heute
  return kind.betreuungVon <= t.letzterTag && (kind.betreuungBis === null || kind.betreuungBis >= ab)
}

/**
 * §353 Was sich an einer Liste ändert, wenn die neue sie ersetzt.
 *
 * Die Maske schickt die ganze Liste. Geschrieben wird nur der Unterschied:
 * Wer schon daraufstand, behält seine Zeile — und damit den Tag, an dem er
 * eingetragen wurde. Der steht in der Auskunft.
 */
export function teilnahmeAenderung(bisher: string[], neu: string[]): { dazu: string[]; weg: string[] } {
  const alt = new Set(bisher)
  const soll = new Set(neu)
  return {
    dazu: Array.from(soll).filter(id => !alt.has(id)),
    weg: Array.from(alt).filter(id => !soll.has(id)),
  }
}

/** §353 Findet der Termin an diesem Tag statt — also nicht nur „steht im Kalender", sondern: fällt nicht aus? */
export function findetStattAm(t: Terminregel, tag: string): boolean {
  return vorkommen(t, tag, tag).some(v => !v.faelltAus)
}

/** §353 Ein Termin mit Liste, wie er HEUTE an einem Kind steht — in der Tagesliste der Gruppe. */
export interface Tagestermin {
  id: string
  art: string
  titel: string
  ort: string | null
  /** Der Tag dieses Vorkommens und, bei einem mehrtägigen Termin, sein letzter. */
  tag: string
  bisTag: string | null
  von: string | null
  bis: string | null
}

export interface Tagesteilnahme extends Tagestermin {
  /** Die Kinder dieser Gruppe, die hingehen — in der Reihenfolge der Liste. */
  kinder: { id: string; vorname: string; nachname: string }[]
  /** Wie viele auf der Liste stehen, heute aber abgemeldet oder schon gegangen sind. */
  nichtDa: number
}

/**
 * §353 „Wer geht heute wohin": die Termine mit Liste, die heute anstehen, je
 * mit den Kindern DIESER Gruppe.
 *
 * WER ABGEMELDET ODER SCHON GEGANGEN IST, STEHT NICHT BEI DEN NAMEN. Die
 * Zeile sagt der Gruppe, wen sie um zwei in die Turnhalle schickt — ein Kind,
 * das heute krank ist, schickt sie nicht. Verschwiegen wird es aber auch
 * nicht: Die Zahl steht dabei, damit niemand ein Kind sucht, das fehlt, oder
 * meint, die Liste sei unvollständig.
 *
 * Ein Kind, das erwartet wird und noch nicht da ist, steht dabei: Es kann
 * noch kommen.
 */
export function tagesteilnahmen(
  kinder: { id: string; vorname: string; nachname: string; stand: string; termine?: Tagestermin[] }[],
): Tagesteilnahme[] {
  const liste: Tagesteilnahme[] = []
  for (const kind of kinder) {
    for (const t of kind.termine ?? []) {
      let zeile = liste.find(x => x.id === t.id)
      if (!zeile) {
        zeile = { ...t, kinder: [], nichtDa: 0 }
        liste.push(zeile)
      }
      if (kind.stand === 'abgemeldet' || kind.stand === 'gegangen') zeile.nichtDa++
      else zeile.kinder.push({ id: kind.id, vorname: kind.vorname, nachname: kind.nachname })
    }
  }
  return liste.sort((a, b) => (a.von ?? '').localeCompare(b.von ?? '') || a.titel.localeCompare(b.titel, 'de')
    || a.id.localeCompare(b.id))
}

/** Die Reihenfolge der Liste: nach Tag, darin Ganztägiges zuerst, dann nach Beginn, dann nach Titel. */
export function terminVergleich(a: Terminzeile, b: Terminzeile): number {
  return a.tag.localeCompare(b.tag)
    || (a.von ?? '').localeCompare(b.von ?? '')
    || a.titel.localeCompare(b.titel, 'de')
    || a.id.localeCompare(b.id)
}
