/**
 * §315 Die Nachweise — Belegungsauswertung und Jahresmeldung. Reine Rechnung,
 * ohne Datenbank.
 *
 * WAS HIER GERECHNET WIRD — UND WOFÜR
 *
 *   belegt     Wie viele Kinder an einem Tag einen laufenden Betreuungsvertrag
 *              haben. Das ist die Zahl aus §47 Abs. 1 SGB VIII („die Zahl der
 *              belegten Plätze ist jährlich einmal zu melden").
 *   anwesend   Wie viele davon an dem Tag wirklich da waren — bestätigt von
 *              der Gruppe. Das ist die Aufzeichnung „zur Belegung der
 *              Einrichtung" aus §47 Abs. 2.
 *
 * Beides sind ZAHLEN. Kein Name verlässt diese Datei, und keiner geht hinein,
 * der nicht schon zur Zahl geworden ist: Übergeben werden Kennungen und
 * Daten, zurück kommen Summen.
 *
 * WAS NICHT GERECHNET WIRD
 * Geld. In Berlin hängt die Finanzierung am registrierten Vertrag, nicht an
 * der täglichen Anwesenheit (Konzept §12.1.1) — diese Auswertung belegt die
 * Dokumentationspflicht und zeigt, wie voll es war. Eine Abrechnung ist sie
 * nicht, und sie nennt sich auch nirgends so.
 *
 * ZWEI QUELLEN FÜR „ANWESEND"
 * Solange die Aufenthalte mit Namen aufbewahrt werden (mindestens fünf
 * Jahre), wird aus ihnen gezählt. Danach bleibt je Gruppe und Tag nur eine
 * Zahl (`KitaTagesbelegung`, „Zahlen bleiben, Namen gehen") — die wird dann
 * übernommen. Für solche Tage ist „belegt" nicht mehr zu ermitteln: Die
 * Kinder, an denen es hinge, gibt es nicht mehr. Das steht als `null` da und
 * nicht als 0.
 */

export interface KindZahl {
  id: string
  betreuungVon: string
  betreuungBis: string | null
  geburtsdatum: string | null
}
export interface ZugehoerigkeitZahl { kindId: string; unitId: string; von: string; bis: string | null }
/** Ein BESTÄTIGTER Aufenthalt — Meldungen der Eltern gehören nicht hierher. */
export interface AufenthaltZahl { kindId: string; unitId: string; datum: string; kommen: string; gehen: string | null }
/** Was von einem Tag nach der Aufbewahrungsfrist bleibt. */
export interface BelegungZahl { unitId: string; datum: string; kinder: number; minuten: number }

/** Unter dieser Kennung laufen Kinder, die an dem Tag keiner Gruppe zugeordnet sind. */
export const OHNE_GRUPPE = ''

// ── Tage ───────────────────────────────────────────────────────────────────

const TAG = /^\d{4}-\d{2}-\d{2}$/

/** Ein gültiger Kalendertag in der Form JJJJ-MM-TT — auch der 31.02. fällt durch. */
export function istTag(wert: unknown): wert is string {
  if (typeof wert !== 'string' || !TAG.test(wert)) return false
  const d = new Date(`${wert}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === wert
}

/** Alle Tage von `von` bis `bis`, beide eingeschlossen. Leer, wenn `bis` vor `von` liegt. */
export function tageZwischen(von: string, bis: string): string[] {
  const tage: string[] = []
  const ende = Date.parse(`${bis}T00:00:00Z`)
  for (let t = Date.parse(`${von}T00:00:00Z`); t <= ende; t += 86400000) {
    tage.push(new Date(t).toISOString().slice(0, 10))
  }
  return tage
}

// ── Belegt ─────────────────────────────────────────────────────────────────

/** Läuft der Betreuungsvertrag dieses Kindes an dem Tag? Erster und letzter Tag zählen mit. */
export function wirdBetreut(kind: { betreuungVon: string; betreuungBis: string | null }, tag: string): boolean {
  return kind.betreuungVon <= tag && (!kind.betreuungBis || tag <= kind.betreuungBis)
}

/**
 * In welcher Gruppe ist das Kind an dem Tag? Dieselbe Regel wie in der
 * Tagesliste (`gruppeAm`): Gibt es zwei gleichzeitig, gilt die jüngere.
 */
export function gruppeVon(zugehoerigkeiten: ZugehoerigkeitZahl[], tag: string): string {
  const passend = zugehoerigkeiten
    .filter(z => z.von <= tag && (!z.bis || tag <= z.bis))
    .sort((a, b) => b.von.localeCompare(a.von))
  return passend[0]?.unitId ?? OHNE_GRUPPE
}

/**
 * Die belegten Plätze an einem Tag — je Gruppe, und unter `OHNE_GRUPPE` die
 * Kinder mit Vertrag, aber ohne Gruppe an diesem Tag. Die gibt es (ein Kind
 * ist aufgenommen, die Gruppe steht noch nicht fest), und sie zählen zum
 * Haus: Ein belegter Platz ist ein Vertrag, kein Garderobenhaken.
 */
export function belegungAm(
  kinder: KindZahl[], zugehoerigkeiten: ZugehoerigkeitZahl[], tag: string,
): Map<string, number> {
  const jeKind = new Map<string, ZugehoerigkeitZahl[]>()
  for (const z of zugehoerigkeiten) {
    const liste = jeKind.get(z.kindId)
    if (liste) liste.push(z); else jeKind.set(z.kindId, [z])
  }
  const zahl = new Map<string, number>()
  for (const kind of kinder) {
    if (!wirdBetreut(kind, tag)) continue
    const gruppe = gruppeVon(jeKind.get(kind.id) ?? [], tag)
    zahl.set(gruppe, (zahl.get(gruppe) ?? 0) + 1)
  }
  return zahl
}

// ── Alter ──────────────────────────────────────────────────────────────────

/**
 * Vollendete Lebensjahre an einem Stichtag. Am Geburtstag selbst ist das
 * neue Jahr vollendet. `null`, wenn kein (gültiges) Geburtsdatum da ist oder
 * es nach dem Stichtag liegt.
 */
export function alterAm(geburtsdatum: string | null, stichtag: string): number | null {
  if (!istTag(geburtsdatum) || geburtsdatum > stichtag) return null
  const jahre = Number(stichtag.slice(0, 4)) - Number(geburtsdatum.slice(0, 4))
  // Der Vergleich von „MM-TT" als Text entscheidet, ob der Geburtstag schon war.
  return stichtag.slice(5) >= geburtsdatum.slice(5) ? jahre : jahre - 1
}

export type Altersgruppe = 'unter3' | 'von3bis6' | 'ab6' | 'ohne'
export const ALTERSGRUPPEN: { id: Altersgruppe; text: string }[] = [
  { id: 'unter3', text: 'unter 3 Jahre' },
  { id: 'von3bis6', text: '3 bis unter 6 Jahre' },
  { id: 'ab6', text: '6 Jahre und älter' },
  { id: 'ohne', text: 'ohne Geburtsdatum' },
]

/**
 * Die Altersgruppe zum Stichtag. Das Geburtsdatum ist freiwillig (§300) —
 * wer keines eingetragen hat, steht unter „ohne" und wird nicht geschätzt.
 */
export function altersgruppe(geburtsdatum: string | null, stichtag: string): Altersgruppe {
  const alter = alterAm(geburtsdatum, stichtag)
  if (alter === null) return 'ohne'
  return alter < 3 ? 'unter3' : alter < 6 ? 'von3bis6' : 'ab6'
}

// ── Tageswerte ─────────────────────────────────────────────────────────────

export interface Tageswert {
  datum: string
  /** Die Gruppe — oder `OHNE_GRUPPE`. */
  unitId: string
  /** `null`: nicht mehr zu ermitteln (der Tag ist schon zur Zahl geworden). */
  belegt: number | null
  anwesend: number
  minuten: number
  /** Aufenthalte ohne Gehzeit: als anwesend gezählt, aber ohne Minuten. */
  ohneGehzeit: number
}

function minuten(von: string, bis: string | null): number {
  if (!bis) return 0
  const m = (uhr: string) => Number(uhr.slice(0, 2)) * 60 + Number(uhr.slice(3, 5))
  return Math.max(0, m(bis) - m(von))
}

/**
 * Für jeden Tag des Zeitraums und jede Gruppe: belegt, anwesend, Minuten.
 *
 * `bereinigt` sind die Tage, von denen nur noch die Zahl da ist. Liegt für
 * denselben Tag beides vor (ein Aufenthalt kam nach dem Bereinigen dazu),
 * wird zusammengezählt — so, wie das Aufräumen selbst es tut.
 */
export function tageswerte(eingabe: {
  von: string; bis: string
  kinder: KindZahl[]
  zugehoerigkeiten: ZugehoerigkeitZahl[]
  aufenthalte: AufenthaltZahl[]
  bereinigt: BelegungZahl[]
}): Tageswert[] {
  const schluessel = (unitId: string, datum: string) => `${datum}|${unitId}`
  const werte = new Map<string, Tageswert>()
  const wert = (unitId: string, datum: string): Tageswert => {
    const k = schluessel(unitId, datum)
    let w = werte.get(k)
    if (!w) {
      w = { datum, unitId, belegt: 0, anwesend: 0, minuten: 0, ohneGehzeit: 0 }
      werte.set(k, w)
    }
    return w
  }

  // Belegt: für jeden Tag des Zeitraums aus den Verträgen.
  for (const tag of tageZwischen(eingabe.von, eingabe.bis)) {
    belegungAm(eingabe.kinder, eingabe.zugehoerigkeiten, tag).forEach((zahl, unitId) => {
      wert(unitId, tag).belegt = zahl
    })
  }

  // Anwesend: jedes Kind je Gruppe und Tag EINMAL — auch wenn es mittags
  // beim Arzt war und wiederkam. Die Minuten beider Aufenthalte zählen.
  const gesehen = new Set<string>()
  for (const a of eingabe.aufenthalte) {
    if (a.datum < eingabe.von || a.datum > eingabe.bis) continue
    const w = wert(a.unitId, a.datum)
    const einmal = `${schluessel(a.unitId, a.datum)}|${a.kindId}`
    if (!gesehen.has(einmal)) { gesehen.add(einmal); w.anwesend++ }
    w.minuten += minuten(a.kommen, a.gehen)
    if (!a.gehen) w.ohneGehzeit++
  }

  // Bereinigte Tage: Die Zahl wird übernommen, „belegt" ist nicht mehr zu
  // ermitteln — auch dann nicht, wenn zufällig noch Kinder von damals da
  // sind: Die Zahl wäre zu klein und sähe aus wie eine richtige.
  for (const b of eingabe.bereinigt) {
    if (b.datum < eingabe.von || b.datum > eingabe.bis) continue
    const w = wert(b.unitId, b.datum)
    w.anwesend += b.kinder
    w.minuten += b.minuten
    w.belegt = null
  }

  return Array.from(werte.values())
    .sort((a, b) => a.datum.localeCompare(b.datum) || a.unitId.localeCompare(b.unitId))
}

// ── Zusammenfassen ─────────────────────────────────────────────────────────

export interface Zeitraumwert {
  /** Tage, an denen mindestens ein Kind da war. */
  oeffnungstage: number
  /** Mittel der belegten Plätze über die Öffnungstage — `null`, wenn für keinen davon bekannt. */
  belegtMittel: number | null
  /** Mittel der anwesenden Kinder über die Öffnungstage — `null` ohne Öffnungstag. */
  anwesendMittel: number | null
  /** Anwesende durch Belegte, über die Öffnungstage mit bekannter Belegung. */
  quote: number | null
  /** Summe der Aufenthaltsminuten. */
  minuten: number
  ohneGehzeit: number
  /** Öffnungstage, für die „belegt" nicht mehr zu ermitteln war. */
  tageOhneBelegung: number
}

const rund = (zahl: number) => Math.round(zahl * 10) / 10

/**
 * Tageswerte EINER Reihe (einer Gruppe — oder des Hauses, schon je Tag
 * summiert) zu einem Zeitraum zusammenfassen.
 *
 * WARUM NUR ÖFFNUNGSTAGE
 * Einen Kalender der Öffnungstage führt das Programm nicht. Über alle
 * Kalendertage gemittelt, drückten Wochenenden und Schließzeiten jede Zahl
 * um ein Drittel — „im Schnitt 9 von 22 Kindern da" für eine Gruppe, die an
 * jedem Betriebstag fast voll war. Gemittelt wird deshalb über die Tage, an
 * denen mindestens ein Kind da war, und so steht es auch auf dem Bildschirm.
 */
export function zusammenfassen(tage: Tageswert[]): Zeitraumwert {
  const offen = tage.filter(t => t.anwesend > 0)
  const mitBelegung = offen.filter(t => t.belegt !== null)
  const summe = (liste: Tageswert[], feld: (t: Tageswert) => number) =>
    liste.reduce((s, t) => s + feld(t), 0)
  const belegtSumme = summe(mitBelegung, t => t.belegt ?? 0)
  return {
    oeffnungstage: offen.length,
    belegtMittel: mitBelegung.length ? rund(belegtSumme / mitBelegung.length) : null,
    anwesendMittel: offen.length ? rund(summe(offen, t => t.anwesend) / offen.length) : null,
    /*
     * Auf drei Stellen — das ist eine Nachkommastelle in Prozent. Die erste
     * Fassung rundete die Prozentzahl und teilte wieder durch hundert: Aus
     * 7 von 13 wurde 53,8 und daraus 0,5379999999999999. Auf dem Bildschirm
     * sah das richtig aus, in jeder Rechnung dahinter nicht.
     */
    quote: belegtSumme > 0
      ? Math.round(summe(mitBelegung, t => t.anwesend) / belegtSumme * 1000) / 1000 : null,
    minuten: summe(tage, t => t.minuten),
    ohneGehzeit: summe(tage, t => t.ohneGehzeit),
    tageOhneBelegung: offen.length - mitBelegung.length,
  }
}

/**
 * Die Tageswerte der Gruppen eines Hauses je Tag zu EINER Reihe summieren.
 * „Belegt" ist für einen Tag nur bekannt, wenn es für JEDE Reihe dieses
 * Tages bekannt ist — eine Summe aus halben Angaben wäre eine falsche Zahl.
 */
export function hausreihe(tage: Tageswert[]): Tageswert[] {
  const jeTag = new Map<string, Tageswert>()
  for (const t of tage) {
    const h = jeTag.get(t.datum)
    if (!h) { jeTag.set(t.datum, { ...t, unitId: OHNE_GRUPPE }); continue }
    h.belegt = h.belegt === null || t.belegt === null ? null : h.belegt + t.belegt
    h.anwesend += t.anwesend
    h.minuten += t.minuten
    h.ohneGehzeit += t.ohneGehzeit
  }
  return Array.from(jeTag.values()).sort((a, b) => a.datum.localeCompare(b.datum))
}

// ── Die Jahresmeldung ──────────────────────────────────────────────────────

export interface Jahresmeldung {
  stichtag: string
  /** Die Zahl aus §47 Abs. 1 SGB VIII. */
  belegt: number
  /** Zur Einordnung — nicht Teil der Pflichtangabe. */
  nachGruppe: { unitId: string; belegt: number }[]
  nachAlter: { gruppe: Altersgruppe; belegt: number }[]
}

/**
 * Die belegten Plätze eines Hauses an einem Stichtag.
 *
 * Gezählt werden VERTRÄGE, die an dem Tag laufen — nicht, wer an dem Tag da
 * war. Ein Kind, das am Stichtag krank zu Hause liegt, belegt seinen Platz;
 * eines, dessen Betreuung am Tag danach beginnt, noch nicht.
 */
export function jahresmeldung(
  kinder: KindZahl[], zugehoerigkeiten: ZugehoerigkeitZahl[], stichtag: string,
): Jahresmeldung {
  const betreut = kinder.filter(k => wirdBetreut(k, stichtag))
  const nachGruppe = Array.from(belegungAm(kinder, zugehoerigkeiten, stichtag).entries())
    .map(([unitId, belegt]) => ({ unitId, belegt }))
    .sort((a, b) => a.unitId.localeCompare(b.unitId))
  const nachAlter = ALTERSGRUPPEN.map(a => ({
    gruppe: a.id,
    belegt: betreut.filter(k => altersgruppe(k.geburtsdatum, stichtag) === a.id).length,
  }))
  return { stichtag, belegt: betreut.length, nachGruppe, nachAlter }
}

/** Stunden mit einer Nachkommastelle — für die Anzeige der Betreuungsstunden. */
export function alsStunden(min: number): number {
  return rund(min / 60)
}

// ── Die Datei zum Herunterladen ────────────────────────────────────────────

/**
 * Ein Feld der Datei. Texte stehen in Anführungszeichen, wenn sie das
 * Trennzeichen, ein Anführungszeichen oder einen Umbruch enthalten.
 *
 * UND NIE ALS FORMEL
 * Der Name einer Gruppe ist frei wählbar. Beginnt er mit `=`, `+`, `-` oder
 * `@`, rechnet eine Tabellenkalkulation ihn beim Öffnen aus — die Datei, die
 * die Leitung an den Träger schickt, führte dann aus, was jemand als
 * Gruppennamen eingetragen hat. Solche Texte bekommen ein Hochkomma davor;
 * die Tabellenkalkulation zeigt sie dann als Text.
 */
export function csvFeld(wert: string | number | null | undefined): string {
  if (wert === null || wert === undefined) return ''
  if (typeof wert === 'number') return String(wert).replace('.', ',')
  const sicher = /^[=+\-@\t\r]/.test(wert) ? `'${wert}` : wert
  return /[";\r\n]/.test(sicher) ? `"${sicher.replace(/"/g, '""')}"` : sicher
}

const tagDeutsch = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`

/**
 * Die Tageswerte als Datei — eine Zeile je Gruppe und Tag. Das ist die
 * Aufzeichnung „zur Belegung der Einrichtung" (§47 Abs. 2 SGB VIII) in einer
 * Form, die sich aufbewahren und weitergeben lässt: nur Zahlen.
 *
 * Ein leeres Feld bei „Belegte Plätze" heißt: nicht mehr zu ermitteln — nicht
 * null Plätze.
 */
export function belegungAlsCsv(tage: Tageswert[], gruppenname: (unitId: string) => string): string {
  const zeilen = [['Datum', 'Gruppe', 'Belegte Plätze', 'Anwesende Kinder', 'Betreuungsstunden'].join(';')]
  for (const t of tage) {
    zeilen.push([
      tagDeutsch(t.datum), csvFeld(gruppenname(t.unitId)), csvFeld(t.belegt),
      csvFeld(t.anwesend), csvFeld(alsStunden(t.minuten)),
    ].join(';'))
  }
  // Mit Kennung am Anfang, damit eine Tabellenkalkulation die Umlaute liest.
  return '\uFEFF' + zeilen.join('\r\n') + '\r\n'
}
