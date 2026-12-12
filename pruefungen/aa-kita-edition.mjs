/**
 * §299–§301 Nachweis: die Kita-Edition, Stufe 1.
 *
 * WAS HIER BEWIESEN WIRD
 * Dass Kinderdaten nur sieht, wer sie sehen darf — und zwar an der
 * Schnittstelle, nicht in der Oberfläche. Die Kita-Edition bringt die
 * heikelsten Daten ins Programm, die es bisher gab: Namen von Kindern, wer
 * sie abholen darf, wann sie im Haus sind. Jede Sperre steht deshalb hier
 * mit ihrer Gegenprobe.
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand. Die Prüfung legt Fachkräfte, Dienste, Kinder
 *    und alte Aufenthalte selbst an und räumt vorher weg, was ein früherer
 *    Lauf hinterlassen hat. Sie hängt an keinem Zustand, den eine andere
 *    Prüfung erzeugt.
 * 2. Nichts zählen, was gedeckelt sein kann. Verlangt werden genaue Werte:
 *    genau 403 (nicht „kein 200"), genau ein Aufenthalt (nicht „mindestens
 *    einer"), genau 720 Minuten.
 * 3. Jede Fähigkeit hat ihre Gegenprobe. „Die Fachkraft sieht ihre Gruppe"
 *    beweist nichts, solange nicht daneben steht: Sie sieht die andere
 *    NICHT. „Alte Aufenthalte werden anonymisiert" beweist nichts ohne: Die
 *    jungen bleiben.
 *
 * DIE UHRZEIT
 * Die Dienstbindung hängt an „jetzt". Die Prüfung liest die Uhr des Servers
 * (er rechnet in der Zeitzone des Betriebs) und legt die Dienste RELATIV
 * dazu an — sie läuft deshalb nachts um elf genauso wie morgens um acht.
 *
 * WAS SIE NICHT PRÜFEN KANN
 * Den fehlenden Schlüssel in Produktion (`KITA_SCHLUESSEL`): Die
 * Entwicklungsumgebung hat einen Ersatzschlüssel, dort gibt es den Zustand
 * nicht. Die Entscheidung selbst prüft `kita-kinderschluessel.test.ts`.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, BASIS } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()
const START = new Date()

const WURZEL = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const KITA_API = join(WURZEL, 'src', 'app', 'api', 'kita')

// ── Die Mandanten der Testdaten ────────────────────────────────────────────
const A = 'demo-kunde-kita2'       // Kita Regenbogen — MIT Edition, hier wird gearbeitet
const A_ORT = 'demo-standort-kita2'
const C = 'seed-kunde-kita'        // Kita Sonnenschein — fremder Träger, ebenfalls MIT Edition
const C_ORT = 'seed-standort-kita'
const B = 'seed-kunde-reha'        // Reha-Zentrum — OHNE Edition

const F1 = 'kita-pruef-fachkraft-1'
const F2 = 'kita-pruef-fachkraft-2'
const MAIL = {
  f1: 'kita-f1@pruefung.test', f2: 'kita-f2@pruefung.test',
  eltern: 'kita-eltern@pruefung.test',
  // §309 Ein Eltern-Zugang beim fremden Träger C — er muss mit dessen Daten gehen.
  elternC: 'kita-eltern-c@pruefung.test',
  bereich: 'kita-bereich@pruefung.test',
}
const BEREICH = 'kita-pruef-bereich'   // ein Bereich von A, zunächst ohne Standort
const NAME = 'Prüfkind'            // Nachname aller Kinder dieser Prüfung
const TEL_OMA = '0171 5550142'
const TEL_MUTTER = '030 5550101'
const HINWEIS = 'Nussallergie — Notfallset im Gruppenraum'
/*
 * Gesucht wird die ganze Ziffernfolge einer Nummer, nicht ein Stück davon:
 * Kennungen bestehen aus Buchstaben und Ziffern, und „5550" stünde früher
 * oder später zufällig in einer davon — dann wäre die Prüfung rot, ohne dass
 * irgendwo eine Nummer stünde.
 */
const NUMMERN = ['5550142', '5550101', '5550199']
/*
 * §328 Was Abschnitt 14 für die Stufen 5 und 6 hinterlegt — an diesen Marken räumt die Prüfung es wieder weg:
 * ein festgeschriebener Tag (§325), eine Notiz im Gruppenbuch (§326), eine frühere Betreuungszeit (§327), ein
 * eigenes Feld des Trägers und ein Eintrag darin (§328).
 */
const ALT_TAG = '2019-01-07'
const NOTIZ_GRUPPE = 'kita-pruef-gruppe-entfernen'
const FELD_NAME = 'Prüffeld Entfernen (aa)'
const VON_PRUEFUNG = 'aa-pruefung'
const nummerIn = text => NUMMERN.some(n => text.includes(n))

// ── Kleine Helfer ──────────────────────────────────────────────────────────
const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => {
  const x = ((m % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
const tagPlus = (tag, n) =>
  new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
/** Ein Dienst, in dessen Zeit „jetzt" liegt — darf über Mitternacht laufen. */
const dienstUmJetzt = jetzt => {
  const j = min(jetzt)
  return { startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120) }
}
/** Ein Dienst, der heute liegt, aber NICHT jetzt — samt halber Stunde Karenz. */
const dienstOhneJetzt = jetzt => {
  const j = min(jetzt)
  return j >= 300
    ? { startTime: uhr(j - 300), endTime: uhr(j - 180) }
    : { startTime: uhr(j + 180), endTime: uhr(j + 300) }
}
const loesche = async (cookie, pfad, daten) => sende(cookie, pfad, 'DELETE', daten)

/**
 * Hält dieselbe Sperre, die die Schnittstelle nimmt, und startet währenddessen
 * die Anfrage. Gibt zurück, ob sie GEWARTET hat.
 *
 * WARUM ES DAS BRAUCHT
 * „Sechsmal gleichzeitig angetippt, ein Aufenthalt" beweist die Sperre nicht:
 * Aufgefallen bei der Gegenprobe am 07.12.2026 — die Sperre ausgebaut, und
 * die Prüfung blieb grün, weil sich die sechs Anfragen zufällig nicht
 * überholten. Ein Wettlauf, der meistens gut ausgeht, ist kein Nachweis.
 * Hier gibt es keinen Zufall: Solange die Prüfung die Sperre hält, darf die
 * Anfrage nicht fertig werden. Ohne Sperre im Programm ist sie nach
 * Millisekunden durch — und die Prüfung rot.
 */
async function wartetAufSperre(schluessel, anfrage) {
  let fertig = false
  let lauf
  let wartete = false
  await prisma.$transaction(async tx => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${schluessel}))`
    lauf = anfrage().then(a => { fertig = true; return a })
    await new Promise(r => setTimeout(r, 2000))
    wartete = !fertig
  }, { timeout: 20000 })
  return { wartete, antwort: await lauf }
}

// ── Alle Schnittstellen der Kita-Edition aus dem Dateibaum ─────────────────
function routenDateien(ordner) {
  const raus = []
  for (const name of readdirSync(ordner)) {
    const pfad = join(ordner, name)
    if (statSync(pfad).isDirectory()) raus.push(...routenDateien(pfad))
    else if (name === 'route.ts') raus.push(pfad)
  }
  return raus
}
const routen = routenDateien(KITA_API).map(datei => {
  const quelle = readFileSync(datei, 'utf8')
  const teile = relative(KITA_API, datei).split(sep).slice(0, -1)
  const muster = '/api/kita' + (teile.length ? '/' + teile.join('/') : '')
  return {
    muster, quelle,
    adresse: muster.replace(/\[[^\]]+\]/g, 'pruef-kennung'),
    methoden: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].filter(m =>
      new RegExp(`export\\s+(async\\s+)?function\\s+${m}\\b`).test(quelle)),
  }
}).sort((a, b) => a.muster.localeCompare(b.muster))
const auftraege = routen.flatMap(r => r.methoden.map(m => ({ r, m })))

async function rufeAlle(cookie) {
  const raus = []
  for (const { r, m } of auftraege) {
    const antwort = await fetch(`${BASIS}${r.adresse}`, {
      method: m, headers: { cookie, 'Content-Type': 'application/json' },
      ...(m === 'GET' ? {} : { body: '{}' }),
    })
    raus.push({ r, m, status: antwort.status, body: await antwort.json().catch(() => ({})) })
  }
  return raus
}

// ══ Ausgangszustand ════════════════════════════════════════════════════════
const [g1, g2] = await prisma.planningUnit.findMany({
  where: { locationId: A_ORT, type: 'gruppe' },
  orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
})
const gruppeC = await prisma.planningUnit.findFirst({ where: { locationId: C_ORT, type: 'gruppe' } })
const schicht = await prisma.shift.findFirst({ where: { locationId: A_ORT } })
if (!g1 || !g2 || !gruppeC || !schicht) {
  console.error('Die Testdaten der Kita Regenbogen fehlen (Gruppen oder Schichten). Erst `npm run seed:kita`.')
  process.exit(1)
}

const hash = await bcrypt.hash('Test1234!', 4)
for (const [id, mail, name] of [[F1, MAIL.f1, 'Prüf Fachkraft Eins'], [F2, MAIL.f2, 'Prüf Fachkraft Zwei']]) {
  await prisma.employee.upsert({
    where: { id },
    create: {
      id, name, email: mail, role: 'Erzieherin', position: 'Erzieherin',
      weeklyHours: 39, joinedAt: '2024-01-01', locationId: A_ORT, customerId: A,
    },
    update: { gruppe: null, active: true, locationId: A_ORT, customerId: A },
  })
  await prisma.user.upsert({
    where: { email: mail },
    create: {
      email: mail, name, role: 'employee', passwordHash: hash,
      employeeId: id, locationId: A_ORT, customerId: A,
    },
    update: { role: 'employee', employeeId: id, locationId: A_ORT, customerId: A },
  })
}
/*
 * §309 Der Eltern-Zugang dieser Prüfung entsteht NICHT hier, sondern erst in
 * Abschnitt 5 — zusammen mit dem Kind, an dem er hängt.
 *
 * Bis Stufe 2 lag er hier als Konto ohne Kind. Seit es das Aufräumen der
 * Eltern-Zugänge gibt, ist genau das ein Zustand, den das Programm
 * beseitigt: Ein Zugang, an dem kein Kind hängt, wird entfernt — und der
 * tägliche Lauf tat es, noch bevor Abschnitt 4 ihn benutzen konnte. Die
 * Prüfung hat damit nichts Falsches gefunden; sie hatte einen Zustand
 * gebaut, den es im Betrieb nicht gibt.
 */
await prisma.user.deleteMany({ where: { email: { in: [MAIL.eltern, MAIL.elternC] } } })
await prisma.bereich.upsert({
  where: { id: BEREICH },
  create: { id: BEREICH, customerId: A, name: 'Prüfbereich der Kita-Prüfung' },
  update: {},
})
await prisma.user.upsert({
  where: { email: MAIL.bereich },
  // Träger-Ebene, aber auf einen Bereich eingeschränkt, zu dem (noch) kein
  // Standort gehört.
  create: { email: MAIL.bereich, name: 'Prüf Bereichsleitung', role: 'company', passwordHash: hash, customerId: A, bereichIds: [BEREICH] },
  update: { role: 'company', customerId: A, bereichIds: [BEREICH] },
})
const nutzer = Object.fromEntries((await prisma.user.findMany({
  where: { email: { in: Object.values(MAIL) } }, select: { id: true, email: true },
})).map(u => [u.email, u.id]))
const U1 = nutzer[MAIL.f1]

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { nachname: { startsWith: NAME } }, select: { id: true },
  })).map(k => k.id)
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe',
    'kindBetreuungszeit', 'kindBetreuungsstand', 'kindAktenwert', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  // §328 Was Abschnitt 14 für die Stufen 5 und 6 hinterlegt hat (siehe oben bei den Marken).
  await prisma.kindAktenwert.deleteMany({ where: { eingetragenVon: VON_PRUEFUNG } })
  await prisma.kitaAktenfeld.deleteMany({ where: { name: FELD_NAME } })
  await prisma.kitaGruppenbuchnotiz.deleteMany({ where: { unitId: NOTIZ_GRUPPE } })
  await prisma.kitaBesetzungstag.deleteMany({ where: { datum: ALT_TAG, locationId: { in: [A_ORT, C_ORT, 'kein-standort'] } } })
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  /*
   * Auch beim Kunden OHNE Edition. Im richtigen Programm entsteht dort nie
   * eine Zeile — aber genau das prüft Abschnitt 3, und schlägt er einmal
   * fehl, bleibt sonst liegen, was der Fehler geschrieben hat (gesehen nach
   * der Gegenprobe mit ausgebauter Editions-Sperre).
   */
  await prisma.kitaZugriff.deleteMany({ where: { customerId: { in: [A, B, C] } } })
  await prisma.kitaTagesbelegung.deleteMany({ where: { customerId: { in: [A, B, C] } } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { customerId: { in: [A, B, C] } } })
  // §307 Was ein Haus für sich eingestellt hat — sonst erbte ein Lauf die
  // Regel „nicht erschienen" vom vorigen.
  await prisma.kitaStandort.deleteMany({ where: { customerId: { in: [A, B, C] } } })
  // §311 Türschilder — Abschnitt 14 zählt sie je Träger ab.
  await prisma.kitaTuerschild.deleteMany({ where: { customerId: { in: [A, B, C] } } })
  // §316 Jahresmeldungen — ebenso.
  await prisma.kitaJahresmeldung.deleteMany({ where: { customerId: { in: [A, B, C] } } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: { in: [F1, F2] } } })
  await prisma.timeLog.deleteMany({ where: { employeeId: { in: [F1, F2] } } })
  await prisma.orgSettings.updateMany({
    where: { customerId: A },
    data: { kitaAufbewahrungJahre: 5, kitaProtokollTage: 90, kitaAufgeraeumtAm: null },
  })
  // Hat ein abgebrochener Lauf den Standort im Prüfbereich stehen lassen?
  await prisma.location.updateMany({ where: { bereichId: BEREICH }, data: { bereichId: null } })
}
await wegraeumen()
await prisma.customer.updateMany({ where: { id: { in: [A, B, C] } }, data: { kitaEdition: false } })

/*
 * §304 DER ENDZUSTAND IST FEST: Edition bei allen dreien AUS.
 *
 * Hier stand: „den Schalter so zurückstellen, wie er vor dem Lauf stand".
 * Das klingt rücksichtsvoll und ist eine Falle. Bricht ein Lauf mittendrin
 * ab, bleibt die Edition an — und der NÄCHSTE Lauf merkt sich „an" als den
 * Zustand von vorher und stellt ihn am Ende treu wieder her. Ein einziger
 * Abbruch, und jeder weitere Lauf hat den Schmutz weitergereicht. So stand
 * die Edition nach dieser Arbeit bei einem Kunden der Testdaten auf „an",
 * ohne dass je ein Lauf fehlgeschlagen wäre.
 *
 * Deshalb zwei Dinge: Am Ende gilt, was die Testdaten mitbringen — AUS —,
 * gleich wie es vorher war. Und aufgeräumt wird auch dann, wenn die Prüfung
 * mit einem Fehler abbricht (`endzustand`, unten angemeldet).
 */
async function endzustand() {
  await wegraeumen()
  await prisma.user.deleteMany({ where: { email: { in: Object.values(MAIL) } } })
  await prisma.employee.deleteMany({ where: { id: { in: [F1, F2] } } })
  await prisma.bereich.deleteMany({ where: { id: BEREICH } })
  // Der Wegwerf-Kunde aus Abschnitt 14, falls der Lauf vor dessen Löschen abbrach.
  await prisma.kitaTagesbelegung.deleteMany({ where: { customerId: 'kita-pruef-kunde-weg' } })
  await prisma.customer.deleteMany({ where: { id: 'kita-pruef-kunde-weg' } })
  await prisma.customer.updateMany({ where: { id: { in: [A, B, C] } }, data: { kitaEdition: false } })
}
let abgebrochen = false
for (const ereignis of ['uncaughtException', 'unhandledRejection']) {
  process.on(ereignis, async fehler => {
    if (abgebrochen) return
    abgebrochen = true
    console.error(`\n✗ Die Prüfung ist abgebrochen: ${fehler?.stack ?? fehler}`)
    await endzustand().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    await prisma.$disconnect().catch(() => undefined)
    process.exit(1)
  })
}

const okun = await login('okun@okun.de')
const leitung = await login('leitung@kita-regenbogen.de')   // Standortleitung von A
const traeger = await login('gf@kita-regenbogen.de')        // Träger-Ebene von A
const fremd = await login('leitung@kita-sonnenschein.de')   // Leitung des fremden Trägers C
const ohne = await login('gf@rheinblick-reha.de')           // Träger-Ebene von B (ohne Edition)
const f1 = await login(MAIL.f1)
const f2 = await login(MAIL.f2)
const bereich = await login(MAIL.bereich)                    // Träger-Ebene, auf einen Bereich eingeschränkt

const schalte = (customerId, aktiv) =>
  sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId, aktiv })
let r   // die jeweils letzte Antwort

// ══ 1. Der Quelltext: keine Schnittstelle am Tor vorbei ════════════════════
console.log('=== 1. Jede Schnittstelle geht durch requireKita ===')
const ohneTor = routen.filter(r => !/requireKita\(/.test(r.quelle))
check('Jede Datei unter /api/kita ruft requireKita',
  ohneTor.length === 0,
  ohneTor.length ? 'ohne: ' + ohneTor.map(r => r.muster).join(', ')
    : `${routen.length} Schnittstellen, ${auftraege.length} Methoden`)
const amTorVorbei = routen.filter(r => /requireRole\(/.test(r.quelle))
check('Keine ruft requireRole direkt — das umginge Edition und Schlüssel',
  amTorVorbei.length === 0, amTorVorbei.map(r => r.muster).join(', '))
check('Gefunden wurde eine plausible Menge — nicht ein leerer Ordner',
  routen.length >= 14 && auftraege.length >= 22,
  `${routen.length} Schnittstellen, ${auftraege.length} Methoden`)

// ══ 2. Der Schalter ════════════════════════════════════════════════════════
console.log('\n=== 2. Der Schalter je Kunde ===')
const liste0 = await hole(okun, '/api/okun/kita-edition')
check('OKUN sieht alle Kunden mit ihrem Stand',
  liste0.status === 200 && Array.isArray(liste0.body.kunden)
    && liste0.body.kunden.some(k => k.id === A) && typeof liste0.body.schluesselEingerichtet === 'boolean',
  `HTTP ${liste0.status}, ${liste0.body.kunden?.length} Kunden`)
check('GEGENPROBE: Die Leitung eines Kunden kommt nicht an den Schalter',
  (await sende(leitung, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })).status === 403)
check('„aktiv": "false" als Zeichenkette wird abgewiesen — sie wäre sonst wahr',
  (await schalte(B, 'false')).status === 400)

await schalte(A, false)
const zu = await hole(leitung, '/api/kita/uebersicht')
check('Ohne Edition ist die Übersicht zu (403, KEINE_KITA_EDITION)',
  zu.status === 403 && zu.body.code === 'KEINE_KITA_EDITION', `HTTP ${zu.status} ${zu.body.code}`)
const an = await schalte(A, true)
const auf = await hole(leitung, '/api/kita/uebersicht')
check('GEGENPROBE: Nach dem Freischalten ist sie auf — der Schalter ist es, der sperrt',
  an.status === 200 && auf.status === 200, `Schalter ${an.status}, Übersicht ${auf.status}`)
await schalte(C, true)
await schalte(B, false)

const spur = await prisma.auditLog.findFirst({
  where: { customerId: A, createdAt: { gte: START }, entityType: 'Customer' },
  orderBy: { createdAt: 'desc' },
})
check('Das Umschalten steht im Protokoll, mit vorher und jetzt',
  !!spur && spur.details?.feld === 'kitaEdition' && spur.details?.jetzt === true,
  JSON.stringify(spur?.details ?? null))

const ichA = await hole(leitung, '/api/auth/me')
const ichB = await hole(ohne, '/api/auth/me')
check('Das eigene Konto weiß, ob es die Edition hat (für das Menü)',
  ichA.body.user?.kitaEdition === true && ichB.body.user?.kitaEdition === false,
  `A: ${ichA.body.user?.kitaEdition}, B: ${ichB.body.user?.kitaEdition}`)

await sende(okun, `/api/customers/${B}`, 'PATCH', { kitaEdition: true })
await sende(ohne, `/api/customers/${B}`, 'PATCH', { kitaEdition: true })
check('Über die allgemeine Kundenpflege lässt sich der Schalter NICHT umlegen',
  (await prisma.customer.findUnique({ where: { id: B } })).kitaEdition === false)

// ══ 3. Ohne Edition: jede Adresse zu ═══════════════════════════════════════
console.log('\n=== 3. Ohne Edition antwortet JEDE Schnittstelle mit 403 ===')
const beiB = await rufeAlle(ohne)
const offenB = beiB.filter(e => e.status !== 403 || e.body.code !== 'KEINE_KITA_EDITION')
check(`Alle ${beiB.length} Methoden: 403 mit KEINE_KITA_EDITION`,
  offenB.length === 0,
  offenB.map(e => `${e.m} ${e.r.muster} → ${e.status} ${e.body.code ?? ''}`).join('\n           '))
check('… und in der Datenbank ist dabei für diesen Kunden nichts entstanden',
  await prisma.kitaZugriff.count({ where: { customerId: B } }) === 0
    && await prisma.kind.count({ where: { customerId: B } }) === 0)

// ══ 4. Rollen ══════════════════════════════════════════════════════════════
console.log('\n=== 4. Wer gar nicht hineinkommt ===')
const beiOkun = await rufeAlle(okun)
check(`OKUN bekommt an allen ${beiOkun.length} Methoden 403 — kein zweiter Weg hinein`,
  beiOkun.every(e => e.status === 403),
  beiOkun.filter(e => e.status !== 403).map(e => `${e.m} ${e.r.muster} → ${e.status}`).join(', '))
// (Der Eltern-Zugang folgt in Abschnitt 5 — er braucht ein Kind.)

// ══ 5. Kinder und Kontakte anlegen (Leitung) ═══════════════════════════════
console.log('\n=== 5. Stammdaten: anlegen, prüfen, verschlüsseln ===')
const { tag, jetzt } = await (async () => {
  const u = await hole(leitung, '/api/kita/uebersicht')
  return { tag: u.body.tag, jetzt: u.body.jetzt }
})()
check('Der Server nennt Tag und Uhrzeit des Betriebs',
  /^\d{4}-\d{2}-\d{2}$/.test(tag ?? '') && /^\d{2}:\d{2}$/.test(jetzt ?? ''), `${tag} ${jetzt}`)
const JAHR = Number(tag.slice(0, 4))

const neuesKind = async (cookie, vorname, mehr = {}) => sende(cookie, '/api/kita/kinder', 'POST', {
  locationId: A_ORT, vorname, nachname: NAME, betreuungVon: `${JAHR - 2}-08-01`,
  unitId: g1.id, ...mehr,
})
const k1 = (await neuesKind(leitung, 'Mia', { hinweis: HINWEIS })).body.kind?.id
const k2 = (await neuesKind(leitung, 'Noah')).body.kind?.id
const k3 = (await neuesKind(leitung, 'Lina', { unitId: g2.id })).body.kind?.id
check('Die Leitung nimmt drei Kinder auf (zwei in Gruppe 1, eines in Gruppe 2)',
  !!k1 && !!k2 && !!k3, `${k1} ${k2} ${k3}`)

check('Ohne Namen wird kein Kind angelegt',
  (await neuesKind(leitung, '   ')).status === 400)
check('Ein Ende der Betreuung vor ihrem Beginn wird abgewiesen',
  (await neuesKind(leitung, 'X', { betreuungBis: `${JAHR - 3}-01-01` })).status === 400)
check('Ein Standort des fremden Trägers wird abgewiesen (403)',
  (await neuesKind(leitung, 'X', { locationId: C_ORT, unitId: undefined })).status === 403)
check('Eine Gruppe eines anderen Standorts wird abgewiesen',
  (await neuesKind(leitung, 'X', { unitId: gruppeC.id })).status === 400)
check('GEGENPROBE: Eine Fachkraft kann kein Kind anlegen (403)',
  (await neuesKind(f1, 'X')).status === 403)

const kontakt = (kindId, daten, cookie = leitung) =>
  sende(cookie, `/api/kita/kinder/${kindId}/kontakte`, 'POST', daten)
const mutter = (await kontakt(k1, {
  name: 'Aylin Prüfmutter', verhaeltnis: 'Mutter', telefon: TEL_MUTTER,
  sorgeberechtigt: true, notfallkontakt: true,
})).body.kontakt?.id
const oma = (await kontakt(k1, {
  name: 'Gerda Prüfoma', verhaeltnis: 'Großmutter', telefon: TEL_OMA,
  abholberechtigt: true, abholenVon: tagPlus(tag, -30), abholenBis: tagPlus(tag, 200),
})).body.kontakt?.id
const nachbar = (await kontakt(k2, {
  name: 'Bernd Prüfnachbar', abholberechtigt: true,
  abholenVon: tagPlus(tag, -5), abholenBis: tagPlus(tag, 60),
})).body.kontakt?.id
check('Sorgeberechtigte, Abholberechtigte mit Vollmacht und Nachbar sind eingetragen',
  !!mutter && !!oma && !!nachbar)

/*
 * §305 Der Eltern-Zugang — an einem echten Kind, über einen bestätigten
 * sorgeberechtigten Kontakt. So, wie er im Betrieb aussieht.
 *
 * Dem Kunden MIT Edition zugeordnet. Säße dieser Zugang beim Reha-Zentrum,
 * käme sein 403 schon von der fehlenden Edition — und die Prüfung bewiese
 * nichts über die Rolle.
 */
const elternKonto = await prisma.user.create({
  data: { email: MAIL.eltern, name: 'Prüf Eltern', role: 'sorgeberechtigt', passwordHash: hash, customerId: A },
})
await prisma.kindKontakt.update({ where: { id: mutter }, data: { userId: elternKonto.id } })
const eltern = await login(MAIL.eltern)
const beiEltern = await rufeAlle(eltern)
check(`Ein Eltern-Zugang MIT Kind bekommt an allen ${beiEltern.length} Methoden der Einrichtung 403`,
  beiEltern.every(e => e.status === 403),
  beiEltern.filter(e => e.status !== 403).map(e => `${e.m} ${e.r.muster} → ${e.status}`).join(', '))
check('… und zwar wegen der Rolle, nicht wegen der Edition',
  beiEltern.every(e => e.body.code !== 'KEINE_KITA_EDITION')
    && (await hole(eltern, '/api/auth/me')).body.user?.role === 'sorgeberechtigt')
const elternSicht = await hole(eltern, '/api/eltern/kinder')
check('GEGENPROBE: Derselbe Zugang kommt in den ELTERN-Bereich — er hat also wirklich ein Kind',
  elternSicht.status === 200 && elternSicht.body.kinder?.length === 1
    && elternSicht.body.kinder[0].id === k1,
  `HTTP ${elternSicht.status} ${JSON.stringify(elternSicht.body).slice(0, 120)}`)
check('Abholberechtigt OHNE Ende der Vollmacht wird abgewiesen',
  (await kontakt(k2, { name: 'Ohne Ende', abholberechtigt: true, abholenVon: tag })).status === 400)
check('Eine Vollmacht über mehr als ein Jahr wird abgewiesen',
  (await kontakt(k2, { name: 'Zu lang', abholberechtigt: true, abholenVon: tag, abholenBis: tagPlus(tag, 400) })).status === 400)
check('Ein Notfallkontakt ohne Telefonnummer wird abgewiesen',
  (await kontakt(k2, { name: 'Ohne Nummer', notfallkontakt: true })).status === 400)
check('Ein Kontakt ohne jede Aufgabe wird abgewiesen',
  (await kontakt(k2, { name: 'Nur ein Name', telefon: '030 1234567' })).status === 400)
check('Die Vollmacht lässt sich nicht nachträglich in zwei Schritten endlos machen',
  (await sende(leitung, `/api/kita/kontakte/${oma}`, 'PATCH', { abholenBis: null })).status === 400)

const roh = await prisma.kindKontakt.findUnique({ where: { id: oma } })
check('In der Datenbank stehen Name und Nummer verschlüsselt (k1.…)',
  roh.nameVerschluesselt.startsWith('k1.') && roh.telefonVerschluesselt.startsWith('k1.')
    && !JSON.stringify(roh).includes('Prüfoma') && !nummerIn(JSON.stringify(roh)),
  roh.nameVerschluesselt.slice(0, 14) + '…')
const rohKind = await prisma.kind.findUnique({ where: { id: k1 } })
check('Der Hinweis zum Kind steht verschlüsselt',
  rohKind.hinweisVerschluesselt?.startsWith('k1.') && !rohKind.hinweisVerschluesselt.includes('Nuss'))

const zugriffeVorher = await prisma.kitaZugriff.count({ where: { kindId: k1, art: 'kontakte' } })
const akte = await hole(leitung, `/api/kita/kinder/${k1}`)
check('Die Leitung liest die Kinderakte im Klartext',
  akte.status === 200 && akte.body.kind?.hinweis === HINWEIS
    && akte.body.kontakte?.some(c => c.name === 'Gerda Prüfoma' && c.telefon === TEL_OMA && c.darfHeuteAbholen))
check('… und das Öffnen steht im Zugriffsprotokoll, mit dem Kind',
  await prisma.kitaZugriff.count({ where: { kindId: k1, art: 'kontakte' } }) === zugriffeVorher + 1)

const uebersichtListe = await hole(leitung, '/api/kita/kinder')
check('Die Kinderliste der Leitung nennt KEINE Hinweise und KEINE Nummern',
  uebersichtListe.status === 200 && uebersichtListe.body.kinder?.some(x => x.id === k1 && x.hatHinweis === true)
    && !JSON.stringify(uebersichtListe.body).includes('Nuss')
    && !nummerIn(JSON.stringify(uebersichtListe.body)))

// ══ 6. Fremder Träger ══════════════════════════════════════════════════════
console.log('\n=== 6. Der fremde Träger ===')
const kFremd = (await sende(fremd, '/api/kita/kinder', 'POST', {
  locationId: C_ORT, vorname: 'Fremd', nachname: NAME, betreuungVon: `${JAHR - 1}-08-01`,
  unitId: gruppeC.id,
})).body.kind?.id
check('Der fremde Träger hat ein eigenes Kind', !!kFremd)
check('Die Leitung von A bekommt für das Kind von C: 404 — nicht 403',
  (await hole(leitung, `/api/kita/kinder/${kFremd}`)).status === 404)
check('… und kann es weder ändern noch löschen noch buchen',
  (await sende(leitung, `/api/kita/kinder/${kFremd}`, 'PATCH', { vorname: 'Geändert' })).status === 404
    && (await loesche(leitung, `/api/kita/kinder/${kFremd}`)).status === 404
    && (await sende(leitung, '/api/kita/aufenthalt', 'POST', { kindId: kFremd, aktion: 'kommen' })).status === 404
    && (await prisma.kind.findUnique({ where: { id: kFremd } })).vorname === 'Fremd')
check('Die Leitung von C bekommt für das Kind von A: 404',
  (await hole(fremd, `/api/kita/kinder/${k1}`)).status === 404
    && (await hole(fremd, `/api/kita/kinder/${k1}/auskunft`)).status === 404
    && (await sende(fremd, `/api/kita/kontakte/${oma}`, 'PATCH', { aktion: 'widerrufen' })).status === 404)
const listeC = await hole(fremd, '/api/kita/kinder')
check('In der Liste von C steht kein Kind von A',
  listeC.status === 200 && !listeC.body.kinder.some(x => [k1, k2, k3].includes(x.id))
    && listeC.body.kinder.some(x => x.id === kFremd))
check('GEGENPROBE: Die Träger-Ebene von A sieht ihr eigenes Kind',
  (await hole(traeger, `/api/kita/kinder/${k1}`)).status === 200)

// ══ 6b. Die Bereichsleitung ════════════════════════════════════════════════
console.log('\n=== 6b. Die eingeschränkte Träger-Ebene (Bereichsleitung) ===')
r = await hole(bereich, '/api/kita/kinder')
check('Eine Bereichsleitung, zu deren Bereich kein Standort gehört, sieht kein Kind',
  r.status === 200 && r.body.kinder?.length === 0 && r.body.gruppen?.length === 0,
  `HTTP ${r.status}, ${r.body.kinder?.length} Kinder`)
check('… nicht über die Akte, nicht über die Übersicht, nicht übers Buchen',
  (await hole(bereich, `/api/kita/kinder/${k1}`)).status === 404
    && (await hole(bereich, '/api/kita/uebersicht')).body.gruppen?.length === 0
    && (await sende(bereich, '/api/kita/aufenthalt', 'POST', { kindId: k1, aktion: 'kommen' })).status === 404
    && await prisma.kindAufenthalt.count({ where: { kindId: k1 } }) === 0)
r = await sende(bereich, '/api/kita/einstellungen', 'PATCH', { aufbewahrungJahre: 7 })
check('Fristen stellt sie nicht (403, NUR_TRAEGER) — die gelten für das ganze Haus',
  r.status === 403 && r.body.code === 'NUR_TRAEGER'
    && (await prisma.orgSettings.findUnique({ where: { customerId: A } }))?.kitaAufbewahrungJahre !== 7,
  `HTTP ${r.status} ${r.body.code}`)
check('… und weder Zugriffsprotokoll noch Aufräumen',
  (await hole(bereich, `/api/kita/zugriffe?grund=Pruefung%20der%20Sperre&kindId=${k1}`)).status === 403
    && (await sende(bereich, '/api/kita/aufraeumen', 'POST', {})).status === 403
    && (await hole(bereich, '/api/kita/einstellungen')).body.darfAendern === false)

const ortVorher = (await prisma.location.findUnique({ where: { id: A_ORT } })).bereichId
await prisma.location.update({ where: { id: A_ORT }, data: { bereichId: BEREICH } })
check('GEGENPROBE: Gehört der Standort zu ihrem Bereich, sieht sie dessen Kinder',
  (await hole(bereich, `/api/kita/kinder/${k1}`)).status === 200
    && (await hole(bereich, '/api/kita/kinder')).body.kinder?.some(x => x.id === k1))
check('… die Fristen bleiben trotzdem dem uneingeschränkten Träger vorbehalten',
  (await sende(bereich, '/api/kita/einstellungen', 'PATCH', { aufbewahrungJahre: 7 })).status === 403)
await prisma.location.update({ where: { id: A_ORT }, data: { bereichId: ortVorher } })
check('GEGENPROBE: Der uneingeschränkte Träger darf die Fristen stellen',
  (await hole(traeger, '/api/kita/einstellungen')).body.darfAendern === true)

// ══ 7. Die Dienstbindung ═══════════════════════════════════════════════════
console.log('\n=== 7. Die Dienstbindung der Fachkraft ===')
const gruppe = (cookie, zusatz = '') => hole(cookie, `/api/kita/gruppe${zusatz}`)

r = await gruppe(f1)
check('Ohne Dienst heute: zu (kein_dienst), Notausgang NICHT möglich',
  r.status === 403 && r.body.grund === 'kein_dienst' && r.body.notausgangMoeglich === false,
  `HTTP ${r.status} ${r.body.grund}`)
check('GEGENPROBE: Der Notausgang öffnet ohne Dienst nichts',
  (await gruppe(f1, '?notausgang=1')).status === 403)
check('… und ohne Dienst lässt sich nicht durchprobieren, welche Kinder es gibt',
  (await hole(f1, `/api/kita/kinder/${k1}/kontakte`)).status === 403
    && (await hole(f1, '/api/kita/kinder/gibt-es-nicht/kontakte')).status === 403)

const dienst = await prisma.scheduleEntry.create({
  data: { employeeId: F1, shiftId: schicht.id, date: tag, locationId: A_ORT, gruppe: g1.id, ...dienstUmJetzt(jetzt) },
})
r = await gruppe(f1)
check('Dienst geplant, aber nicht eingestempelt: zu — Notausgang möglich',
  r.status === 403 && r.body.grund === 'nicht_eingestempelt' && r.body.notausgangMoeglich === true,
  `HTTP ${r.status} ${r.body.grund}`)
check('Auch Buchen geht nicht, solange die Liste zu ist',
  (await sende(f1, '/api/kita/aufenthalt', 'POST', { kindId: k1, aktion: 'kommen' })).status === 403
    && await prisma.kindAufenthalt.count({ where: { kindId: k1 } }) === 0)

const notVorher = await prisma.kitaZugriff.count({ where: { userId: U1, art: 'notausgang' } })
r = await gruppe(f1, '?notausgang=1')
check('Der Notausgang öffnet die Liste ausdrücklich',
  r.status === 200 && r.body.weg === 'notausgang' && r.body.gruppe?.id === g1.id,
  `HTTP ${r.status} ${r.body.weg}`)
check('… und steht als eigener Eintrag im Zugriffsprotokoll',
  await prisma.kitaZugriff.count({ where: { userId: U1, art: 'notausgang' } }) === notVorher + 1)

await prisma.timeLog.create({
  data: { employeeId: F1, date: tag, clockIn: jetzt, clockInAt: new Date(), locationId: A_ORT },
})
const listeVorher = await prisma.kitaZugriff.count({ where: { userId: U1, art: 'liste' } })
r = await gruppe(f1)
check('Eingestempelt im Dienst: Die Liste der eigenen Gruppe ist offen',
  r.status === 200 && r.body.weg === 'dienst' && r.body.gruppe?.id === g1.id,
  `HTTP ${r.status} ${r.body.weg} ${r.body.gruppe?.name}`)
check('Sie enthält die Kinder der Gruppe 1',
  r.body.kinder?.some(x => x.id === k1) && r.body.kinder?.some(x => x.id === k2))
check('GEGENPROBE: Das Kind der Gruppe 2 steht NICHT darin',
  r.status === 200 && !r.body.kinder.some(x => x.id === k3))
check('Das Öffnen steht im Zugriffsprotokoll (liste)',
  await prisma.kitaZugriff.count({ where: { userId: U1, art: 'liste' } }) === listeVorher + 1)
const mia = r.body.kinder?.find(x => x.id === k1)
check('Die Liste zeigt den Hinweis und wer heute abholen darf',
  mia?.hinweis === HINWEIS && mia.abholer?.some(a => a.name === 'Gerda Prüfoma')
    && mia.abholer?.some(a => a.name === 'Aylin Prüfmutter' && a.sorgeberechtigt))
check('… aber KEINE Telefonnummer',
  !nummerIn(JSON.stringify(r.body)))

r = await gruppe(f1, `?unitId=${g2.id}`)
check('Eine mitgeschickte fremde Gruppe wird für die Fachkraft nicht beachtet',
  r.status === 200 && r.body.gruppe?.id === g1.id && !r.body.kinder.some(x => x.id === k3))

await prisma.scheduleEntry.update({ where: { id: dienst.id }, data: { gruppe: g1.name } })
check('Steht im Dienst der NAME der Gruppe statt der Kennung, öffnet sie trotzdem',
  (await gruppe(f1)).body.gruppe?.id === g1.id)
await prisma.scheduleEntry.update({ where: { id: dienst.id }, data: { gruppe: null } })
r = await gruppe(f1)
check('Dienst ohne Gruppe: zu (keine_gruppe) — auch der Notausgang hilft nicht',
  r.status === 403 && r.body.grund === 'keine_gruppe'
    && (await gruppe(f1, '?notausgang=1')).status === 403, `HTTP ${r.status} ${r.body.grund}`)
await prisma.employee.update({ where: { id: F1 }, data: { gruppe: g1.name } })
check('… dann gilt die Stammgruppe der Person',
  (await gruppe(f1)).body.gruppe?.id === g1.id)
await prisma.employee.update({ where: { id: F1 }, data: { gruppe: null } })

await prisma.scheduleEntry.update({ where: { id: dienst.id }, data: { gruppe: g1.id, ...dienstOhneJetzt(jetzt) } })
r = await gruppe(f1)
check('Außerhalb der Dienstzeit: zu (ausserhalb) — obwohl eingestempelt',
  r.status === 403 && r.body.grund === 'ausserhalb' && r.body.notausgangMoeglich === false,
  `HTTP ${r.status} ${r.body.grund}`)
check('GEGENPROBE: Der Notausgang öffnet außerhalb der Dienstzeit nichts',
  (await gruppe(f1, '?notausgang=1')).status === 403)
await prisma.scheduleEntry.update({ where: { id: dienst.id }, data: dienstUmJetzt(jetzt) })
check('Zurück in der Dienstzeit ist die Liste wieder offen',
  (await gruppe(f1)).status === 200)

// Die zweite Fachkraft: Dienst in Gruppe 2, eingestempelt.
await prisma.scheduleEntry.create({
  data: { employeeId: F2, shiftId: schicht.id, date: tag, locationId: A_ORT, gruppe: g2.id, ...dienstUmJetzt(jetzt) },
})
await prisma.timeLog.create({
  data: { employeeId: F2, date: tag, clockIn: jetzt, clockInAt: new Date(), locationId: A_ORT },
})
r = await gruppe(f2)
check('Die Kollegin in Gruppe 2 sieht ihre Gruppe — und kein Kind der Gruppe 1',
  r.status === 200 && r.body.gruppe?.id === g2.id && r.body.kinder.some(x => x.id === k3)
    && !r.body.kinder.some(x => x.id === k1 || x.id === k2))

check('Fachkräfte kommen nicht an die Seiten der Leitung',
  (await hole(f1, '/api/kita/kinder')).status === 403
    && (await hole(f1, '/api/kita/uebersicht')).status === 403
    && (await hole(f1, `/api/kita/kinder/${k1}`)).status === 403
    && (await hole(f1, `/api/kita/kinder/${k1}/auskunft`)).status === 403
    && (await hole(f1, '/api/kita/einstellungen')).status === 403
    && (await hole(f1, '/api/kita/zugriffe?grund=Pruefung%20der%20Sperre&kindId=' + k1)).status === 403)

// ══ 8. Kommen und Gehen ════════════════════════════════════════════════════
console.log('\n=== 8. Kommen und Gehen ===')
const buche = (cookie, daten) => sende(cookie, '/api/kita/aufenthalt', 'POST', daten)
const aufenthalte = kindId => prisma.kindAufenthalt.findMany({ where: { kindId, datum: tag }, orderBy: { kommen: 'asc' } })

r = await buche(f1, { kindId: k1, aktion: 'kommen' })
check('Die Fachkraft meldet ein Kind ihrer Gruppe an (201)', r.status === 201, `HTTP ${r.status}`)
r = await buche(f1, { kindId: k1, aktion: 'kommen' })
check('Zweimal Kommen ist einmal Kommen (schonSo, kein Fehler)',
  r.status === 200 && r.body.schonSo === true && (await aufenthalte(k1)).length === 1,
  `HTTP ${r.status}, ${(await aufenthalte(k1)).length} Aufenthalt(e)`)

const gleichzeitig = await Promise.all(
  Array.from({ length: 6 }, (_, i) => buche(i % 2 ? f1 : leitung, { kindId: k2, aktion: 'kommen' })))
check('Sechsmal gleichzeitig angetippt: genau EIN Aufenthalt',
  (await aufenthalte(k2)).length === 1
    && gleichzeitig.filter(x => x.status === 201).length === 1
    && gleichzeitig.every(x => x.status === 201 || (x.status === 200 && x.body.schonSo)),
  `${(await aufenthalte(k2)).length} Aufenthalt(e); Antworten: ${gleichzeitig.map(x => x.status).join(' ')}`)

const kSperre = (await neuesKind(leitung, 'Sperre')).body.kind?.id
const gesperrt = await wartetAufSperre(`kita-aufenthalt:${kSperre}`,
  () => buche(leitung, { kindId: kSperre, aktion: 'kommen' }))
check('Das Buchen WARTET, solange ein anderer dasselbe Kind bucht — die Sperre ist wirklich da',
  gesperrt.wartete && gesperrt.antwort.status === 201 && (await aufenthalte(kSperre)).length === 1,
  `gewartet: ${gesperrt.wartete}, danach HTTP ${gesperrt.antwort.status}`)

r = await buche(f1, { kindId: k3, aktion: 'kommen' })
check('Ein Kind der fremden Gruppe lässt sich nicht buchen (403, fremde_gruppe)',
  r.status === 403 && r.body.grund === 'fremde_gruppe' && (await aufenthalte(k3)).length === 0,
  `HTTP ${r.status} ${r.body.grund}`)
check('GEGENPROBE: Die Kollegin der Gruppe 2 bucht dasselbe Kind (201)',
  (await buche(f2, { kindId: k3, aktion: 'kommen' })).status === 201)
check('Die Fachkraft kommt auch nicht an die Kontakte des fremden Kindes',
  (await hole(f1, `/api/kita/kinder/${k3}/kontakte`)).status === 403)

check('Eine Uhrzeit in der Zukunft wird abgewiesen',
  min(jetzt) >= 1438
    || (await buche(leitung, { kindId: k3, aktion: 'gehen', uhrzeit: uhr(min(jetzt) + 2) })).status === 400)
check('Unsinn als Uhrzeit wird abgewiesen',
  (await buche(leitung, { kindId: k3, aktion: 'gehen', uhrzeit: '25:99' })).status === 400)
const k1kommen = (await aufenthalte(k1))[0].kommen
check('Ein Gehen VOR dem Kommen wird abgewiesen',
  min(k1kommen) === 0
    || (await buche(f1, { kindId: k1, aktion: 'gehen', uhrzeit: uhr(min(k1kommen) - 1) })).status === 409)

// Abholen
const kontakteVorher = await prisma.kitaZugriff.count({ where: { userId: U1, art: 'kontakte', kindId: k1 } })
r = await hole(f1, `/api/kita/kinder/${k1}/kontakte`)
check('Die Fachkraft öffnet die Kontakte EINES Kindes — dort stehen die Nummern',
  r.status === 200 && r.body.kontakte?.some(c => c.telefon === TEL_MUTTER && c.notfallkontakt))
check('… und genau dieser Abruf steht mit dem Kind im Protokoll',
  await prisma.kitaZugriff.count({ where: { userId: U1, art: 'kontakte', kindId: k1 } }) === kontakteVorher + 1)

r = await buche(f1, { kindId: k1, aktion: 'gehen', abgeholtVonKontaktId: nachbar })
check('Der Kontakt eines ANDEREN Kindes kann nicht abholen (409)',
  r.status === 409 && r.body.grund === 'nicht_abholberechtigt', `HTTP ${r.status} ${r.body.grund}`)
r = await buche(f1, { kindId: k1, aktion: 'gehen', abgeholtVonKontaktId: oma })
check('Die Großmutter mit Vollmacht holt ab (200)', r.status === 200, `HTTP ${r.status}`)
r = await gruppe(f1)
check('In der Liste steht, wer abgeholt hat — und das Kind als gegangen',
  r.body.kinder?.find(x => x.id === k1)?.stand === 'gegangen'
    && r.body.kinder.find(x => x.id === k1).aufenthalte[0].abgeholtVon === 'Gerda Prüfoma')
check('Zweimal Gehen ist einmal Gehen',
  (await buche(f1, { kindId: k1, aktion: 'gehen' })).body.schonSo === true
    && (await aufenthalte(k1)).length === 1)

await sende(leitung, `/api/kita/kontakte/${nachbar}`, 'PATCH', { aktion: 'widerrufen' })
r = await buche(f1, { kindId: k2, aktion: 'gehen', abgeholtVonKontaktId: nachbar })
check('Nach dem Widerruf kann der Nachbar NICHT mehr abholen — sofort',
  r.status === 409 && r.body.grund === 'nicht_abholberechtigt'
    && (await aufenthalte(k2))[0].gehen === null, `HTTP ${r.status} ${r.body.grund}`)
check('… und steht nicht mehr in der Liste der Abholberechtigten',
  !(await gruppe(f1)).body.kinder.find(x => x.id === k2).abholer.some(a => a.id === nachbar))
check('Der Widerruf ist endgültig: bestätigen geht nicht mehr',
  (await sende(leitung, `/api/kita/kontakte/${nachbar}`, 'PATCH', { aktion: 'bestaetigen' })).status === 409)

// Zurücknehmen
r = await buche(f1, { kindId: k1, aktion: 'zuruecknehmen' })
check('Die eigene letzte Buchung lässt sich zurücknehmen: Das Kind ist wieder da',
  r.status === 200 && r.body.zurueckgenommen === 'gehen' && (await aufenthalte(k1))[0].gehen === null
    && (await aufenthalte(k1))[0].abgeholtVonKontaktId === null, `HTTP ${r.status}`)
check('Die Buchung eines anderen lässt sich NICHT zurücknehmen',
  (await buche(leitung, { kindId: k1, aktion: 'zuruecknehmen' })).status === 409
    && (await aufenthalte(k1)).length === 1)
await prisma.kindAufenthalt.updateMany({
  where: { kindId: k1, datum: tag }, data: { createdAt: new Date(Date.now() - 11 * 60000) },
})
r = await buche(f1, { kindId: k1, aktion: 'zuruecknehmen' })
check('Nach zehn Minuten ist es zu spät — dann berichtigt nur die Leitung',
  r.status === 409 && r.body.grund === 'zu_spaet' && (await aufenthalte(k1)).length === 1,
  `HTTP ${r.status} ${r.body.grund}`)

// Durchzählen
r = await gruppe(f1)
const da = r.body.zahlen.da
check('Die Zahl der Anwesenden stimmt mit der Liste überein',
  da === r.body.kinder.filter(x => x.stand === 'da').length && da >= 2, `${da} da`)
r = await sende(f1, '/api/kita/gruppe/bestaetigen', 'POST', { anwesend: da + 1 })
check('Eine Zahl, die nicht zur Liste passt, wird nicht bestätigt (409)',
  r.status === 409 && r.body.grund === 'liste_geaendert' && r.body.anwesend === da,
  `HTTP ${r.status}, Server zählt ${r.body.anwesend}`)
r = await sende(f1, '/api/kita/gruppe/bestaetigen', 'POST', { anwesend: da })
const bestaetigung = await prisma.kitaGruppenbestaetigung.findFirst({ where: { unitId: g1.id, datum: tag } })
check('Mit der richtigen Zahl wird die Gruppe bestätigt und festgehalten',
  r.status === 200 && bestaetigung?.anwesend === da && bestaetigung.bestaetigtVon === U1)

// ══ 9. Abmelden ════════════════════════════════════════════════════════════
console.log('\n=== 9. Abmeldungen ===')
const melde = (cookie, daten) => sende(cookie, '/api/kita/abwesenheit', 'POST', daten)
const k8 = (await neuesKind(leitung, 'Emil')).body.kind?.id
r = await melde(f1, { kindId: k8, von: tag, bis: tagPlus(tag, 2), grund: 'Fieber seit gestern' })
const abw = r.body.abwesenheit?.id
check('Die Fachkraft meldet ein Kind ihrer Gruppe ab (201)', r.status === 201 && !!abw, `HTTP ${r.status}`)
const rohAbw = await prisma.kindAbwesenheit.findUnique({ where: { id: abw } })
check('Der Grund steht verschlüsselt in der Datenbank',
  rohAbw.grundVerschluesselt?.startsWith('k1.') && !rohAbw.grundVerschluesselt.includes('Fieber'))
r = await gruppe(f1)
const emil = r.body.kinder.find(x => x.id === k8)
check('In der Liste steht das Kind als abgemeldet, mit Grund',
  emil?.stand === 'abgemeldet' && emil.abgemeldet?.grund === 'Fieber seit gestern')
check('Ohne Grund geht es genauso — er ist freiwillig',
  (await melde(f1, { kindId: k2, von: tagPlus(tag, 5) })).status === 201)
check('Rückwirkend abmelden kann die Fachkraft nicht (403)',
  (await melde(f1, { kindId: k8, von: tagPlus(tag, -3), bis: tagPlus(tag, -2) })).status === 403)
check('GEGENPROBE: Die Leitung kann es (201)',
  (await melde(leitung, { kindId: k8, von: tagPlus(tag, -3), bis: tagPlus(tag, -2) })).status === 201)
check('Ein Kind der fremden Gruppe kann die Fachkraft nicht abmelden (403)',
  (await melde(f1, { kindId: k3, von: tag })).status === 403)
check('Ein Ende vor dem Anfang wird abgewiesen',
  (await melde(leitung, { kindId: k8, von: tag, bis: tagPlus(tag, -1) })).status === 400)

await buche(f1, { kindId: k8, aktion: 'kommen' })
check('Steht das abgemeldete Kind doch in der Tür, gilt: da — die Wirklichkeit schlägt die Meldung',
  (await gruppe(f1)).body.kinder.find(x => x.id === k8)?.stand === 'da')
check('Die Kollegin der anderen Gruppe kann die Abmeldung nicht zurücknehmen (403)',
  (await loesche(f2, `/api/kita/abwesenheit/${abw}`)).status === 403
    && !!(await prisma.kindAbwesenheit.findUnique({ where: { id: abw } })))
check('Die Fachkraft der Gruppe nimmt sie zurück (200)',
  (await loesche(f1, `/api/kita/abwesenheit/${abw}`)).status === 200
    && !(await prisma.kindAbwesenheit.findUnique({ where: { id: abw } })))

// Betreuungszeiten: ein Kind, das heute keinen Tag hat, wird nicht erwartet.
const wochentag = (() => { const w = new Date(`${tag}T00:00:00Z`).getUTCDay(); return w === 0 ? 7 : w })()
const k9 = (await neuesKind(leitung, 'Ole')).body.kind?.id
const erwartetVorher = (await gruppe(f1)).body.zahlen.erwartet
await sende(leitung, `/api/kita/kinder/${k9}`, 'PATCH', {
  zeiten: [{ wochentag: wochentag === 7 ? 1 : wochentag + 1, von: '08:00', bis: '14:00' }],
})
r = await gruppe(f1)
check('Ein Kind ohne Betreuungstag heute zählt nicht als erwartet',
  r.body.kinder.find(x => x.id === k9)?.vereinbart === false
    && r.body.zahlen.erwartet === erwartetVorher - 1,
  `erwartet vorher ${erwartetVorher}, jetzt ${r.body.zahlen.erwartet}`)
await sende(leitung, `/api/kita/kinder/${k9}`, 'PATCH', {
  zeiten: [{ wochentag, von: '08:00', bis: '14:00' }],
})
r = await gruppe(f1)
check('GEGENPROBE: Mit Betreuungstag heute zählt es wieder',
  r.body.kinder.find(x => x.id === k9)?.vereinbart === true
    && r.body.zahlen.erwartet === erwartetVorher
    && r.body.kinder.find(x => x.id === k9).betreuung?.bis === '14:00')
check('Eine Betreuungszeit, die vor ihrem Beginn endet, wird abgewiesen',
  (await sende(leitung, `/api/kita/kinder/${k9}`, 'PATCH', {
    zeiten: [{ wochentag: 1, von: '14:00', bis: '08:00' }],
  })).status === 400)

// Gruppenwechsel
await sende(leitung, `/api/kita/kinder/${k9}`, 'PATCH', { gruppe: { unitId: g2.id, ab: tagPlus(tag, 1) } })
const verlauf = (await hole(leitung, `/api/kita/kinder/${k9}`)).body.verlauf
check('Ein Gruppenwechsel ab morgen lässt das Kind heute in der alten Gruppe',
  verlauf?.length === 2 && verlauf[0].unitId === g1.id && verlauf[0].bis === tag
    && verlauf[1].unitId === g2.id && verlauf[1].von === tagPlus(tag, 1)
    && (await gruppe(f1)).body.kinder.some(x => x.id === k9),
  JSON.stringify(verlauf?.map(v => [v.name, v.von, v.bis])))
await sende(leitung, `/api/kita/kinder/${k9}`, 'PATCH', { gruppe: { unitId: g2.id, ab: tag } })
check('Ab heute gewechselt: Es steht in der neuen Liste und nicht mehr in der alten',
  !(await gruppe(f1)).body.kinder.some(x => x.id === k9)
    && (await gruppe(f2)).body.kinder.some(x => x.id === k9))

// ══ 10. Berichtigen durch die Leitung ══════════════════════════════════════
console.log('\n=== 10. Berichtigen ===')
const a1 = (await aufenthalte(k1))[0]
check('Ohne Begründung berichtigt auch die Leitung nichts (400)',
  (await sende(leitung, `/api/kita/aufenthalt/${a1.id}`, 'PATCH', { kommen: '00:00' })).status === 400
    && (await aufenthalte(k1))[0].kommen === a1.kommen)
check('Die Fachkraft kann gar nicht berichtigen (403)',
  (await sende(f1, `/api/kita/aufenthalt/${a1.id}`, 'PATCH', { kommen: '00:00', grund: 'Tippfehler' })).status === 403)
r = await sende(leitung, `/api/kita/aufenthalt/${a1.id}`, 'PATCH', { kommen: '00:00', grund: 'Kind stand schon früher im Flur' })
const berichtigung = await prisma.auditLog.findFirst({
  where: { entityType: 'KindAufenthalt', entityId: a1.id, createdAt: { gte: START } },
})
check('Mit Begründung wird berichtigt — und vorher, jetzt und Grund stehen im Protokoll',
  r.status === 200 && (await aufenthalte(k1))[0].kommen === '00:00'
    && berichtigung?.details?.vorher?.kommen === a1.kommen
    && berichtigung.details.jetzt?.kommen === '00:00'
    && berichtigung.details.grund === 'Kind stand schon früher im Flur')
check('Der fremde Träger kann den Aufenthalt nicht berichtigen (404)',
  (await sende(fremd, `/api/kita/aufenthalt/${a1.id}`, 'PATCH', { kommen: '00:01', grund: 'fremder Zugriff' })).status === 404)

check('Ein Kind mit Aufenthalt lässt sich nicht löschen (409) — nur beenden',
  (await loesche(leitung, `/api/kita/kinder/${k1}`)).status === 409
    && !!(await prisma.kind.findUnique({ where: { id: k1 } })))
const irrtum = (await neuesKind(leitung, 'Irrtum')).body.kind?.id
await kontakt(irrtum, { name: 'Prüf Irrtumskontakt', sorgeberechtigt: true })
check('GEGENPROBE: Ein irrtümlich angelegtes Kind ohne Aufenthalt verschwindet restlos',
  (await loesche(leitung, `/api/kita/kinder/${irrtum}`)).status === 200
    && !(await prisma.kind.findUnique({ where: { id: irrtum } }))
    && await prisma.kindKontakt.count({ where: { kindId: irrtum } }) === 0
    && await prisma.kindGruppe.count({ where: { kindId: irrtum } }) === 0)

await buche(leitung, { kindId: k1, aktion: 'gehen', abgeholtVonKontaktId: oma })
check('Ein Kontakt, der schon abgeholt hat, lässt sich nur widerrufen, nicht löschen (409)',
  (await loesche(leitung, `/api/kita/kontakte/${oma}`)).status === 409
    && !!(await prisma.kindKontakt.findUnique({ where: { id: oma } })))
check('GEGENPROBE: Ein Kontakt, der nie abgeholt hat, lässt sich löschen',
  (await loesche(leitung, `/api/kita/kontakte/${nachbar}`)).status === 200)

// ══ 11. Fristen: Zahlen bleiben, Namen gehen ═══════════════════════════════
console.log('\n=== 11. Aufbewahrung und Aufräumen ===')
const ALT = `${JAHR - 7}-03-04`     // frei: (Jahr-7)+5 liegt vor diesem Jahr
const ALT2 = `${JAHR - 7}-03-05`
const JUNG = `${JAHR - 5}-01-04`    // NICHT frei: aufzubewahren bis Ende dieses Jahres
/*
 * §306 Ein alter Aufenthalt ist ein BESTÄTIGTER — so legt ihn die Buchung
 * einer Fachkraft an. Ohne `bestaetigtAm` gälte die Zeile als bloße Meldung
 * der Eltern: nie gezählt, nach der Protokollfrist gelöscht. (Genau so fiel
 * diese Prüfung mit Stufe 2 um — ihre Hilfsdaten waren halbe Zeilen.)
 */
const alt = (kindId, datum, kommen, gehen) => prisma.kindAufenthalt.create({
  data: {
    kindId, customerId: A, locationId: A_ORT, unitId: g1.id, datum, kommen, gehen,
    kommenQuelle: 'fachkraft', kommenVon: U1, gehenQuelle: 'fachkraft', gehenVon: U1,
    bestaetigtVon: U1, bestaetigtAm: new Date(),
  },
})
/** Eine Meldung der Eltern, die nie jemand bestätigt hat. */
const nurGemeldet = (kindId, datum, kommen = '08:00') => prisma.kindAufenthalt.create({
  data: {
    kindId, customerId: A, locationId: A_ORT, unitId: g1.id, datum, kommen,
    kommenQuelle: 'eltern', kommenVon: elternKonto.id,
  },
})
await alt(k1, ALT, '08:00', '12:00')
await alt(k1, ALT, '13:00', '15:00')
await alt(k2, ALT, '08:00', '14:00')
const jung = await alt(k1, JUNG, '08:00', '12:00')
await prisma.kindAbwesenheit.create({ data: { kindId: k1, customerId: A, von: ALT2, bis: ALT2, gemeldetVon: U1 } })
const jungeAbw = await prisma.kindAbwesenheit.create({ data: { kindId: k1, customerId: A, von: JUNG, bis: JUNG, gemeldetVon: U1 } })
const alteBest = await prisma.kitaGruppenbestaetigung.create({
  data: { customerId: A, locationId: A_ORT, unitId: g1.id, datum: ALT, uhrzeit: '09:00', anwesend: 2, bestaetigtVon: U1 },
})
const alterZugriff = await prisma.kitaZugriff.create({
  data: { customerId: A, userId: U1, art: 'liste', unitId: g1.id, am: new Date(Date.now() - 200 * 86400000) },
})
const jungeZugriffe = await prisma.kitaZugriff.count({ where: { customerId: A, id: { not: alterZugriff.id } } })

// Beendete Kinder
const beendet = async (vorname, tageHer) => {
  const id = (await neuesKind(leitung, vorname, {
    betreuungBis: tagPlus(tag, -tageHer), hinweis: 'Trägt eine Brille',
  })).body.kind.id
  const c = (await kontakt(id, { name: `Prüf Elternteil ${vorname}`, telefon: '030 5550199', sorgeberechtigt: true })).body.kontakt.id
  return { id, kontakt: c }
}
const lange = await beendet('Langeweg', 40)         // ohne Aufenthalt → verschwindet ganz
const kurz = await beendet('Kurzweg', 10)           // noch im Nachlauf → Kontakt bleibt
const mitRest = await beendet('Mitrest', 40)        // hat noch Aufzubewahrendes → bleibt
await prisma.kindAufenthalt.create({
  data: {
    kindId: mitRest.id, customerId: A, locationId: A_ORT, unitId: g1.id,
    datum: tagPlus(tag, -60), kommen: '08:00', gehen: '13:00',
    kommenQuelle: 'fachkraft', kommenVon: U1, gehenQuelle: 'fachkraft', gehenVon: U1,
    bestaetigtVon: U1, bestaetigtAm: new Date(),
    abgeholtVonKontaktId: mitRest.kontakt,
  },
})
const restAbw = await prisma.kindAbwesenheit.create({
  data: { kindId: mitRest.id, customerId: A, von: tagPlus(tag, -70), bis: tagPlus(tag, -68), gemeldetVon: U1,
    grundVerschluesselt: rohAbw.grundVerschluesselt },
})

/*
 * §309 Was nie bestätigt wurde, zählt nicht — und bleibt nicht fünf Jahre.
 *
 *   am alten Tag (ALT)      eine Meldung der Eltern für k3, 08:00, offen.
 *                           Zählte sie mit, stünden unten 3 Kinder statt 2.
 *   vor 100 Tagen           außerhalb der Protokollfrist (90) → geht
 *   vor 10 Tagen            innerhalb → bleibt
 *
 * Und die Meldungen „nicht erschienen": eine von vor 100 Tagen, eine von
 * vor 10.
 */
await nurGemeldet(k3, ALT)
const meldungAlt = await nurGemeldet(k2, tagPlus(tag, -100))
const meldungJung = await nurGemeldet(k2, tagPlus(tag, -10))
const fehltAlt = await prisma.kindMeldung.create({
  data: { kindId: k1, customerId: A, datum: tagPlus(tag, -100), art: 'nicht_erschienen' },
})
const fehltJung = await prisma.kindMeldung.create({
  data: { kindId: k1, customerId: A, datum: tagPlus(tag, -10), art: 'nicht_erschienen', antwort: 'spaeter', antwortVon: elternKonto.id, antwortAm: new Date() },
})

check('Die Standortleitung kann das Aufräumen nicht auslösen (403) — das ist Sache des Trägers',
  (await sende(leitung, '/api/kita/aufraeumen', 'POST', {})).status === 403)
r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
const b1 = r.body.bericht ?? {}
check('Der Träger räumt auf — der Bericht nennt Zahlen',
  r.status === 200 && b1.stichtag === `${JAHR - 6}-12-31`
    && b1.aufenthalteAnonymisiert === 3 && b1.belegungstage === 1
    && b1.abmeldungenGeloescht === 1 && b1.bestaetigungenEntkoppelt === 1
    && b1.zugriffeGeloescht === 1,
  JSON.stringify(b1))
check('§309 Der Bericht nennt auch: 2 unbestätigte Elternmeldungen und 1 Meldung „nicht erschienen" gelöscht',
  b1.elternmeldungenGeloescht === 2 && b1.meldungenGeloescht === 1,
  JSON.stringify(b1))
check('… die alte unbestätigte Meldung ist weg, die von vor zehn Tagen steht noch',
  !(await prisma.kindAufenthalt.findUnique({ where: { id: meldungAlt.id } }))
    && !!(await prisma.kindAufenthalt.findUnique({ where: { id: meldungJung.id } })))
check('… die Meldung „nicht erschienen" von vor 100 Tagen ist weg, die junge mit der Antwort steht noch',
  !(await prisma.kindMeldung.findUnique({ where: { id: fehltAlt.id } }))
    && (await prisma.kindMeldung.findUnique({ where: { id: fehltJung.id } }))?.antwort === 'spaeter')
check('… und der Eltern-Zugang mit Kind ist NICHT aufgeräumt worden',
  b1.elternkontenEntfernt === 0
    && !!(await prisma.user.findUnique({ where: { id: elternKonto.id } })))
check('Ein mitgeschickter Stichtag wird nicht beachtet',
  (await sende(traeger, '/api/kita/aufraeumen', 'POST', { stichtag: tag, heute: `${JAHR + 20}-01-01` })).body.bericht?.stichtag === `${JAHR - 6}-12-31`
    && !!(await prisma.kindAufenthalt.findUnique({ where: { id: jung.id } })))

const belegung = await prisma.kitaTagesbelegung.findUnique({ where: { unitId_datum: { unitId: g1.id, datum: ALT } } })
check('Die ZAHL bleibt: 2 Kinder, 720 Minuten für diesen Tag',
  belegung?.kinder === 2 && belegung.minuten === 720, JSON.stringify(belegung))
check('§309 … die unbestätigte Meldung desselben Tages steckt NICHT in der Zahl (sonst 3 Kinder)',
  belegung?.kinder === 2
    && await prisma.kindAufenthalt.count({ where: { kindId: k3, datum: ALT } }) === 0,
  JSON.stringify(belegung))
check('Die NAMEN gehen: kein Aufenthalt dieses Tages mehr',
  await prisma.kindAufenthalt.count({ where: { customerId: A, datum: { lte: `${JAHR - 6}-12-31` } } }) === 0)
check('In der Zahl steht nichts, was auf ein Kind zeigt',
  !!belegung && !Object.keys(belegung).some(f => /kind/i.test(f) && f !== 'kinder'))
check('GEGENPROBE: Der Aufenthalt, dessen Frist noch läuft, ist unberührt',
  !!(await prisma.kindAufenthalt.findUnique({ where: { id: jung.id } }))
    && !!(await prisma.kindAbwesenheit.findUnique({ where: { id: jungeAbw.id } })))
check('GEGENPROBE: Die heutigen Aufenthalte sind unberührt',
  (await aufenthalte(k1)).length === 1 && (await aufenthalte(k2)).length === 1)
check('Die alte Bestätigung behält ihre Zahl und verliert die Person',
  (await prisma.kitaGruppenbestaetigung.findUnique({ where: { id: alteBest.id } }))?.bestaetigtVon === ''
    && (await prisma.kitaGruppenbestaetigung.findUnique({ where: { id: alteBest.id } })).anwesend === 2)
check('GEGENPROBE: Die heutige Bestätigung behält die Person',
  (await prisma.kitaGruppenbestaetigung.findUnique({ where: { id: bestaetigung.id } }))?.bestaetigtVon === U1)
check('Der alte Protokolleintrag ist weg, die jungen sind noch da',
  !(await prisma.kitaZugriff.findUnique({ where: { id: alterZugriff.id } }))
    && await prisma.kitaZugriff.count({ where: { customerId: A } }) >= jungeZugriffe)

r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
const nochmal = await prisma.kitaTagesbelegung.findUnique({ where: { unitId_datum: { unitId: g1.id, datum: ALT } } })
check('Ein zweiter Lauf ändert nichts mehr — die Zahl wird nicht verdoppelt',
  r.body.bericht?.aufenthalteAnonymisiert === 0 && nochmal.kinder === 2 && nochmal.minuten === 720,
  JSON.stringify(nochmal))

const lauf = await wartetAufSperre(`kita-aufraeumen:${A}`,
  () => sende(traeger, '/api/kita/aufraeumen', 'POST', {}))
check('Das Aufräumen WARTET, solange ein anderer Lauf desselben Trägers unterwegs ist',
  lauf.wartete && lauf.antwort.status === 200,
  `gewartet: ${lauf.wartete}, danach HTTP ${lauf.antwort.status}`)

await alt(k1, ALT2, '08:00', '10:00')
await Promise.all([1, 2, 3].map(() => sende(traeger, '/api/kita/aufraeumen', 'POST', {})))
const doppelt = await prisma.kitaTagesbelegung.findUnique({ where: { unitId_datum: { unitId: g1.id, datum: ALT2 } } })
check('Drei Läufe gleichzeitig: Die Zahl steht genau einmal da (1 Kind, 120 Minuten)',
  doppelt?.kinder === 1 && doppelt.minuten === 120, JSON.stringify(doppelt))

// Beendete Betreuung
check('Betreuung seit 40 Tagen beendet, nichts mehr aufzubewahren: Das Kind ist restlos weg',
  !(await prisma.kind.findUnique({ where: { id: lange.id } }))
    && await prisma.kindKontakt.count({ where: { kindId: lange.id } }) === 0
    && await prisma.kindGruppe.count({ where: { kindId: lange.id } }) === 0)
const kurzKind = await prisma.kind.findUnique({ where: { id: kurz.id } })
check('GEGENPROBE: Seit 10 Tagen beendet — der Kontakt steht noch (Nachlauf), der Hinweis ist schon weg',
  !!kurzKind && kurzKind.hinweisVerschluesselt === null
    && !!(await prisma.kindKontakt.findUnique({ where: { id: kurz.kontakt } })))
const restKind = await prisma.kind.findUnique({ where: { id: mitRest.id } })
const restAufenthalt = await prisma.kindAufenthalt.findFirst({ where: { kindId: mitRest.id } })
check('Beendet, aber mit Anwesenheit in der Frist: Das Kind bleibt, Kontakte und Hinweis gehen',
  !!restKind && restKind.hinweisVerschluesselt === null
    && await prisma.kindKontakt.count({ where: { kindId: mitRest.id } }) === 0
    && !!restAufenthalt)
check('… der Verweis „abgeholt von" zeigt nicht mehr auf einen gelöschten Kontakt',
  restAufenthalt?.abgeholtVonKontaktId === null)
check('… und der Abwesenheitsgrund ist gelöscht, die Abmeldung selbst steht noch',
  (await prisma.kindAbwesenheit.findUnique({ where: { id: restAbw.id } }))?.grundVerschluesselt === null)
check('GEGENPROBE: Beim betreuten Kind stehen Hinweis und Kontakte unverändert',
  (await prisma.kind.findUnique({ where: { id: k1 } })).hinweisVerschluesselt !== null
    && !!(await prisma.kindKontakt.findUnique({ where: { id: mutter } })))

// Die Frist einstellen
const stelle = (cookie, daten) => sende(cookie, '/api/kita/einstellungen', 'PATCH', daten)
check('Unter fünf Jahre lässt sich die Frist nicht stellen (400)',
  (await stelle(traeger, { aufbewahrungJahre: 3 })).status === 400
    && (await prisma.orgSettings.findUnique({ where: { customerId: A } })).kitaAufbewahrungJahre === 5)
check('Die Standortleitung stellt sie gar nicht (403), sieht sie aber',
  (await stelle(leitung, { aufbewahrungJahre: 7 })).status === 403
    && (await hole(leitung, '/api/kita/einstellungen')).body.aufbewahrungJahre === 5)
check('Der Träger stellt sie auf sieben Jahre',
  (await stelle(traeger, { aufbewahrungJahre: 7 })).status === 200
    && (await hole(traeger, '/api/kita/einstellungen')).body.stichtag === `${JAHR - 8}-12-31`)
const sieben = await alt(k2, `${JAHR - 7}-06-01`, '08:00', '09:00')
await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
check('Mit sieben Jahren bleibt ein Aufenthalt, der mit fünf schon frei wäre',
  !!(await prisma.kindAufenthalt.findUnique({ where: { id: sieben.id } })))
await stelle(traeger, { aufbewahrungJahre: 5 })
await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
check('GEGENPROBE: Zurück auf fünf Jahre wird er anonymisiert',
  !(await prisma.kindAufenthalt.findUnique({ where: { id: sieben.id } })))
check('Das Protokoll lässt sich nicht auf einen Tag oder zehn Jahre stellen',
  (await stelle(traeger, { protokollTage: 1 })).status === 400
    && (await stelle(traeger, { protokollTage: 3650 })).status === 400
    && (await stelle(traeger, { protokollTage: 120 })).status === 200)
await stelle(traeger, { protokollTage: 90 })
check('Der letzte gelungene Lauf ist vermerkt',
  (await hole(leitung, '/api/kita/einstellungen')).body.aufgeraeumtAm === tag)

// ══ 12. Auskunft und Protokoll ═════════════════════════════════════════════
console.log('\n=== 12. Auskunft, Zugriffsprotokoll, Verzeichnis ===')
r = await hole(leitung, `/api/kita/kinder/${k1}/auskunft`)
const bloecke = Object.fromEntries((r.body.bloecke ?? []).map(b => [b.id, b]))
check('Die Auskunft über ein Kind nennt Stammdaten, Kontakte und Anwesenheiten im Klartext',
  r.status === 200 && bloecke.stammdaten?.daten.some(d => d.hinweis === HINWEIS)
    && bloecke.kontakte?.daten.some(d => d.name === 'Aylin Prüfmutter' && d.telefon === TEL_MUTTER)
    && bloecke.anwesenheit?.anzahl >= 2, `Blöcke: ${Object.keys(bloecke).join(', ')}`)
check('Sie nennt die Zugriffe mit Art und Zeitpunkt — aber nicht, WER es war',
  bloecke.zugriffe?.anzahl >= 2
    && bloecke.zugriffe.daten.every(d => Object.keys(d).sort().join() === 'am,art')
    && !JSON.stringify(r.body).includes(U1))
check('Nichts Verschlüsseltes steht roh in der Auskunft',
  !JSON.stringify(r.body).includes('k1.') && !/Verschluesselt/.test(JSON.stringify(r.body)))
check('Sie sagt, bis wann Anwesenheiten schon ohne Namen sind',
  r.body.ohneNamenBis === `${JAHR - 6}-12-31`)

const pfad = `/api/kita/zugriffe?kindId=${k1}`
check('Das Zugriffsprotokoll gibt es nicht ohne Anlass (400)',
  (await hole(traeger, pfad)).status === 400 && (await hole(traeger, pfad + '&grund=kurz')).status === 400)
check('… und nicht für die Standortleitung (403)',
  (await hole(leitung, pfad + '&grund=Beschwerde%20der%20Eltern%20vom%20Montag')).status === 403)
r = await hole(traeger, pfad + '&grund=Beschwerde%20der%20Eltern%20vom%20Montag')
const einsicht = await prisma.auditLog.findFirst({
  where: { entityType: 'KitaZugriffsprotokoll', customerId: A, createdAt: { gte: START } },
})
check('Der Träger liest es mit Anlass — und die Einsicht steht selbst im Protokoll',
  r.status === 200 && r.body.zeilen?.length >= 2
    && r.body.zeilen.some(z => z.wer === 'Prüf Fachkraft Eins' && z.art === 'kontakte')
    && einsicht?.details?.grund === 'Beschwerde der Eltern vom Montag')
check('Ein Zeitraum von mehr als 31 Tagen wird abgewiesen',
  (await hole(traeger, `/api/kita/zugriffe?grund=Pruefung%20der%20Grenze&von=${tagPlus(tag, -40)}&bis=${tag}`)).status === 400)
check('Der Träger bekommt das Protokoll des fremden Kindes nicht (404)',
  (await hole(traeger, `/api/kita/zugriffe?grund=Pruefung%20der%20Grenze&kindId=${kFremd}`)).status === 404)

// Die Seite der Beschäftigten
r = await hole(leitung, `/api/dsgvo/auskunft?employeeId=${F1}`)
const eigene = r.body.bloecke?.find(b => b.id === 'kita_zugriffe')
check('In der Auskunft der Fachkraft stehen ihre Zugriffe — ohne das Kind',
  r.status === 200 && eigene?.anzahl >= 3
    && eigene.daten.every(d => !('kindId' in d) && 'art' in d && 'am' in d),
  `HTTP ${r.status}, ${eigene?.anzahl} Zugriffe`)
const anna = await login('anna.fischer@rheinblick-reha.de')
const annaId = (await hole(anna, '/api/auth/me')).body.user?.employeeId
r = await hole(ohne, `/api/dsgvo/auskunft?employeeId=${annaId}`)
check('GEGENPROBE: Bei einem Betrieb ohne Edition kommt „Kinderdaten" in der Auskunft nicht vor',
  r.status === 200 && !JSON.stringify(r.body).includes('Kinderdaten'), `HTTP ${r.status}`)

const vz = async cookie => (await hole(cookie, '/api/dsgvo/verzeichnis')).body
const mitEdition = await vz(traeger)
const ohneEdition = await vz(ohne)
check('Das Verarbeitungsverzeichnis des Trägers nennt die Kinderdaten',
  mitEdition.verzeichnis?.taetigkeiten?.some(t => t.id === 'kind_anwesenheit' && /§47 Abs\. 2 SGB VIII/.test(t.rechtsgrundlage))
    && mitEdition.verzeichnis.taetigkeiten.some(t => t.id === 'kita_zugriffe')
    && mitEdition.fristen?.offeneFragen?.some(f => f.id === 'kind_anwesenheit'))
check('GEGENPROBE: Das eines Betriebs ohne Edition nennt sie nicht',
  ohneEdition.verzeichnis?.taetigkeiten?.length > 10
    && !ohneEdition.verzeichnis.taetigkeiten.some(t => t.id.startsWith('kind_') || t.id === 'kita_zugriffe')
    && !ohneEdition.fristen.pruefungen.some(f => f.id.startsWith('kind_')))

// ══ 13. Was nie im Protokoll stehen darf ═══════════════════════════════════
console.log('\n=== 13. Keine Namen im allgemeinen Protokoll ===')
const protokoll = await prisma.auditLog.findMany({ where: { customerId: A, createdAt: { gte: START } } })
const text = JSON.stringify(protokoll.map(p => p.details))
const verboten = [NAME, 'Mia', 'Noah', 'Prüfoma', 'Prüfmutter', 'Prüfnachbar', ...NUMMERN, 'Nuss', 'Fieber', 'Brille']
const gefunden = verboten.filter(w => text.includes(w))
check(`In ${protokoll.length} Protokolleinträgen steht kein Name, keine Nummer, kein Hinweis`,
  protokoll.length >= 15 && gefunden.length === 0,
  gefunden.length ? 'gefunden: ' + gefunden.join(', ') : 'Kennungen und Schalter, sonst nichts')

// ══ 14. Das Ende: abschalten, entfernen, Kunde löschen ═════════════════════
console.log('\n=== 14. Abschalten und Entfernen ===')
const entferne = (customerId, bestaetigung) =>
  sende(okun, '/api/okun/kita-edition', 'DELETE', { customerId, bestaetigung })
const nameC = (await prisma.customer.findUnique({ where: { id: C } })).name
const zaehle = async customerId => ({
  kinder: await prisma.kind.count({ where: { customerId } }),
  kontakte: await prisma.kindKontakt.count({ where: { customerId } }),
  aufenthalte: await prisma.kindAufenthalt.count({ where: { customerId } }),
  zugriffe: await prisma.kitaZugriff.count({ where: { customerId } }),
  belegung: await prisma.kitaTagesbelegung.count({ where: { customerId } }),
  // §307/§309 Was mit Stufe 2 dazukam.
  meldungen: await prisma.kindMeldung.count({ where: { customerId } }),
  hausregeln: await prisma.kitaStandort.count({ where: { customerId } }),
  elternkonten: await prisma.user.count({ where: { customerId, role: 'sorgeberechtigt' } }),
  // §311 Was mit Stufe 3 dazukam.
  schilder: await prisma.kitaTuerschild.count({ where: { customerId } }),
  // §316 Was mit Stufe 4 dazukam.
  jahresmeldungen: await prisma.kitaJahresmeldung.count({ where: { customerId } }),
  // §325–§328 Was mit den Stufen 5 und 6 dazukam.
  besetzungstage: await prisma.kitaBesetzungstag.count({ where: { customerId } }),
  notizen: await prisma.kitaGruppenbuchnotiz.count({ where: { customerId } }),
  staende: await prisma.kindBetreuungsstand.count({ where: { customerId } }),
  aktenfelder: await prisma.kitaAktenfeld.count({ where: { customerId } }),
  aktenwerte: await prisma.kindAktenwert.count({ where: { customerId } }),
})

const fremdKontakt = (await sende(fremd, `/api/kita/kinder/${kFremd}/kontakte`, 'POST', {
  name: 'Prüf Fremdkontakt', telefon: '030 5550199', sorgeberechtigt: true,
})).body.kontakt?.id
await sende(fremd, '/api/kita/aufenthalt', 'POST', { kindId: kFremd, aktion: 'kommen' })

/*
 * §309 Was Stufe 2 bei einem Träger hinterlässt — und was davon mitgehen muss:
 *
 *   • eine Meldung „nicht erschienen",
 *   • die Regel, die ein Haus für sich eingestellt hat,
 *   • ein REINER Eltern-Zugang (geht) mit einem Eintrag im Protokoll (bleibt,
 *     ohne seine Adresse),
 *   • und die Leitung, die zugleich Mutter ist: Ihr Konto gehört zum Betrieb
 *     und bleibt — die GEGENPROBE zu „Eltern-Zugänge gehen".
 */
await prisma.kindMeldung.create({
  data: { kindId: kFremd, customerId: C, datum: tag, art: 'nicht_erschienen' },
})
await sende(fremd, '/api/kita/einstellungen', 'PATCH', {
  nichtErschienen: { locationId: C_ORT, karenzMinuten: 45 },
})
const elternC = await prisma.user.create({
  data: { email: MAIL.elternC, name: 'Prüf Eltern C', role: 'sorgeberechtigt', passwordHash: hash, customerId: C },
})
await prisma.kindKontakt.update({ where: { id: fremdKontakt }, data: { userId: elternC.id } })
const spurC = await prisma.auditLog.create({
  data: {
    userId: elternC.id, userEmail: MAIL.elternC, userRole: 'sorgeberechtigt',
    action: 'create', entityType: 'KindKontakt', customerId: C, details: { durch: 'eltern' },
  },
})
const leitungC = await prisma.user.findUnique({ where: { email: 'leitung@kita-sonnenschein.de' } })
const leitungAlsMutter = (await sende(fremd, `/api/kita/kinder/${kFremd}/kontakte`, 'POST', {
  name: 'Prüf Leitung als Mutter', sorgeberechtigt: true,
})).body.kontakt?.id
await prisma.kindKontakt.update({ where: { id: leitungAlsMutter }, data: { userId: leitungC.id } })

/*
 * §311 Und was Stufe 3 hinterlässt: ein Türschild. Es hängt danach noch an
 * der Tür — aber seine Adresse darf nichts mehr öffnen, und in der Datenbank
 * hat es nichts mehr verloren. Je eines bei beiden Trägern: das von C geht
 * mit, das von A ist die Gegenprobe.
 */
const schildC = (await sende(fremd, '/api/kita/tuerschilder', 'POST', {
  locationId: C_ORT, bezeichnung: 'Prüftür Entfernen C',
})).body.schild?.id
const schildA = (await sende(leitung, '/api/kita/tuerschilder', 'POST', {
  locationId: A_ORT, bezeichnung: 'Prüftür Entfernen A',
})).body.schild?.id

/*
 * §316 Und Stufe 4: eine festgehaltene Jahresmeldung. Sie enthält kein Kind —
 * aber sie ist eine Aufzeichnung des Trägers und geht mit ihm.
 */
const stichtagMeldung = `${Number(tag.slice(0, 4)) - 1}-03-01`
const meldungC = (await sende(fremd, '/api/kita/jahresmeldung', 'POST', { locationId: C_ORT, stichtag: stichtagMeldung })).body.meldung?.id
const meldungA = (await sende(leitung, '/api/kita/jahresmeldung', 'POST', { locationId: A_ORT, stichtag: stichtagMeldung })).body.meldung?.id

/*
 * §328 Und was die Stufen 5 und 6 hinterlassen. Bis hierher hatte Abschnitt 14 dafür nichts hinterlegt: Dass
 * das Entfernen diese fünf Tabellen nennt, hielt nur ein Wächter über dem Quelltext fest — nicht, dass es beim
 * RICHTIGEN Träger löscht und beim anderen nichts. Aufgefallen bei den Gegenproben zu §328; es fehlte seit §325.
 * Je eine Zeile bei beiden Trägern: Die von C geht mit, die von A ist die Gegenprobe.
 */
const kindA = (await prisma.kind.findFirst({ where: { customerId: A, nachname: { startsWith: NAME } }, select: { id: true } }))?.id
const hinterlege = async (customerId, locationId, kindId) => {
  await prisma.kitaBesetzungstag.create({ data: { customerId, locationId, datum: ALT_TAG, gruppen: [], gestempelt: false, regel: {} } })
  await prisma.kitaGruppenbuchnotiz.create({ data: { customerId, locationId, unitId: NOTIZ_GRUPPE, datum: ALT_TAG, textVerschluesselt: 'k1.x.x.x', verfasstVon: VON_PRUEFUNG } })
  await prisma.kindBetreuungsstand.create({ data: { kindId, customerId, gueltigBis: ALT_TAG, zeiten: [], abgelegtVon: VON_PRUEFUNG } })
  const feld = await prisma.kitaAktenfeld.create({ data: { customerId, name: FELD_NAME, art: 'text', sichtbarFuer: 'leitung', angelegtVon: VON_PRUEFUNG } })
  await prisma.kindAktenwert.create({ data: { kindId, customerId, feldId: feld.id, wertVerschluesselt: 'k1.x.x.x', eingetragenVon: VON_PRUEFUNG } })
  return feld.id
}
const feldC = await hinterlege(C, C_ORT, kFremd)
const feldA = await hinterlege(A, A_ORT, kindA)

const vorC = await zaehle(C)
const vorA = await zaehle(A)
check('Ausgangslage: Beide Träger haben Kinderdaten',
  vorC.kinder >= 1 && vorC.kontakte >= 1 && vorC.aufenthalte >= 1 && vorA.kinder >= 5 && vorA.belegung >= 2,
  `C: ${JSON.stringify(vorC)} · A: ${JSON.stringify(vorA)}`)
check('§309 Ausgangslage: C hat eine Meldung, eine Hausregel und einen Eltern-Zugang; A hat seinen eigenen',
  vorC.meldungen === 1 && vorC.hausregeln === 1 && vorC.elternkonten === 1 && vorA.elternkonten === 1,
  `C: ${JSON.stringify(vorC)} · A: ${JSON.stringify(vorA)}`)
check('§316 Ausgangslage: Beide Träger haben je eine festgehaltene Jahresmeldung',
  !!meldungC && !!meldungA && vorC.jahresmeldungen === 1 && vorA.jahresmeldungen === 1,
  `C: ${vorC.jahresmeldungen} · A: ${vorA.jahresmeldungen}`)
check('§325–§328 Ausgangslage: Beide Träger haben einen festgeschriebenen Tag, eine Notiz im Gruppenbuch, eine frühere Betreuungszeit, ein eigenes Feld und einen Eintrag darin',
  [vorC, vorA].every(v => v.besetzungstage >= 1 && v.notizen >= 1 && v.staende >= 1 && v.aktenfelder >= 1 && v.aktenwerte >= 1),
  `C: ${JSON.stringify(vorC)} · A: ${JSON.stringify(vorA)}`)
check('§311 Ausgangslage: Beide Träger haben je ein Türschild',
  !!schildC && !!schildA && vorC.schilder === 1 && vorA.schilder === 1,
  `C: ${vorC.schilder} · A: ${vorA.schilder}`)

const standOkun = await hole(okun, '/api/okun/kita-edition')
check('OKUN sieht je Kunde die ZAHL der Kinder — und sonst nichts über sie',
  standOkun.body.kunden?.find(k => k.id === C)?.kinder === vorC.kinder
    && !JSON.stringify(standOkun.body).includes(NAME) && !JSON.stringify(standOkun.body).includes('Fremd'),
  `C: ${standOkun.body.kunden?.find(k => k.id === C)?.kinder} Kinder`)

r = await entferne(C, nameC)
check('Bei eingeschalteter Edition entfernt OKUN nichts (409)',
  r.status === 409 && r.body.code === 'EDITION_AKTIV' && (await zaehle(C)).kinder === vorC.kinder,
  `HTTP ${r.status} ${r.body.code}`)
check('Die Leitung des Kunden kommt an diesen Weg gar nicht (403)',
  (await sende(fremd, '/api/okun/kita-edition', 'DELETE', { customerId: C, bestaetigung: nameC })).status === 403)

r = await schalte(C, false)
check('Beim Abschalten sagt die Antwort, wie viele Kinder zurückbleiben',
  r.status === 200 && r.body.verbleibend?.kinder === vorC.kinder, JSON.stringify(r.body.verbleibend))
check('Abgeschaltet heißt: zu — die Daten liegen aber noch da',
  (await hole(fremd, '/api/kita/kinder')).status === 403 && (await zaehle(C)).kinder === vorC.kinder)
r = await entferne(C, 'irgendein anderer Name')
check('Ohne den ausgeschriebenen Namen des Kunden wird nichts entfernt (400)',
  r.status === 400 && (await zaehle(C)).kinder === vorC.kinder, `HTTP ${r.status}`)
r = await entferne(C, nameC)
const nachC = await zaehle(C)
check('Mit Namen entfernt OKUN die Kinderdaten dieses Kunden restlos',
  r.status === 200 && r.body.entfernt?.Kind === vorC.kinder
    && Object.values(nachC).every(n => n === 0),
  `entfernt: ${JSON.stringify(r.body.entfernt)}`)
check('Die Antwort nennt Zahlen — keinen Namen, keine Nummer',
  !JSON.stringify(r.body).includes('Fremd') && !nummerIn(JSON.stringify(r.body)))
check('§309 Mitgegangen sind auch: die Meldung, die Hausregel und der reine Eltern-Zugang',
  r.body.entfernt?.KindMeldung === 1 && r.body.entfernt?.KitaStandort === 1
    && r.body.entfernt?.Elternzugang === 1
    && !(await prisma.user.findUnique({ where: { id: elternC.id } })),
  JSON.stringify(r.body.entfernt))
check('§311 Mitgegangen ist auch das Türschild von C — das von A hängt weiter',
  r.body.entfernt?.KitaTuerschild === 1
    && !(await prisma.kitaTuerschild.findUnique({ where: { id: schildC } }))
    && (await prisma.kitaTuerschild.findUnique({ where: { id: schildA } }))?.aktiv === true,
  JSON.stringify(r.body.entfernt?.KitaTuerschild))
check('§316 Mitgegangen ist auch die Jahresmeldung von C — die von A steht unverändert',
  r.body.entfernt?.KitaJahresmeldung === 1
    && !(await prisma.kitaJahresmeldung.findUnique({ where: { id: meldungC } }))
    && !!(await prisma.kitaJahresmeldung.findUnique({ where: { id: meldungA } })),
  JSON.stringify(r.body.entfernt?.KitaJahresmeldung))
check('§325–§328 Mitgegangen sind auch der festgeschriebene Tag, die Notiz, die frühere Betreuungszeit, das Feld und sein Eintrag — genau die von C',
  r.body.entfernt?.KitaBesetzungstag === vorC.besetzungstage && r.body.entfernt?.KitaGruppenbuchnotiz === vorC.notizen
    && r.body.entfernt?.KindBetreuungsstand === vorC.staende && r.body.entfernt?.KitaAktenfeld === vorC.aktenfelder
    && r.body.entfernt?.KindAktenwert === vorC.aktenwerte
    && !(await prisma.kitaAktenfeld.findUnique({ where: { id: feldC } })) && await prisma.kindAktenwert.count({ where: { feldId: feldC } }) === 0
    && nachC.besetzungstage === 0 && nachC.notizen === 0 && nachC.staende === 0 && nachC.aktenfelder === 0 && nachC.aktenwerte === 0,
  JSON.stringify(r.body.entfernt))
check('GEGENPROBE: Das Feld von A und sein Eintrag stehen weiter — ebenso sein festgeschriebener Tag, seine Notiz und seine frühere Betreuungszeit',
  !!(await prisma.kitaAktenfeld.findUnique({ where: { id: feldA } })) && await prisma.kindAktenwert.count({ where: { feldId: feldA } }) === 1
    && await prisma.kitaBesetzungstag.count({ where: { locationId: A_ORT, datum: ALT_TAG } }) === 1
    && await prisma.kitaGruppenbuchnotiz.count({ where: { customerId: A, unitId: NOTIZ_GRUPPE } }) === 1
    && await prisma.kindBetreuungsstand.count({ where: { kindId: kindA, gueltigBis: ALT_TAG } }) === 1)
const spurDanach = await prisma.auditLog.findUnique({ where: { id: spurC.id } })
check('… sein Eintrag im Protokoll BLEIBT — aber ohne seine Adresse',
  !!spurDanach && spurDanach.userEmail === '(Eltern-Zugang entfernt)'
    && !JSON.stringify(spurDanach).includes(MAIL.elternC),
  JSON.stringify({ userEmail: spurDanach?.userEmail }))
check('GEGENPROBE: Das Konto der Leitung, die zugleich Mutter ist, bleibt — es gehört zum Betrieb',
  (await prisma.user.findUnique({ where: { id: leitungC.id } }))?.role === 'admin')
check('GEGENPROBE: Der Eltern-Zugang des ANDEREN Trägers ist unberührt',
  !!(await prisma.user.findUnique({ where: { id: elternKonto.id } }))
    && (await prisma.kindKontakt.findUnique({ where: { id: mutter } }))?.userId === elternKonto.id)
check('GEGENPROBE: Die Daten des anderen Trägers sind unberührt',
  JSON.stringify(await zaehle(A)) === JSON.stringify(vorA), JSON.stringify(await zaehle(A)))
const entfernung = await prisma.auditLog.findFirst({
  where: { entityType: 'KitaDaten', customerId: C, createdAt: { gte: START } },
})
check('Das Entfernen steht im Protokoll — mit Zahlen je Tabelle',
  entfernung?.details?.entfernt?.Kind === vorC.kinder && entfernung.userRole === 'okun')

// Ein Kunde wird endgültig gelöscht: Seine Kinderdaten gehen mit.
const WEG = 'kita-pruef-kunde-weg'
await prisma.customer.deleteMany({ where: { id: WEG } })
await prisma.customer.create({
  data: {
    id: WEG, name: 'Prüfträger wird gelöscht', contactName: 'Prüfung', contactEmail: 'weg@pruefung.test',
    status: 'active', plan: 'starter', seatsLicensed: 1, createdAt: tag,
  },
})
const wegKind = await prisma.kind.create({
  data: { customerId: WEG, locationId: 'kein-standort', vorname: 'Waise', nachname: NAME, betreuungVon: tag },
})
await prisma.kindKontakt.create({
  data: { kindId: wegKind.id, customerId: WEG, nameVerschluesselt: 'k1.x.x.x', sorgeberechtigt: true, eingetragenVon: 'pruefung' },
})
await prisma.kindGruppe.create({ data: { kindId: wegKind.id, unitId: 'keine-gruppe', von: tag } })
await prisma.kitaTagesbelegung.create({
  data: { customerId: WEG, locationId: 'kein-standort', unitId: 'keine-gruppe-weg', datum: '2019-01-01', kinder: 1, minuten: 60 },
})
// §328 … und was die Stufen 5 und 6 dazugebracht haben.
await hinterlege(WEG, 'kein-standort', wegKind.id)
const wegVorher = await zaehle(WEG)
r = await sende(okun, `/api/customers/${WEG}`, 'DELETE', { mode: 'hard', confirmName: 'Prüfträger wird gelöscht' })
check('Wird ein Kunde endgültig gelöscht, bleibt von seinen Kindern nichts liegen',
  r.status === 200 && !(await prisma.customer.findUnique({ where: { id: WEG } }))
    && wegVorher.kinder === 1 && wegVorher.aktenfelder === 1 && wegVorher.aktenwerte === 1 && wegVorher.staende === 1 && wegVorher.notizen === 1 && wegVorher.besetzungstage === 1
    && Object.values(await zaehle(WEG)).every(n => n === 0)
    && await prisma.kindGruppe.count({ where: { kindId: wegKind.id } }) === 0,
  `HTTP ${r.status}, danach ${JSON.stringify(await zaehle(WEG))}`)
check('GEGENPROBE: … und beim anderen Träger ist weiterhin alles da',
  JSON.stringify(await zaehle(A)) === JSON.stringify(vorA))

// ══ Aufräumen: nichts liegen lassen ════════════════════════════════════════
await endzustand()
check('Am Ende ist die Edition bei allen drei Kunden wieder aus — wie in den Testdaten',
  (await prisma.customer.count({ where: { id: { in: [A, B, C] }, kitaEdition: true } })) === 0)

await prisma.$disconnect()
process.exit(bilanz() > 0 ? 1 : 0)
