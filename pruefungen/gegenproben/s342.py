# -*- coding: utf-8 -*-
"""§342 Die Gegenproben zur einzelnen Abrechnung von Hand — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, alt, neu) — oder statt „alt, neu" eine Liste von
Paaren, wenn zwei Stellen zusammengehören. Die Kennung steht in `STAND.md` und in den Protokollen; sie bleibt.
"""

EAF = 'src/lib/einzelabrechnung.ts'
RT = 'src/app/api/payroll/route.ts'
RV = 'src/app/api/payroll/vorbereiten/route.ts'
PM = 'src/lib/payroll-monat.ts'
UL = 'src/lib/umlagen-lauf.ts'
LHL = 'src/lib/lohnhinweise.ts'
LSEITE = 'src/app/admin/payroll/page.tsx'
MODAL = 'src/components/ui/Modal.tsx'
KASTEN = 'src/components/payroll/Laufhinweise.tsx'

# ── gemeinsame Stellen ──────────────────────────────────────────────────────
_STAMM_WEG = ("  const eingabe = eingabeVonHand(body, profil, {", "  const eingabe = eingabeVonHand(body, null, {")
_ART = ("    beschaeftigungsart: stamm?.beschaeftigungsart ?? undefined,", "    beschaeftigungsart: undefined,")
_LAND = ("typeof maske.bundesland === 'string' && maske.bundesland.trim() !== ''", "typeof maske.bundesland === 'string'")
_KUG = ("    kugFiktivEntgelt: 0,\n    auszahlungsbetrag: r.netto,", "    auszahlungsbetrag: r.netto,")
_VORSCHAU = ("  if (vorschau) {", "  if (vorschau && year < 0) {")
_SAGT = ("    if (vorhanden?.vonHand) sage(m, ersetztText(vorhanden))", "    void ersetztText")
_ZURUECK = ("        // §342 Was der Lauf gerechnet hat, ist nicht mehr von Hand.\n        vonHand: false,\n", "")
_SCHLIESST = ("        setMeldung(fehlertext(antwort, 'Die Abrechnung ließ sich nicht speichern.'))\n        return\n", "        setMeldung(fehlertext(antwort, 'Die Abrechnung ließ sich nicht speichern.'))\n")
_OHNE_KASSE_BETRIEB = ("    betrieb: meldungen.filter(m => istBetriebssache(m) && !(ohneKasse && /^Der U[12]-Satz/.test(m))),", "    betrieb: meldungen.filter(m => istBetriebssache(m)),")
_OHNE_KASSE_SATZ = ("  if (!stamm?.krankenkasse) zeilen.push({ art: 'hinweis', text: OHNE_KASSE })\n", "")
_OHNE_STAMM_SATZ = ("  if (!stamm) zeilen.push({ art: 'hinweis', text: OHNE_STAMMDATEN })\n", "")
_ABWEICHUNG_SATZ = ("  if (a.length > 0) zeilen.push(", "  if (a.length > 99) zeilen.push(")
_ART_VON_HAND = ("[{ art: 'vonHand', text: vonHandText(zuschlaege) }]", "[{ art: 'hinweis', text: vonHandText(zuschlaege) }]")
_ERSETZT_ZAHLEN = ("`Diese Abrechnung war von Hand gerechnet (Brutto ${euro(vorher.brutto)} €, Netto ${euro(vorher.netto)} €). `", "`Diese Abrechnung war von Hand gerechnet. `")
_ZUERST = ("    jeAbrechnung[id] = [...liste.filter(h => h.art === 'vonHand'), ...liste.filter(h => h.art !== 'vonHand')]", "    jeAbrechnung[id] = liste")
_HINWEISE_PERSON = ("      ...hinweise.map(h => zurPerson(mitarbeiter, h.art, h.text)),\n", "")
_PFAENDUNG = ("    pfaendungen,\n    altersvorsorge:", "    pfaendungen: 0,\n    altersvorsorge:")
_VON_HAND_WAHR = ("    vonHand: true,\n  }", "    vonHand: false,\n  }")
_EINMAL = ("    einmalzahlung: kaufmaennisch(boni.reduce((s, b) => s + b.betrag, 0)),", "    einmalzahlung: 0,")

# ── Modultests: einzelabrechnung.test.ts ────────────────────────────────────
EA = [
  ('EA01 eine Einmalzahlung ist kein Grund mehr', EAF,
   "  if (b.einmalzahlung > 0) gruende.push(", "  if (b.einmalzahlung > 1e9) gruende.push("),
  ('EA02 drei Korrekturen heißen „eine Korrektur"', EAF,
   "    gruende.push(b.korrekturen === 1", "    gruende.push(b.korrekturen >= 1"),
  ('EA03 eine Pfändung ist kein Grund mehr', EAF,
   "  if (b.pfaendungen > 0) gruende.push(", "  if (b.pfaendungen > 99) gruende.push("),
  ('EA04 die Altersvorsorge ist kein Grund mehr', EAF,
   "  if (b.altersvorsorge) gruende.push(", "  if (b.altersvorsorge && b.pfaendungen > 99) gruende.push("),
  ('EA05 Kurzarbeit ist kein Grund mehr', EAF,
   "  if (b.kurzarbeit) gruende.push(", "  if (b.kurzarbeit && b.pfaendungen > 99) gruende.push("),
  ('EA06 die Gründe stehen mit Komma statt mit Strichpunkt', EAF,
   "${gruende.join('; ')}. `", "${gruende.join(', ')}. `"),
  ('EA07 die Beschäftigungsart kommt nicht an — der Fall', EAF, *_ART),
  ('EA08 die Pauschsteuer kommt nicht an', EAF,
   "    pauschalsteuer: stamm?.pauschalsteuer ?? undefined,", "    pauschalsteuer: undefined,"),
  ('EA09 ein leeres Bundesland gilt wieder als Eingabe', EAF, *_LAND),
  ('EA10 eine fehlende Steuerklasse ist wieder die Klasse 1', EAF,
   "      ? klasse : (stamm?.steuerklasse ?? 1)) as PayrollInput['taxClass'],", "      ? klasse : 1) as PayrollInput['taxClass'],"),
  ('EA11 eine Steuerklasse, die es nicht gibt, gilt', EAF,
   "    taxClass: (gegeben(maske.taxClass) && [1, 2, 3, 4, 5, 6].includes(klasse)", "    taxClass: (gegeben(maske.taxClass)"),
  ('EA12 die Kinderfreibeträge kommen nicht aus den Stammdaten', EAF,
   " : (stamm?.kinderfreibetraege ?? 0),", " : 0,"),
  ('EA13 die Versicherungsart kommt nicht aus den Stammdaten', EAF,
   "      : (stamm?.versicherungsart === 'PKV' ? 'PKV' : 'GKV'),", "      : 'GKV',"),
  ('EA14 der Beitrag zur privaten Versicherung kommt nicht aus den Stammdaten', EAF,
   "    pkvMonthly: gegeben(maske.pkv) ? zahl(maske.pkv) : (stamm?.pkvBeitrag ?? undefined),", "    pkvMonthly: gegeben(maske.pkv) ? zahl(maske.pkv) : undefined,"),
  ('EA15 die Kirchensteuer kommt nicht aus den Stammdaten', EAF,
   "    churchTax: typeof maske.churchTax === 'boolean' ? maske.churchTax : mitKirche(stamm?.konfession),", "    churchTax: maske.churchTax === true,"),
  ('EA16 das Monatsgehalt der Stammdaten steht neben einem eingegebenen Stundenlohn', EAF,
   "  const monatsgehalt = lohnGenannt\n    ? (gegeben(maske.monthlyWage) ? zahl(maske.monthlyWage) : undefined)", "  const monatsgehalt = gegeben(maske.monthlyWage)\n    ? zahl(maske.monthlyWage)"),
  ('EA17 das Monatsgehalt kommt nicht aus den Stammdaten', EAF,
   "    : (stamm?.lohnart === 'monat' ? (stamm.monatsgehalt ?? undefined) : undefined)", "    : undefined"),
  ('EA18 der Stundenlohn kommt nicht aus den Stammdaten', EAF,
   "    : (stamm?.lohnart === 'stunde' ? (stamm.stundenlohn ?? undefined) : undefined)", "    : undefined"),
  ('EA19 negative Stunden zählen', EAF,
   "  return Number.isFinite(n) && n >= 0 ? n : 0", "  return Number.isFinite(n) ? n : 0"),
  ('EA20 ein eingegebener Zuschlagsbetrag wird verworfen', EAF,
   "    nightSurcharge: betrag(maske.nightSurcharge),", "    nightSurcharge: undefined,"),
  ('EA21 der Abrechnungsmonat kommt nicht mit', EAF,
   "    monat: lage.monat,\n", ""),
  ('EA22 die SV-Tage kommen nicht mit', EAF,
   "    svTage: lage.svTage,", "    svTage: 30,"),
  ('EA23 die Umlagesätze kommen nicht mit', EAF,
   "    umlagesaetze: lage.umlagesaetze,", "    umlagesaetze: undefined,"),
  ('EA24 die Teilnahme an der U1 kommt nicht mit', EAF,
   "    umlagepflichtigU1: lage.umlagepflichtigU1,\n", ""),
  ('EA25 die Personalakte geht den Lohn-Stammdaten vor', EAF,
   "    hasChildren: stamm?.hatKinder ?? lage.hatKinderLautAkte ?? undefined,", "    hasChildren: lage.hatKinderLautAkte ?? stamm?.hatKinder ?? undefined,"),
  ('EA26 die Befreiung von der Rentenversicherung kommt nicht an', EAF,
   "    rvExempt: stamm?.rentenversicherungspflichtig === false,", "    rvExempt: false,"),
  ('EA27 das Entgelt der weiteren Beschäftigung kommt nicht an', EAF,
   "    weiteresEntgelt: stamm?.weiteresEntgelt ?? undefined,", "    weiteresEntgelt: undefined,"),
  ('EA28 eine abweichende Steuerklasse wird nicht genannt', EAF,
   "  if (stamm.steuerklasse != null && stamm.steuerklasse !== e.taxClass) {", "  if (stamm.steuerklasse != null && stamm.steuerklasse > 99) {"),
  ('EA29 das Kürzel gilt als anderes Land', EAF,
   "const land = (b: string) => LAENDER[b.trim().toUpperCase()] ?? b.trim()", "const land = (b: string) => b.trim()"),
  ('EA30 ein abweichender Beitrag zur privaten Versicherung wird nicht genannt', EAF,
   "&& stamm.pkvBeitrag !== e.pkvMonthly) {", "&& stamm.pkvBeitrag > 1e9) {"),
  ('EA31 „mit" und „ohne" Kirchensteuer sind vertauscht', EAF,
   "    a.push(e.churchTax ? 'mit Kirchensteuer statt ohne' : 'ohne Kirchensteuer statt mit')", "    a.push(e.churchTax ? 'ohne Kirchensteuer statt mit' : 'mit Kirchensteuer statt ohne')"),
  ('EA32 ein leeres Feld der Stammdaten gilt als Widerspruch', EAF,
   "  if (stamm.kinderfreibetraege != null && stamm.kinderfreibetraege !== e.childCount) {", "  if (stamm.kinderfreibetraege !== e.childCount) {"),
  ('EA33 ein abweichendes Monatsgehalt wird nicht genannt', EAF,
   "    if (stammMonat != null && stammMonat !== e.monthlyWage) a.push(", "    if (stammMonat != null && stammMonat > 1e9) a.push("),
  ('EA34 der Satz sagt nicht, dass der Lohnlauf den Entwurf neu rechnet', EAF,
   "    + 'Solange diese Abrechnung ein Entwurf ist, rechnet der Lohnlauf sie neu; freigegeben bleibt sie, wie sie ist.'", "    + ''"),
  ('EA35 eingegebene Zuschlagsbeträge nennt der Satz nicht', EAF,
   "    + (zuschlaege > 0\n", "    + (zuschlaege > 1e9\n"),
  ('EA36 der erste Satz hat keine eigene Art', EAF, *_ART_VON_HAND),
  ('EA37 dass es keine Stammdaten gibt, steht nicht da', EAF, *_OHNE_STAMM_SATZ),
  ('EA38 dass die Kasse fehlt, steht nicht da', EAF, *_OHNE_KASSE_SATZ),
  ('EA39 die Abweichungen stehen nicht da', EAF, *_ABWEICHUNG_SATZ),
  ('EA40 was den Betrieb betrifft, steht an der Abrechnung', EAF,
   "    abrechnung: meldungen.filter(m => !istBetriebssache(m)),", "    abrechnung: meldungen,"),
  ('EA41 ohne Kasse gehen U1 und U2 trotzdem an den Betrieb', EAF, *_OHNE_KASSE_BETRIEB),
  ('EA42 ohne Kasse geht GAR nichts an den Betrieb — auch nicht die Insolvenzgeldumlage', EAF,
   "!(ohneKasse && /^Der U[12]-Satz/.test(m))", "!ohneKasse"),
  ('EA43 der Lohnlauf nennt die Zahlen der ersetzten Abrechnung nicht', EAF, *_ERSETZT_ZAHLEN),
  # Die Wächter am Quelltext der Schnittstelle, des Laufs und der Seite
  ('EA50 WÄCHTER: die Schnittstelle gibt die Stammdaten nicht weiter', RT, *_STAMM_WEG),
  ('EA51 WÄCHTER: eine Spalte wird beim Überschreiben nicht zurückgesetzt', RT, *_KUG),
  ('EA52 WÄCHTER: die Vorschau endet nicht vor dem Speichern', RT, *_VORSCHAU),
  ('EA53 WÄCHTER: der Lohnlauf sagt nicht, dass er eine Abrechnung von Hand ersetzt', RV, *_SAGT),
  ('EA54 WÄCHTER: der Lohnlauf nimmt das Merkmal nicht zurück', RV, *_ZURUECK),
  ('EA55 WÄCHTER: die Maske schließt, obwohl das Speichern gescheitert ist', LSEITE, *_SCHLIESST),
  ('EA56 WÄCHTER: die Vorschau fragt den Server nicht', LSEITE,
   "        body: JSON.stringify({ ...werte(), vorschau: true }),", "        body: JSON.stringify({ ...werte() }),"),
  ('EA57 WÄCHTER: die Marke „von Hand" steht nicht an der Zeile', LSEITE,
   'data-lohn="marke-von-hand"', 'data-lohn="marke"'),
  ('EA58 WÄCHTER: abgelehnt wird erst NACH dem Rechnen', RT,
   [("  if (gruende.length > 0) {\n    return NextResponse.json({ error: sperrtext(gruende) }, { status: 409 })\n  }\n", ""),
    ("  if (vorschau) {", "  if (gruende.length > 0) {\n    return NextResponse.json({ error: sperrtext(gruende) }, { status: 409 })\n  }\n  if (vorschau) {")]),
  ('EA59 WÄCHTER: der Lohnlauf fragt die Umlagen wieder an eigener Stelle', RV,
   "  const umlagen = await umlageGrundlagen(customerId, year, month)", "  const umlagen = await umlageGrundlagen(customerId, year, month + 0)"),
]

# ── Modultests: lohnhinweise.test.ts (Zusatz zur Runde `lh`) ────────────────
LH_ZUSATZ = [
  ('HU60 „von Hand gerechnet" steht nicht zuerst', LHL, *_ZUERST),
  ('HU61 die Art „vonHand" gibt es nicht', LHL,
   "  vonHand: 'Von Hand gerechnet',\n", ""),
  ('HU62 WÄCHTER: der Einzelweg ersetzt die Hinweise zum Betrieb', RT,
   "    betrieb: 'ergaenzen',", "    betrieb: 'ersetzen',"),
  ('HU63 WÄCHTER: der Einzelweg speichert die Hinweise zur Person nicht', RT, *_HINWEISE_PERSON),
]

# ── An der Schnittstelle: d29 ───────────────────────────────────────────────
D29 = [
  ('N01 die Stammdaten kommen nicht an — der Minijob wird wieder als Regelfall gerechnet', RT, *_STAMM_WEG),
  ('N02 die Beschäftigungsart kommt nicht an', EAF, *_ART),
  ('N03 ein leeres Bundesland gilt wieder als Eingabe', EAF, *_LAND),
  ('N04 die Umlagesätze der Kasse kommen nicht an', RT,
   "    umlagesaetze: umlagen.saetzeFuer(profil?.krankenkasse),", "    umlagesaetze: undefined,"),
  ('N05 die Teilnahme an der U1 ist verdreht', RT,
   "    umlagepflichtigU1: umlagen.u1Pflichtig,", "    umlagepflichtigU1: !umlagen.u1Pflichtig,"),
  ('N06 der Teilmonat kommt nicht an', RT,
   "    svTage: teil.svTage,", "    svTage: 30,"),
  ('N08 wer nicht beschäftigt ist, wird trotzdem gerechnet', RT,
   "  if (!teil.beschaeftigt) {", "  if (!teil.beschaeftigt && year < 0) {"),
  ('N09 eine Einmalzahlung sperrt nicht', RT, *_EINMAL),
  ('N10 eine Korrektur sperrt nicht', RT,
   "    korrekturen,\n    pfaendungen,", "    korrekturen: 0,\n    pfaendungen,"),
  ('N11 nur die OFFENE Korrektur sperrt — die ausgeglichene nicht', RT,
   "ausgleichMonat: month, status: { in: ['offen', 'ausgeglichen'] } },", "ausgleichMonat: month, status: 'offen' },"),
  ('N12 eine Pfändung sperrt nicht', RT, *_PFAENDUNG),
  ('N13 die Altersvorsorge sperrt nicht', RT,
   "    altersvorsorge: altersvorsorge.ergebnis !== null,", "    altersvorsorge: false,"),
  ('N14 Kurzarbeit sperrt nicht', RT,
   "    kurzarbeit: !!kurzarbeit && kurzarbeit.customerId === customerId,", "    kurzarbeit: false,"),
  ('N15 die Ablehnung nennt ihren Grund nicht', RT,
   "    return NextResponse.json({ error: sperrtext(gruende) }, { status: 409 })", "    return NextResponse.json({ error: 'Diese Abrechnung lässt sich nicht von Hand rechnen.' }, { status: 409 })"),
  ('N16 die Vorschau schreibt', RT, *_VORSCHAU),
  ('N17 die Vorschau nennt die Hinweise nicht', RT,
   "{ vorschau: true, ergebnis: r, hinweise, betrieb: meldungen.betrieb }", "{ vorschau: true, ergebnis: r, hinweise: [], betrieb: meldungen.betrieb }"),
  ('N18 das Merkmal „von Hand" wird nicht gesetzt', RT, *_VON_HAND_WAHR),
  ('N19 das fiktive Entgelt der Kurzarbeit bleibt vom Entwurf davor stehen', RT, *_KUG),
  ('N20 die Korrektur bleibt vom Entwurf davor stehen', RT,
   "    korrekturNetto: 0,\n", ""),
  ('N21 die Pfändung bleibt vom Entwurf davor stehen', RT,
   "    pfaendungBetrag: 0,\n", ""),
  ('N22 die steuerfreie Umwandlung bleibt vom Entwurf davor stehen', RT,
   "    bavMinderungSteuer: 0,\n", ""),
  ('N23 die beitragsfreie Umwandlung bleibt stehen', RT,
   "    bavMinderungSv: 0,\n", ""),
  ('N24 der Arbeitgeberzuschuss bleibt stehen', RT,
   "    bavZuschussAG: 0,\n", ""),
  ('N25 die Auszahlung bleibt vom Entwurf davor stehen', RT,
   "    kugFiktivEntgelt: 0,\n    auszahlungsbetrag: r.netto,", "    kugFiktivEntgelt: 0,"),
  ('N26 die gemeinsame Liste der Felder nennt die Beschäftigungsart nicht — auf BEIDEN Wegen bleibt sie stehen', PM,
   "    beschaeftigungsart: r.beschaeftigungsart,\n", ""),
  ('N27 die Hinweise zur Person werden nicht gespeichert', RT, *_HINWEISE_PERSON),
  ('N28 der Einzelweg ERSETZT die Hinweise zum Betrieb', RT,
   "    betrieb: 'ergaenzen',", "    betrieb: 'ersetzen',"),
  ('N29 was den Betrieb betrifft, wird nicht gespeichert', RT,
   "      ...meldungen.betrieb.map(zumBetrieb),\n", ""),
  ('N30 ohne Kasse gehen U1 und U2 trotzdem an den Betrieb', EAF, *_OHNE_KASSE_BETRIEB),
  ('N31 dass die Kasse fehlt, steht nicht an der Abrechnung', EAF, *_OHNE_KASSE_SATZ),
  ('N32 dass es keine Stammdaten gibt, steht nicht an der Abrechnung', EAF, *_OHNE_STAMM_SATZ),
  ('N33 der Lohnlauf sagt nicht, dass er eine Abrechnung von Hand ersetzt hat', RV, *_SAGT),
  ('N34 der Lohnlauf nimmt das Merkmal nicht zurück', RV, *_ZURUECK),
  ('N35 der Lohnlauf sagt es bei JEDEM Entwurf', RV,
   "    if (vorhanden?.vonHand) sage(m, ersetztText(vorhanden))", "    if (vorhanden) sage(m, ersetztText(vorhanden))"),
  ('N36 eine freigegebene Abrechnung wird überschrieben', RT,
   "  if (vorhanden && vorhanden.status !== 'draft') {\n    return NextResponse.json({\n      error: 'Diese Abrechnung ist bereits freigegeben und kann nicht überschrieben werden. '",
   "  if (vorhanden && vorhanden.status === 'gibt-es-nicht') {\n    return NextResponse.json({\n      error: 'Diese Abrechnung ist bereits freigegeben und kann nicht überschrieben werden. '"),
  ('N37 die gemeinsame Stelle verdreht die Teilnahme an der U1', UL,
   "  return { saetzeFuer, u1Pflichtig: groesse.u1Pflichtig }", "  return { saetzeFuer, u1Pflichtig: !groesse.u1Pflichtig }"),
  ('N38 die gemeinsame Stelle kennt die Sätze der Kasse nicht', UL,
   "    return saetzeFuerMonat(kasse, wahlListe, katalogListe, year, month)", "    return { u1: null, u2: null, u1Erstattung: null }"),
  ('N39 die Abweichungen von den Stammdaten stehen nicht da', EAF, *_ABWEICHUNG_SATZ),
  ('N40 eine eingegebene Steuerklasse gilt nicht', EAF,
   "      ? klasse : (stamm?.steuerklasse ?? 1)) as PayrollInput['taxClass'],", "      ? (stamm?.steuerklasse ?? klasse) : (stamm?.steuerklasse ?? 1)) as PayrollInput['taxClass'],"),
  ('N41 der Lohnlauf nennt die Zahlen der ersetzten Abrechnung nicht', EAF, *_ERSETZT_ZAHLEN),
  ('N42 der Satz „von Hand gerechnet" hat keine eigene Art', EAF, *_ART_VON_HAND),
  ('N43 ein eingegebenes Gehalt gilt nicht', EAF,
   "    ? (gegeben(maske.monthlyWage) ? zahl(maske.monthlyWage) : undefined)\n    : (stamm?.lohnart === 'monat'", "    ? (stamm?.lohnart === 'monat' ? (stamm.monatsgehalt ?? undefined) : undefined)\n    : (stamm?.lohnart === 'monat'"),
  ('N44 der Absender bestimmt die Beschäftigungsart', EAF,
   "    beschaeftigungsart: stamm?.beschaeftigungsart ?? undefined,", "    beschaeftigungsart: (maske.beschaeftigungsart as string | undefined) ?? stamm?.beschaeftigungsart ?? undefined,"),
  ('N45 der Absender bestimmt die Auszahlung', RT,
   "    kugFiktivEntgelt: 0,\n    auszahlungsbetrag: r.netto,", "    kugFiktivEntgelt: 0,\n    auszahlungsbetrag: Number(body.auszahlungsbetrag ?? r.netto),"),
]

# ── Im Browser: lohn-von-hand ───────────────────────────────────────────────
LVH = [
  ('V01 die Maske steht wieder in der Seite — auf einer langen Seite außerhalb des Bildschirms', LSEITE,
   [("    <Modal open onClose={onClose} size=\"lg\" schliesstAmRand={false}\n      title={`Einzelne Abrechnung von Hand · ${MONTH_NAMES[month - 1]} ${year}`}>",
     "    <div className=\"fixed inset-0 z-50 bg-black/40 flex items-center justify-center px-4\"><div role=\"dialog\" aria-modal=\"true\" aria-label={`Einzelne Abrechnung von Hand · ${MONTH_NAMES[month - 1]} ${year}`} className=\"bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5\"><h2>{`Einzelne Abrechnung von Hand · ${MONTH_NAMES[month - 1]} ${year}`}</h2><button onClick={onClose} aria-label=\"Schließen\">×</button>"),
    ("        </fieldset>\n      </div>\n    </Modal>", "        </fieldset>\n      </div>\n    </div></div>")]),
  ('V02 das Gehalt wird nicht vorbelegt', LSEITE,
   "        monthlyWage: p.lohnart === 'monat' ? (p.monatsgehalt ?? undefined) : undefined,", "        monthlyWage: undefined,"),
  ('V03 die Steuerklasse wird nicht vorbelegt', LSEITE,
   "        taxClass: ([1, 2, 3, 4, 5, 6].includes(Number(p.steuerklasse)) ? Number(p.steuerklasse) : 1) as TaxClass,", "        taxClass: 1 as TaxClass,"),
  ('V04 als was die Person beschäftigt ist, steht nicht da', LSEITE,
   '<strong data-lohn="hand-vereinbart">{vereinbart}</strong>', '<strong data-lohn="hand-vereinbart">{vereinbart.slice(0, 0)}</strong>'),
  ('V05 die Pauschsteuer nennt die Maske nicht', LSEITE,
   "(profil.pauschalsteuer ? ' mit 2 % Pauschsteuer' : ' ohne Pauschsteuer')", "(profil.pauschalsteuer ? '' : ' ohne Pauschsteuer')"),
  ('V06 der Server rechnet wieder ohne die Stammdaten — der Fall', RT, *_STAMM_WEG),
  ('V07 das Ergebnis bleibt stehen, wenn sich die Eingabe ändert', LSEITE,
   "    setForm(f => ({ ...f, ...teil }))\n    verwerfen()\n", "    setForm(f => ({ ...f, ...teil }))\n"),
  ('V08 eine späte Antwort auf „Berechnen" kommt auf den Bildschirm', LSEITE,
   "      if (nummer !== anfrage.current) return\n      if (!res.ok || !antwort.ergebnis) {", "      if (!res.ok || !antwort.ergebnis) {"),
  ('V09 beim Wechsel der Person bleiben Lohn und Steuerklasse stehen', LSEITE,
   "    aendern({ employeeId: id, ...OHNE_PERSON })", "    aendern({ employeeId: id })"),
  ('V10 späte Stammdaten schreiben in die Maske', LSEITE,
   "      if (nummer !== stammAnfrage.current) return\n      if (!res.ok) { setStamm({ zustand: 'fehler' }); return }", "      if (!res.ok) { setStamm({ zustand: 'fehler' }); return }"),
  ('V11 eine Ablehnung zeigt die Maske nicht', LSEITE,
   "        setMeldung(fehlertext(antwort, 'Die Abrechnung ließ sich nicht rechnen.'))", "        setMeldung(null)"),
  ('V12 der Server lehnt bei einer Pfändung nicht ab', RT, *_PFAENDUNG),
  ('V13 die Maske schließt, obwohl das Speichern gescheitert ist', LSEITE, *_SCHLIESST),
  ('V14 die Marke „von Hand" steht nicht an der Zeile', LSEITE,
   "                        {e.vonHand && (", "                        {e.vonHand && e.brutto < 0 && ("),
  ('V15 der Server setzt das Merkmal nicht', RT, *_VON_HAND_WAHR),
  ('V16 „Von Hand gerechnet." steht nicht zuerst', LHL, *_ZUERST),
  ('V17 der Lohnlauf sagt nicht, dass er ersetzt hat', RV, *_SAGT),
  ('V18 dass Speichern einen Entwurf ersetzt, steht nicht da', LSEITE,
   "              {schonDa && schonDa.status === 'draft' && (", "              {schonDa && schonDa.status === 'gibt-es-nicht' && ("),
  ('V19 die Herkunft des Entwurfs ist vertauscht', LSEITE,
   "{schonDa.vonHand ? ', von Hand gerechnet' : ', aus dem Lohnlauf'}", "{schonDa.vonHand ? ', aus dem Lohnlauf' : ', von Hand gerechnet'}"),
  ('V20 die Maske gehört nicht zu ihrem Monat', LSEITE,
   "          key={`${year}-${month}`}\n          employees={employees}\n          vorhandene={entries}", "          employees={employees}\n          vorhandene={entries}"),
  ('V21 ein Klick neben die Maske schließt sie', LSEITE,
   "<Modal open onClose={onClose} size=\"lg\" schliesstAmRand={false}", "<Modal open onClose={onClose} size=\"lg\" schliesstAmRand={true}"),
  ('V22 der Knopf am Ende der Maske schließt sie nicht', LSEITE,
   "            onClick={onClose}\n            data-lohn=\"hand-abbrechen\"", "            onClick={() => undefined}\n            data-lohn=\"hand-abbrechen\""),
  ('V23 das Ergebnis steht auf dem schmalen Bildschirm wieder in zwei Spalten', LSEITE,
   '<div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">', '<div className="grid grid-cols-2 gap-2 text-sm">'),
  ('V24 Steuer und Versicherung stehen auf dem schmalen Bildschirm wieder in zwei Spalten', LSEITE,
   '<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">', '<div className="grid grid-cols-2 gap-3">'),
  ('V25 der Kasten behauptet eine Vorbereitung, die es nicht gab', KASTEN,
   "              Zu den Abrechnungen dieses Monats: {gruppen.anzahl}", "              Aus der letzten Vorbereitung dieses Monats: {gruppen.anzahl}"),
  ('V26 dass aus den Zuschlagsstunden nichts gerechnet wird, steht nicht da', LSEITE,
   '<p className="mt-2 text-xs text-gray-700 leading-relaxed" data-lohn="hand-zuschlaege">', '<p hidden className="mt-2 text-xs text-gray-700 leading-relaxed" data-lohn="hand-zuschlaege">'),
  ('V27 ohne Person lässt sich rechnen', LSEITE,
   "            disabled={!form.employeeId || rechnet || stamm.zustand === 'laedt'}", "            disabled={rechnet || stamm.zustand === 'laedt'}"),
  ('V28 während die Stammdaten laden, lässt sich rechnen', LSEITE,
   "            disabled={!form.employeeId || rechnet || stamm.zustand === 'laedt'}", "            disabled={!form.employeeId || rechnet}"),
  ('V29 in der Überschrift steht der Monat nicht', LSEITE,
   "      title={`Einzelne Abrechnung von Hand · ${MONTH_NAMES[month - 1]} ${year}`}>", "      title=\"Einzelne Abrechnung von Hand\">"),
  ('V30 der Knopf in der Kopfzeile hat keinen Namen', MODAL,
   'aria-label="Schließen" className="p-2 rounded-xl', 'className="p-2 rounded-xl'),
  ('V31 die Hinweise der Vorschau zeigt die Maske nicht', LSEITE,
   "        hinweise: Array.isArray(antwort.hinweise) ? antwort.hinweise : [],", "        hinweise: [],"),
  ('V32 als was abgerechnet wurde, steht in der Sprache des Programms da', LSEITE,
   "<strong data-lohn=\"hand-art\">{ART_NAMEN[result.beschaeftigungsart] ?? result.beschaeftigungsart}</strong>", "<strong data-lohn=\"hand-art\">{result.beschaeftigungsart}</strong>"),
  ('V33 gespeichert wird etwas anderes, als die Vorschau zeigte', LSEITE,
   "        body: JSON.stringify(werte()),", "        body: JSON.stringify({ ...werte(), monthlyWage: 1 }),"),
  ('V34 nach dem Speichern lädt die Seite nicht neu', LSEITE,
   "          onGespeichert={() => { setShowModal(false); void load() }}", "          onGespeichert={() => { setShowModal(false) }}"),
  ('V35 die Vorschau rechnet nicht auf dem Server', LSEITE,
   "        body: JSON.stringify({ ...werte(), vorschau: true }),", "        body: JSON.stringify({ ...werte(), vorschau: true, monthlyWage: 9999 }),"),
  ('V36 der Lohnlauf nimmt das Merkmal nicht zurück', RV, *_ZURUECK),
  ('V37 beim Speichern sagt der Knopf nichts', LSEITE,
   "                {speichert ? 'Wird gespeichert …' : 'Speichern'}", "                {'Speichern'}"),
  ('V38 beim Speichern ruht die Maske nicht — ein zweiter Klick speichert noch einmal', LSEITE,
   '<fieldset disabled={speichert} className="space-y-6 min-w-0">', '<fieldset disabled={speichert && year < 0} className="space-y-6 min-w-0">'),
  ('V39 die Umlagen der Kasse fehlen in den Kosten des Arbeitgebers', RT,
   "    umlagesaetze: umlagen.saetzeFuer(profil?.krankenkasse),", "    umlagesaetze: undefined,"),
  ('V40 die Teilnahme an der U1 ist verdreht', RT,
   "    umlagepflichtigU1: umlagen.u1Pflichtig,", "    umlagepflichtigU1: !umlagen.u1Pflichtig,"),
]

# ── Frühere Schritte, deren Stelle §342 verändert hat (die übrigen Muster dieser Schritte sind verloren) ────────
D26_ZUSATZ = [
  ('JS15 Einzelweg: schreibt die Angaben nicht mit', RT,
   "    }, r),\n    // Was nur der Lohnlauf kennt.", "    }, r),\n    beitragspflichtigRv: undefined,\n    beitragspflichtigKv: undefined,\n    // Was nur der Lohnlauf kennt."),
]
D27_ZUSATZ = [
  ('HS06 der Einzelweg speichert seine Hinweise nicht', RT, *_HINWEISE_PERSON),
  ('HS07 der Einzelweg ersetzt auch die Hinweise zum Betrieb', RT,
   "    personen: [employeeId],\n    betrieb: 'ergaenzen',", "    personen: [employeeId],\n    betrieb: 'ersetzen',"),
  ('HS08 der Einzelweg lässt die alten Hinweise der Person stehen', RT,
   "    personen: [employeeId],\n    betrieb: 'ergaenzen',", "    personen: [],\n    betrieb: 'ergaenzen',"),
  ('HS16 der Einzelweg schreibt, was den Betrieb betrifft, an die Person', RT,
   "    ...meldungen.abrechnung.map(text => ({ art: 'hinweis' as const, text })),", "    ...r.warnings.map(text => ({ art: 'hinweis' as const, text })),"),
  ('HS21 der Einzelweg rechnet trotz erfasster Einmalzahlung', RT, *_EINMAL),
]
LHB_ZUSATZ = [
  ('HB01 Seite: die Antwort, die zuletzt ankommt, gewinnt', LSEITE,
   "      if (nummer !== laufend.current) return null\n      if (!eRes.ok) {", "      if (!eRes.ok) {"),
  ('HB21 Kasten: im Kopf steht die Zahl der Personen statt der Hinweise', KASTEN,
   "Zu den Abrechnungen dieses Monats: {gruppen.anzahl} {gruppen.anzahl === 1 ? 'Hinweis' : 'Hinweise'}",
   "Zu den Abrechnungen dieses Monats: {gruppen.personenOhneAbrechnung} {gruppen.anzahl === 1 ? 'Hinweis' : 'Hinweise'}"),
]

_BROWSER = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'ea':  (['npx', 'vitest', 'run', 'src/lib/__tests__/einzelabrechnung.test.ts'], EA, {}, 'modul'),
  'lh':  (['npx', 'vitest', 'run', 'src/lib/__tests__/lohnhinweise.test.ts'], LH_ZUSATZ, {}, 'modul'),
  'd29': (['node', '--env-file=.env', 'pruefungen/d29-einzelabrechnung.mjs'], D29, {}, 'lauf'),
  'd26': (['node', '--env-file=.env', 'pruefungen/d26-einmalzahlung-jahresgrenze.mjs'], D26_ZUSATZ, {}, 'lauf'),
  'd27': (['node', '--env-file=.env', 'pruefungen/d27-lohn-hinweise.mjs'], D27_ZUSATZ, {}, 'lauf'),
  'lvh': (['node', '--env-file=.env', 'pruefungen/browser/lohn-von-hand.mjs'], LVH, _BROWSER, 'lauf'),
  'lhb': (['node', '--env-file=.env', 'pruefungen/browser/lohn-hinweise.mjs'], LHB_ZUSATZ, _BROWSER, 'lauf'),
}
