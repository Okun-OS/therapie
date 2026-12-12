// §359 Kita-Edition, Stufe 9: die Abfrage, mit der eine offene Gruppenliste
// erfährt, dass sich etwas geändert hat.
//
// Die Liste lud bisher nur, wenn jemand tippte oder das Telefon aufwachte —
// jeder Abruf steht im Zugriffsprotokoll, und ein Bildschirm, der alle halbe
// Minute die ganze Liste holt, schriebe hundertzwanzig Zeilen in der Stunde.
// Jetzt gehört zur Liste ein STAND (ein Siegel über ihren Inhalt), und die
// offene Liste fragt nur nach ihm: `GET /api/kita/gruppe/stand`.
//
// WAS HIER BEWIESEN WIRD
//
//   - Der Stand kommt mit der Liste, und die Abfrage nennt denselben — sonst
//     nichts: kein Kind, keine Zahl, keine Uhrzeit.
//   - Er bleibt, solange sich nichts ändert, AUCH über die Minute hinweg (die
//     Uhrzeit des Abrufs gehört nicht dazu), und er ändert sich mit allem,
//     was die Liste zeigt: einer Buchung, einem Heimweg („geht allein gilt
//     nicht mehr", §356), einem Hinweis, einer Abmeldung, einem neuen Kind.
//     Was in der Nachbargruppe geschieht, ändert ihn nicht.
//   - Er ändert sich auch OHNE dass jemand etwas einträgt, wenn die Liste
//     dadurch anders aussieht: Wird ein Kind fällig („nicht erschienen",
//     §307), ist der Stand in der Minute danach ein anderer.
//   - Die Abfrage hält nichts fest: keine Zeile im Zugriffsprotokoll, auch
//     nicht über den Notausgang und nicht am Gerät.
//   - Sie geht durch dieselbe Tür wie die Liste: Wer die Liste nicht bekäme,
//     bekommt dieselbe Absage mit demselben Grund.
//   - Am Gruppengerät verlängert sie das Entsperren nie — auch nicht, wenn die
//     Anfrage sich nicht als still ausgibt.
//
// WAS HIER NICHT BEWIESEN WIRD
//
//   - Dass eine offene Liste wirklich fragt und neu lädt: Das ist die Seite
//     (`browser/kita-listenstand.mjs`).
//   - Dass die Abfrage den Lauf „nicht erschienen" nicht auslöst: Der läuft
//     höchstens alle zwei Minuten, und ob er lief oder nur nicht dran war,
//     ist von außen nicht zu unterscheiden. Das hält ein Wächter am Quelltext
//     (`kita-listenstand.test.ts`).
//
// DIE TAGESZEIT
// Ein Kind ohne vereinbarte Zeiten gilt ab der Uhrzeit des Hauses als „nicht
// erschienen" — von Haus aus 09:30. Liefe diese Prüfung um 09:29, änderte
// sich der Stand mitten in ihr von selbst. Deshalb ist die Regel im ersten
// Haus AUS: Dort wird niemand fällig. Im zweiten Haus ist sie an und auf die
// nächste Minute gestellt — dort wird das Fälligwerden eigens geprüft.
//
// Eigener Zustand: zwei Häuser, drei Gruppen, vier Fachkräfte, zwei Schichten,
// ein Gerät — alles mit der Kennung `aw-pruef…` und am Ende wieder fort.

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { BASIS, pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'aw-pruef-haus', H2 = 'aw-pruef-haus2'
const G1 = 'aw-pruef-gruppe', G2 = 'aw-pruef-gruppe2', G3 = 'aw-pruef-gruppe3'
const GRUPPEN = [G1, G2, G3]
const F1 = 'aw-pruef-kraft1', F2 = 'aw-pruef-kraft2', F3 = 'aw-pruef-kraft3', F4 = 'aw-pruef-kraft4'
const KRAEFTE = [F1, F2, F3, F4]
const SCHICHT = 'aw-pruef-schicht', SCHICHT2 = 'aw-pruef-schicht2'
const MARKE = 'aw-pruefung'
const NACHNAME = 'Standkind'
const MAIL = {
  leitung: 'aw-leitung@pruefung.test', leitung2: 'aw-leitung2@pruefung.test',
  f1: 'aw-f1@pruefung.test', f2: 'aw-f2@pruefung.test', f3: 'aw-f3@pruefung.test',
}
const KENNWORT = 'Test1234!'
const KOPF = 'x-kita-geraet'
const KEKS = 'okun_geraet', OFFEN = 'okun_geraet_offen'
const PIN1 = '2580'

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const zeig = antwort => `HTTP ${antwort.status} ${JSON.stringify(antwort.body).slice(0, 220)}`
const felder = o => Object.keys(o ?? {}).sort().join(',')
const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => {
  const x = ((m % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
/** Ein Dienst, in dessen Zeit „jetzt" liegt. */
const dienstUmJetzt = jetzt => {
  const j = min(jetzt)
  return { startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120) }
}
/** 1 = Montag … 7 = Sonntag — wie `KindHeimweg.wochentag`. */
const wochentag = tag => ((new Date(`${tag}T12:00:00Z`).getUTCDay() + 6) % 7) + 1

/** Ohne jede Anmeldung. */
const ohne = async pfad => {
  const r = await fetch(`${BASIS}${pfad}`)
  return { status: r.status, body: await r.json().catch(() => ({})) }
}
/** Ein Aufruf, wie ihn die Seite des Tablets schickt: mit dem Kopf und den Keksen, die hier von Hand geführt werden. */
async function tablet(pfad, { kekse = [], methode = 'GET', daten, kopf = '1' } = {}) {
  const r = await fetch(`${BASIS}${pfad}`, {
    method: methode,
    headers: {
      ...(kekse.filter(Boolean).length ? { cookie: kekse.filter(Boolean).join('; ') } : {}),
      ...(kopf === null ? {} : { [KOPF]: kopf }),
      'Content-Type': 'application/json',
    },
    body: daten === undefined ? undefined : JSON.stringify(daten),
  })
  return { status: r.status, body: await r.json().catch(() => ({})), gesetzt: r.headers.getSetCookie() }
}
const keksAus = (gesetzt, name) => gesetzt.map(c => c.split(';')[0]).find(c => c.startsWith(`${name}=`)) ?? null

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { OR: [{ locationId: { in: [H1, H2] } }, { customerId: A, nachname: NACHNAME }] }, select: { id: true },
  })).map(k => k.id)
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaGeraet.deleteMany({ where: { OR: [{ locationId: { in: [H1, H2] } }, { bezeichnung: { startsWith: MARKE } }] } })
  await prisma.kitaPin.deleteMany({ where: { employeeId: { in: KRAEFTE } } })
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kindHeimweg', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { OR: [{ unitId: { in: GRUPPEN } }, { userId: { in: konten } }] } })
  for (const modell of ['kitaGruppenbestaetigung', 'kitaTagesbelegung', 'kitaBesetzungstag', 'kitaStandort']) {
    await prisma[modell].deleteMany({ where: { locationId: { in: [H1, H2] } } })
  }
  await prisma.timeLog.deleteMany({ where: { employeeId: { in: KRAEFTE } } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: { in: KRAEFTE } } })
  await prisma.shift.deleteMany({ where: { id: { in: [SCHICHT, SCHICHT2] } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: GRUPPEN } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: { in: KRAEFTE } } })
  await prisma.location.deleteMany({ where: { id: { in: [H1, H2] } } })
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

// ── Eigene Ausgangslage ─────────────────────────────────────────────────────
await wegraeumen()
await prisma.customer.updateMany({ where: { id: A }, data: { kitaEdition: false } })
const hash = await bcrypt.hash(KENNWORT, 4)
for (const [id, name] of [[H1, 'Prüfhaus Stand'], [H2, 'Prüfhaus Stand Nebenan']]) {
  await prisma.location.create({ data: { id, customerId: A, name, address: 'Prüfweg 23', city: 'Berlin', state: 'BE', adminId: MARKE } })
}
for (const [id, locationId, name] of [[G1, H1, 'Standgruppe Igel'], [G2, H1, 'Standgruppe Fuchs'], [G3, H2, 'Standgruppe Nebenan']]) {
  await prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder: 1 } })
}
for (const [id, locationId] of [[SCHICHT, H1], [SCHICHT2, H2]]) {
  await prisma.shift.create({ data: { id, locationId, name: 'Standprüfung', type: 'frueh', startTime: '07:00', endTime: '15:00', color: '#0f766e', bgColor: '#ccfbf1', minStaff: 0 } })
}
for (const [id, name, locationId] of [[F1, 'Greta Imdienst', H1], [F2, 'Hakan Ungestempelt', H1], [F3, 'Ines Dienstfrei', H1], [F4, 'Jule Nebenan', H2]]) {
  await prisma.employee.create({
    data: { id, name, email: `${id}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId, customerId: A },
  })
}
// Im ersten Haus wird niemand fällig (siehe oben, „Die Tageszeit").
await prisma.kitaStandort.create({ data: { locationId: H1, customerId: A, nichtErschienenAn: false } })
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Stand Leitung', 'admin', { locationId: H1 })
await konto(MAIL.leitung2, 'Stand Leitung Nebenan', 'admin', { locationId: H2 })
const uF1 = await konto(MAIL.f1, 'Greta Imdienst', 'employee', { employeeId: F1, locationId: H1 })
const uF2 = await konto(MAIL.f2, 'Hakan Ungestempelt', 'employee', { employeeId: F2, locationId: H1 })
await konto(MAIL.f3, 'Ines Dienstfrei', 'employee', { employeeId: F3, locationId: H1 })

const okun = await login('okun@okun.de')
const leitung = await login(MAIL.leitung)
const leitung2 = await login(MAIL.leitung2)
const f1 = await login(MAIL.f1), f2 = await login(MAIL.f2), f3 = await login(MAIL.f3)
const schalte = aktiv => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv })
await schalte(true)

const liste = (sitzung, zusatz = '') => hole(sitzung, `/api/kita/gruppe${zusatz}`)
const stand = (sitzung, zusatz = '') => hole(sitzung, `/api/kita/gruppe/stand${zusatz}`)
const Q1 = `?unitId=${G1}`, Q2 = `?unitId=${G2}`, Q3 = `?unitId=${G3}`
/** Die Spur im Zugriffsprotokoll: alles, was diese Gruppen oder eines dieser Konten betrifft. */
const spur = (mehr = {}) => prisma.kitaZugriff.count({ where: { OR: [{ unitId: { in: GRUPPEN } }, { userId: { in: [uLeitung.id, uF1.id, uF2.id] } }], ...mehr } })

let r, a
console.log('=== 0. Ausgangslage ===')
const uebersicht = await hole(leitung, '/api/kita/uebersicht')
const heute = uebersicht.body.tag, jetzt = uebersicht.body.jetzt
check('Die Edition ist an, der Server nennt den Tag und die Uhrzeit des Betriebs',
  /^\d{4}-\d{2}-\d{2}$/.test(heute ?? '') && /^\d{2}:\d{2}$/.test(jetzt ?? ''), `${heute} ${jetzt}`)
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung', await tageslaufAbwarten(prisma, A, heute))

const AB = tagPlus(heute, -400)
const kind = async (vorname, unitId, locationId = H1) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId, vorname, nachname: NACHNAME, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
// Anni und Bodo gehören zur Gruppe Igel, Cleo zur Gruppe Fuchs im selben Haus.
const anni = await kind('Anni', G1), bodo = await kind('Bodo', G1), cleo = await kind('Cleo', G2)
// Greta: Dienst in der Gruppe Igel und eingestempelt. Hakan: Dienst, aber nicht eingestempelt. Ines: kein Dienst.
await prisma.scheduleEntry.create({ data: { employeeId: F1, shiftId: SCHICHT, date: heute, locationId: H1, gruppe: G1, ...dienstUmJetzt(jetzt) } })
await prisma.timeLog.create({ data: { employeeId: F1, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })
await prisma.scheduleEntry.create({ data: { employeeId: F2, shiftId: SCHICHT, date: heute, locationId: H1, gruppe: G1, ...dienstUmJetzt(jetzt) } })

// ══ 1. Der Stand kommt mit der Liste ════════════════════════════════════════
console.log('\n=== 1. Der Stand kommt mit der Liste — und die Abfrage nennt denselben ===')
r = await liste(leitung, Q1)
const s0 = r.body.stand
check('Die Liste der Leitung trägt einen Stand: 32 Zeichen, Ziffern und a bis f',
  r.status === 200 && /^[0-9a-f]{32}$/.test(s0 ?? ''), `HTTP ${r.status} ${s0}`)
check('In der Liste stehen Anni und Bodo — und nicht Cleo aus der Gruppe nebenan',
  JSON.stringify(r.body).includes(anni) && JSON.stringify(r.body).includes(bodo) && !JSON.stringify(r.body).includes(cleo))
a = await stand(leitung, Q1)
check('Die Abfrage antwortet (200) und nennt denselben Stand wie die Liste', a.status === 200 && a.body.stand === s0, zeig(a))
check('In ihrer Antwort steht der Stand und sonst nichts — kein Kind, keine Zahl, keine Uhrzeit', felder(a.body) === 'stand', felder(a.body))
{
  const dreimal = [await stand(leitung, Q1), await stand(leitung, Q1), await stand(leitung, Q1)].map(x => x.body.stand)
  check('Dreimal gefragt: dreimal derselbe Stand', dreimal.every(s => s === s0), dreimal.join(' '))
}
check('Die Liste noch einmal geladen: derselbe Stand', (await liste(leitung, Q1)).body.stand === s0)
a = await stand(leitung, Q2)
check('Die Gruppe nebenan hat ihren eigenen Stand', a.status === 200 && /^[0-9a-f]{32}$/.test(a.body.stand ?? '') && a.body.stand !== s0, zeig(a))

// ══ 2. Was den Stand ändert ═════════════════════════════════════════════════
console.log('\n=== 2. Was den Stand ändert — und was nicht ===')
/** Der Stand vor und nach einem Eingriff — und der, den die Liste danach selbst nennt. */
async function ueber(eingriff, frage = Q1) {
  const vor = (await stand(leitung, frage)).body.stand
  const ergebnis = await eingriff()
  const nach = (await stand(leitung, frage)).body.stand
  const inListe = (await liste(leitung, frage)).body.stand
  return {
    ergebnis, vor, nach, inListe,
    anders: /^[0-9a-f]{32}$/.test(vor ?? '') && /^[0-9a-f]{32}$/.test(nach ?? '') && vor !== nach,
    gleich: /^[0-9a-f]{32}$/.test(vor ?? '') && vor === nach,
    wieListe: nach === inListe,
    text: `vorher ${vor} · nachher ${nach} · Liste ${inListe}`,
  }
}
{
  let u = await ueber(() => sende(leitung, '/api/kita/aufenthalt', 'POST', { kindId: anni, aktion: 'kommen' }))
  check('(Ausgangslage) Anni lässt sich als gekommen eintragen', [200, 201].includes(u.ergebnis.status), zeig(u.ergebnis))
  check('Anni kommt: Der Stand ist ein anderer', u.anders, u.text)
  check('… und es ist der, den die Liste jetzt selbst nennt', u.wieListe, u.text)

  u = await ueber(() => sende(leitung, '/api/kita/aufenthalt', 'POST', { kindId: cleo, aktion: 'kommen' }))
  check('(Ausgangslage) Cleo aus der Gruppe nebenan lässt sich als gekommen eintragen', [200, 201].includes(u.ergebnis.status), zeig(u.ergebnis))
  check('GEGENPROBE: Eine Buchung in der Gruppe nebenan ändert den Stand DIESER Gruppe nicht', u.gleich, u.text)
  u = await ueber(() => sende(leitung, '/api/kita/aufenthalt', 'POST', { kindId: cleo, aktion: 'gehen' }), Q2)
  check('… den der Gruppe nebenan aber schon', [200, 201].includes(u.ergebnis.status) && u.anders && u.wieListe, `${zeig(u.ergebnis)} · ${u.text}`)

  u = await ueber(() => prisma.kindHeimweg.create({
    data: { customerId: A, kindId: bodo, wochentag: wochentag(heute), um: '15:30', art: 'allein', eingetragenVon: uLeitung.id },
  }))
  check('Für Bodo wird ein Heimweg eingetragen („geht allein"): Der Stand ist ein anderer', u.anders && u.wieListe, u.text)
  u = await ueber(() => prisma.kindHeimweg.update({
    where: { kindId_wochentag: { kindId: bodo, wochentag: wochentag(heute) } }, data: { art: 'abholung' },
  }))
  check('„Geht allein" gilt nicht mehr (§356): Der Stand ist ein anderer', u.anders && u.wieListe, u.text)

  u = await ueber(() => sende(leitung, `/api/kita/kinder/${bodo}`, 'PATCH', { hinweis: 'Nussallergie' }))
  check('(Ausgangslage) Die Leitung trägt an Bodo einen Hinweis ein', u.ergebnis.status === 200, zeig(u.ergebnis))
  check('Ein Hinweis am Kind: Der Stand ist ein anderer', u.anders && u.wieListe, u.text)

  u = await ueber(() => sende(leitung, '/api/kita/abwesenheit', 'POST', { kindId: bodo, von: heute, bis: heute, grund: 'Fieber' }))
  check('(Ausgangslage) Bodo lässt sich für heute abmelden', u.ergebnis.status === 201, zeig(u.ergebnis))
  check('Eine Abmeldung: Der Stand ist ein anderer', u.anders && u.wieListe, u.text)

  u = await ueber(() => kind('Dora', G1))
  check('Ein neues Kind in der Gruppe: Der Stand ist ein anderer', u.anders && u.wieListe, u.text)

  u = await ueber(async () => null)
  check('GEGENPROBE: Ohne Eingriff bleibt er, wie er ist', u.gleich && u.wieListe, u.text)
}

// ══ 3. Die Abfrage hält nichts fest ═════════════════════════════════════════
console.log('\n=== 3. Die Abfrage hält nichts fest ===')
{
  const vorher = await spur()
  const spurenVorher = await prisma.auditLog.count({ where: { userId: uLeitung.id } })
  const fuenf = []
  for (let i = 0; i < 5; i++) fuenf.push((await stand(leitung, Q1)).status)
  check('Fünf Abfragen (alle 200): keine Zeile mehr im Zugriffsprotokoll',
    fuenf.every(s => s === 200) && await spur() === vorher, `${fuenf.join(',')} · ${await spur()} statt ${vorher}`)
  check('… und auch sonst keine Spur unter dem Konto der Leitung', await prisma.auditLog.count({ where: { userId: uLeitung.id } }) === spurenVorher)
  r = await liste(leitung, Q1)
  check('GEGENPROBE: Die Liste selbst steht mit jedem Abruf im Protokoll — eine Zeile mehr', r.status === 200 && await spur() === vorher + 1, `${await spur()} statt ${vorher + 1}`)
}

// ══ 4. Dieselbe Tür wie die Liste ═══════════════════════════════════════════
console.log('\n=== 4. Dieselbe Tür wie die Liste ===')
{
  /** Liste und Abfrage mit derselben Frage — abgewiesen mit demselben Status und demselben Rumpf? */
  const beide = async (frager, zusatz = '') => {
    const l = await frager('/api/kita/gruppe' + zusatz), s = await frager('/api/kita/gruppe/stand' + zusatz)
    return { l, s, gleich: l.status === s.status && JSON.stringify(l.body) === JSON.stringify(s.body), text: `Liste ${zeig(l)} · Abfrage ${zeig(s)}` }
  }
  const als = sitzung => pfad => hole(sitzung, pfad)

  let b = await beide(ohne, Q1)
  check('Ohne Anmeldung: 401 — wie die Liste', b.s.status === 401 && b.gleich, b.text)
  b = await beide(als(leitung))
  check('Die Leitung ohne Gruppe: 400 — wie die Liste', b.s.status === 400 && b.gleich, b.text)
  b = await beide(als(leitung2), Q1)
  check('Die Leitung eines anderen Hauses: 404 — wie die Liste', b.s.status === 404 && b.gleich, b.text)
  b = await beide(als(f3))
  check('Eine Fachkraft ohne Dienst: 403 mit dem Grund „kein_dienst" — wie die Liste',
    b.s.status === 403 && b.s.body.grund === 'kein_dienst' && b.gleich, b.text)

  b = await beide(als(f2))
  check('Dienst, aber nicht eingestempelt: 403 „nicht_eingestempelt", Notausgang möglich — wie die Liste',
    b.s.status === 403 && b.s.body.grund === 'nicht_eingestempelt' && b.s.body.notausgangMoeglich === true && b.gleich, b.text)
  const notVorher = await spur({ art: 'notausgang' })
  a = await stand(f2, '?notausgang=1')
  check('Mit dem Notausgang gefragt: Die Abfrage antwortet (200) …', a.status === 200 && /^[0-9a-f]{32}$/.test(a.body.stand ?? ''), zeig(a))
  check('… und „gebraucht" ist er damit nicht: kein Eintrag „Notausgang" im Protokoll', await spur({ art: 'notausgang' }) === notVorher)
  r = await liste(f2, '?notausgang=1')
  check('Die Liste über den Notausgang nennt denselben Stand', r.status === 200 && r.body.weg === 'notausgang' && r.body.stand === a.body.stand, `HTTP ${r.status} ${r.body.weg} ${r.body.stand}`)
  check('GEGENPROBE: DAS steht als „Notausgang" im Protokoll', await spur({ art: 'notausgang' }) === notVorher + 1)

  r = await liste(f1)
  a = await stand(f1)
  check('Eingestempelt im Dienst: Die Abfrage nennt den Stand der eigenen Liste',
    r.status === 200 && r.body.weg === 'dienst' && r.body.gruppe?.id === G1 && a.status === 200 && a.body.stand === r.body.stand, `Liste HTTP ${r.status} ${r.body.stand} · Abfrage ${zeig(a)}`)
  a = await stand(f1, Q2)
  check('Eine mitgeschickte fremde Gruppe zählt für die Fachkraft nicht: Es bleibt der Stand IHRER Gruppe', a.status === 200 && a.body.stand === r.body.stand, zeig(a))

  await prisma.timeLog.deleteMany({ where: { employeeId: F1, date: heute } })
  b = await beide(als(f1))
  check('Ausgestempelt: Die Abfrage wird abgewiesen wie die Liste (403 „nicht_eingestempelt") — daran merkt ein offener Bildschirm, dass er sich schließen muss',
    b.s.status === 403 && b.s.body.grund === 'nicht_eingestempelt' && b.gleich, b.text)
}

// ══ 5. Am Gruppengerät ══════════════════════════════════════════════════════
console.log('\n=== 5. Am Gruppengerät: fragen ja, verlängern nie ===')
{
  r = await sende(leitung, '/api/kita/geraete', 'POST', { unitId: G1, bezeichnung: `${MARKE} Stand` })
  const k = r.status === 201 ? await tablet('/api/geraet/koppeln', { methode: 'POST', daten: { code: r.body.code } }) : null
  const keks = k ? keksAus(k.gesetzt, KEKS) : null
  check('(Ausgangslage) Die Leitung legt ein Gerät für die Gruppe Igel an, und es lässt sich koppeln', r.status === 201 && !!keks, zeig(r))
  const geraetId = r.body.geraet?.id
  const zeile = () => prisma.kitaGeraet.findUnique({ where: { id: geraetId } })
  const amGeraet = () => prisma.kitaZugriff.count({ where: { geraetId } })

  a = await tablet('/api/kita/gruppe/stand', { kekse: [keks] })
  r = await tablet('/api/kita/gruppe', { kekse: [keks] })
  check('Gesperrt: Die Abfrage bekommt 423 — wie die Liste', a.status === 423 && r.status === 423 && JSON.stringify(a.body) === JSON.stringify(r.body), `Abfrage ${zeig(a)} · Liste ${zeig(r)}`)

  r = await sende(f1, '/api/kita/pin', 'PUT', { pin: PIN1 })
  const e = await tablet('/api/geraet/entsperren', { kekse: [keks], methode: 'POST', daten: { employeeId: F1, pin: PIN1 } })
  const marke = keksAus(e.gesetzt, OFFEN)
  check('(Ausgangslage) Greta legt ihre PIN fest und entsperrt das Gerät', r.status === 200 && e.status === 200 && !!marke, `${zeig(r)} · ${zeig(e)}`)
  const offen = { kekse: [keks, marke] }
  const bisIn = ms => prisma.kitaGeraet.update({ where: { id: geraetId }, data: { entsperrtBis: new Date(Date.now() + ms) } })
  const rest = async () => (await zeile()).entsperrtBis.getTime() - Date.now()

  r = await tablet('/api/kita/gruppe', offen)
  const sGeraet = r.body.stand
  check('Entsperrt: Die Liste des Geräts trägt einen Stand', r.status === 200 && r.body.weg === 'geraet' && /^[0-9a-f]{32}$/.test(sGeraet ?? ''), `HTTP ${r.status} ${r.body.weg} ${sGeraet}`)
  const vorher = await amGeraet()
  a = await tablet('/api/kita/gruppe/stand', { ...offen, kopf: 'still' })
  check('Die Abfrage am Gerät (200) nennt denselben — und sonst nichts', a.status === 200 && a.body.stand === sGeraet && felder(a.body) === 'stand', zeig(a))
  a = await tablet(`/api/kita/gruppe/stand${Q2}`, { ...offen, kopf: 'still' })
  check('Eine mitgeschickte fremde Gruppe zählt am Gerät nicht: Es bleibt der Stand SEINER Gruppe', a.status === 200 && a.body.stand === sGeraet, zeig(a))

  await bisIn(60_000)
  a = await tablet('/api/kita/gruppe/stand', { ...offen, kopf: 'still' })
  check('Still gefragt verlängert die Abfrage nichts: Es bleibt bei der einen Minute', a.status === 200 && await rest() < 61_000, `HTTP ${a.status} · ${await rest()} ms`)
  await bisIn(60_000)
  const zuletzt = (await zeile()).zuletztAm?.toISOString() ?? null
  a = await tablet('/api/kita/gruppe/stand', offen)
  check('NICHT still gefragt — wie eine Seite, die das Kennzeichen vergessen hat — verlängert sie auch nichts: Der Weg selbst ist still',
    a.status === 200 && a.body.stand === sGeraet && await rest() < 61_000, `HTTP ${a.status} · ${await rest()} ms`)
  check('… und die Zeile des Geräts sagt nicht, es sei eben benutzt worden', ((await zeile()).zuletztAm?.toISOString() ?? null) === zuletzt)
  check('Im Zugriffsprotokoll steht zu den vier Abfragen am Gerät nichts', await amGeraet() === vorher, `${await amGeraet()} statt ${vorher}`)
  r = await tablet('/api/kita/gruppe', offen)
  check('GEGENPROBE: Die Liste, von einem Menschen geholt, stellt wieder auf fünf Minuten — und steht im Protokoll',
    r.status === 200 && await rest() > 4 * 60_000 && await amGeraet() === vorher + 1, `HTTP ${r.status} · ${await rest()} ms · ${await amGeraet()} statt ${vorher + 1}`)

  a = await tablet('/api/kita/gruppe/stand', { ...offen, kopf: null })
  check('Ohne den Kopf der Geräteseite zählen die Kekse des Geräts nichts: 401', a.status === 401, zeig(a))

  await bisIn(-1000)
  a = await tablet('/api/kita/gruppe/stand', { ...offen, kopf: 'still' })
  check('Seit einer Sekunde abgelaufen: Die Abfrage bekommt 423 — und macht das Gerät nicht wieder auf',
    a.status === 423 && (await zeile()).entsperrtBis.getTime() < Date.now(), zeig(a))
}

// ══ 6. Über die Minute hinweg ═══════════════════════════════════════════════
console.log('\n=== 6. Über die Minute hinweg: Die Uhrzeit gehört nicht zum Stand — wer fällig wird, schon ===')
{
  const bisZurMinute = () => 60_000 - (Date.now() % 60_000)
  const pause = ms => new Promise(fertig => setTimeout(fertig, ms))
  // Nicht zu knapp vor dem Umspringen anfangen: Sonst läge es zwischen dem Lesen der Uhrzeit und dem „Vorher".
  if (bisZurMinute() < 8000) await pause(bisZurMinute() + 1500)

  r = await liste(leitung, Q1)
  const vorher = r.body.stand, um = r.body.jetzt
  // Das Haus nebenan: in Betrieb (jemand steht im Dienstplan), die Regel an — und fällig wird man dort in der NÄCHSTEN Minute.
  const naechste = uhr(min(um) + 1)
  await prisma.kitaStandort.create({ data: { locationId: H2, customerId: A, nichtErschienenAn: true, nichtErschienenUhr: naechste } })
  await prisma.scheduleEntry.create({ data: { employeeId: F4, shiftId: SCHICHT2, date: heute, locationId: H2, gruppe: G3, ...dienstUmJetzt(um) } })
  const fritz = await kind('Fritz', G3, H2)
  r = await liste(leitung2, Q3)
  const vorherNebenan = (await stand(leitung2, Q3)).body.stand
  check('(Ausgangslage) Im Haus nebenan wird Fritz erwartet — fällig ist er noch nicht',
    r.status === 200 && r.body.kinder?.length === 1 && r.body.kinder[0].id === fritz && r.body.kinder[0].nichtErschienen === null
    && r.body.zahlen?.nichtErschienen === 0 && r.body.stand === vorherNebenan && /^[0-9a-f]{32}$/.test(vorherNebenan ?? ''), zeig(r))

  // Bis die Uhr eine andere Minute zeigt — die Prüfung läuft auf dem Rechner des Servers.
  await pause(bisZurMinute() + 1500)

  // Zuerst die Abfrage, für sich: Sie muss es merken, ohne dass eine Liste geholt wurde.
  const nachherNebenan = (await stand(leitung2, Q3)).body.stand
  const danach = await liste(leitung, Q1)
  check('(Ausgangslage) Zwischen zwei Abrufen der Liste ist die Minute umgesprungen', /^\d{2}:\d{2}$/.test(um ?? '') && danach.status === 200 && danach.body.jetzt === naechste, `${um} → ${danach.body.jetzt}`)
  check('Wo niemand fällig wird, ist der Stand derselbe geblieben — in der Liste und in der Abfrage',
    /^[0-9a-f]{32}$/.test(vorher ?? '') && danach.body.stand === vorher && (await stand(leitung, Q1)).body.stand === vorher, `${vorher} → ${danach.body.stand}`)
  check('Im Haus nebenan ist der Stand ein anderer — eingetragen hat dort niemand etwas',
    /^[0-9a-f]{32}$/.test(nachherNebenan ?? '') && nachherNebenan !== vorherNebenan, `${vorherNebenan} → ${nachherNebenan}`)
  r = await liste(leitung2, Q3)
  check('… denn Fritz ist jetzt fällig: „nicht erschienen" seit dieser Minute — und die Liste nennt den Stand der Abfrage',
    r.status === 200 && r.body.kinder?.[0]?.nichtErschienen?.seit === naechste && r.body.zahlen?.nichtErschienen === 1 && r.body.stand === nachherNebenan, zeig(r))
}

// ══ 7. Ohne Edition ═════════════════════════════════════════════════════════
console.log('\n=== 7. Ohne Edition ===')
await schalte(false)
r = await liste(leitung, Q1)
a = await stand(leitung, Q1)
check('Ist die Edition aus, ist auch die Abfrage zu — mit derselben Absage wie die Liste',
  a.status === r.status && a.status >= 400 && JSON.stringify(a.body) === JSON.stringify(r.body), `Abfrage ${zeig(a)} · Liste ${zeig(r)}`)

// ══ 8. Ende ═════════════════════════════════════════════════════════════════
console.log('\n=== 8. Aufräumen ===')
await endzustand()
check('Von der Prüfung ist nichts übrig: kein Haus, kein Kind, kein Gerät, keine Zeile im Zugriffsprotokoll',
  await prisma.location.count({ where: { id: { in: [H1, H2] } } }) === 0
  && await prisma.kind.count({ where: { customerId: A, nachname: NACHNAME } }) === 0
  && await prisma.kitaGeraet.count({ where: { bezeichnung: { startsWith: MARKE } } }) === 0
  && await prisma.kitaPin.count({ where: { employeeId: { in: KRAEFTE } } }) === 0
  && await prisma.kitaZugriff.count({ where: { unitId: { in: GRUPPEN } } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
