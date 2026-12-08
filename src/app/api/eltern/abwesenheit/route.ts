import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireEltern, elternKind } from '@/lib/kita/elternzugang'
import { kitaVerschluesselnOderNull } from '@/lib/kita/kinderschluessel'
import { istDatum, freitext, jetztImBetrieb } from '@/lib/kita/kinderdaten'

export const dynamic = 'force-dynamic'

const HOECHSTE_DAUER_TAGE = 366

/**
 * §306 Eltern melden ihr Kind ab.
 *
 *   POST /api/eltern/abwesenheit  { kindId, von, bis?, grund? }
 *
 * DER GRUND IST FREIWILLIG
 * Die Gruppe muss wissen, DASS ein Kind fehlt, nicht warum. Wer einen Grund
 * nennt, tut das ausdrücklich und von sich aus — das Feld ist leer, und die
 * Seite sagt dazu, dass „krank" eine Angabe über die Gesundheit ist. Der
 * Grund liegt verschlüsselt und geht mit dem Ende der Betreuung.
 *
 * NUR FÜR HEUTE ODER SPÄTER
 * Eine Abmeldung ist eine Ankündigung. Nachträglich aus „nicht erschienen"
 * ein „abgemeldet" zu machen, ändert, was die Unterlagen über einen Tag
 * sagen — das bleibt der Leitung vorbehalten.
 */
export async function POST(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string, status = 400) =>
    NextResponse.json({ error: text }, { status })

  const kind = await elternKind(e, b.kindId)
  if (kind instanceof NextResponse) return kind

  const { tag } = jetztImBetrieb()
  if (!istDatum(b.von)) return fehler('Der erste Tag ist kein gültiges Datum.')
  const bis = b.bis === undefined || b.bis === null || b.bis === '' ? b.von : b.bis
  if (!istDatum(bis)) return fehler('Der letzte Tag ist kein gültiges Datum.')
  if (bis < b.von) return fehler('Der letzte Tag liegt vor dem ersten.')
  if (bis < tag) return fehler('Rückwirkend lässt sich nicht abmelden. Bitte in der Einrichtung melden.')
  const dauer = Math.round(
    (Date.parse(`${bis}T00:00:00Z`) - Date.parse(`${b.von}T00:00:00Z`)) / 86400000) + 1
  if (dauer > HOECHSTE_DAUER_TAGE) return fehler('Eine Abmeldung reicht höchstens über ein Jahr.')

  const grund = freitext(b.grund, 200)
  if (!grund.ok) return fehler('Der Grund ist zu lang (höchstens 200 Zeichen).')

  const a = await prisma.kindAbwesenheit.create({
    data: {
      kindId: kind.id, customerId: e.customerId, von: b.von, bis,
      grundVerschluesselt: kitaVerschluesselnOderNull(grund.wert),
      gemeldetVon: e.session.userId,
    },
  })
  return NextResponse.json({
    abwesenheit: { id: a.id, von: a.von, bis: a.bis, grund: grund.wert },
  }, { status: 201 })
}
