/**
 * Nachweis §390: Der Chip eines Kindes — die Zuordnung auf dem Server.
 *
 *     node --env-file=.env pruefungen/ax-kita-chip.mjs
 *
 * WAS HIER GEZEIGT WIRD
 *   1. Zuweisen: Die Leitung gibt einem Kind einen Chip. Abgelegt wird ein
 *      Siegel und die letzten vier Zeichen — die Nummer steht nirgends: nicht
 *      in der Tabelle, nicht in der Antwort, nicht in der Akte, nicht im
 *      Protokoll der Änderungen.
 *   2. Ein Chip gehört EINEM Kind. Derselbe Chip — auch anders geschrieben —
 *      wird für ein zweites Kind abgelehnt, ohne zu sagen, wem er gehört; zwei
 *      Fenster zugleich bekommen ihn nicht beide.
 *   3. Ein neuer Chip ersetzt den alten nur ausdrücklich — und der alte ist
 *      dann wieder frei. Wegnehmen löscht die Zeile.
 *   4. Wer darf: nur die Leitung des Hauses und der Träger.
 *   5. Die Auskunft nennt den Chip; mit dem Ende der Betreuung und mit dem
 *      Kind geht er.
 *
 * WAS HIER NICHT GEZEIGT WIRD
 * Das LESEN eines Chips am Tablet der Gruppe — das gibt es in diesem Schritt
 * noch nicht. Hier entsteht nur, woran ein Chip später wiedererkannt wird.
 *
 * Eigene Häuser und Kinder unter dem Demo-Träger; die Edition wird am Anfang
 * ein- und am Ende ausgeschaltet. NIE zugleich mit einer anderen Kita-Prüfung
 * gegen dieselbe Datenbank.
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const H1 = 'ax-pruef-haus-eins', H2 = 'ax-pruef-haus-zwei'
const HAEUSER = [H1, H2]
const G1 = 'ax-pruef-gruppe-eins', GX = 'ax-pruef-gruppe-haus-zwei'
const GRUPPEN = [G1, GX]
const F1 = 'ax-pruef-kraft-eins'
const MARKE = 'ax-pruefung'
const NACHNAME = 'Chipkind'
const MAIL = { leitung: 'ax-leitung@pruefung.test', leitung2: 'ax-leitung2@pruefung.test', f1: 'ax-f1@pruefung.test' }

// Drei Chips. N1 kommt in zwei Schreibweisen vor — es ist derselbe.
const N1 = '04A1B2C3D4', N1_ANDERS = ' 04:a1-B2 c3.d4 ', N2 = '0003845218', N3 = '1122334455667788'

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const zeig = r => `HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({ where: { locationId: { in: HAEUSER } }, select: { id: true } })).map(k => k.id)
  await prisma.kindChip.deleteMany({ where: { OR: [{ kindId: { in: ids } }, { ausgegebenVon: MARKE }] } })
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: GRUPPEN } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: GRUPPEN } } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: F1 } })
  await prisma.location.deleteMany({ where: { id: { in: HAEUSER } } })
}
/**
 * Chips OHNE Kind — nur beim START weggeräumt (dieselbe Lehre wie in
 * `am-kita-heimweg.mjs`): Ein Programm, das beim Entfernen eines Kindes den
 * Chip vergisst, hinterlässt eine solche Zeile — und der Abschnitt dazu fängt
 * genau das. Bliebe sie danach liegen, wäre jeder weitere Lauf an der
 * Ausgangslage rot statt an der Stelle, um die es geht.
 */
async function verwaisteWeg() {
  const da = new Set((await prisma.kind.findMany({ where: { customerId: A }, select: { id: true } })).map(k => k.id))
  const ohneKind = (await prisma.kindChip.findMany({ where: { customerId: A }, select: { id: true, kindId: true } }))
    .filter(z => !da.has(z.kindId)).map(z => z.id)
  if (ohneKind.length === 0) return
  await prisma.kindChip.deleteMany({ where: { id: { in: ohneKind } } })
  console.log(`(Vor dem Start weggeräumt: ${ohneKind.length} Chip(s) ohne Kind — von einem früheren, roten Lauf.)`)
}
async function endzustand() {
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
await wegraeumen()
await verwaisteWeg()
await prisma.customer.updateMany({ where: { id: A }, data: { kitaEdition: false } })

// ══ Einrichten ══════════════════════════════════════════════════════════════
const hash = await bcrypt.hash('Test1234!', 4)
for (const [id, name] of [[H1, 'Prüfhaus Chip'], [H2, 'Prüfhaus Chip Zwei']]) {
  await prisma.location.create({ data: { id, customerId: A, name, address: 'Prüfweg 25', city: 'Berlin', state: 'BE', adminId: MARKE } })
}
const gruppe = (id, locationId, name) => prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder: 1 } })
await gruppe(G1, H1, 'Chipgruppe Bären'); await gruppe(GX, H2, 'Chipgruppe Haus Zwei')
await prisma.employee.create({
  data: { id: F1, name: 'Chip Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
})
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Chip Leitung Haus Eins', 'admin', { locationId: H1 })
await konto(MAIL.leitung2, 'Chip Leitung Haus Zwei', 'admin', { locationId: H2 })
await konto(MAIL.f1, 'Chip Fachkraft', 'employee', { employeeId: F1, locationId: H1 })

const okun = await login('okun@okun.de')
const traeger = await login('gf@kita-regenbogen.de')
const leitung = await login(MAIL.leitung)
const leitung2 = await login(MAIL.leitung2)
const f1 = await login(MAIL.f1)
const schalte = aktiv => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv })
await schalte(true)
let r

console.log('=== 0. Ausgangslage ===')
const heute = (await hole(traeger, '/api/kita/uebersicht')).body.tag
check('Die Edition ist an, der Server nennt den Tag des Betriebs', /^\d{4}-\d{2}-\d{2}$/.test(heute ?? ''), String(heute))
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung', await tageslaufAbwarten(prisma, A, heute))
const T = n => tagPlus(heute, n)
const AB = T(-400)
const kind = async (vorname, locationId, unitId, mehr = {}) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId, vorname, nachname: NACHNAME, betreuungVon: AB, ...mehr } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
//   Anna, Bodo   Haus eins          Hugo   Haus zwei
//   Jana         Betreuung endete gestern          Kurt   Betreuung endet in dieser Prüfung
const anna = await kind('Anna', H1, G1), bodo = await kind('Bodo', H1, G1), hugo = await kind('Hugo', H2, GX)
const jana = await kind('Jana', H1, G1, { betreuungBis: T(-1) }), kurt = await kind('Kurt', H1, G1)
const ALLE = [anna, bodo, hugo, jana, kurt]

const akte = (wer, id) => hole(wer, `/api/kita/kinder/${id}`)
const gib = (wer, id, nummer, ersetzen) => sende(wer, `/api/kita/kinder/${id}/chip`, 'PUT', { nummer, ...(ersetzen ? { ersetzen: true } : {}) })
const nimm = (wer, id) => sende(wer, `/api/kita/kinder/${id}/chip`, 'DELETE', {})
const zeile = id => prisma.kindChip.findUnique({ where: { kindId: id } })
const zeilen = () => prisma.kindChip.count({ where: { kindId: { in: ALLE } } })
const vermerke = async id => (await prisma.auditLog.findMany({ where: { entityType: 'Kind', entityId: id }, orderBy: { createdAt: 'asc' } }))
  .filter(v => v.details && typeof v.details === 'object' && 'chip' in v.details)
/** Jeder Abschnitt beginnt ohne Chips — und baut sich über die Schnittstelle, was er braucht. */
const ohneChips = async () => {
  await prisma.kindChip.deleteMany({ where: { kindId: { in: ALLE } } })
  await prisma.auditLog.deleteMany({ where: { entityType: 'Kind', entityId: { in: ALLE } } })
}
const mitChip = async (id, nummer) => {
  const b = await gib(leitung, id, nummer)
  if (b.status !== 200) throw new Error(`Die Ausgangslage ließ sich nicht herstellen: ${zeig(b)}`)
}
const nennt = (r, ...worte) => worte.some(w => JSON.stringify(r.body).toUpperCase().includes(String(w).toUpperCase()))

check('(Ausgangslage) Fünf Kinder in zwei Häusern, keines hat einen Chip', ALLE.every(Boolean) && await zeilen() === 0)

// ══ 1. Ohne Chip ════════════════════════════════════════════════════════════
console.log('\n=== 1. Ohne Chip ===')
r = await akte(leitung, anna)
check('In Annas Akte steht: kein Chip', r.status === 200 && r.body.chip === null, `HTTP ${r.status} ${JSON.stringify(r.body.chip)}`)

// ══ 2. Zuweisen ═════════════════════════════════════════════════════════════
console.log('\n=== 2. Zuweisen ===')
{
  await ohneChips()
  r = await gib(leitung, anna, N1_ANDERS)
  check('Die Leitung weist Anna einen Chip zu (200) — die Antwort nennt die letzten vier Zeichen und seit wann',
    r.status === 200 && r.body.geaendert === true && r.body.chip?.endung === 'C3D4' && !Number.isNaN(Date.parse(r.body.chip?.ausgegebenAm)), zeig(r))
  const z = await zeile(anna)
  check('In der Antwort steht weder die Nummer noch das Siegel', !nennt(r, N1, z?.siegel ?? 'fehlt'), zeig(r))
  check('In der Tabelle steht EINE Zeile für Anna — mit genau diesen Spalten, eine neue fiele hier auf',
    await zeilen() === 1 && Object.keys(z ?? {}).sort().join() === 'ausgegebenAm,ausgegebenVon,customerId,endung,id,kindId,siegel', Object.keys(z ?? {}).sort().join())
  check('Abgelegt ist ein Siegel (64 Zeichen) und die Endung — die Nummer steht in keiner Spalte',
    /^[0-9a-f]{64}$/.test(z?.siegel ?? '') && z.endung === 'C3D4' && !JSON.stringify(z).toUpperCase().includes(N1), JSON.stringify(z))
  check('… und wer ihn zugewiesen hat: die Leitung', z?.ausgegebenVon === uLeitung.id && z.customerId === A, `${z?.ausgegebenVon}`)
  r = await akte(leitung, anna)
  check('Annas Akte zeigt den Chip: die Endung und das Datum — sonst nichts von ihm',
    r.status === 200 && Object.keys(r.body.chip ?? {}).sort().join() === 'ausgegebenAm,endung' && r.body.chip.endung === 'C3D4'
      && !nennt(r, N1, z?.siegel ?? 'fehlt'), JSON.stringify(r.body.chip))
  const v = await vermerke(anna)
  check('Im Protokoll der Änderungen steht „zugewiesen" — ohne die Nummer',
    v.length === 1 && v[0].details.chip === 'zugewiesen' && v[0].userId === uLeitung.id && !JSON.stringify(v).toUpperCase().includes(N1), JSON.stringify(v.map(x => x.details)))
}

// ══ 3. Derselbe Chip noch einmal ════════════════════════════════════════════
console.log('\n=== 3. Derselbe Chip noch einmal ===')
{
  await ohneChips(); await mitChip(anna, N1)
  const vorher = await zeile(anna)
  r = await gib(leitung, anna, N1_ANDERS)
  check('Dieselbe Nummer, anders geschrieben, für dasselbe Kind: 200, nichts geändert', r.status === 200 && r.body.geaendert === false && r.body.chip?.endung === 'C3D4', zeig(r))
  const nachher = await zeile(anna)
  check('… das Datum der Ausgabe ist geblieben, und im Protokoll steht kein zweiter Eintrag',
    nachher?.ausgegebenAm.getTime() === vorher?.ausgegebenAm.getTime() && nachher.id === vorher.id && (await vermerke(anna)).length === 1,
    `${vorher?.ausgegebenAm.toISOString()} → ${nachher?.ausgegebenAm.toISOString()} · ${(await vermerke(anna)).length} Vermerke`)
}

// ══ 4. Ein Chip gehört einem Kind ═══════════════════════════════════════════
console.log('\n=== 4. Ein Chip gehört EINEM Kind ===')
{
  await ohneChips(); await mitChip(anna, N1)
  r = await gib(leitung, bodo, N1_ANDERS)
  check('Derselbe Chip für Bodo: 409 „vergeben" — und Bodo hat keinen', r.status === 409 && r.body.grund === 'vergeben' && await zeile(bodo) === null, zeig(r))
  check('Die Absage sagt nicht, wem der Chip gehört', r.status === 409 && !nennt(r, 'Anna', NACHNAME, anna), zeig(r))
  r = await gib(leitung2, hugo, N1)
  check('Auch die Leitung des anderen Hauses bekommt ihn für ihr Kind nicht (409) — und erfährt keinen Namen',
    r.status === 409 && r.body.grund === 'vergeben' && !nennt(r, 'Anna', NACHNAME, anna) && await zeile(hugo) === null, zeig(r))

  await ohneChips()
  const beide = await Promise.all([gib(leitung, anna, N3), gib(leitung, bodo, N3)])
  check('Zwei Fenster zugleich, derselbe Chip für zwei Kinder: Eines bekommt ihn (200), das andere die Absage (409) — und es gibt ihn einmal',
    beide.map(b => b.status).sort().join() === '200,409' && beide.find(b => b.status === 409)?.body.grund === 'vergeben' && await zeilen() === 1,
    beide.map(zeig).join(' · '))
}

// ══ 5. Ersetzen ═════════════════════════════════════════════════════════════
console.log('\n=== 5. Ein neuer Chip ersetzt den alten ===')
{
  await ohneChips(); await mitChip(anna, N1)
  const alt = await zeile(anna)
  r = await gib(leitung, anna, N2)
  check('Ohne „ersetzen" wird ein vorhandener Chip nicht überschrieben: 409 „hat_schon" — die Absage nennt, worauf er endet, und er steht noch',
    r.status === 409 && r.body.grund === 'hat_schon' && r.body.chip?.endung === 'C3D4' && JSON.stringify(await zeile(anna)) === JSON.stringify(alt)
      && !nennt(r, N1, N2, alt?.siegel ?? 'fehlt'), zeig(r))
  r = await gib(leitung, anna, N2, true)
  const neu = await zeile(anna)
  check('Ein neuer Chip für Anna, ausdrücklich als Ersatz: 200, weiter EINE Zeile — mit der neuen Endung und einem anderen Siegel',
    r.status === 200 && r.body.geaendert === true && r.body.chip?.endung === '5218' && await zeilen() === 1 && neu?.endung === '5218' && neu.siegel !== alt?.siegel, zeig(r))
  const v = await vermerke(anna)
  check('Im Protokoll der Änderungen steht „ersetzt"', v.length === 2 && v[1].details.chip === 'ersetzt', JSON.stringify(v.map(x => x.details)))
  r = await gib(leitung, bodo, N1)
  check('Der alte Chip ist wieder frei: Bodo bekommt ihn (200)', r.status === 200 && r.body.geaendert === true && (await zeile(bodo))?.endung === 'C3D4', zeig(r))
}

// ══ 6. Was keine Nummer ist ═════════════════════════════════════════════════
console.log('\n=== 6. Was keine Nummer ist ===')
{
  await ohneChips(); await mitChip(anna, N1)
  const vorher = JSON.stringify(await zeile(anna))
  const FAELLE = [
    ['Gar keine Nummer', undefined], ['Eine leere', ''], ['Sieben Zeichen', '1234567'], ['Dreiunddreißig Zeichen', '123456789012345678901234567890123'],
    ['Ein Ausrufezeichen darin', '1234567!'], ['Eine Zahl statt eines Textes', 12345678],
  ]
  for (const [name, nummer] of FAELLE) {
    r = await gib(leitung, bodo, nummer)
    check(`${name}: 400 mit einem Satz dazu`, r.status === 400 && (r.body.error ?? '').length > 15, zeig(r))
  }
  check('Geschrieben wurde dabei nichts: Bodo hat keinen Chip, Annas steht wie vorher', await zeile(bodo) === null && JSON.stringify(await zeile(anna)) === vorher && await zeilen() === 1)
}

// ══ 7. Wer darf ═════════════════════════════════════════════════════════════
console.log('\n=== 7. Wer darf ===')
{
  await ohneChips(); await mitChip(anna, N1)
  const vorher = JSON.stringify(await zeile(anna))
  check('Ohne Anmeldung: 401 — zuweisen wie wegnehmen', (await gib('', anna, N2)).status === 401 && (await nimm('', anna)).status === 401)
  check('Eine Fachkraft: 403 — zuweisen wie wegnehmen', (await gib(f1, anna, N2)).status === 403 && (await nimm(f1, anna)).status === 403)
  check('Die Leitung des anderen Hauses: 404 für Annas Akte — zuweisen wie wegnehmen', (await gib(leitung2, anna, N2)).status === 404 && (await nimm(leitung2, anna)).status === 404)
  check('Nach alledem steht Annas Chip, wie er war', JSON.stringify(await zeile(anna)) === vorher && await zeilen() === 1)
  r = await gib(traeger, hugo, N2)
  check('GEGENPROBE: Der Träger darf es in jedem Haus (200)', r.status === 200 && (await zeile(hugo))?.endung === '5218', zeig(r))
}

// ══ 8. Wegnehmen ════════════════════════════════════════════════════════════
console.log('\n=== 8. Wegnehmen ===')
{
  await ohneChips(); await mitChip(anna, N1)
  r = await nimm(leitung, anna)
  check('Die Leitung nimmt Anna den Chip weg (200, entfernt) — die Zeile ist fort, die Akte sagt: kein Chip',
    r.status === 200 && r.body.entfernt === true && await zeile(anna) === null && (await akte(leitung, anna)).body.chip === null, zeig(r))
  let v = await vermerke(anna)
  check('Im Protokoll der Änderungen steht „entfernt"', v.length === 2 && v[1].details.chip === 'entfernt', JSON.stringify(v.map(x => x.details)))
  r = await nimm(leitung, anna)
  v = await vermerke(anna)
  check('Noch einmal wegnehmen: 200, nichts entfernt — und kein weiterer Eintrag im Protokoll', r.status === 200 && r.body.entfernt === false && v.length === 2, `${zeig(r)} · ${v.length} Vermerke`)
  r = await gib(leitung, bodo, N1)
  check('Der Chip ist wieder frei: Bodo bekommt ihn (200)', r.status === 200 && (await zeile(bodo))?.endung === 'C3D4', zeig(r))
}

// ══ 9. In der Auskunft ══════════════════════════════════════════════════════
console.log('\n=== 9. In der Auskunft ===')
{
  await ohneChips(); await mitChip(anna, N1)
  const auskunft = await hole(traeger, `/api/kita/kinder/${anna}/auskunft`)
  const block = auskunft.body.bloecke?.find(b => b.id === 'chip')
  const kennwort = t => /^[a-zäöü]/.test(t) || /[a-zäöü][A-ZÄÖÜ]/.test(t) || t.includes('_')
  check('In der Auskunft steht ein Abschnitt „Der Chip" — GENAU diese Felder, ein neues fiele hier auf',
    auskunft.status === 200 && block?.bezeichnung === 'Der Chip' && block.anzahl === 1
      && block.daten.every(d => Object.keys(d).sort().join() === 'ausgegebenAm,nummerEndetAuf'), JSON.stringify(block?.daten ?? null))
  const worte = block?.zeilen?.[0] ?? []
  check('In Worten: worauf die Nummer endet und seit wann — kein Feldname der Datenbank, und die Nummer selbst steht nirgends',
    worte.find(f => f.name === 'Die Nummer endet auf')?.wert === 'C3D4' && !!worte.find(f => f.name === 'Zugewiesen am')?.wert
      && worte.every(f => !kennwort(f.name)) && !nennt(auskunft, N1), JSON.stringify(worte))
  r = await hole(traeger, `/api/kita/kinder/${bodo}/auskunft`)
  check('GEGENPROBE: Bei Bodo, der keinen Chip hat, steht der Abschnitt unter „dazu ist nichts gespeichert"',
    r.status === 200 && !r.body.bloecke.some(b => b.id === 'chip') && r.body.ohneDaten.includes('Der Chip'), JSON.stringify(r.body.ohneDaten ?? null).slice(0, 200))
}

// ══ 10. Was geht, wenn es Zeit ist ══════════════════════════════════════════
console.log('\n=== 10. Was geht, wenn es Zeit ist ===')
{
  await ohneChips(); await mitChip(anna, N1); await mitChip(kurt, N2)
  r = await gib(leitung, jana, N3)
  check('Janas Betreuung endete gestern: Ein Chip wird nicht mehr zugewiesen (409, betreuung_beendet) — nichts ist geschrieben',
    r.status === 409 && r.body.grund === 'betreuung_beendet' && await zeile(jana) === null, zeig(r))
  await prisma.kind.update({ where: { id: kurt }, data: { betreuungBis: T(-1) } })
  r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
  check('Kurts Betreuung endet: Der tägliche Lauf nimmt seinen Chip weg — und meldet genau diesen einen',
    r.status === 200 && r.body.bericht?.chipsGeloescht === 1 && await zeile(kurt) === null, `HTTP ${r.status} ${JSON.stringify(r.body.bericht ?? {}).slice(0, 240)}`)
  check('GEGENPROBE: Der Chip von Anna, die betreut wird, bleibt — und Kurt selbst auch (seine Unterlagen haben eine längere Frist)',
    (await zeile(anna))?.endung === 'C3D4' && await prisma.kind.count({ where: { id: kurt } }) === 1)
  const irrtum = await kind('Ina', H1, G1)
  r = await gib(leitung, irrtum, N3)
  check('Ein irrtümlich angelegtes Kind hat einen Chip …', r.status === 200 && await prisma.kindChip.count({ where: { kindId: irrtum } }) === 1, zeig(r))
  r = await sende(traeger, `/api/kita/kinder/${irrtum}`, 'DELETE', {})
  check('… und nach dem Entfernen des Kindes ist auch er weg',
    r.status === 200 && await prisma.kind.count({ where: { id: irrtum } }) === 0 && await prisma.kindChip.count({ where: { kindId: irrtum } }) === 0, zeig(r))
}

// ══ 11. Edition aus ═════════════════════════════════════════════════════════
console.log('\n=== 11. Edition aus ===')
{
  await ohneChips(); await mitChip(anna, N1)
  const vorher = JSON.stringify(await zeile(anna))
  await schalte(false)
  check('Edition aus: zuweisen und wegnehmen antworten 403 — und Annas Chip steht wie vorher',
    (await gib(leitung, anna, N2)).status === 403 && (await nimm(leitung, anna)).status === 403 && JSON.stringify(await zeile(anna)) === vorher)
}

// ══ Endzustand ══════════════════════════════════════════════════════════════
console.log('\n=== Endzustand ===')
await endzustand()
check('Endzustand: Edition aus, kein Chip, kein Haus, kein Kind, kein Konto dieser Prüfung',
  !(await prisma.customer.findUnique({ where: { id: A } }))?.kitaEdition
    && await prisma.kindChip.count({ where: { customerId: A } }) === 0
    && await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0 && await prisma.kind.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
