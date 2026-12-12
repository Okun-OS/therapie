// Nachweis (Browser) §326: das Gruppenbuch — der Reiter der Leitung, das Buch der Fachkraft, das Monatsblatt.
//
//     node pruefungen/browser/kita-gruppenbuch.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `ah-kita-gruppenbuch` NICHT ZEIGEN KANN
// Dass die Stände stimmen und wer was darf, ist dort bewiesen. Hier geht es
// darum, ob jemand das Buch BENUTZEN kann: ob sich ein vergangener Tag
// aufschlagen lässt und dasteht, welcher es ist; ob eine fehlende Gehzeit und
// eine unbestätigte Meldung auffallen; ob Berichtigen, Nachtragen, Notieren
// und Zurückziehen dort sind, wo man sie sucht, und sagen, was schiefging; ob
// nach einem verspäteten oder gescheiterten Laden nicht der Tag von vorher
// unter dem neuen Datum steht; ob das Monatsblatt auf EINE Seite passt und
// die Notizen nur mitdruckt, wenn es jemand will — und ob all das auf ein
// Telefon passt, auf dem die Fachkraft es in der Hand hat.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus mit zwei Gruppen, eigenen Kindern,
// Konten und Diensten), nichts Gedeckeltes zählen, jede Fähigkeit mit
// Gegenprobe.
//
// DAS DATUM
// Angesehen werden die jüngsten Werktage vor heute (ohne Feiertag — der Server
// sagt, welche das sind) und heute. Liegt der aufgeschlagene Tag im Vormonat
// (am Ersten und in den Tagen danach), ist es eben der Vormonat, dessen Blatt
// sich öffnet.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'buch-browser-haus'
const G1 = 'buch-browser-gruppe-eins', G2 = 'buch-browser-gruppe-zwei'
const G3 = 'buch-browser-gruppe-gross'   // 26 Kinder — für das Druckbild eines vollen Monats
const F1 = 'buch-browser-kraft-eins', F2 = 'buch-browser-kraft-zwei'
const SCHICHT = 'buch-browser-schicht'
const MAIL = { leitung: 'buch-browser-leitung@pruefung.test', f1: 'buch-browser-f1@pruefung.test', f2: 'buch-browser-f2@pruefung.test' }
const HINWEIS = 'Nussallergie-Buchbrowser'
const GRUND = 'Fieber-Buchbrowser'
const LANG = 'Maximiliane-Charlotte'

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
  await prisma.kindAufenthalt.deleteMany({ where: { locationId: H1 } })
  await prisma.kitaGruppenbuchnotiz.deleteMany({ where: { locationId: H1 } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { locationId: H1 } })
  await prisma.kitaBesetzungstag.deleteMany({ where: { locationId: H1 } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: [G1, G2, G3] } } })
  await prisma.timeLog.deleteMany({ where: { employeeId: { in: [F1, F2] } } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: { in: [F1, F2] } } })
  await prisma.shift.deleteMany({ where: { id: SCHICHT } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: [G1, G2, G3] } } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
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
await wegraeumen()

// ── Einrichten ─────────────────────────────────────────────────────────────
const hash = await bcrypt.hash('Test1234!', 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Gruppenbuch', address: 'Prüfweg 10', city: 'Berlin', state: 'BE', adminId: 'buch-browser' } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Bärengruppe', type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: G2, locationId: H1, name: 'Igelgruppe', type: 'gruppe', sortOrder: 2 } })
await prisma.planningUnit.create({ data: { id: G3, locationId: H1, name: 'Großgruppe', type: 'gruppe', sortOrder: 3 } })
for (const [id, name] of [[F1, 'Buch Browser Fachkraft'], [F2, 'Buch Browser Kollegin']]) {
  await prisma.employee.create({ data: { id, name, email: `${id}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A } })
}
const konto = (email, name, role, mehr) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, locationId: H1, ...mehr } })
await konto(MAIL.leitung, 'Buch Browser Leitung', 'admin', {})
await konto(MAIL.f1, 'Buch Browser Fachkraft', 'employee', { employeeId: F1 })
await konto(MAIL.f2, 'Buch Browser Kollegin', 'employee', { employeeId: F2 })
await prisma.shift.create({ data: { id: SCHICHT, locationId: H1, name: 'Buchbrowser', type: 'frueh', startTime: '07:00', endTime: '15:00', color: '#0f766e', bgColor: '#ccfbf1', minStaff: 0 } })

const okun = await anmelden('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const traeger = await anmelden('gf@kita-regenbogen.de')
const uebersicht = (await sende(traeger, '/api/kita/uebersicht', 'GET')).body
const heute = uebersicht.tag, jetzt = uebersicht.jetzt
// Der tägliche Lauf soll durch sein, bevor Kinder angelegt werden (siehe `tageslaufAbwarten` in `helfer.mjs`).
for (let n = 0; n < 120; n++) {
  const stand = await prisma.orgSettings.findUnique({ where: { customerId: A }, select: { kitaAufgeraeumtAm: true } })
  if (stand?.kitaAufgeraeumtAm && stand.kitaAufgeraeumtAm >= heute) break
  await new Promise(f => setTimeout(f, 250))
}

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const wochentag = tag => { const n = new Date(`${tag}T00:00:00Z`).getUTCDay(); return n === 0 ? 7 : n }
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
const WOCHENTAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
/** „Freitag, 4. Dezember 2026" — eigene Rechnung, nicht die der Seite. */
const lang = iso => `${WOCHENTAGE[wochentag(iso) - 1]}, ${Number(iso.slice(8))}. ${MONATE[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`
const kurz = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`
const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => { const x = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}` }

// Die drei jüngsten Werktage vor heute ohne Feiertag — der Server sagt, welche Tage das sind.
const werktage = []
for (let t = tagPlus(heute, -1), n = 0; werktage.length < 3 && n < 30; t = tagPlus(t, -1), n++) {
  if (wochentag(t) > 5) continue
  if (!(await sende(traeger, `/api/kita/gruppenbuch?unitId=${G1}&tag=${t}`, 'GET')).body.ohneBetrieb) werktage.push(t)
}
const [W1, W2, W3] = werktage
const heuteOffen = wochentag(heute) <= 5 && !(await sende(traeger, `/api/kita/gruppenbuch?unitId=${G1}&tag=${heute}`, 'GET')).body.ohneBetrieb

// Bärengruppe am W2:
//   Anton Fischer   08:00–12:00 und 13:00–15:00          → war da
//   Berta Klein     08:30, ohne Gehzeit                  → Gehzeit fehlt
//   Cem Yıldız      07:50 von den Eltern gemeldet        → nur gemeldet
//   Dora Müller     abgemeldet (mit Grund)               → abgemeldet
//   Emil Brandt     nichts                               → nicht da
//   Frieda Weiß     vereinbart nur der Wochentag von W1  → kein Betreuungstag
//   Maximiliane-Charlotte von Hohenzollern-Sigmaringen   → nicht da (ein langer Name fürs Telefon)
const AB = tagPlus(heute, -300)
const kind = async (vorname, nachname, unitId) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
const anton = await kind('Anton', 'Fischer', G1), berta = await kind('Berta', 'Klein', G1), cem = await kind('Cem', 'Yıldız', G1)
const dora = await kind('Dora', 'Müller', G1), emil = await kind('Emil', 'Brandt', G1), frieda = await kind('Frieda', 'Weiß', G1)
const maxi = await kind(LANG, 'von Hohenzollern-Sigmaringen', G1)
const ida = await kind('Ida', 'Sommer', G2)   // die Igelgruppe: ein Kind, das im Buch der Bären nicht stehen darf
// Die Großgruppe: 26 Kinder, eines je Buchstabe — so viele, wie in eine Gruppe passen. Für das Druckbild.
const VORNAMEN = ['Ada', 'Bela', 'Carla', 'Dilan', 'Elif', 'Finn', 'Greta', 'Hamza', 'Ilse', 'Jonas', 'Kira', 'Levi', 'Mila',
  'Noah', 'Olga', 'Pavel', 'Quentin', 'Rosa', 'Selim', 'Tilda', 'Umut', 'Vera', 'Willi', 'Xenia', 'Yusuf', 'Zoe']
for (const vorname of VORNAMEN) await kind(vorname, 'Probedruck', G3)
await prisma.kindBetreuungszeit.create({ data: { kindId: frieda, wochentag: wochentag(W1), von: '08:00', bis: '14:00' } })
await sende(traeger, `/api/kita/kinder/${anton}`, 'PATCH', { hinweis: HINWEIS })
await sende(traeger, '/api/kita/abwesenheit', 'POST', { kindId: dora, von: W2, bis: W2, grund: GRUND })
const war = (kindId, unitId, datum, kommen, gehen, mehr = {}) => prisma.kindAufenthalt.create({
  data: {
    kindId, customerId: A, locationId: H1, unitId, datum, kommen, gehen,
    kommenQuelle: mehr.quelle ?? 'fachkraft', kommenVon: 'buch-browser',
    ...(gehen ? { gehenQuelle: 'fachkraft', gehenVon: 'buch-browser' } : {}),
    bestaetigtVon: mehr.unbestaetigt ? null : 'buch-browser', bestaetigtAm: mehr.unbestaetigt ? null : new Date(),
  },
})
await war(anton, G1, W2, '08:00', '12:00'); await war(anton, G1, W2, '13:00', '15:00')
await war(berta, G1, W2, '08:30', null)
await war(cem, G1, W2, '07:50', null, { quelle: 'eltern', unbestaetigt: true })
await war(ida, G2, W2, '08:00', '16:00')
// Am W1 liegen zwei Meldungen der Eltern, die nie jemand bestätigt hat: Dora (am Türschild) war da, Emil nicht.
await war(dora, G1, W1, '07:45', null, { quelle: 'tuer', unbestaetigt: true })
await war(emil, G1, W1, '08:05', null, { quelle: 'eltern', unbestaetigt: true })
await war(anton, G1, heute, '00:00', null)
// Heute wartet eine Meldung der Eltern für Berta noch auf die Gruppe — die klärt die Tagesliste, nicht das Gruppenbuch.
await war(berta, G1, heute, '00:00', null, { quelle: 'eltern', unbestaetigt: true })
await prisma.kitaGruppenbestaetigung.create({ data: { customerId: A, locationId: H1, unitId: G1, datum: W2, uhrzeit: '09:12', anwesend: 2, bestaetigtVon: 'buch-browser' } })
// Die Fachkraft: heute im Dienst in der Bärengruppe, eingestempelt. Die Kollegin hat heute keinen Dienst.
const j = min(jetzt)
await prisma.scheduleEntry.create({ data: { employeeId: F1, shiftId: SCHICHT, date: heute, locationId: H1, gruppe: G1, startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120) } })
await prisma.timeLog.create({ data: { employeeId: F1, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })
console.log(`Ausgangszustand: Edition an, ein eigenes Haus mit zwei Gruppen — aufgeschlagen wird der ${kurz(W2)}, heute ist der ${kurz(heute)}\n`)

// Deutsche Umgebung für den Browser und das Bild der ganzen Seite: Begründung in `kita-nachweise.mjs`.
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: BILDER ? 2 : 1, isMobile: true, hasTouch: true, locale: 'de-DE' }
const RECHNER = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: BILDER ? 2 : 1, locale: 'de-DE' }

const ausnahmen = []
async function fenster(telefon) {
  const ctx = await browser.newContext(telefon ? TELEFON : RECHNER)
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
    await seite.fill('input[type="email"]', email)
    await seite.fill('input[type="password"]', 'Test1234!')
    await seite.click('button[type="submit"]', { force: true })
    await seite.waitForFunction(() => !location.pathname.startsWith('/login'), { timeout: 20000 }).catch(() => {})
    if (!seite.url().includes('/login')) break
  }
  await seite.waitForTimeout(1500)
  return !seite.url().includes('/login')
}
async function sitzung(email, telefon = false) {
  const f = await fenster(telefon)
  if (!(await einloggen(f.seite, email))) {
    console.log(`\n✗ Die Anmeldung von ${email} ist nicht durchgegangen — nichts gemessen.`)
    await browser.close(); await endzustand(); await prisma.$disconnect(); process.exit(1)
  }
  return f
}
const bild = async (seite, name) => {
  if (!BILDER) return
  await seite.evaluate(() => {
    window.scrollTo(0, 0)
    for (const el of document.querySelectorAll('body *')) {
      if (getComputedStyle(el).position === 'fixed' && el.getBoundingClientRect().top > 120) {
        el.setAttribute('data-pruef-bild', el.style.display)
        el.style.setProperty('display', 'none', 'important')
      }
    }
  })
  await seite.screenshot({ path: `${BILDER}/${name}.png`, fullPage: true })
  await seite.evaluate(() => {
    for (const el of document.querySelectorAll('[data-pruef-bild]')) {
      el.style.display = el.getAttribute('data-pruef-bild')
      el.removeAttribute('data-pruef-bild')
    }
  })
}
/** Das Bild EINER Stelle — ohne alles, was über der Seite schwebt oder am Rand klebt (siehe `kita-rueckblick.mjs`). */
const bildVon = async (ort, name) => {
  if (!BILDER || !(await ort.count())) return
  const blatt = ort.first().page()
  await blatt.evaluate(() => {
    for (const el of document.querySelectorAll('body *')) {
      const lage = getComputedStyle(el).position
      if (lage === 'fixed' || lage === 'sticky') {
        el.setAttribute('data-pruef-bild', el.style.display)
        el.style.setProperty('display', 'none', 'important')
      }
    }
  })
  await ort.first().screenshot({ path: `${BILDER}/${name}.png` })
  await blatt.evaluate(() => {
    for (const el of document.querySelectorAll('[data-pruef-bild]')) {
      el.style.display = el.getAttribute('data-pruef-bild')
      el.removeAttribute('data-pruef-bild')
    }
  })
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
/** Warten, bis das Buch diesen Tag dieser Gruppe GELADEN hat — nicht nur gewählt. */
const tagGeladen = (seite, tag, gruppe = G1) =>
  seite.waitForSelector(`[data-kita="gruppenbuch"][data-buch-tag="${tag}"][data-buch-gruppe="${gruppe}"]`, { timeout: 20000 }).catch(() => {})
const zumTag = async (seite, tag, gruppe = G1) => {
  await seite.locator('input[name="buch-tag"]').fill(tag)
  await tagGeladen(seite, tag, gruppe)
}
/** Die drei Zahlen: anwesend | abgemeldet | nicht da. */
const zahlen = seite => seite.locator('[data-kita="gruppenbuch"]').evaluate(el =>
  ['anwesend', 'abgemeldet', 'fehlt'].map(k => el.querySelector(`[data-kita="buch-zahl-${k}"]`)?.innerText.trim() ?? '·').join(' | '))
/** Je Kind: Vorname → Stand und das Wort im Schild. */
const zeilen = seite => seite.locator('[data-buch-kind]').evaluateAll(l => Object.fromEntries(l.map(li => [
  li.querySelector('p').innerText.trim().split(' ')[0],
  `${li.getAttribute('data-stand')}/${li.querySelector('[data-kita="buch-stand"]').innerText.trim()}`,
])))
const zeile = (seite, kindId) => seite.locator(`[data-buch-kind="${kindId}"]`)
let t, schlecht

// ══ 1. Der Reiter der Leitung ══════════════════════════════════════════════
console.log('=== 1. Der Reiter „Gruppenbuch" der Leitung ===')
const lt = await sitzung(MAIL.leitung)
const seite = lt.seite
let anfragen = 0
seite.on('request', a => { if (new URL(a.url()).pathname === '/api/kita/gruppenbuch' && a.method() === 'GET' && new URL(a.url()).searchParams.has('unitId')) anfragen++ })
await seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
await seite.waitForSelector('[data-kita-reiter="gruppenbuch"]', { timeout: 30000 }).catch(() => {})
/*
 * §346 Verglichen wird, was der Name sagt: „Gruppenbuch" gleich nach „Heute".
 * Vorher stand hier `startsWith('Heute | Gruppenbuch | Kinder')` — der dritte
 * Reiter gehörte nie zur Aussage, stand aber im Vergleich. Mit den Terminen
 * (§346, zwischen Gruppenbuch und Kindern) wurde der Check rot, obwohl das
 * Gruppenbuch an seiner Stelle steht. Wo die Termine stehen, prüft
 * `browser/kita-termine.mjs`.
 */
check('In der Reiterleiste steht „Gruppenbuch" gleich nach „Heute"',
  (await seite.locator('[data-kita-reiter]').evaluateAll(l => l.map(b => b.innerText.trim()).join(' | '))).startsWith('Heute | Gruppenbuch | '),
  await seite.locator('[data-kita-reiter]').evaluateAll(l => l.map(b => b.innerText.trim()).join(' | ')))
check('Solange niemand den Reiter öffnet, wird kein Buch geladen — sonst stünde jeder Besuch der Seite im Zugriffsprotokoll', anfragen === 0, `${anfragen} Anfragen`)
await seite.locator('[data-kita-reiter="gruppenbuch"]').click()
await tagGeladen(seite, heute)
const buch = seite.locator('[data-kita="gruppenbuch"]')
/*
 * Ohne das Buch ist nichts zu messen — dann fällt die Prüfung hier durch und räumt auf. Zuerst lief sie
 * weiter und fiel beim nächsten Zugriff UM (dreißig Sekunden warten, dann ein Abbruch ohne einen roten Check):
 * Eine Gegenprobe „der Reiter öffnet nichts" wurde so nur durch den Abbruch bemerkt.
 */
const buchDa = await buch.count() === 1
check('Der Reiter öffnet das Gruppenbuch', buchDa)
if (!buchDa) {
  await browser.close(); await endzustand(); await prisma.$disconnect()
  console.log(`\n${ok}/${ok + fail} Checks bestanden — abgebrochen: Ohne das Buch ist nichts zu messen.`)
  process.exit(1)
}
const anzahl = was => buch.locator(`[data-kita="${was}"]`).count()
check('Der Reiter öffnet das Buch der ersten Gruppe für HEUTE — mit dem Namen der Gruppe und dem Datum in Worten',
  await buch.getAttribute('data-buch-tag') === heute && await textVon(buch.locator('[data-kita="buch-gruppe"]')) === 'Gruppenbuch · Bärengruppe'
    && await textVon(buch.locator('[data-kita="buch-datum"]')) === lang(heute), `${await textVon(buch.locator('[data-kita="buch-gruppe"]'))} — ${await textVon(buch.locator('[data-kita="buch-datum"]'))}`)
check('Die Gruppen des Hauses stehen zur Wahl, in ihrer Reihenfolge — ein Haus wird bei EINEM Haus nicht gefragt',
  await seite.locator('select[name="buch-gruppe"] option').evaluateAll(l => l.map(o => o.innerText).join(' | ')) === 'Bärengruppe | Igelgruppe | Großgruppe'
    && await seite.locator('select[name="buch-haus"]').count() === 0)
check('Heute: Weiter geht es nicht (der Knopf ist aus), und „Heute" wird nicht angeboten — man ist ja da',
  await buch.locator('[data-kita="buch-vor"]').isDisabled() && !(await buch.locator('[data-kita="buch-zurueck"]').isDisabled())
    && await anzahl('buch-heute') === 0)
check('Heute steht Anton als „da", und Nachtragen wird nicht angeboten — für heute wird gebucht',
  (await zeilen(seite)).Anton === 'da/da' && await anzahl('buch-nachtragen') === 0, JSON.stringify(await zeilen(seite)))
check(`Heute heißt es „noch nicht da", nicht „nicht da"${heuteOffen ? '' : ' (heute ist kein Betreuungstag: Es fehlt niemand)'}`,
  /noch nicht da/.test(await textVon(buch.locator('[data-kita="buch-zahl-fehlt"]').locator('..')))
    && (await zeilen(seite)).Emil === (heuteOffen ? 'erwartet/noch nicht da' : 'frei/kein Betreuungstag'), (await zeilen(seite)).Emil)

t = await textVon(zeile(seite, berta))
check('Heute: Eine Meldung der Eltern ist „noch nicht bestätigt" — nicht „nie", der Tag läuft ja noch',
  (await zeilen(seite)).Berta === 'gemeldet/nur gemeldet' && /00:00–\? · von den Eltern gemeldet · noch nicht bestätigt/.test(t) && !/nie bestätigt/.test(t), t)
check('… und das Gruppenbuch bietet dazu nichts an: Heute bestätigt oder verwirft die Gruppe in der Tagesliste',
  await zeile(seite, berta).locator('[data-kita="buch-klaeren"]').count() === 0 && await zeile(seite, berta).locator('[data-kita="buch-berichtigen"]').count() === 0
    && await zeile(seite, anton).locator('[data-kita="buch-berichtigen"]').count() === 1)
t = await textVon(buch.locator('[data-kita="buch-offen"]'))
check('Über der Liste steht es so, wie es heute ist — ohne Verweis auf „Klären"',
  t === 'Ein Kind ist von den Eltern gemeldet und von der Gruppe noch nicht bestätigt — das zählt nicht als anwesend.', t)

// ══ 2. Ein vergangener Tag ═════════════════════════════════════════════════
console.log('\n=== 2. Ein vergangener Tag ===')
await buch.locator('[data-kita="buch-zurueck"]').click()
await tagGeladen(seite, tagPlus(heute, -1))
check('„Zurück" schlägt gestern auf — und jetzt wird „Heute" angeboten',
  await buch.getAttribute('data-buch-tag') === tagPlus(heute, -1) && await anzahl('buch-heute') === 1
    && await textVon(buch.locator('[data-kita="buch-datum"]')) === lang(tagPlus(heute, -1)))
await zumTag(seite, W2)
check(`Über das Datumsfeld lässt sich ein Tag direkt aufschlagen: ${lang(W2)}`,
  await buch.getAttribute('data-buch-tag') === W2 && await textVon(buch.locator('[data-kita="buch-datum"]')) === lang(W2)
    && await seite.locator('input[name="buch-tag"]').inputValue() === W2)
check('Die Zahlen des Tages: 2 waren da, 1 abgemeldet, 2 nicht da', await zahlen(seite) === '2 | 1 | 2', await zahlen(seite))
t = await zeilen(seite)
check('Je Kind ein Schild mit einem Wort: war da · Gehzeit fehlt · nur gemeldet · abgemeldet · nicht da · kein Betreuungstag',
  t.Anton === 'anwesend/war da' && t.Berta === 'ohne_gehzeit/Gehzeit fehlt' && t.Cem === 'gemeldet/nur gemeldet' && t.Dora === 'abgemeldet/abgemeldet'
    && t.Emil === 'fehlt/nicht da' && t.Frieda === 'frei/kein Betreuungstag' && t[LANG] === 'fehlt/nicht da', JSON.stringify(t))
check('Die Kinder stehen nach dem Vornamen geordnet — und kein Kind der Igelgruppe darunter',
  Object.keys(t).join() === `Anton,Berta,Cem,Dora,Emil,Frieda,${LANG}`)
t = await textVon(zeile(seite, anton))
check('Bei Anton stehen beide Aufenthalte mit ihren Zeiten', /08:00–12:00/.test(t) && /13:00–15:00/.test(t), t)
t = await textVon(zeile(seite, cem))
check('Bei Cem steht, woher die Meldung kam und dass sie nie bestätigt wurde', /07:50–\?/.test(t) && /von den Eltern gemeldet/.test(t) && /nie bestätigt/.test(t), t)
t = await textVon(buch.locator('[data-kita="buch-offen"]'))
check('Was offen ist, steht über der Liste — je Sache ein Satz, und in ihm, was sich damit tun lässt',
  t === 'Bei einem Kind fehlt die Gehzeit — unter „Berichtigen" lässt sie sich eintragen. Ein Kind ist von den Eltern gemeldet und von der Gruppe nie bestätigt — das zählt nicht als anwesend, bis es unter „Klären" entschieden ist.', t)
check('Am bestätigten Aufenthalt steht „Berichtigen", an der unbestätigten Meldung „Klären" — nicht umgekehrt',
  await zeile(seite, berta).locator('[data-kita="buch-berichtigen"]').count() === 1 && await zeile(seite, berta).locator('[data-kita="buch-klaeren"]').count() === 0
    && await zeile(seite, cem).locator('[data-kita="buch-klaeren"]').count() === 1 && await zeile(seite, cem).locator('[data-kita="buch-berichtigen"]').count() === 0)
check('Durchgezählt wurde an dem Tag um 09:12 mit 2 Kindern — das steht da',
  /Zuletzt durchgezählt um 09:12 mit 2 Kindern\./.test(await textVon(buch.locator('[data-kita="buch-durchgezaehlt"]'))))
t = await textVon(buch)
check('Auf der Seite steht weder der Hinweis zu Anton noch der Grund von Doras Abmeldung', !t.includes(HINWEIS) && !t.includes('Nussallergie') && !t.includes(GRUND) && !t.includes('Fieber'))
check('Unten steht, woran „Betreuungstag" hängt und was hier nicht steht',
  /nach den Betreuungszeiten, die an dem Tag galten \(soweit ihre Änderung in der Kinderakte eingetragen ist\)/.test(await textVon(buch.locator('[data-kita="buch-hinweise"]')))
    && /keine Hinweise zu einem Kind, keine Abholberechtigten und kein Grund einer Abmeldung/.test(await textVon(buch.locator('[data-kita="buch-hinweise"]'))))
check('Die Leitung sieht, wie weit das Buch zurückreicht — und warum nicht weiter',
  new RegExp(`Zurück bis zum 01\\.01\\.\\d{4} — davor sind nach Ablauf der Aufbewahrungsfrist nur noch Zahlen gespeichert\\.`).test(await textVon(buch.locator('[data-kita="buch-reichweite"]'))),
  await textVon(buch.locator('[data-kita="buch-reichweite"]')))
schlecht = await unlesbar(seite, '[data-kita="gruppenbuch"]')
check('Jeder Knopf und Verweis im Buch ist lesbar', schlecht.length === 0, schlecht.join(', '))
check('Die Seite ist nicht breiter als das Fenster', await ueberbreit(seite) === 0, `+${await ueberbreit(seite)}px`)
await bild(seite, '1-gruppenbuch-vergangener-tag')

// ══ 3. Berichtigen und Nachtragen ══════════════════════════════════════════
console.log('\n=== 3. Berichtigen und Nachtragen ===')
await zeile(seite, berta).locator('[data-kita="buch-berichtigen"]').click()
const formular = zeile(seite, berta).locator('[data-kita="buch-berichtigung"]')
check('„Berichtigen" öffnet das Formular bei DIESEM Aufenthalt — mit den Zeiten, die dastehen',
  await formular.count() === 1 && await seite.locator('[data-kita="buch-berichtigung"]').count() === 1
    && await formular.locator('input[name="buch-kommen"]').inputValue() === '08:30' && await formular.locator('input[name="buch-gehen"]').inputValue() === '')
await formular.locator('input[name="buch-gehen"]').fill('15:30')
await formular.locator('[data-kita="buch-speichern"]').click()
await seite.waitForSelector('[data-kita="buch-formular-fehler"]', { timeout: 10000 }).catch(() => {})
check('Ohne Begründung wird nichts gespeichert: Das Formular bleibt offen und sagt, was fehlt',
  /Bitte begründen Sie die Berichtigung/.test(await textVon(formular.locator('[data-kita="buch-formular-fehler"]'))) && (await zeilen(seite)).Berta === 'ohne_gehzeit/Gehzeit fehlt',
  await textVon(formular.locator('[data-kita="buch-formular-fehler"]')))
check('Der Knopf zum Entfernen sagt, WAS entfernt wird', await textVon(formular.locator('[data-kita="buch-entfernen"]')) === 'Aufenthalt entfernen')
// Im OFFENEN Formular nachgesehen: Der Hinweis steht nur dort — bei geschlossenem Formular fehlte er immer.
check('An einem Tag, dessen Besetzung NICHT feststeht, steht im Formular kein Hinweis darauf',
  await formular.count() === 1 && await formular.locator('[data-kita="buch-besetzung-fest"]').count() === 0)
await bildVon(zeile(seite, berta), '2-gruppenbuch-berichtigen')
await formular.locator('input[name="buch-grund"]').fill('Gehzeit laut Vater 15:30')
await formular.locator('[data-kita="buch-speichern"]').click()
await seite.waitForSelector(`[data-buch-kind="${berta}"][data-stand="anwesend"]`, { timeout: 10000 }).catch(() => {})
check('Mit Begründung: Berta „war da", die Gehzeit steht da, das Formular ist zu',
  (await zeilen(seite)).Berta === 'anwesend/war da' && /08:30–15:30/.test(await textVon(zeile(seite, berta))) && await seite.locator('[data-kita="buch-berichtigung"]').count() === 0,
  await textVon(zeile(seite, berta)))
t = await textVon(buch.locator('[data-kita="buch-offen"]'))
check('… und über der Liste steht nur noch die unbestätigte Meldung — ohne „beides", wo es EINES ist',
  t === 'Ein Kind ist von den Eltern gemeldet und von der Gruppe nie bestätigt — das zählt nicht als anwesend, bis es unter „Klären" entschieden ist.', t)

await zeile(seite, emil).locator('[data-kita="buch-nachtragen"]').click()
const nachtrag = zeile(seite, emil).locator('[data-kita="buch-nachtrag"]')
check('„Aufenthalt nachtragen" öffnet ein leeres Formular bei Emil — und sagt, für welchen Tag',
  await nachtrag.count() === 1 && await nachtrag.locator('input[name="buch-kommen"]').inputValue() === ''
    && (await textVon(nachtrag)).includes(`Emil war am ${kurz(W2)} da`))
await nachtrag.locator('input[name="buch-kommen"]').fill('08:15')
await nachtrag.locator('input[name="buch-grund"]').fill('Tablet war aus, laut Gruppenzettel da')
await nachtrag.locator('[data-kita="buch-nachtrag-speichern"]').click()
await seite.waitForSelector('[data-kita="buch-formular-fehler"]', { timeout: 10000 }).catch(() => {})
check('Ohne Gehzeit wird nichts nachgetragen — mit dem Grund',
  /braucht eine Gehzeit/.test(await textVon(nachtrag.locator('[data-kita="buch-formular-fehler"]'))) && (await zeilen(seite)).Emil === 'fehlt/nicht da',
  await textVon(nachtrag.locator('[data-kita="buch-formular-fehler"]')))
await nachtrag.locator('input[name="buch-gehen"]').fill('14:45')
await nachtrag.locator('[data-kita="buch-nachtrag-speichern"]').click()
await seite.waitForSelector(`[data-buch-kind="${emil}"][data-stand="anwesend"]`, { timeout: 10000 }).catch(() => {})
t = await textVon(zeile(seite, emil))
check('Mit beiden Zeiten: Emil „war da" — und am Aufenthalt steht, dass er nachgetragen ist',
  (await zeilen(seite)).Emil === 'anwesend/war da' && /08:15–14:45/.test(t) && /nachgetragen/.test(t), t)
check('Die Zahlen gehen mit: 3 waren da, 1 abgemeldet, 1 nicht da', await zahlen(seite) === '3 | 1 | 1', await zahlen(seite))
check('GEGENPROBE: In der Datenbank steht der Aufenthalt mit der Quelle „nachtrag"',
  (await prisma.kindAufenthalt.findFirst({ where: { kindId: emil, datum: W2 } }))?.kommenQuelle === 'nachtrag')
// Steht die Besetzung des Tages im Rückblick schon fest, sagt das Formular es dem, der etwas ändern will.
await prisma.kitaBesetzungstag.create({ data: { customerId: A, locationId: H1, datum: W3, gruppen: [], gestempelt: false, regel: {} } })
await zumTag(seite, W3)
await zeile(seite, emil).locator('[data-kita="buch-nachtragen"]').click()
t = await textVon(zeile(seite, emil).locator('[data-kita="buch-besetzung-fest"]'))
check('Steht die Besetzung des Tages im Rückblick fest, sagt das Formular, was die Änderung dann noch ändert — und was nicht',
  /im Rückblick festgeschrieben/.test(t) && /die Besetzung im Rückblick ändert sich nicht mehr/.test(t), t)
await bildVon(zeile(seite, emil), '3-gruppenbuch-nachtragen-besetzung-fest')
await zeile(seite, emil).locator('[data-kita="buch-abbrechen"]').click()
check('„Abbrechen" schließt das Formular, ohne etwas zu ändern',
  await seite.locator('[data-kita="buch-nachtrag"]').count() === 0 && await prisma.kindAufenthalt.count({ where: { kindId: emil, datum: W3 } }) === 0)

// ══ 3b. Eine Meldung der Eltern klären ═════════════════════════════════════
console.log('\n=== 3b. Eine Meldung der Eltern, die nie jemand bestätigt hat ===')
await zumTag(seite, W1)
t = await zeilen(seite)
check('Am W1 stehen Dora und Emil als „nur gemeldet" da — bei Dora steht, dass am Türschild gemeldet wurde',
  t.Dora === 'gemeldet/nur gemeldet' && t.Emil === 'gemeldet/nur gemeldet' && /07:45–\? · am Türschild gemeldet · nie bestätigt/.test(await textVon(zeile(seite, dora))),
  await textVon(zeile(seite, dora)))
check('Über der Liste steht es in der Mehrzahl', /^2 Kinder sind von den Eltern gemeldet und von der Gruppe nie bestätigt/.test(await textVon(buch.locator('[data-kita="buch-offen"]'))),
  await textVon(buch.locator('[data-kita="buch-offen"]')))
await zeile(seite, dora).locator('[data-kita="buch-klaeren"]').click()
const klaerung = zeile(seite, dora).locator('[data-kita="buch-klaerung"]')
t = await textVon(klaerung)
check('„Klären" stellt die Frage, um die es geht — mit der gemeldeten Zeit im Feld und beiden Antworten als Knopf',
  /Die Eltern haben Dora um 07:45 gemeldet, die Gruppe hat es nie bestätigt\. War Dora an dem Tag da\?/.test(t)
    && await klaerung.locator('input[name="buch-kommen"]').inputValue() === '07:45' && await klaerung.locator('input[name="buch-gehen"]').inputValue() === ''
    && await textVon(klaerung.locator('[data-kita="buch-bestaetigen"]')) === 'War da — bestätigen'
    && await textVon(klaerung.locator('[data-kita="buch-meldung-entfernen"]')) === 'War nicht da — Meldung entfernen', t.slice(0, 140))
await klaerung.locator('input[name="buch-grund"]').fill('Laut Gruppenzettel da, abgeholt um drei')
await klaerung.locator('[data-kita="buch-bestaetigen"]').click()
await seite.waitForSelector('[data-kita="buch-formular-fehler"]', { timeout: 10000 }).catch(() => {})
check('Bestätigen ohne Gehzeit geht nicht: Das Formular bleibt offen und sagt, was fehlt',
  /braucht eine Gehzeit/.test(await textVon(klaerung.locator('[data-kita="buch-formular-fehler"]'))) && (await zeilen(seite)).Dora === 'gemeldet/nur gemeldet')
await bildVon(zeile(seite, dora), '3b-gruppenbuch-meldung-klaeren')
await klaerung.locator('input[name="buch-gehen"]').fill('15:00')
await klaerung.locator('[data-kita="buch-bestaetigen"]').click()
await seite.waitForSelector(`[data-buch-kind="${dora}"][data-stand="anwesend"]`, { timeout: 10000 }).catch(() => {})
t = await textVon(zeile(seite, dora))
check('Mit Gehzeit und Grund: Dora „war da" — woher die Meldung kam, steht weiter am Aufenthalt, „nie bestätigt" nicht mehr',
  (await zeilen(seite)).Dora === 'anwesend/war da' && /07:45–15:00 · am Türschild gemeldet/.test(t) && !/nie bestätigt/.test(t)
    && await zeile(seite, dora).locator('[data-kita="buch-berichtigen"]').count() === 1 && await zeile(seite, dora).locator('[data-kita="buch-klaeren"]').count() === 0, t)
check('GEGENPROBE: In der Datenbank ist der Aufenthalt jetzt bestätigt',
  (await prisma.kindAufenthalt.findFirst({ where: { kindId: dora, datum: W1 } }))?.bestaetigtAm !== null)
await zeile(seite, emil).locator('[data-kita="buch-klaeren"]').click()
await zeile(seite, emil).locator('input[name="buch-grund"]').fill('War laut Gruppe nicht da')
await zeile(seite, emil).locator('[data-kita="buch-meldung-entfernen"]').click()
await seite.waitForSelector(`[data-buch-kind="${emil}"][data-stand="fehlt"]`, { timeout: 10000 }).catch(() => {})
check('„War nicht da — Meldung entfernen": Emil steht als „nicht da" im Buch, die Meldung ist weg — und über der Liste steht nichts Offenes mehr',
  (await zeilen(seite)).Emil === 'fehlt/nicht da' && await zeile(seite, emil).locator('[data-aufenthalt]').count() === 0
    && await anzahl('buch-offen') === 0 && await prisma.kindAufenthalt.count({ where: { kindId: emil, datum: W1 } }) === 0)

// ══ 4. Notizen ═════════════════════════════════════════════════════════════
console.log('\n=== 4. Notizen ===')
await zumTag(seite, W2)
const notizen = buch.locator('[data-kita="buch-notizen"]')
check('Zu dem Tag steht noch nichts im Buch — und das steht da', /Zu diesem Tag steht nichts im Gruppenbuch\./.test(await textVon(notizen)))
check('Solange das Feld leer ist, lässt sich nichts speichern', await notizen.locator('[data-kita="buch-notiz-speichern"]').isDisabled())
check('Über dem Knopf steht, was ins Gruppenbuch gehört — und was nicht',
  /nichts über ein einzelnes Kind/.test(await textVon(notizen)) && new RegExp(`Eine Notiz zum ${kurz(W2).replace(/\./g, '\\.')} nachtragen`).test(await textVon(notizen)))
await notizen.locator('textarea[name="buch-notiz"]').fill('Ausflug zum Spielplatz, zurück um 11:30.\nRauchmelder im Flur piept.')
await notizen.locator('[data-kita="buch-notiz-speichern"]').click()
await seite.waitForSelector('[data-notiz]', { timeout: 10000 }).catch(() => {})
t = await textVon(notizen.locator('[data-notiz]').first())
check('Eine Notiz der Leitung zu einem vergangenen Tag steht danach da — mit ihrem Namen und dem Vermerk „nachgetragen"',
  /Ausflug zum Spielplatz, zurück um 11:30\. Rauchmelder im Flur piept\./.test(t) && /Buch Browser Leitung, nachgetragen am \d{2}\.\d{2}\. um \d{2}:\d{2}/.test(t), t)
check('… der Zeilenumbruch bleibt einer, und das Feld ist wieder leer',
  await notizen.locator('[data-kita="buch-notiztext"]').first().evaluate(el => getComputedStyle(el).whiteSpace) === 'pre-wrap'
    && await notizen.locator('textarea[name="buch-notiz"]').inputValue() === '')
await notizen.locator('textarea[name="buch-notiz"]').fill('Heute kam Herr Fischer vom Gesundheitsamt.')
await notizen.locator('[data-kita="buch-notiz-speichern"]').click()
await seite.waitForSelector('[data-kita="buch-name-im-text"]', { timeout: 10000 }).catch(() => {})
t = await textVon(notizen.locator('[data-kita="buch-name-im-text"]'))
check('Steht der Nachname eines Kindes der Gruppe im Text, fragt die Seite nach — mit dem Namen, und der Text bleibt im Feld',
  /„Fischer"/.test(t) && /nichts über ein einzelnes Kind/.test(t) && await notizen.locator('[data-kita="buch-trotzdem"]').count() === 1
    && await notizen.locator('textarea[name="buch-notiz"]').inputValue() === 'Heute kam Herr Fischer vom Gesundheitsamt.'
    && await notizen.locator('[data-notiz]').count() === 1, t)
await bildVon(notizen, '4-gruppenbuch-notiz-name-im-text')
await notizen.locator('textarea[name="buch-notiz"]').fill('Heute kam Herr Fischer vom Gesundheitsamt. Alles in Ordnung.')
check('Wer den Text ändert, wird neu gefragt: Die Rückfrage von eben verschwindet', await notizen.locator('[data-kita="buch-name-im-text"]').count() === 0)
await notizen.locator('[data-kita="buch-notiz-speichern"]').click()
await seite.waitForSelector('[data-kita="buch-trotzdem"]', { timeout: 10000 }).catch(() => {})
await notizen.locator('[data-kita="buch-trotzdem"]').click()
await seite.waitForFunction(() => document.querySelectorAll('[data-notiz]').length === 2, null, { timeout: 10000 }).catch(() => {})
check('„Trotzdem speichern" speichert sie — die Regel fragt nach, sie verbietet nicht',
  await notizen.locator('[data-notiz]').count() === 2 && await notizen.locator('[data-kita="buch-name-im-text"]').count() === 0
    && /Alles in Ordnung\./.test(await textVon(notizen.locator('[data-notiz]').nth(1))))

await notizen.locator('[data-notiz]').nth(1).locator('[data-kita="buch-notiz-zurueckziehen"]').click()
const rueckzug = notizen.locator('[data-kita="buch-rueckzug"]')
check('„Zurückziehen" fragt die Leitung nach dem Grund — und sagt, was bleibt und was geht',
  await rueckzug.count() === 1 && await rueckzug.locator('input[name="buch-rueckzug-grund"]').count() === 1
    && /Der Text wird gelöscht\. Stehen bleibt, dass hier eine Notiz stand/.test(await textVon(rueckzug)))
await rueckzug.locator('[data-kita="buch-rueckzug-senden"]').click()
await seite.waitForSelector('[data-kita="buch-rueckzug-fehler"]', { timeout: 10000 }).catch(() => {})
check('Ohne Grund zieht die Leitung nichts zurück',
  /Bitte begründen Sie/.test(await textVon(rueckzug.locator('[data-kita="buch-rueckzug-fehler"]')))
    && await notizen.locator('[data-notiz][data-zurueckgezogen="1"]').count() === 0)
await rueckzug.locator('input[name="buch-rueckzug-grund"]').fill('Nennt eine Familie beim Namen')
await rueckzug.locator('[data-kita="buch-rueckzug-senden"]').click()
await seite.waitForSelector('[data-notiz][data-zurueckgezogen="1"]', { timeout: 10000 }).catch(() => {})
t = await textVon(notizen.locator('[data-notiz]').nth(1))
check('Mit Grund: Die Zeile bleibt stehen — „Zurückgezogen von … — der Text ist gelöscht" —, der Text steht nirgends mehr',
  /Zurückgezogen von Buch Browser Leitung am \d{2}\.\d{2}\. um \d{2}:\d{2} — der Text ist gelöscht\./.test(t) && !(await textVon(buch)).includes('Gesundheitsamt')
    && await notizen.locator('[data-notiz]').nth(1).locator('[data-kita="buch-notiz-zurueckziehen"]').count() === 0, t)
await bild(seite, '5-gruppenbuch-notizen')

// ══ 5. Wenn das Laden dauert oder scheitert ════════════════════════════════
console.log('\n=== 5. Wenn das Laden dauert oder scheitert ===')
const adresse = url => url.pathname === '/api/kita/gruppenbuch' && url.searchParams.has('unitId')
// (1) Die Antwort kommt absichtlich spät.
await lt.ctx.route(adresse, async route => {
  if (route.request().method() === 'GET') await new Promise(f => setTimeout(f, 2000))
  await route.continue().catch(() => {})
})
await seite.locator('input[name="buch-tag"]').fill(W1)
await seite.waitForSelector('[data-kita="buch-laedt"]', { timeout: 1500 }).catch(() => {})
const beimLaden = { laedt: await anzahl('buch-laedt'), kinder: await seite.locator('[data-buch-kind]').count(), notizen: await seite.locator('[data-notiz]').count(), datum: await textVon(buch.locator('[data-kita="buch-datum"]')) }
check('Solange der neue Tag lädt, steht der alte NICHT unter dem neuen Datum — keine Kinder, keine Notizen, nur „wird aufgeschlagen"',
  beimLaden.laedt === 1 && beimLaden.kinder === 0 && beimLaden.notizen === 0 && beimLaden.datum === lang(W1), JSON.stringify(beimLaden))
await tagGeladen(seite, W1)
check('GEGENPROBE: Ist er geladen, stehen seine Kinder da', await anzahl('buch-laedt') === 0 && await seite.locator('[data-buch-kind]').count() === 7)
await lt.ctx.unroute(adresse)

// (2) Zwei Tage schnell nacheinander — und die ERSTE Antwort kommt zuletzt.
let erste = true
await lt.ctx.route(adresse, async route => {
  const verspaeten = erste && route.request().method() === 'GET'
  erste = false
  if (verspaeten) await new Promise(f => setTimeout(f, 1500))
  await route.continue().catch(() => {})
})
await seite.locator('input[name="buch-tag"]').fill(W3)
await seite.locator('input[name="buch-tag"]').fill(W2)
await tagGeladen(seite, W2)
await seite.waitForTimeout(2500)   // länger als die verspätete erste Antwort
check('Schnell zwei Tage nacheinander gewählt, die erste Antwort kommt zuletzt: Es bleibt beim ZULETZT gewählten Tag',
  await buch.getAttribute('data-buch-tag') === W2 && await seite.locator('input[name="buch-tag"]').inputValue() === W2
    && await zahlen(seite) === '3 | 1 | 1' && await anzahl('buch-laedt') === 0 && await seite.locator('[data-notiz]').count() === 2,
  `geladen: ${await buch.getAttribute('data-buch-tag')}, Zahlen ${await zahlen(seite)}`)
await lt.ctx.unroute(adresse)

// (3) Das Laden scheitert — so, wie der Dienst im Browser ohne Netz antwortet.
await lt.ctx.route(adresse, route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'offline' }) }))
await seite.locator('input[name="buch-tag"]').fill(W1)
await seite.waitForSelector('[data-kita="gruppenbuch-fehler"]', { timeout: 10000 }).catch(() => {})
t = await textVon(buch)
check('Scheitert das Laden, stehen NICHT die Kinder des Tages von vorher unter dem neuen Datum — sondern der Grund, als Satz und nicht als „offline"',
  await anzahl('gruppenbuch-fehler') === 1 && await seite.locator('[data-buch-kind]').count() === 0 && await seite.locator('[data-notiz]').count() === 0
    && /Keine Verbindung — bitte gleich noch einmal versuchen\./.test(t) && !/offline/i.test(t) && await anzahl('gruppenbuch-nochmal') === 1, t.slice(-120))
check('Das Datum und die Knöpfe zum Blättern bleiben stehen — man kommt von der Fehlermeldung wieder weg',
  await textVon(buch.locator('[data-kita="buch-datum"]')) === lang(W1) && await anzahl('buch-zurueck') === 1 && await anzahl('buch-heute') === 1)
schlecht = await unlesbar(seite, '[data-kita="gruppenbuch"]')
check('Der Knopf für den zweiten Versuch ist lesbar', schlecht.length === 0, schlecht.join(', '))
await bild(seite, '6-gruppenbuch-gescheitert')
await lt.ctx.unroute(adresse)
await buch.locator('[data-kita="gruppenbuch-nochmal"]').click()
await tagGeladen(seite, W1)
check('„Noch einmal versuchen", jetzt mit Netz: Der gewählte Tag steht da',
  await anzahl('gruppenbuch-fehler') === 0 && await buch.getAttribute('data-buch-tag') === W1 && await seite.locator('[data-buch-kind]').count() === 7)

// (4) Ein Datum außerhalb dessen, was das Buch öffnet.
const jahr = Number(heute.slice(0, 4))
await seite.locator('input[name="buch-tag"]').fill(`${jahr - 9}-06-15`)
await seite.waitForTimeout(800)
check('Ein Datum vor der Grenze nimmt das Feld nicht an: Es bleibt beim aufgeschlagenen Tag, ohne Fehlermeldung',
  await buch.getAttribute('data-buch-tag') === W1 && await seite.locator('input[name="buch-tag"]').inputValue() === W1 && await anzahl('gruppenbuch-fehler') === 0)
await seite.locator('input[name="buch-tag"]').fill(tagPlus(heute, 3))
await seite.waitForTimeout(800)
check('… ein Datum in der Zukunft auch nicht', await buch.getAttribute('data-buch-tag') === W1 && await anzahl('gruppenbuch-fehler') === 0)

// (5) Die andere Gruppe.
await seite.locator('select[name="buch-gruppe"]').selectOption(G2)
await tagGeladen(seite, heute, G2)
check('Eine andere Gruppe beginnt wieder bei HEUTE — nicht an dem Tag, an dem die vorige aufgeschlagen war',
  await buch.getAttribute('data-buch-gruppe') === G2 && await buch.getAttribute('data-buch-tag') === heute
    && await textVon(buch.locator('[data-kita="buch-gruppe"]')) === 'Gruppenbuch · Igelgruppe' && Object.keys(await zeilen(seite)).join() === 'Ida')
await seite.locator('select[name="buch-gruppe"]').selectOption(G1)
await tagGeladen(seite, heute, G1)

// ══ 6. Das Monatsblatt ═════════════════════════════════════════════════════
console.log('\n=== 6. Das Monatsblatt ===')
await zumTag(seite, W2)
const BLATTMONAT = W2.slice(0, 7)
const verweis = buch.locator('[data-kita="buch-monatsblatt"]')
check('Neben dem Datum führt „Monatsblatt" zum Blatt des aufgeschlagenen Monats — in einem eigenen Fenster',
  await verweis.getAttribute('href') === `/gruppenbuch/${G1}/${BLATTMONAT}` && await verweis.getAttribute('target') === '_blank')
// Der Monat des AUFGESCHLAGENEN Tages, nicht der laufende: Am Letzten des Vormonats führt der Verweis zum Vormonat.
const letzterVormonat = tagPlus(`${heute.slice(0, 7)}-01`, -1)
await zumTag(seite, letzterVormonat)
const hrefVormonat = await verweis.getAttribute('href')
await seite.locator('[data-kita="buch-heute"]').click()
await tagGeladen(seite, heute)
check('… am Letzten des Vormonats zum Vormonat, heute zum laufenden Monat',
  hrefVormonat === `/gruppenbuch/${G1}/${letzterVormonat.slice(0, 7)}` && await verweis.getAttribute('href') === `/gruppenbuch/${G1}/${heute.slice(0, 7)}`,
  `${hrefVormonat} · ${await verweis.getAttribute('href')}`)
await zumTag(seite, W2)
const blatt = await lt.ctx.newPage()
await blatt.goto(`${BASIS}/gruppenbuch/${G1}/${BLATTMONAT}`, { waitUntil: 'domcontentloaded' })
await blatt.waitForSelector('[data-buchblatt="tabelle"]', { timeout: 30000 }).catch(() => {})
check('Das Blatt steht für sich: ohne Menü der Anwendung, mit Träger, Haus, Gruppe und Monat im Kopf',
  await blatt.locator('nav, aside').count() === 0
    && await textVon(blatt.locator('[data-buchblatt="titel"]')) === `Gruppenbuch Bärengruppe — ${MONATE[Number(BLATTMONAT.slice(5)) - 1]} ${BLATTMONAT.slice(0, 4)}`
    && (await textVon(blatt.locator('[data-buchblatt="blatt"]'))).includes('Browserhaus Gruppenbuch'), await textVon(blatt.locator('[data-buchblatt="titel"]')))
const zelle = async (kindId, tag) => {
  const td = blatt.locator(`[data-buchblatt="tabelle"] tr[data-kind="${kindId}"] td[data-tag="${tag}"]`)
  return (await td.count()) ? `${await td.getAttribute('data-stand')}/${(await td.innerText()).trim()}` : '(keine Zelle)'
}
const zeichen = []
for (const k of [anton, berta, cem, dora, emil, frieda, maxi]) zeichen.push(await zelle(k, W2))
check('Am W2 steht je Kind das Zeichen seines Standes: x · x · ? · a · x · leer · –',
  zeichen.join(' · ') === 'anwesend/x · anwesend/x · gemeldet/? · abgemeldet/a · anwesend/x · frei/ · fehlt/–', zeichen.join(' · '))
check('GEGENPROBE: Die Igelgruppe steht nicht auf dem Blatt der Bären', await zelle(ida, W2) === '(keine Zelle)')
check('GEGENPROBE: Am W3 war niemand da — Anton hat dort einen Strich',
  !W3.startsWith(BLATTMONAT) || await zelle(anton, W3) === 'fehlt/–', await zelle(anton, W3))
const summe = async kindId => blatt.locator(`tr[data-kind="${kindId}"]`).evaluate(tr => ['anwesend', 'abgemeldet', 'fehlt'].map(f => tr.querySelector(`[data-feld="${f}"]`).innerText.trim()).join(' | '))
const erwarteteSumme = async kindId => {
  // Aus den Zellen der Zeile selbst nachgezählt: Die Summe muss sein, was in der Zeile steht.
  const s = await blatt.locator(`tr[data-kind="${kindId}"] td[data-tag]`).evaluateAll(l => l.map(td => td.getAttribute('data-stand')))
  return [s.filter(x => ['da', 'anwesend', 'ohne_gehzeit'].includes(x)).length, s.filter(x => x === 'abgemeldet').length, s.filter(x => x === 'fehlt').length].join(' | ')
}
check('Rechts steht je Kind, was in seiner Zeile steht: Tage da, abgemeldet, nicht da',
  await summe(anton) === await erwarteteSumme(anton) && await summe(dora) === await erwarteteSumme(dora) && await summe(maxi) === await erwarteteSumme(maxi)
    && (await summe(dora)).split(' | ')[1] === '1', `Anton ${await summe(anton)} · Dora ${await summe(dora)} · ${LANG} ${await summe(maxi)}`)
check('Unten steht je Tag, wie viele da waren: am W2 drei',
  (await blatt.locator(`[data-buchblatt="summe"] td[data-tag="${W2}"]`).innerText()).trim() === '3')
const fuss = await blatt.locator('[data-buchblatt="tabelle"]').evaluate(el => {
  const tage = Array.from(el.querySelectorAll('thead th[data-tag]')).map(th => th.getAttribute('data-tag'))
  return tage.map(tag => ({
    tag,
    gezaehlt: Array.from(el.querySelectorAll(`tbody td[data-tag="${tag}"]`)).filter(td => ['da', 'anwesend', 'ohne_gehzeit'].includes(td.getAttribute('data-stand'))).length,
    steht: el.querySelector(`tfoot td[data-tag="${tag}"]`).innerText.trim(),
  }))
})
check('… in JEDER Spalte, was in ihr steht — und wo niemand da war, bleibt das Feld leer statt „0"',
  fuss.length > 0 && fuss.every(f => f.steht === (f.gezaehlt > 0 ? String(f.gezaehlt) : '')) && fuss.some(f => f.gezaehlt === 0),
  fuss.filter(f => f.steht !== (f.gezaehlt > 0 ? String(f.gezaehlt) : '')).map(f => `${f.tag}: „${f.steht}" statt ${f.gezaehlt}`).join(' · '))
const wochenende = await blatt.locator('[data-buchblatt="tabelle"] thead th[data-tag]').evaluateAll(l => l.map(th => [th.getAttribute('data-tag'), th.getAttribute('data-zu')]))
check('Samstage und Sonntage sind grau unterlegt — Werktage nicht',
  wochenende.length > 0 && wochenende.every(([tag, zu]) => (wochentag(tag) > 5 ? zu === '1' : true)) && wochenende.find(([tag]) => tag === W2)[1] === '0',
  wochenende.filter(([, zu]) => zu === '1').map(([tag]) => tag.slice(8)).join(' '))
t = await textVon(blatt.locator('[data-buchblatt="legende"]'))
check('Unter der Tabelle steht, was die Zeichen heißen — jedes, das vorkommt',
  /x anwesend/.test(t) && /x\* anwesend, die Gehzeit ist nicht eingetragen/.test(t) && /a abgemeldet/.test(t) && /– nicht da und nicht abgemeldet/.test(t)
    && /\? von den Eltern gemeldet, von der Gruppe nie bestätigt/.test(t) && /leer kein Betreuungstag/.test(t), t.slice(0, 160))
check('… und wann es erstellt ist — das Blatt steht nicht fest',
  /Erstellt am \d{2}\.\d{2}\.\d{4}, \d{2}:\d{2} Uhr aus dem Gruppenbuch\./.test(await textVon(blatt.locator('[data-buchblatt="erstellt"]'))),
  await textVon(blatt.locator('[data-buchblatt="erstellt"]')))
t = await textVon(blatt.locator('[data-buchblatt="notizen"]'))
check('Die Notizen des Monats stehen am Bildschirm darunter — die zurückgezogene nicht',
  /Ausflug zum Spielplatz/.test(t) && /Buch Browser Leitung, nachgetragen/.test(t) && !/Gesundheitsamt/.test(t), t.slice(0, 160))
const spalten = await blatt.locator('[data-buchblatt="tabelle"] thead tr').evaluate(tr => {
  const th = Array.from(tr.children).map(x => Math.round(x.getBoundingClientRect().width))
  return { name: th[0], tage: th.slice(1, -3), summen: th.slice(-3) }
})
check('Die Spalten sind im Gleichgewicht: der Name schmal, die Tage alle gleich breit — auch in einem Monat mit wenigen Tagen',
  spalten.name <= 230 && spalten.name >= 180 && Math.max(...spalten.tage) - Math.min(...spalten.tage) <= 1 && Math.min(...spalten.tage) >= 18,
  `Name ${spalten.name}px · Tage ${Math.min(...spalten.tage)}–${Math.max(...spalten.tage)}px · Summen ${spalten.summen.join('/')}px`)
const langerName = await blatt.locator(`tr[data-kind="${maxi}"] td`).first().evaluate(td => ({ breit: Math.round(td.getBoundingClientRect().width), ragt: td.scrollWidth > td.clientWidth + 1 }))
check('Ein langer Name bricht in seiner Spalte um, statt sie zu sprengen', langerName.breit <= 230 && !langerName.ragt, JSON.stringify(langerName))
check('Die Seite des Blatts ist am Rechner nicht breiter als das Fenster', await ueberbreit(blatt) === 0, `+${await ueberbreit(blatt)}px`)
schlecht = await unlesbar(blatt)
check('Jeder Knopf und Verweis des Blatts ist lesbar', schlecht.length === 0, schlecht.join(', '))
await bild(blatt, '7-monatsblatt')

// Der Druck
await blatt.emulateMedia({ media: 'print' })
const imDruck = async () => ({
  knoepfe: await blatt.locator('[data-buchblatt="drucken"]').isVisible(),
  notizen: await blatt.locator('[data-buchblatt="notizen"]').isVisible(),
  tabelle: await blatt.locator('[data-buchblatt="tabelle"]').isVisible(),
})
let druck = await imDruck()
check('Im Druck: die Tabelle ja, die Knöpfe nicht — und die Notizen NICHT, solange es niemand anhakt',
  druck.tabelle && !druck.knoepfe && !druck.notizen, JSON.stringify(druck))
let pdf = await blatt.pdf({ preferCSSPageSize: true, printBackground: false })
let seiten = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length
check('Das Blatt passt im Querformat auf EINE Seite', seiten === 1, `${seiten} Seiten`)
const rahmen = pdf.toString('latin1').match(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/)
const [breite, hoehe] = rahmen ? [Number(rahmen[3]) - Number(rahmen[1]), Number(rahmen[4]) - Number(rahmen[2])] : [0, 0]
check('… und die Seite IST quer: breiter als hoch', breite > hoehe && hoehe > 0, `${breite} × ${hoehe}`)
await blatt.emulateMedia({ media: 'screen' })
await blatt.locator('input[name="notizen-drucken"]').check()
await blatt.emulateMedia({ media: 'print' })
druck = await imDruck()
check('GEGENPROBE: Mit dem Haken werden die Notizen mitgedruckt', druck.notizen && druck.tabelle && !druck.knoepfe, JSON.stringify(druck))
await blatt.emulateMedia({ media: 'screen' })

// Blättern
const davor = tagPlus(`${BLATTMONAT}-01`, -1).slice(0, 7)
await blatt.locator('[data-buchblatt="monat-zurueck"]').click()
await blatt.waitForSelector(`[data-buchblatt="seite"][data-monat="${davor}"]`, { timeout: 30000 }).catch(() => {})
check('„Zurück" führt zum Monat davor — mit eigenem Kopf',
  await blatt.locator('[data-buchblatt="seite"]').getAttribute('data-monat') === davor
    && (await textVon(blatt.locator('[data-buchblatt="titel"]'))).endsWith(`${MONATE[Number(davor.slice(5)) - 1]} ${davor.slice(0, 4)}`))
await blatt.goto(`${BASIS}/gruppenbuch/${G1}/${heute.slice(0, 7)}`, { waitUntil: 'domcontentloaded' })
await blatt.waitForSelector('[data-buchblatt="seite"]', { timeout: 30000 }).catch(() => {})
// Am Letzten eines Monats reicht das Blatt über den ganzen Monat — dann gibt es nichts dazu zu sagen.
const amLetzten = tagPlus(heute, 1).slice(0, 7) !== heute.slice(0, 7)
t = await textVon(blatt.locator('[data-buchblatt="zeitraum"]'))
check(`Im laufenden Monat geht es nicht weiter — ${amLetzten ? 'heute ist der Letzte: Das Blatt ist vollständig' : 'und das Blatt sagt, dass es nur bis heute reicht'}`,
  await blatt.locator('[data-buchblatt="monat-vor"]').count() === 0
    && (amLetzten ? !/läuft noch/.test(t) : t.includes(`Der Monat läuft noch: Das Blatt reicht bis zum ${kurz(heute)}.`)), t)
// Ein voller Monat mit 26 Kindern — das größte Blatt, das eine Gruppe braucht.
await blatt.goto(`${BASIS}/gruppenbuch/${G3}/${davor}`, { waitUntil: 'domcontentloaded' })
await blatt.waitForSelector('[data-buchblatt="tabelle"]', { timeout: 30000 }).catch(() => {})
const gross = {
  kinder: await blatt.locator('[data-buchblatt="tabelle"] tbody tr').count(),
  tage: await blatt.locator('[data-buchblatt="tabelle"] thead th[data-tag]').count(),
}
await blatt.emulateMedia({ media: 'print' })
pdf = await blatt.pdf({ preferCSSPageSize: true, printBackground: false })
seiten = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length
await bild(blatt, '7b-monatsblatt-voller-monat-26-kinder')
await blatt.emulateMedia({ media: 'screen' })
check('Ein voller Monat mit 26 Kindern passt im Querformat auf EINE Seite — samt Legende und dem Satz, wann es erstellt ist',
  gross.kinder === 26 && gross.tage >= 28 && seiten === 1, `${gross.kinder} Kinder × ${gross.tage} Tage: ${seiten} Seiten`)
const enge = await blatt.locator('[data-buchblatt="tabelle"]').evaluate(el => {
  const zellen = Array.from(el.querySelectorAll('tbody tr:first-child td[data-tag]'))
  return { schmalste: Math.min(...zellen.map(td => Math.round(td.getBoundingClientRect().width))), ragt: zellen.some(td => td.scrollWidth > td.clientWidth + 1) }
})
check('… und am Bildschirm ist jede Tagesspalte breit genug für ihr Zeichen', enge.schmalste >= 18 && !enge.ragt, JSON.stringify(enge))

await blatt.goto(`${BASIS}/gruppenbuch/${G1}/${jahr - 9}-06`, { waitUntil: 'domcontentloaded' })
await blatt.waitForFunction(() => /Aufbewahrungsfrist/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {})
t = await textVon(blatt.locator('[data-buchblatt="leer"]'))
check('Ein Monat jenseits der Aufbewahrungsfrist: kein Blatt, sondern der Grund',
  /nach Ablauf der Aufbewahrungsfrist nur noch die Zahlen gespeichert/.test(t) && await blatt.locator('[data-buchblatt="tabelle"]').count() === 0, t)
await blatt.close()

// ══ 7. Die Leitung am Telefon ══════════════════════════════════════════════
console.log('\n=== 7. Am Telefon ===')
const tel = await sitzung(MAIL.leitung, true)
await tel.seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
await tel.seite.waitForSelector('[data-kita-reiter="gruppenbuch"]', { timeout: 30000 }).catch(() => {})
await tel.seite.locator('[data-kita-reiter="gruppenbuch"]').click()
await tagGeladen(tel.seite, heute)
await zumTag(tel.seite, W2)
const telBuch = tel.seite.locator('[data-kita="gruppenbuch"]')
check('Am Telefon der Leitung passt das Buch auf den Bildschirm: nichts hängt aus dem Bild', await ueberbreit(tel.seite) === 0, `+${await ueberbreit(tel.seite)}px`)
check('… mit denselben Zahlen wie am Rechner', await zahlen(tel.seite) === '3 | 1 | 1', await zahlen(tel.seite))
const langeZeile = await zeile(tel.seite, maxi).evaluate(li => {
  const karte = li.closest('[data-kita="buch-kinder"]').getBoundingClientRect()
  const name = li.querySelector('p').getBoundingClientRect()
  const schild = li.querySelector('[data-kita="buch-stand"]').getBoundingClientRect()
  return {
    drin: name.left >= karte.left - 1 && schild.right <= karte.right + 1,
    getrennt: name.right <= schild.left + 1,
    schildZeilen: new Set(Array.from(li.querySelector('[data-kita="buch-stand"]').getClientRects()).map(r => Math.round(r.top))).size,
  }
})
check('Ein langer Name bricht um, statt das Schild aus der Zeile zu schieben — und das Schild bleibt in EINER Zeile',
  langeZeile.drin && langeZeile.getrennt && langeZeile.schildZeilen === 1, JSON.stringify(langeZeile))
const zeiten = await telBuch.locator('[data-aufenthalt] span.tabular-nums').evaluateAll(l => l.map(e => ({
  text: e.innerText.trim(), zeilen: new Set(Array.from(e.getClientRects()).map(r => Math.round(r.top))).size,
})))
check('Jede Zeitspanne steht in EINER Zeile („08:00–12:00")', zeiten.length >= 5 && zeiten.every(z => z.zeilen === 1) && zeiten.some(z => z.text === '08:00–12:00'),
  zeiten.map(z => `${z.text} (${z.zeilen})`).join(' · '))
await zeile(tel.seite, maxi).locator('[data-kita="buch-nachtragen"]').click()
const telFormular = await zeile(tel.seite, maxi).locator('[data-kita="buch-nachtrag"]').evaluate(el => {
  const r = el.getBoundingClientRect()
  const felder = Array.from(el.querySelectorAll('input')).map(i => i.getBoundingClientRect())
  return { drin: felder.every(f => f.left >= r.left && f.right <= r.right + 1 && f.width >= 100), hoch: felder.every(f => f.height >= 40) }
})
check('Das Formular zum Nachtragen passt in die Zeile: Jedes Feld ist ganz zu sehen und groß genug für einen Finger',
  telFormular.drin && telFormular.hoch && await ueberbreit(tel.seite) === 0, JSON.stringify(telFormular))
schlecht = await unlesbar(tel.seite, '[data-kita="gruppenbuch"]')
check('Auch am Telefon ist jeder Knopf und Verweis lesbar', schlecht.length === 0, schlecht.join(', '))
await bild(tel.seite, '8-gruppenbuch-telefon-leitung')
// Der Monat DAVOR: Er ist an jedem Tag ein voller Monat — und damit sicher breiter als ein Telefon.
await tel.seite.goto(`${BASIS}/gruppenbuch/${G1}/${davor}`, { waitUntil: 'domcontentloaded' })
await tel.seite.waitForSelector('[data-buchblatt="tabelle"]', { timeout: 30000 }).catch(() => {})
const telBlatt = await tel.seite.locator('[data-buchblatt="tabelle"]').evaluate(el => {
  const kopf = Array.from(el.querySelectorAll('thead th')).map(th => Math.round(th.getBoundingClientRect().width))
  return {
    tabelle: el.scrollWidth, rahmen: el.parentElement.clientWidth, schiebt: getComputedStyle(el.parentElement).overflowX,
    name: kopf[0], tag: Math.min(...kopf.slice(1, -3)), tage: kopf.length - 4,
  }
}).catch(() => ({ tabelle: -1, rahmen: 0, schiebt: '(keine Tabelle)', name: 0, tag: 0, tage: 0 }))
check('Das Monatsblatt am Telefon: Ein voller Monat lässt sich in SEINEM Rahmen schieben — die Seite selbst wird nicht breiter als der Bildschirm',
  telBlatt.tage >= 28 && telBlatt.tabelle > telBlatt.rahmen && telBlatt.schiebt === 'auto' && await ueberbreit(tel.seite) === 0,
  `${telBlatt.tage} Tage · Tabelle ${telBlatt.tabelle}px in ${telBlatt.rahmen}px (${telBlatt.schiebt}) · Seite +${await ueberbreit(tel.seite)}px`)
check('… die Namensspalte nimmt dort weniger als die Hälfte des Bildschirms, und jeder Tag bleibt breit genug für sein Zeichen',
  telBlatt.name <= telBlatt.rahmen / 2 && telBlatt.name >= 110 && telBlatt.tag >= 22, `Name ${telBlatt.name}px von ${telBlatt.rahmen}px · Tag ${telBlatt.tag}px`)
await bild(tel.seite, '8b-monatsblatt-telefon')
await tel.ctx.close()

// ══ 8. Die Fachkraft ═══════════════════════════════════════════════════════
console.log('\n=== 8. Die Fachkraft am Telefon ===')
const fk = await sitzung(MAIL.f1, true)
let fachAnfragen = 0
fk.seite.on('request', a => { if (new URL(a.url()).pathname === '/api/kita/gruppenbuch') fachAnfragen++ })
await fk.seite.goto(`${BASIS}/employee/gruppe`, { waitUntil: 'domcontentloaded' })
await fk.seite.waitForSelector('[data-kita="liste"]', { timeout: 30000 }).catch(() => {})
await fk.seite.waitForSelector('[data-kita="buch-aufschlagen"]', { timeout: 10000 }).catch(() => {})
check('Unter der Tagesliste steht das Gruppenbuch — zugeklappt, und solange niemand es aufschlägt, wird nichts geladen',
  await fk.seite.locator('[data-kita="buch-aufschlagen"]').count() === 1 && await fk.seite.locator('[data-kita="gruppenbuch"]').count() === 0 && fachAnfragen === 0,
  `${fachAnfragen} Anfragen`)
await bild(fk.seite, '9-fachkraft-gruppe-mit-buch-zugeklappt')
await fk.seite.locator('[data-kita="buch-aufschlagen"]').click()
await tagGeladen(fk.seite, heute)
const fkBuch = fk.seite.locator('[data-kita="gruppenbuch"]')
check('Aufgeschlagen: das Buch der Gruppe ihres Dienstes, für heute — ohne dass sie eine Gruppe wählen könnte',
  await fkBuch.getAttribute('data-buch-gruppe') === G1 && await textVon(fkBuch.locator('[data-kita="buch-gruppe"]')) === 'Gruppenbuch · Bärengruppe'
    && await fk.seite.locator('select[name="buch-gruppe"]').count() === 0)
check('Sie sieht, wie weit sie zurücklesen kann: vierzehn Tage',
  new RegExp(`Im Dienst lässt sich 14 Tage zurücklesen, bis zum ${kurz(tagPlus(heute, -14)).replace(/\./g, '\\.')}\\.`).test(await textVon(fkBuch.locator('[data-kita="buch-reichweite"]'))),
  await textVon(fkBuch.locator('[data-kita="buch-reichweite"]')))
check('Kein Monatsblatt, kein Berichtigen, kein Nachtragen für die Fachkraft',
  await fkBuch.locator('[data-kita="buch-monatsblatt"]').count() === 0 && await fkBuch.locator('[data-kita="buch-berichtigen"]').count() === 0
    && await fkBuch.locator('[data-kita="buch-nachtragen"]').count() === 0)
await fkBuch.locator('textarea[name="buch-notiz"]').fill('Elternabend am Donnerstag angekündigt.')
await fkBuch.locator('[data-kita="buch-notiz-speichern"]').click()
await fk.seite.waitForSelector('[data-notiz]', { timeout: 10000 }).catch(() => {})
t = await textVon(fkBuch.locator('[data-notiz]').first())
check('Sie schreibt eine Notiz zum heutigen Tag — mit ihrem Namen und der Uhrzeit, ohne „nachgetragen"',
  /Elternabend am Donnerstag angekündigt\./.test(t) && /Buch Browser Fachkraft, \d{2}:\d{2} Uhr/.test(t) && !/nachgetragen/.test(t), t)
await fkBuch.locator('[data-notiz]').first().locator('[data-kita="buch-notiz-zurueckziehen"]').click()
check('Die eigene frische Notiz lässt sich zurückziehen — ohne dass nach einem Grund gefragt wird',
  await fkBuch.locator('[data-kita="buch-rueckzug"]').count() === 1 && await fkBuch.locator('input[name="buch-rueckzug-grund"]').count() === 0)
await fkBuch.locator('[data-kita="buch-rueckzug-senden"]').click()
await fk.seite.waitForSelector('[data-notiz][data-zurueckgezogen="1"]', { timeout: 10000 }).catch(() => {})
check('… danach steht da, dass sie zurückgezogen ist, und der Text nirgends mehr',
  await fkBuch.locator('[data-notiz][data-zurueckgezogen="1"]').count() === 1 && !(await textVon(fkBuch)).includes('Elternabend'))
await zumTag(fk.seite, W2)
t = await textVon(fkBuch.locator('[data-kita="buch-notizen"]'))
check('An einem vergangenen Tag liest sie die Notiz der Leitung — schreiben kann sie dort nicht, und es steht da, warum',
  /Ausflug zum Spielplatz/.test(t) && await fkBuch.locator('textarea[name="buch-notiz"]').count() === 0
    && /Notizen schreibt die Gruppe für heute\. Für einen vergangenen Tag trägt die Leitung nach\./.test(await textVon(fkBuch.locator('[data-kita="buch-nicht-schreiben"]'))), t.slice(0, 140))
check('… und eine fremde Notiz zieht sie nicht zurück: Der Verweis fehlt', await fkBuch.locator('[data-kita="buch-notiz-zurueckziehen"]').count() === 0)
// An einem VERGANGENEN Tag nachgesehen: Für heute wird Nachtragen niemandem angeboten — dort sagt sein Fehlen nichts.
check('Auch an einem vergangenen Tag: kein Berichtigen, kein Klären, kein Nachtragen für die Fachkraft — und die Aufenthalte stehen trotzdem da',
  await fkBuch.locator('[data-kita="buch-berichtigen"]').count() === 0 && await fkBuch.locator('[data-kita="buch-klaeren"]').count() === 0
    && await fkBuch.locator('[data-kita="buch-nachtragen"]').count() === 0 && await fkBuch.locator('[data-aufenthalt]').count() >= 5)
t = await textVon(fkBuch.locator('[data-kita="buch-offen"]'))
check('Was offen ist, liest auch die Fachkraft — ohne den Verweis auf etwas, das sie nicht tun kann',
  t === 'Ein Kind ist von den Eltern gemeldet und von der Gruppe nie bestätigt — das zählt nicht als anwesend.' && await fkBuch.locator('[data-kita="buch-klaeren"]').count() === 0, t)
check('Am Telefon der Fachkraft hängt nichts aus dem Bild', await ueberbreit(fk.seite) === 0, `+${await ueberbreit(fk.seite)}px`)
schlecht = await unlesbar(fk.seite, '[data-kita="gruppenbuch"]')
check('… und jeder Knopf und Verweis ist lesbar', schlecht.length === 0, schlecht.join(', '))
await bild(fk.seite, '10-fachkraft-gruppenbuch-vergangener-tag')
// Bis zur Grenze zurück: Dort ist der Knopf aus.
await zumTag(fk.seite, tagPlus(heute, -14))
check('Vierzehn Tage zurück ist Schluss: „Zurück" ist aus, und ein Datum davor nimmt das Feld nicht an',
  await fkBuch.locator('[data-kita="buch-zurueck"]').isDisabled()
    && (await fk.seite.locator('input[name="buch-tag"]').fill(tagPlus(heute, -15)), await fk.seite.waitForTimeout(600), await fkBuch.getAttribute('data-buch-tag')) === tagPlus(heute, -14))
// Der Dienst endet, während das Buch offen ist. Nachgestellt mit der Antwort, die die Schnittstelle dann gibt —
// dass sie sie gibt, steht in `ah-kita-gruppenbuch`; auf das Dienstende warten muss niemand.
await fk.seite.locator('[data-kita="buch-heute"]').click()
await tagGeladen(fk.seite, heute)
const istZu = {
  status: 403, contentType: 'application/json',
  body: JSON.stringify({ error: 'Für heute ist kein Dienst für dich geplant. Das Gruppenbuch öffnet sich nur im Dienst.', grund: 'kein_dienst', notausgangMoeglich: false }),
}
const buchAdresse = url => url.pathname === '/api/kita/gruppenbuch'
await fk.ctx.route(buchAdresse, route => (route.request().method() === 'GET' ? route.fulfill(istZu) : route.continue()))
// Die Notiz geht noch durch — das Nachladen danach bekommt schon die Antwort „zu".
await fkBuch.locator('textarea[name="buch-notiz"]').fill('Fenster im Schlafraum klemmt.')
await fkBuch.locator('[data-kita="buch-notiz-speichern"]').click()
await fk.seite.waitForSelector('[data-kita="buch-zu"]', { timeout: 10000 }).catch(() => {})
check('Schließt sich das Buch, während es offen ist, steht nur noch da, dass es zu ist — kein Kind, keine Notiz',
  await fk.seite.locator('[data-kita="buch-zu"]').count() === 1 && await fk.seite.locator('[data-buch-kind]').count() === 0
    && await fk.seite.locator('[data-notiz]').count() === 0)
await fk.ctx.unroute(buchAdresse)
await fk.ctx.route(buchAdresse, async route => {
  if (route.request().method() !== 'GET') { await route.continue(); return }
  await new Promise(f => setTimeout(f, 1500))
  await route.fulfill(istZu).catch(() => {})
})
await fk.seite.locator('[data-kita="buch-zu"] button').click()
await fk.seite.waitForSelector('[data-kita="buch-laedt"]', { timeout: 1200 }).catch(() => {})
const beimPruefen = { laedt: await fk.seite.locator('[data-kita="buch-laedt"]').count(), kinder: await fk.seite.locator('[data-buch-kind]').count(), notizen: await fk.seite.locator('[data-notiz]').count() }
check('„Erneut prüfen": Solange die Antwort aussteht, steht der Tag von vorhin NICHT wieder da — er ist mit dem Schließen gegangen',
  beimPruefen.laedt === 1 && beimPruefen.kinder === 0 && beimPruefen.notizen === 0, JSON.stringify(beimPruefen))
await fk.seite.waitForSelector('[data-kita="buch-zu"]', { timeout: 10000 }).catch(() => {})
await fk.ctx.unroute(buchAdresse)
await fk.seite.locator('[data-kita="buch-zu"] button').click()
await tagGeladen(fk.seite, heute)
check('GEGENPROBE: Mit der wirklichen Antwort — sie ist ja im Dienst — geht das Buch wieder auf, mit der Notiz von eben',
  await fk.seite.locator('[data-buch-kind]').count() === 7 && (await textVon(fkBuch.locator('[data-kita="buch-notizen"]'))).includes('Fenster im Schlafraum klemmt.'))

await fk.seite.goto(`${BASIS}/gruppenbuch/${G1}/${BLATTMONAT}`, { waitUntil: 'domcontentloaded' })
await fk.seite.waitForFunction(() => !/Wird geladen/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {})
check('Die Adresse des Monatsblatts zeigt der Fachkraft kein Blatt',
  await fk.seite.locator('[data-buchblatt="tabelle"]').count() === 0 && !(await textVon(fk.seite.locator('body'))).includes('Fischer'),
  (await textVon(fk.seite.locator('[data-buchblatt="leer"]'))).slice(0, 80))
await fk.ctx.close()

// ══ 9. Die Träger-Ebene: mehrere Häuser ════════════════════════════════════
console.log('\n=== 9. Die Träger-Ebene wählt zuerst das Haus ===')
const tr = await sitzung('gf@kita-regenbogen.de')
await tr.seite.goto(`${BASIS}/company/kita`, { waitUntil: 'domcontentloaded' })
await tr.seite.waitForSelector('[data-kita-reiter="gruppenbuch"]', { timeout: 30000 }).catch(() => {})
await tr.seite.locator('[data-kita-reiter="gruppenbuch"]').click()
await tr.seite.waitForSelector('select[name="buch-haus"]', { timeout: 20000 }).catch(() => {})
const haeuser = await tr.seite.locator('select[name="buch-haus"] option').evaluateAll(l => l.map(o => o.value))
check('Mit mehreren Häusern steht über der Gruppe die Wahl des Hauses — das eigene Haus dieser Prüfung ist dabei',
  haeuser.length >= 2 && haeuser.includes(H1), `${haeuser.length} Häuser`)
await tr.seite.locator('select[name="buch-haus"]').selectOption(H1)
await tagGeladen(tr.seite, heute, G1)
check('Nach der Wahl des Hauses stehen DESSEN Gruppen zur Wahl, und das Buch der ersten ist für heute aufgeschlagen',
  await tr.seite.locator('select[name="buch-gruppe"] option').evaluateAll(l => l.map(o => o.innerText).join(' | ')) === 'Bärengruppe | Igelgruppe | Großgruppe'
    && await tr.seite.locator('[data-kita="gruppenbuch"]').getAttribute('data-buch-gruppe') === G1
    && await tr.seite.locator('[data-kita="gruppenbuch"]').getAttribute('data-buch-tag') === heute)
await tr.ctx.close()

const kollegin = await sitzung(MAIL.f2, true)
await kollegin.seite.goto(`${BASIS}/employee/gruppe`, { waitUntil: 'domcontentloaded' })
await kollegin.seite.waitForSelector('[data-kita="buch-aufschlagen"]', { timeout: 30000 }).catch(() => {})
await kollegin.seite.locator('[data-kita="buch-aufschlagen"]').click()
await kollegin.seite.waitForSelector('[data-kita="buch-zu"]', { timeout: 20000 }).catch(() => {})
t = await textVon(kollegin.seite.locator('[data-kita="buch-zu"]'))
check('Die Kollegin ohne Dienst schlägt es auf — und es ist ZU, mit dem Grund, ohne ein Kind',
  /^Das Gruppenbuch ist geschlossen Für heute ist kein Dienst für dich geplant\. Das Gruppenbuch öffnet sich nur im Dienst\./.test(t)
    && await kollegin.seite.locator('[data-buch-kind]').count() === 0 && !(await textVon(kollegin.seite.locator('body'))).includes('Fischer'), t)
check('… der Satz spricht vom Gruppenbuch — das Wort „Gruppenliste" steht in dieser Karte nicht', !/Gruppenliste/.test(t), t)
await bild(kollegin.seite, '11-fachkraft-gruppenbuch-zu')
await kollegin.ctx.close()
await lt.ctx.close()

check('In keinem Fenster dieser Prüfung ist das Programm der Seite mit einer Ausnahme abgebrochen',
  ausnahmen.length === 0, ausnahmen.slice(0, 3).join(' · '))

// ══ Endzustand ═════════════════════════════════════════════════════════════
await browser.close()
await endzustand()
check('Endzustand: Edition aus, kein Haus, keine Gruppe, kein Kind, keine Notiz, kein Konto dieser Prüfung',
  !(await prisma.customer.findUnique({ where: { id: A } })).kitaEdition
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.planningUnit.count({ where: { id: { in: [G1, G2] } } }) === 0
    && await prisma.kind.count({ where: { locationId: H1 } }) === 0 && await prisma.kitaGruppenbuchnotiz.count({ where: { locationId: H1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fail ? 1 : 0)
