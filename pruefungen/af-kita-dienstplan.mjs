/**
 * §323 Nachweis: Der Dienstplan rechnet mit der Belegung.
 *
 * WAS HIER BEWIESEN WIRD
 * Der Weg von einem abgemeldeten Kind bis in den Dienstplan — durch alle
 * Schichten des Programms, mit dem echten Rechendienst:
 *
 *   Kinder, Betreuungszeiten, Abmeldungen
 *     → Bedarf je Gruppe und Tag (Besetzungsregel des Hauses)
 *       → Regelmodell (`einheiten[].bedarfJeTag`)
 *         → Rechendienst und Regelpaket
 *           → der Plan, und was der Bericht dazu sagt
 *
 * `ae-kita-bedarf` beweist, dass die Zahlen stimmen; die Tests des
 * Rechendienstes (`test_bedarf_je_tag.py`) beweisen, was er mit ihnen tut.
 * Hier geht es um das Dazwischen: dass sie ANKOMMEN — und dass ohne Regel
 * oder ohne Edition nichts ankommt.
 *
 * WO
 * In der Kita Regenbogen (`npm run seed:kita`): acht Gruppen, achtzehn
 * Kräfte, das Regelpaket „Kita – zwei Etagen". Kinder bringt der Testbetrieb
 * keine mit — die legt diese Prüfung an und räumt sie wieder weg. Der Plan
 * selbst wird nur gerechnet, nicht gespeichert.
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand: eigene Kinder, eigene Abmeldungen, die Regel des
 *    Hauses am Anfang und am Ende leer, die Edition am Ende aus.
 * 2. Nichts zählen, was gedeckelt sein kann: Das Regelmodell wird Zahl für
 *    Zahl verglichen. Am PLAN wird nur geprüft, was nicht von der Laune des
 *    Lösers abhängt — siehe unten.
 * 3. Jede Fähigkeit hat ihre Gegenprobe: derselbe Lauf ohne Regel, und
 *    derselbe ohne Edition.
 *
 * WAS AM PLAN GEPRÜFT WIRD — UND WAS NICHT
 * Verlangt die Belegung drei Kräfte in einer Gruppe mit zwei eigenen, gibt es
 * zwei richtige Ausgänge: Der Plan stellt drei hin, oder er kann es nicht und
 * MELDET es, mit der Zahl. Welcher es wird, hängt an achtzehn Menschen und
 * ihren freien Tagen. Geprüft wird deshalb: einer von beiden tritt ein — und
 * ohne Regel keiner.
 *
 * Braucht den Rechendienst (`SOLVER_SERVICE_URL`) und `npm run seed:kita`.
 */
import { PrismaClient, Prisma } from '@prisma/client'
import { pruefer, login, hole, sende } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const ORT = 'demo-standort-kita2'
const NAME = 'Planprüfkind'
const REGEL = { stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 2 }, { bisUnterJahre: null, kinderJeFachkraft: 4 }], mindestens: 1 }

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({ where: { nachname: NAME }, select: { id: true } })).map(k => k.id)
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe',
    'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  // Nur die Besetzungsregel — was das Haus sonst eingestellt hat, bleibt.
  await prisma.kitaStandort.updateMany({ where: { locationId: ORT }, data: { besetzung: Prisma.DbNull } })
}
async function endzustand() {
  await wegraeumen()
  await prisma.customer.updateMany({ where: { id: A }, data: { kitaEdition: false } })
}
for (const ereignis of ['uncaughtException', 'unhandledRejection']) {
  process.on(ereignis, async fehler => {
    console.error('✗ Die Prüfung ist abgebrochen:', fehler)
    await endzustand().catch(e => console.error('Aufräumen nach dem Abbruch gescheitert:', e))
    process.exit(1)
  })
}
await wegraeumen()

const okun = await login('okun@okun.de')
const leitung = await login('leitung@kita-regenbogen.de')
const traeger = await login('gf@kita-regenbogen.de')
const schalte = aktiv => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId: A, aktiv })
await schalte(true)

const einheiten = (await hole(leitung, `/api/planning-units?locationId=${ORT}`)).body.units ?? []
const gruppe = name => einheiten.find(u => u.name === name && u.type === 'gruppe')
const G5 = gruppe('Gruppe 5'), G7 = gruppe('Gruppe 7'), G2 = gruppe('Gruppe 2')
if (!G5 || !G7 || !G2) {
  console.error('Der Demo-Mandant fehlt. Bitte zuerst: npm run seed:kita')
  await endzustand()
  process.exit(1)
}

// ── Die Woche: die fünfte nach dieser, ohne Feiertag (eigene Rechnung) ─────
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const wochentag = tag => { const n = new Date(`${tag}T00:00:00Z`).getUTCDay(); return n === 0 ? 7 : n }
const de = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`
function ostern(jahr) {
  const a = jahr % 19, b = Math.floor(jahr / 100), c = jahr % 100
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1
  return `${jahr}-${String(monat).padStart(2, '0')}-${String(tag).padStart(2, '0')}`
}
const istFeiertag = tag => {
  const jahr = Number(tag.slice(0, 4)), o = ostern(jahr)
  return [`${jahr}-01-01`, `${jahr}-03-08`, `${jahr}-05-01`, `${jahr}-10-03`, `${jahr}-12-25`, `${jahr}-12-26`,
    tagPlus(o, -2), tagPlus(o, 1), tagPlus(o, 39), tagPlus(o, 50)].includes(tag)
}
const heute = (await hole(leitung, '/api/kita/uebersicht')).body.tag
let MO = tagPlus(heute, 1 - wochentag(heute) + 35)
while (Array.from({ length: 7 }, (_, i) => tagPlus(MO, i)).some(istFeiertag)) MO = tagPlus(MO, 7)
const [DI, MI, DO, FR] = [1, 2, 3, 4].map(n => tagPlus(MO, n))

// ── Die Kinder ─────────────────────────────────────────────────────────────
//
// Regel: unter 3 Jahren zwei Kinder je Fachkraft, darüber vier, mindestens
// eine. Alle Kinder sind vier Jahre alt (ein Viertel je Kind) und haben keine
// Betreuungszeit eingetragen — sie zählen montags bis freitags den ganzen Tag.
//
//   Gruppe 5   neun Kinder        2,25 → 3   ·  am MI sind fünf abgemeldet: vier Kinder, 1,0 → 1
//   Gruppe 7   zwei Kinder        0,5  → 1   ·  am DO sind beide abgemeldet: 0
//   Gruppe 2   keine Kinder       — bekommt keinen Bedarf und behält, was das Paket verlangt
const geboren = `${Number(MO.slice(0, 4)) - 5}${tagPlus(MO, 100).slice(4)}`   // am Montag vier Jahre alt
const kind = async (nummer, unitId) => {
  const k = await prisma.kind.create({
    data: { customerId: A, locationId: ORT, vorname: `Plankind${nummer}`, nachname: NAME, betreuungVon: tagPlus(MO, -200), geburtsdatum: geboren },
  })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: tagPlus(MO, -200) } })
  return k
}
const inFuenf = [], inSieben = []
for (let i = 1; i <= 9; i++) inFuenf.push(await kind(i, G5.id))
for (let i = 10; i <= 11; i++) inSieben.push(await kind(i, G7.id))
const abmelden = (k, tag) => prisma.kindAbwesenheit.create({ data: { kindId: k.id, customerId: A, von: tag, bis: tag, gemeldetVon: 'af-pruefung' } })
for (const k of inFuenf.slice(0, 5)) await abmelden(k, MI)
for (const k of inSieben) await abmelden(k, DO)
console.log(`Ausgangszustand: Edition an, elf eigene Kinder in zwei Gruppen, geplant wird die Woche ab ${de(MO)}\n`)

async function planen() {
  const r = await sende(leitung, '/api/ai/solve-schedule', 'POST', { locationId: ORT, von: MO, bis: FR })
  const lauf = r.body?.sessionId ? await prisma.planningSession.findUnique({ where: { id: r.body.sessionId } }) : null
  const modell = lauf?.ruleModelSnap?.einheiten ?? []
  return {
    status: r.status, fehler: r.body?.error,
    bedarf: unit => modell.find(e => e.id === unit.id)?.bedarfJeTag,
    mitBedarf: modell.filter(e => e.bedarfJeTag !== undefined).map(e => e.name),
    gruppen: modell.filter(e => e.typ === 'gruppe').length,
    inGruppe: (unit, tag) => Object.values(r.body?.week ?? {}).filter(tage => tage?.[tag]?.shiftId && tage[tag].gruppe === unit.id).length,
    verletzungen: (r.body?.bewertung?.verletzungen ?? []).map(v => v.beschreibung ?? ''),
    protokoll: lauf?.finalPlan?.regelpaket?.regeln ?? [],
  }
}
const zuWenig = (lauf, name, tag) => lauf.verletzungen.filter(v => v.includes(name) && v.includes(tag) && /weniger als \d+ Kräften|unbesetzt/.test(v))

// ══ 1. Ohne Regel ══════════════════════════════════════════════════════════
console.log('=== 1. Ohne Besetzungsregel: Der Rechendienst bekommt, was er immer bekam ===')
const ohne = await planen()
check('Der Plan lässt sich rechnen (der Rechendienst läuft)', ohne.status === 200 && ohne.gruppen === 8,
  `HTTP ${ohne.status} ${ohne.fehler ?? ''} · ${ohne.gruppen} Gruppen im Regelmodell`)
check('Die Edition ist an und die Kinder sind da — aber ohne Regel trägt KEINE Gruppe einen Bedarf je Tag',
  ohne.mitBedarf.length === 0, ohne.mitBedarf.join(', ') || 'keine')
check('… und im Bericht steht nichts von der Belegung',
  !ohne.protokoll.some(z => /Belegung|kein Kind/.test(z)))
const ohneAmMontag = ohne.inGruppe(G5, MO)

// ══ 2. Mit Regel ═══════════════════════════════════════════════════════════
console.log('\n=== 2. Mit Besetzungsregel: Der Bedarf kommt im Regelmodell an ===')
let r = await sende(traeger, '/api/kita/besetzung', 'PUT', { locationId: ORT, regel: REGEL })
check('Die Träger-Ebene stellt die Regel für das Haus', r.status === 200, `HTTP ${r.status}`)
const mit = await planen()
check('Der Plan lässt sich rechnen', mit.status === 200, `HTTP ${mit.status} ${mit.fehler ?? ''}`)
check('Gruppe 5: neun Kinder brauchen drei — am Mittwoch, mit fünf Abmeldungen, eine',
  JSON.stringify(mit.bedarf(G5)) === JSON.stringify({ [MO]: 3, [DI]: 3, [MI]: 1, [DO]: 3, [FR]: 3 }), JSON.stringify(mit.bedarf(G5)))
check('Gruppe 7: zwei Kinder brauchen eine — am Donnerstag, beide abgemeldet, niemanden (0, nicht „nichts gerechnet")',
  JSON.stringify(mit.bedarf(G7)) === JSON.stringify({ [MO]: 1, [DI]: 1, [MI]: 1, [DO]: 0, [FR]: 1 }), JSON.stringify(mit.bedarf(G7)))
check('Die sechs Gruppen ohne Kinder tragen KEINEN Bedarf — sie behalten, was das Regelpaket verlangt',
  mit.mitBedarf.sort().join() === 'Gruppe 5,Gruppe 7' && mit.bedarf(G2) === undefined, mit.mitBedarf.join(', '))

console.log('\n=== 3. … und im Plan ===')
const mitAmMontag = mit.inGruppe(G5, MO)
const gemeldet = zuWenig(mit, 'Gruppe 5', MO)
check('Gruppe 5 am Montag: Der Plan stellt drei hin — oder er meldet, dass er es nicht kann, mit der Zahl aus der Belegung',
  mitAmMontag >= 3 || gemeldet.some(v => /weniger als 3 Kräften besetzt \(so viele verlangt die Belegung\)/.test(v)),
  `${mitAmMontag} eingeteilt · ${gemeldet[0] ?? 'keine Meldung'}`)
check('GEGENPROBE: Ohne Regel standen dort weniger als drei, und niemand hat eine Lücke gemeldet',
  ohneAmMontag < 3 && zuWenig(ohne, 'Gruppe 5', MO).length === 0, `${ohneAmMontag} eingeteilt`)
check('Gruppe 5 am Mittwoch: Mit den Abmeldungen genügt eine Kraft — eine Besetzung unter drei wird NICHT gemeldet',
  !zuWenig(mit, 'Gruppe 5', MI).some(v => /weniger als \d+ Kräften/.test(v)), zuWenig(mit, 'Gruppe 5', MI)[0] ?? 'keine Meldung')
check('Gruppe 7 am Donnerstag: Es wird kein Kind erwartet — das steht im Bericht, und eine leere Gruppe ist keine Verletzung',
  mit.protokoll.some(z => z.includes('Gruppe 7') && z.includes(DO) && /kein Kind/.test(z)) && zuWenig(mit, 'Gruppe 7', DO).length === 0,
  mit.protokoll.find(z => /kein Kind/.test(z)) ?? 'steht nicht im Bericht')
check('GEGENPROBE: Am Mittwoch wird in Gruppe 7 jemand erwartet — dort steht wie immer jemand',
  mit.inGruppe(G7, MI) >= 1 && !mit.protokoll.some(z => z.includes('Gruppe 7') && z.includes(MI) && /kein Kind/.test(z)), `${mit.inGruppe(G7, MI)} eingeteilt`)
check('Der Bericht sagt, WOHER die Zahlen kommen: für zwei Gruppen aus der Belegung',
  mit.protokoll.some(z => /Für 2 Gruppen kommt der Bedarf je Tag aus der\s+Belegung/.test(z)),
  mit.protokoll.find(z => /Belegung/.test(z)) ?? 'steht nicht im Bericht')

// ══ 4. Ohne Edition ════════════════════════════════════════════════════════
console.log('\n=== 4. Ohne Edition: Die Regel liegt noch da — geplant wird nicht mehr nach ihr ===')
await schalte(false)
const aus = await planen()
check('Edition aus, Regel und Kinder unverändert in der Datenbank: Keine Gruppe trägt mehr einen Bedarf je Tag',
  aus.status === 200 && aus.mitBedarf.length === 0
    && (await prisma.kitaStandort.findUnique({ where: { locationId: ORT } }))?.besetzung?.stufen?.length === 2
    && await prisma.kind.count({ where: { nachname: NAME } }) === 11,
  `HTTP ${aus.status} · ${aus.mitBedarf.join(', ') || 'keine'}`)

// ══ Aufräumen ══════════════════════════════════════════════════════════════
await endzustand()
check('Am Ende ist die Edition aus, die Regel des Hauses wieder leer und kein Kind dieser Prüfung mehr da',
  (await prisma.customer.findUnique({ where: { id: A } })).kitaEdition === false
    && ((await prisma.kitaStandort.findUnique({ where: { locationId: ORT } }))?.besetzung ?? null) === null
    && await prisma.kind.count({ where: { nachname: NAME } }) === 0)

await prisma.$disconnect()
process.exit(bilanz() > 0 ? 1 : 0)
