// §382 Kita-Edition, Stufe 9: das Gruppengerät — der Teil auf dem Server.
//
// Ein Tablet im Gruppenraum meldet sich nicht als Mensch an, sondern als
// GERÄT einer Gruppe: Die Leitung legt es an und bekommt einen Code, das
// Tablet löst ihn ein. Im Ruhezustand öffnet es nichts. Erst wenn sich eine
// Fachkraft mit ihrer PIN ausweist, geht die Liste seiner Gruppe auf — und
// was dann bestätigt wird, trägt ihren Namen.
//
// WAS HIER BEWIESEN WIRD
//
//   - Anlegen und verwalten kann nur die Leitung des Hauses; der Code steht
//     einmal in der Antwort und sonst nirgends.
//   - Der Code gilt eine Viertelstunde und EINMAL — auch wenn zwei Tablets
//     ihn im selben Augenblick einlösen.
//   - Das gekoppelte Gerät öffnet gesperrt nichts. Die Anmeldung eines
//     Menschen im selben Browser ändert daran nichts, und ohne den Kopf der
//     Geräteseite gilt der Keks des Geräts gar nicht.
//   - Eine PIN legt nur fest, wer selbst angemeldet ist; entsperren kann nur,
//     wer aktiv in DIESEM Haus arbeitet.
//   - Entsperrt gehen genau sieben Wege, für genau eine Gruppe — die des
//     Geräts, nicht die des Dienstplans. Alles andere ist zu.
//   - Dazu kommt (§383) das Lebenszeichen der Seite: Es verlängert, öffnet
//     nichts und steht in keinem Protokoll.
//   - Offen ist nur der Browser, an dem die PIN eingetippt wurde.
//   - Fünf Minuten, verlängert durch Benutzen, nicht durch stilles Nachsehen.
//   - Falsche PINs: fünf, dann Pause; fünfzehn in Folge, dann ist sie weg —
//     und unter zwanzig gleichzeitigen Versuchen bleibt es bei fünf.
//   - Der tägliche Lauf räumt PINs ohne aktive Person und ausgeschaltete
//     Geräte weg, die das Protokoll nicht mehr nennt.
//
// WAS HIER NICHT BEWIESEN IST
// Die Seite des Tablets gibt es noch nicht (§383) — geprüft ist, was der
// Server antwortet, nicht, was ein Mensch am Tablet sieht. Dass die PIN mit
// den Daten einer Beschäftigten gelöscht wird und in ihrer Auskunft steht,
// halten Wächter am Quelltext fest (`kita-gruppengeraet.test.ts`), nicht
// diese Prüfung.
//
// Die Prüfung stellt ihre Ausgangslage selbst her (zwei Häuser, Gruppen,
// Konten, Kinder), räumt am Ende alles weg und ändert die Edition der beiden
// Kita-Kunden — nie gleichzeitig mit einer anderen Kita-Prüfung laufen lassen.
// Sie erzeugt absichtlich falsche Codes; die Zeilen dazu (Tabelle
// `Anmeldeversuch`, je Verbindung) räumt sie selbst wieder weg.

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { BASIS, pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const C = 'seed-kunde-kita'
const H1 = 'au-pruef-haus', H2 = 'au-pruef-haus2'
const G1 = 'au-pruef-gruppe', G2 = 'au-pruef-gruppe2', G3 = 'au-pruef-gruppe3', G9 = 'au-pruef-gruppe9'
const GRUPPEN = [G1, G2, G3, G9]
const F1 = 'au-pruef-kraft1', F2 = 'au-pruef-kraft2', F3 = 'au-pruef-kraft3', F4 = 'au-pruef-kraft4'
const KRAEFTE = [F1, F2, F3, F4]
const MARKE = 'au-pruefung'
const NACHNAME = 'Tabletkind'
const MAIL = {
  leitung: 'au-leitung@pruefung.test', leitung2: 'au-leitung2@pruefung.test',
  f1: 'au-f1@pruefung.test', f2: 'au-f2@pruefung.test', f3: 'au-f3@pruefung.test', f4: 'au-f4@pruefung.test',
}
const KENNWORT = 'Test1234!'
const KOPF = 'x-kita-geraet'
const KEKS = 'okun_geraet', OFFEN = 'okun_geraet_offen'
const PIN1 = '2580', PIN2 = '4711', PIN3 = '8642', PIN4 = '9753'
/** §385 Der Anlass, mit dem diese Prüfung das Zugriffsprotokoll öffnet — an ihm erkennt sie ihre eigene Spur wieder. */
const ANLASS = 'au-pruefung: das Gruppengerät im Zugriffsprotokoll'
/** Eine Kennung, zu der es kein Gerät gibt. */
const GERAET_FORT = 'au-pruefung-geraet-fort'

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const zeig = antwort => `HTTP ${antwort.status} ${JSON.stringify(antwort.body).slice(0, 260)}`
const felder = o => Object.keys(o ?? {}).sort().join(',')
const inMinuten = n => new Date(Date.now() + n * 60_000)
const ungefaehr = (iso, minuten, spiel = 20_000) => Math.abs(Date.parse(iso) - (Date.now() + minuten * 60_000)) < spiel

/** Ein Aufruf, wie ihn die Seite des Tablets schickt: mit dem Kopf und den Keksen, die hier von Hand geführt werden. */
async function tablet(pfad, { kekse = [], methode = 'GET', daten, kopf = '1' } = {}) {
  const r = await fetch(`${BASIS}${pfad}`, {
    method: methode,
    headers: {
      ...(kekse.filter(Boolean).length ? { cookie: kekse.filter(Boolean).join('; ') } : {}),
      ...(kopf === null ? {} : { [KOPF]: kopf }),
      'Content-Type': 'application/json',
    },
    body: daten === undefined ? undefined : JSON.stringify(daten),
  })
  return { status: r.status, body: await r.json().catch(() => ({})), gesetzt: r.headers.getSetCookie() }
}
const keksAus = (gesetzt, name) => gesetzt.map(c => c.split(';')[0]).find(c => c.startsWith(`${name}=`)) ?? null
const roh = (gesetzt, name) => gesetzt.find(c => c.startsWith(`${name}=`)) ?? ''
const koppeln = (code, mehr = {}) => tablet('/api/geraet/koppeln', { methode: 'POST', daten: { code }, ...mehr })
const zeile = id => prisma.kitaGeraet.findUnique({ where: { id } })
const pinVon = employeeId => prisma.kitaPin.findUnique({ where: { employeeId } })
const zugriffe = (geraetId, mehr = {}) => prisma.kitaZugriff.findMany({ where: { geraetId, ...mehr }, orderBy: [{ am: 'asc' }, { id: 'asc' }] })

// Die Kennung dieser Verbindung in der Tabelle der Fehlversuche — steht erst nach dem ersten falschen Code fest.
let ADRESSE = null
const versucheWeg = async () => {
  if (ADRESSE) await prisma.anmeldeversuch.deleteMany({ where: { art: 'adresse', kennung: ADRESSE } })
}

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { OR: [{ locationId: { in: [H1, H2] } }, { customerId: A, nachname: NACHNAME }] }, select: { id: true },
  })).map(k => k.id)
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaGeraet.deleteMany({ where: { OR: [{ locationId: { in: [H1, H2] } }, { bezeichnung: { startsWith: MARKE } }] } })
  await prisma.kitaPin.deleteMany({ where: { employeeId: { in: KRAEFTE } } })
  for (const modell of ['kindVorfallNachtrag', 'kindVorfall', 'kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { OR: [{ unitId: { in: GRUPPEN } }, { userId: { in: konten } }] } })
  for (const modell of ['kitaGruppenbestaetigung', 'kitaTagesbelegung', 'kitaBesetzungstag', 'kitaStandort']) {
    await prisma[modell].deleteMany({ where: { locationId: { in: [H1, H2] } } })
  }
  await prisma.planningUnit.deleteMany({ where: { id: { in: GRUPPEN } } })
  await prisma.auditLog.deleteMany({ where: { OR: [{ userId: { in: konten } }, { entityType: { in: ['KitaGeraet', 'KitaPin'] }, customerId: A }] } })
  // §385 Der Träger ist ein Konto der Musterdaten und bleibt — seine Spur aus Abschnitt 6 nicht.
  await prisma.auditLog.deleteMany({ where: { entityType: 'KitaZugriffsprotokoll', customerId: A, details: { path: ['grund'], equals: ANLASS } } })
  await prisma.kitaZugriff.deleteMany({ where: { geraetId: GERAET_FORT } })
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
  await versucheWeg()
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: { in: KRAEFTE } } })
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

// ── Eigene Ausgangslage ─────────────────────────────────────────────────────
await wegraeumen()
await prisma.customer.updateMany({ where: { id: { in: [A, C] } }, data: { kitaEdition: false } })
const hash = await bcrypt.hash(KENNWORT, 4)
for (const [id, name] of [[H1, 'Prüfhaus Tablet'], [H2, 'Prüfhaus Nebenan']]) {
  await prisma.location.create({ data: { id, customerId: A, name, address: 'Prüfweg 22', city: 'Berlin', state: 'BE', adminId: MARKE } })
}
for (const [id, locationId, name] of [[G1, H1, 'Tabletgruppe Igel'], [G2, H1, 'Tabletgruppe Fuchs'], [G3, H2, 'Tabletgruppe Nebenan']]) {
  await prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder: 1 } })
}
for (const [id, name, locationId] of [[F1, 'Greta Fachkraft', H1], [F2, 'Hakan Zweitkraft', H1], [F3, 'Ines Fremdhaus', H2], [F4, 'Jule Ehemalig', H1]]) {
  await prisma.employee.create({
    data: { id, name, email: `${id}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId, customerId: A },
  })
}
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Tablet Leitung', 'admin', { locationId: H1 })
await konto(MAIL.leitung2, 'Tablet Leitung Nebenan', 'admin', { locationId: H2 })
const uF1 = await konto(MAIL.f1, 'Greta Fachkraft', 'employee', { employeeId: F1, locationId: H1 })
const uF2 = await konto(MAIL.f2, 'Hakan Zweitkraft', 'employee', { employeeId: F2, locationId: H1 })
await konto(MAIL.f3, 'Ines Fremdhaus', 'employee', { employeeId: F3, locationId: H2 })
await konto(MAIL.f4, 'Jule Ehemalig', 'employee', { employeeId: F4, locationId: H1 })

const okun = await login('okun@okun.de')
const traeger = await login('gf@kita-regenbogen.de')
const leitung = await login(MAIL.leitung)
const leitung2 = await login(MAIL.leitung2)
const f1 = await login(MAIL.f1), f2 = await login(MAIL.f2), f3 = await login(MAIL.f3), f4 = await login(MAIL.f4)
const schalte = (customerId, aktiv) => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId, aktiv })
for (const kunde of [A, C]) await schalte(kunde, true)

const anlegen = (sitzung, unitId, bezeichnung) => sende(sitzung, '/api/kita/geraete', 'POST', { unitId, bezeichnung })
/** Ein Gerät anlegen und koppeln — für Abschnitte, die ein fertiges Tablet brauchen. */
async function fertigesTablet(name, unitId = G1, sitzung = leitung) {
  const a = await anlegen(sitzung, unitId, `${MARKE} ${name}`)
  const k = a.status === 201 ? await koppeln(a.body.code) : null
  const keks = k ? keksAus(k.gesetzt, KEKS) : null
  if (!keks) throw new Error(`Das Tablet „${name}" ließ sich nicht einrichten: ${zeig(a)} ${k ? zeig(k) : ''}`)
  return { id: a.body.geraet.id, keks }
}
const pinSetzen = (sitzung, pin) => sende(sitzung, '/api/kita/pin', 'PUT', { pin })
const entsperren = (t, employeeId, pin, mehr = {}) =>
  tablet('/api/geraet/entsperren', { kekse: [t.keks], methode: 'POST', daten: { employeeId, pin }, ...mehr })
/** Entsperren und die Marke merken. */
async function offenMit(t, employeeId, pin) {
  const r = await entsperren(t, employeeId, pin)
  const marke = keksAus(r.gesetzt, OFFEN)
  if (r.status !== 200 || !marke) throw new Error(`Entsperren mit der richtigen PIN ging nicht: ${zeig(r)}`)
  return marke
}

let r
console.log('=== 0. Ausgangslage ===')
const start = new Date()
r = await koppeln('ZZZZ-ZZZZ')
check('Ein erfundener Code wird abgewiesen (403 CODE_FALSCH)', r.status === 403 && r.body.code === 'CODE_FALSCH', zeig(r))
ADRESSE = (await prisma.anmeldeversuch.findFirst({ where: { art: 'adresse', createdAt: { gte: start } }, orderBy: { createdAt: 'desc' } }))?.kennung ?? null
check('… und steht als Fehlversuch dieser Verbindung da', !!ADRESSE)
await versucheWeg()

const uebersicht0 = await hole(leitung, '/api/kita/uebersicht')
const heute = uebersicht0.body.tag
check('Die Edition ist an, der Server nennt den Tag des Betriebs', /^\d{4}-\d{2}-\d{2}$/.test(heute ?? ''), `${heute}`)
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in diese Prüfung', await tageslaufAbwarten(prisma, A, heute))

const AB = tagPlus(heute, -400)
const kind = async (vorname, unitId) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname: NACHNAME, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k.id
}
// Anni und Bodo gehören zur Gruppe des Geräts, Cleo zur Gruppe nebenan im selben Haus.
const anni = await kind('Anni', G1), bodo = await kind('Bodo', G1), cleo = await kind('Cleo', G2)

// ══ 1. Die Leitung legt ein Gerät an ════════════════════════════════════════
console.log('\n=== 1. Die Leitung legt ein Gerät an ===')
let erstes, code1
{
  r = await anlegen(f1, G1, `${MARKE} Fachkraft`)
  check('Eine Fachkraft kann kein Gerät anlegen (403)', r.status === 403, zeig(r))
  r = await anlegen(leitung2, G1, `${MARKE} Fremd`)
  check('Die Leitung des Nachbarhauses kann für diese Gruppe keines anlegen (404)', r.status === 404, zeig(r))
  r = await anlegen(leitung, G1, ' ')
  check('Ohne Namen geht es nicht (400)', r.status === 400, zeig(r))
  r = await anlegen(leitung, G1, 'x'.repeat(61))
  check('Ein Name mit 61 Zeichen ist zu lang (400)', r.status === 400, zeig(r))
  check('(Ausgangslage) Bis hierher ist nichts angelegt', await prisma.kitaGeraet.count({ where: { locationId: { in: [H1, H2] } } }) === 0)

  r = await anlegen(leitung, G1, `${MARKE}  Tablet   Igel `)
  erstes = r.body.geraet
  code1 = r.body.code
  check('Die Leitung legt ein Gerät an (201) — der Name kommt aufgeräumt zurück', r.status === 201 && erstes?.bezeichnung === `${MARKE} Tablet Igel`, zeig(r))
  check('Der Code steht in der Antwort: zwei Vierergruppen aus dem Alphabet ohne I, O, 0 und 1', /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(code1 ?? ''), `${code1}`)
  check('Das Gerät wartet auf sein Tablet — mit der Gruppe beim Namen und einer Frist von einer Viertelstunde',
    erstes?.zustand === 'wartet' && erstes.gruppe === 'Tabletgruppe Igel' && erstes.unitId === G1 && erstes.locationId === H1
    && ungefaehr(erstes.codeBis, 15) && r.body.codeMinuten === 15, zeig(r))
  check('Was die Leitung sieht, hat genau diese Felder — kein Abdruck, kein Siegel',
    felder(erstes) === 'bezeichnung,codeBis,entsperrt,gekoppeltAm,gruppe,id,locationId,unitId,zuletztAm,zustand', felder(erstes))

  const z = await zeile(erstes.id)
  const blank = (code1 ?? '').replace('-', '')
  check('In der Datenbank steht ein Siegel des Codes — nicht der Code',
    /^[0-9a-f]{64}$/.test(z?.codeHash ?? '') && !JSON.stringify(z).includes(blank) && z.geheimnisHash === null, `${z?.codeHash}`)

  r = await hole(leitung, '/api/kita/geraete')
  check('Die Liste der Leitung nennt das Gerät — und den Code NICHT noch einmal',
    r.status === 200 && r.body.geraete?.length === 1 && r.body.geraete[0].id === erstes.id && r.body.geraete[0].zustand === 'wartet'
    && !JSON.stringify(r.body).includes(blank) && !JSON.stringify(r.body).includes(code1), zeig(r))
  check('Sie nennt die Gruppen des Hauses zur Auswahl — die des Nachbarhauses nicht',
    r.body.gruppen?.map(g => g.id).sort().join() === [G1, G2].sort().join(), JSON.stringify(r.body.gruppen))
  // §385 Die Seite der Leitung schreibt zu jedem Gerät, in welchem Haus es steht.
  check('… und ihr Haus beim Namen — das Nachbarhaus nicht (§385)',
    JSON.stringify(r.body.standorte) === JSON.stringify([{ id: H1, name: 'Prüfhaus Tablet' }]), JSON.stringify(r.body.standorte))
  check('Mehr als Geräte, PINs, Gruppen, Häuser und die Frist steht in der Antwort nicht',
    felder(r.body) === 'codeMinuten,fachkraefte,geraete,gruppen,standorte', felder(r.body))
  r = await hole(leitung2, '/api/kita/geraete')
  check('Die Leitung des Nachbarhauses sieht es nicht', r.status === 200 && r.body.geraete?.length === 0, zeig(r))
  check('… und liest als Haus nur ihr eigenes', JSON.stringify(r.body.standorte) === JSON.stringify([{ id: H2, name: 'Prüfhaus Nebenan' }]), JSON.stringify(r.body.standorte))
  r = await hole(f1, '/api/kita/geraete')
  check('Eine Fachkraft bekommt die Liste nicht (403)', r.status === 403, zeig(r))

  const spur = await prisma.auditLog.findMany({ where: { userId: uLeitung.id, entityType: 'KitaGeraet', action: 'create' } })
  check('Das Anlegen steht im Protokoll — ohne den Code', spur.length === 1 && spur[0].entityId === erstes.id && !JSON.stringify(spur).includes(blank), JSON.stringify(spur).slice(0, 200))
}

// ══ 2. Koppeln ══════════════════════════════════════════════════════════════
console.log('\n=== 2. Das Tablet löst den Code ein ===')
let t1
{
  r = await koppeln(code1, { kopf: null })
  check('Ohne den Kopf der Geräteseite wird nicht gekoppelt (400) — und kein Keks gesetzt', r.status === 400 && r.gesetzt.length === 0, zeig(r))
  r = await koppeln('ABCD-EFGH')
  check('Ein falscher Code: 403 CODE_FALSCH, kein Keks', r.status === 403 && r.body.code === 'CODE_FALSCH' && r.gesetzt.length === 0, zeig(r))
  const falsch = r.body.error
  r = await koppeln('kurz')
  check('Was gar kein Code sein kann, bekommt dieselbe Antwort', r.status === 403 && r.body.code === 'CODE_FALSCH' && r.body.error === falsch, zeig(r))
  check('Nach alledem wartet das Gerät noch — der Code ist nicht verbraucht', (await zeile(erstes.id)).codeHash !== null)

  // So, wie man ihn abtippt: klein und ohne Strich.
  r = await koppeln(code1.toLowerCase().replace('-', ''))
  const keks = keksAus(r.gesetzt, KEKS)
  t1 = { id: erstes.id, keks }
  check('Der richtige Code koppelt (200) und setzt den Keks des Geräts', r.status === 200 && !!keks, zeig(r))
  const kopfzeile = roh(r.gesetzt, KEKS)
  check('Der Keks ist für Skripte unsichtbar, geht an keine fremde Seite und hält ein Jahr',
    /HttpOnly/i.test(kopfzeile) && /SameSite=strict/i.test(kopfzeile) && /Max-Age=31536000/i.test(kopfzeile) && /Path=\//i.test(kopfzeile), kopfzeile)
  check('In der Antwort steht das Geheimnis nicht — nur im Keks', felder(r.body) === 'ok', felder(r.body))
  const z = await zeile(erstes.id)
  const geheimnis = (keks ?? '=').split('=')[1]
  check('In der Datenbank steht ein Abdruck des Geheimnisses — nicht das Geheimnis; der Code ist weg',
    /^[0-9a-f]{64}$/.test(z.geheimnisHash ?? '') && !JSON.stringify(z).includes(geheimnis) && z.codeHash === null && z.codeBis === null && z.gekoppeltAm !== null, JSON.stringify(z).slice(0, 200))

  r = await koppeln(code1)
  check('Derselbe Code ein zweites Mal: abgewiesen wie ein falscher', r.status === 403 && r.body.code === 'CODE_FALSCH' && r.body.error === falsch, zeig(r))
  check('Und das erste Tablet bleibt gekoppelt', (await zeile(erstes.id)).geheimnisHash === z.geheimnisHash)

  r = await hole(leitung, '/api/kita/geraete')
  check('Die Leitung sieht: gekoppelt', r.body.geraete?.find(g => g.id === erstes.id)?.zustand === 'gekoppelt' && r.body.geraete[0].gekoppeltAm !== null, zeig(r))

  // Ein abgelaufener Code.
  const a2 = await anlegen(leitung, G1, `${MARKE} Abgelaufen`)
  await prisma.kitaGeraet.update({ where: { id: a2.body.geraet.id }, data: { codeBis: new Date(Date.now() - 1000) } })
  r = await koppeln(a2.body.code)
  check('Ein Code, dessen Frist seit einer Sekunde um ist: abgewiesen', r.status === 403 && r.body.code === 'CODE_FALSCH', zeig(r))
  r = await hole(leitung, '/api/kita/geraete')
  check('Die Leitung sieht an diesem Gerät: weder gekoppelt noch ein gültiger Code', r.body.geraete?.find(g => g.id === a2.body.geraet.id)?.zustand === 'offen', zeig(r))
  await prisma.kitaGeraet.update({ where: { id: a2.body.geraet.id }, data: { codeBis: inMinuten(10) } })
  r = await koppeln(a2.body.code)
  check('GEGENPROBE: Derselbe Code mit laufender Frist koppelt', r.status === 200 && !!keksAus(r.gesetzt, KEKS), zeig(r))

  // Zwei Tablets, derselbe Code, derselbe Augenblick.
  const a3 = await anlegen(leitung, G1, `${MARKE} Zwei auf einmal`)
  const beide = await Promise.all([koppeln(a3.body.code), koppeln(a3.body.code)])
  check('Zwei Tablets lösen denselben Code gleichzeitig ein: genau eines gewinnt',
    beide.map(x => x.status).sort().join() === '200,403' && beide.filter(x => keksAus(x.gesetzt, KEKS)).length === 1, beide.map(zeig).join(' | '))
}

// ══ 3. Gekoppelt, aber gesperrt ═════════════════════════════════════════════
console.log('\n=== 3. Das gekoppelte Gerät ist gesperrt ===')
{
  r = await tablet('/api/geraet', { kekse: [t1.keks] })
  check('Das Gerät weiß, wer es ist: Name, Gruppe, Haus — und dass niemand entsperrt hat',
    r.status === 200 && r.body.bezeichnung === `${MARKE} Tablet Igel` && r.body.gruppe === 'Tabletgruppe Igel' && r.body.haus === 'Prüfhaus Tablet'
    && r.body.entsperrt === false && r.body.entsperrtVon === null && r.body.entsperrtBis === null, zeig(r))
  check('Noch hat niemand eine PIN — die Liste der Namen ist leer', Array.isArray(r.body.fachkraefte) && r.body.fachkraefte.length === 0, JSON.stringify(r.body.fachkraefte))
  // §383: Die Seite rechnet die Frist aus der Uhr des SERVERS — die eines Tablets kann um Minuten falsch gehen.
  check('Die Auskunft nennt die Uhrzeit des Servers (`jetzt`)', typeof r.body.jetzt === 'string' && ungefaehr(r.body.jetzt, 0), String(r.body.jetzt))
  check('Mehr steht nicht drin: kein Kind, keine Zahl von Kindern',
    felder(r.body) === 'bezeichnung,entsperrt,entsperrtBis,entsperrtVon,fachkraefte,gruppe,haus,jetzt,minuten,pin'
    && !JSON.stringify(r.body).includes(NACHNAME) && !JSON.stringify(r.body).includes(anni), felder(r.body))

  r = await tablet('/api/geraet', { kekse: [t1.keks], kopf: null })
  check('Derselbe Keks OHNE den Kopf der Geräteseite: unbekannt (401)', r.status === 401 && r.body.code === 'GERAET_UNBEKANNT', zeig(r))
  r = await tablet('/api/geraet')
  check('Der Kopf ohne Keks: unbekannt (401)', r.status === 401 && r.body.code === 'GERAET_UNBEKANNT', zeig(r))
  r = await tablet('/api/geraet', { kekse: [`${KEKS}=${'x'.repeat(43)}`] })
  check('Ein erfundener Keks: unbekannt (401)', r.status === 401 && r.body.code === 'GERAET_UNBEKANNT', zeig(r))

  r = await tablet('/api/kita/gruppe', { kekse: [t1.keks] })
  check('Die Liste der Gruppe: gesperrt (423 GERAET_GESPERRT) — kein Kind in der Antwort',
    r.status === 423 && r.body.code === 'GERAET_GESPERRT' && !JSON.stringify(r.body).includes(anni), zeig(r))
  r = await tablet('/api/kita/uebersicht', { kekse: [t1.keks] })
  check('Ein Weg, der nicht auf der Liste steht: zu (403 GERAET_WEG_ZU) — auch am gesperrten Gerät', r.status === 403 && r.body.code === 'GERAET_WEG_ZU', zeig(r))
  check('Im Zugriffsprotokoll steht zu diesem Gerät nichts', (await zugriffe(t1.id)).length === 0)

  // Die Anmeldung eines Menschen im selben Browser.
  r = await hole(leitung, '/api/kita/uebersicht')
  check('(Ausgangslage) Die Leitung öffnet mit ihrer eigenen Anmeldung die Übersicht (200)', r.status === 200, zeig(r))
  r = await tablet('/api/kita/uebersicht', { kekse: [t1.keks, leitung] })
  check('Liegt ihre Anmeldung NEBEN dem Keks des Geräts, zählt mit dem Kopf nur das Gerät: Übersicht zu (403 GERAET_WEG_ZU)', r.status === 403 && r.body.code === 'GERAET_WEG_ZU', zeig(r))
  r = await tablet(`/api/kita/gruppe?unitId=${G1}`, { kekse: [t1.keks, leitung] })
  check('… und die Liste bleibt gesperrt (423), obwohl die Leitung sie öffnen dürfte', r.status === 423 && r.body.code === 'GERAET_GESPERRT', zeig(r))
  r = await tablet('/api/kita/uebersicht', { kekse: [leitung] })
  check('Der Kopf mit NUR der Anmeldung der Leitung: kein Gerät, also nichts (401) — kein zweiter Versuch mit der Sitzung', r.status === 401 && r.body.code === 'GERAET_UNBEKANNT', zeig(r))
}

// ══ 4. Die PIN ══════════════════════════════════════════════════════════════
console.log('\n=== 4. Die PIN festlegen ===')
{
  r = await hole(f1, '/api/kita/pin')
  check('Die Fachkraft hat noch keine PIN', r.status === 200 && r.body.moeglich === true && r.body.gesetzt === false && r.body.min === 4 && r.body.max === 6, zeig(r))
  // §385 Davon hängt ab, ob ihr die Karte für die eigene PIN gezeigt wird.
  check('Sie liest, dass in ihrem Haus ein Gerät steht (§385)',
    r.body.geraetImHaus === true && await prisma.kitaGeraet.count({ where: { locationId: H1, aktiv: true } }) > 0, zeig(r))
  check('Die Auskunft hat genau diese Felder — wie viele Geräte es sind und wo sie stehen, steht nicht darin',
    felder(r.body) === 'geraetImHaus,gesetzt,gesetztAm,max,min,moeglich,pauseBis', felder(r.body))
  r = await hole(f3, '/api/kita/pin')
  check('GEGENPROBE: Die Kollegin im Nachbarhaus liest „kein Gerät" — das Gerät nebenan zählt für ihr Haus nicht',
    r.status === 200 && r.body.moeglich === true && r.body.geraetImHaus === false
    && await prisma.kitaGeraet.count({ where: { locationId: H2 } }) === 0, zeig(r))
  {
    const a = await anlegen(leitung2, G3, `${MARKE} Nebenan`)
    r = await hole(f3, '/api/kita/pin')
    check('Legt ihre Leitung eines an, liest sie „ein Gerät im Haus" — schon bevor ein Tablet verbunden ist',
      a.status === 201 && a.body.geraet?.zustand === 'wartet' && r.body.geraetImHaus === true, zeig(r))
    await sende(leitung2, `/api/kita/geraete/${a.body.geraet?.id}`, 'DELETE')
    r = await hole(f3, '/api/kita/pin')
    check('Ausgeschaltet zählt es nicht mehr', (await zeile(a.body.geraet?.id ?? '-'))?.aktiv === false && r.body.geraetImHaus === false, zeig(r))
    // Was dieser Block angelegt hat, räumt er selbst weg: Abschnitt 12 zählt, was der tägliche Lauf löscht.
    await prisma.kitaGeraet.deleteMany({ where: { locationId: H2 } })
    await prisma.auditLog.deleteMany({ where: { entityType: 'KitaGeraet', entityId: a.body.geraet?.id ?? '-' } })
  }
  for (const [pin, warum] of [['1234', 'eine Reihe'], ['7777', 'lauter gleiche Ziffern'], ['258', 'zu kurz'], ['2580147', 'zu lang'], ['25a0', 'ein Buchstabe']]) {
    r = await pinSetzen(f1, pin)
    check(`„${pin}" wird nicht angenommen (${warum}) — 400`, r.status === 400 && typeof r.body.error === 'string', zeig(r))
  }
  check('(Ausgangslage) Nach fünf Ablehnungen steht keine PIN da', await pinVon(F1) === null)

  r = await pinSetzen(f1, PIN1)
  check('Eine brauchbare PIN wird angenommen (200)', r.status === 200 && r.body.gesetzt === true && r.body.pauseBis === null, zeig(r))
  check('Die Antwort nennt weder die PIN noch ihr Siegel', felder(r.body) === 'gesetzt,gesetztAm,ok,pauseBis', felder(r.body))
  const p = await pinVon(F1)
  check('In der Datenbank steht ein Siegel — 64 Zeichen, nicht die PIN', /^[0-9a-f]{64}$/.test(p?.pinHash ?? '') && p.pinHash !== PIN1 && p.fehlversuche === 0 && p.customerId === A, `${p?.pinHash}`)
  const spur = await prisma.auditLog.findMany({ where: { userId: uF1.id, entityType: 'KitaPin' } })
  check('Im Protokoll steht, DASS eine PIN gesetzt wurde — nicht welche', spur.length === 1 && spur[0].entityId === F1 && !JSON.stringify(spur).includes(PIN1), JSON.stringify(spur).slice(0, 200))

  r = await pinSetzen(f2, PIN1)
  check('Die Kollegin wählt dieselbe PIN — ihr Siegel ist ein anderes', r.status === 200 && (await pinVon(F2)).pinHash !== p.pinHash)

  r = await hole(leitung, '/api/kita/pin')
  check('Die Leitung ohne Mitarbeiter-Zuordnung: keine PIN möglich', r.status === 200 && r.body.moeglich === false, zeig(r))
  check('… ihre Auskunft hat dieselben Felder wie die einer Fachkraft',
    felder(r.body) === 'geraetImHaus,gesetzt,gesetztAm,max,min,moeglich,pauseBis' && r.body.geraetImHaus === false, felder(r.body))
  r = await pinSetzen(leitung, PIN1)
  check('… und festlegen kann sie keine (403)', r.status === 403, zeig(r))

  // Wer auf dem gesperrten Bildschirm steht.
  await pinSetzen(f3, PIN3)
  await pinSetzen(f4, PIN4)
  await prisma.employee.update({ where: { id: F4 }, data: { active: false } })
  r = await tablet('/api/geraet', { kekse: [t1.keks] })
  // Der engere Check steht vorn: Wer hier NICHT stehen darf. Der zweite vergleicht die ganze Liste.
  check('Auf dem gesperrten Bildschirm steht nicht die Kollegin aus dem Nachbarhaus, nicht die Ausgeschiedene — obwohl beide eine PIN haben',
    !!(await pinVon(F3)) && !!(await pinVon(F4)) && !JSON.stringify(r.body).includes(F3) && !JSON.stringify(r.body).includes(F4), JSON.stringify(r.body.fachkraefte))
  check('Da stehen die beiden aus diesem Haus — abgekürzt, nach Namen sortiert',
    JSON.stringify(r.body.fachkraefte) === JSON.stringify([{ id: F1, name: 'Greta F.' }, { id: F2, name: 'Hakan Z.' }]), JSON.stringify(r.body.fachkraefte))

  r = await hole(leitung, '/api/kita/geraete')
  check('Die Leitung sieht, wer in ihrem Haus eine PIN hat — die PIN selbst nicht',
    r.body.fachkraefte?.map(x => x.employeeId).sort().join() === [F1, F2, F4].sort().join()
    && felder(r.body.fachkraefte[0]) === 'employeeId,gesetztAm,locationId,name,pauseBis', JSON.stringify(r.body.fachkraefte))
}

// ══ 5. Entsperren: wer darf ═════════════════════════════════════════════════
console.log('\n=== 5. Entsperren ===')
let marke1
{
  r = await entsperren(t1, F1, '25')
  check('Was keine PIN sein kann, kostet keinen Versuch (400)', r.status === 400 && (await pinVon(F1)).fehlversuche === 0, zeig(r))
  r = await tablet('/api/geraet/entsperren', { methode: 'POST', daten: { employeeId: F1, pin: PIN1 } })
  check('Ohne Gerät gibt es nichts zu entsperren (401) — die richtige PIN allein öffnet nichts', r.status === 401 && r.body.code === 'GERAET_UNBEKANNT', zeig(r))

  r = await entsperren(t1, F3, PIN3)
  check('Die Kollegin aus dem Nachbarhaus mit IHRER richtigen PIN: 403, ohne Zählung', r.status === 403 && r.body.code === 'PIN_FALSCH' && r.body.uebrig === null && (await pinVon(F3)).fehlversuche === 0, zeig(r))
  r = await entsperren(t1, F3, '0000')
  check('… und auch eine falsche zählt bei ihr nicht: Von diesem Haus aus tippt niemand ihre PIN in die Pause', r.status === 403 && r.body.uebrig === null && (await pinVon(F3)).fehlversuche === 0, zeig(r))
  r = await entsperren(t1, F4, PIN4)
  check('Die Ausgeschiedene mit ihrer richtigen PIN: 403', r.status === 403 && r.body.code === 'PIN_FALSCH' && r.body.uebrig === null, zeig(r))
  r = await entsperren(t1, 'gibt-es-nicht', PIN1)
  check('Eine Kennung, die es nicht gibt: dieselbe Antwort', r.status === 403 && r.body.code === 'PIN_FALSCH' && r.body.uebrig === null, zeig(r))
  check('(Ausgangslage) Nach alledem ist das Gerät zu', (await zeile(t1.id)).entsperrtVon === null)

  r = await entsperren(t1, F1, '1397')
  check('Die falsche PIN: 403 PIN_FALSCH — „noch 4 Versuche"', r.status === 403 && r.body.code === 'PIN_FALSCH' && r.body.uebrig === 4 && /Noch 4 Versuche/.test(r.body.error ?? ''), zeig(r))
  check('Gezählt ist: eins — und das Gerät ist zu', (await pinVon(F1)).fehlversuche === 1 && (await zeile(t1.id)).entsperrtVon === null)

  r = await entsperren(t1, F1, PIN1)
  marke1 = keksAus(r.gesetzt, OFFEN)
  check('Die richtige PIN öffnet (200): abgekürzter Name, fünf Minuten', r.status === 200 && r.body.name === 'Greta F.' && ungefaehr(r.body.bis, 5), zeig(r))
  check('Die Fachkraft erfährt, dass unter ihrem Namen einmal falsch getippt wurde', r.body.fehlversucheZuvor === 1, zeig(r))
  const kopfzeile = roh(r.gesetzt, OFFEN)
  check('Der Browser bekommt die Marke des Entsperrens — für Skripte unsichtbar, an keine fremde Seite', !!marke1 && /HttpOnly/i.test(kopfzeile) && /SameSite=strict/i.test(kopfzeile), kopfzeile)
  check('Der Keks des Geräts wird dabei erneuert — derselbe Wert, wieder ein Jahr', keksAus(r.gesetzt, KEKS) === t1.keks && /Max-Age=31536000/i.test(roh(r.gesetzt, KEKS)), roh(r.gesetzt, KEKS).slice(0, 60))
  const z = await zeile(t1.id)
  // Ein eigener Check: Vorher stand die Zählung als Nebenbedingung im nächsten — dessen Name sagt davon nichts, und
  // die Gegenprobe „die richtige PIN setzt die Zählung nicht zurück" (D164) wurde dort rot statt an ihrer Stelle.
  check('Mit der richtigen PIN beginnt die Zählung von vorn: null Fehlversuche', (await pinVon(F1)).fehlversuche === 0, `${(await pinVon(F1)).fehlversuche}`)
  check('An der Zeile steht, wer entsperrt hat — und von der Marke nur der Abdruck',
    z.entsperrtVon === F1 && /^[0-9a-f]{64}$/.test(z.entsperrtHash ?? '') && !JSON.stringify(z).includes(marke1.split('=')[1]), JSON.stringify(z).slice(0, 200))

  r = await tablet('/api/geraet', { kekse: [t1.keks, marke1] })
  check('Das Gerät sagt jetzt: entsperrt von Greta F.', r.body.entsperrt === true && r.body.entsperrtVon === 'Greta F.' && ungefaehr(r.body.entsperrtBis, 5), zeig(r))
}

// ══ 6. Entsperrt: sieben Wege, eine Gruppe ══════════════════════════════════
console.log('\n=== 6. Das entsperrte Gerät ===')
{
  const offen = { kekse: [t1.keks, marke1] }
  r = await hole(f1, '/api/kita/gruppe')
  check('(Ausgangslage) Mit ihrer EIGENEN Anmeldung öffnet die Fachkraft heute keine Liste — sie hat keinen Dienst', r.status === 403 && typeof r.body.grund === 'string', zeig(r))

  r = await tablet('/api/kita/gruppe', offen)
  check('Am Gerät geht die Liste auf (200): die Gruppe des GERÄTS', r.status === 200 && r.body.gruppe?.id === G1 && r.body.weg === 'geraet', zeig(r).slice(0, 200))
  const text = JSON.stringify(r.body)
  check('Mit ihren beiden Kindern — und ohne das Kind der Gruppe nebenan', text.includes(anni) && text.includes(bodo) && !text.includes(cleo))
  let spur = await zugriffe(t1.id)
  check('Im Protokoll: „Liste geöffnet", von der Fachkraft, an diesem Gerät, für diese Gruppe',
    spur.length === 1 && spur[0].art === 'liste' && spur[0].userId === uF1.id && spur[0].unitId === G1 && spur[0].customerId === A, JSON.stringify(spur))

  r = await tablet(`/api/kita/gruppe?unitId=${G2}&notausgang=1`, offen)
  check('Eine mitgeschickte andere Gruppe und der Notausgang ändern nichts: dieselbe Gruppe, derselbe Weg',
    r.status === 200 && r.body.gruppe?.id === G1 && r.body.weg === 'geraet' && !JSON.stringify(r.body).includes(cleo), zeig(r).slice(0, 160))
  spur = await zugriffe(t1.id)
  check('… und im Protokoll steht es als Liste, nicht als Notausgang', spur.length === 2 && spur[1].art === 'liste', JSON.stringify(spur.map(s => s.art)))

  r = await tablet('/api/kita/aufenthalt', { ...offen, methode: 'POST', daten: { kindId: anni, aktion: 'kommen' } })
  const da = await prisma.kindAufenthalt.findFirst({ where: { kindId: anni, datum: heute } })
  check('Ein Kind der Gruppe als gekommen eintragen: geht — unter dem Namen der Fachkraft', r.status < 300 && da?.kommenVon === uF1.id && da.kommenQuelle === 'fachkraft' && da.unitId === G1, zeig(r))
  r = await tablet('/api/kita/aufenthalt', { ...offen, methode: 'POST', daten: { kindId: cleo, aktion: 'kommen' } })
  check('Das Kind der Gruppe nebenan: 403 — und nichts ist eingetragen', r.status === 403 && r.body.grund === 'fremde_gruppe' && await prisma.kindAufenthalt.count({ where: { kindId: cleo } }) === 0, zeig(r))

  r = await tablet('/api/kita/abwesenheit', { ...offen, methode: 'POST', daten: { kindId: bodo, von: heute, bis: heute } })
  const abwesenheit = r.body.abwesenheit?.id
  check('Ein Kind abwesend melden: geht (201) — gemeldet von der Fachkraft', r.status === 201 && (await prisma.kindAbwesenheit.findUnique({ where: { id: abwesenheit ?? '-' } }))?.gemeldetVon === uF1.id, zeig(r))
  r = await tablet(`/api/kita/abwesenheit/${abwesenheit}`, { ...offen, methode: 'DELETE' })
  check('… und die Abwesenheit zurücknehmen: geht', r.status === 200 && await prisma.kindAbwesenheit.count({ where: { kindId: bodo } }) === 0, zeig(r))

  const liste = await tablet('/api/kita/gruppe', offen)
  r = await tablet('/api/kita/gruppe/bestaetigen', { ...offen, methode: 'POST', daten: { anwesend: liste.body.zahlen?.da } })
  const bestaetigt = await prisma.kitaGruppenbestaetigung.findMany({ where: { unitId: G1 } })
  check('Die Gruppe durchzählen und bestätigen: geht — ein Kind, bestätigt von der Fachkraft',
    r.status === 200 && liste.body.zahlen?.da === 1 && bestaetigt.length === 1 && bestaetigt[0].bestaetigtVon === uF1.id && bestaetigt[0].anwesend === 1, zeig(r))

  const vorKontakte = (await zugriffe(t1.id)).length
  r = await tablet(`/api/kita/kinder/${anni}/kontakte`, offen)
  spur = await zugriffe(t1.id, { art: 'kontakte' })
  check('Nachsehen, wer abholen darf: geht — und steht mit Kind und Gerät im Protokoll',
    r.status === 200 && spur.length === 1 && spur[0].kindId === anni && spur[0].userId === uF1.id, zeig(r).slice(0, 160))
  r = await tablet(`/api/kita/kinder/${cleo}/kontakte`, offen)
  check('Beim Kind der Gruppe nebenan: 403 — und keine Zeile mehr im Protokoll', r.status === 403 && r.body.grund === 'fremde_gruppe' && (await zugriffe(t1.id)).length === vorKontakte + 1, zeig(r))
  r = await tablet('/api/kita/gruppe/einwilligungen', offen)
  check('Nachsehen, wozu eingewilligt ist: geht — für die Gruppe des Geräts', r.status === 200 && r.body.gruppe?.id === G1, zeig(r))

  // §385 Was der Träger im Zugriffsprotokoll liest: an WELCHEM Gerät — und wo es keines war.
  {
    const ohneGeraet = () => prisma.kitaZugriff.count({ where: { kindId: anni, geraetId: null } })
    const vorher = await ohneGeraet()
    r = await hole(leitung, `/api/kita/kinder/${anni}/kontakte`)
    check('(Ausgangslage) Die Leitung liest dieselben Kontakte an ihrem eigenen Zugang — das steht OHNE Gerät im Protokoll',
      r.status === 200 && vorher === 0 && await ohneGeraet() === 1, `${zeig(r).slice(0, 120)} · vorher ${vorher}, jetzt ${await ohneGeraet()}`)
    // Eine Zeile, deren Gerät es nicht mehr gibt: Zwischen Protokoll und Gerät steht in der Datenbank keine Bindung.
    await prisma.kitaZugriff.create({ data: { customerId: A, userId: uF1.id, art: 'kontakte', unitId: G1, kindId: anni, geraetId: GERAET_FORT } })

    r = await hole(traeger, `/api/kita/zugriffe?grund=${encodeURIComponent(ANLASS)}&kindId=${anni}`)
    const z = r.body.zeilen ?? []
    const amTablet = z.filter(x => x.geraet === `${MARKE} Tablet Igel`)
    check('Das Protokoll des Trägers nennt das Gerät beim Namen, wo am Tablet geöffnet wurde — mit der Fachkraft, deren PIN es geöffnet hatte (§385)',
      r.status === 200 && amTablet.length === 1 && amTablet[0].wer === 'Greta Fachkraft' && amTablet[0].art === 'kontakte' && amTablet[0].gruppe === 'Tabletgruppe Igel', JSON.stringify(z))
    const amZugang = z.filter(x => x.wer === 'Tablet Leitung')
    check('GEGENPROBE: Wo die Leitung an ihrem eigenen Zugang gelesen hat, steht kein Gerät',
      amZugang.length === 1 && amZugang[0].geraet === null, JSON.stringify(amZugang))
    check('Ein Gerät, das es nicht mehr gibt, steht als solches da — die Zeile bleibt eine vom Tablet',
      z.filter(x => x.geraet === 'ein Gruppengerät, das es nicht mehr gibt').length === 1, JSON.stringify(z.map(x => x.geraet)))
    check('Eine Zeile hat genau diese Felder — die Kennung des Geräts steht nirgends in der Antwort',
      z.length === 3 && z.every(x => felder(x) === 'am,art,geraet,gruppe,mitKind,wer')
      && !JSON.stringify(r.body).includes(t1.id) && !JSON.stringify(r.body).includes(GERAET_FORT), JSON.stringify(z[0]))
    await prisma.kitaZugriff.deleteMany({ where: { geraetId: GERAET_FORT } })
  }

  console.log('  — was NICHT geht, obwohl entsperrt ist —')
  const siegelVorher = (await pinVon(F1)).pinHash
  for (const [was, pfad, methode, daten] of [
    ['die Übersicht der Leitung', '/api/kita/uebersicht', 'GET'],
    ['die Akte eines Kindes', `/api/kita/kinder/${anni}`, 'GET'],
    ['einen Kontakt anlegen', `/api/kita/kinder/${anni}/kontakte`, 'POST', { name: 'Oma' }],
    ['die Geräte verwalten', '/api/kita/geraete', 'GET'],
    ['ein Gerät anlegen', '/api/kita/geraete', 'POST', { unitId: G1, bezeichnung: `${MARKE} vom Tablet` }],
    ['die eigene PIN ändern', '/api/kita/pin', 'PUT', { pin: '9753' }],
    ['die eigene PIN löschen', '/api/kita/pin', 'DELETE'],
    ['das Gruppenbuch', '/api/kita/gruppenbuch', 'GET'],
  ]) {
    r = await tablet(pfad, { ...offen, methode, daten })
    check(`${was}: 403 GERAET_WEG_ZU`, r.status === 403 && r.body.code === 'GERAET_WEG_ZU', zeig(r))
  }
  check('Die PIN der Fachkraft ist dieselbe geblieben, und es gibt kein Gerät mehr als vorher',
    (await pinVon(F1))?.pinHash === siegelVorher && await prisma.kitaGeraet.count({ where: { bezeichnung: `${MARKE} vom Tablet` } }) === 0)

  console.log('  — §395 das Verbandbuch am Gerät —')
  {
    const vorfall = kindId => ({
      kindId, ort: 'Gruppenraum', hergang: 'Am Tisch gestoßen.', verletzung: 'Beule an der Stirn', ersteHilfe: 'Gekühlt',
      ersthelfer: 'Greta Fachkraft', arzt: false,
    })
    r = await tablet('/api/kita/vorfaelle', { ...offen, methode: 'POST', daten: vorfall(anni) })
    const vId = r.body.id
    const zeile = await prisma.kindVorfall.findUnique({ where: { id: vId ?? '' } })
    check('Am Gerät lässt sich ein Vorfall festhalten (201) — er steht bei der Gruppe des GERÄTS, und eingetragen hat, wer entsperrt hat',
      r.status === 201 && zeile?.unitId === G1 && zeile.kindId === anni && zeile.eingetragenVon === uF1.id, zeig(r))
    r = await tablet('/api/kita/vorfaelle', { ...offen, methode: 'POST', daten: vorfall(cleo) })
    check('Für das Kind der Gruppe nebenan nicht (403, fremde_gruppe)',
      r.status === 403 && r.body.grund === 'fremde_gruppe' && await prisma.kindVorfall.count({ where: { kindId: cleo } }) === 0, zeig(r))
    const spurVor = await prisma.kitaZugriff.count({ where: { geraetId: t1.id, art: 'vorfaelle' } })
    r = await tablet('/api/kita/vorfaelle', offen)
    check('Was heute im Verbandbuch der Gruppe steht, geht auf (200) — und im Zugriffsprotokoll steht, an welchem Gerät',
      r.status === 200 && r.body.gruppe?.id === G1 && (r.body.eintraege ?? []).some(e => e.id === vId && e.zurueckziehbar === true)
      && await prisma.kitaZugriff.count({ where: { geraetId: t1.id, art: 'vorfaelle' } }) === spurVor + 1, zeig(r).slice(0, 200))
    r = await tablet(`/api/kita/vorfaelle?kindId=${anni}`, offen)
    check('Alle Einträge EINES Kindes gibt es am Gerät nicht (403, nur_leitung)', r.status === 403 && r.body.grund === 'nur_leitung', zeig(r))
    r = await tablet(`/api/kita/vorfaelle?locationId=${t1.locationId}`, offen)
    check('§398 Das Verbandbuch des ganzen Hauses auch nicht (403, nur_leitung) — es kommt kein Eintrag mit',
      r.status === 403 && r.body.grund === 'nur_leitung' && !('eintraege' in r.body), zeig(r))
    r = await tablet(`/api/kita/vorfaelle/${vId}`, { ...offen, methode: 'POST', daten: { text: 'Am Tablet nachgetragen.' } })
    const nachgetragen = r.status === 201
    r = await tablet(`/api/kita/vorfaelle/${vId}/zurueckziehen`, { ...offen, methode: 'POST', daten: { grund: 'Nur zur Probe.' } })
    check('Nachtragen (201) und den eben geschriebenen Eintrag zurückziehen (200) gehen am Gerät',
      nachgetragen && r.status === 200 && (await prisma.kindVorfall.findUnique({ where: { id: vId ?? '' } }))?.zurueckgezogenAm instanceof Date, zeig(r))
    r = await tablet(`/api/kita/vorfaelle/${vId}`, { ...offen, methode: 'DELETE' })
    // 405 und nicht „Weg zu": Ein Löschen gibt es an dieser Adresse gar nicht — die Frage, ob das Gerät es dürfte, stellt sich nicht.
    check('Löschen gibt es auch am Gerät nicht (405) — der Eintrag steht noch da',
      r.status === 405 && await prisma.kindVorfall.count({ where: { id: vId ?? '' } }) === 1, zeig(r))
  }

  console.log('  — offen ist nur der Browser, an dem die PIN eingetippt wurde —')
  const vor = (await zugriffe(t1.id)).length
  r = await tablet('/api/kita/gruppe', { kekse: [t1.keks] })
  check('Derselbe Gerätekeks OHNE die Marke: gesperrt (423)', r.status === 423 && r.body.code === 'GERAET_GESPERRT', zeig(r))
  r = await tablet('/api/kita/gruppe', { kekse: [t1.keks, `${OFFEN}=${'y'.repeat(43)}`] })
  check('… und mit einer erfundenen Marke: gesperrt (423)', r.status === 423 && r.body.code === 'GERAET_GESPERRT', zeig(r))
  r = await tablet('/api/geraet', { kekse: [t1.keks] })
  check('Für diesen zweiten Browser sagt das Gerät: gesperrt — und nicht, wer gerade entsperrt hat', r.body.entsperrt === false && r.body.entsperrtVon === null, zeig(r))
  check('Im Protokoll kam dabei nichts dazu', (await zugriffe(t1.id)).length === vor)
  r = await tablet('/api/kita/gruppe', offen)
  check('GEGENPROBE: Mit der Marke geht die Liste weiter auf', r.status === 200 && (await zugriffe(t1.id)).length === vor + 1, zeig(r).slice(0, 120))
}

// ══ 7. Ablaufen, verlängern, sperren ════════════════════════════════════════
console.log('\n=== 7. Fünf Minuten — und wie sie enden ===')
{
  const t = await fertigesTablet('Ablauf')
  let marke = await offenMit(t, F1, PIN1)
  const bisIn = ms => prisma.kitaGeraet.update({ where: { id: t.id }, data: { entsperrtBis: new Date(Date.now() + ms) } })
  const rest = async () => (await zeile(t.id)).entsperrtBis.getTime() - Date.now()

  await bisIn(60_000)
  r = await tablet('/api/kita/gruppe', { kekse: [t.keks, marke], kopf: 'still' })
  check('Ein stilles Nachsehen bekommt die Liste (200) …', r.status === 200, zeig(r).slice(0, 120))
  check('… verlängert aber nichts: Es bleibt bei der einen Minute', await rest() < 61_000, `${await rest()} ms`)
  r = await tablet('/api/kita/gruppe', { kekse: [t.keks, marke] })
  check('GEGENPROBE: Ein Aufruf, den ein Mensch ausgelöst hat, stellt wieder auf fünf Minuten', r.status === 200 && await rest() > 4 * 60_000, `${await rest()} ms`)

  console.log('  — das Lebenszeichen der Seite (§383): Wer liest und blättert, fragt nichts —')
  const zeichen = (mehr = {}) => tablet('/api/kita/gruppe/lebenszeichen', { kekse: [t.keks, marke], methode: 'POST', ...mehr })
  await bisIn(60_000)
  const vorZeichen = (await zugriffe(t.id)).length
  r = await zeichen()
  check('Das Lebenszeichen (200) stellt wieder auf fünf Minuten', r.status === 200 && r.body.ok === true && await rest() > 4 * 60_000, `${zeig(r)} · ${await rest()} ms`)
  check('Es sagt, bis wann das Gerät jetzt offen ist — dieselbe Zeit, die an der Zeile steht — und die Uhrzeit des Servers dazu',
    r.body.bis === (await zeile(t.id)).entsperrtBis.toISOString() && ungefaehr(r.body.bis, 5) && ungefaehr(r.body.jetzt, 0), zeig(r))
  check('Mehr steht in der Antwort des Lebenszeichens nicht', felder(r.body) === 'bis,jetzt,ok', felder(r.body))
  check('Im Zugriffsprotokoll steht dazu nichts: Es wurde nichts geöffnet', (await zugriffe(t.id)).length === vorZeichen, `${(await zugriffe(t.id)).length} statt ${vorZeichen}`)
  await bisIn(60_000)
  r = await zeichen({ kopf: 'still' })
  check('GEGENPROBE: Still geschickt verlängert es nichts — es bleibt bei der einen Minute, und das sagt es auch',
    r.status === 200 && await rest() < 61_000 && ungefaehr(r.body.bis, 1), `${zeig(r)} · ${await rest()} ms`)
  r = await tablet('/api/geraet', { kekse: [t.keks, marke] })
  check('Die Auskunft des Geräts nennt denselben Rest: `entsperrtBis` minus `jetzt` ist höchstens eine Minute',
    r.body.entsperrt === true && Date.parse(r.body.entsperrtBis) - Date.parse(r.body.jetzt) > 50_000 && Date.parse(r.body.entsperrtBis) - Date.parse(r.body.jetzt) <= 60_000, zeig(r))
  r = await zeichen({ kekse: [t.keks] })
  check('Ohne die Marke des Entsperrens: gesperrt (423) — und nichts ist verlängert', r.status === 423 && r.body.code === 'GERAET_GESPERRT' && await rest() < 61_000, `${zeig(r)} · ${await rest()} ms`)
  r = await zeichen({ methode: 'GET' })
  // Die Datei kennt nur POST: Auf GET antwortet schon das Gerüst (405), bevor eine Zeile von uns läuft — also auch keine, die verlängert.
  check('Mit GET gibt es den Weg nicht (405) — und nichts ist verlängert', r.status === 405 && await rest() < 61_000, `${zeig(r)} · ${await rest()} ms`)
  r = await sende(f1, '/api/kita/gruppe/lebenszeichen', 'POST')
  check('Mit der eigenen Anmeldung einer Fachkraft gibt es nichts zu verlängern (400)', r.status === 400 && typeof r.body.error === 'string', zeig(r))
  r = await sende(null, '/api/kita/gruppe/lebenszeichen', 'POST')
  check('Ganz ohne Anmeldung und ohne Gerät: 401', r.status === 401, zeig(r))

  await bisIn(-1000)
  r = await tablet('/api/kita/gruppe', { kekse: [t.keks, marke] })
  check('Seit einer Sekunde abgelaufen: gesperrt (423)', r.status === 423 && r.body.code === 'GERAET_GESPERRT', zeig(r))
  check('… und der Aufruf hat das Gerät nicht wieder geöffnet', await rest() < 0, `${await rest()} ms`)
  r = await zeichen()
  check('Auch das Lebenszeichen weckt ein abgelaufenes Gerät nicht (423)', r.status === 423 && r.body.code === 'GERAET_GESPERRT' && await rest() < 0, `${zeig(r)} · ${await rest()} ms`)
  r = await tablet('/api/geraet', { kekse: [t.keks, marke] })
  check('Das Gerät sagt: gesperrt', r.body.entsperrt === false && r.body.entsperrtVon === null, zeig(r))

  marke = await offenMit(t, F1, PIN1)
  r = await tablet('/api/geraet/sperren', { kekse: [t.keks, marke], methode: 'POST' })
  let z = await zeile(t.id)
  check('Von Hand sperren (200): An der Zeile steht niemand mehr, die Marke ist weg', r.status === 200 && z.entsperrtVon === null && z.entsperrtBis === null && z.entsperrtHash === null, zeig(r))
  check('Der Browser wird die Marke los', /Max-Age=0/i.test(roh(r.gesetzt, OFFEN)), roh(r.gesetzt, OFFEN))
  r = await tablet('/api/kita/gruppe', { kekse: [t.keks, marke] })
  check('Danach ist die Liste zu (423) — auch mit der alten Marke', r.status === 423, zeig(r))

  // Die Kollegin entsperrt: Die Marke der Vorgängerin passt nicht mehr.
  const alt = await offenMit(t, F1, PIN1)
  const neu = await offenMit(t, F2, PIN1)
  r = await tablet('/api/kita/gruppe', { kekse: [t.keks, alt] })
  check('Entsperrt die Kollegin, ist die Marke der Vorgängerin nichts mehr wert (423)', r.status === 423, zeig(r))
  r = await tablet('/api/kita/gruppe', { kekse: [t.keks, neu] })
  const spur = await zugriffe(t.id)
  check('Mit ihrer eigenen geht die Liste auf — und im Protokoll steht SIE', r.status === 200 && spur[spur.length - 1].userId === uF2.id, JSON.stringify(spur.map(s => s.userId)))

  // Die Person dahinter fällt weg, während das Gerät offen steht.
  await prisma.employee.update({ where: { id: F2 }, data: { active: false } })
  r = await tablet('/api/kita/gruppe', { kekse: [t.keks, neu] })
  z = await zeile(t.id)
  check('Wird sie in diesem Augenblick deaktiviert, ist das Gerät beim nächsten Aufruf zu (423) — und bleibt es', r.status === 423 && z.entsperrtVon === null && z.entsperrtHash === null, zeig(r))
  await prisma.employee.update({ where: { id: F2 }, data: { active: true } })
  r = await tablet('/api/kita/gruppe', { kekse: [t.keks, neu] })
  check('Auch wenn sie wieder aktiv ist: Es braucht die PIN von vorn', r.status === 423, zeig(r))

  // Die Leitung entzieht eine PIN, während das Gerät damit offen steht.
  const m = await offenMit(t, F2, PIN1)
  r = await sende(f1, `/api/kita/pin?employeeId=${F2}`, 'DELETE')
  check('Eine Fachkraft kann der Kollegin die PIN nicht entziehen (403)', r.status === 403 && !!(await pinVon(F2)), zeig(r))
  r = await sende(leitung2, `/api/kita/pin?employeeId=${F2}`, 'DELETE')
  check('Die Leitung des Nachbarhauses auch nicht (404)', r.status === 404 && !!(await pinVon(F2)), zeig(r))
  r = await sende(leitung, `/api/kita/pin?employeeId=${F2}`, 'DELETE')
  check('Die Leitung des Hauses entzieht sie (200)', r.status === 200 && r.body.entfernt === 1 && await pinVon(F2) === null, zeig(r))
  r = await tablet('/api/kita/gruppe', { kekse: [t.keks, m] })
  check('Das Gerät, das mit dieser PIN offen stand, ist sofort zu (423)', r.status === 423 && (await zeile(t.id)).entsperrtVon === null, zeig(r))
  r = await entsperren(t, F2, PIN1)
  check('Die alte PIN öffnet nichts mehr', r.status === 403 && r.body.uebrig === null, zeig(r))
  r = await tablet('/api/geraet', { kekse: [t.keks] })
  check('Auf dem gesperrten Bildschirm steht die Kollegin nicht mehr', JSON.stringify(r.body.fachkraefte) === JSON.stringify([{ id: F1, name: 'Greta F.' }]), JSON.stringify(r.body.fachkraefte))
  r = await sende(f1, '/api/kita/pin', 'DELETE')
  check('Die eigene PIN kann jede:r selbst löschen', r.status === 200 && r.body.entfernt === 1 && await pinVon(F1) === null, zeig(r))
  await pinSetzen(f1, PIN1)
}

// ══ 8. Falsche Versuche ═════════════════════════════════════════════════════
console.log('\n=== 8. Falsche PINs ===')
{
  const t = await fertigesTablet('Versuche')
  await pinSetzen(f2, PIN2)
  const uebrig = []
  for (let i = 0; i < 4; i++) { r = await entsperren(t, F2, '1397'); uebrig.push(`${r.status}:${r.body.uebrig}`) }
  check('Vier falsche Versuche: jedes Mal 403, und die Zahl zählt herunter', uebrig.join() === '403:4,403:3,403:2,403:1', uebrig.join())
  r = await entsperren(t, F2, '1397')
  check('Der fünfte: Die PIN ruht eine Viertelstunde (423 PIN_PAUSE)', r.status === 423 && r.body.code === 'PIN_PAUSE' && ungefaehr(r.body.bis, 15) && /ruht bis \d\d:\d\d Uhr/.test(r.body.error ?? ''), zeig(r))
  r = await entsperren(t, F2, PIN2)
  check('In der Pause öffnet auch die RICHTIGE PIN nicht (423) — die Antwort verrät nicht, dass sie gestimmt hätte', r.status === 423 && r.body.code === 'PIN_PAUSE' && (await zeile(t.id)).entsperrtVon === null, zeig(r))
  r = await entsperren(t, F2, '1397')
  check('Und ein falscher Versuch in der Pause zählt nicht weiter: Es bleibt bei fünf', r.status === 423 && (await pinVon(F2)).fehlversuche === 5, `${(await pinVon(F2)).fehlversuche}`)
  r = await hole(leitung, '/api/kita/geraete')
  check('Die Leitung sieht, dass diese PIN ruht', ungefaehr(r.body.fachkraefte?.find(x => x.employeeId === F2)?.pauseBis, 15), JSON.stringify(r.body.fachkraefte))
  r = await entsperren(t, F1, PIN1)
  check('Die PIN der Kollegin ist davon unberührt: Sie entsperrt', r.status === 200, zeig(r))

  await prisma.kitaPin.update({ where: { employeeId: F2 }, data: { gesperrtBis: new Date(Date.now() - 1000) } })
  r = await entsperren(t, F2, '1397')
  check('Nach der Pause geht es mit dem SECHSTEN weiter, nicht mit dem ersten', r.status === 403 && r.body.uebrig === 4 && (await pinVon(F2)).fehlversuche === 6, zeig(r))
  r = await entsperren(t, F2, PIN2)
  check('Die richtige PIN öffnet wieder, nennt die sechs — und die Zählung beginnt von vorn', r.status === 200 && r.body.fehlversucheZuvor === 6 && (await pinVon(F2)).fehlversuche === 0, zeig(r))

  await prisma.kitaPin.update({ where: { employeeId: F2 }, data: { fehlversuche: 14 } })
  r = await entsperren(t, F2, '1397')
  check('Der fünfzehnte falsche in Folge: Die PIN ist gelöscht (410 PIN_ENTZOGEN)', r.status === 410 && r.body.code === 'PIN_ENTZOGEN' && await pinVon(F2) === null, zeig(r))
  check('… und das Gerät, das sie eben noch offen hielt, ist zu', (await zeile(t.id)).entsperrtVon === null)
  r = await entsperren(t, F2, PIN2)
  check('Danach öffnet auch die richtige nichts mehr', r.status === 403 && r.body.uebrig === null, zeig(r))

  r = await pinSetzen(f2, PIN2)
  r = await entsperren(t, F2, PIN2)
  check('Mit einer neu festgelegten PIN geht es sofort wieder', r.status === 200 && r.body.fehlversucheZuvor === 0, zeig(r))

  console.log('  — zwanzig Versuche im selben Augenblick —')
  await prisma.kitaPin.update({ where: { employeeId: F2 }, data: { fehlversuche: 0, gesperrtBis: null } })
  const alle = await Promise.all(Array.from({ length: 20 }, () => entsperren(t, F2, '1397')))
  const zahl = status => alle.filter(x => x.status === status).length
  check('Alle zwanzig werden beantwortet — keiner scheitert am Server', zahl(403) + zahl(423) === 20, alle.map(x => x.status).join())
  check('Genau VIER bekommen „falsch", die anderen sechzehn „ruht"', zahl(403) === 4 && zahl(423) === 16, `403: ${zahl(403)} · 423: ${zahl(423)}`)
  check('Jede Restzahl kommt genau einmal vor: 4, 3, 2, 1', alle.filter(x => x.status === 403).map(x => x.body.uebrig).sort().join() === '1,2,3,4', alle.filter(x => x.status === 403).map(x => x.body.uebrig).join())
  check('Gezählt sind genau fünf', (await pinVon(F2)).fehlversuche === 5, `${(await pinVon(F2)).fehlversuche}`)
  // Die PIN ruht jetzt (fünf gezählt). Wer sich an seinem EIGENEN Gerät anmeldet und eine neue festlegt, hat sich
  // mit Kennwort ausgewiesen — die Pause schützt vor dem Raten am Tablet, nicht vor der Person selbst.
  r = await pinSetzen(f2, PIN2)
  const neu = await pinVon(F2)
  check('Wer in der Pause am eigenen Gerät eine neue PIN festlegt, hat wieder fünf Versuche — und keine Pause',
    r.status === 200 && r.body.pauseBis === null && neu.fehlversuche === 0 && neu.gesperrtBis === null, `${zeig(r)} · ${neu.fehlversuche} · ${neu.gesperrtBis}`)
}

// ══ 9. Die Leitung verwaltet ════════════════════════════════════════════════
console.log('\n=== 9. Neuer Code, ausschalten, die Obergrenze ===')
let mitSpur
{
  const t = await fertigesTablet('Verwaltet')
  const marke = await offenMit(t, F1, PIN1)
  r = await tablet('/api/kita/gruppe', { kekse: [t.keks, marke] })
  check('(Ausgangslage) Das Tablet ist gekoppelt, entsperrt und hat eine Zeile im Protokoll', r.status === 200 && (await zugriffe(t.id)).length === 1, zeig(r).slice(0, 120))

  r = await sende(f1, `/api/kita/geraete/${t.id}/code`, 'POST', {})
  check('Eine Fachkraft kann keinen neuen Code holen (403)', r.status === 403, zeig(r))
  r = await sende(leitung2, `/api/kita/geraete/${t.id}/code`, 'POST', {})
  check('Die Leitung des Nachbarhauses bekommt für dieses Gerät keinen neuen Code (404)', r.status === 404, zeig(r))
  r = await sende(leitung2, `/api/kita/geraete/${t.id}`, 'DELETE')
  check('… und ausschalten kann sie es nicht (404)', r.status === 404 && (await zeile(t.id)).aktiv === true, zeig(r))
  r = await tablet('/api/kita/gruppe', { kekse: [t.keks, marke] })
  check('(Ausgangslage) Nach den drei Versuchen läuft das Tablet weiter', r.status === 200, zeig(r).slice(0, 120))

  r = await sende(leitung, `/api/kita/geraete/${t.id}/code`, 'POST', {})
  const neuerCode = r.body.code
  check('Die Leitung holt einen neuen Code (200) — das Gerät wartet wieder', r.status === 200 && /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(neuerCode ?? '') && r.body.geraet?.zustand === 'wartet', zeig(r))
  r = await tablet('/api/geraet', { kekse: [t.keks, marke] })
  check('Das bisherige Tablet ist damit abgemeldet (401)', r.status === 401 && r.body.code === 'GERAET_UNBEKANNT', zeig(r))
  r = await tablet('/api/kita/gruppe', { kekse: [t.keks, marke] })
  check('… und öffnet keine Liste mehr (401)', r.status === 401, zeig(r))
  r = await koppeln(neuerCode)
  const t2 = { id: t.id, keks: keksAus(r.gesetzt, KEKS) }
  check('Das neue Tablet koppelt mit dem neuen Code — und ist gesperrt, nicht offen', r.status === 200 && !!t2.keks && t2.keks !== t.keks && (await zeile(t.id)).entsperrtVon === null, zeig(r))
  r = await tablet('/api/kita/gruppe', { kekse: [t2.keks, marke] })
  check('Die Marke vom alten Tablet hilft dem neuen nicht (423)', r.status === 423, zeig(r))

  r = await sende(f1, `/api/kita/geraete/${t.id}`, 'DELETE')
  check('Eine Fachkraft kann kein Gerät ausschalten (403)', r.status === 403, zeig(r))
  await offenMit(t2, F1, PIN1)
  r = await sende(leitung, `/api/kita/geraete/${t.id}`, 'DELETE')
  check('Die Leitung schaltet es aus (200)', r.status === 200, zeig(r))
  r = await tablet('/api/geraet', { kekse: [t2.keks] })
  check('Das Tablet ist sofort draußen (401)', r.status === 401 && r.body.code === 'GERAET_UNBEKANNT', zeig(r))
  const z = await zeile(t.id)
  check('Die Zeile bleibt für das Protokoll stehen — ohne alles, womit sich ein Tablet ausweisen könnte',
    z && z.aktiv === false && z.geheimnisHash === null && z.codeHash === null && z.entsperrtVon === null && z.entsperrtHash === null, JSON.stringify(z).slice(0, 220))
  r = await hole(leitung, '/api/kita/geraete')
  check('In der Liste der Leitung steht es nicht mehr', r.status === 200 && !r.body.geraete.some(g => g.id === t.id), zeig(r).slice(0, 160))
  r = await sende(leitung, `/api/kita/geraete/${t.id}`, 'DELETE')
  check('Ein zweites Ausschalten findet nichts mehr (404)', r.status === 404, zeig(r))
  r = await sende(leitung, `/api/kita/geraete/${t.id}/code`, 'POST', {})
  check('Für ein ausgeschaltetes Gerät gibt es keinen neuen Code (404)', r.status === 404, zeig(r))
  mitSpur = t.id

  console.log('  — höchstens 30 Geräte je Haus —')
  await prisma.kitaGeraet.createMany({
    data: Array.from({ length: 29 }, (_, i) => ({ customerId: A, locationId: H2, unitId: G3, bezeichnung: `${MARKE} Füller ${i}` })),
  })
  // Ein ausgeschaltetes steht daneben: Es zählt nicht mit — sonst wäre ein Haus nach dreißig Tablets für immer voll.
  await prisma.kitaGeraet.create({ data: { customerId: A, locationId: H2, unitId: G3, bezeichnung: `${MARKE} Ausgeschaltet`, aktiv: false } })
  // Der engere Check steht vorn: Zählte das Programm je Träger statt je Haus, wären es mit den Geräten dieses
  // Hauses schon über dreißig — und hier ginge nichts mehr. Der Check danach würde dann auch rot, nennte den
  // Grund aber nicht.
  r = await anlegen(leitung, G1, `${MARKE} Anderes Haus`)
  const imTraeger = await prisma.kitaGeraet.count({ where: { customerId: A, aktiv: true } })
  check('Gezählt wird je Haus: 29 im Nachbarhaus und die eigenen sind zusammen über dreißig — und hier geht es trotzdem (201)',
    r.status === 201 && imTraeger > 30, `${zeig(r).slice(0, 120)} · im Träger: ${imTraeger}`)
  const zwei = await Promise.all([anlegen(leitung2, G3, `${MARKE} Dreißig a`), anlegen(leitung2, G3, `${MARKE} Dreißig b`)])
  check('29 stehen da (und ein ausgeschaltetes, das nicht zählt), zwei kommen gleichzeitig dazu: genau eines wird das dreißigste', zwei.map(x => x.status).sort().join() === '201,409', zwei.map(zeig).join(' | ').slice(0, 300))
  r = await anlegen(leitung2, G3, `${MARKE} Einunddreißig`)
  check('Das einunddreißigste: 409, mit einem Satz, was zu tun ist', r.status === 409 && /schon 30 Geräte/.test(r.body.error ?? '') && await prisma.kitaGeraet.count({ where: { locationId: H2, aktiv: true } }) === 30, zeig(r))
  r = await anlegen(leitung, G1, `${MARKE} Anderes Haus 2`)
  check('GEGENPROBE: Ist das Nachbarhaus voll, geht es in diesem weiter', r.status === 201, zeig(r))
  await prisma.kitaGeraet.deleteMany({ where: { locationId: H2 } })
}

// ══ 10. Die Bremse beim Koppeln ═════════════════════════════════════════════
console.log('\n=== 10. Zu viele falsche Codes von einer Verbindung ===')
{
  await versucheWeg()
  const a = await anlegen(leitung, G1, `${MARKE} Bremse`)
  await prisma.anmeldeversuch.createMany({ data: Array.from({ length: 39 }, () => ({ art: 'adresse', kennung: ADRESSE })) })
  r = await koppeln('ABCD-EFGH')
  check('Nach 39 Fehlversuchen dieser Verbindung wird ein falscher Code noch geprüft (403) — das ist der vierzigste', r.status === 403 && r.body.code === 'CODE_FALSCH', zeig(r))
  r = await koppeln(a.body.code)
  check('Danach ist Schluss: 429 — auch für den RICHTIGEN Code', r.status === 429 && r.body.code === 'ZU_VIELE_VERSUCHE' && r.gesetzt.length === 0, zeig(r))
  check('… und er ist dabei nicht verbraucht worden', (await zeile(a.body.geraet.id)).codeHash !== null)
  check('Der abgewiesene Versuch zählt nicht noch einmal: Es bleibt bei vierzig', await prisma.anmeldeversuch.count({ where: { art: 'adresse', kennung: ADRESSE } }) === 40)
  await versucheWeg()
  r = await koppeln(a.body.code)
  check('GEGENPROBE: Ohne die Fehlversuche koppelt derselbe Code', r.status === 200 && !!keksAus(r.gesetzt, KEKS), zeig(r))
}

// ══ 11. Ohne Edition ════════════════════════════════════════════════════════
console.log('\n=== 11. Der Träger verliert die Edition ===')
{
  const t = await fertigesTablet('Edition')
  const marke = await offenMit(t, F1, PIN1)
  r = await tablet('/api/kita/gruppe', { kekse: [t.keks, marke] })
  check('(Ausgangslage) Das Tablet ist offen', r.status === 200, zeig(r).slice(0, 120))
  await schalte(A, false)
  r = await tablet('/api/kita/gruppe', { kekse: [t.keks, marke] })
  check('Ohne Edition öffnet das entsperrte Tablet nichts mehr (403 KEINE_KITA_EDITION)', r.status === 403 && r.body.code === 'KEINE_KITA_EDITION', zeig(r))
  r = await tablet('/api/geraet', { kekse: [t.keks, marke] })
  check('… und sagt auch über sich selbst nichts mehr (403)', r.status === 403 && r.body.code === 'KEINE_KITA_EDITION', zeig(r))
  r = await entsperren(t, F1, PIN1)
  check('… und lässt sich nicht entsperren (403)', r.status === 403 && r.body.code === 'KEINE_KITA_EDITION', zeig(r))
  await schalte(A, true)
  r = await tablet('/api/geraet', { kekse: [t.keks, marke] })
  check('GEGENPROBE: Mit Edition ist es wieder da', r.status === 200, zeig(r).slice(0, 120))
}

// ══ 12. Der tägliche Lauf ═══════════════════════════════════════════════════
console.log('\n=== 12. Der tägliche Lauf ===')
{
  // Einmal vorweg: Danach liegt nichts mehr da, was der Lauf von sich aus wegräumt.
  r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
  check('(Ausgangslage) Der Lauf läuft durch und nennt beide Zahlen in seinem Bericht',
    r.status === 200 && typeof r.body.bericht?.pinsGeloescht === 'number' && typeof r.body.bericht?.gruppengeraeteGeloescht === 'number', zeig(r).slice(0, 200))
  check('Er hat die PIN der Ausgeschiedenen gelöscht — die der Aktiven und die im Nachbarhaus stehen', await pinVon(F4) === null && !!(await pinVon(F1)) && !!(await pinVon(F3)))
  check('Das ausgeschaltete Gerät aus Abschnitt 9 steht noch: Das Protokoll nennt es', (await zeile(mitSpur))?.aktiv === false && (await zugriffe(mitSpur)).length > 0)

  // Was der nächste Lauf findet:
  await prisma.employee.update({ where: { id: F4 }, data: { active: true } })
  await pinSetzen(f4, PIN4)
  await prisma.employee.update({ where: { id: F4 }, data: { active: false } })               // eine PIN ohne aktive Person
  const ohneSpur = await fertigesTablet('Aus ohne Spur')
  await sende(leitung, `/api/kita/geraete/${ohneSpur.id}`, 'DELETE')                         // ausgeschaltet, nie benutzt
  await prisma.planningUnit.create({ data: { id: G9, locationId: H1, name: 'Tabletgruppe Aufgelöst', type: 'gruppe', sortOrder: 9 } })
  const verwaist = await fertigesTablet('Gruppe weg', G9)
  await prisma.planningUnit.delete({ where: { id: G9 } })                                    // eingeschaltet, aber ohne Gruppe
  const bleibt = await fertigesTablet('Bleibt')                                              // eingeschaltet, mit Gruppe

  r = await tablet('/api/geraet', { kekse: [verwaist.keks] })
  check('Ein Gerät, dessen Gruppe es nicht mehr gibt, nennt keine Gruppe mehr', r.status === 200 && r.body.gruppe === null, zeig(r).slice(0, 160))
  const mv = await offenMit(verwaist, F1, PIN1)
  r = await tablet('/api/kita/gruppe', { kekse: [verwaist.keks, mv] })
  check('… und öffnet entsperrt keine Liste (403 GERAET_OHNE_GRUPPE)', r.status === 403 && r.body.code === 'GERAET_OHNE_GRUPPE', zeig(r))

  r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
  // Erst, WAS weg ist und was blieb — dann die Zahl im Bericht: Löscht der Lauf zu viel, soll das an dem Check
  // rot werden, der es beim Namen nennt, nicht an einer Zahl, die dann auch nicht stimmt.
  const lauf = r
  check('Weg sind: die PIN der Ausgeschiedenen, das nie benutzte ausgeschaltete Gerät und das ohne Gruppe',
    await pinVon(F4) === null && await zeile(ohneSpur.id) === null && await zeile(verwaist.id) === null)
  check('Geblieben sind: das eingeschaltete Gerät, das ausgeschaltete mit Protokoll, die PIN der Aktiven',
    (await zeile(bleibt.id))?.aktiv === true && (await zeile(mitSpur))?.aktiv === false && !!(await pinVon(F1)))
  check('Der Lauf zählt: eine PIN, zwei Geräte', lauf.status === 200 && lauf.body.bericht?.pinsGeloescht === 1 && lauf.body.bericht?.gruppengeraeteGeloescht === 2, JSON.stringify({ p: lauf.body.bericht?.pinsGeloescht, g: lauf.body.bericht?.gruppengeraeteGeloescht }))
  r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
  check('Ein zweiter Lauf findet nichts mehr', r.status === 200 && r.body.bericht.pinsGeloescht === 0 && r.body.bericht.gruppengeraeteGeloescht === 0, zeig(r).slice(0, 160))

  // Die Zeilen werden ALT gemacht, nicht gelöscht: Der Lauf selbst soll sie kürzen — und im SELBEN Lauf das Gerät
  // mitnehmen. Fragte er erst nach den Geräten und kürzte dann das Protokoll, bliebe das Gerät einen Lauf länger.
  const zeilen = await prisma.kitaZugriff.updateMany({ where: { geraetId: mitSpur }, data: { am: new Date(Date.now() - 10 * 365 * 86_400_000) } })
  r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
  check('Läuft die Frist der letzten Zeile im Protokoll ab, kürzt der Lauf sie — und im selben Lauf geht auch das ausgeschaltete Gerät',
    zeilen.count > 0 && r.body.bericht?.zugriffeGeloescht >= zeilen.count && r.body.bericht?.gruppengeraeteGeloescht === 1 && await zeile(mitSpur) === null, zeig(r).slice(0, 200))
}

// ══ 13. Ende ════════════════════════════════════════════════════════════════
console.log('\n=== 13. Aufräumen ===')
await endzustand()
check('Von der Prüfung ist nichts übrig: kein Gerät, keine PIN, kein Fehlversuch dieser Verbindung',
  await prisma.kitaGeraet.count({ where: { OR: [{ locationId: { in: [H1, H2] } }, { bezeichnung: { startsWith: MARKE } }] } }) === 0
  && await prisma.kitaPin.count({ where: { employeeId: { in: KRAEFTE } } }) === 0
  && await prisma.anmeldeversuch.count({ where: { art: 'adresse', kennung: ADRESSE ?? '-' } }) === 0
  && await prisma.kitaZugriff.count({ where: { unitId: { in: GRUPPEN } } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
