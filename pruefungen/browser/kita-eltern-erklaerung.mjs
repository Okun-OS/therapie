// Nachweis (Browser) §361: die Seite der Eltern zum festen Heimweg — sehen, was
// gilt; erklären (erst die Woche, dann die Unterschrift); sehen, was daraus
// wurde; zurückziehen. In Telefonbreite, so wie Eltern sie benutzen.
//
//     node pruefungen/browser/kita-eltern-erklaerung.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `ap-kita-erklaerung` NICHT ZEIGEN KANN
// Die Regeln und die Schnittstellen sind dort bewiesen (auch das falsche
// Kennwort und der fremde Name). Hier geht es um das, was Eltern auf dem
// Telefon vorfinden — mit einem echten Browser:
//
//   • In jeder Karte steht der Abschnitt „Fester Heimweg" — auch bei einem
//     Kind, für das nichts eingetragen ist. Der Satz „ändern kann es nur die
//     Einrichtung" steht nirgends mehr.
//   • Erklärt wird in zwei Schritten. Im zweiten steht der Satz, unter den der
//     Name kommt, BEVOR der Name getippt ist — und es ist Wort für Wort der
//     Satz, der danach bei der Erklärung liegt. Wer zurückgeht und die Woche
//     ändert, findet Namen und Kennwort leer.
//   • Ein angehakter Tag heißt zuerst „wird abgeholt", nicht „geht allein".
//   • Was SOFORT gilt (ein „geht allein", das nicht mehr erklärt wird), steht
//     vor der Unterschrift da, Tag für Tag — und es ist danach wirklich sofort
//     weg, während alles andere wartet. Zurückziehen bringt es nicht zurück.
//   • Die Bestätigung nach dem Einreichen sagt, was GESCHEHEN ist: Ändert die
//     Einrichtung die Akte, während das Formular offen ist, nennt sie einen
//     Tag, von dem vor der Unterschrift nichts dastand.
//   • Zwei Zugänge: Der Vater sieht die wartende Erklärung der Mutter (mit
//     ihrem Namen, ohne den Knopf zum Zurückziehen); sein Formular ist mit der
//     Akte gefüllt, nicht mit ihrer Erklärung; reicht er ein, ist ihre ersetzt.
//   • Was die Einrichtung entschieden hat, steht da: übernommen, oder nicht
//     übernommen — mit dem Satz der Einrichtung.
//   • Was getippt ist, bleibt: Die Seite lädt beim Zurückkehren neu, das
//     Formular nicht. Auch ohne Netz räumt das misslungene Laden es nicht ab.
//   • Keine Antwort ist nicht „nicht eingereicht": Geht die Anfrage hinaus und
//     kommt die Antwort nicht, steht da, dass es nicht feststeht — und nach dem
//     Neuladen wartet die Erklärung. „NICHT eingereicht" steht nur ohne Netz.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus mit einer Gruppe, eigenen Kindern
// und Zugängen), nichts Gedeckeltes zählen (genaue Texte und Zahlen), jede
// Fähigkeit mit Gegenprobe.
//
// WAS SIE MISST, STATT ES ZU LESEN
// Ob der Dialog ganz im Fenster steht, ob am Telefon nichts über den Rand
// ragt, ob die Knöpfe hoch genug zum Antippen sind und ihre Schrift sich vom
// Grund abhebt — und welche Anfragen wirklich hinausgegangen sind.
//
// WAS SIE NICHT PRÜFEN KANN
// Ein echtes Telefon — das hier ist ein Browser in Telefonbreite. Und dass
// Eltern den Satz LESEN, bevor sie unterschreiben.
//
// EIN FEHLVERSUCH IST ABSICHT
// Abschnitt 2 tippt einmal ein falsches Kennwort. Die Zeilen dazu (je Konto
// UND je Absender) räumt die Prüfung selbst wieder weg — siehe README,
// „Fehlversuche bleiben nicht liegen".

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()
const START = new Date()

const A = 'demo-kunde-kita2'
const H1 = 'ee-browser-haus'
const G1 = 'ee-browser-gruppe'
const MARKE = 'ee-browser'
const NACHNAME = 'Elternerklärung'
const MAIL = {
  leitung: 'ee-browser-leitung@pruefung.test', mutter: 'ee-browser-mutter@pruefung.test', vater: 'ee-browser-vater@pruefung.test',
}
const MUTTER = 'Elternseite Browser Mutter', VATER = 'Elternseite Browser Vater'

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
  // Der Fehlversuch aus Abschnitt 2 — je Konto UND je Absender (die Zeile der Adresse trägt keine E-Mail, deshalb
  // nach der Zeit). Bliebe sie liegen, sperrte die Adresse beim vierzigsten Lauf einer Runde Gegenproben.
  await prisma.anmeldeversuch.deleteMany({
    where: { OR: [{ kennung: { in: Object.values(MAIL) } }, { createdAt: { gte: START } }] },
  })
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
/* Zeilen OHNE Kind, nur beim START — die Lehre steht in `am-kita-heimweg.mjs` und `ap-kita-erklaerung.mjs`. */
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
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Elternseite', address: 'Prüfweg 19', city: 'Berlin', state: 'BE', adminId: MARKE } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Elterngruppe', type: 'gruppe', sortOrder: 1 } })
await prisma.user.create({ data: { email: MAIL.leitung, name: 'Elternseite Browser Leitung', role: 'admin', passwordHash: hash, customerId: A, locationId: H1 } })

const okun = await anmelden('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const traeger = await anmelden('gf@kita-regenbogen.de')
const heute = (await sende(traeger, '/api/kita/uebersicht', 'GET')).body.tag
if (!/^\d{4}-\d{2}-\d{2}$/.test(heute ?? '')) {
  console.log('✗ Der Server nennt keinen Tag — nichts gemessen.')
  await endzustand(); await prisma.$disconnect(); process.exit(1)
}
/* ERST DER TÄGLICHE LAUF, DANN DIE ELTERNKONTEN — README, „Die Lehre aus dem täglichen Lauf". */
for (let n = 0; n < 120; n++) {
  const stand = await prisma.orgSettings.findUnique({ where: { customerId: A }, select: { kitaAufgeraeumtAm: true } })
  if (stand?.kitaAufgeraeumtAm && stand.kitaAufgeraeumtAm >= heute) break
  await new Promise(f => setTimeout(f, 250))
}
const uMutter = await prisma.user.create({ data: { email: MAIL.mutter, name: MUTTER, role: 'sorgeberechtigt', passwordHash: hash, customerId: A } })
const uVater = await prisma.user.create({ data: { email: MAIL.vater, name: VATER, role: 'sorgeberechtigt', passwordHash: hash, customerId: A } })
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const AB = tagPlus(heute, -200)
const kind = async vorname => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname: NACHNAME, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId: G1, von: AB } })
  return k.id
}
/*
 * Wer hier wohnt:
 *
 *   Mia    Akte: Mo 15:00 ALLEIN (mit Hinweis) · Mi 13:00 abgeholt — sie nimmt das „allein" zurück, zieht zurück, berichtigt
 *   Noah   nichts eingetragen, nichts erklärt — die erste Erklärung
 *   Olga   Akte: Di 14:00 abgeholt; Mutter UND Vater haben einen Zugang
 *   Paul   die Mutter hat „Mo 12:00 allein" erklärt, die Einrichtung hat mit einem Satz abgelehnt
 *   Rosa   die Mutter hat „Do 14:00 abgeholt" erklärt, die Einrichtung hat übernommen
 */
const mia = await kind('Mia'), noah = await kind('Noah'), olga = await kind('Olga'), paul = await kind('Paul'), rosa = await kind('Rosa')
const ALLE = [mia, noah, olga, paul, rosa]
const verbinde = async (kindId, name, userId, verhaeltnis) => {
  const k = await sende(traeger, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis, sorgeberechtigt: true })
  if (k.status !== 200 && k.status !== 201) throw new Error(`Kontakt ${name}: HTTP ${k.status} ${JSON.stringify(k.body).slice(0, 160)}`)
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
}
for (const k of ALLE) await verbinde(k, MUTTER, uMutter.id, 'Mutter')
await verbinde(olga, VATER, uVater.id, 'Vater')

const leitungApi = await anmelden(MAIL.leitung)
const mutter = await anmelden(MAIL.mutter)
/* Die Einrichtung speichert den Heimweg in der Akte: erst lesen, dann mit der gelesenen Fassung (§357). */
const heimweg = async (kindId, woche) => {
  const fassung = (await sende(leitungApi, `/api/kita/kinder/${kindId}`, 'GET')).body?.heimwegFassung
  const r = await sende(leitungApi, `/api/kita/kinder/${kindId}/heimweg`, 'PUT', { heimweg: woche, fassung })
  if (r.status !== 200) throw new Error(`Heimweg über die Schnittstelle: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
}
/* Die Mutter erklärt über die Schnittstelle — für die Fälle, in denen die Seite nur ZEIGEN soll, was daraus wurde. */
const erklaere = async (kindId, woche) => {
  const r = await sende(mutter, '/api/eltern/heimweg', 'POST', { kindId, heimweg: woche, name: MUTTER, passwort: 'Test1234!' })
  if (r.status !== 201) throw new Error(`Erklärung über die Schnittstelle: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
  return r.body
}
/* Die Einrichtung entscheidet über die Schnittstelle — übernommen wird von dem Stand der Akte aus, den sie gelesen hat (§360). */
const uebernimm = async (kindId, id) => {
  const fassung = (await sende(leitungApi, `/api/kita/kinder/${kindId}`, 'GET')).body?.heimwegFassung
  const r = await sende(leitungApi, `/api/kita/erklaerungen/${id}`, 'PATCH', { aktion: 'uebernehmen', fassung })
  if (r.status !== 200) throw new Error(`Übernehmen über die Schnittstelle: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
}
const lehneAb = async (id, grund) => {
  const r = await sende(leitungApi, `/api/kita/erklaerungen/${id}`, 'PATCH', { aktion: 'ablehnen', grund })
  if (r.status !== 200) throw new Error(`Ablehnen über die Schnittstelle: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
}
const zeilenVon = kindId => prisma.kindHeimweg.findMany({ where: { kindId }, orderBy: { wochentag: 'asc' } })
const wocheVon = async kindId => (await zeilenVon(kindId)).map(z => `${z.wochentag} ${z.um} ${z.art}`).join(' | ')
const erklaerungenVon = kindId => prisma.kindErklaerung.findMany({ where: { kindId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] })
const standVon = async kindId => (await erklaerungenVon(kindId)).map(z => z.status).join()
/* So schreibt die Seite einen Zeitpunkt — hier aus der Datenbank nachgerechnet, damit der Vergleich genau ist. */
const zeitpunkt = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin',
})
const wann = d => zeitpunkt.format(d).replace(',', ' um')
/* Wie die Mutter ihre Erklärungen über die Schnittstelle sieht — mit dem Satz, der dabei liegt. */
const beiDerMutter = async kindId => (await sende(mutter, '/api/eltern/heimweg', 'GET')).body.kinder?.find(k => k.kindId === kindId)

const GRUND = 'Bitte sprechen Sie uns vorher an — Paul ist erst fünf.'
await heimweg(mia, [{ wochentag: 1, um: '15:00', art: 'allein', hinweis: 'mit Lena aus der 4b' }, { wochentag: 3, um: '13:00', art: 'abholung' }])
await heimweg(olga, [{ wochentag: 2, um: '14:00', art: 'abholung' }])
await heimweg(rosa, [{ wochentag: 4, um: '12:00', art: 'abholung' }])
const ePaul = await erklaere(paul, [{ wochentag: 1, um: '12:00', art: 'allein' }])
await lehneAb(ePaul.id, GRUND)
const eRosa = await erklaere(rosa, [{ wochentag: 4, um: '14:00', art: 'abholung', hinweis: 'holt der Opa' }])
await uebernimm(rosa, eRosa.id)

console.log('Ausgangszustand: Edition an, ein eigenes Haus mit einer Gruppe und fünf Kindern; eine Erklärung ist abgelehnt, eine übernommen.\n')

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
// ── Was diese Prüfung auf der Seite der Eltern anfasst ──────────────────────
const karte = (seite, kindId) => seite.locator(`[data-eltern-kind="${kindId}"]`)
const abschnitt = (seite, kindId) => karte(seite, kindId).locator('[data-eltern="heimweg"]')
const liste = (ort, marke) => ort.locator(`[data-eltern="${marke}"] li`).evaluateAll(l => l.map(z => z.innerText.replace(/\s+/g, ' ').trim()))
const wartet = (seite, kindId) => abschnitt(seite, kindId).locator('[data-eltern="erklaerung-wartet"]')
const letzte = (seite, kindId) => abschnitt(seite, kindId).locator('[data-eltern="erklaerung-letzte"]')
const knopf = (seite, kindId) => abschnitt(seite, kindId).locator('[data-eltern="heimweg-erklaeren"]')
const formular = (seite, schritt) => seite.locator(`[data-eltern="erklaerformular"][data-schritt="${schritt}"]`)
const feld = (seite, name) => seite.locator(`[role="dialog"] [name="${name}"]`)
const meldung = seite => textVon(seite.locator('[data-eltern="meldung"]'))
const fehler = seite => textVon(seite.locator('[data-eltern="erklaerung-fehler"]'))
const aenderungen = seite => seite.locator('[data-eltern="erklaerung-aenderungen"] li').evaluateAll(
  l => l.map(z => `${z.getAttribute('data-sofort')}|${z.innerText.replace(/\s+/g, ' ').trim()}`))
/*
 * §412 (§377 b) Die Seite hat erst neu gelesen, wenn ALLE DREI Antworten da sind.
 * `MeineKinder` holt Kinder, Heimwege und Einwilligungen zusammen (`Promise.all`) und setzt ihren Stand erst danach.
 * Hier wurde nur auf die Antwort zu den Heimwegen gewartet — kam eine der beiden anderen später, öffnete die
 * Prüfung das Formular auf dem ALTEN Stand und wurde rot, ohne dass am Programm etwas war: einmal in der Kette
 * zu §375, einmal in der zu §412 („Der Freitag ist angehakt"). Jetzt wartet sie auf alle drei.
 */
const elternGelesen = seite => Promise.all(['/api/eltern/kinder', '/api/eltern/heimweg', '/api/eltern/einwilligungen'].map(pfad => seite.waitForResponse(
  r => new URL(r.url()).pathname === pfad && r.request().method() === 'GET' && r.ok(), { timeout: 15000 }).then(() => true, () => false))).then(alle => alle.every(Boolean))
const neuLaden = async seite => {
  const gelesen = elternGelesen(seite)
  await seite.locator('button[aria-label="Neu laden"]').click().catch(() => {})
  const da = await gelesen
  await seite.waitForTimeout(500)
  return da
}
/** „Zurück in der App": Das ist der Anlass, zu dem die Seite von selbst neu lädt. */
const zurueckInDerApp = async seite => {
  const gelesen = elternGelesen(seite)
  await seite.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')) })
  const da = await gelesen
  await seite.waitForTimeout(500)
  return da
}
/*
 * §412 (§377 b) Nach dem Öffnen einen Augenblick warten: Das Formular füllt sich in einem ZWEITEN Schritt.
 * `ElternHeimweg` steht beim Öffnen für ein Bild im Ausgangszustand („Ausgefüllt mit dem, was jetzt gilt") und
 * setzt erst danach, womit es gefüllt ist. Wer sofort liest, liest manchmal dieses eine Bild — so wurde in der
 * Kette zu §412 „Der Freitag ist angehakt" rot, zweimal hintereinander, ohne dass am Programm etwas war
 * (nachgesehen mit einer Fassung, die an der Stelle ausgab, was sie las: erst „akte", Millisekunden später die
 * richtigen Zeilen). Das Warten auf alle drei Antworten oben war die EINE Hälfte von §377 b, das hier die andere.
 */
const oeffne = async (seite, kindId) => {
  await knopf(seite, kindId).click().catch(() => {})
  await formular(seite, 1).waitFor({ timeout: 10000 }).catch(() => {})
  await seite.waitForTimeout(300)
}
const weiter = async seite => {
  await seite.locator('[data-eltern="erklaerung-weiter"]').click().catch(() => {})
  await formular(seite, 2).waitFor({ timeout: 10000 }).catch(() => {})
}
/** Unterschreibt und sendet. Gibt den Status der Antwort zurück (0: Es kam keine); nach 201 wartet sie, bis die Seite neu gelesen hat. */
const unterschreibe = async (seite, name, passwort) => {
  await feld(seite, 'erklaerung-name').fill(name).catch(() => {})
  await feld(seite, 'erklaerung-passwort').fill(passwort).catch(() => {})
  const antwort = seite.waitForResponse(
    r => new URL(r.url()).pathname === '/api/eltern/heimweg' && r.request().method() === 'POST', { timeout: 15000 }).then(r => r.status(), () => 0)
  const gelesen = elternGelesen(seite)
  await seite.locator('[data-eltern="erklaerung-senden"]').click().catch(() => {})
  const status = await antwort
  if (status === 201) {
    await gelesen
    await seite.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 10000 }).catch(() => {})
    await seite.waitForTimeout(500)
  } else {
    await seite.locator('[data-eltern="erklaerung-fehler"]').waitFor({ timeout: 10000 }).catch(() => {})
  }
  return status
}
/** Was von dieser Seite an Einreichungen und Rücknahmen hinausgegangen ist — mit der Antwort des Servers. */
const gesendet = { mutter: [], vater: [] }
const zaehle = (seite, wer) => seite.on('response', r => {
  const u = new URL(r.url())
  if (u.pathname.startsWith('/api/eltern/heimweg') && r.request().method() !== 'GET') gesendet[wer].push(`${r.request().method()} ${r.status()}`)
})
const hoehen = (seite, auswahl) => seite.locator(auswahl).evaluateAll(l => l.map(k => Math.round(k.getBoundingClientRect().height)))

const SATZ_NOAH = 'Ich erkläre als Sorgeberechtigte:r für Noah: Als fester Heimweg soll gelten — Dienstag 16:30 Uhr wird abgeholt. '
  + 'An den übrigen Tagen ist nichts fest vereinbart. Diese Erklärung ersetzt, was bisher als fester Heimweg galt. '
  + 'Sie gilt, sobald die Einrichtung sie übernommen hat — dass ein Tag nicht mehr „allein" heißt, gilt sofort.'
const GILT = 'So gilt es in der Einrichtung. Ändern können Sie es mit einer Erklärung — sie gilt, sobald die Einrichtung sie übernommen hat.'
let t

// ══ 1. Was die Mutter vorfindet ════════════════════════════════════════════
console.log('=== 1. Was die Mutter vorfindet ===')
const mu = await sitzung(MAIL.mutter, TELEFON)
zaehle(mu.seite, 'mutter')
await mu.seite.waitForSelector('[data-eltern="kinder"]', { timeout: 30000 }).catch(() => {})
await mu.seite.waitForSelector('[data-eltern="heimweg-erklaeren"]', { timeout: 15000 }).catch(() => {})
t = await mu.seite.locator('[data-eltern="heimweg-erklaeren"]').evaluateAll(l => l.map(k => k.innerText.trim()))
check('Die Mutter landet bei ihren fünf Kindern — und in JEDER Karte steht der Abschnitt „Fester Heimweg" mit dem Knopf „Heimweg erklären"',
  new URL(mu.seite.url()).pathname === '/eltern' && await mu.seite.locator('[data-eltern-kind]').count() === 5
    && await mu.seite.locator('[data-eltern="heimweg"]').count() === 5 && t.join() === Array(5).fill('Heimweg erklären').join(), t.join())
t = await liste(abschnitt(mu.seite, mia), 'heimweg-gilt')
check('Mia: beide Tage in Worten, mit dem Hinweis — und darunter, dass sich das mit einer Erklärung ändern lässt',
  t.join(' | ') === 'Montag: geht um 15:00 allein · mit Lena aus der 4b | Mittwoch: wird um 13:00 abgeholt'
    && (await textVon(abschnitt(mu.seite, mia))).includes(GILT), t.join(' | '))
check('Der alte Satz „ändern kann es nur die Einrichtung" steht auf der ganzen Seite nicht mehr',
  !/ändern kann es nur die Einrichtung/.test(await textVon(mu.seite.locator('[data-eltern="kinder"]'))))
check('Noah (nichts eingetragen): „Es ist kein fester Heimweg eingetragen. Noah wird an die übergeben, die abholen dürfen." — und keine Liste',
  await textVon(abschnitt(mu.seite, noah).locator('[data-eltern="heimweg-leer"]')) === 'Es ist kein fester Heimweg eingetragen. Noah wird an die übergeben, die abholen dürfen.'
    && await abschnitt(mu.seite, noah).locator('li').count() === 0, await textVon(abschnitt(mu.seite, noah)))
check('GEGENPROBE: Bei Mia steht der Satz „kein fester Heimweg" nicht — und bei Mia, Noah und Olga wartet nichts: kein Kasten, keine Zeile „zuletzt", keine früheren',
  await abschnitt(mu.seite, mia).locator('[data-eltern="heimweg-leer"]').count() === 0
    && await mu.seite.locator(`[data-eltern-kind="${mia}"], [data-eltern-kind="${noah}"], [data-eltern-kind="${olga}"]`)
      .locator('[data-eltern="erklaerung-wartet"], [data-eltern="erklaerung-letzte"], [data-eltern="erklaerung-verlauf"]').count() === 0)
const zPaul = (await erklaerungenVon(paul))[0], zRosa = (await erklaerungenVon(rosa))[0]
t = await textVon(letzte(mu.seite, paul))
check('Paul: Die Ablehnung steht da, mit dem Satz der Einrichtung — und dass sich neu erklären lässt',
  await letzte(mu.seite, paul).getAttribute('data-status').catch(() => null) === 'abgelehnt'
    && t === `Ihre Erklärung vom ${wann(zPaul.createdAt)} hat die Einrichtung nicht übernommen. Die Einrichtung schreibt: „${GRUND}“ Es gilt, was oben steht. Sie können eine neue Erklärung einreichen.`, t)
t = await textVon(letzte(mu.seite, rosa))
check('Rosa: „Ihre Erklärung vom … hat die Einrichtung am … übernommen." — und oben steht die erklärte Woche mit dem Hinweis',
  await letzte(mu.seite, rosa).getAttribute('data-status').catch(() => null) === 'uebernommen'
    && t === `Ihre Erklärung vom ${wann(zRosa.createdAt)} hat die Einrichtung am ${wann(zRosa.erledigtAm)} übernommen.`
    && (await liste(abschnitt(mu.seite, rosa), 'heimweg-gilt')).join() === 'Donnerstag: wird um 14:00 abgeholt · holt der Opa', t)
t = await ueberbreit(mu.seite)
const blass = await unlesbar(mu.seite, '[data-eltern="heimweg"]')
check('Am Telefon ist die Seite nicht breiter als der Bildschirm, und die Schrift der Knöpfe im Abschnitt hebt sich vom Grund ab', t <= 0 && blass.length === 0, `${t}px · ${blass.join(' · ')}`)
t = await hoehen(mu.seite, '[data-eltern="heimweg-erklaeren"]')
check('Der Knopf „Heimweg erklären" ist in jeder Karte hoch genug zum Antippen (mindestens 44 Pixel)', t.length === 5 && t.every(h => h >= 44), t.join())
await bild(mu.seite, 'eltern-erklaerung-1-karten')

// ══ 2. Noah: die erste Erklärung ═══════════════════════════════════════════
console.log('\n=== 2. Noah: die erste Erklärung — erst die Woche, dann die Unterschrift ===')
await oeffne(mu.seite, noah)
t = await mu.seite.locator('[data-erklaerung-tag]').evaluateAll(l => l.map(z => `${z.getAttribute('data-erklaerung-tag')}:${z.getAttribute('data-an')}`))
check('Das Formular geht auf: „Heimweg für Noah erklären", Montag bis Freitag, nichts angehakt — „Bisher ist nichts fest vereinbart." und „Sie erklären: kein fester Heimweg"',
  (await textVon(mu.seite.locator('[role="dialog"]'))).includes('Heimweg für Noah erklären') && t.join() === '1:0,2:0,3:0,4:0,5:0'
    && await textVon(mu.seite.locator('[data-eltern="erklaerung-ausgang"]')) === 'Bisher ist nichts fest vereinbart.'
    && await textVon(mu.seite.locator('[data-eltern="erklaerung-vorschau"]')) === 'Sie erklären: kein fester Heimweg', t.join())
await feld(mu.seite, 'erklaerung-an-2').setChecked(true).catch(() => {})
check('Ein angehakter Tag heißt zuerst „wird abgeholt", 15:00 — nicht „geht allein"',
  await feld(mu.seite, 'erklaerung-art-2').inputValue().catch(() => '') === 'abholung' && await feld(mu.seite, 'erklaerung-um-2').inputValue().catch(() => '') === '15:00',
  `${await feld(mu.seite, 'erklaerung-art-2').inputValue().catch(() => '—')} ${await feld(mu.seite, 'erklaerung-um-2').inputValue().catch(() => '—')}`)
check('GEGENPROBE: Der Montag ohne Haken hat keine Felder für Uhrzeit, Art und Hinweis',
  await mu.seite.locator('[data-erklaerung-tag="1"]').locator('input[type="time"], select, input[type="text"]').count() === 0
    && await mu.seite.locator('[data-erklaerung-tag="2"]').locator('input[type="time"], select, input[type="text"]').count() === 3)
await feld(mu.seite, 'erklaerung-um-2').fill('').catch(() => {})
check('Ohne Uhrzeit: „Dienstag: Die Uhrzeit fehlt oder ist keine gültige Zeit." — und „Weiter zur Unterschrift" ist gesperrt',
  await textVon(mu.seite.locator('[data-eltern="erklaerung-ungueltig"]')) === 'Dienstag: Die Uhrzeit fehlt oder ist keine gültige Zeit.'
    && await mu.seite.locator('[data-eltern="erklaerung-weiter"]').isDisabled().catch(() => false), await textVon(mu.seite.locator('[data-eltern="erklaerung-ungueltig"]')))
await feld(mu.seite, 'erklaerung-um-2').fill('16:30').catch(() => {})
await feld(mu.seite, 'erklaerung-hinweis-2').fill('Oma holt ab').catch(() => {})
check('Mit Uhrzeit und Hinweis: „Sie erklären: Di 16:30 wird abgeholt" — und „Weiter" geht wieder',
  await textVon(mu.seite.locator('[data-eltern="erklaerung-vorschau"]')) === 'Sie erklären: Di 16:30 wird abgeholt'
    && !(await mu.seite.locator('[data-eltern="erklaerung-weiter"]').isDisabled().catch(() => true)), await textVon(mu.seite.locator('[data-eltern="erklaerung-vorschau"]')))
t = await dialogLage(mu.seite)
const schrift = await mu.seite.locator('[role="dialog"]').locator('input:not([type="checkbox"]), select').evaluateAll(l => l.map(f => parseFloat(getComputedStyle(f).fontSize)))
check('Schritt eins steht am Telefon ganz im Fenster, nichts ragt über den Rand — und die Felder haben 16 Pixel Schrift (darunter zoomt ein iPhone hinein)',
  lageGut(t) && schrift.length === 3 && schrift.every(s => s >= 16), `${JSON.stringify(t)} · ${schrift.join()}`)
await bild(mu.seite, 'eltern-erklaerung-2-woche')
await weiter(mu.seite)
t = await textVon(mu.seite.locator('[data-eltern="erklaerung-wortlaut"]'))
check('Schritt zwei „Unterschreiben": Der Satz steht da, Wort für Wort — BEVOR ein Name getippt ist',
  (await textVon(mu.seite.locator('[role="dialog"]'))).includes('Unterschreiben') && t === SATZ_NOAH
    && await feld(mu.seite, 'erklaerung-name').inputValue().catch(() => 'x') === '' && await feld(mu.seite, 'erklaerung-passwort').inputValue().catch(() => 'x') === '', t)
t = await aenderungen(mu.seite)
check('Darunter der Hinweis für die Gruppe, und im Vergleich „Dienstag: neu: 16:30 Uhr, wird abgeholt" — ohne „entfällt sofort"',
  await textVon(mu.seite.locator('[data-eltern="erklaerung-hinweise"]')) === 'Dazu als Hinweis für die Gruppe — Dienstag: Oma holt ab'
    && t.join(' # ') === '0|Dienstag: neu: 16:30 Uhr, wird abgeholt' && await mu.seite.locator('[data-eltern="erklaerung-sofort-hinweis"]').count() === 0, t.join(' # '))
check('In Schritt zwei lässt sich die Woche nicht mehr ändern: kein Haken, keine Uhrzeit, keine Auswahl',
  await mu.seite.locator('[role="dialog"]').locator('input[type="checkbox"], input[type="time"], select').count() === 0)
check('Unter dem Namensfeld steht, mit welchem Namen zu unterschreiben ist',
  (await textVon(mu.seite.locator('[role="dialog"]'))).includes(`So, wie die Einrichtung ihn führt: ${MUTTER}`))
await mu.seite.locator('[data-eltern="erklaerung-senden"]').click({ force: true }).catch(() => {})
await mu.seite.waitForTimeout(700)
check('Ohne Namen und Kennwort ist „Erklärung einreichen" gesperrt — ein Klick darauf schickt nichts',
  await mu.seite.locator('[data-eltern="erklaerung-senden"]').isDisabled().catch(() => false) && gesendet.mutter.length === 0, gesendet.mutter.join())
t = await dialogLage(mu.seite)
const schrift2 = await mu.seite.locator('[role="dialog"] input').evaluateAll(l => l.map(f => parseFloat(getComputedStyle(f).fontSize)))
const hoch2 = await hoehen(mu.seite, '[data-eltern="erklaerung-senden"], [data-eltern="erklaerung-zurueck"]')
check('Schritt zwei steht am Telefon ganz im Fenster; Namen- und Kennwortfeld haben 16 Pixel Schrift, die Knöpfe sind mindestens 44 Pixel hoch',
  lageGut(t) && schrift2.length === 2 && schrift2.every(s => s >= 16) && hoch2.length === 2 && hoch2.every(h => h >= 44), `${JSON.stringify(t)} · ${schrift2.join()} · ${hoch2.join()}`)
await bild(mu.seite, 'eltern-erklaerung-3-unterschrift')

let status = await unterschreibe(mu.seite, 'Jemand Anderes', 'Test1234!')
t = await fehler(mu.seite)
check('Mit einem fremden Namen: abgewiesen, mit dem Satz des Servers — gespeichert ist nichts, und ein Fehlversuch für das Kennwort ist es NICHT',
  status === 400 && t === `Bitte unterschreiben Sie mit Ihrem Namen, so wie die Einrichtung ihn führt: ${MUTTER}.`
    && (await erklaerungenVon(noah)).length === 0 && await prisma.anmeldeversuch.count({ where: { kennung: MAIL.mutter } }) === 0, `${status} · ${t}`)
status = await unterschreibe(mu.seite, MUTTER, 'Falsch1234!')
t = await fehler(mu.seite)
check('Mit einem falschen Kennwort: abgewiesen — das Kennwortfeld ist danach LEER, der Name steht noch da, gespeichert ist nichts',
  status === 401 && t.length > 10 && await feld(mu.seite, 'erklaerung-passwort').inputValue().catch(() => 'x') === ''
    && await feld(mu.seite, 'erklaerung-name').inputValue().catch(() => '') === MUTTER && (await erklaerungenVon(noah)).length === 0, `${status} · ${t}`)
status = await unterschreibe(mu.seite, MUTTER, 'Test1234!')
t = await meldung(mu.seite)
check('Mit dem eigenen Namen und dem Kennwort: eingereicht — das Fenster geht zu, und oben steht, dass die Erklärung erst mit der Übernahme gilt',
  status === 201 && await mu.seite.locator('[role="dialog"]').count() === 0
    && t === 'Ihre Erklärung ist eingereicht. Sie gilt, sobald die Einrichtung sie übernommen hat — bis dahin gilt, was jetzt eingetragen ist.', `${status} · ${t}`)
let z = (await erklaerungenVon(noah)).at(-1)
t = await textVon(wartet(mu.seite, noah))
check('In Noahs Karte wartet jetzt „Ihre Erklärung vom … wartet auf die Einrichtung." mit dem erklärten Dienstag — und der Knopf heißt „Neu erklären"',
  t.startsWith(`Ihre Erklärung vom ${wann(z?.createdAt ?? new Date(0))} wartet auf die Einrichtung.`)
    && (await liste(wartet(mu.seite, noah), 'erklaert')).join() === 'Dienstag: wird um 16:30 abgeholt · Oma holt ab'
    && await textVon(knopf(mu.seite, noah)) === 'Neu erklären' && await wartet(mu.seite, noah).locator('[data-eltern="erklaerung-sofort"]').count() === 0, t)
check('GEGENPROBE: In der Akte gilt weiter nichts — oben steht noch „kein fester Heimweg", und in der Datenbank liegt keine Heimweg-Zeile',
  await abschnitt(mu.seite, noah).locator('[data-eltern="heimweg-leer"]').count() === 1 && (await zeilenVon(noah)).length === 0 && await standVon(noah) === 'eingereicht',
  `${await wocheVon(noah)} · ${await standVon(noah)}`)
t = (await beiDerMutter(noah))?.offen
check('Der Satz, der bei der Erklärung LIEGT, ist Wort für Wort der, der vor der Unterschrift dastand — mit dem getippten Namen',
  t?.wortlaut === SATZ_NOAH && t?.name === MUTTER && t?.unterschrift === 'name_kennwort' && t?.vonMir === true, `${t?.name} · ${t?.wortlaut}`)
await wartet(mu.seite, noah).locator('[data-eltern="erklaerung-wortlaut-zeigen"] summary').click().catch(() => {})
t = await textVon(wartet(mu.seite, noah).locator('[data-eltern="erklaerung-wortlaut-zeigen"]'))
check('„Den unterschriebenen Satz anzeigen" zeigt denselben Satz und den Namen darunter',
  t === `Den unterschriebenen Satz anzeigen ${SATZ_NOAH} Unterschrieben mit dem Namen ${MUTTER} und dem Kennwort des Zugangs.`, t)
await bild(mu.seite, 'eltern-erklaerung-4-wartet')

// ══ 3. Mia: ein „geht allein" zurücknehmen ═════════════════════════════════
console.log('\n=== 3. Mia: ein „geht allein" zurücknehmen — das gilt sofort, und es steht vorher da ===')
await oeffne(mu.seite, mia)
check('Mias Formular ist mit dem gefüllt, was jetzt gilt: Montag 15:00 „geht allein" mit dem Hinweis, Mittwoch 13:00 „wird abgeholt"',
  await mu.seite.locator('[data-eltern="erklaerung-ausgang"]').getAttribute('data-von').catch(() => '') === 'akte'
    && await textVon(mu.seite.locator('[data-eltern="erklaerung-ausgang"]')) === 'Ausgefüllt mit dem, was jetzt gilt.'
    && await feld(mu.seite, 'erklaerung-art-1').inputValue().catch(() => '') === 'allein' && await feld(mu.seite, 'erklaerung-um-1').inputValue().catch(() => '') === '15:00'
    && await feld(mu.seite, 'erklaerung-hinweis-1').inputValue().catch(() => '') === 'mit Lena aus der 4b'
    && await feld(mu.seite, 'erklaerung-art-3').inputValue().catch(() => '') === 'abholung' && await feld(mu.seite, 'erklaerung-um-3').inputValue().catch(() => '') === '13:00')
await feld(mu.seite, 'erklaerung-art-1').selectOption('abholung').catch(() => {})
await feld(mu.seite, 'erklaerung-an-3').setChecked(false).catch(() => {})
await feld(mu.seite, 'erklaerung-an-5').setChecked(true).catch(() => {})
await feld(mu.seite, 'erklaerung-um-5').fill('12:00').catch(() => {})
await feld(mu.seite, 'erklaerung-art-5').selectOption('allein').catch(() => {})
await weiter(mu.seite)
t = await aenderungen(mu.seite)
check('Der Vergleich nennt alle drei Tage — und nur am Montag steht „„allein“ entfällt sofort"',
  t.join(' # ') === '1|Montag: 15:00 Uhr, wird abgeholt — bisher 15:00 Uhr, geht allein „allein“ entfällt sofort'
    + ' # 0|Mittwoch: entfällt — bisher 13:00 Uhr, wird abgeholt # 0|Freitag: neu: 12:00 Uhr, geht allein', t.join(' # '))
t = await textVon(mu.seite.locator('[data-eltern="erklaerung-sofort-hinweis"]'))
check('Darunter steht es noch einmal als Satz: „Gilt sofort: Am Montag geht Mia nicht mehr allein." — und dass es mit dem Zurückziehen nicht zurückkommt',
  t === 'Gilt sofort: Am Montag geht Mia nicht mehr allein. Das gilt mit dem Einreichen, nicht erst mit der Übernahme — und es kommt mit dem Zurückziehen nicht zurück: „Geht allein“ trägt nur die Einrichtung wieder ein.', t)
const satzVorher = await textVon(mu.seite.locator('[data-eltern="erklaerung-wortlaut"]'))
await feld(mu.seite, 'erklaerung-name').fill(MUTTER).catch(() => {})
await feld(mu.seite, 'erklaerung-passwort').fill('Test1234!').catch(() => {})
await mu.seite.locator('[data-eltern="erklaerung-zurueck"]').click().catch(() => {})
await formular(mu.seite, 1).waitFor({ timeout: 10000 }).catch(() => {})
check('„Woche ändern" führt zurück: Die Woche steht noch da (Montag „wird abgeholt", Mittwoch ohne Haken, Freitag 12:00 „geht allein")',
  await feld(mu.seite, 'erklaerung-art-1').inputValue().catch(() => '') === 'abholung' && !(await feld(mu.seite, 'erklaerung-an-3').isChecked().catch(() => true))
    && await feld(mu.seite, 'erklaerung-um-5').inputValue().catch(() => '') === '12:00' && await feld(mu.seite, 'erklaerung-art-5').inputValue().catch(() => '') === 'allein')
await feld(mu.seite, 'erklaerung-um-5').fill('12:30').catch(() => {})
await weiter(mu.seite)
t = await textVon(mu.seite.locator('[data-eltern="erklaerung-wortlaut"]'))
check('Wieder in Schritt zwei steht ein ANDERER Satz (Freitag 12:30) — und Name und Kennwort sind leer: Sie standen unter dem Satz von vorhin',
  satzVorher.includes('Freitag 12:00 Uhr geht allein') && t.includes('Freitag 12:30 Uhr geht allein') && !t.includes('12:00')
    && await feld(mu.seite, 'erklaerung-name').inputValue().catch(() => 'x') === '' && await feld(mu.seite, 'erklaerung-passwort').inputValue().catch(() => 'x') === '', t)
await bild(mu.seite, 'eltern-erklaerung-5-sofort')
status = await unterschreibe(mu.seite, MUTTER, 'Test1234!')
t = await meldung(mu.seite)
check('Eingereicht — die Bestätigung nennt, was schon jetzt gilt: „… Am Montag geht Mia nicht mehr allein. Alles andere gilt, sobald die Einrichtung die Erklärung übernommen hat."',
  status === 201 && t === 'Ihre Erklärung ist eingereicht. Schon jetzt gilt: Am Montag geht Mia nicht mehr allein. Alles andere gilt, sobald die Einrichtung die Erklärung übernommen hat.', `${status} · ${t}`)
check('In der Datenbank ist der Montag SOFORT weg; der Mittwoch steht noch (er entfällt erst mit der Übernahme), den Freitag gibt es noch nicht',
  await wocheVon(mia) === '3 13:00 abholung', await wocheVon(mia))
t = await textVon(wartet(mu.seite, mia))
check('Mias Karte: oben nur noch der Mittwoch; im Kasten die erklärte Woche und „Schon jetzt gilt: Am Montag geht Mia nicht mehr allein."',
  (await liste(abschnitt(mu.seite, mia), 'heimweg-gilt')).join() === 'Mittwoch: wird um 13:00 abgeholt'
    && (await liste(wartet(mu.seite, mia), 'erklaert')).join(' | ') === 'Montag: wird um 15:00 abgeholt · mit Lena aus der 4b | Freitag: geht um 12:30 allein'
    && await textVon(wartet(mu.seite, mia).locator('[data-eltern="erklaerung-sofort"]')) === 'Schon jetzt gilt: Am Montag geht Mia nicht mehr allein.', t)
check('Unter „Erklärung zurückziehen" steht, dass das nicht zurückkommt — bei Noah (nichts sofort entfallen) steht der Satz NICHT',
  await textVon(wartet(mu.seite, mia).locator('[data-eltern="zurueckziehen-hinweis"]')) === 'Was schon jetzt gilt, kommt mit dem Zurückziehen nicht zurück — „geht allein“ trägt nur die Einrichtung wieder ein.'
    && await wartet(mu.seite, noah).locator('[data-eltern="erklaerung-zurueckziehen"]').count() === 1 && await wartet(mu.seite, noah).locator('[data-eltern="zurueckziehen-hinweis"]').count() === 0,
  await textVon(wartet(mu.seite, mia).locator('[data-eltern="zurueckziehen-hinweis"]')))
t = await hoehen(mu.seite, '[data-eltern="erklaerung-zurueckziehen"]')
check('„Erklärung zurückziehen" ist hoch genug zum Antippen, und die Seite ist mit beiden Kästen nicht breiter als der Bildschirm',
  t.length === 2 && t.every(h => h >= 44) && await ueberbreit(mu.seite) <= 0, `${t.join()} · ${await ueberbreit(mu.seite)}px`)
await bild(mu.seite, 'eltern-erklaerung-6-sofort-entfallen')

// ══ 4. Mia zieht zurück ════════════════════════════════════════════════════
console.log('\n=== 4. Mia zieht zurück ===')
z = (await erklaerungenVon(mia)).at(-1)
{
  const gelesen = elternGelesen(mu.seite)
  await wartet(mu.seite, mia).locator('[data-eltern="erklaerung-zurueckziehen"]').click().catch(() => {})
  await gelesen
  await mu.seite.waitForTimeout(600)
}
t = await meldung(mu.seite)
check('Zurückgezogen, ohne Kennwort — und oben steht, dass das Entfallene entfallen bleibt',
  t === 'Die Erklärung ist zurückgezogen. Es gilt weiter, was eingetragen ist. Was mit dem Einreichen schon entfallen ist, bleibt entfallen.' && await standVon(mia) === 'zurueckgezogen',
  `${t} · ${await standVon(mia)}`)
t = await textVon(letzte(mu.seite, mia))
check('Der Kasten ist weg; es steht „Ihre Erklärung vom …: zurückgezogen.", und der Knopf heißt wieder „Heimweg erklären"',
  await wartet(mu.seite, mia).count() === 0 && t === `Ihre Erklärung vom ${wann(z?.createdAt ?? new Date(0))}: zurückgezogen.` && await textVon(knopf(mu.seite, mia)) === 'Heimweg erklären', t)
check('GEGENPROBE: Der Montag ist NICHT zurückgekommen — in der Akte und auf der Seite steht nur der Mittwoch',
  await wocheVon(mia) === '3 13:00 abholung' && (await liste(abschnitt(mu.seite, mia), 'heimweg-gilt')).join() === 'Mittwoch: wird um 13:00 abgeholt', await wocheVon(mia))

// ══ 5. Die eigene wartende Erklärung berichtigen ═══════════════════════════
console.log('\n=== 5. Die eigene wartende Erklärung berichtigen ===')
await erklaere(mia, [{ wochentag: 3, um: '13:00', art: 'abholung' }, { wochentag: 5, um: '12:00', art: 'abholung' }])
await neuLaden(mu.seite)
z = (await erklaerungenVon(mia)).at(-1)
await oeffne(mu.seite, mia)
t = await textVon(mu.seite.locator('[data-eltern="erklaerung-ersetzt-hinweis"]'))
check('Das Formular ist mit der EIGENEN wartenden Erklärung gefüllt, nicht mit der Akte: Der Freitag ist angehakt — und oben steht, dass sie ersetzt wird',
  await mu.seite.locator('[data-eltern="erklaerung-ausgang"]').getAttribute('data-von').catch(() => '') === 'eigene'
    && await textVon(mu.seite.locator('[data-eltern="erklaerung-ausgang"]')) === 'Ausgefüllt mit Ihrer Erklärung, die noch wartet.'
    && await feld(mu.seite, 'erklaerung-an-5').isChecked().catch(() => false) && await feld(mu.seite, 'erklaerung-um-5').inputValue().catch(() => '') === '12:00'
    && t === `Ihre Erklärung vom ${wann(z?.createdAt ?? new Date(0))} wartet noch. Mit einer neuen wird sie ersetzt.`, t)
await feld(mu.seite, 'erklaerung-um-5').fill('12:45').catch(() => {})
await weiter(mu.seite)
status = await unterschreibe(mu.seite, MUTTER, 'Test1234!')
t = await meldung(mu.seite)
check('Eingereicht — und die Bestätigung sagt, dass die bisher wartende ersetzt ist',
  status === 201 && t === 'Ihre Erklärung ist eingereicht. Sie gilt, sobald die Einrichtung sie übernommen hat — bis dahin gilt, was jetzt eingetragen ist. Die Erklärung, die bisher wartete, ist damit ersetzt.',
  `${status} · ${t}`)
check('In der Datenbank: die erste zurückgezogen, die zweite „ersetzt", die neue „eingereicht" — es wartet genau EINE',
  await standVon(mia) === 'zurueckgezogen,ersetzt,eingereicht', await standVon(mia))
await abschnitt(mu.seite, mia).locator('[data-eltern="erklaerung-verlauf"] summary').click().catch(() => {})
t = await abschnitt(mu.seite, mia).locator('[data-eltern="erklaerung-verlauf"] li').evaluateAll(l => l.map(e => `${e.getAttribute('data-erklaerung-status')}|${e.innerText.replace(/\s+/g, ' ').trim()}`))
check('Unter dem Knopf: „2 frühere Erklärungen" — die neueste zuerst, jede mit Stand und Woche',
  await textVon(abschnitt(mu.seite, mia).locator('[data-eltern="erklaerung-verlauf"] summary')) === '2 frühere Erklärungen' && t.length === 2
    && t[0] === `ersetzt|${wann(z?.createdAt ?? new Date(0))} · von Ihnen · durch eine neuere Erklärung ersetzt Mi 13:00 wird abgeholt · Fr 12:00 wird abgeholt`
    && t[1].startsWith('zurueckgezogen|') && t[1].endsWith('· von Ihnen · zurückgezogen Mo 15:00 wird abgeholt · Fr 12:30 allein'), t.join(' # '))

// ══ 6. Zwei Zugänge ════════════════════════════════════════════════════════
console.log('\n=== 6. Zwei Zugänge: Der Vater sieht die Erklärung der Mutter — und erklärt selbst ===')
await erklaere(olga, [{ wochentag: 2, um: '14:00', art: 'allein' }])
z = (await erklaerungenVon(olga)).at(-1)
const va = await sitzung(MAIL.vater, TELEFON)
zaehle(va.seite, 'vater')
await va.seite.waitForSelector('[data-eltern="heimweg-erklaeren"]', { timeout: 30000 }).catch(() => {})
t = await textVon(wartet(va.seite, olga))
check('Beim Vater: „Die Erklärung von … (der Name der Mutter) vom … wartet auf die Einrichtung." — mit dem Satz, dass nur zurückziehen kann, wer eingereicht hat, und OHNE den Knopf',
  await va.seite.locator('[data-eltern-kind]').count() === 1 && t.startsWith(`Die Erklärung von ${MUTTER} vom ${wann(z.createdAt)} wartet auf die Einrichtung.`)
    && await wartet(va.seite, olga).getAttribute('data-von-mir').catch(() => '') === '0' && await wartet(va.seite, olga).locator('[data-eltern="erklaerung-zurueckziehen"]').count() === 0
    && await textVon(wartet(va.seite, olga).locator('[data-eltern="erklaerung-nicht-meine"]')) === 'Zurückziehen kann nur, wer sie eingereicht hat. Erklären Sie selbst etwas, tritt Ihre Erklärung an die Stelle dieser.', t)
await neuLaden(mu.seite)
t = await textVon(wartet(mu.seite, olga))
check('GEGENPROBE: Bei der Mutter steht an derselben Erklärung „Ihre Erklärung …" und der Knopf zum Zurückziehen',
  t.startsWith(`Ihre Erklärung vom ${wann(z.createdAt)} wartet auf die Einrichtung.`) && await wartet(mu.seite, olga).locator('[data-eltern="erklaerung-zurueckziehen"]').count() === 1
    && await wartet(mu.seite, olga).locator('[data-eltern="erklaerung-nicht-meine"]').count() === 0, t)
await oeffne(va.seite, olga)
t = await textVon(va.seite.locator('[data-eltern="erklaerung-ersetzt-hinweis"]'))
check('Das Formular des Vaters ist mit der AKTE gefüllt (Dienstag „wird abgeholt"), nicht mit der Erklärung der Mutter („geht allein") — und oben steht, dass ihre ersetzt wird',
  await va.seite.locator('[data-eltern="erklaerung-ausgang"]').getAttribute('data-von').catch(() => '') === 'akte'
    && await feld(va.seite, 'erklaerung-art-2').inputValue().catch(() => '') === 'abholung' && await feld(va.seite, 'erklaerung-um-2').inputValue().catch(() => '') === '14:00'
    && t === `Es wartet schon eine Erklärung von ${MUTTER} (vom ${wann(z.createdAt)}): Di 14:00 allein. Mit Ihrer Erklärung wird sie ersetzt.`, t)
await weiter(va.seite)
t = await textVon(va.seite.locator('[data-eltern="erklaerung-aendert-nichts"]'))
check('Erklärt der Vater, was schon gilt, steht da: „Es ändert sich nichts — Sie erklären, was schon gilt. …" — und unter dem Feld steht SEIN Name',
  t === 'Es ändert sich nichts — Sie erklären, was schon gilt. Mit Ihrer Erklärung liegt es dann mit Ihrem Namen vor.'
    && await va.seite.locator('[data-eltern="erklaerung-aenderungen"] li').count() === 0
    && (await textVon(va.seite.locator('[role="dialog"]'))).includes(`So, wie die Einrichtung ihn führt: ${VATER}`), t)
status = await unterschreibe(va.seite, MUTTER, 'Test1234!')
t = await fehler(va.seite)
check('Unterschreibt der Vater mit dem Namen der Mutter: abgewiesen — ihre Erklärung wartet weiter',
  status === 400 && t === `Bitte unterschreiben Sie mit Ihrem Namen, so wie die Einrichtung ihn führt: ${VATER}.` && await standVon(olga) === 'eingereicht', `${status} · ${t}`)
status = await unterschreibe(va.seite, VATER, 'Test1234!')
t = await meldung(va.seite)
check('Mit seinem Namen: eingereicht — die Erklärung der Mutter ist ersetzt, es wartet seine',
  status === 201 && t.endsWith('Die Erklärung, die bisher wartete, ist damit ersetzt.') && await standVon(olga) === 'ersetzt,eingereicht'
    && await wartet(va.seite, olga).getAttribute('data-von-mir').catch(() => '') === '1', `${status} · ${t} · ${await standVon(olga)}`)
await neuLaden(mu.seite)
const zVater = (await erklaerungenVon(olga)).at(-1)
t = await textVon(wartet(mu.seite, olga))
await abschnitt(mu.seite, olga).locator('[data-eltern="erklaerung-verlauf"] summary').click().catch(() => {})
const frueherOlga = await textVon(abschnitt(mu.seite, olga).locator('[data-eltern="erklaerung-verlauf"]'))
check('Bei der Mutter (neu geladen): Es wartet jetzt „Die Erklärung von … (der Name des Vaters)", ohne Knopf — und ihre eigene steht unter „Eine frühere Erklärung" als ersetzt',
  t.startsWith(`Die Erklärung von ${VATER} vom ${wann(zVater.createdAt)} wartet auf die Einrichtung.`) && await wartet(mu.seite, olga).locator('[data-eltern="erklaerung-zurueckziehen"]').count() === 0
    && frueherOlga === `Eine frühere Erklärung ${wann(z.createdAt)} · von Ihnen · durch eine neuere Erklärung ersetzt Di 14:00 allein`, `${t} # ${frueherOlga}`)
await bild(mu.seite, 'eltern-erklaerung-7-zwei-zugaenge')
await va.ctx.close()

// ══ 7. Die Einrichtung entscheidet ═════════════════════════════════════════
console.log('\n=== 7. Die Einrichtung entscheidet — und die Eltern sehen es ===')
z = (await erklaerungenVon(noah)).at(-1)
await uebernimm(noah, z.id)
const GRUND2 = 'Olga wird weiter von der Tagesmutter gebracht und geholt — bitte stimmen Sie sich ab.'
await lehneAb(zVater.id, GRUND2)
await neuLaden(mu.seite)
z = (await erklaerungenVon(noah)).at(-1)
t = await textVon(letzte(mu.seite, noah))
check('Noah nach der Übernahme: Der Kasten ist weg, oben steht der Dienstag mit dem Hinweis, darunter „… hat die Einrichtung am … übernommen."',
  await wartet(mu.seite, noah).count() === 0 && (await liste(abschnitt(mu.seite, noah), 'heimweg-gilt')).join() === 'Dienstag: wird um 16:30 abgeholt · Oma holt ab'
    && t === `Ihre Erklärung vom ${wann(z.createdAt)} hat die Einrichtung am ${wann(z.erledigtAm ?? new Date(0))} übernommen.` && await textVon(knopf(mu.seite, noah)) === 'Heimweg erklären', t)
t = await textVon(letzte(mu.seite, olga))
check('Olga bei der Mutter: Die Erklärung des VATERS ist nicht übernommen — mit seinem Namen und dem Satz der Einrichtung',
  t === `Die Erklärung von ${VATER} vom ${wann(zVater.createdAt)} hat die Einrichtung nicht übernommen. Die Einrichtung schreibt: „${GRUND2}“ Es gilt, was oben steht. Sie können eine neue Erklärung einreichen.`
    && (await liste(abschnitt(mu.seite, olga), 'heimweg-gilt')).join() === 'Dienstag: wird um 14:00 abgeholt', t)

// ══ 8. Was getippt ist, bleibt ═════════════════════════════════════════════
console.log('\n=== 8. Was getippt ist, bleibt — auch wenn die Seite neu lädt, und auch ohne Netz ===')
await oeffne(mu.seite, noah)
await feld(mu.seite, 'erklaerung-an-4').setChecked(true).catch(() => {})
await feld(mu.seite, 'erklaerung-um-4').fill('14:00').catch(() => {})
await feld(mu.seite, 'erklaerung-art-4').selectOption('allein').catch(() => {})
let neuGelesen = await zurueckInDerApp(mu.seite)
check('Zurück in der App lädt die Seite neu (die Anfrage geht hinaus) — der Donnerstag steht danach noch im Formular',
  neuGelesen && await feld(mu.seite, 'erklaerung-an-4').isChecked().catch(() => false) && await feld(mu.seite, 'erklaerung-um-4').inputValue().catch(() => '') === '14:00'
    && await feld(mu.seite, 'erklaerung-art-4').inputValue().catch(() => '') === 'allein', `neu gelesen: ${neuGelesen}`)
await heimweg(noah, [{ wochentag: 1, um: '12:00', art: 'allein' }, { wochentag: 2, um: '16:30', art: 'abholung', hinweis: 'Oma holt ab' }])
neuGelesen = await zurueckInDerApp(mu.seite)
await weiter(mu.seite)
t = await aenderungen(mu.seite)
check('Trägt die Einrichtung inzwischen den Montag „allein" ein, rechnet der Vergleich mit dem NEUEN Stand: Der Montag steht als „entfällt" da, mit „„allein“ entfällt sofort"',
  neuGelesen && t.join(' # ') === '1|Montag: entfällt — bisher 12:00 Uhr, geht allein „allein“ entfällt sofort # 0|Donnerstag: neu: 14:00 Uhr, geht allein'
    && (await textVon(mu.seite.locator('[data-eltern="erklaerung-sofort-hinweis"]'))).startsWith('Gilt sofort: Am Montag geht Noah nicht mehr allein.'), t.join(' # '))
await mu.seite.locator('[data-eltern="erklaerung-zurueck"]').click().catch(() => {})
await formular(mu.seite, 1).waitFor({ timeout: 10000 }).catch(() => {})
await mu.ctx.setOffline(true)
await mu.seite.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')) })
await mu.seite.waitForTimeout(3500)
check('Ohne Netz neu geladen: Das Formular steht noch da, mit dem Donnerstag — die Ansicht „kein Netz" hat es NICHT abgeräumt',
  await formular(mu.seite, 1).count() === 1 && await feld(mu.seite, 'erklaerung-an-4').isChecked().catch(() => false)
    && await mu.seite.locator('[data-eltern="ohne-netz"]').count() === 0)
await weiter(mu.seite)
const vorher = (await erklaerungenVon(noah)).length
await feld(mu.seite, 'erklaerung-name').fill(MUTTER).catch(() => {})
await feld(mu.seite, 'erklaerung-passwort').fill('Test1234!').catch(() => {})
await mu.seite.locator('[data-eltern="erklaerung-senden"]').click().catch(() => {})
await mu.seite.locator('[data-eltern="erklaerung-fehler"]').waitFor({ timeout: 10000 }).catch(() => {})
t = await fehler(mu.seite)
const OHNE_NETZ = 'Kein Netz — die Erklärung ist NICHT eingereicht. Bitte versuchen Sie es noch einmal, sobald Sie wieder Netz haben.'
const KEINE_ANTWORT = 'Keine Antwort — ob die Erklärung angekommen ist, steht nicht fest. Schließen Sie dieses Fenster und laden Sie die Seite neu: Wartet dort eine Erklärung von Ihnen, ist sie angekommen.'
check('Einreichen ohne Netz: „Kein Netz — die Erklärung ist NICHT eingereicht. …" — gespeichert ist nichts, der Montag steht noch in der Akte, und der Name steht noch im Feld',
  t === OHNE_NETZ && (await erklaerungenVon(noah)).length === vorher && await wocheVon(noah) === '1 12:00 allein | 2 16:30 abholung'
    && await feld(mu.seite, 'erklaerung-name').inputValue().catch(() => '') === MUTTER, t)
await mu.seite.locator('[role="dialog"] button', { hasText: 'Abbrechen' }).click().catch(() => {})
await mu.seite.locator('[data-eltern="ohne-netz"]').waitFor({ timeout: 15000 }).catch(() => {})
check('Erst nach dem Schließen gilt das misslungene Laden: Jetzt steht die Ansicht „kein Netz" da',
  await mu.seite.locator('[data-eltern="ohne-netz"]').count() === 1 && await mu.seite.locator('[role="dialog"]').count() === 0)
await mu.ctx.setOffline(false)
// Erst weiter, wenn wirklich wieder etwas durchgeht — das „online" des Browsers sagt das nicht.
for (let i = 0; i < 40; i++) {
  if (await mu.seite.evaluate(() => fetch('/api/health').then(r => r.ok, () => false)).catch(() => false)) break
  await mu.seite.waitForTimeout(500)
}
await mu.seite.locator('button[aria-label="Erneut versuchen"]').click().catch(() => {})
await mu.seite.waitForSelector('[data-eltern="heimweg-erklaeren"]', { timeout: 20000 }).catch(() => {})
check('Wieder im Netz stehen die Kinder wieder da — und für Noah ist nichts Neues eingereicht',
  await mu.seite.locator('[data-eltern-kind]').count() === 5 && await wartet(mu.seite, noah).count() === 0 && (await erklaerungenVon(noah)).length === vorher)

// ══ 9. Die Akte ändert sich, während das Formular offen ist ════════════════
console.log('\n=== 9. Die Akte ändert sich, während das Formular offen ist — die Bestätigung sagt, was GESCHEHEN ist ===')
await oeffne(mu.seite, rosa)
await weiter(mu.seite)
check('Rosas Formular, unverändert: „ändert sich nichts" — von „sofort" steht vor der Unterschrift nichts da',
  await mu.seite.locator('[data-eltern="erklaerung-aendert-nichts"]').count() === 1 && await mu.seite.locator('[data-eltern="erklaerung-sofort-hinweis"]').count() === 0)
await heimweg(rosa, [{ wochentag: 1, um: '12:00', art: 'allein' }, { wochentag: 4, um: '14:00', art: 'abholung', hinweis: 'holt der Opa' }])
status = await unterschreibe(mu.seite, MUTTER, 'Test1234!')
t = await meldung(mu.seite)
check('Die Einrichtung trägt inzwischen den Montag „allein" ein — die Bestätigung nennt ihn, obwohl das Formular nichts davon wusste',
  status === 201 && t === 'Ihre Erklärung ist eingereicht. Schon jetzt gilt: Am Montag geht Rosa nicht mehr allein. Alles andere gilt, sobald die Einrichtung die Erklärung übernommen hat.'
    && await wocheVon(rosa) === '4 14:00 abholung', `${status} · ${t} · ${await wocheVon(rosa)}`)
check('… und in Rosas Karte steht es auch: „Schon jetzt gilt: Am Montag geht Rosa nicht mehr allein."',
  await textVon(wartet(mu.seite, rosa).locator('[data-eltern="erklaerung-sofort"]')) === 'Schon jetzt gilt: Am Montag geht Rosa nicht mehr allein.')

// ══ 10. Die Anfrage kommt an, die Antwort nicht ════════════════════════════
console.log('\n=== 10. Die Anfrage kommt an, die Antwort nicht ===')
/*
 * Ein eigenes Fenster OHNE Service Worker: An ihm ginge `route` vorbei (die Lehre steht in `kita-abstimmungen.mjs`).
 * Die Einreichung wird zum Server durchgelassen — und die Antwort darauf verworfen. Für die Seite sieht das aus wie
 * ein Funkloch im falschen Augenblick.
 */
const fu = await sitzung(MAIL.mutter, { ...TELEFON, serviceWorkers: 'block' })
await fu.seite.waitForSelector('[data-eltern="heimweg-erklaeren"]', { timeout: 30000 }).catch(() => {})
await fu.seite.route('**/api/eltern/heimweg', async route => {
  if (route.request().method() !== 'POST') { await route.continue(); return }
  await route.fetch().catch(() => {})
  await route.abort('connectionreset')
})
await oeffne(fu.seite, paul)
await feld(fu.seite, 'erklaerung-an-3').setChecked(true).catch(() => {})
await weiter(fu.seite)
await feld(fu.seite, 'erklaerung-name').fill(MUTTER).catch(() => {})
await feld(fu.seite, 'erklaerung-passwort').fill('Test1234!').catch(() => {})
await fu.seite.locator('[data-eltern="erklaerung-senden"]').click().catch(() => {})
await fu.seite.locator('[data-eltern="erklaerung-fehler"]').waitFor({ timeout: 20000 }).catch(() => {})
t = await fehler(fu.seite)
check('Kommt keine Antwort, steht NICHT da, es sei nichts eingereicht — sondern, dass es nicht feststeht, und woran man es sieht; das Formular bleibt offen',
  t === KEINE_ANTWORT && await formular(fu.seite, 2).count() === 1 && await feld(fu.seite, 'erklaerung-name').inputValue().catch(() => '') === MUTTER, t)
check('Die Erklärung IST angekommen: In der Datenbank wartet sie (nach der abgelehnten von vorhin)', await standVon(paul) === 'abgelehnt,eingereicht', await standVon(paul))
{
  const gelesen = elternGelesen(fu.seite)
  await fu.seite.locator('[role="dialog"] button', { hasText: 'Abbrechen' }).click().catch(() => {})
  await gelesen
  await fu.seite.waitForTimeout(600)
}
z = (await erklaerungenVon(paul)).at(-1)
t = await textVon(wartet(fu.seite, paul))
check('Nach dem Schließen lädt die Seite neu — und zeigt, was die Meldung versprochen hat: „Ihre Erklärung vom … wartet auf die Einrichtung."',
  t.startsWith(`Ihre Erklärung vom ${wann(z.createdAt)} wartet auf die Einrichtung.`) && (await liste(wartet(fu.seite, paul), 'erklaert')).join() === 'Mittwoch: wird um 15:00 abgeholt', t)
await fu.ctx.close()

// ══ 11. Am Rechner ═════════════════════════════════════════════════════════
console.log('\n=== 11. Am Rechner ===')
const re = await sitzung(MAIL.mutter, RECHNER)
await re.seite.waitForSelector('[data-eltern="heimweg-erklaeren"]', { timeout: 30000 }).catch(() => {})
await oeffne(re.seite, paul)
// Der Dialog blendet ein; gemessen wird, wenn er steht (sonst ist er im Augenblick der Messung noch durchscheinend).
await re.seite.waitForTimeout(800)
t = await dialogLage(re.seite)
check('Am Rechner: dieselben fünf Karten, und das Formular steht ganz im Fenster',
  await re.seite.locator('[data-eltern="heimweg"]').count() === 5 && await formular(re.seite, 1).count() === 1 && lageGut(t), JSON.stringify(t))
await bild(re.seite, 'eltern-erklaerung-8-rechner')
await re.ctx.close()
await mu.ctx.close()

// ══ Schluss ════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
check('Keine Seite hat einen Fehler geworfen', ausnahmen.length === 0, ausnahmen.join(' · '))
check('React hat nichts beanstandet (doppelte Schlüssel, falsch geschachtelte Elemente)', warnungen.length === 0, warnungen.join(' · '))
// Ohne Netz antwortet, wo es ihn gibt, der Service Worker mit 503 — das ist keine Antwort des Servers.
t = gesendet.mutter.filter(x => !x.endsWith(' 503')).join()
check('Von der Seite der Mutter ist genau das hinausgegangen: zwei abgewiesene und vier angenommene Einreichungen, eine Rücknahme — vom Vater eine abgewiesene und eine angenommene',
  t === 'POST 400,POST 401,POST 201,POST 201,PATCH 200,POST 201,POST 201' && gesendet.vater.join() === 'POST 400,POST 201', `${t} # ${gesendet.vater.join()}`)
const protokoll = async (userId, action) => prisma.auditLog.count({ where: { userId, entityType: 'KindErklaerung', action } })
t = `${await protokoll(uMutter.id, 'create')}/${await protokoll(uMutter.id, 'update')}/${await protokoll(uVater.id, 'create')}`
check('Im Protokoll: neun Erklärungen der Mutter (fünf über die Seite — eine davon ohne Antwort —, vier über die Schnittstelle), eine Rücknahme — und eine Erklärung des Vaters', t === '9/1/1', t)
await browser.close()
await endzustand()
check('Endzustand: Edition aus, keine Erklärung, kein Heimweg, kein Haus, kein Kind, kein Konto dieser Prüfung — und kein Fehlversuch bleibt liegen',
  !(await prisma.customer.findUnique({ where: { id: A } }))?.kitaEdition && await prisma.kindErklaerung.count({ where: { customerId: A } }) === 0
    && await prisma.kindHeimweg.count({ where: { customerId: A } }) === 0
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { locationId: H1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && await prisma.anmeldeversuch.count({ where: { OR: [{ kennung: { in: Object.values(MAIL) } }, { createdAt: { gte: START } }] } }) === 0)

const fails = fail
console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
