# -*- coding: utf-8 -*-
r"""§391 Die Gegenproben zum Chip, der am Tablet der Gruppe vorgehalten wird (der Server) — eingebunden von
`laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Tests oder Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen
Grund ist nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Zwei Runden:
  · `clm` an der Regel und an den Wächtern über den Quelltext (`kita-chip.test.ts`) — CL001–CL011
  · `ay` an der Schnittstelle (`ay-kita-chip-lesen.mjs`), endet am ersten roten Check — CL101–CL116; braucht
    den laufenden Server

WAS MAN BEIM LESEN WISSEN MUSS
  · Ob ein Chip etwas meldet, ist DOPPELT gesichert: Die Regel sagt „nur ein erwartetes Kind" (`chipMeldetAn`),
    und dahinter steht die Prüfung jeder Buchung (`kommenPruefen` — kein zweiter offener Aufenthalt). CL106 und
    CL107 (die Regel meldet auch ein gemeldetes oder anwesendes Kind) legen deshalb keinen zweiten Aufenthalt
    an; sie fallen daran auf, dass die Antwort nicht mehr „schon" sagt.

WAS HIER NICHT STEHT, UND WARUM
  · „Ein Chip aus dem anderen Haus gilt" an der Schnittstelle: Das Haus ist doppelt gesichert — die Frage nach
    dem Kind nennt das Haus, und die Gruppe des Kindes muss die des Tablets sein. Ohne das eine hält das andere.
    Die Zeile hält der Wächter (CL008). Ebenso Ida, deren Betreuung morgen beginnt: Sie hat heute noch keine
    Gruppe.
  · „Derselbe Chip zweimal im selben Augenblick": Ob zwei Anfragen ohne die Sperre zusammenstoßen, hängt am
    Augenblick (dieselbe Lehre wie I110 in §390). Die Sperre hält der Wächter (CL010).
  · Abschnitt 2 (die Gruppe bestätigt, die Gruppe weist zurück): Das Bestätigen und Zurückweisen einer Meldung
    gibt es seit §306, mit seinen Gegenproben dort. Der Abschnitt zeigt, dass eine Meldung vom Chip dieselbe
    Art Meldung ist.
  · Ohne Keks, ohne Kopf, ohne Edition: Die Tür ist die jedes Geräts (`requireGeraet`); ihre Gegenproben
    stehen in §382. Dass DIESE Schnittstelle sie als Erstes nimmt, hält der Wächter (CL006).
  · Der Hinweis aufs Telefon der Fachkräfte: Die Prüfung hat kein Telefon, das ihn empfängt.
"""

CH = 'src/lib/kita/chip.ts'
CL = 'src/app/api/geraet/chip/route.ts'

_TESTS = 'src/lib/__tests__/'
_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}

_REGEL = "  return stand === 'erwartet'\n"
_GERAET = '  const g = await requireGeraet(req)\n  if (g instanceof NextResponse) return g\n  const { geraet } = g\n'
_GEMELDET = 'rumpf: { ok: true, gemeldet: true, um: uhrzeit }'
_HAUS = 'where: { id: kindId, customerId: geraet.customerId, locationId: geraet.locationId },'
_BETREUT = 'if (!kind || kind.betreuungVon > tag || (kind.betreuungBis !== null && kind.betreuungBis < tag)) return unbekannt()'
_GRUPPE = '  if (await gruppeDesKindes(kind.id, tag) !== geraet.unitId) return unbekannt()\n'
_OFFEN = 'bestaetigtVon: null, bestaetigtAm: null,'
_SPERRE = "    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-aufenthalt:' + kind.id}))`\n"
_NICHTS = "if (!chipMeldetAn(stand)) return nichts(stand === 'gemeldet' || stand === 'da')"
_NUMMER = "  if (!p.ok) return NextResponse.json({ error: p.text, grund: 'keine_nummer' }, { status: 400 })\n"
_SUCHEN = 'const kindId = await kindZumChip(prisma, geraet.customerId, p.nummer)'

_AUCH = lambda stand: [(_REGEL, f"  return stand === 'erwartet' || stand === '{stand}'\n")]
_BESTAETIGT = [(_OFFEN, "bestaetigtVon: 'chip', bestaetigtAm: new Date(),")]
_NENNT_KIND = [(_GEMELDET, 'rumpf: { ok: true, gemeldet: true, um: uhrzeit, kindId: kind.id }')]
_BENUTZT = [(_GERAET, _GERAET + '  await prisma.kitaGeraet.update({ where: { id: geraet.id }, data: { zuletztAm: new Date() } })\n')]

CLM = [
  # — die Regel —
  ('CL001 Ein Chip meldet niemanden an', CH, [(_REGEL, "  return stand === 'da'\n")]),  # soll: ein Kind, das erwartet wird, meldet er an
  ('CL002 Ein Chip meldet auch ein Kind an, dessen Meldung schon wartet', CH, _AUCH('gemeldet')),  # soll: ist die Meldung schon da, geschieht nichts
  ('CL003 Ein Chip meldet auch ein Kind, das da ist', CH, _AUCH('da')),  # soll: ein Kind, das da ist, meldet er nicht ab
  ('CL004 Ein Chip meldet ein Kind nach dem Gehen von selbst wieder an', CH, _AUCH('gegangen')),  # soll: nach dem Gehen meldet er nicht von selbst wieder an
  ('CL005 Ein Chip meldet auch ein abgemeldetes Kind an', CH, _AUCH('abgemeldet')),  # soll: ein Kind, das für heute abgemeldet ist
  # — die Schnittstelle, am Quelltext —
  ('CL006 Gelesen wird die Anfrage, bevor feststeht, welches Gerät fragt', CL,
   [('  const g = await requireGeraet(req)\n', '  const vorab = await req.clone().text()\n  const g = await requireGeraet(req)\n')]),  # soll: sie fragt als Erstes, welches Gerät es ist
  ('CL007 Die Antwort nennt das Kind', CL, _NENNT_KIND),  # soll: keine Antwort nennt ein Kind
  ('CL008 Ein Chip aus einem anderen Haus desselben Trägers gilt', CL, [(_HAUS, 'where: { id: kindId, customerId: geraet.customerId },')]),  # soll: unbekannt ist unbekannt
  ('CL009 Angelegt wird eine bestätigte Anwesenheit', CL, _BESTAETIGT),  # soll: angelegt wird eine Meldung, keine Anwesenheit
  ('CL010 Gemeldet wird ohne die Sperre', CL, [(_SPERRE, '')]),  # soll: unter derselben Sperre wie jede Buchung des Kindes
  ('CL011 Das Vorhalten vermerkt, dass das Gerät benutzt wurde', CL, _BENUTZT),  # soll: das Vorhalten verlängert nichts
]

AY = [
  # — 1. ein Chip meldet an —
  ('CL101 Die Antwort nennt das Kind', CL, _NENNT_KIND),  # soll: Die Antwort hat genau diese Felder und nennt kein Kind
  ('CL102 Angelegt wird eine bestätigte Anwesenheit', CL, _BESTAETIGT),  # soll: Angelegt ist EIN Aufenthalt ohne Bestätigung
  ('CL103 Als Quelle steht „eltern" da', CL, [("kommenQuelle: 'chip',", "kommenQuelle: 'eltern',")]),  # soll: Angelegt ist EIN Aufenthalt ohne Bestätigung
  ('CL104 Das Vorhalten vermerkt, dass das Gerät benutzt wurde', CL, _BENUTZT),  # soll: Das Vorhalten hat am Gerät nichts verlängert
  ('CL105 Das Vorhalten steht im Zugriffsprotokoll', CL,
   [(_GRUPPE, _GRUPPE + "  await prisma.kitaZugriff.create({ data: { customerId: geraet.customerId, userId: `geraet:${geraet.id}`, art: 'liste', unitId: geraet.unitId, geraetId: geraet.id } })\n")]),  # soll: Im Zugriffsprotokoll steht zum Vorhalten nichts
  # — 3. nur ein Kind, das erwartet wird —
  ('CL106 Die Regel meldet auch ein Kind, dessen Meldung schon wartet', CH, _AUCH('gemeldet')),  # soll: Schon gemeldet, noch nicht bestätigt
  ('CL107 Die Regel meldet auch ein Kind, das da ist', CH, _AUCH('da')),  # soll: Ein Chip meldet nicht AB
  ('CL108 Ein Chip meldet ein Kind nach dem Gehen von selbst wieder an', CH, _AUCH('gegangen')),  # soll: War Anna schon gegangen
  ('CL109 Ein Chip meldet auch ein abgemeldetes Kind an', CH, _AUCH('abgemeldet')),  # soll: Ist Kurt für heute abgemeldet
  ('CL110 Die Antwort sagt nie „schon"', CL, [(_NICHTS, 'if (!chipMeldetAn(stand)) return nichts(false)')]),  # soll: Schon gemeldet, noch nicht bestätigt
  ('CL111 Die Antwort sagt immer „schon"', CL, [(_NICHTS, 'if (!chipMeldetAn(stand)) return nichts(true)')]),  # soll: War Anna schon gegangen
  ('CL112 Ein Chip meldet niemanden an', CH, [(_REGEL, "  return stand === 'da'\n")]),  # soll: Annas Chip am Tablet: 201
  # — 4. unbekannt ist unbekannt —
  ('CL113 Ein Chip der Gruppe nebenan gilt', CL, [(_GRUPPE, '')]),  # soll: Der Chip von Cleo aus der Gruppe nebenan
  ('CL114 Ein Kind, dessen Betreuung geendet hat, wird gemeldet', CL, [(_BETREUT, 'if (!kind) return unbekannt()')]),  # soll: Der Chip von Jana
  ('CL115 Eine falsche Nummer heißt „unbekannt"', CL, [(_NUMMER, '')]),  # soll: Was keine Nummer ist (sieben Zeichen): 400
  ('CL116 Gesucht wird mit dem, was getippt wurde — die Schreibweise zählt', CL,
   [(_SUCHEN, 'const kindId = await kindZumChip(prisma, geraet.customerId, String(roh.nummer))')]),  # soll: GEGENPROBE: Annas Chip, anders geschrieben
]

RUNDEN = {
  'clm': (['npx', 'vitest', 'run', _TESTS + 'kita-chip.test.ts'], CLM, {}, 'modul'),
  'ay': (['node', '--env-file=.env', 'pruefungen/ay-kita-chip-lesen.mjs'], AY, _SOFORT, 'lauf'),
}
