// Nachweis (Browser) §385: die Gruppengeräte auf der Seite der Leitung — und
// die Karte, auf der eine Fachkraft ihre PIN festlegt.
//
//     node pruefungen/browser/kita-geraete-leitung.mjs
//
// WAS DIESE PRÜFUNG ZEIGT
// Seit §383 hat das Tablet seine Seite; benutzen konnte es niemand, weil es
// keine Oberfläche gab, auf der ein Gerät entsteht und eine PIN festgelegt
// wird. Hier geht der ganze Weg einmal durch, mit drei Menschen an drei
// Geräten — und an jeder Stelle steht, was der andere davon sieht:
//
//   • Die Leitung legt ein Gerät an. Abgeschickt wird, was das Formular
//     ZEIGT — auch dort, wo niemand etwas gewählt hat, und auch, wenn nach
//     der Wahl einer Gruppe das Haus gewechselt wurde (hinter dem Feld steht
//     dann noch die alte Wahl).
//   • Sie bekommt einen Code auf einem Blatt: mit Frist, mit der Adresse fürs
//     Tablet. Er steht nur dort; neu geladen ist er fort.
//   • Das Tablet löst ihn ein — und das Blatt der Leitung zeigt von selbst
//     „verbunden". Solange gewartet wird, sieht die Seite alle fünf Sekunden
//     nach; danach nicht mehr.
//   • Die Fachkraft findet auf „Gruppe" eine Zeile für ihre PIN — erst, seit
//     im Haus ein Gerät steht. Die Felder sind keine Passwortfelder, zeigen
//     Punkte, und was die Regeln nicht durchlassen, geht nicht hinaus.
//   • Mit dieser PIN geht das Tablet auf; die Leitung liest „gerade
//     entsperrt", ohne etwas anzuklicken.
//   • Die Leitung entzieht die PIN: mit Rückfrage, und das Tablet ist zu.
//   • Ein neuer Code meldet das verbundene Tablet ab — mit Rückfrage. Unter
//     dem frischen Code steht „wartet", nicht „verbunden".
//   • Läuft ein Code ab, steht es da; das Blatt zählt die Frist selbst mit.
//   • Ausschalten: mit Rückfrage, und das Tablet steht wieder vor dem Feld
//     für den Code.
//   • Das Zugriffsprotokoll des Trägers nennt das Gerät beim Namen.
//
// WAS HIER NACHGESTELLT IST — UND WARUM
//   1. „Zurück auf die Seite" ist das Ereignis, das ein Browser dabei auslöst
//      (`visibilitychange`) — ein Fenster ohne Bildschirm hat keinen
//      Hintergrund.
//   2. In Abschnitt 7 stellt die Prüfung die Frist eines Codes in der Tabelle
//      zurück: Niemand wartet in einer Prüfung eine Viertelstunde auf den
//      Server.
//   3. In Abschnitt 11 läuft die Uhr des BROWSERS vor (`clock.fastForward`).
//      Die Uhr des Servers bleibt echt — das ist dort gerade der Punkt.
//   4. Alle Fenster stehen in einer fremden Zeitzone — einer, in der gerade
//      ein anderer TAG ist als in Berlin (`ZONE`). Uhrzeit und Datum auf den
//      Karten sollen die von Berlin sein, wo auch immer der Rechner steht;
//      in einem Fenster, das selbst auf Berliner Zeit steht, fiele eine
//      Formatierung ohne Zeitzone nicht auf. (Zuerst standen die Fenster in
//      der Zeit des Rechners — und der Läufer der Gegenproben stellt den
//      seinen auf Berlin: Die Gegenprobe „Frist in der Zeit des Rechners"
//      wäre dort nie rot geworden.)
// Der Dienst im Browser (`sw.js`) ist in allen Fenstern abgeschaltet, damit
// die Prüfung jede Anfrage sieht.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (zwei eigene Häuser, eigene Gruppen, Kräfte und
// Zugänge; jeder Abschnitt stellt her, was er braucht), nichts Gedeckeltes
// zählen (genaue Texte, genaue Zahlen von Anfragen), jede Fähigkeit mit
// Gegenprobe.
//
// WAS SIE NICHT PRÜFEN KANN
// Ob ein Passwort-Manager bei den PIN-Feldern etwas anbietet (dafür sind sie
// keine Passwortfelder — dass ein bestimmter Manager deshalb schweigt, zeigt
// kein Fenster ohne Manager). Ein Browser, der `-webkit-text-security` nicht
// kennt. Ein echtes Tablet und ein echtes Telefon.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'
import { BASIS, pruefer, login, hole, sende, tageslaufAbwarten } from '../helfer.mjs'

const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()
const { check, bilanz } = pruefer()

const A = 'demo-kunde-kita2'
const H1 = 'gl-browser-haus', H2 = 'gl-browser-haus2'
const G1 = 'gl-browser-gruppe', G2 = 'gl-browser-gruppe2', G3 = 'gl-browser-gruppe3'
const F1 = 'gl-browser-kraft1', F3 = 'gl-browser-kraft3'
const MARKE = 'gl-browser'
const NACHNAME = 'Leitungsbrowser'
const MAIL = {
  leitung: 'gl-browser-leitung@pruefung.test', traeger: 'gl-browser-traeger@pruefung.test',
  f1: 'gl-browser-f1@pruefung.test', f3: 'gl-browser-f3@pruefung.test',
}
const HAUS = 'Browserhaus Leitung', HAUS2 = 'Browserhaus Zwei'
const IGEL = 'Tabletgruppe Igel', FUCHS = 'Tabletgruppe Fuchs', NEBENAN = 'Tabletgruppe Nebenan'
const GERAET = `Tablet ${IGEL}`            // der Vorschlag der Seite — die Prüfung tippt hier keinen Namen
const PIN = '2580', PIN_NEU = '4711'
const ANLASS = 'gl-browser: das Gruppengerät im Zugriffsprotokoll'
const CODE = /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/

const zeig = antwort => `HTTP ${antwort.status} ${JSON.stringify(antwort.body).slice(0, 220)}`
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const warte = ms => new Promise(f => setTimeout(f, ms))
/** Datum und Uhrzeit, wie die Seite sie schreibt: die von Berlin. */
const tagDE = d => new Date(d).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' })
const uhrDE = d => new Date(d).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' })
/**
 * Die Zeitzone der Fenster: eine, in der JETZT ein anderer Tag ist als in
 * Berlin. Kiritimati ist der Weltzeit vierzehn Stunden voraus — dort ist von
 * Berliner Vormittag bis Mitternacht schon morgen; Pago Pago liegt elf
 * Stunden zurück — dort ist von Mitternacht bis Mittag noch gestern. Eine
 * der beiden passt zu jeder Stunde. Mit einer festen Zone (etwa New York)
 * wäre die Uhrzeit immer eine andere, das Datum aber nur sechs Stunden am
 * Tag: Ein Check, der „Datum von Berlin" heißt, hätte es meist nicht
 * gezeigt.
 */
const START = Date.now()
const tagIn = (zone, d) => new Date(d).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: zone })
const ZONE = ['Pacific/Kiritimati', 'Pacific/Pago_Pago'].find(z => tagIn(z, START) !== tagDE(START))

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { OR: [{ locationId: { in: [H1, H2] } }, { customerId: A, nachname: NACHNAME }] }, select: { id: true },
  })).map(k => k.id)
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaGeraet.deleteMany({ where: { locationId: { in: [H1, H2] } } })
  await prisma.kitaPin.deleteMany({ where: { employeeId: { in: [F1, F3] } } })
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { OR: [{ unitId: { in: [G1, G2, G3] } }, { userId: { in: konten } }] } })
  for (const modell of ['kitaGruppenbestaetigung', 'kitaTagesbelegung', 'kitaBesetzungstag', 'kitaStandort']) {
    await prisma[modell].deleteMany({ where: { locationId: { in: [H1, H2] } } })
  }
  await prisma.planningUnit.deleteMany({ where: { id: { in: [G1, G2, G3] } } })
  await prisma.auditLog.deleteMany({ where: { OR: [{ userId: { in: konten } }, { entityType: { in: ['KitaGeraet', 'KitaPin'] }, customerId: A }] } })
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: { in: [F1, F3] } } })
  await prisma.location.deleteMany({ where: { id: { in: [H1, H2] } } })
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
for (const [id, name] of [[H1, HAUS], [H2, HAUS2]]) {
  await prisma.location.create({ data: { id, customerId: A, name, address: 'Prüfweg 26', city: 'Berlin', state: 'BE', adminId: MARKE } })
}
for (const [id, locationId, name, sortOrder] of [[G1, H1, IGEL, 1], [G2, H1, FUCHS, 2], [G3, H2, NEBENAN, 1]]) {
  await prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder } })
}
for (const [id, name, locationId] of [[F1, 'Greta Fachkraft', H1], [F3, 'Ines Fremdhaus', H2]]) {
  await prisma.employee.create({
    data: { id, name, email: `${id}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId, customerId: A },
  })
}
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
/*
 * Wer hier arbeitet:
 *
 *   die Leitung     sieht EIN Haus (Browserhaus Leitung) und ist selbst keine Person im Team
 *   der Träger      ein eigener Zugang der Träger-Ebene: sieht alle Häuser des Kunden, also auch beide von hier
 *   Greta           Fachkraft im Haus der Leitung — sie legt die PIN fest
 *   Ines            Fachkraft im zweiten Haus, in dem (bis Abschnitt 9) kein Gerät steht
 */
await konto(MAIL.leitung, 'Geräte Browser Leitung', 'admin', { locationId: H1 })
await konto(MAIL.traeger, 'Geräte Browser Träger', 'company')
await konto(MAIL.f1, 'Greta Fachkraft', 'employee', { employeeId: F1, locationId: H1 })
await konto(MAIL.f3, 'Ines Fremdhaus', 'employee', { employeeId: F3, locationId: H2 })

const okun = await login('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const kekse = {}
for (const [wer, mail] of Object.entries(MAIL)) kekse[wer] = await login(mail)

console.log('=== 0. Ausgangslage ===')
const heute = (await hole(kekse.leitung, '/api/kita/uebersicht')).body.tag
check('Die Edition ist an, der Server nennt den Tag des Betriebs', /^\d{4}-\d{2}-\d{2}$/.test(heute ?? ''), `${heute}`)
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung', await tageslaufAbwarten(prisma, A, heute))
const AB = tagPlus(heute, -400)
const anni = (await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname: 'Anni', nachname: NACHNAME, betreuungVon: AB } })).id
await prisma.kindGruppe.create({ data: { kindId: anni, unitId: G1, von: AB } })
check('In beiden Häusern steht kein Gerät, und niemand hat eine PIN',
  await prisma.kitaGeraet.count({ where: { locationId: { in: [H1, H2] } } }) === 0 && await prisma.kitaPin.count({ where: { employeeId: { in: [F1, F3] } } }) === 0)

const geraete = (wo = {}) => prisma.kitaGeraet.findMany({ where: { locationId: { in: [H1, H2] }, ...wo }, orderBy: { createdAt: 'asc' } })
const zeile = id => prisma.kitaGeraet.findUnique({ where: { id } })
const pinVon = employeeId => prisma.kitaPin.findUnique({ where: { employeeId } })
/** Bis zu fünf Sekunden warten, dass etwas in der Tabelle steht. */
async function bisGilt(frage) {
  for (let n = 0; n < 50; n++) {
    if (await frage()) return true
    await warte(100)
  }
  return false
}

// ══ Die Fenster ════════════════════════════════════════════════════════════
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const SCHARF = BILDER ? 2 : 1
const RECHNER = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: SCHARF, locale: 'de-DE', timezoneId: ZONE, serviceWorkers: 'block' }
const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: SCHARF, isMobile: true, hasTouch: true, locale: 'de-DE', timezoneId: ZONE, serviceWorkers: 'block' }
const TABLET = { viewport: { width: 820, height: 1180 }, deviceScaleFactor: SCHARF, hasTouch: true, locale: 'de-DE', timezoneId: ZONE, serviceWorkers: 'block' }

const seitenfehler = []
/**
 * Ein Fenster — angemeldet mit den Keksen einer Sitzung (oder ohne: das Tablet). Es schreibt jede Anfrage an die
 * Kita-Edition und ans Gerät mit, weiß, welche noch unterwegs sind, und beantwortet Rückfragen so, wie es der
 * Abschnitt gerade bestellt hat.
 */
async function fenster(name, art, keks, { uhr = false } = {}) {
  const ctx = await browser.newContext(art)
  ctx.setDefaultTimeout(12000)
  ctx.setDefaultNavigationTimeout(90000)   // ein kalter Entwicklungsserver übersetzt die Seite erst
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('okun_whats_new_v2_location_model', '1')
      for (const r of ['employee', 'admin', 'company', 'okun']) localStorage.setItem(`okun_tour_done_v6:${r}`, '1')
    } catch { /* kein Speicher in diesem Dokument */ }
  })
  if (keks) {
    await ctx.addCookies(keks.split('; ').map(k => ({ name: k.slice(0, k.indexOf('=')), value: k.slice(k.indexOf('=') + 1), url: BASIS })))
  }
  const seite = await ctx.newPage()
  if (uhr) await seite.clock.install()
  const f = { name, ctx, seite, anfragen: [], dialoge: [], rueckfrage: 'ja' }
  const eigen = url => { const p = new URL(url).pathname; return p.startsWith('/api/kita/') || p === '/api/geraet' || p.startsWith('/api/geraet/') }
  const laufend = new Set()
  seite.on('request', q => {
    if (!eigen(q.url())) return
    laufend.add(q)
    const u = new URL(q.url())
    f.anfragen.push({ pfad: u.pathname, frage: u.search, methode: q.method(), rumpf: q.postData() })
  })
  seite.on('requestfinished', q => laufend.delete(q))
  seite.on('requestfailed', q => laufend.delete(q))
  seite.on('framenavigated', fr => { if (fr === seite.mainFrame()) laufend.clear() })
  seite.on('pageerror', e => seitenfehler.push(`${name}: ${String(e).slice(0, 200)}`))
  seite.on('dialog', d => { f.dialoge.push(d.message()); void (f.rueckfrage === 'ja' ? d.accept() : d.dismiss()).catch(() => {}) })

  /** Warten, bis keine Anfrage mehr läuft — und zwar eine Weile lang (`dauer` Blicke im Abstand von 100 ms). */
  f.ruhe = async (dauer = 4) => {
    let still = 0
    for (let n = 0; n < 150 && still < dauer; n++) {
      still = laufend.size === 0 ? still + 1 : 0
      if (still < dauer) await warte(100)
    }
    if (still < dauer) throw new Error(`${name}: Es kehrt keine Ruhe ein: ${[...laufend].map(q => `${q.method()} ${new URL(q.url()).pathname}`).join(', ')}`)
  }
  f.da = (auswahl, ms = 15000) => seite.waitForSelector(auswahl, { timeout: ms }).then(() => true, () => false)
  f.weg = (auswahl, ms = 15000) => seite.waitForSelector(auswahl, { state: 'detached', timeout: ms }).then(() => true, () => false)
  /** Der Text einer Stelle — und ein leerer, wenn es sie nicht gibt: Eine Prüfung soll durchfallen, nicht umfallen. */
  f.text = async auswahl => (await seite.locator(auswahl).count()) ? (await seite.locator(auswahl).first().innerText()).replace(/\s+/g, ' ').trim() : ''
  f.anzahl = auswahl => seite.locator(auswahl).count()
  f.zahl = (pfad, methode) => f.anfragen.filter(q => q.pfad === pfad && (!methode || q.methode === methode)).length
  /** Was auf der Seite zu LESEN ist — nicht ihr Quelltext: In dem stehen Kennungen, in denen jede Ziffernfolge vorkommen kann. */
  f.lesbar = () => seite.evaluate(() => document.body.innerText)
  f.ueberbreit = () => seite.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  /** Auf die Antwort einer bestimmten Anfrage warten, während `tun` sie auslöst. Vorher muss Ruhe sein — sonst gehörte die Antwort zu etwas von vorher. */
  f.antwortAuf = async (pfad, methode, tun, ms = 15000) => {
    await f.ruhe(1)
    const kommt = seite.waitForResponse(a => new URL(a.url()).pathname === pfad && a.request().method() === methode, { timeout: ms })
      .then(async a => ({ status: a.status(), body: await a.json().catch(() => ({})) }), () => null)
    await tun()
    return kommt
  }
  /**
   * Eine Seite laden. Bis zu drei Anläufe — aber nur, solange das Gerüst der Seite gar nicht angelaufen ist
   * (`window.next` fehlt): Ein frisch gestarteter ENTWICKLUNGSSERVER liefert beim ersten Abruf gelegentlich
   * Skripte, die nie loslaufen (so gesehen am 11.12.2026, siehe `kita-gruppengeraet.mjs`). Eine Seite, die
   * LÄUFT und nichts zeigt, bekommt keinen zweiten Anlauf.
   */
  f.oeffne = async pfad => {
    for (let anlauf = 1; anlauf <= 3; anlauf++) {
      await seite.goto(`${BASIS}${pfad}`, { waitUntil: 'domcontentloaded' })
      const laeuft = await seite.waitForFunction(() => typeof window.next !== 'undefined', null, { timeout: 15000 }).then(() => true, () => false)
      if (laeuft) return
      console.log(`  (Anlauf ${anlauf}, ${name}: Das Gerüst der Seite ist nicht angelaufen — die Seite wird noch einmal geladen.)`)
    }
  }
  /** Ein Bild der Stelle, um die es geht — die Einstellungen sind eine lange Seite, und auf einem Bild der ganzen sieht man die Karte nicht. */
  f.bild = async (datei, auswahl) => {
    if (BILDER) await seite.locator(auswahl).first().screenshot({ path: `${BILDER}/${datei}.png` }).catch(() => {})
  }
  /** Die Seite kommt aus dem Hintergrund zurück — das Ereignis, das ein Browser dabei auslöst. */
  f.zurueckAufDieSeite = () => seite.evaluate(() => {
    for (const z of ['hidden', 'visible']) {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => z })
      document.dispatchEvent(new Event('visibilitychange'))
    }
  })
  return f
}

const K = name => `[data-kita="${name}"]`
const KARTE = K('gruppengeraete')
const BLATT = K('geraet-blatt')
const zeileVon = id => `[data-geraetezeile="${id}"]`
/** Zu den Einstellungen der Kita — und warten, bis die Karte der Gruppengeräte GELADEN ist (der Knopf steht erst dann da). */
async function zuDenGeraeten(f, bereich = 'admin') {
  await f.oeffne(`/${bereich}/kita`)
  await f.da('[data-kita-reiter="einstellungen"]', 30000)
  await f.seite.locator('[data-kita-reiter="einstellungen"]').click().catch(() => {})
  const steht = await f.da(`${KARTE} ${K('geraet-hinzu')}`, 30000)
  await f.ruhe()
  return steht
}
/** Zur Seite „Gruppe" der Fachkraft — und warten, bis die Karte für die PIN ihre Auskunft hat. */
async function zurGruppe(f) {
  await f.oeffne('/employee/gruppe')
  await f.da('h1', 30000)
  await bisGilt(async () => f.zahl('/api/kita/pin', 'GET') > 0)
  await f.ruhe()
}
/** Das Tablet koppeln: den Code eintippen, wie er auf dem Blatt steht. */
async function amTabletEintippen(f, code) {
  await f.da('[data-geraet="koppeln"]', 60000)
  await f.seite.locator('input[name="geraet-code"]').fill(code).catch(() => {})
  return f.antwortAuf('/api/geraet/koppeln', 'POST', () => f.seite.locator('input[name="geraet-code"]').press('Enter').catch(() => {}))
}

const lt = await fenster('Leitung', RECHNER, kekse.leitung)
const fk = await fenster('Fachkraft', TELEFON, kekse.f1)
const tb = await fenster('Tablet', TABLET, null)
let r, t

// ══ 1. Ohne Gerät ═══════════════════════════════════════════════════════════
console.log('\n=== 1. Ein Haus ohne Gruppengerät ===')
{
  check('In den Einstellungen der Leitung steht die Karte „Gruppengeräte"', await zuDenGeraeten(lt) && (await lt.text(`${KARTE} h2`)) === 'Gruppengeräte')
  // Die Voraussetzung für jeden Check, der unten „von Berlin" sagt.
  const dort = await lt.seite.evaluate(start => ({
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    tag: new Date(start).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }),
  }), START).catch(() => null)
  check('(Ausgangslage) Das Fenster steht in einer fremden Zeitzone: Dort ist gerade ein anderer Tag als in Berlin',
    !!ZONE && dort?.zone === ZONE && dort.tag !== tagDE(START), `${JSON.stringify(dort)} · Berlin: ${tagDE(START)}`)
  check('Ohne Gerät steht da: noch keines', (await lt.text(K('geraete-leer'))) === 'Noch kein Gruppengerät angelegt.')
  check('… und von PINs steht nichts da — wer keine Tablets hat, muss darüber nichts lesen',
    await lt.anzahl(K('geraete-pins')) === 0 && await lt.anzahl(K('pin-karte')) === 0)

  await zurGruppe(fk)
  const auskunft = fk.anfragen.filter(q => q.pfad === '/api/kita/pin')
  check('Bei der Fachkraft steht auf „Gruppe" nichts von einer PIN: Die Karte hat gefragt — und schweigt, weil im Haus kein Gerät steht',
    auskunft.length > 0 && await fk.anzahl(K('pin-aufschlagen')) === 0 && await fk.anzahl(K('pin-karte')) === 0
    && (await hole(kekse.f1, '/api/kita/pin')).body.geraetImHaus === false, `${auskunft.length} Anfragen`)
}

// ══ 2. Ein Gerät anlegen ════════════════════════════════════════════════════
console.log('\n=== 2. Die Leitung legt ein Gerät an ===')
let geraetId, code1, code2
{
  await lt.seite.locator(K('geraet-hinzu')).click().catch(() => {})
  await lt.da(K('geraet-neu'))
  check('Bei einem einzigen Haus fragt das Formular nicht nach dem Haus', await lt.anzahl('select[name="geraet-ort"]') === 0)
  const feld = lt.seite.locator('select[name="geraet-gruppe"]')
  check('Das Feld für den Gruppenraum zeigt die erste Gruppe des Hauses — zur Wahl stehen seine beiden, nicht die des anderen Hauses',
    await feld.inputValue() === G1 && (await feld.locator('option').allInnerTexts()).join(' | ') === `${IGEL} | ${FUCHS}`, (await feld.locator('option').allInnerTexts()).join(' | '))
  check('Das Feld für den Namen zeigt den Vorschlag dazu', await lt.seite.locator('input[name="geraet-name"]').getAttribute('placeholder') === GERAET)

  // Nichts gewählt, nichts getippt: Abgeschickt wird, was die Felder ZEIGEN.
  r = await lt.antwortAuf('/api/kita/geraete', 'POST', () => lt.seite.locator(K('geraet-anlegen')).click().catch(() => {}))
  const hinaus = lt.anfragen.filter(q => q.pfad === '/api/kita/geraete' && q.methode === 'POST')
  check('Ohne etwas anzufassen angelegt: Genau eine Anfrage ging hinaus — mit der Gruppe, die das Feld zeigte, und dem Vorschlag als Namen',
    r?.status === 201 && hinaus.length === 1 && hinaus[0].rumpf === JSON.stringify({ unitId: G1, bezeichnung: GERAET }), `${JSON.stringify(r)?.slice(0, 120)} · ${hinaus.map(q => q.rumpf).join(' ‖ ')}`)
  const angelegt = await geraete()
  geraetId = angelegt[0]?.id
  check('In der Tabelle steht ein Gerät: in dieser Gruppe, mit diesem Namen', angelegt.length === 1 && angelegt[0].unitId === G1 && angelegt[0].bezeichnung === GERAET && angelegt[0].aktiv === true, JSON.stringify(angelegt.map(g => [g.unitId, g.bezeichnung])))
  if (!geraetId) {
    console.log('✗ Ohne Gerät lässt sich nichts messen.')
    await browser.close(); await endzustand(); await prisma.$disconnect(); process.exit(1)
  }

  await lt.da(`${BLATT}[data-stand="wartet"]`)
  // Die Frist zuerst lesen: Sie zählt mit.
  const frist = await lt.text(K('geraet-frist'))
  const bis1 = (await zeile(geraetId)).codeBis
  code1 = await lt.text(K('geraet-code'))
  check('Das Blatt mit dem Code steht da: zwei Vierergruppen aus dem Alphabet ohne I, O, 0 und 1', CODE.test(code1), code1)
  check('Darunter die Frist — eine Viertelstunde, mit der Uhrzeit von Berlin — und dass er ein einziges Mal gilt',
    frist === `Gilt noch 15 Minuten (bis ${uhrDE(bis1)} Uhr) — und ein einziges Mal.`, frist)
  check('Die Adresse fürs Tablet steht zum Abtippen da: ohne „http://", mit /geraet', await lt.text(K('geraet-adresse')) === `${new URL(BASIS).host}/geraet`, await lt.text(K('geraet-adresse')))
  check('Das Blatt sagt, dass der Code nicht noch einmal gezeigt wird', (await lt.text(BLATT)).includes('Der Code wird nicht noch einmal gezeigt.'))

  t = await lt.text(zeileVon(geraetId))
  check('In der Liste steht das Gerät als „wartet auf das Tablet" — mit dem Gruppenraum und BIS WANN der Code gilt',
    await lt.seite.locator(zeileVon(geraetId)).getAttribute('data-zustand') === 'wartet'
    && await lt.text(`${zeileVon(geraetId)} ${K('geraet-schild')}`) === 'wartet auf das Tablet'
    && await lt.text(`${zeileVon(geraetId)} ${K('geraet-satz')}`) === `Der Code gilt bis ${uhrDE(bis1)} Uhr. Wer ihn nicht mehr hat, holt einen neuen.`
    && t.includes(`Gruppenraum: ${IGEL}`), t)
  check('Bei einem einzigen Haus steht das Haus nicht in der Zeile', !t.includes(HAUS), t)
  const speicher = await lt.seite.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]))
  check('Der Code steht nur auf dem Blatt: nicht in der Zeile, nicht in der Adresse der Seite, nicht im Speicher des Browsers',
    !t.includes(code1) && !lt.seite.url().includes(code1) && !speicher.includes(code1) && !speicher.includes(code1.replace('-', '')))
  check('Das Formular ist wieder zu', await lt.anzahl(K('geraet-neu')) === 0)
  await lt.bild('1-code', KARTE)

  await zuDenGeraeten(lt)
  check('Neu geladen ist der Code fort — er wird nicht noch einmal gezeigt; das Gerät wartet weiter',
    await lt.anzahl(BLATT) === 0 && !(await lt.lesbar()).includes(code1)
    && await lt.seite.locator(zeileVon(geraetId)).getAttribute('data-zustand') === 'wartet')

  r = await lt.antwortAuf(`/api/kita/geraete/${geraetId}/code`, 'POST', () => lt.seite.locator(`${zeileVon(geraetId)} ${K('geraet-neuer-code')}`).click().catch(() => {}))
  await lt.da(`${BLATT}[data-stand="wartet"]`)
  code2 = await lt.text(K('geraet-code'))
  check('Für ein Gerät, das noch wartet, kommt ein neuer Code ohne Rückfrage — ein anderer als der erste',
    r?.status === 200 && lt.dialoge.length === 0 && CODE.test(code2) && code2 !== code1, `${code1} → ${code2} · Rückfragen: ${lt.dialoge.length}`)
}

// ══ 3. Das Tablet verbindet sich ════════════════════════════════════════════
console.log('\n=== 3. Das Tablet löst den Code ein — und die Leitung sieht es ===')
{
  // Solange gewartet wird, sieht die Seite nach. Gemessen an elf Sekunden, in denen niemand etwas anfasst.
  await lt.ruhe()
  const vorher = lt.zahl('/api/kita/geraete', 'GET')
  await warte(11_000)
  const nachgesehen = lt.zahl('/api/kita/geraete', 'GET') - vorher
  check('Unter dem offenen Code sieht die Seite von selbst nach, ob das Tablet da ist: in elf Sekunden zweimal', nachgesehen === 2, `${nachgesehen}`)
  check('… und das Blatt steht unverändert da: derselbe Code, „wartet"',
    await lt.seite.locator(BLATT).getAttribute('data-stand') === 'wartet' && await lt.text(K('geraet-code')) === code2)

  await tb.oeffne('/geraet')
  r = await amTabletEintippen(tb, code2)
  check('Am Tablet eingetippt, koppelt der Code vom Blatt (200) — dort steht jetzt der gesperrte Bildschirm mit dem Namen des Geräts',
    r?.status === 200 && await tb.da('[data-geraet="gesperrt"]') && (await tb.text('[data-geraet="gesperrt"]')).includes(GERAET), JSON.stringify(r))

  const klicksBisher = lt.anfragen.filter(q => q.methode !== 'GET').length
  check('Das Blatt der Leitung zeigt von selbst „verbunden" — niemand hat dort etwas angeklickt',
    await lt.da(`${BLATT}[data-stand="verbunden"]`, 20000) && lt.anfragen.filter(q => q.methode !== 'GET').length === klicksBisher)
  check('Darauf steht, wie es weitergeht — und der Code steht nirgends mehr',
    await lt.text(K('geraet-frist')) === 'Das Tablet ist verbunden. Entsperren kann es jede Fachkraft dieses Hauses, die eine PIN festgelegt hat.'
    && await lt.anzahl(K('geraet-code')) === 0 && !(await lt.lesbar()).includes(code2), await lt.text(BLATT))
  const verbunden = await zeile(geraetId)
  check('In der Liste: „verbunden", seit heute — und dass es noch niemand entsperrt hat',
    await lt.seite.locator(zeileVon(geraetId)).getAttribute('data-zustand') === 'verbunden'
    && await lt.text(`${zeileVon(geraetId)} ${K('geraet-schild')}`) === 'verbunden'
    && await lt.text(`${zeileVon(geraetId)} ${K('geraet-satz')}`) === `Verbunden seit dem ${tagDE(verbunden.gekoppeltAm)}. Seitdem hat es noch niemand entsperrt.`,
    await lt.text(zeileVon(geraetId)))

  await lt.ruhe()
  const danach = lt.zahl('/api/kita/geraete', 'GET')
  await warte(6_500)
  check('Verbunden — und die Seite sieht nicht mehr nach', lt.zahl('/api/kita/geraete', 'GET') === danach, `${lt.zahl('/api/kita/geraete', 'GET') - danach} weitere`)

  check('Jetzt, wo ein Gerät da ist, steht darunter, wer eine PIN hat: noch niemand',
    await lt.anzahl(K('geraete-pins')) === 1 && await lt.text(K('pins-leer')) === 'Noch niemand. Ohne PIN lässt sich kein Tablet entsperren.', await lt.text(K('geraete-pins')))
  check('Die Leitung, die selbst keine Person im Team ist, liest, warum sie keine PIN festlegen kann — und bekommt keine Felder dafür',
    await lt.text(`${KARTE} ${K('pin-satz')}`) === 'Dieser Zugang gehört zu keiner Person im Team. Eine PIN gehört immer zu einer Person — am Gruppengerät steht ihr Name an allem, was sie bucht.'
    && await lt.anzahl('input[name="pin-neu"]') === 0, await lt.text(`${KARTE} ${K('pin-karte')}`))
  await lt.bild('2-verbunden', KARTE)

  await lt.seite.locator(K('blatt-schliessen')).click().catch(() => {})
  check('„Fertig" räumt das Blatt weg', await lt.weg(BLATT))
}

// ══ 4. Die Fachkraft legt ihre PIN fest ═════════════════════════════════════
console.log('\n=== 4. Die Fachkraft legt ihre PIN fest ===')
{
  await zurGruppe(fk)
  check('Jetzt steht bei der Fachkraft eine Zeile „PIN fürs Gruppengerät" — zugeklappt, mit dem, was fehlt',
    await fk.anzahl(K('pin-aufschlagen')) === 1 && await fk.anzahl(K('pin-karte')) === 0
    && await fk.text(K('pin-kurz')) === 'Noch keine PIN — ohne sie kannst du das Tablet im Gruppenraum nicht entsperren.', await fk.text(K('pin-aufschlagen')))
  check('Sie steht ganz unten — unter allem, was täglich gebraucht wird',
    await fk.seite.evaluate(() => { const z = document.querySelector('[data-kita="pin-aufschlagen"]'); return !!z && z.parentElement?.lastElementChild === z }))

  await fk.seite.locator(K('pin-aufschlagen')).click().catch(() => {})
  await fk.da(K('pin-karte'))
  const felder = await fk.seite.evaluate(() => ['pin-neu', 'pin-wdh'].map(n => {
    const e = document.querySelector(`input[name="${n}"]`)
    return e ? [e.getAttribute('type'), e.getAttribute('inputmode'), e.getAttribute('autocomplete'), getComputedStyle(e).webkitTextSecurity].join(',') : 'fehlt'
  }))
  check('Aufgeschlagen: zwei Felder mit Zifferntastatur, die Punkte zeigen, die sich der Browser nicht merkt — und die KEINE Passwortfelder sind',
    felder.join(' | ') === 'text,numeric,off,disc | text,numeric,off,disc', felder.join(' | '))
  check('Die Karte sagt, was fehlt', await fk.seite.locator(K('pin-karte')).getAttribute('data-gesetzt') === '0'
    && await fk.text(K('pin-satz')) === 'Du hast noch keine PIN. Ohne PIN kannst du das Tablet im Gruppenraum nicht entsperren.', await fk.text(K('pin-satz')))

  const tippe = async (a, b) => {
    await fk.seite.locator('input[name="pin-neu"]').fill(a).catch(() => {})
    await fk.seite.locator('input[name="pin-wdh"]').fill(b).catch(() => {})
  }
  const geschrieben = () => fk.zahl('/api/kita/pin', 'PUT')
  await tippe('1234', '1234')
  await fk.seite.locator(K('pin-festlegen')).click().catch(() => {})
  await fk.da(K('pin-meldung'))
  check('Eine Zahlenreihe, zweimal richtig getippt: Es steht da, WARUM sie nicht geht — und nichts ging hinaus',
    await fk.text(K('pin-meldung')) === 'Eine Zahlenreihe wie 1234 ist zu leicht zu erraten. Bitte wähl eine andere PIN.' && geschrieben() === 0, `„${await fk.text(K('pin-meldung'))}" · ${geschrieben()}`)
  await tippe(PIN, '2581')
  await fk.seite.locator(K('pin-festlegen')).click().catch(() => {})
  await bisGilt(async () => (await fk.text(K('pin-meldung'))).startsWith('Die beiden'))
  check('Zwei verschiedene Eingaben: Es steht da — und nichts ging hinaus',
    await fk.text(K('pin-meldung')) === 'Die beiden Eingaben sind nicht gleich. Bitte tipp die PIN noch einmal.' && geschrieben() === 0 && await pinVon(F1) === null, `„${await fk.text(K('pin-meldung'))}" · ${geschrieben()}`)
  check('Die Karte passt auf ein Telefon: nichts ragt über den Rand', await fk.ueberbreit() <= 0, `${await fk.ueberbreit()} px`)
  await fk.bild('3-pin-vertippt', K('pin-karte'))

  await tippe(PIN, PIN)
  r = await fk.antwortAuf('/api/kita/pin', 'PUT', () => fk.seite.locator('input[name="pin-wdh"]').press('Enter').catch(() => {}))
  const hinaus = fk.anfragen.filter(q => q.pfad === '/api/kita/pin' && q.methode === 'PUT')
  check('Zweimal dieselbe brauchbare PIN, mit Enter abgeschickt: genau EINE Anfrage, und sie trägt die PIN',
    r?.status === 200 && hinaus.length === 1 && hinaus[0].rumpf === JSON.stringify({ pin: PIN }), `${JSON.stringify(r)?.slice(0, 120)} · ${hinaus.length}`)
  await fk.da(`${K('pin-karte')}[data-gesetzt="1"]`)
  const gesetzt = await pinVon(F1)
  check('Die Karte sagt: festgelegt, mit dem Datum — und dass niemand sie sehen kann',
    await fk.text(K('pin-satz')) === `Du hast eine PIN (festgelegt am ${tagDE(gesetzt?.gesetztAm ?? 0)}). Sehen kann sie niemand, auch du nicht — wer sie vergessen hat, legt eine neue fest.`, await fk.text(K('pin-satz')))
  check('Beide Felder sind wieder leer, die Meldung ist fort — auf der Seite ist die PIN nirgends zu lesen',
    await fk.seite.locator('input[name="pin-neu"]').inputValue() === '' && await fk.seite.locator('input[name="pin-wdh"]').inputValue() === ''
    && await fk.anzahl(K('pin-meldung')) === 0 && !(await fk.lesbar()).includes(PIN))
  check('In der Tabelle steht für Greta ein Siegel — 64 Zeichen, nicht die PIN', /^[0-9a-f]{64}$/.test(gesetzt?.pinHash ?? '') && !gesetzt.pinHash.includes(PIN))
  check('Die Knöpfe heißen jetzt „Neue PIN festlegen" und „PIN löschen"',
    await fk.text(K('pin-festlegen')) === 'Neue PIN festlegen' && await fk.text(K('pin-loeschen')) === 'PIN löschen')
  await fk.bild('4-pin-gesetzt', K('pin-karte'))

  const fremd = await fenster('Kollegin im zweiten Haus', TELEFON, kekse.f3)
  await zurGruppe(fremd)
  check('GEGENPROBE: Die Kollegin im Haus ohne Gerät sieht die Zeile nicht',
    fremd.zahl('/api/kita/pin', 'GET') > 0 && await fremd.anzahl(K('pin-aufschlagen')) === 0 && await fremd.anzahl(K('pin-karte')) === 0)
  await fremd.ctx.close()
}

// ══ 5. Entsperren ═══════════════════════════════════════════════════════════
console.log('\n=== 5. Mit dieser PIN geht das Tablet auf — und die Leitung liest es ===')
{
  await tb.seite.reload({ waitUntil: 'domcontentloaded' })
  check('Am Tablet steht jetzt ihr Name', await tb.da(`[data-geraet-name="${F1}"]`) && await tb.text(`[data-geraet-name="${F1}"]`) === 'Greta F.', await tb.text('[data-geraet="gesperrt"]'))
  await tb.seite.locator(`[data-geraet-name="${F1}"]`).click().catch(() => {})
  await tb.da('[data-geraet="pinfeld"]')
  await tb.seite.keyboard.type(PIN).catch(() => {})
  r = await tb.antwortAuf('/api/geraet/entsperren', 'POST', () => tb.seite.keyboard.press('Enter').catch(() => {}))
  check('Mit der PIN vom Telefon geht das Tablet auf (200): die Liste der Gruppe, mit ihrem Kind',
    r?.status === 200 && await tb.da('[data-geraet="offen"]') && await bisGilt(async () => (await tb.lesbar()).includes('Anni')), JSON.stringify(r))
  await tb.ruhe()
  const offen = await zeile(geraetId)
  check('In der Tabelle: entsperrt von Greta', offen.entsperrtVon === F1 && offen.entsperrtBis > new Date())

  const vorher = lt.anfragen.filter(q => q.methode !== 'GET').length
  await lt.zurueckAufDieSeite()
  check('Kommt die Leitung auf die Seite zurück, steht dort ohne einen Klick: „gerade entsperrt"',
    await lt.da(`${zeileVon(geraetId)}[data-zustand="entsperrt"]`) && await lt.text(`${zeileVon(geraetId)} ${K('geraet-schild')}`) === 'gerade entsperrt'
    && lt.anfragen.filter(q => q.methode !== 'GET').length === vorher, await lt.text(zeileVon(geraetId)))
  check('… und wann es zuletzt benutzt wurde — Datum und Uhrzeit von Berlin',
    await lt.text(`${zeileVon(geraetId)} ${K('geraet-satz')}`) === `Verbunden seit dem ${tagDE(offen.gekoppeltAm)}. Zuletzt benutzt am ${tagDE(offen.zuletztAm)} um ${uhrDE(offen.zuletztAm)} Uhr.`,
    await lt.text(`${zeileVon(geraetId)} ${K('geraet-satz')}`))
  t = await lt.text(`[data-pin-von="${F1}"]`)
  check('Unter „Wer hat eine PIN?" steht Greta — seit wann, und sonst nichts über ihre PIN',
    await lt.anzahl('[data-pin-von]') === 1 && t === `Greta Fachkraft PIN seit dem ${tagDE((await pinVon(F1))?.gesetztAm ?? 0)} PIN entziehen` && await lt.anzahl(K('pins-leer')) === 0, t)
  await lt.bild('5-entsperrt', KARTE)
}

// ══ 6. Die PIN entziehen — und selbst löschen ═══════════════════════════════
console.log('\n=== 6. Die Leitung entzieht die PIN; die Fachkraft löscht ihre selbst ===')
{
  const entzogen = () => lt.anfragen.filter(q => q.pfad === '/api/kita/pin' && q.methode === 'DELETE')
  lt.rueckfrage = 'nein'
  lt.dialoge.length = 0
  await lt.seite.locator(`[data-pin-von="${F1}"] ${K('pin-entziehen')}`).click().catch(() => {})
  await bisGilt(async () => lt.dialoge.length > 0)
  check('Vor dem Entziehen fragt die Seite nach — mit dem Namen und dem, was danach gilt',
    lt.dialoge.length === 1 && lt.dialoge[0] === 'Die PIN von Greta Fachkraft entziehen? Ein Tablet, das gerade mit dieser PIN offen ist, sperrt sich sofort. Greta Fachkraft kann im eigenen Zugang jederzeit eine neue PIN festlegen.', lt.dialoge.join(' ‖ '))
  await warte(600)
  check('Abgebrochen: Nichts ging hinaus, die PIN steht, das Tablet ist offen',
    entzogen().length === 0 && !!(await pinVon(F1)) && (await zeile(geraetId)).entsperrtVon === F1)

  lt.rueckfrage = 'ja'
  r = await lt.antwortAuf('/api/kita/pin', 'DELETE', () => lt.seite.locator(`[data-pin-von="${F1}"] ${K('pin-entziehen')}`).click().catch(() => {}))
  check('Bestätigt: genau eine Anfrage — für diese Person', r?.status === 200 && r.body.entfernt === 1 && entzogen().length === 1 && entzogen()[0].frage === `?employeeId=${F1}`, `${JSON.stringify(r)} · ${entzogen().map(q => q.frage).join()}`)
  check('Die PIN ist fort — und das Tablet, das mit ihr offen war, ist im selben Augenblick gesperrt',
    await pinVon(F1) === null && (await zeile(geraetId)).entsperrtVon === null)
  check('In der Liste steht wieder: noch niemand', await lt.da(K('pins-leer')) && await lt.anzahl('[data-pin-von]') === 0)
  await tb.seite.reload({ waitUntil: 'domcontentloaded' })
  check('Am Tablet (neu geladen) steht der gesperrte Bildschirm — ohne ihren Namen', await tb.da('[data-geraet="gesperrt"]') && await tb.da('[data-geraet="niemand"]') && await tb.anzahl('[data-geraet-name]') === 0)
  await zurGruppe(fk)
  check('Bei der Fachkraft steht wieder: noch keine PIN', await fk.text(K('pin-kurz')) === 'Noch keine PIN — ohne sie kannst du das Tablet im Gruppenraum nicht entsperren.', await fk.text(K('pin-aufschlagen')))

  // Die Fachkraft legt eine neue fest und löscht sie dann selbst.
  await fk.seite.locator(K('pin-aufschlagen')).click().catch(() => {})
  await fk.da(K('pin-karte'))
  await fk.seite.locator('input[name="pin-neu"]').fill(PIN_NEU).catch(() => {})
  await fk.seite.locator('input[name="pin-wdh"]').fill(PIN_NEU).catch(() => {})
  r = await fk.antwortAuf('/api/kita/pin', 'PUT', () => fk.seite.locator(K('pin-festlegen')).click().catch(() => {}))
  check('Sie legt im eigenen Zugang eine neue fest — das geht sofort wieder', r?.status === 200 && await fk.da(`${K('pin-karte')}[data-gesetzt="1"]`) && !!(await pinVon(F1)))

  const geloescht = () => fk.anfragen.filter(q => q.pfad === '/api/kita/pin' && q.methode === 'DELETE')
  fk.rueckfrage = 'nein'
  await fk.seite.locator(K('pin-loeschen')).click().catch(() => {})
  await bisGilt(async () => fk.dialoge.length > 0)
  await warte(600)
  check('„PIN löschen" fragt nach — abgebrochen geht nichts hinaus',
    fk.dialoge.length === 1 && fk.dialoge[0] === 'Deine PIN löschen? Das Tablet im Gruppenraum kannst du danach nicht mehr entsperren, bis du eine neue festlegst. Ist gerade ein Tablet mit deiner PIN offen, sperrt es sich sofort.'
    && geloescht().length === 0 && !!(await pinVon(F1)), fk.dialoge.join(' ‖ '))
  fk.rueckfrage = 'ja'
  r = await fk.antwortAuf('/api/kita/pin', 'DELETE', () => fk.seite.locator(K('pin-loeschen')).click().catch(() => {}))
  check('Bestätigt: eine Anfrage OHNE fremde Kennung — die eigene PIN ist fort, die Karte sagt es',
    r?.status === 200 && geloescht().length === 1 && geloescht()[0].frage === '' && await pinVon(F1) === null
    && await fk.da(`${K('pin-karte')}[data-gesetzt="0"]`) && await fk.anzahl(K('pin-loeschen')) === 0, `${JSON.stringify(r)} · „${geloescht().map(q => q.frage).join()}"`)
}

// ══ 7. Neuer Code ═══════════════════════════════════════════════════════════
console.log('\n=== 7. Ein neuer Code meldet das Tablet ab ===')
let code3, code4
{
  const geholt = () => lt.zahl(`/api/kita/geraete/${geraetId}/code`, 'POST')
  const vorher = geholt()
  lt.rueckfrage = 'nein'
  lt.dialoge.length = 0
  await lt.seite.locator(`${zeileVon(geraetId)} ${K('geraet-neuer-code')}`).click().catch(() => {})
  await bisGilt(async () => lt.dialoge.length > 0)
  await warte(600)
  check('Für ein VERBUNDENES Gerät fragt „Neuer Code" nach: Das Tablet wird abgemeldet. Abgebrochen geht nichts hinaus',
    lt.dialoge.length === 1 && lt.dialoge[0] === `Neuen Code für „${GERAET}" holen? Das Tablet, das jetzt verbunden ist, wird sofort abgemeldet — es braucht dann den neuen Code.`
    && geholt() === vorher && !!(await zeile(geraetId)).geheimnisHash, lt.dialoge.join(' ‖ '))

  lt.rueckfrage = 'ja'
  r = await lt.antwortAuf(`/api/kita/geraete/${geraetId}/code`, 'POST', () => lt.seite.locator(`${zeileVon(geraetId)} ${K('geraet-neuer-code')}`).click().catch(() => {}))
  await lt.da(`${BLATT}[data-stand]`)
  const sofort = await lt.seite.locator(BLATT).getAttribute('data-stand')
  code3 = await lt.text(K('geraet-code'))
  // Einmal nachsehen lassen: Auch die nächste Auskunft der Liste macht aus dem Blatt kein „verbunden".
  await lt.seite.waitForResponse(a => new URL(a.url()).pathname === '/api/kita/geraete' && a.request().method() === 'GET', { timeout: 15000 }).catch(() => {})
  await lt.ruhe()
  check('Bestätigt: Unter dem frischen Code steht „wartet" — nicht „verbunden", auch nach dem nächsten Nachsehen nicht',
    r?.status === 200 && sofort === 'wartet' && await lt.seite.locator(BLATT).getAttribute('data-stand') === 'wartet'
    && CODE.test(code3) && code3 !== code2 && await lt.seite.locator(zeileVon(geraetId)).getAttribute('data-zustand') === 'wartet', `${sofort} → ${await lt.seite.locator(BLATT).getAttribute('data-stand')}`)
  await tb.seite.reload({ waitUntil: 'domcontentloaded' })
  check('Das Tablet steht wieder vor dem Feld für den Code', await tb.da('[data-geraet="koppeln"]', 30000))

  // Die Frist in der Tabelle ist um — der Server sagt beim nächsten Nachsehen „abgelaufen".
  await prisma.kitaGeraet.update({ where: { id: geraetId }, data: { codeBis: new Date(Date.now() - 1000) } })
  check('Läuft der Code am Server ab, steht es auf dem Blatt — und der Code steht nicht mehr da',
    await lt.da(`${BLATT}[data-stand="abgelaufen"]`, 15000) && await lt.text(K('geraet-frist')) === 'Der Code gilt nicht mehr.' && await lt.anzahl(K('geraet-code')) === 0, await lt.text(BLATT))
  check('In der Liste: „Code abgelaufen" — und womit es weitergeht',
    await lt.text(`${zeileVon(geraetId)} ${K('geraet-schild')}`) === 'Code abgelaufen'
    && await lt.text(`${zeileVon(geraetId)} ${K('geraet-satz')}`) === 'Der Code ist abgelaufen, bevor ein Tablet ihn eingelöst hat. Mit „Neuer Code“ geht es weiter.', await lt.text(zeileVon(geraetId)))
  await lt.bild('6-abgelaufen', KARTE)

  lt.dialoge.length = 0
  r = await lt.antwortAuf(`/api/kita/geraete/${geraetId}/code`, 'POST', () => lt.seite.locator(K('blatt-neuer-code')).click().catch(() => {}))
  await lt.da(`${BLATT}[data-stand="wartet"]`)
  code4 = await lt.text(K('geraet-code'))
  check('Der Knopf auf dem Blatt holt einen neuen — ohne Rückfrage, es ist ja kein Tablet verbunden', r?.status === 200 && lt.dialoge.length === 0 && CODE.test(code4) && code4 !== code3, `${code3} → ${code4}`)
  r = await amTabletEintippen(tb, code4)
  check('Mit ihm verbindet sich das Tablet wieder — und das Blatt zeigt es', r?.status === 200 && await lt.da(`${BLATT}[data-stand="verbunden"]`, 20000), JSON.stringify(r))
}

// ══ 8. Ausschalten ══════════════════════════════════════════════════════════
console.log('\n=== 8. Ausschalten ===')
{
  const aus = () => lt.zahl(`/api/kita/geraete/${geraetId}`, 'DELETE')
  lt.rueckfrage = 'nein'
  lt.dialoge.length = 0
  await lt.seite.locator(`${zeileVon(geraetId)} ${K('geraet-ausschalten')}`).click().catch(() => {})
  await bisGilt(async () => lt.dialoge.length > 0)
  await warte(600)
  check('„Ausschalten" fragt nach — mit dem Namen, dass das Tablet abgemeldet wird und dass es kein Zurück gibt. Abgebrochen geht nichts hinaus',
    lt.dialoge.length === 1 && lt.dialoge[0] === `„${GERAET}" ausschalten? Das verbundene Tablet wird sofort abgemeldet. Wieder einschalten lässt es sich nicht — wer das Tablet weiter benutzen will, legt ein neues Gerät an.`
    && aus() === 0 && (await zeile(geraetId)).aktiv === true, lt.dialoge.join(' ‖ '))

  lt.rueckfrage = 'ja'
  r = await lt.antwortAuf(`/api/kita/geraete/${geraetId}`, 'DELETE', () => lt.seite.locator(`${zeileVon(geraetId)} ${K('geraet-ausschalten')}`).click().catch(() => {}))
  check('Bestätigt: Die Zeile ist fort und das Blatt dazu auch — da steht wieder „noch keines"',
    r?.status === 200 && aus() === 1 && await lt.weg(zeileVon(geraetId)) && await lt.weg(BLATT) && await lt.da(K('geraete-leer')), JSON.stringify(r))
  const z = await zeile(geraetId)
  check('In der Tabelle steht das Gerät noch — ausgeschaltet, ohne Abdruck: Das Zugriffsprotokoll nennt es', z?.aktiv === false && z.geheimnisHash === null && z.codeHash === null, JSON.stringify(z && [z.aktiv, z.geheimnisHash, z.codeHash]))
  check('Ohne Gerät und ohne PIN steht auch von PINs nichts mehr da', await lt.anzahl(K('geraete-pins')) === 0)
  await tb.seite.reload({ waitUntil: 'domcontentloaded' })
  check('Das Tablet steht wieder vor dem Feld für den Code', await tb.da('[data-geraet="koppeln"]', 30000))
  await zurGruppe(fk)
  check('Bei der Fachkraft ist die Zeile für die PIN wieder fort: kein Gerät im Haus, keine PIN',
    fk.zahl('/api/kita/pin', 'GET') > 0 && await fk.anzahl(K('pin-aufschlagen')) === 0 && await fk.anzahl(K('pin-karte')) === 0)
}

// ══ 9. Mehrere Häuser ═══════════════════════════════════════════════════════
console.log('\n=== 9. Wer mehrere Häuser sieht ===')
let geraet2, geraet3
{
  const tr = await fenster('Träger', RECHNER, kekse.traeger)
  check('Auch auf der Träger-Ebene steht die Karte in den Einstellungen', await zuDenGeraeten(tr, 'company'))
  await tr.seite.locator(K('geraet-hinzu')).click().catch(() => {})
  await tr.da(K('geraet-neu'))
  const haus = tr.seite.locator('select[name="geraet-ort"]')
  const gruppe = tr.seite.locator('select[name="geraet-gruppe"]')
  const haeuser = await haus.locator('option').allInnerTexts()
  check('Wer mehrere Häuser sieht, wählt zuerst das Haus — beide Häuser dieser Prüfung stehen zur Wahl', haeuser.includes(HAUS) && haeuser.includes(HAUS2), haeuser.join(' | '))

  // Im ersten Haus eine Gruppe WÄHLEN — die zweite — und dann das Haus wechseln: Hinter dem Feld steht jetzt noch
  // die Wahl von eben, das Feld zeigt die Gruppe des neuen Hauses. Abgeschickt werden muss, was es zeigt.
  await haus.selectOption(H1).catch(() => {})
  await gruppe.selectOption(G2).catch(() => {})
  check('(Ausgangslage) Im ersten Haus ist die zweite Gruppe gewählt', await haus.inputValue() === H1 && await gruppe.inputValue() === G2)
  await haus.selectOption(H2).catch(() => {})
  check('Das Feld für den Gruppenraum zeigt dann die Gruppen DIESES Hauses, und der Vorschlag folgt',
    (await gruppe.locator('option').allInnerTexts()).join(' | ') === NEBENAN && await gruppe.inputValue() === G3
    && await tr.seite.locator('input[name="geraet-name"]').getAttribute('placeholder') === `Tablet ${NEBENAN}`, (await gruppe.locator('option').allInnerTexts()).join(' | '))
  await tr.seite.locator('input[name="geraet-name"]').fill('  Flur   Tablet ').catch(() => {})
  r = await tr.antwortAuf('/api/kita/geraete', 'POST', () => tr.seite.locator(K('geraet-anlegen')).click().catch(() => {}))
  let hinaus = tr.anfragen.filter(q => q.pfad === '/api/kita/geraete' && q.methode === 'POST')
  geraet2 = r?.body?.geraet?.id
  check('Ein getippter Name geht hinaus — aufgeräumt, und für die Gruppe, die das Feld ZEIGT: die des gewählten Hauses, nicht die vorhin gewählte',
    r?.status === 201 && hinaus.length === 1 && hinaus[0].rumpf === JSON.stringify({ unitId: G3, bezeichnung: 'Flur Tablet' })
    && (await zeile(geraet2 ?? '-'))?.locationId === H2, hinaus.map(q => q.rumpf).join(' ‖ '))
  await tr.da(zeileVon(geraet2))
  t = await tr.text(zeileVon(geraet2))
  check('Bei mehreren Häusern steht in der Zeile, in welchem Haus das Gerät steht', t.includes(`Gruppenraum: ${NEBENAN} · ${HAUS2}`), t)
  await tr.seite.locator(K('blatt-schliessen')).click().catch(() => {})

  // Zurück zum ersten Haus: Das Feld zeigt wieder die Gruppe, die dort gewählt war.
  await tr.seite.locator(K('geraet-hinzu')).click().catch(() => {})
  await tr.da(K('geraet-neu'))
  await haus.selectOption(H1).catch(() => {})
  check('(Ausgangslage) Zurück im ersten Haus zeigt das Feld wieder die Gruppe, die dort gewählt war', await gruppe.inputValue() === G2 && (await gruppe.locator('option').allInnerTexts()).join(' | ') === `${IGEL} | ${FUCHS}`)
  r = await tr.antwortAuf('/api/kita/geraete', 'POST', () => tr.seite.locator(K('geraet-anlegen')).click().catch(() => {}))
  hinaus = tr.anfragen.filter(q => q.pfad === '/api/kita/geraete' && q.methode === 'POST')
  geraet3 = r?.body?.geraet?.id
  check('Abgeschickt wird auch nach dem Wechsel zurück, was die Felder zeigen: diese Gruppe, der Vorschlag als Name',
    r?.status === 201 && hinaus.length === 2 && hinaus[1].rumpf === JSON.stringify({ unitId: G2, bezeichnung: `Tablet ${FUCHS}` })
    && (await zeile(geraet3 ?? '-'))?.unitId === G2, hinaus.map(q => q.rumpf).join(' ‖ '))
  check('GEGENPROBE: Die Kollegin im zweiten Haus liest jetzt „ein Gerät im Haus"', (await hole(kekse.f3, '/api/kita/pin')).body.geraetImHaus === true)
  await tr.bild('7-zwei-haeuser', KARTE)

  // Für Abschnitt 10: eine Zeile im Protokoll OHNE Gerät.
  r = await hole(kekse.leitung, `/api/kita/kinder/${anni}/kontakte`)
  check('(Ausgangslage) Die Leitung hat an ihrem eigenen Zugang die Kontakte eines Kindes geöffnet', r.status === 200, zeig(r))

  console.log('\n=== 10. Das Zugriffsprotokoll nennt das Gerät ===')
  await tr.seite.locator('[data-kita-reiter="fristen"]').click().catch(() => {})
  await tr.da('input[name="kita-anlass"]', 20000)
  await tr.seite.locator('input[name="kita-anlass"]').fill(ANLASS).catch(() => {})
  await tr.antwortAuf('/api/kita/zugriffe', 'GET', () => tr.seite.locator(K('protokoll-oeffnen')).click().catch(() => {}))
  await tr.da(K('protokoll-zeilen'), 20000)
  const zeilen = (await tr.seite.locator(`${K('protokoll-zeilen')} .divide-y > div`).allInnerTexts()).map(z => z.replace(/\s+/g, ' ').trim())
  const vomTablet = zeilen.filter(z => z.includes('Greta Fachkraft'))
  /*
   * WIE OFT die Liste am Tablet aufging, legt diese Prüfung nicht fest: Ein Entwicklungsserver baut jede Seite
   * zweimal auf, die Liste fragt dann zweimal, und beides steht zu Recht im Protokoll (erste Fassung dieses
   * Checks: „genau eine Zeile" — rot gegen den Entwicklungsserver, mit zwei richtigen Zeilen). Verglichen wird
   * deshalb mit der Tabelle: so viele Zeilen wie dort, und JEDE nennt das Gerät.
   */
  const amGeraet = await prisma.kitaZugriff.count({ where: { customerId: A, geraetId: { not: null }, am: { gte: start } } })
  check('Im Protokoll des Trägers steht bei der Liste, die am Tablet aufging: die Fachkraft, deren PIN es geöffnet hatte, die Gruppe — und „am Gruppengerät" mit dessen Namen',
    vomTablet.length > 0 && vomTablet.every(z => z.includes(`Greta Fachkraft Gruppenliste geöffnet ${IGEL}`) && z.endsWith(`am Gruppengerät „${GERAET}“`)), vomTablet.join(' ‖ '))
  check('So oft, wie in der Tabelle Zeilen ein Gerät nennen — keine mehr, keine weniger',
    amGeraet > 0 && vomTablet.length === amGeraet && await tr.anzahl(K('protokoll-geraet')) === amGeraet, `Tabelle ${amGeraet}, Zeilen von Greta ${vomTablet.length}, Seite ${await tr.anzahl(K('protokoll-geraet'))}`)
  const amZugang = zeilen.filter(z => z.includes('Geräte Browser Leitung'))
  check('GEGENPROBE: Wo die Leitung an ihrem eigenen Zugang geöffnet hat — die Kontakte des Kindes, ihre Übersicht —, steht kein Gerät',
    amZugang.filter(z => z.includes('Akte oder Kontakte eines Kindes geöffnet')).length === 1 && amZugang.every(z => !z.includes('Gruppengerät')), amZugang.slice(0, 2).join(' ‖ '))
  await tr.bild('8-protokoll', K('protokoll-zeilen'))
  await tr.ctx.close()
}

// ══ 11. Die Frist zählt mit ═════════════════════════════════════════════════
console.log('\n=== 11. Das Blatt zählt die Frist selbst mit — auf einem Telefon ===')
{
  // Die Uhr dieses Fensters lässt sich vorstellen. Die des Servers nicht.
  const lu = await fenster('Leitung am Telefon', TELEFON, kekse.leitung, { uhr: true })
  check('(Ausgangslage) Die Leitung sieht das Gerät ihres Hauses aus Abschnitt 9 — es wartet', await zuDenGeraeten(lu) && await lu.seite.locator(zeileVon(geraet3)).getAttribute('data-zustand') === 'wartet')
  r = await lu.antwortAuf(`/api/kita/geraete/${geraet3}/code`, 'POST', () => lu.seite.locator(`${zeileVon(geraet3)} ${K('geraet-neuer-code')}`).click().catch(() => {}))
  await lu.da(`${BLATT}[data-stand="wartet"]`)
  const bis = (await zeile(geraet3)).codeBis
  check('Frisch geholt: „noch 15 Minuten"', await lu.text(K('geraet-frist')) === `Gilt noch 15 Minuten (bis ${uhrDE(bis)} Uhr) — und ein einziges Mal.`, await lu.text(K('geraet-frist')))
  check('Das Blatt passt auf ein Telefon: Der Code steht in einer Zeile, nichts ragt über den Rand',
    await lu.ueberbreit() <= 0 && await lu.seite.evaluate(() => { const c = document.querySelector('[data-kita="geraet-code"]'); return !!c && c.getBoundingClientRect().height < 60 }), `${await lu.ueberbreit()} px`)
  await lu.bild('9-code-am-telefon', KARTE)

  await lu.seite.clock.fastForward(61_000)
  check('Eine Minute später steht da „noch 14 Minuten" — niemand hat etwas angefasst',
    await bisGilt(async () => (await lu.text(K('geraet-frist'))) === `Gilt noch 14 Minuten (bis ${uhrDE(bis)} Uhr) — und ein einziges Mal.`), await lu.text(K('geraet-frist')))
  await lu.seite.clock.fastForward(14 * 60_000)
  check('Nach einer Viertelstunde: abgelaufen, mit der Uhrzeit — und der Code steht nicht mehr da',
    await lu.da(`${BLATT}[data-stand="abgelaufen"]`) && await lu.text(K('geraet-frist')) === `Der Code ist seit ${uhrDE(bis)} Uhr abgelaufen.` && await lu.anzahl(K('geraet-code')) === 0, await lu.text(BLATT))
  check('… obwohl der Server, dessen Uhr niemand vorgestellt hat, den Code noch gelten ließe: Das Blatt hat selbst gezählt',
    (await zeile(geraet3)).codeBis > new Date() && (await hole(kekse.leitung, '/api/kita/geraete')).body.geraete.find(g => g.id === geraet3)?.zustand === 'wartet')
  await lu.ctx.close()
}

// ══ 12. Über die ganze Prüfung ══════════════════════════════════════════════
console.log('\n=== 12. Was über die ganze Prüfung galt ===')
{
  check('Keine Seite hat einen Fehler geworfen', seitenfehler.length === 0, seitenfehler.join(' | ').slice(0, 300))
  const fremd = [...lt.anfragen, ...fk.anfragen].filter(q => q.pfad.startsWith('/api/geraet'))
  check('Die Seiten der Leitung und der Fachkraft haben nie einen Weg des Tablets benutzt', fremd.length === 0, JSON.stringify(fremd.slice(0, 3)))
  check('Die Karte der Leitung passt auf ihren Bildschirm: nichts ragt über den Rand', await lt.ueberbreit() <= 0, `${await lt.ueberbreit()} px`)
  check('Kein Fehlversuch ist entstanden — die Prüfung hat keinen falschen Code und keine falsche PIN getippt',
    await prisma.anmeldeversuch.count({ where: { createdAt: { gte: start }, art: 'adresse' } }) === 0)
}

await browser.close()
await endzustand()
console.log('\n=== 13. Aufräumen ===')
check('Von der Prüfung ist nichts übrig: kein Gerät, keine PIN, kein Kind, kein Zugang',
  await prisma.kitaGeraet.count({ where: { locationId: { in: [H1, H2] } } }) === 0
  && await prisma.kitaPin.count({ where: { employeeId: { in: [F1, F3] } } }) === 0
  && await prisma.kind.count({ where: { nachname: NACHNAME } }) === 0
  && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
