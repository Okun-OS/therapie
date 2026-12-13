import { NextRequest, NextResponse } from 'next/server'
import { getEmployeeById, updateEmployee, deleteEmployee } from '@/lib/entities'
import { requireRole, resolveCustomerId } from '@/lib/session'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { restlosEntfernen } from '@/lib/dsgvo-loeschung'
import { pruefeTagesmuster, musterText } from '@/lib/tagesmuster'
import { assertEmployeeAccess, assertLocationAccess } from '@/lib/scope'
import { zugangNeuEinladen, ZugangKonflikt } from '@/lib/invitations'
import { getAppOrigin } from '@/lib/app-url'

export const dynamic = 'force-dynamic'

/*
 * §399 WAS EINE LEITUNG ODER GESCHÄFTSFÜHRUNG AN EINER PERSON ÄNDERN DARF.
 *
 * Hier ging der ganze Rumpf der Anfrage an die Datenbank (`{ ...body }`): Wer eine Person ändern durfte, konnte
 * ihr auch ein anderes UNTERNEHMEN geben (`customerId`), eine andere Rolle oder die Sperre ihrer Daten aufheben.
 * Jetzt gilt eine Liste. Was nicht darauf steht, wird nicht gespeichert; Unternehmen und Rolle werden abgewiesen,
 * damit niemand glaubt, es hätte geklappt.
 */
const AENDERBAR = new Set([
  'name', 'email', 'phone', 'birthDate', 'roleType', 'position', 'employmentType', 'weeklyHours', 'workDaysPerWeek',
  'workDays', 'dailyTargetHours', 'fixedOffDays', 'gruppe', 'bereich', 'multiGroupCapable', 'fixedLocations',
  'qualifications', 'allowedTasks', 'vacationDaysTotal', 'vacationDaysUsed', 'hoursBalance', 'locationId',
  'avatarUrl', 'active', 'hasChildren', 'preferences',
])
const NUR_OKUN = ['customerId', 'role', 'datenGesperrtAm', 'datenGesperrtGrund']

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = requireRole(req)
  if (session instanceof NextResponse) return session

  /*
   * §399 Nur, wer an die Person darf: sie selbst, ihre Leitung, die Geschäftsführung ihres Unternehmens. Hier
   * stand nichts — jede:r Angemeldete bekam zu jeder Kennung Name, Adresse der Post, Telefon, Geburtsdatum,
   * Stundenkonto und Urlaubsstand, auch von Beschäftigten fremder Unternehmen.
   */
  const verwehrt = await assertEmployeeAccess(session, params.id)
  if (verwehrt) return verwehrt

  const employee = await getEmployeeById(params.id)
  if (!employee) return NextResponse.json({ error: 'Mitarbeiter nicht gefunden' }, { status: 404 })
  return NextResponse.json({ employee })
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  // Ownership-Check: Nicht-OKUN-Rollen dürfen nur eigene Mitarbeiter bearbeiten
  const roh = await req.json().catch(() => null)
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) {
    return NextResponse.json({ error: 'Es fehlt, was geändert werden soll.' }, { status: 400 })
  }
  let body: Record<string, any> = roh

  if (session.role !== 'okun') {
    const customerId = await resolveCustomerId(session)
    const existing = await getEmployeeById(params.id)
    if (!existing) return NextResponse.json({ error: 'Mitarbeiter nicht gefunden' }, { status: 404 })
    if (existing.customerId !== customerId) return NextResponse.json({ error: 'Kein Zugriff' }, { status: 403 })
    /*
     * §399 Die Standortleitung ändert Beschäftigte IHRES Standorts. Hier genügte dasselbe Unternehmen: Die Leitung
     * eines Hauses konnte die Akten im Nachbarhaus ändern. (Die Geschäftsführung darf an alle ihres Unternehmens —
     * auch an Personen ohne Standort, die sie hier gerade einem zuordnet.)
     */
    if (session.role === 'admin') {
      const verwehrt = await assertEmployeeAccess(session, params.id)
      if (verwehrt) return verwehrt
    }
    const verboten = NUR_OKUN.filter(f => f in roh)
    if (verboten.length > 0 || (session.role === 'admin' && 'locationId' in roh && roh.locationId !== existing.locationId)) {
      return NextResponse.json({ error: 'Unternehmen, Rolle und Standort einer Person lassen sich hier nicht ändern.', code: 'FELD_NICHT_ERLAUBT' }, { status: 403 })
    }
    // Der neue Standort muss einer des eigenen Unternehmens sein.
    if (typeof roh.locationId === 'string' && roh.locationId !== existing.locationId) {
      const fremd = await assertLocationAccess(session, roh.locationId)
      if (fremd) return fremd
    }
    body = Object.fromEntries(Object.entries(roh).filter(([feld]) => AENDERBAR.has(feld)))
  }

  /*
   * §181 Stunden und Tagesmuster dürfen nicht auseinanderlaufen.
   *
   * WAS PASSIERT, WENN SIE ES DOCH TUN
   * Das Tagesmuster sagt „fünfmal sieben Stunden", die Maske sagt „28 Stunden
   * in der Woche". Für den Rechendienst sind das zwei harte Bedingungen, die
   * einander ausschließen — und er findet dann nicht etwa für diese Person
   * keinen Dienst, sondern FÜR DEN GANZEN STANDORT keinen Plan. Gemeldet hat
   * er dabei Urlaube, Ruhezeiten und das Stundenlimit: drei Ursachen, von
   * denen keine zutraf.
   *
   * Nachgemessen am 02.10.2026 im Demo-Betrieb, einmal in jede Richtung:
   * 35 → Plan, 28 → kein Plan, 40 → kein Plan, 35 → Plan.
   *
   * WARUM DIE PRÜFUNG HIER STEHT UND NICHT NUR BEIM MUSTER
   * Es gibt zwei Türen in denselben Widerspruch. Die eine ist das Muster
   * (dort wird seit §181 geprüft), die andere ist diese: die Stundenzahl.
   * Eine Leitung, die nur die Stunden ändert, hätte den Betrieb sonst
   * genauso lahmgelegt — und hätte nicht einmal gewusst, dass es ein Muster
   * gibt.
   *
   * Abgelehnt wird mit beiden Zahlen im Satz und dem Hinweis, was zu tun ist.
   */
  if (body.weeklyHours !== undefined && body.weeklyHours !== null) {
    const neueStunden = Number(body.weeklyHours)
    if (Number.isFinite(neueStunden)) {
      const profil = await prisma.employeePlanningProfile.findUnique({
        where: { employeeId: params.id },
        select: { tagesmuster: true, planungsStundenSoll: true },
      })
      const gelesen = pruefeTagesmuster(profil?.tagesmuster)
      // Gibt es Planstunden, hängt das Muster an ihnen und nicht an den
      // Vertragsstunden — dann ändert diese Zahl am Dienstplan nichts.
      const massgeblich = profil?.planungsStundenSoll ?? neueStunden
      if (gelesen.muster && Math.abs(gelesen.wochenstunden - massgeblich) > 0.001) {
        return NextResponse.json({
          error: `Für diese Person ist ein Tagesmuster hinterlegt `
            + `(${musterText(gelesen.muster)} = ${gelesen.wochenstunden} Std. je Woche). `
            + `${massgeblich} Wochenstunden passen nicht dazu. Bitte das Muster im `
            + `Planungsprofil mit ändern — sonst lässt sich für diesen Standort `
            + `kein Dienstplan mehr rechnen.`,
          code: 'TAGESMUSTER_PASST_NICHT',
        }, { status: 400 })
      }
    }
  }

  // Build a clean fields object, explicitly allowing avatarUrl
  const fields: Record<string, unknown> = { ...body }
  if (typeof body.avatarUrl === 'string') fields.avatarUrl = body.avatarUrl

  /*
   * §200 Die E-Mail-Adresse geht durch dieselbe Tür wie „Zugang neu
   * einladen" (`/api/employees/[id]/invite`).
   *
   * Vorher wurde sie hier einfach in die Mitarbeiterzeile geschrieben. Der
   * alte Einladungslink blieb gültig, ein bestehendes Konto meldete sich
   * weiter mit der alten Adresse an — und die Leitung glaubte, sie habe die
   * Adresse geändert.
   *
   * Wer schon eingeladen ist oder ein Konto hat, bekommt deshalb hier wie
   * dort: alte Links ungültig, Konto umgestellt, neue Einladung. Wer noch nie
   * eingeladen wurde — der Mitarbeiter, der gerade im Gespräch entsteht —,
   * bekommt nur die neue Adresse; seine Einladung kommt erst mit der
   * Bestätigung der Leitung.
   */
  let zugang: Awaited<ReturnType<typeof zugangNeuEinladen>> | null = null
  if (typeof body.email === 'string') {
    const neu = body.email.trim().toLowerCase()
    const bisher = await prisma.employee.findUnique({ where: { id: params.id }, select: { email: true } })
    if (!bisher) return NextResponse.json({ error: 'Mitarbeiter nicht gefunden' }, { status: 404 })
    delete fields.email
    if (neu !== bisher.email.trim().toLowerCase()) {
      const verwehrt = await assertEmployeeAccess(session, params.id)
      if (verwehrt) return verwehrt
      const [konto, einladung] = await Promise.all([
        prisma.user.findFirst({ where: { employeeId: params.id }, select: { id: true } }),
        prisma.invitationToken.findFirst({ where: { employeeId: params.id }, select: { id: true } }),
      ])
      try {
        if (konto || einladung) {
          zugang = await zugangNeuEinladen(params.id, neu, getAppOrigin(req))
        } else {
          const vergeben = await prisma.employee.findFirst({
            where: { email: { equals: neu, mode: 'insensitive' }, NOT: { id: params.id } }, select: { id: true },
          })
          if (vergeben) throw new ZugangKonflikt('Diese E-Mail-Adresse ist bereits vergeben.')
          fields.email = neu
        }
      } catch (err) {
        if (err instanceof ZugangKonflikt) return NextResponse.json({ error: err.message }, { status: err.status })
        throw err
      }
    }
  }

  try {
    const employee = await updateEmployee(params.id, fields as any)
    if (!employee) return NextResponse.json({ error: 'Mitarbeiter nicht gefunden' }, { status: 404 })
    logAudit({
      userId: session.userId,
      userEmail: session.email,
      userRole: session.role,
      action: 'update',
      entityType: 'employee',
      entityId: params.id,
      customerId: employee.customerId ?? undefined,
      details: { updatedFields: Object.keys(fields) },
    }).catch(() => {})
    return NextResponse.json({ employee, ...(zugang ? { zugang } : {}) })
  } catch (err: unknown) {
    console.error('employees PATCH', err)
    const message = err instanceof Error ? err.message : 'Unbekannter Fehler'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = requireRole(req, ['okun'])
  if (session instanceof NextResponse) return session

  try {
    // §155 Erst alles, was an der Person hängt — dann sie selbst.
    //
    // Vorher entfernte `deleteEmployee` NUR die Zeile in `Employee`.
    // Lohnabrechnungen, Zeitbuchungen, Pfändungen und Dateien blieben liegen:
    // unsichtbar in der Oberfläche, vorhanden in der Datenbank. Ein Mensch,
    // der gelöscht ist und dessen Lohnkonto noch daliegt, ist nicht gelöscht.
    //
    // Das ist bewusst der HARTE Weg, und nur OKUN darf ihn gehen — für Daten,
    // die es nie hätte geben dürfen: ein Testdatensatz, ein doppelt angelegter
    // Mensch, ein falscher Mandant. Die Löschung eines ausgeschiedenen
    // Beschäftigten ist eine andere und läuft über /api/dsgvo/loeschung: Sie
    // sperrt, wo das Gesetz aufbewahren heißt, und hinterlässt einen Bericht.
    const entfernt = await restlosEntfernen(params.id)

    const deleted = await deleteEmployee(params.id)
    if (!deleted) return NextResponse.json({ error: 'Mitarbeiter nicht gefunden' }, { status: 404 })

    await prisma.adminAuditLog.create({
      data: {
        id: crypto.randomUUID(),
        action: 'DELETE_EMPLOYEE',
        entityType: 'Employee',
        entityId: params.id,
        entityName: deleted.name,
        actorId: session.userId,
        actorName: session.name ?? session.email,
      },
    })

    return NextResponse.json({
      deleted: true,
      // Was mit entfernt wurde — damit im Protokoll und in der Antwort steht,
      // dass es nicht nur die eine Zeile war.
      entfernt: entfernt.reduce((s2, e) => s2 + e.anzahl, 0),
      tabellen: entfernt.length,
    })

  } catch (err: unknown) {
    console.error('employees DELETE', err)
    const message = err instanceof Error ? err.message : 'Unbekannter Fehler'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
