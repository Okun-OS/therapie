/**
 * §293 Nachweis: Ein Dienstwunsch kommt an, wird entschieden, und eine
 * Genehmigung steht im Plan.
 *
 * GEMELDET: „Wunschdienste funktionieren nicht. Wenn ich Zeiträume angebe,
 * werden sie nach dem Abgeben nicht angezeigt. Und sie werden beim Dienstplan
 * nicht berücksichtigt, selbst wenn sie die einzigen Wünsche sind."
 *
 * Drei Fähigkeiten, drei Gegenproben:
 *
 *   1. Ein Zeitraum-Wunsch ist nach dem Abgeben zu sehen — beim Mitarbeiter
 *      UND bei der Leitung.
 *      GEGENPROBE: ein umgekehrter und ein maßlos langer Zeitraum werden
 *      abgelehnt, statt in der Datenbank zu landen.
 *
 *   2. Die Entscheidung der Leitung wird gespeichert.
 *      GEGENPROBE: ein unbekannter Wert wird abgelehnt; eine fremde Leitung
 *      kann nicht entscheiden; der alte, falsche Wert „approved" in `status`
 *      wird nicht mehr angenommen.
 *
 *   3. Ein GENEHMIGTER Wunsch steht im erzeugten Plan.
 *      GEGENPROBE: derselbe Wunsch, abgelehnt, steht nicht drin — und der
 *      Ausgangslauf OHNE Wunsch zeigt, dass der Dienst nicht von sich aus
 *      dort gelandet wäre. Ohne diese beiden Läufe würde die Prüfung auch
 *      dann bestehen, wenn der Wunsch nichts bewirkt.
 *
 * Diese Prüfung braucht den laufenden Rechendienst (SOLVER_SERVICE_URL).
 * Fehlt er, sagt sie das und misst nichts — statt rot zu werden, als wäre
 * das Programm kaputt.
 */
import { pruefer, login, hole, sende } from './helfer.mjs'

const { check, bilanz } = pruefer()

const leitung = await login('leitung@rheinblick-reha.de')
const kita = await login('leitung@kita-sonnenschein.de')
const anna = await login('anna.fischer@rheinblick-reha.de')
const okun = await login('okun@okun.de')

const meLeitung = (await hole(leitung, '/api/auth/me')).body.user
const meAnna = (await hole(anna, '/api/auth/me')).body.user
const locationId = meLeitung.locationId
const annaId = meAnna.employeeId
const annaName = meAnna.name ?? 'Anna Fischer'
const dienste = (await hole(leitung, `/api/shifts?locationId=${locationId}`)).body.shifts ?? []

// ── Voraussetzung: der Rechendienst ────────────────────────────────────────
const solverStand = await hole(leitung, '/api/admin/solver-status')
const solverDa = solverStand.status === 200 && solverStand.body.configured !== false
if (!solverDa) {
  console.log('\n⚠ Der Rechendienst ist nicht erreichbar.')
  console.log('  Die Anzeige- und Entscheidungsprüfungen laufen, die Planungsprüfung nicht.')
  console.log('  Vollständig läuft sie mit laufendem Rechendienst:')
  console.log('    cd solver-service && python3 main.py')
  console.log('    SOLVER_SERVICE_URL=http://127.0.0.1:8080 npm run dev\n')
}

/*
 * Regel 1: Die Prüfung stellt ihren Ausgangszustand selbst her.
 *
 * Ein fremdes Regelpaket am Standort lässt den Rechendienst nach
 * Erzieherinnen suchen; eine gesperrte Dienstplanung antwortet mit HTTP 423.
 * Beides sähe aus wie ein kaputter Rechenkern und wäre hinterlassener
 * Zustand. Am Ende wird der vorgefundene Stand wiederhergestellt.
 */
const standortVorher = (await hole(okun, '/api/okun/dienstplanung')).body.standorte
  ?.find(s => s.id === locationId)
const fremdesPaket = standortVorher?.rulePackId
if (fremdesPaket) {
  await sende(okun, '/api/okun/dienstplanung', 'PATCH', { locationId, rulePackId: null })
}
const warGesperrt = standortVorher && !standortVorher.dienstplanungFrei
if (warGesperrt) {
  await sende(okun, '/api/okun/dienstplanung', 'PATCH', { locationId, dienstplanungFrei: true })
}

/*
 * Und: Annas bisherige Wünsche dürfen nicht mitreden. Es gibt keinen Weg,
 * einen Wunsch zu löschen — also werden sie abgelehnt. Das ist auch der
 * ehrlichere Zustand: Ein alter Wunsch, über den niemand entschieden hat,
 * würde den Zwischenschritt mit Altlasten füllen.
 */
const alteWuensche = (await hole(leitung, `/api/wish-submissions?employeeId=${annaId}`))
  .body.wishes ?? []
for (const w of alteWuensche) {
  await sende(leitung, `/api/wish-submissions/${w.id}`, 'PATCH', { entscheidung: 'abgelehnt' })
}

// Montag der übernächsten Woche, drei Tage — kurz, damit der Rechendienst
// mehrfach laufen kann, ohne dass die Prüfung minutenlang steht.
const basis = new Date(); basis.setDate(basis.getDate() + 14)
while (basis.getDay() !== 1) basis.setDate(basis.getDate() + 1)
const tag = n => { const d = new Date(basis); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) }
const tage = [0, 1, 2].map(tag)

console.log(`Standort ${locationId.slice(0, 12)} · ${dienste.length} Dienste`)
console.log(`${annaName} · Zeitraum ${tage[0]} bis ${tage[2]}`)
console.log(`${alteWuensche.length} alte Wünsche für diese Prüfung abgelehnt\n`)

// ── Einen Plan rechnen und Annas Dienste daraus ablesen ────────────────────
async function planRechnen(was) {
  const lauf = await sende(leitung, '/api/planning/runs', 'POST',
    { locationId, von: tage[0], bis: tage[2] })
  if (lauf.status !== 202 || !lauf.body.sessionId) {
    return { fehler: lauf.body.error ?? `HTTP ${lauf.status}` }
  }
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 3000))
    const stand = await hole(leitung, `/api/planning-sessions/${lauf.body.sessionId}`)
    const sitzung = stand.body.session ?? stand.body
    const st = sitzung?.status
    if (st && !['queued', 'running', 'verifying'].includes(st)) {
      const zuordnung = sitzung.week ?? {}
      const annasTage = zuordnung[annaId] ?? {}
      const typVon = datum => {
        const id = annasTage[datum]?.shiftId
        return dienste.find(d => d.id === id)?.type ?? null
      }
      console.log(`  ${was}: ${tage.map(t => `${t.slice(5)}=${typVon(t) ?? '—'}`).join(' ')}`)
      return { status: st, typVon, sitzung }
    }
  }
  return { fehler: 'nach zwei Minuten kein Ergebnis' }
}

// ── 1 Ausgangslauf: ohne jeden Wunsch ──────────────────────────────────────
console.log('=== Ausgangslauf ohne Wunsch ===')
let ausgang = null
if (solverDa) {
  ausgang = await planRechnen('ohne Wunsch')
  check('Der Ausgangslauf kommt zu einem Plan', !ausgang.fehler,
    ausgang.fehler ?? `Status ${ausgang.status}`)
}

/*
 * Der gewünschte Dienst wird SO gewählt, dass er im Ausgangslauf nicht
 * schon an ALLEN Tagen des Zeitraums steht. Sonst bewiese der Lauf mit
 * Wunsch nichts: Der Dienst wäre ohnehin überall dort gelandet.
 *
 * Hier stand zuerst die strengere Bedingung „kommt im Ausgangslauf gar
 * nicht vor". Die ist falsch und ging prompt rot: Bei drei Tagen und drei
 * Dienstarten kommt im Ausgangslauf jede Art irgendwo vor — die Prüfung
 * verlangte also etwas, was es nicht geben kann, und meldete einen Fehler,
 * wo keiner war. Gebraucht wird nur, dass der Wunsch den Plan VERÄNDERN
 * muss, um erfüllt zu sein.
 *
 * Genommen wird die Art mit den WENIGSTEN Treffern — je weniger, desto
 * deutlicher muss sich der Plan bewegen.
 */
const vorhandeneTypen = Array.from(new Set(dienste.map(d => d.type).filter(Boolean)))
const tageMitTyp = typ => ausgang?.typVon
  ? tage.filter(t => ausgang.typVon(t) === typ).length
  : 0
const wunschTyp = [...vorhandeneTypen].sort((a, b) => tageMitTyp(a) - tageMitTyp(b))[0]
const wunschDienst = dienste.find(d => d.type === wunschTyp)
console.log(`\nGewünscht wird „${wunschDienst?.name ?? wunschTyp}" (${wunschTyp})`)
if (solverDa && !ausgang?.fehler) {
  check('Der gewünschte Dienst steht im Ausgangslauf NICHT schon an allen Tagen',
    !!wunschTyp && tageMitTyp(wunschTyp) < tage.length,
    `„${wunschTyp}" an ${tageMitTyp(wunschTyp)} von ${tage.length} Tagen · `
    + `Ausgangslauf: ${tage.map(t => `${t.slice(5)}=${ausgang.typVon(t) ?? '—'}`).join(' ')}`)
}

// ── 2 Den Zeitraum-Wunsch abgeben ──────────────────────────────────────────
console.log('\n=== Zeitraum-Wunsch abgeben ===')
const abgabe = await sende(anna, '/api/wish-submissions', 'POST', {
  employeeId: annaId, employeeName: annaName, locationId,
  date: tage[0], dateTo: tage[2],
  preferredShiftType: wunschTyp === 'early' ? 'early' : wunschTyp === 'late' ? 'late' : 'mid',
  reason: 'Nachweis §293', importance: 'normal',
})
check('Ein Wunsch über einen Zeitraum wird angenommen',
  abgabe.status === 200 && !!abgabe.body.wish?.id,
  abgabe.body.error ?? `HTTP ${abgabe.status}`)
const wunschId = abgabe.body.wish?.id

check('Der Zeitraum steht am gespeicherten Wunsch',
  abgabe.body.wish?.date === tage[0] && abgabe.body.wish?.dateTo === tage[2],
  `date=${abgabe.body.wish?.date} dateTo=${abgabe.body.wish?.dateTo}`)

check('Ein neuer Wunsch ist zunächst unentschieden',
  (abgabe.body.wish?.entscheidung ?? 'offen') === 'offen',
  `entscheidung=${abgabe.body.wish?.entscheidung}`)

/*
 * DER GEMELDETE FEHLER. Vorher ging ein Zeitraum-Wunsch in eine andere
 * Tabelle, und diese Abfrage fand ihn nie — in der App stand „Wunsch
 * gespeichert" und danach nichts.
 */
const eigeneSicht = await hole(anna, `/api/wish-submissions?employeeId=${annaId}`)
check('Der Mitarbeiter SIEHT seinen Zeitraum-Wunsch nach dem Abgeben',
  (eigeneSicht.body.wishes ?? []).some(w => w.id === wunschId),
  `${(eigeneSicht.body.wishes ?? []).length} Wünsche in der eigenen Liste`)

/*
 * UND DER ZWEITE TEIL DESSELBEN FEHLERS. Die Leitungsseite las `d.submissions`
 * aus einer Antwort, die `{ wishes }` liefert — ihre Wunschliste war immer
 * leer, und der Zwischenschritt vor dem Planen erschien deshalb nie. Diese
 * Prüfung hält den Feldnamen fest.
 */
const leitungsSicht = await hole(leitung, `/api/wish-submissions?locationId=${locationId}`)
check('Die Antwort für die Leitung trägt das Feld „wishes"',
  Array.isArray(leitungsSicht.body.wishes),
  `Felder: ${Object.keys(leitungsSicht.body).join(', ')}`)
check('Die Leitung SIEHT den Wunsch in ihrer Liste',
  (leitungsSicht.body.wishes ?? []).some(w => w.id === wunschId),
  `${(leitungsSicht.body.wishes ?? []).length} Wünsche am Standort`)

// ── 3 Gegenproben der Eingabe ──────────────────────────────────────────────
console.log('\n=== Gegenproben: was NICHT gespeichert wird ===')
const umgekehrt = await sende(anna, '/api/wish-submissions', 'POST', {
  employeeId: annaId, employeeName: annaName, locationId,
  date: tage[2], dateTo: tage[0],
  preferredShiftType: 'early', importance: 'normal',
})
check('Ein umgekehrter Zeitraum wird abgelehnt', umgekehrt.status === 400,
  `HTTP ${umgekehrt.status} · ${umgekehrt.body.error ?? ''}`)

const zuLang = await sende(anna, '/api/wish-submissions', 'POST', {
  employeeId: annaId, employeeName: annaName, locationId,
  date: '2027-01-01', dateTo: '2027-12-31',
  preferredShiftType: 'early', importance: 'normal',
})
check('Ein Zeitraum über ein ganzes Jahr wird abgelehnt', zuLang.status === 400,
  `HTTP ${zuLang.status} · ${zuLang.body.error ?? ''}`)

const fremderName = await sende(anna, '/api/wish-submissions', 'POST', {
  employeeId: 'fremde-kennung', employeeName: 'Jemand anders', locationId,
  date: tage[0], preferredShiftType: 'early', importance: 'normal',
})
check('Ein Wunsch auf fremden Namen wird abgelehnt',
  fremderName.status === 403 || fremderName.status === 404,
  `HTTP ${fremderName.status}`)

// ── 4 Die Entscheidung ─────────────────────────────────────────────────────
console.log('\n=== Die Entscheidung der Leitung ===')
const unsinn = await sende(leitung, `/api/wish-submissions/${wunschId}`, 'PATCH',
  { entscheidung: 'vielleicht' })
check('Ein unbekannter Entscheidungswert wird abgelehnt', unsinn.status === 400,
  `HTTP ${unsinn.status} · ${unsinn.body.error ?? ''}`)

const alterWert = await sende(leitung, `/api/wish-submissions/${wunschId}`, 'PATCH',
  { status: 'approved' })
check('Der alte, falsche Wert „approved" in status wird abgelehnt',
  alterWert.status === 400,
  `HTTP ${alterWert.status} — genau dieser Wert hat die Wunschliste in der App abgebrochen`)

const fremdeEntscheidung = await sende(kita, `/api/wish-submissions/${wunschId}`, 'PATCH',
  { entscheidung: 'genehmigt' })
check('Eine fremde Leitung kann den Wunsch NICHT entscheiden',
  fremdeEntscheidung.status === 403 || fremdeEntscheidung.status === 404,
  `HTTP ${fremdeEntscheidung.status}`)

const eigeneEntscheidung = await sende(anna, `/api/wish-submissions/${wunschId}`, 'PATCH',
  { entscheidung: 'genehmigt' })
check('Der Mitarbeiter kann seinen Wunsch NICHT selbst genehmigen',
  eigeneEntscheidung.status === 403,
  `HTTP ${eigeneEntscheidung.status}`)

const genehmigen = await sende(leitung, `/api/wish-submissions/${wunschId}`, 'PATCH',
  { entscheidung: 'genehmigt' })
check('Die Leitung kann genehmigen', genehmigen.status === 200,
  genehmigen.body.error ?? 'genehmigt')

const nachGenehmigung = (await hole(anna, `/api/wish-submissions?employeeId=${annaId}`))
  .body.wishes?.find(w => w.id === wunschId)
check('Die Genehmigung steht beim Mitarbeiter in der App',
  nachGenehmigung?.entscheidung === 'genehmigt',
  `entscheidung=${nachGenehmigung?.entscheidung}`)

// ── 5 Der Plan hält die Genehmigung ────────────────────────────────────────
if (solverDa && !ausgang?.fehler) {
  console.log('\n=== Lauf mit GENEHMIGTEM Wunsch ===')
  const mitWunsch = await planRechnen('genehmigt')
  check('Der Lauf mit Wunsch kommt zu einem Plan', !mitWunsch.fehler,
    mitWunsch.fehler ?? `Status ${mitWunsch.status}`)

  if (!mitWunsch.fehler) {
    const getroffen = tage.filter(t => mitWunsch.typVon(t) === wunschTyp)
    check('Der genehmigte Wunsch steht an JEDEM Tag seines Zeitraums im Plan',
      getroffen.length === tage.length,
      `${getroffen.length} von ${tage.length} Tagen · ${tage.map(t => `${t.slice(5)}=${mitWunsch.typVon(t) ?? '—'}`).join(' ')}`)
  }

  console.log('\n=== GEGENPROBE: derselbe Wunsch, abgelehnt ===')
  const ablehnen = await sende(leitung, `/api/wish-submissions/${wunschId}`, 'PATCH',
    { entscheidung: 'abgelehnt' })
  check('Die Leitung kann ablehnen', ablehnen.status === 200,
    ablehnen.body.error ?? 'abgelehnt')

  const ohneWunsch = await planRechnen('abgelehnt')
  if (!ohneWunsch.fehler) {
    const getroffen = tage.filter(t => ohneWunsch.typVon(t) === wunschTyp)
    /*
     * Diese Gegenprobe ist der Grund, warum oben eine Dienstart gewählt
     * wurde, die im Ausgangslauf nicht vorkam: Hielte der Plan den
     * abgelehnten Wunsch trotzdem an allen Tagen ein, würde die Prüfung
     * darüber auch bei völlig wirkungslosem Wunsch bestehen.
     */
    check('Ein ABGELEHNTER Wunsch wird nicht eingeplant',
      getroffen.length < tage.length,
      `${getroffen.length} von ${tage.length} Tagen · ${tage.map(t => `${t.slice(5)}=${ohneWunsch.typVon(t) ?? '—'}`).join(' ')}`)
  }
} else if (solverDa) {
  console.log('\n⚠ Der Ausgangslauf kam nicht zustande — die Planungsprüfung wurde ausgelassen.')
}

// ── Zustand zurückgeben ────────────────────────────────────────────────────
if (fremdesPaket) {
  await sende(okun, '/api/okun/dienstplanung', 'PATCH', { locationId, rulePackId: fremdesPaket })
}
if (warGesperrt) {
  await sende(okun, '/api/okun/dienstplanung', 'PATCH', { locationId, dienstplanungFrei: false })
}

process.exit(bilanz() > 0 ? 1 : 0)
