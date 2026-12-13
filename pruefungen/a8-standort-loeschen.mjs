// §404 (§350) Einen Standort löschen — nur, wenn nichts mehr an ihm hängt.
//
//     node --env-file=.env pruefungen/a8-standort-loeschen.mjs
//
// WORUM ES GEHT
// `DELETE /api/locations/[id]` (nur der Betreiber) löschte bis §404 die ZEILE des Standorts und sonst nichts.
// Das Schema kennt mit Absicht fast keine Verknüpfungen der Datenbank; sechzig Tabellen tragen den Standort als
// bloße Kennung. Ihre Zeilen blieben liegen, und keine Seite zeigte sie mehr. Jetzt gilt: Gelöscht wird nur ein
// Standort, an dem nichts mehr hängt; seine Einstellungen gehen mit; sonst sagt die Antwort, was hängt (409).
//
// WIE GEPRÜFT WIRD
// Ein eigenes Unternehmen mit fünf Standorten. An zweien („alles" und „nachbar") legt die Prüfung in JEDER
// Tabelle, die einen Standort trägt, eine Zeile an — die Liste kommt aus dem Bauplan der Datenbank, nicht aus
// dieser Datei. Eine Tabelle, die morgen dazukommt, ist damit von selbst dabei: Sie muss dann entweder
// aufhalten oder in `GEHT_MIT` stehen, sonst wird diese Prüfung rot.
//   • leer:    geht sofort.
//   • kind:    ein Kind und ein Dienst — abgelehnt, und auch der Dienst (eine Einstellung) bleibt stehen.
//   • person:  eine Beschäftigte — abgelehnt.
//   • alles:   abgelehnt, mit GENAU den Tabellen, die aufhalten sollen. Ohne sie: gelöscht, und in keiner der
//              Tabellen bleibt eine Zeile zurück — auch nicht in denen, die per Verknüpfung an einer
//              Einstellung hängen (Nachrichten eines Chatraums, Regeln eines Regelsatzes).
//   • nachbar: wird nie angefasst — von allem, was oben geschieht, bleibt jede seiner Zeilen stehen.
//
// WAS HIER NICHT GEPRÜFT WIRD
// Ob die Einteilung „geht mit / hält auf" für jede Tabelle die RICHTIGE ist — das ist eine Entscheidung, sie
// steht mit Begründung in `src/lib/standort-loeschen.ts`. Und der Augenblick zwischen Zählen und Löschen: Was
// genau dann an einem Standort angelegt würde, bliebe liegen.
//
// Die Zeilen tragen erfundene Werte und stehen nur Sekunden da. Aufgeräumt wird in jedem Fall, auch nach einem
// Abbruch.

import { PrismaClient, Prisma } from '@prisma/client'
import { BASIS, pruefer, login } from './helfer.mjs'

const prisma = new PrismaClient()
const { check, bilanz } = pruefer()

const LAUF = Date.now().toString(36)
const KUNDE = `sl-kunde-${LAUF}`
const ORT = Object.fromEntries(['leer', 'kind', 'person', 'alles', 'nachbar'].map(n => [n, `sl-${n}-${LAUF}`]))

/** Was mit dem Standort gehen soll. Dieselbe Liste wie `GEHT_MIT` im Programm — hier mit Absicht ein zweites Mal. */
const GEHT_MIT = ['ChatRaum', 'ClosurePeriod', 'CustomConstraint', 'KitaGeraet', 'KitaStandort', 'KitaTuerschild',
  'LocationOnboarding', 'LocationPlanningRules', 'LocationRuleModelRecord', 'PlanningPolicy', 'PlanningRuleFeedback',
  'PlanningSession', 'PlanningUnit', 'Shift', 'ShiftDemand', 'SurchargeRuleSet', 'VacationRules', 'WorkflowLearning'].sort()

const MODELLE = Prisma.dmmf.datamodel.models
const TABELLEN = MODELLE.filter(m => m.fields.some(f => f.kind === 'scalar' && f.name === 'locationId'))
const HALTEN_AUF = TABELLEN.map(m => m.name).filter(n => !GEHT_MIT.includes(n)).sort()
// Was per Verknüpfung an einer Tabelle hängt, die mitgeht: Es muss mit ihr verschwinden.
const KINDER = MODELLE.flatMap(m => m.fields
  .filter(f => f.kind === 'object' && f.relationFromFields?.length === 1 && GEHT_MIT.includes(f.type))
  .map(f => ({ modell: m, feld: f.relationFromFields[0], eltern: f.type })))
const ERSTE = Object.fromEntries(Prisma.dmmf.datamodel.enums.map(e => [e.name, e.values[0].name]))
const zugriff = name => prisma[name[0].toLowerCase() + name.slice(1)]

/**
 * Eine Zeile mit erfundenen Werten: jedes Pflichtfeld ohne Vorgabe bekommt etwas, das zu seinem Typ passt.
 * `nr` unterscheidet die Standorte — damit zwei Zeilen derselben Tabelle nie an einer Eindeutigkeit scheitern,
 * die den Standort nicht enthält.
 */
function zeile(m, locationId, nr, fest = {}) {
  const data = {}
  const marke = `sl-${LAUF}-${nr}`
  for (const f of m.fields) {
    if (f.kind === 'object') continue
    if (f.name in fest) { data[f.name] = fest[f.name]; continue }
    if (f.name === 'locationId') { data.locationId = locationId; continue }
    if (f.name === 'customerId') { data.customerId = KUNDE; continue }
    const pflicht = f.isRequired && !f.hasDefaultValue && !f.isUpdatedAt
    if (!pflicht && !f.isUnique) continue
    if (f.isList) { data[f.name] = []; continue }
    if (f.kind === 'enum') { data[f.name] = ERSTE[f.type]; continue }
    const n = f.name.toLowerCase()
    if (f.type === 'String') {
      if (f.isId || f.isUnique || /id$/.test(n)) data[f.name] = `${marke}-${m.name}-${f.name}`.toLowerCase()
      else if (/email/.test(n)) data[f.name] = `${marke}-${m.name.toLowerCase()}@pruefung.invalid`
      else if (/monat|month/.test(n)) data[f.name] = `2026-0${1 + nr}`
      else if (/time|uhr|clock/.test(n)) data[f.name] = '08:00'
      else if (/date|datum|^tag$|von$|bis$|start$|end$|stichtag|frist|week|at$/.test(n)) data[f.name] = `2026-01-${15 + nr}`
      else data[f.name] = `${marke} ${m.name} ${f.name}`
    } else if (['Int', 'Float', 'Decimal', 'BigInt'].includes(f.type)) data[f.name] = /year|jahr/.test(n) ? 2026 : 1 + nr
    else if (f.type === 'Boolean') data[f.name] = false
    else if (f.type === 'DateTime') data[f.name] = new Date()
    else if (f.type === 'Json') data[f.name] = {}
  }
  return data
}

/** In jeder Tabelle mit Standort eine Zeile — und an jeder Einstellung, an der etwas hängen kann, ein Kind. */
async function ueberallEineZeile(locationId, nr) {
  const ohne = []
  const ids = {}
  for (const m of TABELLEN) {
    try {
      const z = await zugriff(m.name).create({ data: zeile(m, locationId, nr) })
      ids[m.name] = z.id
    } catch (fehler) {
      ohne.push(`${m.name}: ${String(fehler.message ?? fehler).split('\n').map(x => x.trim()).filter(Boolean).pop()?.slice(0, 120)}`)
    }
  }
  for (const k of KINDER) {
    if (!ids[k.eltern]) { ohne.push(`${k.modell.name}: ohne Elternzeile in ${k.eltern}`); continue }
    try { await zugriff(k.modell.name).create({ data: zeile(k.modell, locationId, nr, { [k.feld]: ids[k.eltern] }) }) }
    catch (fehler) { ohne.push(`${k.modell.name}: ${String(fehler.message ?? fehler).split('\n').map(x => x.trim()).filter(Boolean).pop()?.slice(0, 120)}`) }
  }
  return { ohne, ids }
}

/** Wie viele Zeilen je Tabelle an diesem Standort stehen — nur die Tabellen mit mindestens einer. */
async function bestand(locationId) {
  const aus = {}
  for (const m of TABELLEN) {
    const zahl = await zugriff(m.name).count({ where: { locationId } })
    if (zahl > 0) aus[m.name] = zahl
  }
  return aus
}
const kinderVon = async ids => {
  let zahl = 0
  for (const k of KINDER) if (ids[k.eltern]) zahl += await zugriff(k.modell.name).count({ where: { [k.feld]: ids[k.eltern] } })
  return zahl
}

async function aufraeumen(elternIds = []) {
  for (const ids of elternIds) {
    for (const k of KINDER) if (ids?.[k.eltern]) await zugriff(k.modell.name).deleteMany({ where: { [k.feld]: ids[k.eltern] } }).catch(() => {})
  }
  for (const locationId of Object.values(ORT)) {
    for (const m of TABELLEN) await zugriff(m.name).deleteMany({ where: { locationId } }).catch(() => {})
  }
  await prisma.adminAuditLog.deleteMany({ where: { entityId: { in: Object.values(ORT) } } }).catch(() => {})
  await prisma.location.deleteMany({ where: { id: { in: Object.values(ORT) } } }).catch(() => {})
  await prisma.customer.deleteMany({ where: { id: KUNDE } }).catch(() => {})
}

const loesche = async (cookie, id) => {
  const r = await fetch(`${BASIS}/api/locations/${id}`, { method: 'DELETE', headers: cookie ? { cookie } : {} })
  return { status: r.status, body: await r.json().catch(() => ({})) }
}
const gibtEs = async id => (await prisma.location.count({ where: { id } })) === 1
const namen = liste => (Array.isArray(liste) ? liste.map(x => x.tabelle).sort().join(',') : 'keine Liste')

const angelegt = []
let fehlerEnde = null
try {
  // ── Ausgangslage ─────────────────────────────────────────────────────────────
  await prisma.customer.create({ data: { id: KUNDE, name: `Standortlöschen ${LAUF}`, contactName: 'Prüfung', contactEmail: `sl-${LAUF}@pruefung.invalid`, status: 'active', plan: 'professional', seatsLicensed: 5, seatsUsed: 77, locationsCount: 99, createdAt: '2026-01-01' } })
  for (const [name, id] of Object.entries(ORT)) {
    // Die gespeicherten Zähler stehen mit Absicht FALSCH da (77, 99, 55): Gelesen werden darf nur, was gezählt ist.
    await prisma.location.create({ data: { id, customerId: KUNDE, name: `SL ${name} ${LAUF}`, address: 'Prüfweg 1', city: 'Berlin', state: 'BE', adminId: '', employeeCount: 55 } })
  }
  const kindModell = MODELLE.find(m => m.name === 'Kind'), dienstModell = MODELLE.find(m => m.name === 'Shift'), personModell = MODELLE.find(m => m.name === 'Employee')
  await prisma.kind.create({ data: zeile(kindModell, ORT.kind, 5) })
  await prisma.shift.create({ data: zeile(dienstModell, ORT.kind, 5) })
  await prisma.employee.create({ data: zeile(personModell, ORT.person, 6) })
  const alles = await ueberallEineZeile(ORT.alles, 0)
  const nachbar = await ueberallEineZeile(ORT.nachbar, 1)
  angelegt.push(alles.ids, nachbar.ids)

  console.log('=== §404 Einen Standort löschen: nur, wenn nichts mehr an ihm hängt ===')
  check(`(Ausgangslage: An „alles" und „nachbar" steht in JEDER der ${TABELLEN.length} Tabellen mit Standort eine Zeile, dazu ${KINDER.length} Zeilen, die per Verknüpfung an einer Einstellung hängen)`,
    alles.ohne.length === 0 && nachbar.ohne.length === 0 && TABELLEN.length >= 55 && KINDER.length >= 5, [...alles.ohne, ...nachbar.ohne].join(' · '))
  check(`(Ausgangslage: Die Einteilung deckt den Bauplan — ${GEHT_MIT.length} Tabellen gehen mit, ${HALTEN_AUF.length} halten auf, und jede, die mitgehen soll, gibt es)`,
    GEHT_MIT.every(n => TABELLEN.some(m => m.name === n)) && GEHT_MIT.length + HALTEN_AUF.length === TABELLEN.length)

  // ── Wer darf ─────────────────────────────────────────────────────────────────
  const okun = await login('okun@okun.de')
  const gf = await login('gf@rheinblick-reha.de')
  const leitung = await login('leitung@rheinblick-reha.de')
  let r = await loesche(null, ORT.leer)
  check('Ohne Anmeldung: 401', r.status === 401, `HTTP ${r.status}`)
  r = await loesche(gf, ORT.leer)
  const r2 = await loesche(leitung, ORT.leer)
  check('Geschäftsführung und Standortleitung (eines anderen Unternehmens): 403 — und der Standort steht noch',
    r.status === 403 && r2.status === 403 && await gibtEs(ORT.leer), `HTTP ${r.status} / ${r2.status}`)

  // ── Die Zahlen daneben ───────────────────────────────────────────────────────
  {
    const kunden = (await (await fetch(`${BASIS}/api/customers`, { headers: { cookie: okun } })).json().catch(() => ({}))).customers ?? []
    const k = kunden.find(x => x.id === KUNDE)
    check('Die Übersicht des Betreibers ZÄHLT: 5 Standorte und 3 Beschäftigte — in der Tabelle stehen (mit Absicht falsch) 99 und 77',
      k?.locationsCount === 5 && k?.seatsUsed === 3, `Standorte ${k?.locationsCount} · Plätze ${k?.seatsUsed}`)
    const orte = (await (await fetch(`${BASIS}/api/locations`, { headers: { cookie: okun } })).json().catch(() => ({}))).locations ?? []
    const zahl = id => orte.find(o => o.id === id)?.employeeCount
    check('… und je Standort: eine Beschäftigte bei „person", keine bei „leer" — in der Tabelle steht bei beiden 55',
      zahl(ORT.person) === 1 && zahl(ORT.leer) === 0 && zahl(ORT.alles) === 1, `person ${zahl(ORT.person)} · leer ${zahl(ORT.leer)} · alles ${zahl(ORT.alles)}`)
  }

  // ── Ein leerer Standort ──────────────────────────────────────────────────────
  r = await loesche(okun, ORT.leer)
  check('Ein Standort, an dem nichts hängt, wird gelöscht (200) — mitgegangen ist nichts',
    r.status === 200 && r.body.deleted === true && Array.isArray(r.body.mitgegangen) && r.body.mitgegangen.length === 0 && !(await gibtEs(ORT.leer)),
    `HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 160)}`)
  check('… und im Protokoll des Betreibers steht, wer es war',
    await prisma.adminAuditLog.count({ where: { action: 'DELETE_LOCATION', entityId: ORT.leer } }) === 1)
  r = await loesche(okun, ORT.leer)
  check('Ein zweites Mal: 404 — es gibt ihn nicht mehr', r.status === 404, `HTTP ${r.status}`)

  // ── Ein Kind ─────────────────────────────────────────────────────────────────
  r = await loesche(okun, ORT.kind)
  check('Hängt EIN Kind am Standort, wird er NICHT gelöscht: 409, und die Antwort nennt „1 × Kinder"',
    r.status === 409 && r.body.grund === 'haengt' && namen(r.body.haengt) === 'Kind' && r.body.haengt[0].was === 'Kinder' && r.body.haengt[0].zahl === 1,
    `HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)
  let b = await bestand(ORT.kind)
  check('… und es ist NICHTS gelöscht: Der Standort steht, das Kind steht, und auch der Dienst — eine Einstellung, die sonst mitginge',
    await gibtEs(ORT.kind) && b.Kind === 1 && b.Shift === 1, JSON.stringify(b))
  check('… und ins Protokoll kommt kein „gelöscht"', await prisma.adminAuditLog.count({ where: { action: 'DELETE_LOCATION', entityId: ORT.kind } }) === 0)
  await prisma.kind.deleteMany({ where: { locationId: ORT.kind } })
  r = await loesche(okun, ORT.kind)
  b = await bestand(ORT.kind)
  check('GEGENPROBE: Ohne das Kind geht derselbe Standort (200) — und der Dienst geht mit ihm, in der Antwort genannt',
    r.status === 200 && namen(r.body.mitgegangen) === 'Shift' && !(await gibtEs(ORT.kind)) && Object.keys(b).length === 0,
    `HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 160)} · übrig: ${JSON.stringify(b)}`)

  // ── Eine Beschäftigte ────────────────────────────────────────────────────────
  r = await loesche(okun, ORT.person)
  check('Hängt eine Beschäftigte am Standort: 409, genannt „Beschäftigte" — sie und der Standort stehen noch',
    r.status === 409 && namen(r.body.haengt) === 'Employee' && r.body.haengt[0].was === 'Beschäftigte'
      && await gibtEs(ORT.person) && (await bestand(ORT.person)).Employee === 1,
    `HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`)

  // ── In jeder Tabelle eine Zeile ──────────────────────────────────────────────
  const vorher = await bestand(ORT.alles)
  r = await loesche(okun, ORT.alles)
  check(`Steht in JEDER Tabelle eine Zeile: 409 — und genannt sind GENAU die ${HALTEN_AUF.length} Tabellen, die aufhalten sollen, jede mit ihrer Zahl`,
    r.status === 409 && namen(r.body.haengt) === HALTEN_AUF.join(',') && r.body.haengt.every(h => h.zahl === 1 && typeof h.was === 'string' && h.was.length > 0),
    `HTTP ${r.status} · genannt, aber nicht erwartet: ${(r.body.haengt ?? []).map(h => h.tabelle).filter(t => !HALTEN_AUF.includes(t)).join(',') || '—'} · erwartet, aber nicht genannt: ${HALTEN_AUF.filter(t => !(r.body.haengt ?? []).some(h => h.tabelle === t)).join(',') || '—'}`)
  b = await bestand(ORT.alles)
  check('… und nichts ist gelöscht: In jeder Tabelle steht die Zeile noch, auch in denen, die mitgehen würden',
    JSON.stringify(b) === JSON.stringify(vorher) && Object.keys(b).length === TABELLEN.length && await kinderVon(alles.ids) === KINDER.length,
    `${Object.keys(b).length} von ${TABELLEN.length} Tabellen · angehängte Zeilen: ${await kinderVon(alles.ids)} von ${KINDER.length}`)
  // Was aufhält, nimmt die Prüfung selbst weg — so, wie es der Betreiber über die Masken täte, wo es welche gibt.
  for (const t of HALTEN_AUF) await zugriff(t).deleteMany({ where: { locationId: ORT.alles } })
  r = await loesche(okun, ORT.alles)
  check(`Ohne sie: gelöscht (200) — und mitgegangen sind GENAU die ${GEHT_MIT.length} Tabellen mit Einstellungen`,
    r.status === 200 && namen(r.body.mitgegangen) === GEHT_MIT.join(',') && !(await gibtEs(ORT.alles)),
    `HTTP ${r.status} · ${namen(r.body.mitgegangen)}`)
  b = await bestand(ORT.alles)
  check('… in KEINER Tabelle bleibt eine Zeile dieses Standorts zurück', Object.keys(b).length === 0, JSON.stringify(b))
  check('… auch nicht, was per Verknüpfung an einer Einstellung hing: Nachrichten und Mitglieder des Chatraums, Regeln des Regelsatzes, Durchgänge des Planungslaufs',
    await kinderVon(alles.ids) === 0, `${await kinderVon(alles.ids)} übrig`)

  // ── Der Nachbar ──────────────────────────────────────────────────────────────
  b = await bestand(ORT.nachbar)
  check('Der Nachbarstandort desselben Unternehmens ist von alledem unberührt: jede seiner Zeilen steht',
    await gibtEs(ORT.nachbar) && Object.keys(b).length === TABELLEN.length && Object.values(b).every(z => z === 1) && await kinderVon(nachbar.ids) === KINDER.length,
    `${Object.keys(b).length} von ${TABELLEN.length} Tabellen · angehängte Zeilen: ${await kinderVon(nachbar.ids)} von ${KINDER.length}`)

  r = await loesche(okun, `sl-gibt-es-nicht-${LAUF}`)
  check('Eine Kennung, die es nicht gibt: 404', r.status === 404, `HTTP ${r.status}`)
} catch (fehler) {
  fehlerEnde = fehler
} finally {
  await aufraeumen(angelegt)
  const rest = (await Promise.all(Object.values(ORT).map(id => bestand(id)))).reduce((s, x) => s + Object.keys(x).length, 0)
  if (!fehlerEnde) check('(Aufgeräumt: Von dieser Prüfung steht nichts mehr in der Datenbank)',
    rest === 0 && await prisma.location.count({ where: { id: { in: Object.values(ORT) } } }) === 0 && await prisma.customer.count({ where: { id: KUNDE } }) === 0)
  await prisma.$disconnect()
}
if (fehlerEnde) { console.error(`\n✗ Abgebrochen: ${fehlerEnde.message ?? fehlerEnde}`); process.exit(1) }
process.exit(bilanz() ? 1 : 0)
