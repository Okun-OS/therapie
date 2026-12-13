// Nachweis (Browser) §305–§308: der Eltern-Bereich und was die Einrichtung
// davon sieht.
//
//     node pruefungen/browser/kita-eltern.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `ab-kita-eltern` NICHT ZEIGEN KANN
// Die Schnittstellen sind dort bewiesen. Hier geht es um das, was ein Mensch
// auf dem Bildschirm vorfindet — mit einem echten Browser, in der Breite
// eines Telefons:
//
//   • Die Einladung führt in drei Schritten zum eigenen Kind, ohne dass die
//     Seite verrät, um welches Kind es geht, bevor der Zugang steht.
//   • Eltern stehen nie im Rahmen der Beschäftigten: keine Leiste, kein
//     Chat, keine Glocke — auch nicht, wenn sie eine Adresse von Hand
//     eintippen.
//   • „Ist angekommen" zeigt den Eltern ehrlich: gemeldet, noch nicht
//     bestätigt. Bei der Fachkraft steht das Kind ganz oben, mit zwei
//     Antworten.
//   • Eine Abholperson einzutragen verlangt das Kennwort; ein falsches
//     bleibt nicht im Feld stehen. Danach steht dort „wartet auf die
//     Bestätigung" — und bei der Leitung ein Hinweis, der zur Akte führt.
//   • Die Erzieherin mit eigenem Kind findet den Weg unter „Ich" und kommt
//     von dort wieder „Zur Arbeit".
//
// DIE DREI REGELN
// Eigener Ausgangszustand (Fachkräfte, Dienst, Kinder, Kontakte legt die
// Prüfung an; den Zugang der Mutter legt sie über die echte Einladungsseite
// an), nichts Gedeckeltes zählen (genaue Texte und Zustände), jede Fähigkeit
// mit Gegenprobe.
//
// WAS SIE MISST, STATT ES ZU LESEN
// Die erste Fassung dieser Prüfung war grün — und auf den Bildschirmfotos
// standen vier Fehler, die ein Mensch sofort sieht:
//
//   • zwei Knöpfe in Weiß auf Weiß (die Antworten auf „nicht erschienen"),
//   • der Name des Kindes abgeschnitten („Mia Elternbro…") an der Stelle, an
//     der die Fachkraft bestätigt, welches Kind vor ihr steht,
//   • die Antwort der Eltern abgeschnitten — sie stand im Text der Seite,
//     aber nicht auf dem Bildschirm,
//   • ein Knopf, dessen Beschriftung am Telefon in zwei Zeilen umbrach.
//
// Alle vier hat die Prüfung übersehen, weil sie den TEXT der Seite las und
// Elemente ZÄHLTE. Text steht auch dann da, wenn man ihn nicht sehen kann.
// Deshalb misst sie jetzt: den Kontrast jedes Knopfs (`unlesbar`), ob etwas
// abgeschnitten ist (`abgeschnitten`) und ob eine Beschriftung umbricht
// (`zeilen`) — jeweils mit einer Gegenprobe, dass die Messung anschlägt.
//
// WAS SIE NICHT PRÜFEN KANN
// Den Verweis aus der E-Mail: In der Datenbank steht nur sein Hash. Die
// Prüfung setzt deshalb den Hash eines eigenen Schlüssels ein und öffnet die
// Einladungsseite damit. Und ein echtes Telefon — das hier ist ein Browser
// in Telefonbreite.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER   // Ordner für Bildschirmfotos, wenn gewünscht
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const A_ORT = 'demo-standort-kita2'
const F = 'eltern-browser-fachkraft'           // im Dienst in Gruppe 1
const E = 'eltern-browser-erzieherin'          // Erzieherin — und Mutter von Lina
const MAIL = {
  f: 'eltern-browser-f@pruefung.test',
  e: 'eltern-browser-e@pruefung.test',
  mutter: 'eltern-browser-mutter@pruefung.test',
}
const NAME = 'Elternbrowserkind'
const PASSWORT = 'Eltern-Browser-2026!'

let ok = 0, fail = 0
const check = (name, wahr, info = '') => {
  console.log(`  ${wahr ? '✓ PASS' : '✗ FAIL'}  ${name}${info ? `\n           ${info}` : ''}`)
  wahr ? ok++ : fail++
}

async function anmelden(email, passwort = 'Test1234!') {
  const r = await fetch(`${BASIS}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: passwort }),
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
const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => {
  const x = ((m % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
const tagPlus = (tag, n) =>
  new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const hashVon = schluessel =>
  createHash('sha256').update(`eltern-einladung:${schluessel}`).digest('hex')

// ══ Ausgangszustand ════════════════════════════════════════════════════════
async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { nachname: NAME }, select: { id: true },
  })).map(k => k.id)
  for (const m of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[m].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { customerId: A } })
  await prisma.kitaStandort.deleteMany({ where: { customerId: A } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: { in: [F, E] } } })
  await prisma.timeLog.deleteMany({ where: { employeeId: { in: [F, E] } } })
  await prisma.user.deleteMany({ where: { email: { in: Object.values(MAIL) } } })
  await prisma.employee.deleteMany({ where: { id: { in: [F, E] } } })
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
}
/** Der feste Endzustand: nichts von dieser Prüfung, die Edition aus. */
async function endzustand() {
  await wegraeumen()
  await prisma.customer.updateMany({ where: { id: A }, data: { kitaEdition: false } })
}
let abgebrochen = false
for (const ereignis of ['uncaughtException', 'unhandledRejection']) {
  process.on(ereignis, async fehler => {
    if (abgebrochen) return
    abgebrochen = true
    console.error(`\n✗ Die Prüfung ist abgebrochen: ${fehler?.stack ?? fehler}`)
    await endzustand().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    await prisma.$disconnect().catch(() => undefined)
    process.exit(1)
  })
}
await wegraeumen()

const [g1] = await prisma.planningUnit.findMany({
  where: { locationId: A_ORT, type: 'gruppe' }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
})
const schicht = await prisma.shift.findFirst({ where: { locationId: A_ORT } })
if (!g1 || !schicht) { console.error('Testdaten fehlen (`npm run seed:kita`?)'); process.exit(1) }

const hash = await bcrypt.hash('Test1234!', 4)
for (const [id, mail, name] of [[F, MAIL.f, 'Browser Fachkraft Dienst'], [E, MAIL.e, 'Browser Erzieherin Mutter']]) {
  await prisma.employee.create({
    data: {
      id, name, email: mail, role: 'Erzieherin', position: 'Erzieherin',
      weeklyHours: 39, joinedAt: '2024-01-01', locationId: A_ORT, customerId: A,
    },
  })
  await prisma.user.create({
    data: { email: mail, name, role: 'employee', passwordHash: hash, employeeId: id, locationId: A_ORT, customerId: A },
  })
}

const okun = await anmelden('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const leitung = await anmelden('leitung@kita-regenbogen.de')
const lage = (await sende(leitung, '/api/kita/uebersicht', 'GET')).body
const tag = lage.tag, jetzt = lage.jetzt
const j = min(jetzt)

/*
 * In diesem Haus ist die Hervorhebung „nicht erschienen" zunächst AUS — sonst
 * hinge alles Folgende an der Tageszeit. Abschnitt 7 stellt sie so, dass sie
 * zu jeder Uhrzeit greift.
 */
await sende(leitung, '/api/kita/einstellungen', 'PATCH', { nichtErschienen: { locationId: A_ORT, an: false } })

const kind = async vorname => (await sende(leitung, '/api/kita/kinder', 'POST', {
  locationId: A_ORT, vorname, nachname: NAME, betreuungVon: tagPlus(tag, -400), unitId: g1.id,
})).body.kind.id
const kontakt = async (kindId, daten) =>
  (await sende(leitung, `/api/kita/kinder/${kindId}/kontakte`, 'POST', daten)).body.kontakt.id
const mia = await kind('Mia')
const ben = await kind('Ben')
const lina = await kind('Lina')
const mutterMia = await kontakt(mia, { name: 'Aylin Browsermutter', verhaeltnis: 'Mutter', sorgeberechtigt: true })
const mutterBen = await kontakt(ben, { name: 'Aylin Browsermutter', verhaeltnis: 'Mutter', sorgeberechtigt: true })
await kontakt(mia, {
  name: 'Gerda Browseroma', verhaeltnis: 'Großmutter', abholberechtigt: true,
  abholenVon: tagPlus(tag, -10), abholenBis: tagPlus(tag, 100),
})
const mutterLina = await kontakt(lina, { name: 'Browser Erzieherin Mutter', verhaeltnis: 'Mutter', sorgeberechtigt: true })
// Die Erzieherin ist schon mit ihrem Kind verknüpft — ihr Konto bleibt das einer Beschäftigten.
await prisma.kindKontakt.update({
  where: { id: mutterLina },
  data: { userId: (await prisma.user.findUnique({ where: { email: MAIL.e } })).id },
})
// Die Fachkraft: im Dienst in Gruppe 1 und eingestempelt.
await prisma.scheduleEntry.create({
  data: {
    employeeId: F, shiftId: schicht.id, date: tag, locationId: A_ORT, gruppe: g1.id,
    startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120),
  },
})
await prisma.timeLog.create({
  data: { employeeId: F, date: tag, clockIn: jetzt, clockInAt: new Date(), locationId: A_ORT },
})
console.log(`Ausgangszustand: Edition an, 3 Kinder in ${g1.name}, eine Fachkraft im Dienst\n`)

// ══ Browser ════════════════════════════════════════════════════════════════
const browser = await chromium.launch({ args: ['--no-sandbox'] })
if (BILDER) mkdirSync(BILDER, { recursive: true })

const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: BILDER ? 2 : 1, isMobile: true, hasTouch: true }
const RECHNER = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: BILDER ? 2 : 1 }

async function fenster(telefon) {
  const ctx = await browser.newContext(telefon ? TELEFON : RECHNER)
  await ctx.addInitScript(() => {
    localStorage.setItem('okun_whats_new_v2_location_model', '1')
    for (const r of ['employee', 'admin', 'company', 'okun']) {
      localStorage.setItem(`okun_tour_done_v6:${r}`, '1')
    }
  })
  return { ctx, seite: await ctx.newPage() }
}
/** Über die Anmeldeseite anmelden — bis zu drei Anläufe (Begründung in `kita-edition.mjs`). */
async function einloggen(seite, email, passwort = 'Test1234!') {
  for (let anlauf = 1; anlauf <= 3; anlauf++) {
    if (!seite.url().includes('/login')) await seite.goto(`${BASIS}/login`, { waitUntil: 'domcontentloaded' })
    await seite.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
    await seite.waitForTimeout(2000)
    await seite.fill('input[type="email"]', email)
    await seite.fill('input[type="password"]', passwort)
    await seite.click('button[type="submit"]', { force: true })
    await seite.waitForFunction(() => !location.pathname.startsWith('/login'), { timeout: 20000 }).catch(() => {})
    if (!seite.url().includes('/login')) break
  }
  await seite.waitForTimeout(1500)
  return !seite.url().includes('/login')
}
async function sitzung(email, telefon = false, passwort = 'Test1234!') {
  const f = await fenster(telefon)
  if (!(await einloggen(f.seite, email, passwort))) {
    console.log(`\n✗ Die Anmeldung von ${email} ist nicht durchgegangen — nichts gemessen.`)
    await browser.close(); await endzustand(); await prisma.$disconnect(); process.exit(1)
  }
  return f
}
const oeffne = async (seite, pfad, warteAuf) => {
  await seite.goto(`${BASIS}${pfad}`, { waitUntil: 'domcontentloaded' })
  if (warteAuf) await seite.waitForSelector(warteAuf, { timeout: 30000 }).catch(() => {})
  await seite.waitForTimeout(800)
}
const text = seite => seite.innerText('body')
const bild = async (seite, name) => {
  if (BILDER) await seite.screenshot({ path: `${BILDER}/${name}.png`, fullPage: true })
}
const pfad = seite => new URL(seite.url()).pathname

/**
 * Knöpfe und Verweise, deren Schrift sich vom Grund nicht abhebt (unter
 * 3 : 1). Gemessen wird die gerechnete Schriftfarbe gegen den ersten nicht
 * durchsichtigen Grund darunter. Ausgegraute Knöpfe (gesperrt) zählen nicht —
 * die sollen blass sein.
 */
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
      const text = el.innerText.trim()
      const stil = getComputedStyle(el)
      if (r.width === 0 || r.height === 0 || !text) continue
      if (stil.visibility === 'hidden' || Number(stil.opacity) < 0.6 || el.disabled) continue
      const schrift = farbe(stil.color)
      if (!schrift) continue
      const a = hell(schrift.rgb), b = hell(grund(el))
      const k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      if (k < 3) schlecht.push(`„${text.slice(0, 28)}" ${k.toFixed(1)} : 1`)
    }
  }
  return schlecht
}, wo)
/** Ist der Text dieses Elements breiter als sein Platz — also mit „…" gekürzt? */
const abgeschnitten = locator => locator.evaluate(el => el.scrollWidth > el.clientWidth + 1)
/**
 * In wie vielen Zeilen steht die Beschriftung dieses Elements?
 *
 * Gemessen wird nur der TEXT, nicht das Symbol daneben: Das sitzt ein paar
 * Pixel höher oder tiefer als die Schrift und zählte in der ersten Fassung
 * dieser Messung als eigene Zeile — die Prüfung meldete zwei Zeilen bei
 * einem Knopf, der einzeilig war. Zwei Textstücke gelten als dieselbe Zeile,
 * wenn sie sich in der Höhe überlappen.
 */
const zeilen = locator => locator.evaluate(el => {
  const stuecke = []
  const lauf = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  for (let k = lauf.nextNode(); k; k = lauf.nextNode()) {
    if (!k.textContent.trim()) continue
    const bereich = document.createRange()
    bereich.selectNodeContents(k)
    for (const r of bereich.getClientRects()) if (r.width > 1) stuecke.push([r.top, r.bottom])
  }
  stuecke.sort((a, b) => a[0] - b[0])
  let anzahl = 0, unten = -Infinity
  for (const [oben, ende] of stuecke) {
    if (oben >= unten - 2) anzahl++          // beginnt unter der bisherigen Zeile
    unten = Math.max(unten, ende)
  }
  return anzahl
})
/** Passt die Seite in die Breite des Telefons — oder lässt sie sich seitlich schieben? */
const ueberbreit = seite => seite.evaluate(() =>
  document.documentElement.scrollWidth - document.documentElement.clientWidth)
let t

// ── 1. Die Leitung lädt ein ────────────────────────────────────────────────
console.log('=== 1. Die Leitung lädt die Mutter ein ===')
const lt = await sitzung('leitung@kita-regenbogen.de')
await oeffne(lt.seite, '/admin/kita', '[data-kita="uebersicht"]')
await lt.seite.locator('[data-kita-reiter="kinder"]').click()
await lt.seite.waitForSelector('[data-kita="kinder"]', { timeout: 20000 })
await lt.seite.locator(`[data-kita="kinder"] [data-kind="${mia}"]`).click()
await lt.seite.waitForSelector('[data-kita="kontakte"]', { timeout: 20000 })
const karte = id => lt.seite.locator(`[data-kontakt="${id}"]`)
check('In der Akte steht bei der Mutter: kein Eltern-Zugang — mit dem Weg, einen einzuladen',
  await karte(mutterMia).locator('[data-kita="elternzugang"]').getAttribute('data-zugang') === 'keiner'
    && await karte(mutterMia).locator('[data-kita="zugang-einladen"]').count() === 1)
check('GEGENPROBE: Bei der Großmutter mit Vollmacht steht dieser Weg nicht',
  await lt.seite.locator('[data-kontakt]', { hasText: 'Gerda Browseroma' })
    .locator('[data-kita="elternzugang"]').count() === 0)

await karte(mutterMia).locator('[data-kita="zugang-einladen"]').click()
await karte(mutterMia).locator('input[name="zugang-email"]').fill('keine-adresse')
await karte(mutterMia).locator('[data-kita="zugang-senden"]').click()
await lt.seite.waitForTimeout(1200)
check('Eine Adresse ohne @ wird abgewiesen — mit Begründung, nichts ist gespeichert',
  /gültige E-Mail-Adresse/.test(await karte(mutterMia).innerText())
    && (await prisma.kindKontakt.findUnique({ where: { id: mutterMia } })).einladungHash === null)
await karte(mutterMia).locator('input[name="zugang-email"]').fill(MAIL.mutter)
await karte(mutterMia).locator('[data-kita="zugang-senden"]').click()
await lt.seite.waitForFunction(id =>
  document.querySelector(`[data-kontakt="${id}"] [data-kita="elternzugang"]`)?.getAttribute('data-zugang') === 'eingeladen',
mutterMia, { timeout: 20000 }).catch(() => {})
t = await karte(mutterMia).innerText()
check('Nach dem Einladen steht dort: eingeladen an diese Adresse, gültig bis …',
  await karte(mutterMia).locator('[data-kita="elternzugang"]').getAttribute('data-zugang') === 'eingeladen'
    && t.includes(MAIL.mutter) && /gilt bis \d{2}\.\d{2}\.\d{4}/.test(t), t.replace(/\n/g, ' ').slice(-170))
check('Die Seite der Leitung zeigt den Verweis aus der E-Mail nirgends',
  !(await lt.seite.content()).includes('/eltern/einladung/'))
await bild(lt.seite, '1-leitung-eingeladen')

// ── 2. Die Einladung annehmen ──────────────────────────────────────────────
console.log('\n=== 2. Die Mutter nimmt die Einladung an (Telefon) ===')
const schluessel = randomBytes(32).toString('base64url')
await prisma.kindKontakt.update({ where: { id: mutterMia }, data: { einladungHash: hashVon(schluessel) } })
const mu = await fenster(true)
await oeffne(mu.seite, `/eltern/einladung/${randomBytes(32).toString('base64url')}`, '[data-eltern="einladung-fehler"]')
check('Ein Verweis, den es nicht gibt, zeigt eine verständliche Seite — kein Formular',
  await mu.seite.locator('[data-eltern="einladung-fehler"]').count() === 1
    && await mu.seite.locator('input[type="password"]').count() === 0)

await oeffne(mu.seite, `/eltern/einladung/${schluessel}`, '[data-eltern="einladung-annehmen"]')
t = await text(mu.seite)
check('Die Einladung nennt die Einrichtung und die eingeladene Adresse',
  /lädt Sie ein/.test(t) && (await mu.seite.locator('[data-eltern="einladung-email"]').innerText()).includes(MAIL.mutter))
check('… aber KEIN Kind — weder Mia noch den Nachnamen',
  !t.includes('Mia') && !t.includes(NAME))
check('Die Seite passt in die Breite des Telefons',
  await ueberbreit(mu.seite) <= 1, `${await ueberbreit(mu.seite)} px zu breit`)
await bild(mu.seite, '2-einladung')

await mu.seite.fill('input[name="einladung-passwort"]', 'kurz')
await mu.seite.fill('input[name="einladung-nochmal"]', 'kurz')
await mu.seite.locator('[data-eltern="einladung-annehmen"]').click()
await mu.seite.waitForSelector('[data-eltern="einladung-meldung"]', { timeout: 15000 }).catch(() => {})
check('Ein schwaches Kennwort wird abgewiesen — die Seite sagt, was fehlt, und es entsteht kein Konto',
  await mu.seite.locator('[data-eltern="einladung-meldung"]').count() === 1
    && !(await prisma.user.findUnique({ where: { email: MAIL.mutter } })))
await mu.seite.fill('input[name="einladung-passwort"]', PASSWORT)
await mu.seite.fill('input[name="einladung-nochmal"]', PASSWORT + 'x')
await mu.seite.locator('[data-eltern="einladung-annehmen"]').click()
await mu.seite.waitForTimeout(800)
check('Zwei verschiedene Kennwörter: abgewiesen, ohne dass etwas gesendet wird',
  /stimmen nicht überein/.test(await text(mu.seite)) && !(await prisma.user.findUnique({ where: { email: MAIL.mutter } })))
await mu.seite.fill('input[name="einladung-nochmal"]', PASSWORT)
await mu.seite.locator('[data-eltern="einladung-annehmen"]').click()
await mu.seite.waitForSelector('[data-eltern="kinder"]', { timeout: 30000 }).catch(() => {})
await mu.seite.waitForTimeout(800)
const kontoMutter = await prisma.user.findUnique({ where: { email: MAIL.mutter } })
check('Mit einem guten Kennwort steht die Mutter sofort bei ihrem Kind',
  pfad(mu.seite) === '/eltern' && await mu.seite.locator(`[data-eltern-kind="${mia}"]`).count() === 1
    && kontoMutter?.role === 'sorgeberechtigt', pfad(mu.seite))

// ── 3. Der Eltern-Bereich ──────────────────────────────────────────────────
console.log('\n=== 3. Was Eltern sehen — und was nicht ===')
t = await text(mu.seite)
check('Sie sieht Mia — und nur Mia: kein Ben, keine Lina',
  t.includes(`Mia ${NAME}`) && !t.includes('Ben') && !t.includes('Lina')
    && await mu.seite.locator('[data-eltern-kind]').count() === 1)
check('Der Stand: „Noch nicht da", mit den beiden Wegen',
  await mu.seite.locator(`[data-eltern-kind="${mia}"]`).getAttribute('data-stand') === 'erwartet'
    && await mu.seite.locator('[data-eltern="ist-da"]').count() === 1
    && await mu.seite.locator('[data-eltern="abmelden"]').count() === 1)
check('Sie sieht, wer abholen darf — die Großmutter, und sich selbst als „das sind Sie"',
  t.includes('Gerda Browseroma') && t.includes('das sind Sie'))
check('Der Rahmen ist der der Eltern: unten „Meine Kinder" und „Konto"',
  await mu.seite.locator('[data-eltern="rahmen"]').count() === 1
    && /Meine Kinder/.test(await mu.seite.locator('nav[aria-label="Eltern-Bereich"]').innerText())
    && /Konto/.test(await mu.seite.locator('nav[aria-label="Eltern-Bereich"]').innerText()))
check('GEGENPROBE: Von der Leiste der Beschäftigten ist nichts da — kein Punkt, kein Chat, keine Glocke',
  await mu.seite.locator('[data-dock-slot]').count() === 0
    && !/Dienstplan|Nachrichten|Stempel/.test(t))
check('Die Seite passt in die Breite des Telefons',
  await ueberbreit(mu.seite) <= 1, `${await ueberbreit(mu.seite)} px zu breit`)
check('Jeder Knopf auf der Seite ist lesbar — keine Schrift, die im Grund verschwindet',
  (await unlesbar(mu.seite)).length === 0, (await unlesbar(mu.seite)).join(', '))
/*
 * GEGENPROBE zur Messung selbst: ein Knopf in Weiß auf Weiß, in die Seite
 * gestellt — genau der Fehler, den die erste Fassung übersehen hat. Schlägt
 * die Messung hier nicht an, beweist „keine unlesbaren Knöpfe" nichts.
 */
await mu.seite.evaluate(() => {
  const k = document.createElement('button')
  k.id = 'pruef-weiss-auf-weiss'
  k.textContent = 'Unsichtbar'
  k.style.cssText = 'color:#fff;background:#fff;padding:8px'
  document.querySelector('[data-eltern="kinder"]').appendChild(k)
})
check('GEGENPROBE: Einen Knopf in Weiß auf Weiß findet die Messung',
  (await unlesbar(mu.seite)).some(x => x.includes('Unsichtbar')), (await unlesbar(mu.seite)).join(', '))
await mu.seite.evaluate(() => document.getElementById('pruef-weiss-auf-weiss')?.remove())
check('Die beiden Hauptknöpfe stehen je in EINER Zeile — auch in Telefonbreite',
  await zeilen(mu.seite.locator('[data-eltern="ist-da"]')) === 1
    && await zeilen(mu.seite.locator(`[data-eltern-kind="${mia}"] [data-eltern="abmelden"]`)) === 1,
  `${await zeilen(mu.seite.locator('[data-eltern="ist-da"]'))} und ${await zeilen(mu.seite.locator(`[data-eltern-kind="${mia}"] [data-eltern="abmelden"]`))} Zeilen`)
check('GEGENPROBE: Die Messung erkennt einen Umbruch — derselbe Knopf, künstlich verengt',
  await (async () => {
    const knopf = mu.seite.locator('[data-eltern="ist-da"]')
    await knopf.evaluate(el => { el.style.width = '56px'; el.style.height = 'auto' })
    const umbrochen = await zeilen(knopf)
    await knopf.evaluate(el => { el.style.width = ''; el.style.height = '' })
    return umbrochen >= 2 && await zeilen(knopf) === 1
  })())
await bild(mu.seite, '3-meine-kinder')

for (const fremd of ['/employee', '/admin', '/company', '/okun', '/account', '/account/security', '/funde', '/employee/gruppe', '/admin/kita']) {
  await mu.seite.goto(`${BASIS}${fremd}`, { waitUntil: 'domcontentloaded' })
  await mu.seite.waitForFunction(() => location.pathname === '/eltern', { timeout: 20000 }).catch(() => {})
  await mu.seite.waitForTimeout(300)
  const gelandet = pfad(mu.seite)
  const leiste = await mu.seite.locator('[data-dock-slot]').count()
  if (gelandet !== '/eltern' || leiste > 0) {
    check(`Tippt sie ${fremd} von Hand ein, landet sie wieder in ihrem Bereich`, false, `gelandet auf ${gelandet}, ${leiste} Leistenpunkte`)
  }
}
check('Neun Adressen der Beschäftigten von Hand eingetippt: Jedes Mal landet sie wieder bei „Meine Kinder"',
  pfad(mu.seite) === '/eltern' && await mu.seite.locator('[data-dock-slot]').count() === 0)

// ── 4. Melden und bestätigen ───────────────────────────────────────────────
console.log('\n=== 4. „Ist angekommen" — und was die Fachkraft sieht ===')
await oeffne(mu.seite, '/eltern', '[data-eltern="kinder"]')
await mu.seite.locator('[data-eltern="ist-da"]').click()
await mu.seite.waitForFunction(id =>
  document.querySelector(`[data-eltern-kind="${id}"]`)?.getAttribute('data-stand') === 'gemeldet',
mia, { timeout: 20000 }).catch(() => {})
t = await mu.seite.locator(`[data-eltern-kind="${mia}"]`).innerText()
check('Nach dem Tipp steht dort ehrlich: gemeldet — die Gruppe bestätigt noch',
  /gemeldet — die Gruppe bestätigt noch/.test(t) && !/Ist da — seit/.test(t), t.replace(/\n/g, ' ').slice(0, 150))
check('… mit dem Weg, die eigene Meldung zurückzunehmen',
  await mu.seite.locator('[data-eltern="meldung-zurueck"]').count() === 1)
await bild(mu.seite, '4-gemeldet')

const fk = await sitzung(MAIL.f, true)
await oeffne(fk.seite, '/employee/gruppe', '[data-kita="liste"]')
const abschnitt = name => fk.seite.locator(`[data-abschnitt="${name}"]`)
const zahl = async name => Number(await fk.seite.locator(`[data-kita="zahl-${name}"]`).innerText())
check('Bei der Fachkraft steht Mia ganz oben: „Von den Eltern gemeldet"',
  await abschnitt('gemeldet').count() === 1 && (await abschnitt('gemeldet').innerText()).includes(`Mia ${NAME}`)
    && await fk.seite.locator('[data-abschnitt]').first().getAttribute('data-abschnitt') === 'gemeldet')
check('… NICHT unter „Da": Die Zahl der Anwesenden ist 0',
  await zahl('da') === 0 && await abschnitt('da').count() === 0)
check('… mit zwei Antworten: „Ist da" und „Nicht da"',
  await fk.seite.locator(`[data-kind="${mia}"] [data-kita="eltern-bestaetigen"]`).count() === 1
    && await fk.seite.locator(`[data-kind="${mia}"] [data-kita="eltern-ablehnen"]`).count() === 1)
check('Der NAME des Kindes ist dabei ganz zu lesen — nicht mit „…" gekürzt',
  !(await abgeschnitten(fk.seite.locator(`[data-kind="${mia}"] [data-kita="kindname"]`)))
    && (await fk.seite.locator(`[data-kind="${mia}"] [data-kita="kindname"]`).innerText()) === `Mia ${NAME}`)
check('GEGENPROBE: Die Messung erkennt einen gekürzten Namen — in einer gewöhnlichen Zeile, künstlich verengt',
  await (async () => {
    const name = fk.seite.locator(`[data-kind="${ben}"] [data-kita="kindname"]`)
    await name.evaluate(el => { el.style.width = '40px' })
    const gekuerzt = await abgeschnitten(name)
    await name.evaluate(el => { el.style.width = '' })
    return gekuerzt && !(await abgeschnitten(name))
  })())
check('Auch bei der Fachkraft ist jeder Knopf lesbar',
  (await unlesbar(fk.seite, '[data-kita="liste"]')).length === 0, (await unlesbar(fk.seite, '[data-kita="liste"]')).join(', '))
check('Solange die Meldung offen ist, lässt sich nicht durchzählen — und die Seite sagt, warum',
  await fk.seite.locator('[data-kita="bestaetigen"]').isDisabled()
    && /Erst klären, dann durchzählen/.test(await fk.seite.locator('[data-kita="erst-klaeren"]').innerText()))
await bild(fk.seite, '4-fachkraft-gemeldet')

await fk.seite.locator(`[data-kind="${mia}"] [data-kita="eltern-bestaetigen"]`).click()
await fk.seite.waitForFunction(id =>
  document.querySelector(`[data-kind="${id}"]`)?.getAttribute('data-stand') === 'da', mia, { timeout: 20000 }).catch(() => {})
check('Ein Tipp auf „Ist da": Mia steht unter „Da", die Zahl ist 1',
  await zahl('da') === 1 && (await abschnitt('da').innerText()).includes(`Mia ${NAME}`)
    && await abschnitt('gemeldet').count() === 0)
check('GEGENPROBE: Jetzt lässt sich durchzählen',
  !(await fk.seite.locator('[data-kita="bestaetigen"]').isDisabled())
    && await fk.seite.locator('[data-kita="erst-klaeren"]').count() === 0)

await oeffne(mu.seite, '/eltern', '[data-eltern="kinder"]')
t = await mu.seite.locator(`[data-eltern-kind="${mia}"]`).innerText()
check('Die Mutter sieht jetzt: „Ist da — seit …" — und kann nichts mehr zurücknehmen',
  /Ist da — seit \d{2}:\d{2}/.test(t) && await mu.seite.locator('[data-eltern="meldung-zurueck"]').count() === 0,
  t.replace(/\n/g, ' ').slice(0, 120))

// ── 5. Abmelden ────────────────────────────────────────────────────────────
console.log('\n=== 5. Abmelden ===')
await mu.seite.locator(`[data-eltern-kind="${mia}"] [data-eltern="abmelden"]`).click()
await mu.seite.waitForSelector('[data-eltern="abmeldeformular"]', { timeout: 15000 })
await mu.seite.getByRole('button', { name: 'Morgen', exact: true }).click()
check('„Morgen" setzt beide Daten auf morgen',
  await mu.seite.inputValue('input[name="abmelden-von"]') === tagPlus(tag, 1)
    && await mu.seite.inputValue('input[name="abmelden-bis"]') === tagPlus(tag, 1))
check('Beim Grund steht, wer ihn sieht — und dass er freiwillig ist',
  /freiwillig/.test(await mu.seite.locator('[data-eltern="abmeldeformular"]').innerText())
    && /sehen die Fachkräfte der Gruppe und die Leitung/.test(await mu.seite.locator('[data-eltern="abmeldeformular"]').innerText()))
await mu.seite.locator('[data-eltern="abmelden-senden"]').click()
await mu.seite.waitForSelector('[data-eltern="abmeldungen"]', { timeout: 20000 }).catch(() => {})
const morgenKurz = tagPlus(tag, 1).split('-').reverse().join('.')
check('Die Abmeldung steht bei Mia — mit dem Datum von morgen',
  (await mu.seite.locator('[data-eltern="abmeldungen"]').innerText()).includes(morgenKurz)
    && await prisma.kindAbwesenheit.count({ where: { kindId: mia, von: tagPlus(tag, 1), gemeldetVon: kontoMutter.id } }) === 1)
check('… und oben steht die Bestätigung in einem Satz',
  (await mu.seite.locator('[data-eltern="meldung"]').innerText()).includes(`Mia ist am ${morgenKurz} abgemeldet`))

// ── 6. Eine Abholperson eintragen ──────────────────────────────────────────
console.log('\n=== 6. Abholperson eintragen — mit Kennwort, und sie gilt noch nicht ===')
await mu.seite.locator(`[data-eltern-kind="${mia}"] [data-eltern="abholer-hinzu"]`).click()
await mu.seite.waitForSelector('[data-eltern="abholformular"]', { timeout: 15000 })
check('Ohne Namen und Kennwort lässt sich nicht absenden',
  await mu.seite.locator('[data-eltern="abholer-senden"]').isDisabled())
check('Das Formular sagt vorher, dass die Einrichtung bestätigen muss',
  /gilt erst, wenn die Einrichtung sie bestätigt hat/.test(await mu.seite.locator('[data-eltern="abholformular"]').innerText()))
check('Im Formular ist jeder Knopf lesbar, und es passt in die Breite des Telefons',
  (await unlesbar(mu.seite, '[role="dialog"]')).length === 0 && await ueberbreit(mu.seite) <= 1,
  (await unlesbar(mu.seite, '[role="dialog"]')).join(', '))
await mu.seite.fill('input[name="abholer-name"]', 'Selma Browsertante')
await mu.seite.fill('input[name="abholer-verhaeltnis"]', 'Tante')
await mu.seite.fill('input[name="abholer-passwort"]', 'Falsches-Kennwort-1!')
await mu.seite.locator('[data-eltern="abholer-senden"]').click()
await mu.seite.waitForSelector('[data-eltern="abholer-fehler"]', { timeout: 15000 }).catch(() => {})
check('Mit dem falschen Kennwort: abgewiesen, nichts eingetragen',
  /Kennwort stimmt nicht/.test(await mu.seite.locator('[data-eltern="abholer-fehler"]').innerText())
    && await prisma.kindKontakt.count({ where: { eingetragenVon: kontoMutter.id } }) === 0)
check('… das falsche Kennwort steht nicht mehr im Feld, der Rest der Eingabe schon',
  await mu.seite.inputValue('input[name="abholer-passwort"]') === ''
    && await mu.seite.inputValue('input[name="abholer-name"]') === 'Selma Browsertante')
await mu.seite.fill('input[name="abholer-passwort"]', PASSWORT)
await mu.seite.locator('[data-eltern="abholer-senden"]').click()
await mu.seite.waitForSelector('[data-eltern="wartet"]', { timeout: 20000 }).catch(() => {})
const tante = await prisma.kindKontakt.findFirst({ where: { eingetragenVon: kontoMutter.id } })
t = await mu.seite.locator(`[data-eltern-kontakt="${tante?.id}"]`).innerText().catch(() => '')
check('Mit dem richtigen Kennwort steht die Tante da — als „wartet auf die Bestätigung der Einrichtung"',
  tante?.status === 'gemeldet' && t.includes('Selma Browsertante') && /wartet auf die Bestätigung der Einrichtung/.test(t),
  t.replace(/\n/g, ' '))
check('Das Formular ist zu, und oben steht, was als Nächstes gilt',
  await mu.seite.locator('[data-eltern="abholformular"]').count() === 0
    && /gilt, sobald die Einrichtung sie bestätigt hat/.test(await mu.seite.locator('[data-eltern="meldung"]').innerText()))
await bild(mu.seite, '6-abholperson-wartet')

await oeffne(fk.seite, '/employee/gruppe', '[data-kita="liste"]')
await fk.seite.locator(`[data-kind="${mia}"] [data-kita="geht"]`).click()
await fk.seite.waitForSelector('[data-kita="kindblatt"]', { timeout: 15000 })
t = await fk.seite.locator('[data-kita="kindblatt"]').innerText()
check('Bei der Fachkraft steht die Tante NICHT unter denen, die Mia abholen dürfen',
  !t.includes('Selma Browsertante') && t.includes('Gerda Browseroma'))
await fk.seite.keyboard.press('Escape')

// Die Leitung sieht den Hinweis und bestätigt.
await oeffne(lt.seite, '/admin/kita', '[data-kita="uebersicht"]')
await lt.seite.waitForSelector('[data-kita="offene-eintragungen"]', { timeout: 20000 }).catch(() => {})
t = await lt.seite.locator('[data-kita="offene-eintragungen"]').innerText().catch(() => '')
check('In der Übersicht der Leitung steht: Für ein Kind wartet eine Abholperson — mit dem Kind, ohne den Namen der Tante',
  /wartet eine Abholperson auf Bestätigung/.test(t) && t.includes(`Mia ${NAME}`) && !t.includes('Browsertante'), t.replace(/\n/g, ' ').slice(0, 200))
await lt.seite.locator('[data-kita="eintragung-oeffnen"]').first().click()
await lt.seite.waitForSelector('[data-kita="eintragung-wartet"]', { timeout: 20000 }).catch(() => {})
check('Ein Tipp führt in Mias Akte — und die sagt OBEN, dass eine Eintragung wartet',
  await lt.seite.locator('[data-kita="akte-wartet"]').count() === 1
    && /Eine Abholperson wartet auf Bestätigung/.test(await lt.seite.locator('[data-kita="akte-wartet"]').innerText()))
const imBild = locator => locator.evaluate(el => {
  const r = el.getBoundingClientRect()
  return r.top >= 0 && r.bottom <= window.innerHeight
})
const wartetVorher = await imBild(lt.seite.locator(`[data-kontakt="${tante?.id}"] [data-kita="kontakt-bestaetigen"]`))
await lt.seite.locator('[data-kita="akte-wartet"]').click()
await lt.seite.waitForTimeout(1200)
check('„Zur Eintragung" holt sie ins Bild — vorher stand sie unter den Stammdaten außer Sicht',
  !wartetVorher && await imBild(lt.seite.locator(`[data-kontakt="${tante?.id}"] [data-kita="kontakt-bestaetigen"]`)),
  `vorher im Bild: ${wartetVorher}`)
check('Dort stehen „Bestätigen" und „Ablehnen"',
  await lt.seite.locator(`[data-kontakt="${tante?.id}"] [data-kita="kontakt-bestaetigen"]`).count() === 1
    && await lt.seite.locator(`[data-kontakt="${tante?.id}"] [data-kita="kontakt-ablehnen"]`).count() === 1)
await bild(lt.seite, '6-leitung-wartet')
await lt.seite.locator(`[data-kontakt="${tante?.id}"] [data-kita="kontakt-bestaetigen"]`).click()
await lt.seite.waitForFunction(id =>
  !document.querySelector(`[data-kontakt="${id}"] [data-kita="eintragung-wartet"]`), tante?.id, { timeout: 20000 }).catch(() => {})
check('Nach dem Bestätigen: Die Tante darf heute abholen',
  (await prisma.kindKontakt.findUnique({ where: { id: tante.id } })).status === 'bestaetigt'
    && /darf heute abholen/.test(await lt.seite.locator(`[data-kontakt="${tante.id}"]`).innerText()))
check('… und der Hinweis oben in der Akte ist weg',
  await lt.seite.locator('[data-kita="akte-wartet"]').count() === 0)

await oeffne(mu.seite, '/eltern', '[data-eltern="kinder"]')
t = await mu.seite.locator(`[data-eltern-kontakt="${tante.id}"]`).innerText()
check('Bei der Mutter steht jetzt: von der Einrichtung bestätigt — darf heute abholen',
  /von der Einrichtung bestätigt — darf heute abholen/.test(t), t.replace(/\n/g, ' '))
mu.seite.once('dialog', d => d.accept())
await mu.seite.locator(`[data-eltern-kontakt="${tante.id}"] [data-eltern="kontakt-zurueck"]`).click()
await mu.seite.waitForFunction(id => !document.querySelector(`[data-eltern-kontakt="${id}"]`), tante.id, { timeout: 20000 }).catch(() => {})
check('„Zurücknehmen" (mit Rückfrage): Die Tante steht nicht mehr da — und darf ab sofort nicht mehr abholen',
  await mu.seite.locator(`[data-eltern-kontakt="${tante.id}"]`).count() === 0
    && (await prisma.kindKontakt.findUnique({ where: { id: tante.id } })).status === 'widerrufen')
check('GEGENPROBE: Bei sich selbst und bei der Großmutter … die Mutter hat an sich selbst keinen solchen Knopf',
  await mu.seite.locator(`[data-eltern-kontakt="${mutterMia}"] [data-eltern="kontakt-zurueck"]`).count() === 0)

// ── 7. Nicht erschienen ────────────────────────────────────────────────────
console.log('\n=== 7. „Nicht erschienen": einstellen und antworten ===')
await oeffne(lt.seite, '/admin/kita', '[data-kita="uebersicht"]')
await lt.seite.locator('[data-kita-reiter="einstellungen"]').click()
await lt.seite.waitForSelector('[data-kita="einstellungen"]', { timeout: 20000 })
const schalter = name => lt.seite.locator(`[data-kita-schalter="${name}"]`)
check('Die Einstellungen zeigen den Stand des Hauses: Hervorhebung aus (so hat es die Prüfung gestellt)',
  await schalter('nicht-erschienen').getAttribute('aria-checked') === 'false')
check('Die Nachricht an die Eltern ist von Haus aus AUS — mit der Erklärung, was sie auslöst',
  await schalter('eltern-benachrichtigen').getAttribute('aria-checked') === 'false'
    && /Von Haus aus ausgeschaltet/.test(await lt.seite.locator('[data-kita="einstellungen"]').innerText()))
await schalter('nicht-erschienen').click()
await lt.seite.fill('input[name="karenz"]', '5')
await lt.seite.locator('[data-kita="einstellung-speichern"]').click()
await lt.seite.waitForSelector('[data-kita="einstellung-meldung"]', { timeout: 15000 }).catch(() => {})
check('Fünf Minuten Karenz: abgewiesen, mit den Grenzen',
  /zwischen 15 und 240 Minuten/.test(await lt.seite.locator('[data-kita="einstellung-meldung"]').innerText())
    && (await prisma.kitaStandort.findUnique({ where: { locationId: A_ORT } })).nichtErschienenAn === false)
await lt.seite.fill('input[name="karenz"]', '45')
check('Das Beispiel rechnet mit: ab 08:00 vereinbart → ab 08:45 nicht erschienen',
  /gilt ab 08:45 als nicht erschienen/.test(await lt.seite.locator('[data-kita="karenz-beispiel"]').innerText()))
await lt.seite.fill('input[name="hausuhrzeit"]', '00:00')
await lt.seite.locator('[data-kita="einstellung-speichern"]').click()
await lt.seite.waitForFunction(() => /Einstellungen gespeichert/.test(document.body.innerText), { timeout: 20000 }).catch(() => {})
let haus = await prisma.kitaStandort.findUnique({ where: { locationId: A_ORT } })
check('Gespeichert: an, 45 Minuten, ab 00:00 — und die Nachricht an die Eltern weiterhin aus',
  haus.nichtErschienenAn === true && haus.nichtErschienenKarenz === 45 && haus.nichtErschienenUhr === '00:00'
    && haus.nichtErschienenEltern === false, JSON.stringify(haus))
await oeffne(lt.seite, '/admin/kita', '[data-kita="uebersicht"]')
await lt.seite.locator('[data-kita-reiter="einstellungen"]').click()
await lt.seite.waitForSelector('[data-kita="einstellungen"]', { timeout: 20000 })
check('Nach dem Neuladen stehen dieselben Werte im Formular',
  await lt.seite.inputValue('input[name="karenz"]') === '45'
    && await schalter('nicht-erschienen').getAttribute('aria-checked') === 'true')
await bild(lt.seite, '7-einstellungen')

// Die Mutter bekommt Ben dazu — an ihm stellt die Einrichtung die Frage.
await prisma.kindKontakt.update({ where: { id: mutterBen }, data: { userId: kontoMutter.id } })
await oeffne(fk.seite, '/employee/gruppe', '[data-kita="liste"]')
check('Bei der Fachkraft steht Ben unter „Nicht erschienen" — erwartet seit 00:00, nicht abgemeldet',
  await abschnitt('nicht-erschienen').count() === 1
    && /Ben .*erwartet seit 00:00, nicht abgemeldet/s.test(await abschnitt('nicht-erschienen').innerText()))
check('GEGENPROBE: Mia ist da — sie steht nicht darunter',
  !(await abschnitt('nicht-erschienen').innerText()).includes('Mia'))
// Die Übersicht der Leitung löst den Lauf aus, der die Meldung anlegt.
await oeffne(lt.seite, '/admin/kita', '[data-kita="uebersicht"]')
await lt.seite.waitForSelector('[data-kita="summe-hinweis"]', { timeout: 20000 }).catch(() => {})
check('Die Übersicht der Leitung nennt die nicht Erschienenen',
  /nicht erschienen und nicht abgemeldet/.test(await lt.seite.locator('[data-kita="summe-hinweis"]').innerText().catch(() => '')))

await oeffne(mu.seite, '/eltern', '[data-eltern="kinder"]')
const benKarte = mu.seite.locator(`[data-eltern-kind="${ben}"]`)
t = await benKarte.locator('[data-eltern="nicht-erschienen"]').innerText().catch(() => '')
check('Die Mutter findet bei Ben die Frage vor — ruhig, mit zwei Antworten',
  /noch nicht in der Gruppe angekommen/.test(t) && !t.includes('!')
    && await benKarte.locator('[data-eltern="antwort-spaeter"]').count() === 1
    && await benKarte.locator('[data-eltern="antwort-abgemeldet"]').count() === 1, t.replace(/\n/g, ' '))
check('GEGENPROBE: Bei Mia steht keine solche Frage',
  await mu.seite.locator(`[data-eltern-kind="${mia}"] [data-eltern="nicht-erschienen"]`).count() === 0)
check('Die beiden Antworten sind LESBAR — hier standen einmal zwei weiße Flächen',
  (await unlesbar(mu.seite)).length === 0
    && (await benKarte.locator('[data-eltern="antwort-spaeter"]').innerText()) === 'Wir kommen später'
    && (await benKarte.locator('[data-eltern="antwort-abgemeldet"]').innerText()) === 'Heute nicht da',
  (await unlesbar(mu.seite)).join(', '))
await bild(mu.seite, '7-frage-an-eltern')
await benKarte.locator('[data-eltern="antwort-spaeter"]').click()
await mu.seite.waitForFunction(id =>
  /Sie haben geantwortet/.test(document.querySelector(`[data-eltern-kind="${id}"]`)?.innerText ?? ''), ben, { timeout: 20000 }).catch(() => {})
check('„Wir kommen später": Die Antwort steht da, die Knöpfe sind weg',
  /Sie haben geantwortet: Wir kommen später/.test(await benKarte.innerText())
    && await benKarte.locator('[data-eltern="antwort-spaeter"]').count() === 0)
await oeffne(fk.seite, '/employee/gruppe', '[data-kita="liste"]')
const antwortzeile = fk.seite.locator(`[data-kind="${ben}"] [data-kita="elternantwort"]`)
check('Die Fachkraft liest die Antwort in der Liste: „Eltern: kommen später"',
  await antwortzeile.count() === 1 && (await antwortzeile.innerText()) === 'Eltern: kommen später')
check('… in einer eigenen Zeile, ganz zu sehen — nicht am Ende einer gekürzten Zeile',
  await antwortzeile.isVisible() && !(await abgeschnitten(antwortzeile))
    && !(await abgeschnitten(fk.seite.locator(`[data-kind="${ben}"] [data-kita="kindname"]`))))
await bild(fk.seite, '7-fachkraft-antwort')

// ── 8. Das Konto ───────────────────────────────────────────────────────────
console.log('\n=== 8. Das Konto der Mutter ===')
await mu.seite.locator('nav[aria-label="Eltern-Bereich"] a', { hasText: 'Konto' }).click()
await mu.seite.waitForSelector('[data-eltern="konto"]', { timeout: 20000 })
t = await text(mu.seite)
check('Im Konto stehen Name, Adresse, Kennwort, der zweite Schritt und was gespeichert ist',
  t.includes(MAIL.mutter) && /Kennwort ändern/.test(t) && /Zweiter Schritt beim Anmelden/.test(t)
    && /Was über Sie gespeichert ist/.test(t))
check('GEGENPROBE: Nichts aus dem Konto der Beschäftigten — keine Lohnauskunft, kein Löschantrag',
  !/Lohn|Löschantrag|Urlaub|Dienstplan/.test(t))
check('Die Seite passt in die Breite des Telefons, und jeder Knopf ist lesbar',
  await ueberbreit(mu.seite) <= 1 && (await unlesbar(mu.seite)).length === 0,
  `${await ueberbreit(mu.seite)} px zu breit; ${(await unlesbar(mu.seite)).join(', ')}`)
const codeSchalter = mu.seite.locator('[data-eltern="code-schalter"]')
await mu.seite.waitForFunction(() => !document.querySelector('[data-eltern="code-schalter"]')?.disabled, { timeout: 15000 }).catch(() => {})
check('Der Code per E-Mail ist aus',
  await codeSchalter.getAttribute('aria-checked') === 'false')
await codeSchalter.click()
await mu.seite.waitForFunction(() =>
  document.querySelector('[data-eltern="code-schalter"]')?.getAttribute('aria-checked') === 'true', { timeout: 15000 }).catch(() => {})
check('Ein Tipp schaltet ihn ein — im Konto der Mutter, in der Datenbank',
  await codeSchalter.getAttribute('aria-checked') === 'true'
    && (await prisma.user.findUnique({ where: { id: kontoMutter.id } })).emailOtpEnabled === true)
await codeSchalter.click()
await mu.seite.waitForFunction(() =>
  document.querySelector('[data-eltern="code-schalter"]')?.getAttribute('aria-checked') === 'false', { timeout: 15000 }).catch(() => {})
check('… und wieder aus — die Seite sagt es auch in Worten',
  (await prisma.user.findUnique({ where: { id: kontoMutter.id } })).emailOtpEnabled === false
    && (await mu.seite.locator('[data-eltern="code-stand"]').innerText()) === 'Ausgeschaltet.')
await mu.seite.waitForTimeout(400)   // der Schalter gleitet — erst danach das Foto
await bild(mu.seite, '8-konto')

await mu.seite.fill('input[name="kennwort-alt"]', PASSWORT)
await mu.seite.fill('input[name="kennwort-neu"]', 'schwach12')
await mu.seite.fill('input[name="kennwort-nochmal"]', 'schwach12')
await mu.seite.locator('[data-eltern="kennwort-aendern"]').click()
await mu.seite.waitForFunction(() =>
  /erfüllt die Anforderungen nicht/.test(document.querySelector('[data-eltern="kennwort"]')?.innerText ?? ''), { timeout: 15000 }).catch(() => {})
check('Ein schwaches neues Kennwort wird abgewiesen — die Seite sagt, was fehlt',
  /erfüllt die Anforderungen nicht/.test(await mu.seite.locator('[data-eltern="kennwort"]').innerText())
    && !!(await anmelden(MAIL.mutter, PASSWORT).catch(() => null)))

// ── 9. Abmelden und wieder anmelden ────────────────────────────────────────
console.log('\n=== 9. Abmelden, anmelden ===')
await mu.seite.locator('[data-eltern="abmelden-konto"]').click()
await mu.seite.waitForFunction(() => location.pathname.startsWith('/login'), { timeout: 20000 }).catch(() => {})
check('„Abmelden" führt zur Anmeldung',
  pfad(mu.seite) === '/login')
await mu.seite.goto(`${BASIS}/eltern`, { waitUntil: 'domcontentloaded' })
await mu.seite.waitForFunction(() => location.pathname.startsWith('/login'), { timeout: 20000 }).catch(() => {})
check('GEGENPROBE: Abgemeldet öffnet „Meine Kinder" nichts mehr — zurück zur Anmeldung',
  pfad(mu.seite) === '/login' && !(await text(mu.seite)).includes(NAME))
check('Mit Adresse und Kennwort landet die Mutter in IHREM Bereich — nicht auf einer Seite, die es nicht gibt',
  await einloggen(mu.seite, MAIL.mutter, PASSWORT) && pfad(mu.seite) === '/eltern'
    && await mu.seite.locator('[data-eltern-kind]').count() === 2, pfad(mu.seite))
await mu.ctx.close()

// ── 10. Die Erzieherin, die auch Mutter ist ────────────────────────────────
console.log('\n=== 10. Die Erzieherin mit eigenem Kind ===')
const er = await sitzung(MAIL.e, true)
await oeffne(er.seite, '/employee/ich', 'a[href="/eltern"]')
check('Unter „Ich" steht bei ihr „Mein Kind"',
  await er.seite.locator('a[href="/eltern"]').count() === 1
    && /Mein Kind/.test(await er.seite.locator('a[href="/eltern"]').innerText()))
await oeffne(fk.seite, '/employee/ich', 'a[href="/employee/lohn"]')
check('GEGENPROBE: Bei der Fachkraft ohne eigenes Kind steht der Punkt nicht',
  await fk.seite.locator('a[href="/eltern"]').count() === 0)
await er.seite.locator('a[href="/eltern"]').click()
await er.seite.waitForSelector('[data-eltern="kinder"]', { timeout: 30000 }).catch(() => {})
t = await text(er.seite)
check('Der Punkt führt in den Eltern-Bereich — sie sieht Lina, und nur Lina',
  pfad(er.seite) === '/eltern' && t.includes(`Lina ${NAME}`) && !t.includes('Mia') && !t.includes('Ben'))
const navi = await er.seite.locator('nav[aria-label="Eltern-Bereich"]').innerText()
check('Unten steht bei ihr „Zur Arbeit" statt „Konto" — ihr Konto ist das der Beschäftigten',
  /Zur Arbeit/.test(navi) && !/Konto/.test(navi))
await er.seite.locator('nav[aria-label="Eltern-Bereich"] a', { hasText: 'Zur Arbeit' }).click()
await er.seite.waitForFunction(() => location.pathname.startsWith('/employee'), { timeout: 20000 }).catch(() => {})
check('… und führt zurück in die App der Beschäftigten, mit deren Leiste',
  pfad(er.seite) === '/employee' && await er.seite.locator('[data-dock-slot]').count() >= 4)
await oeffne(fk.seite, '/eltern', '[data-eltern="zu"]')
t = await text(fk.seite)
check('GEGENPROBE: Öffnet die Fachkraft ohne Kind die Adresse von Hand, steht dort der Grund — und kein Kind',
  await fk.seite.locator('[data-eltern="zu"]').count() === 1 && /kein Kind zugeordnet/.test(t) && !t.includes(NAME))
await er.ctx.close()
await fk.ctx.close()
await lt.ctx.close()

// ══ Aufräumen ══════════════════════════════════════════════════════════════
await browser.close()
await endzustand()
check('Am Ende ist die Edition aus und nichts von dieser Prüfung mehr da',
  (await prisma.customer.findUnique({ where: { id: A } })).kitaEdition === false
    && await prisma.kind.count({ where: { nachname: NAME } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)
await prisma.$disconnect()

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
process.exit(fail > 0 ? 1 : 0)
