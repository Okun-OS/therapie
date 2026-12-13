# -*- coding: utf-8 -*-
r"""§382 Die Gegenproben zum Gruppengerät, Teil auf dem Server — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Tests oder Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen
Grund ist nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Zwei Runden:
  · `ggm` an den Regeln, Siegeln und Wächtern (`kita-gruppengeraet.test.ts`) — D001–D096
  · `au`  an der Schnittstelle (`au-kita-gruppengeraet.mjs`) — D101–D199; braucht den laufenden Server

DREI DINGE, DIE MAN BEIM LESEN WISSEN MUSS
  · Was doppelt gesichert ist, zeigt sich an der Schnittstelle erst, wenn BEIDE Sicherungen fehlen. Dafür stehen in
    `au` vier Gegenproben mit ZWEI Eingriffen (D145, D153, D171, D174 — der Hinweis steht an jeder); die einzelnen
    Eingriffe fallen jeweils an einem Wächter in `ggm` auf.
  · Gegenproben, die dem täglichen Lauf eine Bedingung beim Löschen nehmen, stehen in `LOESCHT_MEHR` und laufen nur
    gegen eine Wegwerf-Datenbank.
  · Ein Eintrag hat EINE Datei. Zwei Eingriffe in verschiedenen Dateien gehen damit nicht — wo es sie gebraucht
    hätte, steht der zweite Eingriff in derselben Datei nachgebaut (D145: der Weg ist im Zugang geöffnet statt in
    der Liste).

WAS HIER NICHT STEHT, UND WARUM
  · „Dasselbe Tablet" beim Entsperren (D072), das Verlängern gegen ein gleichzeitiges Sperren (D075) und das
    Koppeln eines ausgeschalteten Geräts (D068): An der Schnittstelle lässt sich der Augenblick nicht herstellen.
    Es gibt nur den Wächter am Quelltext.
  · Dass mit den Daten einer Beschäftigten ihre PIN geht und in ihrer Auskunft steht (D087, D088): nur Wächter.
  · Eine Seite für das Tablet gibt es noch nicht (§383) — nichts von dem, was ein Mensch sieht, ist hier geprüft.
"""

GR = 'src/lib/kita/geraet.ts'
GS = 'src/lib/kita/geraetesiegel.ts'
GD = 'src/lib/kita/geraetedaten.ts'
GZ = 'src/lib/kita/geraetezugang.ts'
ZG = 'src/lib/kita/zugang.ts'
KS = 'src/lib/kita/kinderschluessel.ts'
LK = 'src/lib/kita/loeschkonzept.ts'
KAT = 'src/lib/dsgvo-katalog.ts'
AUSK = 'src/lib/dsgvo-auskunft.ts'
LOE = 'src/lib/dsgvo-loeschung.ts'
KF = 'src/components/kita/KitaFristen.tsx'
R_STATUS = 'src/app/api/geraet/route.ts'
R_KOPPELN = 'src/app/api/geraet/koppeln/route.ts'
R_ENTSPERREN = 'src/app/api/geraet/entsperren/route.ts'
R_SPERREN = 'src/app/api/geraet/sperren/route.ts'
R_GERAETE = 'src/app/api/kita/geraete/route.ts'
R_GERAET = 'src/app/api/kita/geraete/[id]/route.ts'
R_CODE = 'src/app/api/kita/geraete/[id]/code/route.ts'
R_PIN = 'src/app/api/kita/pin/route.ts'
R_EINW = 'src/app/api/kita/gruppe/einwilligungen/route.ts'

# ── Bausteine, die in beiden Runden vorkommen ────────────────────────────────────────────────────────────────────
_ABZWEIG = r'''  if (req.headers.get(GERAET_KOPF) !== null) return geraetesitzung(req, rollen)

  const session = requireRole(req, rollen)
  if (session instanceof NextResponse) return session
'''
_ABZWEIG_DANACH = r'''  const session = requireRole(req, rollen)
  if (session instanceof NextResponse) return session
  if (req.headers.get(GERAET_KOPF) !== null) return geraetesitzung(req, rollen)
'''
_ABZWEIG_ZEILE = r'''  if (req.headers.get(GERAET_KOPF) !== null) return geraetesitzung(req, rollen)
'''
_WEG_DANN_OFFEN = r'''  if (!geraetewegOffen(req.method, req.nextUrl.pathname) || !rollen.includes('employee')) {
    return nein(403, GERAET_TEXT.wegZu, GERAET_CODES.wegZu)
  }
  if (!offenFuerAnfrage(req, geraet, jetzt)) return nein(423, GERAET_TEXT.gesperrt, GERAET_CODES.gesperrt)
'''
_OFFEN_DANN_WEG = r'''  if (!offenFuerAnfrage(req, geraet, jetzt)) return nein(423, GERAET_TEXT.gesperrt, GERAET_CODES.gesperrt)
  if (!geraetewegOffen(req.method, req.nextUrl.pathname) || !rollen.includes('employee')) {
    return nein(403, GERAET_TEXT.wegZu, GERAET_CODES.wegZu)
  }
'''
_KOPF_GERAET = r'''  if (req.headers.get(GERAET_KOPF) === null) {
    return nein(401, GERAET_TEXT.unbekannt, GERAET_CODES.unbekannt)
  }
'''
_SCHLUESSEL_GERAET = r'''  if (!kinderschluesselEingerichtet()) {
    return nein(503, 'Die Kita-Edition ist noch nicht fertig eingerichtet: Der Schlüssel für die '
      + 'Kinderdaten fehlt. Bitte bei OKUN melden.', 'KITA_SCHLUESSEL_FEHLT')
  }
'''
_EDITION_GERAET = r'''  if (!kunde?.kitaEdition) {
    return nein(403, 'Die Kita-Edition ist für dieses Unternehmen nicht freigeschaltet.', 'KEINE_KITA_EDITION')
  }
'''
# §359 Die Zeile hat sich geteilt: Still ist ein Aufruf, der es von sich sagt — oder einer auf einem stillen Weg.
_STILL = r'''  const still = req.headers.get(GERAET_KOPF) === GERAET_STILL || geraetewegStill(req.method, req.nextUrl.pathname)'''
_STILL_WEG = r'''  const still = geraetewegStill(req.method, req.nextUrl.pathname)'''
_ROLLE = r'''      role: 'employee', employeeId: person.id,
'''
_ROLLE_LEITUNG = r'''      role: 'admin', employeeId: person.id,
'''
_GRUPPE_DES_GERAETS = r'''      where: { id: k.geraet.unitId, type: 'gruppe', locationId: k.geraet.locationId },'''
_ERST_GERAET = r'''  const g = await requireGeraet(req)
  if (g instanceof NextResponse) return g

  const b = await req.json().catch(() => ({}))
'''
_ERST_RUMPF = r'''  const b = await req.json().catch(() => ({}))
  const g = await requireGeraet(req)
  if (g instanceof NextResponse) return g
'''
_KOPF_KOPPELN = r'''  if (req.headers.get(GERAET_KOPF) === null) {
    return NextResponse.json({ error: 'Bitte öffne die Seite für das Gruppengerät.' }, { status: 400 })
  }
'''
_BREMSE = r'''  if (await koppelbremse(req.headers)) {
'''
_FEHLVERSUCH = r'''    await koppelFehlversuch(req.headers)
'''
_EINLOESEN = r'''where: { codeHash: codeSiegel(code), codeBis: { gt: jetzt }, aktiv: true },'''
_CODE_WEG = r'''      codeHash: null, codeBis: null,
      geheimnisHash: geheimnisAbdruck(geheimnis)'''
_CODE_BLEIBT = r'''      geheimnisHash: geheimnisAbdruck(geheimnis)'''
_EIN_BEFEHL = r'''  const n = await prisma.kitaGeraet.updateMany({
    where: { codeHash: codeSiegel(code), codeBis: { gt: jetzt }, aktiv: true },
'''
_ZWEI_BEFEHLE = r'''  const da = await prisma.kitaGeraet.findFirst({
    where: { codeHash: codeSiegel(code), codeBis: { gt: jetzt }, aktiv: true }, select: { id: true },
  })
  const n = await prisma.kitaGeraet.updateMany({
    where: { id: da?.id ?? '' },
'''
_SPERRE_VORN = r'''    await pinSperre(db, employeeId)

    const person = await personAmGeraet(db, geraet, employeeId)
    const zeile = person ? await db.kitaPin.findUnique({ where: { employeeId } }) : null
'''
_SPERRE_HINTEN = r'''    const person = await personAmGeraet(db, geraet, employeeId)
    const zeile = person ? await db.kitaPin.findUnique({ where: { employeeId } }) : null
    await pinSperre(db, employeeId)
'''
_OHNE_SPERRE = r'''    const person = await personAmGeraet(db, geraet, employeeId)
    const zeile = person ? await db.kitaPin.findUnique({ where: { employeeId } }) : null
'''
_PAUSE = r'''    const pause = pinPause(zeile.gesperrtBis, jetzt)
    if (pause) return { art: 'pause', bis: pause }
'''
_OEFFNEN = r'''where: { id: geraet.id, aktiv: true, geheimnisHash: geraet.geheimnisHash },'''
_AUS_KEKS = r'''  return g && g.aktiv ? g : null
'''
_VERLAENGERN_WER = r'''      id: g.id, aktiv: true, entsperrtVon: g.entsperrtVon, entsperrtHash: g.entsperrtHash,
'''
_VERLAENGERN_FRIST = r'''      entsperrtBis: { gt: jetzt },
'''
_ZU = r'''const ZU = { entsperrtVon: null, entsperrtBis: null, entsperrtHash: null } as const'''
_AUS = r'''  aktiv: false, geheimnisHash: null, codeHash: null, codeBis: null, ...ZU,
'''
_FRISCH = r'''geheimnisHash: null, gekoppeltAm: null, ...ZU,'''
_GEKOPPELT = r'''gekoppeltAm: jetzt, ...ZU,'''
_PIN_GERAET_ZU = r'''  await db.kitaGeraet.updateMany({ where: { entsperrtVon: employeeId }, data: ZU })
'''
_SPERREN = r'''where: { id: geraetId }, data: ZU'''
_OFFEN_FUER = r'''  return geraetEntsperrt(g, jetzt) && !!g.entsperrtHash && !!marke && markenAbdruck(marke) === g.entsperrtHash
'''
_PERSON = r'''where: { id: employeeId, customerId: g.customerId, locationId: g.locationId, active: true },'''
_GLEICHE = r'''  if (/^([0-9])\1+$/.test(eingabe)) return { ok: false, fehler: PIN_TEXT.gleich }
'''
_ENTZUG = r'''  if (zahl >= PIN_ENTZUG_AB) return { art: 'entzogen' }
'''
_LETZTER_WEG = r'''  { methode: 'GET', pfad: '/api/kita/kinder/[id]/kontakte', wozu: 'nachsehen, wer abholen darf' },
'''
_WEG_EINW = r'''  { methode: 'GET', pfad: '/api/kita/gruppe/einwilligungen', wozu: 'nachsehen, wozu eingewilligt ist' },
'''
_SIEGEL_PERSON = r'''.update(`${employeeId}:${pin}`)'''
_PINS_LOESCHEN = r'''      where: { customerId, employeeId: { notIn: aktive } },
'''
_GERAETE_LOESCHEN = r'''      where: { customerId, aktiv: false, id: { notIn: imProtokoll } },
'''
_IM_PROTOKOLL = r'''    const imProtokoll = (await db.kitaZugriff.findMany({
      where: { customerId, geraetId: { not: null } }, select: { geraetId: true }, distinct: ['geraetId'],
    })).map(z => z.geraetId!)
'''
_SCHRITT_6 = r'''    // 6 ── Das Zugriffsprotokoll nach seiner eigenen, kurzen Frist.
'''
_OHNE_GRUPPE_AUS = r'''    await db.kitaGeraet.updateMany({
      where: { customerId, aktiv: true, unitId: { notIn: gruppenDieEsGibt } }, data: AUSGESCHALTET,
    })
'''
_PINS_ZAEHLEN = r'''    bericht.pinsGeloescht = (await db.kitaPin.deleteMany({
      where: { customerId, employeeId: { notIn: aktive } },
    })).count
'''
_GERAETE_ZAEHLEN = r'''    bericht.gruppengeraeteGeloescht = (await db.kitaGeraet.deleteMany({
      where: { customerId, aktiv: false, id: { notIn: imProtokoll } },
    })).count
'''
_GERAETE_NICHT_ZAEHLEN = r'''    await db.kitaGeraet.deleteMany({
      where: { customerId, aktiv: false, id: { notIn: imProtokoll } },
    })
'''
_TEAM = r'''['employee', 'admin', 'company']'''

# ── Runde `ggm`: Regeln, Siegel, Wächter ─────────────────────────────────────────────────────────────────────────
GGM = [
  # Der Code
  ('D001 Im Alphabet des Codes steht die 0', GR, [(r"export const CODE_ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'", r"export const CODE_ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456780'")]),  # soll: hat 32 verschiedene Zeichen
  ('D002 Ein Code wird nicht groß gelesen', GR, [(r"eingabe.toUpperCase().replace(/[\s-]/g, '')", r"eingabe.replace(/[\s-]/g, '')")]),  # soll: wird gelesen, wie er getippt wird
  ('D003 Die Länge eines Codes wird nicht geprüft', GR, [("  if (roh.length !== CODE_LAENGE) return null\n", "")]),  # soll: was kein Code sein kann
  ('D004 Zeichen außerhalb des Alphabets gehen durch', GR, [("if (CODE_ZEICHEN.indexOf(roh.charAt(i)) < 0) return null", "if (CODE_ZEICHEN.indexOf(roh.charAt(i)) < -1) return null")]),  # soll: was kein Code sein kann
  ('D005 Der Code wird ohne Strich gezeigt', GR, [("`${code.slice(0, 4)}-${code.slice(4)}`", "`${code.slice(0, 4)}${code.slice(4)}`")]),  # soll: steht für die Leitung in zwei Vierergruppen da
  ('D006 Ein erzeugter Code hat sieben Zeichen', GS, [("for (let i = 0; i < CODE_LAENGE; i++) code +=", "for (let i = 1; i < CODE_LAENGE; i++) code +=")]),  # soll: ein erzeugter Code hat die Länge
  ('D007 Der Code gilt eine Stunde', GR, [("export const CODE_MINUTEN = 15", "export const CODE_MINUTEN = 60")]),  # soll: gilt eine Viertelstunde
  # Was als PIN taugt
  ('D008 Sechs Ziffern sind schon zu lang', GR, [("export const PIN_MAX = 6", "export const PIN_MAX = 5")]),  # soll: vier bis sechs Ziffern gehen durch
  ('D009 Drei Ziffern reichen als PIN', GR, [("export const PIN_MIN = 4", "export const PIN_MIN = 3")]),  # soll: zu kurz und zu lang nicht
  ('D010 Sieben Ziffern gehen durch', GR, [("eingabe.length > PIN_MAX)", "eingabe.length > PIN_MAX + 1)")]),  # soll: zu kurz und zu lang nicht
  ('D011 Buchstaben gehen als PIN durch', GR, [("!/^[0-9]+$/.test(eingabe)) return { ok: false, fehler: PIN_TEXT.ziffern }", "!/^[0-9a-z ]+$/.test(eingabe)) return { ok: false, fehler: PIN_TEXT.ziffern }")]),  # soll: nur Ziffern
  ('D012 Lauter gleiche Ziffern gehen durch', GR, [(_GLEICHE, "")]),  # soll: lauter gleiche Ziffern nicht
  ('D013 Die Reihe abwärts geht durch', GR, [("  return auf || ab\n", "  return auf\n")]),  # soll: die Reihe nicht
  ('D014 Fast eine Reihe gilt als Reihe', GR, [("    if (schritt !== 1) auf = false\n", "    if (schritt !== 1 && i < pin.length - 1) auf = false\n")]),  # soll: fast eine Reihe ist keine
  # Falsche Versuche
  ('D015 Erst der sechste Versuch zählt als Grenze', GR, [("export const PIN_VERSUCHE = 5", "export const PIN_VERSUCHE = 6")]),  # soll: die ersten vier
  ('D016 Der fünfte falsche Versuch ruht nicht', GR, [("  if (zahl % PIN_VERSUCHE === 0) {", "  if (zahl % PIN_VERSUCHE === 0 && zahl > PIN_VERSUCHE) {")]),  # soll: der fünfte: Die PIN ruht
  ('D017 Die Pause dauert eine Minute', GR, [("export const PIN_PAUSE_MINUTEN = 15", "export const PIN_PAUSE_MINUTEN = 1")]),  # soll: der fünfte: Die PIN ruht eine Viertelstunde
  ('D018 Nach der Pause beginnt die Zählung von vorn', GR, [("  const zahl = Math.max(0, Math.floor(bisher)) + 1\n", "  const zahl = (Math.max(0, Math.floor(bisher)) % PIN_VERSUCHE) + 1\n")]),  # soll: nach der Pause geht es mit SECHS weiter
  ('D019 Auch der fünfzehnte ruht nur', GR, [(_ENTZUG, "")]),  # soll: der fünfzehnte in Folge
  ('D020 Eine Pause gilt noch im Augenblick ihres Endes', GR, [("gesperrtBis && gesperrtBis.getTime() > jetzt.getTime()", "gesperrtBis && gesperrtBis.getTime() >= jetzt.getTime()")]),  # soll: eine Pause gilt bis zu ihrem Ende
  # Entsperrt — und für wen
  ('D021 Entsperrt bleibt eine Stunde', GR, [("export const ENTSPERRT_MINUTEN = 5", "export const ENTSPERRT_MINUTEN = 60")]),  # soll: fünf Minuten nach der letzten Berührung
  ('D022 Entsperrt ist auch, was in diesem Augenblick abläuft', GR, [("!!g.entsperrtBis && g.entsperrtBis.getTime() > jetzt.getTime()", "!!g.entsperrtBis && g.entsperrtBis.getTime() >= jetzt.getTime()")]),  # soll: entsperrt ist, wer entsperrt hat UND noch nicht abgelaufen ist
  ('D023 Entsperrt ist auch ein Gerät, an dem niemand steht', GR, [("  return !!g.entsperrtVon && !!g.entsperrtBis &&", "  return !!g.entsperrtBis &&")]),  # soll: entsperrt ist, wer entsperrt hat UND noch nicht abgelaufen ist
  ('D024 Die Marke wird mit dem Abdruck verglichen, ohne selbst einer zu sein', GD, [("markenAbdruck(marke) === g.entsperrtHash", "marke === g.entsperrtHash")]),  # soll: offen ist das Gerät nur für den Browser mit der Marke
  ('D025 Jede Marke öffnet', GD, [(" && !!marke && markenAbdruck(marke) === g.entsperrtHash\n", " && !!marke\n")]),  # soll: derselbe Gerätekeks ohne Marke, mit einer fremden oder einer alten
  ('D026 Der Gerätekeks allein öffnet', GD, [(_OFFEN_FUER, "  return geraetEntsperrt(g, jetzt) && !!g.entsperrtHash\n")]),  # soll: derselbe Gerätekeks ohne Marke, mit einer fremden oder einer alten
  ('D027 Die richtige Marke hält ein abgelaufenes Gerät offen', GD, [("  return geraetEntsperrt(g, jetzt) && !!g.entsperrtHash && ", "  return !!g.entsperrtHash && ")]),  # soll: die richtige Marke hilft nicht über das Ablaufen hinweg
  ('D028 Beide Kekse heißen gleich', GR, [("export const GERAET_OFFEN_KEKS = 'okun_geraet_offen'", "export const GERAET_OFFEN_KEKS = 'okun_geraet'")]),  # soll: die beiden Kekse heißen verschieden
  # Die sieben Wege
  ('D029 Ein achter Weg: die Übersicht der Leitung', GR, [(_LETZTER_WEG, _LETZTER_WEG + "  { methode: 'GET', pfad: '/api/kita/uebersicht', wozu: 'die Übersicht öffnen' },\n")]),  # soll: es sind genau sieben
  ('D030 Ein Weg fehlt: die Einwilligungen', GR, [(_WEG_EINW, "")]),  # soll: es sind genau sieben
  ('D031 Ein Schrägstrich am Ende schließt den Weg', GR, [(r"pfad.replace(/\/+$/, '').split('/')", r"pfad.split('/')")]),  # soll: jeder davon ist offen
  ('D032 Eine klein geschriebene Methode schließt den Weg', GR, [("  const m = methode.toUpperCase()\n", "  const m = methode\n")]),  # soll: jeder davon ist offen
  ('D033 Die Methode wird nicht verglichen', GR, [("    if (weg.methode !== m) return false\n", "")]),  # soll: dieselbe Adresse mit einer anderen Methode ist zu
  ('D034 Tiefer liegende Adressen gehen durch', GR, [("    if (muster.length !== teile.length) return false\n", "    if (muster.length > teile.length) return false\n")]),  # soll: was nur so ähnlich heißt oder tiefer liegt
  ('D035 Ein leeres Stück zählt als Kennung', GR, [("(stueck === '[id]' ? teile[i].length > 0 : stueck === teile[i])", "(stueck === '[id]' ? true : stueck === teile[i])")]),  # soll: was nur so ähnlich heißt oder tiefer liegt
  ('D036 Die Korrektur eines Eintrags wird wie das Eintragen gelesen', GR, [(r"  const teile = pfad.replace(/\/+$/, '').split('/')" + "\n", r"  const teile = pfad.replace(/\/aufenthalt\/[^/]+$/, '/aufenthalt').replace(/\/+$/, '').split('/')" + "\n")]),  # soll: die Korrektur eines Eintrags bleibt der Leitung
  ('D037 Ein Weg des Geräts verlangt die Leitung', R_EINW, [("const k = await requireKita(req, KITA_TEAM)", "const k = await requireKita(req, KITA_LEITUNG)")]),  # soll: zu jedem Weg gibt es die Schnittstelle
  # Der gesperrte Bildschirm
  ('D038 Auf dem gesperrten Bildschirm steht der volle Nachname', GR, [("`${teile[0]} ${teile[teile.length - 1].charAt(0).toUpperCase()}.`", "`${teile[0]} ${teile[teile.length - 1]}`")]),  # soll: der Vorname und ein Buchstabe
  ('D039 Gleiche Abkürzungen bleiben stehen', GR, [("anzeige: zahl[kurz] > 1 ? p.name.trim() : kurz", "anzeige: kurz")]),  # soll: wo zwei gleich abgekürzt würden
  # Die Siegel
  ('D040 Ein Geheimnis hat nur 64 Bit', GS, [("randomBytes(32).toString('base64url')", "randomBytes(8).toString('base64url')")]),  # soll: ein Geheimnis ist 256 Bit lang
  ('D041 Jede PIN stimmt', GS, [("  return a.length === b.length && timingSafeEqual(a, b)\n", "  return a.length === b.length\n")]),  # soll: die richtige PIN stimmt, jede andere nicht
  ('D042 Das Siegel der PIN hängt nicht an der Person', GS, [(_SIEGEL_PERSON, ".update(pin)")]),  # soll: dieselbe PIN bei einer anderen Person
  ('D043 Ein kaputtes Siegel wirft', GS, [("  return a.length === b.length && timingSafeEqual(a, b)\n", "  return timingSafeEqual(a, b)\n")]),  # soll: ein kaputtes Siegel in der Datenbank
  ('D044 Das Siegel der PIN ist ein Abdruck ohne Schlüssel', GS, [("createHmac('sha256', kitaSiegelschluessel('geraete-pin')).update(", "createHash('sha256').update(")]),  # soll: das Siegel hängt am Schlüssel des Servers
  ('D045 Das Siegel des Codes ist ein Abdruck ohne Schlüssel', GS, [("createHmac('sha256', kitaSiegelschluessel('geraete-code')).update(code)", "createHash('sha256').update(code)")]),  # soll: das Siegel hängt am Schlüssel des Servers
  ('D046 Der Abdruck des Geräts hängt am Schlüssel', GS, [("createHash('sha256').update(`geraet:${geheimnis}`).digest('hex')", "createHmac('sha256', kitaSiegelschluessel('geraet')).update(`geraet:${geheimnis}`).digest('hex')")]),  # soll: der Abdruck des Geräts hängt NICHT am Schlüssel
  ('D047 PIN und Code haben denselben Zweck im Siegel', GS, [("kitaSiegelschluessel('geraete-pin')", "kitaSiegelschluessel('geraete-code')")]),  # soll: jedes Siegel hat seinen eigenen Zweck
  ('D048 Marke und Geheimnis haben denselben Abdruck', GS, [("update(`entsperrt:${marke}`)", "update(`geraet:${marke}`)")]),  # soll: jedes Siegel hat seinen eigenen Zweck
  ('D049 Der Siegelschlüssel hängt nicht am Zweck', KS, [("update(`siegel:${zweck}`)", "update('siegel')")]),  # soll: jedes Siegel hat seinen eigenen Zweck
  # Wächter: der Zugang eines Geräts
  ('D050 In requireKita steht der Abzweig zum Gerät NACH der Sitzung eines Menschen', ZG, [(_ABZWEIG, _ABZWEIG_DANACH)]),  # soll: steht der Abzweig zum Gerät VOR der Sitzung eines Menschen
  ('D051 geraetesitzung prüft den Weg erst nach dem Entsperren', GZ, [(_WEG_DANN_OFFEN, _OFFEN_DANN_WEG)]),  # soll: prüft in dieser Reihenfolge: Gerät, Weg, entsperrt, Person, verlängern
  ('D052 requireGeraet verlangt den Kopf nicht', GZ, [(_KOPF_GERAET, "")]),  # soll: prüft in dieser Reihenfolge: Kopf, Keks, Edition, Schlüssel
  ('D053 requireGeraet fragt nicht nach dem Schlüssel', GZ, [(_SCHLUESSEL_GERAET, "")]),  # soll: prüft in dieser Reihenfolge: Kopf, Keks, Edition, Schlüssel
  ('D054 Die Sitzung eines Geräts trägt die Rolle der Leitung', GZ, [(_ROLLE, _ROLLE_LEITUNG)]),  # soll: die Sitzung eines Geräts ist immer eine Fachkraft
  ('D055 Die Sitzung eines Geräts gilt als Träger', GZ, [("    traeger: false,\n", "    traeger: true,\n")]),  # soll: die Sitzung eines Geräts ist immer eine Fachkraft
  ('D056 Ein Weg der Leitung ginge auf, stünde er auf der Liste', GZ, [(" || !rollen.includes('employee')) {", ") {")]),  # soll: die Sitzung eines Geräts ist immer eine Fachkraft
  ('D057 Ein stiller Aufruf verlängert', GZ, [(_STILL, _STILL_WEG)]),  # soll: ein Aufruf, den niemand ausgelöst hat, verlängert nicht
  ('D058 In gruppenzugang gilt der Abzweig des Geräts nicht für Fachkräfte', ZG, [("  if (k.geraet) {\n", "  if (k.geraet && k.session.role !== 'employee') {\n")]),  # soll: entscheidet das Gerät die Gruppe, BEVOR der Dienstplan gefragt wird
  ('D059 Die Gruppe des Geräts wird ohne das Haus gesucht', ZG, [(_GRUPPE_DES_GERAETS, "      where: { id: k.geraet.unitId, type: 'gruppe' },")]),  # soll: entscheidet das Gerät die Gruppe, BEVOR der Dienstplan gefragt wird
  ('D060 Im Protokoll steht das Gerät nicht', ZG, [("        geraetId: k.geraet?.id ?? null,\n", "        geraetId: null,\n")]),  # soll: im Protokoll steht, an welchem Gerät
  ('D061 Das Entsperren liest die Anfrage, bevor es das Gerät kennt', R_ENTSPERREN, [(_ERST_GERAET, _ERST_RUMPF)]),  # soll: fragen als Erstes, welches Gerät es ist
  ('D062 Das Sperren liest die Sitzung eines Menschen', R_SPERREN, [("  await sperren(g.geraet.id)\n", "  if (!(requireRole(req, ['admin']) instanceof NextResponse)) await sperren(g.geraet.id)\n")]),  # soll: liest die Sitzung eines Menschen
  ('D063 Das Koppeln verlangt den Kopf der Geräteseite nicht', R_KOPPELN, [(_KOPF_KOPPELN, "")]),  # soll: das Koppeln verlangt den Kopf der Geräteseite
  ('D064 Das Koppeln fragt die Bremse nicht', R_KOPPELN, [(_BREMSE, "  if (false) {\n")]),  # soll: das Koppeln verlangt den Kopf der Geräteseite
  ('D065 Ein falscher Code wird nicht gezählt', R_KOPPELN, [(_FEHLVERSUCH, "")]),  # soll: das Koppeln verlangt den Kopf der Geräteseite
  ('D066 Der Code wird ohne die Frist eingelöst', GD, [(_EINLOESEN, "where: { codeHash: codeSiegel(code), aktiv: true },")]),  # soll: der Code wird in EINEM Befehl eingelöst
  ('D067 Beim Koppeln bleibt der Code stehen', GD, [(_CODE_WEG, _CODE_BLEIBT)]),  # soll: der Code wird in EINEM Befehl eingelöst
  ('D068 Ein ausgeschaltetes Gerät lässt sich koppeln', GD, [("codeBis: { gt: jetzt }, aktiv: true },", "codeBis: { gt: jetzt } },")]),  # soll: der Code wird in EINEM Befehl eingelöst
  ('D069 Der Code wird in zwei Befehlen eingelöst: erst suchen, dann schreiben', GD, [(_EIN_BEFEHL, _ZWEI_BEFEHLE)]),  # soll: der Code wird in EINEM Befehl eingelöst
  ('D070 Beim Entsperren wird gelesen, bevor die Sperre steht', GD, [(_SPERRE_VORN, _SPERRE_HINTEN)]),  # soll: beim Entsperren steht die Sperre je Person vor allem, was gelesen wird
  ('D071 Die Pause wird beim Entsperren nicht gefragt', GD, [(_PAUSE, "")]),  # soll: beim Entsperren steht die Sperre je Person vor allem, was gelesen wird
  ('D072 Geöffnet wird auch, wenn inzwischen ein anderes Tablet am Gerät hängt', GD, [(_OEFFNEN, "where: { id: geraet.id, aktiv: true },")]),  # soll: geöffnet wird das Gerät nur, wenn es in dem Augenblick noch eingeschaltet ist
  ('D073 Geöffnet wird auch ein ausgeschaltetes Gerät', GD, [(_OEFFNEN, "where: { id: geraet.id, geheimnisHash: geraet.geheimnisHash },")]),  # soll: geöffnet wird das Gerät nur, wenn es in dem Augenblick noch eingeschaltet ist
  ('D074 Ein ausgeschaltetes Gerät weist sich weiter aus, solange sein Abdruck steht', GD, [(_AUS_KEKS, "  return g\n")]),  # soll: ein ausgeschaltetes Gerät weist sich nicht mehr aus
  ('D075 Verlängert wird auch, was inzwischen jemand anders entsperrt hat', GD, [(_VERLAENGERN_WER, "      id: g.id, aktiv: true,\n")]),  # soll: verlängert wird nur, was jetzt noch von derselben Person
  ('D076 Verlängert wird auch, was abgelaufen ist', GD, [(_VERLAENGERN_FRIST, "")]),  # soll: verlängert wird nur, was jetzt noch von derselben Person
  ('D077 Was die Leitung sieht, hat ein Feld für den Abdruck', GD, [("  entsperrt: boolean\n}", "  entsperrt: boolean\n  geheimnisHash: string | null\n}")]),  # soll: was die Leitung von einem Gerät sieht
  ('D078 Beim Schließen bleibt die Marke stehen', GD, [(_ZU, "const ZU = { entsperrtVon: null, entsperrtBis: null } as const")]),  # soll: Jedes Mal ist das Gerät danach ZU
  ('D079 Ausgeschaltet bleibt das Gerät entsperrt', GD, [(_AUS, "  aktiv: false, geheimnisHash: null, codeHash: null, codeBis: null,\n")]),  # soll: Jedes Mal ist das Gerät danach ZU
  ('D080 Ein neuer Code lässt das Gerät entsperrt', GD, [(_FRISCH, "geheimnisHash: null, gekoppeltAm: null,")]),  # soll: Jedes Mal ist das Gerät danach ZU
  ('D081 Beim Koppeln bleibt das Gerät entsperrt', GD, [(_GEKOPPELT, "gekoppeltAm: jetzt,")]),  # soll: Jedes Mal ist das Gerät danach ZU
  ('D082 Mit der PIN geht das offene Gerät nicht zu', GD, [(_PIN_GERAET_ZU, "")]),  # soll: Jedes Mal ist das Gerät danach ZU
  ('D083 Das Sperren nimmt nur die Frist weg', GD, [(_SPERREN, "where: { id: geraetId }, data: { entsperrtBis: null }")]),  # soll: Jedes Mal ist das Gerät danach ZU
  # Wächter: Löschen und Auskunft
  ('D084 Die PIN steht im Katalog ohne das Kennzeichen der Edition', KAT, [("    modelle: ['KitaPin'],\n    behandlung: 'loeschen',\n    fristJahre: 0,\n    edition: 'kita',\n", "    modelle: ['KitaPin'],\n    behandlung: 'loeschen',\n    fristJahre: 0,\n")]),  # soll: die PIN ist eine Datenart der BESCHÄFTIGTEN
  ('D085 Die PIN wird aufbewahrt statt gelöscht', KAT, [("    modelle: ['KitaPin'],\n    behandlung: 'loeschen',", "    modelle: ['KitaPin'],\n    behandlung: 'aufbewahren',")]),  # soll: die PIN ist eine Datenart der BESCHÄFTIGTEN
  ('D086 Datenarten der Edition stehen auch ohne Edition im Katalog', KAT, [("DATENARTEN.filter(d => !d.edition || (d.edition === 'kita' && editionen.kita))", "DATENARTEN.filter(d => !d.edition || d.edition === 'kita')")]),  # soll: ohne Edition steht sie nicht in Auskunft und Verzeichnis
  ('D087 Die Auskunft liest das Siegel mit', AUSK, [("  KitaPin: id => prisma.kitaPin.findMany({ where: { employeeId: id }, select: { gesetztAm: true } }),", "  KitaPin: id => prisma.kitaPin.findMany({ where: { employeeId: id }, select: { gesetztAm: true, pinHash: true } }),")]),  # soll: die Auskunft nennt, seit wann es eine PIN gibt
  ('D088 Mit den Daten einer Beschäftigten bleibt das Gerät offen', LOE, [("    loeschen: (db, k) => pinEntfernen(db, k.employeeId),", "    loeschen: (db, k) => db.kitaPin.deleteMany({ where: { employeeId: k.employeeId } }).then(n => n.count),")]),  # soll: mit den Daten einer Beschäftigten geht ihre PIN
  ('D089 Mit den Kinderdaten eines Trägers bleiben die PINs stehen', LK, [("    entfernt.KitaPin = (await db.kitaPin.deleteMany({ where: { customerId } })).count\n", "")]),  # soll: mit den Kinderdaten eines Trägers gehen seine Geräte und die PINs
  ('D090 Mit den Kinderdaten eines Trägers bleiben die Geräte stehen', LK, [("    entfernt.KitaGeraet = (await db.kitaGeraet.deleteMany({ where: { customerId } })).count\n", "")]),  # soll: mit den Kinderdaten eines Trägers gehen seine Geräte und die PINs
  ('D091 Der Tageslauf löscht die PINs ALLER', LK, [(_PINS_LOESCHEN, "      where: { customerId },\n")]),  # soll: der Tageslauf löscht PINs ohne aktive Person
  ('D092 Der Tageslauf löscht auch Geräte, die das Protokoll noch nennt', LK, [(_GERAETE_LOESCHEN, "      where: { customerId, aktiv: false },\n")]),  # soll: der Tageslauf löscht PINs ohne aktive Person
  ('D093 Der Tageslauf fragt nach den Geräten, bevor er das Protokoll kürzt', LK, [(_IM_PROTOKOLL, ""), (_SCHRITT_6, _IM_PROTOKOLL + _SCHRITT_6)]),  # soll: der Tageslauf löscht PINs ohne aktive Person
  ('D094 Die Leitung liest die Zahl der gelöschten PINs nicht', KF, [("pinsGeloescht: 'PINs für das Gruppengerät gelöscht, hinter denen niemand mehr im Haus arbeitet',", "")]),  # soll: die Leitung liest beide Zahlen im Bericht des Laufs
  ('D095 Die Leitung liest die Zahl der entfernten Geräte nicht', KF, [("gruppengeraeteGeloescht: 'Ausgeschaltete Gruppengeräte entfernt, die kein Protokolleintrag mehr nennt',", "")]),  # soll: die Leitung liest beide Zahlen im Bericht des Laufs
  ('D096 Das Sperren fragt nicht als Erstes, welches Gerät es ist', R_SPERREN, [("export async function POST(req: NextRequest) {\n  const g = await requireGeraet(req)\n", "export async function POST(req: NextRequest) {\n  const jetzt = Date.now()\n  const g = await requireGeraet(req)\n")]),  # soll: fragen als Erstes, welches Gerät es ist
]

# ── Runde `au`: an der Schnittstelle ─────────────────────────────────────────────────────────────────────────────
AU = [
  # 0/1 Anlegen
  ('D101 Ein falscher Code wird nicht gezählt', R_KOPPELN, [(_FEHLVERSUCH, "")]),  # soll: steht als Fehlversuch dieser Verbindung da
  ('D102 Eine Fachkraft darf ein Gerät anlegen', R_GERAETE, [("export async function POST(req: NextRequest) {\n  const k = await requireKita(req, KITA_LEITUNG)", "export async function POST(req: NextRequest) {\n  const k = await requireKita(req, " + _TEAM + ")")]),  # soll: Eine Fachkraft kann kein Gerät anlegen (403)
  ('D103 Die Gruppe wird beim Anlegen in allen Häusern gesucht', GD, [("where: { id: eingabe.unitId, type: 'gruppe', locationId: { in: wer.standortIds } },", "where: { id: eingabe.unitId, type: 'gruppe' },")]),  # soll: Die Leitung des Nachbarhauses kann für diese Gruppe keines anlegen (404)
  ('D104 Ein Gerät braucht keinen Namen', GD, [("  if (bezeichnung.length < 2) {", "  if (bezeichnung.length < 0) {")]),  # soll: Ohne Namen geht es nicht (400)
  ('D105 Der Name darf ein Zeichen länger sein', GD, [("  if (bezeichnung.length > BEZEICHNUNG_MAX) {", "  if (bezeichnung.length > BEZEICHNUNG_MAX + 1) {")]),  # soll: Ein Name mit 61 Zeichen ist zu lang (400)
  ('D106 Der Name wird nicht aufgeräumt', GD, [(r"? eingabe.bezeichnung.trim().replace(/\s+/g, ' ') : ''", r"? eingabe.bezeichnung : ''")]),  # soll: der Name kommt aufgeräumt zurück
  ('D107 Der Code steht offen in der Datenbank', GD, [("      codeHash: codeSiegel(code),\n      codeBis: new Date(", "      codeHash: code,\n      codeBis: new Date(")]),  # soll: In der Datenbank steht ein Siegel des Codes
  ('D108 Was die Leitung sieht, enthält den Abdruck', GD, [("    entsperrt: geraetEntsperrt(g, jetzt),\n  }\n}", "    entsperrt: geraetEntsperrt(g, jetzt),\n    geheimnisHash: g.geheimnisHash,\n  } as Geraetesicht\n}")]),  # soll: Was die Leitung sieht, hat genau diese Felder
  ('D109 Die Liste der Geräte gilt für den ganzen Träger', GD, [("where: { customerId, locationId: { in: standortIds }, aktiv: true },", "where: { customerId, aktiv: true },")]),  # soll: Die Leitung des Nachbarhauses sieht es nicht
  ('D110 Eine Fachkraft bekommt die Liste der Geräte', R_GERAETE, [("export async function GET(req: NextRequest) {\n  const k = await requireKita(req, KITA_LEITUNG)", "export async function GET(req: NextRequest) {\n  const k = await requireKita(req, " + _TEAM + ")")]),  # soll: Eine Fachkraft bekommt die Liste nicht (403)
  ('D111 Im Protokoll des Anlegens steht der Code', R_GERAETE, [("details: { unitId: e.geraet.unitId, locationId: e.geraet.locationId },", "details: { unitId: e.geraet.unitId, locationId: e.geraet.locationId, code: e.code },")]),  # soll: Das Anlegen steht im Protokoll
  # 2 Koppeln
  ('D112 Das Koppeln verlangt den Kopf der Geräteseite nicht', R_KOPPELN, [(_KOPF_KOPPELN, "")]),  # soll: Ohne den Kopf der Geräteseite wird nicht gekoppelt (400)
  ('D113 Der Keks des Geräts ist für Skripte lesbar', GZ, [("  httpOnly: true,\n", "  httpOnly: false,\n")]),  # soll: Der Keks ist für Skripte unsichtbar
  ('D114 Das Geheimnis steht in der Antwort', R_KOPPELN, [("  const res = NextResponse.json({ ok: true })\n  geraetekeksSetzen(res, gekoppelt.geheimnis)", "  const res = NextResponse.json({ ok: true, geheimnis: gekoppelt.geheimnis })\n  geraetekeksSetzen(res, gekoppelt.geheimnis)")]),  # soll: In der Antwort steht das Geheimnis nicht
  ('D115 Das Geheimnis steht offen in der Datenbank', GD, [("geheimnisHash: geheimnisAbdruck(geheimnis), gekoppeltAm: jetzt", "geheimnisHash: geheimnis, gekoppeltAm: jetzt")]),  # soll: nicht das Geheimnis
  ('D116 Beim Koppeln bleibt der Code stehen', GD, [(_CODE_WEG, _CODE_BLEIBT)]),  # soll: der Code ist weg
  ('D117 Der Code wird ohne die Frist eingelöst', GD, [(_EINLOESEN, "where: { codeHash: codeSiegel(code), aktiv: true },")]),  # soll: Ein Code, dessen Frist seit einer Sekunde um ist
  ('D118 Der Code wird in zwei Befehlen eingelöst: erst suchen, dann schreiben', GD, [(_EIN_BEFEHL, _ZWEI_BEFEHLE)]),  # soll: Zwei Tablets lösen denselben Code gleichzeitig ein
  # 3 Das gesperrte Gerät
  ('D119 Über sich selbst sagt das Gerät mehr: eine Zahl von Kindern', R_STATUS, [("    pin: { min: PIN_MIN, max: PIN_MAX },\n", "    pin: { min: PIN_MIN, max: PIN_MAX },\n    kinder: 0,\n")]),  # soll: Mehr steht nicht drin
  ('D120 requireGeraet verlangt den Kopf nicht', GZ, [(_KOPF_GERAET, "")]),  # soll: Derselbe Keks OHNE den Kopf der Geräteseite
  ('D121 In requireKita steht der Abzweig zum Gerät NACH der Sitzung eines Menschen', ZG, [(_ABZWEIG, _ABZWEIG_DANACH)]),  # soll: Die Liste der Gruppe: gesperrt (423 GERAET_GESPERRT)
  ('D122 geraetesitzung prüft den Weg erst nach dem Entsperren', GZ, [(_WEG_DANN_OFFEN, _OFFEN_DANN_WEG)]),  # soll: Ein Weg, der nicht auf der Liste steht: zu (403 GERAET_WEG_ZU)
  ('D123 Liegt die Anmeldung eines Menschen daneben, zählt sie statt des Geräts', ZG, [(_ABZWEIG_ZEILE, "  if (req.headers.get(GERAET_KOPF) !== null && !req.cookies.get('okun_session')) return geraetesitzung(req, rollen)\n")]),  # soll: zählt mit dem Kopf nur das Gerät
  ('D124 Ohne Keks des Geräts zählt die Anmeldung eines Menschen', ZG, [(_ABZWEIG_ZEILE, "  if (req.headers.get(GERAET_KOPF) !== null && req.cookies.get('okun_geraet')) return geraetesitzung(req, rollen)\n")]),  # soll: kein zweiter Versuch mit der Sitzung
  # 4 Die PIN
  ('D125 Lauter gleiche Ziffern gehen als PIN durch', GR, [(_GLEICHE, "")]),  # soll: wird nicht angenommen
  ('D126 Die PIN steht offen in der Datenbank', GD, [("  const pinHash = pinSiegel(employeeId, pin)\n", "  const pinHash = pin\n")]),  # soll: In der Datenbank steht ein Siegel — 64 Zeichen, nicht die PIN
  ('D127 Im Protokoll steht die PIN', R_PIN, [("action: 'update', entityType: 'KitaPin', entityId: k.session.employeeId, customerId: k.customerId,\n", "action: 'update', entityType: 'KitaPin', entityId: k.session.employeeId, customerId: k.customerId,\n    details: { pin: p.pin },\n")]),  # soll: nicht welche
  ('D128 Das Siegel der PIN hängt nicht an der Person', GS, [(_SIEGEL_PERSON, ".update(pin)")]),  # soll: Die Kollegin wählt dieselbe PIN
  # 5 Wer auf dem gesperrten Bildschirm steht
  ('D129 Auf dem gesperrten Bildschirm stehen die PINs des ganzen Trägers', GD, [("{ in: pins.map(p => p.employeeId) }, customerId: g.customerId, locationId: g.locationId, active: true },", "{ in: pins.map(p => p.employeeId) }, customerId: g.customerId, active: true },")]),  # soll: nicht die Kollegin aus dem Nachbarhaus
  ('D130 Auf dem gesperrten Bildschirm stehen die vollen Namen', GD, [("  return sperrnamen(leute).map(p => ({ id: p.id, name: p.anzeige }))\n", "  return leute.map(p => ({ id: p.id, name: p.name }))\n")]),  # soll: Da stehen die beiden aus diesem Haus
  ('D131 Die Leitung sieht die PINs aller Häuser', GD, [("customerId, locationId: { in: standortIds } },\n    select: { id: true, name: true, locationId: true },", "customerId },\n    select: { id: true, name: true, locationId: true },")]),  # soll: Die Leitung sieht, wer in ihrem Haus eine PIN hat
  # 6 Entsperren
  ('D132 Was keine PIN sein kann, wird als Versuch gezählt', R_ENTSPERREN, [("  if (typeof b?.employeeId !== 'string' || !/^[0-9]+$/.test(pin) || pin.length < PIN_MIN || pin.length > PIN_MAX) {", "  if (typeof b?.employeeId !== 'string') {")]),  # soll: Was keine PIN sein kann, kostet keinen Versuch
  ('D133 Am Gerät entsperrt auch, wer in einem anderen Haus arbeitet', GD, [(_PERSON, "where: { id: employeeId, customerId: g.customerId, active: true },")]),  # soll: Die Kollegin aus dem Nachbarhaus mit IHRER richtigen PIN
  ('D134 Am Gerät entsperrt auch, wer nicht mehr im Haus arbeitet', GD, [(_PERSON, "where: { id: employeeId, customerId: g.customerId, locationId: g.locationId },")]),  # soll: Die Ausgeschiedene mit ihrer richtigen PIN: 403
  ('D135 Ein falscher Versuch wird nicht gezählt', GD, [("data: { fehlversuche: danach.fehlversuche, gesperrtBis:", "data: { fehlversuche: zeile.fehlversuche, gesperrtBis:")]),  # soll: Gezählt ist: eins
  ('D136 Nach dem Entsperren steht der volle Name da', R_ENTSPERREN, [("ok: true, name: sperrname(e.name),", "ok: true, name: e.name,")]),  # soll: abgekürzter Name
  ('D137 Die Fachkraft erfährt nichts von falschen Versuchen unter ihrem Namen', GD, [("marke, fehlversucheZuvor: zeile.fehlversuche }", "marke, fehlversucheZuvor: 0 }")]),  # soll: einmal falsch getippt wurde
  ('D138 Beim Entsperren wird der Keks des Geräts nicht erneuert', R_ENTSPERREN, [("    geraetekeksSetzen(res, req.cookies.get(GERAET_KEKS)!.value)\n", "")]),  # soll: Der Keks des Geräts wird dabei erneuert
  ('D139 Die Marke steht offen an der Zeile', GD, [("entsperrtHash: markenAbdruck(marke), zuletztAm: jetzt },", "entsperrtHash: marke, zuletztAm: jetzt },")]),  # soll: von der Marke nur der Abdruck
  ('D140 Das Gerät nennt den vollen Namen dessen, der entsperrt hat', R_STATUS, [("    entsperrtVon: wer ? sperrname(wer.name) : null,", "    entsperrtVon: wer ? wer.name : null,")]),  # soll: Das Gerät sagt jetzt: entsperrt von Greta F.
  # 6b Die sieben Wege
  ('D141 In gruppenzugang gilt der Abzweig des Geräts nicht für Fachkräfte', ZG, [("  if (k.geraet) {\n", "  if (k.geraet && k.session.role !== 'employee') {\n")]),  # soll: Am Gerät geht die Liste auf (200)
  ('D142 Im Protokoll steht das Gerät nicht', ZG, [("        geraetId: k.geraet?.id ?? null,\n", "        geraetId: null,\n")]),  # soll: Im Protokoll: „Liste geöffnet"
  ('D143 Eine mitgeschickte Gruppe gilt am Gerät', ZG, [(_GRUPPE_DES_GERAETS, "      where: { id: opts.unitId ?? k.geraet.unitId, type: 'gruppe', locationId: k.geraet.locationId },")]),  # soll: Eine mitgeschickte andere Gruppe und der Notausgang ändern nichts
  ('D144 Die Sitzung eines Geräts trägt die Rolle der Leitung', GZ, [(_ROLLE, _ROLLE_LEITUNG)]),  # soll: Das Kind der Gruppe nebenan: 403
  ('D145 ZWEI EINGRIFFE: Die Verwaltung der Geräte ist am Gerät offen, und die Rolle wird nicht gefragt', GZ, [("  if (!geraetewegOffen(req.method, req.nextUrl.pathname) || !rollen.includes('employee')) {", "  if (!(geraetewegOffen(req.method, req.nextUrl.pathname) || req.nextUrl.pathname === '/api/kita/geraete')) {")]),  # soll: die Geräte verwalten: 403 GERAET_WEG_ZU
  ('D146 Ein achter Weg: das Gruppenbuch', GR, [(_LETZTER_WEG, _LETZTER_WEG + "  { methode: 'GET', pfad: '/api/kita/gruppenbuch', wozu: 'das Gruppenbuch lesen' },\n")]),  # soll: das Gruppenbuch: 403 GERAET_WEG_ZU
  ('D147 Ein Weg fehlt: die Einwilligungen', GR, [(_WEG_EINW, "")]),  # soll: Nachsehen, wozu eingewilligt ist: geht
  ('D148 Der Gerätekeks allein öffnet', GD, [(_OFFEN_FUER, "  return geraetEntsperrt(g, jetzt) && !!g.entsperrtHash\n")]),  # soll: Derselbe Gerätekeks OHNE die Marke: gesperrt (423)
  ('D149 Jede Marke öffnet', GD, [(" && !!marke && markenAbdruck(marke) === g.entsperrtHash\n", " && !!marke\n")]),  # soll: mit einer erfundenen Marke: gesperrt (423)
  ('D150 Das Gerät sagt jedem Browser mit seinem Keks, wer entsperrt hat', R_STATUS, [("  const offen = offenFuerAnfrage(req, geraet, jetzt)\n", "  const offen = !!geraet.entsperrtVon && !!geraet.entsperrtBis && geraet.entsperrtBis.getTime() > jetzt.getTime()\n")]),  # soll: Für diesen zweiten Browser sagt das Gerät: gesperrt
  # 7 Ablaufen, sperren, übernehmen
  ('D151 Ein stiller Aufruf verlängert', GZ, [(_STILL, _STILL_WEG)]),  # soll: verlängert aber nichts
  ('D152 Ein Aufruf verlängert nichts', GD, [("    data: { entsperrtBis: entsperrtBis(jetzt), zuletztAm: jetzt },\n", "    data: { zuletztAm: jetzt },\n")]),  # soll: stellt wieder auf fünf Minuten
  ('D153 ZWEI EINGRIFFE: Offen ist auch, was abgelaufen ist — und verlängert wird es auch', GD, [("  return geraetEntsperrt(g, jetzt) && !!g.entsperrtHash && ", "  return !!g.entsperrtVon && !!g.entsperrtHash && "), (_VERLAENGERN_FRIST, "")]),  # soll: Seit einer Sekunde abgelaufen: gesperrt (423)
  ('D154 Offen ist auch, was abgelaufen ist (das Verlängern hält es noch auf)', GD, [("  return geraetEntsperrt(g, jetzt) && !!g.entsperrtHash && ", "  return !!g.entsperrtVon && !!g.entsperrtHash && ")]),  # soll: Das Gerät sagt: gesperrt
  ('D155 Das Sperren nimmt nur die Frist weg', GD, [(_SPERREN, "where: { id: geraetId }, data: { entsperrtBis: null }")]),  # soll: Von Hand sperren (200)
  ('D156 Beim Sperren behält der Browser die Marke', R_SPERREN, [("  geraetemarkeLoeschen(res)\n", "")]),  # soll: Der Browser wird die Marke los
  ('D157 Wird die Person deaktiviert, bleibt das Gerät an der Zeile entsperrt', GZ, [("    await sperren(geraet.id)\n", "")]),  # soll: Wird sie in diesem Augenblick deaktiviert
  ('D158 Eine Fachkraft entzieht der Kollegin die PIN', R_PIN, [("    if (!KITA_LEITUNG.includes(k.session.role)) {", "    if (false) {")]),  # soll: Eine Fachkraft kann der Kollegin die PIN nicht entziehen (403)
  ('D159 Die Leitung entzieht PINs in allen Häusern', R_PIN, [("where: { id: fremd, customerId: k.customerId, locationId: { in: k.standortIds } }, select: { id: true },", "where: { id: fremd, customerId: k.customerId }, select: { id: true },")]),  # soll: Die Leitung des Nachbarhauses auch nicht (404)
  ('D160 Mit der PIN geht das offene Gerät nicht zu', GD, [(_PIN_GERAET_ZU, "")]),  # soll: Das Gerät, das mit dieser PIN offen stand, ist sofort zu (423)
  # 8 Falsche Versuche
  ('D161 Die Pause wird beim Entsperren nicht gefragt', GD, [(_PAUSE, "")]),  # soll: In der Pause öffnet auch die RICHTIGE PIN nicht
  ('D162 Die Pause gilt nur für die richtige PIN — eine falsche zählt weiter', GD, [("    if (pause) return { art: 'pause', bis: pause }\n", "    if (pause && pinStimmt(employeeId, pin, zeile.pinHash)) return { art: 'pause', bis: pause }\n")]),  # soll: Und ein falscher Versuch in der Pause zählt nicht weiter
  ('D163 Die Leitung sieht nicht, dass eine PIN ruht', GD, [("    pauseBis: pinPause(nach.get(e.id)!.gesperrtBis, jetzt)?.toISOString() ?? null,\n  }))", "    pauseBis: null,\n  }))")]),  # soll: Die Leitung sieht, dass diese PIN ruht
  ('D164 Die richtige PIN setzt die Zählung nicht zurück', GD, [("    await db.kitaPin.update({ where: { employeeId }, data: { fehlversuche: 0, gesperrtBis: null } })\n", "")]),  # soll: Mit der richtigen PIN beginnt die Zählung von vorn
  ('D165 Auch der fünfzehnte ruht nur', GR, [(_ENTZUG, "")]),  # soll: Der fünfzehnte falsche in Folge
  ('D166 Wird die PIN entzogen, bleibt das Gerät offen', GD, [("        await pinEntfernen(db, employeeId)\n        return { art: 'entzogen' }", "        await db.kitaPin.deleteMany({ where: { employeeId } })\n        return { art: 'entzogen' }")]),  # soll: und das Gerät, das sie eben noch offen hielt, ist zu
  ('D167 Beim Entsperren gibt es keine Sperre je Person', GD, [(_SPERRE_VORN, _OHNE_SPERRE)]),  # soll: Genau VIER bekommen
  ('D168 Eine neue PIN lässt Pause und Zählung stehen', GD, [("      update: { pinHash, fehlversuche: 0, gesperrtBis: null, gesetztAm: new Date() },", "      update: { pinHash, gesetztAm: new Date() },")]),  # soll: Wer in der Pause am eigenen Gerät eine neue PIN festlegt
  # 9 Verwalten
  ('D169 Eine Fachkraft holt einen neuen Code', R_CODE, [("requireKita(req, KITA_LEITUNG)", "requireKita(req, " + _TEAM + ")")]),  # soll: Eine Fachkraft kann keinen neuen Code holen (403)
  ('D170 Einen neuen Code gibt es für Geräte aller Häuser', GD, [("where: { id, customerId: wer.customerId, locationId: { in: wer.standortIds }, aktiv: true },\n    data: daten,", "where: { id, customerId: wer.customerId, aktiv: true },\n    data: daten,")]),  # soll: bekommt für dieses Gerät keinen neuen Code (404)
  ('D171 ZWEI EINGRIFFE: Weder der neue Code noch das Koppeln schließen das Gerät', GD, [(_FRISCH, "geheimnisHash: null, gekoppeltAm: null,"), (_GEKOPPELT, "gekoppeltAm: jetzt,")]),  # soll: und ist gesperrt, nicht offen
  ('D172 Ausschalten lassen sich Geräte aller Häuser', GD, [("where: { id, customerId: wer.customerId, locationId: { in: wer.standortIds }, aktiv: true },\n    data: AUSGESCHALTET,", "where: { id, customerId: wer.customerId, aktiv: true },\n    data: AUSGESCHALTET,")]),  # soll: ausschalten kann sie es nicht (404)
  ('D173 Ein neuer Code lässt das alte Tablet gekoppelt', GD, [("      geheimnisHash: null, gekoppeltAm: null, ...ZU,\n", "      ...ZU,\n")]),  # soll: das Gerät wartet wieder
  ('D174 ZWEI EINGRIFFE: Ausgeschaltet bleibt der Abdruck stehen, und das Gerät weist sich weiter aus', GD, [(_AUS, "  aktiv: false, codeHash: null, codeBis: null, ...ZU,\n"), (_AUS_KEKS, "  return g\n")]),  # soll: Das Tablet ist sofort draußen (401)
  ('D175 Eine Fachkraft schaltet ein Gerät aus', R_GERAET, [("requireKita(req, KITA_LEITUNG)", "requireKita(req, " + _TEAM + ")")]),  # soll: Eine Fachkraft kann kein Gerät ausschalten (403)
  ('D176 Ausgeschaltet bleibt der Abdruck des Tablets stehen', GD, [(_AUS, "  aktiv: false, codeHash: null, codeBis: null, ...ZU,\n")]),  # soll: ohne alles, womit sich ein Tablet ausweisen könnte
  ('D177 Ausgeschaltete Geräte stehen weiter in der Liste', GD, [("where: { customerId, locationId: { in: standortIds }, aktiv: true },", "where: { customerId, locationId: { in: standortIds } },")]),  # soll: In der Liste der Leitung steht es nicht mehr
  ('D178 Ein ausgeschaltetes Gerät lässt sich noch einmal ausschalten', GD, [("locationId: { in: wer.standortIds }, aktiv: true },\n    data: AUSGESCHALTET,", "locationId: { in: wer.standortIds } },\n    data: AUSGESCHALTET,")]),  # soll: Ein zweites Ausschalten findet nichts mehr (404)
  ('D179 Für ein ausgeschaltetes Gerät gibt es einen neuen Code', GD, [("locationId: { in: wer.standortIds }, aktiv: true },\n    data: daten,", "locationId: { in: wer.standortIds } },\n    data: daten,")]),  # soll: Für ein ausgeschaltetes Gerät gibt es keinen neuen Code (404)
  ('D180 Die Obergrenze zählt je Träger', GD, [("count({ where: { locationId: unit.locationId, aktiv: true } })", "count({ where: { customerId: wer.customerId, aktiv: true } })")]),  # soll: Gezählt wird je Haus
  ('D181 Die Obergrenze zählt ohne Sperre', GD, [("    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-geraete:' + unit.locationId}))`\n", "")]),  # soll: genau eines wird das dreißigste
  ('D182 Die Obergrenze zählt ausgeschaltete Geräte mit', GD, [("count({ where: { locationId: unit.locationId, aktiv: true } })", "count({ where: { locationId: unit.locationId } })")]),  # soll: genau eines wird das dreißigste
  # 10 Die Bremse
  ('D183 Das Koppeln fragt die Bremse nicht', R_KOPPELN, [(_BREMSE, "  if (false) {\n")]),  # soll: Danach ist Schluss: 429
  ('D184 Auch der abgewiesene Versuch wird gezählt', R_KOPPELN, [(_BREMSE, _BREMSE + "    await koppelFehlversuch(req.headers)\n")]),  # soll: Der abgewiesene Versuch zählt nicht noch einmal
  # 11 Ohne Edition
  ('D185 Ein Gerät fragt nicht nach der Edition', GZ, [(_EDITION_GERAET, "")]),  # soll: Ohne Edition öffnet das entsperrte Tablet nichts mehr
  # 12 Der tägliche Lauf
  ('D186 Der Tageslauf lässt PINs ohne aktive Person stehen', LK, [(_PINS_ZAEHLEN, "    bericht.pinsGeloescht = 0\n")]),  # soll: Er hat die PIN der Ausgeschiedenen gelöscht
  ('D187 Der Tageslauf löscht die PINs ALLER', LK, [(_PINS_LOESCHEN, "      where: { customerId },\n")]),  # soll: Er hat die PIN der Ausgeschiedenen gelöscht
  ('D188 Der Tageslauf löscht auch Geräte, die das Protokoll noch nennt', LK, [(_GERAETE_LOESCHEN, "      where: { customerId, aktiv: false },\n")]),  # soll: Das ausgeschaltete Gerät aus Abschnitt 9 steht noch
  ('D189 Der Tageslauf löscht auch eingeschaltete Geräte', LK, [(_GERAETE_LOESCHEN, "      where: { customerId, id: { notIn: imProtokoll } },\n")]),  # soll: Geblieben sind: das eingeschaltete Gerät
  ('D190 Der Tageslauf schaltet ALLE Geräte aus', LK, [("where: { customerId, aktiv: true, unitId: { notIn: gruppenDieEsGibt } }, data: AUSGESCHALTET,", "where: { customerId, aktiv: true }, data: AUSGESCHALTET,")]),  # soll: Geblieben sind: das eingeschaltete Gerät
  ('D191 Der Tageslauf lässt Geräte ohne Gruppe eingeschaltet', LK, [(_OHNE_GRUPPE_AUS, "")]),  # soll: Weg sind: die PIN der Ausgeschiedenen
  ('D192 Der Bericht des Laufs zählt die entfernten Geräte nicht', LK, [(_GERAETE_ZAEHLEN, _GERAETE_NICHT_ZAEHLEN)]),  # soll: Der Lauf zählt: eine PIN, zwei Geräte
  ('D193 Der Tageslauf fragt nach den Geräten, bevor er das Protokoll kürzt', LK, [(_IM_PROTOKOLL, ""), (_SCHRITT_6, _IM_PROTOKOLL + _SCHRITT_6)]),  # soll: im selben Lauf geht auch das ausgeschaltete Gerät
]

# Diese nehmen einem Löschbefehl (oder dem Ausschalten davor) die Bedingung — nur gegen eine Wegwerf-Datenbank.
LOESCHT_MEHR = {'D091', 'D092', 'D187', 'D188', 'D189', 'D190'}

_TESTS = 'src/lib/__tests__/'
_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'ggm': (['npx', 'vitest', 'run', _TESTS + 'kita-gruppengeraet.test.ts'], GGM, {}, 'modul'),
  'au': (['node', '--env-file=.env', 'pruefungen/au-kita-gruppengeraet.mjs'], AU, _SOFORT, 'lauf'),
}
