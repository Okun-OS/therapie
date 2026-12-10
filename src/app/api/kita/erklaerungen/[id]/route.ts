import { NextRequest, NextResponse } from 'next/server'
import { logAudit } from '@/lib/audit'
import { getAppOrigin } from '@/lib/app-url'
import { requireKita, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { grundPruefen } from '@/lib/kita/erklaerung'
import { istFassung } from '@/lib/kita/heimwegfassung'
import { erklaerungEntscheiden } from '@/lib/kita/erklaerungsdaten'
import { entscheidungMelden } from '@/lib/kita/elternpost'

export const dynamic = 'force-dynamic'

/**
 * §356 Die Einrichtung entscheidet über eine Erklärung der Eltern.
 *
 *   PATCH { aktion: 'uebernehmen', fassung }
 *   PATCH { aktion: 'ablehnen', grund }
 *
 * Leitung oder Träger, nicht die Fachkraft — wie beim Heimweg in der Akte
 * (§351): Dass ein Kind allein gehen darf, ist eine Erklärung der Eltern,
 * und wer sie in die Akte übernimmt, steht dafür ein.
 *
 * Übernommen wird genau das Erklärte (`erklaerungEntscheiden`). Abgelehnt
 * wird mit einem Satz: Ohne ihn erführen die Eltern nur, DASS — nicht, was
 * fehlt.
 *
 * §360 `fassung` ist der Abdruck des festen Heimwegs, wie die Akte ihn zeigte,
 * als entschieden wurde (die Akte liefert ihn als `heimwegFassung`). Er ist
 * PFLICHT, aus demselben Grund wie beim Speichern in der Akte (§357): Eine
 * Sicherung, die ein Aufrufer weglassen kann, ist keine. Warum es ihn hier
 * braucht, steht bei `erklaerungEntscheiden`.
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const { tag } = jetztImBetrieb()
  const gemeinsam = {
    customerId: k.customerId, id: params.id, standortIds: k.standortIds, userId: k.session.userId, heute: tag,
  }
  let ergebnis
  if (b.aktion === 'uebernehmen') {
    if (!istFassung(b.fassung)) {
      return NextResponse.json({
        error: 'Es fehlt die Angabe, neben welchem Stand der Akte die Erklärung gezeigt wurde. Bitte die Seite neu '
          + 'laden und dann noch einmal entscheiden.',
        grund: 'fassung_fehlt',
      }, { status: 400 })
    }
    ergebnis = await erklaerungEntscheiden({ ...gemeinsam, aktion: 'uebernehmen', gesehen: b.fassung })
  } else if (b.aktion === 'ablehnen') {
    const g = grundPruefen(b.grund)
    if (!g.ok) return NextResponse.json({ error: g.text }, { status: 400 })
    ergebnis = await erklaerungEntscheiden({ ...gemeinsam, aktion: 'ablehnen', grund: g.grund })
  } else {
    return NextResponse.json({ error: 'Unbekannte Aktion.' }, { status: 400 })
  }
  if (!ergebnis.ok) {
    return NextResponse.json({ error: ergebnis.text, grund: ergebnis.grund }, { status: ergebnis.status })
  }

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KindErklaerung', entityId: params.id, customerId: k.customerId,
    // Welche Tage sich in der Akte geändert haben, nicht was dort steht — wie beim Heimweg selbst.
    details: ergebnis.aktion === 'uebernehmen'
      ? { status: 'uebernommen', heimweg: { geaendert: ergebnis.geaendert, entfernt: ergebnis.entfernt } }
      : { status: 'abgelehnt' },
  })
  const eltern = await entscheidungMelden(ergebnis.kind, ergebnis.aktion, ergebnis.sofortEntfallen, getAppOrigin(req))
  return NextResponse.json({
    ok: true, status: ergebnis.aktion === 'uebernehmen' ? 'uebernommen' : 'abgelehnt',
    geaendert: ergebnis.geaendert.length + ergebnis.entfernt.length, benachrichtigt: { eltern },
  })
}
