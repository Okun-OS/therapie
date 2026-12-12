/**
 * §351 Nachweis: die Kita-Edition, Stufe 7 (vierter Teil) — der feste Heimweg
 * und die Geburtstage, an den Schnittstellen.
 *
 * WAS HIER BEWIESEN WIRD
 *   • WER DEN HEIMWEG SCHREIBT: die Leitung, für die Kinder ihrer Häuser.
 *     Nicht die Fachkraft, nicht die Eltern, nicht die Leitung des
 *     Nachbarhauses, nicht der fremde Träger — und ein fremdes Kind sieht aus
 *     wie keines.
 *   • WAS GILT: die GANZE Woche auf einmal. Was nicht mitkommt, gilt nicht
 *     mehr; was sich nicht geändert hat, bleibt liegen, mit dem, der es
 *     eingetragen hat. Der Hinweis liegt verschlüsselt.
 *   • ZWEI FENSTER ZUGLEICH ergeben eine der beiden Wochen — keine Mischung
 *     und keinen Fehler.
 *   • DIE TAGESLISTE zeigt den Heimweg von HEUTE, nicht die Woche; vom
 *     Geburtstag nur das Alter, nie das Geburtsdatum.
 *   • DIE LEITUNG SIEHT die Geburtstage ihrer Häuser vierzehn Tage voraus,
 *     die Gruppe ihre eigenen sieben Tage voraus. Verglichen werden MENGEN.
 *   • ELTERN SEHEN die Woche ihres Kindes — und nur ihres.
 *   • DER HEIMWEG IST KEINE SPERRE: Ein Kind ohne Eintrag lässt sich als
 *     „allein gegangen" buchen.
 *   • ER GEHT AUF JEDEM WEG: mit dem Ende der Betreuung, mit dem Kind — und
 *     steht bis dahin in der Auskunft, in Worten.
 *
 * WAS HIER NICHT BEWIESEN WIRD
 *   • Dass eine Fachkraft den Heimweg in IHRER Liste sieht: Die Liste wird
 *     hier über den Weg der Leitung geholt (`?unitId=`). Beide Wege lesen
 *     dieselbe Funktion (`tageslisteLaden`); die Dienstbindung selbst beweist
 *     `af-kita-dienstplan.mjs`.
 *   • Das Entfernen ALLER Daten eines Trägers (`kitaDatenEntfernen`): Es
 *     träfe hier den Demo-Träger. Dass `KindHeimweg` dabei nicht vergessen
 *     wird, hält ein Wächter fest (`kita-loeschkonzept.test.ts`).
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand: zwei eigene Häuser mit eigenen Gruppen, Kindern
 *    und Zugängen. Endzustand: Edition aus, nichts davon da.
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
const H1 = 'am-pruef-haus-eins', H2 = 'am-pruef-haus-zwei'
const HAEUSER = [H1, H2]
const G1 = 'am-pruef-gruppe-eins', G2 = 'am-pruef-gruppe-zwei', GX = 'am-pruef-gruppe-haus-zwei'
const GRUPPEN = [G1, G2, GX]
const F1 = 'am-pruef-kraft-eins'
const MARKE = 'am-pruefung'
const MAIL = {
  leitung: 'am-leitung@pruefung.test', leitung2: 'am-leitung2@pruefung.test', f1: 'am-f1@pruefung.test',
  e1: 'am-eltern1@pruefung.test', e2: 'am-eltern2@pruefung.test',
}

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const gleich = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())
const NAMEN = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({ where: { locationId: { in: HAEUSER } }, select: { id: true } })).map(k => k.id)
  await prisma.kindHeimweg.deleteMany({ where: { OR: [{ kindId: { in: ids } }, { eingetragenVon: MARKE }] } })
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: GRUPPEN } } })
  await prisma.kitaGruppenbestaetigung.deleteMany({ where: { unitId: { in: GRUPPEN } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: GRUPPEN } } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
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
 * Zeilen OHNE Kind — nur beim START weggeräumt.
 *
 * Ein richtiges Programm hinterlässt keine. Eines, das beim restlosen Entfernen eines Kindes den Heimweg vergisst,
 * schon — und der Abschnitt dazu fängt genau das. Nur blieb die Zeile danach liegen: Das eigene Aufräumen sucht
 * nach den Kindern der eigenen Häuser, und dieses Kind gibt es dann nicht mehr. Nach EINEM solchen roten Lauf
 * war jeder weitere rot, und zwar an der Ausgangslage statt an der Stelle, um die es ging. So ist es in der
 * Runde der Gegenproben geschehen (fünfzehn Proben hintereinander sagten deshalb nichts). „Jede Prüfung stellt
 * ihren eigenen Ausgangszustand her" galt hier nicht.
 *
 * NICHT am Ende: Dort soll der Endzustand eine solche Zeile sehen.
 */
async function verwaisteWeg() {
  const da = new Set((await prisma.kind.findMany({ where: { customerId: A }, select: { id: true } })).map(k => k.id))
  const ohneKind = (await prisma.kindHeimweg.findMany({ where: { customerId: A }, select: { id: true, kindId: true } }))
    .filter(z => !da.has(z.kindId)).map(z => z.id)
  if (ohneKind.length === 0) return
  await prisma.kindHeimweg.deleteMany({ where: { id: { in: ohneKind } } })
  console.log(`(Vor dem Start weggeräumt: ${ohneKind.length} Heimweg-Zeile(n) ohne Kind — von einem früheren, roten Lauf.)`)
}
await wegraeumen()
await verwaisteWeg()
await prisma.customer.updateMany({ where: { id: { in: [A, C] } }, data: { kitaEdition: false } })

// ══ Einrichten ═════════════════════════════════════════════════════════════
const hash = await bcrypt.hash('Test1234!', 4)
for (const [id, name] of [[H1, 'Prüfhaus Heimweg'], [H2, 'Prüfhaus Heimweg Zwei']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 13', city: 'Berlin', state: 'BE', adminId: MARKE },
  })
}
const gruppe = (id, locationId, name, sortOrder) => prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder } })
await gruppe(G1, H1, 'Heimweggruppe Bären', 1); await gruppe(G2, H1, 'Heimweggruppe Igel', 2); await gruppe(GX, H2, 'Heimweggruppe Haus Zwei', 1)
await prisma.employee.create({
  data: { id: F1, name: 'Heimweg Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
})
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Heimweg Leitung Haus Eins', 'admin', { locationId: H1 })
await konto(MAIL.leitung2, 'Heimweg Leitung Haus Zwei', 'admin', { locationId: H2 })
await konto(MAIL.f1, 'Heimweg Fachkraft', 'employee', { employeeId: F1, locationId: H1 })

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
/*
 * ERST JETZT die Konten der Eltern. Der tägliche Lauf räumt Eltern-Konten
 * ohne Kind weg (`verwaisteElternkonten`) — und so sieht ein frisch
 * angelegtes Konto aus, bis sein Kontakt daran hängt (README, „Die Lehre aus
 * dem täglichen Lauf").
 */
const uE1 = await konto(MAIL.e1, 'Heimweg Eltern Eins', 'sorgeberechtigt')
const uE2 = await konto(MAIL.e2, 'Heimweg Eltern Zwei', 'sorgeberechtigt')
const T = n => tagPlus(heute, n)
// 1 = Montag … 7 = Sonntag, wie in der Datenbank.
const W = ((new Date(`${heute}T00:00:00Z`).getUTCDay() + 6) % 7) + 1
const W2 = (W % 7) + 1, W3 = (W2 % 7) + 1

/*
 * Wer in `inTagen` Tagen Geburtstag hat und dann `wird` Jahre alt wird. Fällt
 * der Tag auf einen 29. Februar, wird das Kind 4 oder 8: Nur dann gab es den
 * Tag auch im Geburtsjahr.
 */
const geboren = (inTagen, wird) => {
  const ziel = T(inTagen)
  const alter = ziel.endsWith('-02-29') ? (wird > 4 ? 8 : 4) : wird
  return { geburtsdatum: `${Number(ziel.slice(0, 4)) - alter}${ziel.slice(4)}`, wird: alter, tag: ziel, inTagen }
}

// ── Kinder ─────────────────────────────────────────────────────────────────
//
//   Anna    Haus eins, Bären   Heimweg HEUTE allein 00:00 (+ Hinweis), morgen abgeholt 12:30   Eltern eins
//   Bodo    Haus eins, Bären   Heimweg HEUTE abgeholt 23:59                                    Eltern zwei
//   Cleo    Haus eins, Bären   kein Heimweg                              Geburtstag HEUTE
//   Dora    Haus eins, Bären   Heimweg nur MORGEN (heute steht nichts da)
//   Emil    Haus eins, Bären                                             Geburtstag in 3 Tagen
//   Finn    Haus eins, Bären                                             Geburtstag in 8 Tagen  (Leitung ja, Gruppe nein)
//   Gina    Haus eins, Bären                                             Geburtstag in 15 Tagen (niemand)
//   Ida     Haus eins, Igel    Heimweg HEUTE allein 14:00                Geburtstag morgen      (andere Gruppe)
//   Hugo    Haus zwei          Heimweg HEUTE allein 13:00                Geburtstag HEUTE       (anderes Haus)
//   Jana    Haus eins, Bären   Betreuung endete gestern
//   Kurt    Haus eins, Bären   Heimweg, dann endet die Betreuung
//   Otto    Haus eins, OHNE Gruppe                                       mit Geburtsdatum (nicht in den 14 Tagen)
const AB = T(-400)
const kind = async (vorname, locationId, unitId, mehr = {}) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId, vorname, nachname: 'Heimwegkind', betreuungVon: AB, ...mehr } })
  if (unitId) await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
const gCleo = geboren(0, 5), gEmil = geboren(3, 4), gFinn = geboren(8, 6), gGina = geboren(15, 3), gIda = geboren(1, 7), gHugo = geboren(0, 9)
const OTTO_GEBOREN = `${Number(T(100).slice(0, 4)) - 5}${T(100).slice(4).replace('-02-29', '-02-28')}`
const anna = await kind('Anna', H1, G1), bodo = await kind('Bodo', H1, G1)
const cleo = await kind('Cleo', H1, G1, { geburtsdatum: gCleo.geburtsdatum })
const dora = await kind('Dora', H1, G1)
const emil = await kind('Emil', H1, G1, { geburtsdatum: gEmil.geburtsdatum })
const finn = await kind('Finn', H1, G1, { geburtsdatum: gFinn.geburtsdatum })
const gina = await kind('Gina', H1, G1, { geburtsdatum: gGina.geburtsdatum })
const ida = await kind('Ida', H1, G2, { geburtsdatum: gIda.geburtsdatum })
const hugo = await kind('Hugo', H2, GX, { geburtsdatum: gHugo.geburtsdatum })
const jana = await kind('Jana', H1, G1, { betreuungBis: T(-1) })
const kurt = await kind('Kurt', H1, G1)
const otto = await kind('Otto', H1, null, { geburtsdatum: OTTO_GEBOREN })
const GEBURTSDATEN = [gCleo, gEmil, gFinn, gGina, gIda, gHugo].map(g => g.geburtsdatum).concat(OTTO_GEBOREN)

const elternteil = async (kindId, name, userId) => {
  const k = await sende(traeger, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis: 'Mutter', sorgeberechtigt: true })
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
  return k.status
}
const eingerichtet = [await elternteil(anna, 'Heimwegmutter Eins', uE1.id), await elternteil(bodo, 'Heimwegmutter Zwei', uE2.id)]
check('Anna und Bodo haben je einen bestätigten Elternteil mit Konto', eingerichtet.every(s => s === 201 || s === 200), eingerichtet.join(' '))
const e1 = await login(MAIL.e1), e2 = await login(MAIL.e2)

const akte = (cookie, kindId) => hole(cookie, `/api/kita/kinder/${kindId}`)
/*
 * §357 Gespeichert wird von dem Stand aus, den der Aufrufer gesehen hat: erst
 * die Akte lesen, dann mit ihrer Fassung schreiben — so, wie die Seite es
 * tut. Wer die Akte nicht lesen darf (Fachkraft, Eltern, anderes Haus),
 * schickt eine Fassung, die es nicht gibt: Abgewiesen wird er schon vorher,
 * an seiner Rolle. Vorher schickte `speichere` nur die Woche; die
 * Schnittstelle verlangt die Fassung jetzt (Abschnitt 5b prüft sie selbst).
 */
const speichereVon = (cookie, kindId, heimweg, fassung) => sende(cookie, `/api/kita/kinder/${kindId}/heimweg`, 'PUT',
  fassung === undefined ? { heimweg } : { heimweg, fassung })
const speichere = async (cookie, kindId, heimweg) =>
  speichereVon(cookie, kindId, heimweg, (await akte(cookie, kindId)).body?.heimwegFassung ?? '0000000000000000')
const liste = (cookie, unitId) => hole(cookie, `/api/kita/gruppe?unitId=${unitId}`)
const zeilen = kindId => prisma.kindHeimweg.findMany({ where: { kindId }, orderBy: { wochentag: 'asc' } })
const anzahl = kindId => prisma.kindHeimweg.count({ where: { kindId } })
const woche = async kindId => (await zeilen(kindId)).map(z => `${z.wochentag} ${z.um} ${z.art}`).join(' | ')
const HINWEIS = `mit der großen Schwester ${MARKE}`

check('(Ausgangslage: Für diesen Träger ist kein einziger Heimweg gespeichert — sonst sagte Abschnitt 3 nichts)',
  await prisma.kindHeimweg.count({ where: { customerId: A } }) === 0)
r = await liste(leitung, G1)
check('Ohne einen einzigen Heimweg sagt die Gruppenliste: Dieser Träger führt keine (mitHeimweg: false) — und bei keinem Kind steht einer',
  r.status === 200 && r.body.mitHeimweg === false && r.body.kinder.length > 0 && r.body.kinder.every(k => k.heimweg === null),
  `HTTP ${r.status} mitHeimweg=${r.body.mitHeimweg}`)

// ══ 1. Wer schreibt ════════════════════════════════════════════════════════
console.log('\n=== 1. Wer den Heimweg schreibt ===')
const ANNAS_WOCHE = [
  { wochentag: W, um: '00:00', art: 'allein', hinweis: `  ${HINWEIS}  ` },
  { wochentag: W2, um: '12:30', art: 'abholung' },
]
r = await speichere(leitung, anna, ANNAS_WOCHE)
check('Die Leitung des Hauses trägt Annas Woche ein: heute allein, morgen wird sie abgeholt',
  r.status === 200 && r.body.ok === true && r.body.geaendert === 2 && await woche(anna) === [[W, '00:00 allein'], [W2, '12:30 abholung']].sort((a, b) => a[0] - b[0]).map(x => x.join(' ')).join(' | '),
  `HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)} · ${await woche(anna)}`)
const annaZeilen = await zeilen(anna)
const heuteZeile = annaZeilen.find(z => z.wochentag === W)
check('Gespeichert ist, wer eingetragen hat — und der Hinweis liegt verschlüsselt, ohne die Leerzeichen am Rand',
  annaZeilen.every(z => z.eingetragenVon === uLeitung.id && z.customerId === A)
    && typeof heuteZeile?.hinweisVerschluesselt === 'string' && !heuteZeile.hinweisVerschluesselt.includes('Schwester')
    && annaZeilen.find(z => z.wochentag === W2)?.hinweisVerschluesselt === null,
  JSON.stringify(annaZeilen.map(z => [z.wochentag, z.eingetragenVon, (z.hinweisVerschluesselt ?? 'null').slice(0, 12)])))
check('Auch der Träger darf es: Bodo wird heute um 23:59 abgeholt',
  (r = await speichere(traeger, bodo, [{ wochentag: W, um: '23:59', art: 'abholung', hinweis: '' }])).status === 200 && await woche(bodo) === `${W} 23:59 abholung`,
  `HTTP ${r.status} · ${await woche(bodo)}`)

const VERSUCH = [{ wochentag: W3, um: '11:11', art: 'allein' }]
const vorher = await woche(anna)
const abgewiesen = {
  fachkraft: (await speichere(f1, anna, VERSUCH)).status,
  eltern: (await speichere(e1, anna, VERSUCH)).status,
  nachbarhaus: (await speichere(leitung2, anna, VERSUCH)).status,
  fremderTraeger: (await speichere(fremd, anna, VERSUCH)).status,
  ohneAnmeldung: (await speichere('', anna, VERSUCH)).status,
}
check('GEGENPROBE: Die Fachkraft und die Eltern dürfen es nicht (403), das Nachbarhaus und der fremde Träger finden das Kind nicht (404), ohne Anmeldung 401 — und Annas Woche steht wie vorher',
  abgewiesen.fachkraft === 403 && abgewiesen.eltern === 403 && abgewiesen.nachbarhaus === 404 && abgewiesen.fremderTraeger === 404
    && abgewiesen.ohneAnmeldung === 401 && await woche(anna) === vorher,
  `${JSON.stringify(abgewiesen)} · ${await woche(anna)}`)
check('Die Leitung des Nachbarhauses schreibt für IHR Kind — Hugo geht heute um 13:00 allein',
  (r = await speichere(leitung2, hugo, [{ wochentag: W, um: '13:00', art: 'allein' }])).status === 200 && await woche(hugo) === `${W} 13:00 allein`)
check('GEGENPROBE: Die Leitung von Haus eins findet Hugo nicht (404) — sein Eintrag bleibt',
  (await speichere(leitung, hugo, [])).status === 404 && await anzahl(hugo) === 1)

// ══ 2. Was gilt ════════════════════════════════════════════════════════════
console.log('\n=== 2. Was gilt ===')
const falsch = async (heimweg, muster) => {
  const a = await speichere(leitung, dora, heimweg)
  return a.status === 400 && muster.test(a.body.error ?? '') ? 'ok' : `HTTP ${a.status} ${a.body.error}`
}
const abgelehnt = [
  await falsch('montags', /fehlt/),
  await falsch([{ wochentag: 8, um: '15:00', art: 'allein' }], /Wochentag ist ungültig/),
  await falsch([{ wochentag: '1', um: '15:00', art: 'allein' }], /Wochentag ist ungültig/),
  await falsch([{ wochentag: 2, um: '15:00', art: 'allein' }, { wochentag: 2, um: '16:00', art: 'allein' }], /Dienstag steht zweimal da/),
  await falsch([{ wochentag: 5, um: '25:00', art: 'allein' }], /Freitag: Die Uhrzeit/),
  await falsch([{ wochentag: 5, art: 'allein' }], /Freitag: Die Uhrzeit/),
  await falsch([{ wochentag: 1, um: '15:00', art: 'bus' }], /Montag: Geht das Kind allein, oder wird es abgeholt/),
  await falsch([{ wochentag: 1, um: '15:00', art: 'allein', hinweis: 'x'.repeat(121) }], /Montag: .*120/),
  await falsch(Array.from({ length: 8 }, (_x, i) => ({ wochentag: (i % 7) + 1, um: '15:00', art: 'allein' })), /sieben Tage/),
]
check('Abgelehnt mit dem Tag im Satz: keine Liste, ein Wochentag, den es nicht gibt (auch als Text), ein doppelter Tag, eine Uhrzeit, die keine ist oder fehlt, eine dritte Art, ein zu langer Hinweis, acht Tage',
  abgelehnt.every(x => x === 'ok') && await anzahl(dora) === 0, abgelehnt.join(' | '))
r = await speichere(leitung, dora, [{ wochentag: W2, um: '15:00', art: 'allein', hinweis: 'x'.repeat(120) }])
check('GEGENPROBE: Genau 120 Zeichen Hinweis gehen — Dora geht MORGEN um 15:00 allein, heute steht für sie nichts da',
  r.status === 200 && await woche(dora) === `${W2} 15:00 allein`, `HTTP ${r.status} ${r.body.error ?? ''}`)

// Die ganze Woche: Was nicht mitkommt, gilt nicht mehr. Was gleich bleibt, bleibt liegen.
const vorAenderung = await zeilen(anna)
r = await speichere(traeger, anna, [
  { wochentag: W, um: '00:00', art: 'allein', hinweis: HINWEIS },   // unverändert
  { wochentag: W3, um: '16:45', art: 'abholung', hinweis: 'neu' },  // neu; W2 fehlt → gilt nicht mehr
])
const nachAenderung = await zeilen(anna)
const blieb = nachAenderung.find(z => z.wochentag === W), neu = nachAenderung.find(z => z.wochentag === W3)
const altHeute = vorAenderung.find(z => z.wochentag === W)
check('Der Träger speichert Annas Woche neu: Der Tag, der nicht mehr mitkommt, gilt nicht mehr — gemeldet werden zwei Änderungen (einer weg, einer dazu)',
  r.status === 200 && r.body.geaendert === 2 && gleich(nachAenderung.map(z => z.wochentag), [W, W3]) && neu?.um === '16:45',
  `HTTP ${r.status} geaendert=${r.body.geaendert} · ${await woche(anna)}`)
check('Was sich nicht geändert hat, bleibt liegen: dieselbe Zeile, derselbe Tag der Eintragung, weiter unter dem Namen der Leitung — die neue Zeile trägt den Träger',
  blieb?.id === altHeute?.id && blieb?.createdAt.getTime() === altHeute?.createdAt.getTime() && blieb?.eingetragenVon === uLeitung.id
    && neu?.eingetragenVon !== uLeitung.id && typeof neu?.eingetragenVon === 'string',
  `${blieb?.id === altHeute?.id} ${blieb?.eingetragenVon === uLeitung.id} ${neu?.eingetragenVon}`)
r = await speichere(leitung, anna, [{ wochentag: W, um: '00:00', art: 'allein', hinweis: HINWEIS }, { wochentag: W3, um: '16:45', art: 'abholung', hinweis: 'neu' }])
check('GEGENPROBE: Dieselbe Woche noch einmal gespeichert ändert nichts (geaendert: 0) — und steht nicht als Änderung im Protokoll',
  r.status === 200 && r.body.geaendert === 0 && (await zeilen(anna)).every(z => nachAenderung.some(a => a.id === z.id))
    && await prisma.auditLog.count({ where: { userId: uLeitung.id, entityId: anna, action: 'update' } }) === 1,
  `HTTP ${r.status} geaendert=${r.body.geaendert} audit=${await prisma.auditLog.count({ where: { userId: uLeitung.id, entityId: anna, action: 'update' } })}`)
const protokoll = await prisma.auditLog.findFirst({ where: { userId: uLeitung.id, entityId: anna, action: 'update' } })
const details = JSON.stringify(protokoll?.details ?? null)
check('Im Protokoll steht, WELCHE Tage geändert wurden — nicht die Uhrzeit und nicht der Hinweis',
  details.includes('heimweg') && details.includes('geaendert') && !details.includes('00:00') && !details.includes('Schwester'), details.slice(0, 200))
// Annas Woche für das Folgende: heute allein (mit Hinweis), morgen abgeholt.
await speichere(leitung, anna, [{ wochentag: W, um: '00:00', art: 'allein', hinweis: HINWEIS }, { wochentag: W2, um: '12:30', art: 'abholung' }])

// Zwei Fenster zugleich.
const WOCHE_X = [{ wochentag: 1, um: '10:00', art: 'allein' }, { wochentag: 2, um: '10:00', art: 'allein' }, { wochentag: 3, um: '10:00', art: 'allein' }]
const WOCHE_Y = [{ wochentag: 2, um: '11:00', art: 'abholung' }, { wochentag: 3, um: '11:00', art: 'abholung' }, { wochentag: 4, um: '11:00', art: 'abholung' }]
/*
 * §357 Bis hierher hieß dieser Check „alle gehen durch (kein 500)": Sechs
 * Fenster schrieben nacheinander übereinander, und es zählte nur, dass keine
 * Mischung entsteht. Seit die Schnittstelle fragt, von welchem Stand aus
 * gespeichert wird, ist das Übereinanderschreiben selbst der Fehler: Alle
 * sechs haben DENSELBEN Stand gesehen (einmal gelesen, dann zugleich
 * abgeschickt) — wer als Erster die Sperre bekommt, ändert ihn, und die
 * anderen fünf speichern von einem Stand aus, den es nicht mehr gibt.
 */
await speichere(leitung, kurt, [{ wochentag: 5, um: '09:00', art: 'abholung' }])
const gesehen = (await akte(leitung, kurt)).body.heimwegFassung
const zugleich = await Promise.all([0, 1, 2, 3, 4, 5].map(i => speichereVon(i % 2 ? leitung : traeger, kurt, i % 2 ? WOCHE_Y : WOCHE_X, gesehen)))
const kurtWoche = await woche(kurt)
const durch = zugleich.filter(a => a.status === 200)
check('Sechs Speichervorgänge im selben Augenblick vom SELBEN Stand aus, abwechselnd zwei verschiedene Wochen: genau EINER geht durch, die anderen fünf werden abgewiesen (409, kein 500) — und am Ende steht die Woche dessen da, der durchkam, keine Mischung',
  durch.length === 1 && zugleich.filter(a => a.status === 409 && a.body.grund === 'inzwischen_geaendert').length === 5
    && kurtWoche === durch[0].body.heimweg.map(h => `${h.wochentag} ${h.um} ${h.art}`).join(' | ')
    && [WOCHE_X, WOCHE_Y].some(w => kurtWoche === w.map(h => `${h.wochentag} ${h.um} ${h.art}`).join(' | ')),
  `${zugleich.map(a => a.status).join(' ')} · ${kurtWoche}`)
await speichere(leitung, kurt, [{ wochentag: W, um: '15:00', art: 'allein' }])

// ══ 3. Die Tagesliste ══════════════════════════════════════════════════════
console.log('\n=== 3. Die Tagesliste der Gruppe ===')
await speichere(leitung, ida, [{ wochentag: W, um: '14:00', art: 'allein' }])
r = await liste(leitung, G1)
const inListe = id => r.body.kinder?.find(k => k.id === id)
check('Die Liste nennt den Heimweg von HEUTE: Anna geht um 00:00 allein (mit Hinweis im Klartext), Bodo wird um 23:59 abgeholt',
  r.status === 200 && JSON.stringify(inListe(anna)?.heimweg) === JSON.stringify({ um: '00:00', art: 'allein', hinweis: HINWEIS })
    && JSON.stringify(inListe(bodo)?.heimweg) === JSON.stringify({ um: '23:59', art: 'abholung', hinweis: null }),
  `${JSON.stringify(inListe(anna)?.heimweg)} · ${JSON.stringify(inListe(bodo)?.heimweg)}`)
const mitHeimweg = (r.body.kinder ?? []).filter(k => k.heimweg).map(k => k.id)
check('GEGENPROBE: GENAU diese Kinder der Gruppe haben heute einen Heimweg — Anna, Bodo, Kurt. Dora (nur morgen) nicht, Cleo (keiner) nicht, Ida (andere Gruppe) steht gar nicht da',
  gleich(mitHeimweg, [anna, bodo, kurt]) && inListe(dora)?.heimweg === null && inListe(cleo)?.heimweg === null && !inListe(ida),
  mitHeimweg.join(' '))
check('Annas Eintrag für MORGEN steht nicht in der Liste von heute — die Woche gehört in die Akte',
  !JSON.stringify(r.body).includes('12:30'))
check('Jetzt führt der Träger Heimwege: mitHeimweg ist true', r.body.mitHeimweg === true)
check('Cleo hat heute Geburtstag — die Liste sagt, wie alt sie wird, und bei den anderen steht nichts',
  JSON.stringify(inListe(cleo)?.geburtstag) === JSON.stringify({ wird: gCleo.wird })
    && r.body.kinder.filter(k => k.geburtstag).map(k => k.id).join() === cleo,
  JSON.stringify(inListe(cleo)?.geburtstag))
const gruppentage = (r.body.geburtstage ?? []).map(g => `${g.kindId}:${g.inTagen}:${g.wird}`)
check('Die Geburtstage der Gruppe, sieben Tage voraus: GENAU Cleo (heute) und Emil (in drei Tagen) — Finn (in acht) nicht, Ida (andere Gruppe) nicht',
  gleich(gruppentage, [`${cleo}:0:${gCleo.wird}`, `${emil}:3:${gEmil.wird}`])
    && r.body.geburtstage.every(g => Object.keys(g).sort().join() === 'inTagen,kindId,nachname,tag,vorname,wird'),
  gruppentage.join(' '))
check('In der ganzen Antwort steht kein Geburtsdatum — weder das Feld noch einer der Tage',
  !JSON.stringify(r.body).includes('geburtsdatum') && GEBURTSDATEN.every(g => !JSON.stringify(r.body).includes(g)))
r = await liste(leitung, G2)
check('Die andere Gruppe sieht IHR Kind: Ida geht um 14:00 allein und hat morgen Geburtstag — von Anna steht dort nichts',
  r.status === 200 && r.body.kinder.find(k => k.id === ida)?.heimweg?.um === '14:00'
    && gleich((r.body.geburtstage ?? []).map(g => `${g.kindId}:${g.inTagen}`), [`${ida}:1`]) && !r.body.kinder.some(k => k.id === anna))

// Keine Sperre.
const buche = (cookie, kindId, aktion) => sende(cookie, '/api/kita/aufenthalt', 'POST', { kindId, aktion })
const gekommen = [(await buche(leitung, cleo, 'kommen')).status, (await buche(leitung, anna, 'kommen')).status]
const gegangen = [(await buche(leitung, cleo, 'gehen')).status, (await buche(leitung, anna, 'gehen')).status]
r = await liste(leitung, G1)
check('Der Heimweg ist keine Sperre: Cleo (kein Eintrag) lässt sich als allein gegangen buchen wie Anna (mit Eintrag) — beide stehen danach unter „gegangen"',
  gekommen.every(s => s === 201) && gegangen.every(s => s === 200) && inListe(cleo)?.stand === 'gegangen' && inListe(anna)?.stand === 'gegangen',
  `${gekommen.join(' ')} · ${gegangen.join(' ')} · ${inListe(cleo)?.stand} ${inListe(anna)?.stand}`)

// ══ 4. Die Übersicht der Leitung ═══════════════════════════════════════════
console.log('\n=== 4. Die Geburtstage in der Übersicht der Leitung ===')
r = await hole(leitung, '/api/kita/uebersicht')
const leitungstage = (r.body.geburtstage ?? []).map(g => `${g.kindId}:${g.inTagen}:${g.wird}`)
check('Die Leitung von Haus eins sieht vierzehn Tage voraus: GENAU Cleo (heute), Ida (morgen), Emil (in 3), Finn (in 8) — Gina (in 15) nicht, Hugo (anderes Haus) nicht',
  r.status === 200 && gleich(leitungstage, [`${cleo}:0:${gCleo.wird}`, `${ida}:1:${gIda.wird}`, `${emil}:3:${gEmil.wird}`, `${finn}:8:${gFinn.wird}`]),
  leitungstage.join(' '))
check('In der Reihenfolge der Tage — und jede Zeile nennt Tag und Alter, kein Geburtsdatum',
  r.body.geburtstage.map(g => g.kindId).join() === [cleo, ida, emil, finn].join()
    && r.body.geburtstage.every(g => Object.keys(g).sort().join() === 'inTagen,kindId,nachname,tag,vorname,wird' && g.tag === T(g.inTagen)),
  r.body.geburtstage.map(g => `${g.vorname} ${g.tag}`).join(' | '))
const ohne = r.body.ohneGruppe?.find(k => k.id === otto)
check('Otto hat keine Gruppe und steht deshalb in der Übersicht — mit Namen, OHNE sein Geburtsdatum (das die Übersicht jetzt mitliest)',
  !!ohne && Object.keys(ohne).sort().join() === 'id,locationId,nachname,vorname'
    && !JSON.stringify(r.body).includes('geburtsdatum') && GEBURTSDATEN.every(g => !JSON.stringify(r.body).includes(g)),
  JSON.stringify(ohne))
r = await hole(leitung2, '/api/kita/uebersicht')
check('GEGENPROBE: Die Leitung von Haus zwei sieht GENAU Hugo — und keines der Kinder aus Haus eins',
  r.status === 200 && gleich((r.body.geburtstage ?? []).map(g => g.kindId), [hugo]), (r.body.geburtstage ?? []).map(g => g.vorname).join(' '))
r = await hole(traeger, '/api/kita/uebersicht')
const traegertage = (r.body.geburtstage ?? []).filter(g => g.nachname === 'Heimwegkind').map(g => g.kindId)
check('Der Träger sieht beide Häuser: die vier aus Haus eins und Hugo',
  gleich(traegertage, [cleo, ida, emil, finn, hugo]), traegertage.length + ' Kinder')
check('Die Fachkraft bekommt die Übersicht nicht (403) — die Geburtstage des ganzen Hauses sind nicht ihre',
  (await hole(f1, '/api/kita/uebersicht')).status === 403)

// ══ 5. Akte, Eltern, Auskunft ══════════════════════════════════════════════
console.log('\n=== 5. Die Akte, die Eltern, die Auskunft ===')
r = await akte(leitung, anna)
check('In der Akte steht die ganze Woche, nach Wochentag — mit dem Hinweis im Klartext',
  r.status === 200 && JSON.stringify(r.body.heimweg) === JSON.stringify([
    { wochentag: W, um: '00:00', art: 'allein', hinweis: HINWEIS }, { wochentag: W2, um: '12:30', art: 'abholung', hinweis: null },
  ].sort((a, b) => a.wochentag - b.wochentag)), JSON.stringify(r.body.heimweg))
check('GEGENPROBE: Die Fachkraft öffnet die Akte nicht (403) — und bei Cleo steht eine leere Woche',
  (await akte(f1, anna)).status === 403 && JSON.stringify((await akte(leitung, cleo)).body.heimweg) === '[]')

r = await hole(e1, '/api/eltern/kinder')
const elternAnna = r.body.kinder?.find(k => k.id === anna)
check('Eltern eins sehen Annas Woche — beide Tage, mit dem Hinweis',
  r.status === 200 && gleich((elternAnna?.heimweg ?? []).map(h => `${h.wochentag} ${h.um} ${h.art} ${h.hinweis}`), [`${W} 00:00 allein ${HINWEIS}`, `${W2} 12:30 abholung null`]),
  JSON.stringify(elternAnna?.heimweg))
r = await hole(e2, '/api/eltern/kinder')
check('GEGENPROBE: Eltern zwei sehen GENAU ihr Kind — Bodo, mit seinem einen Tag; von Anna und ihrem Hinweis steht dort nichts',
  r.status === 200 && gleich(r.body.kinder.map(k => k.id), [bodo]) && r.body.kinder[0].heimweg.length === 1 && r.body.kinder[0].heimweg[0].um === '23:59'
    && !JSON.stringify(r.body).includes('Schwester'), JSON.stringify(r.body.kinder?.map(k => [k.vorname, k.heimweg])))

const auskunft = await hole(traeger, `/api/kita/kinder/${anna}/auskunft`)
const block = auskunft.body.bloecke?.find(b => b.id === 'heimweg')
const wort = (nr, name) => block?.zeilen?.[nr]?.find(f => f.name === name)?.wert
const kennwort = t => /^[a-zäöü]/.test(t) || /[a-zäöü][A-ZÄÖÜ]/.test(t) || t.includes('_')
const erste = Math.min(W, W2) === W ? 0 : 1   // die Zeile von heute steht dort, wo ihr Wochentag sie hinstellt
check('In der Auskunft steht ein Abschnitt „Der feste Heimweg" mit Annas zwei Tagen — GENAU diese Felder, ein neues fiele hier auf',
  auskunft.status === 200 && block?.bezeichnung === 'Der feste Heimweg' && block.anzahl === 2
    && block.daten.every(d => Object.keys(d).sort().join() === 'art,eingetragenAm,hinweis,um,wochentag'),
  JSON.stringify(block?.daten?.[0] ?? null))
check('In Worten: der Wochentag als Name, die Uhrzeit, „geht allein" und der Hinweis — kein Feldname der Datenbank',
  wort(erste, 'Wochentag') === NAMEN[W - 1] && wort(erste, 'Uhrzeit') === '00:00' && wort(erste, 'Vereinbart') === 'geht allein'
    && wort(erste, 'Hinweis') === HINWEIS && wort(1 - erste, 'Vereinbart') === 'wird abgeholt'
    && block.zeilen.flat().every(f => !kennwort(f.name)),
  JSON.stringify(block?.zeilen?.[erste]))
r = await hole(traeger, `/api/kita/kinder/${cleo}/auskunft`)
check('GEGENPROBE: Bei Cleo steht der Abschnitt unter „dazu ist nichts gespeichert"',
  r.status === 200 && !r.body.bloecke.some(b => b.id === 'heimweg') && r.body.ohneDaten.includes('Der feste Heimweg'))

// ══ 5b. Von welchem Stand aus gespeichert wird ════════════════════════════
// §357 Die Akte speichert die GANZE Woche. Wer von einem Stand aus speichert,
// den es nicht mehr gibt, trüge wieder ein, was inzwischen zurückgenommen
// wurde — seit §356 können Eltern ein „geht allein" selbst zurücknehmen.
console.log('\n=== 5b. Gespeichert wird von dem Stand aus, den man gesehen hat ===')
{ // ein eigener Block: Die Namen hier (`vorher`, `leer` …) gibt es weiter oben zum Teil schon
const DI = { wochentag: 2, um: '14:00', art: 'allein' }, DO = { wochentag: 4, um: '12:00', art: 'abholung' }
const aenderungen = () => prisma.auditLog.count({ where: { userId: uLeitung.id, entityId: cleo, action: 'update' } })
const leer = (await akte(leitung, cleo)).body.heimwegFassung
check('Die Akte nennt die Fassung ihrer Woche — sechzehn Stellen, auch wenn nichts eingetragen ist; zweimal gelesen ist es dieselbe',
  /^[0-9a-f]{16}$/.test(leer ?? '') && (await akte(traeger, cleo)).body.heimwegFassung === leer, String(leer))
r = await speichereVon(leitung, cleo, [DI])
const unsinn = []
for (const f of ['', 'abc', 12, null, String(leer).toUpperCase(), `${leer}0`]) unsinn.push((await speichereVon(leitung, cleo, [DI], f)).status)
check('Ohne die Angabe, von welchem Stand aus: 400, fassung_fehlt — ebenso mit etwas, das keine Fassung ist; geschrieben ist nichts',
  r.status === 400 && r.body.grund === 'fassung_fehlt' && unsinn.every(s => s === 400) && await anzahl(cleo) === 0,
  `HTTP ${r.status} ${r.body.grund} · ${unsinn.join(' ')} · Zeilen ${await anzahl(cleo)}`)
r = await speichereVon(leitung, cleo, [DI], leer)
const eins = r.body.fassung
check('Mit der Fassung der leeren Akte: 200 — die Antwort nennt die neue, und es ist die, die die Akte danach nennt',
  r.status === 200 && /^[0-9a-f]{16}$/.test(eins ?? '') && eins !== leer && (await akte(leitung, cleo)).body.heimwegFassung === eins,
  `HTTP ${r.status} ${eins}`)
const vorher = await aenderungen()
r = await speichereVon(leitung, cleo, [DI, DO], leer)
check('KERN: Wer noch von der LEEREN Akte aus speichert, wird abgewiesen (409, inzwischen_geaendert) — der Dienstag steht, der Donnerstag ist nicht dazugekommen, im Protokoll steht keine Änderung',
  r.status === 409 && r.body.grund === 'inzwischen_geaendert' && await woche(cleo) === '2 14:00 allein' && await aenderungen() === vorher,
  `HTTP ${r.status} ${r.body.grund} · ${await woche(cleo)} · Protokoll ${vorher} → ${await aenderungen()}`)
r = await speichereVon(leitung, cleo, [], leer)
check('KERN: Auch die LEERE Woche geht vom alten Stand aus nicht durch — sonst nähme ein überholter Bildschirm einen Tag weg, den er nie gesehen hat',
  r.status === 409 && await woche(cleo) === '2 14:00 allein', `HTTP ${r.status} · ${await woche(cleo)}`)
r = await speichereVon(leitung, cleo, [DI, DO], eins)
const zwei = r.body.fassung
check('GEGENPROBE: Dieselbe Woche vom NEUEN Stand aus: 200, beide Tage stehen',
  r.status === 200 && await woche(cleo) === '2 14:00 allein | 4 12:00 abholung' && zwei !== eins, `HTTP ${r.status} · ${await woche(cleo)}`)
r = await speichereVon(leitung, cleo, [{ ...DI, hinweis: HINWEIS }, DO], zwei)
const drei = r.body.fassung
r = await speichereVon(leitung, cleo, [DI], zwei)
check('Auch ein geänderter HINWEIS ist eine andere Fassung — wer ihn nicht gesehen hat, überschreibt ihn nicht (409), er steht noch',
  drei !== zwei && r.status === 409
    && (await akte(leitung, cleo)).body.heimweg.find(h => h.wochentag === 2)?.hinweis === HINWEIS, `HTTP ${r.status} · ${drei}`)
r = await speichereVon(leitung, cleo, [DO, { ...DI, hinweis: `  ${HINWEIS} ` }], drei)
check('Dieselbe Woche noch einmal — in anderer Reihenfolge, mit Leerzeichen am Rand: 200, nichts geändert, die Fassung bleibt',
  r.status === 200 && r.body.geaendert === 0 && r.body.fassung === drei, `HTTP ${r.status} geaendert=${r.body.geaendert} ${r.body.fassung}`)
r = await speichereVon(leitung, cleo, [], drei)
check('Die leere Woche hat wieder die Fassung vom Anfang — „nichts" ist ein Stand wie jeder andere (und Cleo hat wieder keinen Heimweg)',
  r.status === 200 && r.body.fassung === leer && await anzahl(cleo) === 0, `HTTP ${r.status} ${r.body.fassung} · Zeilen ${await anzahl(cleo)}`)
}

// ══ 6. Was geht, wenn es Zeit ist ══════════════════════════════════════════
console.log('\n=== 6. Was geht, wenn es Zeit ist ===')
r = await speichere(leitung, jana, [{ wochentag: W, um: '15:00', art: 'allein' }])
check('Janas Betreuung endete gestern: Ein Heimweg wird nicht mehr angenommen (409, betreuung_beendet) — nichts ist geschrieben',
  r.status === 409 && r.body.grund === 'betreuung_beendet' && await anzahl(jana) === 0, `HTTP ${r.status} ${r.body.grund}`)
const alleVorher = await prisma.kindHeimweg.count({ where: { customerId: A } })
await prisma.kind.update({ where: { id: kurt }, data: { betreuungBis: T(-1) } })
r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
check('Kurts Betreuung endet: Der tägliche Lauf löscht seinen Heimweg — und meldet genau diesen einen',
  r.status === 200 && r.body.bericht?.heimwegeGeloescht === 1 && await anzahl(kurt) === 0,
  `HTTP ${r.status} ${JSON.stringify(r.body.bericht ?? {}).slice(0, 240)}`)
check('GEGENPROBE: Die Heimwege der Kinder, die betreut werden, bleiben — und Kurt selbst auch (seine Unterlagen haben eine längere Frist)',
  await prisma.kindHeimweg.count({ where: { customerId: A } }) === alleVorher - 1 && await anzahl(anna) === 2 && await prisma.kind.count({ where: { id: kurt } }) === 1)
const irrtum = await kind('Ina', H1, G1)
await speichere(leitung, irrtum, [{ wochentag: W, um: '15:00', art: 'allein' }])
check('Ein irrtümlich angelegtes Kind hat einen Heimweg …', await anzahl(irrtum) === 1)
r = await sende(traeger, `/api/kita/kinder/${irrtum}`, 'DELETE', {})
check('… und nach dem Entfernen ist auch er weg', r.status === 200 && await prisma.kind.count({ where: { id: irrtum } }) === 0 && await anzahl(irrtum) === 0)
check('Die leere Woche nimmt alles zurück: Bodo hat keinen Heimweg mehr',
  (r = await speichere(leitung, bodo, [])).status === 200 && r.body.geaendert === 1 && await anzahl(bodo) === 0)

// ══ 7. Edition aus ═════════════════════════════════════════════════════════
console.log('\n=== 7. Edition aus ===')
const annaVorher = await woche(anna)
await schalte(A, false)
check('Edition aus: Speichern, Akte, Liste und die Seite der Eltern antworten 403 — und Annas Woche steht wie vorher',
  (await speichere(leitung, anna, [])).status === 403 && (await akte(leitung, anna)).status === 403 && (await liste(leitung, G1)).status === 403
    && (await hole(e1, '/api/eltern/kinder')).status === 403 && await woche(anna) === annaVorher)

// ══ Endzustand ═════════════════════════════════════════════════════════════
console.log('\n=== Endzustand ===')
await endzustand()
check('Endzustand: Edition aus, kein Heimweg, kein Haus, kein Kind, kein Konto dieser Prüfung',
  (await prisma.customer.findMany({ where: { id: { in: [A, C] } } })).every(k => !k.kitaEdition)
    && await prisma.kindHeimweg.count({ where: { kindId: { in: [anna, bodo, cleo, dora, emil, finn, gina, ida, hugo, jana, kurt, otto] } } }) === 0
    && await prisma.kindHeimweg.count({ where: { customerId: A } }) === 0
    && await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0 && await prisma.kind.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
