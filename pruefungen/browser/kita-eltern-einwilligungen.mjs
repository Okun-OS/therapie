// Nachweis (Browser) §368: die Einwilligungen — die Seite der Eltern.
//
//     node pruefungen/browser/kita-eltern-einwilligungen.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `aq-kita-einwilligung` NICHT ZEIGEN KANN
// Die Schnittstelle ist dort bewiesen. Hier geht es um das, was Eltern auf
// dem Telefon vorfinden — mit einem echten Browser:
//
//   • Wonach die Einrichtung fragt, steht beim Kind und oben auf der Seite;
//     eine Einrichtung, die nichts fragt, hinterlässt hier nichts.
//   • Das Ja ist eine Unterschrift: Der Satz steht da, BEVOR der Name getippt
//     ist, und ohne Namen und Kennwort geht nichts hinaus. Das Nein und der
//     Widerruf brauchen beides nicht.
//   • UNTERSCHRIEBEN WIRD, WAS GELESEN WURDE: Ändert die Einrichtung den
//     Text, während das Fenster offen ist, tauscht die Seite ihn nicht unter
//     dem Namen aus — sie sagt es, sperrt die Antwort und zeigt den neuen
//     Text erst auf Verlangen, mit leerem Namen und leerem Kennwort.
//   • Was für das Kind gilt, sagt der Server — auch dann, wenn das eigene Ja
//     am Nein eines anderen Sorgeberechtigten nichts ändert.
//   • Kein Netz, keine Antwort, ein misslungenes Nachladen: Die Seite sagt,
//     was feststeht, und räumt nichts Getipptes ab.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus mit einer Gruppe, drei Kindern,
// einer Leitung und zwei Elternzugängen), nichts Gedeckeltes zählen (genaue
// Texte, genaue Zeilen), jede Fähigkeit mit Gegenprobe (`gegenproben/s368.py`).
//
// WAS SIE NICHT PRÜFEN KANN
// Ein echtes Telefon — das hier ist ein Browser in Telefonbreite; ob Eltern
// die Sätze verstehen; ob die Form der Einwilligung rechtlich trägt.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'einw-eltern-haus'
const G1 = 'einw-eltern-gruppe'
const MAIL = {
  leitung: 'einw-eltern-leitung@pruefung.test',
  mutter: 'einw-eltern-mutter@pruefung.test', vater: 'einw-eltern-vater@pruefung.test',
}
const KENNWORT = 'Test1234!'
const MUTTER = 'Einw Eltern Mutter', VATER = 'Einw Eltern Vater'
const START = new Date()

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
  for (const m of ['kindErklaerung', 'kindHeimweg', 'kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[m].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: G1 } })
  await prisma.planningUnit.deleteMany({ where: { id: G1 } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  // Der Fehlversuch aus Abschnitt 2 — je Konto UND je Absender (die Zeile der Adresse trägt keine E-Mail, deshalb
  // nach der Zeit). Bliebe sie liegen, sperrte die Adresse nach vielen Läufen einer Runde Gegenproben.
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

// ══ Einrichten ═════════════════════════════════════════════════════════════
const hash = await bcrypt.hash(KENNWORT, 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Waldhaus Elternprüfung', address: 'Prüfweg 18', city: 'Berlin', state: 'BE', adminId: 'einw-eltern' } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Sonnengruppe', type: 'gruppe', sortOrder: 1 } })
await prisma.user.create({ data: { email: MAIL.leitung, name: 'Einw Eltern Leitung', role: 'admin', passwordHash: hash, customerId: A, locationId: H1 } })

const okun = await anmelden('okun@okun.de')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
const traeger = await anmelden('gf@kita-regenbogen.de')
const heute = (await sende(traeger, '/api/kita/uebersicht', 'GET')).body.tag
if (!/^\d{4}-\d{2}-\d{2}$/.test(heute ?? '')) {
  console.log('✗ Der Server nennt keinen Tag — nichts gemessen.')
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
const datum = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`
const HEUTE = datum(heute)

const kind = async vorname => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname: 'Einweltern', betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId: G1, von: AB } })
  return k.id
}
// Ein Kontakt entsteht über die Schnittstelle (der Name liegt verschlüsselt); das Konto dahinter stellt die
// Prüfung danach in der Datenbank her — so, wie es nach einer angenommenen Einladung dastünde.
const kontakt = async (kindId, name, userId, verhaeltnis) => {
  const k = await sende(traeger, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis, sorgeberechtigt: true })
  if (k.status !== 201 && k.status !== 200) throw new Error(`Kontakt für ${name}: ${zeig(k)}`)
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
  return k.body.kontakt.id
}
/*
 * DREI KINDER
 *   Anna   Mutter UND Vater sind sorgeberechtigt — hier zeigt sich, dass ein Nein genügt
 *   Ben    nur die Mutter
 *   Dora   nur die Mutter, und ihr Name ist an diesem Zugang nicht lesbar: Unterschreiben geht dann nicht
 */
const anna = await kind('Anna'), ben = await kind('Ben'), dora = await kind('Dora')
await kontakt(anna, MUTTER, uMutter.id, 'Mutter'); await kontakt(anna, VATER, uVater.id, 'Vater')
await kontakt(ben, MUTTER, uMutter.id, 'Mutter')
const kDora = await kontakt(dora, MUTTER, uMutter.id, 'Mutter')
await prisma.kindKontakt.update({ where: { id: kDora }, data: { nameVerschluesselt: 'unlesbar' } })

const leitung = await anmelden(MAIL.leitung)
const mutter = await anmelden(MAIL.mutter), vater = await anmelden(MAIL.vater)

const T1 = 'Fotos im Gruppenraum', T1_TEXT = 'Wir hängen Fotos aus dem Alltag im Gruppenraum auf.\n\nZu sehen sind sie nur für Eltern und Team.'
const T2 = 'Sonnencreme im Sommer', T2_TEXT = 'Wir cremen die Kinder im Sommer mit der Sonnencreme der Kita ein.'
const T3 = 'Zecken entfernen', T3_ALT = 'Wir entfernen Zecken sofort mit einer Zeckenkarte.', T3_NEU = 'Wir entfernen Zecken sofort mit einer Zeckenzange und sagen Ihnen am selben Tag Bescheid.'
const T4 = 'Ausflug in den Wildpark', T4_ALT = 'Wir fahren im Mai mit dem Bus in den Wildpark.', T4_NEU = 'Wir fahren im Juni mit der Bahn in den Wildpark.'

const themaAnlegen = async (titel, text) => {
  const r = await sende(leitung, '/api/kita/einwilligungen', 'POST', { locationId: H1, titel, text })
  if (r.status !== 201) throw new Error(`Thema ${titel}: ${zeig(r)}`)
  return r.body.id
}
const antwortenVon = (kindId, themaId) => prisma.kindEinwilligung.findMany({
  where: { kindId, themaId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], select: { userId: true, antwort: true, unterschrift: true },
})
const zeilen = async (kindId, themaId) => (await antwortenVon(kindId, themaId))
  .map(z => `${z.userId === uMutter.id ? 'Mutter' : z.userId === uVater.id ? 'Vater' : '?'} ${z.antwort} ${z.unterschrift}`).join(' | ')
/** Wie die Leitung das Kind zu einem Thema sieht: Stand und je Mensch die neueste Antwort. */
const beiDerLeitung = async (themaId, kindId) => {
  const k = (await sende(leitung, `/api/kita/einwilligungen/${themaId}`, 'GET')).body.kinder?.find(x => x.kindId === kindId)
  return k ? `${k.stand}: ${k.antworten.map(a => `${a.name} ${a.antwort}${a.widerruf ? ' (Widerruf)' : ''}`).join(', ')}` : 'fehlt'
}
const fassungVon = async (kindId, themaId) =>
  (await sende(mutter, '/api/eltern/einwilligungen', 'GET')).body.kinder?.find(k => k.kindId === kindId)?.themen.find(t => t.themaId === themaId)?.fassung
const fehlversuche = () => prisma.anmeldeversuch.count({ where: { kennung: MAIL.mutter } })

// Die Sätze, wie der Server sie schreibt (`einwilligungWortlaut`) — hier ausgeschrieben, nicht aus dem Programm geholt.
const KOPF = v => `Ich erkläre als Sorgeberechtigte:r für ${v}`
const satzJa = (v, titel, text) => `${KOPF(v)}: Ich willige ein — „${titel}“.\n\n${text}\n\nDiese Einwilligung ist freiwillig. Ich kann sie jederzeit für die Zukunft widerrufen — hier im Elternbereich oder bei der Einrichtung.`
const satzNein = (v, titel) => `${KOPF(v)}: Ich willige NICHT ein — „${titel}“.`
const satzWiderruf = (v, titel) => `${KOPF(v)}: Ich widerrufe meine Einwilligung — „${titel}“. Der Widerruf gilt ab jetzt.`

console.log(`Ausgangszustand: Edition an, ein eigenes Haus mit einer Gruppe, drei Kindern, einer Leitung und zwei Elternzugängen; noch kein Thema — heute ist der ${HEUTE}\n`)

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
/** Was die Seiten an die Schnittstelle der Einwilligungen SCHICKEN: je Fenster der Status, und der Rumpf dazu. */
const gesendet = { mutter: [], vater: [], funkloch: [] }
const ruempfe = []
async function fenster(art, wer) {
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
  const istAntwort = a => a.method() === 'POST' && new URL(a.url()).pathname === '/api/eltern/einwilligungen'
  ctx.on('request', a => {
    if (!istAntwort(a)) return
    try { ruempfe.push(JSON.parse(a.postData() ?? 'null')) } catch { ruempfe.push(null) }
  })
  ctx.on('response', r => { if (istAntwort(r.request())) gesendet[wer].push(`POST ${r.status()}`) })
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
async function sitzung(email, art, wer) {
  const f = await fenster(art, wer)
  if (!(await einloggen(f.seite, email))) {
    console.log(`\n✗ Die Anmeldung von ${email} ist nicht durchgegangen — nichts gemessen.`)
    await browser.close(); await endzustand(); await prisma.$disconnect(); process.exit(1)
  }
  await f.seite.waitForSelector('[data-eltern="kinder"]', { timeout: 30000 }).catch(() => {})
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
/**
 * Die Lage des Fensters, WENN ES STEHT. Das Fenster blendet ein (`animate-slide-up`); wer im selben
 * Augenblick misst, misst ein durchscheinendes Fenster. Beim ersten Lauf dieser Prüfung waren genau
 * deshalb zwei Checks rot — „deckend: false" —, und an der Seite war nichts falsch. Die Nachbarprüfung
 * (kita-eltern-erklaerung) wartet aus demselben Grund; hier steht das Warten im Helfer, damit es
 * keine Messung vergessen kann.
 */
const lageWennSteht = async seite => { await seite.waitForTimeout(800); return dialogLage(seite) }

// ── Was diese Prüfung auf der Seite der Eltern anfasst ──────────────────────
const karte = (seite, kindId) => seite.locator(`[data-eltern-kind="${kindId}"]`)
const block = (seite, kindId) => karte(seite, kindId).locator('[data-eltern="einwilligungen"]')
const offene = (seite, kindId) => block(seite, kindId).locator('[data-eltern="einwilligungen-offen"]')
/** Die Themen im gelben Kasten, in ihrer Reihenfolge. */
const offeneTitel = (seite, kindId) => offene(seite, kindId).locator('[data-eltern="einwilligung-oeffnen"]')
  .evaluateAll(l => l.map(k => k.innerText.replace(/\s+/g, ' ').trim()))
const beantwortet = (seite, kindId) => block(seite, kindId).locator('[data-eltern="einwilligungen-beantwortet"]')
const aufklappen = (seite, kindId) => beantwortet(seite, kindId).evaluate(d => { d.open = true }).catch(() => {})
/** Eine Zeile unter „mit Antwort" — als ein Satz, so wie sie dasteht. */
const zeile = async (seite, kindId, themaId) => {
  await aufklappen(seite, kindId)
  return textVon(beantwortet(seite, kindId).locator(`[data-eltern="einwilligung-zeile"][data-thema="${themaId}"]`))
}
const hinweisOben = seite => textVon(seite.locator('[data-eltern="einwilligungen-hinweis"]'))
const formular = (seite, schritt) => seite.locator(`[data-eltern="einwilligungsformular"][data-schritt="${schritt}"]`)
const feld = (seite, name) => seite.locator(`[role="dialog"] [name="${name}"]`)
const titel = seite => textVon(seite.locator('[role="dialog"] h2'))
const meldung = seite => textVon(seite.locator('[data-eltern="meldung"]'))
const fehler = seite => textVon(seite.locator('[data-eltern="einwilligung-fehler"]'))
/** Der Text einer Stelle MIT seinen Zeilenumbrüchen — für den Satz und den Text des Themas. */
const wortgetreu = async ort => (await ort.count()) ? (await ort.first().innerText()).trim() : ''
const wortlaut = seite => wortgetreu(seite.locator('[data-eltern="einwilligung-wortlaut"]'))
const knoepfe = seite => seite.locator('[role="dialog"] [data-eltern="einwilligungsformular"] button')
  .evaluateAll(l => l.map(k => k.innerText.replace(/\s+/g, ' ').trim()).join(' | '))
/*
 * §412 (§377 b) Die Seite hat erst neu gelesen, wenn ALLE DREI Antworten da sind — sie holt Kinder, Heimwege und
 * Einwilligungen zusammen und setzt ihren Stand erst danach. Hier wurde nur auf die Antwort zu den Einwilligungen
 * gewartet; dasselbe Warten ließ `kita-eltern-erklaerung` zweimal ohne Grund rot werden. Jetzt auf alle drei.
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
const oeffne = async (seite, kindId, themaId) => {
  await aufklappen(seite, kindId)
  await block(seite, kindId).locator(`[data-eltern="einwilligung-oeffnen"][data-thema="${themaId}"]`).first().click().catch(() => {})
  await formular(seite, '1').waitFor({ timeout: 10000 }).catch(() => {})
}
const waehle = async (seite, was) => {
  await seite.locator(`[data-eltern="einwilligung-${was}"]`).click().catch(() => {})
  await formular(seite, '2').waitFor({ timeout: 10000 }).catch(() => {})
}
const tippe = async (seite, name, passwort) => {
  await feld(seite, 'einwilligung-name').fill(name).catch(() => {})
  await feld(seite, 'einwilligung-passwort').fill(passwort).catch(() => {})
}
/** Sendet. Gibt den Status der Antwort zurück (0: Es kam keine); nach einem Erfolg wartet sie, bis die Seite neu gelesen hat. */
const sendeAb = async seite => {
  const antwort = seite.waitForResponse(
    r => new URL(r.url()).pathname === '/api/eltern/einwilligungen' && r.request().method() === 'POST', { timeout: 15000 }).then(r => r.status(), () => 0)
  const gelesen = elternGelesen(seite)
  await seite.locator('[data-eltern="einwilligung-senden"]').click().catch(() => {})
  const status = await antwort
  if (status === 201 || status === 200) {
    await gelesen
    await seite.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 10000 }).catch(() => {})
    await seite.waitForTimeout(500)
  } else {
    await seite.waitForTimeout(800)
  }
  return status
}
const schliesse = async seite => {
  const gelesen = elternGelesen(seite)
  await seite.locator('[role="dialog"] button', { hasText: /^(Schließen|Abbrechen)$/ }).last().click().catch(() => {})
  await seite.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 10000 }).catch(() => {})
  await gelesen
  await seite.waitForTimeout(400)
}
let t

// ══ 1 · Wonach die Einrichtung fragt, steht beim Kind ══════════════════════
console.log('=== 1 · Wonach die Einrichtung fragt, steht beim Kind ===')
const mu = await sitzung(MAIL.mutter, TELEFON, 'mutter')
check('Die Mutter sieht ihre drei Kinder',
  await mu.seite.locator('[data-eltern-kind]').count() === 3)
check('Fragt die Einrichtung nach nichts, steht bei keinem Kind ein Abschnitt „Einwilligungen" und oben kein Hinweis',
  await mu.seite.locator('[data-eltern="einwilligungen"]').count() === 0 && await mu.seite.locator('[data-eltern="einwilligungen-hinweis"]').count() === 0)

const t1 = await themaAnlegen(T1, T1_TEXT), t2 = await themaAnlegen(T2, T2_TEXT)
check('(Ausgangslage) Für Dora ist der Name der Mutter nicht lesbar — die Schnittstelle nennt keinen',
  (await sende(mutter, '/api/eltern/einwilligungen', 'GET')).body.kinder?.find(k => k.kindId === dora)?.meinName === null)
await neuLaden(mu.seite)
t = await hinweisOben(mu.seite)
check('Zwei Themen angelegt: Oben steht, für welches Kind wie viele Fragen offen sind — „für Anna (2 Themen), für Ben (2 Themen), für Dora (2 Themen)"',
  t === 'Die Einrichtung fragt nach Ihrer Einwilligung: für Anna (2 Themen), für Ben (2 Themen), für Dora (2 Themen)', t)
t = await textVon(offene(mu.seite, anna).locator('p').first())
check('Bei Anna steht der gelbe Kasten: „Die Einrichtung fragt nach Ihrer Einwilligung für Anna — 2 Themen:"',
  t === 'Die Einrichtung fragt nach Ihrer Einwilligung für Anna — 2 Themen:', t)
t = (await offeneTitel(mu.seite, anna)).join(' # ')
check('Darin beide Themen, in der Reihenfolge, in der die Einrichtung sie angelegt hat, jedes mit „Lesen und antworten"',
  t === `${T1} Lesen und antworten # ${T2} Lesen und antworten`, t)
check('Solange niemand geantwortet hat, steht nichts unter „mit Antwort"',
  await beantwortet(mu.seite, anna).count() === 0)
t = await block(mu.seite, anna).evaluate(b => {
  const kopf = b.closest('[data-eltern-kind]')?.querySelector('[data-eltern="heimweg"]')
  const kontakte = b.closest('[data-eltern-kind]')?.querySelector('[data-eltern="kontakte"]')
  return `${kopf ? (kopf.compareDocumentPosition(b) & 4 ? 'nach' : 'vor') : 'kein'} Heimweg, ${kontakte ? (kontakte.compareDocumentPosition(b) & 2 ? 'vor' : 'nach') : 'kein'} Abholen`
}).catch(() => 'fehlt')
check('Der Abschnitt steht in der Karte des Kindes: nach dem festen Heimweg, vor „Wer abholen darf"', t === 'nach Heimweg, vor Abholen', t)
await mu.seite.locator('[data-eltern="einwilligungen-hinweis"] a').nth(1).click().catch(() => {})
await mu.seite.waitForTimeout(600)
t = await block(mu.seite, ben).evaluate(b => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight }).catch(() => false)
check('Der Verweis „für Ben" oben springt zu Bens Abschnitt — er steht danach im Bild', t === true)
await bild(mu.seite, 'eltern-einwilligung-1-fragen')

// ══ 2 · Einwilligen: erst der Satz, dann der Name ══════════════════════════
console.log('\n=== 2 · Einwilligen: erst der Satz, dann der Name ===')
await oeffne(mu.seite, anna, t1)
check('„Lesen und antworten" öffnet ein Fenster mit dem Titel des Themas', await titel(mu.seite) === T1, await titel(mu.seite))
t = await wortgetreu(mu.seite.locator('[data-eltern="einwilligung-text"]'))
check('Darin der Text der Einrichtung, mit seinen Absätzen', t === T1_TEXT, zeig(t))
t = await textVon(mu.seite.locator('[role="dialog"] [data-eltern="einwilligung-gilt"]'))
check('Und was gilt: „Für Anna gilt im Augenblick: noch keine Antwort" — „Sie haben noch nicht geantwortet."',
  t === 'Für Anna gilt im Augenblick: noch keine Antwort Sie haben noch nicht geantwortet.', t)
t = await knoepfe(mu.seite)
check('Zur Wahl stehen „Einwilligen" und „Nicht einwilligen" — kein „widerrufen", solange nichts erteilt ist',
  t === 'Einwilligen | Nicht einwilligen | Schließen', t)
check('Im ersten Schritt steht noch kein Feld für Namen oder Kennwort', await mu.seite.locator('[role="dialog"] input').count() === 0)
await waehle(mu.seite, 'ja')
t = await wortlaut(mu.seite)
check('„Einwilligen" zeigt den Satz, unter den der Name kommt — mit dem ganzen Text des Themas, BEVOR etwas getippt ist',
  await titel(mu.seite) === 'Einwilligen' && t === satzJa('Anna', T1, T1_TEXT)
    && await feld(mu.seite, 'einwilligung-name').inputValue().catch(() => 'x') === '' && await feld(mu.seite, 'einwilligung-passwort').inputValue().catch(() => 'x') === '', zeig(t))
t = await textVon(mu.seite.locator('[role="dialog"]'))
check('Unter dem Feld steht, wie die Einrichtung den Namen führt', t.includes(`So, wie die Einrichtung ihn führt: ${MUTTER}`))
const senden = mu.seite.locator('[data-eltern="einwilligung-senden"]')
check('Ohne Namen und Kennwort lässt sich nichts absenden', await senden.isDisabled().catch(() => false))
await feld(mu.seite, 'einwilligung-name').fill(MUTTER).catch(() => {})
check('Mit dem Namen allein auch nicht', await senden.isDisabled().catch(() => false))
await feld(mu.seite, 'einwilligung-passwort').fill(KENNWORT).catch(() => {})
check('Mit beidem schon', await senden.isEnabled().catch(() => false))
// „Zurück" nimmt Namen und Kennwort mit: Sie gehören zu dem Schritt, der verlassen wird.
await mu.seite.locator('[data-eltern="einwilligung-zurueck"]').click().catch(() => {})
await formular(mu.seite, '1').waitFor({ timeout: 5000 }).catch(() => {})
await waehle(mu.seite, 'ja')
check('„Zurück" und noch einmal „Einwilligen": Name und Kennwort sind leer, absenden lässt sich nichts',
  await feld(mu.seite, 'einwilligung-name').inputValue().catch(() => 'x') === '' && await feld(mu.seite, 'einwilligung-passwort').inputValue().catch(() => 'x') === ''
    && await senden.isDisabled().catch(() => false))

await tippe(mu.seite, 'Jemand Anders', KENNWORT)
let status = await sendeAb(mu.seite)
t = await fehler(mu.seite)
const fremderName = await sende(mutter, '/api/eltern/einwilligungen', 'POST', { kindId: anna, themaId: t1, antwort: 'ja', fassung: await fassungVon(anna, t1), name: 'Jemand Anders', passwort: KENNWORT })
check('Ein anderer Name als der geführte: 400, der Satz des Servers steht im Fenster, das Fenster bleibt — und es kostet keinen Fehlversuch',
  status === 400 && t.length > 20 && t === fremderName.body.error && await formular(mu.seite, '2').count() === 1 && await fehlversuche() === 0, `${status} ${t}`)
await tippe(mu.seite, MUTTER, 'Falsch1234!')
status = await sendeAb(mu.seite)
t = await fehler(mu.seite)
check('Ein falsches Kennwort: 401, „Das Kennwort stimmt nicht." — das Kennwort ist aus dem Feld, der Name steht noch da; DAS zählt als Fehlversuch',
  status === 401 && t === 'Das Kennwort stimmt nicht.' && await feld(mu.seite, 'einwilligung-passwort').inputValue().catch(() => 'x') === ''
    && await feld(mu.seite, 'einwilligung-name').inputValue().catch(() => '') === MUTTER && await fehlversuche() === 1, `${status} ${t} ${await fehlversuche()}`)
check('Bis hierher ist nichts gespeichert', await zeilen(anna, t1) === '', await zeilen(anna, t1))
await bild(mu.seite, 'eltern-einwilligung-2-unterschrift')
await tippe(mu.seite, MUTTER, KENNWORT)
status = await sendeAb(mu.seite)
t = await meldung(mu.seite)
check('Name und Kennwort richtig: 201, das Fenster geht zu, und oben steht, was jetzt gilt — „Für Anna gilt jetzt: eingewilligt"',
  status === 201 && await mu.seite.locator('[role="dialog"]').count() === 0
    && t === `Ihre Einwilligung ist gespeichert. Für Anna gilt jetzt: eingewilligt — „${T1}“.`, `${status} ${t}`)
t = await zeilen(anna, t1)
check('Gespeichert ist genau EIN Ja der Mutter, unterschrieben mit Namen und Kennwort', t === 'Mutter ja name_kennwort', t)
t = await beiDerLeitung(t1, anna)
check('Die Leitung sieht es: Anna „ja", mit dem Namen der Mutter', t === `ja: ${MUTTER} ja`, t)
t = ruempfe[ruempfe.length - 1]
check('Mitgeschickt hat die Seite die Fassung des Textes, wie die Schnittstelle ihn führt',
  !!t?.fassung && t.fassung === await fassungVon(anna, t1) && t.antwort === 'ja' && t.kindId === anna && t.themaId === t1, zeig(t))
t = (await offeneTitel(mu.seite, anna)).join(' # ')
check('Im gelben Kasten bei Anna steht jetzt nur noch die Sonnencreme — und der Satz darüber in der Einzahl',
  t === `${T2} Lesen und antworten` && await textVon(offene(mu.seite, anna).locator('p').first()) === 'Die Einrichtung fragt nach Ihrer Einwilligung für Anna:', t)
t = await textVon(beantwortet(mu.seite, anna).locator('summary'))
check('Darunter, zugeklappt: „Ein Thema mit Antwort — ansehen oder ändern"',
  t === 'Ein Thema mit Antwort — ansehen oder ändern' && await beantwortet(mu.seite, anna).evaluate(d => d.open).catch(() => true) === false, t)
t = await zeile(mu.seite, anna, t1)
check('Aufgeklappt: das Thema, „eingewilligt" und „Sie haben am … eingewilligt." — mit Jahr',
  t === `${T1} eingewilligt Sie haben am ${HEUTE} eingewilligt. Ansehen oder ändern`, t)
t = await hinweisOben(mu.seite)
check('Oben steht für Anna nur noch ein Thema; bei Ben und Dora hat sich nichts geändert — geantwortet wird je Kind',
  t === 'Die Einrichtung fragt nach Ihrer Einwilligung: für Anna (ein Thema), für Ben (2 Themen), für Dora (2 Themen)'
    && (await offeneTitel(mu.seite, ben)).length === 2 && await zeilen(ben, t1) === '', t)

// ══ 3 · Nicht einwilligen braucht weder Namen noch Kennwort ════════════════
console.log('\n=== 3 · Nicht einwilligen braucht weder Namen noch Kennwort ===')
await oeffne(mu.seite, anna, t2)
await waehle(mu.seite, 'nein')
t = await wortlaut(mu.seite)
check('„Nicht einwilligen" zeigt, was festgehalten wird — und kein Feld für Namen oder Kennwort',
  await titel(mu.seite) === 'Nicht einwilligen' && t === satzNein('Anna', T2) && await mu.seite.locator('[role="dialog"] input').count() === 0, t)
t = await textVon(mu.seite.locator('[data-eltern="einwilligung-nein-hinweis"]'))
check('Dazu steht, was dann gilt: „nicht eingewilligt" — auch wenn jemand anderes eingewilligt hat',
  t === 'Dafür brauchen Sie weder Ihren Namen noch Ihr Kennwort. Für Anna gilt dann „nicht eingewilligt“ — auch wenn jemand anderes, der sorgeberechtigt ist, eingewilligt hat. Einwilligen können Sie später wieder.', t)
await mu.seite.locator('[data-eltern="einwilligung-zurueck"]').click().catch(() => {})
await formular(mu.seite, '1').waitFor({ timeout: 10000 }).catch(() => {})
check('„Zurück" führt wieder zum Text — gespeichert ist nichts', await formular(mu.seite, '1').count() === 1 && await zeilen(anna, t2) === '')
await waehle(mu.seite, 'nein')
status = await sendeAb(mu.seite)
t = await meldung(mu.seite)
check('Abgesendet: 201 — „Gespeichert: Sie willigen nicht ein. Für Anna gilt: nicht eingewilligt"',
  status === 201 && t === `Gespeichert: Sie willigen nicht ein. Für Anna gilt: nicht eingewilligt — „${T2}“.`, `${status} ${t}`)
t = `${await zeilen(anna, t2)} # ${zeig(ruempfe[ruempfe.length - 1])}`
check('Gespeichert ist ein Nein ohne Unterschrift — und hinausgegangen ist weder ein Name noch ein Kennwort',
  t === `Mutter nein ohne # ${zeig({ kindId: anna, themaId: t2, antwort: 'nein' })}`, t)
check('Bei Anna ist nichts mehr offen: kein gelber Kasten, oben steht Anna nicht mehr',
  await offene(mu.seite, anna).count() === 0 && await hinweisOben(mu.seite) === 'Die Einrichtung fragt nach Ihrer Einwilligung: für Ben (2 Themen), für Dora (2 Themen)', await hinweisOben(mu.seite))
t = await zeile(mu.seite, anna, t2)
check('Die Zeile dazu: „nicht eingewilligt" — „Sie willigen nicht ein — Ihre Antwort vom …"',
  t === `${T2} nicht eingewilligt Sie willigen nicht ein — Ihre Antwort vom ${HEUTE}. Ansehen oder ändern`
    && await textVon(beantwortet(mu.seite, anna).locator('summary')) === '2 Themen mit Antwort — ansehen oder ändern', t)
await oeffne(mu.seite, anna, t2)
t = await knoepfe(mu.seite)
check('Wer Nein gesagt hat, bekommt das Nein nicht noch einmal angeboten — nur „Einwilligen"', t === 'Einwilligen | Schließen', t)
await schliesse(mu.seite)

// ══ 4 · Widerrufen ═════════════════════════════════════════════════════════
console.log('\n=== 4 · Widerrufen ===')
await oeffne(mu.seite, anna, t1)
t = `${await knoepfe(mu.seite)} # ${await textVon(mu.seite.locator('[role="dialog"] [data-eltern="einwilligung-gilt"]'))}`
check('Wer eingewilligt hat, sieht das — und kann genau eines tun: „Einwilligung widerrufen"',
  t === `Einwilligung widerrufen | Schließen # Für Anna gilt im Augenblick: eingewilligt Sie haben am ${HEUTE} eingewilligt.`, t)
await waehle(mu.seite, 'widerrufen')
t = await wortlaut(mu.seite)
check('Der Satz dazu heißt Widerruf, nicht „willige nicht ein" — wieder ohne Namen und Kennwort',
  await titel(mu.seite) === 'Einwilligung widerrufen' && t === satzWiderruf('Anna', T1) && await mu.seite.locator('[role="dialog"] input').count() === 0
    && await textVon(senden) === 'Einwilligung widerrufen', t)
await bild(mu.seite, 'eltern-einwilligung-3-widerruf')
status = await sendeAb(mu.seite)
t = await meldung(mu.seite)
check('Abgesendet: 201 — „Ihr Widerruf ist gespeichert. Für Anna gilt ab jetzt: nicht eingewilligt"',
  status === 201 && t === `Ihr Widerruf ist gespeichert. Für Anna gilt ab jetzt: nicht eingewilligt — „${T1}“.`, `${status} ${t}`)
t = `${await zeilen(anna, t1)} # ${await beiDerLeitung(t1, anna)}`
check('Das Ja bleibt als Zeile stehen, der Widerruf kommt dazu — und die Leitung liest „Widerruf"',
  t === `Mutter ja name_kennwort | Mutter nein ohne # nein: ${MUTTER} nein (Widerruf)`, t)

// ══ 5 · Ein Nein genügt — auch das des anderen ═════════════════════════════
console.log('\n=== 5 · Ein Nein genügt — auch das des anderen ===')
t = await sende(vater, '/api/eltern/einwilligungen', 'POST', { kindId: anna, themaId: t1, antwort: 'nein' })
check('(Ausgangslage) Der Vater willigt für Anna in die Fotos nicht ein', t.status === 201, zeig(t))
await neuLaden(mu.seite)
t = await zeile(mu.seite, anna, t1)
check('Die Mutter sieht in der Zeile auch seine Antwort, mit dem Namen, unter dem die Einrichtung ihn führt',
  t === `${T1} nicht eingewilligt Sie willigen nicht ein — Ihre Antwort vom ${HEUTE}. ${VATER}: nicht eingewilligt · ${HEUTE} Ansehen oder ändern`, t)
await oeffne(mu.seite, anna, t1)
await waehle(mu.seite, 'ja')
t = await textVon(mu.seite.locator('[data-eltern="einwilligung-nein-anderer"]'))
check('Will sie wieder einwilligen, steht VOR der Unterschrift da, dass es am Stand nichts ändert',
  t === `${VATER} hat nicht eingewilligt. Solange das so ist, gilt für Anna „nicht eingewilligt“ — auch mit Ihrer Einwilligung.`, t)
await tippe(mu.seite, MUTTER, KENNWORT)
status = await sendeAb(mu.seite)
t = await meldung(mu.seite)
check('Und danach sagt die Seite es noch einmal: gespeichert — und trotzdem „nicht eingewilligt"',
  status === 201 && t === `Ihre Einwilligung ist gespeichert. Für Anna gilt „${T1}“ trotzdem als nicht eingewilligt: Jemand anderes, der sorgeberechtigt ist, hat nicht eingewilligt.`, `${status} ${t}`)
t = await zeile(mu.seite, anna, t1)
check('Die Zeile: „nicht eingewilligt", obwohl darunter „Sie haben am … eingewilligt." steht — mit der Antwort des Vaters als Grund',
  t === `${T1} nicht eingewilligt Sie haben am ${HEUTE} eingewilligt. ${VATER}: nicht eingewilligt · ${HEUTE} Ansehen oder ändern`, t)

const va = await sitzung(MAIL.vater, RECHNER, 'vater')
check('Der Vater sieht nur Anna', await va.seite.locator('[data-eltern-kind]').count() === 1 && await karte(va.seite, anna).count() === 1)
check('Bei ihm ist nichts offen: Zur Sonnencreme hat die Mutter geantwortet — kein gelber Kasten, kein Hinweis oben',
  await offene(va.seite, anna).count() === 0 && await va.seite.locator('[data-eltern="einwilligungen-hinweis"]').count() === 0)
t = await zeile(va.seite, anna, t2)
check('Die Sonnencreme steht bei ihm unter „mit Antwort": „Sie haben noch nicht geantwortet." — und die Antwort der Mutter',
  t === `${T2} nicht eingewilligt Sie haben noch nicht geantwortet. ${MUTTER}: nicht eingewilligt · ${HEUTE} Ansehen oder ändern`, t)
await oeffne(va.seite, anna, t2)
t = await knoepfe(va.seite)
check('Antworten kann er trotzdem — ihm stehen beide Wege offen', t === 'Einwilligen | Nicht einwilligen | Schließen', t)
t = await lageWennSteht(va.seite)
check('Am Rechner steht das Fenster ganz im Bild', lageGut(t), zeig(t))
await schliesse(va.seite)
await va.ctx.close()

// ══ 6 · Unterschrieben wird, was gelesen wurde ═════════════════════════════
console.log('\n=== 6 · Unterschrieben wird, was gelesen wurde ===')
const t3 = await themaAnlegen(T3, T3_ALT), t4 = await themaAnlegen(T4, T4_ALT)
await neuLaden(mu.seite)
await oeffne(mu.seite, ben, t3)
await waehle(mu.seite, 'ja')
await tippe(mu.seite, MUTTER, KENNWORT)
check('(Ausgangslage) Die Mutter hat für Ben den Satz zu den Zecken vor sich, mit dem alten Text, und Namen und Kennwort getippt',
  await wortlaut(mu.seite) === satzJa('Ben', T3, T3_ALT) && await senden.isEnabled().catch(() => false))
const alteFassung = await fassungVon(ben, t3)
t = await sende(leitung, `/api/kita/einwilligungen/${t3}`, 'PATCH', { text: T3_NEU })
check('(Ausgangslage) Die Leitung ändert inzwischen den Text — geantwortet hat ja noch niemand', t.status === 200, zeig(t))
check('Solange die Seite nicht neu geladen hat, steht im Fenster der Text, der gelesen wurde',
  await wortlaut(mu.seite) === satzJa('Ben', T3, T3_ALT))
const neuGelesen = await zurueckInDerApp(mu.seite)
t = await textVon(mu.seite.locator('[data-eltern="einwilligung-geaendert"]'))
check('Die Seite lädt neu (zurück in der App): Das Fenster tauscht den Text NICHT unter dem Namen aus — es sagt, dass die Einrichtung das Thema geändert hat',
  neuGelesen && await formular(mu.seite, 'geaendert').count() === 1
    && t === 'Die Einrichtung hat dieses Thema inzwischen geändert. Bitte lesen Sie es noch einmal — eingewilligt ist noch nicht.', t)
check('Absenden lässt sich in diesem Zustand nichts: kein Feld, kein Knopf zum Einwilligen — nur „Neuen Text anzeigen" und „Schließen"',
  await mu.seite.locator('[role="dialog"] input').count() === 0 && await senden.count() === 0
    && await knoepfe(mu.seite) === 'Neuen Text anzeigen | Schließen', await knoepfe(mu.seite))
await bild(mu.seite, 'eltern-einwilligung-4-geaendert')
await mu.seite.locator('[data-eltern="einwilligung-neuer-text"]').click().catch(() => {})
await formular(mu.seite, '1').waitFor({ timeout: 10000 }).catch(() => {})
t = await wortgetreu(mu.seite.locator('[data-eltern="einwilligung-text"]'))
check('„Neuen Text anzeigen" führt zurück zum Lesen: der neue Text, und darüber „Das ist der neue Text der Einrichtung."',
  t === T3_NEU && await textVon(mu.seite.locator('[data-eltern="einwilligung-neu-gezeigt"]')) === 'Das ist der neue Text der Einrichtung.', t)
await waehle(mu.seite, 'ja')
check('Im Satz steht jetzt der neue Text — und Name und Kennwort sind leer: Sie standen unter einem anderen Satz',
  await wortlaut(mu.seite) === satzJa('Ben', T3, T3_NEU)
    && await feld(mu.seite, 'einwilligung-name').inputValue().catch(() => 'x') === '' && await feld(mu.seite, 'einwilligung-passwort').inputValue().catch(() => 'x') === '')
await tippe(mu.seite, MUTTER, KENNWORT)
status = await sendeAb(mu.seite)
t = ruempfe[ruempfe.length - 1]
check('Unterschrieben: 201 — mitgegangen ist die Fassung des NEUEN Textes, nicht die des alten',
  status === 201 && !!alteFassung && t?.fassung !== alteFassung && t?.fassung === await fassungVon(ben, t3) && await zeilen(ben, t3) === 'Mutter ja name_kennwort', `${status} ${zeig(t)}`)

// Derselbe Fall OHNE Nachladen: Dann sagt es erst der Server.
// Mit einem FALSCHEN Kennwort: Nur so zeigt sich, dass der Server die Fassung VOR dem Kennwort ansieht.
await oeffne(mu.seite, ben, t4)
await waehle(mu.seite, 'ja')
await tippe(mu.seite, MUTTER, 'Falsch1234!')
t = await sende(leitung, `/api/kita/einwilligungen/${t4}`, 'PATCH', { text: T4_NEU })
check('(Ausgangslage) Die Leitung ändert den Text zum Ausflug — die Seite der Mutter lädt diesmal NICHT neu', t.status === 200 && await wortlaut(mu.seite) === satzJa('Ben', T4, T4_ALT), zeig(t))
status = await sendeAb(mu.seite)
await mu.seite.locator('[data-eltern="einwilligung-neuer-text"]').waitFor({ timeout: 10000 }).catch(() => {})
t = await textVon(mu.seite.locator('[data-eltern="einwilligung-geaendert"]'))
check('Sie unterschreibt den alten Satz, mit einem falschen Kennwort: 409, nicht 401 — gespeichert ist nichts, es kostet keinen Fehlversuch, und das Fenster sagt, warum',
  status === 409 && await zeilen(ben, t4) === '' && await fehlversuche() === 0
    && t === 'Die Einrichtung hat dieses Thema inzwischen geändert. Bitte lesen Sie es noch einmal — eingewilligt ist noch nicht.', `${status} ${t}`)
check('Die Seite hat von selbst neu geladen: „Neuen Text anzeigen" steht da',
  await mu.seite.locator('[data-eltern="einwilligung-neuer-text"]').count() === 1)
await mu.seite.locator('[data-eltern="einwilligung-neuer-text"]').click().catch(() => {})
await formular(mu.seite, '1').waitFor({ timeout: 10000 }).catch(() => {})
await waehle(mu.seite, 'ja')
check('Danach steht der neue Text im Satz, und Name und Kennwort sind leer',
  await wortlaut(mu.seite) === satzJa('Ben', T4, T4_NEU)
    && await feld(mu.seite, 'einwilligung-name').inputValue().catch(() => 'x') === '' && await feld(mu.seite, 'einwilligung-passwort').inputValue().catch(() => 'x') === '')

// Und wenn die Einrichtung das Thema inzwischen BEENDET? Wieder mit falschem Kennwort — aus demselben Grund.
await tippe(mu.seite, MUTTER, 'Falsch1234!')
t = await sende(leitung, `/api/kita/einwilligungen/${t4}`, 'PATCH', { aktion: 'beenden' })
check('(Ausgangslage) Die Leitung beendet das Thema zum Ausflug, während das Fenster offen ist', t.status === 200, zeig(t))
status = await sendeAb(mu.seite)
await formular(mu.seite, 'vorbei').waitFor({ timeout: 10000 }).catch(() => {})
t = await textVon(mu.seite.locator('[data-eltern="einwilligung-vorbei"]'))
check('Die Mutter unterschreibt trotzdem: 409, kein Fehlversuch — der Satz des Servers steht da, und es bleibt nur „Schließen"',
  status === 409 && t === 'Zu diesem Thema wird nicht mehr gefragt — es ist beendet.' && await knoepfe(mu.seite) === 'Schließen'
    && await zeilen(ben, t4) === '' && await fehlversuche() === 0, `${status} ${t}`)
await schliesse(mu.seite)
t = (await offeneTitel(mu.seite, ben)).join(' # ')
check('Nach dem Schließen steht der Ausflug bei Ben nicht mehr da — offen sind die Fotos und die Sonnencreme',
  t === `${T1} Lesen und antworten # ${T2} Lesen und antworten`, t)

// ══ 7 · Ohne Namen am Zugang ═══════════════════════════════════════════════
console.log('\n=== 7 · Ohne Namen am Zugang ===')
await oeffne(mu.seite, dora, t1)
await waehle(mu.seite, 'ja')
t = await textVon(mu.seite.locator('[data-eltern="einwilligung-kein-name"]'))
check('Für Dora ist am Zugang kein Name lesbar: Der Satz steht da, aber kein Feld — „damit lässt sich nicht unterschreiben. Bitte sprechen Sie die Einrichtung an."',
  await wortlaut(mu.seite) === satzJa('Dora', T1, T1_TEXT) && await mu.seite.locator('[role="dialog"] input').count() === 0 && await senden.isDisabled().catch(() => false)
    && t === 'Für diesen Zugang ist kein Name eingetragen — damit lässt sich nicht unterschreiben. Bitte sprechen Sie die Einrichtung an.', t)
await mu.seite.locator('[data-eltern="einwilligung-zurueck"]').click().catch(() => {})
await formular(mu.seite, '1').waitFor({ timeout: 10000 }).catch(() => {})
await waehle(mu.seite, 'nein')
status = await sendeAb(mu.seite)
t = await meldung(mu.seite)
check('Nicht einwilligen geht auch so — das Nein braucht keinen Namen',
  status === 201 && t === `Gespeichert: Sie willigen nicht ein. Für Dora gilt: nicht eingewilligt — „${T1}“.` && await zeilen(dora, t1) === 'Mutter nein ohne', `${status} ${t}`)

// ══ 8 · Kein Netz ══════════════════════════════════════════════════════════
console.log('\n=== 8 · Kein Netz ===')
await oeffne(mu.seite, ben, t1)
await waehle(mu.seite, 'ja')
await tippe(mu.seite, MUTTER, KENNWORT)
await mu.ctx.setOffline(true)
await mu.seite.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')) })
await mu.seite.waitForTimeout(3500)
check('Ohne Netz neu geladen: Das Fenster steht noch da, mit dem Namen — die Ansicht „kein Netz" hat es NICHT abgeräumt',
  await formular(mu.seite, '2').count() === 1 && await feld(mu.seite, 'einwilligung-name').inputValue().catch(() => '') === MUTTER
    && await mu.seite.locator('[data-eltern="ohne-netz"]').count() === 0)
await senden.click().catch(() => {})
await mu.seite.locator('[data-eltern="einwilligung-fehler"]').waitFor({ timeout: 10000 }).catch(() => {})
t = await fehler(mu.seite)
check('Absenden ohne Netz: „Kein Netz — Ihre Antwort ist NICHT gespeichert. …" — gespeichert ist nichts, und der Name steht noch im Feld',
  t === 'Kein Netz — Ihre Antwort ist NICHT gespeichert. Bitte versuchen Sie es noch einmal, sobald Sie wieder Netz haben.'
    && await zeilen(ben, t1) === '' && await feld(mu.seite, 'einwilligung-name').inputValue().catch(() => '') === MUTTER, t)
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
await mu.seite.evaluate(() => { window.dispatchEvent(new Event('online')) })
await mu.seite.waitForSelector('[data-eltern="kinder"]', { timeout: 20000 }).catch(() => {})
await mu.seite.waitForTimeout(800)
check('Mit Netz steht die Seite wieder da, mit Bens zwei offenen Fragen',
  (await offeneTitel(mu.seite, ben)).length === 2, (await offeneTitel(mu.seite, ben)).join(' # '))

// ══ 9 · Am Telefon ═════════════════════════════════════════════════════════
console.log('\n=== 9 · Am Telefon ===')
check('Die Seite ist nicht breiter als das Telefon', await ueberbreit(mu.seite) <= 0, String(await ueberbreit(mu.seite)))
t = await mu.seite.locator('[data-eltern="einwilligung-oeffnen"]').evaluateAll(l => l.filter(k => k.offsetParent !== null).map(k => Math.round(k.getBoundingClientRect().height)))
check('Jedes Thema, das sich öffnen lässt, ist mindestens 44 Pixel hoch — auch für einen Daumen', t.length >= 4 && t.every(h => h >= 44), t.join())
check('Im Abschnitt hebt sich jede Schrift auf einem Knopf vom Grund ab', (await unlesbar(mu.seite, '[data-eltern="einwilligungen"]')).length === 0,
  (await unlesbar(mu.seite, '[data-eltern="einwilligungen"]')).join(' · '))
await bild(mu.seite, 'eltern-einwilligung-5-telefon')
await oeffne(mu.seite, ben, t1)
t = await lageWennSteht(mu.seite)
check('Das Fenster zum Lesen steht ganz im Bild, und nichts ragt über seinen Rand', lageGut(t), zeig(t))
await waehle(mu.seite, 'ja')
t = await lageWennSteht(mu.seite)
const schrift = await mu.seite.locator('[role="dialog"] input').evaluateAll(l => l.map(f => parseFloat(getComputedStyle(f).fontSize)))
check('Das Fenster zum Unterschreiben auch — und die Schrift in den Feldern hat 16 Pixel (darunter zoomt ein iPhone hinein)',
  lageGut(t) && schrift.length === 2 && schrift.every(s => s >= 16), `${zeig(t)} ${schrift.join()}`)
check('Auch im Fenster hebt sich jede Schrift auf einem Knopf vom Grund ab', (await unlesbar(mu.seite, '[role="dialog"]')).length === 0,
  (await unlesbar(mu.seite, '[role="dialog"]')).join(' · '))
await schliesse(mu.seite)
await mu.ctx.close()

// ══ 10 · Ein Funkloch im falschen Augenblick ═══════════════════════════════
console.log('\n=== 10 · Ein Funkloch im falschen Augenblick ===')
// Ohne den Dienst im Browser: Nur so fängt die Prüfung die Anfragen der Seite selbst ab.
const fu = await sitzung(MAIL.mutter, { ...TELEFON, serviceWorkers: 'block' }, 'funkloch')

// (a) Die Antwort des Servers lässt auf sich warten.
let haelt = true
await fu.seite.route('**/api/eltern/einwilligungen', async route => {
  if (route.request().method() !== 'POST' || !haelt) { await route.continue(); return }
  await new Promise(f => setTimeout(f, 2500))
  await route.continue()
})
await oeffne(fu.seite, ben, t2)
await waehle(fu.seite, 'nein')
const spaet = fu.seite.waitForResponse(r => new URL(r.url()).pathname === '/api/eltern/einwilligungen' && r.request().method() === 'POST', { timeout: 15000 }).then(r => r.status(), () => 0)
await fu.seite.locator('[data-eltern="einwilligung-senden"]').click().catch(() => {})
await fu.seite.waitForTimeout(600)
t = `${await textVon(fu.seite.locator('[data-eltern="einwilligung-senden"]'))} | ${await fu.seite.locator('[data-eltern="einwilligung-zurueck"]').isDisabled().catch(() => false)} | ${await fu.seite.locator('[role="dialog"] button', { hasText: 'Abbrechen' }).isDisabled().catch(() => false)}`
check('Während die Antwort unterwegs ist: „Wird gespeichert …", und „Zurück" und „Abbrechen" sind gesperrt', t === 'Wird gespeichert … | true | true', t)
await fu.seite.locator('[role="dialog"] button[aria-label="Schließen"]').click().catch(() => {})
await fu.seite.waitForTimeout(300)
check('Auch das Kreuz oben schließt jetzt nicht — wer es antippt, soll nicht glauben, er habe abgebrochen',
  await fu.seite.locator('[role="dialog"]').count() === 1)
status = await spaet
await fu.seite.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 10000 }).catch(() => {})
check('Kommt die Antwort, geht das Fenster zu, und die Meldung steht da',
  status === 201 && await fu.seite.locator('[role="dialog"]').count() === 0
    && await meldung(fu.seite) === `Gespeichert: Sie willigen nicht ein. Für Ben gilt: nicht eingewilligt — „${T2}“.`, `${status} ${await meldung(fu.seite)}`)
haelt = false
await fu.seite.unroute('**/api/eltern/einwilligungen')

// (b) Die Anfrage kommt an, die Antwort nicht.
await fu.seite.route('**/api/eltern/einwilligungen', async route => {
  if (route.request().method() !== 'POST') { await route.continue(); return }
  await route.fetch().catch(() => {})
  await route.abort('connectionreset')
})
await oeffne(fu.seite, ben, t1)
await waehle(fu.seite, 'ja')
await tippe(fu.seite, MUTTER, KENNWORT)
await fu.seite.locator('[data-eltern="einwilligung-senden"]').click().catch(() => {})
await fu.seite.locator('[data-eltern="einwilligung-fehler"]').waitFor({ timeout: 15000 }).catch(() => {})
t = await fehler(fu.seite)
check('Die Anfrage geht hinaus, die Antwort kommt nicht: Die Seite sagt NICHT „nicht gespeichert", sondern dass es nicht feststeht — und woran man es sieht',
  t === 'Keine Antwort — ob Ihre Antwort angekommen ist, steht nicht fest. Schließen Sie dieses Fenster und laden Sie die Seite neu: Steht dort Ihre Antwort, ist sie angekommen.', t)
check('Angekommen ist sie: Das Ja für Ben ist gespeichert', await zeilen(ben, t1) === 'Mutter ja name_kennwort', await zeilen(ben, t1))
await fu.seite.unroute('**/api/eltern/einwilligungen')
await schliesse(fu.seite)
t = await zeile(fu.seite, ben, t1)
check('Nach dem Schließen lädt die Seite neu — und die Antwort steht da, wie der Satz es angekündigt hat',
  t === `${T1} eingewilligt Sie haben am ${HEUTE} eingewilligt. Ansehen oder ändern`, t)

// (c) Die Einwilligungen lassen sich nicht laden, alles andere schon.
await fu.seite.route('**/api/eltern/einwilligungen', async route => {
  if (route.request().method() !== 'GET') { await route.continue(); return }
  await route.abort('connectionreset')
})
await fu.seite.locator('button[aria-label="Neu laden"]').click().catch(() => {})
await fu.seite.locator('[data-eltern="einwilligungen-ohne-stand"]').first().waitFor({ timeout: 15000 }).catch(() => {})
t = await textVon(fu.seite.locator('[data-eltern="einwilligungen-ohne-stand"]').first())
check('Lassen sich nur die Einwilligungen nicht laden, steht das bei jedem Kind — nicht „nichts", als fragte die Einrichtung nach nichts',
  await fu.seite.locator('[data-eltern-kind]').count() === 3 && await fu.seite.locator('[data-eltern="einwilligungen-ohne-stand"]').count() === 3
    && t === 'Ob die Einrichtung nach einer Einwilligung fragt, ließ sich gerade nicht laden — bitte laden Sie die Seite neu.', t)
check('Antworten lässt sich dann nichts, und oben steht kein Hinweis',
  await fu.seite.locator('[data-eltern="einwilligung-oeffnen"]').count() === 0 && await fu.seite.locator('[data-eltern="einwilligungen-hinweis"]').count() === 0)
await fu.seite.unroute('**/api/eltern/einwilligungen')
await neuLaden(fu.seite)
check('Mit dem nächsten Laden steht wieder alles da', await fu.seite.locator('[data-eltern="einwilligungen-ohne-stand"]').count() === 0
  && await fu.seite.locator('[data-eltern="einwilligungen"]').count() === 3)

// (c2) Dieselbe Störung, WÄHREND ein Fenster offen ist: Nur die Anfrage zu den Einwilligungen scheitert, die
// anderen beiden kommen an. Die Seite hat dann frische Kinder, aber keine Einwilligungen — räumte sie die ab,
// verlöre das Fenster sein Kind und ginge zu, mit dem getippten Namen. (Der Fall fehlte zuerst: Die Gegenprobe
// R34 wurde nicht gefunden, weil „ohne Netz" ALLE drei Anfragen scheitern lässt und die Seite dann schon früher
// aufhört.)
await oeffne(fu.seite, ben, t2)
await waehle(fu.seite, 'ja')
await tippe(fu.seite, MUTTER, KENNWORT)
await fu.seite.route('**/api/eltern/einwilligungen', async route => {
  if (route.request().method() !== 'GET') { await route.continue(); return }
  await route.abort('connectionreset')
})
const kinderDa = fu.seite.waitForResponse(r => new URL(r.url()).pathname === '/api/eltern/kinder' && r.ok(), { timeout: 15000 }).then(() => true, () => false)
await fu.seite.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')) })
const kinderGeladen = await kinderDa
await fu.seite.waitForTimeout(1200)
check('Scheitert beim Nachladen NUR die Anfrage zu den Einwilligungen, während das Fenster offen ist: Es steht noch da, mit dem Namen',
  kinderGeladen && await formular(fu.seite, '2').count() === 1 && await feld(fu.seite, 'einwilligung-name').inputValue().catch(() => '') === MUTTER, `${kinderGeladen}`)
await fu.seite.unroute('**/api/eltern/einwilligungen')
await schliesse(fu.seite)
check('Nach dem Schließen lädt die Seite neu — bei jedem Kind steht der Abschnitt wieder da',
  await fu.seite.locator('[data-eltern="einwilligungen"]').count() === 3 && await fu.seite.locator('[data-eltern="einwilligungen-ohne-stand"]').count() === 0)

// (d) Die Einrichtung beendet ein Thema, während das Fenster zum Lesen offen ist — und die Seite lädt neu.
await oeffne(fu.seite, dora, t2)
t = await sende(leitung, `/api/kita/einwilligungen/${t2}`, 'PATCH', { aktion: 'beenden' })
check('(Ausgangslage) Die Leitung beendet die Sonnencreme, während die Mutter sie für Dora liest', t.status === 200 && await formular(fu.seite, '1').count() === 1, zeig(t))
await zurueckInDerApp(fu.seite)
t = await textVon(fu.seite.locator('[data-eltern="einwilligung-vorbei"]'))
check('Die Seite lädt neu: Im Fenster steht „Zu diesem Thema fragt die Einrichtung nicht mehr." — und nur noch „Schließen"',
  t === 'Zu diesem Thema fragt die Einrichtung nicht mehr.' && await knoepfe(fu.seite) === 'Schließen', t)
await schliesse(fu.seite)
check('Bei keinem Kind steht die Sonnencreme noch da — ein beendetes Thema verschwindet bei den Eltern',
  await fu.seite.locator(`[data-eltern="einwilligung-oeffnen"][data-thema="${t2}"]`).count() === 0)
await fu.ctx.close()

// ══ Schluss ════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
check('Keine Seite hat einen Fehler geworfen', ausnahmen.length === 0, ausnahmen.join(' · '))
check('React hat nichts beanstandet (doppelte Schlüssel, falsch geschachtelte Elemente)', warnungen.length === 0, warnungen.join(' · '))
// Ohne Netz antwortet, wo es ihn gibt, der Service Worker mit 503 — das ist keine Antwort des Servers.
t = `${gesendet.mutter.filter(x => !x.endsWith(' 503')).join()} # ${gesendet.funkloch.join()} # ${gesendet.vater.join()}`
check('Von der Seite der Mutter ist genau das hinausgegangen: zwei abgewiesene Unterschriften, vier Antworten, die Einwilligung nach dem geänderten Text, zwei 409 und Doras Nein — aus dem zweiten Fenster eine Antwort; vom Vater nichts',
  t === 'POST 400,POST 401,POST 201,POST 201,POST 201,POST 201,POST 201,POST 409,POST 409,POST 201 # POST 201 # ', t)
const protokoll = userId => prisma.auditLog.count({ where: { userId, entityType: 'KindEinwilligung', action: 'create' } })
t = `${await protokoll(uMutter.id)}/${await protokoll(uVater.id)}`
check('Im Protokoll: acht Antworten der Mutter (sieben über die Seite, eine davon ohne dass die Antwort ankam — und eine, die nur die Prüfung zum Vergleich schickte, wurde abgewiesen) und eine des Vaters', t === '8/1', t)
await browser.close()
await endzustand()
check('Endzustand: Edition aus, kein Thema, keine Antwort, kein Haus, kein Kind, kein Konto dieser Prüfung — und kein Fehlversuch bleibt liegen',
  !(await prisma.customer.findUnique({ where: { id: A } }))?.kitaEdition && await prisma.kitaEinwilligungsthema.count({ where: { locationId: H1 } }) === 0
    && await prisma.kindEinwilligung.count({ where: { userId: { in: [uMutter.id, uVater.id] } } }) === 0
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { locationId: H1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && await prisma.anmeldeversuch.count({ where: { OR: [{ kennung: { in: Object.values(MAIL) } }, { createdAt: { gte: START } }] } }) === 0)

const fails = fail
console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
