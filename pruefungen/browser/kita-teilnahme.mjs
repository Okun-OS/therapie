// Nachweis (Browser) §353: wer an einem Termin teilnimmt — die AG, bei der
// Leitung, in der Tagesliste der Gruppe, im Team und bei den Eltern.
//
//     node pruefungen/browser/kita-teilnahme.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `an-kita-teilnahme` NICHT ZEIGEN KANN
// Die Schnittstellen sind dort bewiesen. Hier geht es um das, was ein Mensch
// auf dem Bildschirm vorfindet — mit einem echten Browser:
//
//   • Die Leitung stellt einen Termin auf „nur ausgewählte Kinder", und nach
//     dem Anlegen geht die Teilnehmerliste VON SELBST auf — sonst stünde die
//     AG da, und niemand nähme teil.
//   • In der Liste stehen die Kinder des Hauses nach Gruppen; gespeichert
//     wird, was angekreuzt ist — und „Abbrechen" speichert nichts.
//   • An der Zeile des Termins steht die ZAHL und ein Knopf zur Liste; am
//     Termin für alle steht beides nicht.
//   • Die Maske WARNT, bevor aus der AG wieder ein Termin für alle wird —
//     und der Dialog zum Löschen sagt, dass die Liste mitgeht.
//   • Die Tagesliste der Gruppe sagt oben, wer heute wohin geht: die Kinder
//     DIESER Gruppe, ohne das abgemeldete (aber mit der Zahl dazu). Dasselbe
//     steht an der Zeile des Kindes und auf seinem Blatt. Fällt der Tag aus,
//     steht nichts da.
//   • Die Fachkraft liest in der Liste der Termine die Zahl — keinen Namen,
//     keinen Knopf.
//   • Eltern lesen „Mia nimmt teil" (nicht „für Mia") — und der Termin
//     verschwindet bei ihnen, sobald ihr Kind von der Liste genommen ist.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus mit zwei Gruppen, fünf Kindern
// und Zugängen), nichts Gedeckeltes zählen (genaue Texte und Mengen), jede
// Fähigkeit mit Gegenprobe.
//
// WAS SIE MISST, STATT ES ZU LESEN
// Ob der Dialog ganz im Fenster steht und deckt, ob die Seite am Telefon
// breiter ist als der Bildschirm, ob die Zeile „wer geht wohin" am Telefon
// abgeschnitten wird, ob ein Knopf lesbar ist.
//
// WAS SIE NICHT PRÜFT
//   • Die Tagesliste über den DIENST einer Fachkraft: Sie wird hier als
//     Leitung geöffnet (dieselbe Darstellung, dieselben Daten; die
//     Dienstbindung beweist `af-kita-dienstplan.mjs`).
//   • Ein echtes Telefon und einen Bildschirmleser — das hier ist ein Browser
//     in Telefonbreite.
//   • Ein Haus mit hundert Kindern: Die Liste hat hier fünf.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'teilnahme-browser-haus'
const G1 = 'teilnahme-browser-gruppe-eins', G2 = 'teilnahme-browser-gruppe-zwei'
const F1 = 'teilnahme-browser-kraft'
const MAIL = {
  leitung: 'teilnahme-browser-leitung@pruefung.test', f1: 'teilnahme-browser-f1@pruefung.test',
  eltern: 'teilnahme-browser-eltern@pruefung.test',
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
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Teilnahme', address: 'Prüfweg 15', city: 'Berlin', state: 'BE', adminId: 'teilnahme-browser' } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Bärengruppe', type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: G2, locationId: H1, name: 'Igelgruppe', type: 'gruppe', sortOrder: 2 } })
await prisma.employee.create({ data: { id: F1, name: 'Teilnahme Browser Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A } })
await prisma.user.create({ data: { email: MAIL.leitung, name: 'Teilnahme Browser Leitung', role: 'admin', passwordHash: hash, customerId: A, locationId: H1 } })
await prisma.user.create({ data: { email: MAIL.f1, name: 'Teilnahme Browser Fachkraft', role: 'employee', passwordHash: hash, customerId: A, locationId: H1, employeeId: F1 } })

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
const uEltern = await prisma.user.create({ data: { email: MAIL.eltern, name: 'Teilnahme Browser Mutter', role: 'sorgeberechtigt', passwordHash: hash, customerId: A } })
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const T = n => tagPlus(heute, n)
const kurz = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`

const AB = T(-200)
const NACHNAME = 'Teilnahmebrowser'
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
const kontakt = await sende(traeger, `/api/kita/kinder/${mia}/kontakte`, 'POST', { name: 'Teilnahme Browser Mutter', verhaeltnis: 'Mutter', sorgeberechtigt: true })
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
console.log('=== 0. Ausgangslage ===')
{
  const kinder = new Set((await prisma.kind.findMany({ where: { customerId: A }, select: { id: true } })).map(k => k.id))
  const termine = new Set((await prisma.kitaTermin.findMany({ where: { customerId: A }, select: { id: true } })).map(t => t.id))
  const verwaist = (await prisma.kindTerminTeilnahme.findMany({ where: { customerId: A }, select: { kindId: true, terminId: true } }))
    .filter(z => !kinder.has(z.kindId) || !termine.has(z.terminId)).length
  check('(Ausgangslage) Beim Träger steht keine Zeile einer Teilnehmerliste ohne Kind oder ohne Termin', verwaist === 0, `${verwaist} Zeile(n)`)
}

// ══ 1. Die Leitung legt die AG an ══════════════════════════════════════════
console.log('\n=== 1. Die Leitung legt eine AG an — und die Liste geht von selbst auf ===')
const lt = await sitzung(MAIL.leitung)
const seite = lt.seite
await zuDenTerminen(seite)
// Bewusst kein „(Ausgangslage)" im Namen: Das ist schon die Sache selbst — ein Termin für alle zeigt weder Zahl noch Knopf.
// (In der Runde der Gegenproben fielen B03 und B04 genau hier auf; ein Name, der nach schmutziger Datenbank klingt, hätte das verdeckt.)
check('Vor der AG: In der Liste steht das Fest für alle — ohne Zahl und ohne Knopf zur Teilnehmerliste',
  await zeilen(seite, FEST).count() === 1 && await zeilen(seite, FEST).locator('[data-kita="termin-teilnehmer"], [data-kita="termin-teilnehmerliste"]').count() === 0)

await maskeAuf(seite)
const wahl = seite.locator('#termin-teilnahme')
check('Die Maske fragt „Wer teilnimmt" — vorbelegt mit „alle", und zur Wahl steht genau das zweite: ausgewählte Kinder',
  await wahl.inputValue().catch(() => '') === 'alle'
    && JSON.stringify(await wahl.locator('option').allInnerTexts().catch(() => [])) === JSON.stringify(['Alle, für die der Termin gilt', 'Nur ausgewählte Kinder (zum Beispiel eine AG)'])
    && /Wer teilnimmt/.test(await textVon(maske(seite))))
check('… solange „alle" gewählt ist, steht kein Hinweis auf eine Liste da', await seite.locator('[data-kita="termin-teilnahme-hinweis"]').count() === 0)
await wahl.selectOption('auswahl').catch(() => {})
check('„Nur ausgewählte Kinder": Darunter steht, dass die Kinder NACH dem Speichern angekreuzt werden',
  /kreuzen Sie nach dem Speichern in der Teilnehmerliste an/.test(await textVon(seite.locator('[data-kita="termin-teilnahme-hinweis"]'))))
await seite.locator('#termin-titel').fill(AG).catch(() => {})
await seite.locator('#termin-art').selectOption('ag').catch(() => {})
await seite.locator('#termin-von').fill('14:00').catch(() => {})
await seite.locator('#termin-bis').fill('15:00').catch(() => {})
await seite.locator('#termin-ort').fill('Turnhalle').catch(() => {})
await seite.locator('#termin-wiederholung').selectOption('woechentlich').catch(() => {})
await seite.locator('#termin-serie-bis').fill(T(28)).catch(() => {})
let lage = await dialogLage(seite)
check('Die Maske steht mit dem neuen Feld ganz im Fenster, deckend, nichts ragt über ihren Rand',
  lage.imFenster && lage.deckend && lage.breiter <= 0 && lage.raus === 0, JSON.stringify(lage))
await bild(seite, '01-maske-wer-teilnimmt')
await speichern(seite)
check('Gespeichert: Die Maske schließt', await maskeZu(seite))
const offen = await tlWarten(seite)
await seite.waitForTimeout(500)
const ag = (await prisma.kitaTermin.findFirst({ where: { locationId: H1, titel: AG } }))?.id ?? 'fehlt'
check('… und die Teilnehmerliste geht VON SELBST auf, mit dem Namen der AG darüber',
  offen && await textVon(tl(seite).locator('[data-kita="teilnehmerliste-titel"]')) === AG)
check('… in der Datenbank steht der Termin als einer mit Liste — und auf der Liste steht noch niemand',
  (await prisma.kitaTermin.findUnique({ where: { id: ag } }))?.teilnahme === 'auswahl' && (await reihen(ag)).length === 0)
check('Die Liste sagt das auch: „Noch niemand angekreuzt — der Termin betrifft dann kein Kind."',
  await textVon(tl(seite).locator('[data-kita="teilnehmerliste-zahl"]')) === 'Noch niemand angekreuzt — der Termin betrifft dann kein Kind.')
const gruppen = await tl(seite).locator('fieldset').evaluateAll(l => l.map(f => ({
  name: f.querySelector('legend')?.textContent.trim() ?? '',
  kinder: [...f.querySelectorAll('[data-kita="teilnahme-kind"]')].map(k => k.innerText.replace(/\s+/g, ' ').trim()),
}))).catch(() => [])
check('Darin stehen die Kinder des Hauses nach Gruppen: vier Bären, ein Igel — genau diese fünf, kein Kind eines anderen Hauses',
  JSON.stringify(gruppen) === JSON.stringify([
    { name: 'Bärengruppe', kinder: ['Ben', 'Dana', 'Emil', 'Mia'].map(voll) },
    { name: 'Igelgruppe', kinder: [voll('Cara')] },
  ]), JSON.stringify(gruppen))
check('… und keines ist angekreuzt', (await angekreuzt(seite)).length === 0)
lage = await dialogLage(seite)
check('Der Dialog steht ganz im Fenster, deckend, nichts ragt über seinen Rand',
  lage.imFenster && lage.deckend && lage.breiter <= 0 && lage.raus === 0, JSON.stringify(lage))
for (const k of [mia, ben, dana, cara]) await haken(seite, k).check().catch(() => {})
check('Vier angekreuzt: Oben steht „4 Kinder angekreuzt"', await textVon(tl(seite).locator('[data-kita="teilnehmerliste-zahl"]')) === '4 Kinder angekreuzt')
check('… gespeichert ist damit noch NICHTS', (await reihen(ag)).length === 0)
await bild(seite, '02-teilnehmerliste')
let status = await tlSpeichern(seite)
const gemeldet = await seite.waitForSelector('text=Teilnehmerliste gespeichert', { timeout: 10000 }).then(() => true).catch(() => false)
check('„Liste speichern": Der Dialog schließt und sagt „Teilnehmerliste gespeichert"', status === 200 && await tlZu(seite) && gemeldet, `HTTP ${status}`)
check('… in der Datenbank stehen genau die vier', gleich(await reihen(ag), [mia, ben, dana, cara]), (await reihen(ag)).length + ' Zeilen')
// Auf den NEUEN Text warten, nicht auf die Marken: Die standen schon vorher da („noch niemand auf der Liste").
await seite.waitForFunction(() => {
  const l = [...document.querySelectorAll('[data-kita="termin-teilnehmer"]')]
  return l.length >= 5 && l.every(e => /4 Kinder/.test(e.textContent))
}, null, { timeout: 15000 }).catch(() => {})
const agZeilen = zeilen(seite, AG)
const marken = await agZeilen.locator('[data-kita="termin-teilnehmer"]').allInnerTexts().then(l => l.map(x => x.replace(/\s+/g, ' ').trim())).catch(() => [])
check('An JEDEM der fünf Tage der AG steht „4 Kinder nehmen teil"',
  await agZeilen.count() === 5 && JSON.stringify(marken) === JSON.stringify(Array(5).fill('4 Kinder nehmen teil')), marken.join(' · '))
check('… und an jedem ein Knopf „Teilnehmerliste"', await agZeilen.locator('[data-kita="termin-teilnehmerliste"]').count() === 5)
check('GEGENPROBE: Am Fest für alle steht weder die Zahl noch der Knopf',
  await zeilen(seite, FEST).locator('[data-kita="termin-teilnehmer"], [data-kita="termin-teilnehmerliste"]').count() === 0)

// Wieder öffnen — von einem ANDEREN Tag der Serie: Die Liste gilt für alle Tage.
check('Vom zweiten Tag der Serie aus geöffnet: dieselbe Liste, dieselben vier angekreuzt',
  await tlAuf(seite, agZeilen.nth(1)) && gleich(await angekreuzt(seite), [mia, ben, dana, cara]), (await angekreuzt(seite)).length + ' angekreuzt')
await haken(seite, cara).uncheck().catch(() => {})
check('Cara abgewählt: „3 Kinder angekreuzt"', await textVon(tl(seite).locator('[data-kita="teilnehmerliste-zahl"]')) === '3 Kinder angekreuzt')
await tl(seite).getByRole('button', { name: 'Abbrechen' }).click().catch(() => {})
check('„Abbrechen" schließt — und speichert NICHTS: Cara steht weiter auf der Liste',
  await tlZu(seite) && gleich(await reihen(ag), [mia, ben, dana, cara]))
await tlAuf(seite, agZeilen.first())
check('… wieder geöffnet, ist sie auch wieder angekreuzt', (await angekreuzt(seite)).includes(cara))
await haken(seite, cara).uncheck().catch(() => {})
status = await tlSpeichern(seite)
check('GEGENPROBE: Abgewählt UND gespeichert, ist Cara von der Liste — die anderen drei stehen noch darauf',
  status === 200 && await tlZu(seite) && gleich(await reihen(ag), [mia, ben, dana]), `HTTP ${status}`)
await seite.waitForFunction(() => [...document.querySelectorAll('[data-kita="termin-teilnehmer"]')].every(e => /3 Kinder/.test(e.textContent)), null, { timeout: 15000 }).catch(() => {})
check('… und an den Zeilen steht jetzt „3 Kinder nehmen teil"', await marke(agZeilen.first()) === '3 Kinder nehmen teil', await marke(agZeilen.first()))
let schlecht = await unlesbar(seite, '[data-kita="termine"]')
check('Jeder Knopf der Liste ist lesbar', schlecht.length === 0, schlecht.join(' · '))
check('Die Seite ist nicht breiter als das Fenster', await ueberbreit(seite) <= 0)
await bild(seite, '03-liste-der-leitung')

// ══ 2. Zurück auf „alle" — und Löschen ═════════════════════════════════════
console.log('\n=== 2. Aus der AG wird wieder ein Termin für alle — und was beim Löschen steht ===')
const floete = (await sende(leitungApi, '/api/kita/termine', 'POST', { locationId: H1, art: 'ag', titel: FLOETE, datum: T(3), teilnahme: 'auswahl' })).body.id
await sende(leitungApi, `/api/kita/termine/${floete}/teilnahme`, 'PUT', { kindIds: [emil] })
check('(Ausgangslage) Eine zweite AG mit einem Kind auf der Liste', gleich(await reihen(floete), [emil]))
await zuDenTerminen(seite)
check('… an ihrer Zeile steht „1 Kind nimmt teil"', await marke(zeilen(seite, FLOETE)) === '1 Kind nimmt teil', await marke(zeilen(seite, FLOETE)))
await zeilen(seite, FLOETE).locator('[data-kita="termin-bearbeiten"]').click().catch(() => {})
await seite.waitForSelector('[data-kita="termin-maske"]', { timeout: 10000 }).catch(() => {})
await seite.waitForTimeout(500)
check('„Bearbeiten": Die Maske zeigt „Nur ausgewählte Kinder" — und warnt vor nichts',
  await wahl.inputValue().catch(() => '') === 'auswahl' && await seite.locator('[data-kita="termin-liste-geht"]').count() === 0)
await wahl.selectOption('alle').catch(() => {})
let t = await textVon(seite.locator('[data-kita="termin-liste-geht"]'))
check('Auf „alle" gestellt: Die Maske WARNT, bevor gespeichert ist — die Liste wird gelöscht, ein Kind steht darauf',
  /Beim Speichern wird die Teilnehmerliste gelöscht/.test(t) && /\(1 Kind steht darauf\)/.test(t) && gleich(await reihen(floete), [emil]), t)
await bild(seite, '04-maske-warnt')
await wahl.selectOption('auswahl').catch(() => {})
check('GEGENPROBE: Zurückgestellt, ist die Warnung weg', await seite.locator('[data-kita="termin-liste-geht"]').count() === 0)
await wahl.selectOption('alle').catch(() => {})
await speichern(seite)
check('Mit „alle" gespeichert: Die Maske schließt — und KEINE Teilnehmerliste geht auf', await maskeZu(seite) && await tl(seite).count() === 0)
await seite.waitForFunction(titel => {
  const z = [...document.querySelectorAll('[data-kita="termin"]')].find(e => e.querySelector('[data-kita="termin-titel"]')?.textContent.includes(titel))
  return !!z && !z.querySelector('[data-kita="termin-teilnehmer"]')
}, FLOETE, { timeout: 15000 }).catch(() => {})
check('… an der Zeile steht keine Zahl und kein Knopf zur Liste mehr',
  await zeilen(seite, FLOETE).count() === 1 && await zeilen(seite, FLOETE).locator('[data-kita="termin-teilnehmer"], [data-kita="termin-teilnehmerliste"]').count() === 0)
check('… und in der Datenbank ist der Termin einer für alle, die Liste ist gelöscht',
  (await prisma.kitaTermin.findUnique({ where: { id: floete } }))?.teilnahme === 'alle' && (await reihen(floete)).length === 0)
check('GEGENPROBE: Die Liste der Schach-AG ist davon unberührt', gleich(await reihen(ag), [mia, ben, dana]))

await zeilen(seite, AG).first().locator('[data-kita="termin-loeschen"]').click().catch(() => {})
await seite.waitForSelector('text=Termin löschen?', { timeout: 10000 }).catch(() => {})
t = await textVon(nachfrage(seite))
check('„Löschen" an der AG fragt nach — und sagt, dass die Teilnehmerliste mitgeht',
  /Termin löschen\?/.test(t) && /Mit dem Termin wird auch seine Teilnehmerliste gelöscht\./.test(t), t.slice(0, 200))
await seite.getByRole('button', { name: 'Abbrechen' }).click().catch(() => {})
await seite.waitForTimeout(600)
check('… „Abbrechen" lässt Termin und Liste stehen', await zeilen(seite, AG).count() === 5 && gleich(await reihen(ag), [mia, ben, dana]))
await zeilen(seite, FEST).locator('[data-kita="termin-loeschen"]').click().catch(() => {})
await seite.waitForSelector('text=Termin löschen?', { timeout: 10000 }).catch(() => {})
t = await textVon(nachfrage(seite))
check('GEGENPROBE: Am Fest für alle steht der Satz von der Liste NICHT',
  /Termin löschen\?/.test(t) && !/Teilnehmerliste/.test(t), t.slice(0, 200))
await seite.getByRole('button', { name: 'Abbrechen' }).click().catch(() => {})
await seite.waitForTimeout(600)

// ══ 3. Die Tagesliste der Gruppe ═══════════════════════════════════════════
console.log('\n=== 3. Die Tagesliste der Gruppe: wer geht heute wohin ===')
await zuHeute(seite)
await gruppeAuf(seite)
let b = await block(seite)
check('Über der Liste der Bären steht die AG von heute: Zeit, Ort — und die zwei, die hingehen',
  b.length === 1 && b[0].termin === ag && b[0].satz === WOHIN && JSON.stringify(b[0].namen) === JSON.stringify([voll('Ben'), voll('Mia')]), JSON.stringify(b))
check('… Dana ist heute abgemeldet: Sie steht nicht bei den Namen, aber die Zahl steht dabei',
  b[0]?.nichtDa === '(1 Kind von der Liste ist heute nicht da)', b[0]?.nichtDa)
check('GEGENPROBE: Emil steht nicht auf der Liste — und nicht im Block', !/Emil/.test(await textVon(liste(seite).locator('[data-kita="teilnahmen"]'))))
check('An Mias und an Bens Zeile steht dasselbe: wohin, wann, wo',
  await textVon(zeile(seite, mia).locator('[data-kita="teilnahme"]')) === WOHIN && await textVon(zeile(seite, ben).locator('[data-kita="teilnahme"]')) === WOHIN,
  await textVon(zeile(seite, mia).locator('[data-kita="teilnahme"]')))
check('GEGENPROBE: An Emils Zeile steht nichts davon — und an der der abgemeldeten Dana auch nicht',
  await zeile(seite, emil).count() === 1 && await zeile(seite, emil).locator('[data-kita="teilnahme"]').count() === 0
    && await zeile(seite, dana).count() === 1 && await zeile(seite, dana).locator('[data-kita="teilnahme"]').count() === 0)
await bild(seite, '05-tagesliste')
await blattAuf(seite, mia)
check('Auf Mias Blatt steht es auch: „Heute: Schach-AG …"',
  await textVon(seite.locator('[data-kita="kindblatt"] [data-kita="blatt-teilnahme"]')) === `Heute: ${WOHIN}`,
  await textVon(seite.locator('[data-kita="kindblatt"] [data-kita="blatt-teilnahme"]')))
await bild(seite, '06-blatt')
await blattZu(seite)
await blattAuf(seite, emil)
check('GEGENPROBE: Auf Emils Blatt steht davon nichts',
  await seite.locator('[data-kita="kindblatt"]').count() === 1 && await seite.locator('[data-kita="blatt-teilnahme"]').count() === 0)
await blattZu(seite)
await gruppeAuf(seite, G2)
check('GEGENPROBE: In der Igelgruppe steht kein solcher Block — von dort geht heute niemand',
  await liste(seite, G2).count() === 1 && await liste(seite, G2).locator('[data-kita="teilnahmen"]').count() === 0)

// Der Tag fällt aus: Dann schickt die Gruppe niemanden. (Erst die Bären wieder aufklappen — offen ist immer nur EINE Gruppe.)
await gruppeAuf(seite)
check('(Ausgangslage) Die Liste der Bären ist wieder offen, der Block steht da', (await block(seite)).length === 1)
let r = await sende(leitungApi, `/api/kita/termine/${ag}`, 'PATCH', { ausfall: heute, faelltAus: true })
await neuLaden(seite)
check('Fällt der heutige Tag der AG aus, steht in der Tagesliste nichts mehr davon — kein Block, keine Zeile',
  r.status === 200 && await liste(seite).count() === 1 && await liste(seite).locator('[data-kita="teilnahmen"], [data-kita="teilnahme"]').count() === 0, `HTTP ${r.status}`)
r = await sende(leitungApi, `/api/kita/termine/${ag}`, 'PATCH', { ausfall: heute, faelltAus: false })
await neuLaden(seite)
b = await block(seite)
check('GEGENPROBE: Findet er doch statt, steht alles wieder da', r.status === 200 && b.length === 1 && b[0].namen.length === 2, JSON.stringify(b))

// Am Telefon: Die Zeile soll umbrechen, nicht abgeschnitten werden.
const tel = await sitzung(MAIL.leitung, TELEFON)
await zuHeute(tel.seite)
await gruppeAuf(tel.seite)
const schnitt = ort => ort.evaluateAll(l => l.map(e => {
  const r = e.getBoundingClientRect()
  return { zuBreit: e.scrollWidth - e.clientWidth, raus: Math.round(Math.max(0, r.right - innerWidth, -r.left)), hoch: Math.round(r.height) }
})).catch(() => [])
let m = await schnitt(liste(tel.seite).locator('[data-kita="teilnahmen"] li, [data-kita="teilnahme"], [data-kita="teilnahme"] span'))
check('Am Telefon ist nichts davon abgeschnitten: Block und Zeilen stehen ganz im Bildschirm, kein Text läuft über seinen Kasten',
  m.length === 5 && m.every(x => x.zuBreit <= 0 && x.raus === 0 && x.hoch > 0), JSON.stringify(m))
check('… die Zeile an Mia steht in voller Länge da',
  await textVon(zeile(tel.seite, mia).locator('[data-kita="teilnahme"]')) === WOHIN)
check('… und die Seite ist nicht breiter als der Bildschirm', await ueberbreit(tel.seite) <= 0)
await bild(tel.seite, '07-telefon-tagesliste')
await zuDenTerminen(tel.seite)
await tlAuf(tel.seite, zeilen(tel.seite, AG).first())
lage = await dialogLage(tel.seite)
check('Die Teilnehmerliste am Telefon: ganz im Bildschirm, deckend, nichts ragt über ihren Rand',
  await tl(tel.seite).count() === 1 && lage.imFenster && lage.deckend && lage.breiter <= 0 && lage.raus === 0, JSON.stringify(lage))
schlecht = await unlesbar(tel.seite, '[role="dialog"]')
check('… und jeder Knopf darin ist lesbar', schlecht.length === 0, schlecht.join(' · '))
await bild(tel.seite, '08-telefon-teilnehmerliste')
await tel.ctx.close()

// ══ 4. Die Fachkraft ═══════════════════════════════════════════════════════
console.log('\n=== 4. Die Fachkraft: die Zahl, kein Name, kein Knopf ===')
const fk = await sitzung(MAIL.f1, TELEFON)
await fk.seite.goto(`${BASIS}/employee/gruppe`, { waitUntil: 'domcontentloaded' })
await fk.seite.waitForSelector('[data-kita="terminliste"]', { timeout: 30000 }).catch(() => {})
const fkAg = zeilen(fk.seite, AG)
const fkMarken = await fkAg.locator('[data-kita="termin-teilnehmer"]').allInnerTexts().then(l => l.map(x => x.replace(/\s+/g, ' ').trim())).catch(() => [])
check('In der Liste der Termine steht an der AG die Zahl: „3 Kinder nehmen teil"',
  await fkAg.count() >= 1 && fkMarken.length === await fkAg.count() && fkMarken.every(x => x === '3 Kinder nehmen teil'), fkMarken.join(' · '))
check('… aber kein Knopf zur Teilnehmerliste', await fk.seite.locator('[data-kita="termin-teilnehmerliste"]').count() === 0)
t = await fk.seite.locator('body').innerText().catch(() => NACHNAME)
check('… und auf der ganzen Seite kein Name eines Kindes', !t.includes(NACHNAME))
check('Am Telefon ist die Seite nicht breiter als der Bildschirm', await ueberbreit(fk.seite) <= 0)
await bild(fk.seite, '09-telefon-fachkraft')
await fk.ctx.close()

// ══ 5. Die Eltern ══════════════════════════════════════════════════════════
console.log('\n=== 5. Die Eltern: „Mia nimmt teil" — und sonst nichts von der Liste ===')
const el = await sitzung(MAIL.eltern, TELEFON)
const zuElternterminen = async () => {
  await el.seite.goto(`${BASIS}/eltern/termine`, { waitUntil: 'domcontentloaded' })
  await el.seite.waitForSelector('[data-eltern="termine"] [data-kita="terminliste"], [data-eltern="termine"] [data-kita="termine-leer"]', { timeout: 30000 }).catch(() => {})
  await el.seite.waitForTimeout(500)
}
await zuElternterminen()
const elAg = zeilen(el.seite, AG)
const elMarken = await elAg.locator('[data-kita="termin-kinder"]').allInnerTexts().then(l => l.map(x => x.replace(/\s+/g, ' ').trim())).catch(() => [])
check('Mias Mutter sieht die AG an allen fünf Tagen — und an jedem steht „Mia nimmt teil"',
  await elAg.count() === 5 && JSON.stringify(elMarken) === JSON.stringify(Array(5).fill('Mia nimmt teil')), elMarken.join(' · '))
check('GEGENPROBE: Am Fest für alle steht „für Mia"', await textVon(zeilen(el.seite, FEST).locator('[data-kita="termin-kinder"]')) === 'für Mia',
  await textVon(zeilen(el.seite, FEST).locator('[data-kita="termin-kinder"]')))
t = await textVon(el.seite.locator('[data-eltern="termine"]'))
check('Von der Liste selbst steht nichts da: keine Zahl, kein anderes Kind',
  await el.seite.locator('[data-kita="termin-teilnehmer"], [data-kita="termin-teilnehmerliste"]').count() === 0
    && !/\b(Ben|Dana|Cara|Emil)\b/.test(t) && !t.includes(NACHNAME) && !/nehmen teil/.test(t))
check('Am Telefon ist die Seite nicht breiter als der Bildschirm', await ueberbreit(el.seite) <= 0)
await bild(el.seite, '10-telefon-eltern')
r = await sende(leitungApi, `/api/kita/termine/${ag}/teilnahme`, 'PUT', { kindIds: [ben, dana] })
await zuElternterminen()
check('Nimmt die Leitung Mia von der Liste, ist die AG bei ihrer Mutter verschwunden',
  r.status === 200 && gleich(await reihen(ag), [ben, dana]) && await zeilen(el.seite, AG).count() === 0, `HTTP ${r.status}, ${await zeilen(el.seite, AG).count()} Zeilen`)
check('GEGENPROBE: Das Fest für alle steht weiter da', await zeilen(el.seite, FEST).count() === 1)
await el.ctx.close()
await lt.ctx.close()

// ══ Schluss ════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
check('Auf keiner der Seiten ist ein Fehler im Browser aufgetreten', ausnahmen.length === 0, ausnahmen.slice(0, 3).join(' · '))
await browser.close()
const meineKinder = [mia, ben, dana, emil, cara], meineTermine = [ag, floete, fest]
await endzustand()
check('Endzustand: Edition aus, kein Termin, kein Haus, kein Kind, kein Konto dieser Prüfung — und keine Zeile einer ihrer Listen',
  !(await prisma.customer.findUnique({ where: { id: A } })).kitaEdition
    && await prisma.kitaTermin.count({ where: { locationId: H1 } }) === 0
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { locationId: H1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && await prisma.kindTerminTeilnahme.count({ where: { OR: [{ kindId: { in: meineKinder } }, { terminId: { in: meineTermine } }] } }) === 0)

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fail ? 1 : 0)
