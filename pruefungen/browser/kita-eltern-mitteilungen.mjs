// Nachweis (Browser) §379: die Seite, auf der Eltern die Mitteilungen aufs
// Telefon einschalten — oben auf „Meine Kinder" die Einladung, unten die Karte.
//
//     node pruefungen/browser/kita-eltern-mitteilungen.mjs
//
// WAS DIESE PRÜFUNG ZEIGT, UND WAS `at-kita-eltern-push` NICHT ZEIGEN KANN
// Die Schnittstellen sind dort bewiesen (wer darf, welche Adresse, höchstens
// fünf). Hier geht es um das, was ein Browser dazu tut — fragen, sich beim
// Mitteilungsdienst anmelden, das Gerät eintragen — und was Eltern davon sehen:
//
//   • Ohne Schlüssel des Servers steht von alledem NICHTS auf der Seite.
//   • Mit Schlüssel: oben eine Einladung, unten die Karte. „Nicht jetzt" nimmt
//     die Einladung weg, auch nach dem Neuladen — und schickt nichts.
//   • Einschalten: Der Browser wird mit dem Schlüssel des SERVERS angemeldet,
//     und danach steht GENAU eine Zeile in der Tabelle — mit seiner Adresse.
//   • Nach dem Neuladen erkennt die Seite „dieses Gerät" wieder.
//   • Ein anderes Gerät steht in der Liste und lässt sich von hier ausschalten.
//   • Die Probe sagt, was der Server geantwortet hat — auch „zu schnell".
//   • Ausschalten trägt beim Server aus; der Browser bleibt beim Dienst
//     angemeldet, und beim Wiedereinschalten wird DIESE Anmeldung benutzt.
//   • Hat der Server einen neuen Schlüssel, meldet die Seite den Browser ab
//     und neu an.
//   • Lehnt der Server ab (unbekannter Dienst, schon fünf Geräte), steht sein
//     Satz da, und was die Seite eben angelegt hat, ist wieder weg.
//   • Abmelden schaltet das Gerät aus.
//   • Eine Mitarbeiterin mit Kind sieht die Karte auch.
//   • Ein Browser, der es nicht kann, und ein iPhone im Browser bekommen je
//     ihren Satz — und keinen Knopf.
//   • Ist der Service Worker beim ersten Besuch noch nicht so weit, sieht die
//     Seite nach, sobald er es ist — „kann nicht" bleibt nicht stehen.
//   • Solange die Seite den Stand liest, sind ihre Knöpfe gesperrt: Eine
//     Auskunft von vor dem Antippen überschreibt nicht, was es geändert hat.
//
// WAS HIER NACHGESTELLT IST — UND WARUM
// In keiner Umgebung, in der diese Prüfung läuft, hat der Server Schlüssel für
// Mitteilungen; sie prüft das als Erstes und bricht sonst ab. Damit geht nie
// etwas an einen echten Mitteilungsdienst. Drei Dinge stellt sie deshalb im
// Browser nach, an der Grenze der Seite (`NACHGESTELLT` unten):
//   1. die Erlaubnis und die Frage danach (`Notification`),
//   2. die Anmeldung beim Mitteilungsdienst (`PushManager` — ein Browser ohne
//      Bildschirm bekäme keine),
//   3. in der Antwort von `GET /api/eltern/push` die zwei Felder
//      `eingerichtet` und `schluessel` — alles andere daran ist echt, und
//      jede andere Anfrage geht unverändert an den echten Server. Eine
//      Ausnahme: EINE Probe-Antwort („unterwegs"), die ein Server ohne
//      Schlüssel nicht geben kann; der Check sagt es in seinem Namen.
//   4. im letzten Abschnitt ein Service Worker, der sich Zeit lässt, und ein
//      Server, dessen Auskunft zweieinhalb Sekunden braucht (ein langsames
//      Netz beim ersten Besuch).
// Die Zeilen in der Tabelle sind echt, die Sätze des Servers auch.
//
// DIE DREI REGELN
// Eigener Ausgangszustand (ein eigenes Haus, eigene Kinder und Zugänge),
// nichts Gedeckeltes zählen (genaue Texte, genaue Zahl der Zeilen), jede
// Fähigkeit mit Gegenprobe. „Keine Zeile" zählt erst, seit die Zahl an
// derselben Stelle nachweislich steigt (Abschnitt 5).
//
// WAS SIE NICHT PRÜFEN KANN
// Dass auf einem Telefon etwas ankommt. Ein echtes iPhone. Und ob ein echter
// Browser die Frage nach der Erlaubnis so stellt, wie die Seite es erwartet.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const BILDER = process.env.KITA_BILDER
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'em-browser-haus'
const G1 = 'em-browser-gruppe'
const MARKE = 'em-browser'
const NACHNAME = 'Mitteilungsbrowser'
const MAIL = { leitung: 'em-browser-leitung@pruefung.test', mutter: 'em-browser-mutter@pruefung.test' }
const MUTTER = 'Mitteilung Browser Mutter', LEITUNG = 'Mitteilung Browser Leitung'

/** Zwei „öffentliche Schlüssel" des Servers — der Form nach (65 Bytes, das erste ist 4), sonst erfunden. */
const SCHLUESSEL_1 = 'B' + 'A'.repeat(86)
const SCHLUESSEL_2 = 'B' + 'Q'.repeat(85) + 'A'
const adresse = n => `https://fcm.googleapis.com/fcm/send/${MARKE}-${n}`
const FREMDER_DIENST = `https://push.example.org/${MARKE}-fremd`
const KEYS = { p256dh: 'B' + 'A'.repeat(86), auth: 'A'.repeat(22) }

// Die Sätze, wie sie dastehen sollen — Wort für Wort.
const SATZ = {
  wozu: 'Wenn es zu Ihrem Kind etwas Neues gibt, meldet sich dieses Gerät — mit einem Hinweis ohne Namen. Ihre E-Mails bekommen Sie weiter.',
  aus: 'Auf diesem Gerät sind die Mitteilungen ausgeschaltet.',
  gesperrt: 'Ihr Browser lässt Mitteilungen von dieser Seite nicht zu. Erlauben Sie sie in den Einstellungen des Browsers für diese Seite — danach können Sie sie hier einschalten.',
  kannNicht: 'Dieser Browser kann keine Mitteilungen anzeigen. Ihre E-Mails bekommen Sie wie bisher.',
  ios: 'Auf dem iPhone und dem iPad zeigt nur eine Seite vom Home-Bildschirm Mitteilungen an. Tippen Sie in Safari auf „Teilen" und dann auf „Zum Home-Bildschirm". Öffnen Sie die Seite von dort — dann können Sie die Mitteilungen hier einschalten.',
  stumm: 'Mitteilungen aufs Telefon können gerade nicht verschickt werden. Ihre E-Mails bekommen Sie wie bisher.',
  eingeschaltet: 'Eingeschaltet. Mit „Probe schicken" unten auf dieser Seite sehen Sie, ob eine Mitteilung auf diesem Gerät ankommt.',
  ausgeschaltet: 'Ausgeschaltet. Ihre E-Mails bekommen Sie weiter.',
  anderesAus: 'Auf dem anderen Gerät sind die Mitteilungen ausgeschaltet.',
  zuSchnell: 'Gerade ist schon eine Probe hinausgegangen. Bitte warten Sie einen Moment.',
  unterwegs: 'Die Probe ist unterwegs. Erscheint sie nicht gleich, sehen Sie in den Einstellungen Ihres Telefons nach, ob Mitteilungen für den Browser erlaubt sind.',
  dienst: 'Dieser Browser nutzt einen Mitteilungsdienst, den wir nicht kennen. Auf diesem Gerät lassen sich die Mitteilungen deshalb nicht einschalten — Ihre E-Mails bekommen Sie wie bisher.',
  zuViele: 'Die Mitteilungen sind schon auf 5 Geräten eingeschaltet. Bitte schalten Sie sie zuerst auf einem davon aus.',
}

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
  for (const m of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[m].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: G1 } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { unitId: G1 } })
  await prisma.planningUnit.deleteMany({ where: { id: G1 } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  // Die Geräte dieser Prüfung: nach dem Konto UND nach der Adresse — eine Zeile kann von einem roten Lauf ohne Konto dastehen.
  await prisma.kitaElterngeraet.deleteMany({ where: { OR: [{ userId: { in: konten } }, { endpoint: { contains: `/${MARKE}-` } }] } })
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

// ══ Einrichten ═════════════════════════════════════════════════════════════
const hash = await bcrypt.hash('Test1234!', 4)
await prisma.location.create({ data: { id: H1, customerId: A, name: 'Browserhaus Mitteilungen', address: 'Prüfweg 23', city: 'Berlin', state: 'BE', adminId: MARKE } })
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Mitteilungsgruppe', type: 'gruppe', sortOrder: 1 } })
const uLeitung = await prisma.user.create({ data: { email: MAIL.leitung, name: LEITUNG, role: 'admin', passwordHash: hash, customerId: A, locationId: H1 } })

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
 *   Mia    das Kind der Mutter (Eltern-Zugang)
 *   Noah   das Kind der Leitung — eine Mitarbeiterin mit Kind
 */
const mia = await kind('Mia'), noah = await kind('Noah')
const verbinde = async (kindId, name, userId, verhaeltnis) => {
  const k = await sende(traeger, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis, sorgeberechtigt: true })
  if (k.status !== 200 && k.status !== 201) throw new Error(`Kontakt ${name}: HTTP ${k.status} ${JSON.stringify(k.body).slice(0, 160)}`)
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
}
await verbinde(mia, MUTTER, uMutter.id, 'Mutter')
await verbinde(noah, LEITUNG, uLeitung.id, 'Mutter')
const mutterApi = await anmelden(MAIL.mutter)

const zeilen = async (userId = uMutter.id) =>
  (await prisma.kitaElterngeraet.findMany({ where: { userId }, select: { endpoint: true }, orderBy: { createdAt: 'asc' } })).map(z => z.endpoint)

// ══ 0 · Die Bedingung, unter der diese Prüfung laufen darf ═════════════════
console.log('\n── 0 · Vorbedingung ──')
{
  const stand = await sende(mutterApi, '/api/eltern/push', 'GET')
  if (stand.status !== 200 || stand.body.eingerichtet !== false || stand.body.schluessel !== null) {
    console.log(`✗ Der Server hat Schlüssel für Mitteilungen (oder antwortet nicht: HTTP ${stand.status}). Diese Prüfung trägt Geräte ein —\n`
      + '  mit Schlüsseln riefe der Server einen echten Mitteilungsdienst an. Nichts gemessen.')
    await endzustand(); await prisma.$disconnect(); process.exit(1)
  }
  check('(Ausgangslage) Der Server hat KEINE Schlüssel für Mitteilungen, und die Mutter hat kein Gerät — nichts kann einen echten Dienst erreichen',
    stand.body.geraete.length === 0 && (await zeilen()).length === 0, JSON.stringify(stand.body))
}

// ══ Der Browser ════════════════════════════════════════════════════════════
// Deutsche Umgebung für den Browser und das Bild der ganzen Seite: Begründung in `kita-nachweise.mjs`.
browser = await chromium.launch({
  args: ['--no-sandbox', '--lang=de-DE'],
  env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },
})
if (BILDER) mkdirSync(BILDER, { recursive: true })
const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: BILDER ? 2 : 1, isMobile: true, hasTouch: true, locale: 'de-DE' }
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'

/**
 * Was im Browser nachgestellt ist (siehe Kopf). Gesteuert über den Speicher
 * des Browsers, damit es ein Neuladen übersteht:
 *
 *   pruef_serverschluessel   gesetzt → `GET /api/eltern/push` sagt „eingerichtet" und nennt diesen Schlüssel
 *   pruef_erlaubnis          die Erlaubnis für Mitteilungen (fehlt = noch nicht gefragt)
 *   pruef_antwort            was der Mensch auf die Frage antwortet (fehlt = erlaubt)
 *   pruef_endpunkt           die Adresse, die der Mitteilungsdienst beim Anmelden vergibt
 *   pruef_abo                die Anmeldung des Browsers beim Dienst (Adresse und Schlüssel) — fehlt = nicht angemeldet
 *   pruef_probe_antwort      gesetzt → die nächste Probe bekommt DIESE Antwort statt der des Servers
 *   pruef_ohne_push          „1" → ein Browser, der keine Mitteilungen kann
 *   pruef_sw_spaet           Millisekunden, die der Service Worker auf sich warten lässt (ab der ersten Frage nach ihm)
 *   pruef_lesen_spaet        Millisekunden, die jede Auskunft von `GET /api/eltern/push` zusätzlich braucht
 *   pruef_rufe               Zähler: was die Seite aufgerufen hat
 */
const NACHGESTELLT = () => {
  // Ein Dokument ohne Speicher (das leere Startdokument eines Fensters): dort gibt es nichts nachzustellen.
  let lager
  try { lager = window.localStorage } catch { return }
  const lies = k => { try { return lager.getItem(k) } catch { return null } }
  const zaehle = was => {
    try { const z = JSON.parse(lies('pruef_rufe') || '{}'); z[was] = (z[was] || 0) + 1; lager.setItem('pruef_rufe', JSON.stringify(z)) } catch { /* egal */ }
  }
  const b64 = puffer => btoa(String.fromCharCode(...new Uint8Array(puffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const bytes = s => {
    const b = s.replace(/-/g, '+').replace(/_/g, '/')
    return Uint8Array.from(atob(b + '='.repeat((4 - (b.length % 4)) % 4)), c => c.charCodeAt(0)).buffer
  }
  const abo = a => a && ({
    endpoint: a.endpoint,
    options: { userVisibleOnly: true, applicationServerKey: a.key ? bytes(a.key) : null },
    toJSON: () => ({ endpoint: a.endpoint, expirationTime: null, keys: { p256dh: 'B' + 'A'.repeat(86), auth: 'A'.repeat(22) } }),
    unsubscribe: async () => { zaehle('unsubscribe'); lager.removeItem('pruef_abo'); return true },
  })
  const gemerkt = () => { try { return JSON.parse(lies('pruef_abo') || 'null') } catch { return null } }

  if (lies('pruef_ohne_push') === '1') {
    delete window.PushManager
  } else {
    const N = function Notification() {}
    Object.defineProperty(N, 'permission', { get: () => lies('pruef_erlaubnis') || 'default' })
    N.requestPermission = async () => {
      zaehle('requestPermission')
      const antwort = lies('pruef_antwort') || 'granted'
      lager.setItem('pruef_erlaubnis', antwort)
      return antwort
    }
    Object.defineProperty(window, 'Notification', { value: N, configurable: true, writable: true })
    if (window.PushManager) {
      window.PushManager.prototype.getSubscription = async function () { return abo(gemerkt()) }
      window.PushManager.prototype.subscribe = async function (opt) {
        zaehle('subscribe')
        const k = opt && opt.applicationServerKey
        const a = { endpoint: lies('pruef_endpunkt'), key: k ? b64(k.buffer ? k.buffer : k) : null }
        lager.setItem('pruef_abo', JSON.stringify(a))
        lager.setItem('pruef_angemeldet_mit', JSON.stringify({ key: a.key, sichtbar: !!(opt && opt.userVisibleOnly) }))
        return abo(a)
      }
    }
  }

  const spaet = Number(lies('pruef_sw_spaet') || 0)
  if (spaet > 0 && navigator.serviceWorker) {
    const bereit = Object.getOwnPropertyDescriptor(ServiceWorkerContainer.prototype, 'ready').get
    let versprochen = null
    Object.defineProperty(ServiceWorkerContainer.prototype, 'ready', {
      configurable: true,
      get() {
        const c = this
        if (!versprochen) versprochen = new Promise(f => setTimeout(f, spaet)).then(() => bereit.call(c))
        return versprochen
      },
    })
  }

  const echt = window.fetch.bind(window)
  window.fetch = async (eingabe, init) => {
    const url = new URL(typeof eingabe === 'string' ? eingabe : eingabe.url, location.href)
    const methode = ((init && init.method) || (typeof eingabe !== 'string' && eingabe.method) || 'GET').toUpperCase()
    if (url.pathname === '/api/eltern/push/probe' && methode === 'POST' && lies('pruef_probe_antwort')) {
      return new Response(lies('pruef_probe_antwort'), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }
    const antwort = await echt(eingabe, init)
    const lesenSpaet = Number(lies('pruef_lesen_spaet') || 0)
    if (url.pathname === '/api/eltern/push' && methode === 'GET' && lesenSpaet > 0) await new Promise(f => setTimeout(f, lesenSpaet))
    if (url.pathname === '/api/eltern/push') zaehle(methode)
    if (url.pathname === '/api/eltern/push' && methode === 'GET' && antwort.ok && lies('pruef_serverschluessel')) {
      const b = await antwort.clone().json()
      return new Response(JSON.stringify({ ...b, eingerichtet: true, schluessel: lies('pruef_serverschluessel') }),
        { status: 200, headers: { 'Content-Type': 'application/json' } })
    }
    return antwort
  }
}

const ausnahmen = []
/** Was React im Entwicklungsmodus beanstandet (doppelte Schlüssel, falsch geschachtelte Elemente) — im fertigen Bau schweigt es. */
const warnungen = []
async function fenster(art, davor = []) {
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
  for (const skript of davor) await ctx.addInitScript(skript)
  await ctx.addInitScript(NACHGESTELLT)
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
async function sitzung(email, art = TELEFON, davor = []) {
  const f = await fenster(art, davor)
  if (!(await einloggen(f.seite, email))) {
    console.log(`\n✗ Die Anmeldung von ${email} ist nicht durchgegangen — nichts gemessen.`)
    await browser.close(); await endzustand(); await prisma.$disconnect(); process.exit(1)
  }
  return f
}
const bild = async (seite, name) => {
  if (!BILDER) return
  await seite.screenshot({ path: `${BILDER}/${name}.png`, fullPage: true }).catch(() => {})
}
/** Knöpfe und Verweise, deren Schrift sich vom Grund nicht abhebt (unter 3 : 1) — siehe `kita-eltern.mjs`. */
const unlesbar = (seite, wo) => seite.evaluate(auswahl => {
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
/** Ragt etwas hinaus? Gemessen werden die Kästen UND die Schrift darin (README, „Nichts ragt hinaus"). */
const ragt = (seite, wo) => seite.evaluate(auswahl => {
  const schlecht = []
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth) schlecht.push('die Seite ist breiter als das Fenster')
  for (const wurzel of document.querySelectorAll(auswahl)) {
    const r = wurzel.getBoundingClientRect()
    if (r.right > innerWidth + 1 || r.left < -1) schlecht.push('der Kasten ragt aus dem Fenster')
    for (const el of wurzel.querySelectorAll('*')) {
      const b = el.getBoundingClientRect()
      if (!b.width) continue
      if (b.right > r.right + 1 || b.left < r.left - 1) schlecht.push(`${el.tagName} ragt aus dem Kasten`)
      if (getComputedStyle(el).display !== 'inline' && el.scrollWidth > el.clientWidth + 1) schlecht.push(`Schrift in ${el.tagName} breiter als ihr Kasten`)
    }
  }
  return schlecht
}, wo)
const hoehen = (seite, wo) => seite.evaluate(auswahl =>
  Array.from(document.querySelectorAll(`${auswahl} button`), b => Math.round(b.getBoundingClientRect().height)), wo)
/** Der Text einer Stelle — und ein leerer, wenn es sie nicht gibt: Eine Prüfung soll durchfallen, nicht umfallen. */
const textVon = async ort => (await ort.count()) ? (await ort.first().innerText()).replace(/\s+/g, ' ').trim() : ''

// ── Was diese Prüfung auf der Seite anfasst ─────────────────────────────────
const EINLADUNG = '[data-eltern="mitteilungen-einladung"]', KARTE = '[data-eltern="mitteilungen"]'
const einladung = seite => seite.locator(EINLADUNG)
const karte = seite => seite.locator(KARTE)
const art = async seite => (await karte(seite).count()) ? karte(seite).first().getAttribute('data-art') : null
const satz = seite => textVon(karte(seite).locator('[data-eltern="mitteilungen-satz"]'))
const meldung = seite => textVon(seite.locator('[data-eltern="mitteilungen-meldung"]'))
const knopf = (seite, name) => seite.locator(`[data-eltern="mitteilungen-${name}"]`)
const andere = seite => karte(seite).locator('[data-eltern="mitteilungen-andere"] li')
const rufe = seite => seite.evaluate(() => JSON.parse(localStorage.getItem('pruef_rufe') || '{}'))
const gemerkt = (seite, name) => seite.evaluate(n => localStorage.getItem(n), name)
const setze = (seite, werte) => seite.evaluate(w => {
  for (const [k, v] of Object.entries(w)) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) }
}, werte)
const SPAETER = `okun_eltern_mitteilungen_spaeter:${uMutter.id}`
const tagHeute = `${heute.slice(8, 10)}.${heute.slice(5, 7)}.${heute.slice(0, 4)}`

/** Die Seite (neu) öffnen und warten, bis sie den Stand der Mitteilungen GELESEN hat — erst dann steht fest, was sie zeigt. */
async function oeffnen(seite, mitKarte) {
  const vorher = (await rufe(seite).catch(() => ({}))).GET ?? 0
  await seite.goto(`${BASIS}/eltern`, { waitUntil: 'domcontentloaded' })
  await seite.locator('[data-eltern="kinder"]').waitFor({ state: 'visible', timeout: 30000 }).catch(() => {})
  await seite.waitForFunction(v => (JSON.parse(localStorage.getItem('pruef_rufe') || '{}').GET ?? 0) > v, vorher, { timeout: 20000 }).catch(() => {})
  if (mitKarte) await karte(seite).waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
  // Ohne erwartete Karte: länger warten, als die Seite auf den Service Worker wartet (vier Sekunden) — sonst hieße „nichts da" nur „noch nicht da".
  else await seite.waitForTimeout(5500)
  await seite.waitForTimeout(400)
  // Im Entwicklungsmodus liest React beim Einhängen doppelt; solange gelesen wird, sind die Knöpfe gesperrt. Erst danach
  // steht die Seite — ein Check, der früher hinsieht, mäße den Übergang.
  await seite.waitForFunction(() => !document.querySelector('[data-eltern^="mitteilungen"] button:disabled'), null, { timeout: 15000 }).catch(() => {})
}
/** Tippen und warten, bis die Seite nicht mehr arbeitet (der Knopf ist dann wieder frei — oder verschwunden). */
async function tippe(seite, ort) {
  await ort.first().click().catch(() => {})
  await seite.waitForTimeout(250)
  await seite.waitForFunction(() => !document.querySelector('[data-eltern^="mitteilungen"] button:disabled'), null, { timeout: 15000 }).catch(() => {})
  await seite.waitForTimeout(300)
}

// ══ 1 · Ohne Schlüssel des Servers steht nichts da ═════════════════════════
console.log('\n── 1 · Ohne Schlüssel des Servers ──')
const m = await sitzung(MAIL.mutter)
await oeffnen(m.seite, false)
// „gelesen ≥ 1": Die Seite HAT den Stand gelesen — „nichts da" heißt also nicht „noch nicht da". (Wie oft, hängt davon
// ab, ob schon die Anmeldung hierher geführt hat und ob React im Entwicklungsmodus doppelt liest — das zählt hier nicht.)
check('Ohne Schlüssel des Servers steht auf „Meine Kinder" nichts von Mitteilungen — keine Einladung, keine Karte; die Seite selbst steht, mit Mias Karte',
  await einladung(m.seite).count() === 0 && await karte(m.seite).count() === 0
    && await m.seite.locator(`[data-eltern-kind="${mia}"]`).count() === 1 && (await rufe(m.seite)).GET >= 1,
  `Einladung ${await einladung(m.seite).count()}, Karte ${await karte(m.seite).count()}, gelesen ${(await rufe(m.seite)).GET}`)

// ══ 2 · Eingerichtet, ausgeschaltet: Einladung und Karte ═══════════════════
console.log('\n── 2 · Eingerichtet, ausgeschaltet ──')
await setze(m.seite, { pruef_serverschluessel: SCHLUESSEL_1, pruef_endpunkt: adresse(1) })
await oeffnen(m.seite, true)
await bild(m.seite, 'eltern-mitteilungen-1-einladung')
{
  const lage = await m.seite.evaluate(([e, k]) => {
    const kasten = s => document.querySelector(s)?.getBoundingClientRect()
    const kinder = Array.from(document.querySelectorAll('[data-eltern-kind]'), x => x.getBoundingClientRect())
    return {
      einladungUnten: kasten(e)?.bottom ?? null, kopfOben: document.querySelector('[data-eltern="kinder"] h1')?.getBoundingClientRect().top ?? null,
      karteOben: kasten(k)?.top ?? null, letztesKindUnten: kinder.length ? Math.max(...kinder.map(x => x.bottom)) : null,
    }
  }, [EINLADUNG, KARTE])
  check('Die Einladung steht OBEN — über der Überschrift der Seite —, mit der Frage, dem Satz „ohne Namen … E-Mails weiter" und zwei Knöpfen',
    lage.einladungUnten !== null && lage.kopfOben !== null && lage.einladungUnten <= lage.kopfOben
      && (await textVon(einladung(m.seite).locator('h2'))) === 'Soll sich dieses Gerät melden?'
      && (await textVon(einladung(m.seite).locator('p'))) === SATZ.wozu
      && await knopf(m.seite, 'einschalten-oben').count() === 1 && await knopf(m.seite, 'spaeter').count() === 1,
    JSON.stringify(lage))
  check('Die Karte steht UNTEN — unter der Karte des letzten Kindes —, im Zustand „aus", mit „Einschalten" und ohne „Probe" und „Ausschalten"',
    lage.karteOben !== null && lage.letztesKindUnten !== null && lage.karteOben >= lage.letztesKindUnten
      && await art(m.seite) === 'aus' && await satz(m.seite) === SATZ.aus
      && await knopf(m.seite, 'einschalten').count() === 1 && await knopf(m.seite, 'probe').count() === 0
      && await knopf(m.seite, 'ausschalten').count() === 0 && await andere(m.seite).count() === 0,
    `${await art(m.seite)} · „${await satz(m.seite)}"`)
  check('Hat die Seite gelesen, sind ihre drei Knöpfe frei zum Antippen',
    await m.seite.locator('[data-eltern^="mitteilungen"] button').count() === 3
      && await m.seite.locator('[data-eltern^="mitteilungen"] button:disabled').count() === 0,
    `gesperrt: ${await m.seite.locator('[data-eltern^="mitteilungen"] button:disabled').count()}`)
  const h = [...await hoehen(m.seite, EINLADUNG), ...await hoehen(m.seite, KARTE)]
  const r = [...await ragt(m.seite, EINLADUNG), ...await ragt(m.seite, KARTE)]
  const u = [...await unlesbar(m.seite, EINLADUNG), ...await unlesbar(m.seite, KARTE)]
  check('Am Telefon (390 breit): nichts ragt hinaus — Kästen und Schrift gemessen —, jeder der drei Knöpfe ist mindestens 44 hoch, jede Schrift hebt sich ab',
    r.length === 0 && h.length === 3 && h.every(x => x >= 44) && u.length === 0, `ragt: ${r.join('; ') || '—'} · Höhen ${h.join(', ')} · unlesbar: ${u.join('; ') || '—'}`)
  await m.seite.setViewportSize({ width: 320, height: 640 })
  await m.seite.waitForTimeout(400)
  const r320 = [...await ragt(m.seite, EINLADUNG), ...await ragt(m.seite, KARTE)]
  check('… und auf einem schmalen Telefon (320 breit) auch nicht', r320.length === 0, r320.join('; '))
  await bild(m.seite, 'eltern-mitteilungen-2-schmal')
  await m.seite.setViewportSize({ width: 390, height: 844 })
}

// ══ 3 · „Nicht jetzt" ══════════════════════════════════════════════════════
console.log('\n── 3 · Nicht jetzt ──')
await tippe(m.seite, knopf(m.seite, 'spaeter'))
check('„Nicht jetzt": Die Einladung ist weg — die Karte bietet weiter „Einschalten"',
  await einladung(m.seite).count() === 0 && await art(m.seite) === 'aus' && await knopf(m.seite, 'einschalten').count() === 1)
await oeffnen(m.seite, true)
{
  const z = await rufe(m.seite)
  check('… auch nach dem Neuladen; und es ist nichts geschehen: keine Frage des Browsers, keine Anmeldung beim Dienst, nichts an den Server, keine Zeile',
    await einladung(m.seite).count() === 0 && await art(m.seite) === 'aus'
      && !z.requestPermission && !z.subscribe && !z.POST && !z.DELETE && (await zeilen()).length === 0, JSON.stringify(z))
}

// ══ 4 · Die Erlaubnis wird verweigert ══════════════════════════════════════
console.log('\n── 4 · Erlaubnis verweigert ──')
await setze(m.seite, { pruef_antwort: 'denied' })
const gelesenVorDemNein = (await rufe(m.seite)).GET
await tippe(m.seite, knopf(m.seite, 'einschalten'))
{
  const z = await rufe(m.seite)
  // Erst, was geschehen ist, dann, was die Karte davon zeigt: Meldete sich der Browser trotz „nein" an, stünde die Karte
  // auf „an" — und der zweite Check fiele als Folge davon.
  check('Verweigert der Mensch die Erlaubnis: Der Browser wurde EINMAL gefragt, beim Dienst hat er sich nicht angemeldet, an den Server ging nichts, keine Zeile',
    z.requestPermission === 1 && !z.subscribe && !z.POST && (await zeilen()).length === 0, JSON.stringify(z))
  // „Ohne neu zu lesen": Was dasteht, kommt vom Antippen. Läse die Seite danach neu, sähe sie die Sperre auch — und ein
  // Fehler im Antippen bliebe verdeckt (so wurde die Gegenprobe C77 einmal nicht gefunden).
  check('… und die Karte sagt, wo sich das ändern lässt, und bietet „Einschalten" nicht mehr an — ohne dass die Seite dafür neu gelesen hätte',
    await art(m.seite) === 'gesperrt' && await satz(m.seite) === SATZ.gesperrt && await knopf(m.seite, 'einschalten').count() === 0
      && z.GET === gelesenVorDemNein,
    `${await art(m.seite)} · „${await satz(m.seite)}" · gelesen ${gelesenVorDemNein} → ${z.GET}`)
}
await bild(m.seite, 'eltern-mitteilungen-3-gesperrt')

// ══ 5 · Einschalten ════════════════════════════════════════════════════════
console.log('\n── 5 · Einschalten ──')
// Der Mensch hat es in den Einstellungen des Browsers wieder freigegeben.
await setze(m.seite, { pruef_erlaubnis: null, pruef_antwort: 'granted' })
await oeffnen(m.seite, true)
check('(Ausgangslage) Wieder freigegeben: die Karte im Zustand „aus", mit „Einschalten"',
  await art(m.seite) === 'aus' && await knopf(m.seite, 'einschalten').count() === 1)
await tippe(m.seite, knopf(m.seite, 'einschalten'))
{
  const z = await rufe(m.seite)
  const mit = JSON.parse(await gemerkt(m.seite, 'pruef_angemeldet_mit') ?? '{}')
  const da = await zeilen()
  check(`Einschalten: Die Karte sagt „Auf diesem Gerät eingeschaltet seit ${tagHeute}." und darunter, wie es weitergeht`,
    await art(m.seite) === 'an' && await satz(m.seite) === `Auf diesem Gerät eingeschaltet seit ${tagHeute}.` && await meldung(m.seite) === SATZ.eingeschaltet,
    `${await art(m.seite)} · „${await satz(m.seite)}" · „${await meldung(m.seite)}"`)
  check('Der Browser wurde beim Dienst mit dem Schlüssel des SERVERS angemeldet — und als sichtbare Mitteilung',
    z.subscribe === 1 && mit.sichtbar === true
      && Buffer.from(mit.key ?? '', 'base64url').toString('hex') === Buffer.from(SCHLUESSEL_1, 'base64url').toString('hex'), JSON.stringify(mit))
  check('In der Tabelle steht GENAU eine Zeile für die Mutter — mit der Adresse, die der Dienst dem Browser gegeben hat',
    da.length === 1 && da[0] === adresse(1) && z.POST === 1, JSON.stringify(da))
  check('Statt „Einschalten" stehen jetzt „Probe schicken" und „Ausschalten" da — und keine Einladung',
    await knopf(m.seite, 'einschalten').count() === 0 && await knopf(m.seite, 'probe').count() === 1
      && await knopf(m.seite, 'ausschalten').count() === 1 && await einladung(m.seite).count() === 0)
}
await bild(m.seite, 'eltern-mitteilungen-4-an')
await oeffnen(m.seite, true)
{
  const z = await rufe(m.seite)
  check('Nach dem Neuladen erkennt die Seite „dieses Gerät" wieder — ohne neue Frage, ohne neue Anmeldung, ohne neue Zeile',
    await art(m.seite) === 'an' && await satz(m.seite) === `Auf diesem Gerät eingeschaltet seit ${tagHeute}.`
      && z.requestPermission === 2 && z.subscribe === 1 && z.POST === 1 && (await zeilen()).length === 1, JSON.stringify(z))
}

// ══ 6 · Ein anderes Gerät ══════════════════════════════════════════════════
console.log('\n── 6 · Ein anderes Gerät ──')
{
  const r = await sende(mutterApi, '/api/eltern/push', 'POST', { endpoint: adresse(2), keys: KEYS })
  if (r.status !== 200) throw new Error(`Das zweite Gerät über die Schnittstelle: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 160)}`)
}
await oeffnen(m.seite, true)
check(`Ein zweites Gerät steht in der Liste — „Ein anderes Gerät · seit ${tagHeute}", ohne Namen —, und dieses bleibt „an"`,
  await art(m.seite) === 'an' && await andere(m.seite).count() === 1
    && (await textVon(andere(m.seite).locator('span'))) === `Ein anderes Gerät · seit ${tagHeute}`
    && (await textVon(karte(m.seite).locator('p.uppercase'))) === 'AUSSERDEM EINGESCHALTET',
  `${await andere(m.seite).count()} · „${await textVon(andere(m.seite).locator('span'))}" · „${await textVon(karte(m.seite).locator('p.uppercase'))}"`)
{
  const r = await ragt(m.seite, KARTE), h = await hoehen(m.seite, KARTE)
  check('Mit der Liste: nichts ragt hinaus, alle drei Knöpfe mindestens 44 hoch', r.length === 0 && h.length === 3 && h.every(x => x >= 44), `${r.join('; ')} · ${h.join(', ')}`)
}
await bild(m.seite, 'eltern-mitteilungen-5-zwei-geraete')
await tippe(m.seite, andere(m.seite).locator('button'))
{
  const da = await zeilen()
  check('Das andere von hier ausschalten: Es ist aus der Liste und aus der Tabelle — die Zeile DIESES Geräts steht noch',
    await andere(m.seite).count() === 0 && await art(m.seite) === 'an' && da.length === 1 && da[0] === adresse(1)
      && await meldung(m.seite) === SATZ.anderesAus, `${JSON.stringify(da)} · „${await meldung(m.seite)}"`)
}

// ══ 7 · Die Probe ══════════════════════════════════════════════════════════
console.log('\n── 7 · Die Probe ──')
await tippe(m.seite, knopf(m.seite, 'probe'))
check('Die Probe, echt: Der Server hat keine Schlüssel — die Seite sagt, dass gerade nichts verschickt werden kann',
  await meldung(m.seite) === SATZ.stumm && await m.seite.locator('[data-eltern="mitteilungen-meldung"]').first().getAttribute('data-gut') === '0',
  `„${await meldung(m.seite)}"`)
await tippe(m.seite, knopf(m.seite, 'probe'))
check('Gleich noch einmal: Der Server lehnt ab („zu schnell") — und SEIN Satz steht da',
  await meldung(m.seite) === SATZ.zuSchnell, `„${await meldung(m.seite)}"`)
await setze(m.seite, { pruef_probe_antwort: JSON.stringify({ ok: true, eingerichtet: true, geraete: 1, angenommen: 1 }) })
await tippe(m.seite, knopf(m.seite, 'probe'))
check('Die Probe mit NACHGESTELLTER Antwort („ein Gerät, angenommen"): „unterwegs" — und wo man nachsieht, wenn sie nicht erscheint',
  await meldung(m.seite) === SATZ.unterwegs && await m.seite.locator('[data-eltern="mitteilungen-meldung"]').first().getAttribute('data-gut') === '1',
  `„${await meldung(m.seite)}"`)
await setze(m.seite, { pruef_probe_antwort: null })
await bild(m.seite, 'eltern-mitteilungen-6-probe')

// ══ 8 · Ausschalten ════════════════════════════════════════════════════════
console.log('\n── 8 · Ausschalten ──')
// Erst vergessen, dass in Abschnitt 3 „Nicht jetzt" getippt wurde: Sonst käme die Einladung ohnehin nicht wieder, und
// „wer selbst ausschaltet, wird nicht wieder eingeladen" wäre an nichts zu sehen.
await setze(m.seite, { [SPAETER]: null })
await oeffnen(m.seite, true)
check('(Ausgangslage) „Nicht jetzt" ist vergessen, das Gerät ist „an" — eine Einladung stünde da, sobald es „aus" wäre',
  await art(m.seite) === 'an' && (await gemerkt(m.seite, SPAETER)) === null && await einladung(m.seite).count() === 0)
await tippe(m.seite, knopf(m.seite, 'ausschalten'))
{
  const z = await rufe(m.seite)
  check('Ausschalten: Die Karte ist „aus", der Satz sagt es, und in der Tabelle steht keine Zeile mehr',
    await art(m.seite) === 'aus' && await satz(m.seite) === SATZ.aus && await meldung(m.seite) === SATZ.ausgeschaltet && (await zeilen()).length === 0,
    `${await art(m.seite)} · „${await meldung(m.seite)}" · Zeilen ${(await zeilen()).length}`)
  check('… der Browser bleibt beim Dienst ANGEMELDET (kein Abmelden dort) — ausgetragen wurde nur beim Server',
    !z.unsubscribe && (await gemerkt(m.seite, 'pruef_abo')) !== null && z.DELETE === 2, JSON.stringify(z))
  check('Wer selbst ausschaltet, wird nicht gleich wieder eingeladen', await einladung(m.seite).count() === 0)
}
await oeffnen(m.seite, true)
check('… auch nach dem Neuladen nicht', await einladung(m.seite).count() === 0 && await art(m.seite) === 'aus')

// ══ 9 · Wieder einschalten — über die Einladung ════════════════════════════
console.log('\n── 9 · Wieder einschalten ──')
await setze(m.seite, { [SPAETER]: null })
await oeffnen(m.seite, true)
check('(Ausgangslage) „Nicht jetzt" vergessen: Die Einladung steht wieder oben', await einladung(m.seite).count() === 1)
await tippe(m.seite, knopf(m.seite, 'einschalten-oben'))
{
  const z = await rufe(m.seite)
  const oben = await m.seite.evaluate(() => {
    const zeile = document.querySelector('[data-eltern="mitteilungen-meldung"]')?.getBoundingClientRect()
    const kopf = document.querySelector('[data-eltern="kinder"] h1')?.getBoundingClientRect()
    return zeile && kopf ? zeile.bottom <= kopf.top : false
  })
  check('Über die Einladung eingeschaltet: Sie ist weg, und die Bestätigung steht DORT, wo getippt wurde — oben',
    await einladung(m.seite).count() === 0 && await art(m.seite) === 'an' && await meldung(m.seite) === SATZ.eingeschaltet && oben,
    `${await art(m.seite)} · „${await meldung(m.seite)}" · oben ${oben}`)
  check('Benutzt wurde die Anmeldung, die der Browser schon hatte — keine zweite beim Dienst; in der Tabelle steht wieder seine Zeile',
    z.subscribe === 1 && !z.unsubscribe && JSON.stringify(await zeilen()) === JSON.stringify([adresse(1)]), `${JSON.stringify(z)} · ${JSON.stringify(await zeilen())}`)
}

// ══ 10 · Der Server hat einen neuen Schlüssel ══════════════════════════════
console.log('\n── 10 · Schlüsselwechsel ──')
await tippe(m.seite, knopf(m.seite, 'ausschalten'))
await setze(m.seite, { pruef_serverschluessel: SCHLUESSEL_2, pruef_endpunkt: adresse(3) })
await oeffnen(m.seite, true)
await tippe(m.seite, knopf(m.seite, 'einschalten'))
{
  const z = await rufe(m.seite)
  const mit = JSON.parse(await gemerkt(m.seite, 'pruef_angemeldet_mit') ?? '{}')
  check('Mit einem NEUEN Schlüssel des Servers: Die Seite meldet den Browser beim Dienst ab und mit dem neuen Schlüssel an',
    z.unsubscribe === 1 && z.subscribe === 2
      && Buffer.from(mit.key ?? '', 'base64url').toString('hex') === Buffer.from(SCHLUESSEL_2, 'base64url').toString('hex'), `${JSON.stringify(z)} · ${JSON.stringify(mit)}`)
  check('… und in der Tabelle steht die NEUE Adresse — die alte nicht mehr',
    await art(m.seite) === 'an' && JSON.stringify(await zeilen()) === JSON.stringify([adresse(3)]), JSON.stringify(await zeilen()))
}

// ══ 11 · Der Server lehnt ab ═══════════════════════════════════════════════
console.log('\n── 11 · Der Server lehnt ab ──')
await tippe(m.seite, knopf(m.seite, 'ausschalten'))
// Ein Browser, der noch nicht angemeldet ist — und dessen Dienst der Server nicht kennt.
await setze(m.seite, { pruef_abo: null, pruef_endpunkt: FREMDER_DIENST })
await oeffnen(m.seite, true)
await tippe(m.seite, knopf(m.seite, 'einschalten'))
{
  const z = await rufe(m.seite)
  check('Ein Dienst, den der Server nicht kennt: SEIN Satz steht da, die Karte bleibt „aus", keine Zeile',
    await meldung(m.seite) === SATZ.dienst && await art(m.seite) === 'aus' && (await zeilen()).length === 0,
    `„${await meldung(m.seite)}" · ${await art(m.seite)} · Zeilen ${(await zeilen()).length}`)
  check('… und die Anmeldung beim Dienst, die die Seite eben erst angelegt hatte, ist wieder weg',
    z.subscribe === 3 && z.unsubscribe === 2 && (await gemerkt(m.seite, 'pruef_abo')) === null, JSON.stringify(z))
}
for (const n of [11, 12, 13, 14, 15]) {
  const r = await sende(mutterApi, '/api/eltern/push', 'POST', { endpoint: adresse(n), keys: KEYS })
  if (r.status !== 200) throw new Error(`Gerät ${n} über die Schnittstelle: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 160)}`)
}
await setze(m.seite, { pruef_endpunkt: adresse(4) })
await oeffnen(m.seite, true)
check('(Ausgangslage) Fünf Geräte stehen da — alle „andere", unter „EINGESCHALTET", und dieses ist „aus"',
  await andere(m.seite).count() === 5 && await art(m.seite) === 'aus' && (await textVon(karte(m.seite).locator('p.uppercase'))) === 'EINGESCHALTET',
  `${await andere(m.seite).count()} · ${await art(m.seite)} · „${await textVon(karte(m.seite).locator('p.uppercase'))}"`)
await tippe(m.seite, knopf(m.seite, 'einschalten'))
{
  const da = await zeilen()
  check('Ein sechstes: Der Server lehnt ab, SEIN Satz steht da — es bleiben fünf Zeilen, und die sechste Adresse ist nicht darunter',
    await meldung(m.seite) === SATZ.zuViele && da.length === 5 && !da.includes(adresse(4)) && await art(m.seite) === 'aus'
      && (await gemerkt(m.seite, 'pruef_abo')) === null, `„${await meldung(m.seite)}" · ${da.length} Zeilen`)
}
await bild(m.seite, 'eltern-mitteilungen-7-fuenf')
{
  const r = await sende(mutterApi, '/api/eltern/push', 'DELETE', { alle: true })
  if (r.status !== 200 || (await zeilen()).length !== 0) throw new Error(`Alle Geräte ausschalten: HTTP ${r.status}`)
}

// ══ 12 · Abmelden schaltet das Gerät aus ═══════════════════════════════════
console.log('\n── 12 · Abmelden ──')
await oeffnen(m.seite, true)
await tippe(m.seite, knopf(m.seite, 'einschalten'))
const KENNUNG = /^[0-9a-f]{16}$/
check('Beim Einschalten merkt sich der Browser die Kennung seines Geräts — 16 Zeichen, nicht die Adresse',
  (await zeilen()).length === 1 && KENNUNG.test(await gemerkt(m.seite, 'okun_eltern_geraet') ?? ''),
  `Zeilen ${(await zeilen()).length} · gemerkt ${await gemerkt(m.seite, 'okun_eltern_geraet')}`)
{
  const vorher = await gemerkt(m.seite, 'okun_eltern_geraet')
  await setze(m.seite, { okun_eltern_geraet: null })
  await oeffnen(m.seite, true)
  check('Hat der Browser sie vergessen (der Speicher wurde geleert), merkt die Seite sie sich beim nächsten Laden wieder — dieselbe',
    vorher !== null && (await gemerkt(m.seite, 'okun_eltern_geraet')) === vorher && await art(m.seite) === 'an',
    `vorher ${vorher} · jetzt ${await gemerkt(m.seite, 'okun_eltern_geraet')}`)
}
await m.seite.goto(`${BASIS}/eltern/konto`, { waitUntil: 'domcontentloaded' })
await m.seite.locator('[data-eltern="abmelden-konto"]').waitFor({ state: 'visible', timeout: 30000 }).catch(() => {})
await m.seite.locator('[data-eltern="abmelden-konto"]').click().catch(() => {})
await m.seite.waitForFunction(() => location.pathname.startsWith('/login'), null, { timeout: 20000 }).catch(() => {})
{
  // Das Austragen läuft dem Seitenwechsel hinterher — warten, bis es angekommen ist (oder sechs Sekunden um sind).
  let da = await zeilen()
  for (let n = 0; n < 24 && da.length > 0; n++) { await new Promise(f => setTimeout(f, 250)); da = await zeilen() }
  check('Abmelden: Die Zeile des Geräts ist weg — und der Browser hat die Kennung vergessen',
    da.length === 0 && (await gemerkt(m.seite, 'okun_eltern_geraet')) === null && m.seite.url().includes('/login'),
    `Zeilen ${da.length} · gemerkt ${await gemerkt(m.seite, 'okun_eltern_geraet')} · ${m.seite.url()}`)
  const nachher = await sende(mutterApi, '/api/eltern/push', 'GET')
  check('GEGENPROBE: Das Konto selbst ist unberührt — eine andere Sitzung der Mutter liest weiter, und dort steht kein Gerät mehr',
    nachher.status === 200 && nachher.body.geraete.length === 0, `HTTP ${nachher.status}`)
}
await m.ctx.close()

// ══ 13 · Eine Mitarbeiterin mit Kind ═══════════════════════════════════════
console.log('\n── 13 · Eine Mitarbeiterin mit Kind ──')
const l = await sitzung(MAIL.leitung)
await l.seite.goto(`${BASIS}/eltern`, { waitUntil: 'domcontentloaded' })
await l.seite.locator('[data-eltern="kinder"]').waitFor({ state: 'visible', timeout: 30000 }).catch(() => {})
await setze(l.seite, { pruef_serverschluessel: SCHLUESSEL_1, pruef_endpunkt: adresse(5) })
await oeffnen(l.seite, true)
check('Die Leitung, die auch Mutter ist, sieht auf „Meine Kinder" Einladung und Karte — bei ihr steht „Zur Arbeit" statt „Konto"',
  await einladung(l.seite).count() === 1 && await art(l.seite) === 'aus'
    && await l.seite.locator(`[data-eltern-kind="${noah}"]`).count() === 1
    && (await textVon(l.seite.locator('nav[aria-label="Eltern-Bereich"]'))).includes('Zur Arbeit'),
  `Einladung ${await einladung(l.seite).count()} · ${await art(l.seite)}`)
await tippe(l.seite, knopf(l.seite, 'einschalten-oben'))
check('… und kann einschalten: eine Zeile für IHR Konto, keine für die Mutter',
  await art(l.seite) === 'an' && JSON.stringify(await zeilen(uLeitung.id)) === JSON.stringify([adresse(5)]) && (await zeilen()).length === 0,
  `${await art(l.seite)} · ${JSON.stringify(await zeilen(uLeitung.id))}`)
await l.ctx.close()

// ══ 14 · Ein Browser, der es nicht kann ════════════════════════════════════
console.log('\n── 14 · Kann nicht ──')
const ohne = [() => { try { localStorage.setItem('pruef_ohne_push', '1'); localStorage.setItem('pruef_serverschluessel', 'B' + 'A'.repeat(86)) } catch { /* egal */ } }]
const k = await sitzung(MAIL.mutter, TELEFON, ohne)
await oeffnen(k.seite, true)
check('Ein Browser ohne Mitteilungen: Die Karte sagt es in einem Satz — keine Einladung, kein Knopf',
  await art(k.seite) === 'kann_nicht' && await satz(k.seite) === SATZ.kannNicht && await einladung(k.seite).count() === 0
    && await karte(k.seite).locator('button').count() === 0, `${await art(k.seite)} · „${await satz(k.seite)}"`)
await bild(k.seite, 'eltern-mitteilungen-8-kann-nicht')
await k.ctx.close()
const i = await sitzung(MAIL.mutter, { ...TELEFON, userAgent: IPHONE }, ohne)
await oeffnen(i.seite, true)
{
  const r = await ragt(i.seite, KARTE)
  check('Ein iPhone im Browser: Die Karte sagt, wie es geht — über „Teilen" und „Zum Home-Bildschirm" —, und nichts ragt hinaus',
    await art(i.seite) === 'kann_nicht' && await satz(i.seite) === SATZ.ios && await karte(i.seite).locator('button').count() === 0 && r.length === 0,
    `${await art(i.seite)} · „${await satz(i.seite)}" · ${r.join('; ')}`)
}
await bild(i.seite, 'eltern-mitteilungen-9-iphone')
await i.ctx.close()

// ══ 15 · Der Service Worker kommt spät ═════════════════════════════════════
console.log('\n── 15 · Der Service Worker kommt spät ──')
{
  // Ein anderes Gerät, damit die Karte auch im Zustand „kann nicht" einen Knopf hat — an ihm ist zu sehen, ob er gesperrt ist.
  const r = await sende(mutterApi, '/api/eltern/push', 'POST', { endpoint: adresse(6), keys: KEYS })
  if (r.status !== 200) throw new Error(`Gerät 6 über die Schnittstelle: HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 160)}`)
  // Der Service Worker braucht acht Sekunden — die Seite wartet vier. Dazwischen steht „kann nicht" da; danach muss es
  // richtig dastehen. Und jede Auskunft des Servers braucht zweieinhalb Sekunden: So lange liest die Seite, wenn sie
  // nachsieht, und so lange müssen ihre Knöpfe gesperrt sein.
  const s = await sitzung(MAIL.mutter, TELEFON, [() => {
    try {
      localStorage.setItem('pruef_sw_spaet', '8000'); localStorage.setItem('pruef_lesen_spaet', '2500')
      localStorage.setItem('pruef_serverschluessel', 'B' + 'A'.repeat(86))
    } catch { /* egal */ }
  }])
  await s.seite.evaluate(k => localStorage.removeItem(k), SPAETER)
  await oeffnen(s.seite, true)
  const zuerst = await art(s.seite)
  const knoepfeZuerst = await s.seite.locator(`${KARTE} button`).count()
  const gesperrt = await s.seite.locator(`${KARTE} button:disabled`).first().waitFor({ state: 'attached', timeout: 15000 }).then(() => true, () => false)
  await s.seite.locator(`${KARTE}[data-art="aus"]`).waitFor({ state: 'visible', timeout: 20000 }).catch(() => {})
  await s.seite.waitForFunction(() => !document.querySelector('[data-eltern^="mitteilungen"] button:disabled'), null, { timeout: 15000 }).catch(() => {})
  await s.seite.waitForTimeout(400)
  check('(Ausgangslage) Solange der Service Worker auf sich warten lässt, sagt die Karte „kann nicht" — mit dem anderen Gerät und seinem einen Knopf',
    zuerst === 'kann_nicht' && knoepfeZuerst === 1, `${zuerst} · Knöpfe ${knoepfeZuerst}`)
  // Erst, DASS sie nachsieht; dann, dass sie dabei gesperrt war: Sieht sie gar nicht nach, war auch nichts gesperrt —
  // der zweite Check fiele als Folge davon (so wurde die Gegenprobe C96 zuerst an der falschen Stelle gefunden).
  check('Sobald er da ist, sieht die Seite von selbst nach: Die Karte steht auf „aus" — mit „Einschalten" und der Einladung oben, und die Knöpfe sind wieder frei',
    await art(s.seite) === 'aus' && await knopf(s.seite, 'einschalten').count() === 1 && await einladung(s.seite).count() === 1
      && await s.seite.locator('[data-eltern^="mitteilungen"] button:disabled').count() === 0,
    `${await art(s.seite)} · Einladung ${await einladung(s.seite).count()}`)
  check('… und während sie nachsah, waren ihre Knöpfe gesperrt — niemand tippt in eine Auskunft hinein, die noch unterwegs ist', gesperrt)
  await s.ctx.close()
  await sende(mutterApi, '/api/eltern/push', 'DELETE', { alle: true })
}

// ══ Schluss ════════════════════════════════════════════════════════════════
console.log('\n── Schluss ──')
check('Keine Ausnahme im Browser, keine Beanstandung von React', ausnahmen.length === 0 && warnungen.length === 0,
  [...ausnahmen, ...warnungen].slice(0, 3).join(' | '))
await browser.close()

await endzustand()
check('Endzustand: Edition aus, kein Gerät dieser Prüfung in der Tabelle, kein Haus, kein Kind, kein Konto',
  !(await prisma.customer.findUnique({ where: { id: A } }))?.kitaEdition
    && await prisma.kitaElterngeraet.count({ where: { endpoint: { contains: `/${MARKE}-` } } }) === 0
    && await prisma.location.count({ where: { id: H1 } }) === 0 && await prisma.kind.count({ where: { locationId: H1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

const fails = fail
console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
