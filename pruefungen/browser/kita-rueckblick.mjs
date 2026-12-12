// Nachweis (Browser) §324/§325: die Karte „Besetzung im Rückblick" unter den Nachweisen.
//
//     node pruefungen/browser/kita-rueckblick.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `ag-kita-rueckblick` NICHT ZEIGEN KANN
// Dass die Zahlen stimmen, ist dort bewiesen. Hier geht es darum, ob jemand
// die Karte LESEN kann: ob dasteht, an welchen Tagen es nicht gereicht hat
// und wann; ob „kein Urteil" als kein Urteil dasteht und nicht als „nein";
// ob das, was sich nicht mehr rechnen lässt, genannt wird; ob nach einem
// gescheiterten oder verspäteten Laden nicht der Monat von vorher unter dem
// neuen steht — und ob die Tabelle auf ein Telefon passt. Und (§325): ob bei
// jedem Monat dasteht, ob er gerechnet oder festgeschrieben ist; ob die Tage
// einer aufgelösten Gruppe unter ihrem Namen stehen bleiben; ob die Karte
// sagt, wenn ein festgeschriebener Monat mit einer anderen Regel gerechnet
// wurde — und wenn ein Tag feststeht, weil jemand ausgeschieden ist.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (zwei eigene Häuser, dieselben vorgerechneten Tage
// wie in der Systemprüfung — dort steht die Rechnung), nichts Gedeckeltes
// zählen, jede Fähigkeit mit Gegenprobe.
//
// DAS DATUM
// Angesehen wird der VERGANGENE Monat (er wird gerechnet) und die vier davor
// (sie sind festgeschrieben) — an jedem Tag, an dem die Prüfung läuft.
// Liegen sie in verschiedenen Jahren (im Januar bis April), wechselt die
// Prüfung das Jahr selbst (`zumMonat`); wo sie OHNE Jahreswechsel zwischen
// zwei Monaten springen muss, nimmt sie den Nachbarn im selben Jahr.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient, Prisma } from '@prisma/client'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const A_ORT = 'demo-standort-kita2'
const H1 = 'rueckblick-browser-haus', H2 = 'rueckblick-browser-haus-zwei'
const KRIPPE = 'rueckblick-browser-krippe', ELEMENTAR = 'rueckblick-browser-elementar', GX = 'rueckblick-browser-gruppe-zwei'
const WEG = 'rueckblick-browser-gruppe-gibt-es-nicht-mehr'
const HORT = 'rueckblick-browser-hort'   // wird in der Prüfung aufgelöst
const NAME_KRIPPE = 'Browsergruppe Krippe', NAME_ELEMENTAR = 'Browsergruppe Elementar'
const E1 = 'rueckblick-browser-kraft-eins', E2 = 'rueckblick-browser-kraft-zwei', E3 = 'rueckblick-browser-kraft-drei'
const E4 = 'rueckblick-browser-kraft-vier'   // scheidet aus — ihre Daten gehen durch den wirklichen Löschlauf
const KRAEFTE = [E1, E2, E3, E4]
const FRUEH = 'rueckblick-browser-frueh'
const NAME = 'Rückblickbrowserkind'
const VORNAMEN = ['Alwine', 'Balduin', 'Clothilde', 'Dietmar', 'Edeltraud', 'Ferdinand']
const REGEL = { stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 2 }, { bisUnterJahre: null, kinderJeFachkraft: 4 }], mindestens: 1 }
const STRENG = { stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 1 }, { bisUnterJahre: null, kinderJeFachkraft: 4 }], mindestens: 1 }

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
  await prisma.kitaTagesbelegung.deleteMany({ where: { locationId: { in: [H1, H2] } } })
  await prisma.kitaBesetzungstag.deleteMany({ where: { locationId: { in: [H1, H2] } } })
  // Nach dem Löschlauf tragen die Dienste eines Menschen eine Zufallskennung — deshalb auch über das Haus.
  await prisma.timeLog.deleteMany({ where: { OR: [{ employeeId: { in: KRAEFTE } }, { locationId: { in: [H1, H2] } }] } })
  await prisma.scheduleEntry.deleteMany({ where: { OR: [{ employeeId: { in: KRAEFTE } }, { locationId: { in: [H1, H2] } }] } })
  await prisma.loeschvorgang.deleteMany({ where: { employeeId: { in: KRAEFTE } } })
  await prisma.employeePayrollProfile.deleteMany({ where: { employeeId: { in: KRAEFTE } } })
  await prisma.shift.deleteMany({ where: { id: FRUEH } })
  await prisma.kitaStandort.deleteMany({ where: { locationId: { in: [H1, H2] } } })
  // Am Haus der Standortleitung nur die Besetzungsregel — was es sonst eingestellt hat, bleibt.
  await prisma.kitaStandort.updateMany({ where: { locationId: A_ORT }, data: { besetzung: Prisma.DbNull } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: [KRIPPE, ELEMENTAR, HORT, GX] } } })
  await prisma.employee.deleteMany({ where: { id: { in: KRAEFTE } } })
  await prisma.location.deleteMany({ where: { id: { in: [H1, H2] } } })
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

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const monatVor = m => tagPlus(`${m}-01`, -1).slice(0, 7)
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
const monatsname = m => `${MONATE[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`
/** „Di 03.11." — eigene Rechnung, nicht die der Seite. */
const tk = iso => `${['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][new Date(`${iso}T00:00:00Z`).getUTCDay()]} ${iso.slice(8, 10)}.${iso.slice(5, 7)}.`
const JETZT = heute.slice(0, 7)
const M = monatVor(JETZT)          // hier steht alles, was schiefgehen kann
const M2 = monatVor(M)             // ein sauberer Monat: zwei Tage, beide eingehalten
const M3 = monatVor(M2)            // ein Monat, in dem niemand bestätigt war
const M4 = monatVor(M3)            // vierzehn Tage, an denen niemand in der Gruppe eingestempelt war
const M5 = monatVor(M4)            // ein Tag im Hort — die Gruppe wird später aufgelöst
const JM = M.slice(0, 4), JV = String(Number(JM) - 1)
// Der Nachbar von M im SELBEN Jahr: der saubere Monat davor — nur wenn M ein Januar ist, der laufende Februar (leer).
const NACHBAR = M.endsWith('-01') ? `${JM}-02` : M2
const NACHBAR_LEER = NACHBAR !== M2
const [T1, T2, T3, T4, T5, T6, T7, T9, TW, TZ] = ['03', '04', '05', '10', '11', '12', '17', '19', '13', '14'].map(t => `${M}-${t}`)
const gestern = tagPlus(heute, -1)

// ── Die Häuser: dieselben Tage wie in `ag-kita-rueckblick.mjs` (dort steht die Rechnung) ──
//
// Regel: unter 3 Jahren zwei Kinder je Fachkraft, darüber vier, mindestens eine.
//   Krippe     T1 eingehalten · T2 es fehlt eine (08:00–15:00) · T3 eingehalten (ein Kind ohne Gehzeit, eine Kraft ohne Ausstempeln)
//              T4 niemand eingestempelt · T6 KEIN Urteil (für kein Kind eine Gehzeit) · T7 niemand eingestempelt
//              T9 eingehalten — von einer Kraft, die später ausscheidet
//              → 7 Tage: 3 eingehalten, 3 nicht, 1 offen
//   Elementar  T1 von 12:00 bis 16:00 niemand da · T5 eingehalten
//              → 2 Tage: 1 eingehalten, 1 nicht
for (const [id, name] of [[H1, 'Browserhaus Rückblick'], [H2, 'Browserhaus Rückblick Zwei']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 9', city: 'Berlin', state: 'BE', adminId: 'rueckblick-browser' },
  })
}
const gruppe = (id, locationId, name, sortOrder) => prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder } })
await gruppe(KRIPPE, H1, NAME_KRIPPE, 1); await gruppe(ELEMENTAR, H1, NAME_ELEMENTAR, 2); await gruppe(HORT, H1, 'Browsergruppe Hort', 3)
await gruppe(GX, H2, 'Browsergruppe Haus Zwei', 1)
for (const [id, name, stamm] of [[E1, 'Rückblickbrowser Kraft Eins', KRIPPE], [E2, 'Rückblickbrowser Kraft Zwei', NAME_ELEMENTAR], [E3, 'Rückblickbrowser Kraft Drei', null], [E4, 'Rückblickbrowser Kraft Vier', KRIPPE]]) {
  await prisma.employee.create({
    data: { id, name, email: `${id}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A, gruppe: stamm },
  })
}
await prisma.shift.create({ data: { id: FRUEH, locationId: H1, name: 'Rückblick Früh', type: 'frueh', startTime: '07:00', endTime: '13:00', color: '#0f766e', bgColor: '#ccfbf1', minStaff: 0 } })

const jahreZurueck = (tag, jahre) => `${Number(tag.slice(0, 4)) - jahre}${tag.slice(4)}`
const AB = tagPlus(`${M}-01`, -300)
const kind = async (vorname, locationId, unitId, alter, ab = AB) => {
  const k = await prisma.kind.create({
    data: {
      customerId: A, locationId, vorname, nachname: NAME, betreuungVon: ab,
      geburtsdatum: alter === null ? null : jahreZurueck(tagPlus(`${M}-01`, 200), alter + 1),
    },
  })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: ab } })
  return k
}
// Das erste Kind ist schon seit dem Vorjahr da — so steht das Vorjahr in der Auswahl der Jahre.
const k1 = await kind('Alwine', H1, KRIPPE, 2, `${JV}-06-01`), k2 = await kind('Balduin', H1, KRIPPE, 2), k3 = await kind('Clothilde', H1, KRIPPE, 2)
const k4 = await kind('Dietmar', H1, ELEMENTAR, 4), k5 = await kind('Edeltraud', H1, ELEMENTAR, null)
const z1 = await kind('Ferdinand', H2, GX, 4)
const war = (k, unitId, datum, kommen, gehen, locationId = H1) => prisma.kindAufenthalt.create({
  data: {
    kindId: k.id, customerId: A, locationId, unitId, datum, kommen, gehen,
    kommenQuelle: 'fachkraft', kommenVon: 'rueckblick-browser', bestaetigtVon: 'rueckblick-browser', bestaetigtAm: new Date(),
  },
})
const stempel = (employeeId, date, clockIn, clockOut) => prisma.timeLog.create({ data: { employeeId, date, clockIn, clockOut, locationId: H1 } })
const dienst = (employeeId, date, mehr = {}) => prisma.scheduleEntry.create({ data: { employeeId, shiftId: FRUEH, date, locationId: H1, status: 'planned', ...mehr } })

// T1
await war(k1, KRIPPE, T1, '08:00', '15:00'); await war(k2, KRIPPE, T1, '08:30', '12:00')
await war(k3, KRIPPE, T1, '09:00', '11:00'); await war(k3, KRIPPE, T1, '13:00', '14:00')
await stempel(E1, T1, '07:30', '15:30'); await stempel(E2, T1, '09:00', '11:30'); await dienst(E2, T1, { gruppe: KRIPPE })
await war(k4, ELEMENTAR, T1, '08:00', '16:00'); await war(k5, ELEMENTAR, T1, '09:00', '12:00')
await stempel(E3, T1, '08:00', '12:00'); await dienst(E3, T1, { gruppe: NAME_ELEMENTAR })
// T2 — E3 hat an dem Tag weder Dienst noch Stammgruppe: Ihre Buchung lässt sich keiner Gruppe zuordnen.
for (const k of [k1, k2, k3]) await war(k, KRIPPE, T2, '08:00', '15:00')
await stempel(E1, T2, '08:00', '15:00'); await stempel(E3, T2, '08:00', '15:00')
// T3
await war(k1, KRIPPE, T3, '08:00', '12:00'); await war(k2, KRIPPE, T3, '10:00', null)
await stempel(E1, T3, '07:00', null); await dienst(E1, T3)
// T4
await war(k1, KRIPPE, T4, '08:00', '12:00'); await stempel(E1, T4, '08:00', null)
// T5
await war(k4, ELEMENTAR, T5, '08:00', '12:00'); await stempel(E2, T5, '07:45', '12:15')
// T6
await war(k1, KRIPPE, T6, '09:00', null); await war(k2, KRIPPE, T6, '09:30', null); await stempel(E1, T6, '08:00', '14:00')
// T7
await war(k1, KRIPPE, T7, '08:00', '12:00'); await stempel(E1, T7, '13:30', null); await dienst(E1, T7)
// T9 — die Kraft, die später ausscheidet
await war(k1, KRIPPE, T9, '08:00', '12:00'); await stempel(E4, T9, '07:30', '12:30')
// Fünf Monate zurück: ein Tag im Hort, eingehalten (E1 ist an dem Tag für den Hort eingeteilt). Die Gruppe wird später aufgelöst.
await war(k4, HORT, `${M5}-05`, '13:00', '15:00'); await stempel(E1, `${M5}-05`, '12:30', '15:30'); await dienst(E1, `${M5}-05`, { gruppe: HORT })
// Was sich nicht mehr rechnen lässt: ein Tag in einer Gruppe, die es nicht mehr gibt — und einer, von dem nur die Zahl blieb.
await war(k4, WEG, TW, '08:00', '12:00')
await prisma.kitaTagesbelegung.create({ data: { customerId: A, locationId: H1, unitId: KRIPPE, datum: TZ, kinder: 5, minuten: 1500 } })
// Der saubere Monat davor: zwei Tage in der Krippe, an beiden reicht es.
await war(k1, KRIPPE, `${M2}-06`, '08:00', '12:00'); await stempel(E1, `${M2}-06`, '07:30', '12:30')
await war(k1, KRIPPE, `${M2}-07`, '08:00', '13:00'); await war(k2, KRIPPE, `${M2}-07`, '08:30', '12:30'); await stempel(E1, `${M2}-07`, '07:45', '13:15')
// Vier Monate zurück: vierzehn Tage, an denen ein Kind da war und im Haus gestempelt wurde — aber von
// niemandem, der zur Gruppe gehört. Vierzehn Zeilen „nicht eingehalten": mehr, als die Liste zuerst zeigt.
const VIELE = Array.from({ length: 14 }, (_, i) => `${M4}-${String(i + 1).padStart(2, '0')}`)
for (const tag of VIELE) { await war(k1, KRIPPE, tag, '08:00', '12:00'); await stempel(E3, tag, '08:00', '12:00') }
// Haus Zwei: ein Kind an zwei Tagen, im ganzen Monat keine Zeitbuchung.
await war(z1, GX, T1, '08:00', '12:00', H2); await war(z1, GX, T5, '08:00', '12:00', H2)
console.log(`Ausgangszustand: Edition an, zwei eigene Häuser — gerechnet wird ${monatsname(M)}; festgeschrieben sind ${monatsname(M2)}, ${monatsname(M3)}, ${monatsname(M4)} und ${monatsname(M5)}\n`)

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
/** Warten, bis die Seite dieses Haus in diesem Jahr GELADEN hat — nicht nur ausgewählt. */
const geladen = (seite, haus, jahr) =>
  seite.waitForSelector(`[data-kita="nachweise"][data-haus="${haus}"][data-jahr="${jahr}"]`, { timeout: 20000 }).catch(() => {})
/** Warten, bis die Karte diesen Monat GELADEN hat. */
const monatGeladen = (seite, monat) =>
  seite.waitForSelector(`[data-kita="besetzungsnachweis"][data-rueckblick-monat="${monat}"]`, { timeout: 20000 }).catch(() => {})
/** Zum Monat: erst das Jahr (wenn es ein anderes ist), dann der Monat. */
const zumMonat = async (seite, monat, haus = H1) => {
  const jahr = monat.slice(0, 4)
  const jahrFeld = seite.locator('select[name="nachweis-jahr"]')
  if (await jahrFeld.inputValue() !== jahr) { await jahrFeld.selectOption(jahr); await geladen(seite, haus, jahr) }
  await seite.locator('select[name="rueckblick-monat"]').selectOption(monat)
  await monatGeladen(seite, monat)
}
/*
 * Der Text einer Stelle — und ein leerer, wenn es sie nicht gibt: Eine
 * Prüfung soll durchfallen, nicht umfallen (siehe `kita-bedarf.mjs`).
 */
const textVon = async ort => (await ort.count()) ? (await ort.first().innerText()).replace(/\s+/g, ' ').trim() : ''
/** Die Zahlen einer Gruppenzeile: Tage | eingehalten | nicht | offen (· wenn es die Spalte nicht gibt). */
const zeile = async (seite, unitId) => {
  const tr = seite.locator(`[data-kita="rueckblick-tabelle"] tr[data-gruppe="${unitId}"]`)
  if (!(await tr.count())) return '(keine Zeile)'
  return tr.first().evaluate(el => ['tage', 'eingehalten', 'nicht', 'offen'].map(f => el.querySelector(`[data-feld="${f}"]`)?.innerText.trim() ?? '·').join(' | '))
}
const eintraege = seite => seite.locator('[data-kita="rueckblick-luecken"] li').evaluateAll(l => l.map(li => li.innerText.replace(/\s+/g, ' ').trim()))
/*
 * Das Bild EINER Karte. Für die Dauer der Aufnahme ist alles weg, was über
 * der Seite schwebt oder am Rand klebt (Kopfleiste, Dock, Hilfe): Beim ersten
 * Lauf lag auf dem Bild der Karte quer die Kopfleiste und unten das Dock —
 * beides gehört zum Fenster, nicht zur Karte, und verdeckte zwei Zeilen.
 */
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
let t, schlecht

// ══ 1. Ohne Regel ══════════════════════════════════════════════════════════
console.log('=== 1. Die Karte unter den Nachweisen — noch ohne Besetzungsregel ===')
const tr = await sitzung('gf@kita-regenbogen.de')
const seite = tr.seite
await seite.goto(`${BASIS}/company/kita`, { waitUntil: 'domcontentloaded' })
await seite.waitForSelector('[data-kita-reiter="nachweise"]', { timeout: 30000 }).catch(() => {})
await seite.locator('[data-kita-reiter="nachweise"]').click()
await seite.waitForSelector('[data-kita="nachweise"]', { timeout: 30000 }).catch(() => {})
await seite.locator('select[name="nachweis-haus"]').selectOption(H1)
await geladen(seite, H1, heute.slice(0, 4))
const karte = seite.locator('[data-kita="besetzungsnachweis"]')
const anzahl = was => karte.locator(`[data-kita="${was}"]`).count()
await monatGeladen(seite, JETZT)
// §398 Seitdem steht hinter ihr die Karte zum Verbandbuch. Diese Zeile nannte die Reihenfolge wörtlich und wurde
// in der Kette zu §398 rot — zu Recht: Sie hält fest, was unter den Nachweisen steht, und das hatte sich geändert.
check('Unter den Nachweisen steht die Karte „Besetzung im Rückblick" — nach der Belegung, vor dem Verbandbuch und der Jahresmeldung',
  await karte.count() === 1 && /^Besetzung im Rückblick/.test(await textVon(karte.locator('h2')))
    && await seite.locator('[data-kita="nachweise"] > [data-kita]').evaluateAll(l => l.map(e => e.getAttribute('data-kita')).join(' ')) === 'belegung besetzungsnachweis nachweis-verbandbuch jahresmeldung',
  await seite.locator('[data-kita="nachweise"] > [data-kita]').evaluateAll(l => l.map(e => e.getAttribute('data-kita')).join(' ')))
const monatFeld = karte.locator('select[name="rueckblick-monat"]')
const optionen = await monatFeld.locator('option').evaluateAll(l => l.map(o => o.innerText.trim()))
check('Zur Auswahl stehen die Monate des Jahres, die schon begonnen haben — der laufende zuerst, kein künftiger',
  optionen.length === Number(heute.slice(5, 7)) && optionen[0] === monatsname(JETZT) && optionen[optionen.length - 1] === `Januar ${heute.slice(0, 4)}`
    && await monatFeld.inputValue() === JETZT, `${optionen.length} Monate, zuerst „${optionen[0]}"`)
t = await textVon(karte)
check('Ohne Regel steht KEIN Urteil da — sondern, dass die Besetzungsregel fehlt und wo sie eingestellt wird',
  await anzahl('rueckblick-ohne-regel') === 1 && await anzahl('rueckblick-tabelle') === 0
    && /Dafür braucht es die Besetzungsregel des Hauses/.test(t) && /Träger-Ebene/.test(t), t.slice(-150))
await bild(seite, '1-rueckblick-ohne-regel')
for (const haus of [H1, H2]) await sende(traeger, '/api/kita/besetzung', 'PUT', { locationId: haus, regel: REGEL })

// ══ 2. Der Monat ═══════════════════════════════════════════════════════════
console.log(`\n=== 2. ${monatsname(M)}: was war, was fehlte — und was sich nicht sagen lässt ===`)
await seite.reload({ waitUntil: 'domcontentloaded' })
await seite.waitForSelector('[data-kita-reiter="nachweise"]', { timeout: 30000 }).catch(() => {})
await seite.locator('[data-kita-reiter="nachweise"]').click()
await seite.waitForSelector('[data-kita="nachweise"]', { timeout: 30000 }).catch(() => {})
await seite.locator('select[name="nachweis-haus"]').selectOption(H1)
await geladen(seite, H1, heute.slice(0, 4))
await monatGeladen(seite, JETZT)
t = await textVon(karte)
check(heute.slice(8) === '01'
  ? 'Der laufende Monat hat am Ersten noch keinen abgeschlossenen Tag — das steht da'
  : 'Der laufende Monat (bis gestern): kein Kind bestätigt — das steht da, und keine leere Tabelle',
  await anzahl('rueckblick-leer') === 1 && await anzahl('rueckblick-tabelle') === 0
    && (heute.slice(8) === '01' ? /noch kein Tag abgeschlossen/ : /an keinem Tag ein Kind als anwesend bestätigt/).test(t), t.slice(-120))

await zumMonat(seite, M)
check(`${monatsname(M)} gewählt: Die Tabelle hat je Gruppe eine Zeile — Krippe 7 | 3 | 3 | 1, Elementar 2 | 1 | 1 | 0`,
  await zeile(seite, KRIPPE) === '7 | 3 | 3 | 1' && await zeile(seite, ELEMENTAR) === '2 | 1 | 1 | 0'
    && await karte.locator('[data-kita="rueckblick-tabelle"] tbody tr').count() === 2,
  `Krippe „${await zeile(seite, KRIPPE)}" · Elementar „${await zeile(seite, ELEMENTAR)}"`)
check('Die Spalten heißen: Gruppe | Tage | eingehalten | nicht | offen',
  (await karte.locator('[data-kita="rueckblick-tabelle"] thead th').evaluateAll(l => l.map(th => th.innerText.trim()).join(' | '))) === 'Gruppe | Tage | eingehalten | nicht | offen')
const liste = await eintraege(seite)
const SOLL = [
  `${tk(T1)} ${NAME_ELEMENTAR} — 12:00–16:00: 1 gebraucht, niemand da`,
  `${tk(T2)} ${NAME_KRIPPE} — 08:00–15:00: 2 gebraucht, 1 da`,
  `${tk(T4)} ${NAME_KRIPPE} — 1 gebraucht, niemand eingestempelt`,
  `${tk(T7)} ${NAME_KRIPPE} — 1 gebraucht, niemand eingestempelt`,
]
check('Darunter steht jeder Tag, an dem es nicht gereicht hat — mit Wochentag, Gruppe und der Uhrzeit, zu der jemand fehlte',
  JSON.stringify(liste) === JSON.stringify(SOLL), liste.join('  ·  '))
check('GEGENPROBE: Der Tag OHNE Urteil und die eingehaltenen stehen NICHT unter „Nicht eingehalten" — und bei vier Zeilen gibt es nichts aufzuklappen',
  liste.length === 4 && ![T3, T5, T6].some(tag => liste.some(z => z.startsWith(tk(tag)))) && await anzahl('rueckblick-alle') === 0)
t = await textVon(karte.locator('[data-kita="rueckblick-hinweise"]'))
check('Was die Zahlen heißen, steht darunter: „eingehalten" heißt, dass zu keiner Zeit weniger Fachkräfte eingestempelt waren, als gebraucht wurden',
  /Eingehalten: zu keiner Zeit weniger Fachkräfte eingestempelt/.test(t))
t = await textVon(karte.locator('[data-kita="rueckblick-gerechnet"]'))
check('Der vergangene Monat ist GERECHNET, und das steht da: mit der Regel von heute — festgeschrieben wird er, sobald der Monat danach zu Ende ist. Kein Tag steht schon fest',
  /^Gerechnet mit der Regel von heute\. Festgeschrieben wird ein Monat, sobald der Monat danach zu Ende ist/.test(t)
    && !/steht schon fest|stehen schon fest/.test(t) && await anzahl('rueckblick-fest') === 0, t)
check('„Offen" ist erklärt: kein Urteil möglich — einmal ist für kein Kind der Gruppe eine Gehzeit eingetragen',
  /Offen: kein Urteil möglich\./.test(await textVon(karte.locator('[data-kita="rueckblick-offen"]')))
    && /Einmal ist für kein Kind der Gruppe eine Gehzeit eingetragen/.test(await textVon(karte.locator('[data-kita="rueckblick-offen"]')))
    && !/im ganzen Haus keine Zeitbuchung/.test(await textVon(karte.locator('[data-kita="rueckblick-offen"]'))),
  await textVon(karte.locator('[data-kita="rueckblick-offen"]')))
check('Die Annahmen stehen als Zahl da: 3 Aufenthalte ohne Gehzeit, 3 Zeitbuchungen ohne Ausstempeln, eine ohne Gruppe',
  /^3 Aufenthalte haben keine Gehzeit/.test(await textVon(karte.locator('[data-kita="rueckblick-ohne-gehzeit"]')))
    && /^3 Zeitbuchungen haben kein Ausstempeln — gezählt bis zum geplanten Dienstende; ohne Dienst im Plan gar nicht\./.test(await textVon(karte.locator('[data-kita="rueckblick-ohne-ausstempeln"]')))
    && /^Eine Zeitbuchung ließ sich keiner Gruppe zuordnen/.test(await textVon(karte.locator('[data-kita="rueckblick-ohne-zuordnung"]'))),
  [await textVon(karte.locator('[data-kita="rueckblick-ohne-gehzeit"]')), await textVon(karte.locator('[data-kita="rueckblick-ohne-zuordnung"]'))].join(' · ').slice(0, 170))
check('Was sich nicht mehr rechnen lässt, ist GENANNT: ein Tag einer Gruppe, die es nicht mehr gibt — und einer, von dem nur die Zahl blieb',
  /^Ein Tag gehört zu einer Gruppe, die es in diesem Haus nicht mehr gibt/.test(await textVon(karte.locator('[data-kita="rueckblick-ohne-gruppe"]')))
    && /^Von einem Tag ist nach Ablauf der Aufbewahrungsfrist nur die Zahl der Kinder geblieben/.test(await textVon(karte.locator('[data-kita="rueckblick-nur-zahlen"]'))))
t = await textVon(karte)
check('Auf der Karte steht KEIN Kind und KEINE Fachkraft — kein Name, keine Kennung',
  ![NAME, ...VORNAMEN, 'Kraft Eins', 'Kraft Zwei', 'Kraft Drei', E1, E2, E3, k1.id].some(wort => t.includes(wort))
    && /Hier steht kein Kind und keine Fachkraft/.test(t))
schlecht = await unlesbar(seite, '[data-kita="besetzungsnachweis"]')
check('Jeder Knopf und Verweis der Karte ist lesbar', schlecht.length === 0, schlecht.join(', '))
await bild(seite, '2-rueckblick-monat')
await bildVon(karte, '2-rueckblick-monat-karte')

console.log(`\n=== 2b. ${monatsname(M2)}: ein Monat, in dem alles gereicht hat ===`)
await zumMonat(seite, M2)
check('Zwei Tage, beide eingehalten: 2 | 2 | 0 — ohne die Spalte „offen", ohne die Liste „Nicht eingehalten" und ohne die Hinweise, die es dort nicht braucht',
  await zeile(seite, KRIPPE) === '2 | 2 | 0 | ·' && await anzahl('rueckblick-luecken') === 0 && await anzahl('rueckblick-offen') === 0
    && await anzahl('rueckblick-ohne-gehzeit') === 0 && await anzahl('rueckblick-ohne-ausstempeln') === 0
    && await anzahl('rueckblick-ohne-zuordnung') === 0 && await anzahl('rueckblick-ohne-gruppe') === 0 && await anzahl('rueckblick-nur-zahlen') === 0
    && await karte.locator('[data-kita="rueckblick-tabelle"] tbody tr').count() === 1,
  `Krippe „${await zeile(seite, KRIPPE)}", Zeilen: ${await karte.locator('[data-kita="rueckblick-tabelle"] tbody tr').count()}`)
t = await textVon(karte.locator('[data-kita="rueckblick-fest"]'))
check('Dieser Monat liegt zwei Monate zurück: Er ist FESTGESCHRIEBEN, und das steht da — seine Zahlen ändern sich nicht mehr. Von einer anderen Regel steht nichts da',
  /^Dieser Monat ist festgeschrieben: Seine Zahlen ändern sich nicht mehr/.test(t) && !/heute gilt eine andere/.test(t)
    && await anzahl('rueckblick-gerechnet') === 0, t)
await bildVon(karte, '2b-rueckblick-sauber-karte')
// Die Regel wird strenger — der festgeschriebene Monat bleibt, wie er ist, und sagt, womit er gerechnet wurde.
await sende(traeger, '/api/kita/besetzung', 'PUT', { locationId: H1, regel: STRENG })
await zumMonat(seite, M3); await zumMonat(seite, M2)
t = await textVon(karte.locator('[data-kita="rueckblick-fest"]'))
check('Stellt die Träger-Ebene danach eine strengere Regel, bleiben die Zahlen des festgeschriebenen Monats stehen (2 | 2 | 0) — und die Karte sagt, dass mit der Regel von damals gerechnet ist und heute eine andere gilt',
  await zeile(seite, KRIPPE) === '2 | 2 | 0 | ·' && /Gerechnet ist mit der Besetzungsregel, die beim Festschreiben galt; heute gilt eine andere\./.test(t),
  `Krippe „${await zeile(seite, KRIPPE)}" · ${t.slice(-110)}`)
await bildVon(karte, '2b-rueckblick-andere-regel-karte')
await sende(traeger, '/api/kita/besetzung', 'PUT', { locationId: H1, regel: REGEL })
await zumMonat(seite, M3); await zumMonat(seite, M2)
check('GEGENPROBE: Gilt wieder die Regel von damals, steht der Satz nicht mehr da',
  !/heute gilt eine andere/.test(await textVon(karte.locator('[data-kita="rueckblick-fest"]'))) && await anzahl('rueckblick-fest') === 1)
// Die Regel wird ganz zurückgenommen — gerechnet wird dann nichts mehr, aber was feststeht, bleibt stehen.
await sende(traeger, '/api/kita/besetzung', 'PUT', { locationId: H1, regel: null })
await zumMonat(seite, M3); await zumMonat(seite, M2)
check('Nimmt die Träger-Ebene die Regel zurück, bleibt der festgeschriebene Monat stehen (2 | 2 | 0) — und darüber steht, dass keine Regel eingestellt ist und gezeigt wird, was feststeht',
  await zeile(seite, KRIPPE) === '2 | 2 | 0 | ·' && await anzahl('rueckblick-regel-fehlt') === 1 && await anzahl('rueckblick-ohne-regel') === 0
    && /keine Besetzungsregel eingestellt\. Gezeigt wird, was festgeschrieben ist/.test(await textVon(karte.locator('[data-kita="rueckblick-regel-fehlt"]'))),
  `Krippe „${await zeile(seite, KRIPPE)}" · ${await textVon(karte.locator('[data-kita="rueckblick-regel-fehlt"]'))}`)
await bildVon(karte, '2b-rueckblick-ohne-regel-fest-karte')
await zumMonat(seite, M)
check('GEGENPROBE: Der vergangene Monat würde gerechnet — ohne Regel steht dort nur der Weg zur Einstellung, keine Tabelle',
  await anzahl('rueckblick-ohne-regel') === 1 && await anzahl('rueckblick-tabelle') === 0 && await anzahl('rueckblick-regel-fehlt') === 0)
await sende(traeger, '/api/kita/besetzung', 'PUT', { locationId: H1, regel: REGEL })
await zumMonat(seite, M3); await zumMonat(seite, M2)
check('Mit der Regel steht wieder da, dass der Monat festgeschrieben ist — ohne den Hinweis auf die fehlende Regel',
  await anzahl('rueckblick-regel-fehlt') === 0 && await anzahl('rueckblick-fest') === 1 && await zeile(seite, KRIPPE) === '2 | 2 | 0 | ·')
await zumMonat(seite, M3)
check(`${monatsname(M3)}: an keinem Tag ein Kind bestätigt — ein Satz, keine Tabelle mit Nullen`,
  await anzahl('rueckblick-leer') === 1 && await anzahl('rueckblick-tabelle') === 0
    && /an keinem Tag ein Kind als anwesend bestätigt/.test(await textVon(karte)))

console.log(`\n=== 2c. ${monatsname(M4)}: vierzehn Tage nicht eingehalten — die Liste zeigt sie ALLE ===`)
await zumMonat(seite, M4)
let viele = await eintraege(seite)
const knopf = karte.locator('[data-kita="rueckblick-alle"]')
check('Die Tabelle zählt alle vierzehn (14 | 0 | 14); die Liste zeigt zuerst zwölf — und sagt, dass es vierzehn sind',
  await zeile(seite, KRIPPE) === '14 | 0 | 14 | ·' && viele.length === 12 && await knopf.count() === 1
    && (await textVon(knopf)) === 'Alle 14 Tage zeigen',
  `Zeile „${await zeile(seite, KRIPPE)}", ${viele.length} Zeilen, Knopf: „${await textVon(knopf)}"`)
schlecht = await unlesbar(seite, '[data-kita="besetzungsnachweis"]')
check('Der Knopf ist lesbar', schlecht.length === 0, schlecht.join(', '))
await bildVon(karte, '2c-rueckblick-viele-karte')
if (await knopf.count()) await knopf.click()
viele = await eintraege(seite)
check('„Alle 14 Tage zeigen": Jetzt stehen alle vierzehn da, vom ersten bis zum letzten — und der Knopf ist weg',
  viele.length === 14 && viele[0].startsWith(tk(VIELE[0])) && viele[13].startsWith(tk(VIELE[13])) && await knopf.count() === 0
    && new Set(viele).size === 14, `${viele.length} Zeilen, letzte: ${viele[viele.length - 1]?.slice(0, 40)}`)
check('Darunter steht, warum: 14 Zeitbuchungen ließen sich keiner Gruppe zuordnen',
  /^14 Zeitbuchungen ließen sich keiner Gruppe zuordnen/.test(await textVon(karte.locator('[data-kita="rueckblick-ohne-zuordnung"]'))))
await zumMonat(seite, M3); await zumMonat(seite, M4)
check('GEGENPROBE: Nach einem Monatswechsel ist die Liste wieder zugeklappt — aufgeklappt war sie für den Blick von eben',
  (await eintraege(seite)).length === 12 && await knopf.count() === 1)

console.log('\n=== 2d. Das Jahr wechselt ===')
await zumMonat(seite, M)
await seite.locator('select[name="nachweis-jahr"]').selectOption(JV)
await geladen(seite, H1, JV)
await monatGeladen(seite, `${JV}-12`)
const monateImVorjahr = await monatFeld.locator('option').evaluateAll(l => l.map(o => o.value))
check(`Das Jahr auf ${JV} gestellt: Die Karte zeigt einen Monat DIESES Jahres (den jüngsten, Dezember) — nicht weiter den ${monatsname(M)} unter der Jahreszahl ${JV}`,
  await monatFeld.inputValue() === `${JV}-12` && await karte.getAttribute('data-rueckblick-monat') === `${JV}-12`
    && monateImVorjahr.length === 12 && monateImVorjahr.every(m => m.startsWith(JV))
    && await anzahl('rueckblick-leer') === 1 && await anzahl('rueckblick-tabelle') === 0,
  `Feld: ${await monatFeld.inputValue()}, geladen: ${await karte.getAttribute('data-rueckblick-monat')}, ${monateImVorjahr.length} Monate`)

console.log(`\n=== 2e. ${monatsname(M5)}: eine Gruppe wird aufgelöst — was von ihr feststeht, bleibt ===`)
await zumMonat(seite, M5)
const hortZeile = () => karte.locator(`[data-kita="rueckblick-tabelle"] tr[data-gruppe="${HORT}"] td`).first()
check('Ausgangslage: Der Hort steht mit einem eingehaltenen Tag da (1 | 1 | 0), unter seinem Namen',
  await zeile(seite, HORT) === '1 | 1 | 0 | ·' && await textVon(hortZeile()) === 'Browsergruppe Hort', `„${await textVon(hortZeile())}" ${await zeile(seite, HORT)}`)
await prisma.planningUnit.delete({ where: { id: HORT } })
await zumMonat(seite, M4); await zumMonat(seite, M5)
check('Die Gruppe wird aufgelöst: Ihr festgeschriebener Tag steht weiter da, mit denselben Zahlen — unter ihrem Namen von damals, mit dem Zusatz „aufgelöst"',
  await zeile(seite, HORT) === '1 | 1 | 0 | ·' && await textVon(hortZeile()) === 'Browsergruppe Hort (aufgelöst)'
    && await anzahl('rueckblick-ohne-gruppe') === 0, `„${await textVon(hortZeile())}" ${await zeile(seite, HORT)}`)
await bildVon(karte, '2e-rueckblick-aufgeloest-karte')

// ══ 3. Was dasteht, gehört zur Auswahl ═════════════════════════════════════
console.log('\n=== 3. Was dasteht, gehört zum gewählten Monat ===')
const adresse = url => url.pathname === '/api/kita/besetzungsnachweis'
/** Steht der Nachbarmonat da — so, wie er aussehen muss? */
const nachbarSteht = async () => NACHBAR_LEER
  ? await anzahl('rueckblick-leer') === 1 && await anzahl('rueckblick-tabelle') === 0
  : await zeile(seite, KRIPPE) === '2 | 2 | 0 | ·'
await zumMonat(seite, NACHBAR)
check(`Ausgangslage: ${monatsname(NACHBAR)} ist geladen — der Nachbar von ${monatsname(M)} im selben Jahr`, await nachbarSteht())
// (1) Die Antwort kommt absichtlich spät.
await tr.ctx.route(adresse, async route => {
  await new Promise(f => setTimeout(f, 2000))
  await route.continue().catch(() => {})
})
await monatFeld.selectOption(M)
await seite.waitForSelector('[data-kita="rueckblick-laedt"]', { timeout: 1500 }).catch(() => {})
const beimLaden = { laedt: await anzahl('rueckblick-laedt'), leer: await anzahl('rueckblick-leer'), tabelle: await anzahl('rueckblick-tabelle') }
check('Solange der neue Monat lädt, steht der alte NICHT unter dem neuen — weder seine Tabelle noch sein Satz, nur „Wird gerechnet"',
  beimLaden.laedt === 1 && beimLaden.leer === 0 && beimLaden.tabelle === 0 && await monatFeld.inputValue() === M, JSON.stringify(beimLaden))
await monatGeladen(seite, M)
check('GEGENPROBE: Ist er geladen, steht seine Tabelle da', await anzahl('rueckblick-laedt') === 0 && await zeile(seite, KRIPPE) === '7 | 3 | 3 | 1')
await tr.ctx.unroute(adresse)

// (2) Zwei Monate schnell nacheinander — und die ERSTE Antwort kommt zuletzt.
let erste = true
await tr.ctx.route(adresse, async route => {
  const verspaeten = erste
  erste = false
  if (verspaeten) await new Promise(f => setTimeout(f, 1500))
  await route.continue().catch(() => {})
})
await monatFeld.selectOption(NACHBAR)
await monatFeld.selectOption(M)
await monatGeladen(seite, M)
await seite.waitForTimeout(2500)   // länger als die verspätete erste Antwort
check('Schnell zwei Monate nacheinander gewählt, die erste Antwort kommt zuletzt: Es bleibt beim ZULETZT gewählten Monat',
  await karte.getAttribute('data-rueckblick-monat') === M && await monatFeld.inputValue() === M && await zeile(seite, KRIPPE) === '7 | 3 | 3 | 1'
    && await anzahl('rueckblick-laedt') === 0 && await anzahl('rueckblick-leer') === 0,
  `geladen: ${await karte.getAttribute('data-rueckblick-monat')}, Feld: ${await monatFeld.inputValue()}, Krippe „${await zeile(seite, KRIPPE)}"`)
await tr.ctx.unroute(adresse)

// (3) Das Laden scheitert — so, wie der Dienst im Browser ohne Netz antwortet.
await tr.ctx.route(adresse, route => route.fulfill({
  status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'offline' }),
}))
await monatFeld.selectOption(NACHBAR)
await seite.waitForSelector('[data-kita="rueckblick-fehler"]', { timeout: 10000 }).catch(() => {})
t = await textVon(karte)
check('Scheitert das Laden, stehen NICHT die Zahlen des Monats von vorher unter dem neuen: keine Tabelle — sondern der Grund, als Satz und nicht als „offline"',
  await anzahl('rueckblick-fehler') === 1 && await anzahl('rueckblick-tabelle') === 0 && await monatFeld.inputValue() === NACHBAR
    && /Keine Verbindung — bitte gleich noch einmal versuchen\./.test(t) && !/offline/i.test(t) && await anzahl('rueckblick-nochmal') === 1, t.slice(-110))
check('Der Rest der Nachweise bleibt stehen: Die Belegung und die Jahresmeldung hängen nicht am Rückblick',
  await seite.locator('[data-kita="belegung-tabelle"]').count() === 1 && await seite.locator('[data-kita="jahresmeldung"]').count() === 1)
schlecht = await unlesbar(seite, '[data-kita="besetzungsnachweis"]')
check('Der Knopf für den zweiten Versuch ist lesbar', schlecht.length === 0, schlecht.join(', '))
await bildVon(karte, '3-rueckblick-gescheitert-karte')
await tr.ctx.unroute(adresse)
await karte.locator('[data-kita="rueckblick-nochmal"]').click()
await monatGeladen(seite, NACHBAR)
check('„Noch einmal versuchen", jetzt mit Netz: Der gewählte Monat steht da',
  await anzahl('rueckblick-fehler') === 0 && await karte.getAttribute('data-rueckblick-monat') === NACHBAR && await nachbarSteht())

// (4) Die Antwort, wie sie am Ersten eines Monats aussieht: kein Tag abgeschlossen. Hier nachgestellt —
//     die Rechnung dazu steht in den Modultests (`zeitraumZumRueckblick`), auf den Ersten warten muss niemand.
await tr.ctx.route(adresse, async route => {
  const antwort = await route.fetch()
  const rumpf = await antwort.json()
  await route.fulfill({ response: antwort, json: { ...rumpf, bis: null, tage: [], summe: rumpf.summe.map(x => ({ ...x, tage: 0 })) } })
})
await monatFeld.selectOption(M)
await monatGeladen(seite, M)
check('Kommt für einen Monat die Antwort „noch kein Tag abgeschlossen" (so sieht sie am Ersten aus), steht genau das da — keine Tabelle, und nicht „kein Kind bestätigt"',
  await anzahl('rueckblick-leer') === 1 && await anzahl('rueckblick-tabelle') === 0
    && /In diesem Monat ist noch kein Tag abgeschlossen\./.test(await textVon(karte)) && !/an keinem Tag ein Kind/.test(await textVon(karte)),
  (await textVon(karte)).slice(-70))
await tr.ctx.unroute(adresse)
await monatFeld.selectOption(NACHBAR); await monatGeladen(seite, NACHBAR)
await monatFeld.selectOption(M); await monatGeladen(seite, M)
check('GEGENPROBE: Mit der wirklichen Antwort steht wieder die Tabelle des Monats da', await zeile(seite, KRIPPE) === '7 | 3 | 3 | 1')

console.log('\n=== 3c. Eine Kraft scheidet aus — ihr Tag bleibt ===')
await sende(traeger, `/api/employees/${E4}/payroll-profile`, 'PUT', {
  austrittsdatum: gestern, personalnummer: 'P-RUECKBLICK-B4', iban: 'DE02120300000000202051', strasse: 'Prüfweg 9', plz: '10115', ort: 'Berlin',
})
await sende(traeger, `/api/employees/${E4}`, 'PATCH', { active: false })
const lauf = await sende(traeger, '/api/dsgvo/loeschung', 'POST', { employeeId: E4, bestaetigt: true })
await monatFeld.selectOption(NACHBAR); await monatGeladen(seite, NACHBAR)
await monatFeld.selectOption(M); await monatGeladen(seite, M)
t = await textVon(karte.locator('[data-kita="rueckblick-gerechnet"]'))
check(`Ihre Daten gehen durch den Löschlauf, ihre Zeitbuchungen sind gesperrt. Der ${tk(T9)}, an dem nur sie in der Krippe war, zählt weiter als eingehalten (7 | 3 | 3 | 1) — und die Karte sagt, dass EIN Tag schon feststeht und warum`,
  lauf.status === 200 && !!(await prisma.employee.findUnique({ where: { id: E4 }, select: { datenGesperrtAm: true } }))?.datenGesperrtAm
    && await zeile(seite, KRIPPE) === '7 | 3 | 3 | 1'
    && /Ein Tag steht schon fest: festgeschrieben, bevor die Zeitbuchungen eines ausgeschiedenen Beschäftigten gesperrt wurden\./.test(t),
  `Löschlauf HTTP ${lauf.status} · Krippe „${await zeile(seite, KRIPPE)}" · ${t.slice(-125)}`)
const kartentext = await karte.innerText()
check('Auf der Karte steht auch danach kein Name — auch nicht der der ausgeschiedenen Kraft',
  !['Kraft Vier', E4, NAME].some(wort => kartentext.includes(wort)))
await bildVon(karte, '3c-rueckblick-ausgeschieden-karte')

// ══ 4. Ohne Stempeluhr ═════════════════════════════════════════════════════
console.log('\n=== 4. Ein Haus, in dem niemand gestempelt hat ===')
await seite.locator('select[name="nachweis-haus"]').selectOption(H2)
await geladen(seite, H2, JM)
await zumMonat(seite, M, H2)
t = await textVon(karte)
check('Beide Tage stehen da (Tage 2) — aber bei „eingehalten" und „nicht" steht ein Strich, kein „0", und es gibt keine Liste „Nicht eingehalten"',
  await zeile(seite, GX) === '2 | — | — | ·' && await anzahl('rueckblick-luecken') === 0, `Zeile „${await zeile(seite, GX)}"`)
check('… und darüber der Grund: An den Tagen, an denen Kinder da waren, gibt es in diesem Haus keine Zeitbuchungen',
  await anzahl('rueckblick-ohne-stempel') === 1
    && /An den Tagen, an denen Kinder da waren, gibt es in diesem Haus keine Zeitbuchungen\. Ohne sie lässt sich nicht sagen, wer da war/.test(t), t.slice(0, 220))
await bildVon(karte, '4-rueckblick-ohne-stempel-karte')
// An EINEM der beiden Tage wird gestempelt (von jemandem ohne Gruppe) — am anderen nicht.
await prisma.timeLog.create({ data: { employeeId: E3, date: T5, clockIn: '08:00', clockOut: '12:00', locationId: H2 } })
await monatFeld.selectOption(NACHBAR); await monatGeladen(seite, NACHBAR)
await monatFeld.selectOption(M); await monatGeladen(seite, M)
check(`Wird nur am ${tk(T5)} gestempelt: Dieser Tag bekommt ein Urteil (nicht eingehalten), der ${tk(T1)} steht unter „offen" — 2 | 0 | 1 | 1 —, mit dem Grund, und nicht als „niemand da"`,
  await zeile(seite, GX) === '2 | 0 | 1 | 1' && await anzahl('rueckblick-ohne-stempel') === 0
    && JSON.stringify(await eintraege(seite)) === JSON.stringify([`${tk(T5)} Browsergruppe Haus Zwei — 1 gebraucht, niemand eingestempelt`])
    && /Einmal gibt es an dem Tag im ganzen Haus keine Zeitbuchung/.test(await textVon(karte.locator('[data-kita="rueckblick-offen"]'))),
  `Zeile „${await zeile(seite, GX)}" · ${await textVon(karte.locator('[data-kita="rueckblick-offen"]'))}`)
await prisma.timeLog.create({ data: { employeeId: E3, date: T1, clockIn: '08:00', clockOut: '12:00', locationId: H2 } })
await monatFeld.selectOption(NACHBAR); await monatGeladen(seite, NACHBAR)
await monatFeld.selectOption(M); await monatGeladen(seite, M)
check('GEGENPROBE: Hat an beiden Tagen im Haus jemand gestempelt, gibt es für beide ein Urteil — 2 | 0 | 2 — und beide stehen in der Liste',
  await zeile(seite, GX) === '2 | 0 | 2 | ·' && JSON.stringify(await eintraege(seite)) === JSON.stringify([
    `${tk(T1)} Browsergruppe Haus Zwei — 1 gebraucht, niemand eingestempelt`, `${tk(T5)} Browsergruppe Haus Zwei — 1 gebraucht, niemand eingestempelt`]),
  `Zeile „${await zeile(seite, GX)}" · ${(await eintraege(seite)).join(' · ')}`)
await prisma.timeLog.deleteMany({ where: { employeeId: E3, locationId: H2 } })

// ══ 5. Die Standortleitung und das Telefon ═════════════════════════════════
console.log('\n=== 5. Die Standortleitung — und die Karte am Telefon ===')
const sl = await sitzung('leitung@kita-regenbogen.de')
await sl.seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
await sl.seite.waitForSelector('[data-kita-reiter="nachweise"]', { timeout: 30000 }).catch(() => {})
await sl.seite.locator('[data-kita-reiter="nachweise"]').click()
await sl.seite.waitForSelector('[data-kita="besetzungsnachweis"]', { timeout: 30000 }).catch(() => {})
await sl.seite.waitForSelector('[data-kita="rueckblick-ohne-regel"], [data-kita="rueckblick-leer"], [data-kita="rueckblick-tabelle"]', { timeout: 20000 }).catch(() => {})
check('Die Standortleitung hat die Karte auch — für IHR Haus (dort ist keine Regel eingestellt, und das steht da), ohne Auswahl eines anderen',
  await sl.seite.locator('[data-kita="besetzungsnachweis"]').count() === 1 && await sl.seite.locator('[data-kita="rueckblick-ohne-regel"]').count() === 1
    && await sl.seite.locator('select[name="nachweis-haus"]').count() === 0
    && !(await textVon(sl.seite.locator('[data-kita="besetzungsnachweis"]'))).includes(NAME_KRIPPE))
await sl.ctx.close()

const tel = await sitzung('gf@kita-regenbogen.de', true)
await tel.seite.goto(`${BASIS}/company/kita`, { waitUntil: 'domcontentloaded' })
await tel.seite.waitForSelector('[data-kita-reiter="nachweise"]', { timeout: 30000 }).catch(() => {})
await tel.seite.locator('[data-kita-reiter="nachweise"]').click()
await tel.seite.waitForSelector('[data-kita="nachweise"]', { timeout: 30000 }).catch(() => {})
await tel.seite.locator('select[name="nachweis-haus"]').selectOption(H1)
await geladen(tel.seite, H1, heute.slice(0, 4))
await monatGeladen(tel.seite, JETZT)
await zumMonat(tel.seite, M)
const telKarte = tel.seite.locator('[data-kita="besetzungsnachweis"]')
const tabelle = await tel.seite.locator('[data-kita="rueckblick-tabelle"]').evaluate(el => {
  const rahmen = el.parentElement.getBoundingClientRect()
  const zellen = Array.from(el.querySelectorAll('tbody tr')[0].querySelectorAll('td')).map(td => td.getBoundingClientRect())
  return {
    breit: el.scrollWidth, platz: el.parentElement.clientWidth,
    ganzZuSehen: zellen.every(z => z.left >= rahmen.left - 1 && z.right <= rahmen.right + 1 && z.width > 0),
    kopf: Array.from(el.querySelectorAll('thead th')).map(th => th.innerText.trim()).join(' | '),
  }
}).catch(() => ({ breit: -1, platz: 0, ganzZuSehen: false, kopf: '(keine Tabelle)' }))
check('Am Telefon passt die Tabelle mit allen fünf Spalten GANZ auf den Bildschirm: nichts hängt aus dem Bild, nichts muss geschoben werden',
  tabelle.breit > 0 && tabelle.breit <= tabelle.platz && tabelle.ganzZuSehen && await ueberbreit(tel.seite) === 0
    && tabelle.kopf === 'Gruppe | Tage | eingehalten | nicht | offen',
  `Tabelle ${tabelle.breit}px in ${tabelle.platz}px · Seite +${await ueberbreit(tel.seite)}px · ${tabelle.kopf}`)
check('… mit denselben Zahlen wie am Rechner', await zeile(tel.seite, KRIPPE) === '7 | 3 | 3 | 1' && (await eintraege(tel.seite)).length === 4,
  await zeile(tel.seite, KRIPPE))
const umbruch = await telKarte.locator('[data-kita="rueckblick-luecken"] li').evaluateAll(l => l.map(li => {
  const r = li.getBoundingClientRect(), k = li.closest('[data-kita="besetzungsnachweis"]').getBoundingClientRect()
  return r.left >= k.left - 1 && r.right <= k.right + 1
}))
check('Die Zeilen unter „Nicht eingehalten" brechen um, statt aus der Karte zu laufen', umbruch.length === 4 && umbruch.every(Boolean), JSON.stringify(umbruch))
// Eine Uhrzeit, die mitten im „08:00–15:00" umbricht, liest niemand richtig: Jede Zeitspanne muss in EINER Zeile stehen.
// Gemessen wird die Zahl der ZEILEN, auf denen die Stücke liegen — nicht die Zahl der Rechtecke: Der Browser
// liefert für „12:00–16:00:" vier (eines je Textstück), auch wenn alle auf einer Zeile stehen. Das hat diese
// Prüfung beim ersten Lauf zu Unrecht rot gemacht.
const zeitspannen = await telKarte.locator('[data-kita="rueckblick-luecken"] li span.whitespace-nowrap').evaluateAll(l => l.map(e => ({
  text: e.innerText.trim(),
  zeilen: new Set(Array.from(e.getClientRects()).map(r => Math.round(r.top))).size,
})))
check('Am Telefon steht jede Zeitspanne und jede Zahl mit ihrem Wort in EINER Zeile („08:00–15:00:", „2 gebraucht,")',
  zeitspannen.length === 6 && zeitspannen.every(z => z.zeilen === 1) && zeitspannen.some(z => z.text === '08:00–15:00:'),
  zeitspannen.map(z => `${z.text} (${z.zeilen})`).join(' · '))
schlecht = await unlesbar(tel.seite, '[data-kita="besetzungsnachweis"]')
check('Auch am Telefon ist jeder Knopf und Verweis der Karte lesbar', schlecht.length === 0, schlecht.join(', '))
await bild(tel.seite, '5-rueckblick-telefon')
await bildVon(telKarte, '5-rueckblick-telefon-karte')
await tel.ctx.close()
await tr.ctx.close()

check('In keinem Fenster dieser Prüfung ist das Programm der Seite mit einer Ausnahme abgebrochen',
  ausnahmen.length === 0, ausnahmen.slice(0, 3).join(' · '))

await browser.close()
await endzustand()
check('Am Ende ist die Edition aus und nichts von dieser Prüfung mehr da',
  (await prisma.customer.findUnique({ where: { id: A } })).kitaEdition === false
    && await prisma.kind.count({ where: { nachname: NAME } }) === 0
    && await prisma.location.count({ where: { id: { in: [H1, H2] } } }) === 0
    && await prisma.timeLog.count({ where: { OR: [{ employeeId: { in: KRAEFTE } }, { locationId: { in: [H1, H2] } }] } }) === 0
    && await prisma.kitaTagesbelegung.count({ where: { locationId: { in: [H1, H2] } } }) === 0
    && await prisma.kitaBesetzungstag.count({ where: { locationId: { in: [H1, H2] } } }) === 0
    && await prisma.loeschvorgang.count({ where: { employeeId: { in: KRAEFTE } } }) === 0
    && await prisma.employeePayrollProfile.count({ where: { employeeId: { in: KRAEFTE } } }) === 0
    && await prisma.employee.count({ where: { id: { in: KRAEFTE } } }) === 0)
await prisma.$disconnect()

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
process.exit(fail > 0 ? 1 : 0)
