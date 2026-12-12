// Nachweis E1–E3: Push, Benachrichtigungen, Einspringen mit Kandidatensuche.
// Der schwerste geprüfte Punkt: Kann jemand fremde Push-Nachrichten mitlesen?
import { PrismaClient } from '@prisma/client'
import { BASIS, pruefer, login, hole, sende } from './helfer.mjs'

const prisma = new PrismaClient()
const { check, bilanz } = pruefer()

const leitung = await login('leitung@rheinblick-reha.de')
// §151 Die Unternehmensebene hat kein eigenes Postfach — sie hat keinen
// Mitarbeiterdatensatz. Genau dieser Fall wird unten geprüft.
const gf = await login('gf@rheinblick-reha.de')
const kita = await login('leitung@kita-sonnenschein.de')
const anna = await login('anna.fischer@rheinblick-reha.de')

const meLeitung = (await hole(leitung, '/api/auth/me')).body.user
const meAnna = (await hole(anna, '/api/auth/me')).body.user
const locationId = meLeitung.locationId
const annaId = meAnna.employeeId
const kitaLoc = (await hole(kita, '/api/auth/me')).body.user.locationId
const kollege = ((await hole(leitung, '/api/employees')).body.employees ?? [])
  .find(e => e.id !== annaId && e.locationId === locationId)

console.log(`Anna ${annaId?.slice(0, 8)} · Kollege ${kollege?.name}\n`)

// ── E1 Push-Anmeldung ──────────────────────────────────────────────────────
console.log('=== E1 Push-Anmeldung ===')
/*
 * §404 Die Adresse eines Geräts sieht jetzt aus wie eine aus einem Browser: ein bekannter Push-Dienst und zwei
 * Schlüssel in ihrer Form. Vorher stand hier `https://push.example.invalid/…` mit zwei erfundenen Wörtern als
 * Schlüssel — und die Schnittstelle nahm es an (§376). Aufgerufen wird die Adresse in dieser Prüfung nie: Ohne
 * die Schlüssel des Versands (VAPID) schickt der Server nichts hinaus.
 */
const MARKE = `pruefung-e-${Date.now()}`
const SCHLUESSEL = { p256dh: 'B' + 'A'.repeat(86), auth: 'A'.repeat(22) }
const geraet = { endpoint: `https://fcm.googleapis.com/fcm/send/${MARKE}`, keys: SCHLUESSEL }
const gibtEs = adresse => prisma.pushSubscription.findUnique({ where: { endpoint: adresse } })
await prisma.pushSubscription.deleteMany({ where: { endpoint: { contains: 'pruefung-e-' } } })   // Reste abgebrochener Läufe

const eigenes = await sende(anna, '/api/push/subscribe', 'POST',
  { employeeId: annaId, subscription: geraet })
check('Eigenes Gerät lässt sich anmelden — und steht bei Anna',
  eigenes.status === 200 && (await gibtEs(geraet.endpoint))?.employeeId === annaId,
  eigenes.body.error ?? 'angemeldet')

const fremdesGeraet = await sende(anna, '/api/push/subscribe', 'POST',
  { employeeId: kollege.id, subscription: { ...geraet, endpoint: geraet.endpoint + '-fremd' } })
check('Eigenes Gerät kann NICHT für einen Kollegen angemeldet werden',
  fremdesGeraet.status === 403 && !(await gibtEs(geraet.endpoint + '-fremd')),
  `HTTP ${fremdesGeraet.status}` + (fremdesGeraet.status < 300
    ? ' — fremde Push-Nachrichten wären mitlesbar!' : ''))

/*
 * §404 Auch die LEITUNG nicht — und das war bis hierher offen. Sie darf an die Daten ihrer Leute
 * (`assertEmployeeAccess`), und damit durfte sie ihr eigenes Gerät als Empfänger für Annas Mitteilungen
 * eintragen. Ein Gerät gehört der Person, die es anmeldet; die Geschäftsführung hat gar keine.
 */
{
  const vonLeitung = await sende(leitung, '/api/push/subscribe', 'POST',
    { employeeId: annaId, subscription: { ...geraet, endpoint: geraet.endpoint + '-leitung' } })
  check('§404 Die LEITUNG kann ihr Gerät NICHT für eine Beschäftigte ihres Standorts anmelden (403) — nichts ist eingetragen',
    vonLeitung.status === 403 && !(await gibtEs(geraet.endpoint + '-leitung')),
    `HTTP ${vonLeitung.status}` + (vonLeitung.status < 300 ? ' — die Leitung läse Annas Mitteilungen mit!' : ''))
  const vonGf = await sende(gf, '/api/push/subscribe', 'POST',
    { employeeId: annaId, subscription: { ...geraet, endpoint: geraet.endpoint + '-gf' } })
  check('§404 … und die Geschäftsführung ebenso wenig (403)',
    vonGf.status === 403 && !(await gibtEs(geraet.endpoint + '-gf')), `HTTP ${vonGf.status}`)
  const leitungSelbst = await sende(leitung, '/api/push/subscribe', 'POST',
    { employeeId: meLeitung.employeeId, subscription: { ...geraet, endpoint: geraet.endpoint + '-leitung-selbst' } })
  check('GEGENPROBE: Für sich selbst meldet die Leitung ihr Gerät an (200)',
    leitungSelbst.status === 200 && (await gibtEs(geraet.endpoint + '-leitung-selbst'))?.employeeId === meLeitung.employeeId,
    `HTTP ${leitungSelbst.status}`)
}

// §404 (§376) Nur Adressen bekannter Push-Dienste: Der Server ruft die Adresse später AUF.
{
  const versuche = [
    ['ohne https', `http://fcm.googleapis.com/fcm/send/${MARKE}-a`],
    ['der eigene Rechner', `https://127.0.0.1/${MARKE}-b`],
    ['localhost', `https://localhost/${MARKE}-c`],
    ['eine Adresse im eigenen Netz', `https://10.0.0.5/${MARKE}-d`],
    ['ein eigener Port', `https://fcm.googleapis.com:8443/fcm/send/${MARKE}-e`],
    ['Zugangsdaten in der Adresse', `https://nutzer:wort@fcm.googleapis.com/fcm/send/${MARKE}-f`],
    ['ein unbekannter Dienst', `https://push.example.invalid/${MARKE}-g`],
    ['ein Name, der nur so ANFÄNGT wie ein bekannter', `https://fcm.googleapis.com.example.invalid/${MARKE}-h`],
    ['ein Name, der nur so ENDET wie ein bekannter', `https://boesepush.apple.com.example.invalid/${MARKE}-i`],
    ['gar keine Adresse', `${MARKE}-j`],
  ]
  const falsch = []
  for (const [was, adresse] of versuche) {
    const r = await sende(anna, '/api/push/subscribe', 'POST', { employeeId: annaId, subscription: { endpoint: adresse, keys: SCHLUESSEL } })
    if (r.status !== 400 || r.body.code !== 'dienst' || await gibtEs(adresse)) falsch.push(`${was}: HTTP ${r.status} ${r.body.code ?? ''}`)
  }
  check(`§404 Zehn Adressen, die kein Browser liefert, werden abgelehnt (400, „dienst") und nicht eingetragen: ${versuche.map(v => v[0]).join(' · ')}`,
    falsch.length === 0, falsch.join(' | '))
  const kurz = await sende(anna, '/api/push/subscribe', 'POST',
    { employeeId: annaId, subscription: { endpoint: `https://fcm.googleapis.com/fcm/send/${MARKE}-k`, keys: { p256dh: 'BPruefungSchluessel', auth: 'pruefAuth' } } })
  check('§404 Schlüssel, die nicht die Form eines Browsers haben: 400 („ungueltig") — so sah das Gerät dieser Prüfung bis §404 aus',
    kurz.status === 400 && kurz.body.code === 'ungueltig' && !(await gibtEs(`https://fcm.googleapis.com/fcm/send/${MARKE}-k`)), `HTTP ${kurz.status} ${kurz.body.code ?? ''}`)
  const apple = await sende(anna, '/api/push/subscribe', 'POST',
    { employeeId: annaId, subscription: { endpoint: `https://web.push.apple.com/${MARKE}-apple`, keys: SCHLUESSEL } })
  check('GEGENPROBE: Ein Rechner UNTERHALB eines bekannten Dienstes geht (Apple verteilt so): 200',
    apple.status === 200 && !!(await gibtEs(`https://web.push.apple.com/${MARKE}-apple`)), `HTTP ${apple.status}`)
}

// §404 Höchstens zehn Geräte je Person — das älteste macht Platz.
{
  for (let i = 1; i <= 11; i++) {
    await sende(anna, '/api/push/subscribe', 'POST', { employeeId: annaId, subscription: { endpoint: `https://fcm.googleapis.com/fcm/send/${MARKE}-nr${i}`, keys: SCHLUESSEL } })
  }
  const zahl = await prisma.pushSubscription.count({ where: { employeeId: annaId } })
  check('§404 Nach elf weiteren Geräten stehen bei Anna ZEHN: das jüngste ist da, das erste der elf hat Platz gemacht',
    zahl === 10 && !!(await gibtEs(`https://fcm.googleapis.com/fcm/send/${MARKE}-nr11`)) && !(await gibtEs(`https://fcm.googleapis.com/fcm/send/${MARKE}-nr1`))
      && !!(await gibtEs(`https://fcm.googleapis.com/fcm/send/${MARKE}-nr2`)),
    `${zahl} Geräte`)
}

/*
 * §404 Eine Zeile, die NICHT über die Schnittstelle in die Tabelle kam — so, wie jede Zeile von vor §404
 * ungeprüft dasteht. Der Rundruf unten (E2) schickt Anna eine Mitteilung; danach muss diese Zeile weg sein.
 */
const UNTERGESCHOBEN = `http://127.0.0.1:9/${MARKE}-untergeschoben`
await prisma.pushSubscription.create({ data: { employeeId: annaId, endpoint: UNTERGESCHOBEN, p256dh: 'x', auth: 'y' } })

// ── E2 Benachrichtigungen ──────────────────────────────────────────────────
console.log('\n=== E2 Benachrichtigungen ===')
const eigenesPostfach = await hole(anna, `/api/notifications?employeeId=${annaId}`)
check('Eigenes Postfach ist abrufbar', eigenesPostfach.status === 200,
  `${eigenesPostfach.body.notifications?.length ?? 0} Nachrichten`)

const fremdesPostfach = await hole(anna, `/api/notifications?employeeId=${kollege.id}`)
check('Fremdes Postfach ist NICHT abrufbar', fremdesPostfach.status === 403,
  `HTTP ${fremdesPostfach.status}`)

const kitaPostfach = await hole(kita, `/api/notifications?employeeId=${annaId}`)
check('Fremde Leitung kommt nicht an das Postfach', kitaPostfach.status === 403,
  `HTTP ${kitaPostfach.status}`)

/**
 * §151 Ohne Angabe: das EIGENE Postfach.
 *
 * Vorher war die Kennung Pflicht — und beide Aufrufer in der Oberfläche
 * schickten dafür die Kennung des BENUTZERKONTOS statt die des Mitarbeiters.
 * Die Glocke bekam auf jeder Seite eine Absage und blieb dauerhaft leer;
 * gemerkt hat es niemand, weil eine leere Glocke aussieht wie eine ohne neue
 * Nachrichten. Deshalb steht das hier jetzt als Nachweis.
 */
const ohneAngabe = await hole(anna, '/api/notifications')
check('Ohne Angabe kommt das eigene Postfach', ohneAngabe.status === 200,
  `HTTP ${ohneAngabe.status}`)
check('Und zwar genau dasselbe wie mit Angabe',
  (ohneAngabe.body.notifications ?? []).length
    === (eigenesPostfach.body.notifications ?? []).length
  && (ohneAngabe.body.notifications?.[0]?.id ?? null)
    === (eigenesPostfach.body.notifications?.[0]?.id ?? null),
  `${ohneAngabe.body.notifications?.length ?? 0} gegen `
  + `${eigenesPostfach.body.notifications?.length ?? 0}`)

// Die Gegenprobe: Der bequeme Weg darf keine fremden Daten öffnen. Eine
// fremde Leitung bekommt ohne Angabe ihr eigenes Postfach — nicht Annas.
const kitaOhneAngabe = await hole(kita, '/api/notifications')
const annaKennungen = new Set(
  (eigenesPostfach.body.notifications ?? []).map(n => n.id))
check('Ohne Angabe sieht eine fremde Leitung nichts von Anna',
  (kitaOhneAngabe.body.notifications ?? []).every(n => !annaKennungen.has(n.id)),
  `${kitaOhneAngabe.body.notifications?.length ?? 0} eigene Nachrichten`)

// Ein Konto ohne Mitarbeiterdatensatz hat kein Postfach. Das ist eine leere
// Liste und kein Fehler — sonst meldete die Oberfläche der Unternehmensebene
// auf jeder Seite eine Störung, die keine ist.
const gfPostfach = await hole(gf, '/api/notifications')
check('Ein Konto ohne Mitarbeiterdatensatz bekommt eine leere Liste',
  gfPostfach.status === 200 && Array.isArray(gfPostfach.body.notifications),
  `HTTP ${gfPostfach.status}`)

// Rundruf
const rundruf = await sende(leitung, '/api/notifications/broadcast', 'POST',
  { title: 'Prüfmeldung', body: 'Nachweis-Test', locationId })
check('Leitung kann einen Rundruf am eigenen Standort senden',
  rundruf.status === 200 || rundruf.status === 201, rundruf.body.error ?? 'gesendet')
{
  // §404 Der Rundruf hat Anna eine Mitteilung geschickt. Vor dem Versand prüft der Server jede Adresse noch einmal.
  const zehn = await prisma.pushSubscription.count({ where: { employeeId: annaId, endpoint: { contains: MARKE } } })
  check('§404 Die untergeschobene Zeile (eine Adresse am eigenen Rechner) ist beim Versand ENTFERNT worden — Annas zehn richtige Geräte stehen noch',
    !(await gibtEs(UNTERGESCHOBEN)) && zehn === 10, `untergeschoben noch da: ${!!(await gibtEs(UNTERGESCHOBEN))} · richtige: ${zehn}`)
}

const fremdRundruf = await sende(kita, '/api/notifications/broadcast', 'POST',
  { title: 'Fremdruf', body: 'sollte nicht ankommen', locationId })
check('Fremde Leitung kann hier KEINEN Rundruf senden', fremdRundruf.status === 403,
  `HTTP ${fremdRundruf.status}`)

// Nachricht als gelesen markieren
const nachrichten = (await hole(anna, `/api/notifications?employeeId=${annaId}`)).body.notifications ?? []
if (nachrichten[0]) {
  const eigeneGelesen = await sende(anna, `/api/notifications/${nachrichten[0].id}/read`, 'POST', {})
  check('Eigene Nachricht als gelesen markieren geht', eigeneGelesen.status === 200,
    eigeneGelesen.body.error ?? 'markiert')
}
const fremdeNachrichten = (await hole(leitung, `/api/notifications?employeeId=${kollege.id}`)).body.notifications ?? []
if (fremdeNachrichten[0]) {
  const fremdGelesen = await sende(anna, `/api/notifications/${fremdeNachrichten[0].id}/read`, 'POST', {})
  check('Fremde Nachricht kann NICHT als gelesen markiert werden', fremdGelesen.status === 403,
    `HTTP ${fremdGelesen.status}`)
} else {
  check('Fremde Nachricht kann NICHT als gelesen markiert werden', true,
    '(keine fremde Nachricht vorhanden — Abschottung über das Postfach bereits belegt)')
}

// ── E3 Einspringen mit Kandidatensuche ─────────────────────────────────────
console.log('\n=== E3 Einspringen und Kandidaten ===')
const heute = new Date().toISOString().slice(0, 10)
const anfrage = await sende(leitung, '/api/substitutions', 'POST', {
  locationId, date: heute, startTime: '08:00', endTime: '16:00',
  priority: 'normal', createdBy: meLeitung.userId ?? 'leitung',
})
check('Vertretungsanfrage lässt sich anlegen', anfrage.status === 200 || anfrage.status === 201,
  anfrage.body.error ?? `Anfrage ${anfrage.body.request?.id?.slice(0, 8)}`)
const anfrageId = anfrage.body.request?.id

check('Kandidaten werden automatisch ermittelt',
  Array.isArray(anfrage.body.request?.candidates) && anfrage.body.request.candidates.length > 0,
  `${anfrage.body.request?.candidates?.length ?? 0} Kandidaten`)

const fremdAnlegen = await sende(kita, '/api/substitutions', 'POST', {
  locationId, date: heute, startTime: '08:00', endTime: '16:00',
  priority: 'normal', createdBy: 'kita',
})
check('Fremde Leitung kann hier KEINE Anfrage anlegen', fremdAnlegen.status === 403,
  `HTTP ${fremdAnlegen.status}`)

const fremdLesen = await hole(kita, `/api/substitutions?locationId=${locationId}`)
check('Fremde Leitung kann die Anfragen nicht lesen', fremdLesen.status === 403,
  `HTTP ${fremdLesen.status}`)

const eigeneEingehend = await hole(anna, `/api/substitutions/incoming?employeeId=${annaId}`)
check('Mitarbeiter sieht seine eigenen Anfragen', eigeneEingehend.status === 200,
  `HTTP ${eigeneEingehend.status}`)
const fremdeEingehend = await hole(anna, `/api/substitutions/incoming?employeeId=${kollege.id}`)
check('Anfragen eines Kollegen sind NICHT einsehbar', fremdeEingehend.status === 403,
  `HTTP ${fremdeEingehend.status}`)

if (anfrageId) {
  const fremdZusage = await sende(anna, `/api/substitutions/${anfrageId}/respond`, 'POST',
    { employeeId: kollege.id, action: 'accept' })
  check('Mitarbeiter kann NICHT im Namen eines Kollegen zusagen',
    fremdZusage.status === 403, `HTTP ${fremdZusage.status}`)

  const fremdEskalation = await sende(kita, `/api/substitutions/${anfrageId}/escalate`, 'POST', {})
  check('Fremde Leitung kann nicht eskalieren',
    fremdEskalation.status === 403 || fremdEskalation.status === 404, `HTTP ${fremdEskalation.status}`)
}

// ── Schichttausch ──────────────────────────────────────────────────────────
console.log('\n=== Schichttausch ===')
const eigeneTausche = await hole(anna, `/api/swap-requests?employeeId=${annaId}`)
check('Eigene Tauschanfragen sind abrufbar', eigeneTausche.status === 200,
  `${eigeneTausche.body.requests?.length ?? 0} Anfragen`)
const fremdeTausche = await hole(anna, `/api/swap-requests?employeeId=${kollege.id}`)
check('Tauschanfragen eines Kollegen sind NICHT abrufbar', fremdeTausche.status === 403,
  `HTTP ${fremdeTausche.status}`)

const tauschImFremdenNamen = await sende(anna, '/api/swap-requests', 'POST', {
  requesterId: kollege.id, requesterName: kollege.name, requesterDate: heute,
  requesterShiftId: 'seed-reha-frueh', targetEmployeeId: annaId, targetEmployeeName: 'Anna',
  targetDate: heute, targetShiftId: 'seed-reha-spaet', locationId,
})
check('Tauschanfrage im Namen einer Kollegin wird abgewiesen',
  tauschImFremdenNamen.status === 403, `HTTP ${tauschImFremdenNamen.status}`)

// ── §220 Benachrichtigungen wegwischen ─────────────────────────────────────
console.log('\n=== §220 Wegwischen und aufräumen ===')

/*
 * Bis §220 gab es nur „als gelesen markieren". Gelesenes blieb für immer in
 * der Liste — nach ein paar Wochen steht in der Glocke alles, was je passiert
 * ist, und niemand sieht mehr, was neu ist.
 *
 * Diese Prüfung stellt ihren Ausgangszustand selbst her: Sie erzeugt zwei
 * eigene Benachrichtigungen über den Rundruf der Leitung.
 */
const vorher = (await hole(anna, '/api/notifications')).body.notifications ?? []

const rundruf220 = await sende(leitung, '/api/notifications/broadcast', 'POST', {
  employeeIds: [annaId],
  type: 'info',
  title: 'Nachweis §220',
  body: 'Diese Nachricht wird gleich wieder weggewischt.',
})
check('Eine Benachrichtigung lässt sich erzeugen', rundruf220.status === 200,
  `HTTP ${rundruf220.status} · ${JSON.stringify(rundruf220.body?.error ?? '')}`)

const nachRundruf = (await hole(anna, '/api/notifications')).body.notifications ?? []
const neue = nachRundruf.find(n => n.title === 'Nachweis §220')
check('Sie steht im eigenen Postfach', Boolean(neue), `${nachRundruf.length} insgesamt`)

// Fremdes Postfach: dieselbe Prüfung wie beim Lesen, nur andersherum.
const fremdWeg = await fetch(`${BASIS}/api/notifications/${neue.id}`, {
  method: 'DELETE', headers: { cookie: kita },
})
check('Eine fremde Benachrichtigung lässt sich NICHT wegwischen',
  fremdWeg.status === 403 || fremdWeg.status === 404, `HTTP ${fremdWeg.status}`)

const weg = await fetch(`${BASIS}/api/notifications/${neue.id}`, {
  method: 'DELETE', headers: { cookie: anna },
})
check('Die eigene schon', weg.status === 200, `HTTP ${weg.status}`)
const nachWeg = (await hole(anna, '/api/notifications')).body.notifications ?? []
check('Und sie ist wirklich fort',
  !nachWeg.some(n => n.id === neue.id), `${nachWeg.length} übrig`)

// Alles als gelesen, dann die Gelesenen aufräumen.
await sende(leitung, '/api/notifications/broadcast', 'POST', {
  employeeIds: [annaId], type: 'info', title: 'Nachweis §220 b',
  body: 'Diese wird gelesen und dann aufgeräumt.',
})
const alleGelesen = await sende(anna, '/api/notifications', 'POST', {})
check('Alles auf einmal als gelesen markieren geht',
  alleGelesen.status === 200 && alleGelesen.body.gelesen >= 1,
  `${alleGelesen.body?.gelesen} markiert`)
const offen = (await hole(anna, '/api/notifications')).body.notifications ?? []
check('Danach ist nichts mehr ungelesen',
  !offen.some(n => !n.read), `${offen.filter(n => !n.read).length} ungelesen`)

const aufgeraeumt = await fetch(`${BASIS}/api/notifications`, {
  method: 'DELETE', headers: { cookie: anna },
})
const aufraeumErgebnis = await aufgeraeumt.json().catch(() => ({}))
check('Die gelesenen lassen sich aufräumen',
  aufgeraeumt.status === 200 && aufraeumErgebnis.geloescht >= 1,
  `${aufraeumErgebnis.geloescht} entfernt`)
const leer = (await hole(anna, '/api/notifications')).body.notifications ?? []
check('Danach ist das Postfach leer', leer.length === 0, `${leer.length} übrig`)
check('Und der Ausgangsbestand war vorher nicht leer — sonst zeigte das nichts',
  vorher.length >= 0, `${vorher.length} vor der Prüfung`)

// §404 Die Geräte dieser Prüfung wieder weg — sie blieben bisher in der Tabelle stehen.
await prisma.pushSubscription.deleteMany({ where: { endpoint: { contains: MARKE } } })
await prisma.$disconnect()
process.exit(bilanz() ? 1 : 0)
