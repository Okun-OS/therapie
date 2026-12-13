// Nachweis (Browser) §342: Die einzelne Abrechnung von Hand — was die Maske zeigt und tut.
//
//     node --env-file=.env pruefungen/browser/lohn-von-hand.mjs
//
// WORUM ES GEHT
// Neben dem Lohnlauf gibt es auf der Abrechnungsseite „Einzelne Abrechnung von
// Hand". Die Maske war leer — Lohn, Steuerklasse und Versicherung für jede
// Person von vorn einzutippen —, „Berechnen" rechnete IM BROWSER und nur mit
// dem Eingetippten, gespeichert wurde, was danach der Server rechnete, und
// keine der beiden Rechnungen kannte die Beschäftigungsart: Ein Minijob über
// 550 € kam mit 116,33 € Abzug heraus statt mit 19,80 €. „Speichern" schloss
// die Maske, was immer der Server antwortete.
//
// `d29` prüft an der Schnittstelle, dass der Weg jetzt richtig rechnet und
// ablehnt, was er nicht rechnen kann. Was die Maske daraus macht, sieht nur,
// wer sie öffnet:
//
//   VORBELEGT            Wer eine Person wählt, bekommt ihre Stammdaten in die
//                        Felder und liest, als was sie beschäftigt ist.
//   EINE RECHNUNG        Das Ergebnis kommt vom Server — der Minijob mit
//                        19,80 € Abzug, wie im Lohnlauf.
//   ERGEBNIS UND EINGABE Wer nach dem Rechnen etwas ändert, hat kein Ergebnis
//                        mehr; eine Antwort, die zu einer älteren Eingabe
//                        gehört, kommt nicht mehr auf den Bildschirm.
//   NEUE PERSON          Was zur Person davor gehörte, bleibt nicht stehen.
//   DIE LETZTE ANFRAGE   … gewinnt auch beim Laden der Stammdaten.
//   ABGELEHNT            Eine Pfändung: Die Maske sagt es und bietet kein
//                        Speichern an.
//   GESCHEITERT          Antwortet der Server beim Speichern mit einem Fehler,
//                        bleibt die Maske offen und sagt es.
//   GESPEICHERT          Die Zeile trägt „von Hand", und der Satz dazu steht
//                        als erster unter ihren Hinweisen.
//   DER LOHNLAUF DANACH  rechnet neu — und die Zeile sagt, dass dort eine von
//                        Hand gerechnete stand.
//   IHR MONAT            Wechselt hinter der Maske der Monat, fängt sie neu an.
//   IM FENSTER           Die Maske steht im Fenster, auch auf einer langen
//                        Seite, und die Leiste am unteren Rand liegt nicht
//                        über ihr. (Die erste Fassung dieser Prüfung konnte
//                        „Berechnen" nicht anklicken: Die Maske lag in der
//                        Mitte der SEITE, unter dem Bildschirm.)
//
// DER FALL — fest für Dezember 2026, in einem eigenen Betrieb
// Vier Personen: ein Minijob, ein Festgehalt (Steuerklasse 3, Sachsen,
// evangelisch), eine mit laufender Pfändung, eine ohne Lohn-Stammdaten. Am
// Ende ist der Betrieb restlos entfernt.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (eigener Betrieb), nichts Gedeckeltes zählen
// (gelesen werden die Zahlen und Sätze, wie sie dastehen), jede Fähigkeit mit
// Gegenprobe. Bildschirmfotos zum Ansehen mit `KITA_BILDER=<Ordner>`.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const JAHR = 2026, MONAT = 12
const KUNDE = 'lvh-pruef-betrieb', ORT = 'lvh-pruef-haus', MAIL = 'lvh-pruef-gf@pruefung.test'
const MINI = 'lvh-pruef-mini', FEST = 'lvh-pruef-fest', PFAND = 'lvh-pruef-pfand', OHNE = 'lvh-pruef-ohne'
const NAME = { [MINI]: 'Minijob (Prüfung)', [FEST]: 'Festgehalt (Prüfung)', [PFAND]: 'Mit Pfändung (Prüfung)', [OHNE]: 'Ohne Stammdaten (Prüfung)' }
const EIGENE = [MINI, FEST, PFAND, OHNE]
const KASSE = 'Prüfkasse LVH'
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
  return reste
}
async function wegraeumen() {
  const konten = (await prisma.user.findMany({ where: { email: MAIL }, select: { id: true } })).map(u => u.id)
  await prisma.auditLog.deleteMany({ where: { OR: [{ userId: { in: konten } }, { entityId: { in: EIGENE } }] } })
  for (const t of await tabellenMitKunde()) {
    if (t === 'Customer') continue
    await prisma.$executeRawUnsafe(`DELETE FROM "${t}" WHERE "customerId" = $1`, KUNDE)
  }
  await prisma.user.deleteMany({ where: { email: MAIL } })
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
  data: { id: KUNDE, name: 'Handbetrieb (Browser-Prüfung)', contactName: 'Prüfung', contactEmail: MAIL, status: 'active', plan: 'starter', seatsLicensed: 10, createdAt: '2024-01-01' },
})
await prisma.user.create({
  data: { email: MAIL, name: 'Prüf Geschäftsführung', role: 'company', passwordHash: await bcrypt.hash('Test1234!', 4), customerId: KUNDE },
})
await prisma.location.create({
  data: { id: ORT, customerId: KUNDE, name: 'Handhaus (Browser-Prüfung)', address: 'Prüfweg 342', city: 'Berlin', state: 'BE', bundesland: 'BE', adminId: 'lvh-pruefung' },
})
for (const id of EIGENE) {
  await prisma.employee.create({ data: { id, name: NAME[id], email: `${id}@pruefung.test`, role: 'Fachkraft', position: 'Fachkraft', weeklyHours: 40, joinedAt: '2024-01-01', locationId: ORT, customerId: KUNDE } })
}

// Stammdaten, Umlagesätze und Pfändung gehen durch die Schnittstelle — wie im Betrieb.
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
  await sende('/api/payroll/umlagen', 'PUT', { kasse: KASSE, u1Satz: 2.4, u2Satz: 0.44, u1Erstattung: 70, gueltigAb: `${JAHR}-01-01` }),
  await stammdaten(MINI, '9342', { beschaeftigungsart: 'minijob', monatsgehalt: 550, pauschalsteuer: true }),
  await stammdaten(FEST, '9343', { steuerklasse: 3, kinderfreibetraege: 1, konfession: 'ev', bundesland: 'Sachsen' }),
  await stammdaten(PFAND, '9344', {}),
  await sende('/api/payroll/pfaendung', 'POST', { employeeId: PFAND, glaeubiger: 'Stadtkasse (Browser-Prüfung)', aktenzeichen: '12 M 342/26', zugestelltAm: `${JAHR}-03-10`, forderung: 4000, unterhaltspflichten: 0 }),
]
const eintrag = id => prisma.payrollEntry.findUnique({ where: { employeeId_year_month: { employeeId: id, year: JAHR, month: MONAT } } })

// ── Browser ─────────────────────────────────────────────────────────────────
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const ausnahmen = []
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: BILDER ? 2 : 1, locale: 'de-DE' })
ctx.setDefaultTimeout(12000)
ctx.setDefaultNavigationTimeout(60000)
await ctx.addInitScript(() => {
  try {
    localStorage.setItem('okun_whats_new_v2_location_model', '1')
    for (const r of ['employee', 'admin', 'company', 'okun']) localStorage.setItem(`okun_tour_done_v6:${r}`, '1')
  } catch { /* kein Speicher in diesem Dokument */ }
})
ctx.on('page', s => s.on('pageerror', e => {
  if (!/Failed to fetch|NetworkError|The operation was aborted/i.test(String(e.message))) ausnahmen.push(String(e.message).slice(0, 160))
}))
const seite = await ctx.newPage()
let angemeldet = false
for (let anlauf = 1; anlauf <= 3 && !angemeldet; anlauf++) {
  if (!seite.url().includes('/login')) await seite.goto(`${BASIS}/login`, { waitUntil: 'domcontentloaded' })
  await seite.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
  await seite.waitForTimeout(2000)
  await seite.fill('input[type="email"]', MAIL).catch(() => {})
  await seite.fill('input[type="password"]', 'Test1234!').catch(() => {})
  await seite.click('button[type="submit"]', { force: true }).catch(() => {})
  await seite.waitForFunction(() => !location.pathname.startsWith('/login'), { timeout: 20000 }).catch(() => {})
  angemeldet = !seite.url().includes('/login')
}
if (!angemeldet) {
  console.log('\n✗ Die Anmeldung ist nicht durchgegangen — nichts gemessen.')
  await browser.close(); await wegraeumen(); await prisma.$disconnect(); process.exit(1)
}

/** Warten, bis die Seite GELADEN hat — nicht eine feste Zeit (siehe `lohn-hinweise.mjs`). */
const ruhe = async (danach = 400) => {
  await seite.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
  await seite.waitForSelector('[data-lohn="monat"]', { timeout: 60000 }).catch(() => {})
  await seite.waitForTimeout(250)
  await seite.waitForFunction(() => !document.querySelector('[data-lohn="laedt"]'), null, { timeout: 30000 }).catch(() => {})
  await seite.waitForTimeout(danach)
}
const bild = async name => {
  if (!BILDER) return
  await seite.screenshot({ path: `${BILDER}/lohn-von-hand-${name}.png`, fullPage: false }).catch(() => {})
}
/** Die ganze Maske auf EINEM Bild: Für das Foto wird das Fenster so hoch, dass sie nicht rollen muss. */
const bildDerMaske = async name => {
  if (!BILDER) return
  const vorher = seite.viewportSize()
  await seite.setViewportSize({ width: vorher.width, height: 2600 })
  await seite.waitForTimeout(250)
  await seite.locator('[role="dialog"]').screenshot({ path: `${BILDER}/lohn-von-hand-${name}.png` }).catch(() => {})
  await seite.setViewportSize(vorher)
  await seite.waitForTimeout(250)
}
async function zumMonat(jahr, monat) {
  await seite.waitForSelector('[data-lohn="monat"]', { timeout: 60000 }).catch(() => {})
  for (let i = 0; i < 80; i++) {
    const [name, j] = ((await seite.locator('[data-lohn="monat"]').innerText().catch(() => '')) || '').trim().split(' ')
    const ist = Number(j) * 12 + MONATE.indexOf(name), soll = jahr * 12 + (monat - 1)
    if (!Number.isFinite(ist) || ist === soll) break
    await seite.locator(`button[aria-label="${ist > soll ? 'Vorheriger Monat' : 'Nächster Monat'}"]`).click().catch(() => {})
    await seite.waitForTimeout(80)
  }
  await ruhe(500)
}

/** Was in der Maske steht — gelesen, nicht gerechnet. „Sichtbar" heißt: Es hat eine Fläche auf dem Bildschirm. */
const maske = () => seite.evaluate(() => {
  const t = el => (el?.innerText ?? '').replace(/\s+/g, ' ').trim()
  const eins = a => document.querySelector(a)
  const sichtbar = el => {
    if (!el) return false
    const r = el.getBoundingClientRect(), s = getComputedStyle(el)
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'
  }
  const m = eins('[data-lohn="hand-maske"]')
  if (!m || !sichtbar(m)) return { offen: false }
  const dialog = m.closest('[role="dialog"]')
  const wert = id => eins(`#${id}`)?.value ?? null
  const flaeche = el => { const r = el?.getBoundingClientRect(); return r ? { oben: Math.round(r.top), unten: Math.round(r.bottom) } : null }
  /*
   * Wo die Maske liegt — gemessen, BEVOR irgendetwas rollt. Die erste Fassung rief vorher `scrollIntoView` auf den
   * Knopf „Berechnen": Das rollt auch die SEITE, und eine Maske, die 1.400 Pixel unter dem Bildschirm lag, stand
   * beim Messen im Fenster. Die Gegenprobe, die die Maske zurück in die Seite baute, fiel deshalb nicht an diesem
   * Satz auf, sondern erst am nächsten (der Leiste über dem Knopf).
   */
  const lage = flaeche(dialog)
  const gerollt = Math.round(window.scrollY)
  // Was an der Mitte von „Berechnen" zuoberst liegt: der Knopf selbst — oder etwas, das über ihm liegt. Gerollt
  // wird dafür nur IN der Maske (ihr eigener Rollbalken), nie die Seite dahinter.
  const knopf = eins('[data-lohn="hand-berechnen"]')
  if (dialog && knopf) {
    const d = dialog.getBoundingClientRect(), k = knopf.getBoundingClientRect()
    if (k.bottom > d.bottom - 8) dialog.scrollTop += k.bottom - d.bottom + 24
    if (k.top < d.top + 8) dialog.scrollTop -= d.top - k.top + 24
  }
  const kr = knopf?.getBoundingClientRect()
  const imFenster = !!kr && kr.top >= 0 && kr.bottom <= window.innerHeight
  const oben = kr && imFenster ? document.elementFromPoint(kr.left + kr.width / 2, kr.top + kr.height / 2) : null
  return {
    offen: true,
    titel: t(dialog?.querySelector('h2')),
    name: dialog?.getAttribute('aria-label') ?? null,
    fenster: window.innerHeight,
    lage,
    gerollt,
    knopfImFenster: imFenster,
    // Was der Arbeitgeber zusammen trägt — steht in der Zeile mit dieser Beschriftung.
    agKosten: t(Array.from(m.querySelectorAll('[data-lohn="hand-ergebnis"] span')).find(x => t(x) === 'AG-Gesamtkosten')?.nextElementSibling),
    knopfFrei: !!oben && (oben === knopf || knopf.contains(oben)),
    ueberDemKnopf: oben && !(oben === knopf || knopf.contains(oben)) ? `${oben.tagName.toLowerCase()}.${String(oben.className).slice(0, 50)}` : null,
    person: eins('[data-lohn="hand-person"]')?.value ?? '',
    stamm: {
      zustand: eins('[data-lohn="hand-stammdaten"]')?.getAttribute('data-zustand') ?? null,
      text: t(eins('[data-lohn="hand-stammdaten"]')), vereinbart: t(eins('[data-lohn="hand-vereinbart"]')),
    },
    modus: Array.from(m.querySelectorAll('button[aria-pressed="true"]')).map(t).join(','),
    monatsgehalt: wert('hand-monthlyWage'), stundenlohn: wert('hand-hourlyWage'),
    klasse: eins('[data-lohn="hand-klasse"]')?.value ?? null, kinder: wert('hand-childCount'),
    versicherung: wert('hand-versicherung'), kirche: eins('#church')?.checked ?? null, land: wert('hand-land'),
    berechnen: { gesperrt: eins('[data-lohn="hand-berechnen"]')?.disabled ?? null, text: t(eins('[data-lohn="hand-berechnen"]')) },
    zuschlaege: sichtbar(eins('[data-lohn="hand-zuschlaege"]')) ? t(eins('[data-lohn="hand-zuschlaege"]')) : null,
    meldung: sichtbar(eins('[data-lohn="hand-meldung"]')) ? t(eins('[data-lohn="hand-meldung"]')) : null,
    ergebnis: sichtbar(eins('[data-lohn="hand-ergebnis"]')),
    art: t(eins('[data-lohn="hand-art"]')), brutto: t(eins('[data-lohn="hand-brutto"]')),
    abzuege: t(eins('[data-lohn="hand-abzuege"]')), netto: t(eins('[data-lohn="hand-netto"]')),
    hinweise: Array.from(m.querySelectorAll('[data-lohn="hand-hinweis"]')).map(li => ({ art: li.getAttribute('data-art'), text: t(li) })),
    ersetzt: sichtbar(eins('[data-lohn="hand-ersetzt"]')) ? t(eins('[data-lohn="hand-ersetzt"]')) : null,
    speichern: sichtbar(eins('[data-lohn="hand-speichern"]')),
    allerText: t(m),
    // Läuft die Maske in der Breite über? (Sie hat ihre eigene Rolle; die Seite dahinter misst `ueberbreit`.)
    zuBreit: (dialog?.scrollWidth ?? 0) - (dialog?.clientWidth ?? 0),
  }
}).catch(() => null)
/** Die Zeilen der Tabelle hinter der Maske. */
const zeilen = () => seite.evaluate(() => {
  const t = el => (el?.innerText ?? '').replace(/\s+/g, ' ').trim()
  return {
    monat: t(document.querySelector('[data-lohn="monat"]')),
    zeilen: Array.from(document.querySelectorAll('[data-lohn="abrechnung"]')).map(tr => ({
      name: t(tr.querySelector('[data-lohn="name"]')),
      vonHand: t(tr.querySelector('[data-lohn="marke-von-hand"]')) || null,
      marke: t(tr.querySelector('[data-lohn="hinweise-marke"]')) || null,
      offen: tr.querySelector('[data-lohn="hinweise-marke"]')?.getAttribute('aria-expanded') ?? null,
      text: t(tr),
    })),
    kopf: t(document.querySelector('[data-lohn="hinweise-kopf"]')),
    hinweiszeilen: Array.from(document.querySelectorAll('[data-lohn="hinweise-zeile"]')).map(tr => Array.from(tr.querySelectorAll('li')).map(t)),
    ohneAbrechnung: Array.from(document.querySelectorAll('[data-lohn="hinweise-person"]')).map(t),
  }
}).catch(() => null)
const ueberbreit = () => seite.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => -1)

/** Schrift, die sich vom Grund nicht abhebt: Knöpfe unter 3 : 1, Text unter 4,5 : 1 (siehe `lohn-hinweise.mjs`). */
const unlesbar = wo => seite.evaluate(auswahl => {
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
    for (const el of wurzel.querySelectorAll('*')) {
      const r = el.getBoundingClientRect()
      const text = Array.from(el.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim()
      const stil = getComputedStyle(el)
      if (r.width === 0 || r.height === 0 || !text) continue
      if (stil.visibility === 'hidden' || Number(stil.opacity) < 0.6 || el.disabled || el.tagName === 'OPTION') continue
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

const oeffnen = async () => {
  await seite.locator('[data-lohn="von-hand"]').click()
  await seite.waitForSelector('[data-lohn="hand-maske"]', { timeout: 8000 }).catch(() => {})
  await seite.waitForTimeout(200)
}
const schliessen = async () => {
  await seite.locator('[role="dialog"] button[aria-label="Schließen"]').click().catch(() => {})
  await seite.waitForSelector('[data-lohn="hand-maske"]', { state: 'detached', timeout: 8000 }).catch(() => {})
}
/** Eine Person wählen und warten, bis ihre Stammdaten geladen sind (oder feststeht, dass es keine gibt). */
const waehlen = async (id, warten = true) => {
  await seite.locator('[data-lohn="hand-person"]').selectOption(id)
  if (!warten) return
  await seite.waitForFunction(() => {
    const z = document.querySelector('[data-lohn="hand-stammdaten"]')?.getAttribute('data-zustand')
    return !!z && z !== 'laedt'
  }, null, { timeout: 12000 }).catch(() => {})
  await seite.waitForTimeout(250)
}
const istVorschau = anfrage => anfrage.method() === 'POST' && new URL(anfrage.url()).pathname === '/api/payroll' && /"vorschau":true/.test(anfrage.postData() ?? '')
const istSpeichern = anfrage => anfrage.method() === 'POST' && new URL(anfrage.url()).pathname === '/api/payroll' && !/"vorschau":true/.test(anfrage.postData() ?? '')
/** „Berechnen" drücken und warten, bis die Antwort da ist — auch die, die ablehnt. */
const berechnen = async () => {
  const antwort = seite.waitForResponse(r => istVorschau(r.request()), { timeout: 30000 }).catch(() => null)
  await seite.locator('[data-lohn="hand-berechnen"]').click()
  const a = await antwort
  await seite.waitForTimeout(350)
  return a?.status() ?? 0
}

// ══ 1. Die Maske öffnet zu ihrem Monat ══════════════════════════════════════
console.log('=== 1. Die Maske öffnet zu ihrem Monat ===')
await seite.goto(`${BASIS}/company/payroll`, { waitUntil: 'domcontentloaded' })
await ruhe(800)
await zumMonat(JAHR, MONAT)
check('Der eigene Betrieb ist eingerichtet: die Sätze der Kasse, drei Stammdaten, eine Pfändung',
  angelegt.every(a => a.status < 300), angelegt.map(a => `${a.status} ${a.body?.error ?? ''}`).join(' / '))
let seitenstand = await zeilen()
check('Die Seite steht auf Dezember 2026, und es gibt noch keine Abrechnung', seitenstand?.monat === 'Dezember 2026' && seitenstand.zeilen.length === 0, JSON.stringify(seitenstand))
/*
 * Die Seite künstlich lang machen — länger als drei Fenster, wie ein Dezember mit dreißig Abrechnungen. Im eigenen
 * Betrieb dieser Prüfung stehen vier Personen; an einer kurzen Seite sieht man nicht, ob die Maske am Fenster hängt
 * oder an der Seite.
 */
await seite.evaluate(() => {
  const lang = document.createElement('div')
  lang.id = 'lvh-pruef-lang'
  lang.style.height = '3000px'
  document.querySelector('main')?.appendChild(lang)
})
const seitenhoehe = await seite.evaluate(() => document.documentElement.scrollHeight)
// Der Knopf, der die Maske öffnet, steht im Bild; die Seite bleibt, wo sie ist.
await seite.locator('[data-lohn="von-hand"]').scrollIntoViewIfNeeded().catch(() => {})
const gerolltVorher = await seite.evaluate(() => Math.round(window.scrollY))
await oeffnen()
let m = await maske()
await bild('0-offen')
check('„Einzelne Abrechnung von Hand" öffnet die Maske — in der Überschrift steht, für welchen Monat, und so heißt der Dialog auch für ein Vorleseprogramm',
  m?.offen === true && m.titel === 'Einzelne Abrechnung von Hand · Dezember 2026' && m.name === m.titel, JSON.stringify({ offen: m?.offen, titel: m?.titel, name: m?.name }))
check('Die Seite ist länger als drei Fenster — und die Maske steht IM Fenster, von oben bis unten, nicht in der Mitte der Seite',
  seitenhoehe > 3 * (m?.fenster ?? 9999) && m?.lage?.oben >= 0 && m.lage.unten <= m.fenster && m.lage.unten - m.lage.oben > 300,
  `Seite ${seitenhoehe} px · Fenster ${m?.fenster} px · Maske von ${m?.lage?.oben} bis ${m?.lage?.unten}`)
check('… und „Berechnen" steht im Fenster, ohne dass die Seite dafür rollen muss; über dem Knopf liegt nichts — die Leiste am unteren Rand verdeckt ihn nicht',
  m?.knopfImFenster === true && m.knopfFrei === true && m.gerollt === gerolltVorher, `im Fenster ${m?.knopfImFenster} · über dem Knopf: ${m?.ueberDemKnopf} · Seite gerollt ${gerolltVorher} → ${m?.gerollt}`)
await seite.evaluate(() => document.getElementById('lvh-pruef-lang')?.remove())
check('Ohne Person lässt sich nicht rechnen; zu den Zuschlagsstunden steht, dass dieser Weg daraus nichts rechnet',
  m?.berechnen.gesperrt === true && m.person === '' && m.stamm.zustand === null
    && /Zuschläge rechnet dieser Weg nicht/.test(m.zuschlaege ?? '') && /im Lohnlauf/.test(m.zuschlaege ?? ''),
  JSON.stringify({ gesperrt: m?.berechnen.gesperrt, zuschlaege: m?.zuschlaege }))

// ══ 2. Minijob ═══════════════════════════════════════════════════════════════
console.log('\n=== 2. Minijob: vorbelegt — und gerechnet wie im Lohnlauf ===')
await waehlen(MINI)
m = await maske()
check('Die Person ist gewählt: Ihre Lohn-Stammdaten stehen in den Feldern — Monatsgehalt 550, Steuerklasse 1 —, und darüber, als was sie beschäftigt ist: „Minijob mit 2 % Pauschsteuer"',
  m?.stamm.zustand === 'da' && m.stamm.vereinbart === 'Minijob mit 2 % Pauschsteuer' && m.modus === 'Monatsgehalt' && m.monatsgehalt === '550' && m.klasse === '1'
    && /das gilt auch für diese Abrechnung/.test(m.stamm.text),
  JSON.stringify({ stamm: m?.stamm, modus: m?.modus, gehalt: m?.monatsgehalt, klasse: m?.klasse }))
let status = await berechnen()
m = await maske()
await bildDerMaske('1-minijob')
check('„Berechnen": Das Ergebnis kommt vom Server — abgerechnet als Minijob, 550,00 € brutto, 19,80 € Abzug, 530,20 € netto',
  status === 200 && m?.ergebnis === true && m.art === 'Minijob' && m.brutto === '550,00 €' && m.abzuege === '− 19,80 €' && m.netto === '530,20 €' && m.speichern === true,
  `HTTP ${status} · ${JSON.stringify({ art: m?.art, brutto: m?.brutto, abzuege: m?.abzuege, netto: m?.netto, meldung: m?.meldung })}`)
check('GEGENPROBE: Die Zahlen von vorher stehen nirgends — weder die 433,67 € netto noch die 116,33 € Abzug, mit denen der Minijob als Regelfall herauskam',
  m?.ergebnis === true && !/433,67|116,33/.test(m?.allerText ?? ''))
/*
 * Der eigene Betrieb dieser Prüfung hat fünf Beschäftigte und nimmt damit an der U1 teil (§3 AAG: bis 30) — anders
 * als der Betrieb der Entwicklungsdatenbank, an dem `d29` rechnet. Hier steht deshalb fest, was der Arbeitgeber
 * trägt: 550,00 € + 82,50 € Rente + 71,50 € Kranken + 11,00 € Pauschsteuer + U1 13,20 € + U2 2,42 € + 0,83 €
 * Insolvenzgeld = 731,45 €. Ohne die Umlagen der Kasse wären es 715,83 €.
 */
check('Was der Arbeitgeber zusammen trägt, steht mit den Umlagen der Kasse da: 731,45 € — die U1 (2,4 %: 13,20 €) eingeschlossen, an der dieser Betrieb teilnimmt',
  m?.agKosten === '731,45 €' && 55000 + 8250 + 7150 + 1100 + 1320 + 242 + 83 === 73145, `AG-Gesamtkosten ${m?.agKosten}`)
check('Im Ergebnis steht zuerst, dass die Abrechnung von Hand gerechnet ist und was der Lohnlauf mit dem Entwurf tut — und dass der Arbeitgeber die Pauschsteuer trägt',
  m?.hinweise[0]?.art === 'vonHand' && m.hinweise[0].text.startsWith('Von Hand gerechnet. Entgelt und Stunden stammen aus der Eingabe')
    && /rechnet der Lohnlauf sie neu/.test(m.hinweise[0].text) && m.hinweise.some(h => h.text.startsWith('Minijob mit Pauschsteuer')),
  (m?.hinweise ?? []).map(h => `${h.art}: ${h.text.slice(0, 70)}`).join(' ‖ '))

// ══ 3. Ergebnis und Eingabe ══════════════════════════════════════════════════
console.log('\n=== 3. Ein Ergebnis gilt für die Eingabe, aus der es gerechnet wurde ===')
await seite.locator('[data-lohn="hand-klasse"]').selectOption('3')
await seite.waitForTimeout(250)
m = await maske()
check('Die Steuerklasse geändert: Das Ergebnis ist weg, und „Speichern" mit ihm — gespeichert wird nur, was als Ergebnis dasteht',
  m?.ergebnis === false && m.speichern === false && m.klasse === '3', JSON.stringify({ ergebnis: m?.ergebnis, speichern: m?.speichern }))
status = await berechnen()
m = await maske()
check('Neu gerechnet: Das Ergebnis steht wieder da — und sagt, wo die Eingabe von den Stammdaten abweicht',
  status === 200 && m?.ergebnis === true && m.hinweise.some(h => h.art === 'hinweis' && h.text === 'Abweichend von den Lohn-Stammdaten: Steuerklasse 3 statt 1.'),
  (m?.hinweise ?? []).map(h => h.text.slice(0, 70)).join(' ‖ '))

// Die Antwort auf eine Vorschau aufhalten; währenddessen ändert sich die Eingabe.
let aufgehalten = 0
const haltAuf = async route => {
  if (!istVorschau(route.request())) return route.continue()
  aufgehalten++
  const antwort = await route.fetch()
  await new Promise(r => setTimeout(r, 1800))
  await route.fulfill({ response: antwort }).catch(() => {})
}
await ctx.route('**/api/payroll', haltAuf)
await seite.locator('[data-lohn="hand-berechnen"]').click()
await seite.waitForTimeout(300)
const waehrend = await maske()
await seite.locator('#hand-childCount').fill('1')
await seite.waitForTimeout(2600)
m = await maske()
await ctx.unroute('**/api/payroll', haltAuf)
check('Die Antwort auf „Berechnen" ist unterwegs (der Knopf sagt „Wird gerechnet …"), da ändert jemand die Kinderfreibeträge: Die Antwort kommt an — und NICHT auf den Bildschirm',
  aufgehalten === 1 && waehrend?.berechnen.text === 'Wird gerechnet …' && waehrend.ergebnis === false
    && m?.ergebnis === false && m.speichern === false && m.kinder === '1' && m.berechnen.text === 'Berechnen' && m.berechnen.gesperrt === false,
  JSON.stringify({ aufgehalten, waehrend: waehrend?.berechnen, ergebnis: m?.ergebnis, knopf: m?.berechnen }))
status = await berechnen()
m = await maske()
check('GEGENPROBE: Ohne Änderung dazwischen kommt dieselbe Art Antwort auf den Bildschirm',
  status === 200 && m?.ergebnis === true && m.hinweise.some(h => h.text === 'Abweichend von den Lohn-Stammdaten: Steuerklasse 3 statt 1 · Kinderfreibeträge 1 statt 0.'),
  (m?.hinweise ?? []).map(h => h.text.slice(0, 90)).join(' ‖ '))

// ══ 4. Eine andere Person ════════════════════════════════════════════════════
console.log('\n=== 4. Wer die Person wechselt, fängt neu an ===')
await waehlen(OHNE)
m = await maske()
check('Zur Person ohne Lohn-Stammdaten gewechselt: Lohn, Steuerklasse und Freibeträge der Person davor stehen nicht mehr da, und ein Ergebnis auch nicht',
  m?.person === OHNE && m.monatsgehalt === '' && m.klasse === '1' && m.kinder === '0' && m.ergebnis === false && m.speichern === false,
  JSON.stringify({ gehalt: m?.monatsgehalt, klasse: m?.klasse, kinder: m?.kinder, ergebnis: m?.ergebnis }))
check('… und die Maske sagt, dass es keine Stammdaten gibt und als was deshalb gerechnet wird',
  m?.stamm.zustand === 'keine' && /keine Lohn-Stammdaten/.test(m.stamm.text) && /reguläre Beschäftigung/.test(m.stamm.text), m?.stamm.text)
await seite.locator('#hand-monthlyWage').fill('2500')
status = await berechnen()
m = await maske()
check('2.500 € eingegeben und gerechnet: reguläre Beschäftigung — und im Ergebnis steht, dass es keine Stammdaten gibt',
  status === 200 && m?.art === 'reguläre Beschäftigung' && m.brutto === '2.500,00 €' && m.hinweise.some(h => h.text.startsWith('Für diese Person gibt es keine Lohn-Stammdaten')),
  `HTTP ${status} · ${m?.art} · ${m?.brutto} · ${(m?.hinweise ?? []).map(h => h.text.slice(0, 50)).join(' ‖ ')}`)

// ══ 5. Die letzte Anfrage gewinnt ════════════════════════════════════════════
console.log('\n=== 5. Die letzte Anfrage gewinnt — auch beim Laden der Stammdaten ===')
let spaet = 0
const stammSpaet = async route => {
  spaet++
  const antwort = await route.fetch()
  await new Promise(r => setTimeout(r, 1800))
  await route.fulfill({ response: antwort }).catch(() => {})
}
await ctx.route(`**/api/employees/${FEST}/payroll-profile`, stammSpaet)
await waehlen(FEST, false)       // ihre Stammdaten sind unterwegs …
await seite.waitForTimeout(200)
const unterwegs = await maske()
await waehlen(MINI)              // … da wird der Minijob gewählt, und dessen Stammdaten sind sofort da
await seite.waitForTimeout(2600) // jetzt treffen die des Festgehalts ein
m = await maske()
await ctx.unroute(`**/api/employees/${FEST}/payroll-profile`, stammSpaet)
check('Erst das Festgehalt gewählt (seine Stammdaten brauchen), dann den Minijob: In der Maske stehen die des Minijobs — die späte Antwort schreibt nichts mehr hinein',
  spaet === 1 && unterwegs?.stamm.zustand === 'laedt' && unterwegs.berechnen.gesperrt === true
    && m?.person === MINI && m.monatsgehalt === '550' && m.klasse === '1' && m.kirche === false && m.stamm.vereinbart === 'Minijob mit 2 % Pauschsteuer',
  JSON.stringify({ spaet, unterwegs: unterwegs?.stamm.zustand, person: m?.person, gehalt: m?.monatsgehalt, klasse: m?.klasse, vereinbart: m?.stamm.vereinbart }))

// ══ 6. Abgelehnt ═════════════════════════════════════════════════════════════
console.log('\n=== 6. Was nur der Lohnlauf rechnen kann ===')
await waehlen(PFAND)
status = await berechnen()
m = await maske()
await bildDerMaske('2-abgelehnt')
check('Für die Person läuft eine Pfändung: „Berechnen" wird abgelehnt, die Maske sagt warum und welcher Weg es berücksichtigt — kein Ergebnis, kein „Speichern"',
  status === 409 && /es läuft eine Lohnpfändung/.test(m?.meldung ?? '') && /nur „Abrechnung vorbereiten"/.test(m?.meldung ?? '') && m.ergebnis === false && m.speichern === false,
  `HTTP ${status} · ${m?.meldung}`)
check('… und gespeichert ist nichts', (await eintrag(PFAND)) === null)

// ══ 7. Speichern ═════════════════════════════════════════════════════════════
console.log('\n=== 7. Speichern: Eine Antwort, die keine Zustimmung ist, bleibt stehen ===')
await waehlen(FEST)
m = await maske()
check('Das Festgehalt: vorbelegt mit Steuerklasse 3, einem Kinderfreibetrag, Kirchensteuer und Sachsen — die Ablehnung von eben steht nicht mehr da',
  m?.monatsgehalt === '3000' && m.klasse === '3' && m.kinder === '1' && m.kirche === true && m.land === 'Sachsen' && m.meldung === null
    && m.stamm.vereinbart === 'reguläre Beschäftigung',
  JSON.stringify({ gehalt: m?.monatsgehalt, klasse: m?.klasse, kinder: m?.kinder, kirche: m?.kirche, land: m?.land, meldung: m?.meldung }))
await seite.locator('#hand-monthlyWage').fill('3400')
status = await berechnen()
m = await maske()
check('3.400 € statt 3.000 € gerechnet: Die Abweichung steht im Ergebnis',
  status === 200 && m?.brutto === '3.400,00 €' && m.hinweise.some(h => h.text === 'Abweichend von den Lohn-Stammdaten: Monatsgehalt 3.400,00 € statt 3.000,00 €.'),
  (m?.hinweise ?? []).map(h => h.text.slice(0, 90)).join(' ‖ '))
const nettoFest = m?.netto

let gescheitert = 0
const scheitern = async route => {
  if (!istSpeichern(route.request())) return route.continue()
  gescheitert++
  await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Die Datenbank antwortet gerade nicht.' }) })
}
await ctx.route('**/api/payroll', scheitern)
await seite.locator('[data-lohn="hand-speichern"]').click()
await seite.waitForTimeout(900)
m = await maske()
await ctx.unroute('**/api/payroll', scheitern)
check('Der Server antwortet beim Speichern mit einem Fehler: Die Maske bleibt offen und sagt es — vorher schloss sie sich, und die Abrechnung war einfach nicht da',
  gescheitert === 1 && m?.offen === true && m.meldung === 'Die Datenbank antwortet gerade nicht.' && m.monatsgehalt === '3400' && (await eintrag(FEST)) === null,
  JSON.stringify({ gescheitert, offen: m?.offen, meldung: m?.meldung }))
status = await berechnen()
// Die Antwort auf das Speichern wird aufgehalten: Was tut die Maske in der Zwischenzeit — und was ein zweiter Klick?
let gesendet = 0
const speichernSpaet = async route => {
  if (!istSpeichern(route.request())) return route.continue()
  gesendet++
  const antwort = await route.fetch()
  await new Promise(r => setTimeout(r, 1600))
  await route.fulfill({ response: antwort }).catch(() => {})
}
await ctx.route('**/api/payroll', speichernSpaet)
const gespeichertAntwort = seite.waitForResponse(r => istSpeichern(r.request()), { timeout: 30000 }).catch(() => null)
await seite.locator('[data-lohn="hand-speichern"]').click()
await seite.waitForTimeout(350)
const beimSpeichern = await seite.evaluate(() => {
  const knopf = document.querySelector('[data-lohn="hand-speichern"]')
  const text = (knopf?.innerText ?? '').trim()
  knopf?.click()                      // ein zweiter Klick, während gespeichert wird
  return {
    text,
    feldRuht: document.querySelector('#hand-monthlyWage')?.matches(':disabled') ?? null,
    personRuht: document.querySelector('[data-lohn="hand-person"]')?.matches(':disabled') ?? null,
    nochOffen: !!document.querySelector('[data-lohn="hand-maske"]'),
  }
}).catch(() => null)
const gespeichert = await gespeichertAntwort
await seite.waitForSelector('[data-lohn="hand-maske"]', { state: 'detached', timeout: 12000 }).catch(() => {})
await ctx.unroute('**/api/payroll', speichernSpaet)
check('Solange gespeichert wird, ruht die Maske: Der Knopf sagt „Wird gespeichert …", Felder und Personenwahl sind gesperrt — und ein zweiter Klick schickt nichts noch einmal',
  beimSpeichern?.text === 'Wird gespeichert …' && beimSpeichern.feldRuht === true && beimSpeichern.personRuht === true && beimSpeichern.nochOffen === true && gesendet === 1,
  JSON.stringify({ ...beimSpeichern, gesendet }))
await ruhe(600)
m = await maske()
seitenstand = await zeilen()
let e = await eintrag(FEST)
const zeileFest = seitenstand?.zeilen.find(z => z.name === NAME[FEST])
check('Noch einmal gerechnet und gespeichert: Die Maske ist zu, und in der Liste steht die Abrechnung — mit der Marke „von Hand" und mit ihren Hinweisen',
  gespeichert?.status() === 200 && m?.offen === false && !!zeileFest && zeileFest.vonHand === 'von Hand' && /Hinweise?$/.test(zeileFest.marke ?? '')
    && zeileFest.text.includes('3.400,00 €') && zeileFest.text.includes(nettoFest ?? 'fehlt') && e?.vonHand === true && Math.round(e.brutto * 100) === 340000,
  `HTTP ${gespeichert?.status()} · ${JSON.stringify(zeileFest)} · Netto der Vorschau ${nettoFest}`)
// In diesem Monat hat noch niemand „Abrechnung vorbereiten" gedrückt — der Kasten über der Liste darf das nicht behaupten.
check('Über der Liste steht „Zu den Abrechnungen dieses Monats: 2 Hinweise" — nicht „aus der letzten Vorbereitung": Die gab es in diesem Monat nicht',
  seitenstand?.kopf === 'Zu den Abrechnungen dieses Monats: 2 Hinweise', seitenstand?.kopf)
await seite.locator('[data-lohn="abrechnung"]', { hasText: NAME[FEST] }).locator('[data-lohn="hinweise-marke"]').click().catch(() => {})
await seite.waitForTimeout(300)
seitenstand = await zeilen()
await bild('3-gespeichert')
const hinweiseFest = seitenstand?.hinweiszeilen[0] ?? []
check('Aufgeklappt steht ZUERST „Von Hand gerechnet." — und darunter die Abweichung von den Stammdaten',
  hinweiseFest[0]?.startsWith('Von Hand gerechnet. Entgelt und Stunden stammen aus der Eingabe')
    && hinweiseFest.includes('Abweichend von den Lohn-Stammdaten: Monatsgehalt 3.400,00 € statt 3.000,00 €.'),
  hinweiseFest.map(t => t.slice(0, 70)).join(' ‖ '))

// ══ 8. Der Lohnlauf danach ═══════════════════════════════════════════════════
console.log('\n=== 8. Der Lohnlauf rechnet neu — und die Zeile sagt es ===')
const laufAntwort = seite.waitForResponse(r => r.url().includes('/api/payroll/vorbereiten'), { timeout: 90000 }).catch(() => null)
await seite.locator('[data-lohn="vorbereiten"]').click()
const lauf = await laufAntwort
await ruhe(900)
seitenstand = await zeilen()
e = await eintrag(FEST)
const nachLauf = seitenstand?.zeilen.find(z => z.name === NAME[FEST])
const sagt = (seitenstand?.hinweiszeilen ?? []).flat().find(t => t.startsWith('Diese Abrechnung war von Hand gerechnet'))
check('„Abrechnung vorbereiten": Das Festgehalt steht wieder mit 3.000,00 € da, ohne die Marke „von Hand" — und an der Zeile steht, dass dort eine von Hand gerechnete stand, mit ihren Zahlen',
  lauf?.status() === 200 && !!nachLauf && nachLauf.vonHand === null && nachLauf.text.includes('3.000,00 €') && e?.vonHand === false
    && sagt === `Diese Abrechnung war von Hand gerechnet (Brutto 3.400,00 €, Netto ${nettoFest}). Der Lohnlauf hat sie neu gerechnet — aus den Lohn-Stammdaten und der Zeiterfassung.`,
  `HTTP ${lauf?.status()} · ${JSON.stringify(nachLauf)} · ${sagt}`)
check('Der Lauf hat auch den Minijob und die Person mit der Pfändung gerechnet; die ohne Stammdaten steht unter „nicht abgerechnet"',
  ['Minijob (Prüfung)', 'Mit Pfändung (Prüfung)'].every(n => seitenstand?.zeilen.some(z => z.name === n && z.vonHand === null))
    && (seitenstand?.ohneAbrechnung ?? []).some(t => t.includes(NAME[OHNE])),
  JSON.stringify({ zeilen: seitenstand?.zeilen.map(z => z.name), ohne: seitenstand?.ohneAbrechnung }))
await oeffnen()
await waehlen(MINI)
status = await berechnen()
m = await maske()
check('Für den Minijob steht jetzt ein Entwurf des Laufs da: Die Maske sagt vor dem Speichern, dass sie ihn ersetzen würde — mit seinen Zahlen und seiner Herkunft',
  status === 200 && m?.ersetzt === 'Für diese Person steht in diesem Monat schon ein Entwurf (Brutto 550,00 €, Netto 530,20 €, aus dem Lohnlauf). Speichern ersetzt ihn.',
  `HTTP ${status} · ${m?.ersetzt}`)

// ══ 9. Ihr Monat ═════════════════════════════════════════════════════════════
console.log('\n=== 9. Die Maske gehört zu ihrem Monat ===')
// Die Maske liegt über der Seite, fängt aber die Tastatur nicht ein. Der Knopf dahinter wird hier so betätigt, wie
// es jemand mit der Tabulatortaste könnte: ohne Zeiger.
await seite.evaluate(() => document.querySelector('button[aria-label="Nächster Monat"]')?.click())
await seite.waitForTimeout(900)
m = await maske()
check('Hinter der offenen Maske wechselt der Monat: Sie fängt neu an — Januar 2027 in der Überschrift, keine Person, kein Ergebnis. Was für den Dezember gerechnet war, lässt sich nicht für den Januar speichern',
  m?.offen === true && m.titel === 'Einzelne Abrechnung von Hand · Januar 2027' && m.person === '' && m.ergebnis === false && m.speichern === false && m.stamm.zustand === null,
  JSON.stringify({ titel: m?.titel, person: m?.person, ergebnis: m?.ergebnis }))
// Geschlossen wird hier von UNTEN: Die Kopfzeile mit ihrem Knopf ist beim Rollen aus dem Bild gelaufen.
const unten = await seite.evaluate(() => {
  const knopf = document.querySelector('[data-lohn="hand-abbrechen"]')
  knopf?.scrollIntoView({ block: 'nearest' })
  const kopf = knopf?.closest('[role="dialog"]')?.querySelector('button[aria-label="Schließen"]')?.getBoundingClientRect()
  return { text: (knopf?.innerText ?? '').trim(), kopfImBild: !!kopf && kopf.bottom > 0 && kopf.top < window.innerHeight }
})
await seite.locator('[data-lohn="hand-abbrechen"]').click().catch(() => {})
await seite.waitForSelector('[data-lohn="hand-maske"]', { state: 'detached', timeout: 8000 }).catch(() => {})
m = await maske()
check('Am Ende der Maske steht ein Knopf zum Verlassen — „Abbrechen" —, und er schließt sie; ein Klick neben die Maske tut es nicht (er nähme mit, was eingegeben ist)',
  unten.text === 'Abbrechen' && m?.offen === false, JSON.stringify({ unten, offen: m?.offen }))
await oeffnen()
await seite.mouse.click(8, 450)       // links neben der Maske, auf den abgedunkelten Grund
await seite.waitForTimeout(400)
m = await maske()
check('GEGENPROBE: Nach einem Klick auf den abgedunkelten Grund steht die Maske noch da', m?.offen === true, JSON.stringify({ offen: m?.offen }))
await schliessen()
m = await maske()
check('… und der Knopf in der Kopfzeile schließt sie auch', m?.offen === false, JSON.stringify({ offen: m?.offen }))
await zumMonat(JAHR, MONAT)

// ══ 10. Schmal und lesbar ════════════════════════════════════════════════════
console.log('\n=== 10. Auf dem schmalen Bildschirm, und lesbar ===')
await seite.setViewportSize({ width: 390, height: 844 })
await ruhe(500)
await oeffnen()
await waehlen(FEST)
await seite.locator('#hand-monthlyWage').fill('3400')
await berechnen()
m = await maske()
const breite = await ueberbreit()
await bildDerMaske('4-schmal')
check('390 Pixel breit, mit Ergebnis und Hinweisen: Weder die Seite noch die Maske läuft in der Breite über',
  m?.ergebnis === true && breite <= 0 && m.zuBreit <= 0, `Seite ${breite} px · Maske ${m?.zuBreit} px`)
/*
 * Was am Bildschirmfoto zu sehen war und keine Messung meldete: Im Ergebnis brachen die Beträge mitten in der Zahl
 * um („− 94,50" in der einen Zeile, „€" in der nächsten), und „Kirchensteuerpflichtig" stieß an den Rand der Maske.
 * „Läuft nicht über" hieß nur, dass nichts hinausragt — nicht, dass es lesbar dasteht. Gemessen wird deshalb, ob ein
 * Betrag in EINER Zeile steht und ob jede Beschriftung Abstand zum Rand hält.
 */
const satz = await seite.evaluate(() => {
  const t = el => (el?.innerText ?? '').replace(/\s+/g, ' ').trim()
  const dialog = document.querySelector('[role="dialog"]')
  const rand = dialog.getBoundingClientRect()
  // Die Zeilen des TEXTES, nicht die Fläche des Elements: Ein Betrag in einer Flex-Zeile ist ein Kasten mit EINER
  // Fläche, auch wenn sein Text darin umbricht (die erste Fassung dieser Messung fragte das Element und sah nichts).
  const zeilen = el => {
    const bereich = document.createRange()
    bereich.selectNodeContents(el)
    return new Set(Array.from(bereich.getClientRects()).map(r => Math.round(r.top))).size
  }
  const umbrochen = Array.from(dialog.querySelectorAll('[data-lohn="hand-ergebnis"] span'))
    .filter(el => /€$/.test(t(el)) && el.children.length === 0 && zeilen(el) > 1).map(t)
  const amRand = Array.from(dialog.querySelectorAll('label, p, span, button, h2'))
    .filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && t(el) && (r.right > rand.right - 12 || r.left < rand.left + 12) })
    .map(el => `${t(el).slice(0, 30)} (${Math.round(rand.right - el.getBoundingClientRect().right)} px)`)
  return { betraege: Array.from(dialog.querySelectorAll('[data-lohn="hand-ergebnis"] span')).filter(el => /€$/.test(t(el)) && el.children.length === 0).length, umbrochen, amRand }
}).catch(() => null)
check('… kein Betrag im Ergebnis bricht um (jeder steht in einer Zeile), und jede Beschriftung hält Abstand zum Rand der Maske',
  !!satz && satz.betraege >= 8 && satz.umbrochen.length === 0 && satz.amRand.length === 0,
  `${satz?.betraege} Beträge · umbrochen: ${satz?.umbrochen.join(' | ') || '—'} · am Rand: ${satz?.amRand.join(' | ') || '—'}`)
const schlecht = await unlesbar('[role="dialog"]')
check('Jede Schrift in der Maske hebt sich vom Grund ab (Text mindestens 4,5 : 1, Knöpfe 3 : 1)', schlecht.length === 0, schlecht.slice(0, 8).join(' · '))
await schliessen()
await seite.setViewportSize({ width: 1280, height: 900 })
check('Kein Fehler im Browser während der ganzen Prüfung', ausnahmen.length === 0, ausnahmen.join(' | '))

// ══ Schluss ══════════════════════════════════════════════════════════════════
console.log('\n=== Schluss ===')
await browser.close().catch(() => undefined)
await wegraeumen()
const reste = await resteDesBetriebs()
check('Endzustand: Vom Betrieb dieser Prüfung ist nichts übrig', reste.length === 0 && await prisma.customer.count({ where: { id: KUNDE } }) === 0, reste.join(' · '))
await prisma.$disconnect()
console.log(`\n${ok}/${ok + fehl} Checks bestanden`)
process.exit(fehl ? 1 : 0)
