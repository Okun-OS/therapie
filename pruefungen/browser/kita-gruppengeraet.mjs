// Nachweis (Browser) §383: die Seite des Gruppengeräts — `/geraet`.
//
//     node pruefungen/browser/kita-gruppengeraet.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `au-kita-gruppengeraet` NICHT ZEIGEN KANN
// Der Server ist dort bewiesen (koppeln, PIN, die Wege, das Lebenszeichen).
// Hier geht es um das, was ein Tablet daraus macht — und was jemand sieht,
// der davorsteht:
//
//   • Ohne Kopplung: ein Feld für den Code, sonst nichts. Das Feld schreibt
//     groß und lässt nur Zeichen hinein, die es in einem Code gibt.
//   • Gekoppelt und gesperrt: der Name der Gruppe und die Namen derer, die
//     eine PIN haben. Kein Kind — und keine Anfrage nach der Liste.
//   • Eine falsche PIN zeigt den Satz des Servers; zweimal im selben
//     Augenblick getippt ist EIN gezählter Versuch.
//   • Die richtige PIN öffnet die Liste der Gruppe des GERÄTS, unter dem Namen
//     dessen, der entsperrt hat — und sagt, wenn unter diesem Namen falsche
//     PINs versucht wurden.
//   • Was am Tablet gebucht wird, steht unter diesem Namen in der Tabelle.
//   • „Fertig" sperrt sofort. Auch ohne Netz — und dann bleibt der Bildschirm
//     zu, was immer der Server sagt, auch nach einem Neuladen; das Sperren
//     wird nachgeholt.
//   • Fünf Minuten: Ohne Berührung schickt die Seite nichts. Eine Berührung
//     wird gemeldet, höchstens alle halbe Minute. In der letzten halben Minute
//     zählt die Seite herunter, dann sperrt sie — und sagt es dem Server.
//   • Aufwecken ist keine Berührung: Die Liste lädt neu, verlängert aber
//     nichts. Im Hintergrund ist sie abgedeckt, auch ein offenes Kinderblatt.
//   • Neu laden, während offen ist, öffnet die Liste wieder — verlängert aber nichts.
//   • Zwei Fenster auf einem Tablet: Sperrt eines, ist auch das andere zu.
//     Entsperrt eines, bleibt das andere gesperrt, bis dort jemand tippt.
//   • Ruht eine PIN, führt die Seite zurück zu den Namen.
//   • Kann der Server einen Augenblick nicht, bleiben die Namen stehen. Eine
//     Störung, die bleibt, steht da — und die Seite versucht es von selbst.
//   • Schaltet die Leitung das Gerät aus, steht das Tablet wieder vor dem
//     Feld für den Code.
//   • JEDE Anfrage der Seite an die Kita-Edition trug den Kopf des Geräts.
//
// WAS HIER NACHGESTELLT IST — UND WARUM
//   1. Die Uhr des Browsers läuft echt, lässt sich aber vorstellen
//      (`clock.fastForward`): Niemand wartet in einer Prüfung fünf Minuten.
//      Die Uhr des SERVERS bleibt echt — wo es auf sie ankommt, stellt die
//      Prüfung die Frist in der Tabelle.
//   2. „In den Hintergrund" und „zurück" sind das Ereignis, das der Browser
//      dabei auslöst (`visibilitychange`) — ein Fenster ohne Bildschirm hat
//      keinen Hintergrund.
//   3. „Ohne Netz" ist eine Anfrage, die der Browser nicht hinausschickt.
//   4. In Abschnitt 10 zwei Antworten auf die Auskunft des Geräts, die sich an
//      einem laufenden Server nicht bestellen lassen (503; 403). Der Check
//      sagt es in seinem Namen.
// Der Dienst im Browser (`sw.js`) ist in diesem Fenster abgeschaltet, damit
// die Prüfung jede Anfrage sieht. Er greift am Tablet nur beim LESEN ein und
// hebt nichts von alledem auf (Wächter in `kita-geraeteseite.test.ts`).
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus, eigene Gruppen, Kinder, Kräfte;
// jeder Abschnitt stellt den Bildschirm her, den er braucht), nichts
// Gedeckeltes zählen (genaue Texte, genaue Zahlen von Anfragen), jede
// Fähigkeit mit Gegenprobe.
//
// WAS SIE NICHT PRÜFEN KANN
// Ein echtes Tablet: seine Tastatur, sein Bildschirm, der ausgeht, und ob es
// das Ereignis „Hintergrund" dann auslöst. Die Seite der Leitung, auf der der
// Code steht (§385) — hier legt die Prüfung das Gerät über die Schnittstelle
// an.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'
import { BASIS, pruefer, login, hole, sende, tageslaufAbwarten } from '../helfer.mjs'

const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()
const { check, bilanz } = pruefer()

const A = 'demo-kunde-kita2'
const H1 = 'gg-browser-haus'
const G1 = 'gg-browser-gruppe', G2 = 'gg-browser-gruppe2'
const F1 = 'gg-browser-kraft1', F2 = 'gg-browser-kraft2'
const MARKE = 'gg-browser'
const NACHNAME = 'Tabletbrowser'
const MAIL = { leitung: 'gg-browser-leitung@pruefung.test', f1: 'gg-browser-f1@pruefung.test', f2: 'gg-browser-f2@pruefung.test' }
const PIN1 = '2580', PIN2 = '4711', FALSCH = '1357'
const KEKS = 'okun_geraet', OFFEN = 'okun_geraet_offen', KOPF = 'x-kita-geraet', MERKER = 'okun-geraet-zu'
const GRUPPE = 'Tabletgruppe Igel', HAUS = 'Browserhaus Tablet', GERAET = `${MARKE} Tablet Igel`

const zeig = antwort => `HTTP ${antwort.status} ${JSON.stringify(antwort.body).slice(0, 220)}`
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const warte = ms => new Promise(f => setTimeout(f, ms))

// Die Kennung dieser Verbindung in der Tabelle der Fehlversuche — steht erst nach dem falschen Code fest.
let ADRESSE = null
async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { OR: [{ locationId: H1 }, { customerId: A, nachname: NACHNAME }] }, select: { id: true },
  })).map(k => k.id)
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaGeraet.deleteMany({ where: { OR: [{ locationId: H1 }, { bezeichnung: { startsWith: MARKE } }] } })
  await prisma.kitaPin.deleteMany({ where: { employeeId: { in: [F1, F2] } } })
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { OR: [{ unitId: { in: [G1, G2] } }, { userId: { in: konten } }] } })
  for (const modell of ['kitaGruppenbestaetigung', 'kitaTagesbelegung', 'kitaBesetzungstag', 'kitaStandort']) {
    await prisma[modell].deleteMany({ where: { locationId: H1 } })
  }
  await prisma.planningUnit.deleteMany({ where: { id: { in: [G1, G2] } } })
  await prisma.auditLog.deleteMany({ where: { OR: [{ userId: { in: konten } }, { entityType: { in: ['KitaGeraet', 'KitaPin'] }, customerId: A }] } })
  // Fehlversuche: je Konto UND je Adresse dieser Verbindung (der falsche Code in Abschnitt 1 zählt auf die Adresse).
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
  if (ADRESSE) await prisma.anmeldeversuch.deleteMany({ where: { art: 'adresse', kennung: ADRESSE } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: { in: [F1, F2] } } })
  await prisma.location.deleteMany({ where: { id: H1 } })
}
async function endzustand() {
  await wegraeumen()
  await prisma.customer.updateMany({ where: { id: A }, data: { kitaEdition: false } })
}
let abgebrochen = false
let browser
for (const ereignis of ['uncaughtException', 'unhandledRejection']) {
  process.on(ereignis, async fehler => {
    if (abgebrochen) return
    abgebrochen = true
    console.error(`\n✗ Die Prüfung ist abgebrochen: ${fehler?.stack ?? fehler}`)
    await browser?.close().catch(() => undefined)
    await endzustand().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    await prisma.$disconnect().catch(() => undefined)
    process.exit(1)
  })
}

// ══ Eigene Ausgangslage ═════════════════════════════════════════════════════
await wegraeumen()
const start = new Date()
const hash = await bcrypt.hash('Test1234!', 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: HAUS, address: 'Prüfweg 24', city: 'Berlin', state: 'BE', adminId: MARKE } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: GRUPPE, type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: G2, locationId: H1, name: 'Tabletgruppe Fuchs', type: 'gruppe', sortOrder: 2 } })
for (const [id, name] of [[F1, 'Greta Fachkraft'], [F2, 'Hakan Zweitkraft']]) {
  await prisma.employee.create({
    data: { id, name, email: `${id}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
  })
}
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
await konto(MAIL.leitung, 'Tablet Browser Leitung', 'admin', { locationId: H1 })
const uF1 = await konto(MAIL.f1, 'Greta Fachkraft', 'employee', { employeeId: F1, locationId: H1 })
const uF2 = await konto(MAIL.f2, 'Hakan Zweitkraft', 'employee', { employeeId: F2, locationId: H1 })

const okun = await login('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const traeger = await login('gf@kita-regenbogen.de')
const leitung = await login(MAIL.leitung)
const f1 = await login(MAIL.f1), f2 = await login(MAIL.f2)

console.log('=== 0. Ausgangslage ===')
const heute = (await hole(leitung, '/api/kita/uebersicht')).body.tag
check('Die Edition ist an, der Server nennt den Tag des Betriebs', /^\d{4}-\d{2}-\d{2}$/.test(heute ?? ''), `${heute}`)
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung', await tageslaufAbwarten(prisma, A, heute))

const AB = tagPlus(heute, -400)
const kind = async (vorname, unitId) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname: NACHNAME, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
/*
 * Wer hier wohnt:
 *
 *   Anni, Bodo   in der Gruppe des Geräts (Igel); zu Bodo gibt es eine Oma
 *   Cleo         in der Gruppe nebenan (Fuchs) — sie darf nie auf dem Tablet stehen
 *   Greta, Hakan zwei Fachkräfte des Hauses; ihre PINs bekommen sie in Abschnitt 2
 */
const anni = await kind('Anni', G1), bodo = await kind('Bodo', G1)
await kind('Cleo', G2)
let r = await sende(traeger, `/api/kita/kinder/${bodo}/kontakte`, 'POST', {
  name: 'Oma Tabletbrowser', verhaeltnis: 'Großmutter', abholberechtigt: true, abholenVon: tagPlus(heute, -30), abholenBis: tagPlus(heute, 200),
})
check('Zu Bodo gibt es eine Oma, die abholen darf', r.status === 200 || r.status === 201, zeig(r))

r = await sende(leitung, '/api/kita/geraete', 'POST', { unitId: G1, bezeichnung: GERAET })
const geraetId = r.body.geraet?.id, code = r.body.code
check('Die Leitung legt das Gerät für die Gruppe an und bekommt einen Code', r.status === 201 && !!geraetId && /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code ?? ''), zeig(r))
if (!geraetId || !code) {
  console.log('✗ Ohne Gerät und Code lässt sich nichts messen.')
  await endzustand(); await prisma.$disconnect(); process.exit(1)
}

const zeile = () => prisma.kitaGeraet.findUnique({ where: { id: geraetId } })
const rest = async () => ((await zeile())?.entsperrtBis?.getTime() ?? 0) - Date.now()
const bisIn = ms => prisma.kitaGeraet.update({ where: { id: geraetId }, data: { entsperrtBis: new Date(Date.now() + ms) } })
const pinVon = employeeId => prisma.kitaPin.findUnique({ where: { employeeId } })
const pinsZurueck = () => prisma.kitaPin.updateMany({ where: { employeeId: { in: [F1, F2] } }, data: { fehlversuche: 0, gesperrtBis: null } })
const zugriffe = (mehr = {}) => prisma.kitaZugriff.findMany({ where: { geraetId, ...mehr }, orderBy: [{ am: 'asc' }, { id: 'asc' }] })
/** Bis zu fünf Sekunden warten, dass etwas in der Tabelle steht. */
async function bisGilt(frage) {
  for (let n = 0; n < 50; n++) {
    if (await frage()) return true
    await warte(100)
  }
  return false
}

// ══ Der Browser ════════════════════════════════════════════════════════════
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const TABLET = { viewport: { width: 820, height: 1180 }, deviceScaleFactor: BILDER ? 2 : 1, hasTouch: true, locale: 'de-DE', serviceWorkers: 'block' }
const ctx = await browser.newContext(TABLET)
const seite = await ctx.newPage()
await seite.clock.install()

/** Jede Anfrage der Seite an die Kita-Edition und an das Gerät — mit dem Kopf, den sie trug. */
const anfragen = []
const antworten = []
const eigen = url => { const p = new URL(url).pathname; return p.startsWith('/api/kita/') || p === '/api/geraet' || p.startsWith('/api/geraet/') }
ctx.on('request', q => { if (eigen(q.url())) anfragen.push({ pfad: new URL(q.url()).pathname, methode: q.method(), kopf: q.headers()[KOPF] ?? null }) })
ctx.on('response', a => { if (eigen(a.url())) antworten.push({ pfad: new URL(a.url()).pathname, status: a.status() }) })
/**
 * Welche dieser Anfragen des ersten Fensters sind unterwegs? Zweierlei hängt daran:
 *   · Der Server verlängert, wenn er eine Anfrage annimmt — „vorher" ist erst, wenn keine mehr läuft (`ruhe`).
 *   · `antwortAuf` nimmt die ERSTE Antwort auf einem Weg. Lief dort noch eine Anfrage von vorher (die Seite sieht
 *     nach manchem Schritt von selbst nach), gehörte die Antwort nicht zu dem, was der Check auslöst. So ist am
 *     11.12.2026 ein Check einmal rot geworden, der dreimal grün war: Er erwartete den nachgestellten 503 und bekam
 *     die 200 einer Auskunft, die der Abschnitt davor hinterlassen hatte.
 */
const laufend = new Set()
seite.on('request', q => { if (eigen(q.url())) laufend.add(q) })
seite.on('requestfinished', q => laufend.delete(q))
seite.on('requestfailed', q => laufend.delete(q))
seite.on('framenavigated', f => { if (f === seite.mainFrame()) laufend.clear() })   // ein Neuladen bricht ab, was lief
/** Warten, bis keine Anfrage mehr läuft — und zwar eine Weile lang (`dauer` Blicke im Abstand von 100 ms). */
async function ruhe(dauer = 4) {
  let still = 0
  for (let n = 0; n < 150 && still < dauer; n++) {
    still = laufend.size === 0 ? still + 1 : 0
    if (still < dauer) await warte(100)
  }
  if (still < dauer) throw new Error(`Es kehrt keine Ruhe ein: ${[...laufend].map(q => `${q.method()} ${new URL(q.url()).pathname}`).join(', ')}`)
}
const seitenfehler = []
seite.on('pageerror', f => seitenfehler.push(String(f)))
const zahl = (pfad, methode) => anfragen.filter(q => q.pfad === pfad && (!methode || q.methode === methode)).length

const bild = async name => {
  if (!BILDER) return
  await seite.screenshot({ path: `${BILDER}/${name}.png`, fullPage: true }).catch(() => {})
}
const da = (auswahl, ms = 15000) => seite.waitForSelector(auswahl, { timeout: ms }).then(() => true, () => false)
const weg = (auswahl, ms = 15000) => seite.waitForSelector(auswahl, { state: 'detached', timeout: ms }).then(() => true, () => false)
const B = name => `[data-geraet="${name}"]`
const text = auswahl => seite.locator(auswahl).first().innerText().then(t => t.trim(), () => '')
const anzahl = auswahl => seite.locator(auswahl).count()
/** Welcher der fünf Bildschirme steht da? */
const bildschirmVon = fenster => fenster.evaluate(() =>
  document.querySelector('[data-geraet="laedt"],[data-geraet="koppeln"],[data-geraet="gesperrt"],[data-geraet="offen"],[data-geraet="stoerung"]')
    ?.getAttribute('data-geraet') ?? '-')
const bildschirm = () => bildschirmVon(seite)
const ohneKind = async () => {
  const html = await seite.content()
  return !html.includes(NACHNAME) && !html.includes('Anni') && !html.includes('Bodo') && !html.includes('Cleo')
}
/** Die Seite geht in den Hintergrund oder kommt zurück — das Ereignis, das ein Browser dabei auslöst. */
const sichtbarkeit = (zustand, fenster = seite) => fenster.evaluate(z => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => z })
  document.dispatchEvent(new Event('visibilitychange'))
}, zustand)
const merker = () => seite.evaluate(name => window.localStorage.getItem(name), MERKER)
/** Auf die Antwort einer bestimmten Anfrage warten, während `tun` sie auslöst. */
async function antwortAuf(pfad, tun, methode, ms = 15000) {
  await ruhe(1)
  const kommt = seite.waitForResponse(a => new URL(a.url()).pathname === pfad && (!methode || a.request().method() === methode), { timeout: ms })
    .then(async a => ({ status: a.status(), body: await a.json().catch(() => ({})), kopf: a.request().headers()[KOPF] ?? null }), () => null)
  await tun()
  return kommt
}
/** Vom gesperrten Bildschirm aus: Namen antippen, PIN tippen, Enter. */
async function pinEingeben(employeeId, pin) {
  await seite.locator(`[data-geraet-name="${employeeId}"]`).click()
  await da(B('pinfeld'))
  await seite.keyboard.type(pin)
  return antwortAuf('/api/geraet/entsperren', () => seite.keyboard.press('Enter'))
}
/** Den gesperrten Bildschirm mit den Namen herstellen, was immer gerade dasteht. */
async function sperrbild() {
  if (await bildschirm() === 'offen') {
    await seite.reload()                       // ein offenes Kinderblatt läge sonst über dem Knopf
    await da(`${B('offen')},${B('gesperrt')}`)
    if (await bildschirm() === 'offen') await seite.locator(B('fertig')).click()
  }
  await da(B('gesperrt'))
  if (await anzahl(B('pinfeld')) > 0) await seite.locator('[data-geraet-taste="anders"]').click()
  await da('[data-geraet-name]')
}
/** Der Zustand, den die meisten Abschnitte brauchen: die offene Liste, entsperrt von dieser Person, ohne Altlast an der PIN. */
async function offenMit(employeeId, pin) {
  await sperrbild()
  await pinsZurueck()
  const a = await pinEingeben(employeeId, pin)
  if (a?.status !== 200 || !(await da(B('offen')))) throw new Error(`Entsperren mit der richtigen PIN ging nicht: ${JSON.stringify(a)}`)
  await da('[data-kita="liste"]')
}

// ══ 1. Ein Tablet ohne Kopplung ═════════════════════════════════════════════
console.log('\n=== 1. Ein Tablet, das noch kein Gerät ist ===')
{
  /*
   * Bis zu drei Anläufe — aber nur, solange das Gerüst der Seite gar nicht angelaufen ist (`window.next` fehlt).
   * Auf einem frisch gestarteten ENTWICKLUNGSSERVER wird die Seite beim ersten Abruf erst übersetzt; der Browser
   * bekommt dann gelegentlich Skripte, die geladen sind und nie loslaufen: kein Fehler in der Konsole, keine
   * gescheiterte Anfrage, die Seite bleibt beim Bild des Servers („wird geladen") stehen. Am 11.12.2026 in vier
   * von acht ersten Abrufen so gesehen und Anfrage für Anfrage mitgeschrieben; jeder zweite Abruf ging. (Dieselbe
   * Erfahrung steht in `kita-edition.mjs` bei der Anmeldung.) Ein gebauter Server — so läuft die Gesamtkette, so
   * läuft es live — übersetzt nichts mehr.
   * Eine Seite, die LÄUFT und trotzdem nichts zeigt, bekommt keinen zweiten Anlauf: Sie wird am Check darunter rot.
   */
  for (let anlauf = 1; anlauf <= 3; anlauf++) {
    await seite.goto(`${BASIS}/geraet`, { waitUntil: 'domcontentloaded', timeout: 90000 })
    const laeuft = await seite.waitForFunction(() => typeof window.next !== 'undefined', null, { timeout: 15000 }).then(() => true, () => false)
    if (laeuft) break
    console.log(`  (Anlauf ${anlauf}: Das Gerüst der Seite ist nicht angelaufen — die Seite wird noch einmal geladen.)`)
  }
  check('/geraet zeigt — ohne jede Anmeldung — das Feld für den Code', await da(B('koppeln'), 60000))
  const kopf = await seite.evaluate(() => ({
    robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '',
    referrer: document.querySelector('meta[name="referrer"]')?.getAttribute('content') ?? '',
  }))
  check('Die Seite will in keine Suchmaschine und gibt ihre Adresse nicht weiter', /noindex/.test(kopf.robots) && /nofollow/.test(kopf.robots) && kopf.referrer === 'no-referrer', JSON.stringify(kopf))
  check('Von „war einmal ein Gerät" steht nichts da', await anzahl(B('nicht-mehr')) === 0)
  await bild('1-koppeln')

  const feld = seite.locator('input[name="geraet-code"]')
  await feld.pressSequentially('a0bo1ci-defgh')
  check('Das Feld schreibt groß, setzt den Strich — und lässt 0, O, 1 und I nicht hinein', await feld.inputValue() === 'ABCD-EFGH', await feld.inputValue())
  await feld.fill('ABCD')
  check('Mit einem halben Code lässt sich nicht koppeln: Der Knopf ist gesperrt', await seite.locator(B('koppeln-senden')).isDisabled())

  await feld.fill('ZZZZ-ZZZZ')
  let a = await antwortAuf('/api/geraet/koppeln', () => seite.locator(B('koppeln-senden')).click())
  await da(B('meldung'))
  check('Ein falscher Code: Der Satz des Servers steht da, Wort für Wort',
    a?.status === 403 && await text(B('meldung')) === a.body.error && /^Dieser Code gilt nicht \(mehr\)\./.test(a.body.error ?? ''), `${JSON.stringify(a)} · „${await text(B('meldung'))}"`)
  ADRESSE = (await prisma.anmeldeversuch.findFirst({ where: { art: 'adresse', createdAt: { gte: start } }, orderBy: { createdAt: 'desc' } }))?.kennung ?? null
  check('… das Tablet ist weiter kein Gerät: kein Keks, derselbe Bildschirm',
    await bildschirm() === 'koppeln' && !(await ctx.cookies()).some(c => c.name === KEKS))

  await feld.fill(code.toLowerCase())
  check('Den Code klein getippt schreibt das Feld groß', await feld.inputValue() === code, await feld.inputValue())
  a = await antwortAuf('/api/geraet/koppeln', () => feld.press('Enter'))
  check('Der richtige Code koppelt (200) — und der gesperrte Bildschirm erscheint', a?.status === 200 && await da(B('gesperrt')), JSON.stringify(a))
  check('Darauf stehen die Gruppe, das Gerät und das Haus', await text(B('gruppe')) === GRUPPE && (await text(B('gesperrt'))).includes(`${GERAET} · ${HAUS}`), await text(B('gesperrt')))
  const kekse = await ctx.cookies()
  const keks = kekse.find(c => c.name === KEKS)
  check('Der Browser trägt jetzt den Keks des Geräts — für Skripte unlesbar, nur für diese Seite',
    !!keks && keks.httpOnly === true && keks.sameSite === 'Strict', JSON.stringify(keks ?? null).slice(0, 200))
  check('… und sonst keinen: keine Anmeldung, keine Marke eines Entsperrens', kekse.map(c => c.name).join() === KEKS, kekse.map(c => c.name).join())
  check('Noch hat niemand eine PIN: Das steht da — statt einer leeren Liste von Namen',
    await anzahl(B('niemand')) === 1 && await anzahl('[data-geraet-name]') === 0, await text(B('gesperrt')))
}

// ══ 2. Die Namen und die PIN ════════════════════════════════════════════════
console.log('\n=== 2. Die Namen und die PIN ===')
{
  for (const [sitzung, pin] of [[f1, PIN1], [f2, PIN2]]) {
    r = await sende(sitzung, '/api/kita/pin', 'PUT', { pin })
    if (r.status !== 200) throw new Error(`Die PIN ließ sich nicht festlegen: ${zeig(r)}`)
  }
  await sperrbild()
  await antwortAuf('/api/geraet', () => sichtbarkeit('visible'))
  await da('[data-geraet-name]')
  const namen = await seite.locator('[data-geraet-name]').allInnerTexts()
  check('Sobald zwei eine PIN haben, stehen genau ihre Namen da — abgekürzt', namen.join('|') === 'Greta F.|Hakan Z.', namen.join('|'))
  check('Auf dem gesperrten Bildschirm steht kein Kind', await ohneKind())
  check('… und die Seite hat bis hierher nichts von der Kita-Edition gefragt außer dem Gerät selbst',
    anfragen.every(q => q.pfad === '/api/geraet' || q.pfad === '/api/geraet/koppeln'), JSON.stringify([...new Set(anfragen.map(q => q.pfad))]))
  await bild('2-gesperrt')

  await seite.locator(`[data-geraet-name="${F1}"]`).click()
  check('Greta antippen: das Ziffernfeld, mit ihrem Namen', await da(B('pinfeld')) && (await text(B('pinfeld'))).startsWith('PIN von Greta F.'), await text(B('pinfeld')))
  const punkte = () => seite.locator(B('pin-punkte')).getAttribute('data-anzahl')
  for (const z of ['1', '3', '5']) await seite.locator(`[data-geraet-taste="${z}"]`).click()
  check('Drei Ziffern getippt: drei Punkte — und entsperren lässt sich noch nicht', await punkte() === '3' && await seite.locator(B('entsperren')).isDisabled(), `${await punkte()}`)
  await seite.locator('[data-geraet-taste="zurueck"]').click()
  check('„Zurück" nimmt die letzte Ziffer weg', await punkte() === '2', `${await punkte()}`)
  for (const z of ['5', '7']) await seite.locator(`[data-geraet-taste="${z}"]`).click()

  let a = await antwortAuf('/api/geraet/entsperren', () => seite.locator(B('entsperren')).click())
  await da(B('meldung'))
  check('Eine falsche PIN: der Satz des Servers („Noch 4 Versuche …") — das Feld ist leer, der Name bleibt',
    a?.status === 403 && await text(B('meldung')) === a.body.error && /Noch 4 Versuche/.test(a.body.error ?? '') && await punkte() === '0' && await anzahl(B('pinfeld')) === 1,
    `${JSON.stringify(a)} · „${await text(B('meldung'))}"`)
  check('Am Server ist ein Fehlversuch gezählt', (await pinVon(F1))?.fehlversuche === 1, `${(await pinVon(F1))?.fehlversuche}`)

  // Zweimal im selben Augenblick: Der Knopf ist dann noch nicht neu gezeichnet, also noch nicht gesperrt.
  for (const z of FALSCH) await seite.locator(`[data-geraet-taste="${z}"]`).click()
  const vorher = zahl('/api/geraet/entsperren')
  a = await antwortAuf('/api/geraet/entsperren', () => seite.evaluate(auswahl => {
    const knopf = document.querySelector(auswahl)
    knopf.click(); knopf.click()
  }, B('entsperren')))
  await da(B('meldung'))
  await warte(500)
  check('Zweimal im selben Augenblick getippt ist EINE Anfrage', zahl('/api/geraet/entsperren') === vorher + 1, `${zahl('/api/geraet/entsperren') - vorher}`)
  check('… und EIN gezählter Versuch: zwei, nicht drei', (await pinVon(F1))?.fehlversuche === 2 && /Noch 3 Versuche/.test(a?.body.error ?? ''), `${(await pinVon(F1))?.fehlversuche} · ${a?.body.error}`)
  await bild('3-falsche-pin')

  await seite.locator('[data-geraet-taste="anders"]').click()
  check('„Jemand anders" führt zurück zu den Namen', await anzahl(B('pinfeld')) === 0 && await anzahl('[data-geraet-name]') === 2)

  a = await pinEingeben(F1, PIN1)
  check('Die richtige PIN, über die Tastatur getippt: Die Liste geht auf', a?.status === 200 && await da(B('offen')), JSON.stringify(a))
  check('Oben steht, wer entsperrt hat', await text(B('wer')) === 'Entsperrt von Greta F.', await text(B('wer')))
  check('Der Hinweis nennt die zwei falschen Versuche unter ihrem Namen', (await text(B('hinweis'))).includes('unter deinem Namen 2-mal eine falsche PIN'), await text(B('hinweis')))
  await da('[data-kita="liste"]')
  await bild('4-offen')
  await seite.locator(`${B('hinweis')} button`).click()
  check('„Gelesen" nimmt den Hinweis weg', await weg(B('hinweis'), 3000))
  const k = (await ctx.cookies()).map(c => c.name).sort().join()
  check('Der Browser trägt jetzt zusätzlich die Marke des Entsperrens — und weiter keine Anmeldung', k === [KEKS, OFFEN].sort().join(), k)
}

// ══ 3. Die Liste am Gerät ═══════════════════════════════════════════════════
console.log('\n=== 3. Die Liste am Gerät ===')
{
  await offenMit(F1, PIN1)
  const liste = await text('[data-kita="liste"]')
  check('Es ist die Liste der Gruppe des Geräts', await text('[data-kita="gruppenname"]') === GRUPPE && await text(B('gruppe')) === GRUPPE, await text('[data-kita="gruppenname"]'))
  check('Mit ihren beiden Kindern — und ohne das Kind der Gruppe nebenan', liste.includes('Anni') && liste.includes('Bodo') && !liste.includes('Cleo'), liste.slice(0, 200))
  const spur = await zugriffe({ art: 'liste' })
  check('Im Zugriffsprotokoll steht das Öffnen der Liste unter Gretas Namen, an diesem Gerät',
    spur.length >= 1 && spur.every(s => s.userId === uF1.id && s.unitId === G1), JSON.stringify(spur.map(s => [s.art, s.userId])))

  const a = await antwortAuf('/api/kita/aufenthalt', () => seite.locator(`[data-kind="${anni}"] [data-kita="kommt"]`).click())
  await da(`[data-kind="${anni}"][data-stand="da"]`)
  const eintrag = await prisma.kindAufenthalt.findFirst({ where: { kindId: anni, datum: heute } })
  check('Ein Kind als gekommen eintragen: Es steht unter Gretas Namen in der Tabelle', (a?.status ?? 500) < 300 && eintrag?.kommenVon === uF1.id && eintrag?.unitId === G1, `${JSON.stringify(a)} · ${JSON.stringify(eintrag)}`.slice(0, 300))

  await seite.locator(`[data-kind="${bodo}"] [data-kita="kindname"]`).click()
  await da('[data-kita="kindblatt"]')
  await antwortAuf(`/api/kita/kinder/${bodo}/kontakte`, () => seite.locator('[data-kita="kontakte"]').click())
  await da('[data-kita="kontaktliste"]')
  const kontakte = await zugriffe({ art: 'kontakte' })
  check('Das Blatt eines Kindes zeigt, wer abholen darf — und das Nachsehen steht mit Kind und Namen im Protokoll',
    (await text('[data-kita="kontaktliste"]')).includes('Oma Tabletbrowser') && kontakte.length === 1 && kontakte[0].kindId === bodo && kontakte[0].userId === uF1.id,
    `${(await text('[data-kita="kontaktliste"]')).slice(0, 120)} · ${JSON.stringify(kontakte.map(s => [s.kindId, s.userId]))}`)
}

// ══ 4. „Fertig" ═════════════════════════════════════════════════════════════
console.log('\n=== 4. „Fertig" ===')
{
  await offenMit(F1, PIN1)
  await antwortAuf('/api/geraet/sperren', () => seite.locator(B('fertig')).click())
  check('„Fertig": der gesperrte Bildschirm mit den Namen', await da(B('gesperrt')) && await anzahl('[data-geraet-name]') === 2)
  check('Auf der Seite steht kein Kind mehr', await ohneKind())
  let z = await zeile()
  check('Am Server steht niemand mehr an der Zeile des Geräts', z.entsperrtVon === null && z.entsperrtBis === null && z.entsperrtHash === null, JSON.stringify([z.entsperrtVon, z.entsperrtBis]))
  check('Von „von selbst gesperrt" steht nichts da — es war von Hand', await anzahl(B('von-selbst')) === 0)
  await seite.reload()
  check('Neu laden: weiter gesperrt', await da(B('gesperrt')) && await ohneKind())

  await pinsZurueck()
  const a = await pinEingeben(F2, PIN2)
  check('Die Kollegin entsperrt: Jetzt steht IHR Name oben', a?.status === 200 && await da(B('offen')) && await text(B('wer')) === 'Entsperrt von Hakan Z.', `${JSON.stringify(a)} · ${await text(B('wer'))}`)
  check('Unter ihrem Namen wurde nichts Falsches versucht: kein Hinweis', await anzahl(B('hinweis')) === 0)
  // Die Ursache vor ihrer Folge: Bliebe der Merker stehen, machte das Neuladen gleich darunter nicht wieder auf.
  check('Mit der PIN ist der Merker „hier wurde gesperrt" im Browser gelöscht', await merker() === null, `${await merker()}`)
  await da('[data-kita="liste"]')
  await ruhe()
  const vorher = (await zeile()).entsperrtBis?.getTime() ?? 0
  const ab = anfragen.length
  await seite.reload()
  check('Neu laden, während offen ist: Die Liste steht wieder da, ohne PIN — unter demselben Namen',
    await da(B('offen')) && await da('[data-kita="liste"]') && await text(B('wer')) === 'Entsperrt von Hakan Z.', `${await bildschirm()} · ${await text(B('wer'))}`)
  await ruhe()
  z = await zeile()
  check('… am Server hat sich dabei nichts geändert: dieselbe Person', z.entsperrtVon === F2, `${z.entsperrtVon}`)
  // Ein Browser, der die Seite von selbst neu lädt (Kiosk-Browser, ein Tablet beim Aufwecken), hielte das Gerät sonst für immer offen.
  const danach = anfragen.slice(ab).filter(q => q.pfad.startsWith('/api/kita/'))
  check('Das Neuladen ist keine Berührung: Die Liste lädt dabei „still"', danach.length >= 1 && danach.every(q => q.kopf === 'still' && q.methode === 'GET'), JSON.stringify(danach))
  check('… und am Server ist nichts verlängert: dieselbe Frist wie vor dem Neuladen', vorher > 0 && z.entsperrtBis?.getTime() === vorher, `${vorher} → ${z.entsperrtBis?.getTime()}`)
  const a2 = await antwortAuf('/api/kita/gruppe', () => seite.locator('button[aria-label="Liste neu laden"]').click())
  await ruhe()
  const spaeter = (await zeile()).entsperrtBis?.getTime() ?? 0
  check('GEGENPROBE: Die erste Berührung danach zählt — die Anfrage geht mit „1" hinaus und verlängert', a2?.status === 200 && a2.kopf === '1' && spaeter > vorher, `${JSON.stringify(a2).slice(0, 80)} · ${vorher} → ${spaeter}`)
}

// ══ 5. „Fertig" ohne Netz ═══════════════════════════════════════════════════
console.log('\n=== 5. „Fertig", während das Tablet kein Netz hat ===')
{
  await offenMit(F2, PIN2)
  // Erst bleibt die Anfrage ohne Antwort (so sieht „kein Netz" in den ersten Sekunden aus), dann scheitert sie.
  let haengt = null
  await ctx.route('**/api/geraet/sperren', weg => { haengt = weg })
  await seite.locator(B('fertig')).click()
  check('Der Bildschirm ist sofort zu — bevor der Server geantwortet hat', await da(B('gesperrt'), 3000) && await ohneKind() && await bisGilt(async () => !!haengt))
  await haengt?.abort()
  await ctx.unroute('**/api/geraet/sperren')
  await ctx.route('**/api/geraet/sperren', weg => weg.abort())
  await warte(800)
  let z = await zeile()
  check('Der Server weiß davon nichts: Für ihn ist das Gerät offen', z.entsperrtVon === F2 && z.entsperrtBis > new Date(), JSON.stringify([z.entsperrtVon, z.entsperrtBis]))
  check('Der Browser merkt sich, dass hier gesperrt wurde', await merker() === '1', `${await merker()}`)

  let a = await antwortAuf('/api/geraet', () => sichtbarkeit('visible'))
  await warte(500)
  check('Die Auskunft des Servers „offen" macht den Bildschirm nicht wieder auf', a?.body.entsperrt === true && await bildschirm() === 'gesperrt' && await ohneKind(), `${JSON.stringify(a).slice(0, 160)} · ${await bildschirm()}`)

  // Gefragt wird nicht nur, was am Ende dasteht, sondern ob die Seite seit dem Neuladen IRGENDETWAS von der Liste
  // geholt hat. Der Entwicklungsserver lässt die Seite beim Laden zweimal nach dem Stand fragen, der fertige Bau
  // einmal: Öffnete die erste Auskunft die Liste, schlösse die zweite sie dort gleich wieder — der Bildschirm
  // stünde am Ende richtig da, und die Namen der Kinder wären doch einen Augenblick zu sehen gewesen (X234 blieb
  // so unbemerkt, solange dieser Check nur den Bildschirm ansah).
  const abNeuladen = anfragen.length
  a = await antwortAuf('/api/geraet', () => seite.reload())
  await da(B('gesperrt'))
  await warte(500)
  await ruhe()
  const geholt = anfragen.slice(abNeuladen).filter(q => q.pfad.startsWith('/api/kita/'))
  check('Auch nach einem Neuladen nicht, auch nicht für einen Augenblick — anders als in Abschnitt 4, wo niemand gesperrt hatte',
    a?.body.entsperrt === true && geholt.length === 0 && await bildschirm() === 'gesperrt' && await ohneKind(),
    `${JSON.stringify(a).slice(0, 160)} · ${await bildschirm()} · von der Liste geholt: ${JSON.stringify(geholt)}`)
  check('Solange das Sperren den Server nicht erreicht, bleibt das Gerät für ihn offen', (await zeile()).entsperrtVon === F2)

  await ctx.unroute('**/api/geraet/sperren')
  const vorher = zahl('/api/geraet/sperren')
  await antwortAuf('/api/geraet/sperren', () => sichtbarkeit('visible'))
  check('Ist das Netz wieder da, holt die Seite das Sperren von selbst nach: Am Server steht niemand mehr an der Zeile',
    await bisGilt(async () => (await zeile()).entsperrtVon === null) && zahl('/api/geraet/sperren') === vorher + 1, `${(await zeile()).entsperrtVon} · ${zahl('/api/geraet/sperren') - vorher}`)

  await pinsZurueck()
  a = await pinEingeben(F1, PIN1)
  check('Nach der nächsten PIN ist der Merker gelöscht', a?.status === 200 && await da(B('offen')) && await merker() === null, `${await merker()}`)
}

// ══ 6. Fünf Minuten ═════════════════════════════════════════════════════════
console.log('\n=== 6. Fünf Minuten nach der letzten Berührung ===')
{
  const ZEICHEN = '/api/kita/gruppe/lebenszeichen'
  await offenMit(F1, PIN1)
  const z0 = zahl(ZEICHEN)
  await seite.clock.fastForward(31_000)
  await warte(600)
  check('Ohne Berührung schickt die Seite kein Lebenszeichen — auch nach einer halben Minute nicht', zahl(ZEICHEN) === z0, `${zahl(ZEICHEN) - z0}`)

  await bisIn(60_000)
  let a = await antwortAuf(ZEICHEN, () => seite.locator(B('gruppe')).click())
  check('Die erste Berührung danach: genau EIN Lebenszeichen — als Anfrage, die jemand ausgelöst hat',
    a?.status === 200 && a.kopf === '1' && zahl(ZEICHEN) === z0 + 1, `${JSON.stringify(a)} · ${zahl(ZEICHEN) - z0}`)
  check('… und der Server stellt wieder auf fünf Minuten', await rest() > 4 * 60_000, `${await rest()} ms`)

  for (let n = 0; n < 10; n++) await seite.locator(B('gruppe')).click()
  // Zwanzig Sekunden weiter, nicht nur einen Augenblick: Mit einem Abstand von EINER Sekunde statt dreißig ginge das
  // zweite Lebenszeichen eine Sekunde nach dem ersten hinaus — und alle Zahlen danach stimmten trotzdem (X239 blieb
  // so unbemerkt, solange dieser Check nur 0,6 Sekunden wartete).
  await seite.clock.fastForward(20_000)
  await warte(600)
  check('Zehn Berührungen in derselben halben Minute: kein weiteres — auch zwanzig Sekunden später nicht', zahl(ZEICHEN) === z0 + 1, `${zahl(ZEICHEN) - z0}`)
  a = await antwortAuf(ZEICHEN, () => seite.clock.fastForward(11_000))
  await warte(300)
  check('Am Ende der halben Minute werden sie nachgemeldet: genau eines', a?.status === 200 && zahl(ZEICHEN) === z0 + 2, `${JSON.stringify(a)} · ${zahl(ZEICHEN) - z0}`)
  check('Für den Server läuft die Frist jetzt noch gut vier Minuten', await rest() > 4 * 60_000, `${await rest()} ms`)

  await seite.clock.fastForward(240_000)
  await warte(400)
  // (Die Einzelheit zählt nur — `text()` wartete auf die Ansage, eine halbe Minute lang, und die Uhr der Seite liefe dabei weiter.)
  check('Eine Minute vor dem Ende steht noch keine Ansage da', await bildschirm() === 'offen' && await anzahl(B('frist')) === 0, `${await anzahl(B('frist'))}`)
  await seite.clock.fastForward(35_000)
  await da(B('frist'), 3000)
  check('In der letzten halben Minute sagt die Seite an, wann sie sperrt', /^Sperrt in 2[0-5] s$/.test(await text(B('frist'))), await text(B('frist')))
  check('Die Ansage ist kein Lebenszeichen: Es bleibt bei zweien', zahl(ZEICHEN) === z0 + 2, `${zahl(ZEICHEN) - z0}`)
  await bild('5-ansage')

  const sperren0 = zahl('/api/geraet/sperren')
  await seite.clock.fastForward(30_000)
  check('Ist die Zeit um, sperrt die Seite von selbst — und sagt es', await da(B('gesperrt'), 5000) && await anzahl(B('von-selbst')) === 1 && await ohneKind(), await bildschirm())
  check('Sie sagt es auch dem Server, dessen eigene Frist noch liefe: Dort steht niemand mehr an der Zeile',
    await bisGilt(async () => (await zeile()).entsperrtVon === null) && zahl('/api/geraet/sperren') === sperren0 + 1, `${(await zeile()).entsperrtVon} · ${zahl('/api/geraet/sperren') - sperren0}`)
  await bild('6-von-selbst')
}

// ══ 7. Aufwecken ist keine Berührung ════════════════════════════════════════
console.log('\n=== 7. Aufwecken ist keine Berührung ===')
{
  const LISTE = '/api/kita/gruppe'
  await offenMit(F2, PIN2)
  await bisIn(60_000)
  await sichtbarkeit('hidden')
  check('Geht die Seite in den Hintergrund, ist die Liste abgedeckt', await da(B('abdeckung'), 3000))
  let a = await antwortAuf(LISTE, () => sichtbarkeit('visible'))
  check('Zurück im Vordergrund ist die Abdeckung weg', await weg(B('abdeckung'), 3000) && await bildschirm() === 'offen')
  check('Die Liste lädt dabei neu — als Anfrage, die niemand ausgelöst hat („still")', a?.status === 200 && a.kopf === 'still', JSON.stringify(a).slice(0, 120))
  await warte(500)
  check('… und am Server ist nichts verlängert: Es bleibt bei der einen Minute', await rest() < 61_000 && await rest() > 0, `${await rest()} ms`)

  a = await antwortAuf(LISTE, () => seite.locator('button[aria-label="Liste neu laden"]').click())
  check('GEGENPROBE: Der Knopf „neu laden" ist eine Berührung — die Anfrage geht mit „1" hinaus und verlängert auf fünf Minuten',
    a?.status === 200 && a.kopf === '1' && await rest() > 4 * 60_000, `${JSON.stringify(a).slice(0, 120)} · ${await rest()} ms`)

  // Ein offenes Kinderblatt liegt in einem Fenster ÜBER der Seite (Ebene 9999) — die Abdeckung muss darüber liegen.
  await seite.locator(`[data-kind="${bodo}"] [data-kita="kindname"]`).click()
  await da('[data-kita="kindblatt"]')
  const mitte = () => seite.evaluate(() => {
    const e = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)
    return e?.closest('[data-geraet="abdeckung"]') ? 'abdeckung' : 'anderes'
  })
  check('Ein Kinderblatt ist offen — in der Mitte des Bildschirms liegt nicht die Abdeckung', await mitte() === 'anderes' && await anzahl('[data-kita="kindblatt"]') === 1)
  await sichtbarkeit('hidden')
  await da(B('abdeckung'), 3000)
  check('Im Hintergrund liegt die Abdeckung auch über dem offenen Kinderblatt', await mitte() === 'abdeckung', await mitte())
  await sichtbarkeit('visible')
  check('Zurück im Vordergrund ist das Blatt wieder zu sehen', await weg(B('abdeckung'), 3000) && await mitte() === 'anderes' && await anzahl('[data-kita="kindblatt"]') === 1)

  // Was die Seite dabei von selbst lädt, verlängert auch IHRE Frist nicht: Sie rechnet mit dem Rest, den der Server nennt.
  for (const [wie, tun] of [
    ['Aufgeweckt', async () => { await sichtbarkeit('hidden'); await antwortAuf(LISTE, () => sichtbarkeit('visible')) }],
    ['Neu geladen', async () => { await seite.reload(); await da('[data-kita="liste"]') }],
  ]) {
    await offenMit(F2, PIN2)
    await ruhe()
    await bisIn(60_000)
    await tun()
    await ruhe()
    const steht = await bildschirm() === 'offen' && await anzahl(B('abdeckung')) === 0
    await seite.clock.fastForward(61_000)
    const zu = await da(B('gesperrt'), 5000)
    check(`${wie}, während der Server noch eine Minute gibt: Die Liste steht da — und nach dieser Minute sperrt die Seite von selbst`,
      steht && zu && await anzahl(B('von-selbst')) === 1 && await ohneKind(), `vorher offen: ${steht} · danach: ${await bildschirm()}`)
  }
}

// ══ 8. Zwei Fenster auf einem Tablet ════════════════════════════════════════
// (Ein zweiter BROWSER mit demselben Gerätekeks, aber ohne die Marke des Entsperrens, ist Sache des Servers —
// `au-kita-gruppengeraet`, Abschnitt 6. Hier geht es um das, was die SEITE tut, wenn sich zwei Fenster die Kekse teilen.)
console.log('\n=== 8. Zwei Fenster auf einem Tablet ===')
{
  await offenMit(F1, PIN1)
  const zweites = await ctx.newPage()
  await zweites.goto(`${BASIS}/geraet`, { waitUntil: 'domcontentloaded' })
  const auf = await zweites.waitForSelector(B('offen'), { timeout: 20000 }).then(() => true, () => false)
  check('Ein zweites Fenster, geöffnet, während das erste offen ist: Es zeigt die Liste auch — unter demselben Namen',
    auf && (await zweites.locator(B('wer')).innerText().catch(() => '')).trim() === 'Entsperrt von Greta F.', await bildschirmVon(zweites))

  await zweites.locator(B('fertig')).click()
  await zweites.waitForSelector(B('gesperrt'), { timeout: 5000 }).catch(() => undefined)
  await bisGilt(async () => (await zeile()).entsperrtVon === null)
  let a = await antwortAuf('/api/kita/gruppe', () => seite.locator('button[aria-label="Liste neu laden"]').click())
  check('Sperrt eines, ist beim nächsten Tippen auch das andere zu (423) — ohne ein Kind auf dem Bildschirm',
    a?.status === 423 && a.body.code === 'GERAET_GESPERRT' && await da(B('gesperrt'), 5000) && await ohneKind(), `${JSON.stringify(a).slice(0, 140)} · ${await bildschirm()}`)

  await pinsZurueck()
  await da('[data-geraet-name]')
  a = await pinEingeben(F2, PIN2)
  check('Im ersten Fenster entsperrt die Kollegin (200)', a?.status === 200 && await da(B('offen')), JSON.stringify(a))
  const auskunft = zweites.waitForResponse(q => new URL(q.url()).pathname === '/api/geraet', { timeout: 15000 }).then(q => q.json(), () => null)
  await sichtbarkeit('visible', zweites)
  const sagt = await auskunft
  await warte(500)
  check('Das zweite bleibt gesperrt, bis dort jemand seine PIN eingibt — obwohl der Server das Gerät für diesen Browser offen nennt',
    sagt?.entsperrt === true && await bildschirmVon(zweites) === 'gesperrt' && !(await zweites.content()).includes('Anni'), `${JSON.stringify(sagt).slice(0, 120)} · ${await bildschirmVon(zweites)}`)
  await zweites.close()
}

// ══ 9. Die PIN ruht ═════════════════════════════════════════════════════════
console.log('\n=== 9. Zu viele falsche Versuche ===')
{
  await sperrbild()
  await pinsZurueck()
  await prisma.kitaPin.update({ where: { employeeId: F2 }, data: { fehlversuche: 4 } })
  const a = await pinEingeben(F2, FALSCH)
  await da('[data-geraet-name]')
  check('Der fünfte falsche Versuch: Die PIN ruht (423) — die Seite führt zurück zu den Namen und zeigt den Satz des Servers',
    a?.status === 423 && a.body.code === 'PIN_PAUSE' && await anzahl(B('pinfeld')) === 0 && await text(B('meldung')) === a.body.error && /ruht bis \d\d:\d\d Uhr/.test(a.body.error ?? ''),
    `${JSON.stringify(a)} · „${await text(B('meldung'))}"`)
  check('Offen ist dabei nichts', await bildschirm() === 'gesperrt' && (await zeile()).entsperrtVon === null)
  await pinsZurueck()
}

// ══ 10. Störungen ═══════════════════════════════════════════════════════════
console.log('\n=== 10. Wenn der Server nicht antwortet ===')
{
  const AUSKUNFT = '**/api/geraet'
  await sperrbild()
  await ctx.route(AUSKUNFT, weg => weg.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"offline"}' }))
  let a = await antwortAuf('/api/geraet', () => sichtbarkeit('visible'))
  await warte(400)
  check('(nachgestellt: 503) Kann der Server einen Augenblick nicht, bleiben die Namen stehen', a?.status === 503 && await bildschirm() === 'gesperrt' && await anzahl('[data-geraet-name]') === 2, await bildschirm())
  await ctx.unroute(AUSKUNFT)

  const SATZ = 'Die Kita-Edition ist für diese Einrichtung nicht eingerichtet.'
  await ctx.route(AUSKUNFT, weg => weg.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ error: SATZ }) }))
  a = await antwortAuf('/api/geraet', () => sichtbarkeit('visible'))
  check('(nachgestellt: 403) Eine Störung, die bleibt, steht da — mit dem Satz des Servers', a?.status === 403 && await da(B('stoerung'), 3000) && await text(B('stoerung-text')) === SATZ, `${await bildschirm()} · ${await text(B('stoerung-text'))}`)
  await bild('7-stoerung')
  await ctx.unroute(AUSKUNFT)
  await antwortAuf('/api/geraet', () => seite.clock.fastForward(15_000))
  check('Die Seite versucht es von selbst wieder: Eine Viertelminute später steht der gesperrte Bildschirm da', await da(B('gesperrt'), 5000) && await anzahl('[data-geraet-name]') === 2, await bildschirm())

  await ctx.route(AUSKUNFT, weg => weg.abort())
  await seite.reload()
  check('Ganz ohne Netz geladen: „Keine Verbindung" und ein Knopf', await da(B('stoerung'), 15000) && await text(B('stoerung-text')) === 'Keine Verbindung — bitte gleich noch einmal versuchen.', await text(B('stoerung-text')))
  await ctx.unroute(AUSKUNFT)
  // Fünf Sekunden: Die Anfrage muss vom KNOPF kommen — von selbst sähe die Seite erst nach einer Viertelminute wieder nach.
  a = await antwortAuf('/api/geraet', () => seite.locator(B('nochmal')).click(), 'GET', 5000)
  check('„Noch einmal versuchen" fragt sofort — und führt zum gesperrten Bildschirm', a?.status === 200 && await da(B('gesperrt'), 5000), JSON.stringify(a).slice(0, 100))
}

// ══ 11. Die Leitung schaltet das Gerät aus ══════════════════════════════════
console.log('\n=== 11. Die Leitung schaltet das Gerät aus ===')
{
  await offenMit(F1, PIN1)
  r = await sende(leitung, `/api/kita/geraete/${geraetId}`, 'DELETE')
  check('Die Leitung schaltet das Gerät aus (200)', r.status === 200 && (await zeile())?.aktiv === false, zeig(r))
  const a = await antwortAuf('/api/kita/gruppe', () => seite.locator('button[aria-label="Liste neu laden"]').click())
  check('Beim nächsten Tippen am Tablet: wieder das Feld für den Code — mit dem Satz, dass es kein Gruppengerät mehr ist',
    a?.status === 401 && a.body.code === 'GERAET_UNBEKANNT' && await da(B('koppeln'), 5000) && await anzahl(B('nicht-mehr')) === 1, `${JSON.stringify(a).slice(0, 140)} · ${await bildschirm()}`)
  check('Auf der Seite steht kein Kind mehr', await ohneKind())
  await bild('8-ausgeschaltet')
}

// ══ 12. Ende ════════════════════════════════════════════════════════════════
console.log('\n=== 12. Was über die ganze Prüfung galt ===')
{
  const ohneKopf = anfragen.filter(q => q.kopf !== '1' && q.kopf !== 'still')
  check(`Jede der ${anfragen.length} Anfragen der Seite an die Kita-Edition und an das Gerät trug den Kopf des Geräts`, anfragen.length > 40 && ohneKopf.length === 0, JSON.stringify(ohneKopf.slice(0, 5)))
  const stille = anfragen.filter(q => q.kopf === 'still')
  // §359 Seit die offene Liste alle halbe Minute nach ihrem Stand fragt, geht auch diese Frage still hinaus. Vorher
  // standen hier zwei Wege — und die Prüfung wurde rot, sobald sie lange genug lief, dass die Liste einmal fragte.
  const STILLE_WEGE = ['/api/geraet', '/api/kita/gruppe', '/api/kita/gruppe/stand']
  check('„Still" gingen nur Auskünfte über das Gerät, das Neuladen der Liste und die Frage nach ihrem Stand hinaus — nie eine Buchung',
    stille.length > 0 && stille.every(q => q.methode === 'GET' && STILLE_WEGE.includes(q.pfad)), JSON.stringify([...new Set(stille.map(q => `${q.methode} ${q.pfad}`))]))
  const zu = antworten.filter(a => a.pfad.startsWith('/api/kita/') && a.status === 403)
  check('Keine Anfrage der Liste ging an einen Weg, den ein Gerät nicht gehen darf (kein 403 unter /api/kita/)', zu.length === 0, JSON.stringify(zu.slice(0, 5)))
  check('Die Seite hat keinen Fehler geworfen', seitenfehler.length === 0, seitenfehler.join(' | ').slice(0, 300))
}

await browser.close()
await endzustand()
console.log('\n=== 13. Aufräumen ===')
check('Von der Prüfung ist nichts übrig: kein Gerät, keine PIN, kein Fehlversuch dieser Verbindung',
  await prisma.kitaGeraet.count({ where: { bezeichnung: { startsWith: MARKE } } }) === 0
  && await prisma.kitaPin.count({ where: { employeeId: { in: [F1, F2] } } }) === 0
  && (ADRESSE === null || await prisma.anmeldeversuch.count({ where: { art: 'adresse', kennung: ADRESSE } }) === 0)
  && await prisma.kind.count({ where: { nachname: NACHNAME } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
