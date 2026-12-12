# -*- coding: utf-8 -*-
"""§361 Die Gegenproben zur Seite der Eltern (fester Heimweg: sehen, erklären, zurückziehen) — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen Grund ist
nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Zwei Runden: `elm` an den Modultests und Wächtern, `elb` im Browser (`browser/kita-eltern-erklaerung`). Die zweite
braucht den laufenden Server.

DERSELBE FEHLER IN BEIDEN RUNDEN
Mit Absicht, wie in `s357.py` und `s360.py`: Der Wächter liest den Quelltext, der Browser sieht den Bildschirm.

WAS HIER NICHT STEHT, UND WARUM
`E19` (einreichen ohne einen Namen, den die Einrichtung führt), `E22` (das Schließen setzt den Zeiger nicht sofort
zurück), `E23` (fehlt nur die zweite Antwort, geht das offene Formular zu) und `E24`/`E25` (das Formular verliert
sein Kind) stehen NUR in der Runde `elm`:
  · Einen Zugang ohne geführten Namen stellt die Browser-Prüfung nicht her.
  · `E22` ändert im Browser nichts, was sich messen ließe: Der Zeiger wird beim nächsten Zeichnen ohnehin gesetzt,
    und das geschieht, bevor die Anfrage scheitert. Die Zeile macht das von dieser Reihenfolge unabhängig; dass sie
    dasteht, hält der Wächter fest.
  · Dass von zwei Anfragen nur die zweite scheitert, lässt sich im Browser nicht gezielt herstellen (sie laufen über
    den Service Worker, an dem das Abfangen vorbeigeht).
  · Dass ein Kind aus der Antwort verschwindet, WÄHREND sein Formular offen ist (die Betreuung endet, der Zugang
    wird entzogen), stellt die Browser-Prüfung nicht her; beide Zeilen hält der Wächter fest.

Die Regeln des Servers (fremder Name, falsches Kennwort, Grenze je Tag, was sofort entfällt) haben ihre Gegenproben
in `s356.py` — hier geht es um die Seite.
"""

ER = 'src/lib/kita/erklaerung.ts'
EH = 'src/components/eltern/ElternHeimweg.tsx'
MK = 'src/components/eltern/MeineKinder.tsx'

_GESPERRT = 'disabled={sendet || !p.ok || !stand.meinName || !name.trim() || !passwort}'

# ── Die Regeln (ohne Seite) ───────────────────────────────────────────────
_E01 = ('E01 Formular: geht auch von der wartenden Erklärung des ANDEREN Zugangs aus', ER,
        [("  if (offen?.vonMir && offen.woche !== null) {", "  if (offen && offen.woche !== null) {")])
_E02 = ('E02 Formular: aus einer eigenen Erklärung, die sich nicht lesen lässt, wird ein leeres Formular', ER,
        [("  if (offen?.vonMir && offen.woche !== null) {\n    return { von: 'eigene', woche: offen.woche.map(h => ({ ...h, hinweis: h.hinweis || null })) }",
          "  if (offen?.vonMir) {\n    return { von: 'eigene', woche: (offen.woche ?? []).map(h => ({ ...h, hinweis: h.hinweis || null })) }")])
_E03 = ('E03 Formular: eine Art, die es nicht gibt, steht als „geht allein" im Formular', ER,
        [("art: h.art === 'allein' ? 'allein' as const : 'abholung' as const,", "art: h.art === 'abholung' ? 'abholung' as const : 'allein' as const,")])
_E04 = ('E04 Vergleich: auch ein entfallendes „wird abgeholt" heißt „sofort"', ER,
        [("    sofort: sofort.includes(a.wochentag),", "    sofort: sofort.includes(a.wochentag) || a.was === 'entfaellt',")])
_E05 = ('E05 Vergleich: auch Tage, die bleiben, stehen in der Liste', ER,
        [("  return heimwegAenderungen(akte, erklaert).filter(a => a.was !== 'bleibt').map(a => ({", "  return heimwegAenderungen(akte, erklaert).map(a => ({")])
_E06 = ('E06 Vergleich: eine eigene Regel für „sofort" — eine andere Uhrzeit für „allein" zählt mit', ER,
        [("  const sofort = sofortEntfallend([...akte], [...erklaert])",
          "  const sofort = akte.filter(b => b.art === 'allein' && !erklaert.some(e => e.wochentag === b.wochentag && e.art === 'allein' && e.um === b.um)).map(b => b.wochentag)")])
_E07 = ('E07 Satz: die Tage stehen in der Reihenfolge, in der sie ankommen', ER,
        [("  const namen = [...tage].sort((a, b) => a - b).map(w => WOCHENTAG_NAMEN[w - 1] ?? `Tag ${w}`)", "  const namen = [...tage].map(w => WOCHENTAG_NAMEN[w - 1] ?? `Tag ${w}`)")])
_E08 = ('E08 Bestätigung: nennt nie, was sofort entfallen ist', ER,
        [("  return sofort.length > 0\n    ? `Ihre Erklärung ist eingereicht. Schon jetzt gilt:", "  return sofort.length > 99\n    ? `Ihre Erklärung ist eingereicht. Schon jetzt gilt:")])
_E09 = ('E09 Bestätigung: nimmt als Tag, was keine 1 bis 7 ist', ER,
        [("    ? antwort.sofortEntfallen.filter((w): w is number => typeof w === 'number' && Number.isInteger(w) && w >= 1 && w <= 7)",
          "    ? antwort.sofortEntfallen.filter((w): w is number => typeof w === 'number')")])
_E10 = ('E10 Bestätigung: „ist damit ersetzt" steht auch da, wenn nichts wartete', ER,
        [("  const ersetzt = typeof antwort.ersetzt === 'number' && antwort.ersetzt > 0", "  const ersetzt = antwort.ersetzt !== undefined")])

# ── Die Seite ─────────────────────────────────────────────────────────────
_E11 = ('E11 Seite: schreibt den Satz vor der Unterschrift selbst, statt ihn aus `heimwegWortlaut` zu nehmen', EH,
        [("{p.ok ? heimwegWortlaut(vorname, p.woche) : ''}", "{p.ok ? `Ich erkläre für ${vorname}: ${heimwegwocheInWorten(p.woche)}` : ''}")])
_E12 = ('E12 Seite: ein neu angehakter Tag heißt zuerst „geht allein"', EH,
        [("const LEER: Eingabe = { an: false, um: '15:00', art: 'abholung', hinweis: '' }", "const LEER: Eingabe = { an: false, um: '15:00', art: 'allein', hinweis: '' }")])
_E13 = ('E13 Seite: „Woche ändern" lässt Namen und Kennwort stehen', EH,
        [("onClick={() => { setSchritt(1); setName(''); setPasswort(''); setFehler('') }}", "onClick={() => { setSchritt(1); setFehler('') }}")])
_E14 = ('E14 Seite: das Formular füllt sich bei JEDEM Nachladen neu', EH,
        [("  }, [kindId])\n", "  }, [kindId, stand])\n")])
_E15 = ('E15 Seite: ein falsches Kennwort bleibt im Feld stehen', EH,
        [("if (r.status === 401) setPasswort('')", "if (r.status === 499) setPasswort('')")])
_E16 = ('E16 Seite: die Bestätigung kommt aus der ANKÜNDIGUNG des Formulars, nicht aus der Antwort', EH,
        [("if (r.ok) { await onFertig(eingereichtInWorten(vorname, r.body)); return }",
          "if (r.ok) { await onFertig(eingereichtInWorten(vorname, { sofortEntfallen: sofort, ersetzt: offen ? 1 : 0 })); return }")])
_E17 = ('E17 Seite: fragt vor dem Absenden nicht, ob der Browser „kein Netz" meldet', EH,
        [("    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setFehler(KEIN_NETZ); return }\n", "")])
_E18 = ('E18 Seite: kommt keine Antwort, steht da „NICHT eingereicht"', EH,
        [("      r.status === 503 && r.body.error === 'offline'\n        ? KEIN_NETZ\n        : r.status === 0",
          "      (r.status === 503 && r.body.error === 'offline') || r.status === 0\n        ? KEIN_NETZ\n        : r.status === -1")])
_E19 = ('E19 Seite: einreichen geht auch ohne einen Namen, den die Einrichtung führt', EH,
        [(_GESPERRT, 'disabled={sendet || !p.ok || !name.trim() || !passwort}')])
_E20 = ('E20 Seite: „Erklärung zurückziehen" steht auch an der Erklärung des anderen Zugangs', EH,
        [("          {offen.vonMir\n            ? (", "          {true\n            ? (")])
_E21 = ('E21 Kinderseite: ein misslungenes Nachladen räumt das offene Formular ab', MK,
        [("    if (!r.ok && formOffen.current) { setLaedt(false); return }\n", "")])
_E22 = ('E22 Kinderseite: das Schließen setzt den Zeiger nicht sofort zurück', MK,
        [("const erklaerungZu = () => { formOffen.current = false; setErklaerenFuer(null) }", "const erklaerungZu = () => { setErklaerenFuer(null) }")])
_E23 = ('E23 Kinderseite: fehlt nur die zweite Antwort, verliert das offene Formular sein Kind', MK,
        [("      else if (!formOffen.current) setHeimwege(null)\n", "      else setHeimwege(null)\n")])

_E24 = ('E24 Kinderseite: „offen" heißt wieder „jemand hat es geöffnet" — auch wenn das Formular sein Kind verloren hat', MK,
        # §368 Die Zeile hat ein zweites Glied bekommen (das Fenster der Einwilligung); das Muster ist nachgezogen.
        [("  formOffen.current = erklaerenStand !== null || einwilligenStand !== null\n",
          "  formOffen.current = erklaerenFuer !== null || einwilligenStand !== null\n")])
_E25 = ('E25 Kinderseite: verliert das Formular sein Kind, bleibt das Öffnen gesetzt (es ginge von selbst wieder auf)', MK,
        [("    if (erklaerenFuer !== null && erklaerenStand === null) setErklaerenFuer(null)\n", "")])

# ── Nur im Browser zu sehen ───────────────────────────────────────────────
_E31 = ('E31 Abschnitt: steht bei einem Kind ohne Heimweg und ohne Erklärung nicht da (wie vor §361)', EH,
        [("  const { offen, verlauf } = stand\n", "  const { offen, verlauf } = stand\n  if (stand.heimweg.length === 0 && !offen && verlauf.length === 0) return null\n")])
_E32 = ('E32 Abschnitt: unter „was gilt" steht die ERKLÄRTE Woche, sobald eine wartet', EH,
        [('        ? <Wochenliste woche={stand.heimweg} marke="heimweg-gilt" />', '        ? <Wochenliste woche={offen?.woche ?? stand.heimweg} marke="heimweg-gilt" />')])
_E33 = ('E33 Abschnitt: im Kasten fehlt, was schon jetzt gilt', EH,
        [('          {offen.sofortEntfallen.length > 0 && (\n            <p className="text-sm text-amber-900" data-eltern="erklaerung-sofort">',
          '          {false && (\n            <p className="text-sm text-amber-900" data-eltern="erklaerung-sofort">')])
_E34 = ('E34 Abschnitt: bei der Ablehnung fehlt der Satz der Einrichtung', EH,
        [('{letzte.grund && <p className="text-sm text-red-800" data-eltern="erklaerung-grund">', '{false && <p className="text-sm text-red-800" data-eltern="erklaerung-grund">')])
_E35 = ('E35 Abschnitt: auch die Erklärung des anderen Zugangs heißt „Ihre Erklärung"', EH,
        [("  e.vonMir ? 'Ihre Erklärung' : e.name ? `Die Erklärung von ${e.name}` : 'Die Erklärung eines anderen Zugangs'",
          "  e.id ? 'Ihre Erklärung' : e.name ? `Die Erklärung von ${e.name}` : 'Die Erklärung eines anderen Zugangs'")])
_E36 = ('E36 Formular: vor der Unterschrift fehlt der Satz „Gilt sofort …"', EH,
        [('          {sofort.length > 0 && (\n            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5" data-eltern="erklaerung-sofort-hinweis">',
          '          {false && (\n            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5" data-eltern="erklaerung-sofort-hinweis">')])
_E37 = ('E37 Formular: im Vergleich fehlt die Marke „„allein" entfällt sofort"', EH,
        [("                      {a.sofort && (\n", "                      {false && (\n")])
_E38 = ('E38 Kinderseite: solange das Formular offen ist, bekommt es den neuen Stand der Akte nicht', MK,
        [("      if (h.ok && Array.isArray(h.body.kinder)) setHeimwege(h.body.kinder as HeimwegFuerEltern[])",
          "      if (h.ok && Array.isArray(h.body.kinder) && !formOffen.current) setHeimwege(h.body.kinder as HeimwegFuerEltern[])")])
_E39 = ('E39 Formular: im ersten Schritt fehlt, dass die wartende Erklärung ersetzt wird', EH,
        [('          {ersetzt}\n          <p className="text-xs text-gray-500" data-eltern="erklaerung-ausgang"', '          <p className="text-xs text-gray-500" data-eltern="erklaerung-ausgang"')])
_E41 = ('E41 Formular: „Weiter zur Unterschrift" geht auch mit einer Woche, die der Server abwiese', EH,
        [("disabled={!p.ok} onClick={() => { setFehler(''); setSchritt(2) }}", "disabled={false} onClick={() => { setFehler(''); setSchritt(2) }}")])
_E42 = ('E42 Formular: „Erklärung einreichen" ist ohne Namen und Kennwort nicht gesperrt', EH,
        [(_GESPERRT, 'disabled={sendet || !p.ok || !stand.meinName}')])
_E43 = ('E43 Kinderseite: nach dem Zurückziehen fehlt, dass das Entfallene entfallen bleibt', MK,
        [("            + (e.sofortEntfallen.length > 0 ? ' Was mit dem Einreichen schon entfallen ist, bleibt entfallen.' : ''))} />",
          "            + (e.sofortEntfallen.length > 99 ? ' Was mit dem Einreichen schon entfallen ist, bleibt entfallen.' : ''))} />")])
_E44 = ('E44 Abschnitt: „kommt mit dem Zurückziehen nicht zurück" steht auch da, wo nichts entfallen ist', EH,
        [('                {offen.sofortEntfallen.length > 0 && (\n                  <p className="text-xs text-amber-900" data-eltern="zurueckziehen-hinweis">',
          '                {true && (\n                  <p className="text-xs text-amber-900" data-eltern="zurueckziehen-hinweis">')])
_E45 = ('E45 Formular: das Namensfeld hat wieder 14 Pixel Schrift', EH,
        [('                  className="!text-base" hint={`So, wie die Einrichtung ihn führt: ${stand.meinName}`}', '                  hint={`So, wie die Einrichtung ihn führt: ${stand.meinName}`}')])
_E49 = ('E49 Abschnitt: die Zeile „zuletzt" steht auch da, während etwas wartet', EH,
        [("  const letzte = offen ? null : verlauf[0] ?? null", "  const letzte = verlauf[0] ?? null")])

ELM = [
  _E01,  # soll: wartet die Erklärung des ANDEREN Zugangs: von der Akte
  _E02,  # soll: lässt sich die eigene nicht lesen, geht es von der Akte aus
  _E03,  # soll: eine Art, die es nicht gibt, heißt im Formular „wird abgeholt"
  _E04,  # soll: nennt nur die Tage, an denen sich etwas ändert (dort entfällt der Mittwoch „wird abgeholt" — ohne „sofort")
  _E05,  # soll: nennt nur die Tage, an denen sich etwas ändert
  _E06,  # soll: eine andere Uhrzeit für „allein" gilt NICHT sofort
  _E07,  # soll: was sofort gilt, in einem Satz — ein Tag, zwei, drei; in der Reihenfolge der Woche
  _E08,  # soll: die Bestätigung nennt, was die ANTWORT des Servers als sofort entfallen meldet
  _E09,  # soll: aus einer Antwort, die sich nicht lesen lässt, wird kein Tag
  _E10,  # soll: die Bestätigung ohne etwas, das sofort gilt
  _E11,  # soll: der Satz vor der Unterschrift und die Prüfung der Woche kommen aus denselben Funktionen wie beim Server
  _E12,  # soll: ein neuer Tag heißt zuerst „wird abgeholt"
  _E13,  # soll: in Schritt zwei gibt es kein Feld der Woche — und „Woche ändern" leert Namen und Kennwort
  _E14,  # soll: gefüllt wird beim ÖFFNEN, nicht bei jedem Nachladen
  _E15,  # soll: ein falsches Kennwort bleibt nicht im Feld; die Bestätigung kommt aus der Antwort des Servers
  _E16,  # soll: ein falsches Kennwort bleibt nicht im Feld; die Bestätigung kommt aus der Antwort des Servers
  _E17,  # soll: „NICHT eingereicht" steht nur da, wo es feststeht
  _E18,  # soll: „NICHT eingereicht" steht nur da, wo es feststeht
  _E19,  # soll: ohne einen Namen, den die Einrichtung führt, lässt sich nicht unterschreiben
  _E20,  # soll: zurückziehen lässt sich nur die EIGENE wartende Erklärung
  _E21,  # soll: ein misslungenes Nachladen räumt ein offenes Formular nicht ab
  _E22,  # soll: ein misslungenes Nachladen räumt ein offenes Formular nicht ab
  _E23,  # soll: ein misslungenes Nachladen räumt ein offenes Formular nicht ab
  _E24,  # soll: „offen" heißt: Das Formular STEHT da
  _E25,  # soll: „offen" heißt: Das Formular STEHT da
]

ELB = [
  _E31,  # soll: Die Mutter landet bei ihren fünf Kindern — und in JEDER Karte steht der Abschnitt
  _E34,  # soll: Paul: Die Ablehnung steht da, mit dem Satz der Einrichtung
  _E12,  # soll: Ein angehakter Tag heißt zuerst „wird abgeholt", 15:00
  _E41,  # soll: Ohne Uhrzeit: „Dienstag: Die Uhrzeit fehlt oder ist keine gültige Zeit." — und „Weiter zur Unterschrift" ist gesperrt
  _E11,  # soll: Schritt zwei „Unterschreiben": Der Satz steht da, Wort für Wort
  _E42,  # soll: Ohne Namen und Kennwort ist „Erklärung einreichen" gesperrt — ein Klick darauf schickt nichts
  _E45,  # soll: Schritt zwei steht am Telefon ganz im Fenster; Namen- und Kennwortfeld haben 16 Pixel Schrift
  _E15,  # soll: Mit einem falschen Kennwort: abgewiesen — das Kennwortfeld ist danach LEER
  _E37,  # soll: Der Vergleich nennt alle drei Tage — und nur am Montag steht
  _E36,  # soll: Darunter steht es noch einmal als Satz: „Gilt sofort: Am Montag geht Mia nicht mehr allein."
  _E13,  # soll: Wieder in Schritt zwei steht ein ANDERER Satz (Freitag 12:30) — und Name und Kennwort sind leer
  _E08,  # soll: Eingereicht — die Bestätigung nennt, was schon jetzt gilt
  _E32,  # soll: Mias Karte: oben nur noch der Mittwoch
  _E33,  # soll: Mias Karte: oben nur noch der Mittwoch; im Kasten die erklärte Woche und „Schon jetzt gilt
  _E44,  # soll: Unter „Erklärung zurückziehen" steht, dass das nicht zurückkommt — bei Noah (nichts sofort entfallen) steht der Satz NICHT
  _E43,  # soll: Zurückgezogen, ohne Kennwort — und oben steht, dass das Entfallene entfallen bleibt
  _E39,  # soll: Das Formular ist mit der EIGENEN wartenden Erklärung gefüllt … und oben steht, dass sie ersetzt wird
  _E49,  # soll: Unter dem Knopf: „2 frühere Erklärungen"
  _E35,  # soll: Beim Vater: „Die Erklärung von … (der Name der Mutter) vom … wartet auf die Einrichtung."
  _E20,  # soll: Beim Vater: … mit dem Satz, dass nur zurückziehen kann, wer eingereicht hat, und OHNE den Knopf
  _E01,  # soll: Das Formular des Vaters ist mit der AKTE gefüllt (Dienstag „wird abgeholt"), nicht mit der Erklärung der Mutter
  _E14,  # soll: Zurück in der App lädt die Seite neu (die Anfrage geht hinaus) — der Donnerstag steht danach noch im Formular
  _E38,  # soll: Trägt die Einrichtung inzwischen den Montag „allein" ein, rechnet der Vergleich mit dem NEUEN Stand
  _E21,  # soll: Ohne Netz neu geladen: Das Formular steht noch da, mit dem Donnerstag
  _E17,  # soll: Einreichen ohne Netz: „Kein Netz — die Erklärung ist NICHT eingereicht. …"
  _E16,  # soll: Die Einrichtung trägt inzwischen den Montag „allein" ein — die Bestätigung nennt ihn
  _E18,  # soll: Kommt keine Antwort, steht NICHT da, es sei nichts eingereicht
]

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'elm': (['npx', 'vitest', 'run', 'src/lib/__tests__/kita-erklaerung.test.ts'], ELM, {}, 'modul'),
  'elb': (['node', '--env-file=.env', 'pruefungen/browser/kita-eltern-erklaerung.mjs'], ELB, _SOFORT, 'lauf'),
}
