// Nachweis (Browser) §392: Der Chip in der Kinderakte — und am Tablet der
// Gruppe, wo ein Lesegerät ihn „eintippt".
//
//     node --env-file=.env pruefungen/browser/kita-chip.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `ax-kita-chip` UND `ay-kita-chip-lesen`
// NICHT ZEIGEN KÖNNEN
// Der Server ist dort bewiesen. Hier geht es um die beiden Seiten:
//
//   • In der Akte: Die Leitung weist einen Chip zu (getippt oder eingelesen,
//     Enter schickt ab), ersetzt ihn ausdrücklich, nimmt ihn weg. Abgeschickt
//     wird „ersetzen" nur, wenn in der Akte ein Chip STAND. Hat inzwischen
//     jemand anderes einen zugewiesen, steht die Absage da, die Akte zeigt
//     ihn — und die getippte Nummer bleibt im Feld.
//   • Am Tablet: Ein Lesegerät ist für den Browser eine Tastatur. Die Seite
//     erkennt es an der Geschwindigkeit — und dann landet KEINE Ziffer im
//     PIN-Feld, es geht kein Entsperren hinaus, und das Vorhalten zählt nicht
//     als Berührung, die das Tablet offen hält. Eine PIN bleibt eine PIN,
//     auch blitzschnell getippt; ein Knopf, mit der Tastatur gedrückt, bleibt
//     ein Knopf.
//   • Was das Tablet dem Kind sagt — ohne Namen, auch gesperrt.
//   • In der Liste steht „mit dem Chip gemeldet", und die Gruppe bestätigt.
//
// WIE EIN LESEGERÄT NACHGESTELLT WIRD
// `keyboard.type(nummer + Enter, { delay: 4 })`: alle Tasten in EINEM Zug,
// vier Tausendstelsekunden auseinander. Ein Mensch tippt hier mit 120.
//
// WAS HIER NICHT GEZEIGT WIRD
// Ein echtes Lesegerät. Und ein Chip, der vorgehalten wird, während jemand
// in einem Eingabefeld schreibt: Dann landet die Nummer im Feld (das kann die
// Seite nicht verhindern); dass das Enter am Ende kein Formular abschickt,
// hält nur der Wächter.
//
// Bilder: mit KITA_BILDER=<Ordner>.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'
import { BASIS, pruefer, login, hole, sende, tageslaufAbwarten } from '../helfer.mjs'

const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()
const { check, bilanz } = pruefer()

const A = 'demo-kunde-kita2'
const H1 = 'cb-browser-haus'
const G1 = 'cb-browser-gruppe'
const F1 = 'cb-browser-kraft1'
const SCHICHT = 'cb-browser-schicht'
const MARKE = 'cb-browser'
const NACHNAME = 'Chipbrowser'
const MAIL = { leitung: 'cb-browser-leitung@pruefung.test', f1: 'cb-browser-f1@pruefung.test' }
const PIN1 = '2580'
const KEKS = 'okun_geraet', KOPF = 'x-kita-geraet'
const N1 = '04A1B2C3D4', N1_GETIPPT = '04:a1:b2:c3:d4', N2 = '0003845218', N3 = '1122334455667788', N4 = 'AABBCCDD77', NIEMAND = 'FFEEDDCC99'
const HALBE_MINUTE = 31_000

const zeig = antwort => `HTTP ${antwort?.status} ${JSON.stringify(antwort?.body ?? null).slice(0, 200)}`
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const warte = ms => new Promise(f => setTimeout(f, ms))
const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => {
  const x = ((m % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
const dienstUmJetzt = jetzt => {
  const j = min(jetzt)
  return { startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120) }
}

let browser = null

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { OR: [{ locationId: H1 }, { customerId: A, nachname: NACHNAME }] }, select: { id: true },
  })).map(k => k.id)
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaGeraet.deleteMany({ where: { OR: [{ locationId: H1 }, { bezeichnung: { startsWith: MARKE } }] } })
  await prisma.kitaPin.deleteMany({ where: { employeeId: F1 } })
  for (const modell of ['kindChip', 'kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kindHeimweg', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { OR: [{ unitId: G1 }, { userId: { in: konten } }] } })
  for (const modell of ['kitaGruppenbestaetigung', 'kitaTagesbelegung', 'kitaBesetzungstag', 'kitaStandort']) {
    await prisma[modell].deleteMany({ where: { locationId: H1 } })
  }
  await prisma.timeLog.deleteMany({ where: { employeeId: F1 } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: F1 } })
  await prisma.shift.deleteMany({ where: { id: SCHICHT } })
  await prisma.planningUnit.deleteMany({ where: { id: G1 } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: F1 } })
  await prisma.location.deleteMany({ where: { id: H1 } })
}
/** Chips OHNE Kind — nur beim START weggeräumt (wie in `ax-kita-chip.mjs`): Sie blockierten sonst ihre Nummer. */
async function verwaisteWeg() {
  const da = new Set((await prisma.kind.findMany({ where: { customerId: A }, select: { id: true } })).map(k => k.id))
  const ohneKind = (await prisma.kindChip.findMany({ where: { customerId: A }, select: { id: true, kindId: true } }))
    .filter(z => !da.has(z.kindId)).map(z => z.id)
  if (ohneKind.length > 0) await prisma.kindChip.deleteMany({ where: { id: { in: ohneKind } } })
}
async function endzustand() {
  if (browser) await browser.close().catch(() => {})
  browser = null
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
await verwaisteWeg()
await prisma.customer.updateMany({ where: { id: A }, data: { kitaEdition: false } })
const hash = await bcrypt.hash('Test1234!', 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Chip', address: 'Prüfweg 27', city: 'Berlin', state: 'BE', adminId: MARKE } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Chipgruppe Igel', type: 'gruppe', sortOrder: 1 } })
// In diesem Haus wird niemand von selbst fällig — sonst hinge die Liste an der Tageszeit.
await prisma.kitaStandort.create({ data: { locationId: H1, customerId: A, nichtErschienenAn: false } })
await prisma.shift.create({ data: { id: SCHICHT, locationId: H1, name: 'Chipbrowser', type: 'frueh', startTime: '07:00', endTime: '15:00', color: '#0f766e', bgColor: '#ccfbf1', minStaff: 0 } })
await prisma.employee.create({
  data: { id: F1, name: 'Greta Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
})
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
await konto(MAIL.leitung, 'Chip Leitung', 'admin', { locationId: H1 })
await konto(MAIL.f1, 'Greta Fachkraft', 'employee', { employeeId: F1, locationId: H1 })

const okun = await login('okun@okun.de')
const leitung = await login(MAIL.leitung)
const f1 = await login(MAIL.f1)
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })

let r, a
console.log('=== 0. Ausgangslage ===')
const uebersicht = await hole(leitung, '/api/kita/uebersicht')
const heute = uebersicht.body.tag, jetzt = uebersicht.body.jetzt
check('Die Edition ist an, der Server nennt den Tag und die Uhrzeit des Betriebs',
  /^\d{4}-\d{2}-\d{2}$/.test(heute ?? '') && /^\d{2}:\d{2}$/.test(jetzt ?? ''), `${heute} ${jetzt}`)
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung', await tageslaufAbwarten(prisma, A, heute))

const AB = tagPlus(heute, -400)
const kind = async vorname => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname: NACHNAME, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId: G1, von: AB } })
  return k.id
}
const anni = await kind('Anni'), bodo = await kind('Bodo'), cleo = await kind('Cleo')
const KINDER = [anni, bodo, cleo]
await prisma.scheduleEntry.create({ data: { employeeId: F1, shiftId: SCHICHT, date: heute, locationId: H1, gruppe: G1, ...dienstUmJetzt(jetzt) } })
await prisma.timeLog.create({ data: { employeeId: F1, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })

const chipVon = id => prisma.kindChip.findUnique({ where: { kindId: id } })
const aufenthalte = id => prisma.kindAufenthalt.findMany({ where: { kindId: id, datum: heute } })
/** Die Lage in der Tabelle, von der ein Abschnitt ausgeht: keine Aufenthalte — und genau diese Chips. */
async function lage(chips = {}) {
  await prisma.kindAufenthalt.deleteMany({ where: { kindId: { in: KINDER } } })
  await prisma.kindChip.deleteMany({ where: { kindId: { in: KINDER } } })
  for (const [kindId, nummer] of Object.entries(chips)) {
    const b = await sende(leitung, `/api/kita/kinder/${kindId}/chip`, 'PUT', { nummer })
    if (b.status !== 200) throw new Error(`Die Ausgangslage ließ sich nicht herstellen: ${zeig(b)}`)
  }
}
/** Bis zu fünf Sekunden warten, dass etwas gilt. */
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
const RECHNER = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: SCHARF, locale: 'de-DE', serviceWorkers: 'block' }
const TABLET = { viewport: { width: 820, height: 1180 }, deviceScaleFactor: SCHARF, hasTouch: true, locale: 'de-DE', serviceWorkers: 'block' }

const seitenfehler = []
async function fenster(name, art, keks, mitUhr) {
  const ctx = await browser.newContext(art)
  ctx.setDefaultTimeout(12000)
  ctx.setDefaultNavigationTimeout(90000)   // ein kalter Entwicklungsserver übersetzt die Seite erst
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('okun_whats_new_v2_location_model', '1')
      for (const rolle of ['employee', 'admin', 'company', 'okun']) localStorage.setItem(`okun_tour_done_v6:${rolle}`, '1')
    } catch { /* kein Speicher in diesem Dokument */ }
  })
  await ctx.addCookies(keks.split('; ').map(k => ({ name: k.slice(0, k.indexOf('=')), value: k.slice(k.indexOf('=') + 1), url: BASIS })))
  const seite = await ctx.newPage()
  if (mitUhr) await seite.clock.install()
  const f = { name, ctx, seite, anfragen: [] }
  const eigen = url => { const p = new URL(url).pathname; return p.startsWith('/api/kita/') || p === '/api/geraet' || p.startsWith('/api/geraet/') }
  const laufend = new Set()
  seite.on('request', q => {
    if (!eigen(q.url())) return
    laufend.add(q)
    f.anfragen.push({ pfad: new URL(q.url()).pathname, methode: q.method(), kopf: q.headers()[KOPF] ?? null, rumpf: q.postData() })
  })
  seite.on('requestfinished', q => laufend.delete(q))
  seite.on('requestfailed', q => laufend.delete(q))
  seite.on('framenavigated', fr => { if (fr === seite.mainFrame()) laufend.clear() })
  seite.on('pageerror', e => seitenfehler.push(`${name}: ${String(e).slice(0, 200)}`))

  f.ruhe = async (dauer = 4) => {
    let still = 0
    for (let n = 0; n < 150 && still < dauer; n++) {
      still = laufend.size === 0 ? still + 1 : 0
      if (still < dauer) await warte(100)
    }
    if (still < dauer) throw new Error(`${name}: Es kehrt keine Ruhe ein: ${[...laufend].map(q => `${q.method()} ${new URL(q.url()).pathname}`).join(', ')}`)
  }
  f.da = (auswahl, ms = 15000) => seite.waitForSelector(auswahl, { timeout: ms }).then(() => true, () => false)
  f.fort = (auswahl, ms = 8000) => seite.waitForSelector(auswahl, { state: 'detached', timeout: ms }).then(() => true, () => false)
  f.text = async auswahl => (await seite.locator(auswahl).count()) ? (await seite.locator(auswahl).first().innerText()).replace(/\s+/g, ' ').trim() : ''
  f.anzahl = auswahl => seite.locator(auswahl).count()
  f.lesbar = () => seite.evaluate(() => document.body.innerText)
  /** Was an eine Schnittstelle hinausging: mit welcher Methode, wie oft — und mit welchem Rumpf zuletzt. */
  f.gingen = (pfad, methode) => f.anfragen.filter(q => q.pfad === pfad && q.methode === methode)
  f.antwortAuf = async (pfad, tun, ms = 15000) => {
    await f.ruhe(1)
    const kommt = seite.waitForResponse(x => new URL(x.url()).pathname === pfad, { timeout: ms })
      .then(async x => ({ status: x.status(), body: await x.json().catch(() => ({})), methode: x.request().method(), kopf: x.request().headers()[KOPF] ?? null }), () => null)
    await tun()
    return kommt
  }
  f.oeffne = async pfad => {
    for (let anlauf = 1; anlauf <= 3; anlauf++) {
      await seite.goto(`${BASIS}${pfad}`, { waitUntil: 'domcontentloaded' })
      const laeuft = await seite.waitForFunction(() => typeof window.next !== 'undefined', null, { timeout: 15000 }).then(() => true, () => false)
      if (laeuft) return
      console.log(`  (Anlauf ${anlauf}, ${name}: Das Gerüst der Seite ist nicht angelaufen — die Seite wird noch einmal geladen.)`)
    }
  }
  f.bild = async (datei, auswahl) => {
    if (!BILDER) return
    if (auswahl) await seite.locator(auswahl).first().screenshot({ path: `${BILDER}/${datei}.png` }).catch(() => {})
    else await seite.screenshot({ path: `${BILDER}/${datei}.png` }).catch(() => {})
  }
  /** Ein Lesegerät: alle Tasten in einem Zug, vier Tausendstelsekunden auseinander, am Ende Enter. */
  f.chipVorhalten = nummer => seite.keyboard.type(`${nummer}\n`, { delay: 4 })
  /** Ein Mensch: eine Taste nach der anderen. */
  f.tippen = text => seite.keyboard.type(text, { delay: 120 })
  return f
}

// ══ 1. In der Akte: zuweisen ════════════════════════════════════════════════
console.log('\n=== 1. In der Akte: Die Leitung weist einen Chip zu ===')
const L = await fenster('Leitung', RECHNER, leitung, false)
const CHIPWEG = k => `/api/kita/kinder/${k}/chip`
const akte = async kindId => {
  await L.oeffne('/admin/kita')
  await L.da('[data-kita-reiter="kinder"]', 30000)
  await L.seite.locator('[data-kita-reiter="kinder"]').click()
  await L.da(`[data-kita="kinderliste"] [data-kind="${kindId}"]`, 30000)
  await L.seite.locator(`[data-kita="kinderliste"] [data-kind="${kindId}"]`).click()
  const steht = await L.da('[data-kita="akte"] [data-kita="chip"]', 20000)
  await L.ruhe()
  return steht
}
const ABSCHNITT = '[data-kita="akte"] [data-kita="chip"]'
const feld = () => L.seite.locator(`${ABSCHNITT} input[name="chipnummer"]`)
{
  await lage()
  check('(Ausgangslage) In Annis Akte steht der Abschnitt „Chip": Anni hat keinen',
    await akte(anni) && (await L.text(`${ABSCHNITT} [data-kita="chip-keiner"]`)).includes('Anni hat keinen Chip') && await feld().count() === 1)
  await feld().click()
  a = await L.antwortAuf(CHIPWEG(anni), () => L.chipVorhalten(N1_GETIPPT))
  const ging = L.gingen(CHIPWEG(anni), 'PUT')
  check('Ins Feld geklickt, die Nummer „eingelesen" — Enter schickt ab: zugewiesen (200)', a?.status === 200 && a.methode === 'PUT' && ging.length === 1, zeig(a))
  check('Abgeschickt wurde die Nummer, wie der Server sie kennt — und NICHT „ersetzen": In der Akte stand kein Chip',
    ging[0]?.rumpf === JSON.stringify({ nummer: N1 }), String(ging[0]?.rumpf))
  await L.da(`${ABSCHNITT} [data-kita="chip-stand"]`)
  await L.ruhe()
  const berlin = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' })
  check('In der Akte steht jetzt, worauf die Nummer endet und seit wann — und das Feld ist fort',
    await L.text(`${ABSCHNITT} [data-kita="chip-stand"]`) === `Die Nummer endet auf C3D4 · zugewiesen am ${berlin}` && await feld().count() === 0,
    await L.text(`${ABSCHNITT} [data-kita="chip-stand"]`))
  const lesbar = (await L.lesbar()).toUpperCase()
  check('Die Nummer selbst steht nirgends auf der Seite', !lesbar.includes(N1) && !lesbar.includes(N1_GETIPPT.toUpperCase()))
  await L.bild('1-akte-chip', ABSCHNITT)
}
{
  await lage({ [anni]: N1 })
  await akte(bodo)
  const vorher = L.gingen(CHIPWEG(bodo), 'PUT').length
  await feld().fill('1234567')
  await L.seite.locator(`${ABSCHNITT} [data-kita="chip-zuweisen"]`).click()
  await L.da(`${ABSCHNITT} [data-kita="chip-meldung"]`)
  await L.ruhe()
  check('Sieben Zeichen: Der Satz dazu steht da — und hinaus ging nichts',
    await L.text(`${ABSCHNITT} [data-kita="chip-meldung"]`) === 'Eine Chipnummer hat 8 bis 32 Zeichen — diese hat 7.' && L.gingen(CHIPWEG(bodo), 'PUT').length === vorher,
    await L.text(`${ABSCHNITT} [data-kita="chip-meldung"]`))
  await feld().fill(N1)
  a = await L.antwortAuf(CHIPWEG(bodo), () => L.seite.locator(`${ABSCHNITT} [data-kita="chip-zuweisen"]`).click())
  await L.ruhe()
  check('Annis Chip für Bodo: Die Absage des Servers steht da (409), Bodo hat keinen — und die Nummer steht noch im Feld',
    a?.status === 409 && (await L.text(`${ABSCHNITT} [data-kita="chip-meldung"]`)).includes('gehört schon einem anderen Kind')
      && await chipVon(bodo) === null && await feld().inputValue() === N1, `${zeig(a)} · ${await L.text(`${ABSCHNITT} [data-kita="chip-meldung"]`)}`)
}

// ══ 2. Ersetzen und wegnehmen ═══════════════════════════════════════════════
console.log('\n=== 2. In der Akte: ersetzen und wegnehmen ===')
{
  await lage({ [anni]: N1 })
  await akte(anni)
  check('(Ausgangslage) Anni hat einen Chip — ein Feld steht nicht da, nur die zwei Knöpfe',
    (await L.text(`${ABSCHNITT} [data-kita="chip-stand"]`)).startsWith('Die Nummer endet auf C3D4') && await feld().count() === 0)
  await L.seite.locator(`${ABSCHNITT} [data-kita="chip-ersetzen"]`).click()
  await feld().fill(N2)
  a = await L.antwortAuf(CHIPWEG(anni), () => L.seite.locator(`${ABSCHNITT} [data-kita="chip-zuweisen"]`).click())
  await L.ruhe()
  const ging = L.gingen(CHIPWEG(anni), 'PUT')
  check('„Durch einen anderen ersetzen": Abgeschickt wird die neue Nummer MIT „ersetzen" — und in der Akte steht die neue Endung',
    a?.status === 200 && ging[ging.length - 1]?.rumpf === JSON.stringify({ nummer: N2, ersetzen: true })
      && (await L.text(`${ABSCHNITT} [data-kita="chip-stand"]`)).startsWith('Die Nummer endet auf 5218'), `${zeig(a)} · ${ging[ging.length - 1]?.rumpf}`)
  await L.bild('2-akte-ersetzt', ABSCHNITT)

  let frage = ''
  L.seite.once('dialog', d => { frage = d.message(); void d.dismiss() })
  const vorher = L.gingen(CHIPWEG(anni), 'DELETE').length
  await L.seite.locator(`${ABSCHNITT} [data-kita="chip-wegnehmen"]`).click()
  await warte(400); await L.ruhe()
  check('„Wegnehmen" fragt nach — abgebrochen geht nichts hinaus, der Chip steht noch',
    frage.includes('Den Chip von Anni wegnehmen?') && L.gingen(CHIPWEG(anni), 'DELETE').length === vorher && (await chipVon(anni))?.endung === '5218', frage)
  L.seite.once('dialog', d => void d.accept())
  a = await L.antwortAuf(CHIPWEG(anni), () => L.seite.locator(`${ABSCHNITT} [data-kita="chip-wegnehmen"]`).click())
  await L.da(`${ABSCHNITT} [data-kita="chip-keiner"]`)
  check('Bestätigt: Der Chip ist weg — in der Tabelle und in der Akte („Anni hat keinen Chip")',
    a?.status === 200 && a.methode === 'DELETE' && await chipVon(anni) === null && await feld().count() === 1, zeig(a))
}

// ══ 3. Inzwischen hat jemand anderes einen Chip zugewiesen ══════════════════
console.log('\n=== 3. Inzwischen hat jemand anderes dem Kind einen Chip gegeben ===')
{
  await lage()
  check('(Ausgangslage) Cleos Akte ist offen: kein Chip', await akte(cleo) && await L.anzahl(`${ABSCHNITT} [data-kita="chip-keiner"]`) === 1)
  r = await sende(leitung, CHIPWEG(cleo), 'PUT', { nummer: N3 })
  check('(Ausgangslage) An einem anderen Rechner bekommt Cleo einen Chip — die offene Akte weiß davon nichts',
    r.status === 200 && await L.anzahl(`${ABSCHNITT} [data-kita="chip-keiner"]`) === 1, zeig(r))
  await feld().fill(N4)
  a = await L.antwortAuf(CHIPWEG(cleo), () => feld().press('Enter'))
  await L.da(`${ABSCHNITT} [data-kita="chip-stand"]`)
  await L.ruhe()
  check('Die Nummer geht OHNE „ersetzen" hinaus, und der Server lehnt ab (409 „hat_schon") — überschrieben ist nichts',
    a?.status === 409 && a.body.grund === 'hat_schon' && (await chipVon(cleo))?.endung === '7788', zeig(a))
  check('Die Akte zeigt jetzt den Chip, den Cleo inzwischen hat — und sagt, warum nichts zugewiesen wurde',
    (await L.text(`${ABSCHNITT} [data-kita="chip-stand"]`)).startsWith('Die Nummer endet auf 7788')
      && (await L.text(`${ABSCHNITT} [data-kita="chip-meldung"]`)).includes('hat schon einen Chip'), await L.text(`${ABSCHNITT} [data-kita="chip-meldung"]`))
  await L.seite.locator(`${ABSCHNITT} [data-kita="chip-ersetzen"]`).click()
  check('Wer jetzt „ersetzen" wählt, findet die getippte Nummer noch im Feld', await feld().inputValue() === N4, await feld().inputValue().catch(() => '—'))
  a = await L.antwortAuf(CHIPWEG(cleo), () => L.seite.locator(`${ABSCHNITT} [data-kita="chip-zuweisen"]`).click())
  await L.ruhe()
  check('… und ersetzt ihn dann ausdrücklich (200): Cleo hat den neuen', a?.status === 200 && (await chipVon(cleo))?.endung === 'DD77', zeig(a))
}

// ══ 4. Am gesperrten Tablet ═════════════════════════════════════════════════
console.log('\n=== 4. Am gesperrten Tablet: Ein Chip meldet an ===')
await lage({ [anni]: N1, [bodo]: N2, [cleo]: N3 })
r = await sende(leitung, '/api/kita/geraete', 'POST', { unitId: G1, bezeichnung: `${MARKE} Tablet` })
const geraetId = r.body.geraet?.id
const gekoppelt = r.status === 201 ? await fetch(`${BASIS}/api/geraet/koppeln`, {
  method: 'POST', headers: { [KOPF]: '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ code: r.body.code }),
}) : null
const keks = gekoppelt?.headers.getSetCookie().map(c => c.split(';')[0]).find(c => c.startsWith(`${KEKS}=`)) ?? null
const pin = await sende(f1, '/api/kita/pin', 'PUT', { pin: PIN1 })
check('(Ausgangslage) Es gibt ein gekoppeltes Tablet für die Gruppe, Greta hat eine PIN, und jedes Kind hat einen Chip',
  r.status === 201 && !!keks && pin.status === 200 && await prisma.kindChip.count({ where: { kindId: { in: KINDER } } }) === 3, `${zeig(r)} · ${zeig(pin)}`)
const G = await fenster('Tablet', TABLET, keks ?? `${KEKS}=fehlt`, true)
const B = name => `[data-geraet="${name}"]`
const CHIP = '/api/geraet/chip', ENTSPERREN = '/api/geraet/entsperren'
const geraet = () => prisma.kitaGeraet.findUnique({ where: { id: geraetId } })
{
  await G.oeffne('/geraet')
  check('(Ausgangslage) Das Tablet ist gesperrt und fragt, wer da ist', await G.da(B('gesperrt')) && await G.da(`[data-geraet-name="${F1}"]`))
  await G.ruhe()
  a = await G.antwortAuf(CHIP, () => G.chipVorhalten(N1))
  check('Annis Chip am gesperrten Tablet: Die Nummer geht an den Server — still, mit dem Kopf des Geräts (201)',
    a?.status === 201 && a.kopf === 'still' && G.gingen(CHIP, 'POST')[0]?.rumpf === JSON.stringify({ nummer: N1 }), `${zeig(a)} Kopf: ${a?.kopf}`)
  check('Das Tablet sagt „Angemeldet" — und bleibt gesperrt',
    await G.da(`${B('chip')}[data-bild="angemeldet"]`) && await G.text(B('chip-titel')) === 'Angemeldet' && await G.anzahl(B('gesperrt')) === 1, await G.text(B('chip')))
  const lesbar = await G.lesbar()
  check('Auf dem Bildschirm steht kein Name eines Kindes und keine Nummer', !lesbar.includes('Anni') && !lesbar.includes(NACHNAME) && !lesbar.toUpperCase().includes(N1), lesbar.replace(/\s+/g, ' ').slice(0, 160))
  const zeilen = await aufenthalte(anni)
  check('Gemeldet ist Anni: ein Aufenthalt vom Chip, unbestätigt', zeilen.length === 1 && zeilen[0].kommenQuelle === 'chip' && zeilen[0].bestaetigtAm === null, JSON.stringify(zeilen.map(z => [z.kommenQuelle, z.bestaetigtAm])))
  await G.bild('3-tablet-angemeldet')
  await G.seite.clock.fastForward(4100)
  check('Nach vier Sekunden ist die Meldung fort', await G.fort(B('chip')))

  a = await G.antwortAuf(CHIP, () => G.chipVorhalten(N1))
  check('Derselbe Chip noch einmal: „Du bist schon angemeldet" — und es bleibt bei dem einen Aufenthalt',
    a?.status === 200 && await G.da(`${B('chip')}[data-bild="schon"]`) && (await aufenthalte(anni)).length === 1, zeig(a))
  await G.seite.clock.fastForward(4100); await G.fort(B('chip'))
  a = await G.antwortAuf(CHIP, () => G.chipVorhalten(NIEMAND))
  check('Ein Chip, den das Tablet nicht kennt: Es sagt das — und bittet, in der Gruppe Bescheid zu sagen',
    a?.status === 404 && await G.da(`${B('chip')}[data-bild="unbekannt"]`) && (await G.text(B('chip-text'))).includes('Bescheid'), `${zeig(a)} · ${await G.text(B('chip'))}`)
  await G.seite.clock.fastForward(4100); await G.fort(B('chip'))
}

// ══ 5. Eine PIN bleibt eine PIN ═════════════════════════════════════════════
console.log('\n=== 5. Ein Chip ist keine PIN — und eine PIN kein Chip ===')
{
  await G.seite.locator(`[data-geraet-name="${F1}"]`).click()
  check('(Ausgangslage) Gretas PIN-Feld ist offen, leer', await G.da(B('pinfeld')) && await G.seite.locator(B('pin-punkte')).getAttribute('data-anzahl') === '0')
  await G.ruhe()
  const entsperrenVorher = G.gingen(ENTSPERREN, 'POST').length
  a = await G.antwortAuf(CHIP, () => G.chipVorhalten(N2))
  await warte(300); await G.ruhe()
  check('Bodos Chip, vorgehalten, während das PIN-Feld offen ist: Er meldet an (201)', a?.status === 201 && (await aufenthalte(bodo)).length === 1, zeig(a))
  check('Im PIN-Feld steht davon keine Ziffer', await G.seite.locator(B('pin-punkte')).getAttribute('data-anzahl') === '0', String(await G.seite.locator(B('pin-punkte')).getAttribute('data-anzahl')))
  check('… und es ging kein Entsperren hinaus: Für Greta zählt kein Fehlversuch',
    G.gingen(ENTSPERREN, 'POST').length === entsperrenVorher && (await prisma.kitaPin.findFirst({ where: { employeeId: F1 } }))?.fehlversuche === 0)
  await G.bild('4-tablet-pinfeld-chip')
  await G.seite.clock.fastForward(4100); await G.fort(B('chip'))

  await G.tippen('25')
  check('Zwei Ziffern von Hand: Sie stehen im PIN-Feld', await bisGilt(async () => await G.seite.locator(B('pin-punkte')).getAttribute('data-anzahl') === '2'),
    String(await G.seite.locator(B('pin-punkte')).getAttribute('data-anzahl')))
  a = await G.antwortAuf(ENTSPERREN, () => G.seite.keyboard.type('80\n', { delay: 0 }))
  check('Der Rest der PIN blitzschnell und sofort Enter — keine Chipnummer, sondern eine PIN: Das Tablet ist offen',
    a?.status === 200 && await G.da(B('offen')) && await G.da('[data-kita="liste"]'), zeig(a))
  await G.ruhe()
}

// ══ 6. Am offenen Tablet ════════════════════════════════════════════════════
console.log('\n=== 6. Am offenen Tablet: Die Liste sagt, wer sich mit dem Chip gemeldet hat ===')
const zeileVon = kindId => `[data-kind="${kindId}"]`
{
  check('In der Liste stehen Anni und Bodo als gemeldet — „mit dem Chip"',
    await G.da(`${zeileVon(anni)}[data-stand="gemeldet"]`) && (await G.text(zeileVon(anni))).includes('mit dem Chip gemeldet — noch nicht bestätigt')
      && (await G.text(zeileVon(bodo))).includes('mit dem Chip gemeldet'), await G.text(zeileVon(anni)))
  // Was DASTEHT, nicht was im Bild steht: Die Überschrift wird in Großbuchstaben gezeigt. Die erste Fassung dieser
  // Prüfung suchte „von den Eltern gemeldet" klein geschrieben im sichtbaren Text — und fand die Überschrift nicht.
  const ueberschrift = await G.seite.locator('[data-abschnitt="gemeldet"] > p').first().textContent().catch(() => '')
  check('Über den beiden steht „Mit dem Chip gemeldet · 2"', ueberschrift === 'Mit dem Chip gemeldet · 2', String(ueberschrift))
  const allesKlein = (await G.seite.evaluate(() => document.body.textContent ?? '')).toLowerCase()
  check('Nirgends auf der Seite heißt es, die Eltern hätten gemeldet', !allesKlein.includes('von den eltern') && !allesKlein.includes('von eltern') && !allesKlein.includes('die eltern haben'),
    (allesKlein.match(/.{30}eltern.{30}/) ?? [''])[0])
  check('Der Hinweis über der Liste zählt zwei Kinder, die gemeldet und noch nicht bestätigt sind — ohne „von den Eltern"',
    (await G.text('[data-kita="erst-klaeren"]')).includes('2 Kinder sind gemeldet und noch nicht bestätigt.'), await G.text('[data-kita="erst-klaeren"]'))
  await G.bild('5-tablet-liste-chip')
  await G.seite.locator(`${zeileVon(anni)} button`).first().click()
  await G.da('[data-kita="kindblatt"]')
  check('In Annis Blatt steht, dass sie sich mit dem Chip angemeldet hat — und dass das erst zählt, wenn es jemand bestätigt',
    /Anni hat sich um \d\d:\d\d mit dem Chip angemeldet\. Das zählt erst, wenn es jemand aus der Gruppe bestätigt\./.test(await G.text('[data-kita="elternmeldung"]')),
    await G.text('[data-kita="elternmeldung"]'))
  const blatt = (await G.seite.locator('[data-kita="kindblatt"]').first().textContent() ?? '').toLowerCase()
  check('Auch unter „Heute" steht die Meldung als „mit dem Chip, unbestätigt" — von Eltern ist im Blatt keine Rede',
    blatt.includes('mit dem chip, unbestätigt') && !blatt.includes('von eltern') && !blatt.includes('die eltern haben'), (blatt.match(/.{20}unbestätigt.{0,10}/) ?? [''])[0])
  await G.bild('6-blatt-chip', '[data-kita="kindblatt"]')
  a = await G.antwortAuf('/api/kita/aufenthalt', () => G.seite.locator('[data-kita="elternmeldung"] button').first().click())
  check('Greta bestätigt: Anni ist da — derselbe Aufenthalt, jetzt mit ihrer Bestätigung',
    [200, 201].includes(a?.status) && await G.da(`${zeileVon(anni)}[data-stand="da"]`) && (await aufenthalte(anni)).length === 1 && (await aufenthalte(anni))[0].bestaetigtAm !== null, zeig(a))
  await G.seite.keyboard.press('Escape').catch(() => {})
  await G.ruhe()
}
{
  // Cleo kommt, während das Tablet offen ist.
  await G.seite.locator('body').click({ position: { x: 5, y: 5 } }).catch(() => {})
  a = await G.antwortAuf(CHIP, () => G.chipVorhalten(N3))
  check('Cleos Chip am offenen Tablet: „Angemeldet" steht über der Liste (201)', a?.status === 201 && await G.da(`${B('chip')}[data-bild="angemeldet"]`), zeig(a))
  await G.seite.clock.fastForward(HALBE_MINUTE)
  check('Spätestens eine halbe Minute später steht Cleo in der Liste als gemeldet — ohne dass jemand getippt hat',
    await G.da(`${zeileVon(cleo)}[data-stand="gemeldet"]`, 8000) && (await G.text(zeileVon(cleo))).includes('mit dem Chip gemeldet'), await G.text(zeileVon(cleo)))
  await G.ruhe()
}
{
  // Fünf Minuten lang hält alle halbe Minute ein Kind einen Chip vor. Niemand aus dem Team berührt das Tablet.
  await prisma.kitaGeraet.update({ where: { id: geraetId }, data: { entsperrtBis: new Date(Date.now() + 5 * 60_000) } })
  let gesperrt = false, halbeMinuten = 0, gelesen = 0
  for (let n = 0; n < 11 && !gesperrt; n++) {
    await G.seite.clock.fastForward(HALBE_MINUTE)
    await warte(250); await G.ruhe()
    gesperrt = await G.anzahl(B('gesperrt')) > 0
    if (gesperrt) break
    halbeMinuten++
    const b = await G.antwortAuf(CHIP, () => G.chipVorhalten(NIEMAND), 6000)
    if (b?.status === 404) gelesen++
    await warte(250); await G.ruhe()
  }
  check('Ein Chip ist keine Berührung: Alle halbe Minute wird einer vorgehalten, niemand tippt — und das Tablet sperrt trotzdem',
    gesperrt && halbeMinuten >= 4 && gelesen === halbeMinuten, `gesperrt: ${gesperrt} · ${gelesen} Chips in ${halbeMinuten} halben Minuten davor`)
  check('… und auf dem Server ist es auch zu', await bisGilt(async () => ((await geraet())?.entsperrtBis?.getTime() ?? 0) <= Date.now()))
}

// ══ 7. Ein Knopf bleibt ein Knopf ═══════════════════════════════════════════
console.log('\n=== 7. Die Tastatur gehört weiter den Menschen ===')
{
  await G.seite.locator(`[data-geraet-name="${F1}"]`).click()
  await G.da(B('pinfeld'))
  a = await G.antwortAuf(ENTSPERREN, () => G.seite.keyboard.type(`${PIN1}\n`, { delay: 120 }))
  check('Die PIN, Ziffer für Ziffer getippt und mit Enter bestätigt, entsperrt — auch ein Enter, vor dem nichts gehalten wird, läuft seinen Weg',
    a?.status === 200 && await G.da(B('offen')), zeig(a))
  await G.ruhe()
  await G.seite.locator(B('fertig')).focus()
  await G.seite.keyboard.press('Enter')
  check('„Fertig", mit der Eingabetaste gedrückt, sperrt das Tablet — Enter allein ist kein Chip', await G.da(B('gesperrt'), 8000))
  await G.ruhe()
}

// ══ 8. Was über die ganze Prüfung galt ══════════════════════════════════════
console.log('\n=== 8. Was über die ganze Prüfung galt ===')
check('Keine Seite hat einen Fehler geworfen', seitenfehler.length === 0, seitenfehler.join(' · '))
check('Jede Meldung eines Chips ging still hinaus — keine hat das Tablet offen gehalten',
  G.gingen(CHIP, 'POST').length >= 8 && G.gingen(CHIP, 'POST').every(q => q.kopf === 'still'), `${G.gingen(CHIP, 'POST').length} Meldungen`)

console.log('\n=== 9. Aufräumen ===')
await endzustand()
check('Von der Prüfung ist nichts übrig: kein Haus, kein Kind, kein Chip, kein Gerät',
  await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { nachname: NACHNAME, customerId: A } }) === 0
    && await prisma.kindChip.count({ where: { kindId: { in: KINDER } } }) === 0 && await prisma.kitaGeraet.count({ where: { locationId: H1 } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
