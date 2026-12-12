# -*- coding: utf-8 -*-
"""§369 Die Gegenproben zu „Die Gruppe sieht, ob eingewilligt ist" — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen Grund ist
nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Drei Runden:
  · `egm` an den Wächtern (`kita-einwilligung.test.ts`, die Abschnitte „§369", und `dsgvo-verzeichnis.test.ts`) —
    G01–G36
  · `ar`  an der Schnittstelle (`ar-kita-einwilligung-gruppe`) — G41–G59; braucht den laufenden Server
  · `egb` im Browser (`browser/kita-gruppe-einwilligungen`) — G70–G99; braucht den laufenden Server
Derselbe Fehler hat in zwei Runden zwei Kennungen (wie in `s367.py` und `s368.py`).

KEINE dieser Gegenproben nimmt einem Löschbefehl eine Bedingung weg oder gibt dem Programm ein Löschen, das es
nicht hat — in `LOESCHT_MEHR` steht deshalb nichts von hier.

WAS NUR IN `egm` STEHT, UND WARUM
  · G13 (ohne die zweite Sicherung auf den Träger): Die Gruppe hat der Aufrufer geprüft; an der Schnittstelle
    ändert sich ohne die zweite Sicherung nichts.
  · G15 (auch eine überholte Antwort zählt): Dazu müsste eine Antwort NACH dem Schließen des Fensters ankommen
    und das Fenster vor ihr wieder offen sein — das lässt sich am Bildschirm nicht verlässlich herstellen.
  · G21 (das Fenster ohne Schlüssel je Gruppe): Bei der Leitung wird die Liste beim Wechsel der Gruppe ohnehin
    neu eingehängt; ohne den Schlüssel hielte das Fenster erst dann etwas Falsches fest, wenn das einmal nicht
    mehr so wäre.
  · G24 (beim Ändern geht der Haken immer mit): Der Server nimmt ein unverändertes Feld hin; die Prüfung im
    Browser ändert in der Maske nur den Haken — dabei ist beides dasselbe.
  · G26 (die Zeile schickt das Gegenteil dessen, was dasteht): Bei einer frischen Zeile ist das der Zielwert.
    Falsch wird es erst, wenn die Zeile veraltet ist — zwei Leitungen zugleich.
  · G06 (die Tagesliste lädt den Stand selbst): Im Lauf wäre das kein falsches Verhalten, sondern ein Absturz
    (die Funktion ist dort nicht eingebunden).

DREIMAL ZWEI EINGRIFFE (G89, G92, G99) — WAS DOPPELT GESICHERT IST
  · Das Fenster leert den Stand beim Schließen UND lädt bei jedem Öffnen neu. Nimmt man nur eines weg, fängt das
    andere es auf, und am Bildschirm ändert sich nichts. G89 nimmt beides.
  · Das Fenster leert den Stand, BEVOR es lädt, und setzt danach, was kam (nach einem Fehler: nichts). Bleibt nur
    der alte Stand beim Laden stehen (G95), verschwindet er nach dem Fehler trotzdem; erst mit beiden Eingriffen
    (G92) steht nach einer Ablehnung noch die Liste von eben da.
  · Das Fenster der Eltern hält beim Öffnen nur Titel, Text und Fassung fest — die Freigabe gar nicht. Nimmt man
    den Satz zur Gruppe nur „aus dem Festgehaltenen" (G31), steht er NIE da; am Bildschirm ist das dasselbe wie
    G70. So war G99 zuerst gebaut und wurde am falschen Check gefunden. Erst wenn das Fenster die Freigabe
    mit festhält UND der Satz von dort kommt (G99), zeigt er den Stand vom Öffnen — und nur dann fällt es an
    dem Check auf, der dafür da ist.
"""

WG = 'src/app/api/kita/gruppe/einwilligungen/route.ts'
LR = 'src/app/api/kita/gruppe/route.ts'
# §359 Was die Liste enthält, steht seitdem an der einen Stelle, die Liste und Abfrage benutzen.
LI = 'src/lib/kita/listeninhalt.ts'
ED = 'src/lib/kita/einwilligungsdaten.ts'
ZA = 'src/lib/kita/zugriffsarten.ts'
GF = 'src/components/kita/Gruppeneinwilligungen.tsx'
GL = 'src/components/kita/Gruppenliste.tsx'
KE = 'src/components/kita/KitaEinwilligungen.tsx'
EE = 'src/components/eltern/ElternEinwilligung.tsx'
VZ = 'src/lib/dsgvo-verzeichnis.ts'

# ── Die Schnittstelle ─────────────────────────────────────────────────────
_NOTAUSGANG = [("    was: 'Der Stand der Einwilligungen',\n",
                "    was: 'Der Stand der Einwilligungen',\n    notausgang: new URL(req.url).searchParams.get('notausgang') === '1',\n")]
_FESTHALTEN = "  if (themen.length > 0) await zugriffFesthalten(k, 'einwilligungsstand', { unitId: z.unit.id })"
_IMMER_FESTHALTEN = [(_FESTHALTEN, "  await zugriffFesthalten(k, 'einwilligungsstand', { unitId: z.unit.id })")]
_NIE_FESTHALTEN = [(_FESTHALTEN + "\n", "")]
_OHNE_GRUPPE = [(_FESTHALTEN, "  if (themen.length > 0) await zugriffFesthalten(k, 'einwilligungsstand', {})")]
_GRUPPE_AUS_ANFRAGE = [("unitId: z.unit.id, heute: jetztImBetrieb().tag,",
                        "unitId: new URL(req.url).searchParams.get('unitId') ?? z.unit.id, heute: jetztImBetrieb().tag,")]
_ART_TEXT = [("leitung: 'Stand der Einwilligungen einer Gruppe geöffnet',", "leitung: 'Einwilligungen geöffnet',")]

# ── Die Tagesliste: OB es etwas zu sehen gibt ─────────────────────────────
_OB = "mitEinwilligungen: await gruppeSiehtEinwilligungen(k.customerId, z.unit.locationId),"
_LISTE_LAEDT = [(_OB, "mitEinwilligungen: (await einwilligungenFuerGruppe({ customerId: k.customerId, locationId: z.unit.locationId, "
                      "unitId: z.unit.id, heute: jetztImBetrieb().tag })).length > 0,")]
_LISTE_IMMER = [(_OB, "mitEinwilligungen: true,")]
_ZAEHLEN = "count({ where: { customerId, locationId, beendetAm: null, fuerGruppe: true } }) > 0"
_OB_OHNE_BEENDET = [(_ZAEHLEN, "count({ where: { customerId, locationId, fuerGruppe: true } }) > 0")]
_OB_OHNE_FREIGABE = [(_ZAEHLEN, "count({ where: { customerId, locationId, beendetAm: null } }) > 0")]
_OB_OHNE_HAUS = [(_ZAEHLEN, "count({ where: { customerId, beendetAm: null, fuerGruppe: true } }) > 0")]

# ── Das Lesen ─────────────────────────────────────────────────────────────
_LESEN = "    where: { customerId: e.customerId, locationId: e.locationId, beendetAm: null, fuerGruppe: true },"
_OHNE_FREIGABE = [(_LESEN, "    where: { customerId: e.customerId, locationId: e.locationId, beendetAm: null },")]
_MIT_BEENDETEN = [(_LESEN, "    where: { customerId: e.customerId, locationId: e.locationId, fuerGruppe: true },")]
_OHNE_HAUS = [(_LESEN, "    where: { customerId: e.customerId, beendetAm: null, fuerGruppe: true },")]
_KINDER = "(await kinderDerGruppe(e.unitId, e.heute)).filter(k => k.customerId === e.customerId)"
_GANZES_HAUS = [(_KINDER, "await prisma.kind.findMany({ where: { customerId: e.customerId, locationId: e.locationId }, "
                          "orderBy: [{ vorname: 'asc' }, { nachname: 'asc' }] })")]
_OHNE_TRAEGER = [(_KINDER, "await kinderDerGruppe(e.unitId, e.heute)")]
_REGEL = "        kontenVon(sorge, k.id),\n      ) === 'ja',"
_OFFEN_ZAEHLT = [(_REGEL, "        kontenVon(sorge, k.id),\n      ) !== 'nein',")]
_OHNE_SORGE = [(_REGEL, "        antworten.filter(a => a.kindId === k.id).map(a => a.userId),\n      ) === 'ja',")]
_GEANTWORTET = [("      kindId: k.id, vorname: k.vorname, nachname: k.nachname,\n      eingewilligt: einwilligungsstand(",
                 "      kindId: k.id, vorname: k.vorname, nachname: k.nachname,\n"
                 "      geantwortet: antworten.filter(a => a.kindId === k.id && a.themaId === t.id).map(a => a.userId),\n"
                 "      eingewilligt: einwilligungsstand(")]
_ELTERN_OHNE = [("fassung: themaFassung(t), fuerGruppe: t.fuerGruppe,", "fassung: themaFassung(t),")]
_SPERRE_NACH_ANTWORT = [("    if (geaendert.includes('titel') || geaendert.includes('text')) {", "    if (geaendert.length > 0) {")]
_BEENDET_AENDERBAR = [("    if (!t) return THEMA_FEHLT\n    if (t.beendetAm) return THEMA_BEENDET\n    const p = eingabe(t)",
                       "    if (!t) return THEMA_FEHLT\n    const p = eingabe(t)")]

# ── Das Fenster der Gruppe ────────────────────────────────────────────────
_ALT_BLEIBT_BEIM_LADEN = [("    setStand(null)\n    let neu:", "    let neu:")]
_JEDE_ANTWORT = [("    if (meiner !== lauf.current) return\n", "")]
_NACH_FEHLER_BLEIBT = [("    setStand(neu); setFehler(grund); setLaedt(false)", "    if (neu) setStand(neu); setFehler(grund); setLaedt(false)")]
_OEFFNEN_LAEDT_NICHT = [("const oeffnen = () => { setOffen(true); void laden() }", "const oeffnen = () => { setOffen(true); if (!stand) void laden() }")]
_SCHLIESSEN_BEHAELT = [("const schliessen = () => { lauf.current++; setOffen(false); setStand(null); setFehler(''); setLaedt(false) }",
                        "const schliessen = () => { lauf.current++; setOffen(false); setFehler(''); setLaedt(false) }")]
# §383: Der Aufruf heißt seitdem `laden(true)` — „von selbst", am Gruppengerät verlängert er nichts.
_OHNE_RUECKKEHR = [("const sichtbar = () => { if (document.visibilityState === 'visible') void laden(true) }", "const sichtbar = () => {}")]
_KNOPF_IM_NOTAUSGANG = [("  if (weg === 'notausgang') {", "  if (weg === 'nie') {")]
_OHNE_SCHLUESSEL = [("return <Einwilligungsstand key={unitId ?? ''} unitId={unitId} />", "return <Einwilligungsstand unitId={unitId} />")]
_LAEDT_MIT = [("  const oeffnen = () => {", "  useEffect(() => { void laden() }, [laden])\n  const oeffnen = () => {")]
_NEU_LADEN_TOT = [('<button type="button" onClick={() => void laden()} aria-label="Stand neu laden"',
                   '<button type="button" onClick={() => {}} aria-label="Stand neu laden"')]
_ALLGEMEIN = "'Der Stand der Einwilligungen konnte nicht geladen werden.'"
_SATZ_ALLGEMEIN = [("          : typeof d.error === 'string' && d.error ? d.error : " + _ALLGEMEIN, "          : " + _ALLGEMEIN)]
_NETZ_ALLGEMEIN = [("    } catch {\n      grund = KEIN_NETZ\n    }", "    } catch {\n      grund = " + _ALLGEMEIN + "\n    }")]
_VERTAUSCHT = [("const ja = t.kinder.filter(k => k.eingewilligt)", "const ja = t.kinder.filter(k => !k.eingewilligt)"),
               ("const nein = t.kinder.filter(k => !k.eingewilligt)", "const nein = t.kinder.filter(k => k.eingewilligt)")]
_TEXT_OFFEN = [('<details className="text-sm">', '<details open className="text-sm">')]

# ── Die Tagesliste hängt das Fenster ein ──────────────────────────────────
_EINHAENGEN = "{liste.mitEinwilligungen && <Gruppeneinwilligungen unitId={unitId} weg={liste.weg} />}"
_IMMER_ZEIGEN = [(_EINHAENGEN, "{<Gruppeneinwilligungen unitId={unitId} weg={liste.weg} />}")]
_OHNE_GRUPPE_IM_FENSTER = [(_EINHAENGEN, "{liste.mitEinwilligungen && <Gruppeneinwilligungen weg={liste.weg} />}")]

# ── Die Seite der Leitung ─────────────────────────────────────────────────
_HAKEN = [("titel: '', text: '', fuerGruppe: false, vorher: null })", "titel: '', text: '', fuerGruppe: true, vorher: null })")]
_OHNE_FELD_BEIM_ANLEGEN = [("locationId: maske.locationId, titel: maske.titel, text: maske.text, fuerGruppe: maske.fuerGruppe, ...dennoch,",
                            "locationId: maske.locationId, titel: maske.titel, text: maske.text, ...dennoch,")]
_IMMER_BEIM_AENDERN = [("...(maske.fuerGruppe !== maske.vorher.fuerGruppe ? { fuerGruppe: maske.fuerGruppe } : {}),", "fuerGruppe: maske.fuerGruppe,")]
_HAKEN_BEIM_BEARBEITEN = [("id: t.id, locationId: t.locationId, titel: t.titel, text: t.text, fuerGruppe: t.fuerGruppe,\n",
                           "id: t.id, locationId: t.locationId, titel: t.titel, text: t.text, fuerGruppe: false,\n")]
_GEGENTEIL = [("'PATCH', { fuerGruppe: an })", "'PATCH', { fuerGruppe: !t.fuerGruppe })")]
_MIT_ANDEREM_FELD = [("'PATCH', { fuerGruppe: an })", "'PATCH', { fuerGruppe: an, titel: t.titel })")]
_TIPP = "onClick={() => (t.fuerGruppe ? void gruppeSchalten(t, false) : setFreigeben(t))}"
_OHNE_FRAGE = [(_TIPP, "onClick={() => void gruppeSchalten(t, !t.fuerGruppe)}")]
_SCHICKT_BEIM_FRAGEN = [(_TIPP, "onClick={() => (t.fuerGruppe ? void gruppeSchalten(t, false) : (setFreigeben(t), "
                                "void anfrage(`/api/kita/einwilligungen/${t.id}`, 'PATCH', { fuerGruppe: true })))}")]
_ZURUECKNEHMEN_FRAGT = [(_TIPP, "onClick={() => setFreigeben(t)}")]
_ABBRECHEN_GIBT_FREI = [("open={!!freigeben} onClose={() => setFreigeben(null)} onConfirm={() => { if (freigeben) void gruppeSchalten(freigeben, true) }}",
                         "open={!!freigeben} onClose={() => { if (freigeben) void gruppeSchalten(freigeben, true); setFreigeben(null) }} onConfirm={() => {}}")]
_ROT = [('confirmLabel="Freigeben" danger={false}', 'confirmLabel="Freigeben"')]
_NEIN_DES_SERVERS = "    else showToast(fehlertext(r.body, 'Die Freigabe konnte nicht geändert werden.'), 'error')\n"
_OHNE_NEULADEN = [(_NEIN_DES_SERVERS + "    await laden()\n", _NEIN_DES_SERVERS + "    if (r.ok) await laden()\n")]
_SATZ_DES_SERVERS = [(_NEIN_DES_SERVERS, "    else showToast('Die Freigabe konnte nicht geändert werden.', 'error')\n")]
_SCHALTEN_KNOPF = '\n                    <button type="button" className={`${knopf} text-teal-700`} data-kita="thema-gruppe-schalten"'
_SCHALTER_AUCH_BEENDET = [("{!t.beendetAm && (" + _SCHALTEN_KNOPF, "{true && (" + _SCHALTEN_KNOPF)]
_ETIKETT_AUCH_BEENDET = [("{!t.beendetAm && t.fuerGruppe && (", "{t.fuerGruppe && (")]

# ── Das Formular der Eltern, das Verzeichnis ──────────────────────────────
_SATZ_IMMER = [("{frisch.fuerGruppe && (", "{true && (")]
_SATZ_AUS_GELESEN = [("{frisch.fuerGruppe && (", "{gelesen.fuerGruppe && (")]
_GELESEN_MIT_FREIGABE = [("useState(() => (frisch ? { titel: frisch.titel, text: frisch.text, fassung: frisch.fassung } : null))",
                          "useState(() => (frisch ? { titel: frisch.titel, text: frisch.text, fassung: frisch.fassung, fuerGruppe: frisch.fuerGruppe } : null))")]
_FACHKRAEFTE = ("      'Die Fachkräfte der Gruppe während ihres Dienstes — nur zu Themen, die '\n"
                "        + 'die Leitung dafür freigibt, und nur, ob für ein Kind eingewilligt ist '\n"
                "        + '(nicht, wer geantwortet hat oder wann); jedes Öffnen steht im '\n"
                "        + 'Zugriffsprotokoll',\n")
_OHNE_EMPFAENGER = [(_FACHKRAEFTE, "")]
_OHNE_EINSCHRAENKUNG = [(_FACHKRAEFTE, "      'Die Fachkräfte der Gruppe während ihres Dienstes',\n")]

# ══ Runde `egm`: die Wächter ══════════════════════════════════════════════
EGM = [
  ('G01 Schnittstelle: lässt den Notausgang gelten', WG, _NOTAUSGANG),                                  # soll: erst das Team, dann der Zugang zur Gruppe
  ('G02 Schnittstelle: hält auch ein Öffnen ohne Inhalt fest', WG, _IMMER_FESTHALTEN),                  # soll: jedes Öffnen steht im Zugriffsprotokoll
  ('G03 Schnittstelle: hält nichts fest', WG, _NIE_FESTHALTEN),                                         # soll: jedes Öffnen steht im Zugriffsprotokoll
  ('G04 Schnittstelle: hält das Öffnen ohne die Gruppe fest', WG, _OHNE_GRUPPE),                        # soll: jedes Öffnen steht im Zugriffsprotokoll
  ('G05 Protokoll: der Satz für die Leitung nennt die Gruppe nicht mehr', ZA, _ART_TEXT),               # soll: jedes Öffnen steht im Zugriffsprotokoll
  ('G06 Tagesliste: lädt den Stand selbst', LI, _LISTE_LAEDT),                                          # soll: die Tagesliste sagt nur, OB
  ('G07 Tagesliste: „es gibt etwas" auch bei einem beendeten Thema', ED, _OB_OHNE_BEENDET),             # soll: die Tagesliste sagt nur, OB
  ('G08 Lesen: auch Themen ohne Freigabe', ED, _OHNE_FREIGABE),                                         # soll: gelesen werden nur OFFENE, FREIGEGEBENE
  ('G09 Lesen: auch beendete Themen', ED, _MIT_BEENDETEN),                                              # soll: gelesen werden nur OFFENE, FREIGEGEBENE
  ('G10 Lesen: die Themen aller Häuser des Trägers', ED, _OHNE_HAUS),                                   # soll: gelesen werden nur OFFENE, FREIGEGEBENE
  ('G11 Lesen: die Kinder des ganzen Hauses', ED, _GANZES_HAUS),                                        # soll: gelesen werden nur OFFENE, FREIGEGEBENE
  ('G12 Lesen: „keine Antwort" zählt als eingewilligt', ED, _OFFEN_ZAEHLT),                             # soll: gelesen werden nur OFFENE, FREIGEGEBENE
  ('G13 Lesen: ohne die zweite Sicherung auf den Träger', ED, _OHNE_TRAEGER),                           # soll: der Träger wird beim Lesen noch einmal verlangt
  ('G14 Fenster: was dasteht, bleibt beim Laden stehen', GF, _ALT_BLEIBT_BEIM_LADEN),                   # soll: Was dasteht, verschwindet, BEVOR neu geladen wird
  ('G15 Fenster: auch eine überholte Antwort zählt', GF, _JEDE_ANTWORT),                                # soll: Was dasteht, verschwindet, BEVOR neu geladen wird
  ('G16 Fenster: nach einem Fehler bleibt stehen, was da war', GF, _NACH_FEHLER_BLEIBT),                # soll: Was dasteht, verschwindet, BEVOR neu geladen wird
  ('G17 Fenster: öffnen lädt nur, wenn nichts dasteht', GF, _OEFFNEN_LAEDT_NICHT),                      # soll: jedes Öffnen lädt neu
  ('G18 Fenster: schließen hebt den Stand auf', GF, _SCHLIESSEN_BEHAELT),                               # soll: jedes Öffnen lädt neu
  ('G19 Fenster: zurück in der App wird nicht neu geladen', GF, _OHNE_RUECKKEHR),                       # soll: jedes Öffnen lädt neu
  ('G20 Fenster: den Knopf gibt es auch über den Notausgang', GF, _KNOPF_IM_NOTAUSGANG),                # soll: über den Notausgang gibt es keinen Knopf
  ('G21 Fenster: ohne Schlüssel je Gruppe', GF, _OHNE_SCHLUESSEL),                                      # soll: über den Notausgang gibt es keinen Knopf
  ('G22 Liste: der Knopf steht immer da', GL, _IMMER_ZEIGEN),                                           # soll: über den Notausgang gibt es keinen Knopf
  ('G23 Maske: beim Anlegen geht der Haken nicht mit', KE, _OHNE_FELD_BEIM_ANLEGEN),                    # soll: ein Haken in der Maske
  ('G24 Maske: beim Ändern geht der Haken immer mit', KE, _IMMER_BEIM_AENDERN),                         # soll: ein Haken in der Maske
  ('G25 Maske: beim Bearbeiten steht der Haken nie gesetzt da', KE, _HAKEN_BEIM_BEARBEITEN),            # soll: ein Haken in der Maske
  ('G26 Zeile: schickt das Gegenteil dessen, was dasteht', KE, _GEGENTEIL),                             # soll: das Umschalten in der Zeile schickt NUR dieses Feld
  ('G27 Zeile: freigeben ohne Rückfrage', KE, _OHNE_FRAGE),                                             # soll: das Umschalten in der Zeile schickt NUR dieses Feld
  ('G28 Zeile: schickt den Titel mit', KE, _MIT_ANDEREM_FELD),                                          # soll: das Umschalten in der Zeile schickt NUR dieses Feld
  ('G29 Zeile: der Handgriff steht auch an einem beendeten Thema', KE, _SCHALTER_AUCH_BEENDET),         # soll: freigeben und zurücknehmen gibt es nur bei einem offenen Thema
  ('G30 Zeile: „Die Gruppe sieht …" steht auch an einem beendeten Thema', KE, _ETIKETT_AUCH_BEENDET),   # soll: freigeben und zurücknehmen gibt es nur bei einem offenen Thema
  ('G31 Eltern: der Satz kommt aus dem Stand beim Öffnen', EE, _SATZ_AUS_GELESEN),                      # soll: Eltern erfahren es
  ('G32 Eltern: ihre Schnittstelle sagt nicht, ob die Gruppe es sieht', ED, _ELTERN_OHNE),              # soll: Eltern erfahren es
  ('G33 Verzeichnis: die Fachkräfte fehlen bei den Empfängern', VZ, _OHNE_EMPFAENGER),                  # soll: nennt bei den Einwilligungen die Fachkräfte der Gruppe
  ('G34 Verzeichnis: die Fachkräfte stehen ohne die Einschränkung da', VZ, _OHNE_EINSCHRAENKUNG),       # soll: nennt bei den Einwilligungen die Fachkräfte der Gruppe
  ('G35 Schnittstelle: liest die Gruppe aus der Anfrage statt aus dem geprüften Zugang', WG, _GRUPPE_AUS_ANFRAGE),  # soll: erst das Team, dann der Zugang zur Gruppe
  ('G36 Tagesliste: „es gibt etwas" auch ohne Freigabe', ED, _OB_OHNE_FREIGABE),                        # soll: die Tagesliste sagt nur, OB
]

# ══ Runde `ar`: an der Schnittstelle ══════════════════════════════════════
AR = [
  ('G41 Schnittstelle: lässt den Notausgang gelten', WG, _NOTAUSGANG),                                  # soll: öffnet der Notausgang NICHT
  ('G42 Schnittstelle: hält auch ein Öffnen ohne Inhalt fest', WG, _IMMER_FESTHALTEN),                  # soll: Wo es nichts zu sehen gab, steht nichts im Zugriffsprotokoll
  ('G43 Schnittstelle: hält nichts fest', WG, _NIE_FESTHALTEN),                                         # soll: Dieses Öffnen steht im Zugriffsprotokoll
  ('G44 Schnittstelle: hält das Öffnen ohne die Gruppe fest', WG, _OHNE_GRUPPE),                        # soll: Dieses Öffnen steht im Zugriffsprotokoll
  ('G45 Lesen: auch Themen ohne Freigabe', ED, _OHNE_FREIGABE),                                         # soll: mit der Gruppe und KEINEM Thema
  ('G46 Lesen: auch beendete Themen', ED, _MIT_BEENDETEN),                                              # soll: Ein beendetes Thema sieht die Gruppe nicht mehr
  ('G47 Lesen: die Themen aller Häuser des Trägers', ED, _OHNE_HAUS),                                   # soll: die zwei freigegebenen Themen ihres Hauses
  ('G48 Lesen: die Kinder des ganzen Hauses', ED, _GANZES_HAUS),                                        # soll: Zu jedem Thema stehen die vier Kinder
  ('G49 Lesen: „keine Antwort" zählt als eingewilligt', ED, _OFFEN_ZAEHLT),                             # soll: niemand hat geantwortet, also viermal Nein
  ('G50 Lesen: wer nicht mehr sorgeberechtigt eingetragen ist, zählt weiter', ED, _OHNE_SORGE),         # soll: Ihr Ja zählt nicht mehr
  ('G51 Lesen: die Antwort nennt, welche Konten geantwortet haben', ED, _GEANTWORTET),                  # soll: Die Antwort hat genau diese Felder
  ('G52 Tagesliste: sagt immer „es gibt etwas"', LI, _LISTE_IMMER),                                     # soll: Die Tagesliste sagt: Zu Einwilligungen gibt es für die Gruppe nichts zu sehen
  ('G53 Tagesliste: „es gibt etwas" auch ohne Freigabe', ED, _OB_OHNE_FREIGABE),                        # soll: Die Tagesliste sagt: Zu Einwilligungen gibt es für die Gruppe nichts zu sehen
  ('G54 Tagesliste: „es gibt etwas" auch bei einem beendeten Thema', ED, _OB_OHNE_BEENDET),             # soll: Und die Tagesliste sagt wieder: nichts zu sehen
  ('G55 Tagesliste: „es gibt etwas", wenn ein anderes Haus etwas freigegeben hat', ED, _OB_OHNE_HAUS),  # soll: Und die Tagesliste sagt wieder: nichts zu sehen
  ('G56 Eltern: ihre Schnittstelle sagt nicht, ob die Gruppe es sieht', ED, _ELTERN_OHNE),              # soll: Eltern erfahren in ihrer Schnittstelle, ob die Gruppe es sieht
  ('G57 Ändern: nach der ersten Antwort steht auch die Freigabe fest', ED, _SPERRE_NACH_ANTWORT),       # soll: das geht auch, nachdem geantwortet wurde
  ('G58 Ändern: an einem beendeten Thema lässt sich die Freigabe noch ändern', ED, _BEENDET_AENDERBAR), # soll: An einem beendeten Thema lässt sich die Freigabe nicht mehr ändern
  ('G59 Schnittstelle: liest die Gruppe aus der Anfrage statt aus dem geprüften Zugang', WG, _GRUPPE_AUS_ANFRAGE),  # soll: Eine andere Gruppe kann sie nicht verlangen
]

# ══ Runde `egb`: im Browser ═══════════════════════════════════════════════
EGB = [
  ('G70 Eltern: ihre Schnittstelle sagt nicht, ob die Gruppe es sieht', ED, _ELTERN_OHNE),              # soll: Im Fenster zu den Fotos (freigegeben) steht für Ben
  ('G71 Maske: ein neues Thema beginnt mit gesetztem Haken', KE, _HAKEN),                               # soll: In der Maske steht der Haken
  ('G72 Maske: beim Anlegen geht der Haken nicht mit', KE, _OHNE_FELD_BEIM_ANLEGEN),                    # soll: Ohne den Haken angelegt
  ('G73 Maske: beim Bearbeiten steht der Haken nie gesetzt da', KE, _HAKEN_BEIM_BEARBEITEN),            # soll: Beim Bearbeiten steht der Haken so da, wie er gilt
  ('G74 Zeile: freigeben ohne Rückfrage', KE, _OHNE_FRAGE),                                             # soll: fragt vorher
  ('G75 Zeile: schon der Tipp schickt — die Frage kommt nur noch dazu', KE, _SCHICKT_BEIM_FRAGEN),      # soll: Solange die Frage offen ist, ist nichts geschickt
  ('G76 Zeile: „Abbrechen" gibt frei', KE, _ABBRECHEN_GIBT_FREI),                                       # soll: „Abbrechen" gibt nichts frei
  ('G77 Zeile: schickt den Titel mit', KE, _MIT_ANDEREM_FELD),                                          # soll: schickt genau dieses eine Feld mit dem Zielwert
  ('G78 Zeile: auch das Zurücknehmen läuft über die Rückfrage', KE, _ZURUECKNEHMEN_FRAGT),              # soll: „Der Gruppe nicht mehr zeigen" fragt NICHT
  ('G79 Zeile: der Knopf der Rückfrage ist rot wie beim Löschen', KE, _ROT),                            # soll: der zweite ist nicht rot wie beim Löschen
  ('G80 Zeile: nach einem Nein des Servers lädt die Liste nicht neu', KE, _OHNE_NEULADEN),              # soll: Danach ist die Liste neu geladen
  ('G81 Zeile: der Satz des Servers wird nicht gezeigt', KE, _SATZ_DES_SERVERS),                        # soll: Ist das Thema inzwischen beendet, sagt die Seite es
  ('G82 Zeile: der Handgriff steht auch an einem beendeten Thema', KE, _SCHALTER_AUCH_BEENDET),         # soll: Das beendete Thema bietet die Freigabe nicht mehr an
  ('G83 Zeile: „Die Gruppe sieht …" steht auch an einem beendeten Thema', KE, _ETIKETT_AUCH_BEENDET),   # soll: Das beendete Thema bietet die Freigabe nicht mehr an
  ('G84 Liste: den Knopf gibt es auch über den Notausgang', GF, _KNOPF_IM_NOTAUSGANG),                  # soll: statt des Knopfes steht dort, warum
  ('G85 Liste: der Knopf steht immer da', GL, _IMMER_ZEIGEN),                                           # soll: ist der Knopf weg
  ('G86 Liste: der Stand wird gleich mitgeladen', GF, _LAEDT_MIT),                                      # soll: lädt den Stand NICHT mit
  ('G87 Fenster: Ja und Nein vertauscht', GF, _VERTAUSCHT),                                             # soll: eingewilligt für Anna, nicht eingewilligt für Ben
  ('G88 Fenster: der Text steht aufgeklappt da', GF, _TEXT_OFFEN),                                      # soll: Der Text des Themas ist zugeklappt
  ('G89 Fenster: öffnen lädt nur, wenn nichts dasteht, UND schließen hebt den Stand auf', GF,
   _OEFFNEN_LAEDT_NICHT + _SCHLIESSEN_BEHAELT),                                                         # soll: beim nächsten Öffnen steht Anna unter
  ('G90 Fenster: „neu laden" im Fenster tut nichts', GF, _NEU_LADEN_TOT),                               # soll: „neu laden" im Fenster zeigt es
  ('G91 Fenster: zurück in der App wird nicht neu geladen', GF, _OHNE_RUECKKEHR),                       # soll: Zurück in der App lädt das offene Fenster von selbst neu
  ('G92 Fenster: was dasteht, bleibt beim Laden stehen UND nach einem Fehler', GF,
   _ALT_BLEIBT_BEIM_LADEN + _NACH_FEHLER_BLEIBT),                                                       # soll: Stempelt die Fachkraft aus
  ('G93 Fenster: der Satz des Servers wird nicht gezeigt', GF, _SATZ_ALLGEMEIN),                        # soll: Stempelt die Fachkraft aus
  ('G94 Fenster: „kein Netz" heißt nur „konnte nicht geladen werden"', GF, _NETZ_ALLGEMEIN),            # soll: Ohne Netz sagt das Fenster
  ('G95 Fenster: was dasteht, bleibt beim Laden stehen', GF, _ALT_BLEIBT_BEIM_LADEN),                   # soll: Während neu geladen wird
  ('G96 Schnittstelle: hält auch ein Öffnen ohne Inhalt fest', WG, _IMMER_FESTHALTEN),                  # soll: Dieses Nachladen ohne Inhalt war eine Anfrage, steht aber NICHT im Zugriffsprotokoll
  ('G97 Liste: bei der Leitung bekommt das Fenster die Gruppe nicht', GL, _OHNE_GRUPPE_IM_FENSTER),     # soll: Bei der Leitung steht der Knopf in der aufgeklappten Liste der Blickbären
  ('G98 Eltern: der Satz steht immer da', EE, _SATZ_IMMER),                                             # soll: Im Fenster zum Ausflug (nicht freigegeben) steht der Satz nicht
  ('G99 Eltern: das Fenster hält die Freigabe beim Öffnen fest UND der Satz kommt von dort', EE,
   _GELESEN_MIT_FREIGABE + _SATZ_AUS_GELESEN),                                                          # soll: Gibt die Leitung den Ausflug frei, während das Fenster offen ist
]

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'egm': (['npx', 'vitest', 'run', 'src/lib/__tests__/kita-einwilligung.test.ts', 'src/lib/__tests__/dsgvo-verzeichnis.test.ts'], EGM, {}, 'modul'),
  'ar': (['node', '--env-file=.env', 'pruefungen/ar-kita-einwilligung-gruppe.mjs'], AR, _SOFORT, 'lauf'),
  'egb': (['node', '--env-file=.env', 'pruefungen/browser/kita-gruppe-einwilligungen.mjs'], EGB, _SOFORT, 'lauf'),
}
