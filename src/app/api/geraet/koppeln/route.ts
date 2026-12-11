import { NextRequest, NextResponse } from 'next/server'
import { GERAET_CODES, GERAET_KOPF, codeLesen } from '@/lib/kita/geraet'
import { koppelbremse, koppelFehlversuch, koppeln } from '@/lib/kita/geraetedaten'
import { geraetekeksSetzen } from '@/lib/kita/geraetezugang'

export const dynamic = 'force-dynamic'

/**
 * §382 Ein Tablet als Gruppengerät koppeln.
 *
 *   POST /api/geraet/koppeln  { code }
 *
 * OHNE ANMELDUNG — und das ist der Sinn: Das Tablet soll nie die Anmeldung
 * eines Menschen tragen. Was es ausweist, ist der Code, den die Leitung
 * gerade vor sich hat. Er gilt eine Viertelstunde und genau einmal.
 *
 * WAS DAVOR STEHT
 *   • Der Kopf der Geräteseite. Eine fremde Seite kann ihn nicht mitschicken
 *     — sie könnte sonst ein Tablet mit einem Code koppeln, den SIE gewählt
 *     hat, und es zeigte von da an die Gruppe eines anderen.
 *   • Die Bremse je Verbindung (`koppelbremse`).
 *
 * Ein falscher, ein abgelaufener und ein schon eingelöster Code bekommen
 * dieselbe Antwort.
 */
export async function POST(req: NextRequest) {
  if (req.headers.get(GERAET_KOPF) === null) {
    return NextResponse.json({ error: 'Bitte öffne die Seite für das Gruppengerät.' }, { status: 400 })
  }
  if (await koppelbremse(req.headers)) {
    return NextResponse.json({
      error: 'Von dieser Verbindung kamen zu viele falsche Codes. Bitte in einer Viertelstunde noch einmal versuchen.',
      code: GERAET_CODES.zuVieleVersuche,
    }, { status: 429 })
  }

  const b = await req.json().catch(() => ({}))
  const code = codeLesen(b?.code)
  const gekoppelt = code ? await koppeln(code) : null
  if (!gekoppelt) {
    await koppelFehlversuch(req.headers)
    return NextResponse.json({
      error: 'Dieser Code gilt nicht (mehr). Die Leitung kann unter „Gruppengeräte" einen neuen holen.',
      code: GERAET_CODES.codeFalsch,
    }, { status: 403 })
  }

  const res = NextResponse.json({ ok: true })
  geraetekeksSetzen(res, gekoppelt.geheimnis)
  return res
}
