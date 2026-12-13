// Nachweis (Browser) §234: Jede Seite öffnet ohne Fehlermeldung.
//
//     node pruefungen/browser/alle-seiten-ohne-fehler.mjs
//
// WARUM ES DIESE PRÜFUNG GIBT
// Gefragt wurde: „Und die anderen ganzen Fehlermeldungen hast du auch gemacht,
// was ich dir geschickt habe mit den ganzen Bildern?"
//
// Die Bilder liegen nicht mehr vor. Statt zu raten, welche Meldung auf welchem
// Bild stand, sucht diese Prüfung sie selbst — auf jeder Seite, in jeder Rolle.
// Danach ist die Frage beantwortbar, ohne die Bilder zu haben: Entweder es gibt
// irgendwo eine Fehlermeldung, oder es gibt keine.
//
// WAS ALS FEHLER GILT
//   1. Die Fehlerseite des Gerüsts („Etwas ist schiefgelaufen", `error.tsx`).
//   2. Sichtbarer Text, der nach Panne klingt — „Fehler", „fehlgeschlagen",
//      „konnte nicht", „ist schiefgelaufen", „Unexpected", „undefined".
//   3. Eine Ausnahme im Browser (`pageerror`).
//   4. Eine Anfrage an die eigene Schnittstelle mit 5xx.
//
// WAS AUSDRÜCKLICH NICHT ALS FEHLER GILT
// Leere Listen, „noch keine Daten", fehlende Berechtigung. Eine Seite ohne
// Inhalt ist kein Fehler, und eine 403 auf eine fremde Kennung ist der
// gewünschte Zustand. Ohne diese Unterscheidung wäre die Prüfung ein
// Rauschmelder und würde nach dem dritten Fehlalarm nicht mehr gelesen.

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
let ok = 0, fail = 0
const check = (name, wahr, info = '') => {
  console.log(`  ${wahr ? '✓ PASS' : '✗ FAIL'}  ${name}${info ? `\n           ${info}` : ''}`)
  wahr ? ok++ : fail++
}

/** Was auf einer Seite stehen darf, obwohl es nach Fehler klingt. */
const HARMLOS = [
  // Erklärtexte und Hilfen sprechen über Fehler, ohne einer zu sein.
  /Fehler melden/i, /Fehlerkreislauf/i, /Fehlzeit/i, /Fehltage/i, /Fehlerquote/i,
  /bei Fehlern/i, /Fehler gefunden/i, /keine Fehler/i, /Fehlermeldung/i,
  // Die Wörter kommen in Feldbeschreibungen vor.
  /fehlende Angaben/i, /fehlt noch/i, /fehlen noch/i,
  // §399 Die Datenschutzerklärung SPRICHT über fehlgeschlagene Anmeldungen (ihre Herkunft wird gezählt, um das
  // Durchprobieren von Passwörtern zu bremsen) — das ist ein Satz über das Programm, keine Panne der Seite.
  // Rot in der Kette zu §399: Die Seiten ohne Anmeldung kamen dort in die Liste, und ich hatte den Durchgang
  // danach nicht noch einmal allein laufen lassen.
  /Bei fehlgeschlagenen Anmeldungen/i,
]

const VERDÄCHTIG = [
  /Etwas ist schiefgelaufen/i,
  /ist schiefgelaufen/i,
  /Ein Fehler ist aufgetreten/i,
  /konnte nicht geladen werden/i,
  /konnte nicht gespeichert werden/i,
  /fehlgeschlagen/i,
  /Unexpected token/i,
  /Application error/i,
  /\bundefined\b/,
  /\[object Object\]/,
  /NaN/,
]

const ROLLEN = [
  {
    name: 'Standortleitung', email: 'leitung@rheinblick-reha.de',
    seiten: [
      '/admin', '/admin/schedule', '/admin/employees', '/admin/time-tracking',
      '/admin/urlaub', '/admin/substitutions', '/admin/tasks', '/admin/calendar',
      '/admin/nachrichten', '/admin/nachweise', '/admin/reports',
      '/admin/auswertungen', '/admin/workforce-score', '/admin/recruiting',
      '/admin/assistant', '/admin/settings', '/admin/surcharges', '/admin/payroll',
      // §399 Dazugekommen, seit diese Liste geschrieben wurde — und bis dahin von niemandem geöffnet:
      '/admin/settings/planning-policy', '/admin/model', '/admin/onboarding', '/account', '/account/security', '/funde',
    ],
  },
  {
    // §399 Die Kita-Edition hat eigene Seiten; der Betrieb oben hat sie nicht freigeschaltet.
    name: 'Kita-Leitung', email: 'leitung@kita-regenbogen.de',
    seiten: ['/admin', '/admin/kita', '/admin/schedule', '/admin/employees'],
  },
  {
    name: 'Kita-Träger', email: 'gf@kita-regenbogen.de',
    seiten: ['/company', '/company/kita'],
  },
  {
    name: 'Kita-Fachkraft', email: 'marin.berg@kita-regenbogen.de',
    seiten: ['/employee', '/employee/gruppe'],
  },
  {
    name: 'Unternehmen', email: 'gf@rheinblick-reha.de',
    seiten: [
      '/company', '/company/employees', '/company/locations', '/company/bereiche',
      '/company/payroll', '/company/lohnverwaltung', '/company/surcharges',
      '/company/reports', '/company/nachrichten', '/company/nachweise',
      '/company/datenschutz', '/company/settings', '/company/support',
      '/company/recruiting', '/company/schedule', '/company/substitutions',
      '/company/vacation-plan',
    ],
  },
  {
    name: 'Mitarbeiter', email: 'anna.fischer@rheinblick-reha.de',
    seiten: [
      '/employee', '/employee/schedule', '/employee/time-tracking',
      '/employee/vacation', '/employee/krank', '/employee/nachrichten',
      '/employee/lohn', '/employee/profile', '/employee/ich', '/employee/daten',
      '/employee/nachweise', '/employee/substitutions', '/employee/workforce-score',
    ],
  },
  {
    name: 'OKUN', email: 'okun@okun.de',
    seiten: [
      '/okun', '/okun/customers', '/okun/dienstplanung', '/okun/invitations',
      '/okun/support', '/okun/test-accounts', '/okun/bugs', '/okun/speicher',
    ],
  },
  {
    // §399 Ohne Anmeldung: die Seiten, die jeder sieht.
    name: 'ohne Anmeldung', email: null,
    seiten: ['/', '/funktionen', '/kontakt', '/impressum', '/datenschutz', '/app', '/login', '/forgot-password', '/geraet'],
  },
]

/*
 * §399 DIE LISTE DARF NICHT WIEDER VERALTEN.
 *
 * Sie wurde im Oktober geschrieben. Bis zum Dezember kamen vierzehn Seiten dazu (die Kita-Edition, „Mein Konto",
 * die Fundliste, der Speicher …), und keine davon stand hier — die Prüfung war grün und sah sie nicht. Jetzt
 * sieht sie im Quelltext nach: Jede Seite mit fester Adresse steht entweder oben in einer Liste oder hier, mit
 * dem Grund, warum sie nicht geöffnet wird.
 */
const NICHT_GEOEFFNET = {
  '/admin/logout': 'meldet ab',
  '/admin/setup': 'der Einrichtungsweg eines neuen Standorts — leitet weiter, sobald er eingerichtet ist',
  '/eltern': 'der Elternbereich braucht ein Elternkonto: kita-eltern.mjs',
  '/eltern/abstimmungen': 'ebenso: kita-abstimmungen.mjs',
  '/eltern/konto': 'ebenso: kita-eltern.mjs',
  '/eltern/termine': 'ebenso: kita-termine.mjs',
  '/offline': 'die Seite für „kein Netz": offline-seite.mjs',
  '/setup': 'die Ersteinrichtung einer leeren Installation',
  '/start': 'leitet nach der Rolle weiter',
  '/print/schedule': 'ein Druckblatt, braucht Angaben in der Adresse',
  '/print/time-document': 'ebenso',
}
function festeSeiten(ordner, rel = '') {
  const seiten = []
  for (const e of readdirSync(ordner, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (e.name === 'api' || e.name.startsWith('[') || e.name.startsWith('_')) continue
      // Eine Klammer-Gruppe gehört nicht zur Adresse.
      seiten.push(...festeSeiten(join(ordner, e.name), /^\(.*\)$/.test(e.name) ? rel : `${rel}/${e.name}`))
    } else if (e.name === 'page.tsx') seiten.push(rel || '/')
  }
  return seiten
}

const browser = await chromium.launch({ args: ['--no-sandbox'] })

/*
 * §399 Die Seiten der Kita-Edition zeigen nur etwas, wenn die Edition eingeschaltet ist — sonst steht dort ein
 * ruhiger Satz („nicht freigeschaltet"), und die Prüfung wäre grün, ohne die Seiten gesehen zu haben. Die
 * Kita-Prüfungen schalten sie am Ende aus; hier wird sie für die Dauer des Rundgangs eingeschaltet und danach
 * wieder so gestellt, wie sie war.
 */
const KITA_KUNDE = 'demo-kunde-kita2'
async function kitaEdition(aktiv) {
  const r = await fetch(`${BASIS}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'okun@okun.de', password: 'Test1234!' }),
  })
  const cookie = r.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
  const antwort = await fetch(`${BASIS}/api/okun/kita-edition`, {
    method: 'PATCH', headers: { cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ customerId: KITA_KUNDE, aktiv }),
  })
  return antwort.status
}
let kitaAn = null

/** Den auffälligen Text einer Seite finden — ohne die harmlosen Treffer. */
function auffaellig(text) {
  const zeilen = text.split('\n').map(z => z.trim()).filter(Boolean)
  const treffer = []
  for (const zeile of zeilen) {
    if (HARMLOS.some(h => h.test(zeile))) continue
    const muster = VERDÄCHTIG.find(v => v.test(zeile))
    if (muster) treffer.push(zeile.slice(0, 120))
  }
  return [...new Set(treffer)]
}

const befunde = []

for (const rolle of ROLLEN) {
  console.log(`\n=== §234 ${rolle.name} ===`)
  if (rolle.name.startsWith('Kita') && kitaAn === null) {
    kitaAn = await kitaEdition(true)
    check('Für den Rundgang durch die Kita-Seiten ist die Edition eingeschaltet', kitaAn === 200, `HTTP ${kitaAn}`)
  }

  const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } })
  await ctx.addInitScript(() => {
    localStorage.setItem('okun_whats_new_v2_location_model', '1')
    for (const r of ['employee', 'admin', 'company', 'okun']) {
      localStorage.setItem(`okun_tour_done_v6:${r}`, '1')
    }
  })
  const seite = await ctx.newPage()

  // Ausnahmen und 5xx mitschreiben — eine Seite kann heil aussehen und
  // trotzdem im Hintergrund kaputt sein.
  const ausnahmen = []
  const serverfehler = []
  /*
   * „Failed to fetch" wird NICHT gezählt.
   *
   * Beim Weiterblättern bricht der Browser die noch laufenden Anfragen der
   * verlassenen Seite ab, und jede davon wirft diesen Satz. Nachgemessen
   * wanderte er zwischen den Läufen von `/admin/time-tracking` zu
   * `/admin/urlaub` — er gehört also zur Prüfung, nicht zur Anwendung.
   *
   * Ein echter Netzwerkfehler bliebe trotzdem nicht unbemerkt: Was der Server
   * ablehnt, fängt die 5xx-Erfassung darunter, und was die Seite kaputt
   * macht, steht als Fehlerseite im Text. Diesen einen Satz mitzuzählen hätte
   * die Prüfung dagegen zum Rauschmelder gemacht — und das verbietet ihr
   * eigener Kopf.
   */
  seite.on('pageerror', e => {
    const text = String(e.message)
    if (/Failed to fetch|NetworkError|The operation was aborted/i.test(text)) return
    ausnahmen.push(text.slice(0, 160))
  })
  seite.on('response', r => {
    if (r.status() >= 500 && r.url().includes('/api/')) {
      serverfehler.push(`${r.status()} ${r.url().replace(BASIS, '')}`.slice(0, 160))
    }
  })

  if (rolle.email) {
    await seite.goto(`${BASIS}/login`, { waitUntil: 'domcontentloaded' })
    await seite.fill('input[type="email"]', rolle.email)
    await seite.fill('input[type="password"]', 'Test1234!')
    await seite.click('button[type="submit"]', { force: true })
    await seite.waitForTimeout(5000)
  }
  const mitRest = []

  for (const pfad of rolle.seiten) {
    ausnahmen.length = 0
    serverfehler.length = 0
    let text = ''
    try {
      await seite.goto(`${BASIS}${pfad}`, { waitUntil: 'domcontentloaded', timeout: 30000 })
      await seite.waitForTimeout(2600)
      text = await seite.innerText('body')
    } catch (err) {
      befunde.push({ rolle: rolle.name, pfad, art: 'Seite lud nicht', info: String(err).slice(0, 120) })
      check(`${pfad}`, false, `lud nicht: ${String(err).slice(0, 90)}`)
      continue
    }

    /*
     * §243 Eine Seite, die es gar nicht gibt, ist der schwerste Befund — und
     * dieser Durchgang hat ihn bis hierher übersehen.
     *
     * `/admin/settings` steht seit Langem in der Liste unten und war die ganze
     * Zeit eine 404. Gemeldet hat es niemand, weil die Prüfung nach
     * FEHLERTEXT sucht und die eigene 404-Seite (§234) keinen enthält: Sie
     * sagt ruhig und auf Deutsch, dass es die Seite nicht gibt. Grün und
     * bedeutungslos.
     *
     * Hier steht eine Liste von Seiten, die es geben SOLL. Wenn eine davon
     * fehlt, ist das kein Nebenbefund, sondern der Hauptbefund.
     */
    const istLeer = /Diese Seite gibt es nicht/i.test(text)

    /*
     * §345 Am Inhalt der Seite bleibt nach dem Einblenden kein `transform` zurück. Eines, das nichts verschiebt,
     * genügte: Jeder Dialog mit `fixed inset-0` hing dann an der SEITE statt am Fenster und ging auf einer langen
     * Seite außerhalb des Bildschirms auf. Gemessen wird auf jeder Seite — der Fehler saß im gemeinsamen Rahmen.
     */
    const rest = await seite.evaluate(() => {
      const main = document.querySelector('main')
      return main ? getComputedStyle(main).transform : null
    }).catch(() => null)
    if (rest && rest !== 'none') mitRest.push(`${pfad}: ${rest}`)

    const imText = auffaellig(text)
    const alles = [
      ...(istLeer ? ['Seite fehlt: Diese Adresse steht in der Liste, führt aber ins Leere'] : []),
      ...imText.map(t => `Text: ${t}`),
      ...ausnahmen.map(t => `Ausnahme: ${t}`),
      ...serverfehler.map(t => `Server: ${t}`),
    ]
    if (alles.length > 0) {
      befunde.push({ rolle: rolle.name, pfad, art: 'Fehler', info: alles.join(' | ') })
    }
    check(`${pfad}`, alles.length === 0, alles.slice(0, 3).join('\n           '))
  }

  check(`§345 ${rolle.name}: Auf keiner Seite bleibt am Inhalt ein transform zurück`, mitRest.length === 0, mitRest.slice(0, 5).join(' · '))

  await ctx.close()
}

if (kitaAn !== null) await kitaEdition(false)

// §399 Steht jede Seite mit fester Adresse in einer Liste — oder, mit Grund, bei den nicht geöffneten?
{
  const geoeffnet = new Set(ROLLEN.flatMap(r => r.seiten))
  const alle = festeSeiten(join(process.cwd(), 'src/app'))
  const vergessen = alle.filter(s => !geoeffnet.has(s) && !(s in NICHT_GEOEFFNET))
  console.log('\n=== §399 Die Liste der Seiten ===')
  check(`Jede der ${alle.length} Seiten mit fester Adresse wird geöffnet — oder steht mit Grund bei den nicht geöffneten`,
    alle.length >= 60 && vergessen.length === 0, vergessen.join(' · '))
  check('Und keine Adresse in den Listen führt ins Leere des Quelltexts',
    [...geoeffnet].every(s => alle.includes(s)), [...geoeffnet].filter(s => !alle.includes(s)).join(' · '))
}

/*
 * Die Gegenprobe: Die Prüfung muss einen Fehler überhaupt FINDEN können.
 *
 * Ohne sie bewiese ein grüner Lauf nur, dass sie nichts sucht. Aufgerufen wird
 * eine Seite, die es nicht gibt — dort steht die Fehlerseite des Gerüsts.
 */
console.log('\n=== §234 Gegenprobe: ein echter Fehler wird erkannt ===')
const ctx = await browser.newContext()
const seite = await ctx.newPage()
await seite.goto(`${BASIS}/admin/diese-seite-gibt-es-nicht`, { waitUntil: 'domcontentloaded' })
await seite.waitForTimeout(1500)
const text404 = await seite.innerText('body').catch(() => '')
check('Eine Seite, die es nicht gibt, sagt das',
  /Diese Seite gibt es nicht/i.test(text404),
  text404.slice(0, 110).replace(/\n/g, ' '))
/*
 * §234 Und zwar auf Deutsch. Genau das hat diese Gegenprobe gefunden: Ohne
 * eigene `not-found.tsx` zeigte Next.js seine Vorlage — „404 — This page could
 * not be found.", englisch, ohne Logo und ohne Weg zurück. Mitten in einem
 * Programm, das sonst durchgehend Deutsch spricht.
 */
check('Auf Deutsch, nicht in der Vorlage des Gerüsts',
  !/This page could not be found/i.test(text404),
  /This page could not be found/i.test(text404) ? 'englische Vorlage' : 'eigene Seite')
check('Mit einem Weg zurück',
  /Zur Startseite/i.test(text404), text404.slice(0, 110).replace(/\n/g, ' '))

const kunst = 'Die Abrechnung konnte nicht gespeichert werden.'
check('Und das Suchmuster erkennt eine echte Fehlermeldung',
  auffaellig(kunst).length === 1, JSON.stringify(auffaellig(kunst)))
check('Ohne bei einem harmlosen Satz anzuschlagen',
  auffaellig('3 Fehltage im Monat. Fehler melden.').length === 0,
  JSON.stringify(auffaellig('3 Fehltage im Monat. Fehler melden.')))

await ctx.close()

if (befunde.length > 0) {
  console.log('\n── Befunde ──────────────────────────────────────────────')
  for (const b of befunde) console.log(`  ${b.rolle} · ${b.pfad}\n    ${b.info}`)
}

console.log(`\n${ok}/${ok + fail} Checks bestanden`)
await browser.close()
process.exit(fail > 0 ? 1 : 0)
