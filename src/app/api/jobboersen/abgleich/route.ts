import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole, resolveCustomerId } from '@/lib/session'
import { entschluesseln } from '@/lib/geheimnis'
import { boerse, stelleZuAnzeige, istBoersenId, type StelleKurz } from '@/lib/jobboerse'
import { anzeigenHolen, BoersenFehler } from '@/lib/jobboerse-abruf'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * §292 Die Anzeigen der Börsen holen und ablegen.
 *
 *   POST /api/jobboersen/abgleich          alle eingerichteten Börsen
 *   POST /api/jobboersen/abgleich          { boerse: 'yourfirm' }  nur eine
 *
 * WARUM ABLEGEN UND NICHT DURCHREICHEN
 * Die Börsen rechnen tagesaktuell ab; die Zahlen ändern sich also höchstens
 * einmal am Tag. Eine fremde Schnittstelle bei jedem Seitenaufruf zu fragen
 * wäre langsam für uns und unhöflich gegenüber dem Anbieter — und bei
 * dessen Störung stünde unsere Seite leer, statt den letzten Stand zu
 * zeigen.
 *
 * WAS DABEI MIT FEHLERN PASSIERT
 * Eine Börse, die nicht antwortet, bricht nicht den ganzen Abgleich ab. Jede
 * wird für sich versucht, und was schiefging, steht hinterher am Zugang und
 * in der Antwort. Drei Börsen, von denen eine streikt, sollen zwei
 * aktualisierte Ergebnisse liefern und nicht null.
 */
export async function POST(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  const customerId = await resolveCustomerId(session)
  if (!customerId) {
    return NextResponse.json({ error: 'Dieser Zugang gehört zu keinem Unternehmen.' },
      { status: 400 })
  }

  const body = await req.json().catch(() => ({})) as { boerse?: string }
  const nurEine = istBoersenId(body.boerse) ? body.boerse : null

  const zugaenge = await prisma.jobboersenZugang.findMany({
    where: { customerId, aktiv: true, ...(nurEine ? { boerse: nurEine } : {}) },
  })
  if (zugaenge.length === 0) {
    return NextResponse.json({
      ergebnisse: [],
      hinweis: 'Für dieses Unternehmen ist keine Jobbörse eingerichtet.',
    })
  }

  /*
   * Die eigenen Stellen einmal laden — für die Zuordnung. Geschlossene
   * gehören dazu: Eine Anzeige kann noch laufen, während die Stelle bei uns
   * längst besetzt ist, und gerade dann will man die Zahlen sehen.
   */
  const stellen: StelleKurz[] = (await prisma.stelle.findMany({
    where: { customerId },
    select: { id: true, titel: true, ort: true },
  }))

  const ergebnisse: Array<{
    boerse: string; name: string; ok: boolean
    anzeigen?: number; zugeordnet?: number; gemeldet?: number
    abgeschnitten?: boolean; fehler?: string
  }> = []

  for (const z of zugaenge) {
    const b = boerse(z.boerse)
    if (!b) continue
    const name = b.name

    const schluessel = entschluesseln(z.schluessel)
    if (!schluessel) {
      /*
       * Das passiert, wenn `SESSION_SECRET` gewechselt wurde. Der Schlüssel
       * ist dann unlesbar — und das muss dastehen, statt als „keine
       * Anzeigen" durchzugehen.
       */
      const fehler = `${name}: Der hinterlegte Schlüssel lässt sich nicht mehr lesen. `
        + 'Bitte neu eintragen.'
      await prisma.jobboersenZugang.update({
        where: { id: z.id }, data: { letzterFehler: fehler },
      })
      ergebnisse.push({ boerse: z.boerse, name, ok: false, fehler })
      continue
    }

    if (!z.accountId) {
      const fehler = `${name}: Es ist kein Konto hinterlegt. Bitte den Schlüssel `
        + 'noch einmal speichern.'
      await prisma.jobboersenZugang.update({
        where: { id: z.id }, data: { letzterFehler: fehler },
      })
      ergebnisse.push({ boerse: z.boerse, name, ok: false, fehler })
      continue
    }

    try {
      const { anzeigen, gemeldet, abgeschnitten } =
        await anzeigenHolen(b, schluessel, { accountId: z.accountId })

      let zugeordnet = 0
      for (const a of anzeigen) {
        const stelleId = stelleZuAnzeige(a, stellen)
        if (stelleId) zugeordnet++
        const daten = {
          customerId, boerse: b.id, jobId: a.jobId,
          accountId: a.accountId, accountName: a.accountName,
          externalOrderNr: a.externalOrderNr,
          titel: a.jobTitle, firma: a.company, ort: a.location,
          laufzeitVon: a.fromDate, laufzeitBis: a.toDate,
          link: a.displayLink, hatZusatz: a.hasAddons,
          eingeblendet: a.zaehler.eingeblendet,
          geoeffnet: a.zaehler.geoeffnet,
          gelesen: a.zaehler.gelesen,
          begonnen: a.zaehler.begonnen,
          abgeschickt: a.zaehler.abgeschickt,
          stelleId,
          geholtAm: new Date(),
        }
        await prisma.jobboersenAnzeige.upsert({
          where: {
            customerId_boerse_jobId: { customerId, boerse: b.id, jobId: a.jobId },
          },
          create: daten,
          update: daten,
        })
      }

      /*
       * Was die Börse nicht mehr nennt, ist dort weg. Es hier stehenzulassen
       * hieße, eine Anzeige zu zeigen, die es nicht mehr gibt — mit Zahlen,
       * die nie wieder steigen.
       *
       * ABER NUR beim vollständigen Abruf. Wurde abgeschnitten, fehlt uns
       * womöglich eine Seite, und dann würden wir Lebendes löschen.
       */
      if (!abgeschnitten) {
        await prisma.jobboersenAnzeige.deleteMany({
          where: {
            customerId, boerse: b.id,
            jobId: { notIn: anzeigen.map(a => a.jobId) },
          },
        })
      }

      await prisma.jobboersenZugang.update({
        where: { id: z.id },
        data: { zuletztGeholt: new Date(), letzterFehler: null },
      })
      ergebnisse.push({
        boerse: z.boerse, name, ok: true,
        anzeigen: anzeigen.length, zugeordnet, gemeldet, abgeschnitten,
      })
    } catch (fehler) {
      const text = fehler instanceof BoersenFehler
        ? fehler.klartext
        : `${name}: Der Abruf ist fehlgeschlagen.`
      await prisma.jobboersenZugang.update({
        where: { id: z.id }, data: { letzterFehler: text },
      })
      ergebnisse.push({ boerse: z.boerse, name, ok: false, fehler: text })
    }
  }

  return NextResponse.json({ ergebnisse })
}
