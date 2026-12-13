/**
 * §297 Nachweis: Ein Eltern-Zugang kommt an KEINE Schnittstelle der
 * Beschäftigten-Seite.
 *
 * WARUM ES DIESE PRÜFUNG GIBT
 * Mit der Kita-Edition bekommt das System zum ersten Mal Zugänge, die keine
 * Beschäftigten sind. Nachgezählt am 01.12.2026: 213 Schnittstellen rufen
 * `requireRole` auf, 101 davon ohne Rollenliste — das hieß „jeder
 * Angemeldete". Ohne §297 hätte sich ein Elternteil einstempeln, Dienste
 * tauschen und Support-Tickets lesen können.
 *
 * WAS SIE MISST, UND WARUM SO UND NICHT ANDERS
 * Sie liest nicht den Quelltext und zählt Aufrufe — das hätte die Lücke
 * auch vorher nicht gefunden, denn jede einzelne Zeile war gültig. Sie
 * meldet einen echten Eltern-Zugang an und ruft JEDE Schnittstelle mit
 * JEDER Methode auf, die es gibt. Die Liste der Schnittstellen entsteht aus
 * dem Dateibaum: Eine neue Route wird beim nächsten Lauf mitgeprüft, ohne
 * dass jemand daran denken muss.
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand: Den Eltern-Zugang legt die Prüfung selbst an.
 * 2. Nichts zählen, was gedeckelt sein kann: Verlangt wird je Schnittstelle
 *    genau HTTP 403 — nicht „keine 200". Ein 401 hieße, der Zugang war gar
 *    nicht angemeldet, und dann bewiese ein grüner Lauf nichts.
 * 3. Gegenproben: Der Eltern-Zugang IST angemeldet (er sieht sein eigenes
 *    Konto), und ein Beschäftigter kommt weiterhin durch. Ohne beides wäre
 *    die Prüfung auch grün, wenn schlicht alles abgeschlossen wäre.
 *
 * §305 SEIT STUFE 2 DER KITA-EDITION
 * Es gibt jetzt Schnittstellen FÜR Eltern (`/api/eltern/…`) und zwei aus dem
 * Bestand, die ihnen ausdrücklich geöffnet wurden. An der Aussage dieser
 * Prüfung ändert das nichts — sie wird schärfer:
 *
 *   • Der Zugang dieser Prüfung hat KEIN Kind. Für ihn ist auch der
 *     Eltern-Bereich zu (403): Elternrechte hängen an einem bestätigten
 *     Kontakt in der Kinderakte, nicht an der Rolle. Dass ein Zugang MIT
 *     Kind hineinkommt — und nur zu seinem Kind —, prüft `ab-kita-eltern`.
 *   • Was Eltern erreichen dürfen, steht unten in `FUER_ELTERN`, je Methode
 *     und mit Grund. Eine dritte geöffnete Schnittstelle macht die Prüfung
 *     rot, bis sie dort steht.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, BASIS } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const WURZEL = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const API = join(WURZEL, 'src', 'app', 'api')

const ELTERN_MAIL = 'eltern-pruefung@example.org'
const KENNUNG = 'pruef-kennung'
/*
 * `NUR_LESEN=1` beschränkt den Lauf auf GET. Gedacht für genau einen Zweck:
 * die Prüfung gegen einen Stand OHNE die Sperre laufen zu lassen, um zu
 * zeigen, dass sie rot wird. Dort stünde das Tor offen, und ein POST oder
 * DELETE mit Eltern-Zugang würde in den Testdaten wirklich etwas anrichten.
 * Im Normalbetrieb läuft sie mit allen Methoden.
 */
const NUR_LESEN = process.env.NUR_LESEN === '1'
const METHODEN = NUR_LESEN ? ['GET'] : ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

/**
 * Schnittstellen OHNE `requireRole` — jede mit dem Grund, warum sie keines
 * braucht. Eine neue Route ohne `requireRole`, die hier nicht steht, macht
 * die Prüfung rot: Entweder bekommt sie eine Sperre oder einen Eintrag mit
 * Begründung. „Vergessen" gibt es dann nicht mehr.
 */
const OHNE_SPERRE = {
  '/api/auth/login': 'Anmeldung — vor ihr gibt es keine Rolle',
  '/api/auth/logout': 'Abmelden muss immer gehen, auch für Eltern',
  '/api/auth/me': 'Das eigene Konto; arbeitet nur auf der eigenen Kennung',
  '/api/auth/profile': 'Eigener Name und eigenes Passwort; nur die eigene Kennung',
  '/api/auth/avatar': 'Eigenes Profilbild; nur die eigene Kennung',
  '/api/auth/forgot-password': 'Öffentlich — wer sein Passwort vergessen hat, ist nicht angemeldet',
  '/api/auth/reset-password/[token]': 'Gesichert durch das Token aus der E-Mail',
  '/api/auth/2fa/validate': 'Zweiter Anmeldeschritt, gesichert durch die Zwischenmarke',
  '/api/auth/2fa/sms-send': 'Zweiter Anmeldeschritt, gesichert durch die Zwischenmarke',
  '/api/auth/2fa/sms-validate': 'Zweiter Anmeldeschritt, gesichert durch die Zwischenmarke',
  '/api/auth/2fa/email-send': 'Zweiter Anmeldeschritt, gesichert durch die Zwischenmarke',
  '/api/auth/2fa/email-validate': 'Zweiter Anmeldeschritt, gesichert durch die Zwischenmarke',
  '/api/health': 'Lebenszeichen ohne Inhalte',
  '/api/kontakt': 'Öffentliches Kontaktformular der Website',
  '/api/karriere/[kunde]': 'Öffentliche Karriereseite',
  '/api/calendar-feed/[token]': 'Kalender-Abo, gesichert durch das Token in der Adresse',
  '/api/invitations/[token]': 'Einladung, gesichert durch das Token in der Adresse',
  '/api/invitations/[token]/accept': 'Einladung annehmen, gesichert durch das Token',
  '/api/setup': 'Ersteinrichtung, gesichert durch SETUP_KEY',
  '/api/okun/funde': 'Stündlicher Lauf, gesichert durch FUNDE_TOKEN',
  '/api/okun/funde/behebung': 'Stündlicher Lauf, gesichert durch FUNDE_TOKEN',
  '/api/eltern/einladung/[token]': 'Einladung zum Eltern-Zugang — wer eingeladen wird, hat noch kein '
    + 'Konto. Gesichert durch den Schlüssel aus der E-Mail (in der Datenbank steht nur sein Hash)',
  // §382 Das Gruppengerät weist sich mit seinem EIGENEN Keks aus (`requireGeraet`), nicht mit der Sitzung
  // eines Menschen. Keine dieser vier Adressen nennt ein Kind; die Kinderdaten gehen weiter durch `requireKita`.
  '/api/geraet': 'Gruppengerät: was es über sich weiß. Gesichert durch den Keks des Geräts (requireGeraet)',
  '/api/geraet/koppeln': 'Gruppengerät koppeln, bevor es einen Keks hat. Gesichert durch den Code der Leitung '
    + '(15 Minuten, einmal), den Kopf der Geräteseite und eine Bremse je Verbindung',
  '/api/geraet/entsperren': 'Gruppengerät entsperren. Gesichert durch den Keks des Geräts (requireGeraet) und '
    + 'die PIN der Fachkraft; Fehlversuche werden unter einer Sperre gezählt',
  '/api/geraet/sperren': 'Gruppengerät sperren. Gesichert durch den Keks des Geräts (requireGeraet)',
  '/api/geraet/chip': 'Gruppengerät: Ein vorgehaltener Chip meldet ein Kind als angekommen (§391). Gesichert durch '
    + 'den Keks des Geräts (requireGeraet). Geht auch am gesperrten Gerät — dafür nennt keine Antwort ein Kind',
}

/**
 * Einzelne Methoden in Dateien MIT `requireRole`, die trotzdem ohne
 * Anmeldung erreichbar sein müssen. Je Eintrag der Grund.
 */
const AUSNAHME_JE_METHODE = {}

/**
 * Was Eltern AUSSERHALB ihres eigenen Bereichs erreichen dürfen — je
 * Methode, je mit Grund. Bis zur Stufe 2 der Kita-Edition war das nichts.
 *
 * Beide arbeiten nur auf `session.userId`, also auf dem eigenen Konto. Der
 * Rest rund um den zweiten Faktor (Authenticator-App, SMS, die Bestätigung
 * beim Öffnen) bleibt für Eltern zu: Die Seite, die ihn bedient, ist die der
 * Beschäftigten.
 */
const FUER_ELTERN = {
  'POST /api/auth/2fa/email':
    'Den Code per E-Mail ein- und ausschalten — der zweite Schritt beim Anmelden im Eltern-Bereich',
  'GET /api/auth/2fa/status':
    'Ob er eingeschaltet ist — damit der Schalter im Eltern-Konto den Stand zeigt',
}

// ── Alle Routen aus dem Dateibaum ──────────────────────────────────────────
function routenDateien(ordner) {
  const raus = []
  for (const name of readdirSync(ordner)) {
    const pfad = join(ordner, name)
    if (statSync(pfad).isDirectory()) raus.push(...routenDateien(pfad))
    else if (name === 'route.ts') raus.push(pfad)
  }
  return raus
}

const routen = routenDateien(API).map(datei => {
  const quelle = readFileSync(datei, 'utf8')
  const muster = '/api/' + relative(API, datei).split(sep).slice(0, -1).join('/')
  return {
    muster,
    adresse: muster.replace(/\[\.\.\.[^\]]+\]/g, KENNUNG).replace(/\[[^\]]+\]/g, KENNUNG),
    methoden: METHODEN.filter(m =>
      new RegExp(`export\\s+(async\\s+)?function\\s+${m}\\b`).test(quelle)
      || new RegExp(`export\\s+const\\s+${m}\\b`).test(quelle)),
    // §299 Unter /api/kita heißt das Tor `requireKita` — es ruft `requireRole`
    // und prüft zusätzlich Edition und Schlüssel. §305 Unter /api/eltern
    // heißt es `requireEltern` — Rolle, Edition, Schlüssel und: ein Kind.
    hatSperre: /requireRole\(|requireKita\(|requireEltern\(/.test(quelle),
  }
}).sort((a, b) => a.muster.localeCompare(b.muster))

console.log(`${routen.length} Schnittstellen im Dateibaum, `
  + `${routen.reduce((n, r) => n + r.methoden.length, 0)} Methoden\n`)

// ── Ausgangszustand: ein Eltern-Zugang ─────────────────────────────────────
const kunde = await prisma.customer.findFirst({ orderBy: { createdAt: 'asc' } })
/*
 * §309 Der Kunde dieses Zugangs hat die Kita-Edition NICHT — so bringen es
 * die Testdaten mit, und hier wird es sichergestellt statt vorausgesetzt.
 *
 * Mit Edition räumt das Programm Eltern-Zugänge ohne Kind beim ersten Aufruf
 * weg (das ist seine Aufgabe, siehe `verwaisteElternkonten`). Der Zugang
 * dieser Prüfung wäre mitten im Lauf verschwunden, und alles Weitere hätte
 * 401 geliefert — rot, aber aus dem falschen Grund. Bliebe nach einem
 * abgebrochenen Lauf einer anderen Prüfung die Edition an, hinge diese hier
 * an deren Schmutz.
 */
if (kunde) await prisma.customer.update({ where: { id: kunde.id }, data: { kitaEdition: false } })
await prisma.user.upsert({
  where: { email: ELTERN_MAIL },
  create: {
    email: ELTERN_MAIL, name: 'Eltern Prüfung', role: 'sorgeberechtigt',
    passwordHash: await bcrypt.hash('Test1234!', 4),
    /*
     * Absichtlich einem echten Kunden der Testdaten zugeordnet. Ginge die
     * Sperre irgendwo nicht zu, bekäme dieser Zugang wirklich Daten zu
     * sehen — ein Zugang ohne Kunden bekäme an vielen Stellen von selbst
     * eine leere Antwort, und die Lücke bliebe unsichtbar.
     */
    customerId: kunde?.id ?? null, customerName: kunde?.name ?? null,
  },
  update: { role: 'sorgeberechtigt', customerId: kunde?.id ?? null },
})

const eltern = await login(ELTERN_MAIL)
const anna = await login('anna.fischer@rheinblick-reha.de')

console.log('=== Voraussetzungen ===')
const ich = await hole(eltern, '/api/auth/me')
check('Der Eltern-Zugang IST angemeldet — sonst bewiese das Folgende nichts',
  ich.status === 200 && ich.body.user?.role === 'sorgeberechtigt',
  `HTTP ${ich.status}, Rolle ${ich.body.user?.role}`)

const meAnna = (await hole(anna, '/api/auth/me')).body.user
const annaTausch = await hole(anna, `/api/swap-requests?employeeId=${meAnna?.employeeId}`)
check('GEGENPROBE: Eine Beschäftigte kommt durch eine Schnittstelle ohne Rollenliste',
  annaTausch.status === 200,
  `GET /api/swap-requests als Mitarbeiterin: HTTP ${annaTausch.status}`)

// ── Jede Schnittstelle, jede Methode ───────────────────────────────────────
async function rufe(methode, adresse) {
  try {
    const r = await fetch(`${BASIS}${adresse}`, {
      method: methode,
      headers: { cookie: eltern, 'Content-Type': 'application/json' },
      ...(methode === 'GET' ? {} : { body: '{}' }),
      signal: AbortSignal.timeout(120000),
      redirect: 'manual',
    })
    return r.status
  } catch (e) {
    return `Fehler: ${e.message}`
  }
}

const auftraege = routen.flatMap(r => r.methoden.map(m => ({ r, m })))
const ergebnisse = []
const GLEICHZEITIG = 6
for (let i = 0; i < auftraege.length; i += GLEICHZEITIG) {
  const teil = auftraege.slice(i, i + GLEICHZEITIG)
  const status = await Promise.all(teil.map(({ r, m }) => rufe(m, r.adresse)))
  teil.forEach((a, k) => ergebnisse.push({ ...a, status: status[k] }))
}

// ── Auswertung ─────────────────────────────────────────────────────────────
console.log('\n=== Schnittstellen mit Sperre: Eltern müssen 403 bekommen ===')
const mitSperre = ergebnisse.filter(e =>
  e.r.hatSperre
  && !FUER_ELTERN[`${e.m} ${e.r.muster}`]
  && !AUSNAHME_JE_METHODE[`${e.m} ${e.r.muster}`])
const durchgekommen = mitSperre.filter(e => e.status !== 403)

check(`Alle ${mitSperre.length} gesperrten Methoden antworten Eltern mit 403`,
  durchgekommen.length === 0,
  durchgekommen.length === 0
    ? `${new Set(mitSperre.map(e => e.r.muster)).size} Schnittstellen geprüft`
    : `${durchgekommen.length} Abweichungen:\n           `
      + durchgekommen.slice(0, 40)
        .map(e => `${e.m} ${e.r.muster} → ${e.status}`).join('\n           '))

/*
 * Nichts zählen, was gedeckelt sein kann: Stünde oben nur „0 Abweichungen",
 * wäre die Prüfung auch grün, wenn die Liste der Routen leer wäre — etwa
 * weil sich der Ordner verschoben hat. Deshalb eine Untergrenze, die sich
 * aus dem Bestand vom 07.12.2026 ergibt.
 */
check('Geprüft wurde eine plausible Menge — nicht eine leere Liste',
  mitSperre.length >= (NUR_LESEN ? 120 : 300),
  `${mitSperre.length} Methoden an Schnittstellen mit Sperre`
    + (NUR_LESEN ? ' (nur GET)' : ''))

console.log('\n=== Der eigene Bereich: ohne Kind auch für Eltern zu ===')
const elternBereich = ergebnisse.filter(e =>
  e.r.muster.startsWith('/api/eltern/') && e.r.hatSperre)
check(`Alle ${elternBereich.length} Methoden unter /api/eltern antworten diesem Zugang OHNE Kind mit 403`,
  elternBereich.length >= (NUR_LESEN ? 1 : 6) && elternBereich.every(e => e.status === 403),
  elternBereich.map(e => `${e.m} ${e.r.muster} → ${e.status}`).join('\n           '))

console.log('\n=== Was Eltern ausdrücklich geöffnet ist ===')
const offen = Object.keys(FUER_ELTERN)
  .map(schluessel => ({ schluessel, e: ergebnisse.find(x => `${x.m} ${x.r.muster}` === schluessel) }))
  // Im Nur-Lesen-Lauf gibt es die schreibenden Methoden nicht.
  .filter(x => !NUR_LESEN || x.schluessel.startsWith('GET '))
check('Die Liste nennt keine Methode, die es nicht (mehr) gibt',
  offen.every(x => !!x.e),
  offen.filter(x => !x.e).map(x => x.schluessel).join(', ') || `${offen.length} Einträge, alle vorhanden`)
/*
 * GEGENPROBE zur Liste selbst: Was dort steht, muss für Eltern auch wirklich
 * offen sein. Sonst wäre ein Eintrag nur eine Ausnahme von der Prüfung oben —
 * eine Methode, bei der niemand mehr hinsieht, ob sie 403 antwortet oder
 * etwas ganz anderes.
 */
check(`Die ${offen.length} geöffneten Methoden lassen Eltern wirklich durch (kein 401, 403 oder 5xx)`,
  offen.length > 0 && offen.every(x => typeof x.e?.status === 'number'
    && ![401, 403].includes(x.e.status) && x.e.status < 500),
  offen.map(x => `${x.schluessel} → ${x.e?.status}`).join(', '))

console.log('\n=== Schnittstellen ohne Sperre: jede braucht einen Grund ===')
const ohne = routen.filter(r => !r.hatSperre)
const unbegruendet = ohne.filter(r => !OHNE_SPERRE[r.muster])
check('Jede Schnittstelle ohne requireRole steht mit Begründung in der Liste',
  unbegruendet.length === 0,
  unbegruendet.length === 0
    ? `${ohne.length} Schnittstellen, alle begründet`
    : 'ohne Begründung: ' + unbegruendet.map(r => r.muster).join(', '))

const verwaist = Object.keys(OHNE_SPERRE).filter(m => !ohne.some(r => r.muster === m))
check('Die Liste nennt keine Schnittstelle, die es nicht (mehr) gibt oder die inzwischen gesperrt ist',
  verwaist.length === 0,
  verwaist.length === 0 ? 'Liste und Dateibaum decken sich' : 'verwaist: ' + verwaist.join(', '))

/*
 * §309 Nichts liegen lassen: Der Zugang dieser Prüfung ist ein Eltern-Zugang
 * OHNE Kind — genau der Zustand, den das Programm seit Stufe 2 beseitigt.
 * Bisher blieb er nach dem Lauf in der Datenbank stehen.
 */
await prisma.user.deleteMany({ where: { email: ELTERN_MAIL } })
check('Am Ende ist der Zugang dieser Prüfung wieder weg',
  await prisma.user.count({ where: { email: ELTERN_MAIL } }) === 0)

await prisma.$disconnect()
process.exit(bilanz() > 0 ? 1 : 0)
