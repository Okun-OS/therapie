// Nachweis (Browser) §351: der feste Heimweg und die Geburtstage — in der Akte,
// in der Gruppenliste, in der Übersicht der Leitung und bei den Eltern.
//
//     node pruefungen/browser/kita-heimweg.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `am-kita-heimweg` NICHT ZEIGEN KANN
// Die Regeln und die Schnittstellen sind dort bewiesen. Hier geht es um das,
// was ein Mensch auf dem Bildschirm vorfindet — mit einem echten Browser:
//
//   • Die Leitung trägt in der Akte einen Heimweg ein; die Zeilen sind die
//     Betreuungstage des Kindes; unter den Zeilen steht in Worten, was nach
//     dem Speichern gilt; ein Tag ohne Haken gilt nicht mehr; eine Eingabe,
//     die nicht geht, bleibt mit ihrem Grund stehen.
//   • §357 Ändert sich der Heimweg, WÄHREND die Akte offen ist (so, wie es
//     eine Erklärung der Eltern tut), wird das Speichern von der alten
//     Abschrift aus abgewiesen, und was zurückgenommen wurde, steht nicht
//     wieder da. Der Abschnitt sagt, was die Akte jetzt hält, sperrt
//     „Speichern" und bietet „Neu einlesen" an — auch dann, wenn die Akte aus
//     einem ganz anderen Grund nachlädt, also BEVOR jemand speichert.
//   • Die Gruppenliste zeigt „Wer geht wann" nach Uhrzeit — erst fünf, auf
//     Wunsch alle — und hebt hervor, wer JETZT fällig ist.
//   • DIE UHR: Die Zeile wird fällig, wenn ihre Uhrzeit erreicht ist, OHNE
//     dass die Liste neu abgerufen wird (jeder Abruf stünde im
//     Zugriffsprotokoll). Die Prüfung stellt dafür die Uhr des Browsers vor.
//   • Das Blatt eines Kindes: „geht allein" als große erste Antwort, wenn es
//     vereinbart ist; sonst der Satz, dass es NICHT eingetragen ist — und
//     buchen lässt es sich trotzdem.
//   • Führt der Träger gar keine Heimwege, steht dieser Satz nicht da.
//   • Geburtstage: in der Liste der Gruppe (heute und die nächsten Tage) und
//     in der Übersicht der Leitung — Tag und Alter, kein Geburtsdatum.
//   • Eltern sehen die Woche ihres Kindes, nur zum Lesen.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus mit einer Gruppe, eigenen Kindern
// und Zugängen), nichts Gedeckeltes zählen (genaue Texte und Zahlen), jede
// Fähigkeit mit Gegenprobe.
//
// WAS SIE MISST, STATT ES ZU LESEN
// Ob der Dialog ganz im Fenster steht, ob die Seite am Telefon breiter ist als
// der Bildschirm, ob ein langer Hinweis umbricht statt abgeschnitten zu werden
// — und ob in der Akte am Telefon das gewählte Wort in seine Auswahl und der
// Platzhalter in sein Feld passt. Das Letzte kam dazu, nachdem dort „wird
// abgel" stand und diese Prüfung grün war: Sie las den WERT der Auswahl, und
// der stimmt auch dann, wenn die Darstellung ihn abschneidet. Gesehen auf
// einem ihrer Bilder, nicht in ihrem Ergebnis.
//
// WAS SIE NICHT PRÜFEN KANN
// Ein echtes Telefon — das hier ist ein Browser in Telefonbreite. Und die eine
// Minute des Tages, in der es 23:59 ist: Dann ist jede Uhrzeit von heute schon
// erreicht, und „noch nicht fällig" lässt sich nicht herstellen.
//
// WAS SIE NICHT PRÜFT
// Die Liste über den Dienst einer Fachkraft — sie öffnet sie als Leitung. Und
// dass von MEHR als fünf fälligen Kindern alle dastehen: Hier ist das fällige
// Kind immer auch das früheste; die Regel halten die Modultests
// (`heimwegeZuerst` in `kita-heimweg.test.ts`).

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'hw-browser-haus'
const G1 = 'hw-browser-gruppe-eins'
const MARKE = 'hw-browser'
const MAIL = { leitung: 'hw-browser-leitung@pruefung.test', mutter: 'hw-browser-mutter@pruefung.test' }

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
  for (const m of ['kindHeimweg', 'kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[m].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: G1 } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { unitId: G1 } })
  await prisma.planningUnit.deleteMany({ where: { id: G1 } })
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
/*
 * Zeilen OHNE Kind, nur beim START (nicht am Ende — dort soll der Endzustand sie sehen): Das eigene Aufräumen
 * sucht nach den Kindern des eigenen Hauses und findet sie nicht. Blieben sie liegen, wäre diese Prüfung nach
 * einem roten Lauf der Schnittstellen-Prüfung (`am-kita-heimweg.mjs`, dort steht der Fall) an ihrer Ausgangslage
 * rot statt an der Stelle, um die es geht — so geschehen in der Runde der Gegenproben.
 */
{
  const da = new Set((await prisma.kind.findMany({ where: { customerId: A }, select: { id: true } })).map(k => k.id))
  const ohneKind = (await prisma.kindHeimweg.findMany({ where: { customerId: A }, select: { id: true, kindId: true } }))
    .filter(z => !da.has(z.kindId)).map(z => z.id)
  if (ohneKind.length > 0) {
    await prisma.kindHeimweg.deleteMany({ where: { id: { in: ohneKind } } })
    console.log(`(Vor dem Start weggeräumt: ${ohneKind.length} Heimweg-Zeile(n) ohne Kind — von einem früheren, roten Lauf.)`)
  }
}

// ══ Einrichten ═════════════════════════════════════════════════════════════
const hash = await bcrypt.hash('Test1234!', 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Heimweg', address: 'Prüfweg 17', city: 'Berlin', state: 'BE', adminId: MARKE } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Hortgruppe', type: 'gruppe', sortOrder: 1 } })
const uLeitung = await prisma.user.create({ data: { email: MAIL.leitung, name: 'Heimweg Browser Leitung', role: 'admin', passwordHash: hash, customerId: A, locationId: H1 } })

const okun = await anmelden('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const traeger = await anmelden('gf@kita-regenbogen.de')
const heute = (await sende(traeger, '/api/kita/uebersicht', 'GET')).body.tag
if (!/^\d{4}-\d{2}-\d{2}$/.test(heute ?? '')) {
  console.log('✗ Der Server nennt keinen Tag — nichts gemessen.')
  await endzustand(); await prisma.$disconnect(); process.exit(1)
}
/*
 * ERST DER TÄGLICHE LAUF, DANN DAS ELTERNKONTO
 * Der erste Aufruf der Übersicht stößt an einem Tag das Aufräumen an — und das entfernt jedes Konto mit der Rolle
 * „sorgeberechtigt", an dem (noch) kein Kind hängt (README, „Die Lehre aus dem täglichen Lauf").
 */
for (let n = 0; n < 120; n++) {
  const stand = await prisma.orgSettings.findUnique({ where: { customerId: A }, select: { kitaAufgeraeumtAm: true } })
  if (stand?.kitaAufgeraeumtAm && stand.kitaAufgeraeumtAm >= heute) break
  await new Promise(f => setTimeout(f, 250))
}
const uMutter = await prisma.user.create({ data: { email: MAIL.mutter, name: 'Heimweg Browser Mutter', role: 'sorgeberechtigt', passwordHash: hash, customerId: A } })
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const T = n => tagPlus(heute, n)
const NAMEN = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
const KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const wochentag = tag => ((new Date(`${tag}T00:00:00Z`).getUTCDay() + 6) % 7) + 1
const W = wochentag(heute), W2 = (W % 7) + 1, W3 = (W2 % 7) + 1
const minuten = hhmm => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))
const uhr = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/* Wer in `inTagen` Tagen Geburtstag hat und dann `wird` Jahre alt wird (am 29. Februar: 4 — nur dann gab es den Tag). */
const geboren = (inTagen, wird) => {
  const ziel = T(inTagen)
  const alter = ziel.endsWith('-02-29') ? 4 : wird
  return { geburtsdatum: `${Number(ziel.slice(0, 4)) - alter}${ziel.slice(4)}`, wird: alter, tag: ziel }
}
const gEmil = geboren(0, 5), gFinn = geboren(3, 4), gGina = geboren(10, 6), gHanna = geboren(15, 3)

const AB = T(-200)
const kind = async (vorname, mehr = {}) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname: 'Heimwegbrowser', betreuungVon: AB, ...mehr } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId: G1, von: AB } })
  return k.id
}
//   Mia    die Akte: Betreuungstage heute und morgen       Kind der Mutter
//   Max    kein Heimweg                                    Kind der Mutter (die Gegenprobe bei den Eltern)
//   Anna   Heimweg heute 00:00 allein, mit langem Hinweis  — fällig, sobald sie da ist
//   Ben    Heimweg heute allein, eine halbe Stunde nach „jetzt" — das Kind für die Uhr
//   Cleo   Heimweg heute 23:59, wird abgeholt
//   Dora   kein Heimweg, keine Betreuungszeiten
//   Emil   Geburtstag heute · Finn in drei Tagen · Gina in zehn · Hanna in fünfzehn
//   Hort eins bis vier: Heimweg heute spät am Abend — damit „Wer geht wann" mehr als fünf Zeilen hat
//   Jana   Betreuung endete gestern
const mia = await kind('Mia'), max = await kind('Max')
const anna = await kind('Anna'), ben = await kind('Ben'), cleo = await kind('Cleo'), dora = await kind('Dora')
const emil = await kind('Emil', { geburtsdatum: gEmil.geburtsdatum }), finn = await kind('Finn', { geburtsdatum: gFinn.geburtsdatum })
const gina = await kind('Gina', { geburtsdatum: gGina.geburtsdatum }), hanna = await kind('Hanna', { geburtsdatum: gHanna.geburtsdatum })
const hort = []
for (const n of ['Eins', 'Zwei', 'Drei', 'Vier']) hort.push(await kind(`Hort${n}`))
const jana = await kind('Jana', { betreuungBis: T(-1) })
for (const w of [W, W2]) await prisma.kindBetreuungszeit.create({ data: { kindId: mia, wochentag: w, von: '08:00', bis: '16:00' } })
const verbinde = async (kindId, userId) => {
  const k = await sende(traeger, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name: 'Heimweg Browser Mutter', verhaeltnis: 'Mutter', sorgeberechtigt: true })
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
}
await verbinde(mia, uMutter.id); await verbinde(max, uMutter.id)
const leitungApi = await anmelden(MAIL.leitung)
/*
 * §357 Gespeichert wird von dem Stand aus, den die Akte gerade hat — wie es
 * ein zweites Gerät täte: erst lesen, dann speichern. Vorher schickte diese
 * Zeile nur die Woche; ohne Fassung nimmt der Server nichts mehr an. Und sie
 * sah nicht nach, ob es geklappt hat: Ein abgewiesenes Speichern wäre erst
 * viele Checks später aufgefallen, an einer Stelle, um die es nicht geht.
 */
const heimweg = async (kindId, woche) => {
  const fassung = (await sende(leitungApi, `/api/kita/kinder/${kindId}`, 'GET')).body?.heimwegFassung
  const r = await sende(leitungApi, `/api/kita/kinder/${kindId}/heimweg`, 'PUT', { heimweg: woche, fassung })
  if (r.status !== 200) throw new Error(`Heimweg über die Schnittstelle: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
  return r
}
const buche = (kindId, aktion) => sende(leitungApi, '/api/kita/aufenthalt', 'POST', { kindId, aktion })
const zeilenVon = kindId => prisma.kindHeimweg.findMany({ where: { kindId }, orderBy: { wochentag: 'asc' } })
const wocheVon = async kindId => (await zeilenVon(kindId)).map(z => `${z.wochentag} ${z.um} ${z.art}`).join(' | ')

console.log(`Ausgangszustand: Edition an, ein eigenes Haus mit einer Gruppe und fünfzehn Kindern — heute ist ${NAMEN[W - 1]}, der ${heute.slice(8, 10)}.${heute.slice(5, 7)}.\n`)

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
/*
 * §399 Erst die Meldungen schließen, dann die Akte.
 *
 * Seit §399 liegen die Meldungen ÜBER den Masken — vorher lagen sie darunter und waren nicht zu lesen. Stehen
 * zwei untereinander (hier: „Heimweg gespeichert" und gleich darauf die zu den Stammdaten), deckt die zweite das
 * Kreuz der Akte zu. `force: true` klickt auf die STELLE, gleich was dort liegt: Der Klick traf die Meldung, die
 * Akte blieb offen, und die beiden Zeilen danach lasen den alten Stand — rot in der Kette zu §399, ohne dass am
 * Heimweg etwas war. Wer davorsitzt, schließt erst die Meldung; so macht es die Prüfung jetzt auch.
 *
 * Dass eine Meldung das Kreuz einer Maske überhaupt zudecken kann, ist ein Fund am Programm, kein Fehler dieser
 * Prüfung — er steht in STAND.md (§403).
 */
const meldungenZu = async seite => {
  for (let i = 0; i < 8; i++) {
    const kreuz = seite.locator('[data-meldung] button[aria-label="Meldung schließen"]').first()
    if (await kreuz.count() === 0) break
    await kreuz.click({ timeout: 3000 }).catch(() => {})
  }
}
const akteZu = async seite => {
  await meldungenZu(seite)
  await seite.locator('[role="dialog"] button').first().click({ force: true }).catch(() => {})
  await seite.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 10000 }).catch(() => {})
}
const pfad = seite => new URL(seite.url()).pathname
const zuHeute = async seite => {
  await seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-kita="uebersicht"]', { timeout: 30000 }).catch(() => {})
}
const gruppeAuf = async seite => {
  if (await seite.locator(`[data-gruppe="${G1}"] [data-kita="liste"]`).count() === 0) {
    await seite.locator(`[data-gruppe="${G1}"] > button`).click().catch(() => {})
  }
  await seite.waitForSelector(`[data-gruppe="${G1}"] [data-kita="liste"]`, { timeout: 20000 }).catch(() => {})
}
/** Die Liste neu holen und warten, bis die Antwort da ist. */
const neuLaden = async seite => {
  const antwort = seite.waitForResponse(a => new URL(a.url()).pathname === '/api/kita/gruppe' && a.request().method() === 'GET', { timeout: 20000 }).catch(() => null)
  await seite.locator('[data-kita="liste"] button[aria-label="Liste neu laden"]').click().catch(() => {})
  await antwort
  await seite.waitForTimeout(400)
}
const liste = seite => seite.locator(`[data-gruppe="${G1}"] [data-kita="liste"]`)
const wege = seite => liste(seite).locator('[data-kita="heimwege"]')
const weg = (seite, kindId) => wege(seite).locator(`[data-heimweg="${kindId}"]`)
const zeile = (seite, kindId) => liste(seite).locator(`[data-abschnitt] [data-kind="${kindId}"]`)
const blatt = seite => seite.locator('[data-kita="kindblatt"]')
const blattAuf = async (seite, kindId) => {
  await zeile(seite, kindId).locator('[data-kita="kindname"]').click().catch(() => {})
  await seite.waitForSelector('[data-kita="kindblatt"]', { timeout: 10000 }).catch(() => {})
  await seite.waitForTimeout(400)
}
const blattZu = async seite => {
  await meldungenZu(seite)
  await seite.locator('[role="dialog"] button').first().click({ force: true }).catch(() => {})
  await seite.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 10000 }).catch(() => {})
}
const zuDenKindern = async seite => {
  await seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-kita-reiter="kinder"]', { timeout: 30000 }).catch(() => {})
  await seite.locator('[data-kita-reiter="kinder"]').click().catch(() => {})
  await seite.waitForSelector(`[data-kita="kinderliste"] [data-kind="${mia}"]`, { timeout: 30000 }).catch(() => {})
}
const akteAuf = async (seite, kindId) => {
  await seite.locator(`[data-kita="kinderliste"] [data-kind="${kindId}"]`).click().catch(() => {})
  await seite.waitForSelector('[data-kita="akte"] [data-kita="heimweg"]', { timeout: 20000 }).catch(() => {})
  await seite.waitForTimeout(400)
}
const abschnitt = seite => seite.locator('[data-kita="akte"] [data-kita="heimweg"]')
const tagzeilen = seite => abschnitt(seite).locator('[data-heimweg-zeile]').evaluateAll(l => l.map(z => Number(z.getAttribute('data-heimweg-zeile'))))
const speichern = async seite => {
  const antwort = seite.waitForResponse(a => a.url().endsWith('/heimweg') && a.request().method() === 'PUT', { timeout: 20000 }).catch(() => null)
  await abschnitt(seite).locator('[data-kita="heimweg-speichern"]').click().catch(() => {})
  const a = await antwort
  await seite.waitForTimeout(900)
  return a?.status() ?? 0
}
let t, r

// ══ 1. Ohne einen einzigen Heimweg ═════════════════════════════════════════
console.log('=== 1. Ein Träger, der keine Heimwege führt ===')
check('(Ausgangslage: Für diesen Träger ist kein einziger Heimweg gespeichert)', await prisma.kindHeimweg.count({ where: { customerId: A } }) === 0)
await buche(dora, 'kommen')
/*
 * Die Uhr des Browsers wird VOR dem ersten Laden übernommen — nur dann lassen sich später die Minuten vorstellen
 * (Abschnitt 4). Bis dahin läuft sie wie jede andere.
 */
const lt = await fenster(RECHNER)
await lt.seite.clock.install()
if (!(await einloggen(lt.seite, MAIL.leitung))) {
  console.log('\n✗ Die Anmeldung der Leitung ist nicht durchgegangen — nichts gemessen.')
  await browser.close(); await endzustand(); await prisma.$disconnect(); process.exit(1)
}
const seite = lt.seite
let abrufe = 0
seite.on('request', a => { if (new URL(a.url()).pathname === '/api/kita/gruppe' && a.method() === 'GET') abrufe++ })
await zuHeute(seite); await gruppeAuf(seite)
check('Die Liste der Gruppe steht — ohne „Wer geht wann"', await liste(seite).count() === 1 && await wege(seite).count() === 0)
await blattAuf(seite, dora)
check('Doras Blatt bietet „Geht allein oder ohne Angabe" — und sagt NICHTS über einen fehlenden Heimweg: Dieser Träger führt keine',
  await blatt(seite).locator('[data-kita="geht-allein"]').count() === 1 && await blatt(seite).locator('[data-kita="kein-heimweg"]').count() === 0
    && await blatt(seite).locator('[data-kita="blatt-heimweg"]').count() === 0,
  await textVon(blatt(seite).locator('[data-kita="geht-allein"]')))
await blattZu(seite)

// ══ 2. Die Akte ════════════════════════════════════════════════════════════
console.log('\n=== 2. Die Leitung trägt den Heimweg in der Akte ein ===')
await zuDenKindern(seite); await akteAuf(seite, mia)
check('In Mias Akte steht der Abschnitt „Fester Heimweg" — mit GENAU ihren Betreuungstagen als Zeilen (heute und morgen)',
  /Fester Heimweg/i.test(await textVon(abschnitt(seite).locator('h3'))) && (await tagzeilen(seite)).join() === [W, W2].sort((a, b) => a - b).join(),
  (await tagzeilen(seite)).join())
check('Noch ist nichts angehakt: Uhrzeit, Art und Hinweis stehen gar nicht da — und darunter steht, was dann gilt: „kein fester Heimweg"',
  await abschnitt(seite).locator('input[type="time"], select, input[type="text"]').count() === 0
    && /Nach dem Speichern gilt: kein fester Heimweg/.test(await textVon(abschnitt(seite).locator('[data-kita="heimweg-gilt"]'))),
  await textVon(abschnitt(seite).locator('[data-kita="heimweg-gilt"]')))
await abschnitt(seite).locator(`[name="heimweg-an-${W}"]`).check().catch(() => {})
await abschnitt(seite).locator(`[name="heimweg-um-${W}"]`).fill('15:00').catch(() => {})
await abschnitt(seite).locator(`[name="heimweg-hinweis-${W}"]`).fill('  mit Lena aus der 4b  ').catch(() => {})
check('Mit dem Haken: Uhrzeit, Art und Hinweis sind da — nur in DIESER Zeile — und darunter steht in Worten, was gelten wird',
  await abschnitt(seite).locator('input[type="time"]').count() === 1 && await abschnitt(seite).locator('select').count() === 1
    && await abschnitt(seite).locator(`[data-heimweg-zeile="${W}"] select`).count() === 1
    && await textVon(abschnitt(seite).locator('[data-kita="heimweg-gilt"]')) === `Nach dem Speichern gilt: ${KURZ[W - 1]} 15:00 allein`,
  await textVon(abschnitt(seite).locator('[data-kita="heimweg-gilt"]')))
t = await speichern(seite)
r = await zeilenVon(mia)
check('Gespeichert: ein Eintrag für heute, 15:00, allein — unter dem Namen der Leitung, der Hinweis verschlüsselt und ohne die Leerzeichen am Rand',
  t === 200 && r.length === 1 && r[0].wochentag === W && r[0].um === '15:00' && r[0].art === 'allein' && r[0].eingetragenVon === uLeitung.id
    && typeof r[0].hinweisVerschluesselt === 'string' && !r[0].hinweisVerschluesselt.includes('Lena')
    && await abschnitt(seite).locator(`[name="heimweg-hinweis-${W}"]`).inputValue() === 'mit Lena aus der 4b',
  `HTTP ${t} · ${await wocheVon(mia)} · „${await abschnitt(seite).locator(`[name="heimweg-hinweis-${W}"]`).inputValue().catch(() => '')}"`)
await abschnitt(seite).locator(`[name="heimweg-an-${W2}"]`).check().catch(() => {})
await abschnitt(seite).locator(`[name="heimweg-um-${W2}"]`).fill('12:30').catch(() => {})
await abschnitt(seite).locator(`[name="heimweg-art-${W2}"]`).selectOption('abholung').catch(() => {})
t = await speichern(seite)
check('Ein zweiter Tag dazu — morgen wird Mia um 12:30 abgeholt; der Eintrag von heute ist derselbe geblieben',
  t === 200 && await wocheVon(mia) === [[W, '15:00 allein'], [W2, '12:30 abholung']].sort((a, b) => a[0] - b[0]).map(x => x.join(' ')).join(' | ')
    && (await zeilenVon(mia)).find(z => z.wochentag === W)?.id === r[0].id,
  await wocheVon(mia))
// Eine Eingabe, die nicht geht.
await abschnitt(seite).locator(`[name="heimweg-um-${W2}"]`).fill('').catch(() => {})
t = await speichern(seite)
check('Ohne Uhrzeit wird nichts gespeichert: Der Grund steht da, mit dem Tag — und die Eingaben stehen noch',
  t === 400 && new RegExp(`${NAMEN[W2 - 1]}: Die Uhrzeit fehlt`).test(await textVon(abschnitt(seite).locator('[data-kita="heimweg-fehler"]')))
    && await abschnitt(seite).locator(`[name="heimweg-an-${W2}"]`).isChecked() && await abschnitt(seite).locator(`[name="heimweg-art-${W2}"]`).inputValue() === 'abholung'
    && (await zeilenVon(mia)).length === 2,
  `HTTP ${t} · ${await textVon(abschnitt(seite).locator('[data-kita="heimweg-fehler"]'))}`)
// Ein Tag ohne Haken gilt nicht mehr.
await abschnitt(seite).locator(`[name="heimweg-an-${W2}"]`).uncheck().catch(() => {})
check('Der Haken ist weg — darunter steht schon, dass dann nur noch heute gilt',
  await textVon(abschnitt(seite).locator('[data-kita="heimweg-gilt"]')) === `Nach dem Speichern gilt: ${KURZ[W - 1]} 15:00 allein`)
t = await speichern(seite)
check('Gespeichert: Der Tag ohne Haken gilt nicht mehr — und die Meldung von eben ist weg',
  t === 200 && await wocheVon(mia) === `${W} 15:00 allein` && await abschnitt(seite).locator('[data-kita="heimweg-fehler"]').count() === 0,
  await wocheVon(mia))
// ── §357 Die Akte ändert sich, während sie offen ist ───────────────────────
// So, wie es die Erklärung der Eltern tut, die ein „geht allein" zurücknimmt (§356): Der Eintrag ist sofort weg.
await heimweg(mia, [])
check('(Ausgangslage: Im Hintergrund ist Mias „geht allein" zurückgenommen — in der offenen Akte steht es noch angehakt, ohne jeden Hinweis)',
  (await zeilenVon(mia)).length === 0 && await abschnitt(seite).locator(`[name="heimweg-an-${W}"]`).isChecked()
    && await abschnitt(seite).locator('[data-kita="heimweg-veraltet"]').count() === 0)
await abschnitt(seite).locator(`[name="heimweg-an-${W2}"]`).check().catch(() => {})
await abschnitt(seite).locator(`[name="heimweg-um-${W2}"]`).fill('12:30').catch(() => {})
await abschnitt(seite).locator(`[name="heimweg-art-${W2}"]`).selectOption('abholung').catch(() => {})
t = await speichern(seite)
check('KERN: Die Leitung speichert von der alten Abschrift aus — abgewiesen (409): Das zurückgenommene „allein" steht NICHT wieder in der Akte, und der Grund steht da',
  t === 409 && (await zeilenVon(mia)).length === 0
    && /^Gespeichert ist nichts: In der Akte steht inzwischen ein anderer fester Heimweg/.test(await textVon(abschnitt(seite).locator('[data-kita="heimweg-fehler"]'))),
  `HTTP ${t} · „${await wocheVon(mia)}" · ${await textVon(abschnitt(seite).locator('[data-kita="heimweg-fehler"]'))}`)
const veraltet = abschnitt(seite).locator('[data-kita="heimweg-veraltet"]')
const knopf = abschnitt(seite).locator('[data-kita="heimweg-speichern"]')
await veraltet.waitFor({ timeout: 10000 }).catch(() => {})
check('Darunter steht, was die Akte JETZT hält („kein fester Heimweg") — „Speichern" ist gesperrt, und was eingetippt war, steht noch da',
  /In der Akte steht\s+jetzt:\s+kein fester Heimweg/.test(await textVon(veraltet)) && await knopf.isDisabled()
    && await abschnitt(seite).locator(`[name="heimweg-an-${W}"]`).isChecked()
    && await abschnitt(seite).locator(`[name="heimweg-um-${W2}"]`).inputValue() === '12:30',
  await textVon(veraltet))
await veraltet.scrollIntoViewIfNeeded().catch(() => {})
t = await dialogLage(seite)
check('Mit Meldung und Hinweis steht die Akte noch ganz im Fenster, und in ihr ragt nichts über den Rand', lageGut(t), JSON.stringify(t))
await bild(seite, 'heimweg-1b-veraltet')
await abschnitt(seite).locator('[data-kita="heimweg-neu-einlesen"]').click().catch(() => {})
await seite.waitForTimeout(400)
check('„Neu einlesen" ersetzt die Zeilen durch den Stand der Akte: kein Haken mehr; Hinweis und Meldung sind weg, und „Speichern" geht wieder',
  await veraltet.count() === 0 && await abschnitt(seite).locator('[data-kita="heimweg-fehler"]').count() === 0
    && await abschnitt(seite).locator('input[type="checkbox"]:checked').count() === 0 && !(await knopf.isDisabled())
    && /Nach dem Speichern gilt: kein fester Heimweg/.test(await textVon(abschnitt(seite).locator('[data-kita="heimweg-gilt"]'))),
  await textVon(abschnitt(seite).locator('[data-kita="heimweg-gilt"]')))
await abschnitt(seite).locator(`[name="heimweg-an-${W}"]`).check().catch(() => {})
await abschnitt(seite).locator(`[name="heimweg-um-${W}"]`).fill('15:00').catch(() => {})
await abschnitt(seite).locator(`[name="heimweg-hinweis-${W}"]`).fill('mit Lena aus der 4b').catch(() => {})
t = await speichern(seite)
check('GEGENPROBE: Vom neu eingelesenen Stand aus geht das Speichern durch (200) — heute 15:00 allein steht in der Akte',
  t === 200 && await wocheVon(mia) === `${W} 15:00 allein`, `HTTP ${t} · ${await wocheVon(mia)}`)
// Die Akte lädt aus einem ANDEREN Grund nach — der Hinweis steht da, bevor jemand den Heimweg speichert.
await heimweg(mia, [{ wochentag: W, um: '14:00', art: 'abholung' }])   // von einem anderen Gerät aus
{
  const nachgeladen = seite.waitForResponse(a => new URL(a.url()).pathname === `/api/kita/kinder/${mia}` && a.request().method() === 'GET', { timeout: 20000 }).catch(() => null)
  await seite.getByRole('button', { name: 'Stammdaten speichern' }).click().catch(() => {})
  await nachgeladen
}
await veraltet.waitFor({ timeout: 10000 }).catch(() => {})
check('Lädt die Akte aus einem anderen Grund nach (hier: Stammdaten gespeichert), steht der Hinweis da, BEVOR jemand den Heimweg speichert — mit dem, was jetzt gilt; „Speichern" ist gesperrt, und die Zeilen sind nicht stillschweigend ersetzt',
  new RegExp(`jetzt:\\s+${KURZ[W - 1]} 14:00 wird abgeholt`).test(await textVon(veraltet)) && await knopf.isDisabled()
    && await abschnitt(seite).locator(`[name="heimweg-um-${W}"]`).inputValue() === '15:00'
    && await abschnitt(seite).locator(`[name="heimweg-art-${W}"]`).inputValue() === 'allein'
    && await abschnitt(seite).locator('[data-kita="heimweg-fehler"]').count() === 0,
  await textVon(veraltet))
/*
 * WAS HIER NICHT GEZEIGT WIRD — und warum es sich nicht zeigen lässt:
 * Hinter dem gesperrten Knopf liegt ein zweiter Riegel: Der Abschnitt schickt
 * die Fassung, mit der seine Zeilen GEFÜLLT wurden, nicht die jüngste der
 * Akte. Ein Check, der den Knopf im Dokument von Hand entsperrt und drückt,
 * stand hier und war rot, ohne dass etwas falsch war: React verwirft den Klick
 * auf einen Knopf, den ES für gesperrt hält, gleich was im Dokument steht —
 * die Anfrage ging nie hinaus. Solange der Knopf sperrt, sind beide Fassungen
 * in jedem Augenblick gleich, in dem sich speichern lässt. Den zweiten Riegel
 * hält deshalb nur der Wächter in `kita-heimweg.test.ts`.
 */
await abschnitt(seite).locator('[data-kita="heimweg-neu-einlesen"]').click().catch(() => {})
await seite.waitForTimeout(400)
check('… und „Neu einlesen" zeigt, was jetzt gilt: heute 14:00, wird abgeholt',
  await veraltet.count() === 0 && !(await knopf.isDisabled())
    && await abschnitt(seite).locator(`[name="heimweg-um-${W}"]`).inputValue() === '14:00'
    && await abschnitt(seite).locator(`[name="heimweg-art-${W}"]`).inputValue() === 'abholung',
  await textVon(abschnitt(seite).locator('[data-kita="heimweg-gilt"]')))
/*
 * §404 (§403) Eine Meldung über dem Kreuz der Akte — hier, weil DIESE Prüfung es gefunden hat.
 *
 * Seit §399 liegen die Meldungen über den Masken. Stehen zwei untereinander, deckt die zweite das Kreuz der
 * Akte zu. Bis §404 traf ein Klick dorthin die Meldung, und nichts geschah, bis sie von selbst ging: In der
 * Kette zu §399 blieb genau an dieser Stelle die Akte offen. Jetzt nimmt der erste Klick die Meldung weg, und
 * der zweite trifft das Kreuz. Geklickt wird mit der Maus auf die STELLE — so wie jemand, der das Kreuz sucht.
 */
await meldungenZu(seite)
for (const n of [1, 2]) {
  const gespeichert = seite.waitForResponse(a => new URL(a.url()).pathname === `/api/kita/kinder/${mia}` && a.request().method() === 'PATCH', { timeout: 20000 }).catch(() => null)
  await seite.getByRole('button', { name: 'Stammdaten speichern' }).click().catch(() => {})
  await gespeichert
  await seite.waitForFunction(zahl => document.querySelectorAll('[data-meldung]').length >= zahl, n, { timeout: 5000 }).catch(() => {})
}
{
  const kreuz = await seite.locator('[role="dialog"] button[aria-label="Schließen"]').boundingBox().catch(() => null)
  const [kx, ky] = kreuz ? [kreuz.x + kreuz.width / 2, kreuz.y + kreuz.height / 2] : [0, 0]
  const obenauf = () => seite.evaluate(([x, y]) => {
    const e = document.elementFromPoint(x, y)
    return e?.closest('[data-meldung]') ? 'Meldung' : e?.closest('[role="dialog"] button[aria-label="Schließen"]') ? 'Kreuz' : (e?.tagName ?? 'nichts')
  }, [kx, ky]).catch(() => 'nicht messbar')
  const meldungen = () => seite.locator('[data-meldung]').count()
  t = `${await meldungen()} Meldungen · auf dem Kreuz liegt: ${await obenauf()}`
  check('(Ausgangslage: Zwei Meldungen stehen untereinander, und die zweite liegt ÜBER dem Kreuz der Akte)',
    !!kreuz && /^2 Meldungen · auf dem Kreuz liegt: Meldung$/.test(t), t)
  await seite.mouse.click(kx, ky)
  await seite.waitForTimeout(250)
  t = `${await meldungen()} Meldungen · auf dem Kreuz liegt: ${await obenauf()} · Akte offen: ${await seite.locator('[role="dialog"]').count() === 1}`
  check('§404 Der erste Klick dorthin nimmt die MELDUNG weg — die Akte bleibt offen, und das Kreuz liegt frei',
    t === '1 Meldungen · auf dem Kreuz liegt: Kreuz · Akte offen: true', t)
  await seite.mouse.click(kx, ky)
  const zu = await seite.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 5000 }).then(() => true, () => false)
  check('… und der zweite schließt die Akte', zu)
  if (!zu) await akteZu(seite)
}
// Ein Eintrag an einem Tag, der kein Betreuungstag ist.
await heimweg(mia, [{ wochentag: W, um: '15:00', art: 'allein', hinweis: 'mit Lena aus der 4b' }, { wochentag: W3, um: '13:00', art: 'abholung' }])
await akteAuf(seite, mia)
check('Steht ein Eintrag an einem Tag ohne Betreuung, hat er trotzdem seine Zeile — mit dem Satz dazu; sonst ließe er sich nicht zurücknehmen',
  (await tagzeilen(seite)).join() === [W, W2, W3].sort((a, b) => a - b).join()
    && new RegExp(`Für ${NAMEN[W3 - 1]} ist keine Betreuung vereinbart`).test(await textVon(abschnitt(seite).locator(`[data-heimweg-zeile="${W3}"] [data-kita="heimweg-kein-tag"]`)))
    && await abschnitt(seite).locator(`[data-heimweg-zeile="${W}"] [data-kita="heimweg-kein-tag"]`).count() === 0,
  (await tagzeilen(seite)).join())
t = await dialogLage(seite)
check('Die Akte steht ganz im Fenster, und in ihr ragt nichts über den Rand', lageGut(t), JSON.stringify(t))
await bild(seite, 'heimweg-1-akte')
// Der Satz gehört zum EINTRAG: Ohne Haken gäbe es nach dem Speichern keinen, von dem er spräche. (Er blieb zuerst stehen.)
await abschnitt(seite).locator(`[name="heimweg-an-${W3}"]`).uncheck().catch(() => {})
check('Ohne den Haken ist der Satz weg — die Zeile bleibt, damit sich der Haken wieder setzen lässt',
  await abschnitt(seite).locator('[data-kita="heimweg-kein-tag"]').count() === 0
    && (await tagzeilen(seite)).join() === [W, W2, W3].sort((a, b) => a - b).join()
    && await textVon(abschnitt(seite).locator('[data-kita="heimweg-gilt"]')) === `Nach dem Speichern gilt: ${KURZ[W - 1]} 15:00 allein`,
  await textVon(abschnitt(seite).locator('[data-kita="heimweg-gilt"]')))
await akteZu(seite); await akteAuf(seite, dora)
check('GEGENPROBE: Dora hat keine Betreuungszeiten — bei ihr stehen Montag bis Freitag', (await tagzeilen(seite)).join() === '1,2,3,4,5', (await tagzeilen(seite)).join())
await akteZu(seite)
await seite.locator('[data-kita="kinder"] select').nth(1).selectOption('beendet').catch(() => {})
await seite.waitForSelector(`[data-kita="kinderliste"] [data-kind="${jana}"]`, { timeout: 15000 }).catch(() => {})
await akteAuf(seite, jana)
check('Janas Betreuung ist beendet: Der Abschnitt sagt es — ohne Zeilen und ohne „Speichern"',
  /Die Betreuung ist beendet — ein Heimweg wird dann nicht mehr geführt/.test(await textVon(abschnitt(seite).locator('[data-kita="heimweg-beendet"]')))
    && (await tagzeilen(seite)).length === 0 && await abschnitt(seite).locator('[data-kita="heimweg-speichern"]').count() === 0,
  await textVon(abschnitt(seite)))
await akteZu(seite)

// ══ 3. Wer geht wann ═══════════════════════════════════════════════════════
console.log('\n=== 3. „Wer geht wann" in der Gruppenliste ===')
const LANG = `geht mit dem Bruder bis zur Ampel an der Hauptstraße und von dort allein weiter ${MARKE}`.padEnd(120, '.').slice(0, 120)
const jetztServer = (await sende(traeger, '/api/kita/uebersicht', 'GET')).body.jetzt
const BEN_UM = uhr(Math.min(23 * 60 + 59, minuten(jetztServer) + 30))
await heimweg(anna, [{ wochentag: W, um: '00:00', art: 'allein', hinweis: LANG }])
await heimweg(ben, [{ wochentag: W, um: BEN_UM, art: 'allein' }])
await heimweg(cleo, [{ wochentag: W, um: '23:59', art: 'abholung' }])
for (const [i, id] of hort.entries()) await heimweg(id, [{ wochentag: W, um: `23:${50 + i}`, art: 'allein' }])
// Mia hat heute 15:00 — mit ihr sind es acht.
await zuHeute(seite); await gruppeAuf(seite)
const reihen = () => wege(seite).locator('[data-heimweg]').evaluateAll(l => l.map(z => [z.getAttribute('data-heimweg'), z.getAttribute('data-lage'), z.querySelector('span')?.innerText.trim()]))
t = await reihen()
check('„Wer geht wann · 8": Zuerst stehen fünf Zeilen da — die frühesten, nach Uhrzeit — und niemand ist fällig, weil noch niemand da ist',
  /Wer geht wann · 8/i.test(await textVon(wege(seite).locator('p').first())) && t.length === 5 && t[0][0] === anna
    && t.every(z => z[1] === 'kommt') && t.map(z => z[2]).join() === [...t.map(z => z[2])].sort().join() && await wege(seite).getAttribute('data-faellig') === '0',
  JSON.stringify(t.map(z => `${z[2]} ${z[1]}`)))
await wege(seite).locator('[data-kita="heimwege-alle"]').click().catch(() => {})
t = await reihen()
check('„Alle 8 zeigen" zeigt alle acht — und danach heißt der Knopf „Weniger zeigen"',
  t.length === 8 && await textVon(wege(seite).locator('[data-kita="heimwege-alle"]')) === 'Weniger zeigen' && t[7][0] === cleo, `${t.length} Zeilen`)
await wege(seite).locator('[data-kita="heimwege-alle"]').click().catch(() => {})
check('GEGENPROBE: „Weniger zeigen" — wieder fünf, und der Knopf heißt „Alle 8 zeigen"',
  (await reihen()).length === 5 && await textVon(wege(seite).locator('[data-kita="heimwege-alle"]')) === 'Alle 8 zeigen')
check('Am Kind selbst steht der Heimweg auch, solange es erwartet wird: bei Anna „geht um 00:00 allein" — ohne „jetzt"',
  await textVon(zeile(seite, anna).locator('[data-kita="heimweg"]')) === 'geht um 00:00 allein' && await zeile(seite, anna).locator('[data-kita="heimweg"]').getAttribute('data-lage') === 'kommt',
  await textVon(zeile(seite, anna).locator('[data-kita="heimweg"]')))

for (const id of [anna, ben, cleo]) await buche(id, 'kommen')
await neuLaden(seite)
t = await reihen()
check('Anna, Ben und Cleo sind da: Anna (00:00) ist JETZT fällig — die Zeile ist hervorgehoben und trägt „jetzt"; Ben und Cleo sind es noch nicht',
  await weg(seite, anna).getAttribute('data-lage') === 'jetzt' && /jetzt$/.test(await textVon(weg(seite, anna)))
    && await weg(seite, ben).getAttribute('data-lage') === 'spaeter' && await wege(seite).getAttribute('data-faellig') === '1'
    && !/jetzt/.test(await textVon(weg(seite, ben))),
  JSON.stringify(t.map(z => `${z[2]} ${z[1]}`)))
check('Dasselbe steht an Annas Zeile unter „Da": „geht um 00:00 allein — jetzt"; bei Ben ohne „jetzt"; bei Dora steht kein Heimweg',
  await textVon(zeile(seite, anna).locator('[data-kita="heimweg"]')) === 'geht um 00:00 allein — jetzt'
    && await textVon(zeile(seite, ben).locator('[data-kita="heimweg"]')) === `geht um ${BEN_UM} allein`
    && await zeile(seite, dora).locator('[data-kita="heimweg"]').count() === 0,
  `${await textVon(zeile(seite, anna).locator('[data-kita="heimweg"]'))} · ${await textVon(zeile(seite, ben).locator('[data-kita="heimweg"]'))}`)
t = await weg(seite, anna).evaluate(el => {
  const hinweis = el.querySelectorAll('span span')[1]
  return { text: hinweis?.innerText ?? '', abgeschnitten: hinweis ? hinweis.scrollWidth - hinweis.clientWidth : 99 }
}).catch(() => ({ text: '', abgeschnitten: 99 }))
check('Annas langer Hinweis (120 Zeichen) steht ganz da — umbrochen, nicht abgeschnitten',
  t.text.includes(LANG) && t.abgeschnitten <= 0, `${t.text.length} Zeichen, ${t.abgeschnitten}px zu breit`)
await bild(seite, 'heimweg-2-wer-geht-wann')

// ══ 4. Die Uhr ═════════════════════════════════════════════════════════════
console.log('\n=== 4. Die Zeile wird fällig, ohne dass die Liste neu abgerufen wird ===')
const abrufeVorher = abrufe
const vor = Math.max(1, minuten(BEN_UM) - minuten(jetztServer) + 1)
await seite.clock.fastForward(vor * 60 * 1000)
await seite.waitForFunction(id => document.querySelector(`[data-kita="heimwege"] [data-heimweg="${id}"]`)?.getAttribute('data-lage') === 'jetzt', ben, { timeout: 10000 }).catch(() => {})
check(`Die Uhr ${vor} Minuten weiter: Jetzt ist auch Ben fällig (${BEN_UM}) — in „Wer geht wann" und an seiner Zeile`,
  await weg(seite, ben).getAttribute('data-lage') === 'jetzt' && await wege(seite).getAttribute('data-faellig') === '2'
    && await textVon(zeile(seite, ben).locator('[data-kita="heimweg"]')) === `geht um ${BEN_UM} allein — jetzt`,
  `${await weg(seite, ben).getAttribute('data-lage')} · ${await textVon(zeile(seite, ben).locator('[data-kita="heimweg"]'))}`)
check('… und dafür ist die Liste KEIN weiteres Mal abgerufen worden — im Zugriffsprotokoll steht keine Zeile mehr',
  abrufe === abrufeVorher, `${abrufe - abrufeVorher} Abrufe`)
check('GEGENPROBE: Cleo (23:59) ist immer noch nicht fällig — die Uhr hat nicht einfach alles aufleuchten lassen',
  await textVon(zeile(seite, cleo).locator('[data-kita="heimweg"]')) === 'wird um 23:59 abgeholt')

// ══ 5. Das Blatt eines Kindes ══════════════════════════════════════════════
console.log('\n=== 5. Das Blatt: allein gehen, mit und ohne Eintrag ===')
await blattAuf(seite, anna)
check('Annas Blatt: „Vereinbart: Anna geht um 00:00 allein." mit dem Hinweis — und als erste Antwort, groß: „Anna geht allein"',
  /^Vereinbart: Anna geht um 00:00 allein\./.test(await textVon(blatt(seite).locator('[data-kita="blatt-heimweg"]')))
    && (await textVon(blatt(seite).locator('[data-kita="blatt-heimweg"]'))).includes(LANG)
    && await textVon(blatt(seite).locator('[data-kita="geht-allein"]')) === 'Anna geht allein'
    && await blatt(seite).locator('[data-kita="geht-allein"][data-vereinbart="1"]').count() === 1 && await blatt(seite).locator('[data-kita="geht-allein"]').count() === 1,
  await textVon(blatt(seite).locator('[data-kita="blatt-heimweg"]')))
check('Bei ihr steht weder „nicht eingetragen" noch „es ist erst …" — und die Frage nach der Abholung heißt „Oder: Wer holt Anna ab?"',
  await blatt(seite).locator('[data-kita="kein-heimweg"]').count() === 0 && await blatt(seite).locator('[data-kita="heimweg-zu-frueh"]').count() === 0
    && /Oder: Wer holt Anna ab\?/i.test(await textVon(blatt(seite))))
t = await dialogLage(seite)
check('Das Blatt steht ganz im Fenster, und nichts ragt über den Rand', lageGut(t), JSON.stringify(t))
await bild(seite, 'heimweg-3-blatt-allein')
await blatt(seite).locator('[data-kita="geht-allein"]').click().catch(() => {})
await seite.waitForSelector('[data-kita="kindblatt"]', { state: 'detached', timeout: 15000 }).catch(() => {})
await seite.waitForTimeout(600)
r = await prisma.kindAufenthalt.findFirst({ where: { kindId: anna, datum: heute } })
check('Ein Tipp: Anna ist gegangen — ohne abholende Person gebucht; sie steht unter „Gegangen", und an ihrer Zeile steht kein Heimweg mehr',
  !!r?.gehen && r.abgeholtVonKontaktId === null && await zeile(seite, anna).getAttribute('data-stand') === 'gegangen'
    && await zeile(seite, anna).locator('[data-kita="heimweg"]').count() === 0,
  `gehen=${r?.gehen}`)
/*
 * Die Buchung hat die Liste neu geholt — und damit die Uhrzeit des SERVERS. Die vorgestellte Uhr des Browsers
 * (Abschnitt 4) war nur geliehen: Ben ist nach der wirklichen Zeit noch nicht fällig. In der ersten Fassung
 * dieser Prüfung stand hier „fällig: 1" — sie hatte der eigenen vorgestellten Uhr geglaubt.
 */
check('Nach dem Abruf gilt wieder die Uhrzeit des Servers: Ben ist nach der wirklichen Zeit noch nicht fällig, und fällig ist jetzt niemand',
  await weg(seite, ben).getAttribute('data-lage') === 'spaeter' && await wege(seite).getAttribute('data-faellig') === '0',
  `Ben: ${await weg(seite, ben).getAttribute('data-lage')} · fällig=${await wege(seite).getAttribute('data-faellig')}`)
await wege(seite).locator('[data-kita="heimwege-alle"]').click().catch(() => {})
check('(Unter „alle" steht Anna noch da — als „gegangen", damit zu sehen ist, dass niemand vergessen wurde)',
  await weg(seite, anna).getAttribute('data-lage') === 'weg' && /gegangen$/.test(await textVon(weg(seite, anna))))
await wege(seite).locator('[data-kita="heimwege-alle"]').click().catch(() => {})

await blattAuf(seite, cleo)
check('Cleos Blatt: „Vereinbart: Cleo wird um 23:59 abgeholt." — und weil es noch nicht so weit ist: „Es ist erst … — vereinbart ist 23:59."',
  /^Vereinbart: Cleo wird um 23:59 abgeholt\./.test(await textVon(blatt(seite).locator('[data-kita="blatt-heimweg"]')))
    && /^Es ist erst \d\d:\d\d — vereinbart ist 23:59\.$/.test(await textVon(blatt(seite).locator('[data-kita="heimweg-zu-frueh"]'))),
  await textVon(blatt(seite).locator('[data-kita="blatt-heimweg"]')))
check('„Abgeholt" ist nicht „allein": Bei Cleo bleibt der gestrichelte Knopf — mit dem Satz, dass für heute NICHT eingetragen ist, dass sie allein gehen darf',
  await blatt(seite).locator('[data-kita="geht-allein"][data-vereinbart="1"]').count() === 0
    && await textVon(blatt(seite).locator('[data-kita="geht-allein"]')) === 'Geht allein oder ohne Angabe'
    && await textVon(blatt(seite).locator('[data-kita="kein-heimweg"]')) === 'Für heute ist nicht eingetragen, dass Cleo allein gehen darf.',
  await textVon(blatt(seite).locator('[data-kita="kein-heimweg"]')))
await blattZu(seite)
await blattAuf(seite, dora)
check('Doras Blatt (kein Heimweg): jetzt MIT dem Satz — der Träger führt inzwischen Heimwege (die Gegenprobe zu Abschnitt 1)',
  await blatt(seite).locator('[data-kita="blatt-heimweg"]').count() === 0
    && await textVon(blatt(seite).locator('[data-kita="kein-heimweg"]')) === 'Für heute ist nicht eingetragen, dass Dora allein gehen darf.',
  await textVon(blatt(seite).locator('[data-kita="kein-heimweg"]')))
await blatt(seite).locator('[data-kita="geht-allein"]').click().catch(() => {})
await seite.waitForSelector('[data-kita="kindblatt"]', { state: 'detached', timeout: 15000 }).catch(() => {})
await seite.waitForTimeout(600)
r = await prisma.kindAufenthalt.findFirst({ where: { kindId: dora, datum: heute } })
check('Der Satz ist keine Sperre: Dora lässt sich trotzdem buchen — sie steht unter „gegangen"',
  !!r?.gehen && await zeile(seite, dora).getAttribute('data-stand') === 'gegangen', `gehen=${r?.gehen}`)

// ══ 6. Geburtstage ═════════════════════════════════════════════════════════
console.log('\n=== 6. Geburtstage ===')
const tagKurz = tag => `${KURZ[wochentag(tag) - 1]} ${tag.slice(8, 10)}.${tag.slice(5, 7)}.`
check('Über der Liste der Gruppe: „Geburtstag — heute: Emil … (wird 5) · … Finn … (wird 4)" — Gina (in zehn Tagen) steht dort nicht',
  await textVon(liste(seite).locator('[data-kita="geburtstage"]')) === `Geburtstag — heute: Emil Heimwegbrowser (wird ${gEmil.wird}) · ${tagKurz(gFinn.tag)}: Finn Heimwegbrowser (wird ${gFinn.wird})`,
  await textVon(liste(seite).locator('[data-kita="geburtstage"]')))
check('An Emils Zeile steht es auch: „Hat heute Geburtstag — wird 5" — und an keiner anderen',
  await textVon(zeile(seite, emil).locator('[data-kita="geburtstag"]')) === `Hat heute Geburtstag — wird ${gEmil.wird}`
    && await liste(seite).locator('[data-abschnitt] [data-kita="geburtstag"]').count() === 1,
  await textVon(zeile(seite, emil).locator('[data-kita="geburtstag"]')))
await blattAuf(seite, emil)
check('… und auf seinem Blatt', await textVon(blatt(seite).locator('[data-kita="blatt-geburtstag"]')) === `Emil hat heute Geburtstag und wird ${gEmil.wird}.`)
await blattZu(seite)
const karte = seite.locator('[data-kita="geburtstage-leitung"]')
t = await karte.locator('[data-geburtstag]').evaluateAll(l => l.map(z => z.innerText.replace(/\s+/g, ' ').trim()))
check('Die Übersicht der Leitung: vierzehn Tage voraus, in der Reihenfolge der Tage — Emil (heute), Finn, Gina; Hanna (in fünfzehn Tagen) nicht',
  t.join(' | ') === [`heute Emil Heimwegbrowser wird ${gEmil.wird}`, `${tagKurz(gFinn.tag)} Finn Heimwegbrowser wird ${gFinn.wird}`, `${tagKurz(gGina.tag)} Gina Heimwegbrowser wird ${gGina.wird}`].join(' | '),
  t.join(' | '))
const seitentext = await seite.locator('body').innerText()
check('Nirgends auf der Seite steht ein Geburtsdatum — nicht das Jahr, nicht der Tag in Zahlen mit Jahr',
  [gEmil, gFinn, gGina, gHanna].every(g => !seitentext.includes(g.geburtsdatum) && !seitentext.includes(`${g.geburtsdatum.slice(8, 10)}.${g.geburtsdatum.slice(5, 7)}.${g.geburtsdatum.slice(0, 4)}`)))
await bild(seite, 'heimweg-4-uebersicht')
await karte.locator(`[data-geburtstag="${finn}"] button`).click().catch(() => {})
await seite.waitForSelector('[data-kita="akte"]', { timeout: 20000 }).catch(() => {})
check('Ein Tipp auf Finn öffnet seine Akte', /Finn Heimwegbrowser/.test(await textVon(seite.locator('[role="dialog"]'))))
await akteZu(seite)
await lt.ctx.close()

// ══ 7. Am Telefon ══════════════════════════════════════════════════════════
console.log('\n=== 7. Am Telefon ===')
const tel = await sitzung(MAIL.leitung, TELEFON)
await zuHeute(tel.seite); await gruppeAuf(tel.seite)
await tel.seite.locator(`[data-gruppe="${G1}"] [data-kita="heimwege"] [data-kita="heimwege-alle"]`).click().catch(() => {})
t = await ueberbreit(tel.seite)
check('Die Liste mit „Wer geht wann" (alle acht, mit dem langen Hinweis) macht die Seite am Telefon nicht breiter als den Bildschirm', t <= 0, `${t}px`)
t = await unlesbar(tel.seite, `[data-gruppe="${G1}"]`)
check('Jeder Knopf darin hebt sich vom Grund ab', t.length === 0, t.join(' · '))
await bild(tel.seite, 'heimweg-5-telefon-liste')
await tel.seite.locator('[data-kita-reiter="kinder"]').click().catch(() => {})
await tel.seite.waitForSelector(`[data-kita="kinderliste"] [data-kind="${mia}"]`, { timeout: 30000 }).catch(() => {})
await akteAuf(tel.seite, mia)
await abschnitt(tel.seite).scrollIntoViewIfNeeded().catch(() => {})
t = await dialogLage(tel.seite)
check('Mias Akte am Telefon: ganz im Fenster, und keine Zeile des Heimwegs ragt über den Rand', lageGut(t), JSON.stringify(t))
/*
 * GEMESSEN, NICHT GELESEN: Passt das gewählte Wort in seine Auswahl? Der WERT einer Auswahl stimmt auch dann, wenn
 * die Darstellung ihn abschneidet — so stand am Telefon „wird abgel" da, und die erste Fassung dieser Prüfung war
 * grün. Verglichen wird die Breite des Wortes in der Schrift der Auswahl mit dem Platz darin (ohne den Pfeil).
 */
t = await abschnitt(tel.seite).locator('select').evaluateAll(l => l.map(el => {
  const stil = getComputedStyle(el)
  const stift = document.createElement('canvas').getContext('2d')
  stift.font = `${stil.fontWeight} ${stil.fontSize} ${stil.fontFamily}`
  const wort = el.options[el.selectedIndex]?.text ?? ''
  return { wort, breit: Math.ceil(stift.measureText(wort).width), platz: Math.floor(el.clientWidth - parseFloat(stil.paddingLeft) - parseFloat(stil.paddingRight) - 24) }
}))
check('In jeder Auswahl ist das gewählte Wort ganz zu lesen — „geht allein" wie „wird abgeholt"',
  t.length === 2 && t.map(a => a.wort).sort().join() === 'geht allein,wird abgeholt' && t.every(a => a.breit <= a.platz),
  JSON.stringify(t))
// Dasselbe für den Platzhalter des Hinweises: Er stand zuerst mit einem Beispiel da und war am Telefon mitten im Wort zu Ende.
t = await abschnitt(tel.seite).locator('input[type="text"]').evaluateAll(l => l.map(el => {
  const stil = getComputedStyle(el)
  const stift = document.createElement('canvas').getContext('2d')
  stift.font = `${stil.fontWeight} ${stil.fontSize} ${stil.fontFamily}`
  return { wort: el.placeholder, breit: Math.ceil(stift.measureText(el.placeholder).width), platz: Math.floor(el.clientWidth - parseFloat(stil.paddingLeft) - parseFloat(stil.paddingRight)) }
}))
check('Auch der Platzhalter des Hinweises ist ganz zu lesen — in beiden Zeilen',
  t.length === 2 && t.every(a => a.wort.length > 10 && a.breit <= a.platz), JSON.stringify(t))
await bild(tel.seite, 'heimweg-6-telefon-akte')
await tel.ctx.close()

// ══ 8. Die Eltern ══════════════════════════════════════════════════════════
console.log('\n=== 8. Was die Eltern sehen ===')
const mu = await sitzung(MAIL.mutter, TELEFON)
await mu.seite.waitForSelector('[data-eltern="kinder"]', { timeout: 30000 }).catch(() => {})
const karteMia = mu.seite.locator(`[data-eltern-kind="${mia}"]`)
t = await karteMia.locator('[data-eltern="heimweg"] li').evaluateAll(l => l.map(z => z.innerText.replace(/\s+/g, ' ').trim()))
check('Die Mutter landet bei ihren Kindern — und bei Mia steht „Fester Heimweg" mit beiden Tagen, in Worten, mit dem Hinweis',
  pfad(mu.seite) === '/eltern' && t.join(' | ') === [[W, `${NAMEN[W - 1]}: geht um 15:00 allein · mit Lena aus der 4b`], [W3, `${NAMEN[W3 - 1]}: wird um 13:00 abgeholt`]].sort((a, b) => a[0] - b[0]).map(x => x[1]).join(' | '),
  t.join(' | '))
/*
 * §361 Bis dahin stand hier „ändern kann es nur die Einrichtung", und im Abschnitt gab es nichts zum Antippen; für
 * ein Kind ohne Heimweg stand er gar nicht da. Seit die Eltern erklären können, steht er bei jedem Kind — mit genau
 * EINEM Knopf. Was hinter dem Knopf geschieht, prüft `kita-eltern-erklaerung.mjs`.
 */
check('Darunter steht, dass es so in der Einrichtung gilt und sich mit einer Erklärung ändern lässt — im Abschnitt gibt es dafür genau einen Knopf und nichts zum Ausfüllen',
  /So gilt es in der Einrichtung\. Ändern können Sie es mit einer Erklärung/.test(await textVon(karteMia.locator('[data-eltern="heimweg"]')))
    && (await karteMia.locator('[data-eltern="heimweg"] button').evaluateAll(l => l.map(k => k.innerText.trim()))).join() === 'Heimweg erklären'
    && await karteMia.locator('[data-eltern="heimweg"]').locator('input, select, a').count() === 0)
check('GEGENPROBE: Bei Max (kein Heimweg) steht keine Liste — sondern, dass kein fester Heimweg eingetragen ist',
  await mu.seite.locator(`[data-eltern-kind="${max}"] [data-eltern="heimweg"]`).count() === 1
    && await mu.seite.locator(`[data-eltern-kind="${max}"] [data-eltern="heimweg"] li`).count() === 0
    && /^Es ist kein fester Heimweg eingetragen\./.test(await textVon(mu.seite.locator(`[data-eltern-kind="${max}"] [data-eltern="heimweg-leer"]`))))
t = await ueberbreit(mu.seite)
check('Die Seite der Eltern ist am Telefon nicht breiter als der Bildschirm', t <= 0, `${t}px`)
await bild(mu.seite, 'heimweg-7-eltern')
await mu.ctx.close()

// ══ Schluss ════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
check('Keine Seite hat einen Fehler geworfen', ausnahmen.length === 0, ausnahmen.join(' · '))
check('React hat nichts beanstandet (doppelte Schlüssel, falsch geschachtelte Elemente)', warnungen.length === 0, warnungen.join(' · '))
await browser.close()
await endzustand()
check('Endzustand: Edition aus, kein Heimweg, kein Haus, kein Kind, kein Konto dieser Prüfung',
  !(await prisma.customer.findUnique({ where: { id: A } }))?.kitaEdition && await prisma.kindHeimweg.count({ where: { customerId: A } }) === 0
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { locationId: H1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fail ? 1 : 0)
