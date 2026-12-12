# -*- coding: utf-8 -*-
"""§351 Die Gegenproben zum festen Heimweg und zu den Geburtstagen — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen Grund ist
nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Drei Runden: `hw` an den Modultests und Wächtern, `am` an den Schnittstellen, `hwb` im Browser. `am` und `hwb`
brauchen den laufenden Server; beide Prüfungen räumen beim Start Heimweg-Zeilen ohne Kind weg — `A10` hinterlässt
eine, und in der ersten Runde war danach jede weitere Probe an der Ausgangslage rot statt an ihrer Stelle.

§356 Der Heimweg wird seither an EINER Stelle geschrieben (`heimwegSchreiben` in `erklaerungsdaten.ts`), weil auch
die übernommene Erklärung der Eltern ihn schreibt. `A03` und `A15` zeigten bis dahin auf die Schnittstelle der Akte
und griffen nach dem Umzug ins Leere (0 Treffer); `A10` nannte die Zeile, die auf das Löschen des Heimwegs folgte —
dort steht jetzt das Löschen der Erklärungen. Alle drei sind nachgezogen und neu gefahren.
"""

R = 'src/app/api/kita/kinder/[id]/heimweg/route.ts'
SCHREIBER = 'src/lib/kita/erklaerungsdaten.ts'
H = 'src/lib/kita/heimweg.ts'
GB = 'src/lib/kita/geburtstag.ts'
KD = 'src/lib/kita/kinderdaten.ts'
UE = 'src/app/api/kita/uebersicht/route.ts'
GR = 'src/app/api/kita/gruppe/route.ts'
# §359 Was die Liste enthält, steht seitdem an der einen Stelle, die Liste und Abfrage benutzen.
LI = 'src/lib/kita/listeninhalt.ts'
LK = 'src/lib/kita/loeschkonzept.ts'
GL = 'src/components/kita/Gruppenliste.tsx'
KH = 'src/components/kita/Kinderheimweg.tsx'
EH = 'src/components/eltern/ElternHeimweg.tsx'   # §361: Der Abschnitt der Eltern steht seitdem hier

HW = [
  ('U01 Heimweg-Schnittstelle: schreibt ohne die Sperre des Trägers', R,
   [('    await aktenfelderSperren(db, k.customerId)\n', '')]),  # soll: unter der Sperre des Trägers
  ('U02 Regeln: „jetzt" beginnt erst NACH der Uhrzeit', H,
   [("return jetzt >= um ? 'jetzt' : 'spaeter'", "return jetzt > um ? 'jetzt' : 'spaeter'")]),  # soll: beginnt MIT der Uhrzeit
  ('U03 Regeln: fällig ist auch ein Kind, das gar nicht da ist', H,
   [("  if (stand !== 'da') return 'kommt'\n", '')]),  # soll: gilt nur für ein Kind, das DA ist
  ('U04 Geburtstag: der 29. Februar gilt ohne Schalttag am 28.', GB,
   [('return `${jahr}-03-01`', 'return `${jahr}-02-28`')]),  # soll: 29. Februar
  ('U05 Uhr: zählt über Mitternacht hinaus', H,
   [('Math.min(23 * 60 + 59, h * 60 + m + Math.max(0, Math.floor(minuten)))', 'h * 60 + m + Math.max(0, Math.floor(minuten))')]),  # soll: bleibt um 23:59 stehen
  ('U06 Uhr: rundet und geht rückwärts', H,
   [('Math.max(0, Math.floor(minuten))', 'Math.round(minuten)')]),  # soll: geht nie rückwärts | angefangene Minuten
  ('U07 Gruppenliste: „jetzt" bleibt der Stand des letzten Abrufs', GL,
   [('const jetzt = uhrzeitNach(liste.jetzt, (Date.now() - geladenUm) / 60000)', 'const jetzt = liste.jetzt')]),  # soll: rechnet „jetzt" vom Stand des Servers
  ('U08 Gruppenliste: der Takt ruft die Liste ab', GL,
   [('setInterval(() => setTakt(n => n + 1), 20000)', 'setInterval(() => { setTakt(n => n + 1); void laden() }, 20000)')]),  # soll: rechnet „jetzt" vom Stand des Servers
  ('U09 Tagesliste: eine unbekannte Art wird durchgereicht', KD,
   [("art: weg.art === 'allein' ? 'allein' : 'abholung',", 'art: weg.art as Heimwegart,')]),  # soll: eine Art, die es nicht gibt
  ('U10 Übersicht: Kinder ohne Gruppe als ganzer Datensatz (mit Geburtsdatum)', UE,
   [('  }).map(x => ({ id: x.id, vorname: x.vorname, nachname: x.nachname, locationId: x.locationId }))', '  })')]),  # soll: keinen ganzen Datensatz durch
  ('U11 Tagesliste: gibt das Geburtsdatum mit heraus', KD,
   [('      geburtstag: geburtstagAm(kind.geburtsdatum, tag),', '      geburtstag: geburtstagAm(kind.geburtsdatum, tag), geburtsdatum: kind.geburtsdatum,')]),  # soll: nur das Alter heraus
  ('U12 Geburtstage: der letzte Tag der Spanne fehlt', GB,
   [('for (let i = 0; i <= tage; i++) {', 'for (let i = 0; i < tage; i++) {')]),  # soll: der letzte Tag der Spanne auch
  ('U13 Zuerst gezeigt: schlicht die ersten fünf', H,
   [('  return zeilen.filter(z => faellige.includes(z) || dazu.includes(z))', "  return zeilen.filter(z => z.lage !== 'weg').slice(0, hoechstens)")]),  # soll: ALLE fälligen | fünf frühere
  ('U14 Wer geht wann: ein abgemeldetes Kind steht darin', H,
   [(".filter(k => k.heimweg && k.stand !== 'abgemeldet')", '.filter(k => k.heimweg)')]),  # soll: ein abgemeldetes Kind steht nicht darin
  ('U15 Hinweis: genau 120 Zeichen werden abgelehnt', H,
   [('if (text.length > HEIMWEG_HINWEIS_MAX) {', 'if (text.length >= HEIMWEG_HINWEIS_MAX) {')]),  # soll: genau an der Grenze
  ('U16 Zuerst gezeigt: wer schon gegangen ist, zählt mit', H,
   [("  const ausstehend = zeilen.filter(z => z.lage !== 'jetzt' && z.lage !== 'weg')", "  const ausstehend = zeilen.filter(z => z.lage !== 'jetzt')")]),  # soll: wer schon gegangen ist
]

AM = [
  ('A01 Schnittstelle: auch die Fachkraft darf eintragen', R,
   [('import { requireKita, kindHolen, KITA_LEITUNG } from', 'import { requireKita, kindHolen, KITA_LEITUNG, KITA_TEAM } from'), ('requireKita(req, KITA_LEITUNG)', 'requireKita(req, KITA_TEAM)')]),  # soll: Die Fachkraft und die Eltern dürfen es nicht
  ('A02 Schnittstelle: nimmt nach dem Ende der Betreuung noch an', R,
   [('if (jetzt.betreuungBis && jetzt.betreuungBis < heute) {', "if (jetzt.betreuungBis && jetzt.betreuungBis < '0000-00-00') {")]),  # soll: Janas Betreuung endete gestern
  ('A03 Schnittstelle: schreibt auch unveränderte Zeilen neu', SCHREIBER,
   [('    if (gleich) continue\n    await db.kindHeimweg.delete(', '    await db.kindHeimweg.delete('), ('    if (gleich) continue\n    await db.kindHeimweg.create(', '    await db.kindHeimweg.create(')]),  # soll: Was sich nicht geändert hat, bleibt liegen | gemeldet werden zwei Änderungen
  ('A04 Protokoll: enthält die Werte statt der Tage', R,
   [('details: { heimweg: { geaendert: ergebnis.geaendert, entfernt: ergebnis.entfernt } },', 'details: { heimweg: p.woche },')]),  # soll: Im Protokoll steht, WELCHE Tage
  ('A05 Protokoll: schreibt auch, wenn sich nichts geändert hat', R,
   [('if (ergebnis.geaendert.length + ergebnis.entfernt.length > 0) {', 'if (true) {')]),  # soll: steht nicht als Änderung im Protokoll
  ('A06 Tagesliste: bekommt die ganze Woche statt des heutigen Tages', KD,
   [('where: { kindId: { in: ids }, wochentag: wochentagVon(tag) },', 'where: { kindId: { in: ids } },')]),  # soll: Die Liste nennt den Heimweg von HEUTE | GENAU diese Kinder der Gruppe | Annas Eintrag für MORGEN
  ('A07 Gruppe: sieht vierzehn Tage Geburtstage statt sieben', KD,
   [('geburtstage: geburtstageAb(kinder, tag, GEBURTSTAGE_GRUPPE_TAGE),', 'geburtstage: geburtstageAb(kinder, tag, 14),')]),  # soll: sieben Tage voraus
  ('A08 Gruppenliste: sagt immer, der Träger führe Heimwege', LI,
   [('mitHeimweg: await prisma.kindHeimweg.count({ where: { customerId: k.customerId } }) > 0,', 'mitHeimweg: true,')]),  # soll: Ohne einen einzigen Heimweg sagt die Gruppenliste
  ('A09 Täglicher Lauf: löscht den Heimweg nach dem Ende der Betreuung nicht', LK,
   [('      bericht.heimwegeGeloescht = (await db.kindHeimweg.deleteMany({\n        where: { kindId: { in: beendetIds } },\n      })).count\n', '')]),  # soll: Der tägliche Lauf löscht seinen Heimweg
  ('A10 Restlos entfernen: lässt den Heimweg des Kindes liegen', LK,
   [('    await db.kindHeimweg.deleteMany({ where: { kindId } })\n    await db.kindErklaerung.deleteMany({ where: { kindId } })', '    await db.kindErklaerung.deleteMany({ where: { kindId } })')]),  # soll: nach dem Entfernen ist auch er weg
  ('A11 Übersicht: dreißig Tage Geburtstage statt vierzehn', UE,
   [('const GEBURTSTAGE_LEITUNG_TAGE = 14', 'const GEBURTSTAGE_LEITUNG_TAGE = 30')]),  # soll: vierzehn Tage voraus
  ('A12 Auskunft: ein Feld mehr (wer eingetragen hat)', LK,
   [('hinweis: kitaEntschluesseln(z.hinweisVerschluesselt), eingetragenAm: z.createdAt,', 'hinweis: kitaEntschluesseln(z.hinweisVerschluesselt), eingetragenAm: z.createdAt, eingetragenVon: z.eingetragenVon,')]),  # soll: GENAU diese Felder
  ('A13 Tagesliste: gibt das Geburtsdatum mit heraus', KD,
   [('      geburtstag: geburtstagAm(kind.geburtsdatum, tag),', '      geburtstag: geburtstagAm(kind.geburtsdatum, tag), geburtsdatum: kind.geburtsdatum,')]),  # soll: In der ganzen Antwort steht kein Geburtsdatum
  ('A14 Übersicht: Kinder ohne Gruppe als ganzer Datensatz (mit Geburtsdatum)', UE,
   [('  }).map(x => ({ id: x.id, vorname: x.vorname, nachname: x.nachname, locationId: x.locationId }))', '  })')]),  # soll: Otto hat keine Gruppe
  ('A15 Schnittstelle: speichert den Hinweis unverschlüsselt', SCHREIBER,
   [('hinweisVerschluesselt: kitaVerschluesselnOderNull(neu.hinweis),', 'hinweisVerschluesselt: neu.hinweis,')]),  # soll: der Hinweis liegt verschlüsselt
]

HWB = [
  ('B01 Gruppenliste: „jetzt" bleibt der Stand des letzten Abrufs', GL,
   [('const jetzt = uhrzeitNach(liste.jetzt, (Date.now() - geladenUm) / 60000)', 'const jetzt = liste.jetzt')]),  # soll: Die Uhr 31 Minuten weiter
  ('B02 Gruppenliste: der Takt ruft die Liste ab', GL,
   [('setInterval(() => setTakt(n => n + 1), 20000)', 'setInterval(() => { setTakt(n => n + 1); void laden() }, 20000)')]),  # soll: Die Uhr 31 Minuten weiter | KEIN weiteres Mal abgerufen
  ('B03 Blatt: der Satz über den fehlenden Eintrag steht bei jedem Träger', GL,
   [('                {mitHeimweg && (\n                  <p className="text-[11px] font-semibold text-amber-900" data-kita="kein-heimweg">', '                {true && (\n                  <p className="text-[11px] font-semibold text-amber-900" data-kita="kein-heimweg">')]),  # soll: sagt NICHTS über einen fehlenden Heimweg
  ('B04 Blatt: „wird abgeholt" gilt als „geht allein"', GL,
   [("const gehtAllein = kind.heimweg?.art === 'allein'", 'const gehtAllein = !!kind.heimweg')]),  # soll: „Abgeholt" ist nicht „allein" | Cleos Blatt
  ('B05 Akte: Uhrzeit und Auswahl wieder in EINER Zeile (am Telefon abgeschnitten)', KH,
   [('<div className="flex flex-wrap items-center gap-2 sm:gap-3">', '<div className="flex items-center gap-2 sm:gap-3">'), ('className={`${FELD} w-full sm:w-auto sm:flex-1 min-w-0`}>', 'className={`${FELD} min-w-0 flex-1`}>')]),  # soll: In jeder Auswahl ist das gewählte Wort ganz zu lesen
  ('B06 Akte: der lange Platzhalter (am Telefon abgeschnitten)', KH,
   [('placeholder="Hinweis für die Gruppe (freiwillig)"', 'placeholder="Hinweis für die Gruppe (freiwillig) — z. B. „mit der großen Schwester“"')]),  # soll: Auch der Platzhalter
  ('B07 Akte: Uhrzeit und Art stehen auch ohne Haken da', KH,
   [('                    {e.an && (\n                      <>', '                    {true && (\n                      <>')]),  # soll: Noch ist nichts angehakt
  # §361: Bis dahin hieß B08 „der Abschnitt steht auch ohne Heimweg da" — seitdem SOLL er dastehen, nur ohne Liste.
  ('B08 Eltern: ohne Heimweg steht eine (leere) Liste statt des Satzes', EH,
   [('      {stand.heimweg.length > 0\n        ? <Wochenliste woche={stand.heimweg} marke="heimweg-gilt" />',
     '      {true\n        ? <Wochenliste woche={stand.heimweg} marke="heimweg-gilt" />')]),  # soll: Bei Max (kein Heimweg) steht keine Liste
  ('B09 Blatt: „Es ist erst …" steht immer da', GL,
   [('              {lage === \'spaeter\' && (\n                <span className="block font-semibold text-amber-900" data-kita="heimweg-zu-frueh">', '              {true && (\n                <span className="block font-semibold text-amber-900" data-kita="heimweg-zu-frueh">')]),  # soll: Bei ihr steht weder
  ('B10 Akte: immer Montag bis Freitag statt der Betreuungstage', KH,
   [('    ...(betreuungstage.length > 0 ? betreuungstage : [1, 2, 3, 4, 5]),', '    ...[1, 2, 3, 4, 5],')]),  # soll: mit GENAU ihren Betreuungstagen
  ('B11 Akte: der Satz zum Tag ohne Betreuung steht auch ohne Haken da', KH,
   [('{keinTag && e.an && (', '{keinTag && (')]),  # soll: Ohne den Haken ist der Satz weg
]

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'hw':  (['npx', 'vitest', 'run', 'src/lib/__tests__/kita-heimweg.test.ts'], HW, {}, 'modul'),
  'am':  (['node', '--env-file=.env', 'pruefungen/am-kita-heimweg.mjs'], AM, _SOFORT, 'lauf'),
  'hwb': (['node', '--env-file=.env', 'pruefungen/browser/kita-heimweg.mjs'], HWB, _SOFORT, 'lauf'),
}
