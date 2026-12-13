/**
 * §327 Nachweis: die Kita-Edition, Stufe 6 — die Kinderakte, zweiter Teil.
 *
 * WAS HIER BEWIESEN WIRD
 *
 *   DIE BETREUUNGSZEIT HAT EINE GESCHICHTE
 *   • Wer die Woche ändert, sagt, ab wann — und die alte Fassung bleibt in der
 *     Akte: „galt bis zum Tag davor". Ohne Angabe gilt die Änderung ab heute,
 *     das ERSTE Eintragen seit Beginn der Betreuung.
 *   • Nie liegen zwei Fassungen mit demselben „galt bis" da: nicht nach einer
 *     zweiten Änderung am selben Tag, nicht nach zwei Änderungen im selben
 *     Augenblick.
 *   • Abgewiesen wird: ein Tag in der Zukunft, ein Tag vor der letzten
 *     Änderung, ein Datum, das keines ist — und dann ist NICHTS geschrieben,
 *     auch nicht die Stammdaten aus derselben Anfrage.
 *
 *   DER VERLAUF EINES KINDES
 *   • Je Tag, was war — derselbe Stand, den das Gruppenbuch für den Tag zeigt,
 *     über einen Gruppenwechsel hinweg. Die Prüfung rechnet jeden Tag des
 *     Monats mit einer eigenen Regel nach.
 *   • Gerechnet wird mit den Zeiten, die an dem Tag GALTEN: derselbe
 *     Aufenthalt ist vor der Änderung im Rahmen und danach drei Stunden zu
 *     lang; ein Freitag ist davor ein versäumter Tag und danach keiner.
 *   • Zwei Wochen abgemeldet sind so viele Tage, wie das Haus in der Zeit
 *     offen war — nicht vierzehn. In der Akte UND im Monatsblatt.
 *   • KEIN Hinweis, kein Kontakt, kein Grund einer Abmeldung in der Antwort.
 *
 *   DER ABGLEICH DES HAUSES
 *   • Nur wer an mindestens einem Tag über der Toleranz lag — fünfzehn Minuten
 *     zählen nicht, sechzehn schon —, die meisten Minuten zuerst; und die
 *     Zahlen jeder Zeile sind die aus der Akte des Kindes.
 *   • Was die Liste nicht wissen kann, sagt sie: Kinder ohne Zeiten, Tage
 *     ohne Gehzeit.
 *
 *   WER WAS DARF
 *   • Nur die Leitung, für ihr Haus; die Träger-Ebene für jedes. Keine
 *     Fachkraft, keine Eltern, kein fremder Träger. Jeder Abruf steht im
 *     Zugriffsprotokoll — ein abgewiesener nicht.
 *
 *   WAS GEHT, WENN ES ZEIT IST
 *   • Der tägliche Lauf löscht Fassungen, die nur für Tage bis zum Stichtag
 *     galten, und die eines Kindes, das geht — und nur die.
 *
 *   DIE AUSKUNFT IN WORTEN
 *   • Für ein Kind, zu dem in jedem Abschnitt etwas steht: Jedes Feld hat
 *     einen Namen, kein Wert ist ein Kennwort aus der Datenbank, Zeitpunkte
 *     stehen mit der Uhr des Betriebs da. Die Liste der Felder ist hier
 *     festgehalten — ein neues fällt auf, bevor Eltern es lesen.
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand: zwei eigene Häuser mit eigenen Gruppen, Kindern
 *    und Zugängen. Endzustand: Edition aus, nichts davon da, die
 *    Aufbewahrungsfrist wie vorher.
 * 2. Nichts zählen, was gedeckelt sein kann: genaue Stände, genaue Minuten.
 * 3. Jede Fähigkeit hat ihre Gegenprobe.
 *
 * DAS DATUM
 * Der Prüfmonat ist der VERGANGENE Monat: Er ist abgeschlossen, kein Stand in
 * ihm hängt an heute. Welche Tage Feiertage sind, sagt der Server — gefragt
 * wird, bevor die Prüfung etwas anlegt. Was an heute hängt („jetzt da", „noch
 * nicht da"), rechnet die Prüfung danach aus, ob heute ein Betreuungstag ist.
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { BASIS, pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const C = 'seed-kunde-kita'
const H1 = 'ai-pruef-haus-eins', H2 = 'ai-pruef-haus-zwei'
const HAEUSER = [H1, H2]
const G1 = 'ai-pruef-gruppe-eins', G2 = 'ai-pruef-gruppe-zwei', GX = 'ai-pruef-gruppe-haus-zwei'
const GRUPPEN = [G1, G2, GX]
const F1 = 'ai-pruef-kraft-eins'
const MAIL = { leitung: 'ai-leitung@pruefung.test', f1: 'ai-f1@pruefung.test', eltern: 'ai-eltern@pruefung.test' }
const HINWEIS = 'Nussallergie-Aktenprüfung'
const GRUND = 'Fieber-Aktenprüfung'
const MUTTER = 'Aylin Aktenprüfmutter'
const TELEFON = '030 5550188'

const min = u => Number(u.slice(0, 2)) * 60 + Number(u.slice(3))
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const wochentag = tag => { const n = new Date(`${tag}T00:00:00Z`).getUTCDay(); return n === 0 ? 7 : n }
const monatPlus = (monat, n) => {
  const [j, m] = monat.split('-').map(Number)
  return new Date(Date.UTC(j, m - 1 + n, 1)).toISOString().slice(0, 7)
}
const deutsch = tag => `${tag.slice(8, 10)}.${tag.slice(5, 7)}.${tag.slice(0, 4)}`
const kanon = o => JSON.stringify(o, (_, w) => (w && typeof w === 'object' && !Array.isArray(w)
  ? Object.fromEntries(Object.keys(w).sort().map(k => [k, w[k]])) : w))

let jahreVorher = null
async function wegraeumen() {
  const ids = (await prisma.kind.findMany({ where: { locationId: { in: HAEUSER } }, select: { id: true } })).map(k => k.id)
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe', 'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  await prisma.kindAufenthalt.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.kindBetreuungsstand.deleteMany({ where: { abgelegtVon: 'ai-pruefung' } })
  await prisma.kitaTagesbelegung.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.kitaBesetzungstag.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.kitaZugriff.deleteMany({ where: { unitId: { in: GRUPPEN } } })
  await prisma.closurePeriod.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: GRUPPEN } } })
  const konten = (await prisma.user.findMany({ where: { email: { in: Object.values(MAIL) } }, select: { id: true } })).map(u => u.id)
  await prisma.kitaZugriff.deleteMany({ where: { userId: { in: konten } } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: konten } } })
  await prisma.user.deleteMany({ where: { id: { in: konten } } })
  await prisma.employee.deleteMany({ where: { id: F1 } })
  await prisma.location.deleteMany({ where: { id: { in: HAEUSER } } })
}
/*
 * Der Vermerk „der tägliche Lauf war heute da" bleibt, wie er ist — siehe `tageslaufAbwarten` in
 * `helfer.mjs`: Ein Endzustand, der dem Nachfolger eine Falle stellt, ist keiner.
 */
async function endzustand() {
  await wegraeumen()
  if (jahreVorher !== null) {
    await prisma.orgSettings.updateMany({ where: { customerId: A }, data: { kitaAufbewahrungJahre: jahreVorher } })
  }
  await prisma.customer.updateMany({ where: { id: { in: [A, C] } }, data: { kitaEdition: false } })
}
for (const ereignis of ['uncaughtException', 'unhandledRejection']) {
  process.on(ereignis, async fehler => {
    console.error('✗ Die Prüfung ist abgebrochen:', fehler)
    await endzustand().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    process.exit(1)
  })
}
await wegraeumen()
await prisma.customer.updateMany({ where: { id: { in: [A, C] } }, data: { kitaEdition: false } })

// ══ Einrichten ═════════════════════════════════════════════════════════════
const hash = await bcrypt.hash('Test1234!', 4)
// Die Namen so, dass das erste Haus im Alphabet vor dem zweiten steht — ohne Angabe nimmt der Abgleich das erste.
for (const [id, name] of [[H1, 'Aktenhaus Eins (Prüfung)'], [H2, 'Aktenhaus Zwei (Prüfung)']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 11', city: 'Berlin', state: 'BE', adminId: 'ai-pruefung' },
  })
}
const gruppe = (id, locationId, name, sortOrder) => prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder } })
await gruppe(G1, H1, 'Aktengruppe Eins', 1); await gruppe(G2, H1, 'Aktengruppe Zwei', 2); await gruppe(GX, H2, 'Aktengruppe Haus Zwei', 1)
await prisma.employee.create({
  data: { id: F1, name: 'Akten Fachkraft', email: `${F1}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId: H1, customerId: A },
})
const konto = (email, name, role, mehr = {}) => prisma.user.create({ data: { email, name, role, passwordHash: hash, customerId: A, ...mehr } })
const uLeitung = await konto(MAIL.leitung, 'Akten Leitung Haus Eins', 'admin', { locationId: H1 })
await konto(MAIL.f1, 'Akten Fachkraft', 'employee', { employeeId: F1, locationId: H1 })
await konto(MAIL.eltern, 'Akten Eltern', 'sorgeberechtigt')

const okun = await login('okun@okun.de')
const traeger = await login('gf@kita-regenbogen.de')
const fremd = await login('leitung@kita-sonnenschein.de')
const leitung = await login(MAIL.leitung)
const f1 = await login(MAIL.f1)
const eltern = await login(MAIL.eltern)
const uTraeger = await prisma.user.findUnique({ where: { email: 'gf@kita-regenbogen.de' }, select: { id: true } })
const schalte = (customerId, aktiv) => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId, aktiv })
for (const kunde of [A, C]) await schalte(kunde, true)
let r

console.log('=== 0. Ausgangslage ===')
const uebersicht = await hole(traeger, '/api/kita/uebersicht')
const heute = uebersicht.body.tag
check('Die Edition ist an, der Server nennt den Tag des Betriebs', /^\d{4}-\d{2}-\d{2}$/.test(heute ?? ''), String(heute))
check('Der tägliche Lauf ist für heute durch — er kommt nicht mitten in die Einrichtung dieser Prüfung',
  await tageslaufAbwarten(prisma, A, heute))
jahreVorher = (await prisma.orgSettings.findUnique({ where: { customerId: A }, select: { kitaAufbewahrungJahre: true } }))?.kitaAufbewahrungJahre ?? null
await prisma.orgSettings.updateMany({ where: { customerId: A }, data: { kitaAufbewahrungJahre: 5 } })
const JAHR = Number(heute.slice(0, 4))
const FRUEHESTENS = `${JAHR - 5}-01-01`
const STICHTAG = `${JAHR - 6}-12-31`

const akte = (cookie, id) => hole(cookie, `/api/kita/kinder/${id}`)
const aendere = (cookie, id, daten) => sende(cookie, `/api/kita/kinder/${id}`, 'PATCH', daten)
const verlauf = (cookie, id, monat) => hole(cookie, `/api/kita/kinder/${id}/verlauf${monat ? `?monat=${monat}` : ''}`)
const abgleich = (cookie, locationId, monat) =>
  hole(cookie, `/api/kita/abgleich?${new URLSearchParams({ ...(locationId ? { locationId } : {}), ...(monat ? { monat } : {}) })}`)
const blatt = (cookie, unitId, monat) => hole(cookie, `/api/kita/gruppenbuch/monat?${new URLSearchParams({ unitId, monat })}`)

// Der Prüfmonat: der vergangene. Welche seiner Tage zu sind, sagt der Server — bevor hier etwas angelegt wird.
const MONAT = heute.slice(0, 7)
const VM = monatPlus(MONAT, -1)
const VVM = monatPlus(MONAT, -2)
const kalender = await blatt(traeger, G1, VM)
const zu = Object.fromEntries((kalender.body.tage ?? []).map(t => [t.tag, t.ohneBetrieb]))
const TAGE = Object.keys(zu).sort()
const heuteZu = (await hole(traeger, `/api/kita/gruppenbuch?unitId=${G1}`)).body.ohneBetrieb ?? null
const offen = tag => wochentag(tag) <= 5 && !zu[tag]
const WECHSEL = `${VM}-11`     // ab diesem Tag gilt für Anna die zweite Fassung
const UMZUG = `${VM}-16`       // ab diesem Tag gehört Anna zur Gruppe zwei
const offen1 = TAGE.filter(t => t < WECHSEL && offen(t))                                // Mo–Fr vor der Änderung
const offen2 = TAGE.filter(t => t >= WECHSEL && offen(t) && wochentag(t) <= 4)          // Mo–Do danach
const freitage2 = TAGE.filter(t => t >= WECHSEL && offen(t) && wochentag(t) === 5)      // Freitage danach
const freitage1 = offen1.filter(t => wochentag(t) === 5)
check('Der vergangene Monat hat genug offene Tage für diese Prüfung: vier vor dem 11., acht von Montag bis Donnerstag und ein Freitag danach',
  kalender.status === 200 && TAGE.length >= 28 && offen1.length >= 4 && offen2.length >= 8 && freitage2.length >= 1,
  `${VM}: ${TAGE.length} Tage, davor ${offen1.length}, danach ${offen2.length}, Freitage danach ${freitage2.length}`)
const heuteBetreuungstag = wochentag(heute) <= 5 && !heuteZu
/*
 * Eine Schließzeit des Hauses, am letzten offenen Tag von Montag bis Donnerstag — an dem sonst nichts liegt.
 * Ohne sie hinge es am Kalender, ob der Prüfmonat überhaupt einen geschlossenen Werktag hat (der November hat
 * in Berlin keinen): „an einem geschlossenen Tag fehlt niemand" wäre dann elf Monate im Jahr ungeprüft.
 */
const SCHLIESSTAG = offen2[offen2.length - 1]
await prisma.closurePeriod.create({ data: { id: 'ai-pruef-schliesszeit', locationId: H1, name: 'Teamtag', startDate: SCHLIESSTAG, endDate: SCHLIESSTAG, createdBy: 'ai-pruefung' } })
zu[SCHLIESSTAG] = 'Schließzeit: Teamtag'

// ── Kinder ─────────────────────────────────────────────────────────────────
//
// Haus eins:
//   Anna Verlauf      bis zum 10. acht Stunden Mo–Fr, seit dem 11. vier Stunden Mo–Do; ab dem 16. in Gruppe zwei
//   Ben Ohnezeiten    keine Betreuungszeiten — nichts abzugleichen
//   Clara Krank       Mo–Fr 08–14; vierzehn Tage am Stück abgemeldet
//   David Genau       Mo–Fr 08–14; einmal genau fünfzehn Minuten länger
//   Emma Knapp        Mo–Fr 08–14; einmal sechzehn Minuten länger
//   Zora Knapp        wie Emma — für die Reihenfolge bei gleich vielen Minuten
//   Ole Leer          bis zum 14. keine Zeiten, seit dem 15. Mo–Fr 08–14 (mit Datum eingetragen)
//   Finn Neu          Betreuung beginnt am 20. des Prüfmonats; ein Aufenthalt im Monat davor
//   Greta Kommt       Betreuung beginnt erst in dreißig Tagen
//   Hugo Ohnegruppe   bis zum 15. ohne Gruppe
//   Paul Erster       bis zum ERSTEN des Prüfmonats acht Stunden an jedem Tag, seit dem Zweiten eine
// Haus zwei:  Ida Hauszwei — zwei Stunden zu lang
const AB = tagPlus(heute, -400)
const kind = async (vorname, nachname, locationId, unitId, mehr = {}) => {
  const k = await prisma.kind.create({ data: { customerId: A, locationId, vorname, nachname, betreuungVon: mehr.ab ?? AB, betreuungBis: mehr.bis ?? null } })
  if (unitId) await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: mehr.gruppeAb ?? mehr.ab ?? AB } })
  return k.id
}
const anna = await kind('Anna', 'Verlauf', H1, null)
await prisma.kindGruppe.create({ data: { kindId: anna, unitId: G1, von: AB, bis: tagPlus(UMZUG, -1) } })
await prisma.kindGruppe.create({ data: { kindId: anna, unitId: G2, von: UMZUG } })
const ben = await kind('Ben', 'Ohnezeiten', H1, G1), clara = await kind('Clara', 'Krank', H1, G1)
const david = await kind('David', 'Genau', H1, G1), emma = await kind('Emma', 'Knapp', H1, G1), zora = await kind('Zora', 'Knapp', H1, G1)
const ole = await kind('Ole', 'Leer', H1, G1)
const finn = await kind('Finn', 'Neu', H1, G1, { ab: `${VM}-20` })
const greta = await kind('Greta', 'Kommt', H1, G1, { ab: tagPlus(heute, 30) })
const hugo = await kind('Hugo', 'Ohnegruppe', H1, G1, { gruppeAb: UMZUG })
const ida = await kind('Ida', 'Hauszwei', H2, GX)
const paul = await kind('Paul', 'Erster', H1, G1)

const V1 = [1, 2, 3, 4, 5].map(w => ({ wochentag: w, von: '08:00', bis: '16:00' }))
const V2 = [1, 2, 3, 4].map(w => ({ wochentag: w, von: '08:00', bis: '12:00' }))
const SECHS = [1, 2, 3, 4, 5].map(w => ({ wochentag: w, von: '08:00', bis: '14:00' }))
const staende = id => prisma.kindBetreuungsstand.findMany({ where: { kindId: id }, orderBy: { gueltigBis: 'asc' } })

// ══ 1. Die Betreuungszeit hat eine Geschichte ══════════════════════════════
console.log('\n=== 1. Die Betreuungszeit hat eine Geschichte ===')
r = await aendere(traeger, anna, { zeiten: V1 })
let a = (await akte(traeger, anna)).body
check('Das ERSTE Eintragen gilt seit Beginn der Betreuung: nichts wird abgelegt, „seit" ist leer',
  r.status === 200 && (await staende(anna)).length === 0 && a.zeitenSeit === null && kanon(a.zeitenFrueher) === '[]'
    && kanon(a.zeiten) === kanon(V1), `HTTP ${r.status} seit ${a.zeitenSeit}`)

r = await aendere(traeger, anna, { zeiten: V2, zeitenAb: WECHSEL })
a = (await akte(traeger, anna)).body
let ablage = await staende(anna)
check('Eine Änderung mit Datum: Die alte Fassung liegt in der Akte, „galt bis" zum Tag davor — mit genau den alten Zeiten',
  r.status === 200 && ablage.length === 1 && ablage[0].gueltigBis === tagPlus(WECHSEL, -1) && kanon(ablage[0].zeiten) === kanon(V1)
    && ablage[0].customerId === A && ablage[0].abgelegtVon === uTraeger.id,
  `HTTP ${r.status} ${ablage.map(s => s.gueltigBis).join()}`)
check('… und die Akte zeigt beides: die geltenden Zeiten mit „seit", darunter die frühere Fassung',
  kanon(a.zeiten) === kanon(V2) && a.zeitenSeit === WECHSEL && a.zeitenFrueher.length === 1
    && a.zeitenFrueher[0].gueltigBis === tagPlus(WECHSEL, -1) && kanon(a.zeitenFrueher[0].zeiten) === kanon(V1),
  `seit ${a.zeitenSeit}, früher ${a.zeitenFrueher.length}`)
const protokoll = await prisma.auditLog.findFirst({
  where: { entityType: 'Kind', entityId: anna, action: 'update' }, orderBy: { createdAt: 'desc' },
})
check('Im Protokoll steht, ab wann die Zeiten gelten und bis wann die alten galten — keine Uhrzeit',
  protokoll?.details?.betreuungszeitenAb === WECHSEL && protokoll.details.frueherBis === tagPlus(WECHSEL, -1)
    && protokoll.details.betreuungszeiten === 4 && !JSON.stringify(protokoll.details).includes('08:00'),
  JSON.stringify(protokoll?.details ?? {}))

r = await aendere(traeger, anna, { zeiten: [...V2].reverse(), zeitenAb: heute })
check('Dieselben Zeiten noch einmal gespeichert (in anderer Reihenfolge): nichts wird abgelegt, „seit" bleibt',
  r.status === 200 && (await staende(anna)).length === 1 && (await akte(traeger, anna)).body.zeitenSeit === WECHSEL)

// Abgewiesen — und dann ist nichts geschrieben.
const ANDERS = [{ wochentag: 3, von: '09:00', bis: '11:00' }]
r = await aendere(traeger, anna, { zeiten: ANDERS, zeitenAb: tagPlus(heute, 1), hinweis: HINWEIS, vorname: 'Annabel' })
a = (await akte(traeger, anna)).body
check('Ein Tag in der Zukunft wird abgewiesen (409) — mit einem Satz, der sagt, was stattdessen geht',
  r.status === 409 && /ab heute oder früher/.test(r.body.error ?? ''), `HTTP ${r.status} ${r.body.error}`)
check('… und NICHTS aus der Anfrage ist geschrieben: nicht die Zeiten, nicht der Hinweis, nicht der Vorname',
  kanon(a.zeiten) === kanon(V2) && a.kind.hinweis === null && a.kind.vorname === 'Anna' && (await staende(anna)).length === 1,
  `${a.kind.vorname} / ${a.kind.hinweis}`)
r = await aendere(traeger, anna, { zeiten: ANDERS, zeitenAb: tagPlus(WECHSEL, -1) })
check('Ein Tag vor der letzten Änderung wird abgewiesen (409) — mit dem Tag, nach dem zuletzt geändert wurde',
  r.status === 409 && r.body.error?.includes(`nach dem ${deutsch(tagPlus(WECHSEL, -1))} geändert`)
    && kanon((await akte(traeger, anna)).body.zeiten) === kanon(V2), `HTTP ${r.status} ${r.body.error}`)
check('Ein Datum, das keines ist, wird abgewiesen (400) — auch wenn die Zeiten dieselben sind',
  (await aendere(traeger, anna, { zeiten: ANDERS, zeitenAb: '2026-02-30' })).status === 400
    && (await aendere(traeger, anna, { zeiten: V2, zeitenAb: 'gestern' })).status === 400
    && kanon((await akte(traeger, anna)).body.zeiten) === kanon(V2) && (await staende(anna)).length === 1)

// Am selben Tag noch einmal geändert: Die Fassung dazwischen galt keinen Tag.
r = await aendere(traeger, anna, { zeiten: ANDERS, zeitenAb: WECHSEL })
ablage = await staende(anna)
check('Eine zweite Änderung zum SELBEN Tag ersetzt die geltende Fassung — abgelegt wird nichts: Sie galt keinen einzigen Tag',
  r.status === 200 && ablage.length === 1 && kanon(ablage[0].zeiten) === kanon(V1)
    && kanon((await akte(traeger, anna)).body.zeiten) === kanon(ANDERS), `HTTP ${r.status}, ${ablage.length} Fassungen`)
r = await aendere(traeger, anna, { zeiten: V2, zeitenAb: WECHSEL })
check('… und zurück: Anna hat wieder vier Stunden von Montag bis Donnerstag, seit dem 11., und EINE frühere Fassung',
  r.status === 200 && (await staende(anna)).length === 1 && (a = (await akte(traeger, anna)).body).zeitenSeit === WECHSEL
    && kanon(a.zeiten) === kanon(V2))

// Ohne Datum gilt die Änderung ab heute.
for (const id of [clara, david, emma, zora, ida]) await prisma.kindBetreuungszeit.createMany({ data: SECHS.map(z => ({ kindId: id, ...z })) })
r = await aendere(traeger, zora, { zeiten: V1 })
ablage = await staende(zora)
check('Ohne Datum gilt eine Änderung ab heute: Die alte Fassung galt bis gestern',
  r.status === 200 && ablage.length === 1 && ablage[0].gueltigBis === tagPlus(heute, -1) && kanon(ablage[0].zeiten) === kanon(SECHS)
    && (await akte(traeger, zora)).body.zeitenSeit === heute, `HTTP ${r.status} ${ablage.map(s => s.gueltigBis).join()}`)
// Zwei Änderungen im selben Augenblick.
const DREI = [{ wochentag: 1, von: '08:00', bis: '11:00' }], ZWEI = [{ wochentag: 2, von: '08:00', bis: '10:00' }]
const beide = await Promise.all([aendere(traeger, david, { zeiten: DREI }), aendere(traeger, david, { zeiten: ZWEI })])
ablage = await staende(david)
a = (await akte(traeger, david)).body
check('Zwei Änderungen im selben Augenblick: beide gelingen, EINE Fassung liegt in der Akte — die alte, bis gestern',
  beide.every(x => x.status === 200) && ablage.length === 1 && ablage[0].gueltigBis === tagPlus(heute, -1)
    && kanon(ablage[0].zeiten) === kanon(SECHS) && [kanon(DREI), kanon(ZWEI)].includes(kanon(a.zeiten)),
  `${beide.map(x => x.status).join()} / ${ablage.length} Fassungen`)
// David bekommt seine sechs Stunden zurück — die Fassung von eben galt keinen Tag.
r = await aendere(traeger, david, { zeiten: SECHS })
check('… und zurück auf die alten Zeiten, am selben Tag: Es bleibt bei der einen Fassung',
  r.status === 200 && (await staende(david)).length === 1 && kanon((await akte(traeger, david)).body.zeiten) === kanon(SECHS))
// Was beim Abgleich stört, räumt die Prüfung selbst weg: David und Zora sollen im Prüfmonat sechs Stunden haben.
await prisma.kindBetreuungsstand.deleteMany({ where: { kindId: { in: [david, zora] } } })
await prisma.kindBetreuungszeit.deleteMany({ where: { kindId: zora } })
await prisma.kindBetreuungszeit.createMany({ data: SECHS.map(z => ({ kindId: zora, ...z })) })

// Das erste Eintragen MIT Datum: Davor war nichts eingetragen — und das steht dann auch da.
const OLE_AB = `${VM}-15`
r = await aendere(traeger, ole, { zeiten: SECHS, zeitenAb: OLE_AB })
ablage = await staende(ole)
a = (await akte(traeger, ole)).body
check('Das erste Eintragen MIT Datum legt eine leere Fassung ab: Bis zum Tag davor war nichts vereinbart',
  r.status === 200 && ablage.length === 1 && ablage[0].gueltigBis === tagPlus(OLE_AB, -1) && kanon(ablage[0].zeiten) === '[]'
    && a.zeitenSeit === OLE_AB && kanon(a.zeitenFrueher[0].zeiten) === '[]', `HTTP ${r.status}`)
// Ein Kind, dessen Betreuung erst beginnt.
r = await aendere(traeger, greta, { zeiten: SECHS })
check('Für ein Kind, dessen Betreuung erst noch beginnt, lassen sich die Zeiten eintragen — ohne abgelegte Fassung',
  r.status === 200 && (await staende(greta)).length === 0 && kanon((await akte(traeger, greta)).body.zeiten) === kanon(SECHS),
  `HTTP ${r.status} ${r.body.error ?? ''}`)

// ── Was im Prüfmonat war ───────────────────────────────────────────────────
const war = (kindId, unitId, datum, kommen, gehen, mehr = {}) => prisma.kindAufenthalt.create({
  data: {
    kindId, customerId: A, locationId: mehr.locationId ?? H1, unitId, datum, kommen, gehen,
    kommenQuelle: mehr.quelle ?? 'fachkraft', kommenVon: 'ai-pruefung',
    ...(gehen ? { gehenQuelle: 'fachkraft', gehenVon: 'ai-pruefung' } : {}),
    bestaetigtVon: mehr.unbestaetigt ? null : 'ai-pruefung', bestaetigtAm: mehr.unbestaetigt ? null : new Date(),
  },
})
const gruppeVon = tag => (tag < UMZUG ? G1 : G2)
// Anna — jeder Fall einmal. `plan` hält, was angelegt ist; alles andere folgt aus der Regel.
const [a1, a2, a3, a4] = offen1
const [b1, b2, b3, b4, b5, b6] = offen2
const fr = freitage2[0]
const annaPlan = {
  [a1]: [['08:00', '15:00']],                    // sieben Stunden bei acht vereinbarten: im Rahmen
  [a2]: [['07:30', '16:40']],                    // siebzig Minuten länger, siebzig außerhalb
  [b1]: [['08:00', '15:00']],                    // DERSELBE Aufenthalt wie am ersten Tag — jetzt drei Stunden zu lang
  [b2]: [['08:00', '12:10']],                    // zehn Minuten länger: zählt nicht
  [b3]: [['09:00', '13:00']],                    // verschoben: nicht länger, eine Stunde außerhalb
  [b6]: [['08:00', '10:00'], ['10:30', '12:00']],   // zweimal da, zusammen dreieinhalb Stunden
  [fr]: [['08:00', '10:00']],                    // ein Freitag nach der Änderung: nichts vereinbart
}
for (const [tag, liste] of Object.entries(annaPlan)) for (const [k, g] of liste) await war(anna, gruppeVon(tag), tag, k, g)
await war(anna, gruppeVon(b4), b4, '08:00', null)                                            // ohne Gehzeit
await war(anna, gruppeVon(b5), b5, '08:05', null, { quelle: 'eltern', unbestaetigt: true })  // nur gemeldet
const einrichten = [
  (await sende(traeger, '/api/kita/abwesenheit', 'POST', { kindId: anna, von: a3, bis: a3, grund: GRUND })).status,
  (await aendere(traeger, anna, { hinweis: HINWEIS })).status,
  (await sende(traeger, `/api/kita/kinder/${anna}/kontakte`, 'POST', { name: MUTTER, verhaeltnis: 'Mutter', telefon: TELEFON, sorgeberechtigt: true })).status,
]
check('Einrichten: Abmeldung mit Grund, Hinweis und Kontakt stehen (verschlüsselt) in Annas Akte',
  einrichten.join() === '201,200,201', einrichten.join())
const annaStand = {
  ...Object.fromEntries(Object.keys(annaPlan).map(t => [t, 'anwesend'])),
  [b4]: 'ohne_gehzeit', [b5]: 'gemeldet', [a3]: 'abgemeldet',
}
const annaZeiten = tag => (tag < WECHSEL ? V1 : V2)
/** Die eigene Regel der Prüfung: Was steht für Anna an diesem Tag? */
const annaErwartet = tag => annaStand[tag]
  ?? (!zu[tag] && annaZeiten(tag).some(z => z.wochentag === wochentag(tag)) ? 'fehlt' : 'frei')
/** Die eigene Rechnung der Prüfung für einen Tag: Minute für Minute gezählt. */
const eigen = (aufenthalte, vereinbart) => {
  const anwesend = aufenthalte.reduce((s, [k, g]) => s + min(g) - min(k), 0)
  if (!vereinbart) return { anwesend, mehr: anwesend, ausserhalb: anwesend, ueberschritten: anwesend > 15 }
  let ausserhalb = 0
  for (const [k, g] of aufenthalte) for (let m = min(k); m < min(g); m++) if (m < min(vereinbart.von) || m >= min(vereinbart.bis)) ausserhalb++
  const mehr = Math.max(0, anwesend - (min(vereinbart.bis) - min(vereinbart.von)))
  return { anwesend, mehr, ausserhalb, ueberschritten: mehr > 15 }
}

// Die anderen Kinder.
await war(ben, G1, b1, '06:00', '19:00'); await war(ben, G1, b2, '06:00', '19:00')
await war(david, G1, b1, '08:00', '14:15'); await war(david, G1, b2, '08:00', '14:00')
await war(emma, G1, b1, '08:00', '14:16'); await war(emma, G1, b2, '08:00', '13:00')
await war(zora, G1, b1, '08:00', '14:16')
await war(ole, G1, a1, '06:00', '19:00')          // vor dem 15.: nichts abzugleichen
const oleTag = offen2.find(t => t >= OLE_AB)
await war(ole, G1, oleTag, '08:00', '15:00')      // danach: eine Stunde zu lang
await war(finn, G1, `${VVM}-15`, '08:00', '12:00')
const finnTag = TAGE.find(t => t >= `${VM}-20` && offen(t))
await war(finn, G1, finnTag, '08:00', '12:00')
await war(ida, GX, b1, '08:00', '16:00', { locationId: H2 })
// Paul: Die frühere Fassung galt bis zum ERSTEN des Monats — dem ersten Tag, den Verlauf und Abgleich lesen.
const JEDEN_TAG = bis => [1, 2, 3, 4, 5, 6, 7].map(w => ({ wochentag: w, von: '08:00', bis }))
await prisma.kindBetreuungszeit.createMany({ data: JEDEN_TAG('09:00').map(z => ({ kindId: paul, ...z })) })
await prisma.kindBetreuungsstand.create({ data: { kindId: paul, customerId: A, gueltigBis: TAGE[0], zeiten: JEDEN_TAG('16:00'), abgelegtVon: 'ai-pruefung' } })
await war(paul, G1, TAGE[0], '08:00', '16:00')    // am Ersten acht Stunden — wie bis zu diesem Tag vereinbart
await war(paul, G1, TAGE[1], '08:00', '09:00')    // am Zweiten eine — wie seither vereinbart
// Clara: vierzehn Tage am Stück abgemeldet, vom ersten Montag des Monats an — davor und danach je einmal da.
const KRANK_AB = TAGE.find(t => wochentag(t) === 1)
const KRANK_BIS = tagPlus(KRANK_AB, 13)
await prisma.kindAbwesenheit.create({ data: { kindId: clara, customerId: A, von: KRANK_AB, bis: KRANK_BIS, gemeldetVon: 'ai-pruefung' } })
const claraDa = TAGE.filter(t => t > KRANK_BIS && offen(t)).slice(0, 2)
for (const t of claraDa) await war(clara, G1, t, '08:00', '14:00')
const krankOffen = TAGE.filter(t => t >= KRANK_AB && t <= KRANK_BIS && offen(t))

// ══ 2. Der Verlauf eines Kindes ════════════════════════════════════════════
console.log('\n=== 2. Der Verlauf eines Kindes ===')
const zugriffe = (userId, art, mehr = {}) => prisma.kitaZugriff.count({ where: { userId, art, ...mehr } })
let vorher = await zugriffe(uTraeger.id, 'verlauf', { kindId: anna })
const v = await verlauf(traeger, anna, VM)
const tagVon = (antwort, tag) => (antwort.body.tage ?? []).find(t => t.tag === tag)
check('Der Verlauf des vergangenen Monats: jeder Tag des Monats steht darin, vom Ersten bis zum Letzten',
  v.status === 200 && v.body.monat === VM && v.body.von === TAGE[0] && v.body.bis === TAGE[TAGE.length - 1]
    && v.body.tage.map(t => t.tag).join() === TAGE.join() && v.body.heute === heute && v.body.fruehestens === FRUEHESTENS
    && v.body.kind.id === anna && v.body.toleranzMinuten === 15, `HTTP ${v.status} ${v.body.tage?.length} Tage`)
check('… und der Abruf steht im Zugriffsprotokoll — einmal, mit dem Kind',
  await zugriffe(uTraeger.id, 'verlauf', { kindId: anna }) === vorher + 1)
const falsch = TAGE.filter(t => tagVon(v, t)?.stand !== annaErwartet(t))
check('Je Tag der Stand, den die eigene Regel der Prüfung ergibt — für alle Tage des Monats',
  falsch.length === 0, falsch.map(t => `${t}: ${tagVon(v, t)?.stand} statt ${annaErwartet(t)}`).join(' · '))
check('Darin kommt jeder Stand vor, den ein vergangener Tag haben kann: da, ohne Gehzeit, nur gemeldet, abgemeldet, nicht da, kein Betreuungstag',
  ['anwesend', 'ohne_gehzeit', 'gemeldet', 'abgemeldet', 'fehlt', 'frei'].every(s => v.body.tage.some(t => t.stand === s)),
  Array.from(new Set(v.body.tage.map(t => t.stand))).join())

// Die Zeiten, die an dem Tag galten.
check('Ein Freitag VOR der Änderung ist ein versäumter Tag, ein Freitag DANACH keiner — dasselbe Kind, derselbe Wochentag',
  freitage1.filter(t => !annaStand[t]).every(t => tagVon(v, t).stand === 'fehlt')
    && freitage2.filter(t => t !== fr).every(t => tagVon(v, t).stand === 'frei')
    && freitage1.filter(t => !annaStand[t]).length + freitage2.filter(t => t !== fr).length >= 1,
  `davor ${freitage1.join()} · danach ${freitage2.join()}`)
const va1 = tagVon(v, a1).abgleich, vb1 = tagVon(v, b1).abgleich
check('Derselbe Aufenthalt, acht bis drei: vor der Änderung im Rahmen (acht Stunden vereinbart), danach drei Stunden zu lang (vier vereinbart)',
  va1.anwesend === 420 && va1.vereinbart.bis === '16:00' && va1.mehr === 0 && !va1.ueberschritten
    && vb1.anwesend === 420 && vb1.vereinbart.bis === '12:00' && vb1.mehr === 180 && vb1.ueberschritten,
  `${a1}: +${va1.mehr} · ${b1}: +${vb1.mehr}`)
const abweichend = Object.keys(annaPlan).filter(t => {
  const soll = eigen(annaPlan[t], annaZeiten(t).find(z => z.wochentag === wochentag(t)) ?? null)
  const ist = tagVon(v, t).abgleich
  return !(ist.da && ist.anwesend === soll.anwesend && ist.mehr === soll.mehr && ist.ausserhalb === soll.ausserhalb && ist.ueberschritten === soll.ueberschritten)
})
check('Für jeden Tag, an dem Anna da war: Minuten da, Minuten mehr, Minuten außerhalb — wie die Prüfung sie Minute für Minute zählt',
  abweichend.length === 0, abweichend.map(t => `${t}: ${JSON.stringify(tagVon(v, t).abgleich)}`).join(' · '))
check('Zehn Minuten länger zählen nicht; siebzig schon; verschoben ist nicht länger, aber eine Stunde außerhalb',
  !tagVon(v, b2).abgleich.ueberschritten && tagVon(v, b2).abgleich.mehr === 10
    && tagVon(v, a2).abgleich.ueberschritten && tagVon(v, a2).abgleich.mehr === 70 && tagVon(v, a2).abgleich.ausserhalb === 70
    && tagVon(v, b3).abgleich.mehr === 0 && tagVon(v, b3).abgleich.ausserhalb === 60 && !tagVon(v, b3).abgleich.ueberschritten)
check('Ein Freitag nach der Änderung, an dem Anna doch da war: nichts vereinbart — jede Minute ist mehr',
  tagVon(v, fr).stand === 'anwesend' && tagVon(v, fr).abgleich.vereinbart === null && !tagVon(v, fr).abgleich.ohneZeiten
    && tagVon(v, fr).abgleich.mehr === 120 && tagVon(v, fr).abgleich.ueberschritten)
check('Ohne Gehzeit: der Tag zählt, seine Dauer nicht. Nur gemeldet: weder noch',
  tagVon(v, b4).abgleich.da && tagVon(v, b4).abgleich.ohneGehzeit && tagVon(v, b4).abgleich.anwesend === 0
    && !tagVon(v, b5).abgleich.da && tagVon(v, b5).abgleich.anwesend === 0 && tagVon(v, b5).aufenthalte[0].bestaetigt === false)

// Die Summe — aus der eigenen Rechnung.
const sollTage = Object.keys(annaPlan).length + 1   // dazu der Tag ohne Gehzeit
const sollJeTag = Object.keys(annaPlan).map(t => eigen(annaPlan[t], annaZeiten(t).find(z => z.wochentag === wochentag(t)) ?? null))
const sollVereinbart = [...Object.keys(annaPlan), b4]
  .map(t => annaZeiten(t).find(z => z.wochentag === wochentag(t))).filter(Boolean).reduce((s, z) => s + min(z.bis) - min(z.von), 0)
const s = v.body.summe
check('Die Summe des Monats: Tage da, Minuten da, vereinbarte Minuten an diesen Tagen — aus der eigenen Rechnung',
  s.tage === sollTage && s.anwesend === sollJeTag.reduce((x, t) => x + t.anwesend, 0) && s.vereinbart === sollVereinbart,
  `${s.tage} Tage, ${s.anwesend} Min, vereinbart ${s.vereinbart} (erwartet ${sollTage}, ${sollJeTag.reduce((x, t) => x + t.anwesend, 0)}, ${sollVereinbart})`)
check('… drei Tage über der Toleranz mit zusammen 370 Minuten; außerhalb der Zeit alle Tage zusammen',
  s.tageUeberschritten === 3 && s.mehr === 70 + 180 + 120 && s.ausserhalb === sollJeTag.reduce((x, t) => x + t.ausserhalb, 0),
  `${s.tageUeberschritten} Tage, +${s.mehr}, außerhalb ${s.ausserhalb}`)
const sollFehlt = TAGE.filter(t => annaErwartet(t) === 'fehlt').length
check('… ein Tag abgemeldet, ein Tag ohne Gehzeit, eine Meldung ohne Bestätigung, ein Tag ohne Vereinbarung — und die versäumten Tage gezählt',
  s.abgemeldet === 1 && s.tageOhneGehzeit === 1 && s.nurGemeldet === 1 && s.tageOhneVereinbarung === 1 && s.tageOhneZeiten === 0
    && s.fehlt === sollFehlt && s.ohneGruppe === 0 && sollFehlt >= 1, `fehlt ${s.fehlt} (erwartet ${sollFehlt})`)

// Das Haus war zu.
check('In der Schließzeit des Hauses fehlt niemand: kein Betreuungstag — und der Grund steht dabei; an einem offenen Tag steht keiner',
  tagVon(v, SCHLIESSTAG).stand === 'frei' && tagVon(v, SCHLIESSTAG).ohneBetrieb === 'Schließzeit: Teamtag'
    && tagVon(v, b1).ohneBetrieb === null && annaZeiten(SCHLIESSTAG).some(z => z.wochentag === wochentag(SCHLIESSTAG)),
  `${tagVon(v, SCHLIESSTAG).stand} / ${tagVon(v, SCHLIESSTAG).ohneBetrieb}`)

// Die Gruppe des Tages.
check('Die Gruppe des Tages: bis zum 15. Gruppe eins, ab dem 16. Gruppe zwei — und die Namen beider stehen dabei',
  TAGE.every(t => tagVon(v, t).unitId === gruppeVon(t))
    && v.body.gruppen[G1] === 'Aktengruppe Eins' && v.body.gruppen[G2] === 'Aktengruppe Zwei' && Object.keys(v.body.gruppen).length === 2)
check('Die Aufenthalte stehen dabei, nach dem Kommen geordnet, mit ihrer Gruppe',
  kanon(tagVon(v, b6).aufenthalte.map(x => [x.kommen, x.gehen, x.unitId, x.bestaetigt]))
    === kanon([['08:00', '10:00', gruppeVon(b6), true], ['10:30', '12:00', gruppeVon(b6), true]]))
const roh = JSON.stringify(v.body)
check('In der Antwort steht KEIN Hinweis, kein Kontakt, keine Telefonnummer und kein Grund der Abmeldung',
  !roh.includes(HINWEIS) && !roh.includes(MUTTER) && !roh.includes(TELEFON) && !roh.includes(GRUND)
    && !roh.includes('hinweis') && !roh.includes('grund'))
check('GEGENPROBE: In der Akte stehen sie — die Prüfung sucht nach dem Richtigen',
  (a = await akte(traeger, anna)).body.kind.hinweis === HINWEIS && JSON.stringify(a.body).includes(TELEFON))

// Heute.
await war(david, G1, heute, '00:00', null)
r = await verlauf(traeger, david)
check('Ohne Monat kommt der laufende — bis heute, nicht bis zum Monatsende',
  r.status === 200 && r.body.monat === MONAT && r.body.von === `${MONAT}-01` && r.body.bis === heute
    && r.body.tage[r.body.tage.length - 1].tag === heute)
check('Heute, mit einem offenen Aufenthalt: „da" — der Tag zählt, seine Dauer noch nicht',
  tagVon(r, heute).stand === 'da' && tagVon(r, heute).abgleich.ohneGehzeit && r.body.summe.tage === 1 && r.body.summe.anwesend === 0)
r = await verlauf(traeger, emma)
check(`Heute, ohne Aufenthalt: ${heuteBetreuungstag ? '„noch nicht da" — und das zählt nicht als versäumt' : 'kein Betreuungstag'}`,
  tagVon(r, heute).stand === (heuteBetreuungstag ? 'erwartet' : 'frei')
    && r.body.summe.fehlt === r.body.tage.filter(t => t.tag < heute && t.stand === 'fehlt').length
    && r.body.tage.filter(t => t.tag < heute).every(t => ['fehlt', 'frei'].includes(t.stand)), tagVon(r, heute).stand)

// Welche Tage im Verlauf stehen.
r = await verlauf(traeger, finn, VM)
check('Ein Kind, dessen Betreuung am 20. begann: Der Verlauf beginnt am 20. — die Tage davor stehen nicht darin',
  r.status === 200 && r.body.tage[0].tag === `${VM}-20` && r.body.tage.length === TAGE.filter(t => t >= `${VM}-20`).length
    && tagVon(r, finnTag).stand === 'anwesend')
check('… aber sein Aufenthalt im Monat davor steht da, und bis dorthin lässt sich blättern',
  r.body.ersterMonat === VVM && (r = await verlauf(traeger, finn, VVM)).status === 200
    && r.body.tage.length === 1 && r.body.tage[0].tag === `${VVM}-15` && r.body.tage[0].stand === 'anwesend')
r = await verlauf(traeger, greta)
check('Ein Kind, dessen Betreuung erst beginnt: ein leerer Monat, kein Fehler',
  r.status === 200 && r.body.tage.length === 0 && r.body.summe.tage === 0 && r.body.summe.fehlt === 0
    && r.body.ersterMonat === tagPlus(heute, 30).slice(0, 7))
r = await verlauf(traeger, hugo, VM)
const hugoOhne = TAGE.filter(t => t < UMZUG && offen(t))
check('Ein Kind ohne Gruppe: an offenen Werktagen „ohne Gruppe" statt „nicht da" — und ab dem Tag mit Gruppe wie jedes andere',
  hugoOhne.every(t => tagVon(r, t).stand === 'ohne_gruppe' && tagVon(r, t).unitId === null)
    && TAGE.filter(t => t >= UMZUG && offen(t)).every(t => tagVon(r, t).stand === 'fehlt' && tagVon(r, t).unitId === G1)
    && TAGE.filter(t => !offen(t)).every(t => tagVon(r, t).stand === 'frei')
    && r.body.summe.ohneGruppe === hugoOhne.length && r.body.summe.fehlt === TAGE.filter(t => t >= UMZUG && offen(t)).length,
  `ohne Gruppe ${r.body.summe.ohneGruppe}, fehlt ${r.body.summe.fehlt}`)
r = await verlauf(traeger, ole, VM)
check('Ein Kind, dessen Zeiten erst seit dem 15. eingetragen sind: davor gibt es nichts abzugleichen, danach schon',
  tagVon(r, a1).abgleich.ohneZeiten && tagVon(r, a1).abgleich.mehr === null && !tagVon(r, a1).abgleich.ueberschritten
    && !tagVon(r, oleTag).abgleich.ohneZeiten && tagVon(r, oleTag).abgleich.mehr === 60
    && r.body.summe.tageOhneZeiten === 1 && r.body.summe.tageUeberschritten === 1 && r.body.summe.mehr === 60 && r.body.summe.vereinbart === 360)
r = await verlauf(traeger, paul, VM)
check('Eine Fassung, die bis zum ERSTEN des Monats galt, gilt für den Ersten: acht Stunden sind dort im Rahmen — am Zweiten gilt die neue',
  tagVon(r, TAGE[0]).abgleich.vereinbart?.bis === '16:00' && tagVon(r, TAGE[0]).abgleich.mehr === 0
    && tagVon(r, TAGE[1]).abgleich.vereinbart?.bis === '09:00' && tagVon(r, TAGE[1]).abgleich.mehr === 0
    && r.body.summe.tageUeberschritten === 0 && r.body.summe.vereinbart === 480 + 60,
  `${JSON.stringify(tagVon(r, TAGE[0]).abgleich.vereinbart)} +${tagVon(r, TAGE[0]).abgleich.mehr}`)
r = await verlauf(traeger, ben, VM)
check('Ein Kind ganz ohne Zeiten: dreizehn Stunden am Tag überschreiten nichts — es gibt keine vereinbarte Dauer',
  r.body.summe.tage === 2 && r.body.summe.anwesend === 1560 && r.body.summe.vereinbart === null && r.body.summe.tageUeberschritten === 0
    && r.body.summe.tageOhneZeiten === 2 && r.body.tage.filter(t => offen(t) && t.aufenthalte.length === 0).every(t => t.stand === 'fehlt'))

// ══ 3. Die Akte und das Gruppenbuch sagen dasselbe ═════════════════════════
console.log('\n=== 3. Die Akte und das Gruppenbuch sagen über denselben Tag dasselbe ===')
const blattEins = await blatt(traeger, G1, VM)
const blattZwei = await blatt(traeger, G2, VM)
const zelle = (b, id, tag) => b.body.kinder.find(k => k.id === id)?.zellen[tag]
const uneins = TAGE.filter(t => zelle(t < UMZUG ? blattEins : blattZwei, anna, t) !== tagVon(v, t).stand)
check('Für Anna steht an jedem Tag des Monats im Buch ihrer Gruppe, was in ihrer Akte steht — über den Gruppenwechsel hinweg',
  blattEins.status === 200 && blattZwei.status === 200 && uneins.length === 0,
  uneins.map(t => `${t}: Buch ${zelle(t < UMZUG ? blattEins : blattZwei, anna, t)}, Akte ${tagVon(v, t).stand}`).join(' · '))
check('GEGENPROBE: Im Buch der Gruppe eins steht Anna ab dem 16. nicht mehr — die Akte hat den ganzen Monat',
  TAGE.filter(t => t >= UMZUG).every(t => zelle(blattEins, anna, t) === undefined)
    && TAGE.filter(t => t < UMZUG).every(t => zelle(blattZwei, anna, t) === undefined))
check('Auch das Gruppenbuch rechnet mit den Zeiten, die galten: Annas Freitage davor „nicht da", danach „kein Betreuungstag"',
  freitage1.filter(t => !annaStand[t]).every(t => zelle(blattEins, anna, t) === 'fehlt')
    && freitage2.filter(t => t !== fr).every(t => zelle(t < UMZUG ? blattEins : blattZwei, anna, t) === 'frei'))

const vc = await verlauf(traeger, clara, VM)
const claraBlatt = blattEins.body.kinder.find(k => k.id === clara)
check(`Vierzehn Tage am Stück abgemeldet sind ${krankOffen.length} Tage — so viele, wie das Haus in der Zeit offen war`,
  vc.body.summe.abgemeldet === krankOffen.length && krankOffen.length <= 10 && krankOffen.length >= 6
    && krankOffen.every(t => tagVon(vc, t).stand === 'abgemeldet'),
  `Akte ${vc.body.summe.abgemeldet}, offen ${krankOffen.length}`)
check('… die Wochenenden und geschlossenen Tage dazwischen sind „kein Betreuungstag" — nicht „abgemeldet"',
  TAGE.filter(t => t >= KRANK_AB && t <= KRANK_BIS && !offen(t)).every(t => tagVon(vc, t).stand === 'frei')
    && TAGE.filter(t => t >= KRANK_AB && t <= KRANK_BIS && !offen(t)).length === 14 - krankOffen.length)
check('… und das Monatsblatt der Gruppe zählt dasselbe: dieselbe Summe, dieselben Zellen',
  claraBlatt.abgemeldet === krankOffen.length && claraBlatt.anwesend === claraDa.length
    && TAGE.every(t => claraBlatt.zellen[t] === tagVon(vc, t).stand)
    && claraBlatt.fehlt === vc.body.summe.fehlt, `Blatt ${claraBlatt.abgemeldet}/${claraBlatt.anwesend}/${claraBlatt.fehlt}`)
check('GEGENPROBE: Am Tag vor und am Tag nach der Abmeldung ist Clara nicht abgemeldet',
  tagVon(vc, tagPlus(KRANK_BIS, 1))?.stand !== 'abgemeldet' && (tagVon(vc, tagPlus(KRANK_AB, -1))?.stand ?? 'frei') !== 'abgemeldet')

// ══ 4. Der Abgleich des Hauses ═════════════════════════════════════════════
console.log('\n=== 4. Der Abgleich des Hauses ===')
vorher = await zugriffe(uTraeger.id, 'abgleich')
const ab = await abgleich(traeger, H1, VM)
check('Der Abgleich des vergangenen Monats für Haus eins: vom Ersten bis zum Letzten, mit beiden Häusern zur Auswahl',
  ab.status === 200 && ab.body.locationId === H1 && ab.body.monat === VM && ab.body.von === TAGE[0] && ab.body.bis === TAGE[TAGE.length - 1]
    && [H1, H2].every(h => ab.body.standorte.some(o => o.id === h)) && ab.body.toleranzMinuten === 15 && ab.body.fruehestens === FRUEHESTENS,
  `HTTP ${ab.status}`)
check('… und der Abruf steht im Zugriffsprotokoll — ohne Kind',
  await zugriffe(uTraeger.id, 'abgleich') === vorher + 1 && await zugriffe(uTraeger.id, 'abgleich', { kindId: { not: null } }) === 0)
check('In der Liste steht, wer an mindestens einem Tag über der Toleranz lag — die meisten Minuten zuerst, bei gleich vielen nach dem Namen',
  ab.body.zeilen.map(z => `${z.vorname} ${z.abgleich.mehr}`).join() === 'Anna 370,Ole 60,Emma 16,Zora 16',
  ab.body.zeilen.map(z => `${z.vorname} ${z.abgleich.mehr}`).join())
check('Fünfzehn Minuten zählen nicht (David), sechzehn schon (Emma) — und wer genau im Rahmen blieb, steht nicht da (Clara, Paul)',
  !ab.body.zeilen.some(z => [david, clara, ben, finn, paul].includes(z.id))
    && ab.body.zeilen.find(z => z.id === emma).abgleich.tageUeberschritten === 1 && ab.body.zeilen.find(z => z.id === emma).abgleich.tage === 2)
const annaZeile = ab.body.zeilen.find(z => z.id === anna)
check('Die Zahlen einer Zeile sind die aus der Akte des Kindes — Tag für Tag dieselbe Rechnung',
  ['tage', 'anwesend', 'vereinbart', 'tageUeberschritten', 'mehr', 'ausserhalb', 'tageOhneGehzeit', 'tageOhneVereinbarung', 'tageOhneZeiten']
    .every(f => annaZeile.abgleich[f] === v.body.summe[f]), kanon(annaZeile.abgleich))
check('Die Gruppe einer Zeile ist die, in der das Kind zuletzt da war — bei Anna die zweite',
  annaZeile.unitId === G2 && ab.body.gruppen[G2] === 'Aktengruppe Zwei' && ab.body.zeilen.find(z => z.id === emma).unitId === G1
    && ab.body.gruppen[G1] === 'Aktengruppe Eins')
check('Was die Liste nicht wissen kann, sagt sie: neun Kinder waren da, für zwei sind keine Zeiten eingetragen (Ben, Finn — nicht Ole, bei dem es nur ein Tag war), an einem Tag fehlt die Gehzeit',
  ab.body.kinderAnwesend === 9 && ab.body.kinderOhneZeiten === 2 && ab.body.tageOhneGehzeit === 1,
  `${ab.body.kinderAnwesend} / ${ab.body.kinderOhneZeiten} / ${ab.body.tageOhneGehzeit}`)
check('Kein Kind aus Haus zwei steht in der Liste von Haus eins — und in der von Haus zwei steht nur Ida, mit zwei Stunden',
  !ab.body.zeilen.some(z => z.id === ida)
    && (r = await abgleich(traeger, H2, VM)).status === 200 && r.body.zeilen.map(z => `${z.id} ${z.abgleich.mehr}`).join() === `${ida} 120`
    && r.body.kinderAnwesend === 1 && r.body.gruppen[GX] === 'Aktengruppe Haus Zwei')
r = await abgleich(traeger, H1)
check('Ohne Monat kommt der laufende — bis heute; David ist heute da und steht (ohne Gehzeit) in den Zahlen, nicht in der Liste',
  r.status === 200 && r.body.monat === MONAT && r.body.bis === heute && r.body.kinderAnwesend === 1 && r.body.tageOhneGehzeit === 1
    && r.body.zeilen.length === 0)
r = await abgleich(traeger, H1, VVM)
check('Im Monat davor war nur Finn da, vier Stunden, ohne dass Zeiten eingetragen waren: eine leere Liste, ein Kind ohne Zeiten',
  r.status === 200 && r.body.zeilen.length === 0 && r.body.kinderAnwesend === 1 && r.body.kinderOhneZeiten === 1)
// Die Gegenprobe zur Geschichte: Ohne die abgelegte Fassung wäre Annas erster Tag drei Stunden zu lang.
const gesichert = await staende(anna)
await prisma.kindBetreuungsstand.deleteMany({ where: { kindId: anna } })
r = await abgleich(traeger, H1, VM)
check('GEGENPROBE: Ohne die abgelegte Fassung rechnete der Abgleich Annas Tage vor der Änderung mit den Zeiten von heute — und käme auf mehr',
  r.body.zeilen.find(z => z.id === anna).abgleich.mehr > 370 && r.body.zeilen.find(z => z.id === anna).abgleich.tageUeberschritten > 3,
  `+${r.body.zeilen.find(z => z.id === anna).abgleich.mehr}`)
for (const st of gesichert) {
  await prisma.kindBetreuungsstand.create({ data: { id: st.id, kindId: st.kindId, customerId: st.customerId, gueltigBis: st.gueltigBis, zeiten: st.zeiten, abgelegtVon: st.abgelegtVon } })
}
check('… und mit ihr stimmt es wieder', (await abgleich(traeger, H1, VM)).body.zeilen.find(z => z.id === anna).abgleich.mehr === 370)

// ══ 5. Wer was darf ════════════════════════════════════════════════════════
console.log('\n=== 5. Wer was darf ===')
vorher = await prisma.kitaZugriff.count({ where: { art: { in: ['verlauf', 'abgleich'] } } })
check('Ohne Anmeldung: 401 für beide',
  (await fetch(`${BASIS}/api/kita/kinder/${anna}/verlauf`)).status === 401 && (await fetch(`${BASIS}/api/kita/abgleich`)).status === 401)
check('Eine Fachkraft bekommt weder den Verlauf eines Kindes noch den Abgleich des Hauses (403)',
  (await verlauf(f1, anna, VM)).status === 403 && (await abgleich(f1, H1, VM)).status === 403)
check('Eltern auch nicht (403)',
  (await verlauf(eltern, anna, VM)).status === 403 && (await abgleich(eltern, H1, VM)).status === 403)
check('Die Leitung eines fremden Trägers: Das Kind gibt es für sie nicht (404), das Haus auch nicht (404)',
  (await verlauf(fremd, anna, VM)).status === 404 && (await abgleich(fremd, H1, VM)).status === 404)
check('Die Leitung von Haus eins: das Kind aus Haus zwei gibt es für sie nicht (404), dessen Abgleich auch nicht (404)',
  (await verlauf(leitung, ida, VM)).status === 404 && (await abgleich(leitung, H2, VM)).status === 404)
check('Abgewiesenes steht nicht im Zugriffsprotokoll',
  await prisma.kitaZugriff.count({ where: { art: { in: ['verlauf', 'abgleich'] } } }) === vorher)
r = await abgleich(leitung, null, VM)
check('Die Leitung von Haus eins bekommt ohne Angabe ihr Haus — und nur dieses zur Auswahl; die Liste ist die des Trägers',
  r.status === 200 && r.body.locationId === H1 && r.body.standorte.map(o => o.id).join() === H1
    && r.body.zeilen.map(z => z.id).join() === ab.body.zeilen.map(z => z.id).join()
    && await zugriffe(uLeitung.id, 'abgleich') === 1)
check('… und den Verlauf eines Kindes ihres Hauses — mit ihrem Eintrag im Protokoll',
  (r = await verlauf(leitung, anna, VM)).status === 200 && kanon(r.body.summe) === kanon(v.body.summe)
    && await zugriffe(uLeitung.id, 'verlauf', { kindId: anna }) === 1)
/*
 * Auch was die Schnittstelle SELBST abweist (400, 409), steht nicht im Protokoll: Festgehalten wird ein Blick in
 * die Daten, kein Versuch. Die erste Fassung dieser Prüfung zählte das Protokoll nur nach 401, 403 und 404 —
 * die weist schon das Tor ab, bevor die Schnittstelle überhaupt läuft. Eine Gegenprobe („der Abruf wird
 * festgehalten, bevor er geprüft ist") blieb deshalb unentdeckt.
 */
const protokolliert = () => prisma.kitaZugriff.count({ where: { art: { in: ['verlauf', 'abgleich'] } } })
vorher = await protokolliert()
check('Ein Monat, der noch nicht begonnen hat, und einer, der keiner ist: 400 — für beide Seiten',
  (await verlauf(traeger, anna, monatPlus(MONAT, 1))).status === 400 && (await verlauf(traeger, anna, '2026-13')).status === 400
    && (await verlauf(traeger, anna, 'november')).status === 400
    && (await abgleich(traeger, H1, monatPlus(MONAT, 1))).status === 400 && (await abgleich(traeger, H1, '2026-00')).status === 400)
check('… und keiner dieser fünf Versuche steht im Zugriffsprotokoll', await protokolliert() === vorher, `${await protokolliert() - vorher} Einträge`)
check('Ein Kind, das es nicht gibt: 404', (await verlauf(traeger, 'gibt-es-nicht', VM)).status === 404)

// ══ 6. Wie weit zurück ═════════════════════════════════════════════════════
console.log('\n=== 6. Wie weit zurück ===')
const alma = await kind('Alma', 'Altbestand', H1, G1, { ab: `${JAHR - 8}-01-01` })
await prisma.kindBetreuungszeit.createMany({ data: SECHS.map(z => ({ kindId: alma, ...z })) })
await war(alma, G1, FRUEHESTENS, '08:00', '16:00')
check('Der erste Monat nach dem Stichtag lässt sich aufschlagen — mit dem Aufenthalt vom ersten Tag',
  (r = await verlauf(traeger, alma, FRUEHESTENS.slice(0, 7))).status === 200 && r.body.von === FRUEHESTENS
    && tagVon(r, FRUEHESTENS).stand === 'anwesend' && r.body.ersterMonat === FRUEHESTENS.slice(0, 7))
vorher = await protokolliert()
check('Der Monat davor nicht: 409 mit dem Grund „nur Zahlen" — statt eines Monats voller „nicht da"',
  (r = await verlauf(traeger, alma, STICHTAG.slice(0, 7))).status === 409 && r.body.grund === 'nur_zahlen' && r.body.fruehestens === FRUEHESTENS
    && (r = await abgleich(traeger, H1, STICHTAG.slice(0, 7))).status === 409 && r.body.grund === 'nur_zahlen')
check('… und der abgewiesene Blick hinter den Stichtag steht nicht im Zugriffsprotokoll', await protokolliert() === vorher, `${await protokolliert() - vorher} Einträge`)
// Der erste Tag nach dem Stichtag ist ein 1. Januar. Fällt er auf einen Werktag, sind sechs Stunden vereinbart
// (zwei darüber) — am Wochenende nichts (alle acht darüber).
const ALMA_MEHR = wochentag(FRUEHESTENS) <= 5 ? 120 : 480
check(`… und der Abgleich des ersten Monats nennt Alma: ${ALMA_MEHR / 60} Stunden über dem, was für den Tag vereinbart war`,
  (r = await abgleich(traeger, H1, FRUEHESTENS.slice(0, 7))).status === 200
    && r.body.zeilen.map(z => `${z.id} ${z.abgleich.mehr}`).join() === `${alma} ${ALMA_MEHR}`,
  r.body.zeilen?.map(z => `${z.vorname} ${z.abgleich.mehr}`).join())
await prisma.orgSettings.updateMany({ where: { customerId: A }, data: { kitaAufbewahrungJahre: 7 } })
check('GEGENPROBE: Bewahrt der Träger sieben Jahre auf, reicht der Verlauf zwei Jahre weiter zurück',
  (r = await verlauf(traeger, alma, STICHTAG.slice(0, 7))).status === 200 && r.body.fruehestens === `${JAHR - 7}-01-01`)
await prisma.orgSettings.updateMany({ where: { customerId: A }, data: { kitaAufbewahrungJahre: 5 } })

// ══ 7. Was geht, wenn es Zeit ist ══════════════════════════════════════════
console.log('\n=== 7. Was geht, wenn es Zeit ist ===')
const ablegen = (kindId, gueltigBis) => prisma.kindBetreuungsstand.create({
  data: { kindId, customerId: A, gueltigBis, zeiten: V1, abgelegtVon: 'ai-pruefung' },
})
const alt = await ablegen(alma, STICHTAG)          // galt nur für Tage, deren Anwesenheit keine Namen mehr hat
const jung = await ablegen(alma, FRUEHESTENS)      // reicht in die Zeit, die noch dasteht
// Ein Kind, dessen Betreuung lange vorbei ist und von dem nichts Namentliches mehr aufzubewahren ist.
const gegangen = await kind('Gerd', 'Gegangen', H1, G1, { ab: `${JAHR - 9}-01-01`, bis: `${JAHR - 8}-07-31` })
// Seine Fassung reicht (der Form nach) über den Stichtag hinaus: Schritt 1c lässt sie stehen — sie geht nur, weil das Kind geht.
const mitKind = await ablegen(gegangen, FRUEHESTENS)
const fassungenVorher = await prisma.kindBetreuungsstand.count({ where: { customerId: A } })
r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
check('Der tägliche Lauf löscht die Fassung, die nur bis zum Stichtag galt — und meldet genau eine',
  r.status === 200 && await prisma.kindBetreuungsstand.findUnique({ where: { id: alt.id } }) === null
    && r.body.bericht?.betreuungsstaendeGeloescht === 1, `HTTP ${r.status} ${JSON.stringify(r.body.bericht ?? {})}`)
check('GEGENPROBE: Die Fassung, die bis zum ersten Tag danach galt, bleibt — wie die aller anderen Kinder dieser Prüfung',
  await prisma.kindBetreuungsstand.findUnique({ where: { id: jung.id } }) !== null
    && (await staende(anna)).length === 1 && (await staende(ole)).length === 1)
check('Geht ein Kind, gehen seine Fassungen mit: Gerd ist gelöscht (genau ein Kind), und von seinen Betreuungszeiten ist nichts übrig',
  r.body.bericht?.kinderGeloescht === 1 && await prisma.kind.findUnique({ where: { id: gegangen } }) === null
    && await prisma.kindBetreuungsstand.findUnique({ where: { id: mitKind.id } }) === null
    && await prisma.kindBetreuungsstand.count({ where: { kindId: gegangen } }) === 0)
check('… und sonst ist keine Fassung verschwunden',
  await prisma.kindBetreuungsstand.count({ where: { customerId: A } }) === fassungenVorher - 2,
  `${fassungenVorher} → ${await prisma.kindBetreuungsstand.count({ where: { customerId: A } })}`)
// Ein irrtümlich angelegtes Kind restlos entfernen.
const irrtum = await kind('Ina', 'Irrtum', H1, G1)
await aendere(traeger, irrtum, { zeiten: SECHS })
await aendere(traeger, irrtum, { zeiten: V1, zeitenAb: tagPlus(heute, -3) })
check('Ein irrtümlich angelegtes Kind hat eine frühere Fassung …', (await staende(irrtum)).length === 1)
r = await sende(traeger, `/api/kita/kinder/${irrtum}`, 'DELETE', {})
check('… und nach dem Entfernen ist auch sie weg',
  r.status === 200 && await prisma.kind.findUnique({ where: { id: irrtum } }) === null && (await staende(irrtum)).length === 0)

// ══ 8. Die Auskunft in Worten ══════════════════════════════════════════════
console.log('\n=== 8. Die Auskunft in Worten ===')
// Damit in JEDEM Abschnitt etwas steht: ein Nachtrag, eine Meldung „nicht erschienen" mit Antwort, ein Zugriff mit bekanntem Zeitpunkt.
r = await sende(traeger, '/api/kita/aufenthalt/nachtrag', 'POST', { kindId: anna, tag: a4, kommen: '08:00', gehen: '12:00', grund: 'Für die Auskunft nachgetragen' })
const MITTAG = new Date(`${heute}T11:00:00Z`)
await prisma.kindMeldung.create({
  data: { kindId: anna, customerId: A, datum: tagPlus(heute, -1), art: 'nicht_erschienen', elternBenachrichtigtAm: MITTAG, antwort: 'spaeter', antwortAm: MITTAG },
})
await prisma.kitaZugriff.create({ data: { customerId: A, userId: uTraeger.id, art: 'verlauf', kindId: anna, am: MITTAG } })
const auskunft = await hole(traeger, `/api/kita/kinder/${anna}/auskunft`)
const bloecke = Object.fromEntries((auskunft.body.bloecke ?? []).map(b => [b.id, b]))
check('Der Nachtrag ist angelegt, und die Auskunft hat sechs Abschnitte, in jedem steht etwas',
  r.status === 201 && auskunft.status === 200
    && ['stammdaten', 'kontakte', 'anwesenheit', 'abmeldungen', 'zugriffe', 'meldungen'].every(id => bloecke[id]?.anzahl >= 1)
    && Object.keys(bloecke).length === 6, `HTTP ${auskunft.status}: ${Object.keys(bloecke).join()}`)
/*
 * Die Felder, die die Auskunft liefert — festgehalten. Kommt eines dazu, fällt es HIER auf: Es braucht dann
 * einen Namen in `src/lib/kita/auskunftsworte.ts` und einen Eintrag in `kita-auskunftsworte.test.ts`.
 */
const FELDER = {
  stammdaten: ['vorname', 'nachname', 'geburtsdatum', 'betreuungVon', 'betreuungBis', 'hinweis', 'angelegtAm',
    'gruppe', 'von', 'bis', 'wochentag', 'gueltigBis', 'betreuungszeiten'],
  kontakte: ['name', 'verhaeltnis', 'telefon', 'sorgeberechtigt', 'abholberechtigt', 'notfallkontakt', 'abholenVon', 'abholenBis',
    'status', 'eingetragenAm', 'bestaetigtAm', 'widerrufenAm', 'elternzugang'],
  anwesenheit: ['datum', 'gruppe', 'kommen', 'erfasstDurch', 'bestaetigt', 'bestaetigtAm', 'gehen', 'gehenErfasstDurch',
    'abholungGemeldetUm', 'abgeholtVon'],
  abmeldungen: ['von', 'bis', 'grund', 'gemeldetAm'],
  zugriffe: ['art', 'am'],
  meldungen: ['datum', 'art', 'createdAt', 'elternBenachrichtigtAm', 'antwort', 'antwortAm'],
}
const geliefert = id => Array.from(new Set((bloecke[id]?.daten ?? []).flatMap(z => Object.keys(z)))).sort().join()
const anders = Object.keys(FELDER).filter(id => geliefert(id) !== [...FELDER[id]].sort().join())
check('Die Auskunft liefert GENAU die Felder, für die es Namen gibt — ein neues Feld fällt hier auf, nicht erst den Eltern',
  anders.length === 0, anders.map(id => `${id}: ${geliefert(id)}`).join(' · '))
const worte = Object.values(bloecke).flatMap(b => (b.zeilen ?? []).flat().map(f => ({ ...f, block: b.id })))
check('Zu jeder Zeile der Rohdaten gibt es dieselbe Zeile in Worten — gleich viele, mit gleich vielen Feldern',
  Object.values(bloecke).every(b => b.zeilen?.length === b.daten.length && b.zeilen.every((z, i) => z.length === Object.keys(b.daten[i]).length))
    && worte.length > 60, `${worte.length} Felder`)
const kennwort = t => /^[a-zäöü]/.test(t) || /[a-zäöü][A-ZÄÖÜ]/.test(t) || t.includes('_')
check('Kein Feldname sieht aus wie ein Feld der Datenbank — jeder beginnt groß, keiner hat einen Höcker oder einen Unterstrich',
  worte.every(f => !kennwort(f.name)), Array.from(new Set(worte.filter(f => kennwort(f.name)).map(f => `${f.block}.${f.name}`))).join())
const ROH = ['fachkraft', 'eltern', 'tuer', 'nachtrag', 'chip', 'kontakte', 'verlauf', 'auskunft', 'notausgang', 'liste',
  'nicht_erschienen', 'spaeter', 'bestaetigt', 'gemeldet', 'true', 'false', 'null']
check('Kein Wert ist ein Kennwort aus der Datenbank, und kein Zeitpunkt steht in der Schreibweise des Rechners da',
  worte.every(f => !ROH.includes(f.wert) && !/^\d{4}-\d{2}-\d{2}/.test(f.wert) && !f.wert.includes('GMT')),
  Array.from(new Set(worte.filter(f => ROH.includes(f.wert) || /^\d{4}-\d{2}-\d{2}/.test(f.wert)).map(f => `${f.block}.${f.name}=${f.wert}`))).join())
check('GEGENPROBE: In den Rohdaten daneben stehen die Kennwörter — die Probe sucht nach dem Richtigen',
  bloecke.zugriffe.daten.some(z => z.art === 'verlauf') && bloecke.anwesenheit.daten.some(z => z.erfasstDurch === 'nachtrag')
    && bloecke.meldungen.daten.some(z => z.art === 'nicht_erschienen' && z.antwort === 'spaeter')
    && bloecke.kontakte.daten.some(z => z.status === 'bestaetigt'))
const hat = (block, name, wert) => bloecke[block].zeilen.some(z => z.some(f => f.name === name && f.wert === wert))
check('Der Zugriff auf den Verlauf steht in Worten da — und unter „Was geschah", nicht unter „Art"',
  hat('zugriffe', 'Was geschah', 'Die Anwesenheit Ihres Kindes wurde Tag für Tag angesehen')
    && hat('zugriffe', 'Was geschah', 'Die Akte oder die Kontakte Ihres Kindes wurden geöffnet')
    && !bloecke.zugriffe.zeilen.flat().some(f => f.name === 'Art'))
check('Die Meldung „nicht erschienen" und die Antwort der Eltern stehen in Worten da',
  hat('meldungen', 'Meldung', 'Das Kind war zur erwarteten Zeit nicht da') && hat('meldungen', 'Antwort der Eltern', 'Das Kind kommt später'))
check('Wer gebucht hat, steht in Worten da: die Einrichtung, die Eltern, der Nachtrag',
  hat('anwesenheit', 'Erfasst durch', 'die Einrichtung') && hat('anwesenheit', 'Erfasst durch', 'Eltern')
    && hat('anwesenheit', 'Erfasst durch', 'die Einrichtung, nachgetragen') && hat('anwesenheit', 'Von der Einrichtung bestätigt', 'nein'))
check('Die frühere Fassung der Betreuungszeiten steht bei den Stammdaten: bis wann sie galt und was vereinbart war',
  hat('stammdaten', 'Galt bis', deutsch(tagPlus(WECHSEL, -1)))
    && hat('stammdaten', 'Betreuungszeiten', 'Montag 08:00–16:00, Dienstag 08:00–16:00, Mittwoch 08:00–16:00, Donnerstag 08:00–16:00, Freitag 08:00–16:00'))
// Der Zeitpunkt in der Uhr des Betriebs — mit einem anderen Werkzeug gerechnet als im Programm.
const teile = Object.fromEntries(new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}).formatToParts(MITTAG).map(p => [p.type, p.value]))
const MITTAG_TEXT = `${teile.day}.${teile.month}.${teile.year}, ${teile.hour}:${teile.minute} Uhr`
check(`Ein Zeitpunkt steht mit der Uhr des Betriebs da: ${MITTAG_TEXT} — nicht in der Zeit des Rechners`,
  hat('zugriffe', 'Zeitpunkt', MITTAG_TEXT) && hat('meldungen', 'Geantwortet am', MITTAG_TEXT) && hat('meldungen', 'Eltern benachrichtigt am', MITTAG_TEXT))
check('Wer die Daten geöffnet hat, steht nicht in der Auskunft — nur dass und wann',
  !JSON.stringify(auskunft.body).includes(uTraeger.id) && !JSON.stringify(auskunft.body).includes('gf@kita-regenbogen.de'))

// ══ 9. Edition aus ═════════════════════════════════════════════════════════
console.log('\n=== 9. Edition aus ===')
await schalte(A, false)
check('Edition aus: Verlauf, Abgleich und das Ändern der Zeiten antworten 403 — und nichts ist geschrieben',
  (await verlauf(traeger, anna, VM)).status === 403 && (await abgleich(traeger, H1, VM)).status === 403
    && (await aendere(traeger, anna, { zeiten: SECHS })).status === 403 && (await staende(anna)).length === 1)

// ══ Endzustand ═════════════════════════════════════════════════════════════
console.log('\n=== Endzustand ===')
await endzustand()
check('Endzustand: Edition aus, kein Haus, keine Gruppe, kein Kind, keine Fassung, kein Konto dieser Prüfung',
  (await prisma.customer.findMany({ where: { id: { in: [A, C] } } })).every(k => !k.kitaEdition)
    && await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0
    && await prisma.planningUnit.count({ where: { id: { in: GRUPPEN } } }) === 0
    && await prisma.kind.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kindAufenthalt.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kindBetreuungsstand.count({ where: { OR: [{ abgelegtVon: 'ai-pruefung' }, { abgelegtVon: uTraeger.id, kindId: { in: [anna, ole, david, zora, alma] } }] } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)
check('Endzustand: Die Aufbewahrungsfrist des Trägers steht wie vorher',
  ((await prisma.orgSettings.findUnique({ where: { customerId: A }, select: { kitaAufbewahrungJahre: true } }))?.kitaAufbewahrungJahre ?? null) === jahreVorher)

const fails = bilanz()
await prisma.$disconnect()
process.exit(fails ? 1 : 0)
