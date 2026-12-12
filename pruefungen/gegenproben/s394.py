# -*- coding: utf-8 -*-
r"""§394 Die Gegenproben zu den Vorfällen und der Ersten Hilfe (das Verbandbuch, der Server) — eingebunden von
`laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Tests oder Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen
Grund ist nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Zwei Runden:
  · `vfm` an der Regel und an den Wächtern über den Quelltext (`kita-vorfall.test.ts`) — VF001–VF033
  · `az` an der Schnittstelle (`az-kita-vorfall.mjs`), endet am ersten roten Check — VF101–VF151; braucht den
    laufenden Server

ZWEI GEGENPROBEN LÖSCHEN MEHR ALS DAS PROGRAMM (`LOESCHT_MEHR`)
  · VF150 (die Stammdaten warten nicht auf die Einträge) und VF151 (das restlose Entfernen zählt die Einträge
    nicht) nehmen einem Löschen die Bedingung. Sie laufen nur gegen eine Wegwerf-Datenbank. An der Regel hält
    beides ein Wächter (VF029, VF025).

WAS HIER NICHT STEHT, UND WARUM
  · „Zwei halten ‚Eltern informiert' im selben Augenblick fest" und „derselbe Vorfall zweimal im selben
    Augenblick": Ob zwei Anfragen ohne die Bedingung oder ohne die Sperre zusammenstoßen, hängt am Augenblick
    (dieselbe Lehre wie I110 in §390). Nacheinander fällt derselbe Fehler jedes Mal auf (VF107, VF126); die
    Reihenfolge unter den Sperren hält der Wächter (VF024).
  · „Das Fenster der Abfrage steht offen" (die Gruppe liest mehr als sieben Tage aus der Datenbank): doppelt
    gesichert — dahinter lässt die Regel nichts Älteres durch (`fuerGruppeSichtbar`, VF016).
  · Wer überhaupt an ein Kind oder eine Gruppe darf (fremde Gruppe, fremdes Haus, ohne Anmeldung, ohne Dienst):
    Das sind `kindImZugriff`, `gruppenzugang` und `requireKita`, mit ihren Gegenproben seit §300/§301. Hier steht,
    dass diese Schnittstellen sie NEHMEN — und was sie selbst dazutun (Notausgang durchreichen, Tag, Sichtbarkeit).
  · „Alle Kinderdaten entfernen" am laufenden Programm: Das läse den gemeinsamen Träger leer. Der Wächter hält die
    Zeilen (VF030).
"""

VR = 'src/lib/kita/vorfall.ts'
VD = 'src/lib/kita/vorfalldaten.ts'
VO = 'src/app/api/kita/vorfaelle/route.ts'
VE = 'src/app/api/kita/vorfaelle/[id]/route.ts'
LK = 'src/lib/kita/loeschkonzept.ts'
KR = 'src/app/api/kita/kinder/[id]/route.ts'
AW = 'src/lib/kita/auskunftsworte.ts'

_TESTS = 'src/lib/__tests__/'
_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}

# — die Regel —
_ZUKUNFT = "  if (heute && um > jetzt.uhrzeit) return nein('um', 'Die Uhrzeit des Vorfalls liegt in der Zukunft.')\n"
_HILFE_VOR = "  if (hilfeUm < um) return nein('hilfeUm', 'Die Erste Hilfe kann nicht vor dem Vorfall liegen.')\n"
_ZU_LANG = '''    if (wert.trim().length > VORFALL.laenge[feld]) {
      return nein(feld, `Zu lang: ${wort} — höchstens ${VORFALL.laenge[feld]} Zeichen.`)
    }
    texte[feld] = wert.trim()
'''
_ARZT = '''  if (typeof roh.arzt !== 'boolean') {
    return nein('arzt', 'Bitte angeben, ob eine ärztliche Behandlung nötig war — Ja oder Nein.')
  }
'''
_ELTERN = '''  if (roh.elternInformiert !== undefined && typeof roh.elternInformiert !== 'boolean') {
    return nein('elternInformiert', 'Ob die Eltern informiert sind, ist Ja oder Nein.')
  }
'''
_MORGEN = "  if (tag > heute) return { ok: false, status: 400, grund: 'zukunft', text: 'Der Tag des Vorfalls liegt in der Zukunft.' }\n"
_OFFEN = '  return !v.elternInformiert && v.datum < heute && v.datum >= tagPlus(heute, -VORFALL.offenTage)\n'

_OHNE_ZUKUNFT = [(_ZUKUNFT, '')]
_OHNE_ARZT = [(_ARZT, '')]
_STICHTAG_GEHT = [('  if (tag <= vorfallStichtag(heute)) {\n', '  if (tag < vorfallStichtag(heute)) {\n')]
_MORGEN_GEHT = [(_MORGEN, '')]

# — das Schreiben —
_SPERRE_LAUF = '    await aufraeumenSperren(db, e.customerId)\n'
_SPERRE_AKTEN = '    await aktenfelderSperren(db, e.customerId)\n'
_GLEICHE = 'const schonDa = gleiche.find(g => kitaEntschluesseln(g.inhaltVerschluesselt) === packung)'
_GLEICHE_ABFRAGE = '''    const gleiche = await db.kindVorfall.findMany({
      where: { customerId: e.customerId, kindId: e.kindId, datum: e.datum, um: e.um },
      select: { id: true, inhaltVerschluesselt: true },
    })
'''
_HAKEN = '      if (e.elternInformiert) {\n        await db.kindVorfall.updateMany({\n          where: { id: schonDa.id,'
_BETREUT = '''    if (kind.betreuungVon > e.datum || (kind.betreuungBis !== null && kind.betreuungBis < e.datum)) {
      return { ok: false, grund: 'nicht_betreut' }
    }
'''
_EINMAL = 'where: { id: e.vorfall.id, customerId: e.customerId, elternInformiertAm: null },'
_INFORMIERT = '        data: { elternInformiertAm: new Date(), elternInformiertVon: e.von },\n'
_SCHON = "      if (r.count === 0) return { ok: false, grund: 'schon_informiert' }\n"
_TROTZDEM = ('      if (r.count === 0 && e.text !== null) await db.kindVorfallNachtrag.create({ data: { customerId: e.customerId, '
             'vorfallId: e.vorfall.id, kindId: e.vorfall.kindId, datum: e.vorfall.datum, '
             'textVerschluesselt: kitaVerschluesseln(e.text), verfasstVon: e.von } })\n')
_SICHTBAR = ('  return lesbar(customerId, zeilen.filter(z => fuerGruppeSichtbar({\n'
             '    datum: z.datum, elternInformiert: z.elternInformiertAm !== null, zurueckgezogen: z.zurueckgezogenAm !== null,\n'
             '  }, heute)))\n')

_OHNE_LAUFSPERRE = [(_SPERRE_LAUF, '')]
_OHNE_AKTENSPERRE = [(_SPERRE_AKTEN, '')]
_ZWEIMAL = [(_EINMAL, 'where: { id: e.vorfall.id, customerId: e.customerId },')]

# — die Schnittstellen —
_ZUGRIFF = 'const z = await kindImZugriff(k, b.kindId, tag, { notausgang: b.notausgang === true })'
_NUR_LEITUNG = '''    if (!leitung) {
      return fehler('Alle Einträge zu einem Kind sieht die Leitung. Im Dienst steht hier, was heute für die Gruppe wichtig ist.',
        403, { grund: 'nur_leitung' })
    }
'''
_KIND_HOLEN = '    const kind = await kindHolen(k, kindId)\n    if (kind instanceof NextResponse) return kind\n'
_HINWEIS = '    ...(p.inhalt.arzt ? { hinweis: UNFALLANZEIGE_HINWEIS } : {}),\n'
_DIENST = "const z = await gruppenzugang(k, { notausgang: b.notausgang === true, was: 'Das Verbandbuch der Gruppe' })"
_EINTRAG_HOLEN = '  const v = await vorfallHolen(k.customerId, params.id)\n  if (!v) return nichtDa()'
_SICHT = 'fuerGruppeSichtbar({ datum: v.datum, elternInformiert: v.elternInformiertAm !== null, zurueckgezogen: v.zurueckgezogenAm !== null }, heute)'
_WER_SIEHT = '  } else if (v.unitId !== eigeneGruppe\n    || !' + _SICHT + ') {\n'
_NICHTS = '''  if (text === null && b.elternInformiert !== true) {
    return fehler('Nichts zu ergänzen: Es fehlt ein Nachtrag oder die Angabe, dass die Eltern informiert sind.')
  }
'''
_DYNAMISCH = "export const dynamic = 'force-dynamic'\n"
_LOESCHBAR = [(_DYNAMISCH, _DYNAMISCH + 'export async function DELETE() { return NextResponse.json({ ok: true }) }\n')]

# — das Löschkonzept —
_GRENZE = 'const vorfallGrenze = vorfallStichtag(heute)'
_NACHTRAEGE_WEG = '    await db.kindVorfallNachtrag.deleteMany({ where: { customerId, datum: { lte: vorfallGrenze } } })\n'
_EINTRAEGE_WEG = ('    bericht.vorfaelleGeloescht = (await db.kindVorfall.deleteMany({\n'
                  '      where: { customerId, datum: { lte: vorfallGrenze } },\n    })).count\n')
_LAUFENDE = '    return bericht\n  }, { timeout: 60_000 })'
_HAELT = '        if (await db.kindVorfall.count({ where: { kindId: kind.id, zurueckgezogenAm: null } }) > 0) continue\n'
_RESTLOS = ("    const vorfaelle = await db.kindVorfall.count({ where: { kindId, zurueckgezogenAm: null } })\n"
            "    if (vorfaelle > 0) return { ok: false, grund: 'hat_vorfaelle' }\n")
_LESER = '        arzt: i ? i.arzt : null, eingetragenAm: z.eingetragenAm, elternInformiertAm: z.elternInformiertAm,'
_GRUNDLAGE = "    grundlage: '§ 24 Abs. 6 DGUV Vorschrift 1 (jede Erste-Hilfe-Leistung ist aufzuzeichnen, fünf Jahre)',\n"

_FRIST_DES_TRAEGERS = [(_GRENZE, 'const vorfallGrenze = grenze')]
_STAMMDATEN_WARTEN_NICHT = [(_HAELT, '')]
_RESTLOS_ZAEHLT_NICHT = [(_RESTLOS, '')]

VFM = [
  # — eine Eingabe wird geprüft —
  ('VF001 Fehlt die Uhrzeit, gilt auch für einen vergangenen Tag die jetzige', VR, [('(heute ? jetzt.uhrzeit : null)', 'jetzt.uhrzeit')]),  # soll: GEGENPROBE: für einen vergangenen Tag muss sie dastehen
  ('VF002 Eine Uhrzeit in der Zukunft geht durch', VR, _OHNE_ZUKUNFT),  # soll: eine Uhrzeit in der Zukunft wird für heute abgewiesen
  ('VF003 Auch für gestern gilt die jetzige Uhrzeit als Grenze', VR, [('if (heute && um > jetzt.uhrzeit)', 'if (um > jetzt.uhrzeit)')]),  # soll: eine Uhrzeit in der Zukunft wird für heute abgewiesen
  ('VF004 Die Erste Hilfe darf vor dem Vorfall liegen', VR, [(_HILFE_VOR, '')]),  # soll: die Erste Hilfe hat ihre eigene Uhrzeit
  ('VF005 Ein leerer Pflichttext geht durch', VR, [("if (typeof wert !== 'string' || !wert.trim()) return nein(feld, ", "if (typeof wert !== 'string') return nein(feld, ")]),  # soll: jeder der fünf Pflichttexte fehlt einzeln
  ('VF006 Zu lang wird abgeschnitten statt abgewiesen', VR, [(_ZU_LANG, '    texte[feld] = wert.trim().slice(0, VORFALL.laenge[feld])\n')]),  # soll: zu lang wird abgewiesen, nicht abgeschnitten
  ('VF007 Ein fehlendes Häkchen beim Arzt geht durch', VR, _OHNE_ARZT),  # soll: muss ausdrücklich Ja oder Nein sein
  ('VF008 „Eltern informiert" darf irgendetwas sein', VR, [(_ELTERN, '')]),  # soll: nur ein echtes Ja zählt
  ('VF009 Ein leerer Nachtrag geht durch', VR, [("if (typeof wert !== 'string' || !wert.trim()) return { ok: false, text: 'Der Nachtrag ist leer.' }", "if (typeof wert !== 'string') return { ok: false, text: 'Der Nachtrag ist leer.' }")]),  # soll: leer und nur Leerzeichen gehen nicht
  # — fünf Jahre —
  ('VF010 Der Stichtag rechnet ein Jahr zu kurz', VR, [('- VORFALL.aufbewahrungJahre - 1}-12-31', '- VORFALL.aufbewahrungJahre}-12-31')]),  # soll: am 12.12.2026 gehen die Einträge bis 31.12.2020
  ('VF011 Die Frist ist vier Jahre', VR, [('  aufbewahrungJahre: 5,\n', '  aufbewahrungJahre: 4,\n')]),  # soll: die Frist ist fünf Jahre und keine Einstellung
  # — für welchen Tag —
  ('VF012 Die Gruppe trägt auch für gestern ein', VR, [('  if (!leitung && tag !== heute) {\n', '  if (!leitung && tag > heute) {\n')]),  # soll: GEGENPROBE: für gestern nicht (403, nur_heute)
  ('VF013 Für morgen gibt es keine eigene Absage', VR, _MORGEN_GEHT),  # soll: für morgen niemand (400, zukunft)
  ('VF014 Die Leitung trägt auch für den Stichtag nach', VR, _STICHTAG_GEHT),  # soll: die Leitung trägt bis zum 01.01.2021 zurück nach
  # — was die Gruppe sieht —
  ('VF015 Die Gruppe sieht auch Erledigtes von gestern', VR, [(_OFFEN, '  return v.datum < heute && v.datum >= tagPlus(heute, -VORFALL.offenTage)\n')]),  # soll: den von gestern nur, solange die Eltern noch nicht informiert sind
  ('VF016 Offenes bleibt acht Tage stehen', VR, [('  offenTage: 7,\n', '  offenTage: 8,\n')]),  # soll: einen offenen sieben Tage lang
  ('VF017 Der Eintrag von heute verschwindet, sobald die Eltern informiert sind', VR, [('  if (v.datum === heute) return true\n', '')]),  # soll: den Eintrag von heute — auch wenn die Eltern schon informiert sind
  # — der Inhalt —
  ('VF018 Ein unlesbarer Inhalt wirft', VR, [('  } catch {\n    return null\n  }\n', '  } catch (fehler) {\n    throw fehler\n  }\n')]),  # soll: was sich nicht lesen lässt
  ('VF019 „Arzt" ist bei jedem Wert ein Ja', VR, [('arzt: i.arzt === true,', 'arzt: !!i.arzt,')]),  # soll: ein Feld, das fehlt, steht leer da
  # — die Wächter —
  ('VF020 Die Schnittstelle kann einen Eintrag löschen', VE, _LOESCHBAR),  # soll: ein Eintrag wird ergänzt, nie überschrieben
  ('VF021 „Eltern informiert" lässt sich überschreiben', VD, _ZWEIMAL),  # soll: ein Eintrag wird ergänzt, nie überschrieben
  ('VF022 Das Anlegen nimmt die Sperre des täglichen Laufs nicht', VD, _OHNE_LAUFSPERRE),  # soll: das Anlegen nimmt erst die Sperre des täglichen Laufs
  ('VF023 Das Anlegen nimmt die Sperre der Aktenfelder nicht', VD, _OHNE_AKTENSPERRE),  # soll: das Anlegen nimmt erst die Sperre des täglichen Laufs
  ('VF024 Ob derselbe Vorfall schon dasteht, wird VOR den Sperren nachgesehen', VD,
   [(_SPERRE_LAUF, _GLEICHE_ABFRAGE + _SPERRE_LAUF), (_GLEICHE_ABFRAGE + '    const schonDa', '    const schonDa')]),  # soll: ob derselbe Vorfall schon dasteht, wird unter den Sperren nachgesehen
  ('VF025 Das restlose Entfernen zählt die Vorfälle nicht', LK, _RESTLOS_ZAEHLT_NICHT),  # soll: das restlose Entfernen zählt die Vorfälle unter der Sperre
  ('VF026 Beim Ergänzen wird der Eintrag gelesen, bevor der Dienst geprüft ist', VE,
   [('  let eigeneGruppe: string | null = null\n', '  const v = await vorfallHolen(k.customerId, params.id)\n  let eigeneGruppe: string | null = null\n'),
    (_EINTRAG_HOLEN, '  if (!v) return nichtDa()')]),  # soll: beim Ergänzen wird für die Fachkraft ZUERST der Dienst geprüft
  ('VF027 Nach dem Kind wird gesehen, bevor die Fachkraft ihre Absage bekommt', VO,
   [(_NUR_LEITUNG + _KIND_HOLEN, _KIND_HOLEN + _NUR_LEITUNG)]),  # soll: kommt die Absage, BEVOR nach dem Kind gesehen wird
  ('VF028 Der Lauf löscht mit der Frist des Trägers', LK, _FRIST_DES_TRAEGERS),  # soll: der tägliche Lauf löscht mit EIGENER Grenze
  ('VF029 Die Stammdaten warten nicht auf die Einträge', LK, _STAMMDATEN_WARTEN_NICHT),  # soll: die Stammdaten eines Kindes bleiben, solange ein Eintrag aufzubewahren ist
  ('VF030 „Alle Kinderdaten entfernen" lässt die Einträge liegen', LK, [('    entfernt.KindVorfall = (await db.kindVorfall.deleteMany({ where: { customerId } })).count\n', '')]),  # soll: nimmt die Einträge und die Nachträge mit
  ('VF031 Der Katalog anonymisiert, statt zu löschen', LK, [("behandlung: 'loeschen',\n    wann: 'Mit dem Ablauf des fünften Jahres", "behandlung: 'anonymisieren',\n    wann: 'Mit dem Ablauf des fünften Jahres")]),  # soll: der Katalog nennt beide Tabellen, löscht
  ('VF032 Die Nachträge fehlen unter den aufgeräumten Tabellen', LK, [("  'KindVorfall', 'KindVorfallNachtrag',\n  'KitaElterngeraet',", "  'KindVorfall',\n  'KitaElterngeraet',")]),  # soll: beide Tabellen werden aufgeräumt
  ('VF033 Kommt derselbe Vorfall noch einmal, wird der Eintrag überschrieben', VD,
   [('    if (schonDa) {\n', '    if (schonDa) {\n      await db.kindVorfall.update({ where: { id: schonDa.id }, data: { um: e.um } })\n')]),  # soll: ein Eintrag wird ergänzt, nie überschrieben
]

AZ = [
  # — 1. festhalten —
  ('VF101 Der Hinweis zur Unfallanzeige kommt immer', VO, [(_HINWEIS, '    hinweis: UNFALLANZEIGE_HINWEIS,\n')]),  # soll: Die Fachkraft hält für ein Kind ihrer Gruppe einen Vorfall fest (201)
  ('VF102 Der Eintrag steht bei keiner Gruppe', VD, [('unitId: e.unitId, kindId: e.kindId,', 'unitId: null, kindId: e.kindId,')]),  # soll: In der Datenbank steht er beim Kind, mit Haus, Gruppe
  ('VF103 Der Inhalt liegt unverschlüsselt', VD, [('inhaltVerschluesselt: kitaVerschluesseln(packung),', 'inhaltVerschluesselt: packung,')]),  # soll: Der Inhalt liegt verschlüsselt
  ('VF104 Derselbe Vorfall noch einmal legt einen zweiten Eintrag an', VD, [(_GLEICHE, _GLEICHE[:-1] + " + ' ')")]),  # soll: Derselbe Vorfall noch einmal geschickt ist derselbe Eintrag
  ('VF105 Auch der wiederholte Eintrag antwortet mit 201', VO, [('{ status: ergebnis.schonDa ? 200 : 201 })', '{ status: 201 })')]),  # soll: Derselbe Vorfall noch einmal geschickt ist derselbe Eintrag
  ('VF106 Zur selben Minute gibt es je Kind nur einen Eintrag', VD, [(_GLEICHE, 'const schonDa = gleiche[0]')]),  # soll: GEGENPROBE: Ein anderer Vorfall zur selben Minute ist ein zweiter Eintrag
  ('VF107 Beim zweiten Versuch geht das Häkchen „Eltern informiert" verloren', VD, [(_HAKEN, _HAKEN.replace('if (e.elternInformiert) {', 'if (false) {'))]),  # soll: jetzt mit „Eltern informiert": derselbe Eintrag (200)
  ('VF108 Der Notausgang gilt, ohne dass jemand ihn nimmt', VO, [(_ZUGRIFF, 'const z = await kindImZugriff(k, b.kindId, tag, { notausgang: true })')]),  # soll: Wer Dienst hat, aber nicht eingestempelt ist, bekommt die Absage
  ('VF109 Der Notausgang wird nicht durchgereicht', VO, [(_ZUGRIFF, 'const z = await kindImZugriff(k, b.kindId, tag)')]),  # soll: Über den Notausgang lässt sich der Vorfall festhalten (201)
  ('VF110 Der Tag wird nicht geprüft', VO, [('  if (!t.ok) return fehler(t.text, t.status, { grund: t.grund })\n', '')]),  # soll: Für gestern hält die Fachkraft nichts fest (403, nur_heute)
  ('VF111 Die Absage nennt das Feld nicht', VO, [('  if (!p.ok) return fehler(p.text, 400, { feld: p.feld })\n', '  if (!p.ok) return fehler(p.text, 400)\n')]),  # soll: Für einen vergangenen Tag gehört die Uhrzeit dazu (400, Feld „um")
  ('VF112 Für morgen gibt es keine Absage', VR, _MORGEN_GEHT),  # soll: Für morgen hält niemand etwas fest (400, zukunft)
  ('VF113 Eine Uhrzeit in der Zukunft geht durch', VR, _OHNE_ZUKUNFT),  # soll: Eine Uhrzeit, die heute noch nicht war, wird abgewiesen
  ('VF114 Die Leitung trägt auch für den Stichtag nach', VR, _STICHTAG_GEHT),  # soll: trägt auch die Leitung nicht mehr nach (409, zu_alt)
  ('VF115 Ein Kind wird für einen Tag außerhalb seiner Betreuung eingetragen', VD, [(_BETREUT, '')]),  # soll: an dem das Kind hier noch nicht betreut wurde, entsteht kein Eintrag
  ('VF116 Ein fehlendes Häkchen beim Arzt geht durch', VR, _OHNE_ARZT),  # soll: Ohne die Angabe zum Arzt (400, Feld „arzt")
  ('VF117 War ein Arzt nötig, schweigt die Antwort', VO, [(_HINWEIS, '')]),  # soll: War ein Arzt nötig, erinnert die Antwort an die Unfallanzeige
  # — 2. lesen —
  ('VF118 Der Name des Kindes fehlt am Eintrag', VD, [('kind: kindname(z.kindId), datum: z.datum, um: z.um,', "kind: '—', datum: z.datum, um: z.um,")]),  # soll: Die Fachkraft sieht im Dienst den Eintrag ihrer Gruppe von heute
  ('VF119 Der Abruf der Gruppe steht nicht im Zugriffsprotokoll', VO, [("  await zugriffFesthalten(k, 'vorfaelle', { unitId: z.unit.id })\n", '')]),  # soll: Der Abruf steht im Zugriffsprotokoll — bei der Gruppe
  ('VF120 Die Fachkraft bekommt alle Einträge eines Kindes', VO, [(_NUR_LEITUNG, '')]),  # soll: Alle Einträge zu einem Kind bekommt die Fachkraft nicht (403, nur_leitung)
  ('VF121 „Nachgetragen" steht nie da', VD, [('    nachgetragen: tagIn(z.eingetragenAm) > z.datum,\n', '    nachgetragen: false,\n')]),  # soll: Die Leitung sieht alles zu einem Kind
  ('VF122 Der Abruf der Leitung steht nicht im Zugriffsprotokoll', VO, [("    await zugriffFesthalten(k, 'vorfaelle', { kindId: kind.id })\n", '')]),  # soll: Auch ihr Abruf steht im Zugriffsprotokoll — beim Kind
  ('VF123 Der Notausgang steht nicht als solcher im Protokoll', VO, [("  if (z.weg === 'notausgang') await zugriffFesthalten(k, 'notausgang', { unitId: z.unit.id })\n", '')]),  # soll: Ungestempelt ist das Verbandbuch zu; über den Notausgang geht es auf
  ('VF124 Das Lesen kennt den Notausgang nicht', VO, [("unitId: p.get('unitId'), notausgang: p.get('notausgang') === '1', was:", "unitId: p.get('unitId'), was:")]),  # soll: Ungestempelt ist das Verbandbuch zu; über den Notausgang geht es auf
  ('VF125 Die Gruppe liest nur den heutigen Tag aus der Datenbank', VD, [('datum: { gte: tagPlus(heute, -VORFALL.offenTage), lte: heute }', 'datum: { gte: heute, lte: heute }')]),  # soll: Die Gruppe sieht aus den letzten Tagen, was noch offen ist
  ('VF126 Die Gruppe sieht alles aus den letzten sieben Tagen', VD, [(_SICHTBAR, '  return lesbar(customerId, zeilen)\n')]),  # soll: Was erledigt ist (Eltern informiert) oder acht Tage her, sieht sie nicht mehr
  # — 3. ergänzen —
  ('VF127 Der Nachtrag liegt unverschlüsselt', VD, [('textVerschluesselt: kitaVerschluesseln(e.text), verfasstVon: e.von,', 'textVerschluesselt: e.text, verfasstVon: e.von,')]),  # soll: Die Fachkraft trägt zu ihrem Eintrag von heute nach (201)
  ('VF128 Der Nachtrag wird mit seinem Rand gespeichert', VE, [('    text = n.text\n', '    text = String(b.text)\n')]),  # soll: Er steht unter dem Eintrag: Text ohne Rand
  ('VF129 Bei „Eltern informiert" steht nicht, wer es festgehalten hat', VD, [(_INFORMIERT, '        data: { elternInformiertAm: new Date(), elternInformiertVon: null },\n')]),  # soll: „Eltern informiert" wird festgehalten (201): wann und von wem
  ('VF130 „Eltern informiert" lässt sich ein zweites Mal festhalten', VD, _ZWEIMAL),  # soll: Ein zweites Mal geht das nicht (409, schon_informiert)
  ('VF131 Mit der Absage wird der mitgeschickte Nachtrag trotzdem gespeichert', VD, [(_SCHON, _TROTZDEM + _SCHON)]),  # soll: Ein zweites Mal geht das nicht (409, schon_informiert)
  ('VF132 „Nichts zu ergänzen" geht durch', VE, [(_NICHTS, '')]),  # soll: Nichts zu ergänzen (400) und ein leerer Nachtrag (400)
  ('VF133 Die Fachkraft ergänzt in der Gruppe nebenan', VE, [(_WER_SIEHT, '  } else if (!' + _SICHT + ') {\n')]),  # soll: Was jemand nicht sieht, ist für ihn „nicht gefunden" (404)
  ('VF134 Die Fachkraft ergänzt, was sie nicht sieht', VE, [(_WER_SIEHT, '  } else if (v.unitId !== eigeneGruppe) {\n')]),  # soll: Was jemand nicht sieht, ist für ihn „nicht gefunden" (404)
  ('VF135 Die Leitung des anderen Hauses ergänzt', VE, [('    if (!k.standortIds.includes(v.locationId)) return nichtDa()\n', '')]),  # soll: Was jemand nicht sieht, ist für ihn „nicht gefunden" (404)
  ('VF136 Der Nachtrag trägt den Tag, an dem er geschrieben wurde', VD, [('kindId: e.vorfall.kindId, datum: e.vorfall.datum,', 'kindId: e.vorfall.kindId, datum: tagIn(new Date()),')]),  # soll: der Nachtrag trägt den Tag des VORFALLS, nicht den von heute
  ('VF137 Beim Ergänzen gilt der Notausgang, ohne dass jemand ihn nimmt', VE, [(_DIENST, "const z = await gruppenzugang(k, { notausgang: true, was: 'Das Verbandbuch der Gruppe' })")]),  # soll: Ungestempelt lässt sich nichts nachtragen (403)
  ('VF138 Das Festhalten von „Eltern informiert" stempelt den Eintrag neu', VD, [(_INFORMIERT, '        data: { elternInformiertAm: new Date(), elternInformiertVon: e.von, eingetragenAm: new Date() },\n')]),  # soll: Der Eintrag selbst ist nach alledem, wie er geschrieben wurde
  ('VF139 Die Schnittstelle kennt ein Löschen', VE, _LOESCHBAR),  # soll: Löschen und Überschreiben kennt die Schnittstelle nicht (405, 405)
  # — 4. die Sperren —
  ('VF140 Das Festhalten wartet nicht auf den täglichen Lauf', VD, _OHNE_LAUFSPERRE),  # soll: Solange der tägliche Lauf des Trägers unterwegs ist, WARTET der Eintrag
  ('VF141 Das Festhalten wartet nicht auf die Sperre der Aktenfelder', VD, _OHNE_AKTENSPERRE),  # soll: Ebenso, solange jemand unter der Sperre der Aktenfelder ein Kind entfernt
  # — 5. entfernen und Auskunft —
  ('VF142 Die Absage beim Entfernen nennt den falschen Grund', KR, [("        grund: 'hat_vorfaelle',\n      }, { status: 409 })", "        grund: 'hat_aufenthalte',\n      }, { status: 409 })")]),  # soll: lässt sich nicht restlos entfernen (409, hat_vorfaelle)
  ('VF143 Die Auskunft lässt die Nachträge weg', LK, [("      where: { kindId: id }, orderBy: [{ datum: 'asc' }, { verfasstAm: 'asc' }, { id: 'asc' }],", "      where: { kindId: id, id: 'keiner' }, orderBy: [{ datum: 'asc' }, { verfasstAm: 'asc' }, { id: 'asc' }],")]),  # soll: Die Auskunft hat einen Abschnitt „Vorfälle und Erste Hilfe" mit zwei Zeilen
  ('VF144 Die Auskunft nennt, wer geholfen hat', LK, [(_LESER, '        ersthelfer: i?.ersthelfer ?? null, ' + _LESER.strip())]),  # soll: Wer geholfen und wer es gesehen hat, steht NICHT in der Auskunft
  ('VF145 Die Auskunft nennt das Konto, das eingetragen hat', LK, [(_LESER, '        eingetragenVon: z.eingetragenVon, ' + _LESER.strip())]),  # soll: Der Eintrag nennt genau diese Felder, der Nachtrag genau diese
  ('VF146 Ein Feld der Auskunft hat keinen Namen', AW, [("  zumVorfallVom: 'Nachtrag zum Vorfall vom', nachtrag: 'Nachtrag', nachgetragenAm: 'Nachgetragen am',\n", "  nachtrag: 'Nachtrag', nachgetragenAm: 'Nachgetragen am',\n")]),  # soll: In Worten steht es lesbar da
  ('VF147 Die Auskunft sagt nicht, worauf die Frist beruht', LK, [(_GRUNDLAGE, '')]),  # soll: Die Auskunft sagt, wann die Einträge gelöscht werden und worauf das beruht
  # — 6. der tägliche Lauf —
  ('VF148 Der Lauf löscht mit der Frist des Trägers', LK, _FRIST_DES_TRAEGERS),  # soll: Der Lauf geht durch (200), und der Eintrag vom
  ('VF149 Der Bericht meldet die gelöschten Einträge nicht', LK, [('    bericht.vorfaelleGeloescht = (await db.kindVorfall.deleteMany({\n', '    void (await db.kindVorfall.deleteMany({\n')]),  # soll: Der Bericht meldet genau die zwei Einträge vom Stichtag als gelöscht
  ('VF152 Der Nachtrag bleibt liegen, wenn sein Eintrag geht', LK, [(_NACHTRAEGE_WEG, '')]),  # soll: Mit dem Eintrag ging sein Nachtrag
  ('VF153 Ein Nachtrag geht nur zusammen mit seinem Eintrag', LK,
   [(_NACHTRAEGE_WEG, '    await db.kindVorfallNachtrag.deleteMany({ where: { customerId, vorfallId: { in: (await db.kindVorfall.findMany({ where: { customerId, datum: { lte: vorfallGrenze } }, select: { id: true } })).map(v => v.id) } } })\n')]),  # soll: Auch der Nachtrag ohne Eintrag ist fort
  ('VF150 Die Stammdaten warten nicht auf die Einträge', LK, _STAMMDATEN_WARTEN_NICHT),  # soll: Das ehemalige Kind MIT einem Eintrag steht noch da
  ('VF154 Die Einträge gehen erst NACH den Stammdaten', LK,
   [('    ' + _GRENZE + '\n' + _NACHTRAEGE_WEG + _EINTRAEGE_WEG, ''),
    (_LAUFENDE, '    ' + _GRENZE + '\n' + _NACHTRAEGE_WEG + _EINTRAEGE_WEG + _LAUFENDE)]),  # soll: ist im selben Lauf mit ihm gegangen
  ('VF151 Das restlose Entfernen zählt die Einträge nicht', LK, _RESTLOS_ZAEHLT_NICHT),  # soll: lässt sich nicht restlos entfernen (409, hat_vorfaelle)
]

LOESCHT_MEHR = {'VF150', 'VF151'}

RUNDEN = {
  'vfm': (['npx', 'vitest', 'run', _TESTS + 'kita-vorfall.test.ts'], VFM, {}, 'modul'),
  'az': (['node', '--env-file=.env', 'pruefungen/az-kita-vorfall.mjs'], AZ, _SOFORT, 'lauf'),
}
