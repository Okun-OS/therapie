// Nachweis §292: Die Schnittstelle der drei Jobbörsen, von vorn bis hinten.
//
//     node pruefungen/z-jobboersen.mjs
//
// WAS HIER GEPRÜFT WIRD
// Der ganze Weg: Schlüssel hinterlegen (und dabei prüfen lassen), Anzeigen
// samt Zählern holen, blättern, ablegen, der eigenen Stelle zuordnen,
// wieder lesen — und was passiert, wenn die Börse nicht mitspielt.
//
// GEGEN WAS
// Gegen eine NACHGEBAUTE Börse auf 127.0.0.1, die genau das spricht, was in
// der veröffentlichten Beschreibung steht (OpenAPI 3.1.0, „User Portal"
// 1.0.0): `GET /accounts` und `GET /job-ads-with-tracking` im Hydra-Format,
// Bearer-Token, 401 bei falschem Schlüssel, 422 ohne `accountId`.
//
// WARUM NICHT GEGEN DIE ECHTEN
// Weil es dafür einen Schlüssel eines zahlenden Kunden bräuchte und weil
// zwei der drei Anbieter aus diesem Land gar nicht antworten
// („Unfortunately, our service is not available in your country"). Eine
// Prüfung, die bei jedem Lauf von einem fremden Dienst abhängt, ist keine
// Prüfung, sondern ein Wetterbericht.
//
// Was das NICHT beweist: dass die echten Börsen sich genauso verhalten. Die
// nachgebaute kennt nur, was in der Beschreibung steht — mehr weiß ich auch
// nicht. Der erste Lauf gegen eine echte Börse steht aus.

import { createServer } from 'node:http'
import { pruefer, BASIS, login } from './helfer.mjs'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const { check, bilanz } = pruefer()

const SCHLUESSEL = 'pruef_schluessel_4f8a2b91'
const KONTO = { identifier: 'A-7', display: 'Beispielbetrieb Mitte' }

/* ──────────────────────────────────────────────────────────────────────
 * Die nachgebaute Börse
 * ────────────────────────────────────────────────────────────────────── */

let aufrufe = []

function anzeige(n, extra = {}) {
  return {
    jobId: `J-${n}`,
    accountId: KONTO.identifier,
    accountName: KONTO.display,
    externalOrderNr: null,
    jobTitle: `Nachweis-Stelle ${n}`,
    fromDate: '2026-11-01',
    toDate: '2026-12-31',
    displayLink: `https://example.invalid/job/${n}`,
    company: 'Beispielbetrieb GmbH',
    location: 'Köln',
    hasAddons: n === 1,
    trackingDataByPortal: {
      onlyPortal: {
        'Impressions': n * 1000,
        'Job View': n * 100,
        'Qualified Jobview': n * 10,
        'Application Action': n * 2,
        'Job Apply Completed': n,
      },
    },
    ...extra,
  }
}

/** Zwei Seiten zu je zwei Anzeigen — damit das Blättern wirklich läuft. */
const SEITEN = {
  1: [anzeige(1), anzeige(2)],
  2: [anzeige(3), anzeige(4, { externalOrderNr: null })],
}

const server = createServer((req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1')
  aufrufe.push(`${req.method} ${u.pathname}${u.search}`)

  const kopf = req.headers.authorization ?? ''
  const antwort = (status, koerper) => {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(koerper))
  }

  if (kopf !== `Bearer ${SCHLUESSEL}`) {
    return antwort(401, { message: 'Unauthenticated' })
  }

  if (u.pathname === '/kundenportal/api/accounts') {
    return antwort(200, { accounts: [KONTO] })
  }

  if (u.pathname === '/kundenportal/api/job-ads-with-tracking') {
    const konto = u.searchParams.get('accountId')
    if (!konto) {
      return antwort(422, {
        message: 'Validation error',
        errors: { accountId: ['Das Feld accountId ist erforderlich.'] },
      })
    }
    const seite = Number(u.searchParams.get('page') ?? '1')
    const daten = SEITEN[seite] ?? []
    return antwort(200, {
      'hydra:member': [{ amountOfJobs: 4, amountOfPages: 2, data: daten }],
      'hydra:totalItems': 4,
      'hydra:view': {
        'hydra:first': '/kundenportal/api/job-ads-with-tracking?page=1',
        'hydra:last': '/kundenportal/api/job-ads-with-tracking?page=2',
        'hydra:previous': seite > 1 ? '/kundenportal/api/job-ads-with-tracking?page=1' : null,
        'hydra:next': seite < 2
          ? `/kundenportal/api/job-ads-with-tracking?page=${seite + 1}` : null,
      },
    })
  }

  return antwort(404, { message: 'Not found' })
})

/*
 * §292 Eine FESTE Nummer, und sie steht auch beim Starten des Servers.
 *
 * Die Adressen der Börsen stehen im Programm fest — damit niemand über eine
 * Einstellung die Schlüssel der Kunden an einen eigenen Server umleiten
 * kann. Nur außerhalb der Produktion lässt sich das umbiegen, und dafür muss
 * der Server mit
 *
 *     JOBBOERSE_BASIS_YOURFIRM=http://127.0.0.1:4599/kundenportal/api
 *
 * gestartet worden sein. Ist er das nicht, sagt diese Prüfung das und wird
 * nicht etwa rot, als wäre das Programm kaputt.
 */
const PORT = 4599
await new Promise((fertig, schiefgelaufen) => {
  server.once('error', schiefgelaufen)
  server.listen(PORT, '127.0.0.1', fertig)
}).catch(f => {
  console.error(`Port ${PORT} ist belegt — die nachgebaute Börse kann nicht starten.`)
  console.error(String(f))
  process.exit(1)
})

/* ──────────────────────────────────────────────────────────────────────
 * Ausgangszustand: Die Börse „yourfirm" zeigt für diesen Lauf auf uns.
 * ────────────────────────────────────────────────────────────────────── */

const leitung = 'gf@beispielbetrieb.de'
const kunde = await prisma.user.findUnique({
  where: { email: leitung }, select: { customerId: true },
})
if (!kunde?.customerId) {
  console.error('Der Beispielbetrieb fehlt. Erst `npm run seed:schaufenster`.')
  process.exit(1)
}
const customerId = kunde.customerId

async function aufraeumen() {
  await prisma.jobboersenAnzeige.deleteMany({ where: { customerId } }).catch(() => {})
  await prisma.jobboersenZugang.deleteMany({ where: { customerId } }).catch(() => {})
  await prisma.stelle.deleteMany({ where: { customerId, titel: 'Nachweis-Stelle 1' } })
    .catch(() => {})
}
await aufraeumen()

/* Eine eigene Stelle, die zur Anzeige „Nachweis-Stelle 1" passt — für die
 * Zuordnung über Titel und Ort. */
const stelle = await prisma.stelle.create({
  data: {
    customerId, titel: 'Nachweis-Stelle 1', ort: 'Köln',
    slug: `nachweis-stelle-1-${Date.now()}`, status: 'veroeffentlicht',
  },
})

const keks = await login(leitung)
const ruf = (pfad, opt = {}) => fetch(`${BASIS}${pfad}`, {
  ...opt,
  headers: {
    ...(opt.body ? { 'Content-Type': 'application/json' } : {}),
    ...(opt.headers ?? {}), cookie: keks,
  },
})

try {
  /* ── Die Börsen werden überhaupt angeboten ──────────────────────────── */
  const liste = await ruf('/api/jobboersen').then(r => r.json())
  const ids = (liste.boersen ?? []).map(b => b.id).sort()
  check('Alle drei Börsen aus dem Auftrag stehen zur Verfügung',
    JSON.stringify(ids) === JSON.stringify(
      ['regio-jobanzeiger', 'stellenanzeigen', 'yourfirm']), JSON.stringify(ids))
  check('Und keine ist vorab eingerichtet',
    (liste.boersen ?? []).every(b => b.eingerichtet === false), 'sauber')

  /* ── Zeigt der Server überhaupt auf die nachgebaute Börse? ──────────── */
  aufrufe = []
  const probe = await ruf('/api/jobboersen', {
    method: 'PUT',
    body: JSON.stringify({ boerse: 'yourfirm', schluessel: 'probe' }),
  })
  await probe.text().catch(() => '')
  if (aufrufe.length === 0) {
    console.error('Der Server fragt nicht die nachgebaute Börse. Er muss mit')
    console.error(`  JOBBOERSE_BASIS_YOURFIRM=http://127.0.0.1:${PORT}/kundenportal/api`)
    console.error('gestartet sein. Diese Prüfung sagt dazu nichts — sie misst sonst nichts.')
    await aufraeumen()
    await prisma.$disconnect()
    server.close()
    process.exit(1)
  }
  check('Der Server spricht mit der nachgebauten Börse', aufrufe.length > 0,
    aufrufe[0])

  /* ── Ein falscher Schlüssel wird NICHT gespeichert ──────────────────── */
  const falsch = await ruf('/api/jobboersen', {
    method: 'PUT',
    body: JSON.stringify({ boerse: 'yourfirm', schluessel: 'falsch' }),
  })
  const falschText = await falsch.json().catch(() => ({}))
  check('Ein falscher Schlüssel wird abgelehnt', !falsch.ok, `HTTP ${falsch.status}`)
  check('Und die Meldung sagt, was zu tun ist',
    /Schlüssel|Kundenportal/.test(falschText.error ?? ''), falschText.error ?? '')

  /*
   * Die Gegenprobe, und sie ist der Kern dieser Entscheidung: Er darf auch
   * nicht HALB gespeichert sein. Ein Zugang, der „eingerichtet" aussieht und
   * nie etwas liefert, ist schlimmer als keiner.
   */
  const nachFalsch = await ruf('/api/jobboersen').then(r => r.json())
  check('Ein abgelehnter Schlüssel wird nicht abgelegt',
    (nachFalsch.boersen ?? []).every(b => b.eingerichtet === false), 'nichts gespeichert')

  /* ── Der richtige Schlüssel ─────────────────────────────────────────── */
  const gut = await ruf('/api/jobboersen', {
    method: 'PUT',
    body: JSON.stringify({ boerse: 'yourfirm', schluessel: SCHLUESSEL }),
  })
  const gutText = await gut.json().catch(() => ({}))
  check('Der richtige Schlüssel wird angenommen', gut.ok, `HTTP ${gut.status}`)
  check('Und das Konto kommt aus GET /accounts',
    gutText.gewaehlt?.accountId === KONTO.identifier,
    JSON.stringify(gutText.gewaehlt ?? null))

  /*
   * §292 DER SCHLÜSSEL DARF NIE WIEDER HERAUSKOMMEN. Weder über die Liste
   * noch sonst wo — in der Datenbank steht er verschlüsselt.
   */
  const nachGut = await ruf('/api/jobboersen').then(r => r.json())
  const roh = JSON.stringify(nachGut)
  check('Der Schlüssel steht in keiner Antwort', !roh.includes(SCHLUESSEL),
    roh.includes(SCHLUESSEL) ? 'STEHT DRIN' : 'nicht enthalten')
  const inDb = await prisma.jobboersenZugang.findFirst({ where: { customerId } })
  check('Und auch nicht im Klartext in der Datenbank',
    Boolean(inDb) && !inDb.schluessel.includes(SCHLUESSEL)
    && inDb.schluessel.startsWith('v1.'),
    inDb ? `${inDb.schluessel.slice(0, 12)}…` : 'kein Satz')
  check('Zum Wiedererkennen stehen nur die letzten Zeichen da',
    inDb?.schluesselEnde === '…2b91', String(inDb?.schluesselEnde))

  /* ── Abgleich: holen, blättern, ablegen, zuordnen ───────────────────── */
  aufrufe = []
  const abgleich = await ruf('/api/jobboersen/abgleich', { method: 'POST' })
  const erg = await abgleich.json().catch(() => ({}))
  const yf = (erg.ergebnisse ?? []).find(e => e.boerse === 'yourfirm')
  check('Der Abgleich läuft durch', abgleich.ok && yf?.ok === true,
    JSON.stringify(yf ?? erg))
  check('Alle vier Anzeigen von beiden Seiten sind da', yf?.anzeigen === 4,
    `${yf?.anzeigen} Anzeigen`)
  check('Es wurde wirklich geblättert',
    aufrufe.filter(a => a.includes('job-ads-with-tracking')).length === 2,
    aufrufe.join(' | '))
  check('Und die gemeldete Gesamtzahl stimmt mit dem Geholten überein',
    yf?.gemeldet === 4, `gemeldet ${yf?.gemeldet}`)

  /* ── Was abgelegt wurde ─────────────────────────────────────────────── */
  const gelesen = await ruf('/api/jobboersen/anzeigen').then(r => r.json())
  const eins = (gelesen.anzeigen ?? []).find(a => a.titel === 'Nachweis-Stelle 1')
  check('Die Zähler kommen vollständig an',
    JSON.stringify(eins?.zaehler) === JSON.stringify({
      eingeblendet: 1000, geoeffnet: 100, gelesen: 10, begonnen: 2, abgeschickt: 1,
    }), JSON.stringify(eins?.zaehler))
  check('Die Bewerbungsquote wird gerechnet', eins?.quote === 0.1, String(eins?.quote))
  check('Die Anzeige ist der eigenen Stelle zugeordnet',
    eins?.stelleId === stelle.id, `${eins?.stelleId} vs ${stelle.id}`)
  check('Und die Summe über alle vier stimmt',
    gelesen.summe?.abgeschickt === 1 + 2 + 3 + 4,
    JSON.stringify(gelesen.summe))

  /*
   * Die Gegenprobe zur Zuordnung: Die anderen drei Anzeigen haben keine
   * passende Stelle — und bekommen deshalb KEINE. Eine falsche Zuordnung
   * sähe aus wie eine Antwort.
   */
  const ohne = (gelesen.anzeigen ?? []).filter(a => a.titel !== 'Nachweis-Stelle 1')
  check('Ohne passende Stelle wird nichts zugeordnet',
    ohne.length === 3 && ohne.every(a => a.stelleId === null),
    ohne.map(a => `${a.titel}:${a.stelleId}`).join(', '))

  /* ── Verschwundene Anzeigen verschwinden auch bei uns ───────────────── */
  delete SEITEN[2]
  await ruf('/api/jobboersen/abgleich', { method: 'POST' })
  const danach = await ruf('/api/jobboersen/anzeigen').then(r => r.json())
  check('Was die Börse nicht mehr nennt, wird auch hier entfernt',
    (danach.anzeigen ?? []).length === 2,
    `${(danach.anzeigen ?? []).length} übrig`)

  /* ── Wenn die Börse streikt ─────────────────────────────────────────── */
  await new Promise(fertig => server.close(fertig))
  const kaputt = await ruf('/api/jobboersen/abgleich', { method: 'POST' })
  const kErg = await kaputt.json().catch(() => ({}))
  const kYf = (kErg.ergebnisse ?? []).find(e => e.boerse === 'yourfirm')
  check('Eine stumme Börse bricht den Abgleich nicht ab', kaputt.ok, `HTTP ${kaputt.status}`)
  check('Sie wird als Fehler gemeldet, nicht als „keine Anzeigen"',
    kYf?.ok === false && /erreichbar/i.test(kYf?.fehler ?? ''), kYf?.fehler ?? '')

  /*
   * Und das Wichtigste daran: Der letzte bekannte Stand bleibt stehen. Ein
   * Ausfall der Börse darf die Zahlen von gestern nicht löschen.
   */
  const nachAusfall = await ruf('/api/jobboersen/anzeigen').then(r => r.json())
  check('Der letzte Stand bleibt trotzdem sichtbar',
    (nachAusfall.anzeigen ?? []).length === 2,
    `${(nachAusfall.anzeigen ?? []).length} Anzeigen`)
  const standDanach = await ruf('/api/jobboersen').then(r => r.json())
  check('Und der Fehler steht am Zugang',
    /erreichbar/i.test((standDanach.boersen ?? [])
      .find(b => b.id === 'yourfirm')?.letzterFehler ?? ''),
    (standDanach.boersen ?? []).find(b => b.id === 'yourfirm')?.letzterFehler ?? '')

  /* ── Entfernen räumt beides weg ─────────────────────────────────────── */
  await ruf('/api/jobboersen?boerse=yourfirm', { method: 'DELETE' })
  const leer = await ruf('/api/jobboersen/anzeigen').then(r => r.json())
  check('Mit dem Zugang gehen die Zahlen — sie ließen sich nicht mehr auffrischen',
    (leer.anzeigen ?? []).length === 0, `${(leer.anzeigen ?? []).length} übrig`)
} finally {
  try { server.close() } catch { /* schon zu */ }
  await aufraeumen()
  await prisma.$disconnect()
}

const fails = bilanz()
process.exit(fails > 0 ? 1 : 0)
