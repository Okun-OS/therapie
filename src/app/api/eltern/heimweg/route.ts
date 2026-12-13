import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { getAppOrigin } from '@/lib/app-url'
import { requireEltern } from '@/lib/kita/elternzugang'
import { kennwortBestaetigen } from '@/lib/kita/elternkennwort'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { kitaEntschluesseln } from '@/lib/kita/kinderschluessel'
import { heimwegPruefen } from '@/lib/kita/heimweg'
import { namePruefen, type HeimwegFuerEltern } from '@/lib/kita/erklaerung'
import { erklaerungEinreichen, erklaerungenVon, gefuehrterName } from '@/lib/kita/erklaerungsdaten'
import { erklaerungMelden } from '@/lib/kita/elternpost'

export const dynamic = 'force-dynamic'

/**
 * §356 Eltern erklären den festen Heimweg ihres Kindes.
 *
 *   GET                                          was gilt, was wartet, was war
 *   POST { kindId, heimweg: [...], name, passwort }   einreichen
 *
 * §1 EINREICHEN IST NICHT EINTRAGEN
 * Aus der Erklärung wird erst ein Heimweg, wenn die Einrichtung sie
 * übernimmt (`PATCH /api/kita/erklaerungen/[id]`). Bis dahin gilt, was in der
 * Akte steht — mit EINER Ausnahme: Wo die Eltern ein „geht allein" nicht mehr
 * erklären, entfällt es mit dem Einreichen (`erklaerung.ts`, §3).
 *
 * §2 ERST DIE REGELN, DANN DAS KENNWORT
 * Wie bei der Dauervollmacht (§308): Eine Eingabe, die ohnehin nicht
 * gespeichert würde, soll keinen Versuch kosten.
 *
 * §3 WAS IM PROTOKOLL STEHT
 * Dass erklärt wurde und für welche Tage etwas sofort entfiel — nicht, was
 * erklärt wurde. Die Woche liegt verschlüsselt bei der Erklärung.
 */
export async function GET(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  const ids = e.kinder.map(k => k.kindId)
  const [kinder, heimwege, erklaerungen, kontakte] = await Promise.all([
    prisma.kind.findMany({
      where: { id: { in: ids }, customerId: e.customerId },
      select: { id: true, vorname: true }, orderBy: [{ vorname: 'asc' }, { id: 'asc' }],
    }),
    prisma.kindHeimweg.findMany({
      where: { kindId: { in: ids }, customerId: e.customerId }, orderBy: { wochentag: 'asc' },
    }),
    erklaerungenVon(e.customerId, ids),
    prisma.kindKontakt.findMany({
      where: { id: { in: e.kinder.map(k => k.kontaktId) } }, select: { id: true, nameVerschluesselt: true },
    }),
  ])

  return NextResponse.json({
    // §361 Die Form teilt sich die Route mit der Seite (`HeimwegFuerEltern`).
    kinder: kinder.map((kind): HeimwegFuerEltern => {
      const kontaktId = e.kinder.find(k => k.kindId === kind.id)?.kontaktId
      const eigene = erklaerungen.filter(x => x.kindId === kind.id)
        // Das Konto der anderen Seite geht die Seite nichts an — nur, ob es das eigene war.
        .map(({ userId, ...rest }) => ({ ...rest, vonMir: userId === e.session.userId }))
      return {
        kindId: kind.id, vorname: kind.vorname,
        // Der Name, mit dem zu unterschreiben ist (§2 in `erklaerung.ts`).
        meinName: kitaEntschluesseln(kontakte.find(k => k.id === kontaktId)?.nameVerschluesselt),
        heimweg: heimwege.filter(h => h.kindId === kind.id).map(h => ({
          wochentag: h.wochentag, um: h.um, art: h.art, hinweis: kitaEntschluesseln(h.hinweisVerschluesselt),
        })),
        offen: eigene.find(x => x.status === 'eingereicht') ?? null,
        verlauf: eigene.filter(x => x.status !== 'eingereicht'),
      }
    }),
  })
}

export async function POST(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string, status = 400, mehr: object = {}) =>
    NextResponse.json({ error: text, ...mehr }, { status })

  // Ein fremdes Kind und eines, das es nicht gibt, sehen gleich aus.
  const eigenes = typeof b.kindId === 'string' ? e.kinder.find(k => k.kindId === b.kindId) : undefined
  if (!eigenes) return fehler('Kind nicht gefunden', 404)

  const p = heimwegPruefen(b.heimweg)
  if (!p.ok) return fehler(p.text)
  const n = namePruefen(b.name, await gefuehrterName(eigenes.kontaktId))
  if (!n.ok) return fehler(n.text, 400, { code: n.code })

  const abgewiesen = await kennwortBestaetigen(req, e, b.passwort, {
    entityType: 'KindErklaerung', wo: 'Heimweg erklären',
    bitte: 'Bitte bestätigen Sie die Erklärung mit Ihrem Kennwort.',
  })
  if (abgewiesen) return abgewiesen

  const { tag } = jetztImBetrieb()
  const ergebnis = await erklaerungEinreichen({
    customerId: e.customerId, kindId: eigenes.kindId, userId: e.session.userId,
    name: n.name, woche: p.woche, heute: tag,
  })
  if (!ergebnis.ok) return fehler(ergebnis.text, ergebnis.status, { grund: ergebnis.grund })

  await logAudit({
    userId: e.session.userId, userEmail: e.session.email, userRole: e.session.role,
    action: 'create', entityType: 'KindErklaerung', entityId: ergebnis.id, customerId: e.customerId,
    details: { art: 'heimweg', sofortEntfallen: ergebnis.sofortEntfallen, ersetzt: ergebnis.ersetzt },
  })
  const post = await erklaerungMelden(ergebnis.kind, {
    vonUserId: e.session.userId, sofort: ergebnis.sofortEntfallen.length > 0,
    basis: getAppOrigin(req), tag,
  })
  return NextResponse.json({
    ok: true, id: ergebnis.id, sofortEntfallen: ergebnis.sofortEntfallen, ersetzt: ergebnis.ersetzt,
    benachrichtigt: post,
  }, { status: 201 })
}
