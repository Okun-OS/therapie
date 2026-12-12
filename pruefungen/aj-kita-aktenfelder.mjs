/**
 * §328 Nachweis: die Kita-Edition, Stufe 6 — die freien Felder des Trägers in
 * der Kinderakte.
 *
 * WAS HIER BEWIESEN WIRD
 *
 *   WER FELDER ANLEGT, UND WAS DAS PROGRAMM DAZU VERLANGT
 *   • Nur die uneingeschränkte Träger-Ebene. Nicht die Leitung eines Hauses,
 *     nicht eine Bereichsleitung, keine Fachkraft, keine Eltern.
 *   • Zu jedem Feld: Name (je Träger einmal), Art, wer es sieht. Klingt es
 *     nach Gesundheit, Religion oder Herkunft und ist nicht als besondere
 *     Angabe angelegt, fragt die Schnittstelle nach (409) — und legt es auf
 *     ausdrücklichen Wunsch trotzdem so an.
 *   • Eine besondere Angabe braucht eine Grundlage: die Einwilligung — oder
 *     ein Gesetz, dann mit der Vorschrift.
 *
 *   AUSFÜLLEN
 *   • Die Leitung, für die Kinder ihres Hauses. Verschlüsselt gespeichert; im
 *     Protokoll steht, WELCHE Felder, nicht welche Werte.
 *   • Eine besondere Angabe, die auf der Einwilligung beruht, wird ohne deren
 *     Tag nicht gespeichert — und dann auch NICHTS anderes aus der Anfrage.
 *   • Nach dem Ende der Betreuung werden keine Angaben mehr geführt.
 *
 *   WAS DIE GRUPPE SIEHT
 *   • Im Dienst, beim Kind, zusammen mit den Kontakten: nur Felder, die der
 *     Träger für die Gruppe freigegeben hat, nur Name und Eintrag — nicht die
 *     Grundlage, nicht der Tag der Einwilligung. In der Gruppenliste selbst
 *     steht kein Eintrag.
 *
 *   ÄNDERN UND STREICHEN
 *   • Art und Grundlage stehen fest, sobald etwas eingetragen ist; eine
 *     Möglichkeit, die bei einem Kind eingetragen ist, lässt sich nicht
 *     streichen. Mit dem Feld gehen seine Einträge — erst nach ausdrücklicher
 *     Bestätigung, mit der Zahl.
 *
 *   WAS GEHT, WENN ES ZEIT IST
 *   • Die Einträge gehen mit dem Ende der Betreuung (der tägliche Lauf), mit
 *     einem irrtümlich angelegten Kind — und nur die.
 *
 *   DIE AUSKUNFT
 *   • Die weiteren Angaben stehen darin, unter dem Namen des Feldes, mit der
 *     Grundlage — in Worten.
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand: zwei eigene Häuser, eigene Kinder, eigene
 *    Zugänge; die Felder dieser Prüfung tragen „(aj)" im Namen. Endzustand:
 *    Edition aus, nichts davon da.
 * 2. Nichts zählen, was gedeckelt sein kann: genaue Zahlen, genaue Listen.
 * 3. Jede Fähigkeit hat ihre Gegenprobe.
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { BASIS, pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const C = 'seed-kunde-kita'
const H1 = 'aj-pruef-haus-eins', H2 = 'aj-pruef-haus-zwei'
const HAEUSER = [H1, H2]
const G1 = 'aj-pruef-gruppe-eins', G2 = 'aj-pruef-gruppe-zwei', GX = 'aj-pruef-gruppe-haus-zwei'
const GRUPPEN = [G1, G2, GX]
const F1 = 'aj-pruef-kraft-eins', F2 = 'aj-pruef-kraft-zwei'
const SCHICHT = 'aj-pruef-schicht'
const BEREICH = 'aj-pruef-bereich'
const MAIL = {
  leitung: 'aj-leitung@pruefung.test', f1: 'aj-f1@pruefung.test', f2: 'aj-f2@pruefung.test', eltern: 'aj-eltern@pruefung.test',
  bereich: 'aj-bereich@pruefung.test', fremd: 'aj-fremder-traeger@pruefung.test',
}
/** Alle Felder dieser Prüfung tragen diese Marke im Namen — daran räumt sie auf. */
const MARKE = '(aj)'

const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => {
  const x = ((m % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const kanon = o => JSON.stringify(o, (_, w) => (w && typeof w === 'object' && !Array.isArray(w)
  ? Object.fromEntries(Object.keys(w).sort().map(k => [k, w[k]])) : w))

async function wegraeumen() {
  const felder = (await prisma.kitaAktenfeld.findMany({ where: { name: { contains: MARKE } }, select: { id: true } })).map(f => f.id)
  await prisma.kindAktenwert.deleteMany({ where: { feldId: { in: felder } } })
  await prisma.kitaAktenfeld.deleteMany({ where: { id: { in: felder } } })
  const ids = (await prisma.kind.findMany({ where: { locationId: { in: HAEUSER } }, select: { id: true } })).map(k => k.id)
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kindAktenwert', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: GRUPPEN } } })
  await prisma.timeLog.deleteMany({ where: { employeeId: { in: [F1, F2] } } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: { in: [F1, F2] } } })
  await prisma.shift.deleteMany({ where: { id: SCHICHT } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: GRUPPEN } } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { entityType: 'KitaAktenfeld', details: { path: ['name'], string_contains: MARKE } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: { in: [F1, F2] } } })
  await prisma.location.deleteMany({ where: { id: { in: HAEUSER } } })
  await prisma.bereich.deleteMany({ where: { id: BEREICH } })
}
/*
 * Der Vermerk „der tägliche Lauf war heute da" bleibt, wie er ist — siehe `tageslaufAbwarten` in
 * `helfer.mjs`: Ein Endzustand, der dem Nachfolger eine Falle stellt, ist keiner.
 */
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
for (const [id, name] of [[H1, 'Felderhaus Eins (Prüfung)'], [H2, 'Felderhaus Zwei (Prüfung)']]) {
  await prisma.location.create({ data: { id, customerId: A, name, address: 'Prüfweg 13', city: 'Berlin', state: 'BE', adminId: 'aj-pruefung' } })
}
const gruppe = (id, locationId, name, sortOrder) => prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder } })
await gruppe(G1, H1, 'Feldergruppe Eins', 1); await gruppe(G2, H1, 'Feldergruppe Zwei', 2); await gruppe(GX, H2, 'Feldergruppe Haus Zwei', 1)
for (const [id, name] of [[F1, 'Felder Fachkraft Eins'], [F2, 'Felder Fachkraft Zwei']]) {
  await prisma.employee.create({ data: { id, name, email: `${id}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A } })
}
await prisma.bereich.create({ data: { id: BEREICH, customerId: A, name: 'Prüfbereich der Felderprüfung' } })
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Felder Leitung Haus Eins', 'admin', { locationId: H1 })
await konto(MAIL.f1, 'Felder Fachkraft Eins', 'employee', { employeeId: F1, locationId: H1 })
await konto(MAIL.f2, 'Felder Fachkraft Zwei', 'employee', { employeeId: F2, locationId: H1 })
await konto(MAIL.eltern, 'Felder Eltern', 'sorgeberechtigt')
// Träger-Ebene, aber auf einen Bereich eingeschränkt — und eine uneingeschränkte bei einem ANDEREN Träger.
await konto(MAIL.bereich, 'Felder Bereichsleitung', 'company', { bereichIds: [BEREICH] })
await konto(MAIL.fremd, 'Felder Fremder Träger', 'company', { customerId: C })
await prisma.shift.create({ data: { id: SCHICHT, locationId: H1, name: 'Felderprüfung', type: 'frueh', startTime: '07:00', endTime: '15:00', color: '#0f766e', bgColor: '#ccfbf1', minStaff: 0 } })

const okun = await login('okun@okun.de')
const traeger = await login('gf@kita-regenbogen.de')
const uTraeger = await prisma.user.findUnique({ where: { email: 'gf@kita-regenbogen.de' }, select: { id: true } })
const schalte = (customerId, aktiv) => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId, aktiv })
for (const kunde of [A, C]) await schalte(kunde, true)
const leitung = await login(MAIL.leitung)
const f1 = await login(MAIL.f1)
const f2 = await login(MAIL.f2)
const eltern = await login(MAIL.eltern)
const bereich = await login(MAIL.bereich)
const fremd = await login(MAIL.fremd)
let r

console.log('=== 0. Ausgangslage ===')
const uebersicht = await hole(traeger, '/api/kita/uebersicht')
const heute = uebersicht.body.tag, jetzt = uebersicht.body.jetzt
check('Die Edition ist an, der Server nennt Tag und Uhrzeit des Betriebs',
  /^\d{4}-\d{2}-\d{2}$/.test(heute ?? '') && /^\d{2}:\d{2}$/.test(jetzt ?? ''), `${heute} ${jetzt}`)
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in die Einrichtung dieser Prüfung',
  await tageslaufAbwarten(prisma, A, heute))

const AB = tagPlus(heute, -200)
const kind = async (vorname, nachname, locationId, unitId, mehr = {}) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId, vorname, nachname, betreuungVon: AB, betreuungBis: mehr.bis ?? null } })
  if (unitId) await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
const anton = await kind('Anton', 'Feldmann', H1, G1), berta = await kind('Berta', 'Feldmann', H1, G1)
const cem = await kind('Cem', 'Zweitgruppe', H1, G2), gerd = await kind('Gerd', 'Gegangen', H1, G1)
const xaver = await kind('Xaver', 'Fremdhaus', H2, GX)
// Die Fachkraft eins: heute im Dienst in Gruppe eins, eingestempelt. Die zweite hat keinen Dienst.
const j = min(jetzt)
await prisma.scheduleEntry.create({ data: { employeeId: F1, shiftId: SCHICHT, date: heute, locationId: H1, gruppe: G1, startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120) } })
await prisma.timeLog.create({ data: { employeeId: F1, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })

const felder = cookie => hole(cookie, '/api/kita/aktenfelder')
const lege = (cookie, daten) => sende(cookie, '/api/kita/aktenfelder', 'POST', daten)
const aendere = (cookie, id, daten) => sende(cookie, `/api/kita/aktenfelder/${id}`, 'PATCH', daten)
const streiche = (cookie, id, daten) => sende(cookie, `/api/kita/aktenfelder/${id}`, 'DELETE', daten ?? {})
const trage = (cookie, kindId, angaben) => sende(cookie, `/api/kita/kinder/${kindId}/angaben`, 'PUT', { angaben })
const akte = (cookie, id) => hole(cookie, `/api/kita/kinder/${id}`)
const eigene = antwort => (antwort.body.felder ?? []).filter(f => f.name.includes(MARKE))
const zahlFelder = () => prisma.kitaAktenfeld.count({ where: { customerId: A, name: { contains: MARKE } } })

// ══ 1. Felder anlegen ══════════════════════════════════════════════════════
console.log('\n=== 1. Felder anlegen — wer, und was das Programm dazu verlangt ===')
r = await felder(traeger)
const VORHER = r.body.felder?.length ?? -1
check('Die Träger-Ebene sieht die Liste und darf ändern; die Grenze sind fünfundzwanzig Felder',
  r.status === 200 && r.body.darfAendern === true && r.body.hoechstens === 25 && eigene(r).length === 0, `HTTP ${r.status}, ${VORHER} Felder vorhanden`)
const SCHWIMMEN = { name: `Schwimmerlaubnis ${MARKE}`, art: 'ja_nein', sichtbarFuer: 'gruppe' }
check('Ohne Anmeldung: 401',
  (await fetch(`${BASIS}/api/kita/aktenfelder`)).status === 401
    && (await fetch(`${BASIS}/api/kita/aktenfelder`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(SCHWIMMEN) })).status === 401)
check('Die Leitung eines Hauses, eine Fachkraft und Eltern legen kein Feld an (403)',
  (await lege(leitung, SCHWIMMEN)).status === 403 && (await lege(f1, SCHWIMMEN)).status === 403 && (await lege(eltern, SCHWIMMEN)).status === 403)
r = await lege(bereich, SCHWIMMEN)
check('Eine Bereichsleitung auch nicht — Felder gelten für ALLE Häuser (403, NUR_TRAEGER)', r.status === 403 && r.body.code === 'NUR_TRAEGER', `HTTP ${r.status} ${r.body.code}`)
check('… und nach diesen fünf Versuchen gibt es kein Feld', await zahlFelder() === 0)

r = await lege(traeger, SCHWIMMEN)
const fSchwimmen = r.body.id
let zeile = await prisma.kitaAktenfeld.findUnique({ where: { id: fSchwimmen ?? '-' } })
check('Die Träger-Ebene legt ein Feld an: Name, Art, wer es sieht — und es gehört diesem Träger',
  r.status === 201 && zeile?.customerId === A && zeile.name === SCHWIMMEN.name && zeile.art === 'ja_nein' && zeile.sichtbarFuer === 'gruppe'
    && zeile.besonders === false && zeile.grundlage === null && zeile.angelegtVon === uTraeger.id, `HTTP ${r.status}`)
let protokoll = await prisma.auditLog.findFirst({ where: { entityType: 'KitaAktenfeld', entityId: fSchwimmen ?? '-', action: 'create' } })
check('Im Protokoll steht, welches Feld angelegt wurde und wer es sieht',
  protokoll?.details?.name === SCHWIMMEN.name && protokoll.details.sichtbarFuer === 'gruppe' && protokoll.details.besonders === false
    && protokoll.userId === uTraeger.id, JSON.stringify(protokoll?.details ?? {}))

// Was verlangt wird.
const abgewiesen = [
  ['ohne Namen', { ...SCHWIMMEN, name: '  ' }],
  ['mit einem Namen aus einem Zeichen', { ...SCHWIMMEN, name: 'X' }],
  ['mit einem Namen aus 61 Zeichen', { ...SCHWIMMEN, name: 'x'.repeat(61) }],
  ['mit demselben Namen, anders geschrieben', { ...SCHWIMMEN, name: `  schwimmerlaubnis   ${MARKE} ` }],
  ['mit einer Art, die es nicht gibt', { name: `Zahl ${MARKE}`, art: 'zahl', sichtbarFuer: 'leitung' }],
  ['ohne Angabe, wer es sieht', { name: `Ohne ${MARKE}`, art: 'text' }],
  ['mit „alle" als Sichtbarkeit', { name: `Alle ${MARKE}`, art: 'text', sichtbarFuer: 'alle' }],
  ['als Auswahl mit einer einzigen Möglichkeit', { name: `Eine ${MARKE}`, art: 'auswahl', sichtbarFuer: 'leitung', auswahl: ['nur eine'] }],
  ['als Auswahl mit einer doppelten Möglichkeit', { name: `Doppelt ${MARKE}`, art: 'auswahl', sichtbarFuer: 'leitung', auswahl: ['ja', 'Ja'] }],
  ['als Auswahl mit dreizehn Möglichkeiten', { name: `Viele ${MARKE}`, art: 'auswahl', sichtbarFuer: 'leitung', auswahl: Array.from({ length: 13 }, (_, i) => `M${i}`) }],
]
const stati = []
for (const [, daten] of abgewiesen) stati.push((await lege(traeger, daten)).status)
check(`Abgewiesen mit 400: ${abgewiesen.map(a => a[0]).join(' · ')}`,
  stati.every(s => s === 400), stati.join())
check('… und nichts davon ist angelegt', await zahlFelder() === 1)

r = await lege(traeger, { name: `Krankenkasse ${MARKE}`, art: 'text', sichtbarFuer: 'leitung' })
const fKasse = r.body.id
check('„Krankenkasse" wird OHNE Rückfrage angelegt — sie ist keine Angabe zur Gesundheit', r.status === 201, `HTTP ${r.status} ${r.body.error ?? ''}`)
r = await lege(traeger, { name: `Abholung ${MARKE}`, art: 'auswahl', sichtbarFuer: 'gruppe', auswahl: [' zu Fuß ', 'mit dem Bus', '', 'mit dem Rad'] })
const fAbholung = r.body.id
zeile = await prisma.kitaAktenfeld.findUnique({ where: { id: fAbholung ?? '-' } })
check('Ein Auswahlfeld: Die Möglichkeiten stehen geglättet da, leere fallen weg',
  r.status === 201 && kanon(zeile?.auswahl) === kanon(['zu Fuß', 'mit dem Bus', 'mit dem Rad']), JSON.stringify(zeile?.auswahl))

// Besondere Angaben.
const ALLERGIEN = { name: `Allergien ${MARKE}`, art: 'text', sichtbarFuer: 'gruppe' }
r = await lege(traeger, ALLERGIEN)
check('Ein Feld, das nach Gesundheit klingt und nicht als besonders angelegt wird: 409 mit der Rückfrage — nicht angelegt',
  r.status === 409 && r.body.grund === 'besonders_fragen' && /klingt nach einer Angabe zur Gesundheit/.test(r.body.error ?? '')
    && await zahlFelder() === 3, `HTTP ${r.status} ${r.body.grund}`)
// Im Deutschen steht das Wort, um das es geht, HINTEN — und groß geschrieben wird auch.
r = await lege(traeger, { name: `Lebensmittelallergien ${MARKE}`, art: 'text', sichtbarFuer: 'leitung' })
check('… auch wenn das Wort hinten steht („Lebensmittelallergien") oder groß geschrieben ist („SCHUTZIMPFUNG")',
  r.status === 409 && r.body.grund === 'besonders_fragen'
    && (await lege(traeger, { name: `SCHUTZIMPFUNG ${MARKE}`, art: 'datum', sichtbarFuer: 'leitung' })).status === 409 && await zahlFelder() === 3,
  `HTTP ${r.status} ${r.body.grund}`)
check('Als besondere Angabe OHNE Grundlage: 400 — und mit „berechtigtem Interesse" auch',
  (await lege(traeger, { ...ALLERGIEN, besonders: true })).status === 400
    && (await lege(traeger, { ...ALLERGIEN, besonders: true, grundlage: 'interesse' })).status === 400 && await zahlFelder() === 3)
r = await lege(traeger, { ...ALLERGIEN, besonders: true, grundlage: 'einwilligung' })
const fAllergien = r.body.id
zeile = await prisma.kitaAktenfeld.findUnique({ where: { id: fAllergien ?? '-' } })
check('Mit der Einwilligung als Grundlage wird es angelegt — ohne Rückfrage, ohne Vorschrift',
  r.status === 201 && zeile?.besonders === true && zeile.grundlage === 'einwilligung' && zeile.vorschrift === null)
const MASERN = { name: `Masernschutz nachgewiesen ${MARKE}`, art: 'ja_nein', sichtbarFuer: 'leitung', besonders: true, grundlage: 'gesetz' }
check('Auf einem Gesetz beruhend, aber ohne die Vorschrift: 400',
  (await lege(traeger, MASERN)).status === 400 && (await lege(traeger, { ...MASERN, vorschrift: '§ 20' })).status === 400)
r = await lege(traeger, { ...MASERN, vorschrift: ' § 20 Abs. 9  IfSG ', trotzdem: true })
const fMasern = r.body.id
zeile = await prisma.kitaAktenfeld.findUnique({ where: { id: fMasern ?? '-' } })
check('Mit der Vorschrift wird es angelegt — sie steht geglättet am Feld',
  r.status === 201 && zeile?.grundlage === 'gesetz' && zeile.vorschrift === '§ 20 Abs. 9 IfSG')
protokoll = await prisma.auditLog.findFirst({ where: { entityType: 'KitaAktenfeld', entityId: fMasern ?? '-', action: 'create' } })
check('GEGENPROBE: Wer „trotzdem" mitschickt, obwohl das Feld ALS besonders angelegt wird, hat keine Rückfrage übergangen — im Protokoll steht es nicht',
  protokoll?.details?.besonders === true && protokoll.details.grundlage === 'gesetz' && protokoll.details.rueckfrageUebergangen === undefined,
  JSON.stringify(protokoll?.details ?? {}))
r = await lege(traeger, { name: `Impfwoche im Haus ${MARKE}`, art: 'datum', sichtbarFuer: 'leitung', trotzdem: true })
const fTrotzdem = r.body.id
protokoll = await prisma.auditLog.findFirst({ where: { entityType: 'KitaAktenfeld', entityId: fTrotzdem ?? '-', action: 'create' } })
check('Auf ausdrücklichen Wunsch wird ein solches Feld auch ohne „besonders" angelegt — und im Protokoll steht, dass die Rückfrage übergangen wurde',
  r.status === 201 && protokoll?.details?.rueckfrageUebergangen === true && protokoll.details.besonders === false, JSON.stringify(protokoll?.details ?? {}))
check('GEGENPROBE: Bei einem Feld, zu dem nie gefragt wurde, steht das nicht im Protokoll',
  (await prisma.auditLog.findFirst({ where: { entityType: 'KitaAktenfeld', entityId: fKasse, action: 'create' } }))?.details?.rueckfrageUebergangen === undefined)

r = await felder(leitung)
check('Die Leitung eines Hauses sieht die Felder — in der Reihenfolge, in der sie angelegt wurden — und darf sie nicht ändern',
  r.status === 200 && r.body.darfAendern === false
    && eigene(r).map(f => f.id).join() === [fSchwimmen, fKasse, fAbholung, fAllergien, fMasern, fTrotzdem].join()
    && eigene(r).every(f => f.eintraege === 0), eigene(r).map(f => f.name).join(' | '))
check('Eine Fachkraft und Eltern sehen die Liste der Felder nicht (403)',
  (await felder(f1)).status === 403 && (await felder(eltern)).status === 403)
r = await felder(fremd)
check('Die Träger-Ebene eines ANDEREN Trägers sieht keines dieser Felder',
  r.status === 200 && r.body.darfAendern === true && eigene(r).length === 0, `${r.body.felder?.length} Felder`)

// ══ 2. Ausfüllen in der Akte ═══════════════════════════════════════════════
console.log('\n=== 2. Ausfüllen in der Akte ===')
r = await akte(leitung, anton)
// Fehlen die Angaben in der Antwort ganz, soll die Prüfung DURCHFALLEN, nicht umfallen: Die Gegenprobe „mit der
// Akte kommen keine Angaben" endete zuerst mit einem Absturz an dieser Stelle statt mit einem roten Check.
const angabenIn = antwort => (Array.isArray(antwort.body?.angaben) ? antwort.body.angaben : [])
check('In der Akte stehen alle Felder des Trägers — noch ohne Eintrag',
  r.status === 200 && angabenIn(r).filter(a => a.name.includes(MARKE)).map(a => a.id).join() === [fSchwimmen, fKasse, fAbholung, fAllergien, fMasern, fTrotzdem].join()
    && angabenIn(r).filter(a => a.name.includes(MARKE)).every(a => a.wert === null && a.einwilligungAm === null))
r = await trage(leitung, anton, [
  { feldId: fSchwimmen, wert: 'ja' }, { feldId: fKasse, wert: '  AOK Nordost ' }, { feldId: fAbholung, wert: 'mit dem Bus' },
])
let werte = await prisma.kindAktenwert.findMany({ where: { kindId: anton } })
check('Die Leitung trägt drei Angaben ein: drei Einträge, bei diesem Kind, von diesem Konto',
  r.status === 200 && r.body.geaendert === 3 && werte.length === 3 && werte.every(w => w.customerId === A && w.eingetragenVon === uLeitung.id && w.einwilligungAm === null),
  `HTTP ${r.status} ${r.body.error ?? ''}`)
check('Gespeichert sind sie VERSCHLÜSSELT — in der Datenbank steht weder „AOK" noch „Bus"',
  werte.every(w => w.wertVerschluesselt.startsWith('k1.')) && !JSON.stringify(werte).includes('AOK') && !JSON.stringify(werte).includes('Bus'))
r = await akte(leitung, anton)
const angabe = (antwort, feldId) => angabenIn(antwort).find(a => a.id === feldId) ?? {}
check('Die Akte zeigt sie — den Text geglättet',
  angabe(r, fSchwimmen).wert === 'ja' && angabe(r, fKasse).wert === 'AOK Nordost' && angabe(r, fAbholung).wert === 'mit dem Bus' && angabe(r, fAllergien).wert === null)
check('GEGENPROBE: In der Akte eines ANDEREN Kindes steht davon nichts',
  angabenIn(await akte(leitung, berta)).filter(a => a.name.includes(MARKE)).length === 6
    && angabenIn(await akte(leitung, berta)).every(a => a.wert === null && a.einwilligungAm === null))
protokoll = await prisma.auditLog.findFirst({ where: { entityType: 'Kind', entityId: anton, action: 'update' }, orderBy: { createdAt: 'desc' } })
check('Im Protokoll steht, WELCHE Felder geändert wurden — kein Wert',
  kanon([...(protokoll?.details?.angaben ?? [])].sort()) === kanon([SCHWIMMEN.name, `Krankenkasse ${MARKE}`, `Abholung ${MARKE}`].sort())
    && !JSON.stringify(protokoll.details).includes('AOK') && !JSON.stringify(protokoll.details).includes('Bus'), JSON.stringify(protokoll?.details ?? {}))
const standVorher = (await prisma.kindAktenwert.findFirst({ where: { kindId: anton, feldId: fKasse } })).updatedAt.getTime()
const protokolleVorher = await prisma.auditLog.count({ where: { entityType: 'Kind', entityId: anton } })
r = await trage(leitung, anton, [{ feldId: fSchwimmen, wert: 'ja' }, { feldId: fKasse, wert: 'AOK Nordost' }])
check('Dasselbe noch einmal gespeichert: nichts geändert — kein neuer Zeitpunkt am Eintrag, kein Eintrag im Protokoll',
  r.status === 200 && r.body.geaendert === 0
    && (await prisma.kindAktenwert.findFirst({ where: { kindId: anton, feldId: fKasse } })).updatedAt.getTime() === standVorher
    && await prisma.auditLog.count({ where: { entityType: 'Kind', entityId: anton } }) === protokolleVorher)

// Besondere Angaben: die Einwilligung.
r = await trage(leitung, anton, [{ feldId: fKasse, wert: 'Techniker' }, { feldId: fAllergien, wert: 'Nüsse' }])
check('Eine besondere Angabe ohne den Tag der Einwilligung: 400 — mit dem Feld und einem Satz, der sagt, was fehlt',
  r.status === 400 && r.body.grund === 'einwilligung_fehlt' && r.body.feldId === fAllergien && /Einwilligung der Sorgeberechtigten/.test(r.body.error ?? ''),
  `HTTP ${r.status} ${r.body.grund}`)
check('… und NICHTS aus der Anfrage ist gespeichert: Die Krankenkasse steht, wie sie war',
  angabe(await akte(leitung, anton), fKasse).wert === 'AOK Nordost' && await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 3)
check('Ein Tag in der Zukunft oder einer, der keiner ist: 400',
  (await trage(leitung, anton, [{ feldId: fAllergien, wert: 'Nüsse', einwilligungAm: tagPlus(heute, 1) }])).status === 400
    && (await trage(leitung, anton, [{ feldId: fAllergien, wert: 'Nüsse', einwilligungAm: 'gestern' }])).status === 400
    && await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 3)
const EINWILLIGUNG = tagPlus(heute, -30)
r = await trage(leitung, anton, [{ feldId: fAllergien, wert: 'Nüsse', einwilligungAm: EINWILLIGUNG }])
check('Mit dem Tag der Einwilligung wird sie gespeichert — und der Tag steht am Eintrag',
  r.status === 200 && (await prisma.kindAktenwert.findFirst({ where: { kindId: anton, feldId: fAllergien } }))?.einwilligungAm === EINWILLIGUNG
    && angabe(await akte(leitung, anton), fAllergien).einwilligungAm === EINWILLIGUNG)
r = await trage(leitung, anton, [{ feldId: fMasern, wert: true, einwilligungAm: EINWILLIGUNG }])
check('GEGENPROBE: Beruht die Angabe auf einem Gesetz, braucht es keinen Tag — und ein mitgeschickter wird nicht gespeichert',
  r.status === 200 && (await prisma.kindAktenwert.findFirst({ where: { kindId: anton, feldId: fMasern } }))?.einwilligungAm === null
    && angabe(await akte(leitung, anton), fMasern).wert === 'ja')

// Ungültige Werte.
const ungueltig = [
  ['„vielleicht" für ja/nein', [{ feldId: fSchwimmen, wert: 'vielleicht' }]],
  ['eine Möglichkeit, die es nicht gibt', [{ feldId: fAbholung, wert: 'mit dem Auto' }]],
  ['ein Datum, das keines ist', [{ feldId: fTrotzdem, wert: '2026-02-30' }]],
  ['ein Text mit 201 Zeichen', [{ feldId: fKasse, wert: 'x'.repeat(201) }]],
  ['ein Feld, das es nicht gibt', [{ feldId: 'gibt-es-nicht', wert: 'x' }]],
  ['dasselbe Feld zweimal', [{ feldId: fKasse, wert: 'A' }, { feldId: fKasse, wert: 'B' }]],
  ['eine Zahl statt eines Textes', [{ feldId: fKasse, wert: 42 }]],
]
const ustati = []
for (const [, daten] of ungueltig) ustati.push((await trage(leitung, anton, daten)).status)
check(`Abgewiesen mit 400: ${ungueltig.map(u => u[0]).join(' · ')}`, ustati.every(s => s === 400), ustati.join())
check('Ohne die Liste der Angaben: 400', (await sende(leitung, `/api/kita/kinder/${anton}/angaben`, 'PUT', {})).status === 400)
check('… und nach alldem steht bei Anton, was vorher stand: fünf Einträge, die Krankenkasse unverändert',
  await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 5 && angabe(await akte(leitung, anton), fKasse).wert === 'AOK Nordost')

// Wer ausfüllt.
const BEISPIEL = [{ feldId: fKasse, wert: 'Barmer' }]
check('Eine Fachkraft und Eltern füllen nichts aus (403)',
  (await trage(f1, anton, BEISPIEL)).status === 403 && (await trage(eltern, anton, BEISPIEL)).status === 403)
check('Die Leitung von Haus eins nicht für das Kind aus Haus zwei (404) — die Träger-Ebene schon',
  (await trage(leitung, xaver, BEISPIEL)).status === 404 && (await trage(traeger, xaver, BEISPIEL)).status === 200
    && await prisma.kindAktenwert.count({ where: { kindId: xaver } }) === 1)
check('Die Träger-Ebene eines anderen Trägers nicht (404) — und ein Feld eines anderen Trägers lässt sich nicht verwenden',
  (await trage(fremd, anton, BEISPIEL)).status === 404
    && await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 5)
// Ein eigenes Feld des fremden Trägers — bei Anton nicht verwendbar.
r = await lege(fremd, { name: `Fremdes Feld ${MARKE}`, art: 'text', sichtbarFuer: 'gruppe' })
const fFremd = r.body.id
r = await trage(leitung, anton, [{ feldId: fFremd, wert: 'eingeschleust' }])
check('Das Feld eines ANDEREN Trägers gibt es für diese Akte nicht (400, kein_feld) — und es steht auch nicht in ihr',
  r.status === 400 && r.body.grund === 'kein_feld' && angabenIn(await akte(leitung, anton)).length > 0 && !angabenIn(await akte(leitung, anton)).some(a => a.id === fFremd)
    && await prisma.kindAktenwert.count({ where: { feldId: fFremd } }) === 0, `HTTP ${r.status} ${r.body.grund}`)

// Leeren.
r = await trage(leitung, anton, [{ feldId: fAllergien, wert: '' }])
check('Ein geleerter Eintrag ist WEG — mit dem Tag der Einwilligung',
  r.status === 200 && r.body.geaendert === 1 && await prisma.kindAktenwert.count({ where: { kindId: anton, feldId: fAllergien } }) === 0
    && angabe(await akte(leitung, anton), fAllergien).einwilligungAm === null)
await trage(leitung, anton, [{ feldId: fAllergien, wert: 'Nüsse', einwilligungAm: tagPlus(heute, -10) }])
r = await trage(leitung, anton, [{ feldId: fAllergien, wert: 'Nüsse', einwilligungAm: EINWILLIGUNG }])
check('Wird nur der TAG der Einwilligung berichtigt, ist das eine Änderung — er steht danach am Eintrag',
  r.status === 200 && r.body.geaendert === 1
    && (await prisma.kindAktenwert.findFirst({ where: { kindId: anton, feldId: fAllergien } }))?.einwilligungAm === EINWILLIGUNG, `geändert: ${r.body.geaendert}`)

// Nach dem Ende der Betreuung.
await trage(leitung, gerd, [{ feldId: fKasse, wert: 'IKK' }, { feldId: fSchwimmen, wert: 'nein' }])
await prisma.kind.update({ where: { id: gerd }, data: { betreuungBis: tagPlus(heute, -1) } })
r = await trage(leitung, gerd, [{ feldId: fKasse, wert: 'DAK' }])
check('Nach dem Ende der Betreuung werden keine Angaben mehr geführt (409) — der Eintrag von vorher steht noch, bis der tägliche Lauf kommt',
  r.status === 409 && r.body.grund === 'betreuung_beendet' && angabe(await akte(leitung, gerd), fKasse).wert === 'IKK', `HTTP ${r.status} ${r.body.grund}`)
// Der LETZTE Tag gehört noch dazu: Wer heute geht, wird heute noch betreut.
await prisma.kind.update({ where: { id: cem }, data: { betreuungBis: heute } })
r = await trage(leitung, cem, [{ feldId: fKasse, wert: 'Knappschaft' }])
check('GEGENPROBE: Am letzten Tag der Betreuung geht es noch',
  r.status === 200 && r.body.geaendert === 1 && await prisma.kindAktenwert.count({ where: { kindId: cem } }) === 1, `HTTP ${r.status} ${r.body.grund ?? ''}`)
await trage(leitung, cem, [{ feldId: fKasse, wert: '' }])
await prisma.kind.update({ where: { id: cem }, data: { betreuungBis: null } })
r = await felder(traeger)
check('In der Liste der Felder steht, bei wie vielen Kindern etwas eingetragen ist',
  kanon(Object.fromEntries(eigene(r).map(f => [f.id, f.eintraege])))
    === kanon({ [fSchwimmen]: 2, [fKasse]: 3, [fAbholung]: 1, [fAllergien]: 1, [fMasern]: 1, [fTrotzdem]: 0 }),
  eigene(r).map(f => `${f.name} ${f.eintraege}`).join(' | '))

// ══ 3. Was die Gruppe sieht ════════════════════════════════════════════════
console.log('\n=== 3. Was die Gruppe im Dienst sieht ===')
const kontakte = (cookie, kindId) => hole(cookie, `/api/kita/kinder/${kindId}/kontakte`)
r = await kontakte(f1, anton)
check('Die Fachkraft im Dienst sieht beim Kind die Angaben, die für die Gruppe freigegeben sind — Name und Eintrag, in der Reihenfolge der Felder',
  r.status === 200 && kanon(r.body.angaben) === kanon([
    { name: SCHWIMMEN.name, wert: 'ja' }, { name: `Abholung ${MARKE}`, wert: 'mit dem Bus' }, { name: ALLERGIEN.name, wert: 'Nüsse' },
  ]), JSON.stringify(r.body.angaben))
const roh = JSON.stringify(r.body)
check('… NICHT die Krankenkasse und nicht den Masernschutz (nur für die Leitung) — und weder die Grundlage noch den Tag der Einwilligung',
  !roh.includes('AOK') && !roh.includes('Masern') && !roh.includes('Krankenkasse') && !roh.includes(EINWILLIGUNG)
    && !roh.includes('einwilligung') && !roh.includes('grundlage') && !roh.includes('besonders'))
check('Ein Kind ohne Eintrag: eine leere Liste', kanon((await kontakte(f1, berta)).body.angaben) === '[]')
r = await hole(f1, '/api/kita/gruppe')
check('Die Gruppenliste sagt, DASS es Angaben für die Gruppe gibt — und enthält selbst keinen einzigen Eintrag',
  r.status === 200 && r.body.mitAngaben === true && !JSON.stringify(r.body).includes('Nüsse') && !JSON.stringify(r.body).includes('mit dem Bus')
    && !JSON.stringify(r.body).includes(MARKE))
check('Eine Fachkraft ohne Dienst sieht nichts davon (403) — und die im Dienst nicht das Kind der Nachbargruppe (403)',
  (await kontakte(f2, anton)).status === 403 && (await kontakte(f1, cem)).status === 403)
// Die Sichtbarkeit ändern.
r = await aendere(traeger, fKasse, { sichtbarFuer: 'gruppe' })
protokoll = await prisma.auditLog.findFirst({ where: { entityType: 'KitaAktenfeld', entityId: fKasse, action: 'update' }, orderBy: { createdAt: 'desc' } })
check('Gibt der Träger ein Feld für die Gruppe frei, sieht die Fachkraft auch die Einträge, die es schon gab — und im Protokoll steht, für wie viele das gilt',
  r.status === 200 && (await kontakte(f1, anton)).body.angaben.some(a => a.wert === 'AOK Nordost')
    && protokoll?.details?.sichtbarFuer?.vorher === 'leitung' && protokoll.details.sichtbarFuer.jetzt === 'gruppe' && protokoll.details.sichtbarFuer.eintraege === 3,
  JSON.stringify(protokoll?.details ?? {}))
r = await aendere(traeger, fKasse, { sichtbarFuer: 'leitung' })
check('… und nimmt er es zurück, sieht sie sie nicht mehr',
  r.status === 200 && (await kontakte(f1, anton)).body.angaben?.length === 3 && !(await kontakte(f1, anton)).body.angaben.some(a => a.wert === 'AOK Nordost'))
/*
 * Ein Datum. Bis zu den Gegenproben gab es in dieser Prüfung kein Feld dieser Art mit einem Eintrag — dass die
 * Gruppe und die Auskunft „2027-01-18" statt „18.01.2027" zeigten, wäre nicht aufgefallen. Das Feld bleibt bis
 * zur Auskunft (Abschnitt 5) und wird dort gestrichen.
 */
const KURS = tagPlus(heute, 40)
const kursAlsTag = `${KURS.slice(8, 10)}.${KURS.slice(5, 7)}.${KURS.slice(0, 4)}`
const fKurs = (await lege(traeger, { name: `Schwimmkurs bis ${MARKE}`, art: 'datum', sichtbarFuer: 'gruppe' })).body.id
r = await trage(leitung, anton, [{ feldId: fKurs, wert: KURS }])
const beiDerGruppe = (await kontakte(f1, anton)).body.angaben ?? []
check('Ein Datum liest die Gruppe als Tag (TT.MM.JJJJ) — nicht in der Schreibweise der Datenbank; die Akte der Leitung bekommt es so, wie das Eingabefeld es braucht',
  r.status === 200 && beiDerGruppe.find(a => a.name === `Schwimmkurs bis ${MARKE}`)?.wert === kursAlsTag && !JSON.stringify(beiDerGruppe).includes(KURS)
    && angabe(await akte(leitung, anton), fKurs).wert === KURS, JSON.stringify(beiDerGruppe.at(-1) ?? {}))

// ══ 4. Ändern und Streichen ════════════════════════════════════════════════
console.log('\n=== 4. Ändern und Streichen ===')
check('Die Leitung eines Hauses und eine Bereichsleitung ändern und streichen kein Feld (403); ohne Anmeldung 401',
  (await aendere(leitung, fKasse, { name: `Kasse ${MARKE}` })).status === 403 && (await streiche(leitung, fTrotzdem)).status === 403
    && (await aendere(bereich, fKasse, { name: `Kasse ${MARKE}` })).status === 403 && (await streiche(bereich, fTrotzdem)).status === 403
    && (await fetch(`${BASIS}/api/kita/aktenfelder/${fKasse}`, { method: 'DELETE' })).status === 401)
check('Die Träger-Ebene eines anderen Trägers: Das Feld gibt es für sie nicht (404) — weder zum Ändern noch zum Streichen',
  (await aendere(fremd, fKasse, { name: `Gekapert ${MARKE}` })).status === 404 && (await streiche(fremd, fKasse, { bestaetigt: true })).status === 404
    && (await prisma.kitaAktenfeld.findUnique({ where: { id: fKasse } }))?.name === `Krankenkasse ${MARKE}`)
r = await aendere(traeger, fKasse, { name: `Krankenversicherung ${MARKE}` })
check('Umbenennen geht — die Einträge bleiben, und die Akte zeigt den neuen Namen',
  r.status === 200 && angabe(await akte(leitung, anton), fKasse).name === `Krankenversicherung ${MARKE}` && angabe(await akte(leitung, anton), fKasse).wert === 'AOK Nordost')
protokoll = await prisma.auditLog.findFirst({ where: { entityType: 'KitaAktenfeld', entityId: fKasse, action: 'update' }, orderBy: { createdAt: 'desc' } })
check('Im Protokoll steht, WAS geändert wurde: der Name, sonst nichts — und nichts über die Sichtbarkeit',
  kanon(protokoll?.details?.geaendert) === kanon(['name']) && protokoll.details.name === `Krankenversicherung ${MARKE}` && protokoll.details.sichtbarFuer === undefined,
  JSON.stringify(protokoll?.details ?? {}))
// Was nicht mitkommt, bleibt: An zwei Feldern wird NUR die Sichtbarkeit geschickt, wie sie schon ist.
const vorAbholung = await prisma.kitaAktenfeld.findUnique({ where: { id: fAbholung } })
const vorMasern = await prisma.kitaAktenfeld.findUnique({ where: { id: fMasern } })
const sA = (await aendere(traeger, fAbholung, { sichtbarFuer: 'gruppe' })).status, sM = (await aendere(traeger, fMasern, { sichtbarFuer: 'leitung' })).status
const kern = z => kanon((({ name, art, auswahl, sichtbarFuer, besonders, grundlage, vorschrift }) => ({ name, art, auswahl, sichtbarFuer, besonders, grundlage, vorschrift }))(z))
check('Was beim Ändern nicht mitkommt, bleibt, wie es ist: die Möglichkeiten eines Auswahlfelds, die Grundlage und die Vorschrift',
  sA === 200 && sM === 200 && kern(await prisma.kitaAktenfeld.findUnique({ where: { id: fAbholung } })) === kern(vorAbholung)
    && kern(await prisma.kitaAktenfeld.findUnique({ where: { id: fMasern } })) === kern(vorMasern)
    && vorMasern.vorschrift === '§ 20 Abs. 9 IfSG' && vorAbholung.auswahl.length === 3, `HTTP ${sA}/${sM}`)
check('Auf den Namen eines anderen Feldes umbenennen geht nicht (400) — auf den eigenen, anders geschrieben, schon',
  (await aendere(traeger, fKasse, { name: SCHWIMMEN.name })).status === 400
    && (await aendere(traeger, fKasse, { name: `krankenversicherung ${MARKE}` })).status === 200)
r = await aendere(traeger, fKasse, { art: 'datum' })
check('Die ART steht fest, sobald etwas eingetragen ist (409, mit der Zahl der Kinder)',
  r.status === 409 && r.body.grund === 'hat_eintraege' && r.body.eintraege === 3 && /bei 3 Kindern/.test(r.body.error ?? '')
    && (await prisma.kitaAktenfeld.findUnique({ where: { id: fKasse } })).art === 'text', `HTTP ${r.status} ${r.body.error}`)
r = await aendere(traeger, fSchwimmen, { besonders: true, grundlage: 'einwilligung' })
check('Ebenso, ob es eine besondere Angabe ist: Sonst stünden Einträge ohne Tag der Einwilligung unter einem Feld, das ihn verlangt (409)',
  r.status === 409 && r.body.grund === 'hat_eintraege' && (await prisma.kitaAktenfeld.findUnique({ where: { id: fSchwimmen } })).besonders === false)
r = await aendere(traeger, fAllergien, { grundlage: 'gesetz', vorschrift: '§ 1 Irgendein Gesetz' })
check('… und worauf sie beruht (409)',
  r.status === 409 && r.body.grund === 'hat_eintraege' && (await prisma.kitaAktenfeld.findUnique({ where: { id: fAllergien } })).grundlage === 'einwilligung')
r = await aendere(traeger, fTrotzdem, { sichtbarFuer: 'gruppe' })
check('Die Rückfrage wird EINMAL gestellt: Wer an dem Feld von vorhin nur die Sichtbarkeit ändert, wird nicht noch einmal gefragt',
  r.status === 200 && (await prisma.kitaAktenfeld.findUnique({ where: { id: fTrotzdem } })).sichtbarFuer === 'gruppe', `HTTP ${r.status} ${r.body.grund ?? ''}`)
r = await aendere(traeger, fTrotzdem, { name: `Impfwoche der Kita ${MARKE}` })
check('GEGENPROBE: Ändert sich der NAME, wird wieder gefragt (409) — und mit „trotzdem" gespeichert',
  r.status === 409 && r.body.grund === 'besonders_fragen' && (await aendere(traeger, fTrotzdem, { name: `Impfwoche der Kita ${MARKE}`, trotzdem: true })).status === 200
    && (await aendere(traeger, fKasse, { name: `Allergiepass ${MARKE}` })).status === 409
    && (await prisma.kitaAktenfeld.findUnique({ where: { id: fKasse } })).name === `krankenversicherung ${MARKE}`, `HTTP ${r.status} ${r.body.grund ?? ''}`)
// Der umgekehrte Weg: Ein Feld, das ALS besonders angelegt ist, soll es nicht mehr sein.
const fDiagnosen = (await lege(traeger, { name: `Diagnosen ${MARKE}`, art: 'text', sichtbarFuer: 'leitung', besonders: true, grundlage: 'einwilligung' })).body.id
r = await aendere(traeger, fDiagnosen, { besonders: false })
check('Wer bei einem Feld, das nach Gesundheit klingt, „besonders" ABWÄHLT, wird gefragt (409) — die Frage war bei diesem Feld nie beantwortet',
  r.status === 409 && r.body.grund === 'besonders_fragen' && (await prisma.kitaAktenfeld.findUnique({ where: { id: fDiagnosen ?? '-' } }))?.besonders === true,
  `HTTP ${r.status} ${r.body.grund ?? ''}`)
r = await aendere(traeger, fDiagnosen, { besonders: false, trotzdem: true })
zeile = await prisma.kitaAktenfeld.findUnique({ where: { id: fDiagnosen ?? '-' } })
check('… und mit „trotzdem" ist es eine gewöhnliche Angabe: ohne Grundlage',
  r.status === 200 && zeile?.besonders === false && zeile.grundlage === null && zeile.vorschrift === null, `HTTP ${r.status}`)
await streiche(traeger, fDiagnosen)
r = await aendere(traeger, fTrotzdem, { art: 'text', besonders: true, grundlage: 'gesetz', vorschrift: '§ 34 Abs. 10a IfSG' })
check('GEGENPROBE: Bei einem Feld OHNE Einträge lässt sich beides ändern',
  r.status === 200 && kanon((({ art, besonders, grundlage, vorschrift }) => ({ art, besonders, grundlage, vorschrift }))(await prisma.kitaAktenfeld.findUnique({ where: { id: fTrotzdem } })))
    === kanon({ art: 'text', besonders: true, grundlage: 'gesetz', vorschrift: '§ 34 Abs. 10a IfSG' }), `HTTP ${r.status} ${r.body.error ?? ''}`)
r = await aendere(traeger, fAbholung, { auswahl: ['zu Fuß', 'mit dem Rad'] })
check('Eine Möglichkeit, die bei einem Kind eingetragen ist, lässt sich nicht streichen (409, in_gebrauch) — der Satz nennt „bei einem Kind"',
  r.status === 409 && r.body.grund === 'in_gebrauch' && r.body.eintraege === 1 && /ist bei einem Kind eingetragen/.test(r.body.error ?? '')
    && kanon((await prisma.kitaAktenfeld.findUnique({ where: { id: fAbholung } })).auswahl) === kanon(['zu Fuß', 'mit dem Bus', 'mit dem Rad']), r.body.error)
// „mit dem Rad" ist in einem ANDEREN Feld eingetragen — das hält die Möglichkeit HIER nicht fest.
const fWeg = (await lege(traeger, { name: `Heimweg ${MARKE}`, art: 'auswahl', sichtbarFuer: 'leitung', auswahl: ['mit dem Rad', 'mit dem Auto'] })).body.id
const sWeg = (await trage(traeger, xaver, [{ feldId: fWeg, wert: 'mit dem Rad' }])).status
r = await aendere(traeger, fAbholung, { auswahl: ['zu Fuß', 'mit dem Bus', 'mit dem Roller'] })
check('GEGENPROBE: Eine unbenutzte lässt sich streichen und eine neue dazunehmen — der Eintrag bleibt; dass sie in einem ANDEREN Feld eingetragen ist, hält sie nicht fest',
  sWeg === 200 && r.status === 200 && kanon((await prisma.kitaAktenfeld.findUnique({ where: { id: fAbholung } })).auswahl) === kanon(['zu Fuß', 'mit dem Bus', 'mit dem Roller'])
    && angabe(await akte(leitung, anton), fAbholung).wert === 'mit dem Bus', `HTTP ${r.status} ${r.body.grund ?? ''}`)
protokoll = await prisma.auditLog.findFirst({ where: { entityType: 'KitaAktenfeld', entityId: fAbholung, action: 'update' }, orderBy: { createdAt: 'desc' } })
check('… und im Protokoll steht, dass die Möglichkeiten geändert wurden',
  kanon(protokoll?.details?.geaendert) === kanon(['auswahl']), JSON.stringify(protokoll?.details ?? {}))
await streiche(traeger, fWeg, { bestaetigt: true })

// Streichen.
r = await streiche(traeger, fSchwimmen)
check('Ein Feld mit Einträgen streichen: 409 mit der Zahl und dem Satz, dass die Einträge mitgehen — und nichts ist gestrichen',
  r.status === 409 && r.body.grund === 'hat_eintraege' && r.body.eintraege === 2 && /bei 2 Kindern etwas eingetragen/.test(r.body.error ?? '')
    && /werden diese Einträge gelöscht/.test(r.body.error ?? '')
    && await prisma.kitaAktenfeld.count({ where: { id: fSchwimmen } }) === 1 && await prisma.kindAktenwert.count({ where: { feldId: fSchwimmen } }) === 2,
  `HTTP ${r.status} ${r.body.error}`)
check('Als Bestätigung gilt nur das ausdrückliche „wahr" — nicht „ja", nicht 1 (409, nichts gestrichen)',
  (await streiche(traeger, fSchwimmen, { bestaetigt: 'ja' })).status === 409 && (await streiche(traeger, fSchwimmen, { bestaetigt: 1 })).status === 409
    && await prisma.kindAktenwert.count({ where: { feldId: fSchwimmen } }) === 2)
r = await streiche(traeger, fSchwimmen, { bestaetigt: true })
protokoll = await prisma.auditLog.findFirst({ where: { entityType: 'KitaAktenfeld', entityId: fSchwimmen, action: 'delete' } })
check('Mit der Bestätigung: Das Feld und seine zwei Einträge sind weg — im Protokoll stehen der Name und die Zahl, kein Eintrag',
  r.status === 200 && r.body.eintraegeGeloescht === 2 && await prisma.kitaAktenfeld.count({ where: { id: fSchwimmen } }) === 0
    && await prisma.kindAktenwert.count({ where: { feldId: fSchwimmen } }) === 0
    && protokoll?.details?.name === SCHWIMMEN.name && protokoll.details.eintraegeGeloescht === 2, JSON.stringify(protokoll?.details ?? {}))
check('GEGENPROBE: Die Einträge der ANDEREN Felder sind noch da — bei Anton fünf',
  await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 5 && angabenIn(await akte(leitung, anton)).length > 0
    && !angabenIn(await akte(leitung, anton)).some(a => a.id === fSchwimmen))
r = await streiche(traeger, fTrotzdem)
check('Ein Feld ohne Einträge geht ohne Rückfrage', r.status === 200 && r.body.eintraegeGeloescht === 0 && await prisma.kitaAktenfeld.count({ where: { id: fTrotzdem } }) === 0)

// Die Grenze.
const frei = 25 - (await prisma.kitaAktenfeld.count({ where: { customerId: A } }))
const voll = []
for (let i = 0; i < frei; i++) voll.push((await lege(traeger, { name: `Platzhalter ${String(i + 1).padStart(2, '0')} ${MARKE}`, art: 'text', sichtbarFuer: 'leitung' })).status)
r = await lege(traeger, { name: `Eines zu viel ${MARKE}`, art: 'text', sichtbarFuer: 'leitung' })
check(`Fünfundzwanzig Felder gehen (hier: ${frei} dazu) — das sechsundzwanzigste nicht (409, zu_viele)`,
  frei > 0 && voll.every(s => s === 201) && r.status === 409 && r.body.grund === 'zu_viele'
    && await prisma.kitaAktenfeld.count({ where: { customerId: A } }) === 25, `${voll.length} angelegt, dann HTTP ${r.status}`)
await prisma.kitaAktenfeld.deleteMany({ where: { customerId: A, name: { startsWith: 'Platzhalter' } } })

// ══ 4b. Zwei im selben Augenblick ══════════════════════════════════════════
console.log('\n=== 4b. Zwei im selben Augenblick — die Sperre des Trägers ===')
/**
 * Hält dieselbe Sperre, die die Schnittstellen nehmen, und startet währenddessen die Anfrage. Gibt zurück, ob
 * sie GEWARTET hat — die Begründung steht bei `wartetAufSperre` in `aa-kita-edition.mjs`: Ein Wettlauf, der
 * meistens gut ausgeht, ist kein Nachweis.
 *
 * `inzwischen` läuft, WÄHREND die Anfrage wartet, in derselben Transaktion: Das ist „der andere", der eben
 * fertig wird. Danach muss die Anfrage neu hinsehen — was sie vor der Sperre gelesen hat, ist überholt.
 */
async function unterDerSperre(anfrage, inzwischen = async () => {}) {
  let fertig = false, lauf, wartete = false
  await prisma.$transaction(async tx => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-aktenfelder:' + A}))`
    lauf = anfrage().then(a => { fertig = true; return a })
    await new Promise(f => setTimeout(f, 1500))
    wartete = !fertig
    await inzwischen(tx)
  }, { timeout: 20000 })
  return { wartete, antwort: await lauf }
}
const eintraegeVon = kindId => prisma.kindAktenwert.count({ where: { kindId } })
const fremderEintrag = (tx, feldId, kindId) => tx.kindAktenwert.create({
  data: { kindId, customerId: A, feldId, wertVerschluesselt: 'k1.x.x.x', eingetragenVon: 'aj-pruefung' },
})
let s = await unterDerSperre(() => lege(traeger, { name: `Sperrfeld ${MARKE}`, art: 'text', sichtbarFuer: 'leitung' }))
const fSperre = s.antwort.body.id
check('Das Anlegen eines Feldes WARTET, solange ein anderer an den Feldern dieses Trägers arbeitet — die Sperre ist wirklich da',
  s.wartete && s.antwort.status === 201, `gewartet: ${s.wartete}, danach HTTP ${s.antwort.status}`)
s = await unterDerSperre(() => aendere(traeger, fSperre, { sichtbarFuer: 'gruppe' }))
check('… das Ändern auch', s.wartete && s.antwort.status === 200, `gewartet: ${s.wartete}, danach HTTP ${s.antwort.status}`)
s = await unterDerSperre(() => trage(leitung, berta, [{ feldId: fSperre, wert: 'eins' }]))
check('… das Eintragen in die Akte', s.wartete && s.antwort.status === 200 && await eintraegeVon(berta) === 1, `gewartet: ${s.wartete}, danach HTTP ${s.antwort.status}`)
s = await unterDerSperre(() => streiche(traeger, fSperre, { bestaetigt: true }))
check('… und das Streichen', s.wartete && s.antwort.status === 200 && s.antwort.body.eintraegeGeloescht === 1 && await eintraegeVon(berta) === 0,
  `gewartet: ${s.wartete}, danach HTTP ${s.antwort.status}`)
s = await unterDerSperre(() => felder(leitung))
const s2 = await unterDerSperre(() => akte(leitung, anton))
check('GEGENPROBE: Das LESEN wartet nicht — die Liste der Felder und die Akte kommen sofort',
  !s.wartete && s.antwort.status === 200 && !s2.wartete && s2.antwort.status === 200, `gewartet: ${s.wartete}/${s2.wartete}`)
s = await unterDerSperre(() => lege(fremd, { name: `Zweites fremdes Feld ${MARKE}`, art: 'text', sichtbarFuer: 'leitung' }))
check('GEGENPROBE: Die Sperre gilt JE TRÄGER — ein anderer Träger legt währenddessen sein Feld an, ohne zu warten',
  !s.wartete && s.antwort.status === 201, `gewartet: ${s.wartete}, HTTP ${s.antwort.status}`)

// Der andere wird fertig, WÄHREND die Anfrage wartet. Sie hat vor der Sperre gelesen — und muss danach neu hinsehen.
const neuesFeld = async name => (await lege(traeger, { name: `${name} ${MARKE}`, art: 'text', sichtbarFuer: 'leitung' })).body.id
const fA = await neuesFeld('Überholt A')
s = await unterDerSperre(() => trage(leitung, berta, [{ feldId: fA, wert: 'zu spät' }]), tx => tx.kitaAktenfeld.delete({ where: { id: fA } }))
check('Wird ein Feld gestrichen, WÄHREND ein Eintrag dazu wartet: Der Eintrag wird abgewiesen (400, kein_feld) — es bleibt keiner ohne Feld liegen',
  s.wartete && s.antwort.status === 400 && s.antwort.body.grund === 'kein_feld' && await prisma.kindAktenwert.count({ where: { feldId: fA } }) === 0,
  `gewartet: ${s.wartete}, HTTP ${s.antwort.status} ${s.antwort.body.grund ?? ''}, Einträge ohne Feld: ${await prisma.kindAktenwert.count({ where: { feldId: fA } })}`)
const fB = await neuesFeld('Überholt B')
s = await unterDerSperre(() => aendere(traeger, fB, { art: 'datum' }), tx => fremderEintrag(tx, fB, berta))
check('Entsteht der erste Eintrag, WÄHREND die Änderung der Art wartet: Die Art bleibt (409, hat_eintraege) — unter einem Datum steht kein Text',
  s.wartete && s.antwort.status === 409 && s.antwort.body.grund === 'hat_eintraege' && (await prisma.kitaAktenfeld.findUnique({ where: { id: fB } }))?.art === 'text',
  `gewartet: ${s.wartete}, HTTP ${s.antwort.status} ${s.antwort.body.grund ?? ''}`)
s = await unterDerSperre(() => aendere(traeger, fB, { besonders: true, grundlage: 'einwilligung' }))
check('… ebenso die Grundlage (409): Der Eintrag von eben hat keinen Tag der Einwilligung',
  s.antwort.status === 409 && s.antwort.body.grund === 'hat_eintraege' && (await prisma.kitaAktenfeld.findUnique({ where: { id: fB } }))?.besonders === false)
await prisma.kindAktenwert.deleteMany({ where: { feldId: fB } })
s = await unterDerSperre(() => streiche(traeger, fB), tx => fremderEintrag(tx, fB, berta))
check('Entsteht der erste Eintrag, WÄHREND das Streichen wartet: Es wird nachgefragt (409, bei einem Kind) — gestrichen ist nichts',
  s.wartete && s.antwort.status === 409 && s.antwort.body.grund === 'hat_eintraege' && s.antwort.body.eintraege === 1
    && await prisma.kitaAktenfeld.count({ where: { id: fB } }) === 1 && await prisma.kindAktenwert.count({ where: { feldId: fB } }) === 1,
  `gewartet: ${s.wartete}, HTTP ${s.antwort.status} ${s.antwort.body.grund ?? ''}`)
await streiche(traeger, fB, { bestaetigt: true })
const DOPPELT = `Doppelt angelegt ${MARKE}`
s = await unterDerSperre(() => lege(traeger, { name: DOPPELT, art: 'text', sichtbarFuer: 'leitung' }),
  tx => tx.kitaAktenfeld.create({ data: { customerId: A, name: DOPPELT, art: 'text', sichtbarFuer: 'leitung', angelegtVon: 'aj-pruefung' } }))
check('Legt ein anderer im selben Augenblick ein Feld mit demselben Namen an: Der zweite bekommt einen Satz (400) — keinen Fehler des Servers',
  s.wartete && s.antwort.status === 400 && /gibt es schon/.test(s.antwort.body.error ?? '') && await prisma.kitaAktenfeld.count({ where: { customerId: A, name: DOPPELT } }) === 1,
  `gewartet: ${s.wartete}, HTTP ${s.antwort.status} ${s.antwort.body.error ?? ''}`)
const fE = (await prisma.kitaAktenfeld.findFirst({ where: { customerId: A, name: DOPPELT } }))?.id
s = await unterDerSperre(() => aendere(traeger, fE, { sichtbarFuer: 'gruppe' }), tx => tx.kitaAktenfeld.delete({ where: { id: fE } }))
check('Wird ein Feld gestrichen, WÄHREND seine Änderung wartet: 404 — es entsteht nicht neu',
  s.wartete && s.antwort.status === 404 && await prisma.kitaAktenfeld.count({ where: { customerId: A, name: DOPPELT } }) === 0,
  `gewartet: ${s.wartete}, HTTP ${s.antwort.status}`)
const fF = await neuesFeld('Überholt F')
s = await unterDerSperre(() => streiche(traeger, fF), tx => tx.kitaAktenfeld.delete({ where: { id: fF } }))
check('… und wird es gestrichen, WÄHREND sein Streichen wartet: 404, kein zweites Mal',
  s.wartete && s.antwort.status === 404, `gewartet: ${s.wartete}, HTTP ${s.antwort.status}`)

// Das Kind selbst geht, während ein Eintrag wartet.
const ida = await kind('Ida', 'Irrtum-Zwei', H1, G1)
s = await unterDerSperre(() => trage(leitung, ida, [{ feldId: fKasse, wert: 'zu spät' }]), async tx => {
  await tx.kindGruppe.deleteMany({ where: { kindId: ida } })
  await tx.kind.delete({ where: { id: ida } })
})
check('Wird ein Kind entfernt, WÄHREND ein Eintrag in seine Akte wartet: 404 — es bleibt kein Eintrag ohne Kind liegen',
  s.wartete && s.antwort.status === 404 && await eintraegeVon(ida) === 0, `gewartet: ${s.wartete}, HTTP ${s.antwort.status}, Einträge: ${await eintraegeVon(ida)}`)
const ina2 = await kind('Ina', 'Irrtum-Drei', H1, G1)
s = await unterDerSperre(() => sende(traeger, `/api/kita/kinder/${ina2}`, 'DELETE', {}))
check('Das restlose Entfernen eines Kindes nimmt dieselbe Sperre — sonst gäbe es den Augenblick dazwischen doch',
  s.wartete && s.antwort.status === 200 && await prisma.kind.count({ where: { id: ina2 } }) === 0, `gewartet: ${s.wartete}, HTTP ${s.antwort.status}`)
const gera = await kind('Gera', 'Eben-Beendet', H1, G1)
s = await unterDerSperre(() => trage(leitung, gera, [{ feldId: fKasse, wert: 'zu spät' }]),
  tx => tx.kind.update({ where: { id: gera }, data: { betreuungBis: tagPlus(heute, -1) } }))
check('Endet die Betreuung, WÄHREND ein Eintrag wartet: 409 (betreuung_beendet) — eingetragen ist nichts',
  s.wartete && s.antwort.status === 409 && s.antwort.body.grund === 'betreuung_beendet' && await eintraegeVon(gera) === 0,
  `gewartet: ${s.wartete}, HTTP ${s.antwort.status} ${s.antwort.body.grund ?? ''}`)
// Gera zählte sonst im täglichen Lauf (Abschnitt 6) als zweites Kind mit beendeter Betreuung.
await prisma.kindGruppe.deleteMany({ where: { kindId: gera } })
await prisma.kind.delete({ where: { id: gera } })
check('(Nach diesem Abschnitt steht alles wie davor: Berta ohne Eintrag, kein Feld und kein Kind dieses Abschnitts übrig)',
  await eintraegeVon(berta) === 0 && await prisma.kitaAktenfeld.count({ where: { customerId: A, name: { contains: 'Überholt' } } }) === 0
    && await prisma.kitaAktenfeld.count({ where: { customerId: A, name: { in: [DOPPELT, `Sperrfeld ${MARKE}`] } } }) === 0
    && await prisma.kind.count({ where: { id: { in: [ida, ina2, gera] } } }) === 0)

// ══ 5. Die Auskunft ════════════════════════════════════════════════════════
console.log('\n=== 5. Die Auskunft ===')
const auskunft = await hole(traeger, `/api/kita/kinder/${anton}/auskunft`)
const block = auskunft.body.bloecke?.find(b => b.id === 'aktenfelder')
check('In der Auskunft steht ein Abschnitt „Weitere Angaben in der Akte" — mit Antons fünf Einträgen, in der Reihenfolge der Felder',
  auskunft.status === 200 && block?.bezeichnung === 'Weitere Angaben in der Akte' && block.anzahl === 5
    && block.daten.map(d => d.angabe).join(' | ') === [`krankenversicherung ${MARKE}`, `Abholung ${MARKE}`, ALLERGIEN.name, MASERN.name, `Schwimmkurs bis ${MARKE}`].join(' | '),
  block?.daten?.map(d => d.angabe).join(' | '))
check('Die Auskunft liefert für diesen Abschnitt GENAU diese Felder — ein neues fällt hier auf',
  block.daten.every(d => Object.keys(d).sort().join() === ['angabe', 'besondersGeschuetzt', 'eingetragenAm', 'eintrag', 'einwilligungAm', 'grundlage'].sort().join()))
const wort = (zeilenNr, name) => block.zeilen[zeilenNr].find(f => f.name === name)?.wert
const kennwort = t => /^[a-zäöü]/.test(t) || /[a-zäöü][A-ZÄÖÜ]/.test(t) || t.includes('_')
check('In Worten: der Name des Feldes, der Eintrag, ob besonders geschützt — und kein Feldname der Datenbank',
  wort(0, 'Angabe') === `krankenversicherung ${MARKE}` && wort(0, 'Eintrag') === 'AOK Nordost' && wort(0, 'Besonders geschützt (Art. 9 DSGVO)') === 'nein'
    && wort(0, 'Beruht auf') === '—' && block.zeilen.flat().every(f => !kennwort(f.name)), JSON.stringify(block.zeilen[0]))
check('Bei der besonderen Angabe steht, worauf sie beruht: die Einwilligung mit ihrem Tag — oder die Vorschrift',
  wort(2, 'Eintrag') === 'Nüsse' && wort(2, 'Besonders geschützt (Art. 9 DSGVO)') === 'ja' && wort(2, 'Beruht auf') === 'Einwilligung der Sorgeberechtigten'
    && wort(2, 'Einwilligung erteilt am') === `${EINWILLIGUNG.slice(8, 10)}.${EINWILLIGUNG.slice(5, 7)}.${EINWILLIGUNG.slice(0, 4)}`
    && wort(3, 'Eintrag') === 'ja' && wort(3, 'Beruht auf') === '§ 20 Abs. 9 IfSG' && wort(3, 'Einwilligung erteilt am') === '—',
  `${JSON.stringify(block.zeilen[2])}`)
check('Ein Datum steht in der Auskunft als Tag — in den Daten wie in den Worten',
  block?.daten?.[4]?.eintrag === kursAlsTag && wort(4, 'Eintrag') === kursAlsTag && !JSON.stringify(block ?? {}).includes(KURS), JSON.stringify(block?.zeilen?.[4] ?? []))
r = await streiche(traeger, fKurs, { bestaetigt: true })
check('(Das Feld mit dem Datum ist wieder gestrichen — bei Anton stehen die vier Einträge von vorher)',
  r.status === 200 && r.body.eintraegeGeloescht === 1 && await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 4)
check('Ein Kind ohne Eintrag: Der Abschnitt steht bei „dazu ist nichts gespeichert"',
  (r = await hole(traeger, `/api/kita/kinder/${berta}/auskunft`)).status === 200 && !r.body.bloecke.some(b => b.id === 'aktenfelder')
    && r.body.ohneDaten.includes('Weitere Angaben in der Akte'))

// ══ 6. Was geht, wenn es Zeit ist ══════════════════════════════════════════
console.log('\n=== 6. Was geht, wenn es Zeit ist ===')
const werteVorher = await prisma.kindAktenwert.count({ where: { customerId: A } })
const gerdVorher = await prisma.kindAktenwert.count({ where: { kindId: gerd } })
r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
check('Der tägliche Lauf löscht die Angaben des Kindes, dessen Betreuung geendet hat — und meldet genau diese eine',
  r.status === 200 && gerdVorher === 1 && r.body.bericht?.aktenwerteGeloescht === 1 && await prisma.kindAktenwert.count({ where: { kindId: gerd } }) === 0,
  `HTTP ${r.status} ${JSON.stringify(r.body.bericht ?? {}).slice(0, 220)}`)
check('GEGENPROBE: Die Angaben der Kinder, die betreut werden, bleiben — und das Kind selbst auch (seine Anwesenheiten haben eine längere Frist)',
  await prisma.kindAktenwert.count({ where: { customerId: A } }) === werteVorher - 1 && await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 4
    && await prisma.kind.count({ where: { id: gerd } }) === 1)
const irrtum = await kind('Ina', 'Irrtum', H1, G1)
await trage(leitung, irrtum, [{ feldId: fKasse, wert: 'BKK' }])
check('Ein irrtümlich angelegtes Kind hat einen Eintrag …', await prisma.kindAktenwert.count({ where: { kindId: irrtum } }) === 1)
r = await sende(traeger, `/api/kita/kinder/${irrtum}`, 'DELETE', {})
check('… und nach dem Entfernen ist auch er weg',
  r.status === 200 && await prisma.kind.count({ where: { id: irrtum } }) === 0 && await prisma.kindAktenwert.count({ where: { kindId: irrtum } }) === 0)

// Ohne Felder für die Gruppe.
await aendere(traeger, fAbholung, { sichtbarFuer: 'leitung' })
await aendere(traeger, fAllergien, { sichtbarFuer: 'leitung' })
r = await hole(f1, '/api/kita/gruppe')
check('Führt der Träger kein Feld mehr für die Gruppe, sagt die Gruppenliste das — und beim Kind kommt keine Angabe mehr mit',
  r.status === 200 && r.body.mitAngaben === false && kanon((await kontakte(f1, anton)).body.angaben) === '[]')

// ══ 7. Edition aus ═════════════════════════════════════════════════════════
console.log('\n=== 7. Edition aus ===')
await schalte(A, false)
check('Edition aus: Liste, Anlegen, Ändern, Streichen und Ausfüllen antworten 403 — und nichts ist geschrieben',
  (await felder(traeger)).status === 403 && (await lege(traeger, { name: `Ohne Edition ${MARKE}`, art: 'text', sichtbarFuer: 'leitung' })).status === 403
    && (await aendere(traeger, fKasse, { name: `Ohne Edition ${MARKE}` })).status === 403 && (await streiche(traeger, fKasse, { bestaetigt: true })).status === 403
    && (await trage(traeger, anton, [{ feldId: fKasse, wert: 'ohne Edition' }])).status === 403
    && await prisma.kitaAktenfeld.count({ where: { id: fKasse } }) === 1 && await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 4)

// ══ Endzustand ═════════════════════════════════════════════════════════════
console.log('\n=== Endzustand ===')
await endzustand()
check('Endzustand: Edition aus, kein Feld und kein Eintrag dieser Prüfung, kein Haus, kein Kind, kein Konto',
  (await prisma.customer.findMany({ where: { id: { in: [A, C] } } })).every(k => !k.kitaEdition)
    && await prisma.kitaAktenfeld.count({ where: { name: { contains: MARKE } } }) === 0
    && await prisma.kindAktenwert.count({ where: { kindId: { in: [anton, berta, cem, gerd, xaver] } } }) === 0
    && await prisma.kitaAktenfeld.count({ where: { customerId: A } }) === VORHER
    && await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0 && await prisma.kind.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0 && await prisma.bereich.count({ where: { id: BEREICH } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
