# -*- coding: utf-8 -*-
r"""§359 Die Gegenproben zur Abfrage, mit der eine offene Gruppenliste erfährt, dass sich etwas geändert hat —
eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Tests oder Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen
Grund ist nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Vier Runden:
  · `lsm` an der Regel (`listenstand.ts`), am Weg des Geräts (`geraet.ts`) und an den Wächtern über den Quelltext
    der beiden Schnittstellen und der Liste (`kita-listenstand.test.ts`) — Z001–Z080
  · `lsa` an der Schnittstelle (`aw-kita-listenstand.mjs`), endet am ersten roten Check — Z101–Z126; braucht den
    laufenden Server
  · `lsb` im Browser (`browser/kita-listenstand.mjs`), endet am ersten roten Check — Z201–Z243
  · `lsz` im Browser, der GANZE Lauf — Z301 (siehe unten)

WAS MAN BEIM LESEN WISSEN MUSS
  · Die Uhr der Browser-Prüfung wird GESTELLT (`clock.fastForward`): Ein Sprung löst einen fälligen Takt genau
    einmal aus, wie oft er in der Spanne auch fällig gewesen wäre. Ein ZU SCHNELLER Takt (Z017, Z064) zeigt sich
    im Browser deshalb nicht — nur ein zu langsamer (Z204). Dass es dreißig Sekunden sind, hält der Test an der
    Regel, dass die Seite den Takt der Regel nimmt, der Wächter.
  · Dass der Takt mit der Liste endet (Z063), zeigt sich auf dem Entwicklungsserver schon im ersten Abschnitt:
    Der baut jede Seite zur Probe zweimal auf, und ohne das Abräumen laufen dann zwei Takte nebeneinander
    (Z206, „Gefragt wurde genau ein Mal"). Im gebauten Programm gibt es diesen zweiten Aufbau nicht; dort hält es
    der Check „Zugeklappt fragt die Liste der Leitung nicht weiter". Diese Runde läuft gegen den
    Entwicklungsserver — der erste rote Check ist also der frühere.
  · Die Abfrage am Tablet ist DOPPELT gesichert: Die Seite schickt sie still hinaus (Z227 fällt am Kopf der
    Anfrage auf), und ihr Weg ist auf dem Server still, was immer die Anfrage von sich sagt (Z121 und Z122 fallen
    an der Schnittstelle auf). „Fünf Minuten ohne Berührung: Das Tablet sperrt" wird erst rot, wenn BEIDES fehlt
    — das sind zwei Dateien, und eine Zeile hier hat genau eine. Diese Gegenprobe ist von Hand gelaufen; was
    dabei herauskam, steht in `STAND.md` unter §359.
  · Z229 (neu geladen wird, als hätte jemand getippt) fiel zuerst am Tablet auf: Der Abruf ging nicht still
    hinaus. Seit die Knöpfe nach einem Abruf von selbst ruhen, fällt derselbe Fehler schon im zweiten Abschnitt
    auf — ein Abruf „wie getippt" lässt nichts ruhen. Den Check am Tablet hält seither Z243.
  · Z125 (die Uhrzeit des Abrufs steht im Inhalt) fällt dort auf, wo zwischen zwei verglichenen Abrufen die Minute
    umspringt — sicher erst in Abschnitt 6, der darauf wartet; springt sie früher, ist ein früherer Vergleich der
    erste rote. Beides ist derselbe Fehler am richtigen Ort.
  · Der Check am Ende der Browser-Prüfung, der über alle Abfragen des Telefons zusammenfasst, kann nie der ERSTE
    rote sein: Was den Notausgang immer mitschickt, fällt vorher an der Liste der Leitung auf (Z223). Für ihn
    gibt es die Runde `lsz` ohne „endet am ersten roten Check": Dort gilt die Gegenprobe als gefunden, wenn der
    genannte Check UNTER den roten ist. Das vergleicht kein Werkzeug; es ist von Hand nachzulesen.

WAS HIER NICHT STEHT, UND WARUM
  · „Dreimal gefragt: dreimal derselbe Stand", „Die Liste noch einmal geladen: derselbe Stand" und „Ohne
    Eingriff bleibt er, wie er ist" (Schnittstelle): Rot würden sie nur durch etwas, das sich von Abruf zu Abruf
    ändert — und das fällt einen Check früher auf, am Vergleich von Liste und Abfrage (Z103). Sie sind die
    Beobachtung, dass der Stand ruhig bleibt.
  · „Eine Abmeldung" und „Ein neues Kind" (Schnittstelle) sind weitere Beispiele derselben Regel wie die Buchung,
    der Heimweg und der Hinweis (Z107, Z109, Z110): Das Siegel geht über ALLES in der Liste. Die Regel selbst
    halten die Tests (Z001–Z008).
  · Dieselbe Tür (Schnittstelle, Abschnitte 4, 5 und 7): ohne Anmeldung, anderes Haus, kein Dienst, nicht
    eingestempelt, ohne den Kopf der Geräteseite, abgelaufen, Edition aus. Die Tür ist die der Liste
    (`requireKita`, `gruppenzugang`) — ein Fehler dort ist einer der Liste und hat seine Gegenproben in §328,
    §382 und §383. Dass die Abfrage DIESE Tür nimmt, Wort für Wort, hält der Wächter (Z030, Z031); an der
    Schnittstelle zeigen es Z114 bis Z116.
  · „… und die Zeile des Geräts sagt nicht, es sei eben benutzt worden": Geschrieben wird `zuletztAm` nur mit dem
    Verlängern — der Check ist die Folge des vorigen (Z121, Z122).
  · „… und das Rädchen am Knopf zum Neuladen steht" (Browser, Abschnitt 6): Im Browser kommt die ÄLTERE Antwort
    zuletzt; das Rädchen bliebe nur hängen, wenn es gar nicht mehr anhielte. Den umgekehrten Fall — die ältere
    kommt zuerst, und das Rädchen muss weiterlaufen, bis die jüngere da ist — hält der Wächter (Z066).
  · Dass eine überholte ANTWORT DER ABFRAGE verfällt und dass während einer Buchung nicht gefragt wird: Den
    Augenblick kann am laufenden Programm niemand herstellen. Es gibt die Wächter (Z055, Z056, Z058, Z059).
  · Dass JEDER Knopf im offenen Blatt des Kindes ruht: Im Browser mitgeschrieben werden die Knöpfe der Zeilen
    (Z234–Z237), der Knopf zum Durchzählen (Z239) und im Blatt der EINE Knopf zum Kommen (Z240). Die übrigen
    Knöpfe des Blatts — gehen, abmelden, die Meldung der Eltern bestätigen — hängen an derselben Angabe; dass das
    Blatt sie bekommt, hält der Wächter (Z075), dass jeder Knopf darin an ihr hängt, zeigt keine Prüfung.
  · Dass die Abfrage keinen Lauf „nicht erschienen" auslöst: Der Lauf ist gedrosselt und von außen nicht zu
    sehen. Es gibt den Wächter (Z033).
  · Ein echtes Tablet, ein echtes Telefon; ein Browser, der im Hintergrund die Uhr anhält.
"""

LS = 'src/lib/kita/listenstand.ts'
LI = 'src/lib/kita/listeninhalt.ts'
SR = 'src/app/api/kita/gruppe/stand/route.ts'
LR = 'src/app/api/kita/gruppe/route.ts'
GE = 'src/lib/kita/geraet.ts'
GZ = 'src/lib/kita/geraetezugang.ts'
GL = 'src/components/kita/Gruppenliste.tsx'

_TESTS = 'src/lib/__tests__/'
_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}

# ── die Regel ───────────────────────────────────────────────────────────────
_AUSGENOMMEN = "export const NICHT_IM_STAND: readonly string[] = ['jetzt', 'stand']"
_SORTIERT = 'Object.keys(feld).sort().map('
_ABGEWIESEN = 'return status === 401 || status === 403 || status === 423'
_FOLGE = "return stand === gezeigt ? 'nichts' : 'laden'"
_ABSAGE = "if (abgewiesen(status)) return 'laden'"
_STOERUNG = "if (status !== 200) return 'nichts'"
_TAKTZAHL = 'export const STAND_ABFRAGE_SEKUNDEN = 30'
_RUHT = 'return vonSelbst && !!gezeigt && neu !== gezeigt'

# ── der Weg des Geräts ──────────────────────────────────────────────────────
_WEG = "  { methode: 'GET', pfad: '/api/kita/gruppe/stand', wozu: 'nachsehen, ob sich an der Liste etwas geändert hat', still: true },\n"
_LISTENWEG = "{ methode: 'GET', pfad: '/api/kita/gruppe', wozu: 'die Liste der Gruppe öffnen' },"
_WEG_STILL = 'return geraeteweg(methode, pfad)?.still === true'
_GZ_STILL = 'const still = req.headers.get(GERAET_KOPF) === GERAET_STILL || geraetewegStill(req.method, req.nextUrl.pathname)'

# ── die beiden Schnittstellen ───────────────────────────────────────────────
_EINFUHR = "import { requireKita, gruppenzugang, KITA_TEAM } from '@/lib/kita/zugang'"
_MIT_FESTHALTEN = "import { requireKita, gruppenzugang, zugriffFesthalten, KITA_TEAM } from '@/lib/kita/zugang'"
_INHALT = '  const { inhalt } = await listeninhalt(k, z)\n'
_ANTWORT = 'return NextResponse.json({ stand: listenstand(inhalt) })'
_LISTE_SIEGELT = 'jetzt: uhrzeit, stand: listenstand(inhalt) })'
_FESTHALTEN = "  await zugriffFesthalten(k, z.weg === 'notausgang' ? 'notausgang' : 'liste', {\n    unitId: z.unit.id,\n  })\n"
_SIEGELT = '.update(standgrundlage(inhalt))'
_ENDE_INHALT = '    ...liste,\n  }\n  return { inhalt, uhrzeit }'

# Dieselben Fehler stehen in mehreren Runden — einmal am Wächter, einmal am lebenden Programm.
_HAELT_FEST = [(_EINFUHR, _MIT_FESTHALTEN),
               (_INHALT, _INHALT + "  await zugriffFesthalten(k, 'liste', { unitId: z.unit.id })\n")]
_OHNE_NOTAUSGANG = [("    notausgang: searchParams.get('notausgang') === '1',\n", '')]
_GIBT_GRUPPE = [(_ANTWORT, 'return NextResponse.json({ stand: listenstand(inhalt), gruppe: inhalt.gruppe })')]
_LISTE_ANDERS = [(_LISTE_SIEGELT, 'jetzt: uhrzeit, stand: listenstand({ gruppe: inhalt.gruppe }) })')]
_LISTE_OHNE_PROTOKOLL = [(_FESTHALTEN, '')]

# ── die Liste ───────────────────────────────────────────────────────────────
_FRAGE = r'''const r = await abruf(`/api/kita/gruppe/stand?${frage}`, undefined, { vonSelbst: true })'''
_NICHT = "if (!gezeigt || unterwegs || offeneAbrufe.current > 0 || arbeitetRef.current || document.visibilityState !== 'visible') return"
_UEBERHOLT = 'if (abgebaut || nummer !== gefragt.current || arbeitetRef.current) return'
_LADEN = '          await laden(undefined, true)\n'
_WINK = '          onAenderungRef.current?.()\n'
_OHNE_NETZ = '      } catch {\n        // Ohne Netz bleibt die Liste stehen; die nächste Abfrage versucht es wieder.\n'
_TAKT = 'const takt = setInterval(() => void fragen(), STAND_ABFRAGE_SEKUNDEN * 1000)'
_ABBAU = 'return () => { abgebaut = true; clearInterval(takt) }'
_GRUPPE_MIT = "        if (unitId) frage.set('unitId', unitId)\n        if (notausgangRef.current)"
_NOT_MIT = "        if (notausgangRef.current) frage.set('notausgang', '1')\n"
_SICHTBAR = "const sichtbar = () => { if (document.visibilityState === 'visible') void laden(undefined, true) }"
_AELTERE = '      if (nummer < angewandt.current) return\n'
_RUHT_HIER = '        if (ruhtNachAbruf(vonSelbst, standRef.current, d.stand)) innehalten()\n'
_PAUSE_ENDET = '    innehaltenBis.current = setTimeout(() => setHaeltInne(false), INNEHALTEN_MS)\n'

_NICHT_STILL_GEFRAGT = [(_FRAGE, r'''const r = await abruf(`/api/kita/gruppe/stand?${frage}`)''')]
_FRAGT_LISTE = [(_FRAGE, r'''const r = await abruf(`/api/kita/gruppe?${frage}`, undefined, { vonSelbst: true })''')]
_OHNE_GRUPPE = [(_GRUPPE_MIT, '        if (notausgangRef.current)')]
_OHNE_NOT = [(_NOT_MIT, '')]
_IM_HINTERGRUND = [(_NICHT, 'if (!gezeigt || unterwegs || offeneAbrufe.current > 0 || arbeitetRef.current) return')]
_OHNE_LISTE = [(_NICHT, "if (unterwegs || offeneAbrufe.current > 0 || arbeitetRef.current || document.visibilityState !== 'visible') return")]
_WAEHREND_ABRUF = [(_NICHT, "if (!gezeigt || unterwegs || arbeitetRef.current || document.visibilityState !== 'visible') return")]
_IMMER_UNTERWEGS = [('      offeneAbrufe.current--\n', '')]
_OHNE_WINK = [(_WINK, '')]
_WIE_GETIPPT = [(_LADEN, '          await laden()\n')]
_OHNE_ABBAU = [(_ABBAU, 'return () => { abgebaut = true }')]
_AELTERE_GILT = [(_AELTERE, '')]
_IMMER_NOT = [(_NOT_MIT, "        frage.set('notausgang', '1')\n")]
_RUHT_BEIM_HOLEN = [(_RUHT_HIER, ''),
                    ("    setLaedt(true)\n    setFehler('')\n", "    setLaedt(true)\n    if (vonSelbst) innehalten()\n    setFehler('')\n")]
_PAUSE_OHNE_ENDE = [(_PAUSE_ENDET, '')]
# Heruntergezählt wird nur noch, wenn eine Antwort kam — nicht mehr im `finally`.
_SCHEITERN_BLEIBT = [('    } catch {\n      if (nummer >= angewandt.current) setFehler(', '      offeneAbrufe.current--\n    } catch {\n      if (nummer >= angewandt.current) setFehler('),
                     ('    } finally {\n      offeneAbrufe.current--\n', '    } finally {\n')]
_PAUSE_KURZ = [(_PAUSE_ENDET, '    innehaltenBis.current = setTimeout(() => setHaeltInne(false), 50)\n')]
_SCHLIESSEN_RUHT_NICHT = [('        if (ruhtNachAbruf(vonSelbst, standRef.current, undefined)) innehalten()\n', '')]
_NOT_RUHT_NICHT = [('data-kita="notausgang" disabled={haeltInne}', 'data-kita="notausgang"')]
_LISTE_GESTOERT = "        setZu(null)\n        setFehler(fehlertext(d, 'Die Liste konnte nicht geladen werden.'))\n"
# Der Abruf der Liste sagt am Gerät nicht mehr, dass niemand getippt hat — geruht wird weiter.
_LISTE_NICHT_STILL = [('const r = await abruf(`/api/kita/gruppe?${frage}`, undefined, { vonSelbst })',
                       'const r = await abruf(`/api/kita/gruppe?${frage}`, undefined, { vonSelbst: false })')]


# ══ lsm: die Regel, der Weg des Geräts, die Wächter ═════════════════════════
LSM = [
  # — worüber das Siegel geht —
  ('Z001 Die Uhrzeit des Abrufs geht in den Stand ein', LS,
   [(_AUSGENOMMEN, "export const NICHT_IM_STAND: readonly string[] = ['stand']")]),  # soll: die Uhrzeit des Abrufs gehört nicht dazu
  ('Z002 Das Siegel selbst geht in den Stand ein', LS,
   [(_AUSGENOMMEN, "export const NICHT_IM_STAND: readonly string[] = ['jetzt']")]),  # soll: das Siegel selbst gehört nicht dazu
  ('Z003 Ein drittes Feld ist ausgenommen (der Weg)', LS,
   [(_AUSGENOMMEN, "export const NICHT_IM_STAND: readonly string[] = ['jetzt', 'stand', 'weg']")]),  # soll: ausgenommen sind genau diese zwei
  ('Z004 Ausgenommen wird auf jeder Ebene, nicht nur auf der obersten', LS,
   [(_SORTIERT, 'Object.keys(feld).filter(name => !NICHT_IM_STAND.includes(name)).sort().map(')]),  # soll: ausgenommen ist nur die oberste Ebene
  ('Z005 Die Felder werden nicht sortiert', LS,
   [(_SORTIERT, 'Object.keys(feld).map(')]),  # soll: die Reihenfolge der FELDER ist es nicht
  ('Z006 Eine Aufzählung wird sortiert', LS,
   [("wert.map(einheitlich).join(',')", "wert.map(einheitlich).sort().join(',')")]),  # soll: die Reihenfolge einer Aufzählung ist Inhalt
  ('Z007 Die Namen der Felder fehlen', LS,
   [('${JSON.stringify(name)}:${einheitlich(feld[name])}', '${einheitlich(feld[name])}')]),  # soll: die Schreibweise: jeder Name
  ('Z008 Gesiegelt wird, was im Speicher steht, nicht, was über die Leitung geht', LS,
   [('return einheitlich(JSON.parse(JSON.stringify(ohne)))', 'return einheitlich(ohne)')]),  # soll: es zählt, was über die Leitung ginge

  # — was die Liste nach einer Abfrage tut —
  ('Z009 Eine Absage wegen des Dienstes (403) gilt nicht als Absage', LS,
   [(_ABGEWIESEN, 'return status === 401 || status === 423')]),  # soll: abgewiesen — nicht angemeldet
  ('Z010 Auch 404 gilt als Absage', LS,
   [(_ABGEWIESEN, 'return status === 401 || status === 403 || status === 404 || status === 423')]),  # soll: abgewiesen sind genau diese drei
  ('Z011 Derselbe Stand lädt neu', LS, [(_FOLGE, "return 'laden'")]),  # soll: derselbe Stand: nichts
  ('Z012 Ein anderer Stand lädt nicht neu', LS, [(_FOLGE, "return 'nichts'")]),  # soll: ein anderer Stand: neu laden
  ('Z013 Eine Absage lädt nicht neu', LS,
   [(_ABSAGE, "if (abgewiesen(status)) return 'nichts'")]),  # soll: abgewiesen — nicht angemeldet
  ('Z014 Jede Störung lädt neu', LS,
   [(_STOERUNG, "if (status !== 200) return 'laden'")]),  # soll: ein Server, der die Abfrage nicht kennt
  ('Z015 Eine Antwort ohne Stand lädt neu', LS,
   [("  if (typeof stand !== 'string' || stand === '') return 'nichts'\n", '')]),  # soll: eine Antwort ohne brauchbaren Stand
  ('Z016 Auch ohne Liste auf dem Bildschirm folgt etwas', LS,
   [("  if (!gezeigt) return 'nichts'\n", '')]),  # soll: ohne eine Liste auf dem Bildschirm folgt nie etwas
  ('Z017 Gefragt wird alle zehn Sekunden', LS,
   [(_TAKTZAHL, 'export const STAND_ABFRAGE_SEKUNDEN = 10')]),  # soll: gefragt wird alle halbe Minute

  # — wann die Knöpfe ruhen —
  ('Z018 Die Knöpfe ruhen auch nach einem Abruf, den jemand ausgelöst hat', LS,
   [(_RUHT, 'return !!gezeigt && neu !== gezeigt')]),  # soll: nicht nach einem Abruf, den jemand ausgelöst hat
  ('Z019 Die Knöpfe ruhen auch, wenn die Liste dieselbe geblieben ist', LS,
   [(_RUHT, 'return vonSelbst && !!gezeigt')]),  # soll: nicht, wenn die Liste dieselbe geblieben ist
  ('Z025 Die Knöpfe ruhen auch, wenn vorher keine Liste dastand', LS,
   [(_RUHT, 'return vonSelbst && neu !== gezeigt')]),  # soll: nicht, wenn vorher keine Liste dastand
  ('Z026 Die Knöpfe ruhen nie', LS, [(_RUHT, 'return false')]),  # soll: nach einem Abruf von selbst, der eine andere Liste gebracht hat
  ('Z027 Eine Liste ohne Stand gilt als unverändert', LS,
   [(_RUHT, 'return vonSelbst && !!gezeigt && !!neu && neu !== gezeigt')]),  # soll: eine neue Liste ohne Stand
  ('Z028 Die Pause dauert keine Zeit', LS,
   [('export const INNEHALTEN_MS = 700', 'export const INNEHALTEN_MS = 0')]),  # soll: sieben Zehntelsekunden

  # — der Weg des Gruppengeräts —
  ('Z020 Der Weg zur Abfrage steht nicht unter den Wegen des Geräts', GE, [(_WEG, '')]),  # soll: er steht in der Liste der Wege
  ('Z021 Der Weg zur Abfrage ist nicht still', GE,
   [("geändert hat', still: true },", "geändert hat' },")]),  # soll: er ist still: Auf ihm wird nie verlängert
  ('Z022 Auch die Liste ist still', GE,
   [(_LISTENWEG, "{ methode: 'GET', pfad: '/api/kita/gruppe', wozu: 'die Liste der Gruppe öffnen', still: true },")]),  # soll: er ist der EINZIGE stille Weg
  ('Z023 Still ist der Weg mit jeder Methode', GE,
   [(_WEG_STILL, "return geraeteweg('GET', pfad)?.still === true")]),  # soll: was nicht in der Liste steht, ist nicht still
  ('Z024 Jeder Weg des Geräts ist still', GE,
   [(_WEG_STILL, 'return geraeteweg(methode, pfad) !== undefined')]),  # soll: er ist der EINZIGE stille Weg

  # — WÄCHTER: die Abfrage auf dem Server —
  ('Z030 Die Abfrage kennt den Notausgang nicht', SR, _OHNE_NOTAUSGANG),  # soll: sie geht durch dieselbe Tür wie die Liste
  ('Z031 Die Abfrage steht nur der Leitung offen', SR,
   [(_EINFUHR, "import { requireKita, gruppenzugang, KITA_LEITUNG } from '@/lib/kita/zugang'"),
    ('const k = await requireKita(req, KITA_TEAM)', 'const k = await requireKita(req, KITA_LEITUNG)')]),  # soll: sie geht durch dieselbe Tür wie die Liste
  ('Z032 Die Abfrage hält den Zugriff fest', SR, _HAELT_FEST),  # soll: sie hält nichts fest, löst keinen Lauf aus
  ('Z033 Die Abfrage stößt den Lauf „nicht erschienen“ an', SR,
   [(_EINFUHR, _EINFUHR + "\nimport { nichtErschienenPruefen } from '@/lib/kita/nichterschienen-lauf'"),
    (_INHALT, '  await nichtErschienenPruefen(k.customerId, new URL(req.url).origin).catch(() => {})\n' + _INHALT)]),  # soll: sie hält nichts fest, löst keinen Lauf aus
  ('Z034 Die Abfrage gibt die Gruppe mit zurück', SR, _GIBT_GRUPPE),  # soll: zurück kommt der Stand und sonst nichts
  ('Z035 Die Liste siegelt etwas anderes, als sie zeigt', LR, _LISTE_ANDERS),  # soll: die Liste stößt weiter den Lauf an
  ('Z036 Die Liste hält das Öffnen nicht mehr fest', LR, _LISTE_OHNE_PROTOKOLL),  # soll: die Liste stößt weiter den Lauf an
  ('Z037 Die Liste stößt den Lauf nicht mehr an', LR,
   [('await nichtErschienenPruefen(k.customerId, getAppOrigin(req)).catch(', 'await Promise.resolve().catch(')]),  # soll: die Liste stößt weiter den Lauf an
  ('Z039 Das Siegel ist eine bloße Prüfsumme, ohne Schlüssel', LI,
   [("import { createHmac } from 'crypto'", "import { createHash } from 'crypto'"),
    ("return createHmac('sha256', kitaSiegelschluessel('listenstand'))", "return createHash('sha256')")]),  # soll: das Siegel braucht den Schlüssel des Servers
  ('Z040 Das Siegel nimmt den Schlüssel eines anderen Zwecks', LI,
   [("kitaSiegelschluessel('listenstand')", "kitaSiegelschluessel('geraet')")]),  # soll: das Siegel braucht den Schlüssel des Servers
  ('Z041 Am Gerät entscheidet nur, was die Anfrage von sich sagt', GZ,
   [(_GZ_STILL, 'const still = req.headers.get(GERAET_KOPF) === GERAET_STILL')]),  # soll: am Gerät verlängert ein stiller Weg nie

  # — WÄCHTER: die Abfrage in der Liste —
  ('Z050 Die Abfrage geht nicht still hinaus', GL, _NICHT_STILL_GEFRAGT),  # soll: gefragt wird nach dem Stand, nicht nach der Liste
  ('Z051 Gefragt wird nach der ganzen Liste', GL, _FRAGT_LISTE),  # soll: gefragt wird nach dem Stand, nicht nach der Liste
  ('Z052 Die Abfrage schickt die Gruppe nicht mit', GL, _OHNE_GRUPPE),  # soll: mit denselben Angaben wie die Liste
  ('Z053 Die Abfrage schickt den Notausgang nicht mit', GL, _OHNE_NOT),  # soll: mit denselben Angaben wie die Liste
  ('Z054 Gefragt wird auch im Hintergrund', GL, _IM_HINTERGRUND),  # soll: nicht ohne Liste, nicht im Hintergrund
  ('Z055 Gefragt wird auch während einer Buchung', GL,
   [(_NICHT, "if (!gezeigt || unterwegs || offeneAbrufe.current > 0 || document.visibilityState !== 'visible') return")]),  # soll: nicht ohne Liste, nicht im Hintergrund
  ('Z056 Zwei Abfragen können zugleich unterwegs sein', GL,
   [(_NICHT, "if (!gezeigt || offeneAbrufe.current > 0 || arbeitetRef.current || document.visibilityState !== 'visible') return")]),  # soll: nicht ohne Liste, nicht im Hintergrund
  ('Z057 Gefragt wird auch ohne Liste', GL, _OHNE_LISTE),  # soll: nicht ohne Liste, nicht im Hintergrund
  ('Z058 Eine überholte Antwort gilt noch', GL,
   [(_UEBERHOLT, 'if (abgebaut || arbeitetRef.current) return')]),  # soll: eine Antwort, die von einem Abruf oder einer Buchung überholt wurde
  ('Z059 Eine Antwort, die während einer Buchung kommt, gilt', GL,
   [(_UEBERHOLT, 'if (abgebaut || nummer !== gefragt.current) return')]),  # soll: eine Antwort, die von einem Abruf oder einer Buchung überholt wurde
  ('Z060 Der Wink an die Übersicht fehlt', GL, _OHNE_WINK),  # soll: was folgt, sagt die Regel
  ('Z061 Neu geladen wird, als hätte jemand getippt', GL, _WIE_GETIPPT),  # soll: was folgt, sagt die Regel
  ('Z062 Die Seite entscheidet selbst, statt die Regel zu fragen', GL,
   [("if (abfragefolge(gezeigt, r.status, d.stand) === 'laden') {", 'if (d.stand !== gezeigt) {')]),  # soll: was folgt, sagt die Regel
  ('Z063 Der Takt endet nicht mit der Liste', GL, _OHNE_ABBAU),  # soll: der Takt ist der der Regel
  ('Z064 Die Seite hat ihren eigenen Takt', GL,
   [(_TAKT, 'const takt = setInterval(() => void fragen(), 15000)')]),  # soll: der Takt ist der der Regel
  ('Z065 Von zwei Antworten der Liste gilt die, die zuletzt kommt', GL, _AELTERE_GILT),  # soll: von zwei Antworten der Liste gilt die auf die spätere Frage
  ('Z066 Das Rädchen steht, sobald IRGENDEIN Abruf zurück ist', GL,
   [('if (nummer === gefragt.current) setLaedt(false)', 'setLaedt(false)')]),  # soll: von zwei Antworten der Liste gilt die auf die spätere Frage
  ('Z067 Gefragt wird auch, während die Liste selbst geholt wird', GL, _WAEHREND_ABRUF),  # soll: nicht ohne Liste, nicht im Hintergrund
  ('Z068 Ein Abruf der Liste gilt für immer als unterwegs', GL, _IMMER_UNTERWEGS),  # soll: unterwegs ist ein Abruf der Liste von der Frage bis zur Antwort
  ('Z069 Ein Abruf, der scheitert, gilt für immer als unterwegs', GL, _SCHEITERN_BLEIBT),  # soll: unterwegs ist ein Abruf der Liste von der Frage bis zur Antwort
  ('Z071 Geruht wird schon, während die Liste geholt wird', GL, _RUHT_BEIM_HOLEN),  # soll: geruht wird MIT der neuen Liste
  ('Z072 Die Seite entscheidet selbst, wann geruht wird', GL,
   [(_RUHT_HIER, '        if (vonSelbst) innehalten()\n')]),  # soll: geruht wird MIT der neuen Liste
  ('Z073 Die Pause endet nie', GL, _PAUSE_OHNE_ENDE),  # soll: die Pause dauert, wie die Regel sagt
  ('Z074 Die Pause hat ihre eigene Dauer', GL, _PAUSE_KURZ),  # soll: die Pause dauert, wie die Regel sagt
  ('Z075 Im Blatt des Kindes ruhen die Knöpfe nicht', GL,
   [('notausgang={notausgang} arbeitet={arbeitet || haeltInne} meldung', 'notausgang={notausgang} arbeitet={arbeitet} meldung')]),  # soll: sie gilt für jeden Knopf, der bucht
  ('Z076 Beim Durchzählen ruht der Knopf nicht', GL,
   [('disabled={arbeitet || haeltInne || offeneMeldungen > 0}', 'disabled={arbeitet || offeneMeldungen > 0}')]),  # soll: sie gilt für jeden Knopf, der bucht
  ('Z077 Schließt sich die Liste von selbst, ruht nichts', GL, _SCHLIESSEN_RUHT_NICHT),  # soll: schließt sich die Liste von selbst, ruht der Knopf zum Notausgang
  ('Z078 Der Knopf zum Notausgang ruht nicht mit', GL, _NOT_RUHT_NICHT),  # soll: schließt sich die Liste von selbst, ruht der Knopf zum Notausgang
  ('Z079 Auch bei einer Störung wird geruht', GL,
   [(_LISTE_GESTOERT, _LISTE_GESTOERT.replace('        setFehler(', '        innehalten()\n        setFehler('))]),  # soll: angehalten wird an genau diesen zwei Stellen
  ('Z080 Die Pause wird am Zeitgeber vorbei gestellt', GL,
   [(_LISTE_GESTOERT, _LISTE_GESTOERT.replace('        setFehler(', '        setHaeltInne(true)\n        setFehler('))]),  # soll: angehalten wird an genau diesen zwei Stellen
]


# ══ lsa: an der Schnittstelle ════════════════════════════════════════════════
LSA = [
  ('Z101 Die Liste nennt keinen Stand', LR, [(_LISTE_SIEGELT, 'jetzt: uhrzeit })')]),  # soll: Die Liste der Leitung trägt einen Stand
  ('Z102 Der Stand hat nur 16 Zeichen', LI,
   [(".digest('hex').slice(0, 32)", ".digest('hex').slice(0, 16)")]),  # soll: Die Liste der Leitung trägt einen Stand
  ('Z103 Die Liste siegelt etwas anderes als die Abfrage', LR, _LISTE_ANDERS),  # soll: Die Abfrage antwortet (200) und nennt denselben Stand wie die Liste
  ('Z104 Die Abfrage gibt die Gruppe mit zurück', SR, _GIBT_GRUPPE),  # soll: In ihrer Antwort steht der Stand und sonst nichts
  ('Z106 Gesiegelt wird nur der Weg — jede Gruppe hat denselben Stand', LI,
   [(_SIEGELT, '.update(standgrundlage({ weg: inhalt.weg }))')]),  # soll: Die Gruppe nebenan hat ihren eigenen Stand
  ('Z107 Gesiegelt wird nur die Gruppe, nicht ihre Kinder', LI,
   [(_SIEGELT, '.update(standgrundlage({ gruppe: inhalt.gruppe }))')]),  # soll: Anni kommt: Der Stand ist ein anderer
  ('Z108 In den Stand geht ein, wie viele Buchungen der ganze Träger hat', LI,
   [(_ENDE_INHALT, '    ...liste,\n    imHaus: await prisma.kindAufenthalt.count({ where: { customerId: k.customerId } }),\n  }\n  return { inhalt, uhrzeit }')]),  # soll: Eine Buchung in der Gruppe nebenan ändert den Stand DIESER Gruppe nicht
  ('Z109 Die Art des Heimwegs geht nicht ins Siegel', LI,
   [(_SIEGELT, r'''.update(standgrundlage(inhalt).replace(/"art":"[a-z]+"/g, ''))''')]),  # soll: gilt nicht mehr (§356): Der Stand ist ein anderer
  ('Z110 Ein Hinweis geht nicht ins Siegel', LI,
   [(_SIEGELT, r'''.update(standgrundlage(inhalt).replace(/"hinweis":("[^"]*"|null)/g, ''))''')]),  # soll: Ein Hinweis am Kind: Der Stand ist ein anderer
  ('Z111 Die Abfrage hält den Zugriff fest', SR, _HAELT_FEST),  # soll: Fünf Abfragen (alle 200): keine Zeile mehr im Zugriffsprotokoll
  ('Z113 Die Liste hält das Öffnen nicht mehr fest', LR, _LISTE_OHNE_PROTOKOLL),  # soll: Die Liste selbst steht mit jedem Abruf im Protokoll
  ('Z114 Die Abfrage macht aus jeder Absage ein 403', SR,
   [('if (!z.offen) return z.antwort', "if (!z.offen) return NextResponse.json({ error: 'zu' }, { status: 403 })")]),  # soll: Die Leitung ohne Gruppe: 400
  ('Z115 Die Abfrage kennt den Notausgang nicht', SR, _OHNE_NOTAUSGANG),  # soll: Mit dem Notausgang gefragt: Die Abfrage antwortet (200)
  ('Z116 Die Abfrage über den Notausgang wird als gebrauchter Notausgang vermerkt', SR,
   [(_EINFUHR, _MIT_FESTHALTEN),
    (_INHALT, _INHALT + "  if (z.weg === 'notausgang') await zugriffFesthalten(k, 'notausgang', { unitId: z.unit.id })\n")]),  # soll: ist er damit nicht: kein Eintrag
  ('Z120 Der Weg zur Abfrage steht nicht unter den Wegen des Geräts', GE, [(_WEG, '')]),  # soll: Gesperrt: Die Abfrage bekommt 423
  ('Z121 Der Weg zur Abfrage ist nicht still', GE,
   [("geändert hat', still: true },", "geändert hat' },")]),  # soll: NICHT still gefragt
  ('Z122 Am Gerät entscheidet nur, was die Anfrage von sich sagt', GZ,
   [(_GZ_STILL, 'const still = req.headers.get(GERAET_KOPF) === GERAET_STILL')]),  # soll: NICHT still gefragt
  ('Z123 Am Gerät hält die Abfrage den Zugriff fest', SR,
   [(_EINFUHR, _MIT_FESTHALTEN),
    (_INHALT, _INHALT + "  if (k.geraet) await zugriffFesthalten(k, 'liste', { unitId: z.unit.id })\n")]),  # soll: Im Zugriffsprotokoll steht zu den vier Abfragen am Gerät nichts
  ('Z124 Auch die Liste ist am Gerät still', GE,
   [(_LISTENWEG, "{ methode: 'GET', pfad: '/api/kita/gruppe', wozu: 'die Liste der Gruppe öffnen', still: true },")]),  # soll: Die Liste, von einem Menschen geholt, stellt wieder auf fünf Minuten
  ('Z125 Die Uhrzeit des Abrufs steht im Inhalt — unter einem anderen Namen', LI,
   [(_ENDE_INHALT, '    ...liste,\n    um: uhrzeit,\n  }\n  return { inhalt, uhrzeit }')]),  # soll: Wo niemand fällig wird, ist der Stand derselbe geblieben
  ('Z126 Wer fällig wird, ändert den Stand nicht', LI,
   [(_SIEGELT, r'''.update(standgrundlage(inhalt).replace(/"nichtErschienen":(\{[^}]*\}|null|\d+)/g, ''))''')]),  # soll: Im Haus nebenan ist der Stand ein anderer
]


# ══ lsb: im Browser, endet am ersten roten Check ═════════════════════════════
LSB = [
  # — 1. am Telefon —
  ('Z201 Die offene Liste fragt nie', GL,
   [(_TAKT, 'const takt = setInterval(() => {}, STAND_ABFRAGE_SEKUNDEN * 1000)')]),  # soll: Eine halbe Minute später fragt die offene Liste nach dem Stand
  ('Z202 Gefragt wird nach der ganzen Liste', GL, _FRAGT_LISTE),  # soll: Eine halbe Minute später fragt die offene Liste nach dem Stand
  ('Z204 Gefragt wird nur einmal in der Minute', LS,
   [(_TAKTZAHL, 'export const STAND_ABFRAGE_SEKUNDEN = 60')]),  # soll: Eine halbe Minute später fragt die offene Liste nach dem Stand
  ('Z205 Bei jeder Abfrage wird die Liste neu geholt', LS, [(_FOLGE, "return 'laden'")]),  # soll: Die Liste selbst wurde dafür nicht geholt
  ('Z206 Der Takt endet nicht mit der Liste — auf dem Entwicklungsserver laufen zwei nebeneinander', GL, _OHNE_ABBAU),  # soll: Gefragt wurde genau ein Mal
  ('Z207 Die Abfrage hält den Zugriff fest', SR, _HAELT_FEST),  # soll: Im Zugriffsprotokoll steht zu den vier Abfragen nichts
  ('Z233 Ein Abruf der Liste gilt für immer als unterwegs', GL, _IMMER_UNTERWEGS),  # soll: Eine halbe Minute später fragt die offene Liste nach dem Stand
  # — 2. jemand anderes bucht —
  ('Z208 Ein anderer Stand lädt nicht neu', LS, [(_FOLGE, "return 'nichts'")]),  # soll: Eine halbe Minute später steht Anni als da
  ('Z209 Nach einer Änderung wird die Liste zweimal geholt', GL,
   [(_LADEN, '          await laden(undefined, true); await laden(undefined, true)\n')]),  # soll: Dafür ging EINE Abfrage hinaus und EIN Abruf der Liste
  ('Z210 Die Liste hält das Öffnen nicht mehr fest', LR, _LISTE_OHNE_PROTOKOLL),  # soll: DIESER Abruf steht im Zugriffsprotokoll
  ('Z234 Die Knöpfe ruhen nie', LS, [(_RUHT, 'return false')]),  # soll: Die neue Liste steht keinen Augenblick mit freien Knöpfen da
  ('Z235 Geruht wird schon, während die Liste geholt wird', GL, _RUHT_BEIM_HOLEN),  # soll: Die neue Liste steht keinen Augenblick mit freien Knöpfen da
  ('Z236 Die Pause endet nie', GL, _PAUSE_OHNE_ENDE),  # soll: Die Knöpfe ruhen gut eine halbe Sekunde
  ('Z237 Die Pause hat ihre eigene Dauer — ein Zwanzigstel einer Sekunde', GL, _PAUSE_KURZ),  # soll: Die Knöpfe ruhen gut eine halbe Sekunde
  ('Z229 Neu geladen wird, als hätte jemand getippt', GL, _WIE_GETIPPT),  # soll: Die neue Liste steht keinen Augenblick mit freien Knöpfen da
  ('Z239 Beim Durchzählen ruht der Knopf nicht', GL,
   [('disabled={arbeitet || haeltInne || offeneMeldungen > 0}', 'disabled={arbeitet || offeneMeldungen > 0}')]),  # soll: Der Knopf zum Durchzählen ruht mit der neuen Liste
  # — 3. das offene Blatt —
  ('Z211 Mit jedem Laden der Liste schließt sich das offene Blatt', GL,
   [('        setListe(d)\n', '        setListe(d); setGewaehlt(null)\n')]),  # soll: Das Blatt steht noch da, und der getippte Grund auch
  ('Z240 Im Blatt des Kindes ruhen die Knöpfe nicht', GL,
   [('notausgang={notausgang} arbeitet={arbeitet || haeltInne} meldung', 'notausgang={notausgang} arbeitet={arbeitet} meldung')]),  # soll: Im offenen Blatt ruht der Knopf zum Kommen
  # — 4. im Hintergrund —
  ('Z212 Gefragt wird auch im Hintergrund', GL, _IM_HINTERGRUND),  # soll: Zweimal eine halbe Minute im Hintergrund: keine Abfrage
  ('Z213 Zurück im Vordergrund lädt die Liste nicht mehr', GL, [(_SICHTBAR, 'const sichtbar = () => {}')]),  # soll: Zurück im Vordergrund lädt die Liste wie bisher
  ('Z214 Einmal im Hintergrund, hört das Fragen für immer auf', GL,
   [(_NICHT, "if (document.visibilityState !== 'visible') clearInterval(takt)\n      " + _NICHT)]),  # soll: Im Vordergrund geht das Fragen weiter
  # — 4b. Aufwecken und Takt im selben Augenblick —
  ('Z232 Gefragt wird auch, während die Liste selbst geholt wird', GL, _WAEHREND_ABRUF),  # soll: Der Takt, der im selben Augenblick anläuft, fragt nicht nach dem Stand
  # — 5. Störungen —
  ('Z215 Jede Störung lädt neu', LS, [(_STOERUNG, "if (status !== 200) return 'laden'")]),  # soll: Der Server antwortet mit 500: Die Liste bleibt stehen
  ('Z216 Auch 404 gilt als Absage', LS,
   [(_ABGEWIESEN, 'return status === 401 || status === 403 || status === 404 || status === 423')]),  # soll: Der Server kennt die Abfrage nicht (404
  ('Z217 Ohne Netz lädt die Liste neu', GL,
   [(_OHNE_NETZ, '      } catch {\n        await laden(undefined, true)\n')]),  # soll: Das Netz ist weg: Die Liste bleibt stehen
  ('Z218 Ohne Netz hört das Fragen auf', GL,
   [(_OHNE_NETZ, '      } catch {\n        clearInterval(takt)\n')]),  # soll: Danach geht die Abfrage wieder durch
  ('Z238 Ein Abruf der Liste, der scheitert, gilt für immer als unterwegs', GL, _SCHEITERN_BLEIBT),  # soll: Nach einem gescheiterten Abruf der Liste fragt sie weiter nach dem Stand
  # — 6. zwei Antworten in verkehrter Reihenfolge —
  ('Z219 Von zwei Antworten der Liste gilt die, die zuletzt kommt', GL, _AELTERE_GILT),  # soll: Die ältere Antwort kommt zuletzt — und überschreibt nichts
  # — 7. ausgestempelt —
  ('Z220 Eine Absage lädt nicht neu', LS,
   [(_ABSAGE, "if (abgewiesen(status)) return 'nichts'")]),  # soll: Eine halbe Minute nach dem Ausstempeln ist die Liste auf dem Telefon geschlossen
  ('Z241 Schließt sich die Liste von selbst, ruht nichts', GL, _SCHLIESSEN_RUHT_NICHT),  # soll: Der Knopf zum Notausgang ruht, wenn sich die Liste von selbst geschlossen hat
  ('Z242 Der Knopf zum Notausgang ruht nicht mit', GL, _NOT_RUHT_NICHT),  # soll: Der Knopf zum Notausgang ruht, wenn sich die Liste von selbst geschlossen hat
  ('Z221 Gefragt wird auch ohne Liste', GL, _OHNE_LISTE),  # soll: Eine geschlossene Liste fragt nicht weiter
  # — 7b. durch den Notausgang —
  ('Z222 Die Abfrage schickt den Notausgang nicht mit', GL, _OHNE_NOT),  # soll: fragt DIESE Liste mit dem Notausgang nach dem Stand
  # — 8. am Rechner der Leitung —
  ('Z223 Die Abfrage schickt den Notausgang immer mit', GL, _IMMER_NOT),  # soll: fragt nach dem Stand IHRER Gruppe — und nach nichts sonst
  ('Z224 Die Abfrage schickt die Gruppe nicht mit', GL, _OHNE_GRUPPE),  # soll: fragt nach dem Stand IHRER Gruppe — und nach nichts sonst
  ('Z225 Der Wink an die Übersicht fehlt', GL, _OHNE_WINK),  # soll: und die Zeile der Gruppe darüber zählt mit
  ('Z226 Der Wink an die Übersicht geht bei jeder Abfrage hinaus', GL,
   [(_WINK + '        }\n', '        }\n        onAenderungRef.current?.()\n')]),  # soll: Ändert sich nichts, fragt die Liste nur
  # — 9. am Gruppen-Tablet —
  ('Z227 Die Abfrage geht nicht still hinaus', GL, _NICHT_STILL_GEFRAGT),  # soll: fragt auch das Tablet nach dem Stand — und zwar STILL
  ('Z228 Am Gerät verlängert jede Anfrage — auch die stille', GZ,
   [('if (!still && !(await entsperrenVerlaengern(geraet, jetzt))) {', 'if (!(await entsperrenVerlaengern(geraet, jetzt))) {')]),  # soll: Verlängert hat das nichts: Auf dem Server bleibt es bei der einen Minute
  ('Z243 Der Abruf der Liste nach einer Änderung geht am Gerät nicht still hinaus', GL, _LISTE_NICHT_STILL),  # soll: Auch dieser Abruf der Liste ging still hinaus
  # — 10. über die ganze Prüfung —
  ('Z231 Ohne Netz wirft die Abfrage ihren Fehler in die Seite', GL,
   [(_OHNE_NETZ, '      } catch (fehler) {\n        throw fehler\n')]),  # soll: Keine Seite hat einen Fehler geworfen
]


# ══ lsz: im Browser, der GANZE Lauf — „gefunden" heißt hier: der genannte Check ist UNTER den roten ═══════════
LSZ = [
  ('Z301 Die Abfrage schickt den Notausgang immer mit', GL, _IMMER_NOT),  # soll: Nie ging vom Telefon eine Gruppe mit
]


RUNDEN = {
  'lsm': (['npx', 'vitest', 'run', _TESTS + 'kita-listenstand.test.ts'], LSM, {}, 'modul'),
  'lsa': (['node', '--env-file=.env', 'pruefungen/aw-kita-listenstand.mjs'], LSA, _SOFORT, 'lauf'),
  'lsb': (['node', '--env-file=.env', 'pruefungen/browser/kita-listenstand.mjs'], LSB, _SOFORT, 'lauf'),
  'lsz': (['node', '--env-file=.env', 'pruefungen/browser/kita-listenstand.mjs'], LSZ, {}, 'lauf'),
}
