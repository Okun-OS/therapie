# -*- coding: utf-8 -*-
"""§353 Die Gegenproben zur Teilnehmerliste eines Termins (die AG) — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen Grund ist
nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Drei Runden: `tn` an den Modultests und Wächtern, `an` an den Schnittstellen, `tnb` im Browser. `an` und `tnb`
brauchen den laufenden Server. Beide Prüfungen räumen beim Start Zeilen einer Liste weg, an denen kein Kind oder
kein Termin mehr hängt — `N12`, `N13` und `N15` hinterlassen solche, und ohne das wäre danach jede weitere Probe
an der Ausgangslage rot statt an ihrer Stelle.

WAS HIER NICHT STEHT, UND WARUM
Die Sperre beim Setzen der Liste (`T10`) steht nur in der Runde `tn`: An der Schnittstelle fällt ihr Fehlen nur
auf, wenn zwei Anfragen sich im richtigen Augenblick überholen — eine Gegenprobe, die mal findet und mal nicht,
beweist nichts. Der Wächter am Quelltext findet es jedes Mal.
"""

T = 'src/lib/kita/termine.ts'
TD = 'src/lib/kita/terminedaten.ts'
ND = 'src/lib/kita/teilnahmedaten.ts'
RT = 'src/app/api/kita/termine/[id]/teilnahme/route.ts'
RI = 'src/app/api/kita/termine/[id]/route.ts'
LK = 'src/lib/kita/loeschkonzept.ts'
TL = 'src/components/kita/Terminliste.tsx'
KT = 'src/components/kita/KitaTermine.tsx'
NL = 'src/components/kita/Teilnehmerliste.tsx'
GL = 'src/components/kita/Gruppenliste.tsx'

_GET = 'export async function GET(req: NextRequest, { params }: { params: { id: string } }) {\n  const k = await requireKita(req, KITA_LEITUNG)'
_PUT = 'export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {\n  const k = await requireKita(req, KITA_LEITUNG)'
_EINFUHR = "import { requireKita, zugriffFesthalten, KITA_LEITUNG, type KitaSitzung } from '@/lib/kita/zugang'"
_EINFUHR_TEAM = "import { requireKita, zugriffFesthalten, KITA_LEITUNG, KITA_TEAM, type KitaSitzung } from '@/lib/kita/zugang'"
_ENDE_BETREUUNG = '      bericht.teilnahmenGeloescht = (await db.kindTerminTeilnahme.deleteMany({\n        where: { kindId: { in: beendetIds } },\n      })).count\n'
_ALTER_TERMIN = '      bericht.teilnahmenGeloescht += (await db.kindTerminTeilnahme.deleteMany({\n        where: { customerId, terminId: { in: alteTermine } },\n      })).count\n'
_KIND_ENTFERNEN = '    await db.kindTerminTeilnahme.deleteMany({ where: { kindId } })\n'

TN = [
  ('T01 Eltern: mit Liste gilt der Termin trotzdem allen, die er sonst beträfe', T,
   [("  if (z.teilnahme !== 'alle') return aufDerListe\n", "  if (z.teilnahme !== 'alle' && aufDerListe) return true\n")]),  # soll: mit Liste zählt die Liste — und nur sie
  ('T02 Auf die Liste: auch ein Kind eines anderen Hauses', T,
   [('  if (kind.locationId !== t.locationId) return false\n', '')]),  # soll: ein Kind des Hauses
  ('T03 Auf die Liste: auch, wer erst NACH dem letzten Tag des Termins kommt', T,
   [('  return kind.betreuungVon <= t.letzterTag && (kind.betreuungBis === null || kind.betreuungBis >= ab)', '  return (kind.betreuungBis === null || kind.betreuungBis >= ab)')]),  # soll: wer erst kommt | ist er vorbei
  ('T04 Auf die Liste: gezählt wird ab dem ersten Tag des Termins, nicht ab heute', T,
   [('  const ab = t.datum > heute ? t.datum : heute\n', '  const ab = t.datum\n')]),  # soll: zählt die Betreuung von HEUTE an
  ('T05 Liste ersetzen: es wird niemand heruntergenommen', T,
   [('    weg: Array.from(alt).filter(id => !soll.has(id)),', '    weg: [],')]),  # soll: geschrieben wird nur der Unterschied
  ('T06 Findet statt: ein ausgefallener Tag zählt als Tag', T,
   [('  return vorkommen(t, tag, tag).some(v => !v.faelltAus)', '  return vorkommen(t, tag, tag).length > 0')]),  # soll: ein Tag, der ausfällt, findet nicht statt
  ('T07 Wer geht wohin: wer schon gegangen ist, steht bei den Namen', T,
   [("      if (kind.stand === 'abgemeldet' || kind.stand === 'gegangen') zeile.nichtDa++", "      if (kind.stand === 'abgemeldet') zeile.nichtDa++")]),  # soll: wer abgemeldet oder schon gegangen ist
  ('T08 Eingabe: ein unbekanntes Wort wird angenommen', T,
   [('  if (!TEILNAHMEN.includes(teilnahme as Teilnahmeart)) {', '  if (false) {')]),  # soll: etwas anderes als die beiden Worte wird abgewiesen
  ('T09 Eingabe: ohne Angabe gilt „auswahl"', T,
   [("  const teilnahme = leer(roh.teilnahme) ? 'alle' : roh.teilnahme", "  const teilnahme = leer(roh.teilnahme) ? 'auswahl' : roh.teilnahme")]),  # soll: ohne Angabe betrifft er alle
  ('T10 Liste setzen: ohne die Sperre des Trägers', ND,
   [('    await abstimmungenSperren(db, e.customerId)\n', '')]),  # soll: erst die Sperre, dann der Termin
  ('T11 Täglicher Lauf: die Listen alter Termine bleiben liegen', LK,
   [(_ALTER_TERMIN, '')]),  # soll: der tägliche Lauf | GEGENPROBE: fehlte eine der Zeilen
  ('T12 Restlos entfernen: die Zeilen des Kindes bleiben liegen', LK,
   [(_KIND_ENTFERNEN, '')]),  # soll: ein Kind restlos entfernen nimmt seine Zeilen mit
  ('T13 Liste lesen: steht nicht im Zugriffsprotokoll', RT,
   [("  await zugriffFesthalten(k, 'teilnahme')\n", '')]),  # soll: das Lesen steht im Protokoll
  ('T14 Termin löschen: die Liste bleibt liegen', RI,
   [('    const teilnahmen = (await db.kindTerminTeilnahme.deleteMany({ where: { terminId: id } })).count', '    const teilnahmen = 0')]),  # soll: den Termin ändern und löschen
  ('T15 Träger entfernen: die Listen bleiben liegen', LK,
   [('    entfernt.KindTerminTeilnahme = (await db.kindTerminTeilnahme.deleteMany({ where: { customerId } })).count\n', '')]),  # soll: den Träger entfernen nimmt die Listen mit
  ('T16 Termin ändern: ohne die Sperre des Trägers', RI,
   [('    await abstimmungenSperren(db, k.customerId)\n    // Unter der Sperre noch einmal: Der Termin kann inzwischen gelöscht sein.\n', '    // Unter der Sperre noch einmal: Der Termin kann inzwischen gelöscht sein.\n')]),  # soll: unter derselben Sperre
  ('T17 Eltern: bekommen die Zahl der Teilnehmer mit', TD,
   [("      teilnahme: z.teilnahme === 'alle' ? 'alle' : 'auswahl',\n      kinder: betroffen.map(k => k.vorname),", "      teilnahme: z.teilnahme === 'alle' ? 'alle' : 'auswahl', teilnehmer: z.teilnehmer,\n      kinder: betroffen.map(k => k.vorname),")]),  # soll: die Eltern bekommen auch die nicht
]

AN = [
  ('N01 Liste lesen: auch die Fachkraft darf', RT,
   [(_EINFUHR, _EINFUHR_TEAM), (_GET, _GET.replace('KITA_LEITUNG)', 'KITA_TEAM)'))]),  # soll: Die Fachkraft bekommt die Liste nicht
  ('N02 Liste setzen: auch die Fachkraft darf', RT,
   [(_EINFUHR, _EINFUHR_TEAM), (_PUT, _PUT.replace('KITA_LEITUNG)', 'KITA_TEAM)'))]),  # soll: Die Fachkraft … darf sie nicht setzen
  ('N03 Liste lesen: steht nicht im Zugriffsprotokoll', RT,
   [("  await zugriffFesthalten(k, 'teilnahme')\n", '')]),  # soll: Das Öffnen steht im Zugriffsprotokoll
  ('N04 Liste lesen: auch ein Termin für alle zeigt eine Liste', RT,
   [("  if (termin.teilnahme !== 'auswahl') return fehler(KEINE_LISTE, 409, { grund: 'keine_liste' })\n", '')]),  # soll: Ein Termin für alle führt keine Liste (409)
  ('N05 Liste setzen: auch an einem Termin für alle', ND,
   [("    if (termin.teilnahme !== 'auswahl') {", '    if (false) {')]),  # soll: … und setzen lässt sie sich dort auch nicht
  ('N06 Liste setzen: ein Kind eines anderen Hauses wird nicht als unbekannt abgewiesen', ND,
   [('        where: { id: { in: dazu }, customerId: e.customerId, locationId: termin.locationId },', '        where: { id: { in: dazu }, customerId: e.customerId },')]),  # soll: Ein Kind des anderen Hauses: 404
  ('N07 Liste setzen: ein Kind eines fremden Trägers wird angenommen', ND,
   [('        where: { id: { in: dazu }, customerId: e.customerId, locationId: termin.locationId },', '        where: { id: { in: dazu } },'),
    ('      const nicht = kinder.find(k => !kannTeilnehmen(termin, k, e.heute))', '      const nicht = kinder.find(() => false)')]),  # soll: Ein Kind eines fremden Trägers: 404
  ('N08 Liste setzen: wer nicht mehr betreut wird, kommt trotzdem darauf', ND,
   [('      const nicht = kinder.find(k => !kannTeilnehmen(termin, k, e.heute))', '      const nicht = kinder.find(() => false)')]),  # soll: wird an keinem Tag betreut
  ('N09 Termin ändern: ohne Angabe wird aus der AG ein Termin für alle', RI,
   [('  const roh = ohneAngabe ? { ...b, teilnahme: termin.teilnahme } : b', '  const roh = b')]),  # soll: Ohne Angabe bleibt, was gespeichert ist
  ('N10 Termin ändern: zurück auf „alle" lässt die Liste liegen', RI,
   [("    const listeGeloescht = a.wert.teilnahme === 'alle'\n", '    const listeGeloescht = false\n')]),  # soll: Auf „alle" gestellt, ist die Liste gelöscht
  ('N11 Termin löschen: die Liste bleibt liegen', RI,
   [('    const teilnahmen = (await db.kindTerminTeilnahme.deleteMany({ where: { terminId: id } })).count', '    const teilnahmen = 0')]),  # soll: Mit dem Termin ist seine Liste gelöscht
  ('N12 Täglicher Lauf: nach dem Ende der Betreuung bleibt das Kind auf den Listen', LK,
   [(_ENDE_BETREUUNG, '')]),  # soll: Der tägliche Lauf nimmt … von der Liste
  ('N13 Täglicher Lauf: die Listen alter Termine bleiben liegen', LK,
   [(_ALTER_TERMIN, '')]),  # soll: Mit dem alten Termin geht seine Liste
  ('N14 Restlos entfernen: die Zeilen des Kindes bleiben liegen', LK,
   [(_KIND_ENTFERNEN, '')]),  # soll: Nach dem Entfernen des Kindes steht es auf keiner Liste
  ('N15 Liste der Termine: die Zahl fehlt', TD,
   [("        teilnehmer: t.teilnahme === 'alle' ? null : zahlen.get(t.id) ?? 0,", '        teilnehmer: null,')]),  # soll: In der Liste der Termine steht die ZAHL
  ('N16 Eltern: bekommen die Zahl der Teilnehmer mit', TD,
   [("      teilnahme: z.teilnahme === 'alle' ? 'alle' : 'auswahl',\n      kinder: betroffen.map(k => k.vorname),", "      teilnahme: z.teilnahme === 'alle' ? 'alle' : 'auswahl', teilnehmer: z.teilnehmer,\n      kinder: betroffen.map(k => k.vorname),")]),  # soll: Eltern bekommen keine Zahl
  ('N17 Eltern: die Liste zählt nicht — alle sehen die AG', TD,
   [('      listen.some(l => l.kindId === k.id && l.terminId === z.id),', '      true,')]),  # soll: Eltern eines Kindes, das NICHT auf der Liste steht, sehen die AG nicht
  ('N18 Tagesliste: ein ausgefallener Tag steht trotzdem da', ND,
   [('    if (!t || !kind || kind.locationId !== t.locationId || !findetStattAm(t, tag)) continue', '    if (!t || !kind || kind.locationId !== t.locationId) continue')]),  # soll: Fällt der Tag aus, steht nichts da
  ('N19 Auskunft: der Abschnitt bleibt leer', LK,
   [("    const zeilen = await prisma.kindTerminTeilnahme.findMany({\n      where: { kindId: id }, orderBy: { createdAt: 'asc' },", "    const zeilen = await prisma.kindTerminTeilnahme.findMany({\n      where: { kindId: 'keines' }, orderBy: { createdAt: 'asc' },")]),  # soll: In der Auskunft steht die Teilnahme
  ('N20 Protokoll: auch eine unveränderte Liste steht als Änderung da', RT,
   [('  if (erg.dazu > 0 || erg.weg > 0) {', '  if (true) {')]),  # soll: sie steht nicht als Änderung im Protokoll (der Check kam mit dieser Probe dazu — vorher blieb sie grün)
  ('N21 Liste setzen: es wird nur dazugeschrieben, nie heruntergenommen', ND,
   [('    if (weg.length > 0) {\n      await db.kindTerminTeilnahme.deleteMany({ where: { terminId: termin.id, kindId: { in: weg } } })\n    }\n', '')]),  # soll: Die Liste wird ERSETZT
  ('N22 Tagesliste: gibt die Termine gar nicht mit', 'src/lib/kita/kinderdaten.ts',
   [('      termine: termineHeute.get(kind.id) ?? [],', '      termine: [],')]),  # soll: In der Tagesliste steht an … der Termin von heute
]

TNB = [
  ('B01 Maske: nach dem Anlegen geht die Liste nicht auf', KT,
   [('    if (gleichZurListe) setListe(id)\n', '')]),  # soll: die Teilnehmerliste geht VON SELBST auf
  ('B02 Liste: „Abbrechen" speichert', NL,
   [("<Button type=\"button\" variant=\"ghost\" onClick={onSchliessen}>{d ? 'Abbrechen' : 'Schließen'}</Button>", "<Button type=\"button\" variant=\"ghost\" onClick={() => void speichern()}>{d ? 'Abbrechen' : 'Schließen'}</Button>")]),  # soll: „Abbrechen" schließt — und speichert NICHTS
  ('B03 Liste der Termine: die Zahl steht an jedem Termin', TL,
   [("{typeof t.teilnehmer === 'number' && (", '{true && (')]),  # soll: Am Fest für alle steht weder die Zahl noch der Knopf
  ('B04 Liste der Termine: der Knopf „Teilnehmerliste" steht an jedem Termin', KT,
   [("              {z.teilnahme !== 'alle' && (\n                <button type=\"button\" className={`${knopf} text-violet-700`} data-kita=\"termin-teilnehmerliste\"", "              {true && (\n                <button type=\"button\" className={`${knopf} text-violet-700`} data-kita=\"termin-teilnehmerliste\"")]),  # soll: Am Fest für alle steht weder die Zahl noch der Knopf
  ('B05 Maske: warnt nicht, bevor die Liste gelöscht wird', KT,
   [("              {maske.teilnahme === 'alle' && maske.aufListe > 0 && (", '              {false && (')]),  # soll: Die Maske WARNT, bevor gespeichert ist
  ('B06 Maske: warnt auch, wenn die Liste bleibt', KT,
   [("              {maske.teilnahme === 'alle' && maske.aufListe > 0 && (", '              {maske.aufListe > 0 && (')]),  # soll: und warnt vor nichts | Zurückgestellt, ist die Warnung weg
  ('B07 Löschen: der Dialog sagt nichts von der Liste', KT,
   [("            + ((loeschen.teilnehmer ?? 0) > 0 ? ' Mit dem Termin wird auch seine Teilnehmerliste gelöscht.' : '')", "            + ''")]),  # soll: sagt, dass die Teilnehmerliste mitgeht
  ('B08 Löschen: der Satz von der Liste steht an jedem Termin', KT,
   [("            + ((loeschen.teilnehmer ?? 0) > 0 ? ' Mit dem Termin wird auch seine Teilnehmerliste gelöscht.' : '')", "            + (true ? ' Mit dem Termin wird auch seine Teilnehmerliste gelöscht.' : '')")]),  # soll: Am Fest für alle steht der Satz von der Liste NICHT
  ('B09 Tagesliste: auch am abgemeldeten Kind steht, wohin es geht', GL,
   [("  (k.termine?.length ?? 0) > 0 && k.stand !== 'abgemeldet' && k.stand !== 'gegangen'", '  (k.termine?.length ?? 0) > 0')]),  # soll: an der der abgemeldeten Dana auch nicht
  ('B10 Tagesliste: die Zeile am Kind wird wieder abgeschnitten', GL,
   [('          <p className="text-xs text-violet-800 mt-0.5 flex items-start gap-1" data-kita="teilnahme">', '          <p className="text-xs text-violet-800 mt-0.5 flex items-center gap-1 min-w-0" data-kita="teilnahme">'),
    ('            <span className="min-w-0 break-words">{kind.termine!.map(terminInWorten).join(\' · \')}</span>', '            <span className="truncate">{kind.termine!.map(terminInWorten).join(\' · \')}</span>')]),  # soll: Am Telefon ist nichts davon abgeschnitten
  ('B11 Eltern: an der AG steht „für Mia" statt „Mia nimmt teil"', TL,
   [("                        {t.teilnahme && t.teilnahme !== 'alle'", '                        {false')]),  # soll: an jedem steht „Mia nimmt teil"
  ('B12 Liste: die Kinder stehen nicht nach Gruppen', NL,
   [('    const name = k.gruppe ?? OHNE_GRUPPE', '    const name = OHNE_GRUPPE')]),  # soll: die Kinder des Hauses nach Gruppen
  ('B13 Maske: schickt nicht mit, wer teilnimmt', KT,
   [('      fuerEltern: maske.fuerEltern, unitIds: maske.unitIds, teilnahme: maske.teilnahme,', '      fuerEltern: maske.fuerEltern, unitIds: maske.unitIds,')]),  # soll: in der Datenbank steht der Termin als einer mit Liste
  ('B14 Maske: der Hinweis auf die Liste fehlt', KT,
   [("              {maske.teilnahme !== 'alle' && (\n                <p className=\"text-xs text-gray-500 mt-1.5\" data-kita=\"termin-teilnahme-hinweis\">", "              {false && (\n                <p className=\"text-xs text-gray-500 mt-1.5\" data-kita=\"termin-teilnahme-hinweis\">")]),  # soll: dass die Kinder NACH dem Speichern angekreuzt werden
  ('B15 Tagesliste: der Block „wer geht wohin" fehlt', GL,
   [('        {teilnahmen.length > 0 && (', '        {false && (')]),  # soll: Über der Liste der Bären steht die AG von heute
  ('B16 Liste: der Stand beim Öffnen ist leer statt der gespeicherten Haken', NL,
   [('      setGewaehlt(daten.kinder.filter(k => k.dabei).map(k => k.kindId))', '      setGewaehlt([])')]),  # soll: dieselbe Liste, dieselben vier angekreuzt
  ('B17 Blatt: wohin das Kind heute geht, steht nicht darauf', GL,
   [('        {hatTerminHeute(kind) && (\n          <div className="rounded-xl border border-violet-100 bg-violet-50 text-violet-900 px-3 py-2.5 text-sm flex items-start gap-2"', '        {false && (\n          <div className="rounded-xl border border-violet-100 bg-violet-50 text-violet-900 px-3 py-2.5 text-sm flex items-start gap-2"')]),  # soll: Auf Mias Blatt steht es auch
]

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'tn':  (['npx', 'vitest', 'run', 'src/lib/__tests__/kita-teilnahme.test.ts'], TN, {}, 'modul'),
  'an':  (['node', '--env-file=.env', 'pruefungen/an-kita-teilnahme.mjs'], AN, _SOFORT, 'lauf'),
  'tnb': (['node', '--env-file=.env', 'pruefungen/browser/kita-teilnahme.mjs'], TNB, _SOFORT, 'lauf'),
}
