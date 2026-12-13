import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, kindImZugriff, KITA_TEAM } from '@/lib/kita/zugang'
import { kitaVerschluesselnOderNull } from '@/lib/kita/kinderschluessel'
import { istDatum, freitext, jetztImBetrieb } from '@/lib/kita/kinderdaten'

export const dynamic = 'force-dynamic'

/** Die längste Abmeldung am Stück, in Tagen. */
const HOECHSTE_DAUER_TAGE = 366

function tageZwischen(von: string, bis: string): number {
  return Math.round((Date.parse(`${bis}T00:00:00Z`) - Date.parse(`${von}T00:00:00Z`)) / 86400000) + 1
}

/**
 * §301 Ein Kind abmelden.
 *
 *   POST /api/kita/abwesenheit  { kindId, von, bis, grund?, notausgang? }
 *
 * In Stufe 1 trägt die Einrichtung ein, was die Eltern am Telefon gesagt
 * haben. Ab Stufe 2 melden Eltern selbst — über dieselbe Tabelle.
 *
 * DER GRUND IST FREIWILLIG
 * Die Gruppe muss wissen, DASS ein Kind fehlt, nicht warum. „Krank" ist ein
 * Gesundheitsdatum (Art. 9 DSGVO), und der einfachste Umgang damit ist, es
 * nicht zu verlangen. Wird ein Grund genannt, liegt er verschlüsselt und
 * geht mit dem Ende der Betreuung.
 *
 * WER WAS DARF
 * Die Fachkraft meldet Kinder ihrer Gruppe ab, im Dienst, und nur für heute
 * oder später — eine Abmeldung ist eine Ankündigung. Rückwirkend trägt nur
 * die Leitung ein: Nachträglich aus „nicht erschienen" ein „abgemeldet" zu
 * machen, ändert, was die Unterlagen über einen Tag sagen.
 */
export async function POST(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string, status = 400) =>
    NextResponse.json({ error: text }, { status })

  if (typeof b.kindId !== 'string' || !b.kindId) return fehler('kindId fehlt')
  const { tag } = jetztImBetrieb()
  const z = await kindImZugriff(k, b.kindId, tag, { notausgang: b.notausgang === true })
  if (!z.ok) return z.antwort

  if (!istDatum(b.von)) return fehler('Der erste Tag ist kein gültiges Datum.')
  const bis = b.bis === undefined || b.bis === null || b.bis === '' ? b.von : b.bis
  if (!istDatum(bis)) return fehler('Der letzte Tag ist kein gültiges Datum.')
  if (bis < b.von) return fehler('Der letzte Tag liegt vor dem ersten.')
  if (tageZwischen(b.von, bis) > HOECHSTE_DAUER_TAGE) {
    return fehler('Eine Abmeldung reicht höchstens über ein Jahr.')
  }
  if (k.session.role === 'employee' && bis < tag) {
    return fehler('Rückwirkend kann nur die Leitung abmelden.', 403)
  }

  const grund = freitext(b.grund, 200)
  if (!grund.ok) return fehler('Der Grund ist zu lang (höchstens 200 Zeichen).')

  const a = await prisma.kindAbwesenheit.create({
    data: {
      kindId: z.kind.id, customerId: k.customerId, von: b.von, bis,
      grundVerschluesselt: kitaVerschluesselnOderNull(grund.wert),
      gemeldetVon: k.session.userId,
    },
  })
  return NextResponse.json({
    abwesenheit: { id: a.id, von: a.von, bis: a.bis, grund: grund.wert },
  }, { status: 201 })
}
