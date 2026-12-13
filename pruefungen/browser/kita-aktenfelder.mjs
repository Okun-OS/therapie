// Nachweis (Browser) §328: die freien Felder des Trägers in der Kinderakte.
//
//     node pruefungen/browser/kita-aktenfelder.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `aj-kita-aktenfelder` NICHT ZEIGEN KANN
// Dass niemand ein Feld anlegt, der es nicht darf, und dass eine besondere
// Angabe ohne Grundlage nicht gespeichert wird, ist dort bewiesen. Hier geht
// es darum, ob der Träger die beiden Fragen zu einem Feld VERSTEHT, bevor er
// speichert — wer es sieht, und ob es eine besondere Angabe ist —; ob die
// Rückfrage zwei Wege anbietet und nicht nur einen; ob die Leitung in der
// Akte neben jedem Feld sieht, wer es außer ihr sieht, und ob das Feld für
// den Tag der Einwilligung dasteht, bevor der Server es verlangt; ob eine
// halb ausgefüllte Angabe das Speichern eines anderen Abschnitts übersteht;
// ob die Fachkraft am Telefon am Knopf erkennt, dass dahinter mehr liegt als
// Telefonnummern — und nur sieht, was für die Gruppe freigegeben ist.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus mit einer Gruppe, eigenen Kindern
// und Konten; die Felder dieser Prüfung werden an ihren Namen erkannt und vor
// und nach dem Lauf entfernt), nichts Gedeckeltes zählen, jede Fähigkeit mit
// Gegenprobe.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'feld-browser-haus'
const G1 = 'feld-browser-gruppe'
const F1 = 'feld-browser-kraft'
const SCHICHT = 'feld-browser-schicht'
const MAIL = { leitung: 'feld-browser-leitung@pruefung.test', f1: 'feld-browser-f1@pruefung.test' }
/** Die Felder dieser Prüfung — an diesen Namen erkennt sie sie wieder. */
const NAMEN = ['Schwimmerlaubnis', 'Schwimmerlaubnis im Freibad', 'Allergien', 'Masernschutz nachgewiesen', 'Abholung', 'Krankenkasse', 'Hausschuhe im Fach',
  'Impfwoche', 'Impfwoche im Haus', 'Sportbeutel im Fach', 'Sportbeutel am Haken']
/** Felder, die nur die Liste füllen (für die Grenze von fünfundzwanzig) — an diesem Anfang erkannt. */
const PLATZHALTER = 'Platzhalter (Browser)'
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
  const felder = (await prisma.kitaAktenfeld.findMany({
    where: { customerId: A, OR: [{ name: { in: NAMEN } }, { name: { startsWith: PLATZHALTER } }] }, select: { id: true },
  })).map(f => f.id)
  await prisma.kindAktenwert.deleteMany({ where: { feldId: { in: felder } } })
  await prisma.kitaAktenfeld.deleteMany({ where: { id: { in: felder } } })
  const ids = (await prisma.kind.findMany({ where: { locationId: H1 }, select: { id: true } })).map(k => k.id)
  for (const m of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kindAktenwert', 'kitaZugriff', 'kindMeldung']) {
    await prisma[m].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: G1 } })
  await prisma.timeLog.deleteMany({ where: { employeeId: F1 } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: F1 } })
  await prisma.shift.deleteMany({ where: { id: SCHICHT } })
  await prisma.planningUnit.deleteMany({ where: { id: G1 } })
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
await wegraeumen()

// ── Einrichten ─────────────────────────────────────────────────────────────
const hash = await bcrypt.hash('Test1234!', 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Aktenfelder', address: 'Prüfweg 14', city: 'Berlin', state: 'BE', adminId: 'feld-browser' } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Bärengruppe', type: 'gruppe', sortOrder: 1 } })
await prisma.employee.create({ data: { id: F1, name: 'Feld Browser Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A } })
await prisma.user.create({ data: { email: MAIL.leitung, name: 'Feld Browser Leitung', role: 'admin', passwordHash: hash, customerId: A, locationId: H1 } })
await prisma.user.create({ data: { email: MAIL.f1, name: 'Feld Browser Fachkraft', role: 'employee', passwordHash: hash, customerId: A, locationId: H1, employeeId: F1 } })
await prisma.shift.create({ data: { id: SCHICHT, locationId: H1, name: 'Feldbrowser', type: 'frueh', startTime: '07:00', endTime: '15:00', color: '#0f766e', bgColor: '#ccfbf1', minStaff: 0 } })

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
const kurz = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`
const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => { const x = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}` }

const AB = tagPlus(heute, -200)
const kind = async (vorname, nachname, bis = null) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname, betreuungVon: AB, betreuungBis: bis } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId: G1, von: AB } })
  return k.id
}
const anton = await kind('Anton', 'Feldmann'), berta = await kind('Berta', 'Feldmann')
const maxi = await kind(LANG, 'von Hohenzollern-Sigmaringen')
const gerd = await kind('Gerd', 'Gegangen', tagPlus(heute, -1))
// Der LETZTE Tag der Betreuung ist heute: Dieses Kind wird heute noch betreut.
const heidi = await kind('Heidi', 'Heute', heute)
await sende(traeger, `/api/kita/kinder/${anton}/kontakte`, 'POST', { name: 'Aylin Feldbrowsermutter', verhaeltnis: 'Mutter', telefon: '030 5550211', sorgeberechtigt: true })
const j = min(jetzt)
await prisma.scheduleEntry.create({ data: { employeeId: F1, shiftId: SCHICHT, date: heute, locationId: H1, gruppe: G1, startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120) } })
await prisma.timeLog.create({ data: { employeeId: F1, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })
const VORHER = await prisma.kitaAktenfeld.count({ where: { customerId: A } })
console.log(`Ausgangszustand: Edition an, ein eigenes Haus mit einer Gruppe und fünf Kindern, ${VORHER} Felder beim Träger — heute ist der ${kurz(heute)}\n`)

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
  /*
   * Fehlt ein Knopf oder ein Eingabefeld, wartet das Werkzeug sonst dreißig Sekunden darauf — und wirft dann.
   * Zwei Gegenproben (das Formular ohne die Frage nach der Grundlage, ohne das Feld für die Vorschrift) endeten
   * so mit einem ABSTURZ der Prüfung statt mit einem roten Check. Deshalb: kürzer warten, und jeder Handgriff an
   * der Seite trägt `.catch(() => {})` — was dann fehlt, sagt der Check danach.
   */
  ctx.setDefaultTimeout(12000)
  ctx.setDefaultNavigationTimeout(60000)   // das Laden einer Seite darf dauern — ein kalter Server übersetzt erst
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
/** Das Bild EINER Stelle der Seite (keines Dialogs) — ohne alles, was über der Seite schwebt. */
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
/** Das Bild des GANZEN Dialogs — siehe `kita-kinderakte.mjs`. */
const bildDialog = async (seite, name) => {
  if (!BILDER) return
  const dialog = seite.locator('[role="dialog"]')
  if (!(await dialog.count())) return
  const groesse = seite.viewportSize()
  const rolle = await dialog.evaluate(el => el.scrollTop)
  const hoehe = await dialog.evaluate(el => el.scrollHeight)
  await seite.setViewportSize({ width: groesse.width, height: Math.ceil(hoehe / 0.9) + 80 })
  await seite.waitForTimeout(300)
  await dialog.screenshot({ path: `${BILDER}/${name}.png` })
  await seite.setViewportSize(groesse)
  await dialog.evaluate((el, y) => { el.scrollTop = y }, rolle)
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
const zuDenEinstellungen = async (seite, bereich) => {
  await seite.goto(`${BASIS}/${bereich}/kita`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-kita-reiter="einstellungen"]', { timeout: 30000 }).catch(() => {})
  await seite.locator('[data-kita-reiter="einstellungen"]').click().catch(() => {})
  // Auf die GELADENE Liste warten, nicht auf die Karte: Die steht schon da, während sie lädt — die erste
  // Fassung prüfte in diesen Augenblick hinein und fand vier Mal „keine Felder".
  await seite.waitForSelector('[data-kita="felder-leer"], [data-kita="felderliste"], [data-kita="aktenfelder-fehler"]', { timeout: 30000 }).catch(() => {})
}
const zurAkte = async (seite, bereich, kindId) => {
  await seite.goto(`${BASIS}/${bereich}/kita`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-kita-reiter="kinder"]', { timeout: 30000 }).catch(() => {})
  await seite.locator('[data-kita-reiter="kinder"]').click().catch(() => {})
  await seite.waitForSelector(`[data-kind="${kindId}"]`, { timeout: 30000 }).catch(() => {})
  await seite.locator(`[data-kind="${kindId}"]`).click().catch(() => {})
  await seite.waitForSelector('[data-kita="akte"]', { timeout: 20000 }).catch(() => {})
}
const akteZu = async seite => {
  await seite.locator('[role="dialog"] button').first().click({ force: true }).catch(() => {})
  await seite.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 10000 }).catch(() => {})
}
/** Die Felder der Liste: Name | Beschreibung | wer es sieht | besonders. */
const felderliste = seite => seite.locator('[data-feld]').evaluateAll(l => l.map(li => [
  li.querySelector('[data-kita="feld-name"]')?.innerText.trim(),
  li.querySelector('[data-kita="feld-beschreibung"]')?.innerText.replace(/\s+/g, ' ').trim(),
  li.querySelector('[data-kita="feld-sichtbar"]')?.innerText.trim(),
  li.querySelector('[data-kita="feld-besonders"]')?.innerText.replace(/\s+/g, ' ').trim() ?? '',
].join(' | ')))
const feldZeile = (seite, name) => seite.locator('[data-feld]', { has: seite.locator('[data-kita="feld-name"]', { hasText: new RegExp(`^${name}$`) }) })
/** Warten, bis die Liste so viele Felder dieser Prüfung zeigt — nicht auf eine Zeit. */
const wartenAufFelder = (seite, anzahl) => seite.waitForFunction(
  n => document.querySelectorAll('[data-feld]').length === n, VORHER + anzahl, { timeout: 15000 }).catch(() => {})
let t, schlecht

// ══ 1. Die Fachkraft, bevor es Felder gibt ═════════════════════════════════
console.log('=== 1. Bevor der Träger ein Feld angelegt hat ===')
const fk = await sitzung(MAIL.f1, TELEFON)
await fk.seite.goto(`${BASIS}/employee/gruppe`, { waitUntil: 'domcontentloaded' })
await fk.seite.waitForSelector(`[data-kind="${anton}"]`, { timeout: 30000 }).catch(() => {})
await fk.seite.locator(`[data-kind="${anton}"] [data-kita="kindname"]`).click().catch(() => {})
await fk.seite.waitForSelector('[data-kita="kontakte"]', { timeout: 15000 }).catch(() => {})
check('Ohne Felder für die Gruppe steht am Knopf beim Kind, was dahinter liegt: Kontakte und Telefonnummern',
  await textVon(fk.seite.locator('[data-kita="kontakte"]')) === 'Kontakte und Telefonnummern zeigen', await textVon(fk.seite.locator('[data-kita="kontakte"]')))
const lt = await sitzung(MAIL.leitung)
await zuDenEinstellungen(lt.seite, 'admin')
check('Die Leitung eines Hauses liest unter „Einstellungen", dass es noch kein Feld gibt — und WER Felder anlegt',
  VORHER === 0
    ? await textVon(lt.seite.locator('[data-kita="felder-leer"]')) === 'Noch kein eigenes Feld angelegt. Die Felder legt die Träger-Ebene an.'
    : await lt.seite.locator('[data-feld]').count() === VORHER,
  (await textVon(lt.seite.locator('[data-kita="aktenfelder"]'))).slice(-90))
await zurAkte(lt.seite, 'admin', anton)
check('In der Akte gibt es den Abschnitt „Weitere Angaben" nicht, solange der Träger kein Feld führt',
  await lt.seite.locator('[data-kita="akte"]').count() === 1 && await lt.seite.locator('[data-kita="angaben"]').count() === (VORHER === 0 ? 0 : 1))
await akteZu(lt.seite)

// ══ 2. Der Träger legt Felder an ═══════════════════════════════════════════
console.log('\n=== 2. Der Träger legt Felder an ===')
const tr = await sitzung('gf@kita-regenbogen.de')
const seite = tr.seite
await zuDenEinstellungen(seite, 'company')
const karte = seite.locator('[data-kita="aktenfelder"]')
const karteDa = await karte.count() === 1
check('Unter „Einstellungen" steht die Karte „Eigene Felder in der Kinderakte"',
  karteDa && /Eigene Felder in der Kinderakte/.test(await textVon(karte)), (await textVon(karte)).slice(0, 80))
if (!karteDa) {
  await browser.close(); await endzustand(); await prisma.$disconnect()
  console.log(`\n${ok}/${ok + fail} Checks bestanden — abgebrochen: Ohne die Karte ist nichts zu messen.`)
  process.exit(1)
}
t = await textVon(karte)
check('Sie sagt, wofür die Felder da sind, dass sie für alle Häuser gelten — und dass die Einträge mit dem Ende der Betreuung gelöscht werden',
  /Schwimmerlaubnis, die Krankenkasse, ob Fotos erlaubt sind/.test(t) && /gelten für alle Häuser/.test(t) && /Mit dem Ende der Betreuung werden die Einträge gelöscht/.test(t), t.slice(0, 260))
check(VORHER === 0 ? 'Noch gibt es kein Feld — das steht da, und „Feld anlegen" wird angeboten' : 'Die vorhandenen Felder stehen da, und „Feld anlegen" wird angeboten',
  (VORHER === 0 ? await textVon(karte.locator('[data-kita="felder-leer"]')) === 'Noch kein eigenes Feld angelegt.' : await seite.locator('[data-feld]').count() === VORHER)
    && await karte.locator('[data-kita="feld-neu"]').count() === 1 && await karte.locator('[data-kita="feld-formular"]').count() === 0)

// Ein einfaches Feld.
await karte.locator('[data-kita="feld-neu"]').click().catch(() => {})
const formular = karte.locator('[data-kita="feld-formular"]')
t = await textVon(formular)
check('Das Formular stellt die beiden Fragen mit ihren Folgen: wer es sieht — und ob es eine besonders geschützte Angabe ist',
  /Wer sieht das Feld\?/.test(t) && /Nur die Leitung — in der Akte des Kindes/.test(t) && /Auch die Gruppe im Dienst — die Fachkraft sieht es beim Kind/.test(t)
    && /Besonders geschützte Angabe — Gesundheit \(Allergien, Impfungen, Diagnosen\), Religion oder Herkunft/.test(t)
    && /kann das Programm nicht beurteilen/.test(t), t.slice(0, 200))
check('Vorbelegt ist die vorsichtige Antwort: nur die Leitung, nicht besonders — und nach der Grundlage wird erst gefragt, wenn es eine besondere Angabe ist',
  await formular.locator('input[name="feld-sichtbar"][value="leitung"]').isChecked().catch(() => null) && (await formular.locator('input[name="feld-besonders"]').isChecked().catch(() => null)) === false
    && await formular.locator('input[name="feld-grundlage"]').count() === 0 && await formular.locator('textarea[name="feld-auswahl"]').count() === 0)
await formular.locator('input[name="feld-name"]').fill('Schwimmerlaubnis').catch(() => {})
await formular.locator('select[name="feld-art"]').selectOption('ja_nein').catch(() => {})
await formular.locator('input[name="feld-sichtbar"][value="gruppe"]').check().catch(() => {})
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await wartenAufFelder(seite, 1)
check('Angelegt: Das Feld steht in der Liste — mit seiner Art, dass noch nichts eingetragen ist und dass auch die Gruppe es sieht; das Formular ist zu',
  (await felderliste(seite)).slice(VORHER).join(' ‖ ') === 'Schwimmerlaubnis | Ja oder Nein — noch bei keinem Kind eingetragen | sieht auch die Gruppe im Dienst | '
    && await karte.locator('[data-kita="feld-formular"]').count() === 0, (await felderliste(seite)).join(' ‖ '))

// Die Rückfrage.
await karte.locator('[data-kita="feld-neu"]').click().catch(() => {})
await formular.locator('input[name="feld-name"]').fill('Allergien').catch(() => {})
await formular.locator('input[name="feld-sichtbar"][value="gruppe"]').check().catch(() => {})
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await seite.waitForSelector('[data-kita="feld-rueckfrage"]', { timeout: 10000 }).catch(() => {})
t = await textVon(formular.locator('[data-kita="feld-rueckfrage"]'))
check('Ein Feld, das nach Gesundheit klingt: Das Programm fragt nach — und bietet BEIDE Antworten an, nicht nur „trotzdem"',
  /„Allergien" klingt nach einer Angabe zur Gesundheit, zur Religion oder zur Herkunft/.test(t) && /Es ist eine — Grundlage angeben/.test(t)
    && /Es ist keine — so speichern/.test(t) && await seite.locator('[data-feld]').count() === VORHER + 1, t)
check('Solange die Rückfrage dasteht, gibt es „Feld anlegen" nicht — die Antwort sind die beiden Knöpfe darüber; „Abbrechen" bleibt',
  await formular.locator('[data-kita="feld-speichern"]').count() === 0 && await formular.locator('[data-kita="feld-abbrechen"]').count() === 1)
await bildVon(karte, '01-rueckfrage')
await formular.locator('[data-kita="feld-doch-besonders"]').click().catch(() => {})
check('„Es ist eine": Die Rückfrage ist weg, der Haken ist gesetzt, und jetzt wird nach der Grundlage gefragt — vorbelegt mit der Einwilligung',
  await formular.locator('[data-kita="feld-rueckfrage"]').count() === 0 && await formular.locator('input[name="feld-besonders"]').isChecked().catch(() => null)
    && await formular.locator('input[name="feld-grundlage"][value="einwilligung"]').isChecked().catch(() => null)
    && /zu jedem Eintrag gehört dann der Tag, an dem sie erteilt wurde; ohne ihn wird nichts gespeichert/.test(await textVon(formular)))
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await wartenAufFelder(seite, 2)
check('Angelegt als besondere Angabe: In der Liste steht, worauf sie beruht',
  (await felderliste(seite))[VORHER + 1] === 'Allergien | Text — noch bei keinem Kind eingetragen | sieht auch die Gruppe im Dienst | besonders geschützt — beruht auf der Einwilligung der Sorgeberechtigten',
  (await felderliste(seite))[VORHER + 1])

// Auf einem Gesetz beruhend — ohne Vorschrift geht es nicht.
await karte.locator('[data-kita="feld-neu"]').click().catch(() => {})
await formular.locator('input[name="feld-name"]').fill('Masernschutz nachgewiesen').catch(() => {})
await formular.locator('select[name="feld-art"]').selectOption('ja_nein').catch(() => {})
await formular.locator('input[name="feld-besonders"]').check().catch(() => {})
await formular.locator('input[name="feld-grundlage"][value="gesetz"]').check().catch(() => {})
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await seite.waitForSelector('[data-kita="feld-fehler"]', { timeout: 10000 }).catch(() => {})
t = await textVon(formular.locator('[data-kita="feld-fehler"]'))
check('Auf einem Gesetz beruhend, aber ohne Vorschrift: Das Formular bleibt offen und sagt, was fehlt — mit einem Beispiel',
  t === 'Welche Vorschrift verlangt die Angabe? Bitte nennen (z. B. „§ 20 Abs. 9 IfSG").' && await formular.locator('input[name="feld-name"]').inputValue().catch(() => null) === 'Masernschutz nachgewiesen'
    && await seite.locator('[data-feld]').count() === VORHER + 2, t)
await formular.locator('input[name="feld-vorschrift"]').fill('§ 20 Abs. 9 IfSG').catch(() => {})
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await wartenAufFelder(seite, 3)
check('Mit der Vorschrift wird es angelegt — sie steht in der Liste am Feld; nur die Leitung sieht es',
  (await felderliste(seite))[VORHER + 2] === 'Masernschutz nachgewiesen | Ja oder Nein — noch bei keinem Kind eingetragen | sieht nur die Leitung | besonders geschützt — beruht auf § 20 Abs. 9 IfSG',
  (await felderliste(seite))[VORHER + 2])

// Ein Auswahlfeld und ein Textfeld.
await karte.locator('[data-kita="feld-neu"]').click().catch(() => {})
await formular.locator('input[name="feld-name"]').fill('Abholung').catch(() => {})
await formular.locator('select[name="feld-art"]').selectOption('auswahl').catch(() => {})
check('Für ein Auswahlfeld erscheint das Feld für die Möglichkeiten — eine je Zeile', await formular.locator('textarea[name="feld-auswahl"]').count() === 1
  && /Möglichkeiten — eine je Zeile/.test(await textVon(formular)))
await formular.locator('textarea[name="feld-auswahl"]').fill('zu Fuß\nmit dem Bus\n\nmit dem Rad').catch(() => {})
await formular.locator('input[name="feld-sichtbar"][value="gruppe"]').check().catch(() => {})
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await wartenAufFelder(seite, 4)
check('Angelegt: Die Möglichkeiten stehen in der Liste, die leere Zeile ist weg',
  (await felderliste(seite))[VORHER + 3] === 'Abholung | Auswahl: zu Fuß · mit dem Bus · mit dem Rad — noch bei keinem Kind eingetragen | sieht auch die Gruppe im Dienst | ',
  (await felderliste(seite))[VORHER + 3])
await karte.locator('[data-kita="feld-neu"]').click().catch(() => {})
await formular.locator('input[name="feld-name"]').fill('Krankenkasse').catch(() => {})
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await wartenAufFelder(seite, 5)
check('„Krankenkasse" wird ohne Rückfrage angelegt', (await felderliste(seite))[VORHER + 4] === 'Krankenkasse | Text — noch bei keinem Kind eingetragen | sieht nur die Leitung | ',
  (await felderliste(seite))[VORHER + 4])

// Die ANDERE Antwort auf die Rückfrage — und was geschieht, wenn der Name doch noch geändert wird.
await karte.locator('[data-kita="feld-neu"]').click().catch(() => {})
await formular.locator('input[name="feld-name"]').fill('Impfwoche').catch(() => {})
await formular.locator('select[name="feld-art"]').selectOption('datum').catch(() => {})
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await seite.waitForSelector('[data-kita="feld-rueckfrage"]', { timeout: 10000 }).catch(() => {})
const fragtNach = /„Impfwoche" klingt nach/.test(await textVon(formular.locator('[data-kita="feld-rueckfrage"]')))
await formular.locator('input[name="feld-name"]').fill('Impfwoche im Haus').catch(() => {})
check('Wird nach der Rückfrage der Name geändert, ist sie weg — sie galt dem alten Namen; „Feld anlegen" steht wieder da',
  fragtNach && await formular.locator('[data-kita="feld-rueckfrage"]').count() === 0 && await formular.locator('[data-kita="feld-speichern"]').count() === 1)
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await seite.waitForSelector('[data-kita="feld-rueckfrage"]', { timeout: 10000 }).catch(() => {})
t = await textVon(formular.locator('[data-kita="feld-rueckfrage"]'))
check('… und beim Speichern kommt sie für den NEUEN Namen wieder — angelegt ist nichts',
  /„Impfwoche im Haus" klingt nach/.test(t) && await seite.locator('[data-feld]').count() === VORHER + 5, t.slice(0, 90))
await formular.locator('[data-kita="feld-trotzdem"]').click().catch(() => {})
await wartenAufFelder(seite, 6)
check('„Es ist keine — so speichern": Das Feld ist angelegt, als gewöhnliche Angabe — und das Formular ist zu',
  (await felderliste(seite))[VORHER + 5] === 'Impfwoche im Haus | Datum — noch bei keinem Kind eingetragen | sieht nur die Leitung | '
    && await karte.locator('[data-kita="feld-formular"]').count() === 0, (await felderliste(seite))[VORHER + 5])

// Derselbe Name noch einmal.
await karte.locator('[data-kita="feld-neu"]').click().catch(() => {})
await formular.locator('input[name="feld-name"]').fill('  krankenkasse ').catch(() => {})
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await seite.waitForSelector('[data-kita="feld-fehler"]', { timeout: 10000 }).catch(() => {})
check('Derselbe Name, anders geschrieben: abgewiesen mit einem Satz — das Formular bleibt offen, nichts ist angelegt',
  await textVon(formular.locator('[data-kita="feld-fehler"]')) === 'Ein Feld „krankenkasse" gibt es schon.' && await seite.locator('[data-feld]').count() === VORHER + 6,
  await textVon(formular.locator('[data-kita="feld-fehler"]')))
await formular.locator('[data-kita="feld-abbrechen"]').click().catch(() => {})
check('„Abbrechen" schließt das Formular', await karte.locator('[data-kita="feld-formular"]').count() === 0 && await karte.locator('[data-kita="feld-neu"]').count() === 1)
check('In der Karte hebt sich jede Schrift auf einem Knopf vom Grund ab', (schlecht = await unlesbar(seite, '[data-kita="aktenfelder"]')).length === 0, schlecht.join(' · '))
await bildVon(karte, '02-felder-des-traegers')

// ══ 3. Die Leitung füllt die Akte ══════════════════════════════════════════
console.log('\n=== 3. Die Leitung füllt die Akte ===')
await zuDenEinstellungen(lt.seite, 'admin')
t = await textVon(lt.seite.locator('[data-kita="aktenfelder"]'))
check('Die Leitung eines Hauses sieht die Felder unter „Einstellungen" — ohne „Feld anlegen", ohne „Ändern", ohne „Streichen"',
  await lt.seite.locator('[data-feld]').count() === VORHER + 6 && await lt.seite.locator('[data-kita="feld-neu"]').count() === 0
    && await lt.seite.locator('[data-kita="feld-aendern"]').count() === 0 && await lt.seite.locator('[data-kita="feld-streichen"]').count() === 0, t.slice(0, 120))
await zurAkte(lt.seite, 'admin', anton)
const angaben = lt.seite.locator('[data-kita="angaben"]')
const angabeVon = name => angaben.locator('[data-angabe]', { has: lt.seite.locator('label', { hasText: new RegExp(`^${name}$`) }) })
check('In der Akte steht jetzt der Abschnitt „Weitere Angaben" — mit allen sechs Feldern, in der Reihenfolge, in der sie angelegt wurden',
  (await angaben.locator('[data-angabe] label[for]').evaluateAll(l => l.map(x => x.innerText.trim()))).slice(VORHER).join(' | ')
    === 'Schwimmerlaubnis | Allergien | Masernschutz nachgewiesen | Abholung | Krankenkasse | Impfwoche im Haus',
  (await angaben.locator('[data-angabe] label[for]').evaluateAll(l => l.map(x => x.innerText.trim()))).join(' | '))
check('Über den Feldern steht, wie sie gespeichert werden, wann sie gehen — und was es heißt, wenn bei einem Feld nichts dabeisteht',
  /Verschlüsselt gespeichert und mit dem Ende der Betreuung gelöscht\. Wo nichts dabeisteht, sieht nur die Leitung den Eintrag\./.test(await textVon(angaben)),
  (await textVon(angaben)).slice(0, 200))
check('Neben jedem Feld steht, wer es außer der Leitung sieht — und bei einer besonderen Angabe, worauf sie beruht',
  await textVon(angabeVon('Schwimmerlaubnis').locator('[data-kita="angabe-gruppe"]')) === 'sieht auch die Gruppe'
    && await angabeVon('Krankenkasse').locator('[data-kita="angabe-gruppe"]').count() === 0
    && await textVon(angabeVon('Allergien').locator('[data-kita="angabe-besonders"]')) === 'besonders geschützt'
    && await textVon(angabeVon('Masernschutz nachgewiesen').locator('[data-kita="angabe-besonders"]')) === 'besonders geschützt — § 20 Abs. 9 IfSG'
    && await angabeVon('Krankenkasse').locator('[data-kita="angabe-besonders"]').count() === 0)
check('Je Art das passende Feld: Ja/Nein und Auswahl zum Wählen (mit „nicht eingetragen"), Text zum Schreiben (höchstens 200 Zeichen), ein Datum als Datum',
  (await angabeVon('Schwimmerlaubnis').locator('select option').evaluateAll(l => l.map(o => o.innerText))).join('|') === 'nicht eingetragen|ja|nein'
    && (await angabeVon('Abholung').locator('select option').evaluateAll(l => l.map(o => o.innerText))).join('|') === 'nicht eingetragen|zu Fuß|mit dem Bus|mit dem Rad'
    && await angabeVon('Krankenkasse').locator('input[type="text"]').count() === 1
    && await angabeVon('Krankenkasse').locator('input[type="text"]').getAttribute('maxlength').catch(() => null) === '200'
    && await angabeVon('Impfwoche im Haus').locator('input[type="date"]').count() === 1 && await angabeVon('Impfwoche im Haus').locator('input[type="text"]').count() === 0)
check('Nur bei der Angabe, die auf der Einwilligung beruht, steht das Feld für deren Tag — bei der auf dem Gesetz beruhenden nicht',
  await angabeVon('Allergien').locator('input[type="date"]').count() === 1 && await angabeVon('Allergien').locator('input[type="date"]').getAttribute('max').catch(() => null) === heute
    && /Einwilligung der Sorgeberechtigten erteilt am/.test(await textVon(angabeVon('Allergien')))
    && await angabeVon('Masernschutz nachgewiesen').locator('input[type="date"]').count() === 0 && await angaben.locator('input[name^="einwilligung-"]').count() === 1
    // … und solange nichts eingetragen ist, mahnt auch nichts.
    && await angaben.locator('[data-kita="angabe-einwilligung-fehlt"]').count() === 0)

await angabeVon('Schwimmerlaubnis').locator('select').selectOption('ja').catch(() => {})
await angabeVon('Abholung').locator('select').selectOption('mit dem Bus').catch(() => {})
// Mit Leerzeichen an den Rändern: Gespeichert wird der Text ohne sie — und nach dem Speichern steht im Formular, was gespeichert ist.
const GETIPPT = '  AOK Nordost  '
const BIS = tagPlus(heute, 14)
await angabeVon('Krankenkasse').locator('input').fill(GETIPPT).catch(() => {})
await angabeVon('Impfwoche im Haus').locator('input').fill(BIS).catch(() => {})
await angabeVon('Masernschutz nachgewiesen').locator('select').selectOption('ja').catch(() => {})
await angabeVon('Allergien').locator('input[type="text"]').fill('Nüsse').catch(() => {})
check('Wer eine besondere Angabe einträgt und den Tag der Einwilligung noch nicht, liest sofort, dass sie so nicht gespeichert wird',
  await textVon(angabeVon('Allergien').locator('[data-kita="angabe-einwilligung-fehlt"]')) === 'Ohne den Tag der Einwilligung wird diese Angabe nicht gespeichert.')
await angaben.locator('[data-kita="angaben-speichern"]').click().catch(() => {})
await lt.seite.waitForSelector('[data-kita="angaben-fehler"]', { timeout: 10000 }).catch(() => {})
t = await textVon(angaben.locator('[data-kita="angaben-fehler"]'))
check('Trotzdem gespeichert: abgewiesen mit einem Satz, das Feld ist hervorgehoben — und was eingegeben war, steht noch da',
  /„Allergien" ist eine besonders geschützte Angabe\. Sie darf nur mit der Einwilligung der Sorgeberechtigten gespeichert werden/.test(t)
    && /ring-red-200/.test(await angabeVon('Allergien').getAttribute('class').catch(() => null) ?? '') && !/ring-red-200/.test(await angabeVon('Krankenkasse').getAttribute('class').catch(() => null) ?? '')
    && await angabeVon('Krankenkasse').locator('input').inputValue().catch(() => null) === GETIPPT && await angabeVon('Allergien').locator('input[type="text"]').inputValue().catch(() => null) === 'Nüsse', t)
check('… und NICHTS ist gespeichert — auch nicht die fünf Angaben, an denen nichts falsch war',
  await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 0)
await bildDialog(lt.seite, '03-akte-einwilligung-fehlt')
const EINWILLIGUNG = tagPlus(heute, -30)
await angabeVon('Allergien').locator('input[type="date"]').fill(EINWILLIGUNG).catch(() => {})
// Erst einmal ohne Netz: Dann antwortet der Dienst im Browser — mit dem Kennwort „offline".
const angabenAdresse = url => url.pathname === `/api/kita/kinder/${anton}/angaben`
await lt.ctx.route(angabenAdresse, route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'offline' }) }))
await angaben.locator('[data-kita="angaben-speichern"]').click().catch(() => {})
await lt.seite.waitForFunction(() => /Keine Verbindung/.test(document.querySelector('[data-kita="angaben-fehler"]')?.textContent ?? ''), null, { timeout: 10000 }).catch(() => {})
check('Ohne Netz gespeichert: ein Satz statt „offline", kein Feld ist als falsch markiert — und was eingegeben war, steht noch da',
  await textVon(angaben.locator('[data-kita="angaben-fehler"]')) === 'Keine Verbindung — bitte gleich noch einmal versuchen.'
    && !/ring-red-200/.test(await angabeVon('Allergien').getAttribute('class').catch(() => null) ?? '') && await angabeVon('Allergien').locator('input[type="text"]').inputValue().catch(() => null) === 'Nüsse'
    && await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 0, await textVon(angaben.locator('[data-kita="angaben-fehler"]')))
await lt.ctx.unroute(angabenAdresse)
await angaben.locator('[data-kita="angaben-speichern"]').click().catch(() => {})
// Warten auf das, was das Gelingen ZEIGT: Im Formular steht der gespeicherte Text — ohne die Leerzeichen.
await lt.seite.waitForFunction(() => Array.from(document.querySelectorAll('[data-kita="angaben"] input[type="text"]')).some(i => i.value === 'AOK Nordost'),
  null, { timeout: 15000 }).catch(() => {})
check('Mit dem Tag der Einwilligung gelingt es: Die Meldung ist weg, sechs Einträge sind gespeichert — der Tag an dem einen',
  await angaben.locator('[data-kita="angaben-fehler"]').count() === 0 && await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 6
    && await prisma.kindAktenwert.count({ where: { kindId: anton, einwilligungAm: EINWILLIGUNG } }) === 1)
check('… und im Formular steht danach, was GESPEICHERT ist: die Krankenkasse ohne die Leerzeichen, alles andere, wie es eingetragen wurde',
  await angabeVon('Krankenkasse').locator('input').inputValue().catch(() => null) === 'AOK Nordost' && await angabeVon('Schwimmerlaubnis').locator('select').inputValue().catch(() => null) === 'ja'
    && await angabeVon('Impfwoche im Haus').locator('input').inputValue().catch(() => null) === BIS && await angabeVon('Allergien').locator('input[type="date"]').inputValue().catch(() => null) === EINWILLIGUNG,
  `Krankenkasse: „${await angabeVon('Krankenkasse').locator('input').inputValue().catch(() => null)}"`)

// Eine halb getippte Angabe übersteht das Speichern eines ANDEREN Abschnitts.
await angabeVon('Krankenkasse').locator('input').fill('Techniker (noch nicht gespeichert)').catch(() => {})
await lt.seite.locator('[data-kita="akte"] button', { hasText: 'Stammdaten speichern' }).click().catch(() => {})
await lt.seite.waitForTimeout(1500)
check('Wer hier etwas tippt und dann die Stammdaten speichert, findet seine Eingabe danach noch vor — die Akte verwirft sie nicht',
  await angabeVon('Krankenkasse').locator('input').inputValue().catch(() => null) === 'Techniker (noch nicht gespeichert)'
    && (await prisma.kindAktenwert.count({ where: { kindId: anton } })) === 6)
await akteZu(lt.seite)
await zurAkte(lt.seite, 'admin', anton)
check('Die Akte neu geöffnet: Es steht da, was GESPEICHERT ist — die Krankenkasse von vorhin, der Tag der Einwilligung',
  await angabeVon('Krankenkasse').locator('input').inputValue().catch(() => null) === 'AOK Nordost' && await angabeVon('Schwimmerlaubnis').locator('select').inputValue().catch(() => null) === 'ja'
    && await angabeVon('Abholung').locator('select').inputValue().catch(() => null) === 'mit dem Bus' && await angabeVon('Allergien').locator('input[type="date"]').inputValue().catch(() => null) === EINWILLIGUNG)
check('Im Abschnitt hebt sich jede Schrift auf einem Knopf vom Grund ab', (schlecht = await unlesbar(lt.seite, '[data-kita="angaben"]')).length === 0, schlecht.join(' · '))
await bildDialog(lt.seite, '04-akte-weitere-angaben')

// Der Träger streicht ein Feld, WÄHREND die Akte offen ist.
const sportbeutel = () => prisma.kitaAktenfeld.create({ data: { customerId: A, name: 'Sportbeutel im Fach', art: 'ja_nein', sichtbarFuer: 'leitung', sortOrder: 900, angelegtVon: 'feld-browser' } })
const fluechtig = await sportbeutel()
await akteZu(lt.seite)
await zurAkte(lt.seite, 'admin', anton)
const siebenFelder = await angaben.locator('[data-angabe]').count()
await angabeVon('Sportbeutel im Fach').locator('select').selectOption('ja').catch(() => {})
await angabeVon('Krankenkasse').locator('input').fill('Barmer').catch(() => {})
await prisma.kitaAktenfeld.delete({ where: { id: fluechtig.id } })
const kasseId = (await prisma.kitaAktenfeld.findFirst({ where: { customerId: A, name: 'Krankenkasse' }, select: { id: true } }))?.id ?? '-'
const kasseVorher = (await prisma.kindAktenwert.findFirst({ where: { kindId: anton, feldId: kasseId } }))?.updatedAt.getTime() ?? Infinity
await angaben.locator('[data-kita="angaben-speichern"]').click().catch(() => {})
await lt.seite.waitForFunction(() => /gibt es nicht mehr/.test(document.querySelector('[data-kita="angaben-fehler"]')?.textContent ?? ''), null, { timeout: 12000 }).catch(() => {})
check('Streicht der Träger ein Feld, während die Akte offen ist: Beim Speichern steht da, was geschehen ist, das Feld ist aus der Akte verschwunden — und was in den ANDEREN Feldern getippt war, steht noch da',
  siebenFelder === VORHER + 7
    && await textVon(angaben.locator('[data-kita="angaben-fehler"]')) === 'Eines der Felder gibt es nicht mehr — der Träger hat es inzwischen gestrichen. Die Felder sind neu geladen; bitte noch einmal speichern.'
    && await angaben.locator('[data-angabe]').count() === VORHER + 6 && await angabeVon('Sportbeutel im Fach').count() === 0
    && await angabeVon('Krankenkasse').locator('input').inputValue().catch(() => null) === 'Barmer'
    && await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 6,
  `${siebenFelder} → ${await angaben.locator('[data-angabe]').count()} Felder · ${await textVon(angaben.locator('[data-kita="angaben-fehler"]'))}`)
await angaben.locator('[data-kita="angaben-speichern"]').click().catch(() => {})
await lt.seite.waitForFunction(() => !document.querySelector('[data-kita="angaben-fehler"]'), null, { timeout: 12000 }).catch(() => {})
await lt.seite.waitForTimeout(1200)
const kasseEintrag = await prisma.kindAktenwert.findFirst({ where: { kindId: anton, feldId: kasseId } })
check('… und der zweite Versuch gelingt: Die Meldung ist weg, die Krankenkasse ist gespeichert',
  await angaben.locator('[data-kita="angaben-fehler"]').count() === 0 && (kasseEintrag?.updatedAt.getTime() ?? 0) > kasseVorher
    && await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 6)
// Zurück auf den Stand, mit dem die Abschnitte danach rechnen.
await angabeVon('Krankenkasse').locator('input').fill('AOK Nordost').catch(() => {})
await angaben.locator('[data-kita="angaben-speichern"]').click().catch(() => {})
await lt.seite.waitForTimeout(1500)

// Die Auskunft.
await lt.seite.locator('[data-kita="auskunft"]').click().catch(() => {})
await lt.seite.waitForSelector('[data-kita="auskunftsblatt"]', { timeout: 20000 }).catch(() => {})
const abschnitt = lt.seite.locator('[data-kita="auskunftsblatt"] section', { has: lt.seite.locator('h4', { hasText: 'Weitere Angaben in der Akte' }) })
const worte = await abschnitt.locator('dl > div').evaluateAll(l => l.map(d => `${d.querySelector('dt')?.innerText.trim()}=${d.querySelector('dd')?.innerText.trim()}`))
check('In der Auskunft für die Eltern stehen die weiteren Angaben — unter dem Namen des Feldes, mit der Grundlage, in Worten',
  await abschnitt.count() === 1 && /Weitere Angaben in der Akte \(6\)/.test(await textVon(abschnitt))
    && worte.includes('Angabe=Allergien') && worte.includes('Eintrag=Nüsse') && worte.includes('Besonders geschützt (Art. 9 DSGVO)=ja')
    && worte.includes('Beruht auf=Einwilligung der Sorgeberechtigten') && worte.includes(`Einwilligung erteilt am=${kurz(EINWILLIGUNG)}`)
    && worte.includes('Beruht auf=§ 20 Abs. 9 IfSG') && worte.includes(`Eintrag=${kurz(BIS)}`) && worte.every(w => !/^[a-zäöü]/.test(w)), worte.slice(0, 12).join(' · '))
await akteZu(lt.seite)

// Ein Kind, dessen Betreuung beendet ist.
// Gerd bekommt denselben (verschlüsselten) Eintrag wie Anton — über die Schnittstelle geht es nach dem Ende der Betreuung nicht mehr.
const feldKasse = await prisma.kitaAktenfeld.findFirst({ where: { customerId: A, name: 'Krankenkasse' }, select: { id: true } })
const wertAnton = await prisma.kindAktenwert.findFirst({ where: { kindId: anton, feldId: feldKasse.id }, select: { wertVerschluesselt: true } })
await prisma.kindAktenwert.create({ data: { kindId: gerd, customerId: A, feldId: feldKasse.id, wertVerschluesselt: wertAnton.wertVerschluesselt, eingetragenVon: 'feld-browser' } })
// … und das Datum aus „Impfwoche im Haus": Auch dort, wo nichts mehr auszufüllen ist, steht es als Tag da.
const feldWoche = await prisma.kitaAktenfeld.findFirst({ where: { customerId: A, name: 'Impfwoche im Haus' }, select: { id: true } })
const wocheAnton = await prisma.kindAktenwert.findFirst({ where: { kindId: anton, feldId: feldWoche.id }, select: { wertVerschluesselt: true } })
await prisma.kindAktenwert.create({ data: { kindId: gerd, customerId: A, feldId: feldWoche.id, wertVerschluesselt: wocheAnton.wertVerschluesselt, eingetragenVon: 'feld-browser' } })
/*
 * Den Filter umstellen, WÄHREND die erste Liste noch lädt — und deren Antwort kommt absichtlich zuletzt. Die
 * erste Fassung dieser Prüfung tat das aus Versehen (sie wartete nicht) und fand damit einen Fehler, den es
 * seit Stufe 1 gab: Unter „Betreuung beendet" standen die betreuten Kinder. Jetzt ist es Absicht.
 */
const kinderAdresse = url => url.pathname === '/api/kita/kinder'
await lt.ctx.route(kinderAdresse, async route => {
  if (new URL(route.request().url()).searchParams.get('status') !== 'beendet') await new Promise(f => setTimeout(f, 2500))
  await route.continue().catch(() => {})
})
await lt.seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
await lt.seite.waitForSelector('[data-kita-reiter="kinder"]', { timeout: 30000 }).catch(() => {})
await lt.seite.locator('[data-kita-reiter="kinder"]').click().catch(() => {})
await lt.seite.waitForSelector('[data-kita="kinder"] select', { timeout: 20000 }).catch(() => {})
await lt.seite.locator('[data-kita="kinder"] select').nth(1).selectOption('beendet').catch(() => {})
await lt.seite.waitForSelector(`[data-kind="${gerd}"]`, { timeout: 20000 }).catch(() => {})
await lt.seite.waitForTimeout(3500)   // länger als die verspätete Antwort der ersten Anfrage
const gelistet = await lt.seite.locator('[data-kind]').evaluateAll(l => l.map(x => x.getAttribute('data-kind')))
check('Den Filter umgestellt, während die erste Liste noch lud, und deren Antwort kommt zuletzt: Unter „Betreuung beendet" steht das beendete Kind — nicht die betreuten',
  gelistet.join() === gerd && await lt.seite.locator('[data-kita="kinder"] select').nth(1).inputValue().catch(() => null) === 'beendet',
  `${gelistet.length} Kinder in der Liste: ${(await lt.seite.locator('[data-kind]').evaluateAll(l => l.map(x => x.innerText.replace(/\s+/g, ' ').slice(0, 24)))).join(' ‖ ')}`)
await lt.ctx.unroute(kinderAdresse)
await lt.seite.locator(`[data-kind="${gerd}"]`).click().catch(() => {})
await lt.seite.waitForSelector('[data-kita="akte"]', { timeout: 20000 }).catch(() => {})
t = await textVon(lt.seite.locator('[data-kita="angaben-beendet"]'))
check('Für ein Kind, dessen Betreuung beendet ist: keine Felder zum Ausfüllen — ein Satz, und was noch dasteht, bis der tägliche Lauf kommt',
  /Die Betreuung ist beendet — weitere Angaben werden dann nicht mehr geführt\./.test(t) && /Krankenkasse: AOK Nordost/.test(t)
    && t.includes(`Impfwoche im Haus: ${kurz(BIS)}`)
    && await lt.seite.locator('[data-kita="angaben-speichern"]').count() === 0 && await lt.seite.locator('[data-angabe]').count() === 0,
  t || `kein Abschnitt — Dialog: ${(await textVon(lt.seite.locator('[role="dialog"]'))).slice(0, 160) || 'keiner'} · Kinder in der Liste: ${await lt.seite.locator('[data-kind]').count()}`
    + ` · Auswahl: ${await lt.seite.locator('[data-kita="kinder"] select').evaluateAll(l => l.map(x => x.value).join('/'))}`
    + ` · Liste: ${(await lt.seite.locator('[data-kind]').evaluateAll(l => l.map(x => x.innerText.replace(/\s+/g, ' ').slice(0, 40)))).join(' ‖ ')}`
    + ` · Gerd in der Datenbank: ${JSON.stringify(await prisma.kind.findUnique({ where: { id: gerd }, select: { betreuungBis: true, locationId: true } }))}`)
await akteZu(lt.seite)
await zurAkte(lt.seite, 'admin', heidi)
check('GEGENPROBE: Für ein Kind, dessen LETZTER Tag heute ist, stehen die Felder zum Ausfüllen da — es wird heute noch betreut',
  await lt.seite.locator('[data-kita="angaben-beendet"]').count() === 0 && await lt.seite.locator('[data-kita="angaben-speichern"]').count() === 1
    && await lt.seite.locator('[data-angabe]').count() === VORHER + 6, `${await lt.seite.locator('[data-angabe]').count()} Felder`)
await akteZu(lt.seite)

// ══ 4. Die Fachkraft am Telefon ════════════════════════════════════════════
console.log('\n=== 4. Was die Fachkraft im Dienst sieht ===')
await fk.seite.goto(`${BASIS}/employee/gruppe`, { waitUntil: 'domcontentloaded' })
await fk.seite.waitForSelector(`[data-kind="${anton}"]`, { timeout: 30000 }).catch(() => {})
t = await textVon(fk.seite.locator('[data-kita="liste"]'))
check('In der Gruppenliste selbst steht kein Eintrag — weder die Allergie noch die Krankenkasse',
  t.includes('Anton Feldmann') && !t.includes('Nüsse') && !t.includes('AOK') && !t.includes('mit dem Bus'))
await fk.seite.locator(`[data-kind="${anton}"] [data-kita="kindname"]`).click().catch(() => {})
await fk.seite.waitForSelector('[data-kita="kontakte"]', { timeout: 15000 }).catch(() => {})
check('Am Knopf beim Kind steht jetzt, dass dahinter mehr liegt als Telefonnummern — und dass der Abruf festgehalten wird',
  await textVon(fk.seite.locator('[data-kita="kontakte"]')) === 'Kontakte und weitere Angaben zeigen'
    && /Der Abruf wird mit diesem Kind im Zugriffsprotokoll festgehalten\./.test(await textVon(fk.seite.locator('[role="dialog"]')))
    && !(await textVon(fk.seite.locator('[role="dialog"]'))).includes('Nüsse'), await textVon(fk.seite.locator('[data-kita="kontakte"]')))
const zugriffeVorher = await prisma.kitaZugriff.count({ where: { art: 'kontakte', kindId: anton } })
await fk.seite.locator('[data-kita="kontakte"]').click().catch(() => {})
await fk.seite.waitForSelector('[data-kita="kontaktliste"]', { timeout: 15000 }).catch(() => {})
const gruppe = await fk.seite.locator('[data-kita="angaben-gruppe"] dl > div').evaluateAll(l => l.map(d => `${d.querySelector('dt')?.innerText.trim()}: ${d.querySelector('dd')?.innerText.trim()}`))
check('Nach dem Knopfdruck: die Angaben für die Gruppe — Schwimmerlaubnis, Allergien, Abholung, mit Name und Eintrag',
  gruppe.join(' | ') === 'Schwimmerlaubnis: ja | Allergien: Nüsse | Abholung: mit dem Bus', gruppe.join(' | '))
t = await textVon(fk.seite.locator('[role="dialog"]'))
check('… NICHT die Krankenkasse und nicht der Masernschutz (nur für die Leitung) — und weder Grundlage noch Tag der Einwilligung',
  !t.includes('AOK') && !t.includes('Krankenkasse') && !t.includes('Masern') && !t.includes('Impfwoche') && !t.includes(kurz(BIS))
    && !t.includes(kurz(EINWILLIGUNG)) && !/Einwilligung|besonders/i.test(t), t.slice(0, 200))
check('Darunter stehen die Kontakte wie bisher — und der Abruf steht einmal im Zugriffsprotokoll, mit dem Kind',
  t.includes('Aylin Feldbrowsermutter') && await fk.seite.locator('[role="dialog"] a[href^="tel:"]').count() === 1
    && await prisma.kitaZugriff.count({ where: { art: 'kontakte', kindId: anton } }) === zugriffeVorher + 1)
check('Das Blatt des Kindes passt auf das Telefon — nichts ragt hinaus, und jede Schrift auf einem Knopf ist lesbar',
  await ueberbreit(fk.seite) <= 0 && await fk.seite.locator('[role="dialog"]').evaluate(d => d.scrollWidth - d.clientWidth).catch(() => 9999) <= 0
    && (schlecht = await unlesbar(fk.seite, '[role="dialog"]')).length === 0, schlecht.join(' · '))
await bildDialog(fk.seite, '05-fachkraft-kindblatt')
await akteZu(fk.seite)
await fk.seite.locator(`[data-kind="${berta}"] [data-kita="kindname"]`).click().catch(() => {})
await fk.seite.waitForSelector('[data-kita="kontakte"]', { timeout: 15000 }).catch(() => {})
await fk.seite.locator('[data-kita="kontakte"]').click().catch(() => {})
await fk.seite.waitForSelector('[data-kita="kontaktliste"]', { timeout: 15000 }).catch(() => {})
check('Bei einem Kind ohne Eintrag steht kein leerer Kasten „Weitere Angaben"',
  await fk.seite.locator('[data-kita="angaben-gruppe"]').count() === 0 && await fk.seite.locator('[data-kita="kontaktliste"]').count() === 1)
await akteZu(fk.seite)
await fk.ctx.close()

// ══ 5. Ändern und Streichen ════════════════════════════════════════════════
console.log('\n=== 5. Der Träger ändert und streicht ===')
await zuDenEinstellungen(seite, 'company')
check('In der Liste steht jetzt, bei wie vielen Kindern etwas eingetragen ist',
  /Ja oder Nein — bei einem Kind eingetragen/.test(await textVon(feldZeile(seite, 'Schwimmerlaubnis')))
    && /Text — bei 2 Kindern eingetragen/.test(await textVon(feldZeile(seite, 'Krankenkasse'))), await textVon(feldZeile(seite, 'Krankenkasse')))
await feldZeile(seite, 'Schwimmerlaubnis').locator('[data-kita="feld-aendern"]').click().catch(() => {})
t = await textVon(formular)
check('Ein Feld mit Einträgen ändern: Art und „besonders" stehen fest — und das Formular sagt, warum',
  await formular.locator('select[name="feld-art"]').isDisabled().catch(() => null) && await formular.locator('input[name="feld-besonders"]').isDisabled().catch(() => null)
    && await textVon(formular.locator('[data-kita="feld-art-fest"]')) === 'Steht fest: Zu dem Feld ist bei einem Kind etwas eingetragen.'
    && /Steht fest, solange es Einträge gibt\. Wer es anders braucht, legt ein neues Feld an und streicht dieses\./.test(t)
    && await formular.locator('input[name="feld-name"]').inputValue().catch(() => null) === 'Schwimmerlaubnis'
    // … und es zeigt, wie das Feld gespeichert IST — nicht die Vorbelegung eines neuen: Die Gruppe sieht es.
    && await formular.locator('input[name="feld-sichtbar"][value="gruppe"]').isChecked().catch(() => null), t.slice(0, 160))
check('… und unter „Wer sieht das Feld?" steht, dass eine Änderung sofort auch für die vorhandenen Einträge gilt',
  await textVon(formular.locator('[data-kita="feld-sichtbar-hinweis"]')) === 'Das gilt sofort auch für die Einträge, die es schon gibt (bei einem Kind).')
await formular.locator('input[name="feld-name"]').fill('Schwimmerlaubnis im Freibad').catch(() => {})
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await seite.waitForFunction(() => Array.from(document.querySelectorAll('[data-kita="feld-name"]')).some(p => p.textContent === 'Schwimmerlaubnis im Freibad'), null, { timeout: 15000 }).catch(() => {})
check('Umbenannt: Der neue Name steht in der Liste, der Eintrag ist geblieben — und die Gruppe sieht das Feld weiterhin',
  await feldZeile(seite, 'Schwimmerlaubnis im Freibad').count() === 1 && await feldZeile(seite, 'Schwimmerlaubnis').count() === 0
    && /bei einem Kind eingetragen/.test(await textVon(feldZeile(seite, 'Schwimmerlaubnis im Freibad')))
    && await textVon(feldZeile(seite, 'Schwimmerlaubnis im Freibad').locator('[data-kita="feld-sichtbar"]')) === 'sieht auch die Gruppe im Dienst',
  await textVon(feldZeile(seite, 'Schwimmerlaubnis im Freibad')))
// Ein Auswahlfeld: Die Möglichkeiten kommen zurück, wie sie eingegeben wurden — eine je Zeile.
await feldZeile(seite, 'Abholung').locator('[data-kita="feld-aendern"]').click().catch(() => {})
check('Ein Auswahlfeld ändern: Die Möglichkeiten stehen wieder eine je Zeile im Formular',
  await formular.locator('textarea[name="feld-auswahl"]').inputValue().catch(() => null) === 'zu Fuß\nmit dem Bus\nmit dem Rad'
    && await formular.locator('input[name="feld-sichtbar"][value="gruppe"]').isChecked().catch(() => null), JSON.stringify(await formular.locator('textarea[name="feld-auswahl"]').inputValue().catch(() => '')))
await formular.locator('textarea[name="feld-auswahl"]').fill('zu Fuß\nmit dem Bus\nmit dem Rad\nmit dem Roller').catch(() => {})
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await seite.waitForFunction(() => Array.from(document.querySelectorAll('[data-kita="feld-beschreibung"]')).some(x => x.textContent.includes('mit dem Roller')), null, { timeout: 15000 }).catch(() => {})
check('… und eine neue lässt sich dazunehmen: Sie steht in der Liste, der Eintrag bleibt',
  /Auswahl: zu Fuß · mit dem Bus · mit dem Rad · mit dem Roller — bei einem Kind eingetragen/.test(await textVon(feldZeile(seite, 'Abholung'))),
  await textVon(feldZeile(seite, 'Abholung')))
await feldZeile(seite, 'Masernschutz nachgewiesen').locator('[data-kita="feld-aendern"]').click().catch(() => {})
check('Ein Feld ändern, das auf einem Gesetz beruht: Grundlage und Vorschrift stehen da, wie sie gespeichert sind — nicht die Vorbelegung „Einwilligung"',
  await formular.locator('input[name="feld-grundlage"][value="gesetz"]').isChecked().catch(() => null) && await formular.locator('input[name="feld-vorschrift"]').inputValue().catch(() => null) === '§ 20 Abs. 9 IfSG'
    && await formular.locator('input[name="feld-sichtbar"][value="leitung"]').isChecked().catch(() => null) && await formular.locator('input[name="feld-besonders"]').isChecked().catch(() => null))
await formular.locator('[data-kita="feld-abbrechen"]').click().catch(() => {})

// Streichen mit Einträgen.
await feldZeile(seite, 'Krankenkasse').locator('[data-kita="feld-streichen"]').click().catch(() => {})
await seite.waitForSelector('[data-kita="feld-streichen-frage"]', { timeout: 10000 }).catch(() => {})
t = await textVon(feldZeile(seite, 'Krankenkasse').locator('[data-kita="feld-streichen-frage"]'))
check('Ein Feld mit Einträgen streichen: Das Programm fragt nach — mit der Zahl der Kinder und dem Satz, dass die Einträge mitgehen',
  /Zu „Krankenkasse" ist bei 2 Kindern etwas eingetragen\. Mit dem Feld werden diese Einträge gelöscht — sie lassen sich nicht zurückholen\./.test(t)
    && /Feld mit allen Einträgen streichen/.test(t) && await prisma.kitaAktenfeld.count({ where: { customerId: A, name: 'Krankenkasse' } }) === 1, t)
await bildVon(karte, '06-streichen-frage')
await feldZeile(seite, 'Krankenkasse').locator('[data-kita="feld-streichen-frage"] button', { hasText: 'Abbrechen' }).click().catch(() => {})
check('„Abbrechen": Die Frage ist weg, das Feld und seine Einträge sind noch da',
  await seite.locator('[data-kita="feld-streichen-frage"]').count() === 0 && await prisma.kitaAktenfeld.count({ where: { customerId: A, name: 'Krankenkasse' } }) === 1
    && await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 6)
await feldZeile(seite, 'Krankenkasse').locator('[data-kita="feld-streichen"]').click().catch(() => {})
await seite.waitForSelector('[data-kita="feld-streichen-bestaetigen"]', { timeout: 10000 }).catch(() => {})
await seite.locator('[data-kita="feld-streichen-bestaetigen"]').click().catch(() => {})
await wartenAufFelder(seite, 5)
check('Bestätigt: Das Feld steht nicht mehr in der Liste, seine Einträge sind gelöscht — die der anderen Felder nicht',
  await feldZeile(seite, 'Krankenkasse').count() === 0 && await prisma.kitaAktenfeld.count({ where: { customerId: A, name: 'Krankenkasse' } }) === 0
    && await prisma.kindAktenwert.count({ where: { kindId: anton } }) === 5 && await prisma.kindAktenwert.count({ where: { kindId: gerd } }) === 1)
// Ein Feld ohne Einträge geht ohne Rückfrage.
await karte.locator('[data-kita="feld-neu"]').click().catch(() => {})
await formular.locator('input[name="feld-name"]').fill('Hausschuhe im Fach').catch(() => {})
await formular.locator('select[name="feld-art"]').selectOption('ja_nein').catch(() => {})
// Erst einmal ohne Netz: Dann antwortet der Dienst im Browser — mit dem Kennwort „offline".
const felderSenden = url => url.pathname === '/api/kita/aktenfelder'
await tr.ctx.route(felderSenden, route => (route.request().method() === 'POST'
  ? route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'offline' }) }) : route.continue()))
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await seite.waitForSelector('[data-kita="feld-fehler"]', { timeout: 10000 }).catch(() => {})
check('Ein Feld ohne Netz gespeichert: ein Satz statt „offline" — das Formular bleibt offen, mit dem, was eingegeben war',
  await textVon(formular.locator('[data-kita="feld-fehler"]')) === 'Keine Verbindung — bitte gleich noch einmal versuchen.'
    && await formular.locator('input[name="feld-name"]').inputValue().catch(() => null) === 'Hausschuhe im Fach' && await formular.locator('select[name="feld-art"]').inputValue().catch(() => null) === 'ja_nein'
    && await prisma.kitaAktenfeld.count({ where: { customerId: A, name: 'Hausschuhe im Fach' } }) === 0, await textVon(formular.locator('[data-kita="feld-fehler"]')))
await tr.ctx.unroute(felderSenden)
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await wartenAufFelder(seite, 6)
await feldZeile(seite, 'Hausschuhe im Fach').locator('[data-kita="feld-streichen"]').click().catch(() => {})
await wartenAufFelder(seite, 5)
check('Ein Feld ohne Einträge wird ohne Rückfrage gestrichen',
  await feldZeile(seite, 'Hausschuhe im Fach').count() === 0 && await seite.locator('[data-kita="feld-streichen-frage"]').count() === 0)

// Ein anderer mit dem Zugang der Träger-Ebene streicht ein Feld, während diese Liste offen ist.
const meldungDa = () => seite.locator('p', { hasText: 'Dieses Feld gibt es nicht mehr — jemand hat es inzwischen gestrichen. Die Liste ist neu geladen.' }).count()
/*
 * Erst wenn im Netz RUHE ist, wird hinter dem Rücken der Seite gestrichen. Die erste Fassung strich sofort — und
 * eine Abfrage, die noch unterwegs war (im Entwicklungsmodus lädt die Karte beim Öffnen zweimal), brachte die
 * Liste von selbst auf den neuen Stand: Die Zeile, auf die die Prüfung tippen wollte, war schon weg.
 */
const ruhe = () => seite.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
let geist = await sportbeutel()
await zuDenEinstellungen(seite, 'company')
await ruhe()
await feldZeile(seite, 'Sportbeutel im Fach').locator('[data-kita="feld-aendern"]').click().catch(() => {})
await prisma.kitaAktenfeld.delete({ where: { id: geist.id } })
await formular.locator('input[name="feld-name"]').fill('Sportbeutel am Haken').catch(() => {})
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await seite.waitForFunction(() => !document.querySelector('[data-kita="feld-formular"]'), null, { timeout: 12000 }).catch(() => {})
await wartenAufFelder(seite, 5)
check('Wird ein Feld gestrichen, während jemand es gerade ändert: Das Formular schließt sich, die Liste ist neu geladen — ohne das Feld —, und eine Meldung sagt, was geschehen ist',
  await karte.locator('[data-kita="feld-formular"]').count() === 0 && await seite.locator('[data-feld]').count() === VORHER + 5
    && await feldZeile(seite, 'Sportbeutel im Fach').count() === 0 && await feldZeile(seite, 'Sportbeutel am Haken').count() === 0 && await meldungDa() >= 1,
  `${await seite.locator('[data-feld]').count()} Felder, Formular: ${await karte.locator('[data-kita="feld-formular"]').count()}, Meldung: ${await meldungDa()}`)
geist = await sportbeutel()
await zuDenEinstellungen(seite, 'company')
await ruhe()
const mitGeist = await seite.locator('[data-feld]').count()
await prisma.kitaAktenfeld.delete({ where: { id: geist.id } })
await feldZeile(seite, 'Sportbeutel im Fach').locator('[data-kita="feld-streichen"]').click().catch(() => {})
await wartenAufFelder(seite, 5)
check('… und wird es gestrichen, während jemand es selbst streichen will: Die Liste ist neu geladen, dieselbe Meldung — kein „nicht gefunden" ohne Zusammenhang',
  mitGeist === VORHER + 6 && await seite.locator('[data-feld]').count() === VORHER + 5 && await feldZeile(seite, 'Sportbeutel im Fach').count() === 0 && await meldungDa() >= 1,
  `${mitGeist} → ${await seite.locator('[data-feld]').count()} Felder, Meldung: ${await meldungDa()}`)

/*
 * Die letzte Anfrage zählt. Ein Feld wird angelegt und gleich darauf ein anderes gestrichen: zwei Abfragen der
 * Liste hintereinander — und die Antwort auf die ERSTE wird hier absichtlich aufgehalten, bis die zweite da ist.
 * Sie enthält das gestrichene Feld noch.
 */
await zuDenEinstellungen(seite, 'company')
await ruhe()
await prisma.kitaAktenfeld.create({ data: { customerId: A, name: 'Sportbeutel am Haken', art: 'ja_nein', sichtbarFuer: 'leitung', sortOrder: 901, angelegtVon: 'feld-browser' } })
await zuDenEinstellungen(seite, 'company')
await ruhe()
let abfragen = 0
const listeAdresse = url => url.pathname === '/api/kita/aktenfelder'
await tr.ctx.route(listeAdresse, async route => {
  if (route.request().method() !== 'GET') return route.continue().catch(() => {})
  abfragen++
  if (abfragen !== 1) return route.continue().catch(() => {})
  // Die ANTWORT wird aufgehalten, nicht die Anfrage: Der Server hat sie sofort beantwortet — mit dem Stand VOR
  // dem Streichen. (Hielte man die Anfrage auf, sähe der Server sie erst danach und antwortete mit dem neuen.)
  const antwort = await route.fetch().catch(() => null)
  await new Promise(f => setTimeout(f, 3000))
  if (antwort) await route.fulfill({ response: antwort }).catch(() => {})
  else await route.continue().catch(() => {})
})
await karte.locator('[data-kita="feld-neu"]').click().catch(() => {})
await formular.locator('input[name="feld-name"]').fill('Sportbeutel im Fach').catch(() => {})
await formular.locator('[data-kita="feld-speichern"]').click().catch(() => {})
await seite.waitForFunction(() => !document.querySelector('[data-kita="feld-formular"]'), null, { timeout: 12000 }).catch(() => {})
await feldZeile(seite, 'Sportbeutel am Haken').locator('[data-kita="feld-streichen"]').click().catch(() => {})
await seite.waitForTimeout(4500)   // länger als die verspätete Antwort
check('Ein Feld angelegt und gleich darauf ein anderes gestrichen, und die Antwort auf die ERSTE Abfrage der Liste kommt zuletzt: Es steht da, was gilt — das neue Feld, das gestrichene nicht',
  abfragen >= 2 && await feldZeile(seite, 'Sportbeutel im Fach').count() === 1 && await feldZeile(seite, 'Sportbeutel am Haken').count() === 0
    && await prisma.kitaAktenfeld.count({ where: { customerId: A, name: 'Sportbeutel am Haken' } }) === 0 && await seite.locator('[data-feld]').count() === VORHER + 6,
  `${abfragen} Abfragen · ${(await felderliste(seite)).map(z => z.split(' | ')[0]).slice(VORHER).join(' ‖ ')}`)
await tr.ctx.unroute(listeAdresse)
await prisma.kitaAktenfeld.deleteMany({ where: { customerId: A, name: 'Sportbeutel im Fach' } })
await zuDenEinstellungen(seite, 'company')
await ruhe()

// Die Grenze: fünfundzwanzig Felder. Die Liste wird mit Platzhaltern gefüllt — angelegt ist dieser Weg in `aj` geprüft.
const frei = 25 - await prisma.kitaAktenfeld.count({ where: { customerId: A } })
await prisma.kitaAktenfeld.createMany({
  data: Array.from({ length: frei }, (_, i) => ({
    customerId: A, name: `${PLATZHALTER} ${String(i + 1).padStart(2, '0')}`, art: 'text', sichtbarFuer: 'leitung', sortOrder: 1000 + i, angelegtVon: 'feld-browser',
  })),
})
await zuDenEinstellungen(seite, 'company')
check(`Bei fünfundzwanzig Feldern ist Schluss (hier: ${frei} Platzhalter dazu): Statt „Feld anlegen" steht da, warum`,
  frei > 1 && await seite.locator('[data-feld]').count() === 25 && await karte.locator('[data-kita="feld-neu"]').count() === 0
    && /^Mehr als 25 eigene Felder führt die Akte nicht/.test(await textVon(karte.locator('[data-kita="felder-voll"]'))),
  `${await seite.locator('[data-feld]').count()} Felder · ${await textVon(karte.locator('[data-kita="felder-voll"]'))}`)
await prisma.kitaAktenfeld.deleteMany({ where: { customerId: A, name: `${PLATZHALTER} ${String(frei).padStart(2, '0')}` } })
await zuDenEinstellungen(seite, 'company')
check('GEGENPROBE: Mit vierundzwanzig Feldern steht „Feld anlegen" wieder da',
  await seite.locator('[data-feld]').count() === 24 && await karte.locator('[data-kita="feld-neu"]').count() === 1 && await karte.locator('[data-kita="felder-voll"]').count() === 0,
  `${await seite.locator('[data-feld]').count()} Felder`)
await prisma.kitaAktenfeld.deleteMany({ where: { customerId: A, name: { startsWith: PLATZHALTER } } })

// Wenn das Laden scheitert.
const felderAdresse = url => url.pathname === '/api/kita/aktenfelder'
await tr.ctx.route(felderAdresse, route => (route.request().method() === 'GET'
  ? route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'offline' }) }) : route.continue()))
await zuDenEinstellungen(seite, 'company')
t = await textVon(seite.locator('[data-kita="aktenfelder-fehler"]'))
check('Scheitert das Laden der Felder, steht der Grund da — als Satz, nicht als „offline" —, mit einem zweiten Versuch; keine leere Liste, die nach „kein Feld" aussieht',
  /Keine Verbindung — bitte gleich noch einmal versuchen\./.test(t) && !/offline/i.test(t) && await seite.locator('[data-kita="aktenfelder-nochmal"]').count() === 1
    && await seite.locator('[data-kita="felder-leer"]').count() === 0 && await seite.locator('[data-feld]').count() === 0, t)
await tr.ctx.unroute(felderAdresse)
await seite.locator('[data-kita="aktenfelder-nochmal"]').click().catch(() => {})
await wartenAufFelder(seite, 5)
check('Der zweite Versuch gelingt: Die fünf Felder stehen wieder da', await seite.locator('[data-feld]').count() === VORHER + 5)
await tr.ctx.close()

// ══ 6. Am Telefon ══════════════════════════════════════════════════════════
console.log('\n=== 6. Am Telefon ===')
const tel = await sitzung('gf@kita-regenbogen.de', TELEFON)
await zuDenEinstellungen(tel.seite, 'company')
await tel.seite.locator('[data-kita="aktenfelder"]').scrollIntoViewIfNeeded().catch(() => {})
const breite = await tel.seite.locator('[data-feld]').evaluateAll(l => l.map(li => {
  const r = li.getBoundingClientRect()
  const knoepfe = Array.from(li.querySelectorAll('button')).map(b => Math.round(b.getBoundingClientRect().right))
  const name = (li.querySelector('[data-kita="feld-name"]')?.parentElement ?? li).getBoundingClientRect()
  return {
    rechts: Math.round(r.right), knoepfe, nameBreit: Math.round(name.width), nameUnten: Math.round(name.bottom),
    knopfOben: Math.round(Math.min(...Array.from(li.querySelectorAll('button')).map(b => b.getBoundingClientRect().top))),
  }
}))
check('Die Karte der Felder passt auf das Telefon: nichts ragt hinaus, „Ändern" und „Streichen" stehen ganz im Bild',
  await ueberbreit(tel.seite) <= 0 && breite.length === VORHER + 5 && breite.every(b => b.rechts <= 390 && b.knoepfe.every(k => k <= 390)), JSON.stringify(breite.slice(0, 2)))
check('… und sie stehen UNTER dem Feld, nicht daneben: Name und Beschreibung behalten die ganze Breite',
  breite.length > 0 && breite.every(b => b.knopfOben >= b.nameUnten && b.nameBreit >= 220), JSON.stringify(breite.slice(0, 2)))
await tel.seite.locator('[data-kita="aktenfelder"] [data-kita="feld-neu"]').click().catch(() => {})
await tel.seite.locator('[data-kita="feld-formular"] input[name="feld-besonders"]').check().catch(() => {})
check('Das Formular auch — mit aufgeklappter Frage nach der Grundlage',
  await ueberbreit(tel.seite) <= 0 && await tel.seite.locator('[data-kita="feld-formular"] input[name="feld-grundlage"]').count() === 2
    && (schlecht = await unlesbar(tel.seite, '[data-kita="aktenfelder"]')).length === 0, schlecht.join(' · '))
await bildVon(tel.seite.locator('[data-kita="aktenfelder"]'), '07-telefon-felder')
await zurAkte(tel.seite, 'company', maxi)
const eng = await tel.seite.evaluate(() => {
  const d = document.querySelector('[role="dialog"]')
  if (!d) return { dialog: 9999, raus: -1, anzahl: 0, untereinander: false, datumBreit: 0 }   // keine Akte offen: durchfallen, nicht umfallen
  const dr = d.getBoundingClientRect()
  const felder = Array.from(document.querySelectorAll('[data-kita="angaben"] input, [data-kita="angaben"] select'))
  const datum = document.querySelector('[data-kita="angaben"] input[name^="einwilligung-"]')?.getBoundingClientRect()
  const text = datum && document.querySelector('[data-kita="angaben"] input[name^="einwilligung-"]').closest('[data-angabe]')?.querySelector('input[type="text"]')?.getBoundingClientRect()
  return {
    dialog: d.scrollWidth - d.clientWidth, raus: felder.filter(f => f.getBoundingClientRect().right > dr.right - 19).length, anzahl: felder.length,
    // Am Telefon steht der Tag der Einwilligung UNTER dem Eintrag, nicht daneben.
    untereinander: !!datum && !!text && datum.top >= text.bottom, datumBreit: datum ? Math.round(datum.width) : 0,
  }
})
check('Die weiteren Angaben in der Akte passen auf das Telefon — und der Tag der Einwilligung steht UNTER dem Eintrag, breit genug zum Lesen',
  await ueberbreit(tel.seite) <= 0 && eng.dialog <= 0 && eng.raus === 0 && eng.anzahl === 6 && eng.untereinander && eng.datumBreit >= 250, JSON.stringify(eng))
await tel.seite.locator('[data-kita="angaben"]').scrollIntoViewIfNeeded().catch(() => {})
await bildDialog(tel.seite, '08-telefon-akte')
await akteZu(tel.seite)
await tel.ctx.close()
await lt.ctx.close()

// ══ Schluss ════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
check('Auf keiner der Seiten ist ein Fehler im Browser aufgetreten', ausnahmen.length === 0, ausnahmen.slice(0, 3).join(' · '))
await browser.close()
await endzustand()
check('Endzustand: Edition aus, kein Feld und kein Eintrag dieser Prüfung, kein Haus, kein Kind, kein Konto',
  !(await prisma.customer.findUnique({ where: { id: A } })).kitaEdition
    && await prisma.kitaAktenfeld.count({ where: { customerId: A } }) === VORHER
    && await prisma.kindAktenwert.count({ where: { kindId: { in: [anton, berta, maxi, gerd, heidi] } } }) === 0
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { locationId: H1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fail ? 1 : 0)
