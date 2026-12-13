# -*- coding: utf-8 -*-
"""§366 Die Gegenproben zu den Einwilligungen (Serverteil) — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen Grund ist
nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Zwei Runden: `ewm` an den Modultests und Wächtern, `aq` an den Schnittstellen (braucht den laufenden Server).

DREI GEGENPROBEN LÖSCHEN MEHR ALS DAS PROGRAMM (`LOESCHT_MEHR`)
`Q71` und `Q72` geben dem täglichen Lauf einen Löschbefehl, den er nicht hat (nach Alter; mit dem Ende der
Betreuung), `Q77` nimmt dem Entfernen eines Trägers die Bedingung. Der Läufer fährt sie nur gegen eine Datenbank,
die `therapie_ci_…` heißt.

WAS HIER NICHT STEHT, UND WARUM
Vier Dinge sind an der Schnittstelle „zwei Schlösser an einer Tür" — nimmt man EINES weg, hält das andere, und
keine Anfrage sieht den Unterschied. Sie stehen deshalb nur am Quelltext (Runde `ewm`) oder gar nicht:
  · Dass die Datenschicht das Thema im Haus DES KINDES sucht und ein beendetes abweist: Die Schnittstelle der
    Eltern liest beides schon vorab (damit es kein Kennwort kostet) — `Q31` und `Q61` nehmen das Vorab-Lesen weg,
    und dann fällt es am gezählten Fehlversuch auf. Die Zeilen in der Datenschicht hält der Wächter (`W33`).
  · Dass ein Thema beim SELBEN Träger gesucht wird: Die Häuser der Leitung gehören immer ihrem Träger.
  · Dass Eltern je Kind nur die Themen SEINES Hauses sehen: Niemand in dieser Prüfung hat Kinder in zwei Häusern.
    Antworten ließe sich auf ein fremdes ohnehin nicht (`Q31`); die Zeile hält der Wächter (`W36`).
  · Dass zwei GLEICHZEITIGE Antworten in der Reihenfolge gelten, in der sie verarbeitet werden (die Uhr unter der
    Sperre): An der Schnittstelle kommen die Anfragen nacheinander. Nur am Quelltext (`W31`, `W27`).
  · Dass die Fassung UNTER der Sperre noch einmal verglichen wird: Die Schnittstelle vergleicht schon vorher
    (damit es kein Kennwort kostet) — `Q92` nimmt das weg, und dann fällt es am gezählten Fehlversuch auf. Die
    Zeile in der Datenschicht hält der Wächter (`W58`).
Und zwei Dinge lassen sich an der Schnittstelle gar nicht herstellen, weil sie Gleichzeitigkeit brauchen: dass
das Sorgerecht unter der Sperre noch einmal gelesen wird (`W60`), und dass beim Ändern eines Themas unter der
Sperre aus der Zeile ergänzt wird, die DORT gelesen ist (`W61`). Nur am Quelltext.
Dass „die Gruppe sieht den Stand" die Fassung nicht ändert, hat an der Schnittstelle keinen eigenen Fehler: Wer
es in die Fassung hineinrechnet (`W52`), bekommt dort gar kein Ja mehr zustande — das fiele viel früher auf.
Dass Leitung und Träger nicht für ein Kind antworten können, entscheidet `requireEltern` — seine Gegenproben
stehen bei `ab-kita-eltern`. Hier hält der Wächter fest, dass es keinen ZWEITEN Weg gibt (`W38`, `W39`).
"""

EW = 'src/lib/kita/einwilligung.ts'
ED = 'src/lib/kita/einwilligungsdaten.ts'
RE = 'src/app/api/eltern/einwilligungen/route.ts'
RL = 'src/app/api/kita/einwilligungen/route.ts'
RD = 'src/app/api/kita/einwilligungen/[id]/route.ts'
LK = 'src/lib/kita/loeschkonzept.ts'
AW = 'src/lib/kita/auskunftsworte.ts'
KF = 'src/components/kita/KitaFristen.tsx'
EF = 'src/lib/kita/einwilligungsfassung.ts'

# ── Stücke, die in mehreren Gegenproben vorkommen ─────────────────────────
_TITEL = r"  const titel = b.titel.replace(/\s+/g, ' ').trim()"
_TITEL_MAX = "  if (titel.length > EINWILLIGUNG_TITEL_MAX) {"
_TEXT_MAX = "  if (text.length > EINWILLIGUNG_TEXT_MAX) {"
_ANTWORT = "  return roh === 'ja' || roh === 'nein' ? roh : null"
_NEUESTE = "    if (!bisher || a.am.getTime() >= bisher.am.getTime()) je.set(a.userId, a)"
_STAND = ("  const zaehlt = neuesteJeKonto(antworten).filter(a => sorgeberechtigt.includes(a.userId))\n"
          "  if (zaehlt.some(a => a.antwort === 'nein')) return 'nein'\n"
          "  return zaehlt.some(a => a.antwort === 'ja') ? 'ja' : 'offen'")
_STAND_JA_SCHLAEGT = ("  const zaehlt = neuesteJeKonto(antworten).filter(a => sorgeberechtigt.includes(a.userId))\n"
                      "  if (zaehlt.some(a => a.antwort === 'ja')) return 'ja'\n"
                      "  return zaehlt.some(a => a.antwort === 'nein') ? 'nein' : 'offen'")
_STAND_NEUESTE = ("  const zaehlt = neuesteJeKonto(antworten).filter(a => sorgeberechtigt.includes(a.userId))\n"
                  "  const letzte = [...zaehlt].sort((x, y) => y.am.getTime() - x.am.getTime())[0]\n"
                  "  return letzte ? letzte.antwort : 'offen'")
_STAND_ALLE = ("  const zaehlt = neuesteJeKonto(antworten)\n"
               "  if (zaehlt.some(a => a.antwort === 'nein')) return 'nein'\n"
               "  return zaehlt.some(a => a.antwort === 'ja') ? 'ja' : 'offen'")
_NUR_JA = "  if (antwort === 'ja') {"
_NAME_DANN_KENNWORT = ("    const n = namePruefen(b.name, gefuehrt)\n"
                       "    if (!n.ok) return fehler(n.text, 400, { code: n.code })\n"
                       "    const abgewiesen = await kennwortBestaetigen(req, e, b.passwort, {\n"
                       "      entityType: 'KindEinwilligung', wo: 'Einwilligung erteilen',\n"
                       "      bitte: 'Bitte bestätigen Sie die Einwilligung mit Ihrem Kennwort.',\n"
                       "    })\n"
                       "    if (abgewiesen) return abgewiesen\n")
_KENNWORT_DANN_NAME = ("    const abgewiesen = await kennwortBestaetigen(req, e, b.passwort, {\n"
                       "      entityType: 'KindEinwilligung', wo: 'Einwilligung erteilen',\n"
                       "      bitte: 'Bitte bestätigen Sie die Einwilligung mit Ihrem Kennwort.',\n"
                       "    })\n"
                       "    if (abgewiesen) return abgewiesen\n"
                       "    const n = namePruefen(b.name, gefuehrt)\n"
                       "    if (!n.ok) return fehler(n.text, 400, { code: n.code })\n")
_VORAB_THEMA = "      where: { id: b.themaId, customerId: e.customerId, locationId: kind.locationId },\n"
_VORAB_THEMA_OHNE_HAUS = "      where: { id: b.themaId, customerId: e.customerId },\n"
_FEST = "    if (geaendert.includes('titel') || geaendert.includes('text')) {"
_ZAEHLUNG = "      const heuteSchon = bisher.filter(b => b.antwort === 'ja' && b.createdAt > seit).length"
_NUR_JA_GEZAEHLT = "    if (e.antwort === 'ja') {\n      const seit"
_UHR = "    const jetzt = new Date(Math.max(Date.now(), letzte + 1))"
_WORTLAUT = "        wortlautVerschluesselt: kitaVerschluesseln(einwilligungWortlaut(kind.vorname, thema, e.antwort, widerruf)),"
_UNTERSCHRIFT = "        unterschrift: e.antwort === 'ja' ? UNTERSCHRIFT_NAME_KENNWORT : UNTERSCHRIFT_OHNE,"
_ELTERN_OFFENE = "      where: { customerId: e.customerId, locationId: { in: kinder.map(k => k.locationId) }, beendetAm: null },"
_LISTE_BETREUT = ("      customerId: thema.customerId, locationId: thema.locationId,\n"
                  "      OR: [{ betreuungBis: null }, { betreuungBis: { gte: heute } }],")
_ZAHLEN_BETREUT = ("      customerId, locationId: { in: Array.from(new Set(offen.map(t => t.locationId))) },\n"
                   "      OR: [{ betreuungBis: null }, { betreuungBis: { gte: heute } }],")
_BEENDET_STAND = "    kinder: t.beendetAm ? kinder.map(kind => ({ ...kind, stand: 'beendet' as const })) : kinder,"
_FESTHALTEN = "  await zugriffFesthalten(k, 'einwilligung')\n"
_DYNAMISCH = "export const dynamic = 'force-dynamic'"
_MIT_STAMMDATEN = "        bericht.einwilligungenGeloescht += (await db.kindEinwilligung.deleteMany({ where: { kindId: kind.id } })).count\n"
_MIT_KIND = "    await db.kindEinwilligung.deleteMany({ where: { kindId } })\n"
_TRAEGER_ANTWORTEN = "    entfernt.KindEinwilligung = (await db.kindEinwilligung.deleteMany({ where: { customerId } })).count\n"
_TRAEGER_THEMEN = "    entfernt.KitaEinwilligungsthema = (await db.kitaEinwilligungsthema.deleteMany({ where: { customerId } })).count\n"
_WIDERRUFEN_JE_THEMA = "    const widerrufen = new Set(themaIds.flatMap(t => Array.from(widerrufe(zeilen.filter(z => z.themaId === t)))))"
_AUSKUNFT_WORTE = "  einwilligungen: { antwort: 'Antwort', am: 'Erklärt am' },"
_OFFENE_IM_HAUS = "      where: { customerId: e.customerId, locationId: e.locationId, beendetAm: null }, select: { titel: true },"
_GLEICHER_TITEL = "const gleicherTitel = (a: string, b: string) => a.toLocaleLowerCase('de-DE') === b.toLocaleLowerCase('de-DE')"
_ANLEGEN_FRAGT = "  if (e.roh.trotzdem !== true) {\n    const name = await nameImThema(e, p.wert)"
_AENDERN_FRAGT = "  if (textNeu && e.roh.trotzdem !== true) {"
_OBERGRENZE = "    if (offen.length >= EINWILLIGUNG_THEMEN_JE_HAUS) {"
_HAT_ANTWORTEN_AENDERN = "      if (antworten > 0) {"
_FASSUNG = "JSON.stringify([thema.titel, thema.text])"
_FASSUNG_FEHLT = "    if (!istFassung(b.fassung)) {"
_FASSUNG_VORAB = "    if (themaFassung(thema) !== b.fassung) return fehler(TEXT_GEAENDERT.text, TEXT_GEAENDERT.status, { grund: TEXT_GEAENDERT.grund })\n"
_FASSUNG_SPERRE = "    if (e.antwort === 'ja' && themaFassung(thema) !== e.fassung) return TEXT_GEAENDERT"
_SORGE_SPERRE = "    if (!konten.includes(e.userId)) return { ok: false as const, status: 404, grund: 'nicht_gefunden', text: 'Kind nicht gefunden' }\n"
_WO_IM_HAUS = "      where: { id: e.id, customerId: e.customerId, locationId: { in: e.standortIds } },\n"
_WO_OHNE_HAUS = "      where: { id: e.id, customerId: e.customerId },\n"

# ══ Runde `ewm`: Modultests und Wächter ═══════════════════════════════════
EWM = [
  # ── Die Regeln (einwilligung.ts) ──
  ('W01 Thema: der Titel behält Zeilenumbrüche und doppelte Leerzeichen', EW,
   [(_TITEL, "  const titel = b.titel.trim()")]),                                           # soll: der Titel wird eine Zeile
  ('W02 Thema: ein Titel mit genau 80 Zeichen ist schon zu lang', EW,
   [(_TITEL_MAX, "  if (titel.length >= EINWILLIGUNG_TITEL_MAX) {")]),                      # soll: die Längen
  ('W03 Thema: der Text darf ein Zeichen länger sein', EW,
   [(_TEXT_MAX, "  if (text.length > EINWILLIGUNG_TEXT_MAX + 1) {")]),                      # soll: die Längen
  ('W04 Thema: Leerzeilen in Folge bleiben stehen', EW,
   [(r"    .replace(/\n{3,}/g, '\n\n').trim()", "    .trim()")]),                          # soll: der Titel wird eine Zeile
  ('W05 Thema: „für die Gruppe" nimmt auch ein Wort oder eine Zahl', EW,
   [("  if (b.fuerGruppe !== undefined && typeof b.fuerGruppe !== 'boolean') {", "  if (b.fuerGruppe === null) {")]),  # soll: ist ja oder nein
  ('W06 Antwort: „Ja" und „NEIN" gelten auch', EW,
   [(_ANTWORT, "  const k = typeof roh === 'string' ? roh.toLowerCase() : roh\n  return k === 'ja' || k === 'nein' ? k : null")]),  # soll: nur „ja" und „nein" sind Antworten
  ('W07 Satz: beim Ja fehlt der Text des Themas', EW,
   [(r"    return `${kopf}: Ich willige ein — „${thema.titel}“.\n\n${thema.text}\n\n`",
     r"    return `${kopf}: Ich willige ein — „${thema.titel}“.\n\n`")]),                   # soll: das Ja: der Satz nennt
  ('W08 Satz: Widerruf und erstes Nein sind vertauscht', EW,
   [("  return davorJa\n    ? `${kopf}: Ich widerrufe", "  return !davorJa\n    ? `${kopf}: Ich widerrufe")]),  # soll: das Nein: ein Satz
  ('W09 Neueste: je Konto gilt die ERSTE Antwort', EW,
   [(_NEUESTE, "    if (!bisher) je.set(a.userId, a)")]),                                    # soll: je Konto zählt die neueste Antwort
  ('W10 Neueste: bei gleichem Zeitpunkt gilt die frühere in der Liste', EW,
   [(_NEUESTE, "    if (!bisher || a.am.getTime() > bisher.am.getTime()) je.set(a.userId, a)")]),  # soll: bei gleichem Zeitpunkt
  ('W11 Neueste: es gilt, was zuletzt in der Liste steht — gleich wie alt', EW,
   [(_NEUESTE, "    je.set(a.userId, a)")]),                                                # soll: GEGENPROBE: eine ÄLTERE Antwort
  ('W12 Stand: ein Ja genügt — das Nein des anderen zählt nicht', EW,
   [(_STAND, _STAND_JA_SCHLAEGT)]),                                                         # soll: das Nein des einen hebt das Ja
  ('W13 Stand: es gilt die neueste Antwort, gleich von wem (wie beim Heimweg)', EW,
   [(_STAND, _STAND_NEUESTE)]),                                                             # soll: das Nein des einen hebt das Ja
  ('W14 Stand: auch wer nicht mehr sorgeberechtigt ist, zählt mit', EW,
   [(_STAND, _STAND_ALLE)]),                                                                # soll: wer nicht mehr sorgeberechtigt ist
  ('W15 Worte: jedes Nein heißt „widerrufen"', EW,
   [("  return antwort === 'ja' ? 'eingewilligt' : widerruf ? 'widerrufen' : 'nicht eingewilligt'",
     "  return antwort === 'ja' ? 'eingewilligt' : 'widerrufen'")]),                        # soll: in Worten
  ('W16 Widerruf: das Ja der ANDEREN macht mein Nein zum Widerruf', EW,
   [("    if (a.antwort === 'nein' && zuletzt.get(a.userId) === 'ja') ids.add(a.id)",
     "    if (a.antwort === 'nein' && Array.from(zuletzt.values()).includes('ja')) ids.add(a.id)")]),  # soll: das Ja der ANDEREN
  ('W17 Widerruf: auch das zweite Nein nach einem Ja widerruft', EW,
   [("    zuletzt.set(a.userId, a.antwort)", "    if (a.antwort === 'ja') zuletzt.set(a.userId, a.antwort)")]),  # soll: nur das Nein direkt nach dem Ja
  ('W18 Zahlen: „offen" zählt alles, was nicht Ja ist', ED,
   [("    offen: kinder.filter(k => k.stand === 'offen').length,", "    offen: kinder.filter(k => k.stand !== 'ja').length,")]),  # soll: die Kinder je Stand
  # ── Die Schnittstelle der Eltern (Quelltext) ──
  ('W20 Eltern: Name und Kennwort werden auch beim Nein verlangt', RE,
   [(_NUR_JA, "  if (antwort) {")]),                                                        # soll: das Kennwort wird NUR beim Ja angesehen
  ('W21 Eltern: erst das Kennwort, dann der Name', RE,
   [(_NAME_DANN_KENNWORT, _KENNWORT_DANN_NAME)]),                                           # soll: erst die Regeln, dann das Kennwort
  ('W22 Eltern: im Protokoll steht auch die Antwort', RE,
   [("      details: { themaId: ergebnis.thema.id },", "      details: { themaId: ergebnis.thema.id, antwort },")]),  # soll: im Protokoll steht, DASS geantwortet wurde
  ('W23 Eltern: auch die unveränderte Antwort steht im Protokoll', RE,
   [("  if (ergebnis.id) {\n    await logAudit({", "  if (ergebnis.ok) {\n    await logAudit({")]),  # soll: im Protokoll steht, DASS geantwortet wurde
  ('W24 Eltern: das fremde Kind heißt „verboten" statt „nicht gefunden"', RE,
   [("  if (!eigenes) return fehler('Kind nicht gefunden', 404)", "  if (!eigenes) return fehler('Kind nicht gefunden', 403)")]),  # soll: das fremde Kind und das fremde Thema
  ('W25 Eltern: das Thema wird vorab nicht im Haus des Kindes gesucht', RE,
   [(_VORAB_THEMA, _VORAB_THEMA_OHNE_HAUS)]),                                               # soll: das fremde Kind und das fremde Thema
  # ── Die Datenschicht (Quelltext) ──
  ('W26 Daten: ob geantwortet wurde, zählt das Ändern außerhalb der Transaktion', ED,
   [("      const antworten = await db.kindEinwilligung.count({ where: { themaId: t.id } })\n      if (antworten > 0) {",
     "      const antworten = await prisma.kindEinwilligung.count({ where: { themaId: t.id } })\n      if (antworten > 0) {")]),  # soll: wird UNTER der Sperre gezählt
  ('W27 Daten: eine Antwort entsteht ohne Sperre', ED,
   [("  return prisma.$transaction(async db => {\n    await aktenfelderSperren(db, e.customerId)\n    const kind = await db.kind.findFirst({",
     "  return prisma.$transaction(async db => {\n    const kind = await db.kind.findFirst({")]),  # soll: wer schreibt, sperrt zuerst
  ('W28 Daten: das Löschen eines Themas sperrt nicht', ED,
   [("    await aktenfelderSperren(db, e.customerId)\n    const t = await db.kitaEinwilligungsthema.findFirst({\n" + _WO_IM_HAUS
     + "    })\n    if (!t) return THEMA_FEHLT\n    if (await db.kindEinwilligung.count(",
     "    const t = await db.kitaEinwilligungsthema.findFirst({\n" + _WO_IM_HAUS
     + "    })\n    if (!t) return THEMA_FEHLT\n    if (await db.kindEinwilligung.count(")]),  # soll: wer schreibt, sperrt zuerst
  ('W29 Daten: nur der Titel steht fest, der Text nicht', ED,
   [(_FEST, "    if (geaendert.includes('titel')) {")]),                                    # soll: Titel und Text stehen fest
  ('W30 Daten: gezählt werden Ja und Nein', ED,
   [(_ZAEHLUNG, "      const heuteSchon = bisher.filter(b => b.createdAt > seit).length")]),  # soll: gezählt wird nur das Ja
  ('W31 Daten: die Uhr einer Antwort wird nicht an die letzte Antwort gebunden', ED,
   [(_UHR, "    const jetzt = new Date()")]),                                               # soll: der Zeitpunkt einer Antwort entsteht UNTER der Sperre
  ('W32 Daten: die Grenze gilt auch für das Nein', ED,
   [(_NUR_JA_GEZAEHLT, "    if (e.antwort) {\n      const seit")]),                          # soll: gezählt wird nur das Ja
  ('W33 Daten: das Thema wird nicht im Haus des Kindes gesucht', ED,
   [("      where: { id: e.themaId, customerId: e.customerId, locationId: kind.locationId },",
     "      where: { id: e.themaId, customerId: e.customerId },")]),                        # soll: eine Antwort: Kind, Thema des HAUSES
  ('W34 Daten: der Satz weiß nicht, ob es ein Widerruf ist', ED,
   [(_WORTLAUT, "        wortlautVerschluesselt: kitaVerschluesseln(einwilligungWortlaut(kind.vorname, thema, e.antwort)),")]),  # soll: den Satz schreibt der Server
  ('W35 Daten: jede Antwort gilt als unterschrieben', ED,
   [(_UNTERSCHRIFT, "        unterschrift: UNTERSCHRIFT_NAME_KENNWORT,")]),                 # soll: den Satz schreibt der Server
  ('W36 Daten: Eltern sehen auch beendete Themen', ED,
   [(_ELTERN_OFFENE, "      where: { customerId: e.customerId, locationId: { in: kinder.map(k => k.locationId) } },")]),  # soll: Eltern sehen nur OFFENE Themen
  ('W37 Daten: die Liste der Leitung führt auch Kinder, deren Betreuung beendet ist', ED,
   [(_LISTE_BETREUT, "      customerId: thema.customerId, locationId: thema.locationId,")]),  # soll: die Liste der Leitung führt nur Kinder
  # ── Niemand in der Einrichtung trägt ein Ja ein ──
  ('W38 Ein zweiter Weg: die Schnittstelle der Einrichtung schreibt selbst eine Antwort', RD,
   [(_DYNAMISCH, _DYNAMISCH + "\nexport const _eintragen = () => prisma.kindEinwilligung.create({ data: {} as never })")]),  # soll: eine Antwort entsteht an GENAU EINER Stelle
  ('W39 Ein zweiter Weg: die Liste der Einrichtung ruft das Antworten auf', RL,
   [(_DYNAMISCH, _DYNAMISCH + "\n// const eintragen = () => einwilligungAntworten({ antwort: 'ja' })")]),  # soll: und nur die Schnittstelle der Eltern ruft sie auf
  ('W40 Einrichtung: das Löschen eines Themas verlangt die Leitung nicht', RD,
   [("export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {\n  const k = await requireKita(req, KITA_LEITUNG)",
     "export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {\n  const k = await requireKita(req, KITA_TEAM)")]),  # soll: verlangen die Leitung
  ('W41 Einrichtung: wer die Namen öffnet, steht nicht im Zugriffsprotokoll', RD,
   [(_FESTHALTEN, "")]),                                                                    # soll: wer die Namen zu einem Thema öffnet
  ('W42 Einrichtung: ein beendetes Thema nennt weiter „eingewilligt"', RD,
   [(_BEENDET_STAND, "    kinder,")]),                                                      # soll: ein beendetes Thema nennt für kein Kind mehr
  # ── Löschen und Auskunft ──
  ('W43 Löschen: die Antwort steht nicht in der Liste des Aufräumens', LK,
   [("  'KindEinwilligung',\n  'KindErklaerung',\n] as const", "  'KindErklaerung',\n] as const")]),  # soll: die Antwort steht im Katalog, das Thema nicht
  ('W44 Löschen: der tägliche Lauf löscht Antworten mit dem Ende der Betreuung', LK,
   [("      // §351 Der feste Heimweg ebenso: Nach dem letzten Tag schickt die Gruppe niemanden mehr los.\n",
     "      await db.kindEinwilligung.deleteMany({ where: { kindId: { in: beendetIds } } })\n"
     "      // §351 Der feste Heimweg ebenso: Nach dem letzten Tag schickt die Gruppe niemanden mehr los.\n")]),  # soll: gelöscht wird an GENAU drei Stellen
  ('W45 Löschen: mit den Stammdaten bleiben die Antworten liegen', LK,
   [(_MIT_STAMMDATEN, "")]),                                                                # soll: gelöscht wird an GENAU drei Stellen
  ('W46 Löschen: geht der Träger, bleiben die Themen', LK,
   [(_TRAEGER_THEMEN, "")]),                                                                # soll: geht der Träger, gehen erst die Antworten, dann die Themen
  ('W47 Auskunft: „widerrufen" wird über alle Themen des Kindes gerechnet', LK,
   [(_WIDERRUFEN_JE_THEMA, "    const widerrufen = widerrufe(zeilen)")]),                   # soll: „widerrufen" wird je Thema gerechnet
  ('W48 Auskunft: die Zeile nennt das Konto', LK,
   [("        gefragtBis: thema?.beendetAm ?? null,", "        gefragtBis: thema?.beendetAm ?? null,\n        konto: z.userId,")]),  # soll: die Auskunft nennt jedes Feld beim Namen
  ('W49 Auskunft: „antwort" heißt bei den Einwilligungen wie bei den Meldungen', AW,
   [(_AUSKUNFT_WORTE, "  einwilligungen: { am: 'Erklärt am' },")]),                         # soll: die Auskunft nennt jedes Feld beim Namen
  ('W50 Bericht: die Zahl hat kein Wort', KF,
   [("  einwilligungenGeloescht: 'Antworten auf Einwilligungen gelöscht',\n", "")]),        # soll: der Aufräumbericht hat für die Zahl ein Wort
  # ── Die Fassung: wer einwilligt, sagt, welchen Text er gelesen hat ──
  ('W51 Fassung: der Text geht nicht hinein', EF,
   [(_FASSUNG, "JSON.stringify([thema.titel])")]),                                          # soll: sie ändert sich mit dem Titel und mit dem Text
  ('W52 Fassung: die ganze Zeile geht hinein — auch „die Gruppe sieht den Stand"', EF,
   [(_FASSUNG, "JSON.stringify(thema)")]),                                                  # soll: nur Titel und Text gehen hinein
  ('W53 Fassung: Titel und Text hängen ohne Grenze aneinander', EF,
   [(_FASSUNG, "JSON.stringify(thema.titel + thema.text)")]),                               # soll: Titel und Text lassen sich nicht gegeneinander verschieben
  ('W54 Eltern: zum Thema kommt keine Fassung mit', ED,
   [(" fassung: themaFassung(t),", "")]),                                                   # soll: Eltern bekommen zu jedem Thema die Fassung
  ('W55 Eltern: ohne Fassung geht das Ja weiter', RE,
   [(_FASSUNG_FEHLT, "    if (false) {")]),                                                 # soll: ohne Fassung kein Ja
  ('W56 Eltern: die Fassung wird erst NACH dem Kennwort verglichen', RE,
   [(_FASSUNG_VORAB, ""), ("    if (abgewiesen) return abgewiesen\n", "    if (abgewiesen) return abgewiesen\n" + _FASSUNG_VORAB)]),  # soll: ohne Fassung kein Ja
  ('W57 Eltern: die Fassung kommt in der Datenschicht nicht an', RE,
   [(" fassung: istFassung(b.fassung) ? b.fassung : undefined,", "")]),                     # soll: und reicht sie weiter
  ('W58 Antwort: unter der Sperre wird die Fassung nicht verglichen', ED,
   [(_FASSUNG_SPERRE + "\n", "")]),                                                         # soll: und reicht sie weiter
  ('W59 Antwort: auch das Nein verlangt die Fassung', ED,
   [(_FASSUNG_SPERRE, "    if (themaFassung(thema) !== e.fassung) return TEXT_GEAENDERT")]),  # soll: das Nein sieht die Fassung nicht an
  # ── Unter der Sperre wird noch einmal gelesen ──
  ('W60 Antwort: das Sorgerecht wird unter der Sperre nicht noch einmal geprüft', ED,
   [(_SORGE_SPERRE, "")]),                                                                  # soll: wer antwortet, muss JETZT sorgeberechtigt sein
  ('W61 Thema ändern: unter der Sperre wird aus der Zeile von VOR der Sperre ergänzt', ED,
   [("    const p = eingabe(t)\n", "    const p = eingabe(vorab)\n")]),                     # soll: ein Thema ändern: was nicht mitgeschickt ist
]

# ══ Runde `aq`: an den Schnittstellen ═════════════════════════════════════
AQ = [
  # ── 1. Themen anlegen ──
  ('Q01 Anlegen: verlangt die Leitung nicht', RL,
   [("export async function POST(req: NextRequest) {\n  const k = await requireKita(req, KITA_LEITUNG)",
     "export async function POST(req: NextRequest) {\n  const k = await requireKita(req, ['employee', 'admin', 'company'])")]),  # soll: Fachkraft und Eltern legen kein Thema an
  ('Q02 Liste: verlangt die Leitung nicht', RL,
   [("export async function GET(req: NextRequest) {\n  const k = await requireKita(req, KITA_LEITUNG)",
     "export async function GET(req: NextRequest) {\n  const k = await requireKita(req, ['employee', 'admin', 'company'])")]),  # soll: Fachkraft und Eltern legen kein Thema an
  ('Q03 Anlegen: der Titel behält Zeilenumbrüche', EW,
   [(_TITEL, "  const titel = b.titel.trim()")]),                                           # soll: Die Leitung legt für ihr Haus ein Thema an
  ('Q04 Anlegen: wer angelegt hat, steht nicht dabei', ED,
   [("        fuerGruppe: p.wert.fuerGruppe, angelegtVon: e.userId,", "        fuerGruppe: p.wert.fuerGruppe, angelegtVon: 'unbekannt',")]),  # soll: Angelegt von der Leitung
  ('Q05 Anlegen: das Haus wird nicht geprüft', RL,
   [("  if (typeof b.locationId !== 'string' || !k.standortIds.includes(b.locationId)) {", "  if (typeof b.locationId !== 'string') {")]),  # soll: Für das andere Haus, vom anderen Träger aus
  ('Q06 Anlegen: ein Titel mit 81 Zeichen geht', EW,
   [(_TITEL_MAX, "  if (titel.length > EINWILLIGUNG_TITEL_MAX + 1) {")]),                   # soll: Ohne Titel, Titel mit 81 Zeichen
  ('Q07 Anlegen: ein Text mit 2001 Zeichen geht', EW,
   [(_TEXT_MAX, "  if (text.length > EINWILLIGUNG_TEXT_MAX + 1) {")]),                      # soll: Ohne Titel, Titel mit 81 Zeichen
  ('Q08 Anlegen: „für die Gruppe" nimmt auch ein Wort', EW,
   [("  if (b.fuerGruppe !== undefined && typeof b.fuerGruppe !== 'boolean') {", "  if (b.fuerGruppe === null) {")]),  # soll: Ohne Titel, Titel mit 81 Zeichen
  ('Q09 Anlegen: ein Titel mit genau 80 Zeichen ist zu lang', EW,
   [(_TITEL_MAX, "  if (titel.length >= EINWILLIGUNG_TITEL_MAX) {")]),                      # soll: GEGENPROBE: Ein Titel mit GENAU 80 Zeichen
  ('Q10 Anlegen: derselbe Titel in anderer Schreibung geht', ED,
   [(_GLEICHER_TITEL, "const gleicherTitel = (a: string, b: string) => a === b")]),        # soll: Denselben Titel gibt es in einem Haus nur einmal
  ('Q11 Anlegen: Titel und Obergrenze gelten über alle Häuser', ED,
   [(_OFFENE_IM_HAUS, "      where: { customerId: e.customerId, beendetAm: null }, select: { titel: true },")]),  # soll: GEGENPROBE: Im ANDEREN Haus geht derselbe Titel
  ('Q12 Anlegen: nach einem Nachnamen im Text fragt niemand', ED,
   [(_ANLEGEN_FRAGT, "  if (e.roh.trotzdem === 'nie') {\n    const name = await nameImThema(e, p.wert)")]),  # soll: Steht im Text der Nachname eines Kindes
  ('Q13 Anlegen: „trotzdem" hilft nicht', ED,
   [(_ANLEGEN_FRAGT, "  if (e.roh.trotzdem !== 'ja') {\n    const name = await nameImThema(e, p.wert)")]),  # soll: und mit „trotzdem" wird gespeichert
  ('Q14 Anlegen: keine Obergrenze', ED,
   [(_OBERGRENZE, "    if (offen.length >= EINWILLIGUNG_THEMEN_JE_HAUS + 99) {")]),          # soll: Sind in einem Haus dreißig Themen offen
  ('Q15 Anlegen: die Obergrenze zählt die Themen aller Häuser', ED,
   [(_OBERGRENZE, "    if (await db.kitaEinwilligungsthema.count({ where: { customerId: e.customerId, beendetAm: null } }) >= EINWILLIGUNG_THEMEN_JE_HAUS) {")]),  # soll: GEGENPROBE: Im anderen Haus geht es weiter
  ('Q16 Anlegen: beendete Themen zählen bei der Obergrenze mit', ED,
   [(_OFFENE_IM_HAUS, "      where: { customerId: e.customerId, locationId: e.locationId }, select: { titel: true },")]),  # soll: GEGENPROBE: Ist eines der dreißig BEENDET
  ('Q17 Anlegen: im Protokoll fehlt der Titel', RL,
   [("    details: { locationId: b.locationId, titel: a.wert.titel, fuerGruppe: a.wert.fuerGruppe },", "    details: { locationId: b.locationId },")]),  # soll: Im Protokoll der Leitung steht jedes angelegte Thema
  # ── 2. Die Liste ──
  ('Q18 Liste: die Leitung sieht die Themen aller Häuser', ED,
   [("    where: { customerId, locationId: { in: locationIds } }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],",
     "    where: { customerId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],")]),      # soll: Die Leitung sieht die Themen IHRES Hauses
  ('Q19 Liste: das neueste Thema zuerst', ED,
   [("    where: { customerId, locationId: { in: locationIds } }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],",
     "    where: { customerId, locationId: { in: locationIds } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],")]),  # soll: Die Leitung sieht die Themen IHRES Hauses
  ('Q20 Liste: die Zahlen zählen auch Kinder, deren Betreuung beendet ist', ED,
   [(_ZAHLEN_BETREUT, "      customerId, locationId: { in: Array.from(new Set(offen.map(t => t.locationId))) },")]),  # soll: Je offenem Thema Zahlen
  ('Q21 Liste: der letzte Tag der Betreuung zählt nicht mehr', ED,
   [(_ZAHLEN_BETREUT, "      customerId, locationId: { in: Array.from(new Set(offen.map(t => t.locationId))) },\n"
                      "      OR: [{ betreuungBis: null }, { betreuungBis: { gt: heute } }],")]),  # soll: Je offenem Thema Zahlen
  ('Q22 Liste: nach einem fremden Haus lässt sich fragen', RL,
   [("    if (!k.standortIds.includes(gefragt)) return fehler('Standort nicht gefunden', 404)\n", "")]),  # soll: Die Leitung von Haus eins fragt nach Haus zwei
  ('Q23 Liste: wer die Kinder zu einem Thema öffnet, steht nicht im Zugriffsprotokoll', RD,
   [(_FESTHALTEN, "")]),                                                                    # soll: Das Thema mit den Kindern öffnen (200) steht im Zugriffsprotokoll
  # ── 3. Was Eltern sehen ──
  ('Q24 Eltern: der Name zum Unterschreiben fehlt', ED,
   [("      meinName: kitaEntschluesseln(eigene.find(k => k.id === kontaktId)?.nameVerschluesselt),", "      meinName: null,")]),  # soll: Je Thema: Titel und Text
  ('Q25 Eltern: die Antworten werden nicht je Thema getrennt', ED,
   [("        const zeilen = antworten.filter(a => a.kindId === kind.id && a.themaId === t.id)\n          .map(a => ({ userId: a.userId, antwort: a.antwort as Antwort, am: a.createdAt }))\n        const neueste",
     "        const zeilen = antworten.filter(a => a.kindId === kind.id)\n          .map(a => ({ userId: a.userId, antwort: a.antwort as Antwort, am: a.createdAt }))\n        const neueste")]),  # soll: GEGENPROBE: Für Dora, das andere Kind
  ('Q26 Eltern: die Antworten werden nicht je Kind getrennt', ED,
   [("        const zeilen = antworten.filter(a => a.kindId === kind.id && a.themaId === t.id)\n          .map(a => ({ userId: a.userId, antwort: a.antwort as Antwort, am: a.createdAt }))\n        const neueste",
     "        const zeilen = antworten.filter(a => a.themaId === t.id)\n          .map(a => ({ userId: a.userId, antwort: a.antwort as Antwort, am: a.createdAt }))\n        const neueste")]),  # soll: GEGENPROBE: Für Dora, das andere Kind
  # ── 4. Das Ja ist eine Unterschrift ──
  ('Q27 Ja: der Name wird nicht geprüft', RE,
   [("    if (!n.ok) return fehler(n.text, 400, { code: n.code })\n", "")]),               # soll: KERN: Die Regeln stehen VOR dem Kennwort
  ('Q28 Ja: erst das Kennwort, dann der Name', RE,
   [(_NAME_DANN_KENNWORT, _KENNWORT_DANN_NAME)]),                                           # soll: KERN: Die Regeln stehen VOR dem Kennwort
  ('Q29 Ja: jede Antwort, die nicht „ja" ist, gilt als Nein', EW,
   [(_ANTWORT, "  return roh === 'ja' ? 'ja' : 'nein'")]),                                  # soll: KERN: Die Regeln stehen VOR dem Kennwort
  ('Q31 Ja: das Thema wird vorab nicht im Haus des Kindes gesucht — ein fremdes kostet einen Versuch', RE,
   [(_VORAB_THEMA, _VORAB_THEMA_OHNE_HAUS)]),                                               # soll: KERN: Die Regeln stehen VOR dem Kennwort
  ('Q32 Ja: ein falsches Kennwort hält nicht auf', RE,
   [("    if (abgewiesen) return abgewiesen\n", "")]),                                      # soll: Stimmt alles bis auf das Kennwort
  ('Q33 Ja: ohne Kennwort geht es auch', RE,
   [("    const abgewiesen = await kennwortBestaetigen(req, e, b.passwort, {",
     "    const abgewiesen = b.passwort === undefined ? null : await kennwortBestaetigen(req, e, b.passwort, {")]),  # soll: Ohne Kennwort: 400, KENNWORT_FEHLT
  ('Q34 Ja: dieselbe Antwort noch einmal schreibt eine zweite Zeile', ED,
   [("    if (meine?.antwort === e.antwort) {", "    if (meine?.antwort === 'nie') {")]),  # soll: Dieselbe Antwort noch einmal schreibt nichts
  ('Q35 Ja: der Satz liegt unverschlüsselt da', ED,
   [(_WORTLAUT, "        wortlautVerschluesselt: einwilligungWortlaut(kind.vorname, thema, e.antwort, widerruf),")]),  # soll: Satz und Name liegen verschlüsselt
  ('Q36 Ja: der Name liegt unverschlüsselt da', ED,
   [("        nameVerschluesselt: kitaVerschluesseln(e.name),", "        nameVerschluesselt: e.name,")]),  # soll: Satz und Name liegen verschlüsselt
  # ── Die Fassung ──
  ('Q91 Ja: ohne Fassung geht es weiter', RE,
   [(_FASSUNG_FEHLT, "    if (false) {")]),                                                 # soll: Wer einwilligt, sagt, welchen Text er gelesen hat
  ('Q92 Ja: die Fassung wird nicht verglichen, bevor das Kennwort angesehen wird', RE,
   [(_FASSUNG_VORAB, "")]),                                                                 # soll: Wer einwilligt, sagt, welchen Text er gelesen hat
  ('Q93 Fassung: der Text geht nicht hinein', EF,
   [(_FASSUNG, "JSON.stringify([thema.titel])")]),                                          # soll: Die Mutter hat das Thema gelesen, BEVOR
  ('Q94 Fassung: Eltern bekommen eine, die nicht zum Text gehört', ED,
   [(" fassung: themaFassung(t),", " fassung: themaFassung({ titel: t.titel, text: '' }),")]),  # soll: Die Regeln stehen VOR dem Kennwort
  ('Q95 Nein: verlangt die Fassung', ED,
   [(_FASSUNG_SPERRE, "    if (themaFassung(thema) !== e.fassung) return TEXT_GEAENDERT")]),  # soll: Der Vater willigt NICHT ein
  # ── 5. Ein Nein genügt ──
  ('Q37 Nein: verlangt Namen und Kennwort', RE,
   [(_NUR_JA, "  if (antwort) {")]),                                                        # soll: Der Vater willigt NICHT ein
  ('Q38 Stand: ein Ja genügt — das Nein des anderen zählt nicht', EW,
   [(_STAND, _STAND_JA_SCHLAEGT)]),                                                         # soll: Der Vater willigt NICHT ein
  ('Q39 Nein: gilt als unterschrieben', ED,
   [(_UNTERSCHRIFT, "        unterschrift: UNTERSCHRIFT_NAME_KENNWORT,")]),                 # soll: Sein Nein liegt als ZWEITE Zeile dabei
  ('Q40 Widerruf: heißt nie so', ED,
   [("    const widerruf = e.antwort === 'nein' && meine?.antwort === 'ja'", "    const widerruf = false")]),  # soll: Die Mutter WIDERRUFT
  ('Q41 Protokoll: die Antwort steht darin', RE,
   [("      details: { themaId: ergebnis.thema.id },", "      details: { themaId: ergebnis.thema.id, antwort },")]),  # soll: Im Protokoll der Mutter: zwei Antworten
  ('Q42 Protokoll: auch die unveränderte Antwort steht darin', RE,
   [("  if (ergebnis.id) {\n    await logAudit({", "  if (ergebnis.ok) {\n    await logAudit({")]),  # soll: Im Protokoll der Mutter: zwei Antworten
  ('Q43 Grenze: gezählt werden Ja und Nein', ED,
   [(_ZAEHLUNG, "      const heuteSchon = bisher.filter(b => b.createdAt > seit).length")]),  # soll: Fünfmal Ja und viermal Nein im Wechsel
  ('Q44 Grenze: sie gilt auch für das Nein', ED,
   [(_NUR_JA_GEZAEHLT, "    if (e.antwort) {\n      const seit")]),                          # soll: Fünfmal Ja und viermal Nein im Wechsel
  ('Q45 Grenze: gezählt wird je Konto', ED,
   [(_ZAEHLUNG, "      const heuteSchon = bisher.filter(b => b.antwort === 'ja' && b.userId === e.userId && b.createdAt > seit).length")]),  # soll: Das SECHSTE Ja in 24 Stunden
  ('Q46 Grenze: keine', ED,
   [("      if (heuteSchon >= EINWILLIGUNG_JA_JE_TAG) {", "      if (heuteSchon >= EINWILLIGUNG_JA_JE_TAG + 99) {")]),  # soll: Das SECHSTE Ja in 24 Stunden
  ('Q47 Grenze: sie vergisst nichts — auch ein Ja von vorgestern zählt', ED,
   [(_ZAEHLUNG, "      const heuteSchon = bisher.filter(b => b.antwort === 'ja').length")]),  # soll: GEGENPROBE: Liegt eines der fünf Ja länger als 24 Stunden zurück
  ('Q48 Stand: es gilt die neueste Antwort, gleich von wem (wie beim Heimweg)', EW,
   [(_STAND, _STAND_NEUESTE)]),                                                             # soll: KERN: Annas zweites Thema
  # ── 6. Was die Leitung sieht ──
  ('Q49 Leitung: die Liste führt auch Kinder, deren Betreuung beendet ist', ED,
   [(_LISTE_BETREUT, "      customerId: thema.customerId, locationId: thema.locationId,")]),  # soll: Zum ersten Thema: die sieben Kinder des Hauses
  ('Q50 Leitung: „widerrufen" heißt in der Liste nie so', ED,
   [("        antwort: z.antwort, widerruf: widerrufen.has(z.id), am: z.am,", "        antwort: z.antwort, widerruf: false, am: z.am,")]),  # soll: Anna: Es gilt „nein"
  ('Q51 Leitung: die Antworten werden nicht je Kind getrennt', ED,
   [("    const eigene = antworten.filter(a => a.kindId === k.id)", "    const eigene = antworten")]),  # soll: Ina und Kurt: eingewilligt. Bodo: offen
  ('Q52 Leitung: wer keinen Zugang hat, fehlt unter „ohne Antwort"', ED,
   [("      ohneAntwort: sorge.filter(s => s.kindId === k.id && !(s.userId && neueste.some(z => z.userId === s.userId)))",
     "      ohneAntwort: sorge.filter(s => s.kindId === k.id && s.userId && !neueste.some(z => z.userId === s.userId))")]),  # soll: Dora: offen
  ('Q53 Leitung: die Leitung des anderen Hauses öffnet das Thema', RD,
   [("const wo = (k: KitaSitzung, id: string) => ({ id, customerId: k.customerId, locationId: { in: k.standortIds } })",
     "const wo = (k: KitaSitzung, id: string) => ({ id, customerId: k.customerId })")]),    # soll: Die Leitung des anderen Hauses: 404
  ('Q54 Stand: auch wer nicht mehr sorgeberechtigt ist, zählt mit', EW,
   [(_STAND, _STAND_ALLE)]),                                                                # soll: KERN: Ist der Vater nicht mehr sorgeberechtigt
  ('Q55 Leitung: in der Liste steht auch, wer nicht mehr sorgeberechtigt ist', ED,
   [("    const neueste = neuesteJeKonto(zeilen).filter(z => konten.includes(z.userId))\n    const unitId",
     "    const neueste = neuesteJeKonto(zeilen)\n    const unitId")]),                      # soll: KERN: Ist der Vater nicht mehr sorgeberechtigt
  ('Q56 Eltern: unter „die anderen" steht auch, wer nicht mehr sorgeberechtigt ist', ED,
   [("        const neueste = neuesteJeKonto(zeilen).filter(z => konten.includes(z.userId))\n        const meine",
     "        const neueste = neuesteJeKonto(zeilen)\n        const meine")]),               # soll: KERN: Ist der Vater nicht mehr sorgeberechtigt
  # ── 7. Ändern, beenden, löschen ──
  ('Q57 Ändern: Titel und Text lassen sich trotz Antworten ändern', ED,
   [(_HAT_ANTWORTEN_AENDERN, "      if (antworten > 999) {")]),                             # soll: KERN: Auf Thema eins ist geantwortet worden
  ('Q58 Ändern: nur der Titel steht fest, der Text nicht', ED,
   [(_FEST, "    if (geaendert.includes('titel')) {")]),                                    # soll: KERN: Auf Thema eins ist geantwortet worden
  ('Q59 Ändern: auch „für die Gruppe" steht nach der ersten Antwort fest', ED,
   [(_FEST, "    if (geaendert.length > 0) {")]),                                           # soll: „Die Gruppe sieht den Stand" lässt sich trotzdem ändern
  ('Q60 Ändern: nach einem Nachnamen fragt niemand', ED,
   [(_AENDERN_FRAGT, "  if (textNeu && e.roh.trotzdem === 'nie') {")]),                     # soll: Thema drei steht mit einem Nachnamen im Text
  ('Q61 Antworten: ein beendetes Thema wird vorab nicht abgewiesen — das Ja kostet einen Versuch', RE,
   [("  if (thema.beendetAm) {\n    return fehler('Zu diesem Thema wird nicht mehr gefragt — es ist beendet.', 409, { grund: 'beendet' })\n  }\n", "")]),  # soll: KERN: Auf ein beendetes Thema antwortet niemand mehr
  ('Q62 Ändern: ein Titel, den es im Haus schon gibt, geht', ED,
   [("        if (andere.some(x => gleicherTitel(x.titel, p.wert.titel))) {", "        if (andere.length < 0) {")]),  # soll: aber nicht in einen, den es im Haus schon gibt
  ('Q63 Ändern: gefragt wird auch, wenn sich die Worte nicht ändern', ED,
   [(_AENDERN_FRAGT, "  if (e.roh.trotzdem !== true) {")]),                                 # soll: Wer NUR „die Gruppe sieht den Stand" umstellt
  ('Q64 Ändern: auch wer nichts ändert, steht im Protokoll', RD,
   [("  if (r.geaendert.length > 0) {", "  if (r.geaendert) {")]),                         # soll: Wer nichts ändert, ändert nichts
  ('Q65 Ändern: die Leitung des anderen Hauses ändert das Thema', ED,
   [("  const vorab = await prisma.kitaEinwilligungsthema.findFirst({\n    where: { id: e.id, customerId: e.customerId, locationId: { in: e.standortIds } },",
     "  const vorab = await prisma.kitaEinwilligungsthema.findFirst({\n    where: { id: e.id, customerId: e.customerId },"),
    (_WO_IM_HAUS + "    })\n    if (!t) return THEMA_FEHLT\n    if (t.beendetAm) return THEMA_BEENDET\n    const p = eingabe(t)\n",
     _WO_OHNE_HAUS + "    })\n    if (!t) return THEMA_FEHLT\n    if (t.beendetAm) return THEMA_BEENDET\n    const p = eingabe(t)\n")]),  # soll: Die Leitung des anderen Hauses ändert und löscht hier nichts
  ('Q66 Löschen: die Leitung des anderen Hauses löscht das Thema', ED,
   [(_WO_IM_HAUS + "    })\n    if (!t) return THEMA_FEHLT\n    if (await db.kindEinwilligung.count(",
     _WO_OHNE_HAUS + "    })\n    if (!t) return THEMA_FEHLT\n    if (await db.kindEinwilligung.count(")]),  # soll: Die Leitung des anderen Hauses ändert und löscht hier nichts
  ('Q67 Löschen: ein Thema mit Antworten lässt sich löschen', ED,
   [("    if (await db.kindEinwilligung.count({ where: { themaId: t.id } }) > 0) {", "    if (await db.kindEinwilligung.count({ where: { themaId: t.id } }) > 999) {")]),  # soll: KERN: Ein Thema mit Antworten lässt sich nicht löschen
  ('Q68 Beenden: jede Aktion beendet', RD,
   [("    if (b.aktion !== 'beenden') return fehler('Unbekannte Aktion.')\n", "")]),        # soll: Eine unbekannte Aktion: 400
  ('Q69 Beenden: wer beendet hat, steht nicht dabei', ED,
   [("      where: { id: t.id }, data: { beendetAm: new Date(), beendetVon: e.userId },", "      where: { id: t.id }, data: { beendetAm: new Date() },")]),  # soll: Die Leitung beendet Thema eins
  ('Q70 Beenden: ein beendetes Thema lässt sich weiter ändern', ED,
   [("    if (!t) return THEMA_FEHLT\n    if (t.beendetAm) return THEMA_BEENDET\n    const p = eingabe(t)\n",
     "    if (!t) return THEMA_FEHLT\n    const p = eingabe(t)\n")]),                           # soll: Ein beendetes Thema lässt sich nicht noch einmal beenden
  ('Q73 Beenden: Eltern sehen das beendete Thema weiter', ED,
   [(_ELTERN_OFFENE, "      where: { customerId: e.customerId, locationId: { in: kinder.map(k => k.locationId) } },")]),  # soll: Eltern sehen das beendete Thema nicht mehr
  ('Q74 Beenden: die Leitung sieht weiter „eingewilligt"', RD,
   [(_BEENDET_STAND, "    kinder,")]),                                                      # soll: KERN: Die Leitung sieht beim beendeten Thema
  ('Q75 Beenden: das beendete Thema hat weiter Zahlen', RD,
   [("    zahlen: t.beendetAm ? null : staendeZaehlen(kinder),", "    zahlen: staendeZaehlen(kinder),")]),  # soll: KERN: Die Leitung sieht beim beendeten Thema
  ('Q76 Beenden: in der Liste hat das beendete Thema weiter Zahlen', ED,
   [("  const offen = themen.filter(t => !t.beendetAm)\n  const zahlen", "  const offen = themen\n  const zahlen")]),  # soll: In der Liste steht das beendete Thema HINTER dem offenen
  ('Q78 Beenden: in der Liste steht das beendete Thema, wo es angelegt wurde', ED,
   [("  return [\n    ...zeilen.filter(z => !z.beendetAm),", "  return zeilen.length > 0 ? zeilen : [\n    ...zeilen.filter(z => !z.beendetAm),")]),  # soll: In der Liste steht das beendete Thema HINTER dem offenen
  # ── 8. Auskunft ──
  ('Q79 Auskunft: die Einwilligungen stehen nicht im Katalog', LK,
   [("    modelle: ['KindEinwilligung'],", "    modelle: [],")]),                          # soll: In Annas Auskunft steht ein Abschnitt „Einwilligungen"
  ('Q80 Auskunft: die Zeile nennt das Konto', LK,
   [("        gefragtBis: thema?.beendetAm ?? null,", "        gefragtBis: thema?.beendetAm ?? null,\n        konto: z.userId,")]),  # soll: In Annas Auskunft steht ein Abschnitt „Einwilligungen"
  ('Q81 Auskunft: die neueste Antwort zuerst', LK,
   [("      where: { kindId: id }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],\n    })\n    if (zeilen.length === 0) return []\n    const themaIds",
     "      where: { kindId: id }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],\n    })\n    if (zeilen.length === 0) return []\n    const themaIds")]),  # soll: Zum ersten Thema, die älteste zuerst
  ('Q82 Auskunft: jede Antwort heißt „mit Name und Kennwort"', LK,
   [("          ? 'Name und Kennwort' : 'keine — nicht einwilligen und widerrufen geht ohne',", "          ? 'Name und Kennwort' : 'Name und Kennwort',")]),  # soll: Zum ersten Thema, die älteste zuerst
  ('Q83 Auskunft: „antwort" heißt wie bei den Meldungen', AW,
   [(_AUSKUNFT_WORTE, "  einwilligungen: { am: 'Erklärt am' },")]),                         # soll: Zum ersten Thema, die älteste zuerst
  ('Q84 Auskunft: „widerrufen" wird über alle Themen gerechnet', LK,
   [(_WIDERRUFEN_JE_THEMA, "    const widerrufen = widerrufe(zeilen)")]),                   # soll: Zum zweiten Thema: Jedes Nein nach dem EIGENEN Ja
  ('Q85 Auskunft: seit wann nicht mehr gefragt wird, fehlt', LK,
   [("        gefragtBis: thema?.beendetAm ?? null,", "        gefragtBis: null,")]),      # soll: Beim beendeten Thema steht, seit wann
  # ── 9. Fristen ──
  ('Q71 Frist: der tägliche Lauf löscht Antworten, die älter als ein Jahr sind', LK,
   [("    // 2 ── Abmeldungen desselben Zeitraums.\n",
     "    await db.kindEinwilligung.deleteMany({ where: { customerId, createdAt: { lt: new Date(Date.now() - 365 * 86400000) } } })\n"
     "    // 2 ── Abmeldungen desselben Zeitraums.\n")]),                                    # soll: KERN: Auch 400 Tage alte Antworten bleiben
  ('Q72 Frist: der tägliche Lauf löscht Antworten mit dem Ende der Betreuung', LK,
   [("      // §351 Der feste Heimweg ebenso: Nach dem letzten Tag schickt die Gruppe niemanden mehr los.\n",
     "      await db.kindEinwilligung.deleteMany({ where: { kindId: { in: beendetIds } } })\n"
     "      // §351 Der feste Heimweg ebenso: Nach dem letzten Tag schickt die Gruppe niemanden mehr los.\n")]),  # soll: KERN: Kurts Betreuung endete gestern
  ('Q86 Frist: mit den Stammdaten bleiben die Antworten liegen', LK,
   [(_MIT_STAMMDATEN, "")]),                                                                # soll: Ist die letzte Anwesenheit weg, gehen die Stammdaten
  ('Q87 Frist: die gelöschten Antworten werden nicht gezählt', LK,
   [(_MIT_STAMMDATEN, "        await db.kindEinwilligung.deleteMany({ where: { kindId: kind.id } })\n")]),  # soll: Ist die letzte Anwesenheit weg, gehen die Stammdaten
  ('Q88 Frist: beim restlosen Entfernen bleibt die Antwort liegen', LK,
   [(_MIT_KIND, "")]),                                                                      # soll: Die irrtümlich angelegte Ina wird restlos entfernt
  # ── 11. Der Träger geht ──
  ('Q89 Träger: seine Antworten bleiben liegen', LK,
   [(_TRAEGER_ANTWORTEN, "")]),                                                             # soll: Entfernt OKUN die Kinderdaten des anderen Trägers
  ('Q90 Träger: seine Themen bleiben liegen', LK,
   [(_TRAEGER_THEMEN, "")]),                                                                # soll: Entfernt OKUN die Kinderdaten des anderen Trägers
  ('Q77 Träger: mit ihm gehen die Themen ALLER Träger', LK,
   [(_TRAEGER_THEMEN, "    entfernt.KitaEinwilligungsthema = (await db.kitaEinwilligungsthema.deleteMany({})).count\n")]),  # soll: Entfernt OKUN die Kinderdaten des anderen Trägers
]

LOESCHT_MEHR = {'Q71', 'Q72', 'Q77'}

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'ewm': (['npx', 'vitest', 'run', 'src/lib/__tests__/kita-einwilligung.test.ts'], EWM, {}, 'modul'),
  'aq':  (['node', '--env-file=.env', 'pruefungen/aq-kita-einwilligung.mjs'], AQ, _SOFORT, 'lauf'),
}
