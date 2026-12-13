# -*- coding: utf-8 -*-
r"""§412 Die Gegenproben zum endgültigen Löschen eines Unternehmens und zum Löschen von Dateien — eingebunden von
`laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL.

Eine Runde, `ula` (`a90-unternehmen-loeschen.mjs`, endet am ersten roten Check) — UL01 bis UL08.

DREI GEGENPROBEN LÖSCHEN MEHR ALS DAS PROGRAMM (`LOESCHT_MEHR`)
`UL03` nimmt dem Löschen die Einschränkung auf das EINE Unternehmen — es leert dann jede Tabelle für alle. `UL04`
nimmt das Konto des Betreibers mit. `UL05` löscht auch bei falschem Namen. Der Läufer fährt sie nur gegen eine
Datenbank, die `therapie_ci_…` heißt — in einer Kopie mit eigenem Entwicklungsserver (`pruefungen/README.md`).
`UL03` ist die Gegenprobe, auf die es ankommt: Sie zeigt, dass die Prüfung merkt, wenn beim NACHBARN etwas fehlt.

WAS HIER NICHT STEHT, UND WARUM
  · Dass ein Objekt wirklich aus dem Speicher verschwindet: In keiner Prüfumgebung gibt es einen Objektspeicher.
    `UL06` zeigt nur, dass der Schlüssel vorgemerkt wird; dass der Vermerk VOR dem Löschen der Zeile entsteht,
    hält der Modultest an einer Attrappe fest.
  · Die Einteilung jeder einzelnen Tabelle: Sie steht im Modultest (`unternehmen-loeschen.test.ts`) — keine
    Tabelle darf „unbekannt" sein.
"""

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
UL = 'src/lib/unternehmen-loeschen.ts'
DL = 'src/lib/dateien-loeschen.ts'
RT = 'src/app/api/customers/[id]/route.ts'

ULA = [
  ('UL01 Nur die Zeile des Unternehmens und die Kinderdaten gehen (so stand es bis §412)', UL,
   [("    if (gruppe[m.name] !== 'kennung' || ZULETZT.includes(m.name) || m.name === 'StoredFile') continue",
     "    if (gruppe[m.name] !== 'kennung' || ZULETZT.includes(m.name) || m.name === 'StoredFile' || true) continue")]),  # soll: Der Betreiber löscht das Opfer endgültig (200) — die Antwort nennt je Tabelle, wie viele Zeilen gingen
  ('UL02 Die Konten bleiben stehen — sie könnten sich weiter anmelden (so stand es bis §412)', UL,
   [("  if (kontoIds.length) merke('User', (await prisma.user.deleteMany({ where: { id: { in: kontoIds }, role: { not: 'okun' } } })).count)",
     "  if (kontoIds.length) merke('User', 0)")]),  # soll: BLEIBT ETWAS?
  ('UL03 Das Löschen ist nicht auf das EINE Unternehmen eingeschränkt: Jede Tabelle wird für alle geleert', UL,
   [("    const oder = KENNUNGEN.filter(k => hatFeld(modell, k) && liste[k].length > 0).map(k => ({ [k]: { in: liste[k] } }))",
     "    const oder = KENNUNGEN.filter(k => hatFeld(modell, k) && liste[k].length > 0).map(k => ({ [k]: { not: 'niemand' } }))")]),  # soll: FEHLT ETWAS? Beim Nachbarn steht jede Zeile noch
  ('UL04 Ein Konto des Betreibers, das am Unternehmen hängt, geht mit', UL,
   [("""      // Ein Konto des Betreibers geht nie — auch nicht, wenn es versehentlich an diesem Unternehmen hängt.
      role: { not: 'okun' },""", """      // Ein Konto des Betreibers geht nie — auch nicht, wenn es versehentlich an diesem Unternehmen hängt.
      role: { not: 'niemand' },"""),
    ("  if (kontoIds.length) merke('User', (await prisma.user.deleteMany({ where: { id: { in: kontoIds }, role: { not: 'okun' } } })).count)",
     "  if (kontoIds.length) merke('User', (await prisma.user.deleteMany({ where: { id: { in: kontoIds } } })).count)")]),  # soll: … und in JEDER Tabelle fehlen genau so viele Zeilen, wie dem Opfer gehörten (ein Konto zu viel) — der Check zum Konto des Betreibers steht gleich danach
  ('UL05 Der Schnittstelle genügt irgendein Wort als Bestätigung (so stand es bis §412)', RT,
   [("    if (String(confirmName).trim() !== kunde.name.trim()) {", "    if (String(confirmName).trim() !== kunde.name.trim() && false) {")]),  # soll: Der Betreiber mit dem FALSCHEN Namen: 400
  ('UL06 Die Zeile einer Datei geht, ihr Schlüssel im Speicher wird nicht vorgemerkt (so stand es bis §412)', DL,
   [("  if (schluessel.length > 0) {\n    await db.objektRest.createMany(", "  if (schluessel.length > 0 && false) {\n    await db.objektRest.createMany(")]),  # soll: DIE DATEIEN: Die Zeilen des Opfers sind weg, und der Schlüssel seines Objekts im Speicher ist VORGEMERKT
  ('UL07 Was über das KIND hängt, bleibt stehen: Die Kinderdaten gehen nicht auf ihrem eigenen Weg', UL,
   [("  for (const [name, zahl] of Object.entries(await kitaDatenEntfernen(customerId))) merke(name, zahl)",
     "  for (const [name, zahl] of Object.entries({} as Record<string, number>)) merke(name, zahl)")]),  # soll: BLEIBT ETWAS?
  ('UL08 Die Ereignisse einer Bewerbung bleiben stehen — sie hängen nur über die Bewerbung', UL,
   [("  if (bewerbungen.length) merke('BewerbungEreignis', (await prisma.bewerbungEreignis.deleteMany({ where: { bewerbungId: { in: bewerbungen } } })).count)",
     "  if (bewerbungen.length) merke('BewerbungEreignis', 0)")]),  # soll: BLEIBT ETWAS?
]
LOESCHT_MEHR = {'UL03', 'UL04', 'UL05'}

RUNDEN = {
  'ula': (['node', '--env-file=.env', 'pruefungen/a90-unternehmen-loeschen.mjs'], ULA, _SOFORT, 'lauf'),
}
