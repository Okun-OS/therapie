import { NextResponse } from 'next/server'
import { prisma } from './prisma'
import { resolveCustomerId, resolveLocationId } from './session'
import type { SessionPayload } from './session'

// §81: single source of truth for "which locations may this session see?".
// okun → whole platform; company → all locations of their customer;
// admin/employee → exactly their own location. Every list endpoint must
// constrain by this — an unscoped "list all" fallback is a data leak that
// also made foreign shifts show up at freshly created locations.
export type LocationScope =
  | { kind: 'all' }
  | { kind: 'locations'; ids: string[] }

export async function allowedLocationScope(session: SessionPayload): Promise<LocationScope> {
  if (session.role === 'okun') return { kind: 'all' }
  if (session.role === 'company') {
    const customerId = await resolveCustomerId(session)
    if (!customerId) return { kind: 'locations', ids: [] }
    const locs = await prisma.location.findMany({ where: { customerId }, select: { id: true } })
    return { kind: 'locations', ids: locs.map(l => l.id) }
  }
  const own = await resolveLocationId(session)
  return { kind: 'locations', ids: own ? [own] : [] }
}

/**
 * Resolve the location filter for a list query.
 * Returns either a Prisma-ready filter, or a NextResponse (403) to return.
 *  - undefined  → no filter (okun without explicit locationId)
 *  - string[]   → restrict to these ids
 */
export async function locationFilter(
  session: SessionPayload,
  requested?: string | null,
): Promise<string[] | undefined | NextResponse> {
  const scope = await allowedLocationScope(session)
  if (scope.kind === 'all') return requested ? [requested] : undefined
  if (requested) {
    if (!scope.ids.includes(requested)) {
      return NextResponse.json({ error: 'Keine Berechtigung für diesen Standort' }, { status: 403 })
    }
    return [requested]
  }
  return scope.ids
}

/**
 * Verify the session may access data of a specific employee.
 *
 * §109: Für die Rolle "employee" gilt ausschließlich der eigene Datensatz.
 * Vorher fiel ein Mitarbeiter in denselben Zweig wie eine Leitung — sein
 * Standort-Bereich umfasst alle Kolleginnen und Kollegen, und damit durfte er
 * deren Zeiten stempeln, ihr Stundenkonto lesen und ihre Zeitprotokolle
 * abrufen. Diese Funktion ist die einzige Stelle, an der das entschieden wird;
 * die Korrektur wirkt deshalb überall zugleich.
 */
export async function assertEmployeeAccess(
  session: SessionPayload,
  employeeId: string,
): Promise<NextResponse | null> {
  if (session.role === 'okun') return null
  if (session.employeeId === employeeId) return null
  if (session.role === 'employee') {
    return NextResponse.json({ error: 'Kein Zugriff auf Daten anderer Personen' }, { status: 403 })
  }
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: { locationId: true },
  })
  if (!employee) return NextResponse.json({ error: 'Mitarbeiter nicht gefunden' }, { status: 404 })
  const scope = await allowedLocationScope(session)
  if (scope.kind === 'all') return null
  if (!employee.locationId || !scope.ids.includes(employee.locationId)) {
    return NextResponse.json({ error: 'Kein Zugriff' }, { status: 403 })
  }
  return null
}

/**
 * §399 Darf diese Sitzung an diesen STANDORT?
 *
 * WARUM ES DAS GIBT
 * `allowedLocationScope` und `locationFilter` grenzen LISTEN ein. Für die
 * Schnittstellen, die EINEN Standort beim Namen nennen — in der Adresse, in
 * der Frage oder im Rumpf —, gab es nichts Gemeinsames, und ein gutes Dutzend
 * älterer prüfte deshalb nur die Rolle: Die Geschäftsführung eines
 * Unternehmens konnte den Standort eines ANDEREN umbenennen, dessen Leitung
 * austauschen, Notizen zu seinem Plan lesen und löschen. Gefunden hat es die
 * Durchsicht nach der Kita-Edition; seitdem klopft
 * `pruefungen/a7-mandantentrennung.mjs` jede Schnittstelle mit fremden
 * Kennungen ab.
 *
 * Ein fremder Standort und einer, den es nicht gibt, sehen gleich aus (404):
 * Sonst ließe sich an der Antwort ablesen, welche Kennungen vergeben sind.
 */
export async function assertLocationAccess(
  session: SessionPayload,
  locationId: string | null | undefined,
): Promise<NextResponse | null> {
  const scope = await allowedLocationScope(session)
  if (scope.kind === 'all') return null
  if (!locationId || !scope.ids.includes(locationId)) {
    return NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })
  }
  return null
}

/**
 * §399 Gehört dieses UNTERNEHMEN zur Sitzung? Der Betreiber darf an jedes;
 * alle anderen nur an ihr eigenes. Fremd und unbekannt sehen gleich aus (404).
 */
export async function assertCustomerAccess(
  session: SessionPayload,
  customerId: string | null | undefined,
): Promise<NextResponse | null> {
  if (session.role === 'okun') return null
  const eigenes = await resolveCustomerId(session)
  if (!customerId || !eigenes || eigenes !== customerId) {
    return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 })
  }
  return null
}

/**
 * §399 Die Standorte, auf die eine LISTE für diese Sitzung eingegrenzt wird —
 * als Bedingung für Prisma. `undefined` heißt: keine Eingrenzung (nur der
 * Betreiber).
 */
export async function standorteDerSitzung(session: SessionPayload): Promise<string[] | undefined> {
  const scope = await allowedLocationScope(session)
  return scope.kind === 'all' ? undefined : scope.ids
}

/**
 * §399 Darf diese Sitzung an diese EINLADUNG (erneut senden, zurückziehen)?
 *
 * Der Betreiber an jede. Die Geschäftsführung an die ihres Unternehmens. Die
 * Standortleitung an die für Beschäftigte ihres Standorts — NICHT an eine
 * ohne Standort: Das sind die Einladungen der Geschäftsführung, und wer eine
 * solche erneut verschickt oder ihren Link liest, könnte sie selbst annehmen.
 * Fremd und unbekannt sehen gleich aus.
 */
export async function assertInvitationAccess(
  session: SessionPayload,
  invitationId: string,
): Promise<NextResponse | null> {
  if (session.role === 'okun') return null
  const nichtDa = NextResponse.json({ error: 'Einladung nicht gefunden' }, { status: 404 })
  const einladung = await prisma.invitationToken.findUnique({
    where: { id: invitationId }, select: { customerId: true, locationId: true, role: true },
  })
  const eigenes = await resolveCustomerId(session)
  if (!einladung || !eigenes || einladung.customerId !== eigenes) return nichtDa
  if (session.role === 'company') return einladung.role === 'okun' ? nichtDa : null
  const scope = await allowedLocationScope(session)
  if (scope.kind === 'all') return null
  if (einladung.role !== 'employee' || !einladung.locationId || !scope.ids.includes(einladung.locationId)) return nichtDa
  return null
}

/**
 * §399 Für die AUSWERTUNGEN (Controlling, Fairness, Personalrisiko, Einblicke):
 * Für welchen Standort darf diese Sitzung fragen?
 *
 * Sie nahmen alle `locationId` und `scope=organization` aus der Anfrage und
 * gaben beides ungeprüft weiter. Über Unternehmen hinweg hielt die Abfrage
 * dahinter dicht (sie filtert nach dem Unternehmen) — INNERHALB eines
 * Unternehmens nicht: Die Leitung eines Hauses bekam mit der Kennung des
 * Nachbarhauses dessen Krankentage je Person, Belastungswerte und
 * Fluktuationsrisiken, und mit `scope=organization` die des ganzen
 * Unternehmens.
 *
 *   Geschäftsführung   das ganze Unternehmen, oder einer SEINER Standorte.
 *   Standortleitung    ihr Standort — nichts anderes, auch nicht „alles".
 *
 * Gibt `{ locationId }` zurück (`undefined` = das ganze Unternehmen) oder die
 * Antwort, mit der abzuweisen ist.
 */
export async function auswertungsStandort(
  session: SessionPayload,
  frage: { scope?: string | null; locationId?: string | null },
): Promise<{ locationId: string | undefined } | NextResponse> {
  const scope = await allowedLocationScope(session)
  const ganz = frage.scope === 'organization'
  if (scope.kind === 'all') return { locationId: ganz ? undefined : frage.locationId ?? undefined }
  if (session.role === 'company') {
    if (ganz || !frage.locationId) return { locationId: undefined }
    const verwehrt = await assertLocationAccess(session, frage.locationId)
    return verwehrt ?? { locationId: frage.locationId }
  }
  // Die Standortleitung: ihr eigener — was immer in der Anfrage steht.
  const eigener = scope.ids[0]
  if (!eigener) return NextResponse.json({ error: 'Kein Standort zugeordnet' }, { status: 403 })
  if (ganz || (frage.locationId && !scope.ids.includes(frage.locationId))) {
    return NextResponse.json({ error: 'Diese Auswertung gibt es für Ihren eigenen Standort.' }, { status: 403 })
  }
  return { locationId: frage.locationId ?? eigener }
}
