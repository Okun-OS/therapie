# -*- coding: utf-8 -*-
r"""§383 Die Gegenproben zur Seite des Gruppengeräts (`/geraet`) — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Tests oder Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen
Grund ist nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Fünf Runden:
  · `gsm` an den Regeln der Seite und den Wächtern über ihren Quelltext (`kita-geraeteseite.test.ts`) — X001–X095
  · `ggw` am achten Weg des Geräts (`kita-gruppengeraet.test.ts`) — X096, X097
  · `aul` an der Schnittstelle: das Lebenszeichen und die Uhrzeit des Servers (`au-kita-gruppengeraet.mjs`) —
    X101–X109; braucht den laufenden Server
  · `ggb` im Browser (`browser/kita-gruppengeraet.mjs`), endet am ersten roten Check — X201–X262
  · `ggz` im Browser, der GANZE Lauf — X301–X303 (siehe unten)

WAS MAN BEIM LESEN WISSEN MUSS
  · Was doppelt gesichert ist, zeigt sich im Browser erst, wenn BEIDE Sicherungen fehlen. Dafür stehen in `ggb`
    drei Gegenproben mit ZWEI Eingriffen (X220, X224, X251 — der Hinweis steht an jeder).
  · Drei Checks am Ende der Browser-Prüfung fassen zusammen, was über den ganzen Lauf galt (jede Anfrage trug den
    Kopf des Geräts; „still" ging keine Buchung hinaus; kein Weg war dem Gerät verwehrt). Sie können nie als ERSTE
    rot werden — was sie verletzt, fällt vorher an einem anderen Check auf. Für sie gibt es die Runde `ggz` ohne
    „endet am ersten roten Check": Dort gilt eine Gegenprobe als gefunden, wenn der genannte Check UNTER den roten
    ist. Das vergleicht kein Werkzeug; es steht im Protokoll der Runde und ist von Hand nachzulesen.

WAS HIER NICHT STEHT, UND WARUM
  · Dass eine Antwort nicht mehr gilt, wenn inzwischen getippt wurde (`folge`), und dass eine alte Auskunft die
    Frist nicht zurückstellt: Den Augenblick kann am laufenden Programm niemand herstellen. Es gibt nur die
    Wächter am Quelltext (X081–X087).
  · Dass das Lebenszeichen einem in DIESEM Augenblick gesperrten Gerät 423 sagt (X074): ebenso nur der Wächter.
  · Ein echtes Tablet: ob der Bildschirmschoner `visibilitychange` auslöst, wie die Bildschirmtastatur das
    Ziffernfeld verdeckt, was ein Kiosk-Browser beim Neuladen tut. Das kann nur jemand mit einem Gerät sehen.
"""

GS = 'src/lib/kita/geraeteseite.ts'
SE = 'src/components/kita/Gruppengeraet.tsx'
GL = 'src/components/kita/Gruppenliste.tsx'
GE = 'src/components/kita/Gruppeneinwilligungen.tsx'
LZ = 'src/app/api/kita/gruppe/lebenszeichen/route.ts'
SW = 'public/sw.js'
PG = 'src/app/geraet/page.tsx'
GR = 'src/lib/kita/geraet.ts'
ST = 'src/app/api/geraet/route.ts'

_TESTS = 'src/lib/__tests__/'
_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}

_ACHTER = "  { methode: 'POST', pfad: '/api/kita/gruppe/lebenszeichen', wozu: 'melden, dass noch jemand am Gerät ist' },\n"
_STILL = 'const still = stilleAnfrage(!!art?.vonSelbst, getippt.current)'
_SPERREN_FRAGT = "    schliesst.current++\n    try {\n      await frage('/api/geraet/sperren', { method: 'POST' })\n"
_ZEICHEN = "await abruf('/api/kita/gruppe/lebenszeichen', { method: 'POST' })"
_LISTE_LAEDT = 'const r = await abruf(`/api/kita/gruppe?${frage}`, undefined, { vonSelbst })'

# ── gsm: die Regeln und die Wächter ─────────────────────────────────────────────────────────────────────────────
GSM = [
  # Der Kopf, das Feld für den Code
  ('X001 der Kopf verwechselt „1" und „still"', GS, [("still ? GERAET_STILL : '1'", "still ? '1' : GERAET_STILL")]),  # soll: heißt x-kita-geraet
  ('X002 das Feld schreibt nicht groß', GS, [('const gross = eingabe.toUpperCase()', 'const gross = eingabe')]),  # soll: schreibt groß und setzt
  ('X003 der Strich kommt ein Zeichen zu spät', GS, [('roh.length > 4 ? ', 'roh.length > 5 ? ')]),  # soll: schreibt groß und setzt
  ('X004 das Feld lässt jedes Zeichen hinein', GS, [('if (CODE_ZEICHEN.indexOf(gross.charAt(i)) >= 0) roh += gross.charAt(i)', 'roh += gross.charAt(i)')]),  # soll: lässt weg, was in keinem Code vorkommt
  ('X005 das Feld hört nach acht Zeichen nicht auf', GS, [('i < gross.length && roh.length < CODE_LAENGE', 'i < gross.length')]),  # soll: hört nach acht Zeichen auf
  ('X006 abschicken lässt sich, was nur lang genug ist', GS, [('codeLesen(feld) !== null', 'feld.length >= 8')]),  # soll: erst der ganze Code
  # Die Auskunft des Geräts
  ('X007 401 heißt nicht mehr „koppeln"', GS, [("if (status === 401) return { art: 'koppeln' }", "if (status === 403) return { art: 'koppeln' }")]),  # soll: 401: das Tablet ist kein Gerät — koppeln
  ('X008 offen ist, was irgendwie „entsperrt" sagt', GS, [('(rumpf as { entsperrt?: unknown }).entsperrt === true', '!!(rumpf as { entsperrt?: unknown }).entsperrt')]),  # soll: ohne ein ausdrückliches
  ('X009 jede Störung gilt als vorübergehend ab 400', GS, [('voruebergehend: status >= 500,', 'voruebergehend: status >= 400,')]),  # soll: vorübergehend ist eine Störung ab 500
  ('X010 der eigene Satz der Störung ist ein anderer', GS, [("'Das Gruppengerät konnte nicht geladen werden.'", "'Fehler'")]),  # soll: alles andere ist eine Störung
  # Die Seite macht nie von selbst auf
  ('X011 die erste Auskunft öffnet auch ein gesperrtes Gerät', GS, [("if (!serverOffen) return 'zu'", "if (!serverOffen && !seite.ersteAuskunft) return 'zu'")]),  # soll: nennt der Server das Gerät gesperrt
  ('X012 jede Auskunft „offen" öffnet', GS, [("return seite.ersteAuskunft ? 'auf' : 'zu'", "return 'auf'")]),  # soll: jede spätere Auskunft
  ('X013 auch die erste Auskunft öffnet nicht', GS, [("return seite.ersteAuskunft ? 'auf' : 'zu'", "return 'zu'")]),  # soll: die erste Auskunft nach dem Laden öffnet
  ('X014 der Merker gilt bei der ersten Auskunft nicht', GS, [("if (seite.zuGemerkt) return 'zu-und-nachholen'", "if (seite.zuGemerkt && !seite.ersteAuskunft) return 'zu-und-nachholen'")]),  # soll: wurde hier seit der letzten PIN gesperrt
  ('X015 ein Fenster, das die Liste zeigt, sieht den Merker nicht', GS, [("  if (seite.zuGemerkt) return 'zu-und-nachholen'\n  if (seite.zeigtListe) return 'bleibt-auf'", "  if (seite.zeigtListe) return 'bleibt-auf'\n  if (seite.zuGemerkt) return 'zu-und-nachholen'")]),  # soll: das gilt auch für ein zweites Fenster
  ('X016 die Liste bleibt nur bei der ersten Auskunft stehen', GS, [("if (seite.zeigtListe) return 'bleibt-auf'", "if (seite.zeigtListe && seite.ersteAuskunft) return 'bleibt-auf'")]),  # soll: steht die Liste schon da
  # Still
  ('X017 vor der ersten Berührung geht nichts still hinaus', GS, [('return vonSelbst || !getipptSeitOeffnen', 'return vonSelbst')]),  # soll: still ist auch, was hinausgeht
  ('X018 was die Liste von selbst lädt, ist nach einer Berührung nicht mehr still', GS, [('return vonSelbst || !getipptSeitOeffnen', 'return !getipptSeitOeffnen')]),  # soll: hat jemand getippt, ist nur noch still
  # Die Antwort an die Liste
  ('X019 jede 423 heißt „gesperrt"', GS, [('if (status === 423 && code === GERAET_CODES.gesperrt) return', 'if (status === 423) return')]),  # soll: dieselben Zahlen mit einer anderen Kennung
  ('X020 die Kennung „unbekannt" gilt bei jeder Zahl', GS, [('if (status === 401 && code === GERAET_CODES.unbekannt) return', 'if (code === GERAET_CODES.unbekannt) return')]),  # soll: die Kennung mit einer anderen Zahl
  ('X021 423 mit der Kennung sagt der Seite nichts', GS, [("if (status === 423 && code === GERAET_CODES.gesperrt) return 'gesperrt'", "if (status === 423 && code === GERAET_CODES.gesperrt) return 'weiter'")]),  # soll: 423 mit der Kennung des Geräts
  # Die Frist
  ('X022 der Rest kann negativ sein', GS, [('return Math.max(0, bis - jetzt)', 'return bis - jetzt')]),  # soll: ist die Zeit schon um
  ('X023 „entsperrtBis" geht vor „bis"', GS, [("const ende = typeof r.bis === 'string' ? r.bis : typeof r.entsperrtBis === 'string' ? r.entsperrtBis : null", "const ende = typeof r.entsperrtBis === 'string' ? r.entsperrtBis : typeof r.bis === 'string' ? r.bis : null")]),  # soll: geht vor
  ('X024 ohne die Uhrzeit des Servers rechnet die Seite mit der des Tablets', GS, [("if (!ende || typeof r.jetzt !== 'string') return null", 'if (!ende) return null'), ('const jetzt = Date.parse(r.jetzt)', "const jetzt = typeof r.jetzt === 'string' ? Date.parse(r.jetzt) : Date.now()")]),  # soll: ohne die Uhrzeit des Servers gibt es keinen Rest
  ('X025 ein negativer Rest zieht die Frist vor die Frage', GS, [('gefragtUm + Math.max(0, restMs)', 'gefragtUm + restMs')]),  # soll: offen bleibt der Bildschirm von der FRAGE an
  ('X026 die Vorwarnung beginnt eine Minute vorher', GS, [('export const VORWARNUNG_MS = 30_000', 'export const VORWARNUNG_MS = 60_000')]),  # soll: die Vorwarnung beginnt 30 Sekunden
  ('X027 abgelaufen ist erst nach dem Ende', GS, [('abgelaufen: rest <= 0,', 'abgelaufen: rest < 0,')]),  # soll: die letzte Sekunde steht da
  ('X028 die Sekunden runden ab', GS, [('sekunden: Math.max(0, Math.ceil(rest / 1000)),', 'sekunden: Math.max(0, Math.floor(rest / 1000)),')]),  # soll: die letzte Sekunde steht da
  ('X029 gewarnt wird auch nach dem Ende', GS, [('warnen: rest > 0 && rest <= VORWARNUNG_MS,', 'warnen: rest <= VORWARNUNG_MS,')]),  # soll: die letzte Sekunde steht da
  # Das Lebenszeichen
  ('X030 ein Lebenszeichen alle zehn Sekunden', GS, [('export const LEBENSZEICHEN_ABSTAND_MS = 30_000', 'export const LEBENSZEICHEN_ABSTAND_MS = 10_000')]),  # soll: höchstens alle 30 Sekunden
  ('X031 ein Lebenszeichen auch ohne neue Berührung', GS, [('if (z.beruehrtUm <= z.verlaengertUm) return false', 'if (z.beruehrtUm < z.verlaengertUm) return false')]),  # soll: ohne eine Berührung seit der letzten Verlängerung keines
  ('X032 ein vergeblicher Versuch zählt nicht für den Abstand', GS, [('jetzt - Math.max(z.verlaengertUm, z.versuchtUm) >=', 'jetzt - z.verlaengertUm >=')]),  # soll: ein vergeblicher Versuch zählt
  # Das Ziffernfeld
  ('X033 „zurück" nimmt die erste Ziffer weg', GS, [("if (taste === 'zurueck') return pin.slice(0, -1)", "if (taste === 'zurueck') return pin.slice(1)")]),  # soll: nimmt die letzte weg
  ('X034 das Feld nimmt eine siebte Ziffer', GS, [('&& pin.length < max) return pin + taste', '&& pin.length <= max) return pin + taste')]),  # soll: nach sechs Ziffern
  ('X035 das Feld nimmt mehrere Ziffern auf einmal', GS, [('if (/^[0-9]$/.test(taste) && pin.length < max)', 'if (/^[0-9]+$/.test(taste) && pin.length < max)')]),  # soll: was keine einzelne Ziffer ist
  ('X036 abschicken lässt sich auch eine zu lange PIN', GS, [('pin.length >= min && pin.length <= max', 'pin.length >= min')]),  # soll: eine PIN von vier bis sechs
  # Nach einem gescheiterten Entsperren
  ('X037 nach „PIN gelöscht" bleibt das Ziffernfeld', GS, [('if (r.code === GERAET_CODES.pinPause || r.code === GERAET_CODES.pinEntzogen) return', 'if (r.code === GERAET_CODES.pinPause) return')]),  # soll: die PIN ruht oder ist gelöscht
  ('X038 „falsch" ohne Zahl bleibt beim Ziffernfeld', GS, [("if (r.code === GERAET_CODES.pinFalsch && typeof r.uebrig !== 'number') return 'zurueck'", "if (r.code === GERAET_CODES.pinFalsch && typeof r.uebrig !== 'number') return 'nochmal'")]),  # soll: ohne eine Zahl übriger Versuche
  ('X039 401 beim Entsperren führt nicht zum Koppeln', GS, [("if (status === 401) return 'koppeln'", "if (status === 404) return 'koppeln'")]),  # soll: kein Gerät mehr
  # Der Hinweis
  ('X040 ein Fehlversuch heißt „1-mal"', GS, [("n === 1 ? 'einmal'", "n === 0 ? 'einmal'")]),  # soll: der ganze Satz bei einem Fehlversuch
  ('X041 ein halber Fehlversuch ist einer', GS, [("typeof zahl === 'number' && zahl >= 1 ? Math.floor(zahl) : 0", "typeof zahl === 'number' && zahl > 0 ? Math.ceil(zahl) : 0")]),  # soll: ohne Fehlversuch keiner
  # Wie oft die Seite nachsieht
  ('X042 gesperrt sieht die Seite alle zehn Minuten nach', GS, [('export const SPERRBILD_NACHSEHEN_MS = 60_000', 'export const SPERRBILD_NACHSEHEN_MS = 600_000')]),  # soll: gesperrt jede Minute
  ('X043 bei einer Störung alle zweieinhalb Minuten', GS, [('export const STOERUNG_NACHSEHEN_MS = 15_000', 'export const STOERUNG_NACHSEHEN_MS = 150_000')]),  # soll: gesperrt jede Minute

  # WÄCHTER: der Abruf
  ('X044 die Liste steht ohne den Abruf der Seite da', SE, [('<KitaAbrufContext.Provider value={abruf}>\n          <Gruppenliste />\n        </KitaAbrufContext.Provider>', '<Gruppenliste />')]),  # soll: eingebettet in ihren Abruf
  ('X045 die Liste fragt an der Seite vorbei', GL, [(_LISTE_LAEDT, 'const r = await fetch(`/api/kita/gruppe?${frage}`)')]),  # soll: Gruppenliste.tsx ruft fetch nicht selbst auf
  ('X046 die Einwilligungen fragen an der Seite vorbei', GE, [('const r = await abruf(', 'const r = await fetch(')]),  # soll: Gruppeneinwilligungen.tsx ruft fetch nicht selbst auf
  ('X047 das Lebenszeichen fragt am Kopf des Geräts vorbei', SE, [(_ZEICHEN, "await fetch('/api/kita/gruppe/lebenszeichen', { method: 'POST' })")]),  # soll: fetch an genau einer Stelle
  ('X048 der Kopf des Geräts wird nicht gesetzt', SE, [('    Object.keys(eigen).forEach(name => kopf.set(name, eigen[name]))\n', '')]),  # soll: fetch an genau einer Stelle
  # WÄCHTER: von selbst
  ('X049 die Liste lädt beim Aufwecken wie nach einem Tippen', GL, [('void laden(undefined, true)', 'void laden()')]),  # soll: zurück im Vordergrund lädt sie mit
  ('X050 die Einwilligungen laden beim Aufwecken wie nach einem Tippen', GE, [("if (document.visibilityState === 'visible') void laden(true)", "if (document.visibilityState === 'visible') void laden()")]),  # soll: die Einwilligungen ebenso
  ('X051 die Liste lädt jede Minute von selbst nach', GL, [("    document.addEventListener('visibilitychange', sichtbar)\n    return () => document.removeEventListener('visibilitychange', sichtbar)", "    document.addEventListener('visibilitychange', sichtbar)\n    setInterval(() => { void laden() }, 60000)\n    return () => document.removeEventListener('visibilitychange', sichtbar)")]),  # soll: lädt nach einer Uhr nach
  ('X052 die Seite schickt nichts still', SE, [(_STILL, 'const still = false')]),  # soll: und rechnet dafür keine Verlängerung
  ('X053 die Seite rechnet auch für stille Anfragen eine Verlängerung', SE, [('} else if (r.ok && !still) {', '} else if (r.ok) {')]),  # soll: und rechnet dafür keine Verlängerung
  ('X054 nach einem Neuladen gilt schon als getippt', SE, [('getippt.current = false', 'getippt.current = true')]),  # soll: nach einem Neuladen der Seite noch niemand
  ('X055 die Seite beginnt mit „getippt"', SE, [('const getippt = useRef(false)', 'const getippt = useRef(true)')]),  # soll: nach einem Neuladen der Seite noch niemand
  ('X056 nach einer PIN gilt nicht als getippt', SE, [('        getippt.current = true\n        offenBis.current = gesendetUm', '        offenBis.current = gesendetUm')]),  # soll: nach einem Neuladen der Seite noch niemand
  ('X057 ein ausgelöster Knopf zählt nicht als Berührung', SE, [("    window.addEventListener('click', beruehrt, true)\n", '')]),  # soll: als Berührung zählen
  ('X058 der Finger wird erst nach dem Knopf abgehört', SE, [("window.addEventListener('pointerdown', beruehrt, true)", "window.addEventListener('pointerdown', beruehrt)")]),  # soll: als Berührung zählen
  ('X059 die Auskunft über das Gerät fragt wie nach einem Tippen', SE, [("r = await frage('/api/geraet', {}, true)", "r = await frage('/api/geraet', {})")]),  # soll: fragt die Seite immer still
  # WÄCHTER: zwei Stellen öffnen
  ('X060 eine dritte Stelle öffnet die Liste', SE, [("    else zeige('gesperrt')\n", "    else zeige('offen')\n")]),  # soll: es gibt zwei
  ('X061 die Auskunft öffnet bei allem außer „zu"', SE, [("if (folgt === 'auf') {", "if (folgt !== 'zu') {")]),  # soll: nach einer Auskunft nur
  ('X062 die Auskunft fragt den Merker nicht', SE, [('ersteAuskunft, zuGemerkt: zuGemerkt(),', 'ersteAuskunft, zuGemerkt: false,')]),  # soll: nach einer Auskunft nur
  ('X063 die PIN öffnet bei jeder Antwort unter 500', SE, [("      setPin('')\n      if (r.ok) {", "      setPin('')\n      if (r.status < 500) {")]),  # soll: nach einer PIN nur
  ('X064 die PIN löscht den Merker nicht', SE, [('        zuMerken(false)\n', '')]),  # soll: nach einer PIN nur
  ('X065 der Merker wird nach dem Bildschirm gesetzt', SE, [("    zuMerken(true)\n    zeige('gesperrt')\n", "    zeige('gesperrt')\n    zuMerken(true)\n")]),  # soll: jedes Sperren setzt den Merker
  ('X066 „Fertig" fragt erst den Server und schließt dann', SE, [('    zu(selbst)\n' + _SPERREN_FRAGT, _SPERREN_FRAGT + '      zu(selbst)\n')]),  # soll: jedes Sperren setzt den Merker
  ('X067 im Speicher des Browsers steht eine Uhrzeit', SE, [("window.localStorage.setItem(ZU_MERKER, '1')", 'window.localStorage.setItem(ZU_MERKER, String(Date.now()))')]),  # soll: nichts als dieser Merker
  # WÄCHTER: die Liste hört vom Server
  ('X068 „gesperrt" an die Liste schließt erst nach der nächsten Auskunft', SE, [("if (lage === 'gesperrt') { zu(false); void standLesen() }", "if (lage === 'gesperrt') { void standLesen() }")]),  # soll: macht den Bildschirm zu
  ('X069 die Seite liest die Antwort der Liste selbst aus', SE, [('const d = await r.clone().json().catch(() => ({})) as { code?: unknown }', 'const d = await r.json().catch(() => ({})) as { code?: unknown }')]),  # soll: gelesen wird eine Abschrift
  # WÄCHTER: das Lebenszeichen am Server
  ('X070 das Lebenszeichen schreibt an die Zeile des Geräts', LZ, [('  const jetzt = new Date()\n', '  const jetzt = new Date()\n  await prisma.kitaGeraet.update({ where: { id: k.geraet.id }, data: { zuletztAm: jetzt } })\n')]),  # soll: es schreibt nichts
  ('X071 das Lebenszeichen liest die Gruppe des Geräts mit', LZ, [('select: { entsperrtBis: true },', 'select: { entsperrtBis: true, unitId: true },')]),  # soll: es liest nur die Frist
  ('X072 ohne Gerät meldet das Lebenszeichen „ok"', LZ, [('{ status: 400 }', '{ status: 200 }')]),  # soll: ohne Gerät gibt es nichts zu verlängern
  ('X073 eine abgelaufene Frist meldet das Lebenszeichen als „ok"', LZ, [('if (!zeile?.entsperrtBis || zeile.entsperrtBis.getTime() <= jetzt.getTime()) {', 'if (!zeile?.entsperrtBis) {')]),  # soll: sagt es das (423)
  ('X074 ein eben gesperrtes Gerät bekommt 200', LZ, [('code: GERAET_CODES.gesperrt }, { status: 423 })', 'code: GERAET_CODES.gesperrt }, { status: 200 })')]),  # soll: sagt es das (423)
  # WÄCHTER: der Dienst im Browser, die Adresse
  ('X075 der Dienst im Browser hebt die Gruppenliste auf', SW, [("    const OFFLINE_LESBAR = [\n      '/api/schedule-entries',", "    const OFFLINE_LESBAR = [\n      '/api/kita/gruppe',\n      '/api/schedule-entries',")]),  # soll: hebt genau fünf Antworten auf
  ('X076 der Dienst im Browser hebt auf, was mit einem der Wege beginnt', SW, [('OFFLINE_LESBAR.some(p => url.pathname === p)', 'OFFLINE_LESBAR.some(p => url.pathname.startsWith(p))')]),  # soll: hebt genau fünf Antworten auf
  ('X077 der Dienst im Browser greift auch beim Buchen ein', SW, [("if (request.method !== 'GET') return", "if (request.method === 'DELETE') return")]),  # soll: fasst er gar nicht an
  ('X078 die Seite gibt ihre Adresse weiter', PG, [("referrer: 'no-referrer',", "referrer: 'origin',")]),  # soll: steht in keiner Suchmaschine
  ('X079 die Seite darf in die Suchmaschine', PG, [('robots: { index: false, follow: false },', 'robots: { index: true, follow: false },')]),  # soll: steht in keiner Suchmaschine
  ('X080 die Adresse liest die Kekse selbst', PG, [('export default function GeraetSeite() {\n', 'export default function GeraetSeite() {\n  cookies()\n')]),  # soll: zeigt nichts als die Seite des Geräts
  # WÄCHTER: überholte Antworten — nur am Quelltext zu sehen
  ('X081 eine überholte Auskunft gilt weiter', SE, [('if (nummer !== folge.current || schliesst.current > 0) return', 'if (schliesst.current > 0) return')]),  # soll: verworfen, wenn inzwischen etwas geschehen ist
  ('X082 eine Auskunft gilt auch, während ein Sperren läuft', SE, [('if (nummer !== folge.current || schliesst.current > 0) return', 'if (nummer !== folge.current) return')]),  # soll: verworfen, wenn inzwischen etwas geschehen ist
  ('X083 eine überholte Antwort an die Liste verlängert noch', SE, [('    if (nummer !== folge.current) return r\n', '')]),  # soll: Sie ändert dann nichts mehr
  ('X084 ein gelungenes Entsperren zählt nicht mehr', SE, [('        folge.current++\n        zuMerken(false)', '        zuMerken(false)')]),  # soll: wenn eine Handlung beginnt UND
  ('X085 ein gelungenes Koppeln zählt nicht mehr', SE, [("        folge.current++\n        setCode(''); zeige('laedt')", "        setCode(''); zeige('laedt')")]),  # soll: wenn eine Handlung beginnt UND
  ('X086 nach dem Sperren wird nicht mehr gezählt', SE, [('    schliesst.current--\n    folge.current++\n', '    schliesst.current--\n')]),  # soll: wenn eine Handlung beginnt UND
  ('X087 eine alte Auskunft stellt die Frist zurück', SE, [('if (gefragtUm >= zeiten.current.verlaengertUm) offenBis.current', 'offenBis.current')]),  # soll: stellt die Frist nicht zurück
  # WÄCHTER: der doppelte Tipp
  ('X088 ein doppelter Tipp auf „Entsperren" sind zwei Versuche', SE, [('!pinBereit(pin, grenzen.min, grenzen.max) || beschaeftigt.current) return', '!pinBereit(pin, grenzen.min, grenzen.max)) return')]),  # soll: Entsperren: gesperrt wird sofort
  ('X089 ein doppelter Tipp auf „Koppeln" sind zwei Versuche', SE, [('if (!codeVollstaendig(code) || beschaeftigt.current) return', 'if (!codeVollstaendig(code)) return')]),  # soll: Koppeln: gesperrt wird sofort
  ('X090 nach einem Entsperren bleibt der Knopf für immer gesperrt', SE, [('    } finally {\n      beschaeftigt.current = false\n      setSendet(false)\n    }\n  }\n\n  // Das Ziffernfeld', '    } finally {\n      setSendet(false)\n    }\n  }\n\n  // Das Ziffernfeld')]),  # soll: Entsperren: gesperrt wird sofort
  ('X091 nach einem Koppeln bleibt der Knopf für immer gesperrt', SE, [('    } finally {\n      beschaeftigt.current = false\n      setSendet(false)\n    }\n  }\n\n  const grenzen', '    } finally {\n      setSendet(false)\n    }\n  }\n\n  const grenzen')]),  # soll: Koppeln: gesperrt wird sofort
  ('X092 gesperrt wird beim Entsperren erst nach dem Zeichnen', SE, [("    beschaeftigt.current = true\n    setSendet(true); setMeldung('')\n    // Ab hier", "    setSendet(true); setMeldung('')\n    beschaeftigt.current = true\n    // Ab hier")]),  # soll: Entsperren: gesperrt wird sofort
  ('X093 die Ansicht wird an `zeige` vorbei gewechselt', SE, [("setStoerung(text); zeige('stoerung')", "setStoerung(text); setAnsicht('stoerung')")]),  # soll: es gibt zwei
  ('X094 der Merker steht zusätzlich in der Sitzung des Fensters', SE, [("    if (zu) window.localStorage.setItem(ZU_MERKER, '1')\n", "    if (zu) window.localStorage.setItem(ZU_MERKER, '1')\n    if (zu) window.sessionStorage.setItem('x', '1')\n")]),  # soll: nichts als dieser Merker
  ('X095 beim Laden gelten wieder beide Auskünfte', SE, [('    void standLesen()\n    return abgebaut\n  }, [standLesen, abgebaut])', '    void standLesen()\n  }, [standLesen, abgebaut])')]),  # soll: Beim Laden gilt EINE Auskunft
]

# ── ggw: der achte Weg ──────────────────────────────────────────────────────────────────────────────────────────
GGW = [
  ('X096 das Lebenszeichen ist kein Weg des Geräts mehr', GR, [(_ACHTER, '')]),  # soll: als achter das Lebenszeichen
  ('X097 das Lebenszeichen geht mit GET', GR, [("{ methode: 'POST', pfad: '/api/kita/gruppe/lebenszeichen'", "{ methode: 'GET', pfad: '/api/kita/gruppe/lebenszeichen'")]),  # soll: als achter das Lebenszeichen
]

# ── aul: die Schnittstelle ──────────────────────────────────────────────────────────────────────────────────────
AUL = [
  ('X101 die Auskunft des Geräts nennt keine Uhrzeit', ST, [('    jetzt: jetzt.toISOString(),\n', '')]),  # soll: nennt die Uhrzeit des Servers
  ('X102 die Auskunft nennt eine Uhrzeit, die nicht jetzt ist', ST, [('jetzt: jetzt.toISOString(),', 'jetzt: new Date(0).toISOString(),')]),  # soll: nennt die Uhrzeit des Servers
  ('X103 das Lebenszeichen ist kein Weg des Geräts', GR, [(_ACHTER, '')]),  # soll: Das Lebenszeichen (200) stellt wieder auf fünf Minuten
  ('X104 mit der eigenen Anmeldung meldet das Lebenszeichen „ok"', LZ, [('{ status: 400 }', '{ status: 200 }')]),  # soll: Mit der eigenen Anmeldung einer Fachkraft
  ('X105 das Lebenszeichen nennt als Ende die Uhrzeit von jetzt', LZ, [('bis: zeile.entsperrtBis.toISOString(), jetzt:', 'bis: jetzt.toISOString(), jetzt:')]),  # soll: Es sagt, bis wann das Gerät jetzt offen ist
  ('X106 das Lebenszeichen nennt als Uhrzeit das Ende', LZ, [('jetzt: jetzt.toISOString() })', 'jetzt: zeile.entsperrtBis.toISOString() })')]),  # soll: Es sagt, bis wann das Gerät jetzt offen ist
  ('X107 das Lebenszeichen nennt das Gerät mit', LZ, [('{ ok: true, bis:', '{ ok: true, geraet: k.geraet.id, bis:')]),  # soll: Mehr steht in der Antwort des Lebenszeichens nicht
  ('X108 das Lebenszeichen schreibt eine Zeile ins Zugriffsprotokoll', LZ, [('  const jetzt = new Date()\n', "  const jetzt = new Date()\n  await prisma.kitaZugriff.create({ data: { customerId: k.customerId, userId: k.session.userId, art: 'liste', geraetId: k.geraet.id } })\n")]),  # soll: Im Zugriffsprotokoll steht dazu nichts
  ('X109 den Weg gibt es auch mit GET', LZ, [("export const dynamic = 'force-dynamic'", "export const dynamic = 'force-dynamic'\nexport const GET = POST")]),  # soll: Mit GET gibt es den Weg nicht
]

# ── ggb: im Browser, bis zum ersten roten Check ─────────────────────────────────────────────────────────────────
GGB = [
  # 1. Koppeln
  ('X201 401 der Auskunft führt nicht zum Feld für den Code', GS, [("if (status === 401) return { art: 'koppeln' }", "if (status === 403) return { art: 'koppeln' }")]),  # soll: das Feld für den Code
  ('X202 die Adresse gibt sich weiter', PG, [("referrer: 'no-referrer',", "referrer: 'origin',")]),  # soll: will in keine Suchmaschine
  ('X203 „war ein Gruppengerät" steht immer da', SE, [('{warGekoppelt && (', '{true && (')]),  # soll: steht nichts da
  ('X204 das Feld für den Code nimmt, was getippt wird', SE, [('setCode(codeTippen(e.target.value))', 'setCode(e.target.value)')]),  # soll: Das Feld schreibt groß
  ('X205 „Koppeln" geht mit halbem Code', SE, [('disabled={!codeVollstaendig(code)} loading={sendet} data-geraet="koppeln-senden"', 'disabled={false} loading={sendet} data-geraet="koppeln-senden"')]),  # soll: Mit einem halben Code
  ('X206 ein falscher Code zeigt einen eigenen Satz', SE, [("} else setMeldung(fehlertext(d, 'Das Koppeln hat nicht geklappt.'))", "} else setMeldung('Das Koppeln hat nicht geklappt.')")]),  # soll: Der Satz des Servers steht da
  ('X207 nach dem Koppeln fragt die Seite nicht nach dem Gerät', SE, [("setCode(''); zeige('laedt')\n        await standLesen()", "setCode(''); zeige('laedt')")]),  # soll: Der richtige Code koppelt
  ('X208 auf dem gesperrten Bildschirm fehlt die Bezeichnung des Geräts', SE, [("{[stand?.gruppe ? stand.bezeichnung : null, stand?.haus].filter(Boolean).join(' · ') || 'Gruppengerät'}", "{stand?.haus || 'Gruppengerät'}")]),  # soll: Darauf stehen die Gruppe, das Gerät und das Haus
  ('X209 ohne PINs steht eine leere Liste da', SE, [('(stand?.fachkraefte.length ?? 0) === 0 ? (', 'false ? (')]),  # soll: Noch hat niemand eine PIN
  # 2. Namen und PIN
  ('X210 der gesperrte Bildschirm sieht beim Aufwecken nicht nach', SE, [("const sichtbar = () => { if (document.visibilityState === 'visible') void standLesen() }", 'const sichtbar = () => undefined')]),  # soll: stehen genau ihre Namen da
  ('X211 über dem Ziffernfeld steht kein Name', SE, [('PIN von <span className="font-bold">{gewaehlt.name}</span>', 'PIN')]),  # soll: Greta antippen
  ('X212 „Entsperren" geht mit drei Ziffern', SE, [('disabled={!pinBereit(pin, grenzen.min, grenzen.max)} loading={sendet} data-geraet="entsperren"', 'disabled={false} loading={sendet} data-geraet="entsperren"')]),  # soll: Drei Ziffern getippt
  ('X213 „zurück" leert das ganze Feld', GS, [("if (taste === 'zurueck') return pin.slice(0, -1)", "if (taste === 'zurueck') return ''")]),  # soll: nimmt die letzte Ziffer weg
  ('X214 nach einer falschen PIN bleiben die Ziffern stehen', SE, [("      setPin('')\n      if (r.ok) {", '      if (r.ok) {')]),  # soll: das Feld ist leer
  ('X215 ein doppelter Tipp sind zwei Anfragen', SE, [('!pinBereit(pin, grenzen.min, grenzen.max) || beschaeftigt.current) return', '!pinBereit(pin, grenzen.min, grenzen.max)) return')]),  # soll: Zweimal im selben Augenblick
  ('X216 „Jemand anders" behält den Namen', SE, [("else if (taste === 'Escape') { setGewaehlt(null); setPin(''); setMeldung('') }", "else if (taste === 'Escape') { setPin(''); setMeldung('') }")]),  # soll: führt zurück zu den Namen
  ('X217 die Eingabetaste entsperrt nicht', SE, [("if (taste === 'Enter') void entsperren()", "if (taste === 'Enter') return")]),  # soll: über die Tastatur getippt
  ('X218 die Tastatur tippt keine Ziffern', SE, [("if (/^[0-9]$/.test(e.key) || e.key === 'Backspace'", "if (e.key === 'Backspace'")]),  # soll: über die Tastatur getippt
  ('X219 oben steht nicht, wer entsperrt hat', SE, [("setWer(typeof d.name === 'string' ? d.name : gewaehlt.name)", 'setWer(null)')]),  # soll: Oben steht, wer entsperrt hat
  ('X221 der Hinweis auf falsche PINs bleibt aus', SE, [('setHinweis(fehlversuchshinweis(d.fehlversucheZuvor))', 'setHinweis(null)')]),  # soll: Der Hinweis nennt die zwei falschen Versuche
  ('X222 „Gelesen" tut nichts', SE, [('onClick={() => setHinweis(null)}', 'onClick={() => undefined}')]),  # soll: nimmt den Hinweis weg
  # 3. Die Liste am Gerät
  ('X223 die Liste steht ohne den Abruf der Seite da', SE, [('<KitaAbrufContext.Provider value={abruf}>\n          <Gruppenliste />\n        </KitaAbrufContext.Provider>', '<Gruppenliste />')]),  # soll: Es ist die Liste der Gruppe des Geräts
  # 4. „Fertig"
  ('X220 ZWEI EINGRIFFE: „Fertig" sagt dem Server nichts, und nachgeholt wird es auch nicht', SE, [(_SPERREN_FRAGT, '    schliesst.current++\n    try {\n      await Promise.resolve()\n'), ("if (folgt === 'zu-und-nachholen') {", 'if (false) {')]),  # soll: Am Server steht niemand mehr an der Zeile des Geräts
  ('X225 von Hand gesperrt heißt „von selbst gesperrt"', SE, [('setVonSelbst(selbst)', 'setVonSelbst(true)')]),  # soll: es war von Hand
  ('X226 der Hinweis nennt immer zwei Fehlversuche', SE, [('setHinweis(fehlversuchshinweis(d.fehlversucheZuvor))', 'setHinweis(fehlversuchshinweis(2))')]),  # soll: kein Hinweis
  ('X227 die PIN löscht den Merker nicht', SE, [('        zuMerken(false)\n', '')]),  # soll: Mit der PIN ist der Merker
  ('X228 auch die erste Auskunft öffnet nicht: Neuladen sperrt', GS, [("return seite.ersteAuskunft ? 'auf' : 'zu'", "return 'zu'")]),  # soll: Neu laden, während offen ist
  ('X229 das Neuladen zählt als Berührung', GS, [('return vonSelbst || !getipptSeitOeffnen', 'return vonSelbst')]),  # soll: Das Neuladen ist keine Berührung
  ('X230 nach einem Neuladen zählt keine Berührung mehr', SE, [('const beruehrt = () => { getippt.current = true; zeiten', 'const beruehrt = () => { zeiten')]),  # soll: Die erste Berührung danach zählt
  ('X231 die Liste lädt immer still', GL, [(_LISTE_LAEDT, 'const r = await abruf(`/api/kita/gruppe?${frage}`, undefined, { vonSelbst: true })')]),  # soll: Die erste Berührung danach zählt
  # 5. „Fertig" ohne Netz
  ('X232 „Fertig" fragt erst den Server und schließt dann', SE, [('    zu(selbst)\n' + _SPERREN_FRAGT, _SPERREN_FRAGT + '      zu(selbst)\n')]),  # soll: bevor der Server geantwortet hat
  ('X233 beim Sperren wird kein Merker gesetzt', SE, [("    zuMerken(true)\n    zeige('gesperrt')\n", "    zeige('gesperrt')\n")]),  # soll: Der Browser merkt sich
  ('X224 ZWEI EINGRIFFE: der Merker gilt nicht, und jede Auskunft „offen" öffnet', GS, [("if (seite.zuGemerkt) return 'zu-und-nachholen'", "if (false) return 'zu-und-nachholen'"), ("return seite.ersteAuskunft ? 'auf' : 'zu'", "return 'auf'")]),  # soll: macht den Bildschirm nicht wieder auf
  ('X234 der Merker gilt bei der ersten Auskunft nicht', GS, [("if (seite.zuGemerkt) return 'zu-und-nachholen'", "if (seite.zuGemerkt && !seite.ersteAuskunft) return 'zu-und-nachholen'")]),  # soll: Auch nach einem Neuladen nicht
  ('X235 ein Sperren, das den Server nicht erreicht hat, wird nicht nachgeholt', SE, [("if (folgt === 'zu-und-nachholen') {", 'if (false) {')]),  # soll: holt die Seite das Sperren von selbst nach
  # 6. Fünf Minuten
  ('X236 ein Lebenszeichen auch ohne Berührung', GS, [('if (z.beruehrtUm <= z.verlaengertUm) return false', 'if (false) return false')]),  # soll: Ohne Berührung schickt die Seite kein Lebenszeichen
  ('X237 eine Berührung wird nicht gemerkt', SE, [('getippt.current = true; zeiten.current.beruehrtUm = Date.now(); if (pruefen())', 'getippt.current = true; if (pruefen())')]),  # soll: genau EIN Lebenszeichen
  ('X238 das Lebenszeichen geht still hinaus', SE, [(_ZEICHEN, "await abruf('/api/kita/gruppe/lebenszeichen', { method: 'POST' }, { vonSelbst: true })")]),  # soll: genau EIN Lebenszeichen
  ('X239 ein Lebenszeichen jede Sekunde', GS, [('export const LEBENSZEICHEN_ABSTAND_MS = 30_000', 'export const LEBENSZEICHEN_ABSTAND_MS = 1_000')]),  # soll: kein weiteres
  ('X240 die Ansage kommt schon zwei Minuten vorher', GS, [('export const VORWARNUNG_MS = 30_000', 'export const VORWARNUNG_MS = 120_000')]),  # soll: Eine Minute vor dem Ende
  ('X241 die Ansage nennt keine Zeit', SE, [('Sperrt in {f.sekunden} s', 'Sperrt bald')]),  # soll: sagt die Seite an, wann sie sperrt
  ('X242 ist die Zeit um, bleibt die Liste stehen', SE, [('if (frist(offenBis.current, jetzt).abgelaufen) { void sperren(true); return false }', 'if (frist(offenBis.current, jetzt).abgelaufen) { return false }')]),  # soll: sperrt die Seite von selbst
  ('X243 von selbst gesperrt sagt die Seite nicht', SE, [('setVonSelbst(selbst)', 'setVonSelbst(false)')]),  # soll: sperrt die Seite von selbst
  # 7. Aufwecken
  ('X244 im Hintergrund wird nichts abgedeckt', SE, [("if (document.visibilityState !== 'visible') { setVerdeckt(true); return }", "if (document.visibilityState !== 'visible') { return }")]),  # soll: ist die Liste abgedeckt
  ('X245 zurück im Vordergrund bleibt die Abdeckung', SE, [('if (pruefen()) { setVerdeckt(false); void standLesen() }', 'if (pruefen()) { void standLesen() }')]),  # soll: ist die Abdeckung weg
  ('X246 die Liste lädt beim Aufwecken wie nach einem Tippen', GL, [('void laden(undefined, true)', 'void laden()')]),  # soll: die niemand ausgelöst hat
  ('X247 die Abdeckung liegt unter dem Kinderblatt', SE, [('zIndex: 10000', 'zIndex: 9000')]),  # soll: auch über dem offenen Kinderblatt
  ('X248 die Seite rechnet auch für stille Anfragen eine Verlängerung', SE, [('} else if (r.ok && !still) {', '} else if (r.ok) {')]),  # soll: Aufgeweckt, während der Server noch eine Minute gibt
  ('X249 beim Aufwecken übernimmt die Seite die Frist des Servers nicht', SE, [('if (gefragtUm >= zeiten.current.verlaengertUm) offenBis.current', 'if (false) offenBis.current')]),  # soll: Aufgeweckt, während der Server noch eine Minute gibt
  ('X250 nach einem Neuladen rechnet die Seite mit vollen fünf Minuten', SE, [('offenBis.current = offenBisNach(gefragtUm, rest)\n      zeiten.current = { beruehrtUm: gefragtUm', 'offenBis.current = offenBisNach(gefragtUm, minuten.current * 60_000)\n      zeiten.current = { beruehrtUm: gefragtUm')]),  # soll: Neu geladen, während der Server noch eine Minute gibt
  # 8. Zwei Fenster
  ('X251 ZWEI EINGRIFFE: „gesperrt" an die Liste schließt nicht, und die Auskunft danach auch nicht', SE, [("if (lage === 'gesperrt') { zu(false); void standLesen() }", "if (lage === 'gesperrt') { void standLesen() }"), ("    if (sicht.current === 'offen') zu(false)\n    else zeige('gesperrt')", "    if (sicht.current !== 'offen') zeige('gesperrt')")]),  # soll: ist beim nächsten Tippen auch das andere zu
  ('X252 jede Auskunft „offen" öffnet', GS, [("return seite.ersteAuskunft ? 'auf' : 'zu'", "return 'auf'")]),  # soll: Das zweite bleibt gesperrt
  # 9. Zu viele Versuche
  ('X253 ruht die PIN, bleibt das Ziffernfeld stehen', SE, [("else if (weiter === 'zurueck') { setGewaehlt(null); void standLesen() }", "else if (weiter === 'zurueck') { void standLesen() }")]),  # soll: führt zurück zu den Namen
  # 10. Störungen
  ('X254 ein Aussetzer des Servers wirft die Namen hinaus', SE, [("if (voruebergehend && (s === 'gesperrt' || s === 'koppeln')) return", 'if (false) return')]),  # soll: bleiben die Namen stehen
  ('X255 jede Störung gilt als vorübergehend', GS, [('voruebergehend: status >= 500,', 'voruebergehend: true,')]),  # soll: Eine Störung, die bleibt
  ('X256 bei einer Störung sieht die Seite nicht von selbst nach', SE, [("if (ansicht !== 'gesperrt' && ansicht !== 'stoerung') return", "if (ansicht !== 'gesperrt') return")]),  # soll: versucht es von selbst wieder
  ('X257 ohne Netz steht ein anderer Satz da', SE, [('if (nummer === folge.current) stoert(KEINE_VERBINDUNG, true)', "if (nummer === folge.current) stoert('Fehler', true)")]),  # soll: Ganz ohne Netz geladen
  ('X258 „Noch einmal versuchen" tut nichts', SE, [('<Button onClick={() => void standLesen()} data-geraet="nochmal">', '<Button onClick={() => undefined} data-geraet="nochmal">')]),  # soll: fragt sofort
  # 11. Ausgeschaltet
  ('X259 401 an die Liste führt nicht zum Koppeln', SE, [("else if (lage === 'koppeln') {", 'else if (false) {')]),  # soll: wieder das Feld für den Code
  ('X260 die Seite vergisst, dass das Tablet ein Gerät war', SE, [('setStand(s); setWarGekoppelt(true)', 'setStand(s)')]),  # soll: wieder das Feld für den Code
  # 12. Über die ganze Prüfung
  ('X261 „Gelesen" wirft einen Fehler', SE, [('onClick={() => setHinweis(null)}', "onClick={() => { setHinweis(null); throw new Error('Gegenprobe') }}")]),  # soll: Die Seite hat keinen Fehler geworfen
  ('X262 das Ziffernfeld zeigt die Punkte nicht an', SE, [('data-geraet="pin-punkte" data-anzahl={pin.length}', 'data-geraet="pin-punkte" data-anzahl={0}')]),  # soll: Drei Ziffern getippt
]

# ── ggz: im Browser, der ganze Lauf — der genannte Check muss UNTER den roten sein ──────────────────────────────
GGZ = [
  ('X301 das Lebenszeichen geht am Kopf des Geräts vorbei', SE, [(_ZEICHEN, "await fetch('/api/kita/gruppe/lebenszeichen', { method: 'POST' })")]),  # soll: trug den Kopf des Geräts
  ('X302 was die Liste bucht, geht still hinaus', SE, [(_STILL, _STILL + " || init?.method === 'POST'")]),  # soll: nie eine Buchung
  ('X303 die Kontakte eines Kindes sind kein Weg des Geräts', GR, [("{ methode: 'GET', pfad: '/api/kita/kinder/[id]/kontakte'", "{ methode: 'GET', pfad: '/api/kita/kinder/[id]/kontakt'")]),  # soll: kein 403 unter /api/kita/
]

RUNDEN = {
  'gsm': (['npx', 'vitest', 'run', _TESTS + 'kita-geraeteseite.test.ts'], GSM, {}, 'modul'),
  'ggw': (['npx', 'vitest', 'run', _TESTS + 'kita-gruppengeraet.test.ts'], GGW, {}, 'modul'),
  'aul': (['node', '--env-file=.env', 'pruefungen/au-kita-gruppengeraet.mjs'], AUL, _SOFORT, 'lauf'),
  'ggb': (['node', '--env-file=.env', 'pruefungen/browser/kita-gruppengeraet.mjs'], GGB, _SOFORT, 'lauf'),
  'ggz': (['node', '--env-file=.env', 'pruefungen/browser/kita-gruppengeraet.mjs'], GGZ, {}, 'lauf'),
}
