/**
 * §346 Nachweis: die Kita-Edition, Stufe 7 (erster Teil) — die Termine der
 * Einrichtung.
 *
 * WAS HIER BEWIESEN WIRD
 *   • WER SCHREIBT: die Leitung, für ihre Häuser. Nicht die Fachkraft, nicht
 *     die Eltern, nicht die Leitung des Nachbarhauses, nicht der fremde
 *     Träger — und ein fremdes Haus sieht aus wie eines, das es nicht gibt.
 *   • WER LIEST: Leitung und Team die Termine ihrer Häuser, die Fachkraft
 *     OHNE Dienst und ohne Eintrag im Zugriffsprotokoll (im Termin steht kein
 *     Kind). Eltern nur, was ihre eigenen Kinder betrifft: das ganze Haus und
 *     die Gruppe, in der das Kind AM TAG DES TERMINS ist — nicht die andere
 *     Gruppe, nicht das andere Haus, nichts „nur für das Team", nichts nach
 *     dem Ende der Betreuung. Die Anfrage der Eltern lässt sich mit keiner
 *     Angabe auf ein anderes Haus richten.
 *   • WAS ANGENOMMEN WIRD: jede Regel mit ihrer Grenze — und was abgelehnt
 *     wird, steht danach nicht in der Datenbank.
 *   • SERIEN: die richtigen Tage, ein Tag fällt aus und findet wieder statt,
 *     der Monatsletzte rutscht nicht.
 *   • KEIN KIND IM TEXT: Der Nachname eines Kindes des Hauses wird
 *     nachgefragt, nicht verboten.
 *   • DIE FRIST: Der tägliche Lauf löscht einen Termin 365 Tage nach seinem
 *     letzten Tag — und genau den.
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand: zwei eigene Häuser mit eigenen Gruppen, Kindern
 *    und Zugängen. Endzustand: Edition aus, nichts davon da.
 * 2. Nichts zählen, was gedeckelt sein kann: Verglichen werden die MENGEN der
 *    Kennungen und Tage, nicht „mindestens einer".
 * 3. Jede Fähigkeit hat ihre Gegenprobe.
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const C = 'seed-kunde-kita'
const H1 = 'ak-pruef-haus-eins', H2 = 'ak-pruef-haus-zwei'
const HAEUSER = [H1, H2]
const G1 = 'ak-pruef-gruppe-eins', G2 = 'ak-pruef-gruppe-zwei', G3 = 'ak-pruef-gruppe-drei'
const GX = 'ak-pruef-gruppe-haus-zwei'
const GRUPPEN = [G1, G2, G3, GX]
const F1 = 'ak-pruef-kraft-eins'
const MAIL = {
  leitung: 'ak-leitung@pruefung.test', leitung2: 'ak-leitung2@pruefung.test', f1: 'ak-f1@pruefung.test',
  e1: 'ak-eltern1@pruefung.test', e2: 'ak-eltern2@pruefung.test', e3: 'ak-eltern3@pruefung.test',
  e0: 'ak-eltern0@pruefung.test',
}

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const gleich = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({ where: { locationId: { in: HAEUSER } }, select: { id: true } })).map(k => k.id)
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaTermin.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.kitaTermin.deleteMany({ where: { customerId: C, angelegtVon: 'ak-pruefung' } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: GRUPPEN } } })
  await prisma.closurePeriod.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: GRUPPEN } } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: F1 } })
  await prisma.location.deleteMany({ where: { id: { in: HAEUSER } } })
}
async function endzustand() {
  await wegraeumen()
  await prisma.customer.updateMany({ where: { id: { in: [A, C] } }, data: { kitaEdition: false } })
}
for (const ereignis of ['uncaughtException', 'unhandledRejection']) {
  process.on(ereignis, async fehler => {
    console.error('✗ Die Prüfung ist abgebrochen:', fehler)
    await endzustand().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    process.exit(1)
  })
}
await wegraeumen()
await prisma.customer.updateMany({ where: { id: { in: [A, C] } }, data: { kitaEdition: false } })

// ══ Einrichten ═════════════════════════════════════════════════════════════
const hash = await bcrypt.hash('Test1234!', 4)
for (const [id, name] of [[H1, 'Prüfhaus Termine'], [H2, 'Prüfhaus Termine Zwei']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 11', city: 'Berlin', state: 'BE', adminId: 'ak-pruefung' },
  })
}
const gruppe = (id, locationId, name, sortOrder) => prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder } })
await gruppe(G1, H1, 'Termingruppe Bären', 1); await gruppe(G2, H1, 'Termingruppe Igel', 2); await gruppe(G3, H1, 'Termingruppe Auflösung', 3)
await gruppe(GX, H2, 'Termingruppe Haus Zwei', 1)
await prisma.employee.create({
  data: { id: F1, name: 'Termin Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
})
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Termin Leitung Haus Eins', 'admin', { locationId: H1 })
await konto(MAIL.leitung2, 'Termin Leitung Haus Zwei', 'admin', { locationId: H2 })
const uF1 = await konto(MAIL.f1, 'Termin Fachkraft', 'employee', { employeeId: F1, locationId: H1 })
const uE1 = await konto(MAIL.e1, 'Termin Eltern Eins', 'sorgeberechtigt')
const uE2 = await konto(MAIL.e2, 'Termin Eltern Zwei', 'sorgeberechtigt')
const uE3 = await konto(MAIL.e3, 'Termin Eltern Drei', 'sorgeberechtigt')
await konto(MAIL.e0, 'Termin Eltern ohne Kind', 'sorgeberechtigt')

const okun = await login('okun@okun.de')
const traeger = await login('gf@kita-regenbogen.de')
const fremd = await login('leitung@kita-sonnenschein.de')
const leitung = await login(MAIL.leitung)
const leitung2 = await login(MAIL.leitung2)
const f1 = await login(MAIL.f1)
const e1 = await login(MAIL.e1), e2 = await login(MAIL.e2), e3 = await login(MAIL.e3), e0 = await login(MAIL.e0)
const schalte = (customerId, aktiv) => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId, aktiv })
for (const kunde of [A, C]) await schalte(kunde, true)
let r

console.log('=== 0. Ausgangslage ===')
const uebersicht = await hole(traeger, '/api/kita/uebersicht')
const heute = uebersicht.body.tag
check('Die Edition ist an, der Server nennt den Tag des Betriebs', /^\d{4}-\d{2}-\d{2}$/.test(heute ?? ''), String(heute))
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung',
  await tageslaufAbwarten(prisma, A, heute))
const T = n => tagPlus(heute, n)

// ── Kinder und ihre Eltern ─────────────────────────────────────────────────
//
//   Anna Terminkind    Haus eins, Bären                        Eltern eins
//   Emil Terminkind    Haus eins, Bären — betreut nur bis +10  Eltern eins
//   Bodo Terminkind    Haus eins, Igel                         Eltern zwei
//   Karl Terminkind    Haus eins, Bären bis +20, Igel ab +21   Eltern zwei
//   Berta Klein        Haus eins, Bären                        (ihr Nachname für die Rückfrage)
//   Xenia Fremdhaus    Haus zwei                               Eltern drei
//   Yara Terminkind    Haus eins, Igel                         Eltern drei — ein Kind in JEDEM Haus
const AB = T(-400)
const kind = async (vorname, nachname, locationId, unitId) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId, vorname, nachname, betreuungVon: AB } })
  if (unitId) await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
const anna = await kind('Anna', 'Terminkind', H1, G1), emil = await kind('Emil', 'Terminkind', H1, G1)
const bodo = await kind('Bodo', 'Terminkind', H1, G2), karl = await kind('Karl', 'Terminkind', H1, null)
await kind('Berta', 'Klein', H1, G1)
const xenia = await kind('Xenia', 'Fremdhaus', H2, GX)
const yara = await kind('Yara', 'Terminkind', H1, G2)
await prisma.kind.update({ where: { id: emil }, data: { betreuungBis: T(10) } })
await prisma.kindGruppe.create({ data: { kindId: karl, unitId: G1, von: AB, bis: T(20) } })
await prisma.kindGruppe.create({ data: { kindId: karl, unitId: G2, von: T(21) } })
// Der Kontakt geht über die Schnittstelle (der Name liegt verschlüsselt), das Konto hängt die Prüfung an.
const elternteil = async (kindId, name, userId) => {
  const k = await sende(traeger, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis: 'Mutter', sorgeberechtigt: true })
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
  return k.status
}
const eingerichtet = [
  await elternteil(anna, 'Terminmutter Eins', uE1.id), await elternteil(emil, 'Terminmutter Eins', uE1.id),
  await elternteil(bodo, 'Terminmutter Zwei', uE2.id), await elternteil(karl, 'Terminmutter Zwei', uE2.id),
  await elternteil(xenia, 'Terminmutter Drei', uE3.id), await elternteil(yara, 'Terminmutter Drei', uE3.id),
]
check('Sechs Kinder haben einen bestätigten Elternteil mit Konto', eingerichtet.every(s => s === 201 || s === 200), eingerichtet.join(' '))

const liste = (cookie, frage = '') => hole(cookie, `/api/kita/termine${frage}`)
const elternliste = (cookie, frage = '') => hole(cookie, `/api/eltern/termine${frage}`)
const lege = (cookie, daten) => sende(cookie, '/api/kita/termine', 'POST', daten)
const aendere = (cookie, id, daten) => sende(cookie, `/api/kita/termine/${id}`, 'PATCH', daten)
const loesche = (cookie, id) => sende(cookie, `/api/kita/termine/${id}`, 'DELETE')
const anzahl = () => prisma.kitaTermin.count({ where: { locationId: { in: HAEUSER } } })
const GUT = { locationId: H1, titel: 'Sommerfest der Prüfung', art: 'fest', datum: T(3), von: '15:00', bis: '17:00', ort: 'Garten' }

// ══ 1. Wer schreibt ════════════════════════════════════════════════════════
console.log('\n=== 1. Wer schreibt ===')
r = await lege(null, GUT)
check('Ohne Anmeldung: 401', r.status === 401, `HTTP ${r.status}`)
r = await lege(f1, GUT)
check('Die Fachkraft legt keinen Termin an: 403', r.status === 403, `HTTP ${r.status}`)
r = await lege(e1, GUT)
check('Eltern legen keinen Termin an: 403', r.status === 403, `HTTP ${r.status}`)
r = await lege(fremd, GUT)
check('Der fremde Träger: 404 — das Haus sieht aus wie eines, das es nicht gibt', r.status === 404, `HTTP ${r.status}`)
r = await lege(leitung2, GUT)
check('Die Leitung des Nachbarhauses: 404', r.status === 404, `HTTP ${r.status}`)
r = await lege(leitung, { ...GUT, locationId: 'gibt-es-nicht' })
check('Ein Haus, das es nicht gibt: 404 — dieselbe Antwort', r.status === 404, `HTTP ${r.status}`)
check('Nichts davon steht in der Datenbank', await anzahl() === 0)
r = await lege(leitung, GUT)
const tHaus = r.body.id
check('GEGENPROBE: Die Leitung des Hauses legt denselben Termin an — 201', r.status === 201 && typeof tHaus === 'string', `HTTP ${r.status}`)
const zeile = await prisma.kitaTermin.findUnique({ where: { id: tHaus } })
check('Gespeichert mit Haus, Kunde, Verfasserin — und dem letzten Tag, nach dem der tägliche Lauf fragt',
  zeile?.locationId === H1 && zeile.customerId === A && zeile.angelegtVon === uLeitung.id && zeile.letzterTag === T(3)
    && zeile.fuerEltern === true && zeile.unitIds.length === 0 && zeile.wiederholung === 'keine')

for (const [wer, cookie, erwartet] of [['die Fachkraft', f1, 403], ['Eltern', e1, 403], ['der fremde Träger', fremd, 404], ['die Leitung des Nachbarhauses', leitung2, 404]]) {
  const a = await aendere(cookie, tHaus, { ...GUT, titel: 'Geändert von fremder Hand' })
  const b = await aendere(cookie, tHaus, { ausfall: T(3), faelltAus: true })
  const c = await loesche(cookie, tHaus)
  check(`Ändern, ausfallen lassen, löschen — ${wer}: ${erwartet}`,
    a.status === erwartet && b.status === erwartet && c.status === erwartet, `HTTP ${a.status} ${b.status} ${c.status}`)
}
check('Der Termin steht unverändert da',
  (await prisma.kitaTermin.findUnique({ where: { id: tHaus } }))?.titel === GUT.titel)

// ══ 2. Was angenommen wird ═════════════════════════════════════════════════
console.log('\n=== 2. Was angenommen wird ===')
const vorher = await anzahl()
const abgelehnt = [
  ['ohne Titel', { titel: '' }],
  ['mit zwei Zeichen Titel', { titel: 'ab' }],
  ['mit 121 Zeichen Titel — abgelehnt, nicht gekürzt', { titel: 'x'.repeat(121) }],
  ['mit einer Beschreibung von 2001 Zeichen', { beschreibung: 'x'.repeat(2001) }],
  ['mit einem Tag, den es nicht gibt', { datum: `${heute.slice(0, 4)}-02-30` }],
  ['ohne Tag', { datum: undefined }],
  ['mit einem letzten Tag vor dem ersten', { bisDatum: T(2) }],
  ['über 43 Tage', { bisDatum: T(3 + 42) }],
  ['mit einem Ende ohne Beginn', { von: '', bis: '17:00' }],
  ['mit einem Ende vor dem Beginn', { von: '17:00', bis: '15:00' }],
  ['mit einer Uhrzeit, die es nicht gibt', { von: '25:00', bis: '' }],
  ['mit einer Art, die es nicht gibt', { art: 'geheim' }],
  ['mit einer Wiederholung, die es nicht gibt', { wiederholung: 'taeglich' }],
  ['als Serie ohne Ende', { wiederholung: 'woechentlich' }],
  ['als Serie, die am ersten Tag endet', { wiederholung: 'woechentlich', serieBis: T(3) }],
  ['als Serie über mehr als zwei Jahre', { wiederholung: 'woechentlich', serieBis: T(3 + 732) }],
  ['als Serie über mehrere Tage', { wiederholung: 'woechentlich', serieBis: T(40), bisDatum: T(4) }],
  ['für die Gruppe des anderen Hauses', { unitIds: [GX] }],
  ['für eine Gruppe, die es nicht gibt', { unitIds: [G1, 'gibt-es-nicht'] }],
  ['mit Gruppen, die keine Liste sind', { unitIds: G1 }],
  ['mit „für Eltern" als Wort', { fuerEltern: 'ja' }],
  ['mehr als ein Jahr zurück', { datum: T(-366), von: '', bis: '' }],
]
const antworten = []
for (const [, mehr] of abgelehnt) antworten.push((await lege(leitung, { ...GUT, ...mehr })).status)
for (let i = 0; i < abgelehnt.length; i++) {
  check(`Abgelehnt: ${abgelehnt[i][0]} — 400`, antworten[i] === 400, `HTTP ${antworten[i]}`)
}
check('Von alledem steht nichts in der Datenbank', await anzahl() === vorher, `${await anzahl()} statt ${vorher}`)

const grenzen = [
  ['120 Zeichen Titel', { titel: 'x'.repeat(120) }],
  ['genau 42 Tage', { bisDatum: T(3 + 41), von: '', bis: '' }],
  ['eine Serie über genau zwei Jahre', { wiederholung: 'jaehrlich', serieBis: T(3 + 731) }],
  ['genau 365 Tage zurück', { datum: T(-365), von: '', bis: '' }],
  ['über Nacht bei mehreren Tagen: Ende 08:00 nach Beginn 16:00', { bisDatum: T(4), von: '16:00', bis: '08:00' }],
]
const grenzIds = []
for (const [name, mehr] of grenzen) {
  r = await lege(leitung, { ...GUT, ...mehr })
  grenzIds.push(r.body.id)
  check(`GEGENPROBE an der Grenze: ${name} — 201`, r.status === 201, `HTTP ${r.status} ${r.body.error ?? ''}`)
}
await prisma.kitaTermin.deleteMany({ where: { id: { in: grenzIds.filter(Boolean) } } })

// ══ 3. Wer was sieht ═══════════════════════════════════════════════════════
console.log('\n=== 3. Wer was sieht ===')
const neu = async (cookie, daten) => {
  const a = await lege(cookie, { locationId: H1, art: 'termin', ...daten })
  if (a.status !== 201) throw new Error(`Anlegen gescheitert: ${a.status} ${JSON.stringify(a.body)}`)
  return a.body.id
}
const tG1 = await neu(leitung, { titel: 'Elternabend der Bären', art: 'elternabend', datum: T(5), von: '18:00', bis: '19:30', unitIds: [G1] })
const tG2 = await neu(leitung, { titel: 'Elternabend der Igel', art: 'elternabend', datum: T(6), von: '18:00', unitIds: [G2] })
const tTeam = await neu(leitung, { titel: 'Dienstbesprechung der Prüfung', datum: T(7), fuerEltern: false })
const tBeide = await neu(leitung, { titel: 'Ausflug in den Zoo', art: 'ausflug', datum: T(8), unitIds: [G1, G2] })
const tSpaet = await neu(leitung, { titel: 'Laternenbasteln der Bären', datum: T(30), unitIds: [G1] })
const tG2Spaet = await neu(leitung, { titel: 'Laternenbasteln der Igel', datum: T(31), unitIds: [G2] })
const tH2 = await neu(traeger, { locationId: H2, titel: 'Fest im zweiten Haus', art: 'fest', datum: T(3) })
const tAufgeloest = await neu(leitung, { titel: 'Treffen der aufgelösten Gruppe', datum: T(9), unitIds: [G3] })
await prisma.planningUnit.delete({ where: { id: G3 } })
const sz1 = await prisma.closurePeriod.create({ data: { locationId: H1, name: 'Brückentage der Prüfung', startDate: T(12), endDate: T(13), createdBy: 'ak-pruefung' } })
const sz2 = await prisma.closurePeriod.create({ data: { locationId: H2, name: 'Schließtag Haus Zwei', startDate: T(14), endDate: T(14), createdBy: 'ak-pruefung' } })
const SZ1 = `schliesszeit:${sz1.id}`, SZ2 = `schliesszeit:${sz2.id}`
const IM_H1 = [tHaus, tG1, tG2, tTeam, tBeide, tSpaet, tG2Spaet, tAufgeloest, SZ1]
const IM_H2 = [tH2, SZ2]
const ids = antwort => (antwort.body.termine ?? []).map(t => t.id)
const von = (antwort, id) => (antwort.body.termine ?? []).find(t => t.id === id)

r = await liste(leitung)
check('Die Leitung sieht GENAU die Termine ihres Hauses — mit dem „nur Team" und der Schließzeit',
  r.status === 200 && gleich(ids(r), IM_H1), ids(r).length + ' Zeilen')
check('… und darf schreiben', r.body.darfSchreiben === true)
check('Die Zeile nennt Art, Zeit, Ort und die Gruppen mit Namen',
  von(r, tG1)?.art === 'elternabend' && von(r, tG1).von === '18:00' && von(r, tG1).bis === '19:30'
    && von(r, tG1).ganzesHaus === false && gleich(von(r, tG1).gruppen.map(g => g.name), ['Termingruppe Bären'])
    && von(r, tHaus).ganzesHaus === true && von(r, tHaus).ort === 'Garten' && von(r, tTeam).fuerEltern === false)
check('Die Schließzeit steht als eigene Zeile da — zum Lesen, über beide Tage',
  von(r, SZ1)?.quelle === 'schliesszeit' && von(r, SZ1).art === 'geschlossen' && von(r, SZ1).tag === T(12)
    && von(r, SZ1).bisTag === T(13) && von(r, SZ1).titel === 'Brückentage der Prüfung')
check('Eine Gruppe wurde aufgelöst: Ihr Termin gilt damit NICHT dem ganzen Haus',
  von(r, tAufgeloest)?.ganzesHaus === false && von(r, tAufgeloest).gruppen.length === 0)
check('Die Reihenfolge: nach Tagen', JSON.stringify(r.body.termine.map(t => t.tag)) === JSON.stringify(r.body.termine.map(t => t.tag).sort()))
r = await liste(leitung2)
check('Die Leitung des Nachbarhauses sieht GENAU ihres', r.status === 200 && gleich(ids(r), IM_H2))
r = await liste(traeger)
check('Der Träger sieht beide Häuser', gleich(ids(r).filter(i => [...IM_H1, ...IM_H2].includes(i)), [...IM_H1, ...IM_H2]))
r = await liste(traeger, `?locationId=${H2}`)
check('… und nach einem Haus gefragt nur dieses', gleich(ids(r), IM_H2))
r = await liste(leitung, `?locationId=${H2}`)
check('Die Leitung fragt nach dem Nachbarhaus: 404', r.status === 404, `HTTP ${r.status}`)
r = await liste(fremd)
check('Der fremde Träger sieht keinen dieser Termine',
  r.status === 200 && ids(r).every(i => ![...IM_H1, ...IM_H2].includes(i)))

const zugriffeVorher = await prisma.kitaZugriff.count({ where: { userId: uF1.id } })
r = await liste(f1)
check('Die Fachkraft liest die Termine ihres Hauses — ohne Dienst, nicht eingestempelt',
  r.status === 200 && gleich(ids(r), IM_H1), `HTTP ${r.status}`)
check('… darf aber nicht schreiben', r.body.darfSchreiben === false)
check('… und steht dafür nicht im Zugriffsprotokoll: Im Termin steht kein Kind',
  await prisma.kitaZugriff.count({ where: { userId: uF1.id } }) === zugriffeVorher && zugriffeVorher === 0)
r = await liste(f1, `?locationId=${H2}`)
check('Die Fachkraft fragt nach dem anderen Haus: 404', r.status === 404, `HTTP ${r.status}`)
r = await liste(e1)
check('Eltern kommen an die Liste des Teams nicht heran: 403', r.status === 403, `HTTP ${r.status}`)

const kinderVon = (antwort, id) => JSON.stringify(von(antwort, id)?.kinder ?? null)
r = await elternliste(e1)
check('Eltern eins (Anna und Emil, Bären): GENAU Haus, Bären, beide Gruppen, die Schließzeit, das späte Basteln',
  r.status === 200 && gleich(ids(r), [tHaus, tG1, tBeide, SZ1, tSpaet]), ids(r).length + ' Zeilen')
check('… an jeder Zeile steht, für welches Kind',
  kinderVon(r, tHaus) === '["Anna","Emil"]' && kinderVon(r, tG1) === '["Anna","Emil"]' && kinderVon(r, tBeide) === '["Anna","Emil"]')
check('… nach dem Ende von Emils Betreuung nur noch für Anna — bei der Schließzeit und beim Basteln',
  kinderVon(r, SZ1) === '["Anna"]' && kinderVon(r, tSpaet) === '["Anna"]')
// §353 `teilnahme` ist dazugekommen („alle" oder „auswahl"): Daran entscheidet die Seite der Eltern, ob an der Zeile
// „für Mia" steht oder „Mia nimmt teil". Die ZAHL der Teilnehmer steht bewusst nicht in dieser Liste — sie gehört
// der Leitung und dem Team (`an-kita-teilnahme.mjs`).
const ELTERNFELDER = ['art', 'beschreibung', 'bis', 'bisTag', 'faelltAus', 'ganzesHaus', 'id', 'kinder', 'ort', 'quelle', 'tag', 'teilnahme', 'titel', 'von', 'wiederholung']
check('Was Eltern bekommen, trägt keine Gruppe, kein Haus, kein „für Eltern" — genau diese Felder',
  r.body.termine.every(t => JSON.stringify(Object.keys(t).sort()) === JSON.stringify(ELTERNFELDER)),
  JSON.stringify(Object.keys(r.body.termine[0] ?? {}).sort()))
check('… und in der ganzen Antwort steht kein Gruppenname und nichts vom Team',
  !/Termingruppe|Dienstbesprechung|Igel/.test(JSON.stringify(r.body)))
const ohne = JSON.stringify(r.body.termine)
r = await elternliste(e1, `?locationId=${H2}&unitId=${G2}&kindId=${xenia}`)
check('Die Anfrage der Eltern lässt sich auf nichts anderes richten — mit Haus, Gruppe und Kind dieselbe Antwort',
  r.status === 200 && JSON.stringify(r.body.termine) === ohne)

r = await elternliste(e2)
check('Eltern zwei (Bodo bei den Igeln, Karl wechselt am Tag +21): GENAU Haus, beide Elternabende, Zoo, Schließzeit, das Basteln der Igel',
  r.status === 200 && gleich(ids(r), [tHaus, tG1, tG2, tBeide, SZ1, tG2Spaet]), ids(r).join(' '))
check('… die Gruppe AM TAG des Termins: der Elternabend der Bären für Karl, der der Igel für Bodo',
  kinderVon(r, tG1) === '["Karl"]' && kinderVon(r, tG2) === '["Bodo"]')
check('… nach dem Wechsel gehört Karl zu den Igeln — das Basteln der Bären betrifft ihn nicht mehr',
  kinderVon(r, tG2Spaet) === '["Bodo","Karl"]' && !ids(r).includes(tSpaet))
r = await elternliste(e3)
check('Eltern drei (Xenia im zweiten Haus, Yara bei den Igeln im ersten): GENAU beides — und nichts von den Bären',
  gleich(ids(r), [...IM_H2, tHaus, tG2, tBeide, SZ1, tG2Spaet]), ids(r).length + ' Zeilen')
check('… jedes Kind nur an den Terminen SEINES Hauses: Xenia nicht am Fest im ersten, Yara nicht an dem im zweiten',
  kinderVon(r, tHaus) === '["Yara"]' && kinderVon(r, SZ1) === '["Yara"]' && kinderVon(r, tH2) === '["Xenia"]' && kinderVon(r, SZ2) === '["Xenia"]')
r = await elternliste(e0)
check('Ein Elternkonto ohne Kind: 403, keine Termine', r.status === 403 && r.body.termine === undefined, `HTTP ${r.status}`)
r = await elternliste(leitung)
check('Die Leitung ist kein Elternteil: Die Elternliste bleibt ihr zu', r.status === 403, `HTTP ${r.status}`)

await schalte(A, false)
const aus = [(await liste(leitung)).status, (await elternliste(e1)).status, (await lege(leitung, GUT)).status]
check('Edition aus: Liste, Elternliste und Anlegen — 403', aus.every(s => s === 403), aus.join(' '))
await schalte(A, true)
check('GEGENPROBE: Edition wieder an — die Liste ist wieder da', (await liste(leitung)).status === 200 && (await elternliste(e1)).status === 200)

// ══ 4. Serien ══════════════════════════════════════════════════════════════
console.log('\n=== 4. Serien ===')
const tage = (antwort, id) => (antwort.body.termine ?? []).filter(t => t.id === id).map(t => t.tag)
const sW = await neu(leitung, { titel: 'Turn-AG der Bären', art: 'ag', datum: T(2), von: '14:00', bis: '15:00', wiederholung: 'woechentlich', serieBis: T(30), unitIds: [G1] })
const s2W = await neu(leitung, { titel: 'Waldtag', datum: T(1), wiederholung: 'zweiwoechentlich', serieBis: T(57) })
r = await liste(leitung)
check('Jede Woche von +2 bis +30: genau fünf Tage, eine Zeile je Tag',
  JSON.stringify(tage(r, sW)) === JSON.stringify([2, 9, 16, 23, 30].map(T)), tage(r, sW).join(' '))
check('Alle zwei Wochen von +1 bis +57: genau fünf Tage',
  JSON.stringify(tage(r, s2W)) === JSON.stringify([1, 15, 29, 43, 57].map(T)), tage(r, s2W).join(' '))
check('In der Datenbank steht die Serie als EINE Zeile — ihr letzter Tag ist ihr letztes Vorkommen',
  (await prisma.kitaTermin.findUnique({ where: { id: sW } }))?.letzterTag === T(30))

const J = Number(heute.slice(0, 4)) + 1
const FEB = new Date(Date.UTC(J, 2, 0)).getUTCDate()
const sM = await neu(leitung, { titel: 'Monatsfrühstück', datum: `${J}-01-31`, wiederholung: 'monatlich', serieBis: `${J}-05-31` })
r = await liste(leitung, `?von=${J}-01-01&bis=${J}-06-30`)
check('Jeden Monat am 31.: Februar und April am Monatsletzten — und danach wieder am 31., nicht am 28.',
  JSON.stringify(tage(r, sM)) === JSON.stringify([`${J}-01-31`, `${J}-02-${FEB}`, `${J}-03-31`, `${J}-04-30`, `${J}-05-31`]), tage(r, sM).join(' '))

r = await aendere(f1, sW, { ausfall: T(9), faelltAus: true })
check('Einen Tag ausfallen lassen — die Fachkraft: 403', r.status === 403, `HTTP ${r.status}`)
r = await aendere(leitung, sW, { ausfall: T(10), faelltAus: true })
check('Ein Tag, an dem die Serie nicht stattfindet, kann nicht ausfallen: 400', r.status === 400, `HTTP ${r.status}`)
r = await aendere(leitung, sW, { ausfall: T(9) })
check('Ohne „fällt aus: ja oder nein": 400', r.status === 400, `HTTP ${r.status}`)
check('Bis hierher fällt nichts aus', (await prisma.kitaTermin.findUnique({ where: { id: sW } })).ausfaelle.length === 0)
r = await aendere(leitung, sW, { ausfall: T(9), faelltAus: true })
check('Die Leitung lässt den Tag +9 ausfallen: 200', r.status === 200 && gleich(r.body.ausfaelle ?? [], [T(9)]), `HTTP ${r.status}`)
const ausgefallen = antwort => (antwort.body.termine ?? []).filter(t => t.id === sW && t.faelltAus).map(t => t.tag)
r = await liste(leitung)
check('Der Tag bleibt in der Liste stehen — als ausgefallen, und nur er',
  gleich(ausgefallen(r), [T(9)]) && tage(r, sW).length === 5)
r = await elternliste(e1)
check('Eltern sehen den ausgefallenen Tag als ausgefallen — er verschwindet nicht einfach',
  gleich(ausgefallen(r), [T(9)]) && tage(r, sW).length === 5)
r = await aendere(leitung, sW, { ausfall: T(9), faelltAus: false })
check('GEGENPROBE: „Findet doch statt" — der Tag ist wieder ein gewöhnlicher',
  r.status === 200 && ausgefallen(await liste(leitung)).length === 0)

await aendere(leitung, sW, { ausfall: T(16), faelltAus: true })
const SERIE = { titel: 'Turn-AG der Bären', art: 'ag', von: '14:00', bis: '15:00', wiederholung: 'woechentlich', unitIds: [G1] }
r = await aendere(leitung, sW, { ...SERIE, datum: T(3), serieBis: T(31) })
let serie = await prisma.kitaTermin.findUnique({ where: { id: sW } })
check('Die Serie rückt um einen Tag: Der Ausfall, der auf keinen ihrer Tage mehr fällt, geht mit',
  r.status === 200 && serie.ausfaelle.length === 0 && serie.datum === T(3) && serie.letzterTag === T(31), JSON.stringify(serie.ausfaelle))
await aendere(leitung, sW, { ausfall: T(10), faelltAus: true })
r = await aendere(leitung, sW, { ...SERIE, titel: 'Turn-AG der Bären (neu)', datum: T(3), serieBis: T(31) })
serie = await prisma.kitaTermin.findUnique({ where: { id: sW } })
check('GEGENPROBE: Nur der Titel ändert sich — der Ausfall bleibt', r.status === 200 && gleich(serie.ausfaelle, [T(10)]) && serie.titel === 'Turn-AG der Bären (neu)')

r = await liste(leitung, `?von=${T(10)}&bis=${T(10)}`)
check('Nach einem einzelnen Tag gefragt: genau, was an dem Tag ist', gleich(ids(r), [sW]) && r.body.termine[0].faelltAus === true, ids(r).join(' '))
r = await liste(leitung, `?von=${T(12)}&bis=${T(12)}`)
check('… und an einem Tag der Schließzeit die Schließzeit, die am Tag davor begann', gleich(ids(r), [SZ1]))
const spannen = [
  (await liste(leitung, `?von=${T(5)}&bis=${T(4)}`)).status, (await liste(leitung, `?von=${T(0)}&bis=${T(401)}`)).status,
  (await liste(leitung, '?von=morgen')).status, (await elternliste(e1, `?von=${T(0)}&bis=${T(401)}`)).status,
]
check('Ein verdrehter Zeitraum, 401 Tage, ein Wort statt eines Tages — 400, auch bei den Eltern', spannen.every(s => s === 400), spannen.join(' '))
check('GEGENPROBE: genau 400 Tage gehen', (await liste(leitung, `?von=${T(0)}&bis=${T(400)}`)).status === 200)

// ══ 5. Ändern und löschen ══════════════════════════════════════════════════
console.log('\n=== 5. Ändern und löschen ===')
r = await aendere(leitung, tG1, { titel: 'Elternabend der Bären — verlegt', art: 'elternabend', datum: T(5), von: '19:00', bis: '20:30', unitIds: [G1], locationId: H2 })
const geaendert = await prisma.kitaTermin.findUnique({ where: { id: tG1 } })
check('Die Leitung verlegt den Elternabend: 200, mit neuer Zeit und ihrem Namen an der Änderung',
  r.status === 200 && geaendert.von === '19:00' && geaendert.titel.endsWith('verlegt') && geaendert.geaendertVon === uLeitung.id)
check('Das Haus eines Termins ändert sich dabei nicht — auch wenn die Anfrage ein anderes nennt', geaendert.locationId === H1)
r = await elternliste(e1)
check('Eltern sehen die neue Zeit', von(r, tG1)?.von === '19:00' && von(r, tG1).titel.endsWith('verlegt'))
r = await aendere(leitung, tG1, { titel: 'Elternabend der Bären', datum: T(5), unitIds: [GX] })
check('Auf die Gruppe des anderen Hauses umhängen: 400 — und nichts ändert sich',
  r.status === 400 && gleich((await prisma.kitaTermin.findUnique({ where: { id: tG1 } })).unitIds, [G1]), `HTTP ${r.status}`)
r = await aendere(leitung, 'gibt-es-nicht', GUT)
check('Ein Termin, den es nicht gibt: 404', r.status === 404, `HTTP ${r.status}`)

r = await loesche(leitung, tG2)
check('Die Leitung löscht den Elternabend der Igel: 200 — er ist wirklich weg',
  r.status === 200 && await prisma.kitaTermin.findUnique({ where: { id: tG2 } }) === null, `HTTP ${r.status}`)
check('… bei den Eltern der Igel steht er nicht mehr', !ids(await elternliste(e2)).includes(tG2))
check('GEGENPROBE: Der Elternabend der Bären steht noch da', ids(await elternliste(e2)).includes(tG1))
r = await loesche(leitung, tG2)
check('Noch einmal löschen: 404', r.status === 404, `HTTP ${r.status}`)
const spuren = await prisma.auditLog.findMany({ where: { userId: uLeitung.id, entityType: 'KitaTermin' }, select: { action: true } })
check('Anlegen, Ändern und Löschen stehen im Änderungsprotokoll',
  ['create', 'update', 'delete'].every(a => spuren.some(s => s.action === a)), spuren.length + ' Einträge')

// ══ 6. Kein Kind im Text ═══════════════════════════════════════════════════
console.log('\n=== 6. Kein Kind im Text ===')
const vorNamen = await anzahl()
r = await lege(leitung, { locationId: H1, titel: 'Abschied von Familie Klein', datum: T(15) })
check('Im Titel steht der Nachname eines Kindes des Hauses: 409 mit dem Namen — nichts gespeichert',
  r.status === 409 && r.body.grund === 'name_im_text' && r.body.name === 'Klein' && await anzahl() === vorNamen, `HTTP ${r.status}`)
const imOrt = await lege(leitung, { locationId: H1, titel: 'Laternenumzug', ort: 'bei Klein im Hof', datum: T(15) })
const imText = await lege(leitung, { locationId: H1, titel: 'Laternenumzug', beschreibung: 'Treffpunkt bei Frau Klein.', datum: T(15) })
check('… ebenso im Ort und in der Beschreibung', imOrt.status === 409 && imText.status === 409 && await anzahl() === vorNamen)
r = await aendere(leitung, tSpaet, { titel: 'Basteln mit Frau Klein', datum: T(30), unitIds: [G1] })
check('… und beim Ändern: 409, der Termin bleibt, wie er war',
  r.status === 409 && (await prisma.kitaTermin.findUnique({ where: { id: tSpaet } })).titel === 'Laternenbasteln der Bären')
r = await lege(leitung, { locationId: H1, titel: 'Abschied von Familie Klein', datum: T(15), trotzdem: true })
check('Mit „trotzdem" wird derselbe Termin gespeichert: 201', r.status === 201, `HTTP ${r.status}`)
r = await lege(leitung, { locationId: H1, titel: 'Kleine Feier im Garten', datum: T(16) })
check('GEGENPROBE: „Kleine Feier" ist kein Kind — 201 ohne Rückfrage', r.status === 201, `HTTP ${r.status}`)
r = await lege(leitung, { locationId: H1, titel: 'Besuch im Fremdhaus nebenan', datum: T(16) })
check('GEGENPROBE: Der Nachname eines Kindes aus dem ANDEREN Haus wird hier nicht nachgefragt', r.status === 201, `HTTP ${r.status}`)

// ══ 7. Die Frist ═══════════════════════════════════════════════════════════
console.log('\n=== 7. Der tägliche Lauf ===')
const tAlt = await neu(leitung, { titel: 'Ein Termin jenseits der Frist', datum: T(-300) })
const tGrenze = await neu(leitung, { titel: 'Ein Termin am letzten Tag der Frist', datum: T(-300) })
const sAlt = await neu(leitung, { titel: 'Eine alte Serie', datum: T(-300), wiederholung: 'woechentlich', serieBis: T(-200) })
await prisma.kitaTermin.update({ where: { id: tAlt }, data: { datum: T(-366), letzterTag: T(-366) } })
await prisma.kitaTermin.update({ where: { id: tGrenze }, data: { datum: T(-365), letzterTag: T(-365) } })
// Die Serie begann vor mehr als einem Jahr, ihr letzter Tag liegt aber innerhalb der Frist — sie bleibt.
await prisma.kitaTermin.update({ where: { id: sAlt }, data: { datum: T(-500) } })
// Ein ebenso alter Termin bei einem ANDEREN Kunden: Der Lauf dieses Trägers darf ihn nicht anrühren.
const hausFremd = await prisma.location.findFirst({ where: { customerId: C }, select: { id: true } })
const tFremd = await prisma.kitaTermin.create({
  data: { customerId: C, locationId: hausFremd.id, titel: 'ak-pruefung: alter Termin eines anderen Kunden', datum: T(-400), letzterTag: T(-400), angelegtVon: 'ak-pruefung' },
})
const vorLauf = await anzahl()
r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
check('Der tägliche Lauf löscht den Termin, dessen letzter Tag 366 Tage zurückliegt — und meldet genau einen',
  r.status === 200 && r.body.bericht?.termineGeloescht === 1 && await prisma.kitaTermin.findUnique({ where: { id: tAlt } }) === null,
  `HTTP ${r.status} ${JSON.stringify(r.body.bericht ?? {})}`)
check('GEGENPROBE: Der von genau 365 Tagen bleibt',
  await prisma.kitaTermin.findUnique({ where: { id: tGrenze } }) !== null)
check('GEGENPROBE: Eine Serie zählt nach ihrem LETZTEN Tag — begonnen vor 500 Tagen, bleibt sie',
  await prisma.kitaTermin.findUnique({ where: { id: sAlt } }) !== null)
check('… und sonst fehlt keiner', await anzahl() === vorLauf - 1, `${await anzahl()} statt ${vorLauf - 1}`)
check('GEGENPROBE: Der ebenso alte Termin des anderen Kunden steht noch da — der Lauf gilt EINEM Träger',
  await prisma.kitaTermin.findUnique({ where: { id: tFremd.id } }) !== null)
r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
check('Ein zweiter Lauf löscht nichts mehr', r.body.bericht?.termineGeloescht === 0 && await anzahl() === vorLauf - 1)

// ══ Endzustand ═════════════════════════════════════════════════════════════
console.log('\n=== Endzustand ===')
await endzustand()
check('Kein Termin, kein Kind, kein Haus dieser Prüfung ist mehr da — die Edition ist aus',
  await prisma.kitaTermin.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kitaTermin.count({ where: { angelegtVon: 'ak-pruefung' } }) === 0
    && await prisma.kind.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && (await prisma.customer.findMany({ where: { id: { in: [A, C] } }, select: { kitaEdition: true } })).every(c => !c.kitaEdition))

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
