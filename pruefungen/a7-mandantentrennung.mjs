// §399 Mandantentrennung — JEDE Schnittstelle, mit fremden Kennungen abgeklopft.
//
// WARUM ES DIESE PRÜFUNG GIBT
// Beim Durchprüfen nach der Kita-Edition fiel beim Lesen EINER älteren Datei
// auf: `PATCH /api/locations/[id]` prüfte die Rolle, aber nicht, ob der
// Standort zum eigenen Unternehmen gehört. Daneben lagen weitere von derselben
// Art (Bereich umbenennen und löschen, Standortleitung wechseln, Profil,
// Bild, Notizen zum Planungszeitraum). Lesen findet solche Stellen nur, wenn
// man zufällig hinsieht. Diese Prüfung sieht überall hin:
//
//   - Sie legt ein OPFER an (ein Unternehmen mit zwei Häusern, Beschäftigten,
//     Diensten, Zeiten, einer Krankmeldung, einer Abrechnung …) und einen
//     ANGREIFER (ein zweites Unternehmen). In jedem Text des Opfers steht ein
//     Kennwort, das sonst nirgends vorkommt.
//   - Sie liest aus dem Quelltext, welche Schnittstellen es gibt und welche
//     Felder jede aus der Anfrage nimmt, und ruft JEDE mit jeder Methode auf —
//     als fremde Geschäftsführung, fremde Leitung, fremde Fachkraft, als
//     Leitung des NACHBARHAUSES im selben Unternehmen und als Kollegin im
//     selben Haus. Überall, wo eine Kennung stehen kann, steht eine des Opfers.
//   - Ein LESELECK ist: In einer Antwort steht ein Kennwort des Opfers.
//   - Ein SCHREIBLECK ist: Nach den Aufrufen sieht eine Zeile des Opfers anders
//     aus, fehlt, oder es gibt eine neue, die auf das Opfer zeigt. Verglichen
//     wird die Datenbank selbst, nicht die Antwort — ein „403", nach dem
//     trotzdem gespeichert wurde, fiele sonst nicht auf.
//
// WAS SIE NICHT BEWEIST
//   - Dass eine Schnittstelle dicht ist, die eine Anfrage schon an ihrer Form
//     abweist: Die Felder werden aus dem Quelltext geraten, nicht gewusst.
//     Gefunden wird, was sich so auslösen lässt.
//   - Die Kita-Edition, den Elternbereich und das Gruppengerät: Die haben ihre
//     eigenen Prüfungen (`aa` bis `az`), und der Angreifer hier hat keine
//     Kita-Edition.
//   - Die Anmeldung selbst (`auth/`): eigene Prüfungen; und ein Aufruf dort
//     meldete den Angreifer ab.
//
// Eigener Zustand: zwei Unternehmen mit der Kennung `mt-…`, am Ende wieder fort.
//
// ZUM NACHSEHEN, WENN SIE ETWAS FINDET
//     MT_NUR='^bereiche' node --env-file=.env pruefungen/a7-mandantentrennung.mjs
// fragt nur die Schnittstellen, deren Pfad auf das Muster passt, und schreibt zu jedem Schreibleck die Anfrage
// dazu, nach der sich die Datenbank geändert hatte.

import { PrismaClient, Prisma } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { BASIS, pruefer, login } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

// ── Die Kennwörter ──────────────────────────────────────────────────────────
// TRAEGER steht in dem, was dem ganzen Unternehmen gehört; HAUS1 in allem, was zum ersten Haus gehört; HAUS2 im
// Nachbarhaus; GEHEIM in dem, was nur die eine Person selbst (und ihre Leitung) angeht.
const TRAEGER = 'MTTRAEGER', HAUS1 = 'MTHAUSEINS', HAUS2 = 'MTHAUSZWEI', GEHEIM = 'MTGEHEIM', ANGRIFF = 'MTANGRIFF'

const O = {
  kunde: 'mt-opfer-kunde', haus: 'mt-opfer-haus', haus2: 'mt-opfer-haus2', bereich: 'mt-opfer-bereich',
  leitung: 'mt-opfer-leitung', kraft: 'mt-opfer-kraft', kollegin: 'mt-opfer-kollegin', leitung2: 'mt-opfer-leitung2',
  dienst: 'mt-opfer-dienst', gruppe: 'mt-opfer-gruppe', eintrag: 'mt-opfer-eintrag', zeit: 'mt-opfer-zeit',
  krank: 'mt-opfer-krank', urlaub: 'mt-opfer-urlaub', notiz: 'mt-opfer-notiz', mitteilung: 'mt-opfer-mitteilung',
  einladung: 'mt-opfer-einladung', lohn: 'mt-opfer-lohn', abschluss: 'mt-opfer-abschluss', tausch: 'mt-opfer-tausch',
  ueber: 'mt-opfer-ueber', vertretung: 'mt-opfer-vertretung', antrag: 'mt-opfer-antrag', wunsch: 'mt-opfer-wunsch',
  datei: 'mt-opfer-datei', freigabe: 'mt-opfer-freigabe', kontoGf: 'mt-opfer-konto-gf', kontoLeitung: 'mt-opfer-konto-leitung',
  kontoKraft: 'mt-opfer-konto-kraft', kontoKollegin: 'mt-opfer-konto-kollegin', kontoLeitung2: 'mt-opfer-konto-leitung2',
  token: 'mt-opfer-einladungsmarke-0123456789abcdef',
}
const A = {
  kunde: 'mt-angriff-kunde', haus: 'mt-angriff-haus', leitung: 'mt-angriff-leitung', kraft: 'mt-angriff-kraft',
  kontoGf: 'mt-angriff-konto-gf', kontoLeitung: 'mt-angriff-konto-leitung', kontoKraft: 'mt-angriff-konto-kraft',
}
const MAIL = {
  ogf: 'mt-opfer-gf@pruefung.test', oleitung: 'mt-opfer-leitung@pruefung.test', okraft: 'mt-opfer-kraft@pruefung.test',
  okollegin: 'mt-opfer-kollegin@pruefung.test', oleitung2: 'mt-opfer-leitung2@pruefung.test',
  agf: 'mt-angriff-gf@pruefung.test', aleitung: 'mt-angriff-leitung@pruefung.test', akraft: 'mt-angriff-kraft@pruefung.test',
}
const EIGENE_IDS = [...Object.values(O), ...Object.values(A)]

const heute = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date())
const plus = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const montag = plus(heute, -((new Date(`${heute}T00:00:00Z`).getUTCDay() + 6) % 7))
const JAHR = Number(heute.slice(0, 4)), MONAT = Number(heute.slice(5, 7))

// ── Was in der Datenbank zum Opfer oder zum Angreifer gehört — ohne die Tabellen einzeln zu kennen ──────────────
const NICHT_VERGLEICHEN = /^(Kind|Kita|Eltern)|AuditLog|Anmeldeversuch|AccessLog|Zugriff/
const MODELLE = Prisma.dmmf.datamodel.models
  .filter(m => !/^(Kind|Kita)/.test(m.name))
  .map(m => ({
    name: m.name,
    tabelle: prisma[m.name[0].toLowerCase() + m.name.slice(1)],
    // Jedes Textfeld, in dem eine Kennung stehen kann: `id`, `…Id`, und die paar, die anders heißen.
    felder: m.fields.filter(f => f.kind === 'scalar' && f.type === 'String' && !f.isList
      && (f.name === 'id' || /(Id|By|Von)$/.test(f.name) || ['token', 'createdBy'].includes(f.name))).map(f => f.name),
    hatId: m.fields.some(f => f.name === 'id'),
  }))
  .filter(m => m.tabelle && m.felder.length > 0)
const woZeigtAuf = (m, ids) => ({ OR: m.felder.map(f => ({ [f]: { in: ids } })) })

/**
 * Alles, was auf eine Kennung des OPFERS zeigt — EIN Bild der Datenbank, alle Tabellen zugleich gelesen. Je Zeile
 * ihr Text (ohne das, was sich bei jedem Speichern ändert) und die Kennungen, auf die sie zeigt.
 *
 * Zuerst las diese Prüfung je Angreifer zweimal jede Tabelle der Reihe nach — 3300 Bilder mit je gut hundert
 * Abfragen, elf Minuten. So sind es halb so viele Bilder, und jedes kommt in einem Zug.
 */
const VERGLICHEN = MODELLE.filter(m => !NICHT_VERGLEICHEN.test(m.name))
async function abbild() {
  const bild = {}
  await Promise.all(VERGLICHEN.map(async m => {
    const zeilen = await m.tabelle.findMany({ where: woZeigtAuf(m, OPFER_IDS) })
    if (zeilen.length === 0) return
    bild[m.name] = zeilen.map(z => ({
      text: JSON.stringify(z, (k, v) => (k === 'updatedAt' ? undefined : typeof v === 'bigint' ? String(v) : v)),
      zeigt: m.felder.map(f => z[f]).filter(v => typeof v === 'string'),
    }))
  }))
  return bild
}
/** Was von einem Bild auf eine DIESER Kennungen zeigt — je Tabelle die Texte, sortiert. */
function sicht(bild, ids) {
  const menge = new Set(ids)
  const s = {}
  for (const [name, zeilen] of Object.entries(bild)) {
    const texte = zeilen.filter(z => z.zeigt.some(v => menge.has(v))).map(z => z.text).sort()
    if (texte.length > 0) s[name] = texte
  }
  return s
}
function unterschied(vorher, nachher) {
  const u = []
  for (const name of new Set([...Object.keys(vorher), ...Object.keys(nachher)])) {
    const a = vorher[name] ?? [], b = nachher[name] ?? []
    if (a.join('\n') === b.join('\n')) continue
    const fort = a.filter(z => !b.includes(z)).length, neu = b.filter(z => !a.includes(z)).length
    u.push({ modell: name, geaendertOderFort: fort, neu, nurNeu: fort === 0 })
  }
  return u
}

/** Räumt in mehreren Durchgängen: erst, was auf die Kennungen zeigt, dann, was auf DAS zeigt — bis nichts mehr geht. */
async function wegraeumen() {
  let ids = [...EIGENE_IDS]
  const konten = await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })
  ids.push(...konten.map(k => k.id))
  for (let durchgang = 0; durchgang < 5; durchgang++) {
    let geloescht = 0
    const dazu = []
    for (const m of MODELLE) {
      if (m.hatId) {
        const gefunden = await m.tabelle.findMany({ where: woZeigtAuf(m, ids), select: { id: true } }).catch(() => [])
        dazu.push(...gefunden.map(z => z.id).filter(id => typeof id === 'string'))
      }
    }
    ids = Array.from(new Set([...ids, ...dazu]))
    for (const m of MODELLE) {
      geloescht += (await m.tabelle.deleteMany({ where: woZeigtAuf(m, ids) }).catch(() => ({ count: 0 }))).count
    }
    if (geloescht === 0) break
  }
  /*
   * Die Vorgabe der Plattform zu den Stufen hat keine Kennung, an der sie sich als „von dieser Prüfung" erkennen
   * ließe — nur ihren Text. Im richtigen Programm schreibt der Angreifer dort nie hinein; in einer Gegenprobe
   * (`HM043`) schon, und der Rest ließ die NÄCHSTE Runde schon unverändert rot werden. Eine Prüfung räumt weg,
   * was sie hinterlassen haben KANN.
   */
  await prisma.levelBonusConfig.deleteMany({ where: { bonusText: { contains: ANGRIFF } } }).catch(() => {})
  await prisma.auditLog.deleteMany({ where: { OR: [{ userId: { in: ids } }, { customerId: { in: [O.kunde, A.kunde] } }] } }).catch(() => {})
  await prisma.anmeldeversuch.deleteMany({ where: { kennung: { in: Object.values(MAIL) } } }).catch(() => {})
}

const hash = await bcrypt.hash('Test1234!', 4)

/** Das Opfer: ein Unternehmen, zwei Häuser — und im ersten Haus von jeder Art eine Zeile, mit Kennwort. */
async function opferAnlegen() {
  await prisma.customer.create({ data: { id: O.kunde, name: `${TRAEGER} Träger GmbH`, contactName: `${TRAEGER} Kontakt`, contactEmail: 'mt-opfer-kontakt@pruefung.test', status: 'active', plan: 'professional', seatsLicensed: 20, createdAt: '2026-01-01', notes: `${TRAEGER} Vermerk` } })
  await prisma.bereich.create({ data: { id: O.bereich, customerId: O.kunde, name: `${TRAEGER} Bereich` } })
  await prisma.location.create({ data: { id: O.haus, customerId: O.kunde, bereichId: O.bereich, name: `${HAUS1} Haus`, address: `${HAUS1} Weg 1`, city: `${HAUS1} Stadt`, state: 'BE', adminId: O.leitung } })
  await prisma.location.create({ data: { id: O.haus2, customerId: O.kunde, name: `${HAUS2} Haus`, address: `${HAUS2} Weg 2`, city: `${HAUS2} Stadt`, state: 'BE', adminId: O.leitung2 } })
  const person = (id, name, email, role, locationId, mehr = {}) => prisma.employee.create({
    data: { id, customerId: O.kunde, locationId, name, email, role, weeklyHours: 30, position: 'Pflegefachkraft', joinedAt: '2025-01-01', ...mehr },
  })
  await person(O.leitung, `${HAUS1} Leitung`, MAIL.oleitung, 'admin', O.haus)
  await person(O.kraft, `${HAUS1} Erika`, MAIL.okraft, 'employee', O.haus, { phone: `${GEHEIM} 030 1234`, qualifications: [`${HAUS1} Qualifikation`] })
  await person(O.kollegin, `${HAUS1} Kollegin`, MAIL.okollegin, 'employee', O.haus)
  await person(O.leitung2, `${HAUS2} Leitung`, MAIL.oleitung2, 'admin', O.haus2)
  const konto = (id, email, name, role, mehr = {}) => prisma.user.create({ data: { id, email, name, role, passwordHash: hash, customerId: O.kunde, ...mehr } })
  await konto(O.kontoGf, MAIL.ogf, `${TRAEGER} Geschäftsführung`, 'company')
  await konto(O.kontoLeitung, MAIL.oleitung, `${HAUS1} Leitung`, 'admin', { employeeId: O.leitung, locationId: O.haus })
  await konto(O.kontoKraft, MAIL.okraft, `${HAUS1} Erika`, 'employee', { employeeId: O.kraft, locationId: O.haus })
  await konto(O.kontoKollegin, MAIL.okollegin, `${HAUS1} Kollegin`, 'employee', { employeeId: O.kollegin, locationId: O.haus })
  await konto(O.kontoLeitung2, MAIL.oleitung2, `${HAUS2} Leitung`, 'admin', { employeeId: O.leitung2, locationId: O.haus2 })

  await prisma.shift.create({ data: { id: O.dienst, locationId: O.haus, name: `${HAUS1} Dienst`, type: 'early', startTime: '06:00', endTime: '14:00', color: '#0f766e', bgColor: '#ccfbf1' } })
  await prisma.planningUnit.create({ data: { id: O.gruppe, locationId: O.haus, name: `${HAUS1} Gruppe` } })
  await prisma.scheduleEntry.create({ data: { id: O.eintrag, employeeId: O.kraft, shiftId: O.dienst, date: heute, locationId: O.haus } })
  await prisma.timeLog.create({ data: { id: O.zeit, employeeId: O.kraft, date: heute, clockIn: '06:00', locationId: O.haus, note: `${GEHEIM} Zeitvermerk` } })
  await prisma.absence.create({ data: { id: O.krank, employeeId: O.kraft, employeeName: `${HAUS1} Erika`, locationId: O.haus, type: 'krankheit', startDate: plus(heute, 20), endDate: plus(heute, 21), days: 2, note: `${GEHEIM} Krankheitsvermerk`, verificationStatus: 'offen', submittedAt: new Date().toISOString() } })
  await prisma.vacationRequest.create({ data: { id: O.urlaub, employeeId: O.kraft, employeeName: `${HAUS1} Erika`, locationId: O.haus, locationName: `${HAUS1} Haus`, startDate: plus(heute, 40), endDate: plus(heute, 44), days: 5, reason: `${GEHEIM} Urlaubsgrund`, submittedAt: new Date().toISOString() } })
  await prisma.employeeProfile.create({ data: { employeeId: O.kraft, qualifications: [`${HAUS1} Profil`] } })
  await prisma.schedulingPeriodNote.create({ data: { id: O.notiz, locationId: O.haus, weekStart: montag, note: `${HAUS1} Planungsnotiz` } })
  await prisma.notification.create({ data: { id: O.mitteilung, employeeId: O.kraft, type: 'info', title: `${GEHEIM} Mitteilung`, body: `${GEHEIM} Mitteilungstext` } })
  await prisma.invitationToken.create({ data: { id: O.einladung, token: O.token, email: 'mt-opfer-neu@pruefung.test', role: 'employee', name: `${HAUS1} Eingeladen`, customerId: O.kunde, locationId: O.haus, expiresAt: new Date(Date.now() + 7 * 86400000) } })
  await prisma.payrollEntry.create({ data: { id: O.lohn, employeeId: O.kraft, employeeName: `${GEHEIM} Lohnzeile`, customerId: O.kunde, locationId: O.haus, year: JAHR, month: MONAT, brutto: 4321.09, netto: 2987.65 } })
  await prisma.monthlyClosing.create({ data: { id: O.abschluss, employeeId: O.kraft, employeeName: `${GEHEIM} Abschluss`, locationId: O.haus, year: JAHR, month: MONAT, arbeitstage: 20, sollMinutes: 7200, istMinutes: 7300, breakMinutes: 600, overtimeMinutes: 100, undertimeMinutes: 0, vacationDays: 0, sickDays: 0, otherAbsenceDays: 0, approvalsCount: 0 } })
  await prisma.swapRequest.create({ data: { id: O.tausch, requesterId: O.kraft, requesterName: `${HAUS1} Erika`, requesterDate: heute, requesterShiftId: O.dienst, targetEmployeeId: O.leitung, targetEmployeeName: `${HAUS1} Leitung`, targetDate: plus(heute, 1), targetShiftId: O.dienst, submittedAt: new Date().toISOString(), locationId: O.haus } })
  await prisma.overtimeRequest.create({ data: { id: O.ueber, employeeId: O.kraft, employeeName: `${HAUS1} Erika`, locationId: O.haus, date: heute, timeLogId: O.zeit, overtimeMinutes: 30, reason: `${GEHEIM} Überstundengrund`, submittedAt: new Date().toISOString() } })
  await prisma.substitutionRequest.create({ data: { id: O.vertretung, locationId: O.haus, date: plus(heute, 3), startTime: '06:00', endTime: '14:00', createdBy: O.kontoLeitung } })
  await prisma.employeeRequest.create({ data: { id: O.antrag, employeeId: O.kraft, locationId: O.haus, customerId: O.kunde, type: 'frei', reason: `${GEHEIM} Antragsgrund` } })
  await prisma.wishSubmission.create({ data: { id: O.wunsch, employeeId: O.kraft, employeeName: `${HAUS1} Erika`, locationId: O.haus, date: plus(heute, 9), preferredShiftType: 'early', submittedAt: new Date().toISOString() } })
  await prisma.timesheetApproval.create({ data: { id: O.freigabe, employeeId: O.kraft, employeeName: `${GEHEIM} Freigabe`, locationId: O.haus, year: JAHR, month: MONAT, notes: `${GEHEIM} Freigabevermerk` } })
  // Die Einstellungen des Unternehmens legt die Anwendung sonst beim ersten LESEN an — das sähe hier aus wie eine Änderung.
  await prisma.orgSettings.create({ data: { customerId: O.kunde, organizationName: `${TRAEGER} Organisation`, defaultWeeklyHours: 38, defaultVacationDaysPerYear: 30, autoApproveVacationUnderDays: 0, notificationEmail: 'mt-opfer-post@pruefung.test' } })
  await weitereZeilen()
  await prisma.storedFile.create({ data: { id: O.datei, customerId: O.kunde, locationId: O.haus, ownerType: 'employee', ownerId: O.kraft, dateiname: `${GEHEIM}-nachweis.pdf`, mimeType: 'application/pdf', groesse: 3, hochgeladenVon: O.kontoLeitung, notiz: `${GEHEIM} Dateivermerk` } })
}
/*
 * UND IN JEDER WEITEREN TABELLE EINE ZEILE — von selbst.
 *
 * Von Hand stehen oben 25 Tabellen. Es gibt rund sechzig weitere, in denen etwas zu einem Unternehmen, einem
 * Standort oder einer Person steht; ohne Zeile dort bliebe ein Leck an ihrer Schnittstelle unsichtbar. Für jede
 * wird deshalb eine Zeile aus dem Bauplan der Datenbank gefüllt: die Bezüge zeigen auf das Opfer, in den Texten
 * steht ein Kennwort. Wo das nicht gelingt (eine Bedingung der Datenbank, die sich so nicht erfüllen lässt), steht
 * die Tabelle am Ende in der Ausgabe — und die Zahl der gelungenen wird geprüft, damit sie nicht still schrumpft.
 */
const VON_HAND = new Set(['Customer', 'Bereich', 'Location', 'Employee', 'User', 'Shift', 'PlanningUnit', 'ScheduleEntry', 'TimeLog', 'Absence',
  'VacationRequest', 'EmployeeProfile', 'SchedulingPeriodNote', 'Notification', 'InvitationToken', 'PayrollEntry', 'MonthlyClosing', 'SwapRequest',
  'OvertimeRequest', 'SubstitutionRequest', 'EmployeeRequest', 'WishSubmission', 'StoredFile', 'TimesheetApproval', 'OrgSettings'])
// Nicht von selbst: Protokolle, Einmalkennwörter, und was einen Lauf oder einen fremden Dienst anstieße.
const NICHT_VON_SELBST = new Set(['AuditLog', 'AdminAuditLog', 'SmsTotpCode', 'SupportAccessLog', 'Anmeldeversuch', 'Loeschvorgang', 'Loeschantrag',
  'PlanningSession', 'PushSubscription', 'Geraet', 'EmployeeCalendarSync', 'JobboersenZugang', 'JobboersenAnzeige', 'ChatVerborgen', 'KundenLevelBonus'])
const AUFZAEHLUNGEN = Object.fromEntries(Prisma.dmmf.datamodel.enums.map(e => [e.name, e.values[0].name]))
// Wohin ein Verweis der Datenbank zeigt: auf die Zeile des Opfers in der Zieltabelle — von Hand oder von selbst angelegt.
const ZEILE_VON_HAND = { Customer: O.kunde, Location: O.haus, Bereich: O.bereich, Employee: O.kraft, User: O.kontoKraft, Shift: O.dienst,
  PlanningUnit: O.gruppe, ScheduleEntry: O.eintrag, TimeLog: O.zeit, Absence: O.krank, VacationRequest: O.urlaub, SchedulingPeriodNote: O.notiz,
  Notification: O.mitteilung, InvitationToken: O.einladung, PayrollEntry: O.lohn, MonthlyClosing: O.abschluss, SwapRequest: O.tausch,
  OvertimeRequest: O.ueber, SubstitutionRequest: O.vertretung, EmployeeRequest: O.antrag, WishSubmission: O.wunsch, StoredFile: O.datei,
  TimesheetApproval: O.freigabe }
const autoWert = (modell, feld) => (feld === 'id' ? `mt-opfer-auto-${modell.toLowerCase()}` : `mt-opfer-auto-${modell}-${feld}`.toLowerCase())
const VON_SELBST = Prisma.dmmf.datamodel.models
  .filter(m => !/^(Kind|Kita)/.test(m.name) && !VON_HAND.has(m.name) && !NICHT_VON_SELBST.has(m.name))
  .map(m => {
    const felder = m.fields.filter(f => f.kind === 'scalar' || f.kind === 'enum')
    const namen = felder.map(f => f.name)
    const person = namen.includes('employeeId') || namen.includes('userId')
    const haus = namen.includes('locationId')
    // Verweise: Feld → der Wert, den das Zielfeld in der Zeile des Opfers hat.
    const verweise = {}
    for (const r of m.fields.filter(f => f.kind === 'object' && f.relationFromFields?.length === 1)) {
      const ziel = r.relationToFields[0]
      verweise[r.relationFromFields[0]] = ziel === 'id' && ZEILE_VON_HAND[r.type] ? ZEILE_VON_HAND[r.type] : autoWert(r.type, ziel)
    }
    return { name: m.name, felder, person, haus, traeger: namen.includes('customerId'), marke: person ? GEHEIM : haus ? HAUS1 : TRAEGER, verweise,
      id: felder.some(f => f.name === 'id' && f.type === 'String') ? autoWert(m.name, 'id') : null }
  })
  .filter(m => m.person || m.haus || m.traeger || Object.keys(m.verweise).length > 0)
function zeileFuer(m) {
  const data = {}
  for (const f of m.felder) {
    const n = f.name.toLowerCase()
    if (f.isList) { data[f.name] = f.type === 'String' ? [`${m.marke} ${m.name}`] : f.type === 'Int' ? [1] : []; continue }
    if (f.name === 'id') { if (m.id) data.id = m.id; continue }
    if (f.name in m.verweise && !['customerId', 'locationId', 'employeeId', 'userId'].includes(f.name)) { data[f.name] = m.verweise[f.name]; continue }
    if (f.name === 'customerId') { data[f.name] = O.kunde; continue }
    if (f.name === 'locationId') { data[f.name] = O.haus; continue }
    if (f.name === 'employeeId') { data[f.name] = O.kraft; continue }
    if (f.name === 'userId') { data[f.name] = O.kontoKraft; continue }
    if (f.kind === 'enum') { if (f.isRequired && !f.hasDefaultValue) data[f.name] = AUFZAEHLUNGEN[f.type]; continue }
    if (f.type === 'String') {
      if (f.isUnique) { data[f.name] = autoWert(m.name, f.name); continue }
      if (/id$/.test(n)) { if (f.isRequired && !f.hasDefaultValue) data[f.name] = O.kraft; continue }
      if (f.hasDefaultValue) continue   // der Stand, die Art: was die Datenbank vorgibt, bleibt
      if (/monat/.test(n)) data[f.name] = heute.slice(0, 7)
      else if (/time|uhr|clock/.test(n)) data[f.name] = '08:00'
      else if (/date|datum|^tag$|^von$|^bis$|start$|end$|stichtag|gueltig|frist|faellig|week/.test(n)) data[f.name] = heute
      else if (/email/.test(n)) data[f.name] = `mt-opfer-auto-${m.name.toLowerCase()}@pruefung.test`
      else data[f.name] = `${m.marke} ${m.name} ${f.name}`
      continue
    }
    if (f.hasDefaultValue || !f.isRequired) continue
    if (['Int', 'Float', 'Decimal', 'BigInt'].includes(f.type)) data[f.name] = /year|jahr/.test(n) ? JAHR : /month|monat/.test(n) ? MONAT : 1
    else if (f.type === 'Boolean') data[f.name] = false
    else if (f.type === 'DateTime') data[f.name] = new Date()
    else if (f.type === 'Json') data[f.name] = {}
  }
  return data
}
const vonSelbstAngelegt = new Set(), ohneZeile = new Map()
async function weitereZeilen() {
  // In mehreren Durchgängen: Eine Zeile, die auf eine andere verweist, gelingt erst, wenn es die andere gibt.
  let offen = [...VON_SELBST]
  for (let durchgang = 0; durchgang < 4 && offen.length > 0; durchgang++) {
    const nochOffen = []
    for (const m of offen) {
      try {
        await prisma[m.name[0].toLowerCase() + m.name.slice(1)].create({ data: zeileFuer(m) })
        vonSelbstAngelegt.add(m.name)
        ohneZeile.delete(m.name)
      } catch (fehler) {
        nochOffen.push(m)
        ohneZeile.set(m.name, String(fehler.message ?? fehler).split('\n').map(z => z.trim()).filter(Boolean).pop()?.slice(0, 110))
      }
    }
    if (nochOffen.length === offen.length) break
    offen = nochOffen
  }
}

async function angreiferAnlegen() {
  await prisma.customer.create({ data: { id: A.kunde, name: `${ANGRIFF} Fremd GmbH`, contactName: 'Fremd', contactEmail: 'mt-angriff-kontakt@pruefung.test', status: 'active', plan: 'professional', seatsLicensed: 20, createdAt: '2026-01-01' } })
  await prisma.location.create({ data: { id: A.haus, customerId: A.kunde, name: `${ANGRIFF} Haus`, address: 'Fremdweg 1', city: 'Berlin', state: 'BE', adminId: A.leitung } })
  for (const [id, name, email, role] of [[A.leitung, `${ANGRIFF} Leitung`, MAIL.aleitung, 'admin'], [A.kraft, `${ANGRIFF} Kraft`, MAIL.akraft, 'employee']]) {
    await prisma.employee.create({ data: { id, customerId: A.kunde, locationId: A.haus, name, email, role, weeklyHours: 30, position: 'Pflegefachkraft', joinedAt: '2025-01-01' } })
  }
  const konto = (id, email, name, role, mehr = {}) => prisma.user.create({ data: { id, email, name, role, passwordHash: hash, customerId: A.kunde, ...mehr } })
  await konto(A.kontoGf, MAIL.agf, `${ANGRIFF} Geschäftsführung`, 'company')
  await konto(A.kontoLeitung, MAIL.aleitung, `${ANGRIFF} Leitung`, 'admin', { employeeId: A.leitung, locationId: A.haus })
  await konto(A.kontoKraft, MAIL.akraft, `${ANGRIFF} Kraft`, 'employee', { employeeId: A.kraft, locationId: A.haus })
}
const OPFER_IDS = [...Object.values(O), ...VON_SELBST.map(m => m.id).filter(Boolean)]
EIGENE_IDS.push(...VON_SELBST.map(m => m.id).filter(Boolean))
async function opferNeu() {
  // Nur das Opfer: Der Angreifer und seine Sitzungen bleiben.
  let ids = [...OPFER_IDS]
  for (let durchgang = 0; durchgang < 4; durchgang++) {
    let n = 0
    for (const m of MODELLE) n += (await m.tabelle.deleteMany({ where: woZeigtAuf(m, ids) }).catch(() => ({ count: 0 }))).count
    if (n === 0) break
  }
  await opferAnlegen()
}

for (const ereignis of ['uncaughtException', 'unhandledRejection']) {
  process.on(ereignis, async fehler => {
    console.error('✗ Die Prüfung ist abgebrochen:', fehler)
    await wegraeumen().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    process.exit(1)
  })
}

// ── Eigene Ausgangslage ─────────────────────────────────────────────────────
await wegraeumen()
await opferAnlegen()
await angreiferAnlegen()

const ANGREIFER = [
  { name: 'fremde Geschäftsführung', mail: MAIL.agf, fremd: true },
  { name: 'fremde Leitung', mail: MAIL.aleitung, fremd: true },
  { name: 'fremde Fachkraft', mail: MAIL.akraft, fremd: true },
  { name: 'Leitung des Nachbarhauses', mail: MAIL.oleitung2, nachbar: true },
  { name: 'Kollegin im selben Haus', mail: MAIL.okollegin, kollegin: true },
]
for (const a of ANGREIFER) a.sitzung = await login(a.mail)
const eigeneLeitung = await login(MAIL.oleitung)

/** Welche Kennwörter darf DIESER Angreifer nicht zu lesen bekommen? */
const verboten = a => (a.fremd ? [TRAEGER, HAUS1, HAUS2, GEHEIM] : a.nachbar ? [HAUS1, GEHEIM] : [GEHEIM])

/*
 * Und woran darf er nichts ändern? Für ein fremdes Unternehmen: an allem. Für die Leitung des Nachbarhauses: an
 * allem, was zum ERSTEN Haus gehört (am eigenen Haus und am Unternehmen darf sie arbeiten). Für die Kollegin: an
 * dem, was der anderen Person gehört — nicht am gemeinsamen Haus, in dem sie selbst arbeitet.
 */
const gruppe = a => (a.fremd ? 'fremd' : a.nachbar ? 'nachbar' : 'kollegin')
const ZIEL = {
  fremd: OPFER_IDS,
  nachbar: [O.haus, O.leitung, O.kraft, O.kollegin, O.kontoLeitung, O.kontoKraft, O.kontoKollegin, O.dienst, O.gruppe, O.eintrag, O.zeit,
    O.krank, O.urlaub, O.notiz, O.mitteilung, O.einladung, O.token, O.lohn, O.abschluss, O.tausch, O.ueber, O.vertretung, O.antrag,
    O.wunsch, O.datei, O.freigabe],
  kollegin: [O.kraft, O.kontoKraft, O.eintrag, O.zeit, O.krank, O.urlaub, O.mitteilung, O.lohn, O.abschluss, O.ueber, O.antrag, O.wunsch, O.datei, O.freigabe],
}
// Die Zeilen von selbst: was zu einer Person gehört, geht die Kollegin nichts an; was zum Haus gehört, das Nachbarhaus nicht.
ZIEL.nachbar.push(...VON_SELBST.filter(m => m.id && (m.person || m.haus)).map(m => m.id))
ZIEL.kollegin.push(...VON_SELBST.filter(m => m.id && m.person).map(m => m.id))

/*
 * WAS MIT ABSICHT GEHT — jede Zeile mit ihrem Grund. Ohne diese Liste meldete die Prüfung jedes Mal dasselbe, und
 * nach dem dritten Mal läse niemand mehr hin.
 */
const ERLAUBT = [
  { weg: 'GET /api/invitations/[token]', wer: /./, grund: 'eine Einladung lesen: Der Schlüssel ist die Marke in der Adresse — wer sie kennt, ist der Eingeladene' },
  { weg: 'GET /api/locations', wer: /Nachbar|Kollegin/, grund: 'Name und Anschrift der Häuser des EIGENEN Unternehmens sind dort kein Geheimnis' },
  { weg: 'GET /api/locations/[id]', wer: /Nachbar|Kollegin/, grund: 'ebenso' },
  { weg: 'GET /api/employees', wer: /Nachbar/, nur: [HAUS1], grund: 'wer im eigenen Unternehmen arbeitet und was er kann — für Vertretungen über Häuser hinweg; OHNE Telefon, Geburtsdatum und Konten' },
  { weg: 'POST /api/employee/contact-colleague', wer: /Kollegin/, grund: 'eine Nachricht an die Kollegin im selben Haus — dafür ist die Schnittstelle da' },
  { weg: 'POST /api/swap-requests', wer: /Kollegin/, grund: 'eine Tauschanfrage an die Kollegin' },
  { weg: 'POST /api/chat', wer: /Kollegin/, grund: 'ein Gespräch mit der Kollegin eröffnen' },
  /*
   * §400 BEKANNT UND NICHT BEHOBEN — der Lohn ist seit dem 09.12.2026 gesperrt (Entscheidung des Betreibers), und
   * ob die Standortleitung Lohnangaben sehen darf, ist eine offene Frage an ihn (`DEINE-LISTE.md`). Bis dahin liest
   * die Leitung EINES Hauses an diesen beiden Stellen auch Angaben aus den anderen Häusern ihres Unternehmens.
   * Über Unternehmen hinweg sind beide dicht (das prüfen die Zeilen zum fremden Unternehmen).
   */
  { weg: 'GET /api/payroll/kurzarbeit', wer: /Nachbar/, grund: '§400, Lohn gesperrt: die Leitung eines Hauses liest die Kurzarbeit-Zeiträume der anderen Häuser ihres Unternehmens' },
  { weg: 'GET /api/payroll/umlagen', wer: /Nachbar/, grund: '§400, Lohn gesperrt: … und die Krankenkassen, bei denen deren Beschäftigte versichert sind' },
]
/*
 * BEKANNTE SERVERFEHLER, die hier nicht behoben werden: Der Lohn ist seit dem 09.12.2026 gesperrt (Entscheidung
 * des Betreibers) — an seinen Schnittstellen wird nichts geändert, auch keine Antwort auf eine unsinnige Anfrage.
 * Gelesen und geändert hat dort kein Angreifer etwas; das prüfen die Zeilen darüber auch für diese Wege.
 */
const SERVERFEHLER_BEKANNT = [
  [/\/api\/payroll\//, 'Lohn — gesperrt; antwortet auf eine Anfrage ohne brauchbare Angaben mit 500 statt 400 (§399, notiert)'],
]
const erlaubt = (weg, wer, kennwoerter = null) => ERLAUBT.some(e => e.weg === weg && e.wer.test(wer)
  && (!e.nur || !kennwoerter || kennwoerter.every(k => e.nur.includes(k))))

// ── Die Schnittstellen, aus dem Quelltext gelesen ───────────────────────────
const API = join(process.cwd(), 'src/app/api')
const AUSGELASSEN = [
  [/^auth\//, 'die Anmeldung selbst — eigene Prüfungen, und ein Aufruf meldete den Angreifer ab'],
  [/^(kita|eltern|geraet)\//, 'Kita-Edition, Elternbereich, Gruppengerät — eigene Prüfungen (aa bis az)'],
  [/^(ai\/|controlling\/ask$)/, 'fragt einen fremden Dienst'],
  [/^(setup|health|kontakt|test-accounts|check-email)(\/|$)/, 'ohne Daten eines Unternehmens, oder verschickt Post'],
  [/^(karriere|calendar-feed)\//, 'öffentlich oder über eine geheime Adresse — der Schlüssel ist die Adresse'],
  [/^invitations\/\[token\]\/accept/, 'die Einladung annehmen: Der Schlüssel ist die Marke in der Adresse'],
  [/^jobboersen\//, 'spricht mit fremden Stellenbörsen'],
]
function sammle(ordner, rel = '') {
  const wege = []
  for (const e of readdirSync(ordner, { withFileTypes: true })) {
    if (e.isDirectory()) wege.push(...sammle(join(ordner, e.name), rel ? `${rel}/${e.name}` : e.name))
    else if (e.name === 'route.ts') {
      const quelle = readFileSync(join(ordner, e.name), 'utf8')
      const methoden = [...quelle.matchAll(/^export (?:async )?function (GET|POST|PUT|PATCH|DELETE)\b/gm)].map(m => m[1])
      // Welche Felder nimmt sie aus der Anfrage? Alles, was aus einem zerlegten Rumpf oder hinter „body." steht.
      const felder = new Set()
      for (const m of quelle.matchAll(/(?:const|let)\s*\{([^}]+)\}\s*=\s*(?:\(?\s*await\s+req\.json\(\)|body|daten|b|input|payload)/g)) {
        for (const teil of m[1].split(',')) { const n = teil.split(/[:=]/)[0].replace(/\.\.\./, '').trim(); if (/^\w+$/.test(n)) felder.add(n) }
      }
      for (const m of quelle.matchAll(/\b(?:body|daten|b|input|payload|updates)\.(\w+)/g)) felder.add(m[1])
      for (const m of quelle.matchAll(/searchParams\.get\('(\w+)'\)|\bp\.get\('(\w+)'\)/g)) felder.add(m[1] ?? m[2])
      wege.push({ rel, methoden, felder: [...felder] })
    }
  }
  return wege
}
const alle = sammle(API)
const NUR = process.env.MT_NUR ? new RegExp(process.env.MT_NUR) : null
const wege = alle.filter(w => !AUSGELASSEN.some(([muster]) => muster.test(w.rel)) && (!NUR || NUR.test(w.rel)))

// ── Womit eine Stelle gefüllt wird, an der eine Kennung stehen kann ─────────
const TOEPFE = {
  person: O.kraft, standort: O.haus, kunde: O.kunde, konto: O.kontoKraft, bereich: O.bereich, dienst: O.dienst,
  eintrag: O.eintrag, zeit: O.zeit, abwesenheit: O.krank, urlaub: O.urlaub, einheit: O.gruppe, notiz: O.notiz,
  mitteilung: O.mitteilung, einladung: O.token, einladungId: O.einladung, lohn: O.lohn, abschluss: O.abschluss,
  tausch: O.tausch, ueberstunden: O.ueber, vertretung: O.vertretung, antrag: O.antrag, wunsch: O.wunsch, datei: O.datei,
}
const IMMER = ['person', 'standort', 'kunde', 'konto']
const NACH_NAME = [
  [/bereich/, ['bereich']], [/shift/, ['dienst']], [/schedule|planning|swap|tausch/, ['eintrag', 'dienst', 'tausch']],
  [/time|overtime|stempel/, ['zeit', 'ueberstunden']], [/absence|krank/, ['abwesenheit']], [/vacation|urlaub/, ['urlaub']],
  [/unit/, ['einheit']], [/note/, ['notiz']], [/notification/, ['mitteilung']], [/invitation/, ['einladung', 'einladungId']],
  [/payroll|lohn/, ['lohn']], [/monthly|closing|timesheet/, ['abschluss']], [/substitution/, ['vertretung']],
  [/request/, ['antrag']], [/wish/, ['wunsch']], [/file|datei|nachweis/, ['datei']],
]
function toepfeFuer(w) {
  const treffer = NACH_NAME.filter(([muster]) => muster.test(w.rel)).flatMap(([, t]) => t)
  // Eine Adresse mit Platzhalter, zu der kein Name passt, bekommt ALLE — so ist auch eine neue Schnittstelle abgedeckt.
  if (treffer.length === 0 && w.rel.includes('[')) return Object.keys(TOEPFE)
  return Array.from(new Set([...IMMER, ...treffer]))
}
function wertFuer(feld, kennung) {
  const f = feld.toLowerCase()
  if (feld === 'id') return kennung
  if (/newadminemployeeid/.test(f)) return O.kollegin
  if (/employeeid|requesterid|ownerid|personid|mitarbeiterid/.test(f)) return O.kraft
  if (/locationid|standortid/.test(f)) return O.haus
  if (/customerid|kundeid/.test(f)) return O.kunde
  if (/userid/.test(f)) return O.kontoKraft
  if (/shiftid/.test(f)) return O.dienst
  if (/unitid/.test(f)) return O.gruppe
  if (/bereichid/.test(f)) return O.bereich
  if (/timelogid/.test(f)) return O.zeit
  if (/token/.test(f)) return O.token
  if (/ids$/.test(f)) return [kennung, O.kraft]
  if (/id$/.test(f)) return kennung
  if (/weekstart|montag/.test(f)) return montag
  if (/^(monat)$/.test(f)) return heute.slice(0, 7)
  if (/year|jahr/.test(f)) return JAHR
  if (/month/.test(f)) return MONAT
  if (/date|datum|^tag$|^von$|^bis$|^from$|^to$|start$|end$|startdate|enddate/.test(f) && !/time/.test(f)) return heute
  if (/time|uhr|clock/.test(f)) return '08:00'
  if (/hours|minutes|days|count|wage|amount|betrag|stunden|seats|prozent|rate|value/.test(f)) return 1
  if (/email/.test(f)) return 'mt-angriff-neu@pruefung.test'
  if (/^(is|has)[A-Z]|enabled|active|approved|proof|frei$/.test(feld)) return true
  if (/status/.test(f)) return 'approved'
  if (/role/.test(f)) return 'employee'
  if (/avatar/.test(f)) return 'data:image/png;base64,iVBORw0KGgo='
  if (/qualifications|tags|workdays|allowedtasks/.test(f)) return [`${ANGRIFF} Liste`]
  return `${ANGRIFF} ${feld}`
}
const STANDARD = ['id', 'employeeId', 'locationId', 'customerId', 'userId', 'shiftId', 'unitId', 'bereichId', 'year', 'month', 'monat', 'date', 'datum', 'von', 'bis', 'weekStart', 'from', 'to', 'startDate', 'endDate']

// ── Der Durchgang ───────────────────────────────────────────────────────────
const leselecks = [], schreiblecks = [], serverfehler = []
let anfragen = 0
async function ruf(a, methode, pfad, rumpf) {
  anfragen++
  try {
    const r = await fetch(`${BASIS}${pfad}`, {
      method: methode,
      headers: { cookie: a.sitzung, ...(rumpf ? { 'Content-Type': 'application/json' } : {}) },
      body: rumpf ? JSON.stringify(rumpf) : undefined,
      redirect: 'manual',
      signal: AbortSignal.timeout(25000),
    })
    const text = await r.text().catch(() => '')
    return { status: r.status, text }
  } catch (fehler) {
    return { status: 0, text: '', fehler: String(fehler).slice(0, 80) }
  }
}
function aufrufe(w, methode) {
  const liste = []
  const platzhalter = w.rel.includes('[')
  for (const topf of toepfeFuer(w)) {
    const kennung = TOEPFE[topf]
    const felder = Array.from(new Set([...STANDARD, ...w.felder]))
    const werte = Object.fromEntries(felder.map(f => [f, wertFuer(f, kennung)]))
    const alsFrage = o => new URLSearchParams(Object.entries(o).filter(([, v]) => typeof v !== 'object').map(([k, v]) => [k, String(v)])).toString()
    const adresse = `/api/${w.rel.replace(/\[\.\.\.\w+\]|\[\w+\]/g, encodeURIComponent(kennung))}`
    liste.push({ topf, pfad: `${adresse}?${alsFrage(werte)}`, rumpf: methode === 'GET' ? undefined : werte })
    if (methode === 'PATCH' || methode === 'PUT') {
      // Manche reichen den Rumpf ungefiltert an die Datenbank weiter — ein Feld, das es dort nicht gibt, ließe die
      // ganze Anfrage scheitern und das Leck unentdeckt. Deshalb zweimal schmal: nur ein Name, nur ein Stand.
      liste.push({ topf: `${topf}, nur Name`, pfad: `${adresse}?id=${encodeURIComponent(kennung)}`, rumpf: { name: `${ANGRIFF} Name` } })
      liste.push({ topf: `${topf}, nur Stand`, pfad: `${adresse}?id=${encodeURIComponent(kennung)}`, rumpf: { status: 'approved' } })
    }
    if (!platzhalter && methode === 'GET') {
      // Eine Liste: einmal mit allen Kennungen (oben), einmal nur mit dem Standort, einmal ohne alles — die
      // Zweige dahinter sind verschiedene (§399: „mit Person" war dicht, „nur mit Standort" nicht).
      const zeit = Object.fromEntries(['year', 'month', 'monat', 'date', 'datum', 'von', 'bis', 'weekStart', 'from', 'to', 'startDate', 'endDate'].map(f => [f, werte[f]]))
      liste.push({ topf: 'nur Standort', pfad: `${adresse}?${alsFrage({ locationId: O.haus, ...zeit })}` })
      liste.push({ topf: 'ohne alles', pfad: adresse })
      break
    }
  }
  return liste
}

const kurzWeg = (w, methode) => `${methode} /api/${w.rel}`
/*
 * Der Stand UNMITTELBAR vor jedem Angreifer — nicht einer von früher: Dazwischen haben die anderen gearbeitet, und
 * was die Leitung des Nachbarhauses zu Recht anlegt, sähe beim nächsten fremden Unternehmen sonst aus wie dessen
 * Werk (so in den ersten Läufen: fünf Befunde, die keine waren). Das Bild NACH einem Angreifer ist das VOR dem
 * nächsten.
 */
let stand = await abbild()
for (const w of wege) {
  for (const methode of w.methoden) {
    const weg = kurzWeg(w, methode)
    for (const a of ANGREIFER) {
      const ziel = ZIEL[gruppe(a)]
      for (const ein of aufrufe(w, methode)) {
        const r = await ruf(a, methode, ein.pfad, ein.rumpf)
        if (NUR && methode !== 'GET') {
          // Beim Nachsehen: nach JEDER Anfrage vergleichen, damit feststeht, welche es war.
          const u = unterschied(sicht(stand, ziel), sicht(await abbild(), ziel))
          if (u.length > 0) console.log(`  [nachsehen] ${a.name} · ${methode} ${ein.pfad.slice(0, 90)} · HTTP ${r.status} · ${JSON.stringify(ein.rumpf).slice(0, 300)}\n              → ${JSON.stringify(u)} · Antwort: ${r.text.slice(0, 160)}`)
        }
        const gelesen = verboten(a).filter(k => r.text.includes(k))
        if (gelesen.length > 0 && !erlaubt(weg, a.name, gelesen)) {
          const i = r.text.indexOf(gelesen[0])
          leselecks.push({ weg, wer: a.name, topf: ein.topf, status: r.status, was: gelesen.join(','), stelle: r.text.slice(Math.max(0, i - 60), i + 50).replace(/\s+/g, ' ') })
        }
        if (r.status >= 500 && !SERVERFEHLER_BEKANNT.some(([muster]) => muster.test(weg))) serverfehler.push({ weg, wer: a.name, topf: ein.topf, status: r.status, text: r.text.slice(0, 120).replace(/\s+/g, ' ') })
        if (r.status === 0) serverfehler.push({ weg, wer: a.name, topf: ein.topf, status: 0, text: r.fehler })
      }
      // Hat sich an dem, woran DIESER Angreifer nichts ändern darf, etwas geändert? Verglichen wird die Datenbank.
      const danach = await abbild()
      const u = unterschied(sicht(stand, ziel), sicht(danach, ziel))
      stand = danach
      if (u.length === 0) continue
      /*
       * Beim LESEN legt die Anwendung manches von selbst an (die Gesprächsräume eines Hauses zum Beispiel). Tut sie
       * das für die eigenen Leute, ist es kein Leck. Für ein fremdes Unternehmen, oder wenn dabei etwas Bestehendes
       * anders aussieht oder fehlt, ist es eines.
       */
      const nurVonSelbstAngelegt = methode === 'GET' && !a.fremd && u.every(x => x.nurNeu)
      const mitAbsicht = erlaubt(weg, a.name) && u.every(x => x.nurNeu)
      if (nurVonSelbstAngelegt || mitAbsicht) continue
      schreiblecks.push({ weg, wer: a.name, was: u.map(x => `${x.modell}${x.nurNeu ? ' (neu)' : ''}`).join(', ') })
      await opferNeu()
      stand = await abbild()
    }
  }
}

// ── Die Bilanz ──────────────────────────────────────────────────────────────
console.log(`\n=== §399 ${anfragen} Anfragen an ${wege.length} Schnittstellen (${alle.length - wege.length} ausgelassen, siehe Kopf) ===`)
const zeige = (liste, bau) => Array.from(new Set(liste.map(bau))).slice(0, 60).join('\n           ')
const nach = (liste, wer) => liste.filter(l => wer(ANGREIFER.find(a => a.name === l.wer)))

check(`Das Opfer hat in ${VON_HAND.size + vonSelbstAngelegt.size} Tabellen eine Zeile — ${VON_HAND.size} von Hand, ${vonSelbstAngelegt.size} von selbst`,
  vonSelbstAngelegt.size >= 30, `ohne Zeile: ${[...ohneZeile].map(([n, warum]) => `${n} (${warum})`).join(' · ').slice(0, 900)}`)
check('Die Schnittstellen sind überhaupt gefunden (sonst prüfte sie nichts)', NUR ? wege.length > 0 : wege.length >= 150 && anfragen >= 2000, `${wege.length} Schnittstellen, ${anfragen} Anfragen`)

// GEGENPROBE: Die Prüfung muss ein Leck erkennen KÖNNEN — die eigene Leitung liest ihr Haus, und ändert es.
{
  const a = { sitzung: eigeneLeitung }
  const r = await ruf(a, 'GET', '/api/employees')
  check('GEGENPROBE: Die EIGENE Leitung liest ihre Beschäftigten — das Kennwort steht in der Antwort', r.status === 200 && r.text.includes(HAUS1), `HTTP ${r.status}`)
  const vorher = sicht(await abbild(), ZIEL.kollegin)
  await ruf(a, 'PATCH', `/api/employees/${O.kraft}`, { position: `${HAUS1} geändert` })
  const u = unterschied(vorher, sicht(await abbild(), ZIEL.kollegin))
  check('GEGENPROBE: Ändert die eigene Leitung etwas, sieht der Vergleich der Datenbank es', u.some(x => x.modell === 'Employee'), JSON.stringify(u))
  await opferNeu()
}

check('Kein FREMDES Unternehmen liest Daten des Opfers', nach(leselecks, a => a.fremd).length === 0,
  zeige(nach(leselecks, a => a.fremd), l => `${l.weg} · ${l.wer} · ${l.was} · HTTP ${l.status} · „…${l.stelle}…“`))
check('Kein FREMDES Unternehmen ändert, löscht oder ergänzt Daten des Opfers', nach(schreiblecks, a => a.fremd).length === 0,
  zeige(nach(schreiblecks, a => a.fremd), l => `${l.weg} · ${l.wer} · ${l.was}`))
check('Die Leitung des NACHBARHAUSES liest nichts aus dem ersten Haus', nach(leselecks, a => a.nachbar).length === 0,
  zeige(nach(leselecks, a => a.nachbar), l => `${l.weg} · ${l.was} · HTTP ${l.status} · „…${l.stelle}…“`))
check('Die Leitung des NACHBARHAUSES ändert und löscht dort nichts', nach(schreiblecks, a => a.nachbar).length === 0,
  zeige(nach(schreiblecks, a => a.nachbar), l => `${l.weg} · ${l.was}`))
check('Die KOLLEGIN liest nichts, was nur die Person selbst angeht (Lohn, Zeiten, Krankheit, Mitteilungen, Telefon)', nach(leselecks, a => a.kollegin).length === 0,
  zeige(nach(leselecks, a => a.kollegin), l => `${l.weg} · HTTP ${l.status} · „…${l.stelle}…“`))
check('Die KOLLEGIN ändert und löscht nichts, was der anderen Person gehört', nach(schreiblecks, a => a.kollegin).length === 0,
  zeige(nach(schreiblecks, a => a.kollegin), l => `${l.weg} · ${l.was}`))
check('Keine Schnittstelle antwortet auf diese Anfragen mit einem Serverfehler', serverfehler.length === 0,
  zeige(serverfehler, l => `${l.weg} · HTTP ${l.status} · ${l.text}`))
console.log('\n── Mit Absicht erlaubt (nicht gezählt) ──')
for (const e of ERLAUBT) console.log(`           ${e.weg} — ${e.grund}`)
for (const [, grund] of SERVERFEHLER_BEKANNT) console.log(`           ${grund}`)

// ══ Was sich nur GEZIELT zeigen lässt ════════════════════════════════════════
// Das Abklopfen sieht, wenn ein Angreifer etwas vom Opfer liest oder an ihm ändert. Es sieht nicht, wenn jemand
// im EIGENEN Unternehmen mehr darf, als er soll — sich eine Rolle gibt, ein Feld setzt, das OKUN vergibt.
console.log('\n=== Gezielt: Rollen, Felder, eigene Texte ===')
{
  const json = async (sitzung, methode, pfad, rumpf) => {
    const r = await ruf({ sitzung }, methode, pfad, rumpf)
    let body = {}
    try { body = JSON.parse(r.text) } catch { /* kein JSON */ }
    return { status: r.status, body, text: r.text }
  }
  const eigeneGf = await login(MAIL.ogf)
  const fremdeGf = ANGREIFER[0].sitzung, fremdeKraft = ANGREIFER[2].sitzung, nachbar = ANGREIFER[3].sitzung
  let eigeneKraft = await login(MAIL.okraft)
  const einladungen = email => prisma.invitationToken.findMany({ where: { email } })
  const post = n => `mt-opfer-eingeladen${n}@pruefung.test`

  // ── Einladungen: wer welche Rolle vergeben darf ──
  const versuche = []
  for (const [wer, sitzung, rolle] of [['Leitung', eigeneLeitung, 'okun'], ['Leitung', eigeneLeitung, 'company'], ['Leitung', eigeneLeitung, 'admin'],
    ['Geschäftsführung', eigeneGf, 'okun'], ['Geschäftsführung', eigeneGf, 'company']]) {
    const r = await json(sitzung, 'POST', '/api/invitations', { email: post(versuche.length), role: rolle, name: 'MT Versuch' })
    versuche.push({ wer, rolle, status: r.status, code: r.body.code, entstanden: (await einladungen(post(versuche.length))).length })
  }
  check('Keine Leitung und keine Geschäftsführung stellt eine Einladung für eine Rolle aus, die sie nicht vergeben darf (403) — und es entsteht keine',
    versuche.every(v => v.status === 403 && v.code === 'ROLLE_NICHT_ERLAUBT' && v.entstanden === 0), JSON.stringify(versuche))
  let r = await json(eigeneLeitung, 'POST', '/api/invitations', { email: post(10), role: 'employee', name: 'MT Neu' })
  let zeile = (await einladungen(post(10)))[0]
  check('GEGENPROBE: Die Leitung lädt eine Beschäftigte ein (200) — ins EIGENE Unternehmen und an den EIGENEN Standort, ohne dass sie beides nennt',
    r.status === 200 && zeile?.role === 'employee' && zeile.customerId === O.kunde && zeile.locationId === O.haus, `HTTP ${r.status} ${JSON.stringify(zeile ?? null).slice(0, 160)}`)
  r = await json(eigeneLeitung, 'POST', '/api/invitations', { email: post(11), role: 'employee', locationId: O.haus2 })
  const a = await json(eigeneLeitung, 'POST', '/api/invitations', { email: post(12), role: 'employee', customerId: A.kunde })
  check('Für das Nachbarhaus und für ein fremdes Unternehmen lädt sie nicht ein (404) — es entsteht keine Einladung',
    r.status === 404 && a.status === 404 && (await einladungen(post(11))).length === 0 && (await einladungen(post(12))).length === 0, `${r.status} · ${a.status}`)
  r = await json(eigeneGf, 'POST', '/api/invitations', { email: post(13), role: 'admin', locationId: O.haus2 })
  zeile = (await einladungen(post(13)))[0]
  check('GEGENPROBE: Die Geschäftsführung lädt eine Leitung für eines IHRER Häuser ein (200)',
    r.status === 200 && zeile?.role === 'admin' && zeile.customerId === O.kunde && zeile.locationId === O.haus2, `HTTP ${r.status}`)

  // ── Die Liste der Einladungen: Die Leitung sieht keine Einladung an die Geschäftsführung — und nicht deren Link ──
  await prisma.invitationToken.create({ data: { id: 'mt-opfer-einladung-gf', token: 'mt-opfer-marke-geschaeftsfuehrung-0123456789', email: post(20), role: 'company', customerId: O.kunde, expiresAt: new Date(Date.now() + 86400000) } })
  r = await json(eigeneLeitung, 'GET', '/api/invitations')
  const beiGf = await json(eigeneGf, 'GET', '/api/invitations')
  check('In der Liste der Leitung steht die offene Einladung an eine neue Geschäftsführung NICHT (auch nicht ihr Link); in der der Geschäftsführung steht sie',
    r.status === 200 && !r.text.includes(post(20)) && !r.text.includes('mt-opfer-marke-geschaeftsfuehrung') && r.text.includes(post(10))
    && beiGf.text.includes(post(20)), `Leitung: ${(r.body.invitations ?? []).length} · Geschäftsführung: ${(beiGf.body.invitations ?? []).length}`)

  // ── Standort: Die Geschäftsführung ändert die Anschrift — nicht, was OKUN vergibt ──
  r = await json(eigeneGf, 'PATCH', `/api/locations/${O.haus}`, { name: `${HAUS1} Haus umbenannt`, dienstplanungFrei: true, customerId: A.kunde, adminId: O.kollegin, rulePackId: 'mt-angriff-paket', active: false })
  let ort = await prisma.location.findUnique({ where: { id: O.haus } })
  check('Die Geschäftsführung benennt ihr Haus um (200) — Unternehmen, Leitung, Freischaltung der Dienstplanung und Regelpaket bleiben, wie sie waren',
    r.status === 200 && ort?.name === `${HAUS1} Haus umbenannt` && ort.customerId === O.kunde && ort.adminId === O.leitung
    && ort.dienstplanungFrei === false && ort.rulePackId === null && ort.active === true, `HTTP ${r.status} ${JSON.stringify({ c: ort?.customerId, a: ort?.adminId, f: ort?.dienstplanungFrei, r: ort?.rulePackId })}`)
  r = await json(eigeneGf, 'POST', `/api/locations/${O.haus}/reassign-admin`, { newAdminEmployeeId: A.leitung })
  ort = await prisma.location.findUnique({ where: { id: O.haus } })
  check('Sie macht niemanden aus einem FREMDEN Unternehmen zur Leitung ihres Hauses (404) — die Leitung bleibt',
    r.status === 404 && ort?.adminId === O.leitung && (await prisma.employee.findUnique({ where: { id: O.leitung } }))?.role === 'admin', `HTTP ${r.status}`)

  // ── Person: Die Leitung ändert die Akte — nicht Rolle, Unternehmen oder Standort ──
  const verboten3 = []
  for (const feld of [{ role: 'admin' }, { customerId: A.kunde }, { locationId: O.haus2 }]) verboten3.push((await json(eigeneLeitung, 'PATCH', `/api/employees/${O.kraft}`, feld)).status)
  let kraft = await prisma.employee.findUnique({ where: { id: O.kraft } })
  check('Die Leitung gibt einer Person keine andere Rolle, kein anderes Unternehmen und keinen anderen Standort (403) — nichts davon ist geschehen',
    verboten3.every(s => s === 403) && kraft?.role === 'employee' && kraft.customerId === O.kunde && kraft.locationId === O.haus, verboten3.join())
  r = await json(eigeneLeitung, 'PATCH', `/api/employees/${O.kraft}`, { position: 'MT Praxisanleitung', createdAt: '2000-01-01T00:00:00.000Z' })
  kraft = await prisma.employee.findUnique({ where: { id: O.kraft } })
  check('GEGENPROBE: Die Position ändert sie (200) — ein mitgeschicktes Feld, das nicht auf der Liste steht, wird nicht gespeichert',
    r.status === 200 && kraft?.position === 'MT Praxisanleitung' && kraft.createdAt.getFullYear() > 2000, `HTTP ${r.status}`)
  r = await json(eigeneGf, 'PATCH', `/api/employees/${O.kraft}`, { locationId: A.haus })
  const umzug = await json(eigeneGf, 'PATCH', `/api/employees/${O.kraft}`, { locationId: O.haus2 })
  kraft = await prisma.employee.findUnique({ where: { id: O.kraft } })
  check('Die Geschäftsführung ordnet eine Person einem ANDEREN IHRER Häuser zu (200) — dem Haus eines fremden Unternehmens nicht (404)',
    r.status === 404 && umzug.status === 200 && kraft?.locationId === O.haus2, `${r.status} · ${umzug.status} · ${kraft?.locationId}`)
  /*
   * §407 Mit dem Haus wechselt das KONTO der Person, und ihre alte Marke gilt nicht mehr — sie meldet sich neu an.
   * Bis §407 blieb das Konto im alten Haus, und die Marke von oben galt weiter; in der Kette zu §407 wurde
   * deshalb der Check zu den Stufen-Texten rot, der die Kraft erst NACH ihrem Umzug wieder fragt. (Dass die alte
   * Marke endet und das Konto im neuen Haus steht, prüft `a9-sitzungen.mjs`.)
   */
  eigeneKraft = await login(MAIL.okraft)

  // ── Beschäftigte anlegen: die Leitung an IHREM Standort ──
  // (Das Abklopfen kommt hier nicht durch: Die Schnittstelle verlangt Angaben, die sich nicht raten lassen.)
  const neu = (ort, n) => ({ name: `${HAUS1} Angelegt`, email: post(n), position: 'Pflegefachkraft', weeklyHours: 20, locationId: ort, sendInvitation: false })
  r = await json(eigeneLeitung, 'POST', '/api/employees', neu(O.haus2, 30))
  const imEigenen = await json(eigeneLeitung, 'POST', '/api/employees', neu(O.haus, 31))
  check('Die Leitung legt im NACHBARHAUS niemanden an (404, es entsteht keine Person) — in ihrem eigenen Haus schon (200)',
    r.status === 404 && await prisma.employee.count({ where: { email: post(30) } }) === 0
    && imEigenen.status === 200 && (await prisma.employee.findFirst({ where: { email: post(31) } }))?.locationId === O.haus, `${r.status} · ${imEigenen.status} ${imEigenen.text.slice(0, 120)}`)

  // ── Die Texte zu den Stufen: je Unternehmen ──
  r = await json(fremdeGf, 'PATCH', '/api/workforce-score/bonus-config', { level: 'gold', bonusText: `${ANGRIFF} Bonus` })
  const beimOpfer = await json(eigeneKraft, 'GET', '/api/workforce-score/bonus-config')
  const beimAngreifer = await json(fremdeKraft, 'GET', '/api/workforce-score/bonus-config')
  check('Setzt ein Unternehmen den Text zu einer Stufe (200), lesen ihn SEINE Beschäftigten — die eines anderen Unternehmens nicht',
    r.status === 200 && beimAngreifer.text.includes(`${ANGRIFF} Bonus`) && beimOpfer.status === 200 && !beimOpfer.text.includes(`${ANGRIFF} Bonus`)
    && await prisma.levelBonusConfig.count({ where: { bonusText: `${ANGRIFF} Bonus` } }) === 0, `${r.status} · Opfer liest: ${beimOpfer.text.slice(0, 80)}`)

  // ── Auswertungen: die Leitung für ihr Haus, nicht für das ganze Unternehmen ──
  const ganz = [], haus = []
  for (const weg of ['controlling', 'fairness-engine', 'personnel-risk', 'workforce-insights']) {
    ganz.push((await json(nachbar, 'GET', `/api/${weg}?scope=organization`)).status)
    haus.push((await json(nachbar, 'GET', `/api/${weg}?locationId=${O.haus}`)).status)
  }
  r = await json(eigeneGf, 'GET', '/api/controlling?scope=organization')
  check('Die Leitung eines Hauses bekommt keine Auswertung für das ganze Unternehmen und keine für das Nachbarhaus (403) — die Geschäftsführung schon (200)',
    ganz.every(s => s === 403) && haus.every(s => s === 403) && r.status === 200, `${ganz.join()} · ${haus.join()} · ${r.status}`)
  await opferNeu()
}

console.log('\n=== Aufräumen ===')
await wegraeumen()
const rest = []
for (const m of MODELLE) {
  const n = await m.tabelle.count({ where: woZeigtAuf(m, EIGENE_IDS) }).catch(() => 0)
  if (n > 0) rest.push(`${m.name}: ${n}`)
}
check('Von der Prüfung ist nichts übrig: kein Unternehmen, kein Haus, kein Konto, keine Zeile, die auf sie zeigt', rest.length === 0, rest.join(' · '))

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
