# -*- coding: utf-8 -*-
"""§354 Die Gegenproben zur Nachricht an die Eltern — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen Grund ist
nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Drei Runden: `epm` an den Modultests und Wächtern (Texte, Empfänger, Stapelversand, und welche Ordner Tailwind
liest), `ao` an den Schnittstellen, `epb` im Browser. `ao` und `epb` brauchen den laufenden Server.

WAS HIER NICHT STEHT, UND WARUM
Dass die Empfänger beim SELBEN Träger gesucht werden (`customerId` in `empfaengerFuer`), fällt an der Schnittstelle
nicht auf: Die Kinder, nach denen gesucht wird, gehören schon zu diesem Träger. Das hält nur der Wächter am
Quelltext fest (`P21` nimmt stattdessen „bestätigt" heraus — dieselbe Abfrage, derselbe Wächter). Und was die drei
Routen tun, wenn der Versand selbst scheitert, lässt sich an einer laufenden Anwendung nicht auslösen.

Dass Tailwind `src/lib` liest (`P25`), steht in der Runde der Modultests und nicht im Browser: Der Entwicklungsserver
liest `tailwind.config.ts` nur beim Start — eine Gegenprobe im Browser sähe den eingebauten Fehler gar nicht.
`B21` und `B22` nehmen stattdessen die beiden Klassen an der Meldung selbst weg; das ist dasselbe Fehlerbild.
"""

ET = 'src/lib/kita/elterntexte.ts'
EN = 'src/lib/kita/elternnachricht.ts'
EP = 'src/lib/kita/elternpost.ts'
EM = 'src/lib/email.ts'
TD = 'src/lib/kita/terminedaten.ts'
RT = 'src/app/api/kita/termine/route.ts'
RA = 'src/app/api/kita/abstimmungen/route.ts'
RL = 'src/app/api/kita/termine/[id]/teilnahme/route.ts'
RE = 'src/app/api/eltern/termine/route.ts'
KT = 'src/components/kita/KitaTermine.tsx'
KA = 'src/components/kita/KitaAbstimmungen.tsx'
NL = 'src/components/kita/Teilnehmerliste.tsx'
EH = 'src/components/kita/ElternpostHaken.tsx'
TC = 'src/lib/toast-context.tsx'
TW = 'tailwind.config.ts'

_WER = "      sorgeberechtigt: true, status: 'bestaetigt', userId: { not: null },\n    },\n    select: { kindId: true, userId: true },\n"
_TYP = "  if (b.benachrichtigen !== undefined && typeof b.benachrichtigen !== 'boolean') {\n    return fehler('„Eltern eine E-Mail schicken\" ist ja oder nein.')\n  }\n"
_FENSTER = "    customerId, locationIds: [termin.locationId], von: heute, bis: tagPlus(heute, TERMIN_VORAUS_TAGE),\n"
_TERMIN_SENDEN = "  if (b.benachrichtigen === true) {\n    nachricht = await terminMelden({"
_STAPEL_TERMIN = "  const angenommen = await sammelpostAnEltern(empfaenger, 'termin', () => ({\n    subject: n.titel, text: n.text,\n    options: { ctaUrl: `${e.basis}/eltern/termine`, ctaLabel: 'Termine ansehen' },\n  }))\n"  # §378: der Stapel geht über sammelpostAnEltern
_MELDUNG_KT = "showToast(`${maske.id ? 'Termin geändert' : 'Termin angelegt'}${post.text ? `. ${post.text}` : ''}`, post.gut ? 'success' : 'error', post.text ? POST_MELDUNG_MS : undefined)"
_MOEGLICH = "const postMoeglich = (m: Maske) => !m.id && m.fuerEltern && m.teilnahme === 'alle'"
_RUMPF_KT = "...(postMoeglich(maske) && maske.benachrichtigen ? { benachrichtigen: true } : {}),"

EPM = [
  ('P01 Der Tag in Worten: gerechnet mit der Zeitzone des Rechners', ET,
   [('.getUTCDay()]', '.getDay()]')]),  # soll: verschiebt den Tag nicht mit der Zeitzone
  ('P02 Wann: eine Serie ohne „ab"', ET,
   [("    return [`ab ${tagInWorten(z.tag)}`, takt, uhr].filter(Boolean).join(', ')", "    return [tagInWorten(z.tag), takt, uhr].filter(Boolean).join(', ')")]),  # soll: eine Serie: „ab" dem nächsten Mal
  ('P03 Wann: ein „letzter Tag", der der erste ist, steht zweimal da', ET,
   [('z.bisTag && z.bisTag !== z.tag ?', 'z.bisTag ?')]),  # soll: ein „letzter Tag", der der erste ist
  ('P04 Neuer Termin: „Ort:" steht auch ohne Ort da', ET,
   [("${t.ort ? `\\nOrt: ${t.ort}` : ''}", "\\nOrt: ${t.ort}")]),  # soll: ohne Ort steht keine leere Zeile
  ('P05 Liste: auch ein einmaliger Termin findet „das nächste Mal" statt', ET,
   [("${serie ? 'das nächste Mal ' : ''}", 'das nächste Mal ')]),  # soll: ein einmaliger Termin findet nicht
  ('P06 Liste: zwei Kinder „ist" eingetragen', ET,
   [("${vornamen.length === 1 ? 'ist' : 'sind'}", 'ist')]),  # soll: zwei Kinder desselben Kontos: „sind"
  ('P07 Abstimmung: die Frist ohne „einschließlich"', ET,
   [('bis einschließlich ${tagInWorten(a.bisTag)}', 'bis ${tagInWorten(a.bisTag)}')]),  # soll: nennt Titel und Frist
  ('P08 Empfänger: jedes Konto bekommt ALLE betroffenen Kinder genannt', EN,
   [('kontakte.filter(k => k.userId === konto.id && kind.has(k.kindId))', 'kontakte.filter(k => kind.has(k.kindId))')]),  # soll: ein Konto, zu dem KEIN betroffenes Kind gehört | KEIN Konto bekommt ein fremdes Kind genannt
  ('P09 Empfänger: ein Konto ohne betroffenes Kind steht mit leerer Liste darin', EN,
   [('    if (ids.length === 0) continue\n', '')]),  # soll: ein Konto, zu dem KEIN betroffenes Kind gehört
  ('P10 Meldung: „nur 9 von 12 angenommen" gilt als Erfolg', EN,
   [('E-Mails angenommen — bitte auf anderem Weg Bescheid geben.`,\n      gut: false,', 'E-Mails angenommen — bitte auf anderem Weg Bescheid geben.`,\n      gut: true,')]),  # soll: der Versanddienst nahm nicht alle an
  ('P11 Meldung: bei null Konten steht „0 Eltern-Konten bekommen eine E-Mail"', EN,
   [('  if (p.konten === 0) {', '  if (false) {')]),  # soll: niemand hat einen Zugang
  ('P12 Meldung: ein gescheiterter Versand wird nicht gemeldet', EN,
   [("  if (p.gescheitert) {\n    return { text: 'Die E-Mail an die Eltern ist NICHT hinausgegangen — bitte auf anderem Weg Bescheid geben.', gut: false }\n  }\n", '')]),  # soll: der Versand ist gescheitert
  ('P13 Antwort lesen: jeder Grund kommt durch', EN,
   [("...(r.grund === 'nicht_sichtbar' ? { grund: 'nicht_sichtbar' as const } : {}),", "...(typeof r.grund === 'string' ? { grund: r.grund as 'nicht_sichtbar' } : {}),")]),  # soll: „gescheitert" und der Grund kommen nur durch
  ('P14 Stapel: jede E-Mail in einem eigenen Aufruf', EM,
   [('for (const stapel of inStapeln(echte, STAPEL_HOECHSTENS)) {', 'for (const stapel of inStapeln(echte, 1)) {')]),  # soll: 250 Nachrichten gehen in DREI Aufrufen
  ('P15 Stapel: gezählt wird, was hineinging', EM,
   [('      angenommen += ergebnis.data?.data?.length ?? 0\n', '      angenommen += stapel.length\n')]),  # soll: gezählt wird, was der Dienst ANGENOMMEN hat
  ('P16 Stapel: nach einem abgelehnten Stapel ist Schluss', EM,
   [('        console.error(`[email] Stapel abgelehnt (${stapel.length} E-Mails): ${ergebnis.error.message}`)\n        continue\n', '        console.error(`[email] Stapel abgelehnt (${stapel.length} E-Mails): ${ergebnis.error.message}`)\n        break\n')]),  # soll: ein Stapel, den der Dienst ablehnt
  ('P17 Stapel: eine abgelehnte Adresse hält alle auf (ohne „permissive")', EM,
   [("        { batchValidation: 'permissive' },\n", '')]),  # soll: jede Nachricht trägt Adresse, Betreff, Text
  ('P18 Stapel: Adressen, die noch keine echten sind, gehen mit', EM,
   [("liste.filter(n => !n.to.endsWith('.noch-ohne-adresse.invalid'))", 'liste.filter(() => true)')]),  # soll: eine Adresse, die noch keine echte ist
  ('P19 Stapel: ein Aufruf, der wirft, wirft weiter', EM,
   [("      console.error(`[email] Stapel gescheitert (${stapel.length} E-Mails):`, err instanceof Error ? err.message : err)\n", "      console.error(`[email] Stapel gescheitert (${stapel.length} E-Mails):`, err instanceof Error ? err.message : err)\n      throw err\n")]),  # soll: ein Aufruf, der wirft, wirft nicht weiter
  ('P20 Stapel: im Protokoll einer Ablehnung steht die Adresse', EM,
   [('        console.error(`[email] abgelehnt (Stapel, Zeile ${f.index}): ${f.message}`)', '        console.error(`[email] abgelehnt: ${stapel[f.index]?.to}: ${f.message}`)')]),  # soll: im Protokoll einer Ablehnung steht keine Adresse
  ('P21 Wächter: die Empfänger müssen nicht bestätigt sein', EP,
   [(_WER, _WER.replace(" status: 'bestaetigt',", ''))]),  # soll: die Empfänger sind bestätigte Sorgeberechtigte
  ('P22 Wächter: die Route verschickt, solange niemand Nein sagt', RT,
   [(_TERMIN_SENDEN, _TERMIN_SENDEN.replace('=== true', '!== false'))]),  # soll: die drei Routen verschicken NUR auf ausdrücklichen Wunsch
  ('P23 Wächter: der neue Termin geht in einzelnen Aufrufen hinaus', EP,
   [(_STAPEL_TERMIN, "  await Promise.all(empfaenger.map(x => sendEmail(x.email, n.titel, n.text, { ctaUrl: `${e.basis}/eltern/termine`, ctaLabel: 'Termine ansehen' })))\n  const angenommen = empfaenger.length\n")]),  # soll: die Nachricht geht über den Stapelversand
  ('P24 Wächter: die Seite der Eltern rechnet mit einer eigenen Zahl', RE,
   [("zeitraumPruefen(p.get('von'), p.get('bis'), heute, TERMIN_VORAUS_TAGE)", "zeitraumPruefen(p.get('von'), p.get('bis'), heute, 365)")]),  # soll: rechnen mit DEMSELBEN Fenster
  ('P25 Wächter: Tailwind liest `src/lib` nicht (so stand es bis §354)', TW,
   [("    './src/lib/**/*.{js,ts,jsx,tsx,mdx}',\n", '')]),  # soll: keine Datei mit `className=` liegt außerhalb der Ordner, die Tailwind liest
]

AO = [
  ('A01 Termin: verschickt, solange niemand Nein sagt', RT,
   [(_TERMIN_SENDEN, _TERMIN_SENDEN.replace('=== true', '!== false'))]),  # soll: Ein Termin ohne den Haken
  ('A02 Termin: ein Haken, der keiner ist, wird hingenommen', RT,
   [(_TYP + "  const { tag: heute } = jetztImBetrieb()\n  const a = await terminAnnehmen(", "  const { tag: heute } = jetztImBetrieb()\n  const a = await terminAnnehmen(")]),  # soll: Als Haken das Wort „ja"
  ('A03 Termin: „nur fürs Team" mit Haken wird angelegt', RT,
   [('  if (b.benachrichtigen === true && !a.wert.fuerEltern) {', '  if (false) {')]),  # soll: Ein Termin, den die Eltern nicht sehen, MIT Haken
  ('A04 Termin: mit Teilnehmerliste und Haken wird angelegt', RT,
   [("  if (b.benachrichtigen === true && a.wert.teilnahme !== 'alle') {", '  if (false) {')]),  # soll: Ein Termin mit Teilnehmerliste MIT Haken
  ('A05 Empfänger: auch unbestätigte Kontakte', EP,
   [(_WER, _WER.replace(" status: 'bestaetigt',", ''))]),  # soll: DREI Konten bekommen eine Nachricht
  ('A06 Empfänger: auch, wer nur abholen darf', EP,
   [(_WER, _WER.replace('sorgeberechtigt: true, ', ''))]),  # soll: DREI Konten bekommen eine Nachricht
  ('A07 Termin: der Versand steht nicht im Protokoll', RT,
   [("    await logAudit({\n      userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,\n      action: 'notify', entityType: 'KitaTermin', entityId: termin.id,\n      customerId: k.customerId, details: { ...nachricht },\n    })\n", '')]),  # soll: Im Protokoll steht der Versand am Termin
  ('A08 Termin: im Protokoll steht mehr als die beiden Zahlen', RT,
   [("action: 'notify', entityType: 'KitaTermin', entityId: termin.id,\n      customerId: k.customerId, details: { ...nachricht },", "action: 'notify', entityType: 'KitaTermin', entityId: termin.id,\n      customerId: k.customerId, details: { ...nachricht, locationId: b.locationId },")]),  # soll: Im Protokoll steht der Versand am Termin: wie viele Konten — und sonst nichts
  ('A09 Betroffen: die Gruppe von HEUTE statt die am Tag des Termins', TD,
   [('    const erste = zeilen.find(z => terminBetrifftKind(z, k, gruppeAm(eigene, z.tag), aufDerListe.has(k.id)))', '    const erste = zeilen.find(z => terminBetrifftKind(z, k, gruppeAm(eigene, heute), aufDerListe.has(k.id)))')]),  # soll: Die Gruppe AM TAG des Termins zählt
  ('A10 Betroffen: das Fenster reicht weiter als die Seite der Eltern', TD,
   [(_FENSTER, _FENSTER.replace('tagPlus(heute, TERMIN_VORAUS_TAGE)', 'tagPlus(heute, 400)'))]),  # soll: Einen Tag weiter: angelegt, aber NIEMAND
  ('A11 Betroffen: ein Tag, der ausfällt, zählt', TD,
   [("    .filter(z => z.quelle === 'termin' && z.id === terminId && !z.faelltAus)", "    .filter(z => z.quelle === 'termin' && z.id === terminId)")]),  # soll: Fällt der einzige Tag aus
  ('A12 Betroffen: auch ein Termin, der vorbei ist', TD,
   [(_FENSTER, _FENSTER.replace('von: heute,', 'von: tagPlus(heute, -30),'))]),  # soll: Ein Termin, der gestern war: niemand
  ('A13 Liste: geschrieben wird allen auf der Liste, nicht nur den neuen', RL,
   [('customerId: k.customerId, terminId: params.id, kindIds: erg.dazuIds, heute, basis: getAppOrigin(req),', 'customerId: k.customerId, terminId: params.id, kindIds, heute, basis: getAppOrigin(req),')]),  # soll: Dieselbe Liste noch einmal, mit Haken: niemand ist NEU
  ('A14 Liste: ein Termin „nur fürs Team" mit Haken wird geschrieben', RL,
   [('    if (sichtbar && !sichtbar.fuerEltern) {', '    if (false) {')]),  # soll: … mit Haken: 400 mit einem Satz dazu
  ('A15 Liste: im Protokoll steht ein Versand, obwohl niemand neu war', RL,
   [('    if (erg.dazuIds.length > 0) {\n      await logAudit({', '    if (true) {\n      await logAudit({')]),  # soll: … und im Protokoll steht kein zweiter Versand
  ('A16 Liste: im Protokoll stehen die Kinder', RL,
   [("action: 'notify', entityType: 'KindTerminTeilnahme', entityId: params.id,\n        customerId: k.customerId, details: { ...nachricht },", "action: 'notify', entityType: 'KindTerminTeilnahme', entityId: params.id,\n        customerId: k.customerId, details: { ...nachricht, kinder: erg.dazuIds },")]),  # soll: Im Protokoll steht der Versand an der Liste — die Zahl, kein Kind
  ('A17 Liste: ein Haken, der keiner ist, wird hingenommen', RL,
   [(_TYP + "  if (b.benachrichtigen === true) {\n    const sichtbar", "  if (b.benachrichtigen === true) {\n    const sichtbar")]),  # soll: Ein Haken, der keiner ist: 400 — und die Liste steht wie vorher
  ('A18 Abstimmung: verschickt, solange niemand Nein sagt', RA,
   [('  if (b.benachrichtigen === true) {\n    nachricht = await abstimmungMelden({', '  if (b.benachrichtigen !== false) {\n    nachricht = await abstimmungMelden({')]),  # soll: Ohne den Haken: angelegt, keine Nachricht
  ('A19 Abstimmung: ein Haken, der keiner ist, wird hingenommen', RA,
   [(_TYP, '')]),  # soll: Ein Haken, der keiner ist: 400 — und es ist keine Abstimmung entstanden
  ('A20 Abstimmung: geschrieben wird dem ganzen Haus, nicht der Gruppe', EP,
   [('await empfaengerFuer(e.customerId, kinder.filter(k => betrifft(a, k, zugehoerig, e.heute)))', 'await empfaengerFuer(e.customerId, kinder)')]),  # soll: Nur für die Igel: zwei Konten
  ('A21 Termin: „die Eltern sehen ihn nicht" wird als „niemand hat einen Zugang" gemeldet', EP,
   [('  if (!sicht) return NICHT_SICHTBAR\n  const empfaenger = await empfaengerFuer(e.customerId, sicht.kinder)\n  if (empfaenger.length === 0) return NIEMAND\n  const n = neuerTerminAnEltern(', '  if (!sicht) return NIEMAND\n  const empfaenger = await empfaengerFuer(e.customerId, sicht.kinder)\n  if (empfaenger.length === 0) return NIEMAND\n  const n = neuerTerminAnEltern(')]),  # soll: Einen Tag weiter: angelegt, aber NIEMAND
]

EPB = [
  ('B01 Termin: der Haken ist von Haus aus AN', KT,
   [("teilnahme: 'alle', warAlle: true, aufListe: 0, benachrichtigen: false,", "teilnahme: 'alle', warAlle: true, aufListe: 0, benachrichtigen: true,")]),  # soll: Die Maske bietet „Eltern eine E-Mail schicken" an — und der Haken ist AUS
  ('B02 Termin: den Haken gibt es auch ohne „Eltern sehen diesen Termin"', KT,
   [(_MOEGLICH, "const postMoeglich = (m: Maske) => !m.id && m.teilnahme === 'alle'")]),  # soll: Ohne „Eltern sehen diesen Termin" gibt es den Haken nicht
  ('B03 Termin: den Haken gibt es auch bei „Nur ausgewählte Kinder"', KT,
   [(_MOEGLICH, 'const postMoeglich = (m: Maske) => !m.id && m.fuerEltern')]),  # soll: Bei „Nur ausgewählte Kinder" steht statt des Hakens
  ('B04 Termin: den Haken gibt es auch beim Ändern', KT,
   [(_MOEGLICH, "const postMoeglich = (m: Maske) => m.fuerEltern && m.teilnahme === 'alle'")]),  # soll: Beim ÄNDERN eines Termins gibt es den Haken nicht
  ('B05 Termin: der Hinweis auf die Teilnehmerliste steht immer da', KT,
   [("{!maske.id && maske.fuerEltern && maske.teilnahme !== 'alle' && (", '{!maske.id && maske.fuerEltern && (')]),  # soll: … bei „alle" steht der Hinweis nicht da
  ('B06 Termin: die Anfrage trägt den Haken immer', KT,
   [(_RUMPF_KT, '...(postMoeglich(maske) ? { benachrichtigen: true } : {}),')]),  # soll: Ohne Haken: In der Anfrage steht nichts
  ('B07 Termin: die Anfrage trägt den Haken, auch wenn er nicht mehr zu sehen ist', KT,
   [(_RUMPF_KT, '...(maske.benachrichtigen ? { benachrichtigen: true } : {}),')]),  # soll: Haken gesetzt und DANACH „Eltern sehen diesen Termin" herausgenommen
  ('B08 Termin: die Meldung sagt nichts zur E-Mail', KT,
   [(_MELDUNG_KT, "showToast(maske.id ? 'Termin geändert' : 'Termin angelegt', 'success')")]),  # soll: Mit Haken: Die Anfrage trägt ihn, und die Meldung sagt
  ('B09 Termin: die Meldung steht nur die üblichen vier Sekunden', KT,
   [(_MELDUNG_KT, _MELDUNG_KT.replace(', post.text ? POST_MELDUNG_MS : undefined)', ')'))]),  # soll: steht nach gut fünf Sekunden NOCH da
  ('B10 Termin: der Haken nimmt die Rückfrage zurück', KT,
   [("                onChange={an => setMaske(m => (m ? { ...m, benachrichtigen: an } : m))}>\n                Jedes Eltern-Konto, das der Termin betrifft", "                onChange={an => feld('benachrichtigen', an)}>\n                Jedes Eltern-Konto, das der Termin betrifft")]),  # soll: Der Haken nimmt die Rückfrage NICHT zurück
  ('B11 Abstimmung: der Haken nimmt die Rückfrage zurück', KA,
   [("                onChange={an => setMaske(m => (m ? { ...m, benachrichtigen: an } : m))}>\n                Jedes Eltern-Konto, das die Abstimmung betrifft", "                onChange={an => feld('benachrichtigen', an)}>\n                Jedes Eltern-Konto, das die Abstimmung betrifft")]),  # soll: Auch hier nimmt der Haken eine Rückfrage zum Namen nicht zurück
  ('B12 Abstimmung: den Haken gibt es auch beim Ändern', KA,
   [('            {!maske.id && (\n              <ElternpostHaken id="abstimmung-benachrichtigen"', '            {true && (\n              <ElternpostHaken id="abstimmung-benachrichtigen"')]),  # soll: Beim ÄNDERN einer Abstimmung gibt es den Haken nicht
  ('B13 Abstimmung: die Anfrage trägt den Haken nicht', KA,
   [('...rumpf, locationId: maske.locationId, ...(maske.benachrichtigen ? { benachrichtigen: true } : {}),', '...rumpf, locationId: maske.locationId,')]),  # soll: Mit Haken gespeichert: Die Anfrage trägt ihn
  ('B14 Abstimmung: der Haken ist von Haus aus AN', KA,
   [('fragen: [neueFrage()], antworten: 0, beendet: false,\n      benachrichtigen: false,', 'fragen: [neueFrage()], antworten: 0, beendet: false,\n      benachrichtigen: true,')]),  # soll: Die Maske für eine neue Abstimmung bietet den Haken an — AUS
  ('B15 Liste: der Haken bleibt beim nächsten Öffnen gesetzt', NL,
   [("    setD(null); setFehler(''); setBenachrichtigen(false)\n", "    setD(null); setFehler('')\n")]),  # soll: Beim nächsten Öffnen — ohne die Seite neu zu laden — ist der Haken wieder AUS
  ('B16 Liste: den Haken gibt es auch bei einer AG, die die Eltern nicht sehen', NL,
   [('        {d?.termin.fuerEltern && (\n          <ElternpostHaken', '        {d && (\n          <ElternpostHaken')]),  # soll: Eine AG, die die Eltern nicht sehen
  ('B17 Liste: „niemand neu" wird als „niemand hat einen Zugang" gemeldet', NL,
   [("postInWorten(postAus(rumpf.nachricht), typeof rumpf.dazu === 'number' ? rumpf.dazu : undefined)", 'postInWorten(postAus(rumpf.nachricht))')]),  # soll: Dieselbe Liste noch einmal, mit Haken: „kein Kind neu
  ('B18 Liste: die Anfrage trägt den Haken nicht', NL,
   [('kindIds: gewaehlt, ...(benachrichtigen && d?.termin.fuerEltern ? { benachrichtigen: true } : {}),', 'kindIds: gewaehlt,')]),  # soll: Mia und Ben eingetragen, mit Haken: Die Anfrage trägt ihn
  ('B19 Meldung: auf dem Telefon wieder „rechts 16, volle Breite"', TC,
   [('fixed top-4 right-4 left-4 sm:left-auto z-[10050] flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none', 'fixed top-4 right-4 z-[10050] flex flex-col gap-2 max-w-sm w-full pointer-events-none')]),  # soll: Gespeichert mit Haken: Die Meldung steht auch hier OBEN und ganz im Fenster
  ('B20 Haken: der Satz „lässt sich nicht zurückholen" fehlt', EH,
   [('          {children} Eine E-Mail lässt sich nicht zurückholen.\n', '          {children}\n')]),  # soll: Darunter steht, was in der Nachricht steht
  ('B21 Meldung: sie steht nicht oben, sondern am Ende der Seite (so stand es bis §354)', TC,
   [('fixed top-4 right-4 left-4 sm:left-auto z-[10050]', 'fixed right-4 left-4 sm:left-auto z-[10050]')]),  # soll: Die Meldung steht OBEN RECHTS im Fenster
  ('B22 Meldung: ihr Kreuz lässt sich nicht anklicken (so stand es bis §354)', TC,
   [('className={`pointer-events-auto flex items-start gap-2', 'className={`flex items-start gap-2')]),  # soll: Ihr Kreuz schließt sie
]

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'epm': (['npx', 'vitest', 'run', 'src/lib/__tests__/kita-elternnachricht.test.ts', 'src/lib/__tests__/email-stapel.test.ts',
           'src/lib/__tests__/tailwind-inhalt.test.ts'], EPM, {}, 'modul'),
  'ao':  (['node', '--env-file=.env', 'pruefungen/ao-kita-elternpost.mjs'], AO, _SOFORT, 'lauf'),
  'epb': (['node', '--env-file=.env', 'pruefungen/browser/kita-elternpost.mjs'], EPB, _SOFORT, 'lauf'),
}
