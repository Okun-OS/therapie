// Nachweis D28 (§335): Eine Einmalzahlung im Minijob, in der kurzfristigen
// Beschäftigung und im Übergangsbereich — am laufenden Programm.
//
//     node --env-file=.env pruefungen/d28-einmalzahlung-sonderformen.mjs
//
// WORUM ES GEHT
// Für diese drei Arten hat das laufende Entgelt seine eigene Rechnung. Eine
// Einmalzahlung lief DANEBEN durch die Rechnung des Regelfalls, und beides
// wurde addiert. Gemessen am 09.12.2026:
//
//   Minijob, 550 € im Monat, 300 € Weihnachtsgeld — dem Arbeitnehmer wurden
//   83,25 € abgezogen statt 30,60 € (Kranken-, Pflege-, Arbeitslosen- und der
//   halbe Rentenbeitrag auf das Weihnachtsgeld), der Arbeitgeber führte darauf
//   weder die Pauschalen noch die Pauschsteuer ab.
//   Kurzfristig, 1.500 € und 400 € Prämie — je 84,60 € Beiträge in einer
//   Beschäftigung, die in allen Zweigen versicherungsfrei ist.
//   Übergangsbereich, 1.200 € + 600 € — die Formel auf 1.200 € und daneben der
//   Regelbeitrag auf 600 €.
//
// Und, beim Minijob gefunden: Die Pauschsteuer von 2 % wurde IMMER gebucht,
// auch ohne den Haken in den Stammdaten (der ist anfangs nicht gesetzt). Der
// Beleg sagte dann „dieser Verdienst gehört nicht in Ihre Steuererklärung",
// während Lohnsteuer einbehalten wurde, und der Jahresabschluss ließ den Monat
// aus der Bescheinigung.
//
// WAS HIER GEPRÜFT WIRD — an Zahlen, die nicht aus dem Programm stammen
//
//   A  Minijob mit Einmalzahlung: die Sätze des Gesetzes auf den GANZEN
//      Betrag (Minijob-Zentrale: „grundsätzlich die gleichen Abgaben wie für
//      den laufenden Verdienst").
//   B  Mit Befreiung von der Rentenpflicht: kein Abzug, auch nicht auf die
//      Einmalzahlung.
//   C  Die Minijob-Zentrale, Beispiel 1: 600 € + 600 € sind 650 € im Schnitt —
//      das Programm rechnet als Minijob und SAGT, was daraus folgen kann.
//   D  Minijob ohne Pauschsteuer: keine Pauschsteuer, Lohnsteuer nach den
//      Steuermerkmalen, der Beleg behauptet nichts anderes, und der
//      Jahresabschluss bescheinigt den Lohn.
//   E  Kurzfristig: beitragsfrei, auch die Einmalzahlung.
//   F  Übergangsbereich: 700 € + 300 € ergeben auf den Cent das
//      durchgerechnete Beispiel 7 des TK-Beratungsblatts für 1.000 € (2026).
//   G  Übergangsbereich über der Obergrenze: 1.900 € + 300 € — Beiträge aus
//      dem tatsächlichen Entgelt (Gemeinsames Rundschreiben vom 20.12.2022,
//      Ziffer 4.3.3.3, Beispiel 27).
//   H  Gegenprobe: Im Regelfall bleibt alles, wie es war.
//
// DER FALL — fest für Dezember 2026, unabhängig vom Tag des Laufs
// Eine eigene Person, deren Stammdaten die Prüfung von Abschnitt zu Abschnitt
// umstellt. Am Ende ist sie restlos entfernt.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (eigene Person, eigene Einmalzahlungen), nichts
// Gedeckeltes zählen (verglichen werden Beträge auf den Cent und ganze Sätze),
// jede Fähigkeit mit Gegenprobe.

import zlib from 'node:zlib'
import { PrismaClient } from '@prisma/client'
import { BASIS, pruefer, login, hole, sende, zuruecksetzen, lohnPerson } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const JAHR = 2026, MONAT = 12
const gf = await login('gf@rheinblick-reha.de')
const anna = await login('anna.fischer@rheinblick-reha.de')
const locationId = (await hole(anna, '/api/auth/me')).body.user.locationId
const NAME = 'Einmalzahlung Sonderform (Prüfung)'

async function personWeg() {
  const ids = (await prisma.employee.findMany({ where: { name: NAME }, select: { id: true } })).map(e => e.id)
  if (ids.length === 0) return
  await prisma.payrollHinweis.deleteMany({ where: { employeeId: { in: ids } } })
  await prisma.payrollEntry.deleteMany({ where: { employeeId: { in: ids } } })
  await prisma.payrollBonus.deleteMany({ where: { employeeId: { in: ids } } })
  await prisma.payrollCorrection.deleteMany({ where: { employeeId: { in: ids } } })
  await prisma.employeePayrollProfile.deleteMany({ where: { employeeId: { in: ids } } })
  // Die Belege, die Abschnitt D erzeugt (sie liegen in der Datenbank, nicht im Objektspeicher — `treiber: db`).
  await prisma.storedFile.deleteMany({ where: { ownerType: 'employee', ownerId: { in: ids } } })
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

const cent = n => Math.round(n * 100)

/** Sichtbarer Text einer PDF-Datei — Ströme entpacken, Zeichenketten dekodieren (wie in `d14`). */
function pdfText(buf) {
  const roh = buf.toString('latin1')
  let inhalt = ''
  const re = /stream\r?\n/g
  let m
  while ((m = re.exec(roh))) {
    const start = m.index + m[0].length
    const ende = roh.indexOf('endstream', start)
    if (ende < 0) continue
    try {
      inhalt += zlib.inflateSync(Buffer.from(roh.slice(start, ende), 'latin1')).toString('latin1')
    } catch { /* nicht jeder Strom ist ein Inhaltsstrom */ }
  }
  return [...inhalt.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)].map(t => Buffer.from(t[1], 'hex').toString('latin1')).join('\n')
}

async function stammdaten(anders = {}) {
  return sende(gf, `/api/employees/${personId}/payroll-profile`, 'PUT', {
    personalnummer: '9028', steuerId: '20000000028', eintrittsdatum: '2024-03-01',
    steuerklasse: 1, kinderfreibetraege: 0, konfession: 'keine',
    bundesland: 'Berlin', versicherungsart: 'GKV', zusatzbeitrag: 2.9,
    hatKinder: true, kinderUnter25: 1,
    iban: 'DE02120300000000202051', kontoinhaber: NAME,
    elstamStand: `${JAHR}-12-01`, lohnart: 'monat', beschaeftigungsart: 'regulaer', monatsgehalt: 3000,
    ...anders,
  })
}
/** Die Einmalzahlung des Monats setzen — `0` heißt: keine. Vorher ist keine da. */
async function einmalzahlung(betrag, art = 'weihnachtsgeld') {
  for (const z of (await hole(gf, `/api/payroll/einmalzahlung?jahr=${JAHR}&monat=${MONAT}`)).body.zahlungen ?? []) {
    if (z.employeeId === personId) await fetch(`${BASIS}/api/payroll/einmalzahlung?id=${z.id}`, { method: 'DELETE', headers: { cookie: gf } })
  }
  if (betrag > 0) {
    const r = await sende(gf, '/api/payroll/einmalzahlung', 'POST', { employeeId: personId, jahr: JAHR, monat: MONAT, art, betrag, bezeichnung: 'Einmalzahlung (Prüfung D28)' })
    if (r.status !== 200) throw new Error(`Die Einmalzahlung ließ sich nicht anlegen: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
  }
}
/** Den Monat rechnen und lesen: die gespeicherte Abrechnung und die Hinweise, die bei ihr stehen (§338). */
async function rechnen() {
  const vorher = (await hole(gf, `/api/payroll?year=${JAHR}&month=${MONAT}`)).body.entries?.find(x => x.employeeId === personId)
  if (vorher && vorher.status !== 'draft') await sende(gf, '/api/payroll', 'PATCH', { id: vorher.id, status: 'draft' })
  const lauf = await sende(gf, '/api/payroll/vorbereiten', 'POST', { year: JAHR, month: MONAT })
  const monat = (await hole(gf, `/api/payroll?year=${JAHR}&month=${MONAT}`)).body
  const e = monat.entries?.find(x => x.employeeId === personId) ?? {}
  const hinweise = (monat.hinweise ?? []).filter(h => h.employeeId === personId).map(h => h.text)
  return { lauf: lauf.status, e, hinweise }
}
const an = e => [e.rvAN, e.kvAN, e.pvAN, e.avAN]
const ag = e => [e.rvAG, e.kvAG, e.pvAG, e.avAG]
const gleich = (a, b) => JSON.stringify(a.map(cent)) === JSON.stringify(b.map(cent))
const gehtAuf = e => cent(e.totalDeductions) === cent(e.rvAN) + cent(e.kvAN) + cent(e.pvAN) + cent(e.avAN) + cent(e.lohnsteuer) + cent(e.soli) + cent(e.kirchensteuer)
  && cent(e.netto) === cent(e.brutto) - cent(e.totalDeductions)
const zeig = e => `AN ${an(e).join(' / ')} · AG ${ag(e).join(' / ')} · Pauschsteuer ${e.pauschsteuerAG} · Lohnsteuer ${e.lohnsteuer} · netto ${e.netto} · Art ${e.beschaeftigungsart}`

// ══ A. Minijob mit Einmalzahlung ═════════════════════════════════════════════
console.log('=== A. Minijob, 550 € im Monat, 300 € Weihnachtsgeld ===')
const MINI = { beschaeftigungsart: 'minijob', monatsgehalt: 550, pauschalsteuer: true }
const angelegt = await stammdaten(MINI)
await einmalzahlung(300)
let r = await rechnen()
check('Die Person ist eingerichtet, und der Monat lässt sich rechnen: ein Minijob mit 850 € brutto in diesem Monat',
  angelegt.status === 200 && r.lauf === 200 && r.e.beschaeftigungsart === 'minijob' && cent(r.e.brutto) === 85000 && cent(r.e.sonstigeBezuege) === 30000,
  `Stammdaten HTTP ${angelegt.status} · Lauf HTTP ${r.lauf} · ${zeig(r.e)} · brutto ${r.e.brutto}`)
check('Dem Arbeitnehmer wird der Eigenanteil zur Rente aus dem GANZEN Betrag abgezogen — 3,6 % von 850 € = 30,60 € — und sonst nichts: netto 819,40 €',
  gleich(an(r.e), [30.6, 0, 0, 0]) && cent(r.e.netto) === 81940 && cent(r.e.lohnsteuer) === 0 && gehtAuf(r.e), zeig(r.e))
check('Der Arbeitgeber zahlt die Pauschalen aus dem ganzen Betrag — 15 % = 127,50 € zur Rente, 13 % = 110,50 € zur Krankenversicherung — und 2 % Pauschsteuer = 17,00 €',
  gleich(ag(r.e), [127.5, 110.5, 0, 0]) && cent(r.e.pauschsteuerAG) === 1700, zeig(r.e))
check('Was auf die Einmalzahlung entfällt, steht für sich da: 10,80 € beim Arbeitnehmer, 84,00 € beim Arbeitgeber',
  cent(r.e.svANSonstige) === 1080 && cent(r.e.svAGSonstige) === 8400, `AN ${r.e.svANSonstige} · AG ${r.e.svAGSonstige}`)
check('An der Abrechnung steht, womit gerechnet wurde und was die Zahlung für den regelmäßigen Verdienst ausmacht: (12 × 550,00 € + 300,00 €) ÷ 12 = 575,00 € — unter der Grenze',
  r.hinweise.some(h => h.startsWith('Einmalzahlung im Minijob: Laufendes Entgelt und Einmalzahlung sind zusammen als Minijob verbeitragt (850,00 €)'))
    && r.hinweise.some(h => h.includes('Als regelmäßiger Verdienst gerechnet bleibt es darunter: (12 × 550,00 € + 300,00 €) ÷ 12 = 575,00 €'))
    && !r.hinweise.some(h => /Jahres-Beitragsbemessungsgrenze/.test(h)),
  r.hinweise.map(h => h.slice(0, 90)).join(' ‖ '))
await einmalzahlung(0)
r = await rechnen()
check('GEGENPROBE: Ohne die Einmalzahlung ist es der Monat, den man kennt — 19,80 € Eigenanteil, 82,50 € und 71,50 € Pauschalen, 11,00 € Pauschsteuer, netto 530,20 €; und kein Satz zur Einmalzahlung',
  gleich(an(r.e), [19.8, 0, 0, 0]) && gleich(ag(r.e), [82.5, 71.5, 0, 0]) && cent(r.e.pauschsteuerAG) === 1100 && cent(r.e.netto) === 53020
    && !r.hinweise.some(h => /Einmalzahlung/.test(h)),
  `${zeig(r.e)} · ${r.hinweise.length} Hinweise`)

// ══ B. Befreit von der Rentenpflicht ═════════════════════════════════════════
console.log('\n=== B. Minijob, von der Rentenversicherung befreit ===')
await stammdaten({ ...MINI, rvBefreiung: true })
await einmalzahlung(300)
r = await rechnen()
check('Mit Befreiung wird dem Arbeitnehmer NICHTS abgezogen, auch nicht auf das Weihnachtsgeld (vorher 27,90 € Rente darauf): netto 850,00 €; die Pauschalen des Arbeitgebers bleiben',
  gleich(an(r.e), [0, 0, 0, 0]) && cent(r.e.netto) === 85000 && gleich(ag(r.e), [127.5, 110.5, 0, 0]), zeig(r.e))

// ══ C. Die Zahlung, die aus dem Minijob keinen mehr macht ════════════════════
console.log('\n=== C. Minijob-Zentrale, Beispiel 1: 600 € im Monat, 600 € Weihnachtsgeld ===')
await stammdaten({ ...MINI, monatsgehalt: 600 })
await einmalzahlung(600)
r = await rechnen()
check('Gerechnet wird als Minijob — 3,6 % von 1.200 € = 43,20 €, Pauschalen 180,00 € und 156,00 € —, und das Programm entscheidet NICHT, ob es einer bleibt',
  r.e.beschaeftigungsart === 'minijob' && gleich(an(r.e), [43.2, 0, 0, 0]) && gleich(ag(r.e), [180, 156, 0, 0]), zeig(r.e))
check('… aber es SAGT es, mit der Rechnung der Minijob-Zentrale: (12 × 600,00 € + 600,00 €) ÷ 12 = 650,00 € — über der Grenze von 603 €; zugesichert wäre das „von Beginn an KEIN Minijob"',
  r.hinweise.some(h => h.includes('(12 × 600,00 € + 600,00 €) ÷ 12 = 650,00 € — ÜBER der Geringfügigkeitsgrenze von 603 €') && h.includes('von Beginn an KEIN Minijob') && h.includes('gerechnet wurde als Minijob')),
  r.hinweise.map(h => h.slice(0, 110)).join(' ‖ '))

// ══ D. Minijob ohne Pauschsteuer ═════════════════════════════════════════════
console.log('\n=== D. Minijob OHNE gewählte Pauschsteuer ===')
const jahresabschluss = async () => ((await hole(gf, `/api/payroll/jahresabschluss?jahr=${JAHR}`)).body.mitarbeiter ?? []).find(m => m.employeeId === personId)?.werte ?? {}
async function beleg() {
  await sende(gf, '/api/payroll/beleg', 'POST', { year: JAHR, month: MONAT, employeeId: personId })
  const akte = (await hole(gf, `/api/files?ownerType=employee&ownerId=${personId}`)).body.dateien ?? []
  const belege = akte.filter(d => d.kategorie === 'lohnabrechnung').sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))
  if (belege.length === 0) return ''
  const datei = await fetch(`${BASIS}/api/files/${belege[0].id}`, { headers: { cookie: gf } })
  return pdfText(Buffer.from(await datei.arrayBuffer()))
}
const SATZ = 'Dieser Verdienst geh'            // „… gehört nicht in Ihre Steuererklärung" — der Satz des Belegs bei Pauschsteuer
await stammdaten({ ...MINI, pauschalsteuer: true, steuerklasse: 6 })
await einmalzahlung(0)
r = await rechnen()
const belegMit = await beleg()
const abschlussMit = await jahresabschluss()
check('Zum Vergleich MIT dem Haken, Steuerklasse 6: 11,00 € Pauschsteuer, keine Lohnsteuer; der Beleg sagt, der Verdienst gehöre nicht in die Steuererklärung; der Jahresabschluss führt die 550 € als pauschal versteuert',
  cent(r.e.pauschsteuerAG) === 1100 && cent(r.e.lohnsteuer) === 0 && belegMit.includes(SATZ) && cent(abschlussMit.pauschalVersteuert) === 55000,
  `${zeig(r.e)} · Beleg: ${belegMit.includes(SATZ)} · pauschal ${abschlussMit.pauschalVersteuert} · Bruttoarbeitslohn ${abschlussMit.bruttoarbeitslohn}`)
await stammdaten({ ...MINI, pauschalsteuer: false, steuerklasse: 6 })
r = await rechnen()
const belegOhne = await beleg()
const abschlussOhne = await jahresabschluss()
check('OHNE den Haken gibt es keine Pauschsteuer: 0,00 € beim Arbeitgeber, und beim Arbeitnehmer die Lohnsteuer nach seinen Steuermerkmalen (vorher beides zugleich: 61,91 € einbehalten und 11,00 € gebucht)',
  cent(r.e.pauschsteuerAG) === 0 && cent(r.e.lohnsteuer) > 0 && gleich(an(r.e), [19.8, 0, 0, 0]) && gehtAuf(r.e), zeig(r.e))
check('Der Beleg behauptet dann NICHT mehr, der Verdienst gehöre nicht in die Steuererklärung',
  belegOhne.length > 200 && !belegOhne.includes(SATZ), `Beleg ${belegOhne.length} Zeichen · Satz darin: ${belegOhne.includes(SATZ)}`)
check('Der Jahresabschluss bescheinigt den Lohn: Die 550 € stehen im Bruttoarbeitslohn und nicht mehr bei „pauschal versteuert"',
  cent(abschlussOhne.pauschalVersteuert) === 0 && cent(abschlussOhne.bruttoarbeitslohn) === cent(abschlussMit.bruttoarbeitslohn) + 55000,
  `pauschal ${abschlussMit.pauschalVersteuert} → ${abschlussOhne.pauschalVersteuert} · Bruttoarbeitslohn ${abschlussMit.bruttoarbeitslohn} → ${abschlussOhne.bruttoarbeitslohn}`)
check('An der Abrechnung steht, was daraus folgt und wo man es ändert — „Minijob ohne Pauschsteuer: …"',
  r.hinweise.filter(h => h.startsWith('Minijob ohne Pauschsteuer: Besteuert wird nach den Steuermerkmalen (ELStAM)')).length === 1,
  r.hinweise.map(h => h.slice(0, 80)).join(' ‖ '))

// ══ E. Kurzfristige Beschäftigung ════════════════════════════════════════════
console.log('\n=== E. Kurzfristig, 1.500 € und 400 € Prämie ===')
await stammdaten({ beschaeftigungsart: 'kurzfristig', monatsgehalt: 1500 })
await einmalzahlung(400, 'praemie')
r = await rechnen()
check('Beitragsfrei in allen Zweigen — auch die Prämie (vorher je 84,60 € Beiträge, neben dem Satz „beitragsfrei in allen Zweigen")',
  r.e.beschaeftigungsart === 'kurzfristig' && cent(r.e.brutto) === 190000 && gleich(an(r.e), [0, 0, 0, 0]) && gleich(ag(r.e), [0, 0, 0, 0])
    && cent(r.e.svANSonstige) === 0 && cent(r.e.svAGSonstige) === 0 && gehtAuf(r.e),
  zeig(r.e))

// ══ F. Übergangsbereich ══════════════════════════════════════════════════════
console.log('\n=== F. Übergangsbereich, 700 € im Monat, 300 € Einmalzahlung — das Beispiel der TK für 1.000 € ===')
await stammdaten({ beschaeftigungsart: 'regulaer', monatsgehalt: 700, hatKinder: false, kinderUnter25: 0, zusatzbeitrag: 2.69 })
await einmalzahlung(300)
r = await rechnen()
// TK-Beratungsblatt 2026, Beispiel 7 (1.000 €, kinderlos, Zusatzbeitrag 2,69 %): Kranken 41,49 + 7,64 · Pflege 10,23 +
// 5,12 Zuschlag · Rente 52,86 · Arbeitslosen 7,39 — zusammen 124,73 €; Arbeitgeber 83,21 + 15,34 · 20,51 · 106,00 · 14,81.
check('Die Formel läuft über laufendes Entgelt und Einmalzahlung ZUSAMMEN: 700 € + 300 € ergeben beim Arbeitnehmer auf den Cent das durchgerechnete Beispiel der TK für 1.000 € — zusammen 124,73 €',
  r.e.beschaeftigungsart === 'uebergangsbereich' && gleich(an(r.e), [52.86, 49.13, 15.35, 7.39]) && cent(r.e.rvAN + r.e.kvAN + r.e.pvAN + r.e.avAN) === 12473 && gehtAuf(r.e),
  zeig(r.e))
check('… und beim Arbeitgeber: 106,00 € Rente, 98,55 € Kranken, 20,51 € Pflege, 14,81 € Arbeitslosen — zusammen 239,87 €',
  gleich(ag(r.e), [106, 98.55, 20.51, 14.81]) && cent(r.e.rvAG + r.e.kvAG + r.e.pvAG + r.e.avAG) === 23987, zeig(r.e))
check('An der Abrechnung steht, worauf gerechnet wurde — in deutscher Schreibweise: „Beiträge auf 854,06 € statt auf 1.000,00 €; … nach 568,36 €" und dass die Formel beides zusammen nimmt',
  r.hinweise.includes('Übergangsbereich: Beiträge auf 854,06 € statt auf 1.000,00 €; der Arbeitnehmeranteil bemisst sich nach 568,36 €.')
    && r.hinweise.includes('Einmalzahlung im Übergangsbereich: Die Formel ist auf laufendes Entgelt und Einmalzahlung zusammen angewandt (1.000,00 €).'),
  r.hinweise.map(h => h.slice(0, 100)).join(' ‖ '))
await einmalzahlung(0)
r = await rechnen()
check('GEGENPROBE: Ohne die Einmalzahlung wird auf 700 € gerechnet — 510,28 € und 138,87 € (Tabelle der Rentenversicherung für 2026), Rente Arbeitnehmer 12,91 €',
  r.hinweise.includes('Übergangsbereich: Beiträge auf 510,28 € statt auf 700,00 €; der Arbeitnehmeranteil bemisst sich nach 138,87 €.') && cent(r.e.rvAN) === 1291,
  `${zeig(r.e)} · ${r.hinweise.map(h => h.slice(0, 70)).join(' ‖ ')}`)

// ══ G. Über der Obergrenze ═══════════════════════════════════════════════════
console.log('\n=== G. Übergangsbereich, 1.900 € im Monat, 300 € Weihnachtsgeld — der Monat liegt über 2.000 € ===')
await stammdaten({ beschaeftigungsart: 'regulaer', monatsgehalt: 1900 })
await einmalzahlung(300)
r = await rechnen()
check('In diesem Monat gelten die allgemeinen Regeln: Beiträge aus dem tatsächlichen Entgelt von 2.200 €, je zur Hälfte — 204,60 € Rente, 192,50 € Kranken, 39,60 € Pflege, 28,60 € Arbeitslosen',
  r.e.beschaeftigungsart === 'uebergangsbereich' && gleich(an(r.e), [204.6, 192.5, 39.6, 28.6]) && gleich(ag(r.e), [204.6, 192.5, 39.6, 28.6]) && gehtAuf(r.e),
  zeig(r.e))
check('… und an der Abrechnung steht, warum: „Mit ihr liegt das Entgelt dieses Monats bei 2.200,00 € — über 2.000,00 €"; weder der Satz zur ermäßigten Bemessung noch „der Arbeitnehmeranteil ist deshalb vermindert" steht da',
  r.hinweise.some(h => h.startsWith('Einmalzahlung im Übergangsbereich: Mit ihr liegt das Entgelt dieses Monats bei 2.200,00 € — über 2.000,00 €.'))
    && !r.hinweise.some(h => /Beiträge auf .* statt auf/.test(h)) && !r.hinweise.some(h => /Der Arbeitnehmeranteil ist deshalb vermindert/.test(h)),
  r.hinweise.map(h => h.slice(0, 100)).join(' ‖ '))
await einmalzahlung(0)
r = await rechnen()
check('GEGENPROBE: Im Monat ohne die Einmalzahlung gilt wieder die Formel — 1.900 € liegen im Übergangsbereich, der Arbeitnehmer zahlt weniger als die Hälfte, und DORT steht der Satz von der Ermäßigung',
  r.hinweise.some(h => /^Übergangsbereich: Beiträge auf 1\.885,41 € statt auf 1\.900,00 €/.test(h)) && cent(r.e.rvAN) < cent(r.e.rvAG)
    && r.hinweise.includes('Das Entgelt liegt im Übergangsbereich (603 € bis 2.000 €). Der Arbeitnehmeranteil ist deshalb vermindert (§20 Abs.2a SGB IV).'),
  `${zeig(r.e)} · ${r.hinweise.map(h => h.slice(0, 80)).join(' ‖ ')}`)

// ══ H. Der Regelfall ═════════════════════════════════════════════════════════
console.log('\n=== H. Gegenprobe: der Regelfall, 3.000 € und 300 € ===')
await stammdaten({ beschaeftigungsart: 'regulaer', monatsgehalt: 3000 })
await einmalzahlung(300)
r = await rechnen()
// 3.300 €: Rente 9,3 % = 306,90 · Kranken 7,3 % + 1,45 % = 240,90 + 47,85 · Pflege 1,8 % = 59,40 · Arbeitslosen 1,3 % = 42,90
check('Im Regelfall hat sich nichts geändert: Beiträge je zur Hälfte aus 3.300 €, die Einmalzahlung läuft durch die Jahresgrenze, und kein Satz zu einer Sonderform',
  r.e.beschaeftigungsart === 'regulaer' && gleich(an(r.e), [306.9, 288.75, 59.4, 42.9]) && gleich(ag(r.e), [306.9, 288.75, 59.4, 42.9])
    && cent(r.e.beitragspflichtigKv) === 330000 && cent(r.e.pauschsteuerAG) === 0 && !r.hinweise.some(h => /Minijob|Übergangsbereich/.test(h)),
  `${zeig(r.e)} · beitragspflichtig KV ${r.e.beitragspflichtigKv}`)

// ══ Aufräumen ════════════════════════════════════════════════════════════════
await einmalzahlung(0)
await personWeg()
const rest = await prisma.employee.count({ where: { name: NAME } })
  + await prisma.payrollEntry.count({ where: { employeeId: personId } })
  + await prisma.payrollHinweis.count({ where: { employeeId: personId } })
  + await prisma.payrollBonus.count({ where: { employeeId: personId } })
  + await prisma.employeePayrollProfile.count({ where: { employeeId: personId } })
  + await prisma.storedFile.count({ where: { ownerType: 'employee', ownerId: personId } })
check('Endzustand: Von der Person dieser Prüfung ist nichts geblieben — keine Stammdaten, keine Abrechnung, kein Hinweis, keine Einmalzahlung, kein Beleg', rest === 0, `${rest} Zeilen`)
await prisma.$disconnect()
process.exit(bilanz() ? 1 : 0)
