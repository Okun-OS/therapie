// Nachweis (Browser) §327: die Kinderakte, zweiter Teil — Betreuungszeiten mit Geschichte, der Verlauf der
// Anwesenheit, der Abgleich des Hauses und die Auskunft in Worten.
//
//     node pruefungen/browser/kita-kinderakte.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `ai-kita-kinderakte` NICHT ZEIGEN KANN
// Dass die Zahlen stimmen und wer was darf, ist dort bewiesen. Hier geht es
// darum, ob eine Leitung damit ARBEITEN kann: ob der Abgleich dort steht, wo
// man ihn findet, und nichts lädt, bevor ihn jemand aufschlägt; ob ein Tipp
// auf ein Kind seine Akte in dem Monat öffnet, um den es ging; ob ein Tag in
// der Akte dieselben Worte trägt wie im Gruppenbuch; ob neben jedem Tag
// steht, was für ihn vereinbart WAR; ob eine Änderung der Betreuungszeiten
// fragt, ab wann sie gilt, und die alte Fassung danach dasteht; ob nach einem
// gescheiterten Laden nicht der Monat von vorher unter dem neuen Namen steht;
// ob die Auskunft für Eltern ohne ein einziges Kennwort aus der Datenbank
// auskommt — auch auf einem Gerät, das Englisch spricht und in New York
// steht; und ob all das auf ein Telefon passt.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus mit zwei Gruppen, eigenen Kindern
// und einem eigenen Konto), nichts Gedeckeltes zählen, jede Fähigkeit mit
// Gegenprobe.
//
// DAS DATUM
// Angesehen wird der VERGANGENE Monat: Er ist abgeschlossen. Welche seiner
// Tage zu sind, sagt der Server, bevor die Prüfung etwas anlegt.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'akte-browser-haus'
const G1 = 'akte-browser-gruppe-eins', G2 = 'akte-browser-gruppe-zwei'
const MAIL = { leitung: 'akte-browser-leitung@pruefung.test' }
const HINWEIS = 'Nussallergie-Aktenbrowser'
const GRUND = 'Fieber-Aktenbrowser'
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
  await prisma.kitaBesetzungstag.deleteMany({ where: { locationId: H1 } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: [G1, G2] } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: [G1, G2] } } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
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

// ── Einrichten ─────────────────────────────────────────────────────────────
const hash = await bcrypt.hash('Test1234!', 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Kinderakte', address: 'Prüfweg 12', city: 'Berlin', state: 'BE', adminId: 'akte-browser' } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Bärengruppe', type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: G2, locationId: H1, name: 'Igelgruppe', type: 'gruppe', sortOrder: 2 } })
const uLeitung = await prisma.user.create({ data: { email: MAIL.leitung, name: 'Akte Browser Leitung', role: 'admin', passwordHash: hash, customerId: A, locationId: H1 } })

const okun = await anmelden('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const traeger = await anmelden('gf@kita-regenbogen.de')
const heute = (await sende(traeger, '/api/kita/uebersicht', 'GET')).body.tag
// Der tägliche Lauf soll durch sein, bevor Kinder angelegt werden (siehe `tageslaufAbwarten` in `helfer.mjs`).
for (let n = 0; n < 120; n++) {
  const stand = await prisma.orgSettings.findUnique({ where: { customerId: A }, select: { kitaAufgeraeumtAm: true } })
  if (stand?.kitaAufgeraeumtAm && stand.kitaAufgeraeumtAm >= heute) break
  await new Promise(f => setTimeout(f, 250))
}

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const wochentag = tag => { const n = new Date(`${tag}T00:00:00Z`).getUTCDay(); return n === 0 ? 7 : n }
const monatPlus = (monat, n) => { const [j, m] = monat.split('-').map(Number); return new Date(Date.UTC(j, m - 1 + n, 1)).toISOString().slice(0, 7) }
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
const TAGE_KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const monatLang = monat => `${MONATE[Number(monat.slice(5, 7)) - 1]} ${monat.slice(0, 4)}`
const kurz = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`
/** „Mo 02.11." — eigene Rechnung, nicht die der Seite. */
const tagKurz = iso => `${TAGE_KURZ[wochentag(iso) - 1]} ${iso.slice(8, 10)}.${iso.slice(5, 7)}.`

const MONAT = heute.slice(0, 7), VM = monatPlus(MONAT, -1), VVM = monatPlus(MONAT, -2)
const kalender = (await sende(traeger, `/api/kita/gruppenbuch/monat?unitId=${G1}&monat=${VM}`, 'GET')).body
const zu = Object.fromEntries((kalender.tage ?? []).map(t => [t.tag, t.ohneBetrieb]))
const TAGE = Object.keys(zu).sort()
const offen = tag => wochentag(tag) <= 5 && !zu[tag]
const WECHSEL = `${VM}-11`, UMZUG = `${VM}-16`
const offen1 = TAGE.filter(t => t < WECHSEL && offen(t))
const offen2 = TAGE.filter(t => t >= WECHSEL && offen(t) && wochentag(t) <= 4)
const fr = TAGE.find(t => t >= WECHSEL && offen(t) && wochentag(t) === 5)
if (offen1.length < 3 || offen2.length < 5 || !fr) {
  console.log(`\n✗ Der vergangene Monat (${VM}) hat nicht genug offene Tage für diese Prüfung — nichts gemessen.`)
  await endzustand(); await prisma.$disconnect(); process.exit(1)
}
const [a1, a2, a3] = offen1
const [b1, b2, b3, b4, b5] = offen2

// Anna Verlauf       bis zum 10. acht Stunden Mo–Fr, seit dem 11. vier Stunden Mo–Do; ab dem 16. in der Igelgruppe
// Ben Ohnezeiten     keine Betreuungszeiten
// Emma Knapp         Mo–Fr 08–14, einmal sechzehn Minuten länger
// Maximiliane-Charlotte von Hohenzollern-Sigmaringen   Mo–Fr 08–14, zweimal eine Dreiviertelstunde länger (ein langer Name fürs Telefon)
const AB = tagPlus(heute, -300)
const kind = async (vorname, nachname, unitId) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname, betreuungVon: AB } })
  if (unitId) await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
const anna = await kind('Anna', 'Verlauf', null)
await prisma.kindGruppe.create({ data: { kindId: anna, unitId: G1, von: AB, bis: tagPlus(UMZUG, -1) } })
await prisma.kindGruppe.create({ data: { kindId: anna, unitId: G2, von: UMZUG } })
const ben = await kind('Ben', 'Ohnezeiten', G1), emma = await kind('Emma', 'Knapp', G1)
const maxi = await kind(LANG, 'von Hohenzollern-Sigmaringen', G1)
const V1 = [1, 2, 3, 4, 5].map(w => ({ wochentag: w, von: '08:00', bis: '16:00' }))
const V2 = [1, 2, 3, 4].map(w => ({ wochentag: w, von: '08:00', bis: '12:00' }))
const SECHS = [1, 2, 3, 4, 5].map(w => ({ wochentag: w, von: '08:00', bis: '14:00' }))
for (const id of [emma, maxi]) await prisma.kindBetreuungszeit.createMany({ data: SECHS.map(z => ({ kindId: id, ...z })) })
/*
 * Anna bekommt auch einen Kontakt: In JEDEM Abschnitt der Auskunft soll etwas stehen. Zuerst hatte sie keinen —
 * der Abschnitt „Kontakte" fehlte auf dem Blatt, und eine Gegenprobe („ein Feld der Kontakte hat keinen Namen")
 * blieb unentdeckt, weil das Feld gar nicht vorkam.
 */
const eingerichtet = [
  (await sende(traeger, `/api/kita/kinder/${anna}`, 'PATCH', { zeiten: V1, hinweis: HINWEIS })).status,
  (await sende(traeger, `/api/kita/kinder/${anna}`, 'PATCH', { zeiten: V2, zeitenAb: WECHSEL })).status,
  (await sende(traeger, '/api/kita/abwesenheit', 'POST', { kindId: anna, von: a3, bis: a3, grund: GRUND })).status,
  (await sende(traeger, `/api/kita/kinder/${anna}/kontakte`, 'POST', { name: 'Aylin Aktenbrowsermutter', verhaeltnis: 'Mutter', telefon: '030 5550199', sorgeberechtigt: true })).status,
].join()
const war = (kindId, unitId, datum, kommen, gehen, mehr = {}) => prisma.kindAufenthalt.create({
  data: {
    kindId, customerId: A, locationId: H1, unitId, datum, kommen, gehen,
    kommenQuelle: mehr.quelle ?? 'fachkraft', kommenVon: 'akte-browser',
    ...(gehen ? { gehenQuelle: 'fachkraft', gehenVon: 'akte-browser' } : {}),
    bestaetigtVon: mehr.unbestaetigt ? null : 'akte-browser', bestaetigtAm: mehr.unbestaetigt ? null : new Date(),
  },
})
const g = tag => (tag < UMZUG ? G1 : G2)
await war(anna, g(a1), a1, '08:00', '15:00')       // sieben Stunden bei acht vereinbarten
await war(anna, g(a2), a2, '07:30', '16:40')       // siebzig Minuten länger
await war(anna, g(b1), b1, '08:00', '15:00')       // derselbe Aufenthalt wie am ersten Tag — jetzt drei Stunden zu lang
await war(anna, g(b2), b2, '08:00', '12:10')       // zehn Minuten länger: zählt nicht
await war(anna, g(b3), b3, '09:00', '13:00')       // verschoben: nicht länger, eine Stunde außerhalb
await war(anna, g(b4), b4, '08:00', null)          // ohne Gehzeit
await war(anna, g(b5), b5, '08:05', null, { quelle: 'eltern', unbestaetigt: true })
await war(anna, g(fr), fr, '08:00', '10:00')       // ein Freitag nach der Änderung: nichts vereinbart
await war(ben, G1, b1, '06:00', '19:00'); await war(ben, G1, b2, '06:00', '19:00')
await war(emma, G1, b1, '08:00', '14:16')
await war(maxi, G1, b1, '08:00', '14:45'); await war(maxi, G1, b2, '08:00', '14:45')
// Für die Auskunft: ein Zugriff mit bekanntem Zeitpunkt und eine Meldung „nicht erschienen" mit Antwort.
const MITTAG = new Date(`${heute}T11:00:00Z`)
await prisma.kitaZugriff.create({ data: { customerId: A, userId: uLeitung.id, art: 'verlauf', kindId: anna, am: MITTAG } })
await prisma.kindMeldung.create({ data: { kindId: anna, customerId: A, datum: tagPlus(heute, -1), art: 'nicht_erschienen', elternBenachrichtigtAm: MITTAG, antwort: 'spaeter', antwortAm: MITTAG } })
const teile = Object.fromEntries(new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}).formatToParts(MITTAG).map(p => [p.type, p.value]))
const MITTAG_TEXT = `${teile.day}.${teile.month}.${teile.year}, ${teile.hour}:${teile.minute} Uhr`
/** Die eigene Regel der Prüfung: An welchen Tagen des Monats steht Anna in der Liste (also nicht „kein Betreuungstag")? */
const annaDa = { [a1]: 1, [a2]: 1, [b1]: 1, [b2]: 1, [b3]: 1, [b4]: 1, [b5]: 1, [fr]: 1, [a3]: 1 }
const annaInListe = TAGE.filter(t => annaDa[t] || (!zu[t] && (t < WECHSEL ? wochentag(t) <= 5 : wochentag(t) <= 4)))
const annaFehlt = annaInListe.filter(t => !annaDa[t]).length
console.log(`Ausgangszustand: Edition an, ein eigenes Haus mit zwei Gruppen und vier Kindern — angesehen wird der ${monatLang(VM)}, heute ist der ${kurz(heute)}\n`)

// Deutsche Umgebung für den Browser und das Bild der ganzen Seite: Begründung in `kita-nachweise.mjs`.
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: BILDER ? 2 : 1, isMobile: true, hasTouch: true, locale: 'de-DE' }
const RECHNER = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: BILDER ? 2 : 1, locale: 'de-DE' }
// Ein Gerät, das Englisch spricht und in New York steht — für die Auskunft.
const FREMD = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, locale: 'en-US', timezoneId: 'America/New_York' }

const ausnahmen = []
async function fenster(art) {
  const ctx = await browser.newContext(art)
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
/**
 * Das Bild der GANZEN Akte. Der Dialog ist höchstens neun Zehntel des Fensters hoch und rollt in sich — ein
 * Bild des Fensters zeigte nur den Ausschnitt. Für das Bild wird das Fenster so hoch wie die Akte lang.
 */
const bildAkte = async (seite, name) => {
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
  const hell = ([r, gg, b]) => {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
    return 0.2126 * f(r) + 0.7152 * f(gg) + 0.0722 * f(b)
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
/** Die Leitung eines Hauses findet die Kita-Seite unter `/admin`, die Träger-Ebene unter `/company`. */
const zuDenKindern = async (seite, bereich = 'admin') => {
  await seite.goto(`${BASIS}/${bereich}/kita`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-kita-reiter="kinder"]', { timeout: 30000 }).catch(() => {})
  await seite.locator('[data-kita-reiter="kinder"]').click().catch(() => {})
  await seite.waitForSelector(`[data-kind="${anna}"]`, { timeout: 30000 }).catch(() => {})
}
const abgleichGeladen = (seite, monat, haus = H1) =>
  seite.waitForSelector(`[data-kita="abgleich"][data-abgleich-monat="${monat}"][data-abgleich-haus="${haus}"]`, { timeout: 20000 }).catch(() => {})
const verlaufGeladen = (seite, monat) =>
  seite.waitForSelector(`[data-kita="verlauf"][data-verlauf-monat="${monat}"]`, { timeout: 20000 }).catch(() => {})
const akteZu = async seite => {
  await seite.locator('[role="dialog"] button').first().click({ force: true }).catch(() => {})
  await seite.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 10000 }).catch(() => {})
}
/** Die Zeilen des Abgleichs: Name | Gruppe | mehr | Tage. */
const abgleichZeilen = seite => seite.locator('[data-abgleich-kind]').evaluateAll(l => l.map(b => [
  b.querySelector('span span')?.innerText.trim(),
  b.querySelectorAll('span span')[1]?.innerText.trim(),
  b.querySelector('[data-kita="abgleich-mehr"]')?.innerText.trim(),
  b.querySelector('[data-kita="abgleich-tage"]')?.innerText.trim(),
].join(' | ')))
/** Eine Zeile des Verlaufs in einem Satz. */
const tagZeile = (seite, tag) => textVon(seite.locator(`[data-verlauf-tag="${tag}"]`))
let t, schlecht

// ══ 1. Der Abgleich über der Kinderliste ═══════════════════════════════════
console.log('=== 1. Der Abgleich über der Kinderliste ===')
check('Einrichten: Annas Zeiten sind eingetragen und einmal geändert, die Abmeldung und ein Kontakt stehen', eingerichtet === '200,200,201,201', eingerichtet)
const lt = await sitzung(MAIL.leitung)
const seite = lt.seite
const anfragen = { abgleich: 0, verlauf: 0 }
seite.on('request', a => {
  const pfad = new URL(a.url()).pathname
  if (pfad === '/api/kita/abgleich') anfragen.abgleich++
  if (pfad.endsWith('/verlauf')) anfragen.verlauf++
})
await zuDenKindern(seite)
const zeileZu = seite.locator('[data-kita="abgleich-aufschlagen"]')
const zeileDa = await zeileZu.count() === 1
check('Über der Liste der Kinder steht EINE Zeile: „Länger da als vereinbart?"', zeileDa && /Länger da als vereinbart\?/.test(await textVon(zeileZu)), await textVon(zeileZu))
if (!zeileDa) {
  await browser.close(); await endzustand(); await prisma.$disconnect()
  console.log(`\n${ok}/${ok + fail} Checks bestanden — abgebrochen: Ohne die Zeile ist nichts zu messen.`)
  process.exit(1)
}
const lageZeile = await zeileZu.boundingBox()
const lageListe = await seite.locator('[data-kita="kinderliste"]').boundingBox()
check('… über der Liste, nicht darunter — und niedrig genug, dass die Liste im Bild bleibt',
  !!lageZeile && !!lageListe && lageZeile.y + lageZeile.height <= lageListe.y && lageZeile.height <= 64,
  `Zeile ${Math.round(lageZeile?.y ?? -1)}+${Math.round(lageZeile?.height ?? -1)}, Liste ab ${Math.round(lageListe?.y ?? -1)}`)
check('Solange niemand sie aufschlägt, wird nichts geladen — sonst stünde jeder Besuch der Kinderliste im Zugriffsprotokoll',
  anfragen.abgleich === 0 && anfragen.verlauf === 0 && await prisma.kitaZugriff.count({ where: { userId: uLeitung.id, art: 'abgleich' } }) === 0,
  `${anfragen.abgleich} / ${anfragen.verlauf}`)
await bild(seite, '01-kinderliste-mit-zeile')

await zeileZu.click()
await abgleichGeladen(seite, MONAT)
const abgleich = seite.locator('[data-kita="abgleich"]')
check('Ein Tipp schlägt den Abgleich auf — für den laufenden Monat, beim Namen genannt; weiter geht es nicht, zurück schon',
  await abgleich.getAttribute('data-abgleich-monat') === MONAT && await textVon(abgleich.locator('[data-kita="abgleich-monat"]')) === monatLang(MONAT)
    && await abgleich.locator('[data-kita="abgleich-vor"]').isDisabled() && !(await abgleich.locator('[data-kita="abgleich-zurueck"]').isDisabled()),
  await textVon(abgleich.locator('[data-kita="abgleich-monat"]')))
check('Die Leitung EINES Hauses wird nicht nach dem Haus gefragt', await seite.locator('select[name="abgleich-haus"]').count() === 0)
check('In diesem Monat war noch niemand da — das steht da, statt einer leeren Liste',
  await textVon(abgleich.locator('[data-kita="abgleich-ergebnis"]')) === 'In diesem Monat ist für dieses Haus keine Anwesenheit gebucht.'
    && await seite.locator('[data-abgleich-kind]').count() === 0, await textVon(abgleich.locator('[data-kita="abgleich-ergebnis"]')))

await abgleich.locator('[data-kita="abgleich-zurueck"]').click()
await abgleichGeladen(seite, VM)
check('„Zurück" schlägt den vergangenen Monat auf — und jetzt geht es auch wieder vor',
  await abgleich.getAttribute('data-abgleich-monat') === VM && await textVon(abgleich.locator('[data-kita="abgleich-monat"]')) === monatLang(VM)
    && !(await abgleich.locator('[data-kita="abgleich-vor"]').isDisabled()))
t = await textVon(abgleich.locator('[data-kita="abgleich-ergebnis"]'))
check('Ein Satz sagt, wie viele es betrifft: drei von vier Kindern, die da waren',
  t === 'Von 4 Kindern, die in diesem Monat da waren, waren 3 an mindestens einem Tag länger da als vereinbart.', t)
const zeilen = await abgleichZeilen(seite)
const annaZuletzt = [a1, a2, b1, b2, b3, b4, fr].sort().pop()
check('Die Liste: die meisten Minuten zuerst — mit Gruppe, der Zeit darüber in Stunden und Minuten, und an wie vielen von wie vielen Tagen',
  zeilen.join(' ‖ ') === [
    `Verlauf, Anna | ${annaZuletzt < UMZUG ? 'Bärengruppe' : 'Igelgruppe'} | + 6 Std 10 Min | an 3 von 7 Tagen`,
    `von Hohenzollern-Sigmaringen, ${LANG} | Bärengruppe | + 1 Std 30 Min | an 2 von 2 Tagen`,
    'Knapp, Emma | Bärengruppe | + 16 Min | an 1 von 1 Tag',
  ].join(' ‖ '), zeilen.join(' ‖ '))
check('Ben steht nicht in der Liste: Für ihn sind keine Zeiten eingetragen — und genau das sagt die Liste dazu',
  !zeilen.join().includes('Ohnezeiten')
    && await textVon(abgleich.locator('[data-kita="abgleich-ohne-zeiten"]'))
      === 'Für ein Kind, das da war, sind keine Betreuungszeiten eingetragen — für dieses Kind gibt es nichts abzugleichen.',
  await textVon(abgleich.locator('[data-kita="abgleich-ohne-zeiten"]')))
t = await textVon(abgleich.locator('[data-kita="abgleich-ohne-gehzeit"]'))
check('… und dass an einem Tag eine Gehzeit fehlt, deren Dauer nicht mitgezählt ist',
  t === 'An einem Tag fehlt eine Gehzeit — die Dauer ist dort nicht mitgezählt. Berichtigen lässt sie sich im Gruppenbuch.', t)
t = await textVon(abgleich.locator('[data-kita="abgleich-hinweise"]'))
check('Darunter steht, wie gerechnet wird: fünfzehn Minuten Toleranz, die Zeiten des Tages, nur Bestätigtes — und dass es keine Abrechnung ist',
  /Bis 15 Minuten am Tag zählen nicht\./.test(t) && /die an dem Tag galten/.test(t) && /nur bestätigte Anwesenheit/.test(t) && /Das ist keine Abrechnung\./.test(t), t)
check('Im Abgleich hebt sich jede Schrift auf einem Knopf vom Grund ab', (schlecht = await unlesbar(seite, '[data-kita="abgleich"]')).length === 0, schlecht.join(' · '))
await bild(seite, '02-abgleich-vergangener-monat')

// Wenn das Laden dauert, sich überholt oder scheitert.
const abgleichAdresse = url => url.pathname === '/api/kita/abgleich'
await lt.ctx.route(abgleichAdresse, async route => {
  await new Promise(f => setTimeout(f, 2000))
  await route.continue().catch(() => {})
})
await abgleich.locator('[data-kita="abgleich-vor"]').click()
await seite.waitForSelector('[data-kita="abgleich-laedt"]', { timeout: 1500 }).catch(() => {})
const abgleichLaedt = {
  laedt: await seite.locator('[data-kita="abgleich-laedt"]').count(), zeilen: await seite.locator('[data-abgleich-kind]').count(),
  satz: await seite.locator('[data-kita="abgleich-ergebnis"]').count(), monat: await textVon(abgleich.locator('[data-kita="abgleich-monat"]')),
}
check('Solange der andere Monat lädt, stehen die Kinder von eben NICHT unter dem neuen Namen — keine Zeile, kein Satz, nur „wird geladen"',
  abgleichLaedt.laedt === 1 && abgleichLaedt.zeilen === 0 && abgleichLaedt.satz === 0 && abgleichLaedt.monat === monatLang(MONAT), JSON.stringify(abgleichLaedt))
await abgleichGeladen(seite, MONAT)
await lt.ctx.unroute(abgleichAdresse)
let ersteAnfrage = true
await lt.ctx.route(abgleichAdresse, async route => {
  const verspaeten = ersteAnfrage
  ersteAnfrage = false
  if (verspaeten) await new Promise(f => setTimeout(f, 1500))
  await route.continue().catch(() => {})
})
await abgleich.locator('[data-kita="abgleich-zurueck"]').click()   // der vergangene Monat — seine Antwort kommt spät
await abgleich.locator('[data-kita="abgleich-vor"]').click()       // und gleich wieder der laufende
await abgleichGeladen(seite, MONAT)
await seite.waitForTimeout(2500)   // länger als die verspätete erste Antwort
check('Schnell hin und her geblättert, die erste Antwort kommt zuletzt: Es steht der Monat da, der ZULETZT gewählt wurde — ohne die Kinder des anderen',
  await abgleich.getAttribute('data-abgleich-monat') === MONAT && await textVon(abgleich.locator('[data-kita="abgleich-monat"]')) === monatLang(MONAT)
    && await seite.locator('[data-abgleich-kind]').count() === 0 && await seite.locator('[data-kita="abgleich-laedt"]').count() === 0,
  `${await abgleich.getAttribute('data-abgleich-monat')} / ${await seite.locator('[data-abgleich-kind]').count()} Zeilen`)
await lt.ctx.unroute(abgleichAdresse)
await lt.ctx.route(abgleichAdresse, route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'offline' }) }))
await abgleich.locator('[data-kita="abgleich-zurueck"]').click()
await seite.waitForSelector('[data-kita="abgleich-fehler"]', { timeout: 15000 }).catch(() => {})
t = await textVon(abgleich)
check('Scheitert das Laden, steht der Grund da — als Satz, nicht als „offline" —, mit einem zweiten Versuch; und keine Zeile von vorher',
  await seite.locator('[data-kita="abgleich-fehler"]').count() === 1 && /Keine Verbindung — bitte gleich noch einmal versuchen\./.test(t) && !/offline/i.test(t)
    && await seite.locator('[data-kita="abgleich-nochmal"]').count() === 1 && await seite.locator('[data-abgleich-kind]').count() === 0
    && await textVon(abgleich.locator('[data-kita="abgleich-monat"]')) === monatLang(VM) && await abgleich.getAttribute('data-abgleich-monat') === '', t.slice(0, 200))
await bild(seite, '02b-abgleich-gescheitert')
await lt.ctx.unroute(abgleichAdresse)
await seite.locator('[data-kita="abgleich-nochmal"]').click()
await abgleichGeladen(seite, VM)
check('Der zweite Versuch gelingt: Der vergangene Monat steht wieder da, mit seinen drei Kindern',
  await abgleich.getAttribute('data-abgleich-monat') === VM && (await abgleichZeilen(seite)).length === 3 && await seite.locator('[data-kita="abgleich-fehler"]').count() === 0)

// ══ 2. Von der Liste in die Akte ═══════════════════════════════════════════
console.log('\n=== 2. Ein Tipp auf ein Kind öffnet die Akte in dem Monat ===')
await seite.locator(`[data-abgleich-kind="${anna}"]`).click()
await verlaufGeladen(seite, VM)
const dialog = seite.locator('[role="dialog"]')
const verlauf = seite.locator('[data-kita="verlauf"]')
const verlaufDa = await verlauf.count() === 1
check('Die Akte öffnet sich, und die Anwesenheit ist aufgeschlagen — im Monat, um den es im Abgleich ging',
  verlaufDa && await verlauf.getAttribute('data-verlauf-monat') === VM && await textVon(verlauf.locator('[data-kita="verlauf-monat"]')) === monatLang(VM)
    && await textVon(dialog.locator('h2')) === 'Anna Verlauf', await textVon(verlauf.locator('[data-kita="verlauf-monat"]')))
if (!verlaufDa) {
  await browser.close(); await endzustand(); await prisma.$disconnect()
  console.log(`\n${ok}/${ok + fail} Checks bestanden — abgebrochen: Ohne den Verlauf ist nichts zu messen.`)
  process.exit(1)
}
const sichtbar = await seite.evaluate(() => {
  const d = document.querySelector('[role="dialog"]').getBoundingClientRect()
  const v = document.querySelector('[data-kita="verlauf"]').getBoundingClientRect()
  return { oben: Math.round(v.top - d.top), hoehe: Math.round(d.height) }
})
check('… und sie steht OBEN im Bild: Die Akte ist bis zu ihr hinuntergerollt, die Tage liegen nicht unter dem Rand',
  sichtbar.oben >= -5 && sichtbar.oben <= 60, `${sichtbar.oben} px unter dem oberen Rand des Dialogs (${sichtbar.hoehe} px hoch)`)

t = await textVon(verlauf.locator('[data-kita="verlauf-zahlen"]'))
check('Die Summe des Monats in einem Satz — mit den Worten des Gruppenbuchs',
  t === `An 7 Tagen da · 1 Tag abgemeldet · ${annaFehlt} ${annaFehlt === 1 ? 'Tag' : 'Tage'} nicht da`, t)
t = await textVon(verlauf.locator('[data-kita="verlauf-dauer"]'))
check('… wie lange zusammen, und was an diesen Tagen vereinbart war',
  t === 'Zusammen 33 Std 20 Min da — vereinbart waren an diesen Tagen 32 Std.', t)
t = await textVon(verlauf.locator('[data-kita="verlauf-mehr"]'))
check('… an wie vielen Tagen es länger war — dieselbe Zahl wie in der Liste des Hauses',
  t === 'An 3 Tagen länger da als vereinbart — zusammen 6 Std 10 Min. Bis 15 Minuten am Tag zählen nicht.', t)
check('… und was die Zahlen nicht enthalten: einen Tag ohne Gehzeit, eine Meldung ohne Bestätigung — mit dem Ort, an dem sich das klären lässt',
  /^An 1 Tag fehlt die Gehzeit — die Dauer dieses Tages ist nicht mitgezählt\. Berichtigen lässt sie sich im Gruppenbuch\.$/.test(await textVon(verlauf.locator('[data-kita="verlauf-ohne-gehzeit"]')))
    && /^An 1 Tag steht nur eine Meldung der Eltern, die niemand bestätigt hat — das zählt nicht als Anwesenheit\. Klären lässt es sich im Gruppenbuch\.$/.test(await textVon(verlauf.locator('[data-kita="verlauf-nur-gemeldet"]'))),
  `${await textVon(verlauf.locator('[data-kita="verlauf-ohne-gehzeit"]'))} ‖ ${await textVon(verlauf.locator('[data-kita="verlauf-nur-gemeldet"]'))}`)

const gelistet = await seite.locator('[data-verlauf-tag]').evaluateAll(l => l.map(li => li.getAttribute('data-verlauf-tag')))
check('In der Liste steht jeder Tag, an dem etwas war oder hätte sein sollen — Wochenenden und nicht vereinbarte Tage stehen nicht darin',
  gelistet.join() === annaInListe.join() && gelistet.length < TAGE.length, `${gelistet.length} von ${TAGE.length} Tagen`)
t = await tagZeile(seite, a1)
check('Ein Tag im Rahmen: Datum mit Wochentag, „war da", die Zeiten, die Gruppe — und daneben, was vereinbart WAR',
  t === `${tagKurz(a1)} war da · 08:00–15:00 · Bärengruppe vereinbart 08:00–16:00`, t)
t = await tagZeile(seite, b1)
check('Derselbe Aufenthalt nach der Änderung: jetzt vier Stunden vereinbart — und drei Stunden darüber, hervorgehoben',
  t === `${tagKurz(b1)} war da · 08:00–15:00 · ${b1 < UMZUG ? 'Bärengruppe' : 'Igelgruppe'} vereinbart 08:00–12:00 + 3 Std`
    && await seite.locator(`[data-verlauf-tag="${b1}"] [data-kita="verlauf-tag-mehr"]`).count() === 1
    && await seite.locator(`[data-verlauf-tag="${a1}"] [data-kita="verlauf-tag-mehr"]`).count() === 0, t)
t = await tagZeile(seite, b2)
check('Zehn Minuten länger heben nichts hervor: Bis fünfzehn Minuten am Tag zählen nicht',
  t === `${tagKurz(b2)} war da · 08:00–12:10 · ${b2 < UMZUG ? 'Bärengruppe' : 'Igelgruppe'} vereinbart 08:00–12:00`
    && await seite.locator(`[data-verlauf-tag="${b2}"] [data-kita="verlauf-tag-mehr"]`).count() === 0
    && await seite.locator(`[data-verlauf-tag="${b2}"] [data-kita="verlauf-tag-ausserhalb"]`).count() === 0, t)
check('Siebzig Minuten länger stehen als Stunde und Minuten da',
  (await tagZeile(seite, a2)).endsWith('vereinbart 08:00–16:00 + 1 Std 10 Min'), await tagZeile(seite, a2))
t = await tagZeile(seite, b3)
check('Verschoben — neun bis eins statt acht bis zwölf: nicht länger, aber eine Stunde außerhalb der Zeit; ohne Hervorhebung',
  t.endsWith('vereinbart 08:00–12:00 1 Std außerhalb der Zeit') && await seite.locator(`[data-verlauf-tag="${b3}"] [data-kita="verlauf-tag-mehr"]`).count() === 0, t)
t = await tagZeile(seite, fr)
check('Ein Freitag nach der Änderung: „an dem Wochentag nichts vereinbart" — und die zwei Stunden zählen ganz',
  t === `${tagKurz(fr)} war da · 08:00–10:00 · ${fr < UMZUG ? 'Bärengruppe' : 'Igelgruppe'} an dem Wochentag nichts vereinbart + 2 Std`, t)
check('Ohne Gehzeit steht ein Fragezeichen, wo die Uhrzeit fehlt; eine Meldung der Eltern heißt „nur gemeldet"; abgemeldet ist abgemeldet',
  (await tagZeile(seite, b4)).startsWith(`${tagKurz(b4)} Gehzeit fehlt · 08:00–?`)
    && (await tagZeile(seite, b5)).startsWith(`${tagKurz(b5)} nur gemeldet · 08:05–?`) && !(await tagZeile(seite, b5)).includes('(nur gemeldet)')
    && (await tagZeile(seite, a3)).startsWith(`${tagKurz(a3)} abgemeldet`),
  `${await tagZeile(seite, b4)} ‖ ${await tagZeile(seite, b5)} ‖ ${await tagZeile(seite, a3)}`)
const staende = await seite.locator('[data-verlauf-tag]').evaluateAll(l => Object.fromEntries(l.map(li => [li.getAttribute('data-verlauf-tag'), li.getAttribute('data-stand')])))
check('Ein versäumter Tag heißt „nicht da" — an jedem, an dem Anna hätte kommen sollen und weder da noch abgemeldet war',
  annaInListe.filter(x => !annaDa[x]).every(x => staende[x] === 'fehlt') && annaFehlt >= 1
    && (await tagZeile(seite, annaInListe.find(x => !annaDa[x]))).includes('nicht da'))
check('In der Antwort an den Bildschirm steht kein Hinweis und kein Grund der Abmeldung — im Abschnitt „Anwesenheit" steht beides nicht',
  !(await textVon(verlauf)).includes(GRUND) && !(await textVon(verlauf)).includes(HINWEIS))
t = await textVon(verlauf.locator('[data-kita="verlauf-hinweise"]'))
check('Darunter steht, was die Liste auslässt, womit verglichen wird — und dass es keine Abrechnung ist',
  /Tage ohne Betreuung .* stehen nicht in der Liste\./.test(t) && /die an dem Tag galten/.test(t) && /Das ist keine Abrechnung\./.test(t), t)
check('Im Abschnitt hebt sich jede Schrift auf einem Knopf vom Grund ab', (schlecht = await unlesbar(seite, '[data-kita="verlauf"]')).length === 0, schlecht.join(' · '))
await bildAkte(seite, '03-akte-aus-dem-abgleich')

// Blättern — und was geschieht, wenn das Laden scheitert.
await verlauf.locator('[data-kita="verlauf-vor"]').click()
await verlaufGeladen(seite, MONAT)
check('„Vor" schlägt den laufenden Monat auf: Anna war noch nicht da — und weiter geht es nicht',
  await verlauf.getAttribute('data-verlauf-monat') === MONAT && await textVon(verlauf.locator('[data-kita="verlauf-monat"]')) === monatLang(MONAT)
    && await verlauf.locator('[data-kita="verlauf-vor"]').isDisabled() && (await textVon(verlauf.locator('[data-kita="verlauf-tage"]'))) === 'An 0 Tagen da'
    && await seite.locator(`[data-verlauf-tag="${b1}"]`).count() === 0, await textVon(verlauf.locator('[data-kita="verlauf-zahlen"]')))
const verlaufAdresse = url => url.pathname === `/api/kita/kinder/${anna}/verlauf`
// (1) Die Antwort kommt absichtlich spät.
await lt.ctx.route(verlaufAdresse, async route => {
  await new Promise(f => setTimeout(f, 2000))
  await route.continue().catch(() => {})
})
await verlauf.locator('[data-kita="verlauf-zurueck"]').click()
await seite.waitForSelector('[data-kita="verlauf-laedt"]', { timeout: 1500 }).catch(() => {})
const beimLaden = {
  laedt: await seite.locator('[data-kita="verlauf-laedt"]').count(), zeilen: await seite.locator('[data-verlauf-tag]').count(),
  summe: await seite.locator('[data-kita="verlauf-summe"]').count(), monat: await textVon(verlauf.locator('[data-kita="verlauf-monat"]')),
}
check('Solange der andere Monat lädt, steht der von eben NICHT unter dem neuen Namen — keine Zeile, keine Summe, nur „wird geladen"',
  beimLaden.laedt === 1 && beimLaden.zeilen === 0 && beimLaden.summe === 0 && beimLaden.monat === monatLang(VM), JSON.stringify(beimLaden))
await verlaufGeladen(seite, VM)
check('GEGENPROBE: Ist er geladen, stehen seine Tage da',
  await seite.locator('[data-kita="verlauf-laedt"]').count() === 0 && await seite.locator(`[data-verlauf-tag="${b1}"]`).count() === 1)
await lt.ctx.unroute(verlaufAdresse)

// (2) Zweimal schnell geblättert — und die ERSTE Antwort kommt zuletzt.
let erste = true
await lt.ctx.route(verlaufAdresse, async route => {
  const verspaeten = erste
  erste = false
  if (verspaeten) await new Promise(f => setTimeout(f, 1500))
  await route.continue().catch(() => {})
})
await verlauf.locator('[data-kita="verlauf-zurueck"]').click()   // der Monat davor — seine Antwort kommt spät
await verlauf.locator('[data-kita="verlauf-vor"]').click()       // und gleich wieder zurück zum vergangenen
await verlaufGeladen(seite, VM)
await seite.waitForTimeout(2500)   // länger als die verspätete erste Antwort
check('Schnell hin und her geblättert, die erste Antwort kommt zuletzt: Es steht der Monat da, der ZULETZT gewählt wurde',
  await verlauf.getAttribute('data-verlauf-monat') === VM && await textVon(verlauf.locator('[data-kita="verlauf-monat"]')) === monatLang(VM)
    && await seite.locator(`[data-verlauf-tag="${b1}"]`).count() === 1 && await seite.locator('[data-kita="verlauf-laedt"]').count() === 0,
  `${await verlauf.getAttribute('data-verlauf-monat')} / ${await textVon(verlauf.locator('[data-kita="verlauf-monat"]'))}`)
await lt.ctx.unroute(verlaufAdresse)

// (3) Das Laden scheitert — so, wie der Dienst im Browser ohne Netz antwortet.
await lt.ctx.route(verlaufAdresse, route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'offline' }) }))
await verlauf.locator('[data-kita="verlauf-zurueck"]').click()
await seite.waitForSelector('[data-kita="verlauf-fehler"]', { timeout: 15000 }).catch(() => {})
t = await textVon(verlauf)
check('Scheitert das Laden, steht der Grund da — als Satz, nicht als „offline" —, mit einem zweiten Versuch',
  await seite.locator('[data-kita="verlauf-fehler"]').count() === 1 && /Keine Verbindung — bitte gleich noch einmal versuchen\./.test(t) && !/offline/i.test(t)
    && await seite.locator('[data-kita="verlauf-nochmal"]').count() === 1, t.slice(0, 200))
check('… und unter dem Namen des Monats davor steht NICHT der vergangene von eben: keine Zeile, keine Summe — blättern lässt sich weiter',
  await textVon(verlauf.locator('[data-kita="verlauf-monat"]')) === monatLang(VVM) && await seite.locator('[data-verlauf-tag]').count() === 0
    && await seite.locator('[data-kita="verlauf-summe"]').count() === 0 && await verlauf.getAttribute('data-verlauf-monat') === ''
    && await seite.locator('[data-kita="verlauf-vor"]').count() === 1 && !(await verlauf.locator('[data-kita="verlauf-vor"]').isDisabled()))
check('Der Knopf für den zweiten Versuch ist lesbar', (schlecht = await unlesbar(seite, '[data-kita="verlauf"]')).length === 0, schlecht.join(' · '))
await bildAkte(seite, '03b-akte-laden-gescheitert')
await lt.ctx.unroute(verlaufAdresse)
await seite.locator('[data-kita="verlauf-nochmal"]').click()
await verlaufGeladen(seite, VVM)
check('Der zweite Versuch gelingt: Der Monat davor steht da — Anna hätte an jedem offenen Werktag kommen sollen',
  await verlauf.getAttribute('data-verlauf-monat') === VVM && await seite.locator('[data-kita="verlauf-fehler"]').count() === 0
    && await seite.locator('[data-verlauf-tag]').count() >= 15 && (await textVon(verlauf.locator('[data-kita="verlauf-tage"]'))) === 'An 0 Tagen da',
  `${await seite.locator('[data-verlauf-tag]').count()} Zeilen`)
await seite.locator('[data-kita="verlauf-zuklappen"]').click()
check('„Zuklappen" schließt den Abschnitt wieder — die Akte bleibt offen',
  await seite.locator('[data-kita="verlauf"]').count() === 0 && await seite.locator('[data-kita="verlauf-zu"]').count() === 1 && await dialog.count() === 1)
await akteZu(seite)
check('Nach dem Schließen der Akte steht der Abgleich noch da, wie er war: derselbe Monat, dieselben Zeilen',
  await abgleich.getAttribute('data-abgleich-monat') === VM && (await abgleichZeilen(seite)).length === 3)

// ══ 3. Die Akte aus der Kinderliste ════════════════════════════════════════
console.log('\n=== 3. Die Akte aus der Kinderliste: Betreuungszeiten mit Geschichte ===')
const verlaufVorher = anfragen.verlauf
await seite.locator(`[data-kind="${anna}"]`).click()
await seite.waitForSelector('[data-kita="akte"]', { timeout: 20000 }).catch(() => {})
check('Aus der Kinderliste geöffnet, ist die Anwesenheit ZU — wer eine Telefonnummer sucht, schlägt keinen Monat auf',
  await seite.locator('[data-kita="verlauf-zu"]').count() === 1 && await seite.locator('[data-kita="verlauf"]').count() === 0
    && anfragen.verlauf === verlaufVorher, `${anfragen.verlauf - verlaufVorher} Anfragen`)
t = await textVon(seite.locator('[data-kita="verlauf-zu"]'))
check('… und der zugeklappte Abschnitt sagt, was er zeigt und dass das Aufschlagen festgehalten wird',
  /an welchen Tagen das Kind da war/.test(t) && /Zugriffsprotokoll/.test(t) && /Anwesenheit zeigen/.test(t), t)
const zeiten = seite.locator('[data-kita="zeiten"]')
check('Bei den Betreuungszeiten steht, seit wann sie gelten',
  await textVon(zeiten.locator('[data-kita="zeiten-seit"]')) === `Diese Zeiten gelten seit dem ${kurz(WECHSEL)}.`, await textVon(zeiten.locator('[data-kita="zeiten-seit"]')))
t = await textVon(zeiten.locator('[data-kita="zeiten-frueher"]'))
check('… und darunter, was früher vereinbart war: bis wann, und die Woche in einer Zeile',
  t === `Früher vereinbart bis ${kurz(tagPlus(WECHSEL, -1))}: Mo–Fr 08:00–16:00`, t)
const feldAb = seite.locator('input[name="zeiten-ab"]')
check('Wer die Zeiten ändert, wird gefragt, ab wann — vorbelegt mit heute, und ein Tag in der Zukunft lässt sich nicht wählen',
  await feldAb.count() === 1 && await feldAb.inputValue() === heute && await feldAb.getAttribute('max') === heute)
t = await textVon(zeiten.locator('[data-kita="zeiten-hinweis"]'))
check('Daneben steht, was mit den bisherigen Zeiten geschieht',
  /Die bisherigen Zeiten bleiben in der Akte/.test(t) && /Gruppenbuch und der Abgleich rechnen für die Tage davor weiter mit ihnen/.test(t), t)
await bildAkte(seite, '04-akte-betreuungszeiten')

// Abgewiesen: ein Tag vor der letzten Änderung.
await seite.locator('input[name="zeit-an-4"]').uncheck()
await feldAb.fill(`${VM}-05`)
await seite.locator('[data-kita="zeiten-speichern"]').click()
await seite.waitForSelector('[data-kita="akte-meldung"]', { timeout: 10000 }).catch(() => {})
t = await textVon(seite.locator('[data-kita="akte-meldung"]'))
check('Ein Tag vor der letzten Änderung wird abgewiesen — mit einem Satz, der den Tag nennt',
  t === `Die Betreuungszeiten wurden zuletzt nach dem ${kurz(tagPlus(WECHSEL, -1))} geändert. Eine Änderung, die davor gelten soll, ist nicht möglich.`, t)
check('… und was eingegeben war, steht noch da: der abgewählte Donnerstag, das Datum — nichts ist gespeichert',
  !(await seite.locator('input[name="zeit-an-4"]').isChecked()) && await feldAb.inputValue() === `${VM}-05`
    && await prisma.kindBetreuungsstand.count({ where: { kindId: anna } }) === 1
    && await prisma.kindBetreuungszeit.count({ where: { kindId: anna } }) === 4)
// Angenommen: ab vorgestern.
const AB_NEU = tagPlus(heute, -2)
await feldAb.fill(AB_NEU)
await seite.locator('[data-kita="zeiten-speichern"]').click()
await seite.waitForFunction(text => document.querySelector('[data-kita="zeiten-seit"]')?.textContent?.includes(text), kurz(AB_NEU), { timeout: 15000 }).catch(() => {})
check('Mit einem Tag nach der letzten Änderung gelingt es: Die Zeiten gelten seit vorgestern, die Meldung ist weg',
  await textVon(zeiten.locator('[data-kita="zeiten-seit"]')) === `Diese Zeiten gelten seit dem ${kurz(AB_NEU)}.`
    && await seite.locator('[data-kita="akte-meldung"]').count() === 0, await textVon(zeiten.locator('[data-kita="zeiten-seit"]')))
const frueher = await zeiten.locator('[data-kita="zeiten-frueher"] li').evaluateAll(l => l.map(li => li.innerText.replace(/\s+/g, ' ').trim()))
check('… und die Fassung von eben steht bei den früheren: von wann bis wann sie galt — die ältere darunter',
  frueher.join(' ‖ ') === [
    `${kurz(WECHSEL)} – ${kurz(tagPlus(AB_NEU, -1))}: Mo–Do 08:00–12:00`,
    `bis ${kurz(tagPlus(WECHSEL, -1))}: Mo–Fr 08:00–16:00`,
  ].join(' ‖ '), frueher.join(' ‖ '))
check('Das Feld „gelten ab" steht wieder auf heute, die Woche zeigt die neue Fassung: Montag bis Mittwoch',
  await feldAb.inputValue() === heute && await seite.locator('input[name="zeit-an-3"]').isChecked() && !(await seite.locator('input[name="zeit-an-4"]').isChecked())
    && await prisma.kindBetreuungsstand.count({ where: { kindId: anna, gueltigBis: tagPlus(AB_NEU, -1) } }) === 1)
await bildAkte(seite, '05-akte-nach-der-aenderung')

// ══ 4. Die Auskunft in Worten ══════════════════════════════════════════════
console.log('\n=== 4. Die Auskunft für die Eltern ===')
await seite.locator('[data-kita="auskunft"]').click()
await seite.waitForSelector('[data-kita="auskunftsblatt"]', { timeout: 20000 }).catch(() => {})
const blatt = seite.locator('[data-kita="auskunftsblatt"]')
const felder = async s => s.locator('[data-kita="auskunftsblatt"] dl > div').evaluateAll(l => l.map(d => ({
  name: d.querySelector('dt')?.innerText.trim() ?? '', wert: d.querySelector('dd')?.innerText.trim() ?? '',
})))
const worte = await felder(seite)
const hat = (liste, name, wert) => liste.some(f => f.name === name && f.wert === wert)
const kennwort = x => /^[a-zäöü]/.test(x) || /[a-zäöü][A-ZÄÖÜ]/.test(x) || x.includes('_')
const abschnitte = await seite.locator('[data-kita="auskunftsblatt"] section h4').evaluateAll(l => l.map(h => h.innerText.replace(/\s*\(\d+\)$/, '')))
check('Die Auskunft öffnet sich als Blatt — mit über sechzig Angaben zu Anna, in allen sechs Abschnitten',
  await blatt.count() === 1 && worte.length > 60 && /Auskunft nach Art\. 15 DSGVO — Anna Verlauf/.test(await textVon(blatt))
    && abschnitte.length === 6 && hat(worte, 'Eltern-Zugang', 'keiner') && hat(worte, 'Stand der Eintragung', 'bestätigt'),
  `${worte.length} Angaben · ${abschnitte.join(' | ')}`)
check('Kein Feld heißt, wie es in der Datenbank heißt: jeder Name beginnt groß, keiner hat einen Höcker oder einen Unterstrich',
  worte.length > 0 && worte.every(f => f.name && !kennwort(f.name)), Array.from(new Set(worte.filter(f => !f.name || kennwort(f.name)).map(f => f.name))).join(' · '))
const ROH = ['fachkraft', 'eltern', 'tuer', 'nachtrag', 'chip', 'kontakte', 'verlauf', 'auskunft', 'notausgang', 'liste',
  'nicht_erschienen', 'spaeter', 'bestaetigt', 'gemeldet', 'true', 'false', 'null', 'undefined']
const englisch = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b|\b(AM|PM)\b|GMT/
check('Kein Wert ist ein Kennwort, und kein Zeitpunkt steht in der Schreibweise eines Rechners da',
  worte.every(f => !ROH.includes(f.wert) && !/^\d{4}-\d{2}-\d{2}/.test(f.wert) && !englisch.test(f.wert)),
  Array.from(new Set(worte.filter(f => ROH.includes(f.wert) || /^\d{4}-\d{2}-\d{2}/.test(f.wert) || englisch.test(f.wert)).map(f => `${f.name}=${f.wert}`))).join(' · '))
check('Dass jemand Annas Anwesenheit angesehen hat, steht in Worten da — mit dem Zeitpunkt in der Uhr des Betriebs',
  hat(worte, 'Was geschah', 'Die Anwesenheit Ihres Kindes wurde Tag für Tag angesehen') && hat(worte, 'Zeitpunkt', MITTAG_TEXT),
  worte.filter(f => f.name === 'Was geschah').map(f => f.wert).slice(0, 3).join(' · '))
check('Die frühere Fassung der Betreuungszeiten steht dabei — und die Meldung „nicht erschienen" mit der Antwort der Eltern',
  hat(worte, 'Galt bis', kurz(tagPlus(WECHSEL, -1))) && hat(worte, 'Betreuungszeiten', 'Montag 08:00–16:00, Dienstag 08:00–16:00, Mittwoch 08:00–16:00, Donnerstag 08:00–16:00, Freitag 08:00–16:00')
    && hat(worte, 'Meldung', 'Das Kind war zur erwarteten Zeit nicht da') && hat(worte, 'Antwort der Eltern', 'Das Kind kommt später'))
await bildAkte(seite, '06-auskunft')
await akteZu(seite)

// Auf einem Gerät, das Englisch spricht und in New York steht.
const fr2 = await sitzung(MAIL.leitung, FREMD)
await zuDenKindern(fr2.seite)
await fr2.seite.locator(`[data-kind="${anna}"]`).click()
await fr2.seite.waitForSelector('[data-kita="auskunft"]', { timeout: 20000 }).catch(() => {})
await fr2.seite.locator('[data-kita="auskunft"]').click()
await fr2.seite.waitForSelector('[data-kita="auskunftsblatt"]', { timeout: 20000 }).catch(() => {})
const fremdWorte = await felder(fr2.seite)
const erstellt = await textVon(fr2.seite.locator('[data-kita="auskunft-erstellt"]'))
const jetztBerlin = Object.fromEntries(new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}).formatToParts(new Date()).map(p => [p.type, p.value]))
const m = erstellt.match(/^erstellt am (\d{2}\.\d{2}\.\d{4}), (\d{2}):(\d{2}) Uhr$/)
check('… und über dem Blatt steht „erstellt am" mit der Uhr des Betriebs — nicht mit der von New York',
  !!m && m[1] === `${jetztBerlin.day}.${jetztBerlin.month}.${jetztBerlin.year}`
    && Math.abs((Number(m[2]) * 60 + Number(m[3])) - (Number(jetztBerlin.hour) * 60 + Number(jetztBerlin.minute))) <= 2, erstellt)
check('Auf einem englisch eingestellten Gerät in New York steht dasselbe Blatt da: derselbe Zeitpunkt, kein englisches Wort',
  hat(fremdWorte, 'Zeitpunkt', MITTAG_TEXT) && fremdWorte.every(f => !englisch.test(f.wert))
    && fremdWorte.filter(f => f.name !== 'Zeitpunkt' || f.wert === MITTAG_TEXT).map(f => `${f.name}=${f.wert}`).slice(0, 40).join()
      === worte.filter(f => f.name !== 'Zeitpunkt' || f.wert === MITTAG_TEXT).map(f => `${f.name}=${f.wert}`).slice(0, 40).join(),
  fremdWorte.filter(f => englisch.test(f.wert)).map(f => f.wert).slice(0, 3).join(' · '))
await fr2.ctx.close()

// Ein Kind, für das noch nie Zeiten eingetragen wurden.
await seite.locator(`[data-kind="${ben}"]`).click()
await seite.waitForSelector('[data-kita="akte"]', { timeout: 20000 }).catch(() => {})
check('Für ein Kind ohne Zeiten: „Noch keine Zeiten eingetragen" — und KEIN Feld „gelten ab": Das erste Eintragen gilt seit Beginn der Betreuung',
  await textVon(seite.locator('[data-kita="zeiten-seit"]')) === 'Noch keine Zeiten eingetragen.' && await seite.locator('input[name="zeiten-ab"]').count() === 0
    && await textVon(seite.locator('[data-kita="zeiten-hinweis"]')) === 'Zum ersten Mal eingetragen, gelten die Zeiten seit Beginn der Betreuung.'
    && await seite.locator('[data-kita="zeiten-frueher"]').count() === 0, await textVon(seite.locator('[data-kita="zeiten-hinweis"]')))
await seite.locator('[data-kita="verlauf-aufschlagen"]').click()
await verlaufGeladen(seite, MONAT)
await seite.locator('[data-kita="verlauf-zurueck"]').click()
await verlaufGeladen(seite, VM)
t = await textVon(seite.locator('[data-kita="verlauf-ohne-zeiten"]'))
check('Sein Verlauf sagt, dass es nichts abzugleichen gibt — statt dreizehn Stunden am Tag als Überschreitung zu zählen',
  t === 'Für diesen Monat sind keine Betreuungszeiten eingetragen — es gibt nichts, womit sich die Anwesenheit abgleichen ließe.'
    && await seite.locator('[data-kita="verlauf-mehr"]').count() === 0 && await seite.locator('[data-kita="verlauf-tag-mehr"]').count() === 0
    && await textVon(seite.locator('[data-kita="verlauf-dauer"]')) === 'Zusammen 26 Std da.', `${t} ‖ ${await textVon(seite.locator('[data-kita="verlauf-dauer"]'))}`)
check('… und weil er nur in einer Gruppe war, steht ihr Name nicht in jeder Zeile',
  await seite.locator('[data-kita="verlauf-gruppe"]').count() === 0 && (await tagZeile(seite, b1)) === `${tagKurz(b1)} war da · 06:00–19:00`, await tagZeile(seite, b1))
await akteZu(seite)
await lt.ctx.close()

// ══ 5. Am Telefon ══════════════════════════════════════════════════════════
console.log('\n=== 5. Am Telefon ===')
const tel = await sitzung(MAIL.leitung, TELEFON)
await zuDenKindern(tel.seite)
check('Die Zeile über der Kinderliste passt auf das Telefon — ohne die Seite breiter zu machen',
  await ueberbreit(tel.seite) <= 0 && await tel.seite.locator('[data-kita="abgleich-aufschlagen"]').count() === 1, `${await ueberbreit(tel.seite)} px zu breit`)
await tel.seite.locator('[data-kita="abgleich-aufschlagen"]').click()
await abgleichGeladen(tel.seite, MONAT)
await tel.seite.locator('[data-kita="abgleich-zurueck"]').click()
await abgleichGeladen(tel.seite, VM)
const rand = await tel.seite.locator('[data-abgleich-kind]').evaluateAll(l => l.map(b => {
  const mehr = b.querySelector('[data-kita="abgleich-mehr"]').getBoundingClientRect()
  const name = b.querySelector('span span').getBoundingClientRect()
  return { rechts: Math.round(mehr.right), links: Math.round(mehr.left), nameRechts: Math.round(name.right), hoehe: Math.round(b.getBoundingClientRect().height) }
}))
check('Der aufgeschlagene Abgleich macht die Seite nicht breiter — und in jeder Zeile steht die Zeit ganz im Bild',
  await ueberbreit(tel.seite) <= 0 && rand.length === 3 && rand.every(r => r.rechts <= 390), JSON.stringify(rand))
check('Ein langer Name wird gekürzt, statt die Zeit aus der Zeile zu drängen: Er endet vor ihr, die Zeile bleibt zweizeilig',
  rand.every(r => r.nameRechts <= r.links && r.hoehe <= 70), JSON.stringify(rand))
check('Im Abgleich hebt sich am Telefon jede Schrift auf einem Knopf vom Grund ab', (schlecht = await unlesbar(tel.seite, '[data-kita="abgleich"]')).length === 0, schlecht.join(' · '))
await bild(tel.seite, '07-telefon-abgleich')
await tel.seite.locator(`[data-abgleich-kind="${maxi}"]`).click()
await verlaufGeladen(tel.seite, VM)
const enge = await tel.seite.evaluate(() => {
  const d = document.querySelector('[role="dialog"]')
  const zeilenRaus = Array.from(document.querySelectorAll('[data-verlauf-tag]')).filter(li => {
    const r = li.getBoundingClientRect(), dr = d.getBoundingClientRect()
    return r.right > dr.right + 1 || Array.from(li.querySelectorAll('span')).some(s => s.getBoundingClientRect().right > dr.right + 1)
  }).length
  return { dialog: d.scrollWidth - d.clientWidth, zeilenRaus, anzahl: document.querySelectorAll('[data-verlauf-tag]').length }
})
check('Die Akte mit der aufgeschlagenen Anwesenheit passt auf das Telefon: nichts ragt seitlich hinaus, keine Zeile ist abgeschnitten',
  await ueberbreit(tel.seite) <= 0 && enge.dialog <= 0 && enge.zeilenRaus === 0 && enge.anzahl >= 2, JSON.stringify(enge))
/*
 * Was die erste Fassung dieser Prüfung NICHT maß und erst das Bildschirmfoto zeigte: eine Uhrzeit, die nach dem
 * Strich umbricht; Wochentage, deren Felder nicht in einer Flucht stehen; ein Feld „Gruppe", in dem nur noch
 * der Pfeil zu sehen ist. Nichts davon ragte hinaus — es sah nur falsch aus.
 */
const bild5 = await tel.seite.evaluate(() => {
  const d = document.querySelector('[role="dialog"]').getBoundingClientRect()
  const zeiten = Array.from(document.querySelectorAll('[data-kita="verlauf-zeiten"] .whitespace-nowrap'))
  const von = Array.from(document.querySelectorAll('input[name^="zeit-von-"]')).map(i => Math.round(i.getBoundingClientRect().left))
  const bis = Array.from(document.querySelectorAll('input[name^="zeit-bis-"]')).map(i => Math.round(i.getBoundingClientRect().right))
  const gruppe = document.querySelector('select[name="akte-gruppe"]')
  return {
    // Umbrochen ist eine Uhrzeit, deren Stücke auf verschiedenen HÖHEN liegen. Die Zahl der Stücke sagt das nicht:
    // „08:00", der Strich und „14:45" sind drei Rechtecke in einer Zeile (so maß es der erste Lauf — und hielt
    // jede Uhrzeit für umbrochen).
    umbrochen: zeiten.filter(z => new Set(Array.from(z.getClientRects()).map(r => Math.round(r.top))).size > 1).length, zeiten: zeiten.length,
    vonLinks: Array.from(new Set(von)), bisRechts: Array.from(new Set(bis)), innenRechts: Math.round(d.right - 20),
    gruppeBreit: Math.round(gruppe.getBoundingClientRect().width), gruppe: gruppe.selectedOptions[0]?.textContent ?? '',
    zeileHoch: Math.max(...Array.from(document.querySelectorAll('[data-verlauf-tag]')).map(li => Math.round(li.getBoundingClientRect().height))),
  }
})
check('Am Telefon bricht keine Uhrzeit mitten im Wort um — „was vereinbart war" steht unter „was war", nicht daneben',
  bild5.zeiten >= 2 && bild5.umbrochen === 0 && bild5.zeileHoch <= 64, JSON.stringify({ umbrochen: bild5.umbrochen, zeiten: bild5.zeiten, zeileHoch: bild5.zeileHoch }))
check('Die Wochentage der Betreuungszeiten stehen in einer Flucht — auch der Donnerstag —, und keine Uhrzeit ragt über den Rand',
  bild5.vonLinks.length === 1 && bild5.bisRechts.length === 1 && bild5.bisRechts[0] <= bild5.innenRechts + 1,
  JSON.stringify({ vonLinks: bild5.vonLinks, bisRechts: bild5.bisRechts, innenRechts: bild5.innenRechts }))
check('Das Feld „Gruppe" ist breit genug, dass der Name der Gruppe darin zu lesen ist',
  bild5.gruppeBreit >= 250 && bild5.gruppe === 'Bärengruppe', `${bild5.gruppeBreit} px, „${bild5.gruppe}"`)
t = await tagZeile(tel.seite, b1)
check('… und eine Zeile sagt am Telefon dasselbe wie am Rechner',
  t === `${tagKurz(b1)} war da · 08:00–14:45 vereinbart 08:00–14:00 + 45 Min`, t)
check('In der Akte hebt sich am Telefon jede Schrift auf einem Knopf vom Grund ab', (schlecht = await unlesbar(tel.seite, '[role="dialog"]')).length === 0, schlecht.join(' · '))
await bildAkte(tel.seite, '08-telefon-akte')
await akteZu(tel.seite)
await tel.ctx.close()

// ══ 6. Die Träger-Ebene ════════════════════════════════════════════════════
console.log('\n=== 6. Die Träger-Ebene ===')
const tr = await sitzung('gf@kita-regenbogen.de')
await zuDenKindern(tr.seite, 'company')
// Eine Prüfung soll durchfallen, nicht umfallen: Fehlt die Zeile, sagt das der nächste Check.
await tr.seite.locator('[data-kita="abgleich-aufschlagen"]').click({ timeout: 10000 }).catch(() => {})
await tr.seite.waitForSelector('[data-kita="abgleich"]:not([data-abgleich-monat=""])', { timeout: 20000 }).catch(() => {})
const haeuser = await tr.seite.locator('select[name="abgleich-haus"] option').evaluateAll(l => l.map(o => o.innerText))
check('Der Träger mit mehreren Häusern wählt das Haus — das Haus dieser Prüfung steht zur Wahl',
  haeuser.length >= 2 && haeuser.includes('Browserhaus Kinderakte'), haeuser.join(' | '))
// Haus und Monat rasch nacheinander: Am Ende steht, was zuletzt gewählt wurde.
await tr.seite.locator('select[name="abgleich-haus"]').selectOption(H1)
await tr.seite.locator('[data-kita="abgleich-zurueck"]').click()
await abgleichGeladen(tr.seite, VM, H1)
check('Haus und Monat rasch nacheinander gewählt: Es steht das gewählte Haus im gewählten Monat da — mit denselben drei Kindern',
  await tr.seite.locator('[data-kita="abgleich"]').getAttribute('data-abgleich-haus') === H1
    && await tr.seite.locator('[data-kita="abgleich"]').getAttribute('data-abgleich-monat') === VM
    && (await abgleichZeilen(tr.seite)).map(z => z.split(' | ')[0]).join(' ‖ ') === `Verlauf, Anna ‖ von Hohenzollern-Sigmaringen, ${LANG} ‖ Knapp, Emma`,
  (await abgleichZeilen(tr.seite)).join(' ‖ '))
// Das Zugriffsprotokoll nennt beides beim Namen.
await tr.seite.locator('[data-kita-reiter="fristen"]').click()
await tr.seite.waitForSelector('input[name="kita-anlass"]', { timeout: 20000 }).catch(() => {})
await tr.seite.locator('input[name="kita-anlass"]').fill('Browser-Prüfung der Kinderakte')
await tr.seite.locator('[data-kita="protokoll-oeffnen"]').click()
await tr.seite.waitForSelector('[data-kita="protokoll-zeilen"]', { timeout: 20000 }).catch(() => {})
t = await textVon(tr.seite.locator('[data-kita="protokoll-zeilen"]'))
check('Im Zugriffsprotokoll des Trägers steht beides in Worten: wer die Anwesenheit eines Kindes und wer den Abgleich geöffnet hat',
  /Akte Browser Leitung Anwesenheit eines Kindes geöffnet/.test(t) && /Akte Browser Leitung Abgleich mit den Betreuungszeiten geöffnet/.test(t)
    && !/\bverlauf\b/.test(t) && !/\babgleich\b/.test(t), t.slice(0, 300))
await tr.ctx.close()

// ══ Schluss ════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
check('Auf keiner der Seiten ist ein Fehler im Browser aufgetreten', ausnahmen.length === 0, ausnahmen.slice(0, 3).join(' · '))
await browser.close()
await endzustand()
check('Endzustand: Edition aus, kein Haus, keine Gruppe, kein Kind, keine Fassung, kein Konto dieser Prüfung',
  !(await prisma.customer.findUnique({ where: { id: A } })).kitaEdition
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.planningUnit.count({ where: { id: { in: [G1, G2] } } }) === 0
    && await prisma.kind.count({ where: { locationId: H1 } }) === 0 && await prisma.kindBetreuungsstand.count({ where: { kindId: { in: [anna, ben, emma, maxi] } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fail ? 1 : 0)
