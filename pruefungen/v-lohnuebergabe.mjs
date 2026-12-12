// Nachweis §275: Die Übergabe ans Lohnbüro — und die Grenze, die sie einhält.
//
//     node pruefungen/v-lohnuebergabe.mjs
//
// WORUM ES GEHT
// Der Betrieb behält sein Lohnprogramm. OKUN Workforce liefert die Zahlen,
// die es am Monatsende braucht: Stunden, Zuschläge, Fehltage — je Person, in
// einer Datei, die sich einlesen lässt.
//
// WAS HIER AUSDRÜCKLICH MITGEPRÜFT WIRD
// Dass die Datei KEINE Abrechnung enthält. Ohne ITSG-Systemprüfung darf hier
// weder Lohnsteuer noch Netto stehen (§274). Diese Grenze ist eine Zusage an
// den Kunden, und eine Zusage ohne Gegenprobe hält genau so lange, bis sie
// jemand aus Versehen überschreibt.
//
// UND WAS DER ALTE EXPORT NICHT KONNTE
// Auf der Zuschlagsseite lag ein CSV-Knopf, dessen Datei fürs Lohnbüro
// unbrauchbar war: keine Personalnummer, „480min / 120.00€" in EINER Zelle,
// steuerfrei und steuerpflichtig nicht getrennt. Jeder dieser drei Punkte
// hat unten seine eigene Prüfung — sonst hieße „behoben" nur „angefasst".

import { PrismaClient } from '@prisma/client'
import { BASIS, pruefer, login, hole } from './helfer.mjs'

const { check, bilanz } = pruefer()

/*
 * Die Übergabe gehört der Unternehmensebene, nicht der Standortleitung: Sie
 * enthält Beträge je Person, und die zeigt auch die Zuschlagsübersicht am
 * Bildschirm nur dort. Beide Zugänge werden hier gebraucht — der eine, um zu
 * prüfen, dass es geht, der andere, um zu prüfen, dass es NICHT geht.
 */
const GESCHAEFTSFUEHRUNG = 'gf@beispielbetrieb.de'
const STANDORTLEITUNG = 'leitung@beispielbetrieb.de'
const FREMD = 'gf@rheinblick-reha.de'

/*
 * Der Ausgangszustand, den diese Prüfung braucht: der Beispielbetrieb mit
 * gestempelten Zeiten im Vormonat (`npm run seed:schaufenster`). Ohne ihn
 * prüft das hier nichts — und das muss gesagt werden, statt stumm grün zu
 * sein.
 */
const jetzt = new Date()
const monat = jetzt.getMonth() === 0 ? 12 : jetzt.getMonth()
const jahr = jetzt.getMonth() === 0 ? jetzt.getFullYear() - 1 : jetzt.getFullYear()
console.log(`Übergabemonat: ${String(monat).padStart(2, '0')}.${jahr}\n`)

const leitung = await login(GESCHAEFTSFUEHRUNG)

// ── §275 Die Zahlen ────────────────────────────────────────────────────────
console.log('=== §275 Was übergeben wird ===')

const antwort = await hole(leitung, `/api/lohnuebergabe?jahr=${jahr}&monat=${monat}`)
check('Die Übergabe antwortet', antwort.status === 200, antwort.body?.error ?? 'ok')

const zeilen = antwort.body?.zeilen ?? []
check('Es stehen Menschen darin', zeilen.length > 0, `${zeilen.length} Zeilen`)

check('Jede Zeile hat eine Personalnummer',
  zeilen.length > 0 && zeilen.every(z => z.personalnummer),
  zeilen.filter(z => !z.personalnummer).map(z => z.name).join(', ') || 'alle vorhanden')

const mitStunden = zeilen.filter(z => z.stundenGesamt > 0)
check('Und Stunden, die wirklich gestempelt wurden',
  mitStunden.length > 0,
  `${mitStunden.length} von ${zeilen.length} mit Stunden`)

const mitZuschlag = zeilen.filter(z => z.zuschlaegeGesamt > 0)
check('Zuschläge entstehen aus diesen Zeiten',
  mitZuschlag.length > 0,
  `${mitZuschlag.length} Personen mit Zuschlag`)

/*
 * Der Punkt, an dem der alte Export scheiterte. Ein Lohnbüro bucht
 * steuerfreie und steuerpflichtige Zuschläge auf verschiedene Lohnarten;
 * zusammengeworfen muss es die Trennung selbst nachbauen — aus Zahlen, die
 * es nicht hat.
 */
check('Steuerfrei und steuerpflichtig stehen getrennt',
  zeilen.every(z => 'zuschlaegeSteuerfrei' in z && 'zuschlaegeSteuerpflichtig' in z),
  'beide Spalten vorhanden')

/*
 * §276 Und je Art, nicht nur in der Summe. „Nachtzuschlag steuerfrei" und
 * „Nachtzuschlag steuerpflichtig" sind im Lohnprogramm zwei Lohnarten; aus
 * einer Gesamtsumme ist nicht zu gewinnen, welcher Teil woher stammt.
 */
const ARTEN = ['Nacht', 'Sonntag', 'Feiertag']
check('Jede begünstigte Zuschlagsart ist einzeln aufgeteilt',
  zeilen.length > 0 && ARTEN.every(a =>
    `zuschlag${a}Frei` in zeilen[0] && `zuschlag${a}Pflichtig` in zeilen[0]),
  ARTEN.map(a => `${a}: ${zeilen[0]?.[`zuschlag${a}Frei`]} frei / `
    + `${zeilen[0]?.[`zuschlag${a}Pflichtig`]} pflichtig`).join(' · '))

check('Und die Einzelteile ergeben die beiden Summen',
  zeilen.every(z => {
    const frei = z.zuschlagNachtFrei + z.zuschlagSonntagFrei + z.zuschlagFeiertagFrei
    const pflichtig = z.zuschlagNachtPflichtig + z.zuschlagSonntagPflichtig
      + z.zuschlagFeiertagPflichtig + z.zuschlagSamstag + z.zuschlagSonstige
    return Math.abs(frei - z.zuschlaegeSteuerfrei) < 0.02
      && Math.abs(pflichtig - z.zuschlaegeSteuerpflichtig) < 0.02
  }),
  'sonst stimmt die Datei in sich selbst nicht')

check('Und die beiden ergeben zusammen den Gesamtbetrag',
  zeilen.every(z =>
    Math.abs((z.zuschlaegeSteuerfrei + z.zuschlaegeSteuerpflichtig) - z.zuschlaegeGesamt) < 0.02),
  mitZuschlag[0]
    ? `${mitZuschlag[0].zuschlaegeSteuerfrei} + ${mitZuschlag[0].zuschlaegeSteuerpflichtig}`
      + ` = ${mitZuschlag[0].zuschlaegeGesamt}`
    : 'keine Zuschläge im Monat')

// ── §274 Die Grenze ────────────────────────────────────────────────────────
console.log('\n=== §274 Es ist KEINE Abrechnung ===')

/*
 * Die Gegenprobe zur Zusage. Taucht hier eines dieser Felder auf, ist aus
 * der Übergabe eine Abrechnung geworden — und die darf ohne
 * ITSG-Systemprüfung nicht ausgeliefert werden.
 */
const VERBOTEN = [
  'lohnsteuer', 'netto', 'brutto', 'sozialversicherung', 'kirchensteuer',
  'rentenversicherung', 'auszahlung', 'solidaritaetszuschlag',
]
const felderRoh = JSON.stringify(zeilen[0] ?? {}).toLowerCase()
for (const feld of VERBOTEN) {
  check(`Kein Feld „${feld}" in der Übergabe`,
    !felderRoh.includes(feld),
    'Ohne ITSG-Systemprüfung wird nicht abgerechnet')
}

// ── §275 Die Datei ─────────────────────────────────────────────────────────
console.log('\n=== §275 Die Datei, die beim Lohnbüro ankommt ===')

const datei = await fetch(`${BASIS}/api/lohnuebergabe?jahr=${jahr}&monat=${monat}&format=csv`, {
  headers: { Cookie: leitung },
})
/*
 * Die ROHEN Bytes, nicht der dekodierte Text.
 *
 * `response.text()` entfernt ein führendes Byte-Order-Mark beim Dekodieren —
 * so will es der Standard. Die erste Fassung dieser Prüfung las deshalb ein
 * Anführungszeichen und meldete ein fehlendes BOM, das sehr wohl da war.
 * Excel liest keine dekodierten Zeichenketten, sondern Bytes; also wird hier
 * gemessen, was Excel sieht.
 */
const rohe = Buffer.from(await datei.arrayBuffer())
const text = rohe.toString('utf8')

check('Sie wird als Datei geliefert', datei.status === 200
  && (datei.headers.get('content-type') ?? '').includes('text/csv'),
  `HTTP ${datei.status}, ${datei.headers.get('content-type')}`)

check('Mit einem Namen, unter dem man sie wiederfindet',
  /filename="lohnuebergabe-.+-\d{4}-\d{2}\.csv"/.test(datei.headers.get('content-disposition') ?? ''),
  datei.headers.get('content-disposition'))

check('Sie beginnt mit den drei Bytes, die Excel UTF-8 lesen lassen',
  rohe[0] === 0xEF && rohe[1] === 0xBB && rohe[2] === 0xBF,
  `erste Bytes: ${[...rohe.subarray(0, 3)].map(b => b.toString(16).toUpperCase()).join(' ')}`)

/*
 * Und die Gegenprobe dazu: ein Umlaut muss unversehrt ankommen. Ohne BOM
 * liest eine deutsche Excel-Installation die Datei als Westeuropäisch und
 * macht aus „Zuschläge" ein „ZuschlÃ¤ge" — auffällig genug, dass es jemand
 * meldet, aber erst beim Kunden.
 */
check('Und Umlaute stehen unversehrt darin',
  text.includes('Zuschläge gesamt') && !text.includes('Ã'),
  'sonst liest Excel die Datei als Westeuropäisch')

check('Spalten mit Semikolon, Zahlen mit Komma',
  text.includes(';') && /\d,\d\d/.test(text) && !/\d\.\d\d;/.test(text),
  'sonst fällt die Datei in einer deutschen Excel-Installation falsch')

/*
 * „480min / 120.00€" in einer Zelle war der schlimmste Teil des alten
 * Exports: Das ist keine Zahl, sondern ein Satz. Weder Excel noch DATEV
 * können damit rechnen.
 */
check('Keine Zelle enthält zwei Zahlen und eine Einheit',
  !/min\s*\//.test(text) && !text.includes('€'),
  'jede Zahl steht allein in ihrer Zelle')

/** Zerlegt wie ein CSV-Leser — Semikolons in Anführungszeichen trennen nicht. */
const felder = (zeile) => {
  const aus = []
  let feld = '', inAnfuehrung = false
  for (let i = 0; i < zeile.length; i++) {
    const c = zeile[i]
    if (inAnfuehrung) {
      if (c === '"' && zeile[i + 1] === '"') { feld += '"'; i++ }
      else if (c === '"') inAnfuehrung = false
      else feld += c
    } else if (c === '"') inAnfuehrung = true
    else if (c === ';') { aus.push(feld); feld = '' }
    else feld += c
  }
  aus.push(feld)
  return aus
}

const reihen = text.replace(/^﻿/, '').split('\r\n').filter(Boolean)
const ueberschriften = felder(reihen[1] ?? '')
check('Jede Zeile hat so viele Werte wie es Überschriften gibt',
  reihen.slice(2).every(r => felder(r).length === ueberschriften.length),
  `${ueberschriften.length} Spalten, ${reihen.length - 2} Zeilen`)

check('Eine Zeile Kopf, eine Zeile Überschriften, dann die Menschen',
  reihen.length === zeilen.length + 2,
  `${reihen.length} Reihen bei ${zeilen.length} Personen`)

// ── §275 Was vorher gesagt wird ────────────────────────────────────────────
console.log('\n=== §275 Mängel werden benannt, nicht verschwiegen ===')

check('Die Antwort führt eine Mängelliste',
  Array.isArray(antwort.body?.maengel),
  JSON.stringify(antwort.body?.maengel ?? null))

check('Und sie ist leer, solange nichts fehlt',
  (antwort.body?.maengel ?? []).length === 0,
  (antwort.body?.maengel ?? []).map(m => `${m.art}: ${m.betroffen.join(', ')}`).join(' · ') || 'keine')

// ── Abschottung ────────────────────────────────────────────────────────────
console.log('\n=== §275 Wer das NICHT bekommt ===')

const ohne = await fetch(`${BASIS}/api/lohnuebergabe?jahr=${jahr}&monat=${monat}`)
check('Ohne Anmeldung gibt es nichts', ohne.status === 401 || ohne.status === 403,
  `HTTP ${ohne.status}`)

/*
 * Die Gegenprobe zur Rollenregel, und die wichtigste Prüfung hier.
 *
 * Die Zuschlagsübersicht blendet Beträge für eine Standortleitung aus. Wäre
 * diese Datei trotzdem für sie zu holen, hinge die ganze Regel an der
 * Bildschirmanzeige — und wer die Adresse kennt, umginge sie mit einem
 * einzigen Aufruf. Genau so sieht ein Datenleck aus, das niemandem auffällt:
 * Die Oberfläche sagt nein, die Schnittstelle ja.
 */
const standortleitung = await login(STANDORTLEITUNG)
const alsLeitung = await hole(standortleitung, `/api/lohnuebergabe?jahr=${jahr}&monat=${monat}`)
check('Eine Standortleitung bekommt die Übergabe NICHT',
  alsLeitung.status === 403,
  `HTTP ${alsLeitung.status} — die Datei führt Beträge je Person`)

check('Und auch die Datei nicht',
  (await fetch(`${BASIS}/api/lohnuebergabe?jahr=${jahr}&monat=${monat}&format=csv`,
    { headers: { Cookie: standortleitung } })).status === 403,
  'sonst hinge die Regel allein an der Bildschirmanzeige')

const unsinn = await hole(leitung, `/api/lohnuebergabe?jahr=${jahr}&monat=13`)
check('Ein Monat 13 wird abgewiesen', unsinn.status === 400, unsinn.body?.error)

const ohneZeitraum = await hole(leitung, '/api/lohnuebergabe')
check('Und ohne Zeitraum ebenfalls', ohneZeitraum.status === 400, ohneZeitraum.body?.error)

/*
 * Die Mandantentrennung. Eine Datei ist schneller weitergereicht als eine
 * Bildschirmseite — wenn hier die Stunden eines fremden Betriebs auftauchen,
 * ist das ein Datenschutzvorfall und kein Schönheitsfehler.
 */
const fremd = await login(FREMD)
const fremdAntwort = await hole(fremd, `/api/lohnuebergabe?jahr=${jahr}&monat=${monat}`)
const unsereNamen = new Set(zeilen.map(z => z.name))
const fremdeNamen = (fremdAntwort.body?.zeilen ?? []).map(z => z.name)
check('Ein anderer Mandant sieht keinen unserer Menschen',
  fremdeNamen.every(n => !unsereNamen.has(n)),
  fremdeNamen.filter(n => unsereNamen.has(n)).join(', ') || 'keine Überschneidung')

// ── §275 Die Übersicht, aus der die Übergabe entsteht ──────────────────────
console.log('\n=== §275 Die Zuschlagsübersicht trägt mehrere Standorte ===')

/*
 * Der Fund vom 01.11.2026: `/api/surcharges` verlangte EINEN Standort und
 * antwortete einer Geschäftsführung — die an keinem hängt — mit HTTP 400.
 * Die Seite zeigte „0 Mitarbeiter · Keine Einträge". Ausgerechnet dieser
 * Rolle sind die Beträge vorbehalten; sie konnte die Seite nicht öffnen.
 */
const uebersichtGf = await hole(leitung, `/api/surcharges?year=${jahr}&month=${monat}`)
check('Die Geschäftsführung bekommt die Übersicht überhaupt',
  uebersichtGf.status === 200,
  `HTTP ${uebersichtGf.status} ${uebersichtGf.body?.error ?? ''}`)
check('Und sie ist nicht leer',
  (uebersichtGf.body?.rows ?? []).length > 0,
  `${(uebersichtGf.body?.rows ?? []).length} Zeilen`)

const uebersichtLeitung = await hole(standortleitung, `/api/surcharges?year=${jahr}&month=${monat}`)
check('Die Standortleitung bekommt sie weiterhin',
  uebersichtLeitung.status === 200 && (uebersichtLeitung.body?.rows ?? []).length > 0,
  `HTTP ${uebersichtLeitung.status}, ${(uebersichtLeitung.body?.rows ?? []).length} Zeilen`)

/*
 * Und die Gegenprobe zum Zusammenfassen: ein Betrieb mit mehreren Standorten
 * muss mehr als einen davon sehen. Mit der alten Fassung war das gar nicht
 * möglich — eine Prüfung nur am Beispielbetrieb (ein Standort) hätte den
 * Fehler nicht bemerkt.
 */
const mehrfach = await hole(fremd, `/api/surcharges?year=${jahr}&month=${monat}`)
check('Ein Betrieb mit mehreren Standorten sieht sie alle',
  (mehrfach.body?.standorte ?? 0) > 1,
  `${mehrfach.body?.standorte} Standorte, ${(mehrfach.body?.rows ?? []).length} Zeilen`)

check('Jeder Mensch steht dabei nur einmal darin',
  (() => {
    const namen = (mehrfach.body?.rows ?? []).map(r => r.employeeId)
    return namen.length === new Set(namen).size
  })(),
  'wer an zwei Standorten arbeitet, ist trotzdem eine Person')

/*
 * Und das Bundesland wird nur genannt, wenn es eindeutig ist. „Feiertage
 * nach Bundesland Bayern" über drei Länder hinweg wäre eine Behauptung, die
 * für zwei davon falsch ist — und Feiertagszuschläge hängen daran.
 */
/*
 * §276 Und die Zahl auf dem Bildschirm ist dieselbe wie die in der Datei.
 *
 * Der Fund vom 01.11.2026: Sie waren es nicht. Die Übersicht rechnete mit
 * dem Vorgabe-Stundenlohn aus dem Zuschlagsregelwerk (21,50 €), die
 * Abrechnung und damit die Übergabe mit dem Grundlohn des Menschen
 * (21,98 €). Für Elif Demir standen 231,93 € auf dem Bildschirm und
 * 237,12 € in der Datei — dieselbe Nachtarbeit, derselbe Monat.
 *
 * Welche Zahl stimmt, sieht man ihnen nicht an. Ausgezahlt wird die aus der
 * Abrechnung; die Anzeige folgt ihr jetzt. Diese Prüfung ist das Band
 * zwischen beiden: Reißt es, stehen wieder zwei Wahrheiten da.
 */
/*
 * §329 Der Bildschirm zeigt je Mensch die Summe, die die Schnittstelle liefert (`gesamt`) — gebildet wie in der
 * Abrechnung. Vorher zählte die Seite die ungerundeten Beträge der Regeln selbst zusammen; das stand hier nach.
 * Wer keine Zuschläge hatte, steht in der Übersicht nicht — für ihn nennt der Bildschirm nichts, also null.
 */
const uebersichtBetrag = (name) => {
  const r = (uebersichtGf.body?.rows ?? []).find(x => x.employeeName === name)
  return r ? r.gesamt : 0
}
/*
 * §328 Verglichen wird, was DASTEHT — nicht die ungerundete Zahl dahinter.
 *
 * Hier stand: Abweichung, sobald |Datei − Summe der Schnittstelle| ≥ 0,005. Die Datei ist auf den Cent
 * gerundet, die Schnittstelle liefert ungerundet — an einem halben Cent liegen die beiden also GENAU 0,005
 * auseinander, auch wenn Bildschirm und Datei dieselbe Zahl nennen. Am 09.12.2026 ergaben die Testdaten zum
 * ersten Mal so einen Betrag (ein Nachtzuschlag von 8,475 €): Bildschirm 8,48 €, Datei 8,48 — und die Prüfung
 * rot. In der anderen Richtung hätte sie geschwiegen: Datei 8,47, Bildschirm 8,48 € sind ungerundet 0,00499…
 * Abstand, also „gleich". Die Schwelle prüfte an genau der Stelle das Falsche, um die es geht.
 *
 * Der Bildschirm zeigt die Summe mit `formatEuros` (`src/lib/surcharge-engine.ts`); dieselbe Formel steht hier.
 */
const wieAufDemBildschirm = betrag => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(betrag)
const abweichungen = zeilen
  .map(z => ({ name: z.name, datei: wieAufDemBildschirm(z.zuschlaegeGesamt), bildschirm: wieAufDemBildschirm(uebersichtBetrag(z.name)) }))
  .filter(x => x.datei !== x.bildschirm)

check('Jede Zeile der Übersicht trägt ihre Summe — die Seite rechnet sie nicht selbst',
  (uebersichtGf.body?.rows ?? []).length > 0 && (uebersichtGf.body?.rows ?? []).every(r => typeof r.gesamt === 'number'),
  (uebersichtGf.body?.rows ?? []).filter(r => typeof r.gesamt !== 'number').map(r => r.employeeName).join(', ') || 'alle')
check('Bildschirm und Übergabedatei nennen denselben Betrag — auf den Cent',
  zeilen.length > 0 && abweichungen.length === 0,
  abweichungen.map(a => `${a.name}: Datei ${a.datei}, Bildschirm ${a.bildschirm}`).join(' · ') || 'alle gleich')
check('GEGENPROBE: Der Vergleich schlägt an, wenn ein Cent fehlt — und bleibt still an einem halben Cent, den beide gleich runden',
  wieAufDemBildschirm(8.47) !== wieAufDemBildschirm(8.475) && wieAufDemBildschirm(8.48) === wieAufDemBildschirm(8.475)
    && wieAufDemBildschirm(237.11) !== wieAufDemBildschirm(237.12))

check('Über mehrere Standorte wird kein einzelnes Bundesland behauptet',
  (mehrfach.body?.standorte ?? 0) <= 1 || mehrfach.body?.bundesland === undefined,
  `Bundesland: ${mehrfach.body?.bundesland ?? '— (richtig, mehrere Standorte)'}`)

// ══ §329 Der halbe Cent und die Summe aus zwei Arten — im EIGENEN Haus, von Hand vorgerechnet ══════════════
console.log('\n=== §329 Runden: ein eigenes Haus, drei eigene Beschäftigte, jede Zahl von Hand vorgerechnet ===')
/*
 * WARUM ES DAS BRAUCHT
 * Alles oben rechnet mit den Testdaten des Beispielbetriebs, und die verschieben sich jeden Tag um eine Minute.
 * Ob darunter ein Zuschlag von genau einem halben Cent ist oder ein Mensch mit zwei Zuschlagsarten, entscheidet
 * der Kalender: Am 09.12.2026 war es zum ersten Mal so weit — nach fünf Wochen, in denen die Prüfung die Stelle
 * nie gesehen hatte, um die es geht. Eine Prüfung, die an den Daten des Tages hängt, ist an manchen Tagen eine
 * andere Prüfung. Hier steht der Fall deshalb fest:
 *
 *   Ein eigenes Haus mit einem eigenen Regelwerk — zwei Regeln, keine für Feiertage (kein Kalender redet mit):
 *     Nachtzuschlag  20:00–06:00   25 %    (Art „Nacht")
 *     Spätzulage     14:00–20:00   50 %    (Art „Sonstige")
 *
 *   HALBERCENT   22,60 €/h · drei Dienste 20:00–20:30, je 30 Minuten Nacht
 *     je Dienst   30/60 × 22,60 × 25 % = 2,825 €
 *     im Monat    3 × 2,825 = 8,475 €  →  8,48 €   (der halbe Cent, aus drei Tagen summiert)
 *     steuerfrei  22,60 × 1,5 h × 25 % = 8,475 €  →  frei 8,48 €, pflichtig 0,00 €
 *
 *   ABGERUNDET   18,00 €/h · ein Dienst 20:00–20:17, 17 Minuten Nacht
 *     im Monat    17/60 × 18 × 25 % = 1,275 €  →  1,28 €
 *     Diesen halben Cent rundete die alte Schreibweise AB (im Rechner liegt 1,275 knapp darunter): In der Datei
 *     stand 1,27, auf dem Bildschirm 1,28 €. Der Fall ist mit dem Rechner gesucht — von den halben Cent bis
 *     100 € verfehlte sie 572.
 *
 *   ZWEIARTEN    20,00 €/h · ein Dienst 19:28–20:31: 32 Minuten Spätzulage, 31 Minuten Nacht
 *     Nacht       31/60 × 20 × 25 % = 2,58333 €  →  2,58 €
 *     Spätzulage  32/60 × 20 × 50 % = 5,33333 €  →  5,33 €
 *     Summe       2,58 + 5,33 = 7,91 €   — erst zusammengezählt und dann gerundet wären es 7,92 €
 */
const prisma = new PrismaClient()
const ORT = 'v-pruef-rundungshaus'
const REGELWERK = 'v-pruef-regelwerk'
const HALB = 'v-pruef-halbercent', ZWEI = 'v-pruef-zweiarten', AB = 'v-pruef-abgerundet'
const NAME_HALB = 'Rundung Halbercent (Prüfung)', NAME_ZWEI = 'Rundung Zweiarten (Prüfung)', NAME_AB = 'Rundung Abgerundet (Prüfung)'
const EIGENE = [HALB, ZWEI, AB]
async function rundungshausWeg() {
  await prisma.timeLog.deleteMany({ where: { employeeId: { in: EIGENE } } })
  await prisma.employeePayrollProfile.deleteMany({ where: { employeeId: { in: EIGENE } } })
  await prisma.employee.deleteMany({ where: { id: { in: EIGENE } } })
  await prisma.surchargeRuleSet.deleteMany({ where: { id: REGELWERK } })
  await prisma.location.deleteMany({ where: { id: ORT } })
}
for (const ereignis of ['uncaughtException', 'unhandledRejection']) {
  process.on(ereignis, async fehler => {
    console.error('✗ Die Prüfung ist abgebrochen:', fehler)
    await rundungshausWeg().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    process.exit(1)
  })
}
await rundungshausWeg()
const kundeId = (await prisma.user.findUnique({ where: { email: GESCHAEFTSFUEHRUNG }, select: { customerId: true } }))?.customerId
await prisma.location.create({ data: { id: ORT, customerId: kundeId, name: 'Rundungshaus (Prüfung)', address: 'Prüfweg 329', city: 'Berlin', state: 'BE', adminId: 'v-pruefung' } })
await prisma.surchargeRuleSet.create({
  data: {
    id: REGELWERK, customerId: kundeId, locationId: ORT, name: 'Regelwerk der Rundungsprüfung', onboardingCompleted: true,
    rules: {
      create: [
        { name: 'Nachtzuschlag', type: 'night', timeStart: '20:00', timeEnd: '06:00', daysOfWeek: [], rateType: 'percent', rateValue: 25, priority: 0, sortOrder: 0 },
        { name: 'Spätzulage', type: 'custom', timeStart: '14:00', timeEnd: '20:00', daysOfWeek: [], rateType: 'percent', rateValue: 50, priority: 1, sortOrder: 1 },
      ],
    },
  },
})
for (const [id, name, lohn, nummer] of [[HALB, NAME_HALB, 22.6, '90329'], [ZWEI, NAME_ZWEI, 20, '90330'], [AB, NAME_AB, 18, '90331']]) {
  await prisma.employee.create({ data: { id, name, email: `${id}@pruefung.test`, role: 'Fachkraft', position: 'Fachkraft', weeklyHours: 40, joinedAt: '2024-01-01', locationId: ORT, customerId: kundeId } })
  await prisma.employeePayrollProfile.create({ data: { employeeId: id, customerId: kundeId, personalnummer: nummer, lohnart: 'stunde', stundenlohn: lohn } })
}
const tagImVormonat = n => `${jahr}-${String(monat).padStart(2, '0')}-${String(n).padStart(2, '0')}`
const stempeln = (employeeId, tag, clockIn, clockOut, minuten) => prisma.timeLog.create({
  data: { employeeId, locationId: ORT, date: tagImVormonat(tag), clockIn, clockOut, totalMinutes: minuten, breakMinutes: 0, quelle: 'app' },
})
// Absichtlich NICHT in der Reihenfolge der Tage angelegt: Die Summe darf nicht an der Reihenfolge hängen.
await stempeln(HALB, 12, '20:00', '20:30', 30)
await stempeln(HALB, 10, '20:00', '20:30', 30)
await stempeln(HALB, 11, '20:00', '20:30', 30)
await stempeln(ZWEI, 10, '19:28', '20:31', 63)
await stempeln(AB, 10, '20:00', '20:17', 17)

const rDatei = await hole(leitung, `/api/lohnuebergabe?jahr=${jahr}&monat=${monat}`)
const rSicht = await hole(leitung, `/api/surcharges?year=${jahr}&month=${monat}`)
const inDatei = name => (rDatei.body?.zeilen ?? []).find(z => z.name === name) ?? {}
const aufSchirm = name => (rSicht.body?.rows ?? []).find(r => r.employeeName === name) ?? {}
const regelBetrag = (name, regel) => (aufSchirm(name).byRule ?? []).find(b => b.ruleName === regel)?.euros
const inCent = betrag => (typeof betrag === 'number' ? Math.round(betrag * 100) : NaN)

let zDatei = inDatei(NAME_HALB), zSchirm = aufSchirm(NAME_HALB)
check('Der halbe Cent: drei Dienste zu je 2,825 € sind 8,48 € — in der Datei für das Lohnbüro',
  rDatei.status === 200 && zDatei.zuschlaegeGesamt === 8.48 && zDatei.nachtStunden === 1.5,
  `Zuschläge gesamt ${zDatei.zuschlaegeGesamt}, Nachtstunden ${zDatei.nachtStunden}`)
check('… und auf dem Bildschirm: dieselben 8,48 €',
  rSicht.status === 200 && zSchirm.gesamt === 8.48 && Math.abs(regelBetrag(NAME_HALB, 'Nachtzuschlag') - 8.475) < 1e-9,
  `Summe ${zSchirm.gesamt}, Nachtzuschlag ungerundet ${regelBetrag(NAME_HALB, 'Nachtzuschlag')}`)
check('Steuerfrei und steuerpflichtig ergeben zusammen den Zuschlag — auch wenn die Grenze selbst auf dem halben Cent liegt (8,475 €)',
  zDatei.zuschlagNachtFrei === 8.48 && zDatei.zuschlagNachtPflichtig === 0 && zDatei.zuschlaegeSteuerfrei === 8.48 && zDatei.zuschlaegeSteuerpflichtig === 0
    && inCent(zDatei.zuschlagNachtFrei) + inCent(zDatei.zuschlagNachtPflichtig) === inCent(zDatei.zuschlaegeGesamt),
  `frei ${zDatei.zuschlagNachtFrei}, pflichtig ${zDatei.zuschlagNachtPflichtig}`)

zDatei = inDatei(NAME_AB); zSchirm = aufSchirm(NAME_AB)
check('Ein halber Cent, den die alte Rundung ABrundete: 17 Minuten Nacht zu 18 € sind 1,275 € — in der Datei 1,28, nicht 1,27',
  zDatei.zuschlaegeGesamt === 1.28 && inCent(zDatei.zuschlagNachtFrei) + inCent(zDatei.zuschlagNachtPflichtig) === 128,
  `Zuschläge gesamt ${zDatei.zuschlaegeGesamt} (frei ${zDatei.zuschlagNachtFrei}, pflichtig ${zDatei.zuschlagNachtPflichtig})`)
check('… und auf dem Bildschirm dieselben 1,28 € — vor §329 standen hier zwei Zahlen für denselben Zuschlag',
  zSchirm.gesamt === 1.28 && Math.round(1.275 * 100) === 127, `Summe ${zSchirm.gesamt}`)

zDatei = inDatei(NAME_ZWEI); zSchirm = aufSchirm(NAME_ZWEI)
check('Zwei Zuschlagsarten: In der Datei stehen Nacht 2,58 € und Sonstige 5,33 € — zusammen 7,91 €',
  inCent(zDatei.zuschlagNachtFrei) + inCent(zDatei.zuschlagNachtPflichtig) === 258 && zDatei.zuschlagSonstige === 5.33 && zDatei.zuschlaegeGesamt === 7.91,
  `Nacht ${zDatei.zuschlagNachtFrei} + ${zDatei.zuschlagNachtPflichtig}, Sonstige ${zDatei.zuschlagSonstige}, gesamt ${zDatei.zuschlaegeGesamt}`)
check('… und der Bildschirm nennt dieselbe Summe: 7,91 € — die Summe der gerundeten Zeilen, wie in der Abrechnung',
  zSchirm.gesamt === 7.91, `Summe ${zSchirm.gesamt}`)
const ungerundet = (regelBetrag(NAME_ZWEI, 'Nachtzuschlag') ?? NaN) + (regelBetrag(NAME_ZWEI, 'Spätzulage') ?? NaN)
check('GEGENPROBE: Erst zusammengezählt und dann gerundet — die alte Rechnung der Seite — wären es 7,92 €; die beiden Regeln sind einzeln, was vorgerechnet ist',
  Math.round(ungerundet * 100 + 1e-7) === 792 && Math.abs(regelBetrag(NAME_ZWEI, 'Nachtzuschlag') - 31 / 60 * 20 * 0.25) < 1e-9
    && Math.abs(regelBetrag(NAME_ZWEI, 'Spätzulage') - 32 / 60 * 20 * 0.5) < 1e-9, `ungerundet zusammen ${ungerundet}`)
const alleMenschen = (rDatei.body?.zeilen ?? []).map(z => ({ name: z.name, datei: inCent(z.zuschlaegeGesamt), schirm: inCent((rSicht.body?.rows ?? []).find(r => r.employeeName === z.name)?.gesamt ?? 0) }))
check('Mit dem eigenen Haus dabei: Für JEDEN Menschen nennen Bildschirm und Datei denselben Cent',
  alleMenschen.length >= 3 && alleMenschen.every(a => a.datei === a.schirm), alleMenschen.filter(a => a.datei !== a.schirm).map(a => `${a.name}: Datei ${a.datei}, Bildschirm ${a.schirm}`).join(' · ') || `${alleMenschen.length} Menschen`)

await rundungshausWeg()
check('Endzustand: Vom eigenen Haus ist nichts mehr da',
  await prisma.location.count({ where: { id: ORT } }) === 0 && await prisma.employee.count({ where: { id: { in: EIGENE } } }) === 0
    && await prisma.timeLog.count({ where: { employeeId: { in: EIGENE } } }) === 0 && await prisma.surchargeRuleSet.count({ where: { id: REGELWERK } }) === 0
    && await prisma.employeePayrollProfile.count({ where: { employeeId: { in: EIGENE } } }) === 0)
await prisma.$disconnect()

const fehlschlaege = bilanz()
process.exit(fehlschlaege > 0 ? 1 : 0)
