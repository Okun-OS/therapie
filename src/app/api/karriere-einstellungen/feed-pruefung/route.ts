import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole, resolveCustomerId } from '@/lib/session'
import { getAppOrigin } from '@/lib/app-url'
import { feedBefund, anschreiben } from '@/lib/feedpruefung'
import { stellenFeedXml, type FeedStelle } from '@/lib/stellenfeed'

export const dynamic = 'force-dynamic'

/**
 * §296 Den eigenen Stellenfeed prüfen, bevor man ihn einer Börse schickt.
 *
 *   GET /api/karriere-einstellungen/feed-pruefung
 *
 * WARUM NEBEN DEN EINSTELLUNGEN UND NICHT UNTER /api/karriere
 * Weil dort `[kunde]` liegt — eine öffentliche, dynamische Adresse ohne
 * Anmeldung. Ein angemeldeter Weg direkt daneben, der sich nur dadurch
 * abgrenzt, dass Next.js den festen Namen vor dem Platzhalter nimmt, ist
 * eine Falle für den Nächsten, der dort etwas umbenennt.
 *
 * WARUM NICHT DEN ÖFFENTLICHEN FEED ABRUFEN
 * Weil ein Abruf der eigenen Adresse zweierlei nicht beantworten kann. Sie
 * liefert 404, wenn etwas fehlt — und 404 sagt nicht, WAS fehlt; genau das
 * ist die Frage. Und ein Server, der sich selbst über HTTP aufruft, braucht
 * dafür seine eigene äußere Adresse, die in der Entwicklung eine andere ist
 * als im Betrieb. Beides vermeidet dieser Weg: Hier werden dieselben Daten
 * gelesen und dieselbe Abbildung aufgerufen wie im öffentlichen Feed.
 *
 * WER DAS DARF
 * Dieselbe Ebene wie die Karriereseite selbst. Der Befund nennt Anzeigen
 * dieses Betriebs beim Namen; das geht niemanden sonst etwas an.
 */
export async function GET(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  const customerId = await resolveCustomerId(session)
  if (!customerId) {
    return NextResponse.json({ error: 'Dieser Zugang gehört zu keinem Unternehmen.' },
      { status: 400 })
  }

  const e = await prisma.orgSettings.findUnique({
    where: { customerId },
    select: {
      organizationName: true, karriereSlug: true, karriereAktiv: true,
      karriereImpressum: true, strasse: true, plz: true, ort: true,
    },
  })
  if (!e) {
    return NextResponse.json({ error: 'Für dieses Unternehmen gibt es keine Einstellungen.' },
      { status: 404 })
  }

  const stellen = await prisma.stelle.findMany({
    where: { customerId, status: 'veroeffentlicht' },
    orderBy: [{ veroeffentlichtAm: 'desc' }, { titel: 'asc' }],
    select: {
      id: true, titel: true, slug: true, ort: true, plz: true, umfang: true,
      stundenProWoche: true, befristung: true, befristetBis: true, beginn: true,
      beschreibung: true, aufgaben: true, profil: true, wirBieten: true,
      verguetungVon: true, verguetungBis: true, verguetungZeit: true,
      veroeffentlichtAm: true,
    },
  })

  const betrieb = {
    name: e.organizationName,
    strasse: e.strasse, plz: e.plz, ort: e.ort,
  }
  const befund = feedBefund(
    { slug: e.karriereSlug, aktiv: e.karriereAktiv, impressum: e.karriereImpressum },
    stellen as FeedStelle[],
    betrieb,
  )

  const basis = getAppOrigin(req)
  const feedUrl = e.karriereSlug
    ? `${basis}/karriere/${e.karriereSlug}/stellen.xml`
    : null

  /*
   * Der erzeugte Feed geht MIT zurück — aber nur als Vorschau, gekürzt.
   *
   * Wer einen Feed an einen fremden Dienst schickt, soll vorher sehen
   * können, was darin steht. Die Kürzung ist kein Geiz: Ein Betrieb mit
   * sechzig Anzeigen schickte sonst ein halbes Megabyte in eine Maske, in
   * der ohnehin niemand weiter als bis zur zweiten Anzeige liest.
   */
  const xml = feedUrl
    ? stellenFeedXml(stellen as FeedStelle[], betrieb, basis, e.karriereSlug!)
    : null
  const VORSCHAU_ZEICHEN = 4000

  return NextResponse.json({
    ...befund,
    feedUrl,
    betrieb: e.organizationName,
    vorschau: xml ? xml.slice(0, VORSCHAU_ZEICHEN) : null,
    vorschauGekuerzt: !!xml && xml.length > VORSCHAU_ZEICHEN,
    groesseBytes: xml ? Buffer.byteLength(xml, 'utf8') : 0,
    anschreiben: feedUrl
      ? anschreiben(e.organizationName, feedUrl, befund.anzahl)
      : null,
  })
}
