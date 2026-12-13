import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/session'
import { aboPruefen } from '@/lib/kita/elternpush'
import { BESCHAEFTIGTE_GERAETE_HOECHSTENS } from '@/lib/push'

/**
 * Den Browser eines Beschäftigten für Mitteilungen anmelden (Web-Push).
 *
 * §404 DREI REGELN — und was vorher hier stand
 *
 * (1) DIE PERSON KOMMT AUS DER SITZUNG. Die Anfrage nennt sie zwar (`employeeId`, so schickt es die Seite seit
 *     jeher), aber sie muss die eigene sein. Vorher entschied `assertEmployeeAccess` (§111): Das hielt
 *     Beschäftigte von den Kolleg:innen fern — eine LEITUNG oder Geschäftsführung aber darf an die Daten ihrer
 *     Leute, und damit durfte sie hier ihr EIGENES Gerät als Empfänger für die Mitteilungen einer Beschäftigten
 *     eintragen. Ab dann hätte sie deren Meldungen mitgelesen (wer ihr im Chat schreibt, welche Vertretung
 *     angefragt ist). Die Anmeldung für die App (`/api/push/geraet`, §139) kennt diese Möglichkeit von Anfang an
 *     nicht; jetzt gilt hier dasselbe. Gefunden beim Lesen für §376.
 *
 * (2) NUR ADRESSEN BEKANNTER PUSH-DIENSTE (§376). Die Adresse kommt vom Browser, also von außen, und der Server
 *     ruft sie später AUF. Vorher nahm diese Stelle jede an, solange eine dastand: Ein angemeldetes Konto konnte
 *     den Server damit eine Adresse seiner Wahl aufrufen lassen — auch eine, die nur er erreicht. Es gilt
 *     dieselbe Regel wie für die Geräte der Eltern (`aboPruefen`, §375): https, kein eigener Port, keine
 *     Zugangsdaten, und der Rechner gehört einem der Browser-Hersteller.
 *
 * (3) HÖCHSTENS ZEHN GERÄTE JE PERSON. Vorher gab es keine Grenze; jede Mitteilung ging an alle. Das älteste
 *     macht Platz — abgelehnt wird niemand, der ein elftes Gerät einschaltet.
 */
export async function POST(req: NextRequest) {
  const session = requireRole(req)
  if (session instanceof NextResponse) return session

  const roh = await req.json().catch(() => null) as { employeeId?: unknown; subscription?: unknown } | null
  if (!roh || typeof roh.employeeId !== 'string' || !roh.employeeId || !roh.subscription) {
    return NextResponse.json({ error: 'employeeId und subscription sind erforderlich' }, { status: 400 })
  }

  // (1) Ein Gerät gehört genau der Person, die es anmeldet.
  if (!session.employeeId || roh.employeeId !== session.employeeId) {
    return NextResponse.json({ error: 'Ein Gerät lässt sich nur für die eigene Person anmelden.' }, { status: 403 })
  }
  const employeeId = session.employeeId

  // (2) Erst die Form, dann der Dienst.
  const p = aboPruefen(roh.subscription)
  if (!p.ok) {
    // Ein Dienst, den die Liste nicht kennt, soll dem Betreiber auffallen — nur der Name des Rechners, die
    // Adresse dahinter ist die eines Geräts.
    if (p.code === 'dienst') console.warn(`[push] unbekannter Push-Dienst: ${p.host ?? '(keine lesbare Adresse)'}`)
    return NextResponse.json({
      error: p.code === 'dienst'
        ? 'Dieser Browser nutzt einen Mitteilungsdienst, den das Programm nicht kennt.'
        : 'Die Anmeldung dieses Geräts ist unvollständig.',
      code: p.code,
    }, { status: 400 })
  }

  // Die Adresse gehört zu einem Browser, nicht zu einem Menschen: Meldet sich dort jemand anderes an, wechselt
  // das Gerät zu ihm (§111).
  await prisma.pushSubscription.upsert({
    where: { endpoint: p.abo.endpoint },
    update: { employeeId, p256dh: p.abo.p256dh, auth: p.abo.auth },
    create: { employeeId, endpoint: p.abo.endpoint, p256dh: p.abo.p256dh, auth: p.abo.auth },
  })

  // (3) Die zehn jüngsten bleiben.
  const alle = await prisma.pushSubscription.findMany({
    where: { employeeId }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], select: { id: true },
  })
  if (alle.length > BESCHAEFTIGTE_GERAETE_HOECHSTENS) {
    await prisma.pushSubscription.deleteMany({ where: { id: { in: alle.slice(BESCHAEFTIGTE_GERAETE_HOECHSTENS).map(z => z.id) } } })
  }

  return NextResponse.json({ ok: true })
}
