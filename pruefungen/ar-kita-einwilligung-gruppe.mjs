// §369 Kita-Edition, Stufe 8: Die Gruppe sieht, ob eingewilligt ist.
//
// Die Leitung fragt die Eltern („Fotos im Gruppenraum", §366–§368). Bis §369
// stand das Ergebnis nur bei der Leitung. Damit es etwas bewirkt, muss es dort
// ankommen, wo fotografiert wird: Die Leitung gibt ein Thema für die Gruppe
// frei, und die Fachkraft sieht in ihrer Tagesliste je Kind Ja oder Nein.
//
// WAS HIER BEWIESEN WIRD
//
//   - Der Zugang ist der zur Tagesliste — Dienst heute, eingestempelt —, aber
//     OHNE den Notausgang: Im selben Augenblick, in dem der Notausgang die
//     Liste öffnet, bleibt der Stand der Einwilligungen zu.
//   - Was ankommt, ist je Kind und Thema EIN Bit. Die Antwort nennt keine
//     Eltern, kein Konto, kein Datum; ihre Felder werden abgezählt.
//   - Nur Themen, die die Leitung freigegeben hat, nur offene, nur die des
//     Hauses; nur die Kinder, die HEUTE in dieser Gruppe sind.
//   - Der Stand folgt den Antworten sofort — mit derselben Regel wie bei der
//     Leitung (ein Nein genügt; nur wer heute sorgeberechtigt ist, zählt).
//   - Jedes Öffnen steht im Zugriffsprotokoll, mit der Gruppe. Die Tagesliste
//     sagt nur, OB es etwas zu sehen gibt, und hält dafür nichts fest. Gibt es
//     nichts zu sehen, wird nichts festgehalten.
//   - Die Freigabe lässt sich auch nach der ersten Antwort geben und nehmen;
//     an den Antworten ändert das nichts. Bei einem beendeten Thema nicht.
//   - Eltern erfahren in ihrer Schnittstelle, ob die Gruppe es sieht.
//   - Häuser und Träger sind getrennt; fremd und unbekannt sehen gleich aus.
//
// WAS HIER NICHT BEWIESEN WERDEN KANN: dass das Fenster in der App bei jedem
// Öffnen neu lädt und nichts Altes stehen lässt (das zeigt nur der Bildschirm —
// `browser/kita-gruppe-einwilligungen`; am Quelltext hält es
// `kita-einwilligung.test.ts` fest). Und das Zeitfenster um den Dienst (eine
// halbe Stunde davor und danach): Es ist dieselbe Funktion wie bei der Liste
// (`gruppenzugang`), dort bewiesen in `aa-kita-edition`, Abschnitt 7.
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const C = 'seed-kunde-kita'
const H1 = 'ar-pruef-haus-eins', H2 = 'ar-pruef-haus-zwei'
const HAEUSER = [H1, H2]
const G1 = 'ar-pruef-gruppe-eins', G2 = 'ar-pruef-gruppe-zwei', GX = 'ar-pruef-gruppe-haus-zwei'
const GRUPPEN = [G1, G2, GX]
const F1 = 'ar-pruef-kraft-eins'
const SCHICHT = 'ar-pruef-schicht'
const MARKE = 'ar-pruefung'
const NACHNAME = 'Gruppenblickkind'
const MAIL = {
  leitung: 'ar-leitung@pruefung.test', leitung2: 'ar-leitung2@pruefung.test', f1: 'ar-f1@pruefung.test',
  e1: 'ar-eltern1@pruefung.test', e2: 'ar-eltern2@pruefung.test', e3: 'ar-eltern3@pruefung.test',
}
const KENNWORT = 'Test1234!'
const T_FOTOS = 'Gruppenthema Fotos im Gruppenraum', T_AUSFLUG = 'Gruppenthema Ausflug', T_CREME = 'Gruppenthema Sonnencreme'
const T_HAUS2 = 'Gruppenthema im Haus zwei'
const TEXT = 'Wir hängen Fotos der Kinder im Gruppenraum auf.\n\nNur im Haus, nie im Netz.'
const MUTTER = 'Gruppenblick Mutter Anna', VATER = 'Gruppenblick Vater Anna', MUTTER3 = 'Gruppenblick Mutter Cleo'

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const zeig = antwort => `HTTP ${antwort.status} ${JSON.stringify(antwort.body).slice(0, 260)}`
const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => {
  const x = ((m % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
/** Ein Dienst, in dessen Zeit „jetzt" liegt — wie in `aa-kita-edition`. */
const dienstUmJetzt = jetzt => {
  const j = min(jetzt)
  return { startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120) }
}

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { OR: [{ locationId: { in: HAEUSER } }, { customerId: A, nachname: NACHNAME }] }, select: { id: true },
  })).map(k => k.id)
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  const themen = (await prisma.kitaEinwilligungsthema.findMany({ where: { locationId: { in: HAEUSER } }, select: { id: true } })).map(t => t.id)
  // Erst die Antworten (an ihnen hängen Kind UND Thema), dann die Themen.
  await prisma.kindEinwilligung.deleteMany({ where: { OR: [{ kindId: { in: ids } }, { themaId: { in: themen } }] } })
  await prisma.kitaEinwilligungsthema.deleteMany({ where: { id: { in: themen } } })
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.timeLog.deleteMany({ where: { employeeId: F1 } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: F1 } })
  await prisma.shift.deleteMany({ where: { id: SCHICHT } })
  await prisma.kitaZugriff.deleteMany({ where: { OR: [{ unitId: { in: GRUPPEN } }, { userId: { in: konten } }] } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: GRUPPEN } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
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

// ── Eigene Ausgangslage ─────────────────────────────────────────────────────
await wegraeumen()
await prisma.customer.updateMany({ where: { id: { in: [A, C] } }, data: { kitaEdition: false } })
const hash = await bcrypt.hash(KENNWORT, 4)
for (const [id, name] of [[H1, 'Prüfhaus Gruppenblick'], [H2, 'Prüfhaus Gruppenblick Zwei']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 19', city: 'Berlin', state: 'BE', adminId: MARKE },
  })
}
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Blickgruppe Bären', type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: G2, locationId: H1, name: 'Blickgruppe Igel', type: 'gruppe', sortOrder: 2 } })
await prisma.planningUnit.create({ data: { id: GX, locationId: H2, name: 'Blickgruppe Haus Zwei', type: 'gruppe', sortOrder: 1 } })
await prisma.shift.create({
  data: { id: SCHICHT, name: 'Prüfdienst Gruppenblick', type: 'frueh', startTime: '06:00', endTime: '14:00', color: '#0f766e', bgColor: '#ccfbf1', locationId: H1 },
})
await prisma.employee.create({
  data: { id: F1, name: 'Gruppenblick Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
})
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Gruppenblick Leitung Haus Eins', 'admin', { locationId: H1 })
const uLeitung2 = await konto(MAIL.leitung2, 'Gruppenblick Leitung Haus Zwei', 'admin', { locationId: H2 })
const uF1 = await konto(MAIL.f1, 'Gruppenblick Fachkraft', 'employee', { employeeId: F1, locationId: H1 })

const okun = await login('okun@okun.de')
const fremd = await login('leitung@kita-sonnenschein.de')
const leitung = await login(MAIL.leitung)
const leitung2 = await login(MAIL.leitung2)
const f1 = await login(MAIL.f1)
const schalte = (customerId, aktiv) => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId, aktiv })
for (const kunde of [A, C]) await schalte(kunde, true)

let r
console.log('=== 0. Ausgangslage ===')
const uebersicht0 = await hole(leitung, '/api/kita/uebersicht')
const heute = uebersicht0.body.tag, jetzt = uebersicht0.body.jetzt
check('Die Edition ist an, der Server nennt Tag und Uhrzeit des Betriebs',
  /^\d{4}-\d{2}-\d{2}$/.test(heute ?? '') && /^\d{2}:\d{2}$/.test(jetzt ?? ''), `${heute} ${jetzt}`)
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung', await tageslaufAbwarten(prisma, A, heute))

// Erst NACH dem täglichen Lauf: Er räumt Eltern-Konten ohne Kind weg.
const eltern = {}
for (const n of [1, 2, 3]) eltern[n] = await konto(MAIL[`e${n}`], `Gruppenblick Eltern ${n}`, 'sorgeberechtigt')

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
 *   Bodo  G1  Mutter (Eltern 3) — zu ihm antwortet sie nie
 *   Cleo  G1  Mutter (Eltern 3)
 *   Lea   G1  niemand eingetragen; ihr letzter Tag ist HEUTE → steht noch in der Liste
 *   Jana  G1  Betreuung gestern beendet                     → steht in keiner Liste
 *   Dora  G2  Mutter (Eltern 1) — dieselbe Mutter, die andere Gruppe
 *   Hugo  Haus zwei
 */
const anna = await kind('Anna', H1, G1), bodo = await kind('Bodo', H1, G1), cleo = await kind('Cleo', H1, G1)
const lea = await kind('Lea', H1, G1, { betreuungBis: T(0) }), jana = await kind('Jana', H1, G1)
const dora = await kind('Dora', H1, G2), hugo = await kind('Hugo', H2, GX)

// Ein Kontakt entsteht über die Schnittstelle (der Name liegt verschlüsselt); das Konto dahinter stellt die
// Prüfung danach in der Datenbank her — so, wie es nach einer angenommenen Einladung dastünde.
const kontakt = async (wer, kindId, name, userId) => {
  const k = await sende(wer, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis: 'Mutter', sorgeberechtigt: true })
  if (k.status !== 201 && k.status !== 200) throw new Error(`Kontakt für ${name}: ${zeig(k)}`)
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
  return k.body.kontakt.id
}
await kontakt(leitung, anna, MUTTER, eltern[1].id)
await kontakt(leitung, anna, VATER, eltern[2].id)
await kontakt(leitung, dora, MUTTER, eltern[1].id)
await kontakt(leitung, bodo, MUTTER3, eltern[3].id)
const kCleo = await kontakt(leitung, cleo, MUTTER3, eltern[3].id)
await kontakt(leitung, jana, 'Gruppenblick Mutter Jana', eltern[3].id)
await prisma.kind.update({ where: { id: jana }, data: { betreuungBis: T(-1) } })

const e1 = await login(MAIL.e1), e2 = await login(MAIL.e2), e3 = await login(MAIL.e3)

const ALLE = [anna, bodo, cleo, lea, jana, dora, hugo]
const KONTEN = [uLeitung.id, uLeitung2.id, uF1.id, eltern[1].id, eltern[2].id, eltern[3].id]
const themaNeu = (wer, locationId, titel, mehr = {}) =>
  sende(wer, '/api/kita/einwilligungen', 'POST', { locationId, titel, text: TEXT, ...mehr })
const aendere = (wer, id, daten) => sende(wer, `/api/kita/einwilligungen/${id}`, 'PATCH', daten)
const thema = id => prisma.kitaEinwilligungsthema.findUnique({ where: { id } })
/** Was Eltern zu EINEM Kind und EINEM Thema sehen — oder null, wenn es dort nicht steht. */
const sicht = async (wer, kindId, themaId) =>
  (await hole(wer, '/api/eltern/einwilligungen')).body.kinder?.find(k => k.kindId === kindId)?.themen.find(t => t.themaId === themaId) ?? null
/** Einwilligen wie die Seite: erst lesen, dann mit der gelesenen Fassung antworten. */
const ja = async (wer, kindId, themaId, name) =>
  sende(wer, '/api/eltern/einwilligungen', 'POST', { kindId, themaId, antwort: 'ja', name, passwort: KENNWORT, fassung: (await sicht(wer, kindId, themaId))?.fassung })
const nein = (wer, kindId, themaId) => sende(wer, '/api/eltern/einwilligungen', 'POST', { kindId, themaId, antwort: 'nein' })

/** Die neue Schnittstelle und die Tagesliste. */
const stand = (wer, zusatz = '') => hole(wer, `/api/kita/gruppe/einwilligungen${zusatz}`)
const liste = (wer, zusatz = '') => hole(wer, `/api/kita/gruppe${zusatz}`)
/** Wie oft dieses Konto den Stand geöffnet hat — laut Zugriffsprotokoll. Das Festhalten wartet der Server ab, bevor er antwortet. */
const geoeffnet = userId => prisma.kitaZugriff.count({ where: { userId, art: 'einwilligungsstand' } })
/**
 * Der Stand als eine Zeile: „Fotos im Gruppenraum: Anna+ Bodo- Cleo- Lea- | Ausflug: …" — die Themen in der
 * Reihenfolge der Antwort, die Kinder nach Vornamen (wer wo steht, ist nicht Sache dieser Prüfung).
 */
const bild = antwort => (antwort.body.themen ?? []).map(t => `${String(t.titel).replace('Gruppenthema ', '')}: ${
  [...t.kinder].sort((a, b) => (a.vorname < b.vorname ? -1 : 1)).map(k => `${k.vorname}${k.eingewilligt === true ? '+' : k.eingewilligt === false ? '-' : '?'}`).join(' ')}`).join(' | ')

check('(Ausgangslage) Kein Thema in den Häusern dieser Prüfung, keine Antwort für ihre Kinder, kein Dienst, kein Stempel — und niemand hat einen Stand geöffnet',
  await prisma.kitaEinwilligungsthema.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kindEinwilligung.count({ where: { kindId: { in: ALLE } } }) === 0
    && await prisma.scheduleEntry.count({ where: { employeeId: F1 } }) === 0
    && await prisma.timeLog.count({ where: { employeeId: F1 } }) === 0
    && await prisma.kitaZugriff.count({ where: { art: 'einwilligungsstand', userId: { in: KONTEN } } }) === 0
    && [leitung, leitung2, f1, e1, e2, e3, fremd].every(Boolean))

// ══ 1. Ohne freigegebenes Thema ════════════════════════════════════════════
console.log('\n=== 1. Ohne freigegebenes Thema gibt es nichts zu sehen ===')
r = await themaNeu(leitung, H1, T_CREME)
const tCreme = r.body.id
check('Die Leitung legt ein Thema an, OHNE es für die Gruppe freizugeben', r.status === 201 && (await thema(tCreme))?.fuerGruppe === false, zeig(r))
r = await ja(e1, anna, tCreme, MUTTER)
check('Annas Mutter willigt dazu ein', r.status === 201 && r.body.stand === 'ja', zeig(r))
r = await liste(leitung, `?unitId=${G1}`)
check('Die Tagesliste sagt: Zu Einwilligungen gibt es für die Gruppe nichts zu sehen',
  r.status === 200 && r.body.mitEinwilligungen === false, `HTTP ${r.status} mitEinwilligungen=${r.body.mitEinwilligungen}`)
r = await stand(leitung, `?unitId=${G1}`)
check('Die Schnittstelle antwortet der Leitung mit der Gruppe und KEINEM Thema — obwohl es ein Thema mit einem Ja gibt',
  r.status === 200 && r.body.gruppe?.id === G1 && r.body.gruppe?.name === 'Blickgruppe Bären' && Array.isArray(r.body.themen) && r.body.themen.length === 0, zeig(r))
check('Wo es nichts zu sehen gab, steht nichts im Zugriffsprotokoll', await geoeffnet(uLeitung.id) === 0, `${await geoeffnet(uLeitung.id)}`)

// ══ 2. Die Leitung gibt Themen frei ════════════════════════════════════════
console.log('\n=== 2. Die Leitung gibt Themen frei ===')
r = await themaNeu(leitung, H1, T_FOTOS, { fuerGruppe: true })
const tFotos = r.body.id
check('Ein Thema lässt sich gleich beim Anlegen für die Gruppe freigeben', r.status === 201 && (await thema(tFotos))?.fuerGruppe === true, zeig(r))
r = await themaNeu(leitung, H1, T_AUSFLUG, { fuerGruppe: true })
const tAusflug = r.body.id
r = await themaNeu(leitung2, H2, T_HAUS2, { fuerGruppe: true })
const tHaus2 = r.body.id
check('(Ausgangslage) Zwei freigegebene Themen im Haus eins, eines im Haus zwei',
  (await thema(tAusflug))?.fuerGruppe === true && (await thema(tHaus2))?.fuerGruppe === true && (await thema(tHaus2))?.locationId === H2)
r = await liste(leitung, `?unitId=${G1}`)
check('Jetzt sagt die Tagesliste: Es gibt etwas zu sehen — mehr sagt sie dazu nicht',
  r.status === 200 && r.body.mitEinwilligungen === true && !JSON.stringify(r.body).includes('Gruppenthema'), `mitEinwilligungen=${r.body.mitEinwilligungen}`)
check('Die Tagesliste zu laden gilt nicht als „Stand geöffnet"', await geoeffnet(uLeitung.id) === 0, `${await geoeffnet(uLeitung.id)}`)

r = await stand(leitung, `?unitId=${G1}`)
const erste = r
check('Die Leitung sieht für die Gruppe die zwei freigegebenen Themen ihres Hauses — in der Reihenfolge, in der sie angelegt wurden',
  r.status === 200 && r.body.themen.map(t => t.themaId).join() === [tFotos, tAusflug].join(), zeig(r))
check('Das Thema ohne Freigabe steht nicht da — obwohl Annas Mutter dazu eingewilligt hat. Und das des anderen Hauses auch nicht',
  !r.body.themen.some(t => t.themaId === tCreme || t.themaId === tHaus2) && !JSON.stringify(r.body).includes('Sonnencreme'))
check('Zu jedem Thema stehen die vier Kinder, die heute in der Gruppe sind — niemand hat geantwortet, also viermal Nein',
  bild(r) === 'Fotos im Gruppenraum: Anna- Bodo- Cleo- Lea- | Ausflug: Anna- Bodo- Cleo- Lea-', bild(r))
check('Jana (Betreuung gestern beendet), Dora (andere Gruppe) und Hugo (anderes Haus) stehen nicht da',
  r.body.themen.every(t => !t.kinder.some(k => [jana, dora, hugo].includes(k.kindId))))
const felder = o => Object.keys(o).sort().join()
check('Die Antwort hat genau diese Felder: Gruppe und Themen; je Thema Kennung, Titel, Text, Kinder; je Kind Kennung, Vorname, Nachname und EIN Ja oder Nein',
  felder(r.body) === 'gruppe,themen' && felder(r.body.gruppe) === 'id,name'
    && r.body.themen.every(t => felder(t) === 'kinder,text,themaId,titel'
      && t.kinder.every(k => felder(k) === 'eingewilligt,kindId,nachname,vorname' && typeof k.eingewilligt === 'boolean')),
  `${felder(r.body)} · ${felder(r.body.themen[0] ?? {})} · ${felder(r.body.themen[0]?.kinder[0] ?? {})}`)
check('Der Text des Themas kommt mit — die Gruppe soll lesen können, WOZU eingewilligt ist', r.body.themen[0]?.text === TEXT)
check('Dieses Öffnen steht im Zugriffsprotokoll: einmal, mit der Gruppe, ohne ein einzelnes Kind',
  await geoeffnet(uLeitung.id) === 1
    && await prisma.kitaZugriff.count({ where: { userId: uLeitung.id, art: 'einwilligungsstand', unitId: G1, kindId: null, customerId: A } }) === 1,
  `${await geoeffnet(uLeitung.id)}`)

// ══ 3. Die Fachkraft ═══════════════════════════════════════════════════════
console.log('\n=== 3. Die Fachkraft: Dienst, eingestempelt — und kein Notausgang ===')
r = await stand(f1)
check('Ohne Dienst heute: zu (kein_dienst) — und der Satz nennt, WAS zu ist',
  r.status === 403 && r.body.grund === 'kein_dienst' && r.body.error === 'Für heute ist kein Dienst für dich geplant. Der Stand der Einwilligungen öffnet sich nur im Dienst.'
    && r.body.themen === undefined, zeig(r))
await prisma.scheduleEntry.create({
  data: { id: 'ar-pruef-dienst', employeeId: F1, shiftId: SCHICHT, date: heute, locationId: H1, gruppe: G1, ...dienstUmJetzt(jetzt) },
})
r = await stand(f1)
check('Dienst geplant, aber nicht eingestempelt: zu (nicht_eingestempelt)',
  r.status === 403 && r.body.grund === 'nicht_eingestempelt' && r.body.themen === undefined, zeig(r))
r = await liste(f1, '?notausgang=1')
check('(Ausgangslage) Der Notausgang öffnet in diesem Augenblick die Tagesliste — und die sagt, dass es zu Einwilligungen etwas gäbe',
  r.status === 200 && r.body.weg === 'notausgang' && r.body.gruppe?.id === G1 && r.body.mitEinwilligungen === true, `HTTP ${r.status} ${r.body.weg} ${r.body.mitEinwilligungen}`)
r = await stand(f1, '?notausgang=1')
check('Den Stand der Einwilligungen öffnet der Notausgang NICHT: weiter zu, mit demselben Grund',
  r.status === 403 && r.body.grund === 'nicht_eingestempelt' && r.body.themen === undefined, zeig(r))
check('Keine der Ablehnungen steht als „Stand geöffnet" im Zugriffsprotokoll', await geoeffnet(uF1.id) === 0, `${await geoeffnet(uF1.id)}`)

await prisma.timeLog.create({ data: { employeeId: F1, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })
r = await liste(f1)
check('(Ausgangslage) Eingestempelt im Dienst: Die Tagesliste der eigenen Gruppe ist offen',
  r.status === 200 && r.body.weg === 'dienst' && r.body.gruppe?.id === G1 && r.body.mitEinwilligungen === true, `HTTP ${r.status} ${r.body.weg}`)
r = await stand(f1)
check('Eingestempelt im Dienst: Der Stand ist offen — für die Gruppe des Dienstes, ohne dass sie genannt werden musste',
  r.status === 200 && r.body.gruppe?.id === G1, zeig(r))
check('Die Fachkraft bekommt dasselbe wie die Leitung für diese Gruppe', JSON.stringify(r.body) === JSON.stringify(erste.body), bild(r))
check('Auch ihr Öffnen steht im Zugriffsprotokoll — unter IHREM Konto, mit der Gruppe',
  await geoeffnet(uF1.id) === 1 && await prisma.kitaZugriff.count({ where: { userId: uF1.id, art: 'einwilligungsstand', unitId: G1, kindId: null } }) === 1
    && await geoeffnet(uLeitung.id) === 1, `${await geoeffnet(uF1.id)}`)
r = await stand(f1, `?unitId=${G2}`)
check('Eine andere Gruppe kann sie nicht verlangen: Es bleibt die ihres Dienstes',
  r.status === 200 && r.body.gruppe?.id === G1 && bild(r) === bild(erste), `${r.body.gruppe?.id} · ${bild(r)}`)

// ══ 4. Der Stand folgt den Antworten ═══════════════════════════════════════
console.log('\n=== 4. Der Stand folgt den Antworten ===')
const fotos = async wer => bild(await stand(wer ?? f1)).split(' | ')[0]
const ausflug = async () => bild(await stand(f1)).split(' | ')[1]
r = await ja(e1, anna, tFotos, MUTTER)
check('Annas Mutter willigt zu den Fotos ein — die Gruppe sieht bei Anna sofort Ja',
  r.status === 201 && await fotos() === 'Fotos im Gruppenraum: Anna+ Bodo- Cleo- Lea-', `${zeig(r)} · ${await fotos()}`)
check('Je Thema einzeln: Zum Ausflug bleibt Anna bei Nein', await ausflug() === 'Ausflug: Anna- Bodo- Cleo- Lea-', await ausflug())
r = await nein(e2, anna, tFotos)
check('Annas Vater sagt Nein — ein Nein genügt: Die Gruppe sieht bei Anna Nein',
  (r.status === 201 || r.status === 200) && await fotos() === 'Fotos im Gruppenraum: Anna- Bodo- Cleo- Lea-', `${zeig(r)} · ${await fotos()}`)
r = await ja(e2, anna, tFotos, VATER)
check('Der Vater willigt doch ein — wieder Ja', r.status === 201 && await fotos() === 'Fotos im Gruppenraum: Anna+ Bodo- Cleo- Lea-', `${zeig(r)} · ${await fotos()}`)
r = await nein(e1, anna, tFotos)
check('Die Mutter widerruft — sofort Nein', r.body.widerruf === true && await fotos() === 'Fotos im Gruppenraum: Anna- Bodo- Cleo- Lea-', `${zeig(r)} · ${await fotos()}`)
r = await ja(e1, anna, tFotos, MUTTER)
r = await ja(e3, cleo, tFotos, MUTTER3)
check('Die Mutter willigt wieder ein, Cleos Mutter auch — Bodo (dieselbe Mutter, keine Antwort für ihn) und Lea (niemand eingetragen) bleiben bei Nein',
  r.status === 201 && await fotos() === 'Fotos im Gruppenraum: Anna+ Bodo- Cleo+ Lea-', `${zeig(r)} · ${await fotos()}`)
// Dieselbe Regel wie bei der Leitung — verglichen Kind für Kind, an beiden Themen.
const beiDerLeitung = async themaId => Object.fromEntries((await hole(leitung, `/api/kita/einwilligungen/${themaId}`)).body.kinder.map(k => [k.kindId, k.stand]))
const beiDerGruppe = await stand(f1)
let gleich = true, verglichen = 0
for (const t of beiDerGruppe.body.themen) {
  const dort = await beiDerLeitung(t.themaId)
  for (const k of t.kinder) { verglichen++; if ((dort[k.kindId] === 'ja') !== k.eingewilligt) gleich = false }
}
check('Was die Gruppe sieht, ist für jedes Kind und Thema dasselbe wie bei der Leitung („eingewilligt" dort ⇔ Ja hier) — acht Vergleiche',
  gleich && verglichen === 8, `${verglichen} verglichen`)
check('Die Antwort an die Gruppe nennt weder Eltern noch Konten, kein Datum und kein „widerrufen" — auch jetzt nicht, wo es Antworten und einen Widerruf gibt',
  (() => {
    const alles = JSON.stringify(beiDerGruppe.body)
    return ![MUTTER, VATER, MUTTER3, 'Gruppenblick Eltern', eltern[1].id, eltern[2].id, eltern[3].id, MAIL.e1, 'widerruf', 'nein', 'antwort', 'userId'].some(w => alles.includes(w))
      && !/\d{4}-\d{2}-\d{2}/.test(alles)
  })())
// Wer heute nicht mehr sorgeberechtigt ist, dessen Ja zählt nicht mehr.
await prisma.kindKontakt.update({ where: { id: kCleo }, data: { sorgeberechtigt: false } })
check('Cleos Mutter ist nicht mehr sorgeberechtigt eingetragen: Ihr Ja zählt nicht mehr — die Gruppe sieht Nein',
  await fotos() === 'Fotos im Gruppenraum: Anna+ Bodo- Cleo- Lea-', await fotos())
await prisma.kindKontakt.update({ where: { id: kCleo }, data: { sorgeberechtigt: true } })
check('GEGENPROBE: wieder eingetragen — wieder Ja', await fotos() === 'Fotos im Gruppenraum: Anna+ Bodo- Cleo+ Lea-', await fotos())

// ══ 5. Wer in der Liste steht ══════════════════════════════════════════════
console.log('\n=== 5. Nur die Kinder, die heute in der Gruppe des Dienstes sind ===')
r = await ja(e1, dora, tFotos, MUTTER)
check('Annas Mutter willigt auch für Dora ein (andere Gruppe) — in der Gruppe der Fachkraft ändert sich nichts',
  r.status === 201 && await fotos() === 'Fotos im Gruppenraum: Anna+ Bodo- Cleo+ Lea-', `${zeig(r)} · ${await fotos()}`)
r = await stand(leitung, `?unitId=${G2}`)
check('Die Leitung sieht für die andere Gruppe genau Dora — mit Ja zu den Fotos und Nein zum Ausflug',
  r.status === 200 && r.body.gruppe?.id === G2 && bild(r) === 'Fotos im Gruppenraum: Dora+ | Ausflug: Dora-', bild(r))
await prisma.scheduleEntry.update({ where: { id: 'ar-pruef-dienst' }, data: { gruppe: G2 } })
r = await stand(f1)
check('Hat die Fachkraft ihren Dienst in der anderen Gruppe, sieht sie die — und nicht mehr die erste',
  r.status === 200 && r.body.gruppe?.id === G2 && bild(r) === 'Fotos im Gruppenraum: Dora+ | Ausflug: Dora-', `${r.body.gruppe?.id} · ${bild(r)}`)
await prisma.scheduleEntry.update({ where: { id: 'ar-pruef-dienst' }, data: { gruppe: G1 } })
check('(Ausgangslage) Zurück in der ersten Gruppe', await fotos() === 'Fotos im Gruppenraum: Anna+ Bodo- Cleo+ Lea-', await fotos())

// ══ 6. Zurücknehmen, beenden, nachträglich freigeben ═══════════════════════
console.log('\n=== 6. Die Freigabe nehmen und geben — und was die Eltern davon erfahren ===')
check('Eltern erfahren in ihrer Schnittstelle, ob die Gruppe es sieht: bei den Fotos ja, bei der Sonnencreme nein',
  (await sicht(e1, anna, tFotos))?.fuerGruppe === true && (await sicht(e1, anna, tCreme))?.fuerGruppe === false,
  `${(await sicht(e1, anna, tFotos))?.fuerGruppe} / ${(await sicht(e1, anna, tCreme))?.fuerGruppe}`)
const antwortenVorher = await prisma.kindEinwilligung.count({ where: { themaId: tFotos } })
const offenVorher = await geoeffnet(uF1.id)
r = await aendere(leitung, tFotos, { fuerGruppe: false })
check('Die Leitung nimmt die Freigabe zurück — das geht auch, nachdem geantwortet wurde, und geändert ist nur dieses eine Feld',
  r.status === 200 && JSON.stringify(r.body.geaendert) === '["fuerGruppe"]' && (await thema(tFotos))?.fuerGruppe === false
    && (await thema(tFotos))?.titel === T_FOTOS && (await thema(tFotos))?.text === TEXT, zeig(r))
// Sieben: fünf zu Anna (Mutter Ja, Vater Nein, Vater Ja, Mutter Nein, Mutter Ja), eine zu Cleo, eine zu Dora.
check('An den Antworten ändert das nichts: sieben vorher, sieben danach', antwortenVorher === 7 && await prisma.kindEinwilligung.count({ where: { themaId: tFotos } }) === 7,
  `${antwortenVorher} → ${await prisma.kindEinwilligung.count({ where: { themaId: tFotos } })}`)
r = await stand(f1)
check('Die Gruppe sieht die Fotos nicht mehr — nur noch den Ausflug', r.status === 200 && bild(r) === 'Ausflug: Anna- Bodo- Cleo- Lea-', bild(r))
check('Und die Eltern lesen jetzt: Die Gruppe sieht es nicht', (await sicht(e1, anna, tFotos))?.fuerGruppe === false)
r = await aendere(leitung, tAusflug, { aktion: 'beenden' })
check('Die Leitung beendet den Ausflug', r.status === 200 && r.body.beendet === true && (await thema(tAusflug))?.beendetAm !== null, zeig(r))
const vorLeer = await geoeffnet(uF1.id)
r = await stand(f1)
check('Ein beendetes Thema sieht die Gruppe nicht mehr — jetzt gibt es für sie kein Thema',
  r.status === 200 && Array.isArray(r.body.themen) && r.body.themen.length === 0, zeig(r))
check('Dieses Öffnen ohne Inhalt steht nicht im Zugriffsprotokoll — die davor schon (gezählt: eines je Öffnen mit Inhalt)',
  await geoeffnet(uF1.id) === vorLeer && vorLeer > offenVorher, `${offenVorher} → ${vorLeer} → ${await geoeffnet(uF1.id)}`)
r = await liste(f1)
check('Und die Tagesliste sagt wieder: nichts zu sehen', r.status === 200 && r.body.mitEinwilligungen === false, `mitEinwilligungen=${r.body.mitEinwilligungen}`)
r = await aendere(leitung, tAusflug, { fuerGruppe: false })
check('An einem beendeten Thema lässt sich die Freigabe nicht mehr ändern',
  r.status === 409 && (await thema(tAusflug))?.fuerGruppe === true, zeig(r))
r = await aendere(leitung, tFotos, { fuerGruppe: true })
const wieder = await stand(f1)
check('Die Leitung gibt die Fotos wieder frei: Die Gruppe sieht denselben Stand wie vor dem Zurücknehmen',
  r.status === 200 && bild(wieder) === 'Fotos im Gruppenraum: Anna+ Bodo- Cleo+ Lea-', `${zeig(r)} · ${bild(wieder)}`)
check('GEGENPROBE zum Zugriffsprotokoll: Dieses Öffnen MIT Inhalt steht wieder drin', await geoeffnet(uF1.id) === vorLeer + 1, `${vorLeer} → ${await geoeffnet(uF1.id)}`)
r = await aendere(leitung, tCreme, { fuerGruppe: true })
check('Auch die Sonnencreme lässt sich nachträglich freigeben — und das Ja von Annas Mutter aus der Zeit davor ist für die Gruppe zu sehen',
  r.status === 200 && bild(await stand(f1)) === 'Sonnencreme: Anna+ Bodo- Cleo- Lea- | Fotos im Gruppenraum: Anna+ Bodo- Cleo+ Lea-', `${zeig(r)} · ${bild(await stand(f1))}`)
check('Annas Mutter liest es in ihrer Schnittstelle', (await sicht(e1, anna, tCreme))?.fuerGruppe === true)

// ══ 7. Häuser, Träger, Rollen ══════════════════════════════════════════════
console.log('\n=== 7. Häuser, Träger und Rollen sind getrennt ===')
r = await stand(leitung2, `?unitId=${GX}`)
check('Die Leitung des zweiten Hauses sieht für ihre Gruppe ihr Thema und Hugo — und keines aus dem ersten Haus',
  r.status === 200 && bild(r) === 'im Haus zwei: Hugo-', bild(r))
const unbekannt = await stand(leitung, '?unitId=gibt-es-nicht')
check('(Ausgangslage) Eine Gruppe, die es nicht gibt: 404', unbekannt.status === 404, zeig(unbekannt))
r = await stand(leitung, `?unitId=${GX}`)
check('Die Gruppe des anderen Hauses sieht für die Leitung genauso aus wie eine, die es nicht gibt',
  r.status === 404 && JSON.stringify(r.body) === JSON.stringify(unbekannt.body), zeig(r))
r = await stand(leitung2, `?unitId=${G1}`)
check('… und umgekehrt', r.status === 404 && JSON.stringify(r.body) === JSON.stringify(unbekannt.body), zeig(r))
r = await stand(fremd, `?unitId=${G1}`)
check('Die Leitung eines anderen Trägers auch', r.status === 404 && JSON.stringify(r.body) === JSON.stringify(unbekannt.body), zeig(r))
r = await stand(leitung)
check('Die Leitung muss die Gruppe nennen: ohne sie 400', r.status === 400 && r.body.themen === undefined, zeig(r))
r = await stand(e1, `?unitId=${G1}`)
check('Eltern kommen an diese Schnittstelle nicht', (r.status === 401 || r.status === 403) && r.body.themen === undefined, zeig(r))
r = await stand('', `?unitId=${G1}`)
check('Ohne Anmeldung: 401', r.status === 401 && r.body.themen === undefined, zeig(r))
check('Von allen Ablehnungen steht keine im Zugriffsprotokoll: Die zweite Leitung hat einmal geöffnet, der fremde Träger und die Eltern nie',
  await geoeffnet(uLeitung2.id) === 1
    && await prisma.kitaZugriff.count({ where: { art: 'einwilligungsstand', unitId: { in: GRUPPEN }, userId: { notIn: [uLeitung.id, uLeitung2.id, uF1.id] } } }) === 0)

// ══ 8. Endzustand ══════════════════════════════════════════════════════════
console.log('\n=== 8. Endzustand ===')
await endzustand()
check('Nichts bleibt zurück: kein Haus, keine Gruppe, kein Kind, kein Thema, keine Antwort, kein Dienst, kein Stempel, kein Konto, keine Protokollzeile',
  await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0
    && await prisma.planningUnit.count({ where: { id: { in: GRUPPEN } } }) === 0
    && await prisma.kind.count({ where: { nachname: NACHNAME } }) === 0
    && await prisma.kitaEinwilligungsthema.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kindEinwilligung.count({ where: { kindId: { in: ALLE } } }) === 0
    && await prisma.scheduleEntry.count({ where: { employeeId: F1 } }) === 0
    && await prisma.timeLog.count({ where: { employeeId: F1 } }) === 0
    && await prisma.shift.count({ where: { id: SCHICHT } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && await prisma.kitaZugriff.count({ where: { OR: [{ unitId: { in: GRUPPEN } }, { userId: { in: KONTEN } }] } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
