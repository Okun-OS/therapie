// §407 Sitzungen lassen sich beenden — und das Konto folgt der Person.
//
//     node --env-file=.env pruefungen/a9-sitzungen.mjs
//
// WORUM ES GEHT
// Eine Sitzung ist eine unterschriebene Marke im Keks, dreißig Tage gültig. Bis §407 prüfte das Programm
// Unterschrift und Alter — sonst nichts. Ein gelöschtes Konto kam an den Schnittstellen weiter; ein neues
// Passwort sperrte niemanden aus, der schon drin war. Und weil Rolle und Standort zweimal in der Datenbank
// stehen (an der Person und am Konto) und nur die Person geändert wurde, blieb eine abgelöste Leitung mit
// ihrem Konto Leitung, die neue wurde keine, und wer das Haus wechselte, blieb mit seinem Konto im alten (§409).
//
// WIE GEPRÜFT WIRD
// Ein eigenes Unternehmen mit zwei Häusern und eigenen Konten. Jedes Konto meldet sich an, dann geschieht
// etwas — über dieselben Schnittstellen wie in den Masken —, und die ALTE Marke wird noch einmal vorgezeigt:
//   • Das Konto wird gelöscht (Betreiber)                    → die Marke gilt nicht mehr.
//   • Das Passwort wird geändert                             → das andere Gerät ist draußen, dieses bleibt drin.
//   • Das Passwort wird zurückgesetzt                        → wer drin war, ist draußen.
//   • Die Leitung wird gewechselt (Geschäftsführung)         → beide melden sich neu an und SIND dann, was sie
//                                                              sein sollen: die alte Beschäftigte, die neue Leitung.
//   • Eine Person wechselt das Haus                          → ihr Konto steht danach im neuen.
//   • Eine Geschäftsführung wird auf einen Bereich begrenzt  → ihre alte Marke gilt nicht mehr.
//   • Das Konto wird an der Schnittstelle vorbei gelöscht    → nach dem nächsten Neuladen der Tabelle ist es draußen.
// Dazwischen und am Ende die GEGENPROBEN: Ein Konto, an dem nichts geschah, bleibt die ganze Zeit drin — auch
// wenn seine Person mit unverändertem Standort gespeichert wird, und auch nach einem neuen Namen.
//
// WAS HIER NICHT GEPRÜFT WIRD
// Die ersten Augenblicke nach dem Start des Servers (dort gilt jede Marke, bis die Tabelle geladen ist) und
// mehrere Server nebeneinander (ein zweiter erfährt eine Änderung spätestens nach einer Minute). Beides steht in
// `src/lib/sitzungstabelle.ts`; die Regeln der Tabelle prüft `sitzungen.test.ts`.

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { BASIS, pruefer } from './helfer.mjs'

const prisma = new PrismaClient()
const { check, bilanz } = pruefer()

const LAUF = Date.now().toString(36)
const KUNDE = `sz-kunde-${LAUF}`, H1 = `sz-haus1-${LAUF}`, H2 = `sz-haus2-${LAUF}`, BEREICH = `sz-bereich-${LAUF}`
const ALT = 'Test1234!', NEU = `Neu-${LAUF}-Kennwort9!`
const mail = wer => `sz-${wer}-${LAUF}@pruefung.invalid`
const P = {}   // wer → { id (Person), konto (Konto) }

const anmelden = async (wer, passwort = ALT) => {
  const r = await fetch(`${BASIS}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: mail(wer), password: passwort }) })
  return { status: r.status, keks: r.headers.getSetCookie().map(c => c.split(';')[0]).join('; ') }
}
const drin = async wer => { const a = await anmelden(wer); if (a.status !== 200) throw new Error(`Anmeldung ${wer}: HTTP ${a.status}`); return a.keks }
const frage = async (keks, pfad, methode = 'GET', daten) => {
  const r = await fetch(`${BASIS}${pfad}`, { method: methode, headers: { cookie: keks, ...(daten ? { 'Content-Type': 'application/json' } : {}) }, body: daten ? JSON.stringify(daten) : undefined })
  return { status: r.status, body: await r.json().catch(() => ({})), keks: r.headers.getSetCookie().map(c => c.split(';')[0]).filter(c => c.startsWith('okun_session=')).join('; ') }
}
/** Gilt diese Marke an einer gewöhnlichen Schnittstelle (`requireRole`)? */
const gilt = async keks => (await frage(keks, '/api/notifications')).status
/** Warten, bis die Marke nicht mehr gilt — höchstens sechs Sekunden. Gibt zurück, wie lange es dauerte. */
const bisDraussen = async keks => {
  const start = Date.now()
  while (Date.now() - start < 6000) {
    if (await gilt(keks) === 401) return Date.now() - start
    await new Promise(r => setTimeout(r, 150))
  }
  return -1
}
const ich = async keks => (await frage(keks, '/api/auth/me')).body.user ?? null

async function aufraeumen() {
  const konten = await prisma.user.findMany({ where: { email: { startsWith: 'sz-', endsWith: `-${LAUF}@pruefung.invalid` } }, select: { id: true } })
  const personen = await prisma.employee.findMany({ where: { customerId: KUNDE }, select: { id: true } })
  await prisma.notification.deleteMany({ where: { employeeId: { in: personen.map(p => p.id) } } }).catch(() => {})
  await prisma.passwordResetToken.deleteMany({ where: { email: { endsWith: `-${LAUF}@pruefung.invalid` } } }).catch(() => {})
  await prisma.invitationToken.deleteMany({ where: { customerId: KUNDE } }).catch(() => {})
  await prisma.auditLog.deleteMany({ where: { OR: [{ customerId: KUNDE }, { userId: { in: konten.map(k => k.id) } }] } }).catch(() => {})
  await prisma.adminAuditLog.deleteMany({ where: { entityName: { contains: `SZ ${LAUF}` } } }).catch(() => {})
  await prisma.user.deleteMany({ where: { email: { endsWith: `-${LAUF}@pruefung.invalid` } } }).catch(() => {})
  await prisma.employee.deleteMany({ where: { customerId: KUNDE } }).catch(() => {})
  await prisma.bereich.deleteMany({ where: { customerId: KUNDE } }).catch(() => {})
  await prisma.location.deleteMany({ where: { customerId: KUNDE } }).catch(() => {})
  await prisma.customer.deleteMany({ where: { id: KUNDE } }).catch(() => {})
}

let fehlerEnde = null
try {
  // ── Ausgangslage ─────────────────────────────────────────────────────────────
  const hash = await bcrypt.hash(ALT, 4)
  await prisma.customer.create({ data: { id: KUNDE, name: `Sitzungen ${LAUF}`, contactName: 'Prüfung', contactEmail: mail('kontakt'), status: 'active', plan: 'professional', seatsLicensed: 20, seatsUsed: 0, locationsCount: 2, createdAt: '2026-01-01' } })
  await prisma.bereich.create({ data: { id: BEREICH, customerId: KUNDE, name: `SZ ${LAUF} Bereich` } })
  const person = async (wer, role, locationId, mitKonto = true) => {
    const p = await prisma.employee.create({ data: { customerId: KUNDE, locationId, name: `SZ ${LAUF} ${wer}`, email: mail(wer), role, weeklyHours: 30, position: 'Fachkraft', joinedAt: '2025-01-01' } })
    const k = mitKonto ? await prisma.user.create({ data: { email: mail(wer), name: `SZ ${LAUF} ${wer}`, role, passwordHash: hash, customerId: KUNDE, employeeId: p.id, locationId } }) : null
    P[wer] = { id: p.id, konto: k?.id ?? null }
  }
  await prisma.location.create({ data: { id: H1, customerId: KUNDE, bereichId: BEREICH, name: `SZ ${LAUF} Haus 1`, address: 'Prüfweg 1', city: 'Berlin', state: 'BE', adminId: '' } })
  await prisma.location.create({ data: { id: H2, customerId: KUNDE, name: `SZ ${LAUF} Haus 2`, address: 'Prüfweg 2', city: 'Berlin', state: 'BE', adminId: '' } })
  await person('leitung', 'admin', H1)
  for (const wer of ['neu', 'kraft', 'reset', 'umzug', 'weg', 'direkt', 'kontrolle']) await person(wer, 'employee', H1)
  await person('haus2', 'employee', H2)
  await person('eingeladen', 'employee', H2, false)
  await prisma.location.update({ where: { id: H1 }, data: { adminId: P.leitung.id } })
  for (const wer of ['gf', 'gf2']) {
    const k = await prisma.user.create({ data: { email: mail(wer), name: `SZ ${LAUF} ${wer}`, role: 'company', passwordHash: hash, customerId: KUNDE } })
    P[wer] = { id: null, konto: k.id }
  }
  await prisma.invitationToken.create({ data: { token: `sz-einladung-${LAUF}`, email: mail('eingeladen'), role: 'employee', customerId: KUNDE, employeeId: P.eingeladen.id, locationId: H2, expiresAt: new Date(Date.now() + 86400000) } })

  const okun = await (async () => { const r = await fetch(`${BASIS}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'okun@okun.de', password: ALT }) }); return r.headers.getSetCookie().map(c => c.split(';')[0]).join('; ') })()
  const K = {}
  for (const wer of ['leitung', 'neu', 'kraft', 'reset', 'umzug', 'weg', 'direkt', 'kontrolle', 'gf', 'gf2']) K[wer] = await drin(wer)
  const kraft2 = await drin('kraft')   // dieselbe Person an einem zweiten Gerät

  console.log('=== §407 Sitzungen lassen sich beenden ===')
  const anfang = await Promise.all(Object.values(K).map(gilt))
  check('(Ausgangslage: Zehn Konten sind angemeldet, jede Marke gilt — die Konten sind eben erst entstanden, an der Schnittstelle vorbei)',
    anfang.every(s => s === 200) && await gilt(kraft2) === 200, anfang.join(','))

  // ── Ein gelöschtes Konto ─────────────────────────────────────────────────────
  let r = await frage(okun, `/api/users/${P.weg.konto}`, 'DELETE')
  let ms = await bisDraussen(K.weg)
  check('Der Betreiber löscht ein Konto: Seine Marke gilt nicht mehr (401) — bis §407 galt sie weiter, bis zu dreißig Tage',
    r.status === 200 && ms >= 0, `Löschen HTTP ${r.status} · draußen nach ${ms} ms`)
  check('… auch `/api/auth/me` kennt es nicht mehr', (await frage(K.weg, '/api/auth/me')).status === 401)
  check('GEGENPROBE: Das Konto daneben ist weiter drin', await gilt(K.kontrolle) === 200)

  // ── Ein neues Passwort ───────────────────────────────────────────────────────
  r = await frage(K.kraft, '/api/auth/profile', 'PUT', { currentPassword: ALT, newPassword: NEU })
  const kraftNeu = r.keks
  ms = await bisDraussen(kraft2)
  check('Ein neues Passwort: Das ANDERE Gerät derselben Person ist draußen (401)', r.status === 200 && ms >= 0, `Ändern HTTP ${r.status} · draußen nach ${ms} ms`)
  check('… die alte Marke des Geräts, an dem geändert wurde, gilt auch nicht mehr', await gilt(K.kraft) === 401)
  check('… aber dieses Gerät hat eine NEUE Marke bekommen und bleibt drin', kraftNeu.length > 20 && await gilt(kraftNeu) === 200, kraftNeu ? 'Marke gesetzt' : 'keine Marke in der Antwort')
  check('… mit dem alten Passwort kommt niemand mehr hinein, mit dem neuen schon',
    (await anmelden('kraft', ALT)).status === 401 && (await anmelden('kraft', NEU)).status === 200)
  const kraft3 = (await anmelden('kraft', NEU)).keks
  r = await frage(kraftNeu, '/api/auth/profile', 'PUT', { name: `SZ ${LAUF} kraft umbenannt` })
  await new Promise(x => setTimeout(x, 1500))
  check('GEGENPROBE: Ein neuer NAME beendet nichts — das andere Gerät bleibt drin', r.status === 200 && await gilt(kraft3) === 200, `HTTP ${r.status}`)

  // ── Ein zurückgesetztes Passwort ─────────────────────────────────────────────
  await prisma.passwordResetToken.create({ data: { token: `sz-reset-${LAUF}`, email: mail('reset'), expiresAt: new Date(Date.now() + 3600000) } })
  r = await frage('', `/api/auth/reset-password/sz-reset-${LAUF}`, 'POST', { password: NEU })
  ms = await bisDraussen(K.reset)
  check('Ein zurückgesetztes Passwort: Wer schon drin war, ist draußen (401) — das Zurücksetzen läuft in einer Transaktion',
    r.status === 200 && ms >= 0 && (await anmelden('reset', NEU)).status === 200, `Zurücksetzen HTTP ${r.status} · draußen nach ${ms} ms`)

  // ── Die Leitung wechselt ─────────────────────────────────────────────────────
  console.log('\n=== §407 (§409) Das Konto folgt der Person ===')
  check('(Ausgangslage: Die Leitung von Haus 1 kommt an die Einladungen ihres Standorts, die Beschäftigte „neu" nicht)',
    (await frage(K.leitung, '/api/invitations')).status === 200 && (await frage(K.neu, '/api/invitations')).status === 403)
  r = await frage(K.gf, `/api/locations/${H1}/reassign-admin`, 'POST', { newAdminEmployeeId: P.haus2.id })
  check('Leitung eines Standorts wird nur, wer dort arbeitet: eine Person aus Haus 2 für Haus 1 — 400, nichts geändert',
    r.status === 400 && (await prisma.location.findUnique({ where: { id: H1 } })).adminId === P.leitung.id, `HTTP ${r.status}`)
  r = await frage(K.gf, `/api/locations/${H1}/reassign-admin`, 'POST', { newAdminEmployeeId: P.neu.id })
  const msAlt = await bisDraussen(K.leitung), msNeu = await bisDraussen(K.neu)
  check('Die Geschäftsführung wechselt die Leitung: Die Marken der bisherigen UND der neuen Leitung gelten nicht mehr',
    r.status === 200 && msAlt >= 0 && msNeu >= 0, `HTTP ${r.status} · bisherige draußen nach ${msAlt} ms, neue nach ${msNeu} ms`)
  const alteLeitung = await drin('leitung'), neueLeitung = await drin('neu')
  let a = await ich(alteLeitung), n = await ich(neueLeitung)
  check('Neu angemeldet IST die bisherige Leitung Beschäftigte: Rolle „employee", und an die Einladungen kommt sie nicht mehr (403) — bis §407 blieb ihr Konto Leitung',
    a?.role === 'employee' && (await frage(alteLeitung, '/api/invitations')).status === 403, `Rolle ${a?.role}`)
  check('… und die neue IST Leitung: Rolle „admin" am Haus 1, und sie kommt an die Einladungen (200) — bis §407 blieb ihr Konto Beschäftigte',
    n?.role === 'admin' && n?.locationId === H1 && (await frage(neueLeitung, '/api/invitations')).status === 200, `Rolle ${n?.role} · Standort ${n?.locationId === H1 ? 'Haus 1' : n?.locationId}`)
  r = await frage(K.gf, `/api/locations/${H2}/reassign-admin`, 'POST', { newAdminEmployeeId: P.eingeladen.id })
  const einladung = await prisma.invitationToken.findUnique({ where: { token: `sz-einladung-${LAUF}` } })
  check('Wer zur Leitung ernannt wird, bevor die Einladung angenommen ist: Die EINLADUNG lautet danach auf Leitung — aus ihr entsteht das Konto erst',
    r.status === 200 && einladung?.role === 'admin' && einladung?.locationId === H2, `HTTP ${r.status} · Einladung ${einladung?.role}`)

  // ── Eine Person wechselt das Haus ────────────────────────────────────────────
  r = await frage(K.gf, `/api/employees/${P.umzug.id}`, 'PATCH', { locationId: H2 })
  ms = await bisDraussen(K.umzug)
  const umgezogen = ms >= 0 ? await ich(await drin('umzug')) : null
  check('Eine Person wechselt ins andere Haus: Ihre alte Marke gilt nicht mehr, und neu angemeldet steht ihr Konto im NEUEN Haus — bis §407 blieb es im alten',
    r.status === 200 && ms >= 0 && umgezogen?.locationId === H2, `HTTP ${r.status} · draußen nach ${ms} ms · Standort ${umgezogen?.locationId === H2 ? 'Haus 2' : umgezogen?.locationId}`)
  r = await frage(K.gf, `/api/employees/${P.kontrolle.id}`, 'PATCH', { phone: '030 1234567', locationId: H1 })
  await new Promise(x => setTimeout(x, 1500))
  check('GEGENPROBE: Wird eine Person mit UNVERÄNDERTEM Standort gespeichert (die Masken schicken ihn immer mit), bleibt sie drin',
    r.status === 200 && await gilt(K.kontrolle) === 200, `HTTP ${r.status} · Marke ${await gilt(K.kontrolle)}`)

  // ── Eine Geschäftsführung wird auf einen Bereich begrenzt ────────────────────
  r = await frage(K.gf, `/api/bereiche/${BEREICH}/users`, 'PUT', { userIds: [P.gf2.konto] })
  ms = await bisDraussen(K.gf2)
  check('Eine Geschäftsführung wird auf einen Bereich begrenzt: Ihre alte Marke — ohne die Begrenzung — gilt nicht mehr',
    r.status === 200 && ms >= 0 && (await anmelden('gf2')).status === 200, `HTTP ${r.status} · draußen nach ${ms} ms`)
  check('GEGENPROBE: Die Geschäftsführung, die es eingestellt hat, ist weiter drin', await gilt(K.gf) === 200)

  // ── An der Schnittstelle vorbei ──────────────────────────────────────────────
  await prisma.user.delete({ where: { id: P.direkt.konto } })   // ein anderer Prozess — der Server sieht es nicht
  r = await frage(K.gf, '/api/auth/profile', 'PUT', { name: `SZ ${LAUF} gf umbenannt` })   // irgendein Schreiben an einem Konto lädt die Tabelle neu
  const gfNeu = r.keks || K.gf
  ms = await bisDraussen(K.direkt)
  check('Ein Konto, das AN DER SCHNITTSTELLE VORBEI gelöscht wurde: Sobald die Tabelle neu geladen ist, gilt seine Marke nicht mehr',
    ms >= 0, `draußen nach ${ms} ms`)

  // ── Wer nichts getan hat ─────────────────────────────────────────────────────
  check('GEGENPROBE am Ende: Das Konto, an dem nichts geschah, war die ganze Zeit drin — durch jedes Neuladen der Tabelle hindurch',
    await gilt(K.kontrolle) === 200 && await gilt(gfNeu) === 200 && (await ich(K.kontrolle))?.role === 'employee')
} catch (fehler) {
  fehlerEnde = fehler
} finally {
  await aufraeumen()
  if (!fehlerEnde) check('(Aufgeräumt: Von dieser Prüfung steht nichts mehr in der Datenbank)',
    await prisma.user.count({ where: { email: { endsWith: `-${LAUF}@pruefung.invalid` } } }) === 0
      && await prisma.employee.count({ where: { customerId: KUNDE } }) === 0 && await prisma.customer.count({ where: { id: KUNDE } }) === 0)
  await prisma.$disconnect()
}
if (fehlerEnde) { console.error(`\n✗ Abgebrochen: ${fehlerEnde.message ?? fehlerEnde}`); process.exit(1) }
process.exit(bilanz() ? 1 : 0)
