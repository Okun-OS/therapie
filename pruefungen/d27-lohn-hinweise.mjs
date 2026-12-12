// Nachweis D27 (§338): Die Hinweise der Abrechnung werden gespeichert — an der Schnittstelle.
//
//     node --env-file=.env pruefungen/d27-lohn-hinweise.mjs
//
// WORUM ES GEHT
// Die Vorbereitung eines Monats gibt Hinweise zurück: je Person, was der
// Rechenkern meldet (die Märzklausel, den Teilmonat, eine Einmalzahlung über
// der Jahresgrenze …), dazu die Texte der Pfändung, wer NICHT abgerechnet
// wurde und warum, und was den Betrieb betrifft. Die Seite zeigte davon eine
// kurze Meldung mit der Zusammenfassung; die Hinweise je Person zeigte sie
// nie, und nach dem Neuladen war auch der Rest weg. Gefunden am 09.12.2026
// bei §334.
//
// Seit §338 ist jeder Hinweis eine gespeicherte Zeile, und die Abrechnungen
// eines Monats kommen MIT ihren Hinweisen (`GET /api/payroll`).
//
// WAS HIER GEPRÜFT WIRD — an der Schnittstelle; dass es dann auf dem
// Bildschirm steht, prüft `browser/lohn-hinweise.mjs`
//
//   A  Was der Lauf meldet, steht danach bei den Abrechnungen: zur Person,
//      zu einer Person OHNE Abrechnung, zum Betrieb.
//   B  Ein zweiter Lauf ERSETZT — er häuft nicht an. Der Lauf EINES Standorts
//      ersetzt dabei nur, was zu seinen Menschen gehört: Die Hinweise zum
//      Betrieb, die aus anderen Häusern stammen, bleiben stehen. Und kein Lauf
//      fasst die Hinweise eines anderen MONATS an.
//   C  Wer was sieht: Eine Standortleitung sieht die Hinweise zu den
//      Menschen ihres Standorts, nicht die eines anderen; Beschäftigte
//      sehen keine.
//   D  Ein Hinweis, dessen Grund behoben ist, verschwindet mit dem nächsten
//      Lauf — nicht vorher und nicht nie.
//   E  Die Hinweise einer FREIGEGEBENEN Abrechnung bleiben stehen, wie die
//      Abrechnung selbst.
//   F  Der zweite Weg, eine Abrechnung zu speichern (eine einzelne von Hand
//      rechnen), ersetzt die Hinweise dieser Person und lässt die zum
//      Betrieb stehen.
//   G  Eine Korrektur, die in der Abrechnung steckt, steht auch nach dem
//      ZWEITEN Lauf noch da (die Antwort nennt sie nur beim ersten).
//   H  Die Texte der Pfändung — wer wie viel bekommt — kommen an. Sie
//      gingen vorher nirgends hin, nicht einmal in die Antwort.
//
// DER FALL — fest für Dezember 2026, unabhängig vom Tag des Laufs
// Eine eigene Person an einem EIGENEN Standort (damit es eine Leitung gibt,
// die sie nicht sehen darf): Eintritt am 16. März 2026, 6.500 € im Monat,
// 6.500 € Weihnachtsgeld. Die Jahresgrenze der Krankenversicherung ist
// ausgeschöpft — der Rechenkern meldet es mit Zahlen („… Jahresgrenze
// 55.218,75 € (285 SV-Tage) …", §334). Ihre Krankenkasse hat keinen
// hinterlegten Umlagesatz — das ist der Hinweis zum Betrieb. Eine zweite
// Person hat keine Lohn-Stammdaten — sie wird nicht abgerechnet.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (eigene Personen, eigener Standort; am Ende restlos
// entfernt), nichts Gedeckeltes zählen (verglichen werden die Texte und die
// Kennungen der Zeilen, nicht nur ihre Zahl), jede Fähigkeit mit Gegenprobe.

import { PrismaClient } from '@prisma/client'
import { BASIS, pruefer, login, hole, sende, zuruecksetzen, lohnPerson } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const JAHR = 2026, MONAT = 12
const gf = await login('gf@rheinblick-reha.de')
const leitung = await login('leitung@rheinblick-reha.de')
const anna = await login('anna.fischer@rheinblick-reha.de')
const kundeId = (await prisma.user.findFirst({ where: { email: 'gf@rheinblick-reha.de' }, select: { customerId: true } })).customerId
const NAME = 'Lohnhinweise Grenze (Prüfung)'
const NAME_OHNE = 'Lohnhinweise Stammdaten (Prüfung)'
const ORT = 'd27-pruef-standort'
const KASSE = 'Prüfkasse D27'
const GLAEUBIGER = 'Stadtkasse (Prüfung D27)'

async function allesWeg() {
  const ids = (await prisma.employee.findMany({ where: { name: { in: [NAME, NAME_OHNE] } }, select: { id: true } })).map(e => e.id)
  if (ids.length > 0) {
    await prisma.payrollHinweis.deleteMany({ where: { employeeId: { in: ids } } })
    await prisma.pfaendungsAbzug.deleteMany({ where: { employeeId: { in: ids } } })
    await prisma.pfaendung.deleteMany({ where: { employeeId: { in: ids } } })
    await prisma.payrollEntry.deleteMany({ where: { employeeId: { in: ids } } })
    await prisma.payrollBonus.deleteMany({ where: { employeeId: { in: ids } } })
    await prisma.payrollCorrection.deleteMany({ where: { employeeId: { in: ids } } })
    await prisma.employeePayrollProfile.deleteMany({ where: { employeeId: { in: ids } } })
    await prisma.auditLog.deleteMany({ where: { entityId: { in: ids } } })
    await prisma.employee.deleteMany({ where: { id: { in: ids } } })
  }
  // Der Hinweis zum Betrieb, den diese Prüfung ausgelöst hat (er nennt ihre Kasse), und ihr Standort.
  await prisma.payrollHinweis.deleteMany({ where: { customerId: kundeId, employeeId: null, text: { contains: KASSE } } })
  await prisma.location.deleteMany({ where: { id: ORT } })
}
for (const ereignis of ['uncaughtException', 'unhandledRejection']) {
  process.on(ereignis, async fehler => {
    console.error('✗ Die Prüfung ist abgebrochen:', fehler)
    await allesWeg().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    process.exit(1)
  })
}

await allesWeg()
await zuruecksetzen(gf, [[JAHR, MONAT]])
await prisma.location.create({
  data: { id: ORT, customerId: kundeId, name: 'Standort der Prüfung D27', address: 'Prüfweg 338', city: 'Berlin', state: 'BE', bundesland: 'BE', adminId: 'd27-pruefung' },
})
const personId = await lohnPerson(gf, ORT, NAME)
const ohneId = await lohnPerson(gf, ORT, NAME_OHNE)

const KV = 5812.5
const stammdaten = (id, name, mehr = {}) => sende(gf, `/api/employees/${id}/payroll-profile`, 'PUT', {
  personalnummer: '9027', steuerId: '20000000027', eintrittsdatum: `${JAHR}-03-16`,
  steuerklasse: 1, kinderfreibetraege: 0, konfession: 'keine',
  bundesland: 'Berlin', versicherungsart: 'GKV', zusatzbeitrag: 2.9, krankenkasse: KASSE,
  hatKinder: true, kinderUnter25: 1,
  iban: 'DE02120300000000202051', kontoinhaber: name,
  elstamStand: `${JAHR}-12-01`, lohnart: 'monat', beschaeftigungsart: 'regulaer', monatsgehalt: 6500,
  ...mehr,
})
await stammdaten(personId, NAME)
// Die früheren Monate der Person — wie in `d26`, Fall D: der März mit 15 SV-Tagen, danach acht volle Monate über der Grenze.
for (const z of [{ monat: 3, svBrutto: 3250, svTage: 15, rv: 3250, kv: 2906.25 }, ...Array.from({ length: 8 }, (_, i) => ({ monat: i + 4, svBrutto: 6500, svTage: 30, rv: 6500, kv: KV }))]) {
  await prisma.payrollEntry.create({
    data: {
      employeeId: personId, employeeName: NAME, customerId: kundeId, locationId: ORT, year: JAHR, month: z.monat, status: 'approved',
      monthlyWage: z.svBrutto, brutto: z.svBrutto, steuerBrutto: z.svBrutto, svBrutto: z.svBrutto, svTage: z.svTage,
      beitragspflichtigRv: z.rv, beitragspflichtigKv: z.kv,
    },
  })
}
// Ein Hinweis aus dem NOVEMBER — von Hand hingelegt. Kein Lauf dieser Prüfung rechnet den November; er muss am Ende
// noch dastehen, dieselbe Zeile (die Gegenprobe „ein Lauf entfernt die Hinweise aller Monate" blieb sonst unentdeckt).
const HINWEIS_NOVEMBER = 'Hinweis aus dem November (Prüfung D27)'
const november = await prisma.payrollHinweis.create({
  data: { customerId: kundeId, locationId: ORT, employeeId: personId, employeeName: NAME, year: JAHR, month: 11, art: 'hinweis', text: HINWEIS_NOVEMBER },
})
const praemieAnlegen = () => sende(gf, '/api/payroll/einmalzahlung', 'POST', { employeeId: personId, jahr: JAHR, monat: MONAT, art: 'weihnachtsgeld', betrag: 6500, bezeichnung: 'Weihnachtsgeld (Prüfung D27)' })
const praemieWeg = async () => {
  for (const z of (await hole(gf, `/api/payroll/einmalzahlung?jahr=${JAHR}&monat=${MONAT}`)).body.zahlungen ?? []) {
    if (z.employeeId === personId) await fetch(`${BASIS}/api/payroll/einmalzahlung?id=${z.id}`, { method: 'DELETE', headers: { cookie: gf } })
  }
}
const vorbereiten = () => sende(gf, '/api/payroll/vorbereiten', 'POST', { year: JAHR, month: MONAT })
const lesen = async (wer = gf, monat = MONAT) => {
  const a = await hole(wer, `/api/payroll?year=${JAHR}&month=${monat}`)
  return { status: a.status, entries: a.body.entries ?? [], hinweise: a.body.hinweise ?? [] }
}
const zurPerson = (stand, id = personId) => stand.hinweise.filter(h => h.employeeId === id)
const zumBetrieb = stand => stand.hinweise.filter(h => h.employeeId === null)
const texte = zeilen => zeilen.map(h => h.text).sort()
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const GRENZE = 'Kranken- und Pflegeversicherung: Jahresgrenze 55.218,75 € (285 SV-Tage), davon bisher beitragspflichtig 55.218,75 € — beitragspflichtig sind 0,00 € von 6.500,00 €.'

// ══ A. Was der Lauf meldet, steht danach bei den Abrechnungen ════════════════
console.log('=== A. Der Lauf speichert, was er zu sagen hat ===')
const vorher = await lesen()
check('Ausgangszustand: Zu den beiden Personen dieser Prüfung steht noch kein Hinweis da',
  vorher.status === 200 && zurPerson(vorher).length === 0 && zurPerson(vorher, ohneId).length === 0, `HTTP ${vorher.status}`)
await praemieAnlegen()
let lauf = await vorbereiten()
let stand = await lesen()
const ausDerAntwort = (lauf.body.hinweise ?? []).filter(h => h.name === NAME).map(h => h.text).sort()
check('Die Vorbereitung des Monats läuft durch, sagt in ihrer Zusammenfassung, DASS es Hinweise gibt, und nennt, wie viele sie gespeichert hat',
  lauf.status === 200 && /\d+ Hinweis(e)? — sie stehen bei den Abrechnungen/.test(lauf.body.hinweis ?? '') && (lauf.body.hinweiseGespeichert ?? 0) >= 3,
  `HTTP ${lauf.status} ${lauf.body.error ?? ''} · ${String(lauf.body.hinweis).slice(0, 200)} · gespeichert ${lauf.body.hinweiseGespeichert}`)
check('Zur Person steht genau das da, was der Lauf zu ihr gemeldet hat — darunter die Jahresgrenze der Einmalzahlung, mit ihren Zahlen',
  ausDerAntwort.length >= 1 && gleich(texte(zurPerson(stand).filter(h => h.art === 'hinweis')), ausDerAntwort)
    && zurPerson(stand).some(h => h.text.includes(GRENZE)) && zurPerson(stand).every(h => h.employeeName === NAME),
  `Antwort ${ausDerAntwort.length} · gespeichert ${zurPerson(stand).length} · ${zurPerson(stand).map(h => h.text.slice(0, 60)).join(' ‖ ')}`)
check('Die Person OHNE Lohn-Stammdaten hat keine Abrechnung — und der Grund steht da, als Hinweis „unvollständig"',
  !stand.entries.some(e => e.employeeId === ohneId) && zurPerson(stand, ohneId).length === 1
    && zurPerson(stand, ohneId)[0].art === 'unvollstaendig' && zurPerson(stand, ohneId)[0].text === 'Es fehlt: Lohn-Stammdaten fehlen vollständig.',
  JSON.stringify(zurPerson(stand, ohneId).map(h => [h.art, h.text])))
const betriebAntwort = (lauf.body.hinweise ?? []).filter(h => h.name === 'Unternehmen').map(h => h.text).sort()
check('Zum Betrieb steht da, was der Lauf zum Betrieb gemeldet hat — darunter der fehlende Umlagesatz der Krankenkasse dieser Prüfung; an keiner Person',
  betriebAntwort.some(t => t.includes(KASSE)) && gleich(texte(zumBetrieb(stand)), betriebAntwort) && zumBetrieb(stand).every(h => h.art === 'betrieb' && h.employeeName === null),
  `Antwort ${betriebAntwort.length} · gespeichert ${zumBetrieb(stand).length} · ${betriebAntwort.map(t => t.slice(0, 70)).join(' ‖ ')}`)
check('GEGENPROBE: Vor dem Lauf stand keiner dieser Hinweise da — sie kommen aus dem Lauf, nicht aus einem Rest',
  zurPerson(vorher).length === 0 && !zumBetrieb(vorher).some(h => h.text.includes(KASSE)))
const imNovember = await lesen(gf, 11)
check('Die Hinweise gehören zu IHREM Monat: Bei den Abrechnungen des Novembers steht zur Person der Hinweis des Novembers und keiner aus dem Dezember — auch der zum Betrieb nicht; und im Dezember steht der des Novembers nicht',
  imNovember.status === 200 && imNovember.entries.some(e => e.employeeId === personId)
    && gleich(zurPerson(imNovember).map(h => h.text), [HINWEIS_NOVEMBER]) && !zumBetrieb(imNovember).some(h => h.text.includes(KASSE))
    && !zurPerson(stand).some(h => h.text === HINWEIS_NOVEMBER),
  `HTTP ${imNovember.status} · zur Person ${JSON.stringify(zurPerson(imNovember).map(h => h.text.slice(0, 50)))} · zum Betrieb ${zumBetrieb(imNovember).filter(h => h.text.includes(KASSE)).length}`)

// ══ B. Ein zweiter Lauf ersetzt ══════════════════════════════════════════════
console.log('\n=== B. Der zweite Lauf ersetzt — er häuft nicht an ===')
const ersterLauf = { person: zurPerson(stand), betrieb: zumBetrieb(stand), ohne: zurPerson(stand, ohneId) }
lauf = await vorbereiten()
stand = await lesen()
check('Nach dem zweiten Lauf stehen zur Person dieselben Hinweise da, jeder EINMAL — und zum Betrieb und zur Person ohne Stammdaten ebenso',
  gleich(texte(zurPerson(stand)), texte(ersterLauf.person)) && zurPerson(stand).length === ersterLauf.person.length
    && gleich(texte(zumBetrieb(stand)), texte(ersterLauf.betrieb)) && zurPerson(stand, ohneId).length === 1,
  `Person ${zurPerson(stand).length}/${ersterLauf.person.length} · Betrieb ${zumBetrieb(stand).length}/${ersterLauf.betrieb.length} · ohne ${zurPerson(stand, ohneId).length}`)
check('… und es sind NEUE Zeilen: Der Lauf hat die alten entfernt und seine eigenen angelegt (keine Kennung ist geblieben)',
  !zurPerson(stand).some(h => ersterLauf.person.some(a => a.id === h.id)) && !zumBetrieb(stand).some(h => ersterLauf.betrieb.some(a => a.id === h.id)))

// Der Lauf EINES Standorts — des anderen, in dem die Personen dieser Prüfung nicht arbeiten.
const nachGanzemLauf = { person: zurPerson(stand), betrieb: zumBetrieb(stand) }
const einHaus = await sende(gf, '/api/payroll/vorbereiten', 'POST', { year: JAHR, month: MONAT, locationId: 'seed-standort-reha' })
stand = await lesen()
const kasseVorher = nachGanzemLauf.betrieb.filter(h => h.text.includes(KASSE)).map(h => h.id).sort()
check('Nur EIN Standort wird vorbereitet (ein anderer): Der Hinweis zum Betrieb, der aus dem Haus dieser Prüfung stammt, bleibt stehen — dieselbe Zeile; und die Hinweise zu ihren Personen auch',
  einHaus.status === 200 && kasseVorher.length >= 1 && gleich(zumBetrieb(stand).filter(h => h.text.includes(KASSE)).map(h => h.id).sort(), kasseVorher)
    && gleich(zurPerson(stand).map(h => h.id).sort(), nachGanzemLauf.person.map(h => h.id).sort()),
  `HTTP ${einHaus.status} ${einHaus.body.error ?? ''} · Kasse vorher ${kasseVorher.length}, nachher ${zumBetrieb(stand).filter(h => h.text.includes(KASSE)).length}`)
check('… und zum Betrieb steht nichts doppelt: Was der Lauf des einen Hauses meldet und schon dasteht, legt er nicht noch einmal an',
  new Set(zumBetrieb(stand).map(h => h.text)).size === zumBetrieb(stand).length && zumBetrieb(stand).length >= nachGanzemLauf.betrieb.length,
  `${zumBetrieb(stand).length} Zeilen, ${new Set(zumBetrieb(stand).map(h => h.text)).size} verschiedene Texte`)
check('GEGENPROBE: Der Lauf über den GANZEN Betrieb davor hatte genau diese Zeile ersetzt — eine neue Kennung, derselbe Text',
  !kasseVorher.some(id => ersterLauf.betrieb.some(a => a.id === id)) && ersterLauf.betrieb.some(h => h.text.includes(KASSE)))

// ══ C. Wer was sieht ═════════════════════════════════════════════════════════
console.log('\n=== C. Wer die Hinweise sieht ===')
const beiLeitung = await lesen(leitung)
const beiAnna = await hole(anna, `/api/payroll?year=${JAHR}&month=${MONAT}`)
check('Die Leitung eines ANDEREN Standorts sieht keinen Hinweis zu den beiden Personen — und auch ihre Abrechnung nicht',
  beiLeitung.status === 200 && zurPerson(beiLeitung).length === 0 && zurPerson(beiLeitung, ohneId).length === 0
    && !beiLeitung.entries.some(e => e.employeeId === personId) && !beiLeitung.hinweise.some(h => h.employeeName === NAME || h.employeeName === NAME_OHNE),
  `HTTP ${beiLeitung.status} · zur Person ${zurPerson(beiLeitung).length}`)
check('… die Hinweise zum Betrieb sieht sie: Sie nennen keinen Menschen',
  gleich(texte(zumBetrieb(beiLeitung)), texte(zumBetrieb(stand))) && zumBetrieb(beiLeitung).length >= 1)
check('Beschäftigte bekommen die Abrechnungen des Monats nicht — und damit keinen Hinweis',
  beiAnna.status === 403 && beiAnna.body.hinweise === undefined, `HTTP ${beiAnna.status}`)
check('GEGENPROBE: Die Unternehmensebene sieht die Hinweise zur Person — die Grenze verläuft am Standort, nicht an der Schnittstelle',
  zurPerson(stand).some(h => h.text.includes(GRENZE)))

// ══ D. Ein behobener Hinweis verschwindet ════════════════════════════════════
console.log('\n=== D. Der Grund ist behoben ===')
await praemieWeg()
const dazwischen = await lesen()
check('Die Einmalzahlung ist gelöscht, aber noch nicht neu gerechnet: Der Hinweis steht noch da — er gehört zu der Rechnung, die dasteht',
  zurPerson(dazwischen).some(h => h.text.includes(GRENZE)))
await stammdaten(ohneId, NAME_OHNE, { personalnummer: '9028', steuerId: '20000000028', eintrittsdatum: '2024-03-01', monatsgehalt: 3000 })
lauf = await vorbereiten()
stand = await lesen()
check('Nach dem nächsten Lauf ist er weg — zur Jahresgrenze steht bei der Person nichts mehr',
  lauf.status === 200 && !zurPerson(stand).some(h => /Jahres-Beitragsbemessungsgrenze|Jahresgrenze/.test(h.text)),
  zurPerson(stand).map(h => h.text.slice(0, 70)).join(' ‖ '))
check('… und die zweite Person hat jetzt Stammdaten: Sie hat eine Abrechnung, und der Hinweis „unvollständig" ist verschwunden',
  stand.entries.some(e => e.employeeId === ohneId) && !zurPerson(stand, ohneId).some(h => h.art === 'unvollstaendig'),
  JSON.stringify(zurPerson(stand, ohneId).map(h => [h.art, h.text.slice(0, 50)])))

// ══ E. Die Hinweise einer freigegebenen Abrechnung bleiben ═══════════════════
console.log('\n=== E. Freigegeben heißt: auch die Hinweise bleiben stehen ===')
await praemieAnlegen()
await vorbereiten()
stand = await lesen()
const vorFreigabe = { person: zurPerson(stand), betrieb: zumBetrieb(stand), andere: zurPerson(stand, ohneId) }
const eintrag = stand.entries.find(e => e.employeeId === personId)
const frei = await sende(gf, '/api/payroll', 'PATCH', { id: eintrag?.id, status: 'approved' })
lauf = await vorbereiten()
stand = await lesen()
check('Die Abrechnung der Person ist freigegeben; der nächste Lauf lässt sie unverändert — und ihre Hinweise sind DIESELBEN Zeilen wie vorher',
  frei.status === 200 && (lauf.body.gesperrt ?? []).includes(NAME) && vorFreigabe.person.some(h => h.text.includes(GRENZE))
    && gleich(zurPerson(stand).map(h => h.id).sort(), vorFreigabe.person.map(h => h.id).sort()),
  `HTTP ${frei.status} · gesperrt ${JSON.stringify(lauf.body.gesperrt ?? []).slice(0, 80)} · ${zurPerson(stand).length}/${vorFreigabe.person.length}`)
check('GEGENPROBE: Die Hinweise zum Betrieb hat derselbe Lauf ersetzt — neue Zeilen, gleicher Text; stehen bleibt nur, was zu einer freigegebenen Abrechnung gehört',
  zumBetrieb(stand).length >= 1 && gleich(texte(zumBetrieb(stand)), texte(vorFreigabe.betrieb)) && !zumBetrieb(stand).some(h => vorFreigabe.betrieb.some(a => a.id === h.id)))

// ══ F. Der Einzelweg ═════════════════════════════════════════════════════════
console.log('\n=== F. Eine einzelne Abrechnung von Hand rechnen ===')
await sende(gf, '/api/payroll', 'PATCH', { id: eintrag?.id, status: 'draft', notes: '' })
const maske = {
  employeeId: personId, year: JAHR, month: MONAT, monthlyWage: 3000, regularHours: 160, overtimeHours: 0,
  taxClass: 6, childCount: 0, insuranceType: 'GKV', churchTax: false,
}
/*
 * §342 Für den Monat ist das Weihnachtsgeld erfasst — damit lehnt der Einzelweg ab (er kennt keine Einmalzahlung,
 * sie ginge verloren). Bis dahin überschrieb er hier den Entwurf samt Weihnachtsgeld. Erst die Ablehnung: Was der
 * Lauf zu sagen hatte, muss danach noch dastehen. Dann ohne das Weihnachtsgeld, worum es in diesem Abschnitt geht.
 */
const vorDemVersuch = await lesen()
const abgelehnt = await sende(gf, '/api/payroll', 'POST', maske)
stand = await lesen()
check('§342 Solange das Weihnachtsgeld erfasst ist, lehnt der Einzelweg ab und nennt es (6.500,00 €) — die Hinweise des Laufs stehen weiter da, dieselben Zeilen, auch der zur Jahresgrenze',
  abgelehnt.status === 409 && /für diesen Monat ist eine Einmalzahlung erfasst \(6\.500,00 €\)/.test(abgelehnt.body.error ?? '')
    && zurPerson(stand).length >= 1 && gleich(zurPerson(stand).map(h => h.id).sort(), zurPerson(vorDemVersuch).map(h => h.id).sort())
    && zurPerson(stand).some(h => h.text.includes(GRENZE)),
  `HTTP ${abgelehnt.status} ${abgelehnt.body.error ?? ''} · ${zurPerson(stand).length}/${zurPerson(vorDemVersuch).length}`)
await praemieWeg()
const betriebVorher = zumBetrieb(await lesen())
const vonHand = await sende(gf, '/api/payroll', 'POST', maske)
stand = await lesen()
const warnungen = (vonHand.body.warnings ?? [])
const genannt6 = (vonHand.body.hinweise ?? []).map(h => h.text).sort()
check('Ohne das Weihnachtsgeld, von Hand mit Steuerklasse 6 gerechnet: Der Rechenkern meldet es — und an der Abrechnung steht genau, was die Antwort nennt: dass sie von Hand gerechnet ist, wo sie von den Stammdaten abweicht, und was der Rechenkern zur Person meldet; der Hinweis zur Jahresgrenze aus dem Lauf davor ist ersetzt',
  vonHand.status === 200 && warnungen.includes('Steuerklasse 6: volle Besteuerung ohne Freibeträge.')
    && zurPerson(stand).some(h => h.art === 'hinweis' && h.text === 'Steuerklasse 6: volle Besteuerung ohne Freibeträge.')
    && zurPerson(stand).filter(h => h.art === 'vonHand').length === 1
    && zurPerson(stand).some(h => h.text === 'Abweichend von den Lohn-Stammdaten: Steuerklasse 6 statt 1 · Monatsgehalt 3.000,00 € statt 6.500,00 €.')
    && genannt6.length >= 3 && gleich(texte(zurPerson(stand)), genannt6) && !zurPerson(stand).some(h => h.text.includes(GRENZE)),
  `HTTP ${vonHand.status} ${vonHand.body.error ?? ''} · ${zurPerson(stand).map(h => h.text.slice(0, 50)).join(' ‖ ')}`)
check('… die Hinweise zum Betrieb: nichts entfernt und nichts verdoppelt — dieselben Zeilen wie vorher, denn was dieser Weg zum Betrieb meldet (der fehlende Satz der Kasse), stand schon da; und an der Person steht davon nichts',
  betriebVorher.length >= 1 && gleich(zumBetrieb(stand).map(h => h.id).sort(), betriebVorher.map(h => h.id).sort())
    && (vonHand.body.betrieb ?? []).some(t => t.includes(KASSE)) && !zurPerson(stand).some(h => /U1-Satz|U2-Satz|Insolvenzgeldumlage für/.test(h.text)),
  `Betrieb ${zumBetrieb(stand).length}/${betriebVorher.length} · gemeldet: ${(vonHand.body.betrieb ?? []).map(t => t.slice(0, 60)).join(' ‖ ')}`)
// Der Monat bekommt sein Weihnachtsgeld zurück — die Abschnitte danach rechnen ihn wieder im Lauf.
await praemieAnlegen()

// ══ G. Eine Korrektur bleibt stehen ══════════════════════════════════════════
console.log('\n=== G. Eine Korrektur aus einer Aufrollung ===')
await prisma.payrollCorrection.create({
  data: {
    employeeId: personId, employeeName: NAME, customerId: kundeId, locationId: ORT, jahr: JAHR, monat: 10, ausgleichJahr: JAHR, ausgleichMonat: MONAT,
    grund: 'Prüfung D27', werteAlt: {}, werteNeu: {}, differenzBrutto: 20, differenzNetto: 12.34, differenzLohnsteuer: 3, differenzSvAN: 4.66, differenzSvAG: 4.66, erstelltVon: 'Prüfung D27',
  },
})
lauf = await vorbereiten()
stand = await lesen()
const korrekturEins = zurPerson(stand).filter(h => h.art === 'ausgeglichen')
const genannt = (lauf.body.ausgeglichen ?? []).filter(a => a.name === NAME).length
lauf = await vorbereiten()
stand = await lesen()
const korrekturZwei = zurPerson(stand).filter(h => h.art === 'ausgeglichen')
check('Die Korrektur wird ausgeglichen, und an der Abrechnung steht es, mit dem Betrag („Nachzahlung aus Oktober 2026: +12,34 € netto") — nach dem ersten Lauf und nach dem zweiten, jedes Mal einmal',
  genannt === 1 && korrekturEins.length === 1 && korrekturZwei.length === 1 && korrekturZwei[0].text === korrekturEins[0].text && korrekturEins[0].text === 'Nachzahlung aus Oktober 2026: +12,34 € netto',
  `genannt ${genannt} · erster Lauf ${korrekturEins.length} · zweiter ${korrekturZwei.length} · ${korrekturEins[0]?.text ?? ''}`)
check('GEGENPROBE: Die ANTWORT des zweiten Laufs nennt die Korrektur nicht mehr (sie ist schon ausgeglichen) — wer nur die Antwort speicherte, verlöre den Hinweis, während das Geld in der Abrechnung bleibt',
  (lauf.body.ausgeglichen ?? []).filter(a => a.name === NAME).length === 0
    && Math.abs((stand.entries.find(e => e.employeeId === personId)?.korrekturNetto ?? 0) - 12.34) < 0.005,
  `in der Antwort ${(lauf.body.ausgeglichen ?? []).filter(a => a.name === NAME).length} · Korrektur in der Abrechnung ${stand.entries.find(e => e.employeeId === personId)?.korrekturNetto}`)

// ══ H. Die Pfändung ══════════════════════════════════════════════════════════
console.log('\n=== H. Was die Pfändung zu sagen hat ===')
const ohnePfaendung = zurPerson(stand).filter(h => h.text.startsWith('Pfändung: '))
const pf = await sende(gf, '/api/payroll/pfaendung', 'POST', {
  employeeId: personId, glaeubiger: GLAEUBIGER, aktenzeichen: '12 M 338/26', zugestelltAm: `${JAHR}-01-10`, forderung: 4000, unterhaltspflichten: 0,
})
lauf = await vorbereiten()
stand = await lesen()
const pfaendung = zurPerson(stand).filter(h => h.text.startsWith('Pfändung: '))
const einbehalten = stand.entries.find(e => e.employeeId === personId)?.pfaendungBetrag ?? 0
check('Für die Person läuft eine Pfändung, und im Lohn wird einbehalten: Bei ihrer Abrechnung steht, wie gerechnet wurde und an wen wie viel geht',
  !!pf.body.pfaendung?.id && einbehalten > 0 && pfaendung.length >= 2 && pfaendung.some(h => h.text.startsWith(`Pfändung: An ${GLAEUBIGER}: `)),
  `HTTP ${pf.status} ${pf.body.error ?? ''} · einbehalten ${einbehalten} · ${pfaendung.map(h => h.text.slice(0, 80)).join(' ‖ ')}`)
check('… und dieselben Texte nennt die Antwort des Laufs — vorher gingen sie nirgends hin',
  gleich(texte(pfaendung), (lauf.body.hinweise ?? []).filter(h => h.name === NAME && h.text.startsWith('Pfändung: ')).map(h => h.text).sort()))
check('GEGENPROBE: Ohne Pfändung stand dazu nichts da',
  ohnePfaendung.length === 0)

// ══ Kein Lauf fasst einen anderen Monat an ═══════════════════════════════════
console.log('\n=== Der November nach allen Läufen des Dezembers ===')
const novemberJetzt = await prisma.payrollHinweis.findMany({ where: { employeeId: personId, year: JAHR, month: 11 } })
check('Zwölf Läufe und eine Abrechnung von Hand im Dezember — der Hinweis des Novembers steht noch da, dieselbe Zeile',
  novemberJetzt.length === 1 && novemberJetzt[0].id === november.id && novemberJetzt[0].text === HINWEIS_NOVEMBER,
  JSON.stringify(novemberJetzt.map(h => [h.id === november.id, h.text])))

// ══ Schluss ══════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
await zuruecksetzen(gf, [[JAHR, MONAT]])
await allesWeg()
check('Endzustand: Die beiden Personen, ihr Standort und jeder Hinweis zu ihnen sind restlos entfernt — auch der zum Betrieb, den ihre Krankenkasse ausgelöst hat',
  await prisma.employee.count({ where: { name: { in: [NAME, NAME_OHNE] } } }) === 0
    && await prisma.payrollHinweis.count({ where: { employeeId: { in: [personId, ohneId] } } }) === 0
    && await prisma.payrollHinweis.count({ where: { customerId: kundeId, text: { contains: KASSE } } }) === 0
    && await prisma.payrollEntry.count({ where: { employeeId: { in: [personId, ohneId] } } }) === 0
    && await prisma.pfaendung.count({ where: { employeeId: personId } }) === 0
    && await prisma.location.count({ where: { id: ORT } }) === 0)
await prisma.$disconnect()

process.exit(bilanz() ? 1 : 0)
