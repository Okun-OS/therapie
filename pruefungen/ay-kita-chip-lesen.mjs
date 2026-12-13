/**
 * Nachweis §391: Ein Chip wird am Tablet der Gruppe vorgehalten — der Server.
 *
 *     node --env-file=.env pruefungen/ay-kita-chip-lesen.mjs
 *
 * WAS HIER GEZEIGT WIRD
 *   1. Ein Chip meldet an: Am GESPERRTEN Tablet entsteht ein Aufenthalt ohne
 *      Bestätigung, mit der Quelle „chip". In der Liste steht das Kind unter
 *      „gemeldet", nicht unter „da" — bis die Gruppe bestätigt oder zurückweist.
 *   2. Keine Antwort nennt ein Kind, und das Vorhalten verlängert nichts und
 *      steht in keinem Zugriffsprotokoll.
 *   3. Nur ein Kind, das erwartet wird, wird gemeldet. Ist es schon gemeldet
 *      oder da, sagt die Antwort „schon"; war es schon gegangen oder ist es
 *      abgemeldet, sagt sie nichts weiter. Ein Chip meldet nie ab.
 *   4. Unbekannt ist unbekannt: kein solcher Chip, ein Kind der Gruppe
 *      nebenan, eines aus dem anderen Haus, eines, das nicht mehr oder noch
 *      nicht betreut wird — Wort für Wort dieselbe Antwort.
 *   5. Ohne das Gerät geht nichts.
 *
 * WAS HIER NICHT GEZEIGT WIRD
 * Die Seite des Tablets, die den Chip einliest — die gibt es in diesem
 * Schritt noch nicht. Und der Hinweis aufs Telefon der Fachkräfte: Er geht an
 * Geräte, die diese Prüfung nicht hat.
 *
 * Eigene Häuser und Kinder unter dem Demo-Träger; die Edition wird am Anfang
 * ein- und am Ende ausgeschaltet. NIE zugleich mit einer anderen Kita-Prüfung
 * gegen dieselbe Datenbank.
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, tageslaufAbwarten, BASIS } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'ay-pruef-haus-eins', H2 = 'ay-pruef-haus-zwei'
const HAEUSER = [H1, H2]
const G1 = 'ay-pruef-gruppe-eins', G2 = 'ay-pruef-gruppe-zwei', GX = 'ay-pruef-gruppe-haus-zwei'
const GRUPPEN = [G1, G2, GX]
const MARKE = 'ay-pruefung'
const NACHNAME = 'Lesekind'
const MAIL = { leitung: 'ay-leitung@pruefung.test', leitung2: 'ay-leitung2@pruefung.test' }
const KOPF = 'x-kita-geraet', KEKS = 'okun_geraet'

const N = { anna: '04A1B2C3D4', bodo: '0003845218', cleo: '1122334455667788', hugo: 'AABBCCDD01', jana: 'AABBCCDD02', kurt: 'AABBCCDD03', ida: 'AABBCCDD04', lars: 'AABBCCDD05' }
const NIEMAND = 'FFEEDDCC99'

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const zeig = r => `HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`
const felder = o => Object.keys(o ?? {}).sort().join()

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({ where: { locationId: { in: HAEUSER } }, select: { id: true } })).map(k => k.id)
  for (const modell of ['kindChip', 'kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: GRUPPEN } } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { unitId: { in: GRUPPEN } } })
  await prisma.kitaGeraet.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: GRUPPEN } } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.location.deleteMany({ where: { id: { in: HAEUSER } } })
}
/**
 * Chips OHNE Kind — nur beim START weggeräumt, wie in `ax-kita-chip.mjs`. Diese Prüfung ist selbst darüber
 * gestolpert: Eine Gegenprobe zu §390 (das Kind geht, sein Chip bleibt liegen) hatte eine solche Zeile
 * hinterlassen, und beim ersten Lauf hieß es beim Einrichten „dieser Chip gehört schon einem anderen Kind".
 */
async function verwaisteWeg() {
  const da = new Set((await prisma.kind.findMany({ where: { customerId: A }, select: { id: true } })).map(k => k.id))
  const ohneKind = (await prisma.kindChip.findMany({ where: { customerId: A }, select: { id: true, kindId: true } }))
    .filter(z => !da.has(z.kindId)).map(z => z.id)
  if (ohneKind.length === 0) return
  await prisma.kindChip.deleteMany({ where: { id: { in: ohneKind } } })
  console.log(`(Vor dem Start weggeräumt: ${ohneKind.length} Chip(s) ohne Kind — von einem früheren, roten Lauf.)`)
}
async function endzustand() {
  await wegraeumen()
  await prisma.customer.updateMany({ where: { id: A }, data: { kitaEdition: false } })
}
for (const ereignis of ['uncaughtException', 'unhandledRejection']) {
  process.on(ereignis, async fehler => {
    console.error('✗ Die Prüfung ist abgebrochen:', fehler)
    await endzustand().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    process.exit(1)
  })
}
await wegraeumen()
await verwaisteWeg()
await prisma.customer.updateMany({ where: { id: A }, data: { kitaEdition: false } })

// ══ Einrichten ══════════════════════════════════════════════════════════════
const hash = await bcrypt.hash('Test1234!', 4)
for (const [id, name] of [[H1, 'Prüfhaus Lesen'], [H2, 'Prüfhaus Lesen Zwei']]) {
  await prisma.location.create({ data: { id, customerId: A, name, address: 'Prüfweg 26', city: 'Berlin', state: 'BE', adminId: MARKE } })
}
const gruppe = (id, locationId, name, sortOrder) => prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder } })
await gruppe(G1, H1, 'Lesegruppe Bären', 1); await gruppe(G2, H1, 'Lesegruppe Igel', 2); await gruppe(GX, H2, 'Lesegruppe Haus Zwei', 1)
const konto = (email, name, mehr = {}) => prisma.user.create({ data: { email, name, role: 'admin', passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Lese Leitung Haus Eins', { locationId: H1 })
await konto(MAIL.leitung2, 'Lese Leitung Haus Zwei', { locationId: H2 })

const okun = await login('okun@okun.de')
const traeger = await login('gf@kita-regenbogen.de')
const leitung = await login(MAIL.leitung)
const leitung2 = await login(MAIL.leitung2)
const schalte = aktiv => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv })
await schalte(true)
let r

console.log('=== 0. Ausgangslage ===')
const heute = (await hole(traeger, '/api/kita/uebersicht')).body.tag
check('Die Edition ist an, der Server nennt den Tag des Betriebs', /^\d{4}-\d{2}-\d{2}$/.test(heute ?? ''), String(heute))
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung', await tageslaufAbwarten(prisma, A, heute))
const T = n => tagPlus(heute, n)
const AB = T(-400)
const kind = async (vorname, locationId, unitId, mehr = {}) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId, vorname, nachname: NACHNAME, betreuungVon: AB, ...mehr } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: mehr.betreuungVon ?? AB } })
  return k.id
}
//   Anna, Bodo, Kurt, Lars   Gruppe Bären (das Tablet)      Cleo   Gruppe Igel, nebenan      Hugo   Haus zwei
//   Jana   Bären, Betreuung endete gestern                  Ida    Bären, Betreuung beginnt morgen
const K = {
  anna: await kind('Anna', H1, G1), bodo: await kind('Bodo', H1, G1), kurt: await kind('Kurt', H1, G1), lars: await kind('Lars', H1, G1),
  cleo: await kind('Cleo', H1, G2), hugo: await kind('Hugo', H2, GX), jana: await kind('Jana', H1, G1), ida: await kind('Ida', H1, G1, { betreuungVon: T(1) }),
}
const ALLE = Object.values(K)
// Die Chips — über die Schnittstelle, wie die Leitung sie zuweist. Jana bekommt ihren, BEVOR ihre Betreuung endet.
for (const [wer, id] of Object.entries(K)) {
  const b = await sende(wer === 'hugo' ? leitung2 : leitung, `/api/kita/kinder/${id}/chip`, 'PUT', { nummer: N[wer] })
  if (b.status !== 200) throw new Error(`Die Ausgangslage ließ sich nicht herstellen (${wer}): ${zeig(b)}`)
}
await prisma.kind.update({ where: { id: K.jana }, data: { betreuungBis: T(-1) } })

// Das Tablet der Gruppe Bären: angelegt, gekoppelt — und NIE entsperrt.
r = await sende(leitung, '/api/kita/geraete', 'POST', { unitId: G1, bezeichnung: `${MARKE} Tablet` })
const geraetId = r.body.geraet?.id
const gekoppelt = r.status === 201 ? await fetch(`${BASIS}/api/geraet/koppeln`, {
  method: 'POST', headers: { [KOPF]: '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ code: r.body.code }),
}) : null
const keks = gekoppelt?.headers.getSetCookie().map(c => c.split(';')[0]).find(c => c.startsWith(`${KEKS}=`)) ?? ''
const geraet = () => prisma.kitaGeraet.findUnique({ where: { id: geraetId } })
check('(Ausgangslage) Acht Kinder mit Chip, ein gekoppeltes Tablet für die Gruppe Bären — gesperrt, nie entsperrt',
  await prisma.kindChip.count({ where: { kindId: { in: ALLE } } }) === 8 && !!keks && (await geraet())?.entsperrtBis === null, `${zeig(r)} · Keks ${!!keks}`)

/** Hält einen Chip ans Tablet — so, wie es die Seite des Geräts tun wird. */
const halte = async (nummer, { mitKeks = true, mitKopf = true } = {}) => {
  const antwort = await fetch(`${BASIS}/api/geraet/chip`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(mitKopf ? { [KOPF]: '1' } : {}), ...(mitKeks ? { cookie: keks } : {}) },
    body: JSON.stringify({ nummer }),
  })
  return { status: antwort.status, body: await antwort.json().catch(() => ({})) }
}
const aufenthalte = id => prisma.kindAufenthalt.findMany({ where: { kindId: id, datum: heute }, orderBy: { kommen: 'asc' } })
const alleAufenthalte = () => prisma.kindAufenthalt.count({ where: { kindId: { in: ALLE } } })
const liste = () => hole(leitung, `/api/kita/gruppe?unitId=${G1}`)
const standVon = async id => (await liste()).body.kinder?.find(k => k.id === id)?.stand
const nennt = (b, ...worte) => worte.some(w => JSON.stringify(b.body).toUpperCase().includes(String(w).toUpperCase()))
/** Jeder Abschnitt beginnt ohne Aufenthalte und ohne Abmeldungen. */
const leer = async () => {
  await prisma.kindAufenthalt.deleteMany({ where: { kindId: { in: ALLE } } })
  await prisma.kindAbwesenheit.deleteMany({ where: { kindId: { in: ALLE } } })
}
const gemeldet = async wer => {
  const b = await halte(N[wer])
  if (b.status !== 201) throw new Error(`Die Ausgangslage ließ sich nicht herstellen (${wer}): ${zeig(b)}`)
}

// ══ 1. Ein Chip meldet an ═══════════════════════════════════════════════════
console.log('\n=== 1. Ein Chip meldet an — am gesperrten Tablet ===')
{
  await leer()
  const vorher = await geraet()
  const zugriffe = () => prisma.kitaZugriff.count({ where: { OR: [{ kindId: { in: ALLE } }, { unitId: { in: GRUPPEN } }] } })
  check('(Ausgangslage) Anna wird erwartet', await standVon(K.anna) === 'erwartet')
  const zugriffeVorher = await zugriffe()
  r = await halte(N.anna)
  const zugriffeDanach = await zugriffe()
  check('Annas Chip am Tablet: 201 — gemeldet, mit der Uhrzeit', r.status === 201 && r.body.gemeldet === true && /^\d\d:\d\d$/.test(r.body.um ?? ''), zeig(r))
  check('Die Antwort hat genau diese Felder und nennt kein Kind', felder(r.body) === 'gemeldet,ok,um' && !nennt(r, 'Anna', NACHNAME, K.anna), zeig(r))
  const a = await aufenthalte(K.anna)
  check('Angelegt ist EIN Aufenthalt ohne Bestätigung — Quelle „chip", gemeldet vom Gerät, in der Gruppe des Tablets',
    a.length === 1 && a[0].kommenQuelle === 'chip' && a[0].kommenVon === `geraet:${geraetId}` && a[0].bestaetigtAm === null && a[0].bestaetigtVon === null
      && a[0].unitId === G1 && a[0].locationId === H1 && a[0].kommen === r.body.um && a[0].gehen === null, JSON.stringify(a[0] ?? null).slice(0, 300))
  const l = await liste()
  check('In der Liste steht Anna unter „gemeldet" — nicht unter „da": Gezählt wird sie nicht',
    l.body.kinder?.find(k => k.id === K.anna)?.stand === 'gemeldet' && l.body.zahlen?.da === 0, `${l.body.kinder?.find(k => k.id === K.anna)?.stand} · da ${l.body.zahlen?.da}`)
  const nachher = await geraet()
  check('Das Vorhalten hat am Gerät nichts verlängert und nichts vermerkt: weiter gesperrt, „zuletzt benutzt" wie vorher',
    nachher?.entsperrtBis === null && nachher.entsperrtVon === null && String(nachher.zuletztAm) === String(vorher?.zuletztAm), JSON.stringify({ bis: nachher?.entsperrtBis, zuletzt: nachher?.zuletztAm }))
  check('Im Zugriffsprotokoll steht zum Vorhalten nichts', zugriffeDanach === zugriffeVorher, `${zugriffeVorher} → ${zugriffeDanach}`)
  check('GEGENPROBE: Die Liste, die die Leitung eben geholt hat, steht darin', await zugriffe() === zugriffeDanach + 1, `${zugriffeDanach} → ${await zugriffe()}`)
}

// ══ 2. Die Gruppe bestätigt — oder weist zurück ═════════════════════════════
console.log('\n=== 2. Die Gruppe bestätigt — oder weist zurück ===')
{
  await leer(); await gemeldet('anna'); await gemeldet('bodo')
  r = await sende(leitung, '/api/kita/aufenthalt', 'POST', { kindId: K.anna, aktion: 'kommen' })
  const a = await aufenthalte(K.anna)
  check('Die Gruppe bestätigt Anna: Jetzt ist sie da — derselbe Aufenthalt, mit der Uhrzeit und der Quelle des Chips',
    [200, 201].includes(r.status) && a.length === 1 && a[0].bestaetigtAm !== null && a[0].bestaetigtVon === uLeitung.id && a[0].kommenQuelle === 'chip'
      && await standVon(K.anna) === 'da', `${zeig(r)} · ${JSON.stringify(a.map(x => [x.kommenQuelle, x.bestaetigtVon]))}`)
  r = await sende(leitung, '/api/kita/aufenthalt', 'POST', { kindId: K.bodo, aktion: 'ablehnen' })
  check('Die Gruppe weist Bodos Meldung zurück: Sie ist fort, Bodo wird wieder erwartet',
    r.status === 200 && (await aufenthalte(K.bodo)).length === 0 && await standVon(K.bodo) === 'erwartet', zeig(r))
  r = await halte(N.bodo)
  check('Danach meldet Bodos Chip wieder an (201)', r.status === 201 && (await aufenthalte(K.bodo)).length === 1, zeig(r))
}

// ══ 3. Nur ein Kind, das erwartet wird ══════════════════════════════════════
console.log('\n=== 3. Gemeldet wird nur ein Kind, das erwartet wird ===')
{
  await leer(); await gemeldet('anna')
  r = await halte(N.anna)
  check('Schon gemeldet, noch nicht bestätigt: 200, nichts Neues — die Antwort sagt „schon"',
    r.status === 200 && r.body.gemeldet === false && r.body.schon === true && (await aufenthalte(K.anna)).length === 1, zeig(r))
  check('Auch diese Antwort hat genau ihre Felder und nennt kein Kind', felder(r.body) === 'gemeldet,ok,schon' && !nennt(r, 'Anna', NACHNAME, K.anna), zeig(r))

  await sende(leitung, '/api/kita/aufenthalt', 'POST', { kindId: K.anna, aktion: 'kommen' })
  check('(Ausgangslage) Anna ist bestätigt da', await standVon(K.anna) === 'da')
  r = await halte(N.anna)
  const a = await aufenthalte(K.anna)
  check('Ein Chip meldet nicht AB: Ist Anna da, geschieht nichts (200, „schon") — kein Gehen, keine gemeldete Abholung',
    r.status === 200 && r.body.gemeldet === false && r.body.schon === true && a.length === 1 && a[0].gehen === null && a[0].gehenGemeldet === null
      && await standVon(K.anna) === 'da', zeig(r))

  await prisma.kindAufenthalt.updateMany({ where: { kindId: K.anna, datum: heute }, data: { gehen: a[0].kommen, gehenQuelle: 'fachkraft', gehenVon: uLeitung.id } })
  check('(Ausgangslage) Anna war da und ist gegangen', await standVon(K.anna) === 'gegangen')
  r = await halte(N.anna)
  check('War Anna schon gegangen, meldet der Chip sie nicht von selbst wieder an (200, nicht „schon") — es bleibt bei dem einen Aufenthalt',
    r.status === 200 && r.body.gemeldet === false && r.body.schon === false && (await aufenthalte(K.anna)).length === 1, zeig(r))

  await prisma.kindAbwesenheit.create({ data: { kindId: K.kurt, customerId: A, von: heute, bis: heute, gemeldetVon: uLeitung.id } })
  check('(Ausgangslage) Kurt ist für heute abgemeldet', await standVon(K.kurt) === 'abgemeldet')
  r = await halte(N.kurt)
  check('Ist Kurt für heute abgemeldet, meldet der Chip ihn nicht an (200, nicht „schon") — kein Aufenthalt',
    r.status === 200 && r.body.gemeldet === false && r.body.schon === false && (await aufenthalte(K.kurt)).length === 0, zeig(r))
  check('GEGENPROBE: Lars, der erwartet wird, meldet derselbe Weg an (201)', (r = await halte(N.lars)).status === 201 && (await aufenthalte(K.lars)).length === 1, zeig(r))
}

// ══ 4. Unbekannt ist unbekannt ══════════════════════════════════════════════
console.log('\n=== 4. Unbekannt ist unbekannt ===')
{
  await leer()
  const fremd = await halte(NIEMAND)
  check('Ein Chip, den es nicht gibt: 404 „unbekannt"', fremd.status === 404 && fremd.body.grund === 'unbekannt', zeig(fremd))
  const FAELLE = [
    ['Der Chip von Cleo aus der Gruppe nebenan', 'cleo'], ['Der Chip von Hugo aus dem anderen Haus', 'hugo'],
    ['Der Chip von Jana, deren Betreuung gestern endete', 'jana'], ['Der Chip von Ida, deren Betreuung morgen beginnt', 'ida'],
  ]
  for (const [name, wer] of FAELLE) {
    r = await halte(N[wer])
    check(`${name}: Wort für Wort dieselbe Antwort — und kein Aufenthalt`,
      r.status === 404 && JSON.stringify(r.body) === JSON.stringify(fremd.body) && (await aufenthalte(K[wer])).length === 0, zeig(r))
  }
  check('Geschrieben wurde bei alledem nichts', await alleAufenthalte() === 0)
  r = await halte('1234567')
  check('Was keine Nummer ist (sieben Zeichen): 400 — nicht „unbekannt"', r.status === 400 && r.body.grund === 'keine_nummer', zeig(r))
  r = await halte(' 04:a1-B2 c3.d4 ')
  check('GEGENPROBE: Annas Chip, anders geschrieben, ist Annas Chip (201)', r.status === 201 && (await aufenthalte(K.anna)).length === 1, zeig(r))
}

// ══ 5. Zweimal zugleich ═════════════════════════════════════════════════════
console.log('\n=== 5. Zweimal zugleich ===')
{
  await leer()
  const beide = await Promise.all([halte(N.bodo), halte(N.bodo)])
  check('Derselbe Chip zweimal im selben Augenblick: EINE Meldung (201 und 200 „schon") — ein Aufenthalt',
    beide.map(b => b.status).sort().join() === '200,201' && beide.find(b => b.status === 200)?.body.schon === true && (await aufenthalte(K.bodo)).length === 1,
    beide.map(zeig).join(' · '))
}

// ══ 6. Ohne das Gerät geht nichts ═══════════════════════════════════════════
console.log('\n=== 6. Ohne das Gerät geht nichts ===')
{
  await leer()
  check('Ohne den Keks des Geräts: 401', (r = await halte(N.anna, { mitKeks: false })).status === 401, zeig(r))
  check('Ohne den Kopf der Geräteseite: 401 — der Keks allein zählt nicht', (r = await halte(N.anna, { mitKopf: false })).status === 401, zeig(r))
  check('Die Leitung, angemeldet an ihrem Rechner, ist kein Gerät: 401',
    (await sende(leitung, '/api/geraet/chip', 'POST', { nummer: N.anna })).status === 401)
  await schalte(false)
  check('Edition aus: 403', (r = await halte(N.anna)).status === 403, zeig(r))
  check('Bei alledem ist nichts gemeldet worden', await alleAufenthalte() === 0)
}

// ══ Endzustand ══════════════════════════════════════════════════════════════
console.log('\n=== Endzustand ===')
await endzustand()
check('Endzustand: Edition aus, kein Chip, kein Gerät, kein Haus, kein Kind, kein Konto dieser Prüfung',
  !(await prisma.customer.findUnique({ where: { id: A } }))?.kitaEdition
    && await prisma.kindChip.count({ where: { customerId: A } }) === 0 && await prisma.kitaGeraet.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0 && await prisma.kind.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
