/**
 * §326 Nachweis: die Kita-Edition, Stufe 6 — das Gruppenbuch.
 *
 * WAS HIER BEWIESEN WIRD
 * Ein Tag einer Gruppe lässt sich aufschlagen, auch wenn er vorbei ist — und
 * was dann dasteht, stimmt:
 *
 *   • Je Kind EIN Stand, aus dem, was war: bestätigt anwesend, anwesend ohne
 *     Gehzeit, nur von den Eltern gemeldet, abgemeldet, nicht da.
 *   • „Nicht da" nur an einem Betreuungstag: nicht am Wochenende, nicht an
 *     einem Feiertag, nicht in einer Schließzeit, nicht an einem Wochentag,
 *     für den nichts vereinbart ist, nicht vor dem Beginn der Betreuung.
 *   • Wer an dem Tag in einer ANDEREN Gruppe gebucht war, fehlt hier nicht —
 *     und steht dort im Buch, auch wenn er nach den heutigen Angaben nicht
 *     dorthin gehört.
 *   • Tagesansicht und Monatsblatt kommen aus EINER Rechnung: Jede Zelle des
 *     Blatts ist der Stand, den der Tag zeigt. Die Prüfung rechnet das Blatt
 *     mit einer eigenen Regel nach.
 *   • KEIN Hinweis, kein Kontakt, kein Grund einer Abmeldung verlässt die
 *     Datenbank über diese Seiten.
 *
 * WER WAS DARF
 *   • Die Leitung: jede Gruppe ihres Hauses, zurück bis zum Stichtag des
 *     Löschkonzepts — davor gibt es kein Gruppenbuch mehr, mit Grund.
 *   • Die Fachkraft: die Gruppe ihres Dienstes, eingestempelt, vierzehn Tage.
 *     Kein Notausgang, kein Monatsblatt, kein Berichtigen.
 *   • Notizen: die Gruppe für heute; die Leitung im laufenden und im
 *     vergangenen Monat. Der Nachname eines Kindes der Gruppe wird
 *     nachgefragt, nicht verboten. Zurückziehen statt ändern: die eigene zehn
 *     Minuten lang, die Leitung jederzeit mit Grund — der Text ist danach
 *     wirklich weg, die Zeile bleibt.
 *   • Eine Meldung der Eltern, die nie jemand bestätigt hat, klärt die
 *     Leitung: bestätigen (ausdrücklich, mit Gehzeit und Grund) oder
 *     entfernen. Wer nur eine Uhrzeit berichtigt, bestätigt damit nichts.
 *   • Berichtigen und Nachtragen eines Aufenthalts: die Leitung, mit
 *     Begründung, OHNE Frist (Art. 16 DSGVO) — auch fünf Jahre zurück.
 *     Nachgetragen wird nur für einen vergangenen Tag, mit Gehzeit, ohne
 *     Überschneidung, in der Gruppe DES TAGES; zwei gleichzeitige Nachträge
 *     ergeben einen Aufenthalt.
 *   • Der tägliche Lauf löscht die Notizen jenseits der Aufbewahrungsfrist —
 *     und nur die.
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand: zwei eigene Häuser mit eigenen Gruppen, Kindern,
 *    Kräften und Zugängen. Endzustand: Edition aus, nichts davon da, die
 *    Aufbewahrungsfrist wie vorher.
 * 2. Nichts zählen, was gedeckelt sein kann: genaue Stände, genaue Zahlen.
 * 3. Jede Fähigkeit hat ihre Gegenprobe.
 *
 * DAS DATUM
 * Die Prüftage sind die fünf jüngsten WERKTAGE vor heute (ohne Feiertag — den
 * Kalender dafür fragt die Prüfung beim Server ab, bevor sie etwas anlegt)
 * und der jüngste Samstag. Was an heute hängt — „da", „noch nicht da" —,
 * rechnet die Prüfung danach aus, ob heute ein Betreuungstag ist. Die Notizen
 * hängen an Monatsgrenzen, die alten Tage am Jahr: beides vom Server-Tag aus.
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const C = 'seed-kunde-kita'
const H1 = 'ah-pruef-haus-eins', H2 = 'ah-pruef-haus-zwei'
const HAEUSER = [H1, H2]
const G1 = 'ah-pruef-gruppe-eins'   // die Gruppe, deren Buch aufgeschlagen wird
const G2 = 'ah-pruef-gruppe-zwei'   // die Nachbargruppe im selben Haus
const G3 = 'ah-pruef-gruppe-alt'    // für die alten Tage — damit sie in Gruppe eins nichts verschieben
const GX = 'ah-pruef-gruppe-haus-zwei'
const GRUPPEN = [G1, G2, G3, GX]
const F1 = 'ah-pruef-kraft-eins', F2 = 'ah-pruef-kraft-zwei'
const SCHICHT = 'ah-pruef-schicht'
const SCHLIESSZEIT = 'ah-pruef-schliesszeit'
const MAIL = {
  leitung: 'ah-leitung@pruefung.test', f1: 'ah-f1@pruefung.test', f2: 'ah-f2@pruefung.test', eltern: 'ah-eltern@pruefung.test',
}
const HINWEIS = 'Nussallergie-Buchprüfung'
const GRUND = 'Fieber-Buchprüfung'
const MUTTER = 'Aylin Buchprüfmutter'
const TELEFON = '030 5550177'

const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const uhr = m => {
  const x = ((m % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const wochentag = tag => { const n = new Date(`${tag}T00:00:00Z`).getUTCDay(); return n === 0 ? 7 : n }
/** Ein Dienst, in dessen Zeit „jetzt" liegt. */
const dienstUmJetzt = jetzt => {
  const j = min(jetzt)
  return { startTime: uhr(j < 120 ? 0 : j - 120), endTime: uhr(j + 120) }
}

let jahreVorher = null
async function wegraeumen() {
  const ids = (await prisma.kind.findMany({ where: { locationId: { in: HAEUSER } }, select: { id: true } })).map(k => k.id)
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kindAufenthalt.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.kitaGruppenbuchnotiz.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.kitaTagesbelegung.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.kitaBesetzungstag.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: GRUPPEN } } })
  await prisma.closurePeriod.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.timeLog.deleteMany({ where: { employeeId: { in: [F1, F2] } } })
  await prisma.scheduleEntry.deleteMany({ where: { employeeId: { in: [F1, F2] } } })
  await prisma.shift.deleteMany({ where: { id: SCHICHT } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: GRUPPEN } } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: { in: [F1, F2] } } })
  await prisma.location.deleteMany({ where: { id: { in: HAEUSER } } })
}
/*
 * Der Vermerk „der tägliche Lauf war heute da" bleibt, wie er ist — siehe `tageslaufAbwarten` in
 * `helfer.mjs`: Ein Endzustand, der dem Nachfolger eine Falle stellt, ist keiner.
 */
async function endzustand() {
  await wegraeumen()
  if (jahreVorher !== null) {
    await prisma.orgSettings.updateMany({ where: { customerId: A }, data: { kitaAufbewahrungJahre: jahreVorher } })
  }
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

// ══ Einrichten ═════════════════════════════════════════════════════════════
const hash = await bcrypt.hash('Test1234!', 4)
for (const [id, name] of [[H1, 'Prüfhaus Gruppenbuch'], [H2, 'Prüfhaus Gruppenbuch Zwei']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 9', city: 'Berlin', state: 'BE', adminId: 'ah-pruefung' },
  })
}
const gruppe = (id, locationId, name, sortOrder) => prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder } })
await gruppe(G1, H1, 'Buchgruppe Eins', 1); await gruppe(G2, H1, 'Buchgruppe Zwei', 2); await gruppe(G3, H1, 'Buchgruppe Alt', 3)
await gruppe(GX, H2, 'Buchgruppe Haus Zwei', 1)
const kraft = (id, name) => prisma.employee.create({
  data: { id, name, email: `${id}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
})
await kraft(F1, 'Buch Fachkraft Eins'); await kraft(F2, 'Buch Fachkraft Zwei')
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Buch Leitung Haus Eins', 'admin', { locationId: H1 })
const uF1 = await konto(MAIL.f1, 'Buch Fachkraft Eins', 'employee', { employeeId: F1, locationId: H1 })
const uF2 = await konto(MAIL.f2, 'Buch Fachkraft Zwei', 'employee', { employeeId: F2, locationId: H1 })
await konto(MAIL.eltern, 'Buch Eltern', 'sorgeberechtigt')
await prisma.shift.create({ data: { id: SCHICHT, locationId: H1, name: 'Buchprüfung', type: 'frueh', startTime: '07:00', endTime: '15:00', color: '#0f766e', bgColor: '#ccfbf1', minStaff: 0 } })

const okun = await login('okun@okun.de')
const traeger = await login('gf@kita-regenbogen.de')
const fremd = await login('leitung@kita-sonnenschein.de')
const leitung = await login(MAIL.leitung)
const f1 = await login(MAIL.f1)
const f2 = await login(MAIL.f2)
const eltern = await login(MAIL.eltern)
const schalte = (customerId, aktiv) => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId, aktiv })
for (const kunde of [A, C]) await schalte(kunde, true)
let r

console.log('=== 0. Ausgangslage ===')
const uebersicht = await hole(traeger, '/api/kita/uebersicht')
const heute = uebersicht.body.tag
const jetzt = uebersicht.body.jetzt
check('Die Edition ist an, der Server nennt Tag und Uhrzeit des Betriebs',
  /^\d{4}-\d{2}-\d{2}$/.test(heute ?? '') && /^\d{2}:\d{2}$/.test(jetzt ?? ''), `${heute} ${jetzt}`)
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in die Einrichtung dieser Prüfung',
  await tageslaufAbwarten(prisma, A, heute))
jahreVorher = (await prisma.orgSettings.findUnique({ where: { customerId: A }, select: { kitaAufbewahrungJahre: true } }))?.kitaAufbewahrungJahre ?? null
await prisma.orgSettings.updateMany({ where: { customerId: A }, data: { kitaAufbewahrungJahre: 5 } })
const JAHR = Number(heute.slice(0, 4))
const FRUEHESTENS = `${JAHR - 5}-01-01`      // fünf Jahre Frist: Der Stichtag ist der 31.12. sechs Jahre zurück
const STICHTAG = `${JAHR - 6}-12-31`

const buch = (cookie, unitId, tag) => hole(cookie, `/api/kita/gruppenbuch?${new URLSearchParams({ ...(unitId ? { unitId } : {}), ...(tag ? { tag } : {}) })}`)
const blatt = (cookie, unitId, monat) => hole(cookie, `/api/kita/gruppenbuch/monat?${new URLSearchParams({ ...(unitId ? { unitId } : {}), ...(monat ? { monat } : {}) })}`)
const notiere = (cookie, daten) => sende(cookie, '/api/kita/gruppenbuch', 'POST', daten)
const ziehe = (cookie, id, daten) => sende(cookie, `/api/kita/gruppenbuch/${id}`, 'DELETE', daten ?? {})
const trage = (cookie, daten) => sende(cookie, '/api/kita/aufenthalt/nachtrag', 'POST', daten)

// Die Prüftage: die fünf jüngsten Werktage vor heute ohne Feiertag, und der jüngste Samstag.
// Welche Tage Feiertage sind, sagt der Server — gefragt wird, BEVOR diese Prüfung eine Schließzeit anlegt.
const zu = {}
const istZu = async tag => {
  if (!(tag in zu)) zu[tag] = (await buch(traeger, G1, tag)).body.ohneBetrieb ?? null
  return zu[tag]
}
const werktage = []
for (let t = tagPlus(heute, -1), n = 0; werktage.length < 5 && n < 40; t = tagPlus(t, -1), n++) {
  if (wochentag(t) <= 5 && !(await istZu(t))) werktage.push(t)
}
const [W1, W2, W3, W4, W5] = werktage
let SA = tagPlus(heute, -1)
while (wochentag(SA) !== 6) SA = tagPlus(SA, -1)
await istZu(heute)
check('Fünf Werktage vor heute gefunden — innerhalb der vierzehn Tage, die eine Fachkraft zurückliest',
  werktage.length === 5 && W5 >= tagPlus(heute, -14), werktage.join(' '))
check('Der Wochentag des jüngsten Werktags kommt unter den nächsten drei nicht noch einmal vor',
  [W2, W3, W4].every(t => wochentag(t) !== wochentag(W1)))
const heuteBetreuungstag = wochentag(heute) <= 5 && !zu[heute]

// ── Kinder ─────────────────────────────────────────────────────────────────
//
// Gruppe eins:
//   Anton Fischer        ohne Betreuungszeiten (Montag bis Freitag)   Hinweis und Kontakt in der Akte
//   Berta Klein          ohne Betreuungszeiten
//   Cem Yıldız           ohne Betreuungszeiten
//   Dora Müller          ohne Betreuungszeiten                        am W2 abgemeldet, mit Grund
//   Emil Brandt          ohne Betreuungszeiten
//   Frieda Weiß          vereinbart NUR der Wochentag von W1
//   Gustav Lange         ohne Betreuungszeiten                        am W2 in Gruppe ZWEI gebucht
//   Hanna Vogel          Betreuung beginnt erst am W1
//   Karl Wechsel         in Gruppe eins BIS W4 — ab W3 in Gruppe zwei
// Gruppe zwei:  Ida Sommer
// Gruppe alt:   Alma Altbestand — seit acht Jahren betreut
// Haus zwei:    Xaver Fremdhaus
// Ohne Gruppe:  Otto Ohnegruppe
// Umgezogen:    Moritz Umzug — heute im Haus eins geführt, bis W3 aber in der Gruppe des ZWEITEN Hauses
const AB = tagPlus(heute, -400)
const kind = async (vorname, nachname, locationId, unitId, mehr = {}) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId, vorname, nachname, betreuungVon: mehr.ab ?? AB } })
  if (unitId) await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: mehr.ab ?? AB } })
  return k.id
}
const anton = await kind('Anton', 'Fischer', H1, G1), berta = await kind('Berta', 'Klein', H1, G1)
const cem = await kind('Cem', 'Yıldız', H1, G1), dora = await kind('Dora', 'Müller', H1, G1)
const emil = await kind('Emil', 'Brandt', H1, G1), frieda = await kind('Frieda', 'Weiß', H1, G1)
const gustav = await kind('Gustav', 'Lange', H1, G1), hanna = await kind('Hanna', 'Vogel', H1, G1, { ab: W1 })
const ida = await kind('Ida', 'Sommer', H1, G2)
const alma = await kind('Alma', 'Altbestand', H1, G3, { ab: `${JAHR - 8}-01-01` })
const xaver = await kind('Xaver', 'Fremdhaus', H2, GX)
const otto = await kind('Otto', 'Ohnegruppe', H1, null)
const karl = await kind('Karl', 'Wechsel', H1, null)
await prisma.kindGruppe.create({ data: { kindId: karl, unitId: G1, von: AB, bis: W4 } })
await prisma.kindGruppe.create({ data: { kindId: karl, unitId: G2, von: W3 } })
const moritz = await kind('Moritz', 'Umzug', H1, null)
await prisma.kindGruppe.create({ data: { kindId: moritz, unitId: GX, von: AB, bis: W3 } })
await prisma.kindBetreuungszeit.create({ data: { kindId: frieda, wochentag: wochentag(W1), von: '08:00', bis: '14:00' } })
const EINS = [anton, berta, cem, dora, emil, frieda, gustav, hanna, karl]
const NAMEN = { [anton]: 'Anton', [berta]: 'Berta', [cem]: 'Cem', [dora]: 'Dora', [emil]: 'Emil', [frieda]: 'Frieda', [gustav]: 'Gustav', [hanna]: 'Hanna', [karl]: 'Karl' }

// Was über die Schnittstelle angelegt wird, weil es verschlüsselt gespeichert ist: Hinweis, Kontakt, Grund.
const einrichten = [
  (await sende(traeger, `/api/kita/kinder/${anton}`, 'PATCH', { hinweis: HINWEIS })).status,
  (await sende(traeger, `/api/kita/kinder/${anton}/kontakte`, 'POST', { name: MUTTER, verhaeltnis: 'Mutter', telefon: TELEFON, sorgeberechtigt: true })).status,
  (await sende(traeger, '/api/kita/abwesenheit', 'POST', { kindId: dora, von: W2, bis: W2, grund: GRUND })).status,
]
check('Einrichten: Hinweis, Kontakt und der Grund der Abmeldung stehen (verschlüsselt) in der Akte',
  einrichten.join() === '200,201,201', einrichten.join())

const war = (kindId, unitId, datum, kommen, gehen, mehr = {}) => prisma.kindAufenthalt.create({
  data: {
    kindId, customerId: A, locationId: mehr.locationId ?? H1, unitId, datum, kommen, gehen,
    kommenQuelle: mehr.quelle ?? 'fachkraft', kommenVon: 'ah-pruefung',
    ...(gehen ? { gehenQuelle: 'fachkraft', gehenVon: 'ah-pruefung' } : {}),
    bestaetigtVon: mehr.unbestaetigt ? null : 'ah-pruefung', bestaetigtAm: mehr.unbestaetigt ? null : new Date(),
  },
})
// W2 — der Tag, an dem alles einmal vorkommt.
await war(anton, G1, W2, '08:00', '12:00'); await war(anton, G1, W2, '13:00', '15:00')   // zweimal da: mittags weg
await war(berta, G1, W2, '08:30', null)                                                   // ohne Gehzeit
await war(cem, G1, W2, '07:50', null, { quelle: 'eltern', unbestaetigt: true })           // nur gemeldet
await war(gustav, G2, W2, '09:00', '14:00')                                               // in der Nachbargruppe gebucht
await war(ida, G2, W2, '08:00', '16:00')
await war(xaver, GX, W2, '08:00', '16:00', { locationId: H2 })
// W5 — eine Schließzeit, und Anton war trotzdem da.
await prisma.closurePeriod.create({ data: { id: SCHLIESSZEIT, locationId: H1, name: 'Teamtag', startDate: W5, endDate: W5, createdBy: 'ah-pruefung' } })
zu[W5] = 'Schließzeit: Teamtag'
await war(anton, G1, W5, '09:00', '11:00')
// W1 — Frieda hat ihren einen Betreuungstag, Hanna ihren ersten.
await war(frieda, G1, W1, '08:00', '14:00'); await war(hanna, G1, W1, '09:00', '13:00')
// Heute — Anton ist da, Berta war da und ist gegangen.
await war(anton, G1, heute, '00:00', null); await war(berta, G1, heute, '00:00', '00:00')
// W3 — niemand da; für Emil ging „nicht erschienen" hinaus.
await prisma.kindMeldung.create({ data: { kindId: emil, customerId: A, datum: W3, art: 'nicht_erschienen' } })
// Durchgezählt wurde am W2 zweimal — das letzte Mal zählt.
await prisma.kitaGruppenbestaetigung.create({ data: { customerId: A, locationId: H1, unitId: G1, datum: W2, uhrzeit: '09:12', anwesend: 2, bestaetigtVon: 'ah-pruefung', createdAt: new Date(Date.now() - 60000) } })
await prisma.kitaGruppenbestaetigung.create({ data: { customerId: A, locationId: H1, unitId: G1, datum: W2, uhrzeit: '10:30', anwesend: 3, bestaetigtVon: 'ah-pruefung' } })

/*
 * Die eigene Rechnung der Prüfung: Was steht für dieses Kind an diesem Tag im Buch der Gruppe eins?
 * `plan` hält, was oben angelegt ist; alles andere folgt aus der Regel — Betreuungstag oder nicht.
 * `undefined` heißt: Das Kind steht an dem Tag gar nicht im Buch.
 */
const plan = {
  [W2]: { [anton]: 'anwesend', [berta]: 'ohne_gehzeit', [cem]: 'gemeldet', [dora]: 'abgemeldet', [gustav]: 'woanders' },
  [W5]: { [anton]: 'anwesend' },
  [W1]: { [frieda]: 'anwesend', [hanna]: 'anwesend' },
  [heute]: { [anton]: 'da', [berta]: 'anwesend' },
}
const erwartet = (kindId, tag) => {
  if (kindId === hanna && tag < W1) return undefined
  // Karl gehört bis einschließlich W4 zur Gruppe eins — danach steht er im Buch der Gruppe zwei.
  if (kindId === karl && tag > W4) return undefined
  if (plan[tag]?.[kindId]) return plan[tag][kindId]
  const vereinbart = kindId === frieda ? wochentag(tag) === wochentag(W1) : wochentag(tag) <= 5
  if (zu[tag] || !vereinbart) return 'frei'
  return tag === heute ? 'erwartet' : 'fehlt'
}
const ANWESEND = ['da', 'anwesend', 'ohne_gehzeit']
const zahlenAus = tag => {
  const s = EINS.map(k => erwartet(k, tag)).filter(Boolean)
  const wie = x => s.filter(y => y === x).length
  return {
    gefuehrt: s.length, anwesend: s.filter(x => ANWESEND.includes(x)).length, abgemeldet: wie('abgemeldet'),
    fehlt: wie('fehlt') + wie('erwartet'), ohneGehzeit: wie('ohne_gehzeit'), nurGemeldet: wie('gemeldet'), woanders: wie('woanders'),
  }
}
const kanon = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]]))
const staende = body => Object.fromEntries((body.kinder ?? []).map(k => [k.id, k.stand]))
const stimmt = (body, tag) => EINS.every(k => staende(body)[k] === erwartet(k, tag))
  && (body.kinder ?? []).length === EINS.filter(k => erwartet(k, tag)).length

// ══ 1. Wer das Gruppenbuch öffnet ══════════════════════════════════════════
console.log('\n=== 1. Wer das Gruppenbuch öffnet ===')
const zugriffe = (userId, mehr = {}) => prisma.kitaZugriff.count({ where: { userId, art: 'gruppenbuch', ...mehr } })
let vorher = await zugriffe(uLeitung.id)
r = await buch(leitung, null, null)
check('Ohne Gruppe bekommt die Leitung ihr Haus und dessen Gruppen zur Auswahl — nicht das zweite Haus des Trägers',
  r.status === 200 && kanon(r.body.standorte.map(s => s.id)) === kanon([H1])
    && r.body.gruppen.map(g => g.id).join() === [G1, G2, G3].join() && r.body.heute === heute && r.body.fruehestens === FRUEHESTENS,
  JSON.stringify(r.body).slice(0, 200))
check('… ohne ein Kind in der Antwort und ohne Eintrag im Zugriffsprotokoll',
  !JSON.stringify(r.body).includes('Fischer') && await zugriffe(uLeitung.id) === vorher)
r = await buch(traeger, null, null)
check('GEGENPROBE: Die Träger-Ebene bekommt beide Häuser',
  r.status === 200 && [H1, H2].every(h => r.body.standorte.some(s => s.id === h)) && r.body.gruppen.some(g => g.id === GX))

r = await buch(leitung, G1, W2)
check('Die Leitung schlägt einen vergangenen Tag ihrer Gruppe auf (200)',
  r.status === 200 && r.body.gruppe?.id === G1 && r.body.gruppe.name === 'Buchgruppe Eins' && r.body.tag === W2
    && r.body.heute === heute && r.body.leitung === true, `HTTP ${r.status}`)
check('… und das steht im Zugriffsprotokoll: ein Eintrag, mit der Gruppe',
  await zugriffe(uLeitung.id) === vorher + 1 && await zugriffe(uLeitung.id, { unitId: G1 }) === vorher + 1)
check('Die Leitung öffnet KEINE Gruppe eines anderen Hauses desselben Trägers (404)',
  (await buch(leitung, GX, W2)).status === 404 && (await blatt(leitung, GX, W2.slice(0, 7))).status === 404)
check('GEGENPROBE: Die Träger-Ebene öffnet sie',
  (r = await buch(traeger, GX, W2)).status === 200 && r.body.kinder.some(k => k.id === xaver))
check('Ein fremder Träger sieht die Gruppe nicht (404) — wie eine, die es nicht gibt',
  (await buch(fremd, G1, W2)).status === 404 && (await buch(fremd, 'gibt-es-nicht', W2)).status === 404
    && (await blatt(fremd, G1, W2.slice(0, 7))).status === 404)
check('Eltern öffnen kein Gruppenbuch (403)',
  (await buch(eltern, G1, W2)).status === 403 && (await blatt(eltern, G1, W2.slice(0, 7))).status === 403
    && (await notiere(eltern, { unitId: G1, text: 'Eine Notiz von Eltern' })).status === 403)
check('Unangemeldet: 401', (await buch('', G1, W2)).status === 401 && (await blatt('', G1, W2.slice(0, 7))).status === 401)
check('Morgen lässt sich noch nicht aufschlagen (400), ein Tag, den es nicht gibt, auch nicht',
  (await buch(leitung, G1, tagPlus(heute, 1))).status === 400 && (await buch(leitung, G1, `${JAHR}-02-30`)).status === 400
    && (await buch(leitung, G1, 'gestern')).status === 400)
check('GEGENPROBE: Heute lässt sich aufschlagen — auch ohne Angabe eines Tages',
  (r = await buch(leitung, G1, null)).status === 200 && r.body.tag === heute)

// ══ 2. Was an einem Tag im Buch steht ══════════════════════════════════════
console.log('\n=== 2. Was an einem Tag im Buch steht ===')
r = await buch(leitung, G1, W2)
const w2 = r.body
check('W2: Anton war da (zweimal, mittags weg) — EIN Kind, zwei Aufenthalte, nach dem Kommen geordnet',
  staende(w2)[anton] === 'anwesend'
    && w2.kinder.find(k => k.id === anton).aufenthalte.map(a => `${a.kommen}-${a.gehen}`).join() === '08:00-12:00,13:00-15:00')
check('W2: Berta war da, und niemand hat das Gehen eingetragen',
  staende(w2)[berta] === 'ohne_gehzeit' && w2.kinder.find(k => k.id === berta).aufenthalte[0].gehen === null)
check('W2: Cem ist nur von den Eltern gemeldet — das zählt nicht als anwesend, und es steht am Aufenthalt',
  staende(w2)[cem] === 'gemeldet'
    && kanon(w2.kinder.find(k => k.id === cem).aufenthalte.map(a => [a.bestaetigt, a.kommenQuelle])) === kanon([[false, 'eltern']]))
check('W2: Dora war abgemeldet', staende(w2)[dora] === 'abgemeldet')
check('W2: Emil war nicht da und nicht abgemeldet', staende(w2)[emil] === 'fehlt')
check('W2: Frieda hat an dem Wochentag keinen Betreuungstag — sie fehlt nicht', staende(w2)[frieda] === 'frei')
check('W2: Gustav war in der Nachbargruppe gebucht — er fehlt hier nicht, und seine Zeiten dort stehen hier nicht',
  staende(w2)[gustav] === 'woanders' && w2.kinder.find(k => k.id === gustav).aufenthalte.length === 0)
check('W2: Hanna steht noch nicht im Buch — ihre Betreuung beginnt später', !(hanna in staende(w2)))
check('W2: Kein Kind einer anderen Gruppe, kein Kind ohne Gruppe',
  ![ida, xaver, otto, alma].some(k => k in staende(w2)) && w2.kinder.length === 7)
check('W2: Die Kinder stehen nach dem Vornamen geordnet',
  w2.kinder.map(k => k.vorname).join() === 'Anton,Berta,Cem,Dora,Emil,Frieda,Gustav')
check('W2: Die Zahlen — 7 im Buch, 2 anwesend, 1 abgemeldet, 1 nicht da, 1 ohne Gehzeit, 1 nur gemeldet, 1 woanders',
  kanon(w2.zahlen) === kanon({ gefuehrt: 7, anwesend: 2, abgemeldet: 1, fehlt: 1, ohneGehzeit: 1, nurGemeldet: 1, woanders: 1 }),
  JSON.stringify(w2.zahlen))
check('… und sie sind die, die die eigene Rechnung der Prüfung ergibt', kanon(w2.zahlen) === kanon(zahlenAus(W2)) && stimmt(w2, W2))
check('W2: Durchgezählt — das LETZTE Mal steht da', kanon(w2.bestaetigt ?? {}) === kanon({ uhrzeit: '10:30', anwesend: 3 }))
check('GEGENPROBE: Am W3 wurde nicht durchgezählt', (await buch(leitung, G1, W3)).body.bestaetigt === null)
const roh = JSON.stringify(w2)
check('W2: In der Antwort steht KEIN Hinweis, kein Kontakt, keine Telefonnummer und kein Grund der Abmeldung',
  ![HINWEIS, 'Nussallergie', MUTTER, 'Buchprüfmutter', '5550177', GRUND, 'Fieber'].some(x => roh.includes(x)))
const akte = await hole(leitung, `/api/kita/kinder/${anton}`)
check('GEGENPROBE: Die Kinderakte zeigt Hinweis, Kontakt und Nummer, die Tagesliste den Hinweis — sie sind also da',
  akte.body.kind?.hinweis === HINWEIS && akte.body.kontakte?.some(c => c.name === MUTTER && c.telefon === TELEFON)
    && JSON.stringify((await hole(leitung, `/api/kita/gruppe?unitId=${G1}`)).body).includes(HINWEIS))
check('W2: Die Leitung darf berichtigen; die Besetzung des Tages steht nicht fest; das Haus war offen',
  w2.darfBerichtigen === true && w2.besetzungFest === false && w2.ohneBetrieb === null)

r = await buch(leitung, G2, W2)
check('W2, Gruppe zwei: Ida und Gustav waren da — Gustav steht dort, obwohl er nach den heutigen Angaben nicht dorthin gehört',
  r.status === 200 && kanon(staende(r.body)) === kanon({ [ida]: 'anwesend', [gustav]: 'anwesend', [karl]: 'fehlt' })
    && r.body.kinder.find(k => k.id === gustav).gefuehrt === false && r.body.kinder.find(k => k.id === ida).gefuehrt === true
    && r.body.zahlen.anwesend === 2 && r.body.zahlen.gefuehrt === 3, JSON.stringify(staende(r.body)))
check('Ein Kind, das die Gruppe gewechselt hat, steht bis zum letzten Tag im Buch der alten — und ab dem ersten im Buch der neuen',
  staende((await buch(leitung, G1, W4)).body)[karl] === 'fehlt' && !(karl in staende((await buch(leitung, G1, W3)).body))
    && staende((await buch(leitung, G2, W3)).body)[karl] === 'fehlt' && !(karl in staende((await buch(leitung, G2, W4)).body)))
check('GEGENPROBE: Am W2 steht in der Gruppe eins bei KEINEM Kind „nicht erschienen" — die Meldung für Emil gehört zum W3',
  w2.kinder.every(k => k.nichtErschienen === false))

// ══ 3. Wann niemand fehlt ══════════════════════════════════════════════════
console.log('\n=== 3. Wann niemand fehlt: Wochenende, Schließzeit, Feiertag ===')
r = await buch(leitung, G1, W3)
check('W3, ein Werktag ohne einen einzigen Aufenthalt: Sechs fehlen — Frieda nicht (kein Betreuungstag)',
  r.body.zahlen.fehlt === 6 && r.body.zahlen.anwesend === 0 && staende(r.body)[frieda] === 'frei' && stimmt(r.body, W3),
  JSON.stringify(r.body.zahlen))
check('W3: Für Emil ging „nicht erschienen" hinaus — das steht bei ihm, und nur bei ihm',
  r.body.kinder.filter(k => k.nichtErschienen).map(k => k.id).join() === emil)
r = await buch(leitung, G1, SA)
check('Am Samstag fehlt niemand: Ohne eingetragene Betreuungszeit gilt Montag bis Freitag',
  r.status === 200 && r.body.zahlen.fehlt === 0 && r.body.zahlen.anwesend === 0 && r.body.kinder.every(k => k.stand === 'frei')
    && r.body.kinder.length === EINS.filter(k => erwartet(k, SA)).length && r.body.ohneBetrieb === null,
  JSON.stringify(r.body.zahlen))
r = await buch(leitung, G1, W5)
check('In der Schließzeit fehlt niemand — und der Grund steht da',
  r.body.ohneBetrieb === 'Schließzeit: Teamtag' && r.body.zahlen.fehlt === 0, `${r.body.ohneBetrieb} ${JSON.stringify(r.body.zahlen)}`)
check('… wer trotzdem da war, steht als anwesend im Buch',
  staende(r.body)[anton] === 'anwesend' && r.body.zahlen.anwesend === 1 && stimmt(r.body, W5))
r = await buch(leitung, G2, W5)
check('GEGENPROBE: Die Schließzeit gilt für das HAUS — auch in Gruppe zwei fehlt an dem Tag niemand',
  r.body.ohneBetrieb === 'Schließzeit: Teamtag' && r.body.zahlen.fehlt === 0 && staende(r.body)[ida] === 'frei')
r = await buch(traeger, GX, W5)
check('GEGENPROBE: Im zweiten Haus ist an dem Tag offen — dort fehlt das Kind',
  r.body.ohneBetrieb === null && staende(r.body)[xaver] === 'fehlt')
r = await buch(leitung, G3, `${JAHR}-01-01`)
check('An Neujahr fehlt niemand: Der Feiertag steht als Grund da',
  r.status === 200 && r.body.ohneBetrieb === 'Neujahr' && staende(r.body)[alma] === 'frei' && r.body.zahlen.fehlt === 0,
  `HTTP ${r.status} ${r.body.ohneBetrieb} ${JSON.stringify(r.body.zahlen ?? {})}`)

r = await buch(leitung, G1, W1)
check('W1: Frieda hat ihren Betreuungstag und war da; Hanna steht ab ihrem ersten Tag im Buch',
  staende(r.body)[frieda] === 'anwesend' && staende(r.body)[hanna] === 'anwesend' && r.body.kinder.length === 8 && stimmt(r.body, W1),
  JSON.stringify(staende(r.body)))
check('W1: 8 im Buch, 2 anwesend, 6 nicht da',
  r.body.zahlen.gefuehrt === 8 && r.body.zahlen.anwesend === 2 && r.body.zahlen.fehlt === 6, JSON.stringify(r.body.zahlen))
await prisma.kindBetreuungszeit.create({ data: { id: 'ah-pruef-zeit-verdreht', kindId: emil, wochentag: wochentag(SA), von: '14:00', bis: '08:00' } })
check('Eine Betreuungszeit, die vor ihrem Beginn endet, ist keine: Emil fehlt am W3 weiter — und am Samstag nicht',
  staende((await buch(leitung, G1, W3)).body)[emil] === 'fehlt' && staende((await buch(leitung, G1, SA)).body)[emil] === 'frei')
await prisma.kindBetreuungszeit.delete({ where: { id: 'ah-pruef-zeit-verdreht' } })

// ══ 4. Heute ═══════════════════════════════════════════════════════════════
console.log('\n=== 4. Heute ===')
r = await buch(leitung, G1, heute)
check('Heute: Anton ist da, Berta war da und ist gegangen',
  staende(r.body)[anton] === 'da' && staende(r.body)[berta] === 'anwesend' && r.body.zahlen.anwesend === 2 && r.body.zahlen.ohneGehzeit === 0)
check(`Heute: Wer noch nicht da ist, ist ${heuteBetreuungstag ? '„noch nicht da" (ein Betreuungstag)' : 'nicht erwartet (kein Betreuungstag)'} — nicht „nicht da"`,
  staende(r.body)[emil] === (heuteBetreuungstag ? 'erwartet' : 'frei') && !Object.values(staende(r.body)).includes('fehlt') && stimmt(r.body, heute),
  JSON.stringify(staende(r.body)))
const liste = (await hole(leitung, `/api/kita/gruppe?unitId=${G1}`)).body
check('Heute: Das Buch zählt so viele Anwesende wie die Tagesliste (da und gegangen)',
  liste.zahlen?.da + liste.zahlen?.gegangen === r.body.zahlen.anwesend && liste.zahlen.da === 1 && liste.zahlen.gegangen === 1,
  JSON.stringify(liste.zahlen))

// ══ 5. Die Fachkraft ═══════════════════════════════════════════════════════
console.log('\n=== 5. Die Fachkraft: die Gruppe ihres Dienstes, vierzehn Tage ===')
r = await buch(f1, null, null)
check('Ohne Dienst heute: zu (403, kein_dienst) — auch das Schreiben',
  r.status === 403 && r.body.grund === 'kein_dienst'
    && (await notiere(f1, { text: 'Eine Notiz ohne Dienst' })).status === 403, `HTTP ${r.status} ${r.body.grund}`)
check('… und der Satz dazu spricht vom GRUPPENBUCH, nicht von der Gruppenliste',
  r.body.error === 'Für heute ist kein Dienst für dich geplant. Das Gruppenbuch öffnet sich nur im Dienst.', r.body.error)
check('GEGENPROBE: Die Tagesliste sagt in derselben Lage „Die Gruppenliste"',
  (await hole(f1, '/api/kita/gruppe')).body.error === 'Für heute ist kein Dienst für dich geplant. Die Gruppenliste öffnet sich nur im Dienst.')
await prisma.scheduleEntry.create({ data: { employeeId: F1, shiftId: SCHICHT, date: heute, locationId: H1, gruppe: G1, ...dienstUmJetzt(jetzt) } })
r = await hole(f1, '/api/kita/gruppenbuch?notausgang=1')
check('Im Dienst, aber nicht eingestempelt: zu — und einen Notausgang gibt es beim Gruppenbuch NICHT',
  r.status === 403 && r.body.grund === 'nicht_eingestempelt'
    && (await sende(f1, '/api/kita/gruppenbuch', 'POST', { text: 'Eine Notiz über den Notausgang', notausgang: true })).status === 403,
  `HTTP ${r.status} ${r.body.grund}`)
check('… mit dem Satz „Das Gruppenbuch öffnet sich mit dem Einstempeln"',
  r.body.error === 'Du bist noch nicht eingestempelt. Das Gruppenbuch öffnet sich mit dem Einstempeln.', r.body.error)
check('GEGENPROBE: Die Tagesliste öffnet der Notausgang in derselben Lage',
  (await hole(f1, '/api/kita/gruppe?notausgang=1')).status === 200)
await prisma.timeLog.create({ data: { employeeId: F1, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })
vorher = await zugriffe(uF1.id)
r = await buch(f1, null, null)
check('Eingestempelt im Dienst: Das Buch der eigenen Gruppe ist offen, für heute',
  r.status === 200 && r.body.gruppe?.id === G1 && r.body.tag === heute && r.body.leitung === false, `HTTP ${r.status}`)
check('… sie darf schreiben, aber nichts berichtigen; zurück geht es vierzehn Tage',
  r.body.darfSchreiben === true && r.body.darfBerichtigen === false && r.body.fruehestens === tagPlus(heute, -14))
check('… und das Öffnen steht im Zugriffsprotokoll', await zugriffe(uF1.id) === vorher + 1)
r = await buch(f1, G2, W2)
check('Eine mitgeschickte fremde Gruppe wird nicht beachtet: Es bleibt die des Dienstes',
  r.status === 200 && r.body.gruppe?.id === G1 && !(ida in staende(r.body)) && stimmt(r.body, W2))
check('Auch die Fachkraft sieht weder Hinweis noch Kontakt noch Grund',
  ![HINWEIS, MUTTER, '5550177', GRUND].some(x => JSON.stringify(r.body).includes(x)))
check('Für einen vergangenen Tag darf sie nicht schreiben', r.body.darfSchreiben === false)
check('Vierzehn Tage zurück: offen', (await buch(f1, null, tagPlus(heute, -14))).status === 200)
r = await buch(f1, null, tagPlus(heute, -15))
check('Fünfzehn Tage zurück: zu (403, zu_weit_zurueck) — mit dem frühesten Tag',
  r.status === 403 && r.body.grund === 'zu_weit_zurueck' && r.body.fruehestens === tagPlus(heute, -14), `HTTP ${r.status} ${r.body.grund}`)
check('GEGENPROBE: Die Leitung schlägt denselben Tag auf', (await buch(leitung, G1, tagPlus(heute, -15))).status === 200)
check('Kein Monatsblatt, kein Berichtigen, kein Nachtragen für die Fachkraft (403)',
  (await blatt(f1, G1, heute.slice(0, 7))).status === 403
    && (await trage(f1, { kindId: emil, tag: W3, kommen: '08:00', gehen: '12:00', grund: 'Ein Nachtrag der Fachkraft' })).status === 403
    && (await sende(f1, `/api/kita/aufenthalt/${w2.kinder.find(k => k.id === berta).aufenthalte[0].id}`, 'PATCH', { gehen: '15:00', grund: 'Eine Berichtigung der Fachkraft' })).status === 403
    && await prisma.kindAufenthalt.count({ where: { kindId: emil } }) === 0)

// ══ 6. Notizen ═════════════════════════════════════════════════════════════
console.log('\n=== 6. Notizen: zur Gruppe, zum Tag, nur angehängt ===')
const TEXT = 'Ausflug zum Spielplatz, zurück um 11:30.'
r = await notiere(f1, { text: TEXT })
const n1 = r.body.id
check('Die Fachkraft schreibt eine Notiz zum heutigen Tag (201)', r.status === 201 && typeof n1 === 'string', `HTTP ${r.status}`)
let zeile = await prisma.kitaGruppenbuchnotiz.findUnique({ where: { id: n1 } })
check('… sie gehört zur Gruppe des Dienstes und zu heute, und wer sie geschrieben hat, steht dabei',
  zeile?.unitId === G1 && zeile.locationId === H1 && zeile.customerId === A && zeile.datum === heute && zeile.verfasstVon === uF1.id)
check('… der Text liegt verschlüsselt in der Datenbank',
  zeile?.textVerschluesselt?.startsWith('k1.') && !zeile.textVerschluesselt.includes('Spielplatz'))
r = await buch(f1, null, null)
let n = r.body.notizen?.find(x => x.id === n1)
check('Im Buch steht sie im Klartext, mit dem Namen der Verfasserin — als eigene, zurückziehbar, nicht nachgetragen',
  n?.text === TEXT && n.verfasser === 'Buch Fachkraft Eins' && n.eigen === true && n.zurueckziehbar === true
    && n.nachgetragen === false && n.zurueckgezogen === null, JSON.stringify(n))
check('In der Antwort steht KEINE Kennung eines Kontos', !JSON.stringify(r.body).includes(uF1.id) && !('verfasstVon' in (n ?? {})))
n = (await buch(leitung, G1, heute)).body.notizen?.find(x => x.id === n1)
check('Die Leitung liest sie — nicht als eigene, aber zurückziehbar', n?.text === TEXT && n.eigen === false && n.zurueckziehbar === true)
check('GEGENPROBE: Im Buch der Nachbargruppe steht sie nicht', !(await buch(leitung, G2, heute)).body.notizen.some(x => x.id === n1))
check('Für einen vergangenen Tag schreibt die Fachkraft nicht (403, nur_heute)',
  (r = await notiere(f1, { tag: W1, text: 'Eine Notiz zu gestern' })).status === 403 && r.body.grund === 'nur_heute'
    && await prisma.kitaGruppenbuchnotiz.count({ where: { unitId: G1, datum: W1 } }) === 0, `HTTP ${r.status} ${r.body.grund}`)
check('Eine mitgeschickte fremde Gruppe ändert nichts: Die Notiz landet in der Gruppe des Dienstes',
  (r = await notiere(f1, { unitId: G2, text: 'Diese Notiz gehört in Gruppe eins.' })).status === 201
    && (await prisma.kitaGruppenbuchnotiz.findUnique({ where: { id: r.body.id } }))?.unitId === G1)
check('Die Notizen stehen in der Reihenfolge, in der sie geschrieben wurden',
  (await buch(f1, null, null)).body.notizen.map(x => x.id).join() === [n1, r.body.id].join())

// Länge
check('Zwei Zeichen sind keine Notiz (400), drei schon (201)',
  (await notiere(f1, { text: 'ab' })).status === 400 && (await notiere(f1, { text: '  ab  ' })).status === 400
    && (await notiere(f1, { text: 'abc' })).status === 201)
check('1001 Zeichen sind zu viel (400) — abgewiesen, nicht abgeschnitten; 1000 gehen (201)',
  (await notiere(f1, { text: 'x'.repeat(1001) })).status === 400 && (await notiere(f1, { text: 'x'.repeat(1000) })).status === 201
    && await prisma.kitaGruppenbuchnotiz.count({ where: { unitId: G1, datum: heute } }) === 4)
check('Ohne Text, mit einer Zahl statt Text: 400',
  (await notiere(f1, {})).status === 400 && (await notiere(f1, { text: 12345 })).status === 400)

// Nichts über ein einzelnes Kind
r = await notiere(f1, { text: 'Heute kam Herr Fischer vom Gesundheitsamt.' })
check('Steht der Nachname eines Kindes der Gruppe im Text, wird nachgefragt (409, name_im_text) — mit dem Namen',
  r.status === 409 && r.body.grund === 'name_im_text' && r.body.name === 'Fischer'
    && await prisma.kitaGruppenbuchnotiz.count({ where: { unitId: G1, datum: heute } }) === 4, `HTTP ${r.status} ${JSON.stringify(r.body)}`)
check('… auch klein geschrieben, auch mit Zeichen jenseits von a bis z',
  (await notiere(f1, { text: 'der fischer war da' })).body.grund === 'name_im_text'
    && (await notiere(f1, { text: 'Familie Yıldız bringt Kuchen mit' })).body.name === 'Yıldız'
    && (await notiere(f1, { text: 'Weiß noch jemand, wo der Schlüssel ist?' })).body.name === 'Weiß')
r = await notiere(f1, { text: 'Heute kam Herr Fischer vom Gesundheitsamt.', trotzdem: true })
check('Mit „trotzdem" wird dieselbe Notiz gespeichert (201) — die Regel fragt nach, sie verbietet nicht', r.status === 201, `HTTP ${r.status}`)
const nFischer = r.body.id
check('GEGENPROBE: Ein Wort, das den Namen nur ENTHÄLT, löst nichts aus (Fischerei, Kleingruppe)',
  (await notiere(f1, { text: 'Besuch in der Fischerei, Kleingruppe mit vier Kindern' })).status === 201)
check('GEGENPROBE: Der Nachname eines Kindes der NACHBARGRUPPE löst nichts aus',
  (await notiere(f1, { text: 'Im Sommer wird der Garten umgebaut' })).status === 201)

// Zurückziehen
r = await ziehe(f1, n1)
check('Die eigene Notiz zieht die Fachkraft zurück — ohne Grund (200)', r.status === 200, `HTTP ${r.status}`)
zeile = await prisma.kitaGruppenbuchnotiz.findUnique({ where: { id: n1 } })
check('… die Zeile bleibt, der Text ist wirklich weg, und es steht da, wer zurückgezogen hat',
  zeile !== null && zeile.textVerschluesselt === null && zeile.zurueckgezogenVon === uF1.id && zeile.zurueckgezogenAm !== null)
n = (await buch(f1, null, null)).body.notizen.find(x => x.id === n1)
check('Im Buch steht: zurückgezogen, von wem — ohne Text und nicht noch einmal zurückziehbar',
  n?.text === null && n.zurueckgezogen?.von === 'Buch Fachkraft Eins' && n.zurueckziehbar === false, JSON.stringify(n))
check('Ein zweites Mal: 409 (schon_zurueckgezogen)',
  (r = await ziehe(f1, n1)).status === 409 && r.body.grund === 'schon_zurueckgezogen', `HTTP ${r.status}`)
await prisma.kitaGruppenbuchnotiz.update({ where: { id: nFischer }, data: { verfasstAm: new Date(Date.now() - 11 * 60000) } })
r = await ziehe(f1, nFischer)
check('Nach elf Minuten zieht die Fachkraft die eigene Notiz nicht mehr zurück (409, zu_spaet)',
  r.status === 409 && r.body.grund === 'zu_spaet'
    && (await prisma.kitaGruppenbuchnotiz.findUnique({ where: { id: nFischer } })).textVerschluesselt !== null, `HTTP ${r.status} ${r.body.grund}`)
check('… und im Buch wird sie ihr dafür auch nicht mehr angeboten',
  (await buch(f1, null, null)).body.notizen.find(x => x.id === nFischer)?.zurueckziehbar === false)
await prisma.kitaGruppenbuchnotiz.update({ where: { id: nFischer }, data: { verfasstAm: new Date(Date.now() - 9 * 60000) } })
// Auch das Zurückziehen ist an den Dienst gebunden — wie alles, was eine Fachkraft im Gruppenbuch tut.
const stempel = await prisma.timeLog.findFirst({ where: { employeeId: F1, date: heute } })
await prisma.timeLog.delete({ where: { id: stempel.id } })
r = await ziehe(f1, nFischer)
check('Nicht eingestempelt zieht die Fachkraft auch die eigene frische Notiz nicht zurück (403, nicht_eingestempelt)',
  r.status === 403 && r.body.grund === 'nicht_eingestempelt' && /Das Gruppenbuch öffnet sich mit dem Einstempeln/.test(r.body.error)
    && (await prisma.kitaGruppenbuchnotiz.findUnique({ where: { id: nFischer } })).zurueckgezogenAm === null, `HTTP ${r.status} ${r.body.grund}`)
await prisma.timeLog.create({ data: { employeeId: F1, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })
const dienstF1 = await prisma.scheduleEntry.findFirst({ where: { employeeId: F1, date: heute } })
await prisma.scheduleEntry.update({ where: { id: dienstF1.id }, data: { gruppe: G2 } })
check('Im Dienst in einer ANDEREN Gruppe: Das Buch mit der eigenen Notiz ist für sie gerade zu — sie sieht aus wie eine, die es nicht gibt (404)',
  (await ziehe(f1, nFischer)).status === 404 && (await prisma.kitaGruppenbuchnotiz.findUnique({ where: { id: nFischer } })).zurueckgezogenAm === null)
await prisma.scheduleEntry.update({ where: { id: dienstF1.id }, data: { gruppe: G1 } })
check('GEGENPROBE: Im Dienst in ihrer Gruppe, eingestempelt, nach neun Minuten: Es geht (200)', (await ziehe(f1, nFischer)).status === 200)

// Die Kollegin und die Leitung
await prisma.scheduleEntry.create({ data: { employeeId: F2, shiftId: SCHICHT, date: heute, locationId: H1, gruppe: G2, ...dienstUmJetzt(jetzt) } })
await prisma.timeLog.create({ data: { employeeId: F2, date: heute, clockIn: jetzt, clockInAt: new Date(), locationId: H1 } })
const nKollegin = (await notiere(f2, { text: 'Die Heizung im Gruppenraum zwei ist ausgefallen.' })).body.id
const nEins = (await notiere(f1, { text: 'Elternabend am Donnerstag angekündigt.' })).body.id
check('Die Kollegin in Gruppe zwei liest und schreibt in IHREM Buch',
  (r = await buch(f2, null, null)).status === 200 && r.body.gruppe.id === G2 && r.body.notizen.some(x => x.id === nKollegin)
    && !r.body.notizen.some(x => x.id === nEins))
check('Eine fremde Notiz zieht eine Fachkraft nicht zurück — sie sieht aus wie eine, die es nicht gibt (404)',
  (await ziehe(f2, nEins)).status === 404 && (await ziehe(f1, nKollegin)).status === 404 && (await ziehe(f1, 'gibt-es-nicht')).status === 404
    && (await prisma.kitaGruppenbuchnotiz.findUnique({ where: { id: nEins } })).textVerschluesselt !== null)
/*
 * Die Kollegin in DERSELBEN Gruppe. Die beiden Checks davor liegen über eine Gruppengrenze — dort weist schon
 * die Dienstbindung ab, und eine Gegenprobe („die Fachkraft zieht eine fremde Notiz zurück") blieb grün: Ob
 * geprüft wird, WER geschrieben hat, zeigte sich nirgends. Hier steht sie im selben Dienst, in derselben
 * Gruppe, innerhalb der zehn Minuten — und es bleibt eine fremde Notiz.
 */
const dienstF2 = await prisma.scheduleEntry.findFirst({ where: { employeeId: F2, date: heute } })
await prisma.scheduleEntry.update({ where: { id: dienstF2.id }, data: { gruppe: G1 } })
check('Auch die Kollegin im Dienst in DERSELBEN Gruppe zieht die frische Notiz einer anderen nicht zurück (404) — lesen kann sie sie',
  (r = await buch(f2, null, null)).body.gruppe?.id === G1 && r.body.notizen.find(x => x.id === nEins)?.eigen === false
    && r.body.notizen.find(x => x.id === nEins).zurueckziehbar === false
    && (await ziehe(f2, nEins)).status === 404 && (await prisma.kitaGruppenbuchnotiz.findUnique({ where: { id: nEins } })).zurueckgezogenAm === null,
  `Gruppe ${r.body.gruppe?.id}`)
await prisma.scheduleEntry.update({ where: { id: dienstF2.id }, data: { gruppe: G2 } })
check('Die Leitung zieht NICHT ohne Grund zurück (400) — auch nicht mit vier Zeichen',
  (await ziehe(leitung, nEins)).status === 400 && (await ziehe(leitung, nEins, { grund: 'kurz' })).status === 400
    && (await prisma.kitaGruppenbuchnotiz.findUnique({ where: { id: nEins } })).zurueckgezogenAm === null)
r = await ziehe(leitung, nEins, { grund: 'Falscher Tag' })
check('Mit Grund zieht die Leitung jede Notiz ihres Hauses zurück (200)', r.status === 200, `HTTP ${r.status}`)
const protokoll = await prisma.auditLog.findFirst({ where: { entityType: 'KitaGruppenbuchnotiz', entityId: nEins } })
check('… im Protokoll stehen Grund, Gruppe und Tag — der Text der Notiz NICHT',
  protokoll?.action === 'delete' && protokoll.userId === uLeitung.id && protokoll.details?.grund === 'Falscher Tag'
    && protokoll.details.unitId === G1 && protokoll.details.datum === heute && !JSON.stringify(protokoll.details).includes('Elternabend'))
check('GEGENPROBE: Zieht die Fachkraft selbst zurück, steht nichts im Protokoll — es gibt keinen Grund festzuhalten',
  await prisma.auditLog.count({ where: { entityType: 'KitaGruppenbuchnotiz', entityId: n1 } }) === 0)
const nHausZwei = (await notiere(traeger, { unitId: GX, text: 'Eine Notiz im zweiten Haus.' })).body.id
check('Die Leitung zieht keine Notiz eines anderen Hauses zurück (404); ein fremder Träger und Eltern auch nicht',
  (await ziehe(leitung, nHausZwei, { grund: 'Ein Versuch von nebenan' })).status === 404
    && (await ziehe(fremd, nEins, { grund: 'Ein Versuch von außen' })).status === 404
    && (await ziehe(eltern, nKollegin, { grund: 'Ein Versuch der Eltern' })).status === 403
    && (await prisma.kitaGruppenbuchnotiz.findUnique({ where: { id: nHausZwei } })).zurueckgezogenAm === null)

// Nachtragen durch die Leitung: im laufenden und im vergangenen Monat
const MONAT = heute.slice(0, 7)
const VORMONAT_ERSTER = `${tagPlus(`${MONAT}-01`, -1).slice(0, 7)}-01`
const DAVOR_LETZTER = tagPlus(VORMONAT_ERSTER, -1)
r = await notiere(leitung, { unitId: G1, tag: VORMONAT_ERSTER, text: 'Nachgetragen: Feueralarm-Übung um zehn.' })
check('Die Leitung trägt eine Notiz zum Ersten des vergangenen Monats nach (201)', r.status === 201, `HTTP ${r.status}`)
r = await buch(leitung, G1, VORMONAT_ERSTER)
check('… im Buch steht sie als NACHGETRAGEN, und zu dem Tag darf die Leitung schreiben',
  r.body.notizen.length === 1 && r.body.notizen[0].nachgetragen === true && r.body.notizen[0].verfasser === 'Buch Leitung Haus Eins'
    && r.body.notizen[0].eigen === true && r.body.darfSchreiben === true)
r = await notiere(leitung, { unitId: G1, tag: DAVOR_LETZTER, text: 'Zu spät für das Gruppenbuch.' })
check('Einen Tag früher — der Letzte des Monats davor — geht es nicht mehr (409, zu_alt)',
  r.status === 409 && r.body.grund === 'zu_alt'
    && await prisma.kitaGruppenbuchnotiz.count({ where: { unitId: G1, datum: DAVOR_LETZTER } }) === 0, `HTTP ${r.status} ${r.body.grund}`)
r = await buch(leitung, G1, DAVOR_LETZTER)
check('… das Buch sagt es vorher: Zu dem Tag schreibt niemand mehr — berichtigen lässt er sich weiter',
  r.status === 200 && r.body.darfSchreiben === false && r.body.darfBerichtigen === true)
check('Die Leitung braucht eine Gruppe (400) und kommt in keine fremde (404)',
  (await notiere(leitung, { text: 'Eine Notiz ohne Gruppe' })).status === 400
    && (await notiere(leitung, { unitId: GX, text: 'Eine Notiz für nebenan' })).status === 404
    && (await notiere(fremd, { unitId: G1, text: 'Eine Notiz von außen' })).status === 404)

// ══ 7. Berichtigen und Nachtragen ══════════════════════════════════════════
console.log('\n=== 7. Berichtigen und Nachtragen: ohne Frist, mit Grund ===')
const ALT1 = `${JAHR - 5}-01-02`, ALT2 = `${JAHR - 5}-01-03`
const alterAufenthalt = await war(alma, G3, ALT1, '08:00', null)
await prisma.kitaBesetzungstag.create({ data: { customerId: A, locationId: H1, datum: ALT1, gruppen: [], gestempelt: false, regel: {} } })
r = await buch(leitung, G3, ALT1)
check('Ein fünf Jahre alter Tag lässt sich aufschlagen: Alma war da, die Gehzeit fehlt',
  r.status === 200 && staende(r.body)[alma] === 'ohne_gehzeit' && r.body.darfBerichtigen === true && r.body.darfSchreiben === false,
  `HTTP ${r.status} ${JSON.stringify(staende(r.body))}`)
check('… und das Buch sagt, dass die Besetzung dieses Tages im Rückblick schon feststeht', r.body.besetzungFest === true)
r = await sende(leitung, `/api/kita/aufenthalt/${alterAufenthalt.id}`, 'PATCH', { gehen: '15:00', grund: 'Gehzeit laut Gruppenzettel' })
check('Die Leitung berichtigt ihn — fünf Jahre später, mit Begründung (200): Für das Berichtigen gibt es keine Frist',
  r.status === 200 && staende((await buch(leitung, G3, ALT1)).body)[alma] === 'anwesend', `HTTP ${r.status}`)
check('GEGENPROBE: Ohne Begründung nicht (400)',
  (await sende(leitung, `/api/kita/aufenthalt/${alterAufenthalt.id}`, 'PATCH', { gehen: '16:00' })).status === 400
    && (await prisma.kindAufenthalt.findUnique({ where: { id: alterAufenthalt.id } })).gehen === '15:00')

// Eine Meldung der Eltern, die nie jemand bestätigt hat: Am W3 liegen zwei — von Dora (am Türschild) und von Gustav.
const mDora = await war(dora, G1, W3, '08:10', null, { quelle: 'tuer', unbestaetigt: true })
const mGustav = await war(gustav, G1, W3, '08:20', null, { quelle: 'eltern', unbestaetigt: true })
plan[W3] = { [dora]: 'gemeldet', [gustav]: 'gemeldet' }
const aendere = (cookie, id, daten) => sende(cookie, `/api/kita/aufenthalt/${id}`, 'PATCH', daten)
r = await buch(leitung, G1, W3)
check('W3: Dora und Gustav sind nur gemeldet — 2 nur gemeldet, niemand anwesend',
  staende(r.body)[dora] === 'gemeldet' && staende(r.body)[gustav] === 'gemeldet' && r.body.zahlen.nurGemeldet === 2 && r.body.zahlen.anwesend === 0
    && r.body.kinder.find(k => k.id === dora).aufenthalte[0].kommenQuelle === 'tuer' && stimmt(r.body, W3), JSON.stringify(r.body.zahlen))
r = await aendere(leitung, mDora.id, { bestaetigen: true, grund: 'Laut Gruppenzettel da gewesen' })
check('Bestätigen ohne Gehzeit geht an einem vergangenen Tag nicht (400) — die Meldung bleibt, was sie war',
  r.status === 400 && /braucht eine Gehzeit/.test(r.body.error) && (await prisma.kindAufenthalt.findUnique({ where: { id: mDora.id } })).bestaetigtAm === null,
  `HTTP ${r.status} ${r.body.error}`)
r = await aendere(leitung, mDora.id, { gehen: '15:00', grund: 'Abgeholt um drei, laut Mutter' })
zeile = await prisma.kindAufenthalt.findUnique({ where: { id: mDora.id } })
check('Wer nur die Uhrzeit berichtigt, bestätigt damit NICHTS: Die Gehzeit steht da, Dora bleibt „nur gemeldet"',
  r.status === 200 && zeile.gehen === '15:00' && zeile.bestaetigtAm === null && zeile.bestaetigtVon === null
    && staende((await buch(leitung, G1, W3)).body)[dora] === 'gemeldet', `HTTP ${r.status}`)
check('Bestätigen braucht eine Begründung (400) — und ist der Leitung vorbehalten (403 für die Fachkraft)',
  (await aendere(leitung, mDora.id, { bestaetigen: true })).status === 400 && (await aendere(leitung, mDora.id, { bestaetigen: true, grund: 'kurz' })).status === 400
    && (await aendere(f1, mDora.id, { bestaetigen: true, grund: 'Eine Bestätigung der Fachkraft' })).status === 403
    && (await prisma.kindAufenthalt.findUnique({ where: { id: mDora.id } })).bestaetigtAm === null)
r = await aendere(leitung, mDora.id, { bestaetigen: true, grund: 'Laut Gruppenzettel da gewesen' })
zeile = await prisma.kindAufenthalt.findUnique({ where: { id: mDora.id } })
check('Ausdrücklich bestätigt (200): Der Aufenthalt gilt, bestätigt von der Leitung — und woher er kam, steht weiter da',
  r.status === 200 && zeile.bestaetigtAm !== null && zeile.bestaetigtVon === uLeitung.id && zeile.kommenQuelle === 'tuer' && zeile.kommen === '08:10' && zeile.gehen === '15:00',
  `HTTP ${r.status}`)
const bestaetigungsProtokoll = await prisma.auditLog.findFirst({ where: { entityType: 'KindAufenthalt', entityId: mDora.id, action: 'update' }, orderBy: { createdAt: 'desc' } })
check('… im Protokoll steht, dass bestätigt wurde, von wem und warum',
  bestaetigungsProtokoll?.details?.bestaetigt === true && bestaetigungsProtokoll.userId === uLeitung.id && bestaetigungsProtokoll.details.grund === 'Laut Gruppenzettel da gewesen')
check('GEGENPROBE: Im Protokoll der bloßen Berichtigung davor steht davon nichts',
  (await prisma.auditLog.findMany({ where: { entityType: 'KindAufenthalt', entityId: mDora.id, action: 'update' } })).filter(z => z.details?.bestaetigt === true).length === 1
    && await prisma.auditLog.count({ where: { entityType: 'KindAufenthalt', entityId: mDora.id, action: 'update' } }) === 2)
plan[W3][dora] = 'anwesend'
r = await buch(leitung, G1, W3)
check('Im Buch war Dora am W3 jetzt da — 1 anwesend, 1 nur gemeldet',
  staende(r.body)[dora] === 'anwesend' && r.body.zahlen.anwesend === 1 && r.body.zahlen.nurGemeldet === 1 && stimmt(r.body, W3), JSON.stringify(r.body.zahlen))
check('Ein zweites Mal bestätigen: 409 — er ist es schon',
  (r = await aendere(leitung, mDora.id, { bestaetigen: true, grund: 'Noch einmal bestätigt' })).status === 409 && /schon bestätigt/.test(r.body.error), `HTTP ${r.status}`)
check('GEGENPROBE: Berichtigen lässt er sich weiter — bestätigt bleibt er dabei',
  (await aendere(leitung, mDora.id, { gehen: '15:10', grund: 'Fünf nach, nicht um drei' })).status === 200
    && (await prisma.kindAufenthalt.findUnique({ where: { id: mDora.id } })).bestaetigtVon === uLeitung.id)
// Gustav war nicht da: Die Meldung wird entfernt.
check('War das Kind nicht da, entfernt die Leitung die Meldung — mit Grund (ohne: 400)',
  (await sende(leitung, `/api/kita/aufenthalt/${mGustav.id}`, 'DELETE', {})).status === 400
    && (await sende(leitung, `/api/kita/aufenthalt/${mGustav.id}`, 'DELETE', { grund: 'War laut Gruppe nicht da' })).status === 200
    && await prisma.kindAufenthalt.findUnique({ where: { id: mGustav.id } }) === null)
delete plan[W3][gustav]
r = await buch(leitung, G1, W3)
check('… danach steht Gustav am W3 wieder als „nicht da" im Buch, und nichts ist mehr „nur gemeldet"',
  staende(r.body)[gustav] === 'fehlt' && r.body.zahlen.nurGemeldet === 0 && stimmt(r.body, W3), JSON.stringify(r.body.zahlen))

r = await trage(leitung, { kindId: emil, tag: W2, kommen: '08:15', gehen: '14:45', grund: 'Tablet war aus, laut Gruppenzettel da' })
check('Emil war am W2 doch da: Die Leitung trägt den Aufenthalt nach (201)', r.status === 201 && typeof r.body.id === 'string', `HTTP ${r.status} ${JSON.stringify(r.body)}`)
zeile = await prisma.kindAufenthalt.findUnique({ where: { id: r.body.id ?? '' } })
check('… am Aufenthalt steht als Quelle „nachtrag", für Kommen und Gehen; er ist bestätigt und liegt in der Gruppe des Tages',
  zeile?.kommenQuelle === 'nachtrag' && zeile.gehenQuelle === 'nachtrag' && zeile.bestaetigtAm !== null && zeile.bestaetigtVon === uLeitung.id
    && zeile.unitId === G1 && zeile.locationId === H1 && zeile.customerId === A && zeile.kommen === '08:15' && zeile.gehen === '14:45')
const nachtragProtokoll = await prisma.auditLog.findFirst({ where: { entityType: 'KindAufenthalt', entityId: r.body.id ?? '', action: 'create' } })
check('… und im Protokoll, wer nachgetragen hat und warum',
  nachtragProtokoll?.userId === uLeitung.id && nachtragProtokoll.details?.grund === 'Tablet war aus, laut Gruppenzettel da'
    && nachtragProtokoll.details.nachgetragen === true && nachtragProtokoll.details.kindId === emil && nachtragProtokoll.details.datum === W2)
plan[W2][emil] = 'anwesend'
r = await buch(leitung, G1, W2)
check('Im Buch war Emil am W2 jetzt da — 3 anwesend, niemand fehlt',
  staende(r.body)[emil] === 'anwesend' && r.body.zahlen.anwesend === 3 && r.body.zahlen.fehlt === 0 && stimmt(r.body, W2)
    && r.body.kinder.find(k => k.id === emil).aufenthalte[0].kommenQuelle === 'nachtrag', JSON.stringify(r.body.zahlen))
const auskunft = JSON.stringify((await hole(leitung, `/api/kita/kinder/${emil}/auskunft`)).body)
check('In der Auskunft an die Eltern steht der Aufenthalt — und dass er nachgetragen ist',
  auskunft.includes('"kommen":"08:15"') && auskunft.includes('"erfasstDurch":"nachtrag"'), auskunft.slice(0, 300))

const nein = async (daten, status, grund) => {
  const a = await trage(leitung, { kindId: berta, tag: W3, kommen: '08:00', gehen: '12:00', grund: 'Ein Nachtrag zur Probe', ...daten })
  return a.status === status && (grund === undefined || a.body.grund === grund)
}
check('Nachtragen nur mit Begründung (400) — vier Zeichen sind keine',
  await nein({ grund: undefined }, 400) && await nein({ grund: 'kurz' }, 400) && await nein({ grund: '     ' }, 400))
check('Nachtragen nur für einen vergangenen Tag: heute (400, nicht_vergangen) und morgen nicht',
  await nein({ tag: heute }, 400, 'nicht_vergangen') && await nein({ tag: tagPlus(heute, 1) }, 400, 'nicht_vergangen') && await nein({ tag: 'neulich' }, 400))
check('Nachtragen nur mit Gehzeit, und sie liegt nicht vor dem Kommen (400)',
  await nein({ gehen: undefined }, 400) && await nein({ gehen: null }, 400) && await nein({ gehen: '07:59' }, 400)
    && await nein({ kommen: '25:00' }, 400) && await nein({ kommen: undefined }, 400))
check('… nichts davon hat einen Aufenthalt angelegt', await prisma.kindAufenthalt.count({ where: { kindId: berta, datum: { in: [W3, heute, tagPlus(heute, 1)] } } }) === 1)
check('Ein Nachtrag, der sich mit einem Aufenthalt des Tages überschneidet: 409 (ueberschneidung) — mit dessen Zeiten',
  (r = await trage(leitung, { kindId: anton, tag: W2, kommen: '11:00', gehen: '13:30', grund: 'Überschneidet sich mit beiden' })).status === 409
    && r.body.grund === 'ueberschneidung' && r.body.error.includes('08:00–12:00'), `HTTP ${r.status} ${JSON.stringify(r.body)}`)
check('… auch mit einem OFFENEN: Er reicht bis zum Ende des Tages',
  (r = await trage(leitung, { kindId: berta, tag: W2, kommen: '16:00', gehen: '17:00', grund: 'Nach dem offenen Aufenthalt' })).status === 409
    && r.body.grund === 'ueberschneidung' && r.body.error.includes('08:30–offen'))
check('GEGENPROBE: Genau in die Lücke zwischen zwei Aufenthalten passt einer (201)',
  (await trage(leitung, { kindId: anton, tag: W2, kommen: '12:00', gehen: '13:00', grund: 'Mittagessen im Haus' })).status === 201
    && (await buch(leitung, G1, W2)).body.kinder.find(k => k.id === anton).aufenthalte.map(a => a.kommen).join() === '08:00,12:00,13:00')
check('Vor dem Beginn der Betreuung lässt sich nichts nachtragen (409, nicht_betreut)',
  (r = await trage(leitung, { kindId: hanna, tag: W2, kommen: '08:00', gehen: '12:00', grund: 'Vor dem ersten Tag' })).status === 409 && r.body.grund === 'nicht_betreut')
check('Für ein Kind ohne Gruppe an dem Tag auch nicht (409, keine_gruppe)',
  (r = await trage(leitung, { kindId: otto, tag: W2, kommen: '08:00', gehen: '12:00', grund: 'Ein Kind ohne Gruppe' })).status === 409 && r.body.grund === 'keine_gruppe')
check('Ein Kind eines anderen Hauses, eines fremden Trägers oder keines: 404 — für Eltern 403',
  (await trage(leitung, { kindId: xaver, tag: W3, kommen: '08:00', gehen: '12:00', grund: 'Ein Kind von nebenan' })).status === 404
    && (await trage(fremd, { kindId: emil, tag: W3, kommen: '08:00', gehen: '12:00', grund: 'Ein Kind von außen' })).status === 404
    && (await trage(leitung, { kindId: 'gibt-es-nicht', tag: W3, kommen: '08:00', gehen: '12:00', grund: 'Ein Kind, das es nicht gibt' })).status === 404
    && (await trage(eltern, { kindId: emil, tag: W3, kommen: '08:00', gehen: '12:00', grund: 'Ein Nachtrag der Eltern' })).status === 403
    && await prisma.kindAufenthalt.count({ where: { kindId: { in: [xaver, emil, hanna, otto] }, datum: W3 } }) === 0)
check('Gehörte das Kind an dem Tag zur Gruppe eines ANDEREN Hauses, trägt die Leitung dort nichts nach (409, keine_gruppe) — die Träger-Ebene schon, im Haus der Gruppe',
  (r = await trage(leitung, { kindId: moritz, tag: W4, kommen: '08:00', gehen: '12:00', grund: 'Vor dem Umzug ins Haus eins' })).status === 409 && r.body.grund === 'keine_gruppe'
    && await prisma.kindAufenthalt.count({ where: { kindId: moritz } }) === 0
    && (r = await trage(traeger, { kindId: moritz, tag: W4, kommen: '08:00', gehen: '12:00', grund: 'Vor dem Umzug ins Haus eins' })).status === 201
    && r.body.unitId === GX && (await prisma.kindAufenthalt.findUnique({ where: { id: r.body.id } })).locationId === H2, `HTTP ${r.status} ${JSON.stringify(r.body)}`)
check('GEGENPROBE: Die Träger-Ebene trägt für das Kind im zweiten Haus nach (201) — in dessen Gruppe und Haus',
  (r = await trage(traeger, { kindId: xaver, tag: W3, kommen: '08:00', gehen: '12:00', grund: 'Nachtrag im zweiten Haus' })).status === 201
    && r.body.unitId === GX && (await prisma.kindAufenthalt.findUnique({ where: { id: r.body.id } })).locationId === H2)
const doppelt = await Promise.all([1, 2].map(() => trage(leitung, { kindId: cem, tag: W4, kommen: '09:00', gehen: '15:00', grund: 'Zweimal im selben Augenblick' })))
check('Zwei gleiche Nachträge im selben Augenblick ergeben EINEN Aufenthalt (201 und 409)',
  doppelt.map(x => x.status).sort().join() === '201,409' && await prisma.kindAufenthalt.count({ where: { kindId: cem, datum: W4 } }) === 1,
  doppelt.map(x => x.status).join())
plan[W4] = { [cem]: 'anwesend' }

// ══ 8. Das Monatsblatt ═════════════════════════════════════════════════════
console.log('\n=== 8. Das Monatsblatt: Kinder mal Tage, aus derselben Rechnung ===')
const BLATTMONAT = W2.slice(0, 7)
vorher = await zugriffe(uLeitung.id)
r = await blatt(leitung, G1, BLATTMONAT)
const b = r.body
check('Die Leitung öffnet das Monatsblatt ihrer Gruppe (200) — mit Haus, Träger und Gruppe im Kopf',
  r.status === 200 && b.gruppe?.id === G1 && b.standort === 'Prüfhaus Gruppenbuch' && typeof b.traeger === 'string' && b.traeger.length > 0
    && b.monat === BLATTMONAT && b.heute === heute, `HTTP ${r.status}`)
check('… das steht im Zugriffsprotokoll', await zugriffe(uLeitung.id) === vorher + 1)
const monatsende = m => { const [j, mo] = m.split('-').map(Number); return new Date(Date.UTC(j, mo, 0)).toISOString().slice(0, 10) }
const ende = monatsende(BLATTMONAT) > heute ? heute : monatsende(BLATTMONAT)
const tageDesBlatts = []
for (let t = `${BLATTMONAT}-01`; t <= ende; t = tagPlus(t, 1)) tageDesBlatts.push(t)
check('Das Blatt reicht vom Ersten bis zum Letzten — im laufenden Monat bis heute, und es sagt das',
  b.tage.map(t => t.tag).join() === tageDesBlatts.join() && b.von === tageDesBlatts[0] && b.bis === ende, `${b.von} … ${b.bis}`)
// Die Feiertage und Schließzeiten des Monats, wie das Blatt sie nennt — damit rechnet die Prüfung jede Zelle nach.
for (const t of b.tage) zu[t.tag] = t.ohneBetrieb
check('Die Schließzeit dieser Prüfung steht am richtigen Tag — sofern er in diesem Monat liegt',
  !tageDesBlatts.includes(W5) || b.tage.find(t => t.tag === W5).ohneBetrieb === 'Schließzeit: Teamtag')
const falsch = []
for (const k of EINS) {
  const zeileK = b.kinder.find(x => x.id === k)
  for (const t of tageDesBlatts) {
    const soll = erwartet(k, t)
    const ist = zeileK?.zellen[t]
    if (soll !== ist) falsch.push(`${NAMEN[k]} ${t}: ${ist} statt ${soll}`)
  }
}
check(`JEDE Zelle des Blatts ist, was die eigene Rechnung der Prüfung ergibt (${EINS.length} Kinder × ${tageDesBlatts.length} Tage)`,
  falsch.length === 0, falsch.slice(0, 5).join(' · '))
const imMonat = k => tageDesBlatts.map(t => erwartet(k, t)).filter(Boolean)
check('Im Blatt stehen genau die Kinder, die im Monat an einem Tag im Buch der Gruppe standen — nach dem Vornamen',
  b.kinder.map(x => x.id).join() === EINS.filter(k => imMonat(k).length > 0).join(), b.kinder.map(x => x.vorname).join())
check('Je Kind stimmen die Summen: Tage anwesend, abgemeldet, nicht da',
  b.kinder.every(x => x.anwesend === imMonat(x.id).filter(s => ANWESEND.includes(s)).length
    && x.abgemeldet === imMonat(x.id).filter(s => s === 'abgemeldet').length
    && x.fehlt === imMonat(x.id).filter(s => s === 'fehlt').length),
  b.kinder.map(x => `${x.vorname} ${x.anwesend}/${x.abgemeldet}/${x.fehlt}`).join(' '))
check('Je Tag stimmt die Zahl der Anwesenden',
  b.tage.every(t => t.anwesend === zahlenAus(t.tag).anwesend), b.tage.filter(t => t.anwesend > 0).map(t => `${t.tag.slice(8)}:${t.anwesend}`).join(' '))
check('Am W2 waren laut Blatt drei da (Anton, Berta, Emil — und nicht Cem, der nur gemeldet war)',
  b.tage.find(t => t.tag === W2).anwesend === 3 && b.kinder.find(x => x.id === cem).zellen[W2] === 'gemeldet')
// Die Gegenprobe über den Weg: Die Zelle ist der Stand, den der Tag zeigt.
const abweichend = []
for (const t of [W1, W2, W3, W4, W5, SA, heute].filter(t => tageDesBlatts.includes(t))) {
  const tagesansicht = staende((await buch(leitung, G1, t)).body)
  for (const k of EINS) if (tagesansicht[k] !== b.kinder.find(x => x.id === k)?.zellen[t]) abweichend.push(`${NAMEN[k]} ${t}`)
}
check('GEGENPROBE: Für die Prüftage des Monats zeigt die Tagesansicht denselben Stand wie die Zelle', abweichend.length === 0, abweichend.join(' · '))
// Ohne den Zeitpunkt der Erstellung: In ihm kann zufällig „08:15" stehen.
const blattRoh = JSON.stringify({ ...b, erstelltAm: null })
check('Im Blatt steht kein Hinweis, kein Kontakt, kein Grund, keine Uhrzeit eines Aufenthalts und keine Kennung eines Kontos',
  ![HINWEIS, MUTTER, '5550177', GRUND, '08:15', '14:45', uF1.id, uLeitung.id].some(x => blattRoh.includes(x)))
const notizenImMonat = await prisma.kitaGruppenbuchnotiz.findMany({ where: { unitId: G1, datum: { gte: tageDesBlatts[0], lte: ende } } })
check('Die Notizen des Monats stehen dabei — die zurückgezogenen nicht',
  b.notizen.length === notizenImMonat.filter(x => x.zurueckgezogenAm === null).length
    && b.notizen.every(x => typeof x.text === 'string' && x.text.length >= 3 && typeof x.verfasser === 'string')
    && !b.notizen.some(x => notizenImMonat.some(z => z.id === x.id && z.zurueckgezogenAm !== null)),
  `${b.notizen.length} von ${notizenImMonat.length}`)
check('GEGENPROBE: Es GIBT in diesem Monat zurückgezogene Notizen — sonst wäre das eben nichts wert',
  !tageDesBlatts.includes(heute) || notizenImMonat.some(x => x.zurueckgezogenAm !== null))
r = await blatt(leitung, G2, W2.slice(0, 7))
check('Das Blatt der Nachbargruppe: Gustav steht nur an dem einen Tag darin, an dem er dort gebucht war',
  kanon(r.body.kinder.find(x => x.id === gustav)?.zellen ?? {}) === kanon({ [W2]: 'anwesend' }) && r.body.kinder.find(x => x.id === gustav).anwesend === 1)
check('Ein Monat, der noch nicht begonnen hat, ein Monat, den es nicht gibt: 400 — ohne Gruppe: 400',
  (await blatt(leitung, G1, tagPlus(monatsende(MONAT), 1).slice(0, 7))).status === 400 && (await blatt(leitung, G1, `${JAHR}-13`)).status === 400
    && (await blatt(leitung, G1, 'Dezember')).status === 400 && (await blatt(leitung, null, MONAT)).status === 400)
check('GEGENPROBE: Ohne Angabe ist es der laufende Monat', (await blatt(leitung, G1, null)).body.monat === MONAT)

// ══ 9. Wie weit zurück ═════════════════════════════════════════════════════
console.log('\n=== 9. Wie weit zurück: bis zum Stichtag des Löschkonzepts ===')
r = await buch(leitung, G3, FRUEHESTENS)
check(`Der früheste Tag (${FRUEHESTENS}) lässt sich aufschlagen — und das Buch nennt ihn als Grenze`,
  r.status === 200 && r.body.fruehestens === FRUEHESTENS, `HTTP ${r.status} ${r.body.fruehestens}`)
r = await buch(leitung, G3, STICHTAG)
check(`Der Tag davor (${STICHTAG}) nicht mehr: 409 (nur_zahlen) — mit dem Grund und der Grenze`,
  r.status === 409 && r.body.grund === 'nur_zahlen' && r.body.fruehestens === FRUEHESTENS && r.body.error.includes('Aufbewahrungsfrist'),
  `HTTP ${r.status} ${JSON.stringify(r.body)}`)
check('Dasselbe für das Monatsblatt: Januar ja, der Dezember davor nicht',
  (r = await blatt(leitung, G3, `${JAHR - 5}-01`)).status === 200 && r.body.von === FRUEHESTENS && r.body.kinder.some(x => x.id === alma)
    && (r = await blatt(leitung, G3, `${JAHR - 6}-12`)).status === 409 && r.body.grund === 'nur_zahlen')
check('… und für das Nachtragen: am Stichtag 409 (nur_zahlen), zwei Tage nach der Grenze 201',
  (r = await trage(leitung, { kindId: alma, tag: STICHTAG, kommen: '08:00', gehen: '12:00', grund: 'Jenseits der Frist' })).status === 409 && r.body.grund === 'nur_zahlen'
    && await prisma.kindAufenthalt.count({ where: { kindId: alma, datum: STICHTAG } }) === 0
    && (await trage(leitung, { kindId: alma, tag: ALT2, kommen: '08:00', gehen: '12:00', grund: 'Fünf Jahre später nachgetragen' })).status === 201)
await prisma.orgSettings.updateMany({ where: { customerId: A }, data: { kitaAufbewahrungJahre: 7 } })
r = await buch(leitung, G3, STICHTAG)
check('GEGENPROBE: Bewahrt der Träger sieben Jahre auf, reicht das Buch zwei Jahre weiter zurück',
  r.status === 200 && r.body.fruehestens === `${JAHR - 7}-01-01` && (await buch(leitung, G3, `${JAHR - 8}-12-31`)).status === 409,
  `HTTP ${r.status} ${r.body.fruehestens}`)
await prisma.orgSettings.updateMany({ where: { customerId: A }, data: { kitaAufbewahrungJahre: 5 } })

// Der tägliche Lauf: Die Notizen jenseits der Frist gehen — und nur die.
const nAlt = (await notiere(traeger, { unitId: G3, text: 'Eine Notiz von vor der Frist.' })).body.id
const nJung = (await notiere(traeger, { unitId: G3, text: 'Eine Notiz vom ersten Tag danach.' })).body.id
await prisma.kitaGruppenbuchnotiz.update({ where: { id: nAlt }, data: { datum: STICHTAG } })
await prisma.kitaGruppenbuchnotiz.update({ where: { id: nJung }, data: { datum: FRUEHESTENS } })
const notizenVorher = await prisma.kitaGruppenbuchnotiz.count({ where: { locationId: { in: HAEUSER } } })
r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
check('Der tägliche Lauf löscht die Notiz jenseits der Aufbewahrungsfrist — und meldet genau eine',
  r.status === 200 && r.body.bericht?.notizenGeloescht === 1
    && await prisma.kitaGruppenbuchnotiz.findUnique({ where: { id: nAlt } }) === null, `HTTP ${r.status} ${JSON.stringify(r.body.bericht ?? {})}`)
check('GEGENPROBE: Die vom ersten Tag danach bleibt — wie jede andere dieser Prüfung',
  await prisma.kitaGruppenbuchnotiz.findUnique({ where: { id: nJung } }) !== null
    && await prisma.kitaGruppenbuchnotiz.count({ where: { locationId: { in: HAEUSER } } }) === notizenVorher - 1)
check('… und die Aufenthalte innerhalb der Frist hat er nicht angerührt',
  await prisma.kindAufenthalt.count({ where: { kindId: alma } }) === 2)

// ══ 10. Wer nicht mehr im Haus ist ═════════════════════════════════════════
console.log('\n=== 10. Ein Konto, das es nicht mehr gibt ===')
await prisma.user.delete({ where: { id: uF2.id } })
r = await buch(leitung, G2, heute)
check('Die Notiz der Kollegin bleibt stehen — statt ihres Namens steht „nicht mehr im Haus"',
  r.body.notizen.find(x => x.id === nKollegin)?.verfasser === 'nicht mehr im Haus'
    && r.body.notizen.find(x => x.id === nKollegin).text === 'Die Heizung im Gruppenraum zwei ist ausgefallen.')

// ══ 11. Edition aus ════════════════════════════════════════════════════════
console.log('\n=== 11. Edition aus ===')
await schalte(A, false)
check('Edition aus: Tag, Monat, Notiz, Rückzug und Nachtrag antworten 403',
  (await buch(traeger, G1, W2)).status === 403 && (await blatt(traeger, G1, BLATTMONAT)).status === 403
    && (await notiere(traeger, { unitId: G1, text: 'Eine Notiz ohne Edition' })).status === 403
    && (await ziehe(traeger, nJung, { grund: 'Ein Rückzug ohne Edition' })).status === 403
    && (await trage(traeger, { kindId: emil, tag: W3, kommen: '08:00', gehen: '12:00', grund: 'Ein Nachtrag ohne Edition' })).status === 403
    && await prisma.kindAufenthalt.count({ where: { kindId: emil, datum: W3 } }) === 0)

// ══ Endzustand ═════════════════════════════════════════════════════════════
console.log('\n=== Endzustand ===')
await endzustand()
check('Endzustand: Edition aus, kein Haus, keine Gruppe, kein Kind, keine Notiz, kein Konto dieser Prüfung',
  (await prisma.customer.findMany({ where: { id: { in: [A, C] } } })).every(k => !k.kitaEdition)
    && await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0
    && await prisma.planningUnit.count({ where: { id: { in: GRUPPEN } } }) === 0
    && await prisma.kind.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kindAufenthalt.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kitaGruppenbuchnotiz.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && await prisma.closurePeriod.count({ where: { locationId: { in: HAEUSER } } }) === 0)
check('Endzustand: Die Aufbewahrungsfrist des Trägers steht wie vorher',
  ((await prisma.orgSettings.findUnique({ where: { customerId: A }, select: { kitaAufbewahrungJahre: true } }))?.kitaAufbewahrungJahre ?? null) === jahreVorher)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
