// §354 Kita-Edition, Stufe 7 (Rest): die Nachricht an die Eltern — im Browser.
//
// WAS HIER BEWIESEN WIRD
//
//   - Die drei Masken (neuer Termin, neue Abstimmung, Teilnehmerliste) bieten
//     den Haken „Eltern eine E-Mail schicken" an — von Haus aus AUS — und
//     sagen dazu, was in der Nachricht steht und dass sie sich nicht
//     zurückholen lässt.
//   - Den Haken gibt es nur, wo er etwas bewirken kann: nicht beim Ändern,
//     nicht bei einem Termin, den die Eltern nicht sehen, nicht beim Anlegen
//     einer AG (deren Liste noch leer ist).
//   - Ohne Haken geht in der Anfrage nichts mit; mit Haken steht nach dem
//     Speichern im selben Satz, was aus der E-Mail geworden ist — auch dann,
//     wenn niemand eine bekam. Der Satz steht länger als die üblichen vier
//     Sekunden.
//   - Der Haken nimmt eine Rückfrage („im Titel steht der Name eines Kindes")
//     nicht zurück: Er ändert nichts am Text, dem sie gilt.
//   - Die Meldung nach dem Speichern steht OBEN RECHTS im Fenster, nichts
//     liegt darüber, und ihr Kreuz schließt sie. Bis §354 stand sie im ganzen
//     Programm am Ende der Seite (Tailwind las `src/lib` nicht) — diese
//     Prüfung hat es zwei Läufe lang nicht gemerkt, weil „im Fenster" nur
//     nach links, rechts und oben fragte.
//   - Auf dem Telefon (390 Punkte) steht alles im Fenster, nichts ist
//     abgeschnitten.
//
// Was die Nachricht enthält und wer sie bekommt, beweisen die Modultests und
// `ao-kita-elternpost.mjs` — hier geht es um das, was die Leitung sieht.
//
// AUFRUF (das System muss laufen):
//   node --env-file=.env pruefungen/browser/kita-elternpost.mjs
//   KITA_BILDER=/pfad … legt Bilder ab.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'elternpost-browser-haus'
const G1 = 'elternpost-browser-gruppe-eins', G2 = 'elternpost-browser-gruppe-zwei'
const F1 = 'elternpost-browser-kraft'
const MAIL = {
  leitung: 'elternpost-browser-leitung@pruefung.test', f1: 'elternpost-browser-f1@pruefung.test',
  eltern: 'elternpost-browser-eltern@pruefung.test',
}

let ok = 0, fail = 0
const SOFORT_ENDEN = process.env.PRUEF_SOFORT_ENDEN === '1'   // für Gegenproben, siehe `kita-tuer.mjs`
const check = (name, wahr, info = '') => {
  console.log(`  ${wahr ? '✓ PASS' : '✗ FAIL'}  ${name}${info ? `\n           ${info}` : ''}`)
  wahr ? ok++ : fail++
  if (!wahr && SOFORT_ENDEN) throw new Error(`Beim ersten roten Check beendet: ${name}`)
}

async function anmelden(email) {
  const r = await fetch(`${BASIS}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Test1234!' }),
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
  for (const m of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[m].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  const termine = (await prisma.kitaTermin.findMany({ where: { locationId: H1 }, select: { id: true } })).map(t => t.id)
  await prisma.kindTerminTeilnahme.deleteMany({ where: { OR: [{ kindId: { in: ids } }, { terminId: { in: termine } }] } })
  await prisma.kitaTermin.deleteMany({ where: { locationId: H1 } })
  const abstimmungen = (await prisma.kitaAbstimmung.findMany({ where: { locationId: H1 }, select: { id: true } })).map(a => a.id)
  await prisma.kindAbstimmungsantwort.deleteMany({ where: { abstimmungId: { in: abstimmungen } } })
  await prisma.kitaAbstimmung.deleteMany({ where: { id: { in: abstimmungen } } })
  await prisma.closurePeriod.deleteMany({ where: { locationId: H1 } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: [G1, G2] } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: [G1, G2] } } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: F1 } })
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
/*
 * Zeilen einer Teilnehmerliste OHNE Kind oder OHNE Termin — nur beim START weggeräumt, mit einer Zeile dazu.
 * Begründung in `an-kita-teilnahme.mjs`: Ein Programm, das beim Löschen die Liste vergisst, hinterließe sie; das
 * eigene Aufräumen fände sie nicht mehr, und jeder weitere Lauf wäre an der falschen Stelle rot.
 */
async function verwaisteWeg() {
  const kinder = new Set((await prisma.kind.findMany({ where: { customerId: A }, select: { id: true } })).map(k => k.id))
  const termine = new Set((await prisma.kitaTermin.findMany({ where: { customerId: A }, select: { id: true } })).map(t => t.id))
  const verwaist = (await prisma.kindTerminTeilnahme.findMany({ where: { customerId: A }, select: { id: true, kindId: true, terminId: true } }))
    .filter(z => !kinder.has(z.kindId) || !termine.has(z.terminId)).map(z => z.id)
  if (verwaist.length === 0) return
  await prisma.kindTerminTeilnahme.deleteMany({ where: { id: { in: verwaist } } })
  console.log(`(Vor dem Start weggeräumt: ${verwaist.length} Zeile(n) einer Teilnehmerliste ohne Kind oder ohne Termin — von einem früheren, roten Lauf.)`)
}
await wegraeumen()
await verwaisteWeg()

// ══ Einrichten ═════════════════════════════════════════════════════════════
const hash = await bcrypt.hash('Test1234!', 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Elternpost', address: 'Prüfweg 15', city: 'Berlin', state: 'BE', adminId: 'elternpost-browser' } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Bärengruppe', type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: G2, locationId: H1, name: 'Igelgruppe', type: 'gruppe', sortOrder: 2 } })
await prisma.employee.create({ data: { id: F1, name: 'Elternpost Browser Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A } })
await prisma.user.create({ data: { email: MAIL.leitung, name: 'Elternpost Browser Leitung', role: 'admin', passwordHash: hash, customerId: A, locationId: H1 } })
await prisma.user.create({ data: { email: MAIL.f1, name: 'Elternpost Browser Fachkraft', role: 'employee', passwordHash: hash, customerId: A, locationId: H1, employeeId: F1 } })

const okun = await anmelden('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const traeger = await anmelden('gf@kita-regenbogen.de')
const heute = (await sende(traeger, '/api/kita/uebersicht', 'GET')).body.tag
if (!/^\d{4}-\d{2}-\d{2}$/.test(heute ?? '')) {
  console.log('✗ Der Server nennt keinen Tag — nichts gemessen.')
  await endzustand(); await prisma.$disconnect(); process.exit(1)
}
/*
 * ERST DER TÄGLICHE LAUF, DANN DIE ELTERNKONTEN (nachgezogen mit der Nachbesserung zu §349)
 * Der erste Aufruf der Übersicht stößt an einem Tag das Aufräumen an — und das entfernt jedes Konto mit der Rolle
 * „sorgeberechtigt", an dem (noch) kein Kind hängt. Die Konten wurden hier VOR diesem Aufruf angelegt: Auf einer
 * frischen Datenbank lief das Aufräumen los, während die Prüfung noch einrichtete, und konnte ein Konto mitnehmen.
 * Aufgefallen bei den Abstimmungen (die Anmeldung des Vaters scheiterte dreimal); auf jeder Datenbank, auf der an
 * dem Tag schon aufgeräumt war, fiel es nie auf. Dieselbe Wartezeit wie `tageslaufAbwarten` in `helfer.mjs`.
 */
for (let n = 0; n < 120; n++) {
  const stand = await prisma.orgSettings.findUnique({ where: { customerId: A }, select: { kitaAufgeraeumtAm: true } })
  if (stand?.kitaAufgeraeumtAm && stand.kitaAufgeraeumtAm >= heute) break
  await new Promise(f => setTimeout(f, 250))
}
const uEltern = await prisma.user.create({ data: { email: MAIL.eltern, name: 'Elternpost Browser Mutter', role: 'sorgeberechtigt', passwordHash: hash, customerId: A } })
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const T = n => tagPlus(heute, n)
const kurz = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`

const AB = T(-200)
const NACHNAME = 'Postbrowser'
const kind = async (vorname, unitId) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname: NACHNAME, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
//   Mia   Bären   Eltern-Zugang
//   Ben   Bären
//   Dana  Bären   heute abgemeldet
//   Emil  Bären   nimmt nirgends teil
//   Cara  Igel
const mia = await kind('Mia', G1), ben = await kind('Ben', G1), dana = await kind('Dana', G1), emil = await kind('Emil', G1)
const cara = await kind('Cara', G2)
const kontakt = await sende(traeger, `/api/kita/kinder/${mia}/kontakte`, 'POST', { name: 'Elternpost Browser Mutter', verhaeltnis: 'Mutter', sorgeberechtigt: true })
await prisma.kindKontakt.update({ where: { id: kontakt.body.kontakt.id }, data: { userId: uEltern.id } })
await sende(traeger, '/api/kita/abwesenheit', 'POST', { kindId: dana, von: heute, bis: heute, grund: 'krank' })
const leitungApi = await anmelden(MAIL.leitung)
const fest = (await sende(leitungApi, '/api/kita/termine', 'POST', { locationId: H1, art: 'fest', titel: 'Sommerfest der Prüfung', datum: T(5) })).body.id

console.log(`Ausgangszustand: Edition an, ein eigenes Haus mit zwei Gruppen und fünf Kindern, ein Fest für alle — heute ist der ${kurz(heute)}\n`)

// Deutsche Umgebung für den Browser und das Bild der ganzen Seite: Begründung in `kita-nachweise.mjs`.
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: BILDER ? 2 : 1, isMobile: true, hasTouch: true, locale: 'de-DE' }
const RECHNER = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: BILDER ? 2 : 1, locale: 'de-DE' }

const ausnahmen = []
async function fenster(art) {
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
  ctx.on('page', seite => seite.on('pageerror', e => {
    if (!/Failed to fetch|NetworkError|The operation was aborted/i.test(String(e.message))) ausnahmen.push(String(e.message).slice(0, 160))
  }))
  return { ctx, seite: await ctx.newPage() }
}
async function einloggen(seite, email) {
  for (let anlauf = 1; anlauf <= 3; anlauf++) {
    if (!seite.url().includes('/login')) await seite.goto(`${BASIS}/login`, { waitUntil: 'domcontentloaded' })
    await seite.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
    await seite.waitForTimeout(2000)
    await seite.fill('input[type="email"]', email).catch(() => {})
    await seite.fill('input[type="password"]', 'Test1234!').catch(() => {})
    await seite.click('button[type="submit"]', { force: true }).catch(() => {})
    await seite.waitForFunction(() => !location.pathname.startsWith('/login'), { timeout: 20000 }).catch(() => {})
    if (!seite.url().includes('/login')) break
  }
  await seite.waitForTimeout(1500)
  return !seite.url().includes('/login')
}
async function sitzung(email, art = RECHNER) {
  const f = await fenster(art)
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
/** Knöpfe und Verweise, deren Schrift sich vom Grund nicht abhebt (unter 3 : 1) — siehe `kita-eltern.mjs`. */
const unlesbar = (seite, wo = 'body') => seite.evaluate(auswahl => {
  const hell = ([r, g, b]) => {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
  }
  const farbe = s => {
    const m = s.match(/rgba?\(([^)]+)\)/)
    if (!m) return null
    const p = m[1].split(',').map(x => parseFloat(x))
    return { rgb: p.slice(0, 3), deckend: p[3] === undefined ? 1 : p[3] }
  }
  const grund = el => {
    for (let e = el; e; e = e.parentElement) {
      const f = farbe(getComputedStyle(e).backgroundColor)
      if (f && f.deckend > 0.5) return f.rgb
    }
    return [255, 255, 255]
  }
  const schlecht = []
  for (const wurzel of document.querySelectorAll(auswahl)) {
    for (const el of wurzel.querySelectorAll('button, a')) {
      const r = el.getBoundingClientRect()
      const t = el.innerText.trim()
      const stil = getComputedStyle(el)
      if (r.width === 0 || r.height === 0 || !t) continue
      if (stil.visibility === 'hidden' || Number(stil.opacity) < 0.6 || el.disabled) continue
      const schrift = farbe(stil.color)
      if (!schrift) continue
      const a = hell(schrift.rgb), b = hell(grund(el))
      const k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      if (k < 3) schlecht.push(`„${t.slice(0, 28)}" ${k.toFixed(1)} : 1`)
    }
  }
  return schlecht
}, wo)
const ueberbreit = seite => seite.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
/** Der Text einer Stelle — und ein leerer, wenn es sie nicht gibt: Eine Prüfung soll durchfallen, nicht umfallen. */
const textVon = async ort => (await ort.count()) ? (await ort.first().innerText()).replace(/\s+/g, ' ').trim() : ''
/** Steht der Dialog ganz im Fenster — und ragt in ihm nichts über den Rand? */
const dialogLage = seite => seite.locator('[role="dialog"]').first().evaluate(el => {
  const r = el.getBoundingClientRect()
  let raus = 0
  for (const f of el.querySelectorAll('input, select, textarea, button')) {
    const b = f.getBoundingClientRect()
    if (b.width && (b.right > r.right + 1 || b.left < r.left - 1)) raus++
  }
  // Deckend: Auf einem Bild dieser Prüfung schien die Seite durch die Maske — gemessen wird deshalb, nicht geschaut.
  const stil = getComputedStyle(el)
  const grund = (stil.backgroundColor.match(/rgba?\(([^)]+)\)/)?.[1] ?? '').split(',').map(x => parseFloat(x))
  return {
    imFenster: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1,
    breiter: el.scrollWidth - el.clientWidth, raus,
    deckend: stil.opacity === '1' && grund.length >= 3 && (grund[3] === undefined || grund[3] === 1),
  }
}).catch(() => ({ imFenster: false, breiter: 99, raus: 99, deckend: false }))

const zuDenTerminen = async seite => {
  await seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-kita-reiter="termine"]', { timeout: 30000 }).catch(() => {})
  await seite.locator('[data-kita-reiter="termine"]').click().catch(() => {})
  // Auf die GELADENE Liste warten, nicht auf die Karte — die steht schon da, während sie lädt.
  await seite.waitForSelector('[data-kita="termine-leer"], [data-kita="terminliste"]', { timeout: 30000 }).catch(() => {})
}
const zeilen = (seite, titel) => seite.locator('[data-kita="termin"]', { has: seite.locator('[data-kita="termin-titel"]', { hasText: titel }) })
const maske = seite => seite.locator('[data-kita="termin-maske"]')
const maskeAuf = async seite => {
  await seite.locator('[data-kita="termin-neu"]').click().catch(() => {})
  await seite.waitForSelector('[data-kita="termin-maske"]', { timeout: 10000 }).catch(() => {})
  // Die Maske fährt herein — gemessen wird, wenn sie steht.
  await seite.waitForTimeout(500)
}
const speichern = async seite => {
  await seite.locator('[data-kita="termin-speichern"]').click().catch(() => {})
}
const maskeZu = seite => seite.waitForSelector('[data-kita="termin-maske"]', { state: 'detached', timeout: 15000 }).then(() => true).catch(() => false)
const AG = 'Schach-AG der Prüfung', FEST = 'Sommerfest der Prüfung', FLOETE = 'Flöten-AG der Prüfung'
const WOHIN = `${AG}, 14:00–15:00 Uhr, Turnhalle`
const voll = v => `${v} ${NACHNAME}`
const reihen = (terminId) => prisma.kindTerminTeilnahme.findMany({ where: { terminId }, select: { kindId: true } }).then(l => l.map(z => z.kindId).sort())
const gleich = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())

// Die Teilnehmerliste (der Dialog)
const tl = seite => seite.locator('[data-kita="teilnehmerliste"]')
const tlWarten = seite => seite.waitForSelector('[data-kita="teilnehmerliste"] [data-kita="teilnehmerliste-titel"]', { timeout: 15000 }).then(() => true).catch(() => false)
const tlZu = seite => seite.waitForSelector('[data-kita="teilnehmerliste"]', { state: 'detached', timeout: 15000 }).then(() => true).catch(() => false)
const tlAuf = async (seite, zeile) => {
  await zeile.locator('[data-kita="termin-teilnehmerliste"]').click().catch(() => {})
  const da = await tlWarten(seite)
  await seite.waitForTimeout(400)
  return da
}
const haken = (seite, kindId) => seite.locator(`#teilnahme-${kindId}`)
const angekreuzt = seite => tl(seite).locator('[data-kita="teilnahme-kind"]').evaluateAll(l => l.filter(e => e.querySelector('input')?.checked).map(e => e.getAttribute('data-kind')))
const tlSpeichern = async seite => {
  const antwort = seite.waitForResponse(a => /\/api\/kita\/termine\/[^/]+\/teilnahme$/.test(new URL(a.url()).pathname) && a.request().method() === 'PUT', { timeout: 15000 }).catch(() => null)
  await seite.locator('[data-kita="teilnehmerliste-speichern"]').click().catch(() => {})
  return (await antwort)?.status() ?? 0
}
const marke = zeile => textVon(zeile.locator('[data-kita="termin-teilnehmer"]'))
/** Die Nachfrage vor dem Löschen. Sie trägt (anders als die Masken) kein `role="dialog"` — gelesen wird der Kasten um ihre Überschrift. */
const nachfrage = seite => seite.locator('h2', { hasText: 'Termin löschen?' }).locator('xpath=..')

// Die Tagesliste der Gruppe (dieselben Wege wie in `kita-heimweg.mjs`)
const zuHeute = async seite => {
  await seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-kita="uebersicht"]', { timeout: 30000 }).catch(() => {})
}
const gruppeAuf = async (seite, g = G1) => {
  if (await seite.locator(`[data-gruppe="${g}"] [data-kita="liste"]`).count() === 0) {
    await seite.locator(`[data-gruppe="${g}"] > button`).click().catch(() => {})
  }
  await seite.waitForSelector(`[data-gruppe="${g}"] [data-kita="liste"]`, { timeout: 20000 }).catch(() => {})
  await seite.waitForTimeout(400)
}
const neuLaden = async seite => {
  const antwort = seite.waitForResponse(a => new URL(a.url()).pathname === '/api/kita/gruppe' && a.request().method() === 'GET', { timeout: 20000 }).catch(() => null)
  await seite.locator(`[data-gruppe="${G1}"] [data-kita="liste"] button[aria-label="Liste neu laden"]`).click().catch(() => {})
  await antwort
  await seite.waitForTimeout(400)
}
const liste = (seite, g = G1) => seite.locator(`[data-gruppe="${g}"] [data-kita="liste"]`)
const zeile = (seite, kindId) => liste(seite).locator(`[data-abschnitt] [data-kind="${kindId}"]`)
const blattAuf = async (seite, kindId) => {
  await zeile(seite, kindId).locator('[data-kita="kindname"]').click().catch(() => {})
  await seite.waitForSelector('[data-kita="kindblatt"]', { timeout: 10000 }).catch(() => {})
  await seite.waitForTimeout(400)
}
const blattZu = async seite => {
  await seite.locator('[role="dialog"] button').first().click({ force: true }).catch(() => {})
  await seite.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 10000 }).catch(() => {})
}
/** Der Block „wer geht heute wohin": je Termin der Satz, die Namen (sortiert) und die Zahl derer, die nicht da sind. */
const block = (seite, g = G1) => liste(seite, g).locator('[data-kita="teilnahmen"] li[data-teilnahme-termin]').evaluateAll(l => l.map(li => {
  const ganz = li.innerText.replace(/\s+/g, ' ').trim()
  const nichtDa = li.querySelector('[data-kita="teilnahme-nicht-da"]')?.innerText.replace(/\s+/g, ' ').trim() ?? ''
  const ohne = nichtDa ? ganz.slice(0, ganz.lastIndexOf(nichtDa)).trim() : ganz
  const [satz, namen = ''] = ohne.split(' — ')
  return { termin: li.getAttribute('data-teilnahme-termin'), satz, namen: namen.split(', ').map(x => x.trim()).filter(Boolean).sort(), nichtDa }
})).catch(() => [])

// ══ 0. Ausgangslage ════════════════════════════════════════════════════════
// ── Was diese Prüfung zusätzlich braucht ────────────────────────────────────
const uLeitung = await prisma.user.findUnique({ where: { email: MAIL.leitung }, select: { id: true } })
const versand = () => prisma.auditLog.findMany({ where: { userId: uLeitung.id, action: 'notify' }, orderBy: { createdAt: 'asc' } })
const meldungenWeg = async seite => {
  for (let n = 0; n < 6 && await seite.locator('[data-meldung] button').count() > 0; n++) {
    await seite.locator('[data-meldung] button').first().click().catch(() => {})
  }
}
/** Die Meldung nach dem Speichern: Text, Art — und ob sie ganz im Fenster steht. */
const meldung = async seite => {
  const ort = seite.locator('[data-meldung]').last()
  await ort.waitFor({ timeout: 10000 }).catch(() => {})
  await seite.waitForTimeout(450)      // sie fährt herein (0,3 s) — gemessen wird, wenn sie steht
  const lage = await ort.evaluate(el => {
    const r = el.getBoundingClientRect(), p = el.querySelector('p')
    // „Im Fenster" heißt noch nicht „zu sehen": Liegt etwas darüber, oder ist sie durchsichtig, liest sie niemand.
    // Die Frage hier ist „liegt etwas DARÜBER", nicht „lässt sie sich anklicken" (das fragt der Check zum Kreuz):
    // `elementFromPoint` übergeht, was keine Zeigerereignisse annimmt — also für die Messung annehmen lassen.
    const zeiger = el.style.pointerEvents
    el.style.pointerEvents = 'auto'
    const oben = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    el.style.pointerEvents = zeiger
    return {
      // §354 „Im Fenster" fragt auch nach UNTEN. Vorher stand hier nur links, rechts, oben — und die Meldung stand
      // 900 Punkte UNTER dem Fenster, ohne dass ein Check rot wurde (die Ursache steht in `tailwind.config.ts`).
      imFenster: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
      abgeschnitten: p ? p.scrollWidth - p.clientWidth : 99,
      oben: Math.round(r.top), links: Math.round(r.left), rechts: Math.round(innerWidth - r.right), breite: Math.round(r.width),
      zuSehen: !!oben && el.contains(oben) && getComputedStyle(el).opacity === '1' && r.width > 100 && r.height > 20,
    }
  }).catch(() => ({ imFenster: false, abgeschnitten: 99, zuSehen: false, oben: -1, links: -1, rechts: -1, breite: 0 }))
  return { text: await textVon(ort), art: await ort.getAttribute('data-meldung').catch(() => null), ...lage }
}
// Ein Bild NUR des Fensters: Auf dem Bild der ganzen Seite fehlt die Meldung (sie steht fest am oberen Rand).
const fensterbild = async (seite, name) => { if (BILDER) await seite.screenshot({ path: `${BILDER}/${name}.png`, fullPage: false }).catch(() => {}) }
const stehtNoch = seite => seite.locator('[data-meldung]').count().then(n => n > 0)
const anfrageAuf = (seite, pfad, methode) => seite.waitForRequest(
  a => pfad.test(new URL(a.url()).pathname) && a.method() === methode, { timeout: 15000 },
).then(a => JSON.parse(a.postData() ?? '{}')).catch(() => null)
const terminAnlegen = async (seite, vorDemSpeichern = async () => {}) => {
  await meldungenWeg(seite)
  await vorDemSpeichern()
  const rumpf = anfrageAuf(seite, /^\/api\/kita\/termine$/, 'POST')
  await speichern(seite)
  return { rumpf: await rumpf, zu: await maskeZu(seite), ...(await meldung(seite)) }
}
// Ein Dialog schließt hier NICHT mit der Taste „Escape" (festgehalten bei §355) — also über „Abbrechen".
const abbrechen = seite => seite.locator('[role="dialog"]').getByRole('button', { name: 'Abbrechen' }).click().catch(() => {})
const hk = seite => seite.locator('#termin-benachrichtigen')
const an = ort => ort.isChecked().catch(() => null)
const EIN_KONTO = 'Ein Eltern-Konto bekommt eine E-Mail.'
const NIEMAND = 'Niemand bekommt eine E-Mail: Unter den Eltern, die es betrifft, hat noch niemand einen Zugang.'

console.log('=== 0. Ausgangslage ===')
check('(Ausgangslage) Die Leitung hat noch nichts verschickt, und genau EIN Eltern-Konto gehört zu einem Kind des Hauses — Mias Mutter',
  (await versand()).length === 0
    && await prisma.kindKontakt.count({ where: { kindId: { in: [mia, ben, dana, emil, cara] }, userId: { not: null }, status: 'bestaetigt', sorgeberechtigt: true } }) === 1)

// ══ 1. Die Maske für einen neuen Termin ════════════════════════════════════
console.log('\n=== 1. Neuer Termin: der Haken — und wann es ihn gibt ===')
const lt = await sitzung(MAIL.leitung)
const seite = lt.seite
await zuDenTerminen(seite)
await maskeAuf(seite)
check('Die Maske bietet „Eltern eine E-Mail schicken" an — und der Haken ist AUS', await hk(seite).count() === 1 && await an(hk(seite)) === false)
let satz = await textVon(maske(seite).locator('[data-kita="elternpost"]'))
check('Darunter steht, was in der Nachricht steht (Titel, Tag, Uhrzeit, Ort — ohne die Beschreibung) und dass sie sich nicht zurückholen lässt',
  /Eltern eine E-Mail schicken/.test(satz) && /Titel, Tag, Uhrzeit und Ort/.test(satz) && /ohne die Beschreibung/.test(satz) && /lässt sich nicht zurückholen/.test(satz), satz)
await seite.locator('#termin-fuer-eltern').uncheck().catch(() => {})
check('Ohne „Eltern sehen diesen Termin" gibt es den Haken nicht', await hk(seite).count() === 0)
await seite.locator('#termin-fuer-eltern').check().catch(() => {})
check('… mit ihm wieder, weiter AUS', await hk(seite).count() === 1 && await an(hk(seite)) === false)
await seite.locator('#termin-teilnahme').selectOption('auswahl').catch(() => {})
check('Bei „Nur ausgewählte Kinder" steht statt des Hakens, dass es die E-Mail in der Teilnehmerliste gibt',
  await hk(seite).count() === 0 && /in der Teilnehmerliste/.test(await textVon(seite.locator('[data-kita="termin-post-hinweis"]'))))
await seite.locator('#termin-teilnahme').selectOption('alle').catch(() => {})
check('… bei „alle" steht der Hinweis nicht da, der Haken wieder', await seite.locator('[data-kita="termin-post-hinweis"]').count() === 0 && await hk(seite).count() === 1)
let lage = await dialogLage(seite)
check('Die Maske steht mit dem Haken ganz im Fenster, deckend, nichts ragt über ihren Rand — und jede Schrift hebt sich ab',
  lage.imFenster && lage.deckend && lage.breiter <= 0 && lage.raus === 0 && (await unlesbar(seite, '[role="dialog"]')).length === 0, JSON.stringify(lage))
await bild(seite, '01-termin-maske-haken')

console.log('\n=== 2. Speichern ohne und mit Haken ===')
await seite.locator('#termin-titel').fill('Laternenfest der Prüfung').catch(() => {})
let e = await terminAnlegen(seite)
check('Ohne Haken: In der Anfrage steht nichts von einer E-Mail, und die Meldung heißt nur „Termin angelegt"',
  e.zu && e.rumpf !== null && !('benachrichtigen' in e.rumpf) && e.text === 'Termin angelegt' && e.art === 'success', JSON.stringify({ ...e, rumpf: e.rumpf?.benachrichtigen }))
check('… im Protokoll steht kein Versand', (await versand()).length === 0)
await seite.waitForTimeout(5000)
check('GEGENPROBE zur Dauer: Diese Meldung ist nach gut fünf Sekunden wieder weg', !(await stehtNoch(seite)))

await maskeAuf(seite)
await seite.locator('#termin-titel').fill('Sommerkonzert der Prüfung').catch(() => {})
e = await terminAnlegen(seite, () => hk(seite).check().catch(() => {}))
check('Mit Haken: Die Anfrage trägt ihn, und die Meldung sagt im selben Satz, was daraus wurde — ein Konto bekommt eine E-Mail',
  e.zu && e.rumpf?.benachrichtigen === true && e.text === `Termin angelegt. ${EIN_KONTO}` && e.art === 'success', JSON.stringify({ ...e, rumpf: e.rumpf?.benachrichtigen }))
check('Die Meldung steht OBEN RECHTS im Fenster (16 Punkte vom Rand, höchstens 384 breit), ist zu sehen (nichts liegt darüber), und ihr Text ist nicht abgeschnitten',
  e.imFenster && e.zuSehen && e.abgeschnitten <= 0 && e.oben === 16 && e.rechts === 16 && e.breite > 200 && e.breite <= 384, JSON.stringify({ ...e, rumpf: undefined }))
await fensterbild(seite, '02-termin-meldung')
let v = await versand()
check('Im Protokoll steht EIN Versand am Termin — ein Konto',
  v.length === 1 && v[0].entityType === 'KitaTermin' && JSON.stringify(v[0].details) === JSON.stringify({ konten: 1, angenommen: 1 }), JSON.stringify(v.map(x => x.details)))
await seite.waitForTimeout(5000)
check('Die Meldung mit dem Satz zur E-Mail steht nach gut fünf Sekunden NOCH da', await stehtNoch(seite))
// Zwei Sekunden Frist für den Klick: Lässt sich das Kreuz nicht anklicken, steht die Meldung danach noch (sie bliebe
// zwölf Sekunden) — und der Check wird rot. Mit der üblichen Frist wäre sie bis dahin von selbst verschwunden.
const geklickt = await seite.locator('[data-meldung] button').first().click({ timeout: 2000 }).then(() => true).catch(() => false)
await seite.waitForTimeout(200)
check('Ihr Kreuz schließt sie — sofort, ohne die zwölf Sekunden abzuwarten', geklickt && !(await stehtNoch(seite)), JSON.stringify({ geklickt }))

await maskeAuf(seite)
check('Die nächste Maske beginnt wieder mit dem Haken AUS — er gilt für EINEN Termin', await an(hk(seite)) === false)
await seite.locator('#termin-titel').fill('Ausflug der Igel der Prüfung').catch(() => {})
await seite.locator(`#termin-gruppe-${G2}`).check().catch(() => {})
e = await terminAnlegen(seite, () => hk(seite).check().catch(() => {}))
check('Ein Termin nur für die Igel, mit Haken: Bei den Igeln hat niemand einen Zugang — und GENAU DAS steht da, nicht „verschickt"',
  e.zu && e.rumpf?.benachrichtigen === true && e.text === `Termin angelegt. ${NIEMAND}`, JSON.stringify({ ...e, rumpf: e.rumpf?.benachrichtigen }))
check('… auch dieser lange Satz steht ganz im Fenster, ist zu sehen und nicht abgeschnitten', e.imFenster && e.zuSehen && e.abgeschnitten <= 0, JSON.stringify({ ...e, rumpf: undefined }))

await maskeAuf(seite)
await seite.locator('#termin-titel').fill('Teamtag der Prüfung').catch(() => {})
e = await terminAnlegen(seite, async () => {
  await hk(seite).check().catch(() => {})
  await seite.locator('#termin-fuer-eltern').uncheck().catch(() => {})
})
check('Haken gesetzt und DANACH „Eltern sehen diesen Termin" herausgenommen: Die Anfrage trägt ihn nicht — der Termin wird angelegt, niemand bekommt etwas',
  e.zu && e.rumpf !== null && !('benachrichtigen' in e.rumpf) && e.rumpf.fuerEltern === false && e.text === 'Termin angelegt', JSON.stringify({ ...e, rumpf: e.rumpf?.benachrichtigen }))
check('Im Protokoll stehen weiter zwei Versände, nicht drei', (await versand()).length === 2)
let zahl = (await versand()).length

console.log('\n=== 3. Ändern — und die Rückfrage zum Namen ===')
await zeilen(seite, 'Laternenfest der Prüfung').locator('[data-kita="termin-bearbeiten"]').first().click().catch(() => {})
await seite.waitForSelector('[data-kita="termin-maske"]', { timeout: 10000 }).catch(() => {})
await seite.waitForTimeout(400)
check('Beim ÄNDERN eines Termins gibt es den Haken nicht — er ist nicht neu',
  await maske(seite).count() === 1 && await seite.locator('#termin-titel').inputValue().catch(() => '') === 'Laternenfest der Prüfung' && await hk(seite).count() === 0)
await abbrechen(seite)
await maskeZu(seite)

await maskeAuf(seite)
await seite.locator('#termin-titel').fill(`Fest bei Familie ${NACHNAME}`).catch(() => {})
await meldungenWeg(seite)
await speichern(seite)
const rueckfrage = seite.locator('[data-kita="termin-rueckfrage"]')
await rueckfrage.waitFor({ timeout: 10000 }).catch(() => {})
check('(Ausgangslage) Steht im Titel der Nachname eines Kindes, fragt die Maske zurück', await rueckfrage.count() === 1)
await hk(seite).check().catch(() => {})
check('Der Haken nimmt die Rückfrage NICHT zurück — er ändert nichts am Text, dem sie gilt', await rueckfrage.count() === 1 && await an(hk(seite)) === true)
await seite.locator('#termin-ort').fill('Garten').catch(() => {})
check('GEGENPROBE: Eine Änderung an einem anderen Feld nimmt sie zurück', await rueckfrage.count() === 0)
await abbrechen(seite)
await maskeZu(seite)

// ══ 4. Die Abstimmung ══════════════════════════════════════════════════════
console.log('\n=== 4. Neue Abstimmung ===')
await seite.locator('[data-kita-reiter="abstimmungen"]').click().catch(() => {})
await seite.waitForSelector('[data-kita="abstimmung-neu"]', { timeout: 30000 }).catch(() => {})
const abstMaske = seite.locator('[data-kita="abstimmung-maske"]')
const abstAuf = async () => {
  await seite.locator('[data-kita="abstimmung-neu"]').click().catch(() => {})
  await abstMaske.waitFor({ timeout: 10000 }).catch(() => {})
  await seite.waitForTimeout(500)
}
const abstZu = () => seite.waitForSelector('[data-kita="abstimmung-maske"]', { state: 'detached', timeout: 15000 }).then(() => true).catch(() => false)
const ahk = seite.locator('#abstimmung-benachrichtigen')
await abstAuf()
satz = await textVon(abstMaske.locator('[data-kita="elternpost"]'))
check('Die Maske für eine neue Abstimmung bietet den Haken an — AUS —, und darunter steht: Titel und Frist, ohne die Fragen',
  await ahk.count() === 1 && await an(ahk) === false && /mit dem Titel und dem Tag, bis zu dem geantwortet werden kann/.test(satz)
    && /ohne die Fragen/.test(satz) && /lässt sich nicht zurückholen/.test(satz), satz)
lage = await dialogLage(seite)
check('Auch diese Maske steht ganz im Fenster, deckend, nichts ragt über ihren Rand',
  await abstMaske.count() === 1 && lage.imFenster && lage.deckend && lage.breiter <= 0 && lage.raus === 0, JSON.stringify(lage))
await seite.locator('#abstimmung-titel').fill(`Wer hilft Familie ${NACHNAME}?`).catch(() => {})
await abstMaske.locator('input[id^="frage-"][id$="-text"]').first().fill('Kommt Ihr Kind mit?').catch(() => {})
await meldungenWeg(seite)
await seite.locator('[data-kita="abstimmung-speichern"]').click().catch(() => {})
const abstRueckfrage = seite.locator('[data-kita="abstimmung-rueckfrage"]')
await abstRueckfrage.waitFor({ timeout: 10000 }).catch(() => {})
await ahk.check().catch(() => {})
check('Auch hier nimmt der Haken eine Rückfrage zum Namen nicht zurück', await abstRueckfrage.count() === 1 && await an(ahk) === true)
await seite.locator('#abstimmung-titel').fill('Wer kommt zum Laternenfest der Prüfung?').catch(() => {})
let rumpf = anfrageAuf(seite, /^\/api\/kita\/abstimmungen$/, 'POST')
await seite.locator('[data-kita="abstimmung-speichern"]').click().catch(() => {})
rumpf = await rumpf
const abstGeschlossen = await abstZu()
let m = await meldung(seite)
check('Mit Haken gespeichert: Die Anfrage trägt ihn, die Meldung sagt, dass ein Konto eine E-Mail bekommt',
  abstGeschlossen && rumpf?.benachrichtigen === true && m.text === `Abstimmung angelegt. ${EIN_KONTO}` && m.art === 'success' && m.imFenster && m.zuSehen && m.abgeschnitten <= 0,
  JSON.stringify({ m, haken: rumpf?.benachrichtigen }))
v = await versand()
check('Im Protokoll steht der Versand an der Abstimmung — einer mehr als vorher',
  v.length === zahl + 1 && v.at(-1)?.entityType === 'KitaAbstimmung' && JSON.stringify(v.at(-1)?.details) === JSON.stringify({ konten: 1, angenommen: 1 }), `${v.length} statt ${zahl + 1}`)
zahl = v.length
await abstAuf()
await seite.locator('#abstimmung-titel').fill('Zweite Abstimmung der Prüfung').catch(() => {})
await abstMaske.locator('input[id^="frage-"][id$="-text"]').first().fill('Kommt Ihr Kind mit?').catch(() => {})
await meldungenWeg(seite)
rumpf = anfrageAuf(seite, /^\/api\/kita\/abstimmungen$/, 'POST')
await seite.locator('[data-kita="abstimmung-speichern"]').click().catch(() => {})
rumpf = await rumpf
await abstZu()
m = await meldung(seite)
check('GEGENPROBE: Ohne Haken trägt die Anfrage nichts, und die Meldung heißt nur „Abstimmung angelegt"',
  rumpf !== null && !('benachrichtigen' in rumpf) && m.text === 'Abstimmung angelegt' && (await versand()).length === zahl, JSON.stringify(m))
await seite.locator('[data-kita="abstimmung-zeile"]', { hasText: 'Zweite Abstimmung der Prüfung' }).locator('[data-kita="abstimmung-bearbeiten"]').first().click().catch(() => {})
await abstMaske.waitFor({ timeout: 10000 }).catch(() => {})
await seite.waitForTimeout(400)
check('Beim ÄNDERN einer Abstimmung gibt es den Haken nicht',
  await abstMaske.count() === 1 && await seite.locator('#abstimmung-titel').inputValue().catch(() => '') === 'Zweite Abstimmung der Prüfung' && await ahk.count() === 0)
await abbrechen(seite)
await abstZu()

// ══ 5. Die Teilnehmerliste ═════════════════════════════════════════════════
console.log('\n=== 5. Die Teilnehmerliste ===')
const ag = (await sende(leitungApi, '/api/kita/termine', 'POST', {
  locationId: H1, art: 'ag', titel: AG, ort: 'Turnhalle', datum: T(2), von: '14:00', bis: '15:00', wiederholung: 'woechentlich', serieBis: T(30), teilnahme: 'auswahl',
})).body.id
const agTeam = (await sende(leitungApi, '/api/kita/termine', 'POST', {
  locationId: H1, art: 'ag', titel: FLOETE, datum: T(3), wiederholung: 'woechentlich', serieBis: T(30), teilnahme: 'auswahl', fuerEltern: false,
})).body.id
await zuDenTerminen(seite)
const lhk = seite.locator('#teilnahme-benachrichtigen')
check('(Ausgangslage) Beide AGs stehen in der Liste der Leitung', typeof ag === 'string' && typeof agTeam === 'string' && await zeilen(seite, AG).count() >= 1 && await zeilen(seite, FLOETE).count() >= 1)
await tlAuf(seite, zeilen(seite, AG).first())
satz = await textVon(tl(seite).locator('[data-kita="elternpost"]'))
check('Die Teilnehmerliste bietet an, den Eltern der NEU eingetragenen Kinder zu schreiben — AUS —, und sagt: Vorname und nächster Tag, nicht welcher Termin',
  await lhk.count() === 1 && await an(lhk) === false && /Eltern der neu eingetragenen Kinder eine E-Mail schicken/.test(satz)
    && /Vorname des Kindes und der nächste Tag/.test(satz) && /nicht, welcher Termin es ist/.test(satz) && /lässt sich nicht zurückholen/.test(satz), satz)
lage = await dialogLage(seite)
check('Der Dialog steht mit dem Haken ganz im Fenster, deckend, nichts ragt über seinen Rand', lage.imFenster && lage.deckend && lage.breiter <= 0 && lage.raus === 0, JSON.stringify(lage))
await bild(seite, '03-teilnehmerliste-haken')
await haken(seite, mia).check().catch(() => {})
await haken(seite, ben).check().catch(() => {})
await lhk.check().catch(() => {})
await meldungenWeg(seite)
rumpf = anfrageAuf(seite, /\/teilnahme$/, 'PUT')
let status = await tlSpeichern(seite)
rumpf = await rumpf
m = await meldung(seite)
check('Mia und Ben eingetragen, mit Haken: Die Anfrage trägt ihn; EIN Konto bekommt eine E-Mail (Mias Mutter — bei Ben hat niemand einen Zugang)',
  status === 200 && rumpf?.benachrichtigen === true && m.text === `Teilnehmerliste gespeichert. ${EIN_KONTO}` && m.art === 'success' && m.imFenster && m.zuSehen && m.abgeschnitten <= 0
    && gleich(await reihen(ag), [mia, ben]), JSON.stringify({ status, m, haken: rumpf?.benachrichtigen }))
v = await versand()
check('Im Protokoll steht der Versand an der Liste — einer mehr als vorher',
  v.length === zahl + 1 && v.at(-1)?.entityType === 'KindTerminTeilnahme' && v.at(-1)?.entityId === ag, `${v.length} statt ${zahl + 1}`)
zahl = v.length
await tlZu(seite)
await seite.waitForTimeout(600)
// OHNE die Seite neu zu laden: Nur so zeigt sich, ob der Haken beim nächsten Öffnen wirklich zurückgesetzt wird.
await tlAuf(seite, zeilen(seite, AG).first())
check('Beim nächsten Öffnen — ohne die Seite neu zu laden — ist der Haken wieder AUS', await lhk.count() === 1 && await an(lhk) === false)
await lhk.check().catch(() => {})
await meldungenWeg(seite)
status = await tlSpeichern(seite)
m = await meldung(seite)
check('Dieselbe Liste noch einmal, mit Haken: „kein Kind neu auf die Liste gekommen" — nicht „niemand hat einen Zugang"',
  status === 200 && m.text === 'Teilnehmerliste gespeichert. Niemand bekommt eine E-Mail: Es ist kein Kind neu auf die Liste gekommen.' && (await versand()).length === zahl, JSON.stringify(m))
await tlZu(seite)
await zuDenTerminen(seite)
await tlAuf(seite, zeilen(seite, AG).first())
await haken(seite, emil).check().catch(() => {})
await meldungenWeg(seite)
rumpf = anfrageAuf(seite, /\/teilnahme$/, 'PUT')
status = await tlSpeichern(seite)
rumpf = await rumpf
m = await meldung(seite)
check('GEGENPROBE: Emil dazu, OHNE Haken — die Anfrage trägt nichts, die Meldung heißt nur „Teilnehmerliste gespeichert"',
  status === 200 && rumpf !== null && !('benachrichtigen' in rumpf) && m.text === 'Teilnehmerliste gespeichert' && (await versand()).length === zahl, JSON.stringify(m))
await tlZu(seite)
await zuDenTerminen(seite)
await tlAuf(seite, zeilen(seite, FLOETE).first())
check('Eine AG, die die Eltern nicht sehen: Ihre Liste bietet den Haken NICHT an',
  await tl(seite).locator('[data-kita="teilnehmerliste-titel"]').count() === 1 && await lhk.count() === 0 && await tl(seite).locator('[data-kita="elternpost"]').count() === 0)
await abbrechen(seite)
await tlZu(seite)
await lt.ctx.close()

// ══ 6. Auf dem Telefon ═════════════════════════════════════════════════════
console.log('\n=== 6. Auf dem Telefon (390 Punkte) ===')
const tf = await sitzung(MAIL.leitung, TELEFON)
await zuDenTerminen(tf.seite)
await maskeAuf(tf.seite)
const eng = async (seite, wo) => seite.locator(`${wo} [data-kita="elternpost"]`).evaluate(el => {
  const r = el.getBoundingClientRect(), kasten = el.querySelector('input').getBoundingClientRect(), text = el.querySelector('span').getBoundingClientRect()
  return {
    imFenster: r.left >= 0 && r.right <= innerWidth + 1,
    // Kästchen und Text nebeneinander, nicht übereinander geschoben; der Text bricht um, statt hinauszulaufen.
    nebeneinander: kasten.right <= text.left + 1, breiter: el.scrollWidth - el.clientWidth, kasten: Math.round(kasten.width),
  }
}).catch(() => ({ imFenster: false, nebeneinander: false, breiter: 99, kasten: 0 }))
let enge = await eng(tf.seite, '[data-kita="termin-maske"]')
lage = await dialogLage(tf.seite)
check('Die Maske für einen Termin: Der Haken steht im Fenster, Kästchen und Text nebeneinander, nichts läuft hinaus — die Seite ist nicht breiter als das Telefon',
  enge.imFenster && enge.nebeneinander && enge.breiter <= 0 && enge.kasten >= 14 && lage.breiter <= 0 && lage.raus === 0 && await ueberbreit(tf.seite) <= 0, JSON.stringify({ enge, lage }))
await hk(tf.seite).scrollIntoViewIfNeeded().catch(() => {})
await bild(tf.seite, '04-telefon-termin-maske')
await tf.seite.locator('#termin-titel').fill('Sommerkonzert zwei der Prüfung').catch(() => {})
e = await terminAnlegen(tf.seite, () => hk(tf.seite).check().catch(() => {}))
check('Gespeichert mit Haken: Die Meldung steht auch hier OBEN und ganz im Fenster — von Rand zu Rand, 16 Punkte links und rechts —, ist zu sehen, nichts ist abgeschnitten',
  e.zu && e.text === `Termin angelegt. ${EIN_KONTO}` && e.imFenster && e.zuSehen && e.abgeschnitten <= 0 && e.oben === 16 && e.links === 16 && e.rechts === 16, JSON.stringify({ ...e, rumpf: undefined }))
await fensterbild(tf.seite, '05-telefon-meldung')
await meldungenWeg(tf.seite)
await tlAuf(tf.seite, zeilen(tf.seite, AG).first())
enge = await eng(tf.seite, '[data-kita="teilnehmerliste"]')
lage = await dialogLage(tf.seite)
check('Die Teilnehmerliste: Der Haken steht im Fenster, Kästchen und Text nebeneinander, nichts läuft hinaus',
  enge.imFenster && enge.nebeneinander && enge.breiter <= 0 && lage.breiter <= 0 && lage.raus === 0 && await ueberbreit(tf.seite) <= 0, JSON.stringify({ enge, lage }))
await tf.seite.locator('#teilnahme-benachrichtigen').scrollIntoViewIfNeeded().catch(() => {})
await bild(tf.seite, '06-telefon-teilnehmerliste')
await tf.ctx.close()

// ══ Schluss ════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
check('Auf keiner der Seiten ist ein Fehler im Browser aufgetreten', ausnahmen.length === 0, ausnahmen.slice(0, 3).join(' · '))
await browser.close()
await endzustand()
check('Endzustand: Edition aus, kein Termin, keine Abstimmung, kein Haus, kein Kind, kein Konto und kein Protokoll dieser Prüfung',
  !(await prisma.customer.findUnique({ where: { id: A } })).kitaEdition
    && await prisma.kitaTermin.count({ where: { locationId: H1 } }) === 0 && await prisma.kitaAbstimmung.count({ where: { locationId: H1 } }) === 0
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { locationId: H1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && await prisma.auditLog.count({ where: { userId: uLeitung.id } }) === 0
    && await prisma.kindTerminTeilnahme.count({ where: { terminId: { in: [ag, agTeam] } } }) === 0)

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fail ? 1 : 0)
