// Nachweis (Browser) §320–§322: die Besetzungsregel und der Reiter „Personalbedarf".
//
//     node pruefungen/browser/kita-bedarf.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `ae-kita-bedarf` NICHT ZEIGEN KANN
// Dass die Zahlen stimmen, ist dort bewiesen. Hier geht es darum, ob jemand
// mit ihnen arbeiten kann: ob die Regel sich einstellen lässt, ohne dass das
// Formular Zahlen vorgibt; ob es vor dem Speichern sagt, was die Regel
// bedeutet; ob auf der Seite steht, WANN am Tag jemand fehlt; ob die Karten
// auf ein Telefon passen — und ob nach einem gescheiterten Laden nicht die
// Zahlen von vorher unter der neuen Woche stehen.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus mit eigenen Gruppen, Kindern,
// Schichten und Kräften — dieselben vorgerechneten Zahlen wie in der
// Systemprüfung), nichts Gedeckeltes zählen, jede Fähigkeit mit Gegenprobe.
//
// DAS DATUM
// Angesehen wird die erste Woche nach dieser ohne Feiertag — die Prüfung
// blättert selbst dorthin. So läuft sie an jedem Tag gleich.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient, Prisma } from '@prisma/client'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const A_ORT = 'demo-standort-kita2'
const H1 = 'bedarf-browser-haus'
const KRIPPE = 'bedarf-browser-krippe', ELEMENTAR = 'bedarf-browser-elementar'
const E1 = 'bedarf-browser-kraft-eins', E2 = 'bedarf-browser-kraft-zwei', E3 = 'bedarf-browser-kraft-drei'
const FRUEH = 'bedarf-browser-frueh', SPAET = 'bedarf-browser-spaet'
const NAME = 'Bedarfsbrowserkind'
const VORNAMEN = ['Adalbert', 'Brunhilde', 'Cornelius', 'Dorothea', 'Eberhard', 'Friederike', 'Hedwig']
const REGEL = { stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 2 }, { bisUnterJahre: null, kinderJeFachkraft: 4 }], mindestens: 1 }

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
  const ids = (await prisma.kind.findMany({ where: { nachname: NAME }, select: { id: true } })).map(k => k.id)
  for (const m of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[m].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: { in: [E1, E2, E3] } } })
  await prisma.closurePeriod.deleteMany({ where: { locationId: H1 } })
  await prisma.shift.deleteMany({ where: { id: { in: [FRUEH, SPAET] } } })
  await prisma.kitaStandort.deleteMany({ where: { locationId: H1 } })
  // Am Haus der Standortleitung nur die Besetzungsregel — was es sonst eingestellt hat, bleibt.
  await prisma.kitaStandort.updateMany({ where: { locationId: A_ORT }, data: { besetzung: Prisma.DbNull } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: [KRIPPE, ELEMENTAR] } } })
  await prisma.employee.deleteMany({ where: { id: { in: [E1, E2, E3] } } })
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

const okun = await anmelden('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const traeger = await anmelden('gf@kita-regenbogen.de')
const heute = (await sende(traeger, '/api/kita/uebersicht', 'GET')).body.tag

// ── Die Woche: die erste nach dieser ohne Feiertag (eigene Rechnung, wie in `ae-kita-bedarf`) ──
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const wochentag = tag => { const n = new Date(`${tag}T00:00:00Z`).getUTCDay(); return n === 0 ? 7 : n }
const kurz = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`
function ostern(jahr) {
  const a = jahr % 19, b = Math.floor(jahr / 100), c = jahr % 100
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1
  return `${jahr}-${String(monat).padStart(2, '0')}-${String(tag).padStart(2, '0')}`
}
const istFeiertag = tag => {
  const jahr = Number(tag.slice(0, 4)), o = ostern(jahr)
  return [`${jahr}-01-01`, `${jahr}-03-08`, `${jahr}-05-01`, `${jahr}-10-03`, `${jahr}-12-25`, `${jahr}-12-26`,
    tagPlus(o, -2), tagPlus(o, 1), tagPlus(o, 39), tagPlus(o, 50)].includes(tag)
}
const DIESE = tagPlus(heute, 1 - wochentag(heute))        // der Montag dieser Woche
let MO = tagPlus(DIESE, 7)
while (Array.from({ length: 7 }, (_, i) => tagPlus(MO, i)).some(istFeiertag)) MO = tagPlus(MO, 7)
const DI = tagPlus(MO, 1), SA = tagPlus(MO, 5)
const WOCHEN_WEITER = Math.round((Date.parse(MO) - Date.parse(DIESE)) / (7 * 86400000))

// ── Das Haus: dieselben Kinder wie in `ae-kita-bedarf.mjs` (dort steht die Rechnung) ──
//
// Krippe     K1 07–15 · K2 08–14 · K3 08–12 (Mo–Mi), alle zwei Jahre alt
//            → Montag 3 Kinder, Bedarf 2:  07–08 1 · 08–12 2 · 12–14 1 · 14–15 1
//            → Dienstag (K2 abgemeldet) 2 Kinder, Bedarf 1 den ganzen Tag
// Elementar  K4 08–16 · K5 ohne Zeit · K6 09–13 ohne Geburtsdatum · K8 08–12
//            → Montag 4 Kinder, Bedarf 2:  08–09 1 · 09–12 2 · 12–13 1 · 13–16 1
// Der Name sortiert VOR „Kita …": Ohne Auswahl lädt die Seite dieses Haus zuerst.
await prisma.location.create({
  data: { id: H1, customerId: A, name: 'Browserhaus Bedarf', address: 'Prüfweg 7', city: 'Berlin', state: 'BE', adminId: 'bedarf-browser' },
})
await prisma.planningUnit.create({ data: { id: KRIPPE, locationId: H1, name: 'Browsergruppe Krippe', type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: ELEMENTAR, locationId: H1, name: 'Browsergruppe Elementar', type: 'gruppe', sortOrder: 2 } })
const jahreZurueck = (tag, jahre) => `${Number(tag.slice(0, 4)) - jahre}${tag.slice(4)}`
const AB = tagPlus(MO, -200)
const kind = async (vorname, unitId, alter, tage, von, bis) => {
  const k = await prisma.kind.create({
    data: {
      customerId: A, locationId: H1, vorname, nachname: NAME, betreuungVon: AB,
      geburtsdatum: alter === null ? null : jahreZurueck(tagPlus(MO, 100), alter + 1),
    },
  })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  if (tage.length) await prisma.kindBetreuungszeit.createMany({ data: tage.map(w => ({ kindId: k.id, wochentag: w, von, bis })) })
  return k
}
const WERKTAGS = [1, 2, 3, 4, 5]
await kind('Adalbert', KRIPPE, 2, WERKTAGS, '07:00', '15:00')
const brunhilde = await kind('Brunhilde', KRIPPE, 2, WERKTAGS, '08:00', '14:00')
// Am Dienstag ist sie abgemeldet: zwei Kinder in der Krippe, Bedarf 1 statt 2.
await prisma.kindAbwesenheit.create({ data: { kindId: brunhilde.id, customerId: A, von: DI, bis: DI, gemeldetVon: 'bedarf-browser' } })
await kind('Cornelius', KRIPPE, 2, [1, 2, 3], '08:00', '12:00')
await kind('Dorothea', ELEMENTAR, 4, WERKTAGS, '08:00', '16:00')
await kind('Eberhard', ELEMENTAR, 5, [], '', '')
await kind('Friederike', ELEMENTAR, null, WERKTAGS, '09:00', '13:00')
await kind('Hedwig', ELEMENTAR, 4, WERKTAGS, '08:00', '12:00')
for (const [id, name, stamm] of [[E1, 'Browser Kraft Eins', KRIPPE], [E2, 'Browser Kraft Zwei', ELEMENTAR], [E3, 'Browser Kraft Drei', null]]) {
  await prisma.employee.create({
    data: { id, name, email: `${id}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A, gruppe: stamm },
  })
}
for (const [id, name, startTime, endTime] of [[FRUEH, 'Browser Früh', '07:00', '13:00'], [SPAET, 'Browser Spät', '10:00', '16:00']]) {
  await prisma.shift.create({ data: { id, locationId: H1, name, type: 'frueh', startTime, endTime, color: '#0f766e', bgColor: '#ccfbf1', minStaff: 0 } })
}
const dienst = (employeeId, shiftId, date, mehr = {}) =>
  prisma.scheduleEntry.create({ data: { employeeId, shiftId, date, locationId: H1, status: 'planned', ...mehr } })
// Montag: Krippe E1 07–13 und E2 10–16 (am Eintrag) · Elementar E3 07–13.  Dienstag: Krippe E1 06:00–15:30.
await dienst(E1, FRUEH, MO); await dienst(E2, SPAET, MO, { gruppe: KRIPPE }); await dienst(E3, FRUEH, MO, { gruppe: ELEMENTAR })
await dienst(E1, FRUEH, DI, { startTime: '06:00', endTime: '15:30' })
// Freitag: Das Haus hat Betriebsferien.
const FR = tagPlus(MO, 4)
await prisma.closurePeriod.create({ data: { locationId: H1, name: 'Betriebsferien', startDate: FR, endDate: FR, createdBy: 'bedarf-browser' } })
console.log(`Ausgangszustand: Edition an, ein eigenes Haus mit zwei Gruppen, sieben Kindern und drei Kräften — angesehen wird die Woche ab ${kurz(MO)}${MO.slice(0, 4)}\n`)

// Deutsche Umgebung für den Browser und das Bild der ganzen Seite: Begründung in `kita-nachweise.mjs`.
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: BILDER ? 2 : 1, isMobile: true, hasTouch: true, locale: 'de-DE' }
const RECHNER = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: BILDER ? 2 : 1, acceptDownloads: true, locale: 'de-DE' }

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
const text = seite => seite.innerText('body')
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
const ueberbreit = seite => seite.evaluate(() =>
  document.documentElement.scrollWidth - document.documentElement.clientWidth)
/** Die Zahlen einer Gruppenzeile: Kinder | Bedarf | Plan — und ihr Zustand. */
const zeile = (seite, tag, unitId) => seite.locator(`[data-tag="${tag}"] tr[data-gruppe="${unitId}"]`).evaluate(tr =>
  `${['kinder', 'bedarf', 'plan'].map(f => tr.querySelector(`[data-feld="${f}"]`)?.innerText.trim()).join(' | ')} · ${tr.getAttribute('data-zustand')}`)
const hauszeile = (seite, tag) => seite.locator(`[data-tag="${tag}"] [data-kita="bedarf-haus-zeile"]`).evaluate(tr =>
  ['kinder', 'bedarf', 'plan', 'zustand'].map(f => tr.querySelector(`[data-feld="${f}"]`)?.innerText.trim()).join(' | '))
/** Warten, bis die Seite diese Woche GELADEN hat — nicht nur gewählt. */
const geladen = (seite, von) => seite.waitForSelector(`[data-kita="bedarf"][data-haus="${H1}"][data-von="${von}"]`, { timeout: 20000 }).catch(() => {})
const reiter = async (seite, name, ziel) => {
  await seite.locator(`[data-kita-reiter="${name}"]`).click()
  await seite.waitForSelector(ziel, { timeout: 30000 }).catch(() => {})
}
const zurWoche = async (seite) => {
  for (let i = 1; i <= WOCHEN_WEITER; i++) {
    await seite.locator('[data-kita="bedarf-weiter"]').click()
    await geladen(seite, tagPlus(DIESE, 7 * i))
  }
}
/*
 * Der Text einer Stelle — und ein leerer, wenn es sie nicht gibt.
 *
 * Zuerst wurde der Text unmittelbar gelesen. Fehlte die Stelle (in der
 * Gegenprobe: „wann jemand fehlt, steht nicht da"), wartete die Prüfung eine
 * halbe Minute und BRACH AB — rot, aber ohne den Satz, der sagt, was fehlt.
 * Eine Prüfung soll durchfallen, nicht umfallen.
 */
const textVon = async ort => (await ort.count()) ? (await ort.first().innerText()).replace(/\s+/g, ' ').trim() : ''
let t, schlecht

// ══ 1. Ohne Regel ══════════════════════════════════════════════════════════
console.log('=== 1. Der Reiter „Personalbedarf" — noch ohne Regel ===')
const tr = await sitzung('gf@kita-regenbogen.de')
await tr.seite.goto(`${BASIS}/company/kita`, { waitUntil: 'domcontentloaded' })
await tr.seite.waitForSelector('[data-kita-reiter="bedarf"]', { timeout: 30000 }).catch(() => {})
await reiter(tr.seite, 'bedarf', '[data-kita="bedarf"]')
const seite = tr.seite
const bd = seite.locator('[data-kita="bedarf"]')
const anzahl = was => seite.locator(`[data-kita="${was}"]`).count()
check('Bei der Träger-Ebene gibt es den Reiter — geladen ist zuerst das Prüfhaus, mit der Auswahl des Hauses und der laufenden Woche',
  await bd.count() === 1 && await bd.getAttribute('data-haus') === H1 && await bd.getAttribute('data-von') === DIESE
    && await seite.locator('select[name="bedarf-haus"]').count() === 1,
  `geladen: ${await bd.getAttribute('data-haus')} ab ${await bd.getAttribute('data-von')}`)
t = await bd.innerText()
check('Ohne Regel steht KEIN Bedarf da — sondern, dass eine Regel fehlt, und der Weg zur Einstellung',
  await anzahl('bedarf-ohne-regel') === 1 && await seite.locator('[data-tag]').count() === 0
    && /Noch keine Besetzungsregel/.test(t) && /bringt dafür keine Zahlen mit/.test(t) && await anzahl('bedarf-einstellen') === 1)
await bild(seite, '1-bedarf-ohne-regel')

// ══ 2. Die Regel einstellen ════════════════════════════════════════════════
console.log('\n=== 2. Die Besetzungsregel einstellen ===')
await seite.locator('[data-kita="bedarf-einstellen"]').click()
await seite.waitForSelector('[data-kita="besetzung"]', { timeout: 30000 }).catch(() => {})
const bs = seite.locator('[data-kita="besetzung"]')
check('„Zur Einstellung" führt in die Einstellungen, zur Besetzung DIESES Hauses — dort steht, dass keine Regel eingestellt ist',
  await bs.count() === 1 && await bs.getAttribute('data-haus') === H1 && await anzahl('besetzung-keine') === 1
    && /bleibt bei seinen festen Zahlen/.test(await bs.innerText()))
await seite.locator('[data-kita="besetzung-bearbeiten"]').click()
const feld = name => seite.locator(`[data-kita="besetzung-formular"] input[name="${name}"]`)
const speichern = seite.locator('[data-kita="besetzung-speichern"]')
const beispiel = async () => (await seite.locator('[data-kita="besetzung-beispiel"]').innerText()).replace(/\s+/g, ' ')
check('Das Formular gibt KEINE Zahlen vor: eine Altersgrenze (3 Jahre), leere Felder für die Kinder — und speichern lässt sich so nichts',
  await feld('stufe-alter-0').inputValue() === '3' && await feld('stufe-kinder-0').inputValue() === ''
    && await feld('stufe-kinder-letzte').inputValue() === '' && await feld('besetzung-mindestens').inputValue() === '1'
    && await speichern.isDisabled(), await beispiel())
await feld('stufe-kinder-0').fill('2')
await feld('stufe-kinder-letzte').fill('4')
check('Mit 2 und 4 rechnet das Formular vor, was das heißt: zwölf der Jüngsten brauchen 6, zwanzig der Ältesten 5 Fachkräfte',
  /Zwölf Kinder der jüngsten Stufe brauchen 6, zwanzig der ältesten 5 Fachkräfte/.test(await beispiel()) && await speichern.isEnabled(), await beispiel())
await feld('stufe-kinder-letzte').fill('2,5')
check('Ein Komma ist erlaubt: bei 2,5 je Fachkraft brauchen zwanzig Kinder 8',
  /zwanzig der ältesten 8 Fachkräfte/.test(await beispiel()) && await speichern.isEnabled(), await beispiel())
await feld('stufe-kinder-letzte').fill('vier')
check('Ein Wort statt einer Zahl: Das Formular sagt, was nicht stimmt, und der Knopf ist gesperrt',
  /muss eine Zahl von 1 bis 30 sein/.test(await beispiel()) && await speichern.isDisabled(), await beispiel())
await feld('stufe-kinder-letzte').fill('4')
await seite.locator('[data-kita="stufe-dazu"]').click()
const mitZweiter = await seite.locator('[data-kita="besetzung-formular"] [data-stufe]').count()
await seite.locator('[data-kita="besetzung-formular"] [data-stufe="1"] [data-kita="stufe-entfernen"]').click()
check('Eine Altersstufe lässt sich dazunehmen (dann fehlt etwas, und der Knopf sperrt) und wieder entfernen',
  mitZweiter === 2 && await seite.locator('[data-kita="besetzung-formular"] [data-stufe]').count() === 1 && await speichern.isEnabled())
check('Unter dem Formular steht, was die Regel NICHT ist: nicht der Personalschlüssel des Landes',
  /nicht der Personalschlüssel des Landes/.test(await bs.innerText()) && /Betriebserlaubnis/.test(await bs.innerText()))
schlecht = await unlesbar(seite, '[data-kita="besetzung"]')
check('Jeder Knopf ist lesbar', schlecht.length === 0, schlecht.join(', '))
await bild(seite, '2-besetzung-formular')
await speichern.click()
await seite.waitForSelector('[data-kita="besetzung-regel"]', { timeout: 15000 }).catch(() => {})
const gespeichert = (await prisma.kitaStandort.findUnique({ where: { locationId: H1 } }))?.besetzung
t = await anzahl('besetzung-regel') ? (await seite.locator('[data-kita="besetzung-regel"]').innerText()).replace(/\s+/g, ' ') : ''
check('Gespeichert: Die Regel steht in Worten da — und in der Datenbank genau diese Tabelle',
  /Kinder unter 3 Jahren: 2 je Fachkraft/.test(t) && /Kinder ab 3 Jahren: 4 je Fachkraft/.test(t) && /Mindestens 1 Fachkraft, solange ein Kind in der Gruppe ist/.test(t)
    && JSON.stringify(gespeichert?.stufen?.map(s => [s.bisUnterJahre, s.kinderJeFachkraft])) === '[[3,2],[null,4]]' && gespeichert?.mindestens === 1
    && await anzahl('besetzung-formular') === 0, t)

// ══ 3. Die Woche ═══════════════════════════════════════════════════════════
console.log(`\n=== 3. Die Woche ab ${kurz(MO)}: erwartet, gebraucht, eingeteilt ===`)
await reiter(seite, 'bedarf', '[data-kita="bedarf-regel"]')
await zurWoche(seite)
check(`Mit der Regel: ${WOCHEN_WEITER}-mal „weiter" führt in die Woche ab ${kurz(MO)} — fünf Tageskarten, keine für das Wochenende`,
  await bd.getAttribute('data-von') === MO && await seite.locator('[data-tag]').count() === 5 && await seite.locator(`[data-tag="${SA}"]`).count() === 0
    && (await seite.locator('[data-kita="bedarf-woche"]').innerText()).includes(kurz(MO)),
  `${await seite.locator('[data-tag]').count()} Karten ab ${await bd.getAttribute('data-von')}`)
t = (await seite.locator('[data-kita="bedarf-regel"]').innerText()).replace(/\s+/g, ' ')
check('Oben steht, womit gerechnet wird — und was die Zahlen größer macht: ein Kind ohne Betreuungszeit, eines ohne Geburtsdatum',
  /Kinder unter 3 Jahren: 2 je Fachkraft/.test(t) && /Für ein Kind ist keine Betreuungszeit eingetragen/.test(t) && /Ein Kind hat kein Geburtsdatum/.test(t), t.slice(0, 200))
check('Krippe, Montag: 3 Kinder | Bedarf 2 | Plan 2 — am Tag genug, „zeitweise" zu wenig',
  await zeile(seite, MO, KRIPPE) === '3 | 2 | 2 · zeitweise', await zeile(seite, MO, KRIPPE))
t = await textVon(seite.locator(`[data-tag="${MO}"] tr[data-luecken="${KRIPPE}"]`))
check('… und darunter steht, WANN: von 08:00 bis 10:00 zwei gebraucht, eine eingeteilt',
  t.includes('08:00–10:00: 2 gebraucht, 1 eingeteilt'), t)
check('Elementar, Montag: 4 Kinder | Bedarf 2 | Plan 1 — „fehlt 1", mit beiden Zeiten',
  await zeile(seite, MO, ELEMENTAR) === '4 | 2 | 1 · fehlt'
    && /fehlt 1/.test(await seite.locator(`[data-tag="${MO}"] tr[data-gruppe="${ELEMENTAR}"] [data-feld="zustand"]`).innerText())
    && (await textVon(seite.locator(`[data-tag="${MO}"] tr[data-luecken="${ELEMENTAR}"]`)))
      .includes('09:00–12:00: 2 gebraucht, 1 eingeteilt · 13:00–16:00: 1 gebraucht, 0 eingeteilt'), await zeile(seite, MO, ELEMENTAR))
check('Das Haus am Montag: 7 Kinder | Bedarf 4 | Plan 3 | fehlt 1',
  await hauszeile(seite, MO) === '7 | 4 | 3 | fehlt 1', await hauszeile(seite, MO))
check('GEGENPROBE — Krippe, Dienstag: Ein Kind ist abgemeldet, der Dienst deckt den ganzen Tag — da steht „reicht" und keine Zeile mit Lücken',
  await zeile(seite, DI, KRIPPE) === '2 | 1 | 1 · gut' && /reicht/.test(await seite.locator(`[data-tag="${DI}"] tr[data-gruppe="${KRIPPE}"] [data-feld="zustand"]`).innerText())
    && await seite.locator(`[data-tag="${DI}"] tr[data-luecken="${KRIPPE}"]`).count() === 0, await zeile(seite, DI, KRIPPE))
t = await textVon(seite.locator(`[data-tag="${DI}"] tr[data-luecken="${ELEMENTAR}"]`))
check('Elementar, Dienstag: Der Tag ist geplant, in der Gruppe steht niemand — „fehlt 2" und EIN Satz statt einer Liste von Uhrzeiten',
  await zeile(seite, DI, ELEMENTAR) === '4 | 2 | 0 · fehlt' && t === 'Für diese Gruppe ist an dem Tag niemand eingeteilt.', `${await zeile(seite, DI, ELEMENTAR)} · ${t}`)
const MI = tagPlus(MO, 2)
t = (await seite.locator(`[data-tag="${MI}"]`).innerText()).replace(/\s+/g, ' ')
check('Mittwoch — für den Tag gibt es noch keinen Dienstplan: Die Karte sagt das, zeigt Kinder und Bedarf, beim Plan einen Strich — und NICHTS in Rot',
  await zeile(seite, MI, KRIPPE) === '3 | 2 | — · ungeplant' && await hauszeile(seite, MI) === '7 | 4 | — | '
    && /noch kein Dienstplan/.test(t) && !/fehlt/.test(t) && await seite.locator(`[data-tag="${MI}"] tr[data-luecken]`).count() === 0,
  `${await zeile(seite, MI, KRIPPE)} · Haus: ${await hauszeile(seite, MI)}`)
t = (await seite.locator(`[data-tag="${FR}"]`).innerText()).replace(/\s+/g, ' ')
check('Freitag — Schließzeit des Hauses: Die Karte nennt sie beim Namen, erwartet niemanden und zeigt keine Tabelle',
  /Schließzeit: Betriebsferien — es wird niemand erwartet\./.test(t) && await seite.locator(`[data-tag="${FR}"] table`).count() === 0
    && await seite.locator(`[data-tag="${FR}"] [data-kita="bedarf-ungeplant"]`).count() === 0, t)
check('GEGENPROBE: Auf der Karte vom Montag steht dieser Satz nicht — der Tag ist geplant',
  await seite.locator(`[data-tag="${MO}"] [data-kita="bedarf-ungeplant"]`).count() === 0
    && await seite.locator(`[data-tag="${MI}"] [data-kita="bedarf-ungeplant"]`).count() === 1)
await seite.locator(`[data-tag="${MO}"] tr[data-gruppe="${KRIPPE}"] [data-kita="bedarf-aufklappen"]`).click()
t = await textVon(seite.locator(`[data-tag="${MO}"] tr[data-verlauf="${KRIPPE}"]`))
check('Aufgeklappt zeigt die Zeile den Tag in Abschnitten: 07:00–08:00 ein Kind, 08:00–12:00 drei Kinder und zwei Fachkräfte …',
  t.includes('07:00–08:00: 1 Kind, 1 Fachkraft') && t.includes('08:00–12:00: 3 Kinder, 2 Fachkräfte') && t.includes('14:00–15:00: 1 Kind, 1 Fachkraft'), t)
await seite.locator(`[data-tag="${MO}"] tr[data-gruppe="${KRIPPE}"] [data-kita="bedarf-aufklappen"]`).click()
check('… und lässt sich wieder zuklappen', await seite.locator(`[data-tag="${MO}"] tr[data-verlauf="${KRIPPE}"]`).count() === 0)
t = await text(seite)
check('Auf der Seite steht kein Kind: kein Name, kein Vorname', ![NAME, ...VORNAMEN].some(wort => t.includes(wort)))
check('Darunter steht, was die drei Zahlen sind — und dass Eingeteilte gezählt werden, nicht ihre Ausbildung',
  /aus Verträgen, Betreuungszeiten und Abmeldungen/.test(await seite.locator('[data-kita="bedarf-erklaerung"]').innerText())
    && /nicht ihre Ausbildung/.test(await seite.locator('[data-kita="bedarf-erklaerung"]').innerText()))
schlecht = await unlesbar(seite, '[data-kita="bedarf"]')
check('Jeder Knopf und Verweis hebt sich vom Grund ab', schlecht.length === 0, schlecht.join(', '))
await bild(seite, '3-bedarf-woche')

console.log('\n=== 3b. Was dasteht, gehört zur Auswahl ===')
const bedarfsAdresse = url => url.pathname === '/api/kita/bedarf'
await tr.ctx.route(bedarfsAdresse, async route => {
  await new Promise(f => setTimeout(f, 2000))
  await route.continue().catch(() => {})
})
await seite.locator('[data-kita="bedarf-weiter"]').click()
await seite.waitForSelector('[data-kita="bedarf-laedt"]', { timeout: 1500 }).catch(() => {})
const beimLaden = { laedt: await anzahl('bedarf-laedt'), karten: await seite.locator('[data-tag]').count() }
check('Solange die nächste Woche lädt, stehen NICHT die Karten dieser Woche da — nur „Wird geladen"',
  beimLaden.laedt === 1 && beimLaden.karten === 0, JSON.stringify(beimLaden))
await geladen(seite, tagPlus(MO, 7))
check('GEGENPROBE: Ist sie geladen, stehen ihre Karten da', await anzahl('bedarf-laedt') === 0 && await seite.locator('[data-tag]').count() >= 1)
await tr.ctx.unroute(bedarfsAdresse)
// Zweimal schnell „weiter" — und die ERSTE Antwort kommt absichtlich zuletzt.
let ersteAnfrage = true
await tr.ctx.route(bedarfsAdresse, async route => {
  const verspaeten = ersteAnfrage
  ersteAnfrage = false
  if (verspaeten) await new Promise(f => setTimeout(f, 1500))
  await route.continue().catch(() => {})
})
await seite.locator('[data-kita="bedarf-weiter"]').click()
await seite.locator('[data-kita="bedarf-zurueck"]').click()
await geladen(seite, tagPlus(MO, 7))
await seite.waitForTimeout(2500)   // länger als die verspätete erste Antwort
check('Schnell eine Woche weiter und wieder zurück — die ERSTE Antwort kommt zuletzt: Es bleibt bei der zuletzt gewählten Woche',
  await bd.getAttribute('data-von') === tagPlus(MO, 7) && await anzahl('bedarf-laedt') === 0,
  `geladen ab ${await bd.getAttribute('data-von')}`)
await tr.ctx.unroute(bedarfsAdresse)
await tr.ctx.route(bedarfsAdresse, route => route.fulfill({
  status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'offline' }),
}))
await seite.locator('[data-kita="bedarf-zurueck"]').click()
await seite.waitForSelector('[data-kita="bedarf-fehler"]', { timeout: 10000 }).catch(() => {})
t = await bd.innerText()
check('Scheitert das Laden, stehen keine Karten da — sondern der Grund als Satz (nicht „offline") und ein zweiter Versuch',
  await anzahl('bedarf-fehler') === 1 && await seite.locator('[data-tag]').count() === 0
    && /Keine Verbindung — bitte gleich noch einmal versuchen\./.test(t) && !/offline/i.test(t) && await anzahl('bedarf-nochmal') === 1,
  t.replace(/\s+/g, ' ').slice(-80))
await tr.ctx.unroute(bedarfsAdresse)
await seite.locator('[data-kita="bedarf-nochmal"]').click()
await geladen(seite, MO)
check('„Noch einmal versuchen", jetzt mit Netz: Die gewählte Woche steht da — mit denselben Zahlen wie zuvor',
  await anzahl('bedarf-fehler') === 0 && await bd.getAttribute('data-von') === MO && await zeile(seite, MO, KRIPPE) === '3 | 2 | 2 · zeitweise')

// ══ 4. Das Telefon ═════════════════════════════════════════════════════════
console.log('\n=== 4. Am Telefon ===')
const tel = await sitzung('gf@kita-regenbogen.de', true)
await tel.seite.goto(`${BASIS}/company/kita`, { waitUntil: 'domcontentloaded' })
await tel.seite.waitForSelector('[data-kita-reiter="bedarf"]', { timeout: 30000 }).catch(() => {})
await reiter(tel.seite, 'bedarf', '[data-kita="bedarf-regel"]')
await zurWoche(tel.seite)
const karte = await tel.seite.locator(`[data-tag="${MO}"]`).evaluate(el => {
  const rahmen = el.getBoundingClientRect()
  const zellen = Array.from(el.querySelectorAll(`tbody tr[data-gruppe] td`)).map(td => td.getBoundingClientRect())
  return {
    ganzZuSehen: zellen.length > 0 && zellen.every(z => z.left >= rahmen.left - 1 && z.right <= rahmen.right + 1 && z.width > 0),
    kopf: Array.from(el.querySelectorAll('thead th')).map(th => th.innerText.trim()).join(' | '),
  }
})
check('Am Telefon passt die Tageskarte GANZ auf den Bildschirm: Gruppe, Kinder, Bedarf, Plan und der Zustand — nichts hängt aus dem Bild',
  karte.ganzZuSehen && await ueberbreit(tel.seite) === 0 && karte.kopf.startsWith('Gruppe | Kinder | Bedarf | Plan'),
  `${karte.kopf} · Seite +${await ueberbreit(tel.seite)}px`)
check('… mit denselben Zahlen: Krippe am Montag 3 | 2 | 2',
  await zeile(tel.seite, MO, KRIPPE) === '3 | 2 | 2 · zeitweise', await zeile(tel.seite, MO, KRIPPE))
schlecht = await unlesbar(tel.seite, '[data-kita="bedarf"]')
check('Auch am Telefon ist jeder Knopf lesbar', schlecht.length === 0, schlecht.join(', '))
await bild(tel.seite, '4-bedarf-telefon')
await tel.ctx.close()

// ══ 5. Die Standortleitung ═════════════════════════════════════════════════
console.log('\n=== 5. Die Standortleitung: sieht, stellt aber nicht ===')
const lt = await sitzung('leitung@kita-regenbogen.de')
await lt.seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
await lt.seite.waitForSelector('[data-kita-reiter="bedarf"]', { timeout: 30000 }).catch(() => {})
await reiter(lt.seite, 'bedarf', '[data-kita="bedarf"]')
check('Für IHR Haus ist keine Regel eingestellt: Sie liest, dass die Träger-Ebene sie stellt — einen Knopf zur Einstellung hat sie nicht, und kein anderes Haus zur Auswahl',
  await lt.seite.locator('[data-kita="bedarf-ohne-regel"]').count() === 1 && await lt.seite.locator('[data-kita="bedarf-einstellen"]').count() === 0
    && /stellt die Träger-Ebene/.test(await lt.seite.locator('[data-kita="bedarf-ohne-regel"]').innerText())
    && await lt.seite.locator('select[name="bedarf-haus"]').count() === 0
    && await lt.seite.locator('[data-kita="bedarf"]').getAttribute('data-haus') === A_ORT)
await reiter(lt.seite, 'einstellungen', '[data-kita="besetzung"]')
check('In den Einstellungen steht die Besetzung zum Lesen — ohne „Regel einstellen"',
  await lt.seite.locator('[data-kita="besetzung-nur-traeger"]').count() === 1 && await lt.seite.locator('[data-kita="besetzung-bearbeiten"]').count() === 0
    && await lt.seite.locator('[data-kita="besetzung"]').getAttribute('data-haus') === A_ORT)
await lt.ctx.close()

// ══ 6. Zurücknehmen ════════════════════════════════════════════════════════
console.log('\n=== 6. Die Regel zurücknehmen ===')
await reiter(seite, 'einstellungen', '[data-kita="besetzung-regel"]')
await seite.locator('[data-kita="besetzung-zuruecknehmen"]').click()
await seite.waitForSelector('[data-kita="besetzung-keine"]', { timeout: 15000 }).catch(() => {})
check('„Regel zurücknehmen": Für das Haus ist wieder keine Regel eingestellt — auf der Seite und in der Datenbank',
  await anzahl('besetzung-keine') === 1 && ((await prisma.kitaStandort.findUnique({ where: { locationId: H1 } }))?.besetzung ?? null) === null)
await reiter(seite, 'bedarf', '[data-kita="bedarf-ohne-regel"]')
check('… und der Personalbedarf zeigt wieder keinen Bedarf, sondern dass eine Regel fehlt',
  await anzahl('bedarf-ohne-regel') === 1 && await seite.locator('[data-tag]').count() === 0)
await tr.ctx.close()

check('In keinem Fenster dieser Prüfung ist das Programm der Seite mit einer Ausnahme abgebrochen',
  ausnahmen.length === 0, ausnahmen.slice(0, 3).join(' · '))

await browser.close()
await endzustand()
check('Am Ende ist die Edition aus und nichts von dieser Prüfung mehr da',
  (await prisma.customer.findUnique({ where: { id: A } })).kitaEdition === false
    && await prisma.kind.count({ where: { nachname: NAME } }) === 0
    && await prisma.location.count({ where: { id: H1 } }) === 0
    && await prisma.scheduleEntry.count({ where: { employeeId: { in: [E1, E2, E3] } } }) === 0
    && await prisma.kitaStandort.count({ where: { locationId: H1 } }) === 0)
await prisma.$disconnect()

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
process.exit(fail > 0 ? 1 : 0)
