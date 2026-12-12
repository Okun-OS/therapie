// §356 Kita-Edition, Stufe 8 (erster Teil): Eltern erklären den festen Heimweg
// selbst — mit ihrem Namen und ihrem Kennwort —, und die Einrichtung übernimmt
// die Erklärung oder lehnt sie ab.
//
// WAS HIER BEWIESEN WIRD
//
//   - Einreichen ist nicht Eintragen: Aus der Erklärung wird erst ein Heimweg,
//     wenn Leitung oder Träger sie übernehmen. Bis dahin steht in der Akte,
//     was vorher dort stand.
//   - Die EINE Ausnahme, und sie geht nur in die sichere Richtung: Wo Eltern
//     ein „geht allein" nicht mehr erklären, ist die Zeile mit dem Einreichen
//     weg — und die Gruppe im Dienst bekommt einen Hinweis. Eine andere
//     Uhrzeit, ein „wird abgeholt", das wegfällt: Das wartet.
//   - Unterschrieben wird mit dem EIGENEN Namen und dem Kennwort; die Regeln
//     werden vor dem Kennwort geprüft (ein Tippfehler kostet keinen Versuch).
//   - Es bleibt bei EINER offenen Erklärung je Kind; zurückziehen kann nur,
//     wer eingereicht hat; entscheiden nur die Leitung des Hauses.
//   - Was wann gelöscht wird — jede der drei Fristen mit ihrer Gegenprobe.
//
// WAS HIER NICHT BEWIESEN WERDEN KANN: an welche Adresse die Nachrichten gehen
// und was darin steht (ohne Schlüssel für den Versanddienst schreibt der
// Server sie nur in sein Protokoll). Gezählt wird, an wie viele Konten es
// ging; die Texte prüft `kita-erklaerung.test.ts`. Ebenso wenig die Antwort
// „Betreuung beendet" beim EINREICHEN: Eltern eines Kindes, dessen Betreuung
// beendet ist, kommen gar nicht bis dorthin (sie haben das Kind nicht mehr in
// ihrem Zugang) — die Zeile dort hält nur den Augenblick um Mitternacht.
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()
/** Ab hier gehört jeder Fehlversuch in der Tabelle dieser Prüfung — siehe `wegraeumen`. */
const START = new Date()

const A = 'demo-kunde-kita2'
const C = 'seed-kunde-kita'
const H1 = 'ap-pruef-haus-eins', H2 = 'ap-pruef-haus-zwei'
const HAEUSER = [H1, H2]
const G1 = 'ap-pruef-gruppe-eins', GX = 'ap-pruef-gruppe-haus-zwei'
const GRUPPEN = [G1, GX]
const F1 = 'ap-pruef-kraft-eins'
const SCHICHT = 'ap-pruef-schicht'
const MARKE = 'ap-pruefung'
const NACHNAME = 'Erklärkind'
const MAIL = {
  leitung: 'ap-leitung@pruefung.test', leitung2: 'ap-leitung2@pruefung.test', f1: 'ap-f1@pruefung.test',
  e1: 'ap-eltern1@pruefung.test', e2: 'ap-eltern2@pruefung.test', e3: 'ap-eltern3@pruefung.test',
  e4: 'ap-eltern4@pruefung.test', e5: 'ap-eltern5@pruefung.test', e6: 'ap-eltern6@pruefung.test',
  e8: 'ap-eltern8@pruefung.test',
}
const KENNWORT = 'Test1234!'
const HINWEIS = 'mit der großen Schwester Prüflena'

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => {
  const x = ((m % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b)
// Für das, was aus einer JSON-Spalte kommt: Die Datenbank gibt die Schlüssel in IHRER Reihenfolge zurück.
const geordnet = o => JSON.stringify(o, (_, w) => (w && typeof w === 'object' && !Array.isArray(w)
  ? Object.fromEntries(Object.entries(w).sort(([a], [b]) => (a < b ? -1 : 1))) : w))
const gleichOhneReihenfolge = (a, b) => geordnet(a) === geordnet(b)
const zeig = antwort => `HTTP ${antwort.status} ${JSON.stringify(antwort.body).slice(0, 220)}`

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { OR: [{ locationId: { in: HAEUSER } }, { customerId: C, nachname: NACHNAME }] }, select: { id: true },
  })).map(k => k.id)
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  for (const modell of ['kindErklaerung', 'kindHeimweg', 'kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.timeLog.deleteMany({ where: { employeeId: F1 } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: F1 } })
  await prisma.shift.deleteMany({ where: { id: SCHICHT } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: GRUPPEN } } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { unitId: { in: GRUPPEN } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: GRUPPEN } } })
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  /*
   * Der Fehlversuch, den Abschnitt 1 absichtlich erzeugt, zählt je Konto UND je
   * Absenderadresse. Vorher stand hier nur `kennung in MAIL` — das nimmt die
   * Zeile des Kontos und lässt die der Adresse liegen. In einem einzelnen Lauf
   * fällt das nicht auf; die Gegenproben fahren die Prüfung aber fünfzigmal
   * hintereinander, und beim vierzigsten Lauf in einer Viertelstunde war die
   * ADRESSE gesperrt: Jede Anmeldung antwortete 429, vier Gegenproben endeten
   * „nur durch Abbruch", eine wurde an der falschen Stelle rot. `ab-kita-eltern`
   * kannte die Lehre schon; hier war sie nicht übernommen.
   */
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
 * Erklärungen OHNE Kind — nur beim START weggeräumt.
 *
 * Ein richtiges Programm hinterlässt keine. Eines, das beim restlosen
 * Entfernen eines Kindes die Erklärungen vergisst, schon — der Abschnitt zum
 * täglichen Lauf fängt genau das, und der Endzustand sieht die Zeile. Nur blieb
 * sie danach liegen: `wegraeumen` sucht nach den Kindern der eigenen Häuser,
 * und dieses Kind gibt es dann nicht mehr. Nach den Gegenproben, die das
 * Löschen verstümmeln, standen drei solche Zeilen in der Datenbank, und der
 * nächste UNVERÄNDERTE Lauf war am Endzustand rot. `am-kita-heimweg` kennt die
 * Lehre seit §351 (`verwaisteWeg`); hier war sie nicht übernommen.
 *
 * NICHT am Ende: Dort soll der Endzustand eine solche Zeile sehen.
 */
async function verwaisteWeg() {
  const da = new Set((await prisma.kind.findMany({ where: { customerId: { in: [A, C] } }, select: { id: true } })).map(k => k.id))
  const ohneKind = (await prisma.kindErklaerung.findMany({ where: { customerId: { in: [A, C] } }, select: { id: true, kindId: true } }))
    .filter(z => !da.has(z.kindId)).map(z => z.id)
  if (ohneKind.length === 0) return
  await prisma.kindErklaerung.deleteMany({ where: { id: { in: ohneKind } } })
  console.log(`(Vor dem Start weggeräumt: ${ohneKind.length} Erklärung(en) ohne Kind — von einem früheren, roten Lauf.)`)
}

// ── Eigene Ausgangslage ─────────────────────────────────────────────────────
await wegraeumen()
await verwaisteWeg()
await prisma.customer.updateMany({ where: { id: { in: [A, C] } }, data: { kitaEdition: false } })
/*
 * Keine Fehlversuche von dieser Adresse — auch nicht die eines früheren Laufs,
 * der abgebrochen ist, bevor er aufräumen konnte (seine Zeilen sind älter als
 * `START`). Abschnitt 1 zählt genau EINEN ab, und die Sperre je Absender soll
 * bei keiner Anmeldung dieser Prüfung mitreden. Dieselbe Zeile wie in
 * `ab-kita-eltern`.
 */
await prisma.anmeldeversuch.deleteMany({})
const hash = await bcrypt.hash(KENNWORT, 4)
for (const [id, name] of [[H1, 'Prüfhaus Erklärung'], [H2, 'Prüfhaus Erklärung Zwei']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 16', city: 'Berlin', state: 'BE', adminId: MARKE },
  })
}
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Erklärgruppe Bären', type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: GX, locationId: H2, name: 'Erklärgruppe Haus Zwei', type: 'gruppe', sortOrder: 1 } })
await prisma.employee.create({
  data: { id: F1, name: 'Erklär Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
})
await prisma.shift.create({
  data: { id: SCHICHT, name: 'Prüfdienst', type: 'early', startTime: '00:00', endTime: '23:59', color: '#000000', bgColor: '#ffffff', locationId: H1 },
})
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Erklär Leitung Haus Eins', 'admin', { locationId: H1 })
await konto(MAIL.leitung2, 'Erklär Leitung Haus Zwei', 'admin', { locationId: H2 })
await konto(MAIL.f1, 'Erklär Fachkraft', 'employee', { employeeId: F1, locationId: H1 })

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
const heute = uebersicht0.body.tag, jetzt = uebersicht0.body.jetzt
check('Die Edition ist an, der Server nennt Tag und Uhrzeit des Betriebs',
  /^\d{4}-\d{2}-\d{2}$/.test(heute ?? '') && /^\d{2}:\d{2}$/.test(jetzt ?? ''), `${heute} ${jetzt}`)
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung',
  await tageslaufAbwarten(prisma, A, heute))

// Erst NACH dem täglichen Lauf: Er räumt Eltern-Konten ohne Kind weg.
const eltern = {}
for (const n of [1, 2, 3, 4, 5, 6]) eltern[n] = await konto(MAIL[`e${n}`], `Erklär Eltern ${n}`, 'sorgeberechtigt')
eltern[8] = await prisma.user.create({ data: { email: MAIL.e8, name: 'Erklär Eltern Fremd', role: 'sorgeberechtigt', passwordHash: hash, customerId: C } })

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
 *   Dora  G1  Mutter (Eltern 1) — ihr zweites Kind
 *   Bodo  G1  Mutter (Eltern 3)
 *   Kurt  G1  Mutter (Eltern 3) — ihr zweites Kind; an ihm laufen die Fristen
 *   Ina   G1  Mutter (Eltern 3) — irrtümlich angelegt, wird restlos entfernt
 *   Cleo  G1  Tante (Eltern 4), darf nur ABHOLEN         → kein Zugang
 *   Jana  G1  Mutter (Eltern 5), Betreuung gestern beendet → kein Zugang
 *   Hugo  Haus zwei, Mutter (Eltern 6)
 *   Fremd beim anderen Träger, Eltern 8
 */
const anna = await kind('Anna', H1, G1), dora = await kind('Dora', H1, G1), bodo = await kind('Bodo', H1, G1)
const kurt = await kind('Kurt', H1, G1), ina = await kind('Ina', H1, G1), cleo = await kind('Cleo', H1, G1)
const jana = await kind('Jana', H1, G1), hugo = await kind('Hugo', H2, GX)
const fremdesHaus = await prisma.location.findFirst({ where: { customerId: C }, select: { id: true } })
const fremdesKind = (await prisma.kind.create({
  data: { customerId: C, locationId: fremdesHaus.id, vorname: 'Fremd', nachname: NACHNAME, betreuungVon: AB },
})).id

// Ein Kontakt entsteht über die Schnittstelle (der Name liegt verschlüsselt); das Konto dahinter stellt die
// Prüfung danach in der Datenbank her — so, wie es nach einer angenommenen Einladung dastünde.
const kontakt = async (wer, kindId, name, userId, mehr = {}) => {
  const k = await sende(wer, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis: 'Mutter', sorgeberechtigt: true })
  if (k.status !== 201 && k.status !== 200) throw new Error(`Kontakt für ${name}: ${zeig(k)}`)
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId, ...mehr } })
  return k.body.kontakt.id
}
const MUTTER = 'Erklär Mutter Anna', VATER = 'Erklär Vater Anna', MUTTER3 = 'Erklär Mutter Bodo'
await kontakt(traeger, anna, MUTTER, eltern[1].id)
await kontakt(traeger, anna, VATER, eltern[2].id)
await kontakt(traeger, dora, MUTTER, eltern[1].id)
for (const k of [bodo, kurt, ina]) await kontakt(traeger, k, MUTTER3, eltern[3].id)
await kontakt(traeger, cleo, 'Erklär Tante Cleo', eltern[4].id, { sorgeberechtigt: false })
await kontakt(traeger, jana, 'Erklär Mutter Jana', eltern[5].id)
await prisma.kind.update({ where: { id: jana }, data: { betreuungBis: T(-1) } })
const kHugo = await kontakt(traeger, hugo, 'Erklär Mutter Hugo', eltern[6].id)
await kontakt(fremd, fremdesKind, 'Erklär Mutter Fremd', eltern[8].id)

const e1 = await login(MAIL.e1), e2 = await login(MAIL.e2), e3 = await login(MAIL.e3)
const e4 = await login(MAIL.e4), e5 = await login(MAIL.e5), e6 = await login(MAIL.e6), e8 = await login(MAIL.e8)

const ALLE = [anna, dora, bodo, kurt, ina, cleo, jana, hugo, fremdesKind]
const erklaerungen = kindId => prisma.kindErklaerung.findMany({ where: { kindId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] })
const anzahl = kindId => prisma.kindErklaerung.count({ where: { kindId } })
const heimweg = async kindId => (await prisma.kindHeimweg.findMany({ where: { kindId }, orderBy: { wochentag: 'asc' } }))
  .map(h => `${h.wochentag} ${h.um} ${h.art}`).join(' | ')
const reiche = (wer, kindId, woche, name, passwort = KENNWORT) =>
  sende(wer, '/api/eltern/heimweg', 'POST', { kindId, heimweg: woche, name, passwort })
const entscheide = (wer, id, daten) => sende(wer, `/api/kita/erklaerungen/${id}`, 'PATCH', daten)
/*
 * §360 Wer übernimmt, sagt, neben welchem Stand der Akte die Erklärung stand:
 * erst die Akte lesen, dann mit ihrer Fassung entscheiden — wie die Seite.
 * `leser` liest die Akte, wenn `wer` es nicht darf: Die Abweisung soll dann an
 * der Berechtigung liegen, nicht an einer fehlenden Angabe. Vorher schickten
 * alle Stellen unten nur `{ aktion: 'uebernehmen' }`; das nimmt die
 * Schnittstelle nicht mehr an.
 */
const fassungVon = async (kindId, leser) => (await hole(leser, `/api/kita/kinder/${kindId}`)).body.heimwegFassung
const uebernimm = async (wer, id, kindId, leser = wer) =>
  entscheide(wer, id, { aktion: 'uebernehmen', fassung: await fassungVon(kindId, leser) })
const zieheZurueck = (wer, id) => sende(wer, `/api/eltern/heimweg/${id}`, 'PATCH', { aktion: 'zurueckziehen' })
/*
 * §357 Wer den Heimweg in der AKTE speichert, sagt, von welchem Stand aus:
 * erst lesen, dann mit der gelesenen Fassung schreiben — wie die Seite. Vorher
 * schickten die zwei Stellen unten nur die Woche; das nimmt die Schnittstelle
 * nicht mehr an.
 */
const akteVon = async kindId => (await hole(leitung, `/api/kita/kinder/${kindId}`)).body
const inAkteSpeichern = (kindId, woche, fassung) => sende(leitung, `/api/kita/kinder/${kindId}/heimweg`, 'PUT', { heimweg: woche, fassung })
const trageEin = async (kindId, woche) => inAkteSpeichern(kindId, woche, (await akteVon(kindId)).heimwegFassung)
/*
 * §360 Was die Seite der Leitung liest: in der Übersicht, DASS etwas wartet,
 * in der Akte, WAS erklärt wurde. Beides kommt mit dem, was die Seite ohnehin
 * lädt — die Prüfung liest es dort, wo die Seite es liest, und hält die Felder
 * fest: Ein neues fiele hier auf, bevor es auf einem Bildschirm steht.
 */
const wartend = async (wer, haus = '') => (await hole(wer, `/api/kita/uebersicht${haus ? `?locationId=${haus}` : ''}`)).body.offeneErklaerungen
const FELDER_OFFEN = 'art,eingereichtAm,id,kindId,locationId,nachname,sofortEntfallen,vorname'
const FELDER_AKTE = 'art,eingereichtAm,erledigtAm,gefuehrtAls,grund,id,kindId,name,sofortEntfallen,status,unterschrift,woche,wortlaut,zugang'
const felder = o => Object.keys(o ?? {}).sort().join()
const kurz = (wert, laenge = 300) => JSON.stringify(wert ?? null).slice(0, laenge)
const versuche = email => prisma.anmeldeversuch.count({ where: { kennung: email } })
const protokoll = (userId, entityType = 'KindErklaerung') => prisma.auditLog.findMany({
  where: { userId, entityType }, orderBy: { createdAt: 'asc' },
})

check('(Ausgangslage) Kein Kind dieser Prüfung hat eine Erklärung oder einen Heimweg — und sieben Konten sind Eltern von mindestens einem',
  await prisma.kindErklaerung.count({ where: { kindId: { in: ALLE } } }) === 0
    && await prisma.kindHeimweg.count({ where: { kindId: { in: ALLE } } }) === 0
    && [e1, e2, e3, e4, e5, e6, e8].every(Boolean))

// ══ 1. Die Regeln stehen vor dem Kennwort ══════════════════════════════════
console.log('\n=== 1. Die Regeln stehen vor dem Kennwort ===')
const WOCHE = [{ wochentag: 1, um: '15:00', art: 'allein', hinweis: HINWEIS }, { wochentag: 3, um: '12:30', art: 'abholung' }]
r = await sende(null, '/api/eltern/heimweg', 'POST', { kindId: anna, heimweg: WOCHE, name: MUTTER, passwort: KENNWORT })
check('Ohne Anmeldung: 401', r.status === 401, zeig(r))
r = await reiche(leitung, anna, WOCHE, MUTTER)
check('Die Leitung ist keine Sorgeberechtigte: 403 — einreichen können nur Eltern', r.status === 403 && r.body.code === 'KEIN_KIND', zeig(r))
r = await reiche(e4, cleo, WOCHE, 'Erklär Tante Cleo')
check('Wer nur abholen darf, hat keinen Zugang: 403', r.status === 403 && r.body.code === 'KEIN_KIND', zeig(r))
r = await reiche(e5, jana, WOCHE, 'Erklär Mutter Jana')
check('Nach dem Ende der Betreuung hat auch die Mutter keinen Zugang mehr: 403', r.status === 403 && r.body.code === 'KEIN_KIND', zeig(r))
r = await reiche(e1, bodo, WOCHE, MUTTER)
const fremdesKindAntwort = await reiche(e1, fremdesKind, WOCHE, MUTTER)
const keinKind = await reiche(e1, 'gibt-es-nicht', WOCHE, MUTTER)
check('Ein Kind einer anderen Familie, eines fremden Trägers und eines, das es nicht gibt, sehen gleich aus: 404',
  r.status === 404 && fremdesKindAntwort.status === 404 && keinKind.status === 404
    && gleich(r.body, fremdesKindAntwort.body) && gleich(r.body, keinKind.body), `${zeig(r)} / ${zeig(fremdesKindAntwort)}`)
r = await reiche(e1, anna, [{ wochentag: 9, um: '15:00', art: 'allein' }], MUTTER)
check('Eine Woche, die keine ist (Wochentag 9): 400', r.status === 400 && /Wochentag/.test(r.body.error ?? ''), zeig(r))
r = await reiche(e1, anna, WOCHE, '   ')
check('Ohne Namen: 400, NAME_FEHLT', r.status === 400 && r.body.code === 'NAME_FEHLT', zeig(r))
r = await reiche(e1, anna, WOCHE, VATER)
check('Die Mutter unterschreibt mit dem Namen des Vaters: 400, NAME_STIMMT_NICHT — und die Antwort nennt ihren eigenen',
  r.status === 400 && r.body.code === 'NAME_STIMMT_NICHT' && r.body.error.includes(MUTTER) && !r.body.error.includes(VATER), zeig(r))
// Dieselben beiden Fehler noch einmal, jetzt mit einem FALSCHEN Kennwort: Die Regel antwortet zuerst.
r = await reiche(e1, anna, [{ wochentag: 9, um: '15:00', art: 'allein' }], MUTTER, 'Falsch1234!!')
const falscherName = await reiche(e1, anna, WOCHE, VATER, 'Falsch1234!!')
check('KERN: Die Regeln stehen VOR dem Kennwort — die kaputte Woche und der fremde Name antworten auch mit falschem Kennwort 400 (nicht 401), und KEIN Versuch ist gezählt',
  r.status === 400 && /Wochentag/.test(r.body.error ?? '') && falscherName.status === 400 && falscherName.body.code === 'NAME_STIMMT_NICHT'
    && await versuche(MAIL.e1) === 0, `${zeig(r)} / ${zeig(falscherName)} / Versuche ${await versuche(MAIL.e1)}`)
r = await reiche(e1, anna, WOCHE, MUTTER, 'Falsch1234!!')
check('Stimmt alles bis auf das Kennwort: 401, KENNWORT_FALSCH — und jetzt ist EIN Versuch gezählt',
  r.status === 401 && r.body.code === 'KENNWORT_FALSCH' && await versuche(MAIL.e1) === 1, `${zeig(r)} Versuche ${await versuche(MAIL.e1)}`)
r = await sende(e1, '/api/eltern/heimweg', 'POST', { kindId: anna, heimweg: WOCHE, name: MUTTER })
check('Ohne Kennwort: 400, KENNWORT_FEHLT — das ist kein Versuch', r.status === 400 && r.body.code === 'KENNWORT_FEHLT' && await versuche(MAIL.e1) === 1, zeig(r))
const fehl = await protokoll(eltern[1].id)
check('Der Fehlversuch steht im Protokoll (login_failed, „Heimweg erklären") — sonst nichts',
  fehl.length === 1 && fehl[0].action === 'login_failed' && JSON.stringify(fehl[0].details).includes('Heimweg erklären'), JSON.stringify(fehl.map(f => [f.action, f.details])))
check('Nach alledem gibt es keine Erklärung und keinen Heimweg',
  await prisma.kindErklaerung.count({ where: { kindId: { in: ALLE } } }) === 0 && await prisma.kindHeimweg.count({ where: { kindId: { in: ALLE } } }) === 0)

// ══ 2. Einreichen ist nicht Eintragen ══════════════════════════════════════
console.log('\n=== 2. Einreichen ist nicht Eintragen ===')
r = await reiche(e1, anna, WOCHE, '  erklär   MUTTER anna ')
const a1 = r.body.id
check('Die Mutter reicht für Anna ein — mit ihrem Namen (Groß, Klein und Lücken zählen nicht) und ihrem Kennwort: 201',
  r.status === 201 && typeof a1 === 'string' && gleich(r.body.sofortEntfallen, []) && r.body.ersetzt === 0, zeig(r))
check('Benachrichtigt sind der Vater (das andere Konto am Kind) und die Leitung des Hauses — die Gruppe nicht: Es ist nichts entfallen',
  gleich(r.body.benachrichtigt, { eltern: 1, leitung: 1, gruppe: 0 }), JSON.stringify(r.body.benachrichtigt))
check('Das richtige Kennwort hat die Zählung der Fehlversuche gelöscht', await versuche(MAIL.e1) === 0)
let zeilen = await erklaerungen(anna)
check('In der Datenbank steht EINE Erklärung: eingereicht, vom Konto der Mutter, unterschrieben mit Name und Kennwort',
  zeilen.length === 1 && zeilen[0].status === 'eingereicht' && zeilen[0].userId === eltern[1].id && zeilen[0].art === 'heimweg'
    && zeilen[0].unterschrift === 'name_kennwort' && zeilen[0].erledigtAm === null && zeilen[0].entschiedenVon === null,
  JSON.stringify(zeilen.map(z => [z.status, z.unterschrift])))
check('Name, Satz und Woche liegen verschlüsselt — im Klartext steht weder der Name noch der Hinweis noch ein Tag in den drei Feldern',
  [zeilen[0].nameVerschluesselt, zeilen[0].wortlautVerschluesselt, zeilen[0].inhaltVerschluesselt].every(feld =>
    feld.length > 20 && !['Mutter', 'erklär', 'Prüflena', 'Montag', 'wochentag'].some(wort => feld.includes(wort))))
check('KERN: Einen Heimweg hat Anna damit NICHT — die Tabelle, aus der die Gruppe liest, ist leer', await heimweg(anna) === '', await heimweg(anna))

r = await hole(e1, '/api/eltern/heimweg')
const annaE1 = r.body.kinder?.find(k => k.kindId === anna)
check('Die Mutter sieht ihre zwei Kinder; bei Anna wartet die Erklärung, als ihre eigene, mit der Woche und dem Hinweis',
  r.status === 200 && gleich(r.body.kinder.map(k => k.vorname), ['Anna', 'Dora']) && annaE1.offen?.id === a1 && annaE1.offen.vonMir === true
    && annaE1.offen.status === 'eingereicht' && annaE1.offen.woche.length === 2 && annaE1.offen.woche[0].hinweis === HINWEIS
    && gleich(annaE1.heimweg, []) && gleich(annaE1.verlauf, []) && annaE1.meinName === MUTTER,
  JSON.stringify(annaE1)?.slice(0, 300))
check('Der Satz, unter dem ihr Name steht, kommt vom Server: Kind, beide Tage, was sofort gilt — und der getippte Name, bereinigt',
  annaE1.offen.wortlaut.includes('für Anna:') && annaE1.offen.wortlaut.includes('Montag 15:00 Uhr geht allein; Mittwoch 12:30 Uhr wird abgeholt')
    && annaE1.offen.wortlaut.includes('gilt sofort') && !annaE1.offen.wortlaut.includes('Prüflena') && annaE1.offen.name === 'erklär MUTTER anna',
  `${annaE1.offen.name} / ${annaE1.offen.wortlaut}`)
check('Die Kennung des Kontos geht nicht an die Seite', !JSON.stringify(r.body).includes(eltern[1].id) && !('userId' in annaE1.offen))
r = await hole(e2, '/api/eltern/heimweg')
const annaE2 = r.body.kinder?.find(k => k.kindId === anna)
check('Der Vater sieht dieselbe Erklärung — als NICHT seine —, und unterschreiben müsste er mit SEINEM Namen',
  r.status === 200 && r.body.kinder.length === 1 && annaE2.offen?.id === a1 && annaE2.offen.vonMir === false && annaE2.meinName === VATER)
r = await hole(e3, '/api/eltern/heimweg')
check('GEGENPROBE: Eine andere Familie sieht davon nichts — ihre drei Kinder, keine Erklärung, kein Wort von Anna',
  r.status === 200 && gleich(r.body.kinder.map(k => k.vorname), ['Bodo', 'Ina', 'Kurt']) && r.body.kinder.every(k => k.offen === null)
    && !JSON.stringify(r.body).includes('Prüflena') && !JSON.stringify(r.body).includes(a1))
const angelegt = (await protokoll(eltern[1].id)).filter(p => p.action === 'create')
check('Im Protokoll steht, DASS erklärt wurde — nicht was: kein Tag, keine Uhrzeit, kein Hinweis, kein Name',
  angelegt.length === 1 && angelegt[0].entityId === a1
    && gleichOhneReihenfolge(angelegt[0].details, { art: 'heimweg', sofortEntfallen: [], ersetzt: 0 }), JSON.stringify(angelegt.map(p => p.details)))

// ══ 3. Die Einrichtung entscheidet ═════════════════════════════════════════
console.log('\n=== 3. Die Einrichtung entscheidet ===')
const zugriffe = art => prisma.kitaZugriff.count({ where: { userId: uLeitung.id, art } })
const [uVor, kVor] = [await zugriffe('uebersicht'), await zugriffe('kontakte')]
r = await hole(leitung, '/api/kita/erklaerungen')
check('Die Leitung sieht, DASS für Anna etwas wartet — Kind und Zeitpunkt, kein Inhalt, kein Name der Mutter',
  r.status === 200 && r.body.offen.length === 1 && r.body.offen[0].id === a1 && r.body.offen[0].vorname === 'Anna'
    && r.body.offen[0].sofortEntfallen === false && !/Prüflena|Mutter|allein|wortlaut|woche/.test(JSON.stringify(r.body)), zeig(r))
check('Dieser Blick steht als „Übersicht" im Zugriffsprotokoll — nicht als geöffnete Akte',
  await zugriffe('uebersicht') === uVor + 1 && await zugriffe('kontakte') === kVor)
r = await hole(leitung2, '/api/kita/erklaerungen')
const beimFremden = await hole(fremd, '/api/kita/erklaerungen')
check('GEGENPROBE: Die Leitung des anderen Hauses und die eines fremden Trägers sehen sie nicht',
  r.status === 200 && r.body.offen.length === 0 && beimFremden.status === 200 && !JSON.stringify(beimFremden.body).includes(a1), `${zeig(r)} / ${zeig(beimFremden)}`)
r = await hole(f1, '/api/kita/erklaerungen')
check('Die Fachkraft sieht die Liste nicht: 403', r.status === 403, zeig(r))
r = await hole(leitung, `/api/kita/erklaerungen?kindId=${anna}`)
check('Mit dem Kind: die Erklärung mit Inhalt — der getippte Name, daneben der, unter dem die Einrichtung das Konto führt, der Satz, die Woche',
  r.status === 200 && r.body.erklaerungen.length === 1 && r.body.erklaerungen[0].name === 'erklär MUTTER anna'
    && r.body.erklaerungen[0].gefuehrtAls === MUTTER && r.body.erklaerungen[0].woche[0].hinweis === HINWEIS
    && r.body.erklaerungen[0].wortlaut.includes('für Anna:') && !('userId' in r.body.erklaerungen[0]), zeig(r))
check('… und DAS steht als geöffnete Akte im Zugriffsprotokoll, mit dem Kind',
  await zugriffe('kontakte') === kVor + 1
    && await prisma.kitaZugriff.count({ where: { userId: uLeitung.id, art: 'kontakte', kindId: anna } }) === 1)
r = await hole(leitung2, `/api/kita/erklaerungen?kindId=${anna}`)
check('GEGENPROBE: Die Leitung des anderen Hauses bekommt für Anna 404', r.status === 404, zeig(r))

// §360 Dasselbe dort, wo die Seite der Leitung es liest: in der Übersicht und in der Akte.
const [uVor2, kVor2] = [await zugriffe('uebersicht'), await zugriffe('kontakte')]
let offene = await wartend(leitung)
check('§360 In der ÜBERSICHT der Leitung steht, dass für Anna etwas wartet — GENAU diese Felder: Kind, Haus, Zeitpunkt; kein Inhalt, kein Name, kein Konto',
  Array.isArray(offene) && offene.length === 1 && felder(offene[0]) === FELDER_OFFEN && offene[0].id === a1 && offene[0].kindId === anna
    && offene[0].vorname === 'Anna' && offene[0].nachname === NACHNAME && offene[0].locationId === H1 && offene[0].art === 'heimweg'
    && offene[0].sofortEntfallen === false && !Number.isNaN(Date.parse(offene[0].eingereichtAm))
    && !/Prüflena|MUTTER|Mutter|15:00/.test(JSON.stringify(offene)) && !JSON.stringify(offene).includes(eltern[1].id), kurz(offene))
check('… und dieser Blick ist EIN Eintrag „Übersicht" im Zugriffsprotokoll, keine geöffnete Akte',
  await zugriffe('uebersicht') === uVor2 + 1 && await zugriffe('kontakte') === kVor2)
const beimTraeger = await wartend(traeger), beimTraegerZwei = await wartend(traeger, H2)
const beiZwei = await wartend(leitung2), beimFremdenTraeger = await wartend(fremd)
r = await hole(f1, '/api/kita/uebersicht')
check('GEGENPROBE: Der Träger sieht sie auch — nach Haus zwei gefragt nicht; die Leitung von Haus zwei und ein fremder Träger sehen sie nicht, die Fachkraft bekommt die Übersicht gar nicht (403)',
  beimTraeger?.some(o => o.id === a1) && gleich(beimTraegerZwei, []) && gleich(beiZwei, [])
    && Array.isArray(beimFremdenTraeger) && !beimFremdenTraeger.some(o => o.id === a1 || o.kindId === anna) && r.status === 403,
  `Träger ${kurz(beimTraeger, 120)} · Haus zwei ${kurz(beimTraegerZwei, 60)} · Leitung zwei ${kurz(beiZwei, 60)} · fremd ${kurz(beimFremdenTraeger, 60)} · Fachkraft ${r.status}`)
const akteAnna = await akteVon(anna)
const nachAkte = await zugriffe('kontakte')
const ausListe = (await hole(leitung, `/api/kita/erklaerungen?kindId=${anna}`)).body.erklaerungen
check('§360 Die AKTE bringt die Erklärung mit — GENAU diese Felder: der getippte Name, der geführte, der Satz, die Woche mit dem Hinweis; statt des Kontos eine laufende Nummer',
  akteAnna.erklaerungen?.length === 1 && felder(akteAnna.erklaerungen[0]) === FELDER_AKTE && akteAnna.erklaerungen[0].id === a1
    && akteAnna.erklaerungen[0].name === 'erklär MUTTER anna' && akteAnna.erklaerungen[0].gefuehrtAls === MUTTER && akteAnna.erklaerungen[0].zugang === 1
    && akteAnna.erklaerungen[0].status === 'eingereicht' && akteAnna.erklaerungen[0].wortlaut.includes('für Anna:')
    && akteAnna.erklaerungen[0].woche.length === 2 && akteAnna.erklaerungen[0].woche[0].hinweis === HINWEIS
    && !JSON.stringify(akteAnna.erklaerungen).includes(eltern[1].id), kurz(akteAnna.erklaerungen))
check('… Feld für Feld dasselbe wie die Abfrage mit dem Kind: EINE Stelle liest es, zwei geben es aus', gleich(akteAnna.erklaerungen, ausListe), kurz(ausListe))
check('Das Öffnen der Akte ist EIN Eintrag im Zugriffsprotokoll — die Erklärungen darin zählen nicht noch einmal', nachAkte === kVor2 + 1, `${nachAkte - kVor2}`)
const akteDora = await akteVon(dora)
r = await hole(leitung2, `/api/kita/kinder/${anna}`)
check('GEGENPROBE: In Doras Akte steht eine leere Liste — und die Leitung von Haus zwei bekommt Annas Akte nicht (404)',
  gleich(akteDora.erklaerungen, []) && r.status === 404 && !('erklaerungen' in r.body), `${kurz(akteDora.erklaerungen, 80)} · ${zeig(r)}`)

const wer = [[f1, 403, 'die Fachkraft'], [leitung2, 404, 'die Leitung des anderen Hauses'], [fremd, 404, 'ein fremder Träger'], [e1, 403, 'die Mutter selbst']]
for (const [cookie, status, name] of wer) {
  r = await uebernimm(cookie, a1, anna, leitung)
  check(`Übernehmen darf nicht: ${name} (${status})`, r.status === status, zeig(r))
}
r = await entscheide(leitung, a1, { aktion: 'verschieben' })
check('Eine Aktion, die es nicht gibt: 400', r.status === 400, zeig(r))
r = await entscheide(leitung, a1, { aktion: 'ablehnen', grund: '   ' })
check('Ablehnen ohne einen Satz: 400', r.status === 400 && /Satz/.test(r.body.error ?? ''), zeig(r))
r = await uebernimm(leitung, 'gibt-es-nicht', anna)
check('Eine Erklärung, die es nicht gibt: 404', r.status === 404, zeig(r))
check('Nach all dem wartet die Erklärung noch, und Anna hat keinen Heimweg',
  (await erklaerungen(anna))[0].status === 'eingereicht' && await heimweg(anna) === '')

r = await uebernimm(leitung, a1, anna)
check('Die Leitung übernimmt: 200 — zwei Tage geschrieben, beide Eltern benachrichtigt',
  r.status === 200 && r.body.status === 'uebernommen' && r.body.geaendert === 2 && gleich(r.body.benachrichtigt, { eltern: 2 }), zeig(r))
check('KERN: JETZT hat Anna ihren Heimweg — genau die erklärte Woche', await heimweg(anna) === '1 15:00 allein | 3 12:30 abholung', await heimweg(anna))
const zeilenAnna = await prisma.kindHeimweg.findMany({ where: { kindId: anna }, orderBy: { wochentag: 'asc' } })
check('Eingetragen hat ihn, wer übernommen hat — die Leitung, nicht das Konto der Mutter; der Hinweis liegt verschlüsselt',
  zeilenAnna.every(z => z.eingetragenVon === uLeitung.id) && !zeilenAnna[0].hinweisVerschluesselt.includes('Prüflena'))
zeilen = await erklaerungen(anna)
check('Die Erklärung ist übernommen: von wem und seit wann steht in der Zeile',
  zeilen[0].status === 'uebernommen' && zeilen[0].entschiedenVon === uLeitung.id && zeilen[0].erledigtAm instanceof Date)
r = await hole(e2, '/api/eltern/kinder')
check('Beim Vater steht der Heimweg jetzt unter „Meine Kinder" — die Seite liest dieselbe Tabelle wie vorher',
  r.status === 200 && r.body.kinder.find(k => k.id === anna)?.heimweg?.length === 2
    && r.body.kinder.find(k => k.id === anna).heimweg[0].hinweis === HINWEIS, JSON.stringify(r.body.kinder?.[0]?.heimweg))
r = await uebernimm(leitung, a1, anna)
const nochmalAblehnen = await entscheide(leitung, a1, { aktion: 'ablehnen', grund: 'Zu spät.' })
check('Ein zweites Mal entscheiden geht nicht: 409, nicht_mehr_offen — beim Übernehmen wie beim Ablehnen',
  r.status === 409 && r.body.grund === 'nicht_mehr_offen' && nochmalAblehnen.status === 409 && (await erklaerungen(anna))[0].status === 'uebernommen', zeig(r))
r = await entscheide(leitung, a1, { aktion: 'uebernehmen', fassung: akteAnna.heimwegFassung })
check('§360 … auch mit der Fassung von VOR der Übernahme lautet die Antwort „nicht mehr offen": Was mit der Erklärung selbst ist, geht dem Stand der Akte vor — sonst hieße es „bitte noch einmal ansehen" über etwas, das längst entschieden ist',
  r.status === 409 && r.body.grund === 'nicht_mehr_offen', zeig(r))
r = await zieheZurueck(e1, a1)
check('Zurückziehen lässt sich eine übernommene Erklärung auch nicht mehr: 409', r.status === 409 && r.body.grund === 'nicht_mehr_offen', zeig(r))
const entschieden = await protokoll(uLeitung.id)
check('Im Protokoll der Leitung: übernommen, und welche Tage sich in der Akte geändert haben — nicht, was dort steht',
  entschieden.length === 1 && gleichOhneReihenfolge(entschieden[0].details, { status: 'uebernommen', heimweg: { geaendert: [1, 3], entfernt: [] } }),
  JSON.stringify(entschieden.map(p => p.details)))
offene = await wartend(leitung)
const akteDanach = await akteVon(anna)
check('§360 Nach der Entscheidung wartet in der Übersicht nichts mehr; in der Akte BLEIBT die Erklärung stehen — als übernommen, mit dem Zeitpunkt, neben der Woche, die jetzt gilt',
  gleich(offene, []) && akteDanach.erklaerungen.length === 1 && akteDanach.erklaerungen[0].id === a1 && akteDanach.erklaerungen[0].status === 'uebernommen'
    && !Number.isNaN(Date.parse(akteDanach.erklaerungen[0].erledigtAm ?? '')) && akteDanach.heimweg.length === 2,
  `${kurz(offene, 80)} · ${kurz(akteDanach.erklaerungen?.map(e => [e.status, e.erledigtAm]))}`)

// ══ 4. Die sichere Richtung wartet nicht ═══════════════════════════════════
console.log('\n=== 4. Die sichere Richtung wartet nicht ===')
const j = min(jetzt)
await prisma.scheduleEntry.create({
  data: { employeeId: F1, shiftId: SCHICHT, date: heute, locationId: H1, gruppe: G1, startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120) },
})
await prisma.timeLog.create({ data: { employeeId: F1, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })
check('(Ausgangslage) Die Fachkraft ist im Dienst und sieht die Liste ihrer Gruppe', (await hole(f1, '/api/kita/gruppe')).status === 200)
const mittwochVorher = zeilenAnna[1]
// §357 Die Leitung hat Annas Akte gerade offen — in ihren Zeilen stehen der Montag („allein") und der Mittwoch.
const akteVorher = await akteVon(anna)
r = await reiche(e2, anna, [{ wochentag: 3, um: '12:30', art: 'abholung' }], VATER)
const a2 = r.body.id
check('Der Vater erklärt die Woche OHNE den Montag: 201 — und der Server sagt, dass der Montag sofort entfallen ist',
  r.status === 201 && gleich(r.body.sofortEntfallen, [1]), zeig(r))
check('KERN: Annas „Montag allein" ist WEG, bevor irgendjemand in der Einrichtung etwas getan hat — der Mittwoch steht',
  await heimweg(anna) === '3 12:30 abholung', await heimweg(anna))
check('Der Mittwoch ist dieselbe Zeile wie vorher — nicht gelöscht und neu geschrieben',
  (await prisma.kindHeimweg.findFirst({ where: { kindId: anna, wochentag: 3 } }))?.id === mittwochVorher.id)
check('Die Gruppe im Dienst hat einen Hinweis bekommen — dazu die Mutter und die Leitung',
  gleich(r.body.benachrichtigt, { eltern: 1, leitung: 1, gruppe: 1 }), JSON.stringify(r.body.benachrichtigt))
check('In der Zeile steht, welcher Tag sofort entfiel; die Erklärung selbst wartet noch',
  gleich((await erklaerungen(anna))[1].sofortEntfallen, [1]) && (await erklaerungen(anna))[1].status === 'eingereicht')
r = await hole(leitung, '/api/kita/erklaerungen')
check('Die Leitung sieht an der wartenden Erklärung, dass damit schon etwas entfallen ist',
  r.body.offen.length === 1 && r.body.offen[0].id === a2 && r.body.offen[0].sofortEntfallen === true, zeig(r))
offene = await wartend(leitung)
const akteZwei = await akteVon(anna)
check('§360 … auch in der Übersicht: DASS damit schon etwas entfallen ist. WELCHER Tag, steht erst in der Akte',
  offene.length === 1 && offene[0].id === a2 && offene[0].sofortEntfallen === true && gleich(akteZwei.erklaerungen[0].sofortEntfallen, [1]),
  `${kurz(offene)} · ${kurz(akteZwei.erklaerungen?.[0]?.sofortEntfallen)}`)
check('§360 In der Akte stehen jetzt zwei, die neueste zuerst — die Mutter ist Zugang 1, der Vater Zugang 2: gezählt wird von der ÄLTESTEN Erklärung her, die Nummer der Mutter bleibt',
  gleich(akteZwei.erklaerungen.map(e => [e.id, e.status, e.zugang, e.gefuehrtAls]), [[a2, 'eingereicht', 2, VATER], [a1, 'uebernommen', 1, MUTTER]])
    && akteZwei.erklaerungen.every(e => felder(e) === FELDER_AKTE)
    && ![eltern[1].id, eltern[2].id].some(id => JSON.stringify(akteZwei.erklaerungen).includes(id)),
  kurz(akteZwei.erklaerungen?.map(e => [e.id === a2 ? 'a2' : e.id === a1 ? 'a1' : e.id, e.status, e.zugang, e.gefuehrtAls])))

// §357 Die Akte, die die Leitung VOR der Erklärung geöffnet hatte: Sie ändert den Hinweis am Mittwoch und speichert —
// die ganze Woche, wie immer, und in ihren Zeilen steht der Montag noch.
r = await inAkteSpeichern(anna, akteVorher.heimweg.map(h => h.wochentag === 3 ? { ...h, hinweis: 'holt die Oma' } : h), akteVorher.heimwegFassung)
check('KERN: Die Leitung hatte Annas Akte schon vorher offen und speichert von dort aus — mit dem Montag in ihren Zeilen: abgewiesen (409, inzwischen_geaendert), der Montag kommt NICHT zurück',
  akteVorher.heimweg.some(h => h.wochentag === 1 && h.art === 'allein')
    && r.status === 409 && r.body.grund === 'inzwischen_geaendert' && await heimweg(anna) === '3 12:30 abholung', `${zeig(r)} · ${await heimweg(anna)}`)
const akteNeu = await akteVon(anna)
r = await inAkteSpeichern(anna, akteNeu.heimweg, akteNeu.heimwegFassung)
check('GEGENPROBE: Neu gelesen und von dort aus gespeichert: 200 — in dem, was sie jetzt liest, steht der Montag nicht mehr, und die Fassung ist eine andere',
  r.status === 200 && r.body.geaendert === 0 && !akteNeu.heimweg.some(h => h.wochentag === 1)
    && akteNeu.heimwegFassung !== akteVorher.heimwegFassung && await heimweg(anna) === '3 12:30 abholung', zeig(r))

// Bodo: Die Leitung hat Dienstag 14:00 allein und Donnerstag 12:00 „wird abgeholt" eingetragen.
r = await trageEin(bodo, [{ wochentag: 2, um: '14:00', art: 'allein' }, { wochentag: 4, um: '12:00', art: 'abholung' }])
check('(Ausgangslage) Die Leitung trägt Bodos Woche in der Akte ein — über dieselbe Stelle, die auch das Übernehmen schreibt',
  r.status === 200 && await heimweg(bodo) === '2 14:00 allein | 4 12:00 abholung', zeig(r))
r = await reiche(e3, bodo, [{ wochentag: 2, um: '16:00', art: 'allein' }], MUTTER3)
const b1 = r.body.id
check('GEGENPROBE: Eine ANDERE UHRZEIT für „allein" und ein „wird abgeholt", das wegfällt, entfallen NICHT sofort — nichts ist entfallen, die Gruppe erfährt nichts',
  r.status === 201 && gleich(r.body.sofortEntfallen, []) && r.body.benachrichtigt.gruppe === 0 && r.body.benachrichtigt.eltern === 0, zeig(r))
check('… und Bodos Woche steht unverändert da: Dienstag weiter um 14:00, der Donnerstag auch', await heimweg(bodo) === '2 14:00 allein | 4 12:00 abholung', await heimweg(bodo))

r = await zieheZurueck(e1, a2)
check('Die Mutter kann die Erklärung des Vaters nicht zurückziehen: 403, nicht_die_eigene', r.status === 403 && r.body.grund === 'nicht_die_eigene', zeig(r))
r = await zieheZurueck(e3, a2)
check('Eine andere Familie bekommt für sie 404', r.status === 404, zeig(r))
r = await sende(e2, `/api/eltern/heimweg/${a2}`, 'PATCH', { aktion: 'loeschen' })
check('Eine Aktion, die es nicht gibt: 400', r.status === 400 && (await erklaerungen(anna))[1].status === 'eingereicht', zeig(r))
r = await zieheZurueck(e2, a2)
check('Der Vater zieht sie zurück — ohne Kennwort: 200', r.status === 200 && (await erklaerungen(anna))[1].status === 'zurueckgezogen'
  && (await erklaerungen(anna))[1].erledigtAm instanceof Date, zeig(r))
check('KERN: Der Montag kommt damit NICHT zurück — ein „geht allein" entsteht nur, wenn die Einrichtung es übernimmt',
  await heimweg(anna) === '3 12:30 abholung', await heimweg(anna))
offene = await wartend(leitung)
check('§360 Zurückgezogen: Für Anna wartet in der Übersicht nichts mehr — Bodos Erklärung steht weiter da',
  gleich(offene.map(o => o.id), [b1]), kurz(offene.map(o => [o.vorname, o.id])))
r = await zieheZurueck(e2, a2)
const zuSpaet = await uebernimm(leitung, a2, anna)
check('Ein zweites Mal zurückziehen: 409 — und übernehmen lässt sich eine zurückgezogene nicht mehr (409)',
  r.status === 409 && zuSpaet.status === 409 && zuSpaet.body.grund === 'nicht_mehr_offen' && await heimweg(anna) === '3 12:30 abholung', `${zeig(r)} / ${zeig(zuSpaet)}`)

// ══ 5. Eine offene je Kind — und die Ablehnung ═════════════════════════════
console.log('\n=== 5. Eine offene je Kind — und die Ablehnung ===')
r = await reiche(e1, anna, [{ wochentag: 1, um: '15:00', art: 'allein' }, { wochentag: 3, um: '12:30', art: 'abholung' }], MUTTER)
const a3 = r.body.id
check('Die Mutter erklärt den Montag wieder: 201 — er wartet, wie jedes neue „allein"', r.status === 201 && gleich(r.body.sofortEntfallen, []) && await heimweg(anna) === '3 12:30 abholung', zeig(r))
r = await reiche(e2, anna, [{ wochentag: 1, um: '16:00', art: 'allein' }, { wochentag: 3, um: '12:30', art: 'abholung' }], VATER)
const a4 = r.body.id
zeilen = await erklaerungen(anna)
check('Der Vater erklärt etwas anderes: Die Erklärung der Mutter ist damit ERSETZT — es bleibt bei einer offenen',
  r.status === 201 && r.body.ersetzt === 1 && zeilen.find(z => z.id === a3).status === 'ersetzt' && zeilen.find(z => z.id === a3).erledigtAm instanceof Date
    && zeilen.filter(z => z.status === 'eingereicht').length === 1 && zeilen.find(z => z.id === a4).status === 'eingereicht', JSON.stringify(zeilen.map(z => z.status)))
const akteDrei = await akteVon(anna)
check('§360 Zwei Eltern, zwei Erklärungen: In der Akte steht die offene des Vaters (Zugang 2) und DIREKT davor die ersetzte der Mutter (Zugang 1), mit einer anderen Uhrzeit — daran erkennt die Seite, dass zwei Sorgeberechtigte Verschiedenes erklärt haben',
  gleich(akteDrei.erklaerungen.slice(0, 2).map(e => [e.id, e.status, e.zugang]), [[a4, 'eingereicht', 2], [a3, 'ersetzt', 1]])
    && akteDrei.erklaerungen[0].woche[0].um === '16:00' && akteDrei.erklaerungen[1].woche[0].um === '15:00',
  kurz(akteDrei.erklaerungen?.slice(0, 2).map(e => [e.status, e.zugang, e.woche?.[0]?.um])))
offene = await wartend(leitung)
check('… in der Übersicht ist es für Anna EINE (die des Vaters); Bodos ältere steht davor — die älteste zuerst',
  gleich(offene.map(o => o.id), [b1, a4]), kurz(offene.map(o => [o.vorname, o.id])))
r = await uebernimm(leitung, a3, anna)
check('Die ersetzte lässt sich nicht mehr übernehmen: 409', r.status === 409 && r.body.grund === 'nicht_mehr_offen', zeig(r))
const GRUND = 'Bitte sprechen Sie beide mit uns – die Erklärungen widersprechen sich (Prüfgrund).'
r = await entscheide(leitung, a4, { aktion: 'ablehnen', grund: `  ${GRUND}  ` })
check('Die Leitung lehnt mit einem Satz ab: 200 — beide Eltern benachrichtigt, an der Akte ändert sich nichts',
  r.status === 200 && r.body.status === 'abgelehnt' && r.body.geaendert === 0 && gleich(r.body.benachrichtigt, { eltern: 2 }) && await heimweg(anna) === '3 12:30 abholung', zeig(r))
zeilen = await erklaerungen(anna)
check('Der Satz liegt verschlüsselt bei der Erklärung', zeilen.find(z => z.id === a4).status === 'abgelehnt' && !zeilen.find(z => z.id === a4).grundVerschluesselt.includes('Prüfgrund'))
const akteVier = await akteVon(anna)
check('§360 In der Akte steht der Satz bei der abgelehnten Erklärung, lesbar für die Leitung — bei den anderen steht keiner',
  akteVier.erklaerungen[0].id === a4 && akteVier.erklaerungen[0].status === 'abgelehnt' && akteVier.erklaerungen[0].grund === GRUND
    && akteVier.erklaerungen.slice(1).every(e => e.grund === null), kurz(akteVier.erklaerungen?.map(e => [e.status, e.grund])))
r = await hole(e1, '/api/eltern/heimweg')
const verlauf = r.body.kinder.find(k => k.kindId === anna)
check('Beide Eltern lesen den Satz im Verlauf — die neueste Erklärung zuerst, nichts wartet mehr',
  verlauf.offen === null && gleich(verlauf.verlauf.map(v => v.status), ['abgelehnt', 'ersetzt', 'zurueckgezogen', 'uebernommen'])
    && verlauf.verlauf[0].grund === GRUND && verlauf.verlauf[0].vonMir === false && verlauf.verlauf[1].vonMir === true
    && (await hole(e2, '/api/eltern/heimweg')).body.kinder[0].verlauf[0].grund === GRUND, JSON.stringify(verlauf.verlauf.map(v => [v.status, v.grund])))

// §360 Übernommen wird von dem Stand der Akte aus, neben dem die Erklärung stand. Die Leitung hat Bodos Akte offen:
// Dienstag 14:00 allein, Donnerstag 12:00 „wird abgeholt" — daneben die Erklärung „Dienstag 16:00 allein".
const bodoGesehen = await fassungVon(bodo, leitung)
r = await entscheide(leitung, b1, { aktion: 'uebernehmen' })
const keineFassung = await entscheide(leitung, b1, { aktion: 'uebernehmen', fassung: 'keine-fassung' })
check('§360 Übernehmen OHNE die Angabe, neben welchem Stand der Akte die Erklärung stand: 400, fassung_fehlt — ebenso mit einer, die keine ist; nichts ist entschieden, nichts geschrieben',
  r.status === 400 && r.body.grund === 'fassung_fehlt' && keineFassung.status === 400 && keineFassung.body.grund === 'fassung_fehlt'
    && (await erklaerungen(bodo))[0].status === 'eingereicht' && await heimweg(bodo) === '2 14:00 allein | 4 12:00 abholung',
  `${zeig(r)} / ${zeig(keineFassung)} · ${await heimweg(bodo)}`)
// Ein zweites Gerät der Einrichtung trägt inzwischen den Freitag in die Akte ein.
r = await trageEin(bodo, [{ wochentag: 2, um: '14:00', art: 'allein' }, { wochentag: 4, um: '12:00', art: 'abholung' }, { wochentag: 5, um: '13:00', art: 'abholung' }])
const freitagDa = await heimweg(bodo)
r = await entscheide(leitung, b1, { aktion: 'uebernehmen', fassung: bodoGesehen })
check('KERN §360: Die Leitung übernimmt von dem Stand aus, den sie gesehen hat — inzwischen steht in der Akte ein Freitag, den sie nie unter „entfällt" gelesen hat: abgewiesen (409, inzwischen_geaendert), der Freitag BLEIBT, die Erklärung wartet weiter',
  freitagDa === '2 14:00 allein | 4 12:00 abholung | 5 13:00 abholung'
    && r.status === 409 && r.body.grund === 'inzwischen_geaendert' && await heimweg(bodo) === freitagDa
    && (await erklaerungen(bodo))[0].status === 'eingereicht' && (await protokoll(uLeitung.id)).every(z => z.entityId !== b1),
  `${zeig(r)} · ${await heimweg(bodo)}`)
r = await uebernimm(leitung, b1, bodo)
check('GEGENPROBE: Neu gelesen und von dort aus übernommen: 200 — der Dienstag steht jetzt auf 16:00, Donnerstag UND Freitag sind entfernt: drei Änderungen, und alle drei standen in dem, was die Akte dazu geliefert hat',
  r.status === 200 && r.body.geaendert === 3 && await heimweg(bodo) === '2 16:00 allein', `${zeig(r)} ${await heimweg(bodo)}`)

// ══ 6. Nicht beliebig viele ════════════════════════════════════════════════
console.log('\n=== 6. Nicht beliebig viele ===')
const status6 = []
for (let n = 0; n < 6; n++) status6.push((await reiche(e1, dora, [{ wochentag: 5, um: `1${n}:00`, art: 'abholung' }], MUTTER)).status)
r = await reiche(e1, dora, [], MUTTER)
check('Fünf Erklärungen für Dora nimmt das Programm an einem Tag an, die sechste und siebte nicht (429, zu_viele)',
  gleich(status6, [201, 201, 201, 201, 201, 429]) && r.status === 429 && r.body.grund === 'zu_viele' && await anzahl(dora) === 5, `${status6} ${zeig(r)}`)
zeilen = await erklaerungen(dora)
check('Von den fünf wartet EINE — die letzte; die vier davor sind ersetzt',
  gleich(zeilen.map(z => z.status), ['ersetzt', 'ersetzt', 'ersetzt', 'ersetzt', 'eingereicht']))
r = await reiche(e1, anna, [{ wochentag: 3, um: '12:30', art: 'abholung' }], MUTTER)
check('GEGENPROBE: Die Grenze zählt je Kind — für Anna (heute ihre fünfte) geht es weiter', r.status === 201, zeig(r))
// Die sichere Richtung scheitert an keiner Zählung: Die Leitung trägt für Dora „Freitag allein" ein, die Grenze ist erreicht.
await trageEin(dora, [{ wochentag: 5, um: '15:00', art: 'allein' }])
r = await reiche(e1, dora, [{ wochentag: 5, um: '15:00', art: 'allein' }], MUTTER)
check('(Ausgangslage) Dora geht freitags allein; eine Erklärung, mit der nichts entfällt, wird weiter abgewiesen (429)',
  r.status === 429 && await heimweg(dora) === '5 15:00 allein' && await anzahl(dora) === 5, `${zeig(r)} ${await heimweg(dora)}`)
r = await reiche(e1, dora, [], MUTTER)
check('KERN: Nimmt die Mutter das „allein" zurück, gilt die Grenze NICHT — 201, der Freitag ist sofort weg',
  r.status === 201 && gleich(r.body.sofortEntfallen, [5]) && await heimweg(dora) === '' && await anzahl(dora) === 6, `${zeig(r)} ${await heimweg(dora)}`)
r = await reiche(e1, dora, [], MUTTER)
check('GEGENPROBE: Dieselbe Erklärung noch einmal — jetzt entfällt nichts mehr, und die Grenze gilt wieder (429)', r.status === 429 && await anzahl(dora) === 6, zeig(r))
await prisma.kindErklaerung.updateMany({ where: { kindId: dora }, data: { createdAt: new Date(Date.now() - 25 * 3600 * 1000) } })
r = await reiche(e1, dora, [], MUTTER)
check('GEGENPROBE: Liegen sie länger als einen Tag zurück, nimmt es wieder an — die leere Woche („kein fester Heimweg") ist eine Erklärung wie jede andere',
  r.status === 201 && await anzahl(dora) === 7, zeig(r))
r = await hole(e1, '/api/eltern/heimweg')
check('Ihr Satz sagt es so: „Es soll kein fester Heimweg mehr gelten."',
  r.body.kinder.find(k => k.kindId === dora).offen.wortlaut.includes('Es soll kein fester Heimweg mehr gelten.')
    && gleich(r.body.kinder.find(k => k.kindId === dora).offen.woche, []))

// ══ 6b. Wer erklärt hat, muss es beim Übernehmen noch dürfen ══════════════
console.log('\n=== 6b. Wer erklärt hat, muss es beim Übernehmen noch dürfen ===')
// Hugo, Haus zwei: Zwischen Einreichen und Entscheiden nimmt die Einrichtung der Mutter das Sorgerecht aus der Akte.
r = await reiche(e6, hugo, [{ wochentag: 1, um: '15:00', art: 'allein' }], 'Erklär Mutter Hugo')
const h1 = r.body.id
const beiEins = await wartend(leitung), beiZweiHugo = await wartend(leitung2)
const beimTraegerAlle = await wartend(traeger), beimTraegerNurZwei = await wartend(traeger, H2)
check('§360 Jede Leitung sieht die wartenden Erklärungen IHRES Hauses: Haus zwei nur Hugos, Haus eins Annas und Doras und nicht Hugos; der Träger alle drei — und nach Haus zwei gefragt nur Hugos',
  gleich(beiZweiHugo.map(o => o.id), [h1]) && beiZweiHugo[0].locationId === H2
    && gleich(beiEins.map(o => o.kindId).sort(), [anna, dora].sort())
    && [anna, dora, hugo].every(id => beimTraegerAlle.filter(o => o.kindId === id).length === 1)
    && gleich(beimTraegerNurZwei.map(o => o.id), [h1]),
  `Haus eins ${kurz(beiEins.map(o => o.vorname))} · Haus zwei ${kurz(beiZweiHugo.map(o => o.vorname))} · Träger ${kurz(beimTraegerAlle.map(o => o.vorname))} · Träger, Haus zwei ${kurz(beimTraegerNurZwei.map(o => o.vorname))}`)
await prisma.kindKontakt.update({ where: { id: kHugo }, data: { sorgeberechtigt: false } })
r = await uebernimm(leitung2, h1, hugo)
check('Wer erklärt hat, ist nicht mehr als sorgeberechtigt eingetragen: Übernehmen geht nicht (409, nicht_mehr_berechtigt) — Hugo hat keinen Heimweg, die Erklärung wartet',
  r.status === 409 && r.body.grund === 'nicht_mehr_berechtigt' && await heimweg(hugo) === '' && (await erklaerungen(hugo))[0].status === 'eingereicht', zeig(r))
await prisma.kindKontakt.update({ where: { id: kHugo }, data: { sorgeberechtigt: true, status: 'gemeldet' } })
r = await uebernimm(leitung2, h1, hugo)
check('Ebenso, wenn der Kontakt nicht (mehr) bestätigt ist: 409', r.status === 409 && r.body.grund === 'nicht_mehr_berechtigt' && await heimweg(hugo) === '', zeig(r))
await prisma.kindKontakt.update({ where: { id: kHugo }, data: { status: 'bestaetigt' } })
r = await uebernimm(leitung2, h1, hugo)
check('GEGENPROBE: Steht das Sorgerecht wieder in der Akte, übernimmt die Leitung von Haus zwei dieselbe Erklärung (200) — Hugo geht montags allein',
  r.status === 200 && await heimweg(hugo) === '1 15:00 allein', `${zeig(r)} ${await heimweg(hugo)}`)
r = await reiche(e6, hugo, [{ wochentag: 1, um: '15:00', art: 'allein' }, { wochentag: 2, um: '15:00', art: 'allein' }], 'Erklär Mutter Hugo')
const h2 = r.body.id
await prisma.kindKontakt.update({ where: { id: kHugo }, data: { sorgeberechtigt: false } })
r = await entscheide(leitung2, h2, { aktion: 'ablehnen', grund: 'Das Sorgerecht hat sich geändert.' })
check('ABLEHNEN lässt sich eine solche Erklärung weiterhin (200) — eine Nachricht bekommt niemand: Es gibt kein Konto mehr, das für Hugo sorgeberechtigt ist',
  r.status === 200 && r.body.status === 'abgelehnt' && gleich(r.body.benachrichtigt, { eltern: 0 }) && await heimweg(hugo) === '1 15:00 allein', zeig(r))
await prisma.kindKontakt.update({ where: { id: kHugo }, data: { sorgeberechtigt: true } })

// ══ 7. In der Auskunft ═════════════════════════════════════════════════════
console.log('\n=== 7. In der Auskunft ===')
const auskunft = await hole(traeger, `/api/kita/kinder/${anna}/auskunft`)
const block = auskunft.body.bloecke?.find(b => b.id === 'erklaerungen')
const wort = (nr, name) => block?.zeilen?.[nr]?.find(f => f.name === name)?.wert
const kennwort = t => /^[a-zäöü]/.test(t) || /[a-zäöü][A-ZÄÖÜ]/.test(t) || t.includes('_')
check('In Annas Auskunft steht ein Abschnitt „Erklärungen zum Heimweg" mit allen fünf — GENAU diese Felder, ein neues fiele hier auf',
  auskunft.status === 200 && block?.bezeichnung === 'Erklärungen zum Heimweg' && block.anzahl === 5
    && block.daten.every(d => Object.keys(d).sort().join() === 'eingereichtAm,erklaert,erklaertVon,grund,hinweise,seit,sofortEntfallen,stand,unterschrift,wortlaut'),
  JSON.stringify(block?.daten?.[0] ?? null).slice(0, 300))
check('In Worten, die älteste zuerst: wer erklärt hat, womit unterschrieben, die Woche, der Hinweis, der Stand — kein Feldname der Datenbank',
  wort(0, 'Erklärt von') === 'erklär MUTTER anna' && wort(0, 'Unterschrieben mit') === 'Name und Kennwort'
    && wort(0, 'Erklärt wurde') === 'Mo 15:00 allein · Mi 12:30 wird abgeholt' && wort(0, 'Hinweise zu den Tagen') === `Montag: ${HINWEIS}`
    && wort(0, 'Stand') === 'von der Einrichtung übernommen' && wort(0, 'Wortlaut').includes('für Anna:')
    && block.zeilen.flat().every(f => !kennwort(f.name)), JSON.stringify(block?.zeilen?.[0]))
check('Beim Vater: welcher Tag sofort entfiel; bei der abgelehnten: der Satz der Einrichtung',
  wort(1, '„Geht allein" sofort entfallen am') === 'Montag' && wort(1, 'Stand') === 'zurückgezogen'
    && wort(3, 'Stand') === 'von der Einrichtung nicht übernommen' && wort(3, 'Begründung der Einrichtung') === GRUND
    && wort(0, 'Begründung der Einrichtung') === '—', JSON.stringify([wort(1, '„Geht allein" sofort entfallen am'), wort(3, 'Begründung der Einrichtung')]))
check('Die Kennung eines Kontos steht in diesem Abschnitt nicht — weder die der Eltern noch die der Leitung, die entschieden hat',
  ![eltern[1].id, eltern[2].id, uLeitung.id].some(id => JSON.stringify(block).includes(id)))
r = await hole(traeger, `/api/kita/kinder/${cleo}/auskunft`)
check('GEGENPROBE: Bei Cleo steht der Abschnitt unter „dazu ist nichts gespeichert"',
  r.status === 200 && !r.body.bloecke.some(b => b.id === 'erklaerungen') && r.body.ohneDaten.includes('Erklärungen zum Heimweg'))

// ══ 8. Was geht, wenn es Zeit ist ══════════════════════════════════════════
console.log('\n=== 8. Was geht, wenn es Zeit ist ===')
const lauf = async () => (await sende(traeger, '/api/kita/aufraeumen', 'POST', {}))
const vorTagen = n => new Date(Date.now() - n * 86400000)
// Kurt bekommt vier Erklärungen: K1 übernommen, K2 abgelehnt, K3 zurückgezogen, K4 offen.
const k = []
r = await reiche(e3, kurt, [{ wochentag: 1, um: '15:00', art: 'allein' }], MUTTER3); k.push(r.body.id)
await uebernimm(leitung, k[0], kurt)
r = await reiche(e3, kurt, [{ wochentag: 1, um: '15:00', art: 'allein' }, { wochentag: 2, um: '15:00', art: 'allein' }], MUTTER3); k.push(r.body.id)
await entscheide(leitung, k[1], { aktion: 'ablehnen', grund: 'Dienstags ist die AG.' })
r = await reiche(e3, kurt, [{ wochentag: 1, um: '15:30', art: 'allein' }], MUTTER3); k.push(r.body.id)
await zieheZurueck(e3, k[2])
r = await reiche(e3, kurt, [{ wochentag: 1, um: '16:00', art: 'allein' }], MUTTER3); k.push(r.body.id)
// In der Reihenfolge K1 bis K4 — nicht nach dem Zeitpunkt: Den stellt diese Prüfung gleich selbst um.
const standKurt = async () => {
  const da = await erklaerungen(kurt)
  return k.map(id => da.find(z => z.id === id)?.status ?? 'weg').join(',')
}
check('(Ausgangslage) Kurt hat vier Erklärungen — übernommen, abgelehnt, zurückgezogen, offen — und seinen Montag',
  await standKurt() === 'uebernommen,abgelehnt,zurueckgezogen,eingereicht' && await heimweg(kurt) === '1 15:00 allein', await standKurt())
const annaVorher = await anzahl(anna), alleVorher = await prisma.kindErklaerung.count({ where: { customerId: A } })
r = await lauf()
check('GEGENPROBE: Solange nichts fällig ist, löscht der tägliche Lauf keine Erklärung — auch die frisch abgelehnte und die ersetzten nicht',
  r.status === 200 && r.body.bericht?.erklaerungenGeloescht === 0 && await prisma.kindErklaerung.count({ where: { customerId: A } }) === alleVorher,
  `HTTP ${r.status} ${JSON.stringify(r.body.bericht ?? {}).slice(0, 200)}`)

// (a) Nie übernommen: nach der Protokollfrist — gezählt ab dem Augenblick, seit dem sie nicht mehr offen ist.
await prisma.kindErklaerung.update({ where: { id: k[1] }, data: { erledigtAm: vorTagen(91) } })
await prisma.kindErklaerung.update({ where: { id: k[2] }, data: { erledigtAm: vorTagen(89) } })
r = await lauf()
check('Die abgelehnte, seit 91 Tagen erledigt, geht — die zurückgezogene, seit 89 Tagen, bleibt (Frist 90 Tage)',
  r.body.bericht?.erklaerungenGeloescht === 1 && await standKurt() === 'uebernommen,weg,zurueckgezogen,eingereicht', `${r.body.bericht?.erklaerungenGeloescht} ${await standKurt()}`)
await prisma.kindErklaerung.update({ where: { id: k[0] }, data: { erledigtAm: vorTagen(400), createdAt: vorTagen(401) } })
await prisma.kindErklaerung.update({ where: { id: k[3] }, data: { createdAt: vorTagen(400) } })
r = await lauf()
check('GEGENPROBE: Die ÜBERNOMMENE bleibt, auch wenn sie über ein Jahr alt ist — und die OFFENE auch: Über sie ist noch nicht entschieden',
  r.body.bericht?.erklaerungenGeloescht === 0 && await standKurt() === 'uebernommen,weg,zurueckgezogen,eingereicht', `${r.body.bericht?.erklaerungenGeloescht} ${await standKurt()}`)

// (b) Das Ende der Betreuung: die offene geht, der Nachweis bleibt.
await prisma.kind.update({ where: { id: kurt }, data: { betreuungBis: T(-1) } })
const kurtVorher = (await wartend(leitung)).some(o => o.kindId === kurt)
await prisma.kind.update({ where: { id: kurt }, data: { betreuungBis: null } })
const kurtBetreut = (await wartend(leitung)).filter(o => o.kindId === kurt).map(o => o.id)
// Der LETZTE Tag gehört noch dazu — in der Übersicht wie beim Entscheiden. Entschieden wird hier nichts: Die
// Fassung ist mit Absicht eine andere als die der Akte, und die Antwort zeigt, WIE WEIT die Anfrage gekommen ist —
// bis zum Vergleich mit der Akte (dann war die Betreuung kein Hindernis) oder nur bis „Betreuung beendet".
await prisma.kind.update({ where: { id: kurt }, data: { betreuungBis: T(0) } })
const kurtLetzterTag = (await wartend(leitung)).filter(o => o.kindId === kurt).map(o => o.id)
const amLetztenTag = await entscheide(leitung, k[3], { aktion: 'uebernehmen', fassung: '0000000000000000' })
await prisma.kind.update({ where: { id: kurt }, data: { betreuungBis: T(-1) } })
check('§360 Endet Kurts Betreuung HEUTE, wartet seine Erklärung noch in der Übersicht — und entscheiden ließe sich auch noch: Die Anfrage kommt bis zum Vergleich mit der Akte (409, inzwischen_geaendert), nicht nur bis „Betreuung beendet"',
  gleich(kurtLetzterTag, [k[3]]) && amLetztenTag.status === 409 && amLetztenTag.body.grund === 'inzwischen_geaendert', `${kurz(kurtLetzterTag)} ${zeig(amLetztenTag)}`)
check('§360 Kurts Betreuung endete gestern: Seine offene Erklärung steht in der Übersicht NICHT mehr als „wartet" — es gibt nichts zu entscheiden; in seiner Akte steht sie noch',
  kurtVorher === false && (await akteVon(kurt)).erklaerungen?.some(e => e.id === k[3] && e.status === 'eingereicht'),
  `in der Übersicht: ${kurtVorher}`)
check('GEGENPROBE: Dasselbe Kind OHNE Ende der Betreuung steht mit genau dieser Erklärung in der Übersicht', gleich(kurtBetreut, [k[3]]), kurz(kurtBetreut))
r = await uebernimm(leitung, k[3], kurt)
check('Kurts Betreuung endete gestern: Die offene Erklärung lässt sich nicht mehr übernehmen (409, betreuung_beendet) — nichts ist geschrieben',
  r.status === 409 && r.body.grund === 'betreuung_beendet' && await standKurt() === 'uebernommen,weg,zurueckgezogen,eingereicht' && await heimweg(kurt) === '1 15:00 allein', zeig(r))
r = await lauf()
check('Der tägliche Lauf löscht mit dem Ende der Betreuung die OFFENE Erklärung und den Heimweg — und zählt beides',
  r.body.bericht?.erklaerungenGeloescht === 1 && r.body.bericht.heimwegeGeloescht === 1 && await heimweg(kurt) === ''
    && await standKurt() === 'uebernommen,weg,zurueckgezogen,weg', `erklaerungenGeloescht ${r.body.bericht?.erklaerungenGeloescht}, heimwegeGeloescht ${r.body.bericht?.heimwegeGeloescht}, ${await standKurt()}`)
check('KERN: Die übernommene Erklärung BLEIBT über das Ende der Betreuung hinaus — sie ist der Nachweis, und Kurt selbst ist auch noch da',
  (await erklaerungen(kurt)).some(z => z.id === k[0] && z.status === 'uebernommen') && await prisma.kind.count({ where: { id: kurt } }) === 1)
check('GEGENPROBE: Annas Erklärungen sind unberührt', await anzahl(anna) === annaVorher)

// (c) Mit den Stammdaten: erst wenn keine namentliche Anwesenheit mehr aufzubewahren ist.
await prisma.kind.update({ where: { id: kurt }, data: { betreuungBis: T(-40) } })
const aufenthalt = await prisma.kindAufenthalt.create({
  data: { kindId: kurt, customerId: A, locationId: H1, unitId: G1, datum: T(-41), kommen: '08:00', kommenQuelle: 'fachkraft', kommenVon: uLeitung.id, gehen: '15:02', gehenQuelle: 'fachkraft', gehenVon: uLeitung.id },
})
r = await lauf()
check('Vierzig Tage nach dem Ende, aber es gibt noch eine namentliche Anwesenheit („ging um 15:02"): Kurt bleibt — und mit ihm die Erklärung, die das belegt',
  r.status === 200 && r.body.bericht.kinderGeloescht === 0 && await prisma.kind.count({ where: { id: kurt } }) === 1 && (await erklaerungen(kurt)).some(z => z.id === k[0]),
  JSON.stringify(r.body.bericht ?? {}).slice(0, 240))
await prisma.kindAufenthalt.delete({ where: { id: aufenthalt.id } })
r = await lauf()
check('Ist die letzte Anwesenheit weg, gehen die Stammdaten — und mit ihnen die übernommene Erklärung (und die zurückgezogene, die noch in ihrer Frist lag)',
  r.body.bericht.kinderGeloescht === 1 && r.body.bericht.erklaerungenGeloescht === 2 && await prisma.kind.count({ where: { id: kurt } }) === 0 && await anzahl(kurt) === 0,
  JSON.stringify(r.body.bericht ?? {}).slice(0, 240))

// (d) Ein irrtümlich angelegtes Kind.
r = await reiche(e3, ina, [{ wochentag: 4, um: '13:00', art: 'abholung' }], MUTTER3)
check('Für die irrtümlich angelegte Ina liegt eine Erklärung vor …', r.status === 201 && await anzahl(ina) === 1, zeig(r))
r = await sende(traeger, `/api/kita/kinder/${ina}`, 'DELETE', {})
check('… und nach dem restlosen Entfernen ist auch sie weg', r.status === 200 && await prisma.kind.count({ where: { id: ina } }) === 0 && await anzahl(ina) === 0, zeig(r))

// ══ 9. Edition aus ═════════════════════════════════════════════════════════
console.log('\n=== 9. Edition aus ===')
const doraOffen = (await erklaerungen(dora)).find(z => z.status === 'eingereicht').id
const vorher9 = [await prisma.kindErklaerung.count({ where: { customerId: A } }), await heimweg(anna), await heimweg(bodo)]
// §360 Die Fassung liest die Prüfung VOR dem Ausschalten — danach gibt es die Akte nicht mehr, und die Abweisung
// unten soll an der Edition liegen, nicht an einer fehlenden Angabe.
const doraFassung = await fassungVon(dora, leitung)
await schalte(A, false)
const aus = [
  await hole(e1, '/api/eltern/heimweg'), await reiche(e1, anna, [], MUTTER), await zieheZurueck(e1, doraOffen),
  await hole(leitung, '/api/kita/erklaerungen'), await hole(leitung, `/api/kita/erklaerungen?kindId=${anna}`),
  await entscheide(leitung, doraOffen, { aktion: 'uebernehmen', fassung: doraFassung }),
]
check('Edition aus: Alle vier Schnittstellen antworten 403 — Erklärungen und Heimwege stehen wie vorher',
  aus.every(antwort => antwort.status === 403)
    && gleich(vorher9, [await prisma.kindErklaerung.count({ where: { customerId: A } }), await heimweg(anna), await heimweg(bodo)])
    && (await erklaerungen(dora)).find(z => z.id === doraOffen).status === 'eingereicht', aus.map(antwort => antwort.status).join())

// ══ Endzustand ═════════════════════════════════════════════════════════════
console.log('\n=== Endzustand ===')
await endzustand()
check('Endzustand: Edition aus, keine Erklärung, kein Heimweg, kein Haus, kein Kind, kein Konto, kein Dienst dieser Prüfung — und kein Fehlversuch, weder je Konto noch je Adresse',
  (await prisma.customer.findMany({ where: { id: { in: [A, C] } } })).every(kunde => !kunde.kitaEdition)
    && await prisma.kindErklaerung.count({ where: { kindId: { in: ALLE } } }) === 0
    && await prisma.kindErklaerung.count({ where: { customerId: A } }) === 0
    && await prisma.kindHeimweg.count({ where: { kindId: { in: ALLE } } }) === 0
    && await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0 && await prisma.kind.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kind.count({ where: { customerId: C, nachname: NACHNAME } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && await prisma.scheduleEntry.count({ where: { employeeId: F1 } }) === 0 && await prisma.shift.count({ where: { id: SCHICHT } }) === 0
    && await prisma.anmeldeversuch.count({ where: { OR: [{ kennung: { in: Object.values(MAIL) } }, { createdAt: { gte: START } }] } }) === 0)

/*
 * Mit Fehlercode enden. Hier stand nur `bilanz()` — die Prüfung zählte also
 * richtig und endete trotzdem mit 0, auch wenn ein Check rot war. Im
 * Gesamtlauf fiel das nicht auf, weil `lauf.mjs` (§303) zusätzlich die
 * Zahlen liest, und der Läufer der Gegenproben liest die roten Zeilen. Wer
 * die Prüfung EINZELN fährt und auf den Code sieht, bekam aber „in Ordnung"
 * gesagt, wo keines war. Alle anderen Prüfungen enden so wie jetzt diese.
 */
const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
