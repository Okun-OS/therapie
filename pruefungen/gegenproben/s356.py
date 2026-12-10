# -*- coding: utf-8 -*-
"""§356 Die Gegenproben zur Erklärung der Eltern zum Heimweg — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen Grund ist
nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Zwei Runden: `erm` an den Modultests und Wächtern, `ap` an den Schnittstellen (braucht den laufenden Server).

DREI GEGENPROBEN LÖSCHEN MEHR ALS DAS PROGRAMM (`LOESCHT_MEHR`)
`A41` bis `A43` nehmen dem täglichen Lauf eine Bedingung: ohne die Frist, mit den übernommenen Erklärungen, mit
allen am Ende der Betreuung. Der Läufer fährt sie nur gegen eine Datenbank, die `therapie_ci_…` heißt.

WAS HIER NICHT STEHT, UND WARUM
Dass die Erklärungen beim SELBEN Träger gesucht werden (`customerId` in `kindInBetreuung` und in den drei
Schreibfunktionen), fällt an der Schnittstelle nicht auf: Eltern kommen nur an Kinder ihres eigenen Zugangs, und
die Leitung findet ein fremdes Kind schon über ihre Häuser nicht — es sind zwei Schlösser an einer Tür. Dass die
Antwort „Betreuung beendet" beim EINREICHEN kommt, lässt sich nicht auslösen (siehe Kopf der Prüfung). Und dass
das Ablehnen NICHT an der Frage nach dem Sorgerecht hängt, ist eine Frage der Reihenfolge im Quelltext — die hält
der Wächter fest (`M34` nimmt die Frage heraus; verschieben lässt sie sich mit einem Ersetzen nicht).
"""

ER = 'src/lib/kita/erklaerung.ts'
ED = 'src/lib/kita/erklaerungsdaten.ts'
ET = 'src/lib/kita/elterntexte.ts'
EP = 'src/lib/kita/elternpost.ts'
EK = 'src/lib/kita/elternkennwort.ts'
LK = 'src/lib/kita/loeschkonzept.ts'
AW = 'src/lib/kita/auskunftsworte.ts'
RE = 'src/app/api/eltern/heimweg/route.ts'
RZ = 'src/app/api/eltern/heimweg/[id]/route.ts'
RL = 'src/app/api/kita/erklaerungen/route.ts'
RD = 'src/app/api/kita/erklaerungen/[id]/route.ts'
RH = 'src/app/api/kita/kinder/[id]/heimweg/route.ts'
KF = 'src/components/kita/KitaFristen.tsx'

_ALLEIN = "    .filter(b => !erklaert.some(e => e.wochentag === b.wochentag && e.art === 'allein'))\n"
_NUR_ALLEIN = "    .filter(b => b.art === 'allein')\n"
_GRUND = "  if (!grund) return { ok: false, text: 'Bitte schreiben Sie den Eltern in einem Satz, warum.' }\n"
_KENNWORT = ("  const abgewiesen = await kennwortBestaetigen(req, e, b.passwort, {\n"
             "    entityType: 'KindErklaerung', wo: 'Heimweg erklären',\n"
             "    bitte: 'Bitte bestätigen Sie die Erklärung mit Ihrem Kennwort.',\n"
             "  })\n"
             "  if (abgewiesen) return abgewiesen\n")
_REGELN = "  const p = heimwegPruefen(b.heimweg)\n  if (!p.ok) return fehler(p.text)\n"
_OFFEN_ENTSCHEIDEN = ("    if (zeile.status !== 'eingereicht') {\n      return {\n        ok: false as const, status: 409, grund: 'nicht_mehr_offen',\n"
                      "        text: 'Diese Erklärung wartet nicht mehr auf eine Entscheidung")
_OFFEN_ZURUECK = ("    if (zeile.status !== 'eingereicht') {\n      return {\n        ok: false as const, status: 409, grund: 'nicht_mehr_offen',\n"
                  "        text: 'Diese Erklärung wartet nicht mehr auf die Einrichtung.',")
_KURZ = "        customerId, status: { in: ['abgelehnt', 'zurueckgezogen', 'ersetzt'] },\n"
_ENDE = "        where: { kindId: { in: beendetIds }, status: 'eingereicht' },\n"
_ZAEHLEN = "    await zaehleFehlversuch(kennung)\n"
_BERECHTIGT = "    if (berechtigt === 0) {\n"
_SOFORT_LOESCHEN = "    if (sofort.length > 0) {\n      await db.kindHeimweg.deleteMany({\n"
_GRENZE_NUR = "    if (sofort.length === 0) {\n      const seit"

ERM = [
  ('M01 Name: Groß und Klein zählen beim Vergleich', ER,
   [("  return name.replace(/\\s+/g, ' ').trim().toLocaleLowerCase('de-DE')", "  return name.replace(/\\s+/g, ' ').trim()")]),  # soll: Groß, Klein und Lücken zählen nicht
  ('M02 Name: wird gar nicht mit dem geführten verglichen', ER,
   [('  if (!gefuehrt || nameVergleichbar(name) !== nameVergleichbar(gefuehrt)) {', '  if (!gefuehrt) {')]),  # soll: GEGENPROBE: Ein anderer Name wird abgewiesen
  ('M03 Name: gespeichert wird der geführte statt des getippten', ER,
   [('  return { ok: true, name }\n', '  return { ok: true, name: gefuehrt as string }\n')]),  # soll: ist der, unter dem die Einrichtung das Konto führt (speichert den getippten)
  ('M04 Name: führt die Einrichtung keinen, wird trotzdem verglichen', ER,
   [('  if (!gefuehrt || nameVergleichbar(name) !== nameVergleichbar(gefuehrt)) {', "  if (nameVergleichbar(name) !== nameVergleichbar(gefuehrt ?? name)) {")]),  # soll: führt die Einrichtung keinen Namen, kann niemand unterschreiben
  ('M05 Ablehnen: ohne Satz möglich', ER, [(_GRUND, '')]),  # soll: muss dastehen
  ('M06 Ablehnen: der Satz hat keine Länge', ER,
   [('  if (grund.length > ERKLAERUNG_GRUND_MAX) {', '  if (grund.length > 99999) {')]),  # soll: wird bereinigt und hat eine Länge
  ('M07 Sofort: auch eine andere Uhrzeit für „allein" entfällt', ER,
   [(_ALLEIN, "    .filter(b => !erklaert.some(e => e.wochentag === b.wochentag && e.art === 'allein' && (e as { um?: string }).um === (b as { um?: string }).um))\n")]),  # soll: GEGENPROBE: Eine andere Uhrzeit für „allein" entfällt NICHT
  ('M08 Sofort: auch ein „wird abgeholt", das wegfällt, entfällt', ER, [(_NUR_ALLEIN, '')]),  # soll: GEGENPROBE: Ein „wird abgeholt", das wegfällt, ist kein „allein"
  ('M09 Sofort: aus „allein" wird „wird abgeholt" — und es entfällt nicht', ER,
   [(_ALLEIN, "    .filter(b => !erklaert.some(e => e.wochentag === b.wochentag))\n")]),  # soll: ein „allein", aus dem „wird abgeholt" wird
  ('M10 Sofort: die Tage unsortiert', ER,
   [('    .map(b => b.wochentag)\n    .sort((a, b) => a - b)\n', '    .map(b => b.wochentag)\n')]),  # soll: sortiert, auch wenn die Akte es nicht ist
  ('M11 Satz: die Tage in der Reihenfolge der Anfrage', ER,
   [('  const tage = [...woche].sort((a, b) => a.wochentag - b.wochentag)\n', '  const tage = [...woche]\n')]),  # soll: nennt das Kind und jeden Tag, in der Reihenfolge der Woche
  ('M12 Satz: jeder Tag heißt „geht allein"', ER,
   [("Uhr ${h.art === 'allein' ? 'geht allein' : 'wird abgeholt'}`)", "Uhr geht allein`)")]),  # soll: nennt das Kind und jeden Tag
  ('M13 Satz: sagt nicht, was sofort gilt', ER,
   [("    + 'sie übernommen hat — dass ein Tag nicht mehr „allein\" heißt, gilt sofort.'", "    + 'sie übernommen hat.'")]),  # soll: sagt, was sofort gilt und was erst mit der Einrichtung
  ('M14 Satz: die leere Woche hat keinen eigenen', ER,
   [('  if (woche.length === 0) {\n    return `${kopf} Es soll', '  if (woche.length < 0) {\n    return `${kopf} Es soll')]),  # soll: die leere Woche hat ihren eigenen Satz
  ('M15 Inhalt: ein Lesefehler ergibt eine leere Woche', ER,
   [('  } catch {\n    return null\n  }', '  } catch {\n    return []\n  }')]),  # soll: GEGENPROBE: Was sich nicht lesen lässt, ist KEINE leere Woche
  ('M16 Inhalt: etwas anderes als eine Woche ergibt eine leere', ER,
   [('    if (!o || !Array.isArray(o.heimweg)) return null', '    if (!o || !Array.isArray(o.heimweg)) return []')]),  # soll: GEGENPROBE: Was sich nicht lesen lässt, ist KEINE leere Woche
  ('M17 Stand: „ersetzt" hat keine Worte', ER,
   [("    case 'ersetzt': return 'durch eine neuere Erklärung ersetzt'\n", '')]),  # soll: jeder Stand hat Worte
  ('M18 In Worten: „nicht lesbar" heißt „kein fester Heimweg"', ER,
   [("  if (woche === null) return 'nicht lesbar'", "  if (woche === null) return 'kein fester Heimweg'")]),  # soll: GEGENPROBE: Was sich nicht lesen lässt
  ('M19 Satz: der Hinweis eines Tages steht darin', ER,
   [("? 'geht allein' : 'wird abgeholt'}`)", "? 'geht allein' : 'wird abgeholt'}${(h as { hinweis?: string | null }).hinweis ?? ''}`)")]),  # soll: der Hinweis eines Tages steht NICHT im Satz
  ('M20 Nachricht an die anderen Eltern: ohne „ab sofort"', ET,
   [("      + (sofort ? ` Ab sofort gilt aber an mindestens einem Tag nicht mehr, dass ${vorname} allein geht.` : '')\n", '')]),  # soll: sagt den anderen Eltern, dass es erst mit der Einrichtung gilt — und was schon sofort
  ('M21 Hinweis an die Gruppe: mit „Sie"', ET,
   [("    text: 'In deiner Gruppe haben Eltern zurückgenommen,", "    text: 'In Ihrer Gruppe haben Eltern zurückgenommen,")]),  # soll: die Gruppe wird geduzt
  ('M22 Ablehnung: „es gilt weiter, was bisher galt" auch wenn etwas entfallen war', ET,
   [("        + (sofort\n          ? 'Was mit dem Einreichen", "        + (false\n          ? 'Was mit dem Einreichen")]),  # soll: war mit dem Einreichen schon ein „allein" entfallen
  ('M23 Entscheidung: die beiden Nachrichten vertauscht', ET,
   [("  return aktion === 'uebernehmen'\n    ? {", "  return aktion !== 'uebernehmen'\n    ? {")]),  # soll: GEGENPROBE: Übernommen und abgelehnt sind zwei verschiedene Nachrichten
  ('M24 Nachricht an die Leitung: ohne „schon entfallen"', ET,
   [("      + (sofort\n        ? ' Ein „geht allein\" ist damit schon entfallen", "      + (false\n        ? ' Ein „geht allein\" ist damit schon entfallen")]),  # soll: auch die Leitung liest, wenn mit dem Einreichen schon ein „allein" entfallen ist
  ('M30 Einreichen: löscht an den Tagen jede Zeile, nicht nur „allein"', ED,
   [("        where: { kindId: e.kindId, art: 'allein', wochentag: { in: sofort } },", "        where: { kindId: e.kindId, wochentag: { in: sofort } },")]),  # soll: das Einreichen fasst die Tabelle nur auf EINE Art an
  ('M31 Einreichen: die Grenze je Tag gilt auch für die sichere Richtung', ED,
   [(_GRENZE_NUR, "    if (true) {\n      const seit")]),  # soll: die Grenze je Tag gilt nicht für die sichere Richtung
  ('M32 Zurückziehen: ohne die Sperre des Trägers', ED,
   [("    await aktenfelderSperren(db, e.customerId)\n    const zeile = await db.kindErklaerung.findFirst({\n      where: { id: e.id, customerId: e.customerId, kindId: { in: e.kindIds } },",
     "    const zeile = await db.kindErklaerung.findFirst({\n      where: { id: e.id, customerId: e.customerId, kindId: { in: e.kindIds } },")]),  # soll: alle drei schreiben unter der Sperre des Trägers
  ('M33 Entscheiden: fragt nicht, ob die Erklärung noch offen ist', ED,
   [(_OFFEN_ENTSCHEIDEN, _OFFEN_ENTSCHEIDEN.replace("!== 'eingereicht'", "=== 'niemals'"))]),  # soll: entschieden wird nur, was noch offen ist
  ('M34 Übernehmen: fragt nicht, ob das Konto noch sorgeberechtigt ist', ED,
   [(_BERECHTIGT, "    if (berechtigt < 0) {\n")]),  # soll: übernommen wird nur, wenn das erklärende Konto JETZT noch bestätigt sorgeberechtigt ist
  ('M35 Der Bereich der Eltern holt sich den Schreiber des Heimwegs', RE,
   [("import { erklaerungEinreichen, erklaerungenVon, gefuehrterName } from", "import { erklaerungEinreichen, erklaerungenVon, gefuehrterName, heimwegSchreiben } from")]),  # soll: `heimwegSchreiben` rufen nur die Akte der Leitung und die Entscheidung
  ('M36 Einreichen: unter dem Namen liegt nicht der Satz des Servers', ED,
   [("        wortlautVerschluesselt: kitaVerschluesseln(heimwegWortlaut(k.kind.vorname, e.woche)),", "        wortlautVerschluesselt: kitaVerschluesseln(e.name),")]),  # soll: das Einreichen fasst die Tabelle nur auf EINE Art an (… Der Satz kommt vom Server)
  ('M37 Zurückziehen: fasst die Tabelle des Heimwegs an', ED,
   [("    return { ok: true as const, kindId: zeile.kindId }", "    await db.kindHeimweg.deleteMany({ where: { kindId: zeile.kindId, art: 'allein' } })\n    return { ok: true as const, kindId: zeile.kindId }")]),  # soll: das Zurückziehen fasst die Tabelle gar nicht an
  ('M38 Einreichen: ändert Zeilen, statt sie zu löschen — eine zweite Stelle, die in den Heimweg schreibt', ED,
   [(_SOFORT_LOESCHEN, "    if (sofort.length > 0) {\n      await db.kindHeimweg.updateMany({\n")]),  # soll: es gibt GENAU EINE Stelle, die eine Zeile in `KindHeimweg` anlegt
  ('M40 Entscheiden: auch die Fachkraft', RD,
   [("  const k = await requireKita(req, KITA_LEITUNG)", "  const k = await requireKita(req, KITA_TEAM)")]),  # soll: entscheiden dürfen Leitung und Träger, nicht die Fachkraft
  ('M41 Die Liste über alle Häuser liest den Namen mit', RL,
   [("    select: { id: true, kindId: true, art: true, createdAt: true, sofortEntfallen: true },", "    select: { id: true, kindId: true, art: true, createdAt: true, sofortEntfallen: true, nameVerschluesselt: true },")]),  # soll: die Liste über alle Häuser liest keinen Inhalt
  ('M42 Protokoll: der Name steht in den Einzelheiten', RE,
   [("    details: { art: 'heimweg', sofortEntfallen: ergebnis.sofortEntfallen, ersetzt: ergebnis.ersetzt },", "    details: { art: 'heimweg', name: n.name, sofortEntfallen: ergebnis.sofortEntfallen, ersetzt: ergebnis.ersetzt },")]),  # soll: im Protokoll steht, welche Tage — nie die Woche, nie der Name
  ('M43 Zurückziehen: nicht auf die eigenen Kinder beschränkt', RZ,
   [("userId: e.session.userId, kindIds: e.kinder.map(k => k.kindId),", "userId: e.session.userId, kindIds: [params.id],")]),  # soll: zurückgezogen wird ohne Kennwort — und nur über die eigenen Kinder
  ('M44 Entscheidung: die Nachricht erfährt nicht, ob etwas sofort entfallen war', RD,
   [("entscheidungMelden(ergebnis.kind, ergebnis.aktion, ergebnis.sofortEntfallen, getAppOrigin(req))", "entscheidungMelden(ergebnis.kind, ergebnis.aktion, false, getAppOrigin(req))")]),  # soll: die Nachricht nach der Entscheidung erfährt, ob etwas sofort entfallen war
  ('M45 Kennwort: ein Fehlversuch wird nicht gezählt', EK, [(_ZAEHLEN, '')]),  # soll: das Kennwort prüft für Eltern nur noch EINE Stelle
  ('M46 Einreichen: das Kennwort vor den Regeln', RE,
   [(_KENNWORT, ''), (_REGELN, _KENNWORT + _REGELN)]),  # soll: erst die Regeln, dann das Kennwort, dann das Schreiben
  ('M50 Die Erklärungen stehen nicht in der Liste der aufgeräumten Modelle', LK,
   [("  'KindErklaerung',\n] as const", "] as const")]),  # soll: (kita-loeschkonzept) jedes Modell des Katalogs wird vom Aufräumen behandelt
  ('M51 Auskunft: die Kennung des Kontos steht darin', LK,
   [("        grund: kitaEntschluesseln(z.grundVerschluesselt),\n      }\n    })\n  },", "        grund: kitaEntschluesseln(z.grundVerschluesselt),\n        userId: z.userId,\n      }\n    })\n  },")]),  # soll: jedes Feld der Auskunft hat einen Namen
  ('M52 Täglicher Lauf: auch die übernommenen fallen unter die kurze Frist', LK,
   [(_KURZ, "        customerId, status: { in: ['abgelehnt', 'zurueckgezogen', 'ersetzt', 'uebernommen'] },\n")]),  # soll: der tägliche Lauf nennt die drei Stände
  ('M53 Geht ein Träger, bleiben die Erklärungen liegen', LK,
   [("    entfernt.KindErklaerung = (await db.kindErklaerung.deleteMany({ where: { customerId } })).count\n", '')]),  # soll: (kita-loeschkonzept) löscht jedes davon
  ('M54 Katalog: Erklärungen werden „anonymisiert"', LK,
   [("    modelle: ['KindErklaerung'],\n    behandlung: 'loeschen',", "    modelle: ['KindErklaerung'],\n    behandlung: 'anonymisieren',")]),  # soll: steht als eigene Datenart da
  ('M55 Auskunft: „wortlaut" hat keinen Namen', AW, [("  wortlaut: 'Wortlaut', ", "  ")]),  # soll: jedes Feld der Auskunft hat einen Namen
  ('M56 Seite „Fristen": die Zahl der gelöschten Erklärungen hat keine Beschriftung', KF,
   [("  erklaerungenGeloescht: 'Erklärungen der Eltern gelöscht',\n", '')]),  # soll: (kita-loeschkonzept) jede davon hat auf der Seite eine Beschriftung
  ('M57 Heimweg in der Akte: ohne die Sperre des Trägers', RH,
   [("    await aktenfelderSperren(db, k.customerId)\n", '')]),  # soll: (kita-heimweg) der Heimweg wird unter der Sperre des Trägers geschrieben
  ('M59 Täglicher Lauf: am Ende der Betreuung gehen ALLE Erklärungen, nicht nur die offenen', LK,
   [(_ENDE, "        where: { kindId: { in: beendetIds } },\n")]),  # soll: der tägliche Lauf nennt die drei Stände, die nach der kurzen Frist gehen (… status: 'eingereicht')
]

AP = [
  ('A01 Einreichen: der Name wird nicht geprüft', RE,
   [("  if (!n.ok) return fehler(n.text, 400, { code: n.code })\n", ''), ("    name: n.name, woche: p.woche, heute: tag,", "    name: String(b.name), woche: p.woche, heute: tag,")]),  # soll: Ohne Namen: 400, NAME_FEHLT
  ('A02 Einreichen: das Kennwort wird geprüft, aber die Antwort verworfen', RE,
   [("  if (abgewiesen) return abgewiesen\n", '')]),  # soll: Stimmt alles bis auf das Kennwort: 401
  ('A03 Einreichen: das Kennwort vor den Regeln', RE,
   [(_KENNWORT, ''), (_REGELN, _KENNWORT + _REGELN)]),  # soll: KERN: Die Regeln stehen VOR dem Kennwort
  ('A04 Kennwort: ein Fehlversuch wird nicht gezählt', EK, [(_ZAEHLEN, '')]),  # soll: Stimmt alles bis auf das Kennwort: 401 … EIN Versuch gezählt
  ('A05 Kennwort: das richtige löscht die Zählung nicht', EK,
   [("  await versucheLoeschen(kennung)\n", '')]),  # soll: Das richtige Kennwort hat die Zählung der Fehlversuche gelöscht
  ('A06 Einreichen trägt den Heimweg gleich selbst ein', ED,
   [("    const { betreuungBis: _bis, ...kind } = k.kind\n", "    await heimwegSchreiben(db, { customerId: e.customerId, kindId: e.kindId, woche: e.woche, userId: e.userId })\n    const { betreuungBis: _bis, ...kind } = k.kind\n")]),  # soll: KERN: Einen Heimweg hat Anna damit NICHT
  ('A07 Eltern: die Kennung des Kontos geht an die Seite', RE,
   [("        .map(({ userId, ...rest }) => ({ ...rest, vonMir: userId === e.session.userId }))", "        .map(x => ({ ...x, vonMir: x.userId === e.session.userId }))")]),  # soll: Die Kennung des Kontos geht nicht an die Seite
  ('A08 Eltern: jede Erklärung gilt als die eigene', RE,
   [("vonMir: userId === e.session.userId }))", "vonMir: userId !== '' }))")]),  # soll: Der Vater sieht dieselbe Erklärung — als NICHT seine
  ('A09 Einreichen: auch für ein Kind einer anderen Familie', RE,
   [("  const eigenes = typeof b.kindId === 'string' ? e.kinder.find(k => k.kindId === b.kindId) : undefined",
     "  const eigenes = typeof b.kindId === 'string' ? { kindId: b.kindId, kontaktId: e.kinder[0].kontaktId } : undefined")]),  # soll: Ein Kind einer anderen Familie … sehen gleich aus: 404
  ('A10 Einreichen: der Name liegt im Klartext', ED,
   [("        nameVerschluesselt: kitaVerschluesseln(e.name),", "        nameVerschluesselt: e.name,")]),  # soll: Name, Satz und Woche liegen verschlüsselt
  ('A11 Sofort: das „allein" bleibt bis zur Entscheidung stehen', ED,
   [(_SOFORT_LOESCHEN, "    if (sofort.length > 99) {\n      await db.kindHeimweg.deleteMany({\n")]),  # soll: KERN: Annas „Montag allein" ist WEG
  ('A12 Sofort: auch eine andere Uhrzeit für „allein" entfällt', ER,
   [(_ALLEIN, "    .filter(b => !erklaert.some(e => e.wochentag === b.wochentag && e.art === 'allein' && (e as { um?: string }).um === (b as { um?: string }).um))\n")]),  # soll: GEGENPROBE: Eine ANDERE UHRZEIT für „allein" und ein „wird abgeholt", das wegfällt
  ('A13 Sofort: auch ein „wird abgeholt", das wegfällt, entfällt', ER, [(_NUR_ALLEIN, '')]),  # soll: Der Vater erklärt die Woche OHNE den Montag … (sofortEntfallen [1]) oder die GEGENPROBE bei Bodo
  ('A14 Sofort: die Gruppe im Dienst erfährt nichts', EP,
   [("  let gruppe: string[] = []\n  if (e.sofort) {", "  let gruppe: string[] = []\n  if (e.sofort && e.tag === '') {")]),  # soll: Die Gruppe im Dienst hat einen Hinweis bekommen
  ('A15 Einreichen: die anderen Sorgeberechtigten erfahren nichts', EP,
   [("    sorgeberechtigteKonten(kind.id, e.vonUserId),", "    Promise.resolve([] as { id: string; email: string }[]),")]),  # soll: Benachrichtigt sind der Vater (das andere Konto am Kind) und die Leitung
  ('A16 Einreichen: auch wer einreicht, bekommt die Nachricht', EP,
   [("    sorgeberechtigteKonten(kind.id, e.vonUserId),", "    sorgeberechtigteKonten(kind.id),")]),  # soll: Benachrichtigt sind der Vater (das andere Konto am Kind) und die Leitung
  ('A17 Liste der Leitung: auch die anderen Häuser', RL,
   [("    where: { id: { in: offen.map(o => o.kindId) }, customerId: k.customerId, locationId: { in: k.standortIds } },", "    where: { id: { in: offen.map(o => o.kindId) }, customerId: k.customerId },")]),  # soll: GEGENPROBE: Die Leitung des anderen Hauses und die eines fremden Trägers sehen sie nicht
  ('A18 Liste der Leitung: der Blick steht nicht im Zugriffsprotokoll', RL,
   [("  await zugriffFesthalten(k, 'uebersicht')\n", '')]),  # soll: Dieser Blick steht als „Übersicht" im Zugriffsprotokoll
  ('A19 Erklärungen eines Kindes: das Lesen steht nicht im Zugriffsprotokoll', RL,
   [("    await zugriffFesthalten(k, 'kontakte', { kindId: kind.id })\n", '')]),  # soll: … und DAS steht als geöffnete Akte im Zugriffsprotokoll
  ('A20 Erklärungen eines Kindes: die Kennung des Kontos geht an die Seite', RL,
   [("      erklaerungen: zeilen.map(({ userId, ...z }) => ({\n        ...z,", "      erklaerungen: zeilen.map(({ userId, ...z }) => ({\n        ...z, userId,")]),  # soll: Mit dem Kind: die Erklärung mit Inhalt
  ('A21 Entscheiden: auch die Leitung eines anderen Hauses', ED,
   [("      where: { id: zeile.kindId, customerId: e.customerId, locationId: { in: e.standortIds } },", "      where: { id: zeile.kindId, customerId: e.customerId },")]),  # soll: Übernehmen darf nicht: die Leitung des anderen Hauses (404)
  ('A22 Entscheiden: auch die Fachkraft', RD,
   [("import { requireKita, KITA_LEITUNG } from '@/lib/kita/zugang'", "import { requireKita, KITA_TEAM } from '@/lib/kita/zugang'"),
    ("  const k = await requireKita(req, KITA_LEITUNG)", "  const k = await requireKita(req, KITA_TEAM)")]),  # soll: Übernehmen darf nicht: die Fachkraft (403)
  ('A23 Ablehnen: ohne Satz möglich', ER, [(_GRUND, '')]),  # soll: Ablehnen ohne einen Satz: 400
  ('A24 Übernehmen: der Stand wechselt, geschrieben wird nichts', ED,
   [("    const { geaendert, entfernt } = await heimwegSchreiben(db, {\n      customerId: e.customerId, kindId: kind.id, woche: p.woche, userId: e.userId,\n    })",
     "    const { geaendert, entfernt } = { geaendert: [] as number[], entfernt: [] as number[] }")]),  # soll: Die Leitung übernimmt: 200 — zwei Tage geschrieben
  ('A25 Übernehmen: eingetragen steht das Konto der Eltern', ED,
   [("      customerId: e.customerId, kindId: kind.id, woche: p.woche, userId: e.userId,", "      customerId: e.customerId, kindId: kind.id, woche: p.woche, userId: zeile.userId,")]),  # soll: Eingetragen hat ihn, wer übernommen hat
  ('A26 Entscheiden: auch ein zweites Mal', ED,
   [(_OFFEN_ENTSCHEIDEN, _OFFEN_ENTSCHEIDEN.replace("!== 'eingereicht'", "=== 'niemals'"))]),  # soll: Ein zweites Mal entscheiden geht nicht: 409
  ('A27 Zurückziehen: auch die Erklärung des anderen Elternteils', ED,
   [("    if (zeile.userId !== e.userId) {", "    if (zeile.userId === '') {")]),  # soll: Die Mutter kann die Erklärung des Vaters nicht zurückziehen
  ('A28 Zurückziehen: eine andere Familie bekommt eine andere Antwort als „nicht gefunden"', ED,
   [("      where: { id: e.id, customerId: e.customerId, kindId: { in: e.kindIds } },", "      where: { id: e.id, customerId: e.customerId },")]),  # soll: Eine andere Familie bekommt für sie 404
  ('A29 Zurückziehen: auch eine, die nicht mehr offen ist', ED,
   [(_OFFEN_ZURUECK, _OFFEN_ZURUECK.replace("!== 'eingereicht'", "=== 'niemals'"))]),  # soll: Zurückziehen lässt sich eine übernommene Erklärung auch nicht mehr: 409
  ('A30 Einreichen: die offene Erklärung wird nicht ersetzt — zwei warten', ED,
   [("      where: { kindId: e.kindId, art: 'heimweg', status: 'eingereicht' },\n      data: { status: 'ersetzt', erledigtAm: jetzt },", "      where: { kindId: e.kindId, art: 'heimweg', status: 'niemals' },\n      data: { status: 'ersetzt', erledigtAm: jetzt },")]),  # soll: Der Vater erklärt etwas anderes: Die Erklärung der Mutter ist damit ERSETZT
  ('A31 Einreichen: keine Grenze je Tag', ED,
   [("      if (heuteSchon >= ERKLAERUNG_JE_TAG) {", "      if (heuteSchon >= 999) {")]),  # soll: Fünf Erklärungen für Dora nimmt das Programm an einem Tag an
  ('A32 Einreichen: die Grenze je Tag gilt auch für die sichere Richtung', ED,
   [(_GRENZE_NUR, "    if (true) {\n      const seit")]),  # soll: KERN: Nimmt die Mutter das „allein" zurück, gilt die Grenze NICHT
  ('A33 Einreichen: die Grenze zählt über alle Kinder des Trägers', ED,
   [("        where: { kindId: e.kindId, art: 'heimweg', createdAt: { gt: seit } },", "        where: { customerId: e.customerId, art: 'heimweg', createdAt: { gt: seit } },")]),  # soll: Fünf Erklärungen für Dora nimmt das Programm an einem Tag an (die erste wird schon abgewiesen)
  ('A34 Übernehmen: fragt nicht, ob das Konto noch sorgeberechtigt ist', ED,
   [(_BERECHTIGT, "    if (berechtigt < 0) {\n")]),  # soll: Wer erklärt hat, ist nicht mehr als sorgeberechtigt eingetragen
  ('A35 Übernehmen: ein unbestätigter Kontakt genügt', ED,
   [("      where: { kindId: kind.id, userId: zeile.userId, sorgeberechtigt: true, status: 'bestaetigt' },", "      where: { kindId: kind.id, userId: zeile.userId, sorgeberechtigt: true },")]),  # soll: Ebenso, wenn der Kontakt nicht (mehr) bestätigt ist: 409
  ('A36 Entscheidung: nur EIN Konto bekommt die Nachricht', EP,
   [("  const eltern = await sorgeberechtigteKonten(kind.id)\n  const n = entscheidungAnEltern(", "  const eltern = (await sorgeberechtigteKonten(kind.id)).slice(0, 1)\n  const n = entscheidungAnEltern(")]),  # soll: Die Leitung übernimmt: 200 — zwei Tage geschrieben, beide Eltern benachrichtigt
  ('A37 Auskunft: die Kennung des Kontos steht darin', LK,
   [("        grund: kitaEntschluesseln(z.grundVerschluesselt),\n      }\n    })\n  },", "        grund: kitaEntschluesseln(z.grundVerschluesselt),\n        userId: z.userId,\n      }\n    })\n  },")]),  # soll: In Annas Auskunft steht ein Abschnitt … GENAU diese Felder
  ('A38 Auskunft: der Stand als Kennwort', LK,
   [("        stand: statusInWorten(z.status),", "        stand: z.status,")]),  # soll: In Worten, die älteste zuerst
  ('A39 Täglicher Lauf: eine abgelehnte Erklärung bleibt für immer', LK,
   [(_KURZ, "        customerId, status: { in: ['zurueckgezogen', 'ersetzt'] },\n")]),  # soll: Die abgelehnte, seit 91 Tagen erledigt, geht
  ('A40 Täglicher Lauf: die kurze Frist zählt ab dem Einreichen', LK,
   [("        erledigtAm: { lt: protokollGrenze },", "        createdAt: { lt: new Date(protokollGrenze.getTime() - 3650 * 86400000) },")]),  # soll: Die abgelehnte, seit 91 Tagen erledigt, geht
  ('A41 Täglicher Lauf: nie Übernommenes geht sofort, ohne Frist', LK,
   [("        erledigtAm: { lt: protokollGrenze },", "        erledigtAm: { not: null },")]),  # soll: GEGENPROBE: Solange nichts fällig ist, löscht der tägliche Lauf keine Erklärung
  ('A42 Täglicher Lauf: auch die übernommenen fallen unter die kurze Frist', LK,
   [(_KURZ, "        customerId, status: { in: ['abgelehnt', 'zurueckgezogen', 'ersetzt', 'uebernommen'] },\n")]),  # soll: GEGENPROBE: Die ÜBERNOMMENE bleibt, auch wenn sie über ein Jahr alt ist
  ('A43 Täglicher Lauf: am Ende der Betreuung gehen ALLE Erklärungen', LK,
   [(_ENDE, "        where: { kindId: { in: beendetIds } },\n")]),  # soll: Der tägliche Lauf löscht mit dem Ende der Betreuung die OFFENE Erklärung … und zählt beides
  ('A44 Täglicher Lauf: am Ende der Betreuung bleibt die offene liegen', LK,
   [(_ENDE, "        where: { kindId: { in: beendetIds }, status: 'niemals' },\n")]),  # soll: Der tägliche Lauf löscht mit dem Ende der Betreuung die OFFENE Erklärung
  ('A45 Täglicher Lauf: mit den Stammdaten bleiben die Erklärungen liegen', LK,
   [("        bericht.erklaerungenGeloescht += (await db.kindErklaerung.deleteMany({ where: { kindId: kind.id } })).count\n", '')]),  # soll: Ist die letzte Anwesenheit weg, gehen die Stammdaten — und mit ihnen die übernommene Erklärung
  ('A46 Restloses Entfernen: die Erklärungen bleiben liegen', LK,
   [("    await db.kindErklaerung.deleteMany({ where: { kindId } })\n", '')]),  # soll: … und nach dem restlosen Entfernen ist auch sie weg
  ('A47 Entscheiden: auch nach dem Ende der Betreuung', ED,
   [("    if (kind.betreuungBis && kind.betreuungBis < e.heute) return BEENDET", "    if (kind.betreuungBis && kind.betreuungBis < '') return BEENDET")]),  # soll: Kurts Betreuung endete gestern: Die offene Erklärung lässt sich nicht mehr übernehmen
  ('A48 Einreichen: unter dem Namen liegt nicht der Satz des Servers', ED,
   [("        wortlautVerschluesselt: kitaVerschluesseln(heimwegWortlaut(k.kind.vorname, e.woche)),", "        wortlautVerschluesselt: kitaVerschluesseln(e.name),")]),  # soll: Der Satz, unter dem ihr Name steht, kommt vom Server
]

LOESCHT_MEHR = {'A41', 'A42', 'A43'}

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'erm': (['npx', 'vitest', 'run', 'src/lib/__tests__/kita-erklaerung.test.ts', 'src/lib/__tests__/kita-heimweg.test.ts',
           'src/lib/__tests__/kita-loeschkonzept.test.ts', 'src/lib/__tests__/dsgvo-katalog.test.ts',
           'src/lib/__tests__/kita-auskunftsworte.test.ts'], ERM, {}, 'modul'),
  'ap':  (['node', '--env-file=.env', 'pruefungen/ap-kita-erklaerung.mjs'], AP, _SOFORT, 'lauf'),
}
