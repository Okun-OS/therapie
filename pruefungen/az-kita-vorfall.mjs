// §394 Kita-Edition, Stufe 11: Vorfälle und Erste Hilfe — das Verbandbuch,
// am laufenden Server.
//
// Jede Erste-Hilfe-Leistung ist aufzuzeichnen und die Aufzeichnung fünf Jahre
// aufzubewahren (§ 24 Abs. 6 DGUV Vorschrift 1), vertraulich. Diese Prüfung
// hält fest, was die Schnittstelle daraus macht.
//
// WAS HIER BEWIESEN WIRD
//
//   - Wer festhält: die Fachkraft für ein Kind ihrer Gruppe, im Dienst und für
//     heute (auch über den Notausgang); die Leitung für jedes Kind ihrer
//     Häuser, auch für einen vergangenen Tag. Niemand für morgen, niemand für
//     einen Tag, dessen Einträge der nächste Lauf schon löschen würde.
//   - Was festgehalten wird, liegt verschlüsselt in der Datenbank.
//   - Wer liest: die Gruppe den heutigen Tag und, sieben Tage zurück, was noch
//     offen ist; die Leitung alles zu einem Kind. Jeder Abruf steht im
//     Zugriffsprotokoll — der über den Notausgang auch als solcher.
//   - Ein Eintrag wird ergänzt, nie geändert: Nachtrag und „Eltern informiert"
//     (einmal, auch bei zwei gleichzeitigen Versuchen) lassen ihn, wie er war.
//   - Zurückziehen (§395): die Verfasserin in der ersten halben Stunde, die
//     Leitung jederzeit, nie ohne Begründung, einmal. Die Zeile bleibt, der
//     Inhalt und die Nachträge gehen; ergänzen lässt sich danach nichts mehr.
//   - Die Liste der Gruppe (§396) nennt am Kind, DASS heute etwas festgehalten
//     ist, wann, und ob noch offen ist, dass die Eltern es erfahren — ohne
//     Inhalt. Der Stand der Liste ändert sich mit.
//   - Das Verbandbuch eines Hauses (§398): alle Einträge eines Jahres, von
//     vorn nach hinten, nur für die Leitung DIESES Hauses; der Abruf steht im
//     Zugriffs- und im Änderungsprotokoll.
//   - Das Festhalten wartet auf die Sperre des täglichen Laufs und auf die der
//     Aktenfelder — unter beiden wird nachgesehen, ob es das Kind noch gibt.
//   - Ein Kind mit einem Eintrag lässt sich nicht restlos entfernen — mit
//     einem zurückgezogenen schon.
//   - Die Auskunft nennt den Eintrag im Klartext — ohne die Namen derer, die
//     geholfen oder es gesehen haben.
//   - Der tägliche Lauf löscht nach fünf Jahren, mit EIGENER Grenze (der Träger
//     hat hier zehn Jahre für die Anwesenheit eingestellt); solange ein
//     Eintrag aufzubewahren ist, bleibt das Kind stehen, und mit dem letzten
//     geht es im selben Lauf.
//
// WAS HIER NICHT BEWIESEN WIRD
//
//   - Die Seiten — Gruppenliste, Akte und das Blatt eines Hauses:
//     `browser/kita-verbandbuch.mjs`.
//   - Das Gruppengerät: Dass die vier Wege dort offen sind und die Gruppe des
//     GERÄTS gilt, zeigt `au-kita-gruppengeraet.mjs` (Abschnitt 6).
//   - Dass „alle Kinderdaten entfernen" die Einträge mitnimmt: Das läse den
//     gemeinsamen Träger leer. Es steht als Wächter am Quelltext
//     (`kita-loeschkonzept.test.ts`).
//
// Eigener Zustand: zwei Häuser, drei Gruppen, drei Fachkräfte, eine Schicht —
// alles mit der Kennung `az-pruef…` und am Ende wieder fort.

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { BASIS, pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'az-pruef-haus', H2 = 'az-pruef-haus2'
const G1 = 'az-pruef-gruppe', G2 = 'az-pruef-gruppe2', G3 = 'az-pruef-gruppe3'
const GRUPPEN = [G1, G2, G3]
const F1 = 'az-pruef-kraft1', F2 = 'az-pruef-kraft2', F3 = 'az-pruef-kraft3'
const KRAEFTE = [F1, F2, F3]
const SCHICHT = 'az-pruef-schicht'
const MARKE = 'az-pruefung'
const NACHNAME = 'Vorfallkind'
const OHNE_EINTRAG = 'az-pruef-gibt-es-nicht'
const MAIL = {
  leitung: 'az-leitung@pruefung.test', leitung2: 'az-leitung2@pruefung.test',
  f1: 'az-f1@pruefung.test', f2: 'az-f2@pruefung.test', f3: 'az-f3@pruefung.test',
}
const KENNWORT = 'Test1234!'
const HELFERIN = 'Dana Helferin', ZEUGE = 'Zacharias Zeuge'

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const zeig = antwort => `HTTP ${antwort.status} ${JSON.stringify(antwort.body).slice(0, 240)}`
const felder = o => Object.keys(o ?? {}).sort().join(',')
const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => {
  const x = ((m % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
/** Ein Dienst, in dessen Zeit „jetzt" liegt. */
const dienstUmJetzt = jetzt => {
  const j = min(jetzt)
  return { startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120) }
}
/** Sieht ein Text aus wie ein Feldname aus der Datenbank? */
const kennwort = text => /^[a-zäöü]/.test(text) || /[a-zäöü][A-ZÄÖÜ]/.test(text) || text.includes('_')

/**
 * Hält eine Sperre zwei Sekunden lang und schickt währenddessen eine Anfrage.
 * `wartete` heißt: Die Anfrage war nach den zwei Sekunden noch nicht fertig.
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

let jahreVorher

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { OR: [{ locationId: { in: [H1, H2] } }, { customerId: A, nachname: NACHNAME }] }, select: { id: true },
  })).map(k => k.id)
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kindVorfallNachtrag.deleteMany({ where: { OR: [{ kindId: { in: ids } }, { vorfallId: OHNE_EINTRAG }] } })
  await prisma.kindVorfall.deleteMany({ where: { OR: [{ kindId: { in: ids } }, { locationId: { in: [H1, H2] } }] } })
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { OR: [{ unitId: { in: GRUPPEN } }, { userId: { in: konten } }] } })
  for (const modell of ['kitaGruppenbestaetigung', 'kitaTagesbelegung', 'kitaBesetzungstag', 'kitaStandort']) {
    await prisma[modell].deleteMany({ where: { locationId: { in: [H1, H2] } } })
  }
  await prisma.timeLog.deleteMany({ where: { employeeId: { in: KRAEFTE } } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: { in: KRAEFTE } } })
  await prisma.shift.deleteMany({ where: { id: SCHICHT } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: GRUPPEN } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: { in: KRAEFTE } } })
  await prisma.location.deleteMany({ where: { id: { in: [H1, H2] } } })
}
/** Einträge und Nachträge des gemeinsamen Trägers, zu denen es kein Kind mehr gibt — von einem früheren, roten Lauf. */
async function verwaisteWeg() {
  const da = new Set((await prisma.kind.findMany({ where: { customerId: A }, select: { id: true } })).map(k => k.id))
  let weg = 0
  for (const modell of ['kindVorfallNachtrag', 'kindVorfall']) {
    const ohneKind = (await prisma[modell].findMany({ where: { customerId: A }, select: { id: true, kindId: true } }))
      .filter(z => !da.has(z.kindId)).map(z => z.id)
    weg += (await prisma[modell].deleteMany({ where: { id: { in: ohneKind } } })).count
  }
  if (weg > 0) console.log(`(Vor dem Start weggeräumt: ${weg} Zeile(n) des Verbandbuchs ohne Kind — von einem früheren, roten Lauf.)`)
}
async function endzustand() {
  await wegraeumen()
  if (jahreVorher !== undefined) {
    await prisma.orgSettings.updateMany({ where: { customerId: A }, data: { kitaAufbewahrungJahre: jahreVorher } })
  }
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
await verwaisteWeg()
await prisma.customer.updateMany({ where: { id: A }, data: { kitaEdition: false } })
const hash = await bcrypt.hash(KENNWORT, 4)
for (const [id, name] of [[H1, 'Prüfhaus Verbandbuch'], [H2, 'Prüfhaus Verbandbuch Nebenan']]) {
  await prisma.location.create({ data: { id, customerId: A, name, address: 'Prüfweg 27', city: 'Berlin', state: 'BE', adminId: MARKE } })
}
for (const [id, locationId, name] of [[G1, H1, 'Verbandgruppe Igel'], [G2, H1, 'Verbandgruppe Fuchs'], [G3, H2, 'Verbandgruppe Nebenan']]) {
  await prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder: 1 } })
}
await prisma.shift.create({ data: { id: SCHICHT, locationId: H1, name: 'Verbandprüfung', type: 'frueh', startTime: '07:00', endTime: '15:00', color: '#0f766e', bgColor: '#ccfbf1', minStaff: 0 } })
for (const [id, name] of [[F1, 'Greta Imdienst'], [F2, 'Hakan Nebenan'], [F3, 'Ines Ungestempelt']]) {
  await prisma.employee.create({
    data: { id, name, email: `${id}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
  })
}
// §396 In diesem Haus wird niemand von selbst „nicht erschienen" — sonst änderte sich der Stand der Liste (Abschnitt
// 3c) mitten in der Prüfung aus einem Grund, der mit dem Verbandbuch nichts zu tun hat.
await prisma.kitaStandort.create({ data: { locationId: H1, customerId: A, nichtErschienenAn: false } })
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Verband Leitung', 'admin', { locationId: H1 })
await konto(MAIL.leitung2, 'Verband Leitung Nebenan', 'admin', { locationId: H2 })
const uF1 = await konto(MAIL.f1, 'Greta Imdienst', 'employee', { employeeId: F1, locationId: H1 })
const uF2 = await konto(MAIL.f2, 'Hakan Nebenan', 'employee', { employeeId: F2, locationId: H1 })
const uF3 = await konto(MAIL.f3, 'Ines Ungestempelt', 'employee', { employeeId: F3, locationId: H1 })

const okun = await login('okun@okun.de')
const traeger = await login('gf@kita-regenbogen.de')
const leitung = await login(MAIL.leitung), leitung2 = await login(MAIL.leitung2)
const f1 = await login(MAIL.f1), f2 = await login(MAIL.f2), f3 = await login(MAIL.f3)
await sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv: true })

let r, a
console.log('=== 0. Ausgangslage ===')
const uebersicht = await hole(leitung, '/api/kita/uebersicht')
const heute = uebersicht.body.tag, jetzt = uebersicht.body.jetzt
check('Die Edition ist an, der Server nennt den Tag und die Uhrzeit des Betriebs',
  /^\d{4}-\d{2}-\d{2}$/.test(heute ?? '') && /^\d{2}:\d{2}$/.test(jetzt ?? ''), `${heute} ${jetzt}`)
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung', await tageslaufAbwarten(prisma, A, heute))

const GESTERN = tagPlus(heute, -1), AB = tagPlus(heute, -400)
const JAHR = Number(heute.slice(0, 4))
// Von Hand gerechnet, nicht mit der Regel des Programms: Am Stichtag geht ein Eintrag, am Tag danach bleibt er.
const ZU_ALT = `${JAHR - 6}-12-31`, NOCH_DA = `${JAHR - 5}-01-01`

const kind = async (vorname, unitId, mehr = {}) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: unitId === G3 ? H2 : H1, vorname, nachname: NACHNAME, betreuungVon: AB, ...mehr } })
  if (unitId) await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: mehr.betreuungVon ?? AB } })
  return k.id
}
// Anni und Bodo gehören zur Gruppe Igel, Cleo zur Gruppe Fuchs im selben Haus.
const anni = await kind('Anni', G1), bodo = await kind('Bodo', G1), cleo = await kind('Cleo', G2)
// Greta: Dienst in der Gruppe Igel, eingestempelt. Hakan: ebenso in der Gruppe Fuchs. Ines: Dienst bei den Igeln, NICHT eingestempelt.
for (const [kraft, gruppe, gestempelt] of [[F1, G1, true], [F2, G2, true], [F3, G1, false]]) {
  await prisma.scheduleEntry.create({ data: { employeeId: kraft, shiftId: SCHICHT, date: heute, locationId: H1, gruppe, ...dienstUmJetzt(jetzt) } })
  if (gestempelt) await prisma.timeLog.create({ data: { employeeId: kraft, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })
}

const eintrag = (kindId, mehr = {}) => ({
  kindId, um: jetzt, ort: 'Garten, an der Rutsche', hergang: 'Beim Rennen gestolpert und auf das Knie gefallen.',
  verletzung: 'Schürfwunde am linken Knie', ersteHilfe: 'Wunde gereinigt, Pflaster', ersthelfer: HELFERIN, arzt: false, ...mehr,
})
const neu = (sitzung, kindId, mehr = {}) => sende(sitzung, '/api/kita/vorfaelle', 'POST', eintrag(kindId, mehr))
const ergaenze = (sitzung, id, daten) => sende(sitzung, `/api/kita/vorfaelle/${id}`, 'POST', daten)
const zieh = (sitzung, id, daten) => sende(sitzung, `/api/kita/vorfaelle/${id}/zurueckziehen`, 'POST', daten)
const eintragIn = (antwort, id) => (antwort.body.eintraege ?? []).find(e => e.id === id)
const zeilen = (where = {}) => prisma.kindVorfall.count({ where: { locationId: { in: [H1, H2] }, ...where } })
const spur = (userId, art, mehr = {}) => prisma.kitaZugriff.count({ where: { userId, art, ...mehr } })
const ids = antwort => (antwort.body.eintraege ?? []).map(e => e.id)

// ══ 1. Festhalten ═══════════════════════════════════════════════════════════
console.log('\n=== 1. Wer einen Vorfall festhält — und für welchen Tag ===')
r = await neu(f1, anni, { zeugen: ZEUGE })
const vAnni = r.body.id
check('Die Fachkraft hält für ein Kind ihrer Gruppe einen Vorfall fest (201) — ohne Hinweis, denn ein Arzt war nicht nötig',
  r.status === 201 && typeof vAnni === 'string' && felder(r.body) === 'id', zeig(r))
{
  const z = await prisma.kindVorfall.findUnique({ where: { id: vAnni ?? '' } })
  check('In der Datenbank steht er beim Kind, mit Haus, Gruppe, Tag, Uhrzeit und dem Konto, das eingetragen hat — Eltern noch nicht informiert',
    z?.customerId === A && z.locationId === H1 && z.unitId === G1 && z.kindId === anni && z.datum === heute && z.um === jetzt
    && z.eingetragenVon === uF1.id && z.elternInformiertAm === null && z.elternInformiertVon === null, JSON.stringify(z))
  check('Der Inhalt liegt verschlüsselt: Weder der Ort noch die Verletzung noch die Namen stehen lesbar in der Zeile',
    !!z && !['Rutsche', 'Schürfwunde', 'Pflaster', HELFERIN, ZEUGE, 'gestolpert'].some(wort => JSON.stringify(z).includes(wort)))
}
{
  const vorher = await zeilen()
  r = await neu(f1, cleo)
  check('Für ein Kind der Gruppe nebenan hält sie nichts fest (403, fremde_gruppe) — und es entsteht keine Zeile',
    r.status === 403 && r.body.grund === 'fremde_gruppe' && await zeilen() === vorher, zeig(r))
  check('GEGENPROBE: Der Kollege der Gruppe nebenan hält es für dasselbe Kind fest (201)', (await neu(f2, cleo)).status === 201)
}
{
  const vorher = await zeilen({ kindId: bodo })
  const daten = eintrag(bodo, { ort: 'Bauecke', zeugen: ZEUGE })
  const erst = await sende(f1, '/api/kita/vorfaelle', 'POST', daten)
  const zweit = await sende(f1, '/api/kita/vorfaelle', 'POST', daten)
  check('Derselbe Vorfall noch einmal geschickt ist derselbe Eintrag (200, dieselbe Kennung, schonDa) — im Buch steht er einmal',
    erst.status === 201 && zweit.status === 200 && zweit.body.id === erst.body.id && zweit.body.schonDa === true
    && await zeilen({ kindId: bodo }) === vorher + 1, `${zeig(erst)} | ${zeig(zweit)}`)
  const anders = await sende(f1, '/api/kita/vorfaelle', 'POST', { ...daten, verletzung: 'Beule an der Stirn' })
  check('GEGENPROBE: Ein anderer Vorfall zur selben Minute ist ein zweiter Eintrag (201)',
    anders.status === 201 && anders.body.id !== erst.body.id && await zeilen({ kindId: bodo }) === vorher + 2, zeig(anders))
  const mitHaken = await sende(f1, '/api/kita/vorfaelle', 'POST', { ...daten, elternInformiert: true })
  {
    const z = await prisma.kindVorfall.findUnique({ where: { id: erst.body.id ?? '' } })
    check('Derselbe Vorfall noch einmal, jetzt mit „Eltern informiert": derselbe Eintrag (200) — und das Häkchen geht nicht verloren',
      mitHaken.status === 200 && mitHaken.body.id === erst.body.id && z?.elternInformiertAm instanceof Date && z.elternInformiertVon === uF1.id
      && await zeilen({ kindId: bodo }) === vorher + 2, zeig(mitHaken))
  }
  const zugleich = eintrag(bodo, { ort: 'Turnraum' })
  const beide = await Promise.all([sende(f1, '/api/kita/vorfaelle', 'POST', zugleich), sende(f1, '/api/kita/vorfaelle', 'POST', zugleich)])
  check('Auch zweimal im selben Augenblick: ein Eintrag (einmal 201, einmal 200, dieselbe Kennung)',
    beide.map(x => x.status).sort().join(',') === '200,201' && beide[0].body.id === beide[1].body.id
    && await zeilen({ kindId: bodo }) === vorher + 3, beide.map(zeig).join(' | '))
}
r = await neu(f3, bodo)
check('Wer Dienst hat, aber nicht eingestempelt ist, bekommt die Absage der Gruppenliste — mit dem Hinweis auf den Notausgang',
  r.status === 403 && r.body.notausgangMoeglich === true, zeig(r))
r = await neu(f3, bodo, { notausgang: true })
const vNotausgang = r.body.id
check('Über den Notausgang lässt sich der Vorfall festhalten (201) — ein Unfall wartet nicht aufs Einstempeln', r.status === 201, zeig(r))

r = await neu(f1, anni, { tag: GESTERN, um: '10:15' })
check('Für gestern hält die Fachkraft nichts fest (403, nur_heute)', r.status === 403 && r.body.grund === 'nur_heute', zeig(r))
r = await neu(leitung, anni, { tag: GESTERN, um: '10:15' })
const vGestern = r.body.id
check('Die Leitung trägt für gestern nach (201) — der Eintrag steht am Tag des Vorfalls, nicht am Tag des Eintragens',
  r.status === 201 && (await prisma.kindVorfall.findUnique({ where: { id: vGestern ?? '' } }))?.datum === GESTERN, zeig(r))
r = await neu(leitung, anni, { tag: GESTERN, um: undefined })
check('Für einen vergangenen Tag gehört die Uhrzeit dazu (400, Feld „um")', r.status === 400 && r.body.feld === 'um', zeig(r))
r = await neu(leitung, anni, { tag: tagPlus(heute, 1) })
check('Für morgen hält niemand etwas fest (400, zukunft)', r.status === 400 && r.body.grund === 'zukunft', zeig(r))
check('Eine Uhrzeit, die heute noch nicht war, wird abgewiesen (400, Feld „um")',
  min(jetzt) >= 1436 || await (async () => {
    const x = await neu(leitung, anni, { um: uhr(min(jetzt) + 3) })
    return x.status === 400 && x.body.feld === 'um'
  })())
r = await neu(leitung, anni, { tag: ZU_ALT, um: '10:15' })
check(`Für den ${ZU_ALT} trägt auch die Leitung nicht mehr nach (409, zu_alt): Der nächste Lauf würde den Eintrag löschen`,
  r.status === 409 && r.body.grund === 'zu_alt', zeig(r))
{
  const jung = await kind('Jung', G1, { betreuungVon: tagPlus(heute, -10) })
  r = await neu(leitung, jung, { tag: tagPlus(heute, -20), um: '10:15' })
  check('Für einen Tag, an dem das Kind hier noch nicht betreut wurde, entsteht kein Eintrag (409, nicht_betreut)',
    r.status === 409 && r.body.grund === 'nicht_betreut' && await zeilen({ kindId: jung }) === 0, zeig(r))
  check('GEGENPROBE: Für einen Tag IN seiner Betreuung entsteht er (201)',
    (await neu(leitung, jung, { tag: tagPlus(heute, -5), um: '10:15' })).status === 201)
}
{
  const vorher = await zeilen()
  const ohneArzt = eintrag(anni); delete ohneArzt.arzt
  r = await sende(f1, '/api/kita/vorfaelle', 'POST', ohneArzt)
  const a1 = r.status === 400 && r.body.feld === 'arzt'
  r = await neu(f1, anni, { hergang: '   ' })
  check('Ohne die Angabe zum Arzt (400, Feld „arzt") und ohne Hergang (400, Feld „hergang") entsteht nichts',
    a1 && r.status === 400 && r.body.feld === 'hergang' && await zeilen() === vorher, zeig(r))
}
r = await neu(f1, bodo, { arzt: true })
const vArzt = r.body.id
check('War ein Arzt nötig, erinnert die Antwort an die Unfallanzeige — und überlässt die Entscheidung der Leitung',
  r.status === 201 && /Unfallanzeige/.test(r.body.hinweis ?? '') && /entscheidet die Leitung/.test(r.body.hinweis ?? ''), zeig(r))
{
  const vorher = await zeilen()
  r = await neu(leitung2, anni)
  const fremd = r.status === 404
  r = await fetch(`${BASIS}/api/kita/vorfaelle`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(eintrag(anni)) })
  check('Die Leitung des anderen Hauses findet das Kind nicht (404), und ohne Anmeldung geht nichts (401) — keine Zeile',
    fremd && r.status === 401 && await zeilen() === vorher, `fremd: ${fremd}, ohne Anmeldung: HTTP ${r.status}`)
}

// ══ 2. Lesen ════════════════════════════════════════════════════════════════
console.log('\n=== 2. Wer das Verbandbuch liest ===')
{
  const vorher = await spur(uF1.id, 'vorfaelle', { unitId: G1 })
  r = await hole(f1, '/api/kita/vorfaelle')
  const e = (r.body.eintraege ?? []).find(x => x.id === vAnni)
  check('Die Fachkraft sieht im Dienst den Eintrag ihrer Gruppe von heute — im Klartext, mit dem Namen des Kindes und dem, der eingetragen hat',
    r.status === 200 && r.body.gruppe?.id === G1 && r.body.leitung === false && e?.kind === `Anni ${NACHNAME}` && e.datum === heute && e.um === jetzt
    && e.inhalt?.ort === 'Garten, an der Rutsche' && e.inhalt.verletzung === 'Schürfwunde am linken Knie' && e.inhalt.ersthelfer === HELFERIN
    && e.inhalt.zeugen === ZEUGE && e.inhalt.arzt === false && e.inhalt.hilfeUm === jetzt
    && e.eingetragenVon === 'Greta Imdienst' && e.nachgetragen === false && e.elternInformiert === null, zeig(r))
  check('Ein Eintrag nennt genau diese Felder — und sein Inhalt genau diese',
    felder(e) === 'datum,eingetragenAm,eingetragenVon,elternInformiert,id,inhalt,kind,kindId,nachgetragen,nachtraege,um,zurueckgezogen,zurueckziehbar'
    && felder(e?.inhalt) === 'arzt,ersteHilfe,ersthelfer,hergang,hilfeUm,ort,verletzung,zeugen', `${felder(e)} | ${felder(e?.inhalt)}`)
  check('Der Abruf steht im Zugriffsprotokoll — bei der Gruppe', await spur(uF1.id, 'vorfaelle', { unitId: G1 }) === vorher + 1)
  check('Was in der Gruppe nebenan geschah, steht nicht dabei', !JSON.stringify(r.body).includes(cleo))
}
r = await hole(f1, `/api/kita/vorfaelle?unitId=${G2}`)
check('Eine mitgeschickte Gruppe ändert für die Fachkraft nichts: Welche Gruppe es ist, sagt der Dienstplan',
  r.status === 200 && r.body.gruppe?.id === G1 && !JSON.stringify(r.body).includes(cleo), zeig(r))
{
  const vorher = await spur(uF1.id, 'vorfaelle')
  r = await hole(f1, `/api/kita/vorfaelle?kindId=${anni}`)
  a = await hole(f1, '/api/kita/vorfaelle?kindId=az-pruef-kein-kind')
  check('Alle Einträge zu einem Kind bekommt die Fachkraft nicht (403, nur_leitung) — für ein Kind, das es nicht gibt, dieselbe Antwort; nichts im Protokoll',
    r.status === 403 && r.body.grund === 'nur_leitung' && a.status === 403 && a.body.grund === 'nur_leitung'
    && await spur(uF1.id, 'vorfaelle') === vorher, `${zeig(r)} | ${zeig(a)}`)
}
{
  const vorher = await spur(uLeitung.id, 'vorfaelle', { kindId: anni })
  r = await hole(leitung, `/api/kita/vorfaelle?kindId=${anni}`)
  const gestern = (r.body.eintraege ?? []).find(x => x.id === vGestern)
  check('Die Leitung sieht alles zu einem Kind: den Eintrag von heute und den von gestern — der als nachgetragen dasteht',
    r.status === 200 && r.body.leitung === true && r.body.kind?.name === `Anni ${NACHNAME}` && ids(r).includes(vAnni) && gestern?.nachgetragen === true
    && gestern.eingetragenVon === 'Verband Leitung' && !ids(r).includes(vArzt), zeig(r))
  check('Auch ihr Abruf steht im Zugriffsprotokoll — beim Kind', await spur(uLeitung.id, 'vorfaelle', { kindId: anni }) === vorher + 1)
}
r = await hole(leitung2, `/api/kita/vorfaelle?kindId=${anni}`)
a = await hole(leitung2, `/api/kita/vorfaelle?unitId=${G1}`)
check('Die Leitung des anderen Hauses kommt weder an das Kind noch an die Gruppe (404, 404)', r.status === 404 && a.status === 404, `${r.status} ${a.status}`)
r = await hole(leitung, '/api/kita/vorfaelle')
check('Ohne Kind und ohne Gruppe weiß die Schnittstelle nicht, was die Leitung sehen will (400)', r.status === 400, zeig(r))
{
  const vorN = await spur(uF3.id, 'notausgang', { unitId: G1 }), vorV = await spur(uF3.id, 'vorfaelle', { unitId: G1 })
  r = await hole(f3, '/api/kita/vorfaelle')
  const zu = r.status === 403 && r.body.notausgangMoeglich === true
  r = await hole(f3, '/api/kita/vorfaelle?notausgang=1')
  check('Ungestempelt ist das Verbandbuch zu; über den Notausgang geht es auf — und im Protokoll steht beides: der Notausgang und der Abruf',
    zu && r.status === 200 && ids(r).includes(vNotausgang)
    && await spur(uF3.id, 'notausgang', { unitId: G1 }) === vorN + 1 && await spur(uF3.id, 'vorfaelle', { unitId: G1 }) === vorV + 1, zeig(r))
}
{
  // Vier Einträge aus den letzten Tagen, alle von der Leitung nachgetragen: gestern offen, gestern erledigt
  // (ein ANDERER Vorfall, zwanzig Minuten später), vor sieben Tagen offen, vor acht Tagen offen.
  const nach = async (tage, informiert, um = '11:00') => (await neu(leitung, bodo, { tag: tagPlus(heute, -tage), um, elternInformiert: informiert })).body.id
  const offen1 = await nach(1, false), erledigt1 = await nach(1, true, '11:20'), offen7 = await nach(7, false), offen8 = await nach(8, false)
  check('(Aufbau) Es sind vier verschiedene Einträge', new Set([offen1, erledigt1, offen7, offen8]).size === 4 && [offen1, erledigt1, offen7, offen8].every(x => typeof x === 'string'))
  r = await hole(f1, '/api/kita/vorfaelle')
  check('Die Gruppe sieht aus den letzten Tagen, was noch offen ist: den von gestern und den von vor sieben Tagen',
    r.status === 200 && ids(r).includes(offen1) && ids(r).includes(offen7), JSON.stringify(ids(r)))
  check('Was erledigt ist (Eltern informiert) oder acht Tage her, sieht sie nicht mehr',
    typeof erledigt1 === 'string' && typeof offen8 === 'string' && !ids(r).includes(erledigt1) && !ids(r).includes(offen8), JSON.stringify(ids(r)))
  a = await hole(leitung, `/api/kita/vorfaelle?unitId=${G1}`)
  check('Über die Gruppe sieht die Leitung dasselbe wie die Gruppe', a.status === 200 && JSON.stringify(ids(a)) === JSON.stringify(ids(r)))
  a = await hole(leitung, `/api/kita/vorfaelle?kindId=${bodo}`)
  check('GEGENPROBE: Beim Kind sieht die Leitung alle vier', [offen1, erledigt1, offen7, offen8].every(id => ids(a).includes(id)), JSON.stringify(ids(a)))

  // ══ 3. Ergänzen ═══════════════════════════════════════════════════════════
  console.log('\n=== 3. Ein Eintrag wird ergänzt, nie geändert ===')
  const vor = await prisma.kindVorfall.findUnique({ where: { id: vAnni } })
  r = await ergaenze(f1, vAnni, { text: '  Schwellung ist zurückgegangen.  ' })
  const nachtrag = await prisma.kindVorfallNachtrag.findUnique({ where: { id: r.body.nachtragId ?? '' } })
  check('Die Fachkraft trägt zu ihrem Eintrag von heute nach (201) — der Nachtrag liegt verschlüsselt und trägt den Tag des Vorfalls',
    r.status === 201 && nachtrag?.vorfallId === vAnni && nachtrag.kindId === anni && nachtrag.datum === heute && nachtrag.verfasstVon === uF1.id
    && !nachtrag.textVerschluesselt.includes('Schwellung'), zeig(r))
  a = await hole(f1, '/api/kita/vorfaelle')
  check('Er steht unter dem Eintrag: Text ohne Rand, wer, wann',
    (a.body.eintraege ?? []).find(x => x.id === vAnni)?.nachtraege?.length === 1
    && a.body.eintraege.find(x => x.id === vAnni).nachtraege[0].text === 'Schwellung ist zurückgegangen.'
    && a.body.eintraege.find(x => x.id === vAnni).nachtraege[0].von === 'Greta Imdienst', zeig(a))
  r = await ergaenze(f1, vAnni, { elternInformiert: true })
  {
    const z = await prisma.kindVorfall.findUnique({ where: { id: vAnni } })
    check('„Eltern informiert" wird festgehalten (201): wann und von wem',
      r.status === 201 && r.body.nachtragId === null && z.elternInformiertAm instanceof Date && z.elternInformiertVon === uF1.id, zeig(r))
  }
  {
    const vorher = await prisma.kindVorfallNachtrag.count({ where: { vorfallId: vAnni } })
    r = await ergaenze(f1, vAnni, { elternInformiert: true, text: 'Noch einmal angerufen.' })
    check('Ein zweites Mal geht das nicht (409, schon_informiert) — und der mitgeschickte Nachtrag wird dann auch nicht gespeichert',
      r.status === 409 && r.body.grund === 'schon_informiert' && await prisma.kindVorfallNachtrag.count({ where: { vorfallId: vAnni } }) === vorher, zeig(r))
  }
  {
    // An einem Eintrag von HEUTE: Den sieht die Fachkraft auch noch, wenn die Leitung schneller war. (Einen von
    // gestern sähe sie dann nicht mehr und bekäme 404 statt 409 — beides richtig, aber nicht jedes Mal dasselbe.)
    const beide = await Promise.all([ergaenze(f1, vArzt, { elternInformiert: true }), ergaenze(leitung, vArzt, { elternInformiert: true })])
    check('Zwei halten es im selben Augenblick fest: einmal 201, einmal 409', beide.map(x => x.status).sort().join(',') === '201,409',
      beide.map(x => x.status).join(','))
  }
  r = await ergaenze(f1, vAnni, {})
  a = await ergaenze(f1, vAnni, { text: '   ' })
  check('Nichts zu ergänzen (400) und ein leerer Nachtrag (400)', r.status === 400 && a.status === 400, `${r.status} ${a.status}`)
  {
    const vorher = await prisma.kindVorfallNachtrag.count({ where: { vorfallId: { in: [vAnni, erledigt1, offen8] } } })
    r = await ergaenze(f2, vAnni, { text: 'Von nebenan.' })
    const nebenan = r.status === 404
    r = await ergaenze(f1, erledigt1, { text: 'Zu dem erledigten von gestern.' })
    const erledigt = r.status === 404
    r = await ergaenze(f1, offen8, { text: 'Zu dem von vor acht Tagen.' })
    const alt = r.status === 404
    r = await ergaenze(leitung2, vAnni, { text: 'Aus dem anderen Haus.' })
    const fremd = r.status === 404
    r = await ergaenze(leitung, 'az-pruef-kein-eintrag', { text: 'Ins Leere.' })
    check('Was jemand nicht sieht, ist für ihn „nicht gefunden" (404): die Gruppe nebenan, der erledigte von gestern, der von vor acht Tagen, das andere Haus, ein Eintrag, den es nicht gibt',
      nebenan && erledigt && alt && fremd && r.status === 404
      && await prisma.kindVorfallNachtrag.count({ where: { vorfallId: { in: [vAnni, erledigt1, offen8] } } }) === vorher,
      `nebenan ${nebenan}, erledigt ${erledigt}, alt ${alt}, fremd ${fremd}, leer ${r.status}`)
    r = await ergaenze(leitung, erledigt1, { text: 'Mutter hat zurückgerufen.' })
    check('GEGENPROBE: Die Leitung trägt zu dem erledigten von gestern nach (201) — der Nachtrag trägt den Tag des VORFALLS, nicht den von heute',
      r.status === 201 && (await prisma.kindVorfallNachtrag.findUnique({ where: { id: r.body.nachtragId ?? '' } }))?.datum === GESTERN, zeig(r))
  }
  r = await ergaenze(f3, vNotausgang, { text: 'Ohne Stempel.' })
  a = await ergaenze(f3, vNotausgang, { text: 'Über den Notausgang.', notausgang: true })
  check('Ungestempelt lässt sich nichts nachtragen (403) — über den Notausgang schon (201)', r.status === 403 && a.status === 201, `${r.status} ${a.status}`)
  {
    const z = await prisma.kindVorfall.findUnique({ where: { id: vAnni } })
    check('Der Eintrag selbst ist nach alledem, wie er geschrieben wurde: derselbe Inhalt, dieselbe Uhrzeit, derselbe Zeitpunkt, dasselbe Konto',
      z.inhaltVerschluesselt === vor.inhaltVerschluesselt && z.um === vor.um && z.datum === vor.datum
      && z.eingetragenVon === vor.eingetragenVon && z.eingetragenAm.getTime() === vor.eingetragenAm.getTime())
  }
  r = await sende(leitung, `/api/kita/vorfaelle/${vAnni}`, 'DELETE')
  a = await sende(leitung, `/api/kita/vorfaelle/${vAnni}`, 'PUT', eintrag(anni, { hergang: 'Etwas anderes.' }))
  check('Löschen und Überschreiben kennt die Schnittstelle nicht (405, 405) — der Eintrag ist noch da',
    r.status === 405 && a.status === 405 && await zeilen({ id: vAnni }) === 1, `${r.status} ${a.status}`)
}

// ══ 3b. Zurückziehen ════════════════════════════════════════════════════════
console.log('\n=== 3b. Zurückziehen: die Zeile bleibt, der Inhalt geht ===')
{
  const GRUND = 'Beim falschen Kind eingetragen.'
  const id = (await neu(f1, anni, { ort: 'Waschraum — gehört zu einem anderen Kind' })).body.id
  await ergaenze(f1, id, { text: 'Gehört eigentlich zu Bodo.' })
  r = await hole(f1, '/api/kita/vorfaelle')
  a = await hole(f3, '/api/kita/vorfaelle?notausgang=1')
  const l = await hole(leitung, `/api/kita/vorfaelle?kindId=${anni}`)
  check('In der Antwort steht, wer zurückziehen dürfte: wer eben geschrieben hat und die Leitung — die Kollegin nicht',
    eintragIn(r, id)?.zurueckziehbar === true && eintragIn(r, id).zurueckgezogen === null
    && eintragIn(a, id)?.zurueckziehbar === false && eintragIn(l, id)?.zurueckziehbar === true,
    `${eintragIn(r, id)?.zurueckziehbar} ${eintragIn(a, id)?.zurueckziehbar} ${eintragIn(l, id)?.zurueckziehbar}`)
  const unberuehrt = async () => {
    const z = await prisma.kindVorfall.findUnique({ where: { id } })
    return !!z?.inhaltVerschluesselt && z.zurueckgezogenAm === null && await prisma.kindVorfallNachtrag.count({ where: { vorfallId: id } }) === 1
  }
  r = await zieh(f3, id, { grund: 'Ich war es nicht.', notausgang: true })
  check('Die Kollegin zieht einen fremden Eintrag nicht zurück (403, nicht_mehr) — er steht unberührt da',
    r.status === 403 && r.body.grund === 'nicht_mehr' && await unberuehrt(), zeig(r))
  r = await zieh(f1, id, {})
  a = await zieh(f1, id, { grund: '   ' })
  check('Ohne Begründung geht es nicht (400, Feld „grund") — auch nicht mit einer aus Leerzeichen',
    r.status === 400 && r.body.feld === 'grund' && a.status === 400 && await unberuehrt(), `${zeig(r)} | ${zeig(a)}`)
  r = await zieh(f2, id, { grund: GRUND })
  a = await zieh(leitung2, id, { grund: GRUND })
  check('Die Gruppe nebenan und die Leitung des anderen Hauses finden ihn nicht (404, 404)',
    r.status === 404 && a.status === 404 && await unberuehrt(), `${r.status} ${a.status}`)

  r = await zieh(f1, id, { grund: `  ${GRUND}  ` })
  {
    const z = await prisma.kindVorfall.findUnique({ where: { id } })
    check('Wer ihn geschrieben hat, zieht ihn zurück (200): Der Inhalt ist fort, der Nachtrag gelöscht — die Zeile bleibt mit Tag, Uhrzeit und Konto',
      r.status === 200 && r.body.nachtraegeEntfernt === 1 && z.inhaltVerschluesselt === null
      && await prisma.kindVorfallNachtrag.count({ where: { vorfallId: id } }) === 0
      && z.datum === heute && z.um === jetzt && z.kindId === anni && z.eingetragenVon === uF1.id, zeig(r))
    check('Dabei steht, wer zurückgezogen hat und wann — und die Begründung liegt verschlüsselt',
      z.zurueckgezogenAm instanceof Date && z.zurueckgezogenVon === uF1.id
      && typeof z.rueckzugGrundVerschluesselt === 'string' && !z.rueckzugGrundVerschluesselt.includes('falschen'))
    const spur = await prisma.auditLog.findMany({ where: { entityType: 'KindVorfall', entityId: id } })
    check('Das Zurückziehen steht im Änderungsprotokoll — mit dem Konto, ohne die Begründung',
      spur.length === 1 && spur[0].userId === uF1.id && !JSON.stringify(spur[0]).includes('falschen'), JSON.stringify(spur).slice(0, 200))
  }
  r = await hole(f1, '/api/kita/vorfaelle')
  {
    const e = eintragIn(r, id)
    check('Die Gruppe sieht ihn heute noch — als zurückgezogen: ohne Inhalt, mit Begründung und Namen, und nicht noch einmal zurückziehbar',
      e?.inhalt === null && e.zurueckgezogen?.grund === GRUND && e.zurueckgezogen.von === 'Greta Imdienst'
      && e.nachtraege.length === 0 && e.zurueckziehbar === false, JSON.stringify(e)?.slice(0, 260))
  }
  r = await zieh(leitung, id, { grund: 'Noch einmal, anders begründet.' })
  check('Ein zweites Mal geht es nicht (409, schon_zurueckgezogen) — auch nicht für die Leitung, und die erste Begründung bleibt',
    r.status === 409 && r.body.grund === 'schon_zurueckgezogen'
    && eintragIn(await hole(f1, '/api/kita/vorfaelle'), id)?.zurueckgezogen?.grund === GRUND, zeig(r))
  r = await ergaenze(f1, id, { text: 'Doch noch etwas.' })
  a = await ergaenze(leitung, id, { elternInformiert: true })
  check('Ein zurückgezogener Eintrag lässt sich nicht mehr ergänzen (409, zurueckgezogen) — kein Nachtrag, kein „Eltern informiert"',
    r.status === 409 && r.body.grund === 'zurueckgezogen' && a.status === 409 && a.body.grund === 'zurueckgezogen'
    && await prisma.kindVorfallNachtrag.count({ where: { vorfallId: id } }) === 0
    && (await prisma.kindVorfall.findUnique({ where: { id } })).elternInformiertAm === null, `${zeig(r)} | ${zeig(a)}`)
  r = await neu(f1, anni, { ort: 'Waschraum — gehört zu einem anderen Kind' })
  check('Derselbe Vorfall danach noch einmal eingetragen ist ein NEUER Eintrag (201) — ein zurückgezogener ist kein „derselbe"',
    r.status === 201 && typeof r.body.id === 'string' && r.body.id !== id, zeig(r))
}
{
  // Die halbe Stunde: Der Zeitpunkt des Eintragens wird von Hand zurückgestellt.
  const id = (await neu(f1, bodo, { ort: 'Garderobe' })).body.id
  const vor = minuten => prisma.kindVorfall.update({ where: { id }, data: { eingetragenAm: new Date(Date.now() - minuten * 60000) } })
  await vor(31)
  r = await zieh(f1, id, { grund: 'Zu spät gemerkt.' })
  check('Nach einunddreißig Minuten zieht auch die Verfasserin nicht mehr zurück (403, nicht_mehr) — und so steht es schon in der Liste',
    r.status === 403 && r.body.grund === 'nicht_mehr' && eintragIn(await hole(f1, '/api/kita/vorfaelle'), id)?.zurueckziehbar === false
    && (await prisma.kindVorfall.findUnique({ where: { id } })).zurueckgezogenAm === null, zeig(r))
  await vor(29)
  r = await zieh(f1, id, { grund: 'Gerade noch gemerkt.' })
  check('GEGENPROBE: Nach neunundzwanzig Minuten geht es noch (200)', r.status === 200, zeig(r))
}
{
  const id = (await neu(leitung, bodo, { tag: GESTERN, um: '12:00', ort: 'Flur, gestern' })).body.id
  r = await hole(f1, '/api/kita/vorfaelle')
  const vorher = ids(r).includes(id)
  r = await zieh(leitung, id, { grund: 'Doppelt eingetragen.' })
  a = await hole(f1, '/api/kita/vorfaelle')
  check('Die Leitung zieht einen Eintrag von gestern zurück (200) — danach steht er nicht mehr in der Liste der Gruppe: An ihm ist nichts mehr offen',
    vorher && r.status === 200 && !ids(a).includes(id), `vorher ${vorher}, HTTP ${r.status}, danach ${ids(a).includes(id)}`)
  a = await hole(leitung, `/api/kita/vorfaelle?kindId=${bodo}`)
  check('Beim Kind sieht die Leitung ihn weiter — als zurückgezogen, mit ihrer Begründung',
    eintragIn(a, id)?.zurueckgezogen?.grund === 'Doppelt eingetragen.' && eintragIn(a, id).zurueckgezogen.von === 'Verband Leitung' && eintragIn(a, id).inhalt === null)
}

// ══ 3c. In der Liste der Gruppe ═════════════════════════════════════════════
console.log('\n=== 3c. Die Liste der Gruppe: dass, wann, ob offen — kein Inhalt ===')
{
  const listig = await kind('Listig', G1)
  const inListe = async sitzung => {
    const l = await hole(sitzung, sitzung === leitung ? `/api/kita/gruppe?unitId=${G1}` : '/api/kita/gruppe')
    return { status: l.status, stand: l.body.stand, kind: (l.body.kinder ?? []).find(k => k.id === listig), roh: JSON.stringify(l.body) }
  }
  const gleich = (ist, soll) => JSON.stringify(ist) === JSON.stringify(soll)
  let l = await inListe(f1)
  const s0 = l.stand
  check('Ohne Eintrag steht am Kind in der Liste nichts vom Verbandbuch',
    l.status === 200 && !!l.kind && l.kind.ersteHilfe === null && /^[0-9a-f]{32}$/.test(s0 ?? ''), JSON.stringify(l.kind?.ersteHilfe))
  check('GEGENPROBE: Zweimal geladen, ohne dass etwas geschah: derselbe Stand', (await inListe(f1)).stand === s0)
  const id = (await neu(f1, listig, { ort: 'Kletterwand im Hof' })).body.id
  l = await inListe(f1)
  const s1 = l.stand
  check('Nach dem Festhalten stehen dort die Uhrzeit und „noch offen" — und der Stand der Liste ist ein anderer',
    typeof id === 'string' && gleich(l.kind?.ersteHilfe, { um: jetzt, offen: true }) && s1 !== s0, JSON.stringify(l.kind?.ersteHilfe))
  check('Vom Inhalt steht nichts in der Liste: kein Ort, keine Verletzung, nicht, wer geholfen hat',
    !l.roh.includes('Kletterwand') && !l.roh.includes('Schürfwunde') && !l.roh.includes(HELFERIN) && !l.roh.includes(id))
  await ergaenze(f1, id, { elternInformiert: true })
  l = await inListe(f1)
  const s2 = l.stand
  check('Sind die Eltern informiert, ist nichts mehr offen — wieder ein anderer Stand',
    gleich(l.kind?.ersteHilfe, { um: jetzt, offen: false }) && s2 !== s1, JSON.stringify(l.kind?.ersteHilfe))
  await zieh(f1, id, { grund: 'Nur für die Prüfung der Liste.' })
  l = await inListe(f1)
  check('Ist der Eintrag zurückgezogen, steht am Kind nichts mehr — und der Stand hat sich wieder geändert',
    l.kind?.ersteHilfe === null && l.stand !== s2, JSON.stringify(l.kind?.ersteHilfe))
  r = await neu(leitung, listig, { tag: GESTERN, um: '09:00', ort: 'Gestern im Flur' })
  l = await inListe(f1)
  check('Ein offener Eintrag von gestern steht ohne Uhrzeit da — die Liste sagt dann „an einem der letzten Tage"',
    r.status === 201 && gleich(l.kind?.ersteHilfe, { um: null, offen: true }), JSON.stringify(l.kind?.ersteHilfe))
  check('Die Leitung sieht in der Liste dasselbe', gleich((await inListe(leitung)).kind?.ersteHilfe, { um: null, offen: true }))
}

// ══ 4. Die Sperren ══════════════════════════════════════════════════════════
console.log('\n=== 3d. Das Verbandbuch eines Hauses (§398) ===')
{
  // Zwei Zeilen von Hand: eine aus dem Vorjahr im selben Haus, eine von heute im Haus nebenan. Am Ende sind sie wieder fort.
  const vorjahr = await prisma.kindVorfall.create({ data: { customerId: A, locationId: H1, unitId: G1, kindId: bodo, datum: `${JAHR - 1}-06-15`, um: '09:00', eingetragenVon: uLeitung.id } })
  const nebenan = await prisma.kindVorfall.create({ data: { customerId: A, locationId: H2, unitId: G3, kindId: bodo, datum: heute, um: '00:01', eingetragenVon: uLeitung.id } })
  const uLeitung2 = await prisma.user.findUnique({ where: { email: MAIL.leitung2 }, select: { id: true } })
  // Von Hand gelesen, nicht mit der Abfrage des Programms.
  const soll = async (haus, j) => (await prisma.kindVorfall.findMany({
    where: { locationId: haus, datum: { gte: `${j}-01-01`, lte: `${j}-12-31` } }, orderBy: [{ datum: 'asc' }, { um: 'asc' }, { id: 'asc' }], select: { id: true },
  })).map(z => z.id)
  const buch = (wer, haus, j) => hole(wer, `/api/kita/vorfaelle?locationId=${haus}${j === undefined ? '' : `&jahr=${j}`}`)
  const imAudit = () => prisma.auditLog.findMany({ where: { userId: uLeitung.id, entityType: 'KitaVerbandbuch', entityId: H1, action: 'export' }, orderBy: { createdAt: 'desc' } })

  const spurVor = await spur(uLeitung.id, 'verbandbuch'), auditVor = (await imAudit()).length
  r = await buch(leitung, H1, JAHR)
  const erwartet = await soll(H1, JAHR)
  check('Die Leitung bekommt das Buch ihres Hauses für ein Jahr: genau die Einträge dieses Hauses und Jahres, der älteste zuerst',
    r.status === 200 && r.body.haus?.id === H1 && r.body.jahr === JAHR && erwartet.length >= 3 && ids(r).join() === erwartet.join()
    && !ids(r).includes(vorjahr.id) && !ids(r).includes(nebenan.id), `${zeig(r).slice(0, 160)} | soll ${erwartet.length}`)
  const zurueck = (r.body.eintraege ?? []).find(e => e.zurueckgezogen)
  const voll = (r.body.eintraege ?? []).find(e => e.inhalt && e.gruppe === 'Verbandgruppe Igel')
  check('Darin steht das Zurückgezogene ohne Inhalt, das Übrige im Klartext mit Kind und Gruppe — und nirgends das Konto, das eingetragen hat',
    !!zurueck && zurueck.inhalt === null && !!voll && voll.kind.endsWith(NACHNAME) && voll.inhalt.ersthelfer === HELFERIN
    && (r.body.eintraege ?? []).length > 0 && (r.body.eintraege ?? []).every(e => !('eingetragenVonId' in e)),
    JSON.stringify({ zurueck: !!zurueck, voll: !!voll }))
  const audit = await imAudit()
  check('Der Abruf steht EINMAL im Zugriffsprotokoll, als eigene Art — und im Änderungsprotokoll mit Haus, Jahr und der Zahl der Einträge',
    await spur(uLeitung.id, 'verbandbuch') === spurVor + 1 && audit.length === auditVor + 1
    && audit[0]?.details?.jahr === JAHR && audit[0]?.details?.eintraege === erwartet.length, JSON.stringify(audit[0]?.details ?? null))

  r = await buch(leitung, H1, JAHR - 1)
  check('Das Vorjahr ist ein eigenes Buch: Dort steht der Eintrag vom Vorjahr — und nicht der von heute',
    r.status === 200 && ids(r).join() === (await soll(H1, JAHR - 1)).join() && ids(r).includes(vorjahr.id) && !ids(r).includes(erwartet[erwartet.length - 1])
    && eintragIn(r, vorjahr.id)?.inhalt === null && eintragIn(r, vorjahr.id)?.zurueckgezogen === null, zeig(r).slice(0, 200))
  r = await buch(leitung, H1)
  a = await buch(leitung, H1, JAHR - 5)
  check('Ohne Jahr kommt das laufende; zur Wahl stehen dieses und die fünf davor — und das älteste davon geht auf (200)',
    r.status === 200 && r.body.jahr === JAHR && (r.body.jahre ?? []).join() === [0, 1, 2, 3, 4, 5].map(n => JAHR - n).join()
    && a.status === 200 && a.body.jahr === JAHR - 5, `${zeig(r).slice(0, 100)} | ${a.status}`)

  const vorJ = await spur(uLeitung.id, 'verbandbuch')
  const schlecht = []
  for (const j of [JAHR + 1, JAHR - 6, 'abc', `${JAHR}1`, '']) schlecht.push(await buch(leitung, H1, j))
  check('Ein Jahr in der Zukunft, eines, aus dem nichts mehr aufbewahrt wird, und eines, das keines ist: 400 mit den Jahren, die es gibt — nichts im Protokoll',
    schlecht.every(x => x.status === 400 && x.body.grund === 'jahr' && Array.isArray(x.body.jahre) && !('eintraege' in x.body))
    && await spur(uLeitung.id, 'verbandbuch') === vorJ, schlecht.map(x => x.status).join())

  const vorF = await spur(uF1.id, 'verbandbuch')
  r = await buch(f1, H1, JAHR)
  a = await buch(f1, 'az-pruef-kein-haus', JAHR)
  check('Die Fachkraft bekommt das Buch nicht (403, nur_leitung) — für ein Haus, das es nicht gibt, dieselbe Antwort; nichts im Protokoll',
    r.status === 403 && r.body.grund === 'nur_leitung' && a.status === 403 && a.body.grund === 'nur_leitung' && !('eintraege' in r.body)
    && await spur(uF1.id, 'verbandbuch') === vorF, `${zeig(r)} | ${zeig(a)}`)
  const vorL2 = await spur(uLeitung2.id, 'verbandbuch')
  r = await buch(leitung2, H1, JAHR)
  a = await buch(leitung2, 'az-pruef-kein-haus', JAHR)
  check('Die Leitung des Hauses nebenan auch nicht: Ein fremdes Haus und eines, das es nicht gibt, sehen gleich aus (404) — nichts im Protokoll',
    r.status === 404 && a.status === 404 && JSON.stringify(r.body) === JSON.stringify(a.body) && !('eintraege' in r.body)
    && await spur(uLeitung2.id, 'verbandbuch') === vorL2, `${zeig(r)} | ${zeig(a)}`)
  r = await buch(leitung2, H2, JAHR)
  check('GEGENPROBE: Das Buch ihres eigenen Hauses bekommt sie (200) — mit dem Eintrag, der dort steht, und keinem aus dem ersten Haus',
    r.status === 200 && r.body.haus?.id === H2 && ids(r).join() === (await soll(H2, JAHR)).join() && ids(r).includes(nebenan.id)
    && !ids(r).some(id => erwartet.includes(id)), zeig(r).slice(0, 200))

  await prisma.kindVorfall.deleteMany({ where: { id: { in: [vorjahr.id, nebenan.id] } } })
}

console.log('\n=== 4. Das Festhalten wartet — auf den täglichen Lauf und auf die Aktenfelder ===')
{
  const lauf = await wartetAufSperre(`kita-aufraeumen:${A}`, () => neu(f1, anni, { ort: 'Flur — während der Lauf unterwegs war' }))
  check('Solange der tägliche Lauf des Trägers unterwegs ist, WARTET der Eintrag — und entsteht danach (201)',
    lauf.wartete && lauf.antwort.status === 201, `gewartet: ${lauf.wartete}, danach HTTP ${lauf.antwort.status}`)
  const akten = await wartetAufSperre(`kita-aktenfelder:${A}`, () => neu(f1, anni, { ort: 'Flur — während ein Kind entfernt wurde' }))
  check('Ebenso, solange jemand unter der Sperre der Aktenfelder ein Kind entfernt (201 danach)',
    akten.wartete && akten.antwort.status === 201, `gewartet: ${akten.wartete}, danach HTTP ${akten.antwort.status}`)
}

// ══ 5. Entfernen und Auskunft ═══════════════════════════════════════════════
console.log('\n=== 5. Ein Kind mit einem Eintrag — entfernen und Auskunft ===')
{
  const irrtum = await kind('Irrtum', G1), leer = await kind('Leer', G1)
  r = await neu(leitung, irrtum)
  const da = r.status === 201
  r = await sende(leitung, `/api/kita/kinder/${irrtum}`, 'DELETE')
  check('Ein Kind, für das Erste Hilfe festgehalten ist, lässt sich nicht restlos entfernen (409, hat_vorfaelle) — Kind und Eintrag bleiben',
    da && r.status === 409 && r.body.grund === 'hat_vorfaelle'
    && await prisma.kind.count({ where: { id: irrtum } }) === 1 && await zeilen({ kindId: irrtum }) === 1, zeig(r))
  r = await sende(leitung, `/api/kita/kinder/${leer}`, 'DELETE')
  check('GEGENPROBE: Ein Kind ohne Eintrag und ohne Anwesenheit lässt sich entfernen (200)',
    r.status === 200 && await prisma.kind.count({ where: { id: leer } }) === 0, zeig(r))
  const doch = await kind('Doch', G1)
  const id = (await neu(leitung, doch)).body.id
  await zieh(leitung, id, { grund: 'Das Kind wurde versehentlich doppelt angelegt.' })
  r = await sende(leitung, `/api/kita/kinder/${doch}`, 'DELETE')
  check('Ein Kind, dessen einziger Eintrag ZURÜCKGEZOGEN ist, lässt sich entfernen (200) — und die Zeile ohne Inhalt geht mit',
    r.status === 200 && await prisma.kind.count({ where: { id: doch } }) === 0 && await prisma.kindVorfall.count({ where: { kindId: doch } }) === 0, zeig(r))
}
{
  const emil = await kind('Emil', G1)
  const id = (await neu(leitung, emil, { zeugen: ZEUGE })).body.id
  await zieh(leitung, id, { grund: 'Stand beim falschen Kind — gehört zu Anni.' })
  r = await hole(leitung, `/api/kita/kinder/${emil}/auskunft`)
  const block = r.body.bloecke?.find(b => b.id === 'vorfaelle')
  check('In der Auskunft steht von einem zurückgezogenen Eintrag nur, DASS es ihn gab und wann er zurückgezogen wurde — kein Inhalt, keine Begründung',
    block?.anzahl === 1 && felder(block.daten[0]) === 'datum,eingetragenAm,um,zurueckgezogenAm'
    && !JSON.stringify(block).includes('Rutsche') && !JSON.stringify(block).includes('falschen Kind')
    && (block.zeilen ?? []).flat().every(w => !kennwort(w.name)), JSON.stringify(block?.daten))
}
{
  const dora = await kind('Dora', G1)
  const id = (await neu(leitung, dora, { zeugen: ZEUGE, arzt: true, hilfeUm: jetzt })).body.id
  await ergaenze(leitung, id, { text: 'Beim Kinderarzt gewesen, nichts gebrochen.', elternInformiert: true })
  r = await hole(leitung, `/api/kita/kinder/${dora}/auskunft`)
  const block = r.body.bloecke?.find(b => b.id === 'vorfaelle')
  check('Die Auskunft hat einen Abschnitt „Vorfälle und Erste Hilfe" mit zwei Zeilen: dem Eintrag und dem Nachtrag',
    r.status === 200 && block?.bezeichnung === 'Vorfälle und Erste Hilfe' && block.anzahl === 2, JSON.stringify(block)?.slice(0, 300))
  check('Wer geholfen und wer es gesehen hat, steht NICHT in der Auskunft — das sind Namen Dritter',
    !!block && !JSON.stringify(block).includes(HELFERIN) && !JSON.stringify(block).includes(ZEUGE))
  check('Der Eintrag nennt genau diese Felder, der Nachtrag genau diese',
    felder(block?.daten?.[0]) === 'arzt,datum,eingetragenAm,elternInformiertAm,ersteHilfe,hergang,hilfeUm,ort,um,verletzung'
    && felder(block?.daten?.[1]) === 'nachgetragenAm,nachtrag,zumVorfallVom', `${felder(block?.daten?.[0])} | ${felder(block?.daten?.[1])}`)
  const worte = (block?.zeilen ?? []).flat()
  check('In Worten steht es lesbar da: was geschah, „ja" beim Arzt, der Nachtrag — und kein Feldname sieht aus wie einer aus der Datenbank',
    worte.some(w => w.name === 'Was geschehen ist' && w.wert === 'Beim Rennen gestolpert und auf das Knie gefallen.')
    && worte.some(w => w.name === 'Ärztliche Behandlung nötig' && w.wert === 'ja')
    && worte.some(w => w.name === 'Nachtrag' && w.wert === 'Beim Kinderarzt gewesen, nichts gebrochen.')
    && worte.length === 13 && worte.every(w => !kennwort(w.name)), JSON.stringify(worte.map(w => w.name)))
  check('Die Auskunft sagt, wann die Einträge gelöscht werden und worauf das beruht',
    /fünften Jahres/.test(block?.wann ?? '') && /DGUV Vorschrift 1/.test(block?.grundlage ?? ''), `${block?.wann} | ${block?.grundlage}`)
}

// ══ 6. Der tägliche Lauf ════════════════════════════════════════════════════
console.log('\n=== 6. Fünf Jahre — mit eigener Grenze, und das Kind bleibt so lange stehen ===')
{
  // Der Träger bewahrt die Anwesenheit ZEHN Jahre auf. Die fünf Jahre des Verbandbuchs folgen dem nicht.
  jahreVorher = (await prisma.orgSettings.findUnique({ where: { customerId: A }, select: { kitaAufbewahrungJahre: true } }))?.kitaAufbewahrungJahre ?? null
  await prisma.orgSettings.updateMany({ where: { customerId: A }, data: { kitaAufbewahrungJahre: 10 } })
  const muster = (await prisma.kindVorfall.findUnique({ where: { id: vAnni } })).inhaltVerschluesselt
  const alt = (kindId, datum) => prisma.kindVorfall.create({
    data: { customerId: A, locationId: H1, unitId: G1, kindId, datum, um: '10:00', inhaltVerschluesselt: muster, eingetragenVon: uLeitung.id },
  })
  const zettel = (vorfallId, kindId, datum) => prisma.kindVorfallNachtrag.create({
    data: { customerId: A, vorfallId, kindId, datum, textVerschluesselt: muster, verfasstVon: uLeitung.id },
  })
  // Anni wird noch betreut: ein Eintrag vom Stichtag, einer vom Tag danach — jeder mit einem Nachtrag.
  const anniAlt = await alt(anni, ZU_ALT), anniNoch = await alt(anni, NOCH_DA)
  const zAlt = await zettel(anniAlt.id, anni, ZU_ALT), zNoch = await zettel(anniNoch.id, anni, NOCH_DA)
  // Ein Nachtrag vom Stichtag, dessen Eintrag es nicht (mehr) gibt.
  const zVerwaist = await zettel(OHNE_EINTRAG, anni, ZU_ALT)
  // Drei Kinder, deren Betreuung vor sechzig Tagen endete (das dritte: am Stichtag) — keines hat eine Anwesenheit.
  const ENDE = tagPlus(heute, -60)
  const mitEintrag = await kind('Ehemals', null, { betreuungBis: ENDE })
  const ohneEintrag = await kind('Niemals', null, { betreuungBis: ENDE })
  const nurAlt = await kind('Damals', null, { betreuungVon: `${JAHR - 8}-01-01`, betreuungBis: ZU_ALT })
  // Und eines, dessen einziger Eintrag (aus seiner Betreuungszeit, nicht alt) zurückgezogen ist.
  const nurZurueck = await kind('Zurück', null, { betreuungBis: ENDE })
  const zurueck = (await neu(leitung, nurZurueck, { tag: tagPlus(heute, -70), um: '10:15' })).body.id
  await zieh(leitung, zurueck, { grund: 'Gehörte zu einem anderen Kind.' })
  r = await neu(leitung, mitEintrag, { tag: tagPlus(heute, -70), um: '10:15' })
  const jung = r.body.id
  const damals = await alt(nurAlt, ZU_ALT)
  check('(Aufbau) Für das ehemalige Kind ist ein Eintrag aus seiner Betreuungszeit nachgetragen (201)', r.status === 201, zeig(r))

  r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
  check(`Der Lauf geht durch (200), und der Eintrag vom ${ZU_ALT} ist fort — obwohl der Träger die Anwesenheit zehn Jahre aufbewahrt`,
    r.status === 200 && await prisma.kindVorfall.count({ where: { id: anniAlt.id } }) === 0, zeig(r))
  check('Der Bericht meldet genau die zwei Einträge vom Stichtag als gelöscht', r.body.bericht?.vorfaelleGeloescht === 2, zeig(r))
  check(`GEGENPROBE: Der vom ${NOCH_DA} steht noch da, mit seinem Nachtrag`,
    await prisma.kindVorfall.count({ where: { id: anniNoch.id } }) === 1 && await prisma.kindVorfallNachtrag.count({ where: { id: zNoch.id } }) === 1)
  check('Mit dem Eintrag ging sein Nachtrag', await prisma.kindVorfallNachtrag.count({ where: { id: zAlt.id } }) === 0)
  check('Auch der Nachtrag ohne Eintrag ist fort: Der Lauf erkennt ihn an seinem Tag',
    await prisma.kindVorfallNachtrag.count({ where: { id: zVerwaist.id } }) === 0)
  check('Das ehemalige Kind MIT einem Eintrag steht noch da — sonst stünde im Verbandbuch ein Eintrag über niemanden',
    await prisma.kind.count({ where: { id: mitEintrag } }) === 1 && await prisma.kindVorfall.count({ where: { id: jung ?? '' } }) === 1)
  check('GEGENPROBE: Das ehemalige Kind OHNE Eintrag ist fort', await prisma.kind.count({ where: { id: ohneEintrag } }) === 0)
  check('Ein ZURÜCKGEZOGENER Eintrag hält kein Kind: Das ehemalige Kind ist fort, und die Zeile ohne Inhalt ist mit ihm gegangen',
    typeof zurueck === 'string' && await prisma.kind.count({ where: { id: nurZurueck } }) === 0
    && await prisma.kindVorfall.count({ where: { id: zurueck } }) === 0)
  check('Das Kind, das nur noch der Eintrag vom Stichtag hielt, ist im selben Lauf mit ihm gegangen',
    await prisma.kindVorfall.count({ where: { id: damals.id } }) === 0 && await prisma.kind.count({ where: { id: nurAlt } }) === 0)
  check('(Die Einstellung des Trägers stand während des Laufs auf zehn Jahren)',
    (await prisma.orgSettings.findUnique({ where: { customerId: A }, select: { kitaAufbewahrungJahre: true } }))?.kitaAufbewahrungJahre === 10)
}

console.log('\n=== 7. Aufräumen ===')
await endzustand()
check('Von der Prüfung ist nichts übrig: kein Haus, kein Kind, kein Eintrag, kein Nachtrag, keine Zeile im Zugriffsprotokoll — und die Frist des Trägers steht wie vorher',
  await prisma.location.count({ where: { id: { in: [H1, H2] } } }) === 0
  && await prisma.kind.count({ where: { customerId: A, nachname: NACHNAME } }) === 0
  && await prisma.kindVorfall.count({ where: { locationId: { in: [H1, H2] } } }) === 0
  && await prisma.kindVorfallNachtrag.count({ where: { vorfallId: OHNE_EINTRAG } }) === 0
  && await prisma.kitaZugriff.count({ where: { unitId: { in: GRUPPEN } } }) === 0
  && ((await prisma.orgSettings.findUnique({ where: { customerId: A }, select: { kitaAufbewahrungJahre: true } }))?.kitaAufbewahrungJahre ?? null) === jahreVorher)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
