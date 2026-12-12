/**
 * §315–§317 Nachweis: die Kita-Edition, Stufe 4 — die Nachweise.
 *
 * WAS HIER BEWIESEN WIRD
 * Zwei Zahlen, die ein Träger vorlegen muss (§47 SGB VIII), und dass sie
 * stimmen:
 *
 *   • „belegt" folgt dem Betreuungsvertrag — mit seinem ersten und letzten
 *     Tag, mit dem Gruppenwechsel und mit dem Kind, das noch keine Gruppe hat;
 *   • „anwesend" zählt nur, was die Gruppe bestätigt hat, und jedes Kind je
 *     Tag einmal;
 *   • die Jahresmeldung zählt Verträge am Stichtag, nicht Anwesende — und
 *     was festgehalten ist, bleibt, auch wenn sich die Akten danach ändern;
 *   • niemand sieht die Zahlen eines Hauses, das nicht seines ist.
 *
 * DIE ZAHLEN SIND VORGERECHNET
 * Unten steht bei jedem Aufenthalt, was er zur Rechnung beiträgt. Geprüft
 * wird gegen diese Zahlen, nicht gegen eine zweite Rechnung in dieser Datei —
 * eine Prüfung, die dasselbe noch einmal ausrechnet, findet nur Tippfehler.
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand — und zwar ein EIGENES HAUS mit eigenen Gruppen.
 *    Die Zahlen eines Hauses hängen an jedem Kind darin; was eine andere
 *    Prüfung in der Kita Regenbogen liegen lässt, darf hier nichts ändern.
 *    Der Endzustand ist fest: Edition bei beiden Trägern aus, nichts davon da.
 * 2. Nichts zählen, was gedeckelt sein kann: genaue Zahlen, genaue Zeilen.
 * 3. Jede Fähigkeit hat ihre Gegenprobe.
 *
 * DAS DATUM
 * Gerechnet wird im VERGANGENEN Jahr — ein abgeschlossenes Jahr ändert sich
 * nicht mehr, gleich an welchem Tag die Prüfung läuft. Nur zwei Checks hängen
 * an heute (das laufende Jahr endet heute; ein Stichtag von morgen wird
 * abgewiesen), und die fragen den Tag vom Server.
 *
 * WAS SIE NICHT PRÜFEN KANN
 * Ob die Zahl die ist, die eine Behörde haben will. Welche Stelle was in
 * welcher Form verlangt, ist je Land verschieden; bewiesen wird, dass die
 * Zahl das zählt, was daneben steht.
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, BASIS, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()
const START = new Date()

const A = 'demo-kunde-kita2'       // Kita Regenbogen — der Träger, bei dem gearbeitet wird
const A_ORT = 'demo-standort-kita2'  // das Haus der Standortleitung
const C = 'seed-kunde-kita'        // ein fremder Träger
const C_ORT = 'seed-standort-kita'

const H1 = 'ad-pruef-haus-eins'    // hier wird gerechnet
const H2 = 'ad-pruef-haus-zwei'    // ein zweites Haus desselben Trägers
const G1 = 'ad-pruef-gruppe-baeren'
const G2 = 'ad-pruef-gruppe-igel'
const GX = 'ad-pruef-gruppe-haus-zwei'
const NAME_G1 = 'Prüfgruppe Bären'
// Ein Name, der eine Tabellenkalkulation zum Rechnen brächte und die Zeile
// der Datei zerrisse — er muss als Text ankommen.
const NAME_G2 = '=Igel; die "Kleinen"'
const F1 = 'ad-pruef-fachkraft'
const MAIL = { f1: 'ad-f1@pruefung.test', eltern: 'ad-eltern@pruefung.test' }
const NAME = 'Nachweisprüfkind'
// Vornamen, die sonst nirgends vorkommen: Sie dürfen in KEINER Antwort stehen.
// (Die erste Fassung nahm „Eins" und „Zwei" — und „Zwei" stand zu Recht in
// der Antwort, im Namen des zweiten Hauses.)
const VORNAMEN = ['Kasimir', 'Leopoldine', 'Thaddäus', 'Wilhelmine', 'Ottokar', 'Sieglinde', 'Balduin']

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({ where: { nachname: NAME }, select: { id: true } })).map(k => k.id)
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe',
    'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  // Auch über Haus und Gruppe, nicht nur über das Kind: Ein Aufenthalt, dessen Kind es nicht mehr gibt,
  // bliebe sonst für immer liegen und zählte in jedem späteren Lauf mit (siehe `tageslaufAbwarten`).
  await prisma.kindAufenthalt.deleteMany({ where: { OR: [{ locationId: { in: [H1, H2] } }, { unitId: { in: [G1, G2, GX] } }] } })
  await prisma.kitaJahresmeldung.deleteMany({ where: { locationId: { in: [H1, H2, A_ORT, C_ORT] } } })
  await prisma.kitaTagesbelegung.deleteMany({ where: { locationId: { in: [H1, H2] } } })
  await prisma.kitaStandort.deleteMany({ where: { locationId: { in: [H1, H2] } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: [G1, G2, GX] } } })
  await prisma.location.deleteMany({ where: { id: { in: [H1, H2] } } })
  await prisma.user.deleteMany({ where: { email: { in: Object.values(MAIL) } } })
  await prisma.employee.deleteMany({ where: { id: F1 } })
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
for (const [id, name] of [[H1, 'Prüfhaus Nachweise'], [H2, 'Prüfhaus Zwei']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 4', city: 'Berlin', state: 'BE', adminId: 'ad-pruefung' },
  })
}
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: NAME_G1, type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: G2, locationId: H1, name: NAME_G2, type: 'gruppe', sortOrder: 2 } })
await prisma.planningUnit.create({ data: { id: GX, locationId: H2, name: 'Prüfgruppe Haus Zwei', type: 'gruppe' } })
await prisma.employee.create({
  data: {
    id: F1, name: 'Prüf Fachkraft Nachweise', email: MAIL.f1, role: 'Erzieherin', position: 'Erzieherin',
    weeklyHours: 39, joinedAt: '2024-01-01', locationId: A_ORT, customerId: A,
  },
})
await prisma.user.create({
  data: { email: MAIL.f1, name: 'Prüf Fachkraft Nachweise', role: 'employee', passwordHash: hash, employeeId: F1, locationId: A_ORT, customerId: A },
})
await prisma.user.create({
  data: { email: MAIL.eltern, name: 'Prüf Eltern Nachweise', role: 'sorgeberechtigt', passwordHash: hash, customerId: A },
})

const okun = await login('okun@okun.de')
const leitung = await login('leitung@kita-regenbogen.de')   // Standortleitung von A_ORT
const traeger = await login('gf@kita-regenbogen.de')        // Träger-Ebene von A: alle Häuser
const fremd = await login('leitung@kita-sonnenschein.de')   // Leitung des fremden Trägers C
const f1 = await login(MAIL.f1)
const eltern = await login(MAIL.eltern)
const traegerKonto = await prisma.user.findUnique({ where: { email: 'gf@kita-regenbogen.de' } })
const schalte = (customerId, aktiv) => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId, aktiv })
for (const kunde of [A, C]) await schalte(kunde, true)
let r

const heute = (await hole(leitung, '/api/kita/uebersicht')).body.tag
check('Ausgangslage: Die Edition ist an, der Server nennt den Tag des Betriebs',
  /^\d{4}-\d{2}-\d{2}$/.test(heute ?? ''), heute)
check('Ausgangslage: Der tägliche Lauf ist für heute durch — er kommt nicht mitten in die Einrichtung dieser Prüfung',
  await tageslaufAbwarten(prisma, A, heute))
const JETZT = Number(heute.slice(0, 4))
const J = JETZT - 1                       // das abgeschlossene Jahr, in dem gerechnet wird
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const tageVonBis = (von, bis) => Math.round((Date.parse(`${bis}T00:00:00Z`) - Date.parse(`${von}T00:00:00Z`)) / 86400000) + 1
const de = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`

// ── Die Kinder des Prüfhauses ──────────────────────────────────────────────
//
//      Vertrag                  geboren        am 01.03.J    Gruppe
// K1   01.01.J – offen          10.06.(J−3)    2 Jahre       Bären
// K2   01.01.J – 15.03.J        15.01.(J−5)    5 Jahre       Bären
// K3   10.03.J – offen          —              (ohne)        Igel, ab 10.03.
// K4   01.01.J – offen          01.02.(J−7)    7 Jahre       Bären bis 31.03., Igel ab 01.04.
// K5   01.03.J – offen          01.03.(J−3)    wird HEUTE 3  noch keine Gruppe
const kind = (vorname, locationId, von, bis = null, geb = null) => prisma.kind.create({
  data: { customerId: A, locationId, vorname, nachname: NAME, betreuungVon: von, betreuungBis: bis, geburtsdatum: geb },
})
const inGruppe = (k, unitId, von, bis = null) => prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von, bis } })
const k1 = await kind('Kasimir', H1, `${J}-01-01`, null, `${J - 3}-06-10`)
const k2 = await kind('Leopoldine', H1, `${J}-01-01`, `${J}-03-15`, `${J - 5}-01-15`)
const k3 = await kind('Thaddäus', H1, `${J}-03-10`)
const k4 = await kind('Wilhelmine', H1, `${J}-01-01`, null, `${J - 7}-02-01`)
const k5 = await kind('Ottokar', H1, `${J}-03-01`, null, `${J - 3}-03-01`)
const k6 = await kind('Sieglinde', H2, `${J}-01-01`)                       // das andere Haus
await inGruppe(k1, G1, `${J}-01-01`)
await inGruppe(k2, G1, `${J}-01-01`)
await inGruppe(k3, G2, `${J}-03-10`)
await inGruppe(k4, G1, `${J}-01-01`, `${J}-03-31`)
await inGruppe(k4, G2, `${J}-04-01`)
await inGruppe(k6, GX, `${J}-01-01`)

// ── Die Aufenthalte ────────────────────────────────────────────────────────
//
// 02.03.  Bären: K1 08:00–15:00 (420) · K2 08:30–12:30 (240) · K4 09:00–16:00 (420)
//         → belegt 3, anwesend 3, 1080 Minuten.   Haus: belegt 3 + K5 ohne Gruppe = 4
// 03.03.  Bären: K1 08:00–11:00 und 13:00–15:00 (180 + 120, EIN Kind) · K4 08:00–12:00 (240)
//         → belegt 3, anwesend 2, 540 Minuten.    Haus: belegt 4
// 12.03.  Bären: K1 08:00 ohne Gehzeit (0) · K2 nur von den Eltern GEMELDET (zählt nicht)
//         → belegt 3, anwesend 1, 0 Minuten.
//         Igel:  K3 08:00–14:00 (360) → belegt 1, anwesend 1.   Haus: belegt 3 + 1 + 1 = 5, anwesend 2
// 07.04.  Bären: K1 08:00–15:00 (420) → belegt 1 (K2 beendet, K4 gewechselt), anwesend 1
//         Igel:  K4 08:00–15:00 (420) → belegt 2 (K3, K4), anwesend 1.   Haus: belegt 4, anwesend 2
const da = (k, unitId, datum, kommen, gehen, bestaetigt = true, locationId = H1) => prisma.kindAufenthalt.create({
  data: {
    kindId: k.id, customerId: A, locationId, unitId, datum, kommen, gehen,
    kommenQuelle: bestaetigt ? 'fachkraft' : 'eltern', kommenVon: 'ad-pruefung',
    bestaetigtVon: bestaetigt ? 'ad-pruefung' : null, bestaetigtAm: bestaetigt ? new Date() : null,
  },
})
const D1 = `${J}-03-02`, D2 = `${J}-03-03`, D3 = `${J}-03-12`, D4 = `${J}-04-07`
await da(k1, G1, D1, '08:00', '15:00'); await da(k2, G1, D1, '08:30', '12:30'); await da(k4, G1, D1, '09:00', '16:00')
await da(k1, G1, D2, '08:00', '11:00'); await da(k1, G1, D2, '13:00', '15:00'); await da(k4, G1, D2, '08:00', '12:00')
await da(k1, G1, D3, '08:00', null)
const nurGemeldet = await da(k2, G1, D3, '08:00', '12:00', false)
await da(k3, G2, D3, '08:00', '14:00')
await da(k1, G1, D4, '08:00', '15:00'); await da(k4, G2, D4, '08:00', '15:00')
await da(k6, GX, D1, '08:00', '15:00', true, H2)
// Ein Tag hinter der Aufbewahrungsfrist: Von ihm ist nur noch die Zahl da.
const ALT = J - 6
await prisma.kitaTagesbelegung.create({
  data: { customerId: A, locationId: H1, unitId: G1, datum: `${ALT}-03-02`, kinder: 14, minuten: 5600 },
})
console.log(`Ausgangszustand: ein eigenes Haus mit zwei Gruppen und fünf Kindern, gerechnet wird im Jahr ${J}\n`)

const auswertung = (cookie, haus, jahr) =>
  hole(cookie, `/api/kita/auswertung?locationId=${haus}${jahr === undefined ? '' : `&jahr=${jahr}`}`)
const meldung = (cookie, haus, stichtag) =>
  hole(cookie, `/api/kita/jahresmeldung?locationId=${haus}${stichtag === undefined ? '' : `&stichtag=${stichtag}`}`)
const festhalten = (cookie, daten) => sende(cookie, '/api/kita/jahresmeldung', 'POST', daten)
/*
 * Die Datei wird als BYTES gelesen. Als Text gelesen, entfernt das Werkzeug
 * die Kennung am Anfang (BOM) stillschweigend — die Prüfung „beginnt mit der
 * Kennung" wäre dann immer falsch, gleich was der Server schickt.
 */
const datei = async (cookie, haus, jahr) => {
  const a = await fetch(`${BASIS}/api/kita/auswertung?locationId=${haus}&jahr=${jahr}&format=csv`, { headers: { cookie } })
  const bytes = Buffer.from(await a.arrayBuffer())
  return {
    status: a.status, art: a.headers.get('content-type') ?? '', ablage: a.headers.get('content-disposition') ?? '',
    kennung: bytes.subarray(0, 3).toString('hex'), text: bytes.toString('utf8'),
  }
}
/** Zahlen nach Gruppe als Paare — die Datenbank gibt die Felder gespeicherter Angaben in eigener Reihenfolge zurück. */
const paare = liste => JSON.stringify((liste ?? []).map(g => [g.gruppe, g.belegt]))
const monat = (antwort, m) => antwort.body.monate?.find(x => x.monat === `${antwort.body.jahr}-${m}`)
const gruppe = (eintrag, unitId) => eintrag?.gruppen?.find(g => g.unitId === unitId)
const gleich = (zeile, soll) => !!zeile && Object.entries(soll).every(([feld, wert]) => zeile[feld] === wert)
const zeigt = zeile => JSON.stringify(zeile && {
  tage: zeile.oeffnungstage, belegt: zeile.belegtMittel, anwesend: zeile.anwesendMittel, quote: zeile.quote, stunden: zeile.stunden,
})

// ══ 1. Wer die Nachweise sieht ═════════════════════════════════════════════
console.log('=== 1. Wer die Nachweise eines Hauses sieht ===')
const ohneAnmeldung = async pfad => (await fetch(`${BASIS}${pfad}`)).status
check('Ohne Anmeldung: 401 — an allen drei Adressen',
  await ohneAnmeldung(`/api/kita/auswertung?locationId=${H1}`) === 401
    && await ohneAnmeldung(`/api/kita/jahresmeldung?locationId=${H1}`) === 401
    && (await sende(null, '/api/kita/jahresmeldung', 'POST', { locationId: H1, stichtag: `${J}-03-01` })).status === 401)
for (const [wer, cookie] of [['Eine Fachkraft', f1], ['Eltern', eltern], ['OKUN', okun]]) {
  check(`${wer}: 403 — Auswertung, Datei, Vorschau und Festhalten`,
    (await auswertung(cookie, H1, J)).status === 403 && (await datei(cookie, H1, J)).status === 403
      && (await meldung(cookie, H1, `${J}-03-01`)).status === 403
      && (await festhalten(cookie, { locationId: H1, stichtag: `${J}-03-01` })).status === 403)
}
check('Die Leitung des fremden Trägers: Für sie gibt es dieses Haus nicht (404)',
  (await auswertung(fremd, H1, J)).status === 404 && (await datei(fremd, H1, J)).status === 404
    && (await meldung(fremd, H1, `${J}-03-01`)).status === 404
    && (await festhalten(fremd, { locationId: H1, stichtag: `${J}-03-01` })).status === 404)
check('Die Standortleitung eines ANDEREN Hauses desselben Trägers: ebenfalls 404',
  (await auswertung(leitung, H1, J)).status === 404 && (await datei(leitung, H1, J)).status === 404
    && (await meldung(leitung, H1, `${J}-03-01`)).status === 404
    && (await festhalten(leitung, { locationId: H1, stichtag: `${J}-03-01` })).status === 404)
check('… und bis hierher ist nichts festgehalten',
  await prisma.kitaJahresmeldung.count({ where: { locationId: H1 } }) === 0)
r = await auswertung(leitung, A_ORT, J)
check('GEGENPROBE: Ihr EIGENES Haus sieht die Standortleitung',
  r.status === 200 && r.body.locationId === A_ORT && r.body.standorte?.length === 1)
r = await auswertung(traeger, H1, J)
check('GEGENPROBE: Die Träger-Ebene sieht das Prüfhaus — und alle Häuser stehen zur Auswahl',
  r.status === 200 && r.body.locationId === H1 && [H1, H2, A_ORT].every(id => r.body.standorte?.some(o => o.id === id)))
check('Die Antwort nennt KEIN Kind: keinen Namen, keine Kennung',
  ![NAME, ...VORNAMEN, k1.id, k2.id, k3.id, k4.id, k5.id].some(w => JSON.stringify(r.body).includes(w)))

// ══ 2. Die Belegung des Jahres ═════════════════════════════════════════════
console.log(`\n=== 2. Die Belegung ${J}: belegt folgt dem Vertrag, anwesend der Bestätigung ===`)
check('Ein abgeschlossenes Jahr hat zwölf Monate und endet am 31.12.',
  r.body.monate?.length === 12 && r.body.bis === `${J}-12-31` && r.body.jahr === J)
check('Die Gruppen des Hauses stehen in ihrer Reihenfolge da — mit „ohne Gruppe" am Ende',
  JSON.stringify(r.body.gruppen) === JSON.stringify([
    { id: G1, name: NAME_G1 }, { id: G2, name: NAME_G2 }, { id: '', name: 'ohne Gruppe' },
  ]), JSON.stringify(r.body.gruppen?.map(g => g.name)))

const maerz = monat(r, '03')
check('März, Bären: 3 Öffnungstage, im Schnitt 3 belegt und 2 anwesend, Quote 66,7 %, 27 Stunden',
  gleich(gruppe(maerz, G1), { oeffnungstage: 3, belegtMittel: 3, anwesendMittel: 2, quote: 0.667, stunden: 27 }),
  zeigt(gruppe(maerz, G1)))
check('… das Kind, das mittags weg war und wiederkam, ist EINMAL gezählt (sonst wären es am 03.03. drei)',
  gruppe(maerz, G1)?.anwesendMittel === 2)
check('… die Meldung der Eltern ohne Bestätigung zählt NICHT (sonst wären es am 12.03. zwei, im Schnitt 2,3)',
  gruppe(maerz, G1)?.anwesendMittel === 2 && gruppe(maerz, G1).minuten === 1620)
check('… der Aufenthalt ohne Gehzeit ist als anwesend gezählt, ohne Stunden — und ausgewiesen',
  gruppe(maerz, G1)?.ohneGehzeit === 1)
check('März, Igel: 1 Öffnungstag, 1 belegt (K3 ab dem 10.), 1 anwesend, 6 Stunden',
  gleich(gruppe(maerz, G2), { oeffnungstage: 1, belegtMittel: 1, anwesendMittel: 1, quote: 1, stunden: 6 }),
  zeigt(gruppe(maerz, G2)))
check('März, ohne Gruppe: niemand war da — also keine Mittel, nicht 0',
  gleich(gruppe(maerz, ''), { oeffnungstage: 0, belegtMittel: null, anwesendMittel: null, quote: null, stunden: 0 }),
  zeigt(gruppe(maerz, '')))
check('März, das ganze Haus: 3 Öffnungstage, 4,3 belegt (4, 4, 5), 2,3 anwesend, Quote 53,8 %, 33 Stunden',
  gleich(maerz?.haus, { oeffnungstage: 3, belegtMittel: 4.3, anwesendMittel: 2.3, quote: 0.538, stunden: 33 }),
  zeigt(maerz?.haus))
check('… im Haus zählt das Kind OHNE Gruppe als belegter Platz mit (sonst wären es 3,3)',
  maerz?.haus?.belegtMittel === 4.3)

const april = monat(r, '04')
check('April, nach dem Gruppenwechsel: Bären 1 belegt (K2 beendet, K4 gewechselt), Igel 2 belegt',
  gleich(gruppe(april, G1), { oeffnungstage: 1, belegtMittel: 1, anwesendMittel: 1, stunden: 7 })
    && gleich(gruppe(april, G2), { oeffnungstage: 1, belegtMittel: 2, anwesendMittel: 1, quote: 0.5, stunden: 7 }),
  `${zeigt(gruppe(april, G1))} · ${zeigt(gruppe(april, G2))}`)
check('April, das Haus: 4 belegt, 2 anwesend, Quote 50 %, 14 Stunden',
  gleich(april?.haus, { oeffnungstage: 1, belegtMittel: 4, anwesendMittel: 2, quote: 0.5, stunden: 14 }), zeigt(april?.haus))
check('Die übrigen zehn Monate: kein Öffnungstag, keine Mittel',
  r.body.monate.filter(m => !['03', '04'].includes(m.monat.slice(5)))
    .every(m => m.haus.oeffnungstage === 0 && m.haus.anwesendMittel === null && m.haus.stunden === 0))
check(`${J} gesamt, das Haus: 4 Öffnungstage, 4,3 belegt, 2,3 anwesend, Quote 52,9 %, 47 Stunden`,
  gleich(r.body.gesamt?.haus, { oeffnungstage: 4, belegtMittel: 4.3, anwesendMittel: 2.3, quote: 0.529, stunden: 47 }),
  zeigt(r.body.gesamt?.haus))

console.log('\n=== 2b. Gegenproben an den Daten ===')
await prisma.kindAufenthalt.update({ where: { id: nurGemeldet.id }, data: { bestaetigtVon: 'ad-pruefung', bestaetigtAm: new Date() } })
r = await auswertung(traeger, H1, J)
check('GEGENPROBE: Wird die Meldung der Eltern bestätigt, zählt sie — März, Bären: 2,3 anwesend, 31 Stunden',
  gleich(gruppe(monat(r, '03'), G1), { anwesendMittel: 2.3, stunden: 31 }), zeigt(gruppe(monat(r, '03'), G1)))
await prisma.kindAufenthalt.update({ where: { id: nurGemeldet.id }, data: { bestaetigtVon: null, bestaetigtAm: null } })
r = await auswertung(traeger, H2, J)
check('Das ZWEITE Haus hat seine eigenen Zahlen: ein Kind, ein Tag — nichts vom ersten',
  r.status === 200 && gleich(r.body.gesamt?.haus, { oeffnungstage: 1, belegtMittel: 1, anwesendMittel: 1, stunden: 7 })
    && r.body.gruppen?.length === 1 && r.body.gruppen[0].id === GX, zeigt(r.body.gesamt?.haus))

console.log('\n=== 2c. Hinter der Aufbewahrungsfrist: nur noch die Zahl ===')
r = await auswertung(traeger, H1, ALT)
check(`${ALT}: 14 Kinder waren da — „belegt" ist nicht mehr zu ermitteln (leer, nicht 0), also auch keine Quote`,
  gleich(r.body.gesamt?.haus, { oeffnungstage: 1, belegtMittel: null, anwesendMittel: 14, quote: null, stunden: 93.3, tageOhneBelegung: 1 }),
  zeigt(r.body.gesamt?.haus))
/*
 * Gefragt wird nach den Jahren in der Antwort für J, NICHT in der für ALT.
 *
 * Zuerst stand hier die Antwort von eben (die für ALT). Seit das gezeigte
 * Jahr immer zur Auswahl gehört (§318), reicht deren Liste so oder so bis
 * ALT — der Check wäre grün geblieben, auch wenn die Zahl hinter der
 * Aufbewahrungsfrist gar nicht mehr zählte. Aufgefallen ist es der
 * Gegenprobe: Der eingebaute Fehler dazu wurde nicht mehr gefunden.
 */
const jahreEins = (await auswertung(traeger, H1, J)).body.jahre
check(`Zur Auswahl stehen die Jahre von heute zurück bis ${ALT} — dem ersten, aus dem es eine Zahl gibt (gefragt in ${J}, nicht in ${ALT})`,
  JSON.stringify(jahreEins) === JSON.stringify(Array.from({ length: JETZT - ALT + 1 }, (_, i) => JETZT - i)),
  `${jahreEins?.[0]} … ${jahreEins?.[jahreEins.length - 1]}`)
// Das zweite Haus gibt es erst seit J. Wer vom ersten Haus kommt und dort ALT
// ansah, bekommt ALT auch hier gezeigt — dann muss es auch im Auswahlfeld stehen.
const jahreZwei = (await auswertung(traeger, H2, J)).body.jahre
r = await auswertung(traeger, H2, ALT)
check(`Die Auswahl gehört zum HAUS: Das zweite gibt es erst seit ${J}, seine Jahre enden dort — nicht bei ${ALT} wie die des ersten`,
  JSON.stringify(jahreZwei) === JSON.stringify([JETZT, J]), JSON.stringify(jahreZwei))
check(`Wird dort trotzdem ${ALT} GEZEIGT (lauter leere Monate), steht ${ALT} auch zur Auswahl — das Feld zeigt nie ein anderes Jahr als die Tabelle`,
  r.status === 200 && r.body.jahr === ALT && r.body.gesamt?.haus?.oeffnungstage === 0
    && JSON.stringify(r.body.jahre) === JSON.stringify(Array.from({ length: JETZT - ALT + 1 }, (_, i) => JETZT - i)),
  `gezeigt ${r.body.jahr}, zur Auswahl ${r.body.jahre?.[0]} … ${r.body.jahre?.[r.body.jahre.length - 1]}`)
r = await auswertung(traeger, H1, JETZT)
check('Das LAUFENDE Jahr endet heute — und hat nur die Monate bis zu diesem',
  r.status === 200 && r.body.bis === heute && r.body.monate?.length === Number(heute.slice(5, 7)), `bis ${r.body.bis}, ${r.body.monate?.length} Monate`)
r = await auswertung(traeger, H1)
check('Ohne Angabe: das laufende Jahr', r.status === 200 && r.body.jahr === JETZT)
const falscheJahre = []
for (const jahr of [JETZT + 1, 1999, 'abc', '20x6', '', '2026.5']) falscheJahre.push((await auswertung(traeger, H1, jahr)).status)
check('Ein künftiges Jahr, eines vor 2000 und Unsinn: 400', falscheJahre.every(s => s === 400), falscheJahre.join(', '))

// ══ 3. Die Datei ═══════════════════════════════════════════════════════════
console.log('\n=== 3. Die Datei: dieselben Zahlen, tageweise ===')
r = await datei(traeger, H1, J)
const zeilen = r.text.replace('\uFEFF', '').split('\r\n')
check('Die Datei kommt als Anhang, als CSV in UTF-8, mit Kennung am Anfang',
  r.status === 200 && r.art.startsWith('text/csv') && /charset=utf-8/i.test(r.art)
    && r.ablage.startsWith('attachment') && r.ablage.includes(`Belegung-${J}.csv`) && r.kennung === 'efbbbf',
  `${r.art} · ${r.ablage.slice(0, 60)}`)
check('Die Kopfzeile nennt, was in den Spalten steht',
  zeilen[0] === 'Datum;Gruppe;Belegte Plätze;Anwesende Kinder;Betreuungsstunden', zeilen[0])
check('02.03., Bären: 3 belegt, 3 anwesend, 18 Stunden',
  zeilen.includes(`${de(D1)};${NAME_G1};3;3;18`), zeilen.find(z => z.startsWith(`${de(D1)};${NAME_G1}`)))
check('03.03., Bären: 3 belegt, 2 anwesend, 9 Stunden',
  zeilen.includes(`${de(D2)};${NAME_G1};3;2;9`), zeilen.find(z => z.startsWith(`${de(D2)};${NAME_G1}`)))
check('12.03., Bären: 3 belegt, 1 anwesend, 0 Stunden (ohne Gehzeit)',
  zeilen.includes(`${de(D3)};${NAME_G1};3;1;0`), zeilen.find(z => z.startsWith(`${de(D3)};${NAME_G1}`)))
const IGEL_FELD = `"'=Igel; die ""Kleinen"""`
check('Der Gruppenname, der wie eine Formel beginnt und ein Semikolon enthält, steht als TEXT in EINEM Feld',
  zeilen.includes(`${de(D3)};${IGEL_FELD};1;1;6`), zeilen.find(z => z.startsWith(de(D3)) && z.includes('Igel')))
check('Das Kind ohne Gruppe steht ab dem ersten Tag seines Vertrags als belegter Platz da — und am Tag davor nicht',
  zeilen.includes(`${de(`${J}-03-01`)};ohne Gruppe;1;0;0`) && !zeilen.some(z => z.startsWith(`${de(`${J}-02-28`)};ohne Gruppe`)))
check('Der letzte Tag eines Vertrags zählt mit, der Tag danach nicht: 15.03. Bären 3, 16.03. Bären 2',
  zeilen.includes(`${de(`${J}-03-15`)};${NAME_G1};3;0;0`) && zeilen.includes(`${de(`${J}-03-16`)};${NAME_G1};2;0;0`))
check('Der Gruppenwechsel: 31.03. Bären 2 und Igel 1, am 01.04. Bären 1 und Igel 2',
  zeilen.includes(`${de(`${J}-03-31`)};${NAME_G1};2;0;0`) && zeilen.includes(`${de(`${J}-03-31`)};${IGEL_FELD};1;0;0`)
    && zeilen.includes(`${de(`${J}-04-01`)};${NAME_G1};1;0;0`) && zeilen.includes(`${de(`${J}-04-01`)};${IGEL_FELD};2;0;0`))
// Bären: jeden Tag des Jahres (K1). Igel: ab dem 10.03. (K3). Ohne Gruppe: ab dem 01.03. (K5).
const erwarteteZeilen = tageVonBis(`${J}-01-01`, `${J}-12-31`) + tageVonBis(`${J}-03-10`, `${J}-12-31`) + tageVonBis(`${J}-03-01`, `${J}-12-31`)
check(`Genau ${erwarteteZeilen} Zeilen — eine je Gruppe und Tag mit belegtem Platz, keine mehr`,
  zeilen.length === erwarteteZeilen + 2 && zeilen[zeilen.length - 1] === '', `${zeilen.length - 2} Zeilen`)
check('In der Datei steht KEIN Kind: kein Name, keine Kennung, keine Uhrzeit',
  ![NAME, ...VORNAMEN, k1.id, k4.id, '08:00', '15:00'].some(w => r.text.includes(w)))
check('Die Datei des zweiten Hauses enthält nichts vom ersten',
  await (async () => { const d = await datei(traeger, H2, J); return d.status === 200 && !d.text.includes(NAME_G1) && d.text.includes('Prüfgruppe Haus Zwei') })())
r = await datei(traeger, H1, ALT)
check(`Hinter der Aufbewahrungsfrist steht das Feld „belegt" LEER — nicht 0: 02.03.${ALT};…;;14;93,3`,
  r.text.includes(`02.03.${ALT};${NAME_G1};;14;93,3`), r.text.split('\r\n').find(z => z.startsWith(`02.03.${ALT}`)))

// ══ 4. Die Jahresmeldung ═══════════════════════════════════════════════════
console.log('\n=== 4. Die Jahresmeldung: Verträge am Stichtag ===')
const S = `${J}-03-01`
r = await meldung(traeger, H1, S)
check('Am 01.03. laufen vier Verträge: K1, K2, K4 — und K5, der an diesem Tag beginnt. K3 (ab dem 10.) noch nicht',
  r.status === 200 && r.body.vorschau?.belegt === 4 && r.body.vorschau.stichtag === S, `belegt: ${r.body.vorschau?.belegt}`)
check('… nach Gruppe: Bären 3, ohne Gruppe 1 — die Igel haben am Stichtag noch kein Kind und stehen nicht da',
  JSON.stringify(r.body.vorschau?.nachGruppe) === JSON.stringify([{ gruppe: NAME_G1, belegt: 3 }, { gruppe: 'ohne Gruppe', belegt: 1 }]),
  JSON.stringify(r.body.vorschau?.nachGruppe))
check('… nach Alter: 1 unter 3, 2 von 3 bis unter 6 (darunter das Kind, das HEUTE drei wird), 1 ab 6, 0 ohne Geburtsdatum',
  JSON.stringify(r.body.vorschau?.nachAlter.map(a => [a.gruppe, a.belegt]))
    === JSON.stringify([['unter3', 1], ['von3bis6', 2], ['ab6', 1], ['ohne', 0]]),
  JSON.stringify(r.body.vorschau?.nachAlter.map(a => [a.text, a.belegt])))
check('… beide Aufteilungen ergeben zusammen genau die Zahl',
  r.body.vorschau.nachGruppe.reduce((s, g) => s + g.belegt, 0) === 4 && r.body.vorschau.nachAlter.reduce((s, g) => s + g.belegt, 0) === 4)
check('Ob jemand am Stichtag DA war, spielt keine Rolle: Am 01.03. war niemand da, gemeldet werden trotzdem vier',
  await prisma.kindAufenthalt.count({ where: { locationId: H1, datum: S } }) === 0 && r.body.vorschau.belegt === 4)
check('Am Tag davor sind es drei (K5 noch nicht), am 10.03. fünf (K3 dazu), am 16.03. vier (K2 beendet)',
  (await meldung(traeger, H1, tagPlus(S, -1))).body.vorschau?.belegt === 3
    && (await meldung(traeger, H1, `${J}-03-10`)).body.vorschau?.belegt === 5
    && (await meldung(traeger, H1, `${J}-03-16`)).body.vorschau?.belegt === 4)
check('Am 10.03. steht K3 unter „ohne Geburtsdatum" — es wird nicht geschätzt',
  (await meldung(traeger, H1, `${J}-03-10`)).body.vorschau?.nachAlter.find(a => a.gruppe === 'ohne')?.belegt === 1)
check('Die Vorschau hält nichts fest', r.body.schonFestgehalten === null && r.body.festgehalten?.length === 0
  && await prisma.kitaJahresmeldung.count({ where: { locationId: H1 } }) === 0)
r = await meldung(traeger, H1)
check('Ohne Stichtag: keine Vorschau, nur die (leere) Liste', r.status === 200 && r.body.vorschau === null && r.body.festgehalten?.length === 0)
const falscheTage = []
for (const tag of [`${J}-02-31`, `01.03.${J}`, 'gestern', '', tagPlus(heute, 1), '1999-12-31']) {
  falscheTage.push((await meldung(traeger, H1, tag)).status, (await festhalten(traeger, { locationId: H1, stichtag: tag })).status)
}
check('Ein Stichtag, den es nicht gibt, einer von MORGEN und einer vor 2000: 400 — in der Vorschau wie beim Festhalten',
  falscheTage.every(s => s === 400), falscheTage.join(', '))
check('Festhalten ohne Stichtag oder ohne Haus: 400 und 404',
  (await festhalten(traeger, { locationId: H1 })).status === 400 && (await festhalten(traeger, { stichtag: S })).status === 404)
r = await festhalten(traeger, { locationId: H1, stichtag: S, gesehen: 3 })
check('Wer eine ANDERE Zahl vor sich hatte, als der Server zählt (gesehen 3, gezählt 4), hält nichts fest: 409 — mit der neuen Zahl und beiden im Satz',
  r.status === 409 && r.body.grund === 'zahl_geaendert' && r.body.belegt === 4 && /jetzt 4, eben noch 3/.test(r.body.error ?? ''),
  `HTTP ${r.status} ${r.body.grund ?? ''} · ${r.body.error ?? ''}`)
const falschGesehen = []
for (const g of ['vier', '4', 3.5, -1, null, [4]]) falschGesehen.push((await festhalten(traeger, { locationId: H1, stichtag: S, gesehen: g })).status)
check('… und „gesehen" muss eine ganze Zahl sein, kein Text, kein Bruch, nichts Negatives: sonst 400',
  falschGesehen.every(s => s === 400), falschGesehen.join(', '))
check('… und bis hierher ist nichts festgehalten', await prisma.kitaJahresmeldung.count({ where: { locationId: H1 } }) === 0)

console.log('\n=== 4b. Festhalten — und was danach bleibt ===')
r = await festhalten(traeger, { locationId: H1, stichtag: S, belegt: 999, nachGruppe: [{ gruppe: 'erfunden', belegt: 999 }] })
const gespeichert = await prisma.kitaJahresmeldung.findFirst({ where: { locationId: H1, stichtag: S } })
check('Die Träger-Ebene hält die Meldung fest (201)',
  r.status === 201 && r.body.meldung?.id === gespeichert?.id && r.body.meldung.stichtag === S, `HTTP ${r.status}`)
check('Gespeichert ist, was der SERVER gezählt hat — die mitgeschickte Zahl 999 ist nirgends angekommen',
  gespeichert?.belegt === 4 && r.body.meldung.belegt === 4 && !JSON.stringify(gespeichert).includes('999')
    && !JSON.stringify(gespeichert).includes('erfunden'))
check('… mit den Namen der Gruppen und den vier Altersgruppen — nur Zahlen, kein Kind',
  paare(gespeichert?.nachGruppe) === JSON.stringify([[NAME_G1, 3], ['ohne Gruppe', 1]])
    && paare(gespeichert?.nachAlter) === JSON.stringify([['unter3', 1], ['von3bis6', 2], ['ab6', 1], ['ohne', 0]])
    && gespeichert.erstelltVon === traegerKonto.id && gespeichert.customerId === A,
  `${paare(gespeichert?.nachGruppe)} · ${paare(gespeichert?.nachAlter)}`)
r = await festhalten(traeger, { locationId: H1, stichtag: S })
check('Ein zweites Mal für denselben Stichtag: 409 — es bleibt bei der einen',
  r.status === 409 && r.body.grund === 'schon_festgehalten' && r.body.id === gespeichert.id && r.body.belegt === 4
    && await prisma.kitaJahresmeldung.count({ where: { locationId: H1, stichtag: S } }) === 1, `HTTP ${r.status} ${r.body.grund}`)
r = await festhalten(traeger, { locationId: H1, stichtag: S, gesehen: 7 })
check('Steht die Meldung schon, ist DAS die Auskunft — auch für jemanden mit einer abweichenden Zahl: 409 „schon festgehalten", nicht „Zahl geändert"',
  r.status === 409 && r.body.grund === 'schon_festgehalten' && r.body.belegt === 4, `HTTP ${r.status} ${r.body.grund}`)
r = await meldung(traeger, H1, S)
check('Die Vorschau sagt jetzt: Für diesen Stichtag ist eine Meldung festgehalten',
  r.body.schonFestgehalten === gespeichert.id && r.body.festgehalten?.length === 1
    && r.body.festgehalten[0].stichtag === S && r.body.festgehalten[0].belegt === 4)

// Jetzt ändern sich die Akten: ein Kind wird rückwirkend nachgetragen, eine Gruppe umbenannt.
const k8 = await kind('Balduin', H1, `${J}-01-01`)
await inGruppe(k8, G1, `${J}-01-01`)
await prisma.planningUnit.update({ where: { id: G1 }, data: { name: 'Prüfgruppe Bären (neu)' } })
r = await meldung(traeger, H1, S)
check('Ein Kind wird RÜCKWIRKEND nachgetragen: Die Vorschau zählt jetzt fünf — und nennt die Gruppe beim neuen Namen',
  r.body.vorschau?.belegt === 5 && r.body.vorschau.nachGruppe[0].gruppe === 'Prüfgruppe Bären (neu)' && r.body.vorschau.nachGruppe[0].belegt === 4)
const blatt = await hole(traeger, `/api/kita/jahresmeldung/${gespeichert.id}`)
check('Die FESTGEHALTENE Meldung bleibt, wie sie war: vier Plätze, die Gruppe beim Namen von damals',
  blatt.status === 200 && blatt.body.meldung?.belegt === 4 && blatt.body.meldung.stichtag === S
    && paare(blatt.body.meldung.nachGruppe) === JSON.stringify([[NAME_G1, 3], ['ohne Gruppe', 1]])
    && (await prisma.kitaJahresmeldung.findUnique({ where: { id: gespeichert.id } })).belegt === 4,
  `belegt: ${blatt.body.meldung?.belegt} · ${paare(blatt.body.meldung?.nachGruppe)}`)
r = await festhalten(traeger, { locationId: H1, stichtag: S })
check('Auch ein neues „Festhalten" ändert daran nichts: 409 — und gespeichert bleiben vier, nicht die fünf von heute',
  r.status === 409 && r.body.belegt === 4
    && (await prisma.kitaJahresmeldung.findUnique({ where: { id: gespeichert.id } })).belegt === 4
    && await prisma.kitaJahresmeldung.count({ where: { locationId: H1, stichtag: S } }) === 1, `HTTP ${r.status}, belegt ${r.body.belegt}`)
r = await meldung(traeger, H1, S)
check('… die Liste zeigt weiter vier, obwohl heute fünf gezählt würden',
  r.body.festgehalten[0].belegt === 4 && r.body.schonFestgehalten === gespeichert.id)
check('Das Blatt nennt Haus, Träger, Stichtag, die Zahl und die Altersgruppen im Klartext',
  blatt.body.meldung.standort === 'Prüfhaus Nachweise' && typeof blatt.body.meldung.traeger === 'string'
    && blatt.body.meldung.nachAlter?.find(a => a.gruppe === 'von3bis6')?.text === '3 bis unter 6 Jahre'
    && !!blatt.body.meldung.festgehaltenAm)
check('… aber nicht, WER sie festgehalten hat: keine Konto-Kennung, keine Adresse',
  !JSON.stringify(blatt.body).includes(traegerKonto.id) && !JSON.stringify(blatt.body).includes('gf@kita-regenbogen.de')
    && !('erstelltVon' in blatt.body.meldung))
check('Ändern und Löschen gibt es nicht (405) — die Meldung steht danach unverändert',
  (await sende(traeger, `/api/kita/jahresmeldung/${gespeichert.id}`, 'PATCH', { belegt: 5 })).status === 405
    && (await sende(traeger, `/api/kita/jahresmeldung/${gespeichert.id}`, 'DELETE')).status === 405
    && (await sende(traeger, '/api/kita/jahresmeldung', 'DELETE', { id: gespeichert.id })).status === 405
    && (await prisma.kitaJahresmeldung.findUnique({ where: { id: gespeichert.id } })).belegt === 4)
check('Das Blatt eines fremden Hauses gibt es nicht (404) — für die Standortleitung, den fremden Träger und eine erfundene Kennung',
  (await hole(leitung, `/api/kita/jahresmeldung/${gespeichert.id}`)).status === 404
    && (await hole(fremd, `/api/kita/jahresmeldung/${gespeichert.id}`)).status === 404
    && (await hole(traeger, '/api/kita/jahresmeldung/gibt-es-nicht')).status === 404)
check('Fachkraft und Eltern bekommen kein Blatt (403)',
  (await hole(f1, `/api/kita/jahresmeldung/${gespeichert.id}`)).status === 403
    && (await hole(eltern, `/api/kita/jahresmeldung/${gespeichert.id}`)).status === 403)

const S2 = `${J}-09-01`
const beide = await Promise.all([festhalten(traeger, { locationId: H1, stichtag: S2 }), festhalten(traeger, { locationId: H1, stichtag: S2 })])
check('Zweimal im selben Augenblick für einen neuen Stichtag: eine Meldung (201), eine Absage (409) — die Datenbank hält die Eindeutigkeit',
  beide.map(b => b.status).sort().join() === '201,409'
    && await prisma.kitaJahresmeldung.count({ where: { locationId: H1, stichtag: S2 } }) === 1, beide.map(b => b.status).join(', '))
r = await festhalten(traeger, { locationId: H2, stichtag: S })
check('Derselbe Stichtag in einem ANDEREN Haus ist eine eigene Meldung (201) — mit dessen Zahl',
  r.status === 201 && r.body.meldung?.belegt === 1 && await prisma.kitaJahresmeldung.count({ where: { stichtag: S } }) === 2)
r = await meldung(traeger, H1, S)
check('Die Liste des Hauses zeigt seine zwei Meldungen, die jüngste zuerst — nicht die des anderen Hauses',
  r.body.festgehalten?.map(f => f.stichtag).join() === `${S2},${S}`)

const spuren = await prisma.auditLog.findMany({ where: { entityType: 'KitaJahresmeldung', createdAt: { gte: START } } })
check('Jedes Festhalten steht im Protokoll — mit Haus, Stichtag und Zahl, ohne ein Kind',
  spuren.length === 3 && spuren.some(p => p.entityId === gespeichert.id && p.details?.stichtag === S && p.details.belegt === 4 && p.details.locationId === H1)
    && !JSON.stringify(spuren.map(p => p.details)).includes(NAME), `${spuren.length} Einträge`)

console.log('\n=== 4c. Festgehalten wird nur, was die Leitung vor sich hatte ===')
// Am 03.11. laufen fünf Verträge: K1, K3, K4, K5 und das nachgetragene Kind (K2 ist seit dem 15.03. beendet).
const S3 = `${J}-11-03`
r = await festhalten(traeger, { locationId: H1, stichtag: S3, gesehen: 4 })
const nachDerAbsage = await prisma.kitaJahresmeldung.count({ where: { locationId: H1, stichtag: S3 } })
check('Mit der Zahl von VOR dem Nachtrag (4) wird nicht festgehalten: 409, gezählt sind jetzt 5 — und es steht nichts da',
  r.status === 409 && r.body.grund === 'zahl_geaendert' && r.body.belegt === 5 && nachDerAbsage === 0,
  `HTTP ${r.status} ${r.body.grund ?? ''}, gezählt ${r.body.belegt}, gespeichert ${nachDerAbsage}`)
r = await festhalten(traeger, { locationId: H1, stichtag: S3, gesehen: 5 })
const dritte = await prisma.kitaJahresmeldung.findFirst({ where: { locationId: H1, stichtag: S3 } })
check('GEGENPROBE: Mit der Zahl, die der Server auch zählt (5), wird festgehalten (201) — gespeichert ist seine Zählung',
  r.status === 201 && r.body.meldung?.belegt === 5 && dritte?.belegt === 5 && r.body.meldung.id === dritte.id, `HTTP ${r.status}`)
check('Im Protokoll steht das eine Festhalten — die Absage davor hat keine Spur als „festgehalten" hinterlassen',
  await prisma.auditLog.count({ where: { entityType: 'KitaJahresmeldung', createdAt: { gte: START } } }) === 4)

// ══ 5. Der Schalter ════════════════════════════════════════════════════════
console.log('\n=== 5. Ohne Edition sind auch die Nachweise zu ===')
await schalte(A, false)
check('Edition aus: Auswertung, Datei, Vorschau, Festhalten und Blatt antworten mit 403',
  (await auswertung(traeger, H1, J)).status === 403 && (await datei(traeger, H1, J)).status === 403
    && (await meldung(traeger, H1, S)).status === 403 && (await festhalten(traeger, { locationId: H1, stichtag: `${J}-10-01` })).status === 403
    && (await hole(traeger, `/api/kita/jahresmeldung/${gespeichert.id}`)).status === 403)
check('Die festgehaltenen Meldungen liegen unverändert da — abschalten ist nicht entfernen',
  await prisma.kitaJahresmeldung.count({ where: { locationId: { in: [H1, H2] } } }) === 4)
await schalte(A, true)
check('GEGENPROBE: Wieder an, ist alles wieder da',
  (await hole(traeger, `/api/kita/jahresmeldung/${gespeichert.id}`)).body.meldung?.belegt === 4)

// ══ Aufräumen ══════════════════════════════════════════════════════════════
await endzustand()
check('Am Ende ist die Edition bei beiden Kunden aus und nichts von dieser Prüfung mehr da',
  (await prisma.customer.count({ where: { id: { in: [A, C] }, kitaEdition: true } })) === 0
    && await prisma.kind.count({ where: { nachname: NAME } }) === 0
    && await prisma.location.count({ where: { id: { in: [H1, H2] } } }) === 0
    && await prisma.kitaJahresmeldung.count({ where: { locationId: { in: [H1, H2] } } }) === 0
    && await prisma.kitaTagesbelegung.count({ where: { locationId: { in: [H1, H2] } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

await prisma.$disconnect()
process.exit(bilanz() > 0 ? 1 : 0)
