/**
 * §353 Nachweis: die Kita-Edition, Stufe 7 (fünfter Teil) — wer an einem
 * Termin teilnimmt (die AG), an den Schnittstellen.
 *
 * WAS HIER BEWIESEN WIRD
 *   • WER DIE LISTE FÜHRT: die Leitung, für die Termine ihrer Häuser. Nicht
 *     die Fachkraft, nicht die Eltern, nicht die Leitung des Nachbarhauses,
 *     nicht der fremde Träger — und ein fremder Termin sieht aus wie keiner.
 *     Das Öffnen steht im Zugriffsprotokoll, genau einmal.
 *   • WAS GILT: die GANZE Liste auf einmal. Wer nicht mehr darin steht, ist
 *     heruntergenommen; wer schon daraufstand, behält seine Zeile. Ein
 *     fremdes Kind, eines aus dem Nachbarhaus, eines ohne Betreuung: nichts
 *     wird geschrieben — auch nicht der Rest der Liste.
 *   • ZWEI FENSTER ZUGLEICH ergeben eine der beiden Listen — keine Mischung
 *     und keinen Fehler.
 *   • DIE LISTE DER TERMINE nennt eine ZAHL, keinen Namen.
 *   • ELTERN SEHEN einen Termin mit Liste nur, wenn ihr eigenes Kind
 *     daraufsteht — dann aber auch, wenn seine Gruppe gar nicht gemeint ist.
 *     Von anderen Kindern und von der Zahl steht bei ihnen nichts.
 *   • DIE TAGESLISTE zeigt am Kind, woran es HEUTE teilnimmt — nicht, was
 *     ausfällt, nicht, was morgen ist, nicht den Termin für alle.
 *   • „AUSWAHL" STEHT AUSDRÜCKLICH DA: Eine leere Liste betrifft niemanden,
 *     nicht alle. Eine Maske, die das Feld nicht kennt, nimmt die Liste nicht
 *     mit; wer den Termin ausdrücklich wieder allen gibt, schon.
 *   • DIE ZEILE GEHT AUF JEDEM WEG: mit dem Termin (gelöscht oder nach der
 *     Frist), mit dem Ende der Betreuung, mit dem Kind — und steht bis dahin
 *     in der Auskunft, in Worten.
 *
 * WAS HIER NICHT BEWIESEN WIRD
 *   • Dass eine Fachkraft die Teilnahme in IHRER Liste sieht: Die Liste wird
 *     hier über den Weg der Leitung geholt (`?unitId=`). Beide Wege lesen
 *     dieselbe Funktion (`tageslisteLaden`); die Dienstbindung selbst beweist
 *     `af-kita-dienstplan.mjs`.
 *   • Das Entfernen ALLER Daten eines Trägers (`kitaDatenEntfernen`): Es
 *     träfe hier den Demo-Träger. Dass `KindTerminTeilnahme` dabei nicht
 *     vergessen wird, hält ein Wächter fest (`kita-teilnahme.test.ts`).
 *   • Dass OHNE die Sperre wirklich eine Zeile ohne Termin entstünde: Der
 *     Augenblick lässt sich von außen nicht treffen. Bewiesen ist, dass zwei
 *     gleichzeitige Listen keine Mischung ergeben.
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand: zwei eigene Häuser mit eigenen Gruppen, Kindern,
 *    Terminen und Zugängen. Endzustand: Edition aus, nichts davon da.
 * 2. Nichts zählen, was gedeckelt sein kann: Verglichen werden die MENGEN der
 *    Kennungen, nicht „mindestens eine".
 * 3. Jede Fähigkeit hat ihre Gegenprobe.
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const C = 'seed-kunde-kita'
const H1 = 'an-pruef-haus-eins', H2 = 'an-pruef-haus-zwei'
const HAEUSER = [H1, H2]
const G1 = 'an-pruef-gruppe-eins', G2 = 'an-pruef-gruppe-zwei', GX = 'an-pruef-gruppe-haus-zwei'
const GRUPPEN = [G1, G2, GX]
const F1 = 'an-pruef-kraft-eins'
const MARKE = 'an-pruefung'
const NACHNAME = 'Teilnahmekind'
const MAIL = {
  leitung: 'an-leitung@pruefung.test', leitung2: 'an-leitung2@pruefung.test', f1: 'an-f1@pruefung.test',
  e1: 'an-eltern1@pruefung.test', e2: 'an-eltern2@pruefung.test',
}

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const gleich = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { OR: [{ locationId: { in: HAEUSER } }, { customerId: C, nachname: NACHNAME }] }, select: { id: true },
  })).map(k => k.id)
  const termine = (await prisma.kitaTermin.findMany({ where: { locationId: { in: HAEUSER } }, select: { id: true } })).map(t => t.id)
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kindTerminTeilnahme.deleteMany({
    where: { OR: [{ kindId: { in: ids } }, { terminId: { in: termine } }, { eingetragenVon: { in: [...konten, MARKE] } }] },
  })
  await prisma.kitaTermin.deleteMany({ where: { id: { in: termine } } })
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: GRUPPEN } } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { unitId: { in: GRUPPEN } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: GRUPPEN } } })
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: F1 } })
  await prisma.location.deleteMany({ where: { id: { in: HAEUSER } } })
}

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

/*
 * Zeilen OHNE Kind oder OHNE Termin — nur beim START weggeräumt.
 *
 * Ein richtiges Programm hinterlässt keine. Eines, das beim Löschen eines
 * Termins oder eines Kindes die Liste vergisst, schon — und genau das fangen
 * die Abschnitte 6 und 7. Nur bliebe die Zeile danach liegen: Das eigene
 * Aufräumen sucht nach den eigenen Kindern und Terminen, und die gibt es dann
 * nicht mehr. Nach EINEM solchen roten Lauf wäre jeder weitere rot, und zwar
 * an der Ausgangslage statt an der Stelle, um die es ging (so geschehen beim
 * Heimweg, §351). NICHT am Ende: Dort soll der Endzustand eine solche Zeile
 * sehen.
 */
async function verwaisteWeg() {
  const kinder = new Set((await prisma.kind.findMany({ where: { customerId: A }, select: { id: true } })).map(k => k.id))
  const termine = new Set((await prisma.kitaTermin.findMany({ where: { customerId: A }, select: { id: true } })).map(t => t.id))
  const verwaist = (await prisma.kindTerminTeilnahme.findMany({ where: { customerId: A }, select: { id: true, kindId: true, terminId: true } }))
    .filter(z => !kinder.has(z.kindId) || !termine.has(z.terminId)).map(z => z.id)
  if (verwaist.length === 0) return
  await prisma.kindTerminTeilnahme.deleteMany({ where: { id: { in: verwaist } } })
  console.log(`(Vor dem Start weggeräumt: ${verwaist.length} Zeile(n) einer Teilnehmerliste ohne Kind oder ohne Termin — von einem früheren, roten Lauf.)`)
}

await wegraeumen()
await verwaisteWeg()
await prisma.customer.updateMany({ where: { id: { in: [A, C] } }, data: { kitaEdition: false } })

// ══ Einrichten ═════════════════════════════════════════════════════════════
const hash = await bcrypt.hash('Test1234!', 4)
for (const [id, name] of [[H1, 'Prüfhaus Teilnahme'], [H2, 'Prüfhaus Teilnahme Zwei']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 14', city: 'Berlin', state: 'BE', adminId: MARKE },
  })
}
const gruppe = (id, locationId, name, sortOrder) => prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder } })
await gruppe(G1, H1, 'Teilnahmegruppe Bären', 1); await gruppe(G2, H1, 'Teilnahmegruppe Igel', 2); await gruppe(GX, H2, 'Teilnahmegruppe Haus Zwei', 1)
await prisma.employee.create({
  data: { id: F1, name: 'Teilnahme Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
})
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Teilnahme Leitung Haus Eins', 'admin', { locationId: H1 })
await konto(MAIL.leitung2, 'Teilnahme Leitung Haus Zwei', 'admin', { locationId: H2 })
await konto(MAIL.f1, 'Teilnahme Fachkraft', 'employee', { employeeId: F1, locationId: H1 })

const okun = await login('okun@okun.de')
const traeger = await login('gf@kita-regenbogen.de')
const fremd = await login('leitung@kita-sonnenschein.de')
const leitung = await login(MAIL.leitung)
const leitung2 = await login(MAIL.leitung2)
const f1 = await login(MAIL.f1)
const schalte = (customerId, aktiv) => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId, aktiv })
for (const kunde of [A, C]) await schalte(kunde, true)

let r
console.log('=== 0. Ausgangslage ===')
const uebersicht0 = await hole(traeger, '/api/kita/uebersicht')
const heute = uebersicht0.body.tag
check('Die Edition ist an, der Server nennt den Tag des Betriebs', /^\d{4}-\d{2}-\d{2}$/.test(heute ?? ''), String(heute))
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung',
  await tageslaufAbwarten(prisma, A, heute))
check('(Ausgangslage) Auf keiner Liste dieses Trägers steht eine Zeile ohne Kind oder ohne Termin',
  await (async () => {
    const kinder = new Set((await prisma.kind.findMany({ where: { customerId: A }, select: { id: true } })).map(k => k.id))
    const termine = new Set((await prisma.kitaTermin.findMany({ where: { customerId: A }, select: { id: true } })).map(t => t.id))
    return (await prisma.kindTerminTeilnahme.findMany({ where: { customerId: A } })).every(z => kinder.has(z.kindId) && termine.has(z.terminId))
  })())

/*
 * ERST JETZT die Konten der Eltern. Der tägliche Lauf räumt Eltern-Konten
 * ohne Kind weg (`verwaisteElternkonten`) — und so sieht ein frisch
 * angelegtes Konto aus, bis sein Kontakt daran hängt (README, „Die Lehre aus
 * dem täglichen Lauf").
 */
const uE1 = await konto(MAIL.e1, 'Teilnahme Eltern Eins', 'sorgeberechtigt')
const uE2 = await konto(MAIL.e2, 'Teilnahme Eltern Zwei', 'sorgeberechtigt')

const T = n => tagPlus(heute, n)
const AB = T(-400)

// ── Kinder ─────────────────────────────────────────────────────────────────
//
//   Anna   Haus eins, Bären    Eltern eins
//   Bodo   Haus eins, Bären    Eltern zwei
//   Cleo   Haus eins, Igel     (andere Gruppe im selben Haus)
//   Dora   Haus eins, Bären    heute abgemeldet
//   Kurt   Haus eins, Bären    seine Betreuung endet im Lauf der Prüfung
//   Lena   Haus eins, Bären    wird restlos entfernt
//   Jana   Haus eins, Bären    Betreuung endete gestern
//   Hugo   Haus zwei           (anderes Haus)
//   Fremd  beim fremden Träger
const kind = async (vorname, locationId, unitId, mehr = {}) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId, vorname, nachname: NACHNAME, betreuungVon: AB, ...mehr } })
  if (unitId) await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
const anna = await kind('Anna', H1, G1), bodo = await kind('Bodo', H1, G1), cleo = await kind('Cleo', H1, G2)
const dora = await kind('Dora', H1, G1), kurt = await kind('Kurt', H1, G1), lena = await kind('Lena', H1, G1)
const jana = await kind('Jana', H1, G1, { betreuungBis: T(-1) })
const hugo = await kind('Hugo', H2, GX)
const fremdesHaus = await prisma.location.findFirst({ where: { customerId: C }, select: { id: true } })
const fremdesKind = (await prisma.kind.create({
  data: { customerId: C, locationId: fremdesHaus.id, vorname: 'Fremd', nachname: NACHNAME, betreuungVon: AB },
})).id
const HAUS_EINS = [anna, bodo, cleo, dora, kurt, lena]   // wer in Haus eins betreut wird

const elternteil = async (kindId, name, userId) => {
  const k = await sende(traeger, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis: 'Mutter', sorgeberechtigt: true })
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
  return k.status
}
const eingerichtet = [await elternteil(anna, 'Teilnahmemutter Eins', uE1.id), await elternteil(bodo, 'Teilnahmemutter Zwei', uE2.id)]
check('Anna und Bodo haben je einen bestätigten Elternteil mit Konto', eingerichtet.every(s => s === 201 || s === 200), eingerichtet.join(' '))
const e1 = await login(MAIL.e1), e2 = await login(MAIL.e2)

r = await sende(traeger, '/api/kita/abwesenheit', 'POST', { kindId: dora, von: heute, bis: heute, grund: 'krank' })
check('Dora ist für heute abgemeldet', r.status === 201 || r.status === 200, `HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 120)}`)

// ── Termine ────────────────────────────────────────────────────────────────
const AG = { locationId: H1, art: 'ag', titel: 'Schach-AG der Prüfung', ort: 'Turnhalle', datum: heute, von: '14:00', bis: '15:00', wiederholung: 'woechentlich', serieBis: T(60), fuerEltern: true, unitIds: [] }
const termin = async (wer, daten) => sende(wer, '/api/kita/termine', 'POST', daten)
const liste = (wer, id) => hole(wer, `/api/kita/termine/${id}/teilnahme`)
const setze = (wer, id, kindIds) => sende(wer, `/api/kita/termine/${id}/teilnahme`, 'PUT', { kindIds })
const auf = async id => (await prisma.kindTerminTeilnahme.findMany({ where: { terminId: id }, select: { kindId: true } })).map(z => z.kindId)
const zeile = async (wer, id) => (await hole(wer, '/api/kita/termine')).body.termine?.find(t => t.id === id)

// ══ 1. Wer die Liste führt ═════════════════════════════════════════════════
console.log('\n=== 1. Wer die Liste führt ===')
r = await termin(leitung, { ...AG, teilnahme: 'auswahl' })
const ag = r.body.id
check('Die Leitung legt eine AG an, die nur ausgewählte Kinder betrifft (201)', r.status === 201 && typeof ag === 'string', `HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 120)}`)
r = await termin(leitung, { locationId: H1, titel: 'Hausfest der Prüfung', datum: T(5) })
const fest = r.body.id
check('In der Liste der Termine steht die AG mit „auswahl" und NULL Kindern — das Fest ohne Liste (null, nicht 0)',
  (await zeile(leitung, ag))?.teilnahme === 'auswahl' && (await zeile(leitung, ag))?.teilnehmer === 0
    && (await zeile(leitung, fest))?.teilnahme === 'alle' && (await zeile(leitung, fest))?.teilnehmer === null,
  JSON.stringify([(await zeile(leitung, ag))?.teilnehmer, (await zeile(leitung, fest))?.teilnehmer]))
r = await termin(leitung, { ...AG, titel: 'Falsches Wort', teilnahme: 'jeder' })
check('GEGENPROBE: Ein Wort, das es nicht gibt, wird abgewiesen (400) — und nicht zu „alle" gemacht',
  r.status === 400 && await prisma.kitaTermin.count({ where: { locationId: H1, titel: 'Falsches Wort' } }) === 0, `HTTP ${r.status}`)

const zugriffe = () => prisma.kitaZugriff.count({ where: { userId: uLeitung.id, art: 'teilnahme' } })
const zugriffeVorher = await zugriffe()
r = await liste(leitung, ag)
check('Die Leitung öffnet die Liste: GENAU die Kinder ihres Hauses, die betreut werden — nicht Jana (gegangen), nicht Hugo (Haus zwei)',
  r.status === 200 && gleich(r.body.kinder.map(k => k.kindId), HAUS_EINS) && r.body.kinder.every(k => !k.dabei && !k.kannNicht) && r.body.dabei === 0,
  `HTTP ${r.status} ${JSON.stringify(r.body.kinder?.map(k => k.vorname))}`)
check('An jedem Kind steht seine Gruppe — Cleo bei den Igeln, die anderen bei den Bären',
  r.body.kinder?.find(k => k.kindId === cleo)?.gruppe === 'Teilnahmegruppe Igel'
    && r.body.kinder.filter(k => k.kindId !== cleo).every(k => k.gruppe === 'Teilnahmegruppe Bären'))
check('Das Öffnen steht im Zugriffsprotokoll — genau einmal, als „teilnahme"', await zugriffe() === zugriffeVorher + 1,
  `${zugriffeVorher} → ${await zugriffe()}`)

const abgewiesen = [
  ['die Fachkraft liest', await liste(f1, ag), 403],
  ['die Fachkraft setzt', await setze(f1, ag, [anna]), 403],
  ['Eltern lesen', await liste(e1, ag), 403],
  ['Eltern setzen', await setze(e1, ag, [anna]), 403],
  ['ohne Anmeldung', await liste('', ag), 401],
  ['die Leitung von Haus zwei liest', await liste(leitung2, ag), 404],
  ['die Leitung von Haus zwei setzt', await setze(leitung2, ag, [hugo]), 404],
  ['der fremde Träger liest', await liste(fremd, ag), 404],
  ['der fremde Träger setzt', await setze(fremd, ag, [fremdesKind]), 404],
  ['ein Termin, den es nicht gibt', await liste(leitung, 'gibt-es-nicht'), 404],
]
check('GEGENPROBE: Fachkraft und Eltern 403, ohne Anmeldung 401, Nachbarhaus, fremder Träger und Unbekanntes 404 — und nichts ist geschrieben',
  abgewiesen.every(([, a, soll]) => a.status === soll) && (await auf(ag)).length === 0,
  abgewiesen.map(([wer, a]) => `${wer}: ${a.status}`).join(' · '))
check('GEGENPROBE: Keiner dieser Versuche steht als Öffnen im Protokoll der Leitung — und keiner hat eine Liste herausgegeben',
  await zugriffe() === zugriffeVorher + 1 && abgewiesen.every(([, a]) => !JSON.stringify(a.body).includes(NACHNAME)))
r = await liste(leitung, fest)
const festSetzen = await setze(leitung, fest, [anna])
check('Ein Termin für alle führt keine Liste: lesen und setzen 409 (keine_liste) — kein Name, kein Eintrag im Protokoll',
  r.status === 409 && r.body.grund === 'keine_liste' && festSetzen.status === 409 && festSetzen.body.grund === 'keine_liste'
    && !JSON.stringify(r.body).includes(NACHNAME) && (await auf(fest)).length === 0 && await zugriffe() === zugriffeVorher + 1,
  `HTTP ${r.status}/${festSetzen.status}`)

// ══ 2. Die Liste setzen ════════════════════════════════════════════════════
console.log('\n=== 2. Die Liste setzen ===')
r = await setze(leitung, ag, [anna, bodo, cleo, dora])
check('Vier Kinder auf einmal: 200, vier dazu — und GENAU diese vier stehen darauf, eingetragen von der Leitung',
  r.status === 200 && r.body.dazu === 4 && r.body.weg === 0 && r.body.dabei === 4 && gleich(await auf(ag), [anna, bodo, cleo, dora])
    && (await prisma.kindTerminTeilnahme.findMany({ where: { terminId: ag } })).every(z => z.eingetragenVon === uLeitung.id && z.customerId === A),
  `HTTP ${r.status} ${JSON.stringify(r.body)}`)
const stand = async () => JSON.stringify((await prisma.kindTerminTeilnahme.findMany({ where: { terminId: ag }, orderBy: { kindId: 'asc' } }))
  .map(z => [z.id, z.kindId, z.eingetragenVon, z.createdAt.toISOString()]))
const vorher = await stand()
r = await setze(leitung, ag, [dora, cleo, bodo, anna])
check('Dieselbe Liste noch einmal (in anderer Reihenfolge): nichts dazu, nichts weg — jede Zeile ist dieselbe wie vorher',
  r.status === 200 && r.body.dazu === 0 && r.body.weg === 0 && await stand() === vorher, JSON.stringify(r.body))
/*
 * Nachgezogen mit der Gegenprobe N20: Ein Programm, das JEDES Speichern ins Protokoll schrieb, blieb hier grün —
 * geprüft war nur, dass im Protokoll keine Namen stehen, nicht, dass eine unveränderte Liste gar nicht darin steht.
 * Ein Protokoll, in dem jedes Öffnen-und-Speichern als Änderung steht, sagt nicht mehr, wann sich etwas geändert hat.
 */
const aenderungen = () => prisma.auditLog.count({ where: { userId: uLeitung.id, entityType: 'KindTerminTeilnahme', entityId: ag } })
check('… und sie steht nicht als Änderung im Protokoll: Dort steht EIN Eintrag, der vom ersten Speichern',
  await aenderungen() === 1, `${await aenderungen()} Einträge`)
r = await setze(traeger, ag, [anna, bodo, dora])
check('Der Träger nimmt Cleo herunter: eins weg — und Annas Zeile gehört weiter der Leitung, die sie eingetragen hat',
  r.status === 200 && r.body.weg === 1 && r.body.dazu === 0 && gleich(await auf(ag), [anna, bodo, dora])
    && (await prisma.kindTerminTeilnahme.findFirst({ where: { terminId: ag, kindId: anna } })).eingetragenVon === uLeitung.id,
  JSON.stringify(r.body))
r = await liste(leitung, ag)
check('Die Leitung sieht den Haken an GENAU diesen dreien', r.status === 200 && gleich(r.body.kinder.filter(k => k.dabei).map(k => k.kindId), [anna, bodo, dora]) && r.body.dabei === 3)

const fest3 = await stand()
const falsch = [
  ['Hugo aus Haus zwei', await setze(leitung, ag, [anna, bodo, dora, hugo]), 404],
  ['das Kind des fremden Trägers', await setze(leitung, ag, [anna, bodo, dora, fremdesKind]), 404],
  ['ein Kind, das es nicht gibt', await setze(leitung, ag, [anna, bodo, dora, 'gibt-es-nicht']), 404],
  ['Jana, deren Betreuung gestern endete', await setze(leitung, ag, [anna, bodo, dora, jana]), 400],
  ['gar keine Liste', await sende(leitung, `/api/kita/termine/${ag}/teilnahme`, 'PUT', {}), 400],
  ['ein Wort statt einer Liste', await sende(leitung, `/api/kita/termine/${ag}/teilnahme`, 'PUT', { kindIds: anna }), 400],
  ['eine Zahl in der Liste', await sende(leitung, `/api/kita/termine/${ag}/teilnahme`, 'PUT', { kindIds: [anna, 5] }), 400],
]
check('GEGENPROBE: Nachbarhaus, fremder Träger und Unbekanntes 404; ohne Betreuung und Unsinn 400 — und die Liste steht in jeder Zeile wie vorher',
  falsch.every(([, a, soll]) => a.status === soll) && await stand() === fest3,
  falsch.map(([was, a]) => `${was}: ${a.status}`).join(' · '))
check('Das fremde Kind und das aus dem Nachbarhaus sehen aus wie keines — dieselbe Antwort, kein Name',
  falsch[0][1].body.error === falsch[2][1].body.error && falsch[1][1].body.error === falsch[2][1].body.error
    && !JSON.stringify(falsch.slice(0, 3).map(f => f[1].body)).includes('Hugo'), JSON.stringify(falsch[0][1].body))
check('Bei Jana sagt die Antwort, an wem es liegt', /Jana/.test(falsch[3][1].body.error ?? ''), falsch[3][1].body.error)
r = await setze(leitung, ag, [anna, anna, bodo, dora, dora])
check('Dieselbe Kennung zweimal ist ein Kind, nicht zwei: nichts ändert sich', r.status === 200 && r.body.dazu === 0 && r.body.weg === 0 && await stand() === fest3)

const X = [anna, bodo], Y = [cleo, dora, kurt]
const zugleich = await Promise.all([setze(leitung, ag, X), setze(traeger, ag, Y)])
const danach = await auf(ag)
check('Zwei Fenster zugleich: beide 200 — und auf der Liste steht EINE der beiden, keine Mischung',
  zugleich.every(a => a.status === 200) && (gleich(danach, X) || gleich(danach, Y)),
  `${zugleich.map(a => a.status).join('/')} → ${danach.length} Kinder`)
await setze(leitung, ag, [anna, bodo, dora])

const protokoll = await prisma.auditLog.findMany({ where: { userId: uLeitung.id, entityType: 'KindTerminTeilnahme', entityId: ag } })
check('Im Protokoll der Änderungen stehen Zahlen, keine Namen und keine Kennungen der Kinder',
  protokoll.length >= 1 && protokoll.every(p => {
    const text = JSON.stringify(p.details)
    return /"dazu":\d+/.test(text) && ![anna, bodo, cleo, dora, 'Anna', 'Bodo', NACHNAME].some(w => text.includes(w))
  }), JSON.stringify(protokoll[0]?.details))

// ══ 3. Was die Liste der Termine zeigt ═════════════════════════════════════
console.log('\n=== 3. Was die Liste der Termine zeigt ===')
const beiLeitung = await hole(leitung, '/api/kita/termine')
const beiKraft = await hole(f1, '/api/kita/termine')
check('Leitung und Fachkraft lesen an der AG dieselbe Zahl: 3',
  beiLeitung.body.termine?.find(t => t.id === ag)?.teilnehmer === 3 && beiKraft.status === 200 && beiKraft.body.termine?.find(t => t.id === ag)?.teilnehmer === 3)
check('GEGENPROBE: In keiner der beiden Antworten steht ein Kind — kein Name, keine Kennung',
  [beiLeitung, beiKraft].every(a => ![NACHNAME, anna, bodo, dora].some(w => JSON.stringify(a.body).includes(w))))

// ══ 4. Was Eltern sehen ════════════════════════════════════════════════════
console.log('\n=== 4. Was Eltern sehen ===')
r = await termin(leitung, { locationId: H1, art: 'ag', titel: 'Igel-Werkstatt der Prüfung', datum: T(3), unitIds: [G2], teilnahme: 'auswahl' })
const agIgel = r.body.id
r = await termin(leitung, { locationId: H1, art: 'ag', titel: 'Chor der Prüfung', datum: T(4), teilnahme: 'auswahl' })
const agChor = r.body.id
r = await termin(leitung, { locationId: H1, titel: 'Teamrunde der Prüfung', datum: T(6), teilnahme: 'auswahl', fuerEltern: false })
const agTeam = r.body.id
const gesetzt = [await setze(leitung, agIgel, [anna]), await setze(leitung, agChor, [cleo]), await setze(leitung, agTeam, [anna])]
check('Drei weitere Termine mit Liste: die Igel-Werkstatt (für die Igel gedacht, Anna steht darauf), der Chor (nur Cleo), die Teamrunde (nur Team, Anna)',
  gesetzt.every(a => a.status === 200) && [agIgel, agChor, agTeam].every(id => typeof id === 'string'), gesetzt.map(a => a.status).join(' '))

const eltern = async wer => (await hole(wer, '/api/eltern/termine')).body.termine ?? []
const titel = t => Array.from(new Set(t.filter(x => x.quelle === 'termin').map(x => x.titel)))
const beiE1 = await eltern(e1), beiE2 = await eltern(e2)
check('Eltern eins (Anna) sehen GENAU: die Schach-AG, die Igel-Werkstatt und das Hausfest',
  gleich(titel(beiE1), ['Schach-AG der Prüfung', 'Igel-Werkstatt der Prüfung', 'Hausfest der Prüfung']), JSON.stringify(titel(beiE1)))
check('An der AG steht „auswahl" und Anna — am Hausfest „alle" und Anna',
  beiE1.filter(t => t.id === ag).every(t => t.teilnahme === 'auswahl' && gleich(t.kinder, ['Anna'])) && beiE1.some(t => t.id === ag)
    && beiE1.find(t => t.id === fest)?.teilnahme === 'alle' && gleich(beiE1.find(t => t.id === fest)?.kinder ?? [], ['Anna']))
check('Die Igel-Werkstatt ist für die Igel gedacht, Anna ist ein Bär — sie steht trotzdem da, weil Anna auf der Liste steht',
  beiE1.find(t => t.id === agIgel)?.teilnahme === 'auswahl' && gleich(beiE1.find(t => t.id === agIgel)?.kinder ?? [], ['Anna']))
check('GEGENPROBE: Eltern zwei (Bodo) sehen die Schach-AG und das Fest — NICHT die Igel-Werkstatt und NICHT den Chor fürs ganze Haus',
  gleich(titel(beiE2), ['Schach-AG der Prüfung', 'Hausfest der Prüfung']), JSON.stringify(titel(beiE2)))
check('GEGENPROBE: Die Teamrunde sieht niemand von den Eltern — auch Anna nicht, die darauf steht',
  ![...beiE1, ...beiE2].some(t => t.id === agTeam))
check('Bei den Eltern steht keine Zahl der Teilnehmer und kein anderes Kind',
  [...beiE1, ...beiE2].every(t => !('teilnehmer' in t)) && !['Bodo', 'Cleo', 'Dora'].some(n => JSON.stringify(beiE1).includes(n))
    && !['Anna', 'Cleo', 'Dora'].some(n => JSON.stringify(beiE2).includes(n)))
await setze(leitung, ag, [bodo, dora])
check('Von der Liste genommen: Eltern eins sehen die Schach-AG nicht mehr — Eltern zwei weiter',
  !(await eltern(e1)).some(t => t.id === ag) && (await eltern(e2)).some(t => t.id === ag))
await setze(leitung, ag, [anna, bodo, dora])

// ══ 5. Die Tagesliste der Gruppe ═══════════════════════════════════════════
console.log('\n=== 5. Die Tagesliste der Gruppe ===')
const tagesliste = async unitId => (await hole(leitung, `/api/kita/gruppe?unitId=${unitId}`)).body
const heuteVon = (l, id) => l.kinder?.find(k => k.id === id)?.termine
r = await termin(leitung, { locationId: H1, titel: 'Hausmusik der Prüfung', datum: heute, von: '10:00' })
const heuteAlle = r.body.id
let baeren = await tagesliste(G1)
check('Bei den Bären steht an Anna, Bodo und Dora die Schach-AG von heute — Titel, Uhrzeit, Ort; an Kurt und Lena nichts',
  [anna, bodo, dora].every(id => heuteVon(baeren, id)?.length === 1 && heuteVon(baeren, id)[0].id === ag && heuteVon(baeren, id)[0].titel === 'Schach-AG der Prüfung'
    && heuteVon(baeren, id)[0].von === '14:00' && heuteVon(baeren, id)[0].bis === '15:00' && heuteVon(baeren, id)[0].ort === 'Turnhalle' && heuteVon(baeren, id)[0].tag === heute)
    && [kurt, lena].every(id => gleich(heuteVon(baeren, id) ?? ['fehlt'], [])),
  JSON.stringify(heuteVon(baeren, anna)))
check('Dora ist abgemeldet — das steht an ihr; die Liste verschweigt nicht, dass sie zur AG gehört',
  baeren.kinder.find(k => k.id === dora)?.stand === 'abgemeldet' && heuteVon(baeren, dora)?.length === 1)
check('GEGENPROBE: Nur Termine mit Liste, nur von HEUTE: nicht die Hausmusik für alle, nicht die Igel-Werkstatt in drei Tagen, nicht die Teamrunde',
  typeof heuteAlle === 'string' && baeren.kinder.every(k => (k.termine ?? []).every(t => t.id === ag)))
await setze(leitung, ag, [anna, bodo, dora, cleo])
baeren = await tagesliste(G1)
const igel = await tagesliste(G2)
check('Cleo kommt dazu: Sie steht bei den Igeln mit der AG — und in der Liste der Bären steht von ihr nichts',
  heuteVon(igel, cleo)?.[0]?.id === ag && !JSON.stringify(baeren).includes(cleo) && !JSON.stringify(baeren).includes('Cleo'))
r = await sende(leitung, `/api/kita/termine/${ag}`, 'PATCH', { ausfall: heute, faelltAus: true })
check('Heute fällt die AG aus: An keinem Kind steht sie mehr',
  r.status === 200 && (await tagesliste(G1)).kinder.every(k => (k.termine ?? []).length === 0), `HTTP ${r.status}`)
r = await sende(leitung, `/api/kita/termine/${ag}`, 'PATCH', { ausfall: heute, faelltAus: false })
check('GEGENPROBE: Findet sie doch statt, steht sie wieder da', r.status === 200 && heuteVon(await tagesliste(G1), anna)?.length === 1)
await setze(leitung, ag, [anna, bodo, dora])

// ══ 6. Der Termin ändert sich ══════════════════════════════════════════════
console.log('\n=== 6. Der Termin ändert sich ===')
const { locationId: _haus, ...AG_MASKE } = AG
r = await sende(leitung, `/api/kita/termine/${ag}`, 'PATCH', { ...AG_MASKE, ort: 'Bibliothek' })
check('Eine Maske, die das Feld nicht kennt, ändert den Ort: Die AG bleibt eine mit Liste, die drei stehen weiter darauf',
  r.status === 200 && r.body.listeGeloescht === 0 && (await prisma.kitaTermin.findUnique({ where: { id: ag } })).teilnahme === 'auswahl'
    && (await prisma.kitaTermin.findUnique({ where: { id: ag } })).ort === 'Bibliothek' && gleich(await auf(ag), [anna, bodo, dora]),
  `HTTP ${r.status} ${JSON.stringify(r.body)}`)
const andereVorher = [await auf(agIgel), await auf(agChor), await auf(agTeam)]
r = await sende(leitung, `/api/kita/termine/${ag}`, 'PATCH', { ...AG_MASKE, teilnahme: 'alle' })
check('Ausdrücklich wieder für alle: Die Liste geht mit (drei Zeilen) — und nur DIESE Liste',
  r.status === 200 && r.body.listeGeloescht === 3 && (await auf(ag)).length === 0 && (await zeile(leitung, ag))?.teilnehmer === null
    && gleich(await auf(agIgel), andereVorher[0]) && gleich(await auf(agChor), andereVorher[1]) && gleich(await auf(agTeam), andereVorher[2]),
  `HTTP ${r.status} ${JSON.stringify(r.body)}`)
check('Jetzt lesen sie alle Eltern des Hauses — und die Liste lässt sich nicht mehr öffnen (409)',
  (await eltern(e1)).some(t => t.id === ag && t.teilnahme === 'alle') && (await eltern(e2)).some(t => t.id === ag)
    && (await liste(leitung, ag)).status === 409)
r = await sende(leitung, `/api/kita/termine/${ag}`, 'PATCH', { ...AG_MASKE, teilnahme: 'auswahl' })
check('GEGENPROBE: Wieder mit Liste, und die ist LEER: Der Termin betrifft niemanden — kein Elternteil sieht ihn, an keinem Kind steht er',
  r.status === 200 && (await zeile(leitung, ag))?.teilnehmer === 0 && !(await eltern(e1)).some(t => t.id === ag) && !(await eltern(e2)).some(t => t.id === ag)
    && (await tagesliste(G1)).kinder.every(k => (k.termine ?? []).length === 0))
await setze(leitung, ag, [anna, bodo, kurt, lena])

r = await sende(leitung, `/api/kita/termine/${agChor}`, 'DELETE', {})
check('Der Chor wird gelöscht: Seine Liste geht mit ihm (eine Zeile) — die anderen bleiben',
  r.status === 200 && r.body.teilnahmen === 1 && (await auf(agChor)).length === 0 && await prisma.kitaTermin.count({ where: { id: agChor } }) === 0
    && gleich(await auf(ag), [anna, bodo, kurt, lena]) && gleich(await auf(agIgel), [anna]),
  `HTTP ${r.status} ${JSON.stringify(r.body)}`)

// ══ 7. Die Auskunft, und was geht, wenn es Zeit ist ════════════════════════
console.log('\n=== 7. Die Auskunft, und was geht, wenn es Zeit ist ===')
const auskunft = await hole(traeger, `/api/kita/kinder/${anna}/auskunft`)
const block = auskunft.body.bloecke?.find(b => b.id === 'teilnahmen')
const wort = (titelDesTermins, name) => block?.zeilen?.find(z => z.some(f => f.name === 'Termin' && f.wert === titelDesTermins))?.find(f => f.name === name)?.wert
const kennwort = t => /^[a-zäöü]/.test(t) || /[a-zäöü][A-ZÄÖÜ]/.test(t) || t.includes('_')
const de = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`
check('In Annas Auskunft steht „Teilnahme an Terminen" mit ihren drei Listen — GENAU diese Felder, ein neues fiele hier auf',
  auskunft.status === 200 && block?.bezeichnung === 'Teilnahme an Terminen' && block.anzahl === 3
    && block.daten.every(d => Object.keys(d).sort().join() === 'eingetragenAm,ersterTag,letzterTag,termin,wiederholung'),
  JSON.stringify(block?.daten?.[0] ?? null))
check('In Worten: der Titel, die Tage als Datum, „jede Woche" und „einmalig" — kein Feldname der Datenbank, kein Konto',
  wort('Schach-AG der Prüfung', 'Wiederholung') === 'jede Woche' && wort('Schach-AG der Prüfung', 'Erster Tag') === de(heute)
    && wort('Igel-Werkstatt der Prüfung', 'Wiederholung') === 'einmalig' && wort('Igel-Werkstatt der Prüfung', 'Letzter Tag') === de(T(3))
    && block.zeilen.flat().every(f => !kennwort(f.name)) && !JSON.stringify(block).includes(uLeitung.id),
  JSON.stringify(block?.zeilen?.[0]))
r = await hole(traeger, `/api/kita/kinder/${cleo}/auskunft`)
check('GEGENPROBE: Bei Cleo (auf keiner Liste mehr) steht der Abschnitt unter „dazu ist nichts gespeichert"',
  r.status === 200 && !r.body.bloecke.some(b => b.id === 'teilnahmen') && r.body.ohneDaten.includes('Teilnahme an Terminen'))

const zeilenVon = kindId => prisma.kindTerminTeilnahme.count({ where: { kindId } })
await prisma.kind.update({ where: { id: kurt }, data: { betreuungBis: T(-1) } })
r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
check('Kurts Betreuung endet: Der tägliche Lauf nimmt ihn von der Liste — und meldet genau diese eine Zeile',
  r.status === 200 && r.body.bericht?.teilnahmenGeloescht === 1 && await zeilenVon(kurt) === 0,
  `HTTP ${r.status} ${JSON.stringify(r.body.bericht ?? {}).slice(0, 300)}`)
check('GEGENPROBE: Die anderen stehen weiter darauf — und Kurt selbst gibt es noch (seine Unterlagen haben eine längere Frist)',
  gleich(await auf(ag), [anna, bodo, lena]) && await prisma.kind.count({ where: { id: kurt } }) === 1)
r = await liste(leitung, ag)
check('In der Liste der Leitung steht Kurt nicht mehr zur Auswahl', r.status === 200 && gleich(r.body.kinder.map(k => k.kindId), [anna, bodo, cleo, dora, lena]))

r = await sende(traeger, `/api/kita/kinder/${lena}`, 'DELETE', {})
check('Lena wird restlos entfernt (irrtümlich angelegt): Ihre Zeile geht mit ihr',
  r.status === 200 && await prisma.kind.count({ where: { id: lena } }) === 0 && await zeilenVon(lena) === 0 && gleich(await auf(ag), [anna, bodo]),
  `HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 160)}`)

// Die Igel-Werkstatt liegt jetzt (in der Datenbank zurückgestellt) länger als die Frist zurück.
await prisma.kitaTermin.update({ where: { id: agIgel }, data: { datum: T(-400), letzterTag: T(-400) } })
r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
check('Ein Termin, dessen letzter Tag länger als die Frist her ist: Der Lauf löscht ihn MIT seiner Liste',
  r.status === 200 && r.body.bericht?.termineGeloescht === 1 && r.body.bericht?.teilnahmenGeloescht === 1
    && await prisma.kitaTermin.count({ where: { id: agIgel } }) === 0 && (await auf(agIgel)).length === 0,
  `HTTP ${r.status} ${JSON.stringify(r.body.bericht ?? {}).slice(0, 300)}`)
check('GEGENPROBE: Die laufende AG und ihre Liste bleiben', await prisma.kitaTermin.count({ where: { id: ag } }) === 1 && gleich(await auf(ag), [anna, bodo]))

// ══ 8. Edition aus ═════════════════════════════════════════════════════════
console.log('\n=== 8. Edition aus ===')
await schalte(A, false)
check('Edition aus: lesen und setzen 403 — und die Liste steht wie vorher',
  (await liste(leitung, ag)).status === 403 && (await setze(leitung, ag, [])).status === 403 && gleich(await auf(ag), [anna, bodo]))

// ══ Endzustand ═════════════════════════════════════════════════════════════
console.log('\n=== Endzustand ===')
await endzustand()
check('Endzustand: Edition aus, keine Zeile einer Liste, kein Termin, kein Haus, kein Kind, kein Konto dieser Prüfung',
  (await prisma.customer.findMany({ where: { id: { in: [A, C] } } })).every(k => !k.kitaEdition)
    && await prisma.kindTerminTeilnahme.count({ where: { kindId: { in: [anna, bodo, cleo, dora, kurt, lena, jana, hugo, fremdesKind] } } }) === 0
    && await prisma.kindTerminTeilnahme.count({ where: { terminId: { in: [ag, fest, agIgel, agChor, agTeam, heuteAlle] } } }) === 0
    && await prisma.kitaTermin.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0 && await prisma.kind.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kind.count({ where: { customerId: C, nachname: NACHNAME } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
