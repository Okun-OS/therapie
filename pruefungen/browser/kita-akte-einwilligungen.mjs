// §371 Kita-Edition, Stufe 8: Die Einwilligungen in der Akte des Kindes — am Bildschirm.
//
// Was die Schnittstelle liefert, zählt `as-kita-einwilligung-akte`. Diese
// Prüfung sieht nach, was die LEITUNG davon zu sehen bekommt, wenn sie die
// Akte eines Kindes öffnet:
//
//   • Der Abschnitt steht in der Akte, nach den Erklärungen zum Heimweg, und
//     sagt, wozu er da ist — und dass sich hier nichts eintragen lässt.
//   • Je Thema: was gilt, und woraus. Die Antworten, die zählen, stehen offen
//     da; was davor war (das Ja vor dem Widerruf), ist zugeklappt und lässt
//     sich aufklappen. Der Text des Themas ebenso, mit seinen Absätzen.
//   • Wer noch nicht geantwortet hat, steht dabei — und wer es nicht kann,
//     weil er keinen Zugang für Eltern hat.
//   • Ein beendetes Thema steht nur da, wo es eine Antwort gibt, zuletzt und
//     ohne Stand. Ist die Betreuung beendet, gilt das für jedes Thema.
//   • Der Abschnitt hat NICHTS zum Antippen außer dem Aufklappen.
//   • Er sagt, von wann sein Stand ist. Antwortet eine Mutter, während die
//     Akte offen ist, steht es nach dem nächsten Öffnen da.
//   • Am Telefon ragt nichts über den Rand, auch kein langes Wort im Titel,
//     und jede Zeile zum Aufklappen ist mindestens 44 Punkte hoch.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus mit einer Gruppe, eigenen Kindern
// und Zugängen), nichts Gedeckeltes zählen (genaue Texte, Namen und
// Zeitpunkte), jede Fähigkeit mit Gegenprobe (`gegenproben/s371.py`).
//
// WAS SIE NICHT PRÜFEN KANN
// Ein echtes Telefon — das hier ist ein Browser in Telefonbreite. Tastatur
// und Vorleseprogramm. Und dass die Leitung die Zeile „Stand vom …" liest.
//
// WAS NICHT GEBAUT IST — UND HIER ALS AUSGANGSLAGE FESTGEHALTEN WIRD
// Die offene Akte lädt nicht von selbst neu (STAND.md, §373). Abschnitt 5
// hält das fest, damit der Check danach etwas beweist: Erst nach dem
// erneuten Öffnen steht die neue Antwort da.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'ake-browser-haus'
const G1 = 'ake-browser-gruppe'
const MARKE = 'ake-browser'
const NACHNAME = 'Aktenbrowser'
const MAIL = {
  leitung: 'ake-browser-leitung@pruefung.test', mutter: 'ake-browser-mutter@pruefung.test', vater: 'ake-browser-vater@pruefung.test',
}
const KENNWORT = 'Test1234!'
const MUTTER = 'Akte Browser Mutter', VATER = 'Akte Browser Vater', VORMUND = 'Akte Browser Vormund'
const T_CREME = 'Sonnencreme auftragen', T_FOTOS = 'Fotos im Gruppenraum'
// Ein Wort von 41 Zeichen: Am Telefon passt es in keine Zeile — es muss umbrechen.
const T_AUSFLUG = 'Ausflug zum Naturkundemuseumssonderausstellungsbesuch mit der Straßenbahn'
const TEXT = 'Wir hängen Fotos aus dem Alltag im Gruppenraum auf.\n\nZu sehen sind sie nur für Eltern und Team.'
const ZONE = 'Europe/Berlin'

let ok = 0, fail = 0
const SOFORT_ENDEN = process.env.PRUEF_SOFORT_ENDEN === '1'   // für Gegenproben, siehe `kita-tuer.mjs`
const check = (name, wahr, info = '') => {
  console.log(`  ${wahr ? '✓ PASS' : '✗ FAIL'}  ${name}${info ? `\n           ${info}` : ''}`)
  wahr ? ok++ : fail++
  if (!wahr && SOFORT_ENDEN) throw new Error(`Beim ersten roten Check beendet: ${name}`)
}
const zeig = w => JSON.stringify(w)?.slice(0, 300)

async function anmelden(email) {
  const r = await fetch(`${BASIS}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: KENNWORT }),
  })
  if (!r.ok) throw new Error(`Anmeldung ${email}: HTTP ${r.status}`)
  return r.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
}
const sende = async (cookie, pfad, methode, rumpf) => {
  const r = await fetch(`${BASIS}${pfad}`, {
    method: methode, headers: { cookie, 'Content-Type': 'application/json' },
    body: rumpf === undefined ? undefined : JSON.stringify(rumpf),
  })
  return { status: r.status, body: await r.json().catch(() => ({})) }
}

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({ where: { locationId: H1 }, select: { id: true } })).map(k => k.id)
  const themen = (await prisma.kitaEinwilligungsthema.findMany({ where: { locationId: H1 }, select: { id: true } })).map(t => t.id)
  // Erst die Antworten (an ihnen hängen Kind UND Thema), dann die Themen.
  await prisma.kindEinwilligung.deleteMany({ where: { OR: [{ kindId: { in: ids } }, { themaId: { in: themen } }] } })
  await prisma.kitaEinwilligungsthema.deleteMany({ where: { id: { in: themen } } })
  for (const m of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[m].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: G1 } })
  await prisma.planningUnit.deleteMany({ where: { id: G1 } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  // Diese Prüfung tippt kein falsches Kennwort — die Zeile steht da, falls ein Lauf mittendrin abbrach.
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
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
await wegraeumen()

// ══ Einrichten ═════════════════════════════════════════════════════════════
const hash = await bcrypt.hash(KENNWORT, 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Akte', address: 'Prüfweg 21', city: 'Berlin', state: 'BE', adminId: MARKE } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Aktenbären', type: 'gruppe', sortOrder: 1 } })
const uLeitung = await prisma.user.create({ data: { email: MAIL.leitung, name: 'Akte Browser Leitung', role: 'admin', passwordHash: hash, customerId: A, locationId: H1 } })

const okun = await anmelden('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const leitung = await anmelden(MAIL.leitung)
const heute = (await sende(leitung, '/api/kita/uebersicht', 'GET')).body.tag
if (!/^\d{4}-\d{2}-\d{2}$/.test(heute ?? '')) {
  console.log('✗ Der Server nennt keinen Tag — nichts gemessen.')
  await endzustand(); await prisma.$disconnect(); process.exit(1)
}
// Erst der tägliche Lauf, dann die Elternkonten — die Begründung steht in `kita-termine.mjs`.
for (let n = 0; n < 120; n++) {
  const stand = await prisma.orgSettings.findUnique({ where: { customerId: A }, select: { kitaAufgeraeumtAm: true } })
  if (stand?.kitaAufgeraeumtAm && stand.kitaAufgeraeumtAm >= heute) break
  await new Promise(f => setTimeout(f, 250))
}
const uMutter = await prisma.user.create({ data: { email: MAIL.mutter, name: MUTTER, role: 'sorgeberechtigt', passwordHash: hash, customerId: A } })
const uVater = await prisma.user.create({ data: { email: MAIL.vater, name: VATER, role: 'sorgeberechtigt', passwordHash: hash, customerId: A } })
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const AB = tagPlus(heute, -200)

const kind = async (vorname, mehr = {}) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname: NACHNAME, betreuungVon: AB, ...mehr } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId: G1, von: AB } })
  return k.id
}
// Ein Kontakt entsteht über die Schnittstelle (der Name liegt verschlüsselt); das Konto dahinter stellt die
// Prüfung danach in der Datenbank her — so, wie es nach einer angenommenen Einladung dastünde.
const kontakt = async (kindId, name, userId) => {
  const k = await sende(leitung, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis: 'Elternteil', sorgeberechtigt: true })
  if (k.status !== 201 && k.status !== 200) throw new Error(`Kontakt für ${name}: ${zeig(k)}`)
  if (userId) await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
}
/*
 * Wer hier wohnt:
 *
 *   Anna  Mutter und Vater, beide mit Zugang
 *   Bodo  die Mutter — und ein Vormund OHNE Zugang für Eltern
 *   Cleo  niemand eingetragen
 *   Jana  die Mutter; ihre Betreuung endet im Lauf der Prüfung (gestern), NACH ihrer Antwort
 *   Karl  Betreuung gestern beendet, niemand eingetragen, nie eine Antwort
 */
const anna = await kind('Anna'), bodo = await kind('Bodo'), cleo = await kind('Cleo'), jana = await kind('Jana')
const karl = await kind('Karl', { betreuungBis: tagPlus(heute, -1) })
await kontakt(anna, MUTTER, uMutter.id)
await kontakt(anna, VATER, uVater.id)
await kontakt(bodo, MUTTER, uMutter.id)
await kontakt(bodo, VORMUND, null)
await kontakt(jana, MUTTER, uMutter.id)
const mutter = await anmelden(MAIL.mutter), vater = await anmelden(MAIL.vater)

const ja = async (wer, kindId, themaId, name) => {
  const sicht = (await sende(wer, '/api/eltern/einwilligungen', 'GET')).body.kinder?.find(k => k.kindId === kindId)?.themen.find(t => t.themaId === themaId)
  return sende(wer, '/api/eltern/einwilligungen', 'POST', { kindId, themaId, antwort: 'ja', name, passwort: KENNWORT, fassung: sicht?.fassung })
}
const nein = (wer, kindId, themaId) => sende(wer, '/api/eltern/einwilligungen', 'POST', { kindId, themaId, antwort: 'nein' })
const themaNeu = (titel, mehr = {}) => sende(leitung, '/api/kita/einwilligungen', 'POST', { locationId: H1, titel, text: TEXT, ...mehr })
/** Wie der Abschnitt Tag und Zeitpunkt schreibt — in der Zeitzone, in der auch der Browser dieser Prüfung läuft. */
const datum = d => new Date(d).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: ZONE })
const zeit = d => new Date(d).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: ZONE })
/** Die Antworten zu einem Kind und Thema, die älteste zuerst — als die Zeitpunkte, die der Abschnitt zeigen muss. */
const zeitenVon = async (kindId, themaId) => (await prisma.kindEinwilligung.findMany({
  where: { kindId, themaId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], select: { createdAt: true },
})).map(z => zeit(z.createdAt))
/** Wie oft die Leitung die Akte dieses Kindes geöffnet hat — laut Zugriffsprotokoll. */
const geoeffnet = kindId => prisma.kitaZugriff.count({ where: { userId: uLeitung.id, kindId, art: 'kontakte' } })
console.log('Ausgangszustand: Edition an, ein eigenes Haus mit einer Gruppe, fünf Kindern, einer Leitung und zwei Elternzugängen — noch kein Thema\n')

// Deutsche Umgebung für den Browser und das Bild der ganzen Seite: Begründung in `kita-nachweise.mjs`.
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: BILDER ? 2 : 1, isMobile: true, hasTouch: true, locale: 'de-DE', timezoneId: ZONE }
const RECHNER = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: BILDER ? 2 : 1, locale: 'de-DE', timezoneId: ZONE }

const ausnahmen = [], warnungen = []
/** Je Fenster: jede Anfrage der SEITE nach einer Akte — die Kennung des Kindes, in der Reihenfolge der Antworten. */
const akteAnfragen = {}
/** Je Fenster: alles, was die Seite SCHREIBT (alles außer GET) an die Schnittstellen der Kita. */
const geschrieben = {}
async function fenster(art, name) {
  const ctx = await browser.newContext(art)
  // Kürzer warten, und jeder Handgriff trägt `.catch(() => {})` — was fehlt, sagt der Check danach (siehe `kita-aktenfelder.mjs`).
  ctx.setDefaultTimeout(12000)
  ctx.setDefaultNavigationTimeout(60000)
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('okun_whats_new_v2_location_model', '1')
      for (const r of ['employee', 'admin', 'company', 'okun']) localStorage.setItem(`okun_tour_done_v6:${r}`, '1')
    } catch { /* kein Speicher in diesem Dokument */ }
  })
  akteAnfragen[name] = []
  geschrieben[name] = []
  ctx.on('page', seite => {
    seite.on('pageerror', e => {
      if (!/Failed to fetch|NetworkError|The operation was aborted/i.test(String(e.message))) ausnahmen.push(String(e.message).slice(0, 160))
    })
    seite.on('console', m => { if (m.type() === 'error' && /^Warning: /.test(m.text())) warnungen.push(m.text().slice(0, 160)) })
  })
  // Nur, was die SEITE schickt: Wo der Dienst im Browser läuft, reicht er jede Anfrage weiter — das Fenster sähe sie zweimal.
  ctx.on('response', r => {
    const a = r.request()
    if (a.serviceWorker()) return
    const pfad = new URL(a.url()).pathname
    const akte = pfad.match(/^\/api\/kita\/kinder\/([^/]+)$/)
    if (a.method() === 'GET' && akte) akteAnfragen[name].push(akte[1])
    if (a.method() !== 'GET' && pfad.startsWith('/api/kita/')) geschrieben[name].push(`${a.method()} ${pfad}`)
  })
  return { ctx, seite: await ctx.newPage() }
}
async function einloggen(seite, email) {
  for (let anlauf = 1; anlauf <= 3; anlauf++) {
    if (!seite.url().includes('/login')) await seite.goto(`${BASIS}/login`, { waitUntil: 'domcontentloaded' })
    await seite.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
    await seite.waitForTimeout(2000)
    await seite.fill('input[type="email"]', email).catch(() => {})
    await seite.fill('input[type="password"]', KENNWORT).catch(() => {})
    await seite.click('button[type="submit"]', { force: true }).catch(() => {})
    await seite.waitForFunction(() => !location.pathname.startsWith('/login'), { timeout: 20000 }).catch(() => {})
    if (!seite.url().includes('/login')) break
  }
  await seite.waitForTimeout(1500)
  return !seite.url().includes('/login')
}
async function sitzung(email, art, name) {
  const f = await fenster(art, name)
  if (!(await einloggen(f.seite, email))) {
    console.log(`\n✗ Die Anmeldung von ${email} ist nicht durchgegangen — nichts gemessen.`)
    await browser.close(); await endzustand(); await prisma.$disconnect(); process.exit(1)
  }
  return f
}
const bild = async (seite, name) => {
  if (!BILDER) return
  // Mit offenem Dialog nur das Fenster: Das Bild der ganzen Seite setzt ihn falsch zusammen (die Seite scheint dann durch).
  const dialog = await seite.locator('[role="dialog"]').count() > 0
  await seite.screenshot({ path: `${BILDER}/${name}.png`, fullPage: !dialog }).catch(() => {})
}
const ueberbreit = seite => seite.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
/** Der Text einer Stelle — und ein leerer, wenn es sie nicht gibt: Eine Prüfung soll durchfallen, nicht umfallen. */
const textVon = async ort => (await ort.count()) ? (await ort.first().innerText()).replace(/\s+/g, ' ').trim() : ''
const texte = async ort => (await ort.allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim())

const zuDenKindern = async seite => {
  await seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-kita-reiter="kinder"]', { timeout: 30000 }).catch(() => {})
  await seite.locator('[data-kita-reiter="kinder"]').click().catch(() => {})
  await seite.waitForSelector(`[data-kita="kinderliste"] [data-kind="${anna}"]`, { timeout: 30000 }).catch(() => {})
}
/** Der Filter über der Liste: „In Betreuung" oder „Betreuung beendet". */
const filter = async (seite, wert, kindId) => {
  await seite.locator('[data-kita="kinder"] select').nth(1).selectOption(wert).catch(() => {})
  await seite.waitForSelector(`[data-kita="kinderliste"] [data-kind="${kindId}"]`, { timeout: 15000 }).catch(() => {})
}
const abschnitt = seite => seite.locator('[data-kita="akte"] [data-kita="akte-einwilligungen"]')
const akteAuf = async (seite, kindId) => {
  await seite.locator(`[data-kita="kinderliste"] [data-kind="${kindId}"]`).click().catch(() => {})
  await seite.waitForSelector('[data-kita="akte"] [data-kita="akte-einwilligungen"]', { timeout: 20000 }).catch(() => {})
  await seite.waitForTimeout(400)
  await abschnitt(seite).evaluate(el => el.scrollIntoView({ block: 'start' })).catch(() => {})
}
const akteZu = async seite => {
  await seite.locator('[role="dialog"] button[aria-label="Schließen"]').first().click({ force: true }).catch(() => {})
  await seite.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 10000 }).catch(() => {})
}
const karten = seite => abschnitt(seite).locator('[data-kita="akte-einwilligung"]')
const karte = (seite, themaId) => abschnitt(seite).locator(`[data-kita="akte-einwilligung"][data-thema="${themaId}"]`)
const titel = seite => texte(karten(seite).locator('p.font-semibold'))
const marke = (seite, themaId) => textVon(karte(seite, themaId).locator('[data-kita="akte-einwilligung-stand"]'))
const gilt = (seite, themaId) => texte(karte(seite, themaId).locator('[data-kita="akte-einwilligung-gilt"] > li'))
const frueher = (seite, themaId) => karte(seite, themaId).locator('[data-kita="akte-einwilligung-frueher"]')
const erklaerung = seite => textVon(abschnitt(seite).locator('[data-kita="akte-einwilligungen-erklaerung"]'))
const standzeile = seite => textVon(abschnitt(seite).locator('[data-kita="akte-einwilligungen-stand"]'))
const STAND = /^Stand vom (\d{2}\.\d{2}\.\d{4}, \d{2}:\d{2}) Uhr\. Was Eltern danach antworten, steht hier, wenn die Akte neu geöffnet wird\.$/
/** Die Uhrzeit aus der Zeile „Stand vom …" — und ob sie von JETZT ist (diese Minute, die davor oder die danach). */
const standIstVonJetzt = (text, vor = 0) => {
  const m = text.match(STAND)
  return !!m && [-60000, 0, 60000].some(d => zeit(Date.now() + vor + d) === m[1])
}
/** Die niedrigste Zeile zum Aufklappen im Abschnitt, in Punkten — und wie viele es sind. */
const aufklappzeilen = seite => abschnitt(seite).locator('summary').evaluateAll(alle => ({
  zahl: alle.length, niedrigste: alle.length ? Math.round(Math.min(...alle.map(el => el.getBoundingClientRect().height))) : 0,
})).catch(() => ({ zahl: -1, niedrigste: 0 }))
/**
 * Was im Abschnitt über den Rand ragt: Stellen, deren KASTEN über den Abschnitt hinausgeht — und Stellen, deren
 * SCHRIFT aus dem eigenen Kasten läuft.
 *
 * Die erste Fassung maß nur die Kästen. Ein Wort, das nicht umbricht, läuft aber aus einem Kasten heraus, der
 * selbst brav schmal bleibt (`min-w-0`): Die Gegenprobe H75 nahm dem Titel das Umbrechen, das Wort stand quer
 * über dem Rand der Karte — und die Prüfung blieb grün.
 */
const ragtHinaus = seite => abschnitt(seite).evaluate(el => {
  const r = el.getBoundingClientRect()
  const raus = []
  for (const f of el.querySelectorAll('p, span, li, summary, h3')) {
    const b = f.getBoundingClientRect()
    if (!b.width) continue
    const kasten = b.right > r.right + 1 || b.left < r.left - 1
    const schrift = f.clientWidth > 0 && f.scrollWidth > f.clientWidth + 1
    if (kasten || schrift) raus.push(`${schrift ? 'Schrift' : 'Kasten'}: ${(f.textContent ?? '').trim().slice(0, 30)}`)
  }
  return raus
}).catch(() => ['nicht messbar'])

// ══ 1. Ohne Thema ══════════════════════════════════════════════════════════
console.log('=== 1. Die Einrichtung fragt nach nichts ===')
const le = await sitzung(MAIL.leitung, RECHNER, 'leitung')
const seite = le.seite
await zuDenKindern(seite)
await akteAuf(seite, anna)
check('In Annas Akte steht der Abschnitt „Einwilligungen"',
  await abschnitt(seite).count() === 1 && ((await abschnitt(seite).locator('h3').textContent().catch(() => '')) ?? '').trim() === 'Einwilligungen',
  `${await abschnitt(seite).count()} · ${await abschnitt(seite).locator('h3').textContent().catch(() => '')}`)
check('Er steht NACH den Erklärungen zum Heimweg und VOR den Kontakten',
  await seite.evaluate(() => {
    const e = document.querySelector('[data-kita="akte"] [data-kita="erklaerungen"]')
    const w = document.querySelector('[data-kita="akte"] [data-kita="akte-einwilligungen"]')
    const k = document.querySelector('[data-kita="akte"] [data-kita="kontakte"]')
    return !!e && !!w && !!k
      && !!(e.compareDocumentPosition(w) & Node.DOCUMENT_POSITION_FOLLOWING) && !!(w.compareDocumentPosition(k) & Node.DOCUMENT_POSITION_FOLLOWING)
  }).catch(() => false))
let t = await erklaerung(seite)
check('Er sagt, wozu er da ist — und dass sich hier nichts eintragen lässt',
  t === 'Wozu die Eltern für Anna eingewilligt haben. Antworten können nur sie, in ihrem Zugang — hier lässt sich nichts eintragen.', t)
t = await textVon(abschnitt(seite).locator('[data-kita="akte-einwilligungen-leer"]'))
check('Ohne Thema steht da: „Die Einrichtung fragt im Augenblick nach nichts." — und kein Thema',
  t === 'Die Einrichtung fragt im Augenblick nach nichts.' && await karten(seite).count() === 0, `${t} · ${await karten(seite).count()}`)
t = await standzeile(seite)
check('Er sagt, von wann sein Stand ist — von jetzt — und wie man den nächsten bekommt', standIstVonJetzt(t), t)
const ersterStand = t.match(STAND)?.[1] ?? ''
await akteZu(seite)

// ══ 2. Was für Anna gilt ═══════════════════════════════════════════════════
console.log('\n=== 2. Was gilt — und woraus ===')
let r = await themaNeu(T_CREME)
const tCreme = r.body.id
const schritte = [r.status]
r = await themaNeu(T_FOTOS, { fuerGruppe: true })
const tFotos = r.body.id
schritte.push(r.status)
r = await themaNeu(T_AUSFLUG)
const tAusflug = r.body.id
schritte.push(r.status)
// Anna, Fotos: die Mutter Ja, der Vater Nein, der Vater Ja, die Mutter widerruft.
for (const antwort of [() => ja(mutter, anna, tFotos, MUTTER), () => nein(vater, anna, tFotos), () => ja(vater, anna, tFotos, VATER), () => nein(mutter, anna, tFotos)]) {
  schritte.push((await antwort()).status)
}
schritte.push((await ja(mutter, bodo, tCreme, MUTTER)).status)
schritte.push((await ja(mutter, jana, tFotos, MUTTER)).status)
schritte.push((await sende(leitung, `/api/kita/einwilligungen/${tCreme}`, 'PATCH', { aktion: 'beenden' })).status)
await prisma.kind.update({ where: { id: jana }, data: { betreuungBis: tagPlus(heute, -1) } })
const themen = Object.fromEntries((await prisma.kitaEinwilligungsthema.findMany({ where: { locationId: H1 } })).map(x => [x.id, x]))
check('(Ausgangslage) Drei Themen — Sonnencreme (beendet), Fotos (für die Gruppe freigegeben), Ausflug —, vier Antworten zu Anna und den Fotos, je eine zu Bodo und Jana; Janas Betreuung ist seit gestern beendet',
  schritte.join() === '201,201,201,201,201,201,201,201,201,200' && themen[tCreme]?.beendetAm !== null && themen[tFotos]?.fuerGruppe === true
    && await prisma.kindEinwilligung.count({ where: { kindId: anna, themaId: tFotos } }) === 4
    && await prisma.kindEinwilligung.count({ where: { kindId: { in: [anna, bodo, cleo, jana, karl] } } }) === 6, schritte.join())

await akteAuf(seite, anna)
check('Anna: zwei Themen, in der Reihenfolge, in der gefragt wurde — die beendete Sonnencreme steht nicht da, für Anna hat dazu nie jemand geantwortet',
  (await titel(seite)).join(' | ') === `${T_FOTOS} | ${T_AUSFLUG}`, (await titel(seite)).join(' | '))
check('Fotos: „nicht eingewilligt"', await marke(seite, tFotos) === 'nicht eingewilligt', await marke(seite, tFotos))
t = await textVon(karte(seite, tFotos).locator('p.text-xs').first())
check('Darunter: seit wann gefragt wird — und dass die Gruppe sieht, ob eingewilligt ist',
  t === `wird gefragt seit ${datum(themen[tFotos].createdAt)} · Die Gruppe sieht, ob eingewilligt ist.`, t)
t = await textVon(karte(seite, tAusflug).locator('p.text-xs').first())
check('GEGENPROBE: Beim Ausflug (nicht freigegeben) steht der Satz zur Gruppe nicht',
  t === `wird gefragt seit ${datum(themen[tAusflug].createdAt)}` && await karte(seite, tAusflug).locator('[data-kita="akte-einwilligung-gruppe"]').count() === 0, t)
const zFotos = await zeitenVon(anna, tFotos)
t = (await gilt(seite, tFotos)).join(' | ')
check('Was zählt, steht offen da: das Ja des Vaters und der Widerruf der Mutter — mit Namen und Zeitpunkt',
  zFotos.length === 4 && t === `${VATER}: eingewilligt · ${zFotos[2]} | ${MUTTER}: widerrufen · ${zFotos[3]}`, t)
check('Was davor war, ist zugeklappt: „2 frühere Antworten — sie zählen nicht mehr"',
  await frueher(seite, tFotos).evaluate(el => el.tagName === 'DETAILS' && !el.open).catch(() => false)
    && await textVon(frueher(seite, tFotos).locator('summary')) === '2 frühere Antworten — sie zählen nicht mehr'
    && await frueher(seite, tFotos).locator('li').first().isVisible().catch(() => true) === false,
  await textVon(frueher(seite, tFotos).locator('summary')))
await frueher(seite, tFotos).locator('summary').click().catch(() => {})
t = (await texte(frueher(seite, tFotos).locator('li'))).join(' | ')
check('Aufgeklappt: das Ja der Mutter und das Nein des Vaters — das Nein ist KEIN Widerruf',
  await frueher(seite, tFotos).locator('li').first().isVisible().catch(() => false)
    && t === `${MUTTER}: eingewilligt · ${zFotos[0]} | ${VATER}: nicht eingewilligt · ${zFotos[1]}`, t)
const textfeld = karte(seite, tFotos).locator('[data-kita="akte-einwilligung-text"]')
check('Der Text des Themas ist zugeklappt', await textfeld.isVisible().catch(() => true) === false)
await karte(seite, tFotos).locator('summary', { hasText: 'Wozu genau? — den Text lesen' }).click().catch(() => {})
check('„Wozu genau? — den Text lesen" klappt ihn auf: der ganze Text, mit seinen Absätzen',
  await textfeld.isVisible().catch(() => false) && (await textfeld.innerText().catch(() => '')).trim() === TEXT, await textfeld.innerText().catch(() => ''))
check('Ausflug: „noch keine Antwort" — beide Eltern stehen als die da, die noch nicht geantwortet haben; nichts Früheres',
  await marke(seite, tAusflug) === 'noch keine Antwort'
    && (await gilt(seite, tAusflug)).join(' | ') === `${MUTTER}: noch keine Antwort | ${VATER}: noch keine Antwort`
    && await frueher(seite, tAusflug).count() === 0,
  `${await marke(seite, tAusflug)} · ${(await gilt(seite, tAusflug)).join(' | ')}`)
{
  const z = await aufklappzeilen(seite)
  check('Der Abschnitt hat NICHTS zum Antippen außer dem Aufklappen: kein Knopf, kein Feld, kein Verweis — und genau drei Zeilen zum Aufklappen',
    await abschnitt(seite).locator('button, input, select, textarea, a').count() === 0 && z.zahl === 3,
    `${await abschnitt(seite).locator('button, input, select, textarea, a').count()} · ${z.zahl}`)
  check('Jede Zeile zum Aufklappen ist mindestens 44 Punkte hoch', z.zahl === 3 && z.niedrigste >= 44, `${z.niedrigste}`)
}
await bild(seite, '01-anna-was-gilt')
await akteZu(seite)

// ══ 3. Wer nicht antworten kann, und was beendet ist ═══════════════════════
console.log('\n=== 3. Ohne Zugang, ohne Sorgeberechtigte, beendetes Thema ===')
await akteAuf(seite, bodo)
check('Bodo: drei Themen — die beendete Sonnencreme ZULETZT, obwohl nach ihr zuerst gefragt wurde',
  (await titel(seite)).join(' | ') === `${T_FOTOS} | ${T_AUSFLUG} | ${T_CREME}`, (await titel(seite)).join(' | '))
t = (await gilt(seite, tFotos)).join(' | ')
check('Zu den Fotos: Die Mutter hat noch nicht geantwortet — der Vormund hat keinen Zugang für Eltern und kann hier nicht antworten',
  t === `${MUTTER}: noch keine Antwort | ${VORMUND}: hat keinen Zugang für Eltern — kann hier nicht antworten`, t)
const zCreme = await zeitenVon(bodo, tCreme)
check('Die Sonnencreme: „beendet am …" statt eines Stands — kein „wird gefragt seit", keine Liste dessen, was gilt',
  await marke(seite, tCreme) === `beendet am ${datum(themen[tCreme].beendetAm)}`
    && await karte(seite, tCreme).locator('[data-kita="akte-einwilligung-gilt"]').count() === 0
    && !(await textVon(karte(seite, tCreme))).includes('wird gefragt seit'),
  `${await marke(seite, tCreme)} · ${await textVon(karte(seite, tCreme))}`)
t = (await texte(frueher(seite, tCreme).locator('li'))).join(' | ')
check('Die Antwort der Mutter dazu steht OFFEN da (nicht zugeklappt): Sie ist, was als Nachweis bleibt',
  zCreme.length === 1 && t === `${MUTTER}: eingewilligt · ${zCreme[0]}`
    && await frueher(seite, tCreme).evaluate(el => el.tagName === 'UL').catch(() => false)
    && await frueher(seite, tCreme).locator('li').first().isVisible().catch(() => false), t)
await bild(seite, '02-bodo-beendetes-thema')
await akteZu(seite)
await akteAuf(seite, cleo)
t = await textVon(karte(seite, tFotos).locator('[data-kita="akte-einwilligung-niemand"]'))
check('Cleo: zwei offene Themen, und bei jedem steht, dass niemand als sorgeberechtigt eingetragen ist',
  (await titel(seite)).join(' | ') === `${T_FOTOS} | ${T_AUSFLUG}`
    && t === 'Für dieses Kind ist niemand als sorgeberechtigt eingetragen — es kann niemand antworten.'
    && await abschnitt(seite).locator('[data-kita="akte-einwilligung-niemand"]').count() === 2
    && await marke(seite, tFotos) === 'noch keine Antwort', `${(await titel(seite)).join(' | ')} · ${t}`)
await akteZu(seite)

// ══ 4. Die Betreuung ist beendet ═══════════════════════════════════════════
console.log('\n=== 4. Ist die Betreuung beendet, bleibt der Nachweis ===')
await filter(seite, 'beendet', jana)
await akteAuf(seite, jana)
t = await erklaerung(seite)
check('Jana: Der Abschnitt sagt, dass nicht mehr gefragt wird und der Nachweis stehen bleibt',
  t === 'Die Betreuung ist beendet — für Jana wird nicht mehr gefragt. Was geantwortet wurde, bleibt als Nachweis stehen.', t)
const zJana = await zeitenVon(jana, tFotos)
t = (await texte(frueher(seite, tFotos).locator('li'))).join(' | ')
check('Es steht nur das Thema da, zu dem es eine Antwort gibt: die Fotos, „wird nicht mehr geführt" — die Antwort der Mutter offen darunter',
  (await titel(seite)).join(' | ') === T_FOTOS && await marke(seite, tFotos) === 'wird nicht mehr geführt'
    && zJana.length === 1 && t === `${MUTTER}: eingewilligt · ${zJana[0]}`
    && await karte(seite, tFotos).locator('[data-kita="akte-einwilligung-gilt"]').count() === 0,
  `${(await titel(seite)).join(' | ')} · ${await marke(seite, tFotos)} · ${t}`)
check('Die Zeile „Stand vom …" fehlt: Für Jana kann niemand mehr antworten, es ändert sich nichts',
  await abschnitt(seite).locator('[data-kita="akte-einwilligungen-stand"]').count() === 0)
await bild(seite, '03-jana-betreuung-beendet')
await akteZu(seite)
await akteAuf(seite, karl)
t = await textVon(abschnitt(seite).locator('[data-kita="akte-einwilligungen-leer"]'))
check('Karl (beendet, nie eine Antwort): „Für Karl hat nie jemand geantwortet." — und kein Thema',
  t === 'Für Karl hat nie jemand geantwortet.' && await karten(seite).count() === 0, `${t} · ${await karten(seite).count()}`)
await akteZu(seite)
await filter(seite, 'aktiv', anna)

// ══ 5. Von wann der Stand ist ══════════════════════════════════════════════
console.log('\n=== 5. Der Stand ist der vom Öffnen der Akte ===')
await akteAuf(seite, anna)
const anfragenVorher = akteAnfragen.leitung.length, geoeffnetVorher = await geoeffnet(anna)
r = await ja(mutter, anna, tAusflug, MUTTER)
await seite.waitForTimeout(2500)
check('(Ausgangslage) Die Mutter willigt zum Ausflug ein, während Annas Akte offen ist — dort steht weiter „noch keine Antwort": Die offene Akte lädt nicht von selbst',
  r.status === 201 && await marke(seite, tAusflug) === 'noch keine Antwort' && akteAnfragen.leitung.length === anfragenVorher,
  `HTTP ${r.status} · ${await marke(seite, tAusflug)} · Anfragen ${anfragenVorher}→${akteAnfragen.leitung.length}`)
await akteZu(seite)
/*
 * Die Uhr des Geräts zehn Minuten vor: Die Zeile „Stand vom …" hat nur Minuten, und zwischen dem ersten Öffnen
 * und diesem liegen oft keine zwei. Ohne die verstellte Uhr sähe eine Zeile, die noch die Zeit vom ERSTEN Öffnen
 * zeigt, genauso aus wie eine von jetzt. (Die Zeitpunkte der Antworten kommen vom Server — die verstellt das nicht.)
 */
const SPAETER = 10 * 60000
await seite.clock.setFixedTime(new Date(Date.now() + SPAETER))
await akteAuf(seite, anna)
const zAusflug = await zeitenVon(anna, tAusflug)
t = (await gilt(seite, tAusflug)).join(' | ')
check('Neu geöffnet, steht es da: Ausflug „eingewilligt" — aus der Antwort der Mutter; der Vater hat noch nicht geantwortet',
  await marke(seite, tAusflug) === 'eingewilligt' && zAusflug.length === 1
    && t === `${MUTTER}: eingewilligt · ${zAusflug[0]} | ${VATER}: noch keine Antwort`, `${await marke(seite, tAusflug)} · ${t}`)
t = await standzeile(seite)
check('Die Zeile „Stand vom …" ist die von DIESEM Öffnen: Mit der um zehn Minuten vorgestellten Uhr zeigt sie die neue Zeit — nicht die vom ersten Öffnen',
  standIstVonJetzt(t, SPAETER) && ersterStand !== '' && (t.match(STAND)?.[1] ?? '') !== ersterStand, `${t} · zuerst: ${ersterStand}`)
check('Das Öffnen war genau EINE Anfrage nach Annas Akte — und steht genau einmal im Zugriffsprotokoll',
  akteAnfragen.leitung.slice(anfragenVorher).join() === anna && await geoeffnet(anna) === geoeffnetVorher + 1,
  `${akteAnfragen.leitung.slice(anfragenVorher).length} Anfrage(n) · Protokoll ${geoeffnetVorher}→${await geoeffnet(anna)}`)
await akteZu(seite)

// ══ 6. Am Telefon ══════════════════════════════════════════════════════════
console.log('\n=== 6. Am Telefon ===')
const lt = await sitzung(MAIL.leitung, TELEFON, 'leitung-telefon')
const tel = lt.seite
await zuDenKindern(tel)
await akteAuf(tel, anna)
await frueher(tel, tFotos).locator('summary').click().catch(() => {})
await karte(tel, tFotos).locator('summary', { hasText: 'Wozu genau? — den Text lesen' }).click().catch(() => {})
await tel.waitForTimeout(400)
check('Auch am Telefon stehen beide Themen da, mit dem aufgeklappten Verlauf',
  (await titel(tel)).join(' | ') === `${T_FOTOS} | ${T_AUSFLUG}` && await frueher(tel, tFotos).locator('li').count() === 2, (await titel(tel)).join(' | '))
{
  const raus = await ragtHinaus(tel)
  check('Nichts ragt über den Rand — auch das Wort von 41 Zeichen im Titel des Ausflugs bricht um',
    await ueberbreit(tel) <= 0 && raus.length === 0, `Seite ${await ueberbreit(tel)} · ${raus.join(' · ')}`)
  const z = await aufklappzeilen(tel)
  check('Jede der drei Zeilen zum Aufklappen ist auch hier mindestens 44 Punkte hoch', z.zahl === 3 && z.niedrigste >= 44, `${z.zahl} · ${z.niedrigste}`)
}
await bild(tel, '04-anna-am-telefon')
await akteZu(tel)

// ══ 7. Bilanz ══════════════════════════════════════════════════════════════
console.log('\n=== 7. Bilanz ===')
check('Keine Seite hat einen Fehler geworfen', ausnahmen.length === 0, ausnahmen.join(' · '))
check('React hat nichts beanstandet (doppelte Schlüssel, falsch geschachtelte Elemente)', warnungen.length === 0, warnungen.join(' · '))
t = `${akteAnfragen.leitung.map(id => ({ [anna]: 'Anna', [bodo]: 'Bodo', [cleo]: 'Cleo', [jana]: 'Jana', [karl]: 'Karl' })[id] ?? '?').join()} # ${akteAnfragen['leitung-telefon'].length}`
check('Die Leitung hat acht Akten geöffnet und das Telefon eine — jede mit genau EINER Anfrage: Der Abschnitt lädt nichts selbst',
  t === 'Anna,Anna,Bodo,Cleo,Jana,Karl,Anna,Anna # 1', t)
check('Geschrieben hat die Seite der Leitung dabei nichts — in der Akte war nichts einzutragen',
  geschrieben.leitung.length === 0 && geschrieben['leitung-telefon'].length === 0, `${geschrieben.leitung.join()} · ${geschrieben['leitung-telefon'].join()}`)
await browser.close()
await endzustand()
check('Endzustand: Edition aus, kein Thema, keine Antwort, kein Haus, kein Kind, kein Konto und keine Protokollzeile dieser Prüfung',
  !(await prisma.customer.findUnique({ where: { id: A } }))?.kitaEdition && await prisma.kitaEinwilligungsthema.count({ where: { locationId: H1 } }) === 0
    && await prisma.kindEinwilligung.count({ where: { userId: { in: [uMutter.id, uVater.id] } } }) === 0
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { locationId: H1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && await prisma.kitaZugriff.count({ where: { OR: [{ unitId: G1 }, { userId: uLeitung.id }, { kindId: { in: [anna, bodo, cleo, jana, karl] } }] } }) === 0)

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fail ? 1 : 0)
