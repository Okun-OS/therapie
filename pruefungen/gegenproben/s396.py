# -*- coding: utf-8 -*-
r"""§396 Die Gegenproben zur Seite „Erste Hilfe" in der Gruppenliste (das Formular im Blatt des Kindes, der Hinweis
an der Zeile, das Fenster „Verbandbuch") — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Tests oder Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen
Grund ist nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Sechs Runden:
  · `vsm` an der Regel und an den Wächtern über den Quelltext (`kita-vorfall.test.ts`) — VS001–VS010
  · `vsl` am Wächter der Pause (`kita-listenstand.test.ts`) — VS021
  · `vsg` an den Wächtern des Gruppengeräts (`kita-geraeteseite.test.ts`) — VS031, VS032
  · `vsa` an der Schnittstelle (`az-kita-vorfall.mjs`), endet am ersten roten Check — VS101–VS106; braucht den
    laufenden Server
  · `vsb` im Browser (`browser/kita-verbandbuch.mjs`), endet am ersten roten Check — VS201–VS227; braucht den
    laufenden Server
  · `vsz` im Browser im GANZEN Lauf — VS301: Dort zählt, dass der genannte Check UNTER den roten ist (die Checks am
    Ende eines Laufs können nie der erste rote sein). Von Hand nachzulesen.

WAS HIER NICHT STEHT, UND WARUM
  · „In der Liste steht, was geschah": Der Inhalt kann dort nicht stehen — für die Zeile des Kindes liest der
    Server ihn gar nicht (Wächter, VS008), und was er nicht liest, kann keine einzelne Änderung in die Antwort
    bringen. An der Schnittstelle fällt auf, wenn die Liste mehr nennt als dass, wann und ob offen (VS106).
  · „Ein doppelter Tipp auf ‚Festhalten' schickt zweimal": Die Prüfung tippt nicht doppelt; der Server macht aus
    demselben Vorfall ohnehin EINEN Eintrag (§394, VF104). Der Knopf ruht, solange die Liste ruht (VS021).
  · „Zwei Handlungen zugleich im Fenster": hängt am Augenblick; die Zeile hält der Wächter (VS010).
"""

VR = 'src/lib/kita/vorfall.ts'
VB = 'src/components/kita/Verbandbuch.tsx'
GL = 'src/components/kita/Gruppenliste.tsx'
KD = 'src/lib/kita/kinderdaten.ts'
LS = 'src/lib/kita/listenstand.ts'

_TESTS = 'src/lib/__tests__/'
_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}

# — die Regel —
_SICHTBAR = '  const sichtbar = eintraege.filter(e => fuerGruppeSichtbar({ ...e, zurueckgezogen: false }, heute))\n'
_VON_HEUTE = "  const vonHeute = sichtbar.filter(e => e.datum === heute).map(e => e.um).sort()\n"
_NICHTS = '  if (sichtbar.length === 0) return null\n'
_ZUSATZ = "${e.offen ? ' — Eltern noch nicht informiert' : ''}"

# — was der Server für die Liste liest —
_AUSWAHL = 'select: { kindId: true, datum: true, um: true, elternInformiertAm: true },'
_ZEILEN = '.map(v => ({ datum: v.datum, um: v.um, elternInformiert: v.elternInformiertAm !== null })),'
_OHNE_ZURUECK = '        unitId, kindId: { in: ids }, zurueckgezogenAm: null,\n'
_TAGE = '        datum: { gte: tagPlus(tag, -VORFALL.offenTage), lte: tag },\n'
_STAND = '  return einheitlich(JSON.parse(JSON.stringify(ohne)))\n'
_STAND_OHNE = "  return einheitlich(JSON.parse(JSON.stringify(ohne, (name, wert) => (name === 'ersteHilfe' ? undefined : wert))))\n"

# — das Formular —
_ARZT = 'const [arzt, setArzt] = useState<boolean | null>(null)'
_VORPRUEFEN = '    if (!p.ok) { setFehler({ feld: p.feld, text: p.text }); return }\n    setFehler(null)\n'
_ROT = "  const rot = (feld: string) => (fehler?.feld === feld ? ' border-red-400 bg-red-50' : '')\n"
_UEBERHOLT = '  useEffect(() => { setFehler(null) }, [um, ort, hergang, verletzung, ersteHilfe, ersthelfer, zeugen, arzt, elternInformiert])\n'
_DANACH = '    if (saetze.length > 0) setDanach(saetze)\n    else onFertig()\n'
_VERSTANDEN = '<Button className="w-full h-12" onClick={onFertig} data-kita="vorfall-verstanden">'

# — das Fenster —
_HOLEN = 'const r = await abruf(`/api/kita/vorfaelle?${frage}`, undefined, { vonSelbst })'
_OEFFNEN = '  const oeffnen = () => { setOffen(true); setMeldung(null); void laden() }\n'
_EINE_ZUR_ZEIT = '    if (arbeitet) return false\n'
_DANACH_LADEN = '    await laden()\n    onAenderung()\n    return gut\n'
_NACHTRAG_PRUEFEN = "    const p = nachtragPruefen(nachtrag[e.id] ?? '')\n    if (!p.ok) { setMeldung({ id: e.id, text: p.text }); return }\n"
_GRUND_PRUEFEN = '    const p = rueckzugPruefen(grund)\n    if (!p.ok) { setMeldung({ id: e.id, text: p.text }); return }\n'
_BEGRUENDUNG = '{e.zurueckgezogen.grund && <span className="block mt-1">Begründung: &bdquo;{e.zurueckgezogen.grund}&ldquo;</span>}'
_KURZ = '  const unterzeile = heute === 0 && nochOffen === 0\n'
_LAUF = '  const lauf = useRef(0)\n\n  const laden = useCallback(async (vonSelbst = false) => {'
_SICHT = "    const sichtbar = () => { if (document.visibilityState === 'visible') void laden(true) }\n"
_SENDEN = "      const r = await abruf(pfad, {\n        method: 'POST', headers: { 'Content-Type': 'application/json' },"

_NEIN_VORGEWAEHLT = [(_ARZT, 'const [arzt, setArzt] = useState<boolean | null>(false)')]
_ZWEI_ZUGLEICH = [(_EINE_ZUR_ZEIT, '')]
_STAND_BLIND = [(_STAND, _STAND_OHNE)]

VSM = [
  # — was die Zeile des Kindes zeigt —
  ('VS001 Die Liste zeigt auch, was die Gruppe nicht mehr sieht', VR, [(_SICHTBAR, '  const sichtbar = eintraege\n')]),  # soll: GEGENPROBE: ein erledigter von gestern und ein offener von vor acht Tagen zeigen nichts
  ('VS002 Die Uhrzeit ist die des ERSTEN Eintrags von heute', VR, [('vonHeute[vonHeute.length - 1]', 'vonHeute[0]')]),  # soll: zwei von heute: die Uhrzeit des LETZTEN
  ('VS003 Offen ist es nur, wenn bei ALLEN die Eltern nichts wissen', VR, [('offen: sichtbar.some(e => !e.elternInformiert)', 'offen: sichtbar.every(e => !e.elternInformiert)')]),  # soll: zwei von heute: die Uhrzeit des LETZTEN
  ('VS004 Ein Eintrag von gestern steht mit seiner Uhrzeit da', VR, [(_VON_HEUTE, '  const vonHeute = sichtbar.map(e => e.um).sort()\n')]),  # soll: einer von gestern, bei dem die Eltern noch nicht informiert sind
  ('VS005 Ohne Eintrag steht am Kind „nichts offen" statt nichts', VR, [(_NICHTS, '  if (sichtbar.length === 0) return { um: null, offen: false }\n')]),  # soll: nichts, wenn nichts festgehalten ist
  ('VS006 Der Satz verschweigt, dass die Eltern es noch nicht wissen', VR, [(_ZUSATZ, '')]),  # soll: in Worten: heute mit Uhrzeit
  # — die Wächter —
  ('VS007 Die Gruppenliste holt das Verbandbuch selbst', GL,
   [('  const [liste, setListe] = useState<Liste | null>(null)\n', "  const [liste, setListe] = useState<Liste | null>(null)\n  useEffect(() => { void abruf('/api/kita/vorfaelle') }, [abruf])\n")]),  # soll: die Gruppenliste fragt nie selbst nach dem Verbandbuch
  ('VS008 Für die Zeile des Kindes liest der Server den Inhalt mit', KD, [(_AUSWAHL, _AUSWAHL[:-3] + ', inhaltVerschluesselt: true },')]),  # soll: der Zeile des Kindes gibt der Server nur Tag, Uhrzeit
  ('VS009 Beim Arzt ist im Formular „Nein" vorgewählt', VB, _NEIN_VORGEWAEHLT),  # soll: beim Arzt ist im Formular nichts vorgewählt
  ('VS010 Im Fenster laufen zwei Handlungen zugleich', VB, _ZWEI_ZUGLEICH),  # soll: im Fenster des Verbandbuchs läuft eine Handlung zur Zeit
]

VSL = [
  ('VS021 Das Formular im Blatt bekommt die Pause der Liste nicht', GL, [('ruht={arbeitet}', 'ruht={false}')]),  # soll: §396 und für das Formular „Erste Hilfe" im Blatt
]

VSG = [
  ('VS031 Das Fenster des Verbandbuchs ruft fetch selbst auf', VB, [(_SENDEN, _SENDEN.replace('await abruf(pfad, {', 'await fetch(pfad, {'))]),  # soll: Verbandbuch.tsx ruft fetch nicht selbst auf
  ('VS032 Zurück im Vordergrund lädt das Verbandbuch, als hätte jemand getippt', VB, [(_SICHT, _SICHT.replace('void laden(true)', 'void laden()'))]),  # soll: §396 das Verbandbuch ebenso
]

VSA = [
  ('VS101 Am Kind steht in der Liste nie etwas vom Verbandbuch', KD, [(_ZEILEN, '.filter(() => false)' + _ZEILEN)]),  # soll: Nach dem Festhalten stehen dort die Uhrzeit und „noch offen"
  ('VS102 Der Stand der Liste sieht das Verbandbuch nicht', LS, _STAND_BLIND),  # soll: Nach dem Festhalten stehen dort die Uhrzeit und „noch offen"
  ('VS103 Die Liste nennt die Kennungen der Einträge', KD,
   [(_AUSWAHL, 'select: { id: true, kindId: true, datum: true, um: true, elternInformiertAm: true },'),
    ('      ersteHilfe: ersteHilfeFuerListe(\n', '      ersteHilfeIds: vorfaelle.filter(v => v.kindId === kind.id).map(v => v.id),\n      ersteHilfe: ersteHilfeFuerListe(\n')]),  # soll: Vom Inhalt steht nichts in der Liste
  ('VS104 „Eltern informiert" kommt in der Liste nicht an', KD, [(_ZEILEN, _ZEILEN.replace('elternInformiert: v.elternInformiertAm !== null', 'elternInformiert: false'))]),  # soll: Sind die Eltern informiert, ist nichts mehr offen
  ('VS105 Für die Liste zählen auch zurückgezogene Einträge', KD, [(_OHNE_ZURUECK, '        unitId, kindId: { in: ids },\n')]),  # soll: Ist der Eintrag zurückgezogen, steht am Kind nichts mehr
  ('VS106 Die Liste liest nur den heutigen Tag', KD, [(_TAGE, '        datum: tag,\n')]),  # soll: Ein offener Eintrag von gestern steht ohne Uhrzeit da
]

VSB = [
  # — 1. vor dem ersten Eintrag —
  ('VS201 Das Verbandbuch wird geholt, sobald die Liste dasteht', VB, [(_LAUF, "  const lauf = useRef(0)\n  useEffect(() => { void abruf('/api/kita/vorfaelle') }, [abruf])\n\n  const laden = useCallback(async (vonSelbst = false) => {")]),  # soll: Die Liste selbst hat nicht nach dem Verbandbuch gefragt
  ('VS202 Das leere Verbandbuch sagt nichts', VB, [('              {stand.eintraege.length === 0 && (\n', '              {false && (\n')]),  # soll: Wer den Knopf antippt, öffnet das Verbandbuch (200)
  ('VS203 Das Fenster lädt beim Öffnen zweimal', VB, [(_OEFFNEN, _OEFFNEN.replace('void laden() }', 'void laden(); void laden() }'))]),  # soll: Dieses Öffnen steht im Zugriffsprotokoll — eine Zeile
  # — 2. festhalten —
  ('VS204 Die Uhrzeit ist im Formular nicht vorbelegt', VB, [('const [um, setUm] = useState(jetzt)', "const [um, setUm] = useState('')")]),  # soll: Die Uhrzeit ist vorbelegt — und beim Arzt ist NICHTS vorgewählt
  ('VS205 Beim Arzt ist „Nein" vorgewählt', VB, _NEIN_VORGEWAEHLT),  # soll: Die Uhrzeit ist vorbelegt — und beim Arzt ist NICHTS vorgewählt
  ('VS206 Das Formular schickt ungeprüft ab', VB, [(_VORPRUEFEN, '')]),  # soll: Leer abgeschickt: Der Fehler steht da
  ('VS207 Der Fehler steht nicht am Feld', VB, [(_ROT, "  const rot = (feld: string) => (feld === '' ? ' border-red-400 bg-red-50' : '')\n")]),  # soll: Leer abgeschickt: Der Fehler steht da
  ('VS208 Die Meldung bleibt stehen, nachdem die Eingabe geändert ist', VB, [(_UEBERHOLT, '')]),  # soll: „Nein" angetippt: Der Knopf ist gewählt
  ('VS209 Die Knöpfe „Ja" und „Nein" sind zu niedrig für einen Finger', VB, [('className={`min-h-[44px] rounded-xl border text-sm font-semibold ${arzt === wert', 'className={`h-[30px] rounded-xl border text-sm font-semibold ${arzt === wert')]),  # soll: Das Formular passt in die Breite des Telefons
  ('VS210 Das Formular schickt mehr ab, als darin steht', VB, [('      kindId: kind.id, um, ort, hergang, verletzung, ersteHilfe, ersthelfer,\n', '      kindId: kind.id, tag, um, ort, hergang, verletzung, ersteHilfe, ersthelfer,\n')]),  # soll: „Festhalten": Der Eintrag entsteht (201)
  ('VS211 Nach dem Festhalten bleibt das Formular stehen', VB, [(_DANACH, '    if (saetze.length > 0) setDanach(saetze)\n')]),  # soll: Das Formular ist zu, und in der Datenbank steht EIN Eintrag
  ('VS212 An der Zeile des Kindes steht kein Hinweis', GL, [('        {kind.ersteHilfe && (\n', '        {false && kind.ersteHilfe && (\n')]),  # soll: An Annis Zeile steht jetzt, DASS heute Erste Hilfe geleistet wurde
  ('VS213 Auf dem Knopf steht immer, dass nichts festgehalten ist', VB, [(_KURZ, '  const unterzeile = heute >= 0\n')]),  # soll: Auf dem Knopf steht: bei einem Kind, bei einem noch offen
  ('VS214 Die Erinnerung an die Unfallanzeige wird übergangen', VB, [(_DANACH, '    onFertig()\n')]),  # soll: War ein Arzt nötig, bleibt nach dem Festhalten die Erinnerung
  ('VS215 „Verstanden" schließt das Blatt nicht', VB, [(_VERSTANDEN, _VERSTANDEN.replace('onClick={onFertig}', 'onClick={() => undefined}'))]),  # soll: „Verstanden" schließt das Blatt
  # — 3. das Fenster —
  ('VS216 Im Verbandbuch fehlt, was geschah', VB, [("['Wo', e.inhalt.ort], ['Was geschah', e.inhalt.hergang], ['Verletzung', e.inhalt.verletzung],", "['Wo', e.inhalt.ort], ['Verletzung', e.inhalt.verletzung],")]),  # soll: Das Verbandbuch zeigt beide Einträge mit ihrem Inhalt
  ('VS217 Ein leerer Nachtrag wird nicht abgefangen', VB, [(_NACHTRAG_PRUEFEN, "    const p = nachtragPruefen(nachtrag[e.id] ?? '')\n")]),  # soll: Ein leerer Nachtrag wird am Eintrag abgewiesen
  ('VS218 Nach dem Nachtragen bleibt der Text im Feld', VB, [("setNachtrag(n => ({ ...n, [e.id]: '' }))", 'setNachtrag(n => ({ ...n }))')]),  # soll: Ein Nachtrag wird gespeichert (201) und steht danach unter dem Eintrag
  ('VS219 Nach einer Handlung lädt das Fenster nicht neu', VB, [(_DANACH_LADEN, '    onAenderung()\n    return gut\n')]),  # soll: Ein Nachtrag wird gespeichert (201) und steht danach unter dem Eintrag
  ('VS220 Der Knopf „Die Eltern sind informiert" bleibt stehen', VB, [('                      {e.elternInformiert ? (\n', '                      {e.elternInformiert && false ? (\n')]),  # soll: „Die Eltern sind informiert" wird festgehalten (201)
  ('VS221 Zurückziehen geht ohne Begründung hinaus', VB, [(_GRUND_PRUEFEN, '    const p = rueckzugPruefen(grund)\n')]),  # soll: Zurückziehen ohne Begründung wird am Eintrag abgewiesen
  ('VS222 Am zurückgezogenen Eintrag steht die Begründung nicht', VB, [(_BEGRUENDUNG, '{null}')]),  # soll: Mit Begründung wird der Eintrag zurückgezogen (200)
  ('VS223 Am zurückgezogenen Eintrag bleiben die Knöpfe', VB, [('                  {!e.zurueckgezogen && (\n                    <>', '                  {(!e.zurueckgezogen || true) && (\n                    <>')]),  # soll: Mit Begründung wird der Eintrag zurückgezogen (200)
  ('VS224 Nach einer Handlung im Verbandbuch lädt die Liste nicht neu', VB, [(_DANACH_LADEN, '    await laden()\n    return gut\n')]),  # soll: In der Liste stimmt es danach
  # — 4. am Tablet —
  ('VS225 Das Verbandbuch fragt am Gerät vorbei', VB, [(_HOLEN, 'const r = await fetch(`/api/kita/vorfaelle?${frage}`)')]),  # soll: Am Tablet geht das Verbandbuch auf (200, über das Gerät)
  ('VS226 Jeder sieht den Knopf zum Zurückziehen', VB, [('{e.zurueckziehbar && (zurueck === e.id ? (', '{(e.zurueckziehbar || true) && (zurueck === e.id ? (')]),  # soll: Die Kollegin kann Annis Eintrag NICHT zurückziehen
  ('VS227 Der Stand der Liste sieht das Verbandbuch nicht', LS, _STAND_BLIND),  # soll: Eine halbe Minute später steht es auch dort
]

VSZ = [
  ('VS301 Das Fenster lädt beim Öffnen zweimal', VB, [(_OEFFNEN, _OEFFNEN.replace('void laden() }', 'void laden(); void laden() }'))]),  # soll: Das Telefon hat das Verbandbuch genau fünfmal geholt
]

RUNDEN = {
  'vsm': (['npx', 'vitest', 'run', _TESTS + 'kita-vorfall.test.ts'], VSM, {}, 'modul'),
  'vsl': (['npx', 'vitest', 'run', _TESTS + 'kita-listenstand.test.ts'], VSL, {}, 'modul'),
  'vsg': (['npx', 'vitest', 'run', _TESTS + 'kita-geraeteseite.test.ts'], VSG, {}, 'modul'),
  'vsa': (['node', '--env-file=.env', 'pruefungen/az-kita-vorfall.mjs'], VSA, _SOFORT, 'lauf'),
  'vsb': (['node', '--env-file=.env', 'pruefungen/browser/kita-verbandbuch.mjs'], VSB, _SOFORT, 'lauf'),
  'vsz': (['node', '--env-file=.env', 'pruefungen/browser/kita-verbandbuch.mjs'], VSZ, {}, 'lauf'),
}
