# -*- coding: utf-8 -*-
"""§368 Die Gegenproben zur Seite der Eltern für die Einwilligungen — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen Grund ist
nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Zwei Runden: `eem` an den Modultests und Wächtern (`kita-einwilligung.test.ts`, die Abschnitte „§368"), `eeb` im
Browser (`browser/kita-eltern-einwilligungen`). Die zweite braucht den laufenden Server. R01–R14 stehen in `eem`,
R21–R59 in `eeb`; derselbe Fehler hat in zwei Runden zwei Kennungen (wie in `s367.py`).

WAS NUR IN `eem` STEHT, UND WARUM
  · R05 (geschickt wird die nachgeladene Fassung statt der gelesenen): Am Bildschirm lässt sich das für sich allein
    nicht zeigen. Hat die Seite nachgeladen, sperrt das Fenster die Antwort; hat sie es nicht, sind beide Fassungen
    gleich. Sichtbar wird der Fehler erst zusammen mit dem zweiten — dem Fenster, das dem nachgeladenen Text folgt
    (R21 in `eeb`). Für sich hält ihn nur der Wächter fest.
  · R10 (ein zweiter Weg zum Server), R13 (das Fenster ohne Schlüssel je Kind und Thema): Eine Funktion, die niemand
    aufruft, sieht kein Bildschirm — und das Fenster wird beim Schließen ohnehin ausgehängt; ohne Schlüssel hielte
    es erst dann etwas Falsches fest, wenn es einmal von Thema zu Thema wechselte, ohne zuzugehen.

NAME UND KENNWORT WERDEN AN DREI STELLEN GELEERT — DESHALB ZWEI GEGENPROBEN MIT ZWEI EINGRIFFEN
„Zurück", „Neuen Text anzeigen" und die Wahl im ersten Schritt (`waehlen`) leeren jede für sich Namen und
Kennwort. Zum zweiten Schritt führt kein Weg an `waehlen` vorbei; nimmt man nur EINE Stelle heraus, fängt die
andere es auf, und am Bildschirm ändert sich nichts. Das ist gewollt (unter einem anderen Satz darf nie stehen
bleiben, was unter dem vorigen getippt wurde) — aber eine Gegenprobe mit nur einem Eingriff wäre deshalb „nicht
gefunden", ohne dass etwas fehlte. R27 und R28 nehmen je BEIDE Stellen eines Wegs heraus.
Dasselbe bei „kein Netz" (R34): Der Browser meldet es selbst, und die Antwort 503 des Offline-Helfers sagt es noch
einmal; erst ohne beides sagt die Seite etwas anderes.
"""

EE = 'src/components/eltern/ElternEinwilligung.tsx'
MK = 'src/components/eltern/MeineKinder.tsx'
EW = 'src/lib/kita/einwilligung.ts'

_JA_IMMER = [("    if (ergebnis.stand === 'ja') return", "    if (ergebnis.stand !== 'offen') return")]
_FASSUNG_FRISCH = [("fassung: gelesen.fassung, name, passwort }", "fassung: frisch.fassung, name, passwort }")]
_SATZ_FRISCH = [("{einwilligungWortlaut(vorname, gelesen, 'ja')}", "{einwilligungWortlaut(vorname, frisch, 'ja')}")]
_TEXT_FRISCH = [("{gelesen.text}", "{frisch.text}")]
_NEIN_MIT_NAMEN = [(": { kindId: kind.kindId, themaId, antwort: 'nein' })", ": { kindId: kind.kindId, themaId, antwort: 'nein', name, passwort })")]
_KREUZ = [("const schliessen = () => { if (!sendet) onSchliessen() }", "const schliessen = () => { onSchliessen() }")]
_BODEN = [("else if (!formOffen.current) setEinwilligungen(null)", "else setEinwilligungen(null)")]
_NEU_BEHAELT = [("    setSchritt(1); setName(''); setPasswort(''); setFehler('')\n  }", "    setSchritt(1); setFehler('')\n  }")]
_WAHL_BEHAELT = [("const waehlen = (a: Antwort) => { setWahl(a); setFehler(''); setName(''); setPasswort(''); setSchritt(2) }",
                  "const waehlen = (a: Antwort) => { setWahl(a); setFehler(''); setSchritt(2) }")]
_ZURUECK_BEHAELT = [("onClick={() => { setSchritt(1); setName(''); setPasswort(''); setFehler('') }}", "onClick={() => { setSchritt(1); setFehler('') }}")]
_OHNE_SPERRE = [("const veraltet = geaendertGemeldet || neuerTextDa", "const veraltet = geaendertGemeldet")]

# ══ Runde `eem`: Modultests und Wächter ═══════════════════════════════════
EEM = [
  ('R01 Meldung: ein Ja gegen ein anderes Nein heißt „gilt jetzt: eingewilligt"', EW, _JA_IMMER),      # soll: ein Ja, gegen das ein anderes Nein steht
  ('R02 Meldung: ein Ja ohne Auskunft behauptet, es gelte', EW,
   [("    return `Ihre Einwilligung ist gespeichert — „${titel}“.`",
     "    return `Ihre Einwilligung ist gespeichert. Für ${vorname} gilt jetzt: eingewilligt — „${titel}“.`")]),  # soll: ein Ja ohne Auskunft, was gilt
  ('R03 Meldung: „Widerruf" bei allem, was nicht leer ist', EW,
   [("  return ergebnis.widerruf === true", "  return ergebnis.widerruf")]),                             # soll: ein Nein nach einem Ja heißt Widerruf
  ('R04 Meldung: „nichts geändert" bei allem, was nicht leer ist', EW,
   [("  if (ergebnis.unveraendert === true) return", "  if (ergebnis.unveraendert) return")]),             # soll: dieselbe Antwort noch einmal
  ('R05 Fenster: schickt die nachgeladene Fassung', EE, _FASSUNG_FRISCH),                               # soll: geschickt wird die Fassung dessen, was im Fenster STEHT
  ('R06 Fenster: der Satz folgt dem nachgeladenen Text', EE, _SATZ_FRISCH),                             # soll: gezeigt wird Titel und Text, wie sie beim Öffnen dastanden
  ('R07 Fenster: der Text im ersten Schritt folgt dem Nachladen', EE, _TEXT_FRISCH),                    # soll: gezeigt wird Titel und Text, wie sie beim Öffnen dastanden
  ('R08 Fenster: „Neuen Text anzeigen" lässt Namen und Kennwort stehen', EE, _NEU_BEHAELT),             # soll: gezeigt wird Titel und Text, wie sie beim Öffnen dastanden
  ('R09 Fenster: das Nein schickt Namen und Kennwort mit', EE, _NEIN_MIT_NAMEN),                        # soll: das Nein schickt weder Namen noch Kennwort
  ('R10 Fenster: ein zweiter Weg zum Server, an die Schnittstelle der Leitung', EE,
   [("async function antworten(daten: unknown)",
     "export const themaLesen = (id: string) => fetch(`/api/kita/einwilligungen/${id}`)\nasync function antworten(daten: unknown)")]),  # soll: das Fenster spricht nur mit der Schnittstelle der Eltern
  ('R11 Fenster: das Kreuz schließt auch, während gesendet wird', EE, _KREUZ),                          # soll: wird gesendet, schließt weder das Kreuz
  ('R12 Seite: ein gescheitertes Nachladen räumt die Einwilligungen ab, auch bei offenem Fenster', MK, _BODEN),  # soll: ein Nachladen, das scheitert
  ('R14 Seite: „offen" heißt „jemand hat es geöffnet" — auch wenn das Fenster sein Kind verloren hat', MK,
   [("  formOffen.current = erklaerenStand !== null || einwilligenStand !== null\n",
     "  formOffen.current = erklaerenStand !== null || einwilligenFuer !== null\n")]),                  # soll: ein Nachladen, das scheitert
  ('R13 Seite: das Fenster hat keinen Schlüssel je Kind und Thema', MK,
   [("          key={`${einwilligenFuer.kindId}:${einwilligenFuer.themaId}`}\n", "")]),                 # soll: das Fenster wird je Kind und Thema neu eingehängt
]

# ══ Runde `eeb`: im Browser ═══════════════════════════════════════════════
EEB = [
  ('R21 Fenster: folgt dem nachgeladenen Text — Satz, Text und Fassung, ohne Sperre', EE,
   _OHNE_SPERRE + _SATZ_FRISCH + _TEXT_FRISCH + _FASSUNG_FRISCH),                                       # soll: Das Fenster tauscht den Text NICHT unter dem Namen aus
  ('R22 Fenster: sperrt die Antwort nicht, wenn die Seite einen anderen Text nachgeladen hat', EE, _OHNE_SPERRE),  # soll: Das Fenster tauscht den Text NICHT unter dem Namen aus
  ('R23 Fenster: der Satz steht erst da, wenn ein Name getippt ist', EE,
   [("{einwilligungWortlaut(vorname, gelesen, 'ja')}", "{name.trim() ? einwilligungWortlaut(vorname, gelesen, 'ja') : ''}")]),  # soll: „Einwilligen" zeigt den Satz, unter den der Name kommt
  ('R24 Fenster: absenden geht ohne Namen und Kennwort', EE,
   [("disabled={sendet || !kind.meinName || !name.trim() || !passwort}", "disabled={sendet || !kind.meinName}")]),  # soll: Ohne Namen und Kennwort lässt sich nichts absenden
  ('R25 Fenster: absenden geht ohne Kennwort', EE,
   [("disabled={sendet || !kind.meinName || !name.trim() || !passwort}", "disabled={sendet || !kind.meinName || !name.trim()}")]),  # soll: Mit dem Namen allein auch nicht
  ('R26 Fenster: ein falsches Kennwort bleibt im Feld stehen', EE,
   [("if (r.status === 401) setPasswort('')", "if (r.status === 499) setPasswort('')")]),               # soll: Ein falsches Kennwort: 401
  ('R27 Fenster: „Zurück" und die neue Wahl lassen Namen und Kennwort stehen', EE, _ZURUECK_BEHAELT + _WAHL_BEHAELT),  # soll: „Zurück" und noch einmal „Einwilligen"
  ('R28 Fenster: „Neuen Text anzeigen" und die neue Wahl lassen Namen und Kennwort stehen', EE, _NEU_BEHAELT + _WAHL_BEHAELT),  # soll: Im Satz steht jetzt der neue Text
  ('R29 Fenster: das Nein schickt Namen und Kennwort mit', EE, _NEIN_MIT_NAMEN),                        # soll: hinausgegangen ist weder ein Name noch ein Kennwort
  ('R30 Fenster: der Widerruf heißt „willige nicht ein"', EE,
   [("einwilligungWortlaut(vorname, gelesen, 'nein', davorJa)", "einwilligungWortlaut(vorname, gelesen, 'nein', false)")]),  # soll: Der Satz dazu heißt Widerruf
  ('R31 Abschnitt: im gelben Kasten steht auch, worauf schon geantwortet ist', EE,
   [("const offen = kind.themen.filter(t => t.stand === 'offen')", "const offen = kind.themen")]),      # soll: Im gelben Kasten bei Anna steht jetzt nur noch die Sonnencreme
  ('R32 Seite: der Hinweis oben zählt alle Themen, nicht die offenen', MK,
   [("anzahl: k.themen.filter(t => t.stand === 'offen').length", "anzahl: k.themen.length")]),          # soll: Oben steht für Anna nur noch ein Thema
  ('R33 Seite: der Hinweis oben fehlt', MK, [("{fragen.length > 0 && (", "{false && (")]),              # soll: Zwei Themen angelegt: Oben steht
  ('R34 Seite: ein gescheitertes Nachladen räumt die Einwilligungen ab, auch bei offenem Fenster', MK, _BODEN),  # soll: Scheitert beim Nachladen NUR die Anfrage zu den Einwilligungen
  ('R35 Fenster: ohne Netz sagt es nicht mehr „NICHT gespeichert"', EE,
   [("    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setFehler(KEIN_NETZ); return }\n", ""),
    ("r.status === 503 && r.body.error === 'offline'", "r.status === 599 && r.body.error === 'offline'")]),  # soll: Absenden ohne Netz
  ('R36 Meldung: ein Ja gegen ein anderes Nein heißt „gilt jetzt: eingewilligt"', EW, _JA_IMMER),      # soll: gespeichert — und trotzdem „nicht eingewilligt"
  ('R37 Fenster: das Kreuz schließt auch, während gesendet wird', EE, _KREUZ),                          # soll: Auch das Kreuz oben schließt jetzt nicht
  ('R38 Abschnitt: lassen sich die Einwilligungen nicht laden, steht dort nichts', EE,
   [("  if (!kind) {\n    // Nicht „nichts\"", "  if (!kind) return null\n  if (!kind) {\n    // Nicht „nichts\"")]),  # soll: Lassen sich nur die Einwilligungen nicht laden
  ('R39 Fenster: bleibt die Antwort aus, heißt es „konnte nicht gespeichert werden"', EE,
   [("        : r.status === 0\n", "        : r.status === -1\n")]),                                     # soll: Die Anfrage geht hinaus, die Antwort kommt nicht
  ('R40 Fenster: ein beendetes Thema beim Absenden lässt die Unterschrift stehen', EE,
   [("if ((r.status === 409 && r.body.grund === 'beendet') || (r.status === 404 && r.body.grund === 'nicht_gefunden')) {",
     "if (r.status === 499) {")]),                                                                      # soll: Die Mutter unterschreibt trotzdem: 409
  ('R41 Fenster: nach „Text geändert" beim Absenden lädt die Seite nicht von selbst', EE,
   [("      setGeaendertGemeldet(true); setSchritt(1); setName(''); setPasswort('')\n      void onNeuLaden()",
     "      setGeaendertGemeldet(true); setSchritt(1); setName(''); setPasswort('')")]),                 # soll: Die Seite hat von selbst neu geladen
  ('R42 Fenster: ohne Namen am Zugang stehen die Felder trotzdem da', EE,
   [("        {kind.meinName\n          ? (", "        {(kind.meinName ?? 'x')\n          ? (")]),       # soll: Für Dora ist am Zugang kein Name lesbar
  ('R43 Fenster: das Nein des anderen steht nicht vor der Unterschrift', EE,
   [("{neinVonAnderen.length > 0 && (", "{false && (")]),                                               # soll: steht VOR der Unterschrift da, dass es am Stand nichts ändert
  ('R44 Fenster: wer Nein gesagt hat, bekommt das Nein noch einmal angeboten', EE,
   [("{!frisch.meine && (", "{true && (")]),                                                            # soll: bekommt das Nein nicht noch einmal angeboten
  ('R45 Fenster: wer eingewilligt hat, bekommt „Einwilligen" statt „widerrufen"', EE,
   [("const davorJa = frisch.meine?.antwort === 'ja'", "const davorJa = false")]),                      # soll: kann genau eines tun: „Einwilligung widerrufen"
  ('R46 Telefon: das Namensfeld hat die kleine Schrift', EE,
   [("                className=\"!text-base\" hint={`So, wie die Einrichtung ihn führt: ${kind.meinName}`}",
     "                hint={`So, wie die Einrichtung ihn führt: ${kind.meinName}`}")]),                 # soll: die Schrift in den Feldern hat 16 Pixel
  ('R47 Telefon: „Ansehen oder ändern" ist niedriger als 44 Pixel', EE,
   [('className="min-h-[44px] text-sm font-semibold text-teal-700 disabled:opacity-60"',
     'className="text-sm font-semibold text-teal-700 disabled:opacity-60"')]),                          # soll: mindestens 44 Pixel hoch
  ('R48 Seite: der Abschnitt steht vor dem festen Heimweg', MK,
   [("      <Einwilligungsblock kind={einwilligung} arbeitet={arbeitet} onOeffnen={onEinwilligung} />\n", ""),
    ("      <Heimwegblock vorname={kind.vorname} stand={stand}",
     "      <Einwilligungsblock kind={einwilligung} arbeitet={arbeitet} onOeffnen={onEinwilligung} />\n      <Heimwegblock vorname={kind.vorname} stand={stand}")]),  # soll: nach dem festen Heimweg, vor „Wer abholen darf"
  ('R49 Abschnitt: der Verweis von oben hat kein Ziel', EE,
   [("      id={`einwilligungen-${kind.kindId}`}>", "      >")]),                                        # soll: springt zu Bens Abschnitt
  ('R50 Abschnitt: „mit Antwort" steht aufgeklappt da', EE,
   [('<details className="text-sm" data-eltern="einwilligungen-beantwortet">', '<details open className="text-sm" data-eltern="einwilligungen-beantwortet">')]),  # soll: Darunter, zugeklappt
  ('R51 Abschnitt: die Antwort des anderen steht nicht in der Zeile', EE,
   [("                <Andere thema={t} />\n", "")]),                                                    # soll: Die Mutter sieht in der Zeile auch seine Antwort
  ('R52 Abschnitt: das Datum steht ohne Jahr da', EE,
   [("  day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin',", "  day: '2-digit', month: '2-digit', timeZone: 'Europe/Berlin',")]),  # soll: mit Jahr
  ('R53 Fenster: verschwindet das Thema beim Lesen, steht kein Satz da', EE,
   [("{vorbei || 'Zu diesem Thema fragt die Einrichtung nicht mehr.'}", "{vorbei}")]),                  # soll: Im Fenster steht „Zu diesem Thema fragt die Einrichtung nicht mehr."
  ('R54 Seite: nach dem Antworten steht keine Meldung da', MK,
   [("onFertig={async text => { einwilligungZu(); setMeldung({ text, gut: true }); await laden() }}",
     "onFertig={async () => { einwilligungZu(); await laden() }}")]),                                   # soll: Name und Kennwort richtig: 201
  ('R55 Seite: nach dem Antworten lädt die Seite nicht neu', MK,
   [("onFertig={async text => { einwilligungZu(); setMeldung({ text, gut: true }); await laden() }}",
     "onFertig={async text => { einwilligungZu(); setMeldung({ text, gut: true }) }}")]),               # soll: Im gelben Kasten bei Anna steht jetzt nur noch die Sonnencreme
]

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'eem': (['npx', 'vitest', 'run', 'src/lib/__tests__/kita-einwilligung.test.ts'], EEM, {}, 'modul'),
  'eeb': (['node', '--env-file=.env', 'pruefungen/browser/kita-eltern-einwilligungen.mjs'], EEB, _SOFORT, 'lauf'),
}
