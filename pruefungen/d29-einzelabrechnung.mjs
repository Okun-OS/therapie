// Nachweis D29 (§342): Die einzelne Abrechnung von Hand — am laufenden Programm.
//
//     node --env-file=.env pruefungen/d29-einzelabrechnung.mjs
//
// WORUM ES GEHT
// Zu einer Abrechnung führen zwei Wege: der Lohnlauf („Abrechnung vorbereiten")
// und die einzelne Abrechnung von Hand (`POST /api/payroll`). Der zweite nahm
// aus den Lohn-Stammdaten nur einen Teil — die Beschäftigungsart gehörte nicht
// dazu. Gemessen am 09.12.2026: Stammdaten „Minijob, 550 €, Pauschsteuer" —
// von Hand 116,33 € Abzug und 433,67 € netto, im Lauf 19,80 € und 530,20 €.
// Dazu: kein Abrechnungsmonat, keine Umlagen, kein Teilmonat; an einer
// Pfändung, einer Einmalzahlung, einer Korrektur, der Altersvorsorge und der
// Kurzarbeit rechnete der Weg vorbei; gespeichert wurde nur ein Teil der
// Felder, und was ein Entwurf des Laufs sonst trug, blieb daneben stehen.
//
// WAS HIER GEPRÜFT WIRD
//
//   A  Minijob: von Hand wie im Lauf — an den Sätzen des Gesetzes, und in
//      JEDER gespeicherten Spalte gleich.
//   B  Übergangsbereich und Regelfall (Sachsen, Kirchensteuer, Umlagen der
//      Kasse): jede Spalte gleich.
//   C  Was eingegeben ist, gilt — und steht als Abweichung an der Abrechnung.
//   D  Was nur der Lauf rechnen kann, lehnt der Weg ab — jede der sechs Lagen,
//      ohne etwas zu schreiben; und der Lauf berücksichtigt sie wirklich.
//   E  Kein Feld des Entwurfs davor bleibt stehen — auf beiden Wegen.
//   F  Die Vorschau schreibt nichts und zeigt, was danach gespeichert wird.
//   G  Teilmonat: halbes Gehalt, wie im Lauf.
//   H  Der Lauf rechnet einen von Hand gerechneten Entwurf neu — und sagt es.
//   I  Hinweise zum Betrieb: ergänzt, nicht verdoppelt, nichts entfernt; ohne
//      Kasse an der Person geht nichts an den Betrieb.
//   J  Ohne Lohn-Stammdaten: Es steht da, als was gerechnet wurde.
//   K  Wer es nicht darf, bekommt auch keine Vorschau — und der Absender
//      bestimmt nicht, was herauskommt (bis §342 stand das in `d9`).
//
// DER FALL — fest für Dezember 2026, unabhängig vom Tag des Laufs
// Zwei eigene Personen (eine mit, eine ohne Lohn-Stammdaten) und eine eigene
// Krankenkasse mit eigenen Umlagesätzen. Am Ende ist alles restlos entfernt.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (eigene Personen, eigene Kasse, jede Lage selbst
// hergestellt und wieder entfernt), nichts Gedeckeltes zählen (verglichen
// werden Beträge auf den Cent, ganze Sätze und ganze Zeilen), jede Fähigkeit
// mit Gegenprobe.

import { PrismaClient, Prisma } from '@prisma/client'
import { BASIS, pruefer, login, hole, sende, zuruecksetzen, lohnPerson } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const JAHR = 2026, MONAT = 12
const gf = await login('gf@rheinblick-reha.de')
const anna = await login('anna.fischer@rheinblick-reha.de')
const ich = (await hole(anna, '/api/auth/me')).body.user
const locationId = ich.locationId
const NAME = 'Einzelabrechnung (Prüfung)'
const NAME_OHNE = 'Einzelabrechnung ohne Stammdaten (Prüfung)'
const KASSE = 'Prüfkasse D29'
const KASSE_OHNE_SATZ = 'Prüfkasse D29 ohne Satz'
const ANZEIGE = 'D29 Kurzarbeit (Prüfung)'

async function aufraeumen() {
  const ids = (await prisma.employee.findMany({ where: { name: { in: [NAME, NAME_OHNE] } }, select: { id: true } })).map(e => e.id)
  await prisma.krankenkassensatz.deleteMany({ where: { kasse: { in: [KASSE, KASSE_OHNE_SATZ] } } })
  await prisma.payrollHinweis.deleteMany({ where: { employeeId: null, text: { contains: 'Prüfkasse D29' } } })
  await prisma.kurzarbeitMonat.deleteMany({ where: { employeeId: { in: ids } } })
  await prisma.kurzarbeit.deleteMany({ where: { bezeichnung: ANZEIGE } })
  if (ids.length === 0) return
  await prisma.pfaendung.deleteMany({ where: { employeeId: { in: ids } } })
  await prisma.bavVertrag.deleteMany({ where: { employeeId: { in: ids } } })
  await prisma.payrollHinweis.deleteMany({ where: { employeeId: { in: ids } } })
  await prisma.payrollEntry.deleteMany({ where: { employeeId: { in: ids } } })
  await prisma.payrollBonus.deleteMany({ where: { employeeId: { in: ids } } })
  await prisma.payrollCorrection.deleteMany({ where: { employeeId: { in: ids } } })
  await prisma.employeePayrollProfile.deleteMany({ where: { employeeId: { in: ids } } })
  await prisma.auditLog.deleteMany({ where: { entityId: { in: ids } } })
  await prisma.employee.deleteMany({ where: { id: { in: ids } } })
}
for (const ereignis of ['uncaughtException', 'unhandledRejection']) {
  process.on(ereignis, async fehler => {
    console.error('✗ Die Prüfung ist abgebrochen:', fehler)
    await aufraeumen().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    process.exit(1)
  })
}

await aufraeumen()
await zuruecksetzen(gf, [[JAHR, MONAT]])
const personId = await lohnPerson(gf, locationId, NAME)
const kundeId = (await prisma.employee.findUnique({ where: { id: personId }, select: { customerId: true } })).customerId

// Die Sätze der eigenen Kasse: U1 2,4 % (70 % Erstattung), U2 0,44 %.
const saetze = await sende(gf, '/api/payroll/umlagen', 'PUT', { kasse: KASSE, u1Satz: 2.4, u2Satz: 0.44, u1Erstattung: 70, gueltigAb: `${JAHR}-01-01` })
if (saetze.status !== 200) throw new Error(`Die Umlagesätze ließen sich nicht hinterlegen: HTTP ${saetze.status} ${JSON.stringify(saetze.body).slice(0, 200)}`)

/*
 * Die U1 hängt an der Größe des Betriebs (§3 AAG: bis 30 Beschäftigte), und die steht in der Datenbank, nicht in
 * dieser Prüfung. Die erste Fassung erwartete 2,4 % und war rot, weil der Betrieb der Entwicklungsdatenbank zu
 * groß ist — in BEIDEN Wegen stand 0,00 €, und das war richtig. Deshalb wird gelesen, was gilt, und die Zahl
 * daraus gebildet; dass die Sätze der Kasse ankommen, zeigt die U2, die für jeden Betrieb gilt.
 */
const u1Pflichtig = (await hole(gf, '/api/payroll/umlagen')).body?.betriebsgroesse?.u1Pflichtig === true
const u1 = entgelt => (u1Pflichtig ? Math.round(entgelt * 0.024 * 100) : 0)
console.log(`Der Betrieb nimmt an der U1 ${u1Pflichtig ? 'teil (2,4 % der eigenen Kasse)' : 'NICHT teil — erwartet werden 0,00 €'}.`)

const cent = n => Math.round(Number(n) * 100)
const euro = n => Number(n).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

async function stammdaten(anders = {}) {
  const r = await sende(gf, `/api/employees/${personId}/payroll-profile`, 'PUT', {
    personalnummer: '9029', steuerId: '20000000029', eintrittsdatum: '2024-03-01', austrittsdatum: '',
    steuerklasse: 1, kinderfreibetraege: 0, konfession: 'keine',
    bundesland: 'Berlin', versicherungsart: 'GKV', zusatzbeitrag: 2.9, krankenkasse: KASSE,
    hatKinder: true, kinderUnter25: 1,
    iban: 'DE02120300000000202051', kontoinhaber: NAME,
    elstamStand: `${JAHR}-12-01`, lohnart: 'monat', beschaeftigungsart: 'regulaer', monatsgehalt: 3000, pauschalsteuer: false,
    ...anders,
  })
  if (r.status !== 200) throw new Error(`Die Stammdaten ließen sich nicht setzen: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
}
const eintrag = (id = personId) => prisma.payrollEntry.findUnique({ where: { employeeId_year_month: { employeeId: id, year: JAHR, month: MONAT } } })
const hinweiseVon = async (id = personId) => prisma.payrollHinweis.findMany({ where: { employeeId: id, year: JAHR, month: MONAT }, orderBy: { id: 'asc' } })
const zumBetrieb = () => prisma.payrollHinweis.findMany({ where: { customerId: kundeId, employeeId: null, year: JAHR, month: MONAT }, orderBy: { id: 'asc' } })
/** Von Hand rechnen: nur, was in `maske` steht — alles andere soll aus den Stammdaten kommen. */
const vonHand = (maske = {}, id = personId) => sende(gf, '/api/payroll', 'POST', { employeeId: id, year: JAHR, month: MONAT, ...maske })
async function lauf() {
  const vorher = await eintrag()
  if (vorher && vorher.status !== 'draft') await sende(gf, '/api/payroll', 'PATCH', { id: vorher.id, status: 'draft' })
  return sende(gf, '/api/payroll/vorbereiten', 'POST', { year: JAHR, month: MONAT })
}
/** Den Entwurf und die Hinweise der Person entfernen — der nächste Schritt fängt bei null an. */
async function leeren(id = personId) {
  await prisma.payrollHinweis.deleteMany({ where: { employeeId: id, year: JAHR, month: MONAT } })
  await prisma.payrollEntry.deleteMany({ where: { employeeId: id, year: JAHR, month: MONAT } })
}

/*
 * Alle Spalten einer Abrechnung, aus dem Datenmodell gelesen — damit der Vergleich nicht an einer Liste hängt, die
 * jemand von Hand führt. (An so einer Liste hing der Fehler: Der Einzelweg führte seine eigene, und sie war kürzer.)
 */
const SPALTEN = Prisma.dmmf.datamodel.models.find(m => m.name === 'PayrollEntry').fields.filter(f => f.kind === 'scalar')
/** Was zwischen den beiden Wegen verschieden sein DARF: die Kennung, die Zeitstempel — und das Merkmal selbst. */
const NICHT_VERGLEICHEN = new Set(['id', 'createdAt', 'updatedAt', 'vonHand'])
const verschieden = (a, b) => SPALTEN.map(f => f.name).filter(n => !NICHT_VERGLEICHEN.has(n))
  .filter(n => JSON.stringify(a?.[n] ?? null) !== JSON.stringify(b?.[n] ?? null))
  .map(n => `${n}: ${JSON.stringify(a?.[n])} ≠ ${JSON.stringify(b?.[n])}`)

/** Beide Wege nacheinander, jeder von null an: erst von Hand, dann der Lauf. */
async function beideWege(maske = {}) {
  await leeren()
  const antwort = await vonHand(maske)
  const hand = await eintrag()
  const handHinweise = await hinweiseVon()
  await leeren()
  const l = await lauf()
  const imLauf = await eintrag()
  return { antwort, hand, handHinweise, lauf: l, imLauf, unterschiede: verschieden(hand, imLauf) }
}

// ══ A. Minijob ═══════════════════════════════════════════════════════════════
console.log('\n=== A. Minijob: von Hand wie im Lohnlauf ===')
await stammdaten({ beschaeftigungsart: 'minijob', monatsgehalt: 550, pauschalsteuer: true })
let w = await beideWege()
check('Von Hand, ohne etwas einzugeben: Die Abrechnung kommt aus den Stammdaten — Minijob, 550,00 €, 3,6 % Eigenanteil zur Rente (19,80 €), sonst kein Abzug, 530,20 € netto',
  w.antwort.status === 200 && w.hand?.beschaeftigungsart === 'minijob' && cent(w.hand.brutto) === 55000
    && cent(w.hand.rvAN) === 1980 && cent(w.hand.kvAN) === 0 && cent(w.hand.pvAN) === 0 && cent(w.hand.avAN) === 0
    && cent(w.hand.lohnsteuer) === 0 && cent(w.hand.totalDeductions) === 1980 && cent(w.hand.netto) === 53020,
  `HTTP ${w.antwort.status} ${w.antwort.body?.error ?? ''} · Art ${w.hand?.beschaeftigungsart} · AN ${w.hand?.rvAN}/${w.hand?.kvAN}/${w.hand?.pvAN}/${w.hand?.avAN} · netto ${w.hand?.netto}`)
check(`… beim Arbeitgeber 15 % Rente (82,50 €), 13 % Kranken (71,50 €) und 2 % Pauschsteuer (11,00 €) — und die Umlagen der Kasse: U2 0,44 % (2,42 €), Insolvenzgeld 0,15 % (0,83 €), U1 ${u1Pflichtig ? '2,4 % (13,20 €)' : '0,00 € (der Betrieb nimmt nicht teil)'}`,
  cent(w.hand?.rvAG) === 8250 && cent(w.hand?.kvAG) === 7150 && cent(w.hand?.pauschsteuerAG) === 1100
    && cent(w.hand?.umlageU1) === u1(550) && cent(w.hand?.umlageU2) === 242 && cent(w.hand?.insolvenzgeldUmlage) === 83,
  `AG ${w.hand?.rvAG}/${w.hand?.kvAG} · Pauschsteuer ${w.hand?.pauschsteuerAG} · Umlagen ${w.hand?.umlageU1}/${w.hand?.umlageU2}/${w.hand?.insolvenzgeldUmlage}`)
check('Der Lohnlauf rechnet dieselbe Person: In JEDER gespeicherten Spalte steht dasselbe wie von Hand',
  w.lauf.status === 200 && !!w.imLauf && w.unterschiede.length === 0 && SPALTEN.length > 60,
  `HTTP ${w.lauf.status} · ${SPALTEN.length} Spalten · ${w.unterschiede.join(' ‖ ').slice(0, 400)}`)
check('Verschieden ist nur das Merkmal: „von Hand" an der einen, nicht an der anderen',
  w.hand?.vonHand === true && w.imLauf?.vonHand === false, `von Hand ${w.hand?.vonHand} · im Lauf ${w.imLauf?.vonHand}`)
const mitAnderemLohn = await beideWege({ monthlyWage: 560 })
check('GEGENPROBE: Mit 560,00 € statt 550,00 € von Hand sieht der Vergleich den Unterschied — im Brutto, im Rentenbeitrag (20,16 €), im Netto',
  cent(mitAnderemLohn.hand?.rvAN) === 2016 && mitAnderemLohn.unterschiede.some(u => u.startsWith('brutto:'))
    && mitAnderemLohn.unterschiede.some(u => u.startsWith('rvAN:')) && mitAnderemLohn.unterschiede.some(u => u.startsWith('netto:')),
  mitAnderemLohn.unterschiede.join(' ‖ ').slice(0, 300))

// ══ B. Übergangsbereich und Regelfall ════════════════════════════════════════
console.log('\n=== B. Übergangsbereich und Regelfall: jede Spalte wie im Lauf ===')
await stammdaten({ monatsgehalt: 1200 })
w = await beideWege()
check('1.200,00 € im Monat: Übergangsbereich — von Hand wie im Lauf, in jeder Spalte; der Arbeitnehmeranteil ist vermindert (weniger als die halben 18,6 % zur Rente)',
  w.antwort.status === 200 && w.hand?.beschaeftigungsart === 'uebergangsbereich' && w.unterschiede.length === 0
    && cent(w.hand.rvAN) > 0 && cent(w.hand.rvAN) < 11160,
  `HTTP ${w.antwort.status} · Art ${w.hand?.beschaeftigungsart} · Rente AN ${w.hand?.rvAN} · ${w.unterschiede.join(' ‖ ').slice(0, 300)}`)

await stammdaten({ steuerklasse: 3, kinderfreibetraege: 1, konfession: 'ev', bundesland: 'Sachsen' })
// So, wie die Maske es schickt, wenn niemand das Bundesland anfasst: als leeres Feld.
w = await beideWege({ bundesland: '' })
check('3.000,00 €, Steuerklasse 3, evangelisch, Sachsen: von Hand wie im Lauf, in jeder Spalte — die U2 der Kasse steht da (0,44 %: 13,20 €)',
  w.antwort.status === 200 && w.hand?.beschaeftigungsart === 'regulaer' && w.unterschiede.length === 0
    && w.hand.taxClass === 3 && w.hand.churchTax === true
    && cent(w.hand.umlageU1) === u1(3000) && cent(w.hand.umlageU2) === 1320,
  `HTTP ${w.antwort.status} · Klasse ${w.hand?.taxClass} · Kirche ${w.hand?.churchTax} · Umlagen ${w.hand?.umlageU1}/${w.hand?.umlageU2} · ${w.unterschiede.join(' ‖ ').slice(0, 300)}`)
check('In Sachsen trägt der Arbeitnehmer 2,3 % zur Pflege (69,00 €) und der Arbeitgeber 1,3 % (39,00 €) — auch von Hand, obwohl die Maske das Bundesland leer mitschickt',
  w.hand?.bundesland === 'Sachsen' && cent(w.hand.pvAN) === 6900 && cent(w.hand.pvAG) === 3900,
  `Land ${JSON.stringify(w.hand?.bundesland)} · Pflege ${w.hand?.pvAN}/${w.hand?.pvAG}`)
check('GEGENPROBE: Außerhalb Sachsens wären es je 1,8 % (54,00 €) — so rechnete der Weg, solange das leere Feld als Eingabe galt',
  cent(3000 * 0.018) === 5400 && cent(w.hand?.pvAN) !== 5400)
check('An der Abrechnung steht, dass sie von Hand gerechnet ist — in ihrer eigenen Art —, und sonst kein Wort von einer Abweichung',
  w.handHinweise.filter(h => h.art === 'vonHand').length === 1
    && w.handHinweise.find(h => h.art === 'vonHand').text.includes('aus der Eingabe, nicht aus der Zeiterfassung')
    && w.handHinweise.find(h => h.art === 'vonHand').text.includes('rechnet der Lohnlauf sie neu')
    && !w.handHinweise.some(h => h.text.startsWith('Abweichend')),
  w.handHinweise.map(h => `${h.art}: ${h.text.slice(0, 60)}`).join(' ‖ '))

// ══ C. Was eingegeben ist, gilt ══════════════════════════════════════════════
console.log('\n=== C. Eingegeben gegen die Stammdaten ===')
await leeren()
const abweichend = await vonHand({ monthlyWage: 3400, taxClass: 1, churchTax: false })
let e = await eintrag()
let h = await hinweiseVon()
check('Steuerklasse 1, ohne Kirchensteuer und 3.400,00 € eingegeben: Gerechnet und gespeichert wird die Eingabe',
  abweichend.status === 200 && e?.taxClass === 1 && e.churchTax === false && cent(e.monthlyWage) === 340000 && cent(e.brutto) === 340000 && cent(e.kirchensteuer) === 0,
  `HTTP ${abweichend.status} ${abweichend.body?.error ?? ''} · Klasse ${e?.taxClass} · Kirche ${e?.churchTax} · Brutto ${e?.brutto}`)
const SATZ = 'Abweichend von den Lohn-Stammdaten: Steuerklasse 1 statt 3 · ohne Kirchensteuer statt mit · Monatsgehalt 3.400,00 € statt 3.000,00 €.'
check('… und an der Abrechnung steht, wo sie von den Stammdaten abweicht — ein Satz, jede Abweichung als „Eingabe statt Stammdaten"',
  h.filter(x => x.text.startsWith('Abweichend')).length === 1 && h.some(x => x.art === 'hinweis' && x.text === SATZ)
    && (abweichend.body?.hinweise ?? []).some(x => x.text === SATZ),
  h.map(x => `${x.art}: ${x.text.slice(0, 140)}`).join(' ‖ '))
check('Was NICHT eingegeben wurde, kommt weiter aus den Stammdaten: der Kinderfreibetrag, Sachsen, die Umlagen',
  e?.childCount === 1 && e.bundesland === 'Sachsen' && cent(e.umlageU2) === 1496 && cent(e.umlageU1) === u1(3400) && cent(e.pvAN) === 7820,
  `Kinder ${e?.childCount} · Land ${e?.bundesland} · U2 ${e?.umlageU2} (0,44 % von 3.400 € sind 14,96 €) · Pflege ${e?.pvAN} (2,3 % sind 78,20 €)`)

// ══ D. Was nur der Lohnlauf rechnen kann ═════════════════════════════════════
console.log('\n=== D. Der Weg lehnt ab, woran er vorbeirechnen würde ===')
await stammdaten()                    // 3.000,00 €, Klasse 1, Berlin
await leeren()
await lauf()
const ruhe = async () => ({ e: await eintrag(), h: (await hinweiseVon()).map(x => x.id).join(','), b: (await zumBetrieb()).map(x => x.id).join(',') })
/** Eine Lage: herstellen, von Hand → abgelehnt und nichts geschrieben; der Lauf berücksichtigt sie; entfernen, von Hand → geht. */
async function lage(titel, { herstellen, grund, imLauf, entfernen }) {
  await herstellen()
  const vorher = await ruhe()
  const abgelehnt = await vonHand({ monthlyWage: 9999 })
  const vorschau = await vonHand({ monthlyWage: 9999, vorschau: true })
  const nachher = await ruhe()
  check(`${titel}: Von Hand wird abgelehnt, mit dem Grund — auch schon die Vorschau`,
    abgelehnt.status === 409 && grund.test(abgelehnt.body?.error ?? '') && /nur „Abrechnung vorbereiten"/.test(abgelehnt.body?.error ?? '')
      && vorschau.status === 409 && vorschau.body?.error === abgelehnt.body?.error,
    `HTTP ${abgelehnt.status}/${vorschau.status} · ${abgelehnt.body?.error ?? JSON.stringify(abgelehnt.body).slice(0, 120)}`)
  check('… und nichts ist geschrieben: die Abrechnung in jeder Spalte dieselbe, dieselben Hinweise zur Person und zum Betrieb',
    !!vorher.e && JSON.stringify(vorher.e) === JSON.stringify(nachher.e) && vorher.h === nachher.h && vorher.b === nachher.b && cent(nachher.e.brutto) !== 999900,
    `Brutto ${vorher.e?.brutto} → ${nachher.e?.brutto} · Hinweise ${vorher.h === nachher.h} · Betrieb ${vorher.b === nachher.b}`)
  const l = await lauf()
  const gerechnet = await eintrag()
  check(`… der Lohnlauf berücksichtigt es: ${imLauf.was}`, l.status === 200 && imLauf.pruefe(gerechnet, l.body), `HTTP ${l.status} · ${imLauf.zeige(gerechnet, l.body)}`)
  await entfernen()
  const danach = await vonHand({ vorschau: true })
  check('GEGENPROBE: Ist es entfernt, rechnet der Weg wieder', danach.status === 200 && danach.body?.vorschau === true,
    `HTTP ${danach.status} ${danach.body?.error ?? ''}`)
  await lauf()
}

await lage('Eine Einmalzahlung (500,00 €)', {
  herstellen: async () => {
    const r = await sende(gf, '/api/payroll/einmalzahlung', 'POST', { employeeId: personId, jahr: JAHR, monat: MONAT, art: 'praemie', betrag: 500, bezeichnung: 'Prämie (Prüfung D29)' })
    if (r.status !== 200) throw new Error(`Einmalzahlung: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
  },
  grund: /für diesen Monat ist eine Einmalzahlung erfasst \(500,00 €\)/,
  imLauf: { was: 'Die 500,00 € stehen in der Abrechnung', pruefe: g => cent(g?.sonstigeBezuege) === 50000 && cent(g.brutto) === 350000, zeige: g => `Einmalzahlung ${g?.sonstigeBezuege} · Brutto ${g?.brutto}` },
  entfernen: () => prisma.payrollBonus.deleteMany({ where: { employeeId: personId } }),
})

let korrekturId
await lage('Eine Korrektur aus einem aufgerollten Monat', {
  herstellen: async () => {
    korrekturId = (await prisma.payrollCorrection.create({
      data: {
        employeeId: personId, employeeName: NAME, customerId: kundeId, locationId, jahr: JAHR, monat: 10, ausgleichJahr: JAHR, ausgleichMonat: MONAT,
        grund: 'Prüfung D29', werteAlt: {}, werteNeu: {}, differenzBrutto: 20, differenzNetto: 12.34, differenzLohnsteuer: 3, differenzSvAN: 4.66, differenzSvAG: 4.66, erstelltVon: 'Prüfung D29',
      },
    })).id
  },
  grund: /in diesem Monat wird eine Korrektur aus einem aufgerollten Monat ausgeglichen/,
  imLauf: { was: 'Die 12,34 € kommen zur Auszahlung hinzu', pruefe: g => cent(g?.korrekturNetto) === 1234 && cent(g.auszahlungsbetrag) === cent(g.netto) + 1234, zeige: g => `Korrektur ${g?.korrekturNetto} · Auszahlung ${g?.auszahlungsbetrag} · Netto ${g?.netto}` },
  entfernen: async () => {
    // Nach dem Lauf ist sie AUSGEGLICHEN — und steckt damit weiter in der Auszahlung. Auch dann wird abgelehnt.
    const jetzt = await prisma.payrollCorrection.findUnique({ where: { id: korrekturId } })
    const nochmal = await vonHand({ vorschau: true })
    check('… auch die schon ausgeglichene Korrektur sperrt: Sie steckt in der Auszahlung',
      jetzt?.status === 'ausgeglichen' && nochmal.status === 409 && /Korrektur/.test(nochmal.body?.error ?? ''),
      `Status ${jetzt?.status} · HTTP ${nochmal.status}`)
    await prisma.payrollCorrection.deleteMany({ where: { employeeId: personId } })
  },
})

await lage('Eine laufende Lohnpfändung', {
  herstellen: async () => {
    const r = await sende(gf, '/api/payroll/pfaendung', 'POST', { employeeId: personId, glaeubiger: 'Stadtkasse (Prüfung D29)', aktenzeichen: '12 M 29/26', zugestelltAm: '2026-03-10', forderung: 4000, unterhaltspflichten: 0 })
    if (!r.body?.pfaendung?.id) throw new Error(`Pfändung: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
  },
  grund: /es läuft eine Lohnpfändung/,
  imLauf: { was: 'Es wird einbehalten, und die Auszahlung ist um genau das kleiner', pruefe: g => cent(g?.pfaendungBetrag) > 0 && cent(g.auszahlungsbetrag) === cent(g.netto) - cent(g.pfaendungBetrag), zeige: g => `einbehalten ${g?.pfaendungBetrag} · Auszahlung ${g?.auszahlungsbetrag} · Netto ${g?.netto}` },
  entfernen: () => prisma.pfaendung.deleteMany({ where: { employeeId: personId } }),
})

await lage('Ein Vertrag zur betrieblichen Altersvorsorge (200,00 € im Monat)', {
  herstellen: async () => {
    const r = await sende(gf, '/api/payroll/bav', 'POST', { employeeId: personId, weg: 'direktversicherung', anbieter: 'Versicherer (Prüfung D29)', vertragsnummer: 'DV-29', monatsbetrag: 200, beginn: '2024-03-01' })
    if (!r.body?.vertrag?.id) throw new Error(`Altersvorsorge: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
  },
  grund: /es gibt einen Vertrag zur betrieblichen Altersvorsorge/,
  imLauf: { was: 'Die 200,00 € werden umgewandelt', pruefe: g => cent(g?.bavUmwandlung) === 20000 && cent(g.bavMinderungSteuer) === 20000, zeige: g => `Umwandlung ${g?.bavUmwandlung} · steuerfrei ${g?.bavMinderungSteuer}` },
  entfernen: () => prisma.bavVertrag.deleteMany({ where: { employeeId: personId } }),
})

await lage('Kurzarbeit in diesem Monat', {
  herstellen: async () => {
    const a = await sende(gf, '/api/payroll/kurzarbeit', 'POST', { bezeichnung: ANZEIGE, grund: 'wirtschaftlich', angezeigtAm: `${JAHR}-01-05`, aktenzeichen: 'KUG-D29', von: `${JAHR}-01-01`, locationId })
    if (!a.body?.anzeige?.id) throw new Error(`Kurzarbeit, Anzeige: HTTP ${a.status} ${JSON.stringify(a.body).slice(0, 200)}`)
    const m = await sende(gf, '/api/payroll/kurzarbeit', 'POST', { was: 'monat', kurzarbeitId: a.body.anzeige.id, employeeId: personId, jahr: JAHR, monat: MONAT, sollStunden: 160, istStunden: 80, sollEntgelt: 3000, istEntgelt: 1500 })
    if (m.status !== 200) throw new Error(`Kurzarbeit, Monat: HTTP ${m.status} ${JSON.stringify(m.body).slice(0, 200)}`)
  },
  grund: /für diesen Monat ist Kurzarbeit erfasst/,
  imLauf: { was: 'Abgerechnet wird das Istentgelt (1.500,00 €), und Kurzarbeitergeld kommt zur Auszahlung hinzu', pruefe: g => cent(g?.brutto) === 150000 && cent(g.kugBetrag) > 0 && cent(g.auszahlungsbetrag) === cent(g.netto) + cent(g.kugBetrag), zeige: g => `Brutto ${g?.brutto} · Kurzarbeitergeld ${g?.kugBetrag} · Auszahlung ${g?.auszahlungsbetrag}` },
  entfernen: async () => {
    await prisma.kurzarbeitMonat.deleteMany({ where: { employeeId: personId } })
    await prisma.kurzarbeit.deleteMany({ where: { bezeichnung: ANZEIGE } })
  },
})

// Nicht beschäftigt — ein eigener Satz, und der Lauf nennt die Person unter „nicht beschäftigt".
await stammdaten({ eintrittsdatum: `${JAHR + 1}-01-01` })
let vorher = await ruhe()
const zuFrueh = await vonHand({ monthlyWage: 9999 })
let nachher = await ruhe()
const laufZuFrueh = await lauf()
check('Eintritt erst im Januar 2027: Für den Dezember gibt es keine Abrechnung — von Hand so wenig wie im Lauf, und geschrieben ist nichts',
  zuFrueh.status === 409 && /in diesem Monat nicht beschäftigt/.test(zuFrueh.body?.error ?? '')
    && JSON.stringify(vorher.e) === JSON.stringify(nachher.e) && vorher.h === nachher.h
    && (laufZuFrueh.body?.nichtBeschaeftigt ?? []).includes(NAME),
  `HTTP ${zuFrueh.status} · ${zuFrueh.body?.error ?? ''} · Lauf: ${JSON.stringify(laufZuFrueh.body?.nichtBeschaeftigt ?? []).slice(0, 120)}`)
await stammdaten()
await lauf()

// Freigegeben
e = await eintrag()
const frei = await sende(gf, '/api/payroll', 'PATCH', { id: e.id, status: 'approved' })
vorher = await ruhe()
const gesperrt = await vonHand({ monthlyWage: 9999 })
const gesperrtVorschau = await vonHand({ monthlyWage: 9999, vorschau: true })
nachher = await ruhe()
check('Eine freigegebene Abrechnung überschreibt der Weg nicht — und rechnet dafür auch keine Vorschau',
  frei.status === 200 && gesperrt.status === 409 && /bereits freigegeben/.test(gesperrt.body?.error ?? '') && gesperrtVorschau.status === 409
    && JSON.stringify(vorher.e) === JSON.stringify(nachher.e) && nachher.e.status === 'approved',
  `HTTP ${frei.status}/${gesperrt.status}/${gesperrtVorschau.status} · ${gesperrt.body?.error ?? ''}`)
await sende(gf, '/api/payroll', 'PATCH', { id: e.id, status: 'draft' })

// ══ E. Kein Feld bleibt stehen ═══════════════════════════════════════════════
console.log('\n=== E. Kein Feld des Entwurfs davor bleibt stehen ===')
// Was beim Überschreiben stehen bleiben DARF — und warum.
const BLEIBT = new Set(['id', 'employeeId', 'year', 'month', 'createdAt', 'updatedAt', 'status', 'approvedBy', 'approvedAt', 'notes', 'zahllaufId'])
const MARKE = { Float: 777.77, Int: 7, String: 'ALT', Boolean: true }
const markiert = SPALTEN.filter(f => !BLEIBT.has(f.name) && f.type in MARKE)
const marken = Object.fromEntries(markiert.map(f => [f.name, f.name === 'customerId' ? kundeId : f.name === 'vonHand' ? null : MARKE[f.type]]).filter(([, v]) => v !== null))
/** Welche Spalten nach dem Überschreiben noch ihren alten Wert tragen. */
const stehenGeblieben = g => Object.entries(marken).filter(([n, v]) => n !== 'customerId' && JSON.stringify(g?.[n]) === JSON.stringify(v)).map(([n]) => n)

await prisma.payrollEntry.update({ where: { id: e.id }, data: { ...marken, vonHand: false } })
const alt = await eintrag()
const ueberHand = await vonHand()
let neu = await eintrag()
check(`Ein Entwurf, in dem JEDE Spalte einen alten Wert trägt (${Object.keys(marken).length - 1} Spalten: 777,77 · 7 · „ALT" · wahr): Von Hand überschrieben, trägt keine mehr ihren alten Wert`,
  Object.keys(marken).length > 55 && stehenGeblieben(alt).length === Object.keys(marken).length - 1
    && ueberHand.status === 200 && stehenGeblieben(neu).length === 0 && neu.vonHand === true,
  `HTTP ${ueberHand.status} ${ueberHand.body?.error ?? ''} · vorher ${stehenGeblieben(alt).length} · stehen geblieben: ${stehenGeblieben(neu).join(', ') || '—'}`)
check('… was nur der Lohnlauf kennt, steht auf null, und ausgezahlt wird das Netto',
  cent(neu.korrekturNetto) === 0 && cent(neu.pfaendungBetrag) === 0 && cent(neu.bavUmwandlung) === 0 && cent(neu.bavMinderungSteuer) === 0 && cent(neu.bavMinderungSv) === 0
    && cent(neu.bavZuschussAG) === 0 && cent(neu.kugBetrag) === 0 && cent(neu.kugFiktivEntgelt) === 0 && cent(neu.kugSvAG) === 0 && cent(neu.sonstigeBezuege) === 0
    && cent(neu.auszahlungsbetrag) === cent(neu.netto) && cent(neu.netto) > 0,
  `Korrektur ${neu.korrekturNetto} · Pfändung ${neu.pfaendungBetrag} · bAV ${neu.bavUmwandlung}/${neu.bavMinderungSteuer}/${neu.bavZuschussAG} · KuG ${neu.kugBetrag}/${neu.kugFiktivEntgelt} · Auszahlung ${neu.auszahlungsbetrag} / Netto ${neu.netto}`)

await prisma.payrollEntry.update({ where: { id: e.id }, data: { ...marken, vonHand: false } })
const ueberLauf = await lauf()
neu = await eintrag()
check('Derselbe Entwurf, vom Lohnlauf überschrieben: auch dort bleibt keine Spalte stehen',
  ueberLauf.status === 200 && stehenGeblieben(neu).length === 0,
  `HTTP ${ueberLauf.status} · stehen geblieben: ${stehenGeblieben(neu).join(', ') || '—'}`)
check('GEGENPROBE: Die Marken sind zu sehen, solange niemand überschreibt — und eine Spalte, die niemand schriebe, fiele auf',
  stehenGeblieben(alt).includes('kugFiktivEntgelt') && stehenGeblieben(alt).includes('pauschsteuerAG') && stehenGeblieben(alt).includes('beschaeftigungsart')
    && stehenGeblieben({ ...neu, kugFiktivEntgelt: 777.77 }).join() === 'kugFiktivEntgelt')

// ══ F. Die Vorschau ══════════════════════════════════════════════════════════
console.log('\n=== F. Die Vorschau schreibt nichts ===')
await leeren()
const betriebVorher = (await zumBetrieb()).map(x => x.id).join(',')
const schau = await vonHand({ monthlyWage: 3400, taxClass: 6, vorschau: true })
check('Vorschau mit 3.400,00 € und Steuerklasse 6: Es kommt ein Ergebnis — und geschrieben ist nichts, keine Abrechnung, kein Hinweis',
  schau.status === 200 && schau.body?.vorschau === true && cent(schau.body.ergebnis?.brutto) === 340000 && !schau.body.entry
    && (await eintrag()) === null && (await hinweiseVon()).length === 0 && (await zumBetrieb()).map(x => x.id).join(',') === betriebVorher,
  `HTTP ${schau.status} ${schau.body?.error ?? ''} · Brutto ${schau.body?.ergebnis?.brutto}`)
const gespeichert = await vonHand({ monthlyWage: 3400, taxClass: 6 })
e = await eintrag()
h = await hinweiseVon()
const paar = x => `${x.art}|${x.text}`
check('Danach gespeichert: dieselben Zahlen wie in der Vorschau — Brutto, Steuer, jeder Beitrag, Netto, Kosten des Arbeitgebers',
  gespeichert.status === 200 && !!e && ['brutto', 'netto', 'totalDeductions', 'totalAgCost', 'rvAN', 'kvAN', 'pvAN', 'avAN', 'umlageU1', 'umlageU2']
    .every(n => cent(e[n]) === cent(schau.body.ergebnis[n])) && cent(e.lohnsteuer) === cent(schau.body.ergebnis.lohnsteuerMonthly) && cent(e.lohnsteuer) > 0,
  `HTTP ${gespeichert.status} · Netto ${e?.netto} / ${schau.body?.ergebnis?.netto} · Lohnsteuer ${e?.lohnsteuer} / ${schau.body?.ergebnis?.lohnsteuerMonthly}`)
check('… und dieselben Hinweise: Was die Vorschau zeigte, steht jetzt an der Abrechnung — darunter die Steuerklasse 6 und die Abweichung von den Stammdaten',
  h.length > 2 && h.map(paar).sort().join('\n') === (schau.body.hinweise ?? []).map(paar).sort().join('\n')
    && h.some(x => x.text === 'Steuerklasse 6: volle Besteuerung ohne Freibeträge.')
    && h.some(x => x.text === 'Abweichend von den Lohn-Stammdaten: Steuerklasse 6 statt 1 · Monatsgehalt 3.400,00 € statt 3.000,00 €.'),
  h.map(x => `${x.art}: ${x.text.slice(0, 50)}`).join(' ‖ '))

// ══ G. Teilmonat ═════════════════════════════════════════════════════════════
console.log('\n=== G. Eintritt mitten im Monat ===')
await stammdaten({ eintrittsdatum: `${JAHR}-12-16` })
w = await beideWege()
check('Eintritt am 16. Dezember: 15 SV-Tage, das halbe Gehalt (1.500,00 €) — von Hand wie im Lauf, in jeder Spalte',
  w.antwort.status === 200 && w.hand?.svTage === 15 && cent(w.hand.brutto) === 150000 && w.unterschiede.length === 0,
  `HTTP ${w.antwort.status} · SV-Tage ${w.hand?.svTage} · Brutto ${w.hand?.brutto} · ${w.unterschiede.join(' ‖ ').slice(0, 300)}`)
check('… und es steht an der Abrechnung: „Teilmonat: gerechnet mit 15 von 30 SV-Tagen"',
  w.handHinweise.some(x => x.text.startsWith('Teilmonat: gerechnet mit 15 von 30 SV-Tagen.')),
  w.handHinweise.map(x => x.text.slice(0, 50)).join(' ‖ '))
await stammdaten()

// ══ H. Der Lauf ersetzt einen von Hand gerechneten Entwurf ═══════════════════
console.log('\n=== H. Der Lohnlauf rechnet neu — und sagt es ===')
await leeren()
await vonHand({ monthlyWage: 3400 })
const derHand = await eintrag()
const ersetzt = await lauf()
e = await eintrag()
h = await hinweiseVon()
const SAGT = `Diese Abrechnung war von Hand gerechnet (Brutto 3.400,00 €, Netto ${euro(derHand.netto)} €). Der Lohnlauf hat sie neu gerechnet — aus den Lohn-Stammdaten und der Zeiterfassung.`
check('Von Hand mit 3.400,00 € gerechnet, dann der Lauf: Es stehen wieder 3.000,00 € da — und an der Abrechnung, dass dort eine von Hand gerechnete stand, mit ihren Zahlen',
  derHand.vonHand === true && cent(derHand.brutto) === 340000 && ersetzt.status === 200 && cent(e.brutto) === 300000
    && h.some(x => x.art === 'hinweis' && x.text === SAGT) && (ersetzt.body?.hinweise ?? []).some(x => x.name === NAME && x.text === SAGT),
  `Brutto ${derHand.brutto} → ${e.brutto} · ${h.map(x => x.text.slice(0, 90)).join(' ‖ ')}`)
check('… das Merkmal ist zurückgenommen, und der Satz „von Hand gerechnet" steht nicht mehr da',
  e.vonHand === false && !h.some(x => x.art === 'vonHand'), `von Hand ${e.vonHand} · Arten ${h.map(x => x.art).join(',')}`)
await lauf()
h = await hinweiseVon()
check('GEGENPROBE: Ein zweiter Lauf sagt es nicht noch einmal — er hat einen Entwurf des Laufs vorgefunden',
  !h.some(x => x.text.startsWith('Diese Abrechnung war von Hand gerechnet')), h.map(x => x.text.slice(0, 60)).join(' ‖ '))

// ══ I. Hinweise zum Betrieb ══════════════════════════════════════════════════
console.log('\n=== I. Was den Betrieb betrifft ===')
await stammdaten({ krankenkasse: KASSE_OHNE_SATZ })
await leeren()
/*
 * Ein Hinweis zum Betrieb, den diese Prüfung selbst hinlegt — als käme er aus einem anderen Haus. Ob in der
 * Datenbank zufällig schon einer steht, darf nicht entscheiden, ob „nichts ist entfernt" etwas prüft: Ohne eine
 * Zeile, die entfernt werden KÖNNTE, bestünde der Satz immer.
 */
const ausAnderemHaus = await prisma.payrollHinweis.create({
  data: { customerId: kundeId, employeeId: null, year: JAHR, month: MONAT, art: 'betrieb', text: 'Hinweis aus einem anderen Haus (Prüfkasse D29, von Hand hingelegt).' },
})
let betrieb = await zumBetrieb()
const idsVorher = betrieb.map(x => x.id)
const ohneSatz = await vonHand()
betrieb = await zumBetrieb()
const neueZeilen = betrieb.filter(x => !idsVorher.includes(x.id))
check('Eine Kasse, deren Sätze nicht hinterlegt sind: Von Hand gerechnet, steht es beim Betrieb — mit dem Namen der Kasse —, und nichts, was dort stand, ist entfernt',
  ohneSatz.status === 200 && neueZeilen.some(x => x.text.startsWith(`Der U2-Satz der ${KASSE_OHNE_SATZ} ist nicht hinterlegt.`))
    && neueZeilen.every(x => x.text.includes(KASSE_OHNE_SATZ)) && idsVorher.includes(ausAnderemHaus.id) && idsVorher.every(id => betrieb.some(x => x.id === id))
    && (ohneSatz.body?.betrieb ?? []).some(t => t.startsWith(`Der U2-Satz der ${KASSE_OHNE_SATZ}`)),
  `HTTP ${ohneSatz.status} · neu: ${neueZeilen.map(x => x.text.slice(0, 60)).join(' ‖ ')} · vorher ${idsVorher.length}, jetzt ${betrieb.length}`)
check('… an der Person steht davon nichts — was den Betrieb betrifft, steht beim Betrieb',
  !(await hinweiseVon()).some(x => /U1-Satz|U2-Satz|Insolvenzgeldumlage für/.test(x.text)))
const idsDanach = betrieb.map(x => x.id).join(',')
await vonHand()
check('Noch einmal gerechnet: kein zweites Mal derselbe Satz — dieselben Zeilen wie vorher',
  (await zumBetrieb()).map(x => x.id).join(',') === idsDanach)

await stammdaten({ krankenkasse: '' })
await leeren()
const ohneKasse = await vonHand()
e = await eintrag()
h = await hinweiseVon()
check('Steht an der Person KEINE Kasse, fehlt dem Betrieb kein Satz: Beim Betrieb kommt nichts dazu, an der Abrechnung steht, warum U1 und U2 fehlen — und beide sind 0,00 €',
  ohneKasse.status === 200 && (await zumBetrieb()).map(x => x.id).join(',') === idsDanach
    // Was der Weg dem Betrieb MELDET, nicht nur, was am Ende dasteht: Stünde der namenlose Satz „Der U2-Satz ist
    // nicht hinterlegt" schon aus einem anderen Lauf da, käme auch dann keine Zeile dazu, wenn er gemeldet würde.
    && Array.isArray(ohneKasse.body?.betrieb) && !ohneKasse.body.betrieb.some(t => /^Der U[12]-Satz/.test(t))
    && h.some(x => x.text.startsWith('In den Lohn-Stammdaten steht keine Krankenkasse: Die Umlagen U1 und U2 wurden nicht gerechnet'))
    && cent(e.umlageU1) === 0 && cent(e.umlageU2) === 0 && cent(e.insolvenzgeldUmlage) === cent(3000 * 0.0015),
  `HTTP ${ohneKasse.status} · Umlagen ${e?.umlageU1}/${e?.umlageU2}/${e?.insolvenzgeldUmlage} · an den Betrieb gemeldet: ${JSON.stringify(ohneKasse.body?.betrieb ?? null).slice(0, 160)} · ${h.map(x => x.text.slice(0, 50)).join(' ‖ ')}`)
check('GEGENPROBE: Mit der eigenen Kasse (Abschnitt G) stand die U2 da, und kein Wort von einer fehlenden Kasse — der Satz steht nur, wo sie fehlt',
  !w.handHinweise.some(x => x.text.includes('keine Krankenkasse')) && cent(w.hand?.umlageU2) === 660,
  `U2 ${w.hand?.umlageU2} (0,44 % von 1.500 € sind 6,60 €) · ${w.handHinweise.map(x => x.text.slice(0, 40)).join(' ‖ ')}`)
await stammdaten()

// ══ J. Ohne Lohn-Stammdaten ══════════════════════════════════════════════════
console.log('\n=== J. Eine Person ohne Lohn-Stammdaten ===')
const ohneId = await lohnPerson(gf, locationId, NAME_OHNE)
// 2.500,00 €: über dem Übergangsbereich (bis 2.000,00 €). Die erste Fassung nahm 2.000,00 € und erwartete den Regelfall.
const ohneProfil = await vonHand({ monthlyWage: 2500, regularHours: 160 }, ohneId)
e = await eintrag(ohneId)
h = await hinweiseVon(ohneId)
check('2.500,00 € von Hand: gerechnet als reguläre Beschäftigung, Steuerklasse 1, ohne U1 und U2 — mit der Insolvenzgeldumlage (0,15 %: 3,75 €), die an keiner Kasse hängt',
  ohneProfil.status === 200 && e?.beschaeftigungsart === 'regulaer' && e.taxClass === 1 && e.vonHand === true && cent(e.brutto) === 250000
    && cent(e.umlageU1) === 0 && cent(e.umlageU2) === 0 && cent(e.insolvenzgeldUmlage) === 375 && e.svTage === 30,
  `HTTP ${ohneProfil.status} ${ohneProfil.body?.error ?? ''} · Art ${e?.beschaeftigungsart} · Umlagen ${e?.umlageU1}/${e?.umlageU2}/${e?.insolvenzgeldUmlage}`)
check('… und an der Abrechnung steht, DASS es keine Stammdaten gibt und als was deshalb gerechnet wurde',
  h.some(x => x.art === 'vonHand') && h.some(x => x.text.startsWith('Für diese Person gibt es keine Lohn-Stammdaten: Gerechnet wurde als reguläre Beschäftigung.'))
    && h.some(x => x.text.includes('keine Krankenkasse')) && !h.some(x => x.text.startsWith('Abweichend')),
  h.map(x => `${x.art}: ${x.text.slice(0, 60)}`).join(' ‖ '))

// ══ K. Wer es nicht darf ═════════════════════════════════════════════════════
console.log('\n=== K. Rechte ===')
await leeren()
const fremd = await sende(anna, '/api/payroll', 'POST', { employeeId: personId, year: JAHR, month: MONAT, monthlyWage: 1, vorschau: true })
const fremdSpeichern = await sende(anna, '/api/payroll', 'POST', { employeeId: personId, year: JAHR, month: MONAT, monthlyWage: 1 })
check('Eine Mitarbeiterin bekommt weder eine Vorschau noch eine Abrechnung — die Vorschau ist kein Seiteneingang zu den Zahlen',
  fremd.status === 403 && fremdSpeichern.status === 403 && !fremd.body?.ergebnis && (await eintrag()) === null,
  `HTTP ${fremd.status}/${fremdSpeichern.status}`)
const ohneMonat = await sende(gf, '/api/payroll', 'POST', { employeeId: personId, year: JAHR, month: 13, vorschau: true })
check('Ein Monat, den es nicht gibt, wird abgewiesen', ohneMonat.status === 400, `HTTP ${ohneMonat.status}`)
/*
 * §118 Der Absender liefert Bemessungsgrundlagen, kein Ergebnis. (Diese Prüfung stand in `d9`, an Anna im Vormonat —
 * siehe dort, warum sie umgezogen ist.) Erfunden wird hier alles, was sich erfinden lässt: Brutto, Netto, Steuer,
 * die Auszahlung, eine Freigabe, und dass die Abrechnung NICHT von Hand sei.
 */
/*
 * Die Beschäftigungsart: „kurzfristig", nicht „Minijob". Die erste Fassung schickte „minijob" zu 3.400,00 € — und
 * die Gegenprobe, die dem Absender die Art überließ, blieb unentdeckt: Ein Minijob über der Grenze wird ohnehin als
 * Regelfall gerechnet, der Satz prüfte an dieser Stelle nichts. Eine kurzfristige Beschäftigung ist bei JEDEM
 * Betrag beitragsfrei; dürfte der Absender sie behaupten, stünde hier kein Rentenbeitrag.
 */
const erfunden = await vonHand({
  monthlyWage: 3400, regularHours: 160, taxClass: 1,
  brutto: 999999, netto: 999999, lohnsteuer: 0, totalDeductions: 0, auszahlungsbetrag: 999999, korrekturNetto: 500,
  status: 'approved', approvedBy: 'Absender', vonHand: false, beschaeftigungsart: 'kurzfristig', pauschalsteuer: true, rvBefreiung: true,
})
e = await eintrag()
check('Der Absender kann Brutto und Netto NICHT selbst bestimmen — und auch nicht die Auszahlung, eine Korrektur, die Freigabe, die Beschäftigungsart oder das Merkmal „von Hand"',
  erfunden.status === 200 && cent(e?.brutto) === 340000 && cent(e.netto) < 340000 && cent(e.netto) > 0 && cent(e.lohnsteuer) > 0
    && cent(e.auszahlungsbetrag) === cent(e.netto) && cent(e.korrekturNetto) === 0 && e.status === 'draft' && e.approvedBy === null
    // 9,3 % von 3.400,00 € zur Rente: In einer kurzfristigen Beschäftigung stünde hier 0,00 €.
    && e.vonHand === true && e.beschaeftigungsart === 'regulaer' && cent(e.rvAN) === 31620 && cent(erfunden.body.entry?.netto) === cent(e.netto),
  `HTTP ${erfunden.status} · Brutto ${e?.brutto} · Netto ${e?.netto} · Auszahlung ${e?.auszahlungsbetrag} · Status ${e?.status} · Art ${e?.beschaeftigungsart} · Rente ${e?.rvAN} · von Hand ${e?.vonHand}`)

// ── Aufräumen ────────────────────────────────────────────────────────────────
await aufraeumen()
check('Aufgeräumt: keine Person, keine Abrechnung, keine Kasse und kein Hinweis dieser Prüfung ist übrig',
  await prisma.employee.count({ where: { name: { in: [NAME, NAME_OHNE] } } }) === 0
    && await prisma.payrollEntry.count({ where: { employeeId: { in: [personId, ohneId] } } }) === 0
    && await prisma.payrollHinweis.count({ where: { OR: [{ employeeId: { in: [personId, ohneId] } }, { text: { contains: 'Prüfkasse D29' } }] } }) === 0
    && await prisma.krankenkassensatz.count({ where: { kasse: { in: [KASSE, KASSE_OHNE_SATZ] } } }) === 0
    && await prisma.pfaendung.count({ where: { employeeId: personId } }) === 0
    && await prisma.bavVertrag.count({ where: { employeeId: personId } }) === 0
    && await prisma.kurzarbeit.count({ where: { bezeichnung: ANZEIGE } }) === 0)
void BASIS

await prisma.$disconnect()
process.exit(bilanz() ? 1 : 0)
