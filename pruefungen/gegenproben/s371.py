# -*- coding: utf-8 -*-
"""§371 Die Gegenproben zu „Die Einwilligungen in der Akte des Kindes" — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen Grund ist
nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Vier Runden:
  · `eam` an den Tests und Wächtern (`kita-einwilligung.test.ts`, die beiden Abschnitte „§371") — H01–H25
  · `as`  an der Schnittstelle (`as-kita-einwilligung-akte`) — H31–H49; braucht den laufenden Server
  · `eab` im Browser (`browser/kita-akte-einwilligungen`) — H51–H75 und H77; braucht den laufenden Server
  · `egh` im Browser am Fenster der Gruppe (`browser/kita-gruppe-einwilligungen`) — H90: die Zeile zum Aufklappen,
    die in §369 nur 24 Punkte hoch war
Derselbe Fehler hat in zwei Runden zwei Kennungen (wie in `s367.py` bis `s369.py`).

KEINE dieser Gegenproben nimmt einem Löschbefehl eine Bedingung weg oder gibt dem Programm ein Löschen, das es
nicht hat — in `LOESCHT_MEHR` steht deshalb nichts von hier.

WAS NUR IN `eam` STEHT, UND WARUM
  · H07 (die Antworten ohne den Träger): Die Kennung des Kindes ist eindeutig, und das Kind hat der Aufrufer mit
    dem Träger geholt — an der Schnittstelle ändert sich ohne die zweite Sicherung nichts.
  · H17 („beendet" nach dem Tag der Uhr statt dem des Betriebs): Die beiden unterscheiden sich nur um
    Mitternacht und wenn der Server in einer anderen Zeitzone läuft; herstellen lässt sich das im Lauf nicht.
  · H24 („beendet" schon am letzten Tag — in der SEITE): Die Seite zeigte dann für ein Kind an seinem letzten Tag
    den Satz „Die Betreuung ist beendet" über Themen, die der Server noch führt. Die Prüfung im Browser hat kein
    Kind an seinem letzten Tag; an der Schnittstelle prüft das `as` (H37, dort rechnet der Server).

WAS NICHT IN `eab` STEHT, UND WARUM
  · H76 gab es einen Lauf lang: „zählt auch von Konten, die nicht sorgeberechtigt sind", erwartet bei Cleo (niemand
    eingetragen). NICHT GEFUNDEN — und zu Recht: Für Cleo hat niemand geantwortet, es gibt nichts, was fälschlich
    zählen könnte. Die Vorhersage war falsch, nicht die Prüfung. Wer zählt, entscheidet der Server; bewiesen ist
    es an der Regel (H02) und an der Schnittstelle (H32). Am Bildschirm sähe eine Antwort, die nicht mehr zählt,
    aus wie jede frühere — dafür stehen H59 und H61.

WAS EINE GEGENPROBE AN DER PRÜFUNG GEFUNDEN HAT
  · H75 (ein langes Wort im Titel bricht nicht um) blieb im ersten Lauf grün: Die Prüfung maß nur, ob ein KASTEN
    über den Rand des Abschnitts ragt. Das Wort lief aber aus seinem Kasten heraus, und der blieb schmal. Seitdem
    misst sie auch die Schrift (`ragtHinaus`).

EINE GEGENPROBE MIT ZWEI EINGRIFFEN (H52, H59) — das ist hier keine doppelte Sicherung, sondern EIN Fehler, der
sich nur an zwei Stellen einbauen lässt: den Abschnitt an eine andere Stelle der Akte setzen (dort weg, da hin),
und „zählt" mit „zählt nicht" vertauschen (zwei Filter). Ebenso H14/H43: Die Rolle der Fachkräfte muss erst
eingebunden werden, sonst wäre es kein falsches Verhalten, sondern ein Absturz.
"""

EW = 'src/lib/kita/einwilligung.ts'
ED = 'src/lib/kita/einwilligungsdaten.ts'
AK = 'src/app/api/kita/kinder/[id]/route.ts'
KE = 'src/components/kita/Kindereinwilligungen.tsx'
KV = 'src/components/kita/Kinderverwaltung.tsx'
GF = 'src/components/kita/Gruppeneinwilligungen.tsx'

# ── Die Regel (`antwortenImVerlauf`) ──
_ZAEHLT_IMMER = [("  const zaehlen = new Set(gefuehrt\n    ? neuesteJeKonto(antworten)", "  const zaehlen = new Set(true\n    ? neuesteJeKonto(antworten)")]
_OHNE_SORGE = [("neuesteJeKonto(antworten).filter(a => sorgeberechtigt.includes(a.userId)).map(a => a.id)",
                "neuesteJeKonto(antworten).map(a => a.id)")]
_JEDE_ZAEHLT = [("neuesteJeKonto(antworten).filter(a => sorgeberechtigt.includes(a.userId)).map(a => a.id)",
                 "antworten.filter(a => sorgeberechtigt.includes(a.userId)).map(a => a.id)")]
_OHNE_WIDERRUF = [("widerruf: widerrufen.has(a.id), zaehlt: zaehlen.has(a.id) }))", "widerruf: false, zaehlt: zaehlen.has(a.id) }))")]
_UMGEDREHT = [("  return antworten.map(a => ({ ...a, widerruf: widerrufen.has(a.id),", "  return [...antworten].reverse().map(a => ({ ...a, widerruf: widerrufen.has(a.id),")]

# ── Die Datenschicht (`einwilligungenZumKind`) ──
_ALLE_HAEUSER = [("      where: { customerId: kind.customerId, locationId: kind.locationId },", "      where: { customerId: kind.customerId },")]
_OHNE_TRAEGER = [("      where: { customerId: kind.customerId, kindId: kind.id },", "      where: { kindId: kind.id },")]
_ALLE_KINDER = [("      where: { customerId: kind.customerId, kindId: kind.id },", "      where: { customerId: kind.customerId },")]
_LETZTER_TAG = [("  const betreut = !kind.betreuungBis || kind.betreuungBis >= heute", "  const betreut = !kind.betreuungBis || kind.betreuungBis > heute")]
_BEENDET_GEFUEHRT = [("    const gefuehrt = betreut && !t.beendetAm", "    const gefuehrt = betreut")]
_OHNE_FILTER = [("  }).filter(z => z.gefuehrt || z.zeile.antworten.length > 0)\n", "  })\n")]
_NICHT_ZULETZT = [("  return [...zeilen.filter(z => z.gefuehrt), ...zeilen.filter(z => !z.gefuehrt)].map(z => z.zeile)", "  return zeilen.map(z => z.zeile)")]
_IMMER_STAND = [("        stand: gefuehrt ? einwilligungsstand(verlauf, konten) : null,", "        stand: einwilligungsstand(verlauf, konten),")]
_IMMER_OHNE = [("        ohneAntwort: gefuehrt\n", "        ohneAntwort: true\n")]
_MIT_KONTO = [("          antwort: v.antwort, widerruf: v.widerruf, zaehlt: v.zaehlt, am: v.am,", "          antwort: v.antwort, widerruf: v.widerruf, zaehlt: v.zaehlt, am: v.am, userId: v.userId,")]
_ZUGANG_IMMER = [("            .map(s => ({ name: s.name, zugang: s.userId !== null }))\n          : [],", "            .map(s => ({ name: s.name, zugang: true }))\n          : [],")]
_ALLE_OHNE = [("          ? sorge.filter(s => !(s.userId && verlauf.some(v => v.zaehlt && v.userId === s.userId)))", "          ? sorge.filter(() => true)")]

# ── Die Akte (`GET /api/kita/kinder/[id]`) ──
_FACHKRAEFTE = [("  requireKita, kindHolen, zugriffFesthalten, KITA_LEITUNG,", "  requireKita, kindHolen, zugriffFesthalten, KITA_LEITUNG, KITA_TEAM,"),
                ("export async function GET(req: NextRequest, { params }: { params: { id: string } }) {\n  const k = await requireKita(req, KITA_LEITUNG)",
                 "export async function GET(req: NextRequest, { params }: { params: { id: string } }) {\n  const k = await requireKita(req, KITA_TEAM)")]
_FEHLT = [("    einwilligungen,\n    kontakte: kontakte.map(c => ({", "    kontakte: kontakte.map(c => ({")]
_ZWEIMAL = [("  await zugriffFesthalten(k, 'kontakte', { kindId: kind.id })\n\n  const heimwegzeilen",
             "  await zugriffFesthalten(k, 'kontakte', { kindId: kind.id })\n  await zugriffFesthalten(k, 'kontakte', { kindId: kind.id })\n\n  const heimwegzeilen")]
_TAG_DER_UHR = [("    einwilligungenZumKind(kind, tag),", "    einwilligungenZumKind(kind, new Date().toISOString().slice(0, 10)),")]

# ── Der Abschnitt (`Kindereinwilligungen`) ──
_LEER = "      {einwilligungen.length === 0\n        ? ("
_KNOPF = [(_LEER, '      <button type="button">Für die Eltern eintragen</button>\n' + _LEER)]
_FLACH = [("const AUFKLAPPEN = 'cursor-pointer text-xs font-semibold text-gray-600 py-3.5'", "const AUFKLAPPEN = 'cursor-pointer text-xs font-semibold text-gray-600 py-1'")]
_GRUPPE_FLACH = [('text-gray-600 py-3.5">Wozu genau? — den Text lesen</summary>', 'text-gray-600 py-1">Wozu genau? — den Text lesen</summary>')]
_RECHNET = [("  const gefuehrt = e.stand !== null", "  const gefuehrt = e.beendetAm === null")]
_STANDZEILE = "      {!beendet && geladenUm && ("
_STAND_AUCH_BEENDET = [(_STANDZEILE, "      {geladenUm && (")]
_STAND_FEHLT = [(_STANDZEILE, "      {false && geladenUm && (")]
_OHNE_HINWEIS = [("eingewilligt haben. Antworten können nur sie, in ihrem Zugang — hier lässt sich nichts eintragen.`}", "eingewilligt haben.`}")]
_LEER_VERTAUSCHT = [("            {beendet ? `Für ${vorname} hat nie jemand geantwortet.` : 'Die Einrichtung fragt im Augenblick nach nichts.'}",
                     "            {!beendet ? `Für ${vorname} hat nie jemand geantwortet.` : 'Die Einrichtung fragt im Augenblick nach nichts.'}")]
_SATZ = '          {e.fuerGruppe && <span className="font-semibold text-teal-800" data-kita="akte-einwilligung-gruppe">'
_SATZ_IMMER = [(_SATZ, _SATZ.replace('{e.fuerGruppe && ', '{true && '))]
_SATZ_NIE = [(_SATZ, _SATZ.replace('{e.fuerGruppe && ', '{false && '))]
_VERTAUSCHT = [("  const zaehlen = e.antworten.filter(a => a.zaehlt)", "  const zaehlen = e.antworten.filter(a => !a.zaehlt)"),
               ("  const frueher = e.antworten.filter(a => !a.zaehlt)", "  const frueher = e.antworten.filter(a => a.zaehlt)")]
_FRUEHER_OFFEN = [('          <details data-kita="akte-einwilligung-frueher">', '          <details open data-kita="akte-einwilligung-frueher">')]
_FRUEHER_FEHLT = [("      {frueher.length > 0 && (gefuehrt\n", "      {false && (gefuehrt\n")]
_WORT = "{einwilligungInWorten(a.antwort, a.widerruf)}"
_NEIN_IST_WIDERRUF = [(_WORT, "{einwilligungInWorten(a.antwort, true)}")]
_WIDERRUF_IST_NEIN = [(_WORT, "{einwilligungInWorten(a.antwort, false)}")]
_TEXT_OFFEN = [("      <details>\n        <summary className={AUFKLAPPEN}>Wozu genau? — den Text lesen</summary>",
                "      <details open>\n        <summary className={AUFKLAPPEN}>Wozu genau? — den Text lesen</summary>")]
_OHNE_ABSAETZE = [('<p className="mb-2 text-sm text-navy whitespace-pre-line break-words rounded-lg', '<p className="mb-2 text-sm text-navy break-words rounded-lg')]
_OHNE_ZUGANG = [("{o.zugang ? 'noch keine Antwort' : 'hat keinen Zugang für Eltern — kann hier nicht antworten'}", "{'noch keine Antwort'}")]
_OHNE_BEENDET_AM = [("{e.stand ? standInWorten(e.stand) : e.beendetAm ? `beendet am ${tag(e.beendetAm)}` : 'wird nicht mehr geführt'}",
                     "{e.stand ? standInWorten(e.stand) : 'wird nicht mehr geführt'}")]
_BRICHT_NICHT = [("<p className={`font-semibold break-words min-w-0 ${gefuehrt", "<p className={`font-semibold min-w-0 ${gefuehrt")]

# ── Die Akte am Bildschirm (`Kinderverwaltung`) ──
_EINGEHAENGT = ("          <Kindereinwilligungen vorname={a.kind.vorname} einwilligungen={a.einwilligungen ?? []}\n"
                "            beendet={!!a.kind.betreuungBis && a.kind.betreuungBis < a.heute} geladenUm={geladenUm} />\n")
_NICHT_EINGEHAENGT = [(_EINGEHAENGT, "")]
_ERKLAERUNGEN = "          <Kindererklaerungen vorname={a.kind.vorname} erklaerungen={a.erklaerungen ?? []} heimweg={a.heimweg ?? []}\n"
_VOR_DEN_ERKLAERUNGEN = [(_EINGEHAENGT, ""), (_ERKLAERUNGEN, _EINGEHAENGT + _ERKLAERUNGEN)]
_UHR = "    setA(d); setFehler(''); setGeladenUm(new Date().toISOString())"
_UHR_NUR_EINMAL = [(_UHR, "    setA(d); setFehler(''); if (!geladenUm) setGeladenUm(new Date().toISOString())")]
_SCHON_AM_LETZTEN_TAG = [("a.kind.betreuungBis < a.heute} geladenUm={geladenUm} />", "a.kind.betreuungBis <= a.heute} geladenUm={geladenUm} />")]
_LAEDT_ZWEIMAL = [("    gefuelltFuer.current = null\n    void laden()\n  }, [laden])", "    gefuelltFuer.current = null\n    void laden(); void laden()\n  }, [laden])")]

EAM = [
  ('H01 Regel: zählt auch, wo nichts mehr geführt wird', EW, _ZAEHLT_IMMER),                             # soll: wird nichts mehr geführt, zählt keine
  ('H02 Regel: zählt auch von Konten, die nicht sorgeberechtigt sind', EW, _OHNE_SORGE),                 # soll: wer nicht (mehr) sorgeberechtigt ist
  ('H03 Regel: jede Antwort zählt, nicht nur die neueste je Konto', EW, _JEDE_ZAEHLT),                   # soll: je sorgeberechtigtem Konto zählt die neueste Antwort
  ('H04 Regel: der Widerruf wird nicht gekennzeichnet', EW, _OHNE_WIDERRUF),                             # soll: ein Nein nach dem eigenen Ja ist als Widerruf gekennzeichnet
  ('H05 Regel: die Antworten kommen in umgekehrter Reihenfolge zurück', EW, _UMGEDREHT),                 # soll: nichts geht verloren und nichts wird umgestellt
  ('H06 Daten: die Themen aller Häuser des Trägers', ED, _ALLE_HAEUSER),                                 # soll: die Datenschicht: Themen des Hauses, Antworten DIESES Kindes
  ('H07 Daten: die Antworten ohne den Träger', ED, _OHNE_TRAEGER),                                       # soll: die Datenschicht: Themen des Hauses, Antworten DIESES Kindes
  ('H08 Daten: der letzte Tag der Betreuung zählt nicht mehr', ED, _LETZTER_TAG),                        # soll: die Datenschicht: Geführt wird nur, solange das Kind betreut wird UND das Thema offen ist
  ('H09 Daten: ein beendetes Thema wird weiter geführt', ED, _BEENDET_GEFUEHRT),                         # soll: die Datenschicht: Geführt wird nur, solange das Kind betreut wird UND das Thema offen ist
  ('H10 Daten: auch beendete Themen ohne Antwort stehen da', ED, _OHNE_FILTER),                          # soll: Was nicht mehr geführt wird, steht nur da, wo es eine Antwort gibt
  ('H11 Daten: Beendetes steht nicht zuletzt', ED, _NICHT_ZULETZT),                                      # soll: Was nicht mehr geführt wird, steht nur da, wo es eine Antwort gibt
  ('H12 Daten: ein Stand auch, wo nichts mehr geführt wird', ED, _IMMER_STAND),                          # soll: die Datenschicht: Geführt wird nur, solange das Kind betreut wird UND das Thema offen ist
  ('H13 Daten: „ohne Antwort" auch, wo nichts mehr geführt wird', ED, _IMMER_OHNE),                      # soll: die Datenschicht: Geführt wird nur, solange das Kind betreut wird UND das Thema offen ist
  ('H14 Akte: auch Fachkräfte bekommen sie', AK, _FACHKRAEFTE),                                          # soll: die Akte liest sie in IHRER Anfrage
  ('H15 Akte: die Einwilligungen fehlen in der Antwort', AK, _FEHLT),                                    # soll: die Akte liest sie in IHRER Anfrage
  ('H16 Akte: das Öffnen wird zweimal festgehalten', AK, _ZWEIMAL),                                      # soll: die Akte liest sie in IHRER Anfrage
  ('H17 Akte: „beendet" nach dem Tag der Uhr statt dem des Betriebs', AK, _TAG_DER_UHR),                 # soll: die Akte liest sie in IHRER Anfrage
  ('H18 Abschnitt: ein Knopf zum Eintragen', KE, _KNOPF),                                                # soll: der Abschnitt hat nichts zum Antippen außer dem Aufklappen
  ('H19 Abschnitt: die Zeilen zum Aufklappen sind flach', KE, _FLACH),                                   # soll: die Zeilen zum Aufklappen sind 44 Punkte hoch
  ('H20 Fenster der Gruppe: die Zeile zum Aufklappen ist flach', GF, _GRUPPE_FLACH),                     # soll: die Zeilen zum Aufklappen sind 44 Punkte hoch
  ('H21 Abschnitt: rechnet selbst, ob geführt wird', KE, _RECHNET),                                      # soll: der Abschnitt rechnet nichts nach
  ('H22 Abschnitt: die Zeile „Stand vom" auch bei beendeter Betreuung', KE, _STAND_AUCH_BEENDET),        # soll: von wann der Stand ist
  ('H23 Akte: die Uhrzeit wird nur beim ersten Laden gesetzt', KV, _UHR_NUR_EINMAL),                     # soll: von wann der Stand ist
  ('H24 Akte: „beendet" schon am letzten Tag', KV, _SCHON_AM_LETZTEN_TAG),                               # soll: in der Akte steht der Abschnitt nach den Erklärungen
  ('H25 Akte: der Abschnitt ist nicht eingehängt', KV, _NICHT_EINGEHAENGT),                              # soll: in der Akte steht der Abschnitt nach den Erklärungen
]

AS = [
  ('H31 Regel: jede Antwort zählt, nicht nur die neueste je Konto', EW, _JEDE_ZAEHLT),                   # soll: sein Nein steht weiter da, zählt aber nicht mehr
  ('H32 Regel: zählt auch von Konten, die nicht sorgeberechtigt sind', EW, _OHNE_SORGE),                 # soll: Ist der Vater nicht mehr als sorgeberechtigt eingetragen
  ('H33 Regel: zählt auch, wo nichts mehr geführt wird', EW, _ZAEHLT_IMMER),                             # soll: Zum beendeten Thema: kein Stand
  ('H34 Regel: der Widerruf wird nicht gekennzeichnet', EW, _OHNE_WIDERRUF),                             # soll: es zählen das Ja des Vaters und der Widerruf der Mutter
  ('H35 Regel: die Antworten kommen in umgekehrter Reihenfolge zurück', EW, _UMGEDREHT),                 # soll: beide Antworten zählen, die ältere steht zuerst
  ('H36 Daten: die Themen aller Häuser des Trägers', ED, _ALLE_HAEUSER),                                 # soll: Anna: die drei Themen ihres Hauses
  ('H37 Daten: der letzte Tag der Betreuung zählt nicht mehr', ED, _LETZTER_TAG),                        # soll: Leas letzter Tag ist HEUTE
  ('H38 Daten: ein beendetes Thema wird weiter geführt', ED, _BEENDET_GEFUEHRT),                         # soll: Zum beendeten Thema: kein Stand
  ('H39 Daten: auch beendete Themen ohne Antwort stehen da', ED, _OHNE_FILTER),                          # soll: In Annas Akte steht die Sonnencreme nicht mehr
  ('H40 Daten: Beendetes steht nicht zuletzt', ED, _NICHT_ZULETZT),                                      # soll: Sie steht jetzt ZULETZT
  ('H41 Daten: ein Stand auch, wo nichts mehr geführt wird', ED, _IMMER_STAND),                          # soll: Zum beendeten Thema: kein Stand
  ('H42 Daten: „ohne Antwort" auch, wo nichts mehr geführt wird', ED, _IMMER_OHNE),                      # soll: Zum beendeten Thema: kein Stand
  ('H43 Akte: auch Fachkräfte bekommen sie', AK, _FACHKRAEFTE),                                          # soll: Die Fachkraft bekommt die Akte nicht
  ('H44 Akte: die Einwilligungen fehlen in der Antwort', AK, _FEHLT),                                    # soll: nennt die Einwilligungen als LEERE Liste
  ('H45 Akte: das Öffnen wird zweimal festgehalten', AK, _ZWEIMAL),                                      # soll: Das Öffnen steht EINMAL im Zugriffsprotokoll
  ('H46 Daten: das Konto steht bei der Antwort', ED, _MIT_KONTO),                                        # soll: Eine Antwort hat genau fünf Felder
  ('H47 Daten: wer keinen Zugang hat, steht da wie jemand, der antworten könnte', ED, _ZUGANG_IMMER),    # soll: sein Vater hat keinen Zugang für Eltern
  ('H48 Daten: wer geantwortet hat, steht weiter unter „ohne Antwort"', ED, _ALLE_OHNE),                 # soll: die Antwort der Mutter zählt, der Vater hat noch nicht geantwortet
  ('H49 Daten: die Antworten aller Kinder des Trägers', ED, _ALLE_KINDER),                               # soll: Die Antwort für Bodo steht nicht in Annas Akte
]

EAB = [
  ('H51 Akte: der Abschnitt ist nicht eingehängt', KV, _NICHT_EINGEHAENGT),                              # soll: In Annas Akte steht der Abschnitt
  ('H52 Akte: der Abschnitt steht vor den Erklärungen', KV, _VOR_DEN_ERKLAERUNGEN),                      # soll: Er steht NACH den Erklärungen zum Heimweg
  ('H53 Abschnitt: sagt nicht, dass sich nichts eintragen lässt', KE, _OHNE_HINWEIS),                    # soll: Er sagt, wozu er da ist
  ('H54 Abschnitt: die beiden Sätze für „nichts da" vertauscht', KE, _LEER_VERTAUSCHT),                  # soll: Ohne Thema steht da
  ('H55 Abschnitt: die Zeile „Stand vom" fehlt', KE, _STAND_FEHLT),                                      # soll: Er sagt, von wann sein Stand ist
  ('H56 Daten: auch beendete Themen ohne Antwort stehen da', ED, _OHNE_FILTER),                          # soll: die beendete Sonnencreme steht nicht da
  ('H57 Abschnitt: der Satz zur Gruppe fehlt', KE, _SATZ_NIE),                                           # soll: und dass die Gruppe sieht, ob eingewilligt ist
  ('H58 Abschnitt: der Satz zur Gruppe steht immer da', KE, _SATZ_IMMER),                                # soll: Beim Ausflug (nicht freigegeben) steht der Satz zur Gruppe nicht
  ('H59 Abschnitt: was zählt und was nicht, vertauscht', KE, _VERTAUSCHT),                               # soll: Was zählt, steht offen da
  ('H60 Abschnitt: der Widerruf heißt nur „nicht eingewilligt"', KE, _WIDERRUF_IST_NEIN),                # soll: Was zählt, steht offen da
  ('H61 Abschnitt: die früheren Antworten stehen aufgeklappt da', KE, _FRUEHER_OFFEN),                   # soll: Was davor war, ist zugeklappt
  ('H62 Abschnitt: die früheren Antworten fehlen', KE, _FRUEHER_FEHLT),                                  # soll: Was davor war, ist zugeklappt
  ('H63 Abschnitt: jedes Nein heißt „widerrufen"', KE, _NEIN_IST_WIDERRUF),                              # soll: das Nein ist KEIN Widerruf
  ('H64 Abschnitt: der Text steht aufgeklappt da', KE, _TEXT_OFFEN),                                     # soll: Der Text des Themas ist zugeklappt
  ('H65 Abschnitt: der Text ohne seine Absätze', KE, _OHNE_ABSAETZE),                                    # soll: klappt ihn auf: der ganze Text, mit seinen Absätzen
  ('H66 Abschnitt: ein Knopf zum Eintragen', KE, _KNOPF),                                                # soll: Der Abschnitt hat NICHTS zum Antippen
  ('H67 Abschnitt: die Zeilen zum Aufklappen sind flach', KE, _FLACH),                                   # soll: Jede Zeile zum Aufklappen ist mindestens 44 Punkte hoch
  ('H68 Daten: Beendetes steht nicht zuletzt', ED, _NICHT_ZULETZT),                                      # soll: die beendete Sonnencreme ZULETZT
  ('H69 Abschnitt: „ohne Zugang" wird nicht unterschieden', KE, _OHNE_ZUGANG),                           # soll: der Vormund hat keinen Zugang für Eltern
  ('H70 Abschnitt: ein beendetes Thema ohne „beendet am"', KE, _OHNE_BEENDET_AM),                        # soll: „beendet am …" statt eines Stands
  ('H71 Abschnitt: rechnet selbst, ob geführt wird', KE, _RECHNET),                                      # soll: Es steht nur das Thema da, zu dem es eine Antwort gibt
  ('H72 Abschnitt: die Zeile „Stand vom" auch bei beendeter Betreuung', KE, _STAND_AUCH_BEENDET),        # soll: Die Zeile „Stand vom …" fehlt
  ('H73 Akte: die Uhrzeit wird nur beim ersten Laden gesetzt', KV, _UHR_NUR_EINMAL),                     # soll: Die Zeile „Stand vom …" ist die von DIESEM Öffnen
  ('H74 Akte: jedes Öffnen lädt zweimal', KV, _LAEDT_ZWEIMAL),                                           # soll: Das Öffnen war genau EINE Anfrage nach Annas Akte
  ('H75 Abschnitt: ein langes Wort im Titel bricht nicht um', KE, _BRICHT_NICHT),                        # soll: Nichts ragt über den Rand
  ('H77 Daten: wer geantwortet hat, steht weiter unter „ohne Antwort"', ED, _ALLE_OHNE),                 # soll: Was zählt, steht offen da
]

EGH = [
  ('H90 Fenster der Gruppe: die Zeile zum Aufklappen ist flach', GF, _GRUPPE_FLACH),                     # soll: Die Zeile zum Aufklappen des Textes ist mindestens 44 Punkte hoch
]

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'eam': (['npx', 'vitest', 'run', 'src/lib/__tests__/kita-einwilligung.test.ts'], EAM, {}, 'modul'),
  'as': (['node', '--env-file=.env', 'pruefungen/as-kita-einwilligung-akte.mjs'], AS, _SOFORT, 'lauf'),
  'eab': (['node', '--env-file=.env', 'pruefungen/browser/kita-akte-einwilligungen.mjs'], EAB, _SOFORT, 'lauf'),
  'egh': (['node', '--env-file=.env', 'pruefungen/browser/kita-gruppe-einwilligungen.mjs'], EGH, _SOFORT, 'lauf'),
}
