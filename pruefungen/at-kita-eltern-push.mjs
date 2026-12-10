// §375 Kita-Edition, Stufe 8: Mitteilungen aufs Telefon der Eltern — der Serverteil.
//
// Eltern bekommen ihre Nachrichten bisher als E-Mail. Damit eine Mitteilung
// auch auf dem Telefon aufleuchten kann, muss der Server wissen, an welche
// Geräte er für ein Konto schicken darf: `GET/POST/DELETE /api/eltern/push`
// und die Probe `POST /api/eltern/push/probe`.
//
// WAS HIER BEWIESEN WIRD
//
//   - Wer darf: nur, wer als sorgeberechtigt an einem Kind in Betreuung
//     hängt — nicht die Leitung, nicht die Fachkraft, niemand ohne Edition.
//   - Einschalten: Die Zeile gehört dem Konto der SITZUNG (ein mitgeschicktes
//     Konto zählt nicht); zurück kommt eine Kennung, nie die Adresse des
//     Geräts. Dasselbe Gerät noch einmal ist kein zweites.
//   - Der Server nimmt nur Adressen der bekannten Push-Dienste an — keine
//     fremde, keine interne, keine, die nur so aussieht.
//   - Höchstens fünf Geräte je Konto, auch wenn zwölf Anfragen im selben
//     Augenblick kommen.
//   - Ein Gerät, ein Konto: Schaltet ein anderes Konto dasselbe Gerät ein,
//     wechselt die Zeile — sie steht nie bei zweien.
//   - Ausschalten trifft nur eigene Geräte.
//   - Die Probe zählt nur die Geräte des eigenen Kontos und geht nicht
//     zweimal kurz hintereinander.
//   - Verliert ein Zugang sein letztes Kind, gehen seine Geräte sofort —
//     auch bei einer Mitarbeiterin, deren Konto bleibt. Der tägliche Lauf
//     räumt weg, was trotzdem liegen blieb, und nur beim eigenen Träger.
//   - In der Auskunft des Kindes steht je Gerät, seit wann — sonst nichts.
//
// WAS HIER NICHT BEWIESEN WERDEN KANN: dass wirklich etwas auf einem Telefon
// ankommt. Diese Prüfung löst mit Absicht NIE einen Aufruf bei einem
// Push-Dienst aus: Die Probe läuft nur für Konten, deren Geräte eine Adresse
// unter `example.invalid` haben (von Hand in die Datenbank gelegt) — an die
// schickt der Server nicht, in keiner Umgebung. Was hinausginge (Inhalt,
// Haltbarkeit, was nach 404/410 geschieht) und DASS er an eine solche Adresse
// gar nicht erst schickt, steht in `kita-elternpush.test.ts` mit einem
// Versand aus Pappe. Ein echter Dienst, ein echter Browser und ein echtes
// Telefon sind nicht geprüft.
//
// Die Prüfung stellt ihre Ausgangslage selbst her (eigenes Haus, Gruppe,
// Konten, Kinder), räumt am Ende alles weg und ändert die Edition der beiden
// Kita-Kunden — nie gleichzeitig mit einer anderen Kita-Prüfung laufen lassen.

import { createECDH, createHash, randomBytes } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const C = 'seed-kunde-kita'
const H1 = 'at-pruef-haus'
const G1 = 'at-pruef-gruppe'
const F1 = 'at-pruef-kraft', M1 = 'at-pruef-mutter-kraft'
const MARKE = 'at-pruefung'
const NACHNAME = 'Telefonkind'
const MAIL = {
  leitung: 'at-leitung@pruefung.test', f1: 'at-f1@pruefung.test', m1: 'at-m1@pruefung.test',
  e1: 'at-eltern1@pruefung.test', e2: 'at-eltern2@pruefung.test', e3: 'at-eltern3@pruefung.test',
  e4: 'at-eltern4@pruefung.test',
}
const KENNWORT = 'Test1234!'
const KEIN_KONTO = 'at-pruefung-kein-konto', GEIST = 'at-pruefung-geloeschtes-konto'
const HOECHSTENS = 5

const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const zeig = antwort => `HTTP ${antwort.status} ${JSON.stringify(antwort.body).slice(0, 260)}`
const felder = o => Object.keys(o ?? {}).sort().join(',')

// Was ein Browser beim Einschalten schickt: die Adresse beim Push-Dienst und zwei Schlüssel.
const schluessel = () => {
  const paar = createECDH('prime256v1')
  paar.generateKeys()
  return { p256dh: paar.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url') }
}
const abo = (endpoint, keys = schluessel()) => ({ endpoint, keys })
// Die Kennung rechnet die Prüfung selbst nach — mit einer anderen Bibliothek als der Server.
const kennungVon = endpoint => createHash('sha256').update(endpoint, 'utf8').digest('hex').slice(0, 16)
// Adressen bei den vier bekannten Diensten. Sie führen nirgendwohin — und diese Prüfung schickt nie an sie.
const google = n => `https://fcm.googleapis.com/fcm/send/${MARKE}-${n}`
const mozilla = n => `https://updates.push.services.mozilla.com/wpush/v2/${MARKE}-${n}`
const apple = n => `https://web.push.apple.com/${MARKE}-${n}`
const microsoft = n => `https://wns2-par02p.notify.windows.com/w/?token=${MARKE}-${n}`
// Adressen, an die der Server nie schickt: kein bekannter Dienst. Nur von Hand in der Datenbank.
const nirgendwo = n => `https://push.example.invalid/${MARKE}-${n}`

const zeilenVon = userId => prisma.kitaElterngeraet.findMany({ where: { userId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] })
const anzahlVon = userId => prisma.kitaElterngeraet.count({ where: { userId } })
const spuren = (userId, action) => prisma.auditLog.findMany({ where: { userId, entityType: 'KitaElterngeraet', action } })
const vonHand = (userId, n, mehr = {}) => prisma.kitaElterngeraet.create({
  data: { customerId: A, userId, endpoint: nirgendwo(n), ...schluessel(), ...mehr },
})

// Konten, die im Lauf der Prüfung entfernt werden (Abschnitt 10), findet am Ende niemand mehr über ihre
// Adresse — ihre Spuren aber stehen noch da. Deshalb merkt sich die Prüfung die Kennungen selbst.
const BEKANNT = []
async function wegraeumen() {
  const ids = (await prisma.kind.findMany({
    where: { OR: [{ locationId: H1 }, { customerId: A, nachname: NACHNAME }] }, select: { id: true },
  })).map(k => k.id)
  const da = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  const konten = Array.from(new Set([...da, ...BEKANNT]))
  await prisma.kitaElterngeraet.deleteMany({
    where: { OR: [{ endpoint: { contains: MARKE } }, { userId: { in: [...konten, KEIN_KONTO, GEIST] } }] },
  })
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kitaZugriff.deleteMany({ where: { OR: [{ unitId: G1 }, { userId: { in: konten } }] } })
  await prisma.planningUnit.deleteMany({ where: { id: G1 } })
  // Die Spur eines entfernten Eltern-Kontos bleibt (ohne Adresse) stehen — auch sie gehört der Prüfung.
  await prisma.auditLog.deleteMany({ where: { OR: [{ userId: { in: konten } }, { entityType: 'KitaElterngeraet', customerId: A }] } })
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: { in: [F1, M1] } } })
  await prisma.location.deleteMany({ where: { id: H1 } })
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
await prisma.location.create({
  data: { id: H1, customerId: A, name: 'Prüfhaus Telefon', address: 'Prüfweg 21', city: 'Berlin', state: 'BE', adminId: MARKE },
})
await prisma.planningUnit.create({ data: { id: G1, locationId: H1, name: 'Telefongruppe Igel', type: 'gruppe', sortOrder: 1 } })
for (const [id, name] of [[F1, 'Telefon Fachkraft'], [M1, 'Telefon Mutter und Fachkraft']]) {
  await prisma.employee.create({
    data: { id, name, email: `${id}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
  })
}
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Telefon Leitung', 'admin', { locationId: H1 })
const uF1 = await konto(MAIL.f1, 'Telefon Fachkraft', 'employee', { employeeId: F1, locationId: H1 })
const uM1 = await konto(MAIL.m1, 'Telefon Mutter und Fachkraft', 'employee', { employeeId: M1, locationId: H1 })

const okun = await login('okun@okun.de')
const traeger = await login('gf@kita-regenbogen.de')
const leitung = await login(MAIL.leitung)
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
for (const n of [1, 2, 3, 4]) eltern[n] = await konto(MAIL[`e${n}`], `Telefon Eltern ${n}`, 'sorgeberechtigt')

const AB = tagPlus(heute, -400)
const kind = async vorname => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId: H1, vorname, nachname: NACHNAME, betreuungVon: AB } })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId: G1, von: AB } })
  return k.id
}
/*
 * Wer hier wohnt:
 *
 *   Anna  Mutter (Eltern 1) UND Vater (Eltern 2)
 *   Dora  Vater (Eltern 2) — derselbe Vater, ein zweites Kind
 *   Bodo  Mutter (Eltern 3) — das Konto für die Probe; es schaltet NIE über die Schnittstelle ein
 *   Cleo  Mutter ist eine Mitarbeiterin des Hauses (ihr Konto bleibt, wenn der Zugang fällt)
 *   Emil  niemand mit Zugang
 *
 *   Eltern 4 hängt an keinem Kind.
 */
const anna = await kind('Anna'), dora = await kind('Dora'), bodo = await kind('Bodo'), cleo = await kind('Cleo'), emil = await kind('Emil')
const ALLE = [anna, dora, bodo, cleo, emil]

// Ein Kontakt entsteht über die Schnittstelle (der Name liegt verschlüsselt); das Konto dahinter stellt die
// Prüfung danach in der Datenbank her — so, wie es nach einer angenommenen Einladung dastünde.
const kontakt = async (kindId, name, userId) => {
  const k = await sende(leitung, `/api/kita/kinder/${kindId}/kontakte`, 'POST', { name, verhaeltnis: 'Elternteil', sorgeberechtigt: true })
  if (k.status !== 201 && k.status !== 200) throw new Error(`Kontakt für ${name}: ${zeig(k)}`)
  await prisma.kindKontakt.update({ where: { id: k.body.kontakt.id }, data: { userId } })
  return k.body.kontakt.id
}
await kontakt(anna, 'Telefon Mutter Anna', eltern[1].id)
const kVaterAnna = await kontakt(anna, 'Telefon Vater Anna', eltern[2].id)
const kVaterDora = await kontakt(dora, 'Telefon Vater Anna', eltern[2].id)
const kMutterBodo = await kontakt(bodo, 'Telefon Mutter Bodo', eltern[3].id)
const kMutterCleo = await kontakt(cleo, 'Telefon Mutter und Fachkraft', uM1.id)

const e1 = await login(MAIL.e1), e2 = await login(MAIL.e2), e3 = await login(MAIL.e3), e4 = await login(MAIL.e4)
const m1 = await login(MAIL.m1)
const KONTEN = [uLeitung.id, uF1.id, uM1.id, eltern[1].id, eltern[2].id, eltern[3].id, eltern[4].id]
BEKANNT.push(...KONTEN)

check('(Ausgangslage) Kein Gerät dieser Prüfung steht in der Tabelle',
  await prisma.kitaElterngeraet.count({ where: { OR: [{ endpoint: { contains: MARKE } }, { userId: { in: [...KONTEN, KEIN_KONTO, GEIST] } }] } }) === 0)

const PUSH = '/api/eltern/push', PROBE = '/api/eltern/push/probe'
// Alle vier Wege, jeder mit einer Anfrage, die für sich in Ordnung wäre — abgelehnt wird dann wegen des Menschen.
const WEGE = [
  ['Lesen', wer => (wer ? hole(wer, PUSH) : sende(null, PUSH, 'GET'))],
  ['Einschalten', wer => sende(wer, PUSH, 'POST', abo(google('tor')))],
  ['Ausschalten', wer => sende(wer, PUSH, 'DELETE', { alle: true })],
  ['Probe', wer => sende(wer, PROBE, 'POST', {})],
]

// ══ 1. Wer darf ════════════════════════════════════════════════════════════
console.log('\n=== 1. Wer darf ===')
for (const [name, weg] of WEGE) {
  r = await weg(null)
  check(`${name}: ohne Anmeldung 401`, r.status === 401, zeig(r))
  for (const [wer, sitzung] of [['die Leitung', leitung], ['eine Fachkraft ohne eigenes Kind', f1], ['ein Eltern-Konto ohne Kind', e4]]) {
    r = await weg(sitzung)
    check(`${name}: ${wer} bekommt 403 — kein Kind in Betreuung`, r.status === 403 && r.body.code === 'KEIN_KIND', zeig(r))
  }
}
await schalte(A, false)
for (const [name, weg] of WEGE) {
  r = await weg(e1)
  check(`${name}: ohne Kita-Edition bekommt auch eine Mutter 403`, r.status === 403 && r.body.code === 'KEINE_KITA_EDITION', zeig(r))
}
await schalte(A, true)
r = await hole(e1, PUSH)
check('GEGENPROBE: Mit Edition und Kind bekommt dieselbe Mutter die Antwort', r.status === 200, zeig(r))
check('Keine der abgelehnten Anfragen hat ein Gerät eingetragen',
  await prisma.kitaElterngeraet.count({ where: { OR: [{ endpoint: { contains: MARKE } }, { userId: { in: KONTEN } }] } }) === 0)

// ══ 2. Was die Seite der Eltern zu lesen bekommt ═══════════════════════════
console.log('\n=== 2. Lesen ===')
{
  r = await hole(e1, PUSH)
  check('Vier Angaben kommen an: eingerichtet, der öffentliche Schlüssel, die Höchstzahl, die Geräte',
    felder(r.body) === 'eingerichtet,geraete,hoechstens,schluessel', felder(r.body))
  check('Die Höchstzahl ist fünf, die Liste ist leer', r.body.hoechstens === HOECHSTENS && Array.isArray(r.body.geraete) && r.body.geraete.length === 0, zeig(r))
  // Die Prüfung läuft mit derselben Umgebung wie der Server (lokal `.env`, bei GitHub ohne Schlüssel).
  const oeffentlich = process.env.VAPID_PUBLIC_KEY || null, geheim = process.env.VAPID_PRIVATE_KEY || null
  const soll = oeffentlich && geheim ? oeffentlich : null
  check('Der Schlüssel ist der ÖFFENTLICHE des Servers — oder keiner, wenn der Server keinen hat',
    r.body.schluessel === soll, `Server: ${String(r.body.schluessel).slice(0, 12)}… · Umgebung der Prüfung: ${String(soll).slice(0, 12)}…`)
  check('„eingerichtet" sagt dasselbe wie der Schlüssel', r.body.eingerichtet === (r.body.schluessel !== null), zeig(r))
}

// ══ 3. Einschalten ═════════════════════════════════════════════════════════
console.log('\n=== 3. Einschalten ===')
const GA = google('a'), GB = google('b')
const schluesselA = schluessel()
{
  // Ein mitgeschicktes Konto und ein mitgeschickter Träger zählen nicht.
  r = await sende(e1, PUSH, 'POST', { ...abo(GA, schluesselA), userId: eltern[2].id, customerId: C })
  const z = await zeilenVon(eltern[1].id)
  check('Die Zeile gehört dem Konto der SITZUNG und seinem Träger — nicht dem mitgeschickten',
    z.length === 1 && z[0].customerId === A && z[0].endpoint === GA && z[0].p256dh === schluesselA.p256dh && z[0].auth === schluesselA.auth
      && await anzahlVon(eltern[2].id) === 0,
    `${z.length} Zeile(n), Träger ${z[0]?.customerId}, beim Vater ${await anzahlVon(eltern[2].id)}`)
  check('Einschalten antwortet mit der Kennung des Geräts und der Liste',
    r.status === 200 && felder(r.body) === 'geraete,kennung,ok' && r.body.ok === true, zeig(r))
  check('Die Kennung ist die, die sich aus der Adresse errechnet — sechzehn Zeichen', r.body.kennung === kennungVon(GA) && /^[0-9a-f]{16}$/.test(r.body.kennung), `${r.body.kennung} / ${kennungVon(GA)}`)
  check('In der Liste steht je Gerät die Kennung und seit wann — sonst nichts',
    r.body.geraete?.length === 1 && felder(r.body.geraete[0]) === 'kennung,seit' && r.body.geraete[0].kennung === r.body.kennung, zeig(r))
  const roh = JSON.stringify(r.body)
  check('Die Adresse des Geräts und seine Schlüssel verlassen den Server nicht wieder',
    !roh.includes(GA) && !roh.includes(MARKE) && !roh.includes(schluesselA.p256dh) && !roh.includes(schluesselA.auth), roh.slice(0, 200))
  const s = await spuren(eltern[1].id, 'create')
  check('Das Einschalten steht EINMAL im Protokoll — ohne Adresse', s.length === 1 && s[0].customerId === A && !JSON.stringify(s[0]).includes(MARKE), `${s.length} Zeile(n)`)
  const seit = r.body.geraete[0].seit

  r = await sende(e1, PUSH, 'POST', abo(GA, schluesselA))
  check('Dasselbe Gerät noch einmal: dieselbe Kennung, weiter EIN Gerät, dasselbe Datum',
    r.status === 200 && r.body.kennung === kennungVon(GA) && r.body.geraete.length === 1 && r.body.geraete[0].seit === seit, zeig(r))
  check('… und keine zweite Zeile im Protokoll', (await spuren(eltern[1].id, 'create')).length === 1)

  const neu = schluessel()
  r = await sende(e1, PUSH, 'POST', abo(GA, neu))
  const z2 = await zeilenVon(eltern[1].id)
  check('Erneuert der Browser seine Schlüssel, gelten die neuen — das Gerät bleibt dasselbe',
    r.status === 200 && z2.length === 1 && z2[0].id === z[0].id && z2[0].p256dh === neu.p256dh && z2[0].auth === neu.auth
      && z2[0].createdAt.getTime() === z[0].createdAt.getTime() && (await spuren(eltern[1].id, 'create')).length === 1,
    `${z2.length} Zeile(n)`)

  r = await sende(e1, PUSH, 'POST', abo(GB))
  check('Ein zweites Gerät steht hinter dem ersten', r.status === 200 && r.body.geraete.length === 2
    && r.body.geraete[0].kennung === kennungVon(GA) && r.body.geraete[1].kennung === kennungVon(GB), zeig(r))
  check('… und dafür steht eine zweite Zeile im Protokoll', (await spuren(eltern[1].id, 'create')).length === 2)

  for (const [von, adresse] of [['Mozilla', mozilla('c')], ['Apple', apple('d')], ['Microsoft', microsoft('e')]]) {
    r = await sende(e1, PUSH, 'POST', abo(adresse))
    check(`Auch eine Adresse bei ${von} wird angenommen`, r.status === 200 && r.body.kennung === kennungVon(adresse), zeig(r))
  }
  r = await hole(e1, PUSH)
  check('Beim Lesen stehen jetzt fünf Geräte da, das älteste zuerst',
    r.body.geraete.length === 5 && r.body.geraete.map(g => g.kennung).join() === [GA, GB, mozilla('c'), apple('d'), microsoft('e')].map(kennungVon).join(), zeig(r))
  r = await hole(e2, PUSH)
  check('Der Vater desselben Kindes sieht davon nichts — die Geräte gehören dem Konto, nicht dem Kind', r.status === 200 && r.body.geraete.length === 0, zeig(r))
}

// ══ 4. Was nicht angenommen wird ═══════════════════════════════════════════
console.log('\n=== 4. Was nicht angenommen wird ===')
{
  const gut = schluessel()
  const UNVOLLSTAENDIG = [
    ['gar nichts', null],
    ['eine Adresse, die kein Text ist', { endpoint: 123, keys: gut }],
    ['keine Schlüssel', { endpoint: google('x1') }],
    ['ein Schlüssel fehlt', { endpoint: google('x2'), keys: { p256dh: gut.p256dh } }],
    ['ein zu kurzer Schlüssel', { endpoint: google('x3'), keys: { p256dh: gut.p256dh.slice(0, 86), auth: gut.auth } }],
    ['ein Schlüssel, der kein Punkt der Kurve sein kann', { endpoint: google('x4'), keys: { p256dh: 'A' + gut.p256dh.slice(1), auth: gut.auth } }],
    ['ein zu kurzes Geheimnis', { endpoint: google('x5'), keys: { p256dh: gut.p256dh, auth: gut.auth.slice(0, 21) } }],
    ['ein Geheimnis mit fremden Zeichen', { endpoint: google('x6'), keys: { p256dh: gut.p256dh, auth: gut.auth.slice(0, 21) + '!' } }],
  ]
  for (const [was, daten] of UNVOLLSTAENDIG) {
    r = await sende(e2, PUSH, 'POST', daten)
    check(`Unvollständig — ${was}: 400`, r.status === 400 && r.body.code === 'ungueltig' && /noch einmal ein/.test(r.body.error ?? ''), zeig(r))
  }
  const FREMD = [
    ['ein unbekannter Dienst', nirgendwo('y1')],
    ['ohne Verschlüsselung', `http://fcm.googleapis.com/fcm/send/${MARKE}-y2`],
    ['ein Name, der nur so anfängt', `https://fcm.googleapis.com.example.invalid/fcm/send/${MARKE}-y3`],
    ['ein Name, der nur so aufhört', `https://boesefcm.googleapis.com/fcm/send/${MARKE}-y4`],
    ['eine Unterdomäne, wo keine vorgesehen ist', `https://sub.fcm.googleapis.com/fcm/send/${MARKE}-y5`],
    ['ein Name, der nur so aufhört (Apple)', `https://boesepush.apple.com/${MARKE}-y6`],
    ['mit Benutzer davor', `https://jemand@fcm.googleapis.com/fcm/send/${MARKE}-y7`],
    ['mit eigenem Port', `https://fcm.googleapis.com:8443/fcm/send/${MARKE}-y8`],
    ['großgeschrieben', `https://FCM.googleapis.com/fcm/send/${MARKE}-y9`],
    ['der eigene Rechner', `https://localhost/${MARKE}-y10`],
    ['der eigene Rechner mit Port', `https://localhost:3000/api/health?${MARKE}-y11`],
    ['eine interne Adresse', `https://127.0.0.1/${MARKE}-y12`],
    ['die Adresse der Wolke für Zugangsdaten', `https://169.254.169.254/latest/meta-data/${MARKE}-y13`],
    ['eine interne Adresse (IPv6)', `https://[::1]/${MARKE}-y14`],
    ['länger als erlaubt', google('y15-' + 'x'.repeat(1024))],
    ['keine Adresse', `${MARKE}-y16`],
  ]
  for (const [was, adresse] of FREMD) {
    r = await sende(e2, PUSH, 'POST', abo(adresse, gut))
    check(`Kein bekannter Dienst — ${was}: 400`, r.status === 400 && r.body.code === 'dienst', zeig(r))
  }
  check('Der Satz dazu sagt, dass die E-Mails wie bisher kommen', /E-Mails bekommen Sie wie bisher/.test(r.body.error ?? ''), `${r.body.error}`)
  check('Nichts davon steht in der Tabelle oder im Protokoll',
    await anzahlVon(eltern[2].id) === 0 && (await spuren(eltern[2].id, 'create')).length === 0
      && await prisma.kitaElterngeraet.count({ where: { endpoint: { contains: `${MARKE}-y` } } }) === 0
      && await prisma.kitaElterngeraet.count({ where: { endpoint: { contains: `${MARKE}-x` } } }) === 0)
  r = await sende(e2, PUSH, 'POST', abo(google('z'), gut))
  check('GEGENPROBE: Dieselben Schlüssel mit einer Adresse bei einem bekannten Dienst werden angenommen', r.status === 200 && r.body.geraete.length === 1, zeig(r))
  r = await sende(e2, PUSH, 'DELETE', { kennung: kennungVon(google('z')) })
  check('(Ausgangslage) Der Vater hat danach wieder kein Gerät', r.status === 200 && r.body.entfernt === 1 && await anzahlVon(eltern[2].id) === 0, zeig(r))
}

// ══ 5. Höchstens fünf ══════════════════════════════════════════════════════
console.log('\n=== 5. Höchstens fünf ===')
{
  const GF = google('f')
  check('(Ausgangslage) Die Mutter hat fünf Geräte', await anzahlVon(eltern[1].id) === HOECHSTENS)
  r = await sende(e1, PUSH, 'POST', abo(GF))
  check('Ein sechstes wird abgelehnt: 409, mit einem Satz, der die Zahl nennt',
    r.status === 409 && r.body.code === 'zu_viele' && /auf 5 Geräten/.test(r.body.error ?? '') && await anzahlVon(eltern[1].id) === HOECHSTENS, zeig(r))
  const neu = schluessel()
  r = await sende(e1, PUSH, 'POST', abo(GA, neu))
  check('Ein Gerät, das schon dabei ist, darf seine Schlüssel auch dann erneuern',
    r.status === 200 && r.body.geraete.length === HOECHSTENS && (await zeilenVon(eltern[1].id))[0].p256dh === neu.p256dh, zeig(r))
  r = await sende(e1, PUSH, 'DELETE', { kennung: kennungVon(GB) })
  check('Eines ausschalten …', r.status === 200 && r.body.entfernt === 1 && r.body.geraete.length === HOECHSTENS - 1, zeig(r))
  check('… und das steht im Protokoll', (await spuren(eltern[1].id, 'delete')).length === 1)
  r = await sende(e1, PUSH, 'POST', abo(GF))
  check('GEGENPROBE: … dann wird dasselbe sechste angenommen — es lag an der Zahl', r.status === 200 && r.body.geraete.length === HOECHSTENS, zeig(r))

  // Zwölf Anfragen im selben Augenblick, jede mit einem anderen Gerät.
  check('(Ausgangslage) Der Vater hat kein Gerät', await anzahlVon(eltern[2].id) === 0)
  const antworten = await Promise.all(Array.from({ length: 12 }, (_, n) => sende(e2, PUSH, 'POST', abo(google(`gleichzeitig-${n}`)))))
  const ja = antworten.filter(a => a.status === 200).length, nein = antworten.filter(a => a.status === 409 && a.body.code === 'zu_viele').length
  check('Zwölf Geräte im selben Augenblick: fünf werden angenommen, sieben abgelehnt — und fünf stehen da',
    ja === HOECHSTENS && nein === 12 - HOECHSTENS && await anzahlVon(eltern[2].id) === HOECHSTENS,
    `angenommen ${ja}, abgelehnt ${nein}, in der Tabelle ${await anzahlVon(eltern[2].id)} · ${antworten.map(a => a.status).join(' ')}`)
  r = await sende(e2, PUSH, 'DELETE', { alle: true })
  check('„Alle ausschalten" nimmt dem Vater alle fünf', r.status === 200 && r.body.entfernt === HOECHSTENS && r.body.geraete.length === 0 && await anzahlVon(eltern[2].id) === 0, zeig(r))
  check('… und der Mutter keines', await anzahlVon(eltern[1].id) === HOECHSTENS)
}

// ══ 6. Ein Gerät, ein Konto ════════════════════════════════════════════════
console.log('\n=== 6. Ein Gerät, ein Konto ===')
const GX = google('gemeinsam')
{
  const vomVater = schluessel(), vonDerMutter = schluessel()
  r = await sende(e2, PUSH, 'POST', abo(GX, vomVater))
  check('(Ausgangslage) Der Vater schaltet auf einem Gerät ein', r.status === 200 && r.body.geraete.length === 1, zeig(r))
  const davor = (await zeilenVon(eltern[2].id))[0]
  await new Promise(fertig => setTimeout(fertig, 30))
  // Am selben Gerät meldet sich danach die Mitarbeiterin an, die auch Mutter ist, und schaltet ein.
  r = await sende(m1, PUSH, 'POST', abo(GX, vonDerMutter))
  const zeilen = await prisma.kitaElterngeraet.findMany({ where: { endpoint: GX } })
  check('Schaltet ein anderes Konto dasselbe Gerät ein, wechselt die Zeile: Sie steht EINMAL da, beim neuen Konto, mit dessen Schlüsseln',
    r.status === 200 && r.body.geraete.length === 1 && zeilen.length === 1 && zeilen[0].id === davor.id && zeilen[0].userId === uM1.id
      && zeilen[0].p256dh === vonDerMutter.p256dh && zeilen[0].auth === vonDerMutter.auth,
    `${zeilen.length} Zeile(n), Konto ${zeilen[0]?.userId === uM1.id ? 'neu' : 'alt'}`)
  check('… für das neue Konto ist es seit JETZT eingeschaltet, nicht seit damals', zeilen[0].createdAt.getTime() > davor.createdAt.getTime(),
    `${davor.createdAt.toISOString()} → ${zeilen[0].createdAt.toISOString()}`)
  check('… und das steht beim neuen Konto im Protokoll', (await spuren(uM1.id, 'create')).length === 1)
  r = await hole(e2, PUSH)
  check('Der Vater hat es nicht mehr — was für ihn bestimmt ist, leuchtet nicht bei jemand anderem auf', r.body.geraete.length === 0 && await anzahlVon(eltern[2].id) === 0, zeig(r))

  r = await sende(e1, PUSH, 'POST', abo(GX))
  const danach = await prisma.kitaElterngeraet.findMany({ where: { endpoint: GX } })
  check('Wer schon fünf Geräte hat, übernimmt auch so keines: 409 — und die Zeile bleibt, wem sie gehört',
    r.status === 409 && r.body.code === 'zu_viele' && danach.length === 1 && danach[0].userId === uM1.id && danach[0].p256dh === vonDerMutter.p256dh, zeig(r))
}

// ══ 7. Ausschalten ═════════════════════════════════════════════════════════
console.log('\n=== 7. Ausschalten ===')
{
  for (const [was, daten] of [
    ['ohne Angabe', {}], ['mit einer Kennung, die keine ist', { kennung: 'xyz' }],
    ['mit einer großgeschriebenen Kennung', { kennung: kennungVon(GA).toUpperCase() }],
    ['mit „alle" als Wort', { alle: 'ja' }], ['mit der Adresse statt der Kennung', { kennung: GA }],
  ]) {
    r = await sende(e1, PUSH, 'DELETE', daten)
    check(`Ausschalten ${was}: 400`, r.status === 400 && r.body.code === 'ungueltig', zeig(r))
  }
  check('… und nichts ist ausgeschaltet', await anzahlVon(eltern[1].id) === HOECHSTENS && (await spuren(eltern[1].id, 'delete')).length === 1,
    `${await anzahlVon(eltern[1].id)} Geräte, ${(await spuren(eltern[1].id, 'delete')).length} Zeile(n) im Protokoll (eine aus Abschnitt 5)`)

  r = await sende(e1, PUSH, 'DELETE', { kennung: kennungVon(GX) })
  check('Die Kennung eines FREMDEN Geräts schaltet nichts aus: 200, entfernt 0 — und das Gerät steht noch da',
    r.status === 200 && r.body.entfernt === 0 && r.body.geraete.length === HOECHSTENS && await anzahlVon(uM1.id) === 1, zeig(r))
  r = await sende(e1, PUSH, 'DELETE', { kennung: '0'.repeat(16) })
  check('Eine Kennung, die es nicht gibt: 200, entfernt 0', r.status === 200 && r.body.entfernt === 0 && await anzahlVon(eltern[1].id) === HOECHSTENS, zeig(r))
  check('Wo nichts ausgeschaltet wurde, steht auch nichts im Protokoll', (await spuren(eltern[1].id, 'delete')).length === 1)

  r = await sende(e1, PUSH, 'DELETE', { kennung: kennungVon(GA) })
  const rest = (await zeilenVon(eltern[1].id)).map(z => z.endpoint)
  check('Die eigene Kennung schaltet genau dieses Gerät aus',
    r.status === 200 && felder(r.body) === 'entfernt,geraete,ok' && r.body.entfernt === 1 && r.body.geraete.length === HOECHSTENS - 1
      && !rest.includes(GA) && rest.length === HOECHSTENS - 1, zeig(r))
  const s = await spuren(eltern[1].id, 'delete')
  check('… und das steht im Protokoll, mit der Zahl', s.length === 2 && s.some(z => z.details?.geraete === 1), `${s.length} Zeile(n)`)

  r = await sende(e1, PUSH, 'DELETE', { alle: true })
  check('„Alle ausschalten" nimmt die übrigen vier — und nur die eigenen',
    r.status === 200 && r.body.entfernt === HOECHSTENS - 1 && r.body.geraete.length === 0 && await anzahlVon(eltern[1].id) === 0 && await anzahlVon(uM1.id) === 1, zeig(r))
  check('… im Protokoll steht die Vier', (await spuren(eltern[1].id, 'delete')).some(z => z.details?.geraete === HOECHSTENS - 1))
  r = await sende(e1, PUSH, 'DELETE', { alle: true })
  check('Noch einmal „alle": entfernt 0, keine neue Zeile im Protokoll', r.status === 200 && r.body.entfernt === 0 && (await spuren(eltern[1].id, 'delete')).length === 3, zeig(r))
}

// ══ 8. Die Probe ═══════════════════════════════════════════════════════════
console.log('\n=== 8. Die Probe ===')
{
  // Ab hier hat KEIN Gerät dieser Prüfung mehr eine Adresse bei einem echten Dienst: Was über die Schnittstelle
  // eingetragen wurde, geht; an seine Stelle treten Zeilen von Hand, an deren Adresse der Server nicht schickt.
  // So kann eine Probe nichts hinausschicken — auch dann nicht, wenn ein eingebauter Fehler sie an fremde Geräte ließe.
  await prisma.kitaElterngeraet.deleteMany({ where: { endpoint: { contains: MARKE }, NOT: { endpoint: { startsWith: 'https://push.example.invalid/' } } } })
  await vonHand(eltern[3].id, 'probe-1', { createdAt: new Date('2026-01-05T09:00:00Z') })
  await vonHand(eltern[3].id, 'probe-2', { createdAt: new Date('2026-02-07T10:30:00Z') })
  await vonHand(eltern[2].id, 'probe-vater', { createdAt: new Date('2026-03-09T11:15:00Z') })
  await vonHand(uM1.id, 'mitarbeiterin')
  const echte = await prisma.kitaElterngeraet.count({
    where: { OR: [{ endpoint: { contains: MARKE } }, { userId: { in: KONTEN } }], NOT: { endpoint: { startsWith: 'https://push.example.invalid/' } } },
  })
  check('(Ausgangslage) Kein Gerät dieser Prüfung hat mehr eine Adresse bei einem echten Dienst — die Mutter von Bodo hat zwei von Hand, der Vater eines',
    echte === 0 && await anzahlVon(eltern[3].id) === 2 && await anzahlVon(eltern[2].id) === 1, `${echte} mit echter Adresse`)
  if (echte === 0) {
    const eingerichtet = Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY)
    r = await sende(e3, PROBE, 'POST', {})
    check('Die Probe antwortet mit vier Angaben', r.status === 200 && felder(r.body) === 'angenommen,eingerichtet,geraete,ok' && r.body.ok === true, zeig(r))
    check('Sie zählt die Geräte des EIGENEN Kontos — zwei, nicht die des Vaters eines anderen Kindes', r.body.geraete === 2, zeig(r))
    check('Angenommen hat keines: An diese Adressen schickt der Server nicht', r.body.angenommen === 0, zeig(r))
    check('„eingerichtet" sagt, ob der Server Schlüssel hat', r.body.eingerichtet === eingerichtet, `${r.body.eingerichtet} / Umgebung der Prüfung: ${eingerichtet}`)
    check('Die Geräte stehen danach noch da — eine Probe räumt nichts weg', await anzahlVon(eltern[3].id) === 2 && await anzahlVon(eltern[2].id) === 1)
    r = await sende(e3, PROBE, 'POST', {})
    check('Gleich noch einmal: 429 — eine Probe, nicht zwanzig', r.status === 429 && r.body.code === 'zu_schnell' && /warten Sie/.test(r.body.error ?? ''), zeig(r))
    r = await sende(e2, PROBE, 'POST', {})
    check('GEGENPROBE: Ein anderes Konto darf im selben Augenblick — die Bremse gilt je Konto', r.status === 200 && r.body.geraete === 1 && r.body.angenommen === 0, zeig(r))
  }
}

// ══ 9. In der Auskunft des Kindes ══════════════════════════════════════════
console.log('\n=== 9. In der Auskunft des Kindes ===')
{
  const block = async kindId => {
    const a = await hole(leitung, `/api/kita/kinder/${kindId}/auskunft`)
    const b = (a.body.bloecke ?? []).find(x => x.id === 'geraete')
    return { a, b, roh: JSON.stringify(a.body), abschnitt: JSON.stringify(b ?? null) }
  }
  // Die Mutter bekommt für diesen Abschnitt ein Gerät von Hand — älter als das des Vaters.
  await vonHand(eltern[1].id, 'auskunft-mutter', { createdAt: new Date('2026-01-20T07:05:00Z') })
  let { a, b, roh, abschnitt } = await block(anna)
  check('Die Auskunft für Anna nennt die Geräte BEIDER Eltern: zwei', a.status === 200 && b?.anzahl === 2 && b.bezeichnung === 'Geräte für Mitteilungen', `${a.status} ${JSON.stringify(b).slice(0, 200)}`)
  check('Je Gerät steht EINE Angabe da: seit wann', b?.daten.every(z => felder(z) === 'eingeschaltetAm') && b.zeilen.every(z => z.length === 1 && z[0].name === 'Eingeschaltet am'),
    JSON.stringify(b?.zeilen))
  check('… in Worten und in der Zeit des Betriebs, das ältere zuerst',
    b?.zeilen.map(z => z[0].wert).join(' | ') === '20.01.2026, 08:05 Uhr | 09.03.2026, 12:15 Uhr', b?.zeilen.map(z => z[0].wert).join(' | '))
  check('Keine Adresse und kein Schlüssel steht in der Auskunft — und im Abschnitt kein Konto',
    !roh.includes(MARKE) && !roh.includes('example.invalid') && !roh.includes('p256dh')
      && !abschnitt.includes(eltern[1].id) && !abschnitt.includes(eltern[2].id), abschnitt.slice(0, 200))
  ;({ a, b } = await block(bodo))
  check('Für Bodo sind es die zwei seiner Mutter', b?.anzahl === 2 && b.zeilen.map(z => z[0].wert).join(' | ') === '05.01.2026, 10:00 Uhr | 07.02.2026, 11:30 Uhr', JSON.stringify(b?.zeilen))
  ;({ a, b } = await block(emil))
  check('GEGENPROBE: Für Emil, an dem kein Zugang hängt, gibt es den Abschnitt nicht — er steht unter „keine Daten"',
    a.status === 200 && !b && (a.body.ohneDaten ?? []).includes('Geräte für Mitteilungen'), JSON.stringify(a.body.ohneDaten))
}

// ══ 10. Wenn der Zugang fällt ══════════════════════════════════════════════
console.log('\n=== 10. Wenn der Zugang fällt ===')
{
  check('(Ausgangslage) Die Mitarbeiterin hat ein Gerät, der Vater eines, die Mutter von Bodo zwei',
    await anzahlVon(uM1.id) === 1 && await anzahlVon(eltern[2].id) === 1 && await anzahlVon(eltern[3].id) === 2)

  r = await sende(leitung, `/api/kita/kontakte/${kVaterAnna}/zugang`, 'DELETE', {})
  check('GEGENPROBE: Der Vater verliert den Zugang zu EINEM seiner zwei Kinder — sein Gerät bleibt',
    r.status === 200 && await anzahlVon(eltern[2].id) === 1 && await prisma.user.count({ where: { id: eltern[2].id } }) === 1, zeig(r))
  r = await sende(leitung, `/api/kita/kontakte/${kVaterDora}/zugang`, 'DELETE', {})
  check('Mit dem zweiten Kind geht das Gerät sofort', r.status === 200 && await anzahlVon(eltern[2].id) === 0, zeig(r))
  check('… und das Konto, an dem nichts mehr hängt', await prisma.user.count({ where: { id: eltern[2].id } }) === 0)

  r = await sende(leitung, `/api/kita/kontakte/${kMutterCleo}/zugang`, 'DELETE', {})
  check('Auch das Gerät der Mitarbeiterin geht, als ihr der Eltern-Zugang entzogen wird — obwohl ihr Konto bleibt',
    r.status === 200 && await anzahlVon(uM1.id) === 0 && await prisma.user.count({ where: { id: uM1.id } }) === 1, zeig(r))
  r = await hole(m1, PUSH)
  check('… und sie kommt an die Mitteilungen nicht mehr heran', r.status === 403 && r.body.code === 'KEIN_KIND', zeig(r))

  // Ein anderer Weg zum selben Ende: Die Leitung widerruft den Kontakt.
  r = await sende(leitung, `/api/kita/kontakte/${kMutterBodo}`, 'PATCH', { aktion: 'widerrufen' })
  check('Auch wenn die Leitung den Kontakt widerruft, gehen die Geräte mit',
    r.status === 200 && await anzahlVon(eltern[3].id) === 0 && await prisma.user.count({ where: { id: eltern[3].id } }) === 0, zeig(r))
  check('Die Mutter von Anna hat mit alldem nichts zu tun: Ihr Gerät steht noch da', await anzahlVon(eltern[1].id) === 1)
}

// ══ 11. Der tägliche Lauf ══════════════════════════════════════════════════
console.log('\n=== 11. Der tägliche Lauf ===')
{
  // Einmal vorweg: Danach liegt beim Träger nichts mehr, was der Lauf von sich aus wegräumt.
  r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
  check('(Ausgangslage) Der Lauf läuft durch und nennt die Geräte in seinem Bericht', r.status === 200 && typeof r.body.bericht?.geraeteGeloescht === 'number', zeig(r))
  check('Der Lauf lässt das Gerät der Mutter stehen, an der ein Kind hängt', await anzahlVon(eltern[1].id) === 1)

  // Was liegen bleiben könnte, wenn das sofortige Aufräumen einmal nicht greift — hier von Hand hingelegt:
  await vonHand(KEIN_KONTO, 'lauf-ohne-konto')                         // ein Konto, das es nicht mehr gibt
  await vonHand(uF1.id, 'lauf-ohne-kind')                              // ein Konto, an dem kein Kind hängt
  await vonHand(uM1.id, 'lauf-mitarbeiterin')                          // die Mitarbeiterin, deren Zugang oben fiel
  await vonHand(KEIN_KONTO, 'lauf-anderer-traeger', { customerId: C }) // dasselbe bei einem ANDEREN Träger
  // … und ein Konto, das es nicht mehr gibt, auf das aber noch ein Kontakt zeigt (das Konto wurde woanders gelöscht).
  await kontakt(emil, 'Telefon Kontakt ohne Konto', GEIST)
  await vonHand(GEIST, 'lauf-geist')
  r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
  check('Der Lauf entfernt die Geräte, an deren Zugang kein Kind hängt: das ohne Konto, das der Fachkraft, das der Mitarbeiterin',
    r.status === 200 && await prisma.kitaElterngeraet.count({ where: { customerId: A, userId: { in: [KEIN_KONTO, uF1.id, uM1.id] } } }) === 0, zeig(r))
  check('… und das eines Kontos, das es nicht mehr gibt, obwohl noch ein Kontakt darauf zeigt', await anzahlVon(GEIST) === 0)
  check('GEGENPROBE: Das Gerät der Mutter mit Kind bleibt', await anzahlVon(eltern[1].id) === 1)
  check('GEGENPROBE: Beim anderen Träger rührt der Lauf nichts an', await prisma.kitaElterngeraet.count({ where: { customerId: C, endpoint: nirgendwo('lauf-anderer-traeger') } }) === 1)
  check('Im Bericht steht die Zahl: vier', r.body.bericht?.geraeteGeloescht === 4, zeig(r))
  r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
  check('Ein zweiter Lauf findet nichts mehr', r.status === 200 && r.body.bericht.geraeteGeloescht === 0, zeig(r))
}

// ══ 12. Endzustand ═════════════════════════════════════════════════════════
console.log('\n=== 12. Endzustand ===')
await endzustand()
check('Nichts bleibt zurück: kein Haus, keine Gruppe, kein Kind, kein Konto, kein Gerät, keine Protokollzeile',
  await prisma.location.count({ where: { id: H1 } }) === 0
    && await prisma.planningUnit.count({ where: { id: G1 } }) === 0
    && await prisma.kind.count({ where: { nachname: NACHNAME } }) === 0
    && await prisma.employee.count({ where: { id: { in: [F1, M1] } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0
    && await prisma.kitaElterngeraet.count({ where: { OR: [{ endpoint: { contains: MARKE } }, { userId: { in: [...KONTEN, KEIN_KONTO, GEIST] } }] } }) === 0
    && await prisma.auditLog.count({ where: { OR: [{ userId: { in: KONTEN } }, { entityType: 'KitaElterngeraet', customerId: A }] } }) === 0
    && await prisma.kitaZugriff.count({ where: { OR: [{ kindId: { in: ALLE } }, { userId: { in: KONTEN } }] } }) === 0)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
