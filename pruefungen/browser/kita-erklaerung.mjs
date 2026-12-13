// Nachweis (Browser) §360: die Seite der Leitung zu den Erklärungen der Eltern —
// in der Übersicht, DASS etwas wartet, und in der Akte des Kindes, WAS.
//
//     node pruefungen/browser/kita-erklaerung.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `ap-kita-erklaerung` NICHT ZEIGEN KANN
// Die Regeln und die Schnittstellen sind dort bewiesen. Hier geht es um das,
// was die Leitung auf dem Bildschirm vorfindet — mit einem echten Browser:
//
//   • Die Übersicht nennt die Kinder, für die eine Erklärung wartet (die
//     älteste zuerst), markiert, wo damit schon ein „geht allein" entfallen
//     ist — und nennt weder ein Kind ohne Erklärung noch eines, dessen
//     Betreuung beendet ist.
//   • Von dort geht die Akte auf; oben steht der Hinweis mit dem Sprung zur
//     Erklärung. Neben der Erklärung steht Tag für Tag, was sich mit der
//     Übernahme in der Akte ändert: neu, anders, entfällt, bleibt. Ein Tag,
//     an dem das Kind damit allein gehen darf, ist hervorgehoben, und vor
//     dem Übernehmen fragt die Seite noch einmal nach. „Nein" schickt nichts.
//   • Nach dem Übernehmen steht die erklärte Woche in der Akte, der Abschnitt
//     „Fester Heimweg" darüber hat neu eingelesen (ohne den Hinweis, er sei
//     veraltet) — AUSSER dort war etwas getippt: Dann bleibt das Getippte.
//   • Abgelehnt wird mit einem Satz; ohne ihn geht keine Anfrage hinaus.
//   • Haben zwei Sorgeberechtigte Verschiedenes erklärt, steht das bei der
//     offenen Erklärung.
//   • Ändert sich die Akte, während die Erklärung offen ist, wird das
//     Übernehmen abgewiesen; danach steht der Vergleich neu da — mit dem Tag,
//     der sonst ungesehen entfallen wäre.
//   • Zieht die Mutter zurück, während die Leitung die Akte offen hat, bleibt
//     die Meldung stehen, obwohl der Kasten verschwindet.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus mit einer Gruppe, eigenen Kindern
// und Zugängen), nichts Gedeckeltes zählen (genaue Texte und Zahlen), jede
// Fähigkeit mit Gegenprobe.
//
// WAS SIE MISST, STATT ES ZU LESEN
// Ob der Dialog ganz im Fenster steht, ob am Telefon nichts über den Rand
// ragt, ob die Schrift der Knöpfe sich vom Grund abhebt — und ob der Sprung
// „Zur Erklärung" sie wirklich ins Bild holt.
//
// WAS SIE NICHT PRÜFEN KANN
// Ein echtes Telefon — das hier ist ein Browser in Telefonbreite. Und dass
// die Leitung den Vergleich LIEST, bevor sie übernimmt.
//
// WAS SIE NICHT PRÜFT
// Die Nachricht an die Eltern (dass sie hinausgeht, zählt `ap-kita-erklaerung`)
// und die Seite der Eltern — die gibt es noch nicht (§361).

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'ek-browser-haus'
const G1 = 'ek-browser-gruppe-eins'
const MARKE = 'ek-browser'
const NACHNAME = 'Erklärbrowser'
const MAIL = {
  leitung: 'ek-browser-leitung@pruefung.test', mutter: 'ek-browser-mutter@pruefung.test', vater: 'ek-browser-vater@pruefung.test',
}
const MUTTER = 'Erklärung Browser Mutter', VATER = 'Erklärung Browser Vater'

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
  for (const m of ['kindErklaerung', 'kindHeimweg', 'kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[m].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: G1 } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { unitId: G1 } })
  await prisma.planningUnit.deleteMany({ where: { id: G1 } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  // Diese Prüfung erzeugt keinen Fehlversuch absichtlich. Sollte einer entstehen (ein Kennwort, das der Server
  // nicht annimmt), bliebe er sonst je Konto liegen — und die Gegenproben fahren sie viele Male hintereinander.
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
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
 * sucht nach den Kindern des eigenen Hauses und findet sie nicht. Die Lehre steht in `am-kita-heimweg.mjs` und
 * `ap-kita-erklaerung.mjs`; in eine neue Datei gehört sie von Anfang an.
 */
{
  const da = new Set((await prisma.kind.findMany({ where: { customerId: A }, select: { id: true } })).map(k => k.id))
  for (const [modell, was] of [['kindErklaerung', 'Erklärung(en)'], ['kindHeimweg', 'Heimweg-Zeile(n)']]) {
    const ohneKind = (await prisma[modell].findMany({ where: { customerId: A }, select: { id: true, kindId: true } }))
      .filter(z => !da.has(z.kindId)).map(z => z.id)
    if (ohneKind.length > 0) {
      await prisma[modell].deleteMany({ where: { id: { in: ohneKind } } })
      console.log(`(Vor dem Start weggeräumt: ${ohneKind.length} ${was} ohne Kind — von einem früheren, roten Lauf.)`)
    }
  }
}

// ══ Einrichten ═════════════════════════════════════════════════════════════
const hash = await bcrypt.hash('Test1234!', 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Erklärung', address: 'Prüfweg 18', city: 'Berlin', state: 'BE', adminId: MARKE } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Erklärgruppe', type: 'gruppe', sortOrder: 1 } })
const uLeitung = await prisma.user.create({ data: { email: MAIL.leitung, name: 'Erklärung Browser Leitung', role: 'admin', passwordHash: hash, customerId: A, locationId: H1 } })

const okun = await anmelden('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const traeger = await anmelden('gf@kita-regenbogen.de')
const heute = (await sende(traeger, '/api/kita/uebersicht', 'GET')).body.tag
if (!/^\d{4}-\d{2}-\d{2}$/.test(heute ?? '')) {
  console.log('✗ Der Server nennt keinen Tag — nichts gemessen.')
  await endzustand(); await prisma.$disconnect(); process.exit(1)
}
/*
 * ERST DER TÄGLICHE LAUF, DANN DIE ELTERNKONTEN
 * Der erste Aufruf der Übersicht stößt an einem Tag das Aufräumen an — und das entfernt jedes Konto mit der Rolle
 * „sorgeberechtigt", an dem (noch) kein Kind hängt (README, „Die Lehre aus dem täglichen Lauf").
 */
for (let n = 0; n < 120; n++) {
  const stand = await prisma.orgSettings.findUnique({ where: { customerId: A }, select: { kitaAufgeraeumtAm: true } })
  if (stand?.kitaAufgeraeumtAm && stand.kitaAufgeraeumtAm >= heute) break
  await new Promise(f => setTimeout(f, 250))
}
const uMutter = await prisma.user.create({ data: { email: MAIL.mutter, name: MUTTER, role: 'sorgeberechtigt', passwordHash: hash, customerId: A } })
const uVater = await prisma.user.create({ data: { email: MAIL.vater, name: VATER, role: 'sorgeberechtigt', passwordHash: hash, customerId: A } })
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const T = n => tagPlus(heute, n)

const AB = T(-200)
const kind = async vorname => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname: NACHNAME, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId: G1, von: AB } })
  return k.id
}
/*
 * Wer hier wohnt, und was jeweils wartet (keine Betreuungszeiten: In der Akte stehen Montag bis Freitag):
 *
 *   Anna   Akte: Mo 14:00 abgeholt · Mi 12:30 abgeholt · Do 12:00 abgeholt
 *          erklärt: Mo 15:00 ALLEIN · Mi 12:30 abgeholt        → anders (neu allein), bleibt, entfällt
 *   Bodo   Akte leer; die Mutter erklärt Di allein, der Vater danach Di abgeholt → zwei Zugänge; wird abgelehnt
 *   Cleo   Akte: Fr 13:00 allein; die Mutter erklärt „kein fester Heimweg" → der Freitag ist sofort entfallen
 *   Dora   keine Erklärung — die Gegenprobe
 *   Emil   Akte leer; erklärt: Mo 15:00 allein. Während die Akte offen ist, trägt ein zweites Gerät den Freitag ein
 *   Finn   Akte leer; erklärt: Mi 12:00 abgeholt. Die Leitung tippt vorher im Abschnitt „Fester Heimweg"
 *   Gina   erklärt: Do 14:00 abgeholt — und zieht zurück, während die Leitung die Akte offen hat
 *   Hanna  erklärt: Mo 12:00 abgeholt — danach endet ihre Betreuung (gestern)
 *   Ida    erklärt fünf Tage mit einem langen Hinweis — für das Telefon
 *   Jona   erklärt: Mi 13:00 abgeholt. Die Leitung tippt ihren Satz zum Ablehnen — und die Mutter ersetzt
 *          die Erklärung inzwischen durch „Mi 14:30"
 */
const anna = await kind('Anna'), bodo = await kind('Bodo'), cleo = await kind('Cleo'), dora = await kind('Dora')
const emil = await kind('Emil'), finn = await kind('Finn'), gina = await kind('Gina'), hanna = await kind('Hanna'), ida = await kind('Ida')
const jona = await kind('Jona')
const ALLE = [anna, bodo, cleo, dora, emil, finn, gina, hanna, ida, jona]
const verbinde = async (kindId, name, userId, verhaeltnis) => {
  const k = await sende(traeger, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis, sorgeberechtigt: true })
  if (k.status !== 200 && k.status !== 201) throw new Error(`Kontakt ${name}: HTTP ${k.status} ${JSON.stringify(k.body).slice(0, 160)}`)
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
}
for (const k of ALLE) await verbinde(k, MUTTER, uMutter.id, 'Mutter')
await verbinde(bodo, VATER, uVater.id, 'Vater')

const leitungApi = await anmelden(MAIL.leitung)
const mutter = await anmelden(MAIL.mutter), vater = await anmelden(MAIL.vater)
/* Ein zweites Gerät der Einrichtung speichert den Heimweg in der Akte: erst lesen, dann mit der gelesenen Fassung (§357). */
const heimweg = async (kindId, woche) => {
  const fassung = (await sende(leitungApi, `/api/kita/kinder/${kindId}`, 'GET')).body?.heimwegFassung
  const r = await sende(leitungApi, `/api/kita/kinder/${kindId}/heimweg`, 'PUT', { heimweg: woche, fassung })
  if (r.status !== 200) throw new Error(`Heimweg über die Schnittstelle: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
  return r
}
/* Eltern erklären über ihre Schnittstelle — mit Name und Kennwort, wie auf ihrer Seite (die es noch nicht gibt, §361). */
const erklaere = async (wer, kindId, woche, name) => {
  const r = await sende(wer, '/api/eltern/heimweg', 'POST', { kindId, heimweg: woche, name, passwort: 'Test1234!' })
  if (r.status !== 201) throw new Error(`Erklärung über die Schnittstelle: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
  return r.body
}
const zeilenVon = kindId => prisma.kindHeimweg.findMany({ where: { kindId }, orderBy: { wochentag: 'asc' } })
const wocheVon = async kindId => (await zeilenVon(kindId)).map(z => `${z.wochentag} ${z.um} ${z.art}`).join(' | ')
const erklaerungenVon = kindId => prisma.kindErklaerung.findMany({ where: { kindId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] })
const standVon = async kindId => (await erklaerungenVon(kindId)).map(z => z.status).join()

const LANG = 'mit der großen Schwester Lena-Marie aus der 4b, die an der Pforte wartet, bis die Hausaufgabenbetreuung zu Ende ist'.slice(0, 120)
await heimweg(anna, [
  { wochentag: 1, um: '14:00', art: 'abholung' }, { wochentag: 3, um: '12:30', art: 'abholung', hinweis: 'holt die Oma' },
  { wochentag: 4, um: '12:00', art: 'abholung' },
])
await heimweg(cleo, [{ wochentag: 5, um: '13:00', art: 'allein' }])
const eAnna = await erklaere(mutter, anna, [
  { wochentag: 1, um: '15:00', art: 'allein', hinweis: 'mit Lena aus der 4b' }, { wochentag: 3, um: '12:30', art: 'abholung', hinweis: 'holt die Oma' },
], 'erklärung browser MUTTER')
/* Der Satz, unter dem die Unterschrift steht — so, wie die Mutter ihn in ihrem Zugang liest. */
const wortlautAnna = (await sende(mutter, '/api/eltern/heimweg', 'GET')).body.kinder?.find(k => k.kindId === anna)?.offen?.wortlaut ?? ''
const eBodoMutter = await erklaere(mutter, bodo, [{ wochentag: 2, um: '15:00', art: 'allein' }], MUTTER)
const eBodo = await erklaere(vater, bodo, [{ wochentag: 2, um: '15:00', art: 'abholung' }], VATER)
const eCleo = await erklaere(mutter, cleo, [], MUTTER)
const eEmil = await erklaere(mutter, emil, [{ wochentag: 1, um: '15:00', art: 'allein' }], MUTTER)
const eFinn = await erklaere(mutter, finn, [{ wochentag: 3, um: '12:00', art: 'abholung' }], MUTTER)
const eGina = await erklaere(mutter, gina, [{ wochentag: 4, um: '14:00', art: 'abholung' }], MUTTER)
const eHanna = await erklaere(mutter, hanna, [{ wochentag: 1, um: '12:00', art: 'abholung' }], MUTTER)
await prisma.kind.update({ where: { id: hanna }, data: { betreuungBis: T(-1) } })
const eIda = await erklaere(mutter, ida, [1, 2, 3, 4, 5].map(w => ({ wochentag: w, um: '16:00', art: w === 5 ? 'allein' : 'abholung', hinweis: w === 1 ? LANG : null })), MUTTER)
const eJona = await erklaere(mutter, jona, [{ wochentag: 3, um: '13:00', art: 'abholung' }], MUTTER)

console.log('Ausgangszustand: Edition an, ein eigenes Haus mit einer Gruppe und zehn Kindern; für neun liegt eine Erklärung vor.\n')

// Deutsche Umgebung für den Browser und das Bild der ganzen Seite: Begründung in `kita-nachweise.mjs`.
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: BILDER ? 2 : 1, isMobile: true, hasTouch: true, locale: 'de-DE' }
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
  for (const f of el.querySelectorAll('input, select, textarea, button, blockquote, li')) {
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
const akteZu = async seite => {
  await seite.locator('[role="dialog"] button[aria-label="Schließen"]').first().click({ force: true }).catch(() => {})
  await seite.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 10000 }).catch(() => {})
}
const zuHeute = async seite => {
  await seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-kita="uebersicht"]', { timeout: 30000 }).catch(() => {})
  await seite.waitForTimeout(500)
}
const zuDenKindern = async seite => {
  await seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
  await seite.waitForSelector('[data-kita-reiter="kinder"]', { timeout: 30000 }).catch(() => {})
  await seite.locator('[data-kita-reiter="kinder"]').click().catch(() => {})
  await seite.waitForSelector(`[data-kita="kinderliste"] [data-kind="${anna}"]`, { timeout: 30000 }).catch(() => {})
}
const akteAuf = async (seite, kindId) => {
  await seite.locator(`[data-kita="kinderliste"] [data-kind="${kindId}"]`).click().catch(() => {})
  await seite.waitForSelector('[data-kita="akte"] [data-kita="erklaerungen"]', { timeout: 20000 }).catch(() => {})
  await seite.waitForTimeout(400)
}
const block = seite => seite.locator('[data-kita="offene-erklaerungen"]')
const schalter = (seite, vorname) => block(seite).locator('[data-kita="erklaerung-oeffnen"]', { hasText: `${vorname} ${NACHNAME}` })
/** Von der Übersicht aus: der Tipp auf „… — prüfen" öffnet die Akte. */
const pruefen = async (seite, vorname) => {
  await schalter(seite, vorname).click().catch(() => {})
  await seite.waitForSelector('[data-kita="akte"] [data-kita="erklaerungen"]', { timeout: 20000 }).catch(() => {})
  await seite.waitForTimeout(400)
}
const akte = seite => seite.locator('[data-kita="akte"]')
const abschnitt = seite => akte(seite).locator('[data-kita="erklaerungen"]')
const kasten = seite => abschnitt(seite).locator('[data-kita="erklaerung-wartet"]')
const editor = seite => akte(seite).locator('[data-kita="heimweg"]')
const aenderungen = seite => kasten(seite).locator('[data-aenderung]')
  .evaluateAll(l => l.map(z => `${z.getAttribute('data-aenderung')}:${z.getAttribute('data-was')}`).join())
const aenderung = (seite, w) => textVon(kasten(seite).locator(`[data-aenderung="${w}"]`))
/** Welche Tage im Abschnitt „Fester Heimweg" angehakt sind — mit Uhrzeit und Art. */
const imEditor = seite => editor(seite).locator('[data-heimweg-zeile]').evaluateAll(l => l.flatMap(z => {
  const w = z.getAttribute('data-heimweg-zeile')
  if (!z.querySelector(`[name="heimweg-an-${w}"]`)?.checked) return []
  return [`${w} ${z.querySelector(`[name="heimweg-um-${w}"]`)?.value} ${z.querySelector(`[name="heimweg-art-${w}"]`)?.value}`]
}).join(' | '))
const verlauf = async seite => {
  const d = abschnitt(seite).locator('[data-kita="erklaerung-verlauf"]')
  if (await d.count() === 0) return []
  if (!(await d.evaluate(el => el.open))) await d.locator('summary').click().catch(() => {})
  return d.locator('[data-erklaerung]').evaluateAll(l => l.map(z => `${z.getAttribute('data-status')}: ${z.innerText.replace(/\s+/g, ' ').trim()}`))
}
let t, r

// ══ 1. Die Übersicht ═══════════════════════════════════════════════════════
console.log('=== 1. Die Übersicht sagt, FÜR WEN etwas wartet ===')
check('(Ausgangslage) Neun Kinder haben je eine offene Erklärung, Bodo dazu eine ersetzte; Cleos „Freitag allein" ist schon weg, Annas Akte steht unverändert',
  await prisma.kindErklaerung.count({ where: { kindId: { in: ALLE }, status: 'eingereicht' } }) === 9
    && await standVon(bodo) === 'ersetzt,eingereicht' && await standVon(dora) === ''
    && await wocheVon(cleo) === '' && await wocheVon(anna) === '1 14:00 abholung | 3 12:30 abholung | 4 12:00 abholung',
  `${await standVon(bodo)} · Cleo „${await wocheVon(cleo)}" · Anna „${await wocheVon(anna)}"`)

const lt = await sitzung(MAIL.leitung)
const seite = lt.seite
const dialoge = []
let dialogAntwort = 'annehmen'
seite.on('dialog', async d => { dialoge.push(d.message()); await (dialogAntwort === 'annehmen' ? d.accept() : d.dismiss()).catch(() => {}) })
const entscheidungen = []
seite.on('request', a => { if (a.method() === 'PATCH' && /\/api\/kita\/erklaerungen\/[^/]+$/.test(new URL(a.url()).pathname)) entscheidungen.push(a.postData() ?? '') })
/** Ein Klick im Kasten, der eine Entscheidung hinausschickt — und was der Server geantwortet hat. */
const entscheide = async knopf => {
  const antwort = seite.waitForResponse(a => a.request().method() === 'PATCH' && /\/api\/kita\/erklaerungen\/[^/]+$/.test(new URL(a.url()).pathname), { timeout: 15000 }).catch(() => null)
  await kasten(seite).locator(`[data-kita="${knopf}"]`).click().catch(() => {})
  const a = await antwort
  await seite.waitForTimeout(1500)   // die Akte lädt nach
  return a?.status() ?? 0
}

await zuHeute(seite)
t = await block(seite).locator('[data-kita="erklaerung-oeffnen"]').evaluateAll(l => l.map(z => z.innerText.replace(/\s+/g, ' ').trim()))
check('Die Übersicht nennt GENAU die acht Kinder, über deren Erklärung zu entscheiden ist — die älteste zuerst, bei Cleo mit „schon entfallen"',
  t.join(' | ') === ['Anna', 'Bodo', 'Cleo', 'Emil', 'Finn', 'Gina', 'Ida', 'Jona'].map(n => `${n} ${NACHNAME} — prüfen${n === 'Cleo' ? ' · schon entfallen' : ''}`).join(' | '),
  t.join(' | '))
t = await textVon(block(seite))
check('Darüber steht, worum es geht — und was „schon entfallen" heißt; was erklärt wurde, steht hier NICHT',
  /Für 8 Kinder warten Erklärungen der Eltern zum Heimweg/.test(t) && /gilt die Erklärung erst, wenn die Einrichtung sie übernommen hat/.test(t)
    && /Mit „schon entfallen" markiert: Dort haben die Eltern ein „geht allein" zurückgenommen — das gilt bereits/.test(t)
    && !/15:00|Lena|Mutter|Vater/.test(t), t.slice(0, 330))
check('GEGENPROBE: Dora (keine Erklärung) steht nicht da — und Hanna auch nicht: Ihre Betreuung ist beendet, es gäbe nichts zu entscheiden',
  await schalter(seite, 'Dora').count() === 0 && await schalter(seite, 'Hanna').count() === 0
    && (await erklaerungenVon(hanna))[0]?.status === 'eingereicht')
t = await unlesbar(seite, '[data-kita="offene-erklaerungen"]')
check('Die Schrift der Schaltflächen hebt sich vom Grund ab', t.length === 0, t.join(' · '))
await bild(seite, 'erklaerung-1-uebersicht')

// ══ 2. Anna: übernehmen, mit einem neuen „allein" ══════════════════════════
console.log('\n=== 2. Die Akte: was erklärt wurde, was sich damit ändert — und Übernehmen ===')
await pruefen(seite, 'Anna')
check('Der Tipp auf „Anna … — prüfen" öffnet Annas Akte; oben steht, dass eine Erklärung wartet',
  /Anna Erklärbrowser/.test(await textVon(seite.locator('[role="dialog"] h2, [role="dialog"] h3').first()))
    && /Eine Erklärung der Eltern zum Heimweg wartet\. In der Akte gilt sie erst, wenn du sie übernommen hast\./.test(await textVon(akte(seite).locator('[data-kita="akte-erklaerung-wartet"]'))),
  `${await textVon(seite.locator('[role="dialog"] h2, [role="dialog"] h3').first())} · ${await textVon(akte(seite).locator('[data-kita="akte-erklaerung-wartet"]'))}`)
await akte(seite).locator('[data-kita="akte-erklaerung-wartet"]').click().catch(() => {})
await seite.waitForTimeout(1200)
t = await kasten(seite).evaluate(el => { const b = el.getBoundingClientRect(); return { oben: Math.round(b.top), hoch: innerHeight } }).catch(() => ({ oben: -1, hoch: 0 }))
check('„Zur Erklärung" holt sie ins Bild: Der Kasten beginnt im Fenster', t.oben >= 0 && t.oben < t.hoch - 100, `oben ${t.oben}px von ${t.hoch}px`)
t = await textVon(kasten(seite).locator('[data-kita="erklaerung-von"]'))
check('Wer erklärt hat: der Name, wie er GETIPPT wurde — und daneben der, unter dem die Einrichtung den Zugang führt',
  /unterschrieben mit Name und Kennwort als „erklärung browser MUTTER“ — in der Akte geführt als Erklärung Browser Mutter\./.test(t)
    && /Eingereicht am \d{2}\.\d{2}\.\d{4} um \d{2}:\d{2}/.test(t), t)
t = await textVon(kasten(seite).locator('[data-kita="erklaerung-wortlaut"]'))
check('Der Satz, unter dem die Unterschrift steht — WÖRTLICH der, den die Mutter in ihrem Zugang liest',
  wortlautAnna.length > 80 && t === wortlautAnna.replace(/\s+/g, ' ').trim()
    && /für Anna:/.test(t) && /Montag 15:00 Uhr geht allein; Mittwoch 12:30 Uhr wird abgeholt/.test(t), t.slice(0, 220))
check('Tag für Tag, was sich mit der Übernahme ändert: der Montag ANDERS, der Mittwoch BLEIBT, der Donnerstag ENTFÄLLT — drei Zeilen, nicht mehr',
  await aenderungen(seite) === '1:anders,3:bleibt,4:entfaellt', await aenderungen(seite))
t = [await aenderung(seite, 1), await aenderung(seite, 3), await aenderung(seite, 4)]
check('… in Worten: was bisher dasteht und was künftig gilt — mit dem Hinweis für die Gruppe',
  t[0].startsWith('Montag — statt „wird um 14:00 abgeholt“ künftig: geht um 15:00 allein') && t[0].endsWith('Hinweis für die Gruppe: „mit Lena aus der 4b“')
    && t[1] === 'Mittwoch — bleibt: wird um 12:30 abgeholt Hinweis für die Gruppe: „holt die Oma“'
    && t[2] === 'Donnerstag — entfällt (bisher: wird um 12:00 abgeholt)', t.join(' | '))
check('KERN: Am Montag — und nur dort — steht hervorgehoben „darf damit allein gehen"',
  await kasten(seite).locator('[data-kita="erklaerung-neu-allein"]').count() === 1
    && await textVon(kasten(seite).locator('[data-aenderung="1"] [data-kita="erklaerung-neu-allein"]')) === 'darf damit allein gehen')
check('GEGENPROBE: Kein Hinweis auf schon Entfallenes und keiner auf einen zweiten Zugang — beides trifft bei Anna nicht zu',
  await kasten(seite).locator('[data-kita="erklaerung-sofort"]').count() === 0 && await kasten(seite).locator('[data-kita="erklaerung-zwei"]').count() === 0)
check('Der Abschnitt „Fester Heimweg" darüber zeigt, was JETZT gilt — die Erklärung hat daran nichts geändert',
  await imEditor(seite) === '1 14:00 abholung | 3 12:30 abholung | 4 12:00 abholung', await imEditor(seite))
t = await dialogLage(seite)
check('Der Dialog steht ganz im Fenster, und nichts ragt über seinen Rand', lageGut(t), JSON.stringify(t))
t = await unlesbar(seite, '[data-kita="erklaerungen"]')
check('Die Schrift der Knöpfe im Abschnitt hebt sich vom Grund ab', t.length === 0, t.join(' · '))
await bild(seite, 'erklaerung-2-akte-anna')

dialogAntwort = 'ablehnen'
await kasten(seite).locator('[data-kita="erklaerung-uebernehmen"]').click().catch(() => {})
await seite.waitForTimeout(900)
check('Vor dem Übernehmen fragt die Seite nach — mit dem Tag und der Uhrzeit, an dem Anna dann allein gehen darf',
  dialoge.length === 1 && dialoge[0] === 'Mit der Übernahme darf Anna allein nach Hause gehen: Montag um 15:00. Übernehmen?', dialoge.join(' | '))
check('GEGENPROBE: „Abbrechen" schickt NICHTS — keine Anfrage, die Erklärung wartet, die Akte steht wie vorher',
  entscheidungen.length === 0 && await standVon(anna) === 'eingereicht' && await wocheVon(anna) === '1 14:00 abholung | 3 12:30 abholung | 4 12:00 abholung',
  `${entscheidungen.length} Anfrage(n) · ${await standVon(anna)}`)
dialogAntwort = 'annehmen'
t = await entscheide('erklaerung-uebernehmen')
r = await erklaerungenVon(anna)
check('KERN: Übernommen (200) — in Annas Akte steht jetzt GENAU die erklärte Woche; entschieden hat die Leitung, und mitgegangen ist die Fassung der Akte',
  t === 200 && await wocheVon(anna) === '1 15:00 allein | 3 12:30 abholung' && r[0].status === 'uebernommen' && r[0].entschiedenVon === uLeitung.id
    && entscheidungen.length === 1 && /"aktion":"uebernehmen"/.test(entscheidungen[0]) && /"fassung":"[0-9a-f]{16}"/.test(entscheidungen[0]),
  `HTTP ${t} · ${await wocheVon(anna)} · ${r[0]?.status} · ${entscheidungen[0]}`)
check('Der Kasten ist weg, oben steht kein Hinweis mehr — „Zurzeit wartet keine Erklärung."',
  await kasten(seite).count() === 0 && await akte(seite).locator('[data-kita="akte-erklaerung-wartet"]').count() === 0
    && await textVon(abschnitt(seite).locator('[data-kita="erklaerung-keine"]')) === 'Zurzeit wartet keine Erklärung.',
  await textVon(abschnitt(seite).locator('[data-kita="erklaerung-keine"]')))
check('KERN: Der Abschnitt „Fester Heimweg" hat von selbst neu eingelesen — er zeigt die übernommene Woche, OHNE den Hinweis, er sei veraltet, und Speichern ist frei',
  await imEditor(seite) === '1 15:00 allein | 3 12:30 abholung' && await editor(seite).locator('[data-kita="heimweg-veraltet"]').count() === 0
    && await editor(seite).locator('[data-kita="heimweg-speichern"]').isEnabled().catch(() => false)
    && await editor(seite).locator('[name="heimweg-hinweis-1"]').inputValue().catch(() => '') === 'mit Lena aus der 4b',
  `${await imEditor(seite)} · veraltet: ${await editor(seite).locator('[data-kita="heimweg-veraltet"]').count()}`)
t = await verlauf(seite)
check('Unter „Eine frühere Erklärung" steht sie weiter: die Woche in einer Zeile, und dass die Einrichtung sie übernommen hat',
  t.length === 1 && t[0].startsWith('uebernommen: ') && /Mo 15:00 allein · Mi 12:30 wird abgeholt/.test(t[0]) && /von der Einrichtung übernommen \(\d{2}\.\d{2}\.\d{4} um \d{2}:\d{2}\)/.test(t[0]),
  t.join(' | '))
await bild(seite, 'erklaerung-3-anna-uebernommen')
await akteZu(seite)

// ══ 3. Bodo: zwei Zugänge — und ablehnen ═══════════════════════════════════
console.log('\n=== 3. Zwei Sorgeberechtigte, zwei Erklärungen — und Ablehnen mit einem Satz ===')
await akteAuf(seite, bodo)
t = await textVon(kasten(seite).locator('[data-kita="erklaerung-zwei"]'))
check('KERN: Bei Bodos Erklärung (vom Vater) steht, dass die Mutter davor etwas ANDERES erklärt hat — was, und dass darüber nicht entschieden wurde',
  /Zwei Zugänge, zwei Erklärungen: Davor hat Erklärung Browser Mutter am \d{2}\.\d{2}\.\d{4} um \d{2}:\d{2} etwas anderes erklärt \(Di 15:00 allein\)/.test(t)
    && /Darüber ist nicht entschieden worden — diese Erklärung hat sie ersetzt\. Sprich im Zweifel mit beiden, bevor du übernimmst\./.test(t)
    && /geführt als Erklärung Browser Vater/.test(await textVon(kasten(seite).locator('[data-kita="erklaerung-von"]'))), t)
check('Was sich ändern würde: der Dienstag NEU — „wird abgeholt", also OHNE die Hervorhebung (Gegenprobe zu Annas Montag)',
  await aenderungen(seite) === '2:neu' && await aenderung(seite, 2) === 'Dienstag — neu: wird um 15:00 abgeholt'
    && await kasten(seite).locator('[data-kita="erklaerung-neu-allein"]').count() === 0, `${await aenderungen(seite)} · ${await aenderung(seite, 2)}`)
await kasten(seite).locator('[data-kita="erklaerung-ablehnen"]').click().catch(() => {})
await seite.waitForTimeout(300)
const vorAblehnen = entscheidungen.length
await kasten(seite).locator('[data-kita="erklaerung-ablehnen-senden"]').click().catch(() => {})
await seite.waitForTimeout(700)
check('Ablehnen OHNE einen Satz: Die Seite sagt, was fehlt — und schickt nichts',
  await textVon(kasten(seite).locator('[data-kita="erklaerung-grund-fehler"]')) === 'Bitte schreib den Eltern in einem Satz, warum du nicht übernimmst.'
    && entscheidungen.length === vorAblehnen && await standVon(bodo) === 'ersetzt,eingereicht',
  await textVon(kasten(seite).locator('[data-kita="erklaerung-grund-fehler"]')))
const SATZ = 'Bitte sprecht beide mit uns – eure Erklärungen widersprechen sich (Prüfsatz).'
await kasten(seite).locator('textarea[name="erklaerung-grund"]').fill(`  ${SATZ}  `).catch(() => {})
// Kam dazu, nachdem auf dem Bild dieser Stelle die rote Meldung UNTER dem ausgefüllten Feld stand — und alles grün war.
check('Mit dem getippten Satz ist die Meldung „es fehlt ein Satz" weg — sie steht nicht rot unter einem Feld, das ausgefüllt ist',
  await kasten(seite).locator('[data-kita="erklaerung-grund-fehler"]').count() === 0,
  await textVon(kasten(seite).locator('[data-kita="erklaerung-grund-fehler"]')))
t = await dialogLage(seite)
check('Mit dem Feld für den Satz steht der Dialog weiter ganz im Fenster', lageGut(t), JSON.stringify(t))
await bild(seite, 'erklaerung-4-bodo-ablehnen')
await kasten(seite).locator('[data-kita="erklaerung-ablehnen-zurueck"]').click().catch(() => {})
await seite.waitForTimeout(300)
check('„Doch nicht" führt zurück zu den zwei Knöpfen — nichts ist geschickt',
  await kasten(seite).locator('[data-kita="erklaerung-uebernehmen"]').count() === 1 && await kasten(seite).locator('[data-kita="erklaerung-ablehnen-form"]').count() === 0
    && entscheidungen.length === vorAblehnen)
await kasten(seite).locator('[data-kita="erklaerung-ablehnen"]').click().catch(() => {})
await seite.waitForTimeout(300)
check('Der getippte Satz steht noch im Feld — er ist mit „Doch nicht" nicht verworfen',
  (await kasten(seite).locator('textarea[name="erklaerung-grund"]').inputValue().catch(() => '')).trim() === SATZ)
t = await entscheide('erklaerung-ablehnen-senden')
r = await erklaerungenVon(bodo)
const beiDerMutter = (await sende(mutter, '/api/eltern/heimweg', 'GET')).body.kinder?.find(k => k.kindId === bodo)?.verlauf?.[0]
check('KERN: Abgelehnt (200) — an Bodos Akte ändert sich nichts; der Satz liegt verschlüsselt bei der Erklärung, und die Mutter liest ihn in ihrem Zugang, ohne die Leerzeichen am Rand',
  t === 200 && await wocheVon(bodo) === '' && r[1].status === 'abgelehnt' && r[1].entschiedenVon === uLeitung.id && !r[1].grundVerschluesselt.includes('Prüfsatz')
    && beiDerMutter?.status === 'abgelehnt' && beiDerMutter.grund === SATZ,
  `HTTP ${t} · ${r[1]?.status} · bei der Mutter: ${JSON.stringify(beiDerMutter ?? null).slice(0, 160)}`)
t = await verlauf(seite)
check('In der Akte: nichts wartet mehr; unter „2 frühere Erklärungen" steht die abgelehnte mit dem Satz, darunter die ersetzte der Mutter',
  await kasten(seite).count() === 0 && t.length === 2 && t[0].startsWith('abgelehnt: ') && t[0].endsWith(`Euer Satz dazu: ${SATZ}`)
    && t[1].startsWith('ersetzt: ') && /Di 15:00 allein/.test(t[1]) && /durch eine neuere Erklärung ersetzt/.test(t[1])
    && /2 frühere Erklärungen/.test(await textVon(abschnitt(seite).locator('[data-kita="erklaerung-verlauf"] summary'))),
  t.join(' | '))
await akteZu(seite)

// ══ 4. Cleo: schon entfallen ═══════════════════════════════════════════════
console.log('\n=== 4. Ein „geht allein", das die Eltern zurückgenommen haben, ist schon weg ===')
await akteAuf(seite, cleo)
t = await textVon(kasten(seite).locator('[data-kita="erklaerung-sofort"]'))
check('Bei Cleos Erklärung steht, was schon geschehen ist: Der Freitag ist entfallen — und bleibt es, auch wenn die Leitung ablehnt',
  t === 'Schon geschehen: Mit dieser Erklärung ist das „geht allein“ am Freitag entfallen. Das gilt bereits und bleibt so, auch wenn du ablehnst.', t)
t = await textVon(kasten(seite).locator('[data-kita="erklaerung-nichts-neu"]'))
check('… und dass sich mit der Übernahme in der Akte NICHTS mehr ändert: Dort steht schon kein fester Heimweg — keine Zeile im Vergleich',
  t === 'Nichts — in der Akte steht schon genau diese Woche (kein fester Heimweg). Mit der Übernahme ist die Erklärung der Nachweis dafür.'
    && await aenderungen(seite) === '' && await imEditor(seite) === ''
    && /Es soll kein fester Heimweg mehr gelten\./.test(await textVon(kasten(seite).locator('[data-kita="erklaerung-wortlaut"]'))), t)
const dialogeVorher = dialoge.length
t = await entscheide('erklaerung-uebernehmen')
check('Übernommen (200) OHNE Rückfrage — niemand darf damit neu allein gehen; Cleos Akte bleibt leer',
  t === 200 && dialoge.length === dialogeVorher && await standVon(cleo) === 'uebernommen' && await wocheVon(cleo) === '',
  `HTTP ${t} · ${dialoge.length - dialogeVorher} Rückfrage(n) · ${await standVon(cleo)}`)
t = await verlauf(seite)
check('Im Verlauf steht bei ihr, welcher Tag sofort entfallen war',
  t.length === 1 && /kein fester Heimweg/.test(t[0]) && /„geht allein" sofort entfallen: Freitag/.test(t[0]), t.join(' | '))
await akteZu(seite)

// ══ 5. Emil: die Akte ändert sich, während die Erklärung offen ist ═════════
console.log('\n=== 5. Ein zweites Gerät ändert die Akte, während die Erklärung offen ist ===')
await akteAuf(seite, emil)
check('(Ausgangslage) Emils Akte ist leer; die Erklärung brächte den Montag „allein" — eine Zeile, hervorgehoben',
  await aenderungen(seite) === '1:neu' && await kasten(seite).locator('[data-kita="erklaerung-neu-allein"]').count() === 1 && await imEditor(seite) === '',
  await aenderungen(seite))
await heimweg(emil, [{ wochentag: 5, um: '13:00', art: 'abholung' }])
t = await entscheide('erklaerung-uebernehmen')
check('KERN: Übernehmen von dem Stand aus, der auf dem Bildschirm stand, wird abgewiesen (409) — der Freitag des anderen Geräts BLEIBT, die Erklärung wartet weiter',
  t === 409 && await wocheVon(emil) === '5 13:00 abholung' && await standVon(emil) === 'eingereicht', `HTTP ${t} · ${await wocheVon(emil)} · ${await standVon(emil)}`)
t = await textVon(abschnitt(seite).locator('[data-kita="erklaerung-fehler"]'))
check('Die Seite sagt, was geschehen ist (nichts übernommen) und was zu tun ist',
  /^Übernommen ist nichts: In der Akte steht inzwischen ein anderer fester Heimweg als der, mit dem diese Erklärung verglichen wurde\./.test(t)
    && /noch einmal ansehen, was sich mit der Übernahme ändert, und dann erneut entscheiden\.$/.test(t)
    // GEGENPROBE zu Jona (7b): Hier wartet DIESELBE Erklärung weiter — kein „Darunter steht die Erklärung, die JETZT wartet".
    && await abschnitt(seite).locator('[data-kita="erklaerung-fehler-andere"]').count() === 0, t)
check('KERN: Der Vergleich steht NEU da — jetzt mit dem Freitag, der sonst ungesehen entfallen wäre',
  await aenderungen(seite) === '1:neu,5:entfaellt' && await aenderung(seite, 5) === 'Freitag — entfällt (bisher: wird um 13:00 abgeholt)',
  `${await aenderungen(seite)} · ${await aenderung(seite, 5)}`)
check('Der Abschnitt „Fester Heimweg" darüber sagt dasselbe auf seine Weise: Die Akte ist geändert worden — das kam NICHT von dieser Seite',
  await editor(seite).locator('[data-kita="heimweg-veraltet"]').count() === 1
    && /In der Akte steht jetzt: Fr 13:00 wird abgeholt/.test(await textVon(editor(seite).locator('[data-kita="heimweg-veraltet"]'))),
  await textVon(editor(seite).locator('[data-kita="heimweg-veraltet"]')))
await kasten(seite).scrollIntoViewIfNeeded().catch(() => {})
await bild(seite, 'erklaerung-5-emil-inzwischen')
t = await entscheide('erklaerung-uebernehmen')
check('GEGENPROBE: Vom neuen Stand aus geht es (200) — jetzt steht nur noch der Montag in der Akte, die Meldung ist weg, und der Abschnitt darüber hat neu eingelesen',
  t === 200 && await wocheVon(emil) === '1 15:00 allein' && await standVon(emil) === 'uebernommen'
    && await abschnitt(seite).locator('[data-kita="erklaerung-fehler"]').count() === 0
    && await imEditor(seite) === '1 15:00 allein' && await editor(seite).locator('[data-kita="heimweg-veraltet"]').count() === 0,
  `HTTP ${t} · ${await wocheVon(emil)} · im Abschnitt „${await imEditor(seite)}"`)
await akteZu(seite)

// ══ 6. Finn: was getippt ist, bleibt ═══════════════════════════════════════
console.log('\n=== 6. Im Abschnitt „Fester Heimweg" ist etwas getippt — und dann wird übernommen ===')
await akteAuf(seite, finn)
await editor(seite).locator('[name="heimweg-an-5"]').check().catch(() => {})
await editor(seite).locator('[name="heimweg-um-5"]').fill('11:45').catch(() => {})
check('(Ausgangslage) Die Leitung hat im Abschnitt darüber den Freitag angehakt, aber nicht gespeichert', await imEditor(seite) === '5 11:45 allein' && await wocheVon(finn) === '', await imEditor(seite))
t = await entscheide('erklaerung-uebernehmen')
check('Übernommen (200): In Finns Akte steht der Mittwoch der Erklärung', t === 200 && await wocheVon(finn) === '3 12:00 abholung', `HTTP ${t} · ${await wocheVon(finn)}`)
check('KERN: Was getippt war, ist NICHT verschwunden — der Abschnitt hat nicht von selbst neu eingelesen; er sagt, dass die Akte jetzt anders aussieht, und sperrt Speichern',
  await imEditor(seite) === '5 11:45 allein' && await editor(seite).locator('[data-kita="heimweg-veraltet"]').count() === 1
    && /In der Akte steht jetzt: Mi 12:00 wird abgeholt/.test(await textVon(editor(seite).locator('[data-kita="heimweg-veraltet"]')))
    && await editor(seite).locator('[data-kita="heimweg-speichern"]').isDisabled().catch(() => false),
  `${await imEditor(seite)} · ${(await textVon(editor(seite).locator('[data-kita="heimweg-veraltet"]'))).slice(0, 160)}`)
await editor(seite).locator('[data-kita="heimweg-veraltet"]').scrollIntoViewIfNeeded().catch(() => {})
await bild(seite, 'erklaerung-6-finn-getippt')
await editor(seite).locator('[data-kita="heimweg-neu-einlesen"]').click().catch(() => {})
await seite.waitForTimeout(500)
check('„Neu einlesen" ersetzt die Zeilen durch die übernommene Woche — der Hinweis ist weg',
  await imEditor(seite) === '3 12:00 abholung' && await editor(seite).locator('[data-kita="heimweg-veraltet"]').count() === 0, await imEditor(seite))
await akteZu(seite)

// ══ 7. Gina: zurückgezogen, während die Akte offen ist ═════════════════════
console.log('\n=== 7. Die Mutter zieht zurück, während die Leitung die Akte offen hat ===')
await akteAuf(seite, gina)
check('(Ausgangslage) In Ginas Akte wartet die Erklärung — der Donnerstag wäre neu', await aenderungen(seite) === '4:neu' && await standVon(gina) === 'eingereicht', await aenderungen(seite))
r = await sende(mutter, `/api/eltern/heimweg/${eGina.id}`, 'PATCH', { aktion: 'zurueckziehen' })
t = await entscheide('erklaerung-uebernehmen')
check('Übernehmen wird abgewiesen (409): Die Erklärung wartet nicht mehr — in Ginas Akte steht nichts',
  r.status === 200 && t === 409 && await standVon(gina) === 'zurueckgezogen' && await wocheVon(gina) === '', `zurückziehen ${r.status} · HTTP ${t} · ${await standVon(gina)}`)
t = await textVon(abschnitt(seite).locator('[data-kita="erklaerung-fehler"]'))
check('KERN: Der Kasten ist verschwunden — die Meldung, WARUM, steht noch da; darunter „Zurzeit wartet keine Erklärung." und im Verlauf „zurückgezogen"',
  await kasten(seite).count() === 0 && /Diese Erklärung wartet nicht mehr auf eine Entscheidung — sie wurde inzwischen zurückgezogen, ersetzt oder schon entschieden\./.test(t)
    && await textVon(abschnitt(seite).locator('[data-kita="erklaerung-keine"]')) === 'Zurzeit wartet keine Erklärung.'
    && (await verlauf(seite)).join().startsWith('zurueckgezogen: ') && await akte(seite).locator('[data-kita="akte-erklaerung-wartet"]').count() === 0
    // GEGENPROBE zu Jona (7b): Hier wartet nichts — also auch kein „Darunter steht die Erklärung, die JETZT wartet".
    && await abschnitt(seite).locator('[data-kita="erklaerung-fehler-andere"]').count() === 0,
  `${t} · ${(await verlauf(seite)).join(' | ').slice(0, 120)}`)
await abschnitt(seite).scrollIntoViewIfNeeded().catch(() => {})
await bild(seite, 'erklaerung-7-gina-zurueckgezogen')
await akteZu(seite)

// ══ 7b. Jona: ersetzt, während der Satz zum Ablehnen getippt wird ══════════
/*
 * Der Kasten ist an die Kennung der Erklärung gebunden. Ohne das behielte er
 * nach dem Nachladen, was unter der ALTEN getippt wurde: Das Feld stünde offen,
 * der Satz darin — und EIN Klick schickte ihn den Eltern als Antwort auf eine
 * Erklärung, die die Leitung noch gar nicht gelesen hat.
 */
console.log('\n=== 7b. Die Mutter ersetzt ihre Erklärung, während die Leitung den Satz zum Ablehnen tippt ===')
await akteAuf(seite, jona)
await kasten(seite).locator('[data-kita="erklaerung-ablehnen"]').click().catch(() => {})
await seite.waitForTimeout(300)
const ALTER_SATZ = 'Mittwochs um 13 Uhr ist bei uns noch Mittagsruhe (Prüfsatz alt).'
await kasten(seite).locator('textarea[name="erklaerung-grund"]').fill(ALTER_SATZ).catch(() => {})
check('(Ausgangslage) In Jonas Akte wartet „Mittwoch 13:00"; das Feld für den Satz ist offen und ausgefüllt',
  await aenderung(seite, 3) === 'Mittwoch — neu: wird um 13:00 abgeholt' && await standVon(jona) === 'eingereicht'
    && await kasten(seite).locator('textarea[name="erklaerung-grund"]').inputValue().catch(() => '') === ALTER_SATZ, await aenderung(seite, 3))
const eJonaNeu = await erklaere(mutter, jona, [{ wochentag: 3, um: '14:30', art: 'abholung' }], MUTTER)
t = await entscheide('erklaerung-ablehnen-senden')
check('Ablehnen wird abgewiesen (409): Die Erklärung, unter der der Satz getippt wurde, ist ersetzt — abgelehnt ist nichts, die neue wartet',
  t === 409 && await standVon(jona) === 'ersetzt,eingereicht', `HTTP ${t} · ${await standVon(jona)}`)
t = await textVon(abschnitt(seite).locator('[data-kita="erklaerung-fehler"]'))
check('KERN: Im Kasten steht jetzt die NEUE Erklärung („Mittwoch 14:30") mit den zwei Knöpfen — NICHT das offene Feld mit dem Satz zur alten; warum, steht darüber',
  /Diese Erklärung wartet nicht mehr auf eine Entscheidung/.test(t) && await aenderung(seite, 3) === 'Mittwoch — neu: wird um 14:30 abgeholt'
    // Kam dazu, nachdem auf dem Bild „Diese Erklärung wartet nicht mehr" direkt über „Eine Erklärung wartet" stand.
    && /entschieden\. Darunter steht die Erklärung, die JETZT wartet — lies sie, bevor du entscheidest\.$/.test(t)
    && await kasten(seite).locator('[data-kita="erklaerung-ablehnen-form"]').count() === 0
    && await kasten(seite).locator('[data-kita="erklaerung-uebernehmen"]').count() === 1 && await kasten(seite).locator('[data-kita="erklaerung-ablehnen"]').count() === 1,
  `${t.slice(0, 80)} · ${await aenderung(seite, 3)} · Feld offen: ${await kasten(seite).locator('[data-kita="erklaerung-ablehnen-form"]').count()}`)
check('GEGENPROBE zu Bodo: Hier hat DERSELBE Zugang sich berichtigt — kein Hinweis auf „zwei Zugänge, zwei Erklärungen"',
  await kasten(seite).count() === 1 && await kasten(seite).locator('[data-kita="erklaerung-zwei"]').count() === 0)
await abschnitt(seite).scrollIntoViewIfNeeded().catch(() => {})
await bild(seite, 'erklaerung-7b-jona-ersetzt')
await kasten(seite).locator('[data-kita="erklaerung-ablehnen"]').click().catch(() => {})
await seite.waitForTimeout(300)
check('… und wer jetzt „Ablehnen …" öffnet, hat ein LEERES Feld vor sich: Der alte Satz geht nicht mit einem Klick an die neue Erklärung',
  await kasten(seite).locator('textarea[name="erklaerung-grund"]').count() === 1
    && await kasten(seite).locator('textarea[name="erklaerung-grund"]').inputValue().catch(() => 'nicht lesbar') === '',
  await kasten(seite).locator('textarea[name="erklaerung-grund"]').inputValue().catch(() => 'nicht lesbar'))
const NEUER_SATZ = 'Auch um 14:30 können wir Jona mittwochs nicht übergeben (Prüfsatz neu).'
await kasten(seite).locator('textarea[name="erklaerung-grund"]').fill(NEUER_SATZ).catch(() => {})
t = await entscheide('erklaerung-ablehnen-senden')
r = await erklaerungenVon(jona)
const jonaBeiDerMutter = (await sende(mutter, '/api/eltern/heimweg', 'GET')).body.kinder?.find(k => k.kindId === jona)?.verlauf?.[0]
check('Die neue Erklärung ist mit dem NEUEN Satz abgelehnt (200) — den liest die Mutter, nicht den alten; die Meldung von eben ist weg',
  t === 200 && r.map(z => z.status).join() === 'ersetzt,abgelehnt' && r[0].id === eJona.id && r[1].id === eJonaNeu.id
    && jonaBeiDerMutter?.status === 'abgelehnt' && jonaBeiDerMutter.grund === NEUER_SATZ
    && await abschnitt(seite).locator('[data-kita="erklaerung-fehler"]').count() === 0,
  `HTTP ${t} · ${r.map(z => z.status).join()} · bei der Mutter: ${JSON.stringify(jonaBeiDerMutter ?? null).slice(0, 160)}`)
await akteZu(seite)

// ══ 8. Dora und Hanna ══════════════════════════════════════════════════════
console.log('\n=== 8. Keine Erklärung — und eine, über die nicht mehr entschieden wird ===')
await akteAuf(seite, dora)
check('GEGENPROBE: In Doras Akte steht der Abschnitt mit „Für Dora liegt keine Erklärung vor." — kein Hinweis oben, kein Kasten, kein Verlauf',
  await textVon(abschnitt(seite).locator('[data-kita="erklaerung-keine"]')) === 'Für Dora liegt keine Erklärung vor.'
    && await akte(seite).locator('[data-kita="akte-erklaerung-wartet"]').count() === 0 && await kasten(seite).count() === 0
    && await abschnitt(seite).locator('[data-kita="erklaerung-verlauf"]').count() === 0,
  await textVon(abschnitt(seite).locator('[data-kita="erklaerung-keine"]')))
await akteZu(seite)
await seite.locator('[data-kita="kinder"] select').nth(1).selectOption('beendet').catch(() => {})
await seite.waitForSelector(`[data-kita="kinderliste"] [data-kind="${hanna}"]`, { timeout: 15000 }).catch(() => {})
await akteAuf(seite, hanna)
check('Hannas Betreuung ist beendet: Ihre Erklärung steht in der Akte — mit dem Satz, dass nicht mehr entschieden wird, und OHNE die Knöpfe',
  /Die Betreuung ist beendet — entschieden wird über diese Erklärung nicht mehr\. Der nächste tägliche Lauf löscht sie\./.test(await textVon(kasten(seite).locator('[data-kita="erklaerung-beendet"]')))
    && await kasten(seite).locator('button').count() === 0 && await standVon(hanna) === 'eingereicht',
  await textVon(kasten(seite).locator('[data-kita="erklaerung-beendet"]')))
await akteZu(seite)

// ══ 9. Zurück in der Übersicht ═════════════════════════════════════════════
console.log('\n=== 9. Zurück in der Übersicht ===')
await zuHeute(seite)
t = await block(seite).locator('[data-kita="erklaerung-oeffnen"]').evaluateAll(l => l.map(z => z.innerText.replace(/\s+/g, ' ').trim()))
check('Sechs Entscheidungen und eine Rücknahme später wartet nur noch Idas — die Übersicht sagt es in der Einzahl, ohne den Satz zu „schon entfallen"',
  t.join(' | ') === `Ida ${NACHNAME} — prüfen` && /Für ein Kind wartet eine Erklärung der Eltern zum Heimweg/.test(await textVon(block(seite)))
    && !/schon entfallen/.test(await textVon(block(seite))), `${t.join(' | ')} · ${(await textVon(block(seite))).slice(0, 120)}`)
check('Neun Anfragen sind hinausgegangen — vier Übernahmen und zwei Ablehnungen, die der Server angenommen hat, dazu die drei abgewiesenen; JEDE Übernahme trug eine Fassung',
  entscheidungen.length === 9 && entscheidungen.filter(e => /"aktion":"uebernehmen"/.test(e)).length === 6
    && entscheidungen.filter(e => /"aktion":"uebernehmen"/.test(e)).every(e => /"fassung":"[0-9a-f]{16}"/.test(e))
    && entscheidungen.filter(e => /"aktion":"ablehnen"/.test(e)).length === 3,
  `${entscheidungen.length} Anfragen`)
await lt.ctx.close()

// ══ 10. Am Telefon ═════════════════════════════════════════════════════════
console.log('\n=== 10. Am Telefon ===')
const tel = await sitzung(MAIL.leitung, TELEFON)
await zuHeute(tel.seite)
t = await ueberbreit(tel.seite)
check('Die Übersicht mit dem Block ist am Telefon nicht breiter als der Bildschirm', await block(tel.seite).count() === 1 && t <= 0, `${t}px`)
await bild(tel.seite, 'erklaerung-8-telefon-uebersicht')
await pruefen(tel.seite, 'Ida')
await akte(tel.seite).locator('[data-kita="akte-erklaerung-wartet"]').click().catch(() => {})
await tel.seite.waitForTimeout(1200)
check('Idas Akte am Telefon: fünf Tage im Vergleich, der Freitag hervorgehoben — und der lange Hinweis steht GANZ da',
  await aenderungen(tel.seite) === '1:neu,2:neu,3:neu,4:neu,5:neu' && await kasten(tel.seite).locator('[data-aenderung="5"] [data-kita="erklaerung-neu-allein"]').count() === 1
    && (await aenderung(tel.seite, 1)).endsWith(`Hinweis für die Gruppe: „${LANG}“`), `${await aenderungen(tel.seite)} · ${(await aenderung(tel.seite, 1)).slice(-70)}`)
t = await dialogLage(tel.seite)
check('Der Dialog steht am Telefon ganz im Fenster, und weder der Satz noch eine Zeile oder ein Knopf ragt über den Rand', lageGut(t), JSON.stringify(t))
t = await kasten(tel.seite).locator('[data-kita="erklaerung-uebernehmen"], [data-kita="erklaerung-ablehnen"]').evaluateAll(l => l.map(k => Math.round(k.getBoundingClientRect().height)))
check('Beide Knöpfe sind da und hoch genug zum Antippen', t.length === 2 && t.every(h => h >= 30), t.join())
await bild(tel.seite, 'erklaerung-9-telefon-akte')
await tel.ctx.close()

// ══ Schluss ════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
check('Keine Seite hat einen Fehler geworfen', ausnahmen.length === 0, ausnahmen.join(' · '))
check('React hat nichts beanstandet (doppelte Schlüssel, falsch geschachtelte Elemente)', warnungen.length === 0, warnungen.join(' · '))
check('Im Protokoll der Leitung stehen ihre sechs Entscheidungen — vier Übernahmen, zwei Ablehnungen; die abgewiesenen stehen dort nicht',
  await prisma.auditLog.count({ where: { userId: uLeitung.id, entityType: 'KindErklaerung' } }) === 6)
void eAnna; void eBodoMutter; void eBodo; void eCleo; void eEmil; void eFinn; void eHanna; void eIda
await browser.close()
await endzustand()
check('Endzustand: Edition aus, keine Erklärung, kein Heimweg, kein Haus, kein Kind, kein Konto dieser Prüfung',
  !(await prisma.customer.findUnique({ where: { id: A } }))?.kitaEdition && await prisma.kindErklaerung.count({ where: { customerId: A } }) === 0
    && await prisma.kindHeimweg.count({ where: { customerId: A } }) === 0
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { locationId: H1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

const fails = fail
console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
