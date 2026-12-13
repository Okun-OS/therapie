/**
 * §320–§322 Nachweis: die Kita-Edition, Stufe 5 — die Besetzungsregel und
 * der Personalbedarf.
 *
 * WAS HIER BEWIESEN WIRD
 *   • Die Besetzungsregel eines Hauses stellt nur die Träger-Ebene, nur für
 *     ihr Haus, und nur als Tabelle, aus der sich rechnen lässt.
 *   • Der Bedarf einer Gruppe an einem Tag folgt dem, was VEREINBART ist:
 *     Vertrag, Gruppe, Betreuungszeit je Wochentag, Abmeldung — und dem Alter
 *     des Kindes an diesem Tag.
 *   • „Eingeteilt" kommt aus dem Dienstplan, nach derselben Regel wie beim
 *     Öffnen der Gruppenliste: die Gruppe am Eintrag, sonst die Stammgruppe.
 *   • Ohne Regel gibt es keinen Bedarf — auch keinen von 0.
 *   • Niemand sieht ein Haus, das nicht seines ist; und in keiner Antwort
 *     steht ein Kind.
 *
 * DIE ZAHLEN SIND VORGERECHNET
 * Unten steht für jede Gruppe und jeden Tag der Woche, wer da ist und was
 * das ergibt. Geprüft wird gegen diese Zahlen, nicht gegen eine zweite
 * Rechnung in dieser Datei.
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand: zwei eigene Häuser mit eigenen Gruppen,
 *    Kindern, Schichten und Kräften. Der Endzustand ist fest: Edition bei
 *    beiden Trägern aus, nichts davon da.
 * 2. Nichts zählen, was gedeckelt sein kann: genaue Zahlen, genaue Abschnitte.
 * 3. Jede Fähigkeit hat ihre Gegenprobe.
 *
 * DAS DATUM
 * Gerechnet wird in der ERSTEN WOCHE NACH DIESER, in der von Montag bis
 * Sonntag kein Feiertag liegt — die Prüfung sucht sie selbst, mit einer
 * eigenen Feiertagsrechnung (nicht mit der des Programms). So läuft sie an
 * jedem Tag gleich. Der Feiertag wird gesondert geprüft: am nächsten 1. Mai.
 */
import { PrismaClient, Prisma } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()
const START = new Date()

const A = 'demo-kunde-kita2'         // Kita Regenbogen — der Träger, bei dem gearbeitet wird
const A_ORT = 'demo-standort-kita2'  // das Haus der Standortleitung
const C = 'seed-kunde-kita'          // ein fremder Träger
const C_ORT = 'seed-standort-kita'   // … und sein Haus

const H1 = 'ae-pruef-haus-eins'      // hier wird gerechnet
const H2 = 'ae-pruef-haus-zwei'      // ein zweites Haus desselben Trägers — ohne Regel
const KRIPPE = 'ae-pruef-gruppe-krippe'
const ELEMENTAR = 'ae-pruef-gruppe-elementar'
const GEBURTSTAG = 'ae-pruef-gruppe-geburtstag'
const LEER = 'ae-pruef-gruppe-leer'
const GX = 'ae-pruef-gruppe-haus-zwei'
const NAME_ELEMENTAR = 'Prüfgruppe Elementar'
const E1 = 'ae-pruef-kraft-eins', E2 = 'ae-pruef-kraft-zwei', E3 = 'ae-pruef-kraft-drei'
const FRUEH = 'ae-pruef-schicht-frueh', SPAET = 'ae-pruef-schicht-spaet', ZWEI = 'ae-pruef-schicht-haus-zwei'
const F1 = 'ae-pruef-fachkraft'
const MAIL = { f1: 'ae-f1@pruefung.test', eltern: 'ae-eltern@pruefung.test' }
const NAME = 'Bedarfsprüfkind'
// Vornamen, die sonst nirgends vorkommen: Sie dürfen in KEINER Antwort stehen.
const VORNAMEN = ['Adalbert', 'Brunhilde', 'Cornelius', 'Dorothea', 'Eberhard', 'Friederike', 'Gotthold', 'Hedwig', 'Ignaz', 'Jolanthe', 'Kunigunde', 'Leberecht']

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({ where: { nachname: NAME }, select: { id: true } })).map(k => k.id)
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe',
    'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: { in: [E1, E2, E3] } } })
  await prisma.vacationRequest.deleteMany({ where: { employeeId: { in: [E1, E2, E3] } } })
  await prisma.absence.deleteMany({ where: { employeeId: { in: [E1, E2, E3] } } })
  await prisma.closurePeriod.deleteMany({ where: { locationId: { in: [H1, H2] } } })
  await prisma.shift.deleteMany({ where: { id: { in: [FRUEH, SPAET, ZWEI] } } })
  await prisma.kitaStandort.deleteMany({ where: { locationId: { in: [H1, H2] } } })
  /*
   * Auch die Regel der beiden Häuser, die diese Prüfung NICHT anlegt, über die
   * sie aber etwas behauptet („die Standortleitung konnte keine stellen", „das
   * fremde Haus hat keine bekommen"). Nur dieses eine Feld — was die Häuser
   * sonst eingestellt haben, bleibt.
   *
   * Das fehlte zuerst, und aufgefallen ist es der Gegenprobe: Der eingebaute
   * Fehler „die Standortleitung darf die Regel stellen" hinterließ im Haus
   * der Standortleitung eine Regel, die niemand wegräumte — und von da an war
   * JEDER weitere Lauf rot, aus dem falschen Grund. Eine Prüfung, die ihren
   * Ausgangszustand nur für die eigenen Häuser herstellt, hat ihn nicht
   * hergestellt (Regel 1).
   */
  await prisma.kitaStandort.updateMany({ where: { locationId: { in: [A_ORT, C_ORT] } }, data: { besetzung: Prisma.DbNull } })
  await prisma.kitaStandort.deleteMany({ where: { locationId: 'gibt-es-nicht' } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: [KRIPPE, ELEMENTAR, GEBURTSTAG, LEER, GX] } } })
  await prisma.user.deleteMany({ where: { email: { in: Object.values(MAIL) } } })
  await prisma.employee.deleteMany({ where: { id: { in: [E1, E2, E3, F1] } } })
  await prisma.location.deleteMany({ where: { id: { in: [H1, H2] } } })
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

await wegraeumen()
await prisma.customer.updateMany({ where: { id: { in: [A, C] } }, data: { kitaEdition: false } })

const hash = await bcrypt.hash('Test1234!', 4)
for (const [id, name] of [[H1, 'Prüfhaus Bedarf'], [H2, 'Prüfhaus Bedarf Zwei']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 5', city: 'Berlin', state: 'BE', adminId: 'ae-pruefung' },
  })
}
const gruppe = (id, locationId, name, sortOrder) =>
  prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder } })
await gruppe(KRIPPE, H1, 'Prüfgruppe Krippe', 1)
await gruppe(ELEMENTAR, H1, NAME_ELEMENTAR, 2)
await gruppe(GEBURTSTAG, H1, 'Prüfgruppe Geburtstag', 3)
await gruppe(LEER, H1, 'Prüfgruppe Leer', 4)
await gruppe(GX, H2, 'Prüfgruppe Haus Zwei', 1)

const kraft = (id, name, locationId, stammgruppe) => prisma.employee.create({
  data: {
    id, name, email: `${id}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin',
    weeklyHours: 39, joinedAt: '2024-01-01', locationId, customerId: A, gruppe: stammgruppe,
  },
})
await kraft(E1, 'Prüf Kraft Eins', H1, KRIPPE)            // Stammgruppe über die KENNUNG
await kraft(E2, 'Prüf Kraft Zwei', H1, NAME_ELEMENTAR)    // Stammgruppe über den NAMEN
await kraft(E3, 'Prüf Kraft Drei', H1, null)              // ohne Stammgruppe
await kraft(F1, 'Prüf Fachkraft Bedarf', A_ORT, null)
await prisma.user.create({
  data: { email: MAIL.f1, name: 'Prüf Fachkraft Bedarf', role: 'employee', passwordHash: hash, employeeId: F1, locationId: A_ORT, customerId: A },
})
await prisma.user.create({
  data: { email: MAIL.eltern, name: 'Prüf Eltern Bedarf', role: 'sorgeberechtigt', passwordHash: hash, customerId: A },
})
const schicht = (id, locationId, name, startTime, endTime) => prisma.shift.create({
  data: { id, locationId, name, type: 'frueh', startTime, endTime, color: '#0f766e', bgColor: '#ccfbf1', minStaff: 0 },
})
await schicht(FRUEH, H1, 'Prüf Früh', '07:00', '13:00')
await schicht(SPAET, H1, 'Prüf Spät', '10:00', '16:00')
await schicht(ZWEI, H2, 'Prüf Haus Zwei', '07:00', '16:00')

const okun = await login('okun@okun.de')
const leitung = await login('leitung@kita-regenbogen.de')   // Standortleitung von A_ORT
const traeger = await login('gf@kita-regenbogen.de')        // Träger-Ebene von A: alle Häuser
const fremd = await login('leitung@kita-sonnenschein.de')   // Leitung des fremden Trägers C
const f1 = await login(MAIL.f1)
const eltern = await login(MAIL.eltern)
const schalte = (customerId, aktiv) => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId, aktiv })
for (const kunde of [A, C]) await schalte(kunde, true)
let r

// ── Die Woche ──────────────────────────────────────────────────────────────
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const wochentag = tag => { const n = new Date(`${tag}T00:00:00Z`).getUTCDay(); return n === 0 ? 7 : n }
const de = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`
/** Ostersonntag eines Jahres (Gauß/Butcher) — die eigene Rechnung dieser Prüfung. */
function ostern(jahr) {
  const a = jahr % 19, b = Math.floor(jahr / 100), c = jahr % 100
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1
  return `${jahr}-${String(monat).padStart(2, '0')}-${String(tag).padStart(2, '0')}`
}
/** Die Feiertage Berlins — bundesweite, dazu der 8. März. */
function feiertage(jahr) {
  const o = ostern(jahr)
  return new Set([
    `${jahr}-01-01`, `${jahr}-03-08`, `${jahr}-05-01`, `${jahr}-10-03`, `${jahr}-12-25`, `${jahr}-12-26`,
    tagPlus(o, -2), tagPlus(o, 1), tagPlus(o, 39), tagPlus(o, 50),
  ])
}
const istFeiertag = tag => feiertage(Number(tag.slice(0, 4))).has(tag)

const heute = (await hole(leitung, '/api/kita/uebersicht')).body.tag
check('Ausgangslage: Die Edition ist an, der Server nennt den Tag des Betriebs', /^\d{4}-\d{2}-\d{2}$/.test(heute ?? ''), heute)
let MO = tagPlus(heute, 8 - wochentag(heute))            // der Montag der nächsten Woche
while (Array.from({ length: 7 }, (_, i) => tagPlus(MO, i)).some(istFeiertag)) MO = tagPlus(MO, 7)
const [DI, MI, DO, FR, SA, SO] = [1, 2, 3, 4, 5, 6].map(n => tagPlus(MO, n))
const WOCHE = [MO, DI, MI, DO, FR]

// ── Die Kinder des Prüfhauses ──────────────────────────────────────────────
//
// Regel des Hauses: unter 3 Jahren ZWEI Kinder je Fachkraft (jedes Kind eine
// halbe), darüber VIER (ein Viertel), mindestens eine. Ohne Geburtsdatum
// zählt ein Kind nach der strengsten Stufe: eine halbe.
//
//      Alter am Montag   Gruppe                          vereinbart
// K1   2                 Krippe bis DO, Elementar ab FR  Mo–Fr 07:00–15:00
// K2   2                 Krippe                          Mo–Fr 08:00–14:00   · DI und MI abgemeldet
// K3   2                 Krippe                          Mo–Mi 08:00–12:00   (Do, Fr nicht)
// K4   4                 Elementar                       Mo–Fr 08:00–16:00
// K5   5                 Elementar                       NICHTS eingetragen  → zählt den ganzen Tag
// K6   ohne Geburtsdatum Elementar                       Mo–Fr 09:00–13:00
// K7   4                 KEINE Gruppe                    nichts eingetragen
// K8   4                 Elementar                       Mo–Fr 08:00–12:00   · Vertrag endet am MI
// P1   2                 Geburtstag                      nichts eingetragen
// P2   2, wird am DO 3   Geburtstag                      nichts eingetragen
// P4   4                 Geburtstag                      nichts eingetragen
// Z1   4                 Haus Zwei                       nichts eingetragen
const jahreZurueck = (tag, jahre) => `${Number(tag.slice(0, 4)) - jahre}${tag.slice(4)}`
const geborenMitAlter = alter => jahreZurueck(tagPlus(MO, 100), alter + 1)   // der nächste Geburtstag liegt 100 Tage nach dem Montag
const VERTRAG_AB = tagPlus(MO, -200)
const kind = (vorname, locationId, alter, bis = null, geb = undefined) => prisma.kind.create({
  data: {
    customerId: A, locationId, vorname, nachname: NAME, betreuungVon: VERTRAG_AB, betreuungBis: bis,
    geburtsdatum: geb !== undefined ? geb : geborenMitAlter(alter),
  },
})
const inGruppe = (k, unitId, von = VERTRAG_AB, bis = null) => prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von, bis } })
const zeiten = (k, tage, von, bis) => prisma.kindBetreuungszeit.createMany({
  data: tage.map(wochentag => ({ kindId: k.id, wochentag, von, bis })),
})
const k1 = await kind('Adalbert', H1, 2), k2 = await kind('Brunhilde', H1, 2), k3 = await kind('Cornelius', H1, 2)
const k4 = await kind('Dorothea', H1, 4), k5 = await kind('Eberhard', H1, 5), k6 = await kind('Friederike', H1, 0, null, null)
const k7 = await kind('Gotthold', H1, 4), k8 = await kind('Hedwig', H1, 4, MI)
const p1 = await kind('Ignaz', H1, 2), p2 = await kind('Jolanthe', H1, 0, null, jahreZurueck(DO, 3)), p4 = await kind('Kunigunde', H1, 4)
const z1 = await kind('Leberecht', H2, 4)
await inGruppe(k1, KRIPPE, VERTRAG_AB, DO); await inGruppe(k1, ELEMENTAR, FR)
await inGruppe(k2, KRIPPE); await inGruppe(k3, KRIPPE)
await inGruppe(k4, ELEMENTAR); await inGruppe(k5, ELEMENTAR); await inGruppe(k6, ELEMENTAR); await inGruppe(k8, ELEMENTAR)
await inGruppe(p1, GEBURTSTAG); await inGruppe(p2, GEBURTSTAG); await inGruppe(p4, GEBURTSTAG)
await inGruppe(z1, GX)
await zeiten(k1, [1, 2, 3, 4, 5], '07:00', '15:00'); await zeiten(k2, [1, 2, 3, 4, 5], '08:00', '14:00')
await zeiten(k3, [1, 2, 3], '08:00', '12:00'); await zeiten(k4, [1, 2, 3, 4, 5], '08:00', '16:00')
await zeiten(k6, [1, 2, 3, 4, 5], '09:00', '13:00'); await zeiten(k8, [1, 2, 3, 4, 5], '08:00', '12:00')
await prisma.kindAbwesenheit.create({ data: { kindId: k2.id, customerId: A, von: DI, bis: MI, gemeldetVon: 'ae-pruefung' } })
void k7
console.log(`Ausgangszustand: ein eigenes Haus mit vier Gruppen und elf Kindern, gerechnet wird in der Woche ab ${de(MO)}\n`)

const REGEL = { stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 2 }, { bisUnterJahre: null, kinderJeFachkraft: 4 }], mindestens: 1 }
const bedarf = (cookie, haus, von, bis) =>
  hole(cookie, `/api/kita/bedarf?${new URLSearchParams({ ...(haus ? { locationId: haus } : {}), ...(von ? { von } : {}), ...(bis ? { bis } : {}) })}`)
const stelle = (cookie, daten) => sende(cookie, '/api/kita/besetzung', 'PUT', daten)
const tagIn = (antwort, datum) => antwort.body.tage?.find(t => t.datum === datum)
const gruppeIn = (antwort, datum, unitId) => tagIn(antwort, datum)?.gruppen?.find(g => g.unitId === unitId)
const kurz = g => g && `${g.erwartet} Kinder (${g.abgemeldet} abgemeldet), Bedarf ${g.bedarf}, Spitze ${g.spitze}, ${g.von ?? '—'}–${g.bis ?? '—'}`
const verlauf = g => (g?.verlauf ?? []).map(a => `${a.von}–${a.bis} ${a.kinder}/${a.bedarf}`).join(' · ')
const gleich = (objekt, soll) => !!objekt && Object.entries(soll).every(([feld, wert]) => objekt[feld] === wert)
const regelGespeichert = async haus => (await prisma.kitaStandort.findUnique({ where: { locationId: haus } }))?.besetzung ?? null

// ══ 1. Wer die Regel sieht und stellt ══════════════════════════════════════
console.log('=== 1. Wer die Besetzungsregel sieht — und wer sie stellt ===')
check('Ohne Anmeldung: 401 — lesen, stellen und der Bedarf',
  (await hole('', '/api/kita/besetzung')).status === 401 && (await sende('', '/api/kita/besetzung', 'PUT', { locationId: H1, regel: REGEL })).status === 401
    && (await hole('', `/api/kita/bedarf?locationId=${H1}`)).status === 401)
for (const [wer, cookie] of [['Die Fachkraft', f1], ['Ein Elternteil', eltern]]) {
  check(`${wer}: 403 — lesen, stellen und der Bedarf`,
    (await hole(cookie, '/api/kita/besetzung')).status === 403 && (await stelle(cookie, { locationId: H1, regel: REGEL })).status === 403
      && (await bedarf(cookie, H1, MO)).status === 403)
}
r = await stelle(leitung, { locationId: A_ORT, regel: REGEL })
check('Die Standortleitung darf die Regel NICHT stellen — auch nicht für ihr eigenes Haus (403, der Träger-Ebene vorbehalten)',
  r.status === 403 && r.body.code === 'NUR_TRAEGER' && await regelGespeichert(A_ORT) === null, `HTTP ${r.status} ${r.body.code ?? ''}`)
check('… und für ein Haus, das nicht ihres ist, bekommt sie dieselbe Absage — sie erfährt nicht, dass es das Haus gibt',
  (await stelle(leitung, { locationId: H1, regel: REGEL })).status === 403)
r = await stelle(fremd, { locationId: H1, regel: REGEL })
check('Die Leitung des fremden Trägers: 403 — und die Träger-Ebene eines Trägers für ein fremdes Haus: 404',
  r.status === 403 && (await stelle(traeger, { locationId: C_ORT, regel: REGEL })).status === 404
    && (await stelle(traeger, { locationId: 'gibt-es-nicht', regel: REGEL })).status === 404)
check('… und bis hierher ist für keines dieser Häuser eine Regel gespeichert',
  await regelGespeichert(H1) === null && await regelGespeichert(A_ORT) === null && await regelGespeichert(C_ORT) === null
    && await prisma.kitaStandort.count({ where: { locationId: 'gibt-es-nicht' } }) === 0)

r = await hole(leitung, '/api/kita/besetzung')
check('Die Standortleitung SIEHT die Regel ihres Hauses (noch keine) — nur ihres, und ohne das Recht zu ändern',
  r.status === 200 && r.body.darfAendern === false && r.body.haeuser?.length === 1 && r.body.haeuser[0].locationId === A_ORT
    && r.body.haeuser[0].regel === null, JSON.stringify(r.body.haeuser?.map(h => h.locationId)))
r = await hole(traeger, '/api/kita/besetzung')
check('GEGENPROBE: Die Träger-Ebene sieht alle Häuser, darf ändern — und bekommt die Grenzen der Tabelle mit',
  r.status === 200 && r.body.darfAendern === true && [H1, H2, A_ORT].every(id => r.body.haeuser?.some(h => h.locationId === id))
    && r.body.grenzen?.stufen === 6 && r.body.grenzen.kinder?.bis === 30)

// ══ 2. Die Regel ═══════════════════════════════════════════════════════════
console.log('\n=== 2. Die Regel: eine Tabelle, aus der sich rechnen lässt ===')
const UNBRAUCHBAR = [
  ['ohne Stufen', { stufen: [], mindestens: 1 }],
  ['die letzte Stufe mit Höchstalter', { stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 2 }, { bisUnterJahre: 6, kinderJeFachkraft: 4 }], mindestens: 1 }],
  ['absteigende Altersstufen', { stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 2 }, { bisUnterJahre: 2, kinderJeFachkraft: 3 }, { bisUnterJahre: null, kinderJeFachkraft: 4 }], mindestens: 1 }],
  ['0 Kinder je Fachkraft', { stufen: [{ bisUnterJahre: null, kinderJeFachkraft: 0 }], mindestens: 1 }],
  ['Kinder als Text', { stufen: [{ bisUnterJahre: null, kinderJeFachkraft: '4' }], mindestens: 1 }],
  ['drei Nachkommastellen', { stufen: [{ bisUnterJahre: null, kinderJeFachkraft: 3.755 }], mindestens: 1 }],
  ['mindestens 0', { stufen: [{ bisUnterJahre: null, kinderJeFachkraft: 4 }], mindestens: 0 }],
  ['sieben Stufen', { stufen: [1, 2, 3, 4, 5, 6].map(n => ({ bisUnterJahre: n, kinderJeFachkraft: 4 })).concat([{ bisUnterJahre: null, kinderJeFachkraft: 4 }]), mindestens: 1 }],
  ['ein Text statt einer Regel', 'fünf je Fachkraft'],
]
const absagen = []
for (const [, regel] of UNBRAUCHBAR) absagen.push((await stelle(traeger, { locationId: H1, regel })).status)
check(`Eine Regel, aus der sich nicht rechnen lässt, wird abgewiesen (400) — ${UNBRAUCHBAR.map(u => u[0]).join(', ')}`,
  absagen.every(s => s === 400), absagen.join(', '))
r = await stelle(traeger, { locationId: H1 })
check('Ein Rumpf OHNE „regel" ist kein Zurücknehmen: 400 — und gespeichert ist weiter nichts',
  r.status === 400 && await regelGespeichert(H1) === null, `HTTP ${r.status}`)

r = await stelle(traeger, { locationId: H1, regel: { ...REGEL, erfunden: 'kommt nicht an', stufen: REGEL.stufen.map(s => ({ ...s, auch: 'nicht' })) } })
const gespeichert = await regelGespeichert(H1)
check('Die Träger-Ebene stellt die Regel (200) — gespeichert ist genau die Tabelle, nichts Mitgeschicktes',
  r.status === 200 && JSON.stringify(r.body.regel) === JSON.stringify(REGEL)
    && gespeichert?.mindestens === 1 && gespeichert.stufen?.length === 2
    && gespeichert.stufen[0].bisUnterJahre === 3 && gespeichert.stufen[0].kinderJeFachkraft === 2
    && gespeichert.stufen[1].bisUnterJahre === null && gespeichert.stufen[1].kinderJeFachkraft === 4
    && !JSON.stringify(gespeichert).includes('erfunden') && !JSON.stringify(gespeichert).includes('auch'), `HTTP ${r.status}`)
check('… sie gilt für DIESES Haus: Das zweite Haus und das der Standortleitung haben weiter keine',
  await regelGespeichert(H2) === null && await regelGespeichert(A_ORT) === null)
const spur = await prisma.auditLog.findFirst({ where: { entityType: 'KitaBesetzung', entityId: H1, createdAt: { gte: START } }, orderBy: { createdAt: 'desc' } })
check('Die Änderung steht im Protokoll — mit dem Stand davor (keine Regel) und danach',
  !!spur && spur.details?.vorher === null && spur.details?.jetzt?.stufen?.length === 2 && spur.customerId === A)

// ══ 3. Der Bedarf einer Woche ══════════════════════════════════════════════
console.log(`\n=== 3. Der Bedarf der Woche ab ${de(MO)}: was vereinbart ist ===`)
const w = await bedarf(traeger, H1, MO)
check('Ohne „bis" kommen sieben Tage ab dem Montag — mit dem Haus, seinen vier Gruppen in ihrer Reihenfolge und der Regel',
  w.status === 200 && w.body.von === MO && w.body.bis === SO && w.body.tage?.length === 7 && w.body.locationId === H1
    && w.body.gruppen?.map(g => g.id).join() === [KRIPPE, ELEMENTAR, GEBURTSTAG, LEER].join()
    && JSON.stringify(w.body.regel) === JSON.stringify(REGEL) && w.body.darfEinstellen === true,
  `${w.body.von} – ${w.body.bis}, ${w.body.tage?.length} Tage`)

// Krippe, Montag: K1 07–15 · K2 08–14 · K3 08–12, alle unter 3 (je eine halbe Fachkraft).
//   07–08  K1         0,5 → 1
//   08–12  K1 K2 K3   1,5 → 2
//   12–14  K1 K2      1,0 → 1
//   14–15  K1         0,5 → 1
let g = gruppeIn(w, MO, KRIPPE)
check('Krippe, Montag: 3 Kinder, zur stärksten Zeit 3 zugleich, Bedarf 2 — von 07:00 bis 15:00',
  gleich(g, { erwartet: 3, abgemeldet: 0, ohneZeit: 0, ohneGeburtsdatum: 0, spitze: 3, bedarf: 2, von: '07:00', bis: '15:00' }), kurz(g))
check('… der Tag in Abschnitten: 07–08 ein Kind (1 Fachkraft), 08–12 drei (2), 12–14 zwei (1), 14–15 eines (1)',
  verlauf(g) === '07:00–08:00 1/1 · 08:00–12:00 3/2 · 12:00–14:00 2/1 · 14:00–15:00 1/1', verlauf(g))

// Krippe, Dienstag und Mittwoch: K2 ist abgemeldet.
//   07–08  K1      → 1 ·  08–12  K1 K3  1,0 → 1 ·  12–15  K1  → 1
for (const tag of [DI, MI]) {
  g = gruppeIn(w, tag, KRIPPE)
  check(`Krippe, ${tag === DI ? 'Dienstag' : 'Mittwoch'}: ein Kind ist abgemeldet — 2 erwartet, Bedarf 1 statt 2`,
    gleich(g, { erwartet: 2, abgemeldet: 1, spitze: 2, bedarf: 1 }) && verlauf(g) === '07:00–08:00 1/1 · 08:00–12:00 2/1 · 12:00–15:00 1/1',
    `${kurz(g)} · ${verlauf(g)}`)
}
// Krippe, Donnerstag: K2 ist wieder da, K3 kommt donnerstags nicht.
g = gruppeIn(w, DO, KRIPPE)
check('Krippe, Donnerstag: Die Abmeldung ist vorbei, und das Kind mit Zeiten nur für Montag bis Mittwoch wird NICHT erwartet — 2 Kinder, Bedarf 1',
  gleich(g, { erwartet: 2, abgemeldet: 0, spitze: 2, bedarf: 1 }) && verlauf(g) === '07:00–08:00 1/1 · 08:00–14:00 2/1 · 14:00–15:00 1/1',
  `${kurz(g)} · ${verlauf(g)}`)
// Krippe, Freitag: K1 ist in die Elementargruppe gewechselt.
g = gruppeIn(w, FR, KRIPPE)
check('Krippe, Freitag: Ein Kind ist seit heute in der anderen Gruppe — 1 Kind, von 08:00 bis 14:00',
  gleich(g, { erwartet: 1, spitze: 1, bedarf: 1, von: '08:00', bis: '14:00' }) && verlauf(g) === '08:00–14:00 1/1', `${kurz(g)} · ${verlauf(g)}`)

// Elementar, Montag bis Mittwoch: K4 08–16 (ein Viertel) · K5 ohne Zeit (ein Viertel) ·
// K6 09–13 ohne Geburtsdatum (eine halbe) · K8 08–12 (ein Viertel).
//   08–09  K4 K8 K5        0,75 → 1
//   09–12  K4 K8 K6 K5     1,25 → 2
//   12–13  K4 K6 K5        1,0  → 1
//   13–16  K4 K5           0,5  → 1
for (const [tag, wort] of [[MO, 'Montag'], [MI, 'Mittwoch']]) {
  g = gruppeIn(w, tag, ELEMENTAR)
  check(`Elementar, ${wort}: 4 Kinder, Bedarf 2 — eines ohne Betreuungszeit zählt den ganzen Tag, eines ohne Geburtsdatum nach der strengsten Stufe`,
    gleich(g, { erwartet: 4, ohneZeit: 1, ohneGeburtsdatum: 1, spitze: 4, bedarf: 2, von: '08:00', bis: '16:00' })
      && verlauf(g) === '08:00–09:00 3/1 · 09:00–12:00 4/2 · 12:00–13:00 3/1 · 13:00–16:00 2/1', `${kurz(g)} · ${verlauf(g)}`)
}
// Elementar, Donnerstag: K8s Vertrag endete am Mittwoch.
//   08–09  K4 K5  0,5 → 1 ·  09–13  K4 K6 K5  1,0 → 1 ·  13–16  K4 K5  0,5 → 1
g = gruppeIn(w, DO, ELEMENTAR)
check('Elementar, Donnerstag: Der Vertrag eines Kindes endete gestern (der letzte Tag zählte noch) — 3 Kinder, Bedarf 1',
  gleich(g, { erwartet: 3, spitze: 3, bedarf: 1 }) && verlauf(g) === '08:00–09:00 2/1 · 09:00–13:00 3/1 · 13:00–16:00 2/1', `${kurz(g)} · ${verlauf(g)}`)
// Elementar, Freitag: K1 (2 Jahre, 07–15) ist dazugekommen — eine halbe Fachkraft.
//   07–08  K1 K5          0,75 → 1
//   08–09  K1 K4 K5       1,0  → 1
//   09–13  K1 K4 K6 K5    1,5  → 2
//   13–15  K1 K4 K5       1,0  → 1
//   15–16  K4 K5          0,5  → 1
g = gruppeIn(w, FR, ELEMENTAR)
check('Elementar, Freitag: Das gewechselte Kind zählt hier — nach SEINER Altersstufe, nicht nach der der Gruppe: 4 Kinder, Bedarf 2, ab 07:00',
  gleich(g, { erwartet: 4, spitze: 4, bedarf: 2, von: '07:00', bis: '16:00' })
    && verlauf(g) === '07:00–08:00 2/1 · 08:00–09:00 3/1 · 09:00–13:00 4/2 · 13:00–15:00 3/1 · 15:00–16:00 2/1', `${kurz(g)} · ${verlauf(g)}`)

// Geburtstag: P1 (2) eine halbe, P4 (4) ein Viertel, P2 bis Mittwoch 2 (eine halbe), ab Donnerstag 3 (ein Viertel).
//   bis Mittwoch 1,25 → 2 ·  ab Donnerstag 1,0 → 1.   Keine Zeiten: alle zugleich, kein Verlauf.
check('Geburtstag, Mittwoch und Donnerstag: Das Kind, das am Donnerstag drei wird, zählt ab dem Tag zur älteren Stufe — Bedarf 2, dann 1',
  gleich(gruppeIn(w, MI, GEBURTSTAG), { erwartet: 3, ohneZeit: 3, bedarf: 2, von: null }) && gruppeIn(w, MI, GEBURTSTAG).verlauf.length === 0
    && gleich(gruppeIn(w, DO, GEBURTSTAG), { erwartet: 3, bedarf: 1 }), `${kurz(gruppeIn(w, MI, GEBURTSTAG))} → ${kurz(gruppeIn(w, DO, GEBURTSTAG))}`)
check('Die Gruppe ohne Kinder: an jedem Tag 0 erwartet, Bedarf 0',
  WOCHE.every(tag => gleich(gruppeIn(w, tag, LEER), { erwartet: 0, bedarf: 0, spitze: 0 })))
check('Das Kind ohne Gruppe steht in keinem Bedarf — und ist an jedem Wochentag als „ohne Gruppe" gezählt',
  WOCHE.every(tag => tagIn(w, tag).ohneGruppe === 1), WOCHE.map(tag => tagIn(w, tag).ohneGruppe).join(', '))
check('Das Haus je Tag: 10, 9, 9, 8, 8 Kinder — Bedarf 6, 5, 5, 3, 4',
  WOCHE.map(tag => tagIn(w, tag).haus.erwartet).join() === '10,9,9,8,8' && WOCHE.map(tag => tagIn(w, tag).haus.bedarf).join() === '6,5,5,3,4',
  `${WOCHE.map(tag => tagIn(w, tag).haus.erwartet).join()} · ${WOCHE.map(tag => tagIn(w, tag).haus.bedarf).join()}`)
check('Am Wochenende wird niemand erwartet — auch nicht die Kinder ohne eingetragene Betreuungszeit',
  [SA, SO].every(tag => tagIn(w, tag).haus.erwartet === 0 && tagIn(w, tag).haus.bedarf === 0 && tagIn(w, tag).ohneGruppe === 0))
check('In der Antwort steht KEIN Kind: kein Name, keine Kennung',
  ![NAME, ...VORNAMEN, k1.id, k5.id, p2.id].some(wort => JSON.stringify(w.body).includes(wort)))

// ══ 4. Gebraucht gegen eingeteilt ══════════════════════════════════════════
console.log('\n=== 4. Gebraucht gegen eingeteilt: der Dienstplan daneben ===')
check('Solange niemand eingeteilt ist, fehlt jeder Gruppe, was sie zur stärksten Zeit braucht: Montag 2, 2 und 2 — im Haus 6',
  [KRIPPE, ELEMENTAR, GEBURTSTAG].every(id => gleich(gruppeIn(w, MO, id), { eingeteilt: 0, fehlt: 2 }))
    && gleich(gruppeIn(w, MO, LEER), { eingeteilt: 0, fehlt: 0 }) && tagIn(w, MO).haus.fehlt === 6)
check('… und die Antwort sagt dazu: Für keinen Tag der Woche gibt es schon einen Dienstplan',
  w.body.tage.every(t => t.geplant === false))

const dienst = (employeeId, shiftId, date, mehr = {}) => prisma.scheduleEntry.create({
  data: { employeeId, shiftId, date, locationId: H1, status: 'planned', ...mehr },
})
// Montag:
//   E1  Früh 07–13 UND Spät 10–16, ohne Gruppe am Eintrag → Stammgruppe Krippe (über die Kennung)
//   E2  Spät 10–16, am Eintrag: Krippe         → die Gruppe am Eintrag geht vor der Stammgruppe (Elementar)
//   E3  Früh 07–13, am Eintrag: Elementar (über den NAMEN)
//   E3  abgesagter Eintrag in der Krippe       → zählt nicht
await dienst(E1, FRUEH, MO)
await dienst(E1, SPAET, MO)                       // derselbe Mensch noch einmal: zählt als EINER
await dienst(E2, SPAET, MO, { gruppe: KRIPPE })
await dienst(E3, FRUEH, MO, { gruppe: NAME_ELEMENTAR })
await dienst(E3, SPAET, MO, { gruppe: KRIPPE, status: 'cancelled' })
// Dienstag: E1 mit EIGENEN Zeiten am Eintrag (06:00–15:30), sie gehen der Schicht vor.
await dienst(E1, FRUEH, DI, { startTime: '06:00', endTime: '15:30' })
// Ein Eintrag desselben Menschen im ANDEREN Haus zählt hier nicht.
await prisma.scheduleEntry.create({ data: { employeeId: E2, shiftId: ZWEI, date: DI, locationId: H2, status: 'planned', gruppe: KRIPPE } })
// Mittwoch: Alle drei stehen im Plan — E1 in der Krippe, E2 und E3 in der Elementargruppe.
//   E2 hat GENEHMIGTEN Urlaub, E3 ist krank gemeldet → beide zählen nicht.
//   E1 hat Urlaub nur BEANTRAGT → zählt weiter.
await dienst(E1, FRUEH, MI); await dienst(E2, FRUEH, MI); await dienst(E3, FRUEH, MI, { gruppe: ELEMENTAR })
const urlaub = (employeeId, status) => prisma.vacationRequest.create({
  data: { employeeId, employeeName: 'Prüf Kraft', locationId: H1, locationName: 'Prüfhaus Bedarf', startDate: DI, endDate: MI, days: 2, status, submittedAt: new Date().toISOString() },
})
await urlaub(E2, 'approved')
await urlaub(E1, 'pending')
// Der Urlaub von E2 reicht von Dienstag bis Mittwoch — am Dienstag steht E2 nur im ANDEREN Haus im Plan.
await prisma.absence.create({
  data: { employeeId: E3, employeeName: 'Prüf Kraft Drei', locationId: H1, type: 'sick', startDate: MI, endDate: MI, days: 1, submittedAt: new Date().toISOString() },
})
// Donnerstag: nur ein ABGESAGTER Eintrag — das ist kein Dienstplan.
await dienst(E3, SPAET, DO, { status: 'cancelled' })
// Freitag: E3 arbeitet, steht aber in keiner Gruppe (keine am Eintrag, keine Stammgruppe).
await dienst(E3, FRUEH, FR)

const v = await bedarf(traeger, H1, MO)
// Krippe, Montag: gebraucht 07–08 1 · 08–12 2 · 12–14 1 · 14–15 1.
//   E1 07–13 und 10–16, E2 10–16 → von 08 bis 10 steht nur E1 da: 2 gebraucht, 1 eingeteilt.
//   Zwei Einträge von E1 sind EIN Mensch: eingeteilt 2, nicht 3.
g = gruppeIn(v, MO, KRIPPE)
check('Krippe, Montag: zwei Menschen eingeteilt (einer davon mit zwei Einträgen), am Tag fehlt niemand — aber von 08:00 bis 10:00 steht nur eine von zwei da',
  gleich(g, { eingeteilt: 2, fehlt: 0 }) && JSON.stringify(g.luecken) === JSON.stringify([{ von: '08:00', bis: '10:00', bedarf: 2, eingeteilt: 1 }]),
  `eingeteilt ${g?.eingeteilt}, fehlt ${g?.fehlt}, ${JSON.stringify(g?.luecken)}`)
// Elementar, Montag: gebraucht 08–09 1 · 09–12 2 · 12–13 1 · 13–16 1.   E3 07–13.
g = gruppeIn(v, MO, ELEMENTAR)
check('Elementar, Montag: eine eingeteilt, es fehlt eine — von 09:00 bis 12:00 eine zu wenig, ab 13:00 niemand mehr',
  gleich(g, { eingeteilt: 1, fehlt: 1 }) && JSON.stringify(g.luecken) === JSON.stringify([
    { von: '09:00', bis: '12:00', bedarf: 2, eingeteilt: 1 }, { von: '13:00', bis: '16:00', bedarf: 1, eingeteilt: 0 },
  ]), `eingeteilt ${g?.eingeteilt}, fehlt ${g?.fehlt}, ${JSON.stringify(g?.luecken)}`)
check('… der abgesagte Eintrag zählt nicht (sonst stünden in der Krippe drei), und im Haus sind es drei Eingeteilte, es fehlen 1 + 2',
  gruppeIn(v, MO, KRIPPE).eingeteilt === 2 && tagIn(v, MO).haus.eingeteilt === 3 && tagIn(v, MO).haus.fehlt === 3
    && gleich(gruppeIn(v, MO, GEBURTSTAG), { eingeteilt: 0, fehlt: 2 }) && gruppeIn(v, MO, GEBURTSTAG).luecken.length === 0)
g = gruppeIn(v, DI, KRIPPE)
check('Krippe, Dienstag: Die Zeiten am Eintrag (06:00–15:30) gehen der Schicht (07–13) vor — der ganze Tag ist gedeckt, keine Lücke',
  gleich(g, { eingeteilt: 1, fehlt: 0 }) && g.luecken.length === 0, `eingeteilt ${g?.eingeteilt}, ${JSON.stringify(g?.luecken)}`)
check('GEGENPROBE: Der Eintrag im anderen Haus zählt hier nicht — am Dienstag steht in der Krippe einer, nicht zwei',
  gruppeIn(v, DI, KRIPPE).eingeteilt === 1 && gruppeIn(v, DI, ELEMENTAR).eingeteilt === 0)
check('Mittwoch — wer abwesend gemeldet ist, zählt nicht, auch wenn sein Dienst im Plan steht: Mit genehmigtem Urlaub und Krankmeldung steht in der Elementargruppe niemand (fehlt 2)',
  gleich(gruppeIn(v, MI, ELEMENTAR), { eingeteilt: 0, fehlt: 2 }), `eingeteilt ${gruppeIn(v, MI, ELEMENTAR)?.eingeteilt}, fehlt ${gruppeIn(v, MI, ELEMENTAR)?.fehlt}`)
check('GEGENPROBE: Ein nur BEANTRAGTER Urlaub nimmt niemanden aus dem Plan — in der Krippe steht am Mittwoch eine',
  gleich(gruppeIn(v, MI, KRIPPE), { eingeteilt: 1, fehlt: 0 }), `eingeteilt ${gruppeIn(v, MI, KRIPPE)?.eingeteilt}`)
check('„Geplant" je Tag: Montag bis Mittwoch ja (am Mittwoch gibt es einen Plan, auch wenn zwei fehlen); Donnerstag nein (nur ein abgesagter Eintrag); Freitag ja — obwohl dort niemand in einer Gruppe steht',
  [MO, DI, MI, DO, FR].map(tag => tagIn(v, tag).geplant).join() === 'true,true,true,false,true'
    && [KRIPPE, ELEMENTAR, GEBURTSTAG].every(id => gruppeIn(v, FR, id).eingeteilt === 0),
  [MO, DI, MI, DO, FR].map(tag => tagIn(v, tag).geplant).join())

// ══ 5. Unterwegs, Feiertag, ohne Regel, der Zeitraum ═══════════════════════
console.log('\n=== 5. Unterwegs, Feiertag, ohne Regel — und der Zeitraum ===')
await prisma.planningUnit.update({ where: { id: ELEMENTAR }, data: { unterwegsVon: DO, unterwegsBis: FR, unterwegsGrund: 'Gruppenfahrt' } })
const u = await bedarf(traeger, H1, MO)
check('Eine Gruppe, die unterwegs ist, hat keine Lücke: Donnerstag und Freitag „unterwegs", fehlt 0 — erwartet werden die Kinder trotzdem',
  [DO, FR].every(tag => gleich(gruppeIn(u, tag, ELEMENTAR), { unterwegs: true, fehlt: 0, eingeteilt: 0 }) && gruppeIn(u, tag, ELEMENTAR).luecken.length === 0)
    && gruppeIn(u, DO, ELEMENTAR).erwartet === 3 && gruppeIn(u, FR, ELEMENTAR).bedarf === 2)
check('GEGENPROBE: Am Mittwoch ist sie nicht unterwegs — da fehlen ihr zwei',
  gleich(gruppeIn(u, MI, ELEMENTAR), { unterwegs: false, fehlt: 2 }))
await prisma.planningUnit.update({ where: { id: ELEMENTAR }, data: { unterwegsVon: null, unterwegsBis: null, unterwegsGrund: null } })

// Der nächste 1. Mai — ein Feiertag in jedem Land, in jedem Jahr.
const jahr = Number(heute.slice(0, 4))
const MAI = `${jahr}-05-01` > heute ? `${jahr}-05-01` : `${jahr + 1}-05-01`
r = await bedarf(traeger, H1, tagPlus(MAI, -1), tagPlus(MAI, 1))
check(`Am Feiertag (${de(MAI)}) wird niemand erwartet: Der Tag heißt „Tag der Arbeit" und hat keine Gruppen`,
  r.status === 200 && tagIn(r, MAI)?.geschlossen === 'Tag der Arbeit' && tagIn(r, MAI).gruppen.length === 0 && tagIn(r, MAI).haus.bedarf === 0,
  JSON.stringify(tagIn(r, MAI)?.geschlossen))
check('GEGENPROBE: Der Tag davor und der danach sind keine Feiertage und haben ihre vier Gruppen',
  [tagPlus(MAI, -1), tagPlus(MAI, 1)].every(tag => tagIn(r, tag)?.geschlossen === null && tagIn(r, tag).gruppen.length === 4))

// Eine Schließzeit des Hauses: Donnerstag der Prüfwoche, nur im ersten Haus.
await prisma.closurePeriod.create({ data: { locationId: H1, name: 'Betriebsferien', startDate: DO, endDate: DO, createdBy: 'ae-pruefung' } })
// … und das ZWEITE Haus schließt am Freitag. Das geht das erste nichts an.
await prisma.closurePeriod.create({ data: { locationId: H2, name: 'Schließtag Haus Zwei', startDate: FR, endDate: FR, createdBy: 'ae-pruefung' } })
r = await bedarf(traeger, H1, MO)
check('In einer Schließzeit des Hauses wird niemand erwartet: Der Donnerstag heißt „Schließzeit: Betriebsferien" und hat keine Gruppen — obwohl dort Kinder Verträge und Zeiten haben',
  tagIn(r, DO)?.geschlossen === 'Schließzeit: Betriebsferien' && tagIn(r, DO).gruppen.length === 0 && tagIn(r, DO).haus.erwartet === 0,
  JSON.stringify(tagIn(r, DO)?.geschlossen))
check('GEGENPROBE: Mittwoch und Freitag derselben Woche sind offen (am Freitag schließt nur das ANDERE Haus) — und am Donnerstag der Woche danach ist die Schließzeit vorbei',
  tagIn(r, MI).geschlossen === null && tagIn(r, FR).geschlossen === null && tagIn(r, FR).haus.erwartet === 8
    && tagIn(await bedarf(traeger, H1, tagPlus(MO, 7)), tagPlus(DO, 7)).geschlossen === null)
await prisma.closurePeriod.deleteMany({ where: { locationId: { in: [H1, H2] } } })

r = await bedarf(traeger, H2, MO)
check('Ein Haus OHNE Regel: Es kommt „keine Regel" und eine leere Liste — kein Bedarf von 0, obwohl dort ein Kind ist',
  r.status === 200 && r.body.regel === null && Array.isArray(r.body.tage) && r.body.tage.length === 0 && r.body.gruppen?.[0]?.id === GX)
r = await bedarf(traeger, H1)
const montagDieserWoche = tagPlus(heute, 1 - wochentag(heute))
check('Ohne Angabe: die laufende Woche, ab Montag',
  r.status === 200 && r.body.von === montagDieserWoche && r.body.bis === tagPlus(montagDieserWoche, 6) && r.body.heute === heute,
  `${r.body.von} – ${r.body.bis}`)
const falsch = []
for (const [von, bis] of [['2026-02-30', undefined], ['gestern', undefined], [MO, 'morgen'], [FR, MO], [MO, tagPlus(MO, 42)]]) {
  falsch.push((await bedarf(traeger, H1, von, bis)).status)
}
check('Ein Tag, den es nicht gibt, ein Ende vor dem Anfang und mehr als 42 Tage: 400',
  falsch.every(s => s === 400), falsch.join(', '))
check('GEGENPROBE: Genau 42 Tage gehen', (await bedarf(traeger, H1, MO, tagPlus(MO, 41))).status === 200)

console.log('\n=== 5b. Wer den Bedarf eines Hauses sieht ===')
check('Die Standortleitung eines ANDEREN Hauses und die Leitung des fremden Trägers: Für sie gibt es dieses Haus nicht (404)',
  (await bedarf(leitung, H1, MO)).status === 404 && (await bedarf(fremd, H1, MO)).status === 404)
r = await bedarf(leitung, undefined, MO)
check('GEGENPROBE: Ihr EIGENES Haus sieht die Standortleitung — ohne das Recht, die Regel einzustellen',
  r.status === 200 && r.body.locationId === A_ORT && r.body.darfEinstellen === false && r.body.standorte?.length === 1)

console.log('\n=== 5c. „Mindestens" ===')
r = await stelle(traeger, { locationId: H1, regel: { ...REGEL, mindestens: 2 } })
const m2 = await bedarf(traeger, H1, MO)
check('Mit „mindestens 2" braucht die Krippe am Freitag zwei, obwohl nur EIN Kind da ist — die Gruppe ohne Kinder braucht weiter niemanden',
  r.status === 200 && gleich(gruppeIn(m2, FR, KRIPPE), { erwartet: 1, bedarf: 2 }) && gruppeIn(m2, FR, LEER).bedarf === 0
    && verlauf(gruppeIn(m2, FR, KRIPPE)) === '08:00–14:00 1/2', `${kurz(gruppeIn(m2, FR, KRIPPE))} · ${verlauf(gruppeIn(m2, FR, KRIPPE))}`)
r = await stelle(traeger, { locationId: H1, regel: REGEL })
check('GEGENPROBE: Mit „mindestens 1" ist es wieder eine', r.status === 200 && gruppeIn(await bedarf(traeger, H1, MO), FR, KRIPPE).bedarf === 1)

// ══ 6. Zurücknehmen und der Schalter ═══════════════════════════════════════
console.log('\n=== 6. Zurücknehmen — und ohne Edition ist auch das zu ===')
await schalte(A, false)
check('Edition aus: lesen, stellen und der Bedarf antworten mit 403',
  (await hole(traeger, '/api/kita/besetzung')).status === 403 && (await stelle(traeger, { locationId: H1, regel: null })).status === 403
    && (await bedarf(traeger, H1, MO)).status === 403)
check('Die Regel liegt unverändert da — abschalten ist nicht zurücknehmen', (await regelGespeichert(H1))?.stufen?.length === 2)
await schalte(A, true)
check('GEGENPROBE: Wieder an, rechnet das Haus wie zuvor', gruppeIn(await bedarf(traeger, H1, MO), MO, KRIPPE)?.bedarf === 2)

r = await stelle(traeger, { locationId: H1, regel: null })
check('„regel: null" nimmt die Regel zurück (200) — danach gibt es für das Haus keinen Bedarf mehr, und es steht im Protokoll',
  r.status === 200 && r.body.regel === null && await regelGespeichert(H1) === null
    && (await bedarf(traeger, H1, MO)).body.regel === null && (await bedarf(traeger, H1, MO)).body.tage.length === 0
    && await prisma.auditLog.count({ where: { entityType: 'KitaBesetzung', entityId: H1, createdAt: { gte: START } } }) === 4)

// ══ Aufräumen ══════════════════════════════════════════════════════════════
await endzustand()
check('Am Ende ist die Edition bei beiden Kunden aus und nichts von dieser Prüfung mehr da',
  (await prisma.customer.count({ where: { id: { in: [A, C] }, kitaEdition: true } })) === 0
    && await prisma.kind.count({ where: { nachname: NAME } }) === 0
    && await prisma.location.count({ where: { id: { in: [H1, H2] } } }) === 0
    && await prisma.kitaStandort.count({ where: { locationId: { in: [H1, H2] } } }) === 0
    && await regelGespeichert(A_ORT) === null && await regelGespeichert(C_ORT) === null
    && await prisma.scheduleEntry.count({ where: { employeeId: { in: [E1, E2, E3] } } }) === 0
    && await prisma.shift.count({ where: { id: { in: [FRUEH, SPAET, ZWEI] } } }) === 0
    && await prisma.employee.count({ where: { id: { in: [E1, E2, E3, F1] } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

await prisma.$disconnect()
process.exit(bilanz() > 0 ? 1 : 0)
