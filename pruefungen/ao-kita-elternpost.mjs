// §354 Kita-Edition, Stufe 7 (Rest): die Nachricht an die Eltern — bei einem
// neuen Termin, einer neuen Abstimmung und wenn ein Kind auf die Liste eines
// Termins gesetzt wird.
//
// WAS HIER BEWIESEN WIRD
//
//   - Ohne den Haken geht nichts hinaus — auch nicht mit `false`, und ein
//     Haken, der kein Ja oder Nein ist, legt gar nichts an.
//   - Mit dem Haken bekommt jedes Konto EINE Nachricht, das die Sache nach dem
//     Anmelden sähe: bestätigte Sorgeberechtigte mit Zugang, deren Kind es
//     betrifft. Jede der Bedingungen ist einzeln gegengeprüft: Dieselbe
//     Anfrage noch einmal, eine Bedingung umgestellt, ein Konto mehr.
//   - Wer es NICHT ist: ein Kontakt ohne Zugang, ein unbestätigter, einer, der
//     nur abholen darf, das Kind mit beendeter Betreuung, das andere Haus, die
//     andere Gruppe, der fremde Träger.
//   - Die Teilnehmerliste schreibt nur den Eltern der NEU eingetragenen Kinder.
//   - Im Protokoll steht, an wie viele Konten es ging — nie an welche.
//
// WAS HIER NICHT BEWIESEN WERDEN KANN: an welche ADRESSE die Nachricht geht
// und was darin steht. Ohne Schlüssel für den Versanddienst schreibt der
// Server die Nachricht nur in sein eigenes Protokoll, und diese Prüfung liest
// es nicht (auf GitHub läuft der Server ohne Datei dahinter). Gezählt wird
// deshalb über Szenarien, in denen sich je EIN Konto ändert; wer zu welchem
// Kind gehört und was im Text steht, beweisen die Modultests
// (`kita-elternnachricht.test.ts`), den Weg mit Schlüssel `email-stapel.test.ts`.
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const C = 'seed-kunde-kita'
const H1 = 'ao-pruef-haus-eins', H2 = 'ao-pruef-haus-zwei'
const HAEUSER = [H1, H2]
const G1 = 'ao-pruef-gruppe-eins', G2 = 'ao-pruef-gruppe-zwei', GX = 'ao-pruef-gruppe-haus-zwei'
const GRUPPEN = [G1, G2, GX]
const F1 = 'ao-pruef-kraft-eins'
const MARKE = 'ao-pruefung'
const NACHNAME = 'Postkind'
const MAIL = {
  leitung: 'ao-leitung@pruefung.test', leitung2: 'ao-leitung2@pruefung.test', f1: 'ao-f1@pruefung.test',
  e1: 'ao-eltern1@pruefung.test', e2: 'ao-eltern2@pruefung.test', e3: 'ao-eltern3@pruefung.test',
  e4: 'ao-eltern4@pruefung.test', e5: 'ao-eltern5@pruefung.test', e6: 'ao-eltern6@pruefung.test',
  e7: 'ao-eltern7@pruefung.test', e8: 'ao-eltern8@pruefung.test',
}

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { OR: [{ locationId: { in: HAEUSER } }, { customerId: C, nachname: NACHNAME }] }, select: { id: true },
  })).map(k => k.id)
  const termine = (await prisma.kitaTermin.findMany({ where: { locationId: { in: HAEUSER } }, select: { id: true } })).map(t => t.id)
  const abstimmungen = (await prisma.kitaAbstimmung.findMany({ where: { locationId: { in: HAEUSER } }, select: { id: true } })).map(a => a.id)
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kindTerminTeilnahme.deleteMany({ where: { OR: [{ kindId: { in: ids } }, { terminId: { in: termine } }] } })
  await prisma.kindAbstimmungsantwort.deleteMany({ where: { OR: [{ kindId: { in: ids } }, { abstimmungId: { in: abstimmungen } }] } })
  await prisma.kitaAbstimmung.deleteMany({ where: { id: { in: abstimmungen } } })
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

// ── Eigene Ausgangslage ─────────────────────────────────────────────────────
await wegraeumen()
await prisma.customer.updateMany({ where: { id: { in: [A, C] } }, data: { kitaEdition: false } })
const hash = await bcrypt.hash('Test1234!', 4)
for (const [id, name] of [[H1, 'Prüfhaus Elternpost'], [H2, 'Prüfhaus Elternpost Zwei']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 15', city: 'Berlin', state: 'BE', adminId: MARKE },
  })
}
const gruppe = (id, locationId, name, sortOrder) => prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder } })
await gruppe(G1, H1, 'Postgruppe Bären', 1); await gruppe(G2, H1, 'Postgruppe Igel', 2); await gruppe(GX, H2, 'Postgruppe Haus Zwei', 1)
await prisma.employee.create({
  data: { id: F1, name: 'Post Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
})
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Post Leitung Haus Eins', 'admin', { locationId: H1 })
const uLeitung2 = await konto(MAIL.leitung2, 'Post Leitung Haus Zwei', 'admin', { locationId: H2 })
const uF1 = await konto(MAIL.f1, 'Post Fachkraft', 'employee', { employeeId: F1, locationId: H1 })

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

// Erst NACH dem täglichen Lauf: Er räumt Eltern-Konten ohne Kind weg.
const eltern = {}
for (const n of [1, 2, 3, 4, 5, 6, 7]) eltern[n] = await konto(MAIL[`e${n}`], `Post Eltern ${n}`, 'sorgeberechtigt')
eltern[8] = await prisma.user.create({ data: { email: MAIL.e8, name: 'Post Eltern Fremd', role: 'sorgeberechtigt', passwordHash: hash, customerId: C } })

const T = n => tagPlus(heute, n)
const AB = T(-400)
const kind = async (vorname, locationId, unitId, mehr = {}) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId, vorname, nachname: NACHNAME, betreuungVon: AB, ...mehr } })
  if (unitId) await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
/*
 * Wer hier wohnt — und wer eine Nachricht bekommen DARF:
 *
 *   Anna  G1  Eltern 1 (Zugang)                      ja
 *   Emil  G2  Eltern 1 (dasselbe Konto, zweites Kind) ja — aber EINE Nachricht
 *   Bodo  G1  Eltern 2 (Zugang)                      ja
 *   Cleo  G2  Eltern 3 (Zugang)                      ja
 *   Dora  G1  Kontakt OHNE Zugang                    nein
 *   Finn  G1  Eltern 4, Kontakt NICHT bestätigt      nein
 *   Gerd  G1  Eltern 5, darf nur ABHOLEN             nein
 *   Jana  G1  Eltern 6, Betreuung gestern beendet    nein
 *   Hugo  Haus zwei, Eltern 7                        nur für Haus zwei
 *   Fremd beim anderen Träger, Eltern 8              nie
 */
const anna = await kind('Anna', H1, G1), emil = await kind('Emil', H1, G2), bodo = await kind('Bodo', H1, G1)
const cleo = await kind('Cleo', H1, G2), dora = await kind('Dora', H1, G1), finn = await kind('Finn', H1, G1)
const gerd = await kind('Gerd', H1, G1), jana = await kind('Jana', H1, G1)
const hugo = await kind('Hugo', H2, GX)
const fremdesHaus = await prisma.location.findFirst({ where: { customerId: C }, select: { id: true } })
const fremdesKind = (await prisma.kind.create({
  data: { customerId: C, locationId: fremdesHaus.id, vorname: 'Fremd', nachname: NACHNAME, betreuungVon: AB },
})).id

/*
 * Ein Kontakt entsteht über die Schnittstelle (der Name steht verschlüsselt
 * in der Datenbank, und die Leitung trägt einen Sorgeberechtigten bestätigt
 * ein). Was die Schnittstelle nicht hergibt — das Konto dahinter, ein
 * unbestätigter Stand, „darf nur abholen" MIT Konto —, stellt die Prüfung
 * danach unmittelbar in der Datenbank her: Es sind genau die Zustände, in
 * denen niemand eine Nachricht bekommen darf.
 */
const kontakt = async (wer, kindId, name, userId, mehr = {}) => {
  const k = await sende(wer, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis: 'Mutter', sorgeberechtigt: true })
  if (k.status !== 201 && k.status !== 200) throw new Error(`Kontakt für ${name}: HTTP ${k.status} ${JSON.stringify(k.body).slice(0, 200)}`)
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId, ...mehr } })
  return { id: k.body.kontakt.id }
}
await kontakt(traeger, anna, 'Post Mutter Anna', eltern[1].id)
const kEmil = await kontakt(traeger, emil, 'Post Mutter Emil', eltern[1].id)
const kBodo = await kontakt(traeger, bodo, 'Post Vater Bodo', eltern[2].id)
await kontakt(traeger, cleo, 'Post Mutter Cleo', eltern[3].id)
const kDora = await kontakt(traeger, dora, 'Post Mutter Dora', null)
const kFinn = await kontakt(traeger, finn, 'Post Mutter Finn', eltern[4].id, { status: 'gemeldet' })
const kGerd = await kontakt(traeger, gerd, 'Post Tante Gerd', eltern[5].id, { sorgeberechtigt: false })
await kontakt(traeger, jana, 'Post Mutter Jana', eltern[6].id)
await prisma.kind.update({ where: { id: jana }, data: { betreuungBis: T(-1) } })
await kontakt(traeger, hugo, 'Post Mutter Hugo', eltern[7].id)
await kontakt(fremd, fremdesKind, 'Post Mutter Fremd', eltern[8].id)
check('(Ausgangslage) Zehn Kontakte stehen da: neun bei diesem Träger, einer beim fremden — sieben davon mit Konto, bestätigt und sorgeberechtigt',
  await prisma.kindKontakt.count({ where: { customerId: A, kindId: { in: [anna, emil, bodo, cleo, dora, finn, gerd, jana, hugo] } } }) === 9
    && await prisma.kindKontakt.count({ where: { customerId: C, kindId: fremdesKind } }) === 1
    && await prisma.kindKontakt.count({
      where: { kindId: { in: [anna, emil, bodo, cleo, dora, finn, gerd, jana, hugo, fremdesKind] }, userId: { not: null }, status: 'bestaetigt', sorgeberechtigt: true },
    }) === 7)

const FEST = { locationId: H1, art: 'fest', titel: 'Sommerfest der Prüfung', ort: 'Garten', datum: T(10), von: '15:00', bis: '18:00', wiederholung: 'keine', fuerEltern: true, unitIds: [] }
const termin = (wer, daten) => sende(wer, '/api/kita/termine', 'POST', daten)
const termine = () => prisma.kitaTermin.count({ where: { locationId: { in: HAEUSER } } })
const meldungen = (userId, entityType) => prisma.auditLog.findMany({
  where: { userId, action: 'notify', ...(entityType ? { entityType } : {}) }, orderBy: { createdAt: 'asc' },
})
const post = (antwort, konten) => antwort.status < 300 && antwort.body.nachricht?.konten === konten
  && antwort.body.nachricht?.angenommen === konten && antwort.body.nachricht?.gescheitert === undefined
const zeig = antwort => `HTTP ${antwort.status} ${JSON.stringify(antwort.body).slice(0, 200)}`

console.log('\n=== 1. Ohne den Haken geht nichts hinaus ===')
r = await termin(leitung, FEST)
check('Ein Termin ohne den Haken: angelegt — und in der Antwort steht keine Nachricht',
  r.status === 201 && typeof r.body.id === 'string' && !('nachricht' in r.body), zeig(r))
r = await termin(leitung, { ...FEST, titel: 'Sommerfest zwei der Prüfung', benachrichtigen: false })
check('Mit dem Haken ausdrücklich AUS: ebenso', r.status === 201 && !('nachricht' in r.body), zeig(r))
check('Im Protokoll steht kein Versand', (await meldungen(uLeitung.id)).length === 0)

console.log('\n=== 2. Ein Haken, der keiner ist, legt nichts an ===')
const vorher = await termine()
for (const [name, wert] of [['das Wort „ja"', 'ja'], ['die Zahl 1', 1], ['nichts (null)', null]]) {
  r = await termin(leitung, { ...FEST, titel: 'Fest mit falschem Haken', benachrichtigen: wert })
  check(`Als Haken ${name}: 400 — und es ist kein Termin entstanden`, r.status === 400 && await termine() === vorher, zeig(r))
}
r = await termin(leitung, { ...FEST, titel: 'Teamtag der Prüfung', fuerEltern: false, benachrichtigen: true })
check('Ein Termin, den die Eltern nicht sehen, MIT Haken: 400 mit einem Satz dazu — und es ist keiner entstanden',
  r.status === 400 && /sehen die Eltern nicht/.test(r.body.error ?? '') && await termine() === vorher, zeig(r))
r = await termin(leitung, { ...FEST, titel: 'Teamtag der Prüfung', fuerEltern: false })
check('GEGENPROBE: Derselbe Termin OHNE Haken wird angelegt', r.status === 201 && await termine() === vorher + 1, zeig(r))
r = await termin(leitung, { ...FEST, art: 'ag', titel: 'Schach-AG der Prüfung', teilnahme: 'auswahl', benachrichtigen: true })
check('Ein Termin mit Teilnehmerliste MIT Haken: 400 — auf der Liste steht beim Anlegen noch niemand',
  r.status === 400 && /Teilnehmerliste/.test(r.body.error ?? '') && await termine() === vorher + 1, zeig(r))
check('Bis hierher steht im Protokoll kein Versand', (await meldungen(uLeitung.id)).length === 0)

console.log('\n=== 3. Ein Termin für das ganze Haus — wer eine Nachricht bekommt ===')
const haus = async (titel, wer = leitung) => termin(wer, { ...FEST, titel, benachrichtigen: true })
r = await haus('Laternenfest der Prüfung')
const laternenfest = r.body.id
check('Mit dem Haken: angelegt, und DREI Konten bekommen eine Nachricht — Eltern 1 (für Anna UND Emil nur eine), 2 und 3',
  r.status === 201 && post(r, 3), zeig(r))
const eintraege = await meldungen(uLeitung.id, 'KitaTermin')
check('Im Protokoll steht der Versand am Termin: wie viele Konten — und sonst nichts',
  eintraege.length === 1 && eintraege[0].entityId === laternenfest
    && JSON.stringify(eintraege[0].details) === JSON.stringify({ konten: 3, angenommen: 3 }),
  JSON.stringify(eintraege.map(e => [e.entityId === laternenfest, e.details])))
check('… keine Adresse, kein Konto, kein Kind: Der Eintrag nennt nur die beiden Zahlen',
  eintraege.every(e => Object.keys(e.details ?? {}).sort().join() === 'angenommen,konten'))

// Jede Bedingung einzeln: umstellen, derselbe Termin noch einmal, ein Konto mehr — und zurück.
const umgestellt = async (name, hin, zurueck, erwartet = 4) => {
  await hin()
  const mit = await haus(`Fest der Prüfung ${name}`)
  await zurueck()
  const ohne = await haus(`Fest der Prüfung ${name} zurück`)
  return { gut: post(mit, erwartet) && post(ohne, 3), zeig: `umgestellt ${zeig(mit)} · zurück ${zeig(ohne)}` }
}
let u = await umgestellt('bestätigt',
  () => prisma.kindKontakt.update({ where: { id: kFinn.id }, data: { status: 'bestaetigt' } }),
  () => prisma.kindKontakt.update({ where: { id: kFinn.id }, data: { status: 'gemeldet' } }))
check('GEGENPROBE „bestätigt": Finns Kontakt bestätigt — vier Konten; wieder unbestätigt — drei', u.gut, u.zeig)
u = await umgestellt('sorgeberechtigt',
  () => prisma.kindKontakt.update({ where: { id: kGerd.id }, data: { sorgeberechtigt: true } }),
  () => prisma.kindKontakt.update({ where: { id: kGerd.id }, data: { sorgeberechtigt: false } }))
check('GEGENPROBE „sorgeberechtigt": Gerds Kontakt darf mehr als abholen — vier Konten; wieder nur abholen — drei', u.gut, u.zeig)
u = await umgestellt('betreut',
  () => prisma.kind.update({ where: { id: jana }, data: { betreuungBis: null } }),
  () => prisma.kind.update({ where: { id: jana }, data: { betreuungBis: T(-1) } }))
check('GEGENPROBE „wird betreut": Janas Betreuung läuft wieder — vier Konten; gestern beendet — drei', u.gut, u.zeig)
u = await umgestellt('Zugang',
  () => prisma.kindKontakt.update({ where: { id: kDora.id }, data: { userId: eltern[6].id } }),
  () => prisma.kindKontakt.update({ where: { id: kDora.id }, data: { userId: null } }))
check('GEGENPROBE „hat einen Zugang": Doras Kontakt bekommt ein Konto — vier Konten; wieder keines — drei', u.gut, u.zeig)
u = await umgestellt('Haus',
  () => prisma.kind.update({ where: { id: hugo }, data: { locationId: H1 } }),
  () => prisma.kind.update({ where: { id: hugo }, data: { locationId: H2 } }))
check('GEGENPROBE „dieses Haus": Hugo wohnt in Haus eins — vier Konten; wieder in Haus zwei — drei', u.gut, u.zeig)
u = await umgestellt('ein Konto weniger',
  () => prisma.kindKontakt.update({ where: { id: kBodo.id }, data: { userId: null } }),
  () => prisma.kindKontakt.update({ where: { id: kBodo.id }, data: { userId: eltern[2].id } }), 2)
check('GEGENPROBE in die andere Richtung: Bodos Vater ohne Zugang — zwei Konten; wieder mit — drei', u.gut, u.zeig)
r = await haus('Fest in Haus zwei der Prüfung')
check('Die Leitung von Haus eins legt in Haus eins an — Eltern 7 (Haus zwei) und Eltern 8 (fremder Träger) sind nie dabei: weiter drei',
  post(r, 3), zeig(r))
r = await termin(leitung2, { ...FEST, locationId: H2, titel: 'Fest in Haus zwei der Prüfung', benachrichtigen: true })
check('Ein Termin in Haus zwei: EIN Konto (Eltern 7) — und kein Konto aus Haus eins', r.status === 201 && post(r, 1), zeig(r))
check('Der Versand in Haus zwei steht bei DESSEN Leitung im Protokoll, nicht bei der von Haus eins',
  (await meldungen(uLeitung2.id, 'KitaTermin')).length === 1)

console.log('\n=== 4. Ein Termin für eine Gruppe ===')
r = await termin(leitung, { ...FEST, titel: 'Ausflug der Igel der Prüfung', unitIds: [G2], benachrichtigen: true })
check('Nur die Igel: ZWEI Konten — Eltern 1 (Emil) und Eltern 3 (Cleo)', r.status === 201 && post(r, 2), zeig(r))
r = await termin(leitung, { ...FEST, titel: 'Ausflug der Bären der Prüfung', unitIds: [G1], benachrichtigen: true })
check('Nur die Bären: ZWEI Konten — Eltern 1 (Anna) und Eltern 2 (Bodo)', r.status === 201 && post(r, 2), zeig(r))
r = await termin(leitung, { ...FEST, titel: 'Ausflug beider Gruppen der Prüfung', unitIds: [G1, G2], benachrichtigen: true })
check('Beide Gruppen: DREI Konten, nicht vier — Eltern 1 hat in jeder ein Kind und bekommt EINE Nachricht', r.status === 201 && post(r, 3), zeig(r))
// Wer ist es? Ein Konto herausnehmen — die Zahl ändert sich nur dort, wo sein Kind ist.
await prisma.kindKontakt.update({ where: { id: kBodo.id }, data: { userId: null } })
const ohneBodoBaeren = await termin(leitung, { ...FEST, titel: 'Zweiter Ausflug der Bären der Prüfung', unitIds: [G1], benachrichtigen: true })
const ohneBodoIgel = await termin(leitung, { ...FEST, titel: 'Zweiter Ausflug der Igel der Prüfung', unitIds: [G2], benachrichtigen: true })
await prisma.kindKontakt.update({ where: { id: kBodo.id }, data: { userId: eltern[2].id } })
check('Bodos Vater ohne Zugang: Bei den Bären ist es EIN Konto weniger — bei den Igeln bleibt es bei zwei',
  post(ohneBodoBaeren, 1) && post(ohneBodoIgel, 2), `Bären ${zeig(ohneBodoBaeren)} · Igel ${zeig(ohneBodoIgel)}`)
// Anna wechselt morgen zu den Igeln: Ein Termin der Igel in zehn Tagen betrifft sie — einer von heute nicht.
await prisma.kindGruppe.updateMany({ where: { kindId: anna }, data: { bis: heute } })
await prisma.kindGruppe.create({ data: { kindId: anna, unitId: G2, von: T(1) } })
await prisma.kindKontakt.update({ where: { id: kEmil.id }, data: { userId: null } })
const spaeter = await termin(leitung, { ...FEST, titel: 'Dritter Ausflug der Igel der Prüfung', unitIds: [G2], datum: T(10), benachrichtigen: true })
const sofort = await termin(leitung, { ...FEST, titel: 'Vierter Ausflug der Igel der Prüfung', unitIds: [G2], datum: heute, benachrichtigen: true })
check('Die Gruppe AM TAG des Termins zählt: Anna gehört ab morgen zu den Igeln — der Termin in zehn Tagen geht an Eltern 1 und 3, der von heute nur an Eltern 3',
  post(spaeter, 2) && post(sofort, 1), `in zehn Tagen ${zeig(spaeter)} · heute ${zeig(sofort)}`)
await prisma.kindGruppe.deleteMany({ where: { kindId: anna, unitId: G2 } })
await prisma.kindGruppe.updateMany({ where: { kindId: anna }, data: { bis: null } })
await prisma.kindKontakt.update({ where: { id: kEmil.id }, data: { userId: eltern[1].id } })

console.log('\n=== 5. Was die Eltern nicht sehen, wird ihnen nicht angekündigt ===')
r = await termin(leitung, { ...FEST, titel: 'Fest in vier Monaten der Prüfung', datum: T(120), benachrichtigen: true })
check('Ein Termin am letzten Tag, den die Seite der Eltern zeigt (in 120 Tagen): drei Konten', r.status === 201 && post(r, 3), zeig(r))
r = await termin(leitung, { ...FEST, titel: 'Fest danach der Prüfung', datum: T(121), benachrichtigen: true })
check('Einen Tag weiter: angelegt, aber NIEMAND bekommt eine Nachricht — mit dem Grund „die Eltern sehen ihn nicht"',
  r.status === 201 && r.body.nachricht?.konten === 0 && r.body.nachricht?.angenommen === 0 && r.body.nachricht?.grund === 'nicht_sichtbar', zeig(r))
r = await termin(leitung, { ...FEST, art: 'ag', titel: 'Turnen der Prüfung', datum: T(-14), wiederholung: 'woechentlich', serieBis: T(60), benachrichtigen: true })
check('Eine Serie, die vor zwei Wochen begann: Ihre nächsten Tage sehen die Eltern — drei Konten', r.status === 201 && post(r, 3), zeig(r))
r = await termin(leitung, { ...FEST, titel: 'Fest von gestern der Prüfung', datum: T(-1), benachrichtigen: true })
check('Ein Termin, der gestern war: niemand — er steht bei den Eltern nicht mehr unter dem, was kommt',
  r.status === 201 && r.body.nachricht?.konten === 0 && r.body.nachricht?.grund === 'nicht_sichtbar', zeig(r))

console.log('\n=== 6. Eine neue Abstimmung ===')
const o = (id, text) => ({ id, text })
const ABST = {
  locationId: H1, titel: 'Wer kommt zum Laternenfest der Prüfung?', bisTag: T(14), unitIds: [],
  fragen: [{ id: 'kommt', text: 'Kommt Ihr Kind mit?', art: 'eine', pflicht: true, optionen: [o('ja00', 'Ja'), o('nein', 'Nein')] }],
}
const lege = (wer, daten) => sende(wer, '/api/kita/abstimmungen', 'POST', daten)
const abstimmungen = () => prisma.kitaAbstimmung.count({ where: { locationId: { in: HAEUSER } } })
r = await lege(leitung, ABST)
check('Ohne den Haken: angelegt, keine Nachricht', r.status === 201 && !('nachricht' in r.body), zeig(r))
const abstVorher = await abstimmungen()
r = await lege(leitung, { ...ABST, titel: 'Abstimmung mit falschem Haken', benachrichtigen: 'ja' })
check('Ein Haken, der keiner ist: 400 — und es ist keine Abstimmung entstanden', r.status === 400 && await abstimmungen() === abstVorher, zeig(r))
r = await lege(leitung, { ...ABST, titel: 'Zweite Abstimmung der Prüfung', benachrichtigen: true })
const abstimmung = r.body.id
check('Mit dem Haken, für das ganze Haus: drei Konten', r.status === 201 && post(r, 3), zeig(r))
const abstEintraege = await meldungen(uLeitung.id, 'KitaAbstimmung')
check('Im Protokoll steht der Versand an der Abstimmung',
  abstEintraege.length === 1 && abstEintraege[0].entityId === abstimmung
    && JSON.stringify(abstEintraege[0].details) === JSON.stringify({ konten: 3, angenommen: 3 }))
r = await lege(leitung, { ...ABST, titel: 'Abstimmung der Igel der Prüfung', unitIds: [G2], benachrichtigen: true })
check('Nur für die Igel: zwei Konten — Eltern 1 (Emil) und Eltern 3 (Cleo)', r.status === 201 && post(r, 2), zeig(r))
await prisma.kindKontakt.update({ where: { id: kFinn.id }, data: { status: 'bestaetigt' } })
r = await lege(leitung, { ...ABST, titel: 'Abstimmung der Bären der Prüfung', unitIds: [G1], benachrichtigen: true })
await prisma.kindKontakt.update({ where: { id: kFinn.id }, data: { status: 'gemeldet' } })
check('GEGENPROBE: Für die Bären, und Finns Kontakt ist bestätigt — drei Konten (Eltern 1, 2 und 4)', r.status === 201 && post(r, 3), zeig(r))
r = await lege(leitung, { ...ABST, titel: 'Zweite Abstimmung der Bären der Prüfung', unitIds: [G1], benachrichtigen: true })
check('… wieder unbestätigt: zwei', r.status === 201 && post(r, 2), zeig(r))

console.log('\n=== 7. Die Teilnehmerliste ===')
const AG = { ...FEST, art: 'ag', titel: 'Schach-AG der Prüfung', ort: 'Turnhalle', datum: T(2), von: '14:00', bis: '15:00', wiederholung: 'woechentlich', serieBis: T(60), teilnahme: 'auswahl' }
r = await termin(leitung, AG)
const ag = r.body.id
check('(Ausgangslage) Die AG ist angelegt — ohne Haken, mit leerer Liste', r.status === 201 && !('nachricht' in r.body), zeig(r))
const setze = (wer, id, kindIds, mehr = {}) => sende(wer, `/api/kita/termine/${id}/teilnahme`, 'PUT', { kindIds, ...mehr })
const auf = async id => (await prisma.kindTerminTeilnahme.findMany({ where: { terminId: id }, select: { kindId: true } })).map(z => z.kindId).sort()
const gleich = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())
r = await hole(leitung, `/api/kita/termine/${ag}/teilnahme`)
check('Die Liste sagt dem Dialog, dass die Eltern den Termin sehen — nur dann bietet er die E-Mail an', r.status === 200 && r.body.termin?.fuerEltern === true, zeig(r))
r = await setze(leitung, ag, [dora])
check('Ohne den Haken: Dora steht darauf, keine Nachricht', r.status === 200 && !('nachricht' in r.body) && gleich(await auf(ag), [dora]), zeig(r))
r = await setze(leitung, ag, [dora, anna], { benachrichtigen: 'ja' })
check('Ein Haken, der keiner ist: 400 — und die Liste steht wie vorher', r.status === 400 && gleich(await auf(ag), [dora]), zeig(r))
r = await setze(leitung, ag, [dora, anna, cleo], { benachrichtigen: true })
check('Anna und Cleo kommen dazu, mit Haken: ZWEI Konten (Eltern 1 und 3) — Dora stand schon darauf und hat ohnehin niemanden mit Zugang',
  r.status === 200 && r.body.dazu === 2 && post(r, 2) && gleich(await auf(ag), [dora, anna, cleo]), zeig(r))
let listenEintraege = await meldungen(uLeitung.id, 'KindTerminTeilnahme')
check('Im Protokoll steht der Versand an der Liste — die Zahl, kein Kind',
  listenEintraege.length === 1 && listenEintraege[0].entityId === ag
    && JSON.stringify(listenEintraege[0].details) === JSON.stringify({ konten: 2, angenommen: 2 }))
r = await setze(leitung, ag, [dora, anna, cleo], { benachrichtigen: true })
check('Dieselbe Liste noch einmal, mit Haken: niemand ist NEU darauf — niemand bekommt eine Nachricht',
  r.status === 200 && r.body.dazu === 0 && r.body.nachricht?.konten === 0 && r.body.nachricht?.angenommen === 0, zeig(r))
check('… und im Protokoll steht kein zweiter Versand', (await meldungen(uLeitung.id, 'KindTerminTeilnahme')).length === 1)
r = await setze(leitung, ag, [dora, anna, cleo, bodo, emil], { benachrichtigen: true })
check('Bodo und Emil kommen dazu: ZWEI Konten (Eltern 2 für Bodo, Eltern 1 für Emil) — Eltern 3 bekommt für Cleo keine zweite',
  r.status === 200 && r.body.dazu === 2 && post(r, 2), zeig(r))
r = await setze(leitung, ag, [dora, cleo, bodo, emil], { benachrichtigen: true })
check('Anna wird heruntergenommen, mit Haken: niemand bekommt eine Nachricht — dass ein Kind NICHT mehr teilnimmt, schreibt das Programm niemandem',
  r.status === 200 && r.body.weg === 1 && r.body.dazu === 0 && r.body.nachricht?.konten === 0 && gleich(await auf(ag), [dora, cleo, bodo, emil]), zeig(r))
r = await setze(leitung, ag, [dora, cleo, bodo, emil, anna, finn, gerd], { benachrichtigen: true })
check('Anna, Finn und Gerd kommen dazu: EIN Konto (Eltern 1) — Finns Kontakt ist unbestätigt, Gerds darf nur abholen',
  r.status === 200 && r.body.dazu === 3 && post(r, 1), zeig(r))
r = await termin(leitung, { ...AG, titel: 'Team-AG der Prüfung', fuerEltern: false })
const agTeam = r.body.id
r = await hole(leitung, `/api/kita/termine/${agTeam}/teilnahme`)
check('Eine AG, die die Eltern nicht sehen: Die Liste sagt es dem Dialog', r.status === 200 && r.body.termin?.fuerEltern === false, zeig(r))
r = await setze(leitung, agTeam, [anna], { benachrichtigen: true })
check('… mit Haken: 400 mit einem Satz dazu — und auf der Liste steht niemand', r.status === 400 && /sehen die Eltern nicht/.test(r.body.error ?? '') && (await auf(agTeam)).length === 0, zeig(r))
r = await setze(leitung, agTeam, [anna])
check('GEGENPROBE: Ohne Haken wird Anna eingetragen', r.status === 200 && gleich(await auf(agTeam), [anna]), zeig(r))
r = await setze(leitung, 'gibt-es-nicht', [anna], { benachrichtigen: true })
check('Ein Termin, den es nicht gibt, mit Haken: 404', r.status === 404, zeig(r))
// Ausfallen kann nur der Tag einer Serie — also eine Serie mit EINEM Tag (in fünf Tagen; die Serie endet, bevor der zweite käme).
r = await termin(leitung, { ...AG, titel: 'Kurz-AG der Prüfung', datum: T(5), serieBis: T(8) })
const agKurz = r.body.id
const kurzAngelegt = r.status
r = await sende(leitung, `/api/kita/termine/${agKurz}`, 'PATCH', { ausfall: T(5), faelltAus: true })
check('(Ausgangslage) Eine AG mit einem einzigen Tag ist angelegt, und dieser Tag fällt aus', kurzAngelegt === 201 && r.status === 200, `${kurzAngelegt} ${zeig(r)}`)
r = await setze(leitung, agKurz, [bodo], { benachrichtigen: true })
check('Fällt der einzige Tag aus, bekommt niemand eine Nachricht: Bodo steht auf der Liste, und als Grund steht da „die Eltern sehen ihn nicht"',
  r.status === 200 && r.body.dazu === 1 && r.body.nachricht?.konten === 0 && r.body.nachricht?.angenommen === 0
    && r.body.nachricht?.grund === 'nicht_sichtbar' && gleich(await auf(agKurz), [bodo]), zeig(r))
await sende(leitung, `/api/kita/termine/${agKurz}`, 'PATCH', { ausfall: T(5), faelltAus: false })
r = await setze(leitung, agKurz, [bodo, cleo], { benachrichtigen: true })
check('GEGENPROBE: Findet der Tag wieder statt, bekommt das Konto des neu eingetragenen Kindes eine Nachricht — EIN Konto (Eltern 3 für Cleo)',
  r.status === 200 && r.body.dazu === 1 && post(r, 1), zeig(r))

console.log('\n=== 8. Wer nicht darf, verschickt auch nichts ===')
const nVorher = (await prisma.auditLog.count({ where: { action: 'notify', customerId: A } }))
r = await termin(f1, { ...FEST, titel: 'Fest der Fachkraft der Prüfung', benachrichtigen: true })
const fachkraftTermin = r.status
r = await setze(f1, ag, [anna], { benachrichtigen: true })
const fachkraftListe = r.status
r = await lege(f1, { ...ABST, titel: 'Abstimmung der Fachkraft der Prüfung', benachrichtigen: true })
check('Die Fachkraft: Termin, Liste und Abstimmung mit Haken — dreimal 403',
  fachkraftTermin === 403 && fachkraftListe === 403 && r.status === 403, `${fachkraftTermin} ${fachkraftListe} ${r.status}`)
r = await setze(leitung2, ag, [anna, hugo], { benachrichtigen: true })
check('Die Leitung von Haus zwei an der Liste von Haus eins: 404', r.status === 404, zeig(r))
r = await termin(leitung2, { ...FEST, titel: 'Fest von nebenan der Prüfung', benachrichtigen: true })
check('… und ein Termin in Haus eins von ihr: 404', r.status === 404, zeig(r))
check('Nichts davon steht als Versand im Protokoll — und keines der Konten der Fachkraft oder der fremden Leitung hat je einen ausgelöst',
  await prisma.auditLog.count({ where: { action: 'notify', customerId: A } }) === nVorher
    && (await meldungen(uF1.id)).length === 0 && (await meldungen(uLeitung2.id)).length === 1)

console.log('\n=== 9. Edition aus ===')
await schalte(A, false)
const tVorher = await termine()
r = await termin(leitung, { ...FEST, titel: 'Fest ohne Edition der Prüfung', benachrichtigen: true })
check('Edition aus: ein Termin mit Haken 403 — nichts angelegt, nichts verschickt',
  r.status === 403 && await termine() === tVorher && await prisma.auditLog.count({ where: { action: 'notify', customerId: A } }) === nVorher, zeig(r))

console.log('\n=== Endzustand ===')
await endzustand()
check('Endzustand: Edition aus, kein Termin, keine Abstimmung, kein Haus, kein Kind, kein Konto, kein Protokoll dieser Prüfung',
  (await prisma.customer.findMany({ where: { id: { in: [A, C] } } })).every(k => !k.kitaEdition)
    && await prisma.kitaTermin.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kitaAbstimmung.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kindTerminTeilnahme.count({ where: { terminId: { in: [ag, agTeam, agKurz] } } }) === 0
    && await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0 && await prisma.kind.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kind.count({ where: { customerId: C, nachname: NACHNAME } }) === 0
    && await prisma.kindKontakt.count({ where: { userId: { in: Object.values(eltern).map(e => e.id) } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && await prisma.auditLog.count({ where: { userId: { in: [uLeitung.id, uLeitung2.id, uF1.id] } } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
