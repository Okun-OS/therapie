// Nachweis (Browser) §349: die Abstimmungen — bei der Leitung und bei den
// Eltern.
//
//     node pruefungen/browser/kita-abstimmungen.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `al-kita-abstimmungen` NICHT ZEIGEN KANN
// Die Regeln und die Schnittstellen sind dort bewiesen. Hier geht es um das,
// was ein Mensch auf dem Bildschirm vorfindet — mit einem echten Browser:
//
//   • Die Leitung baut eine Abstimmung mit zwei Fragen, einer Folgefrage und
//     drei Möglichkeiten zusammen; eine Eingabe, die nicht geht, bleibt mit
//     ihrem Grund in der Maske stehen; steht der Nachname eines Kindes im
//     Text, fragt die Maske nach.
//   • Eltern finden „Abstimmungen" in ihrer Leiste — mit einem Punkt, solange
//     eine Antwort fehlt — und antworten JE KIND. Die Folgefrage erscheint
//     erst mit der Antwort, an der sie hängt, und verschwindet mit ihr.
//   • Was die andere sorgeberechtigte Person angekreuzt hat, steht schon da
//     und lässt sich ändern.
//   • Die Leitung sieht je Kind die Antwort und die Auszählung, trägt für ein
//     Kind ein und nimmt zurück — und im Zugriffsprotokoll steht dafür EIN
//     Eintrag je Öffnen, nicht einer je Handgriff.
//   • Liegt eine Antwort vor, stehen Fragen und Gruppen fest; der Titel lässt
//     sich trotzdem ändern.
//   • Nach dem letzten Tag antworten Eltern nicht mehr; die Leitung trägt noch
//     ein.
//   • Eine Abstimmung für eine Gruppe, die es nicht mehr gibt, wird beim
//     Speichern nicht stillschweigend eine für das ganze Haus.
//   • Der Träger mit mehreren Häusern wählt das Haus — in der Liste und in
//     der Maske; ein Kreuz an einer Gruppe wandert beim Wechsel nicht mit.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus mit drei Gruppen, vier Kindern und
// eigenen Zugängen), nichts Gedeckeltes zählen (genaue Texte und Zahlen), jede
// Fähigkeit mit Gegenprobe.
//
// WAS SIE MISST, STATT ES ZU LESEN
// Ob ein Dialog ganz im Fenster steht, ob die Seite am Telefon breiter ist als
// der Bildschirm, ob „Abstimmungen" auch auf einem schmalen Telefon in seine
// Spalte passt, ob eine Zeile zum Ankreuzen hoch genug für einen Daumen ist.
//
// WAS SIE NICHT PRÜFEN KANN
// Ein echtes Telefon — das hier ist ein Browser in Telefonbreite.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'abst-browser-haus'
const G1 = 'abst-browser-gruppe-eins', G2 = 'abst-browser-gruppe-zwei', G3 = 'abst-browser-gruppe-drei'
const MAIL = {
  leitung: 'abst-browser-leitung@pruefung.test', mutter: 'abst-browser-mutter@pruefung.test',
  vater: 'abst-browser-vater@pruefung.test',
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
  for (const m of ['kindAbstimmungsantwort', 'kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[m].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  const abst = (await prisma.kitaAbstimmung.findMany({ where: { locationId: H1 }, select: { id: true } })).map(a => a.id)
  await prisma.kindAbstimmungsantwort.deleteMany({ where: { abstimmungId: { in: abst } } })
  await prisma.kitaAbstimmung.deleteMany({ where: { locationId: H1 } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: [G1, G2, G3] } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: [G1, G2, G3] } } })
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

// ══ Einrichten ═════════════════════════════════════════════════════════════
const hash = await bcrypt.hash('Test1234!', 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Abstimmungen', address: 'Prüfweg 16', city: 'Berlin', state: 'BE', adminId: 'abst-browser' } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Bärengruppe', type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: G2, locationId: H1, name: 'Igelgruppe', type: 'gruppe', sortOrder: 2 } })
await prisma.planningUnit.create({ data: { id: G3, locationId: H1, name: 'Spatzengruppe', type: 'gruppe', sortOrder: 3 } })
const uLeitung = await prisma.user.create({ data: { email: MAIL.leitung, name: 'Abstimmung Browser Leitung', role: 'admin', passwordHash: hash, customerId: A, locationId: H1 } })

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
const uMutter = await prisma.user.create({ data: { email: MAIL.mutter, name: 'Abstimmung Browser Mutter', role: 'sorgeberechtigt', passwordHash: hash, customerId: A } })
const uVater = await prisma.user.create({ data: { email: MAIL.vater, name: 'Abstimmung Browser Vater', role: 'sorgeberechtigt', passwordHash: hash, customerId: A } })
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const T = n => tagPlus(heute, n)
const kurz = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`
const lang = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`

const AB = T(-200)
const kind = async (vorname, nachname, unitId) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
const mia = await kind('Mia', 'Abstbrowser', G1)
const ben = await kind('Ben', 'Abstbrowser', G2)
const berta = await kind('Berta', 'Klein', G1)
await kind('Carl', 'Gross', G2)
const verbinde = async (kindId, name, verhaeltnis, userId) => {
  const k = await sende(traeger, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis, sorgeberechtigt: true })
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
}
await verbinde(mia, 'Abstimmung Browser Mutter', 'Mutter', uMutter.id)
await verbinde(ben, 'Abstimmung Browser Mutter', 'Mutter', uMutter.id)
await verbinde(mia, 'Abstimmung Browser Vater', 'Vater', uVater.id)

console.log(`Ausgangszustand: Edition an, ein eigenes Haus mit drei Gruppen und vier Kindern; die Mutter hat zwei davon, der Vater eines — heute ist der ${kurz(heute)}\n`)

// Deutsche Umgebung für den Browser und das Bild der ganzen Seite: Begründung in `kita-nachweise.mjs`.
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: BILDER ? 2 : 1, isMobile: true, hasTouch: true, locale: 'de-DE' }
const SCHMAL = { viewport: { width: 320, height: 640 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'de-DE' }
const RECHNER = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: BILDER ? 2 : 1, locale: 'de-DE' }

const ausnahmen = []
/** Was React im Entwicklungsmodus beanstandet (doppelte Schlüssel, falsch geschachtelte Elemente) — im fertigen Bau schweigt es. */
const warnungen = []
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
  ctx.on('page', seite => {
    seite.on('pageerror', e => {
      if (!/Failed to fetch|NetworkError|The operation was aborted/i.test(String(e.message))) ausnahmen.push(String(e.message).slice(0, 160))
    })
    seite.on('console', m => {
      if (m.type() === 'error' && /^Warning: /.test(m.text())) warnungen.push(m.text().slice(0, 160))
    })
  })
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
  const stil = getComputedStyle(el)
  const grund = (stil.backgroundColor.match(/rgba?\(([^)]+)\)/)?.[1] ?? '').split(',').map(x => parseFloat(x))
  return {
    imFenster: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1,
    breiter: el.scrollWidth - el.clientWidth, raus,
    deckend: stil.opacity === '1' && grund.length >= 3 && (grund[3] === undefined || grund[3] === 1),
  }
}).catch(() => ({ imFenster: false, breiter: 99, raus: 99, deckend: false }))
const lageGut = l => l.imFenster && l.breiter <= 0 && l.raus === 0 && l.deckend
/** Eine gespeicherte Antwort in fester Form — die Datenbank gibt die Felder eines Objekts in ihrer eigenen Reihenfolge zurück. */
const kanon = a => JSON.stringify(Object.keys(a ?? {}).sort().map(k => [k, a[k]]))

// ── Die Leitung ──────────────────────────────────────────────────────────────
// Die Leitung eines Hauses hat die Seite unter `/admin/kita`, der Träger unter `/company/kita`.
const zuDenAbstimmungen = async (seite, wo = '/admin/kita') => {
  await seite.goto(`${BASIS}${wo}`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-kita-reiter="abstimmungen"]', { timeout: 30000 }).catch(() => {})
  await seite.locator('[data-kita-reiter="abstimmungen"]').click().catch(() => {})
  // Auf die GELADENE Liste warten, nicht auf die Karte — die steht schon da, während sie lädt.
  await seite.waitForSelector('[data-kita="abstimmungen-leer"], [data-kita="abstimmungen-liste"]', { timeout: 30000 }).catch(() => {})
}
const zeile = (seite, titel) => seite.locator('[data-kita="abstimmung-zeile"]', { hasText: titel })
const maske = seite => seite.locator('[data-kita="abstimmung-maske"]')
const frage = (seite, nr) => maske(seite).locator(`[data-kita="frage"][data-frage-nr="${nr}"]`)
const maskeAuf = async (seite, knopf) => {
  await knopf.click().catch(() => {})
  await seite.waitForSelector('[data-kita="abstimmung-maske"]', { timeout: 10000 }).catch(() => {})
  // Die Maske fährt herein — gemessen wird, wenn sie steht.
  await seite.waitForTimeout(500)
}
const speichern = seite => seite.locator('[data-kita="abstimmung-speichern"]').click().catch(() => {})
const maskeZu = seite => seite.waitForSelector('[data-kita="abstimmung-maske"]', { state: 'detached', timeout: 15000 }).then(() => true).catch(() => false)
const anzahl = () => prisma.kitaAbstimmung.count({ where: { locationId: H1 } })
const abstimmung = titel => prisma.kitaAbstimmung.findFirst({ where: { locationId: H1, titel } })
const antwortVon = async (abstimmungId, kindId) => prisma.kindAbstimmungsantwort.findFirst({ where: { abstimmungId, kindId } })
const zugriffe = () => prisma.kitaZugriff.count({ where: { userId: uLeitung.id, art: 'abstimmung' } })
const detail = seite => seite.locator('[data-kita="abstimmung-detail"]')
const detailAuf = async (seite, titel) => {
  await zeile(seite, titel).locator('[data-kita="abstimmung-antworten"]').click().catch(() => {})
  await seite.waitForSelector('[data-kita="abstimmung-detail"]', { timeout: 15000 }).catch(() => {})
  await seite.waitForTimeout(500)
}
const kindzeile = (seite, kindId) => detail(seite).locator(`[data-kita="antwortzeile"][data-kind="${kindId}"]`)
/** Die Auszählung, wie sie dasteht: je Frage „Möglichkeit Zahl, …". */
const zaehlung = seite => detail(seite).locator('[data-kita="auszaehlung-frage"]').evaluateAll(l => l.map(f =>
  [...f.querySelectorAll('[data-kita="auszaehlung-zeile"]')]
    .map(z => `${z.firstElementChild.textContent.trim()} ${z.querySelector('[data-kita="stimmen"]').textContent.trim()}`).join(', ')))

// ── Die Eltern ───────────────────────────────────────────────────────────────
const zurSeite = async seite => {
  await seite.goto(`${BASIS}/eltern/abstimmungen`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-eltern="abstimmung"], [data-eltern="abstimmungen-leer"]', { timeout: 30000 }).catch(() => {})
  await seite.waitForTimeout(300)
}
const karte = (seite, titel) => seite.locator('[data-eltern="abstimmung"]', { hasText: titel })
const kindblock = (seite, titel, kindId) => karte(seite, titel).locator(`[data-eltern="abstimmung-kind"][data-kind="${kindId}"]`)
const kreuz = (block, optionId) => block.locator(`input[value="${optionId}"]`)
const fragenImBlock = block => block.locator('[data-abstimmung="frage"]').count()
const punkt = seite => seite.locator('[data-eltern="abstimmungen-punkt"]').count()
const leistenname = seite => seite.locator('nav[aria-label="Eltern-Bereich"] a[href="/eltern/abstimmungen"]').getAttribute('aria-label').catch(() => null)

// ══ 1. Die Leitung legt an ═════════════════════════════════════════════════
console.log('=== 1. Die Leitung baut eine Abstimmung mit einer Folgefrage ===')
const lt = await sitzung(MAIL.leitung)
const seite = lt.seite
await zuDenAbstimmungen(seite)
// §367 Nur das, was der Name sagt: Bis dahin gehörte „dann die Kinder" zum Vergleich — und er wäre rot geworden,
// als die Einwilligungen dazwischenkamen.
check('Der Reiter „Abstimmungen" steht gleich hinter den Terminen',
  JSON.stringify(await seite.locator('[data-kita-reiter]').evaluateAll(l => l.map(b => b.getAttribute('data-kita-reiter')).slice(2, 4)))
    === JSON.stringify(['termine', 'abstimmungen']))
check('Noch ist keine da — und die Seite sagt, wozu sie gut ist',
  /Noch keine Abstimmung/.test(await textVon(seite.locator('[data-kita="abstimmungen-leer"]'))) && await anzahl() === 0)

await maskeAuf(seite, seite.locator('[data-kita="abstimmung-neu"]'))
check('Die Maske steht ganz im Fenster, deckend, und nichts ragt über ihren Rand', lageGut(await dialogLage(seite)), JSON.stringify(await dialogLage(seite)))
check('Eine Frage steht schon da, mit „Ja" und „Nein" — und der letzte Tag ist in zwei Wochen',
  await maske(seite).locator('[data-kita="frage"]').count() === 1
    && JSON.stringify(await frage(seite, 1).locator('input[data-kita="option"]').evaluateAll(l => l.map(i => i.value))) === JSON.stringify(['Ja', 'Nein'])
    && await seite.locator('#abstimmung-bis').inputValue() === T(14))
check('In einem Haus mit Gruppen steht dabei, für wen sie gilt, wenn keine angekreuzt ist',
  /ganze Haus/.test(await textVon(maske(seite).locator('[data-kita="abstimmung-fuer-wen"]'))))

// Eine Eingabe, die nicht geht: Der Titel ist zu kurz.
await seite.fill('#abstimmung-titel', 'ab')
await frage(seite, 1).locator('input[id$="-text"]').fill('Kommt Ihr Kind zum Sommerfest?')
await speichern(seite)
await seite.waitForSelector('[data-kita="abstimmung-fehler"]', { timeout: 10000 }).catch(() => {})
check('Ein zu kurzer Titel: Die Maske bleibt offen und nennt den Grund — angelegt ist nichts',
  /Titel/.test(await textVon(seite.locator('[data-kita="abstimmung-fehler"]'))) && await maske(seite).count() === 1 && await anzahl() === 0,
  await textVon(seite.locator('[data-kita="abstimmung-fehler"]')))

await seite.fill('#abstimmung-titel', 'Sommerfest (Browser)')
check('Mit der Berichtigung verschwindet die Meldung — sie galt dem Titel, wie er war',
  await seite.locator('[data-kita="abstimmung-fehler"]').count() === 0)
await seite.locator('[data-kita="frage-neu"]').click().catch(() => {})
check('„+ Weitere Frage" hängt eine zweite an', await maske(seite).locator('[data-kita="frage"]').count() === 2)
check('Erst die ZWEITE Frage lässt sich an eine frühere hängen — die erste hat das Feld nicht',
  await frage(seite, 1).locator('select[id$="-wenn"]').count() === 0 && await frage(seite, 2).locator('select[id$="-wenn"]').count() === 1)
await frage(seite, 2).locator('input[id$="-text"]').fill('Was bringen Sie mit?')
await frage(seite, 2).locator('input[data-kita="option"]').nth(0).fill('Kuchen')
await frage(seite, 2).locator('input[data-kita="option"]').nth(1).fill('Salat')
check('Bei zwei Möglichkeiten gibt es keinen Knopf zum Entfernen — weniger als zwei geht nicht',
  await frage(seite, 2).locator('[data-kita="option-entfernen"]').count() === 0)
await frage(seite, 2).locator('[data-kita="option-neu"]').click().catch(() => {})
await frage(seite, 2).locator('input[data-kita="option"]').nth(2).fill('Getränke').catch(() => {})
check('GEGENPROBE: Mit der dritten Möglichkeit steht an jeder einer', await frage(seite, 2).locator('[data-kita="option-entfernen"]').count() === 3)
await frage(seite, 2).locator('select[id$="-art"]').selectOption('mehrere').catch(() => {})
await frage(seite, 2).locator('input[id$="-pflicht"]').uncheck().catch(() => {})
await frage(seite, 2).locator('select[id$="-wenn"]').selectOption({ label: 'nur bei „Ja“ auf Frage 1' }).catch(() => {})
await bild(seite, '01-maske-zwei-fragen')
await speichern(seite)
check('Gespeichert: Die Maske schließt sich', await maskeZu(seite))
await seite.waitForSelector('[data-kita="abstimmung-zeile"]', { timeout: 15000 }).catch(() => {})
const sommer = await abstimmung('Sommerfest (Browser)')
const [q1, q2] = sommer?.fragen ?? []
const ja = q1?.optionen?.[0]?.id, nein = q1?.optionen?.[1]?.id
const [kuchen, salat, getraenke] = (q2?.optionen ?? []).map(o => o.id)
check('In der Datenbank steht, was zusammengeklickt wurde: zwei Fragen, die zweite freiwillig, mit mehreren Kreuzen und nur bei „Ja"',
  !!sommer && sommer.fragen.length === 2 && sommer.unitIds.length === 0 && sommer.bisTag === T(14)
    && q1.text === 'Kommt Ihr Kind zum Sommerfest?' && q1.art === 'eine' && q1.pflicht === true && !q1.wenn
    && JSON.stringify(q1.optionen.map(o => o.text)) === JSON.stringify(['Ja', 'Nein'])
    && q2.text === 'Was bringen Sie mit?' && q2.art === 'mehrere' && q2.pflicht === false
    && JSON.stringify(q2.optionen.map(o => o.text)) === JSON.stringify(['Kuchen', 'Salat', 'Getränke'])
    && q2.wenn?.frage === q1.id && q2.wenn?.option === ja,
  JSON.stringify(sommer?.fragen))
const zs = await textVon(zeile(seite, 'Sommerfest (Browser)'))
check('In der Liste: für das ganze Haus, zwei Fragen, läuft bis zum letzten Tag — und 0 von 4 Kindern beantwortet',
  /Für das ganze Haus/.test(zs) && /2 Fragen/.test(zs) && zs.includes(`läuft bis`) && zs.includes(lang(T(14))) && /0 von 4 Kindern beantwortet/.test(zs), zs)

// ══ 2. Der Nachname eines Kindes ═══════════════════════════════════════════
console.log('\n=== 2. Der Nachname eines Kindes im Text, und eine Abstimmung nur für eine Gruppe ===')
await maskeAuf(seite, seite.locator('[data-kita="abstimmung-neu"]'))
await seite.fill('#abstimmung-titel', 'Ausflug der Bären (Browser)')
await seite.fill('#abstimmung-beschreibung', 'Wir fahren in den Tierpark. Familie Abstbrowser fährt mit dem Auto.')
await seite.locator(`#abstimmung-gruppe-${G1}`).check().catch(() => {})
await frage(seite, 1).locator('input[id$="-text"]').fill('Darf Ihr Kind mit auf den Ausflug?')
check('Mit dem Kreuz an der Bärengruppe steht da, dass sie nur für die angekreuzten Gruppen gilt',
  /nur für die angekreuzten Gruppen/.test(await textVon(maske(seite).locator('[data-kita="abstimmung-fuer-wen"]'))))
await speichern(seite)
await seite.waitForSelector('[data-kita="abstimmung-rueckfrage"]', { timeout: 10000 }).catch(() => {})
const rf = await textVon(seite.locator('[data-kita="abstimmung-rueckfrage"]'))
check('Steht der Nachname eines Kindes im Text, fragt die Maske nach — gespeichert ist noch nichts',
  rf.includes('Abstbrowser') && /Trotzdem speichern/.test(rf) && await anzahl() === 1, rf)
await seite.fill('#abstimmung-beschreibung', 'Wir fahren in den Tierpark. Familie Abstbrowser fährt mit dem Auto!')
check('GEGENPROBE: Jede Änderung nimmt die Rückfrage zurück — sie galt dem Text, wie er war',
  await seite.locator('[data-kita="abstimmung-rueckfrage"]').count() === 0)
await speichern(seite)
await seite.waitForSelector('[data-kita="abstimmung-rueckfrage"]', { timeout: 10000 }).catch(() => {})
check('… und beim nächsten Speichern kommt sie wieder — der Name steht ja noch da',
  await seite.locator('[data-kita="abstimmung-rueckfrage"]').count() === 1 && await anzahl() === 1)
await seite.locator('[data-kita="abstimmung-trotzdem"]').click().catch(() => {})
check('„Trotzdem speichern" legt sie an', await maskeZu(seite) && await anzahl() === 2)
const ausflug = await abstimmung('Ausflug der Bären (Browser)')
const [a1] = ausflug?.fragen ?? []
const aJa = a1?.optionen?.[0]?.id
await seite.waitForFunction(() => document.querySelectorAll('[data-kita="abstimmung-zeile"]').length === 2, { timeout: 15000 }).catch(() => {})
const za = await textVon(zeile(seite, 'Ausflug der Bären (Browser)'))
check('Sie gilt nur für die Bärengruppe: eine Frage, 0 von 2 Kindern',
  JSON.stringify(ausflug?.unitIds) === JSON.stringify([G1]) && /Für Bärengruppe/.test(za) && /eine Frage/.test(za) && /0 von 2 Kindern beantwortet/.test(za), za)
check('Kein Knopf der Liste ist unlesbar', (await unlesbar(seite, '[data-kita="abstimmungen"]')).length === 0, (await unlesbar(seite, '[data-kita="abstimmungen"]')).join(' · '))
await bild(seite, '02-liste-leitung')

// ══ 3. Die Mutter ══════════════════════════════════════════════════════════
console.log('\n=== 3. Die Mutter antwortet — je Kind ===')
const mu = await sitzung(MAIL.mutter, TELEFON)
await mu.seite.waitForSelector('nav[aria-label="Eltern-Bereich"]', { timeout: 30000 }).catch(() => {})
const leiste = mu.seite.locator('nav[aria-label="Eltern-Bereich"] a')
check('In der Leiste der Eltern stehen vier Dinge: Meine Kinder, Termine, Abstimmungen, Konto',
  JSON.stringify((await leiste.allInnerTexts()).map(x => x.trim())) === JSON.stringify(['Meine Kinder', 'Termine', 'Abstimmungen', 'Konto']))
await mu.seite.waitForSelector('[data-eltern="abstimmungen-punkt"]', { timeout: 15000 }).catch(() => {})
check('An „Abstimmungen" steht ein Punkt — zwei warten auf eine Antwort, und wer vorgelesen bekommt, hört es',
  await punkt(mu.seite) === 1 && /2 warten auf Ihre Antwort/.test(await leistenname(mu.seite) ?? ''), String(await leistenname(mu.seite)))
await leiste.nth(2).click().catch(() => {})
await mu.seite.waitForSelector('[data-eltern="abstimmung"]', { timeout: 30000 }).catch(() => {})
check('Der Eintrag führt auf die Seite und ist dort der aktive',
  new URL(mu.seite.url()).pathname === '/eltern/abstimmungen' && await leiste.nth(2).getAttribute('aria-current').catch(() => null) === 'page')
check('Zwei Karten — der Ausflug vor dem Sommerfest (beide laufen gleich lang, dann nach dem Namen)',
  JSON.stringify(await mu.seite.locator('[data-eltern="abstimmung"] h2').allInnerTexts()) === JSON.stringify(['Ausflug der Bären (Browser)', 'Sommerfest (Browser)']))
const fuer = titel => karte(mu.seite, titel).locator('[data-eltern="abstimmung-fuer"]').allInnerTexts()
check('Das Sommerfest fragt für beide Kinder, jedes mit eigenem Formular',
  JSON.stringify(await fuer('Sommerfest (Browser)')) === JSON.stringify(['Für Ben', 'Für Mia'])
    && await karte(mu.seite, 'Sommerfest (Browser)').locator('form').count() === 2)
check('GEGENPROBE: Der Ausflug der Bären fragt nur für Mia — Ben ist bei den Igeln',
  JSON.stringify(await fuer('Ausflug der Bären (Browser)')) === JSON.stringify(['Für Mia']))
const ganz = (await mu.seite.locator('[data-eltern="abstimmungen"]').innerText())
check('Von Gruppen, anderen Kindern und Zahlen steht nichts da',
  !/Bärengruppe|Igelgruppe|Berta|Carl|beantwortet/.test(ganz))

const bMia = kindblock(mu.seite, 'Sommerfest (Browser)', mia)
const bBen = kindblock(mu.seite, 'Sommerfest (Browser)', ben)
check('Zuerst steht nur die erste Frage da — die Folgefrage ist nicht gestellt', await fragenImBlock(bMia) === 1)
const hoehen = await bMia.locator('label').evaluateAll(l => l.map(x => Math.round(x.getBoundingClientRect().height)))
check('Jede Zeile zum Ankreuzen ist hoch genug für einen Daumen (44 Pixel)', hoehen.length === 2 && hoehen.every(h => h >= 44), JSON.stringify(hoehen))
await kreuz(bMia, ja).check().catch(() => {})
await bMia.locator('[data-abstimmung="frage"]').nth(1).waitFor({ timeout: 5000 }).catch(() => {})
check('Mit „Ja" erscheint die Folgefrage — als freiwillig und mit mehreren Kreuzen gekennzeichnet',
  await fragenImBlock(bMia) === 2 && /Was bringen Sie mit\?\s*\(freiwillig\) — mehrere möglich/.test(await textVon(bMia.locator('[data-abstimmung="frage"]').nth(1).locator('legend'))),
  await textVon(bMia.locator('[data-abstimmung="frage"]').nth(1).locator('legend')))
check('GEGENPROBE: Bei Ben, wo nichts angekreuzt ist, steht weiter nur die erste', await fragenImBlock(bBen) === 1)
await kreuz(bMia, kuchen).check().catch(() => {})
await kreuz(bMia, salat).check().catch(() => {})
await kreuz(bMia, nein).check().catch(() => {})
await mu.seite.waitForTimeout(200)
check('Mit „Nein" verschwindet die Folgefrage wieder', await fragenImBlock(bMia) === 1)
await kreuz(bMia, ja).check().catch(() => {})
await bMia.locator('[data-abstimmung="frage"]').nth(1).waitFor({ timeout: 5000 }).catch(() => {})
await kreuz(bMia, salat).uncheck().catch(() => {})
await bild(mu.seite, '03-telefon-eltern-formular')

// Ohne Antwort auf die Pflichtfrage: Ben.
await bBen.locator('[data-eltern="antwort-senden"]').click().catch(() => {})
await bBen.locator('[data-eltern="antwort-fehler"]').waitFor({ timeout: 10000 }).catch(() => {})
check('Senden ohne Kreuz: Die Pflichtfrage wird genannt, gespeichert ist nichts',
  /Bitte beantworten Sie „Kommt Ihr Kind zum Sommerfest\?"/.test(await textVon(bBen.locator('[data-eltern="antwort-fehler"]')))
    && await prisma.kindAbstimmungsantwort.count({ where: { abstimmungId: sommer?.id } }) === 0,
  await textVon(bBen.locator('[data-eltern="antwort-fehler"]')))
check('… und die Meldung steht bei Ben, nicht bei Mia', await bMia.locator('[data-eltern="antwort-fehler"]').count() === 0)

await bMia.locator('[data-eltern="antwort-senden"]').click().catch(() => {})
await bMia.locator('[data-eltern="antwort-herkunft"]').waitFor({ timeout: 15000 }).catch(() => {})
const wMia = await textVon(bMia.locator('[data-abstimmung="worte"]'))
check('Gesendet: Statt des Formulars steht die Antwort in Worten da — „Ja", und nur der Kuchen',
  await bMia.locator('form').count() === 0 && wMia === 'Kommt Ihr Kind zum Sommerfest? Ja Was bringen Sie mit? Kuchen', wMia)
check('Darunter steht, dass es ihre eigene Antwort ist', /^Ihre Antwort vom /.test(await textVon(bMia.locator('[data-eltern="antwort-herkunft"]'))))
const xMia = await antwortVon(sommer?.id, mia)
check('In der Datenbank: eine Antwort für Mia, von den Eltern, mit ihrem Konto — der Salat, den sie wieder abgewählt hat, steht nicht darin',
  kanon(xMia?.antworten) === kanon({ [q1.id]: [ja], [q2.id]: [kuchen] }) && xMia?.quelle === 'eltern' && xMia?.beantwortetVon === uMutter.id,
  JSON.stringify(xMia?.antworten))
check('GEGENPROBE: Für Ben ist nichts gespeichert — sein Formular steht weiter offen',
  await antwortVon(sommer?.id, ben) === null && await bBen.locator('form').count() === 1)
await mu.seite.waitForTimeout(800)
check('Der Punkt bleibt: Für Ben und für den Ausflug fehlt die Antwort noch',
  await punkt(mu.seite) === 1 && /2 warten/.test(await leistenname(mu.seite) ?? ''), String(await leistenname(mu.seite)))
check('Am Telefon ist die Seite nicht breiter als der Bildschirm', await ueberbreit(mu.seite) <= 0)
check('Kein Knopf der Seite ist unlesbar', (await unlesbar(mu.seite)).length === 0, (await unlesbar(mu.seite)).join(' · '))
const frei = await mu.seite.evaluate(() => {
  window.scrollTo(0, document.documentElement.scrollHeight)
  const z = [...document.querySelectorAll('[data-eltern="abstimmung"]')].pop()?.getBoundingClientRect()
  const n = document.querySelector('nav[aria-label="Eltern-Bereich"]')?.getBoundingClientRect()
  return z && n ? Math.round(n.top - z.bottom) : -999
})
check('Ganz unten verdeckt die Leiste die letzte Karte nicht', frei >= 0, `${frei}px Abstand`)
await bild(mu.seite, '04-telefon-eltern-beantwortet')

// Ein schmales Telefon: Passt „Abstimmungen" in seine Spalte?
const sm = await sitzung(MAIL.mutter, SCHMAL)
await sm.seite.waitForSelector('nav[aria-label="Eltern-Bereich"]', { timeout: 30000 }).catch(() => {})
const spalten = await sm.seite.locator('nav[aria-label="Eltern-Bereich"] a').evaluateAll(l => l.map(a => {
  const r = a.getBoundingClientRect()
  return { oben: Math.round(r.top), hoch: Math.round(r.height), breit: Math.round(r.width), ragt: a.scrollWidth - a.clientWidth }
}))
check('Auf 320 Pixeln Breite: vier Einträge in EINER Reihe, gleich breit — und kein Wort ragt aus seiner Spalte',
  spalten.length === 4 && spalten.every(m => m.oben === spalten[0].oben && m.hoch === spalten[0].hoch && Math.abs(m.breit - spalten[0].breit) <= 1 && m.ragt <= 0)
    && await ueberbreit(sm.seite) <= 0, JSON.stringify(spalten))
await bild(sm.seite, '05-schmales-telefon')
await sm.ctx.close()

// ══ 4. Der Vater ═══════════════════════════════════════════════════════════
console.log('\n=== 4. Der Vater — dieselbe Antwort, für dasselbe Kind ===')
const va = await sitzung(MAIL.vater, TELEFON)
await zurSeite(va.seite)
const vMia = kindblock(va.seite, 'Sommerfest (Browser)', mia)
check('Er sieht Mias Antwort schon — „von einer anderen sorgeberechtigten Person"',
  await textVon(vMia.locator('[data-abstimmung="worte"]')) === 'Kommt Ihr Kind zum Sommerfest? Ja Was bringen Sie mit? Kuchen'
    && /^Beantwortet von einer anderen sorgeberechtigten Person am /.test(await textVon(vMia.locator('[data-eltern="antwort-herkunft"]'))),
  await textVon(vMia.locator('[data-eltern="antwort-herkunft"]')))
check('GEGENPROBE: Ben ist nicht sein Kind — für ihn steht nichts da',
  await va.seite.locator(`[data-eltern="abstimmung-kind"][data-kind="${ben}"]`).count() === 0
    && !/Ben/.test(await va.seite.locator('[data-eltern="abstimmungen"]').innerText()))
await vMia.locator('[data-eltern="antwort-aendern"]').click().catch(() => {})
await vMia.locator('form').waitFor({ timeout: 5000 }).catch(() => {})
check('„Ändern" öffnet das Formular mit dem, was dasteht: „Ja" und der Kuchen sind angekreuzt, der Salat nicht',
  await kreuz(vMia, ja).isChecked().catch(() => false) && await kreuz(vMia, kuchen).isChecked().catch(() => false)
    && !(await kreuz(vMia, salat).isChecked().catch(() => true)) && !(await kreuz(vMia, nein).isChecked().catch(() => true)))
await kreuz(vMia, nein).check().catch(() => {})
await vMia.locator('[data-eltern="antwort-abbrechen"]').click().catch(() => {})
check('„Abbrechen" lässt alles, wie es war — auf dem Bildschirm und in der Datenbank',
  await vMia.locator('form').count() === 0
    && await textVon(vMia.locator('[data-abstimmung="worte"]')) === 'Kommt Ihr Kind zum Sommerfest? Ja Was bringen Sie mit? Kuchen'
    && kanon((await antwortVon(sommer?.id, mia))?.antworten) === kanon({ [q1.id]: [ja], [q2.id]: [kuchen] }))
await vMia.locator('[data-eltern="antwort-aendern"]').click().catch(() => {})
await vMia.locator('form').waitFor({ timeout: 5000 }).catch(() => {})
check('Beim zweiten Öffnen steht wieder die gespeicherte Antwort da, nicht das abgebrochene „Nein"',
  await kreuz(vMia, ja).isChecked().catch(() => false) && !(await kreuz(vMia, nein).isChecked().catch(() => true)))
await kreuz(vMia, nein).check().catch(() => {})
await vMia.locator('[data-eltern="antwort-senden"]').click().catch(() => {})
await va.seite.waitForFunction(id => !document.querySelector(`[data-eltern="abstimmung-kind"][data-kind="${id}"] form`), mia, { timeout: 15000 }).catch(() => {})
const xMia2 = await antwortVon(sommer?.id, mia)
check('Er ändert auf „Nein": Es bleibt EINE Antwort für Mia, jetzt von ihm — und der Kuchen ist mit der Folgefrage weggefallen',
  await prisma.kindAbstimmungsantwort.count({ where: { abstimmungId: sommer?.id, kindId: mia } }) === 1
    && kanon(xMia2?.antworten) === kanon({ [q1.id]: [nein] }) && xMia2?.beantwortetVon === uVater.id
    && await textVon(vMia.locator('[data-abstimmung="worte"]')) === 'Kommt Ihr Kind zum Sommerfest? Nein',
  JSON.stringify(xMia2?.antworten))
await mu.seite.reload({ waitUntil: 'domcontentloaded' }).catch(() => {})
await mu.seite.waitForSelector('[data-eltern="abstimmung"]', { timeout: 30000 }).catch(() => {})
check('Bei der Mutter steht jetzt seine Antwort — als die einer anderen sorgeberechtigten Person',
  await textVon(bMia.locator('[data-abstimmung="worte"]')) === 'Kommt Ihr Kind zum Sommerfest? Nein'
    && /^Beantwortet von einer anderen sorgeberechtigten Person/.test(await textVon(bMia.locator('[data-eltern="antwort-herkunft"]'))))
await vMia.locator('[data-eltern="antwort-zuruecknehmen"]').click().catch(() => {})
await vMia.locator('[data-eltern="zuruecknehmen-frage"]').waitFor({ timeout: 5000 }).catch(() => {})
check('„Antwort zurücknehmen" fragt erst nach — noch ist die Antwort da',
  /Die Antwort für Mia zurücknehmen\?/.test(await textVon(vMia.locator('[data-eltern="zuruecknehmen-frage"]'))) && await antwortVon(sommer?.id, mia) !== null,
  await textVon(vMia.locator('[data-eltern="zuruecknehmen-frage"]')))
await vMia.getByRole('button', { name: 'Abbrechen', exact: true }).click().catch(() => {})
check('„Abbrechen" lässt sie stehen',
  await vMia.locator('[data-eltern="zuruecknehmen-frage"]').count() === 0 && kanon((await antwortVon(sommer?.id, mia))?.antworten) === kanon({ [q1.id]: [nein] }))
await vMia.locator('[data-eltern="antwort-zuruecknehmen"]').click().catch(() => {})
await vMia.locator('[data-eltern="zuruecknehmen-ja"]').click().catch(() => {})
await vMia.locator('form').waitFor({ timeout: 15000 }).catch(() => {})
check('GEGENPROBE: Mit „Zurücknehmen" bestätigt ist die Antwort weg, das leere Formular steht wieder da',
  await antwortVon(sommer?.id, mia) === null && await vMia.locator('form').count() === 1
    && !(await kreuz(vMia, ja).isChecked().catch(() => true)) && !(await kreuz(vMia, nein).isChecked().catch(() => true)))
await kreuz(vMia, ja).check().catch(() => {})
await vMia.locator('[data-abstimmung="frage"]').nth(1).waitFor({ timeout: 5000 }).catch(() => {})
await kreuz(vMia, getraenke).check().catch(() => {})
await vMia.locator('[data-eltern="antwort-senden"]').click().catch(() => {})
await vMia.locator('[data-eltern="antwort-herkunft"]').waitFor({ timeout: 15000 }).catch(() => {})
check('Er antwortet neu: „Ja", Getränke', kanon((await antwortVon(sommer?.id, mia))?.antworten) === kanon({ [q1.id]: [ja], [q2.id]: [getraenke] }))
await va.ctx.close()

// ══ 5. Die Leitung sieht die Antworten ═════════════════════════════════════
console.log('\n=== 5. Die Leitung sieht die Antworten, trägt ein und nimmt zurück ===')
await zuDenAbstimmungen(seite)
check('In der Liste steht jetzt 1 von 4', /1 von 4 Kindern beantwortet/.test(await textVon(zeile(seite, 'Sommerfest (Browser)'))))
const vorher = await zugriffe()
await detailAuf(seite, 'Sommerfest (Browser)')
check('Die Antworten stehen ganz im Fenster, deckend, und nichts ragt über den Rand', lageGut(await dialogLage(seite)), JSON.stringify(await dialogLage(seite)))
check('Oben die Zahl: 1 von 4 Kindern', /1 von 4 Kindern beantwortet/.test(await textVon(detail(seite).locator('[data-kita="detail-zahlen"]'))))
check('Die Auszählung: Ja 1, Nein 0 — und bei der Folgefrage Getränke 1',
  JSON.stringify(await zaehlung(seite)) === JSON.stringify(['Ja 1, Nein 0', 'Kuchen 0, Salat 0, Getränke 1']), JSON.stringify(await zaehlung(seite)))
const balken = await detail(seite).locator('[data-kita="auszaehlung-zeile"]').evaluateAll(l => l.map(z => {
  const spur = z.children[1], voll = spur.firstElementChild
  return Math.round(100 * voll.getBoundingClientRect().width / spur.getBoundingClientRect().width)
}))
check('Die Balken sind so lang wie die Zahlen: voll bei „Ja" und „Getränke", leer bei den anderen',
  JSON.stringify(balken) === JSON.stringify([100, 0, 0, 0, 100]), JSON.stringify(balken))
check('Vier Kinder, jedes mit seiner Gruppe — nach dem Nachnamen',
  JSON.stringify(await detail(seite).locator('[data-kita="antwortzeile"]').evaluateAll(l => l.map(z => z.querySelector('p').textContent.trim() + ' · ' + (z.querySelector('p + span')?.textContent.trim() ?? ''))))
    === JSON.stringify(['Abstbrowser, Ben · Igelgruppe', 'Abstbrowser, Mia · Bärengruppe', 'Gross, Carl · Igelgruppe', 'Klein, Berta · Bärengruppe']),
  JSON.stringify(await detail(seite).locator('[data-kita="antwortzeile"]').evaluateAll(l => l.map(z => z.querySelector('p').textContent.trim() + ' · ' + (z.querySelector('p + span')?.textContent.trim() ?? '')))))
check('Bei Mia steht die Antwort in Worten, und dass sie von den Eltern kommt',
  await textVon(kindzeile(seite, mia).locator('[data-abstimmung="worte"]')) === 'Kommt Ihr Kind zum Sommerfest? Ja Was bringen Sie mit? Getränke'
    && /^von den Eltern/.test(await textVon(kindzeile(seite, mia).locator('[data-kita="antwort-quelle"]'))))
check('Bei Berta steht „Noch keine Antwort" — und kein Knopf zum Zurücknehmen',
  await textVon(kindzeile(seite, berta).locator('[data-abstimmung="worte"]')) === 'Noch keine Antwort'
    && await kindzeile(seite, berta).locator('[data-kita="antwort-zuruecknehmen"]').count() === 0)
check('Das Öffnen steht im Zugriffsprotokoll: genau ein Eintrag', await zugriffe() === vorher + 1, `${vorher} → ${await zugriffe()}`)
await bild(seite, '06-antworten-leitung')

await kindzeile(seite, berta).locator('[data-kita="antwort-eintragen"]').click().catch(() => {})
await kindzeile(seite, berta).locator('[data-kita="antwort-eintrag"]').waitFor({ timeout: 5000 }).catch(() => {})
await kindzeile(seite, berta).locator('[data-kita="antwort-speichern"]').click().catch(() => {})
await kindzeile(seite, berta).locator('[data-kita="eintrag-fehler"]').waitFor({ timeout: 10000 }).catch(() => {})
check('Eintragen ohne Kreuz: Auch der Leitung wird die Pflichtfrage genannt — gespeichert ist nichts',
  /Bitte beantworten Sie/.test(await textVon(kindzeile(seite, berta).locator('[data-kita="eintrag-fehler"]'))) && await antwortVon(sommer?.id, berta) === null)
await kreuz(kindzeile(seite, berta), nein).check().catch(() => {})
await kindzeile(seite, berta).locator('[data-kita="antwort-speichern"]').click().catch(() => {})
await kindzeile(seite, berta).locator('[data-kita="antwort-quelle"]').waitFor({ timeout: 15000 }).catch(() => {})
const xBerta = await antwortVon(sommer?.id, berta)
check('Für Berta „Nein" eingetragen: in der Zeile in Worten, mit „von der Einrichtung eingetragen" — und so auch in der Datenbank',
  await textVon(kindzeile(seite, berta).locator('[data-abstimmung="worte"]')) === 'Kommt Ihr Kind zum Sommerfest? Nein'
    && /^von der Einrichtung eingetragen/.test(await textVon(kindzeile(seite, berta).locator('[data-kita="antwort-quelle"]')))
    && kanon(xBerta?.antworten) === kanon({ [q1.id]: [nein] }) && xBerta?.quelle === 'einrichtung')
check('Die Zahlen sind mitgegangen: 2 von 4, Ja 1 und Nein 1 — und die Folgefrage sagt, dass sie nur bei einer von beiden gestellt war',
  /2 von 4 Kindern beantwortet/.test(await textVon(detail(seite).locator('[data-kita="detail-zahlen"]')))
    && JSON.stringify(await zaehlung(seite)) === JSON.stringify(['Ja 1, Nein 1', 'Kuchen 0, Salat 0, Getränke 1'])
    && /gestellt bei 1 von 2/.test(await textVon(detail(seite).locator('[data-kita="auszaehlung-frage"]').nth(1))),
  `${JSON.stringify(await zaehlung(seite))} · ${await textVon(detail(seite).locator('[data-kita="auszaehlung-frage"]').nth(1))}`)
check('Im Zugriffsprotokoll ist dafür KEIN weiterer Eintrag entstanden — die Liste wurde nicht neu geladen', await zugriffe() === vorher + 1, `${vorher} → ${await zugriffe()}`)
// Zurücknehmen fragt erst nach — zuerst an der Antwort der ELTERN.
await kindzeile(seite, mia).locator('[data-kita="antwort-zuruecknehmen"]').click().catch(() => {})
await kindzeile(seite, mia).locator('[data-kita="zuruecknehmen-frage"]').waitFor({ timeout: 5000 }).catch(() => {})
check('Bei einer Antwort der Eltern fragt „Zurücknehmen" nach — und sagt, dass sie nicht benachrichtigt werden',
  await textVon(kindzeile(seite, mia).locator('[data-kita="zuruecknehmen-frage"] p')) === 'Die Antwort der Eltern zurücknehmen? Benachrichtigt werden sie nicht.'
    && await antwortVon(sommer?.id, mia) !== null, await textVon(kindzeile(seite, mia).locator('[data-kita="zuruecknehmen-frage"]')))
await kindzeile(seite, mia).getByRole('button', { name: 'Abbrechen', exact: true }).click().catch(() => {})
check('„Abbrechen" lässt sie stehen — in der Zeile, in der Auszählung und in der Datenbank',
  await kindzeile(seite, mia).locator('[data-kita="zuruecknehmen-frage"]').count() === 0
    && kanon((await antwortVon(sommer?.id, mia))?.antworten) === kanon({ [q1.id]: [ja], [q2.id]: [getraenke] })
    && JSON.stringify(await zaehlung(seite)) === JSON.stringify(['Ja 1, Nein 1', 'Kuchen 0, Salat 0, Getränke 1']))
await kindzeile(seite, berta).locator('[data-kita="antwort-zuruecknehmen"]').click().catch(() => {})
await kindzeile(seite, berta).locator('[data-kita="zuruecknehmen-frage"]').waitFor({ timeout: 5000 }).catch(() => {})
check('Beim eigenen Eintrag fragt sie nach dem Eintrag der Einrichtung',
  await textVon(kindzeile(seite, berta).locator('[data-kita="zuruecknehmen-frage"] p')) === 'Den Eintrag der Einrichtung für dieses Kind zurücknehmen?')
await kindzeile(seite, berta).locator('[data-kita="zuruecknehmen-ja"]').click().catch(() => {})
await seite.waitForFunction(id => !document.querySelector(`[data-kita="antwortzeile"][data-kind="${id}"] [data-kita="antwort-quelle"]`), berta, { timeout: 15000 }).catch(() => {})
check('GEGENPROBE: Bestätigt — Berta hat wieder keine Antwort, es steht 1 von 4 und Nein 0 da',
  await antwortVon(sommer?.id, berta) === null && await textVon(kindzeile(seite, berta).locator('[data-abstimmung="worte"]')) === 'Noch keine Antwort'
    && /1 von 4 Kindern beantwortet/.test(await textVon(detail(seite).locator('[data-kita="detail-zahlen"]')))
    && JSON.stringify(await zaehlung(seite)) === JSON.stringify(['Ja 1, Nein 0', 'Kuchen 0, Salat 0, Getränke 1']))
// Noch einmal eintragen — die Abstimmung braucht für das Folgende zwei Antworten.
await kindzeile(seite, berta).locator('[data-kita="antwort-eintragen"]').click().catch(() => {})
await kindzeile(seite, berta).locator('[data-kita="antwort-eintrag"]').waitFor({ timeout: 5000 }).catch(() => {})
await kreuz(kindzeile(seite, berta), ja).check().catch(() => {})
await kindzeile(seite, berta).locator('[data-abstimmung="frage"]').nth(1).waitFor({ timeout: 5000 }).catch(() => {})
await kreuz(kindzeile(seite, berta), salat).check().catch(() => {})
await kindzeile(seite, berta).locator('[data-kita="antwort-speichern"]').click().catch(() => {})
await kindzeile(seite, berta).locator('[data-kita="antwort-quelle"]').waitFor({ timeout: 15000 }).catch(() => {})
check('Auch die Leitung bekommt die Folgefrage erst mit „Ja" — eingetragen: Ja, Salat',
  kanon((await antwortVon(sommer?.id, berta))?.antworten) === kanon({ [q1.id]: [ja], [q2.id]: [salat] })
    && JSON.stringify(await zaehlung(seite)) === JSON.stringify(['Ja 2, Nein 0', 'Kuchen 0, Salat 1, Getränke 1']), JSON.stringify(await zaehlung(seite)))
await detail(seite).getByRole('button', { name: 'Schließen', exact: true }).last().click().catch(() => {})
await seite.waitForSelector('[data-kita="abstimmung-detail"]', { state: 'detached', timeout: 10000 }).catch(() => {})
await seite.waitForFunction(() => /2 von 4/.test(document.querySelector('[data-kita="abstimmungen-liste"]')?.textContent ?? ''), { timeout: 15000 }).catch(() => {})
check('Nach dem Schließen steht in der Liste 2 von 4', /2 von 4 Kindern beantwortet/.test(await textVon(zeile(seite, 'Sommerfest (Browser)'))))

// ══ 6. Ändern, wenn Antworten vorliegen ════════════════════════════════════
console.log('\n=== 6. Liegen Antworten vor, stehen Fragen und Gruppen fest ===')
await maskeAuf(seite, zeile(seite, 'Sommerfest (Browser)').locator('[data-kita="abstimmung-bearbeiten"]'))
check('Die Maske sagt es: Es liegen schon 2 Antworten vor',
  /liegen schon 2 Antworten vor/.test(await textVon(maske(seite).locator('[data-kita="abstimmung-fest"]'))))
check('Fragen, Möglichkeiten und Gruppen lassen sich nicht anfassen — und es gibt keinen Knopf, der eine Frage oder Möglichkeit dazutäte oder wegnähme',
  await frage(seite, 1).locator('input[id$="-text"]').isDisabled().catch(() => false)
    && await frage(seite, 2).locator('input[data-kita="option"]').first().isDisabled().catch(() => false)
    && await frage(seite, 2).locator('select[id$="-wenn"]').isDisabled().catch(() => false)
    && await seite.locator(`#abstimmung-gruppe-${G1}`).isDisabled().catch(() => false)
    && await maske(seite).locator('[data-kita="frage-neu"], [data-kita="option-neu"], [data-kita="frage-entfernen"], [data-kita="option-entfernen"]').count() === 0)
check('GEGENPROBE: Titel, Beschreibung und der letzte Tag bleiben offen',
  !(await seite.locator('#abstimmung-titel').isDisabled()) && !(await seite.locator('#abstimmung-beschreibung').isDisabled()) && !(await seite.locator('#abstimmung-bis').isDisabled()))
await seite.fill('#abstimmung-titel', 'Sommerfest im Garten (Browser)')
await speichern(seite)
const zu6 = await maskeZu(seite)
const sommer2 = await prisma.kitaAbstimmung.findUnique({ where: { id: sommer?.id ?? '' } })
check('Der neue Titel wird angenommen — die Fragen sind dieselben geblieben, die Antworten auch',
  zu6 && sommer2?.titel === 'Sommerfest im Garten (Browser)'
    && JSON.stringify(sommer2.fragen.map(f => [f.id, f.text, f.optionen.map(o => o.id)])) === JSON.stringify(sommer.fragen.map(f => [f.id, f.text, f.optionen.map(o => o.id)]))
    && await prisma.kindAbstimmungsantwort.count({ where: { abstimmungId: sommer?.id } }) === 2,
  await textVon(seite.locator('[data-kita="abstimmung-fehler"]')))
if (!zu6) await maske(seite).getByRole('button', { name: 'Abbrechen', exact: true }).click().catch(() => {})
await seite.waitForFunction(() => /Sommerfest im Garten/.test(document.querySelector('[data-kita="abstimmungen-liste"]')?.textContent ?? ''), { timeout: 15000 }).catch(() => {})
await maskeAuf(seite, zeile(seite, 'Ausflug der Bären (Browser)').locator('[data-kita="abstimmung-bearbeiten"]'))
check('GEGENPROBE: Beim Ausflug liegt noch nichts vor — kein Hinweis, die Frage lässt sich ändern, „+ Weitere Frage" ist da',
  await maske(seite).locator('[data-kita="abstimmung-fest"]').count() === 0
    && !(await frage(seite, 1).locator('input[id$="-text"]').isDisabled().catch(() => true))
    && await maske(seite).locator('[data-kita="frage-neu"]').count() === 1
    && await seite.locator(`#abstimmung-gruppe-${G1}`).isChecked().catch(() => false))
await maske(seite).getByRole('button', { name: 'Abbrechen', exact: true }).click().catch(() => {})
await maskeZu(seite)

// ══ 7. Nach dem letzten Tag ════════════════════════════════════════════════
console.log('\n=== 7. Nach dem letzten Tag ===')
await prisma.kitaAbstimmung.update({ where: { id: ausflug?.id ?? '' }, data: { bisTag: T(-1) } })
await zurSeite(mu.seite)
check('Bei der Mutter rückt der beendete Ausflug hinter das Sommerfest',
  JSON.stringify(await mu.seite.locator('[data-eltern="abstimmung"] h2').allInnerTexts()) === JSON.stringify(['Sommerfest im Garten (Browser)', 'Ausflug der Bären (Browser)']))
const kAusflug = kindblock(mu.seite, 'Ausflug der Bären (Browser)', mia)
check('Dort steht „Beendet am …" — kein Formular, kein Knopf, und der Hinweis, sich an die Einrichtung zu wenden',
  (await textVon(karte(mu.seite, 'Ausflug der Bären (Browser)').locator('[data-eltern="abstimmung-stand"]'))).includes(`Beendet am`)
    && (await textVon(karte(mu.seite, 'Ausflug der Bären (Browser)').locator('[data-eltern="abstimmung-stand"]'))).includes(lang(T(-1)))
    && await karte(mu.seite, 'Ausflug der Bären (Browser)').locator('form, button').count() === 0
    && await textVon(kAusflug.locator('[data-abstimmung="worte"]')) === 'Für dieses Kind wurde nicht geantwortet.'
    && /in der Einrichtung Bescheid/.test(await textVon(kAusflug.locator('[data-eltern="abstimmung-beendet"]'))),
  await textVon(karte(mu.seite, 'Ausflug der Bären (Browser)')))
// Der Punkt kommt mit einer eigenen Anfrage des Rahmens, einen Augenblick nach den Karten. Ohne dieses Warten war der
// Check in einem von vier Läufen rot — gelesen, bevor die Antwort da war.
await mu.seite.waitForSelector('[data-eltern="abstimmungen-punkt"]', { timeout: 15000 }).catch(() => {})
check('Der Punkt zählt sie nicht mehr: Es wartet nur noch eine — das Sommerfest für Ben',
  await punkt(mu.seite) === 1 && /eine wartet auf Ihre Antwort/.test(await leistenname(mu.seite) ?? ''), String(await leistenname(mu.seite)))

await zuDenAbstimmungen(seite)
check('Bei der Leitung steht „beendet am …" an der Zeile', (await textVon(zeile(seite, 'Ausflug der Bären (Browser)').locator('[data-kita="abstimmung-stand"]'))).startsWith('beendet am'))
await detailAuf(seite, 'Ausflug der Bären (Browser)')
check('In den Antworten steht, dass Eltern nicht mehr antworten können, die Leitung aber noch eintragen kann',
  /Eltern können nicht mehr antworten, Sie können noch eintragen/.test(await textVon(detail(seite))))
await kindzeile(seite, mia).locator('[data-kita="antwort-eintragen"]').click().catch(() => {})
await kindzeile(seite, mia).locator('[data-kita="antwort-eintrag"]').waitFor({ timeout: 5000 }).catch(() => {})
await kreuz(kindzeile(seite, mia), aJa).check().catch(() => {})
await kindzeile(seite, mia).locator('[data-kita="antwort-speichern"]').click().catch(() => {})
await kindzeile(seite, mia).locator('[data-kita="antwort-quelle"]').waitFor({ timeout: 15000 }).catch(() => {})
check('… und sie trägt für Mia „Ja" ein — nach dem letzten Tag',
  kanon((await antwortVon(ausflug?.id, mia))?.antworten) === kanon({ [a1.id]: [aJa] }) && (await antwortVon(ausflug?.id, mia))?.quelle === 'einrichtung')
await detail(seite).getByRole('button', { name: 'Schließen', exact: true }).last().click().catch(() => {})
await seite.waitForSelector('[data-kita="abstimmung-detail"]', { state: 'detached', timeout: 10000 }).catch(() => {})
await maskeAuf(seite, zeile(seite, 'Ausflug der Bären (Browser)').locator('[data-kita="abstimmung-bearbeiten"]'))
check('In der Maske steht, dass ein neuer letzter Tag sie wieder öffnet', /Mit einem neuen letzten Tag öffnen Sie sie wieder/.test(await textVon(maske(seite))))
await maske(seite).getByRole('button', { name: 'Abbrechen', exact: true }).click().catch(() => {})
await maskeZu(seite)
await zurSeite(mu.seite)
check('Die Mutter sieht den Eintrag der Einrichtung — als solchen, und ohne Knopf zum Ändern',
  await textVon(kAusflug.locator('[data-abstimmung="worte"]')) === 'Darf Ihr Kind mit auf den Ausflug? Ja'
    && /^Von der Einrichtung für Sie eingetragen am /.test(await textVon(kAusflug.locator('[data-eltern="antwort-herkunft"]')))
    && await karte(mu.seite, 'Ausflug der Bären (Browser)').locator('form, button').count() === 0,
  await textVon(kAusflug))

// ══ 8. Ohne Netz, und der Punkt geht aus ═══════════════════════════════════
console.log('\n=== 8. Ohne Netz — und der Punkt geht aus, wenn nichts mehr wartet ===')
const bBen2 = kindblock(mu.seite, 'Sommerfest im Garten (Browser)', ben)
await kreuz(bBen2, nein).check().catch(() => {})
await mu.ctx.setOffline(true)
await bBen2.locator('[data-eltern="antwort-senden"]').click().catch(() => {})
await bBen2.locator('[data-eltern="antwort-fehler"]').waitFor({ timeout: 15000 }).catch(() => {})
check('Ohne Netz: Es steht da, dass es nicht ging — das Kreuz bleibt im Formular, gespeichert ist nichts',
  /Verbindung|Netz|offline/i.test(await textVon(bBen2.locator('[data-eltern="antwort-fehler"]')))
    && await kreuz(bBen2, nein).isChecked().catch(() => false) && await antwortVon(sommer?.id, ben) === null,
  await textVon(bBen2.locator('[data-eltern="antwort-fehler"]')))
/*
 * §349 (Nachbesserung) DER BROWSER MELDET „WIEDER IM NETZ" — UND DAS AUFFRISCHEN SCHEITERT TROTZDEM
 * Hier stand: Netz an, anderthalb Sekunden warten, „das Kreuz steht immer noch da". Das war in einem von zehn
 * Läufen rot, und zu Recht: Scheiterte die Anfrage, die mit dem „online" des Browsers losgeht, verschwand das ganze
 * Formular hinter der Fehlermeldung. Der Check hing am Zufall — und hat nur deshalb einen Fehler gefunden.
 *
 * Jetzt wird der Fall HERGESTELLT: Das Netz bleibt aus, und der Seite wird gemeldet, es sei wieder da. Die Anfrage
 * abzufangen geht hier nicht — sie läuft über den Service Worker, an dem `route` vorbeigeht (so war der erste
 * Versuch dieser Prüfung dreimal rot, ohne dass an der Seite etwas falsch war).
 */
const fehlerkasten = () => mu.seite.locator('[data-eltern="abstimmungen-fehler"]')
const elternGelesen = seite => seite.waitForResponse(
  r => new URL(r.url()).pathname === '/api/eltern/abstimmungen' && r.request().method() === 'GET' && r.ok(), { timeout: 15000 }).then(() => true, () => false)
const meldeOnline = () => mu.seite.evaluate(() => { window.dispatchEvent(new Event('online')) })
await meldeOnline()
await fehlerkasten().waitFor({ timeout: 15000 }).catch(() => {})
check('„Wieder im Netz", aber das Auffrischen scheitert: Es steht da, mit „Stand von vorhin" — und das Formular bleibt, mit dem Kreuz',
  /Verbindung/.test(await textVon(fehlerkasten())) && /Stand von vorhin/.test(await textVon(mu.seite.locator('[data-eltern="abstimmungen-von-vorhin"]')))
    && await kreuz(bBen2, nein).isChecked({ timeout: 3000 }).catch(() => false),
  await textVon(fehlerkasten()))
await mu.ctx.setOffline(false)
// Erst weiter, wenn wirklich wieder etwas durchgeht — das „online" des Browsers sagt das nicht.
for (let i = 0; i < 40; i++) {
  if (await mu.seite.evaluate(() => fetch('/api/health', { cache: 'no-store' }).then(r => r.ok, () => false)).catch(() => false)) break
  await mu.seite.waitForTimeout(250)
}
let gelesen = elternGelesen(mu.seite)
await meldeOnline()
const kamDurch = await gelesen
await fehlerkasten().waitFor({ state: 'detached', timeout: 15000 }).catch(() => {})
check('GEGENPROBE: Geht das Auffrischen durch, ist die Meldung weg — das Kreuz steht immer noch da',
  kamDurch && await fehlerkasten().count() === 0 && await kreuz(bBen2, nein).isChecked({ timeout: 3000 }).catch(() => false))
await bBen2.locator('[data-eltern="antwort-senden"]').click().catch(() => {})
await bBen2.locator('[data-eltern="antwort-herkunft"]').waitFor({ timeout: 15000 }).catch(() => {})
check('GEGENPROBE: Jetzt geht es durch — „Nein" für Ben',
  kanon((await antwortVon(sommer?.id, ben))?.antworten) === kanon({ [q1.id]: [nein] }) && (await antwortVon(sommer?.id, ben))?.beantwortetVon === uMutter.id)
await mu.seite.waitForFunction(() => !document.querySelector('[data-eltern="abstimmungen-punkt"]'), { timeout: 15000 }).catch(() => {})
check('Damit wartet nichts mehr: Der Punkt ist weg, ohne dass die Seite gewechselt wurde — und der Eintrag heißt wieder nur „Abstimmungen"',
  await punkt(mu.seite) === 0 && await leistenname(mu.seite) === null && new URL(mu.seite.url()).pathname === '/eltern/abstimmungen')

// Die andere Richtung: Der Server ANTWORTET — und lehnt ab. Dann ist der Stand von vorhin nicht mehr der dieses Menschen.
// Echt hergestellt, nicht abgefangen: Die Edition wird dem Kunden für einen Augenblick genommen.
const kartenVorher = await mu.seite.locator('[data-eltern="abstimmung"]').count()
await prisma.customer.update({ where: { id: A }, data: { kitaEdition: false } })
await meldeOnline()
await fehlerkasten().waitFor({ timeout: 15000 }).catch(() => {})
check('Lehnt der Server das Auffrischen ab, verschwindet der Stand von vorhin — keine Karte mehr, nur die Meldung',
  kartenVorher > 0 && /nicht freigeschaltet/.test(await textVon(fehlerkasten()))
    && await mu.seite.locator('[data-eltern="abstimmung"]').count() === 0 && await mu.seite.locator('[data-eltern="abstimmungen-von-vorhin"]').count() === 0,
  `${kartenVorher} Karten vorher · ${await textVon(fehlerkasten())}`)
await prisma.customer.update({ where: { id: A }, data: { kitaEdition: true } })
gelesen = elternGelesen(mu.seite)
await fehlerkasten().locator('button').click().catch(() => {})
const wiederDa = await gelesen
await mu.seite.locator('[data-eltern="abstimmung"]').first().waitFor({ timeout: 15000 }).catch(() => {})
check('GEGENPROBE: „Noch einmal versuchen" lädt neu — die Karten stehen wieder da, so viele wie vorher, und die Meldung ist weg',
  wiederDa && await mu.seite.locator('[data-eltern="abstimmung"]').count() === kartenVorher && await fehlerkasten().count() === 0)

// ══ 9. Löschen ═════════════════════════════════════════════════════════════
console.log('\n=== 9. Löschen ===')
await zuDenAbstimmungen(seite)
await zeile(seite, 'Sommerfest im Garten (Browser)').locator('[data-kita="abstimmung-loeschen"]').click().catch(() => {})
await seite.waitForTimeout(400)
check('„Löschen" fragt nach und nennt, was mitgeht: alle 3 Antworten',
  /mit allen 3 Antworten/.test(await seite.locator('body').innerText()))
await seite.getByRole('button', { name: 'Abbrechen', exact: true }).last().click().catch(() => {})
await seite.waitForTimeout(400)
check('„Abbrechen" lässt sie stehen — mit ihren Antworten',
  await zeile(seite, 'Sommerfest im Garten (Browser)').count() === 1 && await prisma.kindAbstimmungsantwort.count({ where: { abstimmungId: sommer?.id } }) === 3)
await zeile(seite, 'Sommerfest im Garten (Browser)').locator('[data-kita="abstimmung-loeschen"]').click().catch(() => {})
await seite.waitForTimeout(400)
await seite.getByRole('button', { name: 'Löschen', exact: true }).last().click().catch(() => {})
await seite.waitForFunction(() => !/Sommerfest/.test(document.querySelector('[data-kita="abstimmungen"]')?.textContent ?? ''), { timeout: 15000 }).catch(() => {})
check('GEGENPROBE: Mit „Löschen" bestätigt ist sie weg — aus der Liste und aus der Datenbank, mit allen Antworten',
  await zeile(seite, 'Sommerfest im Garten (Browser)').count() === 0 && await prisma.kitaAbstimmung.count({ where: { id: sommer?.id ?? '' } }) === 0
    && await prisma.kindAbstimmungsantwort.count({ where: { abstimmungId: sommer?.id } }) === 0)
check('Der Ausflug steht noch da — mit seiner einen Antwort',
  await zeile(seite, 'Ausflug der Bären (Browser)').count() === 1 && await prisma.kindAbstimmungsantwort.count({ where: { abstimmungId: ausflug?.id } }) === 1)
await zurSeite(mu.seite)
check('Bei der Mutter ist das Sommerfest verschwunden',
  JSON.stringify(await mu.seite.locator('[data-eltern="abstimmung"] h2').allInnerTexts()) === JSON.stringify(['Ausflug der Bären (Browser)']))
await mu.ctx.close()

// ══ 10. Eine Gruppe, die es nicht mehr gibt ════════════════════════════════
console.log('\n=== 10. Eine Abstimmung für eine Gruppe, die es nicht mehr gibt ===')
const leitung = await anmelden(MAIL.leitung)
const kennung = () => Math.random().toString(36).slice(2, 10).padEnd(8, 'x')
const neu = await sende(leitung, '/api/kita/abstimmungen', 'POST', {
  locationId: H1, titel: 'Spatzen-Umfrage (Browser)', beschreibung: '', bisTag: T(10), unitIds: [G3],
  fragen: [{ id: kennung(), text: 'Kommen die Spatzen mit?', art: 'eine', pflicht: true, wenn: null,
    optionen: [{ id: kennung(), text: 'Ja' }, { id: kennung(), text: 'Nein' }] }],
})
await prisma.planningUnit.delete({ where: { id: G3 } })
await zuDenAbstimmungen(seite)
const zsp = await textVon(zeile(seite, 'Spatzen-Umfrage (Browser)'))
check('Die Liste sagt, dass es die Gruppe nicht mehr gibt — und dass sie kein Kind betrifft',
  neu.status === 201 && /Für eine Gruppe, die es nicht mehr gibt/.test(zsp) && /0 von 0 Kindern beantwortet/.test(zsp), `${neu.status} ${zsp}`)
await maskeAuf(seite, zeile(seite, 'Spatzen-Umfrage (Browser)').locator('[data-kita="abstimmung-bearbeiten"]'))
check('Die Maske sagt es auch, und bietet an, die Zuordnung zu entfernen',
  /gibt es nicht mehr — sie betrifft im Augenblick kein Kind/.test(await textVon(maske(seite).locator('[data-kita="abstimmung-fuer-wen"]')))
    && await maske(seite).locator('[data-kita="abstimmung-zuordnung-entfernen"]').count() === 1)
await seite.fill('#abstimmung-titel', 'Spatzen-Umfrage, berichtigt (Browser)')
await speichern(seite)
const zu10 = await maskeZu(seite)
const spatz = await prisma.kitaAbstimmung.findUnique({ where: { id: neu.body.id ?? '' } })
check('Nur den Titel berichtigt: Die Zuordnung bleibt — aus ihr ist NICHT stillschweigend eine Abstimmung für das ganze Haus geworden',
  zu10 && spatz?.titel === 'Spatzen-Umfrage, berichtigt (Browser)' && JSON.stringify(spatz.unitIds) === JSON.stringify([G3]),
  `${JSON.stringify(spatz?.unitIds)} ${await textVon(seite.locator('[data-kita="abstimmung-fehler"]'))}`)
if (!zu10) await maske(seite).getByRole('button', { name: 'Abbrechen', exact: true }).click().catch(() => {})
await seite.waitForFunction(() => /berichtigt/.test(document.querySelector('[data-kita="abstimmungen-liste"]')?.textContent ?? ''), { timeout: 15000 }).catch(() => {})
await maskeAuf(seite, zeile(seite, 'Spatzen-Umfrage, berichtigt (Browser)').locator('[data-kita="abstimmung-bearbeiten"]'))
await maske(seite).locator('[data-kita="abstimmung-zuordnung-entfernen"]').click().catch(() => {})
check('„Die aufgelöste Gruppe entfernen": Jetzt steht da, dass sie für das ganze Haus gilt',
  /Keine Gruppe angekreuzt: Die Abstimmung gilt für das ganze Haus/.test(await textVon(maske(seite).locator('[data-kita="abstimmung-fuer-wen"]'))))
await speichern(seite)
await maskeZu(seite)
await seite.waitForFunction(() => /Spatzen[^]*Für das ganze Haus/.test(document.querySelector('[data-kita="abstimmungen-liste"]')?.textContent ?? ''), { timeout: 15000 }).catch(() => {})
check('GEGENPROBE: Mit Absicht entfernt, gilt sie für das ganze Haus — vier Kinder',
  JSON.stringify((await prisma.kitaAbstimmung.findUnique({ where: { id: neu.body.id ?? '' } }))?.unitIds) === '[]'
    && /Für das ganze Haus/.test(await textVon(zeile(seite, 'Spatzen-Umfrage, berichtigt (Browser)')))
    && /0 von 4 Kindern beantwortet/.test(await textVon(zeile(seite, 'Spatzen-Umfrage, berichtigt (Browser)'))),
  await textVon(zeile(seite, 'Spatzen-Umfrage, berichtigt (Browser)')))
await lt.ctx.close()

// ══ 11. Die Leitung am Telefon ═════════════════════════════════════════════
console.log('\n=== 11. Die Leitung am Telefon ===')
const tel = await sitzung(MAIL.leitung, TELEFON)
await zuDenAbstimmungen(tel.seite)
check('Die Liste ist am Telefon nicht breiter als der Bildschirm', await ueberbreit(tel.seite) <= 0 && await zeile(tel.seite, 'Ausflug der Bären (Browser)').count() === 1)
await detailAuf(tel.seite, 'Ausflug der Bären (Browser)')
check('Die Antworten stehen ganz im Fenster, und nichts ragt über den Rand', lageGut(await dialogLage(tel.seite)), JSON.stringify(await dialogLage(tel.seite)))
await bild(tel.seite, '07-telefon-leitung-antworten')
await detail(tel.seite).getByRole('button', { name: 'Schließen', exact: true }).last().click().catch(() => {})
await tel.seite.waitForSelector('[data-kita="abstimmung-detail"]', { state: 'detached', timeout: 10000 }).catch(() => {})
await maskeAuf(tel.seite, tel.seite.locator('[data-kita="abstimmung-neu"]'))
check('Die Maske auch', lageGut(await dialogLage(tel.seite)), JSON.stringify(await dialogLage(tel.seite)))
await bild(tel.seite, '08-telefon-leitung-maske')
await tel.ctx.close()

// ══ 12. Der Träger mit mehreren Häusern ════════════════════════════════════
console.log('\n=== 12. Der Träger mit mehreren Häusern ===')
const haeuser = (await sende(traeger, '/api/kita/abstimmungen', 'GET')).body.standorte ?? []
const anderes = haeuser.find(h => h.id !== H1)
const tr = await sitzung('gf@kita-regenbogen.de')
await zuDenAbstimmungen(tr.seite, '/company/kita')
const wahl = tr.seite.locator('#abstimmungen-haus')
check('Der Träger hat mehr als ein Haus — und über der Liste eine Auswahl, die mit „Alle Häuser" beginnt',
  !!anderes && await wahl.count() === 1 && (await wahl.locator('option').first().innerText()).trim() === 'Alle Häuser', `${haeuser.length} Häuser`)
check('Bei „Alle Häuser" steht an der Zeile, zu welchem Haus sie gehört',
  /Browserhaus Abstimmungen · Für Bärengruppe/.test(await textVon(zeile(tr.seite, 'Ausflug der Bären (Browser)'))), await textVon(zeile(tr.seite, 'Ausflug der Bären (Browser)')))
await wahl.selectOption(anderes?.id ?? '').catch(() => {})
await tr.seite.waitForTimeout(300)
check('Ein anderes Haus gewählt: Die Abstimmungen dieses Hauses stehen nicht mehr da',
  await zeile(tr.seite, 'Ausflug der Bären (Browser)').count() === 0 && await zeile(tr.seite, 'Spatzen-Umfrage').count() === 0)
await maskeAuf(tr.seite, tr.seite.locator('[data-kita="abstimmung-neu"]'))
check('„Neue Abstimmung" beginnt in dem gewählten Haus — und bietet dessen Gruppen an, nicht die Bärengruppe',
  await tr.seite.locator('#abstimmung-haus').inputValue().catch(() => '') === (anderes?.id ?? '-')
    && await tr.seite.locator(`#abstimmung-gruppe-${G1}`).count() === 0)
await tr.seite.locator('#abstimmung-haus').selectOption(H1).catch(() => {})
await tr.seite.locator(`#abstimmung-gruppe-${G1}`).waitFor({ timeout: 5000 }).catch(() => {})
await tr.seite.locator(`#abstimmung-gruppe-${G1}`).check().catch(() => {})
check('Das Haus in der Maske gewechselt: Jetzt stehen die Gruppen des Browserhauses da',
  await tr.seite.locator(`#abstimmung-gruppe-${G1}`).isChecked().catch(() => false) && await tr.seite.locator(`#abstimmung-gruppe-${G2}`).count() === 1)
await tr.seite.locator('#abstimmung-haus').selectOption(anderes?.id ?? '').catch(() => {})
await tr.seite.waitForTimeout(300)
await tr.seite.locator('#abstimmung-haus').selectOption(H1).catch(() => {})
await tr.seite.locator(`#abstimmung-gruppe-${G1}`).waitFor({ timeout: 5000 }).catch(() => {})
check('GEGENPROBE: Hin und zurück gewechselt, ist das Kreuz an der Bärengruppe weg — ein Kreuz aus einem anderen Haus wandert nicht mit',
  !(await tr.seite.locator(`#abstimmung-gruppe-${G1}`).isChecked().catch(() => true))
    && /ganze Haus/.test(await textVon(maske(tr.seite).locator('[data-kita="abstimmung-fuer-wen"]'))))
await maske(tr.seite).getByRole('button', { name: 'Abbrechen', exact: true }).click().catch(() => {})
await maskeZu(tr.seite)
await wahl.selectOption(H1).catch(() => {})
await tr.seite.waitForTimeout(300)
await maskeAuf(tr.seite, zeile(tr.seite, 'Ausflug der Bären (Browser)').locator('[data-kita="abstimmung-bearbeiten"]'))
check('Beim Ändern steht das Haus als Text da — es lässt sich nicht wechseln',
  await tr.seite.locator('#abstimmung-haus').count() === 0 && /Haus: Browserhaus Abstimmungen/.test(await textVon(maske(tr.seite))))
await maske(tr.seite).getByRole('button', { name: 'Abbrechen', exact: true }).click().catch(() => {})
await maskeZu(tr.seite)
check('Angelegt wurde dabei nichts', await anzahl() === 2)
await tr.ctx.close()

// ══ Schluss ════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
check('Auf keiner der Seiten ist ein Fehler im Browser aufgetreten', ausnahmen.length === 0, ausnahmen.slice(0, 3).join(' · '))
check('React hat nichts beanstandet (im fertigen Bau schweigt es ohnehin)', warnungen.length === 0, warnungen.slice(0, 3).join(' · '))
await browser.close()
await endzustand()
check('Endzustand: Edition aus, keine Abstimmung, keine Antwort, kein Haus, kein Kind, kein Konto dieser Prüfung',
  !(await prisma.customer.findUnique({ where: { id: A } })).kitaEdition
    && await prisma.kitaAbstimmung.count({ where: { locationId: H1 } }) === 0
    && await prisma.kindAbstimmungsantwort.count({ where: { kindId: { in: [mia, ben, berta] } } }) === 0
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { locationId: H1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fail ? 1 : 0)
