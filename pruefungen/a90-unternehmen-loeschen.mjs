// §412 (§405, §411) Ein Unternehmen endgültig löschen — mit allem; und Dateien mit ihrem Inhalt.
//
//     node --env-file=.env pruefungen/a90-unternehmen-loeschen.mjs
//
// WORUM ES GEHT
// „Endgültig löschen" in der Verwaltung des Betreibers entfernte bis §412 die Kinderdaten und die ZEILE des
// Unternehmens. Das Schema kennt mit Absicht fast keine Verknüpfungen der Datenbank; Konten, Beschäftigte,
// Standorte, Zeiten, Abrechnungen, Chat und Dateien blieben liegen, und die Konten konnten sich weiter anmelden.
//
// WIE GEPRÜFT WIRD
// Zwei eigene Unternehmen, OPFER und NACHBAR. Für jedes legt die Prüfung in JEDER Tabelle des Bauplans, die zu
// einem Unternehmen gehören kann, eine Zeile an — die Liste kommt aus dem Bauplan der Datenbank, nicht aus
// dieser Datei: was eine der vier Kennungen trägt (Unternehmen, Standort, Person, Konto), was per Verknüpfung
// daran hängt, und die fünf Tabellen, die über eine andere Kennung hängen. Dann löscht der Betreiber das OPFER
// über dieselbe Schnittstelle wie in der Maske, und die Prüfung fragt:
//   • Bleibt etwas?      Keine Zeile in irgendeiner Tabelle zeigt mehr auf das Opfer, einen seiner Standorte,
//                        eine seiner Personen, eines seiner Konten — oder auf irgendeine Zeile, die ihm gehörte.
//   • Fehlt etwas?       Beim Nachbarn steht jede Zeile noch, unverändert. Und in jeder Tabelle fehlen GENAU so
//                        viele Zeilen, wie dem Opfer gehörten — nirgends eine mehr.
//   • Kommt noch wer?    Die Konten des Opfers können sich nicht mehr anmelden, und eine offene Sitzung gilt
//                        nicht mehr (§407).
//   • Die Dateien:       Ihre Zeilen sind weg; der Schlüssel des Objekts im Speicher ist vorgemerkt (in dieser
//                        Umgebung gibt es keinen Objektspeicher, der es entfernen könnte).
// Am Ende wird auch der NACHBAR auf demselben Weg gelöscht — und von dieser Prüfung steht nichts mehr da.
//
// WAS HIER NICHT GEPRÜFT WIRD
// Dass ein Objekt wirklich aus dem Speicher verschwindet: Ohne eingerichteten Speicher bleibt es beim Vermerk.
// Und ob die Einteilung jeder Tabelle die richtige ist — sie steht mit Gründen in `src/lib/unternehmen-loeschen.ts`,
// und `unternehmen-loeschen.test.ts` hält fest, dass keine Tabelle uneingeteilt ist.
//
// Die Zeilen tragen erfundene Werte und stehen Sekunden da.

import { PrismaClient, Prisma } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { BASIS, pruefer } from './helfer.mjs'

const prisma = new PrismaClient()
const { check, bilanz } = pruefer()
const LAUF = Date.now().toString(36)

/** Was keinem Unternehmen gehört — dieselbe Liste wie im Programm, hier mit Absicht ein zweites Mal. */
const OHNE = ['AdminAuditLog', 'Behebung', 'Customer', 'Kontaktanfrage', 'LevelBonusConfig', 'ObjektRest', 'PlatformInvitation',
  'SupportAccessLogEntry', 'TaskType', 'TestAccount', 'UmlageKatalog']
const KENNUNGEN = ['customerId', 'locationId', 'employeeId', 'userId']
const VON_HAND = ['Customer', 'Location', 'Employee', 'User']

const MODELLE = Prisma.dmmf.datamodel.models
const ERSTE = Object.fromEntries(Prisma.dmmf.datamodel.enums.map(e => [e.name, e.values[0].name]))
const zugriff = name => prisma[name[0].toLowerCase() + name.slice(1)]
const hat = (m, feld) => m.fields.some(f => f.kind !== 'object' && f.name === feld)
const eltern = m => m.fields.filter(f => f.kind === 'object' && f.relationFromFields?.length === 1).map(f => ({ feld: f.relationFromFields[0], von: f.type }))
/** Die Tabellen, in denen die Prüfung für jedes Unternehmen eine Zeile anlegt. */
const ANGELEGT = MODELLE.filter(m => !OHNE.includes(m.name) && !VON_HAND.includes(m.name))

function unternehmen(kurz, nr) {
  const k = `ul-${kurz}-${LAUF}`
  return { kurz, nr, kunde: `${k}-kunde`, name: `UL ${kurz} ${LAUF} GmbH`, orte: [`${k}-ort1`, `${k}-ort2`], personen: [`${k}-leitung`, `${k}-kraft`],
    konten: [`${k}-kgf`, `${k}-kleitung`, `${k}-kkraft`], mail: wer => `ul-${kurz}-${wer}-${LAUF}@pruefung.invalid`, zeilen: {}, ohne: [], r2: `pruefung/${k}/objekt` }
}
const OPFER = unternehmen('opfer', 0), NACHBAR = unternehmen('nachbar', 1)

function zeile(m, u, fest = {}) {
  const data = {}
  const marke = `ul-${u.kurz}-${LAUF}`
  for (const f of m.fields) {
    if (f.kind === 'object') continue
    if (f.name in fest) { data[f.name] = fest[f.name]; continue }
    if (f.name === 'customerId') { data.customerId = u.kunde; continue }
    if (f.name === 'locationId') { data.locationId = u.orte[0]; continue }
    if (f.name === 'employeeId') { data.employeeId = u.personen[1]; continue }
    if (f.name === 'userId') { data.userId = u.konten[2]; continue }
    const pflicht = f.isRequired && !f.hasDefaultValue && !f.isUpdatedAt
    if (!pflicht && !f.isUnique) continue
    if (f.isList) { data[f.name] = []; continue }
    if (f.kind === 'enum') { data[f.name] = ERSTE[f.type]; continue }
    const n = f.name.toLowerCase()
    if (f.type === 'String') {
      if (f.isId || f.isUnique || /id$/.test(n)) data[f.name] = `${marke}-${m.name}-${f.name}`.toLowerCase()
      else if (/email/.test(n)) data[f.name] = `${marke}-${m.name.toLowerCase()}@pruefung.invalid`
      else if (/monat|month/.test(n)) data[f.name] = `2026-0${1 + u.nr}`
      else if (/time|uhr|clock/.test(n)) data[f.name] = '08:00'
      else if (/date|datum|^tag$|von$|bis$|start$|end$|stichtag|frist|week|at$/.test(n)) data[f.name] = `2026-01-${15 + u.nr}`
      else data[f.name] = `${marke} ${m.name} ${f.name}`
    } else if (['Int', 'Float', 'Decimal', 'BigInt'].includes(f.type)) data[f.name] = /year|jahr/.test(n) ? 2026 : 1 + u.nr
    else if (f.type === 'Boolean') data[f.name] = false
    else if (f.type === 'DateTime') data[f.name] = new Date()
    else if (f.type === 'Json') data[f.name] = {}
  }
  return data
}

const hash = await bcrypt.hash('Test1234!', 4)
async function anlegen(u) {
  await prisma.customer.create({ data: { id: u.kunde, name: u.name, contactName: 'Prüfung', contactEmail: u.mail('kontakt'), status: 'active', plan: 'professional', seatsLicensed: 5, seatsUsed: 0, locationsCount: 2, createdAt: '2026-01-01' } })
  for (const [i, id] of u.orte.entries()) await prisma.location.create({ data: { id, customerId: u.kunde, name: `UL ${u.kurz} Haus ${i + 1} ${LAUF}`, address: 'Prüfweg 1', city: 'Berlin', state: 'BE', adminId: i === 0 ? u.personen[0] : '' } })
  for (const [i, id] of u.personen.entries()) await prisma.employee.create({ data: { id, customerId: u.kunde, locationId: u.orte[0], name: `UL ${u.kurz} Person ${i} ${LAUF}`, email: u.mail(i === 0 ? 'leitung' : 'kraft'), role: i === 0 ? 'admin' : 'employee', weeklyHours: 30, position: 'Fachkraft', joinedAt: '2025-01-01' } })
  await prisma.user.create({ data: { id: u.konten[0], email: u.mail('gf'), name: `UL ${u.kurz} GF`, role: 'company', passwordHash: hash, customerId: u.kunde } })
  await prisma.user.create({ data: { id: u.konten[1], email: u.mail('leitung'), name: `UL ${u.kurz} Leitung`, role: 'admin', passwordHash: hash, customerId: u.kunde, employeeId: u.personen[0], locationId: u.orte[0] } })
  await prisma.user.create({ data: { id: u.konten[2], email: u.mail('kraft'), name: `UL ${u.kurz} Kraft`, role: 'employee', passwordHash: hash, customerId: u.kunde, employeeId: u.personen[1], locationId: u.orte[0] } })
  // In mehreren Durchgängen: Eine Zeile, die per Verknüpfung an einer anderen hängt, gelingt erst, wenn es die andere gibt.
  let offen = [...ANGELEGT]
  for (let durchgang = 0; durchgang < 5 && offen.length > 0; durchgang++) {
    const noch = []
    for (const m of offen) {
      const fest = {}
      let wartet = false
      for (const e of eltern(m)) {
        const ziel = e.von === 'Customer' ? u.kunde : e.von === 'Location' ? u.orte[0] : e.von === 'Employee' ? u.personen[1] : e.von === 'User' ? u.konten[2] : u.zeilen[e.von]
        if (ziel === undefined) wartet = true
        else fest[e.feld] = ziel
      }
      if (wartet) { noch.push(m); continue }
      // Was über eine ANDERE Kennung hängt, bekommt die richtige: das Kind, die Bewerbung, die Adresse eines Kontos.
      if (hat(m, 'kindId') && u.zeilen.Kind) fest.kindId = u.zeilen.Kind
      if (m.name === 'BewerbungEreignis') { if (!u.zeilen.Bewerbung) { noch.push(m); continue } fest.bewerbungId = u.zeilen.Bewerbung }
      if (m.name === 'AnforderungBeitrag') { if (!u.zeilen.Anforderung) { noch.push(m); continue } fest.anforderungId = u.zeilen.Anforderung }
      if (m.name === 'PasswordResetToken') fest.email = u.mail('kraft')
      if (m.name === 'Anmeldeversuch') { fest.art = 'konto'; fest.kennung = u.mail('kraft') }
      if ((m.name === 'KindGruppe' || m.name === 'KindBetreuungszeit') && !u.zeilen.Kind) { noch.push(m); continue }
      if (m.name === 'StoredFile') { fest.treiber = 'r2'; fest.objektSchluessel = u.r2; fest.ownerType = 'employee'; fest.ownerId = u.personen[1] }
      try {
        const z = await zugriff(m.name).create({ data: zeile(m, u, fest) })
        u.zeilen[m.name] = typeof z.id === 'string' ? z.id : true
        u.ohne = u.ohne.filter(x => !x.startsWith(m.name + ':'))
      } catch (fehler) {
        noch.push(m)
        u.ohne = u.ohne.filter(x => !x.startsWith(m.name + ':')).concat(`${m.name}: ${String(fehler.message ?? fehler).split('\n').map(x => x.trim()).filter(Boolean).pop()?.slice(0, 110)}`)
      }
    }
    offen = noch
  }
  // Eine zweite Datei, deren Inhalt in der Zeile selbst liegt, und ein Beitrag des BETREIBERS zur Anforderung.
  await prisma.storedFile.create({ data: zeile(MODELLE.find(m => m.name === 'StoredFile'), u, { id: `ul-${u.kurz}-${LAUF}-datei-db`, treiber: 'db', ownerType: 'location', ownerId: u.orte[1], locationId: u.orte[1] }) })
}

/** Die Bedingung „gehört diesem Unternehmen" für eine Tabelle — über jede Kennung, die sie trägt, und die fünf Sonderwege. */
function gehoert(m, u) {
  const oder = []
  if (hat(m, 'customerId')) oder.push({ customerId: u.kunde })
  if (hat(m, 'locationId')) oder.push({ locationId: { in: u.orte } })
  if (hat(m, 'employeeId')) oder.push({ employeeId: { in: u.personen } })
  if (hat(m, 'userId')) oder.push({ userId: { in: u.konten } })
  if (hat(m, 'kindId') && typeof u.zeilen.Kind === 'string') oder.push({ kindId: u.zeilen.Kind })
  if (m.name === 'BewerbungEreignis' && typeof u.zeilen.Bewerbung === 'string') oder.push({ bewerbungId: u.zeilen.Bewerbung })
  if (m.name === 'AnforderungBeitrag' && typeof u.zeilen.Anforderung === 'string') oder.push({ anforderungId: u.zeilen.Anforderung })
  if (m.name === 'PasswordResetToken') oder.push({ email: { in: ['gf', 'leitung', 'kraft'].map(u.mail) } })
  if (m.name === 'Anmeldeversuch') oder.push({ kennung: { in: ['gf', 'leitung', 'kraft'].map(u.mail) } })
  for (const e of eltern(m)) if (typeof u.zeilen[e.von] === 'string') oder.push({ [e.feld]: u.zeilen[e.von] })
  if (m.name === 'Customer') oder.push({ id: u.kunde })
  if (m.name === 'Location') oder.push({ id: { in: u.orte } })
  if (m.name === 'Employee') oder.push({ id: { in: u.personen } })
  if (m.name === 'User') oder.push({ id: { in: u.konten } })
  return oder.length ? { OR: oder } : null
}
const GEPRUEFT = MODELLE.filter(m => !['AdminAuditLog', 'ObjektRest'].includes(m.name))
/** Je Tabelle: wie viele Zeilen diesem Unternehmen gehören. */
async function bestand(u) {
  const aus = {}
  for (const m of GEPRUEFT) { const wo = gehoert(m, u); if (!wo) continue; const zahl = await zugriff(m.name).count({ where: wo }); if (zahl > 0) aus[m.name] = zahl }
  return aus
}
/** Je Tabelle: alle Zeilen überhaupt. */
async function gesamt() {
  const aus = {}
  for (const m of GEPRUEFT) aus[m.name] = await zugriff(m.name).count()
  return aus
}
/** Der Inhalt aller Zeilen eines Unternehmens — zum Vergleich vorher/nachher. */
async function abbild(u) {
  const aus = {}
  for (const m of GEPRUEFT) {
    const wo = gehoert(m, u); if (!wo) continue
    const zeilen = await zugriff(m.name).findMany({ where: wo })
    if (zeilen.length) aus[m.name] = zeilen.map(z => JSON.stringify(z, (k, v) => (typeof v === 'bigint' ? String(v) : v))).sort()
  }
  return JSON.stringify(aus)
}
/** Zeigt noch irgendein Textfeld irgendeiner Tabelle auf eine Kennung dieses Unternehmens oder einer seiner Zeilen? */
async function zeigtNochAuf(u) {
  const ids = [u.kunde, ...u.orte, ...u.personen, ...u.konten, ...Object.values(u.zeilen).filter(v => typeof v === 'string')]
  const treffer = []
  for (const m of GEPRUEFT) {
    const felder = m.fields.filter(f => f.kind === 'scalar' && f.type === 'String' && !f.isList).map(f => f.name)
    if (!felder.length) continue
    const zahl = await zugriff(m.name).count({ where: { OR: felder.map(f => ({ [f]: { in: ids } })) } })
    if (zahl > 0) treffer.push(`${m.name}: ${zahl}`)
  }
  return treffer
}
const anmelden = async (email, passwort = 'Test1234!') => {
  const r = await fetch(`${BASIS}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: passwort }) })
  return { status: r.status, keks: r.headers.getSetCookie().map(c => c.split(';')[0]).join('; ') }
}
const loesche = async (keks, u, name) => {
  const r = await fetch(`${BASIS}/api/customers/${u.kunde}`, { method: 'DELETE', headers: { cookie: keks, 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'hard', confirmName: name }) })
  return { status: r.status, body: await r.json().catch(() => ({})) }
}
const BETREIBER_AM_OPFER = `ul-betreiber-${LAUF}`

async function wegraeumen() {
  for (const u of [OPFER, NACHBAR]) {
    for (let i = 0; i < 3; i++) for (const m of [...GEPRUEFT].reverse()) { const wo = gehoert(m, u); if (wo) await zugriff(m.name).deleteMany({ where: wo }).catch(() => {}) }
    await prisma.objektRest.deleteMany({ where: { schluessel: u.r2 } }).catch(() => {})
    await prisma.adminAuditLog.deleteMany({ where: { entityId: u.kunde } }).catch(() => {})
  }
  await prisma.user.deleteMany({ where: { id: BETREIBER_AM_OPFER } }).catch(() => {})
}

let fehlerEnde = null
try {
  await anlegen(OPFER); await anlegen(NACHBAR)
  // Ein Konto des BETREIBERS, das versehentlich am Opfer hängt — es darf nicht mitgehen.
  await prisma.user.create({ data: { id: BETREIBER_AM_OPFER, email: `ul-betreiber-${LAUF}@pruefung.invalid`, name: 'UL Betreiber am Opfer', role: 'okun', passwordHash: hash, customerId: OPFER.kunde } })

  console.log('=== §412 Ein Unternehmen endgültig löschen — mit allem ===')
  const erwartet = ANGELEGT.length
  check(`(Ausgangslage: Für OPFER und NACHBAR steht in JEDER der ${erwartet} Tabellen, die zu einem Unternehmen gehören können, eine Zeile — dazu Unternehmen, zwei Standorte, zwei Personen, drei Konten)`,
    OPFER.ohne.length === 0 && NACHBAR.ohne.length === 0 && Object.keys(OPFER.zeilen).length === erwartet && erwartet >= 110,
    `${Object.keys(OPFER.zeilen).length}/${Object.keys(NACHBAR.zeilen).length} von ${erwartet} · ohne Zeile: ${[...OPFER.ohne, ...NACHBAR.ohne].join(' · ') || '—'}`)

  const okun = (await anmelden('okun@okun.de')).keks
  const gfOpfer = (await anmelden(OPFER.mail('gf'))).keks
  const kraftOpfer = (await anmelden(OPFER.mail('kraft'))).keks
  const vorOpfer = await bestand(OPFER), vorNachbar = await abbild(NACHBAR), vorGesamt = await gesamt()
  check('(Ausgangslage: Die Konten des Opfers sind angemeldet, und ihm gehören Zeilen in allen diesen Tabellen)',
    gfOpfer.length > 20 && kraftOpfer.length > 20 && Object.keys(vorOpfer).length >= erwartet, `${Object.keys(vorOpfer).length} Tabellen`)

  // ── Wer darf, und womit ──────────────────────────────────────────────────────
  let r = await loesche(gfOpfer, OPFER, OPFER.name)
  check('Die Geschäftsführung löscht ihr eigenes Unternehmen nicht (403)', r.status === 403, `HTTP ${r.status}`)
  r = await loesche(okun, OPFER, 'irgendein Wort')
  check('Der Betreiber mit dem FALSCHEN Namen: 400 — bis §412 genügte der Schnittstelle irgendein Wort', r.status === 400, `HTTP ${r.status}`)
  check('… und nichts ist gelöscht', JSON.stringify(await bestand(OPFER)) === JSON.stringify(vorOpfer))

  // ── Löschen ──────────────────────────────────────────────────────────────────
  r = await loesche(okun, OPFER, OPFER.name)
  check('Der Betreiber löscht das Opfer endgültig (200) — die Antwort nennt je Tabelle, wie viele Zeilen gingen',
    r.status === 200 && r.body.deleted === true && Array.isArray(r.body.entfernt) && r.body.entfernt.length >= 100, `HTTP ${r.status} · ${(r.body.entfernt ?? []).length} Tabellen`)
  const rest = await bestand(OPFER)
  check('BLEIBT ETWAS? In keiner Tabelle steht mehr eine Zeile, die dem Opfer, einem seiner Standorte, einer seiner Personen oder einem seiner Konten gehört — bis §412 blieben 79 Tabellen stehen',
    Object.keys(rest).length === 0, JSON.stringify(rest).slice(0, 400))
  const zeigt = await zeigtNochAuf(OPFER)
  check('… und kein Textfeld irgendeiner Tabelle zeigt mehr auf eine Kennung des Opfers oder einer Zeile, die ihm gehörte',
    zeigt.length === 0, zeigt.join(' · ').slice(0, 400))
  check('FEHLT ETWAS? Beim Nachbarn steht jede Zeile noch, Wort für Wort unverändert', await abbild(NACHBAR) === vorNachbar)
  const nachGesamt = await gesamt()
  // Dem Opfer „gehörte" auch das Konto des Betreibers, das an ihm hing — das eine bleibt (nächster Check).
  const fort = n => (vorOpfer[n] ?? 0) - (n === 'User' ? 1 : 0)
  const falsch = GEPRUEFT.map(m => m.name).filter(n => nachGesamt[n] !== vorGesamt[n] - fort(n))
  check('… und in JEDER Tabelle fehlen genau so viele Zeilen, wie dem Opfer gehörten — nirgends eine mehr',
    falsch.length === 0, falsch.map(n => `${n}: ${vorGesamt[n]} − ${fort(n)} ≠ ${nachGesamt[n]}`).join(' · ').slice(0, 400))
  const betreiber = await prisma.user.findUnique({ where: { id: BETREIBER_AM_OPFER } })
  check('Ein Konto des BETREIBERS, das versehentlich am Opfer hing, ist NICHT mitgegangen — es zeigt nur nicht mehr auf das Opfer',
    betreiber?.role === 'okun' && betreiber.customerId === null, `Unternehmen am Konto: ${betreiber?.customerId}`)

  // ── Kommt noch wer? ──────────────────────────────────────────────────────────
  const neu = await anmelden(OPFER.mail('gf'))
  let alt = 0
  for (let i = 0; i < 40 && alt !== 401; i++) { alt = (await fetch(`${BASIS}/api/notifications`, { headers: { cookie: kraftOpfer } })).status; if (alt !== 401) await new Promise(x => setTimeout(x, 150)) }
  check('KOMMT NOCH WER? Die Konten des Opfers können sich nicht mehr anmelden (401), und eine offene Sitzung gilt nicht mehr (401) — bis §412 ging beides weiter',
    neu.status === 401 && alt === 401, `Anmeldung ${neu.status} · offene Sitzung ${alt}`)
  check('GEGENPROBE: Der Nachbar meldet sich an wie zuvor', (await anmelden(NACHBAR.mail('gf'))).status === 200)

  // ── Die Dateien ──────────────────────────────────────────────────────────────
  const vermerk = await prisma.objektRest.findMany({ where: { schluessel: { in: [OPFER.r2, NACHBAR.r2] } } })
  check('DIE DATEIEN: Die Zeilen des Opfers sind weg, und der Schlüssel seines Objekts im Speicher ist VORGEMERKT — der des Nachbarn nicht (§411: bis §412 blieb das Objekt liegen, ohne dass es noch jemand kannte)',
    await prisma.storedFile.count({ where: { customerId: OPFER.kunde } }) === 0 && vermerk.map(v => v.schluessel).join() === OPFER.r2
      && await prisma.storedFile.count({ where: { customerId: NACHBAR.kunde } }) === 2, vermerk.map(v => `${v.schluessel} (${v.versuche} Versuche)`).join(' · ') || 'kein Vermerk')

  // ── Die Spur ─────────────────────────────────────────────────────────────────
  const spur = await prisma.adminAuditLog.findMany({ where: { action: 'DELETE_CUSTOMER', entityId: OPFER.kunde } })
  check('Im Protokoll des Betreibers steht, DASS gelöscht wurde: das Unternehmen beim Namen, wer es war und wie viel ging',
    spur.length === 1 && spur[0].entityName === OPFER.name && /Zeilen in \d+ Tabellen/.test(spur[0].details ?? ''), spur[0]?.details ?? 'kein Eintrag')
  r = await loesche(okun, OPFER, OPFER.name)
  check('Ein zweites Mal: 404 — es gibt das Unternehmen nicht mehr', r.status === 404, `HTTP ${r.status}`)

  // ── Auch der Nachbar ─────────────────────────────────────────────────────────
  r = await loesche(okun, NACHBAR, NACHBAR.name)
  const restNachbar = await bestand(NACHBAR), zeigtNachbar = await zeigtNochAuf(NACHBAR)
  check('Auch der Nachbar lässt sich so löschen (200) — und von ihm bleibt ebenso nichts',
    r.status === 200 && Object.keys(restNachbar).length === 0 && zeigtNachbar.length === 0, `HTTP ${r.status} · ${JSON.stringify(restNachbar).slice(0, 200)} ${zeigtNachbar.join(' · ').slice(0, 200)}`)
} catch (fehler) {
  fehlerEnde = fehler
} finally {
  await wegraeumen()
  if (!fehlerEnde) {
    const uebrig = Object.keys(await bestand(OPFER)).length + Object.keys(await bestand(NACHBAR)).length
    check('(Aufgeräumt: Von dieser Prüfung steht nichts mehr in der Datenbank)', uebrig === 0 && await prisma.user.count({ where: { id: BETREIBER_AM_OPFER } }) === 0)
  }
  await prisma.$disconnect()
}
if (fehlerEnde) { console.error(`\n✗ Abgebrochen: ${fehlerEnde.message ?? fehlerEnde}`); process.exit(1) }
process.exit(bilanz() ? 1 : 0)
