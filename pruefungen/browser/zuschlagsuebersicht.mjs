// Nachweis (Browser) §329: die Zuschlagsübersicht — was auf dem Bildschirm steht.
//
//     node pruefungen/browser/zuschlagsuebersicht.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `v-lohnuebergabe` NICHT ZEIGEN KANN
// `v` beweist an der Schnittstelle, dass Übersicht und Übergabedatei denselben
// Cent nennen. Ob dieser Cent dann auch DASTEHT — in der Tabelle, in der
// Fußzeile, in der Datei „Übersicht" —, sieht nur, wer die Seite öffnet. §329
// hatte das am Quelltext der Seite geprüft und nicht im Browser; das wird
// hier nachgeholt.
//
// Und drei Dinge, die es nur im Browser gibt:
//
//   DIE LETZTE ANFRAGE GEWINNT   Wer zweimal schnell den Monat wechselt,
//                                bekommt zwei Antworten. Kommt die ältere
//                                zuletzt, standen die Zeilen des einen Monats
//                                unter der Überschrift des anderen — und der
//                                Knopf „Übersicht" schrieb sie so in die Datei.
//   NICHTS VOM ALTEN MONAT       Bis die Antwort da ist, steht vom vorigen
//                                Monat nichts mehr da, auch kein Knopf für
//                                eine Datei.
//   EIN FEHLER IST EIN FEHLER    Ohne Netz blieben die alten Zeilen stehen;
//                                bei einem Fehler des Servers hieß es „für
//                                diesen Monat gibt es keine
//                                Zeiterfassungsdaten".
//
// DER FALL STEHT FEST — ein eigener Betrieb, kein Beispielbetrieb
// Die Seite zeigt der Geschäftsführung ALLE Häuser ihres Betriebs. In einem
// Beispielbetrieb, dessen Zeiten mit dem Kalender wandern, hinge die
// Fußzeile am Tag des Laufs (die Lehre aus §329). Deshalb legt diese Prüfung
// einen eigenen Betrieb an, mit einem Haus, einem Regelwerk ohne
// Feiertagsregel und sechs Beschäftigten:
//
//   Regelwerk     Prüf-Nacht    20:00–06:00   25 %   (Art „Nacht")
//                 Prüf-Spät     14:00–20:00   50 %   (Art „Sonstige")
//                 Prüf-Nacht B  08:00–09:00   25 %   (Art „Nacht" — eine ZWEITE Regel derselben Art; die Uhrzeit
//                                                     ist gleichgültig, sie darf sich nur nicht mit der ersten decken)
//
//   VORMONAT (der Monat vor dem laufenden)
//   Halbercent    22,60 €/h · drei Dienste 20:00–20:30   3 × 2,825 = 8,475 €  →  8,48 €
//   Abgerundet    18,00 €/h · ein Dienst 20:00–20:17     17/60 × 18 × 25 % = 1,275 €  →  1,28 €
//   Abgerundet 2  genauso                                                             →  1,28 €
//   Zweiarten     20,00 €/h · ein Dienst 19:28–20:31     Nacht 2,58333 → 2,58 € · Spät 5,33333 → 5,33 €
//                                                         Summe 2,58 + 5,33 = 7,91 €  (nicht 7,92)
//   Zweinacht     22,60 €/h · 20:00–20:30 und 08:00–08:30  je 2,825 € in ZWEI Regeln EINER Art
//                                                         Zellen 2,83 € und 2,83 € · Summe 5,65 € (nicht 5,66):
//                                                         Die Abrechnung rundet je Art — 2,825 + 2,825 = 5,65.
//
//   Fußzeile      Prüf-Nacht    8,48 + 1,28 + 1,28 + 2,58 + 2,83 = 16,45 €   (ungerundet summiert: 16,433 → 16,43)
//                 Prüf-Spät     5,33 €
//                 Prüf-Nacht B  2,83 €
//                 Gesamt        8,48 + 1,28 + 1,28 + 7,91 + 5,65 = 24,60 €   (ungerundet summiert: 24,592 → 24,59)
//
//   WAS DABEI NICHT AUFGEHT, UND WARUM ES SO BLEIBT
//   Die drei Spaltensummen ergeben 24,61 € — einen Cent mehr als die Gesamtsumme. Das liegt an Zweinacht: Seine
//   Zellen stehen je REGEL da (zweimal 2,83 €), seine Summe je ART (5,65 €), so wie sie in der Abrechnung und in
//   der Datei für das Lohnbüro steht. Beides zugleich geht in einer Zeile nicht auf; die Summe rechts ist die,
//   die gilt. Die Prüfung hält das fest, damit es niemand „repariert", indem er die Summe aus den Zellen bildet.
//
//   VORVORMONAT
//   Ohnenummer    20,00 €/h · ein Dienst 20:00–21:00     60/60 × 20 × 25 % = 5,00 €
//                 ohne Personalnummer, ausgetreten am letzten Tag des Vorvormonats — der Hinweis „ohne
//                 Personalnummer" gehört damit zu DIESEM Monat und zu keinem anderen
//
// DIE DREI REGELN
// Eigener Ausgangszustand (der Betrieb wird vor dem Lauf entfernt und neu
// angelegt, danach entfernt — und es wird nachgesehen, dass in KEINER Tabelle
// etwas von ihm bleibt), nichts Gedeckeltes zählen, jede Fähigkeit mit
// Gegenprobe.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync, readFileSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const KUNDE = 'zb-pruef-betrieb'
const ORT = 'zb-pruef-haus'
const REGELWERK = 'zb-pruef-regelwerk'
const MAIL = 'zb-pruef-gf@pruefung.test'
const HALB = 'zb-pruef-halbercent', AB = 'zb-pruef-abgerundet', AB2 = 'zb-pruef-abgerundet2', ZWEI = 'zb-pruef-zweiarten', NACHT2 = 'zb-pruef-zweinacht', OHNE = 'zb-pruef-ohnenummer'
const NAME = {
  [HALB]: 'Zuschlag Halbercent (Browser)', [AB]: 'Zuschlag Abgerundet (Browser)', [AB2]: 'Zuschlag Abgerundet Zwei (Browser)',
  [ZWEI]: 'Zuschlag Zweiarten (Browser)', [NACHT2]: 'Zuschlag Zweinacht (Browser)', [OHNE]: 'Zuschlag Ohnenummer (Browser)',
}
const EIGENE = [HALB, AB, AB2, ZWEI, NACHT2, OHNE]
const VORMONAT = [HALB, AB, AB2, ZWEI, NACHT2]
const NACHT = 'Prüf-Nacht', SPAET = 'Prüf-Spät', NACHT_B = 'Prüf-Nacht B'

let ok = 0, fail = 0
const SOFORT_ENDEN = process.env.PRUEF_SOFORT_ENDEN === '1'   // für Gegenproben, siehe `kita-tuer.mjs`
const check = (name, wahr, info = '') => {
  console.log(`  ${wahr ? '✓ PASS' : '✗ FAIL'}  ${name}${info ? `\n           ${info}` : ''}`)
  wahr ? ok++ : fail++
  if (!wahr && SOFORT_ENDEN) throw new Error(`Beim ersten roten Check beendet: ${name}`)
}

// ── Die Monate ──────────────────────────────────────────────────────────────
// EINMAL am Anfang bestimmt: Ein Lauf über Mitternacht am Monatsletzten rechnet sonst mit zwei Kalendern.
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
const jetzt = new Date()
const zurueck = n => {
  const d = new Date(jetzt.getFullYear(), jetzt.getMonth() - n, 1)
  return { jahr: d.getFullYear(), monat: d.getMonth() + 1, name: `${MONATE[d.getMonth()]} ${d.getFullYear()}` }
}
const LAUFEND = zurueck(0), VOR = zurueck(1), VORVOR = zurueck(2)
const tag = (m, n) => `${m.jahr}-${String(m.monat).padStart(2, '0')}-${String(n).padStart(2, '0')}`
const letzterTag = m => tag(m, new Date(m.jahr, m.monat, 0).getDate())

// ── Aufräumen ───────────────────────────────────────────────────────────────
/**
 * Alles, was zu diesem Betrieb gehört — auch aus Tabellen, die diese Prüfung nicht kennt.
 *
 * Eine Geschäftsführung, die sich zum ersten Mal anmeldet, legt nebenher Zeilen an (Einstellungen, Protokoll);
 * welche, ändert sich mit dem Programm. Deshalb wird nicht eine Liste von Tabellen abgearbeitet, sondern jede
 * Tabelle gefragt, die eine Spalte `customerId` hat. Die Bedingung ist immer dieselbe und immer da: dieser Betrieb.
 */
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
  return reste
}
async function wegraeumen() {
  const konten = (await prisma.user.findMany({ where: { email: MAIL }, select: { id: true } })).map(u => u.id)
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.timeLog.deleteMany({ where: { employeeId: { in: EIGENE } } })
  await prisma.surchargeRuleSet.deleteMany({ where: { id: REGELWERK } })
  for (const t of await tabellenMitKunde()) {
    if (t === 'Customer') continue
    await prisma.$executeRawUnsafe(`DELETE FROM "${t}" WHERE "customerId" = $1`, KUNDE)
  }
  await prisma.user.deleteMany({ where: { email: MAIL } })
  await prisma.customer.deleteMany({ where: { id: KUNDE } })
}
let abgebrochen = false
let browser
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
  data: {
    id: KUNDE, name: 'Zuschlagsbetrieb (Browser-Prüfung)', contactName: 'Prüfung', contactEmail: MAIL,
    status: 'active', plan: 'starter', seatsLicensed: 10, createdAt: tag(LAUFEND, 1),
  },
})
await prisma.user.create({
  data: { email: MAIL, name: 'Prüf Geschäftsführung', role: 'company', passwordHash: await bcrypt.hash('Test1234!', 4), customerId: KUNDE },
})
await prisma.location.create({
  data: { id: ORT, customerId: KUNDE, name: 'Zuschlagshaus (Browser-Prüfung)', address: 'Prüfweg 329', city: 'Berlin', state: 'BE', bundesland: 'BE', adminId: 'zb-pruefung' },
})
await prisma.surchargeRuleSet.create({
  data: {
    id: REGELWERK, customerId: KUNDE, locationId: ORT, name: 'Regelwerk der Browser-Prüfung', onboardingCompleted: true,
    rules: {
      create: [
        { name: NACHT, type: 'night', timeStart: '20:00', timeEnd: '06:00', daysOfWeek: [], rateType: 'percent', rateValue: 25, priority: 0, sortOrder: 0 },
        { name: SPAET, type: 'custom', timeStart: '14:00', timeEnd: '20:00', daysOfWeek: [], rateType: 'percent', rateValue: 50, priority: 1, sortOrder: 1 },
        { name: NACHT_B, type: 'night', timeStart: '08:00', timeEnd: '09:00', daysOfWeek: [], rateType: 'percent', rateValue: 25, priority: 2, sortOrder: 2 },
      ],
    },
  },
})
for (const [id, lohn, nummer, austritt] of [[HALB, 22.6, '80329', null], [AB, 18, '80330', null], [AB2, 18, '80331', null], [ZWEI, 20, '80332', null], [NACHT2, 22.6, '80333', null], [OHNE, 20, null, letzterTag(VORVOR)]]) {
  await prisma.employee.create({ data: { id, name: NAME[id], email: `${id}@pruefung.test`, role: 'Fachkraft', position: 'Fachkraft', weeklyHours: 40, joinedAt: '2024-01-01', locationId: ORT, customerId: KUNDE } })
  await prisma.employeePayrollProfile.create({ data: { employeeId: id, customerId: KUNDE, personalnummer: nummer, lohnart: 'stunde', stundenlohn: lohn, eintrittsdatum: '2024-01-01', austrittsdatum: austritt } })
}
const stempeln = (employeeId, datum, clockIn, clockOut, minuten) => prisma.timeLog.create({
  data: { employeeId, locationId: ORT, date: datum, clockIn, clockOut, totalMinutes: minuten, breakMinutes: 0, quelle: 'app' },
})
// Absichtlich NICHT in der Reihenfolge der Tage angelegt: Die Summe darf nicht an der Reihenfolge hängen.
await stempeln(HALB, tag(VOR, 12), '20:00', '20:30', 30)
await stempeln(HALB, tag(VOR, 10), '20:00', '20:30', 30)
await stempeln(HALB, tag(VOR, 11), '20:00', '20:30', 30)
await stempeln(AB, tag(VOR, 10), '20:00', '20:17', 17)
await stempeln(AB2, tag(VOR, 10), '20:00', '20:17', 17)
await stempeln(ZWEI, tag(VOR, 10), '19:28', '20:31', 63)
await stempeln(NACHT2, tag(VOR, 10), '20:00', '20:30', 30)
await stempeln(NACHT2, tag(VOR, 11), '08:00', '08:30', 30)
await stempeln(OHNE, tag(VORVOR, 10), '20:00', '21:00', 60)

// ── Browser ─────────────────────────────────────────────────────────────────
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const ausnahmen = []
/** Ein Fenster, angemeldet als Geschäftsführung des eigenen Betriebs. `mehr` für das zweite Fenster in Abschnitt 8. */
async function fenster(mehr = {}) {
  const k = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: BILDER ? 2 : 1, locale: 'de-DE', acceptDownloads: true, ...mehr })
  // Fehlt ein Knopf, wartet das Werkzeug sonst dreißig Sekunden und wirft dann — die Prüfung soll einen roten
  // Check melden, nicht abstürzen. Deshalb kürzer warten, und jeder Handgriff an der Seite trägt `.catch`.
  k.setDefaultTimeout(12000)
  k.setDefaultNavigationTimeout(60000)   // das Laden einer Seite darf dauern — ein kalter Server übersetzt erst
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
    await s.fill('input[type="email"]', MAIL).catch(() => {})
    await s.fill('input[type="password"]', 'Test1234!').catch(() => {})
    await s.click('button[type="submit"]', { force: true }).catch(() => {})
    await s.waitForFunction(() => !location.pathname.startsWith('/login'), { timeout: 20000 }).catch(() => {})
    angemeldet = !s.url().includes('/login')
  }
  if (!angemeldet) {
    console.log('\n✗ Die Anmeldung der Geschäftsführung ist nicht durchgegangen — nichts gemessen.')
    await browser.close(); await wegraeumen(); await prisma.$disconnect(); process.exit(1)
  }
  return { ctx: k, seite: s }
}
const { ctx, seite } = await fenster()

/** Ruhe im Netz: In der Entwicklung lädt eine Seite zweimal — erst danach steht fest, was sie zeigt. */
const ruhe = async (danach = 400, s = seite) => {
  await s.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
  await s.waitForTimeout(danach)
}
const bild = async (name, s = seite) => {
  if (!BILDER) return
  await s.screenshot({ path: `${BILDER}/zuschlag-${name}.png`, fullPage: true }).catch(() => {})
}

/** Was auf der Seite steht — gelesen, nicht gerechnet. */
const lesen = (s = seite) => s.evaluate(() => {
  const glatt = s => (s ?? '').replace(/\s+/g, ' ').trim()
  // Eine Zelle hat zwei Zeilen (Stunden, darunter der Betrag) — als zwei Teile lesen, nicht als ein Wort.
  const teile = el => {
    if (!el) return []
    const blaetter = [...el.querySelectorAll('div')].filter(d => !d.querySelector('div')).map(d => glatt(d.textContent)).filter(Boolean)
    return blaetter.length ? blaetter : [glatt(el.textContent)].filter(Boolean)
  }
  const karte = document.querySelector('table')?.closest('div')?.parentElement ?? document.body
  return {
    monat: glatt(document.querySelector('[data-zuschlag="monat"]')?.textContent),
    ueberschrift: glatt([...document.querySelectorAll('h3')].find(h => h.textContent.includes('Mitarbeiter-Übersicht'))?.textContent),
    kopf: [...document.querySelectorAll('table thead th')].map(th => glatt(th.textContent)),
    zeilen: [...document.querySelectorAll('[data-zuschlag="zeile"]')].map(tr => ({
      name: glatt(tr.querySelector('td')?.textContent),
      zellen: [...tr.querySelectorAll('td')].map(teile),
      summe: glatt(tr.querySelector('[data-zuschlag="summe"]')?.textContent),
    })),
    fuss: [...document.querySelectorAll('[data-zuschlag="fuss"] td')].map(teile),
    gesamtsumme: glatt(document.querySelector('[data-zuschlag="gesamtsumme"]')?.textContent),
    leer: document.body.textContent.includes('Für diesen Monat gibt es keine Zeiterfassungsdaten'),
    fehler: glatt(document.querySelector('[data-kita="zuschlaege-fehler"]')?.textContent),
    nochmal: !!document.querySelector('[data-kita="zuschlaege-nochmal"]'),
    laedt: !!document.querySelector('.animate-spin'),
    knopfUebersicht: [...document.querySelectorAll('button')].filter(b => glatt(b.textContent) === 'Übersicht').length,
    knopfUebergabe: [...document.querySelectorAll('a')].filter(a => glatt(a.textContent) === 'Übergabe ans Lohnbüro').length,
    hinweise: [...document.querySelectorAll('.bg-amber-50')].map(h => glatt(h.textContent)),
    ungeprueft: !!document.querySelector('[data-zuschlag="uebergabe-ungeprueft"]'),
    anzahl: glatt([...karte.querySelectorAll('span')].find(s => /^\d+ Mitarbeiter$/.test(glatt(s.textContent)))?.textContent),
    dienst: !!navigator.serviceWorker?.controller,
  }
}).catch(() => ({ zeilen: [], fuss: [], kopf: [], hinweise: [] }))
const zeile = (stand, id) => stand.zeilen.find(z => z.name === NAME[id])
const spalte = (stand, name) => stand.kopf.indexOf(name)
const monatWechseln = (richtung, s = seite) => s.locator(`button[aria-label="${richtung < 0 ? 'Vorheriger Monat' : 'Nächster Monat'}"]`).click().catch(() => {})
const zuschlagsAdresse = url => url.pathname === '/api/surcharges'
const uebergabeAdresse = url => url.pathname === '/api/lohnuebergabe' && url.searchParams.get('format') !== 'csv'
const monatVon = route => Number(new URL(route.request().url()).searchParams.get('month') ?? new URL(route.request().url()).searchParams.get('monat'))

// ══ 1. Der laufende Monat: nichts gestempelt ════════════════════════════════
console.log('\n=== 1. Der laufende Monat ===')
await seite.goto(`${BASIS}/company/surcharges`, { waitUntil: 'domcontentloaded' })
await ruhe(800)
let stand = await lesen()
check('Die Seite öffnet mit dem laufenden Monat — und sagt, dass darin nichts gestempelt ist (eine Antwort des Servers, kein Fehler)',
  stand.monat === LAUFEND.name && stand.leer && !stand.fehler && stand.zeilen.length === 0 && stand.knopfUebersicht === 0,
  `Monat „${stand.monat}", leer ${stand.leer}, Fehler „${stand.fehler}", ${stand.zeilen.length} Zeilen`)

// ══ 2. Der Vormonat: die Zahlen ═════════════════════════════════════════════
console.log('\n=== 2. Der Vormonat: was dasteht ===')
await monatWechseln(-1)
await ruhe()
stand = await lesen()
await bild('01-vormonat')
const iNacht = spalte(stand, NACHT), iSpaet = spalte(stand, SPAET), iNachtB = spalte(stand, NACHT_B)
check('Fünf Menschen, drei Regeln als Spalten, die Überschrift nennt den Vormonat',
  stand.monat === VOR.name && stand.ueberschrift.endsWith(VOR.name) && stand.zeilen.length === 5 && stand.anzahl === '5 Mitarbeiter'
    && iNacht > 1 && iSpaet > 1 && iNachtB > 1 && VORMONAT.every(id => zeile(stand, id)),
  `„${stand.ueberschrift}" · ${stand.anzahl} · Spalten ${stand.kopf.join(' | ')} · ${stand.zeilen.map(z => z.name).join(', ')}`)
let z = zeile(stand, HALB)
check('Der halbe Cent aus drei Tagen: 1h 30m Nacht, 8,48 € — in der Zelle und in der Summe',
  z?.zellen[1]?.[0] === '1h 30m' && z.zellen[iNacht]?.join(' · ') === '1h 30m · 8,48 €' && z.summe === '8,48 €',
  `Zelle ${JSON.stringify(z?.zellen[iNacht])}, Summe „${z?.summe}"`)
z = zeile(stand, AB)
check('Ein halber Cent, den die alte Rundung ABrundete: 17 Minuten zu 18 € sind 1,28 € — nicht 1,27',
  z?.zellen[iNacht]?.join(' · ') === '0h 17m · 1,28 €' && z.summe === '1,28 €' && zeile(stand, AB2)?.summe === '1,28 €' && Math.round(1.275 * 100) === 127,
  `Zelle ${JSON.stringify(z?.zellen[iNacht])}, Summe „${z?.summe}"`)
z = zeile(stand, ZWEI)
check('Zwei Zuschlagsarten: Nacht 2,58 € und Spät 5,33 € — die Summe ist 7,91 €, die Summe der beiden Zeilen',
  z?.zellen[iNacht]?.join(' · ') === '0h 31m · 2,58 €' && z.zellen[iSpaet]?.join(' · ') === '0h 32m · 5,33 €' && z.summe === '7,91 €',
  `Nacht ${JSON.stringify(z?.zellen[iNacht])}, Spät ${JSON.stringify(z?.zellen[iSpaet])}, Summe „${z?.summe}"`)
z = zeile(stand, NACHT2)
check('Zwei Regeln EINER Art: In den Zellen stehen 2,83 € und 2,83 € — die Summe ist 5,65 €, wie in der Abrechnung (je Art gerundet), nicht 5,66',
  z?.zellen[iNacht]?.join(' · ') === '0h 30m · 2,83 €' && z.zellen[iNachtB]?.join(' · ') === '0h 30m · 2,83 €' && z.summe === '5,65 €',
  `Nacht ${JSON.stringify(z?.zellen[iNacht])}, Nacht B ${JSON.stringify(z?.zellen[iNachtB])}, Summe „${z?.summe}"`)
check('Jede Spaltensumme ist die Summe der Zellen, die darüber stehen: 16,45 € · 5,33 € · 2,83 €',
  stand.fuss[iNacht]?.join(' · ') === '3h 5m · 16,45 €' && stand.fuss[iSpaet]?.join(' · ') === '0h 32m · 5,33 €' && stand.fuss[iNachtB]?.join(' · ') === '0h 30m · 2,83 €',
  `Nacht ${JSON.stringify(stand.fuss[iNacht])}, Spät ${JSON.stringify(stand.fuss[iSpaet])}, Nacht B ${JSON.stringify(stand.fuss[iNachtB])}`)
check('Die Gesamtsumme ist die Summe der Summen rechts: 8,48 + 1,28 + 1,28 + 7,91 + 5,65 = 24,60 € — NICHT die der drei Spalten (24,61 €), denn die Abrechnung rundet je Art',
  stand.gesamtsumme === '24,60 €' && 1645 + 533 + 283 === 2461 && 848 + 128 + 128 + 791 + 565 === 2460, `gesamt „${stand.gesamtsumme}"`)

// Die Gegenprobe zu den Zahlen: Was die Schnittstelle UNGERUNDET liefert, ergäbe nach der alten Rechnung der Seite
// andere Beträge. Sonst bewiese die Fußzeile oben nichts — sie stünde bei jeder Rechnung so da.
const roh = await seite.evaluate(async ([jahr, monat]) => (await fetch(`/api/surcharges?year=${jahr}&month=${monat}`)).json(), [VOR.jahr, VOR.monat]).catch(() => null)
const rohVon = id => (roh?.rows ?? []).find(r => r.employeeName === NAME[id])
const cent = n => Math.round(n * 100 + 1e-7)
const alleRegeln = (roh?.rows ?? []).flatMap(r => r.byRule)
const nachtRoh = alleRegeln.filter(b => b.ruleName === NACHT).reduce((s, b) => s + b.euros, 0)
const allesRoh = alleRegeln.reduce((s, b) => s + b.euros, 0)
check('GEGENPROBE: Erst zusammengezählt und dann gerundet — die alte Rechnung der Seite — stünden da 7,92 € beim Menschen, 16,43 € unter der Spalte und 24,59 € als Gesamtsumme',
  cent((rohVon(ZWEI)?.byRule ?? []).reduce((s, b) => s + b.euros, 0)) === 792 && cent(nachtRoh) === 1643 && cent(allesRoh) === 2459,
  `Zweiarten ungerundet ${(rohVon(ZWEI)?.byRule ?? []).reduce((s, b) => s + b.euros, 0)}, Nacht ${nachtRoh}, alles ${allesRoh}`)
check('Jede Summe auf dem Bildschirm ist die, die die Schnittstelle für diesen Menschen nennt',
  (roh?.rows ?? []).length === 5 && roh.rows.every(r => stand.zeilen.find(x => x.name === r.employeeName)?.summe === `${r.gesamt.toFixed(2).replace('.', ',')} €`),
  (roh?.rows ?? []).map(r => `${r.employeeName}: ${r.gesamt}`).join(' · '))

// ══ 3. Die Datei „Übersicht" ════════════════════════════════════════════════
console.log('\n=== 3. Die Datei „Übersicht" ===')
const laden = seite.waitForEvent('download', { timeout: 12000 }).catch(() => null)
await seite.locator('button', { hasText: /^Übersicht$/ }).click().catch(() => {})
const datei = await laden
const inhalt = datei ? readFileSync(await datei.path(), 'utf8').replace(/^﻿/, '') : ''
const tabelle = inhalt.split('\n').filter(Boolean).map(l => (l.match(/"([^"]*)"/g) ?? []).map(c => c.slice(1, -1)))
const dKopf = tabelle[0] ?? []
const dZeile = id => tabelle.find(t => t[0] === NAME[id]) ?? []
const dNacht = dKopf.indexOf(NACHT), dSpaet = dKopf.indexOf(SPAET), dNachtB = dKopf.indexOf(NACHT_B), dSumme = dKopf.indexOf('Gesamtbetrag (€)')
check('Die Datei trägt den Monat, der oben steht, und hat eine Zeile je Mensch',
  datei?.suggestedFilename() === `zuschlaege-${VOR.jahr}-${String(VOR.monat).padStart(2, '0')}.csv` && tabelle.length === 6 && dNacht > 1 && dSpaet > 1 && dNachtB > 1
    && dSumme === dKopf.length - 1,
  `${datei?.suggestedFilename()} · ${tabelle.length} Zeilen · ${dKopf.join(' | ')}`)
check('In der Datei stehen dieselben Beträge wie auf dem Bildschirm: 8,48 · 1,28 · 1,28 · 7,91 · 5,65 — und je Regel 2,58 und 5,33, 2,83 und 2,83',
  dZeile(HALB)[dSumme] === '8.48' && dZeile(HALB)[dNacht] === '90min / 8.48€' && dZeile(AB)[dSumme] === '1.28' && dZeile(AB)[dNacht] === '17min / 1.28€'
    && dZeile(AB2)[dSumme] === '1.28' && dZeile(ZWEI)[dSumme] === '7.91' && dZeile(ZWEI)[dNacht] === '31min / 2.58€' && dZeile(ZWEI)[dSpaet] === '32min / 5.33€'
    && dZeile(NACHT2)[dSumme] === '5.65' && dZeile(NACHT2)[dNacht] === '30min / 2.83€' && dZeile(NACHT2)[dNachtB] === '30min / 2.83€',
  VORMONAT.map(id => dZeile(id).slice(1).join(' ; ')).join(' ‖ '))

// ══ 4. Der Vorvormonat — und was er über die Übergabe sagt ══════════════════
console.log('\n=== 4. Der Vorvormonat ===')
await monatWechseln(-1)
await ruhe()
stand = await lesen()
const hinweisOhneNummer = s => s.hinweise.find(h => h.includes('Ohne Personalnummer')) ?? ''
check('Im Vorvormonat steht ein anderer Mensch mit 5,00 € — und der Hinweis, dass ihm die Personalnummer fehlt',
  stand.monat === VORVOR.name && stand.zeilen.length === 1 && zeile(stand, OHNE)?.summe === '5,00 €' && hinweisOhneNummer(stand).includes(NAME[OHNE]) && !stand.ungeprueft,
  `${stand.zeilen.map(x => `${x.name} ${x.summe}`).join(', ')} · Hinweis „${hinweisOhneNummer(stand).slice(0, 80)}"`)

// ══ 5. Die letzte Anfrage gewinnt ═══════════════════════════════════════════
console.log('\n=== 5. Zweimal schnell den Monat gewechselt ===')
/*
 * Der Aufbau: Von hier (Vorvormonat) zum Vormonat und sofort wieder zurück. Die ANTWORT auf den Vormonat wird
 * aufgehalten, bis die für den Vorvormonat längst dasteht — und dann erst ausgeliefert. Aufgehalten wird die
 * Antwort, nicht die Anfrage: Der Server hat sie sofort beantwortet, sie kommt nur spät an. Genau das passiert
 * auf einer langsamen Leitung.
 */
let freigeben
const tor = new Promise(f => { freigeben = f })
let gehalten = 0, ausgeliefert = 0
await ctx.route(zuschlagsAdresse, async route => {
  if (monatVon(route) !== VOR.monat) return route.continue().catch(() => {})
  gehalten++
  const antwort = await route.fetch().catch(() => null)
  await tor
  if (antwort) { await route.fulfill({ response: antwort }).catch(() => {}); ausgeliefert++ } else await route.continue().catch(() => {})
})
let uFreigeben
const uTor = new Promise(f => { uFreigeben = f })
let uGehalten = 0
await ctx.route(uebergabeAdresse, async route => {
  if (monatVon(route) !== VOR.monat) return route.continue().catch(() => {})
  uGehalten++
  const antwort = await route.fetch().catch(() => null)
  await uTor
  if (antwort) await route.fulfill({ response: antwort }).catch(() => {})
  else await route.continue().catch(() => {})
})
await monatWechseln(1)
await seite.waitForTimeout(1500)
stand = await lesen()
await bild('02-wartet')
check('Solange die Antwort für den neuen Monat aussteht, steht vom alten nichts mehr da: keine Zeile, kein Knopf für eine Datei, kein Hinweis des alten Monats',
  gehalten >= 1 && uGehalten >= 1 && stand.monat === VOR.name && stand.laedt && stand.zeilen.length === 0 && stand.knopfUebersicht === 0 && stand.knopfUebergabe === 0
    && !hinweisOhneNummer(stand) && !stand.leer && !stand.fehler,
  `${gehalten}/${uGehalten} aufgehalten · Monat „${stand.monat}" · lädt ${stand.laedt} · ${stand.zeilen.length} Zeilen · Knöpfe ${stand.knopfUebersicht}/${stand.knopfUebergabe} · Hinweis „${hinweisOhneNummer(stand).slice(0, 40)}"`)
await monatWechseln(-1)
await ruhe()
stand = await lesen()
check('Zurück im Vorvormonat steht dessen Zeile wieder da — die Antwort für den Vormonat ist noch unterwegs',
  stand.monat === VORVOR.name && stand.zeilen.length === 1 && !!zeile(stand, OHNE) && ausgeliefert === 0,
  `Monat „${stand.monat}" · ${stand.zeilen.map(x => x.name).join(', ')} · ausgeliefert ${ausgeliefert}`)
freigeben(); uFreigeben()
await seite.waitForTimeout(2500)
stand = await lesen()
await bild('03-nach-der-spaeten-antwort')
check('Die verspätete Antwort für den Vormonat ist angekommen — und ändert nichts: Es steht da, was zum Monat in der Überschrift gehört, mit seinem Hinweis',
  ausgeliefert >= 1 && stand.monat === VORVOR.name && stand.ueberschrift.endsWith(VORVOR.name) && stand.zeilen.length === 1 && zeile(stand, OHNE)?.summe === '5,00 €'
    && !zeile(stand, HALB) && hinweisOhneNummer(stand).includes(NAME[OHNE]),
  `ausgeliefert ${ausgeliefert} · Monat „${stand.monat}" · ${stand.zeilen.map(x => `${x.name} ${x.summe}`).join(', ')} · Hinweis „${hinweisOhneNummer(stand).slice(0, 50)}"`)
await ctx.unroute(zuschlagsAdresse)
await ctx.unroute(uebergabeAdresse)

// ══ 6. Ein Fehler sieht aus wie ein Fehler ══════════════════════════════════
console.log('\n=== 6. Die Anfrage scheitert ===')
// Ohne Netz: Die Anfrage geht gar nicht hinaus.
await ctx.route(zuschlagsAdresse, route => route.abort().catch(() => {}))
await monatWechseln(1)
await seite.waitForTimeout(1500)
await ruhe()
stand = await lesen()
await bild('04-ohne-netz')
check('Ohne Netz: Statt der Zeilen steht da, dass keine Verbindung besteht — mit einem Knopf für den zweiten Versuch',
  stand.monat === VOR.name && stand.fehler.includes('Keine Verbindung — bitte gleich noch einmal versuchen.') && stand.nochmal && !stand.laedt,
  `Monat „${stand.monat}" · Fehler „${stand.fehler}"`)
check('… und NICHT die Zeilen des Monats davor, nicht „keine Zeiterfassungsdaten", kein Knopf für eine Datei',
  stand.zeilen.length === 0 && !stand.leer && stand.knopfUebersicht === 0 && stand.knopfUebergabe === 0 && !stand.anzahl,
  `${stand.zeilen.map(x => x.name).join(', ') || 'keine Zeile'} · leer ${stand.leer} · Knöpfe ${stand.knopfUebersicht}/${stand.knopfUebergabe} · „${stand.anzahl ?? ''}"`)
await ctx.unroute(zuschlagsAdresse)
await seite.locator('[data-kita="zuschlaege-nochmal"]').click().catch(() => {})
await ruhe()
stand = await lesen()
check('„Noch einmal versuchen" lädt den Monat, der oben steht: die fünf Menschen des Vormonats',
  stand.monat === VOR.name && stand.zeilen.length === 5 && zeile(stand, HALB)?.summe === '8,48 €' && !stand.fehler && stand.gesamtsumme === '24,60 €',
  `${stand.zeilen.length} Zeilen · gesamt „${stand.gesamtsumme}" · Fehler „${stand.fehler}"`)

// Der Server antwortet mit einem Fehler — und nennt ihn.
await ctx.route(zuschlagsAdresse, route => route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: 'Die Datenbank antwortet gerade nicht.' }) }).catch(() => {}))
await monatWechseln(-1)
await seite.waitForTimeout(800)
await ruhe()
stand = await lesen()
check('Ein Fehler des Servers: Es steht da, was er sagt — nicht „für diesen Monat gibt es keine Zeiterfassungsdaten"',
  stand.monat === VORVOR.name && stand.fehler.includes('Die Datenbank antwortet gerade nicht.') && !stand.leer && stand.zeilen.length === 0 && stand.knopfUebersicht === 0,
  `Fehler „${stand.fehler}" · leer ${stand.leer} · ${stand.zeilen.length} Zeilen`)
await ctx.unroute(zuschlagsAdresse)
// Der Dienst im Browser antwortet ohne Netz an Stelle des Servers — mit einem Kennwort, nicht mit einem Satz.
await ctx.route(zuschlagsAdresse, route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'offline' }) }).catch(() => {}))
await seite.locator('[data-kita="zuschlaege-nochmal"]').click().catch(() => {})
await seite.waitForTimeout(800)
await ruhe()
stand = await lesen()
check('Das Kennwort „offline" steht nicht auf der Seite — dort steht der Satz dazu',
  stand.fehler.includes('Keine Verbindung — bitte gleich noch einmal versuchen.') && !/offline/i.test(stand.fehler), `Fehler „${stand.fehler}"`)
await ctx.unroute(zuschlagsAdresse)
// Der Server antwortet, aber nicht mit dem, was die Seite lesen kann.
await ctx.route(zuschlagsAdresse, route => route.fulfill({ status: 200, contentType: 'text/html', body: '<html>Wartung</html>' }).catch(() => {}))
await seite.locator('[data-kita="zuschlaege-nochmal"]').click().catch(() => {})
await seite.waitForTimeout(800)
await ruhe()
stand = await lesen()
check('Eine Antwort, die keine ist (eine Wartungsseite statt Zahlen): ein Fehler, keine leere Tabelle',
  stand.fehler.includes('Die Zuschläge dieses Monats ließen sich nicht laden.') && !stand.leer && stand.zeilen.length === 0, `Fehler „${stand.fehler}" · leer ${stand.leer}`)
await ctx.unroute(zuschlagsAdresse)
await seite.locator('[data-kita="zuschlaege-nochmal"]').click().catch(() => {})
await ruhe()
stand = await lesen()
check('GEGENPROBE: Antwortet der Server wieder, steht der Monat da — der Fehlerkasten ist weg',
  stand.monat === VORVOR.name && stand.zeilen.length === 1 && !stand.fehler && !stand.nochmal, `${stand.zeilen.length} Zeilen · Fehler „${stand.fehler}"`)

// ══ 7. Die Prüfung der Übergabe scheitert ═══════════════════════════════════
console.log('\n=== 7. Ob der Übergabe etwas fehlt, lässt sich nicht prüfen ===')
await ctx.route(uebergabeAdresse, route => route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: 'Serverfehler' }) }).catch(() => {}))
await monatWechseln(1)
await ruhe(800)
stand = await lesen()
await bild('05-uebergabe-ungeprueft')
check('Kommt die Prüfung der Übergabe nicht zustande, sagt die Seite das — „nicht geprüft" ist nicht „nichts zu bemängeln"',
  stand.monat === VOR.name && stand.ungeprueft && stand.zeilen.length === 5 && stand.hinweise.some(h => h.includes('ließ sich gerade nicht prüfen')),
  `ungeprüft ${stand.ungeprueft} · ${stand.hinweise.map(h => h.slice(0, 50)).join(' ‖ ')}`)
await ctx.unroute(uebergabeAdresse)
await ctx.route(uebergabeAdresse, route => route.abort().catch(() => {}))
await monatWechseln(-1)
await ruhe(800)
stand = await lesen()
check('… auch ohne Netz, und dann steht auch der Hinweis des Monats nicht da, der sich nicht prüfen ließ',
  stand.monat === VORVOR.name && stand.ungeprueft && !hinweisOhneNummer(stand), `ungeprüft ${stand.ungeprueft} · Hinweis „${hinweisOhneNummer(stand).slice(0, 40)}"`)
await ctx.unroute(uebergabeAdresse)
await monatWechseln(1)
await ruhe(800)
stand = await lesen()
check('GEGENPROBE: Kommt die Prüfung zustande und findet nichts, steht kein Hinweis da — im Vormonat haben alle eine Personalnummer',
  stand.monat === VOR.name && !stand.ungeprueft && !hinweisOhneNummer(stand) && stand.zeilen.length === 5, `ungeprüft ${stand.ungeprueft} · ${stand.hinweise.length} Hinweise`)

// Beides scheitert zugleich — und der zweite Versuch holt BEIDES nach, nicht nur die Zeilen.
await ctx.route(zuschlagsAdresse, route => route.abort().catch(() => {}))
await ctx.route(uebergabeAdresse, route => route.abort().catch(() => {}))
await monatWechseln(-1)
await ruhe(800)
stand = await lesen()
check('Ohne Netz für beides: der Fehlerkasten statt der Zeilen UND der Hinweis, dass die Übergabe ungeprüft ist',
  stand.monat === VORVOR.name && stand.fehler.includes('Keine Verbindung') && stand.ungeprueft && stand.zeilen.length === 0, `Fehler „${stand.fehler}" · ungeprüft ${stand.ungeprueft}`)
await ctx.unroute(zuschlagsAdresse)
await ctx.unroute(uebergabeAdresse)
await seite.locator('[data-kita="zuschlaege-nochmal"]').click().catch(() => {})
await ruhe(800)
stand = await lesen()
check('„Noch einmal versuchen" holt beides nach: die Zeile des Vorvormonats und die Prüfung der Übergabe — mit dem Hinweis, den sie findet',
  stand.monat === VORVOR.name && stand.zeilen.length === 1 && !stand.fehler && !stand.ungeprueft && hinweisOhneNummer(stand).includes(NAME[OHNE]),
  `${stand.zeilen.length} Zeilen · ungeprüft ${stand.ungeprueft} · Hinweis „${hinweisOhneNummer(stand).slice(0, 50)}"`)

// ══ 8. Die Anfrage selbst scheitert — ohne den Dienst im Browser ════════════
console.log('\n=== 8. Ohne den Dienst im Browser ===')
/*
 * Bis hierher hat „ohne Netz" nicht die Seite erlebt, sondern der Dienst im Browser (`public/sw.js`): Er fängt
 * die gescheiterte Anfrage ab und antwortet der Seite mit 503 und dem Kennwort `offline`. Das ist der gewöhnliche
 * Fall, aber nicht der einzige — beim allerersten Besuch, im privaten Fenster und überall, wo es den Dienst
 * nicht gibt, scheitert die Anfrage der Seite selbst.
 *
 * Aufgefallen ist es an zwei Gegenproben: Der Zweig für genau diesen Fall war ausgebaut (einmal für die Zeilen,
 * einmal für die Prüfung der Übergabe), und die Prüfung blieb grün. Sie hatte den Fall nie hergestellt. Deshalb
 * ein zweites Fenster, in dem der Dienst gar nicht erst anläuft.
 */
const zwei = await fenster({ serviceWorkers: 'block' })
await zwei.seite.goto(`${BASIS}/company/surcharges`, { waitUntil: 'domcontentloaded' })
await ruhe(800, zwei.seite)
await zwei.ctx.route(zuschlagsAdresse, route => route.abort().catch(() => {}))
await zwei.ctx.route(uebergabeAdresse, route => route.abort().catch(() => {}))
await monatWechseln(-1, zwei.seite)
await ruhe(1200, zwei.seite)
stand = await lesen(zwei.seite)
await bild('06-ohne-dienst', zwei.seite)
check('In diesem Fenster läuft kein Dienst im Browser — im ersten lief einer',
  stand.dienst === false && (await lesen()).dienst === true, `zweites Fenster: ${stand.dienst} · erstes: ${(await lesen()).dienst}`)
check('Scheitert die Anfrage selbst, steht derselbe Satz da und derselbe Knopf — keine Zeile, nicht „keine Zeiterfassungsdaten"',
  stand.monat === VOR.name && stand.fehler.includes('Keine Verbindung — bitte gleich noch einmal versuchen.') && stand.nochmal && stand.zeilen.length === 0 && !stand.leer && !stand.laedt,
  `Monat „${stand.monat}" · Fehler „${stand.fehler}" · leer ${stand.leer}`)
check('… und die Übergabe gilt als ungeprüft, nicht als in Ordnung', stand.ungeprueft, `ungeprüft ${stand.ungeprueft}`)
await zwei.ctx.unroute(zuschlagsAdresse)
await zwei.ctx.unroute(uebergabeAdresse)
await zwei.seite.locator('[data-kita="zuschlaege-nochmal"]').click().catch(() => {})
await ruhe(800, zwei.seite)
stand = await lesen(zwei.seite)
check('GEGENPROBE: Mit Netz steht auch in diesem Fenster der Vormonat da — fünf Menschen, 24,60 €, kein Fehler, kein Hinweis',
  stand.monat === VOR.name && stand.zeilen.length === 5 && stand.gesamtsumme === '24,60 €' && !stand.fehler && !stand.ungeprueft,
  `${stand.zeilen.length} Zeilen · gesamt „${stand.gesamtsumme}" · Fehler „${stand.fehler}" · ungeprüft ${stand.ungeprueft}`)
await zwei.ctx.close()

// ══ Schluss ═════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
check('Auf der Seite ist kein Fehler im Browser aufgetreten', ausnahmen.length === 0, ausnahmen.slice(0, 3).join(' · '))
await browser.close()
await wegraeumen()
const reste = await resteDesBetriebs()
check('Endzustand: Von diesem Betrieb steht in keiner Tabelle mehr etwas — kein Konto, keine Zeit, kein Regelwerk',
  reste.length === 0 && await prisma.customer.count({ where: { id: KUNDE } }) === 0 && await prisma.user.count({ where: { email: MAIL } }) === 0
    && await prisma.timeLog.count({ where: { employeeId: { in: EIGENE } } }) === 0 && await prisma.surchargeRuleSet.count({ where: { id: REGELWERK } }) === 0,
  reste.join(' · '))

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fail ? 1 : 0)
