import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { getAppOrigin } from '@/lib/app-url'
import { requireEltern } from '@/lib/kita/elternzugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { ruecknahmeMelden } from '@/lib/kita/elternpost'

export const dynamic = 'force-dynamic'

/**
 * §308 Eine Abholberechtigung zurücknehmen.
 *
 *   PATCH { aktion: 'widerrufen' }
 *
 * OHNE KENNWORT, und das ist Absicht. Zurücknehmen ist die sichere Richtung:
 * Schlimmstenfalls wird ein Kind einmal nicht an jemanden übergeben, der es
 * hätte abholen dürfen — und die Einrichtung ruft an. Das Gegenteil wäre
 * schlimmer: Ein „ab sofort nicht mehr", das an einem vergessenen Kennwort
 * hängen bleibt.
 *
 * WELCHE EINTRAGUNG
 * Jede NICHT sorgeberechtigte am eigenen Kind — gleich, wer sie eingetragen
 * hat. Jede:r Sorgeberechtigte kann eine Vollmacht zurücknehmen; sind sich
 * zwei darüber nicht einig, klären sie das mit der Einrichtung, und bis
 * dahin wird nicht übergeben.
 *
 * Einen SORGEBERECHTIGTEN Kontakt nimmt hier niemand zurück. Das wäre der
 * eine Elternteil, der den anderen aus der Akte streicht — über das
 * Sorgerecht entscheidet die Einrichtung anhand von Unterlagen.
 *
 * WAS DANACH BLEIBT
 *   War sie bestätigt  → die Zeile bleibt als „widerrufen" stehen. Hat die
 *                         Großmutter im Oktober abgeholt, muss der Oktober
 *                         weiter stimmen.
 *   War sie es nicht   → die Zeile verschwindet. Sie hat nie gegolten, mit
 *                         ihr wurde nie abgeholt; es gibt nichts zu belegen,
 *                         nur den Namen eines Dritten, der nicht mehr
 *                         gebraucht wird.
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  if (b.aktion !== 'widerrufen') {
    return NextResponse.json({ error: 'Unbekannte Aktion.' }, { status: 400 })
  }

  // Das eigene Kind steht in der Abfrage — nicht in einer Prüfung danach.
  const kontakt = await prisma.kindKontakt.findFirst({
    where: {
      id: params.id, customerId: e.customerId,
      kindId: { in: e.kinder.map(k => k.kindId) },
    },
  })
  if (!kontakt) {
    return NextResponse.json({ error: 'Eintragung nicht gefunden' }, { status: 404 })
  }
  if (kontakt.sorgeberechtigt) {
    return NextResponse.json({
      error: 'Sorgeberechtigte ändert nur die Einrichtung. Bitte dort melden.',
    }, { status: 403 })
  }
  if (kontakt.status === 'widerrufen') return NextResponse.json({ ok: true, schonSo: true })

  const galtSchon = kontakt.status === 'bestaetigt'
  if (galtSchon) {
    await prisma.kindKontakt.update({
      where: { id: kontakt.id },
      data: { status: 'widerrufen', widerrufenVon: e.session.userId, widerrufenAm: new Date() },
    })
  } else {
    await prisma.kindKontakt.delete({ where: { id: kontakt.id } })
  }

  await logAudit({
    userId: e.session.userId, userEmail: e.session.email, userRole: e.session.role,
    action: galtSchon ? 'update' : 'delete', entityType: 'KindKontakt', entityId: kontakt.id,
    customerId: e.customerId,
    details: { kindId: kontakt.kindId, durch: 'eltern', aktion: 'widerrufen', galtSchon },
  })

  const kind = await prisma.kind.findUnique({
    where: { id: kontakt.kindId },
    select: { id: true, vorname: true, customerId: true, locationId: true },
  })
  if (kind) {
    const { tag } = jetztImBetrieb()
    await ruecknahmeMelden(kind, {
      durch: 'eltern', vonUserId: e.session.userId, galtSchon,
      basis: getAppOrigin(req), tag,
    }).catch(() => undefined)
  }

  return NextResponse.json({ ok: true, entfernt: !galtSchon })
}
