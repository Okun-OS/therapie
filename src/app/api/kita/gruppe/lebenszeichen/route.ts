import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, KITA_TEAM } from '@/lib/kita/zugang'
import { GERAET_CODES } from '@/lib/kita/geraet'
import { GERAET_TEXT } from '@/lib/kita/geraetezugang'

export const dynamic = 'force-dynamic'

/**
 * §383 Das Lebenszeichen des Gruppengeräts.
 *
 *   POST /api/kita/gruppe/lebenszeichen
 *
 * WOZU
 * Ein Gerät ist fünf Minuten nach der letzten BERÜHRUNG wieder zu. Der Server
 * sieht aber nur Anfragen: Wer die Liste liest oder darin blättert, fragt
 * nichts. Ohne dieses Lebenszeichen stünde sie nach fünf Minuten vor einem
 * gesperrten Bildschirm, obwohl sie das Tablet die ganze Zeit in der Hand
 * hatte. Die Seite schickt es, wenn jemand tippt — höchstens alle halbe
 * Minute (`lebenszeichenFaellig`).
 *
 * WAS HIER GESCHIEHT: NICHTS
 * Verlängert wird in `requireKita` (genauer: in `geraetesitzung`, Schritt 8) —
 * an derselben Stelle wie bei jedem anderen Weg und nach denselben Prüfungen:
 * das Gerät, die Marke des Browsers, die Person dahinter. Diese Datei fügt
 * dem nichts hinzu und kann deshalb auch nichts davon auslassen. Zurück
 * kommt, bis wann das Gerät jetzt offen ist — und die Uhrzeit des Servers
 * dazu, damit die Seite mit der Dauer rechnet und nicht mit der Uhr eines
 * Tablets, die falsch gehen kann.
 *
 * Kein Kind, keine Gruppe, keine Zeile im Zugriffsprotokoll: Hier wird nichts
 * geöffnet.
 *
 * OHNE GERÄT
 * Eine angemeldete Fachkraft an ihrem eigenen Telefon hat nichts zu
 * verlängern (400).
 */
export async function POST(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k
  if (!k.geraet) {
    return NextResponse.json({ error: 'Ein Lebenszeichen gibt es nur am Gruppengerät.' }, { status: 400 })
  }

  const zeile = await prisma.kitaGeraet.findUnique({
    where: { id: k.geraet.id }, select: { entsperrtBis: true },
  })
  const jetzt = new Date()
  // Zwischen der Prüfung oben und dieser Zeile kann jemand „Fertig" getippt haben — dann ist es zu, und das ist die Antwort.
  if (!zeile?.entsperrtBis || zeile.entsperrtBis.getTime() <= jetzt.getTime()) {
    return NextResponse.json({ error: GERAET_TEXT.gesperrt, code: GERAET_CODES.gesperrt }, { status: 423 })
  }
  return NextResponse.json({ ok: true, bis: zeile.entsperrtBis.toISOString(), jetzt: jetzt.toISOString() })
}
