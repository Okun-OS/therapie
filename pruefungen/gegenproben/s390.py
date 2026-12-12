# -*- coding: utf-8 -*-
r"""§390 Die Gegenproben zum Chip eines Kindes (die Zuordnung auf dem Server) — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Tests oder Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen
Grund ist nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Zwei Runden:
  · `chm` an der Regel, am Siegel und an den Wächtern über den Quelltext (`kita-chip.test.ts`) — I001–I022
  · `ax` an der Schnittstelle (`ax-kita-chip.mjs`), endet am ersten roten Check — I101–I129 (ohne I110, siehe unten); braucht den
    laufenden Server

EINE GEGENPROBE JE FÄHIGKEIT, an der Stelle, an der sie am billigsten ist. Was die Regel ist, hält der Test an der
Regel; was der Server tut, die Prüfung an der Schnittstelle. Eine Seite gibt es in diesem Schritt noch nicht.

WAS HIER NICHT STEHT, UND WARUM
  · „Der tägliche Lauf nimmt ALLE Chips" (die Bedingung am Löschbefehl fehlt): Das löschte wirklich (Regel 3 des
    Läufers). Dass der Lauf zu WENIG löscht, zeigt die Schnittstelle (I126); dass die Bedingung Wort für Wort
    dasteht, hält der Wächter, und seine Gegenprobe ändert sie in eine, die nichts löscht (I022). Der Check
    „GEGENPROBE: Der Chip von Anna, die betreut wird, bleibt" hat deshalb keine eigene Gegenprobe.
  · „Auch die Leitung des anderen Hauses bekommt ihn für ihr Kind nicht": ein zweites Beispiel derselben Regel
    wie bei Bodo (I108) — ein Chip gehört EINEM Kind des Trägers. Eine Eindeutigkeit je Haus ließe sich nur mit
    einem anderen Siegel bauen.
  · „Der alte Chip ist wieder frei", „Der Chip ist wieder frei", „Geschrieben wurde dabei nichts", „Nach alledem
    steht Annas Chip, wie er war": Folgen der Checks davor (I111, I119, I113, I115–I117) — rot würden sie nur
    durch etwas, das dort schon auffällt.
  · Ohne Anmeldung (401) und ohne Edition (403): Die Tür ist die der Akte (`requireKita`); ihre Gegenproben
    stehen bei der Akte (§325) und bei der Edition (§298).
  · I017 (die Akte gibt die ganze Zeile heraus) fällt nur am Wächter auf: An der Schnittstelle käme dasselbe
    heraus, solange `chipDesKindes` nur Endung und Datum liest (I016) — zwei Sicherungen hintereinander.
  · „Zwei Fenster zugleich" hat an der Schnittstelle KEINE Gegenprobe: Ob zwei Anfragen ohne die Sperre wirklich
    zusammenstoßen, hängt am Augenblick. In einem Durchgang antwortete der Server der zweiten mit 500 (gefunden),
    im nächsten liefen sie hintereinander (nicht gefunden). Eine Gegenprobe, die nur manchmal auffällt, ist
    keine — I110 steht deshalb nicht mehr in der Runde. Die Sperre hält der Wächter (I021); der Check zeigt,
    dass MIT ihr aus dem Zusammenstoß eine Absage wird und kein Fehler.
"""

CH = 'src/lib/kita/chip.ts'
CD = 'src/lib/kita/chipdaten.ts'
CR = 'src/app/api/kita/kinder/[id]/chip/route.ts'
AK = 'src/app/api/kita/kinder/[id]/route.ts'
LK = 'src/lib/kita/loeschkonzept.ts'
AW = 'src/lib/kita/auskunftsworte.ts'

_TESTS = 'src/lib/__tests__/'
_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}

# ── die Regel ───────────────────────────────────────────────────────────────
_NUMMER = r"const nummer = roh.replace(/[\s:.,-]/g, '').toUpperCase()"
_KEIN_TEXT = "if (typeof roh !== 'string') return { ok: false, text: 'Bitte die Nummer des Chips eintragen.' }"
_ZEICHEN = 'if (!/^[0-9A-Z]+$/.test(nummer)) {'
_ENDUNG = 'endung: nummer.slice(-CHIP_ENDUNG)'

# ── das Siegel und die Zeile ────────────────────────────────────────────────
_SIEGEL = "createHmac('sha256', kitaSiegelschluessel('chip')).update(`${customerId}:${nummer}`).digest('hex')"
_VERGEBEN = "  if (traegt && traegt.kindId !== p.kindId) return { ok: false, grund: 'vergeben' }\n"
_DERSELBE = '  if (traegt) return { ok: true, geaendert: false, ersetzt: false, chip: { endung: traegt.endung, ausgegebenAm: traegt.ausgegebenAm } }\n'
_ANLEGEN = 'kindId: p.kindId, siegel, endung: p.endung,'
_ERSETZEN = '      data: { siegel, endung: p.endung, ausgegebenAm: jetzt, ausgegebenVon: p.userId },'
_LESEN = 'select: { endung: true, ausgegebenAm: true } })\n}'
_WEG = 'return (await db.kindChip.deleteMany({ where: { kindId } })).count > 0'
_HAT_SCHON = "  if (bisher && !p.ersetzen) return { ok: false, grund: 'hat_schon', chip: { endung: bisher.endung, ausgegebenAm: bisher.ausgegebenAm } }\n"

# ── die Schnittstelle ───────────────────────────────────────────────────────
_PUT = "export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {\n  const k = await requireKita(req, KITA_LEITUNG)\n"
_DEL = "export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {\n  const k = await requireKita(req, KITA_LEITUNG)\n"
_TEAM = "['employee', 'admin', 'company']"
_KIND = "  const kind = await kindHolen(k, params.id)\n  if (kind instanceof NextResponse) return kind\n\n  const roh = await req.json()"
_KIND_OHNE_HAUS = ("  const kind = await prisma.kind.findFirst({ where: { id: params.id, customerId: k.customerId } })\n"
                   "  if (!kind) return NextResponse.json({ error: 'Kind nicht gefunden' }, { status: 404 })\n\n  const roh = await req.json()")
_GEPRUEFT = '  if (!p.ok) return NextResponse.json({ error: p.text }, { status: 400 })\n'
_SPERRE_PUT = '  const ergebnis = await prisma.$transaction(async db => {\n    await aktenfelderSperren(db, k.customerId)\n'
_BEENDET = 'if (jetzt.betreuungBis && jetzt.betreuungBis < heute) {'
_ABSAGE = "          grund: 'vergeben',\n"
_VERMERK = "details: { chip: ergebnis.ersetzt ? 'ersetzt' : 'zugewiesen' },"
_ANTWORT = 'return NextResponse.json({ ok: true, geaendert: ergebnis.geaendert, chip: ergebnis.chip })'
_AKTE = 'chip: chip ? { endung: chip.endung, ausgegebenAm: chip.ausgegebenAm } : null,'

# ── das Löschkonzept und die Auskunft ───────────────────────────────────────
_AUSKUNFT = 'return chip ? [{ nummerEndetAuf: chip.endung, ausgegebenAm: chip.ausgegebenAm }] : []'
_LAUF = ('      bericht.chipsGeloescht = (await db.kindChip.deleteMany({\n'
         '        where: { kindId: { in: beendetIds } },\n      })).count\n')
_MIT_KIND = '    await db.kindChip.deleteMany({ where: { kindId } })\n'

_NUMMER_ALS_ENDUNG = [(_ANLEGEN, 'kindId: p.kindId, siegel, endung: p.nummer,')]
_NUMMER_IM_VERMERK = [(_VERMERK, "details: { chip: ergebnis.ersetzt ? 'ersetzt' : 'zugewiesen', nummer: p.nummer },")]
_FACHKRAFT_GIBT = [(_PUT, _PUT.replace('KITA_LEITUNG', _TEAM))]
_OHNE_SPERRE = [(_SPERRE_PUT, '  const ergebnis = await prisma.$transaction(async db => {\n')]

CHM = [
  # — was eine Nummer ist —
  ('I001 Führende Nullen fallen weg', CH, [(_NUMMER, _NUMMER + ".replace(/^0+/, '')")]),  # soll: führende Nullen gehören zur Nummer
  ('I002 Klein bleibt klein', CH, [(_NUMMER, r"const nummer = roh.replace(/[\s:.,-]/g, '')")]),  # soll: klein geschrieben ist es dieselbe Nummer
  ('I003 Nur Leerzeichen fallen weg', CH, [(_NUMMER, r"const nummer = roh.replace(/\s/g, '').toUpperCase()")]),  # soll: Trennzeichen fallen weg
  ('I004 Die Endung sind die ERSTEN vier Zeichen', CH, [(_ENDUNG, 'endung: nummer.slice(0, CHIP_ENDUNG)')]),  # soll: die Endung sind die letzten vier Zeichen
  ('I005 Sieben Zeichen reichen', CH, [('export const CHIP_MIN = 8', 'export const CHIP_MIN = 7')]),  # soll: sieben Zeichen sind zu wenig
  ('I006 Neun müssen es sein', CH, [('export const CHIP_MIN = 8', 'export const CHIP_MIN = 9')]),  # soll: acht reichen
  ('I007 Einunddreißig ist das Ende', CH, [('export const CHIP_MAX = 32', 'export const CHIP_MAX = 31')]),  # soll: zweiunddreißig gehen noch
  ('I008 Dreiunddreißig gehen auch', CH, [('export const CHIP_MAX = 32', 'export const CHIP_MAX = 33')]),  # soll: dreiunddreißig nicht mehr
  ('I009 Gezählt wird mit den Trennzeichen', CH,
   [('if (nummer.length < CHIP_MIN || nummer.length > CHIP_MAX) {', 'if (roh.trim().length < CHIP_MIN || roh.trim().length > CHIP_MAX) {')]),  # soll: gezählt wird ohne die Trennzeichen
  ('I010 Der Satz nennt die Länge nicht', CH, [(' — diese hat ${nummer.length}.`', '.`')]),  # soll: der Satz nennt, wie viele Zeichen es waren
  ('I011 Jedes Zeichen gilt', CH, [(_ZEICHEN, 'if (nummer.includes(String.fromCharCode(0))) {')]),  # soll: ein anderes Zeichen als Ziffer oder Buchstabe
  ('I012 Eine Zahl wird zum Text gemacht', CH,
   [(_KEIN_TEXT, "if (roh == null) return { ok: false, text: 'Bitte die Nummer des Chips eintragen.' }"),
    (_NUMMER, r"const nummer = String(roh).replace(/[\s:.,-]/g, '').toUpperCase()")]),  # soll: eine Zahl ist kein Text
  # — das Siegel —
  ('I013 Der Träger steckt nicht im Siegel', CD, [(_SIEGEL, "createHmac('sha256', kitaSiegelschluessel('chip')).update(nummer).digest('hex')")]),  # soll: derselbe Chip bei einem anderen Träger
  ('I014 Das Siegel teilt seinen Zweck mit dem Code der Geräte', CD,
   [(_SIEGEL, "createHmac('sha256', kitaSiegelschluessel('geraete-code')).update(`${customerId}:${nummer}`).digest('hex')")]),  # soll: es hat seinen eigenen Zweck
  ('I015 Das Siegel ist ein bloßer Abdruck, ohne Schlüssel', CD,
   [("import { createHmac } from 'crypto'", "import { createHash } from 'crypto'"),
    (_SIEGEL, "createHash('sha256').update(`${customerId}:${nummer}`).digest('hex')")]),  # soll: es ist kein bloßer Abdruck
  # — wo die Nummer nicht stehen darf —
  ('I016 Die Akte liest das Siegel mit', CD, [(_LESEN, 'select: { endung: true, ausgegebenAm: true, siegel: true } })\n}')]),  # soll: gelesen wird für die Akte nur die Endung und das Datum
  ('I017 Die Akte gibt die ganze Zeile heraus', AK, [(_AKTE, 'chip,')]),  # soll: gelesen wird für die Akte nur die Endung und das Datum
  ('I018 Die Nummer steht in der Spalte der Endung', CD, _NUMMER_ALS_ENDUNG),  # soll: abgelegt wird das Siegel und die Endung
  ('I019 Im Protokoll der Änderungen steht die Nummer', CR, _NUMMER_IM_VERMERK),  # soll: im Protokoll der Änderungen steht, DASS
  ('I020 Auch eine Fachkraft darf zuweisen', CR, _FACHKRAFT_GIBT),  # soll: zuweisen und wegnehmen darf nur die Leitung
  ('I021 Zugewiesen wird ohne die Sperre des Trägers', CR, _OHNE_SPERRE),  # soll: beides geschieht unter der Sperre des Trägers
  ('I022 Der tägliche Lauf löscht unter einer anderen Bedingung', LK,
   [(_LAUF, _LAUF.replace('where: { kindId: { in: beendetIds } },', "where: { kindId: { in: beendetIds }, customerId: 'niemand' },"))]),  # soll: der tägliche Lauf nimmt nur die Chips der Kinder
]

AX = [
  # — 1. ohne Chip —
  ('I101 Die Akte nennt einen Chip, wo keiner ist', AK,
   [(_AKTE, "chip: chip ? { endung: chip.endung, ausgegebenAm: chip.ausgegebenAm } : { endung: '', ausgegebenAm: null },")]),  # soll: In Annas Akte steht: kein Chip
  # — 2. zuweisen —
  ('I102 Die Nummer steht in der Spalte der Endung', CD, _NUMMER_ALS_ENDUNG),  # soll: Die Leitung weist Anna einen Chip zu (200)
  ('I103 Die Antwort nennt die Nummer', CR,
   [(_ANTWORT, 'return NextResponse.json({ ok: true, geaendert: ergebnis.geaendert, chip: ergebnis.chip, nummer: p.nummer })')]),  # soll: In der Antwort steht weder die Nummer noch das Siegel
  ('I104 Die Akte nennt den Chip nicht', AK, [(_AKTE, 'chip: null,')]),  # soll: Annas Akte zeigt den Chip
  ('I105 Im Protokoll der Änderungen steht die Nummer', CR, _NUMMER_IM_VERMERK),  # soll: — ohne die Nummer
  # — 3. derselbe Chip noch einmal —
  ('I106 Derselbe Chip noch einmal wird neu geschrieben', CD, [(_DERSELBE, '')]),  # soll: Dieselbe Nummer, anders geschrieben, für dasselbe Kind
  ('I107 Jedes Zuweisen wird vermerkt, auch eines, das nichts ändert', CR, [('  if (ergebnis.geaendert) {', '  if (ergebnis.ok) {')]),  # soll: das Datum der Ausgabe ist geblieben
  # — 4. ein Chip gehört einem Kind —
  ('I108 Ein vergebener Chip wird nicht abgelehnt', CD, [(_VERGEBEN, '  if (traegt && traegt.kindId !== p.kindId) traegt.kindId = p.kindId\n')]),  # soll: Derselbe Chip für Bodo: 409
  ('I109 Die Absage nennt, bei welchem Kind der Chip liegt', CR,
   [(_ABSAGE, _ABSAGE + "          gehoertZu: (await db.kindChip.findFirst({ where: { customerId: k.customerId, endung: p.endung } }))?.kindId,\n")]),  # soll: Die Absage sagt nicht, wem der Chip gehört
  # — 5. ersetzen —
  ('I128 Ein vorhandener Chip wird ohne Nachfrage überschrieben', CD, [(_HAT_SCHON, '')]),  # soll: wird ein vorhandener Chip nicht überschrieben
  ('I129 Auch ausdrücklich wird nicht ersetzt', CR, [('      ersetzen: roh.ersetzen === true,\n', '      ersetzen: false,\n')]),  # soll: Ein neuer Chip für Anna
  ('I111 Beim Ersetzen bleibt das alte Siegel stehen', CD, [(_ERSETZEN, '      data: { endung: p.endung, ausgegebenAm: jetzt, ausgegebenVon: p.userId },')]),  # soll: Ein neuer Chip für Anna
  ('I112 Ersetzt heißt im Protokoll zugewiesen', CR, [(_VERMERK, "details: { chip: 'zugewiesen' },")]),  # soll: Änderungen steht „ersetzt
  # — 6. was keine Nummer ist —
  ('I113 Die Schnittstelle prüft die Nummer nicht', CR, [(_GEPRUEFT, '')]),  # soll: Gar keine Nummer: 400
  ('I114 Sieben Zeichen reichen', CH, [('export const CHIP_MIN = 8', 'export const CHIP_MIN = 7')]),  # soll: Sieben Zeichen: 400
  # — 7. wer darf —
  ('I115 Auch eine Fachkraft darf zuweisen', CR, _FACHKRAFT_GIBT),  # soll: Eine Fachkraft: 403
  ('I116 Wegnehmen darf jeder im Team', CR, [(_DEL, _DEL.replace('KITA_LEITUNG', _TEAM))]),  # soll: Eine Fachkraft: 403
  ('I117 Die Leitung weist in jedem Haus des Trägers zu', CR, [(_KIND, _KIND_OHNE_HAUS)]),  # soll: Die Leitung des anderen Hauses: 404
  ('I118 Der Träger darf nicht zuweisen', CR, [(_PUT, _PUT.replace('KITA_LEITUNG', "['admin']"))]),  # soll: GEGENPROBE: Der Träger darf es in jedem Haus
  # — 8. wegnehmen —
  ('I119 Wegnehmen löscht nichts', CD, [(_WEG, 'return (await db.kindChip.count({ where: { kindId } })) > 0')]),  # soll: Die Leitung nimmt Anna den Chip weg
  ('I120 Wegnehmen wird nicht vermerkt', CR, [('  if (entfernt) {', '  if (entfernt && !k) {')]),  # soll: Änderungen steht „entfernt
  ('I121 Jedes Wegnehmen wird vermerkt, auch eines, das nichts wegnimmt', CR, [('  if (entfernt) {', '  if (k) {')]),  # soll: Noch einmal wegnehmen
  # — 9. in der Auskunft —
  ('I122 Die Auskunft nennt den Chip nicht', LK, [(_AUSKUNFT, 'return chip ? [] : []')]),  # soll: In der Auskunft steht ein Abschnitt
  ('I123 Die Auskunft nennt auch das Siegel', LK,
   [(_AUSKUNFT, 'return chip ? [{ nummerEndetAuf: chip.endung, ausgegebenAm: chip.ausgegebenAm, siegel: chip.siegel }] : []')]),  # soll: In der Auskunft steht ein Abschnitt
  ('I124 Ein Feld der Auskunft hat keinen Namen', AW, [("nummerEndetAuf: 'Die Nummer endet auf', ", '')]),  # soll: In Worten: worauf die Nummer endet
  # — 10. was geht, wenn es Zeit ist —
  ('I125 Nach dem Ende der Betreuung wird weiter zugewiesen', CR, [(_BEENDET, "if (jetzt.betreuungBis && jetzt.betreuungBis < '0000-00-00') {")]),  # soll: Janas Betreuung endete gestern
  ('I126 Der tägliche Lauf lässt den Chip liegen', LK, [(_LAUF, '      bericht.chipsGeloescht = 0\n')]),  # soll: Kurts Betreuung endet
  ('I127 Mit dem Kind bleibt sein Chip liegen', LK, [(_MIT_KIND, '')]),  # soll: und nach dem Entfernen des Kindes ist auch er weg
]

RUNDEN = {
  'chm': (['npx', 'vitest', 'run', _TESTS + 'kita-chip.test.ts'], CHM, {}, 'modul'),
  'ax': (['node', '--env-file=.env', 'pruefungen/ax-kita-chip.mjs'], AX, _SOFORT, 'lauf'),
}
