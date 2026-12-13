// Echte Postgres-Persistenz für Mitarbeiter/Kunden/Standorte (ersetzt die
// EMPLOYEES/LOCATIONS/CUSTOMERS Arrays aus mock-data.ts). Server-only: importiert
// Prisma und darf daher NIE von einer 'use client' Komponente importiert werden –
// Client-Seiten laden diese Daten ausschließlich über die /api/* Routen.
import { prisma } from './prisma'
import type { Employee, Location, Customer, Bereich, EmployeePreferences } from './types'

export function toEmployee(row: any): Employee {
  return {
    id: row.id,
    customerId: row.customerId ?? undefined,
    name: row.name,
    email: row.email,
    role: row.role,
    locationId: row.locationId ?? undefined,
    weeklyHours: row.weeklyHours,
    position: row.position,
    hoursBalance: row.hoursBalance,
    vacationDaysTotal: row.vacationDaysTotal,
    vacationDaysUsed: row.vacationDaysUsed,
    preferences: (row.preferences as EmployeePreferences | null) ?? undefined,
    active: row.active,
    joinedAt: row.joinedAt,
    hasChildren: row.hasChildren ?? undefined,
    phone: row.phone ?? undefined,
    birthDate: row.birthDate ?? undefined,
    roleType: row.roleType ?? undefined,
    employmentType: row.employmentType ?? undefined,
    gruppe: row.gruppe ?? undefined,
    bereich: row.bereich ?? undefined,
    multiGroupCapable: row.multiGroupCapable ?? undefined,
    fixedLocations: row.fixedLocations ?? undefined,
    qualifications: row.qualifications,
    allowedTasks: row.allowedTasks,
    avatarUrl: row.avatarUrl ?? undefined,
    workDaysPerWeek: row.workDaysPerWeek ?? undefined,
    workDays: row.workDays,
    dailyTargetHours: row.dailyTargetHours ?? undefined,
    fixedOffDays: row.fixedOffDays,
  }
}

function toLocation(row: any): Location {
  return {
    id: row.id,
    customerId: row.customerId ?? undefined,
    bereichId: row.bereichId ?? undefined,
    name: row.name,
    address: row.address,
    city: row.city,
    state: row.state,
    zip: row.zip ?? undefined,
    street: row.street ?? undefined,
    houseNumber: row.houseNumber ?? undefined,
    country: row.country ?? undefined,
    bundesland: row.bundesland ?? undefined,
    employeeCount: row.employeeCount,
    adminId: row.adminId,
    active: row.active,
    dienstplanungFrei: row.dienstplanungFrei ?? false,
    dienstplanungHinweis: row.dienstplanungHinweis ?? null,
    rulePackId: row.rulePackId ?? null,
  }
}

function toBereich(row: any): Bereich {
  return {
    id: row.id,
    customerId: row.customerId,
    name: row.name,
    description: row.description ?? undefined,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
  }
}

export function toCustomer(row: any): Customer {
  return {
    id: row.id,
    name: row.name,
    contactName: row.contactName,
    contactEmail: row.contactEmail,
    status: row.status,
    plan: row.plan,
    seatsLicensed: row.seatsLicensed,
    seatsUsed: row.seatsUsed,
    locationsCount: row.locationsCount,
    createdAt: row.createdAt,
    renewalDate: row.renewalDate ?? undefined,
    notes: row.notes ?? undefined,
    roles: row.roles ?? [],
    legalContractDate: row.legalContractDate ?? undefined,
    legalContractNotes: row.legalContractNotes ?? undefined,
    // §299 Nur zum Anzeigen. Geändert wird über `/api/okun/kita-edition`.
    kitaEdition: row.kitaEdition ?? false,
  }
}

/** customerId scopt auf den Mandanten des anfragenden Nutzers; undefined liefert
 * plattformweit ALLE Mitarbeiter und darf daher nur von der 'okun'-Rolle verwendet
 * werden (siehe requireRole-Aufrufer). */
export async function listEmployees(customerId?: string, locationId?: string): Promise<Employee[]> {
  const where: Record<string, string> = {}
  if (customerId) where.customerId = customerId
  if (locationId) where.locationId = locationId
  const rows = await prisma.employee.findMany({ where })
  return rows.map(toEmployee)
}

/** customerId scopt auf den Mandanten des anfragenden Nutzers; undefined liefert
 * plattformweit ALLE Standorte und darf daher nur von der 'okun'-Rolle verwendet
 * werden (siehe requireRole-Aufrufer). */
/**
 * §198 Standorte — nach Namen sortiert.
 *
 * WARUM DAS EINE ZEILE WERT IST
 * Vorher stand hier kein `orderBy`. Postgres darf die Zeilen dann in
 * beliebiger Reihenfolge liefern, und diese Reihenfolge ändert sich, sobald
 * jemand einen Standort anlegt oder löscht — sie hängt daran, wo die
 * Datenbank die Zeile physisch hingelegt hat.
 *
 * Für den Benutzer heißt das: Die Standortliste steht beim nächsten Aufruf
 * anders da, ohne dass sich etwas geändert hat. Wer gewohnheitsmäßig den
 * ersten Eintrag anklickt, landet irgendwann beim falschen Standort.
 *
 * Aufgefallen ist es an einer Prüfung, die den ersten Standort nahm und
 * plötzlich einen anderen bekam, weil eine andere Prüfung daneben zwei
 * Standorte angelegt und wieder gelöscht hatte. Das war kein Zufall, sondern
 * die Datenbank, die tut, was sie darf.
 */
/*
 * §404 Die Zahlen an Standort und Unternehmen werden GEZÄHLT, nicht abgelesen.
 *
 * `Location.employeeCount`, `Customer.seatsUsed` und `Customer.locationsCount` sind Felder der Tabellen. Sie
 * werden beim Anlegen auf 0 gesetzt — und danach von niemandem mehr geändert. Die Übersicht des Betreibers las
 * sie ab: „0/50 Plätze" bei einem Unternehmen mit fünfzehn Beschäftigten, „0" neben einem Standort, an dem
 * fünfzehn Menschen arbeiten (und gleich daneben der Knopf „Standort löschen"). Aufgefallen am Bild der Maske
 * zu §350. Die Felder bleiben in der Tabelle stehen (eine Migration dafür lohnt nicht); gelesen wird von hier
 * an, was wirklich da ist: Beschäftigte, die aktiv sind, und Standorte, die es gibt.
 */
async function beschaeftigteJeStandort(locationIds: string[]): Promise<Map<string, number>> {
  if (locationIds.length === 0) return new Map()
  const gruppen = await prisma.employee.groupBy({
    by: ['locationId'], where: { active: true, locationId: { in: locationIds } }, _count: { _all: true },
  })
  return new Map(gruppen.flatMap(g => (g.locationId ? [[g.locationId, g._count._all] as [string, number]] : [])))
}

async function standorteGezaehlt<T extends { id: string; employeeCount: number }>(orte: T[]): Promise<T[]> {
  const zahl = await beschaeftigteJeStandort(orte.map(o => o.id))
  return orte.map(o => ({ ...o, employeeCount: zahl.get(o.id) ?? 0 }))
}

async function kundenGezaehlt(kunden: Customer[]): Promise<Customer[]> {
  if (kunden.length === 0) return kunden
  const orte = await prisma.location.findMany({
    where: { customerId: { in: kunden.map(k => k.id) } }, select: { id: true, customerId: true },
  })
  const zahl = await beschaeftigteJeStandort(orte.map(o => o.id))
  return kunden.map(k => {
    const eigene = orte.filter(o => o.customerId === k.id)
    return { ...k, locationsCount: eigene.length, seatsUsed: eigene.reduce((s, o) => s + (zahl.get(o.id) ?? 0), 0) }
  })
}

export async function listLocations(customerId?: string): Promise<Location[]> {
  const rows = await prisma.location.findMany({
    where: customerId ? { customerId } : {},
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
  })
  return standorteGezaehlt(rows.map(toLocation))
}

export async function listCustomers(includeDeleted = false): Promise<Customer[]> {
  const rows = await prisma.customer.findMany({
    where: includeDeleted ? undefined : { deletedAt: null },
    orderBy: { name: 'asc' },
  })
  return kundenGezaehlt(rows.map(toCustomer))
}

export async function getEmployeeById(id: string): Promise<Employee | undefined> {
  const row = await prisma.employee.findUnique({ where: { id } })
  return row ? toEmployee(row) : undefined
}

export async function getLocationById(id: string): Promise<Location | undefined> {
  const row = await prisma.location.findUnique({ where: { id } })
  return row ? (await standorteGezaehlt([toLocation(row)]))[0] : undefined
}

export async function getEmployeesByLocation(locationId: string): Promise<Employee[]> {
  const rows = await prisma.employee.findMany({ where: { locationId, active: true } })
  return rows.map(toEmployee)
}

/*
 * §407 Das KONTO folgt der Person.
 *
 * Rolle, Standort und Unternehmen stehen zweimal in der Datenbank: an der Person (`Employee`) und an ihrem
 * Anmeldekonto (`User`). Entschieden wird überall nach dem KONTO — aus ihm entsteht die Sitzung. Geändert wurde
 * bis hierher nur die Person: Wer in ein anderes Haus wechselte, blieb mit seinem Konto im alten; wer zur
 * Leitung ernannt wurde, blieb mit seinem Konto Beschäftigte:r; wer abgelöst wurde, blieb Leitung (§409, gefunden
 * beim Schreiben der Prüfung zu §407). Diese eine Funktion zieht das Konto nach — und die Einladung, die noch
 * nicht angenommen ist, denn aus ihr entsteht das Konto erst.
 *
 * Die Sitzungen des Kontos enden damit von selbst (`prisma.ts`): Die Person meldet sich neu an und ist dann,
 * was sie jetzt ist.
 */
export async function kontoNachziehen(
  db: Pick<typeof prisma, 'user' | 'invitationToken'>,
  employeeId: string,
  angaben: { role?: string | null; locationId?: string | null; customerId?: string | null },
): Promise<void> {
  const daten: { role?: string; locationId?: string | null; customerId?: string | null } = {}
  // Nur die beiden Rollen, die eine Person haben kann. Geschäftsführung und Betreiber sind Konten ohne Person.
  if (angaben.role === 'employee' || angaben.role === 'admin') daten.role = angaben.role
  if (angaben.locationId !== undefined) daten.locationId = angaben.locationId
  if (angaben.customerId !== undefined) daten.customerId = angaben.customerId
  if (Object.keys(daten).length === 0) return
  // Ein Konto der Geschäftsführung oder des Betreibers, das an einer Person hängt, behält seine Rolle.
  const nurPersonen = { employeeId, role: { in: ['employee', 'admin'] } }
  await db.user.updateMany({ where: nurPersonen, data: daten })
  await db.invitationToken.updateMany({ where: { ...nurPersonen, usedAt: null }, data: daten })
}

export async function updateEmployee(id: string, updates: Partial<Employee>): Promise<Employee | undefined> {
  const { id: _ignored, ...data } = updates as any
  try {
    /*
     * §407 Rolle, Standort, Unternehmen: Das Konto zieht mit — aber nur, wenn sich der Wert wirklich GEÄNDERT
     * hat. Die Masken schicken die ganze Person zurück, auch den unveränderten Standort; zöge das Konto dann
     * jedes Mal „nach", wäre die Person nach jeder Korrektur ihrer Telefonnummer abgemeldet.
     */
    const betrifftKonto = 'role' in data || 'locationId' in data || 'customerId' in data
    const vorher = betrifftKonto
      ? await prisma.employee.findUnique({ where: { id }, select: { role: true, locationId: true, customerId: true } })
      : null
    const row = await prisma.employee.update({ where: { id }, data })
    if (vorher) {
      await kontoNachziehen(prisma, id, {
        role: row.role !== vorher.role ? row.role : undefined,
        locationId: row.locationId !== vorher.locationId ? row.locationId : undefined,
        customerId: row.customerId !== vorher.customerId ? row.customerId : undefined,
      })
    }
    return toEmployee(row)
  } catch (err: any) {
    if (err?.code === 'P2025') return undefined
    throw err
  }
}

export async function addLocation(input: {
  name: string
  address: string
  city: string
  state?: string
  zip?: string
  street?: string
  houseNumber?: string
  country?: string
  bundesland?: string
  customerId?: string
}): Promise<Location> {
  const row = await prisma.location.create({
    data: {
      customerId: input.customerId,
      name: input.name,
      address: input.address,
      city: input.city,
      state: input.state || input.bundesland || '',
      zip: input.zip,
      street: input.street,
      houseNumber: input.houseNumber,
      country: input.country || 'Deutschland',
      bundesland: input.bundesland,
      employeeCount: 0,
      adminId: '',
      active: true,
    },
  })
  return toLocation(row)
}

export async function updateLocation(id: string, updates: Partial<Location>): Promise<Location | undefined> {
  const { id: _ignored, ...data } = updates as any
  const row = await prisma.location.update({ where: { id }, data }).catch(() => null)
  return row ? (await standorteGezaehlt([toLocation(row)]))[0] : undefined
}

/** Geschäftsführung: Standortleitung wechseln – die bisherige Leitung wird
 * wieder Mitarbeiter, die neu ernannte Person wird Standortleitung. */
export async function reassignLocationAdmin(locationId: string, newAdminEmployeeId: string): Promise<void> {
  const location = await prisma.location.findUnique({ where: { id: locationId } })
  if (!location) return
  /*
   * §407 (§409) Hier wurden nur die PERSONEN umgestellt und der Vermerk am Standort. Die Konten blieben, wie
   * sie waren: Die bisherige Leitung meldete sich weiter als Leitung an und kam an alles, die neue blieb
   * Beschäftigte:r. Die Seite sagte dazu „Standortleitung gewechselt". Jetzt ziehen die Konten mit
   * (`kontoNachziehen`) — und ihre Sitzungen enden.
   */
  const bisher = location.adminId && location.adminId !== newAdminEmployeeId ? location.adminId : null
  await prisma.$transaction(async tx => {
    if (bisher) {
      const gab = await tx.employee.updateMany({ where: { id: bisher }, data: { role: 'employee' } })
      if (gab.count > 0) await kontoNachziehen(tx, bisher, { role: 'employee' })
    }
    await tx.employee.update({ where: { id: newAdminEmployeeId }, data: { role: 'admin' } })
    await kontoNachziehen(tx, newAdminEmployeeId, { role: 'admin', locationId })
    await tx.location.update({ where: { id: locationId }, data: { adminId: newAdminEmployeeId } })
  })
}

export interface UnassignedLocation {
  id: string
  name: string
  city: string
  employeeCount: number
}

export interface UnassignedCompanyUser {
  id: string
  name: string
  email: string
  role: 'company' | 'admin'
}

/** Standorte/Accounts aus der Zeit vor der Mandanten-Trennung (#121-126)
 * haben kein customerId, weil die Beziehung Standort→Unternehmen vorher gar
 * nicht in den Daten existierte. Das betrifft auch admin-Accounts (Standort-
 * leitung), die über die OKUN-Einladungsseite ohne Unternehmens-Zuordnung
 * eingeladen wurden. listUnassigned* macht diese Altlasten für die
 * OKUN-Plattformverwaltung sichtbar, damit sie einmalig zugeordnet werden
 * können (siehe assignLocationToCustomer/assignCompanyUserToCustomer). */
export async function listUnassignedLocations(): Promise<UnassignedLocation[]> {
  const rows = await prisma.location.findMany({ where: { customerId: null }, orderBy: { name: 'asc' } })
  return standorteGezaehlt(rows.map(r => ({ id: r.id, name: r.name, city: r.city, employeeCount: r.employeeCount })))
}

export async function listUnassignedCompanyUsers(): Promise<UnassignedCompanyUser[]> {
  const rows = await prisma.user.findMany({ where: { role: { in: ['company', 'admin'] }, customerId: null }, orderBy: { name: 'asc' } })
  return rows.map(r => ({ id: r.id, name: r.name, email: r.email, role: r.role as 'company' | 'admin' }))
}

/** Ordnet einen Altlast-Standort einmalig einem Unternehmen zu und kaskadiert das
 * automatisch auf alle ihre Mitarbeiter und Accounts (Standortleitung,
 * Mitarbeiter-Logins), die noch kein customerId haben – deren Zuordnung lässt
 * sich aus der bestehenden locationId zweifelsfrei ableiten. */
export async function assignLocationToCustomer(locationId: string, customerId: string): Promise<void> {
  await prisma.$transaction([
    prisma.location.update({ where: { id: locationId }, data: { customerId } }),
    prisma.employee.updateMany({ where: { locationId, customerId: null }, data: { customerId } }),
    prisma.user.updateMany({ where: { locationId, customerId: null }, data: { customerId } }),
  ])
}

export async function assignCompanyUserToCustomer(userId: string, customerId: string): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data: { customerId } })
}

export interface UnassignedAdminUser {
  id: string
  name: string
  email: string
}

/** Standortleitungen, die über die OKUN-Einladungsseite ohne Standort-Zuordnung
 * eingeladen wurden (vor der entsprechenden UI-Erweiterung) und deshalb keine
 * Mitarbeiter anlegen können. Getrennt von listUnassignedCompanyUsers, weil hier
 * ein Standort statt eines Unternehmens fehlt – beides kann unabhängig fehlen. */
export async function listAdminUsersWithoutLocation(): Promise<UnassignedAdminUser[]> {
  const rows = await prisma.user.findMany({ where: { role: 'admin', locationId: null }, orderBy: { name: 'asc' } })
  return rows.map(r => ({ id: r.id, name: r.name, email: r.email }))
}

/** Weist einer Standortleitung einmalig einen Standort zu. Übernimmt dabei auch
 * die customerId des Standorts, falls der Nutzer noch keine hat – ein fehlender
 * Standort zieht in der Praxis fast immer eine fehlende Unternehmens-Zuordnung
 * nach sich, da beide über dieselbe Einladungslücke entstehen. */
export async function assignAdminUserToLocation(userId: string, locationId: string): Promise<void> {
  const location = await prisma.location.findUnique({ where: { id: locationId } })
  if (!location) throw new Error('Standort nicht gefunden')
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new Error('Nutzer nicht gefunden')
  await prisma.user.update({
    where: { id: userId },
    data: { locationId, customerId: user.customerId ?? location.customerId },
  })
}

export async function updateCustomer(id: string, updates: Partial<Customer>): Promise<Customer | undefined> {
  /*
   * §299 `kitaEdition` wird hier NICHT geändert, auch wenn es im Rumpf steht.
   *
   * Dieser Weg reicht alles Übrige an die Datenbank durch. Das Freischalten
   * der Kita-Edition ist aber eine Entscheidung mit Folgen — ab dann werden
   * Daten von Kindern verarbeitet — und braucht die Prüfung des Schlüssels
   * und die Spur im Protokoll aus `/api/okun/kita-edition`. Ohne diese Zeile
   * gäbe es zwei Wege zum selben Schalter, und nur einer davon würde prüfen.
   */
  const { id: _ignored, kitaEdition: _nurUeberDenSchalter, ...data } = updates as any
  const row = await prisma.customer.update({ where: { id }, data }).catch(() => null)
  return row ? (await kundenGezaehlt([toCustomer(row)]))[0] : undefined
}

export async function softDeleteCustomer(id: string): Promise<boolean> {
  const row = await prisma.customer.update({
    where: { id },
    data: { deletedAt: new Date(), status: 'cancelled' },
  }).catch(() => null)
  return !!row
}

export async function hardDeleteCustomer(id: string): Promise<boolean> {
  // §399 Die Texte zu den Stufen hängen an der Kennung des Unternehmens, nicht an einer Verknüpfung der
  // Datenbank — sie gingen nicht von selbst mit.
  await prisma.kundenLevelBonus.deleteMany({ where: { customerId: id } })
  const row = await prisma.customer.delete({ where: { id } }).catch(() => null)
  return !!row
}

export async function deleteEmployee(id: string): Promise<{ name: string } | null> {
  const row = await prisma.employee.findUnique({ where: { id }, select: { name: true } })
  if (!row) return null
  // §155 Was an der Person hängt, wird VORHER entfernt — aber nicht hier.
  //
  // Diese Datei wird über `fairness.ts` auch von Seiten mit 'use client'
  // importiert. Der Löschweg zieht `node:crypto` nach sich, und das lässt sich
  // nicht in ein Browser-Bündel packen — der Bau bricht ab. Deshalb ruft die
  // Route `DELETE /api/employees/[id]` `restlosEntfernen()` selbst auf, bevor
  // sie hierher kommt. Dieselbe Überlegung wie bei `invitations.ts`.

  await prisma.employee.delete({ where: { id } })
  return row
}

// §404 `deleteLocation` stand hier: Es löschte die Zeile des Standorts und ließ alles stehen, was ihn als
// Kennung trägt (§350). Gelöscht wird jetzt nur noch über `standortLoeschen` in `standort-loeschen.ts` — das
// fragt vorher, was am Standort hängt. Ein Wächter (`standort-loeschen.test.ts`) hält fest, dass es keinen
// zweiten Weg gibt.

/** Entfernt einen entfallenen Aufgabentyp aus allowedTasks aller Mitarbeiter. */
export async function removeAllowedTaskFromEmployees(name: string): Promise<void> {
  await prisma.$executeRaw`UPDATE "Employee" SET "allowedTasks" = array_remove("allowedTasks", ${name}) WHERE ${name} = ANY("allowedTasks")`
}

/** Wendet das Saldo eines freigegebenen Monatsabschlusses auf das Stundenkonto an. */
export async function applyHoursBalanceDelta(employeeId: string, deltaHours: number): Promise<void> {
  const row = await prisma.employee.findUnique({ where: { id: employeeId } })
  if (!row) return
  const hoursBalance = Math.round((row.hoursBalance + deltaHours) * 10) / 10
  await prisma.employee.update({ where: { id: employeeId }, data: { hoursBalance } })
}

// ─── Bereich CRUD ─────────────────────────────────────────────────────────────

export async function listBereiche(customerId: string): Promise<Bereich[]> {
  const rows = await prisma.bereich.findMany({ where: { customerId }, orderBy: { name: 'asc' } })
  return rows.map(toBereich)
}

export async function getBereichById(id: string): Promise<Bereich | undefined> {
  const row = await prisma.bereich.findUnique({ where: { id } })
  return row ? toBereich(row) : undefined
}

export async function createBereich(input: { customerId: string; name: string; description?: string }): Promise<Bereich> {
  const row = await prisma.bereich.create({ data: input })
  return toBereich(row)
}

export async function updateBereich(id: string, updates: { name?: string; description?: string }): Promise<Bereich | undefined> {
  const row = await prisma.bereich.update({ where: { id }, data: updates }).catch(() => null)
  return row ? toBereich(row) : undefined
}

export async function deleteBereich(id: string): Promise<boolean> {
  // Unlink locations first so no orphan references remain
  await prisma.location.updateMany({ where: { bereichId: id }, data: { bereichId: null } })
  const deleted = await prisma.bereich.delete({ where: { id } }).catch(() => null)
  return !!deleted
}

/** Returns all company-role User rows for a customer, for Bereichsleiter management. */
export async function listCompanyUsers(customerId: string): Promise<{ id: string; name: string; email: string; bereichIds: string[] }[]> {
  const rows = await prisma.user.findMany({
    where: { customerId, role: 'company' },
    select: { id: true, name: true, email: true, bereichIds: true },
    orderBy: { name: 'asc' },
  })
  return rows
}

/** Sets the bereichIds on a User (replaces the whole array). */
export async function setUserBereichIds(userId: string, bereichIds: string[]): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data: { bereichIds } })
}

/** Filters a list of locationIds to those belonging to the given bereiche. */
export async function locationIdsForBereiche(bereichIds: string[]): Promise<string[]> {
  if (bereichIds.length === 0) return []
  const rows = await prisma.location.findMany({ where: { bereichId: { in: bereichIds } }, select: { id: true } })
  return rows.map(r => r.id)
}
