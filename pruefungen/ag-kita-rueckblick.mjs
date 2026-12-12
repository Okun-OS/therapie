/**
 * §324/§325 Nachweis: die Kita-Edition, Stufe 5 — die Besetzung im Rückblick,
 * und dass ihre Zahlen bleiben.
 *
 * WAS HIER BEWIESEN WIRD
 * „An welchen Tagen waren so viele Fachkräfte da, wie die Kinder gebraucht
 * haben?" — und dass beide Seiten der Antwort das sind, was WAR:
 *
 *   • Kinder: die BESTÄTIGTEN Aufenthalte, mit Kommen und Gehen. Wer mittags
 *     geht und wiederkommt, ist ein Kind; was die Gruppe nicht bestätigt hat,
 *     zählt nicht; ohne Gehzeit zählt ein Kind bis zum spätesten Gehen.
 *   • Fachkräfte: wer EINGESTEMPELT war — nicht, wer im Dienstplan stand. Die
 *     Gruppe kommt aus dem Dienstplan des Tages, sonst aus der Stammgruppe.
 *   • Ohne Ausstempeln zählt jemand bis zum geplanten Dienstende; ohne Plan
 *     gar nicht.
 *   • KEIN URTEIL, wo es nichts zu vergleichen gibt: für einen Tag, an dem
 *     im ganzen Haus niemand gestempelt hat — und für einen, an dem für kein
 *     Kind eine Gehzeit eingetragen ist. Mit dem Grund.
 *   • Was sich nicht mehr rechnen lässt, steht als Zahl dabei statt zu
 *     fehlen: Tage einer gelöschten Gruppe, Tage jenseits der
 *     Aufbewahrungsfrist.
 *   • Der laufende Tag ist nicht dabei — der von gestern schon.
 *
 * UND DASS DIE ZAHLEN BLEIBEN (§325)
 *   • Der laufende und der vergangene Monat werden gerechnet; alles davor ist
 *     FESTGESCHRIEBEN und ändert sich nicht mehr — gleich, was danach an
 *     Zeitbuchungen oder Aufenthalten gelöscht, nachgetragen oder an der
 *     Regel geändert wird.
 *   • Bevor die Zeitbuchungen eines ausgeschiedenen Beschäftigten gesperrt
 *     werden, stehen seine Tage fest. Wer gesperrt ist, zählt in dem, was
 *     noch gerechnet wird, nicht mehr.
 *   • Der tägliche Lauf schreibt fest, BEVOR er alte Aufenthalte ausdünnt —
 *     auch in einem Haus, in dem nie jemand den Rückblick geöffnet hat.
 *   • In dem, was festgeschrieben ist, steht kein Mensch.
 *   • Festgeschrieben ist nicht nur das Urteil, sondern auch, woraus es folgt:
 *     je Abschnitt des Tages das Alter der Kinder und die Zahl der Kräfte.
 *     Die Prüfung rechnet daraus selbst nach — mit der Regel von damals kommt
 *     heraus, was dasteht, mit einer anderen etwas anderes.
 *   • Ohne Regel wird nichts gerechnet; was feststeht, wird weiter gezeigt.
 *   • Niemand sieht ein Haus, das nicht seines ist; in keiner Antwort steht
 *     ein Kind oder ein Beschäftigter.
 *
 * DIE ZAHLEN SIND VORGERECHNET — unten steht für jeden Tag, wer da war und
 * was das ergibt.
 *
 * DIE DREI REGELN
 * 1. Eigener Ausgangszustand: drei eigene Häuser mit eigenen Gruppen, Kindern,
 *    Kräften, Schichten, Aufenthalten und Zeitbuchungen. Endzustand: Edition
 *    aus, nichts davon da — auch nicht der Löschbericht des einen Menschen,
 *    den diese Prüfung wirklich durch den Löschlauf schickt.
 * 2. Nichts zählen, was gedeckelt sein kann: genaue Zahlen, genaue Uhrzeiten.
 * 3. Jede Fähigkeit hat ihre Gegenprobe.
 *
 * DAS DATUM
 * Gerechnet wird im VERGANGENEN Monat — er ist abgeschlossen und wird an
 * jedem Tag des laufenden Monats noch GERECHNET. Festgeschrieben ist der Monat
 * DAVOR, ebenfalls an jedem Tag. Nur „gestern ja, heute nein" hängt an heute
 * und fragt den Tag vom Server; die beiden Aufenthalte dazu liegen in einer
 * eigenen Gruppe, damit sie am Ersten eines Monats (dann ist gestern der
 * letzte Tag des vergangenen) keine andere Zahl verschieben.
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { pruefer, login, hole, sende, tageslaufAbwarten } from './helfer.mjs'

const { check, bilanz } = pruefer()
const prisma = new PrismaClient()

const A = 'demo-kunde-kita2'
const A_ORT = 'demo-standort-kita2'
const C = 'seed-kunde-kita'

const H1 = 'ag-pruef-haus-eins'      // hier wird gerechnet
const H2 = 'ag-pruef-haus-zwei'      // ein zweites Haus: mit Regel und Kind, aber OHNE eine einzige Zeitbuchung
const H3 = 'ag-pruef-haus-drei'      // ein drittes: Hier stempelt eine Kraft aus Haus eins — das zählt dort nicht. Und: Den Rückblick dieses Hauses öffnet NIEMAND, bis der tägliche Lauf da war
const HAEUSER = [H1, H2, H3]
const KRIPPE = 'ag-pruef-gruppe-krippe', ELEMENTAR = 'ag-pruef-gruppe-elementar', LEER = 'ag-pruef-gruppe-leer'
const RAND = 'ag-pruef-gruppe-rand'  // nur für „gestern ja, heute nein"
const HORT = 'ag-pruef-gruppe-hort'  // wird am Ende AUFGELÖST — was von ihr feststeht, bleibt unter ihrem Namen stehen
const GX = 'ag-pruef-gruppe-haus-zwei', G3 = 'ag-pruef-gruppe-haus-drei'
const WEG = 'ag-pruef-gruppe-gibt-es-nicht-mehr'   // steht an einem Aufenthalt, ist aber keine Gruppe (mehr)
const NAME_ELEMENTAR = 'Rückblickgruppe Elementar'
const E1 = 'ag-pruef-kraft-eins', E2 = 'ag-pruef-kraft-zwei', E3 = 'ag-pruef-kraft-drei'
const E4 = 'ag-pruef-kraft-vier'     // scheidet aus — ihre Daten gehen durch den wirklichen Löschlauf
const E5 = 'ag-pruef-kraft-fuenf'    // arbeitet im dritten Haus
const KRAEFTE = [E1, E2, E3, E4, E5]
const FRUEH = 'ag-pruef-schicht-frueh', KURZ = 'ag-pruef-schicht-kurz'
const F1 = 'ag-pruef-fachkraft'
const MAIL = { f1: 'ag-f1@pruefung.test', eltern: 'ag-eltern@pruefung.test' }
const NAME = 'Rückblickprüfkind'
const VORNAMEN = ['Mechthild', 'Nepomuk', 'Ottilie', 'Pankraz', 'Quirin', 'Roswitha', 'Sieglinde', 'Traugott', 'Ulrike', 'Volkmar']
const REGEL = { stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 2 }, { bisUnterJahre: null, kinderJeFachkraft: 4 }], mindestens: 1 }
// Eine strengere Regel: unter 3 EIN Kind je Fachkraft. Mit ihr bräuchten zwei Krippenkinder zwei.
const STRENG = { stufen: [{ bisUnterJahre: 3, kinderJeFachkraft: 1 }, { bisUnterJahre: null, kinderJeFachkraft: 4 }], mindestens: 1 }

async function wegraeumen() {
  const ids = (await prisma.kind.findMany({ where: { nachname: NAME }, select: { id: true } })).map(k => k.id)
  for (const modell of ['kindAufenthalt', 'kindAbwesenheit', 'kindKontakt', 'kindGruppe',
    'kindBetreuungszeit', 'kindBetreuungsstand', 'kitaZugriff', 'kindMeldung']) {
    await prisma[modell].deleteMany({ where: { kindId: { in: ids } } })
  }
  await prisma.kind.deleteMany({ where: { id: { in: ids } } })
  // Auch über das Haus: Ein Aufenthalt, dessen Kind es nicht mehr gibt, bliebe sonst liegen.
  await prisma.kindAufenthalt.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.kitaTagesbelegung.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.kitaBesetzungstag.deleteMany({ where: { locationId: { in: HAEUSER } } })
  // Nach dem Löschlauf tragen die Dienste eines Menschen eine Zufallskennung — deshalb auch über das Haus.
  await prisma.timeLog.deleteMany({ where: { OR: [{ employeeId: { in: KRAEFTE } }, { locationId: { in: HAEUSER } }] } })
  await prisma.scheduleEntry.deleteMany({ where: { OR: [{ employeeId: { in: KRAEFTE } }, { locationId: { in: HAEUSER } }] } })
  await prisma.shift.deleteMany({ where: { id: { in: [FRUEH, KURZ] } } })
  await prisma.kitaStandort.deleteMany({ where: { locationId: { in: HAEUSER } } })
  await prisma.planningUnit.deleteMany({ where: { id: { in: [KRIPPE, ELEMENTAR, LEER, RAND, HORT, GX, G3, WEG] } } })
  await prisma.user.deleteMany({ where: { email: { in: Object.values(MAIL) } } })
  // Was der Löschlauf von der ausgeschiedenen Kraft übrig lässt: den Bericht, die Lohnstammdaten, die gesperrte Zeile.
  await prisma.loeschvorgang.deleteMany({ where: { employeeId: { in: KRAEFTE } } })
  await prisma.employeePayrollProfile.deleteMany({ where: { employeeId: { in: KRAEFTE } } })
  await prisma.employee.deleteMany({ where: { id: { in: [...KRAEFTE, F1] } } })
  await prisma.location.deleteMany({ where: { id: { in: HAEUSER } } })
}
/*
 * Der Vermerk „der tägliche Lauf war heute da" bleibt, wie diese Prüfung ihn hinterlässt: auf heute.
 * Zuerst hat sie ihn am Ende ZURÜCKGESTELLT — der Ordnung halber. Damit war der Lauf für die nächste
 * Prüfung wieder fällig, kam dort im Hintergrund mitten in die Einrichtung und räumte ein Kind weg, dessen
 * Aufenthalt gerade angelegt wurde (`tageslaufAbwarten` in `helfer.mjs`). Ein Endzustand, der dem
 * Nachfolger eine Falle stellt, ist keiner.
 */
async function endzustand() {
  await wegraeumen()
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

const hash = await bcrypt.hash('Test1234!', 4)
for (const [id, name] of [[H1, 'Prüfhaus Rückblick'], [H2, 'Prüfhaus Rückblick Zwei'], [H3, 'Prüfhaus Rückblick Drei']]) {
  await prisma.location.create({
    data: { id, customerId: A, name, address: 'Prüfweg 8', city: 'Berlin', state: 'BE', adminId: 'ag-pruefung' },
  })
}
const gruppe = (id, locationId, name, sortOrder) => prisma.planningUnit.create({ data: { id, locationId, name, type: 'gruppe', sortOrder } })
await gruppe(KRIPPE, H1, 'Rückblickgruppe Krippe', 1); await gruppe(ELEMENTAR, H1, NAME_ELEMENTAR, 2); await gruppe(LEER, H1, 'Rückblickgruppe Leer', 3)
await gruppe(RAND, H1, 'Rückblickgruppe Gestern und Heute', 4); await gruppe(HORT, H1, 'Rückblickgruppe Hort', 5)
await gruppe(GX, H2, 'Rückblickgruppe Haus Zwei', 1); await gruppe(G3, H3, 'Rückblickgruppe Haus Drei', 1)
const kraft = (id, name, locationId, stammgruppe) => prisma.employee.create({
  data: { id, name, email: `${id}@pruefung.test`, role: 'Erzieherin', position: 'Erzieherin', weeklyHours: 39, joinedAt: '2024-01-01', locationId, customerId: A, gruppe: stammgruppe },
})
await kraft(E1, 'Rückblick Kraft Eins', H1, KRIPPE)           // Stammgruppe über die Kennung
await kraft(E2, 'Rückblick Kraft Zwei', H1, NAME_ELEMENTAR)   // Stammgruppe über den Namen
await kraft(E3, 'Rückblick Kraft Drei', H1, null)             // ohne Stammgruppe
await kraft(E4, 'Rückblick Kraft Vier', H1, KRIPPE)           // scheidet aus
await kraft(E5, 'Rückblick Kraft Fünf', H3, G3)
await kraft(F1, 'Prüf Fachkraft Rückblick', A_ORT, null)
await prisma.user.create({ data: { email: MAIL.f1, name: 'Prüf Fachkraft Rückblick', role: 'employee', passwordHash: hash, employeeId: F1, locationId: A_ORT, customerId: A } })
await prisma.user.create({ data: { email: MAIL.eltern, name: 'Prüf Eltern Rückblick', role: 'sorgeberechtigt', passwordHash: hash, customerId: A } })
await prisma.shift.create({ data: { id: FRUEH, locationId: H1, name: 'Rückblick Früh', type: 'frueh', startTime: '07:00', endTime: '13:00', color: '#0f766e', bgColor: '#ccfbf1', minStaff: 0 } })
await prisma.shift.create({ data: { id: KURZ, locationId: H1, name: 'Rückblick Kurz', type: 'frueh', startTime: '07:00', endTime: '10:00', color: '#0f766e', bgColor: '#ccfbf1', minStaff: 0 } })

const okun = await login('okun@okun.de')
const leitung = await login('leitung@kita-regenbogen.de')
const traeger = await login('gf@kita-regenbogen.de')
const fremd = await login('leitung@kita-sonnenschein.de')
const f1 = await login(MAIL.f1)
const eltern = await login(MAIL.eltern)
const schalte = (customerId, aktiv) => sende(okun, '/api/okun/kita-edition', 'PATCH', { customerId, aktiv })
for (const kunde of [A, C]) await schalte(kunde, true)
let r

const heute = (await hole(leitung, '/api/kita/uebersicht')).body.tag
check('Ausgangslage: Die Edition ist an, der Server nennt den Tag des Betriebs', /^\d{4}-\d{2}-\d{2}$/.test(heute ?? ''), heute)
check('Ausgangslage: Der tägliche Lauf ist für heute durch — er kommt nicht mitten in die Einrichtung dieser Prüfung (dort liegt gleich ein sieben Jahre alter Aufenthalt)',
  await tageslaufAbwarten(prisma, A, heute))
const tagPlus = (tag, n) => new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const de = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`
// Der vergangene Monat: der Monat des Tages vor dem Ersten dieses Monats.
const M = tagPlus(`${heute.slice(0, 7)}-01`, -1).slice(0, 7)
const M2 = tagPlus(`${M}-01`, -1).slice(0, 7)   // der Monat davor: Er liegt hinter der Grenze — was in ihm steht, wird FESTGESCHRIEBEN
const ENDE_M2 = tagPlus(`${M}-01`, -1)          // bis hierher steht alles fest, sobald jemand hinsieht
const [T1, T2, T3, T4, T5, T6, T7, T8, T9, TW, TZ] = ['03', '04', '05', '10', '11', '12', '17', '18', '19', '13', '14'].map(t => `${M}-${t}`)
const [F1T, F2T, FWT, F9T] = ['06', '07', '08', '09'].map(t => `${M2}-${t}`)
// Sieben Jahre zurück: jenseits jeder Aufbewahrungsfrist — der tägliche Lauf nimmt diesem Tag die Namen.
const ALT = `${Number(heute.slice(0, 4)) - 7}-03-10`
const gestern = tagPlus(heute, -1)

// ── Kinder ─────────────────────────────────────────────────────────────────
//
// Regel: unter 3 Jahren ZWEI Kinder je Fachkraft (jedes eine halbe), darüber
// VIER (ein Viertel), mindestens eine. Ohne Geburtsdatum: eine halbe.
//
// K1 K2 K3   zwei Jahre alt, Krippe        K4   vier Jahre alt, Elementar
// K5         ohne Geburtsdatum, Elementar  Z1   Haus Zwei
// K6         vier Jahre alt, in der Gruppe für „gestern und heute"
// K7 K8      vier Jahre alt, Elementar — mit K4 drei Vierjährige: drei Viertel, also EINE Fachkraft
// K9         ohne Geburtsdatum, im dritten Haus
const jahreZurueck = (tag, jahre) => `${Number(tag.slice(0, 4)) - jahre}${tag.slice(4)}`
const geborenMitAlter = alter => jahreZurueck(tagPlus(`${M}-01`, 200), alter + 1)   // der nächste Geburtstag liegt 200 Tage nach Monatsbeginn
const AB = tagPlus(`${M}-01`, -300)
const kind = async (vorname, locationId, unitId, alter) => {
  const k = await prisma.kind.create({
    data: { customerId: A, locationId, vorname, nachname: NAME, betreuungVon: AB, geburtsdatum: alter === null ? null : geborenMitAlter(alter) },
  })
  await prisma.kindGruppe.create({ data: { kindId: k.id, unitId, von: AB } })
  return k
}
const k1 = await kind('Mechthild', H1, KRIPPE, 2), k2 = await kind('Nepomuk', H1, KRIPPE, 2), k3 = await kind('Ottilie', H1, KRIPPE, 2)
const k4 = await kind('Pankraz', H1, ELEMENTAR, 4), k5 = await kind('Quirin', H1, ELEMENTAR, null)
const z1 = await kind('Roswitha', H2, GX, 4)
const k6 = await kind('Sieglinde', H1, RAND, 4)
const k7 = await kind('Traugott', H1, ELEMENTAR, 4), k8 = await kind('Ulrike', H1, ELEMENTAR, 4)
const k9 = await kind('Volkmar', H3, G3, null)

const war = (k, unitId, datum, kommen, gehen, mehr = {}) => prisma.kindAufenthalt.create({
  data: {
    kindId: k.id, customerId: A, locationId: mehr.locationId ?? H1, unitId, datum, kommen, gehen,
    kommenQuelle: 'fachkraft', kommenVon: 'ag-pruefung',
    bestaetigtVon: mehr.unbestaetigt ? null : 'ag-pruefung', bestaetigtAm: mehr.unbestaetigt ? null : new Date(),
  },
})
const stempel = (employeeId, date, clockIn, clockOut, locationId = H1) => prisma.timeLog.create({ data: { employeeId, date, clockIn, clockOut, locationId } })
const dienst = (employeeId, date, mehr = {}) => prisma.scheduleEntry.create({ data: { employeeId, shiftId: FRUEH, date, locationId: H1, status: 'planned', ...mehr } })
const vorhin = new Date(Date.now() - 120000)

// ── T1 ─────────────────────────────────────────────────────────────────────
// Krippe:  K1 08:00–15:00 · K2 08:30–12:00 · K3 09:00–11:00 UND 13:00–14:00
//   08:00–08:30 K1 → 1 · 08:30–09:00 K1 K2 → 1 · 09:00–11:00 K1 K2 K3 → 2 · 11:00–12:00 → 1 · 12:00–13:00 → 1 · 13:00–14:00 → 1 · 14:00–15:00 → 1
//   Eingestempelt: E1 07:30–15:30 (kein Dienst im Plan → Stammgruppe Krippe) · E2 09:00–11:30 (im Plan an dem Tag in der KRIPPE)
//   E2 hat an dem Tag ZWEI Dienste im Plan: den ersten in der Krippe, einen später angelegten in der Elementargruppe.
//   Es zählt der ERSTE — wie beim Öffnen der Gruppenliste.
//   → von 09:00 bis 11:00 zwei da: EINGEHALTEN.
await war(k1, KRIPPE, T1, '08:00', '15:00'); await war(k2, KRIPPE, T1, '08:30', '12:00')
await war(k3, KRIPPE, T1, '09:00', '11:00'); await war(k3, KRIPPE, T1, '13:00', '14:00')
await stempel(E1, T1, '07:30', '15:30'); await stempel(E2, T1, '09:00', '11:30')
await dienst(E2, T1, { gruppe: KRIPPE, createdAt: vorhin }); await dienst(E2, T1, { gruppe: NAME_ELEMENTAR })
// Elementar:  K4 08:00–16:00 (ein Viertel) · K5 09:00–12:00 (ohne Geburtsdatum: eine halbe)
//   08:00–09:00 → 1 · 09:00–12:00 0,75 → 1 · 12:00–16:00 → 1
//   Eingestempelt: E3 08:00–12:00 (im Plan in der Elementargruppe, über den NAMEN)
//   → am Tag genug Menschen (eine für eine), aber von 12:00 bis 16:00 niemand: NICHT eingehalten.
await war(k4, ELEMENTAR, T1, '08:00', '16:00'); await war(k5, ELEMENTAR, T1, '09:00', '12:00')
await stempel(E3, T1, '08:00', '12:00'); await dienst(E3, T1, { gruppe: NAME_ELEMENTAR })

// ── T2 ─────────────────────────────────────────────────────────────────────
// Krippe:  K1 K2 K3 je 08:00–15:00 → 1,5 → 2 den ganzen Tag.   Eingestempelt: E1 08:00–15:00 —
//   und E3 08:00–15:00, die an dem Tag in keinem Plan steht und keine Stammgruppe hat: Sie steht in KEINER Gruppe.
//   → NICHT eingehalten, es fehlt eine.
// Elementar:  K4 08:00–12:00, von den Eltern gemeldet, NICHT bestätigt → zählt nicht; die Gruppe hat an dem Tag keinen Nachweis.
for (const k of [k1, k2, k3]) await war(k, KRIPPE, T2, '08:00', '15:00')
await stempel(E1, T2, '08:00', '15:00'); await stempel(E3, T2, '08:00', '15:00')
await war(k4, ELEMENTAR, T2, '08:00', '12:00', { unbestaetigt: true })

// ── T3 ─────────────────────────────────────────────────────────────────────
// Krippe:  K1 08:00–12:00 · K3 08:00–09:00 UND 09:30–12:00 · K2 10:00 OHNE Gehzeit
//   K2 zählt bis 12:00 — dem SPÄTESTEN Gehen des Tages. Das früheste (09:00) liegt vor seinem Kommen:
//   Bis dorthin gerechnet, wäre K2 nie da gewesen, und die Gruppe hätte nur eine Kraft gebraucht.
//   08:00–09:00 K1 K3 → 1 · 09:00–09:30 K1 → 1 · 09:30–10:00 K1 K3 → 1 · 10:00–12:00 K1 K3 K2 1,5 → 2
//   Eingestempelt: E1 07:00 OHNE Ausstempeln, im Plan mit der Frühschicht (bis 13:00) → zählt bis 13:00 ·
//                  E2 09:45–12:15, an dem Tag im Plan in der KRIPPE → ab 10:00 zwei da: EINGEHALTEN.
await war(k1, KRIPPE, T3, '08:00', '12:00'); await war(k3, KRIPPE, T3, '08:00', '09:00'); await war(k3, KRIPPE, T3, '09:30', '12:00')
await war(k2, KRIPPE, T3, '10:00', null)
await stempel(E1, T3, '07:00', null); await dienst(E1, T3)
await stempel(E2, T3, '09:45', '12:15'); await dienst(E2, T3, { gruppe: KRIPPE })

// ── T4 ─────────────────────────────────────────────────────────────────────
// Krippe:  K1 08:00–12:00 → 1.
//   Eingestempelt: E1 08:00 OHNE Ausstempeln und OHNE Dienst im Plan → zählt nicht.
//   Dazu eine Zeitbuchung von E1 in einem ANDEREN Haus (08:00–12:00) → zählt hier nicht.   → niemand da: NICHT eingehalten.
await war(k1, KRIPPE, T4, '08:00', '12:00')
await stempel(E1, T4, '08:00', null); await stempel(E1, T4, '08:00', '12:00', H3)

// ── T5 ─────────────────────────────────────────────────────────────────────
// Elementar:  K4 K7 K8 je 08:00–12:00 (drei Viertel) · K5 09:00–11:00 (ohne Geburtsdatum: eine halbe)
//   08:00–09:00 0,75 → 1 · 09:00–11:00 1,25 → 2 · 11:00–12:00 0,75 → 1
//   Zählte K5 wie ein Vierjähriger, wären es 1,0 → 1: Hier entscheidet „ohne Geburtsdatum nach der strengsten Stufe".
//   Eingestempelt: E2 07:45–12:15 (Stammgruppe Elementar, über den Namen) → von 09:00 bis 11:00 fehlt eine: NICHT eingehalten.
//   E2 hat an dem Tag einen ABGESAGTEN Dienst in der Krippe im Plan — der sagt nichts darüber, wo sie war.
for (const k of [k4, k7, k8]) await war(k, ELEMENTAR, T5, '08:00', '12:00')
await war(k5, ELEMENTAR, T5, '09:00', '11:00')
await stempel(E2, T5, '07:45', '12:15'); await dienst(E2, T5, { gruppe: KRIPPE, status: 'cancelled' })

// ── T6 ─────────────────────────────────────────────────────────────────────
// Krippe:  K1 09:00 und K2 09:30, BEIDE ohne Gehzeit → niemand weiß, wann wie viele da waren: kein Verlauf.
//   Zwei Kinder brauchen eine Kraft, und E1 war von 08:00 bis 14:00 eingestempelt —
//   trotzdem KEIN Urteil: Waren die Kinder bis 16 Uhr da, hätte ab 14 Uhr jemand gefehlt.
await war(k1, KRIPPE, T6, '09:00', null); await war(k2, KRIPPE, T6, '09:30', null)
await stempel(E1, T6, '08:00', '14:00')

// ── T7 ─────────────────────────────────────────────────────────────────────
// Krippe:  K1 08:00–12:00 → 1.
//   E1 steht mit der Frühschicht (bis 13:00) im Plan, stempelt aber erst um 13:30 ein und nicht mehr aus.
//   Ein Ende VOR dem Anfang gibt es nicht → die Buchung zählt nicht (und nicht „über Mitternacht bis 24 Uhr").
//   → niemand da: NICHT eingehalten.
await war(k1, KRIPPE, T7, '08:00', '12:00')
await stempel(E1, T7, '13:30', null); await dienst(E1, T7)

// ── T8 ─────────────────────────────────────────────────────────────────────
// Elementar:  K4 K7 K8 je 08:00–12:00 → drei Vierjährige: 0,75 → EINE (als unter Dreijährige wären es 1,5 → zwei).
//   E2 stempelt 07:30 ein und nicht aus. Ihr Dienst an dem Tag: die Kurzschicht (bis 10:00), am EINTRAG aber bis 12:30.
//   Die Zeit am Eintrag geht vor → sie zählt bis 12:30: EINGEHALTEN. (Nach der Schicht wäre ab 10:00 niemand da.)
for (const k of [k4, k7, k8]) await war(k, ELEMENTAR, T8, '08:00', '12:00')
await stempel(E2, T8, '07:30', null); await dienst(E2, T8, { shiftId: KURZ, endTime: '12:30' })
// Hort:  K8 geht nachmittags in den Hort, 13:00–15:00 → 1.   Dort ist niemand eingestempelt: NICHT eingehalten.
await war(k8, HORT, T8, '13:00', '15:00')

// ── T9 ─────────────────────────────────────────────────────────────────────
// Krippe:  K1 08:00–12:00 → 1.   Eingestempelt: E4 07:30–12:30 (Stammgruppe Krippe): EINGEHALTEN.
//   E4 scheidet später aus, und ihre Daten gehen durch den Löschlauf — der Tag muss eingehalten BLEIBEN.
await war(k1, KRIPPE, T9, '08:00', '12:00')
await stempel(E4, T9, '07:30', '12:30')
// Dazu hat E4 am Zweiten des Monats gestempelt — an dem kein Kind da war. Zwischen diesem Tag und T9 liegen alle
// anderen Tage des Monats: Festgeschrieben werden dürfen vor ihrem Ausscheiden nur IHRE Tage, nicht die dazwischen.
await stempel(E4, `${M}-02`, '07:30', '12:30')
// Und sie hat am F9 im Monat DAVOR gestempelt — ein Tag, an dem beim Festschreiben kein Kind da war (eines wird
// später nachgetragen). Was hinter der Grenze liegt, steht fest, auch als „nichts": Der Löschlauf legt dort nichts an.
await stempel(E4, F9T, '07:30', '12:30')

// ── Der Monat davor (§325): Er liegt hinter der Grenze und wird festgeschrieben ──
// F1  Krippe: K1 K2 je 08:00–12:00 → 1,0 → EINE (mit der strengen Regel wären es zwei).   E1 07:30–12:30: EINGEHALTEN.
// F2  Krippe: K1 08:00–12:00 → 1.   Gestempelt hat nur E3 (ohne Gruppe): niemand in der Gruppe, NICHT eingehalten.
// FW  ein Kind in einer Gruppe, die es nicht mehr gibt — gezählt, ohne Zeile.
await war(k1, KRIPPE, F1T, '08:00', '12:00'); await war(k2, KRIPPE, F1T, '08:00', '12:00'); await stempel(E1, F1T, '07:30', '12:30')
await war(k1, KRIPPE, F2T, '08:00', '12:00'); await stempel(E3, F2T, '08:00', '12:00')
// F2  Hort: K8 13:00–15:00 → 1, niemand da. Die Gruppe wird später aufgelöst.
await war(k8, HORT, F2T, '13:00', '15:00')
await war(k4, WEG, FWT, '08:00', '12:00')

// ── Das dritte Haus: Seinen Rückblick öffnet niemand ───────────────────────
// Ein Tag im Monat davor und einer vor SIEBEN Jahren — beide Male ein Kind (ohne Geburtsdatum: eine halbe → eine
// Kraft) und E5 von 07:30 bis 12:30: eingehalten. Den alten Tag dünnt der tägliche Lauf aus.
await war(k9, G3, F1T, '08:00', '12:00', { locationId: H3 }); await stempel(E5, F1T, '07:30', '12:30', H3)
await war(k9, G3, ALT, '08:00', '12:00', { locationId: H3 }); await stempel(E5, ALT, '07:30', '12:30', H3)

// ── Was sich nicht mehr rechnen lässt ──────────────────────────────────────
// TW: K4 war 08:00–12:00 bestätigt — in einer Gruppe, die es in diesem Haus nicht (mehr) gibt.
await war(k4, WEG, TW, '08:00', '12:00')
// TZ: Von der Krippe ist an dem Tag nur noch die Zahl da (so sieht ein Tag nach der Aufbewahrungsfrist aus).
// Dazu je eine Zeile, die NICHT hierher gehört: im Monat davor — und am selben Tag im anderen Haus.
const nurZahl = (locationId, unitId, datum) => prisma.kitaTagesbelegung.create({ data: { customerId: A, locationId, unitId, datum, kinder: 5, minuten: 1500 } })
await nurZahl(H1, KRIPPE, TZ); await nurZahl(H1, KRIPPE, `${M2}-14`); await nurZahl(H2, GX, TZ)

// Haus Zwei: zwei Tage mit einem Kind, keine Zeitbuchung.
await war(z1, GX, T1, '08:00', '12:00', { locationId: H2 }); await war(z1, GX, T5, '08:00', '12:00', { locationId: H2 })
// Gestern und heute: je ein bestätigter Aufenthalt in der eigenen Gruppe.
await war(k6, RAND, gestern, '08:00', '12:00'); await war(k6, RAND, heute, '08:00', null)
console.log(`Ausgangszustand: ein eigenes Haus mit vier Gruppen, acht Kindern und vier Kräften — gerechnet wird im ${M}, festgeschrieben ist ${M2}\n`)

const blick = (cookie, haus, monat) =>
  hole(cookie, `/api/kita/besetzungsnachweis?${new URLSearchParams({ ...(haus ? { locationId: haus } : {}), ...(monat ? { monat } : {}) })}`)
const stelle = (haus, regel) => sende(traeger, '/api/kita/besetzung', 'PUT', { locationId: haus, regel })
const tag = (antwort, datum, unitId) => antwort.body.tage?.find(t => t.datum === datum && t.unitId === unitId)
const summe = (antwort, unitId) => antwort.body.summe?.find(s => s.unitId === unitId)
const gleich = (objekt, soll) => !!objekt && Object.entries(soll).every(([feld, wert]) => objekt[feld] === wert)
const kurz = t => t && `${t.anwesend} Kinder, Spitze ${t.spitze}, Bedarf ${t.bedarf}, ${t.kraefte} Kräfte, fehlt ${t.fehlt}, eingehalten: ${t.eingehalten} · ${JSON.stringify(t.luecken)}`
const BUCHSTABE = { [KRIPPE]: 'K', [ELEMENTAR]: 'E', [LEER]: 'L', [RAND]: 'R', [HORT]: 'H', [G3]: 'D' }
const liste = antwort => antwort.body.tage?.map(t => `${t.datum.slice(8)}|${BUCHSTABE[t.unitId] ?? '?'}`).join(' ')
/** Was in der Datenbank festgeschrieben ist: die Tage eines Hauses. */
const festeTage = async haus => (await prisma.kitaBesetzungstag.findMany({ where: { locationId: haus }, orderBy: { datum: 'asc' }, select: { datum: true } })).map(z => z.datum)
const festBisVon = async haus => (await prisma.kitaStandort.findUnique({ where: { locationId: haus }, select: { besetzungFestBis: true } }))?.besetzungFestBis ?? null

// ══ 1. Ohne Regel ══════════════════════════════════════════════════════════
console.log('=== 1. Ohne Besetzungsregel gibt es keinen Rückblick ===')
r = await blick(traeger, H1, M)
check('Ohne Regel: 200, „keine Regel" und kein einziger Tag — obwohl Kinder da waren und Kräfte gestempelt haben',
  r.status === 200 && r.body.regel === null && r.body.tage?.length === 0 && r.body.gruppen?.length === 5, `HTTP ${r.status}, ${r.body.tage?.length} Tage, ${r.body.gruppen?.length} Gruppen`)
check('Ohne Regel wird auch nichts festgeschrieben — es gäbe nichts zu rechnen',
  (await festeTage(H1)).length === 0 && await festBisVon(H1) === null && r.body.festBis === null, `${(await festeTage(H1)).length} Zeilen, festBis ${await festBisVon(H1)}`)
check('Die Träger-Ebene stellt die Regel für alle drei Häuser',
  (await stelle(H1, REGEL)).status === 200 && (await stelle(H2, REGEL)).status === 200 && (await stelle(H3, REGEL)).status === 200)
check('Die Regel zu stellen schreibt noch nichts fest — das geschieht, wenn jemand hinsieht oder der tägliche Lauf kommt',
  (await festeTage(H1)).length === 0 && (await festeTage(H3)).length === 0 && await festBisVon(H1) === null)

// ══ 2. Der Monat ═══════════════════════════════════════════════════════════
console.log(`\n=== 2. Der Rückblick auf ${M}: Kinder, die da waren — Kräfte, die eingestempelt waren ===`)
const b = await blick(traeger, H1, M)
// Am Ersten eines Monats ist gestern der letzte Tag des vergangenen — dann steht er (in seiner eigenen Gruppe) mit in der Liste.
const TAGE_SOLL = ['03|E', '03|K', '04|K', '05|K', '10|K', '11|E', '12|K', '17|K', '18|E', '18|H', '19|K', ...(gestern.slice(0, 7) === M ? [`${gestern.slice(8)}|R`] : [])].join(' ')
check('Der Monat kommt mit dem Haus und genau den elf Gruppen-Tagen, an denen in einer seiner Gruppen ein Kind bestätigt war',
  b.status === 200 && b.body.monat === M && b.body.von === `${M}-01` && b.body.locationId === H1 && b.body.mitStempeln === true
    && liste(b) === TAGE_SOLL, liste(b))
check('Der vergangene Monat ist GERECHNET, kein Tag darin steht fest — und für ihn liegt nichts in der Tabelle der festgeschriebenen Tage',
  b.body.tage.every(x => x.fest === false) && !(await festeTage(H1)).some(d => d.startsWith(M)))
check(`Wer den Rückblick ansieht, schreibt damit fest, was DAVOR liegt: bis zum ${de(ENDE_M2)} — drei Tage des Monats davor, in der Antwort und in der Datenbank derselbe Stand`,
  b.body.festBis === ENDE_M2 && await festBisVon(H1) === ENDE_M2 && JSON.stringify(await festeTage(H1)) === JSON.stringify([F1T, F2T, FWT]),
  `festBis ${b.body.festBis} / ${await festBisVon(H1)}, Zeilen: ${(await festeTage(H1)).join(', ')}`)

let t = tag(b, T1, KRIPPE)
check(`Krippe, ${de(T1)}: 3 Kinder (eines ging mittags und kam wieder — EIN Kind), zur stärksten Zeit 3, Bedarf 2, zwei Kräfte (von zwei Diensten am Tag zählt der ERSTE) — eingehalten`,
  gleich(t, { anwesend: 3, spitze: 3, bedarf: 2, kraefte: 2, fehlt: 0, eingehalten: true, von: '08:00', bis: '15:00' }) && t.luecken.length === 0, kurz(t))
t = tag(b, T1, ELEMENTAR)
check(`Elementar, ${de(T1)}: am Tag genug Menschen (eine für eine) — aber von 12:00 bis 16:00 war niemand eingestempelt: NICHT eingehalten`,
  gleich(t, { anwesend: 2, bedarf: 1, kraefte: 1, fehlt: 0, eingehalten: false, ohneGeburtsdatum: 1 })
    && JSON.stringify(t.luecken) === JSON.stringify([{ von: '12:00', bis: '16:00', bedarf: 1, eingeteilt: 0 }]), kurz(t))
t = tag(b, T2, KRIPPE)
check(`Krippe, ${de(T2)}: drei Kinder brauchen zwei, eingestempelt war EINE (die zweite steht in keinem Plan und hat keine Stammgruppe) — es fehlt eine, den ganzen Tag`,
  gleich(t, { anwesend: 3, bedarf: 2, kraefte: 1, fehlt: 1, eingehalten: false })
    && JSON.stringify(t.luecken) === JSON.stringify([{ von: '08:00', bis: '15:00', bedarf: 2, eingeteilt: 1 }]), kurz(t))
check(`Elementar, ${de(T2)}: Der Aufenthalt, den die Gruppe NICHT bestätigt hat, zählt nicht — für den Tag gibt es keinen Nachweis`,
  tag(b, T2, ELEMENTAR) === undefined)
t = tag(b, T3, KRIPPE)
check(`Krippe, ${de(T3)}: Ein Kind ohne Gehzeit zählt bis zum SPÄTESTEN Gehen des Tages (12:00, nicht bis zum ersten um 09:00) — ab 10:00 sind es drei, die zwei brauchen. Eine Kraft ohne Ausstempeln zählt bis zum geplanten Dienstende (13:00) — eingehalten, und beides ist ausgewiesen`,
  gleich(t, { anwesend: 3, spitze: 3, bedarf: 2, kraefte: 2, fehlt: 0, eingehalten: true, ohneGehzeit: 1, ohneAusstempeln: 1, bis: '12:00' }) && t.luecken.length === 0, kurz(t))
t = tag(b, T4, KRIPPE)
check(`Krippe, ${de(T4)}: Ohne Ausstempeln UND ohne Dienst im Plan zählt die Zeitbuchung nicht — und die im anderen Haus auch nicht: niemand da, nicht eingehalten`,
  gleich(t, { anwesend: 1, bedarf: 1, kraefte: 0, fehlt: 1, eingehalten: false, ohneAusstempeln: 1 }), kurz(t))
t = tag(b, T5, ELEMENTAR)
check(`Elementar, ${de(T5)}: Drei Vierjährige und ein Kind ohne Geburtsdatum (es zählt nach der strengsten Stufe) brauchen von 09:00 bis 11:00 ZWEI — da war eine. Ihr ABGESAGTER Dienst in der Krippe zählt nicht: Sie steht in ihrer Stammgruppe`,
  gleich(t, { anwesend: 4, spitze: 4, bedarf: 2, kraefte: 1, fehlt: 1, eingehalten: false, ohneGeburtsdatum: 1 })
    && JSON.stringify(t.luecken) === JSON.stringify([{ von: '09:00', bis: '11:00', bedarf: 2, eingeteilt: 1 }]), kurz(t))
t = tag(b, T6, KRIPPE)
check(`Krippe, ${de(T6)}: Für KEIN Kind ist eine Gehzeit eingetragen — zwei Kinder, Bedarf 1, eine Kraft war da, und trotzdem steht bei „eingehalten" nichts`,
  gleich(t, { anwesend: 2, spitze: 2, bedarf: 1, kraefte: 1, fehlt: 0, von: null, bis: null, eingehalten: null, offenWeil: 'keine-gehzeit', ohneGehzeit: 2 }) && t.luecken.length === 0, kurz(t))
t = tag(b, T7, KRIPPE)
check(`Krippe, ${de(T7)}: Erst NACH dem geplanten Dienstende eingestempelt und nicht mehr aus — die Buchung zählt nicht: niemand da, nicht eingehalten`,
  gleich(t, { anwesend: 1, bedarf: 1, kraefte: 0, fehlt: 1, eingehalten: false, ohneAusstempeln: 1 }), kurz(t))

t = tag(b, T8, ELEMENTAR)
check(`Elementar, ${de(T8)}: Drei Vierjährige brauchen EINE (nach ihrem Alter — als unter Dreijährige wären es zwei). Die Kraft hat nicht ausgestempelt; ihr Dienst endet am EINTRAG um 12:30, die Schicht schon um 10:00 — der Eintrag geht vor: eingehalten`,
  gleich(t, { anwesend: 3, spitze: 3, bedarf: 1, kraefte: 1, fehlt: 0, eingehalten: true, ohneAusstempeln: 1 }) && t.luecken.length === 0, kurz(t))

t = tag(b, T9, KRIPPE)
check(`Krippe, ${de(T9)}: ein Kind, eine Kraft (die später ausscheidet) — eingehalten`,
  gleich(t, { anwesend: 1, bedarf: 1, kraefte: 1, fehlt: 0, eingehalten: true, fest: false }) && t.luecken.length === 0, kurz(t))

check('Die Summe je Gruppe: Krippe 7 Tage — 3 eingehalten, 3 nicht, 1 ohne Urteil · Elementar 3 Tage — 1 und 2 · Hort 1 Tag, nicht eingehalten · die Gruppe ohne Kinder 0',
  gleich(summe(b, KRIPPE), { tage: 7, eingehalten: 3, nichtEingehalten: 3, ohneUrteil: 1 })
    && gleich(summe(b, ELEMENTAR), { tage: 3, eingehalten: 1, nichtEingehalten: 2, ohneUrteil: 0 })
    && gleich(summe(b, HORT), { tage: 1, eingehalten: 0, nichtEingehalten: 1, ohneUrteil: 0 })
    && gleich(summe(b, LEER), { tage: 0, eingehalten: 0, nichtEingehalten: 0, ohneUrteil: 0 }),
  JSON.stringify(b.body.summe?.map(s => [s.tage, s.eingehalten, s.nichtEingehalten, s.ohneUrteil])))
check('Die Zeitbuchung, die sich keiner Gruppe zuordnen ließ, zählt nirgends — und steht als Zahl dabei, damit „niemand da" erklärbar bleibt',
  b.body.ohneZuordnung === 1, `ohneZuordnung ${b.body.ohneZuordnung}`)
check(`Was sich nicht mehr rechnen lässt, FEHLT nicht einfach: ein Tag (${de(TW)}) in einer Gruppe, die es nicht mehr gibt, und einer (${de(TZ)}), von dem nur die Zahl geblieben ist — beide stehen als Zahl dabei und in keiner Zeile. Gezählt ist nur, was zu DIESEM Haus und DIESEM Monat gehört`,
  b.body.ohneGruppe === 1 && b.body.nurZahlen === 1 && !b.body.tage.some(x => x.datum === TW || x.datum === TZ || x.unitId === WEG),
  `ohneGruppe ${b.body.ohneGruppe}, nurZahlen ${b.body.nurZahlen}`)
check('In der Antwort steht KEIN Kind und KEIN Beschäftigter: kein Name, keine Kennung',
  ![NAME, ...VORNAMEN, k1.id, k5.id, k6.id, k7.id, ...KRAEFTE, 'Rückblick Kraft'].some(wort => JSON.stringify(b.body).includes(wort)))

// ══ 3. Heute, ohne Stempel, der Zeitraum ═══════════════════════════════════
console.log('\n=== 3. Der laufende Tag, ein Haus ohne Zeitbuchungen — und der Monat ===')
r = await blick(traeger, H1)
const amErsten = heute.slice(8) === '01'
check('Ohne Angabe: der laufende Monat, bis GESTERN (am Ersten eines Monats: noch kein Tag)',
  r.status === 200 && r.body.monat === heute.slice(0, 7) && r.body.heute === heute
    && (amErsten ? r.body.bis === null && r.body.tage.length === 0 : r.body.bis === gestern),
  `bis ${r.body.bis}, ${r.body.tage?.length} Tage`)
check('Der laufende Tag steht NICHT im Rückblick — sein Aufenthalt ist bestätigt und liegt in der Datenbank, aber der Tag ist nicht fertig',
  r.body.tage.every(x => x.datum < heute) && tag(r, heute, RAND) === undefined
    && await prisma.kindAufenthalt.count({ where: { kindId: k6.id, datum: heute, bestaetigtAm: { not: null } } }) === 1,
  liste(r))
const mitGestern = amErsten ? b : r   // am Ersten liegt gestern im vergangenen Monat
check('GEGENPROBE: Der Tag von GESTERN steht darin — dieselbe Gruppe, dasselbe Kind, einen Tag früher',
  gleich(tag(mitGestern, gestern, RAND), { anwesend: 1, bedarf: 1, von: '08:00', bis: '12:00' }), kurz(tag(mitGestern, gestern, RAND)))

// Haus Zwei: je ein Kind am T1 und am T5, Bedarf 1 — und drei Lagen der Stempeluhr.
const hausZwei = async () => {
  const antwort = await blick(traeger, H2, M)
  return { ...antwort, eins: tag(antwort, T1, GX), fuenf: tag(antwort, T5, GX), s: antwort.body.summe?.[0] }
}
const stempleInHausZwei = (date) => prisma.timeLog.create({ data: { employeeId: E3, date, clockIn: '08:00', clockOut: '12:00', locationId: H2 } })
r = await hausZwei()
check('Ein Haus OHNE eine einzige Zeitbuchung: Beide Tage stehen da (je ein Kind, Bedarf 1) — aber bei „eingehalten" steht nichts, nicht „nein"',
  r.status === 200 && r.body.mitStempeln === false && r.body.tage.length === 2
    && gleich(r.eins, { anwesend: 1, bedarf: 1, kraefte: 0, eingehalten: null, offenWeil: 'keine-zeitbuchung' })
    && gleich(r.fuenf, { anwesend: 1, bedarf: 1, kraefte: 0, eingehalten: null, offenWeil: 'keine-zeitbuchung' })
    && gleich(r.s, { tage: 2, eingehalten: null, nichtEingehalten: null, ohneUrteil: 2 }) && r.body.nurZahlen === 1 && r.body.ohneGruppe === 0,
  `${JSON.stringify(r.s)} · nurZahlen ${r.body.nurZahlen}, ohneGruppe ${r.body.ohneGruppe}`)
await stempleInHausZwei(T5)
r = await hausZwei()
check(`Gestempelt wird nur am ${de(T5)} (von jemandem ohne Gruppe): Dieser Tag bekommt ein Urteil („nicht eingehalten") — für den ${de(T1)} gibt es weiter KEINES, nicht „niemand da"`,
  r.body.mitStempeln === true && gleich(r.eins, { kraefte: 0, eingehalten: null, offenWeil: 'keine-zeitbuchung' })
    && gleich(r.fuenf, { kraefte: 0, fehlt: 1, eingehalten: false, offenWeil: null })
    && gleich(r.s, { tage: 2, eingehalten: 0, nichtEingehalten: 1, ohneUrteil: 1 }) && r.body.ohneZuordnung === 1, JSON.stringify(r.s))
await stempleInHausZwei(T1)
r = await hausZwei()
check(`GEGENPROBE: Hat auch am ${de(T1)} im Haus jemand gestempelt, gibt es für ihn ein Urteil, und es heißt „nicht eingehalten"`,
  gleich(r.eins, { kraefte: 0, fehlt: 1, eingehalten: false, offenWeil: null })
    && gleich(r.s, { tage: 2, eingehalten: 0, nichtEingehalten: 2, ohneUrteil: 0 }) && r.body.ohneZuordnung === 2, JSON.stringify(r.s))
await prisma.timeLog.deleteMany({ where: { employeeId: E3, locationId: H2 } })

const falsch = []
const naechster = tagPlus(`${heute.slice(0, 7)}-28`, 7).slice(0, 7)
for (const monat of ['2026-13', '2026-00', 'März', '2026-3', '1999-12', naechster]) falsch.push((await blick(traeger, H1, monat)).status)
check('Ein Monat, den es nicht gibt, einer vor 2000 und der NÄCHSTE: 400', falsch.every(s => s === 400), falsch.join(', '))

console.log('\n=== 3b. Wer den Rückblick eines Hauses sieht ===')
check('Ohne Anmeldung 401; Fachkraft und Eltern 403',
  (await hole('', `/api/kita/besetzungsnachweis?locationId=${H1}`)).status === 401
    && (await blick(f1, H1, M)).status === 403 && (await blick(eltern, H1, M)).status === 403)
check('Die Standortleitung eines ANDEREN Hauses und die Leitung des fremden Trägers: Für sie gibt es dieses Haus nicht (404)',
  (await blick(leitung, H1, M)).status === 404 && (await blick(fremd, H1, M)).status === 404)
r = await blick(leitung, undefined, M)
check('GEGENPROBE: Ihr EIGENES Haus sieht die Standortleitung', r.status === 200 && r.body.locationId === A_ORT && r.body.standorte?.length === 1)

// ══ 4. Der Schalter ════════════════════════════════════════════════════════
console.log('\n=== 4. Ohne Edition ist auch der Rückblick zu ===')
await schalte(A, false)
check('Edition aus: 403', (await blick(traeger, H1, M)).status === 403)
await schalte(A, true)
check('GEGENPROBE: Wieder an, rechnet das Haus wie zuvor', gleich(summe(await blick(traeger, H1, M), KRIPPE), { tage: 7, eingehalten: 3, nichtEingehalten: 3, ohneUrteil: 1 }))

// ══ 5. Was festgeschrieben ist, bleibt ═════════════════════════════════════
console.log(`\n=== 5. Was festgeschrieben ist, bleibt (${M2}) — was gerechnet wird, folgt den Daten (${M}) ===`)
const nurZahlen = antwort => JSON.stringify({ tage: antwort.body.tage, summe: antwort.body.summe, ohneGruppe: antwort.body.ohneGruppe, ohneZuordnung: antwort.body.ohneZuordnung })
let f = await blick(traeger, H1, M2)
const festVorher = nurZahlen(f)
check(`Der Monat davor steht fest: am ${de(F1T)} zwei Kinder, Bedarf 1, eine Kraft — eingehalten; am ${de(F2T)} niemand in der Gruppe — nicht eingehalten`,
  f.status === 200 && liste(f) === '06|K 07|H 07|K' && f.body.tage.every(x => x.fest === true) && f.body.festBis === ENDE_M2
    && gleich(tag(f, F1T, KRIPPE), { anwesend: 2, bedarf: 1, kraefte: 1, fehlt: 0, eingehalten: true })
    && gleich(tag(f, F2T, KRIPPE), { anwesend: 1, bedarf: 1, kraefte: 0, fehlt: 1, eingehalten: false })
    && gleich(summe(f, KRIPPE), { tage: 2, eingehalten: 1, nichtEingehalten: 1, ohneUrteil: 0 }), liste(f))
check('Auch im festgeschriebenen Monat steht dabei, was nicht in der Liste ist: ein Tag einer Gruppe, die es nicht gibt, eine Zeitbuchung ohne Gruppe, ein Tag, von dem nur die Zahl blieb — und dass mit der Regel von heute gerechnet wurde',
  f.body.ohneGruppe === 1 && f.body.ohneZuordnung === 1 && f.body.nurZahlen === 1 && f.body.mitAndererRegel === 0,
  `ohneGruppe ${f.body.ohneGruppe}, ohneZuordnung ${f.body.ohneZuordnung}, nurZahlen ${f.body.nurZahlen}, mitAndererRegel ${f.body.mitAndererRegel}`)
const zeilen = JSON.stringify(await prisma.kitaBesetzungstag.findMany({ where: { locationId: H1 } }))
check('In dem, was festgeschrieben ist, steht KEIN Mensch: kein Kind, keine Kraft — nur die Gruppe, ihr Name und Zahlen',
  ![NAME, ...VORNAMEN, k1.id, k2.id, k4.id, ...KRAEFTE, 'Rückblick Kraft'].some(wort => zeilen.includes(wort))
    && zeilen.includes(KRIPPE) && zeilen.includes('Rückblickgruppe Krippe'))

/*
 * Festgeschrieben ist auch, WORAUS das Urteil folgt (§325): das Profil des Tages. Die Prüfung rechnet daraus
 * selbst nach — mit ihrer eigenen Rechnung, nicht mit der des Programms.
 */
const stufeVon = (regel, alter) => (alter === null
  ? Math.min(...regel.stufen.map(x => x.kinderJeFachkraft))
  : (regel.stufen.find(x => x.bisUnterJahre === null || alter < x.bisUnterJahre) ?? regel.stufen[regel.stufen.length - 1]).kinderJeFachkraft)
const gebraucht = (regel, alter) => (alter.length === 0 ? 0
  : Math.max(regel.mindestens, Math.ceil(alter.reduce((summe, a) => summe + 1 / stufeVon(regel, a), 0) - 1e-9)))
const nachrechnen = (eintrag, regel) => {
  if (eintrag.verlauf.length === 0) {
    const bedarf = gebraucht(regel, eintrag.alter)
    return { spitze: eintrag.alter.length, bedarf, fehlt: Math.max(0, bedarf - eintrag.kraefte), luecken: [] }
  }
  const luecken = []
  for (const abschnitt of eintrag.verlauf) {
    const bedarf = gebraucht(regel, abschnitt.alter)
    if (bedarf === 0 || abschnitt.kraefte >= bedarf) continue
    const letzte = luecken[luecken.length - 1]
    if (letzte && letzte.bis === abschnitt.von && letzte.bedarf === bedarf && letzte.eingeteilt === abschnitt.kraefte) letzte.bis = abschnitt.bis
    else luecken.push({ von: abschnitt.von, bis: abschnitt.bis, bedarf, eingeteilt: abschnitt.kraefte })
  }
  const bedarf = Math.max(...eintrag.verlauf.map(a => gebraucht(regel, a.alter)))
  return { spitze: Math.max(...eintrag.verlauf.map(a => a.alter.length)), bedarf, fehlt: Math.max(0, bedarf - eintrag.kraefte), luecken }
}
const urteilVon = e => ({ spitze: e.spitze, bedarf: e.bedarf, fehlt: e.fehlt, luecken: e.luecken })
/*
 * Verglichen wird OHNE Rücksicht auf die Reihenfolge der Felder: Die Datenbank gibt ein gespeichertes Objekt mit
 * umsortierten Schlüsseln zurück („bis" vor „von"). Beim ersten Lauf waren deshalb zwei Checks rot, obwohl
 * jede Zahl stimmte — verglichen hatte die Prüfung Zeichen für Zeichen.
 */
const kanon = wert => JSON.stringify(wert, (_, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x))
const festeEintraege = async haus => (await prisma.kitaBesetzungstag.findMany({ where: { locationId: haus }, orderBy: { datum: 'asc' } }))
  .flatMap(z => z.gruppen.map(e => ({ ...e, datum: z.datum }))).filter(e => e.name !== null)
const eintraege = await festeEintraege(H1)
const ersterTag = eintraege.find(e => e.datum === F1T && e.unitId === KRIPPE)
check(`Festgeschrieben ist auch das Profil des Tages — am ${de(F1T)} in der Krippe: von 08:00 bis 12:00 zwei Kinder von zwei Jahren und eine Kraft. Das Alter in ganzen Jahren, sonst nichts über die Kinder`,
  kanon(ersterTag?.verlauf) === kanon([{ von: '08:00', bis: '12:00', alter: [2, 2], kraefte: 1 }]) && kanon(ersterTag?.alter) === kanon([2, 2])
    && Object.keys(ersterTag?.verlauf?.[0] ?? {}).sort().join(' ') === 'alter bis kraefte von',
  kanon(ersterTag?.verlauf))
check('Aus dem Profil ergibt sich mit der Regel von damals genau das Urteil, das dasteht — für jede der drei Gruppen an jedem festgeschriebenen Tag (eigene Rechnung der Prüfung)',
  eintraege.length === 3 && eintraege.every(e => Array.isArray(e.verlauf) && kanon(nachrechnen(e, REGEL)) === kanon(urteilVon(e))),
  eintraege.map(e => `${e.datum.slice(8)}: ${kanon(urteilVon(e))}`).join(' · ').slice(0, 320))
check('… und mit einer ANDEREN Regel etwas anderes: Mit „ein Kind je Fachkraft" hätte an dem Tag den ganzen Vormittag eine gefehlt. Was feststeht, lässt sich also später neu bewerten — ohne die Aufenthalte und Zeitbuchungen dahinter',
  !!ersterTag && kanon(nachrechnen(ersterTag, STRENG)) === kanon({ spitze: 2, bedarf: 2, fehlt: 1, luecken: [{ von: '08:00', bis: '12:00', bedarf: 2, eingeteilt: 1 }] })
    && kanon(nachrechnen(ersterTag, STRENG)) !== kanon(urteilVon(ersterTag)),
  ersterTag ? kanon(nachrechnen(ersterTag, STRENG)) : 'kein Eintrag')

// Jetzt ändert sich alles, woraus gerechnet wurde.
await prisma.timeLog.deleteMany({ where: { employeeId: E1, date: F1T } })                  // die Kraft vom F1 hat nie gestempelt
await stempel(E1, F2T, '07:30', '12:30')                                                    // am F2 war doch jemand da
await prisma.kindAufenthalt.deleteMany({ where: { kindId: k1.id, datum: F1T } })            // ein Kind war am F1 gar nicht da
await war(k2, KRIPPE, F9T, '08:00', '12:00')                                                // und ein ganz neuer Tag kommt dazu
f = await blick(traeger, H1, M2)
check('Danach wird in dem Monat eine Zeitbuchung gelöscht, eine nachgetragen, ein Aufenthalt entfernt und ein neuer Tag angelegt: Die Antwort ist Zeichen für Zeichen dieselbe',
  nurZahlen(f) === festVorher && liste(f) === '06|K 07|H 07|K', liste(f))
check('… und in der Datenbank stehen dieselben drei Tage wie zuvor', JSON.stringify(await festeTage(H1)) === JSON.stringify([F1T, F2T, FWT]))

// GEGENPROBE im vergangenen Monat: Er wird gerechnet und folgt den Daten.
const mitE1 = await stempel(E1, T4, '08:00', '12:00')
r = await blick(traeger, H1, M)
check(`GEGENPROBE: Im vergangenen Monat ändert eine nachgetragene Zeitbuchung die Antwort — der ${de(T4)} in der Krippe wird „eingehalten"`,
  gleich(tag(r, T4, KRIPPE), { kraefte: 1, fehlt: 0, eingehalten: true, fest: false }), kurz(tag(r, T4, KRIPPE)))
await prisma.timeLog.delete({ where: { id: mitE1.id } })
check('… und ohne sie wieder „nicht eingehalten"', gleich(tag(await blick(traeger, H1, M), T4, KRIPPE), { kraefte: 0, eingehalten: false }))

console.log('\n=== 5b. Die Regel ändert sich ===')
check('Die Träger-Ebene stellt eine strengere Regel: unter 3 ein Kind je Fachkraft', (await stelle(H1, STRENG)).status === 200)
f = await blick(traeger, H1, M2)
check(`Der festgeschriebene Monat bleibt bei der Regel von damals: am ${de(F1T)} zwei Kinder, Bedarf 1, eingehalten — mit der neuen bräuchten sie zwei. Und es steht dabei, dass alle drei Gruppen-Tage mit einer anderen Regel gerechnet sind`,
  nurZahlen(f) === festVorher && f.body.mitAndererRegel === 3 && gleich(tag(f, F1T, KRIPPE), { bedarf: 1, eingehalten: true }),
  `mitAndererRegel ${f.body.mitAndererRegel}, ${kurz(tag(f, F1T, KRIPPE))}`)
r = await blick(traeger, H1, M)
check(`GEGENPROBE: Der vergangene Monat rechnet mit der Regel von HEUTE — am ${de(T1)} brauchen drei Krippenkinder jetzt drei, da waren zwei: nicht mehr eingehalten`,
  gleich(tag(r, T1, KRIPPE), { bedarf: 3, kraefte: 2, fehlt: 1, eingehalten: false }) && r.body.mitAndererRegel === 0, kurz(tag(r, T1, KRIPPE)))
await stelle(H1, REGEL)
check('Zurück zur ersten Regel: der vergangene Monat rechnet wieder wie zuvor, im festgeschriebenen ist keine Abweichung mehr vermerkt',
  gleich(tag(await blick(traeger, H1, M), T1, KRIPPE), { bedarf: 2, eingehalten: true }) && (await blick(traeger, H1, M2)).body.mitAndererRegel === 0)

console.log('\n=== 5c. Wer ausscheidet: erst festschreiben, dann sperren ===')
// Wer schon GESPERRT ist, zählt in dem, was noch gerechnet wird, nicht — seine Zeitbuchungen sind für den Rückblick nicht da.
await prisma.employee.update({ where: { id: E2 }, data: { datenGesperrtAm: new Date() } })
r = await blick(traeger, H1, M)
check(`Sind die Daten einer Kraft gesperrt, zählen ihre Zeitbuchungen nicht mehr: am ${de(T3)} fehlt in der Krippe die zweite, und am ${de(T8)} — an dem nur sie gestempelt hatte — gibt es kein Urteil mehr`,
  gleich(tag(r, T3, KRIPPE), { kraefte: 1, fehlt: 1, eingehalten: false })
    && gleich(tag(r, T8, ELEMENTAR), { kraefte: 0, eingehalten: null, offenWeil: 'keine-zeitbuchung' }),
  `${kurz(tag(r, T3, KRIPPE))} · ${kurz(tag(r, T8, ELEMENTAR))}`)
await prisma.employee.update({ where: { id: E2 }, data: { datenGesperrtAm: null } })
check('GEGENPROBE: Ohne die Sperre zählt sie wieder', gleich(tag(await blick(traeger, H1, M), T8, ELEMENTAR), { kraefte: 1, eingehalten: true }))

// Deshalb schreibt der Löschlauf die Tage eines Menschen fest, BEVOR er seine Zeitbuchungen sperrt.
await sende(traeger, `/api/employees/${E4}/payroll-profile`, 'PUT', {
  austrittsdatum: gestern, personalnummer: 'P-RUECKBLICK-4', iban: 'DE02120300000000202051', strasse: 'Prüfweg 8', plz: '10115', ort: 'Berlin',
})
await sende(traeger, `/api/employees/${E4}`, 'PATCH', { active: false })
const vorDemLauf = await festeTage(H1)
r = await sende(traeger, '/api/dsgvo/loeschung', 'POST', { employeeId: E4, bestaetigt: true })
const e4 = await prisma.employee.findUnique({ where: { id: E4 }, select: { datenGesperrtAm: true } })
check('Die Kraft scheidet aus, ihre Daten gehen durch den wirklichen Löschlauf: Er läuft durch, sperrt ihre drei Zeitbuchungen (sie liegen noch da) — und davor stand nur der Monat davor fest',
  r.status === 200 && !!e4?.datenGesperrtAm && await prisma.timeLog.count({ where: { employeeId: E4 } }) === 3
    && JSON.stringify(vorDemLauf) === JSON.stringify([F1T, F2T, FWT]),
  `HTTP ${r.status} ${String(r.body.error ?? '').slice(0, 120)}, gesperrt: ${!!e4?.datenGesperrtAm}`)
r = await blick(traeger, H1, M)
check(`Der ${de(T9)} in der Krippe, an dem nur SIE da war, bleibt „eingehalten" — er steht jetzt fest, obwohl sein Monat noch gerechnet wird`,
  gleich(tag(r, T9, KRIPPE), { anwesend: 1, bedarf: 1, kraefte: 1, fehlt: 0, eingehalten: true, fest: true }), kurz(tag(r, T9, KRIPPE)))
check('Der Monat hat dieselben Tage und die Krippe dieselbe Summe wie zuvor: Der festgeschriebene Tag steht EINMAL da — er wird nicht zusätzlich gerechnet (dann stünde er, ohne die gesperrte Kraft, ein zweites Mal da, als „offen")',
  liste(r) === TAGE_SOLL && gleich(summe(r, KRIPPE), { tage: 7, eingehalten: 3, nichtEingehalten: 3, ohneUrteil: 1 }),
  `${liste(r)} · ${JSON.stringify(summe(r, KRIPPE))}`)
check('Festgeschrieben wurde dafür genau dieser eine Tag — nicht die Tage ZWISCHEN ihren beiden Zeitbuchungen, und keiner ohne Kind; die übrigen Tage des Monats werden weiter gerechnet',
  JSON.stringify(await festeTage(H1)) === JSON.stringify([F1T, F2T, FWT, T9])
    && r.body.tage.filter(x => x.fest).length === 1 && gleich(tag(r, T1, KRIPPE), { fest: false, eingehalten: true }),
  (await festeTage(H1)).join(', '))
check(`Der Monat davor bleibt dabei, wie er feststand — obwohl sie dort am ${de(F9T)} gestempelt hatte und für den Tag inzwischen ein Kind nachgetragen ist: Hinter der Grenze legt der Löschlauf nichts an`,
  nurZahlen(await blick(traeger, H1, M2)) === festVorher && !(await festeTage(H1)).includes(F9T))
check('In der festgeschriebenen Zeile dieses Tages steht die Kraft nicht — nur, dass eine da war',
  await (async () => {
    const zeile = JSON.stringify(await prisma.kitaBesetzungstag.findFirst({ where: { locationId: H1, datum: T9 } }))
    return !zeile.includes(E4) && !zeile.includes('Kraft Vier') && /"kraefte":1/.test(zeile)
  })())

console.log('\n=== 5d. Der tägliche Lauf: erst festschreiben, dann ausdünnen ===')
check(`Ausgangslage: Den Rückblick des dritten Hauses hat niemand geöffnet — nichts steht fest. Dort liegt ein Aufenthalt vom ${ALT}, sieben Jahre alt`,
  (await festeTage(H3)).length === 0 && await festBisVon(H3) === null
    && await prisma.kindAufenthalt.count({ where: { kindId: k9.id, datum: ALT } }) === 1)
r = await sende(traeger, '/api/kita/aufraeumen', 'POST', {})
check('Der Lauf kommt durch und nimmt dem alten Aufenthalt den Namen: Er ist weg, geblieben ist die Zahl der Kinder',
  r.status === 200 && await prisma.kindAufenthalt.count({ where: { kindId: k9.id, datum: ALT } }) === 0
    && (await prisma.kitaTagesbelegung.findFirst({ where: { unitId: G3, datum: ALT } }))?.kinder === 1,
  `HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 160)}`)
check(`VORHER hat er festgeschrieben — auch in diesem Haus: der alte Tag und der im Monat davor stehen fest, der Stand ist der ${de(ENDE_M2)}`,
  JSON.stringify(await festeTage(H3)) === JSON.stringify([ALT, F1T]) && await festBisVon(H3) === ENDE_M2, (await festeTage(H3)).join(', '))
r = await blick(traeger, H3, ALT.slice(0, 7))
check('Der Rückblick auf den Monat vor sieben Jahren zeigt den Tag noch: ein Kind, Bedarf 1, eine Kraft — eingehalten. Die Aufenthalte dazu gibt es nicht mehr; „nur die Zahl blieb" steht nicht da, denn der Nachweis ist da',
  r.status === 200 && liste(r) === '10|D' && gleich(tag(r, ALT, G3), { anwesend: 1, bedarf: 1, kraefte: 1, fehlt: 0, eingehalten: true, fest: true })
    && r.body.nurZahlen === 0, `${liste(r)} · nurZahlen ${r.body.nurZahlen}`)

console.log('\n=== 5f. Die Regel wird zurückgenommen ===')
check('Die Träger-Ebene nimmt die Regel des Hauses zurück', (await stelle(H1, null)).status === 200)
f = await blick(traeger, H1, M2)
check('Ohne Regel wird nichts mehr gerechnet — aber was feststeht, steht fest: Der festgeschriebene Monat zeigt dieselben Tage mit denselben Zahlen, und dazu „keine Regel"',
  f.status === 200 && f.body.regel === null && nurZahlen(f) === festVorher && f.body.mitAndererRegel === 0 && f.body.festBis === ENDE_M2,
  `regel ${JSON.stringify(f.body.regel)}, ${liste(f)}`)
r = await blick(traeger, H1, M)
check(`Im vergangenen Monat bleibt nur der Tag, der schon feststand (der ${de(T9)} der ausgeschiedenen Kraft) — alle anderen wurden gerechnet, und ohne Regel gibt es nichts zu rechnen`,
  r.body.regel === null && liste(r) === '19|K' && tag(r, T9, KRIPPE)?.fest === true && tag(r, T9, KRIPPE)?.eingehalten === true, liste(r))
check('Ohne Regel wird auch nichts NEU festgeschrieben: In der Datenbank stehen dieselben Tage wie zuvor',
  JSON.stringify(await festeTage(H1)) === JSON.stringify([F1T, F2T, FWT, T9]))
await stelle(H1, REGEL)
check('GEGENPROBE: Mit der Regel steht der vergangene Monat wieder vollständig da', liste(await blick(traeger, H1, M)) === TAGE_SOLL)

console.log('\n=== 5e. Eine Gruppe wird aufgelöst ===')
r = await blick(traeger, H1, M)
check(`Ausgangslage: Der Hort steht in beiden Monaten — am ${de(F2T)} festgeschrieben, am ${de(T8)} gerechnet; nirgends „aufgelöst"`,
  !!tag(r, T8, HORT) && tag(r, T8, HORT).fest === false && r.body.ohneGruppe === 1 && r.body.gruppen.every(g => g.aufgeloest === false)
    && (await blick(traeger, H1, M2)).body.gruppen.find(g => g.id === HORT)?.aufgeloest === false)
await prisma.planningUnit.delete({ where: { id: HORT } })
f = await blick(traeger, H1, M2)
check('Im festgeschriebenen Monat bleibt ihr Tag stehen, mit denselben Zahlen — unter dem Namen, den die Gruppe damals hatte, und als aufgelöst gekennzeichnet',
  nurZahlen(f) === festVorher && gleich(tag(f, F2T, HORT), { anwesend: 1, bedarf: 1, kraefte: 0, eingehalten: false, fest: true })
    && JSON.stringify(f.body.gruppen.find(g => g.id === HORT)) === JSON.stringify({ id: HORT, name: 'Rückblickgruppe Hort', aufgeloest: true })
    && f.body.ohneGruppe === 1, JSON.stringify(f.body.gruppen.find(g => g.id === HORT)))
r = await blick(traeger, H1, M)
check(`GEGENPROBE: Im vergangenen Monat, der noch gerechnet wird, lässt sich ihr Tag (${de(T8)}) nicht mehr zuordnen — er steht in keiner Zeile mehr und ist gezählt`,
  tag(r, T8, HORT) === undefined && r.body.ohneGruppe === 2 && !r.body.gruppen.some(g => g.id === HORT),
  `ohneGruppe ${r.body.ohneGruppe}, ${liste(r)}`)

// ══ Aufräumen ══════════════════════════════════════════════════════════════
await endzustand()
check('Am Ende ist die Edition bei beiden Kunden aus und nichts von dieser Prüfung mehr da',
  (await prisma.customer.count({ where: { id: { in: [A, C] }, kitaEdition: true } })) === 0
    && await prisma.kind.count({ where: { nachname: NAME } }) === 0
    && await prisma.location.count({ where: { id: { in: HAEUSER } } }) === 0
    && await prisma.kitaStandort.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kitaTagesbelegung.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.kitaBesetzungstag.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.planningUnit.count({ where: { id: { in: [KRIPPE, ELEMENTAR, LEER, RAND, HORT, GX, G3] } } }) === 0
    && await prisma.timeLog.count({ where: { OR: [{ employeeId: { in: KRAEFTE } }, { locationId: { in: HAEUSER } }] } }) === 0
    && await prisma.scheduleEntry.count({ where: { OR: [{ employeeId: { in: KRAEFTE } }, { locationId: { in: HAEUSER } }] } }) === 0
    && await prisma.loeschvorgang.count({ where: { employeeId: { in: KRAEFTE } } }) === 0
    && await prisma.employeePayrollProfile.count({ where: { employeeId: { in: KRAEFTE } } }) === 0
    && await prisma.employee.count({ where: { id: { in: [...KRAEFTE, F1] } } }) === 0
    && await prisma.kindAufenthalt.count({ where: { locationId: { in: HAEUSER } } }) === 0
    && await prisma.user.count({ where: { email: { in: Object.values(MAIL) } } }) === 0)

await prisma.$disconnect()
process.exit(bilanz() > 0 ? 1 : 0)
