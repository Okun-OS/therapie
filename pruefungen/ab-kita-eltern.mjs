/**
 * §305–§309 Nachweis: die Kita-Edition, Stufe 2 — der Zugang der Eltern.
 *
 * WAS HIER BEWIESEN WIRD
 * Eltern sind die ersten Menschen im Programm, die NICHT zum Betrieb
 * gehören. Bewiesen wird deshalb vor allem, was sie nicht können:
 *
 *   • kein fremdes Kind sehen, melden, abmelden oder mit einer Abholperson
 *     versehen — auch nicht das der Nachbarn in derselben Kita;
 *   • keine Anwesenheit herstellen: „ist da" zählt erst, wenn es jemand aus
 *     der Gruppe bestätigt hat;
 *   • keine Abholperson gültig machen: Was Eltern eintragen, steht in keiner
 *     Gruppenliste, bis die Einrichtung es bestätigt hat — und dafür braucht
 *     es das Kennwort noch einmal;
 *   • kein bestehendes Konto übernehmen: Die Einladung an eine Adresse, zu
 *     der es schon ein Konto gibt, ändert an diesem Konto nichts.
 *
 * Und daneben, dass das Erlaubte geht — jede Sperre steht mit ihrer
 * Gegenprobe da.
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand. Fachkräfte, Dienste, Kinder, ein zweites Haus
 *    und die Eltern-Zugänge legt die Prüfung selbst an; vorher räumt sie weg,
 *    was ein früherer Lauf hinterlassen hat. Der Endzustand ist fest: Edition
 *    bei beiden Trägern aus, nichts von alledem mehr da.
 * 2. Nichts zählen, was gedeckelt sein kann: genau 404, genau eine Zeile,
 *    genau dieser Zustand.
 * 3. Jede Fähigkeit hat ihre Gegenprobe.
 *
 * DIE UHRZEIT
 * „Nicht erschienen" hängt an „jetzt". Die Prüfung stellt die Regel des
 * Hauses so, dass sie zu JEDER Tageszeit greift (Hausuhrzeit 00:00, Kinder
 * ohne eingetragene Betreuungszeit), und nimmt für „greift nicht" Zustände,
 * die an keiner Uhrzeit hängen: ein Kind, das heute keinen Betreuungstag
 * hat; ein Haus, in dem heute niemand im Dienstplan steht. Die Rechnung
 * selbst — vereinbarter Beginn plus Karenz — prüft
 * `kita-nichterschienen.test.ts` ohne Uhr.
 *
 * WAS SIE NICHT PRÜFEN KANN — UND WARUM
 *   • Den Schlüssel aus der E-Mail. In der Datenbank steht nur sein Hash;
 *     das ist die Eigenschaft, die geprüft wird. Für die Annahme setzt die
 *     Prüfung deshalb den Hash eines EIGENEN Schlüssels ein.
 *   • Ob eine E-Mail oder ein Hinweis aufs Telefon ANKOMMT. Beobachten lässt
 *     sich, was davor liegt: dass die Meldung als verschickt vermerkt ist.
 *     Was in den Nachrichten steht (und was nicht), prüft
 *     `kita-elterntexte.test.ts`.
 */
import { createHash, randomBytes } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, BASIS } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()
const START = new Date()

// ── Die Mandanten der Testdaten ────────────────────────────────────────────
const A = 'demo-kunde-kita2'       // Kita Regenbogen — hier wird gearbeitet
const A_ORT = 'demo-standort-kita2'
const C = 'seed-kunde-kita'        // Kita Sonnenschein — ein fremder Träger
const C_ORT = 'seed-standort-kita'

const ORT2 = 'ab-pruef-haus-zwei'        // ein zweites Haus von A, eigens für diese Prüfung
const GX = 'ab-pruef-gruppe-zwei'
const F1 = 'ab-pruef-fachkraft-1'        // im Dienst in Gruppe 1
const F2 = 'ab-pruef-fachkraft-2'        // Erzieherin — und Mutter von Lina
const MAIL = {
  f1: 'ab-f1@pruefung.test',
  f2: 'ab-f2@pruefung.test',
  mutter: 'ab-mutter@pruefung.test',     // entsteht durch die Einladung
  vater: 'ab-vater@pruefung.test',       // entsteht durch die Einladung
  oma: 'ab-oma@pruefung.test',           // ein Zugang an einem NICHT sorgeberechtigten Kontakt
}
const LEITUNG_C = 'leitung@kita-sonnenschein.de'
const NAME = 'Elternprüfkind'            // Nachname aller Kinder dieser Prüfung
const PASSWORT = 'Eltern-Prüfung-2026!'  // das Kennwort, das die Mutter wählt
const TEL = '0171 5550777'
const NAMEN_DRITTER = ['Prüfoma', 'Prüfnachbarin', 'Prüftante', 'Prüfonkel']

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
const hashVon = schluessel =>
  createHash('sha256').update(`eltern-einladung:${schluessel}`).digest('hex')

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

/** Eine Einladung annehmen — und die Sitzung mitnehmen, die dabei entsteht. */
async function annehmen(schluessel, daten, cookie) {
  const r = await fetch(`${BASIS}/api/eltern/einladung/${schluessel}`, {
    method: 'POST',
    headers: { ...(cookie ? { cookie } : {}), 'Content-Type': 'application/json' },
    body: JSON.stringify(daten ?? {}),
  })
  return {
    status: r.status, body: await r.json().catch(() => ({})),
    cookie: r.headers.getSetCookie().map(c => c.split(';')[0]).join('; '),
  }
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
  await prisma.kitaStandort.deleteMany({ where: { customerId: { in: [A, C] } } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { unitId: { in: [g1.id, g2.id, GX] } } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: { in: [F1, F2] } } })
  await prisma.timeLog.deleteMany({ where: { employeeId: { in: [F1, F2] } } })
  await prisma.planningUnit.deleteMany({ where: { id: GX } })
  await prisma.location.deleteMany({ where: { id: ORT2 } })
  await prisma.user.deleteMany({ where: { email: { in: Object.values(MAIL) } } })
  await prisma.employee.deleteMany({ where: { id: { in: [F1, F2] } } })
  /*
   * Die Fehlversuche, die diese Prüfung absichtlich erzeugt. Sie zählen je
   * Konto UND je Absenderadresse — blieben sie liegen, liefe die nächste
   * Prüfung, die sich von derselben Adresse anmeldet, in eine Sperre, die
   * mit ihr nichts zu tun hat.
   */
  await prisma.anmeldeversuch.deleteMany({
    where: { OR: [{ kennung: { in: Object.values(MAIL) } }, { createdAt: { gte: START } }] },
  })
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
/*
 * Keine Fehlversuche von dieser Adresse — auch nicht die einer früheren
 * Prüfung. Abschnitt 6 zählt genau zehn ab, und die Sperre je Absender
 * (vierzig in einer Viertelstunde) soll dabei nicht mitreden.
 */
await prisma.anmeldeversuch.deleteMany({})

const hash = await bcrypt.hash('Test1234!', 4)
for (const [id, mail, name] of [[F1, MAIL.f1, 'Prüf Fachkraft Dienst'], [F2, MAIL.f2, 'Prüf Erzieherin Mutter']]) {
  await prisma.employee.create({
    data: {
      id, name, email: mail, role: 'Erzieherin', position: 'Erzieherin',
      weeklyHours: 39, joinedAt: '2024-01-01', locationId: A_ORT, customerId: A,
    },
  })
  await prisma.user.create({
    data: { email: mail, name, role: 'employee', passwordHash: hash, employeeId: id, locationId: A_ORT, customerId: A },
  })
}
await prisma.location.create({
  data: { id: ORT2, customerId: A, name: 'Prüfhaus Zwei', address: 'Prüfweg 2', city: 'Berlin', state: 'BE', adminId: 'ab-pruefung' },
})
await prisma.planningUnit.create({ data: { id: GX, locationId: ORT2, name: 'Prüfgruppe Zwei', type: 'gruppe' } })

const okun = await login('okun@okun.de')
const leitung = await login('leitung@kita-regenbogen.de')   // Standortleitung von A_ORT
const traeger = await login('gf@kita-regenbogen.de')        // Träger-Ebene von A: alle Häuser
const fremd = await login(LEITUNG_C)                        // Leitung des fremden Trägers C
const f1 = await login(MAIL.f1)
const f2 = await login(MAIL.f2)
const U1 = (await prisma.user.findUnique({ where: { email: MAIL.f1 } })).id
const U2 = await prisma.user.findUnique({ where: { email: MAIL.f2 } })

for (const kunde of [A, C]) {
  await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: kunde, aktiv: true })
}
let r   // die jeweils letzte Antwort

const { tag, jetzt } = await (async () => {
  const u = await hole(leitung, '/api/kita/uebersicht')
  return { tag: u.body.tag, jetzt: u.body.jetzt }
})()
check('Ausgangslage: Die Edition ist an, der Server nennt Tag und Uhrzeit des Betriebs',
  /^\d{4}-\d{2}-\d{2}$/.test(tag ?? '') && /^\d{2}:\d{2}$/.test(jetzt ?? ''), `${tag} ${jetzt}`)
const JAHR = Number(tag.slice(0, 4))

/*
 * An A_ORT ist die Hervorhebung „nicht erschienen" für diese Prüfung AUS.
 * Sonst hinge alles, was in Gruppe 1 geschieht, an der Tageszeit: Nach halb
 * zehn gälte jedes Kind ohne Betreuungszeit als nicht erschienen, davor
 * nicht. Die Regel selbst wird in Abschnitt 5 geprüft — im zweiten Haus, wo
 * die Prüfung sie in der Hand hat.
 */
const stelle = (cookie, daten) => sende(cookie, '/api/kita/einstellungen', 'PATCH', daten)
await stelle(leitung, { nichtErschienen: { locationId: A_ORT, an: false } })

const neuesKind = (cookie, vorname, mehr = {}) => sende(cookie, '/api/kita/kinder', 'POST', {
  locationId: A_ORT, vorname, nachname: NAME, betreuungVon: `${JAHR - 1}-08-01`,
  unitId: g1.id, ...mehr,
})
const kontakt = (kindId, daten, cookie = leitung) =>
  sende(cookie, `/api/kita/kinder/${kindId}/kontakte`, 'POST', daten)
const kid = async (...a) => (await neuesKind(...a)).body.kind?.id
const kon = async (...a) => (await kontakt(...a)).body.kontakt?.id

const mia = await kid(leitung, 'Mia')
const ben = await kid(leitung, 'Ben')         // Mias Bruder — dieselben Eltern
const lina = await kid(leitung, 'Lina')       // das Kind der Erzieherin F2
const kFremd = (await sende(fremd, '/api/kita/kinder', 'POST', {
  locationId: C_ORT, vorname: 'Fremd', nachname: NAME, betreuungVon: `${JAHR - 1}-08-01`, unitId: gruppeC.id,
})).body.kind?.id

const mutterMia = await kon(mia, { name: 'Aylin Prüfmutter', verhaeltnis: 'Mutter', telefon: TEL, sorgeberechtigt: true })
const TEL_VATER = '030 5550999'
const vaterMia = await kon(mia, { name: 'Deniz Prüfvater', verhaeltnis: 'Vater', telefon: TEL_VATER, sorgeberechtigt: true })
const omaMia = await kon(mia, {
  name: 'Gerda Prüfoma', verhaeltnis: 'Großmutter', abholberechtigt: true,
  abholenVon: tagPlus(tag, -30), abholenBis: tagPlus(tag, 200),
})
const mutterBen = await kon(ben, { name: 'Aylin Prüfmutter', verhaeltnis: 'Mutter', sorgeberechtigt: true })
const vaterBen = await kon(ben, { name: 'Deniz Prüfvater', verhaeltnis: 'Vater', sorgeberechtigt: true })
const mutterLina = await kon(lina, { name: 'Prüf Erzieherin Mutter', verhaeltnis: 'Mutter', sorgeberechtigt: true })
const elternFremd = (await sende(fremd, `/api/kita/kinder/${kFremd}/kontakte`, 'POST', {
  name: 'Prüf Fremdmutter', sorgeberechtigt: true,
})).body.kontakt?.id
check('Ausgangslage: vier Kinder, ihre Sorgeberechtigten und eine Großmutter mit Vollmacht',
  [mia, ben, lina, kFremd, mutterMia, vaterMia, omaMia, mutterBen, vaterBen, mutterLina, elternFremd].every(Boolean))

const zugang = (cookie, kontaktId, daten) =>
  sende(cookie, `/api/kita/kontakte/${kontaktId}/zugang`, 'POST', daten)
const kontaktZeile = id => prisma.kindKontakt.findUnique({ where: { id } })
/** Der Hash eines eigenen Schlüssels — siehe „Was sie nicht prüfen kann". */
const eigenerSchluessel = async kontaktId => {
  const schluessel = randomBytes(32).toString('base64url')
  await prisma.kindKontakt.update({ where: { id: kontaktId }, data: { einladungHash: hashVon(schluessel) } })
  return schluessel
}

// ══ 1. Die Einladung ═══════════════════════════════════════════════════════
console.log('\n=== 1. Wer eingeladen werden kann — und von wem ===')
check('Eine Fachkraft kann niemanden einladen (403)',
  (await zugang(f1, mutterMia, { email: MAIL.mutter })).status === 403)
check('Die Leitung des fremden Trägers auch nicht — für sie gibt es den Kontakt nicht (404)',
  (await zugang(fremd, mutterMia, { email: MAIL.mutter })).status === 404)
check('Ein Eltern-Zugang für die Großmutter mit Vollmacht: abgewiesen (409) — sie holt ab, mehr nicht',
  (await zugang(leitung, omaMia, { email: MAIL.oma })).status === 409)
const ohneAdresse = []
for (const email of ['', 'kein-at-zeichen', 'a@b', 42, null]) {
  ohneAdresse.push((await zugang(leitung, mutterMia, { email })).status)
}
check('Ohne gültige Adresse wird nicht eingeladen (400)',
  ohneAdresse.every(s => s === 400), ohneAdresse.join(', '))
check('… und bis hierher ist an keinem Kontakt eine Einladung entstanden',
  await prisma.kindKontakt.count({ where: { kindId: { in: [mia, ben, lina] }, einladungHash: { not: null } } }) === 0)

r = await zugang(leitung, mutterMia, { email: `  ${MAIL.mutter.toUpperCase()}  ` })
check('Die Leitung lädt die Mutter ein',
  r.status === 200 && r.body.ok === true && typeof r.body.gesendet === 'boolean' && !!r.body.gueltigBis,
  `HTTP ${r.status} ${JSON.stringify(r.body)}`)
check('Die Antwort enthält den Verweis NICHT — nur, dass und bis wann',
  Object.keys(r.body).every(f => ['ok', 'gesendet', 'gueltigBis', 'hinweis'].includes(f))
    && !JSON.stringify(r.body).includes('einladung/'),
  Object.keys(r.body).join(', '))
let zeile = await kontaktZeile(mutterMia)
check('In der Datenbank steht ein HASH — 64 Hex-Zeichen, kein Schlüssel',
  /^[0-9a-f]{64}$/.test(zeile.einladungHash ?? ''), `${(zeile.einladungHash ?? '').length} Zeichen`)
check('Die Adresse steht verschlüsselt (k1.…), kleingeschrieben und ohne Leerraum gespeichert',
  zeile.emailVerschluesselt?.startsWith('k1.') && !zeile.emailVerschluesselt.includes('pruefung.test')
    && (await hole(leitung, `/api/kita/kinder/${mia}`)).body.kontakte
      ?.find(c => c.id === mutterMia)?.zugang?.email === MAIL.mutter)
const tageGueltig = (zeile.einladungBis.getTime() - Date.now()) / 86400000
check('Die Einladung gilt sieben Tage',
  tageGueltig > 6.9 && tageGueltig < 7.1, `${tageGueltig.toFixed(2)} Tage`)
check('Die Akte zeigt der Leitung: eingeladen',
  (await hole(leitung, `/api/kita/kinder/${mia}`)).body.kontakte
    ?.find(c => c.id === mutterMia)?.zugang?.stand === 'eingeladen')
check('GEGENPROBE: Beim Vater steht „keiner", bei der Großmutter ist ein Zugang gar nicht möglich',
  await (async () => {
    const k = (await hole(leitung, `/api/kita/kinder/${mia}`)).body.kontakte ?? []
    const v = k.find(c => c.id === vaterMia)?.zugang
    const o = k.find(c => c.id === omaMia)?.zugang
    return v?.stand === 'keiner' && v.moeglich === true && o?.stand === 'keiner' && o.moeglich === false
  })())

console.log('\n=== 1b. Annehmen: ein neues Konto ===')
check('Ein erfundener Schlüssel öffnet nichts (404)',
  (await fetch(`${BASIS}/api/eltern/einladung/${randomBytes(32).toString('base64url')}`)).status === 404)
const sMutter = await eigenerSchluessel(mutterMia)
r = await fetch(`${BASIS}/api/eltern/einladung/${sMutter}`).then(async x => ({ status: x.status, body: await x.json() }))
check('Die Einladung nennt die Einrichtung und die eingeladene Adresse',
  r.status === 200 && r.body.email === MAIL.mutter && typeof r.body.einrichtung === 'string'
    && r.body.einrichtung.length > 2 && r.body.kontoVorhanden === false,
  JSON.stringify(r.body))
check('… aber nicht, um welches Kind es geht',
  !JSON.stringify(r.body).includes('Mia') && !JSON.stringify(r.body).includes(NAME)
    && !JSON.stringify(r.body).includes('Prüfmutter'))

r = await annehmen(sMutter, { passwort: 'kurz' })
check('Ein schwaches Kennwort wird abgewiesen (400) — es entsteht kein Konto',
  r.status === 400 && !(await prisma.user.findUnique({ where: { email: MAIL.mutter } })),
  `HTTP ${r.status}`)
r = await annehmen(sMutter, { passwort: PASSWORT })
const kontoMutter = await prisma.user.findUnique({ where: { email: MAIL.mutter } })
check('Mit einem guten Kennwort entsteht der Zugang (201) — Rolle „sorgeberechtigt", beim richtigen Träger',
  r.status === 201 && kontoMutter?.role === 'sorgeberechtigt' && kontoMutter.customerId === A
    && kontoMutter.employeeId === null,
  `HTTP ${r.status}, Rolle ${kontoMutter?.role}`)
zeile = await kontaktZeile(mutterMia)
check('Der Kontakt ist mit dem Konto verknüpft, der Hash der Einladung ist weg',
  zeile.userId === kontoMutter?.id && zeile.einladungHash === null && zeile.einladungBis === null)
const mutter = r.cookie
check('Wer annimmt, ist gleich angemeldet — und sieht sein Kind',
  !!mutter && (await hole(mutter, '/api/eltern/kinder')).body.kinder?.[0]?.id === mia)
check('… und kann sich danach mit dem gewählten Kennwort anmelden',
  !!(await login(MAIL.mutter, PASSWORT).catch(() => null)))
check('Derselbe Verweis ein zweites Mal: geht nicht mehr (404)',
  (await annehmen(sMutter, { passwort: PASSWORT })).status === 404
    && await prisma.user.count({ where: { email: MAIL.mutter } }) === 1)

console.log('\n=== 1c. Annehmen: abgelaufen, widerrufen ===')
await zugang(leitung, vaterMia, { email: MAIL.vater })
let sVater = await eigenerSchluessel(vaterMia)
await prisma.kindKontakt.update({ where: { id: vaterMia }, data: { einladungBis: new Date(Date.now() - 60000) } })
check('Eine abgelaufene Einladung lässt sich weder ansehen noch annehmen (410)',
  (await fetch(`${BASIS}/api/eltern/einladung/${sVater}`)).status === 410
    && (await annehmen(sVater, { passwort: PASSWORT })).status === 410
    && !(await prisma.user.findUnique({ where: { email: MAIL.vater } })))
check('Die Akte zeigt der Leitung: abgelaufen',
  (await hole(leitung, `/api/kita/kinder/${mia}`)).body.kontakte
    ?.find(c => c.id === vaterMia)?.zugang?.stand === 'abgelaufen')

await zugang(leitung, vaterMia, { email: MAIL.vater })       // erneut einladen
sVater = await eigenerSchluessel(vaterMia)
await prisma.kindKontakt.update({ where: { id: vaterMia }, data: { status: 'gemeldet' } })
check('Ist der Kontakt nicht (mehr) bestätigt, gilt die Einladung nicht (410)',
  (await annehmen(sVater, { passwort: PASSWORT })).status === 410
    && !(await prisma.user.findUnique({ where: { email: MAIL.vater } })))
await prisma.kindKontakt.update({ where: { id: vaterMia }, data: { status: 'bestaetigt' } })
r = await annehmen(sVater, { passwort: PASSWORT })
const kontoVater = await prisma.user.findUnique({ where: { email: MAIL.vater } })
const vater = r.cookie
check('GEGENPROBE: Wieder bestätigt, nimmt der Vater an (201)',
  r.status === 201 && kontoVater?.role === 'sorgeberechtigt')

console.log('\n=== 1d. Annehmen: Es gibt das Konto schon — die Erzieherin mit eigenem Kind ===')
await zugang(leitung, mutterLina, { email: MAIL.f2 })
const sF2 = await eigenerSchluessel(mutterLina)
r = await fetch(`${BASIS}/api/eltern/einladung/${sF2}`).then(async x => ({ status: x.status, body: await x.json() }))
check('Die Einladung sagt: Zu dieser Adresse gibt es bereits ein Konto',
  r.status === 200 && r.body.kontoVorhanden === true && r.body.angemeldetAlsDieses === false)
r = await annehmen(sF2, { passwort: 'Übernahme-Versuch-1!' })
check('Ohne Anmeldung wird NICHT verknüpft (401, ANMELDEN) — der Verweis allein reicht nicht',
  r.status === 401 && r.body.code === 'ANMELDEN' && (await kontaktZeile(mutterLina)).userId === null,
  `HTTP ${r.status} ${r.body.code}`)
r = await annehmen(sF2, { passwort: 'Übernahme-Versuch-1!' }, mutter)
check('Mit der Anmeldung EINES ANDEREN auch nicht (401)',
  r.status === 401 && (await kontaktZeile(mutterLina)).userId === null)
let kontoF2 = await prisma.user.findUnique({ where: { email: MAIL.f2 } })
check('Das bestehende Konto ist dabei unverändert: Rolle, Kennwort, Mitarbeiterbezug',
  kontoF2.role === 'employee' && kontoF2.passwordHash === U2.passwordHash && kontoF2.employeeId === F2)
r = await hole(f2, `/api/eltern/einladung/${sF2}`)
check('Angemeldet als sie selbst: Die Einladung erkennt das Konto',
  r.body.angemeldetAlsDieses === true)
r = await annehmen(sF2, {}, f2)
kontoF2 = await prisma.user.findUnique({ where: { email: MAIL.f2 } })
check('Sie verknüpft ihr Kind mit ihrem Konto (200)',
  r.status === 200 && r.body.verknuepft === true && (await kontaktZeile(mutterLina)).userId === kontoF2.id,
  `HTTP ${r.status} ${JSON.stringify(r.body)}`)
check('… und bleibt Erzieherin: Rolle, Kennwort und Mitarbeiterbezug sind dieselben',
  kontoF2.role === 'employee' && kontoF2.passwordHash === U2.passwordHash && kontoF2.employeeId === F2
    && !!(await login(MAIL.f2).catch(() => null)))
r = await hole(f2, '/api/auth/me')
check('Ihr Konto weiß jetzt: Elternteil von einem Kind (für den Menüpunkt)',
  r.body.user?.role === 'employee' && r.body.user.elternVon === 1, JSON.stringify(r.body.user))
check('GEGENPROBE: Die Fachkraft ohne eigenes Kind hat diesen Menüpunkt nicht',
  (await hole(f1, '/api/auth/me')).body.user?.elternVon === 0)

console.log('\n=== 1e. Annehmen: ein Konto bei einem ANDEREN Träger ===')
await zugang(leitung, mutterBen, { email: LEITUNG_C })
const sFalsch = await eigenerSchluessel(mutterBen)
r = await annehmen(sFalsch, {}, fremd)
check('Ein Konto eines anderen Trägers wird nicht an ein Kind dieses Trägers gehängt (409)',
  r.status === 409 && r.body.code === 'ANDERES_UNTERNEHMEN' && (await kontaktZeile(mutterBen)).userId === null,
  `HTTP ${r.status} ${r.body.code}`)
// Die Mutter bekommt Ben auf dem richtigen Weg: zweite Einladung, sie ist angemeldet.
await zugang(leitung, mutterBen, { email: MAIL.mutter })
r = await annehmen(await eigenerSchluessel(mutterBen), {}, mutter)
check('Zweites Kind derselben Mutter: Die Einladung verknüpft es mit ihrem bestehenden Zugang',
  r.status === 200 && r.body.verknuepft === true
    && (await prisma.user.count({ where: { email: MAIL.mutter } })) === 1)
await zugang(leitung, vaterBen, { email: MAIL.vater })
await annehmen(await eigenerSchluessel(vaterBen), {}, vater)
check('Eine zweite Einladung an einen Kontakt, der schon einen Zugang hat: abgewiesen (409)',
  (await zugang(leitung, mutterMia, { email: MAIL.mutter })).status === 409)

// ══ 2. Das Tor ═════════════════════════════════════════════════════════════
console.log('\n=== 2. Das eigene Kind — und kein anderes ===')
const sicht = cookie => hole(cookie, '/api/eltern/kinder')
r = await sicht(mutter)
check('Die Mutter sieht genau ihre beiden Kinder',
  r.status === 200 && r.body.kinder?.length === 2
    && r.body.kinder.map(k => k.id).sort().join() === [mia, ben].sort().join(),
  r.body.kinder?.map(k => k.vorname).join(', '))
check('In ihrer Antwort steht nichts von Lina, nichts vom fremden Träger',
  !JSON.stringify(r.body).includes('Lina') && !JSON.stringify(r.body).includes('Fremd')
    && !JSON.stringify(r.body).includes(lina) && !JSON.stringify(r.body).includes(kFremd))
check('… und keine Konto-Kennung einer Fachkraft oder des anderen Elternteils',
  !JSON.stringify(r.body).includes(U1) && !JSON.stringify(r.body).includes(kontoVater.id))
check('Sie sieht bei ihrem Kind, wer abholen darf — und welcher Kontakt sie selbst ist',
  r.body.kinder.find(k => k.id === mia).kontakte.some(c => c.id === mutterMia && c.ichSelbst === true)
    && r.body.kinder.find(k => k.id === mia).kontakte.some(c => c.id === omaMia && c.darfHeuteAbholen === true))
/*
 * WER abholen darf, sehen beide Eltern. Unter welcher NUMMER jemand zu
 * erreichen ist, erfährt der eine nicht über den anderen — bei getrennt
 * lebenden Eltern wäre die App der Kita sonst der Weg, auf dem der Vater
 * die neue Nummer der Mutter bekommt.
 */
check('Die Mutter sieht ihre eigene Nummer — die des Vaters NICHT',
  JSON.stringify(r.body).includes(TEL) && !JSON.stringify(r.body).includes('5550999')
    && r.body.kinder.find(k => k.id === mia).kontakte.find(c => c.id === vaterMia)?.telefon === null
    && r.body.kinder.find(k => k.id === mia).kontakte.find(c => c.id === vaterMia)?.name === 'Deniz Prüfvater',
  JSON.stringify(r.body.kinder.find(k => k.id === mia).kontakte.map(c => [c.name, c.telefon])))
check('GEGENPROBE: Der Vater sieht seine eigene — und die der Mutter nicht',
  await (async () => {
    const v = JSON.stringify((await sicht(vater)).body)
    return v.includes(TEL_VATER) && !v.includes('5550777')
  })())
check('Die Erzieherin sieht als Mutter genau Lina',
  (await sicht(f2)).body.kinder?.map(k => k.id).join() === lina)

// Jede Schnittstelle der Eltern mit einem Kind, das nicht das eigene ist.
const fremdeKinder = [['aus derselben Kita', lina], ['eines fremden Trägers', kFremd], ['das es nicht gibt', 'gibt-es-nicht']]
const abwLina = (await sende(leitung, '/api/kita/abwesenheit', 'POST', { kindId: lina, von: tagPlus(tag, 3), bis: tagPlus(tag, 3) })).body.abwesenheit?.id
for (const [wessen, kindId] of fremdeKinder) {
  const antworten = [
    await sende(mutter, '/api/eltern/meldung', 'POST', { kindId, aktion: 'da' }),
    await sende(mutter, '/api/eltern/abwesenheit', 'POST', { kindId, von: tag, bis: tag }),
    await sende(mutter, '/api/eltern/antwort', 'POST', { kindId, antwort: 'spaeter' }),
    await sende(mutter, '/api/eltern/kontakte', 'POST', {
      kindIds: [kindId], name: 'Prüftante Eins', abholberechtigt: true,
      abholenVon: tag, abholenBis: tagPlus(tag, 30), passwort: PASSWORT,
    }),
  ]
  check(`Ein Kind ${wessen}: melden, abmelden, antworten, Abholperson eintragen — viermal 404`,
    antworten.every(a => a.status === 404), antworten.map(a => a.status).join(', '))
}
check('… alle drei sehen von außen gleich aus (dieselbe Antwort) — kein Durchprobieren von Kennungen',
  await (async () => {
    const koerper = []
    for (const [, kindId] of fremdeKinder) {
      koerper.push(JSON.stringify((await sende(mutter, '/api/eltern/meldung', 'POST', { kindId, aktion: 'da' })).body))
    }
    return new Set(koerper).size === 1
  })())
check('… und nichts davon ist entstanden',
  await prisma.kindAufenthalt.count({ where: { kindId: { in: [lina, kFremd] } } }) === 0
    && await prisma.kindAbwesenheit.count({ where: { kindId: { in: [lina, kFremd] }, gemeldetVon: kontoMutter.id } }) === 0
    && await prisma.kindKontakt.count({ where: { eingetragenVon: kontoMutter.id } }) === 0)
check('Eine fremde Abmeldung zurücknehmen, einen fremden Kontakt zurücknehmen: 404',
  (await sende(mutter, `/api/eltern/abwesenheit/${abwLina}`, 'DELETE')).status === 404
    && (await sende(mutter, `/api/eltern/kontakte/${mutterLina}`, 'PATCH', { aktion: 'widerrufen' })).status === 404
    && !!(await prisma.kindAbwesenheit.findUnique({ where: { id: abwLina } })))
r = await sende(mutter, '/api/eltern/kontakte', 'POST', {
  kindIds: [mia, lina], name: 'Prüftante Zwei', abholberechtigt: true,
  abholenVon: tag, abholenBis: tagPlus(tag, 30), passwort: PASSWORT,
})
check('Eigenes und fremdes Kind in EINER Anfrage: 404 — und auch für das eigene entsteht nichts',
  r.status === 404 && await prisma.kindKontakt.count({ where: { eingetragenVon: kontoMutter.id } }) === 0)

console.log('\n=== 2b. Woran der Zugang hängt ===')
check('OKUN ist nie Elternteil — der Eltern-Bereich ist für OKUN zu (403)',
  (await sicht(okun)).status === 403)
check('Eine Fachkraft ohne eigenes Kind: zu (403, KEIN_KIND)',
  await (async () => { const a = await sicht(f1); return a.status === 403 && a.body.code === 'KEIN_KIND' })())

// Ein Zugang an einem Kontakt, der NICHT sorgeberechtigt ist.
const kontoOma = await prisma.user.create({
  data: { email: MAIL.oma, name: 'Gerda Prüfoma', role: 'sorgeberechtigt', passwordHash: hash, customerId: A },
})
await prisma.kindKontakt.update({ where: { id: omaMia }, data: { userId: kontoOma.id } })
const oma = await login(MAIL.oma)
r = await sicht(oma)
check('„Abholberechtigt" allein gibt keinen Zugang — auch nicht mit Konto und bestätigter Vollmacht (403)',
  r.status === 403 && r.body.code === 'KEIN_KIND', `HTTP ${r.status} ${r.body.code}`)
await prisma.kindKontakt.update({ where: { id: omaMia }, data: { userId: null } })

// Ein sorgeberechtigter Kontakt, der noch nicht bestätigt ist.
await prisma.kindKontakt.update({ where: { id: vaterMia }, data: { status: 'gemeldet' } })
r = await sicht(vater)
check('Ist ein Kontakt nicht bestätigt, fällt dieses Kind weg — das andere bleibt',
  r.status === 200 && r.body.kinder?.map(k => k.id).join() === ben)
await prisma.kindKontakt.update({ where: { id: vaterMia }, data: { status: 'bestaetigt' } })
check('GEGENPROBE: Wieder bestätigt, sieht der Vater beide',
  (await sicht(vater)).body.kinder?.length === 2)

// Die Betreuung ist beendet.
await prisma.kind.update({ where: { id: lina }, data: { betreuungBis: tagPlus(tag, -1) } })
r = await sicht(f2)
check('Endet die Betreuung, endet der Zugang zu diesem Kind (403, KEIN_KIND)',
  r.status === 403 && r.body.code === 'KEIN_KIND')
await prisma.kind.update({ where: { id: lina }, data: { betreuungBis: null } })
check('GEGENPROBE: Läuft sie wieder, ist das Kind wieder da',
  (await sicht(f2)).body.kinder?.length === 1)

// ══ 3. Melden und bestätigen ═══════════════════════════════════════════════
console.log('\n=== 3. Eltern melden — die Gruppe bestätigt ===')
await prisma.scheduleEntry.create({
  data: { employeeId: F1, shiftId: schicht.id, date: tag, locationId: A_ORT, gruppe: g1.id, ...dienstUmJetzt(jetzt) },
})
await prisma.timeLog.create({
  data: { employeeId: F1, date: tag, clockIn: jetzt, clockInAt: new Date(), locationId: A_ORT },
})
const liste = async () => (await hole(f1, '/api/kita/gruppe')).body
const inListe = async kindId => (await liste()).kinder?.find(k => k.id === kindId)
const melde = (cookie, kindId, aktion = 'da') =>
  sende(cookie, '/api/eltern/meldung', 'POST', { kindId, aktion })
const buche = (cookie, daten) => sende(cookie, '/api/kita/aufenthalt', 'POST', daten)
const aufenthalte = kindId => prisma.kindAufenthalt.findMany({ where: { kindId, datum: tag }, orderBy: { kommen: 'asc' } })

let l = await liste()
check('Ausgangslage: Die Fachkraft im Dienst sieht ihre Gruppe, niemand ist da, nichts ist gemeldet',
  l.gruppe?.id === g1.id && l.zahlen?.da === 0 && l.zahlen.gemeldet === 0
    && l.kinder.find(k => k.id === mia)?.stand === 'erwartet',
  JSON.stringify(l.zahlen))

r = await melde(mutter, mia)
let zeilen = await aufenthalte(mia)
check('Die Mutter meldet Mia als angekommen (201)',
  r.status === 201 && r.body.gemeldet === true && zeilen.length === 1
    && zeilen[0].kommenQuelle === 'eltern' && zeilen[0].kommenVon === kontoMutter.id,
  `HTTP ${r.status}`)
check('Die Meldung ist UNBESTÄTIGT gespeichert',
  zeilen[0].bestaetigtAm === null && zeilen[0].bestaetigtVon === null)
l = await liste()
check('In der Gruppenliste steht Mia als „gemeldet" — NICHT als da',
  l.kinder.find(k => k.id === mia)?.stand === 'gemeldet' && l.zahlen.da === 0 && l.zahlen.gemeldet === 1,
  JSON.stringify(l.zahlen))
check('Die Mutter sieht: gemeldet, wartet auf die Gruppe',
  await (async () => {
    const k = (await sicht(mutter)).body.kinder.find(x => x.id === mia)
    return k.heute.stand === 'gemeldet' && k.heute.gemeldet === true && k.heute.aufenthalte[0].bestaetigt === false
  })())
check('Solange die Meldung offen ist, lässt sich die Gruppe nicht durchzählen (409) — mit keiner Zahl',
  await (async () => {
    const a = await sende(f1, '/api/kita/gruppe/bestaetigen', 'POST', { anwesend: 0 })
    const b = await sende(f1, '/api/kita/gruppe/bestaetigen', 'POST', { anwesend: 1 })
    return a.status === 409 && a.body.grund === 'meldungen_offen' && b.status === 409
      && await prisma.kitaGruppenbestaetigung.count({ where: { unitId: g1.id, datum: tag } }) === 0
  })())
r = await melde(mutter, mia)
check('Noch einmal „ist da": keine zweite Zeile',
  r.status === 200 && r.body.schonSo === true && (await aufenthalte(mia)).length === 1)
check('Der Vater kann die Meldung der Mutter nicht zurücknehmen (409)',
  (await melde(vater, mia, 'zurueck')).status === 409 && (await aufenthalte(mia)).length === 1)
r = await melde(mutter, mia, 'zurueck')
check('Die Mutter nimmt ihre eigene Meldung zurück — die Zeile ist weg, Mia wieder „erwartet"',
  r.status === 200 && (await aufenthalte(mia)).length === 0 && (await inListe(mia)).stand === 'erwartet')

await melde(mutter, mia)
const gemeldetUm = (await aufenthalte(mia))[0].kommen
r = await buche(f1, { kindId: mia, aktion: 'kommen' })
zeilen = await aufenthalte(mia)
check('Die Fachkraft bestätigt: aus der Meldung wird die Anwesenheit — kein zweiter Aufenthalt',
  r.status === 200 && r.body.bestaetigt === true && zeilen.length === 1,
  `HTTP ${r.status} ${JSON.stringify(r.body)}`)
check('… mit der Uhrzeit der Eltern, und daneben steht, wer bestätigt hat',
  zeilen[0].kommen === gemeldetUm && zeilen[0].kommenQuelle === 'eltern'
    && zeilen[0].bestaetigtVon === U1 && zeilen[0].bestaetigtAm !== null)
l = await liste()
check('Jetzt ist Mia da: 1 da, 0 gemeldet',
  l.kinder.find(k => k.id === mia)?.stand === 'da' && l.zahlen.da === 1 && l.zahlen.gemeldet === 0,
  JSON.stringify(l.zahlen))
check('GEGENPROBE: Jetzt lässt sich durchzählen — mit der richtigen Zahl',
  (await sende(f1, '/api/kita/gruppe/bestaetigen', 'POST', { anwesend: 1 })).status === 200)
check('Nach der Bestätigung nimmt die Mutter nichts mehr zurück (409)',
  (await melde(mutter, mia, 'zurueck')).status === 409 && (await aufenthalte(mia)).length === 1)
check('Eine bestätigte Anwesenheit lässt sich nicht „zurückweisen" (409) — sie bleibt',
  (await buche(f1, { kindId: mia, aktion: 'ablehnen' })).status === 409 && (await aufenthalte(mia)).length === 1)

await melde(mutter, ben)
check('Eltern können eine Meldung nicht selbst bestätigen — der Weg der Gruppe ist für sie zu (403)',
  (await buche(mutter, { kindId: ben, aktion: 'kommen' })).status === 403
    && (await aufenthalte(ben))[0].bestaetigtAm === null)
r = await buche(f1, { kindId: ben, aktion: 'ablehnen' })
check('Die Fachkraft weist Bens Meldung zurück: Die Zeile ist weg, Ben wieder „erwartet"',
  r.status === 200 && r.body.abgelehnt === true && (await aufenthalte(ben)).length === 0
    && (await inListe(ben)).stand === 'erwartet')
check('Ohne offene Meldung gibt es nichts zurückzuweisen (409)',
  (await buche(f1, { kindId: ben, aktion: 'ablehnen' })).status === 409)

await melde(mutter, ben)
r = await buche(f1, { kindId: ben, aktion: 'gehen', abgeholtVonKontaktId: vaterBen })
zeilen = await aufenthalte(ben)
check('Wer ein gemeldetes Kind herausgibt, hat es gesehen: „Geht" bestätigt die Meldung mit',
  r.status === 200 && zeilen.length === 1 && zeilen[0].gehen !== null
    && zeilen[0].bestaetigtVon === U1 && zeilen[0].abgeholtVonKontaktId === vaterBen)

const sperre = await wartetAufSperre(`kita-aufenthalt:${lina}`, () => melde(f2, lina))
check('Die Meldung der Eltern WARTET, solange an demselben Kind gebucht wird (Sperre je Kind)',
  sperre.wartete && sperre.antwort.status === 201 && (await aufenthalte(lina)).length === 1,
  `gewartet: ${sperre.wartete}, danach HTTP ${sperre.antwort.status}`)
await buche(f1, { kindId: lina, aktion: 'ablehnen' })

const ohneGruppe = await kid(leitung, 'Ohnegruppe', { unitId: undefined })
const kOhne = await kon(ohneGruppe, { name: 'Aylin Prüfmutter', sorgeberechtigt: true })
await prisma.kindKontakt.update({ where: { id: kOhne }, data: { userId: kontoMutter.id } })
r = await melde(mutter, ohneGruppe)
check('Ein Kind ohne Gruppe lässt sich nicht melden (409) — es stünde in keiner Liste, niemand könnte bestätigen',
  r.status === 409 && r.body.grund === 'keine_gruppe' && (await aufenthalte(ohneGruppe)).length === 0)
await prisma.kindKontakt.delete({ where: { id: kOhne } })

// ══ 4. Abmelden ════════════════════════════════════════════════════════════
console.log('\n=== 4. Abmelden durch Eltern ===')
const abmelden = (cookie, daten) => sende(cookie, '/api/eltern/abwesenheit', 'POST', daten)
r = await abmelden(mutter, { kindId: mia, von: tagPlus(tag, 1), bis: tagPlus(tag, 2), grund: 'Fieber seit gestern' })
const abw = r.body.abwesenheit?.id
const rohAbw = await prisma.kindAbwesenheit.findUnique({ where: { id: abw } })
check('Die Mutter meldet Mia für morgen und übermorgen ab (201)',
  r.status === 201 && !!abw && rohAbw.gemeldetVon === kontoMutter.id)
check('Der Grund steht verschlüsselt in der Datenbank',
  rohAbw.grundVerschluesselt?.startsWith('k1.') && !rohAbw.grundVerschluesselt.includes('Fieber'))
check('Rückwirkend lässt sich nicht abmelden (400)',
  (await abmelden(mutter, { kindId: mia, von: tagPlus(tag, -3), bis: tagPlus(tag, -1) })).status === 400)
check('Ein Ende vor dem Anfang, mehr als ein Jahr, kein Datum: jeweils 400',
  (await abmelden(mutter, { kindId: mia, von: tagPlus(tag, 5), bis: tagPlus(tag, 4) })).status === 400
    && (await abmelden(mutter, { kindId: mia, von: tag, bis: tagPlus(tag, 400) })).status === 400
    && (await abmelden(mutter, { kindId: mia, von: 'morgen' })).status === 400)
check('Beide Eltern sehen die Abmeldung, die Mutter mit dem Grund',
  (await sicht(vater)).body.kinder.find(k => k.id === mia).abwesenheiten.some(a => a.id === abw)
    && (await sicht(mutter)).body.kinder.find(k => k.id === mia).abwesenheiten
      .find(a => a.id === abw)?.grund === 'Fieber seit gestern')
check('„Mia kommt doch": Auch der Vater kann die Abmeldung der Mutter zurücknehmen',
  (await sende(vater, `/api/eltern/abwesenheit/${abw}`, 'DELETE')).status === 200
    && !(await prisma.kindAbwesenheit.findUnique({ where: { id: abw } })))

// ══ 5. Nicht erschienen ════════════════════════════════════════════════════
console.log('\n=== 5. Nicht erschienen — je Haus eingestellt ===')
const regeln = async cookie => (await hole(cookie, '/api/kita/einstellungen')).body.nichtErschienen ?? []
const regel = async (cookie, ort) => (await regeln(cookie)).find(x => x.locationId === ort)
check('Die Träger-Ebene sieht die Regel jedes Hauses, die Standortleitung nur die ihres eigenen',
  (await regeln(traeger)).some(x => x.locationId === ORT2) && (await regeln(traeger)).some(x => x.locationId === A_ORT)
    && (await regeln(leitung)).map(x => x.locationId).join() === A_ORT)
check('Voreinstellung im neuen Haus: an, 60 Minuten, 09:30 — und die Nachricht an die Eltern AUS',
  await (async () => {
    const x = await regel(traeger, ORT2)
    return x.an === true && x.karenzMinuten === 60 && x.hausUhrzeit === '09:30' && x.elternBenachrichtigen === false
  })(), JSON.stringify(await regel(traeger, ORT2)))
check('Eine Fachkraft stellt nichts ein (403)',
  (await stelle(f1, { nichtErschienen: { locationId: A_ORT, karenzMinuten: 30 } })).status === 403)
check('Die Leitung des einen Hauses stellt NICHT die Regel des anderen (404)',
  (await stelle(leitung, { nichtErschienen: { locationId: ORT2, karenzMinuten: 30 } })).status === 404
    && (await regel(traeger, ORT2)).karenzMinuten === 60)
check('… und auch nicht die eines fremden Trägers',
  (await stelle(leitung, { nichtErschienen: { locationId: C_ORT, karenzMinuten: 30 } })).status === 404
    && await prisma.kitaStandort.count({ where: { locationId: C_ORT } }) === 0)
const unsinn = []
for (const n of [
  { karenzMinuten: 5 }, { karenzMinuten: 600 }, { karenzMinuten: '30' }, { karenzMinuten: 30.5 },
  { hausUhrzeit: '25:00' }, { hausUhrzeit: 'halb zehn' }, { an: 'false' }, { elternBenachrichtigen: 1 }, {},
]) unsinn.push((await stelle(traeger, { nichtErschienen: { locationId: ORT2, ...n } })).status)
check('Karenz außerhalb 15–240, keine Uhrzeit, „false" als Text, leere Angabe: jeweils 400',
  unsinn.every(s => s === 400), unsinn.join(', '))
r = await stelle(leitung, { nichtErschienen: { locationId: A_ORT, karenzMinuten: 30 } })
check('Die Leitung stellt ihr EIGENES Haus — das andere bleibt, wie es war',
  r.status === 200 && (await regel(leitung, A_ORT)).karenzMinuten === 30
    && (await regel(traeger, ORT2)).karenzMinuten === 60)

// Kinder im zweiten Haus.
const imHaus2 = (vorname, mehr = {}) => kid(traeger, vorname, { locationId: ORT2, unitId: GX, ...mehr })
const nora = await imHaus2('Nora')      // keine Betreuungszeit → es gilt die Hausuhrzeit
const otto = await imHaus2('Otto')      // Betreuungszeit nur an einem ANDEREN Wochentag
const paul = await imHaus2('Paul')      // heute abgemeldet
const wochentag = (() => { const d = new Date(`${tag}T12:00:00Z`).getUTCDay(); return d === 0 ? 7 : d })()
await sende(traeger, `/api/kita/kinder/${otto}`, 'PATCH', {
  zeiten: [{ wochentag: wochentag % 7 + 1, von: '08:00', bis: '12:00' }],
})
await sende(traeger, '/api/kita/abwesenheit', 'POST', { kindId: paul, von: tag, bis: tag })
const mutterNora = await kon(nora, { name: 'Aylin Prüfmutter', sorgeberechtigt: true }, traeger)
await prisma.kindKontakt.update({ where: { id: mutterNora }, data: { userId: kontoMutter.id } })
const haus2 = async () => (await hole(traeger, `/api/kita/gruppe?unitId=${GX}`)).body
const imHaus = async kindId => (await haus2()).kinder?.find(k => k.id === kindId)

await stelle(traeger, { nichtErschienen: { locationId: ORT2, hausUhrzeit: '00:00', karenzMinuten: 15 } })
l = await haus2()
check('Steht heute NIEMAND im Dienstplan des Hauses, gilt dort kein Kind als nicht erschienen',
  l.kinder?.length === 3 && l.kinder.every(k => k.nichtErschienen === null) && l.zahlen.nichtErschienen === 0,
  JSON.stringify(l.zahlen))
await hole(traeger, '/api/kita/uebersicht')
check('… und es entsteht auch keine Meldung',
  await prisma.kindMeldung.count({ where: { kindId: { in: [nora, otto, paul] } } }) === 0)

await prisma.scheduleEntry.create({
  data: { employeeId: F2, shiftId: schicht.id, date: tag, locationId: ORT2, gruppe: GX, ...dienstUmJetzt(jetzt) },
})
l = await haus2()
check('GEGENPROBE: Mit einem Dienst heute gilt Nora als nicht erschienen — seit 00:00',
  l.kinder.find(k => k.id === nora)?.nichtErschienen?.seit === '00:00'
    && l.kinder.find(k => k.id === nora).nichtErschienen.antwort === null,
  JSON.stringify(l.kinder.find(k => k.id === nora)?.nichtErschienen))
check('Otto hat heute keinen Betreuungstag, Paul ist abgemeldet: beide gelten NICHT als nicht erschienen',
  l.kinder.find(k => k.id === otto)?.nichtErschienen === null
    && l.kinder.find(k => k.id === paul)?.nichtErschienen === null
    && l.kinder.find(k => k.id === paul).stand === 'abgemeldet')
check('Die Zahl: genau 1 nicht erschienen',
  l.zahlen.nichtErschienen === 1, JSON.stringify(l.zahlen))
check('GEGENPROBE: Im ersten Haus ist die Hervorhebung aus — dort gilt niemand als nicht erschienen',
  (await liste()).zahlen.nichtErschienen === 0
    && (await liste()).kinder.every(k => k.nichtErschienen === null))

await stelle(traeger, { nichtErschienen: { locationId: ORT2, an: false } })
check('Ausgeschaltet: niemand hervorgehoben',
  (await haus2()).zahlen.nichtErschienen === 0)
await stelle(traeger, { nichtErschienen: { locationId: ORT2, an: true } })

r = await hole(traeger, '/api/kita/uebersicht')
const meldungen = kindId => prisma.kindMeldung.findMany({ where: { kindId, datum: tag } })
check('Öffnet die Leitung ihre Übersicht, entsteht für Nora GENAU EINE Meldung',
  (await meldungen(nora)).length === 1 && (await meldungen(nora))[0].art === 'nicht_erschienen')
check('… für Otto und Paul keine, und im ersten Haus (Regel aus) auch keine',
  (await meldungen(otto)).length === 0 && (await meldungen(paul)).length === 0
    && await prisma.kindMeldung.count({ where: { kindId: { in: [mia, ben, lina] } } }) === 0)
check('Die Übersicht zählt sie mit',
  r.body.summe?.nichtErschienen === 1
    && r.body.gruppen?.find(g => g.id === GX)?.zahlen?.nichtErschienen === 1,
  JSON.stringify(r.body.summe))
check('Die Eltern sind NICHT benachrichtigt worden — das ist von Haus aus ausgeschaltet',
  (await meldungen(nora))[0].elternBenachrichtigtAm === null)
await hole(traeger, '/api/kita/uebersicht')
await hole(traeger, '/api/kita/uebersicht')
check('Noch zweimal geöffnet: Es bleibt bei einer Meldung',
  (await meldungen(nora)).length === 1)

console.log('\n=== 5b. Die Antwort der Eltern ===')
const antworte = (cookie, kindId, antwort) => sende(cookie, '/api/eltern/antwort', 'POST', { kindId, antwort })
check('Die Mutter findet die Frage bei Nora vor — bei Mia nicht',
  await (async () => {
    const k = (await sicht(mutter)).body.kinder
    return k.find(x => x.id === nora)?.heute?.nichtErschienen?.antwort === null
      && k.find(x => x.id === mia)?.heute?.nichtErschienen === null
  })())
check('Eine Antwort, die es nicht gibt: 400',
  (await antworte(mutter, nora, 'vielleicht')).status === 400)
check('Der Vater ist an Nora nicht eingetragen — er kann für sie nicht antworten (404)',
  (await antworte(vater, nora, 'spaeter')).status === 404 && (await meldungen(nora))[0].antwort === null)
r = await antworte(mutter, nora, 'spaeter')
check('„Wir kommen später": Die Antwort steht an der Meldung',
  r.status === 200 && (await meldungen(nora))[0].antwort === 'spaeter'
    && (await meldungen(nora))[0].antwortVon === kontoMutter.id)
check('… die Gruppe sieht sie sofort — Nora bleibt aber „nicht erschienen", bis sie da ist',
  (await imHaus(nora)).nichtErschienen?.antwort === 'spaeter' && (await haus2()).zahlen.nichtErschienen === 1)
r = await antworte(mutter, nora, 'abgemeldet')
check('„Heute nicht da": Nora ist für heute abgemeldet',
  r.status === 200 && (await imHaus(nora)).stand === 'abgemeldet'
    && await prisma.kindAbwesenheit.count({ where: { kindId: nora, von: tag, bis: tag, gemeldetVon: kontoMutter.id } }) === 1)
check('… und gilt nicht mehr als nicht erschienen',
  (await imHaus(nora)).nichtErschienen === null && (await haus2()).zahlen.nichtErschienen === 0)
r = await antworte(mutter, nora, 'spaeter')
check('Eine Antwort danach ändert nichts mehr',
  r.status === 200 && r.body.schonSo === true && (await meldungen(nora))[0].antwort === 'abgemeldet'
    && await prisma.kindAbwesenheit.count({ where: { kindId: nora } }) === 1)

console.log('\n=== 5c. Die Nachricht an die Eltern — nur, wenn das Haus sie einschaltet ===')
check('Die Leitung des ersten Hauses kann sie im zweiten nicht einschalten (404)',
  (await stelle(leitung, { nichtErschienen: { locationId: ORT2, elternBenachrichtigen: true } })).status === 404
    && (await regel(traeger, ORT2)).elternBenachrichtigen === false)
await stelle(traeger, { nichtErschienen: { locationId: ORT2, elternBenachrichtigen: true } })
const quinn = await imHaus2('Quinn')    // mit einem Elternteil, das einen Zugang hat
const rosa = await imHaus2('Rosa')      // niemand mit Zugang
const mutterQuinn = await kon(quinn, { name: 'Aylin Prüfmutter', sorgeberechtigt: true }, traeger)
await prisma.kindKontakt.update({ where: { id: mutterQuinn }, data: { userId: kontoMutter.id } })
await kon(rosa, { name: 'Prüf Rosamutter', sorgeberechtigt: true }, traeger)
await hole(traeger, '/api/kita/uebersicht')
check('Eingeschaltet: Für Quinn ist vermerkt, dass die Eltern benachrichtigt wurden',
  (await meldungen(quinn)).length === 1 && (await meldungen(quinn))[0].elternBenachrichtigtAm !== null)
check('GEGENPROBE: Bei Rosa hat niemand einen Zugang — die Meldung entsteht, eine Nachricht ist nicht vermerkt',
  (await meldungen(rosa)).length === 1 && (await meldungen(rosa))[0].elternBenachrichtigtAm === null)
check('GEGENPROBE: Für Nora geht nachträglich nichts hinaus — ihre Meldung stammt von vor dem Einschalten',
  (await meldungen(nora)).length === 1 && (await meldungen(nora))[0].elternBenachrichtigtAm === null)
check('GEGENPROBE: Das erste Haus hat davon nichts — dort ist die Nachricht weiter aus',
  (await regel(leitung, A_ORT)).elternBenachrichtigen === false)
await hole(traeger, '/api/kita/uebersicht')
check('Ein weiterer Lauf: je Kind und Tag bleibt es bei EINER Meldung',
  (await meldungen(quinn)).length === 1 && (await meldungen(rosa)).length === 1)

// ══ 6. Die Dauervollmacht ══════════════════════════════════════════════════
console.log('\n=== 6. Eltern tragen eine Abholperson ein — die Einrichtung bestätigt ===')
const eintragen = (cookie, daten) => sende(cookie, '/api/eltern/kontakte', 'POST', daten)
const TANTE = {
  name: 'Selma Prüftante', verhaeltnis: 'Tante', telefon: '0160 5550888',
  abholberechtigt: true, abholenVon: tag, abholenBis: tagPlus(tag, 180),
}
const vonEltern = () => prisma.kindKontakt.findMany({
  where: { eingetragenVon: { in: [kontoMutter.id, kontoVater.id] } }, orderBy: { createdAt: 'asc' },
})
const fehlversucheVorher = await prisma.auditLog.count({
  where: { userId: kontoMutter.id, action: 'login_failed', createdAt: { gte: START } },
})

r = await eintragen(mutter, { kindIds: [mia], ...TANTE })
check('Ohne das Kennwort wird nichts eingetragen (400, KENNWORT_FEHLT)',
  r.status === 400 && r.body.code === 'KENNWORT_FEHLT' && (await vonEltern()).length === 0)
r = await eintragen(mutter, { kindIds: [mia], ...TANTE, passwort: 'Falsches-Kennwort-1!' })
check('Mit dem falschen Kennwort auch nicht (401, KENNWORT_FALSCH)',
  r.status === 401 && r.body.code === 'KENNWORT_FALSCH' && (await vonEltern()).length === 0)
check('… der Fehlversuch steht im Protokoll',
  await prisma.auditLog.count({
    where: { userId: kontoMutter.id, action: 'login_failed', createdAt: { gte: START } },
  }) === fehlversucheVorher + 1)
check('Das Kennwort eines ANDEREN (des Vaters) gilt nicht für die Sitzung der Mutter',
  await (async () => {
    await prisma.user.update({ where: { id: kontoVater.id }, data: { passwordHash: await bcrypt.hash('Vater-Kennwort-9!', 4) } })
    const a = await eintragen(mutter, { kindIds: [mia], ...TANTE, passwort: 'Vater-Kennwort-9!' })
    return a.status === 401 && (await vonEltern()).length === 0
  })())
r = await eintragen(mutter, { kindIds: [mia], ...TANTE, sorgeberechtigt: true, passwort: PASSWORT })
check('Niemand erklärt einen anderen zum Sorgeberechtigten (400) — auch mit richtigem Kennwort',
  r.status === 400 && (await vonEltern()).length === 0)
const abgewiesen = []
for (const daten of [
  { ...TANTE, abholenBis: null },                                      // ohne Ende
  { ...TANTE, abholenBis: tagPlus(tag, 400) },                         // länger als ein Jahr
  { ...TANTE, abholenVon: tagPlus(tag, -40), abholenBis: tagPlus(tag, -1) },   // schon abgelaufen
  { name: 'Nur ein Name', telefon: '030 1234567' },                    // ohne Aufgabe
  { name: 'Ohne Nummer', notfallkontakt: true },                       // Notfallkontakt ohne Telefon
]) abgewiesen.push((await eintragen(mutter, { kindIds: [mia], ...daten, passwort: PASSWORT })).status)
check('Ohne Ende, über ein Jahr, schon abgelaufen, ohne Aufgabe, Notfallkontakt ohne Nummer: jeweils 400',
  abgewiesen.every(s => s === 400) && (await vonEltern()).length === 0, abgewiesen.join(', '))
check('Kein Kind genannt: 400',
  (await eintragen(mutter, { kindIds: [], ...TANTE, passwort: PASSWORT })).status === 400
    && (await eintragen(mutter, { ...TANTE, passwort: PASSWORT })).status === 400)

r = await eintragen(mutter, { kindIds: [mia, ben], ...TANTE, passwort: PASSWORT })
let eingetragen = await vonEltern()
const tanteMia = eingetragen.find(c => c.kindId === mia)?.id
const tanteBen = eingetragen.find(c => c.kindId === ben)?.id
check('Mit dem richtigen Kennwort: eine Eintragung je Kind (201)',
  r.status === 201 && r.body.kontakte?.length === 2 && eingetragen.length === 2 && !!tanteMia && !!tanteBen,
  `HTTP ${r.status} ${JSON.stringify(r.body.kontakte)}`)
check('Beide sind GEMELDET, nicht bestätigt — und nicht sorgeberechtigt',
  eingetragen.every(c => c.status === 'gemeldet' && c.sorgeberechtigt === false
    && c.bestaetigtAm === null && c.eingetragenVon === kontoMutter.id))
check('Name und Nummer stehen verschlüsselt in der Datenbank',
  eingetragen.every(c => c.nameVerschluesselt.startsWith('k1.') && c.telefonVerschluesselt.startsWith('k1.'))
    && !JSON.stringify(eingetragen).includes('Prüftante') && !JSON.stringify(eingetragen).includes('5550888'))
check('Das Kennwort steht nirgends: nicht in der Antwort, nicht im Protokoll',
  !JSON.stringify(r.body).includes(PASSWORT)
    && !JSON.stringify(await prisma.auditLog.findMany({ where: { createdAt: { gte: START } } })).includes(PASSWORT))

console.log('\n=== 6b. Was eingetragen ist, gilt noch nicht ===')
l = await liste()
check('In der Gruppenliste steht die Tante NICHT unter denen, die Mia abholen dürfen',
  !l.kinder.find(k => k.id === mia).abholer.some(a => a.id === tanteMia)
    && !JSON.stringify(l).includes('Prüftante'))
check('GEGENPROBE: Die bestätigte Großmutter steht dort',
  l.kinder.find(k => k.id === mia).abholer.some(a => a.id === omaMia))
r = await buche(f1, { kindId: mia, aktion: 'gehen', abgeholtVonKontaktId: tanteMia })
check('An die Tante wird nicht übergeben (409) — auch wenn jemand ihre Kennung schickt',
  r.status === 409 && r.body.grund === 'nicht_abholberechtigt' && (await aufenthalte(mia))[0].gehen === null)
check('Die Eltern sehen sie — als „wartet auf Bestätigung"',
  await (async () => {
    const c = (await sicht(mutter)).body.kinder.find(k => k.id === mia).kontakte.find(x => x.id === tanteMia)
    const v = (await sicht(vater)).body.kinder.find(k => k.id === mia).kontakte.find(x => x.id === tanteMia)
    return c?.status === 'gemeldet' && c.vonMir === true && c.darfHeuteAbholen === false
      && c.name === 'Selma Prüftante' && v?.vonMir === false && v.name === 'Selma Prüftante'
  })())
check('Die Nummer der Tante sieht, wer sie eingetragen hat — der andere Elternteil sieht den Namen, nicht die Nummer',
  await (async () => {
    const c = (await sicht(mutter)).body.kinder.find(k => k.id === mia).kontakte.find(x => x.id === tanteMia)
    const v = (await sicht(vater)).body.kinder.find(k => k.id === mia).kontakte.find(x => x.id === tanteMia)
    return c?.telefon === '0160 5550888' && v?.telefon === null
  })())
r = await hole(leitung, '/api/kita/uebersicht')
check('Die Leitung sieht in ihrer Übersicht, dass für Mia und Ben je eine Eintragung wartet',
  r.body.offeneEintragungen?.length === 2
    && r.body.offeneEintragungen.every(x => x.anzahl === 1 && [mia, ben].includes(x.id)),
  JSON.stringify(r.body.offeneEintragungen))
check('… mit dem Kind, aber ohne den Namen der eingetragenen Person',
  !JSON.stringify(r.body).includes('Prüftante'))
check('Eine Fachkraft bestätigt keine Abholperson (403), eine fremde Leitung findet sie nicht (404)',
  (await sende(f1, `/api/kita/kontakte/${tanteMia}`, 'PATCH', { aktion: 'bestaetigen' })).status === 403
    && (await sende(fremd, `/api/kita/kontakte/${tanteMia}`, 'PATCH', { aktion: 'bestaetigen' })).status === 404)
check('Eltern bestätigen ihre eigene Eintragung nicht — der Weg der Einrichtung ist für sie zu (403)',
  (await sende(mutter, `/api/kita/kontakte/${tanteMia}`, 'PATCH', { aktion: 'bestaetigen' })).status === 403
    && (await kontaktZeile(tanteMia)).status === 'gemeldet')

console.log('\n=== 6c. Die Einrichtung bestätigt oder lehnt ab ===')
r = await sende(leitung, `/api/kita/kontakte/${tanteMia}`, 'PATCH', { aktion: 'bestaetigen' })
check('Die Leitung bestätigt die Tante für Mia',
  r.status === 200 && (await kontaktZeile(tanteMia)).status === 'bestaetigt')
l = await liste()
check('Jetzt steht sie in der Gruppenliste — für Mia',
  l.kinder.find(k => k.id === mia).abholer.some(a => a.id === tanteMia && a.name === 'Selma Prüftante'))
check('GEGENPROBE: Für Ben nicht — dessen Eintragung wartet noch',
  !l.kinder.find(k => k.id === ben).abholer.some(a => a.id === tanteBen)
    && (await kontaktZeile(tanteBen)).status === 'gemeldet')
r = await sende(leitung, `/api/kita/kontakte/${tanteBen}`, 'DELETE')
check('Die Leitung lehnt die Eintragung für Ben ab: Sie ist weg',
  r.status === 200 && !(await kontaktZeile(tanteBen)))
check('In der Übersicht wartet nichts mehr',
  (await hole(leitung, '/api/kita/uebersicht')).body.offeneEintragungen?.length === 0)

console.log('\n=== 6d. Zurücknehmen wirkt sofort ===')
const nimmZurueck = (cookie, id) => sende(cookie, `/api/eltern/kontakte/${id}`, 'PATCH', { aktion: 'widerrufen' })
check('Ein Elternteil nimmt keinen SORGEBERECHTIGTEN zurück — der Vater streicht nicht die Mutter (403)',
  (await nimmZurueck(vater, mutterMia)).status === 403
    && (await kontaktZeile(mutterMia)).status === 'bestaetigt' && (await kontaktZeile(mutterMia)).userId === kontoMutter.id)
check('Eine unbekannte Aktion: 400',
  (await sende(vater, `/api/eltern/kontakte/${tanteMia}`, 'PATCH', { aktion: 'bestaetigen' })).status === 400
    && (await kontaktZeile(tanteMia)).status === 'bestaetigt')
r = await nimmZurueck(vater, tanteMia)
zeile = await kontaktZeile(tanteMia)
check('Der Vater nimmt die bestätigte Tante zurück — ohne Kennwort, obwohl die Mutter sie eingetragen hat',
  r.status === 200 && r.body.entfernt === false && zeile?.status === 'widerrufen' && zeile.widerrufenVon === kontoVater.id)
check('Die Zeile BLEIBT (widerrufen) — damit frühere Abholungen weiter stimmen',
  !!zeile && zeile.nameVerschluesselt.startsWith('k1.'))
check('In der Gruppenliste steht sie sofort nicht mehr',
  !(await liste()).kinder.find(k => k.id === mia).abholer.some(a => a.id === tanteMia))
check('… und an sie wird nicht mehr übergeben (409)',
  (await buche(f1, { kindId: mia, aktion: 'gehen', abgeholtVonKontaktId: tanteMia })).status === 409
    && (await aufenthalte(mia))[0].gehen === null)
check('Die Eltern sehen sie nicht mehr',
  !(await sicht(mutter)).body.kinder.find(k => k.id === mia).kontakte.some(c => c.id === tanteMia))
check('GEGENPROBE: Die Großmutter darf weiter abholen',
  (await liste()).kinder.find(k => k.id === mia).abholer.some(a => a.id === omaMia))
check('Noch einmal zurücknehmen: schon so',
  (await nimmZurueck(vater, tanteMia)).body.schonSo === true)

await eintragen(mutter, { kindIds: [mia], name: 'Jo Prüfonkel', abholberechtigt: true, abholenVon: tag, abholenBis: tagPlus(tag, 30), passwort: PASSWORT })
const onkel = (await vonEltern()).find(c => c.status === 'gemeldet')?.id
r = await nimmZurueck(mutter, onkel)
check('Eine Eintragung, die nie bestätigt war, verschwindet beim Zurücknehmen ganz',
  r.status === 200 && r.body.entfernt === true && !(await kontaktZeile(onkel)))

console.log('\n=== 6e. Die Bremse ===')
// Zehn wartende Eintragungen an Ben — die elfte nimmt das Programm nicht mehr an.
const fuellung = (await kontaktZeile(mutterBen))
for (let i = 0; i < 10; i++) {
  await prisma.kindKontakt.create({
    data: {
      kindId: ben, customerId: A, nameVerschluesselt: fuellung.nameVerschluesselt,
      abholberechtigt: true, abholenVon: tag, abholenBis: tagPlus(tag, 30),
      status: 'gemeldet', eingetragenVon: kontoMutter.id,
    },
  })
}
r = await eintragen(mutter, { kindIds: [ben], ...TANTE, passwort: PASSWORT })
check('Warten für ein Kind schon zehn Eintragungen, wird keine elfte angenommen (409)',
  r.status === 409 && await prisma.kindKontakt.count({ where: { kindId: ben, status: 'gemeldet' } }) === 10)
await prisma.kindKontakt.deleteMany({ where: { kindId: ben, status: 'gemeldet' } })

/*
 * Das Kennwort lässt sich nicht durchprobieren — und zwar auf KEINEM Weg.
 * Die Kennwortänderung im Profil prüfte das alte Kennwort bis §308 ohne jede
 * Bremse; wer ein entsperrtes Telefon in der Hand hatte, konnte dort raten,
 * bis es stimmte, und hatte damit das Kennwort für die Eintragung. Deshalb
 * werden die Fehlversuche HIER über das Profil erzeugt und DORT gezählt.
 */
await prisma.anmeldeversuch.deleteMany({ where: { kennung: MAIL.vater } })
const profil = []
for (let i = 0; i < 10; i++) {
  profil.push((await sende(vater, '/api/auth/profile', 'PUT', {
    currentPassword: `Geraten-${i}-falsch!`, newPassword: 'Neues-Kennwort-2026!',
  })).status)
}
check('Zehnmal das alte Kennwort im Profil geraten: zehnmal abgewiesen',
  profil.every(s => s === 400), profil.join(', '))
r = await sende(vater, '/api/auth/profile', 'PUT', { currentPassword: 'Vater-Kennwort-9!', newPassword: 'Neues-Kennwort-2026!' })
check('Danach ist das Konto gesperrt — auch mit dem RICHTIGEN Kennwort (429)',
  r.status === 429, `HTTP ${r.status}`)
r = await eintragen(vater, { kindIds: [mia], ...TANTE, passwort: 'Vater-Kennwort-9!' })
check('… und die Sperre gilt genauso für das Eintragen einer Abholperson (429): Die Versuche zählen zusammen',
  r.status === 429 && !(await vonEltern()).some(c => c.eingetragenVon === kontoVater.id), `HTTP ${r.status}`)
await prisma.anmeldeversuch.deleteMany({ where: { OR: [{ kennung: MAIL.vater }, { createdAt: { gte: START } }] } })
r = await sende(vater, '/api/auth/profile', 'PUT', { currentPassword: 'Vater-Kennwort-9!', newPassword: 'schwach12' })
check('Ein neues Kennwort muss die vollen Regeln erfüllen — acht Zeichen allein reichen nicht mehr (400)',
  r.status === 400 && Array.isArray(r.body.anforderungen), `HTTP ${r.status}`)
r = await sende(vater, '/api/auth/profile', 'PUT', { currentPassword: 'Vater-Kennwort-9!', newPassword: 'Neues-Kennwort-2026!' })
check('GEGENPROBE: Ohne Sperre, mit richtigem alten und gutem neuen Kennwort geht die Änderung durch',
  r.status === 200 && !!(await login(MAIL.vater, 'Neues-Kennwort-2026!').catch(() => null)))
/*
 * §407 Ein neues Kennwort beendet die bisherigen Sitzungen des Kontos — auch die eines Elternteils. Das Gerät, an
 * dem geändert wurde, bekommt eine neue Marke; diese Prüfung hält aber die ALTE in der Hand (`vater`) und meldet
 * sich deshalb neu an. Bis §407 galt die alte weiter: In der Kette zu §407 wurde daran der Check „sein Konto
 * BLEIBT" rot, der den Vater zwei Zeilen später noch einmal mit ihr fragte.
 */
check('§407 Nach dem neuen Kennwort gilt die ALTE Marke des Vaters nicht mehr (401)',
  (await hole(vater, '/api/auth/me')).status === 401, `HTTP ${(await hole(vater, '/api/auth/me')).status}`)
const vaterNeu = await login(MAIL.vater, 'Neues-Kennwort-2026!')

// ══ 7. Wenn ein Zugang seine Grundlage verliert ════════════════════════════
console.log('\n=== 7. Entziehen, widerrufen, Sorgerecht nehmen ===')
// Was der Vater bisher getan hat, steht im Protokoll — mit seiner Adresse.
const spurVater = () => prisma.auditLog.findMany({ where: { userId: kontoVater.id } })
check('Ausgangslage: Vom Vater steht etwas im Protokoll, mit seiner Adresse',
  (await spurVater()).length >= 1 && (await spurVater()).every(p => p.userEmail === MAIL.vater))
const eintraegeVater = (await spurVater()).length

r = await sende(leitung, `/api/kita/kontakte/${vaterMia}/zugang`, 'DELETE')
check('Die Leitung entzieht dem Vater den Zugang zu Mia: Die Verknüpfung ist gelöst',
  r.status === 200 && (await kontaktZeile(vaterMia)).userId === null
    && (await kontaktZeile(vaterMia)).emailVerschluesselt === null)
check('… sein Konto BLEIBT, denn an Ben hängt er noch',
  r.body.kontoEntfernt === false && !!(await prisma.user.findUnique({ where: { id: kontoVater.id } }))
    && (await sicht(vaterNeu)).body.kinder?.map(k => k.id).join() === ben)
check('Der Kontakt selbst ist unberührt — er bleibt sorgeberechtigt und bestätigt',
  (await kontaktZeile(vaterMia)).status === 'bestaetigt' && (await kontaktZeile(vaterMia)).sorgeberechtigt === true)

r = await sende(leitung, `/api/kita/kontakte/${vaterBen}`, 'PATCH', { aktion: 'widerrufen' })
check('Die Leitung widerruft seinen Kontakt an Ben: Mit dem letzten Kind geht das Konto',
  r.status === 200 && r.body.kontoEntfernt === true
    && !(await prisma.user.findUnique({ where: { id: kontoVater.id } })))
check('… und die Verknüpfung am widerrufenen Kontakt ist gelöst — er käme nicht still zurück',
  (await kontaktZeile(vaterBen)).status === 'widerrufen' && (await kontaktZeile(vaterBen)).userId === null)
check('Seine alte Sitzung öffnet nichts mehr',
  [401, 403].includes((await sicht(vaterNeu)).status) && (await hole(vaterNeu, '/api/auth/me')).status === 401)
check('Im Protokoll BLEIBT, was er getan hat — ohne seine Adresse',
  (await spurVater()).length === eintraegeVater
    && (await spurVater()).every(p => p.userEmail === '(Eltern-Zugang entfernt)')
    && !JSON.stringify(await spurVater()).includes(MAIL.vater))
check('GEGENPROBE: Die Mutter ist von alledem unberührt',
  (await sicht(mutter)).body.kinder?.length === 4
    && (await prisma.auditLog.findMany({ where: { userId: kontoMutter.id } })).every(p => p.userEmail === MAIL.mutter))

r = await sende(leitung, `/api/kita/kontakte/${mutterLina}`, 'PATCH', { aktion: 'widerrufen' })
kontoF2 = await prisma.user.findUnique({ where: { email: MAIL.f2 } })
check('Wird der Kontakt der Erzieherin widerrufen, bleibt ihr KONTO — es gehört zum Betrieb',
  r.status === 200 && r.body.kontoEntfernt === false && kontoF2?.role === 'employee' && kontoF2.employeeId === F2)
check('… sie verliert nur „Meine Kinder"',
  (await sicht(f2)).status === 403 && (await hole(f2, '/api/auth/me')).body.user?.elternVon === 0
    && (await hole(f2, '/api/kita/gruppe')).status !== 401)

r = await sende(traeger, `/api/kita/kontakte/${mutterNora}`, 'PATCH', { sorgeberechtigt: false, notfallkontakt: true, telefon: TEL })
check('Nimmt eine Berichtigung das Sorgerecht weg, fällt der Zugang zu diesem Kind',
  r.status === 200 && (await kontaktZeile(mutterNora)).userId === null
    && !(await sicht(mutter)).body.kinder.some(k => k.id === nora))
await sende(traeger, `/api/kita/kontakte/${mutterNora}`, 'PATCH', { sorgeberechtigt: true })
check('… und kommt NICHT von selbst zurück, wenn das Häkchen wieder gesetzt wird — dann wird neu eingeladen',
  (await kontaktZeile(mutterNora)).sorgeberechtigt === true && (await kontaktZeile(mutterNora)).userId === null
    && !(await sicht(mutter)).body.kinder.some(k => k.id === nora))

r = await sende(leitung, `/api/kita/kontakte/${mutterBen}`, 'DELETE')
check('Ein gelöschter Kontakt nimmt den Zugang zu diesem Kind mit — das Konto bleibt, solange ein Kind daran hängt',
  r.status === 200 && r.body.kontoEntfernt === false
    && (await sicht(mutter)).body.kinder?.map(k => k.id).sort().join() === [mia, quinn].sort().join())

// ══ 8. Auskunft und Protokoll ══════════════════════════════════════════════
console.log('\n=== 8. Auskunft und Protokoll ===')
r = await hole(leitung, `/api/kita/kinder/${mia}/auskunft`)
const block = (antwort, id) => antwort.body.bloecke?.find(b => b.id === id)
check('Die Auskunft über Mia zeigt bei der Anwesenheit, dass sie bestätigt ist',
  r.status === 200 && block(r, 'anwesenheit')?.daten?.length === 1
    && block(r, 'anwesenheit').daten[0].bestaetigt === true
    && block(r, 'anwesenheit').daten[0].erfasstDurch === 'eltern',
  `HTTP ${r.status} ${JSON.stringify(block(r, 'anwesenheit')?.daten)}`)
check('… und beim Kontakt der Mutter, DASS sie einen Eltern-Zugang hat',
  block(r, 'kontakte')?.daten?.some(c => c.name === 'Aylin Prüfmutter' && c.elternzugang === 'eingerichtet')
    && block(r, 'kontakte').daten.some(c => c.name === 'Deniz Prüfvater' && c.elternzugang === 'keiner'))
check('… aber NICHT unter welcher Adresse — die gehört dem Elternteil, nicht dem Kind',
  !JSON.stringify(r.body).includes(MAIL.mutter) && !JSON.stringify(r.body).includes('pruefung.test'))
check('… und keine Konto-Kennung: weder der Fachkraft noch der Eltern',
  !JSON.stringify(r.body).includes(U1) && !JSON.stringify(r.body).includes(kontoMutter.id))
check('„Eltern-Zugänge" steht nicht unter „dazu ist nichts gespeichert" — der Zugang ist kein Datum des Kindes',
  !r.body.ohneDaten?.includes('Eltern-Zugänge') && !r.body.bloecke?.some(b => b.id === 'elternzugang')
    && r.body.hinweise?.some(h => h.includes('Eltern-Zugang')))
r = await hole(traeger, `/api/kita/kinder/${nora}/auskunft`)
check('Die Auskunft über Nora nennt die Meldung „nicht erschienen" mit der Antwort — nicht, WER geantwortet hat',
  block(r, 'meldungen')?.daten?.length === 1 && block(r, 'meldungen').daten[0].antwort === 'abgemeldet'
    && !('antwortVon' in block(r, 'meldungen').daten[0])
    && !JSON.stringify(r.body).includes(kontoMutter.id),
  JSON.stringify(block(r, 'meldungen')?.daten))

const protokoll = await prisma.auditLog.findMany({ where: { customerId: A, createdAt: { gte: START } } })
const details = JSON.stringify(protokoll.map(p => p.details))
const verboten = [NAME, 'Mia', 'Nora', ...NAMEN_DRITTER, 'Prüfmutter', 'Prüfvater', '5550777', '5550888', '5550999', 'Fieber', PASSWORT]
const gefunden = verboten.filter(w => details.includes(w))
check(`In ${protokoll.length} Protokolleinträgen steht kein Name, keine Nummer, kein Grund, kein Kennwort`,
  protokoll.length >= 20 && gefunden.length === 0,
  gefunden.length ? 'gefunden: ' + gefunden.join(', ') : 'Kennungen und Schalter, sonst nichts')
check('Was Eltern tun, steht im Protokoll als „durch Eltern"',
  protokoll.some(p => p.userId === kontoMutter.id && p.entityType === 'KindKontakt'
    && p.action === 'create' && p.details?.durch === 'eltern'))

// ══ 9. Der Schalter ════════════════════════════════════════════════════════
console.log('\n=== 9. Ohne Edition ist auch der Eltern-Bereich zu ===')
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: false })
r = await sicht(mutter)
check('Edition aus: Die Mutter kommt nicht mehr hinein (403, KEINE_KITA_EDITION)',
  r.status === 403 && r.body.code === 'KEINE_KITA_EDITION')
check('… auch Melden und Eintragen sind zu',
  (await melde(mutter, mia)).status === 403
    && (await eintragen(mutter, { kindIds: [mia], ...TANTE, passwort: PASSWORT })).status === 403)
check('Ihr Konto und ihre Verknüpfung liegen unverändert da',
  !!(await prisma.user.findUnique({ where: { id: kontoMutter.id } }))
    && (await kontaktZeile(mutterMia)).userId === kontoMutter.id)
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })
check('GEGENPROBE: Wieder an, sieht sie ihre Kinder wieder — der Schalter ist es, der sperrt',
  (await sicht(mutter)).body.kinder?.length === 2)

// ══ Aufräumen: nichts liegen lassen ════════════════════════════════════════
await endzustand()
check('Am Ende ist die Edition bei beiden Kunden aus und nichts von dieser Prüfung mehr da',
  (await prisma.customer.count({ where: { id: { in: [A, C] }, kitaEdition: true } })) === 0
    && await prisma.kind.count({ where: { nachname: { startsWith: NAME } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && await prisma.location.count({ where: { id: ORT2 } }) === 0
    && await prisma.kitaStandort.count({ where: { customerId: { in: [A, C] } } }) === 0)

await prisma.$disconnect()
process.exit(bilanz() > 0 ? 1 : 0)
