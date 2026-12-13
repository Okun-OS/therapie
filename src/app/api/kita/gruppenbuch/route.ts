import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, gruppenzugang, zugriffFesthalten, KITA_TEAM, type KitaSitzung } from '@/lib/kita/zugang'
import { jetztImBetrieb, istDatum, freitext } from '@/lib/kita/kinderdaten'
import { GRUPPENBUCH, fruehesterTagFuerFachkraft, imNachtragsfenster, nachnameImText } from '@/lib/kita/gruppenbuch'
import { fruehesterTagVon, gruppenbuchTag, nachnamenDerGruppe, notizAnlegen } from '@/lib/kita/gruppenbuchdaten'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

const datumKurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`

/**
 * Wer darf diesen Tag dieser Gruppe sehen?
 *
 * DIE LEITUNG jede Gruppe ihrer Häuser, jeden Tag bis heute — zurück bis zum
 * Stichtag des Löschkonzepts. Was davor liegt, hat seine Namen verloren
 * (§300); dafür gibt es kein Gruppenbuch mehr, nur die Zahlen unter
 * „Nachweise".
 *
 * DIE FACHKRAFT die Gruppe, in der sie HEUTE Dienst hat — im Dienst, in der
 * Dienstzeit, eingestempelt: dieselbe Bindung wie bei der Tagesliste (§301).
 * Welche Gruppe das ist, sagt der Dienstplan; eine mitgeschickte Kennung
 * ändert daran nichts. Und nur die letzten vierzehn Tage. Den Notausgang
 * gibt es hier NICHT: Er ist für die Lage „Kinder stehen vor der Tür, und
 * ich habe vergessen einzustempeln" — das Gruppenbuch von letzter Woche
 * gehört nicht dazu.
 */
async function zugang(k: KitaSitzung, unitId: string | null, tagRoh: unknown) {
  const { tag: heute } = jetztImBetrieb()
  const tag = tagRoh === null || tagRoh === undefined || tagRoh === '' ? heute : tagRoh
  if (!istDatum(tag)) return { ok: false as const, antwort: fehler('Der Tag muss die Form JJJJ-MM-TT haben.') }
  if (tag > heute) return { ok: false as const, antwort: fehler('Ins Gruppenbuch von morgen lässt sich noch nicht sehen.') }

  const z = await gruppenzugang(k, { unitId, was: 'Das Gruppenbuch' })
  if (!z.offen) return { ok: false as const, antwort: z.antwort }
  const leitung = z.weg === 'leitung'

  const ganzVorn = await fruehesterTagVon(k.customerId, heute)
  const fruehestens = leitung || ganzVorn > fruehesterTagFuerFachkraft(heute) ? ganzVorn : fruehesterTagFuerFachkraft(heute)
  if (tag < ganzVorn) {
    return {
      ok: false as const,
      antwort: fehler(
        `So weit zurück reicht das Gruppenbuch nicht: Von den Tagen vor dem ${datumKurz(ganzVorn)} sind nach Ablauf der `
        + 'Aufbewahrungsfrist nur noch die Zahlen gespeichert — sie stehen unter „Nachweise".',
        409, { grund: 'nur_zahlen', fruehestens: ganzVorn }),
    }
  }
  if (tag < fruehestens) {
    return {
      ok: false as const,
      antwort: fehler(
        `Zurücklesen lässt sich im Dienst bis zu ${GRUPPENBUCH.tageZurueckFachkraft} Tage. Was weiter zurückliegt, sieht die Leitung.`,
        403, { grund: 'zu_weit_zurueck', fruehestens }),
    }
  }
  return { ok: true as const, unit: z.unit, leitung, tag, heute, fruehestens }
}

/**
 * §326 Das Gruppenbuch eines Tages.
 *
 *   GET  /api/kita/gruppenbuch?unitId=…&tag=JJJJ-MM-TT
 *   POST /api/kita/gruppenbuch  { unitId?, tag?, text, trotzdem? }
 *
 * WAS DIE ANTWORT ENTHÄLT
 * Die Kinder der Gruppe an dem Tag mit ihren Aufenthalten (Kommen, Gehen,
 * Quelle, bestätigt), wer abgemeldet war und wer fehlte, das letzte
 * Durchzählen — und die Notizen der Gruppe. KEINE Hinweise, keine
 * Abholberechtigten, keinen Grund einer Abmeldung: Das braucht, wer heute an
 * der Tür steht, und dafür gibt es die Tagesliste.
 *
 * Jeder Abruf steht im Zugriffsprotokoll.
 *
 * OHNE GRUPPE bekommt die Leitung die Häuser und Gruppen zur Auswahl — keine
 * Kinder, deshalb auch kein Eintrag im Zugriffsprotokoll. Die Fachkraft
 * braucht das nicht: Ihre Gruppe steht im Dienstplan.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k
  const p = new URL(req.url).searchParams

  if (k.session.role !== 'employee' && !p.get('unitId')) {
    const { tag: heute } = jetztImBetrieb()
    const [standorte, gruppen, fruehestens] = await Promise.all([
      prisma.location.findMany({ where: { id: { in: k.standortIds } }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
      prisma.planningUnit.findMany({
        where: { locationId: { in: k.standortIds }, type: 'gruppe' },
        select: { id: true, name: true, locationId: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      }),
      fruehesterTagVon(k.customerId, heute),
    ])
    return NextResponse.json({ heute, fruehestens, standorte, gruppen })
  }

  const z = await zugang(k, p.get('unitId'), p.get('tag'))
  if (!z.ok) return z.antwort

  const buch = await gruppenbuchTag(k.customerId, z.unit, z.tag, z.heute)
  await zugriffFesthalten(k, 'gruppenbuch', { unitId: z.unit.id })

  const jetzt = Date.now()
  return NextResponse.json({
    gruppe: { id: z.unit.id, name: z.unit.name },
    tag: z.tag, heute: z.heute, leitung: z.leitung,
    // Bis hierher lässt sich zurückblättern — für die Fachkraft vierzehn Tage, für die Leitung bis zum Stichtag.
    fruehestens: z.fruehestens,
    // Notizen: die Gruppe für heute; die Leitung im laufenden und im vergangenen Monat.
    darfSchreiben: z.leitung ? imNachtragsfenster(z.tag, z.heute) : z.tag === z.heute,
    // Aufenthalte berichtigen und nachtragen: die Leitung, solange es den Tag im Buch gibt (Art. 16 DSGVO).
    darfBerichtigen: z.leitung,
    ohneBetrieb: buch.ohneBetrieb, besetzungFest: buch.besetzungFest,
    kinder: buch.kinder, zahlen: buch.zahlen, bestaetigt: buch.bestaetigt,
    notizen: buch.notizen.map(({ verfasstVon, ...n }) => {
      const eigen = verfasstVon === k.session.userId
      const frisch = jetzt - Date.parse(n.verfasstAm) <= GRUPPENBUCH.rueckzugMinuten * 60000
      return { ...n, eigen, zurueckziehbar: !n.zurueckgezogen && (z.leitung || (eigen && frisch)) }
    }),
  })
}

/**
 * Eine Notiz ins Gruppenbuch schreiben.
 *
 * WER FÜR WELCHEN TAG
 * Die Gruppe schreibt für HEUTE. Für einen vergangenen Tag trägt die Leitung
 * nach — und auch sie nur im laufenden und im vergangenen Monat. Eine Notiz,
 * die später dazukommt, ist kein Gruppenbuch mehr, sondern eine Erinnerung.
 *
 * NICHTS ÜBER EIN EINZELNES KIND
 * Steht in dem Text der Nachname eines Kindes der Gruppe, kommt 409 mit dem
 * Namen zurück. Das Programm weiß nicht, ob „beim Fischer" das Kind meint —
 * deshalb lässt sich dieselbe Notiz mit `trotzdem: true` noch einmal
 * schicken. Die Regel soll gespürt werden, nicht jeden Satz verhindern.
 */
export async function POST(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k
  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const z = await zugang(k, typeof b.unitId === 'string' ? b.unitId : null, b.tag)
  if (!z.ok) return z.antwort

  if (!z.leitung && z.tag !== z.heute) {
    return fehler('Notizen schreibt die Gruppe für heute. Für einen vergangenen Tag trägt die Leitung nach.', 403, { grund: 'nur_heute' })
  }
  if (z.leitung && !imNachtragsfenster(z.tag, z.heute)) {
    return fehler('Dieser Tag liegt zu weit zurück: Eine Notiz lässt sich im laufenden und im vergangenen Monat nachtragen.', 409, { grund: 'zu_alt' })
  }

  const t = freitext(b.text, GRUPPENBUCH.text.bis)
  if (!t.ok) return fehler(`Eine Notiz hat höchstens ${GRUPPENBUCH.text.bis} Zeichen.`)
  if (!t.wert || t.wert.length < GRUPPENBUCH.text.von) return fehler('Die Notiz ist leer.')

  if (b.trotzdem !== true) {
    const name = nachnameImText(t.wert, await nachnamenDerGruppe(z.unit.id, z.tag))
    if (name) {
      return fehler(
        `In der Notiz steht „${name}" — so heißt ein Kind dieser Gruppe. Ins Gruppenbuch gehört nichts über ein einzelnes Kind. `
        + 'Wenn das Wort hier etwas anderes meint, lässt sich die Notiz trotzdem speichern.',
        409, { grund: 'name_im_text', name })
    }
  }

  const id = await notizAnlegen({
    customerId: k.customerId, locationId: z.unit.locationId, unitId: z.unit.id,
    datum: z.tag, text: t.wert, verfasstVon: k.session.userId,
  })
  return NextResponse.json({ id }, { status: 201 })
}
