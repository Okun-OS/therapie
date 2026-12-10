# -*- coding: utf-8 -*-
"""§367 Die Gegenproben zur Seite der Leitung für die Einwilligungen — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen Grund ist
nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Zwei Runden: `esm` an den Modultests und Wächtern (`kita-einwilligung.test.ts`, die Abschnitte „§367"), `esb` im
Browser (`browser/kita-einwilligungen`). Die zweite braucht den laufenden Server.

DERSELBE FEHLER IN BEIDEN RUNDEN — MIT ZWEI KENNUNGEN
Wie in `s357.py`, `s360.py` und `s361.py`: Der Wächter liest den Quelltext (und läuft auch im automatischen Lauf),
der Browser sieht den Bildschirm (und läuft nur hier). Damit der Vergleich mit dem „soll" je Runde stimmt, hat
derselbe Fehler hier zwei Kennungen: S01–S15 in `esm`, S21–S56 in `esb`. Was zusammengehört, teilt sich das Paar
„alt → neu" über einen Namen (`_ALLES`, `_TITEL_IMMER`, …).

WAS NUR IN EINER RUNDE STEHT, UND WARUM
  · S11 (der Satz zu dreißig offenen Themen), S13/S14 (ein Weg an der Schnittstelle der Themen vorbei) und S15
    (der zweite Satz der Eingabeprüfung) nur in `esm`: Dreißig Themen legt die Browser-Prüfung nicht an, eine
    Funktion, die niemand aufruft, sieht kein Bildschirm, und ein leerer Text kommt am Pflichtfeld des Browsers
    nicht vorbei.
  · Alles ab S32 nur in `esb`: Zahlen, Filter, Meldungen, Rückfragen, das Telefon — das zeigt nur der Bildschirm.

EINE GEGENPROBE STEHT IN `LOESCHT_MEHR`
S55 nimmt dem Löschen die Rückfrage. Der Server lässt dabei nichts zu, was er sonst nicht zuließe, und geklickt
wird nur auf Themen dieser Prüfung — aber es ist eine Bedingung, die einem Löschbefehl genommen wird, und die
Regel dafür kennt keine Ausnahme: nur gegen eine Wegwerf-Datenbank.

S08 UND S28 — SEIT §369 UMGEDREHT
Bis §369 hieß der Fehler „die Maske bietet einen Haken an, der noch nichts bewirkt" (ein `<input type="checkbox">`
vor dem Hinweis), und die Prüfungen verlangten: KEIN Haken. Mit §369 gibt es die Ansicht der Gruppe und damit den
Haken; verlangt wird jetzt, dass ein neues Thema OHNE ihn beginnt. Der Fehler unter denselben Kennungen: Die Maske
schlägt die Freigabe vor (`fuerGruppe: true`). Was der Haken sonst tut, prüft `s369.py`.

S07 UND S27 — DAS MUSTER IST LÄNGER GEWORDEN
Die Bedingung `{!t.beendetAm && (` steht seit §369 zweimal in der Zeile (auch vor „Für die Gruppe freigeben").
Das Muster nimmt deshalb die Zeile mit dem Knopf „Beenden" dazu — sonst träfe es zwei Stellen.
"""

KE = 'src/components/kita/KitaEinwilligungen.tsx'
KL = 'src/components/kita/KitaLeitung.tsx'
EW = 'src/lib/kita/einwilligung.ts'
ED = 'src/lib/kita/einwilligungsdaten.ts'

_ALLES = [("{ ...geaendert, ...dennoch })", "{ titel: maske.titel, text: maske.text, ...dennoch })")]
_TITEL_IMMER = [("        ...(maske.titel !== maske.vorher.titel ? { titel: maske.titel } : {}),", "        titel: maske.titel,")]
_TEXT_IMMER = [("        ...(maske.text !== maske.vorher.text ? { text: maske.text } : {}),", "        text: maske.text,")]
_LEER_GEHT_RAUS = [("      if (Object.keys(geaendert).length === 0) {", "      if (Object.keys(geaendert).length > 99) {")]
_BEARBEITEN_IMMER = [("{!t.beendetAm && t.antworten === 0 && (", "{!t.beendetAm && (")]
_LOESCHEN_IMMER = [("{t.antworten === 0 && (", "{true && (")]
_BEENDEN_KNOPF = '\n                    <button type="button" className={`${knopf} text-rose-700`} data-kita="thema-beenden"'
_BEENDEN_IMMER = [("{!t.beendetAm && (" + _BEENDEN_KNOPF, "{true && (" + _BEENDEN_KNOPF)]
_HAKEN = [("titel: '', text: '', fuerGruppe: false, vorher: null })", "titel: '', text: '', fuerGruppe: true, vorher: null })")]
_DU_FEST = [("'anderes fragen wollen: Beenden Sie das Thema und legen Sie ein neues an; die Eltern werden dann neu gefragt.',",
             "'anderes fragen willst: Beende das Thema und lege ein neues an; die Eltern werden dann neu gefragt.',")]
_DU_TITEL = [("Bitte geben Sie dem Thema einen Titel — etwa", "Bitte gib dem Thema einen Titel — etwa")]
_REITER = [("          ['einwilligungen', 'Einwilligungen'], ['kinder', 'Kinder'],", "          ['kinder', 'Kinder'], ['einwilligungen', 'Einwilligungen'],")]
_SCHLIESSEN = "  const schliessen = () => {"

# ══ Runde `esm`: Modultests und Wächter ═══════════════════════════════════
ESM = [
  ('S01 Maske: schickt beim Ändern immer Titel und Text', KE, _ALLES),                      # soll: die Maske schickt beim Ändern nur
  ('S02 Maske: der Titel geht immer mit', KE, _TITEL_IMMER),                                # soll: die Maske schickt beim Ändern nur
  ('S03 Maske: der Text geht immer mit', KE, _TEXT_IMMER),                                  # soll: die Maske schickt beim Ändern nur
  ('S04 Maske: auch ohne Änderung geht eine Anfrage hinaus', KE, _LEER_GEHT_RAUS),          # soll: die Maske schickt beim Ändern nur
  ('S05 Liste: „Bearbeiten" auch mit Antworten', KE, _BEARBEITEN_IMMER),                    # soll: „Bearbeiten" gibt es nur ohne Antworten
  ('S06 Liste: „Löschen" auch mit Antworten', KE, _LOESCHEN_IMMER),                         # soll: „Bearbeiten" gibt es nur ohne Antworten
  ('S07 Liste: „Beenden" auch bei einem beendeten Thema', KE, _BEENDEN_IMMER),              # soll: „Bearbeiten" gibt es nur ohne Antworten
  ('S08 Maske: ein neues Thema beginnt mit gesetztem Haken „für die Gruppe"', KE, _HAKEN),  # soll: ein Haken in der Maske
  ('S09 Satz: „Titel und Text stehen fest" wieder in der Du-Form', ED, _DU_FEST),           # soll: auch die Sätze zu dreißig offenen Themen
  ('S10 Satz: „Bitte gib dem Thema einen Titel"', EW, _DU_TITEL),                           # soll: die Eingabeprüfung eines Themas sagt
  ('S11 Satz: „bevor du ein neues anlegst"', ED,
   [("Bitte beenden Sie eines, bevor Sie ein neues anlegen.", "Bitte beende eines, bevor du ein neues anlegst.")]),  # soll: auch die Sätze zu dreißig offenen Themen
  ('S12 Reiter: steht hinter den Kindern', KL, _REITER),                                    # soll: der Reiter steht bei der Leitung
  ('S13 Seite: bekommt einen Weg, eine Antwort einzutragen', KE,
   [(_SCHLIESSEN, "  const eintragen = () => anfrage('/api/eltern/einwilligungen', 'POST', { antwort: 'ja' })\n" + _SCHLIESSEN)]),  # soll: die Seite spricht nur mit der Schnittstelle der Themen
  ('S14 Seite: ein `fetch` an `anfrage` vorbei', KE,
   [(_SCHLIESSEN, "  const vorbei = () => fetch('/api/kita/einwilligungen')\n" + _SCHLIESSEN)]),      # soll: die Seite spricht nur mit der Schnittstelle der Themen
  ('S15 Satz: „Bitte schreib dazu"', EW,
   [("Bitte schreiben Sie dazu, worin", "Bitte schreib dazu, worin")]),                     # soll: die Eingabeprüfung eines Themas sagt
]

# ══ Runde `esb`: im Browser ═══════════════════════════════════════════════
ESB = [
  # ── Dieselben Fehler wie oben, am Bildschirm ──
  ('S21 Maske: schickt beim Ändern immer Titel und Text', KE, _ALLES),                      # soll: Die erste ändert nur den Titel
  ('S22 Maske: der Titel geht immer mit', KE, _TITEL_IMMER),                                # soll: Unverändert gespeichert
  ('S23 Maske: der Text geht immer mit', KE, _TEXT_IMMER),                                  # soll: Unverändert gespeichert
  ('S24 Maske: auch ohne Änderung geht eine Anfrage hinaus', KE, _LEER_GEHT_RAUS),          # soll: Unverändert gespeichert
  ('S25 Liste: „Bearbeiten" auch mit Antworten', KE, _BEARBEITEN_IMMER),                    # soll: Mit der ersten Antwort bietet die Zeile kein
  ('S26 Liste: „Löschen" auch mit Antworten', KE, _LOESCHEN_IMMER),                         # soll: Mit der ersten Antwort bietet die Zeile kein
  ('S27 Liste: „Beenden" auch bei einem beendeten Thema', KE, _BEENDEN_IMMER),              # soll: Ein beendetes Thema mit Antworten lässt sich nur noch ansehen
  ('S28 Maske: ein neues Thema beginnt mit gesetztem Haken „für die Gruppe"', KE, _HAKEN),  # soll: Die Maske hat zwei Felder
  ('S29 Satz: „Titel und Text stehen fest" wieder in der Du-Form', ED, _DU_FEST),           # soll: Der Text steht jetzt fest
  ('S30 Satz: „Bitte gib dem Thema einen Titel"', EW, _DU_TITEL),                           # soll: Ein Titel nur aus Leerzeichen
  ('S31 Reiter: steht hinter den Kindern', KL, _REITER),                                    # soll: steht hinter den Abstimmungen und vor den Kindern
  # ── Die Liste ──
  ('S32 Liste: die Zahlen sind vertauscht', KE,
   [('<span className="font-semibold">{t.zahlen.ja}</span> eingewilligt', '<span className="font-semibold">{t.zahlen.offen}</span> eingewilligt')]),  # soll: Die Zahlen: niemand hat geantwortet
  ('S56 Liste: lädt zu jedem Thema gleich die Kinder — ein Zugriff, den niemand geöffnet hat', KE,
   [("    if (r.ok) { setD(r.body as Daten); setFehler('') }",
     "    if (r.ok) { setD(r.body as Daten); setFehler(''); for (const t of (r.body as Daten).themen) void anfrage(`/api/kita/einwilligungen/${t.id}`, 'GET') }")]),  # soll: Die Liste mit ihren Zahlen zu laden steht nicht im Zugriffsprotokoll
  # ── Die Kinder zu einem Thema ──
  ('S33 Kinder: ein beendetes Thema zeigt je Kind einen Stand, als würde noch gefragt', KE,
   [("{k.stand === 'beendet' ? 'beendet' : standInWorten(k.stand)}", "{standInWorten(k.stand as Stand)}")]),  # soll: Die Ansicht des beendeten Themas
  ('S34 Kinder: ein Widerruf heißt „nicht eingewilligt"', KE,
   [("einwilligungInWorten(a.antwort, a.widerruf)", "einwilligungInWorten(a.antwort)")]),   # soll: Ein Nein nach einem Ja heißt
  ('S35 Kinder: der Filter filtert nicht', KE,
   [("detail.kinder.filter(k => filter === 'alle' || k.stand === filter)", "detail.kinder.filter(() => true)")]),  # soll: Der Filter „Nicht eingewilligt" zeigt genau Anna
  ('S36 Kinder: der Filter lädt bei jedem Klick neu', KE,
   [("onClick={() => setFilter(f.id)}", "onClick={() => { setFilter(f.id); void anfrage(`/api/kita/einwilligungen/${detail.thema.id}`, 'GET') }}")]),  # soll: Der Filter blättert in dem, was geladen ist
  ('S37 Kinder: wer keinen Zugang hat, steht da wie jemand, der noch antworten kann', KE,
   [("                              {o.zugang\n", "                              {true\n")]),  # soll: die Oma ohne Zugang
  ('S38 Kinder: dass niemand sorgeberechtigt ist, steht nicht da', KE,
   [("{!detail.thema.beendetAm && k.antworten.length === 0 && k.ohneAntwort.length === 0 && (", "{false && (")]),  # soll: Cleo — niemand ist sorgeberechtigt eingetragen
  ('S39 Kinder: beim beendeten Thema steht weiter, wer noch antworten könnte', KE,
   [("{!detail.thema.beendetAm && k.ohneAntwort.map((o, i) => (", "{k.ohneAntwort.map((o, i) => (")]),  # soll: Dort steht nicht mehr, wer noch antworten könnte
  ('S52 Kinder: der Text verliert seine Absätze', KE,
   [("whitespace-pre-line break-words rounded-lg bg-gray-50", "break-words rounded-lg bg-gray-50")]),  # soll: Der Text steht ganz da, mit seinen Absätzen
  ('S53 Kinder: der Zeitpunkt einer Antwort steht ohne Jahr da', KE,
   [("  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',", "  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',")]),  # soll: Bei jeder Antwort steht, wann sie kam
  ('S54 Kinder: „Kinder ansehen" fragt zweimal an', KE,
   [("    const r = await anfrage(`/api/kita/einwilligungen/${t.id}`, 'GET')\n    setDetailLaedt(false)",
     "    await anfrage(`/api/kita/einwilligungen/${t.id}`, 'GET')\n    const r = await anfrage(`/api/kita/einwilligungen/${t.id}`, 'GET')\n    setDetailLaedt(false)")]),  # soll: „Kinder ansehen" steht im Zugriffsprotokoll — einmal
  # ── Die Maske ──
  ('S40 Maske: nach einem Fehler schließt sie', KE,
   [("        setMaskenfehler(fehlertext(r.body, 'Das Thema konnte nicht gespeichert werden.'))", "        setMaske(null)")]),  # soll: Ein Titel, den es im Haus schon gibt
  ('S41 Maske: die Meldung bleibt beim Weitertippen stehen', KE,
   [("    setRueckfrage(''); setMaskenfehler('')\n    setMaske(m => (m ? { ...m, [name]: wert } : m))",
     "    setRueckfrage('')\n    setMaske(m => (m ? { ...m, [name]: wert } : m))")]),      # soll: Sobald die Leitung weitertippt
  ('S42 Maske: nach „steht fest" wird die Liste dahinter nicht neu geladen', KE,
   [("if (r.status === 409 || r.status === 404) void laden()", "if (r.status === 404) void laden()")]),  # soll: Hinter der Maske ist die Liste neu geladen
  ('S47 Rückfrage: „Trotzdem speichern" schickt das „trotzdem" nicht mit', KE,
   [('data-kita="thema-trotzdem" onClick={() => void speichern(true)}', 'data-kita="thema-trotzdem" onClick={() => void speichern(false)}')]),  # soll: „Trotzdem speichern" legt es an
  ('S48 Rückfrage: steht als gewöhnlicher Fehler da', KE,
   [("if (r.body.grund === 'name_im_text') {", "if (r.body.grund === 'nie') {")]),          # soll: fragt die Maske nach
  # ── Löschen und Beenden ──
  ('S43 Löschen: nach einem Nein des Servers wird nicht neu geladen', KE,
   [('    // Auch nach einem Nein: Kam inzwischen eine Antwort, steht „Löschen" nach dem Laden nicht mehr da.\n    await laden()', "    if (r.ok) await laden()")]),  # soll: Und die Zeile bietet es danach nicht mehr an
  ('S44 Löschen: das Nein des Servers steht nicht da, nur ein eigener Satz', KE,
   [("    else showToast(fehlertext(r.body, 'Das Thema konnte nicht gelöscht werden.'), 'error')", "    else showToast('Das Thema konnte nicht gelöscht werden.', 'error')")]),  # soll: Löschen geht dann nicht mehr
  ('S45 Beenden: ohne Rückfrage', KE,
   [("onClick={() => setBeenden(t)}", "onClick={() => void anfrage(`/api/kita/einwilligungen/${t.id}`, 'PATCH', { aktion: 'beenden' }).then(laden)}")]),  # soll: Vor dem Beenden fragt die Seite
  ('S46 Beenden: danach lädt die Liste nicht neu', KE,
   [("    // Auch nach einem Nein des Servers: Dann stimmte die Liste nicht mehr (schon beendet, schon gelöscht).\n    await laden()\n", "")]),  # soll: In der Liste steht „beendet am"
  ('S55 Löschen: ohne Rückfrage', KE,
   [("onClick={() => setLoeschen(t)}", "onClick={() => void anfrage(`/api/kita/einwilligungen/${t.id}`, 'DELETE').then(laden)}")]),  # soll: Löschen geht dann nicht mehr
  # ── Der Träger, das Telefon ──
  ('S49 Träger: die Wahl des Hauses filtert nicht', KE,
   [("d.themen.filter(t => !haus || t.locationId === haus)", "d.themen.filter(() => true)")]),  # soll: Mit diesem Haus gewählt stehen genau seine drei Themen da
  ('S50 Träger: ein neues Thema nimmt das erste Haus der Liste', KE,
   [("locationId: haus || d.standorte[0]?.id || ''", "locationId: d.standorte[0]?.id || ''")]),  # soll: bringt das GEWÄHLTE Haus mit
  ('S51 Telefon: der Satz oben steht wieder neben dem Knopf', KE,
   [('<div className="min-w-[13rem] flex-1">', '<div className="min-w-0 flex-1">')]),      # soll: Der Satz oben hat am Telefon seine Zeile für sich
]

LOESCHT_MEHR = {'S55'}

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'esm': (['npx', 'vitest', 'run', 'src/lib/__tests__/kita-einwilligung.test.ts'], ESM, {}, 'modul'),
  'esb': (['node', '--env-file=.env', 'pruefungen/browser/kita-einwilligungen.mjs'], ESB, _SOFORT, 'lauf'),
}
