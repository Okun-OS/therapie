# -*- coding: utf-8 -*-
"""§360 Die Gegenproben zur Seite der Leitung (Erklärung der Eltern) — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen Grund ist
nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Drei Runden: `lm` an den Modultests und Wächtern, `la` an der Schnittstelle (`ap-kita-erklaerung`), `lb` im
Browser (`browser/kita-erklaerung`). Die zwei letzten brauchen den laufenden Server.

DERSELBE FEHLER IN MEHREREN RUNDEN
Mit Absicht, wie in `s357.py`: Der Wächter liest den Quelltext, die Schnittstelle fragt den Server, der Browser
sieht den Bildschirm.

WAS HIER NICHT STEHT, UND WARUM
`L17` (zum „geführt als" zählen Kontakte ANDERER Kinder) steht NUR in der Runde `lm`. Welchen von zwei Kontakten
desselben Kontos die Datenbank zuerst liefert, ist nicht festgelegt — ein Check an der Schnittstelle fände den
Fehler in einem Lauf und im nächsten nicht. Den Bezug auf DIESES Kind hält der Wächter fest.

Dass die Leitung den Vergleich LIEST, bevor sie übernimmt, prüft nichts. Geprüft ist, dass er dasteht, dass er
gegen den Stand gerechnet ist, der mitgeschickt wird, und dass der Server abweist, wenn dieser Stand nicht mehr gilt.
"""

ER = 'src/lib/kita/erklaerung.ts'
ED = 'src/lib/kita/erklaerungsdaten.ts'
RD = 'src/app/api/kita/erklaerungen/[id]/route.ts'
RU = 'src/app/api/kita/uebersicht/route.ts'
RK = 'src/app/api/kita/kinder/[id]/route.ts'
KE = 'src/components/kita/Kindererklaerungen.tsx'
KV = 'src/components/kita/Kinderverwaltung.tsx'
KL = 'src/components/kita/KitaLeitung.tsx'
KH = 'src/components/kita/Kinderheimweg.tsx'

_VERGLEICH = "    if (e.gesehen !== await heimwegFassungLesen(db, kind.id)) {"
_OFFEN = "    if (zeile.status !== 'eingereicht') {\n      return {\n        ok: false as const, status: 409, grund: 'nicht_mehr_offen',\n        text: 'Diese Erklärung wartet nicht mehr auf eine Entscheidung"
_NACHLADEN = "      if (r.body.grund === 'nicht_mehr_offen' || r.body.grund === 'inzwischen_geaendert') await onEntschieden(false)"
_MARKE = "{e.sofortEntfallen && <>{' '}<span"

# ── Der Server ────────────────────────────────────────────────────────────────────────────────────────────────
_L01 = ('L01 Übersicht: die wartenden Erklärungen fehlen in der Antwort', RU,
        [("    offeneErklaerungen: offeneErkl,\n", "")])
_L02 = ('L02 Übersicht: gefragt wird nach ALLEN Häusern der Sitzung, nicht nach dem gezeigten', RU,
        [("  const offeneErkl = await offeneErklaerungen(k.customerId, standorte, tag)",
          "  const offeneErkl = await offeneErklaerungen(k.customerId, k.standortIds, tag)")])
_L03 = ('L03 Übersicht: auch Kinder, deren Betreuung beendet ist', ED,
        [("      OR: [{ betreuungBis: null }, { betreuungBis: { gte: heute } }],\n", "")])
_L04 = ('L04 Übersicht: der letzte Tag der Betreuung zählt schon nicht mehr', ED,
        [("{ betreuungBis: { gte: heute } }", "{ betreuungBis: { gt: heute } }")])
_L05 = ('L05 Entscheiden: der letzte Tag der Betreuung gilt schon als beendet', ED,
        [("    if (kind.betreuungBis && kind.betreuungBis < e.heute) return BEENDET",
          "    if (kind.betreuungBis && kind.betreuungBis <= e.heute) return BEENDET")])
_L06 = ('L06 Übersicht: die jüngste Erklärung zuerst', ED,
        [("    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],\n  })\n  if (offen.length === 0) return []",
          "    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],\n  })\n  if (offen.length === 0) return []")])
_L07 = ('L07 Übersicht: „schon entfallen" steht nie da', ED,
        [("      sofortEntfallen: o.sofortEntfallen.length > 0,", "      sofortEntfallen: false,")])
_L08 = ('L08 Akte: die Erklärungen fehlen in der Antwort', RK, [("    erklaerungen,\n", "")])
_L09 = ('L09 Akte: die Nummer des Zugangs zählt von der JÜNGSTEN Erklärung her', ED,
        [("  const konten = Array.from(new Set([...zeilen].reverse().map(z => z.userId)))",
          "  const konten = Array.from(new Set(zeilen.map(z => z.userId)))")])
_L10 = ('L10 Akte: „geführt als" kommt vom ersten Kontakt, nicht von dem des Kontos', ED,
        [("    gefuehrtAls: kitaEntschluesseln(kontakte.find(c => c.userId === userId)?.nameVerschluesselt),",
          "    gefuehrtAls: kitaEntschluesseln(kontakte[0]?.nameVerschluesselt),")])
_L11 = ('L11 Entscheiden: übernommen wird, ohne die Fassung zu vergleichen', ED, [(_VERGLEICH, "    if (false) {")])
_L12 = ('L12 Route: die Fassung wird nicht verlangt', RD, [("    if (!istFassung(b.fassung)) {", "    if (false) {")])
_L13 = ('L13 Entscheiden: verglichen wird, BEVOR feststeht, ob die Erklärung noch wartet', ED,
        [(_VERGLEICH, "    if (false) {"),
         (_OFFEN,
          "    if (e.aktion === 'uebernehmen' && e.gesehen !== await heimwegFassungLesen(db, kind.id)) {\n"
          "      return { ok: false as const, status: 409, grund: 'inzwischen_geaendert', text: 'Gegenprobe.' }\n"
          "    }\n" + _OFFEN)])
_L14 = ('L14 Akte: das Öffnen steht zweimal im Zugriffsprotokoll', RK,
        [("  await zugriffFesthalten(k, 'kontakte', { kindId: kind.id })\n",
          "  await zugriffFesthalten(k, 'kontakte', { kindId: kind.id })\n  await zugriffFesthalten(k, 'kontakte', { kindId: kind.id })\n")])
_L15 = ('L15 Übersicht: der Blick steht nicht im Zugriffsprotokoll', RU, [("  await zugriffFesthalten(k, 'uebersicht')\n", "")])
_L17 = ('L17 Akte: zum „geführt als" zählen Kontakte ANDERER Kinder', ED,
        [("    where: { kindId, userId: { in: konten } },", "    where: { userId: { in: konten } },")])

# ── Die Seite ─────────────────────────────────────────────────────────────────────────────────────────────────
_L21 = ('L21 Übersicht: der Block mit den wartenden Erklärungen fehlt', KL,
        [("      {(daten.offeneErklaerungen?.length ?? 0) > 0 && (", "      {false && (")])
_L22 = ('L22 Übersicht: die Markierung „schon entfallen" fehlt', KL, [(_MARKE, "{false && <>{' '}<span")])
_L23 = ('L23 Übersicht: vor „· schon entfallen" steht kein Leerzeichen', KL, [(_MARKE, "{e.sofortEntfallen && <><span")])
_L24 = ('L24 Akte: der Hinweis oben fehlt', KV, [("          {erklaerungWartet && (", "          {false && (")])
_L25 = ('L25 Akte: verglichen wird mit einer LEEREN Akte', KE,
        [("heimwegAenderungen(akteAlsWoche(heimweg), offen.woche)", "heimwegAenderungen([], offen.woche)")])
_L26 = ('L26 Akte: die Hervorhebung „darf damit allein gehen" fehlt', KE, [("      {a.neuAllein && (", "      {false && (")])
_L27 = ('L27 Akte: übernommen wird ohne Rückfrage', KE, [("    if (neuAllein.length > 0) {", "    if (false) {")])
_L28 = ('L28 Akte: die Fassung geht nicht mit', KE,
        [("        body: JSON.stringify(aktion === 'uebernehmen' ? { aktion, fassung } : { aktion, grund }),",
          "        body: JSON.stringify({ aktion, grund }),")])
_L29 = ('L29 Akte: nach der Übernahme liest der Abschnitt „Fester Heimweg" nicht neu ein', KV,
        [("            onEntschieden={geaendert => laden(geaendert ? ['heimweg'] : [])} />",
          "            onEntschieden={() => laden([])} />")])
_L30 = ('L30 Akte: der Anstoß zum Neueinlesen wird nicht gezählt', KV,
        [("    if (neu.includes('heimweg')) setHeimwegEinlesen(n => n + 1)\n", "")])
_L31 = ('L31 Akte: der Anstoß kommt beim Abschnitt nicht an', KV,
        [("            einlesen={heimwegEinlesen} betreuungstage=", "            betreuungstage=")])
_L32 = ('L32 Fester Heimweg: füllt sich neu, obwohl dort getippt wurde', KH, [("      if (beruehrt.current) return\n", "")])
_L33 = ('L33 Akte: nach „inzwischen geändert" lädt sie nicht nach', KE,
        [(_NACHLADEN, "      if (r.body.grund === 'nicht_mehr_offen') await onEntschieden(false)")])
_L34 = ('L34 Akte: nach „wartet nicht mehr" lädt sie nicht nach', KE,
        [(_NACHLADEN, "      if (r.body.grund === 'inzwischen_geaendert') await onEntschieden(false)")])
_L35 = ('L35 Akte: mit dem Nachladen verschwindet die Meldung', KE,
        [(_NACHLADEN, _NACHLADEN.replace("await onEntschieden(false)", "{ await onEntschieden(false); setMeldung('') }"))])
_L36 = ('L36 Akte: Ablehnen geht ohne Satz hinaus', KE, [("    if (!g.ok) {", "    if (false) {")])
_L37 = ('L37 Akte: die rote Meldung bleibt unter dem ausgefüllten Feld stehen', KE,
        [("            onChange={x => { setGrund(x.target.value); setGrundFehler('') }}",
          "            onChange={x => setGrund(x.target.value)}")])
_L38 = ('L38 Akte: „Doch nicht" verwirft den getippten Satz', KE,
        [("              onClick={() => { setLehntAb(false); setGrundFehler('') }} data-kita=\"erklaerung-ablehnen-zurueck\">",
          "              onClick={() => { setLehntAb(false); setGrundFehler(''); setGrund('') }} data-kita=\"erklaerung-ablehnen-zurueck\">")])
_L39 = ('L39 Akte: der Hinweis auf zwei Zugänge fehlt', KE, [("      {davor && (", "      {false && (")])
_L40 = ('L40 Akte: der Hinweis „schon geschehen" fehlt', KE,
        [("      {offen.sofortEntfallen.length > 0 && (", "      {false && (")])
_L41 = ('L41 Akte: bei beendeter Betreuung stehen die Knöpfe da', KE, [("      {beendet ? (", "      {false ? (")])
_L42 = ('L42 Verlauf: der Satz der Ablehnung fehlt', KE, [("                {e.grund && <p", "                {false && <p")])
_L43 = ('L43 Verlauf: welcher Tag sofort entfallen war, fehlt', KE,
        [("                  {e.sofortEntfallen.length > 0 && `", "                  {false && `")])
_L44 = ('L44 Akte: der Kasten ist nicht an die Erklärung gebunden', KE,
        [("        <Wartende key={offen.id} vorname=", "        <Wartende vorname=")])
_L45 = ('L45 Akte: nach dem Ersetzen fehlt der Satz, dass darunter eine ANDERE Erklärung steht', KE,
        [("          {offen && meldungZu && offen.id !== meldungZu && (", "          {false && (")])
_L46 = ('L46 Akte: der Satz „darunter steht die Erklärung, die JETZT wartet" steht auch über DERSELBEN Erklärung', KE,
        [("          {offen && meldungZu && offen.id !== meldungZu && (", "          {offen && meldungZu && (")])

# ── Die Regeln ────────────────────────────────────────────────────────────────────────────────────────────────
_L51 = ('L51 Vergleich: ein Tag, der nur in der Akte steht, „bleibt"', ER,
        [("const was: Aenderungsart = !vorher ? 'neu' : !nachher ? 'entfaellt'", "const was: Aenderungsart = !vorher ? 'neu' : !nachher ? 'bleibt'")])
_L52 = ('L52 Vergleich: „neu allein" auch dort, wo das Kind schon allein ging', ER,
        [("      neuAllein: nachher?.art === 'allein' && vorher?.art !== 'allein',", "      neuAllein: nachher?.art === 'allein',")])
_L53 = ('L53 Vergleich: „neu allein" nie', ER,
        [("      neuAllein: nachher?.art === 'allein' && vorher?.art !== 'allein',", "      neuAllein: false,")])
_L54 = ('L54 Vergleich: ein anderer Hinweis ist keine Änderung', ER,
        [("      : zeitUndArtGleich && vorher.hinweis === nachher.hinweis ? 'bleibt' : 'anders'", "      : zeitUndArtGleich ? 'bleibt' : 'anders'")])
_L55 = ('L55 Vergleich: „nur der Hinweis" nie', ER,
        [("      nurHinweis: was === 'anders' && zeitUndArtGleich,", "      nurHinweis: false,")])
_L56 = ('L56 Vergleich: ein leerer Hinweis ist etwas anderes als keiner', ER,
        [("art: z.art === 'allein' ? 'allein' : 'abholung', hinweis: z.hinweis || null }", "art: z.art === 'allein' ? 'allein' : 'abholung', hinweis: z.hinweis ?? null }")])
_L57 = ('L57 Vergleich: die Tage in der Reihenfolge, in der sie hereinkommen', ER,
        [("  const tage = Array.from(new Set([...akte, ...erklaert].map(z => z.wochentag))).sort((a, b) => a - b)",
          "  const tage = Array.from(new Set([...akte, ...erklaert].map(z => z.wochentag)))")])
_L58 = ('L58 Vergleich: eine Art, die es nicht gibt, gilt als „allein"', ER,
        [("art: z.art === 'allein' ? 'allein' : 'abholung', hinweis: z.hinweis || null }", "art: z.art === 'abholung' ? 'abholung' : 'allein', hinweis: z.hinweis || null }")])
_L59 = ('L59 aendertEtwas: jede Zeile zählt als Änderung', ER,
        [("  return aenderungen.some(a => a.was !== 'bleibt')", "  return aenderungen.length > 0")])
_L60 = ('L60 Zwei Zugänge: auch die eigene Berichtigung gilt als „etwas anderes"', ER,
        [("    if (davor.zugang === offen.zugang) continue\n", "")])
_L61 = ('L61 Zwei Zugänge: geschaut wird nur auf die Erklärung direkt davor', ER,
        [("  for (let j = i + 1; j < erklaerungen.length && erklaerungen[j].status === 'ersetzt'; j++) {",
          "  for (let j = i + 1; j < Math.min(i + 2, erklaerungen.length) && erklaerungen[j].status === 'ersetzt'; j++) {")])
_L62 = ('L62 Zwei Zugänge: die Kette endet nicht an einer Entscheidung', ER,
        [("  for (let j = i + 1; j < erklaerungen.length && erklaerungen[j].status === 'ersetzt'; j++) {",
          "  for (let j = i + 1; j < erklaerungen.length; j++) {")])
_L63 = ('L63 Zwei Zugänge: eine unlesbare Erklärung zählt nicht als abweichend', ER,
        [("    if (davor.woche === null || offen.woche === null) return davor\n", "    if (davor.woche === null || offen.woche === null) continue\n")])
_L64 = ('L64 Zwei Zugänge: auch DIESELBE Woche gilt als „etwas anderes"', ER,
        [("    if (aendertEtwas(heimwegAenderungen(davor.woche, offen.woche))) return davor\n", "    return davor\n")])

LM = [
  _L51,  # soll: ein Tag, der nur erklärt ist, ist neu — einer, der nur in der Akte steht, entfällt
  _L52,  # soll: was gleich ist, bleibt (ein Tag, der „allein" BLEIBT, ist nicht „neu allein") — und: „neu allein" steht GENAU dort
  _L53,  # soll: „neu allein" steht GENAU dort
  _L54,  # soll: gleicher Tag mit anderer Uhrzeit oder anderer Art ist „anders" — mit anderem Hinweis auch
  _L55,  # soll: gleicher Tag mit anderer Uhrzeit oder anderer Art ist „anders" … dann aber „nur der Hinweis"
  _L56,  # soll: was gleich ist, bleibt — ein leerer Hinweis ist dabei keiner
  _L57,  # soll: die Tage kommen in der Reihenfolge der Woche
  _L58,  # soll: eine Art, die es nicht gibt, gilt als „wird abgeholt"
  _L59,  # soll: aendertEtwas: Nur „bleibt" ist keine Änderung
  _L60,  # soll: GEGENPROBE: Derselbe Zugang berichtigt sich selbst
  _L61,  # soll: berichtigt der Vater seine Erklärung noch einmal, bleibt die der Mutter im Blick
  _L62,  # soll: eine Entscheidung beendet die Kette
  _L63,  # soll: lässt sich eine der beiden nicht lesen, steht der Hinweis da
  _L64,  # soll: GEGENPROBE: Beide erklären DASSELBE
  _L02,  # soll: die Übersicht fragt nach den Erklärungen der Häuser, die sie gerade ZEIGT
  _L03,  # soll: als „wartet" zählt nur, worüber sich noch entscheiden lässt
  _L04,  # soll: als „wartet" zählt nur, worüber sich noch entscheiden lässt
  _L05,  # soll: entschieden wird nur, was noch offen ist (der ältere Wächter aus §356 hält dieselbe Zeile fest) — und: als „wartet" zählt nur …
  _L09,  # soll: die Kennung des Kontos geht nicht hinaus — an ihrer Stelle steht eine laufende Nummer, gezählt von der ÄLTESTEN
  _L17,  # soll: die Kennung des Kontos geht nicht hinaus (… der Kontakt an DIESEM Kind)
  _L11,  # soll: verglichen wird unter der Sperre
  _L12,  # soll: die Schnittstelle verlangt die Fassung für das Übernehmen
  _L13,  # soll: verglichen wird unter der Sperre — nach allem, was die Erklärung selbst betrifft
  _L28,  # soll: mit dem Übernehmen geht die Fassung der Akte mit
  _L25,  # soll: mit dem Übernehmen geht die Fassung der Akte mit, GEGEN die verglichen wurde
  _L33,  # soll: die Meldung gehört zum Abschnitt … (nachgeladen wird bei beiden Gründen)
  _L34,  # soll: die Meldung gehört zum Abschnitt … (nachgeladen wird bei beiden Gründen)
  _L44,  # soll: der Kasten ist an die Kennung der Erklärung gebunden
  _L27,  # soll: wo das Kind damit neu allein gehen dürfte, fragt die Seite nach
  _L36,  # soll: … und ohne Satz geht keine Ablehnung hinaus
  _L29,  # soll: nach einer Übernahme stößt die Akte das Neueinlesen des Heimwegs an
  _L30,  # soll: nach einer Übernahme stößt die Akte das Neueinlesen des Heimwegs an
  _L31,  # soll: nach einer Übernahme stößt die Akte das Neueinlesen des Heimwegs an
  _L32,  # soll: … und der Abschnitt „Fester Heimweg" füllt auf diesen Anstoß nur neu, wenn dort nichts getippt ist
  _L21,  # soll: die Übersicht zeigt, FÜR WEN etwas wartet
  _L45,  # soll: steht nach dem Nachladen eine ANDERE Erklärung im Kasten, sagt die Meldung das dazu — und nur dann
  _L46,  # soll: steht nach dem Nachladen eine ANDERE Erklärung im Kasten, sagt die Meldung das dazu — und nur dann
]

LA = [
  _L01,  # soll: §360 In der ÜBERSICHT der Leitung steht, dass für Anna etwas wartet
  _L02,  # soll: GEGENPROBE: Der Träger sieht sie auch — nach Haus zwei gefragt nicht
  _L03,  # soll: §360 Kurts Betreuung endete gestern: Seine offene Erklärung steht in der Übersicht NICHT mehr
  _L04,  # soll: §360 Endet Kurts Betreuung HEUTE, wartet seine Erklärung noch in der Übersicht
  _L05,  # soll: §360 Endet Kurts Betreuung HEUTE … und entscheiden ließe sich auch noch
  _L06,  # soll: … in der Übersicht ist es für Anna EINE (die des Vaters); Bodos ältere steht davor — die älteste zuerst
  _L07,  # soll: Die Leitung sieht an der wartenden Erklärung, dass damit schon etwas entfallen ist (die Liste — dieselbe Funktion; der Check zur Übersicht käme danach)
  _L08,  # soll: §360 Die AKTE bringt die Erklärung mit
  _L09,  # soll: §360 In der Akte stehen jetzt zwei, die neueste zuerst — die Mutter ist Zugang 1, der Vater Zugang 2
  _L10,  # soll: §360 In der Akte stehen jetzt zwei … (jede unter dem Namen, unter dem die Einrichtung DIESEN Zugang führt)
  _L11,  # soll: KERN §360: Die Leitung übernimmt von dem Stand aus, den sie gesehen hat
  _L12,  # soll: §360 Übernehmen OHNE die Angabe, neben welchem Stand der Akte die Erklärung stand: 400, fassung_fehlt
  _L13,  # soll: §360 … auch mit der Fassung von VOR der Übernahme lautet die Antwort „nicht mehr offen"
  _L14,  # soll: Das Öffnen der Akte ist EIN Eintrag im Zugriffsprotokoll
  _L15,  # soll: … und dieser Blick ist EIN Eintrag „Übersicht" im Zugriffsprotokoll
]

LB = [
  _L21,  # soll: Die Übersicht nennt GENAU die acht Kinder
  _L22,  # soll: Die Übersicht nennt GENAU die acht Kinder … bei Cleo mit „schon entfallen"
  _L23,  # soll: Die Übersicht nennt GENAU die acht Kinder … bei Cleo mit „schon entfallen"
  _L06,  # soll: Die Übersicht nennt GENAU die acht Kinder … die älteste zuerst
  _L24,  # soll: Der Tipp auf „Anna … — prüfen" öffnet Annas Akte; oben steht, dass eine Erklärung wartet
  _L25,  # soll: Tag für Tag, was sich mit der Übernahme ändert: der Montag ANDERS, der Mittwoch BLEIBT, der Donnerstag ENTFÄLLT
  _L26,  # soll: KERN: Am Montag — und nur dort — steht hervorgehoben „darf damit allein gehen"
  _L27,  # soll: Vor dem Übernehmen fragt die Seite nach
  _L28,  # soll: KERN: Übernommen (200) — in Annas Akte steht jetzt GENAU die erklärte Woche
  _L29,  # soll: KERN: Der Abschnitt „Fester Heimweg" hat von selbst neu eingelesen
  _L30,  # soll: KERN: Der Abschnitt „Fester Heimweg" hat von selbst neu eingelesen
  _L31,  # soll: KERN: Der Abschnitt „Fester Heimweg" hat von selbst neu eingelesen
  _L39,  # soll: KERN: Bei Bodos Erklärung (vom Vater) steht, dass die Mutter davor etwas ANDERES erklärt hat
  _L36,  # soll: Ablehnen OHNE einen Satz: Die Seite sagt, was fehlt — und schickt nichts
  _L37,  # soll: Mit dem getippten Satz ist die Meldung „es fehlt ein Satz" weg
  _L38,  # soll: Der getippte Satz steht noch im Feld — er ist mit „Doch nicht" nicht verworfen
  _L42,  # soll: In der Akte: nichts wartet mehr; unter „2 frühere Erklärungen" steht die abgelehnte mit dem Satz
  _L40,  # soll: Bei Cleos Erklärung steht, was schon geschehen ist
  _L43,  # soll: Im Verlauf steht bei ihr, welcher Tag sofort entfallen war
  _L11,  # soll: KERN: Übernehmen von dem Stand aus, der auf dem Bildschirm stand, wird abgewiesen (409)
  _L33,  # soll: KERN: Der Vergleich steht NEU da — jetzt mit dem Freitag
  _L35,  # soll: Die Seite sagt, was geschehen ist (nichts übernommen) und was zu tun ist
  _L32,  # soll: KERN: Was getippt war, ist NICHT verschwunden
  _L34,  # soll: KERN: Der Kasten ist verschwunden — die Meldung, WARUM, steht noch da
  _L44,  # soll: KERN: Im Kasten steht jetzt die NEUE Erklärung („Mittwoch 14:30") mit den zwei Knöpfen
  _L45,  # soll: KERN: Im Kasten steht jetzt die NEUE Erklärung … warum, steht darüber (mit dem Satz, dass darunter die steht, die JETZT wartet)
  _L46,  # soll: Die Seite sagt, was geschehen ist (nichts übernommen) und was zu tun ist (Emil: dieselbe Erklärung wartet weiter)
  _L60,  # soll: GEGENPROBE zu Bodo: Hier hat DERSELBE Zugang sich berichtigt
  _L41,  # soll: Hannas Betreuung ist beendet: Ihre Erklärung steht in der Akte … OHNE die Knöpfe
]

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'lm': (['npx', 'vitest', 'run', 'src/lib/__tests__/kita-erklaerung.test.ts', 'src/lib/__tests__/kita-heimweg.test.ts'], LM, {}, 'modul'),
  'la': (['node', '--env-file=.env', 'pruefungen/ap-kita-erklaerung.mjs'], LA, _SOFORT, 'lauf'),
  'lb': (['node', '--env-file=.env', 'pruefungen/browser/kita-erklaerung.mjs'], LB, _SOFORT, 'lauf'),
}
