// Nachweis (Browser) §293: Vor dem Planungslauf erscheinen die offenen
// Dienstwünsche und werden entschieden.
//
//     node pruefungen/browser/wuensche-vor-dem-planen.mjs
//
// DIE MELDUNG
// „Wie wäre es, wenn man vor der Generierung des Dienstplans die Wunschdienste
// angezeigt bekommt und auswählen kann, ob man die genehmigt oder nicht? Diese
// sind dann schon fest, und dann wird der Rest darum geplant."
//
// WAS DABEI HERAUSKAM, UND WARUM DIESE PRÜFUNG EXISTIERT
// Genau dieser Zwischenschritt war schon gebaut — §281, aus derselben Not
// („Es wurde mir nicht mal angezeigt, dass da ein Wunschdienst besteht").
// Er ist nie erschienen. Die Leitungsseite las die Wunschliste aus dem Feld
// `d.submissions`, die Schnittstelle liefert aber `{ wishes }`. Ein falscher
// Feldname, ein leeres Array — und ein leeres Array sieht genauso aus wie
// „es gibt keine Wünsche".
//
// Eine Prüfung, die nur den Code liest, hätte das nicht gefunden: Beide
// Zeilen sind für sich gültiges JavaScript. Nur der Browser merkt, dass der
// Dialog ausbleibt. Darum läuft diese Prüfung im Browser.
//
// UND DIE GEGENPROBE IST DIE WICHTIGERE HÄLFTE
// Ohne sie würde diese Prüfung auch dann bestehen, wenn der Dialog IMMER
// erscheint — und ein Dialog, der bei jedem Klick erscheint, auch wenn es
// nichts zu entscheiden gibt, wäre nur eine neue Last. Also beides:
//
//     mit offenem Wunsch   → der Dialog kommt, mit Namen, Zeitraum, Dienst
//     ohne offenen Wunsch  → der Dialog kommt NICHT, es wird sofort gerechnet

import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'

const BASIS = process.env.PRUEF_BASIS ?? 'http://localhost:3000'
const LEITUNG = 'leitung@rheinblick-reha.de'
const MITARBEITER = 'anna.fischer@rheinblick-reha.de'

let ok = 0, fail = 0
const check = (name, wahr, info = '') => {
  console.log(`  ${wahr ? '✓ PASS' : '✗ FAIL'}  ${name}${info ? `\n           ${info}` : ''}`)
  wahr ? ok++ : fail++
}

// ── Über die Schnittstelle anmelden, um den Ausgangszustand herzustellen ───
async function anmelden(email) {
  const r = await fetch(`${BASIS}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Test1234!' }),
  })
  if (!r.ok) throw new Error(`Anmeldung ${email}: HTTP ${r.status}`)
  return r.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
}
const hole = async (cookie, pfad) => {
  const r = await fetch(`${BASIS}${pfad}`, { headers: { cookie } })
  return r.json().catch(() => ({}))
}
const sende = async (cookie, pfad, methode, rumpf) => {
  const r = await fetch(`${BASIS}${pfad}`, {
    method: methode,
    headers: { cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(rumpf),
  })
  return { status: r.status, body: await r.json().catch(() => ({})) }
}

const kLeitung = await anmelden(LEITUNG)
const kAnna = await anmelden(MITARBEITER)
const meLeitung = (await hole(kLeitung, '/api/auth/me')).user
const meAnna = (await hole(kAnna, '/api/auth/me')).user
const locationId = meLeitung.locationId
const annaId = meAnna.employeeId

/*
 * Regel 1: eigener Ausgangszustand. Alle vorhandenen Wünsche dieses
 * Standorts werden abgelehnt — sonst entscheidet der Dialog über Altlasten,
 * und die Gegenprobe („kein offener Wunsch") ginge nie durch.
 */
const alle = (await hole(kLeitung, `/api/wish-submissions?locationId=${locationId}`)).wishes ?? []
for (const w of alle) {
  await sende(kLeitung, `/api/wish-submissions/${w.id}`, 'PATCH', { entscheidung: 'abgelehnt' })
}
console.log(`${alle.length} vorhandene Wünsche für diese Prüfung abgelehnt`)

// Ein Wunsch über einen Zeitraum, der sicher im geplanten Monat UND in der
// geplanten Woche liegt: ab heute, drei Tage.
const heute = new Date()
const iso = n => {
  const d = new Date(heute); d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}
/*
 * Der Zeitraum darf nicht über den Monatsletzten hinausragen, sonst liegt er
 * je nach Datum teils im Folgemonat und die Zeile im Dialog liest sich
 * anders als erwartet. Also ab heute bis höchstens zum Monatsletzten.
 */
const letzterImMonat = new Date(heute.getFullYear(), heute.getMonth() + 1, 0).getDate()
const spanne = Math.min(2, letzterImMonat - heute.getDate())
const von = iso(0), bis = iso(spanne)

const abgabe = await sende(kAnna, '/api/wish-submissions', 'POST', {
  employeeId: annaId, employeeName: meAnna.name ?? 'Anna Fischer', locationId,
  date: von, ...(spanne > 0 ? { dateTo: bis } : {}),
  preferredShiftType: 'late', reason: 'Nachweis §293', importance: 'important',
})
if (abgabe.status !== 200) {
  console.log(`\n✗ Der Prüfwunsch ließ sich nicht anlegen: HTTP ${abgabe.status} ${abgabe.body.error ?? ''}`)
  process.exit(1)
}
const wunschId = abgabe.body.wish.id
console.log(`Prüfwunsch ${von}${spanne > 0 ? ` bis ${bis}` : ''} angelegt (Spätdienst, wichtig)\n`)

// ── Browser ────────────────────────────────────────────────────────────────
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
await ctx.addInitScript(() => {
  localStorage.setItem('okun_whats_new_v2_location_model', '1')
  for (const r of ['employee', 'admin', 'company', 'okun']) {
    localStorage.setItem(`okun_tour_done_v6:${r}`, '1')
  }
})

const seite = await ctx.newPage()
await seite.goto(`${BASIS}/login`, { waitUntil: 'domcontentloaded' })
/*
 * Die Wartezeit ist nicht Vorsicht, sondern ein Fund: Ohne sie wurde zwar
 * getippt und geklickt, aber die Anmeldung fand nie statt — das Formular war
 * noch nicht bereit, und der Klick ging ins Leere. Die Prüfung scheiterte
 * später beim Suchen von „Plan erstellen" und sah damit aus, als fehle der
 * Knopf. Darum wird hier auf den Wechsel der Adresse GEWARTET, statt eine
 * Zeit zu raten.
 */
await seite.waitForTimeout(2000)
await seite.fill('input[type="email"]', LEITUNG)
await seite.fill('input[type="password"]', 'Test1234!')
await seite.click('button[type="submit"]', { force: true })
await seite.waitForFunction(
  () => !location.pathname.startsWith('/login'), { timeout: 30000 },
).catch(() => {})
await seite.waitForTimeout(2000)
if (seite.url().includes('/login')) {
  console.log('\n✗ Die Anmeldung im Browser ist nicht durchgegangen — nichts gemessen.')
  await browser.close()
  process.exit(1)
}

/**
 * Auf „Plan erstellen" drücken und sagen, was danach auf dem Bildschirm steht.
 *
 * Mit Frist. Ohne sie wartet Playwright im Fehlerfall bis zum Abbruch der
 * ganzen Prüfung, und das sieht aus wie ein Absturz statt wie ein Fund
 * (§290 hat das einmal eine Stunde gekostet).
 */
async function bisZumDialog() {
  await seite.goto(`${BASIS}/admin/schedule`, { waitUntil: 'domcontentloaded' })
  await seite.waitForFunction(
    () => /Plan erstellen/.test(document.body.innerText), { timeout: 30000 },
  ).catch(() => {})
  await seite.waitForTimeout(2500)

  // Erster Klick: der Vorlauf („Vor dem Planungslauf")
  await seite.getByRole('button', { name: /Plan erstellen/ }).first().click({ force: true })
  await seite.waitForTimeout(1200)
  const vorlauf = await seite.innerText('body')

  // Zweiter Klick: der Knopf IM Vorlauf, der wirklich rechnet
  const starten = seite.locator('[data-test="planung-starten"]')
  const daIst = await starten.count()
  if (!daIst) return { vorlauf, danach: null, fehler: 'Knopf „planung-starten" nicht gefunden' }
  await starten.first().click({ force: true })
  await seite.waitForTimeout(2000)

  /*
   * Gelesen wird der DIALOG, nicht der Bildschirm.
   *
   * Zuerst stand hier `innerText('body')`. Damit bestanden zwei Zeilen auch
   * gegen den alten, kaputten Stand: „Anna Fischer" steht im Plan dahinter,
   * „Spätdienst" in der Dienstliste — der Dialog musste dafür nicht da sein.
   * Eine Prüfung, die aus der Kulisse liest, prüft die Kulisse.
   */
  const dialog = seite.locator('[role="dialog"]')
  const dialogText = (await dialog.count())
    ? (await dialog.allInnerTexts()).join('\n')
    : ''
  return { vorlauf, danach: await seite.innerText('body'), dialogText }
}

// ── 1 Mit offenem Wunsch: der Dialog muss kommen ───────────────────────────
console.log('=== Mit einem offenen Dienstwunsch ===')
const mit = await bisZumDialog()
check('Der Vorlauf „Vor dem Planungslauf" öffnet sich',
  /Vor dem Planungslauf/.test(mit.vorlauf), mit.vorlauf ? '' : 'kein Text gelesen')

if (mit.fehler) {
  check('Der Startknopf des Vorlaufs ist da', false, mit.fehler)
} else {
  check('Der Zwischenschritt mit den offenen Wünschen erscheint',
    /offene[rn]? Dienstwunsch|offene Dienstwünsche/i.test(mit.dialogText),
    (mit.dialogText.split('\n').find(z => /Dienstwunsch/i.test(z)) ?? '—').slice(0, 110))

  check('Der Wunsch steht IM DIALOG mit Namen',
    mit.dialogText.includes(meAnna.name ?? 'Anna'),
    `gesucht: ${meAnna.name}`)

  check('Der Wunsch steht IM DIALOG mit seinem Zeitraum',
    spanne > 0
      ? new RegExp(`${von.slice(8)}\\.${von.slice(5, 7)}\\.\\s*–`).test(mit.dialogText)
      : /\b\w{2},\s\d{2}\.\d{2}\./.test(mit.dialogText),
    spanne > 0
      ? `erwartet „${von.slice(8)}.${von.slice(5, 7)}. – …"`
      : 'Einzeltag mit Wochentag')

  check('Der Wunsch steht IM DIALOG mit dem gewünschten Dienst',
    /Spätdienst/.test(mit.dialogText), '„Spätdienst" erwartet')

  /*
   * §293 Der Satz, der die Bedeutung des Knopfes trägt. Ohne ihn genehmigt
   * eine Leitung zehn Wünsche in der Annahme, es seien Vorlieben — und
   * wundert sich über einen Plan, der sich daran hält.
   */
  check('Es steht da, dass berücksichtigte Wünsche FEST eingeplant werden',
    /fest eingeplant/i.test(mit.dialogText),
    (mit.dialogText.split('\n').find(z => /fest eingeplant/i.test(z)) ?? '—').slice(0, 110))

  check('Beide Entscheidungen sind anklickbar',
    /Berücksichtigen/.test(mit.dialogText) && /Ablehnen/.test(mit.dialogText))

  check('Der Lauf startet NICHT, solange nicht entschieden ist',
    !/Der Rechendienst arbeitet|wird gerechnet|Plan wird erstellt/i.test(mit.danach),
    'der Zwischenschritt hält an')
}

// ── 2 GEGENPROBE: ohne offenen Wunsch darf der Dialog NICHT kommen ─────────
console.log('\n=== GEGENPROBE: kein offener Dienstwunsch ===')
await sende(kLeitung, `/api/wish-submissions/${wunschId}`, 'PATCH', { entscheidung: 'abgelehnt' })
const ohne = await bisZumDialog()
if (ohne.fehler) {
  check('Der Startknopf des Vorlaufs ist da (Gegenprobe)', false, ohne.fehler)
} else {
  check('Ohne offenen Wunsch erscheint der Zwischenschritt NICHT',
    !/offene[rn]? Dienstwunsch|offene Dienstwünsche/i.test(ohne.dialogText),
    (ohne.dialogText.split('\n').find(z => /Dienstwunsch/i.test(z)) ?? 'kein Treffer — richtig').slice(0, 110))
}

await browser.close()
console.log(`\n${ok}/${ok + fail} Checks bestanden`)
process.exit(fail > 0 ? 1 : 0)
