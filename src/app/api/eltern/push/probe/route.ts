import { NextRequest, NextResponse } from 'next/server'
import { requireEltern } from '@/lib/kita/elternzugang'
import { TEXT_ZU_SCHNELL } from '@/lib/kita/elternpush'
import { probeErlaubt, sendeAnEltern, serverschluessel } from '@/lib/kita/elternpushdaten'
import { probeAufsTelefon } from '@/lib/kita/elterntexte'

export const dynamic = 'force-dynamic'

/** So lange hebt der Push-Dienst eine Probe auf: Sie soll JETZT erscheinen oder gar nicht. */
const PROBE_TTL_SEKUNDEN = 120

/**
 * §375 Eine Probe-Mitteilung an die eigenen Geräte.
 *
 *   POST → { ok, eingerichtet, geraete, angenommen }
 *
 * WOZU
 * Ob Mitteilungen ankommen, hängt an vier Dingen, von denen das Programm nur
 * eines sieht: am Schlüssel des Servers, am Push-Dienst, an der Erlaubnis im
 * Browser und an den Einstellungen des Telefons. Eine Probe ist die einzige
 * Art, das herauszufinden, bevor es darauf ankommt.
 *
 * `angenommen` sagt, wie viele ein Push-Dienst entgegengenommen hat — nicht,
 * ob sie erschienen sind. Das sieht nur, wer das Telefon in der Hand hat.
 *
 * An die EIGENEN Geräte: Die Kennung des Kontos kommt aus der Anmeldung.
 */
export async function POST(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  if (!probeErlaubt(e.session.userId)) {
    return NextResponse.json({ error: TEXT_ZU_SCHNELL, code: 'zu_schnell' }, { status: 429 })
  }
  const t = probeAufsTelefon()
  const versand = await sendeAnEltern(
    [e.session.userId], { titel: t.titel, text: t.text, url: '/eltern' }, { ttlSekunden: PROBE_TTL_SEKUNDEN })
  return NextResponse.json({ ok: true, eingerichtet: serverschluessel() !== null, ...versand })
}
