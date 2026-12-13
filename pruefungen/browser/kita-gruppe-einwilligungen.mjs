// §369 Die Gruppe sieht, ob eingewilligt ist — im Browser.
//
// Drei Seiten gehören zusammen: Die LEITUNG gibt ein Thema für die Gruppe frei
// (ein Haken in der Maske, ein Knopf in der Zeile). Die FACHKRAFT findet in
// ihrer Tagesliste einen Knopf „Einwilligungen" und dahinter je Thema, für
// welches Kind eingewilligt ist. Die ELTERN lesen in ihrem Fenster, dass die
// Gruppe es sieht.
//
// WAS HIER BEWIESEN WIRD
//
//   - Der Haken beginnt ungesetzt; beim Anlegen geht er mit, beim Ändern geht
//     NUR er hinaus, wenn nur er geändert wurde.
//   - Freigeben über die Zeile fragt vorher (und „Abbrechen" tut nichts);
//     zurücknehmen fragt nicht. Beides geht auch, nachdem geantwortet wurde.
//   - Über den Notausgang gibt es den Knopf nicht — dort steht, warum.
//   - Die Tagesliste zu laden lädt den Stand NICHT mit: keine Anfrage, keine
//     Zeile im Zugriffsprotokoll. Jedes Öffnen und jedes Nachladen ist genau
//     eine Anfrage und (wenn es etwas zu sehen gab) genau eine Zeile.
//   - Das Fenster zeigt den Stand von JETZT: nach dem Wiederöffnen, nach
//     „neu laden" und nach der Rückkehr in die App — ein Widerruf steht da,
//     ohne dass jemand die Seite neu lädt.
//   - Scheitert das Nachladen (kein Netz, ausgestempelt), bleibt der alte
//     Stand NICHT stehen; während geladen wird, auch nicht.
//   - Das Fenster nennt keine Eltern und kein „widerrufen".
//   - Am Telefon passt alles in den Bildschirm; die Knöpfe sind groß genug.
//
// WAS HIER NICHT BEWIESEN WERDEN KANN: ein echtes Telefon (gemessen wird ein
// Fenster von 390 Punkten Breite), die Bedienung nur mit der Tastatur oder
// einem Vorleseprogramm, und dass eine Antwort, die nach dem Schließen des
// Fensters eintrifft, nichts mehr anrichtet (das hält
// `kita-einwilligung.test.ts` am Quelltext fest). Nicht im Gesamtlauf: braucht
// den laufenden Server und einen Browser.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'grp-browser-haus'
const G1 = 'grp-browser-gruppe-eins', G2 = 'grp-browser-gruppe-zwei'
const F1 = 'grp-browser-kraft'
const SCHICHT = 'grp-browser-schicht', DIENST = 'grp-browser-dienst', STEMPEL = 'grp-browser-stempel'
const MAIL = {
  leitung: 'grp-browser-leitung@pruefung.test', f1: 'grp-browser-f1@pruefung.test',
  mutter: 'grp-browser-mutter@pruefung.test', vater: 'grp-browser-vater@pruefung.test',
}
const KENNWORT = 'Test1234!'
const MUTTER = 'Grp Browser Mutter', VATER = 'Grp Browser Vater'
const T1 = 'Fotos im Gruppenraum', T2 = 'Ausflug in den Zoo', T3 = 'Sonnencreme im Sommer'
const T1_TEXT = 'Wir hängen Fotos aus dem Alltag im Gruppenraum auf.\n\nZu sehen sind sie nur für Eltern und Team.'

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
  await prisma.timeLog.deleteMany({ where: { employeeId: F1 } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: F1 } })
  await prisma.shift.deleteMany({ where: { id: SCHICHT } })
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
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Waldhaus Gruppenblick', address: 'Prüfweg 19', city: 'Berlin', state: 'BE', adminId: 'grp-browser' } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Blickbären', type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: G2, locationId: H1, name: 'Blickigel', type: 'gruppe', sortOrder: 2 } })
await prisma.shift.create({ data: { id: SCHICHT, name: 'Prüfdienst Gruppenblick', type: 'frueh', startTime: '06:00', endTime: '14:00', color: '#0f766e', bgColor: '#ccfbf1', locationId: H1 } })
await prisma.employee.create({ data: { id: F1, name: 'Grp Browser Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A } })
const uLeitung = await prisma.user.create({ data: { email: MAIL.leitung, name: 'Grp Browser Leitung', role: 'admin', passwordHash: hash, customerId: A, locationId: H1 } })
const uF1 = await prisma.user.create({ data: { email: MAIL.f1, name: 'Grp Browser Fachkraft', role: 'employee', passwordHash: hash, customerId: A, locationId: H1, employeeId: F1 } })

const okun = await anmelden('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const leitung = await anmelden(MAIL.leitung)
const uebersicht = (await sende(leitung, '/api/kita/uebersicht', 'GET')).body
const heute = uebersicht.tag, jetzt = uebersicht.jetzt
if (!/^\d{4}-\d{2}-\d{2}$/.test(heute ?? '') || !/^\d{2}:\d{2}$/.test(jetzt ?? '')) {
  console.log('✗ Der Server nennt weder Tag noch Uhrzeit — nichts gemessen.')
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

const kind = async (vorname, nachname, unitId) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
// Ein Kontakt entsteht über die Schnittstelle (der Name liegt verschlüsselt); das Konto dahinter stellt die
// Prüfung danach in der Datenbank her — so, wie es nach einer angenommenen Einladung dastünde.
const kontakt = async (kindId, name, userId) => {
  const k = await sende(leitung, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis: 'Mutter', sorgeberechtigt: true })
  if (k.status !== 201 && k.status !== 200) throw new Error(`Kontakt für ${name}: ${zeig(k)}`)
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
}
/*
 * Wer hier wohnt: Anna (Blickbären; Mutter und Vater), Ben (Blickbären; nur die Mutter), Cleo (Blickigel;
 * niemand eingetragen). Die Fachkraft hat heute Dienst bei den Blickbären — eingestempelt ist sie erst ab
 * Abschnitt 2.
 */
const anna = await kind('Anna', 'Gruppenbrowser', G1), ben = await kind('Ben', 'Gruppenbrowser', G1), cleo = await kind('Cleo', 'Klein', G2)
await kontakt(anna, MUTTER, uMutter.id); await kontakt(anna, VATER, uVater.id); await kontakt(ben, MUTTER, uMutter.id)
const mutter = await anmelden(MAIL.mutter), vater = await anmelden(MAIL.vater)
const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => { const x = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}` }
await prisma.scheduleEntry.create({
  data: { id: DIENST, employeeId: F1, shiftId: SCHICHT, date: heute, locationId: H1, gruppe: G1, startTime: uhr(min(jetzt) < 120 ? 0 : min(jetzt) - 120), endTime: uhr(min(jetzt) + 120) },
})
const einstempeln = () => prisma.timeLog.create({ data: { id: STEMPEL, employeeId: F1, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })
const ausstempeln = () => prisma.timeLog.deleteMany({ where: { id: STEMPEL } })

/** Einwilligen wie die Seite der Eltern: erst lesen, dann mit der gelesenen Fassung antworten. */
const ja = async (wer, kindId, themaId, name) => {
  const sicht = (await sende(wer, '/api/eltern/einwilligungen', 'GET')).body.kinder?.find(k => k.kindId === kindId)?.themen.find(t => t.themaId === themaId)
  return sende(wer, '/api/eltern/einwilligungen', 'POST', { kindId, themaId, antwort: 'ja', name, passwort: KENNWORT, fassung: sicht?.fassung })
}
const nein = (wer, kindId, themaId) => sende(wer, '/api/eltern/einwilligungen', 'POST', { kindId, themaId, antwort: 'nein' })
const thema = titel => prisma.kitaEinwilligungsthema.findFirst({ where: { locationId: H1, titel } })
const freigabe = (id, an) => sende(leitung, `/api/kita/einwilligungen/${id}`, 'PATCH', { fuerGruppe: an })
/** Wie oft dieses Konto den Stand geöffnet hat — laut Zugriffsprotokoll. Der Server hält fest, BEVOR er antwortet. */
const geoeffnet = userId => prisma.kitaZugriff.count({ where: { userId, art: 'einwilligungsstand', unitId: { in: [G1, G2] }, kindId: null } })

console.log('Ausgangszustand: Edition an, ein eigenes Haus mit zwei Gruppen, drei Kindern, einer Leitung, einer Fachkraft mit Dienst (nicht eingestempelt) und zwei Elternzugängen\n')

// Deutsche Umgebung für den Browser und das Bild der ganzen Seite: Begründung in `kita-nachweise.mjs`.
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: BILDER ? 2 : 1, isMobile: true, hasTouch: true, locale: 'de-DE' }
const RECHNER = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: BILDER ? 2 : 1, locale: 'de-DE' }

const ausnahmen = [], warnungen = []
/** Was die Seite der Leitung an die Schnittstelle der Themen SCHREIBT — Methode, Pfad, Rumpf. */
const geschrieben = []
/** Je Fenster: jede Anfrage nach dem Stand der Gruppe, mit ihrer Antwort („200", „403", „aus" ohne Antwort). */
const standAnfragen = {}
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
  standAnfragen[name] = []
  ctx.on('page', seite => {
    seite.on('pageerror', e => {
      if (!/Failed to fetch|NetworkError|The operation was aborted/i.test(String(e.message))) ausnahmen.push(String(e.message).slice(0, 160))
    })
    seite.on('console', m => { if (m.type() === 'error' && /^Warning: /.test(m.text())) warnungen.push(m.text().slice(0, 160)) })
  })
  // Am Fenster, nicht an der Seite: So zählt auch mit, was über den Dienst im Browser hinausgeht.
  ctx.on('request', a => {
    if (a.method() !== 'GET' && /\/api\/kita\/einwilligungen/.test(a.url())) {
      let rumpf = null
      try { rumpf = JSON.parse(a.postData() ?? 'null') } catch { rumpf = a.postData() }
      geschrieben.push({ methode: a.method(), pfad: new URL(a.url()).pathname, rumpf })
    }
  })
  /*
   * Nur, was die SEITE schickt. Wo der Dienst im Browser läuft, reicht er jede Anfrage an den Server weiter —
   * das Fenster sieht sie dann zweimal (einmal von der Seite, einmal vom Dienst). Der erste Lauf dieser Prüfung
   * zählte beide und las „zwei Anfragen je Öffnen", während im Zugriffsprotokoll richtig EINE Zeile stand.
   */
  const istStand = a => new URL(a.url()).pathname === '/api/kita/gruppe/einwilligungen' && !a.serviceWorker()
  ctx.on('response', r => { if (istStand(r.request())) standAnfragen[name].push(String(r.status())) })
  ctx.on('requestfailed', a => { if (istStand(a)) standAnfragen[name].push('aus') })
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
    for (const el of wurzel.querySelectorAll('button, a, summary')) {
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
  for (const f of el.querySelectorAll('input, select, textarea, button, summary')) {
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
/** Der Dialog fährt herein — gemessen wird, wenn er steht (die Lehre aus `kita-eltern-einwilligungen`). */
const lageWennSteht = async seite => { await seite.waitForTimeout(800); return dialogLage(seite) }
const hoehe = ort => ort.first().evaluate(el => Math.round(el.getBoundingClientRect().height)).catch(() => 0)

// ── Die Seite der Leitung ───────────────────────────────────────────────────
const zuDenEinwilligungen = async seite => {
  await seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-kita-reiter="einwilligungen"]', { timeout: 30000 }).catch(() => {})
  await seite.locator('[data-kita-reiter="einwilligungen"]').click().catch(() => {})
  // Auf die GELADENE Liste warten, nicht auf die Karte — die steht schon da, während sie lädt.
  await seite.waitForSelector('[data-kita="themen-leer"], [data-kita="themen-liste"]', { timeout: 30000 }).catch(() => {})
}
const zeile = (seite, titel) => seite.locator('[data-kita="thema-zeile"]', { has: seite.locator('p.font-semibold', { hasText: titel }) })
const knoepfe = (seite, titel) => texte(zeile(seite, titel).locator('button'))
const schalter = (seite, titel) => zeile(seite, titel).locator('[data-kita="thema-gruppe-schalten"]')
const etikett = (seite, titel) => textVon(zeile(seite, titel).locator('[data-kita="thema-gruppe"]'))
const maske = seite => seite.locator('[data-kita="thema-maske"]')
const haken = seite => maske(seite).locator('#thema-gruppe')
const maskeAuf = async (seite, ueber = '[data-kita="thema-neu"]') => {
  await (typeof ueber === 'string' ? seite.locator(ueber) : ueber).click().catch(() => {})
  await seite.waitForSelector('[data-kita="thema-maske"]', { timeout: 10000 }).catch(() => {})
}
const speichern = seite => seite.locator('[data-kita="thema-speichern"]').click().catch(() => {})
const maskeZu = seite => seite.waitForSelector('[data-kita="thema-maske"]', { state: 'detached', timeout: 15000 }).then(() => true).catch(() => false)
const meldung = (seite, art, text) => seite.waitForSelector(`[data-meldung="${art}"]:has-text("${text}")`, { timeout: 8000 }).then(() => true).catch(() => false)
/** Der Dialog „Wirklich?" — er steht außerhalb der Karte, direkt am Dokument. */
const frage = seite => seite.locator('div.p-6', { has: seite.locator('h2.text-center') })
const frageKnopf = (seite, text) => frage(seite).locator('button', { hasText: text }).click().catch(() => {})
const letztes = () => geschrieben[geschrieben.length - 1] ?? null

// ── Die Tagesliste und das Fenster dahinter ─────────────────────────────────
const zurGruppe = async seite => {
  await seite.goto(`${BASIS}/employee/gruppe`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-kita="liste"], [data-kita="zu"]', { timeout: 30000 }).catch(() => {})
}
const knopf = seite => seite.locator('[data-kita="einwilligungsstand-oeffnen"]')
const stand = seite => seite.locator('[data-kita="einwilligungsstand"]')
const standGelesen = seite => seite.waitForResponse(
  r => new URL(r.url()).pathname === '/api/kita/gruppe/einwilligungen', { timeout: 15000 }).then(() => true, () => false)
/** Nach einer Antwort: warten, bis das Fenster sie zeigt — den Stand oder die Meldung. */
const gezeigt = seite => seite.waitForSelector('[data-kita="einwilligungsstand-erklaerung"], [data-kita="einwilligungsstand-fehler"]', { timeout: 10000 }).catch(() => {})
const oeffne = async seite => {
  const gelesen = standGelesen(seite)
  await knopf(seite).click().catch(() => {})
  await gelesen
  await gezeigt(seite)
}
const neuLaden = async (seite, ueber = '[data-kita="einwilligungsstand-neu"]') => {
  const gelesen = standGelesen(seite)
  await stand(seite).locator(ueber).click().catch(() => {})
  await gelesen
  await gezeigt(seite)
}
/** Zurück in der App: Das Fenster (und die Liste dahinter) laden von selbst neu. */
const zurueckInDerApp = async seite => {
  const gelesen = standGelesen(seite)
  await seite.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')) })
  await gelesen
  await gezeigt(seite)
  await seite.waitForTimeout(300)
}
const schliesse = async seite => {
  await stand(seite).locator('button', { hasText: 'Schließen' }).click().catch(() => {})
  await seite.waitForSelector('[data-kita="einwilligungsstand"]', { state: 'detached', timeout: 10000 }).catch(() => {})
}
const abschnitte = seite => stand(seite).locator('[data-kita="einwilligungsstand-thema"]')
/** Ein Thema im Fenster als ein Satz: „Eingewilligt · 1 → Anna … | Nicht eingewilligt · 1 → Ben …" — der Text, wie er im Dokument steht (ohne die Großschreibung der Überschrift). */
const standVon = async (seite, themaId) => {
  const teil = async art => (await stand(seite).locator(`[data-kita="einwilligungsstand-thema"][data-thema="${themaId}"] [data-kita="einwilligungsstand-${art}"] p`).allTextContents())
    .map(t => t.replace(/\s+/g, ' ').trim()).join(' → ')
  return `${await teil('ja')} | ${await teil('nein')}`
}
const fehlerImFenster = seite => textVon(stand(seite).locator('[data-kita="einwilligungsstand-fehler"]'))
const ANNA_JA = 'Eingewilligt · 1 → Anna Gruppenbrowser | Nicht eingewilligt · 1 → Ben Gruppenbrowser'
const KEINER = 'Eingewilligt · 0 → für kein Kind | Nicht eingewilligt · 2 → Anna Gruppenbrowser, Ben Gruppenbrowser'

// ══ 1. Die Leitung gibt frei ═══════════════════════════════════════════════
console.log('=== 1. Die Leitung: der Haken in der Maske ===')
const le = await sitzung(MAIL.leitung, RECHNER, 'leitung')
const seite = le.seite
await zuDenEinwilligungen(seite)
check('(Ausgangslage) Die Seite der Einwilligungen ist offen und leer', await seite.locator('[data-kita="themen-leer"]').count() === 1)
await maskeAuf(seite)
const lage1 = await lageWennSteht(seite)
check('Die Maske steht ganz im Fenster, deckend, und nichts ragt über ihren Rand',
  lage1.imFenster && lage1.deckend && lage1.raus === 0 && lage1.breiter <= 1, zeig(lage1))
let t = await textVon(maske(seite).locator('[data-kita="thema-gruppe-feld"]'))
check('In der Maske steht der Haken „Die Gruppe sieht, ob eingewilligt ist" — nicht gesetzt — und was er bewirkt: Ja oder Nein je Kind, nicht wer geantwortet hat, jedes Öffnen im Zugriffsprotokoll',
  await haken(seite).count() === 1 && await haken(seite).isChecked().catch(() => true) === false
    && t.startsWith('Die Gruppe sieht, ob eingewilligt ist') && t.includes('je Kind Ja oder Nein — nicht, wer geantwortet hat')
    && t.includes('Jedes Öffnen steht im Zugriffsprotokoll') && t.includes('auch nach der ersten Antwort'), t)
await seite.fill('#thema-titel', T1).catch(() => {})
await seite.fill('#thema-text', T1_TEXT).catch(() => {})
await speichern(seite)
check('Ohne den Haken angelegt: Die Seite schickt „nicht für die Gruppe", und so steht es in der Datenbank',
  await maskeZu(seite) && await meldung(seite, 'success', 'Thema angelegt')
    && letztes()?.methode === 'POST' && letztes()?.rumpf?.fuerGruppe === false && (await thema(T1))?.fuerGruppe === false, zeig(letztes()))
await seite.waitForSelector('[data-kita="thema-zeile"]', { timeout: 15000 }).catch(() => {})
const t1 = (await thema(T1))?.id
check('Die Zeile sagt nichts von der Gruppe — und bietet „Für die Gruppe freigeben" an',
  await etikett(seite, T1) === '' && zeig(await knoepfe(seite, T1)) === zeig(['Kinder ansehen', 'Bearbeiten', 'Für die Gruppe freigeben', 'Beenden', 'Löschen']), zeig(await knoepfe(seite, T1)))

await maskeAuf(seite)
await seite.fill('#thema-titel', T2).catch(() => {})
await seite.fill('#thema-text', 'Wir fahren mit der Gruppe in den Zoo.').catch(() => {})
// Auf den TEXT neben dem Kästchen getippt — das ganze Feld ist die Fläche.
await maske(seite).locator('[data-kita="thema-gruppe-feld"] span.font-semibold').click().catch(() => {})
check('Ein Tipp auf die Beschriftung setzt den Haken', await haken(seite).isChecked().catch(() => false) === true)
await bild(seite, '01-maske-mit-haken')
await speichern(seite)
check('Mit dem Haken angelegt: Die Seite schickt „für die Gruppe", und so steht es in der Datenbank',
  await maskeZu(seite) && await meldung(seite, 'success', 'Thema angelegt')
    && letztes()?.methode === 'POST' && letztes()?.rumpf?.fuerGruppe === true && (await thema(T2))?.fuerGruppe === true, zeig(letztes()))
await zeile(seite, T2).waitFor({ timeout: 15000 }).catch(() => {})
const t2 = (await thema(T2))?.id
check('Die Zeile sagt jetzt „Die Gruppe sieht, ob eingewilligt ist." — und bietet „Der Gruppe nicht mehr zeigen" an',
  await etikett(seite, T2) === 'Die Gruppe sieht, ob eingewilligt ist.'
    && zeig(await knoepfe(seite, T2)) === zeig(['Kinder ansehen', 'Bearbeiten', 'Der Gruppe nicht mehr zeigen', 'Beenden', 'Löschen']), `${await etikett(seite, T2)} · ${zeig(await knoepfe(seite, T2))}`)

await maskeAuf(seite, zeile(seite, T2).locator('[data-kita="thema-bearbeiten"]'))
check('Beim Bearbeiten steht der Haken so da, wie er gilt: gesetzt', await haken(seite).isChecked().catch(() => false) === true)
await haken(seite).uncheck().catch(() => {})
let vorher = geschrieben.length
await speichern(seite)
check('Nur der Haken geändert: Hinaus geht GENAU dieses eine Feld — Titel und Text gehen nicht mit',
  await maskeZu(seite) && await meldung(seite, 'success', 'Thema geändert') && geschrieben.length === vorher + 1
    && letztes()?.methode === 'PATCH' && letztes()?.pfad === `/api/kita/einwilligungen/${t2}` && zeig(letztes()?.rumpf) === '{"fuerGruppe":false}', zeig(letztes()))
await seite.waitForTimeout(600)
check('In der Datenbank ist die Freigabe weg, Titel und Text sind geblieben — und die Zeile sagt nichts mehr von der Gruppe',
  (await thema(T2))?.fuerGruppe === false && (await thema(T2))?.text === 'Wir fahren mit der Gruppe in den Zoo.' && await etikett(seite, T2) === '')

console.log('\n=== 1b. Die Leitung: freigeben und zurücknehmen in der Zeile ===')
vorher = geschrieben.length
await schalter(seite, T1).click().catch(() => {})
await frage(seite).waitFor({ timeout: 8000 }).catch(() => {})
t = await textVon(frage(seite))
check('„Für die Gruppe freigeben" fragt vorher — die Frage nennt das Thema und sagt, was die Gruppe dann sieht',
  t.startsWith('Für die Gruppe freigeben?') && t.includes(`„${T1}“`) && t.includes('Ja oder Nein, nicht wer geantwortet hat')
    && t.includes('Jedes Öffnen steht im Zugriffsprotokoll') && t.includes('Zurücknehmen können Sie das jederzeit'), t)
check('Die Frage hat zwei Knöpfe, „Abbrechen" und „Freigeben" — der zweite ist nicht rot wie beim Löschen',
  zeig(await texte(frage(seite).locator('button'))) === zeig(['Abbrechen', 'Freigeben'])
    && await frage(seite).locator('button', { hasText: 'Freigeben' }).evaluate(k => k.className.includes('bg-navy') && !k.className.includes('bg-red')).catch(() => false))
check('Solange die Frage offen ist, ist nichts geschickt und nichts freigegeben', geschrieben.length === vorher && (await thema(T1))?.fuerGruppe === false)
await bild(seite, '02-rueckfrage-freigeben')
await frageKnopf(seite, 'Abbrechen')
await seite.waitForTimeout(500)
check('GEGENPROBE: „Abbrechen" gibt nichts frei', await frage(seite).count() === 0 && geschrieben.length === vorher && (await thema(T1))?.fuerGruppe === false)
await schalter(seite, T1).click().catch(() => {})
await frage(seite).waitFor({ timeout: 8000 }).catch(() => {})
await frageKnopf(seite, 'Freigeben')
check('„Freigeben" schickt genau dieses eine Feld mit dem Zielwert, und die Seite meldet „Für die Gruppe freigegeben"',
  await meldung(seite, 'success', 'Für die Gruppe freigegeben') && geschrieben.length === vorher + 1
    && letztes()?.methode === 'PATCH' && letztes()?.pfad === `/api/kita/einwilligungen/${t1}` && zeig(letztes()?.rumpf) === '{"fuerGruppe":true}', zeig(letztes()))
await zeile(seite, T1).locator('[data-kita="thema-gruppe"]').waitFor({ timeout: 8000 }).catch(() => {})
check('In der Datenbank ist es freigegeben, und die Zeile sagt es',
  (await thema(T1))?.fuerGruppe === true && await etikett(seite, T1) === 'Die Gruppe sieht, ob eingewilligt ist.')

let r = await ja(mutter, anna, t1, MUTTER)
await zuDenEinwilligungen(seite)
check('(Ausgangslage) Annas Mutter hat eingewilligt — die Zeile bietet kein „Bearbeiten" und kein „Löschen" mehr, die Freigabe aber weiter',
  r.status === 201 && zeig(await knoepfe(seite, T1)) === zeig(['Kinder ansehen', 'Der Gruppe nicht mehr zeigen', 'Beenden']), `${r.status} · ${zeig(await knoepfe(seite, T1))}`)
vorher = geschrieben.length
await schalter(seite, T1).click().catch(() => {})
check('„Der Gruppe nicht mehr zeigen" fragt NICHT — es schickt sofort genau dieses eine Feld, und die Seite meldet „Die Gruppe sieht es nicht mehr"',
  await meldung(seite, 'success', 'Die Gruppe sieht es nicht mehr') && await frage(seite).count() === 0 && geschrieben.length === vorher + 1
    && letztes()?.methode === 'PATCH' && zeig(letztes()?.rumpf) === '{"fuerGruppe":false}', zeig(letztes()))
await seite.waitForTimeout(600)
check('Die Freigabe ist weg, die Antwort der Mutter ist geblieben',
  (await thema(T1))?.fuerGruppe === false && await prisma.kindEinwilligung.count({ where: { themaId: t1 } }) === 1 && await etikett(seite, T1) === '')
await schalter(seite, T1).click().catch(() => {})
await frage(seite).waitFor({ timeout: 8000 }).catch(() => {})
await frageKnopf(seite, 'Freigeben')
await zeile(seite, T1).locator('[data-kita="thema-gruppe"]').waitFor({ timeout: 8000 }).catch(() => {})
check('Auch nach der ersten Antwort lässt es sich wieder freigeben', (await thema(T1))?.fuerGruppe === true && await etikett(seite, T1) === 'Die Gruppe sieht, ob eingewilligt ist.')
await bild(seite, '03-liste-der-leitung')

// Die Zeile ist veraltet: Inzwischen hat jemand das Thema beendet.
r = await sende(leitung, '/api/kita/einwilligungen', 'POST', { locationId: H1, titel: T3, text: 'Wir cremen die Kinder im Sommer ein.', fuerGruppe: true })
const t3 = r.body.id
await zuDenEinwilligungen(seite)
check('(Ausgangslage) Ein drittes Thema steht freigegeben in der Liste', r.status === 201 && await etikett(seite, T3) === 'Die Gruppe sieht, ob eingewilligt ist.')
r = await sende(leitung, `/api/kita/einwilligungen/${t3}`, 'PATCH', { aktion: 'beenden' })
await schalter(seite, T3).click().catch(() => {})
check('Ist das Thema inzwischen beendet, sagt die Seite es — mit dem Satz des Servers',
  r.status === 200 && await meldung(seite, 'error', 'Zu diesem Thema wird nicht mehr gefragt — es ist beendet.'))
await zeile(seite, T3).locator('[data-kita="thema-gruppe-schalten"]').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {})
check('Danach ist die Liste neu geladen: Das beendete Thema bietet die Freigabe nicht mehr an und sagt nichts mehr von der Gruppe',
  await schalter(seite, T3).count() === 0 && await etikett(seite, T3) === '' && (await textVon(zeile(seite, T3))).includes('beendet am'), zeig(await knoepfe(seite, T3)))
check('Auf der Seite der Leitung ist nichts breiter als das Fenster, und jeder Knopf ist lesbar',
  await ueberbreit(seite) === 0 && (await unlesbar(seite, '[data-kita="themen-liste"]')).length === 0, `${await ueberbreit(seite)} · ${(await unlesbar(seite, '[data-kita="themen-liste"]')).join()}`)

// ══ 2. Die Fachkraft ═══════════════════════════════════════════════════════
console.log('\n=== 2. Die Fachkraft: über den Notausgang gibt es den Stand nicht ===')
const fk = await sitzung(MAIL.f1, TELEFON, 'fachkraft')
const tel = fk.seite
await zurGruppe(tel)
check('(Ausgangslage) Dienst, aber nicht eingestempelt: Die Liste ist geschlossen und bietet den Notausgang an — von Einwilligungen steht nichts da',
  await tel.locator('[data-kita="zu"]').count() === 1 && await tel.locator('[data-kita="notausgang"]').count() === 1
    && await knopf(tel).count() === 0 && await tel.locator('[data-kita="einwilligungsstand-zu"]').count() === 0)
await tel.locator('[data-kita="notausgang"]').click().catch(() => {})
await tel.waitForSelector('[data-kita="liste"]', { timeout: 15000 }).catch(() => {})
t = await textVon(tel.locator('[data-kita="einwilligungsstand-zu"]'))
check('Über den Notausgang ist die Liste offen — statt des Knopfes steht dort, warum es den Stand der Einwilligungen so nicht gibt',
  await tel.locator('[data-kita="liste"]').count() === 1 && await knopf(tel).count() === 0
    && t === 'Wozu für die Kinder eingewilligt ist, zeigt die Liste nicht über den Notausgang — erst nach dem Einstempeln.', t)
await bild(tel, '04-notausgang')
check('Bis hierher ist keine Anfrage nach dem Stand hinausgegangen, und im Zugriffsprotokoll steht dazu nichts',
  standAnfragen.fachkraft.length === 0 && await geoeffnet(uF1.id) === 0, `${standAnfragen.fachkraft.join()} · ${await geoeffnet(uF1.id)}`)

console.log('\n=== 2b. Die Fachkraft: eingestempelt ===')
await einstempeln()
await zurGruppe(tel)
await knopf(tel).waitFor({ timeout: 15000 }).catch(() => {})
t = await textVon(knopf(tel))
check('Eingestempelt steht in der Tagesliste der Knopf „Einwilligungen — Wozu die Eltern für welches Kind eingewilligt haben"',
  await knopf(tel).count() === 1 && t === 'Einwilligungen Wozu die Eltern für welches Kind eingewilligt haben' && await tel.locator('[data-kita="einwilligungsstand-zu"]').count() === 0, t)
check('Der Knopf ist mindestens 44 Punkte hoch, und nichts ist breiter als der Bildschirm', await hoehe(knopf(tel)) >= 44 && await ueberbreit(tel) === 0, `${await hoehe(knopf(tel))} · ${await ueberbreit(tel)}`)
await bild(tel, '05-tagesliste-mit-knopf')
// Die Liste lädt beim Buchen und bei der Rückkehr in die App neu — der Stand darf dabei nicht mitkommen.
await tel.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')) })
await tel.waitForTimeout(1500)
check('Die Tagesliste zu laden — auch ein zweites Mal, zurück in der App — lädt den Stand NICHT mit: keine Anfrage, keine Zeile im Zugriffsprotokoll',
  standAnfragen.fachkraft.length === 0 && await geoeffnet(uF1.id) === 0, `${standAnfragen.fachkraft.join()} · ${await geoeffnet(uF1.id)}`)

await oeffne(tel)
const lage2 = await lageWennSteht(tel)
check('Ein Tipp öffnet das Fenster „Einwilligungen" — es steht ganz im Bildschirm, deckend, und nichts ragt über seinen Rand',
  await textVon(tel.locator('[role="dialog"] h2')) === 'Einwilligungen' && lage2.imFenster && lage2.deckend && lage2.raus === 0 && lage2.breiter <= 1, zeig(lage2))
t = await textVon(stand(tel).locator('[data-kita="einwilligungsstand-erklaerung"]'))
check('Oben steht, von wann der Stand ist, dass „nicht eingewilligt" auch „noch keine Antwort" heißt, und dass ein Widerruf sofort gilt',
  /^Stand \d{2}:\d{2} Uhr\. „Nicht eingewilligt“ heißt auch: Es hat noch niemand geantwortet\. Ein Widerruf gilt sofort — der Stand wird bei jedem Öffnen neu geladen\.$/.test(t), t)
check('Es steht genau EIN Thema da: die Fotos. Der Ausflug (nicht freigegeben) und die Sonnencreme (beendet) fehlen',
  await abschnitte(tel).count() === 1 && await textVon(abschnitte(tel).locator('h3')) === T1 && !(await textVon(stand(tel))).includes('Zoo') && !(await textVon(stand(tel))).includes('Sonnencreme'),
  await textVon(stand(tel)))
check('Darunter: eingewilligt für Anna, nicht eingewilligt für Ben — Cleo aus der anderen Gruppe steht nicht da',
  await standVon(tel, t1) === ANNA_JA && !(await textVon(stand(tel))).includes('Cleo'), await standVon(tel, t1))
t = await textVon(stand(tel))
check('Das Fenster nennt Anna — aber weder ihre Mutter noch ihren Vater, und kein „widerrufen"',
  t.includes('Anna Gruppenbrowser') && !t.includes(MUTTER) && !t.includes(VATER) && !/widerrufen/i.test(t), t)
const textfeld = stand(tel).locator('[data-kita="einwilligungsstand-text"]')
check('Der Text des Themas ist zugeklappt', await textfeld.isVisible().catch(() => true) === false)
await stand(tel).locator('summary').click().catch(() => {})
check('„Wozu genau? — den Text lesen" klappt ihn auf: der ganze Text, mit seinen Absätzen',
  await textfeld.isVisible().catch(() => false) && (await textfeld.innerText().catch(() => '')).trim() === T1_TEXT, await textfeld.innerText().catch(() => ''))
check('Im Fenster ist jeder Knopf lesbar, „Schließen" und „neu laden" sind mindestens 44 Punkte hoch',
  (await unlesbar(tel, '[role="dialog"]')).length === 0 && await hoehe(stand(tel).locator('button', { hasText: 'Schließen' })) >= 44
    && await hoehe(stand(tel).locator('[data-kita="einwilligungsstand-neu"]')) >= 44,
  `${(await unlesbar(tel, '[role="dialog"]')).join()} · ${await hoehe(stand(tel).locator('button', { hasText: 'Schließen' }))} · ${await hoehe(stand(tel).locator('[data-kita="einwilligungsstand-neu"]'))}`)
// §371 In §369 war diese Zeile 24 Punkte hoch (`py-1`) — gemessen wurden damals nur die beiden Knöpfe.
check('Die Zeile zum Aufklappen des Textes ist mindestens 44 Punkte hoch', await hoehe(stand(tel).locator('summary')) >= 44, `${await hoehe(stand(tel).locator('summary'))}`)
await bild(tel, '06-fenster-der-gruppe')
check('Dieses Öffnen war genau EINE Anfrage — und steht genau einmal im Zugriffsprotokoll, mit der Gruppe',
  standAnfragen.fachkraft.join() === '200' && await geoeffnet(uF1.id) === 1
    && await prisma.kitaZugriff.count({ where: { userId: uF1.id, art: 'einwilligungsstand', unitId: G1 } }) === 1, `${standAnfragen.fachkraft.join()} · ${await geoeffnet(uF1.id)}`)

console.log('\n=== 2c. Der Stand ist von jetzt ===')
await schliesse(tel)
r = await nein(vater, anna, t1)
await oeffne(tel)
check('Annas Vater sagt Nein, während das Fenster zu ist — beim nächsten Öffnen steht Anna unter „nicht eingewilligt", und „eingewilligt" gilt für kein Kind',
  (r.status === 201 || r.status === 200) && await standVon(tel, t1) === KEINER, `${r.status} · ${await standVon(tel, t1)}`)
r = await ja(vater, anna, t1, VATER)
await neuLaden(tel)
check('Der Vater willigt doch ein, während das Fenster offen ist — „neu laden" im Fenster zeigt es', r.status === 201 && await standVon(tel, t1) === ANNA_JA, `${r.status} · ${await standVon(tel, t1)}`)
r = await nein(mutter, anna, t1)
check('(Ausgangslage) Die Mutter widerruft — im Fenster steht noch der Stand von eben', r.body.widerruf === true && await standVon(tel, t1) === ANNA_JA, `${zeig(r.body)} · ${await standVon(tel, t1)}`)
await zurueckInDerApp(tel)
check('Zurück in der App lädt das offene Fenster von selbst neu: Der Widerruf steht da, ohne dass jemand etwas angetippt hat',
  await stand(tel).count() === 1 && await standVon(tel, t1) === KEINER, await standVon(tel, t1))
check('Vier Anfragen bisher, alle beantwortet — und vier Zeilen im Zugriffsprotokoll: jedes Öffnen und jedes Nachladen genau eine',
  standAnfragen.fachkraft.join() === '200,200,200,200' && await geoeffnet(uF1.id) === 4, `${standAnfragen.fachkraft.join()} · ${await geoeffnet(uF1.id)}`)
r = await ja(mutter, anna, t1, MUTTER)

console.log('\n=== 2d. Die Leitung nimmt die Freigabe zurück, die Fachkraft stempelt aus ===')
r = await freigabe(t1, false)
await neuLaden(tel)
check('Nimmt die Leitung die Freigabe zurück, während das Fenster offen ist, zeigt „neu laden": kein Thema freigegeben — und kein Kind steht mehr da',
  r.status === 200 && await textVon(stand(tel).locator('[data-kita="einwilligungsstand-leer"]')) === 'Für diese Gruppe ist im Augenblick kein Thema freigegeben.'
    && await abschnitte(tel).count() === 0 && !(await textVon(stand(tel))).includes('Anna'), await textVon(stand(tel)))
check('Dieses Nachladen ohne Inhalt war eine Anfrage, steht aber NICHT im Zugriffsprotokoll',
  standAnfragen.fachkraft.length === 5 && await geoeffnet(uF1.id) === 4, `${standAnfragen.fachkraft.join()} · ${await geoeffnet(uF1.id)}`)
await schliesse(tel)
check('(Ausgangslage) Der Knopf steht noch in der Liste — sie weiß es von ihrem letzten Laden', await knopf(tel).count() === 1)
await tel.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')) })
await knopf(tel).waitFor({ state: 'detached', timeout: 10000 }).catch(() => {})
check('Sobald die Liste neu lädt (zurück in der App), ist der Knopf weg', await knopf(tel).count() === 0 && await tel.locator('[data-kita="liste"]').count() === 1)
r = await freigabe(t1, true)
await tel.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')) })
await knopf(tel).waitFor({ timeout: 10000 }).catch(() => {})
await oeffne(tel)
check('Gibt die Leitung wieder frei, ist der Knopf nach dem nächsten Laden wieder da — und dahinter der Stand von jetzt: Anna eingewilligt',
  r.status === 200 && await standVon(tel, t1) === ANNA_JA && await geoeffnet(uF1.id) === 5, `${await standVon(tel, t1)} · ${await geoeffnet(uF1.id)}`)
await ausstempeln()
await neuLaden(tel)
t = await fehlerImFenster(tel)
check('Stempelt die Fachkraft aus, während das Fenster offen ist, sagt „neu laden" es mit dem Satz des Servers — und der Stand von eben steht NICHT mehr da',
  t === 'Du bist noch nicht eingestempelt. Der Stand der Einwilligungen öffnet sich mit dem Einstempeln.' && await abschnitte(tel).count() === 0
    && await stand(tel).locator('[data-kita="einwilligungsstand-erklaerung"]').count() === 0 && !(await textVon(stand(tel))).includes('Anna'), `${t} · ${await textVon(stand(tel))}`)
await bild(tel, '07-fenster-ausgestempelt')
check('Die Ablehnung steht nicht als „geöffnet" im Zugriffsprotokoll', standAnfragen.fachkraft[standAnfragen.fachkraft.length - 1] === '403' && await geoeffnet(uF1.id) === 5, `${standAnfragen.fachkraft.join()} · ${await geoeffnet(uF1.id)}`)
await einstempeln()
await neuLaden(tel, 'button:has-text("Noch einmal laden")')
check('Wieder eingestempelt: „Noch einmal laden" bringt den Stand zurück', await fehlerImFenster(tel) === '' && await standVon(tel, t1) === ANNA_JA && await geoeffnet(uF1.id) === 6,
  `${await fehlerImFenster(tel)} · ${await standVon(tel, t1)} · ${await geoeffnet(uF1.id)}`)
await schliesse(tel)
await fk.ctx.close()

// ══ 3. Ohne Netz, und während geladen wird ═════════════════════════════════
console.log('\n=== 3. Kein Netz — und was dasteht, während geladen wird ===')
// Ohne den Dienst im Browser: Nur so kommt die Prüfung zwischen Seite und Server (siehe `kita-eltern-einwilligungen`, Abschnitt 10).
const fu = await sitzung(MAIL.f1, { ...TELEFON, serviceWorkers: 'block' }, 'funkloch')
await zurGruppe(fu.seite)
await knopf(fu.seite).waitFor({ timeout: 15000 }).catch(() => {})
await oeffne(fu.seite)
check('(Ausgangslage) In einem zweiten Fenster steht der Stand: Anna eingewilligt', await standVon(fu.seite, t1) === ANNA_JA, await standVon(fu.seite, t1))
await fu.seite.route('**/api/kita/gruppe/einwilligungen*', route => route.abort())
await stand(fu.seite).locator('[data-kita="einwilligungsstand-neu"]').click().catch(() => {})
await gezeigt(fu.seite)
t = await fehlerImFenster(fu.seite)
check('Ohne Netz sagt das Fenster „Kein Netz" — und der Stand von eben steht NICHT mehr da: lieber keine Liste als eine, die überholt sein kann',
  t === 'Kein Netz — der Stand der Einwilligungen lässt sich gerade nicht laden.' && await abschnitte(fu.seite).count() === 0
    && await stand(fu.seite).locator('[data-kita="einwilligungsstand-erklaerung"]').count() === 0, `${t} · ${await textVon(stand(fu.seite))}`)
await bild(fu.seite, '08-fenster-ohne-netz')
await fu.seite.unroute('**/api/kita/gruppe/einwilligungen*')
await neuLaden(fu.seite, 'button:has-text("Noch einmal laden")')
check('Mit Netz bringt „Noch einmal laden" ihn zurück', await fehlerImFenster(fu.seite) === '' && await standVon(fu.seite, t1) === ANNA_JA, await standVon(fu.seite, t1))
// Eine langsame Antwort: Währenddessen darf der alte Stand nicht stehen bleiben.
await fu.seite.route('**/api/kita/gruppe/einwilligungen*', async route => { await new Promise(f => setTimeout(f, 2500)); await route.continue().catch(() => {}) })
const langsam = standGelesen(fu.seite)
await stand(fu.seite).locator('[data-kita="einwilligungsstand-neu"]').click().catch(() => {})
await fu.seite.waitForTimeout(700)
check('Während neu geladen wird, steht „Der Stand wird geladen …" da — und KEIN Kind: Was dastand, ist ab dem Tipp überholt',
  await stand(fu.seite).locator('[data-kita="einwilligungsstand-laedt"]').count() === 1 && await abschnitte(fu.seite).count() === 0 && !(await textVon(stand(fu.seite))).includes('Anna'),
  await textVon(stand(fu.seite)))
await langsam
await gezeigt(fu.seite)
check('GEGENPROBE: Ist die Antwort da, steht der Stand wieder da — und „wird geladen" ist weg',
  await standVon(fu.seite, t1) === ANNA_JA && await stand(fu.seite).locator('[data-kita="einwilligungsstand-laedt"]').count() === 0, await standVon(fu.seite, t1))
await fu.seite.unroute('**/api/kita/gruppe/einwilligungen*')
await fu.ctx.close()

// ══ 4. Die Leitung in „Heute" ══════════════════════════════════════════════
console.log('\n=== 4. Die Leitung sieht dasselbe in der Liste jeder Gruppe ===')
const gruppeAuf = async name => {
  await seite.locator('button', { has: seite.locator('p.font-bold', { hasText: name }) }).click().catch(() => {})
  await seite.waitForSelector('[data-kita="liste"]', { timeout: 15000 }).catch(() => {})
}
await seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
await seite.locator('button', { has: seite.locator('p.font-bold', { hasText: 'Blickbären' }) }).waitFor({ timeout: 30000 }).catch(() => {})
await gruppeAuf('Blickbären')
await knopf(seite).waitFor({ timeout: 15000 }).catch(() => {})
const leitungVorher = await geoeffnet(uLeitung.id)
await oeffne(seite)
const lage4 = await lageWennSteht(seite)
check('Bei der Leitung steht der Knopf in der aufgeklappten Liste der Blickbären — dahinter derselbe Stand: Anna eingewilligt, Ben nicht',
  await standVon(seite, t1) === ANNA_JA && lage4.imFenster && lage4.deckend && lage4.raus === 0, `${await standVon(seite, t1)} · ${zeig(lage4)}`)
check('Auch ihr Öffnen steht im Zugriffsprotokoll — unter ihrem Konto, mit dieser Gruppe',
  leitungVorher === 0 && await geoeffnet(uLeitung.id) === 1 && await prisma.kitaZugriff.count({ where: { userId: uLeitung.id, art: 'einwilligungsstand', unitId: G1 } }) === 1,
  `${leitungVorher} → ${await geoeffnet(uLeitung.id)}`)
await bild(seite, '09-leitung-gruppe')
await schliesse(seite)
// Es ist immer nur EINE Gruppe aufgeklappt: Der Tipp auf die zweite klappt die erste zu.
await gruppeAuf('Blickigel')
await knopf(seite).waitFor({ timeout: 15000 }).catch(() => {})
await oeffne(seite)
check('Bei den Blickigeln steht nur Cleo — nicht eingewilligt; und „eingewilligt" gilt für kein Kind',
  await standVon(seite, t1) === 'Eingewilligt · 0 → für kein Kind | Nicht eingewilligt · 1 → Cleo Klein'
    && await prisma.kitaZugriff.count({ where: { userId: uLeitung.id, art: 'einwilligungsstand', unitId: G2 } }) === 1, await standVon(seite, t1))
await schliesse(seite)

// ══ 5. Die Eltern ══════════════════════════════════════════════════════════
console.log('\n=== 5. Die Eltern lesen, dass die Gruppe es sieht ===')
const mu = await sitzung(MAIL.mutter, TELEFON, 'mutter')
const karte = kindId => mu.seite.locator(`[data-eltern-kind="${kindId}"]`)
const formular = () => mu.seite.locator('[data-eltern="einwilligungsformular"][data-schritt="1"]')
const elternGelesen = () => mu.seite.waitForResponse(
  a => new URL(a.url()).pathname === '/api/eltern/einwilligungen' && a.request().method() === 'GET' && a.ok(), { timeout: 15000 }).then(() => true, () => false)
const oeffneFormular = async (kindId, themaId) => {
  await karte(kindId).locator('[data-eltern="einwilligungen-beantwortet"]').evaluate(d => { d.open = true }).catch(() => {})
  await karte(kindId).locator(`[data-eltern="einwilligung-oeffnen"][data-thema="${themaId}"]`).first().click().catch(() => {})
  await formular().waitFor({ timeout: 10000 }).catch(() => {})
}
const gruppensatz = () => textVon(mu.seite.locator('[data-eltern="einwilligung-gruppe"]'))
await mu.seite.goto(`${BASIS}/eltern`, { waitUntil: 'domcontentloaded' })
await karte(ben).locator('[data-eltern="einwilligungen"]').waitFor({ timeout: 30000 }).catch(() => {})
await oeffneFormular(ben, t1)
await lageWennSteht(mu.seite)
t = await gruppensatz()
check('Im Fenster zu den Fotos (freigegeben) steht für Ben: „Die Fachkräfte der Gruppe sehen, ob für Ben eingewilligt ist — nicht, wer geantwortet hat."',
  await formular().count() === 1 && t === 'Die Fachkräfte der Gruppe sehen, ob für Ben eingewilligt ist — nicht, wer geantwortet hat.', t)
await bild(mu.seite, '10-eltern-freigegeben')
await mu.seite.locator('[role="dialog"] button[aria-label="Schließen"]').click().catch(() => {})
await formular().waitFor({ state: 'detached', timeout: 8000 }).catch(() => {})
await oeffneFormular(ben, t2)
check('GEGENPROBE: Im Fenster zum Ausflug (nicht freigegeben) steht der Satz nicht',
  await formular().count() === 1 && (await textVon(mu.seite.locator('[role="dialog"] h2'))).includes('Ausflug') && await gruppensatz() === '', await gruppensatz())
r = await freigabe(t2, true)
const nachgeladen = elternGelesen()
await mu.seite.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')) })
await nachgeladen
await mu.seite.locator('[data-eltern="einwilligung-gruppe"]').waitFor({ timeout: 8000 }).catch(() => {})
check('Gibt die Leitung den Ausflug frei, während das Fenster offen ist, steht der Satz da, sobald die Seite neu geladen hat — vor dem Antworten, nicht danach',
  r.status === 200 && await formular().count() === 1 && await gruppensatz() === 'Die Fachkräfte der Gruppe sehen, ob für Ben eingewilligt ist — nicht, wer geantwortet hat.', await gruppensatz())
check('Am Telefon der Eltern ist nichts breiter als der Bildschirm', await ueberbreit(mu.seite) === 0, `${await ueberbreit(mu.seite)}`)
await mu.ctx.close()

// ══ 6. Die Leitung am Telefon ══════════════════════════════════════════════
console.log('\n=== 6. Die Seite der Leitung am Telefon ===')
const lt = await sitzung(MAIL.leitung, TELEFON, 'leitung-telefon')
await zuDenEinwilligungen(lt.seite)
// Die Handgriffe einer Zeile sind bei der Leitung Textverweise, seit §367 — 20 Punkte hoch, auch der neue. Das
// misst diese Prüfung nicht als Fehler; es steht in STAND.md unter „gesehen, nicht geändert".
check('Am Telefon passt die Liste mit dem Satz zur Gruppe und dem Handgriff „Der Gruppe nicht mehr zeigen" in den Bildschirm',
  await ueberbreit(lt.seite) === 0 && await etikett(lt.seite, T1) === 'Die Gruppe sieht, ob eingewilligt ist.'
    && (await knoepfe(lt.seite, T1)).includes('Der Gruppe nicht mehr zeigen'),
  `${await ueberbreit(lt.seite)} · ${zeig(await knoepfe(lt.seite, T1))}`)
await bild(lt.seite, '11-leitung-telefon-liste')
await maskeAuf(lt.seite)
const lage6 = await lageWennSteht(lt.seite)
check('Die Maske mit dem Haken steht am Telefon ganz im Bildschirm; das Feld mit dem Haken ist mindestens 44 Punkte hoch',
  lage6.imFenster && lage6.deckend && lage6.raus === 0 && lage6.breiter <= 1 && await hoehe(maske(lt.seite).locator('[data-kita="thema-gruppe-feld"]')) >= 44,
  `${zeig(lage6)} · ${await hoehe(maske(lt.seite).locator('[data-kita="thema-gruppe-feld"]'))}`)
await bild(lt.seite, '12-leitung-telefon-maske')
await lt.ctx.close()

// ══ 7. Bilanz ══════════════════════════════════════════════════════════════
console.log('\n=== 7. Bilanz ===')
check('Keine Seite hat einen Fehler geworfen', ausnahmen.length === 0, ausnahmen.join(' · '))
check('React hat nichts beanstandet (doppelte Schlüssel, falsch geschachtelte Elemente)', warnungen.length === 0, warnungen.join(' · '))
t = `${standAnfragen.fachkraft.join()} # ${standAnfragen.leitung.join()} # ${standAnfragen.mutter.join()} # ${standAnfragen['leitung-telefon'].join()}`
check('Nach dem Stand gefragt haben: die Fachkraft achtmal (eine Ablehnung), die Leitung zweimal — die Eltern und die Leitung am Telefon nie',
  t === '200,200,200,200,200,200,403,200 # 200,200 #  # ', t)
check('Die Seite der Leitung hat genau sieben Mal geschrieben: zwei Themen angelegt, einmal den Haken geändert, dreimal freigegeben oder zurückgenommen — und der eine Versuch am beendeten Thema',
  geschrieben.map(g => g.methode).join() === 'POST,POST,PATCH,PATCH,PATCH,PATCH,PATCH', geschrieben.map(g => `${g.methode} ${zeig(g.rumpf)}`).join(' · '))
await browser.close()
await endzustand()
check('Endzustand: Edition aus, kein Thema, keine Antwort, kein Haus, kein Kind, kein Dienst, kein Stempel, kein Konto und keine Protokollzeile dieser Prüfung',
  !(await prisma.customer.findUnique({ where: { id: A } }))?.kitaEdition && await prisma.kitaEinwilligungsthema.count({ where: { locationId: H1 } }) === 0
    && await prisma.kindEinwilligung.count({ where: { userId: { in: [uMutter.id, uVater.id] } } }) === 0
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { locationId: H1 } }) === 0
    && await prisma.scheduleEntry.count({ where: { employeeId: F1 } }) === 0 && await prisma.timeLog.count({ where: { employeeId: F1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && await prisma.kitaZugriff.count({ where: { OR: [{ unitId: { in: [G1, G2] } }, { userId: { in: [uLeitung.id, uF1.id] } }] } }) === 0)

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fail ? 1 : 0)
