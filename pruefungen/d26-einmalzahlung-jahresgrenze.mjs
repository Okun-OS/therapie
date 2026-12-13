// Nachweis D26 (§334): Die anteilige Jahresgrenze einer Einmalzahlung — am laufenden Programm, auf den Cent.
//
//     node --env-file=.env pruefungen/d26-einmalzahlung-jahresgrenze.mjs
//
// WORUM ES GEHT
// Eine Einmalzahlung ist nur so weit beitragspflichtig, wie „das bisher
// gezahlte beitragspflichtige Arbeitsentgelt die anteilige
// Beitragsbemessungsgrenze nicht erreicht" (§23a Abs. 3 SGB IV). Drei Dinge
// stecken in dem Satz, und in jedem lag das Programm daneben:
//
//   BISHER BEITRAGSPFLICHTIG — je Grenze das, worauf wirklich Beiträge erhoben
//   wurden: ein Monat höchstens bis zu seiner Grenze, eine frühere
//   Einmalzahlung nur mit ihrem beitragspflichtigen Teil. Das Programm zählte
//   das ganze SV-Brutto und die ganze Einmalzahlung, eine Zahl für beide
//   Grenzen (Fälle A bis C).
//
//   DIE ANTEILIGE GRENZE — aus den SV-Tagen, an denen eine
//   versicherungspflichtige Beschäftigung bestand. Das Programm zählte volle
//   Monate ab dem Eintrittsmonat (Fall D).
//
//   JE ZWEIG — wer in einem Zweig nur einen Teil des Jahres
//   versicherungspflichtig war, hat für diesen Zweig nur die Grenze dieses
//   Teils. Das Programm kannte eine Zeit für alle (Fall E).
//
// WAS DIE MODULTESTS NICHT ZEIGEN KÖNNEN
// Dass die Zahlen ihren Weg nehmen: Jede Abrechnung SPEICHERT seit §334, was
// in ihrem Monat beitragspflichtig war; die nächste Einmalzahlung liest es,
// zusammen mit den SV-Tagen und der Versicherungsart jedes Monats. Das geht
// nur durch die Datenbank — und über BEIDE Wege, auf denen eine Abrechnung
// gespeichert wird (Fall G), und in der Aufrollung genauso wie in der
// Vorbereitung des Monats (Fall H).
//
// DIE FÄLLE — alle für Dezember 2026, fest, unabhängig vom Tag des Laufs
// (Grenzen 2026: Krankenversicherung 5.812,50 € im Monat und 69.750 € im Jahr,
// Rente 8.450 € und 101.400 €)
//
//   A  Ein Monat über der Grenze. Elf Monate zu 5.000 €, im Dezember 7.000 €
//      Gehalt und 8.500 € Prämie. Beitragspflichtig zur Krankenversicherung
//      waren 55.000 € + 5.812,50 € — Raum 8.937,50 €, die Prämie ist GANZ
//      beitragspflichtig: 14.312,50 € × (7,3 % + 1,45 %) = 1.044,81 + 207,53 =
//      1.252,34 € je Seite. (Mit den vollen 7.000 € gezählt: Raum 7.750 €,
//      1.186,72 € — so stand es da.)
//
//   B  Eine frühere Einmalzahlung, nur zum Teil beitragspflichtig — das
//      Praxis-Beispiel 9 von Haufe (Werte 2026): 5.075 € im Monat; im Mai
//      5.075 € Urlaubsgeld, davon zur Krankenversicherung 3.687,50 €
//      beitragspflichtig (gedruckt); im August 900 € Mehrarbeit, davon 737,50 €
//      (gedruckt); im Dezember 5.000 € Weihnachtsgeld. Die Dezember-Zeile steht
//      bei Haufe hinter einer Bezahlschranke — gerechnet nach dem Wortlaut:
//      bisher 11 × 5.075 + 737,50 + 3.687,50 = 60.250 €, mit dem Dezember
//      65.325 €, Raum 4.425 €. Krankenbeitrag auf 5.075 + 4.425 = 9.500 €:
//      693,50 + 137,75 = 831,25 € je Seite.
//
//   C  Dasselbe, aber Mai und August sind ÄLTERE Abrechnungen ohne die
//      gespeicherte Angabe. Dann rechnet das Programm einen Ersatz: das
//      laufende Entgelt gekappt (August 5.812,50 €), die Einmalzahlung GANZ
//      (Mai 5.075 + 5.075 €). Bisher 45.675 + 10.150 + 5.812,50 = 61.637,50 €,
//      mit dem Dezember 66.712,50 €, Raum 3.037,50 € — zu wenig, und das
//      Programm SAGT es: mit dem Monat, um den es geht.
//
//   D  Die Grenze aus SV-Tagen. Eintritt am 16. März 2026, 6.500 € im Monat,
//      im Dezember 6.500 € Weihnachtsgeld. Der März hat 15 SV-Tage (16. bis
//      30.; der 31. zählt nicht) und 3.250 € Gehalt, beitragspflichtig zur
//      Krankenversicherung bis zur anteiligen Grenze des Monats: 2.906,25 €.
//      Bis Dezember 285 Tage → 69.750 × 285 ÷ 360 = 55.218,75 €;
//      beitragspflichtig waren 2.906,25 + 9 × 5.812,50 = 55.218,75 € — die
//      Grenze ist ausgeschöpft, auf das Weihnachtsgeld fällt kein Krankenbeitrag
//      an: 5.812,50 € × (7,3 % + 1,45 %) = 424,31 + 84,28 = 508,59 € je Seite.
//      (In vollen Monaten ab März: Grenze 58.125 €, 2.906,25 € des
//      Weihnachtsgelds beitragspflichtig, 762,89 € — so stand es da.)
//      Die Rechenweise und ein ganzes Jahr dazu stehen im Beratungsblatt
//      „Beiträge aus Einmalzahlungen" der Techniker Krankenkasse (06/2026,
//      Beispiel 5); die Modultests rechnen es Monat für Monat nach.
//
//   E  Je Zweig getrennt. Januar bis Juni 6.400 € und privat versichert; ab
//      Juli 4.000 € und gesetzlich; im Dezember 15.000 € Prämie. Für die
//      Krankenversicherung zählen Juli bis Dezember: 180 Tage, Grenze
//      34.875 €, beitragspflichtig waren 6 × 4.000 = 24.000 € — Raum 10.875 €.
//      Krankenbeitrag auf 14.875 €: 1.085,88 + 215,69 = 1.301,57 € je Seite.
//      (Die Quelle nennt den Satz — „getrennt für jeden Zweig" — und rechnet
//      kein Beispiel dazu vor; die Zahlen sind MEINE Rechnung danach.)
//
//   F  Monate ohne Abrechnung. Die Person ist seit 2024 da, in diesem Programm
//      liegen aber nur September bis November vor. Gezählt wird, als sei in
//      Januar bis August nichts beitragspflichtig gewesen (das führt zu mehr
//      Beitrag, nicht zu weniger) — und das Programm SAGT es, wo es etwas
//      ausmachen kann: bei 6.000 € im Monat ja, bei 3.000 € nicht.
//
//   G  Der zweite Weg, eine Abrechnung zu speichern (eine einzelne von Hand
//      neu rechnen), schreibt die beiden Angaben mit — sonst stünden die der
//      alten Rechnung neben dem neuen Brutto.
//
//   H  Die Aufrollung nimmt den Eintrittsmonat aus dem Eintrittsdatum. Sie
//      bekam ihn nie genannt und zählte deshalb ab Januar — für jemanden, der
//      im Juni anfing, eine andere Jahresgrenze als die Abrechnung selbst.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (eine eigene Person; ihre früheren Monate legt die
// Prüfung selbst an; am Ende restlos entfernt), nichts Gedeckeltes zählen, jede
// Fähigkeit mit Gegenprobe (die alte Rechnung steht als Zahl daneben).

import { PrismaClient } from '@prisma/client'
import { BASIS, pruefer, login, hole, sende, zuruecksetzen, lohnPerson } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const JAHR = 2026, MONAT = 12
const gf = await login('gf@rheinblick-reha.de')
const anna = await login('anna.fischer@rheinblick-reha.de')
const locationId = (await hole(anna, '/api/auth/me')).body.user.locationId
const NAME = 'Jahresgrenze Einmalzahlung (Prüfung)'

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

await personWeg()
await zuruecksetzen(gf, [[JAHR, MONAT]])
const personId = await lohnPerson(gf, locationId, NAME)
const kundeId = (await prisma.employee.findUnique({ where: { id: personId }, select: { customerId: true } })).customerId

const cent = n => Math.round(n * 100)
const KV = 5812.5, RV = 8450
/** Krankenbeitrag je Seite: der allgemeine Beitrag und der Zusatzbeitrag (2,9 %), jeder für sich gerundet. */
const kvJeSeite = bemessung => Math.round(bemessung * 0.073 * 100 + 1e-7) + Math.round(bemessung * 0.0145 * 100 + 1e-7)

async function stammdaten(monatsgehalt, anders = {}) {
  return sende(gf, `/api/employees/${personId}/payroll-profile`, 'PUT', {
    personalnummer: '9026', steuerId: '20000000026', eintrittsdatum: '2024-03-01',
    steuerklasse: 1, kinderfreibetraege: 0, konfession: 'keine',
    bundesland: 'Berlin', versicherungsart: 'GKV', zusatzbeitrag: 2.9,
    hatKinder: true, kinderUnter25: 1,
    iban: 'DE02120300000000202051', kontoinhaber: NAME,
    elstamStand: `${JAHR}-12-01`, lohnart: 'monat', beschaeftigungsart: 'regulaer', monatsgehalt,
    ...anders,
  })
}
/** Die früheren Monate des Jahres, wie die Prüfung sie haben will — vorher ist keiner da. */
async function vormonate(zeilen) {
  await prisma.payrollEntry.deleteMany({ where: { employeeId: personId, year: JAHR, month: { lt: MONAT } } })
  for (const z of zeilen) {
    await prisma.payrollEntry.create({
      data: {
        employeeId: personId, employeeName: NAME, customerId: kundeId, locationId, year: JAHR, month: z.monat, status: 'approved',
        monthlyWage: z.svBrutto, brutto: z.svBrutto + (z.einmalig ?? 0), steuerBrutto: z.svBrutto, svBrutto: z.svBrutto,
        sonstigeBezuege: z.einmalig ?? 0, svTage: z.svTage ?? 30, insuranceType: z.versicherung ?? 'GKV',
        beitragspflichtigRv: z.rv ?? null, beitragspflichtigKv: z.kv ?? null,
      },
    })
  }
}
async function praemie(betrag, art) {
  for (const z of (await hole(gf, `/api/payroll/einmalzahlung?jahr=${JAHR}&monat=${MONAT}`)).body.zahlungen ?? []) {
    if (z.employeeId === personId) await fetch(`${BASIS}/api/payroll/einmalzahlung?id=${z.id}`, { method: 'DELETE', headers: { cookie: gf } })
  }
  return sende(gf, '/api/payroll/einmalzahlung', 'POST', { employeeId: personId, jahr: JAHR, monat: MONAT, art, betrag, bezeichnung: 'Einmalzahlung (Prüfung D26)' })
}
async function rechnen() {
  const e = (await hole(gf, `/api/payroll?year=${JAHR}&month=${MONAT}`)).body.entries?.find(x => x.employeeId === personId)
  if (e && e.status !== 'draft') await sende(gf, '/api/payroll', 'PATCH', { id: e.id, status: 'draft' })
  const lauf = await sende(gf, '/api/payroll/vorbereiten', 'POST', { year: JAHR, month: MONAT })
  const eintrag = (await hole(gf, `/api/payroll?year=${JAHR}&month=${MONAT}`)).body.entries?.find(x => x.employeeId === personId) ?? {}
  const gespeichert = await prisma.payrollEntry.findUnique({ where: { employeeId_year_month: { employeeId: personId, year: JAHR, month: MONAT } } })
  const hinweise = (lauf.body?.hinweise ?? []).filter(h => h.name === NAME).map(h => h.text)
  return { eintrag, gespeichert, hinweise }
}
const gehtAuf = e => cent(e.totalDeductions) === cent(e.rvAN) + cent(e.kvAN) + cent(e.pvAN) + cent(e.avAN) + cent(e.lohnsteuer) + cent(e.soli) + cent(e.kirchensteuer)
  && cent(e.netto) === cent(e.brutto) - cent(e.totalDeductions)

// ══ A. Ein Monat über der Grenze ═════════════════════════════════════════════
console.log('=== A. Ein Monat über der Grenze ===')
await stammdaten(7000)
await vormonate(Array.from({ length: 11 }, (_, i) => ({ monat: i + 1, svBrutto: 5000 })))
const zA = await praemie(8500, 'praemie')
let r = await rechnen()
check('Die Prämie lässt sich für Dezember 2026 anlegen, und die Abrechnung des Monats entsteht',
  zA.status < 300 && cent(r.eintrag.brutto) === 1550000 && cent(r.eintrag.sonstigeBezuege) === 850000, `HTTP ${zA.status} ${zA.body?.error ?? ''} · Brutto ${r.eintrag.brutto}`)
check('7.000 € Gehalt und 8.500 € Prämie nach elf Monaten zu 5.000 €: Die Prämie ist GANZ beitragspflichtig — der Krankenbeitrag ist 1.252,34 € je Seite',
  cent(r.eintrag.kvAN) === 125234 && cent(r.eintrag.kvAG) === 125234 && kvJeSeite(KV + 8500) === 125234, `Kranken ${r.eintrag.kvAN} / ${r.eintrag.kvAG}`)
check('GEGENPROBE: Mit den vollen 7.000 € gezählt — so stand es da — wären 750 € der Prämie frei geblieben: 1.186,72 € statt 1.252,34 €',
  12 * KV - (55000 + 7000) === 7750 && kvJeSeite(KV + 7750) === 118672)
// Rente: 7.000 + 8.500 = 15.500 € × 9,3 % = 1.441,50 € · Pflege: 14.312,50 × 1,8 % = 257,625 → 257,63 €
check('… zur Rente zählt alles (15.500 € × 9,3 % = 1.441,50 €), zur Pflege dieselbe Bemessung wie zur Krankenversicherung (257,63 €); die Abrechnung geht auf',
  cent(r.eintrag.rvAN) === 144150 && cent(r.eintrag.pvAN) === 25763 && gehtAuf(r.eintrag), `Rente ${r.eintrag.rvAN} · Pflege ${r.eintrag.pvAN}`)
check('Die Abrechnung behauptet nicht, die Prämie liege über der Jahresgrenze',
  !r.hinweise.some(h => /Jahres-Beitragsbemessungsgrenze/.test(h)), r.hinweise.join(' ‖ ').slice(0, 200))
check('Gespeichert wird, was in diesem Monat beitragspflichtig war — je Grenze: zur Rente 15.500 €, zur Krankenversicherung 14.312,50 €',
  cent(r.gespeichert?.beitragspflichtigRv) === 1550000 && cent(r.gespeichert?.beitragspflichtigKv) === 1431250,
  `Rente ${r.gespeichert?.beitragspflichtigRv} · Kranken ${r.gespeichert?.beitragspflichtigKv}`)

// ══ B. Eine frühere Einmalzahlung, nur zum Teil beitragspflichtig ════════════
console.log('\n=== B. Haufe, Praxis-Beispiel 9: der Dezember ===')
await stammdaten(5075)
const monateHaufe = gespeichert => Array.from({ length: 11 }, (_, i) => {
  const monat = i + 1
  if (monat === 5) return { monat, svBrutto: 5075, einmalig: 5075, ...(gespeichert ? { rv: 10150, kv: 5075 + 3687.5 } : {}) }
  if (monat === 8) return { monat, svBrutto: 5975, ...(gespeichert ? { rv: 5975, kv: KV } : {}) }
  return { monat, svBrutto: 5075, rv: 5075, kv: 5075 }
})
await vormonate(monateHaufe(true))
await praemie(5000, 'weihnachtsgeld')
r = await rechnen()
check('5.075 € im Monat, im Mai Urlaubsgeld (zur Krankenversicherung nur 3.687,50 € beitragspflichtig), im August Mehrarbeit über der Grenze: Von 5.000 € Weihnachtsgeld sind 4.425 € beitragspflichtig — gespeichert werden 9.500 €',
  cent(r.gespeichert?.beitragspflichtigKv) === 950000 && 12 * KV - (11 * 5075 + 737.5 + 3687.5 + 5075) === 4425, `Kranken beitragspflichtig ${r.gespeichert?.beitragspflichtigKv}`)
check('… der Krankenbeitrag darauf: 693,50 + 137,75 = 831,25 € je Seite; die Pflege 171,00 €; zur Rente ist das Weihnachtsgeld ganz beitragspflichtig (10.075 € × 9,3 % = 936,98 €)',
  cent(r.eintrag.kvAN) === 83125 && cent(r.eintrag.kvAG) === 83125 && cent(r.eintrag.pvAN) === 17100 && cent(r.eintrag.rvAN) === 93698 && cent(r.gespeichert?.beitragspflichtigRv) === 1007500 && gehtAuf(r.eintrag),
  `Kranken ${r.eintrag.kvAN} · Pflege ${r.eintrag.pvAN} · Rente ${r.eintrag.rvAN}`)
check('GEGENPROBE: Mit dem ganzen Urlaubsgeld und der ganzen Mehrarbeit gezählt — so stand es da — wären nur 2.875 € beitragspflichtig gewesen, 1.550 € zu wenig',
  12 * KV - (11 * 5075 + 900 + 5075 + 5075) === 2875)
check('Weil jede frühere Abrechnung ihre Angabe trägt, steht kein Hinweis auf einen Ersatz da',
  !r.hinweise.some(h => /nicht gespeichert/.test(h)), r.hinweise.join(' ‖ ').slice(0, 200))

// ══ C. Ältere Abrechnungen ohne die Angabe ═══════════════════════════════════
console.log('\n=== C. Mai und August sind ältere Abrechnungen ===')
await vormonate(monateHaufe(false))
r = await rechnen()
/*
 * Bisher: neun Monate zu 5.075 € = 45.675 · Mai ohne Angabe: 5.075 gekappt (unter der Grenze) + 5.075 Urlaubsgeld GANZ
 * = 10.150 · August ohne Angabe: 5.975 an der Grenze gekappt = 5.812,50 · zusammen 61.637,50 €, mit dem Dezember
 * 66.712,50 € — Raum 3.037,50 €. Krankenbeitrag auf 5.075 + 3.037,50 = 8.112,50 €: 592,21 + 117,63 = 709,84 €.
 */
check('Der Ersatz: Das laufende Entgelt des August wird an der Grenze gekappt, das Urlaubsgeld des Mai GANZ gezählt — beitragspflichtig sind dann 3.037,50 € des Weihnachtsgelds, der Krankenbeitrag 709,84 €',
  cent(r.gespeichert?.beitragspflichtigKv) === 811250 && cent(r.eintrag.kvAN) === 70984 && 12 * KV - (45675 + 10150 + KV + 5075) === 3037.5 && kvJeSeite(8112.5) === 70984,
  `Kranken beitragspflichtig ${r.gespeichert?.beitragspflichtigKv} · Beitrag ${r.eintrag.kvAN}`)
check('… und das Programm SAGT, dass es einen Ersatz gerechnet hat — mit dem Monat, in dem eine Einmalzahlung lag (05), nicht mit dem August',
  r.hinweise.some(h => /nicht gespeichert/.test(h) && /\(05\)/.test(h) && !/08/.test(h)), r.hinweise.filter(h => /gespeichert/.test(h)).join(' ‖ ').slice(0, 260))
check('GEGENPROBE: Selbst der Ersatz ist besser als vorher — die ungekappte Mehrarbeit hätte den Raum auf 2.875 € gedrückt',
  3037.5 > 2875 && 3037.5 - 2875 === 900 - 737.5)

// Dazu im Juni eine echte Abfindung (beitragsfrei, §14 SGB IV) — auch sie in einer älteren Abrechnung ohne die Angabe.
await prisma.payrollBonus.create({
  data: { employeeId: personId, employeeName: NAME, customerId: kundeId, locationId, jahr: JAHR, monat: 6, art: 'abfindung', bezeichnung: 'Abfindung (Prüfung D26)', betrag: 3000, beitragsfrei: true },
})
await vormonate(monateHaufe(false).map(z => z.monat === 6 ? { monat: 6, svBrutto: 5075, einmalig: 3000 } : z))
r = await rechnen()
check('Eine beitragsfreie Abfindung im Juni, in einer älteren Abrechnung: Der Ersatz zählt sie NICHT mit — es bleibt bei 3.037,50 € und 709,84 €, und gemeldet wird weiter nur der Mai',
  cent(r.gespeichert?.beitragspflichtigKv) === 811250 && cent(r.eintrag.kvAN) === 70984
    && r.hinweise.some(h => /nicht gespeichert/.test(h) && /\(05\)/.test(h)),
  `Kranken beitragspflichtig ${r.gespeichert?.beitragspflichtigKv} · Beitrag ${r.eintrag.kvAN} · ${r.hinweise.filter(h => /gespeichert/.test(h)).join(' ‖ ').slice(0, 110)}`)
check('GEGENPROBE: Mitgezählt hätte sie den Raum auf 37,50 € gedrückt — beitragspflichtig wären 5.112,50 € statt 8.112,50 € gewesen',
  3037.5 - 3000 === 37.5 && 5075 + 37.5 === 5112.5)
await prisma.payrollBonus.deleteMany({ where: { employeeId: personId, jahr: JAHR, monat: { lt: MONAT } } })

// ══ D. Die Grenze aus SV-Tagen ═══════════════════════════════════════════════
console.log('\n=== D. Eintritt am 16. März: die Grenze aus SV-Tagen ===')
const ueberGrenze = (hinweise) => hinweise.find(h => /über der anteiligen Jahres/.test(h)) ?? ''
await stammdaten(6500, { eintrittsdatum: `${JAHR}-03-16` })
await vormonate([
  { monat: 3, svBrutto: 3250, svTage: 15, rv: 3250, kv: 2906.25 },
  ...Array.from({ length: 8 }, (_, i) => ({ monat: i + 4, svBrutto: 6500, rv: 6500, kv: KV })),
])
await praemie(6500, 'weihnachtsgeld')
r = await rechnen()
check('6.500 € im Monat seit dem 16. März, 6.500 € Weihnachtsgeld: Die Jahresgrenze der Krankenversicherung (285 Tage, 55.218,75 €) ist ausgeschöpft — auf das Weihnachtsgeld fällt KEIN Krankenbeitrag an: 508,59 € je Seite, gespeichert 5.812,50 €',
  cent(r.eintrag.kvAN) === 50859 && cent(r.eintrag.kvAG) === 50859 && kvJeSeite(KV) === 50859 && cent(r.gespeichert?.beitragspflichtigKv) === 581250
    && KV * 285 / 30 === 55218.75 && 2906.25 + 9 * KV === 55218.75,
  `Kranken ${r.eintrag.kvAN} / ${r.eintrag.kvAG} · gespeichert ${r.gespeichert?.beitragspflichtigKv}`)
check('… die Pflege folgt derselben Bemessung (5.812,50 € × 1,8 % = 104,63 €); zur Rente ist das Weihnachtsgeld ganz beitragspflichtig (13.000 € × 9,3 % = 1.209,00 €); die Abrechnung geht auf',
  cent(r.eintrag.pvAN) === 10463 && cent(r.eintrag.rvAN) === 120900 && cent(r.gespeichert?.beitragspflichtigRv) === 1300000 && gehtAuf(r.eintrag),
  `Pflege ${r.eintrag.pvAN} · Rente ${r.eintrag.rvAN}`)
check('… und der Hinweis nennt die Zahlen, an denen es sich nachrechnen lässt: die Grenze, die Tage, was bisher beitragspflichtig war — und nur für die Krankenversicherung',
  ueberGrenze(r.hinweise).includes('Kranken- und Pflegeversicherung: Jahresgrenze 55.218,75 € (285 SV-Tage), davon bisher beitragspflichtig 55.218,75 € — beitragspflichtig sind 0,00 € von 6.500,00 €.')
    && !ueberGrenze(r.hinweise).includes('Renten- und Arbeitslosenversicherung:'),
  ueberGrenze(r.hinweise).slice(0, 330))
check('GEGENPROBE: In vollen Monaten ab März gerechnet — so stand es da — wären 2.906,25 € des Weihnachtsgelds beitragspflichtig gewesen: 762,89 € statt 508,59 €, 254,30 € je Seite, die nicht geschuldet sind',
  10 * KV - (2906.25 + 9 * KV) === 2906.25 && kvJeSeite(KV + 2906.25) === 76289 && 76289 - 50859 === 25430)

// ══ E. Je Zweig getrennt ═════════════════════════════════════════════════════
console.log('\n=== E. Bis Juni privat versichert, ab Juli gesetzlich ===')
await stammdaten(4000)
const monateWechsel = gespeichert => Array.from({ length: 11 }, (_, i) => {
  const monat = i + 1
  if (monat <= 6) return { monat, svBrutto: 6400, versicherung: 'PKV', ...(gespeichert ? { rv: 6400, kv: 0 } : {}) }
  return { monat, svBrutto: 4000, rv: 4000, kv: 4000 }
})
await vormonate(monateWechsel(true))
await praemie(15000, 'praemie')
r = await rechnen()
check('15.000 € Prämie im Dezember: Für die Krankenversicherung gilt die Grenze von Juli bis Dezember (180 Tage, 34.875 €) — beitragspflichtig sind 10.875 €, der Krankenbeitrag 1.301,57 € je Seite, die Pflege 267,75 €',
  cent(r.gespeichert?.beitragspflichtigKv) === 1487500 && cent(r.eintrag.kvAN) === 130157 && cent(r.eintrag.kvAG) === 130157 && kvJeSeite(14875) === 130157
    && cent(r.eintrag.pvAN) === 26775 && KV * 180 / 30 - 6 * 4000 === 10875,
  `gespeichert ${r.gespeichert?.beitragspflichtigKv} · Kranken ${r.eintrag.kvAN} · Pflege ${r.eintrag.pvAN}`)
check('… zur Rente zählt das ganze Jahr: Die Prämie ist ganz beitragspflichtig (19.000 € × 9,3 % = 1.767,00 €); die Abrechnung geht auf; der Hinweis nennt 180 SV-Tage',
  cent(r.eintrag.rvAN) === 176700 && cent(r.gespeichert?.beitragspflichtigRv) === 1900000 && gehtAuf(r.eintrag)
    && ueberGrenze(r.hinweise).includes('Kranken- und Pflegeversicherung: Jahresgrenze 34.875,00 € (180 SV-Tage), davon bisher beitragspflichtig 24.000,00 € — beitragspflichtig sind 10.875,00 € von 15.000,00 €.'),
  `Rente ${r.eintrag.rvAN} · ${ueberGrenze(r.hinweise).slice(0, 230)}`)
check('GEGENPROBE: Zählten die privat versicherten Monate mit ihren Tagen, wäre die ganze Prämie beitragspflichtig (4.125 € zu viel); so, wie es dastand — das ganze Entgelt des Jahres gegen zwölf Monate —, wären es 7.350 € gewesen (3.525 € zu wenig)',
  12 * KV - 6 * 4000 >= 15000 && 15000 - 10875 === 4125 && 12 * KV - (6 * 6400 + 6 * 4000) === 7350 && 10875 - 7350 === 3525)
await vormonate(monateWechsel(false))
r = await rechnen()
check('Sind die privat versicherten Monate ÄLTERE Abrechnungen ohne die gespeicherte Angabe, kommt dasselbe heraus: Der Ersatz zählt für die Krankenversicherung weder ihr Entgelt noch ihre Tage',
  cent(r.gespeichert?.beitragspflichtigKv) === 1487500 && cent(r.eintrag.kvAN) === 130157 && cent(r.eintrag.rvAN) === 176700,
  `gespeichert ${r.gespeichert?.beitragspflichtigKv} · Kranken ${r.eintrag.kvAN} · Rente ${r.eintrag.rvAN}`)

// ══ F. Monate ohne Abrechnung ════════════════════════════════════════════════
console.log('\n=== F. Nur September bis November liegen vor ===')
const ohneAbrechnung = (hinweise) => hinweise.find(h => /keine Abrechnung vor/.test(h)) ?? ''
await stammdaten(6000)
await vormonate([9, 10, 11].map(monat => ({ monat, svBrutto: 6000, rv: 6000, kv: KV })))
await praemie(6000, 'weihnachtsgeld')
r = await rechnen()
check('6.000 € im Monat, 6.000 € Weihnachtsgeld: Gerechnet wird, als sei von Januar bis August nichts beitragspflichtig gewesen — die Prämie ist ganz beitragspflichtig, der Krankenbeitrag 1.033,59 € je Seite',
  cent(r.eintrag.kvAN) === 103359 && kvJeSeite(KV + 6000) === 103359 && cent(r.gespeichert?.beitragspflichtigKv) === 1181250,
  `Kranken ${r.eintrag.kvAN} · gespeichert ${r.gespeichert?.beitragspflichtigKv}`)
check('… und das Programm SAGT, dass es diese Monate nicht kennt — mit den Monaten, und mit der Richtung des Fehlers („zu hoch verbeitragt")',
  ohneAbrechnung(r.hinweise).includes('(01, 02, 03, 04, 05, 06, 07, 08)') && ohneAbrechnung(r.hinweise).includes('zu hoch verbeitragt'),
  ohneAbrechnung(r.hinweise).slice(0, 200))
await vormonate(Array.from({ length: 11 }, (_, i) => ({ monat: i + 1, svBrutto: 6000, rv: 6000, kv: KV })))
r = await rechnen()
check('GEGENPROBE: Liegen alle elf Monate vor, ist der Hinweis weg — und es zeigt sich, was er wert war: Die Grenze ist ausgeschöpft, auf die Prämie fällt kein Krankenbeitrag an (508,59 € statt 1.033,59 €)',
  ohneAbrechnung(r.hinweise) === '' && cent(r.eintrag.kvAN) === 50859 && cent(r.gespeichert?.beitragspflichtigKv) === 581250
    && ueberGrenze(r.hinweise).includes('(360 SV-Tage)'),
  `Kranken ${r.eintrag.kvAN} · ${ohneAbrechnung(r.hinweise).slice(0, 80)}`)
const vollesJahr = { rv: r.gespeichert?.beitragspflichtigRv, kv: r.gespeichert?.beitragspflichtigKv }
await stammdaten(3000)
await vormonate([9, 10, 11].map(monat => ({ monat, svBrutto: 3000, rv: 3000, kv: 3000 })))
await praemie(3000, 'weihnachtsgeld')
r = await rechnen()
check('3.000 € im Monat, 3.000 € Weihnachtsgeld, dieselben acht Monate fehlen: KEIN Hinweis — selbst wenn jeder dieser Monate seine Grenze ganz verbraucht hätte, bliebe die Prämie ganz beitragspflichtig (525,00 € je Seite)',
  ohneAbrechnung(r.hinweise) === '' && cent(r.eintrag.kvAN) === 52500 && kvJeSeite(6000) === 52500
    && 12 * KV - 4 * 3000 - 8 * KV >= 3000,
  `Kranken ${r.eintrag.kvAN} · ${ohneAbrechnung(r.hinweise).slice(0, 120)}`)

// ══ G. Der zweite Weg, eine Abrechnung zu speichern ══════════════════════════
console.log('\n=== G. Eine einzelne Abrechnung von Hand neu rechnen ===')
const vorher = { rv: r.gespeichert?.beitragspflichtigRv, kv: r.gespeichert?.beitragspflichtigKv }
const maske = {
  employeeId: personId, year: JAHR, month: MONAT, monthlyWage: 7000, regularHours: 160, overtimeHours: 0,
  taxClass: 1, childCount: 0, insuranceType: 'GKV', churchTax: false,
}
const lesen = () => prisma.payrollEntry.findUnique({ where: { employeeId_year_month: { employeeId: personId, year: JAHR, month: MONAT } } })
/*
 * §342 Solange die Prämie für den Monat erfasst ist, rechnet der Einzelweg nicht: Er kennt keine Einmalzahlung —
 * die 3.000 € gingen verloren. (Bis dahin überschrieb er an dieser Stelle den Entwurf samt Prämie, und diese
 * Prüfung hielt nur fest, dass die beiden Angaben dem neuen SV-Brutto folgen.) Erst wird also die Ablehnung
 * geprüft, dann die Prämie entfernt — der Entwurf trägt weiter die 6.000 € und 6.000 € des Laufs —, und dann das,
 * worum es hier geht: dass der Weg schreibt.
 */
const mitPraemie = await sende(gf, '/api/payroll', 'POST', maske)
const unberuehrt = await lesen()
check('§342 Mit der erfassten Prämie lehnt der Einzelweg ab und nennt sie (3.000,00 €) — der Entwurf des Laufs steht unverändert da',
  mitPraemie.status === 409 && /für diesen Monat ist eine Einmalzahlung erfasst \(3\.000,00 €\)/.test(mitPraemie.body?.error ?? '')
    && cent(unberuehrt?.beitragspflichtigRv) === 600000 && cent(unberuehrt?.sonstigeBezuege) === 300000 && String(unberuehrt?.updatedAt) === String(r.gespeichert?.updatedAt),
  `HTTP ${mitPraemie.status} ${mitPraemie.body?.error ?? ''} · ${unberuehrt?.beitragspflichtigRv} · Einmalzahlung ${unberuehrt?.sonstigeBezuege}`)
await prisma.payrollBonus.deleteMany({ where: { employeeId: personId, jahr: JAHR, monat: MONAT } })
const vonHand = await sende(gf, '/api/payroll', 'POST', maske)
const nachher = await lesen()
check('Der Entwurf der Vorbereitung trug 6.000 € und 6.000 € (Gehalt und Prämie zu je 3.000 €); ohne die Prämie von Hand mit 7.000 € neu gerechnet, stehen 7.000 € zur Rente und 5.812,50 € zur Krankenversicherung da — die Angaben folgen dem neuen SV-Brutto, und von der Prämie des Entwurfs davor ist nichts übrig',
  cent(vorher.rv) === 600000 && cent(vorher.kv) === 600000 && vonHand.status === 200
    && cent(nachher?.svBrutto) === 700000 && cent(nachher?.beitragspflichtigRv) === 700000 && cent(nachher?.beitragspflichtigKv) === 581250
    && cent(nachher?.sonstigeBezuege) === 0 && cent(nachher?.brutto) === 700000,
  `HTTP ${vonHand.status} ${vonHand.body?.error ?? ''} · vorher ${vorher.rv}/${vorher.kv} · nachher ${nachher?.beitragspflichtigRv}/${nachher?.beitragspflichtigKv} · SV-Brutto ${nachher?.svBrutto}`)
check('GEGENPROBE: Die Zahlen sind andere als vorher und andere als die des vollen Jahres aus F — der Weg schreibt, er lässt nichts stehen',
  cent(nachher?.beitragspflichtigRv) !== cent(vorher.rv) && cent(nachher?.beitragspflichtigKv) !== cent(vorher.kv)
    && cent(vollesJahr.rv) === 1200000 && cent(vollesJahr.kv) === 581250 && cent(nachher?.beitragspflichtigRv) !== cent(vollesJahr.rv))

// ══ H. Die Aufrollung rechnet die Jahresgrenze wie die Abrechnung ════════════
console.log('\n=== H. Eintritt im Juni: Abrechnung und Aufrollung ===')
await stammdaten(6500, { eintrittsdatum: `${JAHR}-06-01` })
await vormonate(Array.from({ length: 6 }, (_, i) => ({ monat: i + 6, svBrutto: 6500, rv: 6500, kv: KV })))
await praemie(6500, 'weihnachtsgeld')
r = await rechnen()
check('6.500 € im Monat seit Juni, 6.500 € Weihnachtsgeld: Sieben Monate, Grenze 40.687,50 €, ausgeschöpft — kein Krankenbeitrag auf das Weihnachtsgeld (508,59 €), und kein Monat gilt als „ohne Abrechnung"',
  cent(r.eintrag.kvAN) === 50859 && 7 * KV === 40687.5 && ohneAbrechnung(r.hinweise) === '' && ueberGrenze(r.hinweise).includes('(210 SV-Tage)'),
  `Kranken ${r.eintrag.kvAN} · ${ueberGrenze(r.hinweise).slice(0, 160)}`)
const frei = await sende(gf, '/api/payroll', 'PATCH', { id: r.eintrag.id, status: 'approved' })
const rolle = await sende(gf, '/api/payroll/aufrollen', 'POST', { jahr: JAHR, monat: MONAT })
const eigene = (rolle.body?.abweichungen ?? []).filter(a => a.employeeId === personId)
check('Freigegeben und gleich aufgerollt: Die Aufrollung rechnet denselben Monat mit derselben Jahresgrenze — keine Abweichung für diese Person',
  frei.status === 200 && rolle.status === 200 && (rolle.body?.geprueft ?? 0) >= 1 && eigene.length === 0
    && !(rolle.body?.nichtRechenbar ?? []).some(n => n.name === NAME),
  `HTTP ${frei.status}/${rolle.status} · geprüft ${rolle.body?.geprueft} · Abweichungen ${JSON.stringify(eigene.map(a => a.differenz)).slice(0, 220)}`)
check('GEGENPROBE: Ab Januar gezählt — so rechnete die Aufrollung — wären fünf Monate Grenze dazugekommen (29.062,50 €), das Weihnachtsgeld ganz beitragspflichtig und der Krankenbeitrag 1.077,34 € statt 508,59 €',
  5 * KV === 29062.5 && kvJeSeite(KV + 6500) === 107734 && 107734 !== 50859)

// ══ Schluss ══════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
await zuruecksetzen(gf, [[JAHR, MONAT]])
await personWeg()
check('Endzustand: Die Person dieser Prüfung ist restlos entfernt — keine Abrechnung in keinem Monat, keine Einmalzahlung, keine Stammdaten',
  await prisma.employee.count({ where: { name: NAME } }) === 0 && await prisma.payrollEntry.count({ where: { employeeId: personId } }) === 0
    && await prisma.payrollBonus.count({ where: { employeeId: personId } }) === 0 && await prisma.employeePayrollProfile.count({ where: { employeeId: personId } }) === 0)
await prisma.$disconnect()

process.exit(bilanz() ? 1 : 0)
