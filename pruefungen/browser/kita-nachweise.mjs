// Nachweis (Browser) §317: der Reiter „Nachweise" und das Blatt der Jahresmeldung.
//
//     node pruefungen/browser/kita-nachweise.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `ad-kita-nachweise` NICHT ZEIGEN KANN
// Dass die Zahlen stimmen, ist dort bewiesen. Hier geht es darum, ob sie auf
// dem Bildschirm so ankommen: mit Komma statt Punkt, mit „—" statt 0, wo
// etwas nicht zu ermitteln ist, mit dem Hinweis daneben, WARUM — und ob die
// Tabelle am Telefon die Seite nicht sprengt. Dazu das Festhalten einer
// Meldung, was die Seite danach sagt, wenn sich die Akten ändern, die Datei
// zum Herunterladen und das Druckbild.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus mit eigenen Gruppen, wie in der
// Systemprüfung — und mit denselben vorgerechneten Zahlen), nichts
// Gedeckeltes zählen, jede Fähigkeit mit Gegenprobe.
//
// WAS SIE MISST, STATT ES ZU LESEN
// Kontrast (`unlesbar`), abgeschnittene Zellen (`abgeschnitten`), seitliches
// Überlaufen (`ueberbreit`) und die Seitenzahl des Druckbilds — Begründung in
// `kita-eltern.mjs` und `kita-tuer.mjs`.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import { mkdirSync, readFileSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'nachweis-browser-haus'
const H2 = 'nachweis-browser-haus-zwei'   // gibt es erst seit dem laufenden Jahr
const G1 = 'nachweis-browser-baeren'
const G2 = 'nachweis-browser-igel'
const G3 = 'nachweis-browser-zwei-gruppe'
const NAME_G1 = 'Browsergruppe Bären'
const NAME_G2 = 'Browsergruppe Igel'
const NAME = 'Nachweisbrowserkind'
const VORNAMEN = ['Kasimir', 'Leopoldine', 'Thaddäus', 'Wilhelmine', 'Ottokar', 'Balduin', 'Sieglinde']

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
  await prisma.kitaJahresmeldung.deleteMany({ where: { locationId: { in: [H1, H2] } } })
  await prisma.kitaTagesbelegung.deleteMany({ where: { locationId: { in: [H1, H2] } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: [G1, G2, G3] } } })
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
const JETZT = Number(heute.slice(0, 4))
const J = JETZT - 1
const ALT = J - 6
const de = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`

// Dasselbe Haus und dieselben Zahlen wie in `ad-kita-nachweise.mjs` — dort
// steht bei jedem Aufenthalt, was er zur Rechnung beiträgt.
await prisma.location.create({
  data: { id: H1, customerId: A, name: 'Browserhaus Nachweise', address: 'Prüfweg 5', city: 'Berlin', state: 'BE', adminId: 'nachweis-browser' },
})
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: NAME_G1, type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: G2, locationId: H1, name: NAME_G2, type: 'gruppe', sortOrder: 2 } })
// Der Name sortiert HINTER das erste Prüfhaus: Geladen wird zuerst das erste
// (darauf verlässt sich Teil 4 — und prüft es dort nach).
await prisma.location.create({
  data: { id: H2, customerId: A, name: 'Browserhaus Zwei', address: 'Prüfweg 6', city: 'Berlin', state: 'BE', adminId: 'nachweis-browser' },
})
await prisma.planningUnit.create({ data: { id: G3, locationId: H2, name: 'Browsergruppe Zwei', type: 'gruppe' } })
const kind = (vorname, von, bis = null, geb = null, haus = H1) => prisma.kind.create({
  data: { customerId: A, locationId: haus, vorname, nachname: NAME, betreuungVon: von, betreuungBis: bis, geburtsdatum: geb },
})
const inGruppe = (k, unitId, von, bis = null) => prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von, bis } })
const k1 = await kind('Kasimir', `${J}-01-01`, null, `${J - 3}-06-10`)
const k2 = await kind('Leopoldine', `${J}-01-01`, `${J}-03-15`, `${J - 5}-01-15`)
const k3 = await kind('Thaddäus', `${J}-03-10`)
const k4 = await kind('Wilhelmine', `${J}-01-01`, null, `${J - 7}-02-01`)
await kind('Ottokar', `${J}-03-01`, null, `${J - 3}-03-01`)
await inGruppe(k1, G1, `${J}-01-01`); await inGruppe(k2, G1, `${J}-01-01`); await inGruppe(k3, G2, `${J}-03-10`)
await inGruppe(k4, G1, `${J}-01-01`, `${J}-03-31`); await inGruppe(k4, G2, `${J}-04-01`)
const da = (k, unitId, datum, kommen, gehen) => prisma.kindAufenthalt.create({
  data: {
    kindId: k.id, customerId: A, locationId: H1, unitId, datum, kommen, gehen,
    kommenQuelle: 'fachkraft', kommenVon: 'nachweis-browser', bestaetigtVon: 'nachweis-browser', bestaetigtAm: new Date(),
  },
})
await da(k1, G1, `${J}-03-02`, '08:00', '15:00'); await da(k2, G1, `${J}-03-02`, '08:30', '12:30'); await da(k4, G1, `${J}-03-02`, '09:00', '16:00')
await da(k1, G1, `${J}-03-03`, '08:00', '11:00'); await da(k1, G1, `${J}-03-03`, '13:00', '15:00'); await da(k4, G1, `${J}-03-03`, '08:00', '12:00')
await da(k1, G1, `${J}-03-12`, '08:00', null); await da(k3, G2, `${J}-03-12`, '08:00', '14:00')
await da(k1, G1, `${J}-04-07`, '08:00', '15:00'); await da(k4, G2, `${J}-04-07`, '08:00', '15:00')
await prisma.kitaTagesbelegung.create({
  data: { customerId: A, locationId: H1, unitId: G1, datum: `${ALT}-03-02`, kinder: 14, minuten: 5600 },
})
const k6 = await kind('Sieglinde', `${JETZT}-01-01`, null, null, H2)
await inGruppe(k6, G3, `${JETZT}-01-01`)
console.log(`Ausgangszustand: Edition an, ein eigenes Haus mit zwei Gruppen und fünf Kindern (gerechnet wird ${J}) und ein zweites, das es erst seit ${JETZT} gibt\n`)

/*
 * Der Browser läuft mit DEUTSCHER Umgebung — so, wie ihn eine Leitung in
 * Deutschland vor sich hat: Ein Datumsfeld zeigt dann „01.03.2025" und nicht
 * „03/01/2025".
 *
 * Hier stand zuerst nur `locale: 'de-DE'` am Fenster, mit demselben Satz
 * darüber. Der Satz war eine Behauptung, die ich nicht nachgesehen hatte:
 * Auf den Bildern stand weiter „03/01/2025". Die Einstellung am Fenster
 * ändert, was die Seite über die Sprache erfährt (`navigator.language`) —
 * wie der Browser sein EIGENES Datumsfeld beschriftet, entscheidet die
 * Umgebung, in der er gestartet wird. Auch `--lang=de-DE` genügt dafür nicht;
 * ausprobiert sind alle drei.
 */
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
/**
 * Ein Bild der GANZEN Seite — eine Ansicht, die es auf keinem Bildschirm
 * gibt. Was am Bildschirm SCHWEBT (die Leiste unten, der Hilfe-Knopf), läge
 * darin mitten über der Tabelle, wo es in Wirklichkeit nie liegt, und die
 * Kopfzeile irgendwo in der Seitenmitte, je nachdem, wie weit gerade
 * geblättert war. Für das Bild — und nur dafür — wird an den Anfang
 * geblättert und das Schwebende ausgeblendet; danach ist es wieder da.
 * Ohne `KITA_BILDER` geschieht nichts davon.
 *
 * Ausgeblendet wird über `display`, nicht über `visibility`: Der Hilfe-Knopf
 * blendet alle seine Eigenschaften weich über, und „unsichtbar" gilt bei ihm
 * erst nach dieser Zeit — auf dem Bild war er noch da.
 */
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
/** Die Zellen einer Monatszeile als Texte: Öffnungstage, Ø belegt, Ø anwesend, Quote, Stunden. */
const zeile = (seite, auswahl) => seite.locator(auswahl).evaluate(tr =>
  ['tage', 'belegt', 'anwesend', 'quote', 'stunden'].map(f => tr.querySelector(`[data-feld="${f}"]`)?.innerText.trim()).join(' | '))
/** Warten, bis die Seite dieses Haus in diesem Jahr GELADEN hat — nicht nur ausgewählt. */
const geladen = (seite, haus, jahr) =>
  seite.waitForSelector(`[data-kita="nachweise"][data-haus="${haus}"][data-jahr="${jahr}"]`, { timeout: 20000 }).catch(() => {})
let t

// ══ 1. Der Reiter ══════════════════════════════════════════════════════════
console.log('=== 1. Der Reiter „Nachweise" — das Jahr eines Hauses ===')
const tr = await sitzung('gf@kita-regenbogen.de')
await tr.seite.goto(`${BASIS}/company/kita`, { waitUntil: 'domcontentloaded' })
await tr.seite.waitForSelector('[data-kita-reiter="nachweise"]', { timeout: 30000 }).catch(() => {})
await tr.seite.locator('[data-kita-reiter="nachweise"]').click()
await tr.seite.waitForSelector('[data-kita="nachweise"]', { timeout: 30000 }).catch(() => {})
const nw = tr.seite.locator('[data-kita="nachweise"]')
check('Bei der Träger-Ebene gibt es den Reiter „Nachweise" — mit der Auswahl des Hauses',
  await nw.count() === 1 && await nw.locator('select[name="nachweis-haus"]').count() === 1)
await nw.locator('select[name="nachweis-haus"]').selectOption(H1)
await geladen(tr.seite, H1, JETZT)
await nw.locator('select[name="nachweis-jahr"]').selectOption(String(J))
await geladen(tr.seite, H1, J)
check('Am Rechner sind die Überschriften ausgeschrieben',
  (await nw.locator('[data-kita="belegung-tabelle"] thead th').evaluateAll(l => l.map(th => th.innerText.trim()).join(' | ')))
    === 'Monat | Öffnungstage | Ø belegt | Ø anwesend | Quote | Betreuungsstunden')
check(`Das Prüfhaus, das Jahr ${J}: zwölf Monatszeilen und die Jahreszeile`,
  await nw.locator('[data-monat]').count() === 12 && await nw.locator('[data-kita="belegung-gesamt"]').count() === 1)
check('März, das ganze Haus: 3 | 4,3 | 2,3 | 53,8 % | 33 — mit Komma, nicht mit Punkt',
  await zeile(tr.seite, `[data-monat="${J}-03"]`) === '3 | 4,3 | 2,3 | 53,8 % | 33', await zeile(tr.seite, `[data-monat="${J}-03"]`))
check('Ein Monat ohne Betrieb zeigt „—" statt 0 bei den Mitteln — 0 Kinder im Schnitt wäre eine andere Aussage',
  await zeile(tr.seite, `[data-monat="${J}-01"]`) === '0 | — | — | — | 0', await zeile(tr.seite, `[data-monat="${J}-01"]`))
check(`${J} gesamt: 4 | 4,3 | 2,3 | 52,9 % | 47`,
  await zeile(tr.seite, '[data-kita="belegung-gesamt"]') === '4 | 4,3 | 2,3 | 52,9 % | 47', await zeile(tr.seite, '[data-kita="belegung-gesamt"]'))
t = await nw.locator('[data-kita="belegung-hinweise"]').innerText()
check('Darunter steht, WAS ein Öffnungstag ist und dass nur Bestätigtes zählt — und was die Tabelle nicht ist',
  /mindestens ein Kind da war/.test(t) && /nur, was die Gruppe bestätigt hat/.test(t) && /keine Abrechnung/.test(t))
check('Der Aufenthalt ohne Gehzeit ist ausgewiesen: als anwesend gezählt, aber ohne Stunden',
  await nw.locator('[data-kita="hinweis-ohne-gehzeit"]').count() === 1
    && /Ein Aufenthalt hat keine\s+Gehzeit/.test(await nw.locator('[data-kita="hinweis-ohne-gehzeit"]').innerText()))
check('Von einem abgeschlossenen Jahr steht nicht „läuft noch" da', !/Das Jahr läuft noch/.test(await nw.innerText()))
await bild(tr.seite, '1-nachweise-haus')

await nw.locator('select[name="nachweis-reihe"]').selectOption(G1)
check('Umgeschaltet auf die Bären: März 3 | 3 | 2 | 66,7 % | 27',
  await zeile(tr.seite, `[data-monat="${J}-03"]`) === '3 | 3 | 2 | 66,7 % | 27', await zeile(tr.seite, `[data-monat="${J}-03"]`))
await nw.locator('select[name="nachweis-reihe"]').selectOption(G2)
check('… auf die Igel: April 1 | 2 | 1 | 50 % | 7 (nach dem Gruppenwechsel)',
  await zeile(tr.seite, `[data-monat="${J}-04"]`) === '1 | 2 | 1 | 50 % | 7', await zeile(tr.seite, `[data-monat="${J}-04"]`))
await nw.locator('select[name="nachweis-reihe"]').selectOption('__haus__')
t = await text(tr.seite)
check('In der Seite steht kein Kind: kein Name, kein Vorname', ![NAME, ...VORNAMEN].some(w => t.includes(w)))
let schlecht = await unlesbar(tr.seite, '[data-kita="nachweise"]')
check('Jeder Knopf und Verweis hebt sich vom Grund ab', schlecht.length === 0, schlecht.join(', '))

console.log('\n=== 1b. Hinter der Aufbewahrungsfrist, und das laufende Jahr ===')
await nw.locator('select[name="nachweis-jahr"]').selectOption(String(ALT))
await geladen(tr.seite, H1, ALT)
check(`${ALT}, März: 1 | — | 14 | — | 93,3 — „belegt" ist nicht mehr zu ermitteln und steht als „—" da, nicht als 0`,
  await zeile(tr.seite, `[data-monat="${ALT}-03"]`) === '1 | — | 14 | — | 93,3', await zeile(tr.seite, `[data-monat="${ALT}-03"]`))
check('… mit dem Satz dazu, WARUM: hinter der Aufbewahrungsfrist steht nur noch, wie viele Kinder da waren',
  await nw.locator('[data-kita="hinweis-ohne-belegung"]').count() === 1
    && /Für 1 Tag ist/.test(await nw.locator('[data-kita="hinweis-ohne-belegung"]').innerText()))
await bild(tr.seite, '1b-nachweise-alt')
await nw.locator('select[name="nachweis-jahr"]').selectOption(String(JETZT))
await geladen(tr.seite, H1, JETZT)
check('Das laufende Jahr: nur die Monate bis heute — und der Satz „gerechnet ist bis heute"',
  await nw.locator('[data-monat]').count() === Number(heute.slice(5, 7))
    && new RegExp(`Das Jahr läuft noch: gerechnet ist bis ${de(heute).replace(/\./g, '\\.')}`).test(await nw.innerText()))
check('GEGENPROBE: Im abgeschlossenen Jahr gab es den Hinweis „nicht mehr zu ermitteln" nicht',
  await (async () => {
    await nw.locator('select[name="nachweis-jahr"]').selectOption(String(J))
    await geladen(tr.seite, H1, J)
    return await nw.locator('[data-kita="hinweis-ohne-belegung"]').count() === 0
  })())

console.log('\n=== 1c. Was dasteht, gehört zur Auswahl ===')
const hausFeld = nw.locator('select[name="nachweis-haus"]')
const jahrFeld = nw.locator('select[name="nachweis-jahr"]')
const reiheFeld = nw.locator('select[name="nachweis-reihe"]')
const anzahl = was => nw.locator(`[data-kita="${was}"]`).count()
const auswertungsAdresse = url => url.pathname === '/api/kita/auswertung'

// (1) Eine Gruppe ist gewählt, ein altes Jahr — dann wechselt das Haus.
await jahrFeld.selectOption(String(ALT))
await geladen(tr.seite, H1, ALT)
await reiheFeld.selectOption(G1)
const vorDemWechsel = await zeile(tr.seite, '[data-kita="belegung-gesamt"]')
await hausFeld.selectOption(H2)
await geladen(tr.seite, H2, ALT)
check('Mit gewählter Gruppe das Haus gewechselt: „Zeige" steht wieder auf dem ganzen Haus — die Gruppe gibt es dort nicht, und in der Tabelle stehen Zahlen statt lauter Striche',
  vorDemWechsel === '1 | — | 14 | — | 93,3' && await reiheFeld.inputValue() === '__haus__'
    && await zeile(tr.seite, '[data-kita="belegung-gesamt"]') === '0 | — | — | — | 0',
  `vorher „${vorDemWechsel}", danach „${await zeile(tr.seite, '[data-kita="belegung-gesamt"]')}", Zeige: ${await reiheFeld.inputValue()}`)
check(`Das zweite Haus gibt es erst seit ${JETZT}. Gezeigt wird trotzdem ${ALT} — und das Auswahlfeld sagt dasselbe wie die Überschrift`,
  await jahrFeld.inputValue() === String(ALT) && (await nw.locator('[data-kita="belegung"] h2').innerText()).trim() === `Belegung ${ALT}`,
  `Feld: ${await jahrFeld.inputValue()} · Überschrift: ${(await nw.locator('[data-kita="belegung"] h2').innerText()).trim()}`)

// (2) Solange geladen wird — die Antwort kommt absichtlich spät.
await tr.ctx.route(auswertungsAdresse, async route => {
  await new Promise(f => setTimeout(f, 2000))
  await route.continue().catch(() => {})
})
await hausFeld.selectOption(H1)
await tr.seite.waitForSelector('[data-kita="nachweise-laedt"]', { timeout: 1500 }).catch(() => {})
const beimLaden = { laedt: await anzahl('nachweise-laedt'), tabelle: await anzahl('belegung-tabelle'), meldung: await anzahl('jahresmeldung') }
check('Solange das andere Haus lädt, steht die Tabelle des alten NICHT unter dem neuen Namen — nur „Wird geladen", und auch dessen Jahresmeldung nicht',
  beimLaden.laedt === 1 && beimLaden.tabelle === 0 && beimLaden.meldung === 0, JSON.stringify(beimLaden))
await geladen(tr.seite, H1, ALT)
check('GEGENPROBE: Ist es geladen, stehen Tabelle und Jahresmeldung wieder da',
  await anzahl('nachweise-laedt') === 0 && await anzahl('belegung-tabelle') === 1 && await anzahl('jahresmeldung') === 1)
await tr.ctx.unroute(auswertungsAdresse)

// (3) Das Laden scheitert — so, wie der Dienst im Browser ohne Netz antwortet.
await tr.ctx.route(auswertungsAdresse, route => route.fulfill({
  status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'offline' }),
}))
await hausFeld.selectOption(H2)
await tr.seite.waitForSelector('[data-kita="nachweise-fehler"]', { timeout: 10000 }).catch(() => {})
check('Scheitert das Laden nach dem Wechsel, stehen NICHT die Zahlen des alten Hauses unter dem neuen: keine Tabelle, keine Jahresmeldung — sondern der Grund',
  await anzahl('nachweise-fehler') === 1 && await anzahl('belegung-tabelle') === 0 && await anzahl('jahresmeldung') === 0
    && await hausFeld.inputValue() === H2,
  `Fehler ${await anzahl('nachweise-fehler')}, Tabelle ${await anzahl('belegung-tabelle')}, Jahresmeldung ${await anzahl('jahresmeldung')}`)
t = await nw.innerText()
check('… als Satz, nicht als das Kennwort „offline" — mit einem Knopf für den zweiten Versuch',
  /Keine Verbindung — bitte gleich noch einmal versuchen\./.test(t) && !/offline/i.test(t) && await anzahl('nachweise-nochmal') === 1,
  t.replace(/\s+/g, ' ').slice(-90))
schlecht = await unlesbar(tr.seite, '[data-kita="nachweise"]')
check('Der Knopf ist lesbar', schlecht.length === 0, schlecht.join(', '))
await bild(tr.seite, '1c-nachweise-gescheitert')
await tr.ctx.unroute(auswertungsAdresse)
await nw.locator('[data-kita="nachweise-nochmal"]').click()
await geladen(tr.seite, H2, ALT)
check('„Noch einmal versuchen", jetzt mit Netz: Das gewählte Haus steht da',
  await anzahl('nachweise-fehler') === 0 && await anzahl('belegung-tabelle') === 1
    && await nw.getAttribute('data-haus') === H2 && await anzahl('jahresmeldung') === 1)
await hausFeld.selectOption(H1)
await geladen(tr.seite, H1, ALT)
await jahrFeld.selectOption(String(J))
await geladen(tr.seite, H1, J)

console.log('\n=== 1d. Die Datei ===')
const herunter = tr.seite.waitForEvent('download', { timeout: 20000 })
await nw.locator('[data-kita="belegung-csv"]').click()
const ladung = await herunter.catch(() => null)
const inhalt = ladung ? readFileSync(await ladung.path()) : Buffer.alloc(0)
const dateizeilen = inhalt.toString('utf8').replace('\uFEFF', '').split('\r\n')
check('„Tageweise als Datei" lädt eine CSV-Datei herunter — mit dem Haus und dem Jahr im Namen',
  !!ladung && /^Belegung-.*Browserhaus.*-\d{4}\.csv$/.test(ladung.suggestedFilename()) && ladung.suggestedFilename().includes(String(J)),
  ladung?.suggestedFilename() ?? 'kein Herunterladen')
check('… mit der Kennung am Anfang, der Kopfzeile und der Zeile vom 02.03.: Bären 3 belegt, 3 anwesend, 18 Stunden',
  inhalt.subarray(0, 3).toString('hex') === 'efbbbf' && dateizeilen[0] === 'Datum;Gruppe;Belegte Plätze;Anwesende Kinder;Betreuungsstunden'
    && dateizeilen.includes(`02.03.${J};${NAME_G1};3;3;18`), dateizeilen[0])
check('… und ohne ein Kind', ![NAME, ...VORNAMEN].some(w => inhalt.toString('utf8').includes(w)))

// ══ 2. Die Jahresmeldung ═══════════════════════════════════════════════════
console.log('\n=== 2. Die Jahresmeldung ===')
const stichtagFeld = nw.locator('input[name="meldung-stichtag"]')
const vorschlag = `${JETZT}-03-01` <= heute ? `${JETZT}-03-01` : `${J}-03-01`
check('Vorgeschlagen ist der jüngste 1. März, der nicht in der Zukunft liegt — und kein späterer Tag als heute ist wählbar',
  await stichtagFeld.inputValue() === vorschlag && await stichtagFeld.getAttribute('max') === heute, await stichtagFeld.inputValue())
const S = `${J}-03-01`
await stichtagFeld.fill(S)
// Gewartet wird auf den STICHTAG in der Vorschau, nicht auf die Zahl: Zum
// vorgeschlagenen Stichtag waren es zufällig auch vier — die erste Fassung
// wartete auf „4" und las dann die Aufteilung des falschen Tages.
const vorschauFuer = tag => tr.seite.waitForFunction(
  text => document.querySelector('[data-kita="meldung-vorschau"]')?.textContent?.includes(text),
  `Belegte Plätze am ${de(tag)}`, { timeout: 15000 }).catch(() => {})
await vorschauFuer(S)
check(`Zum 01.03.${J}: 4 belegte Plätze — groß, mit dem Stichtag darüber`,
  (await nw.locator('[data-kita="meldung-zahl"]').innerText()).trim() === '4'
    && (await nw.locator('[data-kita="meldung-vorschau"]').innerText()).includes(`Belegte Plätze am ${de(S)}`))
t = await nw.locator('[data-kita="meldung-gruppen"]').innerText()
check('… nach Gruppe: Bären 3, ohne Gruppe 1', new RegExp(`${NAME_G1}\\s+3`).test(t) && /ohne Gruppe\s+1/.test(t), t.replace(/\s+/g, ' '))
t = await nw.locator('[data-kita="meldung-alter"]').innerText()
check('… nach Alter: unter 3 Jahre 1, 3 bis unter 6 Jahre 2, 6 Jahre und älter 1, ohne Geburtsdatum 0',
  /unter 3 Jahre\s+1/.test(t) && /3 bis unter 6 Jahre\s+2/.test(t) && /6 Jahre und älter\s+1/.test(t) && /ohne Geburtsdatum\s+0/.test(t),
  t.replace(/\s+/g, ' '))
check('Dabei steht, was gezählt wird (Verträge, nicht Anwesende) und dass die Aufteilungen nur der Einordnung dienen',
  /nicht, wer an dem Tag da war/.test(await nw.locator('[data-kita="jahresmeldung"]').innerText())
    && /gemeldet wird die Zahl oben/.test(await nw.locator('[data-kita="meldung-vorschau"]').innerText()))
check('Noch ist nichts festgehalten: Der Knopf steht da, die Liste nicht',
  await nw.locator('[data-kita="meldung-festhalten"]').count() === 1 && await nw.locator('[data-kita="meldung-liste"]').count() === 0
    && await prisma.kitaJahresmeldung.count({ where: { locationId: H1 } }) === 0)
await bild(tr.seite, '2-jahresmeldung-vorschau')

await nw.locator('[data-kita="meldung-festhalten"]').click()
await tr.seite.waitForSelector('[data-kita="meldung-steht"]', { timeout: 15000 }).catch(() => {})
const gespeichert = await prisma.kitaJahresmeldung.findFirst({ where: { locationId: H1, stichtag: S } })
check('„Meldung festhalten": gespeichert sind 4 Plätze — und der Knopf ist dem Satz gewichen, dass sie steht',
  gespeichert?.belegt === 4 && await nw.locator('[data-kita="meldung-festhalten"]').count() === 0
    && /Für diesen Stichtag ist eine Meldung festgehalten: 4 belegte Plätze/.test(await nw.locator('[data-kita="meldung-steht"]').innerText()))
check('In der Liste darunter steht sie mit Stichtag und Zahl',
  await nw.locator('[data-kita="meldung-liste"] [data-meldung]').count() === 1
    && (await nw.locator(`[data-meldung="${gespeichert?.id}"]`).innerText()).replace(/\s+/g, ' ').includes(`${de(S)} 4 belegte Plätze`))
check('GEGENPROBE: Solange die Akten dieselben sind, steht KEIN Hinweis auf eine Abweichung da',
  await nw.locator('[data-kita="meldung-weicht-ab"]').count() === 0)

console.log('\n=== 2b. Festgehalten wird nur, was dasteht ===')
// Am 01.02. laufen drei Verträge: Kasimir, Leopoldine, Wilhelmine.
const S4 = `${J}-02-01`
const meldungsAdresse = url => url.pathname === '/api/kita/jahresmeldung'
await tr.ctx.route(meldungsAdresse, async route => {
  if (route.request().method() === 'GET') await new Promise(f => setTimeout(f, 2000))
  await route.continue().catch(() => {})
})
await stichtagFeld.fill(S4)
await tr.seite.waitForSelector('[data-kita="meldung-wartet"]', { timeout: 1500 }).catch(() => {})
const beimZaehlen = {
  wartet: await anzahl('meldung-wartet'), vorschau: await anzahl('meldung-vorschau'),
  knopf: await anzahl('meldung-festhalten'), steht: await anzahl('meldung-steht'),
}
check('Der Stichtag ist geändert, die neue Zählung noch unterwegs: Die Zahl des ALTEN Stichtags steht nicht mehr da — und kein Knopf, sie unter dem neuen festzuhalten',
  beimZaehlen.wartet === 1 && beimZaehlen.vorschau === 0 && beimZaehlen.knopf === 0 && beimZaehlen.steht === 0, JSON.stringify(beimZaehlen))
await vorschauFuer(S4)
check(`GEGENPROBE: Ist sie da, steht die Zahl zum 01.02.${J} — 3 — und der Knopf`,
  (await nw.locator('[data-kita="meldung-zahl"]').innerText()).trim() === '3' && await anzahl('meldung-festhalten') === 1
    && await anzahl('meldung-wartet') === 0)
await tr.ctx.unroute(meldungsAdresse)

// Während die Seite die 3 zeigt, wird ein Kind rückwirkend nachgetragen —
// die Seite erfährt davon nichts.
const k8 = await kind('Balduin', `${J}-01-01`)
await inGruppe(k8, G1, `${J}-01-01`)
await nw.locator('[data-kita="meldung-festhalten"]').click()
await tr.seite.waitForSelector('[data-kita="meldung-abgelehnt"]', { timeout: 15000 }).catch(() => {})
await tr.seite.waitForFunction(() => document.querySelector('[data-kita="meldung-zahl"]')?.textContent?.trim() === '4', null, { timeout: 15000 }).catch(() => {})
t = await anzahl('meldung-abgelehnt') ? await nw.locator('[data-kita="meldung-abgelehnt"]').innerText() : ''
check('Die Seite zeigt 3, gezählt würden inzwischen 4: „Meldung festhalten" hält NICHTS fest — der Satz dazu bleibt stehen, daneben die neue Zahl und der Knopf',
  await prisma.kitaJahresmeldung.count({ where: { locationId: H1, stichtag: S4 } }) === 0
    && /jetzt 4, eben noch 3/.test(t) && (await nw.locator('[data-kita="meldung-zahl"]').innerText()).trim() === '4'
    && await anzahl('meldung-festhalten') === 1,
  `gespeichert: ${await prisma.kitaJahresmeldung.count({ where: { locationId: H1, stichtag: S4 } })} · „${t.replace(/\s+/g, ' ').slice(0, 70)}"`)
schlecht = await unlesbar(tr.seite, '[data-kita="nachweise"]')
check('… und alles ist lesbar', schlecht.length === 0, schlecht.join(', '))
await bild(tr.seite, '2a-jahresmeldung-abgelehnt')
await nw.locator('[data-kita="meldung-festhalten"]').click()
await tr.seite.waitForSelector('[data-kita="meldung-steht"]', { timeout: 15000 }).catch(() => {})
check('GEGENPROBE: Mit der neuen Zahl vor Augen noch einmal gedrückt — jetzt sind 4 festgehalten, und der Satz ist weg',
  (await prisma.kitaJahresmeldung.findFirst({ where: { locationId: H1, stichtag: S4 } }))?.belegt === 4
    && await anzahl('meldung-abgelehnt') === 0
    && /festgehalten: 4 belegte Plätze/.test(await anzahl('meldung-steht') ? await nw.locator('[data-kita="meldung-steht"]').innerText() : ''))

// Zurück zum ersten Stichtag: Dort sind 4 festgehalten — und mit dem
// nachgetragenen Kind würden heute 5 gezählt.
await stichtagFeld.fill(S)
await vorschauFuer(S)
await tr.seite.waitForSelector('[data-kita="meldung-weicht-ab"]', { timeout: 15000 }).catch(() => {})
check('Ein Kind wurde rückwirkend nachgetragen: Die Seite sagt, dass heute 5 gezählt würden — und dass die festgehaltene Meldung bleibt',
  await nw.locator('[data-kita="meldung-weicht-ab"]').count() === 1
    && /Heute gezählt wären es 5/.test(await nw.locator('[data-kita="meldung-weicht-ab"]').innerText())
    && /bleibt, wie sie ist/.test(await nw.locator('[data-kita="meldung-weicht-ab"]').innerText())
    && (await prisma.kitaJahresmeldung.findUnique({ where: { id: gespeichert.id } })).belegt === 4)
check('… und was festgehalten ist, steht weiter mit 4 da: im Satz darüber und in der Liste — nicht mit den 5 von heute',
  /festgehalten: 4 belegte Plätze/.test(await nw.locator('[data-kita="meldung-steht"]').innerText())
    && (await nw.locator(`[data-meldung="${gespeichert.id}"]`).innerText()).replace(/\s+/g, ' ').includes(`${de(S)} 4 belegte Plätze`)
    && await nw.locator('[data-kita="meldung-liste"] [data-meldung]').count() === 2,
  (await nw.locator('[data-kita="meldung-liste"]').innerText()).replace(/\s+/g, ' '))
schlecht = await unlesbar(tr.seite, '[data-kita="nachweise"]')
check('Auch jetzt ist jeder Knopf und Verweis lesbar', schlecht.length === 0, schlecht.join(', '))
await bild(tr.seite, '2b-jahresmeldung-festgehalten')

await stichtagFeld.fill('')
check('Ohne Stichtag steht keine Zahl da und kein Knopf — sondern die Bitte, einen zu wählen (die Liste der festgehaltenen bleibt)',
  /Bitte einen Stichtag wählen/.test(await anzahl('meldung-wartet') ? await nw.locator('[data-kita="meldung-wartet"]').innerText() : '')
    && await anzahl('meldung-vorschau') === 0 && await anzahl('meldung-festhalten') === 0 && await anzahl('meldung-liste') === 1)

// ══ 3. Das Blatt ═══════════════════════════════════════════════════════════
console.log('\n=== 3. Das Blatt zum Ausdrucken ===')
const blatt = await tr.ctx.newPage()
await blatt.goto(`${BASIS}/jahresmeldung/${gespeichert.id}`, { waitUntil: 'domcontentloaded' })
await blatt.waitForSelector('[data-meldeblatt="zahl"]', { timeout: 30000 }).catch(() => {})
t = await blatt.locator('[data-meldeblatt="blatt"]').innerText()
check('Auf dem Blatt: Träger, Einrichtung, Stichtag, die Rechtsgrundlage — und die Zahl 4, nicht 5',
  (await blatt.locator('[data-meldeblatt="zahl"]').innerText()).trim() === '4'
    && (await blatt.locator('[data-meldeblatt="standort"]').innerText()).trim() === 'Browserhaus Nachweise'
    && (await blatt.locator('[data-meldeblatt="stichtag"]').innerText()).trim() === de(S)
    && /§47 Abs\. 1 SGB VIII/.test(t) && /Kita Regenbogen/.test(t))
check('… mit beiden Aufteilungen und dem Zeitpunkt, an dem sie festgehalten wurde',
  new RegExp(`${NAME_G1}\\s+3`).test(await blatt.locator('[data-meldeblatt="gruppen"]').innerText())
    && /3 bis unter 6 Jahre\s+2/.test(await blatt.locator('[data-meldeblatt="alter"]').innerText())
    && /Festgehalten am \d{2}\.\d{2}\.\d{4}, \d{2}:\d{2} Uhr/.test(await blatt.locator('[data-meldeblatt="festgehalten"]').innerText()))
check('Auf dem Blatt steht kein Kind — und nicht, wer es festgehalten hat',
  ![NAME, ...VORNAMEN, 'gf@kita-regenbogen.de'].some(w => t.includes(w)))
await bild(blatt, '3-meldeblatt')
await blatt.emulateMedia({ media: 'print' })
const pdf = await blatt.pdf({ format: 'A4', printBackground: false })
const seiten = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length
check('Im Druck fehlt der Knopf, das Blatt passt auf EINE Seite A4',
  !(await blatt.locator('[data-meldeblatt="drucken"]').isVisible()) && await blatt.locator('[data-meldeblatt="blatt"]').isVisible() && seiten === 1,
  `${seiten} Seite(n)`)
await blatt.emulateMedia({ media: 'screen' })
check('GEGENPROBE: Am Bildschirm ist der Knopf zu sehen', await blatt.locator('[data-meldeblatt="drucken"]').isVisible())
await blatt.close()

const fremdesBlatt = await sitzung('leitung@kita-regenbogen.de')
await fremdesBlatt.seite.goto(`${BASIS}/jahresmeldung/${gespeichert.id}`, { waitUntil: 'domcontentloaded' })
await fremdesBlatt.seite.waitForFunction(() => !/Wird geladen/.test(document.body.innerText), { timeout: 30000 }).catch(() => {})
t = await text(fremdesBlatt.seite)
check('Die Leitung eines ANDEREN Hauses bekommt dieses Blatt nicht: keine Zahl, nur „nicht gefunden"',
  await fremdesBlatt.seite.locator('[data-meldeblatt="zahl"]').count() === 0 && /Meldung nicht gefunden/.test(t), t.trim().slice(0, 60))

// ══ 4. Die Standortleitung und das Telefon ═════════════════════════════════
console.log('\n=== 4. Die Standortleitung — und die Tabelle am Telefon ===')
await fremdesBlatt.seite.goto(`${BASIS}/admin/kita`, { waitUntil: 'domcontentloaded' })
await fremdesBlatt.seite.waitForSelector('[data-kita-reiter="nachweise"]', { timeout: 30000 }).catch(() => {})
await fremdesBlatt.seite.locator('[data-kita-reiter="nachweise"]').click()
await fremdesBlatt.seite.waitForSelector('[data-kita="nachweise"]', { timeout: 30000 }).catch(() => {})
check('Die Standortleitung hat den Reiter auch — für IHR Haus, ohne Auswahl eines anderen',
  await fremdesBlatt.seite.locator('[data-kita="nachweise"]').count() === 1
    && await fremdesBlatt.seite.locator('select[name="nachweis-haus"]').count() === 0
    && !(await fremdesBlatt.seite.locator('[data-kita="belegung-csv"]').getAttribute('href')).includes(H1))
await fremdesBlatt.ctx.close()

const tel = await sitzung('gf@kita-regenbogen.de', true)
await tel.seite.goto(`${BASIS}/company/kita`, { waitUntil: 'domcontentloaded' })
await tel.seite.waitForSelector('[data-kita-reiter="nachweise"]', { timeout: 30000 }).catch(() => {})
await tel.seite.locator('[data-kita-reiter="nachweise"]').click()
await tel.seite.waitForSelector('[data-kita="nachweise"]', { timeout: 30000 }).catch(() => {})
// Ohne Auswahl lädt die Seite das erste Haus des Trägers — das ist das
// Prüfhaus. Es gleich noch einmal zu wählen, ist der Fall weiter unten.
const zuerstGeladen = await tel.seite.locator('[data-kita="nachweise"]').getAttribute('data-haus')
// Haus und Jahr unmittelbar nacheinander, OHNE auf die erste Antwort zu warten —
// und die erste Antwort kommt absichtlich später als die zweite.
let erste = true
await tel.ctx.route('**/api/kita/auswertung**', async route => {
  const verspaeten = erste
  erste = false
  if (verspaeten) await new Promise(f => setTimeout(f, 1500))
  await route.continue().catch(() => {})
})
await tel.seite.locator('select[name="nachweis-haus"]').selectOption(H1)
await tel.seite.locator('select[name="nachweis-jahr"]').selectOption(String(J))
await geladen(tel.seite, H1, J)
await tel.seite.waitForTimeout(2500)   // länger als die verspätete erste Antwort
check('Schnell erst das Haus, dann das Jahr gewechselt — und die ERSTE Antwort kommt zuletzt: Es bleibt beim gewählten Haus im gewählten Jahr',
  await tel.seite.locator(`[data-kita="nachweise"][data-haus="${H1}"][data-jahr="${J}"]`).count() === 1
    && await tel.seite.locator('select[name="nachweis-haus"]').inputValue() === H1
    && await tel.seite.locator('select[name="nachweis-jahr"]').inputValue() === String(J)
    && await tel.seite.locator('[data-monat]').count() === 12,
  `geladen: ${await tel.seite.locator('[data-kita="nachweise"]').getAttribute('data-haus')} / ${await tel.seite.locator('[data-kita="nachweise"]').getAttribute('data-jahr')}`)
const tabelle = await tel.seite.locator('[data-kita="belegung-tabelle"]').evaluate(el => {
  const rahmen = el.parentElement.getBoundingClientRect()
  // Jede Zelle der Märzzeile muss GANZ im Rahmen der Tabelle liegen.
  const zellen = Array.from(el.querySelectorAll('tbody tr')[2].querySelectorAll('td')).map(td => td.getBoundingClientRect())
  return {
    breit: el.scrollWidth, platz: el.parentElement.clientWidth,
    ganzZuSehen: zellen.every(z => z.left >= rahmen.left - 1 && z.right <= rahmen.right + 1 && z.width > 0),
    kopf: Array.from(el.querySelectorAll('thead th')).map(th => th.innerText.trim()).join(' | '),
  }
})
check('Am Telefon passt die Tabelle GANZ auf den Bildschirm: keine Spalte hängt aus dem Bild, nichts muss geschoben werden',
  tabelle.breit <= tabelle.platz && tabelle.ganzZuSehen && await ueberbreit(tel.seite) === 0,
  `Tabelle ${tabelle.breit}px in ${tabelle.platz}px · Seite +${await ueberbreit(tel.seite)}px`)
check('… mit kurzen Überschriften — und darunter steht, was sie heißen',
  tabelle.kopf === 'Monat | Tage | Ø bel. | Ø da | Quote | Std.'
    && /Ø da: anwesende Kinder im Schnitt/.test(await tel.seite.locator('[data-kita="belegung-hinweise"]').innerText()), tabelle.kopf)
check('Die Vorschau der Jahresmeldung steht auch dann da, wenn das schon geladene Haus noch einmal gewählt wurde',
  zuerstGeladen === H1 && await tel.seite.locator('[data-kita="meldung-vorschau"]').count() === 1
    && /^\d+$/.test((await tel.seite.locator('[data-kita="meldung-zahl"]').innerText()).trim()),
  `zuerst geladen: ${zuerstGeladen}`)
// Inzwischen ist das nachgetragene Kind dabei: belegt 5, 5 und 6 statt 4, 4 und 5.
check('… und die Zahlen stimmen auch hier — mit dem nachgetragenen Kind: März 3 | 5,3 | 2,3 | 43,8 % | 33',
  await zeile(tel.seite, `[data-monat="${J}-03"]`) === '3 | 5,3 | 2,3 | 43,8 % | 33', await zeile(tel.seite, `[data-monat="${J}-03"]`))
schlecht = await unlesbar(tel.seite, '[data-kita="nachweise"]')
check('Auch am Telefon ist jeder Knopf und Verweis lesbar', schlecht.length === 0, schlecht.join(', '))
await bild(tel.seite, '4-nachweise-telefon')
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
    && await prisma.kitaJahresmeldung.count({ where: { locationId: { in: [H1, H2] } } }) === 0)
await prisma.$disconnect()

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
process.exit(fail > 0 ? 1 : 0)
