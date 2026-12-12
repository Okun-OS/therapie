// Nachweis (Browser) §338: Die Hinweise der Abrechnung — was auf dem Bildschirm steht.
//
//     node --env-file=.env pruefungen/browser/lohn-hinweise.mjs
//
// WORUM ES GEHT
// Die Vorbereitung eines Monats gibt Hinweise zurück — je Person (die
// Jahresgrenze einer Einmalzahlung, die Märzklausel, eine Pfändung …), wer
// NICHT abgerechnet wurde und warum, und was den Betrieb betrifft. Die Seite
// zeigte davon eine kurze Meldung mit der Zusammenfassung. Die Hinweise je
// Person zeigte sie nie; nach dem Neuladen war auch der Rest weg. Gefunden am
// 09.12.2026 bei §334 — dessen Prüfung las die Antwort der Schnittstelle und
// war grün.
//
// `d27` prüft an der Schnittstelle, dass die Hinweise gespeichert werden. Ob
// sie dann DASTEHEN, sieht nur, wer die Seite öffnet:
//
//   NACH DEM LAUF             Der Kasten über der Liste nennt, wer keine
//                             Abrechnung hat und warum, und was den Betrieb
//                             betrifft; an der Abrechnung mit Hinweis steht
//                             eine Marke, und der Hinweis steht aufgeklappt da.
//   NACH DEM NEULADEN         Alles steht noch da (zugeklappt, mit der Marke).
//   ERSETZEN, NICHT ANHÄUFEN  Ein zweiter Lauf ändert die Zahl nicht; ist der
//                             Grund behoben, ist die Marke weg.
//
// Und die Grundsätze aus §318, die diese Seite verletzte — an der Stelle, an
// der es am teuersten ist:
//
//   DIE LETZTE ANFRAGE GEWINNT   Wer schnell den Monat wechselt, konnte die
//                                Abrechnungen des einen Monats unter der
//                                Überschrift des anderen sehen — mit dem
//                                Knopf „Genehmigen" daneben.
//   NICHTS VOM ALTEN MONAT       Bis die Antwort da ist, steht vom vorigen
//                                Monat nichts mehr da.
//   EIN FEHLER IST EIN FEHLER    Bei einem Fehler des Servers hieß es „Noch
//                                keine Abrechnungen für diesen Monat", mit
//                                dem Knopf „Erste Abrechnung erstellen"; ohne
//                                Netz drehte sich das Rad für immer.
//
// UND WAS DIESE PRÜFUNG BEIM ERSTEN LAUF SELBST FAND
// In einem Monat ohne Abrechnung gab es den Knopf „Abrechnung vorbereiten"
// nicht. Er stand in der Gruppe, die erst erscheint, wenn es schon eine
// Abrechnung gibt. Wer einen neuen Monat begann, konnte den Lohnlauf nicht
// starten, ohne vorher eine einzelne Abrechnung von Hand anzulegen. Jede
// Prüfung davor hatte den Lauf an der Schnittstelle gestartet — und dort gibt
// es ihn immer. Der erste Lauf dieser Prüfung startet deshalb aus dem LEEREN
// Monat, mit dem Knopf, der dort steht.
//
// DER FALL STEHT FEST — ein eigener Betrieb, Dezember 2026
//   Hinweis Grenze     Eintritt 16.03.2026, 6.500 € im Monat, 6.500 €
//                      Weihnachtsgeld: Die Jahresgrenze der Krankenversicherung
//                      ist ausgeschöpft — der Rechenkern meldet es mit Zahlen
//                      (§334). Dazu Steuerklasse 6: ein ZWEITER Hinweis an
//                      derselben Abrechnung — an einem einzigen sähe man
//                      nicht, ob die Marke zählt oder immer „1" sagt. Ihre
//                      Krankenkasse hat keinen hinterlegten Umlagesatz: der
//                      Hinweis zum Betrieb.
//   Ohne Hinweis       3.000 € im Monat — nichts zu melden.
//   Ohne Stammdaten    keine Lohn-Stammdaten → nicht abgerechnet.
//   Ausgetreten        Austritt 31.10.2026 → im Dezember nicht beschäftigt.
//   Ohne Freigabe      Stundenlohn, im Dezember gestempelt, der Monat nicht
//                      freigegeben → nicht abgerechnet (§136).
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigener Betrieb; am Ende restlos entfernt),
// nichts Gedeckeltes zählen (verglichen werden Namen und Texte), jede
// Fähigkeit mit Gegenprobe. Und die fünfte: Was auf der Seite STEHT, ist
// nicht, was man SIEHT — die Bildschirmfotos werden angesehen
// (`KITA_BILDER=<Ordner>`), und was sich messen lässt, wird gemessen.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const JAHR = 2026, MONAT = 12
const KUNDE = 'lh-pruef-betrieb', ORT = 'lh-pruef-haus', MAIL = 'lh-pruef-gf@pruefung.test', MAIL_LEITUNG = 'lh-pruef-leitung@pruefung.test'
const GRENZE = 'lh-pruef-grenze', RUHIG = 'lh-pruef-ruhig', STAMM = 'lh-pruef-stamm', AUSTRITT = 'lh-pruef-austritt', ZEITEN = 'lh-pruef-zeiten'
const NAME = {
  [GRENZE]: 'Hinweis Grenze (Prüfung)', [RUHIG]: 'Ohne Hinweis (Prüfung)', [STAMM]: 'Ohne Stammdaten (Prüfung)',
  [AUSTRITT]: 'Ausgetreten (Prüfung)', [ZEITEN]: 'Ohne Freigabe (Prüfung)',
}
const EIGENE = [GRENZE, RUHIG, STAMM, AUSTRITT, ZEITEN]
const KASSE = 'Prüfkasse LH'
const SATZ_GRENZE = 'Kranken- und Pflegeversicherung: Jahresgrenze 55.218,75 € (285 SV-Tage), davon bisher beitragspflichtig 55.218,75 € — beitragspflichtig sind 0,00 € von 6.500,00 €.'
const KEINE_VERBINDUNG = 'Keine Verbindung — bitte gleich noch einmal versuchen.'
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

let ok = 0, fehl = 0
const SOFORT_ENDEN = process.env.PRUEF_SOFORT_ENDEN === '1'   // für Gegenproben, siehe `kita-tuer.mjs`
const check = (name, wahr, info = '') => {
  if (wahr) { ok++; console.log(`  ✓ PASS  ${name}`) }
  else {
    fehl++; console.log(`  ✗ FAIL  ${name}${info ? `\n           ${info}` : ''}`)
    if (SOFORT_ENDEN) schluss()
  }
}

// ── Aufräumen ───────────────────────────────────────────────────────────────
/** Jede Tabelle mit einer Spalte `customerId` — auch die, die diese Prüfung nicht kennt (siehe `zuschlagsuebersicht.mjs`). */
async function tabellenMitKunde() {
  return (await prisma.$queryRaw`
    SELECT table_name AS name FROM information_schema.columns
    WHERE table_schema = current_schema() AND column_name = 'customerId' ORDER BY table_name`).map(t => t.name)
}
async function resteDesBetriebs() {
  const reste = []
  for (const t of await tabellenMitKunde()) {
    const [{ n }] = await prisma.$queryRawUnsafe(`SELECT count(*)::int AS n FROM "${t}" WHERE "customerId" = $1`, KUNDE)
    if (n > 0) reste.push(`${t}: ${n}`)
  }
  const zeiten = await prisma.timeLog.count({ where: { employeeId: { in: EIGENE } } })
  if (zeiten > 0) reste.push(`TimeLog: ${zeiten}`)
  return reste
}
async function wegraeumen() {
  const konten = (await prisma.user.findMany({ where: { email: { in: [MAIL, MAIL_LEITUNG] } }, select: { id: true } })).map(u => u.id)
  await prisma.auditLog.deleteMany({ where: { OR: [{ userId: { in: konten } }, { entityId: { in: EIGENE } }] } })
  await prisma.timeLog.deleteMany({ where: { employeeId: { in: EIGENE } } })
  for (const t of await tabellenMitKunde()) {
    if (t === 'Customer') continue
    await prisma.$executeRawUnsafe(`DELETE FROM "${t}" WHERE "customerId" = $1`, KUNDE)
  }
  await prisma.user.deleteMany({ where: { email: { in: [MAIL, MAIL_LEITUNG] } } })
  await prisma.customer.deleteMany({ where: { id: KUNDE } })
}
let abgebrochen = false
let browser
async function schluss() {
  await browser?.close().catch(() => undefined)
  await wegraeumen().catch(e => console.error('Aufräumen gescheitert:', e))
  await prisma.$disconnect().catch(() => undefined)
  console.log(`\n${ok}/${ok + fehl} Checks bestanden`)
  process.exit(fehl ? 1 : 0)
}
for (const ereignis of ['uncaughtException', 'unhandledRejection']) {
  process.on(ereignis, async fehler => {
    if (abgebrochen) return
    abgebrochen = true
    console.error(`\n✗ Die Prüfung ist abgebrochen: ${fehler?.stack ?? fehler}`)
    await browser?.close().catch(() => undefined)
    await wegraeumen().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    await prisma.$disconnect().catch(() => undefined)
    process.exit(1)
  })
}

// ── Der eigene Betrieb ──────────────────────────────────────────────────────
await wegraeumen()
await prisma.customer.create({
  data: { id: KUNDE, name: 'Hinweisbetrieb (Browser-Prüfung)', contactName: 'Prüfung', contactEmail: MAIL, status: 'active', plan: 'starter', seatsLicensed: 10, createdAt: '2024-01-01' },
})
await prisma.user.create({
  data: { email: MAIL, name: 'Prüf Geschäftsführung', role: 'company', passwordHash: await bcrypt.hash('Test1234!', 4), customerId: KUNDE },
})
await prisma.location.create({
  data: { id: ORT, customerId: KUNDE, name: 'Hinweishaus (Browser-Prüfung)', address: 'Prüfweg 338', city: 'Berlin', state: 'BE', bundesland: 'BE', adminId: 'lh-pruefung' },
})
// Die Standortleitung dieses Hauses — sie öffnet dieselbe Seite unter `/admin/payroll` (Abschnitt 7).
await prisma.user.create({
  data: { email: MAIL_LEITUNG, name: 'Prüf Standortleitung', role: 'admin', passwordHash: await bcrypt.hash('Test1234!', 4), customerId: KUNDE, locationId: ORT },
})
for (const id of EIGENE) {
  await prisma.employee.create({ data: { id, name: NAME[id], email: `${id}@pruefung.test`, role: 'Fachkraft', position: 'Fachkraft', weeklyHours: 40, joinedAt: '2024-01-01', locationId: ORT, customerId: KUNDE } })
}

// Die Stammdaten gehen durch die Schnittstelle — wie im Betrieb, und damit in der Form, die der Lohnlauf erwartet.
const anmeldung = await fetch(`${BASIS}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: MAIL, password: 'Test1234!' }) })
const gf = (anmeldung.headers.getSetCookie?.() ?? []).map(c => c.split(';')[0]).join('; ')
const sende = async (pfad, methode, daten) => {
  const r = await fetch(`${BASIS}${pfad}`, { method: methode, headers: { 'Content-Type': 'application/json', cookie: gf }, body: daten === undefined ? undefined : JSON.stringify(daten) })
  return { status: r.status, body: await r.json().catch(() => ({})) }
}
const stammdaten = (id, nummer, mehr) => sende(`/api/employees/${id}/payroll-profile`, 'PUT', {
  personalnummer: nummer, steuerId: `200000000${nummer.slice(-2)}`, eintrittsdatum: '2024-03-01',
  steuerklasse: 1, kinderfreibetraege: 0, konfession: 'keine', bundesland: 'Berlin',
  versicherungsart: 'GKV', zusatzbeitrag: 2.9, krankenkasse: KASSE, hatKinder: true, kinderUnter25: 1,
  iban: 'DE02120300000000202051', kontoinhaber: NAME[id], elstamStand: `${JAHR}-12-01`,
  lohnart: 'monat', beschaeftigungsart: 'regulaer', monatsgehalt: 3000, ...mehr,
})
const angelegt = [
  await stammdaten(GRENZE, '9338', { eintrittsdatum: `${JAHR}-03-16`, monatsgehalt: 6500, steuerklasse: 6 }),
  await stammdaten(RUHIG, '9339', {}),
  await stammdaten(AUSTRITT, '9340', { austrittsdatum: `${JAHR}-10-31` }),
  await stammdaten(ZEITEN, '9341', { lohnart: 'stunde', stundenlohn: 20, monatsgehalt: undefined }),
]
// Die früheren Monate von „Hinweis Grenze" — wie in `d26`, Fall D. Der November und der Oktober dienen weiter unten
// auch als die Monate, zwischen denen geblättert wird: Dort steht genau EINE Abrechnung.
const KV = 5812.5
for (const z of [{ monat: 3, svBrutto: 3250, svTage: 15, rv: 3250, kv: 2906.25 }, ...Array.from({ length: 8 }, (_, i) => ({ monat: i + 4, svBrutto: 6500, svTage: 30, rv: 6500, kv: KV }))]) {
  await prisma.payrollEntry.create({
    data: {
      employeeId: GRENZE, employeeName: NAME[GRENZE], customerId: KUNDE, locationId: ORT, year: JAHR, month: z.monat, status: 'approved',
      monthlyWage: z.svBrutto, brutto: z.svBrutto, netto: z.svBrutto, steuerBrutto: z.svBrutto, svBrutto: z.svBrutto, svTage: z.svTage,
      beitragspflichtigRv: z.rv, beitragspflichtigKv: z.kv,
    },
  })
}
await prisma.timeLog.create({ data: { employeeId: ZEITEN, locationId: ORT, date: `${JAHR}-12-01`, clockIn: '08:00', clockOut: '12:00', totalMinutes: 240, breakMinutes: 0, quelle: 'app' } })
const praemie = await sende('/api/payroll/einmalzahlung', 'POST', { employeeId: GRENZE, jahr: JAHR, monat: MONAT, art: 'weihnachtsgeld', betrag: 6500, bezeichnung: 'Weihnachtsgeld (Browser-Prüfung)' })

// ── Browser ─────────────────────────────────────────────────────────────────
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const ausnahmen = []
/** Ein Fenster, angemeldet als Geschäftsführung des eigenen Betriebs — oder als `mail`. `mehr` für das Fenster ohne Dienst. */
async function fenster(mehr = {}, mail = MAIL) {
  const k = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: BILDER ? 2 : 1, locale: 'de-DE', ...mehr })
  k.setDefaultTimeout(12000)
  k.setDefaultNavigationTimeout(60000)
  await k.addInitScript(() => {
    try {
      localStorage.setItem('okun_whats_new_v2_location_model', '1')
      for (const r of ['employee', 'admin', 'company', 'okun']) localStorage.setItem(`okun_tour_done_v6:${r}`, '1')
    } catch { /* kein Speicher in diesem Dokument */ }
  })
  k.on('page', s => s.on('pageerror', e => {
    if (!/Failed to fetch|NetworkError|The operation was aborted/i.test(String(e.message))) ausnahmen.push(String(e.message).slice(0, 160))
  }))
  const s = await k.newPage()
  let angemeldet = false
  for (let anlauf = 1; anlauf <= 3 && !angemeldet; anlauf++) {
    if (!s.url().includes('/login')) await s.goto(`${BASIS}/login`, { waitUntil: 'domcontentloaded' })
    await s.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
    await s.waitForTimeout(2000)
    await s.fill('input[type="email"]', mail).catch(() => {})
    await s.fill('input[type="password"]', 'Test1234!').catch(() => {})
    await s.click('button[type="submit"]', { force: true }).catch(() => {})
    await s.waitForFunction(() => !location.pathname.startsWith('/login'), { timeout: 20000 }).catch(() => {})
    angemeldet = !s.url().includes('/login')
  }
  if (!angemeldet) {
    console.log(`\n✗ Die Anmeldung (${mail}) ist nicht durchgegangen — nichts gemessen.`)
    await browser.close(); await wegraeumen(); await prisma.$disconnect(); process.exit(1)
  }
  return { ctx: k, seite: s }
}
const { ctx, seite } = await fenster()
// Die Unternehmensebene öffnet die Abrechnungen unter `/company/payroll` — dieselbe Seite wie `/admin/payroll`,
// unter ihrem eigenen Rahmen (§131). Unter `/admin` landet sie wortlos wieder auf ihrer Übersicht.

/**
 * Warten, bis die Seite GELADEN hat — nicht eine feste Zeit.
 *
 * Hier stand `waitForLoadState('networkidle')` und ein paar hundert Millisekunden. Das erste kehrt sofort zurück,
 * sobald die Seite einmal geladen war; gewartet wurde also nur die feste Zeit. Auf einem warmen Server reicht
 * sie. In der Runde der Gegenproben — der Server übersetzt nach jeder Veränderung neu — las die Prüfung die Seite,
 * bevor der Monat da war, und der UNVERÄNDERTE Lauf war rot. Gewartet wird jetzt auf das, worauf es ankommt: dass
 * die Seite nicht mehr lädt (`data-lohn="laedt"`). Die kurze Frist davor lässt der Seite Zeit, mit dem Laden
 * überhaupt anzufangen.
 */
const ruhe = async (danach = 400, s = seite) => {
  await s.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
  await s.waitForSelector('[data-lohn="monat"]', { timeout: 60000 }).catch(() => {})
  await s.waitForTimeout(250)
  await s.waitForFunction(() => !document.querySelector('[data-lohn="laedt"]'), null, { timeout: 30000 }).catch(() => {})
  await s.waitForTimeout(danach)
}
const bild = async (name, s = seite) => {
  if (!BILDER) return
  await s.screenshot({ path: `${BILDER}/lohn-hinweise-${name}.png`, fullPage: true }).catch(() => {})
}
const monatsknopf = (richtung, s = seite) => s.locator(`button[aria-label="${richtung < 0 ? 'Vorheriger Monat' : 'Nächster Monat'}"]`).click().catch(() => {})
/** Zum Monat blättern — die Seite öffnet im laufenden Monat, und der ist nur im Dezember 2026 der der Prüfung. */
async function zumMonat(jahr, monat, s = seite) {
  await s.waitForSelector('[data-lohn="monat"]', { timeout: 60000 }).catch(() => {})
  for (let i = 0; i < 80; i++) {
    const [name, j] = ((await s.locator('[data-lohn="monat"]').innerText().catch(() => '')) || '').trim().split(' ')
    const ist = Number(j) * 12 + MONATE.indexOf(name), soll = jahr * 12 + (monat - 1)
    if (!Number.isFinite(ist) || ist === soll) break
    await monatsknopf(ist > soll ? -1 : 1, s)
    await s.waitForTimeout(80)
  }
  await ruhe(500, s)
}

/** Was auf der Seite steht — gelesen, nicht gerechnet. */
const lesen = (s = seite) => s.evaluate(() => {
  const t = el => (el?.innerText ?? '').replace(/\s+/g, ' ').trim()
  const eins = a => document.querySelector(a)
  const alle = a => Array.from(document.querySelectorAll(a))
  return {
    monat: t(eins('[data-lohn="monat"]')),
    kasten: !!eins('[data-lohn="hinweise"]'),
    kopf: t(eins('[data-lohn="hinweise-kopf"]')),
    ohneKopf: t(eins('[data-lohn="hinweise-ohne-abrechnung"] h3')),
    // „Ohne Abrechnung", nach dem Grund: die Überschrift des Grundes, ob die Erklärung zur Freigabe darunter steht, die Personen.
    ohne: alle('[data-lohn="hinweise-grund"]').map(g => ({
      art: g.getAttribute('data-art'),
      kopf: t(g.querySelector('p')),
      erklaerung: /Solange der Monatsabschluss offen ist/.test(g.innerText),
      personen: Array.from(g.querySelectorAll('[data-lohn="hinweise-person"]')).map(li => ({
        name: t(li.querySelector('[data-lohn="hinweise-name"]')), texte: Array.from(li.querySelectorAll('[data-lohn="hinweise-text"]')).map(t),
      })),
    })),
    summen: alle('[data-lohn="summe"]').map(t),
    // Die Knöpfe, die mit den geladenen Abrechnungen etwas TUN — eine Datei schreiben, Belege zustellen. Sie hängen
    // nur daran, dass Abrechnungen geladen sind; stehen die des alten Monats noch im Zustand, stehen auch sie da.
    dateien: alle('button').map(t).filter(x => ['CSV Export', 'Belege zustellen', 'SEPA-Datei', 'DATEV-Export'].includes(x)),
    // Wohin der Kasten führt: der Verweis zum Monatsabschluss (nur für die Standortleitung) oder der Satz, wer freigibt.
    zumAbschluss: eins('[data-lohn="hinweise-zum-abschluss"]')?.getAttribute('href') ?? null,
    werFreigibt: t(eins('[data-lohn="hinweise-wer-freigibt"]')) || null,
    verweiseImKasten: alle('[data-lohn="hinweise"] a').map(a => a.getAttribute('href')),
    betrieb: alle('[data-lohn="hinweise-betrieb"] li').map(t),
    anAbrechnungen: t(eins('[data-lohn="hinweise-an-abrechnungen"] p')),
    alleKnopf: eins('[data-lohn="hinweise-alle"]') ? { text: t(eins('[data-lohn="hinweise-alle"]')), gedrueckt: eins('[data-lohn="hinweise-alle"]').getAttribute('aria-pressed') } : null,
    zeilen: alle('[data-lohn="abrechnung"]').map(tr => ({
      name: t(tr.querySelector('[data-lohn="name"]')),
      marke: t(tr.querySelector('[data-lohn="hinweise-marke"]')) || null,
      offen: tr.querySelector('[data-lohn="hinweise-marke"]')?.getAttribute('aria-expanded') ?? null,
      genehmigen: !!Array.from(tr.querySelectorAll('button')).find(b => t(b) === 'Genehmigen'),
    })),
    hinweiszeilen: alle('[data-lohn="hinweise-zeile"] li').map(t),
    hinweiszeileSichtbar: alle('[data-lohn="hinweise-zeile"]').every(tr => { const r = tr.getBoundingClientRect(); return r.height > 20 && r.width > 300 }),
    leer: !!eins('[data-lohn="keine-abrechnungen"]'),
    // Der Lauf des Monats: der Knopf über der Liste (immer) und der im leeren Monat (nur dort).
    vorbereiten: { oben: !!eins('[data-lohn="vorbereiten"]'), leer: !!eins('[data-lohn="vorbereiten-leer"]') },
    // Was auf dem Knopf des Laufs steht — „Wird vorbereitet…", solange einer rechnet.
    laufKnopf: t(eins('[data-lohn="vorbereiten"]')),
    fehler: eins('[data-kita="abrechnungen-fehler"]') ? t(eins('[data-kita="abrechnungen-fehler"] p')) : null,
    laedt: !!eins('[data-lohn="laedt"]'),
    grundlage: t(eins('[data-lohn="grundlage"]')),
  }
}).catch(() => null)
const namen = stand => (stand?.zeilen ?? []).map(z => z.name)
const zeile = (stand, id) => (stand?.zeilen ?? []).find(z => z.name === NAME[id])
/** Die Hinweise des Monats, wie die Schnittstelle sie der Seite gibt — gefragt aus der Seite heraus, mit ihrer Anmeldung. */
const roh = () => seite.evaluate(async ([jahr, monat]) => (await fetch(`/api/payroll?year=${jahr}&month=${monat}`)).json(), [JAHR, MONAT]).catch(() => null)

/** Schrift, die sich vom Grund nicht abhebt: Knöpfe unter 3 : 1, Text unter 4,5 : 1 (siehe `kita-nachweise.mjs`). */
const unlesbar = (s, wo) => s.evaluate(auswahl => {
  const hell = ([r, g, b]) => {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
  }
  const farbe = t => {
    const m = t.match(/rgba?\(([^)]+)\)/)
    if (!m) return null
    const p = m[1].split(',').map(x => parseFloat(x))
    return { rgb: p.slice(0, 3), deckend: p[3] === undefined ? 1 : p[3] }
  }
  // Ein halb durchsichtiger Grund (der Streifen der aufgeklappten Zeile) liegt über dem Weiß der Karte.
  const grund = el => {
    for (let e = el; e; e = e.parentElement) {
      const f = farbe(getComputedStyle(e).backgroundColor)
      if (f && f.deckend > 0.5) return f.rgb
      if (f && f.deckend > 0.05) return f.rgb.map(v => Math.round(v * f.deckend + 255 * (1 - f.deckend)))
    }
    return [255, 255, 255]
  }
  const schlecht = []
  for (const wurzel of document.querySelectorAll(auswahl)) {
    // JEDES Element mit eigenem Text — auch die Zellen der Tabelle. (Die erste Fassung maß nur Knöpfe, Verweise und
    // Absätze und hieß trotzdem „die ganze Seite".)
    for (const el of wurzel.querySelectorAll('*')) {
      const r = el.getBoundingClientRect()
      const text = Array.from(el.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim()
      const stil = getComputedStyle(el)
      if (r.width === 0 || r.height === 0 || !text) continue
      if (stil.visibility === 'hidden' || Number(stil.opacity) < 0.6 || el.disabled) continue
      const schrift = farbe(stil.color)
      if (!schrift) continue
      const a = hell(schrift.rgb), b = hell(grund(el))
      const k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      const schwelle = el.tagName === 'BUTTON' || el.tagName === 'A' ? 3 : 4.5
      if (k < schwelle) schlecht.push(`„${text.slice(0, 28)}" ${k.toFixed(1)} : 1`)
    }
  }
  return schlecht
}, wo).catch(() => ['nicht gemessen'])
const ueberbreit = (s = seite) => s.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => -1)

const meldungMit = text => seite.locator('[data-meldung]', { hasText: text }).last().innerText({ timeout: 8000 })
  .then(t => t.replace(/\s+/g, ' ').trim()).catch(() => null)
async function vorbereiten(knopf = 'vorbereiten') {
  const antwort = seite.waitForResponse(r => r.url().includes('/api/payroll/vorbereiten'), { timeout: 90000 }).catch(() => null)
  await seite.locator(`[data-lohn="${knopf}"]`).click().catch(() => {})
  const a = await antwort
  const rumpf = a ? await a.json().catch(() => ({})) : {}
  // Die Meldung steht vier Sekunden da. Gelesen wird die, die die Zusammenfassung DIESES Laufs trägt — nicht eine,
  // die von einem Lauf davor noch dasteht.
  const meldung = rumpf.hinweis ? await meldungMit(rumpf.hinweis) : null
  await ruhe(900)
  return { status: a?.status() ?? 0, rumpf, meldung }
}

// ══ 1. Vor dem ersten Lauf ══════════════════════════════════════════════════
console.log('=== 1. Vor dem ersten Lauf ===')
await seite.goto(`${BASIS}/company/payroll`, { waitUntil: 'domcontentloaded' })
await ruhe(800)
await zumMonat(JAHR, MONAT)
let stand = await lesen()
check('Der eigene Betrieb ist eingerichtet: vier Stammdaten gespeichert, das Weihnachtsgeld angelegt',
  angelegt.every(a => a.status < 300) && praemie.status < 300, `Stammdaten ${angelegt.map(a => a.status).join('/')} · Prämie ${praemie.status} ${praemie.body?.error ?? ''}`)
check('Die Seite steht auf Dezember 2026; es gibt noch keine Abrechnung und keinen Kasten mit Hinweisen',
  stand?.monat === 'Dezember 2026' && stand.leer && !stand.kasten && stand.zeilen.length === 0 && stand.fehler === null,
  JSON.stringify({ monat: stand?.monat, leer: stand?.leer, kasten: stand?.kasten, zeilen: stand?.zeilen.length }))
check('Der Lohnlauf lässt sich in einem LEEREN Monat starten: „Abrechnung vorbereiten" steht über der Liste und noch einmal dort, wo sonst die Abrechnungen stehen — die Datei-Knöpfe gibt es ohne Abrechnungen nicht',
  stand?.vorbereiten.oben === true && stand.vorbereiten.leer === true && stand.dateien.length === 0, JSON.stringify({ ...stand?.vorbereiten, dateien: stand?.dateien }))

// ══ 2. Nach dem Lauf ════════════════════════════════════════════════════════
console.log('\n=== 2. Nach dem Lauf: Was er zu sagen hatte, steht da ===')
let lauf = await vorbereiten('vorbereiten-leer')      // aus dem leeren Monat, mit dem Knopf, der dort steht
stand = await lesen()
let daten = await roh()
await bild('1-nach-dem-lauf')
check('Die Meldung nach dem Lauf sagt, für WELCHEN Monat gerechnet wurde — „Dezember 2026: …" — und dahinter steht die Zusammenfassung der Schnittstelle',
  !!lauf.rumpf.hinweis && lauf.meldung === `Dezember 2026: ${lauf.rumpf.hinweis}`, `Meldung „${lauf.meldung}" · Schnittstelle „${lauf.rumpf.hinweis}"`)
const zurGrenze = (daten?.hinweise ?? []).filter(h => h.employeeId === GRENZE)
check('Der Lauf geht durch und rechnet zwei Abrechnungen: „Hinweis Grenze" und „Ohne Hinweis" — und jetzt, mit Abrechnungen, stehen die vier Datei-Knöpfe da',
  lauf.status === 200 && JSON.stringify(namen(stand)) === JSON.stringify([NAME[GRENZE], NAME[RUHIG]])
    && JSON.stringify(stand.dateien) === JSON.stringify(['CSV Export', 'Belege zustellen', 'SEPA-Datei', 'DATEV-Export']),
  `HTTP ${lauf.status} ${lauf.rumpf?.error ?? ''} · ${namen(stand).join(' | ')} · ${JSON.stringify(stand?.dateien)}`)
check('Über der Liste steht der Kasten — mit der Zahl ALLER Hinweise, die die Schnittstelle für diesen Monat nennt',
  stand?.kasten && (daten?.hinweise?.length ?? 0) >= 5 && stand.kopf === `Zu den Abrechnungen dieses Monats: ${daten.hinweise.length} Hinweise`,
  `${stand?.kopf} · Schnittstelle ${daten?.hinweise?.length}`)
const texteOhne = s => s.ohne.reduce((n, g) => n + g.personen.reduce((m, p) => m + p.texte.length, 0), 0)
check('… und jeder davon hat einen Ort auf der Seite: zum Betrieb, bei „keine Abrechnung", an einer Abrechnung — zusammen so viele, wie oben steht',
  stand.betrieb.length + texteOhne(stand) + stand.hinweiszeilen.length === daten.hinweise.length,
  `Betrieb ${stand.betrieb.length} · ohne Abrechnung ${texteOhne(stand)} · an Abrechnungen ${stand.hinweiszeilen.length} · zusammen ${daten.hinweise.length}`)
check('Wer keine Abrechnung hat, steht nach dem GRUND da — zuerst „der Monat ist nicht freigegeben", dann die unvollständigen Stammdaten, dann wer nicht beschäftigt war; jeder mit Namen und dem, was fehlt',
  stand.ohneKopf === '3 Personen haben in diesem Monat keine Abrechnung'
    && JSON.stringify(stand.ohne.map(g => [g.art, g.kopf, g.personen.map(p => p.name)])) === JSON.stringify([
      ['ohneFreigabe', 'Nicht abgerechnet — der Monat ist nicht freigegeben (1)', [NAME[ZEITEN]]],
      ['unvollstaendig', 'Nicht abgerechnet — Lohn-Stammdaten unvollständig (1)', [NAME[STAMM]]],
      ['nichtBeschaeftigt', 'Nicht abgerechnet — in diesem Monat nicht beschäftigt (1)', [NAME[AUSTRITT]]],
    ])
    && stand.ohne[1].personen[0].texte[0] === 'Es fehlt: Lohn-Stammdaten fehlen vollständig.' && stand.ohne[0].personen[0].texte[0].length > 20,
  JSON.stringify(stand.ohne.map(g => [g.art, g.kopf, g.personen])).slice(0, 520))
check('Die Erklärung zur Freigabe steht bei DIESEM Grund und bei keinem anderen',
  JSON.stringify(stand.ohne.map(g => g.erklaerung)) === JSON.stringify([true, false, false]), JSON.stringify(stand.ohne.map(g => [g.art, g.erklaerung])))
check('Die Geschäftsführung bekommt gesagt, WER freigibt — und keinen Verweis nach `/admin`, der sie wortlos auf ihre Übersicht zurückwürfe',
  stand.werFreigibt === 'Den Monat gibt die Standortleitung in ihrer Zeiterfassung frei.' && stand.zumAbschluss === null && !stand.verweiseImKasten.some(h => (h ?? '').startsWith('/admin')),
  JSON.stringify({ wer: stand.werFreigibt, verweise: stand.verweiseImKasten }))
check('Zum Betrieb steht da, was den Betrieb betrifft: der fehlende Umlagesatz der Krankenkasse',
  stand.betrieb.length >= 1 && stand.betrieb.some(t => t.includes(KASSE)) && JSON.stringify([...stand.betrieb].sort()) === JSON.stringify((daten.hinweise ?? []).filter(h => h.employeeId === null).map(h => h.text).sort()),
  stand.betrieb.map(t => t.slice(0, 90)).join(' ‖ '))
check('An der Abrechnung von „Hinweis Grenze" steht eine Marke mit der Zahl ihrer Hinweise — es sind zwei —; „Ohne Hinweis" hat keine',
  zurGrenze.length === 2 && zeile(stand, GRENZE)?.marke === '2 Hinweise' && zeile(stand, RUHIG)?.marke === null,
  `Marke „${zeile(stand, GRENZE)?.marke}" · Schnittstelle ${zurGrenze.length} · ohne Hinweis: ${zeile(stand, RUHIG)?.marke}`)
check('… und nach dem Lauf stehen beide AUFGEKLAPPT da, in einer Zeile unter der Abrechnung: die Jahresgrenze der Einmalzahlung mit ihren Zahlen, und die Steuerklasse 6',
  zeile(stand, GRENZE)?.offen === 'true' && stand.hinweiszeileSichtbar && stand.hinweiszeilen.some(t => t.includes(SATZ_GRENZE))
    && stand.hinweiszeilen.includes('Steuerklasse 6: volle Besteuerung ohne Freibeträge.')
    && JSON.stringify([...stand.hinweiszeilen].sort()) === JSON.stringify(zurGrenze.map(h => h.text).sort()),
  `offen ${zeile(stand, GRENZE)?.offen} · sichtbar ${stand.hinweiszeileSichtbar} · ${stand.hinweiszeilen.map(t => t.slice(0, 80)).join(' ‖ ')}`)
check('Der Kasten sagt, wie viele Hinweise an den Abrechnungen stehen, und bietet an, sie zuzuklappen',
  stand.anAbrechnungen.startsWith('2 Hinweise stehen an 1 Abrechnung') && stand.alleKnopf?.text === 'Alle zuklappen' && stand.alleKnopf.gedrueckt === 'true',
  `${stand.anAbrechnungen} · ${JSON.stringify(stand.alleKnopf)}`)
let schlecht = await unlesbar(seite, '[data-lohn="seite"]')
check('Gemessen, auf der GANZEN Seite: Kein Knopf und keine Schrift hebt sich zu schwach vom Grund ab — im Kasten, an den Marken, in der aufgeklappten Zeile, in der Tabelle und an den Knöpfen; die Seite ist nicht breiter als das Fenster',
  schlecht.length === 0 && await ueberbreit() <= 0, `${schlecht.join(' · ')} · überbreit ${await ueberbreit()}`)
check('Unter den Abrechnungen steht, womit gerechnet wurde — die Größen für 2026, nicht mehr „Stand 2025"; und der Satz endet mit EINEM Punkt',
  stand.grundlage.startsWith('Berechnungsgrundlage dieser Abrechnungen:') && stand.grundlage.includes('2026') && !/Stand 2025/.test(stand.grundlage) && !/\.\./.test(stand.grundlage),
  stand.grundlage.slice(0, 200))

// ══ 3. Nach dem Neuladen ════════════════════════════════════════════════════
console.log('\n=== 3. Nach dem Neuladen steht es noch da ===')
const kopfNachLauf = stand.kopf, ohneNachLauf = JSON.stringify(stand.ohne), betriebNachLauf = JSON.stringify(stand.betrieb)
await seite.reload({ waitUntil: 'domcontentloaded' })
await ruhe(800)
await zumMonat(JAHR, MONAT)
stand = await lesen()
await bild('2-nach-dem-neuladen')
check('Die Seite neu geladen: Der Kasten steht da wie vorher — dieselbe Zahl, dieselben Personen ohne Abrechnung, derselbe Hinweis zum Betrieb',
  stand?.kasten && stand.kopf === kopfNachLauf && JSON.stringify(stand.ohne) === ohneNachLauf && JSON.stringify(stand.betrieb) === betriebNachLauf && texteOhne(stand) === 3,
  `${stand?.kopf} · vorher ${kopfNachLauf}`)
check('Die Marke steht an der Abrechnung; die Hinweise sind zugeklappt (beim bloßen Öffnen stehen auch die da, die jeden Monat dastehen)',
  zeile(stand, GRENZE)?.marke === '2 Hinweise' && zeile(stand, GRENZE)?.offen === 'false' && stand.hinweiszeilen.length === 0 && stand.alleKnopf?.text === 'Alle aufklappen',
  `Marke „${zeile(stand, GRENZE)?.marke}" · offen ${zeile(stand, GRENZE)?.offen} · Zeilen ${stand.hinweiszeilen.length}`)
await seite.locator('[data-lohn="hinweise-marke"]').first().click().catch(() => {})
await seite.waitForTimeout(250)
stand = await lesen()
await bild('3-aufgeklappt')
check('Ein Klick auf die Marke klappt auf: Der Hinweis steht da, sichtbar, mit seinem Text',
  zeile(stand, GRENZE)?.offen === 'true' && stand.hinweiszeileSichtbar && stand.hinweiszeilen.some(t => t.includes(SATZ_GRENZE)))
await seite.locator('[data-lohn="hinweise-marke"]').first().click().catch(() => {})
await seite.waitForTimeout(250)
const wiederZu = await lesen()
await seite.locator('[data-lohn="hinweise-alle"]').click().catch(() => {})
await seite.waitForTimeout(250)
stand = await lesen()
check('… ein zweiter klappt zu; „Alle aufklappen" im Kasten klappt wieder auf und heißt danach „Alle zuklappen"',
  wiederZu?.hinweiszeilen.length === 0 && wiederZu.zeilen.find(z => z.name === NAME[GRENZE])?.offen === 'false'
    && stand.hinweiszeilen.length === zurGrenze.length && stand.alleKnopf?.text === 'Alle zuklappen',
  `zu ${wiederZu?.hinweiszeilen.length} · auf ${stand.hinweiszeilen.length} · ${JSON.stringify(stand.alleKnopf)}`)

// ══ 4. Ersetzen, nicht anhäufen ═════════════════════════════════════════════
console.log('\n=== 4. Ein zweiter Lauf ersetzt; ein behobener Hinweis verschwindet ===')
lauf = await vorbereiten()
stand = await lesen()
check('Zweimal vorbereitet: Im Kasten steht dieselbe Zahl wie nach dem ersten Lauf, an der Abrechnung dieselbe Marke',
  lauf.status === 200 && stand.kopf === kopfNachLauf && zeile(stand, GRENZE)?.marke === '2 Hinweise',
  `${stand.kopf} · vorher ${kopfNachLauf}`)
for (const z of (await sende(`/api/payroll/einmalzahlung?jahr=${JAHR}&monat=${MONAT}`, 'GET')).body.zahlungen ?? []) {
  await fetch(`${BASIS}/api/payroll/einmalzahlung?id=${z.id}`, { method: 'DELETE', headers: { cookie: gf } })
}
lauf = await vorbereiten()
stand = await lesen()
daten = await roh()
check('Das Weihnachtsgeld ist gelöscht und der Monat neu vorbereitet: Der Hinweis zur Jahresgrenze ist weg, und die Marke zählt jetzt EINEN (die Steuerklasse 6 bleibt) — die übrigen Hinweise stehen weiter da',
  lauf.status === 200 && zeile(stand, GRENZE)?.marke === '1 Hinweis' && JSON.stringify(stand.hinweiszeilen) === JSON.stringify(['Steuerklasse 6: volle Besteuerung ohne Freibeträge.']) && !JSON.stringify(stand).includes('Jahresgrenze')
    && texteOhne(stand) === 3 && stand.betrieb.length >= 1 && stand.kopf === `Zu den Abrechnungen dieses Monats: ${daten.hinweise.length} Hinweise`
    && daten.hinweise.length === Number(kopfNachLauf.match(/(\d+) Hinweis/)?.[1]) - 1,
  `${stand.kopf} · Marke ${zeile(stand, GRENZE)?.marke} · vorher ${kopfNachLauf}`)

// ══ 5. Die letzte Anfrage gewinnt ═══════════════════════════════════════════
console.log('\n=== 5. Schnell den Monat gewechselt: die letzte Anfrage gewinnt ===')
const monatDer = url => url.pathname === '/api/payroll' ? Number(url.searchParams.get('month')) : 0
// Eine abgefangene Adresse wird nur wieder frei, wenn `unroute` DIESELBE Funktion bekommt — eine neue, die dasselbe
// tut, lässt die alte stehen. (So blieb beim ersten Lauf dieser Prüfung der Oktober gesperrt, und ein Check war rot,
// an dem das Programm nichts falsch gemacht hatte.)
const istNovember = url => monatDer(url) === 11
const istOktober = url => monatDer(url) === 10
let freigeben
const tor = new Promise(f => { freigeben = f })
// Die ANTWORT aufhalten, nicht die Anfrage: Der Server hat längst geantwortet, die Seite bekommt es erst später.
await ctx.route(istNovember, async route => {
  const antwort = await route.fetch().catch(() => null)
  await tor
  if (antwort) await route.fulfill({ response: antwort }).catch(() => {})
  else await route.abort().catch(() => {})
})
await monatsknopf(-1)                      // → November; die Antwort hängt
await seite.waitForTimeout(600)
const waehrend = await lesen()
check('Solange die Antwort für den November aussteht, steht vom Dezember nichts mehr da — keine Abrechnung, kein Kasten, kein „Genehmigen", und statt der Summen ein Strich',
  waehrend?.monat === 'November 2026' && waehrend.laedt && waehrend.zeilen.length === 0 && !waehrend.kasten && !waehrend.leer
    && JSON.stringify(waehrend.summen) === JSON.stringify(['—', '—', '—']),
  JSON.stringify({ monat: waehrend?.monat, laedt: waehrend?.laedt, zeilen: waehrend?.zeilen.length, kasten: waehrend?.kasten, summen: waehrend?.summen }))
check('… und kein Knopf, der mit den Abrechnungen des Dezembers eine Datei für den November schriebe: „CSV Export", „SEPA-Datei", „DATEV-Export" und „Belege zustellen" sind weg, bis der November geladen ist',
  waehrend?.dateien.length === 0, JSON.stringify(waehrend?.dateien))
await monatsknopf(1)                       // → Dezember; diese Antwort kommt sofort
await seite.waitForFunction(() => document.querySelectorAll('[data-lohn="abrechnung"]').length === 2, null, { timeout: 15000 }).catch(() => {})
const dezember = await lesen()
freigeben()                                // jetzt erst trifft die Antwort für den November ein
await seite.waitForTimeout(1200)
stand = await lesen()
await ctx.unroute(istNovember).catch(() => {})
check('Zurück im Dezember, und DANACH kommt die verspätete Antwort für den November: Unter „Dezember 2026" stehen weiter die zwei Abrechnungen des Dezembers',
  dezember?.monat === 'Dezember 2026' && dezember.zeilen.length === 2 && stand?.monat === 'Dezember 2026'
    && JSON.stringify(namen(stand)) === JSON.stringify([NAME[GRENZE], NAME[RUHIG]]) && stand.kasten,
  `vorher ${namen(dezember).join(' | ')} · nachher ${stand?.monat}: ${namen(stand).join(' | ')}`)
await monatsknopf(-1)
await ruhe(600)
const november = await lesen()
check('GEGENPROBE: Der November sieht anders aus — eine Abrechnung, freigegeben, kein Kasten. Wäre seine Antwort durchgekommen, hätte der Check darüber es gesehen',
  november?.monat === 'November 2026' && JSON.stringify(namen(november)) === JSON.stringify([NAME[GRENZE]]) && !november.kasten && november.zeilen[0].genehmigen === false,
  `${november?.monat}: ${namen(november).join(' | ')} · Kasten ${november?.kasten}`)

// ══ 5b. Der Monat wird gewechselt, WÄHREND der Lauf rechnet ═════════════════
/*
 * Abschnitt 5 hält die Antwort auf das LADEN eines Monats auf. Hier wird die Antwort auf den LAUF aufgehalten: Wer
 * „Abrechnung vorbereiten" drückt und, solange gerechnet wird, weiterblättert, steht in einem anderen Monat, wenn der
 * Lauf fertig ist — und die Seite lädt danach neu. Die Frage ist, WELCHEN Monat.
 *
 * Gefunden am 09.12.2026 beim Durchlesen der Seite vor dem Einchecken, nicht von einer Prüfung: `load` las Jahr und
 * Monat aus der Umgebung des Augenblicks, in dem geklickt wurde. Nach dem Lauf für den November lud die Seite den
 * NOVEMBER und stellte seine Abrechnungen unter „Dezember 2026" — die letzte Anfrage gewann, nur war es die für den
 * falschen Monat. Dieser Abschnitt war beim ersten Lauf rot, bevor das Programm geändert wurde.
 */
console.log('\n=== 5b. Der Monat wird gewechselt, während der Lauf rechnet ===')
const istLauf = url => url.pathname === '/api/payroll/vorbereiten'
let laufFrei, laufDa, laufStatus = 0, laufRumpf = {}
const laufTor = new Promise(f => { laufFrei = f })
const laufAngekommen = new Promise(f => { laufDa = f })
await ctx.route(istLauf, async route => {
  const antwort = await route.fetch({ timeout: 90000 }).catch(() => null)
  laufStatus = antwort?.status() ?? 0
  laufRumpf = antwort ? await antwort.json().catch(() => ({})) : {}
  laufDa()                                 // der Server ist fertig — die Seite erfährt es erst nach `laufFrei()`
  await laufTor
  if (antwort) await route.fulfill({ response: antwort }).catch(() => {})
  else await route.abort().catch(() => {})
})
const zeilenOhneOffen = s => (s?.zeilen ?? []).map(({ name, marke, genehmigen }) => ({ name, marke, genehmigen }))
await seite.locator('[data-lohn="vorbereiten"]').click().catch(() => {})   // der Lauf für den NOVEMBER
await Promise.race([laufAngekommen, new Promise(f => setTimeout(f, 95000))])
await monatsknopf(1)                       // → Dezember, während die Antwort des Laufs noch aussteht
await seite.waitForFunction(() => /Dezember/.test(document.querySelector('[data-lohn="monat"]')?.innerText ?? '')
  && document.querySelectorAll('[data-lohn="abrechnung"]').length === 2 && !document.querySelector('[data-lohn="laedt"]'), null, { timeout: 15000 }).catch(() => {})
await seite.waitForTimeout(300)
const davor = await lesen()
check('Der Lauf für den November rechnet (seine Antwort wird aufgehalten), und jemand blättert auf den Dezember: Dort stehen die zwei Abrechnungen des Dezembers, und der Knopf sagt, dass gerechnet wird',
  laufStatus === 200 && davor?.monat === 'Dezember 2026' && JSON.stringify(namen(davor)) === JSON.stringify([NAME[GRENZE], NAME[RUHIG]])
    && zeile(davor, GRENZE)?.marke === '1 Hinweis' && zeile(davor, GRENZE)?.genehmigen === true && davor.laufKnopf === 'Wird vorbereitet…',
  `Lauf HTTP ${laufStatus} · ${davor?.monat}: ${JSON.stringify(zeilenOhneOffen(davor))} · Knopf „${davor?.laufKnopf}"`)
laufFrei()                                 // jetzt erfährt die Seite, dass der Lauf fertig ist, und lädt neu
const laufMeldung = laufRumpf.hinweis ? await meldungMit(laufRumpf.hinweis) : null
await seite.waitForFunction(() => /Abrechnung vorbereiten/.test(document.querySelector('[data-lohn="vorbereiten"]')?.innerText ?? ''), null, { timeout: 30000 }).catch(() => {})
await ruhe(700)
const danach = await lesen()
await bild('4b-lauf-fertig-im-anderen-monat')
await ctx.unroute(istLauf).catch(() => {})
check('Der Lauf ist fertig, während der Dezember dasteht: Die Seite lädt den Monat, der DASTEHT — unter „Dezember 2026" stehen weiter die Abrechnungen des Dezembers, mit ihrer Marke und „Genehmigen", nicht die des Novembers',
  danach?.monat === 'Dezember 2026' && danach.laufKnopf === 'Abrechnung vorbereiten' && danach.zeilen.length === 2
    && JSON.stringify(zeilenOhneOffen(danach)) === JSON.stringify(zeilenOhneOffen(davor)) && danach.kopf === davor?.kopf,
  `${danach?.monat}: ${JSON.stringify(zeilenOhneOffen(danach))} · Kasten „${danach?.kopf}" · Knopf „${danach?.laufKnopf}"`)
check('Die Meldung des Laufs erscheint unter „Dezember 2026" — und sagt, dass sie den NOVEMBER meint; ohne den Monat davor läse sie sich, als sei der Dezember gerechnet',
  !!laufRumpf.hinweis && laufMeldung === `November 2026: ${laufRumpf.hinweis}` && danach?.monat === 'Dezember 2026',
  `Meldung „${laufMeldung}" unter „${danach?.monat}"`)
check('… und die Hinweise des Dezembers klappen dabei NICHT auf — gerechnet wurde der November, nicht der Monat, der dasteht',
  zeile(danach, GRENZE)?.offen === 'false' && danach.hinweiszeilen.length === 0,
  `aufgeklappt: ${zeile(danach, GRENZE)?.offen} · ${danach?.hinweiszeilen.length} Hinweiszeile(n)`)
await monatsknopf(-1)
await ruhe(600)
const novemberNachLauf = await lesen()
check('GEGENPROBE: Der Lauf hat den November gerechnet, und der sieht anders aus als der Dezember — „Hinweis Grenze" freigegeben und ohne Marke, „Ohne Hinweis" neu dazu. Hätte die Seite ihn geladen, hätte der Check darüber es gesehen',
  novemberNachLauf?.monat === 'November 2026' && zeile(novemberNachLauf, GRENZE)?.genehmigen === false && zeile(novemberNachLauf, GRENZE)?.marke === null
    && namen(novemberNachLauf).includes(NAME[RUHIG]) && JSON.stringify(zeilenOhneOffen(novemberNachLauf)) !== JSON.stringify(zeilenOhneOffen(danach)),
  `${novemberNachLauf?.monat}: ${JSON.stringify(zeilenOhneOffen(novemberNachLauf))}`)

// ══ 6. Ein Fehler ist ein Fehler ════════════════════════════════════════════
console.log('\n=== 6. Ein Fehler sieht aus wie ein Fehler ===')
let antwortFuerOktober = { status: 500, body: JSON.stringify({ error: 'Die Datenbank antwortet gerade nicht.' }) }
await ctx.route(istOktober, route => route.fulfill({ status: antwortFuerOktober.status, contentType: 'application/json', body: antwortFuerOktober.body }).catch(() => {}))
await monatsknopf(-1)                      // → Oktober; der Server „scheitert"
await ruhe(600)
stand = await lesen()
await bild('4-fehler')
check('Der Server antwortet mit einem Fehler: Auf der Seite steht sein Text und ein zweiter Versuch — NICHT „Noch keine Abrechnungen" mit dem Knopf des leeren Monats darunter',
  stand?.monat === 'Oktober 2026' && stand.fehler === 'Die Datenbank antwortet gerade nicht.' && !stand.leer && !stand.vorbereiten.leer && !stand.laedt && stand.zeilen.length === 0 && !stand.kasten,
  JSON.stringify({ fehler: stand?.fehler, leer: stand?.leer, vorbereiten: stand?.vorbereiten, laedt: stand?.laedt }))
check('… und die drei Summen darüber zeigen einen Strich, nicht „0,00 €" — eine Null wäre eine Auskunft, und die hat die Seite gerade nicht; die Datei-Knöpfe des Monats davor stehen auch nicht mehr da',
  JSON.stringify(stand?.summen) === JSON.stringify(['—', '—', '—']) && stand.dateien.length === 0, JSON.stringify({ summen: stand?.summen, dateien: stand?.dateien }))
antwortFuerOktober = { status: 503, body: JSON.stringify({ error: 'offline' }) }
await seite.locator('[data-kita="abrechnungen-nochmal"]').click().catch(() => {})
await ruhe(500)
stand = await lesen()
check('Ohne Netz antwortet der Dienst im Browser mit dem Kennwort „offline": Auf der Seite steht dafür ein Satz',
  stand?.fehler === KEINE_VERBINDUNG && !stand.leer, `„${stand?.fehler}"`)
await ctx.unroute(istOktober).catch(() => {})
await seite.locator('[data-kita="abrechnungen-nochmal"]').click().catch(() => {})
await ruhe(600)
stand = await lesen()
check('„Noch einmal versuchen", und der Server antwortet wieder: Die Abrechnung des Oktobers steht da, der Fehler ist weg — und die Summen sind wieder Zahlen (6.500,00 € brutto)',
  stand?.fehler === null && JSON.stringify(namen(stand)) === JSON.stringify([NAME[GRENZE]]) && stand.summen[0] === '6.500,00 €',
  `${stand?.fehler} · ${namen(stand).join(' | ')} · ${JSON.stringify(stand?.summen)}`)

// Der zweite Fall von „ohne Netz": kein Dienst im Browser, die Anfrage selbst scheitert (siehe `zuschlagsuebersicht.mjs`, Abschnitt 8).
const zwei = await fenster({ serviceWorkers: 'block' })
await zwei.seite.goto(`${BASIS}/company/payroll`, { waitUntil: 'domcontentloaded' })
await ruhe(800, zwei.seite)
await zumMonat(JAHR, 11, zwei.seite)
await zwei.ctx.route(istOktober, route => route.abort().catch(() => {}))
await monatsknopf(-1, zwei.seite)
await ruhe(600, zwei.seite)
const ohneDienst = await lesen(zwei.seite)
const dienste = [await seite.evaluate(() => !!navigator.serviceWorker?.controller).catch(() => null), await zwei.seite.evaluate(() => !!navigator.serviceWorker?.controller).catch(() => null)]
check('Ein Fenster ohne den Dienst, die Anfrage selbst scheitert: derselbe Satz — und das Rad dreht sich nicht weiter',
  ohneDienst?.monat === 'Oktober 2026' && ohneDienst.fehler === KEINE_VERBINDUNG && !ohneDienst.laedt && !ohneDienst.leer && dienste[1] === false,
  `„${ohneDienst?.fehler}" · lädt ${ohneDienst?.laedt} · Dienst im ersten Fenster ${dienste[0]}, im zweiten ${dienste[1]}`)
await zwei.ctx.close().catch(() => {})

// ══ 7. Dieselbe Seite für die Standortleitung ═══════════════════════════════
console.log('\n=== 7. Die Standortleitung ===')
await zumMonat(JAHR, MONAT)
const beiGf = await lesen()
const drei = await fenster({}, MAIL_LEITUNG)
await drei.seite.goto(`${BASIS}/admin/payroll`, { waitUntil: 'domcontentloaded' })
await ruhe(800, drei.seite)
await zumMonat(JAHR, MONAT, drei.seite)
const beiLeitung = await lesen(drei.seite)
await bild('5-standortleitung', drei.seite)
check('Die Leitung des Hauses öffnet die Seite unter `/admin/payroll` und sieht dasselbe wie die Geschäftsführung: die Abrechnungen ihres Hauses, den Kasten, dieselbe Zahl',
  beiLeitung?.monat === 'Dezember 2026' && beiLeitung.kasten && beiLeitung.kopf === beiGf?.kopf && JSON.stringify(namen(beiLeitung)) === JSON.stringify(namen(beiGf))
    && JSON.stringify(beiLeitung.ohne.map(g => [g.art, g.personen.map(p => p.name)])) === JSON.stringify(beiGf.ohne.map(g => [g.art, g.personen.map(p => p.name)])),
  `${beiLeitung?.monat} · ${beiLeitung?.kopf} · GF ${beiGf?.kopf} · ${namen(beiLeitung).join(' | ')}`)
check('… und SIE hat den Verweis zum Monatsabschluss — er führt in ihre Zeiterfassung',
  beiLeitung?.zumAbschluss === '/admin/time-tracking' && beiLeitung.werFreigibt === null, JSON.stringify({ verweis: beiLeitung?.zumAbschluss, satz: beiLeitung?.werFreigibt }))
await drei.seite.locator('[data-lohn="hinweise-zum-abschluss"]').click().catch(() => {})
await drei.seite.waitForFunction(() => location.pathname.startsWith('/admin/time-tracking'), null, { timeout: 15000 }).catch(() => {})
check('GEGENPROBE: Der Verweis führt dorthin — die Leitung steht danach in der Zeiterfassung, nicht auf einer Übersicht',
  new URL(drei.seite.url()).pathname.startsWith('/admin/time-tracking'), drei.seite.url())
await drei.ctx.close().catch(() => {})

// ══ 8. Die Auskunft VOR der Abrechnung ══════════════════════════════════════
console.log('\n=== 8. Eine Abfindung erfassen ===')
// Zurück in den Dezember — die Abschnitte davor haben die Seite im Oktober stehen lassen.
await zumMonat(JAHR, MONAT)
await seite.getByRole('button', { name: 'Einmalzahlungen' }).click().catch(() => {})
await seite.waitForSelector('[data-lohn="einmalzahlungen"]', { timeout: 8000 }).catch(() => {})
const maske = seite.locator('[data-lohn="einmalzahlungen"]')
await maske.locator('select').nth(0).selectOption(RUHIG).catch(() => {})
await maske.locator('select').nth(1).selectOption('abfindung').catch(() => {})
await maske.locator('input[placeholder="Betrag"]').fill('10000').catch(() => {})
const erfasst = seite.waitForResponse(r => r.url().includes('/api/payroll/einmalzahlung') && r.request().method() === 'POST', { timeout: 15000 }).catch(() => null)
await maske.getByRole('button', { name: 'Erfassen' }).click().catch(() => {})
const antwortErfassen = await erfasst
const rumpfErfassen = antwortErfassen ? await antwortErfassen.json().catch(() => ({})) : {}
await ruhe(500)
const auskunft = await seite.locator('[data-lohn="einmalzahlung-hinweise"] li').allInnerTexts().catch(() => [])
await bild('6-abfindung')
check('Eine Abfindung erfasst: Was die Schnittstelle dazu zu sagen hat, steht in der Maske — vorab, nicht erst auf dem Beleg: die Fünftelregelung wendet der Arbeitgeber nicht mehr an',
  antwortErfassen?.status() === 200 && (rumpfErfassen.hinweise ?? []).length >= 2 && JSON.stringify(auskunft.map(t => t.replace(/\s+/g, ' ').trim())) === JSON.stringify(rumpfErfassen.hinweise)
    && auskunft.some(t => t.includes('Die Fünftelregelung wendet der Arbeitgeber seit 2025 NICHT mehr an')),
  `HTTP ${antwortErfassen?.status()} · Schnittstelle ${(rumpfErfassen.hinweise ?? []).length} · Maske ${auskunft.length} · ${auskunft.map(t => t.slice(0, 70)).join(' ‖ ')}`)
// Dazu die beiden anderen Masken dieser Seite aufgeklappt — gemessen wird alles, was dann dasteht.
await seite.getByRole('button', { name: 'ELStAM einlesen' }).click().catch(() => {})
await seite.getByRole('button', { name: 'Abrechnungen prüfen' }).click().catch(() => {})
await ruhe(600)
await bild('7-masken')
schlecht = await unlesbar(seite, '[data-lohn="seite"]')
check('Gemessen, mit allen drei Masken der Seite offen (Einmalzahlungen, ELStAM, Abrechnungen prüfen): Die Auskunft, die Knöpfe und die Schrift heben sich vom Grund ab',
  schlecht.length === 0, schlecht.join(' · '))

// ══ 8b. Die Maske der Einmalzahlungen gehört zu IHREM Monat ═════════════════
/*
 * Die Maske steht offen, und jemand blättert. Zwei Dinge blieben dabei stehen, beide aus dem Monat davor:
 * (1) die Auskunft und die Bestätigung der letzten Eingabe — sie standen dann unter dem anderen Monat; (2) wer
 * „Erfassen" drückte und blätterte, bevor die Antwort da war, bekam danach die LISTE des alten Monats in die Maske
 * des neuen gestellt (dieselbe Ursache wie in Abschnitt 5b: Was nach einem Warten weiterläuft, arbeitet mit dem
 * Stand des Klicks). Die Maske gehört jetzt zu ihrem Monat: Wechselt er, fängt sie neu an.
 */
console.log('\n=== 8b. Die Maske der Einmalzahlungen beim Monatswechsel ===')
const maskeLesen = () => seite.evaluate(() => {
  const t = el => (el?.innerText ?? '').replace(/\s+/g, ' ').trim()
  const m = document.querySelector('[data-lohn="einmalzahlungen"]')
  return m ? {
    monat: t(document.querySelector('[data-lohn="monat"]')),
    auskunft: Array.from(m.querySelectorAll('[data-lohn="einmalzahlung-hinweise"] li')).map(t),
    bestaetigung: t(m.querySelector('[data-lohn="einmalzahlung-bestaetigung"]')) || null,
    zahlungen: Array.from(m.querySelectorAll('[data-lohn="einmalzahlung"]')).map(t),
    keine: !!m.querySelector('[data-lohn="einmalzahlung-keine"]'),
  } : null
}).catch(() => null)
const mitAuskunft = await maskeLesen()
await monatsknopf(-1)                      // → November, die Maske bleibt offen
await ruhe(600)
const imNovember = await maskeLesen()
schlecht = await unlesbar(seite, '[data-lohn="einmalzahlungen"]')
check('Die Maske steht offen, mit der Auskunft zur Abfindung des Dezembers, und jemand blättert auf den November: Auskunft und Bestätigung stehen dort NICHT mehr, und die Liste ist die des Novembers — leer, und lesbar',
  mitAuskunft?.monat === 'Dezember 2026' && mitAuskunft.auskunft.length >= 2 && !!mitAuskunft.bestaetigung && mitAuskunft.zahlungen.length === 1
    && imNovember?.monat === 'November 2026' && imNovember.auskunft.length === 0 && imNovember.bestaetigung === null
    && imNovember.zahlungen.length === 0 && imNovember.keine && schlecht.length === 0,
  `Dezember: ${mitAuskunft?.auskunft.length} Auskünfte, „${mitAuskunft?.bestaetigung}", ${mitAuskunft?.zahlungen.length} Zahlung(en) · November: ${JSON.stringify(imNovember)} · ${schlecht.join(' · ')}`)
await monatsknopf(1)                       // → zurück in den Dezember
await ruhe(600)
// Die Antwort auf das ERFASSEN aufhalten (nicht die Abfragen der Liste — die gehen durch).
const istEinmalzahlung = url => url.pathname === '/api/payroll/einmalzahlung'
let erfassenFrei, erfassenDa, erfassenStatus = 0
const erfassenTor = new Promise(f => { erfassenFrei = f })
const erfassenAngekommen = new Promise(f => { erfassenDa = f })
await ctx.route(istEinmalzahlung, async route => {
  if (route.request().method() !== 'POST') { await route.continue().catch(() => {}); return }
  const antwort = await route.fetch({ timeout: 30000 }).catch(() => null)
  erfassenStatus = antwort?.status() ?? 0
  erfassenDa()
  await erfassenTor
  if (antwort) await route.fulfill({ response: antwort }).catch(() => {})
  else await route.abort().catch(() => {})
})
await maske.locator('select').nth(0).selectOption(RUHIG).catch(() => {})
await maske.locator('select').nth(1).selectOption('praemie').catch(() => {})
await maske.locator('input[placeholder="Betrag"]').fill('250').catch(() => {})
await maske.getByRole('button', { name: 'Erfassen' }).click().catch(() => {})
await Promise.race([erfassenAngekommen, new Promise(f => setTimeout(f, 35000))])
await monatsknopf(-1)                      // → November, während die Antwort auf das Erfassen noch aussteht
await seite.waitForFunction(() => /November/.test(document.querySelector('[data-lohn="monat"]')?.innerText ?? '') && !document.querySelector('[data-lohn="laedt"]'), null, { timeout: 15000 }).catch(() => {})
await seite.waitForTimeout(500)
// Nach der Freigabe läuft die Eingabe des Dezembers weiter und fragt SEINE Liste ab — darauf wird gewartet, nicht eine feste Zeit.
const listeDezember = seite.waitForResponse(r => r.request().method() === 'GET' && r.url().includes('/api/payroll/einmalzahlung') && r.url().includes(`monat=${MONAT}`), { timeout: 15000 }).catch(() => null)
erfassenFrei()
const kamListe = !!(await listeDezember)
await seite.waitForTimeout(500)
const nachErfassen = await maskeLesen()
await ctx.unroute(istEinmalzahlung).catch(() => {})
check('„Erfassen" im Dezember gedrückt und auf den November geblättert, bevor die Antwort da war: Die Maske des Novembers bleibt die des Novembers — keine Bestätigung, keine Auskunft, und in der Liste steht nicht die Prämie des Dezembers',
  erfassenStatus === 200 && kamListe && nachErfassen?.monat === 'November 2026' && nachErfassen.bestaetigung === null && nachErfassen.auskunft.length === 0
    && nachErfassen.zahlungen.length === 0 && nachErfassen.keine,
  `Erfassen HTTP ${erfassenStatus} · Liste des Dezembers abgefragt: ${kamListe} · ${JSON.stringify(nachErfassen)}`)
await monatsknopf(1)
await ruhe(600)
const wiederDezember = await maskeLesen()
check('GEGENPROBE: Die Prämie ist erfasst — im Dezember stehen jetzt zwei Einmalzahlungen in der Maske (die Abfindung und sie). Wäre diese Liste im November gelandet, hätte der Check darüber es gesehen',
  wiederDezember?.monat === 'Dezember 2026' && wiederDezember.zahlungen.length === 2 && wiederDezember.zahlungen.some(z => z.includes('250,00 €')) && wiederDezember.zahlungen.some(z => z.includes('10.000,00 €')),
  JSON.stringify(wiederDezember?.zahlungen))

// ══ 9. Die Stammdaten sagen, was der Haken „Pauschsteuer" bedeutet ══════════
/*
 * §335 Bis dahin buchte das Programm beim Minijob die Pauschsteuer von 2 % IMMER — auch ohne den Haken in den
 * Lohn-Stammdaten, und der ist anfangs nicht gesetzt. Jetzt gilt der Haken; deshalb steht in der Maske, was mit
 * ihm und was ohne ihn geschieht. Hier wird NICHT gespeichert — gelesen wird, was die Maske sagt.
 */
console.log('\n=== 9. Lohn-Stammdaten: der Haken „Pauschsteuer" erklärt sich ===')
/*
 * Die Maske lädt die Stammdaten beim Öffnen — und wer vorher etwas wählt, dem setzt die eintreffende Antwort die
 * Wahl zurück. Über die Oberfläche geht das nicht (die Felder stehen erst da, wenn geladen ist); auf dem
 * Entwicklungsserver aber lädt die Maske ZWEIMAL (er übersetzt die Schnittstelle beim ersten Aufruf und lädt die
 * Seite danach neu), und beim ersten Lauf nach einer Änderung an der Maske waren zwei Checks rot, an denen das
 * Programm nichts falsch gemacht hatte. Gewartet wird deshalb, bis das Netz ruht — nicht eine feste Zeit allein.
 */
const kurz = e => String(e?.message ?? e).split('\n')[0].slice(0, 110)
/**
 * Die Akte einer Person öffnen und die Lohn-Stammdaten aufklappen. Gibt zurück, was dabei geschah — ein Klick, der
 * ins Leere geht, darf nicht stumm bleiben: Bei einem der ersten Läufe öffnete sich der Dialog der zweiten Person
 * nicht, der Helfer verschluckte es, und der Check danach war rot, ohne zu sagen, warum.
 */
const stammdatenOeffnen = async id => {
  await seite.goto(`${BASIS}/company/employees`, { waitUntil: 'domcontentloaded' })
  // Erst wenn die Liste fertig geladen ist, steht die Zeile still.
  await seite.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
  let zeile = await seite.getByText(NAME[id], { exact: true }).first().click({ timeout: 20000 }).then(() => 'Zeile angeklickt').catch(e => `Zeile NICHT angeklickt (${kurz(e)})`)
  if (zeile !== 'Zeile angeklickt') {
    /*
     * §342 Was in diesem Augenblick dasteht — damit ein roter Lauf seine Ursache nennt. Zweimal war dieser Klick ins
     * Leere gegangen (bei §335 und bei §342), und beide Male stand danach nur „Timeout" da: zu wenig, um zu sagen, ob
     * die Liste leer war, ob etwas über der Zeile lag oder ob die Seite eine andere war.
     */
    const lage = await seite.evaluate(name => {
      const t = el => (el?.innerText ?? '').replace(/\s+/g, ' ').trim()
      const treffer = Array.from(document.querySelectorAll('body *')).filter(el => el.children.length === 0 && t(el) === name)
      const el = treffer[0]
      const r = el?.getBoundingClientRect()
      const oben = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null
      return {
        pfad: location.pathname, treffer: treffer.length,
        flaeche: r ? `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)} im Fenster ${innerWidth}×${innerHeight}` : null,
        oben: oben ? `${oben.tagName.toLowerCase()}.${String(oben.className).slice(0, 60)}${oben === el || el?.contains(oben) ? ' (die Zeile selbst)' : ''}` : null,
        dialoge: document.querySelectorAll('[role="dialog"]').length,
        text: t(document.querySelector('main')).slice(0, 160),
      }
    }, NAME[id]).catch(e => ({ fehler: kurz(e) }))
    zeile += ` · LAGE ${JSON.stringify(lage)}`
  }
  const dialog = await seite.locator('[role="dialog"]').first().waitFor({ state: 'visible', timeout: 10000 }).then(() => 'Dialog offen').catch(() => 'KEIN Dialog')
  const maske = await seite.getByRole('button', { name: /Lohn-Stammdaten/ }).click({ timeout: 15000 }).then(() => 'Maske aufgeklappt').catch(e => `Maske NICHT aufgeklappt (${kurz(e)})`)
  await seite.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
  await seite.waitForTimeout(600)
  await seite.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
  return `${zeile} · ${dialog} · ${maske}`
}
const wegRuhig = await stammdatenOeffnen(RUHIG)
const art = seite.locator('select').filter({ has: seite.locator('option[value="minijob"]') })
await art.selectOption('minijob').catch(() => {})
const erklaerung = () => seite.locator('[data-lohn="pauschsteuer-erklaerung"]').innerText({ timeout: 8000 }).then(t => t.replace(/\s+/g, ' ').trim()).catch(() => null)
const ohneHaken = await erklaerung()
const hakenGesetzt = await seite.getByLabel('2 % Pauschsteuer (Arbeitgeber)').isChecked().catch(() => null)
// `innerText` liest auch, was nicht dargestellt wird — ob der Satz DASTEHT, sagt erst die Sichtbarkeit.
const zuSehen = await seite.locator('[data-lohn="pauschsteuer-erklaerung"]').isVisible().catch(() => false)
check('Als Minijob gewählt, der Haken ist NICHT gesetzt: Die Maske sagt — sichtbar —, dass dann nach den Steuermerkmalen besteuert wird, der Lohn bescheinigt wird und keine Pauschsteuer anfällt',
  hakenGesetzt === false && zuSehen && ohneHaken === 'Ohne den Haken wird nach den Steuermerkmalen (ELStAM) besteuert: Der Lohn wird bescheinigt und gehört in die Steuererklärung; eine Pauschsteuer fällt nicht an.',
  `Haken ${hakenGesetzt} · zu sehen ${zuSehen} · „${ohneHaken}" · ${wegRuhig}`)
await seite.getByLabel('2 % Pauschsteuer (Arbeitgeber)').check().catch(() => {})
const mitHaken = await erklaerung()
schlecht = await unlesbar(seite, '[data-lohn="minijob-angaben"]')
await bild('8-stammdaten-minijob')
check('Den Haken gesetzt: Jetzt sagt sie, dass der Arbeitgeber 2 % pauschal trägt und der Verdienst nicht in die Steuererklärung gehört — und beide Sätze sind lesbar',
  mitHaken === 'Der Arbeitgeber trägt 2 % pauschal; beim Arbeitnehmer wird keine Lohnsteuer einbehalten, und der Verdienst gehört nicht in die Steuererklärung.' && schlecht.length === 0,
  `„${mitHaken}" · ${schlecht.join(' · ')}`)
await art.selectOption('regulaer').catch(() => {})
const beimRegelfall = await seite.locator('[data-lohn="pauschsteuer-erklaerung"]').count().catch(() => -1)
check('GEGENPROBE: Bei regulärer Beschäftigung gibt es die Wahl nicht — weder der Haken noch die Erklärung stehen da',
  beimRegelfall === 0 && await seite.getByLabel('2 % Pauschsteuer (Arbeitgeber)').count().catch(() => -1) === 0, `Erklärungen: ${beimRegelfall}`)
// Wer noch NIE Lohn-Stammdaten hatte: „Ohne Stammdaten" — dort ist über die Pauschsteuer noch nicht entschieden.
const wegStamm = await stammdatenOeffnen(STAMM)
const artNeu = seite.locator('select').filter({ has: seite.locator('option[value="minijob"]') })
const gewaehlt = await artNeu.selectOption('minijob').then(() => 'gewählt').catch(e => `nicht gewählt: ${String(e.message).split('\n')[0].slice(0, 120)}`)
const vorgesetzt = await seite.getByLabel('2 % Pauschsteuer (Arbeitgeber)').isChecked().catch(() => null)
const dazu = await erklaerung()
// Was die Maske in diesem Augenblick zeigt — für den Fall, dass der Check rot ist.
const lage = `${wegStamm} · ${gewaehlt} · Art jetzt „${await artNeu.inputValue().catch(() => '—')}" · Auswahlfelder ${await seite.locator('select').count().catch(() => -1)} · Dialog „${(await seite.locator('[role="dialog"] h2, [role="dialog"] h3').first().innerText().catch(() => '—')).slice(0, 40)}"`
check('Wer zum ERSTEN Mal „Minijob" wählt, bekommt den Haken vorgesetzt — der übliche Fall —, und darunter steht, was er bedeutet; bei „Ohne Hinweis", wo schon ohne Haken gespeichert ist, blieb er aus (oben)',
  vorgesetzt === true && hakenGesetzt === false && (dazu ?? '').startsWith('Der Arbeitgeber trägt 2 % pauschal'),
  `neu: Haken ${vorgesetzt} · gespeichert ohne: Haken ${hakenGesetzt} · „${dazu}" · ${lage}`)

// ══ Schluss ═════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
check('Keine Seite hat in dieser Prüfung einen Programmfehler geworfen', ausnahmen.length === 0, ausnahmen.join(' ‖ '))
await browser.close().catch(() => undefined)
await wegraeumen()
const reste = await resteDesBetriebs()
check('Endzustand: Vom Betrieb dieser Prüfung ist nichts geblieben — in keiner Tabelle', reste.length === 0 && await prisma.customer.count({ where: { id: KUNDE } }) === 0, reste.join(', '))
await prisma.$disconnect()
console.log(`\n${ok}/${ok + fehl} Checks bestanden`)
process.exit(fehl ? 1 : 0)
