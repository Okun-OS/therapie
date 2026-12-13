# -*- coding: utf-8 -*-
r"""§385 Die Gegenproben zur Seite der Leitung für die Gruppengeräte und zur Karte für die eigene PIN —
eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Tests oder Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen
Grund ist nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Vier Runden:
  · `gvm` an den Regeln (`geraeteverwaltung.ts`) und den Wächtern über den Quelltext der beiden Karten
    (`kita-geraeteverwaltung.test.ts`) — Y001–Y132
  · `aug` an der Schnittstelle: die Häuser in der Antwort für die Leitung, „ein Gerät im Haus" in der Auskunft
    über die eigene PIN, das Gerät im Zugriffsprotokoll (`au-kita-gruppengeraet.mjs`) — Y201–Y215; braucht den
    laufenden Server
  · `glb` im Browser (`browser/kita-geraete-leitung.mjs`), endet am ersten roten Check — Y301–Y371
  · `glz` im Browser, der GANZE Lauf — Y401–Y404 (siehe unten)

WAS MAN BEIM LESEN WISSEN MUSS
  · Der Läufer stellt die Zeitzone seiner Kinder auf Berlin. Ein Fehler „Zeit des Rechners statt der von Berlin"
    zeigt sich deshalb nur dort, wo ein Test die Zeitzone selbst umstellt (Y010, Y011), und im Browser nur, weil
    die Fenster der Prüfung in einer fremden Zeitzone stehen — einer, in der gerade ein anderer Tag ist (Y310,
    Y371). Erste Fassung: Y010 und Y011 blieben unentdeckt.
  · Dass die Eingabetaste genau EINE Anfrage auslöst, ist doppelt gesichert: Der Browser schickt ein Formular
    einmal ab, und die Karte lässt keine zweite Handlung hinaus, solange eine läuft (`beschaeftigt`). Im Browser
    zeigt sich ein Fehler erst, wenn BEIDES fehlt — dafür steht Y339 mit zwei Eingriffen. Die Sicherung allein
    hält der Wächter (Y129).
  · Vier Checks der Browser-Prüfung können nie als ERSTE rot werden: „Neu geladen ist der Code fort" (was den
    Code aufbewahrt, fällt einen Check früher auf — am Speicher des Browsers) und die drei am Ende, die
    zusammenfassen, was über den ganzen Lauf galt. Für sie gibt es die Runde `glz` ohne „endet am ersten roten
    Check": Dort gilt eine Gegenprobe als gefunden, wenn der genannte Check UNTER den roten ist. Das vergleicht
    kein Werkzeug; es steht im Protokoll der Runde und ist von Hand nachzulesen.

WAS HIER NICHT STEHT, UND WARUM
  · Dass eine überholte Antwort nichts mehr setzt (`folge`), dass nie zwei Handlungen zugleich hinausgehen
    (`beschaeftigt`) und dass die Karte neu liest, wenn die Leitung nebenan eine PIN entzieht (`anstoss`): Den
    Augenblick kann am laufenden Programm niemand herstellen, und die Leitung dieser Prüfung ist selbst keine
    Person im Team. Es gibt nur die Wächter am Quelltext (Y101–Y110, Y126–Y131).
  · „Unter dem frischen Code steht ‚wartet', nicht ‚verbunden'" (Browser, Abschnitt 7) hat hier keine eigene
    Gegenprobe: Rot würde der Check nur, wenn eine Auskunft von VOR dem neuen Code nach ihm ankäme UND das Blatt
    ihr glaubte. Das Zweite halten die Tests an der Regel (Y051, Y052, Y053), das Erste die Wächter (Y101, Y103,
    Y104, Y107); im Browser ist der Check die Beobachtung, dass am Ende steht, was stehen soll.
  · „Kein Fehlversuch ist entstanden" am Ende der Browser-Prüfung ist eine Auskunft der Prüfung über sich selbst
    (sie hat keinen falschen Code und keine falsche PIN getippt) — die Seiten der Leitung können keinen
    Fehlversuch auslösen.
  · Ob ein Passwort-Manager bei den PIN-Feldern etwas anbietet; ein Browser ohne `-webkit-text-security`; ein
    echtes Tablet, ein echtes Telefon. Das kann nur jemand mit einem Gerät sehen.
"""

GV = 'src/lib/kita/geraeteverwaltung.ts'
KG = 'src/components/kita/KitaGruppengeraete.tsx'
KP = 'src/components/kita/KitaPinKarte.tsx'
KF = 'src/components/kita/KitaFristen.tsx'
LK = 'src/lib/kita/loeschkonzept.ts'
KE = 'src/components/kita/KitaEinstellungen.tsx'
EG = 'src/app/employee/gruppe/page.tsx'
GD = 'src/lib/kita/geraetedaten.ts'
RG = 'src/app/api/kita/geraete/route.ts'
RP = 'src/app/api/kita/pin/route.ts'
RZ = 'src/app/api/kita/zugriffe/route.ts'

_TESTS = 'src/lib/__tests__/'
_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}

_NAME = r"return getippt.trim().replace(/\s+/g, ' ') || geraetevorschlag(gruppe)"
_ADRESSE = r"ursprung.replace(/^https?:\/\//, '').replace(/\/+$/, '')"
_VERBUNDEN = "geraet.zustand === 'gekoppelt' && gekoppelt && ausgabe !== null && gekoppelt.getTime() >= ausgabe"
_ZEIGEN = 'const zeigen = immer || (stand.moeglich && (stand.geraetImHaus || stand.gesetzt))'
_SCHICKT = '{ unitId: gewaehlt, bezeichnung:'
_GERAET_IM_PROTOKOLL = 'geraet: z.geraetId ? geraete.find(g => g.id === z.geraetId)?.bezeichnung ?? GERAET_UNBEKANNT : null,'
_SPEICHERT = ('    setJetzt(Date.now())\n  }\n\n  const anlegen = async () => {',
              "    setJetzt(Date.now()); sessionStorage.setItem('kita-code', String(r.body.code ?? ''))\n  }\n\n  const anlegen = async () => {")
_SIEHT_NACH = "      if (document.visibilityState === 'visible') void laden()\n    }, NACHSEHEN_MS)"
_FRAGT_BEI_NEUEM_CODE = "if (g.zustand === 'gekoppelt' && !window.confirm("
_SPAN_GERAET = '{z.geraet && <span className="text-gray-500" data-kita="protokoll-geraet">'

# ── gvm: die Regeln und die Wächter ──────────────────────────────────────────────────────────────────────────────
GVM = [
  # Der Name eines Geräts
  ('Y001 der Vorschlag nennt die Gruppe nicht', GV, [("(g ? `Tablet ${g}` : 'Tablet')", "('Tablet')")]),  # soll: der Vorschlag ist „Tablet" und die Gruppe
  ('Y002 mehrere Leerzeichen in der Gruppe bleiben stehen', GV, [(r"const g = (gruppe ?? '').trim().replace(/\s+/g, ' ')", "const g = (gruppe ?? '').trim()")]),  # soll: der Vorschlag ist „Tablet" und die Gruppe
  ('Y003 ohne Gruppe ist der Vorschlag leer', GV, [("(g ? `Tablet ${g}` : 'Tablet')", "(g ? `Tablet ${g}` : '')")]),  # soll: ohne Gruppe bleibt „Tablet"
  ('Y004 der Vorschlag wird nicht gekürzt', GV, [('.slice(0, BEZEICHNUNG_MAX).trim()', '.trim()')]),  # soll: nie länger als 60 Zeichen
  ('Y005 nach dem Kürzen bleibt ein Leerzeichen am Ende', GV, [('.slice(0, BEZEICHNUNG_MAX).trim()', '.slice(0, BEZEICHNUNG_MAX)')]),  # soll: endet nach dem Kürzen nicht auf ein Leerzeichen
  ('Y006 das Getippte wird nicht benutzt', GV, [(_NAME, 'return geraetevorschlag(gruppe)')]),  # soll: abgeschickt wird das Getippte
  ('Y007 das Getippte geht unaufgeräumt hinaus', GV, [(_NAME, 'return getippt || geraetevorschlag(gruppe)')]),  # soll: abgeschickt wird das Getippte
  # Was die Leitung zu einem Gerät liest
  ('Y010 Uhrzeiten in der Zeit des Rechners statt der von Berlin', GV, [("{ hour: '2-digit', minute: '2-digit', timeZone: BERLIN }", "{ hour: '2-digit', minute: '2-digit' }")]),  # soll: die Uhrzeit: 06:42 Weltzeit ist im Dezember 07:42 Uhr
  ('Y011 das Datum in der Zeit des Rechners', GV, [("{ day: '2-digit', month: '2-digit', year: 'numeric', timeZone: BERLIN }", "{ day: '2-digit', month: '2-digit', year: 'numeric' }")]),  # soll: das Datum: eine halbe Stunde vor Mitternacht Weltzeit
  ('Y012 „zuletzt benutzt" steht da, auch wenn es vor dem Verbinden war', GV, [('const benutzt = zuletzt && (!seit || zuletzt.getTime() >= seit.getTime())', 'const benutzt = !!zuletzt')]),  # soll: von VOR dem Verbinden gehört zu einem anderen Tablet
  ('Y013 „zuletzt benutzt" zählt erst eine Stunde nach dem Verbinden', GV, [('zuletzt.getTime() >= seit.getTime())', 'zuletzt.getTime() >= seit.getTime() + 3_600_000)')]),  # soll: GEGENPROBE: eine Minute NACH dem Verbinden
  ('Y014 „gerade entsperrt" bekommt kein eigenes Schildchen', GV, [('    return g.entsperrt\n', '    return false\n')]),  # soll: gerade entsperrt: ein anderes Schildchen
  ('Y015 die wartende Zeile nennt Minuten statt der Uhrzeit', GV, [("`Der Code gilt bis ${uhrzeit(bis)} Uhr.` : 'Der Code gilt noch.'", "'Der Code gilt noch 15 Minuten.' : 'Der Code gilt noch.'")]),  # soll: wartet: BIS WANN der Code gilt
  ('Y016 die Zeile bekommt eine Uhr', GV, [('export function geraetestand(g: GeraetFuerLeitung): Geraetestand {', 'export function geraetestand(g: GeraetFuerLeitung, jetzt: Date): Geraetestand {')]),  # soll: ohne Uhr: Die Zeile rechnet nicht mit „jetzt"
  ('Y017 ein abgelaufener Code heißt „offen"', GV, [("schild: 'Code abgelaufen',", "schild: 'offen',")]),  # soll: abgelaufen: Mit „Neuer Code" geht es weiter
  # Die Adresse fürs Tablet
  ('Y020 die Adresse behält „https://"', GV, [(_ADRESSE, r"ursprung.replace(/\/+$/, '')")]),  # soll: ohne „https://" und mit /geraet
  ('Y021 ein Schrägstrich am Ende bleibt stehen', GV, [(_ADRESSE, r"ursprung.replace(/^https?:\/\//, '')")]),  # soll: ohne „https://" und mit /geraet
  # Die Frist eines Codes
  ('Y030 angebrochene Minuten zählen nicht', GV, [('const minuten = Math.ceil(sekunden / 60)', 'const minuten = Math.floor(sekunden / 60)')]),  # soll: angebrochene Minuten zählen voll
  ('Y031 die letzte Minute heißt „1 Minuten"', GV, [("minuten === 1 ? 'eine Minute' : `${minuten} Minuten`", '`${minuten} Minuten`')]),  # soll: die letzte Minute heißt
  ('Y032 zur vollen Frist gilt der Code noch', GV, [('if (sekunden <= 0) return', 'if (sekunden < 0) return')]),  # soll: zur vollen Frist ist er abgelaufen
  ('Y033 die letzte halbe Sekunde zählt noch', GV, [('const sekunden = Math.floor((bis.getTime() - jetzt.getTime()) / 1000)', 'const sekunden = Math.ceil((bis.getTime() - jetzt.getTime()) / 1000)')]),  # soll: schon in der letzten halben Sekunde
  ('Y034 ohne Frist gilt der Code', GV, [("if (!bis) return { abgelaufen: true, satz: 'Der Code gilt nicht mehr.' }", "if (!bis) return { abgelaufen: false, satz: 'Der Code gilt nicht mehr.' }")]),  # soll: ohne Frist gilt er nicht
  ('Y035 abgelaufen — ohne „seit wann"', GV, [('`Der Code ist seit ${uhrzeit(bis)} Uhr abgelaufen.`', "'Der Code ist abgelaufen.'")]),  # soll: zur vollen Frist ist er abgelaufen
  # Die Uhr des Servers
  ('Y040 die Frist rechnet mit der Uhr des Rechners', GV, [('return new Date(bis.getTime() - codeMinuten * 60_000 + Math.max(0, lokalJetzt - lokalBeimZeigen))', 'return new Date(lokalJetzt)')]),  # soll: als die Antwort kam, war es am Server
  ('Y041 die Uhr des Servers rechnet mit einer festen Viertelstunde', GV, [('bis.getTime() - codeMinuten * 60_000 +', 'bis.getTime() - 15 * 60_000 +')]),  # soll: gilt ein Code nur 5 Minuten
  ('Y042 die verstrichene Zeit zählt nicht', GV, [(' + Math.max(0, lokalJetzt - lokalBeimZeigen))', ')')]),  # soll: danach zählt nur, wie viel Zeit seitdem VERGANGEN ist
  ('Y043 eine zurückgestellte Uhr lässt die Frist rückwärts laufen', GV, [('Math.max(0, lokalJetzt - lokalBeimZeigen)', '(lokalJetzt - lokalBeimZeigen)')]),  # soll: wird die Uhr des Rechners zurückgestellt
  # Das Blatt mit dem Code
  ('Y050 das Blatt zählt die Frist nicht mit', GV, [('serveruhr(blatt.bis, blatt.minuten, blatt.gezeigtUm, lokalJetzt))', 'serveruhr(blatt.bis, blatt.minuten, blatt.gezeigtUm, blatt.gezeigtUm))')]),  # soll: wartet: die Frist, mitgezählt
  ('Y051 „verbunden" ohne zu prüfen, WANN', GV, [(_VERBUNDEN, "geraet.zustand === 'gekoppelt'")]),  # soll: eine Auskunft von VOR dem Code
  ('Y052 „gekoppelt" ohne Zeitpunkt gilt als verbunden', GV, [(_VERBUNDEN, "geraet.zustand === 'gekoppelt' && ausgabe !== null && (!gekoppelt || gekoppelt.getTime() >= ausgabe)")]),  # soll: ohne Zeitpunkt ist kein Beleg
  ('Y053 wann der Code ausgegeben wurde, rechnet das Blatt mit einer festen Viertelstunde', GV, [('bis.getTime() - blatt.minuten * 60_000', 'bis.getTime() - 15 * 60_000')]),  # soll: folgt aus der Frist DIESER Antwort
  ('Y054 verbunden gilt nur, solange die Frist läuft', GV, [('gekoppelt.getTime() >= ausgabe) {', 'gekoppelt.getTime() >= ausgabe && !codefrist(blatt.bis, serveruhr(blatt.bis, blatt.minuten, blatt.gezeigtUm, lokalJetzt)).abgelaufen) {')]),  # soll: verbunden bleibt verbunden
  ('Y055 ist die Frist um, wartet das Blatt weiter', GV, [("  if (frist.abgelaufen) return { art: 'abgelaufen', satz: frist.satz }\n", '')]),  # soll: abgelaufen nach 15 Minuten
  ('Y056 sagt der Server „abgelaufen", wartet das Blatt weiter', GV, [("  if (geraet.zustand === 'offen') return { art: 'abgelaufen', satz: 'Der Code gilt nicht mehr.' }\n", '')]),  # soll: sagt der Server „abgelaufen", gilt das
  ('Y057 ein neuerer Code für dasselbe Gerät fällt nicht auf', GV, [("if (geraet.zustand === 'wartet' && geraet.codeBis !== blatt.bis) {", 'if (false) {')]),  # soll: ersetzt: Für dasselbe Gerät
  ('Y058 zu einem ausgeschalteten Gerät sagt das Blatt „abgelaufen"', GV, [("if (!geraet) return { art: 'fort',", "if (!geraet) return { art: 'abgelaufen',")]),  # soll: fort: Das Gerät steht nicht mehr in der Liste
  # Wer eine PIN hat
  ('Y060 die Zeile nennt nicht, seit wann', GV, [("seit: gesetzt ? `PIN seit dem ${datum(gesetzt)}` : 'hat eine PIN',", "seit: 'hat eine PIN',")]),  # soll: die Zeile nennt, seit wann jemand eine PIN hat
  ('Y061 die Zeile vergleicht die Pause mit der Uhr des Rechners', GV, [('ruht: pause ? `ruht bis ${uhrzeit(pause)} Uhr` : null,', 'ruht: pause && pause.getTime() > Date.now() ? `ruht bis ${uhrzeit(pause)} Uhr` : null,')]),  # soll: Die Zeile vergleicht nicht mit der Uhr des Rechners
  # Die eigene PIN vor dem Abschicken
  ('Y070 ein leeres Feld bekommt keinen eigenen Satz', GV, [("  if (pin === '') return { ok: false, fehler: PIN_LEER }\n", '')]),  # soll: nichts getippt: ein eigener Satz
  ('Y071 zwei verschiedene Eingaben gelten', GV, [('  if (pin !== wiederholung) return { ok: false, fehler: PIN_UNGLEICH }\n', '')]),  # soll: zwei verschiedene Eingaben gehen nicht hinaus
  ('Y072 „nicht gleich" kommt vor den Regeln', GV, [('  const p = pinPruefen(pin)\n  if (!p.ok) return p\n  if (pin !== wiederholung) return { ok: false, fehler: PIN_UNGLEICH }\n  return p\n', '  if (pin !== wiederholung) return { ok: false, fehler: PIN_UNGLEICH }\n  return pinPruefen(pin)\n')]),  # soll: auch vor „nicht gleich"
  ('Y073 die Regeln des Servers gelten auf der Karte nicht', GV, [('  const p = pinPruefen(pin)\n  if (!p.ok) return p\n', '  const p: Pinpruefung = { ok: true, pin }\n')]),  # soll: die Regeln des Servers zuerst
  ('Y074 die PIN wird zurechtgeschnitten', GV, [('const p = pinPruefen(pin)', 'const p = pinPruefen(pin.trim())')]),  # soll: nichts wird zurechtgeschnitten
  # Die Karte für die eigene PIN
  ('Y080 die Karte steht bei jeder Fachkraft — auch ohne Gerät im Haus', GV, [(_ZEIGEN, 'const zeigen = immer || stand.moeglich')]),  # soll: bei der Fachkraft steht sie nur, wo im Haus ein Gerät steht
  ('Y081 wer eine PIN hat, aber kein Gerät mehr im Haus, sieht die Karte nicht', GV, [('(stand.geraetImHaus || stand.gesetzt)', 'stand.geraetImHaus')]),  # soll: oder wo schon eine PIN da ist
  ('Y082 ein Zugang ohne Person sieht die Karte', GV, [(_ZEIGEN, 'const zeigen = immer || stand.geraetImHaus || stand.gesetzt')]),  # soll: ein Zugang ohne Person sieht sie nicht
  ('Y083 auf der Seite der Leitung steht die Karte nur für Zugänge ohne Person', GV, [('const zeigen = immer || (', 'const zeigen = (immer && !stand.moeglich) || (')]),  # soll: auf der Seite der Leitung steht sie immer
  ('Y084 ohne PIN steht da, man habe eine', GV, [('    satz: stand.gesetzt\n', '    satz: !stand.gesetzt\n')]),  # soll: ohne PIN: was fehlt
  ('Y085 die Karte nennt nicht, seit wann', GV, [("${gesetzt ? ` (festgelegt am ${datum(gesetzt)})` : ''}", '')]),  # soll: mit PIN: seit wann
  ('Y086 die Karte verschweigt, dass die PIN ruht', GV, [('  const pause = zeit(stand.pauseBis)\n', '  const pause = zeit(null)\n')]),  # soll: ruht sie, steht da bis wann
  ('Y087 die Karte vergleicht die Pause mit der Uhr des Rechners', GV, [('    ruht: pause\n      ? `Deine PIN ruht', '    ruht: pause && pause.getTime() > Date.now()\n      ? `Deine PIN ruht')]),  # soll: Auch die Karte vergleicht nicht
  # Wächter: die Karte der Leitung
  ('Y101 eine überholte Antwort der Liste gilt', KG, [("    const r = await anfrage('/api/kita/geraete', 'GET')\n    if (nummer !== folge.current) return\n", "    const r = await anfrage('/api/kita/geraete', 'GET')\n")]),  # soll: die Liste: Jede Frage bekommt eine Nummer
  ('Y102 die Antwort an einen abgebauten Aufbau der Seite gilt', KG, [('    void laden()\n    return abgebaut\n', '    void laden()\n')]),  # soll: beim Laden gilt EINE Auskunft
  ('Y103 eine Handlung zählt nur vorher weiter', KG, [('folge.current++; beschaeftigt.current = false; setLaeuft(false)', 'beschaeftigt.current = false; setLaeuft(false)')]),  # soll: eine Handlung zählt zweimal weiter
  ('Y104 eine Handlung zählt nur nachher weiter', KG, [('beschaeftigt.current = true; setLaeuft(true); folge.current++', 'beschaeftigt.current = true; setLaeuft(true)')]),  # soll: eine Handlung zählt zweimal weiter
  ('Y105 zwei Handlungen zugleich', KG, [('    if (beschaeftigt.current) return null\n', '')]),  # soll: eine Handlung nach der anderen
  ('Y106 „PIN entziehen" geht an der einen Handlung vorbei', KG, [('const r = await handlung(`/api/kita/pin?employeeId=', 'const r = await anfrage(`/api/kita/pin?employeeId=')]),  # soll: jeder Weg, der etwas ändert, geht durch
  ('Y107 der Code wird gezeigt, ohne den Stand des Geräts aus derselben Antwort zu übernehmen', KG, [('''    setD(alt => alt && {
      ...alt,
      geraete: alt.geraete.some(x => x.id === g.id) ? alt.geraete.map(x => x.id === g.id ? g : x) : [...alt.geraete, g],
    })
''', '')]),  # soll: zusammen mit dem Stand des Geräts aus DERSELBEN Antwort
  ('Y108 das Blatt nimmt die Frist nicht aus der Antwort', KG, [('bis: g.codeBis,', 'bis: new Date(Date.now() + 900_000).toISOString(),')]),  # soll: zusammen mit dem Stand des Geräts aus DERSELBEN Antwort
  ('Y109 die Seite sieht weiter nach, auch wenn niemand mehr wartet', KG, [('    if (!wartet) return\n', '')]),  # soll: nur nachgesehen, solange gewartet wird
  ('Y110 das Nachsehen wird nie angehalten', KG, [('clearInterval(uhr); clearInterval(nachsehen)', 'clearInterval(uhr)')]),  # soll: nur nachgesehen, solange gewartet wird
  ('Y111 abgeschickt wird der Zustand hinter dem Auswahlfeld', KG, [(_SCHICKT, '{ unitId: gruppe, bezeichnung:')]),  # soll: Das Auswahlfeld zeigt denselben Wert, der hinausgeht
  ('Y112 das Auswahlfeld zeigt den Zustand dahinter, nicht was hinausgeht', KG, [('<select value={gewaehlt} ', '<select value={gruppe} ')]),  # soll: Das Auswahlfeld zeigt denselben Wert, der hinausgeht
  ('Y113 das Feld zeigt einen anderen Vorschlag, als abgeschickt wird', KG, [('placeholder={geraetevorschlag(gruppenname)}', 'placeholder="Tablet"')]),  # soll: Das Feld zeigt den Vorschlag
  ('Y114 der Code liegt im Speicher des Browsers', KG, [_SPEICHERT]),  # soll: legt etwas im Browser ab
  # Wächter: die Karte für die eigene PIN
  ('Y120 ein PIN-Feld ist ein Passwortfeld', KP, [('name="pin-neu" type="text" inputMode="numeric"', 'name="pin-neu" type="password" inputMode="numeric"')]),  # soll: sind keine Passwortfelder
  ('Y121 der Browser merkt sich, was im ersten Feld getippt wurde', KP, [('autoComplete="off" maxLength={stand.max} value={pin}', 'maxLength={stand.max} value={pin}')]),  # soll: sind keine Passwortfelder
  ('Y122 die Ziffern stehen beim Tippen offen da', KP, [(' [-webkit-text-security:disc]', '')]),  # soll: sind keine Passwortfelder
  ('Y123 nach dem Festlegen steht die PIN noch in den Feldern', KP, [("    setPin(''); setWdh('')\n    setStand(alt => alt && {\n      ...alt, gesetzt: r.body.gesetzt === true", "    setStand(alt => alt && {\n      ...alt, gesetzt: r.body.gesetzt === true")]),  # soll: nach dem Festlegen sind beide Felder leer
  ('Y124 hinaus geht, was im Feld steht — nicht, was geprüft wurde', KP, [("await schreiben('PUT', { pin: p.pin })", "await schreiben('PUT', { pin })")]),  # soll: hinaus geht nur, was
  ('Y125 die Karte prüft nichts, bevor sie abschickt', KP, [('    if (!p.ok) { setMeldung(p.fehler); return }\n', '')]),  # soll: hinaus geht nur, was
  ('Y126 eine überholte Auskunft über die PIN gilt', KP, [("    const r = await anfrage('GET')\n    if (nummer !== folge.current) return\n", "    const r = await anfrage('GET')\n")]),  # soll: eine überholte Auskunft über die PIN wird verworfen
  ('Y127 die Antwort an einen abgebauten Aufbau der Karte gilt', KP, [('    void lesen()\n    return abgebaut\n', '    void lesen()\n')]),  # soll: an einen Aufbau der Karte, den es nicht mehr gibt
  ('Y128 Festlegen und Löschen zählen nur vorher weiter', KP, [('folge.current++; beschaeftigt.current = false; setLaeuft(false)', 'beschaeftigt.current = false; setLaeuft(false)')]),  # soll: Festlegen und Löschen zählen zweimal weiter
  ('Y129 Festlegen und Löschen zugleich', KP, [('    if (beschaeftigt.current) return null\n', '')]),  # soll: Festlegen und Löschen nacheinander
  ('Y130 die Karte liest nicht neu, wenn nebenan eine PIN entzogen wird', KP, [('}, [lesen, abgebaut, anstoss])', '}, [lesen, abgebaut])')]),  # soll: entzieht die Leitung nebenan eine PIN
  ('Y131 „PIN entziehen" stößt die Karte nicht an', KG, [('      setAnstoss(n => n + 1)\n', '')]),  # soll: entzieht die Leitung nebenan eine PIN
  # Das Verzeichnis der Kinderdaten
  ('Y132 das Verzeichnis der Kinderdaten nennt das Gerät nicht', LK, [(" — und an welchem Gruppengerät, wenn es an einem geschah.',", ".',")]),  # soll: beim Zugriffsprotokoll steht, dass auch das Gruppengerät
]

# ── aug: an der Schnittstelle — braucht den laufenden Server ─────────────────────────────────────────────────────
AUG = [
  # Die Häuser in der Antwort für die Leitung
  ('Y201 die Antwort nennt keine Häuser', RG, [('gruppen: gruppen.flat(), standorte, codeMinuten', 'gruppen: gruppen.flat(), standorte: [], codeMinuten')]),  # soll: ihr Haus beim Namen
  ('Y202 die Antwort nennt alle Häuser des Kunden', RG, [('where: { id: { in: k.standortIds } }, select: { id: true, name: true }', 'where: { customerId: k.customerId }, select: { id: true, name: true }')]),  # soll: das Nachbarhaus nicht
  ('Y203 die Antwort trägt ein Feld mehr', RG, [('standorte, codeMinuten: CODE_MINUTEN })', 'standorte, codeMinuten: CODE_MINUTEN, kunde: k.customerId })')]),  # soll: Mehr als Geräte, PINs, Gruppen, Häuser und die Frist
  # „Ein Gerät im Haus" in der Auskunft über die eigene PIN
  ('Y204 „ein Gerät im Haus" ist immer falsch', RP, [('...stand, geraetImHaus, min', '...stand, geraetImHaus: false, min')]),  # soll: Sie liest, dass in ihrem Haus ein Gerät steht
  ('Y205 „ein Gerät im Haus" ist immer wahr', RP, [('...stand, geraetImHaus, min', '...stand, geraetImHaus: true, min')]),  # soll: GEGENPROBE: Die Kollegin im Nachbarhaus
  ('Y206 die Auskunft trägt ein Feld mehr', RP, [('...stand, geraetImHaus, min', "...stand, geraetImHaus, haus: 'x', min")]),  # soll: Die Auskunft hat genau diese Felder
  ('Y207 das Haus der Person zählt nicht', GD, [('where: { customerId, locationId: person.locationId, aktiv: true },', 'where: { customerId, aktiv: true },')]),  # soll: GEGENPROBE: Die Kollegin im Nachbarhaus
  ('Y208 ein Gerät, das noch auf sein Tablet wartet, zählt nicht', GD, [('locationId: person.locationId, aktiv: true },', 'locationId: person.locationId, aktiv: true, geheimnisHash: { not: null } },')]),  # soll: schon bevor ein Tablet verbunden ist
  ('Y209 ein ausgeschaltetes Gerät zählt weiter', GD, [('locationId: person.locationId, aktiv: true },', 'locationId: person.locationId },')]),  # soll: Ausgeschaltet zählt es nicht mehr
  ('Y210 die Auskunft für einen Zugang ohne Person hat ein Feld weniger', RP, [('pauseBis: null, geraetImHaus: false, min: PIN_MIN', 'pauseBis: null, min: PIN_MIN')]),  # soll: dieselben Felder wie die einer Fachkraft
  # Das Gerät im Zugriffsprotokoll
  ('Y211 das Protokoll nennt kein Gerät', RZ, [(_GERAET_IM_PROTOKOLL, 'geraet: null,')]),  # soll: nennt das Gerät beim Namen
  ('Y212 das Protokoll nennt die Kennung statt des Namens', RZ, [(_GERAET_IM_PROTOKOLL, 'geraet: z.geraetId,')]),  # soll: nennt das Gerät beim Namen
  ('Y213 ein Gerät, das es nicht mehr gibt, steht da wie „am eigenen Zugang"', RZ, [('?.bezeichnung ?? GERAET_UNBEKANNT : null,', '?.bezeichnung ?? null : null,')]),  # soll: Ein Gerät, das es nicht mehr gibt
  ('Y214 jede Zeile nennt ein Gerät', RZ, [('?.bezeichnung ?? GERAET_UNBEKANNT : null,', '?.bezeichnung ?? GERAET_UNBEKANNT : GERAET_UNBEKANNT,')]),  # soll: GEGENPROBE: Wo die Leitung an ihrem eigenen Zugang gelesen hat
  ('Y215 die Zeile trägt zusätzlich die Kennung des Geräts', RZ, [('mitKind: !!z.kindId,', 'mitKind: !!z.kindId, geraetId: z.geraetId,')]),  # soll: die Kennung des Geräts steht nirgends
]

# ── glb: im Browser, endet am ersten roten Check ─────────────────────────────────────────────────────────────────
GLB = [
  # 1. Ohne Gerät
  ('Y301 die Karte steht nicht in den Einstellungen', KE, [('      <KitaGruppengeraete />\n', '')]),  # soll: In den Einstellungen der Leitung steht die Karte
  ('Y302 ohne Gerät steht nichts da', KG, [('{d.geraete.length === 0 && !neu && (', '{false && (')]),  # soll: Ohne Gerät steht da: noch keines
  ('Y303 der Abschnitt über PINs steht immer da', KG, [('const mitPins = d.geraete.length > 0 || d.fachkraefte.length > 0', 'const mitPins = true')]),  # soll: von PINs steht nichts da
  ('Y304 die Karte für die eigene PIN steht bei jeder Fachkraft', KP, [('  if (!karte.zeigen) return null\n', '')]),  # soll: Bei der Fachkraft steht auf „Gruppe" nichts von einer PIN
  # 2. Ein Gerät anlegen
  ('Y305 das Formular fragt auch bei einem einzigen Haus nach dem Haus', KG, [('const mehrereHaeuser = d.standorte.length > 1', 'const mehrereHaeuser = d.standorte.length >= 1')]),  # soll: Bei einem einzigen Haus fragt das Formular nicht nach dem Haus
  ('Y306 das Namensfeld zeigt keinen Vorschlag', KG, [('placeholder={geraetevorschlag(gruppenname)}', 'placeholder=""')]),  # soll: Das Feld für den Namen zeigt den Vorschlag dazu
  ('Y307 leer gelassen geht ein leerer Name hinaus', KG, [('bezeichnung: geraetename(name, gruppenname) })', 'bezeichnung: name })')]),  # soll: Ohne etwas anzufassen angelegt
  ('Y308 abgeschickt wird der Zustand hinter dem Auswahlfeld — leer, solange niemand gewählt hat', KG, [(_SCHICKT, '{ unitId: gruppe, bezeichnung:')]),  # soll: Ohne etwas anzufassen angelegt
  ('Y309 das Blatt zeigt den Code nicht', KG, [('                {blatt.code}\n', "                {''}\n")]),  # soll: Das Blatt mit dem Code steht da
  ('Y310 die Frist in der Zeit des Rechners statt der von Berlin', GV, [("{ hour: '2-digit', minute: '2-digit', timeZone: BERLIN }", "{ hour: '2-digit', minute: '2-digit' }")]),  # soll: mit der Uhrzeit von Berlin
  ('Y371 das Datum in der Zeit des Rechners statt der von Berlin', GV, [("{ day: '2-digit', month: '2-digit', year: 'numeric', timeZone: BERLIN }", "{ day: '2-digit', month: '2-digit', year: 'numeric' }")]),  # soll: In der Liste: „verbunden", seit heute
  ('Y311 unter dem Code steht nicht, dass er ein einziges Mal gilt', GV, [(' Uhr) — und ein einziges Mal.`', ' Uhr).`')]),  # soll: dass er ein einziges Mal gilt
  ('Y312 die Adresse fürs Tablet behält „http://"', GV, [(_ADRESSE, r"ursprung.replace(/\/+$/, '')")]),  # soll: Die Adresse fürs Tablet steht zum Abtippen da
  ('Y313 das Blatt verschweigt, dass der Code nicht wiederkommt', KG, [('Der Code wird nicht noch einmal gezeigt. Wer ihn', 'Wer ihn')]),  # soll: dass der Code nicht noch einmal gezeigt wird
  ('Y314 die Zeile nennt den Gruppenraum nicht', KG, [("g.gruppe ? `Gruppenraum: ${g.gruppe}` : 'Die Gruppe gibt es nicht mehr',", 'null,')]),  # soll: mit dem Gruppenraum und BIS WANN
  ('Y315 die wartende Zeile nennt nicht, bis wann', GV, [("`Der Code gilt bis ${uhrzeit(bis)} Uhr.` : 'Der Code gilt noch.'", "'Der Code gilt noch.' : 'Der Code gilt noch.'")]),  # soll: mit dem Gruppenraum und BIS WANN
  ('Y316 die Zeile nennt das Haus auch bei einem einzigen', KG, [('mehrereHaeuser ? ortName(g.locationId) : null,', 'ortName(g.locationId),')]),  # soll: Bei einem einzigen Haus steht das Haus nicht in der Zeile
  ('Y317 der Code liegt im Speicher des Browsers', KG, [_SPEICHERT]),  # soll: Der Code steht nur auf dem Blatt
  ('Y318 nach dem Anlegen bleibt das Formular offen', KG, [("    setNeu(false); setName('')\n    zeigeCode(r)", "    setName('')\n    zeigeCode(r)")]),  # soll: Das Formular ist wieder zu
  ('Y319 auch für ein wartendes Gerät fragt „Neuer Code" nach', KG, [(_FRAGT_BEI_NEUEM_CODE, 'if (!window.confirm(')]),  # soll: kommt ein neuer Code ohne Rückfrage
  ('Y320 „Neuer Code" holt einen und zeigt ihn nicht', KG, [("    if (r.ok) zeigeCode(r)\n    else showToast(fehlertext(r.body, 'Es konnte kein neuer Code geholt werden.'), 'error')\n", "    if (!r.ok) showToast(fehlertext(r.body, 'Es konnte kein neuer Code geholt werden.'), 'error')\n")]),  # soll: kommt ein neuer Code ohne Rückfrage
  # 3. Das Tablet verbindet sich
  ('Y321 die Seite sieht alle zwei Sekunden nach', KG, [('const NACHSEHEN_MS = 5_000', 'const NACHSEHEN_MS = 2_000')]),  # soll: in elf Sekunden zweimal
  ('Y322 unter dem offenen Code sieht die Seite gar nicht nach', KG, [(_SIEHT_NACH, '    }, NACHSEHEN_MS)')]),  # soll: in elf Sekunden zweimal
  ('Y323 beim Nachsehen geht der Code vom Blatt verloren', KG, [(_SIEHT_NACH, "      if (document.visibilityState === 'visible') { void laden(); setBlatt(b => b && { ...b, code: '' }) }\n    }, NACHSEHEN_MS)")]),  # soll: das Blatt steht unverändert da
  ('Y324 das Blatt merkt nicht, dass das Tablet verbunden ist', GV, [('if (' + _VERBUNDEN + ') {', 'if (false) {')]),  # soll: Das Blatt der Leitung zeigt von selbst „verbunden"
  ('Y325 unter „verbunden" steht der Code noch da', KG, [("          {stand.art === 'wartet' ? (\n            <>", "          {stand.art === 'wartet' || stand.art === 'verbunden' ? (\n            <>")]),  # soll: der Code steht nirgends mehr
  ('Y326 die Zeile verschweigt, dass noch niemand entsperrt hat', GV, [("        : 'Seitdem hat es noch niemand entsperrt.',", "        : '',")]),  # soll: dass es noch niemand entsperrt hat
  ('Y327 verbunden — und die Seite sieht weiter nach', KG, [('    if (!wartet) return\n', '')]),  # soll: die Seite sieht nicht mehr nach
  ('Y328 wer eine PIN hat, steht erst da, wenn jemand eine hat', KG, [('const mitPins = d.geraete.length > 0 || d.fachkraefte.length > 0', 'const mitPins = d.fachkraefte.length > 0')]),  # soll: steht darunter, wer eine PIN hat: noch niemand
  ('Y329 eine Leitung ohne Person bekommt Felder für eine PIN', KP, [('{stand.moeglich && (\n        <form', '{true && (\n        <form')]),  # soll: bekommt keine Felder dafür
  ('Y330 „Fertig" räumt das Blatt nicht weg', KG, [('onClick={() => setBlatt(null)} data-kita="blatt-schliessen">', 'onClick={() => {}} data-kita="blatt-schliessen">')]),  # soll: „Fertig" räumt das Blatt weg
  # 4. Die Fachkraft legt ihre PIN fest
  ('Y331 bei der Fachkraft steht die Karte aufgeschlagen da', EG, [('<KitaPinKarte zugeklappt />', '<KitaPinKarte />')]),  # soll: zugeklappt, mit dem, was fehlt
  ('Y332 die Karte steht oben auf der Seite statt ganz unten', EG, [('      <Gruppenliste />\n', '      <KitaPinKarte zugeklappt />\n      <Gruppenliste />\n'), ('      <KitaTermine kompakt />\n\n      <KitaPinKarte zugeklappt />\n', '      <KitaTermine kompakt />\n')]),  # soll: Sie steht ganz unten
  ('Y333 ein PIN-Feld ist ein Passwortfeld', KP, [('name="pin-neu" type="text" inputMode="numeric"', 'name="pin-neu" type="password" inputMode="numeric"')]),  # soll: die KEINE Passwortfelder sind
  ('Y334 die Karte prüft nichts, bevor sie abschickt', KP, [('    if (!p.ok) { setMeldung(p.fehler); return }\n', '')]),  # soll: Eine Zahlenreihe, zweimal richtig getippt
  ('Y335 zwei verschiedene Eingaben gehen hinaus', GV, [('  if (pin !== wiederholung) return { ok: false, fehler: PIN_UNGLEICH }\n', '')]),  # soll: Zwei verschiedene Eingaben
  ('Y336 die Karte ist breiter als ein Telefon', KP, [(": 'bg-white rounded-2xl border border-gray-100 p-5 space-y-3'}", ": 'bg-white rounded-2xl border border-gray-100 p-5 space-y-3 min-w-[600px]'}")]),  # soll: Die Karte passt auf ein Telefon
  ('Y337 die Eingabetaste im zweiten Feld schickt nichts ab', KP, [('<input id="kita-pin-wdh" name="pin-wdh" type="text"', '<input id="kita-pin-wdh" name="pin-wdh" onKeyDown={e => { if (e.key === \'Enter\') e.preventDefault() }} type="text"')]),  # soll: mit Enter abgeschickt: genau EINE Anfrage
  # ZWEI Eingriffe (siehe oben): Das Formular schickt zweimal ab UND die Sicherung „eine Handlung zur Zeit" fehlt.
  ('Y339 die Eingabetaste schickt zweimal ab — ohne die Sicherung dagegen', KP, [('    if (beschaeftigt.current) return null\n', ''), ('e.preventDefault(); void festlegen() }}', 'e.preventDefault(); void festlegen(); void festlegen() }}')]),  # soll: mit Enter abgeschickt: genau EINE Anfrage
  ('Y340 nach dem Festlegen steht auf der Karte die Auskunft von vorher', KP, [('''    setStand(alt => alt && {
      ...alt, gesetzt: r.body.gesetzt === true, gesetztAm: r.body.gesetztAm ?? null, pauseBis: r.body.pauseBis ?? null,
    })
''', '')]),  # soll: Die Karte sagt: festgelegt, mit dem Datum
  ('Y341 nach dem Festlegen steht die PIN noch in den Feldern', KP, [("    setPin(''); setWdh('')\n    setStand(alt => alt && {\n      ...alt, gesetzt: r.body.gesetzt === true", "    setStand(alt => alt && {\n      ...alt, gesetzt: r.body.gesetzt === true")]),  # soll: Beide Felder sind wieder leer
  ('Y342 der Knopf zum Löschen fehlt', KP, [('            {stand.gesetzt && (\n              <Button size="sm" type="button" variant="ghost"', '            {false && (\n              <Button size="sm" type="button" variant="ghost"')]),  # soll: Die Knöpfe heißen jetzt
  ('Y343 das Haus der Person zählt nicht: ein Gerät irgendwo beim Träger genügt', GD, [('where: { customerId, locationId: person.locationId, aktiv: true },', 'where: { customerId, aktiv: true },')]),  # soll: GEGENPROBE: Die Kollegin im Haus ohne Gerät sieht die Zeile nicht
  # 5. Entsperrt
  ('Y344 zurück auf der Seite, liest die Leitung die Liste von vorhin', KG, [("const sichtbar = () => { if (document.visibilityState === 'visible') void laden() }", 'const sichtbar = () => {}')]),  # soll: Kommt die Leitung auf die Seite zurück
  ('Y345 „zuletzt benutzt" ohne Uhrzeit', GV, [('`Zuletzt benutzt am ${datum(zuletzt)} um ${uhrzeit(zuletzt)} Uhr.`', '`Zuletzt benutzt am ${datum(zuletzt)}.`')]),  # soll: wann es zuletzt benutzt wurde
  ('Y346 unter „Wer hat eine PIN?" steht nicht, seit wann', KG, [("{[z.seit, mehrereHaeuser ? ortName(p.locationId) : null].filter(Boolean).join(' · ')}", "{[mehrereHaeuser ? ortName(p.locationId) : null].filter(Boolean).join(' · ')}")]),  # soll: steht Greta — seit wann
  # 6. Die PIN entziehen, die eigene löschen
  ('Y347 die Rückfrage vor dem Entziehen sagt nicht, was mit dem offenen Tablet geschieht', KG, [('entziehen? Ein Tablet, das gerade mit dieser PIN offen ist, sperrt sich sofort. `', 'entziehen? `')]),  # soll: Vor dem Entziehen fragt die Seite nach
  ('Y348 abgebrochen wird die PIN trotzdem entzogen', KG, [('    if (!window.confirm(\n      `Die PIN von ${p.name} entziehen?', '    if (window.confirm(\n      `Die PIN von ${p.name} entziehen?')]),  # soll: Abgebrochen: Nichts ging hinaus, die PIN steht
  ('Y349 das Entziehen nennt die Person nicht', KG, [('`/api/kita/pin?employeeId=${encodeURIComponent(p.employeeId)}`', '`/api/kita/pin`')]),  # soll: genau eine Anfrage — für diese Person
  ('Y350 nach dem Entziehen steht die Liste von vorher da', KG, [("'Die PIN konnte nicht entzogen werden.'), 'error')\n    await laden()\n", "'Die PIN konnte nicht entzogen werden.'), 'error')\n")]),  # soll: In der Liste steht wieder: noch niemand
  ('Y351 abgebrochen wird die eigene PIN trotzdem gelöscht', KP, [("if (!window.confirm('Deine PIN löschen?", "if (window.confirm('Deine PIN löschen?")]),  # soll: „PIN löschen" fragt nach
  ('Y352 nach dem Löschen sagt die Karte weiter, es gebe eine PIN', KP, [('    setStand(alt => alt && { ...alt, gesetzt: false, gesetztAm: null, pauseBis: null })\n', '')]),  # soll: die eigene PIN ist fort, die Karte sagt es
  # 7. Ein neuer Code, ein abgelaufener
  ('Y353 für ein verbundenes Gerät fragt „Neuer Code" nicht nach', KG, [(_FRAGT_BEI_NEUEM_CODE, 'if (false && !window.confirm(')]),  # soll: Für ein VERBUNDENES Gerät fragt „Neuer Code" nach
  ('Y355 sagt der Server „abgelaufen", wartet das Blatt weiter', GV, [("  if (geraet.zustand === 'offen') return { art: 'abgelaufen', satz: 'Der Code gilt nicht mehr.' }\n", '')]),  # soll: Läuft der Code am Server ab, steht es auf dem Blatt
  ('Y356 die abgelaufene Zeile sagt nicht, womit es weitergeht', GV, [("bevor ein Tablet ihn eingelöst hat. Mit „Neuer Code“ geht es weiter.',", "bevor ein Tablet ihn eingelöst hat.',")]),  # soll: und womit es weitergeht
  ('Y357 auf dem abgelaufenen Blatt fehlt der Knopf für einen neuen Code', KG, [("{(stand.art === 'abgelaufen' || stand.art === 'ersetzt') && zumBlatt && (", '{false && zumBlatt && (')]),  # soll: Der Knopf auf dem Blatt holt einen neuen
  # 8. Ausschalten
  ('Y358 die Rückfrage vor dem Ausschalten sagt nicht, dass das Tablet abgemeldet wird', KG, [("${g.zustand === 'gekoppelt' ? 'Das verbundene Tablet wird sofort abgemeldet. ' : ''}", '')]),  # soll: „Ausschalten" fragt nach
  ('Y359 abgebrochen wird trotzdem ausgeschaltet', KG, [('    if (!window.confirm(\n      `„${g.bezeichnung}" ausschalten?', '    if (window.confirm(\n      `„${g.bezeichnung}" ausschalten?')]),  # soll: „Ausschalten" fragt nach
  ('Y360 das Blatt zum ausgeschalteten Gerät bleibt stehen', KG, [('      setBlatt(b => b?.geraetId === g.id ? null : b)\n', '')]),  # soll: Die Zeile ist fort und das Blatt dazu auch
  # 9. Mehrere Häuser
  ('Y361 wer mehrere Häuser sieht, wird nicht nach dem Haus gefragt', KG, [('const mehrereHaeuser = d.standorte.length > 1', 'const mehrereHaeuser = false')]),  # soll: Wer mehrere Häuser sieht, wählt zuerst das Haus
  ('Y362 zur Wahl stehen die Gruppen aller Häuser', KG, [('const gruppenHier = d.gruppen.filter(g => g.locationId === hier)', 'const gruppenHier = d.gruppen')]),  # soll: zeigt dann die Gruppen DIESES Hauses
  ('Y363 abgeschickt wird die Gruppe von vorhin, nicht die, die das Feld zeigt', KG, [(_SCHICKT, '{ unitId: gruppe || gewaehlt, bezeichnung:')]),  # soll: für die Gruppe, die das Feld ZEIGT
  ('Y364 ein getippter Name geht unaufgeräumt hinaus', GV, [(_NAME, 'return getippt || geraetevorschlag(gruppe)')]),  # soll: Ein getippter Name geht hinaus — aufgeräumt
  ('Y365 bei mehreren Häusern steht in der Zeile nicht, in welchem', KG, [('mehrereHaeuser ? ortName(g.locationId) : null,', 'null,')]),  # soll: Bei mehreren Häusern steht in der Zeile
  # 10. Das Zugriffsprotokoll
  ('Y366 das Protokoll zeigt das Gerät nicht', KF, [(_SPAN_GERAET, '{false && <span className="text-gray-500" data-kita="protokoll-geraet">')]),  # soll: Im Protokoll des Trägers steht bei der Liste, die am Tablet aufging
  ('Y367 an jeder Zeile des Protokolls steht „am Gruppengerät"', KF, [(_SPAN_GERAET, '{(z.geraet || true) && <span className="text-gray-500" data-kita="protokoll-geraet">')]),  # soll: So oft, wie in der Tabelle Zeilen ein Gerät nennen
  # 11. Die Frist zählt mit
  ('Y368 der Code ist auf dem Telefon zu groß für eine Zeile', KG, [('font-mono text-3xl sm:text-4xl font-bold tracking-[0.15em]', 'font-mono text-6xl font-bold tracking-[0.15em]')]),  # soll: Der Code steht in einer Zeile
  ('Y369 die Frist auf dem Blatt zählt nicht mit', KG, [('const uhr = setInterval(() => setJetzt(Date.now()), 1_000)', 'const uhr = setInterval(() => {}, 1_000)')]),  # soll: Eine Minute später steht da „noch 14 Minuten"
  ('Y370 ist die Frist um, wartet das Blatt weiter', GV, [("  if (frist.abgelaufen) return { art: 'abgelaufen', satz: frist.satz }\n", '')]),  # soll: Nach einer Viertelstunde: abgelaufen
]

# ── glz: im Browser, der ganze Lauf — der genannte Check muss UNTER den roten sein ──────────────────────────────
GLZ = [
  # ZWEI Eingriffe: Der Code wird im Speicher des Browsers aufbewahrt UND beim Laden von dort wieder gezeigt.
  ('Y401 der Code wird aufbewahrt und nach dem Neuladen wieder gezeigt', KG, [
    ('const [blatt, setBlatt] = useState<Codeblatt | null>(null)', "const [blatt, setBlatt] = useState<Codeblatt | null>(() => { try { return JSON.parse(sessionStorage.getItem('kita-blatt') ?? 'null') } catch { return null } })"),
    ('  const zumBlatt = blatt ? d?.geraete.find(g => g.id === blatt.geraetId) : undefined', "  useEffect(() => { try { if (blatt) sessionStorage.setItem('kita-blatt', JSON.stringify(blatt)) } catch {} }, [blatt])\n  const zumBlatt = blatt ? d?.geraete.find(g => g.id === blatt.geraetId) : undefined"),
  ]),  # soll: Neu geladen ist der Code fort
  ('Y402 die Karte der Leitung ist breiter als ihr Bildschirm', KG, [('    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" data-kita="gruppengeraete">', '    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4 min-w-[1500px]" data-kita="gruppengeraete">')]),  # soll: Die Karte der Leitung passt auf ihren Bildschirm
  ('Y403 die Seite der Leitung benutzt einen Weg des Tablets', KG, [("    const r = await anfrage('/api/kita/geraete', 'GET')\n    if (nummer !== folge.current) return\n", "    void anfrage('/api/geraet/sperren', 'POST')\n    const r = await anfrage('/api/kita/geraete', 'GET')\n    if (nummer !== folge.current) return\n")]),  # soll: haben nie einen Weg des Tablets benutzt
  ('Y404 die Karte der Leitung wirft beim Laden einen Fehler', KG, [('    void laden()\n    return abgebaut\n', "    void laden()\n    setTimeout(() => { throw new Error('Gegenprobe') }, 0)\n    return abgebaut\n")]),  # soll: Keine Seite hat einen Fehler geworfen
]

RUNDEN = {
  'gvm': (['npx', 'vitest', 'run', _TESTS + 'kita-geraeteverwaltung.test.ts'], GVM, {}, 'modul'),
  'aug': (['node', '--env-file=.env', 'pruefungen/au-kita-gruppengeraet.mjs'], AUG, _SOFORT, 'lauf'),
  'glb': (['node', '--env-file=.env', 'pruefungen/browser/kita-geraete-leitung.mjs'], GLB, _SOFORT, 'lauf'),
  'glz': (['node', '--env-file=.env', 'pruefungen/browser/kita-geraete-leitung.mjs'], GLZ, {}, 'lauf'),
}
