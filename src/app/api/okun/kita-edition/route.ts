import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/session'
import { logAudit } from '@/lib/audit'
import { kinderschluesselEingerichtet } from '@/lib/kita/kinderschluessel'
import { kitaBestand, kitaDatenEntfernen } from '@/lib/kita/loeschkonzept'

export const dynamic = 'force-dynamic'

/**
 * §299 Die Kita-Edition je Kunde freischalten — auf Knopfdruck, durch OKUN.
 *
 *   GET    /api/okun/kita-edition                        alle Kunden mit Stand
 *   PATCH  /api/okun/kita-edition  { customerId, aktiv }  umschalten
 *   DELETE /api/okun/kita-edition  { customerId, bestaetigung }
 *                                  die Kinderdaten eines Kunden endgültig entfernen
 *
 * WARUM EINE EIGENE SCHNITTSTELLE
 * `PATCH /api/customers/[id]` reicht seinen Rumpf an die Datenbank durch.
 * Über diesen Weg ließe sich der Schalter umlegen, ohne dass irgendetwas
 * geprüft oder festgehalten würde. Das Freischalten ist aber eine
 * Entscheidung mit Folgen: Ab dann werden Daten von Kindern verarbeitet. Es
 * braucht eine Prüfung (ist der Schlüssel da?) und eine Spur im Protokoll —
 * deshalb steht es hier, und `updateCustomer` fasst das Feld nicht mehr an.
 *
 * WAS OKUN HIER NICHT KANN
 * Kinderdaten sehen. Diese Schnittstelle kennt den Schalter und eine ZAHL
 * (wie viele Kinder ein Kunde gespeichert hat) — keinen Namen. Unter
 * `/api/kita` steht die Rolle `okun` in keiner Liste — es gibt keinen
 * zweiten Weg hinein, auch nicht zur Fehlersuche.
 */
export async function GET(req: NextRequest) {
  const session = requireRole(req, ['okun'])
  if (session instanceof NextResponse) return session

  const kunden = await prisma.customer.findMany({
    where: { deletedAt: null },
    select: { id: true, name: true, kitaEdition: true },
    orderBy: { name: 'asc' },
  })
  const zahlen = await prisma.kind.groupBy({ by: ['customerId'], _count: { _all: true } })
  return NextResponse.json({
    kunden: kunden.map(k => ({
      ...k,
      // Die Zahl der Kinder — damit sichtbar ist, wo eine abgeschaltete
      // Edition noch Daten hinterlassen hat.
      kinder: zahlen.find(z => z.customerId === k.id)?._count._all ?? 0,
    })),
    // Ein Ja oder Nein — nie der Schlüssel selbst und nie seine Länge.
    schluesselEingerichtet: kinderschluesselEingerichtet(),
  })
}

export async function PATCH(req: NextRequest) {
  const session = requireRole(req, ['okun'])
  if (session instanceof NextResponse) return session

  const body = await req.json().catch(() => ({})) as {
    customerId?: unknown; aktiv?: unknown
  }
  if (typeof body.customerId !== 'string' || !body.customerId) {
    return NextResponse.json({ error: 'customerId fehlt' }, { status: 400 })
  }
  if (typeof body.aktiv !== 'boolean') {
    // „aktiv": "false" wäre als Zeichenkette wahr. Deshalb streng.
    return NextResponse.json({ error: 'aktiv muss true oder false sein' }, { status: 400 })
  }

  const kunde = await prisma.customer.findUnique({
    where: { id: body.customerId },
    select: { id: true, name: true, kitaEdition: true },
  })
  if (!kunde) return NextResponse.json({ error: 'Kunde nicht gefunden' }, { status: 404 })

  /*
   * Ohne Schlüssel wird nicht freigeschaltet.
   *
   * Sonst stünde beim Kunden „Kita-Edition" im Menü, und der erste Versuch,
   * einen Abholberechtigten einzutragen, scheiterte — mitten in der
   * Einrichtung, vor dem Träger. Der Schlüssel gehört in Railway
   * (`KITA_SCHLUESSEL`, mindestens 32 Zeichen), nicht in einen Chat.
   *
   * Abschalten geht immer: Eine Tür, die sich ohne Schlüssel nicht mehr
   * schließen lässt, wäre die Falle aus §288 in anderer Gestalt.
   */
  if (body.aktiv && !kinderschluesselEingerichtet()) {
    return NextResponse.json({
      error: 'Der Schlüssel für die Kinderdaten ist nicht eingerichtet. In '
        + 'Railway die Variable KITA_SCHLUESSEL setzen (mindestens 32 '
        + 'zufällige Zeichen) und neu ausrollen — erst dann lässt sich die '
        + 'Kita-Edition freischalten.',
      code: 'KITA_SCHLUESSEL_FEHLT',
    }, { status: 409 })
  }

  if (kunde.kitaEdition === body.aktiv) {
    return NextResponse.json({ kunde, unveraendert: true })
  }

  const neu = await prisma.customer.update({
    where: { id: kunde.id },
    data: { kitaEdition: body.aktiv },
    select: { id: true, name: true, kitaEdition: true },
  })

  await logAudit({
    userId: session.userId,
    userEmail: session.email,
    userRole: session.role,
    // Im Wortschatz des Protokolls eine Änderung; WAS sich geändert hat,
    // steht in den Einzelheiten — dort sucht man danach.
    action: 'update',
    entityType: 'Customer',
    entityId: kunde.id,
    customerId: kunde.id,
    details: {
      feld: 'kitaEdition', vorher: kunde.kitaEdition, jetzt: body.aktiv,
      kunde: kunde.name,
    },
  })

  /*
   * §302 Beim Abschalten sagt die Antwort, was zurückbleibt.
   *
   * Abschalten schließt den Zugang, löscht aber nichts — und der tägliche
   * Aufräumlauf ruht, weil er am Gebrauch der Edition hängt. Liegen noch
   * Kinderdaten vor, muss das jemand wissen: Entweder wird wieder
   * eingeschaltet, oder sie werden auf Weisung des Trägers entfernt (DELETE).
   * Stillschweigend liegen bleiben dürfen sie nicht.
   */
  const bestand = body.aktiv ? null : await kitaBestand(kunde.id)
  return NextResponse.json({ kunde: neu, ...(bestand ? { verbleibend: bestand } : {}) })
}

/**
 * §302 Die Kinderdaten eines Kunden endgültig entfernen.
 *
 * DREI SICHERUNGEN
 *   1. Nur bei ABGESCHALTETER Edition. Solange die Einrichtung damit
 *      arbeitet, löscht hier niemand etwas.
 *   2. Der Name des Kunden muss ausgeschrieben mitkommen — kein Klick, der
 *      danebengehen kann.
 *   3. Im Protokoll steht, wer es war und wie viele Zeilen je Tabelle gingen.
 *
 * WARUM OKUN DAS DARF, OBWOHL OKUN DIE DATEN NICHT SEHEN DARF
 * Löschen ist nicht Lesen. Wir sind Auftragsverarbeiter; endet die
 * Verarbeitung, sind die Daten zu löschen oder zurückzugeben (Art. 28 Abs. 3
 * lit. g DSGVO). Diese Schnittstelle gibt keine einzige Zeile heraus — nur
 * Zahlen. Ausgelöst wird sie auf Weisung des Trägers, nie aus eigenem Antrieb:
 * Was er nach §47 Abs. 2 SGB VIII aufbewahren muss, nimmt er vorher mit.
 */
export async function DELETE(req: NextRequest) {
  const session = requireRole(req, ['okun'])
  if (session instanceof NextResponse) return session

  const body = await req.json().catch(() => ({})) as {
    customerId?: unknown; bestaetigung?: unknown
  }
  if (typeof body.customerId !== 'string' || !body.customerId) {
    return NextResponse.json({ error: 'customerId fehlt' }, { status: 400 })
  }
  const kunde = await prisma.customer.findUnique({
    where: { id: body.customerId },
    select: { id: true, name: true, kitaEdition: true },
  })
  if (!kunde) return NextResponse.json({ error: 'Kunde nicht gefunden' }, { status: 404 })

  if (kunde.kitaEdition) {
    return NextResponse.json({
      error: 'Die Kita-Edition ist bei diesem Kunden eingeschaltet. Erst '
        + 'abschalten, dann entfernen.',
      code: 'EDITION_AKTIV',
    }, { status: 409 })
  }
  if (typeof body.bestaetigung !== 'string' || body.bestaetigung.trim() !== kunde.name) {
    return NextResponse.json({
      error: 'Zur Bestätigung den Namen des Kunden genau so eintragen, wie er '
        + 'in der Liste steht.',
    }, { status: 400 })
  }

  const entfernt = await kitaDatenEntfernen(kunde.id)

  await logAudit({
    userId: session.userId, userEmail: session.email, userRole: session.role,
    action: 'delete', entityType: 'KitaDaten', entityId: kunde.id, customerId: kunde.id,
    details: { kunde: kunde.name, entfernt },
  })
  return NextResponse.json({ entfernt })
}
