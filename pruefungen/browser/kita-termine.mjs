// Nachweis (Browser) §346: die Termine der Einrichtung — bei der Leitung, im
// Team, bei den Eltern.
//
//     node pruefungen/browser/kita-termine.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `ak-kita-termine` NICHT ZEIGEN KANN
// Die Schnittstellen sind dort bewiesen. Hier geht es um das, was ein Mensch
// auf dem Bildschirm vorfindet — mit einem echten Browser:
//
//   • Die Leitung legt einen Termin an, sieht ihn in der Liste, ändert ihn,
//     lässt einen Tag einer Serie ausfallen, löscht einen — und eine
//     Eingabe, die nicht geht, bleibt mit ihrem Grund in der Maske stehen.
//   • Wer eine Serie ändert, bekommt in der Maske ihren ERSTEN Tag — nicht
//     den Tag der Zeile, auf die er geklickt hat.
//   • Steht der Nachname eines Kindes im Text, fragt die Maske nach.
//   • Die Fachkraft liest die Termine auf dem Telefon, außerhalb des
//     Dienstes — ohne einen einzigen Knopf zum Ändern.
//   • Eltern finden „Termine" in ihrer Leiste und sehen dort, was ihr Kind
//     betrifft: mit dem Vornamen, ohne Gruppennamen, ohne das, was nur das
//     Team angeht.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus mit zwei Gruppen, Kindern und
// Zugängen), nichts Gedeckeltes zählen (genaue Texte und Zeilen), jede
// Fähigkeit mit Gegenprobe.
//
// WAS SIE MISST, STATT ES ZU LESEN
// Ob der Dialog ganz im Fenster steht, ob die Seite am Telefon breiter ist
// als der Bildschirm, ob ein Knopf lesbar ist, ob der ausgefallene Tag
// wirklich durchgestrichen ist — Text steht auch dann da, wenn man ihn nicht
// sehen kann.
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
const H1 = 'termin-browser-haus'
const G1 = 'termin-browser-gruppe-eins', G2 = 'termin-browser-gruppe-zwei'
const F1 = 'termin-browser-kraft'
const MAIL = {
  leitung: 'termin-browser-leitung@pruefung.test', f1: 'termin-browser-f1@pruefung.test',
  eltern: 'termin-browser-eltern@pruefung.test',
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
await wegraeumen()

// ══ Einrichten ═════════════════════════════════════════════════════════════
const hash = await bcrypt.hash('Test1234!', 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Termine', address: 'Prüfweg 15', city: 'Berlin', state: 'BE', adminId: 'termin-browser' } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Bärengruppe', type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: G2, locationId: H1, name: 'Igelgruppe', type: 'gruppe', sortOrder: 2 } })
await prisma.employee.create({ data: { id: F1, name: 'Termin Browser Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A } })
await prisma.user.create({ data: { email: MAIL.leitung, name: 'Termin Browser Leitung', role: 'admin', passwordHash: hash, customerId: A, locationId: H1 } })
await prisma.user.create({ data: { email: MAIL.f1, name: 'Termin Browser Fachkraft', role: 'employee', passwordHash: hash, customerId: A, locationId: H1, employeeId: F1 } })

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
const uEltern = await prisma.user.create({ data: { email: MAIL.eltern, name: 'Termin Browser Mutter', role: 'sorgeberechtigt', passwordHash: hash, customerId: A } })
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const T = n => tagPlus(heute, n)
const kurz = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`

const AB = T(-200)
const kind = async (vorname, nachname, unitId) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
const mia = await kind('Mia', 'Terminbrowser', G1)
await kind('Berta', 'Klein', G1)
const kontakt = await sende(traeger, `/api/kita/kinder/${mia}/kontakte`, 'POST', { name: 'Termin Browser Mutter', verhaeltnis: 'Mutter', sorgeberechtigt: true })
await prisma.kindKontakt.update({ where: { id: kontakt.body.kontakt.id }, data: { userId: uEltern.id } })
await prisma.closurePeriod.create({ data: { locationId: H1, name: 'Brückentag (Browser)', startDate: T(20), endDate: T(20), createdBy: 'termin-browser' } })

console.log(`Ausgangszustand: Edition an, ein eigenes Haus mit zwei Gruppen, zwei Kindern und einer Schließzeit — heute ist der ${kurz(heute)}\n`)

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
const anzahl = () => prisma.kitaTermin.count({ where: { locationId: H1 } })

// ══ 1. Die Leitung legt an ═════════════════════════════════════════════════
console.log('=== 1. Die Leitung legt einen Termin an ===')
const lt = await sitzung(MAIL.leitung)
const seite = lt.seite
await zuDenTerminen(seite)
// §349 Hinter den Terminen stehen seitdem die Abstimmungen; bis dahin folgten gleich die Kinder.
// §367 Was hinter den Abstimmungen steht, prüft dieser Check nicht mehr mit: Er wäre mit jedem neuen Reiter rot
// geworden, ohne dass sich an den Terminen etwas geändert hätte (so geschehen, als die Einwilligungen dazukamen).
check('Der Reiter „Termine" steht hinter dem Gruppenbuch — danach die Abstimmungen',
  JSON.stringify(await seite.locator('[data-kita-reiter]').evaluateAll(l => l.map(b => b.getAttribute('data-kita-reiter')).slice(0, 4)))
    === JSON.stringify(['heute', 'gruppenbuch', 'termine', 'abstimmungen']))
const karte = seite.locator('[data-kita="termine"]')
check('Die Liste zeigt die Schließzeit des Hauses — und sagt, dass sie hier nur zu lesen ist',
  await zeilen(seite, 'Brückentag (Browser)').count() === 1
    && /Geschlossen/.test(await textVon(zeilen(seite, 'Brückentag (Browser)')))
    && /Schließzeiten des Hauses stehen hier mit/.test(await textVon(karte)))
check('… an ihr hängt kein Knopf', await zeilen(seite, 'Brückentag (Browser)').locator('button').count() === 0)

await maskeAuf(seite)
let lage = await dialogLage(seite)
check('„Neuer Termin" öffnet die Maske — ganz im Fenster, deckend, nichts ragt über ihren Rand',
  await maske(seite).count() === 1 && lage.imFenster && lage.deckend && lage.breiter <= 0 && lage.raus === 0, JSON.stringify(lage))
check('Der Tag ist mit heute vorbelegt, „Eltern sehen diesen Termin" ist angehakt, keine Gruppe angekreuzt',
  await seite.locator('#termin-datum').inputValue().catch(() => '') === heute
    && await seite.locator('#termin-fuer-eltern').isChecked().catch(() => false)
    && /ganze Haus/.test(await textVon(seite.locator('[data-kita="termin-fuer-wen"]'))))
await seite.locator('#termin-titel').fill('Elternabend der Bären').catch(() => {})
await seite.locator('#termin-art').selectOption('elternabend').catch(() => {})
await seite.locator('#termin-datum').fill(T(5)).catch(() => {})
await seite.locator('#termin-von').fill('19:30').catch(() => {})
await seite.locator('#termin-bis').fill('18:00').catch(() => {})
await seite.locator('#termin-ort').fill('Turnhalle').catch(() => {})
await seite.locator(`#termin-gruppe-${G1}`).check().catch(() => {})
check('Eine Gruppe angekreuzt: Darunter steht, dass der Termin nur ihr gilt',
  /nur für die angekreuzten Gruppen/.test(await textVon(seite.locator('[data-kita="termin-fuer-wen"]'))))
await speichern(seite)
await seite.waitForSelector('[data-kita="termin-fehler"]', { timeout: 10000 }).catch(() => {})
check('Das Ende liegt vor dem Beginn: Die Maske bleibt offen und sagt, warum — gespeichert ist nichts',
  /Ende liegt nicht nach dem Beginn/.test(await textVon(seite.locator('[data-kita="termin-fehler"]')))
    && await maske(seite).count() === 1 && await anzahl() === 0)
check('… und was eingegeben war, steht noch da', await seite.locator('#termin-titel').inputValue().catch(() => '') === 'Elternabend der Bären')
await bild(seite, '01-maske-mit-fehler')
await seite.locator('#termin-von').fill('18:00').catch(() => {})
await seite.locator('#termin-bis').fill('19:30').catch(() => {})
await speichern(seite)
check('GEGENPROBE: Mit dem Ende nach dem Beginn schließt die Maske', await maskeZu(seite))
await seite.waitForSelector('[data-kita="termin"] [data-kita="termin-titel"]:has-text("Elternabend der Bären")', { timeout: 15000 }).catch(() => {})
let t = await textVon(zeilen(seite, 'Elternabend der Bären'))
check('Der Termin steht in der Liste: Zeit, Ort, Art und Gruppe',
  /18:00–19:30 Uhr/.test(t) && /Turnhalle/.test(t) && /Elternabend/.test(t) && /Bärengruppe/.test(t) && !/ganzes Haus/.test(t), t)
check('… am richtigen Tag', await zeilen(seite, 'Elternabend der Bären').getAttribute('data-termin-tag').catch(() => '') === T(5))
check('… und in der Datenbank genau einer, für die Bärengruppe',
  await anzahl() === 1 && JSON.stringify((await prisma.kitaTermin.findFirst({ where: { locationId: H1 } }))?.unitIds) === JSON.stringify([G1]))

// ══ 2. Kein Kind im Text ═══════════════════════════════════════════════════
console.log('\n=== 2. Der Nachname eines Kindes im Text ===')
await maskeAuf(seite)
await seite.locator('#termin-titel').fill('Abschied von Familie Klein').catch(() => {})
await seite.locator('#termin-datum').fill(T(8)).catch(() => {})
await speichern(seite)
await seite.waitForSelector('[data-kita="termin-rueckfrage"]', { timeout: 10000 }).catch(() => {})
t = await textVon(seite.locator('[data-kita="termin-rueckfrage"]'))
check('Die Maske fragt nach: „Klein" heißt ein Kind des Hauses — gespeichert ist noch nichts',
  /„Klein"/.test(t) && /Trotzdem speichern/.test(t) && await anzahl() === 1, t.slice(0, 120))
await seite.locator('#termin-titel').fill('Abschied von Familie Kleinschmidt').catch(() => {})
check('Wer den Text ändert, nimmt die Frage zurück — sie galt dem Text, wie er war',
  await seite.locator('[data-kita="termin-rueckfrage"]').count() === 0)
await seite.locator('#termin-titel').fill('Abschied von Familie Klein').catch(() => {})
await speichern(seite)
await seite.waitForSelector('[data-kita="termin-rueckfrage"]', { timeout: 10000 }).catch(() => {})
await seite.locator('[data-kita="termin-trotzdem"]').click().catch(() => {})
check('„Trotzdem speichern" speichert', await maskeZu(seite) && await prisma.kitaTermin.count({ where: { locationId: H1, titel: 'Abschied von Familie Klein' } }) === 1)

// ══ 3. Eine Serie ══════════════════════════════════════════════════════════
console.log('\n=== 3. Eine Serie ===')
await maskeAuf(seite)
await seite.locator('#termin-titel').fill('Turn-AG').catch(() => {})
await seite.locator('#termin-art').selectOption('ag').catch(() => {})
await seite.locator('#termin-datum').fill(T(2)).catch(() => {})
await seite.locator('#termin-von').fill('14:00').catch(() => {})
await seite.locator('#termin-bis').fill('15:00').catch(() => {})
check('Ohne Wiederholung fragt die Maske nach „Bis (mehrtägig)" — nicht nach dem Ende einer Serie',
  await seite.locator('#termin-bis-datum').count() === 1 && await seite.locator('#termin-serie-bis').count() === 0)
await seite.locator('#termin-wiederholung').selectOption('woechentlich').catch(() => {})
check('GEGENPROBE: Mit „jede Woche" fragt sie nach „Serie bis" — und nicht mehr nach mehreren Tagen',
  await seite.locator('#termin-serie-bis').count() === 1 && await seite.locator('#termin-bis-datum').count() === 0)
await seite.locator('#termin-serie-bis').fill(T(30)).catch(() => {})
await speichern(seite)
await maskeZu(seite)
await seite.waitForFunction(() => document.querySelectorAll('[data-kita="termin"][data-termin-art="ag"]').length === 5, null, { timeout: 15000 }).catch(() => {})
const serientage = () => zeilen(seite, 'Turn-AG').evaluateAll(l => l.map(li => li.getAttribute('data-termin-tag')))
check('Die Serie steht mit fünf Tagen in der Liste — jede Woche einer',
  JSON.stringify(await serientage()) === JSON.stringify([2, 9, 16, 23, 30].map(T)), (await serientage()).join(' '))
check('… an jeder Zeile „jede Woche"', (await zeilen(seite, 'Turn-AG').allInnerTexts()).every(x => /jede Woche/.test(x)))
const zweite = seite.locator(`[data-kita="termin"][data-termin-art="ag"][data-termin-tag="${T(9)}"]`)
await zweite.locator('[data-kita="termin-ausfall"]').click().catch(() => {})
await seite.waitForSelector(`[data-kita="termin"][data-termin-tag="${T(9)}"][data-faellt-aus="ja"]`, { timeout: 15000 }).catch(() => {})
const strich = ort => ort.locator('[data-kita="termin-titel"]').evaluate(el => getComputedStyle(el).textDecorationLine).catch(() => '')
check('„Dieser Tag fällt aus": Der Tag bleibt stehen — durchgestrichen, mit „fällt aus", und der Knopf heißt jetzt „Findet doch statt"',
  /line-through/.test(await strich(zweite)) && /fällt aus/.test(await textVon(zweite)) && /Findet doch statt/.test(await textVon(zweite)))
check('GEGENPROBE: Die anderen vier Tage sind nicht durchgestrichen',
  await seite.locator('[data-kita="termin"][data-termin-art="ag"][data-faellt-aus="nein"]').count() === 4
    && !/line-through/.test(await strich(seite.locator(`[data-kita="termin"][data-termin-art="ag"][data-termin-tag="${T(16)}"]`))))
check('… in der Datenbank steht der Ausfall an der Serie',
  JSON.stringify((await prisma.kitaTermin.findFirst({ where: { locationId: H1, titel: 'Turn-AG' } }))?.ausfaelle) === JSON.stringify([T(9)]))
await bild(seite, '02-liste-mit-serie')

await seite.locator(`[data-kita="termin"][data-termin-art="ag"][data-termin-tag="${T(16)}"] [data-kita="termin-bearbeiten"]`).click().catch(() => {})
await seite.waitForSelector('[data-kita="termin-maske"]', { timeout: 10000 }).catch(() => {})
check('„Bearbeiten" an der DRITTEN Zeile: In der Maske steht der ERSTE Tag der Serie — nicht der angeklickte',
  await seite.locator('#termin-datum').inputValue().catch(() => '') === T(2)
    && await seite.locator('#termin-serie-bis').inputValue().catch(() => '') === T(30)
    && /ganze Serie/.test(await textVon(maske(seite))))
await seite.locator('#termin-titel').fill('Turn-AG der Großen').catch(() => {})
await speichern(seite)
await maskeZu(seite)
await seite.waitForFunction(() => [...document.querySelectorAll('[data-kita="termin"][data-termin-art="ag"] [data-kita="termin-titel"]')].filter(e => e.textContent.trim() === 'Turn-AG der Großen').length === 5, null, { timeout: 15000 }).catch(() => {})
const serie = await prisma.kitaTermin.findFirst({ where: { locationId: H1, art: 'ag' } })
check('Nach dem Speichern heißen alle fünf Tage neu — die Serie beginnt, wo sie begann, und ihr Ausfall ist noch da',
  await zeilen(seite, 'Turn-AG der Großen').count() === 5 && serie?.datum === T(2) && serie.serieBis === T(30)
    && JSON.stringify(serie.ausfaelle) === JSON.stringify([T(9)]), `${serie?.datum} ${JSON.stringify(serie?.ausfaelle)}`)

// ══ 4. Nur für das Team — und löschen ══════════════════════════════════════
console.log('\n=== 4. Nur für das Team, und löschen ===')
await maskeAuf(seite)
await seite.locator('#termin-titel').fill('Dienstbesprechung').catch(() => {})
await seite.locator('#termin-datum').fill(T(6)).catch(() => {})
await seite.locator('#termin-fuer-eltern').uncheck().catch(() => {})
await speichern(seite)
await maskeZu(seite)
await seite.waitForSelector('[data-kita="termin"] [data-kita="termin-titel"]:has-text("Dienstbesprechung")', { timeout: 15000 }).catch(() => {})
t = await textVon(zeilen(seite, 'Dienstbesprechung'))
check('Ohne den Haken steht an der Zeile „nur Team" — und „ganzes Haus", „ganztägig"',
  /nur Team/.test(t) && /ganzes Haus/.test(t) && /ganztägig/.test(t), t)
check('GEGENPROBE: Am Elternabend steht kein „nur Team"', !/nur Team/.test(await textVon(zeilen(seite, 'Elternabend der Bären'))))

const vorLoeschen = await anzahl()
await zeilen(seite, 'Abschied von Familie Klein').locator('[data-kita="termin-loeschen"]').click().catch(() => {})
await seite.waitForSelector('text=Termin löschen?', { timeout: 10000 }).catch(() => {})
await seite.getByRole('button', { name: 'Abbrechen' }).click().catch(() => {})
await seite.waitForTimeout(600)
check('„Löschen" fragt nach — „Abbrechen" lässt den Termin stehen',
  await zeilen(seite, 'Abschied von Familie Klein').count() === 1 && await anzahl() === vorLoeschen)
await zeilen(seite, 'Abschied von Familie Klein').locator('[data-kita="termin-loeschen"]').click().catch(() => {})
await seite.waitForSelector('text=Termin löschen?', { timeout: 10000 }).catch(() => {})
await seite.getByRole('button', { name: 'Löschen', exact: true }).last().click().catch(() => {})
await seite.waitForFunction(() => ![...document.querySelectorAll('[data-kita="termin-titel"]')].some(e => e.textContent.includes('Familie Klein')), null, { timeout: 15000 }).catch(() => {})
check('GEGENPROBE: Mit „Löschen" bestätigt ist er weg — aus der Liste und aus der Datenbank',
  await zeilen(seite, 'Abschied von Familie Klein').count() === 0 && await anzahl() === vorLoeschen - 1)
let schlecht = await unlesbar(seite, '[data-kita="termine"]')
check('Jeder Knopf der Liste ist lesbar', schlecht.length === 0, schlecht.join(' · '))
check('Die Seite ist nicht breiter als das Fenster', await ueberbreit(seite) <= 0)
await bild(seite, '03-liste-der-leitung')

// Der Träger hat mehrere Häuser: Die Liste sagt, zu welchem ein Termin gehört, und lässt sich auf eines beschränken.
const tr = await sitzung('gf@kita-regenbogen.de')
await tr.seite.goto(`${BASIS}/company/kita`, { waitUntil: 'domcontentloaded' })
await tr.seite.waitForSelector('[data-kita-reiter="termine"]', { timeout: 30000 }).catch(() => {})
await tr.seite.locator('[data-kita-reiter="termine"]').click().catch(() => {})
await tr.seite.waitForSelector('[data-kita="terminliste"]', { timeout: 30000 }).catch(() => {})
const haeuser = await tr.seite.locator('#termine-haus option').allInnerTexts().catch(() => [])
check('Beim Träger steht die Auswahl des Hauses — „Alle Häuser" zuerst, das Haus dieser Prüfung darunter',
  haeuser[0] === 'Alle Häuser' && haeuser.includes('Browserhaus Termine') && haeuser.length >= 3, haeuser.join(' · '))
check('… und an jeder Zeile steht das Haus', /Browserhaus Termine/.test(await textVon(zeilen(tr.seite, 'Elternabend der Bären'))))
check('GEGENPROBE: Bei der Leitung EINES Hauses gibt es die Auswahl nicht, und das Haus steht nicht an der Zeile',
  await seite.locator('#termine-haus').count() === 0 && !/Browserhaus Termine/.test(await textVon(zeilen(seite, 'Elternabend der Bären'))))
await tr.seite.locator('#termine-haus').selectOption({ label: 'Browserhaus Termine' }).catch(() => {})
await tr.seite.waitForTimeout(400)
check('Auf das Haus beschränkt: dieselben Zeilen wie bei seiner Leitung — das Haus steht dann nicht mehr an jeder',
  await tr.seite.locator('[data-kita="termin"]').count() === await seite.locator('[data-kita="termin"]').count()
    && !/Browserhaus Termine/.test(await textVon(zeilen(tr.seite, 'Elternabend der Bären'))))
await maskeAuf(tr.seite)
check('„Neuer Termin" fragt den Träger nach dem Haus — vorbelegt mit dem, auf das die Liste beschränkt ist',
  await tr.seite.locator('#termin-haus').inputValue().catch(() => '') === H1)
await tr.ctx.close()

// Die Leitung am Telefon: die Maske passt.
const ltTel = await sitzung(MAIL.leitung, TELEFON)
await zuDenTerminen(ltTel.seite)
await maskeAuf(ltTel.seite)
lage = await dialogLage(ltTel.seite)
check('Am Telefon: Die Maske steht ganz im Fenster, deckend, nichts ragt über ihren Rand, die Seite ist nicht breiter als der Bildschirm',
  await maske(ltTel.seite).count() === 1 && lage.imFenster && lage.deckend && lage.breiter <= 0 && lage.raus === 0 && await ueberbreit(ltTel.seite) <= 0, JSON.stringify(lage))
schlecht = await unlesbar(ltTel.seite, '[role="dialog"]')
check('… und ihre Knöpfe sind lesbar', schlecht.length === 0, schlecht.join(' · '))
await bild(ltTel.seite, '04-telefon-maske')
await ltTel.ctx.close()

// ══ 5. Die Fachkraft ═══════════════════════════════════════════════════════
console.log('\n=== 5. Die Fachkraft liest — am Telefon, außerhalb des Dienstes ===')
// Noch drei Termine dazu, damit die kurze Fassung etwas zu kürzen hat.
for (const [titel, tag] of [['Fototermin', 10], ['Sommerfest', 12], ['Zahnarzt kommt', 14]]) {
  await sende(await anmelden(MAIL.leitung), '/api/kita/termine', 'POST', { locationId: H1, titel, datum: T(tag) })
}
const ALLE = await (async () => {
  const r = await sende(await anmelden(MAIL.f1), '/api/kita/termine', 'GET')
  return r.body.termine?.length ?? -1
})()
const fk = await sitzung(MAIL.f1, TELEFON)
await fk.seite.goto(`${BASIS}/employee/gruppe`, { waitUntil: 'domcontentloaded' })
await fk.seite.waitForSelector('[data-kita="terminliste"]', { timeout: 30000 }).catch(() => {})
const fkKarte = fk.seite.locator('[data-kita="termine"]')
check('Unter der Gruppe stehen die Termine — obwohl die Fachkraft nicht im Dienst ist',
  await fkKarte.count() === 1 && await fk.seite.locator('[data-kita="termin"]').count() === 5,
  `${await fk.seite.locator('[data-kita="termin"]').count()} Zeilen`)
check('… die nächsten fünf, und ein Knopf für alle', new RegExp(`Alle ${ALLE} Termine zeigen`).test(await textVon(fk.seite.locator('[data-kita="termine-alle"]'))) && ALLE > 5, `alle: ${ALLE}`)
await fk.seite.locator('[data-kita="termine-alle"]').click().catch(() => {})
await fk.seite.waitForFunction(n => document.querySelectorAll('[data-kita="termin"]').length === n, ALLE, { timeout: 10000 }).catch(() => {})
check('GEGENPROBE: Nach dem Tipp stehen alle da — auch der „nur Team"',
  await fk.seite.locator('[data-kita="termin"]').count() === ALLE && /nur Team/.test(await textVon(zeilen(fk.seite, 'Dienstbesprechung'))))
check('Kein Knopf zum Anlegen, Ändern, Ausfallen-Lassen oder Löschen',
  await fkKarte.locator('[data-kita="termin-neu"], [data-kita="termin-bearbeiten"], [data-kita="termin-ausfall"], [data-kita="termin-loeschen"]').count() === 0)
check('Am Telefon ist die Seite nicht breiter als der Bildschirm', await ueberbreit(fk.seite) <= 0)
await bild(fk.seite, '05-telefon-fachkraft')
await fk.ctx.close()

// ══ 6. Die Eltern ══════════════════════════════════════════════════════════
console.log('\n=== 6. Die Eltern ===')
const el = await sitzung(MAIL.eltern, TELEFON)
await el.seite.waitForSelector('nav[aria-label="Eltern-Bereich"]', { timeout: 30000 }).catch(() => {})
const leiste = el.seite.locator('nav[aria-label="Eltern-Bereich"] a')
// §349 Mit den Abstimmungen sind es vier; bis dahin standen hier drei.
check('In der Leiste der Eltern stehen vier Dinge: Meine Kinder, Termine, Abstimmungen, Konto',
  JSON.stringify((await leiste.allInnerTexts()).map(x => x.trim())) === JSON.stringify(['Meine Kinder', 'Termine', 'Abstimmungen', 'Konto']))
const masse = await leiste.evaluateAll(l => l.map(a => { const r = a.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height), Math.round(r.width)] }))
check('… in EINER Reihe, gleich hoch und gleich breit — nichts bricht um, nichts rutscht in eine zweite Zeile',
  masse.length === 4 && masse.every(m => m[0] === masse[0][0] && m[1] === masse[0][1] && Math.abs(m[2] - masse[0][2]) <= 1), JSON.stringify(masse))
await leiste.nth(1).click().catch(() => {})
await el.seite.waitForSelector('[data-kita="terminliste"]', { timeout: 30000 }).catch(() => {})
check('Ein Tipp auf „Termine" führt auf die Seite — und die Leiste zeigt, wo man ist',
  new URL(el.seite.url()).pathname === '/eltern/termine' && await leiste.nth(1).getAttribute('aria-current').catch(() => null) === 'page'
    && await leiste.nth(0).getAttribute('aria-current').catch(() => 'page') === null)
const sichtbar = await el.seite.locator('[data-kita="termin-titel"]').allInnerTexts()
check('Dort steht, was Mia betrifft: der Elternabend ihrer Gruppe, die AG fürs ganze Haus, die übrigen Haustermine, die Schließzeit',
  ['Elternabend der Bären', 'Turn-AG der Großen', 'Fototermin', 'Sommerfest', 'Zahnarzt kommt', 'Brückentag (Browser)'].every(x => sichtbar.includes(x)),
  sichtbar.join(' · '))
check('… und NICHT, was nur das Team angeht', !sichtbar.includes('Dienstbesprechung') && sichtbar.length === ALLE - 1, `${sichtbar.length} von ${ALLE}`)
t = await textVon(zeilen(el.seite, 'Elternabend der Bären'))
check('An der Zeile steht „für Mia" — kein Gruppenname, kein „nur Team"',
  /für Mia/.test(t) && !/Bärengruppe|Igelgruppe|ganzes Haus|nur Team/.test(await textVon(el.seite.locator('[data-eltern="termine"]'))), t)
const ausgefallen = el.seite.locator(`[data-kita="termin"][data-termin-art="ag"][data-termin-tag="${T(9)}"]`)
check('Der ausgefallene Tag der AG steht auch hier durchgestrichen mit „fällt aus"',
  /line-through/.test(await strich(ausgefallen)) && /fällt aus/.test(await textVon(ausgefallen)))
check('Kein Knopf an den Terminen — Eltern lesen', await el.seite.locator('[data-kita="termin"] button').count() === 0)
check('Am Telefon ist die Seite nicht breiter als der Bildschirm', await ueberbreit(el.seite) <= 0)
// Die letzte Zeile lässt sich über die Leiste hinaus hochschieben.
const frei = await el.seite.evaluate(() => {
  window.scrollTo(0, document.documentElement.scrollHeight)
  const z = [...document.querySelectorAll('[data-kita="termin"]')].pop()?.getBoundingClientRect()
  const n = document.querySelector('nav[aria-label="Eltern-Bereich"]')?.getBoundingClientRect()
  return z && n ? Math.round(n.top - z.bottom) : -999
})
check('Ganz unten verdeckt die Leiste die letzte Zeile nicht', frei >= 0, `${frei}px Abstand`)
await bild(el.seite, '06-telefon-eltern')
await el.ctx.close()
await lt.ctx.close()

// ══ Schluss ════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
check('Auf keiner der Seiten ist ein Fehler im Browser aufgetreten', ausnahmen.length === 0, ausnahmen.slice(0, 3).join(' · '))
await browser.close()
await endzustand()
check('Endzustand: Edition aus, kein Termin, kein Haus, kein Kind, kein Konto dieser Prüfung',
  !(await prisma.customer.findUnique({ where: { id: A } })).kitaEdition
    && await prisma.kitaTermin.count({ where: { locationId: H1 } }) === 0
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { locationId: H1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fail ? 1 : 0)
