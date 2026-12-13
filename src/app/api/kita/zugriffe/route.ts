import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, nurTraeger, kindHolen } from '@/lib/kita/zugang'
import { istDatum, freitext } from '@/lib/kita/kinderdaten'

export const dynamic = 'force-dynamic'

/** Der längste Zeitraum einer Einsicht ohne Bezug auf ein Kind, in Tagen. */
const HOECHSTER_ZEITRAUM_TAGE = 31
/** Steht an einer Zeile ein Gerät, das es nicht mehr gibt: Dass es EIN Gerät war, bleibt wahr. */
const GERAET_UNBEKANNT = 'ein Gruppengerät, das es nicht mehr gibt'

/**
 * §300 Das Zugriffsprotokoll lesen — aus gegebenem Anlass.
 *
 *   GET /api/kita/zugriffe?grund=…&kindId=…
 *   GET /api/kita/zugriffe?grund=…&von=…&bis=…        (höchstens 31 Tage)
 *
 * DREI BEDINGUNGEN, DAMIT DARAUS KEINE ÜBERWACHUNG WIRD
 *
 *   1. Nur die Träger-Ebene. Nicht die Gruppenleitung im Alltag, nicht die
 *      Standortleitung nebenbei — und nicht OKUN: Diese Schnittstelle liegt
 *      hinter `requireKita`, und dort steht die Rolle `okun` in keiner Liste.
 *
 *   2. Nur mit Anlass. Ohne Begründung gibt es keine Antwort, und die
 *      Begründung steht hinterher im Protokoll — mit dem, der gefragt hat.
 *      Wer nachsieht, wird selbst gesehen.
 *
 *   3. Nur ein Ausschnitt. Entweder zu EINEM Kind („wer hat Mias Kontakte
 *      geöffnet") oder ein Zeitraum von höchstens einem Monat. Was es nicht
 *      gibt: eine Auswertung je Fachkraft. „Wer schaut wie oft" ist die
 *      Frage, für die dieses Protokoll nicht da ist — deshalb lässt es sich
 *      auch nicht nach Person filtern oder sortieren.
 *
 * Wo es einen Betriebsrat gibt, ist dieses Protokoll mitbestimmungspflichtig
 * (§87 Abs. 1 Nr. 6 BetrVG).
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, ['company'])
  if (k instanceof NextResponse) return k
  const gesperrt = nurTraeger(k)
  if (gesperrt) return gesperrt

  const { searchParams } = new URL(req.url)
  const fehler = (text: string, status = 400) =>
    NextResponse.json({ error: text }, { status })

  const grund = freitext(searchParams.get('grund'), 300)
  if (!grund.ok || !grund.wert || grund.wert.length < 10) {
    return fehler('Das Zugriffsprotokoll wird nur aus gegebenem Anlass geöffnet. '
      + 'Bitte nennen Sie den Anlass (mindestens zehn Zeichen).')
  }

  const kindId = searchParams.get('kindId')
  const von = searchParams.get('von')
  const bis = searchParams.get('bis')
  let wo: { kindId: string } | { am: { gte: Date; lt: Date } }

  if (kindId) {
    const kind = await kindHolen(k, kindId)
    if (kind instanceof NextResponse) return kind
    wo = { kindId: kind.id }
  } else {
    if (!istDatum(von) || !istDatum(bis)) {
      return fehler('Bitte ein Kind oder einen Zeitraum (von, bis) angeben.')
    }
    if (bis < von) return fehler('Der letzte Tag liegt vor dem ersten.')
    const a = Date.parse(`${von}T00:00:00Z`)
    const e = Date.parse(`${bis}T00:00:00Z`) + 86400000
    if ((e - a) / 86400000 > HOECHSTER_ZEITRAUM_TAGE) {
      return fehler(`Der Zeitraum umfasst höchstens ${HOECHSTER_ZEITRAUM_TAGE} Tage.`)
    }
    wo = { am: { gte: new Date(a), lt: new Date(e) } }
  }

  const zeilen = await prisma.kitaZugriff.findMany({
    where: { customerId: k.customerId, ...wo },
    orderBy: { am: 'desc' }, take: 500,
  })

  const [konten, einheiten, geraete] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: Array.from(new Set(zeilen.map(z => z.userId))) } },
      select: { id: true, name: true },
    }),
    prisma.planningUnit.findMany({
      where: { id: { in: Array.from(new Set(zeilen.map(z => z.unitId).filter(Boolean))) as string[] } },
      select: { id: true, name: true },
    }),
    // §385 An welchem Gruppengerät — auch ein ausgeschaltetes bleibt stehen, solange das Protokoll es nennt (§382).
    prisma.kitaGeraet.findMany({
      where: {
        customerId: k.customerId,
        id: { in: Array.from(new Set(zeilen.map(z => z.geraetId).filter(Boolean))) as string[] },
      },
      select: { id: true, bezeichnung: true },
    }),
  ])

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'export', entityType: 'KitaZugriffsprotokoll', customerId: k.customerId,
    details: {
      grund: grund.wert,
      ...(kindId ? { kindId } : { von, bis }),
      zeilen: zeilen.length,
    },
  })

  return NextResponse.json({
    zeilen: zeilen.map(z => ({
      am: z.am,
      art: z.art,
      // Ein Konto, das es nicht mehr gibt, oder eine anonymisierte Zeile:
      // Der Zugriff bleibt eine Tatsache, die Person dahinter nicht.
      wer: konten.find(c => c.id === z.userId)?.name ?? 'nicht mehr zuzuordnen',
      gruppe: z.unitId ? einheiten.find(e => e.id === z.unitId)?.name ?? null : null,
      /*
       * §385 `null` heißt: am eigenen Zugang, mit Passwort. Ein Name heißt:
       * am Tablet im Gruppenraum, mit einer PIN — das ist eine andere Art von
       * Nachweis (vier Ziffern, und das Tablet kann offen liegen geblieben
       * sein), und wer das Protokoll aus einem Anlass liest, muss es wissen.
       */
      geraet: z.geraetId ? geraete.find(g => g.id === z.geraetId)?.bezeichnung ?? GERAET_UNBEKANNT : null,
      mitKind: !!z.kindId,
    })),
    gekuerzt: zeilen.length === 500,
  })
}
