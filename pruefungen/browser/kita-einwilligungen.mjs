// Nachweis (Browser) §367: die Einwilligungen — die Seite der Leitung.
//
//     node pruefungen/browser/kita-einwilligungen.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `aq-kita-einwilligung` NICHT ZEIGEN KANN
// Die Schnittstellen sind dort bewiesen. Hier geht es um das, was die Leitung
// auf dem Bildschirm vorfindet — mit einem echten Browser:
//
//   • Sie legt ein Thema an, sieht es in der Liste mit Zahlen, ändert es,
//     beendet es, löscht eines — und eine Eingabe, die nicht geht, bleibt mit
//     ihrem Grund in der Maske stehen.
//   • Die Maske schickt NUR, was geändert wurde: Bessert eine zweite Leitung
//     inzwischen den Text, bleibt ihre Besserung, wenn hier nur der Titel
//     angefasst wird.
//   • Je Kind steht, was gilt und wer was geantwortet hat — ein Nein genügt,
//     ein Widerruf heißt Widerruf, wer keinen Zugang hat, steht als solcher da.
//   • Antworten kann die Leitung nicht: Es gibt keinen Knopf dafür.
//   • Ist die Liste veraltet (inzwischen kam eine Antwort), hat der Server das
//     letzte Wort, und sein Satz steht da.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus mit zwei Gruppen, drei Kindern
// und zwei Elternzugängen), nichts Gedeckeltes zählen (genaue Texte, genaue
// Zeilen), jede Fähigkeit mit Gegenprobe.
//
// WOHER DIE ANTWORTEN KOMMEN
// Von den Eltern, über ihre Schnittstelle — wie ihre Seite es tun wird (die
// gibt es noch nicht): erst lesen, dann mit der gelesenen Fassung antworten.
//
// WAS SIE NICHT PRÜFEN KANN
// Zwei Leitungen im selben Augenblick (hier: nacheinander, die zweite
// zwischen Öffnen und Speichern der ersten); ein echtes Telefon — das hier
// ist ein Browser in Telefonbreite; ob die Sätze einer Leitung genügen.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'einw-browser-haus'
// Das Haus, das der Träger von Haus aus hat — für ein Thema, das NICHT in das Haus dieser Prüfung gehört.
const H0 = 'demo-standort-kita2', T0 = 'Einw-Browser Thema im anderen Haus'
const G1 = 'einw-browser-gruppe-eins', G2 = 'einw-browser-gruppe-zwei'
const F1 = 'einw-browser-kraft'
const MAIL = {
  leitung: 'einw-browser-leitung@pruefung.test', f1: 'einw-browser-f1@pruefung.test',
  mutter: 'einw-browser-mutter@pruefung.test', vater: 'einw-browser-vater@pruefung.test',
}
const KENNWORT = 'Test1234!'
const MUTTER = 'Einw Browser Mutter', VATER = 'Einw Browser Vater', OMA = 'Oma Einwbrowser'
const START = new Date()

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
  await prisma.kitaEinwilligungsthema.deleteMany({ where: { customerId: A, titel: T0 } })
  for (const m of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[m].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: [G1, G2] } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: [G1, G2] } } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  // Diese Prüfung tippt kein falsches Kennwort — die Zeile steht da, falls ein Lauf mittendrin abbrach.
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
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

// ══ Einrichten ═════════════════════════════════════════════════════════════
const hash = await bcrypt.hash(KENNWORT, 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Waldhaus Einwilligungen', address: 'Prüfweg 17', city: 'Berlin', state: 'BE', adminId: 'einw-browser' } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Bärengruppe', type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: G2, locationId: H1, name: 'Igelgruppe', type: 'gruppe', sortOrder: 2 } })
await prisma.employee.create({ data: { id: F1, name: 'Einw Browser Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A } })
const uLeitung = await prisma.user.create({ data: { email: MAIL.leitung, name: 'Einw Browser Leitung', role: 'admin', passwordHash: hash, customerId: A, locationId: H1 } })
await prisma.user.create({ data: { email: MAIL.f1, name: 'Einw Browser Fachkraft', role: 'employee', passwordHash: hash, customerId: A, locationId: H1, employeeId: F1 } })

const okun = await anmelden('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const traeger = await anmelden('gf@kita-regenbogen.de')
const heute = (await sende(traeger, '/api/kita/uebersicht', 'GET')).body.tag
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
const datum = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`

const kind = async (vorname, nachname, unitId) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
/*
 * DAS HAUS HEISST „WALDHAUS", NICHT „BROWSERHAUS"
 * Der Träger hat von Haus aus die „Kita Regenbogen". Ein Haus mit B stünde in seiner Liste davor — und ein
 * neues Thema bekäme es schon deshalb, weil es das ERSTE ist, nicht weil es GEWÄHLT wurde. Mit W steht es
 * dahinter, und der Check in Abschnitt 8 sieht den Unterschied.
 */
// Ein Kontakt entsteht über die Schnittstelle (der Name liegt verschlüsselt); das Konto dahinter stellt die
// Prüfung danach in der Datenbank her — so, wie es nach einer angenommenen Einladung dastünde.
const kontakt = async (kindId, name, userId) => {
  const k = await sende(traeger, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis: 'Mutter', sorgeberechtigt: true })
  if (k.status !== 201 && k.status !== 200) throw new Error(`Kontakt für ${name}: ${zeig(k)}`)
  if (userId) await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
}
const anna = await kind('Anna', 'Einwbrowser', G1), ben = await kind('Ben', 'Einwbrowser', G1), cleo = await kind('Cleo', 'Klein', G2)
await kontakt(anna, MUTTER, uMutter.id); await kontakt(anna, VATER, uVater.id)
await kontakt(ben, MUTTER, uMutter.id); await kontakt(ben, OMA, null)
const mutter = await anmelden(MAIL.mutter), vater = await anmelden(MAIL.vater)

/** Einwilligen wie die Seite der Eltern: erst lesen, dann mit der gelesenen Fassung antworten. */
const ja = async (wer, kindId, themaId, name) => {
  const sicht = (await sende(wer, '/api/eltern/einwilligungen', 'GET')).body.kinder?.find(k => k.kindId === kindId)?.themen.find(t => t.themaId === themaId)
  return sende(wer, '/api/eltern/einwilligungen', 'POST', { kindId, themaId, antwort: 'ja', name, passwort: KENNWORT, fassung: sicht?.fassung })
}
const nein = (wer, kindId, themaId) => sende(wer, '/api/eltern/einwilligungen', 'POST', { kindId, themaId, antwort: 'nein' })
const thema = titel => prisma.kitaEinwilligungsthema.findFirst({ where: { locationId: H1, titel } })
const themenZahl = () => prisma.kitaEinwilligungsthema.count({ where: { locationId: H1 } })
const zugriffe = () => prisma.kitaZugriff.count({ where: { userId: uLeitung.id, art: 'einwilligung' } })

console.log(`Ausgangszustand: Edition an, ein eigenes Haus mit zwei Gruppen, drei Kindern und zwei Elternzugängen — heute ist der ${datum(heute)}\n`)

// Deutsche Umgebung für den Browser und das Bild der ganzen Seite: Begründung in `kita-nachweise.mjs`.
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: BILDER ? 2 : 1, isMobile: true, hasTouch: true, locale: 'de-DE' }
const RECHNER = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: BILDER ? 2 : 1, locale: 'de-DE' }

const ausnahmen = []
/** Was die Seite an die Schnittstelle der Themen SCHREIBT — Methode, Pfad, Rumpf. */
const geschrieben = []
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
  // Am Fenster, nicht an der Seite: So zählt auch mit, was über den Dienst im Browser hinausgeht.
  ctx.on('request', a => {
    if (a.method() !== 'GET' && /\/api\/kita\/einwilligungen/.test(a.url())) {
      let rumpf = null
      try { rumpf = JSON.parse(a.postData() ?? 'null') } catch { rumpf = a.postData() }
      geschrieben.push({ methode: a.method(), pfad: new URL(a.url()).pathname, rumpf })
    }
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
const texte = async ort => (await ort.allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim())
/** Steht der Dialog ganz im Fenster — und ragt in ihm nichts über den Rand? */
const dialogLage = seite => seite.locator('[role="dialog"]').first().evaluate(el => {
  const r = el.getBoundingClientRect()
  let raus = 0
  for (const f of el.querySelectorAll('input, select, textarea, button')) {
    const b = f.getBoundingClientRect()
    if (b.width && (b.right > r.right + 1 || b.left < r.left - 1)) raus++
  }
  // Deckend: gemessen, nicht geschaut (siehe `kita-termine.mjs`).
  const stil = getComputedStyle(el)
  const grund = (stil.backgroundColor.match(/rgba?\(([^)]+)\)/)?.[1] ?? '').split(',').map(x => parseFloat(x))
  return {
    imFenster: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1,
    breiter: el.scrollWidth - el.clientWidth, raus,
    deckend: stil.opacity === '1' && grund.length >= 3 && (grund[3] === undefined || grund[3] === 1),
  }
}).catch(() => ({ imFenster: false, breiter: 99, raus: 99, deckend: false }))

const zuDenEinwilligungen = async (seite, pfad = '/admin/kita') => {
  await seite.goto(`${BASIS}${pfad}`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-kita-reiter="einwilligungen"]', { timeout: 30000 }).catch(() => {})
  await seite.locator('[data-kita-reiter="einwilligungen"]').click().catch(() => {})
  // Auf die GELADENE Liste warten, nicht auf die Karte — die steht schon da, während sie lädt.
  await seite.waitForSelector('[data-kita="themen-leer"], [data-kita="themen-liste"]', { timeout: 30000 }).catch(() => {})
}
const zeile = (seite, titel) => seite.locator('[data-kita="thema-zeile"]', { has: seite.locator('p.font-semibold', { hasText: titel }) })
const knoepfe = (seite, titel) => texte(zeile(seite, titel).locator('button'))
// §369 Bei jedem OFFENEN Thema steht seither auch dieser Knopf in der Zeile (was er tut: `kita-gruppe-einwilligungen`).
const FREIGEBEN = 'Für die Gruppe freigeben'
const maske = seite => seite.locator('[data-kita="thema-maske"]')
const maskeAuf = async (seite, ueber = '[data-kita="thema-neu"]') => {
  await (typeof ueber === 'string' ? seite.locator(ueber) : ueber).click().catch(() => {})
  await seite.waitForSelector('[data-kita="thema-maske"]', { timeout: 10000 }).catch(() => {})
  // Die Maske fährt herein — gemessen wird, wenn sie steht.
  await seite.waitForTimeout(500)
}
const speichern = seite => seite.locator('[data-kita="thema-speichern"]').click().catch(() => {})
const maskeZu = seite => seite.waitForSelector('[data-kita="thema-maske"]', { state: 'detached', timeout: 15000 }).then(() => true).catch(() => false)
const meldung = (seite, art, text) => seite.waitForSelector(`[data-meldung="${art}"]:has-text("${text}")`, { timeout: 8000 }).then(() => true).catch(() => false)
const detailAuf = async (seite, titel) => {
  await zeile(seite, titel).locator('[data-kita="thema-kinder"]').click().catch(() => {})
  await seite.waitForSelector('[data-kita="thema-detail"]', { timeout: 15000 }).catch(() => {})
  await seite.waitForTimeout(500)
}
const detailZu = async seite => {
  await seite.locator('[data-kita="thema-detail"] button', { hasText: 'Schließen' }).click().catch(() => {})
  await seite.waitForSelector('[data-kita="thema-detail"]', { state: 'detached', timeout: 10000 }).catch(() => {})
  // Beim Schließen lädt die Liste neu — abwarten, bis sie wieder steht.
  await seite.waitForTimeout(800)
}
const kindzeile = (seite, kindId) => seite.locator(`[data-kita="kindzeile"][data-kind="${kindId}"]`)
/** Der Dialog „Wirklich?" — er steht außerhalb der Karte, direkt am Dokument. */
const frage = seite => seite.locator('div.p-6', { has: seite.locator('h2.text-center') })
const frageKnopf = (seite, text) => frage(seite).locator('button', { hasText: text }).click().catch(() => {})

const T1 = 'Fotos im Gruppenraum'
const T1_TEXT = 'Wir hängen Fotos aus dem Alltag im Gruppenraum auf.\n\nZu sehen sind sie nur für Eltern und Team.'
const T1_NEU = 'Fotos im Gruppenraum und im Flur'
const T1_GEBESSERT = 'Wir hängen Fotos aus dem Alltag im Gruppenraum und im Flur auf.\n\nZu sehen sind sie nur für Eltern und Team.'
const T2 = 'Ausflug mit Familie Einwbrowser'
const T3 = 'Sonnencreme im Sommer'
const T4 = 'Versehen mit Tippfehler'

// ══ 1. Der Reiter ══════════════════════════════════════════════════════════
console.log('=== 1. Der Reiter und die leere Liste ===')
check('(Ausgangslage) Die Edition ist an, und in diesem Haus gibt es kein Thema',
  (await prisma.customer.findUnique({ where: { id: A } })).kitaEdition && await themenZahl() === 0)
const lt = await sitzung(MAIL.leitung)
const seite = lt.seite
await zuDenEinwilligungen(seite)
const reiter = await seite.locator('[data-kita-reiter]').evaluateAll(l => l.map(b => b.getAttribute('data-kita-reiter')))
check('Der Reiter „Einwilligungen" steht hinter den Abstimmungen und vor den Kindern',
  reiter.indexOf('einwilligungen') === reiter.indexOf('abstimmungen') + 1 && reiter.indexOf('kinder') === reiter.indexOf('einwilligungen') + 1
    && await textVon(seite.locator('[data-kita-reiter="einwilligungen"]')) === 'Einwilligungen', zeig(reiter))
check('Ohne Thema sagt die Liste, wozu es Themen gibt',
  (await textVon(seite.locator('[data-kita="themen-leer"]'))).startsWith('Noch kein Thema. Mit „Neues Thema“ fragen Sie die Eltern nach ihrer Einwilligung'),
  await textVon(seite.locator('[data-kita="themen-leer"]')))
check('Die Seite sagt gleich oben, dass hier niemand für die Eltern antworten kann',
  (await textVon(seite.locator('[data-kita="einwilligungen"]'))).includes('Eintragen können Sie hier keine Antwort: Einwilligen kann nur, wer sorgeberechtigt ist.'))
check('Die leere Liste zu laden steht nicht im Zugriffsprotokoll', await zugriffe() === 0, `${await zugriffe()} Zeilen`)
await bild(seite, '01-leer')

// ══ 2. Anlegen ═════════════════════════════════════════════════════════════
console.log('\n=== 2. Die Leitung legt ein Thema an ===')
await maskeAuf(seite)
const lage1 = await dialogLage(seite)
check('Die Maske steht ganz im Fenster, deckend, und nichts ragt über ihren Rand',
  lage1.imFenster && lage1.deckend && lage1.raus === 0 && lage1.breiter <= 1, zeig(lage1))
check('Die Maske sagt, dass Titel und Text mit der ersten Antwort feststehen — und wann „eingewilligt" gilt',
  (await textVon(seite.locator('[data-kita="thema-hinweis"]'))).startsWith('Sobald jemand geantwortet hat, stehen Titel und Text fest.')
    && (await textVon(seite.locator('[data-kita="thema-hinweis"]'))).includes('wenn mindestens ein sorgeberechtigter Elternteil Ja gesagt hat und keiner Nein'))
// §369 — umgedreht. Bis dahin: „zwei Felder — und keinen Haken, der noch nichts bewirkte". Seit es die Ansicht
// der Gruppe gibt, gehört der Haken hierher; ein neues Thema beginnt OHNE ihn. Was er tut: `kita-gruppe-einwilligungen`.
check('Die Maske hat zwei Felder und einen Haken („Die Gruppe sieht, ob eingewilligt ist") — und der ist nicht gesetzt',
  await maske(seite).locator('input[type="checkbox"]').count() === 1
    && await maske(seite).locator('#thema-gruppe').isChecked().catch(() => true) === false
    && await maske(seite).locator('input:not([type="checkbox"]), textarea, select').count() === 2,
  `${await maske(seite).locator('input:not([type="checkbox"]), textarea, select').count()} Felder, ${await maske(seite).locator('input[type="checkbox"]').count()} Haken`)
await seite.fill('#thema-titel', T1).catch(() => {})
await seite.fill('#thema-text', T1_TEXT).catch(() => {})
await speichern(seite)
check('Nach dem Anlegen schließt die Maske, und die Seite meldet „Thema angelegt"',
  await maskeZu(seite) && await meldung(seite, 'success', 'Thema angelegt'))
await seite.waitForSelector('[data-kita="thema-zeile"]', { timeout: 15000 }).catch(() => {})
const t1 = await thema(T1)
check('In der Datenbank steht das Thema mit Titel und Text, angelegt von der Leitung — und ohne „für die Gruppe"',
  !!t1 && t1.text === T1_TEXT && t1.angelegtVon === uLeitung.id && t1.fuerGruppe === false && t1.beendetAm === null, zeig(t1))
check('In der Liste steht es mit „wird gefragt seit" und dem heutigen Tag',
  await textVon(zeile(seite, T1).locator('[data-kita="thema-stand"]')) === `wird gefragt seit ${datum(heute)}`,
  await textVon(zeile(seite, T1).locator('[data-kita="thema-stand"]')))
check('Die Zahlen: niemand hat geantwortet — drei Kinder ohne Antwort',
  await textVon(zeile(seite, T1).locator('[data-kita="thema-zahlen"]')) === '0 eingewilligt · 0 nicht eingewilligt · 3 ohne Antwort',
  await textVon(zeile(seite, T1).locator('[data-kita="thema-zahlen"]')))
check('Ohne Antwort bietet die Zeile vier Handgriffe: ansehen, bearbeiten, beenden, löschen',
  zeig(await knoepfe(seite, T1)) === zeig(['Kinder ansehen', 'Bearbeiten', FREIGEBEN, 'Beenden', 'Löschen']), zeig(await knoepfe(seite, T1)))

// Derselbe Titel noch einmal — anders geschrieben.
await maskeAuf(seite)
await seite.fill('#thema-titel', 'FOTOS IM GRUPPENRAUM').catch(() => {})
await seite.fill('#thema-text', 'Ein zweiter Versuch mit demselben Titel.').catch(() => {})
await speichern(seite)
await seite.waitForSelector('[data-kita="thema-fehler"]', { timeout: 10000 }).catch(() => {})
check('KERN: Ein Titel, den es im Haus schon gibt, bleibt mit dem Grund in der Maske stehen — nichts ist gespeichert, nichts verloren',
  (await textVon(seite.locator('[data-kita="thema-fehler"]'))).includes('gibt es in diesem Haus schon')
    && await seite.inputValue('#thema-text').catch(() => '') === 'Ein zweiter Versuch mit demselben Titel.' && await themenZahl() === 1,
  await textVon(seite.locator('[data-kita="thema-fehler"]')))
await seite.fill('#thema-titel', 'Ausflug mit Familie Einwbrowser').catch(() => {})
check('GEGENPROBE: Sobald die Leitung weitertippt, steht die Meldung nicht mehr da',
  await seite.locator('[data-kita="thema-fehler"]').count() === 0)
// Ein Titel aus Leerzeichen: Dem Browser genügt das als „ausgefüllt", dem Server nicht.
await seite.fill('#thema-titel', '   ').catch(() => {})
await speichern(seite)
await seite.waitForSelector('[data-kita="thema-fehler"]', { timeout: 10000 }).catch(() => {})
check('Ein Titel nur aus Leerzeichen: Die Maske sagt in der Sie-Form, was fehlt',
  await textVon(seite.locator('[data-kita="thema-fehler"]')) === 'Bitte geben Sie dem Thema einen Titel — etwa „Fotos im Gruppenraum".' && await themenZahl() === 1,
  await textVon(seite.locator('[data-kita="thema-fehler"]')))
await seite.fill('#thema-titel', 'Ausflug mit Familie Einwbrowser').catch(() => {})
await seite.fill('#thema-text', 'Wir fahren im Mai in den Wildpark.').catch(() => {})
await speichern(seite)
await seite.waitForSelector('[data-kita="thema-rueckfrage"]', { timeout: 10000 }).catch(() => {})
check('KERN: Steht der Nachname eines Kindes im Thema, fragt die Maske nach — gespeichert ist noch nichts',
  (await textVon(seite.locator('[data-kita="thema-rueckfrage"]'))).includes('„Einwbrowser“ — so heißt ein Kind dieses Hauses') && await themenZahl() === 1,
  await textVon(seite.locator('[data-kita="thema-rueckfrage"]')))
await bild(seite, '02-maske-rueckfrage')
await seite.locator('[data-kita="thema-trotzdem"]').click().catch(() => {})
check('„Trotzdem speichern" legt es an', await maskeZu(seite) && !!(await thema(T2)) && await themenZahl() === 2)

// ══ 3. Ändern ══════════════════════════════════════════════════════════════
console.log('\n=== 3. Ändern: Geschickt wird nur, was geändert wurde ===')
await seite.waitForSelector(`[data-kita="thema-zeile"][data-thema-id="${t1.id}"]`, { timeout: 15000 }).catch(() => {})
await maskeAuf(seite, zeile(seite, T1).locator('[data-kita="thema-bearbeiten"]'))
check('Die Maske zum Ändern bringt Titel und Text mit — den Text mit seinen Absätzen',
  await seite.inputValue('#thema-titel').catch(() => '') === T1 && await seite.inputValue('#thema-text').catch(() => '') === T1_TEXT
    && (await textVon(seite.locator('[role="dialog"] h2').first())).includes('Thema ändern'))
geschrieben.length = 0
await speichern(seite)
check('Unverändert gespeichert: Die Maske schließt mit „Nichts geändert" — und an den Server geht nichts',
  await maskeZu(seite) && await meldung(seite, 'success', 'Nichts geändert') && geschrieben.length === 0, zeig(geschrieben))

// Zwei Leitungen: Die erste öffnet die Maske, die zweite (der Träger) bessert inzwischen den Text.
await maskeAuf(seite, zeile(seite, T1).locator('[data-kita="thema-bearbeiten"]'))
const zweite = await sende(traeger, `/api/kita/einwilligungen/${t1.id}`, 'PATCH', { text: T1_GEBESSERT })
check('(Ausgangslage) Während die Maske offen ist, bessert eine zweite Leitung den Text', zweite.status === 200 && zeig(zweite.body.geaendert) === zeig(['text']), zeig(zweite))
geschrieben.length = 0
await seite.fill('#thema-titel', T1_NEU).catch(() => {})
await speichern(seite)
await maskeZu(seite)
const nachTitel = await prisma.kitaEinwilligungsthema.findUnique({ where: { id: t1.id } })
check('KERN: Die erste ändert nur den Titel — der neue Titel steht da, UND die Besserung der zweiten ist noch da',
  nachTitel?.titel === T1_NEU && nachTitel?.text === T1_GEBESSERT, zeig({ titel: nachTitel?.titel, text: nachTitel?.text }))
check('Geschickt hat die Maske dafür genau ein Feld: den Titel',
  geschrieben.length >= 1 && geschrieben.every(g => g.methode === 'PATCH' && zeig(Object.keys(g.rumpf ?? {})) === zeig(['titel'])), zeig(geschrieben))
await seite.waitForSelector(`[data-kita="thema-zeile"]:has-text("${T1_NEU}")`, { timeout: 15000 }).catch(() => {})
check('Danach zeigt die Liste, was jetzt gilt: den neuen Titel und den gebesserten Text',
  await zeile(seite, T1_NEU).count() === 1 && (await textVon(zeile(seite, T1_NEU).locator('[data-kita="thema-text"]'))).includes('im Gruppenraum und im Flur auf'),
  await textVon(zeile(seite, T1_NEU).locator('[data-kita="thema-text"]')))
await maskeAuf(seite, zeile(seite, T1_NEU).locator('[data-kita="thema-bearbeiten"]'))
geschrieben.length = 0
await seite.fill('#thema-text', `${T1_GEBESSERT}\n\nNamen stehen nicht dabei.`).catch(() => {})
await speichern(seite)
await maskeZu(seite)
const T1_ENDTEXT = `${T1_GEBESSERT}\n\nNamen stehen nicht dabei.`
check('GEGENPROBE: Wer nur den Text ändert, schickt nur den Text — und er ist gespeichert',
  geschrieben.length >= 1 && geschrieben.every(g => zeig(Object.keys(g.rumpf ?? {})) === zeig(['text']))
    && (await prisma.kitaEinwilligungsthema.findUnique({ where: { id: t1.id } }))?.text === T1_ENDTEXT, zeig(geschrieben))

// ══ 4. Die Kinder zu einem Thema ═══════════════════════════════════════════
console.log('\n=== 4. Je Kind: was gilt, und wer was geantwortet hat ===')
const a1 = await ja(mutter, anna, t1.id, MUTTER), a2 = await nein(vater, anna, t1.id), a3 = await ja(mutter, ben, t1.id, MUTTER)
check('(Ausgangslage) Die Mutter willigt für Anna und Ben ein, der Vater sagt für Anna Nein',
  a1.status === 201 && a2.status === 201 && a3.status === 201, zeig([a1, a2, a3]))
await zuDenEinwilligungen(seite)
check('KERN: Die Zahlen der Liste — ein Kind eingewilligt, eines nicht (ein Nein genügt), eines ohne Antwort',
  await textVon(zeile(seite, T1_NEU).locator('[data-kita="thema-zahlen"]')) === '1 eingewilligt · 1 nicht eingewilligt · 1 ohne Antwort',
  await textVon(zeile(seite, T1_NEU).locator('[data-kita="thema-zahlen"]')))
check('KERN: Mit der ersten Antwort bietet die Zeile kein „Bearbeiten" und kein „Löschen" mehr',
  zeig(await knoepfe(seite, T1_NEU)) === zeig(['Kinder ansehen', FREIGEBEN, 'Beenden']), zeig(await knoepfe(seite, T1_NEU)))
check('GEGENPROBE: Das Thema ohne Antwort hat weiter alle vier Handgriffe',
  zeig(await knoepfe(seite, T2)) === zeig(['Kinder ansehen', 'Bearbeiten', FREIGEBEN, 'Beenden', 'Löschen']), zeig(await knoepfe(seite, T2)))
check('Die Liste mit ihren Zahlen zu laden steht nicht im Zugriffsprotokoll', await zugriffe() === 0, `${await zugriffe()} Zeilen`)
await detailAuf(seite, T1_NEU)
check('KERN: „Kinder ansehen" steht im Zugriffsprotokoll — einmal', await zugriffe() === 1, `${await zugriffe()} Zeilen`)
const lage2 = await dialogLage(seite)
check('Die Ansicht steht ganz im Fenster, deckend, und nichts ragt über ihren Rand',
  lage2.imFenster && lage2.deckend && lage2.raus === 0 && lage2.breiter <= 1, zeig(lage2))
const detailText = await seite.locator('[data-kita="detail-text"]').innerText().catch(() => '')
check('Der Text steht ganz da, mit seinen Absätzen — so, wie ihn die Eltern lesen',
  detailText.trim() === T1_ENDTEXT, zeig(detailText))
check('Darüber steht, seit wann gefragt wird und wann „eingewilligt" gilt',
  await textVon(seite.locator('[data-kita="detail-stand"]')) === `Wird gefragt seit ${datum(heute)}. Eingewilligt ist, wenn mindestens ein sorgeberechtigter Elternteil Ja gesagt hat und keiner Nein.`,
  await textVon(seite.locator('[data-kita="detail-stand"]')))
check('Der Filter zählt: alle 3, eingewilligt 1, nicht eingewilligt 1, ohne Antwort 1',
  zeig(await texte(seite.locator('[data-kita="detail-filter"] button'))) === zeig(['Alle 3', 'Eingewilligt 1', 'Nicht eingewilligt 1', 'Ohne Antwort 1']),
  zeig(await texte(seite.locator('[data-kita="detail-filter"] button'))))
check('Die Kinder stehen nach Nachnamen, dann Vornamen: Anna, Ben, Cleo',
  zeig(await seite.locator('[data-kita="kindzeile"]').evaluateAll(l => l.map(e => e.getAttribute('data-kind')))) === zeig([anna, ben, cleo]))
const annaText = await textVon(kindzeile(seite, anna))
check('KERN: Anna — die Mutter hat eingewilligt, der Vater nicht: Es gilt „nicht eingewilligt"',
  await textVon(kindzeile(seite, anna).locator('[data-kita="kind-stand"]')) === 'nicht eingewilligt'
    && zeig((await texte(kindzeile(seite, anna).locator('[data-kita="kind-antwort"]'))).map(t => t.replace(/ · .*$/, '')).sort())
      === zeig([`${MUTTER}: eingewilligt`, `${VATER}: nicht eingewilligt`]), annaText)
check('Bei jeder Antwort steht, wann sie kam — mit Jahr',
  (await texte(kindzeile(seite, anna).locator('[data-kita="kind-antwort"]'))).every(t => / · \d{2}\.\d{2}\.\d{4}, \d{2}:\d{2}$/.test(t)), annaText)
check('Neben dem Kind steht seine Gruppe', annaText.includes('Einwbrowser, Anna Bärengruppe') && (await textVon(kindzeile(seite, cleo))).includes('Klein, Cleo Igelgruppe'), annaText)
check('KERN: Ben — eingewilligt; die Oma ohne Zugang steht als jemand da, der hier nicht antworten kann',
  await textVon(kindzeile(seite, ben).locator('[data-kita="kind-stand"]')) === 'eingewilligt'
    && await textVon(kindzeile(seite, ben).locator('[data-kita="kind-ohne-antwort"]')) === `${OMA}: hat keinen Zugang für Eltern — kann hier nicht antworten`,
  await textVon(kindzeile(seite, ben)))
check('KERN: Cleo — niemand ist sorgeberechtigt eingetragen, und genau das steht da',
  await textVon(kindzeile(seite, cleo).locator('[data-kita="kind-stand"]')) === 'noch keine Antwort'
    && await textVon(kindzeile(seite, cleo).locator('[data-kita="kind-niemand"]')) === 'Für dieses Kind ist niemand als sorgeberechtigt eingetragen — es kann niemand antworten.',
  await textVon(kindzeile(seite, cleo)))
const dialogKnoepfe = (await texte(seite.locator('[role="dialog"] button'))).filter(t => t)
check('KERN: Antworten kann hier niemand — außer dem Filter und „Schließen" hat die Ansicht keinen Knopf',
  zeig(dialogKnoepfe) === zeig(['Alle 3', 'Eingewilligt 1', 'Nicht eingewilligt 1', 'Ohne Antwort 1', 'Schließen']), zeig(dialogKnoepfe))
await bild(seite, '03-kinder')
await seite.locator('[data-kita="detail-filter"] [data-filter="nein"]').click().catch(() => {})
check('Der Filter „Nicht eingewilligt" zeigt genau Anna',
  zeig(await seite.locator('[data-kita="kindzeile"]').evaluateAll(l => l.map(e => e.getAttribute('data-kind')))) === zeig([anna])
    && await seite.locator('[data-kita="detail-filter"] [data-filter="nein"]').getAttribute('aria-pressed') === 'true')
await seite.locator('[data-kita="detail-filter"] [data-filter="offen"]').click().catch(() => {})
check('Der Filter „Ohne Antwort" zeigt genau Cleo',
  zeig(await seite.locator('[data-kita="kindzeile"]').evaluateAll(l => l.map(e => e.getAttribute('data-kind')))) === zeig([cleo]))
await seite.locator('[data-kita="detail-filter"] [data-filter="alle"]').click().catch(() => {})
/*
 * ERST WARTEN, DANN ZÄHLEN (die Gegenprobe `S36` wurde zuerst NICHT gefunden)
 * Eine Seite, die bei jedem Klick auf den Filter neu lädt, schreibt ihre Zeilen ins Protokoll, wenn der Server
 * geantwortet hat — nicht, wenn geklickt ist. Zuerst wurde hier sofort gezählt: Die drei Anfragen waren noch
 * unterwegs, es stand weiter EINE Zeile da, und der eingebaute Fehler fiel nicht auf.
 */
await seite.waitForTimeout(2000)
check('KERN: Der Filter blättert in dem, was geladen ist — im Zugriffsprotokoll steht weiter eine Zeile',
  await seite.locator('[data-kita="kindzeile"]').count() === 3 && await zugriffe() === 1, `${await zugriffe()} Zeilen`)
await detailZu(seite)

const a4 = await nein(mutter, ben, t1.id)
check('(Ausgangslage) Die Mutter nimmt ihre Einwilligung für Ben zurück', a4.status === 201 && a4.body.widerruf === true, zeig(a4))
await zuDenEinwilligungen(seite)
await detailAuf(seite, T1_NEU)
check('KERN: Ein Nein nach einem Ja heißt „widerrufen" — und für Ben gilt „nicht eingewilligt"',
  await textVon(kindzeile(seite, ben).locator('[data-kita="kind-stand"]')) === 'nicht eingewilligt'
    && (await textVon(kindzeile(seite, ben).locator('[data-kita="kind-antwort"]'))).startsWith(`${MUTTER}: widerrufen · `),
  await textVon(kindzeile(seite, ben)))
check('GEGENPROBE: Das Nein des Vaters, vor dem kein Ja stand, heißt weiter „nicht eingewilligt"',
  (await texte(kindzeile(seite, anna).locator('[data-kita="kind-antwort"]'))).some(t => t.startsWith(`${VATER}: nicht eingewilligt · `)), await textVon(kindzeile(seite, anna)))
await detailZu(seite)
check('Nach dem Schließen stehen in der Liste die neuen Zahlen',
  await textVon(zeile(seite, T1_NEU).locator('[data-kita="thema-zahlen"]')) === '0 eingewilligt · 2 nicht eingewilligt · 1 ohne Antwort',
  await textVon(zeile(seite, T1_NEU).locator('[data-kita="thema-zahlen"]')))

// ══ 5. Veraltete Liste ═════════════════════════════════════════════════════
console.log('\n=== 5. Die Liste ist veraltet: Der Server hat das letzte Wort ===')
const t2 = await thema(T2)
const t3id = (await sende(await anmelden(MAIL.leitung), '/api/kita/einwilligungen', 'POST', { locationId: H1, titel: T3, text: 'Wir cremen die Kinder im Sommer mit Sonnencreme der Kita ein.' })).body.id
await zuDenEinwilligungen(seite)
/*
 * DAS DRITTE THEMA, NICHT DAS ZWEITE (der erste Lauf dieser Prüfung)
 * Zuerst stand hier das zweite — in dessen Titel der Nachname eines Kindes steht. Der Server fragt dann erst
 * nach dem Namen (das tut er vor seiner Sperre), und die Maske zeigte die Rückfrage statt des Satzes, um den es
 * hier geht. Der Check war rot, die Seite hatte recht.
 */
await maskeAuf(seite, zeile(seite, T3).locator('[data-kita="thema-bearbeiten"]'))
const a5 = await nein(vater, anna, t3id)
check('(Ausgangslage) Während die Maske offen ist, antwortet der Vater auf dieses Thema', a5.status === 201, zeig(a5))
await seite.fill('#thema-text', 'Wir cremen die Kinder ab Mai ein.').catch(() => {})
await speichern(seite)
await seite.waitForSelector('[data-kita="thema-fehler"]', { timeout: 10000 }).catch(() => {})
const fest = await textVon(seite.locator('[data-kita="thema-fehler"]'))
check('KERN: Der Text steht jetzt fest — die Maske sagt es mit dem Satz des Servers, in der Sie-Form, und behält das Getippte',
  fest === 'Auf dieses Thema haben Eltern schon geantwortet — Titel und Text stehen damit fest. Wenn Sie etwas anderes fragen wollen: Beenden Sie das Thema und legen Sie ein neues an; die Eltern werden dann neu gefragt.'
    && await seite.inputValue('#thema-text').catch(() => '') === 'Wir cremen die Kinder ab Mai ein.', fest)
check('In der Datenbank steht der alte Text',
  (await prisma.kitaEinwilligungsthema.findUnique({ where: { id: t3id } }))?.text === 'Wir cremen die Kinder im Sommer mit Sonnencreme der Kita ein.')
await seite.locator('[data-kita="thema-maske"] button', { hasText: 'Abbrechen' }).click().catch(() => {})
await maskeZu(seite)
await seite.waitForTimeout(800)
check('KERN: Hinter der Maske ist die Liste neu geladen — „Bearbeiten" und „Löschen" stehen bei diesem Thema nicht mehr da',
  zeig(await knoepfe(seite, T3)) === zeig(['Kinder ansehen', FREIGEBEN, 'Beenden']), zeig(await knoepfe(seite, T3)))

check('(Ausgangslage) Das zweite Thema zeigt noch „Löschen"', (await knoepfe(seite, T2)).includes('Löschen'), zeig(await knoepfe(seite, T2)))
const a6 = await nein(mutter, anna, t2.id)
check('(Ausgangslage) Inzwischen antwortet die Mutter darauf', a6.status === 201, zeig(a6))
await zeile(seite, T2).locator('[data-kita="thema-loeschen"]').click().catch(() => {})
await frageKnopf(seite, 'Löschen')
check('KERN: Löschen geht dann nicht mehr — die Seite zeigt den Satz des Servers',
  await meldung(seite, 'error', 'es lässt sich beenden, aber nicht löschen') && await prisma.kitaEinwilligungsthema.count({ where: { id: t2.id } }) === 1)
await seite.waitForTimeout(800)
check('Und die Zeile bietet es danach nicht mehr an', zeig(await knoepfe(seite, T2)) === zeig(['Kinder ansehen', FREIGEBEN, 'Beenden']), zeig(await knoepfe(seite, T2)))

// ══ 6. Beenden ═════════════════════════════════════════════════════════════
console.log('\n=== 6. Ein Thema beenden ===')
await zeile(seite, T1_NEU).locator('[data-kita="thema-beenden"]').click().catch(() => {})
const frageText = await textVon(frage(seite))
check('Vor dem Beenden fragt die Seite — mit dem Titel, mit dem, was dann gilt, und damit, dass es nicht zurückgeht',
  frageText.includes('Thema beenden?') && frageText.includes(`Zu „${T1_NEU}“ wird dann nicht mehr gefragt, und für kein Kind gilt mehr „eingewilligt“.`)
    && frageText.includes('Die Antworten bleiben als Nachweis. Zurück geht das nicht'), frageText)
await bild(seite, '04-beenden-frage')
await frageKnopf(seite, 'Abbrechen')
await seite.waitForTimeout(500)
check('GEGENPROBE: „Abbrechen" beendet nichts',
  (await prisma.kitaEinwilligungsthema.findUnique({ where: { id: t1.id } }))?.beendetAm === null && await frage(seite).count() === 0)
await zeile(seite, T1_NEU).locator('[data-kita="thema-beenden"]').click().catch(() => {})
await frageKnopf(seite, 'Beenden')
check('Nach dem Bestätigen meldet die Seite „Thema beendet"', await meldung(seite, 'success', 'Thema beendet'))
await seite.waitForSelector(`[data-kita="thema-zeile"][data-thema-id="${t1.id}"] [data-kita="thema-stand"]:has-text("beendet")`, { timeout: 15000 }).catch(() => {})
const beendet = await prisma.kitaEinwilligungsthema.findUnique({ where: { id: t1.id } })
check('In der Datenbank ist es beendet — von der Leitung', !!beendet?.beendetAm && beendet.beendetVon === uLeitung.id, zeig(beendet))
check('KERN: In der Liste steht „beendet am" — und statt Zahlen, dass nichts mehr als eingewilligt gilt und vier Antworten bleiben',
  await textVon(zeile(seite, T1_NEU).locator('[data-kita="thema-stand"]')) === `beendet am ${datum(heute)}`
    && await textVon(zeile(seite, T1_NEU).locator('[data-kita="thema-zahlen"]')) === 'Gilt für kein Kind mehr als eingewilligt. 4 Antworten bleiben als Nachweis.',
  await textVon(zeile(seite, T1_NEU).locator('[data-kita="thema-zahlen"]')))
check('Ein beendetes Thema mit Antworten lässt sich nur noch ansehen',
  zeig(await knoepfe(seite, T1_NEU)) === zeig(['Kinder ansehen']), zeig(await knoepfe(seite, T1_NEU)))
check('Es steht jetzt am Ende der Liste, hinter den offenen',
  zeig(await seite.locator('[data-kita="thema-zeile"]').evaluateAll(l => l.map(e => e.getAttribute('data-thema-id')))) === zeig([t2.id, t3id, t1.id]))
await detailAuf(seite, T1_NEU)
check('KERN: Die Ansicht des beendeten Themas — jedes Kind „beendet", kein Filter, und die Antworten stehen weiter da',
  zeig(await texte(seite.locator('[data-kita="kind-stand"]'))) === zeig(['beendet', 'beendet', 'beendet'])
    && await seite.locator('[data-kita="detail-filter"]').count() === 0
    && await kindzeile(seite, anna).locator('[data-kita="kind-antwort"]').count() === 2
    && (await textVon(seite.locator('[data-kita="detail-stand"]'))).startsWith(`Beendet am ${datum(heute)} — es gilt für kein Kind mehr als eingewilligt.`),
  await textVon(seite.locator('[data-kita="thema-detail"]')))
check('KERN: Dort steht nicht mehr, wer noch antworten könnte — bei Cleo steht, dass keine Antwort kam, solange gefragt wurde',
  await seite.locator('[data-kita="kind-ohne-antwort"], [data-kita="kind-niemand"]').count() === 0
    && await textVon(kindzeile(seite, cleo).locator('[data-kita="kind-keine"]')) === 'Keine Antwort, solange gefragt wurde.'
    && await kindzeile(seite, ben).locator('[data-kita="kind-keine"]').count() === 0,
  await textVon(seite.locator('[data-kita="thema-detail"]')))
await bild(seite, '05-beendet')
await detailZu(seite)

// ══ 7. Löschen ═════════════════════════════════════════════════════════════
console.log('\n=== 7. Ein Thema löschen — nur ohne Antworten ===')
const t4id = (await sende(await anmelden(MAIL.leitung), '/api/kita/einwilligungen', 'POST', { locationId: H1, titel: T4, text: 'Das war ein Versehen.' })).body.id
await zuDenEinwilligungen(seite)
await zeile(seite, T4).locator('[data-kita="thema-loeschen"]').click().catch(() => {})
const loeschText = await textVon(frage(seite))
check('Vor dem Löschen fragt die Seite — mit dem Titel und damit, dass noch niemand geantwortet hat',
  loeschText.includes('Thema löschen?') && loeschText.includes(`„${T4}“ verschwindet — auch bei den Eltern. Geantwortet hat darauf noch niemand.`), loeschText)
await frageKnopf(seite, 'Abbrechen')
await seite.waitForTimeout(500)
check('GEGENPROBE: „Abbrechen" löscht nichts', await prisma.kitaEinwilligungsthema.count({ where: { id: t4id } }) === 1 && await zeile(seite, T4).count() === 1)
await zeile(seite, T4).locator('[data-kita="thema-loeschen"]').click().catch(() => {})
await frageKnopf(seite, 'Löschen')
check('Nach dem Bestätigen meldet die Seite „Thema gelöscht"', await meldung(seite, 'success', 'Thema gelöscht'))
await seite.waitForSelector(`[data-kita="thema-zeile"][data-thema-id="${t4id}"]`, { state: 'detached', timeout: 15000 }).catch(() => {})
check('Das Thema ist weg — aus der Liste und aus der Datenbank; die anderen drei stehen noch da',
  await zeile(seite, T4).count() === 0 && await prisma.kitaEinwilligungsthema.count({ where: { id: t4id } }) === 0 && await themenZahl() === 3)
check('Auf der Seite hebt sich jeder Knopf vom Grund ab', (await unlesbar(seite, '[data-kita="einwilligungen"]')).length === 0, zeig(await unlesbar(seite, '[data-kita="einwilligungen"]')))

// ══ 8. Der Träger ══════════════════════════════════════════════════════════
console.log('\n=== 8. Der Träger mit mehreren Häusern ===')
const fremd = await sende(traeger, '/api/kita/einwilligungen', 'POST', { locationId: H0, titel: T0, text: 'Ein Thema der Kita Regenbogen.' })
const imTraeger = await prisma.kitaEinwilligungsthema.count({ where: { customerId: A } })
check('(Ausgangslage) Im anderen Haus des Trägers gibt es jetzt auch ein Thema', fremd.status === 201 && imTraeger >= 4, zeig([fremd, imTraeger]))
const tr = await sitzung('gf@kita-regenbogen.de')
await zuDenEinwilligungen(tr.seite, '/company/kita')
check('Über alle Häuser stehen alle Themen des Trägers da — auch das des anderen Hauses',
  await tr.seite.locator('[data-kita="thema-zeile"]').count() === imTraeger && await zeile(tr.seite, T0).count() === 1
    && (await textVon(zeile(tr.seite, T0))).includes('Kita Regenbogen'), `${await tr.seite.locator('[data-kita="thema-zeile"]').count()} Zeilen, erwartet ${imTraeger}`)
const haeuser = await texte(tr.seite.locator('#einwilligungen-haus option'))
check('Der Träger wählt das Haus — die Auswahl nennt „Alle Häuser" und dieses Haus',
  haeuser[0] === 'Alle Häuser' && haeuser.includes('Waldhaus Einwilligungen') && haeuser.length >= 3, zeig(haeuser))
check('Über alle Häuser steht bei jedem Thema sein Haus',
  (await textVon(zeile(tr.seite, T2))).includes('Waldhaus Einwilligungen'), await textVon(zeile(tr.seite, T2)))
await tr.seite.selectOption('#einwilligungen-haus', H1).catch(() => {})
await tr.seite.waitForTimeout(400)
check('KERN: Mit diesem Haus gewählt stehen genau seine drei Themen da, das des anderen Hauses nicht — und das Haus steht nicht mehr in jeder Zeile',
  await tr.seite.locator('[data-kita="thema-zeile"]').count() === 3 && await zeile(tr.seite, T0).count() === 0
    && !(await textVon(zeile(tr.seite, T2))).includes('Waldhaus Einwilligungen'),
  `${await tr.seite.locator('[data-kita="thema-zeile"]').count()} Zeilen`)
await maskeAuf(tr.seite)
check('KERN: Ein neues Thema des Trägers bringt das GEWÄHLTE Haus mit — nicht das erste seiner Liste', await tr.seite.inputValue('#thema-haus').catch(() => '') === H1,
  await tr.seite.inputValue('#thema-haus').catch(() => 'kein Feld'))
await tr.seite.locator('[data-kita="thema-maske"] button', { hasText: 'Abbrechen' }).click().catch(() => {})
await tr.ctx.close()

// ══ 9. Die Fachkraft ═══════════════════════════════════════════════════════
console.log('\n=== 9. Die Fachkraft ===')
const fkCookie = await anmelden(MAIL.f1)
const fkListe = await sende(fkCookie, '/api/kita/einwilligungen', 'GET'), fkDetail = await sende(fkCookie, `/api/kita/einwilligungen/${t1.id}`, 'GET')
check('Die Fachkraft kommt an die Themen und an die Kinder dazu nicht heran (403)', fkListe.status === 403 && fkDetail.status === 403, zeig([fkListe.status, fkDetail.status]))
const fk = await sitzung(MAIL.f1, TELEFON)
await fk.seite.goto(`${BASIS}/employee/gruppe`, { waitUntil: 'domcontentloaded' })
await fk.seite.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
await fk.seite.waitForTimeout(1500)
const fkSeite = await textVon(fk.seite.locator('body'))
check('Auf ihrer Seite steht von den Einwilligungen nichts — die Ansicht für die Gruppe gibt es noch nicht',
  fkSeite.length > 50 && !/Einwilligung/i.test(fkSeite), fkSeite.slice(0, 120))
await fk.ctx.close()

// ══ 10. Am Telefon ═════════════════════════════════════════════════════════
console.log('\n=== 10. Die Leitung am Telefon ===')
const tel = await sitzung(MAIL.leitung, TELEFON)
await zuDenEinwilligungen(tel.seite)
check('Die Seite ist am Telefon nicht breiter als der Bildschirm', await ueberbreit(tel.seite) <= 1, `${await ueberbreit(tel.seite)}px`)
const wozuBreite = await tel.seite.locator('[data-kita="einwilligungen-wozu"]').evaluate(e => Math.round(e.getBoundingClientRect().width)).catch(() => 0)
check('KERN: Der Satz oben hat am Telefon seine Zeile für sich — der Knopf steht darunter, nicht daneben',
  wozuBreite >= 240, `${wozuBreite}px breit`)
check('Die drei Themen stehen da, mit ihren Handgriffen', await tel.seite.locator('[data-kita="thema-zeile"]').count() === 3
  && zeig(await knoepfe(tel.seite, T3)) === zeig(['Kinder ansehen', FREIGEBEN, 'Beenden']))
await bild(tel.seite, '06-telefon-liste')
await detailAuf(tel.seite, T2)
const lage3 = await dialogLage(tel.seite)
check('Die Ansicht der Kinder steht am Telefon ganz im Fenster, und nichts ragt über ihren Rand',
  lage3.imFenster && lage3.deckend && lage3.raus === 0 && lage3.breiter <= 1, zeig(lage3))
check('Auch dort hebt sich jeder Knopf vom Grund ab', (await unlesbar(tel.seite, '[role="dialog"]')).length === 0, zeig(await unlesbar(tel.seite, '[role="dialog"]')))
await bild(tel.seite, '07-telefon-kinder')
await tel.ctx.close()
await lt.ctx.close()

// ══ Schluss ════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
check('Auf keiner der Seiten ist ein Fehler im Browser aufgetreten', ausnahmen.length === 0, ausnahmen.slice(0, 3).join(' · '))
await browser.close()
await endzustand()
check('Endzustand: Edition aus, kein Thema, keine Antwort, kein Haus, kein Kind, kein Konto dieser Prüfung',
  !(await prisma.customer.findUnique({ where: { id: A } })).kitaEdition
    && await prisma.kitaEinwilligungsthema.count({ where: { OR: [{ locationId: H1 }, { customerId: A, titel: T0 }] } }) === 0
    && await prisma.kindEinwilligung.count({ where: { kindId: { in: [anna, ben, cleo] } } }) === 0
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { locationId: H1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fail ? 1 : 0)
