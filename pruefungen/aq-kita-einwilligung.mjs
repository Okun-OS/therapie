// §366 Kita-Edition, Stufe 8: Einwilligungen — der Serverteil. Die Einrichtung
// legt THEMEN an („Fotos im Gruppenraum"), Sorgeberechtigte antworten im
// Elternbereich für jedes ihrer Kinder einzeln.
//
// WAS HIER BEWIESEN WIRD
//
//   - Das Ja ist eine Unterschrift (Name und Kennwort), das Nein nicht: Nicht
//     einwilligen und widerrufen geht ohne beides und kostet nie einen
//     Versuch. Die Regeln stehen vor dem Kennwort.
//   - Wer einwilligt, sagt, welchen Text er gelesen hat (die Fassung): Hat die
//     Leitung ihn inzwischen geändert, gibt es kein Ja — auch nicht mit
//     richtigem Namen und Kennwort. Das Nein sieht die Fassung nicht an.
//   - Was gilt: je Mensch, der HEUTE sorgeberechtigt ist, die neueste Antwort —
//     und ein Nein genügt für Nein. Das Ja der einen hebt das Nein des anderen
//     nicht auf, auch nicht, wenn sie es wiederholt.
//   - Niemand in der Einrichtung trägt ein Ja ein: Es gibt keine Schnittstelle
//     dafür, und die der Eltern weist Leitung und Träger ab.
//   - Titel und Text eines Themas stehen fest, sobald jemand geantwortet hat.
//     Ein beendetes Thema nimmt keine Antwort mehr an und nennt für kein Kind
//     mehr „eingewilligt"; die Antworten bleiben.
//   - Häuser und Träger sind getrennt: Thema und Kind müssen im selben Haus
//     sein; fremd und unbekannt sehen gleich aus.
//   - Gelöscht wird eine Antwort NUR mit dem Kind (Stammdaten, restloses
//     Entfernen) und mit dem Träger — nie nach Alter, nie mit dem Ende der
//     Betreuung, nie weil das Thema beendet ist. Jede Frist mit Gegenprobe.
//
// WAS HIER NICHT BEWIESEN WERDEN KANN: dass zwei GLEICHZEITIGE Antworten in
// der Reihenfolge gelten, in der der Server sie verarbeitet (die Uhr wird
// unter der Sperre gelesen — das hält `kita-einwilligung.test.ts` am
// Quelltext fest; hier kommen die Anfragen nacheinander). Und die Antwort
// „Betreuung beendet" beim Antworten: Eltern eines solchen Kindes kommen gar
// nicht bis dorthin — sie haben das Kind nicht mehr in ihrem Zugang. Aus
// demselben Grund nicht: dass das Sorgerecht UNTER der Sperre noch einmal
// gelesen wird, und dass die Fassung dort noch einmal verglichen wird (die
// Schnittstelle prüft beides schon vorher). Und dass zwei Leitungen, die
// dasselbe Thema GLEICHZEITIG ändern, einander nichts zurückdrehen. Alle drei
// hält `kita-einwilligung.test.ts` am Quelltext fest.
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()
/** Ab hier gehört jeder Fehlversuch in der Tabelle dieser Prüfung — siehe `wegraeumen`. */
const START = new Date()

const A = 'demo-kunde-kita2'
const C = 'seed-kunde-kita'
const H1 = 'aq-pruef-haus-eins', H2 = 'aq-pruef-haus-zwei'
const HAEUSER = [H1, H2]
const G1 = 'aq-pruef-gruppe-eins', GX = 'aq-pruef-gruppe-haus-zwei'
const GRUPPEN = [G1, GX]
const F1 = 'aq-pruef-kraft-eins'
const MARKE = 'aq-pruefung'
const NACHNAME = 'Einwilligkind'
const MAIL = {
  leitung: 'aq-leitung@pruefung.test', leitung2: 'aq-leitung2@pruefung.test', f1: 'aq-f1@pruefung.test',
  e1: 'aq-eltern1@pruefung.test', e2: 'aq-eltern2@pruefung.test', e3: 'aq-eltern3@pruefung.test',
  e4: 'aq-eltern4@pruefung.test', e5: 'aq-eltern5@pruefung.test', e6: 'aq-eltern6@pruefung.test',
  e8: 'aq-eltern8@pruefung.test',
}
const KENNWORT = 'Test1234!'
const FALSCH = 'Falsch1234!!'
// Jeder Titel dieser Prüfung beginnt so — daran erkennt `wegraeumen` auch das Thema beim anderen Träger.
const T_FOTOS = 'Prüfthema Fotos im Gruppenraum', T_CREME = 'Prüfthema Sonnencreme', T_AUSFLUG = 'Prüfthema Ausflug'
const TEXT = 'Wir hängen Fotos der Kinder im Gruppenraum auf.\n\nNur im Haus, nie im Netz.'

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b)
// Für das, was aus einer JSON-Spalte kommt: Die Datenbank gibt die Schlüssel in IHRER Reihenfolge zurück.
const geordnet = o => JSON.stringify(o, (_, w) => (w && typeof w === 'object' && !Array.isArray(w)
  ? Object.fromEntries(Object.entries(w).sort(([a], [b]) => (a < b ? -1 : 1))) : w))
const gleichOhneReihenfolge = (a, b) => geordnet(a) === geordnet(b)
const zeig = antwort => `HTTP ${antwort.status} ${JSON.stringify(antwort.body).slice(0, 240)}`
const kurz = wert => JSON.stringify(wert).slice(0, 300)

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { OR: [{ locationId: { in: HAEUSER } }, { customerId: C, nachname: NACHNAME }] }, select: { id: true },
  })).map(k => k.id)
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  const themen = (await prisma.kitaEinwilligungsthema.findMany({
    where: { OR: [{ locationId: { in: HAEUSER } }, { customerId: C, titel: { startsWith: 'Prüfthema' } }] }, select: { id: true },
  })).map(t => t.id)
  // Erst die Antworten (an ihnen hängen Kind UND Thema), dann die Themen.
  await prisma.kindEinwilligung.deleteMany({ where: { OR: [{ kindId: { in: ids } }, { themaId: { in: themen } }] } })
  await prisma.kitaEinwilligungsthema.deleteMany({ where: { id: { in: themen } } })
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: GRUPPEN } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: GRUPPEN } } })
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  // Je Konto UND je Absenderadresse — die Lehre aus `ap-kita-erklaerung` (dort steht, was sonst geschieht).
  await prisma.anmeldeversuch.deleteMany({
    where: { OR: [{ kennung: { in: Object.values(MAIL) } }, { createdAt: { gte: START } }] },
  })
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
 * Antworten OHNE Kind — nur beim START weggeräumt (die Lehre aus
 * `am-kita-heimweg` und `ap-kita-erklaerung`): Ein Programm, das beim
 * Entfernen eines Kindes die Antworten vergisst, hinterlässt genau solche
 * Zeilen. Der Endzustand soll sie SEHEN; der nächste Lauf soll nicht an ihnen
 * scheitern.
 */
async function verwaisteWeg() {
  const da = new Set((await prisma.kind.findMany({ where: { customerId: { in: [A, C] } }, select: { id: true } })).map(k => k.id))
  const ohneKind = (await prisma.kindEinwilligung.findMany({ where: { customerId: { in: [A, C] } }, select: { id: true, kindId: true } }))
    .filter(z => !da.has(z.kindId)).map(z => z.id)
  if (ohneKind.length === 0) return
  await prisma.kindEinwilligung.deleteMany({ where: { id: { in: ohneKind } } })
  console.log(`(Vor dem Start weggeräumt: ${ohneKind.length} Antwort(en) ohne Kind — von einem früheren, roten Lauf.)`)
}

// ── Eigene Ausgangslage ─────────────────────────────────────────────────────
await wegraeumen()
await verwaisteWeg()
await prisma.customer.updateMany({ where: { id: { in: [A, C] } }, data: { kitaEdition: false } })
// Keine Fehlversuche von dieser Adresse — auch nicht die eines früheren, abgebrochenen Laufs.
await prisma.anmeldeversuch.deleteMany({})
const hash = await bcrypt.hash(KENNWORT, 4)
for (const [id, name] of [[H1, 'Prüfhaus Einwilligung'], [H2, 'Prüfhaus Einwilligung Zwei']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 17', city: 'Berlin', state: 'BE', adminId: MARKE },
  })
}
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Einwilliggruppe Bären', type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: GX, locationId: H2, name: 'Einwilliggruppe Haus Zwei', type: 'gruppe', sortOrder: 1 } })
await prisma.employee.create({
  data: { id: F1, name: 'Einwillig Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
})
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Einwillig Leitung Haus Eins', 'admin', { locationId: H1 })
await konto(MAIL.leitung2, 'Einwillig Leitung Haus Zwei', 'admin', { locationId: H2 })
await konto(MAIL.f1, 'Einwillig Fachkraft', 'employee', { employeeId: F1, locationId: H1 })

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
check('Die Edition ist an, der Server nennt den Tag des Betriebs', /^\d{4}-\d{2}-\d{2}$/.test(heute ?? ''), `${heute}`)
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung', await tageslaufAbwarten(prisma, A, heute))

// Erst NACH dem täglichen Lauf: Er räumt Eltern-Konten ohne Kind weg.
const eltern = {}
for (const n of [1, 2, 3, 4, 5, 6]) eltern[n] = await konto(MAIL[`e${n}`], `Einwillig Eltern ${n}`, 'sorgeberechtigt')
eltern[8] = await prisma.user.create({ data: { email: MAIL.e8, name: 'Einwillig Eltern Fremd', role: 'sorgeberechtigt', passwordHash: hash, customerId: C } })

const T = n => tagPlus(heute, n)
const AB = T(-400)
const kind = async (vorname, locationId, unitId, mehr = {}) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId, vorname, nachname: NACHNAME, betreuungVon: AB, ...mehr } })
  if (unitId) await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
/*
 * Wer hier wohnt:
 *
 *   Anna  G1  Mutter (Eltern 1) UND Vater (Eltern 2), beide sorgeberechtigt
 *   Dora  G1  Mutter (Eltern 1) — ihr zweites Kind; dazu ein Vater OHNE Zugang
 *   Bodo  G1  Mutter (Eltern 3) — antwortet nie
 *   Kurt  G1  Mutter (Eltern 3) — an ihm laufen die Fristen
 *   Ina   G1  Mutter (Eltern 3) — irrtümlich angelegt, wird restlos entfernt
 *   Cleo  G1  Tante (Eltern 4), darf nur ABHOLEN          → kein Zugang
 *   Jana  G1  Mutter (Eltern 5), Betreuung gestern beendet → kein Zugang, steht in keiner Liste
 *   Lea   G1  niemand eingetragen; ihr letzter Tag ist HEUTE → steht noch in der Liste
 *   Hugo  Haus zwei, Mutter (Eltern 6)
 *   Fremd beim anderen Träger, Eltern 8
 */
const anna = await kind('Anna', H1, G1), dora = await kind('Dora', H1, G1), bodo = await kind('Bodo', H1, G1)
const kurt = await kind('Kurt', H1, G1), ina = await kind('Ina', H1, G1), cleo = await kind('Cleo', H1, G1)
const jana = await kind('Jana', H1, G1), lea = await kind('Lea', H1, G1, { betreuungBis: T(0) }), hugo = await kind('Hugo', H2, GX)
// Das Haus des anderen Trägers, in dem dessen Leitung Themen anlegen darf — von ihr selbst erfragt.
const fremdesHaus = (await hole(fremd, '/api/kita/einwilligungen')).body.standorte?.[0]?.id
const fremdesKind = (await prisma.kind.create({
  data: { customerId: C, locationId: fremdesHaus, vorname: 'Fremd', nachname: NACHNAME, betreuungVon: AB },
})).id

// Ein Kontakt entsteht über die Schnittstelle (der Name liegt verschlüsselt); das Konto dahinter stellt die
// Prüfung danach in der Datenbank her — so, wie es nach einer angenommenen Einladung dastünde.
const kontakt = async (wer, kindId, name, userId, mehr = {}) => {
  const k = await sende(wer, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis: 'Mutter', sorgeberechtigt: true })
  if (k.status !== 201 && k.status !== 200) throw new Error(`Kontakt für ${name}: ${zeig(k)}`)
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId, ...mehr } })
  return k.body.kontakt.id
}
const MUTTER = 'Einwillig Mutter Anna', VATER = 'Einwillig Vater Anna', MUTTER3 = 'Einwillig Mutter Bodo'
const VATER_OHNE = 'Einwillig Vater Dora'
await kontakt(traeger, anna, MUTTER, eltern[1].id)
const kVater = await kontakt(traeger, anna, VATER, eltern[2].id)
await kontakt(traeger, dora, MUTTER, eltern[1].id)
await kontakt(traeger, dora, VATER_OHNE, null)
for (const k of [bodo, kurt, ina]) await kontakt(traeger, k, MUTTER3, eltern[3].id)
await kontakt(traeger, cleo, 'Einwillig Tante Cleo', eltern[4].id, { sorgeberechtigt: false })
await kontakt(traeger, jana, 'Einwillig Mutter Jana', eltern[5].id)
await prisma.kind.update({ where: { id: jana }, data: { betreuungBis: T(-1) } })
await kontakt(traeger, hugo, 'Einwillig Mutter Hugo', eltern[6].id)
await kontakt(fremd, fremdesKind, 'Einwillig Mutter Fremd', eltern[8].id)

const e1 = await login(MAIL.e1), e2 = await login(MAIL.e2), e3 = await login(MAIL.e3)
const e4 = await login(MAIL.e4), e5 = await login(MAIL.e5), e6 = await login(MAIL.e6), e8 = await login(MAIL.e8)

const ALLE = [anna, dora, bodo, kurt, ina, cleo, jana, lea, hugo, fremdesKind]
const KONTEN = Object.values(eltern).map(u => u.id)
const zeilenVon = (kindId, themaId) => prisma.kindEinwilligung.findMany({
  where: { kindId, ...(themaId ? { themaId } : {}) }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
})
const anzahl = (kindId, themaId) => prisma.kindEinwilligung.count({ where: { kindId, ...(themaId ? { themaId } : {}) } })
const folge = async (kindId, themaId) => (await zeilenVon(kindId, themaId))
  .map(z => `${KONTEN.indexOf(z.userId) + 1}${z.antwort === 'ja' ? '+' : '-'}`).join(' ')
const themaNeu = (wer, locationId, titel, mehr = {}) =>
  sende(wer, '/api/kita/einwilligungen', 'POST', { locationId, titel, text: TEXT, ...mehr })
const aendere = (wer, id, daten) => sende(wer, `/api/kita/einwilligungen/${id}`, 'PATCH', daten)
const zumThema = (wer, id) => hole(wer, `/api/kita/einwilligungen/${id}`)
const thema = id => prisma.kitaEinwilligungsthema.findUnique({ where: { id } })
/** Was Eltern zu EINEM Kind und EINEM Thema sehen — oder null, wenn es dort nicht steht. */
const sicht = async (wer, kindId, themaId) =>
  (await hole(wer, '/api/eltern/einwilligungen')).body.kinder?.find(k => k.kindId === kindId)?.themen.find(t => t.themaId === themaId) ?? null
/** Die Fassung, die Eltern zu einem Thema gelesen haben — aus ihrem GET, wie die Seite sie mitschickt. */
const fassungVon = async (wer, kindId, themaId) => (await sicht(wer, kindId, themaId))?.fassung
/** Einwilligen wie die Seite: erst lesen, dann mit der gelesenen Fassung antworten. `mehr` überschreibt — etwa mit einer überholten Fassung. */
const ja = async (wer, kindId, themaId, name, passwort = KENNWORT, mehr = {}) =>
  sende(wer, '/api/eltern/einwilligungen', 'POST', { kindId, themaId, antwort: 'ja', name, passwort, fassung: await fassungVon(wer, kindId, themaId), ...mehr })
const nein = (wer, kindId, themaId, mehr = {}) =>
  sende(wer, '/api/eltern/einwilligungen', 'POST', { kindId, themaId, antwort: 'nein', ...mehr })
const versuche = email => prisma.anmeldeversuch.count({ where: { kennung: email } })
const protokoll = (userId, entityType) => prisma.auditLog.findMany({ where: { userId, entityType }, orderBy: { createdAt: 'asc' } })
const zugriffe = () => prisma.kitaZugriff.count({ where: { userId: uLeitung.id, art: 'einwilligung' } })
const themenZahl = () => prisma.kitaEinwilligungsthema.count({ where: { locationId: { in: HAEUSER } } })

check('(Ausgangslage) Kein Thema in den Häusern dieser Prüfung, keine Antwort für ihre Kinder — und sieben Konten sind angemeldet',
  await themenZahl() === 0 && await prisma.kindEinwilligung.count({ where: { kindId: { in: ALLE } } }) === 0
    && typeof fremdesHaus === 'string' && [e1, e2, e3, e4, e5, e6, e8].every(Boolean))

// ══ 1. Die Einrichtung legt Themen an ══════════════════════════════════════
console.log('\n=== 1. Die Einrichtung legt Themen an ===')
r = await themaNeu(null, H1, T_FOTOS)
check('Ohne Anmeldung: 401', r.status === 401, zeig(r))
const abgewiesen = [await themaNeu(f1, H1, T_FOTOS), await themaNeu(e1, H1, T_FOTOS), await hole(f1, '/api/kita/einwilligungen'), await hole(e1, '/api/kita/einwilligungen')]
check('Fachkraft und Eltern legen kein Thema an und sehen die Liste nicht: viermal 403 — und nichts ist entstanden',
  abgewiesen.every(a => a.status === 403) && await themenZahl() === 0, abgewiesen.map(a => a.status).join())
r = await sende(leitung, '/api/kita/einwilligungen', 'POST', {
  locationId: H1, titel: '  Prüfthema   Fotos im\nGruppenraum ', text: ' Wir hängen Fotos der Kinder im Gruppenraum  auf. \r\n\r\n\r\n\r\nNur im Haus, nie im Netz.  ',
})
const t1 = r.body.id
let zeile = t1 ? await thema(t1) : null
check('Die Leitung legt für ihr Haus ein Thema an (201) — der Titel wird eine Zeile, der Text behält seine Absätze, aber keinen Rand',
  r.status === 201 && zeile?.titel === T_FOTOS && zeile.text === TEXT && zeile.locationId === H1 && zeile.customerId === A,
  `${zeig(r)} ${kurz([zeile?.titel, zeile?.text])}`)
check('Angelegt von der Leitung, offen, und die Gruppe sieht den Stand nicht, solange es niemand einstellt',
  zeile?.angelegtVon === uLeitung.id && zeile.beendetAm === null && zeile.beendetVon === null && zeile.fuerGruppe === false, kurz(zeile))
const fremdeHaeuser = [await themaNeu(leitung, H2, T_CREME), await themaNeu(fremd, H1, T_CREME), await sende(leitung, '/api/kita/einwilligungen', 'POST', { titel: T_CREME, text: TEXT })]
check('Für das andere Haus, vom anderen Träger aus und ohne Haus: dreimal 404 — fremd und unbekannt sehen gleich aus',
  fremdeHaeuser.every(a => a.status === 404) && await themenZahl() === 1, fremdeHaeuser.map(a => a.status).join())
const kaputt = [
  await sende(leitung, '/api/kita/einwilligungen', 'POST', { locationId: H1, titel: '   ', text: TEXT }),
  // „Prüfthema " sind zehn Zeichen: 10 + 71 = 81. Hier standen zuerst 72 — das sind 82, und eine Grenze, die um eins zu weit ist, fiel nicht auf (Gegenprobe Q06).
  await sende(leitung, '/api/kita/einwilligungen', 'POST', { locationId: H1, titel: `Prüfthema ${'x'.repeat(71)}`, text: TEXT }),
  await sende(leitung, '/api/kita/einwilligungen', 'POST', { locationId: H1, titel: T_CREME, text: ' \n ' }),
  await sende(leitung, '/api/kita/einwilligungen', 'POST', { locationId: H1, titel: T_CREME, text: 'x'.repeat(2001) }),
  await themaNeu(leitung, H1, T_CREME, { fuerGruppe: 'ja' }),
]
check('Ohne Titel, Titel mit 81 Zeichen, ohne Text, Text mit 2001 Zeichen, „für die Gruppe" als Wort: fünfmal 400 (eingabe) — nichts ist entstanden',
  kaputt.every(a => a.status === 400 && a.body.grund === 'eingabe') && await themenZahl() === 1, kaputt.map(a => `${a.status} ${a.body.grund}`).join(' | '))
r = await themaNeu(leitung, H1, `Prüfthema ${'x'.repeat(70)}`)
const tLang = r.body.id
check('GEGENPROBE: Ein Titel mit GENAU 80 Zeichen geht (201)', r.status === 201 && (await thema(tLang))?.titel.length === 80, zeig(r))
r = await themaNeu(leitung, H1, 'prüfthema FOTOS im gruppenraum')
check('Denselben Titel gibt es in einem Haus nur einmal — Groß und Klein zählen nicht: 409, gibt_es_schon',
  r.status === 409 && r.body.grund === 'gibt_es_schon' && await themenZahl() === 2, zeig(r))
r = await themaNeu(leitung2, H2, T_FOTOS)
const tx = r.body.id
check('GEGENPROBE: Im ANDEREN Haus geht derselbe Titel (201) — Themen gehören dem Haus', r.status === 201 && (await thema(tx))?.locationId === H2, zeig(r))
r = await themaNeu(leitung, H1, T_AUSFLUG, { text: `Wie mit Familie ${NACHNAME} besprochen, fahren wir in den Wald.` })
check('Steht im Text der Nachname eines Kindes des Hauses, fragt die Schnittstelle nach: 409, name_im_text — mit dem Namen',
  r.status === 409 && r.body.grund === 'name_im_text' && r.body.name === NACHNAME && await themenZahl() === 3, zeig(r))
r = await themaNeu(leitung, H1, T_AUSFLUG, { text: `Wie mit Familie ${NACHNAME} besprochen, fahren wir in den Wald.`, trotzdem: true })
const t3 = r.body.id
check('… und mit „trotzdem" wird gespeichert (201)', r.status === 201 && (await thema(t3))?.text.includes(NACHNAME), zeig(r))
r = await themaNeu(leitung, H1, T_CREME, { fuerGruppe: true })
const t2 = r.body.id
check('Ein Thema, dessen Stand die Gruppe sehen soll, wird so angelegt (201)', r.status === 201 && (await thema(t2))?.fuerGruppe === true, zeig(r))

// Die Obergrenze: dreißig offene Themen je Haus. Im Haus zwei steht eines — 29 legt die Prüfung in die Datenbank.
const fuellen = Array.from({ length: 29 }, (_, i) => ({ customerId: A, locationId: H2, titel: `Prüfthema Füller ${i + 1}`, text: 'x', angelegtVon: MARKE }))
await prisma.kitaEinwilligungsthema.createMany({ data: fuellen })
r = await themaNeu(leitung2, H2, 'Prüfthema Einunddreißig')
check('Sind in einem Haus dreißig Themen offen, geht kein weiteres: 409, zu_viele',
  r.status === 409 && r.body.grund === 'zu_viele' && await prisma.kitaEinwilligungsthema.count({ where: { locationId: H2 } }) === 30, zeig(r))
r = await themaNeu(leitung, H1, 'Prüfthema Einunddreißig')
const tHaus1 = r.body.id
check('GEGENPROBE: Im anderen Haus geht es weiter (201) — gezählt wird je Haus', r.status === 201, zeig(r))
await prisma.kitaEinwilligungsthema.updateMany({ where: { locationId: H2, titel: 'Prüfthema Füller 1' }, data: { beendetAm: new Date(), beendetVon: MARKE } })
r = await themaNeu(leitung2, H2, 'Prüfthema Einunddreißig')
check('GEGENPROBE: Ist eines der dreißig BEENDET, geht wieder eines (201) — gezählt werden die offenen', r.status === 201, zeig(r))
await prisma.kitaEinwilligungsthema.deleteMany({ where: { locationId: H2, id: { not: tx } } })
await prisma.kitaEinwilligungsthema.deleteMany({ where: { id: { in: [tLang, tHaus1] } } })
const spur = await protokoll(uLeitung.id, 'KitaEinwilligungsthema')
check('Im Protokoll der Leitung steht jedes angelegte Thema — mit Haus und Titel (eine Einstellung der Einrichtung), sonst nichts',
  spur.length === 5 && spur.every(s => s.action === 'create') && spur[0].entityId === t1
    && gleichOhneReihenfolge(spur[0].details, { locationId: H1, titel: T_FOTOS, fuerGruppe: false }), kurz(spur.map(s => [s.action, s.details])))

// ══ 2. Die Liste der Themen ════════════════════════════════════════════════
console.log('\n=== 2. Die Liste der Themen ===')
const vorListe = await zugriffe()
r = await hole(leitung, '/api/kita/einwilligungen')
check('Die Leitung sieht die Themen IHRES Hauses, das älteste zuerst — das des anderen Hauses nicht',
  r.status === 200 && gleich(r.body.themen.map(t => t.id), [t1, t3, t2]) && gleich(r.body.standorte.map(s => s.id), [H1]) && r.body.heute === heute,
  kurz(r.body.themen?.map(t => t.titel)))
check('Je offenem Thema Zahlen: niemand hat geantwortet — sieben Kinder offen (Jana, deren Betreuung gestern endete, zählt nicht; Lea, deren letzter Tag heute ist, schon)',
  r.body.themen.every(t => gleich(t.zahlen, { ja: 0, nein: 0, offen: 7 }) && t.antworten === 0 && t.beendetAm === null), kurz(r.body.themen?.map(t => t.zahlen)))
check('Die Liste nennt Zahlen, kein Kind beim Namen — sie steht deshalb NICHT im Zugriffsprotokoll',
  await zugriffe() === vorListe && !['Anna', 'Bodo', 'Dora', 'Kurt'].some(n => JSON.stringify(r.body).includes(n)))
r = await hole(traeger, '/api/kita/einwilligungen')
check('Der Träger sieht die Themen beider Häuser',
  r.status === 200 && [t1, t2, t3, tx].every(id => r.body.themen.some(t => t.id === id)) && [H1, H2].every(h => r.body.standorte.some(s => s.id === h)))
r = await hole(traeger, `/api/kita/einwilligungen?locationId=${H2}`)
check('… und auf ein Haus eingegrenzt nur dessen Themen', r.status === 200 && gleich(r.body.themen.map(t => t.id), [tx]), kurz(r.body.themen?.map(t => t.titel)))
r = await hole(leitung, `/api/kita/einwilligungen?locationId=${H2}`)
check('Die Leitung von Haus eins fragt nach Haus zwei: 404', r.status === 404, zeig(r))
r = await zumThema(leitung, t1)
check('Das Thema mit den Kindern öffnen (200) steht im Zugriffsprotokoll — genau ein Eintrag, Art „einwilligung"',
  r.status === 200 && await zugriffe() === vorListe + 1, `${r.status} ${await zugriffe() - vorListe}`)

// ══ 3. Eltern sehen die Themen ihres Hauses ════════════════════════════════
console.log('\n=== 3. Eltern sehen die Themen ihres Hauses ===')
r = await hole(e1, '/api/eltern/einwilligungen')
check('Die Mutter sieht ihre beiden Kinder (nach Vornamen), je Kind die drei offenen Themen von Haus eins — das von Haus zwei nicht',
  r.status === 200 && gleich(r.body.kinder.map(k => k.vorname), ['Anna', 'Dora'])
    && r.body.kinder.every(k => gleich(k.themen.map(t => t.themaId), [t1, t3, t2])), kurz(r.body.kinder?.map(k => [k.vorname, k.themen.length])))
check('Je Thema: Titel und Text, der Stand „offen", keine eigene Antwort, keine der anderen — und der Name, mit dem zu unterschreiben ist',
  r.body.kinder.every(k => k.meinName === MUTTER && k.themen.every(t => t.stand === 'offen' && t.meine === null && gleich(t.andere, [])))
    && r.body.kinder[0].themen[0].titel === T_FOTOS && r.body.kinder[0].themen[0].text === TEXT, kurz(r.body.kinder?.[0]?.themen?.[0]))
r = await hole(e6, '/api/eltern/einwilligungen')
check('GEGENPROBE: Hugos Mutter (Haus zwei) sieht NUR das Thema von Haus zwei', r.status === 200 && gleich(r.body.kinder.map(k => k.themen.map(t => t.themaId)), [[tx]]), kurz(r.body.kinder))
const ohneZugang = [await hole(null, '/api/eltern/einwilligungen'), await hole(leitung, '/api/eltern/einwilligungen'), await hole(e4, '/api/eltern/einwilligungen'), await hole(e5, '/api/eltern/einwilligungen')]
check('Ohne Anmeldung 401; Leitung, Tante (darf nur abholen) und Mutter eines Kindes, dessen Betreuung beendet ist: 403, KEIN_KIND',
  ohneZugang[0].status === 401 && ohneZugang.slice(1).every(a => a.status === 403 && a.body.code === 'KEIN_KIND'), ohneZugang.map(a => `${a.status} ${a.body.code ?? ''}`).join(' | '))

// ══ 4. Das Ja ist eine Unterschrift — die Regeln stehen vor dem Kennwort ═══
console.log('\n=== 4. Das Ja ist eine Unterschrift ===')
const KERN_LEITUNG = [await ja(leitung, anna, t1, MUTTER), await ja(traeger, anna, t1, MUTTER), await nein(leitung, anna, t1)]
check('KERN: Leitung und Träger können NICHT für ein Kind antworten — weder Ja noch Nein: dreimal 403, KEIN_KIND; es gibt keine Antwort',
  KERN_LEITUNG.every(a => a.status === 403 && a.body.code === 'KEIN_KIND') && await anzahl(anna) === 0, KERN_LEITUNG.map(a => `${a.status} ${a.body.code ?? ''}`).join(' | '))
const vorKennwort = [
  await sende(e1, '/api/eltern/einwilligungen', 'POST', { kindId: anna, themaId: t1, antwort: 'ja', passwort: FALSCH, fassung: await fassungVon(e1, anna, t1) }),
  await ja(e1, anna, t1, 'Erika Mustermann', FALSCH),
  await ja(e1, anna, 'gibt-es-nicht', MUTTER, FALSCH),
  await ja(e1, anna, tx, MUTTER, FALSCH),
  await ja(e1, bodo, t1, MUTTER, FALSCH),
  await sende(e1, '/api/eltern/einwilligungen', 'POST', { kindId: anna, themaId: t1, antwort: 'vielleicht', name: MUTTER, passwort: FALSCH }),
]
check('KERN: Die Regeln stehen VOR dem Kennwort — ohne Namen (400, NAME_FEHLT), fremder Name (400, NAME_STIMMT_NICHT), unbekanntes Thema und Thema des anderen Hauses (404), fremdes Kind (404), keine Antwort (400): alles mit FALSCHEM Kennwort, und KEIN Versuch ist gezählt',
  vorKennwort[0].status === 400 && vorKennwort[0].body.code === 'NAME_FEHLT' && vorKennwort[1].status === 400 && vorKennwort[1].body.code === 'NAME_STIMMT_NICHT'
    && vorKennwort[2].status === 404 && vorKennwort[2].body.grund === 'nicht_gefunden' && vorKennwort[3].status === 404 && vorKennwort[3].body.grund === 'nicht_gefunden'
    && vorKennwort[4].status === 404 && vorKennwort[5].status === 400 && await versuche(MAIL.e1) === 0,
  `${vorKennwort.map(a => `${a.status} ${a.body.code ?? a.body.grund ?? ''}`).join(' | ')} · Versuche ${await versuche(MAIL.e1)}`)
const ohneFassung = [
  await sende(e1, '/api/eltern/einwilligungen', 'POST', { kindId: anna, themaId: t1, antwort: 'ja', name: MUTTER, passwort: FALSCH }),
  await ja(e1, anna, t1, MUTTER, FALSCH, { fassung: 'gelesen' }),
  await ja(e1, anna, t1, MUTTER, FALSCH, { fassung: '0123456789abcdef' }),
]
check('KERN: Wer einwilligt, sagt, welchen Text er gelesen hat — ohne Fassung und mit etwas, das keine ist: 400, FASSUNG_FEHLT; mit einer, die nicht dasteht: 409, text_geaendert. Alles mit FALSCHEM Kennwort, und KEIN Versuch ist gezählt',
  ohneFassung.slice(0, 2).every(a => a.status === 400 && a.body.code === 'FASSUNG_FEHLT') && ohneFassung[2].status === 409 && ohneFassung[2].body.grund === 'text_geaendert'
    && await versuche(MAIL.e1) === 0 && await anzahl(anna) === 0,
  `${ohneFassung.map(a => `${a.status} ${a.body.code ?? a.body.grund ?? ''}`).join(' | ')} · Versuche ${await versuche(MAIL.e1)}`)
r = await ja(e8, anna, t1, 'Einwillig Mutter Fremd')
check('Die Mutter beim ANDEREN Träger antwortet nicht für Anna: 404', r.status === 404, zeig(r))
r = await ja(e1, anna, t1, MUTTER, FALSCH)
check('Stimmt alles bis auf das Kennwort: 401, KENNWORT_FALSCH — und jetzt ist EIN Versuch gezählt',
  r.status === 401 && r.body.code === 'KENNWORT_FALSCH' && await versuche(MAIL.e1) === 1, `${zeig(r)} Versuche ${await versuche(MAIL.e1)}`)
r = await sende(e1, '/api/eltern/einwilligungen', 'POST', { kindId: anna, themaId: t1, antwort: 'ja', name: MUTTER, fassung: await fassungVon(e1, anna, t1) })
check('Ohne Kennwort: 400, KENNWORT_FEHLT — das ist kein Versuch', r.status === 400 && r.body.code === 'KENNWORT_FEHLT' && await versuche(MAIL.e1) === 1, zeig(r))
const fehl = await protokoll(eltern[1].id, 'KindEinwilligung')
check('Der Fehlversuch steht im Protokoll (login_failed, „Einwilligung erteilen") — sonst nichts; und es gibt noch keine Antwort',
  fehl.length === 1 && fehl[0].action === 'login_failed' && JSON.stringify(fehl[0].details).includes('Einwilligung erteilen') && await anzahl(anna) === 0,
  kurz(fehl.map(f => [f.action, f.details])))

r = await ja(e1, anna, t1, '  einwillig   MUTTER anna ')
check('Die Mutter willigt für Anna ein — mit ihrem Namen (Groß, Klein und Lücken zählen nicht) und ihrem Kennwort: 201, es gilt „ja"',
  r.status === 201 && r.body.ok === true && typeof r.body.id === 'string' && r.body.unveraendert === false && r.body.widerruf === false && r.body.stand === 'ja', zeig(r))
check('Das richtige Kennwort hat die Zählung der Fehlversuche gelöscht', await versuche(MAIL.e1) === 0)
let zeilen = await zeilenVon(anna)
check('In der Datenbank steht EINE Antwort: Ja, vom Konto der Mutter, zum Thema, unterschrieben mit Name und Kennwort',
  zeilen.length === 1 && zeilen[0].antwort === 'ja' && zeilen[0].userId === eltern[1].id && zeilen[0].themaId === t1 && zeilen[0].customerId === A
    && zeilen[0].unterschrift === 'name_kennwort', kurz(zeilen.map(z => [z.antwort, z.unterschrift])))
check('Satz und Name liegen verschlüsselt bei der Antwort',
  !zeilen[0].wortlautVerschluesselt.includes('willige ein') && !zeilen[0].wortlautVerschluesselt.includes('Gruppenraum') && !zeilen[0].nameVerschluesselt.toLowerCase().includes('mutter'))
r = await ja(e1, anna, t1, MUTTER)
check('Dieselbe Antwort noch einmal schreibt nichts: 200, unverändert — es bleibt bei einer Zeile',
  r.status === 200 && r.body.unveraendert === true && r.body.id === null && r.body.stand === 'ja' && await anzahl(anna) === 1, zeig(r))
let s = await sicht(e2, anna, t1)
check('Der Vater sieht: Es gilt „ja"; er selbst hat nicht geantwortet; die Mutter — mit dem Namen, unter dem die Einrichtung sie führt — hat eingewilligt',
  s?.stand === 'ja' && s.meine === null && s.andere.length === 1 && s.andere[0].name === MUTTER && s.andere[0].antwort === 'ja', kurz(s))
check('Die Kennung eines Kontos steht in dem, was Eltern sehen, nicht', !KONTEN.some(id => JSON.stringify(s).includes(id)))
check('GEGENPROBE: Für Dora, das andere Kind der Mutter, und für Annas zweites Thema ist nichts beantwortet — eingewilligt wird je Kind und je Thema',
  (await sicht(e1, dora, t1))?.stand === 'offen' && (await sicht(e1, anna, t2))?.stand === 'offen' && await anzahl(dora) === 0)

// ══ 5. Das Nein braucht keine Unterschrift — und ein Nein genügt ═══════════
console.log('\n=== 5. Ein Nein genügt ===')
r = await nein(e2, anna, t1)
check('Der Vater willigt NICHT ein — ohne Namen, ohne Kennwort: 201; kein Widerruf (er hatte nie eingewilligt), und es gilt „nein"',
  r.status === 201 && r.body.unveraendert === false && r.body.widerruf === false && r.body.stand === 'nein', zeig(r))
zeilen = await zeilenVon(anna, t1)
check('Sein Nein liegt als ZWEITE Zeile dabei — das Ja der Mutter ist unverändert da; „unterschrieben" ist es nicht',
  await folge(anna, t1) === '1+ 2-' && zeilen[1].unterschrift === 'ohne' && zeilen[1].userId === eltern[2].id, await folge(anna, t1))
s = await sicht(e1, anna, t1)
check('KERN: Die Mutter sieht: Es gilt „nein" — obwohl ihre eigene Antwort „ja" ist; daneben steht, dass der Vater nicht eingewilligt hat',
  s?.stand === 'nein' && s.meine?.antwort === 'ja' && s.andere.length === 1 && s.andere[0].name === VATER && s.andere[0].antwort === 'nein', kurz(s))
r = await ja(e1, anna, t1, MUTTER)
check('KERN: Wiederholt die Mutter ihr Ja, ändert das nichts (200, unverändert) — es bleibt beim Nein, und keine Zeile kommt dazu',
  r.status === 200 && r.body.unveraendert === true && r.body.stand === 'nein' && await folge(anna, t1) === '1+ 2-', `${zeig(r)} ${await folge(anna, t1)}`)
r = await ja(e2, anna, t1, VATER)
check('GEGENPROBE: Ändert der VATER seine Antwort in Ja (mit Name und Kennwort), gilt „ja" (201)',
  r.status === 201 && r.body.stand === 'ja' && await folge(anna, t1) === '1+ 2- 2+', `${zeig(r)} ${await folge(anna, t1)}`)
r = await nein(e1, anna, t1, { name: 'Erika Mustermann', passwort: FALSCH })
check('Die Mutter WIDERRUFT — mit falschem Namen und falschem Kennwort im Gepäck: 201, Widerruf, es gilt „nein"; beides wurde nicht angesehen, kein Versuch ist gezählt',
  r.status === 201 && r.body.widerruf === true && r.body.stand === 'nein' && await versuche(MAIL.e1) === 0 && await folge(anna, t1) === '1+ 2- 2+ 1-', `${zeig(r)} ${await folge(anna, t1)}`)
r = await nein(e1, anna, t1)
check('Noch ein Nein schreibt nichts (200, unverändert)', r.status === 200 && r.body.unveraendert === true && r.body.widerruf === false && await anzahl(anna, t1) === 4, zeig(r))
const spurMutter = (await protokoll(eltern[1].id, 'KindEinwilligung')).filter(p => p.action === 'create')
check('Im Protokoll der Mutter: zwei Antworten (das Ja, der Widerruf) — mit dem Thema, OHNE die Antwort; die unveränderten stehen nicht da',
  spurMutter.length === 2 && spurMutter.every(p => gleich(p.details, { themaId: t1 })) && !/"ja"|"nein"|widerruf/i.test(JSON.stringify(spurMutter.map(p => p.details))),
  kurz(spurMutter.map(p => p.details)))

// Fünf Ja je Kind und Thema in 24 Stunden — gleich von wem. An Annas zweitem Thema, mit beiden Konten.
console.log('\n--- höchstens fünf Ja am Tag ---')
const wechsel = []
for (const [wer, name] of [[e1, MUTTER], [e1, MUTTER], [e1, MUTTER]]) { wechsel.push(await ja(wer, anna, t2, name)); if (wechsel.length < 5) wechsel.push(await nein(wer, anna, t2)) }
// Bis hier: Mutter + - + - + (drei Ja, ihr Stand ist Ja). Jetzt der Vater: + - +
wechsel.push(await ja(e2, anna, t2, VATER), await nein(e2, anna, t2), await ja(e2, anna, t2, VATER), await nein(e2, anna, t2))
check('Fünfmal Ja und viermal Nein im Wechsel, von beiden Konten (dreimal die Mutter, zweimal der Vater): Jeder Wechsel wird angenommen — das Nein zählt bei der Grenze nicht mit',
  wechsel.every(a => a.status === 201) && await folge(anna, t2) === '1+ 1- 1+ 1- 1+ 2+ 2- 2+ 2-', `${wechsel.map(a => a.status).join()} · ${await folge(anna, t2)}`)
r = await ja(e2, anna, t2, VATER)
check('Das SECHSTE Ja in 24 Stunden: 429, zu_viele — obwohl der Vater selbst erst zweimal eingewilligt hat; gezählt wird je Kind und Thema. Nichts ist geschrieben',
  r.status === 429 && r.body.grund === 'zu_viele' && await anzahl(anna, t2) === 9, `${zeig(r)} ${await anzahl(anna, t2)}`)
r = await nein(e1, anna, t2)
check('KERN: Das Nein scheitert an keiner Zählung — die Mutter widerruft auch jetzt (201)', r.status === 201 && r.body.widerruf === true && await anzahl(anna, t2) === 10, zeig(r))
r = await ja(e1, anna, t1, MUTTER)
check('GEGENPROBE: Zu einem ANDEREN Thema desselben Kindes geht das Ja weiter (201) — die Zählung gilt je Thema', r.status === 201, zeig(r))
r = await nein(e1, anna, t1)
const erstesJa = (await zeilenVon(anna, t2))[0]
await prisma.kindEinwilligung.update({ where: { id: erstesJa.id }, data: { createdAt: new Date(Date.now() - 25 * 3600 * 1000) } })
r = await ja(e1, anna, t2, MUTTER)
check('GEGENPROBE: Liegt eines der fünf Ja länger als 24 Stunden zurück, geht wieder eines (201)', r.status === 201 && await anzahl(anna, t2) === 11, zeig(r))
s = await sicht(e1, anna, t2)
check('KERN: Annas zweites Thema — das Ja der Mutter ist jetzt die NEUERE Antwort, das Nein des Vaters die ältere: Es gilt trotzdem „nein"',
  s?.stand === 'nein' && s.meine?.antwort === 'ja' && s.andere[0]?.antwort === 'nein' && new Date(s.meine.am) > new Date(s.andere[0].am), kurz(s))

// Für die Listen und die Fristen: Kurt und Ina willigen ein, Kurt lehnt das zweite Thema ab. Beim anderen Träger: ein Thema, eine Antwort.
const mehr = [await ja(e3, kurt, t1, MUTTER3), await nein(e3, kurt, t2), await ja(e3, ina, t1, MUTTER3)]
r = await sende(fremd, '/api/kita/einwilligungen', 'POST', { locationId: fremdesHaus, titel: T_FOTOS, text: TEXT, trotzdem: true })
const tc = r.body.id
mehr.push(r, await ja(e8, fremdesKind, tc, 'Einwillig Mutter Fremd'))
check('(Ausgangslage) Kurt: Ja zum ersten, Nein zum zweiten Thema; Ina: Ja zum ersten; beim anderen Träger: ein Thema und ein Ja',
  mehr.every(a => a.status === 201) && await folge(kurt) === '3+ 3-' && await folge(ina) === '3+' && await anzahl(fremdesKind, tc) === 1, mehr.map(a => a.status).join())
const grenze = [await zumThema(leitung, tc), await ja(e1, anna, tc, MUTTER), await zumThema(fremd, t1), await aendere(fremd, t1, { fuerGruppe: true })]
check('Träger sind getrennt: Die Leitung sieht das fremde Thema nicht, die Mutter antwortet nicht darauf, und die fremde Leitung kommt an Thema eins nicht heran — viermal 404',
  grenze.every(a => a.status === 404) && await anzahl(anna, tc) === 0, grenze.map(a => a.status).join())

// ══ 6. Was die Leitung sieht ═══════════════════════════════════════════════
console.log('\n=== 6. Was die Leitung sieht ===')
r = await zumThema(leitung, t1)
const kinder = r.body.kinder ?? []
const bei = vorname => kinder.find(k => k.vorname === vorname)
check('Zum ersten Thema: die sieben Kinder des Hauses, nach Namen — Jana (Betreuung beendet) fehlt, Lea (letzter Tag heute) steht da; jedes mit seiner Gruppe',
  r.status === 200 && gleich(kinder.map(k => k.vorname), ['Anna', 'Bodo', 'Cleo', 'Dora', 'Ina', 'Kurt', 'Lea'])
    && kinder.every(k => k.nachname === NACHNAME && k.gruppe === 'Einwilliggruppe Bären'), kurz(kinder.map(k => [k.vorname, k.gruppe])))
check('Anna: Es gilt „nein" — die Mutter hat widerrufen (so heißt es auch), der Vater hat eingewilligt; je Mensch die NEUESTE Antwort, mit dem Namen, wie er dabei stand',
  bei('Anna')?.stand === 'nein' && bei('Anna').antworten.length === 2
    && gleich(bei('Anna').antworten.map(a => [a.name, a.antwort, a.widerruf]), [[MUTTER, 'nein', true], [VATER, 'ja', false]])
    && gleich(bei('Anna').ohneAntwort, []), kurz(bei('Anna')))
check('Ina und Kurt: eingewilligt. Bodo: offen — seine Mutter hat einen Zugang, aber nicht geantwortet',
  bei('Ina')?.stand === 'ja' && bei('Kurt')?.stand === 'ja' && bei('Kurt').antworten[0].name === MUTTER3 && bei('Bodo')?.stand === 'offen'
    && gleich(bei('Bodo').antworten, []) && gleich(bei('Bodo').ohneAntwort, [{ name: MUTTER3, zugang: true }]), kurz([bei('Kurt'), bei('Bodo')]))
check('Dora: offen — die Mutter (mit Zugang) und der Vater OHNE Zugang stehen als „ohne Antwort" da; Cleo und Lea: niemand ist sorgeberechtigt eingetragen',
  bei('Dora')?.stand === 'offen' && gleich(bei('Dora').ohneAntwort, [{ name: MUTTER, zugang: true }, { name: VATER_OHNE, zugang: false }])
    && gleich(bei('Cleo')?.ohneAntwort, []) && bei('Cleo').stand === 'offen' && gleich(bei('Lea')?.ohneAntwort, []), kurz([bei('Dora'), bei('Cleo')]))
const listeDanach = await hole(leitung, '/api/kita/einwilligungen')
check('Die Zahlen dazu: zwei Ja, ein Nein, vier offen — dieselben wie in der Liste der Themen',
  gleich(r.body.zahlen, { ja: 2, nein: 1, offen: 4 })
    && gleich(listeDanach.body.themen.find(t => t.id === t1)?.zahlen, { ja: 2, nein: 1, offen: 4 }), kurz(r.body.zahlen))
check('GEGENPROBE: Die Liste nennt auch jetzt, wo geantwortet ist, weder ein Kind noch Eltern beim Namen — die Antwort mit den Kindern schon',
  ![MUTTER, VATER, MUTTER3, 'Anna', 'Kurt'].some(n => JSON.stringify(listeDanach.body).includes(n)) && JSON.stringify(r.body).includes(MUTTER))
check('Die Kennung eines Kontos steht in dieser Antwort nicht', !KONTEN.some(id => JSON.stringify(r.body).includes(id)))
const zu = [await zumThema(leitung2, t1), await zumThema(f1, t1), await zumThema(e1, t1), await zumThema(null, t1)]
check('Die Leitung des anderen Hauses: 404; Fachkraft und Eltern: 403; ohne Anmeldung: 401',
  gleich(zu.map(a => a.status), [404, 403, 403, 401]), zu.map(a => a.status).join())

// Wer nicht mehr sorgeberechtigt ist, zählt nicht mehr — an Annas zweitem Thema (Mutter Ja, Vater Nein).
console.log('\n--- wer nicht mehr sorgeberechtigt ist ---')
const vorSorge = await anzahl(anna)
await prisma.kindKontakt.update({ where: { id: kVater }, data: { sorgeberechtigt: false } })
s = await sicht(e1, anna, t2)
r = await zumThema(leitung, t2)
const annaOhneVater = r.body.kinder?.find(k => k.kindId === anna)
check('KERN: Ist der Vater nicht mehr sorgeberechtigt, zählt sein Nein nicht mehr — es gilt das Ja der Mutter; in der Liste der Leitung steht nur noch sie',
  s?.stand === 'ja' && gleich(s.andere, []) && annaOhneVater?.stand === 'ja' && gleich(annaOhneVater.antworten.map(a => [a.name, a.antwort]), [[MUTTER, 'ja']]),
  kurz([s, annaOhneVater]))
r = await nein(e2, anna, t2)
check('… und antworten kann er nicht mehr: 403, KEIN_KIND. Seine früheren Antworten liegen unverändert da',
  r.status === 403 && r.body.code === 'KEIN_KIND' && await anzahl(anna) === vorSorge, zeig(r))
await prisma.kindKontakt.update({ where: { id: kVater }, data: { sorgeberechtigt: true } })
check('GEGENPROBE: Ist er es wieder, gilt wieder sein Nein', (await sicht(e1, anna, t2))?.stand === 'nein')

// ══ 7. Ändern, beenden, löschen ════════════════════════════════════════════
console.log('\n=== 7. Ändern, beenden, löschen ===')
const fest = [await aendere(leitung, t1, { titel: 'Prüfthema Fotos überall' }), await aendere(leitung, t1, { text: 'Wir stellen die Fotos ins Netz.' })]
zeile = await thema(t1)
check('KERN: Auf Thema eins ist geantwortet worden — Titel und Text stehen fest: zweimal 409, hat_antworten; in der Datenbank steht, was unterschrieben wurde',
  fest.every(a => a.status === 409 && a.body.grund === 'hat_antworten') && zeile.titel === T_FOTOS && zeile.text === TEXT, fest.map(a => `${a.status} ${a.body.grund}`).join(' | '))
r = await aendere(leitung, t1, { fuerGruppe: true })
check('„Die Gruppe sieht den Stand" lässt sich trotzdem ändern (200) — daran hängt kein Ja', r.status === 200 && gleich(r.body.geaendert, ['fuerGruppe']) && (await thema(t1)).fuerGruppe === true, zeig(r))
r = await aendere(leitung, t3, { titel: 'Prüfthema Waldtag' })
check('Thema drei steht mit einem Nachnamen im Text (oben „trotzdem" gespeichert): Wer den Titel ändert, wird noch einmal gefragt — 409, name_im_text',
  r.status === 409 && r.body.grund === 'name_im_text' && (await thema(t3)).titel === T_AUSFLUG, zeig(r))
r = await aendere(leitung, t3, { titel: 'Prüfthema Waldtag', text: 'Wir fahren in den Wald.' })
check('GEGENPROBE: Auf Thema drei hat niemand geantwortet — Titel und Text lassen sich ändern (200); ohne den Namen fragt niemand',
  r.status === 200 && gleich(r.body.geaendert, ['titel', 'text']) && (await thema(t3)).titel === 'Prüfthema Waldtag' && (await thema(t3)).text === 'Wir fahren in den Wald.', zeig(r))
r = await aendere(leitung, t3, { titel: 'prüfthema SONNENCREME' })
check('… aber nicht in einen, den es im Haus schon gibt: 409, gibt_es_schon', r.status === 409 && r.body.grund === 'gibt_es_schon' && (await thema(t3)).titel === 'Prüfthema Waldtag', zeig(r))
r = await aendere(leitung, t3, { text: `Familie ${NACHNAME} fährt mit.` })
const mitName = await aendere(leitung, t3, { text: `Familie ${NACHNAME} fährt mit.`, trotzdem: true })
check('Ein neuer Text mit dem Nachnamen eines Kindes: 409, name_im_text — mit „trotzdem" 200',
  r.status === 409 && r.body.grund === 'name_im_text' && mitName.status === 200 && gleich(mitName.body.geaendert, ['text']), `${zeig(r)} / ${zeig(mitName)}`)
r = await aendere(leitung, t3, { fuerGruppe: true })
check('Jetzt steht der Name wieder im Text: Wer NUR „die Gruppe sieht den Stand" umstellt, wird nicht noch einmal gefragt (200) — gefragt wird, wenn sich die Worte ändern',
  r.status === 200 && gleich(r.body.geaendert, ['fuerGruppe']) && (await thema(t3)).fuerGruppe === true, zeig(r))
const vorLeer = (await protokoll(uLeitung.id, 'KitaEinwilligungsthema')).length
r = await aendere(leitung, t3, { titel: 'Prüfthema Waldtag' })
check('Wer nichts ändert, ändert nichts (200, leere Liste) — und im Protokoll steht dazu nichts',
  r.status === 200 && gleich(r.body.geaendert, []) && (await protokoll(uLeitung.id, 'KitaEinwilligungsthema')).length === vorLeer, zeig(r))
const fremdeHand = [await aendere(leitung2, t3, { titel: 'Prüfthema Übernahme' }), await aendere(f1, t3, { titel: 'Prüfthema Übernahme' }), await aendere(e1, t3, { titel: 'Prüfthema Übernahme' }),
  await sende(leitung2, `/api/kita/einwilligungen/${t3}`, 'DELETE', {}), await sende(f1, `/api/kita/einwilligungen/${t3}`, 'DELETE', {})]
check('Die Leitung des anderen Hauses ändert und löscht hier nichts (404), Fachkraft und Eltern auch nicht (403) — das Thema steht unverändert',
  gleich(fremdeHand.map(a => a.status), [404, 403, 403, 404, 403]) && (await thema(t3))?.titel === 'Prüfthema Waldtag', fremdeHand.map(a => a.status).join())
r = await sende(leitung, `/api/kita/einwilligungen/${t1}`, 'DELETE', {})
check('KERN: Ein Thema mit Antworten lässt sich nicht löschen: 409, hat_antworten — Thema und Antworten sind da',
  r.status === 409 && r.body.grund === 'hat_antworten' && !!(await thema(t1)) && await anzahl(anna, t1) === 6, `${zeig(r)} ${await anzahl(anna, t1)}`)
r = await sende(leitung, `/api/kita/einwilligungen/${t3}`, 'DELETE', {})
const nochmal = await sende(leitung, `/api/kita/einwilligungen/${t3}`, 'DELETE', {})
check('GEGENPROBE: Das Thema OHNE Antworten lässt sich löschen (200) — danach gibt es es nicht mehr (404)', r.status === 200 && nochmal.status === 404 && !(await thema(t3)), `${zeig(r)} / ${zeig(nochmal)}`)

r = await aendere(leitung, t1, { aktion: 'verschieben' })
check('Eine unbekannte Aktion: 400', r.status === 400 && (await thema(t1)).beendetAm === null, zeig(r))
const vorEnde = await folge(anna, t1)
r = await aendere(leitung, t1, { aktion: 'beenden' })
zeile = await thema(t1)
check('Die Leitung beendet Thema eins (200) — mit Zeitpunkt und Konto; die Antworten bleiben alle',
  r.status === 200 && r.body.beendet === true && zeile.beendetAm instanceof Date && zeile.beendetVon === uLeitung.id && await folge(anna, t1) === vorEnde, zeig(r))
const nachEnde = [await aendere(leitung, t1, { aktion: 'beenden' }), await aendere(leitung, t1, { fuerGruppe: false })]
check('Ein beendetes Thema lässt sich nicht noch einmal beenden und nicht mehr ändern: zweimal 409, beendet',
  nachEnde.every(a => a.status === 409 && a.body.grund === 'beendet') && (await thema(t1)).fuerGruppe === true, nachEnde.map(a => `${a.status} ${a.body.grund}`).join(' | '))
check('Eltern sehen das beendete Thema nicht mehr — das zweite steht weiter da', await sicht(e1, anna, t1) === null && (await sicht(e1, anna, t2))?.titel === T_CREME)
const spaet = [await ja(e2, anna, t1, VATER, FALSCH), await nein(e2, anna, t1), await ja(e3, bodo, t1, MUTTER3)]
check('KERN: Auf ein beendetes Thema antwortet niemand mehr — Ja (auch mit falschem Kennwort: es wird gar nicht erst angesehen) und Nein: 409, beendet; kein Versuch gezählt, keine Zeile geschrieben',
  spaet.every(a => a.status === 409 && a.body.grund === 'beendet') && await versuche(MAIL.e2) === 0 && await folge(anna, t1) === vorEnde && await anzahl(bodo) === 0,
  `${spaet.map(a => `${a.status} ${a.body.grund}`).join(' | ')} · Versuche ${await versuche(MAIL.e2)}`)
r = await zumThema(leitung, t1)
check('KERN: Die Leitung sieht beim beendeten Thema für KEIN Kind mehr „eingewilligt" — jedes steht auf „beendet", Zahlen gibt es keine; die Antworten stehen als das, was galt, weiter dabei',
  r.status === 200 && r.body.zahlen === null && r.body.kinder.length === 7 && r.body.kinder.every(k => k.stand === 'beendet')
    && r.body.kinder.find(k => k.kindId === kurt).antworten[0]?.antwort === 'ja' && r.body.thema.beendetAm !== null, kurz([r.body.zahlen, r.body.kinder?.map(k => k.stand)]))
r = await hole(leitung, '/api/kita/einwilligungen')
check('In der Liste steht das beendete Thema HINTER dem offenen — ohne Zahlen, mit der Zahl seiner Antworten',
  gleich(r.body.themen.map(t => t.id), [t2, t1]) && r.body.themen[1].zahlen === null && r.body.themen[1].beendetAm !== null && r.body.themen[1].antworten === 8
    && gleich(r.body.themen[0].zahlen, { ja: 0, nein: 2, offen: 5 }), kurz(r.body.themen?.map(t => [t.titel, t.zahlen, t.antworten])))
r = await themaNeu(leitung, H1, T_FOTOS)
const t1b = r.body.id
check('Wer wieder fragen will, legt NEU an — derselbe Titel geht jetzt (201), und für Anna ist dort nichts beantwortet: Die alten Antworten gehen nicht mit',
  r.status === 201 && (await sicht(e1, anna, t1b))?.stand === 'offen' && (await sicht(e1, anna, t1b)).meine === null && await anzahl(anna, t1b) === 0, zeig(r))

// ══ 8. In der Auskunft ═════════════════════════════════════════════════════
console.log('\n=== 8. In der Auskunft ===')
const auskunft = await hole(traeger, `/api/kita/kinder/${anna}/auskunft`)
const block = auskunft.body.bloecke?.find(b => b.id === 'einwilligungen')
const feld = (z, name) => z?.find(f => f.name === name)?.wert
const zuFotos = (block?.zeilen ?? []).filter(z => feld(z, 'Thema') === T_FOTOS)
const zuCreme = (block?.zeilen ?? []).filter(z => feld(z, 'Thema') === T_CREME)
const kennwort = t => /^[a-zäöü]/.test(t) || /[a-zäöü][A-ZÄÖÜ]/.test(t) || t.includes('_')
check('In Annas Auskunft steht ein Abschnitt „Einwilligungen" mit JEDER Antwort, auch den überholten — GENAU diese Felder, ein neues fiele hier auf',
  auskunft.status === 200 && block?.bezeichnung === 'Einwilligungen' && block.anzahl === await anzahl(anna) && block.anzahl === 17
    && block.daten.every(d => Object.keys(d).sort().join() === 'am,antwort,erklaertVon,gefragtBis,thema,unterschrift,wortlaut'), kurz(block?.daten?.[0] ?? null))
check('Zum ersten Thema, die älteste zuerst: eingewilligt (Mutter, mit Name und Kennwort) · nicht eingewilligt (Vater, ohne) · eingewilligt (Vater) · widerrufen (Mutter) …',
  gleich(zuFotos.slice(0, 4).map(z => [feld(z, 'Antwort'), feld(z, 'Erklärt von')]),
    [['eingewilligt', 'einwillig MUTTER anna'], ['nicht eingewilligt', VATER], ['eingewilligt', VATER], ['widerrufen', MUTTER]])
    && feld(zuFotos[0], 'Unterschrieben mit') === 'Name und Kennwort' && feld(zuFotos[1], 'Unterschrieben mit') === 'keine — nicht einwilligen und widerrufen geht ohne',
  kurz(zuFotos.slice(0, 4).map(z => [feld(z, 'Antwort'), feld(z, 'Erklärt von'), feld(z, 'Unterschrieben mit')])))
check('Der Satz steht im Wortlaut: beim Ja mit dem GANZEN Text des Themas, beim Nein und beim Widerruf als das, was sie sind',
  feld(zuFotos[0], 'Wortlaut').includes('für Anna: Ich willige ein — „Prüfthema Fotos im Gruppenraum“.') && feld(zuFotos[0], 'Wortlaut').includes(TEXT)
    && feld(zuFotos[1], 'Wortlaut').includes('Ich willige NICHT ein') && feld(zuFotos[3], 'Wortlaut').includes('Ich widerrufe meine Einwilligung'),
  kurz([feld(zuFotos[1], 'Wortlaut'), feld(zuFotos[3], 'Wortlaut')]))
check('Zum zweiten Thema: Jedes Nein nach dem EIGENEN Ja heißt „widerrufen" — gerechnet je Thema, auch wenn dazwischen zum anderen Thema geantwortet wurde',
  gleich(zuCreme.map(z => feld(z, 'Antwort')), ['eingewilligt', 'widerrufen', 'eingewilligt', 'widerrufen', 'eingewilligt', 'eingewilligt', 'widerrufen', 'eingewilligt',
    'widerrufen', 'widerrufen', 'eingewilligt']), kurz(zuCreme.map(z => feld(z, 'Antwort'))))
check('Beim beendeten Thema steht, seit wann die Einrichtung nicht mehr fragt — beim offenen ein Strich; kein Feldname der Datenbank, keine Kennung eines Kontos',
  zuFotos.length === 6 && zuFotos.every(z => /^\d{2}\.\d{2}\.\d{4}, \d{2}:\d{2} Uhr$/.test(feld(z, 'Die Einrichtung fragt danach nicht mehr seit')))
    && zuCreme.length === 11 && zuCreme.every(z => feld(z, 'Die Einrichtung fragt danach nicht mehr seit') === '—')
    && block.zeilen.flat().every(f => !kennwort(f.name)) && !KONTEN.some(id => JSON.stringify(block).includes(id)), kurz(zuFotos[0]))
r = await hole(traeger, `/api/kita/kinder/${cleo}/auskunft`)
check('GEGENPROBE: Bei Cleo steht der Abschnitt unter „dazu ist nichts gespeichert"',
  r.status === 200 && !r.body.bloecke.some(b => b.id === 'einwilligungen') && r.body.ohneDaten.includes('Einwilligungen'))

// ══ 8b. Wer einwilligt, sagt, welchen Text er gelesen hat ═════════════════
console.log('\n=== 8b. Die Fassung ===')
// Hinter dem Abschnitt zur Auskunft, weil hier der Satz aus Doras Auskunft gelesen wird: Stand dieser Block
// davor, fiel ein Fehler an der Auskunft HIER auf statt dort (gemerkt an der Gegenprobe Q79).
// Solange niemand geantwortet hat, darf die Leitung den Text
// ändern — eine Mutter, die das Thema schon offen hatte, unterschriebe sonst etwas, das sie nie gesehen hat.
// An Dora (ihre Antworten zählt sonst niemand in dieser Prüfung) und einem eigenen Thema.
const T_GARTEN = 'Prüfthema Barfuß im Garten', GARTEN_ALT = 'Die Kinder laufen im Sommer barfuß im Garten.'
const GARTEN_NEU = 'Die Kinder laufen im Sommer barfuß im Garten — auch auf dem Kiesweg.'
r = await themaNeu(leitung, H1, T_GARTEN, { text: GARTEN_ALT })
const tf = r.body.id
const gelesen = await sicht(e1, dora, tf)
const andere = await fassungVon(e1, dora, t2)
check('Was Eltern lesen, trägt eine Fassung: sechzehn Stellen — für beide Kinder der Mutter dieselbe, für ein anderes Thema eine andere',
  r.status === 201 && /^[0-9a-f]{16}$/.test(gelesen?.fassung ?? '') && gelesen.text === GARTEN_ALT && await fassungVon(e1, anna, tf) === gelesen.fassung
    && /^[0-9a-f]{16}$/.test(andere ?? '') && andere !== gelesen.fassung, kurz([gelesen?.fassung, andere]))
r = await aendere(leitung, tf, { fuerGruppe: true })
check('GEGENPROBE: Stellt die Leitung nur „die Gruppe sieht den Stand" um, bleibt die Fassung dieselbe — daran hängt keine Unterschrift',
  r.status === 200 && gleich(r.body.geaendert, ['fuerGruppe']) && await fassungVon(e1, dora, tf) === gelesen.fassung, zeig(r))
r = await aendere(leitung, tf, { text: GARTEN_NEU })
const vorFassung = [await versuche(MAIL.e1), await anzahl(dora)]
const ueberholt = [await ja(e1, dora, tf, MUTTER, KENNWORT, { fassung: gelesen.fassung }), await ja(e1, dora, tf, MUTTER, FALSCH, { fassung: gelesen.fassung })]
check('KERN: Die Mutter hat das Thema gelesen, BEVOR die Leitung den Text geändert hat. Ihr Ja mit der Fassung von damals: 409, text_geaendert — mit richtigem Namen und Kennwort, und mit falschem Kennwort genauso (es wird gar nicht erst angesehen: kein Versuch gezählt). Keine Antwort ist entstanden',
  r.status === 200 && gleich(r.body.geaendert, ['text']) && ueberholt.every(a => a.status === 409 && a.body.grund === 'text_geaendert')
    && gleich([await versuche(MAIL.e1), await anzahl(dora)], vorFassung) && gleich(vorFassung, [0, 0]),
  `${ueberholt.map(zeig).join(' | ')} · vorher ${kurz(vorFassung)}, jetzt ${kurz([await versuche(MAIL.e1), await anzahl(dora)])}`)
const neuGelesen = await sicht(e1, dora, tf)
r = await ja(e1, dora, tf, MUTTER)
const doraAuskunft = await hole(traeger, `/api/kita/kinder/${dora}/auskunft`)
const doraSaetze = (doraAuskunft.body.bloecke?.find(b => b.id === 'einwilligungen')?.zeilen ?? []).map(z => z.find(f => f.name === 'Wortlaut')?.wert ?? '')
check('Liest sie neu, steht dort der neue Text unter einer ANDEREN Fassung — damit geht das Ja (201), und im Satz über ihrem Namen steht der NEUE Text, nicht der alte',
  neuGelesen?.text === GARTEN_NEU && /^[0-9a-f]{16}$/.test(neuGelesen.fassung) && neuGelesen.fassung !== gelesen.fassung && r.status === 201 && r.body.stand === 'ja'
    && doraSaetze.length === 1 && doraSaetze[0].includes(GARTEN_NEU) && !doraSaetze[0].includes(GARTEN_ALT), `${zeig(r)} ${kurz(doraSaetze)}`)
r = await nein(e1, dora, tf, { fassung: gelesen.fassung })
check('GEGENPROBE: Der Widerruf sieht die Fassung nicht an — auch mit der ÜBERHOLTEN im Gepäck: 201, Widerruf, es gilt „nein"',
  r.status === 201 && r.body.widerruf === true && r.body.stand === 'nein' && await folge(dora, tf) === '1+ 1-', `${zeig(r)} ${await folge(dora, tf)}`)

// ══ 9. Was geht, wenn es Zeit ist — und was NICHT ══════════════════════════
console.log('\n=== 9. Was geht, wenn es Zeit ist ===')
const lauf = () => sende(traeger, '/api/kita/aufraeumen', 'POST', {})
const alleA = () => prisma.kindEinwilligung.count({ where: { customerId: A } })
const vorLauf = await alleA(), annaVorher = await anzahl(anna)
check('(Ausgangslage) Kurt hat zwei Antworten — ein Ja zum BEENDETEN Thema, ein Nein zum offenen; Ina eine', await folge(kurt) === '3+ 3-' && await anzahl(ina) === 1, await folge(kurt))
r = await lauf()
check('GEGENPROBE: Solange nichts fällig ist, löscht der tägliche Lauf keine Antwort — auch keine zum beendeten Thema und keine überholte',
  r.status === 200 && r.body.bericht?.einwilligungenGeloescht === 0 && await alleA() === vorLauf, `HTTP ${r.status} ${kurz(r.body.bericht ?? {})}`)
// (a) Das Alter allein löscht nichts.
await prisma.kindEinwilligung.updateMany({ where: { kindId: kurt }, data: { createdAt: new Date(Date.now() - 400 * 86400000) } })
r = await lauf()
check('KERN: Auch 400 Tage alte Antworten bleiben — eine Antwort hat keine eigene Frist', r.body.bericht?.einwilligungenGeloescht === 0 && await anzahl(kurt) === 2, kurz(r.body.bericht ?? {}))
// (b) Das Ende der Betreuung löscht nichts.
await prisma.kind.update({ where: { id: kurt }, data: { betreuungBis: T(-1) } })
r = await lauf()
check('KERN: Kurts Betreuung endete gestern — seine Antworten BLEIBEN (sie sind der Nachweis), und Kurt selbst ist auch noch da',
  r.status === 200 && r.body.bericht?.einwilligungenGeloescht === 0 && await anzahl(kurt) === 2 && await prisma.kind.count({ where: { id: kurt } }) === 1, kurz(r.body.bericht ?? {}))
r = await zumThema(leitung, t2)
check('In der Liste der Leitung steht Kurt nicht mehr — für ihn wird nichts mehr geführt; die Zahlen zählen ihn nicht mit',
  r.status === 200 && !r.body.kinder.some(k => k.kindId === kurt) && r.body.kinder.length === 6 && gleich(r.body.zahlen, { ja: 0, nein: 1, offen: 5 }), kurz(r.body.zahlen))
// (c) Mit den Stammdaten: erst wenn keine namentliche Anwesenheit mehr aufzubewahren ist.
await prisma.kind.update({ where: { id: kurt }, data: { betreuungBis: T(-40) } })
const aufenthalt = await prisma.kindAufenthalt.create({
  data: { kindId: kurt, customerId: A, locationId: H1, unitId: G1, datum: T(-41), kommen: '08:00', kommenQuelle: 'fachkraft', kommenVon: uLeitung.id, gehen: '15:02', gehenQuelle: 'fachkraft', gehenVon: uLeitung.id },
})
r = await lauf()
check('Vierzig Tage nach dem Ende, aber es gibt noch eine namentliche Anwesenheit: Kurt bleibt — und mit ihm seine Antworten',
  r.status === 200 && r.body.bericht.kinderGeloescht === 0 && r.body.bericht.einwilligungenGeloescht === 0 && await anzahl(kurt) === 2, kurz(r.body.bericht ?? {}))
await prisma.kindAufenthalt.delete({ where: { id: aufenthalt.id } })
r = await lauf()
check('Ist die letzte Anwesenheit weg, gehen die Stammdaten — und mit ihnen beide Antworten; der Bericht zählt sie',
  r.body.bericht.kinderGeloescht === 1 && r.body.bericht.einwilligungenGeloescht === 2 && await prisma.kind.count({ where: { id: kurt } }) === 0 && await anzahl(kurt) === 0,
  kurz(r.body.bericht ?? {}))
check('GEGENPROBE: Annas Antworten sind nach allen fünf Läufen unberührt — und die Themen auch', await anzahl(anna) === annaVorher && !!(await thema(t1)) && !!(await thema(t2)))
// (d) Ein irrtümlich angelegtes Kind.
r = await sende(traeger, `/api/kita/kinder/${ina}`, 'DELETE', {})
check('Die irrtümlich angelegte Ina wird restlos entfernt — ihre Antwort geht mit', r.status === 200 && await prisma.kind.count({ where: { id: ina } }) === 0 && await anzahl(ina) === 0, zeig(r))

// ══ 10. Edition aus ════════════════════════════════════════════════════════
console.log('\n=== 10. Edition aus ===')
const vorher10 = [await alleA(), await themenZahl(), await folge(anna)]
await schalte(A, false)
const aus = [
  await hole(e1, '/api/eltern/einwilligungen'), await nein(e1, anna, t2), await ja(e1, anna, t1b, MUTTER),
  await hole(leitung, '/api/kita/einwilligungen'), await zumThema(leitung, t2), await themaNeu(leitung, H1, 'Prüfthema Nach dem Abschalten'),
  await aendere(leitung, t2, { aktion: 'beenden' }), await sende(leitung, `/api/kita/einwilligungen/${t1b}`, 'DELETE', {}),
]
check('Edition aus: Alle drei Schnittstellen antworten 403 — auf jede Art Anfrage; Themen und Antworten stehen wie vorher',
  aus.every(antwort => antwort.status === 403) && gleich(vorher10, [await alleA(), await themenZahl(), await folge(anna)]) && (await thema(t2)).beendetAm === null,
  aus.map(antwort => antwort.status).join())

// ══ 11. Der Träger geht ════════════════════════════════════════════════════
console.log('\n=== 11. Der Träger geht ===')
const nameC = (await prisma.customer.findUnique({ where: { id: C } })).name
const beiC = async () => [await prisma.kindEinwilligung.count({ where: { customerId: C } }), await prisma.kitaEinwilligungsthema.count({ where: { customerId: C } })]
check('(Ausgangslage) Beim anderen Träger liegen ein Thema und eine Antwort', gleich(await beiC(), [1, 1]), kurz(await beiC()))
await schalte(C, false)
r = await sende(okun, '/api/okun/kita-edition', 'DELETE', { customerId: C, bestaetigung: nameC })
check('Entfernt OKUN die Kinderdaten des anderen Trägers, gehen seine Antwort UND sein Thema mit — die Antwort nennt beide Zahlen',
  r.status === 200 && r.body.entfernt?.KindEinwilligung === 1 && r.body.entfernt?.KitaEinwilligungsthema === 1 && gleich(await beiC(), [0, 0]), `HTTP ${r.status} ${kurz(r.body.entfernt ?? r.body)}`)
check('GEGENPROBE: Themen und Antworten von Träger A stehen unverändert', gleich(vorher10, [await alleA(), await themenZahl(), await folge(anna)]))

// ══ Endzustand ═════════════════════════════════════════════════════════════
console.log('\n=== Endzustand ===')
await endzustand()
check('Endzustand: Edition aus, kein Thema, keine Antwort, kein Haus, kein Kind, kein Konto dieser Prüfung — und kein Fehlversuch, weder je Konto noch je Adresse',
  (await prisma.customer.findMany({ where: { id: { in: [A, C] } } })).every(kunde => !kunde.kitaEdition)
    && await prisma.kindEinwilligung.count({ where: { kindId: { in: ALLE } } }) === 0
    && await prisma.kindEinwilligung.count({ where: { customerId: { in: [A, C] } } }) === 0
    && await themenZahl() === 0 && await prisma.kitaEinwilligungsthema.count({ where: { titel: { startsWith: 'Prüfthema' } } }) === 0
    && await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0 && await prisma.kind.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kind.count({ where: { customerId: C, nachname: NACHNAME } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0 && await prisma.employee.count({ where: { id: F1 } }) === 0
    && await prisma.anmeldeversuch.count({ where: { OR: [{ kennung: { in: Object.values(MAIL) } }, { createdAt: { gte: START } }] } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
