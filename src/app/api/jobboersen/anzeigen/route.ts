import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole, resolveCustomerId } from '@/lib/session'
import { boerse, bewerbungsquote, laeuftNoch, istBoersenId } from '@/lib/jobboerse'

export const dynamic = 'force-dynamic'

/**
 * §292 Was zuletzt von den Börsen geholt wurde.
 *
 *   GET /api/jobboersen/anzeigen?boerse=…&stelleId=…&nurLaufende=1
 *
 * Liest NUR aus der eigenen Ablage. Der Abruf bei den Börsen passiert in
 * `/api/jobboersen/abgleich` — getrennt, weil eine Seite, die beim Öffnen
 * drei fremde Schnittstellen befragt, langsam ist und bei deren Störung
 * leer bleibt.
 */
export async function GET(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  const customerId = await resolveCustomerId(session)
  if (!customerId) {
    return NextResponse.json({ error: 'Dieser Zugang gehört zu keinem Unternehmen.' },
      { status: 400 })
  }

  const p = req.nextUrl.searchParams
  const nurBoerse = p.get('boerse')
  const stelleId = p.get('stelleId')
  const nurLaufende = p.get('nurLaufende') === '1'

  const zeilen = await prisma.jobboersenAnzeige.findMany({
    where: {
      customerId,
      ...(istBoersenId(nurBoerse) ? { boerse: nurBoerse } : {}),
      ...(stelleId ? { stelleId } : {}),
    },
    orderBy: [{ laufzeitBis: 'desc' }, { titel: 'asc' }],
  })

  const heute = new Date().toISOString().slice(0, 10)

  const anzeigen = zeilen
    .map(z => {
      const zaehler = {
        eingeblendet: z.eingeblendet, geoeffnet: z.geoeffnet,
        gelesen: z.gelesen, begonnen: z.begonnen, abgeschickt: z.abgeschickt,
      }
      return {
        id: z.id,
        boerse: z.boerse,
        boersenName: boerse(z.boerse)?.name ?? z.boerse,
        jobId: z.jobId,
        titel: z.titel,
        firma: z.firma,
        ort: z.ort,
        link: z.link,
        laufzeitVon: z.laufzeitVon,
        laufzeitBis: z.laufzeitBis,
        hatZusatz: z.hatZusatz,
        kontoName: z.accountName,
        bestellnummer: z.externalOrderNr,
        stelleId: z.stelleId,
        zaehler,
        /*
         * §292 Die Quote wird HIER gerechnet und nicht abgelegt: Sie ergibt
         * sich vollständig aus zwei Zählern. Eine abgelegte Quote wäre eine
         * dritte Zahl, die zu den beiden anderen passen muss — und
         * irgendwann nicht mehr passt.
         */
        quote: bewerbungsquote(zaehler),
        laeuft: laeuftNoch(
          { fromDate: z.laufzeitVon, toDate: z.laufzeitBis }, heute),
        geholtAm: z.geholtAm,
      }
    })
    .filter(a => !nurLaufende || a.laeuft)

  /* Eine Summe über alle — die Frage „was bringt uns das" in einer Zeile. */
  const summe = anzeigen.reduce((s, a) => ({
    eingeblendet: s.eingeblendet + a.zaehler.eingeblendet,
    geoeffnet: s.geoeffnet + a.zaehler.geoeffnet,
    gelesen: s.gelesen + a.zaehler.gelesen,
    begonnen: s.begonnen + a.zaehler.begonnen,
    abgeschickt: s.abgeschickt + a.zaehler.abgeschickt,
  }), { eingeblendet: 0, geoeffnet: 0, gelesen: 0, begonnen: 0, abgeschickt: 0 })

  return NextResponse.json({
    anzeigen,
    summe: { ...summe, quote: bewerbungsquote(summe) },
  })
}
