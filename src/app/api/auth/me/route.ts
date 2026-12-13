import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest, setSessionCookie, sitzungsangabenAus } from '@/lib/session'
import { taeglichAufraeumen } from '@/lib/kita/loeschkonzept'
import { elternKinder } from '@/lib/kita/elternzugang'
import { tagIn } from '@/lib/zeitzone'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req)
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 })
  }

  const user = await prisma.user.findUnique({ where: { id: session.userId } })
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 })
  }

  /*
   * §299 Hat der Kunde dieser Person die Kita-Edition?
   *
   * Das hier steuert NUR, was im Menü steht. Die eigentliche Sperre sitzt in
   * `kita/zugang.ts` an jeder Schnittstelle — ein Menüpunkt, der fehlt,
   * schützt nichts, und einer, der fälschlich da ist, führt nur zu 403.
   * Bewusst frisch aus der Datenbank und nicht aus der Sitzungsmarke: Sonst
   * sähe ein Kunde die Edition erst nach dem nächsten Anmelden.
   */
  const kitaEdition = user.customerId
    ? (await prisma.customer.findUnique({
      where: { id: user.customerId }, select: { kitaEdition: true },
    }))?.kitaEdition ?? false
    : false

  /*
   * §302 Der tägliche Aufräumlauf der Kinderdaten.
   *
   * Er hing zuerst nur an der Übersicht der Leitung. Ist die drei Wochen im
   * Urlaub, liefe drei Wochen nichts. Hier kommt jeder vorbei, der das
   * Programm öffnet — Fachkraft, Leitung, Träger. Der Lauf prüft selbst, ob
   * er heute schon war, wartet nicht auf diese Antwort und darf sie nicht
   * umwerfen.
   */
  if (kitaEdition && user.customerId) {
    void taeglichAufraeumen(user.customerId, tagIn(new Date())).catch(fehler => {
      console.error('[kita] Der tägliche Aufräumlauf ist gescheitert:', fehler)
    })
  }

  /*
   * §305 Für wie viele Kinder ist dieses Konto als Sorgeberechtigte:r
   * eingetragen? Auch das steuert nur das Menü: Bei einer Erzieherin mit
   * eigenem Kind in der Einrichtung steht dann „Meine Kinder" neben ihren
   * Diensten. Die Sperre selbst sitzt in `kita/elternzugang.ts`.
   */
  const elternVon = kitaEdition && user.customerId && user.role !== 'okun'
    ? (await elternKinder(user.id, user.customerId)).length
    : 0

  const res = NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      employeeId: user.employeeId ?? undefined,
      locationId: user.locationId ?? undefined,
      customerId: user.customerId ?? undefined,
      customerName: user.customerName ?? undefined,
      avatarUrl: user.avatarUrl ?? undefined,
      kitaEdition,
      elternVon,
    },
  })

  const driftedFromCookie =
    user.employeeId !== (session.employeeId ?? null) ||
    user.locationId !== (session.locationId ?? null) ||
    user.customerId !== (session.customerId ?? null) ||
    user.role !== session.role
  if (driftedFromCookie) {
    /*
     * §407 Die Angaben kommen aus `sitzungsangabenAus` — wie überall sonst (§289). Hier stand eine eigene
     * Abschrift mit sechs Feldern: Sie ließ die Bereiche weg und die Bestätigung beim Öffnen der App. Wer auf
     * Bereiche eingeschränkt war, verlor die Einschränkung nicht (sie wird sonst frisch gelesen) — aber die
     * Sperre beim Öffnen fiel mit dieser Marke still aus. Genau der Fehler, vor dem §289 gewarnt hat.
     *
     * Seit §407 kommt diese Stelle nur noch selten zum Zug: Ändern sich Rolle oder Zuständigkeit, gilt die alte
     * Marke gar nicht mehr. Sie bleibt für Konten, deren Angaben an Prisma vorbei geändert wurden.
     */
    setSessionCookie(res, sitzungsangabenAus(user))
  }

  return res
}

// DSGVO Art. 17 – Recht auf Löschung
/**
 * §140 Das Konto löscht sich nicht mehr selbst.
 *
 * Bis hierher tat dieser Aufruf genau das, was auf dem Knopf stand: Er löschte
 * das Benutzerkonto und überschrieb Name und E-Mail des Mitarbeiters mit
 * „Gelöschter Mitarbeiter" — ohne jede Prüfung.
 *
 * In einem Programm, das Löhne rechnet, ist das aus zwei Richtungen falsch.
 * Gegen das Gesetz: Das Lohnkonto muss sechs Jahre zuordenbar bleiben (§41
 * Abs. 1 EStG, §28f SGB IV), Buchungsbelege zehn (§147 AO, §257 HGB) —
 * danach hätte die Betriebsprüfung Abrechnungen ohne Person vorgefunden. Und
 * gegen den Menschen selbst: Mit dem Namen verschwindet die Grundlage seiner
 * eigenen Lohnsteuerbescheinigung.
 *
 * Der richtige Weg steht seit §128/§139 im Programm: ein Löschantrag mit
 * Vorschau, der löscht, was gelöscht werden darf, und sperrt, was bleiben
 * muss. Dieser Aufruf verweist nur noch dorthin — als Fehler, nicht still,
 * damit es auffällt, falls ihn doch noch jemand ruft.
 */
export async function DELETE(req: NextRequest) {
  const session = getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Nicht angemeldet' }, { status: 401 })

  return NextResponse.json(
    {
      error: 'Ein Konto lässt sich nicht sofort löschen: Lohnunterlagen '
        + 'unterliegen gesetzlichen Aufbewahrungsfristen. Stellen Sie den '
        + 'Löschantrag unter „Mein Konto → Datenschutz" — er wird geprüft, und '
        + 'was gelöscht werden darf, wird gelöscht.',
      weiter: '/api/dsgvo/loeschantrag',
    },
    { status: 409 },
  )
}
