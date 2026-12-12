// §371 Kita-Edition, Stufe 8: Die Einwilligungen in der Akte des Kindes.
//
// Die Leitung sieht je THEMA, welche Kinder eingewilligt haben (§367). Wer vor
// der Akte eines Kindes sitzt — im Elterngespräch, bei einer Nachfrage —, will
// es andersherum: wozu für DIESES Kind eingewilligt ist, wer was geantwortet
// hat, und was davor war. Das kommt mit der Akte (`GET /api/kita/kinder/[id]`,
// Feld `einwilligungen`), nur zum Lesen.
//
// WAS HIER BEWIESEN WIRD
//
//   - Was ankommt, je Thema: der Stand, ALLE Antworten (die älteste zuerst) mit
//     der Marke, ob sie zählt und ob sie ein Widerruf war, und wer noch nicht
//     geantwortet hat. Die Felder werden abgezählt; kein Konto, keine Kennung
//     einer Antwort verlässt den Server.
//   - Der Stand ist derselbe wie in der Liste der Leitung („Kinder ansehen").
//   - Zählen heißt: die neueste Antwort je Mensch, der HEUTE sorgeberechtigt
//     ist. Wird jemandem das Sorgerecht ausgetragen, steht seine Antwort
//     weiter da und zählt nicht mehr; wird es wieder eingetragen, zählt sie.
//   - Offene Themen des Hauses stehen immer da, auch ohne Antwort. Ein
//     beendetes Thema nur, wenn es für dieses Kind eine Antwort dazu gibt —
//     dann zuletzt, ohne Stand, und keine Antwort zählt.
//   - Ist die Betreuung beendet, gilt dasselbe für jedes Thema. Der letzte Tag
//     der Betreuung zählt noch.
//   - Häuser und Träger sind getrennt. Fachkräfte und Eltern bekommen die Akte
//     nicht — und damit auch dieses Feld nicht.
//   - Das Öffnen der Akte steht wie zuvor EINMAL im Zugriffsprotokoll.
//
// WAS HIER NICHT BEWIESEN WERDEN KANN: wie der Abschnitt aussieht und dass er
// nichts zum Antippen hat (`browser/kita-akte-einwilligungen`; am Quelltext
// `kita-einwilligung.test.ts`). Und dass ein Kind das Haus nicht wechselt:
// Die Schnittstelle bietet es nicht an — die Themen kommen deshalb nach dem
// Haus, in dem das Kind HEUTE ist.
//
// Die Prüfung stellt ihre Ausgangslage selbst her (eigene Häuser, Gruppen,
// Konten, Kinder), räumt am Ende alles weg und ändert die Edition der beiden
// Kita-Kunden — nie gleichzeitig mit einer anderen Kita-Prüfung laufen lassen.

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const C = 'seed-kunde-kita'
const H1 = 'as-pruef-haus-eins', H2 = 'as-pruef-haus-zwei'
const HAEUSER = [H1, H2]
const G1 = 'as-pruef-gruppe-eins', GX = 'as-pruef-gruppe-haus-zwei'
const GRUPPEN = [G1, GX]
const F1 = 'as-pruef-kraft-eins'
const MARKE = 'as-pruefung'
const NACHNAME = 'Aktenblickkind'
const MAIL = {
  leitung: 'as-leitung@pruefung.test', leitung2: 'as-leitung2@pruefung.test', f1: 'as-f1@pruefung.test',
  e1: 'as-eltern1@pruefung.test', e2: 'as-eltern2@pruefung.test', e3: 'as-eltern3@pruefung.test',
}
const KENNWORT = 'Test1234!'
const T_CREME = 'Aktenthema Sonnencreme', T_FOTOS = 'Aktenthema Fotos', T_AUSFLUG = 'Aktenthema Ausflug'
const T_HAUS2 = 'Aktenthema im Haus zwei'
const TEXT = 'Wir hängen Fotos der Kinder im Gruppenraum auf.\n\nNur im Haus, nie im Netz.'
const MUTTER = 'Aktenblick Mutter Anna', VATER = 'Aktenblick Vater Anna'
const MUTTER3 = 'Aktenblick Mutter Drei', VATER_BODO = 'Aktenblick Vater Bodo'

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const zeig = antwort => `HTTP ${antwort.status} ${JSON.stringify(antwort.body).slice(0, 260)}`
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const felder = o => Object.keys(o ?? {}).sort().join(',')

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
for (const [id, name] of [[H1, 'Prüfhaus Aktenblick'], [H2, 'Prüfhaus Aktenblick Zwei']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 20', city: 'Berlin', state: 'BE', adminId: MARKE },
  })
}
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Aktengruppe Bären', type: 'gruppe', sortOrder: 1 } })
await prisma.planningUnit.create({ data: { id: GX, locationId: H2, name: 'Aktengruppe Haus Zwei', type: 'gruppe', sortOrder: 1 } })
await prisma.employee.create({
  data: { id: F1, name: 'Aktenblick Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
})
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Aktenblick Leitung Haus Eins', 'admin', { locationId: H1 })
const uLeitung2 = await konto(MAIL.leitung2, 'Aktenblick Leitung Haus Zwei', 'admin', { locationId: H2 })
const uF1 = await konto(MAIL.f1, 'Aktenblick Fachkraft', 'employee', { employeeId: F1, locationId: H1 })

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
const heute = uebersicht0.body.tag
check('Die Edition ist an, der Server nennt den Tag des Betriebs', /^\d{4}-\d{2}-\d{2}$/.test(heute ?? ''), `${heute}`)
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung', await tageslaufAbwarten(prisma, A, heute))

// Erst NACH dem täglichen Lauf: Er räumt Eltern-Konten ohne Kind weg.
const eltern = {}
for (const n of [1, 2, 3]) eltern[n] = await konto(MAIL[`e${n}`], `Aktenblick Eltern ${n}`, 'sorgeberechtigt')

const T = n => tagPlus(heute, n)
const AB = T(-400)
const kind = async (vorname, locationId, unitId, mehr = {}) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId, vorname, nachname: NACHNAME, betreuungVon: AB, ...mehr } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
/*
 * Wer hier wohnt:
 *
 *   Anna  Haus eins  Mutter (Eltern 1) UND Vater (Eltern 2), beide sorgeberechtigt
 *   Bodo  Haus eins  Mutter (Eltern 3) — und ein Vater OHNE Zugang für Eltern
 *   Cleo  Haus eins  niemand eingetragen
 *   Lea   Haus eins  Mutter (Eltern 3); ihr letzter Tag ist HEUTE
 *   Jana  Haus eins  Mutter (Eltern 3); ihre Betreuung endet im Lauf der Prüfung (gestern)
 *   Hugo  Haus zwei  Mutter (Eltern 1) — dieselbe Mutter wie bei Anna, das andere Haus
 */
const anna = await kind('Anna', H1, G1), bodo = await kind('Bodo', H1, G1), cleo = await kind('Cleo', H1, G1)
const lea = await kind('Lea', H1, G1, { betreuungBis: T(0) }), jana = await kind('Jana', H1, G1)
const hugo = await kind('Hugo', H2, GX)

// Ein Kontakt entsteht über die Schnittstelle (der Name liegt verschlüsselt); das Konto dahinter stellt die
// Prüfung danach in der Datenbank her — so, wie es nach einer angenommenen Einladung dastünde.
const kontakt = async (wer, kindId, name, userId) => {
  const k = await sende(wer, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis: 'Elternteil', sorgeberechtigt: true })
  if (k.status !== 201 && k.status !== 200) throw new Error(`Kontakt für ${name}: ${zeig(k)}`)
  if (userId) await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
  return k.body.kontakt.id
}
await kontakt(leitung, anna, MUTTER, eltern[1].id)
const kVater = await kontakt(leitung, anna, VATER, eltern[2].id)
await kontakt(leitung, bodo, MUTTER3, eltern[3].id)
await kontakt(leitung, bodo, VATER_BODO, null)
await kontakt(leitung, lea, MUTTER3, eltern[3].id)
await kontakt(leitung, jana, MUTTER3, eltern[3].id)
await kontakt(leitung2, hugo, MUTTER, eltern[1].id)

const e1 = await login(MAIL.e1), e2 = await login(MAIL.e2), e3 = await login(MAIL.e3)

const ALLE = [anna, bodo, cleo, lea, jana, hugo]
const KONTEN = [uLeitung.id, uLeitung2.id, uF1.id, eltern[1].id, eltern[2].id, eltern[3].id]
const themaNeu = (wer, locationId, titel, mehr = {}) =>
  sende(wer, '/api/kita/einwilligungen', 'POST', { locationId, titel, text: TEXT, ...mehr })
const thema = id => prisma.kitaEinwilligungsthema.findUnique({ where: { id } })
/** Was Eltern zu EINEM Kind und EINEM Thema sehen — oder null, wenn es dort nicht steht. */
const sicht = async (wer, kindId, themaId) =>
  (await hole(wer, '/api/eltern/einwilligungen')).body.kinder?.find(k => k.kindId === kindId)?.themen.find(t => t.themaId === themaId) ?? null
/** Einwilligen wie die Seite: erst lesen, dann mit der gelesenen Fassung antworten. */
const ja = async (wer, kindId, themaId, name) =>
  sende(wer, '/api/eltern/einwilligungen', 'POST', { kindId, themaId, antwort: 'ja', name, passwort: KENNWORT, fassung: (await sicht(wer, kindId, themaId))?.fassung })
const nein = (wer, kindId, themaId) => sende(wer, '/api/eltern/einwilligungen', 'POST', { kindId, themaId, antwort: 'nein' })

/** Die Akte eines Kindes — die Schnittstelle, um die es hier geht. */
const akte = (wer, kindId) => hole(wer, `/api/kita/kinder/${kindId}`)
const ohneVorsatz = s => String(s).replace('Aktenthema ', '').replace('Aktenblick ', '')
/**
 * Ein Thema der Akte als eine Zeile: „Fotos[nein] · Mutter Anna:ja Vater Anna:ja! Mutter Anna:nein!w · Vater Bodo(ohne Zugang)"
 * — der Stand in Klammern (`beendet`/`nicht geführt`, wo es keinen gibt), dann die Antworten in ihrer
 * Reihenfolge (`!` zählt, `w` Widerruf), dann, wer nicht geantwortet hat (`?`: könnte antworten).
 */
const bild = e => [
  `${ohneVorsatz(e.titel)}[${e.stand ?? (e.beendetAm ? 'beendet' : 'nicht geführt')}]`,
  e.antworten.map(a => `${ohneVorsatz(a.name)}:${a.antwort}${a.zaehlt ? '!' : ''}${a.widerruf ? 'w' : ''}`).join(' '),
  e.ohneAntwort.map(o => `${ohneVorsatz(o.name)}${o.zugang ? '?' : '(ohne Zugang)'}`).join(' '),
].filter(Boolean).join(' · ')
const bilder = antwort => (antwort.body.einwilligungen ?? []).map(bild)
const zumThema = (antwort, themaId) => (antwort.body.einwilligungen ?? []).find(e => e.themaId === themaId) ?? null
/** Wie oft dieses Konto die Akte dieses Kindes geöffnet hat — laut Zugriffsprotokoll. Das Festhalten wartet der Server ab, bevor er antwortet. */
const geoeffnet = (userId, kindId) => prisma.kitaZugriff.count({ where: { userId, kindId, art: 'kontakte' } })
/** Alles, was zu diesem Konto im Zugriffsprotokoll steht — gleich welcher Art. */
const zeilenVon = userId => prisma.kitaZugriff.count({ where: { userId } })
/** Der Stand, wie ihn die Liste der Leitung („Kinder ansehen") für dieses Kind zeigt. */
const inDerListe = async (wer, themaId, kindId) =>
  (await hole(wer, `/api/kita/einwilligungen/${themaId}`)).body.kinder?.find(k => k.kindId === kindId)?.stand ?? null

check('(Ausgangslage) Kein Thema in den Häusern dieser Prüfung, keine Antwort für ihre Kinder — und alle sieben Anmeldungen stehen',
  await prisma.kitaEinwilligungsthema.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kindEinwilligung.count({ where: { kindId: { in: ALLE } } }) === 0
    && [leitung, leitung2, f1, e1, e2, e3, fremd].every(Boolean))

// ══ 1. Ohne Thema ══════════════════════════════════════════════════════════
console.log('\n=== 1. Fragt die Einrichtung nach nichts, ist die Liste leer ===')
const vorher = { zeilen: await zeilenVon(uLeitung.id), anna: await geoeffnet(uLeitung.id, anna) }
r = await akte(leitung, anna)
check('Die Akte kommt wie bisher — mit Kind und beiden Kontakten — und nennt die Einwilligungen als LEERE Liste',
  r.status === 200 && r.body.kind?.vorname === 'Anna' && r.body.kontakte?.length === 2
    && Array.isArray(r.body.einwilligungen) && r.body.einwilligungen.length === 0, zeig(r).slice(0, 200))
check('Das Öffnen steht EINMAL im Zugriffsprotokoll — eine Zeile mehr zu diesem Kind, und insgesamt auch nur eine',
  await geoeffnet(uLeitung.id, anna) === vorher.anna + 1 && await zeilenVon(uLeitung.id) === vorher.zeilen + 1,
  `Kind ${vorher.anna}→${await geoeffnet(uLeitung.id, anna)} · alle ${vorher.zeilen}→${await zeilenVon(uLeitung.id)}`)

// ══ 2. Themen, zu denen niemand geantwortet hat ════════════════════════════
console.log('\n=== 2. Offene Themen stehen da, auch ohne Antwort ===')
r = await themaNeu(leitung, H1, T_CREME)
const tCreme = r.body.id
const angelegt = [r.status]
r = await themaNeu(leitung, H1, T_FOTOS, { fuerGruppe: true })
const tFotos = r.body.id
angelegt.push(r.status)
r = await themaNeu(leitung, H1, T_AUSFLUG)
const tAusflug = r.body.id
angelegt.push(r.status)
r = await themaNeu(leitung2, H2, T_HAUS2)
const tHaus2 = r.body.id
angelegt.push(r.status)
check('(Ausgangslage) Drei Themen im Haus eins — Sonnencreme, Fotos (für die Gruppe freigegeben), Ausflug, in dieser Reihenfolge — und eines im Haus zwei',
  gleich(angelegt, [201, 201, 201, 201]) && [tCreme, tFotos, tAusflug, tHaus2].every(Boolean)
    && (await thema(tFotos))?.fuerGruppe === true && (await thema(tCreme))?.fuerGruppe === false
    && (await thema(tCreme)).createdAt <= (await thema(tFotos)).createdAt && (await thema(tFotos)).createdAt <= (await thema(tAusflug)).createdAt,
  JSON.stringify(angelegt))

r = await akte(leitung, anna)
const annaLeer = r.body.einwilligungen ?? []
check('Anna: die drei Themen ihres Hauses in der Reihenfolge, in der gefragt wurde — alle offen, beide Eltern haben noch nicht geantwortet',
  gleich(bilder(r), ['Sonnencreme[offen] · Mutter Anna? Vater Anna?', 'Fotos[offen] · Mutter Anna? Vater Anna?', 'Ausflug[offen] · Mutter Anna? Vater Anna?']),
  JSON.stringify(bilder(r)))
check('Ein Thema hat genau diese neun Felder: antworten, beendetAm, fuerGruppe, ohneAntwort, seit, stand, text, themaId, titel',
  annaLeer.length === 3 && annaLeer.every(e => felder(e) === 'antworten,beendetAm,fuerGruppe,ohneAntwort,seit,stand,text,themaId,titel'),
  annaLeer.map(felder).join(' | '))
{
  const soll = [await thema(tCreme), await thema(tFotos), await thema(tAusflug)]
  check('Darin steht, was die Leitung angelegt hat: Kennung, Titel, Text, ob die Gruppe es sieht, seit wann gefragt wird — und kein „beendet am"',
    gleich(annaLeer.map(e => [e.themaId, e.titel, e.text, e.fuerGruppe, e.seit, e.beendetAm]),
      soll.map(t => [t.id, t.titel, TEXT, t.fuerGruppe, t.createdAt.toISOString(), null]))
      && gleich(annaLeer.map(e => e.fuerGruppe), [false, true, false]),
    JSON.stringify(annaLeer.map(e => [e.titel, e.fuerGruppe, e.seit, e.beendetAm])))
}
check('Wer noch nicht geantwortet hat, hat genau zwei Felder: name und zugang',
  annaLeer.every(e => e.ohneAntwort.length === 2 && e.ohneAntwort.every(o => felder(o) === 'name,zugang')),
  annaLeer.map(e => e.ohneAntwort.map(felder).join('/')).join(' | '))
r = await akte(leitung, bodo)
check('Bodo: Seine Mutter könnte antworten, sein Vater hat keinen Zugang für Eltern — das steht bei jedem Thema',
  gleich(bilder(r), ['Sonnencreme', 'Fotos', 'Ausflug'].map(t => `${t}[offen] · Mutter Drei? Vater Bodo(ohne Zugang)`)), JSON.stringify(bilder(r)))
r = await akte(leitung, cleo)
check('Cleo: Niemand ist eingetragen — die Themen stehen da, offen, ohne Antwort und ohne jemanden, der antworten könnte',
  gleich(bilder(r), ['Sonnencreme[offen]', 'Fotos[offen]', 'Ausflug[offen]'])
    && r.body.einwilligungen.every(e => e.antworten.length === 0 && e.ohneAntwort.length === 0), JSON.stringify(bilder(r)))
r = await akte(leitung2, hugo)
check('Hugo im Haus zwei: nur das Thema SEINES Hauses — keines aus dem Haus eins, obwohl es dieselbe Mutter ist',
  r.status === 200 && gleich(bilder(r), ['im Haus zwei[offen] · Mutter Anna?']) && r.body.einwilligungen[0].themaId === tHaus2, JSON.stringify(bilder(r)))
check('GEGENPROBE: In Annas Akte steht das Thema aus dem Haus zwei nicht', !annaLeer.some(e => e.themaId === tHaus2) && annaLeer.length === 3)

// ══ 3. Antworten, eine nach der anderen ════════════════════════════════════
console.log('\n=== 3. Jede Antwort steht da — und welche zählt ===')
r = await ja(e1, anna, tFotos, MUTTER)
check('Annas Mutter willigt zu den Fotos ein', r.status === 201 && r.body.stand === 'ja', zeig(r))
r = await akte(leitung, anna)
const nachEinemJa = zumThema(r, tFotos)
check('In der Akte: Fotos „eingewilligt" — die Antwort der Mutter zählt, der Vater hat noch nicht geantwortet',
  bild(nachEinemJa) === 'Fotos[ja] · Mutter Anna:ja! · Vater Anna?', bild(nachEinemJa))
check('Eine Antwort hat genau fünf Felder: am, antwort, name, widerruf, zaehlt',
  nachEinemJa.antworten.length === 1 && felder(nachEinemJa.antworten[0]) === 'am,antwort,name,widerruf,zaehlt', felder(nachEinemJa.antworten[0]))
{
  const zeilen = await prisma.kindEinwilligung.findMany({ where: { kindId: anna, themaId: tFotos }, select: { id: true, createdAt: true } })
  const text = JSON.stringify(r.body.einwilligungen)
  check('Der Zeitpunkt ist der, zu dem die Antwort gespeichert wurde',
    zeilen.length === 1 && nachEinemJa.antworten[0].am === zeilen[0].createdAt.toISOString(), `${nachEinemJa.antworten[0].am}`)
  check('Kein Konto und keine Kennung einer Antwort verlässt den Server: Die Liste nennt weder die Konten der Eltern noch die Zeile der Antwort, und „userId" kommt nicht vor',
    zeilen.length === 1 && !text.includes(zeilen[0].id) && KONTEN.every(id => !text.includes(id)) && !text.includes('userId'))
}
check('Die anderen Themen bleiben offen — die Antwort gilt für das Thema, zu dem sie gegeben wurde',
  gleich(bilder(r), ['Sonnencreme[offen] · Mutter Anna? Vater Anna?', 'Fotos[ja] · Mutter Anna:ja! · Vater Anna?', 'Ausflug[offen] · Mutter Anna? Vater Anna?']),
  JSON.stringify(bilder(r)))

r = await nein(e2, anna, tFotos)
check('Annas Vater sagt Nein', r.status === 201 && r.body.stand === 'nein', zeig(r))
r = await akte(leitung, anna)
check('In der Akte: „nicht eingewilligt" — beide Antworten zählen, die ältere steht zuerst; das erste Nein des Vaters ist KEIN Widerruf',
  bild(zumThema(r, tFotos)) === 'Fotos[nein] · Mutter Anna:ja! Vater Anna:nein!', bild(zumThema(r, tFotos)))

r = await ja(e2, anna, tFotos, VATER)
check('Der Vater überlegt es sich und willigt ein', r.status === 201 && r.body.stand === 'ja', zeig(r))
r = await akte(leitung, anna)
check('In der Akte: „eingewilligt" — sein Nein steht weiter da, zählt aber nicht mehr',
  bild(zumThema(r, tFotos)) === 'Fotos[ja] · Mutter Anna:ja! Vater Anna:nein Vater Anna:ja!', bild(zumThema(r, tFotos)))

r = await nein(e1, anna, tFotos)
check('Die Mutter widerruft', r.status === 201 && r.body.stand === 'nein', zeig(r))
r = await akte(leitung, anna)
const vierAntworten = zumThema(r, tFotos)
check('In der Akte: „nicht eingewilligt" — vier Antworten, die älteste zuerst; es zählen das Ja des Vaters und der Widerruf der Mutter',
  bild(vierAntworten) === 'Fotos[nein] · Mutter Anna:ja Vater Anna:nein Vater Anna:ja! Mutter Anna:nein!w', bild(vierAntworten))
{
  const zeilen = await prisma.kindEinwilligung.findMany({
    where: { kindId: anna, themaId: tFotos }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], select: { createdAt: true, antwort: true },
  })
  check('Es sind dieselben vier Zeilen wie in der Datenbank, in derselben Reihenfolge und mit denselben Zeitpunkten',
    zeilen.length === 4 && gleich(vierAntworten.antworten.map(a => [a.am, a.antwort]), zeilen.map(z => [z.createdAt.toISOString(), z.antwort])),
    JSON.stringify(vierAntworten.antworten.map(a => [a.am, a.antwort])))
}
check('Die Akte sagt dasselbe wie die Liste der Leitung zu diesem Thema: nicht eingewilligt',
  vierAntworten.stand === 'nein' && await inDerListe(leitung, tFotos, anna) === 'nein', `${vierAntworten.stand} · Liste: ${await inDerListe(leitung, tFotos, anna)}`)

// ══ 4. Wer sorgeberechtigt ist, entscheidet, was zählt ═════════════════════
console.log('\n=== 4. Es zählt, wer HEUTE sorgeberechtigt ist ===')
r = await ja(e1, anna, tAusflug, MUTTER)
const zumAusflug = [r.status]
r = await nein(e2, anna, tAusflug)
zumAusflug.push(r.status)
r = await akte(leitung, anna)
check('(Ausgangslage) Zum Ausflug: die Mutter Ja, der Vater Nein — nicht eingewilligt, beide Antworten zählen',
  gleich(zumAusflug, [201, 201]) && bild(zumThema(r, tAusflug)) === 'Ausflug[nein] · Mutter Anna:ja! Vater Anna:nein!', bild(zumThema(r, tAusflug)))
await prisma.kindKontakt.update({ where: { id: kVater }, data: { sorgeberechtigt: false } })
r = await akte(leitung, anna)
check('Ist der Vater nicht mehr als sorgeberechtigt eingetragen, steht sein Nein weiter da, zählt aber nicht: Ausflug „eingewilligt"',
  bild(zumThema(r, tAusflug)) === 'Ausflug[ja] · Mutter Anna:ja! Vater Anna:nein', bild(zumThema(r, tAusflug)))
check('Bei den Fotos zählt dann auch sein Ja nicht mehr — es bleibt beim Widerruf der Mutter',
  bild(zumThema(r, tFotos)) === 'Fotos[nein] · Mutter Anna:ja Vater Anna:nein Vater Anna:ja Mutter Anna:nein!w', bild(zumThema(r, tFotos)))
check('Zur Sonnencreme fehlt nur noch die Antwort der Mutter — der Vater wird nicht mehr als jemand geführt, der antworten müsste',
  bild(zumThema(r, tCreme)) === 'Sonnencreme[offen] · Mutter Anna?', bild(zumThema(r, tCreme)))
check('Die Akte sagt auch dann dasselbe wie die Liste der Leitung: Ausflug eingewilligt',
  await inDerListe(leitung, tAusflug, anna) === 'ja' && zumThema(r, tAusflug).stand === 'ja', `${await inDerListe(leitung, tAusflug, anna)}`)
await prisma.kindKontakt.update({ where: { id: kVater }, data: { sorgeberechtigt: true } })
r = await akte(leitung, anna)
check('GEGENPROBE: Wieder eingetragen, zählen seine Antworten wieder — der Ausflug ist nicht eingewilligt, bei den Fotos zählt sein Ja',
  bild(zumThema(r, tAusflug)) === 'Ausflug[nein] · Mutter Anna:ja! Vater Anna:nein!'
    && bild(zumThema(r, tFotos)) === 'Fotos[nein] · Mutter Anna:ja Vater Anna:nein Vater Anna:ja! Mutter Anna:nein!w',
  `${bild(zumThema(r, tAusflug))} | ${bild(zumThema(r, tFotos))}`)

// ══ 5. Jemand ohne Zugang ══════════════════════════════════════════════════
console.log('\n=== 5. Wer keinen Zugang hat, steht als jemand da, der nicht antworten kann ===')
r = await ja(e3, bodo, tCreme, MUTTER3)
check('Bodos Mutter willigt zur Sonnencreme ein', r.status === 201 && r.body.stand === 'ja', zeig(r))
r = await akte(leitung, bodo)
check('In Bodos Akte: „eingewilligt" aus der Antwort der Mutter — und der Vater ohne Zugang steht weiter dabei',
  bild(zumThema(r, tCreme)) === 'Sonnencreme[ja] · Mutter Drei:ja! · Vater Bodo(ohne Zugang)', bild(zumThema(r, tCreme)))
check('Die Antwort für Bodo steht nicht in Annas Akte — obwohl es dasselbe Thema ist',
  bild(zumThema(await akte(leitung, anna), tCreme)) === 'Sonnencreme[offen] · Mutter Anna? Vater Anna?')

// ══ 6. Ein beendetes Thema ═════════════════════════════════════════════════
console.log('\n=== 6. Ein beendetes Thema steht nur da, wo es etwas nachzuweisen gibt ===')
// Vorher antworten Lea und Jana (Abschnitt 7) — solange ihre Mutter das noch kann.
r = await ja(e3, jana, tFotos, MUTTER3)
const vorab = [r.status]
r = await ja(e3, lea, tFotos, MUTTER3)
vorab.push(r.status)
r = await sende(leitung, `/api/kita/einwilligungen/${tCreme}`, 'PATCH', { aktion: 'beenden' })
const beendet = await thema(tCreme)
check('Die Leitung beendet die Sonnencreme', r.status === 200 && r.body.beendet === true && beendet?.beendetAm !== null, zeig(r))
r = await akte(leitung, bodo)
{
  // Erst das Thema für sich, dann die ganze Liste: So fällt ein Fehler am Stand, am Zählen oder an „ohne
  // Antwort" an dem Check auf, der ihn beim Namen nennt — und an der Liste nur noch die Reihenfolge.
  const e = zumThema(r, tCreme)
  check('In Bodos Akte steht sie weiter. Zum beendeten Thema: kein Stand, „beendet am" wie in der Datenbank, niemand „ohne Antwort" — die Antwort der Mutter bleibt, zählt aber nicht',
    !!e && e.stand === null && e.beendetAm === beendet.beendetAm.toISOString() && e.ohneAntwort.length === 0
      && e.antworten.length === 1 && e.antworten[0].zaehlt === false && e.antworten[0].antwort === 'ja',
    JSON.stringify([e?.stand, e?.beendetAm, e?.ohneAntwort, e?.antworten.map(a => a.zaehlt)]))
}
check('Sie steht jetzt ZULETZT, nach den beiden offenen Themen — obwohl nach ihr zuerst gefragt wurde',
  gleich(bilder(r), ['Fotos[offen] · Mutter Drei? Vater Bodo(ohne Zugang)', 'Ausflug[offen] · Mutter Drei? Vater Bodo(ohne Zugang)', 'Sonnencreme[beendet] · Mutter Drei:ja']),
  JSON.stringify(bilder(r)))
r = await akte(leitung, anna)
check('GEGENPROBE: In Annas Akte steht die Sonnencreme nicht mehr — für Anna hat dazu nie jemand geantwortet',
  gleich(bilder(r).map(b => b.split('[')[0]), ['Fotos', 'Ausflug']) && zumThema(r, tCreme) === null, JSON.stringify(bilder(r)))

// ══ 7. Die Betreuung endet ═════════════════════════════════════════════════
console.log('\n=== 7. Ist die Betreuung beendet, wird nichts mehr geführt ===')
r = await akte(leitung, jana)
check('(Ausgangslage) Jana wird betreut: Fotos „eingewilligt" aus der Antwort ihrer Mutter, der Ausflug offen',
  gleich(vorab, [201, 201]) && gleich(bilder(r), ['Fotos[ja] · Mutter Drei:ja!', 'Ausflug[offen] · Mutter Drei?']), `${JSON.stringify(vorab)} ${JSON.stringify(bilder(r))}`)
await prisma.kind.update({ where: { id: jana }, data: { betreuungBis: T(-1) } })
r = await akte(leitung, jana)
check('Seit gestern nicht mehr betreut: In der Akte steht nur noch das Thema, zu dem es eine Antwort gibt — ohne Stand, und die Antwort zählt nicht',
  r.status === 200 && r.body.kind?.betreuungBis === T(-1) && r.body.heute === heute
    && gleich(bilder(r), ['Fotos[nicht geführt] · Mutter Drei:ja']), JSON.stringify(bilder(r)))
{
  const e = zumThema(r, tFotos)
  check('Das Thema selbst ist offen (kein „beendet am") — nicht geführt wird es, weil das Kind nicht mehr betreut wird; niemand steht als „ohne Antwort" da',
    e?.stand === null && e.beendetAm === null && e.ohneAntwort.length === 0 && (await thema(tFotos)).beendetAm === null)
}
r = await akte(leitung, lea)
check('GEGENPROBE: Leas letzter Tag ist HEUTE — für sie wird noch geführt: Fotos „eingewilligt", die Antwort zählt, der Ausflug ist offen',
  r.status === 200 && r.body.kind?.betreuungBis === heute && gleich(bilder(r), ['Fotos[ja] · Mutter Drei:ja!', 'Ausflug[offen] · Mutter Drei?']),
  JSON.stringify(bilder(r)))

// ══ 8. Wer die Akte bekommt ════════════════════════════════════════════════
console.log('\n=== 8. Häuser, Träger und Rollen sind getrennt ===')
const zeilenVorher = await prisma.kitaZugriff.count({ where: { kindId: anna } })
r = await akte(f1, anna)
check('Die Fachkraft bekommt die Akte nicht — und damit auch keine Einwilligungen: 403', r.status === 403 && r.body.einwilligungen === undefined, zeig(r))
const unbekannt = await akte(leitung, 'gibt-es-nicht')
r = await akte(leitung2, anna)
check('Die Leitung des anderen Hauses: 404 — dieselbe Antwort wie bei einem Kind, das es nicht gibt',
  r.status === 404 && unbekannt.status === 404 && gleich(r.body, unbekannt.body) && r.body.einwilligungen === undefined, zeig(r))
r = await akte(fremd, anna)
check('Die Leitung eines anderen Trägers auch', r.status === 404 && gleich(r.body, unbekannt.body), zeig(r))
r = await akte(e1, anna)
check('Eltern kommen an die Akte nicht — auch nicht die eigene Mutter', (r.status === 401 || r.status === 403) && r.body.einwilligungen === undefined, zeig(r))
r = await akte('', anna)
check('Ohne Anmeldung: 401', r.status === 401 && r.body.einwilligungen === undefined, zeig(r))
check('Von den fünf Ablehnungen steht keine im Zugriffsprotokoll zu Anna',
  await prisma.kitaZugriff.count({ where: { kindId: anna } }) === zeilenVorher, `${zeilenVorher}→${await prisma.kitaZugriff.count({ where: { kindId: anna } })}`)
{
  const davor = { anna: await geoeffnet(uLeitung.id, anna), zeilen: await zeilenVon(uLeitung.id) }
  r = await akte(leitung, anna)
  check('Auch mit Themen und Antworten bleibt es bei EINER Zeile je Öffnen — die Einwilligungen kommen mit der Akte, nicht mit einer zweiten Anfrage',
    r.status === 200 && r.body.einwilligungen.length === 2
      && await geoeffnet(uLeitung.id, anna) === davor.anna + 1 && await zeilenVon(uLeitung.id) === davor.zeilen + 1,
    `Kind ${davor.anna}→${await geoeffnet(uLeitung.id, anna)} · alle ${davor.zeilen}→${await zeilenVon(uLeitung.id)}`)
}

// ══ 9. Endzustand ══════════════════════════════════════════════════════════
console.log('\n=== 9. Endzustand ===')
await endzustand()
check('Nichts bleibt zurück: kein Haus, keine Gruppe, kein Kind, kein Thema, keine Antwort, kein Konto, keine Protokollzeile',
  await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0
    && await prisma.planningUnit.count({ where: { id: { in: GRUPPEN } } }) === 0
    && await prisma.kind.count({ where: { nachname: NACHNAME } }) === 0
    && await prisma.kitaEinwilligungsthema.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kindEinwilligung.count({ where: { kindId: { in: ALLE } } }) === 0
    && await prisma.employee.count({ where: { id: F1 } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && await prisma.kitaZugriff.count({ where: { OR: [{ kindId: { in: ALLE } }, { userId: { in: KONTEN } }] } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
