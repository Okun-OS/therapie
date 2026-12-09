/**
 * §348 Nachweis: die Kita-Edition, Stufe 7 (zweiter Teil) — die Abstimmungen,
 * an den Schnittstellen. Die Oberfläche kommt im nächsten Schritt.
 *
 * WAS HIER BEWIESEN WIRD
 *   • WER FRAGT: die Leitung, für ihre Häuser. Nicht die Fachkraft (sie sieht
 *     Abstimmungen gar nicht — anders als Termine: an ihnen hängen Antworten
 *     je Kind), nicht die Eltern, nicht die Leitung des Nachbarhauses, nicht
 *     der fremde Träger — und ein fremdes Haus sieht aus wie keines.
 *   • WEN EINE ABSTIMMUNG BETRIFFT: die Kinder, die am STICHTAG im Haus
 *     betreut werden und in einer ihrer Gruppen sind. Der Stichtag ist heute,
 *     solange sie läuft, danach ihr letzter Tag. Verglichen werden MENGEN.
 *   • WAS ELTERN SEHEN UND TUN: die Abstimmungen, die ihre eigenen Kinder
 *     betreffen, je Kind eine Antwort — nichts über andere Kinder, keine
 *     Gruppe, kein Haus, keine Zahlen. Eine Antwort je Kind; Sorgeberechtigte
 *     teilen sie sich. Nach dem letzten Tag nimmt die Schnittstelle nichts an.
 *   • WAS ALS ANTWORT GILT: Pflichtfragen, „eine" und „mehrere", die
 *     Folgefrage — gestellt nur, wenn ihre Bedingung erfüllt ist.
 *   • DIE LEITUNG SIEHT je betroffenem Kind eine Zeile und die Auszählung,
 *     trägt für Eltern ohne Zugang ein — und der Abruf steht im
 *     Zugriffsprotokoll.
 *   • AB DER ERSTEN ANTWORT stehen Fragen und Gruppen fest.
 *   • KEIN KIND IM TEXT, auch nicht in Fragen und Möglichkeiten.
 *   • DIE ANTWORTEN GEHEN AUF JEDEM WEG: mit der Abstimmung, nach der Frist,
 *     mit dem Kind — und stehen bis dahin in der Auskunft, in Worten.
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand: zwei eigene Häuser mit eigenen Gruppen, Kindern
 *    und Zugängen. Endzustand: Edition aus, nichts davon da.
 * 2. Nichts zählen, was gedeckelt sein kann: Verglichen werden die MENGEN der
 *    Kennungen, nicht „mindestens eine".
 * 3. Jede Fähigkeit hat ihre Gegenprobe.
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const C = 'seed-kunde-kita'
const H1 = 'al-pruef-haus-eins', H2 = 'al-pruef-haus-zwei'
const HAEUSER = [H1, H2]
const G1 = 'al-pruef-gruppe-eins', G2 = 'al-pruef-gruppe-zwei', G3 = 'al-pruef-gruppe-drei'
const GX = 'al-pruef-gruppe-haus-zwei'
const GRUPPEN = [G1, G2, G3, GX]
const F1 = 'al-pruef-kraft-eins'
const MARKE = 'al-pruefung'
const MAIL = {
  leitung: 'al-leitung@pruefung.test', leitung2: 'al-leitung2@pruefung.test', f1: 'al-f1@pruefung.test',
  e1: 'al-eltern1@pruefung.test', e1b: 'al-eltern1b@pruefung.test', e2: 'al-eltern2@pruefung.test',
  e3: 'al-eltern3@pruefung.test', e0: 'al-eltern0@pruefung.test',
}

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const gleich = (a, b) => selbe([...a].sort(), [...b].sort())
/*
 * Zwei Werte vergleichen, ohne dass die Reihenfolge der FELDER zählt (die der Listen zählt). Die Datenbank gibt die
 * Felder eines gespeicherten Objekts in ihrer eigenen Reihenfolge zurück; ein Vergleich über `JSON.stringify` wäre
 * rot, obwohl dasselbe gespeichert ist — so stand es in der ersten Fassung dieser Prüfung an elf Stellen.
 */
const kanon = w => JSON.stringify(w, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v)
  ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => x.localeCompare(y))) : v))
const selbe = (a, b) => kanon(a) === kanon(b)

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({ where: { locationId: { in: HAEUSER } }, select: { id: true } })).map(k => k.id)
  const abstimmungen = (await prisma.kitaAbstimmung.findMany({
    where: { OR: [{ locationId: { in: HAEUSER } }, { angelegtVon: MARKE }] }, select: { id: true },
  })).map(a => a.id)
  await prisma.kindAbstimmungsantwort.deleteMany({
    where: { OR: [{ abstimmungId: { in: abstimmungen } }, { kindId: { in: ids } }, { beantwortetVon: MARKE }] },
  })
  await prisma.kitaAbstimmung.deleteMany({ where: { id: { in: abstimmungen } } })
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: GRUPPEN } } })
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
for (const [id, name] of [[H1, 'Prüfhaus Abstimmung'], [H2, 'Prüfhaus Abstimmung Zwei']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 12', city: 'Berlin', state: 'BE', adminId: MARKE },
  })
}
const gruppe = (id, locationId, name, sortOrder) => prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder } })
await gruppe(G1, H1, 'Abstimmgruppe Bären', 1); await gruppe(G2, H1, 'Abstimmgruppe Igel', 2); await gruppe(G3, H1, 'Abstimmgruppe Auflösung', 3)
await gruppe(GX, H2, 'Abstimmgruppe Haus Zwei', 1)
await prisma.employee.create({
  data: { id: F1, name: 'Abstimm Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
})
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Abstimm Leitung Haus Eins', 'admin', { locationId: H1 })
await konto(MAIL.leitung2, 'Abstimm Leitung Haus Zwei', 'admin', { locationId: H2 })
await konto(MAIL.f1, 'Abstimm Fachkraft', 'employee', { employeeId: F1, locationId: H1 })
const uE1 = await konto(MAIL.e1, 'Abstimm Eltern Eins', 'sorgeberechtigt')
const uE1b = await konto(MAIL.e1b, 'Abstimm Eltern Eins, zweite Person', 'sorgeberechtigt')
const uE2 = await konto(MAIL.e2, 'Abstimm Eltern Zwei', 'sorgeberechtigt')
const uE3 = await konto(MAIL.e3, 'Abstimm Eltern Drei', 'sorgeberechtigt')
await konto(MAIL.e0, 'Abstimm Eltern ohne Kind', 'sorgeberechtigt')

const okun = await login('okun@okun.de')
const traeger = await login('gf@kita-regenbogen.de')
const fremd = await login('leitung@kita-sonnenschein.de')
const leitung = await login(MAIL.leitung)
const leitung2 = await login(MAIL.leitung2)
const f1 = await login(MAIL.f1)
const e1 = await login(MAIL.e1), e1b = await login(MAIL.e1b), e2 = await login(MAIL.e2), e3 = await login(MAIL.e3), e0 = await login(MAIL.e0)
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
//   Anna Abstimmkind   Haus eins, Bären                        Eltern eins UND Eltern eins b (zwei Sorgeberechtigte)
//   Emil Abstimmkind   Haus eins, Bären — betreut bis +10      Eltern eins
//   Bodo Abstimmkind   Haus eins, Igel                         Eltern zwei
//   Karl Abstimmkind   Haus eins, Bären bis +20, Igel ab +21   Eltern zwei
//   Berta Klein        Haus eins, Bären                        (kein Zugang — für sie trägt die Leitung ein)
//   Xenia Fremdhaus    Haus zwei                               Eltern drei
//   Yara Abstimmkind   Haus eins, Igel                         Eltern drei — ein Kind in JEDEM Haus
const AB = T(-400)
const kind = async (vorname, nachname, locationId, unitId) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId, vorname, nachname, betreuungVon: AB } })
  if (unitId) await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
const anna = await kind('Anna', 'Abstimmkind', H1, G1), emil = await kind('Emil', 'Abstimmkind', H1, G1)
const bodo = await kind('Bodo', 'Abstimmkind', H1, G2), karl = await kind('Karl', 'Abstimmkind', H1, null)
const berta = await kind('Berta', 'Klein', H1, G1)
const xenia = await kind('Xenia', 'Fremdhaus', H2, GX)
const yara = await kind('Yara', 'Abstimmkind', H1, G2)
await prisma.kind.update({ where: { id: emil }, data: { betreuungBis: T(10) } })
await prisma.kindGruppe.create({ data: { kindId: karl, unitId: G1, von: AB, bis: T(20) } })
await prisma.kindGruppe.create({ data: { kindId: karl, unitId: G2, von: T(21) } })
// Der Kontakt geht über die Schnittstelle (der Name liegt verschlüsselt), das Konto hängt die Prüfung an.
const elternteil = async (kindId, name, userId, verhaeltnis = 'Mutter') => {
  const k = await sende(traeger, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis, sorgeberechtigt: true })
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
  return k.status
}
const eingerichtet = [
  await elternteil(anna, 'Abstimmmutter Eins', uE1.id), await elternteil(anna, 'Abstimmvater Eins', uE1b.id, 'Vater'),
  await elternteil(emil, 'Abstimmmutter Eins', uE1.id),
  await elternteil(bodo, 'Abstimmmutter Zwei', uE2.id), await elternteil(karl, 'Abstimmmutter Zwei', uE2.id),
  await elternteil(xenia, 'Abstimmmutter Drei', uE3.id), await elternteil(yara, 'Abstimmmutter Drei', uE3.id),
]
check('Sechs Kinder haben einen bestätigten Elternteil mit Konto, eines davon zwei', eingerichtet.every(s => s === 201 || s === 200), eingerichtet.join(' '))

const liste = (cookie, frage = '') => hole(cookie, `/api/kita/abstimmungen${frage}`)
const einzeln = (cookie, id) => hole(cookie, `/api/kita/abstimmungen/${id}`)
const elternliste = (cookie, frage = '') => hole(cookie, `/api/eltern/abstimmungen${frage}`)
const lege = (cookie, daten) => sende(cookie, '/api/kita/abstimmungen', 'POST', daten)
const aendere = (cookie, id, daten) => sende(cookie, `/api/kita/abstimmungen/${id}`, 'PATCH', daten)
const loesche = (cookie, id) => sende(cookie, `/api/kita/abstimmungen/${id}`, 'DELETE')
const antworte = (cookie, id, kindId, antworten) => sende(cookie, `/api/eltern/abstimmungen/${id}/antwort`, 'PUT', { kindId, antworten })
const trageEin = (cookie, id, kindId, antworten) => sende(cookie, `/api/kita/abstimmungen/${id}/antwort`, 'PUT', { kindId, antworten })
const anzahl = () => prisma.kitaAbstimmung.count({ where: { locationId: { in: HAEUSER } } })
const zeile = (abstimmungId, kindId) => prisma.kindAbstimmungsantwort.findUnique({ where: { abstimmungId_kindId: { abstimmungId, kindId } } })
const antwortenZu = abstimmungId => prisma.kindAbstimmungsantwort.count({ where: { abstimmungId } })

const o = (id, text) => ({ id, text })
// „Kommt Ihr Kind mit?" — bei „Ja" die Folgefrage (mehrere, Pflicht), dazu eine freiwillige Frage.
const FRAGEN = [
  { id: 'kommt', text: 'Kommt Ihr Kind mit?', art: 'eine', pflicht: true, optionen: [o('ja00', 'Ja'), o('nein', 'Nein')] },
  {
    id: 'essen', text: 'Was soll es essen?', art: 'mehrere', pflicht: true,
    optionen: [o('brot', 'Brot'), o('obst', 'Obst'), o('saft', 'Saft')], wenn: { frage: 'kommt', option: 'ja00' },
  },
  { id: 'hilfe', text: 'Können Sie helfen?', art: 'eine', pflicht: false, optionen: [o('auf0', 'Beim Aufbau'), o('ab00', 'Beim Abbau')] },
]
const GUT = { locationId: H1, titel: 'Ausflug in den Tierpark', bisTag: T(14), fragen: FRAGEN }
const neu = async (cookie, daten = {}) => {
  const a = await lege(cookie, { ...GUT, ...daten })
  if (a.status !== 201) throw new Error(`Anlegen gescheitert: HTTP ${a.status} ${JSON.stringify(a.body)}`)
  return a.body.id
}
const JA = { kommt: ['ja00'], essen: ['brot', 'obst'] }
const NEIN = { kommt: ['nein'] }

// ══ 1. Wer fragt ═══════════════════════════════════════════════════════════
console.log('\n=== 1. Wer fragt — und wer die Abstimmungen der Einrichtung sieht ===')
r = await lege(null, GUT)
check('Ohne Anmeldung: 401', r.status === 401, `HTTP ${r.status}`)
r = await lege(f1, GUT)
check('Die Fachkraft legt keine Abstimmung an: 403', r.status === 403, `HTTP ${r.status}`)
r = await lege(e1, GUT)
check('Eltern legen keine an: 403', r.status === 403, `HTTP ${r.status}`)
r = await lege(leitung2, GUT)
check('Die Leitung des Nachbarhauses legt in DIESEM Haus keine an: 404 — wie ein Haus, das es nicht gibt', r.status === 404, `HTTP ${r.status}`)
r = await lege(fremd, GUT)
check('Der fremde Träger auch nicht: 404', r.status === 404, `HTTP ${r.status}`)
r = await lege(leitung, { ...GUT, locationId: 'gibt-es-nicht' })
check('Ein Haus, das es nicht gibt: 404', r.status === 404, `HTTP ${r.status}`)
check('Nach sechs Versuchen steht keine Abstimmung in der Datenbank', await anzahl() === 0, `${await anzahl()}`)

const pHaus = await neu(leitung)
const pBaeren = await neu(leitung, { titel: 'Bärenfrühstück', unitIds: [G1] })
const pIgel = await neu(leitung, { titel: 'Igelwanderung', unitIds: [G2] })
const pHaus2 = await neu(traeger, { locationId: H2, titel: 'Fest im zweiten Haus' })
const pAlt = await neu(leitung, { titel: 'Altes Bärenfest', unitIds: [G1] })
await prisma.kitaAbstimmung.update({ where: { id: pAlt }, data: { bisTag: T(-5) } })
const gespeichert = await prisma.kitaAbstimmung.findUnique({ where: { id: pHaus } })
check('Die Leitung legt an: 201 — gespeichert mit Haus, letztem Tag, dem Konto und den drei Fragen in EINER Form',
  gespeichert?.locationId === H1 && gespeichert.bisTag === T(14) && gespeichert.angelegtVon === uLeitung.id
    && selbe(gespeichert.fragen, FRAGEN.map(f => ({ id: f.id, text: f.text, art: f.art, pflicht: f.pflicht, optionen: f.optionen, wenn: f.wenn ?? null }))),
  JSON.stringify(gespeichert?.fragen).slice(0, 200))
check('Der Träger legt für das zweite Haus an', (await prisma.kitaAbstimmung.findUnique({ where: { id: pHaus2 } }))?.locationId === H2)
check('Anlegen steht im Änderungsprotokoll',
  await prisma.auditLog.count({ where: { entityType: 'KitaAbstimmung', entityId: pHaus, action: 'create', userId: uLeitung.id } }) === 1)

const ids = l => (l.body.abstimmungen ?? []).map(a => a.id)
r = await liste(leitung)
check('Die Leitung sieht GENAU die Abstimmungen ihres Hauses', r.status === 200 && gleich(ids(r), [pHaus, pBaeren, pIgel, pAlt]), `HTTP ${r.status}: ${ids(r).length}`)
check('… die laufenden zuerst, die beendete zuletzt und als beendet',
  ids(r)[3] === pAlt && r.body.abstimmungen[3].offen === false && r.body.abstimmungen.slice(0, 3).every(a => a.offen === true))
const zHaus = r.body.abstimmungen.find(a => a.id === pHaus), zBaeren = r.body.abstimmungen.find(a => a.id === pBaeren)
check('… mit Gruppe oder „ganzes Haus" und den Zahlen: sechs Kinder im Haus, vier bei den Bären, noch keine Antwort',
  zHaus.ganzesHaus === true && zHaus.gruppen.length === 0 && zHaus.betroffen === 6 && zHaus.beantwortet === 0 && zHaus.antworten === 0
    && zBaeren.ganzesHaus === false && zBaeren.gruppen.map(g => g.name).join() === 'Abstimmgruppe Bären' && zBaeren.betroffen === 4,
  `Haus ${zHaus.betroffen}, Bären ${zBaeren.betroffen}`)
check('… und ohne ein einziges Kind: In der Liste steht kein Name', !JSON.stringify(r.body).includes('Abstimmkind') && !JSON.stringify(r.body).includes('Klein'))
r = await liste(leitung2)
check('Die Leitung des zweiten Hauses sieht GENAU die ihre', gleich(ids(r), [pHaus2]), ids(r).join())
r = await liste(traeger)
check('Der Träger sieht die beider Häuser', [pHaus, pBaeren, pIgel, pAlt, pHaus2].every(id => ids(r).includes(id)))
r = await liste(traeger, `?locationId=${H2}`)
check('… und mit dem Haus in der Frage nur die dieses Hauses', gleich(ids(r).filter(id => [pHaus, pBaeren, pIgel, pAlt, pHaus2].includes(id)), [pHaus2]))
r = await liste(leitung, `?locationId=${H2}`)
check('Die Leitung fragt nach dem Nachbarhaus: 404', r.status === 404, `HTTP ${r.status}`)
r = await liste(fremd)
check('Der fremde Träger sieht keine davon', r.status === 200 && ![pHaus, pBaeren, pIgel, pAlt, pHaus2].some(id => ids(r).includes(id)))
r = await liste(f1)
check('Die Fachkraft sieht die Abstimmungen NICHT: 403 — anders als die Termine, an denen kein Kind hängt', r.status === 403, `HTTP ${r.status}`)
r = await liste(e1)
check('Eltern kommen an die Liste der Einrichtung nicht: 403', r.status === 403, `HTTP ${r.status}`)

const vorher = JSON.stringify(await prisma.kitaAbstimmung.findUnique({ where: { id: pHaus } }))
const versuche = []
for (const [wer, cookie, soll] of [['Fachkraft', f1, 403], ['Eltern', e1, 403], ['Nachbarhaus', leitung2, 404], ['fremder Träger', fremd, 404], ['niemand', null, 401]]) {
  const lesen = await einzeln(cookie, pHaus)
  const aendern = await aendere(cookie, pHaus, { ...GUT, titel: 'Gekapert' })
  const eintragen = await trageEin(cookie, pHaus, anna, JA)
  const weg = await loesche(cookie, pHaus)
  versuche.push(`${wer}: ${[lesen, aendern, eintragen, weg].map(x => x.status).join('/')}${[lesen, aendern, eintragen, weg].every(x => x.status === soll) ? '' : ' ✗'}`)
}
check('Antworten lesen, ändern, für ein Kind eintragen, löschen: Fachkraft und Eltern 403, Nachbarhaus und fremder Träger 404, ohne Anmeldung 401',
  versuche.every(v => !v.endsWith('✗')), versuche.join(' · '))
check('… und die Abstimmung steht da wie vorher, ohne Antwort',
  JSON.stringify(await prisma.kitaAbstimmung.findUnique({ where: { id: pHaus } })) === vorher && await antwortenZu(pHaus) === 0)

// ══ 2. Was angenommen wird ═════════════════════════════════════════════════
console.log('\n=== 2. Was angenommen wird ===')
const mitFrage = (stelle, aenderung) => FRAGEN.map((f, i) => (i === stelle ? { ...f, ...aenderung } : f))
const ABLEHNUNGEN = [
  ['ein Titel aus zwei Zeichen', { titel: 'ab' }],
  ['ein Titel aus 121 Zeichen', { titel: 'x'.repeat(121) }],
  ['kein letzter Tag', { bisTag: undefined }],
  ['ein letzter Tag gestern', { bisTag: T(-1) }],
  ['ein letzter Tag in 366 Tagen', { bisTag: T(366) }],
  ['ein Tag, den es nicht gibt', { bisTag: `${heute.slice(0, 4)}-02-30` }],
  ['keine Fragen', { fragen: [] }],
  ['elf Fragen', { fragen: Array.from({ length: 11 }, (_, i) => ({ ...FRAGEN[0], id: `frage${i}` })) }],
  ['eine Frage mit nur einer Möglichkeit', { fragen: mitFrage(0, { optionen: [o('ja00', 'Ja')] }) }],
  ['dieselbe Möglichkeit zweimal', { fragen: mitFrage(2, { optionen: [o('auf0', 'Aufbau'), o('ab00', 'aufbau')] }) }],
  ['eine Frage ohne Art', { fragen: mitFrage(0, { art: 'text' }) }],
  ['eine Folgefrage, die an einer SPÄTEREN Frage hängt', { fragen: mitFrage(1, { wenn: { frage: 'hilfe', option: 'auf0' } }) }],
  ['eine Folgefrage an einer Möglichkeit, die es nicht gibt', { fragen: mitFrage(1, { wenn: { frage: 'kommt', option: 'viel' } }) }],
  ['die Gruppe eines ANDEREN Hauses', { unitIds: [GX] }],
  ['eine Gruppe, die es nicht gibt', { unitIds: [G1, 'gibt-es-nicht'] }],
]
const vorAblehnung = await anzahl()
const abgelehnt = []
for (const [name, mehr] of ABLEHNUNGEN) {
  const a = await lege(leitung, { ...GUT, ...mehr })
  abgelehnt.push(`${name}: ${a.status}${a.status === 400 && typeof a.body.error === 'string' && a.body.error.length > 10 ? '' : ' ✗'}`)
}
check(`${ABLEHNUNGEN.length} Eingaben, jede mit EINEM Fehler: jede 400 mit einem Satz`, abgelehnt.every(a => !a.endsWith('✗')), abgelehnt.filter(a => a.endsWith('✗')).join(' · '))
check('… und keine davon steht in der Datenbank', await anzahl() === vorAblehnung, `${await anzahl()} statt ${vorAblehnung}`)
const grenzen = [
  await lege(leitung, { ...GUT, titel: 'Grenze: letzter Tag heute', bisTag: heute }),
  await lege(leitung, { ...GUT, titel: 'Grenze: letzter Tag in 365 Tagen', bisTag: T(365) }),
  await lege(leitung, { ...GUT, titel: 'x'.repeat(120) }),
  await lege(leitung, { ...GUT, titel: 'Grenze: zehn Fragen', fragen: Array.from({ length: 10 }, (_, i) => ({ ...FRAGEN[0], id: `frage${i}` })) }),
]
check('GEGENPROBE an den Grenzen: heute, in 365 Tagen, 120 Zeichen und zehn Fragen gehen — 201',
  grenzen.every(g => g.status === 201), grenzen.map(g => g.status).join(' '))
for (const g of grenzen) await loesche(leitung, g.body.id)
check('… und sind wieder gelöscht', await anzahl() === vorAblehnung)

// ══ 3. Wen eine Abstimmung betrifft ════════════════════════════════════════
console.log('\n=== 3. Wen eine Abstimmung betrifft — was Eltern sehen ===')
const sicht = async cookie => {
  const l = await elternliste(cookie)
  const liste = l.body.abstimmungen ?? []
  return { status: l.status, roh: l.body, ids: liste.map(a => a.id), kinder: id => (liste.find(a => a.id === id)?.kinder ?? []).map(k => k.vorname).join(), von: (id, vorname) => liste.find(a => a.id === id)?.kinder.find(k => k.vorname === vorname) }
}
let s1 = await sicht(e1), s1b = await sicht(e1b), s2 = await sicht(e2), s3 = await sicht(e3)
check('Eltern eins (Anna und Emil, beide Bären) sehen GENAU: das Haus, die Bären, die beendete der Bären — nicht die Igel, nicht das zweite Haus',
  s1.status === 200 && gleich(s1.ids, [pHaus, pBaeren, pAlt]), `HTTP ${s1.status}: ${s1.ids.length}`)
check('… und zu jeder beide Kinder', s1.kinder(pHaus) === 'Anna,Emil' && s1.kinder(pBaeren) === 'Anna,Emil' && s1.kinder(pAlt) === 'Anna,Emil',
  `${s1.kinder(pHaus)} · ${s1.kinder(pBaeren)} · ${s1.kinder(pAlt)}`)
check('Die zweite sorgeberechtigte Person von Anna sieht dieselben — nur mit Anna', gleich(s1b.ids, [pHaus, pBaeren, pAlt]) && s1b.kinder(pHaus) === 'Anna')
check('Eltern zwei (Bodo bei den Igeln, Karl HEUTE bei den Bären) sehen GENAU: Haus (beide), Bären (Karl), Igel (Bodo), die beendete (Karl)',
  gleich(s2.ids, [pHaus, pBaeren, pIgel, pAlt]) && s2.kinder(pHaus) === 'Bodo,Karl' && s2.kinder(pBaeren) === 'Karl' && s2.kinder(pIgel) === 'Bodo' && s2.kinder(pAlt) === 'Karl',
  `${s2.ids.length}: ${s2.kinder(pHaus)} · ${s2.kinder(pBaeren)} · ${s2.kinder(pIgel)} · ${s2.kinder(pAlt)}`)
check('Eltern drei (ein Kind in JEDEM Haus): jedes Kind nur an den Abstimmungen SEINES Hauses — Yara am ersten, Xenia am zweiten',
  gleich(s3.ids, [pHaus, pIgel, pHaus2]) && s3.kinder(pHaus) === 'Yara' && s3.kinder(pIgel) === 'Yara' && s3.kinder(pHaus2) === 'Xenia',
  `${s3.ids.length}: ${s3.kinder(pHaus)} · ${s3.kinder(pIgel)} · ${s3.kinder(pHaus2)}`)
check('Die laufenden stehen zuerst, die beendete zuletzt — und ist als beendet markiert',
  s1.ids[2] === pAlt && s1.roh.abstimmungen[2].offen === false && s1.roh.abstimmungen[0].offen === true)
const felder = a => Object.keys(a).sort().join()
check('Was an Eltern geht, hat GENAU sieben Felder und je Kind fünf — keine Gruppe, kein Haus, keine Zahl',
  s1.roh.abstimmungen.every(a => felder(a) === 'beschreibung,bisTag,fragen,id,kinder,offen,titel' && a.kinder.every(k => felder(k) === 'am,antwort,kindId,von,vorname')),
  felder(s1.roh.abstimmungen[0]))
check('… und in der ganzen Antwort steht kein Gruppenname, kein Hausname, kein Nachname',
  !/Abstimmgruppe|Prüfhaus|Abstimmkind|Klein/.test(JSON.stringify(s1.roh)))
r = await elternliste(e1, `?locationId=${H2}&unitId=${G2}&kindId=${bodo}`)
check('Haus, Gruppe oder ein fremdes Kind in der Anfrage ändern nichts', gleich((r.body.abstimmungen ?? []).map(a => a.id), [pHaus, pBaeren, pAlt]) && !JSON.stringify(r.body).includes('Bodo'))
r = await elternliste(e0)
check('Ein Elternkonto ohne Kind: 403', r.status === 403, `HTTP ${r.status}`)
r = await elternliste(null)
check('Ohne Anmeldung: 401', r.status === 401, `HTTP ${r.status}`)

// ══ 4. Antworten ═══════════════════════════════════════════════════════════
console.log('\n=== 4. Eltern antworten ===')
r = await antworte(e1, pHaus, anna, { kommt: ['ja00'], essen: ['obst', 'brot'] })
let z = await zeile(pHaus, anna)
check('Eltern eins antworten für Anna: 200 — gespeichert als Antwort der Eltern, in der Reihenfolge der Möglichkeiten',
  r.status === 200 && z?.quelle === 'eltern' && z.beantwortetVon === uE1.id && selbe(z.antworten, JA),
  `HTTP ${r.status} ${JSON.stringify(z?.antworten)}`)
check('… für Emil ist damit NICHT geantwortet — eine Antwort je Kind', await zeile(pHaus, emil) === null)
r = await antworte(e1, pHaus, emil, NEIN)
check('Für Emil „Nein": 200 — die Folgefrage ist nicht gestellt und muss nicht beantwortet sein', r.status === 200 && selbe((await zeile(pHaus, emil))?.antworten, NEIN), `HTTP ${r.status}`)
s1 = await sicht(e1); s1b = await sicht(e1b)
check('Eltern eins sehen ihre Antworten — als ihre eigenen',
  selbe(s1.von(pHaus, 'Anna').antwort, JA) && s1.von(pHaus, 'Anna').von === 'selbst' && s1.von(pHaus, 'Emil').von === 'selbst' && s1.von(pBaeren, 'Anna').antwort === null)
check('Die zweite sorgeberechtigte Person sieht Annas Antwort — „von einer anderen Person", ohne zu erfahren, von wem',
  selbe(s1b.von(pHaus, 'Anna').antwort, JA) && s1b.von(pHaus, 'Anna').von === 'andere' && !JSON.stringify(s1b.roh).includes(uE1.id))
r = await antworte(e1b, pHaus, anna, NEIN)
z = await zeile(pHaus, anna)
check('… und ändert sie: 200 — es bleibt EINE Zeile, jetzt mit ihrer Antwort und ihrem Konto',
  r.status === 200 && selbe(z.antworten, NEIN) && z.beantwortetVon === uE1b.id
    && await prisma.kindAbstimmungsantwort.count({ where: { abstimmungId: pHaus, kindId: anna } }) === 1)
s1 = await sicht(e1)
check('Eltern eins sehen die geänderte Antwort jetzt als die „einer anderen Person"', s1.von(pHaus, 'Anna').von === 'andere' && selbe(s1.von(pHaus, 'Anna').antwort, NEIN))
await antworte(e1, pHaus, anna, JA)

const fremdeVersuche = [
  ['für ein FREMDES Kind', await antworte(e2, pHaus, anna, NEIN), 404],
  ['für das eigene Kind auf eine Abstimmung, die es NICHT betrifft (Bodo, Bären)', await antworte(e2, pBaeren, bodo, NEIN), 404],
  ['für das Kind im ersten Haus auf die Abstimmung des zweiten', await antworte(e3, pHaus2, yara, NEIN), 404],
  ['für das Kind im zweiten Haus auf die Abstimmung des ersten', await antworte(e3, pHaus, xenia, NEIN), 404],
  ['auf eine Abstimmung, die es nicht gibt', await antworte(e1, 'gibt-es-nicht', anna, NEIN), 404],
  ['ohne Kind in der Anfrage', await sende(e1, `/api/eltern/abstimmungen/${pHaus}/antwort`, 'PUT', { antworten: NEIN }), 404],
  ['als Elternkonto ohne Kind', await antworte(e0, pHaus, anna, NEIN), 403],
  ['als Fachkraft ohne eigenes Kind', await antworte(f1, pHaus, anna, NEIN), 403],
  ['ohne Anmeldung', await antworte(null, pHaus, anna, NEIN), 401],
]
check('Neun Versuche, für jemand anderen oder am falschen Ort zu antworten: fremd und „betrifft nicht" 404, ohne Kind 403, ohne Anmeldung 401',
  fremdeVersuche.every(([, a, soll]) => a.status === soll), fremdeVersuche.map(([n, a, soll]) => `${n}: ${a.status}${a.status === soll ? '' : ' ✗'}`).filter(x => x.endsWith('✗')).join(' · '))
check('… und nichts davon ist gespeichert: Annas Antwort ist die ihrer Eltern, sonst gibt es nur die von Emil',
  selbe((await zeile(pHaus, anna)).antworten, JA) && (await zeile(pHaus, anna)).beantwortetVon === uE1.id
    && await antwortenZu(pHaus) === 2 && await antwortenZu(pBaeren) === 0 && await antwortenZu(pHaus2) === 0)

const UNGUELTIG = [
  ['die Pflichtfrage fehlt', { hilfe: ['auf0'] }],
  ['bei „Ja" fehlt die Folgefrage', { kommt: ['ja00'] }],
  ['zwei Kreuze bei „eine Antwort"', { kommt: ['ja00', 'nein'], essen: ['brot'] }],
  ['eine Möglichkeit, die es nicht gibt', { kommt: ['vielleicht'] }],
  ['die Möglichkeit einer anderen Frage', { kommt: ['brot'] }],
  ['eine Frage, die es nicht gibt', { kommt: ['nein'], wetter: ['gut0'] }],
  ['ein Wort statt einer Liste', { kommt: 'ja00' }],
  ['nichts angekreuzt', {}],
  ['eine Liste statt eines Objekts', [['ja00']]],
]
const ungueltig = []
for (const [name, a] of UNGUELTIG) {
  const x = await antworte(e2, pHaus, bodo, a)
  ungueltig.push(`${name}: ${x.status}${x.status === 400 && typeof x.body.error === 'string' ? '' : ' ✗'}`)
}
r = await sende(e2, `/api/eltern/abstimmungen/${pHaus}/antwort`, 'PUT', { kindId: bodo })
check(`${UNGUELTIG.length} Antworten, die keine sind: jede 400 mit einem Satz — und ohne „antworten" in der Anfrage auch`,
  ungueltig.every(u => !u.endsWith('✗')) && r.status === 400, `${ungueltig.filter(u => u.endsWith('✗')).join(' · ')} · ohne: ${r.status}`)
check('… für Bodo ist nichts gespeichert', await zeile(pHaus, bodo) === null)
r = await antworte(e2, pHaus, bodo, { kommt: ['nein'], essen: ['obst'], hilfe: ['auf0'] })
check('Bei „Nein" fällt weg, was zur nicht gestellten Folgefrage mitkommt — gespeichert ist „Nein" und die Hilfe',
  r.status === 200 && selbe((await zeile(pHaus, bodo)).antworten, { kommt: ['nein'], hilfe: ['auf0'] }), JSON.stringify((await zeile(pHaus, bodo))?.antworten))
r = await antworte(e2, pHaus, bodo, { kommt: ['ja00'], essen: ['obst'], hilfe: ['auf0'] })
check('Bodos Eltern ändern auf „Ja, Obst" und helfen beim Aufbau: 200', r.status === 200 && selbe((await zeile(pHaus, bodo)).antworten, { kommt: ['ja00'], essen: ['obst'], hilfe: ['auf0'] }))
r = await antworte(e2, pBaeren, karl, { kommt: ['ja00'], essen: ['saft'] })
check('Für Karl (heute bei den Bären) auf die Abstimmung der Bären: 200', r.status === 200, `HTTP ${r.status}`)

r = await antworte(e1, pAlt, anna, NEIN)
check('Auf die BEENDETE Abstimmung nimmt die Schnittstelle von Eltern nichts mehr an: 409 mit einem Satz — nichts gespeichert',
  r.status === 409 && /beendet/.test(r.body.error ?? '') && await antwortenZu(pAlt) === 0, `HTTP ${r.status}`)
r = await antworte(e1, pAlt, anna, null)
check('… auch kein Zurücknehmen: 409', r.status === 409, `HTTP ${r.status}`)

r = await antworte(e3, pHaus, yara, JA)
const mitYara = await antwortenZu(pHaus)
r = await antworte(e3, pHaus, yara, null)
check('Eltern nehmen ihre Antwort zurück: 200 — die Zeile ist weg', r.status === 200 && r.body.antwort === null && await zeile(pHaus, yara) === null, `HTTP ${r.status}`)
check('GEGENPROBE: Die Antworten der anderen Kinder stehen noch da', await antwortenZu(pHaus) === mitYara - 1 && mitYara === 4, `${await antwortenZu(pHaus)} von ${mitYara}`)
r = await antworte(e3, pHaus, yara, null)
check('Zurücknehmen, was nicht da ist: 200, nichts geschieht', r.status === 200 && await antwortenZu(pHaus) === 3)

const gleichzeitig = await Promise.all(Array.from({ length: 10 }, (_, i) => antworte(i % 2 ? e1 : e1b, pBaeren, anna, i % 2 ? JA : NEIN)))
check('Zehn Antworten für dasselbe Kind im selben Augenblick, von beiden Sorgeberechtigten: jede 200 — und es bleibt EINE Zeile',
  gleichzeitig.every(g => g.status === 200) && await prisma.kindAbstimmungsantwort.count({ where: { abstimmungId: pBaeren, kindId: anna } }) === 1,
  gleichzeitig.map(g => g.status).join(' '))

/*
 * Die Sperre. Dass zehn Antworten EINE Zeile ergeben, sichert schon der eindeutige Schlüssel — dafür bräuchte es sie
 * nicht. Sie ist für etwas anderes da: Eine Antwort darf nicht an Fragen geprüft werden, die im selben Augenblick
 * geändert werden. Das lässt sich nicht herbeiwürfeln; deshalb hält die Prüfung die Sperre hier SELBST und misst, dass
 * die drei Schreibwege auf sie warten. (Löschen und der tägliche Lauf nehmen sie auch — das ist hier nicht gemessen.)
 */
// Geändert wird hier eine eigene Abstimmung OHNE Antworten: Sonst hinge dieser Check auch an der Regel „mit Antworten
// bleiben die Fragen fest" — und ein Fehler dort fiele hier auf statt an seinem eigenen Check (so war es zuerst).
const pSperre = await neu(traeger, { titel: 'Nur für die Sperre', unitIds: [G2] })
const waehrend = {}
const wartende = await prisma.$transaction(async db => {
  await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-abstimmungen:' + A}))`
  const fertig = { antwort: false, eintrag: false, aendern: false }
  const laeufe = [
    antworte(e1, pBaeren, anna, JA).then(x => { fertig.antwort = true; return x }),
    trageEin(traeger, pBaeren, berta, NEIN).then(x => { fertig.eintrag = true; return x }),
    aendere(traeger, pSperre, { titel: 'Nur für die Sperre (geändert)', bisTag: T(14), unitIds: [G2], fragen: FRAGEN }).then(x => { fertig.aendern = true; return x }),
  ]
  await new Promise(res => setTimeout(res, 1500))
  Object.assign(waehrend, fertig)
  return laeufe
}, { timeout: 15000 })
const nachDerSperre = await Promise.all(wartende)
check('Solange jemand anderes die Sperre der Abstimmungen hält, WARTEN die Antwort der Eltern, der Eintrag der Leitung und das Ändern — danach geht jedes durch',
  waehrend.antwort === false && waehrend.eintrag === false && waehrend.aendern === false && nachDerSperre.every(x => x.status === 200),
  `während: ${JSON.stringify(waehrend)} · danach: ${nachDerSperre.map(x => x.status).join(' ')}`)
await trageEin(traeger, pBaeren, berta, null)
await loesche(traeger, pSperre)

// ══ 5. Die Leitung ═════════════════════════════════════════════════════════
console.log('\n=== 5. Die Leitung: die Antworten, die Auszählung, das Eintragen ===')
const zugriffe = () => prisma.kitaZugriff.count({ where: { userId: uLeitung.id, art: 'abstimmung' } })
const vorZugriff = await zugriffe()
await liste(leitung)
check('Die Liste mit den Zahlen steht NICHT im Zugriffsprotokoll — in ihr steht kein Kind', await zugriffe() === vorZugriff)
r = await einzeln(leitung, pHaus)
check('Die Antworten öffnen: 200 — und GENAU ein Eintrag im Zugriffsprotokoll, Art „abstimmung"', r.status === 200 && await zugriffe() === vorZugriff + 1, `HTTP ${r.status}, ${await zugriffe() - vorZugriff}`)
const zeilen = r.body.zeilen ?? []
check('Je betroffenem Kind GENAU eine Zeile — die sechs Kinder des Hauses, nicht das Kind des zweiten',
  gleich(zeilen.map(x => x.kindId), [anna, emil, bodo, karl, berta, yara]) && zeilen.every(x => x.betroffen === true), `${zeilen.length} Zeilen`)
const zl = id => zeilen.find(x => x.kindId === id)
check('… mit Namen, Gruppe und Antwort: Anna „Ja" (Eltern), Emil „Nein", Bodo „Ja", Karl, Berta und Yara ohne Antwort',
  zl(anna).vorname === 'Anna' && zl(anna).nachname === 'Abstimmkind' && zl(anna).gruppe === 'Abstimmgruppe Bären' && zl(anna).quelle === 'eltern'
    && selbe(zl(anna).antwort, JA) && selbe(zl(emil).antwort, NEIN)
    && zl(bodo).gruppe === 'Abstimmgruppe Igel' && zl(karl).antwort === null && zl(berta).antwort === null && zl(yara).antwort === null && zl(karl).gruppe === 'Abstimmgruppe Bären')
const zahl = (frage, option) => r.body.auszaehlung.find(f => f.id === frage)?.optionen.find(x => x.id === option)?.stimmen
const fr = frage => r.body.auszaehlung.find(f => f.id === frage)
check('Die Auszählung: „Kommt mit" zweimal Ja, einmal Nein; die Folgefrage war zweien gestellt (Brot 1, Obst 2, Saft 0); Hilfe: einer von dreien',
  r.body.betroffen === 6 && r.body.beantwortet === 3 && zahl('kommt', 'ja00') === 2 && zahl('kommt', 'nein') === 1
    && fr('essen').gestellt === 2 && fr('essen').beantwortet === 2 && zahl('essen', 'brot') === 1 && zahl('essen', 'obst') === 2 && zahl('essen', 'saft') === 0
    && fr('hilfe').gestellt === 3 && fr('hilfe').beantwortet === 1 && zahl('hilfe', 'auf0') === 1,
  JSON.stringify(r.body.auszaehlung.map(f => [f.id, f.gestellt, f.beantwortet, f.optionen.map(x => x.stimmen).join('/')])))
check('In der Antwort an die Leitung steht kein Konto der Eltern', !JSON.stringify(r.body).includes(uE1.id) && !JSON.stringify(r.body).includes(uE2.id))
const inListe = (await liste(leitung)).body.abstimmungen.find(a => a.id === pHaus)
check('Die Liste nennt dieselben Zahlen: 6 betroffen, 3 beantwortet', inListe.betroffen === 6 && inListe.beantwortet === 3 && inListe.antworten === 3)

r = await trageEin(leitung, pHaus, berta, NEIN)
z = await zeile(pHaus, berta)
check('Die Leitung trägt für Berta ein, deren Eltern keinen Zugang haben: 200 — gespeichert als Eintrag der Einrichtung',
  r.status === 200 && z?.quelle === 'einrichtung' && z.beantwortetVon === uLeitung.id && selbe(z.antworten, NEIN), `HTTP ${r.status}`)
const protokoll = await prisma.auditLog.findMany({ where: { userId: uLeitung.id, entityType: 'KindAbstimmungsantwort' } })
check('Im Änderungsprotokoll steht, DASS und für welches Kind — nicht, was',
  protokoll.length === 1 && JSON.stringify(protokoll[0].details).includes(berta) && !/nein|kommt/.test(JSON.stringify(protokoll[0].details)), JSON.stringify(protokoll[0]?.details))
const eintraege = [
  ['für ein Kind des ANDEREN Hauses', await trageEin(leitung, pHaus, xenia, NEIN), 400],
  ['für ein Kind, das die Abstimmung nicht betrifft (Bodo, Bären)', await trageEin(leitung, pBaeren, bodo, NEIN), 400],
  ['für ein Kind, das es nicht gibt', await trageEin(leitung, pHaus, 'gibt-es-nicht', NEIN), 400],
  ['ohne Kind', await sende(leitung, `/api/kita/abstimmungen/${pHaus}/antwort`, 'PUT', { antworten: NEIN }), 400],
  ['ohne Antwort', await sende(leitung, `/api/kita/abstimmungen/${pHaus}/antwort`, 'PUT', { kindId: berta }), 400],
  ['mit einer Antwort, die keine ist', await trageEin(leitung, pHaus, karl, { kommt: ['ja00'] }), 400],
]
check('Sechs Einträge, die nicht gehen: jeder 400 — nichts davon gespeichert',
  eintraege.every(([, a, soll]) => a.status === soll) && await zeile(pHaus, xenia) === null && await zeile(pBaeren, bodo) === null && await zeile(pHaus, karl) === null,
  eintraege.map(([n, a, soll]) => `${n}: ${a.status}${a.status === soll ? '' : ' ✗'}`).filter(x => x.endsWith('✗')).join(' · '))
r = await trageEin(leitung, pHaus, anna, NEIN)
s1 = await sicht(e1)
check('Die Leitung ersetzt Annas Antwort — ihre Eltern sehen: „von der Einrichtung eingetragen"',
  r.status === 200 && s1.von(pHaus, 'Anna').von === 'einrichtung' && selbe(s1.von(pHaus, 'Anna').antwort, NEIN) && !JSON.stringify(s1.roh).includes(uLeitung.id))
r = await antworte(e1, pHaus, anna, JA)
check('… und setzen ihre eigene wieder darüber: Es gilt, was zuletzt gespeichert wurde', r.status === 200 && (await zeile(pHaus, anna)).quelle === 'eltern' && (await sicht(e1)).von(pHaus, 'Anna').von === 'selbst')
r = await trageEin(leitung, pAlt, anna, JA)
check('Auf die BEENDETE Abstimmung trägt die Leitung noch ein, was ihr an der Tür gesagt wurde: 200', r.status === 200 && (await zeile(pAlt, anna))?.quelle === 'einrichtung', `HTTP ${r.status}`)
r = await trageEin(leitung, pHaus, berta, null)
check('Die Leitung nimmt einen Eintrag zurück: 200, die Zeile ist weg', r.status === 200 && await zeile(pHaus, berta) === null)
await trageEin(leitung, pHaus, berta, NEIN)

// Der Stichtag: Karl wechselt die Gruppe — für die Prüfung in der Vergangenheit: Bären bis vor drei Tagen, Igel seit vorgestern.
await prisma.kindGruppe.updateMany({ where: { kindId: karl, unitId: G1 }, data: { bis: T(-3) } })
await prisma.kindGruppe.updateMany({ where: { kindId: karl, unitId: G2 }, data: { von: T(-2) } })
s2 = await sicht(e2)
check('Karl ist seit vorgestern bei den Igeln: Seine Eltern sehen die LAUFENDE Abstimmung der Bären nicht mehr, die der Igel jetzt für beide Kinder',
  gleich(s2.ids.filter(id => id !== pAlt), [pHaus, pIgel]) && s2.kinder(pIgel) === 'Bodo,Karl', `${s2.ids.length}: ${s2.kinder(pIgel)}`)
check('… die BEENDETE der Bären aber weiter: Ihr Stichtag ist ihr letzter Tag, und da war er Bär', s2.ids.includes(pAlt) && s2.kinder(pAlt) === 'Karl', `beendete dabei: ${s2.ids.includes(pAlt)}`)
r = await antworte(e2, pBaeren, karl, NEIN)
check('… und auf die laufende der Bären können sie nicht mehr antworten: 404', r.status === 404, `HTTP ${r.status}`)
r = await einzeln(leitung, pBaeren)
const karlZeile = (r.body.zeilen ?? []).find(x => x.kindId === karl)
check('Bei der Leitung steht Karls frühere Antwort noch da — als „betrifft das Kind nicht mehr", und sie zählt nicht mit',
  karlZeile?.betroffen === false && karlZeile.antwort !== null && r.body.betroffen === 3 && r.body.beantwortet === 1
    && gleich(r.body.zeilen.map(x => x.kindId), [anna, emil, berta, karl]) && r.body.auszaehlung.find(f => f.id === 'essen').optionen.find(x => x.id === 'saft').stimmen === 0,
  `betroffen ${r.body.betroffen}, beantwortet ${r.body.beantwortet}, Zeilen ${r.body.zeilen?.length}`)
const baerenzeile = (await liste(leitung)).body.abstimmungen.find(x => x.id === pBaeren)
check('… auch in der LISTE der Leitung nicht: drei betroffen, eine beantwortet — und „zwei Antworten liegen vor", damit sie weiß, warum die Fragen fest sind',
  baerenzeile?.betroffen === 3 && baerenzeile.beantwortet === 1 && baerenzeile.antworten === 2, `betroffen ${baerenzeile?.betroffen}, beantwortet ${baerenzeile?.beantwortet}, Antworten ${baerenzeile?.antworten}`)
/*
 * Was dasteht, muss sich wegnehmen lassen. In der ersten Fassung bekam die Leitung hier ein 400 („betrifft das Kind
 * nicht") — Karls Zeile war zu sehen, hielt die Fragen fest und war nur mit der ganzen Abstimmung wegzubekommen.
 */
r = await antworte(e2, pBaeren, karl, null)
check('Karls Eltern können die Antwort nicht mehr zurücknehmen — sie sehen die Abstimmung nicht mehr: 404, die Zeile steht',
  r.status === 404 && await zeile(pBaeren, karl) !== null, `HTTP ${r.status}`)
r = await trageEin(leitung2, pBaeren, karl, null)
check('Die Leitung des ANDEREN Hauses auch nicht: 404, die Zeile steht', r.status === 404 && await zeile(pBaeren, karl) !== null, `HTTP ${r.status}`)
r = await trageEin(leitung, pBaeren, karl, NEIN)
check('Die Leitung kann für Karl bei den Bären nichts mehr EINTRAGEN (400) — die alte Antwort bleibt, wie sie war',
  r.status === 400 && selbe((await zeile(pBaeren, karl))?.antworten, { kommt: ['ja00'], essen: ['saft'] }), `HTTP ${r.status}`)
r = await trageEin(leitung, pBaeren, karl, null)
const ohneKarl = (await einzeln(leitung, pBaeren)).body
check('… aber ZURÜCKNEHMEN, was dasteht: 200 — Karls Zeile ist weg, auch aus der Liste der Leitung',
  r.status === 200 && r.body.antwort === null && await zeile(pBaeren, karl) === null && gleich(ohneKarl.zeilen.map(x => x.kindId), [anna, emil, berta]), `HTTP ${r.status}`)
r = await trageEin(leitung, pBaeren, karl, null)
const r5 = await trageEin(leitung, pBaeren, bodo, null)
check('GEGENPROBE: Wo nichts dasteht, bleibt es bei 400 — für Karl ein zweites Mal, für Bodo, der nie Bär war', r.status === 400 && r5.status === 400, `${r.status} ${r5.status}`)
// Der Grund, an einer Abstimmung, zu der es NUR eine solche Antwort gibt (sie entsteht hier von Hand: Über die Schnittstelle geht es nicht mehr).
const pNurKarl = await neu(leitung, { titel: 'Bärenlied', unitIds: [G1] })
await prisma.kindAbstimmungsantwort.create({ data: { customerId: A, abstimmungId: pNurKarl, kindId: karl, antworten: NEIN, quelle: 'eltern', beantwortetVon: uE2.id } })
const andereFragen = { titel: 'Bärenlied', bisTag: T(14), unitIds: [G1], fragen: mitFrage(0, { text: 'Singt Ihr Kind mit?' }) }
const nochFest = (await aendere(leitung, pNurKarl, andereFragen)).status
const zurueck = (await trageEin(leitung, pNurKarl, karl, null)).status
const wiederFrei = (await aendere(leitung, pNurKarl, andereFragen)).status
check('Der Grund: Auch eine solche Antwort hält die Fragen fest (409) — ist sie zurückgenommen (200), lassen sie sich wieder ändern (200)',
  nochFest === 409 && zurueck === 200 && wiederFrei === 200, `${nochFest} ${zurueck} ${wiederFrei}`)
await loesche(leitung, pNurKarl)

// Das Ende der Betreuung: Emil ist seit gestern nicht mehr da.
await prisma.kind.update({ where: { id: emil }, data: { betreuungBis: T(-1) } })
s1 = await sicht(e1)
check('Emils Betreuung endete gestern: Seine Eltern sehen zu ihm nichts mehr — wie überall bei den Eltern endet ihr Zugang mit der Betreuung',
  s1.kinder(pHaus) === 'Anna' && s1.kinder(pBaeren) === 'Anna' && s1.kinder(pAlt) === 'Anna', `${s1.kinder(pHaus)} · ${s1.kinder(pBaeren)} · ${s1.kinder(pAlt)}`)
const laufend = (await einzeln(leitung, pHaus)).body, beendet = (await einzeln(leitung, pAlt)).body
check('Bei der Leitung: Die LAUFENDE Abstimmung betrifft Emil nicht mehr (seine Antwort steht als „nicht mehr betroffen" da und zählt nicht) …',
  laufend.zeilen.find(x => x.kindId === emil)?.betroffen === false && laufend.betroffen === 5 && laufend.beantwortet === 3,
  `betroffen ${laufend.betroffen}, beantwortet ${laufend.beantwortet}`)
check('… die BEENDETE schon: Ihr Stichtag ist ihr letzter Tag, und da wurde er noch betreut',
  beendet.zeilen.find(x => x.kindId === emil)?.betroffen === true && gleich(beendet.zeilen.filter(x => x.betroffen).map(x => x.kindId), [anna, emil, berta, karl]),
  `${beendet.zeilen.filter(x => x.betroffen).length} betroffen`)

// ══ 6. Ändern ══════════════════════════════════════════════════════════════
console.log('\n=== 6. Ändern: ab der ersten Antwort stehen Fragen und Gruppen fest ===')
const ANDERE = [{ id: 'wann', text: 'Welcher Tag passt?', art: 'mehrere', pflicht: true, optionen: [o('di00', 'Dienstag'), o('do00', 'Donnerstag')] }]
r = await aendere(leitung, pIgel, { titel: 'Igelwanderung im Herbst', bisTag: T(20), unitIds: [G1, G2], fragen: ANDERE, locationId: H2 })
let a = await prisma.kitaAbstimmung.findUnique({ where: { id: pIgel } })
check('Ohne Antworten lässt sich alles ändern — Titel, letzter Tag, Gruppen, Fragen: 200',
  r.status === 200 && a.titel === 'Igelwanderung im Herbst' && a.bisTag === T(20) && gleich(a.unitIds, [G1, G2]) && a.fragen.length === 1 && a.fragen[0].id === 'wann' && a.geaendertVon === uLeitung.id, `HTTP ${r.status}`)
check('… nur das Haus nicht: „locationId" in der Anfrage wird nicht gelesen', a.locationId === H1)
check('Ändern steht im Änderungsprotokoll', await prisma.auditLog.count({ where: { entityType: 'KitaAbstimmung', entityId: pIgel, action: 'update' } }) === 1)

const fest = { titel: 'Ausflug in den Tierpark', bisTag: T(14), fragen: FRAGEN }
r = await aendere(leitung, pHaus, { ...fest, fragen: mitFrage(0, { text: 'Kommt Ihr Kind mit in den Zoo?' }) })
check('MIT Antworten: ein geänderter Fragetext — 409 mit dem Grund „hat_antworten"', r.status === 409 && r.body.grund === 'hat_antworten', `HTTP ${r.status} ${r.body.grund}`)
r = await aendere(leitung, pHaus, { ...fest, fragen: mitFrage(2, { pflicht: true }) })
const r2 = await aendere(leitung, pHaus, { ...fest, fragen: [...FRAGEN, ANDERE[0]] })
const r3 = await aendere(leitung, pHaus, { ...fest, unitIds: [G1] })
check('… ebenso: eine Frage zur Pflicht machen, eine Frage anhängen, die Gruppen ändern — jedes 409',
  r.status === 409 && r2.status === 409 && r3.status === 409, `${r.status} ${r2.status} ${r3.status}`)
check('… und die Abstimmung steht da wie vorher', JSON.stringify(await prisma.kitaAbstimmung.findUnique({ where: { id: pHaus } })) === vorher)
r = await aendere(leitung, pHaus, { ...fest, titel: 'Ausflug in den Tierpark am Freitag', beschreibung: 'Wir fahren mit der S-Bahn.', bisTag: T(16) })
a = await prisma.kitaAbstimmung.findUnique({ where: { id: pHaus } })
check('GEGENPROBE: Titel, Beschreibung und der letzte Tag lassen sich mit Antworten ändern — 200, die Antworten bleiben',
  r.status === 200 && a.titel === 'Ausflug in den Tierpark am Freitag' && a.beschreibung === 'Wir fahren mit der S-Bahn.' && a.bisTag === T(16) && await antwortenZu(pHaus) === 4, `HTTP ${r.status}, ${await antwortenZu(pHaus)} Antworten`)

const pEine = await neu(leitung, { titel: 'Eine Antwort, dann keine', unitIds: [G2] })
await antworte(e3, pEine, yara, JA)
r = await aendere(leitung, pEine, { titel: 'Eine Antwort, dann keine', bisTag: T(14), unitIds: [G2], fragen: ANDERE })
const nachZurueck = await antworte(e3, pEine, yara, null)
const r4 = await aendere(leitung, pEine, { titel: 'Eine Antwort, dann keine', bisTag: T(14), unitIds: [G2], fragen: ANDERE })
check('Eine einzige Antwort hält die Fragen fest (409) — ist sie zurückgenommen, lassen sie sich wieder ändern (200)',
  r.status === 409 && nachZurueck.status === 200 && r4.status === 200, `${r.status} ${nachZurueck.status} ${r4.status}`)

r = await aendere(leitung, pAlt, { titel: 'Altes Bärenfest (berichtigt)', bisTag: T(-5), unitIds: [G1], fragen: FRAGEN })
check('An der beendeten Abstimmung lässt sich der Titel berichtigen — der letzte Tag bleibt, wie er war: 200',
  r.status === 200 && (await prisma.kitaAbstimmung.findUnique({ where: { id: pAlt } })).titel === 'Altes Bärenfest (berichtigt)', `HTTP ${r.status}`)
r = await aendere(leitung, pAlt, { titel: 'Altes Bärenfest (berichtigt)', bisTag: T(-1), unitIds: [G1], fragen: FRAGEN })
check('… aber ein NEUER letzter Tag in der Vergangenheit geht nicht: 400', r.status === 400, `HTTP ${r.status}`)
r = await aendere(leitung, pAlt, { titel: 'Altes Bärenfest (berichtigt)', bisTag: T(5), unitIds: [G1], fragen: FRAGEN })
const wiederOffen = await antworte(e1, pAlt, anna, NEIN)
check('Wieder öffnen: ein letzter Tag in fünf Tagen — 200, und Eltern können wieder antworten', r.status === 200 && wiederOffen.status === 200, `${r.status} ${wiederOffen.status}`)
await prisma.kitaAbstimmung.update({ where: { id: pAlt }, data: { bisTag: T(-5) } })
// Für die Auskunft weiter unten: An der beendeten steht wieder der Eintrag der Leitung.
await trageEin(leitung, pAlt, anna, JA)

// Eine aufgelöste Gruppe.
const pAufgeloest = await neu(leitung, { titel: 'Für die Gruppe, die es bald nicht mehr gibt', unitIds: [G3] })
await prisma.planningUnit.delete({ where: { id: G3 } })
const zA = (await liste(leitung)).body.abstimmungen.find(x => x.id === pAufgeloest)
check('Wird die einzige Gruppe einer Abstimmung aufgelöst, betrifft sie NIEMANDEN — nicht plötzlich das ganze Haus',
  zA.ganzesHaus === false && zA.gruppen.length === 0 && zA.betroffen === 0 && !(await sicht(e1)).ids.includes(pAufgeloest) && !(await sicht(e2)).ids.includes(pAufgeloest))
r = await aendere(leitung, pAufgeloest, { titel: 'Für die aufgelöste Gruppe (berichtigt)', bisTag: T(14), unitIds: [G3], fragen: FRAGEN })
check('… und ihr Titel lässt sich trotzdem berichtigen: Nur NEU genannte Gruppen müssen im Haus stehen — 200', r.status === 200, `HTTP ${r.status}`)
r = await aendere(leitung, pAufgeloest, { titel: 'Für die aufgelöste Gruppe (berichtigt)', bisTag: T(14), unitIds: [G3, GX], fragen: FRAGEN })
check('GEGENPROBE: Eine NEU genannte Gruppe des anderen Hauses geht auch hier nicht — 400', r.status === 400, `HTTP ${r.status}`)

const pWeg = await neu(leitung, { titel: 'Wird gelöscht' })
await antworte(e1, pWeg, anna, JA); await antworte(e2, pWeg, bodo, NEIN)
r = await loesche(leitung, pWeg)
check('Löschen nimmt die Antworten mit: 200, die Antwort nennt zwei — beide sind weg, die Abstimmung auch',
  r.status === 200 && r.body.antworten === 2 && await antwortenZu(pWeg) === 0 && await prisma.kitaAbstimmung.findUnique({ where: { id: pWeg } }) === null, `HTTP ${r.status} ${r.body.antworten}`)
check('GEGENPROBE: Die Antworten der anderen Abstimmungen stehen noch da', await antwortenZu(pHaus) === 4, `${await antwortenZu(pHaus)}`)
check('Löschen steht im Änderungsprotokoll, mit der Zahl der Antworten',
  JSON.stringify((await prisma.auditLog.findFirst({ where: { entityType: 'KitaAbstimmung', entityId: pWeg, action: 'delete' } }))?.details ?? {}).includes('"antworten":2'))
r = await loesche(leitung, pWeg)
check('Noch einmal löschen: 404', r.status === 404, `HTTP ${r.status}`)

// ══ 7. Kein Kind im Text ═══════════════════════════════════════════════════
console.log('\n=== 7. Kein Kind im Text ===')
const vorNamen = await anzahl()
r = await lege(leitung, { ...GUT, titel: 'Abschied von Familie Klein' })
check('Im Titel steht der Nachname eines Kindes des Hauses: 409 mit dem Namen — nichts gespeichert',
  r.status === 409 && r.body.grund === 'name_im_text' && r.body.name === 'Klein' && await anzahl() === vorNamen, `HTTP ${r.status}`)
const inFrage = await lege(leitung, { ...GUT, titel: 'Geschenk', fragen: mitFrage(0, { text: 'Machen Sie beim Geschenk für Frau Klein mit?' }) })
const inOption = await lege(leitung, { ...GUT, titel: 'Geschenk', fragen: mitFrage(2, { optionen: [o('auf0', 'Mit Klein zusammen'), o('ab00', 'Allein')] }) })
const inText = await lege(leitung, { ...GUT, titel: 'Geschenk', beschreibung: 'Für die Familie Klein.' })
check('… ebenso in einer Frage, in einer Möglichkeit und in der Beschreibung', inFrage.status === 409 && inOption.status === 409 && inText.status === 409 && await anzahl() === vorNamen,
  `${inFrage.status} ${inOption.status} ${inText.status}`)
r = await aendere(leitung, pIgel, { titel: 'Wanderung mit Familie Klein', bisTag: T(20), unitIds: [G1, G2], fragen: ANDERE })
check('… und beim Ändern: 409, die Abstimmung bleibt, wie sie war', r.status === 409 && (await prisma.kitaAbstimmung.findUnique({ where: { id: pIgel } })).titel === 'Igelwanderung im Herbst')
r = await lege(leitung, { ...GUT, titel: 'Abschied von Familie Klein', trotzdem: true })
check('Mit „trotzdem" wird dieselbe Abstimmung gespeichert: 201', r.status === 201, `HTTP ${r.status}`)
r = await lege(leitung, { ...GUT, titel: 'Kleine Runde im Garten' })
check('GEGENPROBE: „Kleine Runde" ist kein Kind — 201 ohne Rückfrage', r.status === 201, `HTTP ${r.status}`)
r = await lege(leitung, { ...GUT, titel: 'Besuch im Fremdhaus nebenan' })
check('GEGENPROBE: Der Nachname eines Kindes aus dem ANDEREN Haus wird hier nicht nachgefragt', r.status === 201, `HTTP ${r.status}`)

// ══ 8. Edition aus ═════════════════════════════════════════════════════════
console.log('\n=== 8. Ohne die Edition ===')
await schalte(A, false)
const aus = [await liste(leitung), await einzeln(leitung, pHaus), await lege(leitung, GUT), await trageEin(leitung, pHaus, berta, NEIN), await elternliste(e1), await antworte(e1, pHaus, anna, NEIN)]
await schalte(A, true)
check('Ist die Edition aus, antwortet jede der sechs Stellen mit 403 — und nichts ist geändert',
  aus.every(x => x.status === 403) && selbe((await zeile(pHaus, anna)).antworten, JA), aus.map(x => x.status).join(' '))
check('GEGENPROBE: Wieder an, geht es wieder', (await liste(leitung)).status === 200 && (await elternliste(e1)).status === 200)

// ══ 9. Die Auskunft und das Entfernen ══════════════════════════════════════
console.log('\n=== 9. Die Antworten in der Auskunft — und was mit ihnen geschieht, wenn ein Kind geht ===')
r = await hole(traeger, `/api/kita/kinder/${anna}/auskunft`)
const block = (r.body.bloecke ?? []).find(b => b.id === 'abstimmungen')
check('In der Auskunft über Anna steht der Abschnitt „Antworten auf Abstimmungen" — mit ihren drei Antworten',
  r.status === 200 && block?.bezeichnung === 'Antworten auf Abstimmungen' && block.anzahl === 3, `HTTP ${r.status}, ${block?.anzahl}`)
const worte = (block?.zeilen ?? []).map(zl2 => Object.fromEntries(zl2.map(f => [f.name, f.wert])))
const zumHaus = worte.find(w => w.Abstimmung === 'Ausflug in den Tierpark am Freitag')
check('… in Worten: der Titel, die Frage mit dem Angekreuzten, „Eltern" als Quelle, ein Zeitpunkt',
  zumHaus?.Antwort === 'Kommt Ihr Kind mit? — Ja · Was soll es essen? — Brot, Obst' && zumHaus['Eingetragen durch'] === 'Eltern' && /^\d{2}\.\d{2}\.\d{4}, \d{2}:\d{2} Uhr$/.test(zumHaus['Zuletzt geändert am'] ?? ''),
  JSON.stringify(zumHaus))
check('… die von der Leitung eingetragene mit „die Einrichtung"', worte.some(w => w.Abstimmung === 'Altes Bärenfest (berichtigt)' && w['Eingetragen durch'] === 'die Einrichtung'), JSON.stringify(worte.map(w => [w.Abstimmung, w['Eingetragen durch']])))
check('… jedes Feld hat einen Namen, und kein Konto steht darin',
  (block?.zeilen ?? []).every(zl2 => zl2.length === 4 && zl2.every(f => /^[A-ZÄÖÜ]/.test(f.name) && !/[a-z][A-Z]/.test(f.name)))
    && ![uE1.id, uE1b.id, uLeitung.id].some(id => JSON.stringify(block).includes(id)))
r = await hole(traeger, `/api/kita/kinder/${xenia}/auskunft`)
check('GEGENPROBE: Bei Xenia, für die nie geantwortet wurde, steht der Abschnitt unter „ohne Daten"',
  r.body.ohneDaten?.includes('Antworten auf Abstimmungen') && !(r.body.bloecke ?? []).some(b => b.id === 'abstimmungen'))

await antworte(e3, pHaus, yara, JA)
const vorEntfernen = await prisma.kindAbstimmungsantwort.count({ where: { abstimmungId: pHaus } })
r = await sende(traeger, `/api/kita/kinder/${yara}`, 'DELETE')
check('Wird ein Kind restlos entfernt, gehen seine Antworten mit: 200 — keine Zeile mehr zu diesem Kind',
  r.status === 200 && await prisma.kindAbstimmungsantwort.count({ where: { kindId: yara } }) === 0 && await prisma.kind.findUnique({ where: { id: yara } }) === null, `HTTP ${r.status}`)
check('GEGENPROBE: Die Antworten der anderen Kinder stehen noch da', await prisma.kindAbstimmungsantwort.count({ where: { abstimmungId: pHaus } }) === vorEntfernen - 1 && vorEntfernen === 5, `${vorEntfernen}`)

// ══ 10. Der tägliche Lauf ══════════════════════════════════════════════════
console.log('\n=== 10. Der tägliche Lauf ===')
const pAlt91 = await neu(leitung, { titel: 'Jenseits der Frist' })
const pGrenze = await neu(leitung, { titel: 'Am letzten Tag der Frist' })
await antworte(e1, pAlt91, anna, JA); await antworte(e2, pAlt91, bodo, NEIN); await antworte(e1, pGrenze, anna, JA)
await prisma.kitaAbstimmung.update({ where: { id: pAlt91 }, data: { bisTag: T(-91) } })
await prisma.kitaAbstimmung.update({ where: { id: pGrenze }, data: { bisTag: T(-90) } })
// Eine ebenso alte Abstimmung mit einer Antwort bei einem ANDEREN Kunden: Der Lauf dieses Trägers darf beides nicht anrühren.
const hausFremd = await prisma.location.findFirst({ where: { customerId: C }, select: { id: true } })
const pFremd = await prisma.kitaAbstimmung.create({
  data: { customerId: C, locationId: hausFremd.id, titel: `${MARKE}: alte Abstimmung eines anderen Kunden`, fragen: [], bisTag: T(-200), angelegtVon: MARKE },
})
await prisma.kindAbstimmungsantwort.create({
  data: { customerId: C, abstimmungId: pFremd.id, kindId: `${MARKE}-kind`, antworten: {}, quelle: 'eltern', beantwortetVon: MARKE },
})
// Ein Kind, dessen Betreuung vor 40 Tagen endete (der Nachlauf ist vorbei) und von dem nur noch eine Antwort da ist.
const olaf = await kind('Olaf', 'Abstimmkind', H1, G1)
await prisma.kind.update({ where: { id: olaf }, data: { betreuungBis: T(-40) } })
await prisma.kindAbstimmungsantwort.create({
  data: { customerId: A, abstimmungId: pHaus, kindId: olaf, antworten: NEIN, quelle: 'einrichtung', beantwortetVon: uLeitung.id },
})
const vorLauf = await anzahl()
const vorLaufAntworten = await prisma.kindAbstimmungsantwort.count({ where: { customerId: A, abstimmungId: { notIn: [pAlt91] }, kindId: { not: olaf } } })
r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
check('Der tägliche Lauf löscht die Abstimmung, deren letzter Tag 91 Tage zurückliegt, mit ihren zwei Antworten — und meldet genau das',
  r.status === 200 && r.body.bericht?.abstimmungenGeloescht === 1 && r.body.bericht?.abstimmungsantwortenGeloescht === 2
    && await prisma.kitaAbstimmung.findUnique({ where: { id: pAlt91 } }) === null && await antwortenZu(pAlt91) === 0,
  `HTTP ${r.status} ${JSON.stringify({ a: r.body.bericht?.abstimmungenGeloescht, b: r.body.bericht?.abstimmungsantwortenGeloescht })}`)
check('GEGENPROBE: Die von genau 90 Tagen bleibt, mit ihrer Antwort',
  await prisma.kitaAbstimmung.findUnique({ where: { id: pGrenze } }) !== null && await antwortenZu(pGrenze) === 1)
check('… und sonst fehlt keine Abstimmung', await anzahl() === vorLauf - 1, `${await anzahl()} statt ${vorLauf - 1}`)
check('GEGENPROBE: Die ebenso alte Abstimmung des anderen Kunden steht noch da, mit ihrer Antwort — der Lauf gilt EINEM Träger',
  await prisma.kitaAbstimmung.findUnique({ where: { id: pFremd.id } }) !== null && await antwortenZu(pFremd.id) === 1)
check('Das Kind, dessen Betreuung lange genug vorbei ist, geht in diesem Lauf — und seine Antwort mit ihm',
  r.body.bericht?.kinderGeloescht >= 1 && await prisma.kind.findUnique({ where: { id: olaf } }) === null && await prisma.kindAbstimmungsantwort.count({ where: { kindId: olaf } }) === 0,
  `${r.body.bericht?.kinderGeloescht} Kinder`)
check('GEGENPROBE: Alle anderen Antworten dieses Trägers stehen noch da',
  await prisma.kindAbstimmungsantwort.count({ where: { customerId: A, abstimmungId: { notIn: [pAlt91] }, kindId: { not: olaf } } }) === vorLaufAntworten, `${vorLaufAntworten}`)
r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
check('Ein zweiter Lauf löscht nichts mehr', r.body.bericht?.abstimmungenGeloescht === 0 && r.body.bericht?.abstimmungsantwortenGeloescht === 0 && await anzahl() === vorLauf - 1)

// ══ Endzustand ═════════════════════════════════════════════════════════════
console.log('\n=== Endzustand ===')
await endzustand()
check('Keine Abstimmung, keine Antwort, kein Kind, kein Haus dieser Prüfung ist mehr da — die Edition ist aus',
  await prisma.kitaAbstimmung.count({ where: { OR: [{ locationId: { in: HAEUSER } }, { angelegtVon: MARKE }] } }) === 0
    && await prisma.kindAbstimmungsantwort.count({ where: { OR: [{ beantwortetVon: MARKE }, { kindId: { in: [anna, emil, bodo, karl, berta, xenia, yara, olaf] } }] } }) === 0
    && await prisma.kind.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && (await prisma.customer.findMany({ where: { id: { in: [A, C] } }, select: { kitaEdition: true } })).every(c => !c.kitaEdition))

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
