// §396 Kita-Edition, Stufe 11: Vorfälle und Erste Hilfe — die Seite in der
// Gruppenliste, im Browser.
//
//     KITA_BILDER=/tmp/bilder node --env-file=.env pruefungen/browser/kita-verbandbuch.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `az-kita-vorfall` ZEIGT
// Wer festhalten, lesen, ergänzen und zurückziehen darf, beweist
// `az-kita-vorfall.mjs` an der Schnittstelle. Hier geht es um das, was ein
// Mensch davon sieht und antippt:
//
//   • Im Blatt eines Kindes: „Erste Hilfe festhalten" — ein Formular, das
//     nichts rät (keine Vorauswahl beim Arzt), den Fehler am Feld zeigt,
//     BEVOR etwas hinausgeht, und bei „Arzt: ja" die Erinnerung an die
//     Unfallanzeige stehen lässt, bis jemand „Verstanden" tippt.
//   • In der Liste: An der Zeile des Kindes steht, DASS heute Erste Hilfe
//     geleistet wurde — nicht, was geschah. Auf dem Knopf „Verbandbuch" steht,
//     bei wie vielen Kindern.
//   • Hinter dem Knopf: der Inhalt, nachtragen, „Die Eltern sind informiert",
//     zurückziehen mit Begründung. Die Liste selbst fragt nie nach dem
//     Verbandbuch — nur wer es öffnet oder darin handelt.
//   • Am Tablet der Gruppe dasselbe, über das Gerät; die Kollegin kann
//     nachtragen, aber nicht zurückziehen.
//   • Eine zweite offene Liste erfährt von selbst, dass etwas festgehalten
//     wurde (über den Stand der Liste, §359).
//
//   • In der Kinderakte (§397) sieht die Leitung alles zu einem Kind — und
//     trägt für einen vergangenen Tag nach.
//
//   • Das Verbandbuch eines Hauses (§398): Bei den Nachweisen steht nur der
//     Verweis; das Blatt für sich zeigt alle Einträge eines Jahres, den
//     ältesten zuerst, und passt im Druck auf eine Seite.
//
// WAS HIER NICHT GEPRÜFT IST
// Ein echtes Telefon oder Tablet, und ein echter Drucker: Gemessen wird das
// Druckbild, das der Browser erzeugt.
//
// Drei Fenster: das Telefon der Fachkraft (schmal, mit gestellter Uhr), das
// Tablet der Gruppe und der Rechner der Leitung. Bilder: mit
// KITA_BILDER=<Ordner>.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { BASIS, pruefer, login, hole, sende, tageslaufAbwarten } from '../helfer.mjs'

const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()
const { check, bilanz } = pruefer()

const A = 'demo-kunde-kita2'
const H1 = 'vb-browser-haus'
const G1 = 'vb-browser-gruppe'
const F1 = 'vb-browser-kraft1', F2 = 'vb-browser-kraft2'
const SCHICHT = 'vb-browser-schicht'
const MARKE = 'vb-browser'
const NACHNAME = 'Verbandkind'
const MAIL = { leitung: 'vb-browser-leitung@pruefung.test', f1: 'vb-browser-f1@pruefung.test', f2: 'vb-browser-f2@pruefung.test' }
const PIN2 = '3691'
const KEKS = 'okun_geraet', KOPF = 'x-kita-geraet'
const VORFAELLE = '/api/kita/vorfaelle'
const HALBE_MINUTE = 31_000

const zeig = antwort => `HTTP ${antwort?.status} ${JSON.stringify(antwort?.body ?? null).slice(0, 200)}`
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const warte = ms => new Promise(f => setTimeout(f, ms))
const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => {
  const x = ((m % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
const dienstUmJetzt = jetzt => {
  const j = min(jetzt)
  return { startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120) }
}

let browser = null

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { OR: [{ locationId: H1 }, { customerId: A, nachname: NACHNAME }] }, select: { id: true },
  })).map(k => k.id)
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaGeraet.deleteMany({ where: { OR: [{ locationId: H1 }, { bezeichnung: { startsWith: MARKE } }] } })
  await prisma.kitaPin.deleteMany({ where: { employeeId: { in: [F1, F2] } } })
  for (const modell of ['kindVorfallNachtrag', 'kindVorfall', 'kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { OR: [{ unitId: G1 }, { userId: { in: konten } }] } })
  for (const modell of ['kitaGruppenbestaetigung', 'kitaTagesbelegung', 'kitaBesetzungstag', 'kitaStandort']) {
    await prisma[modell].deleteMany({ where: { locationId: H1 } })
  }
  await prisma.timeLog.deleteMany({ where: { employeeId: { in: [F1, F2] } } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: { in: [F1, F2] } } })
  await prisma.shift.deleteMany({ where: { id: SCHICHT } })
  await prisma.planningUnit.deleteMany({ where: { id: G1 } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: { in: [F1, F2] } } })
  await prisma.location.deleteMany({ where: { id: H1 } })
}
async function endzustand() {
  if (browser) await browser.close().catch(() => {})
  browser = null
  await wegraeumen()
  await prisma.customer.updateMany({ where: { id: A }, data: { kitaEdition: false } })
}
for (const ereignis of ['uncaughtException', 'unhandledRejection']) {
  process.on(ereignis, async fehler => {
    console.error('✗ Die Prüfung ist abgebrochen:', fehler)
    await endzustand().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    process.exit(1)
  })
}

// ── Eigene Ausgangslage ─────────────────────────────────────────────────────
await wegraeumen()
await prisma.customer.updateMany({ where: { id: A }, data: { kitaEdition: false } })
const hash = await bcrypt.hash('Test1234!', 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Verbandbuch', address: 'Prüfweg 29', city: 'Berlin', state: 'BE', adminId: MARKE } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Verbandgruppe Igel', type: 'gruppe', sortOrder: 1 } })
// In diesem Haus wird niemand von selbst fällig — sonst hinge die Liste an der Tageszeit.
await prisma.kitaStandort.create({ data: { locationId: H1, customerId: A, nichtErschienenAn: false } })
await prisma.shift.create({ data: { id: SCHICHT, locationId: H1, name: 'Verbandbrowser', type: 'frueh', startTime: '07:00', endTime: '15:00', color: '#0f766e', bgColor: '#ccfbf1', minStaff: 0 } })
for (const [id, name] of [[F1, 'Greta Fachkraft'], [F2, 'Hakan Kollege']]) {
  await prisma.employee.create({
    data: { id, name, email: `${id}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
  })
}
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Verband Leitung', 'admin', { locationId: H1 })
const uF1 = await konto(MAIL.f1, 'Greta Fachkraft', 'employee', { employeeId: F1, locationId: H1 })
const uF2 = await konto(MAIL.f2, 'Hakan Kollege', 'employee', { employeeId: F2, locationId: H1 })

const okun = await login('okun@okun.de')
const leitung = await login(MAIL.leitung)
const f1 = await login(MAIL.f1), f2 = await login(MAIL.f2)
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })

let r, a
console.log('=== 0. Ausgangslage ===')
const uebersicht = await hole(leitung, '/api/kita/uebersicht')
const heute = uebersicht.body.tag, jetzt = uebersicht.body.jetzt
check('Die Edition ist an, der Server nennt den Tag und die Uhrzeit des Betriebs',
  /^\d{4}-\d{2}-\d{2}$/.test(heute ?? '') && /^\d{2}:\d{2}$/.test(jetzt ?? ''), `${heute} ${jetzt}`)
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung', await tageslaufAbwarten(prisma, A, heute))

const AB = tagPlus(heute, -400), GESTERN = tagPlus(heute, -1)
const tagLang = tag => `${tag.slice(8, 10)}.${tag.slice(5, 7)}.${tag.slice(0, 4)}`
const kind = async vorname => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname: NACHNAME, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId: G1, von: AB } })
  return k.id
}
const anni = await kind('Anni'), bodo = await kind('Bodo'), cleo = await kind('Cleo')
await prisma.scheduleEntry.create({ data: { employeeId: F1, shiftId: SCHICHT, date: heute, locationId: H1, gruppe: G1, ...dienstUmJetzt(jetzt) } })
await prisma.timeLog.create({ data: { employeeId: F1, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })

const zeilen = kindId => prisma.kindVorfall.findMany({ where: { kindId }, orderBy: { eingetragenAm: 'asc' } })
const spur = (userId, mehr = {}) => prisma.kitaZugriff.count({ where: { userId, art: 'vorfaelle', ...mehr } })

// ══ Die Fenster ════════════════════════════════════════════════════════════
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const SCHARF = BILDER ? 2 : 1
const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: SCHARF, hasTouch: true, isMobile: true, locale: 'de-DE', serviceWorkers: 'block' }
const TABLET = { viewport: { width: 820, height: 1180 }, deviceScaleFactor: SCHARF, hasTouch: true, locale: 'de-DE', serviceWorkers: 'block' }

const seitenfehler = []
async function fenster(name, art, keks, mitUhr) {
  const ctx = await browser.newContext(art)
  ctx.setDefaultTimeout(12000)
  ctx.setDefaultNavigationTimeout(90000)   // ein kalter Entwicklungsserver übersetzt die Seite erst
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('okun_whats_new_v2_location_model', '1')
      for (const rolle of ['employee', 'admin', 'company', 'okun']) localStorage.setItem(`okun_tour_done_v6:${rolle}`, '1')
    } catch { /* kein Speicher in diesem Dokument */ }
  })
  await ctx.addCookies(keks.split('; ').map(k => ({ name: k.slice(0, k.indexOf('=')), value: k.slice(k.indexOf('=') + 1), url: BASIS })))
  const seite = await ctx.newPage()
  if (mitUhr) await seite.clock.install()
  const f = { name, ctx, seite, anfragen: [] }
  const eigen = url => { const p = new URL(url).pathname; return p.startsWith('/api/kita/') || p === '/api/geraet' || p.startsWith('/api/geraet/') }
  const laufend = new Set()
  seite.on('request', q => {
    if (!eigen(q.url())) return
    laufend.add(q)
    f.anfragen.push({ pfad: new URL(q.url()).pathname, frage: new URL(q.url()).search, methode: q.method(), kopf: q.headers()[KOPF] ?? null, rumpf: q.postData() })
  })
  seite.on('requestfinished', q => laufend.delete(q))
  seite.on('requestfailed', q => laufend.delete(q))
  seite.on('framenavigated', fr => { if (fr === seite.mainFrame()) laufend.clear() })
  seite.on('pageerror', e => seitenfehler.push(`${name}: ${String(e).slice(0, 200)}`))

  f.ruhe = async (dauer = 4) => {
    let still = 0
    for (let n = 0; n < 150 && still < dauer; n++) {
      still = laufend.size === 0 ? still + 1 : 0
      if (still < dauer) await warte(100)
    }
    if (still < dauer) throw new Error(`${name}: Es kehrt keine Ruhe ein: ${[...laufend].map(q => `${q.method()} ${new URL(q.url()).pathname}`).join(', ')}`)
  }
  f.da = (auswahl, ms = 15000) => seite.waitForSelector(auswahl, { timeout: ms }).then(() => true, () => false)
  f.fort = (auswahl, ms = 8000) => seite.waitForSelector(auswahl, { state: 'detached', timeout: ms }).then(() => true, () => false)
  f.text = async auswahl => (await seite.locator(auswahl).count()) ? (await seite.locator(auswahl).first().innerText()).replace(/\s+/g, ' ').trim() : ''
  f.anzahl = auswahl => seite.locator(auswahl).count()
  /**
   * Wartet, bis der Text dasteht, und gibt zurück, was am Ende dastand. Nach einem Tipp zeichnet die Seite erst
   * einen Augenblick später neu — wer sofort liest, liest manchmal noch das Alte. (In der ersten Fassung lasen
   * fünf Checks sofort; vier Läufe waren grün, der fünfte rot. Gemerkt am unveränderten Lauf vor einer Runde.)
   */
  f.wirdText = async (auswahl, erwartet, ms = 8000) => {
    const passt = text => (typeof erwartet === 'string' ? text === erwartet : erwartet(text))
    const ende = Date.now() + ms
    let text = await f.text(auswahl)
    while (!passt(text) && Date.now() < ende) {
      await warte(100)
      text = await f.text(auswahl)
    }
    return text
  }
  f.gingen = (pfad, methode) => f.anfragen.filter(q => q.pfad === pfad && q.methode === methode)
  /** Tippt und wartet auf die Antwort der genannten Schnittstelle. */
  f.antwortAuf = async (pfad, methode, tun, ms = 15000) => {
    await f.ruhe(1)
    const kommt = seite.waitForResponse(x => new URL(x.url()).pathname === pfad && x.request().method() === methode, { timeout: ms })
      .then(async x => ({ status: x.status(), body: await x.json().catch(() => ({})), kopf: x.request().headers()[KOPF] ?? null }), () => null)
    await tun()
    const antwort = await kommt
    await f.ruhe()
    return antwort
  }
  f.oeffne = async pfad => {
    for (let anlauf = 1; anlauf <= 3; anlauf++) {
      await seite.goto(`${BASIS}${pfad}`, { waitUntil: 'domcontentloaded' })
      const laeuft = await seite.waitForFunction(() => typeof window.next !== 'undefined', null, { timeout: 15000 }).then(() => true, () => false)
      if (laeuft) return
      console.log(`  (Anlauf ${anlauf}, ${name}: Das Gerüst der Seite ist nicht angelaufen — die Seite wird noch einmal geladen.)`)
    }
  }
  f.bild = async datei => { if (BILDER) await seite.screenshot({ path: `${BILDER}/${datei}.png` }).catch(() => {}) }
  f.klick = auswahl => seite.locator(auswahl).first().click()
  /** Höhe und Breite dessen, was angetippt wird — in Punkten. */
  f.mass = async auswahl => (await seite.locator(auswahl).first().boundingBox()) ?? { width: 0, height: 0 }
  f.passtInDieBreite = () => seite.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
  return f
}

const K = name => `[data-kita="${name}"]`
const ZEILE = kindId => `${K('liste')} [data-kind="${kindId}"]`
const HINWEIS = kindId => `${ZEILE(kindId)} ${K('erste-hilfe')}`
const EINTRAG = id => `${K('verbandbuch')} [data-eintrag="${id}"]`
const FORMULAR = K('vorfallformular')
/** Das Blatt eines Kindes öffnen und von dort das Formular. */
async function formularOeffnen(f, kindId) {
  await f.klick(`${ZEILE(kindId)} ${K('kindname')}`)
  await f.da(K('kindblatt'))
  await f.klick(`${K('kindblatt')} ${K('vorfall')}`)
  return f.da(FORMULAR)
}
const fuelle = async (f, werte) => {
  for (const [name, wert] of Object.entries(werte)) await f.seite.locator(`${FORMULAR} [name="${name}"]`).fill(wert)
}
const GUT = {
  ort: 'Garten, an der Rutsche', hergang: 'Beim Rennen gestolpert und auf das Knie gefallen.',
  verletzung: 'Schürfwunde am linken Knie', ersteHilfe: 'Wunde gereinigt, Pflaster', ersthelfer: 'Greta Fachkraft',
}

// ══ 1. Die Liste, bevor etwas festgehalten ist ══════════════════════════════
console.log('\n=== 1. Die Liste, bevor etwas festgehalten ist ===')
const T = await fenster('Telefon', TELEFON, f1, true)
{
  await T.oeffne('/employee/gruppe')
  check('(Ausgangslage) Die Liste der Gruppe steht da, mit drei Kindern', await T.da(ZEILE(anni), 60000) && await T.anzahl(`${K('liste')} [data-kind]`) === 3)
  await T.ruhe()
  check('Auf dem Knopf „Verbandbuch" steht, dass heute nichts festgehalten ist — und an keiner Zeile steht „Erste Hilfe"',
    await T.text(`${K('verbandbuch-oeffnen')} ${K('verbandbuch-kurz')}`) === 'Erste Hilfe: heute ist nichts festgehalten'
    && await T.anzahl(K('erste-hilfe')) === 0, await T.text(K('verbandbuch-oeffnen')))
  check('Die Liste selbst hat nicht nach dem Verbandbuch gefragt', T.gingen(VORFAELLE, 'GET').length === 0, `${T.gingen(VORFAELLE, 'GET').length} Abrufe`)
  const vorher = await spur(uF1.id)
  a = await T.antwortAuf(VORFAELLE, 'GET', () => T.klick(K('verbandbuch-oeffnen')))
  check('Wer den Knopf antippt, öffnet das Verbandbuch (200): Es ist leer und sagt, wo festgehalten wird',
    a?.status === 200 && await T.da(K('verbandbuch-leer')) && (await T.text(K('verbandbuch-leer'))).includes('„Erste Hilfe festhalten“'), zeig(a))
  check('Dieses Öffnen steht im Zugriffsprotokoll — eine Zeile', await spur(uF1.id) === vorher + 1 && T.gingen(VORFAELLE, 'GET').length === 1)
  await T.klick(K('verbandbuch-schliessen'))
  await T.fort(K('verbandbuch'))
}

// ══ 2. Festhalten ═══════════════════════════════════════════════════════════
console.log('\n=== 2. Im Blatt des Kindes: Erste Hilfe festhalten ===')
let vAnni = null, vBodo = null, umAnni = null
{
  check('Im Blatt von Anni gibt es „Erste Hilfe festhalten" — dahinter steht das Formular statt des Blatts',
    await formularOeffnen(T, anni) && await T.anzahl(K('kindblatt')) === 0)
  umAnni = await T.seite.locator(`${FORMULAR} [name="um"]`).inputValue()
  check('Die Uhrzeit ist vorbelegt — und beim Arzt ist NICHTS vorgewählt',
    /^\d{2}:\d{2}$/.test(umAnni) && await T.anzahl(`${FORMULAR} [aria-pressed="true"]`) === 0, umAnni)
  await T.klick(K('vorfall-senden'))
  check('Leer abgeschickt: Der Fehler steht da („Es fehlt: der Ort."), das Feld ist rot — und es ging nichts hinaus',
    await T.wirdText(K('vorfall-fehler'), 'Es fehlt: der Ort.') === 'Es fehlt: der Ort.'
    && (await T.seite.locator(`${FORMULAR} [name="ort"]`).getAttribute('class')).includes('border-red-400')
    && T.gingen(VORFAELLE, 'POST').length === 0, await T.text(K('vorfall-fehler')))
  await fuelle(T, GUT)
  await T.klick(K('vorfall-senden'))
  check('Alles ausgefüllt, nur der Arzt fehlt: Das Formular fragt danach — und wieder ging nichts hinaus',
    (await T.wirdText(K('vorfall-fehler'), t => t.includes('ärztliche Behandlung'))).includes('ärztliche Behandlung')
    && T.gingen(VORFAELLE, 'POST').length === 0, await T.text(K('vorfall-fehler')))
  await T.klick(K('vorfall-arzt-nein'))
  await T.da(`${K('vorfall-arzt-nein')}[aria-pressed="true"]`, 8000)
  const meldungFort = await T.fort(K('vorfall-fehler'))
  check('„Nein" angetippt: Der Knopf ist gewählt, „Ja" nicht — und die Meldung von eben ist fort, sie galt der alten Eingabe',
    await T.seite.locator(K('vorfall-arzt-nein')).getAttribute('aria-pressed') === 'true'
    && await T.seite.locator(K('vorfall-arzt-ja')).getAttribute('aria-pressed') === 'false'
    && meldungFort && !(await T.seite.locator(K('vorfall-arzt')).getAttribute('class')).includes('ring-red'))
  check('Das Formular passt in die Breite des Telefons, und was angetippt wird, ist mindestens 44 Punkte hoch',
    await T.passtInDieBreite() && (await T.mass(K('vorfall-senden'))).height >= 44 && (await T.mass(K('vorfall-arzt-ja'))).height >= 44
    && (await T.mass(`${FORMULAR} [name="ort"]`)).height >= 44,
    `${(await T.mass(K('vorfall-senden'))).height} ${(await T.mass(K('vorfall-arzt-ja'))).height} ${(await T.mass(`${FORMULAR} [name="ort"]`)).height}`)
  await T.bild('1-formular')
  a = await T.antwortAuf(VORFAELLE, 'POST', () => T.klick(K('vorfall-senden')))
  vAnni = a?.body?.id ?? null
  const gesendet = JSON.parse(T.gingen(VORFAELLE, 'POST')[0]?.rumpf ?? '{}')
  check('„Festhalten": Der Eintrag entsteht (201) — abgeschickt wurde, was im Formular stand, und nichts dazu',
    a?.status === 201 && T.gingen(VORFAELLE, 'POST').length === 1
    && JSON.stringify(gesendet) === JSON.stringify({ kindId: anni, um: umAnni, ...GUT, zeugen: null, arzt: false, elternInformiert: false }),
    `${zeig(a)} · ${JSON.stringify(gesendet)}`)
  check('Das Formular ist zu, und in der Datenbank steht EIN Eintrag für Anni — von Greta, verschlüsselt',
    await T.fort(FORMULAR) && (await zeilen(anni)).length === 1 && (await zeilen(anni))[0].eingetragenVon === uF1.id
    && !JSON.stringify(await zeilen(anni)).includes('Rutsche'))
  check('An Annis Zeile steht jetzt, DASS heute Erste Hilfe geleistet wurde — mit Uhrzeit, und dass die Eltern es noch nicht wissen',
    await T.da(HINWEIS(anni)) && await T.text(HINWEIS(anni)) === `Erste Hilfe heute, ${umAnni} Uhr — Eltern noch nicht informiert`, await T.text(HINWEIS(anni)))
  check('Was geschah, steht NICHT in der Liste: kein Ort, keine Verletzung',
    !(await T.text(K('liste'))).includes('Rutsche') && !(await T.text(K('liste'))).includes('Schürfwunde'))
  check('Auf dem Knopf steht: bei einem Kind, bei einem noch offen',
    await T.text(`${K('verbandbuch-oeffnen')} ${K('verbandbuch-kurz')}`) === 'Erste Hilfe heute bei 1 Kind · bei 1 noch offen: Eltern informieren',
    await T.text(K('verbandbuch-kurz')))
  await T.bild('2-liste-mit-hinweis')
}
{
  await formularOeffnen(T, bodo)
  await fuelle(T, { ...GUT, ort: 'Turnhalle', hergang: 'Vom Kasten gefallen.', verletzung: 'Handgelenk geschwollen', ersteHilfe: 'Gekühlt, ruhiggestellt' })
  await T.klick(K('vorfall-arzt-ja'))
  a = await T.antwortAuf(VORFAELLE, 'POST', () => T.klick(K('vorfall-senden')))
  vBodo = a?.body?.id ?? null
  check('War ein Arzt nötig, bleibt nach dem Festhalten die Erinnerung an die Unfallanzeige stehen — bis jemand „Verstanden" tippt',
    a?.status === 201 && await T.da(K('vorfall-danach')) && (await T.text(K('vorfall-danach'))).includes('Unfallanzeige')
    && (await T.text(K('vorfall-danach'))).includes('entscheidet die Leitung'), `${zeig(a)} · ${await T.text(K('vorfall-danach'))}`)
  await T.bild('3-nach-dem-festhalten')
  await T.klick(K('vorfall-verstanden'))
  check('„Verstanden" schließt das Blatt — in der Liste stehen jetzt zwei Kinder mit dem Hinweis',
    await T.fort(K('vorfall-danach')) && await T.anzahl(K('erste-hilfe')) === 2
    && await T.text(`${K('verbandbuch-oeffnen')} ${K('verbandbuch-kurz')}`) === 'Erste Hilfe heute bei 2 Kindern · bei 2 noch offen: Eltern informieren',
    await T.text(K('verbandbuch-kurz')))
}

// ══ 3. Das Verbandbuch ══════════════════════════════════════════════════════
console.log('\n=== 3. Hinter dem Knopf: lesen, nachtragen, „Eltern informiert", zurückziehen ===')
{
  a = await T.antwortAuf(VORFAELLE, 'GET', () => T.klick(K('verbandbuch-oeffnen')))
  await T.da(EINTRAG(vAnni))
  // Der Text wird EINMAL geholt und dann Wort für Wort nachgesehen. (In der ersten Fassung stand hier eine Schleife
  // mit „await" darin — die ist immer wahr und prüfte nichts.)
  const inhalt = await T.text(`${EINTRAG(vAnni)} ${K('verbandbuch-inhalt')}`)
  check('Das Verbandbuch zeigt beide Einträge mit ihrem Inhalt: wo, was geschah, Verletzung, Erste Hilfe (wann, von wem), Arzt — und wer eingetragen hat',
    a?.status === 200 && await T.anzahl(K('verbandbuch-eintrag')) === 2
    && await T.text(`${EINTRAG(vAnni)} ${K('verbandbuch-kind')}`) === `Anni ${NACHNAME}`
    && inhalt === `Wo Garten, an der Rutsche Was geschah Beim Rennen gestolpert und auf das Knie gefallen. Verletzung Schürfwunde am linken Knie `
      + `Erste Hilfe Wunde gereinigt, Pflaster (${umAnni} Uhr, Greta Fachkraft) Ärztliche Behandlung nötig nein`
    && (await T.text(`${EINTRAG(vAnni)} ${K('verbandbuch-wann')}`)).startsWith(`Heute, ${umAnni} Uhr · eingetragen von Greta Fachkraft`),
    inhalt)
  await T.bild('4-verbandbuch')

  // Nachtragen
  const vorNachtrag = T.gingen(`${VORFAELLE}/${vAnni}`, 'POST').length
  await T.klick(`${EINTRAG(vAnni)} ${K('verbandbuch-nachtragen')}`)
  check('Ein leerer Nachtrag wird am Eintrag abgewiesen — ohne dass etwas hinausgeht',
    await T.wirdText(`${EINTRAG(vAnni)} ${K('verbandbuch-meldung')}`, 'Der Nachtrag ist leer.') === 'Der Nachtrag ist leer.' && T.gingen(`${VORFAELLE}/${vAnni}`, 'POST').length === vorNachtrag)
  await T.seite.locator(`${EINTRAG(vAnni)} [name="nachtrag"]`).fill('Schwellung ist zurückgegangen.')
  a = await T.antwortAuf(`${VORFAELLE}/${vAnni}`, 'POST', () => T.klick(`${EINTRAG(vAnni)} ${K('verbandbuch-nachtragen')}`))
  check('Ein Nachtrag wird gespeichert (201) und steht danach unter dem Eintrag — mit dem Namen; das Feld ist wieder leer',
    a?.status === 201 && await T.da(`${EINTRAG(vAnni)} ${K('verbandbuch-nachtraege')}`)
    && (await T.text(`${EINTRAG(vAnni)} ${K('verbandbuch-nachtraege')}`)).startsWith('Schwellung ist zurückgegangen. — Greta Fachkraft')
    && await T.seite.locator(`${EINTRAG(vAnni)} [name="nachtrag"]`).inputValue() === '', `${zeig(a)} · ${await T.text(`${EINTRAG(vAnni)} ${K('verbandbuch-nachtraege')}`)}`)

  // Eltern informiert
  a = await T.antwortAuf(`${VORFAELLE}/${vAnni}`, 'POST', () => T.klick(`${EINTRAG(vAnni)} ${K('verbandbuch-informiert')}`))
  check('„Die Eltern sind informiert" wird festgehalten (201): Am Eintrag steht, von wem — und der Knopf ist fort',
    a?.status === 201 && await T.da(`${EINTRAG(vAnni)} ${K('verbandbuch-informiert-am')}`)
    && (await T.text(`${EINTRAG(vAnni)} ${K('verbandbuch-informiert-am')}`)).startsWith('Eltern informiert — festgehalten von Greta Fachkraft')
    && await T.anzahl(`${EINTRAG(vAnni)} ${K('verbandbuch-informiert')}`) === 0, zeig(a))

  // Zurückziehen
  await T.klick(`${EINTRAG(vBodo)} ${K('verbandbuch-zurueckziehen')}`)
  await T.da(`${EINTRAG(vBodo)} ${K('verbandbuch-rueckzug')}`)
  const vorRueckzug = T.gingen(`${VORFAELLE}/${vBodo}/zurueckziehen`, 'POST').length
  await T.klick(`${EINTRAG(vBodo)} ${K('verbandbuch-rueckzug-senden')}`)
  check('Zurückziehen ohne Begründung wird am Eintrag abgewiesen — ohne dass etwas hinausgeht',
    (await T.wirdText(`${EINTRAG(vBodo)} ${K('verbandbuch-meldung')}`, t => t.includes('begründen'))).includes('begründen') && T.gingen(`${VORFAELLE}/${vBodo}/zurueckziehen`, 'POST').length === vorRueckzug)
  await T.seite.locator(`${EINTRAG(vBodo)} [name="grund"]`).fill('Beim falschen Kind eingetragen.')
  a = await T.antwortAuf(`${VORFAELLE}/${vBodo}/zurueckziehen`, 'POST', () => T.klick(`${EINTRAG(vBodo)} ${K('verbandbuch-rueckzug-senden')}`))
  check('Mit Begründung wird der Eintrag zurückgezogen (200): Er steht als zurückgezogen da, mit Namen und Begründung — ohne Inhalt und ohne Knöpfe',
    a?.status === 200 && await T.da(`${EINTRAG(vBodo)} ${K('verbandbuch-zurueckgezogen')}`)
    && (await T.text(`${EINTRAG(vBodo)} ${K('verbandbuch-zurueckgezogen')}`)).includes('Zurückgezogen von Greta Fachkraft')
    && (await T.text(`${EINTRAG(vBodo)} ${K('verbandbuch-zurueckgezogen')}`)).endsWith('Der Inhalt ist gelöscht. Begründung: „Beim falschen Kind eingetragen.“')
    && await T.anzahl(`${EINTRAG(vBodo)} ${K('verbandbuch-inhalt')}`) === 0 && await T.anzahl(`${EINTRAG(vBodo)} button`) === 0
    && !(await T.text(EINTRAG(vBodo))).includes('Handgelenk'), `${zeig(a)} · ${await T.text(EINTRAG(vBodo))}`)
  check('Das Fenster passt in die Breite des Telefons, und seine Knöpfe sind mindestens 44 Punkte hoch',
    await T.passtInDieBreite() && (await T.mass(`${EINTRAG(vAnni)} ${K('verbandbuch-nachtragen')}`)).height >= 44
    && (await T.mass(`${EINTRAG(vAnni)} ${K('verbandbuch-zurueckziehen')}`)).height >= 44 && (await T.mass(K('verbandbuch-schliessen'))).height >= 44)
  await T.bild('5-zurueckgezogen')
  await T.klick(K('verbandbuch-schliessen'))
  await T.fort(K('verbandbuch'))
  await T.ruhe()
  check('In der Liste stimmt es danach: Bei Anni steht nur noch „Erste Hilfe heute", bei Bodo nichts mehr — und der Knopf zählt ein Kind, nichts offen',
    await T.text(HINWEIS(anni)) === `Erste Hilfe heute, ${umAnni} Uhr` && await T.anzahl(HINWEIS(bodo)) === 0
    && await T.text(`${K('verbandbuch-oeffnen')} ${K('verbandbuch-kurz')}`) === 'Erste Hilfe heute bei 1 Kind',
    `${await T.text(HINWEIS(anni))} · ${await T.text(K('verbandbuch-kurz'))}`)
}

// ══ 4. Am Tablet der Gruppe ═════════════════════════════════════════════════
console.log('\n=== 4. Am Tablet der Gruppe: die Kollegin ===')
r = await sende(leitung, '/api/kita/geraete', 'POST', { unitId: G1, bezeichnung: `${MARKE} Tablet` })
const gekoppelt = r.status === 201 ? await fetch(`${BASIS}/api/geraet/koppeln`, {
  method: 'POST', headers: { [KOPF]: '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ code: r.body.code }),
}) : null
const keks = gekoppelt?.headers.getSetCookie().map(c => c.split(';')[0]).find(c => c.startsWith(`${KEKS}=`)) ?? null
const pin = await sende(f2, '/api/kita/pin', 'PUT', { pin: PIN2 })
check('(Ausgangslage) Es gibt ein gekoppeltes Tablet für die Gruppe, und Hakan hat eine PIN', r.status === 201 && !!keks && pin.status === 200, `${zeig(r)} · ${zeig(pin)}`)
const G = await fenster('Tablet', TABLET, keks ?? `${KEKS}=fehlt`, false)
let vCleo = null
{
  await G.oeffne('/geraet')
  await G.da(`[data-geraet-name="${F2}"]`, 60000)
  await G.klick(`[data-geraet-name="${F2}"]`)
  await G.da('[data-geraet="pinfeld"]')
  await G.seite.keyboard.type(`${PIN2}\n`, { delay: 120 })
  check('(Ausgangslage) Hakan entsperrt das Tablet: Die Liste der Gruppe steht da — an Annis Zeile der Hinweis',
    await G.da(ZEILE(anni), 30000) && await G.da(HINWEIS(anni)) && await G.text(HINWEIS(anni)) === `Erste Hilfe heute, ${umAnni} Uhr`, await G.text(HINWEIS(anni)))
  await G.ruhe()
  a = await G.antwortAuf(VORFAELLE, 'GET', () => G.klick(K('verbandbuch-oeffnen')))
  check('Am Tablet geht das Verbandbuch auf (200, über das Gerät): Annis Eintrag und der zurückgezogene von Bodo',
    a?.status === 200 && a.kopf !== null && await G.anzahl(K('verbandbuch-eintrag')) === 2
    && await G.anzahl(`${EINTRAG(vBodo)}[data-zurueckgezogen="1"]`) === 1, zeig(a))
  check('Die Kollegin kann Annis Eintrag NICHT zurückziehen — den Knopf gibt es für sie nicht',
    await G.anzahl(`${EINTRAG(vAnni)} ${K('verbandbuch-zurueckziehen')}`) === 0 && await G.anzahl(`${EINTRAG(vAnni)} ${K('verbandbuch-nachtragen')}`) === 1)
  await G.seite.locator(`${EINTRAG(vAnni)} [name="nachtrag"]`).fill('Am Nachmittag: spielt wieder.')
  a = await G.antwortAuf(`${VORFAELLE}/${vAnni}`, 'POST', () => G.klick(`${EINTRAG(vAnni)} ${K('verbandbuch-nachtragen')}`))
  check('Nachtragen kann sie (201, über das Gerät) — darunter steht ihr Name',
    a?.status === 201 && a.kopf !== null
    && (await G.text(`${EINTRAG(vAnni)} ${K('verbandbuch-nachtraege')}`)).includes('Am Nachmittag: spielt wieder. — Hakan Kollege'), zeig(a))
  await G.bild('6-tablet-verbandbuch')
  await G.klick(K('verbandbuch-schliessen'))
  await G.fort(K('verbandbuch'))

  await formularOeffnen(G, cleo)
  await fuelle(G, { ...GUT, ort: 'Gruppenraum', hergang: 'Am Tisch gestoßen.', verletzung: 'Beule an der Stirn', ersteHilfe: 'Gekühlt', ersthelfer: 'Hakan Kollege' })
  await G.klick(K('vorfall-arzt-nein'))
  await G.seite.locator(`${FORMULAR} [name="elternInformiert"]`).check()
  a = await G.antwortAuf(VORFAELLE, 'POST', () => G.klick(K('vorfall-senden')))
  vCleo = a?.body?.id ?? null
  const z = (await zeilen(cleo))[0]
  check('Am Tablet hält sie für Cleo einen Vorfall fest (201, über das Gerät) — eingetragen hat Hakan, und „Eltern informiert" ist gleich mit festgehalten',
    a?.status === 201 && a.kopf !== null && z?.eingetragenVon === uF2.id && z.elternInformiertAm instanceof Date && z.elternInformiertVon === uF2.id, zeig(a))
  check('An Cleos Zeile steht es am Tablet sofort — ohne „noch nicht informiert"',
    await G.da(HINWEIS(cleo)) && /^Erste Hilfe heute, \d{2}:\d{2} Uhr$/.test(await G.text(HINWEIS(cleo))), await G.text(HINWEIS(cleo)))
}
{
  // Das Telefon von Greta liegt offen daneben. Es hat seit dem Schließen des Verbandbuchs nichts getan.
  check('(Ausgangslage) Am Telefon steht bei Cleo noch nichts', await T.anzahl(HINWEIS(cleo)) === 0)
  const vorher = T.gingen(VORFAELLE, 'GET').length
  await T.seite.clock.fastForward(HALBE_MINUTE)
  const kam = await T.da(HINWEIS(cleo), 15000)
  await T.ruhe()
  check('Eine halbe Minute später steht es auch dort — die offene Liste hat von selbst gemerkt, dass sich etwas geändert hat',
    kam && /^Erste Hilfe heute, \d{2}:\d{2} Uhr$/.test(await T.text(HINWEIS(cleo)))
    && await T.text(`${K('verbandbuch-oeffnen')} ${K('verbandbuch-kurz')}`) === 'Erste Hilfe heute bei 2 Kindern', await T.text(K('verbandbuch-kurz')))
  check('Nach dem Verbandbuch hat sie dabei nicht gefragt — nur nach der Liste', T.gingen(VORFAELLE, 'GET').length === vorher)
}

// ══ 4b. In der Kinderakte ═══════════════════════════════════════════════════
console.log('\n=== 4b. In der Kinderakte: Die Leitung sieht alles zu einem Kind — und trägt nach ===')
const RECHNER = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: SCHARF, locale: 'de-DE', serviceWorkers: 'block' }
const L = await fenster('Leitung', RECHNER, leitung, false)
const AKTE = '[data-kita="akte"] [data-kita="akte-verbandbuch"]'
{
  await L.oeffne('/admin/kita')
  await L.da('[data-kita-reiter="kinder"]', 60000)
  await L.klick('[data-kita-reiter="kinder"]')
  await L.da(`[data-kita="kinderliste"] [data-kind="${anni}"]`, 30000)
  await L.klick(`[data-kita="kinderliste"] [data-kind="${anni}"]`)
  const steht = await L.da(AKTE, 30000)
  await L.ruhe()
  check('In Annis Akte gibt es den Abschnitt „Erste Hilfe" — und die Akte selbst hat nicht nach dem Verbandbuch gefragt',
    steht && L.gingen(VORFAELLE, 'GET').length === 0, `${L.gingen(VORFAELLE, 'GET').length} Abrufe`)
  const vorher = await spur(uLeitung.id, { kindId: anni })
  a = await L.antwortAuf(VORFAELLE, 'GET', () => L.klick(`${AKTE} ${K('verbandbuch-oeffnen')}`))
  await L.da(EINTRAG(vAnni))
  check('Sie öffnet das Verbandbuch des Kindes (200): Annis Eintrag mit beiden Nachträgen — gefragt wurde nach dem KIND, und so steht es im Zugriffsprotokoll',
    a?.status === 200 && await L.anzahl(K('verbandbuch-eintrag')) === 1 && await L.anzahl(`${EINTRAG(vAnni)} ${K('verbandbuch-nachtraege')} li`) === 2
    && L.gingen(VORFAELLE, 'GET')[0]?.frage === `?kindId=${anni}` && await spur(uLeitung.id, { kindId: anni }) === vorher + 1,
    `${zeig(a)} · ${L.gingen(VORFAELLE, 'GET')[0]?.frage}`)
  check('Die Leitung kann den Eintrag zurückziehen, auch wenn sie ihn nicht geschrieben hat: Der Knopf ist da',
    await L.anzahl(`${EINTRAG(vAnni)} ${K('verbandbuch-zurueckziehen')}`) === 1)
  await L.bild('7-akte-verbandbuch')
  await L.klick(K('verbandbuch-schliessen'))
  await L.fort(K('verbandbuch'))

  await L.klick(`${AKTE} ${K('akte-vorfall')}`)
  await L.da(FORMULAR)
  const tagFeld = L.seite.locator(`${FORMULAR} [name="tag"]`)
  check('Das Formular in der Akte hat ein Feld für den Tag — vorbelegt mit heute, und weiter als heute lässt es sich nicht stellen',
    await tagFeld.inputValue() === heute && await tagFeld.getAttribute('max') === heute && /^\d{2}:\d{2}$/.test(await L.seite.locator(`${FORMULAR} [name="um"]`).inputValue()))
  await tagFeld.fill(GESTERN)
  const geleert = await L.seite.waitForFunction(
    auswahl => document.querySelector(auswahl)?.value === '', `${FORMULAR} [name="um"]`, { timeout: 5000 }).then(() => true, () => false)
  check('Mit dem Tag geht die vorbelegte Uhrzeit: Für gestern wäre die jetzige geraten, nicht gewusst', geleert)
  await fuelle(L, { um: '10:15', ...GUT, ort: 'Hof — erst später gemeldet', ersthelfer: 'Verband Leitung' })
  await L.klick(K('vorfall-arzt-nein'))
  a = await L.antwortAuf(VORFAELLE, 'POST', () => L.klick(K('vorfall-senden')))
  const gesendet = JSON.parse(L.gingen(VORFAELLE, 'POST')[0]?.rumpf ?? '{}')
  const neu = (await zeilen(anni)).find(z => z.id === a?.body?.id)
  check('Die Leitung trägt für gestern nach (201): Abgeschickt wurde der Tag, und der Eintrag steht am Tag des Vorfalls — nicht an dem des Eintragens',
    a?.status === 201 && gesendet.tag === GESTERN && gesendet.um === '10:15' && neu?.datum === GESTERN && neu.um === '10:15'
    && neu.eingetragenVon === uLeitung.id, `${zeig(a)} · ${JSON.stringify(gesendet).slice(0, 120)}`)
  await L.fort(FORMULAR)
  a = await L.antwortAuf(VORFAELLE, 'GET', () => L.klick(`${AKTE} ${K('verbandbuch-oeffnen')}`))
  await L.da(EINTRAG(neu?.id ?? 'fehlt'))
  check('Im Verbandbuch des Kindes stehen jetzt beide — der neue mit dem Datum von gestern und dem Vermerk, dass er nachgetragen wurde',
    await L.anzahl(K('verbandbuch-eintrag')) === 2
    && (await L.text(`${EINTRAG(neu?.id ?? 'fehlt')} ${K('verbandbuch-wann')}`)).startsWith(`Am ${tagLang(GESTERN)}, 10:15 Uhr · eingetragen von Verband Leitung (nachgetragen am ${tagLang(heute)}`),
    await L.text(`${EINTRAG(neu?.id ?? 'fehlt')} ${K('verbandbuch-wann')}`))
  await L.klick(K('verbandbuch-schliessen'))
  await L.fort(K('verbandbuch'))
}

console.log('\n=== 4c. Das Verbandbuch des Hauses: der Verweis bei den Nachweisen und das Blatt zum Ausdrucken (§398) ===')
{
  const JAHR = Number(heute.slice(0, 4))
  const B = name => `[data-hausbuch="${name}"]`
  // Von Hand gelesen: was in diesem Haus in diesem Jahr steht, der älteste Eintrag zuerst.
  const soll = await prisma.kindVorfall.findMany({
    where: { locationId: H1, datum: { gte: `${JAHR}-01-01`, lte: `${JAHR}-12-31` } }, orderBy: [{ datum: 'asc' }, { um: 'asc' }, { id: 'asc' }],
    select: { id: true, zurueckgezogenAm: true },
  })
  const fort = soll.filter(z => z.zurueckgezogenAm).length
  const buchSpur = () => prisma.kitaZugriff.count({ where: { userId: uLeitung.id, art: 'verbandbuch' } })

  // Neu geladen: Die Akte von eben liegt noch über den Reitern.
  await L.oeffne('/admin/kita')
  await L.da('[data-kita-reiter="nachweise"]', 60000)
  const abrufeVor = L.gingen(VORFAELLE, 'GET').length
  await L.klick('[data-kita-reiter="nachweise"]')
  const verweis = `${K('nachweis-verbandbuch')} ${K('verbandbuch-blatt')}`
  const steht = await L.da(verweis, 30000)
  await L.ruhe()
  check('Bei den Nachweisen steht der Verweis auf das Verbandbuch dieses Hauses und Jahres — der Reiter selbst holt das Buch nicht, und im Protokoll steht noch nichts',
    steht && await L.seite.locator(verweis).getAttribute('href') === `/verbandbuch/${H1}/${JAHR}`
    && (await L.text(verweis)).includes(`Verbandbuch ${JAHR}`) && L.gingen(VORFAELLE, 'GET').length === abrufeVor && await buchSpur() === 0,
    `${await L.seite.locator(verweis).getAttribute('href').catch(() => null)} · ${L.gingen(VORFAELLE, 'GET').length - abrufeVor} Abrufe`)

  await L.oeffne(`/verbandbuch/${H1}/${JAHR}`)
  const da = await L.da(B('blatt'), 60000)
  await L.ruhe()
  const frage = L.gingen(VORFAELLE, 'GET').at(-1)?.frage
  const reihe = await L.seite.locator(B('eintrag')).evaluateAll(els => els.map(el => el.getAttribute('data-eintrag')))
  check('Das Blatt zeigt das Haus, das Jahr und GENAU die Einträge des Hauses in diesem Jahr, den ältesten zuerst — gefragt wurde nach Haus und Jahr, und jetzt steht es im Protokoll',
    da && soll.length >= 3 && reihe.join() === soll.map(z => z.id).join() && await L.text(B('haus')) === 'Browserhaus Verbandbuch'
    && (await L.text(`${B('blatt')} h1`)) === `Verbandbuch ${JAHR}`
    && await L.text(B('zahl')) === `${soll.length}${fort > 0 ? ` — davon ${fort} zurückgezogen` : ''}`
    && frage === `?locationId=${H1}&jahr=${JAHR}` && await buchSpur() >= 1,
    `${reihe.length} von ${soll.length} · „${await L.text(B('zahl'))}“ · ${frage}`)
  const E = id => `${B('eintrag')}[data-eintrag="${id}"]`
  const zurueck = soll.find(z => z.zurueckgezogenAm)?.id ?? 'fehlt'
  check('Annis Eintrag steht mit Kind, Gruppe, Inhalt und beiden Nachträgen da; der zurückgezogene ohne Inhalt, aber mit dem Vermerk und der Begründung',
    await L.text(`${E(vAnni)} ${B('kind')}`) === `Anni ${NACHNAME}` && await L.text(`${E(vAnni)} ${B('gruppe')}`) === 'Verbandgruppe Igel'
    && (await L.text(`${E(vAnni)} ${B('inhalt')}`)).includes(GUT.hergang) && await L.anzahl(`${E(vAnni)} ${B('nachtraege')} li`) === 2
    && fort === 1 && await L.anzahl(`${E(zurueck)} ${B('inhalt')}`) === 0
    && /^Zurückgezogen von .+ Uhr\. Der Inhalt ist gelöscht\. Begründung: „.+“$/.test(await L.text(`${E(zurueck)} ${B('zurueckgezogen')}`)),
    `${await L.text(`${E(vAnni)} ${B('kind')}`)} · ${await L.text(`${E(zurueck)} ${B('zurueckgezogen')}`)}`)
  check('Bedienen lässt sich hier nichts: kein Feld, kein Knopf außer „Drucken" — und die Seite passt in die Breite',
    await L.anzahl(`${B('seite')} input, ${B('seite')} textarea`) === 0 && await L.anzahl(`${B('seite')} button`) === 1 && await L.passtInDieBreite())
  await L.bild('8-hausbuch')

  await L.seite.emulateMedia({ media: 'print' })
  const pdf = await L.seite.pdf({ preferCSSPageSize: true, printBackground: false })
  const seiten = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length
  check('Im Druck fehlen der Knopf, die Jahre und der Hinweis für den Bildschirm; das Blatt mit seinen vier Einträgen bleibt und passt auf EINE Seite A4 — keine leere zweite',
    !(await L.seite.locator(B('drucken')).isVisible()) && !(await L.seite.locator(B('vertraulich')).isVisible())
    && await L.seite.locator(B('stand')).isVisible() && await L.seite.locator(E(vAnni)).isVisible() && seiten === 1, `${seiten} Seite(n)`)
  // Das Druckbild selbst, nicht ein Bildschirmfoto davon: Nur das PDF zeigt, wo die Seite umbricht.
  if (BILDER) writeFileSync(`${BILDER}/9-hausbuch-druck.pdf`, pdf)
  await L.seite.emulateMedia({ media: 'screen' })
  check('GEGENPROBE: Am Bildschirm sind Knopf und Hinweis zu sehen',
    await L.seite.locator(B('drucken')).isVisible() && await L.seite.locator(B('vertraulich')).isVisible())

  await L.oeffne(`/verbandbuch/${H1}/${JAHR - 6}`)
  const absage = await L.wirdText(B('leer'), t => t.includes('Ein Verbandbuch gibt es für die Jahre'), 30000)
  check('Ein Jahr, aus dem nichts mehr aufbewahrt wird, zeigt statt eines leeren Blatts den Satz des Servers — mit den Jahren, die es gibt',
    absage.includes(`${JAHR - 5} bis ${JAHR}`) && await L.anzahl(B('blatt')) === 0, absage)
}

// ══ 5. Was über die ganze Prüfung galt ══════════════════════════════════════
console.log('\n=== 5. Was über die ganze Prüfung galt ===')
check('Keine Seite hat einen Fehler geworfen', seitenfehler.length === 0, seitenfehler.join(' · '))
check('Das Telefon hat das Verbandbuch genau fünfmal geholt: zweimal geöffnet, dreimal nach einer Handlung — nie von selbst',
  T.gingen(VORFAELLE, 'GET').length === 5, `${T.gingen(VORFAELLE, 'GET').length}`)
check('Das Tablet genau zweimal: einmal geöffnet, einmal nach dem Nachtrag', G.gingen(VORFAELLE, 'GET').length === 2, `${G.gingen(VORFAELLE, 'GET').length}`)
check('Festgehalten wurde viermal — dreimal in der Liste, einmal in der Akte —, und jedes Mal ging genau EINE Anfrage hinaus',
  T.gingen(VORFAELLE, 'POST').length === 2 && G.gingen(VORFAELLE, 'POST').length === 1 && L.gingen(VORFAELLE, 'POST').length === 1
  && (await zeilen(anni)).length === 2 && (await zeilen(bodo)).length === 1 && (await zeilen(cleo)).length === 1 && typeof vCleo === 'string')

console.log('\n=== 6. Aufräumen ===')
await endzustand()
check('Von der Prüfung ist nichts übrig: kein Haus, kein Kind, kein Eintrag, kein Gerät',
  await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { nachname: NACHNAME, customerId: A } }) === 0
  && await prisma.kindVorfall.count({ where: { locationId: H1 } }) === 0 && await prisma.kitaGeraet.count({ where: { locationId: H1 } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
