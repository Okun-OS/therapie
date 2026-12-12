# -*- coding: utf-8 -*-
r"""§399 Die Gegenproben zur Mandantentrennung — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL.

Acht Runden, `hm1` bis `hm8` (`a7-mandantentrennung.mjs`, endet am ersten roten Check) — je Gruppe von
Schnittstellen eine, und jede fragt mit `MT_NUR` nur diese Gruppe: So dauert ein Lauf eine knappe Minute statt
sechs (die erste Fassung fuhr für jede Gegenprobe alle fünfundzwanzig Schnittstellen ab — zwei von 38 in zehn
Minuten). Jede nimmt je Schnittstelle die EINE Bedingung weg, die seit §399 fragt, ob die Sitzung an den Datensatz
darf — und die Prüfung muss es merken.

WO DER FEHLER AUFFÄLLT
Am ersten roten Check. Das ist bei einem Schreibleck oft „… LIEST": Die Antwort auf eine geglückte fremde Änderung
gibt die geänderte Zeile zurück, und das Lesen steht in der Bilanz vor dem Ändern. Beides ist dasselbe Leck.

WARUM HIER VIELE STEHEN
Das ist die Stelle, an der ein Fehler wehtut: Jede dieser Bedingungen fehlte bis §399, und an jeder konnte ein
fremdes Unternehmen, das Nachbarhaus oder die Kollegin lesen oder ändern, was sie nichts angeht.

WAS FEHLT, UND WARUM
  · `POST /api/time-logs`, der Standort: Die Person ist dort zweimal gesichert (Person UND Standort); nimmt man nur
    den Standort weg, hält die Person. Geprüft ist die Person (HM016).
  · `POST /api/controlling/early-warning`: Ob eine Mitteilung entsteht, hängt davon ab, ob es am Standort des
    Angreifers gerade eine Warnung gibt — das stellt die Prüfung nicht her.
  · Die ERSTE Fassung von HM029 bis HM031 ließ die Frage an die Sitzung stehen und reichte nur etwas anderes
    weiter — die Frage wies weiter ab, und nichts wurde gefunden. Zu Recht: Es war kein Fehler eingebaut. Jetzt
    steht dort, was bis §399 dastand.
  · Die Einladung in ein fremdes Unternehmen: Das Unternehmen kommt aus der Sitzung, nicht aus der Anfrage; die
    Absage davor (404) ist eine Auskunft, keine Sicherung. Geprüft sind die Rolle (HM040) und der Standort (HM010).
"""

_A = 'src/app/api/'
_STANDORT_KOPF = """    const bisher = await getLocationById(params.id)
    if (!bisher || (await assertCustomerAccess(session, bisher.customerId))) {
      return NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })
    }
"""
_STANDORT_KOPF_OHNE = """    const bisher = await getLocationById(params.id)
    if (!bisher) {
      return NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })
    }
"""
_WECHSEL = """  if (!standort || (await assertCustomerAccess(session, standort.customerId))) {
    return NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })
  }
"""
_BEREICH_PATCH = """  const verwehrt = await fremd(session, params.id)
  if (verwehrt) return verwehrt

  const { name, description } = await req.json()"""
_BEREICH_DELETE = """  const verwehrt = await fremd(session, params.id)
  if (verwehrt) return verwehrt

  const ok = await deleteBereich(params.id)"""
_PERSON_LESEN = """  const verwehrt = await assertEmployeeAccess(session, params.id)
  if (verwehrt) return verwehrt

  const employee = await getEmployeeById(params.id)"""
_PERSON_LEITUNG = """    if (session.role === 'admin') {
      const verwehrt = await assertEmployeeAccess(session, params.id)
      if (verwehrt) return verwehrt
    }
"""
_BILD = """  const verwehrt = await assertEmployeeAccess(session, params.id)
  if (verwehrt) return verwehrt
"""
_PROFIL_AENDERN = """  const verwehrt = await assertEmployeeAccess(session, String(employeeId))
  if (verwehrt) return verwehrt
"""
_EINLADUNG_ORT = """    if (zielStandort) {
      const verwehrt = await assertLocationAccess(session, zielStandort)
      if (verwehrt) return verwehrt
    }
"""
_EINLADUNG_ROLLE = """    if (!darf.includes(role)) {
      return NextResponse.json({ error: 'Diese Rolle vergibt nur OKUN.', code: 'ROLLE_NICHT_ERLAUBT' }, { status: 403 })
    }
"""
_EINLADUNG_ZUGRIFF = """  const verwehrt = await assertInvitationAccess(session, params.token)
  if (verwehrt) return verwehrt
"""
_NOTIZ_LESEN = """  const verwehrt = await assertLocationAccess(session, locationId)
  if (verwehrt) return verwehrt

  const notes = await prisma.schedulingPeriodNote.findMany({"""
_NOTIZ_ANLEGEN = """  const verwehrt = await assertLocationAccess(session, locationId)
  if (verwehrt) return verwehrt

  const created = await prisma.schedulingPeriodNote.create({"""
_ZEIT_ANLEGEN = """  const verwehrt = await assertEmployeeAccess(session, String(employeeId))
  if (verwehrt) return verwehrt
  const fremderOrt = await assertLocationAccess(session, String(locationId))"""
_ZEIT_LESEN = """  if (session.role === 'employee') {
    const logs = session.employeeId ? await getTimeLogsByEmployee(session.employeeId) : []
    return NextResponse.json({ logs })
  }
"""
_FREIGABE_SETZEN = """  const verwehrt = await assertEmployeeAccess(session, String(employeeId ?? ''))
  if (verwehrt) return verwehrt
  if (!Number.isInteger(year)"""
_ANTRAG_ENTSCHEIDEN = """  const verwehrt = await assertEmployeeAccess(session, existing.employeeId)
  if (verwehrt) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 })

  const body = await req.json()"""
_ANTRAG_LOESCHEN = """  const verwehrt = await assertEmployeeAccess(session, existing.employeeId)
  if (verwehrt) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 })

  if (existing.status !== 'pending') {"""
_RANGLISTE = """  const verwehrt = await assertLocationAccess(session, locationId)
  if (verwehrt) return verwehrt
  const leaderboard = await getLeaderboardByLocation(locationId)"""
_NACHRICHT = """    const verwehrt = await assertEmployeeAccess(session, toEmployeeId)
    if (verwehrt) return verwehrt
"""
_STELLE = """    return scope.kind === 'all' || scope.ids.includes(locationId)
      ? null
      : NextResponse.json({ error: 'Kein Zugriff auf diesen Standort' }, { status: 403 })"""
_ABSCHLUSS = """    if (employeeId && employeeId !== session.employeeId) {
      return NextResponse.json({ error: 'Kein Zugriff auf Daten anderer Personen' }, { status: 403 })
    }
    const closings = session.employeeId ? await getMonthlyClosingsByEmployee(session.employeeId) : []
    return NextResponse.json({ closings })
"""
_UEBERSTUNDEN = """    if (employeeId && employeeId !== session.employeeId) {
      return NextResponse.json({ error: 'Kein Zugriff auf Daten anderer Personen' }, { status: 403 })
    }
    const requests = session.employeeId ? await getOvertimeRequestsByEmployee(session.employeeId) : []
    return NextResponse.json({ requests })
"""
_ANLEGEN_ORT = """  const fremderOrt = await assertLocationAccess(session, String(locationId))
  if (fremderOrt) return fremderOrt
"""

_AUSWERTUNG_KOPF = """  const p = req.nextUrl.searchParams
  const bereich = await auswertungsStandort(session, { scope: p.get('scope'), locationId: p.get('locationId') })
  if (bereich instanceof NextResponse) return bereich
"""
# So stand es bis §399: der Standort ungeprüft aus der Anfrage.
_AUSWERTUNG_ALT = """  const p = req.nextUrl.searchParams
  const bereich = { locationId: p.get('scope') === 'organization' ? undefined : p.get('locationId') ?? undefined }
"""

HM1 = [
  ('HM001 Jede:r liest jeden Standort', _A + 'locations/[id]/route.ts', [("  if (!location || verwehrt) return NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })", "  if (!location) return NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })")]),  # soll: Kein FREMDES Unternehmen liest
  ('HM002 Die Geschäftsführung ändert einen fremden Standort', _A + 'locations/[id]/route.ts', [(_STANDORT_KOPF, _STANDORT_KOPF_OHNE)]),  # soll: Kein FREMDES Unternehmen ändert
  ('HM003 Die Geschäftsführung tauscht die Leitung eines fremden Standorts', _A + 'locations/[id]/reassign-admin/route.ts', [(_WECHSEL, '')]),  # soll: Kein FREMDES Unternehmen ändert
  ('HM041 Die Geschäftsführung setzt am Standort jedes Feld', _A + 'locations/[id]/route.ts', [("    updates = Object.fromEntries(DARF_DIE_GESCHAEFTSFUEHRUNG.filter(f => f in body).map(f => [f, body[f]]))", "    updates = body")]),  # soll: Die Geschäftsführung benennt ihr Haus um (200) — Unternehmen, Leitung
]

HM2 = [
  ('HM004 Ein fremder Bereich lässt sich umbenennen', _A + 'bereiche/[id]/route.ts', [(_BEREICH_PATCH, "  const { name, description } = await req.json()")]),  # soll: Kein FREMDES Unternehmen ändert
  ('HM005 Ein fremder Bereich lässt sich löschen', _A + 'bereiche/[id]/route.ts', [(_BEREICH_DELETE, "  const ok = await deleteBereich(params.id)")]),  # soll: Kein FREMDES Unternehmen ändert
]

HM3 = [
  ('HM006 Jede:r liest jede Person', _A + 'employees/[id]/route.ts', [(_PERSON_LESEN, "  const employee = await getEmployeeById(params.id)")]),  # soll: Kein FREMDES Unternehmen liest
  ('HM007 Jede:r setzt jeder Person ein Bild', _A + 'employees/[id]/avatar/route.ts', [(_BILD, '')]),  # soll: Kein FREMDES Unternehmen ändert
  ('HM008 Die Liste der Profile ist nicht eingegrenzt', _A + 'employee-profile/route.ts', [("    where: personen === undefined ? undefined : { employeeId: { in: personen } },", "    where: undefined,")]),  # soll: Kein FREMDES Unternehmen liest
  ('HM009 Das Profil jeder Person lässt sich ändern', _A + 'employee-profile/route.ts', [(_PROFIL_AENDERN, '')]),  # soll: Kein FREMDES Unternehmen ändert
  ('HM032 Die Leitung des Nachbarhauses ändert die Akte', _A + 'employees/[id]/route.ts', [(_PERSON_LEITUNG, '')]),  # soll: Die Leitung des NACHBARHAUSES ändert
  ('HM033 Die Leitung legt im Nachbarhaus Beschäftigte an', _A + 'employees/route.ts', [(_ANLEGEN_ORT, '')]),  # soll: Die Leitung des NACHBARHAUSES ändert
  ('HM042 Rolle und Unternehmen einer Person werden nicht abgewiesen', _A + 'employees/[id]/route.ts', [("    if (verboten.length > 0 || (session.role === 'admin'", "    if ((session.role === 'admin'")]),  # soll: Die Leitung gibt einer Person keine andere Rolle
]

HM4 = [
  ('HM010 Eine Einladung an einen fremden Standort', _A + 'invitations/route.ts', [(_EINLADUNG_ORT, '')]),  # soll: Kein FREMDES Unternehmen ändert
  ('HM011 Eine fremde Einladung lässt sich erneut verschicken', _A + 'invitations/[token]/resend/route.ts', [(_EINLADUNG_ZUGRIFF, '')]),  # soll: Kein FREMDES Unternehmen ändert
  ('HM012 Eine fremde Einladung lässt sich zurückziehen', _A + 'invitations/[token]/revoke/route.ts', [(_EINLADUNG_ZUGRIFF, '')]),  # soll: Kein FREMDES Unternehmen ändert
  ('HM040 Jede Leitung vergibt jede Rolle', _A + 'invitations/route.ts', [(_EINLADUNG_ROLLE, '')]),  # soll: Keine Leitung und keine Geschäftsführung stellt eine Einladung für eine Rolle aus
  ('HM044 Die Leitung sieht die Einladung an die Geschäftsführung', _A + 'invitations/route.ts', [("          : { locationId: { in: scope.ids }, role: 'employee' })", "          : { OR: [{ locationId: { in: scope.ids } }, { locationId: null }] })")]),  # soll: In der Liste der Leitung steht die offene Einladung
]

HM5 = [
  ('HM013 Die Notizen eines fremden Standorts lassen sich lesen', _A + 'scheduling-period-notes/route.ts', [(_NOTIZ_LESEN, "  const notes = await prisma.schedulingPeriodNote.findMany({")]),  # soll: Kein FREMDES Unternehmen liest
  ('HM014 An einem fremden Standort lässt sich eine Notiz anlegen', _A + 'scheduling-period-notes/route.ts', [(_NOTIZ_ANLEGEN, "  const created = await prisma.schedulingPeriodNote.create({")]),  # soll: Kein FREMDES Unternehmen ändert
  ('HM015 Eine fremde Notiz lässt sich löschen', _A + 'scheduling-period-notes/route.ts', [("  if (!notiz || (await assertLocationAccess(session, notiz.locationId))) {", "  if (!notiz) {")]),  # soll: Kein FREMDES Unternehmen ändert
  ('HM016 Die Kollegin legt für eine andere Person eine Zeit an', _A + 'time-logs/route.ts', [(_ZEIT_ANLEGEN, "  const fremderOrt = await assertLocationAccess(session, String(locationId))")]),  # soll: Die KOLLEGIN ändert und löscht nichts
  ('HM017 Die Freigaben aller Unternehmen in einer Liste', _A + 'timesheet-approval/route.ts', [("      ...(employeeId ? {} : eigenes),\n", '')]),  # soll: Kein FREMDES Unternehmen liest
  ('HM018 Eine fremde Leitung setzt eine Freigabe', _A + 'timesheet-approval/route.ts', [(_FREIGABE_SETZEN, "  if (!Number.isInteger(year)")]),  # soll: Kein FREMDES Unternehmen ändert
  ('HM028 Die Fachkraft liest die Zeiten des ganzen Standorts', _A + 'time-logs/route.ts', [(_ZEIT_LESEN, '')]),  # soll: Die KOLLEGIN liest nichts
]

HM6 = [
  ('HM019 Die Fachkraft liest die Anträge aller', _A + 'employee-requests/route.ts', [("    eigenes = { employeeId: session.employeeId ?? '—' }", "    eigenes = {}")]),  # soll: Die KOLLEGIN liest nichts
  ('HM020 Die Fachkraft löscht den Antrag einer anderen', _A + 'employee-requests/[id]/route.ts', [(_ANTRAG_LOESCHEN, "  if (existing.status !== 'pending') {")]),  # soll: Die KOLLEGIN ändert und löscht nichts
  ('HM021 Die Leitung des Nachbarhauses entscheidet über einen Antrag', _A + 'employee-requests/[id]/route.ts', [(_ANTRAG_ENTSCHEIDEN, "  const body = await req.json()")]),  # soll: Die Leitung des NACHBARHAUSES ändert
  ('HM026 Die Fachkraft liest die Monatsabschlüsse des Standorts', _A + 'monthly-closings/route.ts', [(_ABSCHLUSS, "    if (employeeId) {\n      const closings = await getMonthlyClosingsByEmployee(employeeId)\n      return NextResponse.json({ closings })\n    }\n")]),  # soll: Die KOLLEGIN liest nichts
  ('HM027 Die Fachkraft liest die Überstundenanträge des Standorts', _A + 'overtime-requests/route.ts', [(_UEBERSTUNDEN, "    if (employeeId) {\n      const requests = await getOvertimeRequestsByEmployee(employeeId)\n      return NextResponse.json({ requests })\n    }\n")]),  # soll: Die KOLLEGIN liest nichts
]

HM7 = [
  ('HM022 Die Rangliste eines fremden Standorts', _A + 'workforce-score/leaderboard/route.ts', [(_RANGLISTE, "  const leaderboard = await getLeaderboardByLocation(locationId)")]),  # soll: Kein FREMDES Unternehmen liest
  ('HM024 Eine fremde Leitung schreibt jeder Person in die Glocke', _A + 'employee/contact-colleague/route.ts', [(_NACHRICHT, '')]),  # soll: Kein FREMDES Unternehmen ändert
  ('HM025 Eine Stellenanzeige am Standort eines fremden Unternehmens', _A + 'stellen/route.ts', [(_STELLE, "    return null")]),  # soll: Kein FREMDES Unternehmen ändert
  ('HM043 Die Texte zu den Stufen gelten wieder für alle', _A + 'workforce-score/bonus-config/route.ts', [("(bonusText ?? '').slice(0, 2000), customerId)", "(bonusText ?? '').slice(0, 2000))")]),  # soll: Setzt ein Unternehmen den Text zu einer Stufe
]

HM8 = [
  ('HM029 Controlling fragt die Sitzung nicht mehr', _A + 'controlling/route.ts', [(_AUSWERTUNG_KOPF, _AUSWERTUNG_ALT)]),  # soll: Die Leitung des NACHBARHAUSES liest nichts
  ('HM030 Fairness fragt die Sitzung nicht mehr', _A + 'fairness-engine/route.ts', [(_AUSWERTUNG_KOPF, _AUSWERTUNG_ALT)]),  # soll: Die Leitung des NACHBARHAUSES liest nichts
  ('HM031 Personalrisiko fragt die Sitzung nicht mehr', _A + 'personnel-risk/route.ts', [(_AUSWERTUNG_KOPF, _AUSWERTUNG_ALT)]),  # soll: Die Leitung des NACHBARHAUSES liest nichts
  ('HM045 Die Leitung bekommt die Auswertung des ganzen Unternehmens', 'src/lib/scope.ts', [("  if (ganz || (frage.locationId && !scope.ids.includes(frage.locationId))) {", "  if (frage.locationId && !scope.ids.includes(frage.locationId)) {")]),  # soll: Die Leitung eines Hauses bekommt keine Auswertung
  ('HM046 Die Leitung bekommt die Auswertung des Nachbarhauses', 'src/lib/scope.ts', [("  if (ganz || (frage.locationId && !scope.ids.includes(frage.locationId))) {", "  if (ganz) {")]),  # soll: Die Leitung des NACHBARHAUSES liest nichts
]

_BEFEHL = ['node', '--env-file=.env', 'pruefungen/a7-mandantentrennung.mjs']
def _nur(muster):
    return {'PRUEF_SOFORT_ENDEN': '1', 'MT_NUR': muster}

RUNDEN = {
  'hm1': (_BEFEHL, HM1, _nur('^locations'), 'lauf'),
  'hm2': (_BEFEHL, HM2, _nur('^bereiche'), 'lauf'),
  'hm3': (_BEFEHL, HM3, _nur('^(employees|employee-profile)'), 'lauf'),
  'hm4': (_BEFEHL, HM4, _nur('^invitations'), 'lauf'),
  'hm5': (_BEFEHL, HM5, _nur('^(scheduling-period-notes|time-logs|timesheet-approval)'), 'lauf'),
  'hm6': (_BEFEHL, HM6, _nur('^(employee-requests|monthly-closings|overtime-requests)'), 'lauf'),
  'hm7': (_BEFEHL, HM7, _nur('^(workforce-score|employee/contact-colleague|stellen)'), 'lauf'),
  'hm8': (_BEFEHL, HM8, _nur('^(controlling$|fairness-engine|personnel-risk)'), 'lauf'),
}
