import { NextRequest, NextResponse } from 'next/server'
import { uhrzeitIn } from '@/lib/zeitzone'
import { GERAET_CODES, GERAET_KEKS, PIN_MAX, PIN_MIN, sperrname } from '@/lib/kita/geraet'
import { entsperren } from '@/lib/kita/geraetedaten'
import { geraetekeksSetzen, geraetemarkeSetzen, requireGeraet } from '@/lib/kita/geraetezugang'

export const dynamic = 'force-dynamic'

/**
 * §382 Das Gruppengerät mit einer PIN entsperren.
 *
 *   POST /api/geraet/entsperren  { employeeId, pin }
 *
 *   200                    offen — für fünf Minuten nach der letzten Berührung
 *   403 PIN_FALSCH         falsch; `uebrig` sagt, wie viele Versuche bleiben
 *   423 PIN_PAUSE          zu viele falsche Versuche — die PIN ruht bis `bis`
 *   410 PIN_ENTZOGEN       zu viele in Folge — die PIN ist gelöscht
 *
 * Gezählt wird in `entsperren`, unter einer Sperre je Person. Was hier
 * davorsteht, zählt NICHT: Eine Eingabe, die gar keine PIN sein kann (zu
 * kurz, Buchstaben), wäre auch nie die richtige gewesen — sie kostet keinen
 * Versuch, und ein Kind, das auf dem Tablet herumtippt, schickt niemanden
 * damit in die Pause.
 */
export async function POST(req: NextRequest) {
  const g = await requireGeraet(req)
  if (g instanceof NextResponse) return g

  const b = await req.json().catch(() => ({}))
  const pin = typeof b?.pin === 'string' ? b.pin : ''
  if (typeof b?.employeeId !== 'string' || !/^[0-9]+$/.test(pin) || pin.length < PIN_MIN || pin.length > PIN_MAX) {
    return NextResponse.json({ error: `Bitte wähl deinen Namen und gib deine PIN ein (${PIN_MIN} bis ${PIN_MAX} Ziffern).` }, { status: 400 })
  }

  const e = await entsperren(g.geraet, b.employeeId, pin)
  if (e.art === 'offen') {
    const res = NextResponse.json({
      ok: true, name: sperrname(e.name), bis: e.bis.toISOString(), fehlversucheZuvor: e.fehlversucheZuvor,
    })
    geraetemarkeSetzen(res, e.marke)
    // Der Keks läuft ein Jahr nach dem letzten Entsperren ab — nicht ein Jahr nach dem Koppeln.
    geraetekeksSetzen(res, req.cookies.get(GERAET_KEKS)!.value)
    return res
  }
  if (e.art === 'pause') {
    return NextResponse.json({
      error: `Zu viele falsche Versuche. Diese PIN ruht bis ${uhrzeitIn(e.bis)} Uhr.`,
      code: GERAET_CODES.pinPause, bis: e.bis.toISOString(),
    }, { status: 423 })
  }
  if (e.art === 'entzogen') {
    return NextResponse.json({
      error: 'Zu viele falsche Versuche. Die PIN ist gelöscht — bitte leg an deinem eigenen Gerät eine neue fest.',
      code: GERAET_CODES.pinEntzogen,
    }, { status: 410 })
  }
  return NextResponse.json({
    error: e.uebrig === null
      ? 'Das hat nicht geklappt. Bitte wähl deinen Namen noch einmal.'
      : `Die PIN stimmt nicht. Noch ${e.uebrig} ${e.uebrig === 1 ? 'Versuch' : 'Versuche'}, dann ruht sie eine Viertelstunde.`,
    code: GERAET_CODES.pinFalsch, uebrig: e.uebrig,
  }, { status: 403 })
}
