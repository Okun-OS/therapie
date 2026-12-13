# -*- coding: utf-8 -*-
r"""§407 Die Gegenproben zu den Sitzungen — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL.

Eine Runde, `sza` (`a9-sitzungen.mjs`, endet am ersten roten Check) — SZ01 bis SZ12. Hier stehen viele, weil es
die Stelle ist, an der ein Fehler wehtut: Jede dieser Zeilen entscheidet, ob jemand drinbleibt, der draußen sein
soll — oder draußen landet, obwohl er nichts getan hat.

WAS HIER NICHT STEHT, UND WARUM
  · Die ersten Augenblicke nach dem Start (jede Marke gilt, bis die Tabelle geladen ist) und das Neuladen jede
    Minute: Beides zeigt sich in einem Lauf von einer halben Minute nicht. Die Regeln hält `sitzungen.test.ts`.
  · `customerId` und `employeeId` in der Liste dessen, was eine Sitzung beendet: Keine Schnittstelle ändert sie
    an einem Konto, das schon jemand benutzt (nur die Zuordnung alter Konten durch den Betreiber). Die Liste als
    Ganzes steht im Modultest.

WIE DER HAKEN ZU PRÜFEN IST
Der Haken am Klienten der Datenbank wird EINMAL angemeldet; was er tut, sieht er bei jedem Aufruf nach
(`prisma.ts`). Nur deshalb wirkt eine Gegenprobe an `prisma.ts` ohne Neustart des Servers. Wer die Runde gegen
einen Server fährt, der schon vor §407 lief, prüft den alten Haken — den Server vorher neu starten.
"""

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
SE = 'src/lib/session.ts'
PR = 'src/lib/prisma.ts'
ST = 'src/lib/sitzungstabelle.ts'
EN = 'src/lib/entities.ts'
PF = 'src/app/api/auth/profile/route.ts'
RA = 'src/app/api/locations/[id]/reassign-admin/route.ts'

SZA = [
  ('SZ01 Unterschrift und Alter genügen wieder (so stand es bis §407)', SE,
   [('    if (!sitzungGilt(payload)) return null', '    if (!sitzungGilt(payload) && false) return null')]),  # soll: Der Betreiber löscht ein Konto: Seine Marke gilt nicht mehr
  ('SZ02 Der Haken setzt den Zeitpunkt nicht: Ein neues Passwort beendet nichts', PR,
   [('    if (params.args?.data) params.args.data = mitSitzungsende(params.args.data)',
     '    if (params.args?.data) params.args.data = params.args.data')]),  # soll: Ein neues Passwort: Das ANDERE Gerät derselben Person ist draußen
  ('SZ03 Nach einem Schreiben wird die Tabelle nicht neu geladen — erst nach einer Minute', PR,
   [("""  const ergebnis = await next(params)
  tabelleNeuLaden()
  for (const ms of [1000, 5000]) {""", """  const ergebnis = await next(params)
  for (const ms of [] as number[]) {""")]),  # soll: Der Betreiber löscht ein Konto: Seine Marke gilt nicht mehr
  ('SZ04 Ein neues Passwort beendet keine Sitzung (das Feld fehlt in der Liste)', PR,
   [("  ['passwordHash', 'role', 'employeeId', 'locationId', 'customerId', 'bereichIds']",
     "  ['role', 'employeeId', 'locationId', 'customerId', 'bereichIds']")]),  # soll: Ein neues Passwort: Das ANDERE Gerät derselben Person ist draußen
  ('SZ05 Eine neue Rolle beendet keine Sitzung (das Feld fehlt in der Liste)', PR,
   [("  ['passwordHash', 'role', 'employeeId', 'locationId', 'customerId', 'bereichIds']",
     "  ['passwordHash', 'employeeId', 'locationId', 'customerId', 'bereichIds']")]),  # soll: Die Geschäftsführung wechselt die Leitung: Die Marken der bisherigen UND der neuen Leitung gelten nicht mehr
  ('SZ06 Beim Wechsel der Leitung bleiben die Konten, wie sie waren (so stand es bis §407)', EN,
   [("      if (gab.count > 0) await kontoNachziehen(tx, bisher, { role: 'employee' })", ''),
    ("    await kontoNachziehen(tx, newAdminEmployeeId, { role: 'admin', locationId })", '')]),  # soll: Die Geschäftsführung wechselt die Leitung: Die Marken der bisherigen UND der neuen Leitung gelten nicht mehr
  ('SZ07 Wer das Haus wechselt, bleibt mit dem Konto im alten (so stand es bis §407)', EN,
   [('    if (vorher) {\n      await kontoNachziehen(prisma, id, {', '    if (vorher && false) {\n      await kontoNachziehen(prisma, id, {')]),  # soll: Eine Person wechselt ins andere Haus
  ('SZ08 Das Konto wird bei jedem Speichern der Person „nachgezogen" — auch ohne Änderung', EN,
   [('        locationId: row.locationId !== vorher.locationId ? row.locationId : undefined,',
     '        locationId: row.locationId,')]),  # soll: GEGENPROBE: Wird eine Person mit UNVERÄNDERTEM Standort gespeichert
  ('SZ09 Nach einem neuen Passwort gibt es keine neue Marke: Auch dieses Gerät ist draußen', PF,
   [('  if (updates.name || updates.passwordHash) {', '  if (updates.name) {')]),  # soll: … aber dieses Gerät hat eine NEUE Marke bekommen und bleibt drin
  ('SZ10 Leitung eines Standorts kann werden, wer in einem anderen Haus arbeitet', RA,
   [('  if (person.locationId !== params.id) {', '  if (person.locationId !== params.id && false) {')]),  # soll: Leitung eines Standorts wird nur, wer dort arbeitet
  ('SZ11 Neue Bereiche beenden keine Sitzung (das Feld fehlt in der Liste)', PR,
   [("  ['passwordHash', 'role', 'employeeId', 'locationId', 'customerId', 'bereichIds']",
     "  ['passwordHash', 'role', 'employeeId', 'locationId', 'customerId']")]),  # soll: Eine Geschäftsführung wird auf einen Bereich begrenzt
  ('SZ12 Ein Konto, das nicht in der Tabelle steht, gilt trotzdem', ST,
   [("""    if (marke.iat > z.geladenUm) { tabelleNeuLaden(); return true }
    return false""", """    if (marke.iat > z.geladenUm) { tabelleNeuLaden(); return true }
    return true""")]),  # soll: Der Betreiber löscht ein Konto: Seine Marke gilt nicht mehr
]

RUNDEN = {
  'sza': (['node', '--env-file=.env', 'pruefungen/a9-sitzungen.mjs'], SZA, _SOFORT, 'lauf'),
}
