// Nachweis (Browser) §359: Eine offene Gruppenliste erfährt von selbst, dass
// sich etwas geändert hat.
//
//     node pruefungen/browser/kita-listenstand.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `aw-kita-listenstand` NICHT ZEIGEN KANN
// Der Server ist dort bewiesen (derselbe Stand in Liste und Abfrage, kein
// Protokoll, dieselbe Tür, keine Verlängerung am Gerät). Hier geht es um das,
// was die SEITE daraus macht — an den drei Orten, an denen die Liste steht:
//
//   • Am Telefon der Fachkraft: Alle halbe Minute geht eine Abfrage nach dem
//     Stand hinaus, nicht nach der Liste — und nichts davon steht im
//     Zugriffsprotokoll. Bucht jemand anderes, steht es eine halbe Minute
//     später da, ohne dass jemand tippt; DIESER Abruf steht im Protokoll.
//   • Ein offenes Kinderblatt bleibt dabei stehen, mit dem, was getippt war.
//   • Hat sich die Liste von selbst geändert, nehmen ihre Knöpfe einen
//     Augenblick lang keinen Tipp an — sonst träfe ein Finger, der schon
//     unterwegs war, einen Knopf, der eben noch ein anderer war. Mitgeschrieben
//     an drei Orten: an den Zeilen, am Knopf zum Durchzählen, im offenen Blatt.
//     Schließt sich die Liste von selbst, ruht ebenso der Knopf zum
//     Notausgang: Er steht dann dort, wo eben das erste Kind stand.
//   • Im Hintergrund wird nicht gefragt. Wacht das Telefon auf, während der
//     Takt anläuft, wird die Liste EIN Mal geholt, nicht zweimal. Eine
//     Störung der Abfrage (500, 404, kein Netz) wirft die Liste nicht hinaus.
//   • Zwei Antworten in verkehrter Reihenfolge: Kommt die ältere zuletzt,
//     überschreibt sie die jüngere nicht.
//   • Ausgestempelt: Die Liste schließt sich von selbst — und fragt dann
//     nicht weiter.
//   • Durch den Notausgang geöffnet, fragt sie MIT ihm. Sonst bekäme jede
//     Abfrage 403, die Liste lüde alle halbe Minute neu — und jedes Mal
//     stünde eine Zeile „Notausgang" mehr im Zugriffsprotokoll.
//   • Am Rechner der Leitung zählt die Übersicht über der Liste mit — bei
//     einer Änderung, nicht bei jeder Abfrage. Zugeklappt fragt die Liste
//     nicht weiter.
//   • Am Gruppen-Tablet geht die Abfrage STILL hinaus und verlängert nichts:
//     Nach fünf Minuten ohne Berührung sperrt das Tablet, obwohl die Liste die
//     ganze Zeit gefragt hat.
//
// WIE
// Die Uhr der Seite wird gestellt (`clock.fastForward`): Niemand wartet in
// einer Prüfung eine halbe Minute. Die Zeit läuft daneben echt weiter — die
// Checks zählen deshalb, was in einer Spanne geschah, und nie, dass „nach 29
// Sekunden noch nichts" war.
//
// Der ENTWICKLUNGSSERVER baut jede Seite zur Probe zweimal auf: Beim Öffnen
// geht die Liste dort zweimal hinaus. Gezählt wird deshalb immer der
// Unterschied zu vorher, nie eine Summe seit dem Laden.
//
// DIE TAGESZEIT
// Ein Kind ohne vereinbarte Zeiten gilt ab der Uhrzeit des Hauses als „nicht
// erschienen" (von Haus aus 09:30) — und damit ändert sich der Stand von
// selbst. Um 09:29 gestartet, zählte diese Prüfung einen Abruf mehr, als sie
// ausgelöst hat. Im Haus dieser Prüfung ist die Regel deshalb AUS. Dass der
// Stand sich ändert, wenn ein Kind fällig wird, prüft `aw-kita-listenstand`.
//
// Bilder: mit KITA_BILDER=<Ordner>.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'
import { BASIS, pruefer, login, hole, sende, tageslaufAbwarten } from '../helfer.mjs'

const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()
const { check, bilanz } = pruefer()

const A = 'demo-kunde-kita2'
const H1 = 'ls-browser-haus'
const G1 = 'ls-browser-gruppe'
const F1 = 'ls-browser-kraft1'
const SCHICHT = 'ls-browser-schicht'
const MARKE = 'ls-browser'
const NACHNAME = 'Standbrowser'
const MAIL = { leitung: 'ls-browser-leitung@pruefung.test', f1: 'ls-browser-f1@pruefung.test' }
const PIN1 = '2580'
const KEKS = 'okun_geraet', KOPF = 'x-kita-geraet'
const LISTE = '/api/kita/gruppe', STAND = '/api/kita/gruppe/stand'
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
  await prisma.kitaPin.deleteMany({ where: { employeeId: F1 } })
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kindHeimweg', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { OR: [{ unitId: G1 }, { userId: { in: konten } }] } })
  for (const modell of ['kitaGruppenbestaetigung', 'kitaTagesbelegung', 'kitaBesetzungstag', 'kitaStandort']) {
    await prisma[modell].deleteMany({ where: { locationId: H1 } })
  }
  await prisma.timeLog.deleteMany({ where: { employeeId: F1 } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: F1 } })
  await prisma.shift.deleteMany({ where: { id: SCHICHT } })
  await prisma.planningUnit.deleteMany({ where: { id: G1 } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: F1 } })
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
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Stand', address: 'Prüfweg 24', city: 'Berlin', state: 'BE', adminId: MARKE } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Standgruppe Igel', type: 'gruppe', sortOrder: 1 } })
// In diesem Haus wird niemand fällig (siehe oben, „Die Tageszeit").
await prisma.kitaStandort.create({ data: { locationId: H1, customerId: A, nichtErschienenAn: false } })
await prisma.shift.create({ data: { id: SCHICHT, locationId: H1, name: 'Standbrowser', type: 'frueh', startTime: '07:00', endTime: '15:00', color: '#0f766e', bgColor: '#ccfbf1', minStaff: 0 } })
await prisma.employee.create({
  data: { id: F1, name: 'Greta Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
})
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Stand Leitung', 'admin', { locationId: H1 })
const uF1 = await konto(MAIL.f1, 'Greta Fachkraft', 'employee', { employeeId: F1, locationId: H1 })

const okun = await login('okun@okun.de')
const leitung = await login(MAIL.leitung)
const f1 = await login(MAIL.f1)
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })

let r, a
console.log('=== 0. Ausgangslage ===')
const uebersicht = await hole(leitung, '/api/kita/uebersicht')
const heute = uebersicht.body.tag, jetzt = uebersicht.body.jetzt
check('Die Edition ist an, der Server nennt den Tag und die Uhrzeit des Betriebs',
  /^\d{4}-\d{2}-\d{2}$/.test(heute ?? '') && /^\d{2}:\d{2}$/.test(jetzt ?? ''), `${heute} ${jetzt}`)
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung', await tageslaufAbwarten(prisma, A, heute))

const AB = tagPlus(heute, -400)
const kind = async vorname => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname: NACHNAME, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId: G1, von: AB } })
  return k.id
}
const anni = await kind('Anni'), bodo = await kind('Bodo'), cleo = await kind('Cleo'), dora = await kind('Dora'), emil = await kind('Emil')
await prisma.scheduleEntry.create({ data: { employeeId: F1, shiftId: SCHICHT, date: heute, locationId: H1, gruppe: G1, ...dienstUmJetzt(jetzt) } })
await prisma.timeLog.create({ data: { employeeId: F1, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })

/** Jemand ANDERES bucht — die Leitung, an einem anderen Rechner. */
const andereBucht = (kindId, aktion = 'kommen') => sende(leitung, '/api/kita/aufenthalt', 'POST', { kindId, aktion })
const protokoll = (userId, art) => prisma.kitaZugriff.count({ where: { userId, art } })
/** Bis zu fünf Sekunden warten, dass etwas gilt. */
async function bisGilt(frage) {
  for (let n = 0; n < 50; n++) {
    if (await frage()) return true
    await warte(100)
  }
  return false
}

// ══ Die Fenster ════════════════════════════════════════════════════════════
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const SCHARF = BILDER ? 2 : 1
const RECHNER = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: SCHARF, locale: 'de-DE', serviceWorkers: 'block' }
const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: SCHARF, isMobile: true, hasTouch: true, locale: 'de-DE', serviceWorkers: 'block' }
const TABLET = { viewport: { width: 820, height: 1180 }, deviceScaleFactor: SCHARF, hasTouch: true, locale: 'de-DE', serviceWorkers: 'block' }

const seitenfehler = []
/** Ein Fenster mit gestellter Uhr — angemeldet mit den Keksen einer Sitzung oder, am Tablet, mit dem Keks des Geräts. */
async function fenster(name, art, keks) {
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
  await seite.clock.install()
  const f = { name, ctx, seite, anfragen: [] }
  const eigen = url => { const p = new URL(url).pathname; return p.startsWith('/api/kita/') || p === '/api/geraet' || p.startsWith('/api/geraet/') }
  const laufend = new Set()
  seite.on('request', q => {
    if (!eigen(q.url())) return
    laufend.add(q)
    const u = new URL(q.url())
    f.anfragen.push({ pfad: u.pathname, frage: u.search, methode: q.method(), kopf: q.headers()[KOPF] ?? null })
  })
  seite.on('requestfinished', q => laufend.delete(q))
  seite.on('requestfailed', q => laufend.delete(q))
  seite.on('framenavigated', fr => { if (fr === seite.mainFrame()) laufend.clear() })
  seite.on('pageerror', e => seitenfehler.push(`${name}: ${String(e).slice(0, 200)}`))

  /** Warten, bis keine Anfrage mehr läuft — und zwar eine Weile lang (`dauer` Blicke im Abstand von 100 ms). */
  f.ruhe = async (dauer = 4) => {
    let still = 0
    for (let n = 0; n < 150 && still < dauer; n++) {
      still = laufend.size === 0 ? still + 1 : 0
      if (still < dauer) await warte(100)
    }
    if (still < dauer) throw new Error(`${name}: Es kehrt keine Ruhe ein: ${[...laufend].map(q => `${q.method()} ${new URL(q.url()).pathname}`).join(', ')}`)
  }
  f.da = (auswahl, ms = 15000) => seite.waitForSelector(auswahl, { timeout: ms }).then(() => true, () => false)
  f.text = async auswahl => (await seite.locator(auswahl).count()) ? (await seite.locator(auswahl).first().innerText()).replace(/\s+/g, ' ').trim() : ''
  f.anzahl = auswahl => seite.locator(auswahl).count()
  f.zahl = pfad => f.anfragen.filter(q => q.pfad === pfad && q.methode === 'GET').length
  f.lesbar = () => seite.evaluate(() => document.body.innerText)
  /** Auf die Antwort einer bestimmten Anfrage warten, während `tun` sie auslöst. Vorher muss Ruhe sein — sonst gehörte die Antwort zu etwas von vorher. */
  f.antwortAuf = async (pfad, tun, ms = 15000) => {
    await f.ruhe(1)
    const kommt = seite.waitForResponse(x => new URL(x.url()).pathname === pfad, { timeout: ms })
      .then(async x => ({ status: x.status(), body: await x.json().catch(() => ({})), frage: new URL(x.url()).search, kopf: x.request().headers()[KOPF] ?? null }), () => null)
    await tun()
    return kommt
  }
  /** Die Uhr der Seite eine halbe Minute weiterstellen — und abwarten, was sie daraufhin fragt. */
  f.halbeMinute = async () => {
    await f.ruhe(1)
    await seite.clock.fastForward(HALBE_MINUTE)
    await warte(250)
    await f.ruhe()
  }
  /** Eine Seite laden; bis zu drei Anläufe, solange das Gerüst der Seite gar nicht angelaufen ist (frischer Entwicklungsserver). */
  f.oeffne = async pfad => {
    for (let anlauf = 1; anlauf <= 3; anlauf++) {
      await seite.goto(`${BASIS}${pfad}`, { waitUntil: 'domcontentloaded' })
      const laeuft = await seite.waitForFunction(() => typeof window.next !== 'undefined', null, { timeout: 15000 }).then(() => true, () => false)
      if (laeuft) return
      console.log(`  (Anlauf ${anlauf}, ${name}: Das Gerüst der Seite ist nicht angelaufen — die Seite wird noch einmal geladen.)`)
    }
  }
  f.bild = async (datei, auswahl) => {
    if (!BILDER) return
    if (auswahl) await seite.locator(auswahl).first().screenshot({ path: `${BILDER}/${datei}.png` }).catch(() => {})
    else await seite.screenshot({ path: `${BILDER}/${datei}.png` }).catch(() => {})
  }
  /** Die Seite geht in den Hintergrund oder kommt zurück — das Ereignis, das ein Browser dabei auslöst. */
  f.sichtbarkeit = zustand => seite.evaluate(z => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => z })
    document.dispatchEvent(new Event('visibilitychange'))
  }, zustand)
  /**
   * Schreibt mit, wann die Knöpfe gesperrt und wieder frei wurden und wie viele Kinder dabei als da standen — in
   * der Zeit der Seite, bei jeder Änderung des Bildes. Mitgeschrieben statt nachgesehen: Eine Pause von sieben
   * Zehntelsekunden wäre vorbei, bis die Prüfung hinschaut. Drei Orte, an denen gebucht wird: die Knöpfe „Kommt"
   * der Zeilen (`zu`), der Knopf zum Durchzählen (`zaehlen`) und, wenn ein Blatt offen ist, sein Knopf zum Kommen
   * (`blatt`). Dazu die geschlossene Liste (`karte`) und ihr Knopf zum Notausgang (`not`).
   */
  f.knoepfeBeobachten = () => seite.evaluate(() => {
    const gesperrt = k => !!k && k.disabled
    const lage = () => ({
      zu: [...document.querySelectorAll('[data-kita="kommt"]')].some(k => k.disabled),
      zaehlen: gesperrt(document.querySelector('[data-kita="bestaetigen"]')),
      blatt: gesperrt([...document.querySelectorAll('[data-kita="kindblatt"] button')].find(k => k.textContent.includes('ist gekommen'))),
      karte: !!document.querySelector('[data-kita="zu"]'),
      not: gesperrt(document.querySelector('[data-kita="notausgang"]')),
      da: document.querySelectorAll('[data-kind][data-stand="da"]').length,
    })
    window.__spur = [{ um: Date.now(), ...lage() }]
    window.__beobachter?.disconnect()
    window.__beobachter = new MutationObserver(() => {
      const jetzt = lage(), letzte = window.__spur[window.__spur.length - 1]
      if (Object.keys(jetzt).some(feld => jetzt[feld] !== letzte[feld])) window.__spur.push({ um: Date.now(), ...jetzt })
    })
    window.__beobachter.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled', 'data-stand'] })
  })
  f.knopfspur = () => seite.evaluate(() => window.__spur ?? [])
  /** Was zwischen zwei Blicken hinausging. */
  f.merke = () => ({ stand: f.zahl(STAND), liste: f.zahl(LISTE) })
  f.seit = vorher => ({ stand: f.zahl(STAND) - vorher.stand, liste: f.zahl(LISTE) - vorher.liste })
  return f
}
const zeileVon = kindId => `[data-kind="${kindId}"]`
const KINDER = [anni, bodo, cleo, dora, emil]
/** Die Lage in der Tabelle, von der ein Abschnitt ausgeht: Niemand ist da — oder genau diese —, und die Fachkraft ist eingestempelt. */
async function lage(daSind = []) {
  await prisma.kindAufenthalt.deleteMany({ where: { kindId: { in: KINDER } } })
  await prisma.timeLog.deleteMany({ where: { employeeId: F1 } })
  await prisma.timeLog.create({ data: { employeeId: F1, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })
  for (const kindId of daSind) {
    const b = await sende(leitung, '/api/kita/aufenthalt', 'POST', { kindId, aktion: 'kommen' })
    if (![200, 201].includes(b.status)) throw new Error(`Die Ausgangslage ließ sich nicht herstellen: ${zeig(b)}`)
  }
}
/** … und das Telefon zeigt sie: frisch geladen, in Ruhe. */
async function telefonFrisch(daSind = []) {
  await lage(daSind)
  await T.oeffne('/employee/gruppe')
  const steht = await T.da('[data-kita="liste"]')
  await T.ruhe()
  return steht && await T.anzahl('[data-kind]') === 5 && await T.anzahl('[data-kind][data-stand="da"]') === daSind.length
}
const standVon = (f, kindId) => f.seite.locator(zeileVon(kindId)).first().getAttribute('data-stand').catch(() => null)
const wirdZu = (f, kindId, stand, ms = 8000) => f.da(`${zeileVon(kindId)}[data-stand="${stand}"]`, ms)

// ══ 1. Das Telefon der Fachkraft ════════════════════════════════════════════
console.log('\n=== 1. Am Telefon: gefragt wird nach dem Stand, nicht nach der Liste ===')
const T = await fenster('Telefon', TELEFON, f1)
check('(Ausgangslage) Die Liste der Gruppe steht da, alle fünf Kinder werden noch erwartet',
  await telefonFrisch() && await T.anzahl('[data-kind][data-stand="erwartet"]') === 5, `${await T.anzahl('[data-kind]')} Zeilen`)
check('(Ausgangslage) Mit dem Öffnen ging keine Abfrage nach dem Stand hinaus', T.zahl(STAND) === 0, `${T.zahl(STAND)}`)
{
  let vorher = T.merke()
  const listeVorher = await protokoll(uF1.id, 'liste')
  a = await T.antwortAuf(STAND, () => T.seite.clock.fastForward(HALBE_MINUTE))
  check('Eine halbe Minute später fragt die offene Liste nach dem Stand (200) — und bekommt ein Siegel, sonst nichts',
    a?.status === 200 && /^[0-9a-f]{32}$/.test(a.body.stand ?? '') && Object.keys(a.body).join() === 'stand', zeig(a))
  await T.ruhe()
  check('Gefragt wurde genau ein Mal', T.seit(vorher).stand === 1, JSON.stringify(T.seit(vorher)))
  check('Die Liste selbst wurde dafür nicht geholt', T.seit(vorher).liste === 0, JSON.stringify(T.seit(vorher)))

  vorher = T.merke()
  for (let n = 0; n < 3; n++) await T.halbeMinute()
  check('Dreimal eine halbe Minute weiter: drei Abfragen, kein Abruf der Liste', T.seit(vorher).stand === 3 && T.seit(vorher).liste === 0, JSON.stringify(T.seit(vorher)))
  check('Im Zugriffsprotokoll steht zu den vier Abfragen nichts', await protokoll(uF1.id, 'liste') === listeVorher, `${await protokoll(uF1.id, 'liste')} statt ${listeVorher}`)
}

console.log('\n=== 2. Jemand anderes bucht — und es steht von selbst da ===')
{
  check('(Ausgangslage) Das Telefon zeigt die Liste, niemand ist da', await telefonFrisch())
  const vorher = T.merke()
  const listeVorher = await protokoll(uF1.id, 'liste')
  r = await andereBucht(anni)
  check('(Ausgangslage) Die Leitung trägt Anni an ihrem Rechner als gekommen ein', [200, 201].includes(r.status), zeig(r))
  check('Bis zur nächsten Abfrage zeigt das Telefon noch den alten Stand: Anni wird erwartet', await standVon(T, anni) === 'erwartet')
  await T.knoepfeBeobachten()
  await T.seite.clock.fastForward(HALBE_MINUTE)
  check('Eine halbe Minute später steht Anni als da — ohne dass jemand getippt hat', await wirdZu(T, anni, 'da'), `${await standVon(T, anni)}`)
  // Die Liste hat sich unter dem Finger geändert: Ihre Knöpfe nehmen einen Augenblick lang keinen Tipp an.
  const wiederFrei = await bisGilt(async () => { const s = await T.knopfspur(); return s.some(e => e.zu) && !s[s.length - 1].zu })
  const spur = await T.knopfspur()
  const wechsel = spur.findIndex(e => e.da === 1), frei = spur.find((e, i) => i > wechsel && !e.zu)
  check('Die neue Liste steht keinen Augenblick mit freien Knöpfen da — und vorher, solange sie geholt wurde, waren sie frei',
    wechsel > 0 && spur[wechsel].zu === true && spur.slice(0, wechsel).every(e => !e.zu), JSON.stringify(spur))
  check('Die Knöpfe ruhen gut eine halbe Sekunde (die Regel sagt: 0,7) — dann sind sie wieder frei',
    wiederFrei && !!frei && frei.um - spur[wechsel].um >= 600 && frei.um - spur[wechsel].um < 3000, frei ? `${frei.um - spur[wechsel].um} ms` : JSON.stringify(spur))
  // Auf dem Knopf zum Durchzählen steht die Zahl der Kinder, die da sind — sie ist eben eine andere geworden.
  check('Der Knopf zum Durchzählen ruht mit der neuen Liste — und ist danach wieder frei',
    wechsel > 0 && spur[wechsel].zaehlen === true && spur.slice(0, wechsel).every(e => !e.zaehlen) && spur[spur.length - 1].zaehlen === false, JSON.stringify(spur))
  await T.ruhe()
  check('… und oben zählt die Liste: 1 da', await T.text('[data-kita="zahl-da"]') === '1', await T.text('[data-kita="zahl-da"]'))
  check('Dafür ging EINE Abfrage hinaus und EIN Abruf der Liste', T.seit(vorher).stand === 1 && T.seit(vorher).liste === 1, JSON.stringify(T.seit(vorher)))
  check('DIESER Abruf steht im Zugriffsprotokoll: eine Zeile „Liste" mehr', await protokoll(uF1.id, 'liste') === listeVorher + 1, `${await protokoll(uF1.id, 'liste')} statt ${listeVorher + 1}`)
  await T.bild('1-telefon-von-selbst')
}

console.log('\n=== 3. Ein offenes Kinderblatt bleibt stehen — mit dem, was getippt war ===')
{
  check('(Ausgangslage) Das Telefon zeigt die Liste, niemand ist da', await telefonFrisch())
  await T.seite.locator(`${zeileVon(bodo)} button`).first().click()
  await T.da('[data-kita="kindblatt"]')
  await T.seite.locator('[data-kita="abmelden"]').click()
  const grund = T.seite.getByPlaceholder('muss nicht ausgefüllt werden')
  await grund.fill('Zahnarzt um zehn')
  check('(Ausgangslage) Bodos Blatt ist offen, im Feld für den Grund steht etwas', await T.anzahl('[data-kita="kindblatt"]') === 1 && await grund.inputValue() === 'Zahnarzt um zehn')
  await T.ruhe()
  const vorher = T.merke()
  await T.knoepfeBeobachten()
  r = await andereBucht(cleo)
  await T.seite.clock.fastForward(HALBE_MINUTE)
  check('(Ausgangslage) Inzwischen ist Cleo gekommen, und die Liste dahinter hat von selbst neu geladen',
    [200, 201].includes(r.status) && await wirdZu(T, cleo, 'da') && T.seit(vorher).liste === 1, `${zeig(r)} · ${JSON.stringify(T.seit(vorher))}`)
  check('Das Blatt steht noch da, und der getippte Grund auch', await T.anzahl('[data-kita="kindblatt"]') === 1 && await grund.inputValue() === 'Zahnarzt um zehn', await grund.inputValue().catch(() => '—'))
  // Im Blatt steht der Knopf, auf dem der Finger am ehesten schon liegt. Wäre es Bodo gewesen, der eben kam, stünde
  // an seiner Stelle jetzt „geht".
  const blattFrei = await bisGilt(async () => { const s = await T.knopfspur(); return s.some(e => e.blatt) && !s[s.length - 1].blatt })
  const spur = await T.knopfspur(), wechsel = spur.findIndex(e => e.da === 1)
  check('Im offenen Blatt ruht der Knopf zum Kommen mit der neuen Liste — und ist danach wieder frei',
    wechsel > 0 && spur[wechsel].blatt === true && spur.slice(0, wechsel).every(e => !e.blatt) && blattFrei, JSON.stringify(spur))
  await T.bild('2-telefon-blatt-bleibt')
}

console.log('\n=== 4. Im Hintergrund wird nicht gefragt ===')
{
  check('(Ausgangslage) Das Telefon zeigt die Liste, niemand ist da', await telefonFrisch())
  let vorher = T.merke()
  await T.sichtbarkeit('hidden')
  await T.halbeMinute(); await T.halbeMinute()
  check('Zweimal eine halbe Minute im Hintergrund: keine Abfrage, kein Abruf', T.seit(vorher).stand === 0 && T.seit(vorher).liste === 0, JSON.stringify(T.seit(vorher)))
  r = await andereBucht(bodo)
  await T.sichtbarkeit('visible')
  check('Zurück im Vordergrund lädt die Liste wie bisher — Bodo, der inzwischen kam, steht als da',
    [200, 201].includes(r.status) && await wirdZu(T, bodo, 'da') && T.seit(vorher).liste === 1, `${zeig(r)} · ${JSON.stringify(T.seit(vorher))}`)
  await T.ruhe()
  vorher = T.merke()
  await T.halbeMinute()
  check('GEGENPROBE: Im Vordergrund geht das Fragen weiter', T.seit(vorher).stand === 1 && T.seit(vorher).liste === 0, JSON.stringify(T.seit(vorher)))
}

console.log('\n=== 4b. Aufwecken und Takt im selben Augenblick: Die Liste wird EIN Mal geholt ===')
{
  check('(Ausgangslage) Das Telefon zeigt die Liste, niemand ist da', await telefonFrisch())
  await T.sichtbarkeit('hidden')
  r = await andereBucht(cleo)
  // Der Abruf vom Aufwecken wird zurückgehalten: Er ist noch unterwegs, während der Takt anläuft — wie auf einem
  // Telefon, das aufwacht und auf einmal nachholt, was im Hintergrund liegen geblieben ist.
  let los
  const warten = new Promise(l => { los = l })
  const nurListe = u => u.pathname === LISTE
  await T.seite.route(nurListe, async route => { await warten; await route.continue() })
  let vorher = T.merke()
  await T.sichtbarkeit('visible')
  const unterwegs = await bisGilt(() => T.seit(vorher).liste === 1)
  check('(Ausgangslage) Cleo ist gekommen, das Telefon wacht auf, und sein Abruf der Liste ist noch unterwegs',
    [200, 201].includes(r.status) && unterwegs && await standVon(T, cleo) === 'erwartet', `${zeig(r)} · ${JSON.stringify(T.seit(vorher))}`)
  await T.seite.clock.fastForward(HALBE_MINUTE)
  await warte(600)
  // Ohne das ginge die Abfrage mit dem ALTEN Stand hinaus, fände einen Unterschied — und die Liste würde zweimal geholt.
  check('Der Takt, der im selben Augenblick anläuft, fragt nicht nach dem Stand', T.seit(vorher).stand === 0 && T.seit(vorher).liste === 1, JSON.stringify(T.seit(vorher)))
  los()
  const da = await wirdZu(T, cleo, 'da')
  await T.ruhe()
  await T.seite.unroute(nurListe)
  check('Die Antwort kommt: Cleo steht als da — und geholt wurde die Liste EIN Mal', da && T.seit(vorher).liste === 1 && T.seit(vorher).stand === 0, JSON.stringify(T.seit(vorher)))
  vorher = T.merke()
  await T.halbeMinute()
  check('GEGENPROBE: Danach fragt der Takt wieder', T.seit(vorher).stand === 1 && T.seit(vorher).liste === 0, JSON.stringify(T.seit(vorher)))
}

console.log('\n=== 5. Eine Störung der Abfrage wirft die Liste nicht hinaus ===')
{
  check('(Ausgangslage) Das Telefon zeigt die Liste, Anni ist da', await telefonFrisch([anni]))
  const nurStand = u => u.pathname === STAND
  for (const [was, antworte] of [
    ['Der Server antwortet mit 500', route => route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"nachgestellt"}' })],
    ['Der Server kennt die Abfrage nicht (404, wie eine ältere Fassung)', route => route.fulfill({ status: 404, contentType: 'text/html', body: '<html>404</html>' })],
    ['Das Netz ist weg', route => route.abort()],
  ]) {
    await T.ruhe()
    const vorher = T.merke()
    await T.seite.route(nurStand, antworte)
    await T.halbeMinute()
    await T.seite.unroute(nurStand)
    check(`${was}: Die Liste bleibt stehen, mit ihren Kindern — und geholt wird nichts`,
      T.seit(vorher).stand === 1 && T.seit(vorher).liste === 0 && await T.anzahl('[data-kita="liste"]') === 1 && await T.anzahl('[data-kind]') === 5, JSON.stringify(T.seit(vorher)))
  }
  const vorher = T.merke()
  await T.halbeMinute()
  check('GEGENPROBE: Danach geht die Abfrage wieder durch (derselbe Stand, kein Abruf)', T.seit(vorher).stand === 1 && T.seit(vorher).liste === 0, JSON.stringify(T.seit(vorher)))

  // … und scheitert ein Abruf der LISTE selbst (kein Netz beim Aufwecken), gilt er danach nicht für immer als unterwegs.
  const nurListe = u => u.pathname === LISTE
  await T.seite.route(nurListe, route => route.abort())
  let seitdem = T.merke()
  await T.sichtbarkeit('hidden')
  await T.sichtbarkeit('visible')
  const versucht = await bisGilt(() => T.seit(seitdem).liste === 1)
  await warte(400)
  await T.seite.unroute(nurListe)
  check('(Ausgangslage) Beim Aufwecken scheitert der Abruf der Liste — sie bleibt stehen, mit ihren Kindern',
    versucht && T.seit(seitdem).liste === 1 && await T.anzahl('[data-kind]') === 5, JSON.stringify(T.seit(seitdem)))
  seitdem = T.merke()
  await T.halbeMinute()
  check('Nach einem gescheiterten Abruf der Liste fragt sie weiter nach dem Stand', T.seit(seitdem).stand === 1 && T.seit(seitdem).liste === 0, JSON.stringify(T.seit(seitdem)))
}

console.log('\n=== 6. Zwei Antworten in verkehrter Reihenfolge ===')
{
  check('(Ausgangslage) Das Telefon zeigt die Liste, niemand ist da', await telefonFrisch())
  // Der NÄCHSTE Abruf der Liste wird geholt, aber zurückgehalten — bis nach der Buchung.
  let halten = true, gehalten = null
  const nurListe = u => u.pathname === LISTE
  await T.seite.route(nurListe, async route => {
    if (!halten) { await route.continue(); return }
    halten = false
    const antwort = await route.fetch()
    gehalten = { route, antwort, body: await antwort.json().catch(() => ({})) }
  })
  r = await andereBucht(emil)
  await T.seite.clock.fastForward(HALBE_MINUTE)
  check('(Ausgangslage) Emil ist gekommen, die Liste lädt von selbst neu — und diese Antwort hängt noch in der Leitung',
    [200, 201].includes(r.status) && await bisGilt(() => !!gehalten) && await standVon(T, emil) === 'erwartet', `${zeig(r)} · gehalten: ${!!gehalten}`)
  check('(Ausgangslage) In der zurückgehaltenen Antwort steht Dora noch als erwartet',
    gehalten?.body.kinder?.find(k => k.id === dora)?.stand === 'erwartet')
  // Währenddessen tippt die Fachkraft: Dora kommt.
  await T.seite.locator(`${zeileVon(dora)} [data-kita="kommt"]`).click()
  check('Die Fachkraft trägt Dora ein: Dora steht als da (die Antwort NACH der Buchung ist angekommen)', await wirdZu(T, dora, 'da'), `${await standVon(T, dora)}`)
  // Jetzt erst trifft die ältere Antwort ein.
  if (gehalten) await gehalten.route.fulfill({ response: gehalten.antwort })
  await T.ruhe()
  await warte(400)
  check('Die ältere Antwort kommt zuletzt — und überschreibt nichts: Dora steht weiter als da', await standVon(T, dora) === 'da', `${await standVon(T, dora)}`)
  check('… und das Rädchen am Knopf zum Neuladen steht', await T.anzahl('[aria-label="Liste neu laden"] .animate-spin') === 0)
  await T.seite.unroute(nurListe)
}

console.log('\n=== 7. Ausgestempelt: Die Liste schließt sich von selbst ===')
{
  check('(Ausgangslage) Das Telefon zeigt die Liste, Anni ist da', await telefonFrisch([anni]))
  await prisma.timeLog.deleteMany({ where: { employeeId: F1, date: heute } })
  let vorher = T.merke()
  await T.knoepfeBeobachten()
  await T.seite.clock.fastForward(HALBE_MINUTE)
  check('Eine halbe Minute nach dem Ausstempeln ist die Liste auf dem Telefon geschlossen — mit dem Grund',
    await T.da('[data-kita="zu"]', 8000) && (await T.text('[data-kita="grund"]')).length > 10, await T.text('[data-kita="grund"]'))
  const lesbar = await T.lesbar()
  check('Kein Kind steht mehr auf dem Bildschirm', await T.anzahl('[data-kind]') === 0 && !lesbar.includes(NACHNAME) && !lesbar.includes('Anni'))
  // Wo eben Annis Zeile stand, steht jetzt der Notausgang. Ein Tipp, der ihr galt, öffnete die Liste wieder — und
  // schriebe „Notausgang" ins Zugriffsprotokoll.
  const notFrei = await bisGilt(async () => { const s = await T.knopfspur(); return s.some(e => e.not) && !s[s.length - 1].not })
  const spur = await T.knopfspur(), wechsel = spur.findIndex(e => e.karte)
  check('Der Knopf zum Notausgang ruht, wenn sich die Liste von selbst geschlossen hat — und ist danach frei',
    wechsel > 0 && spur[wechsel].not === true && notFrei, JSON.stringify(spur))
  await T.ruhe()
  check('Dafür ging eine Abfrage hinaus (abgewiesen) und ein Abruf der Liste (abgewiesen)', T.seit(vorher).stand === 1 && T.seit(vorher).liste === 1, JSON.stringify(T.seit(vorher)))
  await T.bild('3-telefon-geschlossen')
  vorher = T.merke()
  await T.halbeMinute(); await T.halbeMinute()
  check('Eine geschlossene Liste fragt nicht weiter — und öffnet sich nicht von selbst', T.seit(vorher).stand === 0 && T.seit(vorher).liste === 0 && await T.anzahl('[data-kita="zu"]') === 1, JSON.stringify(T.seit(vorher)))
}

console.log('\n=== 7b. Durch den Notausgang geöffnet: Die Abfrage nimmt ihn mit ===')
{
  // Eigene Ausgangslage: im Dienst, nicht eingestempelt — die Liste ist zu und bietet den Notausgang an.
  await lage([anni])
  await prisma.timeLog.deleteMany({ where: { employeeId: F1 } })
  await T.oeffne('/employee/gruppe')
  check('(Ausgangslage) Nicht eingestempelt: Die Liste ist zu und bietet den Notausgang an',
    await T.da('[data-kita="notausgang"]', 8000) && await T.anzahl('[data-kind]') === 0)
  const notVorher = await protokoll(uF1.id, 'notausgang')
  a = await T.antwortAuf(LISTE, () => T.seite.click('[data-kita="notausgang"]'))
  check('(Ausgangslage) Durch den Notausgang geöffnet steht die Liste da — vermerkt mit einer Zeile „Notausgang"',
    a?.status === 200 && a.frage === '?notausgang=1' && await T.da('[data-kita="liste"]', 8000) && await T.anzahl('[data-kind]') === 5
    && await protokoll(uF1.id, 'notausgang') === notVorher + 1, `${zeig(a)} · ${await protokoll(uF1.id, 'notausgang') - notVorher} Zeile(n)`)
  await T.ruhe()
  const vorher = T.merke()
  a = await T.antwortAuf(STAND, () => T.seite.clock.fastForward(HALBE_MINUTE))
  // Ohne ihn bekäme die Abfrage 403 — und die Liste lüde alle halbe Minute neu, jedes Mal mit einer Zeile „Notausgang" mehr.
  check('Eine halbe Minute später fragt DIESE Liste mit dem Notausgang nach dem Stand — und bekommt ihn (200)',
    a?.status === 200 && a.frage === '?notausgang=1' && /^[0-9a-f]{32}$/.test(a.body.stand ?? ''), zeig(a))
  await T.ruhe()
  for (let n = 0; n < 2; n++) await T.halbeMinute()
  check('Nach drei Abfragen steht sie noch da — und geholt wurde sie kein weiteres Mal',
    T.seit(vorher).stand === 3 && T.seit(vorher).liste === 0 && await T.anzahl('[data-kind]') === 5, JSON.stringify(T.seit(vorher)))
  check('Im Zugriffsprotokoll bleibt es bei der EINEN Zeile „Notausgang"',
    await protokoll(uF1.id, 'notausgang') === notVorher + 1, `${await protokoll(uF1.id, 'notausgang') - notVorher} statt 1`)
}

// ══ 8. Der Rechner der Leitung ══════════════════════════════════════════════
console.log('\n=== 8. Am Rechner der Leitung: Die Übersicht über der Liste zählt mit ===')
{
  await lage([anni, bodo, cleo])
  const L = await fenster('Leitung', RECHNER, leitung)
  await L.oeffne('/admin/kita')
  const karte = `[data-gruppe="${G1}"]`
  check('(Ausgangslage) Die Übersicht der Leitung zeigt die Gruppe mit „3 da"', await L.da(karte) && (await L.text(`${karte} > button`)).includes('3 da'), await L.text(`${karte} > button`))
  await L.seite.locator(`${karte} > button`).click()
  check('(Ausgangslage) Die Liste der Gruppe ist aufgeklappt, Dora wird erwartet', await L.da(`${karte} [data-kita="liste"]`) && await standVon(L, dora) === 'erwartet')
  await L.ruhe()
  const vorher = L.merke()
  const listeVorher = await protokoll(uLeitung.id, 'liste'), uebersichtVorher = await protokoll(uLeitung.id, 'uebersicht')
  // Jemand anderes: die Fachkraft der Gruppe, an ihrem Telefon.
  r = await sende(f1, '/api/kita/aufenthalt', 'POST', { kindId: dora, aktion: 'kommen' })
  check('(Ausgangslage) Die Fachkraft trägt Dora als gekommen ein', [200, 201].includes(r.status), zeig(r))
  a = await L.antwortAuf(STAND, () => L.seite.clock.fastForward(HALBE_MINUTE))
  check('Die Liste der Leitung fragt nach dem Stand IHRER Gruppe — und nach nichts sonst', a?.status === 200 && a.frage === `?unitId=${G1}`, `${zeig(a)} ${a?.frage}`)
  check('Dora steht von selbst als da', await wirdZu(L, dora, 'da'), `${await standVon(L, dora)}`)
  check('… und die Zeile der Gruppe darüber zählt mit: „4 da"', await bisGilt(async () => (await L.text(`${karte} > button`)).includes('4 da')), await L.text(`${karte} > button`))
  await L.ruhe()
  check('Dafür gingen hinaus: eine Abfrage, ein Abruf der Liste', L.seit(vorher).stand === 1 && L.seit(vorher).liste === 1, JSON.stringify(L.seit(vorher)))
  check('Im Zugriffsprotokoll der Leitung: die Liste einmal mehr, die Übersicht einmal mehr',
    await protokoll(uLeitung.id, 'liste') === listeVorher + 1 && await protokoll(uLeitung.id, 'uebersicht') === uebersichtVorher + 1,
    `Liste ${await protokoll(uLeitung.id, 'liste') - listeVorher}, Übersicht ${await protokoll(uLeitung.id, 'uebersicht') - uebersichtVorher}`)
  await L.bild('4-leitung-zaehlt-mit', karte)

  // Der Wink an die Übersicht gehört zur Änderung, nicht zur Abfrage: Sonst stünde alle halbe Minute eine Zeile „Übersicht" im Protokoll.
  const ruhig = L.merke()
  const listeRuhig = await protokoll(uLeitung.id, 'liste'), uebersichtRuhig = await protokoll(uLeitung.id, 'uebersicht')
  await L.halbeMinute()
  check('GEGENPROBE: Ändert sich nichts, fragt die Liste nur — sie wird nicht geholt, und die Übersicht auch nicht',
    L.seit(ruhig).stand === 1 && L.seit(ruhig).liste === 0
    && await protokoll(uLeitung.id, 'liste') === listeRuhig && await protokoll(uLeitung.id, 'uebersicht') === uebersichtRuhig,
    `${JSON.stringify(L.seit(ruhig))} · Übersicht ${await protokoll(uLeitung.id, 'uebersicht') - uebersichtRuhig}`)

  // Zugeklappt ist die Liste abgebaut — und mit ihr der Takt.
  await L.seite.locator(`${karte} > button`).click()
  const zugeklappt = await bisGilt(async () => await L.anzahl(`${karte} [data-kita="liste"]`) === 0)
  await L.ruhe()
  const danach = L.merke()
  await L.halbeMinute(); await L.halbeMinute()
  check('Zugeklappt fragt die Liste der Leitung nicht weiter', zugeklappt && L.seit(danach).stand === 0 && L.seit(danach).liste === 0, `${zugeklappt} ${JSON.stringify(L.seit(danach))}`)
  await L.ctx.close()
}

// ══ 9. Das Gruppen-Tablet ═══════════════════════════════════════════════════
console.log('\n=== 9. Am Gruppen-Tablet: still gefragt, nichts verlängert ===')
{
  await lage([anni])
  r = await sende(leitung, '/api/kita/geraete', 'POST', { unitId: G1, bezeichnung: `${MARKE} Tablet` })
  const geraetId = r.body.geraet?.id
  const gekoppelt = r.status === 201 ? await fetch(`${BASIS}/api/geraet/koppeln`, {
    method: 'POST', headers: { [KOPF]: '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ code: r.body.code }),
  }) : null
  const keks = gekoppelt?.headers.getSetCookie().map(c => c.split(';')[0]).find(c => c.startsWith(`${KEKS}=`)) ?? null
  const pin = await sende(f1, '/api/kita/pin', 'PUT', { pin: PIN1 })
  check('(Ausgangslage) Es gibt ein gekoppeltes Gerät für die Gruppe, und Greta hat eine PIN', r.status === 201 && !!keks && pin.status === 200, `${zeig(r)} · ${zeig(pin)}`)
  const zeile = () => prisma.kitaGeraet.findUnique({ where: { id: geraetId } })
  const rest = async () => ((await zeile())?.entsperrtBis?.getTime() ?? 0) - Date.now()
  const B = name => `[data-geraet="${name}"]`

  const G = await fenster('Tablet', TABLET, keks ?? `${KEKS}=fehlt`)
  await G.oeffne('/geraet')
  await G.da('[data-geraet-name]')
  await G.seite.locator(`[data-geraet-name="${F1}"]`).click()
  await G.da(B('pinfeld'))
  await G.seite.keyboard.type(PIN1)
  a = await G.antwortAuf('/api/geraet/entsperren', () => G.seite.keyboard.press('Enter'))
  check('(Ausgangslage) Greta entsperrt das Tablet, die Liste der Gruppe steht da', a?.status === 200 && await G.da(B('offen')) && await G.da('[data-kita="liste"]'), zeig(a))
  await G.ruhe()

  await prisma.kitaGeraet.update({ where: { id: geraetId }, data: { entsperrtBis: new Date(Date.now() + 60_000) } })
  let vorher = G.merke()
  a = await G.antwortAuf(STAND, () => G.seite.clock.fastForward(HALBE_MINUTE))
  check('Eine halbe Minute später fragt auch das Tablet nach dem Stand — und zwar STILL', a?.status === 200 && a.kopf === 'still', `${zeig(a)} Kopf: ${a?.kopf}`)
  await G.ruhe()
  check('Verlängert hat das nichts: Auf dem Server bleibt es bei der einen Minute', await rest() < 61_000 && await rest() > 0, `${await rest()} ms`)

  r = await sende(f1, '/api/kita/aufenthalt', 'POST', { kindId: emil, aktion: 'kommen' })
  await G.seite.clock.fastForward(HALBE_MINUTE)
  check('Emil kommt (die Fachkraft trägt es an ihrem Telefon ein): Am Tablet steht er von selbst als da',
    [200, 201].includes(r.status) && await wirdZu(G, emil, 'da'), `${zeig(r)} · ${await standVon(G, emil)}`)
  await G.ruhe()
  const still = G.anfragen.filter(q => q.pfad === LISTE || q.pfad === STAND).slice(-2)
  check('Auch dieser Abruf der Liste ging still hinaus — niemand hat getippt', G.seit(vorher).liste === 1 && still.length === 2 && still.every(q => q.kopf === 'still'), JSON.stringify(still))
  check('… und der Server hat weiter nichts verlängert', await rest() < 61_000, `${await rest()} ms`)
  await G.bild('5-tablet-von-selbst')

  // Fünf Minuten ohne Berührung — die Uhr der SEITE läuft, die des Servers nicht: Er hielte das Gerät noch offen.
  await prisma.kitaGeraet.update({ where: { id: geraetId }, data: { entsperrtBis: new Date(Date.now() + 5 * 60_000) } })
  // Jeder Sprung wartet auf seine Abfrage. Vorher ging es nach einer Fünftelsekunde weiter, und gezählt wurden die
  // Abfragen über alle Sprünge („mindestens sechs"): Antwortete der Server einmal langsamer, war die vorige Abfrage
  // beim nächsten Takt noch unterwegs, der Takt fiel aus — und der Check war rot, ohne dass etwas falsch war (5).
  // Geprüft wird jetzt, was der Name sagt: In JEDER halben Minute bis zum Sperren ging eine Abfrage hinaus.
  let gesperrt = false, halbeMinuten = 0, gefragt = 0
  for (let n = 0; n < 11 && !gesperrt; n++) {
    const davor = G.zahl(STAND)
    await G.seite.clock.fastForward(HALBE_MINUTE)
    await warte(250)
    await G.ruhe()
    gesperrt = await G.anzahl(B('gesperrt')) > 0
    if (!gesperrt) { halbeMinuten++; if (G.zahl(STAND) > davor) gefragt++ }
  }
  check('Fünf Minuten ohne Berührung: Das Tablet sperrt — obwohl die Liste die ganze Zeit gefragt hat',
    gesperrt && halbeMinuten >= 4 && gefragt === halbeMinuten, `gesperrt: ${gesperrt} · ${gefragt} Abfragen in ${halbeMinuten} halben Minuten davor`)
  check('… und sagt es dem Server: Das Gerät ist auch dort zu', await bisGilt(async () => await rest() <= 0), `${await rest()} ms`)
  const lesbar = await G.lesbar()
  check('Auf dem gesperrten Bildschirm steht kein Kind', await G.anzahl('[data-kind]') === 0 && !lesbar.includes(NACHNAME))
  vorher = G.merke()
  await G.halbeMinute(); await G.halbeMinute()
  check('Gesperrt fragt das Tablet nicht nach dem Stand', G.seit(vorher).stand === 0 && G.seit(vorher).liste === 0, JSON.stringify(G.seit(vorher)))
  check('Im Zugriffsprotokoll steht für dieses Gerät nur, was die Liste holte — keine Abfrage',
    (await prisma.kitaZugriff.findMany({ where: { geraetId } })).every(z => z.art === 'liste'))
  await G.ctx.close()
}

// ══ 10. Was über die ganze Prüfung galt ═════════════════════════════════════
console.log('\n=== 10. Was über die ganze Prüfung galt ===')
// Die drei mit dem Notausgang sind die aus Abschnitt 7b — dort, und nur dort, war die Liste durch ihn geöffnet.
check('Nie ging vom Telefon eine Gruppe mit — die sagt der Dienstplan —, und der Notausgang nur aus der Liste, die durch ihn geöffnet war',
  T.anfragen.filter(q => q.pfad === STAND && (q.frage === '?' || q.frage === '')).length > 5
  && T.anfragen.filter(q => q.pfad === STAND && q.frage === '?notausgang=1').length === 3
  && T.anfragen.filter(q => q.pfad === STAND).every(q => ['', '?', '?notausgang=1'].includes(q.frage)),
  JSON.stringify([...new Set(T.anfragen.filter(q => q.pfad === STAND).map(q => q.frage))]))
check('Keine Seite hat einen Fehler geworfen', seitenfehler.length === 0, seitenfehler.join(' | '))

// ══ 11. Ende ════════════════════════════════════════════════════════════════
console.log('\n=== 11. Aufräumen ===')
await endzustand()
check('Von der Prüfung ist nichts übrig: kein Haus, kein Kind, kein Gerät, keine Zeile im Zugriffsprotokoll',
  await prisma.location.count({ where: { id: H1 } }) === 0
  && await prisma.kind.count({ where: { customerId: A, nachname: NACHNAME } }) === 0
  && await prisma.kitaGeraet.count({ where: { bezeichnung: { startsWith: MARKE } } }) === 0
  && await prisma.kitaZugriff.count({ where: { unitId: G1 } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
