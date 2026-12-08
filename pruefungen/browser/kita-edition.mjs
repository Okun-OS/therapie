// Nachweis (Browser) §302: die Oberflächen der Kita-Edition.
//
//     node pruefungen/browser/kita-edition.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `aa-kita-edition` NICHT ZEIGEN KANN
// Die Schnittstellen sind dort bewiesen — wer was darf, steht mit Gegenprobe
// fest. Hier geht es um das, was ein Mensch auf dem Bildschirm vorfindet:
//
//   • Der Menüpunkt steht nur dort, wo die Edition freigeschaltet ist.
//   • Ist die Gruppenliste zu, steht auf der Seite der GRUND — und kein
//     einziger Name. Eine Seite, die „geschlossen" sagt und im Hintergrund
//     schon die Kinder geladen hat, wäre genau das Leck, das die
//     Dienstbindung verhindern soll.
//   • Telefonnummern stehen nicht in der Liste, sondern erst nach einem
//     ausdrücklichen Knopfdruck am einzelnen Kind.
//   • Wer abholen darf, steht an der Stelle, an der „Geht" gedrückt wird.
//   • Eine Frist unter fünf Jahren kommt mit der Begründung zurück, nicht
//     mit einem stummen Feld.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (Fachkraft, Dienst, Kinder legt die Prüfung an),
// nichts Gedeckeltes zählen (genaue Texte und Zahlen), jede Fähigkeit mit
// Gegenprobe (Betrieb ohne Edition, Kind der anderen Gruppe, Standortleitung
// statt Träger).

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER   // Ordner für Bildschirmfotos, wenn gewünscht
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const A_ORT = 'demo-standort-kita2'
const F = 'kita-browser-fachkraft'
const F_MAIL = 'kita-browser-f@pruefung.test'
const NAME = 'Browserkind'
const TELEFON = '030 5550177'
const HINWEIS = 'Nussallergie — Notfallset im Gruppenraum'

let ok = 0, fail = 0
const check = (name, wahr, info = '') => {
  console.log(`  ${wahr ? '✓ PASS' : '✗ FAIL'}  ${name}${info ? `\n           ${info}` : ''}`)
  wahr ? ok++ : fail++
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
const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => {
  const x = ((m % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
const tagPlus = (tag, n) =>
  new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

// ══ Ausgangszustand ════════════════════════════════════════════════════════
async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { nachname: NAME }, select: { id: true },
  })).map(k => k.id)
  for (const m of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[m].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { customerId: A } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { customerId: A } })
  // §307 Die Regel „nicht erschienen" des Hauses — sonst erbte ein Lauf sie vom vorigen.
  await prisma.kitaStandort.deleteMany({ where: { customerId: A } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: F } })
  await prisma.timeLog.deleteMany({ where: { employeeId: F } })
  await prisma.orgSettings.updateMany({
    where: { customerId: A }, data: { kitaAufbewahrungJahre: 5, kitaProtokollTage: 90 },
  })
}
await wegraeumen()

const [g1, g2] = await prisma.planningUnit.findMany({
  where: { locationId: A_ORT, type: 'gruppe' }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
})
const schicht = await prisma.shift.findFirst({ where: { locationId: A_ORT } })
if (!g1 || !g2 || !schicht) { console.error('Testdaten fehlen (`npm run seed`?)'); process.exit(1) }

const hash = await bcrypt.hash('Test1234!', 4)
await prisma.employee.upsert({
  where: { id: F },
  create: {
    id: F, name: 'Browser Fachkraft', email: F_MAIL, role: 'Erzieherin', position: 'Erzieherin',
    weeklyHours: 39, joinedAt: '2024-01-01', locationId: A_ORT, customerId: A,
  },
  update: { gruppe: null, active: true },
})
await prisma.user.upsert({
  where: { email: F_MAIL },
  create: { email: F_MAIL, name: 'Browser Fachkraft', role: 'employee', passwordHash: hash, employeeId: F, locationId: A_ORT, customerId: A },
  update: { role: 'employee', employeeId: F, locationId: A_ORT, customerId: A },
})

/*
 * §304 Kein „Zustand von vorher" merken: Am Ende steht die Edition AUS, so
 * wie die Testdaten sie mitbringen. Warum das Zurückstellen auf den alten
 * Stand eine Falle war, steht in `aa-kita-edition.mjs`.
 */
async function endzustand() {
  await wegraeumen()
  await prisma.user.deleteMany({ where: { email: F_MAIL } })
  await prisma.employee.deleteMany({ where: { id: F } })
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
const okun = await anmelden('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const leitung = await anmelden('leitung@kita-regenbogen.de')
const lage = (await sende(leitung, '/api/kita/uebersicht', 'GET')).body
const tag = lage.tag, jetzt = lage.jetzt
const j = min(jetzt)

const kind = async (vorname, unitId, mehr = {}) => (await sende(leitung, '/api/kita/kinder', 'POST', {
  locationId: A_ORT, vorname, nachname: NAME, betreuungVon: tagPlus(tag, -400), unitId, ...mehr,
})).body.kind.id
const mia = await kind('Mia', g1.id, { hinweis: HINWEIS })
await kind('Noah', g1.id)
await kind('Lina', g2.id)
await sende(leitung, `/api/kita/kinder/${mia}/kontakte`, 'POST', {
  name: 'Aylin Browsermutter', verhaeltnis: 'Mutter', telefon: TELEFON, sorgeberechtigt: true, notfallkontakt: true,
})
await sende(leitung, `/api/kita/kinder/${mia}/kontakte`, 'POST', {
  name: 'Gerda Browseroma', verhaeltnis: 'Großmutter', abholberechtigt: true,
  abholenVon: tagPlus(tag, -10), abholenBis: tagPlus(tag, 100),
})
// Dienst in Gruppe 1, in dessen Zeit „jetzt" liegt — aber NICHT eingestempelt.
await prisma.scheduleEntry.create({
  data: {
    employeeId: F, shiftId: schicht.id, date: tag, locationId: A_ORT, gruppe: g1.id,
    startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120),
  },
})
console.log(`Ausgangszustand: Edition an, 3 Kinder, Dienst ${uhr(j < 120 ? 0 : j - 120)}–${uhr(j + 120)} in ${g1.name}\n`)

// ══ Browser ════════════════════════════════════════════════════════════════
const browser = await chromium.launch({ args: ['--no-sandbox'] })
if (BILDER) mkdirSync(BILDER, { recursive: true })

async function sitzung(email, telefon = false) {
  const ctx = await browser.newContext(telefon
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: BILDER ? 2 : 1, isMobile: true, hasTouch: true }
    : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: BILDER ? 2 : 1 })
  await ctx.addInitScript(() => {
    localStorage.setItem('okun_whats_new_v2_location_model', '1')
    for (const r of ['employee', 'admin', 'company', 'okun']) {
      localStorage.setItem(`okun_tour_done_v6:${r}`, '1')
    }
  })
  const seite = await ctx.newPage()
  /*
   * Bis zu drei Anläufe. Auf einem frisch gestarteten Entwicklungsserver
   * wird die Anmeldeseite beim ersten Aufruf erst übersetzt; das Formular
   * steht dann schon da, reagiert aber noch nicht, und der Klick geht ins
   * Leere. Zwei Sekunden Wartezeit reichen meistens — „meistens" hat diese
   * Prüfung einmal ohne ein einziges Ergebnis enden lassen (08.12.2026,
   * direkt nach einem Neustart). Ein zweiter Anlauf trifft die dann fertige
   * Seite.
   */
  for (let anlauf = 1; anlauf <= 3; anlauf++) {
    await seite.goto(`${BASIS}/login`, { waitUntil: 'domcontentloaded' })
    await seite.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
    await seite.waitForTimeout(2000)
    await seite.fill('input[type="email"]', email)
    await seite.fill('input[type="password"]', 'Test1234!')
    await seite.click('button[type="submit"]', { force: true })
    await seite.waitForFunction(() => !location.pathname.startsWith('/login'), { timeout: 20000 }).catch(() => {})
    if (!seite.url().includes('/login')) break
  }
  await seite.waitForTimeout(2000)
  if (seite.url().includes('/login')) {
    console.log(`\n✗ Die Anmeldung von ${email} ist nicht durchgegangen — nichts gemessen.`)
    await browser.close(); await endzustand(); await prisma.$disconnect(); process.exit(1)
  }
  return { ctx, seite }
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

// ── 1. Die Fachkraft am Telefon ────────────────────────────────────────────
console.log('=== 1. Die Fachkraft: zu, Notausgang, offen ===')
const fk = await sitzung(F_MAIL, true)

await oeffne(fk.seite, '/employee', '[data-dock-slot]')
check('Im Menü der Fachkraft steht „Gruppe"',
  await fk.seite.locator('[data-dock-slot="gruppe"]').count() === 1)

await oeffne(fk.seite, '/employee/gruppe', '[data-kita="zu"], [data-kita="liste"]')
let t = await text(fk.seite)
check('Nicht eingestempelt: Die Seite sagt, dass die Liste zu ist — und warum',
  /Die Gruppenliste ist geschlossen/.test(t) && /noch nicht eingestempelt/.test(t), t.slice(0, 160).replace(/\n/g, ' '))
check('GEGENPROBE: Auf der geschlossenen Seite steht KEIN Kind',
  !t.includes(NAME) && !t.includes('Mia') && await fk.seite.locator('[data-kind]').count() === 0)
check('Der Notausgang wird angeboten, mit dem Hinweis auf das Protokoll',
  await fk.seite.locator('[data-kita="notausgang"]').count() === 1 && /Zugriffsprotokoll/.test(t))
await bild(fk.seite, '1-fachkraft-geschlossen')

await fk.seite.locator('[data-kita="notausgang"]').click()
await fk.seite.waitForSelector('[data-kita="liste"]', { timeout: 20000 }).catch(() => {})
await fk.seite.waitForTimeout(600)
t = await text(fk.seite)
check('Über den Notausgang öffnet sich die Liste — und sagt das auch',
  /über den Notausgang/.test(t) && t.includes(`Mia ${NAME}`) && t.includes(`Noah ${NAME}`))
check('Im Protokoll steht genau ein Notausgang',
  await prisma.kitaZugriff.count({ where: { customerId: A, art: 'notausgang' } }) === 1)

await prisma.timeLog.create({
  data: { employeeId: F, date: tag, clockIn: jetzt, clockInAt: new Date(), locationId: A_ORT },
})
await oeffne(fk.seite, '/employee/gruppe', '[data-kita="liste"]')
t = await text(fk.seite)
check('Eingestempelt: Die Liste der eigenen Gruppe ist offen, ohne Notausgang-Hinweis',
  (await fk.seite.locator('[data-kita="gruppenname"]').innerText()) === g1.name && !/Notausgang/.test(t))
check('GEGENPROBE: Das Kind der anderen Gruppe steht nicht auf der Seite',
  !t.includes(`Lina ${NAME}`))
check('Der Hinweis zum Kind steht in der Zeile',
  (await fk.seite.locator(`[data-kind="${mia}"]`).innerText()).includes('Nussallergie'))
check('GEGENPROBE: In der Liste steht keine Telefonnummer',
  !t.includes(TELEFON) && !t.includes('5550177'))

// ── 2. Kommen, Gehen, Abholen ──────────────────────────────────────────────
console.log('\n=== 2. Kommen und Gehen ===')
const zeile = id => fk.seite.locator(`[data-kind="${id}"]`)
const zahl = async name => Number(await fk.seite.locator(`[data-kita="zahl-${name}"]`).innerText())
const daVorher = await zahl('da')
await zeile(mia).locator('[data-kita="kommt"]').click()
await fk.seite.waitForFunction(id => document.querySelector(`[data-kind="${id}"]`)?.getAttribute('data-stand') === 'da',
  mia, { timeout: 20000 }).catch(() => {})
check('„Kommt" angetippt: Das Kind steht als da, die Zahl steigt um eins',
  (await zeile(mia).getAttribute('data-stand')) === 'da' && await zahl('da') === daVorher + 1,
  `da: ${daVorher} → ${await zahl('da')}`)
await bild(fk.seite, '2-fachkraft-liste')

await zeile(mia).locator('[data-kita="geht"]').click()
await fk.seite.waitForSelector('[role="dialog"]', { timeout: 10000 }).catch(() => {})
await fk.seite.waitForTimeout(500)
let blatt = await fk.seite.locator('[role="dialog"]').innerText()
// Ohne Rücksicht auf Groß und Klein: Die Zeile ist als Überschrift gesetzt,
// und der Browser liefert den Text so, wie er dasteht — in Großbuchstaben.
check('„Geht" fragt, wer abholt — mit denen, die heute dürfen',
  /Wer holt Mia ab\?/i.test(blatt) && blatt.includes('Gerda Browseroma') && blatt.includes('Aylin Browsermutter')
    && /mit Vollmacht/.test(blatt) && /sorgeberechtigt/.test(blatt))
check('Auch auf dem Blatt des Kindes steht die Nummer erst nach dem Knopfdruck',
  !blatt.includes(TELEFON))
await bild(fk.seite, '3-fachkraft-abholen')

await fk.seite.locator('[data-kita="kontakte"]').click()
await fk.seite.waitForSelector('[data-kita="kontaktliste"]', { timeout: 10000 }).catch(() => {})
blatt = await fk.seite.locator('[role="dialog"]').innerText()
check('Nach dem Knopfdruck steht die Nummer da — als anrufbarer Verweis',
  blatt.includes(TELEFON) && await fk.seite.locator('[role="dialog"] a[href^="tel:"]').count() === 1)
check('… und der Abruf steht mit diesem Kind im Protokoll',
  await prisma.kitaZugriff.count({ where: { customerId: A, art: 'kontakte', kindId: mia } }) === 1)

await fk.seite.locator('[data-kita="abholer"]', { hasText: 'Gerda Browseroma' }).click()
await fk.seite.waitForFunction(id => document.querySelector(`[data-kind="${id}"]`)?.getAttribute('data-stand') === 'gegangen',
  mia, { timeout: 20000 }).catch(() => {})
check('Abgeholt: Das Kind steht als gegangen, mit dem Namen der Abholenden',
  (await zeile(mia).getAttribute('data-stand')) === 'gegangen'
    && (await zeile(mia).innerText()).includes('abgeholt von Gerda Browseroma'))

const jetztDa = await zahl('da')
await fk.seite.locator('[data-kita="bestaetigen"]').click()
await fk.seite.waitForFunction(() => /Zuletzt bestätigt um/.test(
  document.querySelector('[data-kita="zuletzt-bestaetigt"]')?.textContent ?? ''), { timeout: 20000 }).catch(() => {})
check('Durchgezählt: Die Bestätigung steht mit Uhrzeit und Zahl da',
  new RegExp(`Zuletzt bestätigt um \\d\\d:\\d\\d mit ${jetztDa} `).test(
    await fk.seite.locator('[data-kita="zuletzt-bestaetigt"]').innerText()))
await fk.ctx.close()

// ── 3. Die Leitung ─────────────────────────────────────────────────────────
console.log('\n=== 3. Die Leitung ===')
const lt = await sitzung('leitung@kita-regenbogen.de')
await oeffne(lt.seite, '/admin', '[data-dock-slot]')
check('Im Menü der Leitung steht „Kinder"',
  await lt.seite.locator('[data-dock-slot="kita"]').count() === 1)

await oeffne(lt.seite, '/admin/kita', '[data-kita="uebersicht"]')
t = await text(lt.seite)
check('„Heute" zeigt die Gruppen mit ihren Zahlen',
  await lt.seite.locator(`[data-gruppe="${g1.id}"]`).count() === 1
    && Number(await lt.seite.locator('[data-kita="summe-gegangen"]').innerText()) >= 1,
  `gegangen: ${await lt.seite.locator('[data-kita="summe-gegangen"]').innerText()}`)
check('GEGENPROBE: Die Übersicht selbst nennt kein Kind beim Namen',
  !t.includes(NAME))
check('Über der Seite steht ihr eigener Name, nicht der einer anderen Seite',
  /Kinder/.test(t) && !/Dashboard/.test(t))
await bild(lt.seite, '4-leitung-heute')

await lt.seite.locator(`[data-gruppe="${g1.id}"] > button`).click()
await lt.seite.waitForSelector(`[data-gruppe="${g1.id}"] [data-kita="liste"]`, { timeout: 20000 }).catch(() => {})
check('Eine Gruppe aufgeklappt: Dort steht die Liste mit Namen',
  (await lt.seite.locator(`[data-gruppe="${g1.id}"]`).innerText()).includes(`Noah ${NAME}`))

await lt.seite.locator('[data-kita-reiter="kinder"]').click()
await lt.seite.waitForSelector(`[data-kind="${mia}"]`, { timeout: 20000 }).catch(() => {})
t = await text(lt.seite)
check('„Kinder" zeigt die Liste — mit dem Vermerk, DASS es einen Hinweis gibt',
  t.includes(`${NAME}, Mia`) && (await lt.seite.locator(`[data-kind="${mia}"]`).innerText()).includes('Hinweis'))
check('GEGENPROBE: … aber weder den Hinweis selbst noch eine Nummer',
  !t.includes('Nussallergie') && !t.includes(TELEFON))
await bild(lt.seite, '5-leitung-kinder')

await lt.seite.locator(`[data-kind="${mia}"]`).click()
await lt.seite.waitForSelector('[data-kita="akte"]', { timeout: 20000 }).catch(() => {})
await lt.seite.waitForTimeout(500)
let akte = await lt.seite.locator('[role="dialog"]').innerText()
check('In der Kinderakte stehen Kontakte und Nummer im Klartext',
  akte.includes('Aylin Browsermutter') && akte.includes(TELEFON) && /darf heute abholen/.test(akte))
check('… und der Hinweis im Feld',
  (await lt.seite.locator('[role="dialog"] textarea').inputValue()) === HINWEIS)
await bild(lt.seite, '6-leitung-akte')

// Ein Hinweis wird getippt, aber NOCH NICHT gespeichert — und dann erst ein
// Kontakt eingetragen. Der getippte Text muss das überleben.
const UNGESPEICHERT = 'Trägt seit heute eine Brille'
await lt.seite.locator('[role="dialog"] textarea').fill(UNGESPEICHERT)

await lt.seite.locator('[data-kita="kontakt-hinzu"]').click()
await lt.seite.fill('input[name="kontakt-name"]', 'Nachbar ohne Aufgabe')
await lt.seite.locator('[data-kita="kontakt-speichern"]').click()
await lt.seite.waitForTimeout(1200)
check('Ein Kontakt ohne Aufgabe wird abgewiesen — mit Begründung',
  /Wofür ist dieser Kontakt/.test(await lt.seite.locator('[data-kita="kontakt-neu"]').innerText())
    && await prisma.kindKontakt.count({ where: { kindId: mia } }) === 2)
await lt.seite.locator('input[name="kontakt-notfallkontakt"]').check()
await lt.seite.fill('input[name="kontakt-telefon"]', '030 5550188')
await lt.seite.locator('[data-kita="kontakt-speichern"]').click()
await lt.seite.waitForFunction(() => /Nachbar ohne Aufgabe/.test(
  document.querySelector('[data-kita="kontakte"]')?.textContent ?? '')
  && !document.querySelector('[data-kita="kontakt-neu"]'), { timeout: 20000 }).catch(() => {})
check('GEGENPROBE: Mit Aufgabe und Nummer wird er eingetragen',
  await prisma.kindKontakt.count({ where: { kindId: mia } }) === 3)
check('Was oben getippt, aber noch nicht gespeichert war, steht nach dem Eintragen noch da',
  (await lt.seite.locator('[role="dialog"] textarea').inputValue()) === UNGESPEICHERT,
  `im Feld: „${await lt.seite.locator('[role="dialog"] textarea').inputValue()}"`)

await lt.seite.locator('[data-kita="auskunft"]').click()
await lt.seite.waitForSelector('[data-kita="auskunftsblatt"]', { timeout: 20000 }).catch(() => {})
const auskunft = await lt.seite.locator('[data-kita="auskunftsblatt"]').innerText()
check('Die Auskunft ist lesbar: Überschrift, Anwesenheit, wer abgeholt hat',
  /Auskunft nach Art\. 15 DSGVO — Mia Browserkind/.test(auskunft) && /Abgeholt von/.test(auskunft)
    && auskunft.includes('Gerda Browseroma') && /die Einrichtung/.test(auskunft))
check('In der Auskunft steht keine Kennung und kein Tabellenfeld',
  !/kommenVon|gehenVon|customerId|unitId|Verschluesselt/.test(auskunft))
await bild(lt.seite, '7-leitung-auskunft')
await lt.seite.keyboard.press('Escape')
await lt.seite.locator('[role="dialog"] button').first().click({ force: true }).catch(() => {})

await oeffne(lt.seite, '/admin/kita', '[data-kita="uebersicht"]')
await lt.seite.locator('[data-kita-reiter="fristen"]').click()
await lt.seite.waitForSelector('[data-kita="fristen"]', { timeout: 20000 }).catch(() => {})
t = await lt.seite.locator('[data-kita="fristen"]').innerText()
check('„Datenschutz & Fristen" zeigt das Löschkonzept im Klartext',
  /Zahlen bleiben, Namen gehen/.test(t) && /5 Jahre/.test(t) && /§47 Abs\. 2 SGB VIII/.test(t)
    && /Kontakte und Vollmachten/.test(t))
check('Die Standortleitung sieht die Fristen, stellt sie aber nicht — und kein Protokoll',
  /Die Fristen legt der Träger fest/.test(t)
    && await lt.seite.locator('[data-kita="fristen-speichern"]').count() === 0
    && await lt.seite.locator('[data-kita="protokoll"]').count() === 0)
await bild(lt.seite, '8-leitung-fristen')
await lt.ctx.close()

// ── 4. Der Träger ──────────────────────────────────────────────────────────
console.log('\n=== 4. Der Träger ===')
const tr = await sitzung('gf@kita-regenbogen.de')
await oeffne(tr.seite, '/company/kita', '[data-kita="uebersicht"]')
await tr.seite.locator('[data-kita-reiter="fristen"]').click()
await tr.seite.waitForSelector('[data-kita="fristen-speichern"]', { timeout: 20000 }).catch(() => {})
await tr.seite.fill('input[name="kita-jahre"]', '3')
await tr.seite.locator('[data-kita="fristen-speichern"]').click()
await tr.seite.waitForSelector('[data-kita="fristen-meldung"]', { timeout: 20000 }).catch(() => {})
check('Drei Jahre Aufbewahrung: abgewiesen, mit der Vorschrift als Begründung',
  /mindestens fünf Jahre/.test(await tr.seite.locator('[data-kita="fristen-meldung"]').innerText().catch(() => ''))
    && (await prisma.orgSettings.findUnique({ where: { customerId: A } })).kitaAufbewahrungJahre === 5)
await tr.seite.fill('input[name="kita-jahre"]', '6')
await tr.seite.locator('[data-kita="fristen-speichern"]').click()
await tr.seite.waitForFunction(() => /6 Jahre/.test(
  document.querySelector('[data-kita="aufbewahrung"]')?.textContent ?? ''), { timeout: 20000 }).catch(() => {})
check('GEGENPROBE: Sechs Jahre werden gespeichert und stehen danach auf der Seite',
  (await prisma.orgSettings.findUnique({ where: { customerId: A } })).kitaAufbewahrungJahre === 6
    && /6 Jahre/.test(await tr.seite.locator('[data-kita="aufbewahrung"]').innerText()))

await tr.seite.locator('[data-kita="protokoll-oeffnen"]').click()
await tr.seite.waitForSelector('[data-kita="protokoll-fehler"]', { timeout: 20000 }).catch(() => {})
check('Das Zugriffsprotokoll öffnet sich nicht ohne Anlass',
  /aus gegebenem Anlass/.test(await tr.seite.locator('[data-kita="protokoll-fehler"]').innerText().catch(() => ''))
    && await tr.seite.locator('[data-kita="protokoll-zeilen"]').count() === 0)
await tr.seite.fill('input[name="kita-anlass"]', 'Nachweis der Browser-Prüfung')
await tr.seite.locator('[data-kita="protokoll-oeffnen"]').click()
await tr.seite.waitForSelector('[data-kita="protokoll-zeilen"]', { timeout: 20000 }).catch(() => {})
const protokoll = await tr.seite.locator('[data-kita="protokoll-zeilen"]').innerText().catch(() => '')
check('Mit Anlass zeigt es die Zugriffe — der Notausgang ist als solcher zu erkennen',
  /über den Notausgang geöffnet/.test(protokoll) && protokoll.includes('Browser Fachkraft')
    && /Kontakte eines Kindes geöffnet/.test(protokoll))
check('GEGENPROBE: Im Protokoll steht kein Name eines Kindes',
  !protokoll.includes(NAME) && !protokoll.includes('Mia'))
await bild(tr.seite, '9-traeger-protokoll')
await tr.ctx.close()

// ── 5. OKUN: der Schalter ──────────────────────────────────────────────────
console.log('\n=== 5. OKUN: der Schalter ===')
const ok_ = await sitzung('okun@okun.de')
await oeffne(ok_.seite, '/okun/customers', `[data-kunde="${A}"]`)
const karte = ok_.seite.locator(`[data-kunde="${A}"]`)
check('In der Kundenliste trägt der Kunde das Kennzeichen „Kita"',
  await karte.locator('[data-kita-kennzeichen]').count() === 1)
check('GEGENPROBE: Ein Kunde ohne Edition trägt es nicht',
  await ok_.seite.locator('[data-kunde="seed-kunde-reha"] [data-kita-kennzeichen]').count() === 0)
await karte.locator('button[title="Bearbeiten"]').click()
await ok_.seite.waitForSelector('[data-kita-schalter]', { timeout: 20000 }).catch(() => {})
const schalter = ok_.seite.locator('[data-kita-schalter] [role="switch"]')
const kasten = ok_.seite.locator('[data-kita-schalter]')
// Die Zahl wird eigens geholt. Bis sie da ist, steht dort nur
// „Freigeschaltet." — die Seite behauptet nichts, was sie noch nicht weiß.
await ok_.seite.waitForFunction(() => /Kind/.test(
  document.querySelector('[data-kita-bestand]')?.textContent ?? ''), { timeout: 20000 }).catch(() => {})
check('In den Kunden-Details steht der Schalter auf „an" und nennt die Zahl der Kinder',
  (await schalter.getAttribute('aria-checked')) === 'true' && /3 Kinder gespeichert/.test(await kasten.innerText()),
  (await kasten.innerText()).replace(/\n/g, ' ').slice(0, 200))
check('OKUN sieht die Zahl — keinen Namen',
  !(await text(ok_.seite)).includes(NAME))
await bild(ok_.seite, '10-okun-schalter')

await schalter.click()
await ok_.seite.waitForFunction(() =>
  document.querySelector('[data-kita-schalter] [role="switch"]')?.getAttribute('aria-checked') === 'false',
{ timeout: 20000 }).catch(() => {})
check('Ein Klick schaltet ab — und sagt, dass noch Daten von drei Kindern vorliegen',
  (await prisma.customer.findUnique({ where: { id: A } })).kitaEdition === false
    && /Es liegen noch Daten von 3 Kindern vor/.test(await kasten.innerText()))
const entfernen = kasten.getByRole('button', { name: /endgültig entfernen/ })
check('Entfernen geht erst, wenn der Name des Kunden ausgeschrieben dasteht',
  await entfernen.isDisabled())

// Der Betrieb ohne Edition: kein Menüpunkt, und die Seite sagt, warum sie leer ist.
const zu = await sitzung('leitung@kita-regenbogen.de')
await oeffne(zu.seite, '/admin', '[data-dock-slot]')
check('Abgeschaltet: Der Menüpunkt „Kinder" ist weg',
  await zu.seite.locator('[data-dock-slot="kita"]').count() === 0)
await oeffne(zu.seite, '/admin/kita', '[data-kita="uebersicht-leer"]')
await zu.seite.waitForFunction(() => /nicht freigeschaltet/.test(document.body.innerText), { timeout: 20000 }).catch(() => {})
t = await text(zu.seite)
check('Wer die Adresse trotzdem öffnet, liest den Grund — und sieht kein Kind',
  /Die Kita-Edition ist für dieses Unternehmen nicht freigeschaltet/.test(t) && !t.includes(NAME))
await zu.ctx.close()

await schalter.click()
await ok_.seite.waitForFunction(() =>
  document.querySelector('[data-kita-schalter] [role="switch"]')?.getAttribute('aria-checked') === 'true',
{ timeout: 20000 }).catch(() => {})
check('Wieder eingeschaltet: Die Daten sind unverändert da',
  (await prisma.customer.findUnique({ where: { id: A } })).kitaEdition === true
    && await prisma.kind.count({ where: { customerId: A, nachname: NAME } }) === 3)
await ok_.ctx.close()

// ══ Aufräumen ══════════════════════════════════════════════════════════════
await browser.close()
await endzustand()
await prisma.$disconnect()

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
process.exit(fail > 0 ? 1 : 0)
