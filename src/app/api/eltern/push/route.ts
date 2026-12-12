import { NextRequest, NextResponse } from 'next/server'
import { logAudit } from '@/lib/audit'
import { requireEltern } from '@/lib/kita/elternzugang'
import {
  ELTERN_GERAETE_HOECHSTENS, GERAETEKENNUNG, TEXT_ZU_VIELE, aboPruefen, geraetekennung,
} from '@/lib/kita/elternpush'
import { geraetAusschalten, geraetEinschalten, geraeteVon, serverschluessel } from '@/lib/kita/elternpushdaten'

export const dynamic = 'force-dynamic'

/**
 * §375 Mitteilungen aufs Telefon der Eltern — ein- und ausschalten.
 *
 *   GET     → { eingerichtet, schluessel, hoechstens, geraete: [{ kennung, seit }] }
 *   POST    { endpoint, keys: { p256dh, auth } }      ein Gerät einschalten
 *   DELETE  { kennung } | { alle: true }              eines ausschalten — oder alle
 *
 * WER
 * Jedes Konto mit Elternrechten (`requireEltern`) — für SEINE Geräte. Es
 * gibt hier keine Kennung eines Kontos in der Anfrage: Das Konto ist das
 * angemeldete, und ein anderes lässt sich nicht nennen.
 *
 * WAS DIE ANTWORT NICHT ENTHÄLT
 * Die Adresse eines Geräts. Sie ist der Schlüssel, unter dem ein Push-Dienst
 * das Telefon erreicht; die Seite kennt die ihres eigenen Browsers ohnehin,
 * und die der anderen Geräte geht sie nichts an. Zurück kommt je Gerät eine
 * Kennung (der Anfang der Prüfsumme) und das Datum.
 *
 * `eingerichtet: false` heißt: Dem Server fehlt das Schlüsselpaar für den
 * Versand. Die Seite bietet das Einschalten dann nicht an.
 */
export async function GET(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e
  const schluessel = serverschluessel()
  return NextResponse.json({
    eingerichtet: schluessel !== null,
    // Der ÖFFENTLICHE Teil: Mit ihm meldet der Browser sich beim Push-Dienst an.
    schluessel: schluessel?.publicKey ?? null,
    hoechstens: ELTERN_GERAETE_HOECHSTENS,
    geraete: await geraeteVon(e.session.userId),
  })
}

export async function POST(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  const p = aboPruefen(await req.json().catch(() => null))
  if (!p.ok) {
    /*
     * Ein Dienst, den die Liste nicht kennt: Das soll der Betreiber sehen
     * können, sonst erfährt niemand, dass ein Browser ausgeschlossen ist.
     * Nur der Name des Rechners — die Adresse dahinter ist die eines Geräts.
     */
    if (p.code === 'dienst') console.warn(`[eltern-push] unbekannter Push-Dienst: ${p.host ?? '(keine lesbare Adresse)'}`)
    return NextResponse.json({ error: p.text, code: p.code }, { status: 400 })
  }

  const r = await geraetEinschalten({ userId: e.session.userId, customerId: e.customerId }, p.abo)
  if (!r.ok) return NextResponse.json({ error: TEXT_ZU_VIELE, code: r.code }, { status: 409 })

  if (r.neu) {
    await logAudit({
      userId: e.session.userId, userEmail: e.session.email, userRole: e.session.role,
      action: 'create', entityType: 'KitaElterngeraet', customerId: e.customerId,
      details: { was: 'Mitteilungen auf einem Gerät eingeschaltet' },
    })
  }
  return NextResponse.json({
    ok: true, kennung: await geraetekennung(p.abo.endpoint), geraete: await geraeteVon(e.session.userId),
  })
}

export async function DELETE(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  const b = await req.json().catch(() => ({})) as Record<string, unknown> | null
  const was = b?.alle === true ? { alle: true as const }
    : typeof b?.kennung === 'string' && GERAETEKENNUNG.test(b.kennung) ? { kennung: b.kennung }
      : null
  if (!was) {
    return NextResponse.json({ error: 'Welches Gerät soll ausgeschaltet werden?', code: 'ungueltig' }, { status: 400 })
  }

  const entfernt = await geraetAusschalten(e.session.userId, was)
  if (entfernt > 0) {
    await logAudit({
      userId: e.session.userId, userEmail: e.session.email, userRole: e.session.role,
      action: 'delete', entityType: 'KitaElterngeraet', customerId: e.customerId,
      details: { was: 'Mitteilungen ausgeschaltet', geraete: entfernt },
    })
  }
  return NextResponse.json({ ok: true, entfernt, geraete: await geraeteVon(e.session.userId) })
}
