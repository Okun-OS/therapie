/**
 * §310–§313 Nachweis: die Kita-Edition, Stufe 3 — die Tür.
 *
 * WAS HIER BEWIESEN WIRD
 * An der Tür hängt ein Schild, und Eltern melden mit einem Tipp. Das macht
 * das Melden schneller — und es darf dabei nichts von dem aufweichen, was
 * Stufe 2 festgelegt hat. Bewiesen wird deshalb vor allem:
 *
 *   • Ein Schild BEWEIST nichts. Eine Meldung am Schild ist eine Meldung wie
 *     jede andere: Das Kind ist nicht „da", bis die Gruppe bestätigt, und
 *     nicht „weg", bis die Gruppe die Abholung bestätigt.
 *   • Das LESEN der Adresse ändert nichts. Gemeldet wird nur mit einer
 *     eigenen Anfrage.
 *   • Ein Schild gilt für seine Tür: nicht für die Gruppe nebenan, nicht für
 *     das andere Haus, nicht für einen anderen Träger — und nicht mehr,
 *     wenn die Leitung es abgeschaltet oder erneuert hat.
 *   • Übergeben wird nur an jemanden, der JETZT abholen darf — auch wenn die
 *     Abholung gemeldet war, bevor die Berechtigung entzogen wurde.
 *   • Eine nachgereichte Meldung trägt die Uhrzeit des Tippens; eine von
 *     gestern wird abgewiesen, nicht umgedeutet.
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand. Fachkraft, Dienst, Kinder, ein zweites Haus,
 *    die Eltern-Zugänge und die Schilder legt die Prüfung selbst an; vorher
 *    räumt sie weg, was ein früherer Lauf hinterlassen hat. Der Endzustand
 *    ist fest: Edition bei beiden Trägern aus, nichts von alledem mehr da.
 * 2. Nichts zählen, was gedeckelt sein kann: genau 404, genau eine Zeile,
 *    genau dieser Zustand.
 * 3. Jede Fähigkeit hat ihre Gegenprobe.
 *
 * DIE UHRZEIT
 * Zwei Regeln hängen an Minuten: die Bedenkzeit an der Tür (zehn Minuten
 * nach dem Kommen heißt ein Tipp noch nicht „wird abgeholt") und die
 * nachgereichte Meldung (vor sechs Minuten getippt). Beides braucht einen
 * Tag, der schon eine Viertelstunde alt ist. In der Viertelstunde um
 * Mitternacht wartet die Prüfung deshalb, statt etwas auszulassen — eine
 * Prüfung, die je nach Uhrzeit weniger prüft, zählt jedes Mal anders.
 *
 * WAS SIE NICHT PRÜFEN KANN — UND WARUM
 *   • Ob ein Telefon den Aufkleber liest und die Seite öffnet. Das ist
 *     Sache des Telefons; geprüft wird, was die Adresse dann tut.
 *   • Ob die Seite von selbst meldet, und wann nicht (neu geladener Tab,
 *     vorausgeladene Seite): Das geschieht im Browser und steht in
 *     `browser/kita-tuer.mjs`; die Regel selbst prüft `kita-tuer.test.ts`.
 *   • Ob der Hinweis an die Gruppe auf dem Telefon ANKOMMT.
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import QRCode from 'qrcode'
import { pruefer, login, hole, sende, BASIS } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()
const START = new Date()

// ── Die Mandanten der Testdaten ────────────────────────────────────────────
const A = 'demo-kunde-kita2'       // Kita Regenbogen — hier wird gearbeitet
const A_ORT = 'demo-standort-kita2'
const C = 'seed-kunde-kita'        // Kita Sonnenschein — ein fremder Träger
const C_ORT = 'seed-standort-kita'

const ORT2 = 'ac-pruef-haus-zwei'        // ein zweites Haus von A, eigens für diese Prüfung
const GX = 'ac-pruef-gruppe-zwei'
const F1 = 'ac-pruef-fachkraft-1'        // im Dienst in Gruppe 1
const MAIL = {
  f1: 'ac-f1@pruefung.test',
  mutter: 'ac-mutter@pruefung.test',     // Mia und Ben (Gruppe 1), Jona (Gruppe 2)
  vater: 'ac-vater@pruefung.test',       // nur Mia
  haus2: 'ac-haus2@pruefung.test',       // ein Kind im zweiten Haus
  elternC: 'ac-eltern-c@pruefung.test',  // ein Elternteil beim fremden Träger
}
const LEITUNG_C = 'leitung@kita-sonnenschein.de'
const NAME = 'Türprüfkind'               // Nachname aller Kinder dieser Prüfung
const TUER = 'Prüftür'                   // so beginnt die Bezeichnung jedes Schilds dieser Prüfung
const VATER = 'Deniz Türvater'
const MUTTER = 'Aylin Türmutter'

// ── Kleine Helfer ──────────────────────────────────────────────────────────
const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => {
  const x = ((m % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
/** Ein Dienst, in dessen Zeit „jetzt" liegt — darf über Mitternacht laufen. */
const dienstUmJetzt = jetzt => {
  const j = min(jetzt)
  return { startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120) }
}
/** Die Uhrzeit eines Augenblicks, wie der Betrieb sie schreibt (Berlin). */
const uhrzeitInBerlin = d => new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hour12: false,
}).format(d)
const vorMinuten = n => new Date(Date.now() - n * 60000)
const KENNUNG = /^[A-Za-z0-9_-]{22}$/

/**
 * Hält die Sperre SELBST und schickt währenddessen die Anfrage. Gibt zurück,
 * ob sie gewartet hat — ohne Sperre im Programm wäre sie nach Millisekunden
 * durch. (Begründung in `aa-kita-edition.mjs`: Ein Wettlauf, der meistens
 * gut ausgeht, ist kein Nachweis.)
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

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { nachname: { startsWith: NAME } }, select: { id: true },
  })).map(k => k.id)
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe',
    'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaTuerschild.deleteMany({ where: { bezeichnung: { startsWith: TUER } } })
  await prisma.kitaStandort.deleteMany({ where: { customerId: { in: [A, C] } } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { unitId: { in: [g1.id, g2.id, GX] } } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: F1 } })
  await prisma.timeLog.deleteMany({ where: { employeeId: F1 } })
  await prisma.planningUnit.deleteMany({ where: { id: GX } })
  await prisma.location.deleteMany({ where: { id: ORT2 } })
  await prisma.user.deleteMany({ where: { email: { in: Object.values(MAIL) } } })
  await prisma.employee.deleteMany({ where: { id: F1 } })
}

/** Der feste Endzustand: nichts von dieser Prüfung, Edition bei beiden aus. */
async function endzustand() {
  await wegraeumen()
  await prisma.customer.updateMany({ where: { id: { in: [A, C] } }, data: { kitaEdition: false } })
}
for (const ereignis of ['uncaughtException', 'unhandledRejection']) {
  process.on(ereignis, async fehler => {
    console.error('✗ Die Prüfung ist abgebrochen:', fehler)
    await endzustand().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    process.exit(1)
  })
}

await wegraeumen()
await prisma.customer.updateMany({ where: { id: { in: [A, C] } }, data: { kitaEdition: false } })

const hash = await bcrypt.hash('Test1234!', 4)
await prisma.employee.create({
  data: {
    id: F1, name: 'Prüf Fachkraft Tür', email: MAIL.f1, role: 'Erzieherin', position: 'Erzieherin',
    weeklyHours: 39, joinedAt: '2024-01-01', locationId: A_ORT, customerId: A,
  },
})
await prisma.user.create({
  data: {
    email: MAIL.f1, name: 'Prüf Fachkraft Tür', role: 'employee', passwordHash: hash,
    employeeId: F1, locationId: A_ORT, customerId: A,
  },
})
await prisma.location.create({
  data: { id: ORT2, customerId: A, name: 'Prüfhaus Zwei', address: 'Prüfweg 2', city: 'Berlin', state: 'BE', adminId: 'ac-pruefung' },
})
await prisma.planningUnit.create({ data: { id: GX, locationId: ORT2, name: 'Prüfgruppe Zwei', type: 'gruppe' } })
const konto = {}
for (const [wer, name, kunde] of [
  ['mutter', MUTTER, A], ['vater', VATER, A], ['haus2', 'Prüf Eltern Haus Zwei', A], ['elternC', 'Prüf Eltern C', C],
]) {
  konto[wer] = await prisma.user.create({
    data: { email: MAIL[wer], name, role: 'sorgeberechtigt', passwordHash: hash, customerId: kunde },
  })
}

const okun = await login('okun@okun.de')
const leitung = await login('leitung@kita-regenbogen.de')   // Standortleitung von A_ORT
const traeger = await login('gf@kita-regenbogen.de')        // Träger-Ebene von A: alle Häuser
const fremd = await login(LEITUNG_C)                        // Leitung des fremden Trägers C
const f1 = await login(MAIL.f1)
const U1 = (await prisma.user.findUnique({ where: { email: MAIL.f1 } })).id
const schalte = (customerId, aktiv) => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId, aktiv })
for (const kunde of [A, C]) await schalte(kunde, true)
let r   // die jeweils letzte Antwort

/** Tag und Uhrzeit des Betriebs — vom Server, nicht von dieser Maschine. */
const serverzeit = async () => {
  const u = await hole(leitung, '/api/kita/uebersicht')
  return { tag: u.body.tag, jetzt: u.body.jetzt }
}
let { tag, jetzt } = await serverzeit()
while (/^\d{2}:\d{2}$/.test(jetzt ?? '') && (min(jetzt) < 15 || min(jetzt) >= 23 * 60 + 55)) {
  console.log(`  … ${jetzt}: zu nah an Mitternacht — die Prüfung wartet bis 00:15 (siehe „Die Uhrzeit")`)
  await new Promise(x => setTimeout(x, 60000))
  ;({ tag, jetzt } = await serverzeit())
}
check('Ausgangslage: Die Edition ist an, der Server nennt Tag und Uhrzeit des Betriebs',
  /^\d{4}-\d{2}-\d{2}$/.test(tag ?? '') && /^\d{2}:\d{2}$/.test(jetzt ?? ''), `${tag} ${jetzt}`)
const JAHR = Number(tag.slice(0, 4))

// „Nicht erschienen" ist an A_ORT für diese Prüfung AUS — sonst hinge, was
// in der Liste steht, an der Tageszeit (Begründung in `ab-kita-eltern.mjs`).
await sende(leitung, '/api/kita/einstellungen', 'PATCH', { nichtErschienen: { locationId: A_ORT, an: false } })

const neuesKind = (cookie, vorname, mehr = {}) => sende(cookie, '/api/kita/kinder', 'POST', {
  locationId: A_ORT, vorname, nachname: NAME, betreuungVon: `${JAHR - 1}-08-01`,
  unitId: g1.id, ...mehr,
})
const kid = async (...a) => (await neuesKind(...a)).body.kind?.id
/** Ein:e bestätigte:r Sorgeberechtigte:r — und, wenn genannt, mit einem Konto verknüpft. */
const eltern = async (cookie, kindId, name, kontoId) => {
  const id = (await sende(cookie, `/api/kita/kinder/${kindId}/kontakte`, 'POST', {
    name, sorgeberechtigt: true,
  })).body.kontakt?.id
  if (id && kontoId) await prisma.kindKontakt.update({ where: { id }, data: { userId: kontoId } })
  return id
}

const mia = await kid(leitung, 'Mia')                                // Gruppe 1 — Mutter und Vater
const ben = await kid(leitung, 'Ben')                                // Gruppe 1 — nur die Mutter
const jona = await kid(leitung, 'Jona', { unitId: g2.id })           // Gruppe 2 — nur die Mutter
const nele = await kid(traeger, 'Nele', { locationId: ORT2, unitId: GX })   // zweites Haus
const kFremd = (await sende(fremd, '/api/kita/kinder', 'POST', {
  locationId: C_ORT, vorname: 'Fremd', nachname: NAME, betreuungVon: `${JAHR - 1}-08-01`, unitId: gruppeC.id,
})).body.kind?.id

const mutterMia = await eltern(leitung, mia, MUTTER, konto.mutter.id)
const vaterMia = await eltern(leitung, mia, VATER, konto.vater.id)
const mutterBen = await eltern(leitung, ben, MUTTER, konto.mutter.id)
const mutterJona = await eltern(leitung, jona, MUTTER, konto.mutter.id)
const elternNele = await eltern(traeger, nele, 'Prüf Eltern Haus Zwei', konto.haus2.id)
const elternFremd = await eltern(fremd, kFremd, 'Prüf Eltern C', konto.elternC.id)
check('Ausgangslage: fünf Kinder in drei Gruppen, zwei Häusern und bei zwei Trägern — jedes mit Eltern',
  [mia, ben, jona, nele, kFremd, mutterMia, vaterMia, mutterBen, mutterJona, elternNele, elternFremd].every(Boolean))

const mutter = await login(MAIL.mutter)
const vater = await login(MAIL.vater)
const haus2 = await login(MAIL.haus2)
const elternC = await login(MAIL.elternC)

await prisma.scheduleEntry.create({
  data: { employeeId: F1, shiftId: schicht.id, date: tag, locationId: A_ORT, gruppe: g1.id, ...dienstUmJetzt(jetzt) },
})
await prisma.timeLog.create({
  data: { employeeId: F1, date: tag, clockIn: jetzt, clockInAt: new Date(), locationId: A_ORT },
})

const sicht = cookie => hole(cookie, '/api/eltern/kinder')
const liste = async () => (await hole(f1, '/api/kita/gruppe')).body
const inListe = async kindId => (await liste()).kinder?.find(k => k.id === kindId)
const melde = (cookie, kindId, aktion = 'da', mehr = {}) =>
  sende(cookie, '/api/eltern/meldung', 'POST', { kindId, aktion, ...mehr })
const buche = (cookie, daten) => sende(cookie, '/api/kita/aufenthalt', 'POST', daten)
const aufenthalte = kindId => prisma.kindAufenthalt.findMany({
  where: { kindId, datum: tag }, orderBy: [{ kommen: 'asc' }, { createdAt: 'asc' }],
})
const alleAufenthalte = () => prisma.kindAufenthalt.count({ where: { kindId: { in: [mia, ben, jona, nele, kFremd] } } })
const zaehlen = anwesend => sende(f1, '/api/kita/gruppe/bestaetigen', 'POST', { anwesend })
/** Lesen — auch ganz ohne Anmeldung (`hole` schickt immer einen Keks mit). */
const lies = async (cookie, pfad) => {
  if (cookie) return hole(cookie, pfad)
  const a = await fetch(`${BASIS}${pfad}`)
  return { status: a.status, body: await a.json().catch(() => ({})) }
}
const schilder = cookie => lies(cookie, '/api/kita/tuerschilder')
const neuesSchild = (cookie, daten) => sende(cookie, '/api/kita/tuerschilder', 'POST', daten)
const schild = (cookie, id) => hole(cookie, `/api/kita/tuerschilder/${id}`)
const aendere = (cookie, id, daten) => sende(cookie, `/api/kita/tuerschilder/${id}`, 'PATCH', daten)
const tuer = (cookie, kennung) => lies(cookie, `/api/eltern/tuer/${kennung}`)
const zeileVon = id => prisma.kitaTuerschild.findUnique({ where: { id } })
const kennungVon = async id => (await zeileVon(id))?.kennung

// ══ 1. Die Schilder ════════════════════════════════════════════════════════
console.log('\n=== 1. Wer Türschilder anlegt — und für welche Tür ===')
check('Ausgangslage: Für die Leitung gibt es noch kein Schild dieser Prüfung',
  await (async () => {
    const a = await schilder(leitung)
    return a.status === 200 && !a.body.schilder.some(s => s.bezeichnung.startsWith(TUER))
  })())
check('Eine Fachkraft sieht keine Schilder und legt keine an (403)',
  (await schilder(f1)).status === 403
    && (await neuesSchild(f1, { locationId: A_ORT, bezeichnung: `${TUER} Fachkraft` })).status === 403)
check('Eltern auch nicht (403)',
  (await schilder(mutter)).status === 403
    && (await neuesSchild(mutter, { locationId: A_ORT, bezeichnung: `${TUER} Eltern` })).status === 403)
check('Ohne Anmeldung: 401',
  (await schilder(null)).status === 401
    && (await neuesSchild(null, { locationId: A_ORT, bezeichnung: `${TUER} Niemand` })).status === 401)
check('Die Leitung des fremden Trägers legt an diesem Haus nichts an — für sie gibt es es nicht (404)',
  (await neuesSchild(fremd, { locationId: A_ORT, bezeichnung: `${TUER} Fremd` })).status === 404)
check('Die Standortleitung legt im ZWEITEN Haus nichts an — es ist nicht ihres (404)',
  (await neuesSchild(leitung, { locationId: ORT2, bezeichnung: `${TUER} Haus Zwei` })).status === 404)
const ungueltig = []
for (const daten of [
  { locationId: A_ORT },                                                   // ohne Namen
  { locationId: A_ORT, bezeichnung: '   ' },                               // nur Leerraum
  { locationId: A_ORT, bezeichnung: `${TUER} ${'x'.repeat(80)}` },         // zu lang
  { locationId: A_ORT, bezeichnung: `${TUER} falsche Gruppe`, unitId: GX },          // Gruppe eines anderen Hauses
  { locationId: A_ORT, bezeichnung: `${TUER} fremde Gruppe`, unitId: gruppeC.id },   // Gruppe eines anderen Trägers
  { locationId: A_ORT, bezeichnung: `${TUER} keine Gruppe`, unitId: 42 },
]) ungueltig.push((await neuesSchild(leitung, daten)).status)
check('Ohne Namen, mit zu langem Namen oder mit einer Gruppe, die nicht in dieses Haus gehört: 400',
  ungueltig.every(s => s === 400), ungueltig.join(', '))
check('… und bis hierher ist kein Schild entstanden',
  await prisma.kitaTuerschild.count({ where: { bezeichnung: { startsWith: TUER } } }) === 0)

r = await neuesSchild(leitung, { locationId: A_ORT, unitId: g1.id, bezeichnung: `  ${TUER} Gruppe Eins  ` })
const sG1 = r.body.schild?.id
check('Die Leitung legt ein Schild für die Tür von Gruppe 1 an (201)',
  r.status === 201 && !!sG1, `HTTP ${r.status} ${JSON.stringify(r.body)}`)
check('Die Antwort nennt die Kennung NICHT — nur, welches Schild entstanden ist',
  JSON.stringify(Object.keys(r.body.schild ?? {})) === '["id"]')
let zeile = await zeileVon(sG1)
check('Gespeichert: 22 zufällige Zeichen, eingeschaltet, mit Haus, Gruppe und sauberem Namen',
  KENNUNG.test(zeile.kennung) && zeile.aktiv === true && zeile.locationId === A_ORT
    && zeile.unitId === g1.id && zeile.customerId === A && zeile.bezeichnung === `${TUER} Gruppe Eins`,
  `${zeile.kennung.length} Zeichen · „${zeile.bezeichnung}"`)
const sG2 = (await neuesSchild(leitung, { locationId: A_ORT, unitId: g2.id, bezeichnung: `${TUER} Gruppe Zwei` })).body.schild?.id
const sEingang = (await neuesSchild(leitung, { locationId: A_ORT, bezeichnung: `${TUER} Eingang`, unitId: '' })).body.schild?.id
r = await neuesSchild(traeger, { locationId: ORT2, unitId: GX, bezeichnung: `${TUER} Haus Zwei` })
const sHaus2 = r.body.schild?.id
check('GEGENPROBE: Die Träger-Ebene legt auch im zweiten Haus eines an (201)', r.status === 201 && !!sHaus2)
const sFremd = (await neuesSchild(fremd, { locationId: C_ORT, bezeichnung: `${TUER} Fremder Träger` })).body.schild?.id
check('Fünf Schilder: zwei Gruppentüren, ein Eingang (ohne Gruppe), eines im zweiten Haus, eines beim fremden Träger',
  [sG1, sG2, sEingang, sHaus2, sFremd].every(Boolean) && (await zeileVon(sEingang)).unitId === null)
const kennungen = await Promise.all([sG1, sG2, sEingang, sHaus2, sFremd].map(kennungVon))
check('Jedes hat seine eigene Kennung',
  new Set(kennungen).size === 5 && kennungen.every(k => KENNUNG.test(k)))
let [kG1, kG2, kEingang, kHaus2, kFremd2] = kennungen

console.log('\n=== 1b. Die Liste der Leitung und das Druckblatt ===')
r = await schilder(leitung)
const meine = r.body.schilder?.filter(s => s.bezeichnung.startsWith(TUER)) ?? []
check('Die Standortleitung sieht die drei Schilder IHRES Hauses — nicht das im zweiten, nicht das fremde',
  meine.length === 3 && [sG1, sG2, sEingang].every(id => meine.some(s => s.id === id)),
  meine.map(s => s.bezeichnung).join(', '))
check('Bei jedem steht die Adresse für den Aufkleber: …/t/<Kennung>',
  meine.find(s => s.id === sG1)?.adresse === `${meine.find(s => s.id === sG1)?.adresse.split('/t/')[0]}/t/${kG1}`
    && /^https?:\/\/[^/]+\/t\/[A-Za-z0-9_-]{22}$/.test(meine.find(s => s.id === sEingang)?.adresse ?? ''),
  meine.find(s => s.id === sG1)?.adresse.replace(kG1, '<Kennung>'))
check('… die Gruppe mit Namen, und beim Eingang: keine',
  meine.find(s => s.id === sG1)?.gruppe === g1.name && meine.find(s => s.id === sEingang)?.gruppe === null)
check('Die Träger-Ebene sieht auch das im zweiten Haus — vier',
  (await schilder(traeger)).body.schilder?.filter(s => s.bezeichnung.startsWith(TUER)).length === 4)
check('Die Leitung des fremden Trägers sieht genau ihr eigenes',
  await (async () => {
    const s = (await schilder(fremd)).body.schilder?.filter(x => x.bezeichnung.startsWith(TUER)) ?? []
    return s.length === 1 && s[0].id === sFremd
  })())
r = await schild(leitung, sG1)
const adresseG1 = r.body.schild?.adresse
check('Das Druckblatt: Name, Haus, Gruppe, Adresse — und ein Code als Bild',
  r.status === 200 && r.body.schild?.bezeichnung === `${TUER} Gruppe Eins` && r.body.schild.gruppe === g1.name
    && typeof r.body.schild.standort === 'string' && adresseG1?.endsWith(`/t/${kG1}`)
    && r.body.qr?.startsWith('data:image/png;base64,'),
  `HTTP ${r.status}`)
check('Der Code enthält GENAU diese Adresse (nachgerechnet mit derselben Bibliothek)',
  r.body.qr === await QRCode.toDataURL(adresseG1, { errorCorrectionLevel: 'M', margin: 2, width: 640 }))
check('GEGENPROBE: Der Code einer anderen Tür ist ein anderer',
  (await schild(leitung, sG2)).body.qr !== r.body.qr)
check('Das Druckblatt eines fremden Schilds gibt es nicht (404) — weder für den fremden Träger noch fürs andere Haus',
  (await schild(fremd, sG1)).status === 404 && (await schild(leitung, sHaus2)).status === 404
    && (await schild(leitung, sFremd)).status === 404)
check('Fachkraft und Eltern bekommen kein Druckblatt (403)',
  (await schild(f1, sG1)).status === 403 && (await schild(mutter, sG1)).status === 403)

// ══ 2. Die Tür lesen ═══════════════════════════════════════════════════════
console.log('\n=== 2. Was die Adresse eines Schilds verrät — und wem ===')
check('Ohne Anmeldung: nichts (401)', (await tuer(null, kG1)).status === 401)
check('Einer Fachkraft ohne eigenes Kind: nichts (403, KEIN_KIND) — das Schild ist für Eltern',
  await (async () => { const a = await tuer(f1, kG1); return a.status === 403 && a.body.code === 'KEIN_KIND' })())
check('OKUN: nichts (403)', (await tuer(okun, kG1)).status === 403)

r = await tuer(mutter, kG1)
check('Die Mutter an der Tür von Gruppe 1: Mia und Ben — nicht Jona aus Gruppe 2',
  r.status === 200 && r.body.kinder?.map(k => k.id).sort().join() === [mia, ben].sort().join()
    && r.body.andere === 1,
  `HTTP ${r.status} · ${r.body.kinder?.map(k => k.vorname).join(', ')} · andere: ${r.body.andere}`)
check('… mit dem Namen der Tür und der Gruppe',
  r.body.schild?.bezeichnung === `${TUER} Gruppe Eins` && r.body.schild.gruppe === g1.name)
check('… und für jedes Kind, was ein Tipp hieße: beide sind erwartet, also „ist da"',
  r.body.kinder.every(k => k.stand === 'erwartet' && k.schritt === 'da'))
const FELDER = ['id', 'vorname', 'nachname', 'gruppe', 'stand', 'aufenthalte', 'gemeldet', 'abholungGemeldet', 'abgemeldet', 'schritt']
check('Je Kind genau diese Angaben — keine Kontakte, keine Nummern, keine Hinweise',
  r.body.kinder.every(k => JSON.stringify(Object.keys(k).sort()) === JSON.stringify([...FELDER].sort()))
    && JSON.stringify(Object.keys(r.body).sort()) === JSON.stringify(['andere', 'jetzt', 'kinder', 'schild', 'tag']),
  Object.keys(r.body.kinder[0]).join(', '))
check('Die Kennung des Schilds steht in der Antwort nicht noch einmal',
  !JSON.stringify(r.body).includes(kG1))
r = await tuer(mutter, kG2)
check('An der Tür von Gruppe 2: nur Jona',
  r.body.kinder?.map(k => k.id).join() === jona && r.body.andere === 2)
r = await tuer(mutter, kEingang)
check('Am Eingang (ohne Gruppe): alle drei Kinder des Hauses',
  r.body.kinder?.length === 3 && r.body.andere === 0 && r.body.schild.gruppe === null)
r = await tuer(vater, kG1)
check('Der Vater an der Tür von Gruppe 1: nur Mia — Ben ist nicht sein Kind',
  r.body.kinder?.map(k => k.id).join() === mia && r.body.andere === 0)
r = await tuer(haus2, kEingang)
check('Eltern aus dem ZWEITEN Haus am Eingang des ersten: kein Kind an dieser Tür, eines woanders',
  r.status === 200 && r.body.kinder?.length === 0 && r.body.andere === 1)
check('GEGENPROBE: An der Tür ihres Hauses steht ihr Kind',
  (await tuer(haus2, kHaus2)).body.kinder?.map(k => k.id).join() === nele)

const zu = [
  await tuer(mutter, kFremd2),                       // das Schild eines anderen Trägers
  await tuer(mutter, 'AbCdEfGhIjKlMnOpQrStUv'),      // richtige Form, nie vergeben
  await tuer(mutter, 'kurz'),                        // falsche Form
  await tuer(mutter, `${kG1}x`),                     // ein Zeichen zu viel
  await tuer(elternC, kG1),                          // umgekehrt: Eltern des anderen Trägers an unserem
]
check('Ein Schild eines anderen Trägers, ein nie vergebenes und ein unsinniges: alle 404',
  zu.every(a => a.status === 404 && a.body.code === 'SCHILD_UNGUELTIG'), zu.map(a => a.status).join(', '))
check('… und alle sehen gleich aus — aus der Antwort ist nicht abzulesen, welche Kennungen es gibt',
  new Set(zu.map(a => JSON.stringify(a.body))).size === 1)
check('GEGENPROBE: Die Eltern des anderen Trägers lesen IHR Schild',
  (await tuer(elternC, kFremd2)).body.kinder?.map(k => k.id).join() === kFremd)

const vorher = await alleAufenthalte()
for (let i = 0; i < 5; i++) { await tuer(mutter, kG1); await tuer(vater, kG1); await tuer(mutter, kEingang) }
check('Fünfzehnmal gelesen — und es ist KEIN Aufenthalt entstanden: Lesen meldet nichts',
  vorher === 0 && await alleAufenthalte() === 0)
check('… und in der Gruppenliste steht niemand als gemeldet',
  await (async () => { const l = await liste(); return l.zahlen.gemeldet === 0 && l.zahlen.da === 0 })())

// ══ 3. Am Schild melden ════════════════════════════════════════════════════
console.log('\n=== 3. Am Schild melden: eine Meldung wie jede andere ===')
const falsch = []
for (const kennung of [kG2, kHaus2, kFremd2, 'AbCdEfGhIjKlMnOpQrStUv', 'kurz', 42, { a: 1 }]) {
  falsch.push(await melde(mutter, mia, 'da', { tuer: kennung }))
}
check('Mia (Gruppe 1) am Schild von Gruppe 2, des anderen Hauses, des anderen Trägers, an einem erfundenen: 404',
  falsch.every(a => a.status === 404 && a.body.code === 'SCHILD_UNGUELTIG'), falsch.map(a => a.status).join(', '))
check('… und es ist nichts gemeldet', (await aufenthalte(mia)).length === 0)

r = await melde(vater, mia, 'da', { tuer: kG1 })
let zeilen = await aufenthalte(mia)
check('Der Vater meldet Mia am Schild ihrer Gruppe (201)',
  r.status === 201 && r.body.gemeldet === true && r.body.nachgereicht === false && zeilen.length === 1,
  `HTTP ${r.status} ${JSON.stringify(r.body)}`)
check('Vermerkt ist, WO gemeldet wurde: an der Tür',
  zeilen[0].kommenQuelle === 'tuer' && zeilen[0].kommenVon === konto.vater.id)
check('Die Meldung ist UNBESTÄTIGT — das Schild bestätigt nichts',
  zeilen[0].bestaetigtAm === null && zeilen[0].bestaetigtVon === null)
let l = await liste()
check('In der Gruppenliste steht Mia als „gemeldet", NICHT als da — mit dem Vermerk „Tür"',
  l.kinder.find(k => k.id === mia)?.stand === 'gemeldet' && l.zahlen.da === 0 && l.zahlen.gemeldet === 1
    && l.kinder.find(k => k.id === mia).aufenthalte[0].kommenQuelle === 'tuer',
  JSON.stringify(l.zahlen))
r = await tuer(vater, kG1)
check('Ein zweiter Tipp des Vaters würde jetzt FRAGEN, nicht handeln — und er kann seine Meldung zurücknehmen',
  r.body.kinder[0].stand === 'gemeldet' && r.body.kinder[0].schritt === 'fragen' && r.body.kinder[0].gemeldet === true)
r = await tuer(mutter, kG1)
check('Die Mutter sieht dasselbe — aber es ist nicht IHRE Meldung',
  r.body.kinder.find(k => k.id === mia).stand === 'gemeldet' && r.body.kinder.find(k => k.id === mia).gemeldet === false
    && r.body.kinder.find(k => k.id === mia).schritt === 'fragen')

r = await melde(mutter, jona, 'da')
check('GEGENPROBE: Ohne Schild gemeldet steht „Eltern" dabei, nicht „Tür"',
  r.status === 201 && (await aufenthalte(jona))[0].kommenQuelle === 'eltern')
await melde(mutter, jona, 'zurueck')
const ohne = []
for (const leer of ['', null]) {
  await melde(mutter, jona, 'da', { tuer: leer })
  ohne.push((await aufenthalte(jona))[0]?.kommenQuelle)
  await melde(mutter, jona, 'zurueck')
}
check('Ein leeres Feld für das Schild heißt: kein Schild', ohne.every(q => q === 'eltern'), ohne.join(', '))
r = await melde(mutter, jona, 'da', { tuer: kEingang })
check('Am Eingang lässt sich jedes Kind des Hauses melden — auch Jona aus Gruppe 2',
  r.status === 201 && (await aufenthalte(jona))[0].kommenQuelle === 'tuer')
await melde(mutter, jona, 'zurueck')
check('Eltern des zweiten Hauses melden am Eingang des ersten nichts (404) — an ihrer eigenen Tür schon',
  (await melde(haus2, nele, 'da', { tuer: kEingang })).status === 404 && (await aufenthalte(nele)).length === 0
    && (await melde(haus2, nele, 'da', { tuer: kHaus2 })).status === 201)

console.log('\n=== 3b. Die Bedenkzeit: Wer gerade erst gekommen ist, wird nicht abgemeldet ===')
r = await buche(f1, { kindId: mia, aktion: 'kommen' })
check('Die Fachkraft bestätigt Mias Ankunft', r.status === 200 && r.body.bestaetigt === true)
r = await tuer(vater, kG1)
check('Mia ist da — seit eben. Ein Tipp hieße noch NICHT „wird abgeholt": Die Tür fragt',
  r.body.kinder[0].stand === 'da' && r.body.kinder[0].schritt === 'fragen',
  `${r.body.kinder[0].stand} → ${r.body.kinder[0].schritt}`)
const vor12 = uhr(min(jetzt) - 12)
await prisma.kindAufenthalt.updateMany({ where: { kindId: mia, datum: tag }, data: { kommen: vor12 } })
r = await tuer(vater, kG1)
check('GEGENPROBE: Ist Mia seit zwölf Minuten da, heißt ein Tipp „wird abgeholt"',
  r.body.kinder[0].stand === 'da' && r.body.kinder[0].schritt === 'weg',
  `seit ${vor12} → ${r.body.kinder[0].schritt}`)

// ══ 4. Die Abholung melden ═════════════════════════════════════════════════
console.log('\n=== 4. „Wird abgeholt": gemeldet ist nicht weg ===')
check('Für ein Kind, das nicht da ist, lässt sich keine Abholung melden (409, nicht_da)',
  await (async () => {
    const a = await melde(mutter, ben, 'weg', { tuer: kG1 })
    return a.status === 409 && a.body.grund === 'nicht_da' && (await aufenthalte(ben)).length === 0
  })())

r = await melde(vater, mia, 'weg', { tuer: kG1 })
const gemeldetUm = r.body.um
zeilen = await aufenthalte(mia)
check('Der Vater meldet am Schild: Mia wird abgeholt (201)',
  r.status === 201 && r.body.abholungGemeldet === true && /^\d{2}:\d{2}$/.test(gemeldetUm ?? ''),
  `HTTP ${r.status} ${JSON.stringify(r.body)}`)
check('Der Aufenthalt bleibt OFFEN — vermerkt ist nur die Meldung: wann, von wem, über welchen Kontakt',
  zeilen.length === 1 && zeilen[0].gehen === null && zeilen[0].gehenGemeldet === gemeldetUm
    && zeilen[0].gehenGemeldetVon === konto.vater.id && zeilen[0].gehenGemeldetKontakt === vaterMia)
l = await liste()
let m = l.kinder.find(k => k.id === mia)
check('In der Gruppenliste steht Mia weiter als DA — eine gemeldete Abholung ist keine',
  m.stand === 'da' && l.zahlen.da === 1 && l.zahlen.gegangen === 0, JSON.stringify(l.zahlen))
check('… mit dem Vermerk: Abholung gemeldet, um wie viel Uhr und von wem',
  m.abholungGemeldet?.um === gemeldetUm && m.abholungGemeldet.von === VATER
    && m.abholungGemeldet.kontaktId === vaterMia && m.abholungGemeldet.darf === true
    && l.zahlen.abholungGemeldet === 1,
  JSON.stringify(m.abholungGemeldet))
check('Die Übersicht der Leitung zählt sie mit: eine offene Abholmeldung',
  (await hole(leitung, '/api/kita/uebersicht')).body.summe?.abholungGemeldet === 1)
check('Der Vater sieht: gemeldet, wartet auf die Gruppe — und kann es zurücknehmen',
  await (async () => {
    const h = (await sicht(vater)).body.kinder.find(k => k.id === mia).heute
    return h.stand === 'da' && h.abholungGemeldet?.um === gemeldetUm && h.abholungGemeldet.vonMir === true
  })())
check('Die Mutter sieht dasselbe — aber nicht von ihr, und nicht, von wem',
  await (async () => {
    const k = (await sicht(mutter)).body.kinder.find(x => x.id === mia)
    return k.heute.abholungGemeldet?.um === gemeldetUm && k.heute.abholungGemeldet.vonMir === false
      && !JSON.stringify(k.heute).includes(konto.vater.id) && !JSON.stringify(k.heute).includes(VATER)
  })())
check('An der Tür würde ein weiterer Tipp jetzt fragen',
  (await tuer(vater, kG1)).body.kinder[0].schritt === 'fragen')

r = await melde(vater, mia, 'weg')
check('Noch einmal „wird abgeholt": schon so (200) — nichts ändert sich',
  r.status === 200 && r.body.schonSo === true && (await aufenthalte(mia))[0].gehenGemeldet === gemeldetUm)
r = await melde(mutter, mia, 'weg')
check('Auch von der Mutter: schon so — und es bleibt die Meldung des Vaters',
  r.status === 200 && r.body.schonSo === true && (await aufenthalte(mia))[0].gehenGemeldetVon === konto.vater.id)
check('Die Mutter kann die Meldung des Vaters nicht zurücknehmen (409)',
  (await melde(mutter, mia, 'zurueck')).status === 409 && (await aufenthalte(mia))[0].gehenGemeldet === gemeldetUm)
r = await zaehlen(1)
check('Solange eine Abholung gemeldet ist, lässt sich die Gruppe nicht durchzählen (409, abholungen_offen)',
  r.status === 409 && r.body.grund === 'abholungen_offen'
    && await prisma.kitaGruppenbestaetigung.count({ where: { unitId: g1.id, datum: tag } }) === 0,
  `HTTP ${r.status} ${r.body.grund}`)
check('Eltern können die Abholung nicht selbst bestätigen — der Weg der Gruppe ist für sie zu (403)',
  (await buche(vater, { kindId: mia, aktion: 'abholung_bestaetigen' })).status === 403
    && (await aufenthalte(mia))[0].gehen === null)
check('Die Leitung des fremden Trägers auch nicht — für sie gibt es das Kind nicht (404)',
  (await buche(fremd, { kindId: mia, aktion: 'abholung_bestaetigen' })).status === 404
    && (await aufenthalte(mia))[0].gehen === null)

r = await melde(vater, mia, 'zurueck')
zeilen = await aufenthalte(mia)
check('Der Vater nimmt seine Abholmeldung zurück',
  r.status === 200 && r.body.zurueckgenommen === 'weg', `HTTP ${r.status} ${JSON.stringify(r.body)}`)
check('… die Meldung ist weg, die bestätigte ANKUNFT steht unverändert da',
  zeilen.length === 1 && zeilen[0].gehenGemeldet === null && zeilen[0].gehenGemeldetVon === null
    && zeilen[0].gehenGemeldetKontakt === null && zeilen[0].gehen === null
    && zeilen[0].bestaetigtVon === U1 && zeilen[0].kommen === vor12)
check('Mehr gibt es für ihn nicht zurückzunehmen: Die Ankunft ist bestätigt (409)',
  (await melde(vater, mia, 'zurueck')).status === 409 && (await aufenthalte(mia)).length === 1)
check('GEGENPROBE: Jetzt lässt sich durchzählen', (await zaehlen(1)).status === 200)

console.log('\n=== 4b. Abholung an einer Ankunft, die selbst noch niemand bestätigt hat ===')
await melde(mutter, ben, 'da')
r = await melde(mutter, ben, 'weg')
zeilen = await aufenthalte(ben)
check('Die Mutter meldet Ben an und später seine Abholung — bestätigt hat die Gruppe beides nicht',
  r.status === 201 && zeilen.length === 1 && zeilen[0].bestaetigtAm === null && zeilen[0].gehenGemeldet !== null)
l = await liste()
check('Ben steht unter „gemeldet", und die Abholmeldung steht dabei — gezählt wird er EINMAL, nicht zweimal',
  l.kinder.find(k => k.id === ben).stand === 'gemeldet' && !!l.kinder.find(k => k.id === ben).abholungGemeldet
    && l.zahlen.gemeldet === 1 && l.zahlen.abholungGemeldet === 0,
  JSON.stringify(l.zahlen))
r = await melde(mutter, ben, 'zurueck')
check('Zurücknehmen nimmt zuerst die JÜNGSTE Meldung: die Abholung — die Ankunft bleibt gemeldet',
  r.status === 200 && r.body.zurueckgenommen === 'weg'
    && (await aufenthalte(ben)).length === 1 && (await aufenthalte(ben))[0].gehenGemeldet === null)
r = await melde(mutter, ben, 'zurueck')
check('… und beim zweiten Mal die Ankunft: Ben ist wieder „erwartet"',
  r.status === 200 && r.body.zurueckgenommen === 'da' && (await aufenthalte(ben)).length === 0
    && (await inListe(ben)).stand === 'erwartet')

console.log('\n=== 4c. Die Gruppe antwortet: noch da — oder abgeholt ===')
await melde(vater, mia, 'weg')
r = await buche(f1, { kindId: mia, aktion: 'abholung_ablehnen' })
zeilen = await aufenthalte(mia)
check('„Noch da": Die Meldung ist weg, Mia bleibt da',
  r.status === 200 && r.body.abgelehnt === true && zeilen[0].gehenGemeldet === null
    && zeilen[0].gehen === null && (await inListe(mia)).stand === 'da')
check('Ohne gemeldete Abholung gibt es nichts zu beantworten (409) — in beide Richtungen',
  (await buche(f1, { kindId: mia, aktion: 'abholung_ablehnen' })).status === 409
    && (await buche(f1, { kindId: mia, aktion: 'abholung_bestaetigen' })).status === 409
    && (await aufenthalte(mia))[0].gehen === null)

await melde(vater, mia, 'weg')
// Die Meldung trägt ihre eigene Uhrzeit — fünf Minuten vor jetzt, damit sich
// zeigt, WELCHE Uhrzeit beim Bestätigen eingetragen wird.
const vor5 = uhr(min(jetzt) - 5)
await prisma.kindAufenthalt.updateMany({ where: { kindId: mia, datum: tag }, data: { gehenGemeldet: vor5 } })
r = await buche(f1, { kindId: mia, aktion: 'abholung_bestaetigen' })
zeilen = await aufenthalte(mia)
check('„Abgeholt": Aus der Meldung wird das Gehen',
  r.status === 200 && r.body.bestaetigt === true && zeilen.length === 1 && zeilen[0].gehen !== null,
  `HTTP ${r.status} ${JSON.stringify(r.body)}`)
check('… mit der Uhrzeit der MELDUNG, nicht der des Bestätigens',
  zeilen[0].gehen === vor5, `${zeilen[0].gehen} (gemeldet ${vor5})`)
check('… abgeholt von dem, der gemeldet hat; bestätigt von der Fachkraft; als Quelle „Eltern"',
  zeilen[0].abgeholtVonKontaktId === vaterMia && zeilen[0].gehenVon === U1 && zeilen[0].gehenQuelle === 'eltern')
check('… und die Meldung selbst ist erledigt',
  zeilen[0].gehenGemeldet === null && zeilen[0].gehenGemeldetVon === null && zeilen[0].gehenGemeldetKontakt === null)
l = await liste()
m = l.kinder.find(k => k.id === mia)
check('Jetzt ist Mia gegangen — abgeholt vom Vater, namentlich',
  m.stand === 'gegangen' && m.abholungGemeldet === null && m.aufenthalte[0].abgeholtVon === VATER
    && l.zahlen.da === 0 && l.zahlen.gegangen === 1 && l.zahlen.abholungGemeldet === 0,
  JSON.stringify(l.zahlen))
check('Nach der Bestätigung nimmt der Vater nichts mehr zurück (409)',
  (await melde(vater, mia, 'zurueck')).status === 409 && (await aufenthalte(mia))[0].gehen === vor5)
check('An der Tür: war da und ist weg — ein Tipp fragt',
  await (async () => { const k = (await tuer(vater, kG1)).body.kinder[0]; return k.stand === 'gegangen' && k.schritt === 'fragen' })())

console.log('\n=== 4d. Gemeldet — und dann die Berechtigung entzogen ===')
r = await buche(f1, { kindId: mia, aktion: 'kommen' })
check('Mia kommt noch einmal (ein zweiter Aufenthalt am selben Tag)',
  r.status === 201 && (await aufenthalte(mia)).length === 2, `HTTP ${r.status} ${JSON.stringify(r.body)}`)
r = await melde(vater, mia, 'weg')
check('Der Vater meldet die Abholung', r.status === 201)
check('Ausgangslage: In der Liste steht, dass er abholen DARF',
  (await inListe(mia)).abholungGemeldet?.darf === true)
r = await sende(leitung, `/api/kita/kontakte/${vaterMia}`, 'PATCH', { aktion: 'widerrufen' })
check('Die Leitung entzieht dem Vater die Berechtigung', r.status === 200 && r.body.ok === true)
m = await inListe(mia)
check('Die Liste zeigt die Meldung weiter — jetzt mit dem Vermerk: darf NICHT abholen',
  m.stand === 'da' && m.abholungGemeldet?.von === VATER && m.abholungGemeldet.darf === false
    && !m.abholer.some(a => a.id === vaterMia),
  JSON.stringify(m.abholungGemeldet))
r = await buche(f1, { kindId: mia, aktion: 'abholung_bestaetigen' })
const offen = async () => (await aufenthalte(mia)).find(a => a.gehen === null)
check('„Abgeholt" geht NICHT durch (409, nicht_abholberechtigt) — Mia bleibt da',
  r.status === 409 && r.body.grund === 'nicht_abholberechtigt' && !!(await offen()),
  `HTTP ${r.status} ${r.body.grund}`)
check('Der Vater kommt nicht mehr hinein — auch nicht, um zurückzunehmen',
  [401, 403].includes((await melde(vater, mia, 'zurueck')).status) && (await offen()).gehenGemeldet !== null)
r = await buche(f1, { kindId: mia, aktion: 'gehen', abgeholtVonKontaktId: mutterMia })
zeilen = await aufenthalte(mia)
const zweiter = zeilen.find(a => a.abgeholtVonKontaktId === mutterMia)
check('GEGENPROBE: Die Fachkraft übergibt an die Mutter — die Meldung des Vaters ist damit erledigt',
  r.status === 200 && !!zweiter && zweiter.gehen !== null && zweiter.gehenQuelle === 'fachkraft'
    && zweiter.gehenGemeldet === null && zweiter.gehenGemeldetVon === null && zweiter.gehenGemeldetKontakt === null,
  `HTTP ${r.status}`)
check('Der erste Aufenthalt des Tages steht unverändert: abgeholt vom Vater, als er es noch durfte',
  zeilen.some(a => a.abgeholtVonKontaktId === vaterMia && a.gehen === vor5 && a.gehenQuelle === 'eltern'))

// ══ 5. Die Uhrzeit des Tippens ═════════════════════════════════════════════
console.log('\n=== 5. Nachgereicht: Es gilt die Uhrzeit des Tippens ===')
const getippt = vorMinuten(6)
r = await melde(mutter, jona, 'da', { getipptAm: getippt.toISOString(), tuer: kG2 })
zeilen = await aufenthalte(jona)
check('Vor sechs Minuten ohne Netz getippt, jetzt angekommen: eingetragen wird die Uhrzeit des TIPPENS',
  r.status === 201 && r.body.nachgereicht === true && r.body.um === uhrzeitInBerlin(getippt)
    && zeilen.length === 1 && zeilen[0].kommen === uhrzeitInBerlin(getippt) && zeilen[0].kommenQuelle === 'tuer',
  `getippt ${uhrzeitInBerlin(getippt)} · eingetragen ${zeilen[0]?.kommen} · HTTP ${r.status}`)
check('… und sie ist unbestätigt wie jede Meldung', zeilen[0].bestaetigtAm === null)
r = await melde(mutter, jona, 'da', { getipptAm: getippt.toISOString(), tuer: kG2 })
check('Kommt dieselbe Meldung ein zweites Mal an (die Antwort ging verloren): schon so — keine zweite Zeile',
  r.status === 200 && r.body.schonSo === true && (await aufenthalte(jona)).length === 1)
await melde(mutter, jona, 'zurueck')

const davor = (await serverzeit()).jetzt
r = await melde(mutter, jona, 'da', { getipptAm: new Date(Date.now() + 3600000).toISOString() })
const danach = (await serverzeit()).jetzt
check('Eine Uhrzeit aus der ZUKUNFT (Uhr des Telefons verstellt): Es gilt jetzt',
  r.status === 201 && r.body.nachgereicht === false && davor <= r.body.um && r.body.um <= danach,
  `${davor} ≤ ${r.body.um} ≤ ${danach}`)
await melde(mutter, jona, 'zurueck')

r = await melde(mutter, jona, 'da', { getipptAm: new Date(Date.now() - 86400000).toISOString() })
check('Eine Meldung von GESTERN wird abgewiesen (409, zu_spaet) — mit einem Satz, den Eltern verstehen',
  r.status === 409 && r.body.grund === 'zu_spaet' && /nicht von heute/.test(r.body.error ?? ''),
  `HTTP ${r.status} ${r.body.grund} · „${r.body.error}"`)
const unlesbar = []
for (const wert of ['gestern', '2026-13-45T99:99:99Z', 42, { a: 1 }, true]) {
  unlesbar.push(await melde(mutter, jona, 'da', { getipptAm: wert }))
}
check('Ein unlesbarer Zeitpunkt wird abgewiesen (409, zeit_unlesbar) — nicht als „jetzt" übernommen',
  unlesbar.every(a => a.status === 409 && a.body.grund === 'zeit_unlesbar'), unlesbar.map(a => `${a.status} ${a.body.grund}`).join(', '))
check('… und nach all dem ist für Jona nichts gemeldet', (await aufenthalte(jona)).length === 0)

await melde(mutter, jona, 'da')
r = await melde(mutter, jona, 'weg', { getipptAm: getippt.toISOString() })
check('Eine Abholung VOR dem Kommen gibt es nicht (409, zu_frueh) — auch nicht nachgereicht',
  r.status === 409 && r.body.grund === 'zu_frueh' && (await aufenthalte(jona))[0].gehenGemeldet === null,
  `HTTP ${r.status} ${r.body.grund}`)
await prisma.kindAufenthalt.updateMany({ where: { kindId: jona, datum: tag }, data: { kommen: vor12 } })
r = await melde(mutter, jona, 'weg', { getipptAm: getippt.toISOString() })
check('GEGENPROBE: War Jona schon vorher da, gilt für die Abholmeldung die Uhrzeit des Tippens',
  r.status === 201 && r.body.nachgereicht === true && r.body.um === uhrzeitInBerlin(getippt)
    && (await aufenthalte(jona))[0].gehenGemeldet === uhrzeitInBerlin(getippt),
  `HTTP ${r.status} ${JSON.stringify(r.body)}`)

console.log('\n=== 5b. Gleichzeitig getippt ===')
await melde(mutter, jona, 'zurueck')
const sperre = await wartetAufSperre(`kita-aufenthalt:${jona}`, () => melde(mutter, jona, 'weg'))
check('Die Abholmeldung wartet auf dieselbe Sperre wie das Buchen der Fachkraft — zwei Tipps im selben Augenblick ergeben eine Meldung',
  sperre.wartete === true && sperre.antwort.status === 201,
  `gewartet: ${sperre.wartete} · HTTP ${sperre.antwort.status}`)

// ══ 6. Abschalten und erneuern ═════════════════════════════════════════════
console.log('\n=== 6. Ein Schild abschalten, wieder einschalten, erneuern ===')
check('Ausgangslage: Das Schild von Gruppe 1 öffnet', (await tuer(mutter, kG1)).status === 200)
check('Eine Fachkraft und Eltern ändern kein Schild (403)',
  (await aendere(f1, sG1, { aktiv: false })).status === 403
    && (await aendere(mutter, sG1, { aktiv: false })).status === 403 && (await zeileVon(sG1)).aktiv === true)
check('Die Leitung des fremden Trägers und die des anderen Hauses auch nicht — für sie gibt es es nicht (404)',
  (await aendere(fremd, sG1, { aktiv: false })).status === 404
    && (await aendere(leitung, sHaus2, { aktiv: false })).status === 404
    && (await zeileVon(sG1)).aktiv === true && (await zeileVon(sHaus2)).aktiv === true)
const unsinn = []
for (const daten of [{}, { aktiv: 'false' }, { aktiv: 0 }, { erneuern: false }, { erneuern: 'ja' }, { bezeichnung: '' }, { bezeichnung: 'x'.repeat(81) }]) {
  unsinn.push((await aendere(leitung, sG1, daten)).status)
}
check('Unsinnige Änderungen: 400 — „false" als Text schaltet nichts ab',
  unsinn.every(s => s === 400) && (await zeileVon(sG1)).aktiv === true && (await zeileVon(sG1)).kennung === kG1,
  unsinn.join(', '))
check('Löschen lässt sich ein Schild nicht — es wird abgeschaltet und bleibt als Zeile stehen (405)',
  (await sende(leitung, `/api/kita/tuerschilder/${sG1}`, 'DELETE')).status === 405 && !!(await zeileVon(sG1)))

r = await aendere(leitung, sG1, { aktiv: false })
check('Die Leitung schaltet das Schild ab', r.status === 200 && (await zeileVon(sG1)).aktiv === false)
r = await tuer(mutter, kG1)
check('Die Adresse öffnet nichts mehr (404) — und sieht aus wie eine, die es nie gab',
  r.status === 404 && JSON.stringify(r.body) === JSON.stringify(zu[1].body))
check('… und melden lässt sich an ihr auch nicht (404)',
  (await melde(mutter, ben, 'da', { tuer: kG1 })).status === 404 && (await aufenthalte(ben)).length === 0)
check('In der Liste der Leitung steht es weiter — als abgeschaltet',
  (await schilder(leitung)).body.schilder.find(s => s.id === sG1)?.aktiv === false)
check('GEGENPROBE: Das Schild von Gruppe 2 daneben öffnet weiter',
  (await tuer(mutter, kG2)).status === 200)
r = await aendere(leitung, sG1, { aktiv: true })
check('GEGENPROBE: Wieder eingeschaltet, öffnet dieselbe Adresse wieder',
  r.status === 200 && (await tuer(mutter, kG1)).status === 200 && (await zeileVon(sG1)).kennung === kG1)

r = await aendere(leitung, sG1, { bezeichnung: `${TUER} Gruppe Eins (Garderobe)` })
check('Umbenennen ändert den Namen — nicht die Adresse',
  r.status === 200 && (await zeileVon(sG1)).bezeichnung === `${TUER} Gruppe Eins (Garderobe)`
    && (await zeileVon(sG1)).kennung === kG1)

r = await aendere(leitung, sG1, { erneuern: true })
const kG1neu = await kennungVon(sG1)
check('Erneuern gibt dem Schild eine NEUE Kennung',
  r.status === 200 && KENNUNG.test(kG1neu) && kG1neu !== kG1 && JSON.stringify(r.body) === '{"ok":true}')
check('Die alte Adresse öffnet nichts mehr (404) — ein Foto des alten Codes ist wertlos',
  (await tuer(mutter, kG1)).status === 404
    && (await melde(mutter, ben, 'da', { tuer: kG1 })).status === 404 && (await aufenthalte(ben)).length === 0)
check('Die neue öffnet — und auf dem Druckblatt steht jetzt sie',
  (await tuer(mutter, kG1neu)).status === 200
    && (await schild(leitung, sG1)).body.schild.adresse.endsWith(`/t/${kG1neu}`))
r = await melde(mutter, ben, 'da', { tuer: kG1neu })
check('GEGENPROBE: Am erneuerten Schild lässt sich melden',
  r.status === 201 && (await aufenthalte(ben))[0].kommenQuelle === 'tuer')

// ══ 7. Auskunft und Protokoll ══════════════════════════════════════════════
console.log('\n=== 7. Was davon in der Auskunft steht — und was im Protokoll ===')
const block = (antwort, id) => antwort.body.bloecke?.find(b => b.id === id)
r = await hole(traeger, `/api/kita/kinder/${jona}/auskunft`)
const zeileJona = block(r, 'anwesenheit')?.daten?.[0]
check('Die Auskunft über Jona nennt die gemeldete Abholung — solange sie offen ist',
  r.status === 200 && block(r, 'anwesenheit')?.daten?.length === 1
    && zeileJona.abholungGemeldetUm === (await aufenthalte(jona))[0].gehenGemeldet
    && zeileJona.abholungGemeldetUm !== null && zeileJona.gehen === null,
  `HTTP ${r.status} ${JSON.stringify(zeileJona)}`)
r = await hole(traeger, `/api/kita/kinder/${mia}/auskunft`)
const zeilenMia = block(r, 'anwesenheit')?.daten ?? []
check('Die Auskunft über Mia: am Schild gemeldet, von der Gruppe bestätigt, Abholung von Eltern gemeldet',
  zeilenMia.length === 2
    && zeilenMia.some(z => z.erfasstDurch === 'tuer' && z.bestaetigt === true && z.gehenErfasstDurch === 'eltern'
      && z.abgeholtVon === VATER && z.abholungGemeldetUm === null)
    && zeilenMia.some(z => z.erfasstDurch === 'fachkraft' && z.gehenErfasstDurch === 'fachkraft' && z.abgeholtVon === MUTTER),
  JSON.stringify(zeilenMia.map(z => [z.erfasstDurch, z.gehenErfasstDurch, z.abgeholtVon])))
check('… und keine Konto-Kennung: weder der Fachkraft noch der Eltern',
  ![U1, konto.vater.id, konto.mutter.id].some(id => JSON.stringify(r.body).includes(id)))

const protokoll = await prisma.auditLog.findMany({ where: { createdAt: { gte: START }, customerId: { in: [A, C] } } })
const schildSpuren = protokoll.filter(p => p.entityType === 'KitaTuerschild')
check('Anlegen, Abschalten, Einschalten, Umbenennen und Erneuern stehen im Protokoll',
  schildSpuren.filter(p => p.action === 'create').length === 5
    && schildSpuren.some(p => p.entityId === sG1 && p.details?.aktiv === false)
    && schildSpuren.some(p => p.entityId === sG1 && p.details?.aktiv === true)
    && schildSpuren.some(p => p.entityId === sG1 && p.details?.umbenannt === true)
    && schildSpuren.some(p => p.entityId === sG1 && p.details?.erneuert === true),
  `${schildSpuren.length} Einträge`)
const allesProtokoll = JSON.stringify(protokoll)
const geheim = [kG1, kG1neu, kG2, kEingang, kHaus2, kFremd2].filter(k => allesProtokoll.includes(k))
check('… aber KEINE Kennung — weder die alte noch die neue. Wer das Protokoll liest, kann kein Schild nachmachen',
  geheim.length === 0, geheim.length ? `${geheim.length} gefunden` : 'keine')
check('… und kein Name eines Kindes oder Elternteils',
  ![NAME, 'Mia', 'Jona', 'Türvater', 'Türmutter'].some(w => JSON.stringify(protokoll.map(p => p.details)).includes(w)))

// ══ 8. Der Schalter ════════════════════════════════════════════════════════
console.log('\n=== 8. Ohne Edition ist auch die Tür zu ===')
const schilderVorher = await prisma.kitaTuerschild.count({ where: { customerId: A } })
await schalte(A, false)
r = await tuer(mutter, kG2)
check('Edition aus: Das Schild öffnet nichts (403, KEINE_KITA_EDITION)',
  r.status === 403 && r.body.code === 'KEINE_KITA_EDITION', `HTTP ${r.status} ${r.body.code}`)
check('… melden geht nicht, und die Leitung verwaltet keine Schilder',
  (await melde(mutter, ben, 'weg', { tuer: kG1neu })).status === 403
    && (await schilder(leitung)).status === 403
    && (await aendere(leitung, sG2, { aktiv: false })).status === 403
    && (await neuesSchild(leitung, { locationId: A_ORT, bezeichnung: `${TUER} ohne Edition` })).status === 403)
check('Die Schilder selbst liegen unverändert da — abschalten ist nicht entfernen',
  await prisma.kitaTuerschild.count({ where: { customerId: A } }) === schilderVorher
    && (await zeileVon(sG2)).aktiv === true)
check('Der andere Träger merkt davon nichts: Sein Schild öffnet',
  (await tuer(elternC, kFremd2)).status === 200)
await schalte(A, true)
check('GEGENPROBE: Wieder an, öffnet das Schild wieder — der Schalter ist es, der sperrt',
  (await tuer(mutter, kG2)).status === 200)

// ══ Aufräumen: nichts liegen lassen ════════════════════════════════════════
await endzustand()
check('Am Ende ist die Edition bei beiden Kunden aus und nichts von dieser Prüfung mehr da',
  (await prisma.customer.count({ where: { id: { in: [A, C] }, kitaEdition: true } })) === 0
    && await prisma.kind.count({ where: { nachname: { startsWith: NAME } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && await prisma.kitaTuerschild.count({ where: { bezeichnung: { startsWith: TUER } } }) === 0
    && await prisma.location.count({ where: { id: ORT2 } }) === 0
    && await prisma.kitaStandort.count({ where: { customerId: { in: [A, C] } } }) === 0)

await prisma.$disconnect()
process.exit(bilanz() > 0 ? 1 : 0)
