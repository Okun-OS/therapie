import { NextRequest, NextResponse } from 'next/server'
import { karriereSeite } from '@/lib/karriere'
import { getAppOrigin } from '@/lib/app-url'
import { stellenFeedXml } from '@/lib/stellenfeed'

export const dynamic = 'force-dynamic'

/**
 * §148 Der Stellenfeed für die Börsen.
 *
 * WARUM XML UND KEINE API-ANBINDUNG
 * Weil es der einzige Weg ist, der ohne Vertrag funktioniert. Indeed,
 * StepStone, kimeta und die Bundesagentur lesen alle eine XML-Datei von einer
 * Adresse, die man ihnen nennt — man trägt den Link einmal ein, und ab da
 * holen sie sich die Anzeigen selbst. Eine echte Schnittstelle gibt es bei
 * jedem von ihnen auch, aber nur gegen Anmeldung, Schlüssel und in drei
 * verschiedenen Formaten. Der Feed ist das, was ein kleiner Träger am Montag
 * einrichten kann.
 *
 * DAS FORMAT
 * Das „Indeed XML feed"-Schema — `<source><job>…`. Es ist das am weitesten
 * verbreitete; die anderen Börsen lesen es ebenfalls oder verlangen nur
 * geringe Abweichungen.
 *
 * §295 Die Abbildung selbst steht in `src/lib/stellenfeed.ts` und nicht mehr
 * hier. Hier wurde sie aus den Daten zusammengeschrieben, und damit war sie
 * nur prüfbar, indem man einen Server startet und eine Adresse abruft. Das
 * hat gereicht, solange der Feed fünf Felder hatte; mit Gehalt, Beginn,
 * Befristung und Wochenstunden reicht es nicht mehr.
 */
export async function GET(
  req: NextRequest, { params }: { params: { kunde: string } },
) {
  const seite = await karriereSeite(params.kunde)
  if (!seite) return new NextResponse('Nicht gefunden', { status: 404 })

  const xml = stellenFeedXml(
    seite.stellen,
    {
      name: seite.betrieb,
      strasse: seite.adresse.strasse,
      plz: seite.adresse.plz,
      ort: seite.adresse.ort,
    },
    getAppOrigin(req),
    params.kunde,
  )

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      // Die Börsen holen den Feed mehrmals täglich; eine Viertelstunde
      // Zwischenspeicher nimmt Last, ohne dass eine Anzeige lange fehlt.
      'Cache-Control': 'public, max-age=900',
    },
  })
}
