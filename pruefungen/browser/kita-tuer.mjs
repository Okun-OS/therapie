// Nachweis (Browser) §310–§313: die Tür — das Schild, der Tipp, die
// Abholmeldung und der Weg ohne Netz.
//
//     node pruefungen/browser/kita-tuer.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `ac-kita-tuer` NICHT ZEIGEN KANN
// Die Schnittstellen sind dort bewiesen. Hier geht es um das, was nur im
// Browser geschieht — und davon gibt es an der Tür mehr als irgendwo sonst
// im Programm, weil die Seite VON SELBST handelt:
//
//   • Die Seite meldet beim Öffnen — einmal, und nur, wenn der Aufruf ein
//     frischer Tipp war. Ein neu geladener Tab, eine Seite im Hintergrund,
//     eine vom Browser vorausgeladene Seite und ein Umweg über die
//     Anmeldung, der zu lange gedauert hat, melden NICHTS.
//   • „War ein Versehen" nimmt zurück, was die Seite gerade getan hat.
//   • Ohne Netz kommt die Seite aus dem Zwischenspeicher, merkt die Meldung
//     und reicht sie nach — mit der Uhrzeit des Tippens, und ohne dass
//     jemand dafür „Meine Kinder" öffnen müsste.
//   • Eine Anfrage, die hängt, gilt nach acht Sekunden als nicht angekommen.
//   • Wird eine nachgereichte Meldung abgewiesen, steht das rot da — und
//     bleibt stehen, auch über ein Neuladen hinweg, bis es jemand wegklickt.
//   • Auch „Meine Kinder" behält ohne Netz seine Knöpfe: Wer in der
//     Garderobe aufs Telefon sieht, landet nicht auf einer Fehlerseite und
//     nicht auf der Anmeldung.
//   • Bei der Fachkraft steht eine gemeldete Abholung ganz oben — und wenn
//     der Meldende inzwischen nicht mehr abholen darf, steht das in Rot da
//     und „Abgeholt" gibt es nicht.
//   • Das Blatt zum Ausdrucken passt auf eine Seite, und was nur die Leitung
//     angeht, wird nicht mitgedruckt.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (Fachkraft, Dienst, Kinder, Eltern-Zugänge legt
// die Prüfung an; das erste Schild legt sie über die Seite der Leitung an),
// nichts Gedeckeltes zählen (genaue Texte und Zustände, und nach jedem „es
// ist nichts geschehen" ein Blick in die Datenbank), jede Fähigkeit mit
// Gegenprobe.
//
// WAS SIE MISST, STATT ES ZU LESEN
// Kontrast jedes Knopfs (`unlesbar`), abgeschnittene Namen (`abgeschnitten`),
// umbrechende Beschriftungen (`zeilen`), seitliches Überlaufen (`ueberbreit`)
// — jeweils mit einer Gegenprobe, dass die Messung anschlägt. Begründung in
// `kita-eltern.mjs`: Die erste Fassung jener Prüfung war grün, und auf den
// Bildschirmfotos standen vier Fehler.
//
// WAS SIE NICHT PRÜFEN KANN
//   • Ein echtes Telefon an einem echten Aufkleber. Ob sich beim Dranhalten
//     ein NEUER Tab öffnet (dann ist jeder Tipp ein frischer Aufruf) oder ein
//     alter wiederverwendet wird, entscheidet das Telefon.
//   • Was ein Telefon meldet, wenn es einen Tab aus dem Speicher geworfen hat
//     und ihn neu aufbaut. Geprüft wird das Neuladen von Hand; die Regel
//     behandelt alles, was nicht „neu aufgerufen" heißt, gleich.
//   • Den Ausdruck auf Papier. Geprüft wird das Druckbild, das der Browser
//     erzeugt.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER   // Ordner für Bildschirmfotos, wenn gewünscht
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const A_ORT = 'demo-standort-kita2'
const F = 'tuer-browser-fachkraft'             // im Dienst in Gruppe 1
const MAIL = {
  f: 'tuer-browser-f@pruefung.test',
  vater: 'tuer-browser-vater@pruefung.test',     // ein Kind an der Tür: Mia
  mutter: 'tuer-browser-mutter@pruefung.test',   // zwei Kinder an der Tür: Ben und Jona
}
const NAME = 'Türbrowserkind'
const TUER = 'Browsertür'                        // so beginnt der Name jedes Schilds dieser Prüfung
const VATER = 'Deniz Browservater'

let ok = 0, fail = 0
/*
 * `PRUEF_SOFORT_ENDEN=1`: beim ersten roten Check aufhören (und aufräumen).
 * Für die Gegenproben — dort wird diese Prüfung dutzendfach mit je einem
 * eingebauten Fehler gestartet, und gefragt ist nur: Fällt er auf? Im
 * gewöhnlichen Lauf bleibt es dabei, dass sie bis zum Ende läuft und alles
 * zeigt, was rot ist.
 */
const SOFORT_ENDEN = process.env.PRUEF_SOFORT_ENDEN === '1'
const check = (name, wahr, info = '') => {
  console.log(`  ${wahr ? '✓ PASS' : '✗ FAIL'}  ${name}${info ? `\n           ${info}` : ''}`)
  wahr ? ok++ : fail++
  if (!wahr && SOFORT_ENDEN) throw new Error(`Beim ersten roten Check beendet: ${name}`)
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
const uhrzeitInBerlin = d => new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hour12: false,
}).format(d)
const warte = ms => new Promise(r => setTimeout(r, ms))

// ══ Ausgangszustand ════════════════════════════════════════════════════════
async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { nachname: NAME }, select: { id: true },
  })).map(k => k.id)
  for (const m of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[m].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaTuerschild.deleteMany({ where: { customerId: A } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { customerId: A } })
  await prisma.kitaStandort.deleteMany({ where: { customerId: A } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: F } })
  await prisma.timeLog.deleteMany({ where: { employeeId: F } })
  await prisma.user.deleteMany({ where: { email: { in: Object.values(MAIL) } } })
  await prisma.employee.deleteMany({ where: { id: F } })
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
}
/** Der feste Endzustand: nichts von dieser Prüfung, die Edition aus. */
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

const [g1, g2] = await prisma.planningUnit.findMany({
  where: { locationId: A_ORT, type: 'gruppe' }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
})
const schicht = await prisma.shift.findFirst({ where: { locationId: A_ORT } })
if (!g1 || !g2 || !schicht) { console.error('Testdaten fehlen (`npm run seed:kita`?)'); process.exit(1) }

const hash = await bcrypt.hash('Test1234!', 4)
await prisma.employee.create({
  data: {
    id: F, name: 'Browser Fachkraft Tür', email: MAIL.f, role: 'Erzieherin', position: 'Erzieherin',
    weeklyHours: 39, joinedAt: '2024-01-01', locationId: A_ORT, customerId: A,
  },
})
await prisma.user.create({
  data: { email: MAIL.f, name: 'Browser Fachkraft Tür', role: 'employee', passwordHash: hash, employeeId: F, locationId: A_ORT, customerId: A },
})
const konto = {}
// Wie nach einer angenommenen Einladung: Am Konto steht der Name der
// Einrichtung — er erscheint im Kopf des Eltern-Bereichs.
const EINRICHTUNG = (await prisma.customer.findUnique({ where: { id: A } })).name

const okun = await anmelden('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const leitung = await anmelden('leitung@kita-regenbogen.de')
const serverzeit = async () => (await sende(leitung, '/api/kita/uebersicht', 'GET')).body
let { tag, jetzt } = await serverzeit()
// Dieselbe Viertelstunde um Mitternacht wie in `ac-kita-tuer`: Bedenkzeit und
// nachgereichte Uhrzeit brauchen einen Tag, der schon ein paar Minuten alt ist.
while (min(jetzt) < 15 || min(jetzt) >= 23 * 60 + 50) {
  console.log(`  … ${jetzt}: zu nah an Mitternacht — die Prüfung wartet bis 00:15`)
  await warte(60000)
  ;({ tag, jetzt } = await serverzeit())
}
const j = min(jetzt)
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
  if (stand?.kitaAufgeraeumtAm && stand.kitaAufgeraeumtAm >= tag) break
  await new Promise(f => setTimeout(f, 250))
}
for (const [wer, name] of [['vater', VATER], ['mutter', 'Aylin Browsermutter']]) {
  konto[wer] = await prisma.user.create({
    data: {
      email: MAIL[wer], name, role: 'sorgeberechtigt', passwordHash: hash, customerId: A,
      customerName: EINRICHTUNG,
    },
  })
}

// „Nicht erschienen" ist in diesem Haus AUS — sonst hinge die Liste der
// Fachkraft an der Tageszeit.
await sende(leitung, '/api/kita/einstellungen', 'PATCH', { nichtErschienen: { locationId: A_ORT, an: false } })

const kind = async vorname => (await sende(leitung, '/api/kita/kinder', 'POST', {
  locationId: A_ORT, vorname, nachname: NAME, betreuungVon: tagPlus(tag, -400), unitId: g1.id,
})).body.kind.id
const eltern = async (kindId, name, kontoId) => {
  const id = (await sende(leitung, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, sorgeberechtigt: true })).body.kontakt.id
  await prisma.kindKontakt.update({ where: { id }, data: { userId: kontoId } })
  return id
}
const mia = await kind('Mia')
const ben = await kind('Ben')
const jona = await kind('Jona')
const vaterMia = await eltern(mia, VATER, konto.vater.id)
await eltern(ben, 'Aylin Browsermutter', konto.mutter.id)
await eltern(jona, 'Aylin Browsermutter', konto.mutter.id)
// Wer Mia außer dem Vater abholen darf — für den Fall, dass ihm die Berechtigung entzogen wird.
await sende(leitung, `/api/kita/kinder/${mia}/kontakte`, 'POST', {
  name: 'Gerda Browseroma', verhaeltnis: 'Großmutter', abholberechtigt: true,
  abholenVon: tagPlus(tag, -10), abholenBis: tagPlus(tag, 100),
})
await prisma.scheduleEntry.create({
  data: {
    employeeId: F, shiftId: schicht.id, date: tag, locationId: A_ORT, gruppe: g1.id,
    startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120),
  },
})
await prisma.timeLog.create({
  data: { employeeId: F, date: tag, clockIn: jetzt, clockInAt: new Date(), locationId: A_ORT },
})
const fachkraft = await anmelden(MAIL.f)
const vaterKeks = await anmelden(MAIL.vater)
const buche = daten => sende(fachkraft, '/api/kita/aufenthalt', 'POST', daten)
const aufenthalte = kindId => prisma.kindAufenthalt.findMany({
  where: { kindId, datum: tag }, orderBy: [{ kommen: 'asc' }, { createdAt: 'asc' }],
})
/** Alles von heute für dieses Kind weg — der Stand ist wieder „erwartet". */
const leer = kindId => prisma.kindAufenthalt.deleteMany({ where: { kindId } })
console.log(`Ausgangszustand: Edition an, 3 Kinder in ${g1.name}, eine Fachkraft im Dienst, zwei Eltern-Zugänge\n`)

// ══ Browser ════════════════════════════════════════════════════════════════
browser = await chromium.launch({ args: ['--no-sandbox'] })
if (BILDER) mkdirSync(BILDER, { recursive: true })

const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: BILDER ? 2 : 1, isMobile: true, hasTouch: true }
const RECHNER = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: BILDER ? 2 : 1 }

/*
 * Was in KEINEM Fenster dieser Prüfung vorkommen darf: eine Ausnahme im
 * Programm der Seite, und eine Antwort der eigenen Schnittstelle mit 5xx.
 * Gesammelt über alle Fenster, abgerechnet am Ende. Nicht mitgezählt wird,
 * was diese Prüfung selbst herbeiführt: abgebrochene Anfragen ohne Netz.
 */
const ausnahmen = []
const serverfehler = []
function beobachte(seite) {
  seite.on('pageerror', e => {
    const text = String(e.message)
    if (/Failed to fetch|NetworkError|The operation was aborted|Load failed/i.test(text)) return
    ausnahmen.push(text.slice(0, 160))
  })
  seite.on('response', r => {
    if (r.status() >= 500 && r.url().includes('/api/')) {
      // 503 „offline" ist die Antwort des Dienst-Arbeiters ohne Netz — gewollt.
      if (r.status() === 503 && r.fromServiceWorker()) return
      serverfehler.push(`${r.status()} ${r.url().replace(BASIS, '')}`.slice(0, 160))
    }
  })
}
async function fenster(telefon, vorab) {
  const ctx = await browser.newContext(telefon ? TELEFON : RECHNER)
  await ctx.addInitScript(() => {
    // In einem leeren Fenster (about:blank) gibt es keinen Speicher — dort
    // wirft schon der Zugriff. Das wäre eine Ausnahme dieser Prüfung, nicht
    // der Seite, und stünde sonst unten als Fehler der Anwendung.
    try {
      localStorage.setItem('okun_whats_new_v2_location_model', '1')
      for (const r of ['employee', 'admin', 'company', 'okun']) {
        localStorage.setItem(`okun_tour_done_v6:${r}`, '1')
      }
    } catch { /* kein Speicher in diesem Dokument */ }
  })
  if (vorab) await ctx.addInitScript(vorab)
  ctx.on('page', beobachte)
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
async function sitzung(email, telefon = false, vorab) {
  const f = await fenster(telefon, vorab)
  if (!(await einloggen(f.seite, email))) {
    console.log(`\n✗ Die Anmeldung von ${email} ist nicht durchgegangen — nichts gemessen.`)
    await browser.close(); await endzustand(); await prisma.$disconnect(); process.exit(1)
  }
  return f
}
const oeffne = async (seite, pfad, warteAuf, frist = 30000) => {
  await seite.goto(`${BASIS}${pfad}`, { waitUntil: 'domcontentloaded' })
  if (warteAuf) await seite.waitForSelector(warteAuf, { timeout: frist }).catch(() => {})
  await seite.waitForTimeout(800)
}
const text = seite => seite.innerText('body')
const bild = async (seite, name) => {
  if (BILDER) await seite.screenshot({ path: `${BILDER}/${name}.png`, fullPage: true })
}
const pfad = seite => new URL(seite.url()).pathname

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
/** In wie vielen Zeilen steht die Beschriftung? Gemessen wird nur der Text (siehe `kita-eltern.mjs`). */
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
    if (oben >= unten - 2) anzahl++
    unten = Math.max(unten, ende)
  }
  return anzahl
})
/** Passt die Seite in die Breite des Telefons — oder lässt sie sich seitlich schieben? */
const ueberbreit = seite => seite.evaluate(() =>
  document.documentElement.scrollWidth - document.documentElement.clientWidth)
/**
 * Lange Fristen der Seite laufen zwanzigmal schneller — und werden
 * mitgeschrieben. So lässt sich prüfen, WIE LANGE die Seite etwas anbietet
 * (genau zwei Minuten), ohne zwei Minuten zu warten.
 *
 * Nicht die gestellte Uhr des Prüfwerkzeugs: Die ersetzt auch `performance`,
 * und daran liest die Seite ab, ob ein Aufruf ein frischer Tipp war. Mit ihr
 * meldete die Seite gar nicht erst — die Prüfung hätte ein anderes Programm
 * geprüft als das, was Eltern benutzen.
 */
const SCHNELLE_FRISTEN = () => {
  window.__langeFristen = []
  const echt = window.setTimeout.bind(window)
  window.setTimeout = (fn, ms, ...rest) => {
    if (typeof ms === 'number' && ms > 60000) {
      // Mit der Stelle, von der die Frist kommt: Im fertigen Bau stellt auch
      // das Gerüst der Anwendung Fristen von genau zwei Minuten — die erste
      // Fassung dieser Messung zählte sie mit und fand zehn statt einer.
      window.__langeFristen.push({ ms: Math.round(ms), woher: String(new Error().stack) })
      return echt(fn, ms / 20, ...rest)
    }
    return echt(fn, ms, ...rest)
  }
}
/** Die langen Fristen, die die SEITE DER TÜR bisher gestellt hat (nicht das Gerüst darum). */
const zweiMinutenFristen = seite => seite.evaluate(() =>
  (window.__langeFristen ?? []).filter(f => /kennung/.test(f.woher)).map(f => f.ms))

/** Die Warteschlange dieses Telefons, wie sie im Speicher des Browsers liegt. */
const schlange = seite => seite.evaluate(() => JSON.parse(localStorage.getItem('okun_warteschlange') ?? '[]'))
let t

// ══ 1. Die Leitung legt ein Schild an ══════════════════════════════════════
console.log('=== 1. Die Leitung: ein Türschild anlegen und ausdrucken ===')
const lt = await sitzung('leitung@kita-regenbogen.de')
await oeffne(lt.seite, '/admin/kita', '[data-kita-reiter="einstellungen"]')
await lt.seite.locator('[data-kita-reiter="einstellungen"]').click()
await lt.seite.waitForSelector('[data-kita="tuerschilder"]', { timeout: 30000 }).catch(() => {})
const karte = lt.seite.locator('[data-kita="tuerschilder"]')
t = await karte.innerText()
check('Unter „Einstellungen" steht die Karte „Türschilder" — und zuerst: Noch keines angelegt',
  /Türschilder/.test(t) && /Noch kein Türschild angelegt/.test(t))
check('… mit dem Satz, den die Leitung lesen muss, BEVOR sie eines aufhängt: kein Nachweis',
  /Bequemlichkeit, kein Nachweis/.test(t) && /abfotografieren/.test(t) && /bestätigt die Gruppe jede Meldung/.test(t))

await karte.locator('[data-kita="schild-hinzu"]').click()
await karte.locator('select[name="schild-tuer"]').selectOption(g1.id)
check('Beim Anlegen schlägt die Seite den Namen der Gruppe vor',
  await karte.locator('input[name="schild-name"]').getAttribute('placeholder') === g1.name)
await karte.locator('[data-kita="schild-anlegen"]').click()
await lt.seite.waitForSelector('[data-tuerschild]', { timeout: 15000 }).catch(() => {})
let zeile = await prisma.kitaTuerschild.findFirst({ where: { customerId: A, unitId: g1.id } })
check('Leer gelassen, heißt das Schild wie die Gruppe — und es ist gespeichert, für diese Gruppe',
  zeile?.bezeichnung === g1.name && zeile.aktiv === true && /^[A-Za-z0-9_-]{22}$/.test(zeile.kennung ?? ''),
  `„${zeile?.bezeichnung}"`)
const sG1 = zeile.id
let kG1 = zeile.kennung
const reihe = karte.locator(`[data-tuerschild="${sG1}"]`)
t = await reihe.innerText()
check('In der Liste steht es mit Gruppe und „in Betrieb"',
  t.includes(`Gruppenraum: ${g1.name}`) && /in Betrieb/.test(t) && await reihe.getAttribute('data-aktiv') === '1')
check('… und nirgends „Gruppe Gruppe" — die Gruppe heißt schon so',
  !/Gruppe Gruppe/.test(await karte.innerText()))
check('Die Kennung steht NICHT im Text der Karte — nur hinter „kopieren" und auf dem Blatt',
  !(await karte.innerText()).includes(kG1))

await karte.locator('[data-kita="schild-hinzu"]').click()
await karte.locator('input[name="schild-name"]').fill(`${TUER} Haupteingang`)
await karte.locator('[data-kita="schild-anlegen"]').click()
await lt.seite.waitForFunction(() => document.querySelectorAll('[data-tuerschild]').length === 2, { timeout: 15000 }).catch(() => {})
const eingang = await prisma.kitaTuerschild.findFirst({ where: { customerId: A, unitId: null } })
check('Ein zweites für den Eingang: ohne Gruppe, mit eigenem Namen',
  eingang?.bezeichnung === `${TUER} Haupteingang`
    && /Eingang — alle Gruppen des Hauses/.test(await karte.locator(`[data-tuerschild="${eingang?.id}"]`).innerText()))
let schlecht = await unlesbar(lt.seite, '[data-kita="tuerschilder"]')
check('Jeder Knopf und Verweis der Karte hebt sich vom Grund ab', schlecht.length === 0, schlecht.join(', '))
await reihe.locator('[data-kita="schild-schalten"]').evaluate(el => { el.style.color = '#ffffff' })
schlecht = await unlesbar(lt.seite, '[data-kita="tuerschilder"]')
check('GEGENPROBE der Messung: Weiß auf Weiß fällt ihr auf',
  schlecht.length === 1 && /Abschalten/.test(schlecht[0]), schlecht.join(', '))
await reihe.locator('[data-kita="schild-schalten"]').evaluate(el => { el.style.color = '' })
await bild(lt.seite, '1-leitung-tuerschilder')

console.log('\n=== 1b. Das Blatt zum Ausdrucken ===')
check('Der Verweis „Blatt zum Ausdrucken" führt auf die Seite dieses Schilds',
  await reihe.locator('[data-kita="schild-blatt"]').getAttribute('href') === `/tuerschild/${sG1}`)
const blatt = await lt.ctx.newPage()
await oeffne(blatt, `/tuerschild/${sG1}`, '[data-tuerblatt="qr"]')
check('Auf dem Blatt: der Name der Tür, groß — und ein Satz für die Eltern',
  await blatt.locator('[data-tuerblatt="name"]').innerText() === g1.name
    && /Telefon dranhalten oder Code scannen/.test(await blatt.locator('[data-tuerblatt="blatt"]').innerText())
    && /Die Gruppe bestätigt/.test(await blatt.locator('[data-tuerblatt="blatt"]').innerText()))
const qr = await blatt.locator('[data-tuerblatt="qr"]').evaluate(el => ({
  geladen: el.complete && el.naturalWidth, breit: el.getBoundingClientRect().width, hoch: el.getBoundingClientRect().height,
}))
check('Der Code ist als Bild geladen, quadratisch und groß genug zum Scannen',
  qr.geladen === 640 && qr.breit === qr.hoch && qr.breit >= 250, JSON.stringify(qr))
check('Darunter, für die Leitung: die Adresse für den NFC-Aufkleber — genau die dieses Schilds',
  (await blatt.locator('[data-tuerblatt="adresse"]').innerText()).trim().endsWith(`/t/${kG1}`))
t = await text(blatt)
check('Auf dem Blatt steht kein Name eines Kindes — die Seite kennt keinen',
  ![NAME, 'Mia', 'Jona'].some(w => t.includes(w)))
await bild(blatt, '1b-druckblatt-bildschirm')
await blatt.emulateMedia({ media: 'print' })
check('Im DRUCK fehlen der Knopf und die Anleitung für die Leitung — das Blatt selbst ist da',
  !(await blatt.locator('[data-tuerblatt="drucken"]').isVisible())
    && !(await blatt.locator('[data-tuerblatt="anleitung"]').isVisible())
    && await blatt.locator('[data-tuerblatt="blatt"]').isVisible()
    && await blatt.locator('[data-tuerblatt="qr"]').isVisible())
check('… und damit auch nicht die Adresse im Klartext: Sie steht auf dem Papier nur als Code',
  !(await blatt.locator('[data-tuerblatt="adresse"]').isVisible()))
const pdf = await blatt.pdf({ format: 'A4', printBackground: false })
const seiten = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length
check('Das Druckbild passt auf EINE Seite A4', seiten === 1, `${seiten} Seite(n), ${Math.round(pdf.length / 1024)} kB`)
await blatt.emulateMedia({ media: 'screen' })
check('GEGENPROBE: Am Bildschirm sind Knopf und Anleitung zu sehen',
  await blatt.locator('[data-tuerblatt="drucken"]').isVisible()
    && await blatt.locator('[data-tuerblatt="anleitung"]').isVisible())
await blatt.close()

const fkBlatt = await sitzung(MAIL.f)
await oeffne(fkBlatt.seite, `/tuerschild/${sG1}`, '[data-tuerblatt="leer"]')
// „Wird geladen …" steht im selben Rahmen wie die Antwort — erst die Antwort zählt.
await fkBlatt.seite.waitForFunction(() => !/Wird geladen/.test(document.body.innerText), { timeout: 30000 }).catch(() => {})
t = await text(fkBlatt.seite)
check('Eine Fachkraft bekommt das Blatt nicht: kein Code, keine Adresse',
  await fkBlatt.seite.locator('[data-tuerblatt="qr"]').count() === 0 && !t.includes(kG1) && !/Wird geladen/.test(t),
  t.trim().slice(0, 80))
await fkBlatt.ctx.close()

// ══ 2. Ein Tipp an der Tür ═════════════════════════════════════════════════
console.log('\n=== 2. An der Tür: ein Tipp — und was die Seite dann tut ===')
const vt = await sitzung(MAIL.vater, true)
const TUERSEITE = `/t/${kG1}`
check('Ausgangslage: Für Mia ist heute nichts gemeldet', (await aufenthalte(mia)).length === 0)
await oeffne(vt.seite, TUERSEITE, '[data-tuer="geschehen"]')
let zeilenDb = await aufenthalte(mia)
check('Die Seite öffnet sich — und Mia ist gemeldet, ohne dass jemand etwas angetippt hätte',
  await vt.seite.locator('[data-tuer="geschehen"]').count() === 1
    && await vt.seite.locator('[data-tuer="geschehen"]').getAttribute('data-aktion') === 'da'
    && zeilenDb.length === 1 && zeilenDb[0].kommenQuelle === 'tuer',
  `${zeilenDb.length} Aufenthalt(e)`)
t = await vt.seite.locator('[data-tuer="geschehen"]').innerText()
check('Groß steht da, WAS geschehen ist und um wie viel Uhr — dieselbe Uhrzeit wie in der Datenbank',
  /Mia ist gemeldet/.test(t) && (await vt.seite.locator('[data-tuer="uhrzeit"]').innerText()).trim() === zeilenDb[0].kommen,
  `${(await vt.seite.locator('[data-tuer="uhrzeit"]').innerText()).trim()} / ${zeilenDb[0].kommen}`)
check('… und ehrlich: Die Gruppe bestätigt erst noch — die Meldung ist UNBESTÄTIGT gespeichert',
  /Die Gruppe bestätigt, dass Mia da ist/.test(t) && zeilenDb[0].bestaetigtAm === null)
check('Darunter: „War ein Versehen"',
  await vt.seite.locator('[data-tuer="versehen"]').isVisible()
    && await zeilen(vt.seite.locator('[data-tuer="versehen"]')) === 1)
check('Die Seite steht im Rahmen der Eltern — mit dem Namen der Tür, ohne die Leiste der Beschäftigten',
  await vt.seite.locator('[data-eltern="rahmen"]').count() === 1
    && (await vt.seite.locator('[data-tuer="schild"]').innerText()).includes(g1.name)
    && await vt.seite.locator('[data-dock-slot]').count() === 0)
check('Im Kopf steht die Einrichtung — und unten leuchtet KEIN Reiter: Die Tür ist weder „Meine Kinder" noch „Konto"',
  (await vt.seite.locator('[data-eltern="einrichtung"]').innerText()).trim() === EINRICHTUNG
    && await vt.seite.locator('nav[aria-label="Eltern-Bereich"] [aria-current="page"]').count() === 0,
  await vt.seite.locator('[data-eltern="einrichtung"]').innerText())
schlecht = await unlesbar(vt.seite)
check('Jeder Knopf hebt sich vom Grund ab, nichts läuft seitlich über',
  schlecht.length === 0 && await ueberbreit(vt.seite) === 0, schlecht.join(', '))
await bild(vt.seite, '2-tuer-gemeldet')

await vt.seite.locator('[data-tuer="versehen"]').click()
await vt.seite.waitForSelector('[data-tuer="hinweis"]', { timeout: 15000 }).catch(() => {})
await vt.seite.waitForSelector(`[data-tuer-kind="${mia}"][data-stand="erwartet"]`, { timeout: 15000 }).catch(() => {})
check('„War ein Versehen": Die Meldung ist zurückgenommen — in der Datenbank steht nichts mehr',
  /Zurückgenommen/.test(await vt.seite.locator('[data-tuer="hinweis"]').innerText())
    && (await aufenthalte(mia)).length === 0)
const feld = vt.seite.locator(`[data-tuer-kind="${mia}"]`)
check('Danach steht Mia wieder als „noch nicht da" — mit einem Knopf, statt noch einmal von selbst zu melden',
  /Ist noch nicht da/.test(await feld.innerText()) && await feld.locator('[data-tuer="ist-da"]').count() === 1
    && await vt.seite.locator('[data-tuer="geschehen"]').count() === 0)
check('Der Name des Kindes ist ganz zu lesen', !(await abgeschnitten(feld.locator('p').first())))
await bild(vt.seite, '2b-tuer-nach-versehen')

console.log('\n=== 2b. Neu laden ist kein Tipp ===')
await oeffne(vt.seite, TUERSEITE, '[data-tuer="geschehen"]')
check('Ausgangslage: Neu aufgerufen, meldet die Seite wieder — Mia ist gemeldet',
  (await aufenthalte(mia)).length === 1 && await vt.seite.locator('[data-tuer="geschehen"]').count() === 1)
await vt.seite.locator(`[data-tuer-kind="${mia}"]`).waitFor({ timeout: 15000 }).catch(() => {})
await buche({ kindId: mia, aktion: 'kommen' })
const vor12 = uhr(j - 12)
await prisma.kindAufenthalt.updateMany({ where: { kindId: mia, datum: tag }, data: { kommen: vor12 } })
check('Die Fachkraft hat bestätigt, Mia ist seit zwölf Minuten da — ein Tipp hieße jetzt „wird abgeholt"',
  (await sende(vaterKeks, `/api/eltern/tuer/${kG1}`, 'GET')).body.kinder?.[0]?.schritt === 'weg')
await vt.seite.reload({ waitUntil: 'domcontentloaded' })
await vt.seite.waitForSelector(`[data-tuer-kind="${mia}"]`, { timeout: 30000 }).catch(() => {})
await vt.seite.waitForTimeout(3000)
zeilenDb = await aufenthalte(mia)
check('Die Seite wird NEU GELADEN — und meldet nichts: keine Abholung, die niemand abgegeben hat',
  zeilenDb.length === 1 && zeilenDb[0].gehenGemeldet === null && zeilenDb[0].gehen === null
    && await vt.seite.locator('[data-tuer="geschehen"]').count() === 0,
  `gehenGemeldet: ${zeilenDb[0]?.gehenGemeldet}`)
check('Sie zeigt den Stand und bietet den Knopf an: „Mia wird abgeholt"',
  /Ist da — seit/.test(await feld.innerText()) && await feld.locator('[data-tuer="ist-weg"]').count() === 1
    && await feld.getAttribute('data-schritt') === 'weg')
await oeffne(vt.seite, TUERSEITE, '[data-tuer="geschehen"]')
zeilenDb = await aufenthalte(mia)
check('GEGENPROBE: Neu AUFGERUFEN (ein Tipp), meldet dieselbe Seite die Abholung',
  zeilenDb[0].gehenGemeldet !== null && zeilenDb[0].gehen === null
    && await vt.seite.locator('[data-tuer="geschehen"]').getAttribute('data-aktion') === 'weg'
    && /Abholung von Mia gemeldet/.test(await vt.seite.locator('[data-tuer="geschehen"]').innerText()),
  `gehenGemeldet: ${zeilenDb[0]?.gehenGemeldet}`)
check('… und sagt dazu: Die Gruppe bestätigt die Abholung — Mia gilt weiter als da',
  /Die Gruppe bestätigt die Abholung/.test(await vt.seite.locator('[data-tuer="geschehen"]').innerText()))
await bild(vt.seite, '2c-tuer-abholung-gemeldet')

console.log('\n=== 2c. Die Bedenkzeit: Wer gerade erst gekommen ist, wird nicht abgemeldet ===')
await leer(mia)
await buche({ kindId: mia, aktion: 'kommen' })
await oeffne(vt.seite, TUERSEITE, `[data-tuer-kind="${mia}"]`)
await vt.seite.waitForTimeout(3000)
zeilenDb = await aufenthalte(mia)
check('Mia ist seit eben da. Ein frischer Tipp meldet KEINE Abholung — die Seite fragt',
  zeilenDb.length === 1 && zeilenDb[0].gehenGemeldet === null
    && await vt.seite.locator('[data-tuer="geschehen"]').count() === 0
    && await feld.getAttribute('data-schritt') === 'fragen' && await feld.locator('[data-tuer="ist-weg"]').count() === 1)
await feld.locator('[data-tuer="ist-weg"]').click()
await vt.seite.waitForSelector('[data-tuer="geschehen"]', { timeout: 15000 }).catch(() => {})
check('GEGENPROBE: Mit dem Knopf geht es — wer sein Kind wirklich gleich wieder mitnimmt, tippt einmal mehr',
  (await aufenthalte(mia))[0].gehenGemeldet !== null
    && await vt.seite.locator('[data-tuer="geschehen"]').getAttribute('data-aktion') === 'weg')

console.log('\n=== 2d. Was sonst kein Tipp ist: im Hintergrund, vorausgeladen ===')
for (const [name, vorab] of [
  ['Im Hintergrund geladen (ein Tab, den niemand ansieht)', () => {
    Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true })
  }],
  ['Vom Browser vorausgeladen', () => {
    Object.defineProperty(document, 'prerendering', { get: () => true, configurable: true })
  }],
  ['Vom Telefon aus dem Speicher zurückgeholt', () => {
    Object.defineProperty(document, 'wasDiscarded', { get: () => true, configurable: true })
  }],
]) {
  await leer(mia)
  const f = await sitzung(MAIL.vater, true, vorab)
  await oeffne(f.seite, TUERSEITE, `[data-tuer-kind="${mia}"]`)
  await f.seite.waitForTimeout(3000)
  check(`${name}: Die Seite meldet nichts — sie zeigt den Knopf`,
    (await aufenthalte(mia)).length === 0 && await f.seite.locator('[data-tuer="geschehen"]').count() === 0
      && await f.seite.locator(`[data-tuer-kind="${mia}"] [data-tuer="ist-da"]`).count() === 1)
  await f.ctx.close()
}
await leer(mia)
const vonFremd = await sitzung(MAIL.vater, true)
// Jemand hat die Adresse des Schilds als Verweis auf eine Seite gesetzt, und
// ein angemeldeter Elternteil klickt darauf.
await vonFremd.seite.goto(`${BASIS}${TUERSEITE}`, { waitUntil: 'domcontentloaded', referer: 'https://beispiel.example/eine-seite' })
await vonFremd.seite.waitForSelector(`[data-tuer-kind="${mia}"]`, { timeout: 30000 }).catch(() => {})
await vonFremd.seite.waitForTimeout(3000)
check('Über einen Verweis auf einer FREMDEN Seite geöffnet: Die Seite meldet nichts — sie zeigt den Knopf',
  await vonFremd.seite.evaluate(() => document.referrer) === 'https://beispiel.example/eine-seite'
    && (await aufenthalte(mia)).length === 0 && await vonFremd.seite.locator('[data-tuer="geschehen"]').count() === 0
    && await vonFremd.seite.locator(`[data-tuer-kind="${mia}"] [data-tuer="ist-da"]`).count() === 1,
  await vonFremd.seite.evaluate(() => document.referrer))
await vonFremd.ctx.close()
await oeffne(vt.seite, TUERSEITE, '[data-tuer="geschehen"]')
check('GEGENPROBE: Derselbe Aufruf ohne diese Umstände meldet', (await aufenthalte(mia)).length === 1)

console.log('\n=== 2d2. Das Fenster für „War ein Versehen": zwei Minuten ===')
await leer(mia)
const uhrFenster = await sitzung(MAIL.vater, true, SCHNELLE_FRISTEN)
await oeffne(uhrFenster.seite, TUERSEITE, '[data-tuer="geschehen"]')
let fristen = await zweiMinutenFristen(uhrFenster.seite)
check('Ausgangslage: Mia ist gemeldet, „War ein Versehen" steht da',
  (await aufenthalte(mia)).length === 1 && await uhrFenster.seite.locator('[data-tuer="versehen"]').isVisible())
check('Die Seite hat dafür EINE Frist gestellt — zwei Minuten, nicht eine und nicht zehn',
  fristen.length === 1 && fristen[0] > 119000 && fristen[0] <= 120000, `${fristen.join(', ')} ms`)
check('GEGENPROBE der Messung: Sie sieht überhaupt lange Fristen — auch fremde zählt sie mit, wenn man sie lässt',
  await uhrFenster.seite.evaluate(() => {
    setTimeout(() => {}, 300000)
    return window.__langeFristen.some(f => f.ms === 300000)
  }))
// Eine Sekunde hier sind zwanzig dort: Bis hierher ist höchstens eine
// Minute der Seite vergangen, nach sechs Sekunden sind es zwei.
check('Nach einer knappen Minute steht es noch da',
  await uhrFenster.seite.locator('[data-tuer="versehen"]').isVisible())
await uhrFenster.seite.waitForSelector('[data-tuer="geschehen"]', { state: 'detached', timeout: 10000 }).catch(() => {})
check('Nach zwei Minuten ist der Kasten weg — nicht nur der Knopf',
  await uhrFenster.seite.locator('[data-tuer="geschehen"]').count() === 0
    && await uhrFenster.seite.locator('[data-tuer="versehen"]').count() === 0)
const feldUhr = uhrFenster.seite.locator(`[data-tuer-kind="${mia}"]`)
check('Die Meldung selbst steht unverändert — und beim Kind lässt sie sich weiter zurücknehmen, solange die Gruppe nicht bestätigt hat',
  (await aufenthalte(mia)).length === 1 && /gemeldet — die Gruppe hat noch nicht bestätigt/.test(await feldUhr.innerText())
    && await feldUhr.locator('[data-tuer="zurueck"]').count() === 1)
await feldUhr.locator('[data-tuer="zurueck"]').click()
await uhrFenster.seite.waitForSelector(`[data-tuer-kind="${mia}"][data-stand="erwartet"]`, { timeout: 15000 }).catch(() => {})
check('GEGENPROBE: „Meldung zurücknehmen" nimmt sie zurück', (await aufenthalte(mia)).length === 0)
await uhrFenster.ctx.close()

console.log('\n=== 2e. Abgemeldet an der Tür: anmelden — und dann geht es weiter ===')
await leer(mia)
const gast = await fenster(true)
await oeffne(gast.seite, TUERSEITE, '[data-tuer="anmelden"]')
t = await text(gast.seite)
check('Ohne Anmeldung zeigt die Seite: Bitte zuerst anmelden — und sonst nichts, auch keinen Namen',
  await gast.seite.locator('[data-tuer="anmelden"]').count() === 1 && !t.includes('Mia') && !t.includes(NAME)
    && !t.includes(g1.name))
check('… und es ist nichts gemeldet', (await aufenthalte(mia)).length === 0)
await gast.seite.locator('[data-tuer="zur-anmeldung"]').click()
await gast.seite.waitForFunction(() => location.pathname.startsWith('/login'), { timeout: 20000 }).catch(() => {})
await einloggen(gast.seite, MAIL.vater)
await gast.seite.waitForSelector('[data-tuer="geschehen"]', { timeout: 30000 }).catch(() => {})
check('Nach dem Anmelden steht der Vater wieder AN DER TÜR — nicht auf „Meine Kinder"',
  pfad(gast.seite) === TUERSEITE)
check('… und Mia ist gemeldet: Der Tipp von eben gilt noch',
  (await aufenthalte(mia)).length === 1 && await gast.seite.locator('[data-tuer="geschehen"]').count() === 1)
await gast.ctx.close()

await leer(mia)
const spaet = await fenster(true)
await oeffne(spaet.seite, TUERSEITE, '[data-tuer="anmelden"]')
// Der Umweg begann vor elf Minuten: Der Tab mit der Anmeldung blieb liegen.
await spaet.seite.evaluate(kennung => {
  sessionStorage.setItem('okun_tuer_tipp', JSON.stringify({ kennung, um: Date.now() - 11 * 60000 }))
}, kG1)
await spaet.seite.locator('[data-tuer="zur-anmeldung"]').click()
await spaet.seite.waitForFunction(() => location.pathname.startsWith('/login'), { timeout: 20000 }).catch(() => {})
await einloggen(spaet.seite, MAIL.vater)
await spaet.seite.waitForSelector(`[data-tuer-kind="${mia}"]`, { timeout: 30000 }).catch(() => {})
await spaet.seite.waitForTimeout(3000)
check('GEGENPROBE: Meldet er sich erst elf Minuten später an, steht er an der Tür — aber die Seite meldet nichts mehr von selbst',
  pfad(spaet.seite) === TUERSEITE && (await aufenthalte(mia)).length === 0
    && await spaet.seite.locator('[data-tuer="geschehen"]').count() === 0
    && await spaet.seite.locator(`[data-tuer-kind="${mia}"] [data-tuer="ist-da"]`).count() === 1)
await spaet.ctx.close()

await leer(mia)
const neuGeladen = await fenster(true)
await oeffne(neuGeladen.seite, TUERSEITE, '[data-tuer="anmelden"]')
// Der Tab bleibt liegen und wird später neu geladen — dann erst die Anmeldung.
await neuGeladen.seite.reload({ waitUntil: 'domcontentloaded' })
await neuGeladen.seite.waitForSelector('[data-tuer="anmelden"]', { timeout: 30000 }).catch(() => {})
await neuGeladen.seite.waitForTimeout(800)
await neuGeladen.seite.locator('[data-tuer="zur-anmeldung"]').click()
await neuGeladen.seite.waitForFunction(() => location.pathname.startsWith('/login'), { timeout: 20000 }).catch(() => {})
await einloggen(neuGeladen.seite, MAIL.vater)
await neuGeladen.seite.waitForSelector(`[data-tuer-kind="${mia}"]`, { timeout: 30000 }).catch(() => {})
await neuGeladen.seite.waitForTimeout(3000)
check('GEGENPROBE: War schon der Aufruf VOR der Anmeldung kein Tipp (der Tab wurde neu geladen), meldet die Seite auch danach nichts',
  pfad(neuGeladen.seite) === TUERSEITE && (await aufenthalte(mia)).length === 0
    && await neuGeladen.seite.locator('[data-tuer="geschehen"]').count() === 0
    && await neuGeladen.seite.locator(`[data-tuer-kind="${mia}"] [data-tuer="ist-da"]`).count() === 1)
await neuGeladen.ctx.close()

console.log('\n=== 2f. Zwei Kinder an derselben Tür, die falsche Tür, kein Elternteil ===')
const mt = await sitzung(MAIL.mutter, true)
await oeffne(mt.seite, TUERSEITE, `[data-tuer-kind="${ben}"]`)
await mt.seite.waitForTimeout(3000)
check('Die Mutter hat ZWEI Kinder an dieser Tür: Die Seite meldet keines von selbst — sie fragt, welches',
  (await aufenthalte(ben)).length === 0 && (await aufenthalte(jona)).length === 0
    && await mt.seite.locator('[data-tuer="geschehen"]').count() === 0
    && await mt.seite.locator('[data-tuer-kind]').count() === 2)
check('Mia steht bei ihr nicht — sie ist nicht ihr Kind',
  !(await text(mt.seite)).includes('Mia'))
// Der Stand vom Server kommt hier absichtlich zwei Sekunden zu spät — so
// zeigt sich, was in der Zwischenzeit beim Kind steht.
let bremse = true
await mt.ctx.route('**/api/eltern/tuer/**', async route => {
  if (bremse) await warte(2000)
  await route.continue().catch(() => {})
})
await mt.seite.locator(`[data-tuer-kind="${ben}"] [data-tuer="ist-da"]`).click()
await mt.seite.waitForSelector('[data-tuer="geschehen"]', { timeout: 15000 }).catch(() => {})
const zwischen = await mt.seite.locator(`[data-tuer-kind="${ben}"] [data-tuer="lage"]`).innerText()
check('Noch bevor der Stand vom Server da ist, steht bei Ben „gemeldet" — nicht mehr „Ist noch nicht da" unter „Ben ist gemeldet"',
  /gemeldet — die Gruppe hat noch nicht bestätigt/.test(zwischen) && !/noch nicht da/.test(zwischen), zwischen)
bremse = false
await mt.seite.waitForSelector(`[data-tuer-kind="${ben}"][data-stand="gemeldet"]`, { timeout: 15000 }).catch(() => {})
check('Sie tippt bei Ben: Ben ist gemeldet — Jona nicht',
  /Ben ist gemeldet/.test(await mt.seite.locator('[data-tuer="geschehen"]').innerText())
    && (await aufenthalte(ben)).length === 1 && (await aufenthalte(jona)).length === 0)
schlecht = await unlesbar(mt.seite)
check('Auch hier: jeder Knopf lesbar, jede Beschriftung in einer Zeile, nichts läuft über',
  schlecht.length === 0 && await ueberbreit(mt.seite) === 0
    && await zeilen(mt.seite.locator(`[data-tuer-kind="${jona}"] [data-tuer="ist-da"]`)) === 1,
  schlecht.join(', '))
await bild(mt.seite, '2f-tuer-zwei-kinder')

const kG2 = (await sende(leitung, '/api/kita/tuerschilder', 'POST', {
  locationId: A_ORT, unitId: g2.id, bezeichnung: `${TUER} ${g2.name}`,
}).then(async a => (await prisma.kitaTuerschild.findUnique({ where: { id: a.body.schild.id } })).kennung))
await oeffne(mt.seite, `/t/${kG2}`, '[data-tuer="kein-kind-hier"]')
t = await text(mt.seite)
check('An der Tür der ANDEREN Gruppe: „An dieser Tür ist keines Ihrer Kinder" — und kein Knopf zum Melden',
  await mt.seite.locator('[data-tuer="kein-kind-hier"]').count() === 1 && t.includes(g2.name)
    && await mt.seite.locator('[data-tuer="ist-da"]').count() === 0 && (await aufenthalte(jona)).length === 0)
await oeffne(mt.seite, '/t/AbCdEfGhIjKlMnOpQrStUv', '[data-tuer="zu"]')
check('Eine Adresse, die es nicht (mehr) gibt: „Dieses Schild ist nicht (mehr) gültig"',
  /nicht \(mehr\) gültig/.test(await mt.seite.locator('[data-tuer="zu"]').innerText()))
await mt.ctx.close()

const fk = await sitzung(MAIL.f, true)
await oeffne(fk.seite, TUERSEITE, '[data-tuer="zu"]')
t = await text(fk.seite)
check('Eine Fachkraft ohne eigenes Kind hält ihr Telefon dran: „Dieses Schild ist für Eltern" — mit dem Weg zur Gruppenliste',
  /Dieses Schild ist für Eltern/.test(t) && !t.includes(NAME)
    && await fk.seite.locator('[data-tuer="zu"] a[href="/employee/gruppe"]').count() === 1)

// ══ 3. Ohne Netz ═══════════════════════════════════════════════════════════
console.log('\n=== 3. Ohne Netz an der Tür ===')
await leer(mia)
// Die Seite liegt im Zwischenspeicher, sobald der Dienst-Arbeiter sie einmal
// ausgeliefert hat. Er übernimmt das Fenster beim ersten Besuch — deshalb
// hier ausdrücklich darauf warten und die Seite danach noch einmal holen.
await vt.seite.evaluate(() => navigator.serviceWorker.ready.then(() => true))
await oeffne(vt.seite, TUERSEITE, '[data-tuer="geschehen"]')
await vt.seite.locator('[data-tuer="versehen"]').click()
await vt.seite.waitForSelector('[data-tuer="hinweis"]', { timeout: 15000 }).catch(() => {})
const imSpeicher = await vt.seite.evaluate(async adresse => {
  const treffer = await caches.match(adresse)
  return { arbeiter: !!navigator.serviceWorker.controller, seite: !!treffer }
}, `${BASIS}${TUERSEITE}`)
check('Ausgangslage: Der Dienst-Arbeiter ist am Werk, die Seite dieser Tür liegt im Zwischenspeicher, Mia ist „erwartet"',
  imSpeicher.arbeiter && imSpeicher.seite && (await aufenthalte(mia)).length === 0, JSON.stringify(imSpeicher))

await vt.ctx.setOffline(true)
await vt.seite.goto(`${BASIS}${TUERSEITE}`, { waitUntil: 'domcontentloaded' }).catch(() => {})
await vt.seite.waitForSelector('[data-tuer="ohne-netz"]', { timeout: 30000 }).catch(() => {})
t = await text(vt.seite)
check('Ohne Netz öffnet sich die Seite trotzdem — und sagt, dass sie den Stand nicht kennt',
  await vt.seite.locator('[data-tuer="ohne-netz"]').count() === 1
    && /nicht zu erreichen/.test(await vt.seite.locator('[data-tuer="ohne-netz-hinweis"]').innerText())
    && /tippen Sie, was zutrifft/.test(t) && !/\boffline\b/i.test(t))
check('Sie kennt Mia noch vom letzten Besuch — nur den Vornamen — und bietet BEIDE Meldungen an',
  await vt.seite.locator(`[data-tuer-kind="${mia}"]`).count() === 1 && t.includes('Mia') && !t.includes(NAME)
    && await vt.seite.locator('[data-tuer="ist-da"]').count() === 1
    && await vt.seite.locator('[data-tuer="ist-weg"]').count() === 1)
check('Von selbst gemeldet oder gemerkt hat sie nichts', (await schlange(vt.seite)).length === 0)
schlecht = await unlesbar(vt.seite)
check('Beide Knöpfe sind lesbar und einzeilig',
  schlecht.length === 0 && await zeilen(vt.seite.locator('[data-tuer="ist-da"]')) === 1
    && await zeilen(vt.seite.locator('[data-tuer="ist-weg"]')) === 1, schlecht.join(', '))
await bild(vt.seite, '3-tuer-ohne-netz')

await vt.seite.locator('[data-tuer="ist-da"]').click()
await vt.seite.waitForSelector('[data-tuer="geschehen"]', { timeout: 15000 }).catch(() => {})
let wartend = await schlange(vt.seite)
t = await vt.seite.locator('[data-tuer="geschehen"]').innerText()
check('Sie tippt „Ist da": gemerkt — und die Seite sagt es, statt so zu tun, als wäre es angekommen',
  /Kein Netz — gemerkt/.test(t) && /wird gesendet, sobald das Telefon wieder Netz hat/.test(t)
    && wartend.length === 1 && wartend[0].art === 'kindmeldung',
  `${wartend.length} in der Warteschlange`)
check('Die ÜBERSCHRIFT heißt „Gemerkt: Mia ist da" — nicht „Mia ist gemeldet"',
  (await vt.seite.locator('[data-tuer="was"]').innerText()).trim() === 'Gemerkt: Mia ist da' && !/ist gemeldet/.test(t),
  await vt.seite.locator('[data-tuer="was"]').innerText())
check('Ein zweites „Ist da" lässt sich nicht merken — der Knopf ist gesperrt; „Wird abgeholt" bleibt frei',
  await vt.seite.locator('[data-tuer="ist-da"]').isDisabled() && !(await vt.seite.locator('[data-tuer="ist-weg"]').isDisabled()))
check('„War ein Versehen" steht auch bei der gemerkten Meldung — sie hat das Telefon ja noch nicht verlassen',
  await vt.seite.locator('[data-tuer="versehen"]').isVisible())
check('Gemerkt ist: welches Kind, welche Meldung, an welchem Schild — und der AUGENBLICK des Tippens',
  wartend[0]?.daten.kindId === mia && wartend[0].daten.aktion === 'da' && wartend[0].daten.tuer === kG1
    && Math.abs(Date.parse(wartend[0].daten.getipptAm) - Date.now()) < 60000,
  JSON.stringify({ ...wartend[0]?.daten, tuer: '<Kennung>' }))
check('In der Datenbank steht noch nichts', (await aufenthalte(mia)).length === 0)
check('Oben auf der Seite steht, dass etwas wartet — auch ohne den Rahmen der Eltern',
  /Meldung an die Kita wartet auf die Übertragung/.test(await text(vt.seite)))
await bild(vt.seite, '3b-tuer-gemerkt')

// Getippt wurde „vor sechs Minuten": So zeigt sich, WELCHE Uhrzeit ankommt.
const getippt = new Date(Date.now() - 6 * 60000)
await vt.seite.evaluate(wann => {
  const s = JSON.parse(localStorage.getItem('okun_warteschlange'))
  s[0].daten.getipptAm = wann
  localStorage.setItem('okun_warteschlange', JSON.stringify(s))
}, getippt.toISOString())
await vt.ctx.setOffline(false)
await vt.seite.waitForFunction(() => JSON.parse(localStorage.getItem('okun_warteschlange') ?? '[]').length === 0,
  { timeout: 45000 }).catch(() => {})
await vt.seite.waitForSelector(`[data-tuer-kind="${mia}"][data-stand="gemeldet"]`, { timeout: 30000 }).catch(() => {})
zeilenDb = await aufenthalte(mia)
check('Das Netz ist zurück: Die Meldung geht VON SELBST hinaus — niemand musste etwas antippen oder öffnen',
  (await schlange(vt.seite)).length === 0 && zeilenDb.length === 1, `${zeilenDb.length} Aufenthalt(e)`)
check('Eingetragen ist die Uhrzeit des TIPPENS, nicht die des Nachreichens — am Schild gemeldet, unbestätigt',
  zeilenDb[0]?.kommen === uhrzeitInBerlin(getippt) && zeilenDb[0].kommenQuelle === 'tuer' && zeilenDb[0].bestaetigtAm === null,
  `getippt ${uhrzeitInBerlin(getippt)} · eingetragen ${zeilenDb[0]?.kommen}`)
t = await text(vt.seite)
check('Die Seite zeigt jetzt den Stand vom Server: gemeldet, die Gruppe hat noch nicht bestätigt',
  await vt.seite.locator('[data-tuer="ohne-netz"]').count() === 0
    && /gemeldet — die Gruppe hat noch nicht bestätigt/.test(await feld.innerText())
    && !/Kein Netz — gemerkt/.test(t))
await bild(vt.seite, '3c-tuer-nachgereicht')

console.log('\n=== 3b. Ohne Netz: Versehen, Unmögliches, Gestriges ===')
await leer(mia)
await vt.ctx.setOffline(true)
await vt.seite.goto(`${BASIS}${TUERSEITE}`, { waitUntil: 'domcontentloaded' }).catch(() => {})
await vt.seite.waitForSelector('[data-tuer="ohne-netz"]', { timeout: 30000 }).catch(() => {})
await vt.seite.locator('[data-tuer="ist-da"]').click()
await vt.seite.waitForSelector('[data-tuer="versehen"]', { timeout: 15000 }).catch(() => {})
await vt.seite.locator('[data-tuer="versehen"]').click()
await vt.seite.waitForSelector('[data-tuer="hinweis"]', { timeout: 15000 }).catch(() => {})
check('„War ein Versehen" ohne Netz: Die Meldung verlässt das Telefon gar nicht erst',
  (await schlange(vt.seite)).length === 0
    && /es wurde nichts gesendet/.test(await vt.seite.locator('[data-tuer="hinweis"]').innerText()))
await vt.ctx.setOffline(false)
await vt.seite.waitForSelector(`[data-tuer-kind="${mia}"][data-stand]`, { timeout: 30000 }).catch(() => {})
await vt.seite.waitForTimeout(2500)
check('… auch nicht, wenn das Netz zurückkommt', (await aufenthalte(mia)).length === 0)

await vt.ctx.setOffline(true)
await vt.seite.goto(`${BASIS}${TUERSEITE}`, { waitUntil: 'domcontentloaded' }).catch(() => {})
await vt.seite.waitForSelector('[data-tuer="ohne-netz"]', { timeout: 30000 }).catch(() => {})
await vt.seite.locator('[data-tuer="ist-weg"]').click()
await vt.seite.waitForSelector('[data-tuer="geschehen"]', { timeout: 15000 }).catch(() => {})
check('Ohne Netz „Wird abgeholt" getippt — obwohl Mia gar nicht da ist: gemerkt wird es (die Seite kennt den Stand ja nicht)',
  (await schlange(vt.seite)).length === 1 && (await schlange(vt.seite))[0].daten.aktion === 'weg')
await vt.ctx.setOffline(false)
await vt.seite.waitForFunction(() => JSON.parse(localStorage.getItem('okun_warteschlange') ?? '[]').length === 0,
  { timeout: 45000 }).catch(() => {})
await vt.seite.waitForTimeout(1500)
t = await text(vt.seite)
check('Zurück im Netz weist der Server sie ab — und das steht ROT da, mit dem Grund; nichts verschwindet still',
  /Nicht übernommen: Das Kind ist heute nicht als anwesend gemeldet/.test(t) && (await aufenthalte(mia)).length === 0,
  t.match(/Nicht übernommen[^\n]*/)?.[0] ?? 'kein Hinweis')
check('Die grüne Erfolgsmeldung steht dabei NICHT', !/Eintrag übertragen/.test(t))
await vt.seite.reload({ waitUntil: 'domcontentloaded' })
await vt.seite.waitForSelector(`[data-tuer-kind="${mia}"]`, { timeout: 30000 }).catch(() => {})
await vt.seite.waitForTimeout(1500)
check('Der rote Hinweis übersteht ein NEULADEN der Seite — er bleibt, bis ihn jemand wegklickt',
  /Nicht übernommen: Das Kind ist heute nicht als anwesend gemeldet/.test(await text(vt.seite)))
await bild(vt.seite, '3d-tuer-nicht-uebernommen')
await vt.seite.getByRole('button', { name: 'OK', exact: true }).click()
await vt.seite.waitForTimeout(500)
const nachOk = await text(vt.seite)
await vt.seite.reload({ waitUntil: 'domcontentloaded' })
await vt.seite.waitForSelector(`[data-tuer-kind="${mia}"]`, { timeout: 30000 }).catch(() => {})
await vt.seite.waitForTimeout(1500)
check('GEGENPROBE: Mit „OK" weggeklickt, ist er weg — auch nach dem nächsten Neuladen',
  !/Nicht übernommen/.test(nachOk) && !/Nicht übernommen/.test(await text(vt.seite)))

// Eine Meldung von gestern, die noch im Telefon lag.
await vt.seite.evaluate(({ kindId, tuer, wann }) => {
  localStorage.setItem('okun_warteschlange', JSON.stringify([{
    id: 'pruefung-gestern', art: 'kindmeldung', pfad: '/api/eltern/meldung', methode: 'POST',
    daten: { kindId, aktion: 'da', tuer, getipptAm: wann }, erzeugtAm: wann, versuche: 0,
  }]))
  window.dispatchEvent(new Event('online'))
}, { kindId: mia, tuer: kG1, wann: new Date(Date.now() - 86400000).toISOString() })
await vt.seite.waitForFunction(() => JSON.parse(localStorage.getItem('okun_warteschlange') ?? '[]').length === 0,
  { timeout: 45000 }).catch(() => {})
await vt.seite.waitForTimeout(1500)
t = await text(vt.seite)
check('Eine Meldung von GESTERN, die noch im Telefon lag: abgewiesen, mit Begründung — nicht als heute eingetragen',
  /Nicht übernommen: Diese Meldung stammt nicht von heute/.test(t) && (await aufenthalte(mia)).length === 0,
  t.match(/Nicht übernommen: Diese[^\n]*/)?.[0] ?? `kein Hinweis · Schlange: ${JSON.stringify(await schlange(vt.seite)).slice(0, 160)}`)
await vt.seite.getByRole('button', { name: 'OK', exact: true }).click().catch(() => {})

console.log('\n=== 3b2. Eine GEMERKTE Meldung hat kein Zwei-Minuten-Fenster ===')
await leer(mia)
const uhrOhne = await sitzung(MAIL.vater, true, SCHNELLE_FRISTEN)
// Zweimal mit Netz: beim ersten Besuch übernimmt der Dienst-Arbeiter das
// Fenster, beim zweiten legt er die Seite in den Zwischenspeicher.
await oeffne(uhrOhne.seite, TUERSEITE, `[data-tuer-kind="${mia}"]`)
await uhrOhne.seite.evaluate(() => navigator.serviceWorker.ready.then(() => true))
await oeffne(uhrOhne.seite, TUERSEITE, `[data-tuer-kind="${mia}"]`)
await leer(mia)
await uhrOhne.ctx.setOffline(true)
await uhrOhne.seite.goto(`${BASIS}${TUERSEITE}`, { waitUntil: 'domcontentloaded' }).catch(() => {})
await uhrOhne.seite.waitForSelector('[data-tuer="ohne-netz"]', { timeout: 30000 }).catch(() => {})
await uhrOhne.seite.locator('[data-tuer="ist-da"]').click()
await uhrOhne.seite.waitForSelector('[data-tuer="versehen"]', { timeout: 20000 }).catch(() => {})
check('Ausgangslage: ohne Netz getippt, gemerkt, „War ein Versehen" steht da',
  (await schlange(uhrOhne.seite)).length === 1 && await uhrOhne.seite.locator('[data-tuer="versehen"]').isVisible())
await uhrOhne.seite.waitForTimeout(9000)   // neun Sekunden hier wären drei Minuten dort
check('Die Seite hat dafür KEINE Frist gestellt — und „drei Minuten" später steht der Knopf noch da',
  (await zweiMinutenFristen(uhrOhne.seite)).length === 0
    && await uhrOhne.seite.locator('[data-tuer="versehen"]').isVisible() && (await schlange(uhrOhne.seite)).length === 1,
  `Fristen: ${(await zweiMinutenFristen(uhrOhne.seite)).join(', ') || 'keine'}`)
await uhrOhne.seite.locator('[data-tuer="versehen"]').click()
await uhrOhne.seite.waitForSelector('[data-tuer="hinweis"]', { timeout: 15000 }).catch(() => {})
check('… und nimmt die Meldung aus dem Telefon', (await schlange(uhrOhne.seite)).length === 0)
await uhrOhne.ctx.close()
await leer(mia)

console.log('\n=== 3c. Eine Anfrage, die hängt ===')
await oeffne(vt.seite, TUERSEITE, '[data-tuer="geschehen"]')
await vt.seite.locator('[data-tuer="versehen"]').click()
await vt.seite.waitForSelector('[data-tuer="hinweis"]', { timeout: 15000 }).catch(() => {})
check('Ausgangslage: Netz da, Mia „erwartet", nichts wartet',
  (await aufenthalte(mia)).length === 0 && (await schlange(vt.seite)).length === 0)
// Die Meldung kommt nie an und nie zurück — das „fast kein Netz" einer Garderobe.
let haengt = true
await vt.ctx.route('**/api/eltern/meldung', route => (haengt ? undefined : route.continue()))
const beginn = Date.now()
await feld.locator('[data-tuer="ist-da"]').click()
await vt.seite.waitForSelector('[data-tuer="geschehen"]', { timeout: 20000 }).catch(() => {})
const dauer = (Date.now() - beginn) / 1000
check('Nach acht Sekunden gilt sie als nicht angekommen: gemerkt, statt ewig zu drehen',
  dauer >= 7.5 && dauer < 13 && (await schlange(vt.seite)).length === 1
    && /Kein Netz — gemerkt/.test(await vt.seite.locator('[data-tuer="geschehen"]').innerText()),
  `${dauer.toFixed(1)} s`)
haengt = false
await vt.ctx.unroute('**/api/eltern/meldung')
await vt.seite.evaluate(() => window.dispatchEvent(new Event('online')))
await vt.seite.waitForFunction(() => JSON.parse(localStorage.getItem('okun_warteschlange') ?? '[]').length === 0,
  { timeout: 45000 }).catch(() => {})
check('GEGENPROBE: Sobald die Leitung wieder trägt, kommt genau EINE Meldung an',
  (await aufenthalte(mia)).length === 1 && (await schlange(vt.seite)).length === 0)

console.log('\n=== 3d. „Meine Kinder" ohne Netz ===')
await leer(mia)
await oeffne(vt.seite, '/eltern', '[data-eltern="ist-da"]')
check('Ausgangslage: „Meine Kinder" mit Netz — Mia ist „erwartet", der Knopf „Ist angekommen" steht da',
  await vt.seite.locator('[data-eltern="kinder"]').count() === 1 && await vt.seite.locator('[data-eltern="ist-da"]').count() === 1)
check('GEGENPROBE zum Reiter: Hier leuchtet „Meine Kinder"',
  (await vt.seite.locator('nav[aria-label="Eltern-Bereich"] [aria-current="page"]').innerText()).trim() === 'Meine Kinder')
await vt.ctx.setOffline(true)
// Der Blick aufs Telefon in der Garderobe: Die Seite kommt in den Vordergrund
// und holt den Stand neu — ohne Netz.
await vt.seite.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
await vt.seite.waitForSelector('[data-eltern="ohne-netz"]', { timeout: 20000 }).catch(() => {})
t = await text(vt.seite)
check('Das Netz ist weg, die Seite holt den Stand neu: KEINE Fehlerseite — die Knöpfe bleiben',
  await vt.seite.locator('[data-eltern="ohne-netz"]').count() === 1 && await vt.seite.locator('[data-eltern="zu"]').count() === 0
    && await vt.seite.locator('[data-eltern="ist-da"]').count() === 1 && await vt.seite.locator('[data-eltern="ist-weg"]').count() === 1)
check('Sie sagt, was los ist — in einem Satz, nicht mit dem Wort „offline"',
  /nicht zu erreichen/.test(t) && /tippen Sie, was zutrifft/.test(t) && !/\boffline\b/i.test(t))
check('Was Netz braucht, steht nicht mehr da: kein Abmelden, keine Abholpersonen — mit dem Grund dazu',
  await vt.seite.locator('[data-eltern="abmelden"]').count() === 0 && await vt.seite.locator('[data-eltern="abholer-hinzu"]').count() === 0
    && /geht erst wieder mit Netz/.test(t))
schlecht = await unlesbar(vt.seite)
check('Beide Knöpfe lesbar und einzeilig, nichts läuft über',
  schlecht.length === 0 && await ueberbreit(vt.seite) === 0
    && await zeilen(vt.seite.locator('[data-eltern="ist-da"]')) === 1 && await zeilen(vt.seite.locator('[data-eltern="ist-weg"]')) === 1,
  schlecht.join(', '))

await vt.seite.locator('[data-eltern="ist-da"]').click()
await vt.seite.waitForSelector('[data-eltern="gemerkt"]', { timeout: 20000 }).catch(() => {})
wartend = await schlange(vt.seite)
t = await vt.seite.locator('[data-eltern="gemerkt"]').innerText().catch(() => '')
check('Sie tippt „Ist da": gemerkt — beim Kind steht es, mit Uhrzeit',
  /Gemerkt um \d{2}:\d{2}: ist da/.test(t) && /Wird gesendet, sobald das Telefon wieder Netz hat/.test(t)
    && wartend.length === 1 && wartend[0].daten.kindId === mia && wartend[0].daten.aktion === 'da'
    && wartend[0].daten.tuer === undefined && !!wartend[0].daten.getipptAm,
  t.split('\n')[0])
check('Ein zweites „Ist da" gibt es nicht — der Knopf ist gesperrt, solange die Meldung wartet',
  await vt.seite.locator('[data-eltern="ist-da"]').isDisabled() && !(await vt.seite.locator('[data-eltern="ist-weg"]').isDisabled()))
schlecht = await unlesbar(vt.seite)
check('Auch „Doch nicht" ist lesbar — helle Schrift auf dunklem Grund',
  schlecht.length === 0 && await vt.seite.locator('[data-eltern="gemerkt-zurueck"]').isVisible(), schlecht.join(', '))
await bild(vt.seite, '3e-meine-kinder-ohne-netz')
await vt.seite.locator('[data-eltern="gemerkt-zurueck"]').click()
await vt.seite.waitForFunction(() => !document.querySelector('[data-eltern="gemerkt"]'), { timeout: 10000 }).catch(() => {})
check('„Doch nicht": Die Meldung ist aus dem Telefon — und „Ist da" wieder frei',
  (await schlange(vt.seite)).length === 0 && !(await vt.seite.locator('[data-eltern="ist-da"]').isDisabled()))

await vt.seite.locator('[data-eltern="ist-da"]').click()
await vt.seite.waitForSelector('[data-eltern="gemerkt"]', { timeout: 20000 }).catch(() => {})
const getippt2 = new Date(Date.now() - 6 * 60000)
await vt.seite.evaluate(wann => {
  const s = JSON.parse(localStorage.getItem('okun_warteschlange'))
  s[0].daten.getipptAm = wann
  localStorage.setItem('okun_warteschlange', JSON.stringify(s))
}, getippt2.toISOString())
await vt.ctx.setOffline(false)
await vt.seite.waitForSelector('[data-eltern="kinder"]', { timeout: 45000 }).catch(() => {})
await vt.seite.waitForFunction(() => JSON.parse(localStorage.getItem('okun_warteschlange') ?? '[]').length === 0,
  { timeout: 45000 }).catch(() => {})
await vt.seite.waitForSelector('[data-eltern="meldung-zurueck"]', { timeout: 30000 }).catch(() => {})
zeilenDb = await aufenthalte(mia)
check('Das Netz ist zurück: Die Meldung geht von selbst hinaus — mit der Uhrzeit des Tippens, als Meldung der Eltern',
  zeilenDb.length === 1 && zeilenDb[0].kommen === uhrzeitInBerlin(getippt2) && zeilenDb[0].kommenQuelle === 'eltern'
    && zeilenDb[0].bestaetigtAm === null,
  `getippt ${uhrzeitInBerlin(getippt2)} · eingetragen ${zeilenDb[0]?.kommen}`)
check('… und die Seite zeigt wieder den Stand vom Server: gemeldet, mit „Meldung zurücknehmen"',
  await vt.seite.locator('[data-eltern="ohne-netz"]').count() === 0
    && await vt.seite.locator('[data-eltern="meldung-zurueck"]').count() === 1)

await leer(mia)
await vt.ctx.setOffline(true)
await vt.seite.goto(`${BASIS}/eltern`, { waitUntil: 'domcontentloaded' }).catch(() => {})
await vt.seite.waitForSelector('[data-eltern="ohne-netz"]', { timeout: 30000 }).catch(() => {})
t = await text(vt.seite)
check('Ohne Netz GEÖFFNET (die Seite kommt aus dem Zwischenspeicher): keine Anmeldeseite — „Meine Kinder" steht da',
  pfad(vt.seite) === '/eltern' && await vt.seite.locator('[data-eltern="ohne-netz"]').count() === 1)
check('Das Telefon kennt Mia noch — nur den Vornamen',
  await vt.seite.locator(`[data-eltern-kind="${mia}"]`).count() === 1 && t.includes('Mia') && !t.includes(NAME))
await vt.seite.locator('[data-eltern="ist-da"]').click()
await vt.seite.waitForSelector('[data-eltern="gemerkt"]', { timeout: 20000 }).catch(() => {})
check('Auch so lässt sich melden: gemerkt', (await schlange(vt.seite)).length === 1 && (await aufenthalte(mia)).length === 0)
await vt.ctx.setOffline(false)
await vt.seite.waitForFunction(() => JSON.parse(localStorage.getItem('okun_warteschlange') ?? '[]').length === 0,
  { timeout: 45000 }).catch(() => {})
await vt.seite.waitForSelector('[data-eltern="meldung-zurueck"]', { timeout: 30000 }).catch(() => {})
check('… und mit dem Netz kommt sie an: Mia ist gemeldet, die Seite steht wieder im gewohnten Rahmen',
  (await aufenthalte(mia)).length === 1 && await vt.seite.locator('[data-eltern="kinder"]').count() === 1
    && (await vt.seite.locator('[data-eltern="einrichtung"]').innerText()).trim().length > 0)
const fremder = await fenster(true)
await oeffne(fremder.seite, '/eltern', 'input[type="email"]')
check('GEGENPROBE: MIT Netz und ohne Anmeldung führt „Meine Kinder" weiter zur Anmeldung — die Ausnahme gilt nur ohne Netz',
  pfad(fremder.seite) === '/login')
await fremder.ctx.close()

// ══ 4. Die Fachkraft ═══════════════════════════════════════════════════════
console.log('\n=== 4. Bei der Fachkraft: an der Tür gemeldet, Abholung gemeldet ===')
// Nur Mia ist im Spiel: Bens Meldung von oben stünde sonst mit unter „gemeldet".
await leer(ben)
await leer(mia)
await sende(vaterKeks, '/api/eltern/meldung', 'POST', { kindId: mia, aktion: 'da', tuer: kG1 })
await oeffne(fk.seite, '/employee/gruppe', '[data-kita="liste"]')
const abschnitt = name => fk.seite.locator(`[data-abschnitt="${name}"]`)
const reiheMia = fk.seite.locator(`[data-kind="${mia}"]`)
check('Mia steht ganz oben unter „gemeldet" — mit dem Vermerk, dass an der TÜR gemeldet wurde',
  await fk.seite.locator('[data-abschnitt]').first().getAttribute('data-abschnitt') === 'gemeldet'
    && /an der Tür gemeldet — noch nicht bestätigt/.test(await reiheMia.innerText()),
  (await reiheMia.innerText()).split('\n').slice(0, 2).join(' · '))
await reiheMia.locator('[data-kita="eltern-bestaetigen"]').click()
await fk.seite.waitForSelector(`[data-kind="${mia}"][data-stand="da"]`, { timeout: 15000 }).catch(() => {})
await prisma.kindAufenthalt.updateMany({ where: { kindId: mia, datum: tag }, data: { kommen: vor12 } })

// Der Vater meldet die Abholung — über „Meine Kinder", ohne Schild.
await oeffne(vt.seite, '/eltern', `[data-eltern="ist-weg"]`)
check('In „Meine Kinder" steht bei einem anwesenden Kind: „Wird jetzt abgeholt"',
  await vt.seite.locator('[data-eltern="ist-weg"]').count() === 1
    && await zeilen(vt.seite.locator('[data-eltern="ist-weg"]')) === 1)
await vt.seite.locator('[data-eltern="ist-weg"]').click()
await vt.seite.waitForSelector('[data-eltern="abholung-zurueck"]', { timeout: 15000 }).catch(() => {})
t = await text(vt.seite)
zeilenDb = await aufenthalte(mia)
check('Der Vater tippt: Die Abholung ist gemeldet — und die Seite sagt, dass die Gruppe sie noch bestätigt',
  zeilenDb[0].gehenGemeldet !== null && zeilenDb[0].gehen === null
    && new RegExp(`Abholung um ${zeilenDb[0].gehenGemeldet} gemeldet — die Gruppe bestätigt noch`).test(t))
schlecht = await unlesbar(vt.seite)
check('Jeder Knopf der Seite bleibt lesbar', schlecht.length === 0, schlecht.join(', '))
await bild(vt.seite, '4-eltern-abholung-gemeldet')

await oeffne(fk.seite, '/employee/gruppe', '[data-abschnitt="abholung"]')
check('Bei der Fachkraft rückt Mia nach ganz oben: „Abholung gemeldet" — über „Noch nicht da" und „Da"',
  await fk.seite.locator('[data-abschnitt]').first().getAttribute('data-abschnitt') === 'abholung'
    && await abschnitt('abholung').locator(`[data-kind="${mia}"]`).count() === 1
    && await abschnitt('da').locator(`[data-kind="${mia}"]`).count() === 0,
  (await fk.seite.locator('[data-abschnitt]').evaluateAll(e => e.map(x => x.getAttribute('data-abschnitt')))).join(' → '))
t = await reiheMia.innerText()
check('… mit Uhrzeit und dem Namen dessen, der nach eigener Angabe abholt',
  new RegExp(`Abholung um ${zeilenDb[0].gehenGemeldet} gemeldet — von ${VATER}`).test(t), t.split('\n').slice(0, 2).join(' · '))
check('Mia zählt weiter als DA — eine gemeldete Abholung ist keine',
  (await fk.seite.locator('[data-kita="zahl-da"]').innerText()).trim() === '1'
    && await reiheMia.getAttribute('data-stand') === 'da')
check('Zwei Antworten, beide ein Tipp: „Noch da" und „Abgeholt" — der Name ist ganz zu lesen',
  await reiheMia.locator('[data-kita="abholung-ablehnen"]').count() === 1
    && await reiheMia.locator('[data-kita="abholung-bestaetigen"]').count() === 1
    && !(await abgeschnitten(reiheMia.locator('[data-kita="kindname"]')))
    && await zeilen(reiheMia.locator('[data-kita="abholung-bestaetigen"]')) === 1)
schlecht = await unlesbar(fk.seite, '[data-kita="liste"]')
check('Jeder Knopf der Liste hebt sich vom Grund ab', schlecht.length === 0, schlecht.join(', '))
check('Durchzählen geht erst, wenn das geklärt ist',
  await fk.seite.locator('[data-kita="bestaetigen"]').isDisabled()
    && /Abholung gemeldet und noch nicht bestätigt/.test(await fk.seite.locator('[data-kita="erst-klaeren"]').innerText()))
await bild(fk.seite, '4b-fachkraft-abholung-gemeldet')

await oeffne(lt.seite, '/admin/kita', '[data-kita="summe-hinweis"]')
check('Auch die Leitung sieht es unter „Heute": eine Abholung gemeldet, noch nicht bestätigt — und an der Gruppe steht es dran',
  /^1 Abholung gemeldet, von der Gruppe noch nicht bestätigt$/.test(await lt.seite.locator('[data-kita="summe-hinweis"]').innerText().catch(() => ''))
    && await lt.seite.locator('[data-kita="gruppe-abholung"]').count() === 1
    && (await lt.seite.locator('[data-kita="gruppe-abholung"]').innerText()).trim() === '1 Abholung gemeldet',
  await lt.seite.locator('[data-kita="summe-hinweis"]').innerText().catch(() => 'kein Hinweis'))
check('… und oben zählt Mia weiter unter „da"',
  (await lt.seite.locator('[data-kita="summe-da"]').innerText()).trim() === '1')
await bild(lt.seite, '4b2-leitung-heute-abholung')

await reiheMia.locator('[data-kita="abholung-ablehnen"]').click()
await fk.seite.waitForFunction(id => !document.querySelector(`[data-abschnitt="abholung"] [data-kind="${id}"]`),
  mia, { timeout: 15000 }).catch(() => {})
zeilenDb = await aufenthalte(mia)
check('„Noch da": Mia steht wieder unter „Da", die Meldung ist weg',
  await abschnitt('da').locator(`[data-kind="${mia}"]`).count() === 1
    && zeilenDb[0].gehenGemeldet === null && zeilenDb[0].gehen === null)
await oeffne(lt.seite, '/admin/kita', '[data-kita="summe-da"]')
check('GEGENPROBE: Bei der Leitung ist der Vermerk damit verschwunden',
  await lt.seite.locator('[data-kita="gruppe-abholung"]').count() === 0
    && !/Abholung gemeldet/.test(await lt.seite.locator('[data-kita="summe-hinweis"]').innerText().catch(() => '')))

await sende(vaterKeks, '/api/eltern/meldung', 'POST', { kindId: mia, aktion: 'weg' })
await oeffne(fk.seite, '/employee/gruppe', '[data-abschnitt="abholung"]')
await reiheMia.locator('[data-kita="abholung-bestaetigen"]').click()
await fk.seite.waitForSelector(`[data-kind="${mia}"][data-stand="gegangen"]`, { timeout: 15000 }).catch(() => {})
zeilenDb = await aufenthalte(mia)
check('„Abgeholt": Mia ist gegangen — abgeholt vom Vater, namentlich',
  zeilenDb[0].gehen !== null && zeilenDb[0].abgeholtVonKontaktId === vaterMia
    && new RegExp(`abgeholt von ${VATER}`).test(await reiheMia.innerText()))

console.log('\n=== 4b. Abmelden: Das Telefon vergisst die Kinder ===')
const gemerktVorher = await vt.seite.evaluate(() => Object.keys(localStorage).filter(k => k === 'okun_eltern_kinder' || k.startsWith('okun_tuer_')))
check('Ausgangslage: Das Telefon des Vaters hat sich Mia gemerkt — für „Meine Kinder" und für die Tür',
  gemerktVorher.includes('okun_eltern_kinder') && gemerktVorher.includes(`okun_tuer_${kG1}`), gemerktVorher.map(k => k.replace(kG1, '<Kennung>')).join(', '))
await oeffne(vt.seite, '/eltern/konto', '[data-eltern="abmelden-konto"]')
check('GEGENPROBE zum Reiter: Auf der Kontoseite leuchtet „Konto"',
  (await vt.seite.locator('nav[aria-label="Eltern-Bereich"] [aria-current="page"]').innerText()).trim() === 'Konto')
await vt.seite.locator('[data-eltern="abmelden-konto"]').click()
await vt.seite.waitForFunction(() => location.pathname.startsWith('/login'), { timeout: 20000 }).catch(() => {})
const gemerktNachher = await vt.seite.evaluate(() => Object.keys(localStorage).filter(k => k === 'okun_eltern_kinder' || k.startsWith('okun_tuer_')))
check('Nach dem Abmelden ist davon nichts mehr da',
  pfad(vt.seite) === '/login' && gemerktNachher.length === 0, gemerktNachher.join(', ') || 'nichts')
await vt.ctx.close()

console.log('\n=== 4c. Gemeldet — und dann die Berechtigung entzogen ===')
await buche({ kindId: mia, aktion: 'kommen' })
await sende(vaterKeks, '/api/eltern/meldung', 'POST', { kindId: mia, aktion: 'weg' })
await sende(leitung, `/api/kita/kontakte/${vaterMia}`, 'PATCH', { aktion: 'widerrufen' })
await oeffne(fk.seite, '/employee/gruppe', '[data-abschnitt="abholung"]')
t = await reiheMia.innerText()
check('Die Meldung des Vaters steht weiter da — jetzt mit einer roten Zeile: darf heute NICHT abholen',
  new RegExp(`von ${VATER}`).test(t) && await reiheMia.locator('[data-kita="nicht-uebergeben"]').count() === 1
    && /darf heute NICHT abholen/.test(await reiheMia.locator('[data-kita="nicht-uebergeben"]').innerText()))
const rot = await reiheMia.locator('[data-kita="nicht-uebergeben"]').evaluate(el => getComputedStyle(el).color)
check('… wirklich rot, und nicht abgeschnitten',
  /rgb\((1[5-9]\d|2\d\d), \d{1,2}, \d{1,2}\)/.test(rot)
    && !(await abgeschnitten(reiheMia.locator('[data-kita="nicht-uebergeben"] span'))), rot)
check('„Abgeholt" gibt es in dieser Zeile NICHT — nur „Noch da"',
  await reiheMia.locator('[data-kita="abholung-bestaetigen"]').count() === 0
    && await reiheMia.locator('[data-kita="abholung-ablehnen"]').count() === 1)
await bild(fk.seite, '4c-fachkraft-nicht-uebergeben')
await reiheMia.locator('button').first().click()
await fk.seite.waitForSelector('[data-kita="kindblatt"]', { timeout: 15000 }).catch(() => {})
const kindblatt = fk.seite.locator('[data-kita="kindblatt"]')
t = await kindblatt.innerText()
check('Auf dem Blatt des Kindes dasselbe: der Hinweis in Rot, kein „Abgeholt" in der Meldung',
  await kindblatt.locator('[data-kita="abholmeldung"] [data-kita="nicht-uebergeben"]').count() === 1
    && !/Abgeholt/.test(await kindblatt.locator('[data-kita="abholmeldung"]').innerText())
    && /Die Berechtigung wurde inzwischen entzogen/.test(t))
check('… und dort steht NICHT mehr „das zählt erst, wenn es jemand bestätigt" — bestätigen lässt es sich ja nicht',
  !/Das zählt erst/.test(await kindblatt.locator('[data-kita="abholmeldung"]').innerText()))
await fk.seite.waitForTimeout(700)   // die Einblendung des Blatts abwarten — sonst zeigt das Foto zwei Seiten übereinander
check('Darunter steht, wer abholen DARF — die Großmutter; der Vater steht nicht mehr dabei',
  await kindblatt.locator('[data-kita="abholer"]').count() === 1
    && /Gerda Browseroma/.test(await kindblatt.locator('[data-kita="abholer"]').first().innerText())
    && !new RegExp(VATER).test(await kindblatt.locator('[data-kita="abholer"]').first().innerText()))
await bild(fk.seite, '4d-fachkraft-kindblatt-entzogen')
await kindblatt.locator('[data-kita="abholer"]').first().click()
await fk.seite.waitForSelector(`[data-kind="${mia}"][data-stand="gegangen"]`, { timeout: 15000 }).catch(() => {})
zeilenDb = await aufenthalte(mia)
const letzter = zeilenDb[zeilenDb.length - 1]
check('GEGENPROBE: An die Großmutter wird übergeben — die Meldung des Vaters ist damit erledigt',
  letzter.gehen !== null && letzter.abgeholtVonKontaktId !== vaterMia && letzter.abgeholtVonKontaktId !== null
    && letzter.gehenGemeldet === null)
await fk.ctx.close()

// ══ 5. Abschalten ══════════════════════════════════════════════════════════
console.log('\n=== 5. Die Leitung schaltet ein Schild ab ===')
await oeffne(lt.seite, '/admin/kita', '[data-kita-reiter="einstellungen"]')
await lt.seite.locator('[data-kita-reiter="einstellungen"]').click()
await lt.seite.waitForSelector(`[data-tuerschild="${sG1}"]`, { timeout: 30000 }).catch(() => {})
await reihe.locator('[data-kita="schild-schalten"]').click()
await lt.seite.waitForSelector(`[data-tuerschild="${sG1}"][data-aktiv="0"]`, { timeout: 15000 }).catch(() => {})
t = await reihe.innerText()
check('Abgeschaltet steht es weiter in der Liste — als „abgeschaltet", ohne Blatt und ohne „kopieren"',
  /abgeschaltet/.test(t) && /Wieder einschalten/.test(t)
    && await reihe.locator('[data-kita="schild-blatt"]').count() === 0
    && await reihe.locator('[data-kita="schild-kopieren"]').count() === 0
    && (await prisma.kitaTuerschild.findUnique({ where: { id: sG1 } })).aktiv === false)
const mt2 = await sitzung(MAIL.mutter, true)
await oeffne(mt2.seite, TUERSEITE, '[data-tuer="zu"]')
check('Wer jetzt sein Telefon dranhält, liest: „Dieses Schild ist nicht (mehr) gültig" — und es wird nichts gemeldet',
  /nicht \(mehr\) gültig/.test(await mt2.seite.locator('[data-tuer="zu"]').innerText())
    && await mt2.seite.locator('[data-tuer="ist-da"]').count() === 0)
await reihe.locator('[data-kita="schild-schalten"]').click()
await lt.seite.waitForSelector(`[data-tuerschild="${sG1}"][data-aktiv="1"]`, { timeout: 15000 }).catch(() => {})
let gefragt = ''
lt.seite.once('dialog', d => { gefragt = d.message(); d.accept() })
await reihe.locator('[data-kita="schild-erneuern"]').click()
await lt.seite.waitForFunction(() => /Erneuert/.test(document.body.innerText), { timeout: 15000 }).catch(() => {})
const kNeu = (await prisma.kitaTuerschild.findUnique({ where: { id: sG1 } })).kennung
check('„Erneuern" fragt vorher nach — und sagt, dass Aufkleber und Ausdruck ersetzt werden müssen',
  /alte Aufkleber und der alte Ausdruck führen danach zu nichts mehr/.test(gefragt) && kNeu !== kG1,
  gefragt.slice(0, 90))
await oeffne(mt2.seite, TUERSEITE, '[data-tuer="zu"]')
check('Die ALTE Adresse führt danach zu nichts mehr',
  /nicht \(mehr\) gültig/.test(await mt2.seite.locator('[data-tuer="zu"]').innerText()))
await oeffne(mt2.seite, `/t/${kNeu}`, '[data-tuer-kind]')
check('GEGENPROBE: Die neue öffnet die Tür', await mt2.seite.locator('[data-tuer-kind]').count() === 2)
await mt2.ctx.close()
await lt.ctx.close()

check('In keinem Fenster dieser Prüfung ist das Programm der Seite mit einer Ausnahme abgebrochen',
  ausnahmen.length === 0, ausnahmen.slice(0, 3).join(' · '))
check('… und die Schnittstelle hat nie mit einem Serverfehler (5xx) geantwortet',
  serverfehler.length === 0, Array.from(new Set(serverfehler)).slice(0, 4).join(' · '))

// ══ Aufräumen ══════════════════════════════════════════════════════════════
await browser.close()
await endzustand()
check('Am Ende ist die Edition aus und nichts von dieser Prüfung mehr da',
  (await prisma.customer.findUnique({ where: { id: A } })).kitaEdition === false
    && await prisma.kind.count({ where: { nachname: NAME } }) === 0
    && await prisma.kitaTuerschild.count({ where: { customerId: A } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)
await prisma.$disconnect()

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
process.exit(fail > 0 ? 1 : 0)
