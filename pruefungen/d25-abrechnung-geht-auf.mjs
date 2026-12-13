// Nachweis D25 (§332): Die Abrechnung geht auf — am laufenden Programm, auf den Cent.
//
//     node --env-file=.env pruefungen/d25-abrechnung-geht-auf.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WARUM ES SIE BRAUCHT
// Die Lohn-Prüfungen davor (d-lohn bis d24, v) rechnen mit glatten Gehältern und
// vergleichen mit einer Toleranz von zwei Cent. Beides zusammen hat verdeckt,
// was §332 behoben hat: Bei glatten Gehältern gehen die Beitragszeilen immer
// auf, und ein Cent Abweichung liegt unter der Toleranz. Alle neunzehn liefen
// vor und nach §332 unverändert grün — über Beträge, die sich geändert haben.
//
// Hier steht deshalb jede Zahl auf den Cent, und jede stammt aus einer Quelle,
// die nicht dieses Programm ist:
//
//   Barmer        Sozialversicherungslexikon „Beitragsberechnung" (16.06.2026):
//                 2.500 €, Zusatzbeitragssatz 3,29 % — 182,50 · 41,13 · 45,00 ·
//                 232,50 · 32,50 € je Seite
//   Haufe         Lexikon „Übergangsbereich" 5/5.2 (2026): 1.400 € führen auf
//                 die Einnahmen 1.312,44 € und 1.141,02 €; Krankenbeitrag
//                 gesamt 191,62 €, Arbeitnehmer 83,29 €, Arbeitgeber 108,33 €;
//                 Zusatzbeitrag 2,8 % für sich: gesamt 36,74 €
//   Haufe         „Minijob und Midijob im Vergleich" (2026): ein kinderloser
//                 Midijobber mit 604 € trägt 2,70 €
//   GKV-Spitzenverband, Grundsätzliche Hinweise vom 28.03.2024, 3.3: Im
//                 Übergangsbereich kürzt der Abschlag für Kinder NUR den Anteil
//                 des Arbeitnehmers; der Arbeitgeber trägt „Gesamtbeitrag minus
//                 rechnerischer Arbeitnehmeranteil"
//   Beitragsverfahrensverordnung §1 Abs. 2, §2: halber Satz, gerundet,
//                 verdoppelt; Zwischenergebnisse ungerundet
//
// Was von Hand gerechnet ist (mit den Sätzen von 2026: Rente 18,6 %, Kranken
// 14,6 %, Pflege 3,6 % + 0,6 % Zuschlag, Arbeitslosen 2,6 %), steht bei seinem
// Check. Die LOHNSTEUER rechnet diese Prüfung nicht nach — sie kommt aus dem
// amtlichen Ablaufplan und hat ihre eigenen Prüfungen; hier zählt, dass das
// Netto das Brutto minus dem ist, was dasteht.
//
// DAS JAHR
// Alle Zahlen gelten für das Lohnjahr 2026. Läuft die Prüfung in einem anderen
// Jahr, sagt sie das als Erstes — die Sätze haben sich dann geändert, und die
// Beispiele gehören neu gerechnet wie die Sätze selbst.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (eine eigene Person ohne Zeiterfassung, deren
// Stammdaten jeder Fall selbst setzt; am Ende restlos entfernt), nichts
// Gedeckeltes zählen, jede Fähigkeit mit Gegenprobe (die alte Rechnung steht
// als Zahl daneben).

import { PrismaClient } from '@prisma/client'
import { BASIS, pruefer, login, hole, sende, zuruecksetzen, pruefMonate, lohnPerson } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const gf = await login('gf@rheinblick-reha.de')
const anna = await login('anna.fischer@rheinblick-reha.de')
const locationId = (await hole(anna, '/api/auth/me')).body.user.locationId
const NAME = 'Abrechnung Aufgehen (Prüfung)'

const jetzt = new Date()
const jahr = jetzt.getFullYear(), monat = jetzt.getMonth() + 1
const mm = String(monat).padStart(2, '0')
console.log(`Abrechnungszeitraum ${mm}.${jahr}\n`)

async function personWeg() {
  const ids = (await prisma.employee.findMany({ where: { name: NAME }, select: { id: true } })).map(e => e.id)
  if (ids.length === 0) return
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
    await personWeg().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    process.exit(1)
  })
}

// Ausgangszustand: keine Person dieses Namens, die drei Monate um heute zurückgesetzt.
await personWeg()
await zuruecksetzen(gf, pruefMonate(jahr, monat))
const personId = await lohnPerson(gf, locationId, NAME)

const cent = n => Math.round(n * 100)
/** Kaufmännisch in ganzen Zahlen: Cent × Satz in Millionstel. */
const exakt = (c, millionstel) => Number((BigInt(c) * BigInt(millionstel) * 2n + 1000000n) / 2000000n)

async function stammdaten(zusatz) {
  return sende(gf, `/api/employees/${personId}/payroll-profile`, 'PUT', {
    personalnummer: '9024', steuerId: '20000000024', eintrittsdatum: '2024-03-01',
    steuerklasse: 1, kinderfreibetraege: 0, konfession: 'keine',
    bundesland: 'Berlin', versicherungsart: 'GKV', zusatzbeitrag: 2.9,
    hatKinder: true, kinderUnter25: 1,
    iban: 'DE02120300000000202051', kontoinhaber: NAME,
    elstamStand: `${jahr}-${mm}-01`,
    lohnart: 'monat', beschaeftigungsart: 'regulaer',
    ...zusatz,
  })
}
async function rechnen() {
  const e = (await hole(gf, `/api/payroll?year=${jahr}&month=${monat}`)).body.entries?.find(x => x.employeeId === personId)
  if (e && e.status !== 'draft') await sende(gf, '/api/payroll', 'PATCH', { id: e.id, status: 'draft' })
  await sende(gf, '/api/payroll/vorbereiten', 'POST', { year: jahr, month: monat })
  return (await hole(gf, `/api/payroll?year=${jahr}&month=${monat}`)).body.entries?.find(x => x.employeeId === personId) ?? {}
}
const zeilenAN = e => cent(e.rvAN) + cent(e.kvAN) + cent(e.pvAN) + cent(e.avAN)
const zeilenAG = e => cent(e.rvAG) + cent(e.kvAG) + cent(e.pvAG) + cent(e.avAG)
/** Geht die Abrechnung auf? Abzüge = Zeilen + Steuern; Netto = Brutto − Abzüge. */
const gehtAuf = e => cent(e.totalDeductions) === zeilenAN(e) + cent(e.lohnsteuer) + cent(e.soli) + cent(e.kirchensteuer)
  && cent(e.netto) === cent(e.brutto) - cent(e.totalDeductions)
const vier = e => `Rente ${e.rvAN} · Kranken ${e.kvAN} · Pflege ${e.pvAN} · Arbeitslosen ${e.avAN}`

console.log('=== Das Jahr ===')
check('Die Beispiele dieser Prüfung sind für das Lohnjahr 2026 gerechnet — und es ist 2026', jahr === 2026,
  jahr === 2026 ? '' : `Es ist ${jahr}. Die Sätze und Grenzen dieses Jahres stehen nicht in dieser Prüfung; ihre Beispiele gehören neu gerechnet.`)

// ══ 1. Die Zeilen ergeben die Summe ══════════════════════════════════════════
console.log('\n=== 1. Die Zeilen ergeben die Summe ===')
await stammdaten({ monatsgehalt: 2000.15 })
let e = await rechnen()
/*
 * 2.000,15 € · Rente 9,3 % = 186,01395 → 186,01 · Kranken 7,3 % = 146,01095 → 146,01 und 1,45 % = 29,002175 →
 * 29,00, zusammen 175,01 · Pflege 1,8 % = 36,0027 → 36,00 · Arbeitslosen 1,3 % = 26,00195 → 26,00
 * Die Summe der Zeilen: 423,02 €. Die Summe der UNGERUNDETEN Zweige: 423,031725 → 423,03 € — das stand vorher da.
 */
check('2.000,15 € brutto: Rente 186,01 · Kranken 175,01 · Pflege 36,00 · Arbeitslosen 26,00 € — vier Zeilen, die zusammen 423,02 € sind',
  cent(e.rvAN) === 18601 && cent(e.kvAN) === 17501 && cent(e.pvAN) === 3600 && cent(e.avAN) === 2600 && zeilenAN(e) === 42302, vier(e))
check('… und die Abzüge sind diese Zeilen plus die Steuern — nicht 423,03 € wie bis §332; das Netto ist Brutto minus Abzüge',
  gehtAuf(e) && cent(e.totalDeductions) === 42302 + cent(e.lohnsteuer) + cent(e.soli) && cent(e.kirchensteuer) === 0,
  `Abzüge ${e.totalDeductions} · Lohnsteuer ${e.lohnsteuer} · Soli ${e.soli} · Netto ${e.netto}`)
check('GEGENPROBE: Die alte Rechnung — erst zusammenzählen, dann runden — ergäbe an denselben Zahlen 423,03 €',
  Math.round(2000.15 * (0.093 + 0.0875 + 0.018 + 0.013) * 100) === 42303)
check('Der Arbeitgeber trägt dieselben vier Zeilen, und seine Kosten sind Brutto plus Zeilen plus Umlagen',
  zeilenAG(e) === 42302
    && cent(e.totalAgCost) === cent(e.brutto) + zeilenAG(e) + cent(e.umlageU1 ?? 0) + cent(e.umlageU2 ?? 0) + cent(e.insolvenzgeldUmlage ?? 0),
  `Kosten ${e.totalAgCost} · Umlagen ${e.umlageU1}/${e.umlageU2}/${e.insolvenzgeldUmlage}`)

const krumm = []
for (const gehalt of [1987.63, 2222.22, 2999.99, 3141.59, 4321.07]) {
  await stammdaten({ monatsgehalt: gehalt })
  const x = await rechnen()
  krumm.push({ gehalt, ok: gehtAuf(x) && zeilenAN(x) > 0 && cent(x.brutto) === cent(gehalt), netto: x.netto })
}
check('Fünf weitere krumme Gehälter: jede Abrechnung geht auf',
  krumm.length === 5 && krumm.every(k => k.ok), krumm.map(k => `${k.gehalt} → ${k.ok ? 'geht auf' : 'GEHT NICHT AUF'} (Netto ${k.netto})`).join(' · '))

// ══ 2. Die veröffentlichten Beispiele ════════════════════════════════════════
console.log('\n=== 2. Regelfall: die Beispiele ===')
await stammdaten({ monatsgehalt: 2500, zusatzbeitrag: 3.29 })
e = await rechnen()
check('Barmer: 2.500 € mit 3,29 % Zusatzbeitrag — Rente 232,50 · Kranken 223,63 (182,50 + 41,13) · Pflege 45,00 · Arbeitslosen 32,50 €, zusammen 533,63 €',
  cent(e.rvAN) === 23250 && cent(e.kvAN) === 22363 && cent(e.pvAN) === 4500 && cent(e.avAN) === 3250 && zeilenAN(e) === 53363 && zeilenAG(e) === 53363, vier(e))
check('GEGENPROBE: Der Zusatzbeitrag liegt hier auf einem halben Cent (41,125 €) — mit dem allgemeinen Beitrag in EINEM Satz gerechnet käme dasselbe heraus, deshalb der nächste Fall',
  Math.round(2500 * 0.08945 * 100 + 1e-7) === 22363)

await stammdaten({ monatsgehalt: 2345.67, hatKinder: false, kinderUnter25: 0 })
e = await rechnen()
/*
 * 2.345,67 € · Kranken 7,3 % = 171,23391 → 171,23 und 1,45 % = 34,012215 → 34,01, zusammen 205,24 (in EINEM Satz
 * von 8,75 %: 205,246125 → 205,25) · Pflege 1,8 % = 42,22206 → 42,22 und der Zuschlag 0,6 % = 14,07402 → 14,07,
 * zusammen 56,29 (in EINEM Satz von 2,4 %: 56,29608 → 56,30)
 */
check('Der Zusatzbeitrag ist ein eigener Beitrag: 2.345,67 € ergeben 205,24 € Krankenbeitrag (171,23 + 34,01) — nicht 205,25 €',
  cent(e.kvAN) === 20524 && cent(e.kvAG) === 20524 && Math.round(2345.67 * 0.0875 * 100 + 1e-7) === 20525, `Kranken ${e.kvAN} / Arbeitgeber ${e.kvAG}`)
check('Der Zuschlag für Kinderlose wird gesondert gerechnet: Pflege 56,29 € für den Arbeitnehmer (42,22 + 14,07), 42,22 € für den Arbeitgeber — nicht 56,30 €',
  cent(e.pvAN) === 5629 && cent(e.pvAG) === 4222 && Math.round(2345.67 * 0.024 * 100 + 1e-7) === 5630 && gehtAuf(e), `Pflege ${e.pvAN} / Arbeitgeber ${e.pvAG}`)

await stammdaten({ monatsgehalt: 2755 })
e = await rechnen()
check('Der halbe Cent: 2.755,00 € × 9,3 % sind 256,215 € — einbehalten werden 256,22 €, nicht 256,21 € wie bis §332',
  cent(e.rvAN) === 25622 && cent(e.rvAG) === 25622 && Math.round(2755 * (0.186 / 2) * 100) === 25621 && gehtAuf(e), `Rente ${e.rvAN}`)

// ══ 3. Übergangsbereich ══════════════════════════════════════════════════════
console.log('\n=== 3. Übergangsbereich ===')
await stammdaten({ monatsgehalt: 1400, zusatzbeitrag: 2.8 })
e = await rechnen()
check('Haufe: 1.400 € sind Übergangsbereich — Krankenbeitrag 99,26 € für den Arbeitnehmer (83,29 + 15,97) und 129,10 € für den Arbeitgeber (108,33 + 20,77), zusammen 228,36 €',
  e.beschaeftigungsart === 'uebergangsbereich' && cent(e.kvAN) === 9926 && cent(e.kvAG) === 12910 && cent(e.kvAN) + cent(e.kvAG) === 19162 + 3674 && gehtAuf(e),
  `${e.beschaeftigungsart} · Kranken ${e.kvAN} / ${e.kvAG}`)
/*
 * Einnahmen 1.312,44 € und 1.141,02 € · Rente gesamt 2 × (1.312,44 × 9,3 % = 122,05692 → 122,06) = 244,12;
 * Arbeitnehmer 1.141,02 × 9,3 % = 106,11486 → 106,11; Arbeitgeber 244,12 − 106,11 = 138,01
 */
check('… und die Rente im selben Fall: gesamt 244,12 € (halber Satz, gerundet, verdoppelt), davon 106,11 € der Arbeitnehmer und 138,01 € der Arbeitgeber',
  cent(e.rvAN) === 10611 && cent(e.rvAG) === 13801, `Rente ${e.rvAN} / ${e.rvAG}`)
check('Der Gesamtbeitrag jedes Zweigs ist eine gerade Zahl Cent — das Kennzeichen von „gerundet, dann verdoppelt"',
  [[e.rvAN, e.rvAG], [e.avAN, e.avAG], [e.pvAN, e.pvAG]].every(([an, ag]) => (cent(an) + cent(ag)) % 2 === 0) && cent(e.kvAN) + cent(e.kvAG) === 22836,
  `Rente ${cent(e.rvAN) + cent(e.rvAG)} · Arbeitslosen ${cent(e.avAN) + cent(e.avAG)} · Pflege ${cent(e.pvAN) + cent(e.pvAG)} Cent`)

await stammdaten({ monatsgehalt: 604, hatKinder: false, kinderUnter25: 0 })
e = await rechnen()
/*
 * Einnahmen 400,27 € und 1,43 € · Anteile des Arbeitnehmers: Rente 0,13 · Kranken 0,10 + 0,02 · Pflege 0,03 ·
 * Arbeitslosen 0,02 = 0,30 € · dazu der Zuschlag für Kinderlose, 0,6 % von 400,27 € = 2,40162 → 2,40 €
 */
check('Haufe: Ein kinderloser Midijobber mit 604 € trägt 2,70 € — 0,30 € aus seinen Anteilen und 2,40 € Zuschlag, gerechnet von der GRÖSSEREN Einnahme (400,27 €)',
  e.beschaeftigungsart === 'uebergangsbereich' && cent(e.rvAN) === 13 && cent(e.kvAN) === 12 && cent(e.pvAN) === 243 && cent(e.avAN) === 2 && zeilenAN(e) === 270 && gehtAuf(e),
  `${e.beschaeftigungsart} · ${vier(e)}`)
check('GEGENPROBE: Bis §332 rechnete das Programm den Zuschlag von der Einnahme des Arbeitnehmers (1,43 €) — das wären 0,01 € statt 2,40 €',
  exakt(143, 6000) === 1 && exakt(40027, 6000) === 240)
// Der Arbeitgeber: Pflege gesamt 2 × (400,27 × 1,8 % = 7,20486 → 7,20) = 14,40 minus rechnerischer Anteil 0,03 = 14,37 €
check('Der Arbeitgeber trägt vom Zuschlag nichts: sein Pflegebeitrag ist 14,37 € (14,40 € gesamt minus 0,03 € rechnerischer Anteil)',
  cent(e.pvAG) === 1437, `Pflege Arbeitgeber ${e.pvAG}`)

await stammdaten({ monatsgehalt: 950, hatKinder: true, kinderUnter25: 1 })
const einKind = await rechnen()
await stammdaten({ monatsgehalt: 950, hatKinder: true, kinderUnter25: 3 })
const dreiKinder = await rechnen()
/*
 * 950 € im Jahr 2026: Einnahmen 796,77 € und 496,78 € · Pflege gesamt 2 × (796,77 × 1,8 % = 14,34186 → 14,34) =
 * 28,68 · rechnerischer Anteil 496,78 × 1,8 % = 8,94204 → 8,94 · Arbeitgeber 28,68 − 8,94 = 19,74 ·
 * Abschlag für das zweite und dritte Kind 496,78 × 0,5 % = 2,4839 → 2,48 · Arbeitnehmer 8,94 − 2,48 = 6,46
 */
check('Der Abschlag für Kinder kürzt den Anteil des ARBEITNEHMERS: mit einem Kind 8,94 €, mit dreien 6,46 € (8,94 − 2,48) — der Arbeitgeber zahlt beide Male 19,74 €',
  cent(einKind.pvAN) === 894 && cent(einKind.pvAG) === 1974 && cent(dreiKinder.pvAN) === 646 && cent(dreiKinder.pvAG) === 1974 && gehtAuf(dreiKinder),
  `ein Kind ${einKind.pvAN} / ${einKind.pvAG} · drei Kinder ${dreiKinder.pvAN} / ${dreiKinder.pvAG}`)
check('GEGENPROBE: Bis §332 zahlte der Arbeitgeber den Abschlag mit — „gesamt minus schon gekürzter Anteil": 22,22 € statt 19,74 €',
  Math.round(796.77 * 0.036 * 100) - Math.round(496.78 * (0.018 - 0.005) * 100) === 2222)

// ══ 4. Die Kirchenlohnsteuer ═════════════════════════════════════════════════
console.log('\n=== 4. Die Kirchenlohnsteuer wird abgeschnitten ===')
const kirche = []
for (const gehalt of [2502.74, 2501.37, 2505.48, 2777.77, 3333.33, 3999.99]) {
  await stammdaten({ monatsgehalt: gehalt, konfession: 'ev' })
  const x = await rechnen()
  const produkt = cent(x.lohnsteuer) * 9
  kirche.push({ gehalt, lst: x.lohnsteuer, kist: x.kirchensteuer, abgeschnitten: cent(x.kirchensteuer) === Math.floor(produkt / 100), rundenWaereMehr: produkt % 100 >= 50, auf: gehtAuf(x) })
}
check('Sechs Gehälter mit Kirchensteuer in Berlin: jedes Mal 9 % der Lohnsteuer, Bruchteile eines Cents bleiben weg — und die Abrechnung geht auf',
  kirche.length === 6 && kirche.every(k => k.abgeschnitten && k.auf && cent(k.kist) > 0), kirche.map(k => `${k.gehalt}: ${k.lst} → ${k.kist}`).join(' · '))
check('… darunter mindestens zwei, bei denen Runden einen Cent mehr ergeben hätte (sonst bewiese der Check davor nichts)',
  kirche.filter(k => k.rundenWaereMehr).length >= 2, `${kirche.filter(k => k.rundenWaereMehr).length} von 6: ${kirche.filter(k => k.rundenWaereMehr).map(k => k.gehalt).join(', ')}`)

// ══ 5. Die Einmalzahlung ═════════════════════════════════════════════════════
console.log('\n=== 5. Die Einmalzahlung: EINE Rechnung je Zweig ===')
await stammdaten({ monatsgehalt: 3000.11 })
const ohne = await rechnen()
const zahlung = await sende(gf, '/api/payroll/einmalzahlung', 'POST', { employeeId: personId, jahr, monat, art: 'praemie', betrag: 1000.16, bezeichnung: 'Prämie (Prüfung D25)' })
const mit = await rechnen()
/*
 * Laufend 3.000,11 € und einmalig 1.000,16 € — zusammen 4.000,27 € · Rente 9,3 % = 372,02511 → 372,03 €.
 * Getrennt gerundet (so stand es da): 279,01023 + 93,01 = 372,02023 → 372,02 €.
 */
check('Die Prämie lässt sich anlegen und steht im Brutto', zahlung.status < 300 && cent(mit.brutto) === 400027 && cent(mit.sonstigeBezuege) === 100016,
  `HTTP ${zahlung.status} ${zahlung.body?.error ?? ''} · Brutto ${mit.brutto}`)
check('3.000,11 € Gehalt und 1.000,16 € Prämie: Der Rentenbeitrag ist 9,3 % von 4.000,27 € = 372,03 € — nicht 372,02 € wie bei zwei getrennten Rundungen',
  cent(mit.rvAN) === 37203 && exakt(400027, 93000) === 37203
    && Math.round((3000.11 * 0.093 + Math.round(1000.16 * 0.093 * 100) / 100) * 100) === 37202, `Rente ${mit.rvAN}`)
check('„Ohne Prämie" plus „auf die Prämie" ergibt genau die Zeilen, die dastehen — beim Arbeitnehmer und beim Arbeitgeber; und die Abrechnung geht auf',
  zeilenAN(ohne) + cent(mit.svANSonstige) === zeilenAN(mit) && zeilenAG(ohne) + cent(mit.svAGSonstige) === zeilenAG(mit) && gehtAuf(mit) && cent(mit.svANSonstige) > 0,
  `ohne ${zeilenAN(ohne) / 100} + auf die Prämie ${mit.svANSonstige} = ${zeilenAN(mit) / 100}`)

// ══ Schluss ══════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
await zuruecksetzen(gf, pruefMonate(jahr, monat))
await personWeg()
check('Endzustand: Die Person dieser Prüfung ist restlos entfernt — keine Abrechnung, keine Prämie, keine Stammdaten',
  await prisma.employee.count({ where: { name: NAME } }) === 0 && await prisma.payrollEntry.count({ where: { employeeId: personId } }) === 0
    && await prisma.payrollBonus.count({ where: { employeeId: personId } }) === 0 && await prisma.employeePayrollProfile.count({ where: { employeeId: personId } }) === 0)
await prisma.$disconnect()

process.exit(bilanz() ? 1 : 0)
