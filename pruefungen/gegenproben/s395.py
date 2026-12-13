# -*- coding: utf-8 -*-
r"""§395 Die Gegenproben zum Zurückziehen eines Eintrags im Verbandbuch und zu den vier Wegen am Gruppengerät —
eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Tests oder Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen
Grund ist nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Vier Runden:
  · `vzm` an der Regel und an den Wächtern über den Quelltext (`kita-vorfall.test.ts`) — VZ001–VZ012
  · `vzg` an der Liste der Wege des Geräts (`kita-gruppengeraet.test.ts`) — VZ301, VZ302
  · `vza` an der Schnittstelle (`az-kita-vorfall.mjs`), endet am ersten roten Check — VZ101–VZ123; braucht den
    laufenden Server
  · `vzu` am Gruppengerät (`au-kita-gruppengeraet.mjs`), endet am ersten roten Check — VZ201–VZ205; braucht den
    laufenden Server

WAS MAN BEIM LESEN WISSEN MUSS
  · Keine dieser Gegenproben löscht mehr als das Programm: Wo eine Bedingung an einem Löschen hängt (ein
    zurückgezogener Eintrag hält kein Kind), macht der eingebaute Fehler sie STRENGER — es bleibt mehr stehen.
    Die beiden aus §394, die mehr löschen (`VF150`, `VF151`), stehen weiter dort.

WAS HIER NICHT STEHT, UND WARUM
  · „Ein Nachtrag entsteht in dem Augenblick, in dem sein Eintrag zurückgezogen wird": Ob zwei Anfragen ohne die
    Sperre der Zeile zusammenstoßen, hängt am Augenblick. Die Sperre und das Nachsehen darunter hält der Wächter
    (VZ009, VZ010).
  · „Die Gruppe sieht den zurückgezogenen mit seinem alten Inhalt": Den gibt es nicht mehr — der Inhalt ist in
    der Datenbank gelöscht (VZ106), die Antwort könnte ihn gar nicht zeigen.
  · Wer überhaupt an einen Eintrag darf (ohne Dienst, ohne Anmeldung): `gruppenzugang` und `requireKita`, mit
    ihren Gegenproben seit §300/§301.
"""

VR = 'src/lib/kita/vorfall.ts'
VD = 'src/lib/kita/vorfalldaten.ts'
VO = 'src/app/api/kita/vorfaelle/route.ts'
VZR = 'src/app/api/kita/vorfaelle/[id]/zurueckziehen/route.ts'
LK = 'src/lib/kita/loeschkonzept.ts'
GE = 'src/lib/kita/geraet.ts'

_TESTS = 'src/lib/__tests__/'
_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}

# — die Regel —
_GRUND_LEER = '''  if (typeof wert !== 'string' || !wert.trim()) {
    return { ok: false, text: 'Bitte kurz begründen, warum der Eintrag zurückgezogen wird.' }
  }
'''
_FRIST = '  return e.eigen && e.jetzt.getTime() - e.eingetragenAm.getTime() <= VORFALL.rueckzugMinuten * 60_000\n'
_GESTERN_FORT = '  if (v.zurueckgezogen) return false\n'

_OHNE_GRUND = [(_GRUND_LEER, '''  if (typeof wert !== 'string') {
    return { ok: false, text: 'Bitte kurz begründen, warum der Eintrag zurückgezogen wird.' }
  }
''')]
_OHNE_FRIST = [(_FRIST, '  return e.eigen\n')]
_BLEIBT_IN_DER_LISTE = [(_GESTERN_FORT, '')]

# — das Schreiben —
_INHALT_GEHT = 'inhaltVerschluesselt: null, zurueckgezogenAm: new Date(), zurueckgezogenVon: e.von,'
_NACHTRAEGE_GEHEN = ('    const weg = await db.kindVorfallNachtrag.deleteMany({ where: { customerId: e.customerId, vorfallId: e.id } })\n'
                     '    return { ok: true, nachtraegeEntfernt: weg.count }\n')
_GLEICHE = 'const schonDa = gleiche.find(g => kitaEntschluesseln(g.inhaltVerschluesselt) === packung)'

_INHALT_BLEIBT = [(_INHALT_GEHT, 'zurueckgezogenAm: new Date(), zurueckgezogenVon: e.von,')]

# — die Schnittstelle —
_EINTRAG_HOLEN = '  const v = await vorfallHolen(k.customerId, params.id)\n  if (!v) return nichtDa()'
_SICHT = 'fuerGruppeSichtbar({ datum: v.datum, elternInformiert: v.elternInformiertAm !== null, zurueckgezogen: v.zurueckgezogenAm !== null }, heute)'
_WER_SIEHT = '  } else if (v.unitId !== eigeneGruppe\n    || !' + _SICHT + ') {\n'
_GRUND_PRUEFEN = "  const g = rueckzugPruefen(b.grund)\n  if (!g.ok) return fehler(g.text, 400, { feld: 'grund' })\n"
_PROTOKOLL = '''  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KindVorfall', entityId: v.id, customerId: k.customerId,
    details: { art: 'zurueckgezogen', nachtraegeEntfernt: r.nachtraegeEntfernt },
  })
'''
_NUR_LEITUNG = '''    if (!leitung) {
      return fehler('Alle Einträge zu einem Kind sieht die Leitung. Im Dienst steht hier, was heute für die Gruppe wichtig ist.',
        403, { grund: 'nur_leitung' })
    }
'''

# — das Löschkonzept —
_RESTLOS_ZAEHLT = 'const vorfaelle = await db.kindVorfall.count({ where: { kindId, zurueckgezogenAm: null } })'
_HAELT = 'if (await db.kindVorfall.count({ where: { kindId: kind.id, zurueckgezogenAm: null } }) > 0) continue'
_AUSKUNFT = 'return { datum: z.datum, um: z.um, eingetragenAm: z.eingetragenAm, zurueckgezogenAm: z.zurueckgezogenAm }'

_RESTLOS_ZAEHLT_ALLE = [(_RESTLOS_ZAEHLT, 'const vorfaelle = await db.kindVorfall.count({ where: { kindId } })')]
_HAELT_AUCH = [(_HAELT, 'if (await db.kindVorfall.count({ where: { kindId: kind.id } }) > 0) continue')]

# — die Wege des Geräts —
_WEG = lambda methode, pfad, wozu: "  { methode: '%s', pfad: '%s', wozu: '%s' },\n" % (methode, pfad, wozu)
_LESEN = _WEG('GET', '/api/kita/vorfaelle', 'nachsehen, was heute im Verbandbuch der Gruppe steht')
_FESTHALTEN = _WEG('POST', '/api/kita/vorfaelle', 'festhalten, dass Erste Hilfe geleistet wurde')
_ERGAENZEN = _WEG('POST', '/api/kita/vorfaelle/[id]', 'einen Eintrag im Verbandbuch ergänzen')
_ZURUECK = _WEG('POST', '/api/kita/vorfaelle/[id]/zurueckziehen', 'einen eben geschriebenen Eintrag zurückziehen')

VZM = [
  ('VZ001 Zurückziehen geht mit einer leeren Begründung', VR, _OHNE_GRUND),  # soll: ohne Begründung geht es nicht
  ('VZ002 Die Leitung ist an die halbe Stunde der Verfasserin gebunden', VR, [('  if (e.leitung) return true\n', '')]),  # soll: die Leitung darf es jederzeit
  ('VZ003 Die Frist ist eine Stunde', VR, [('  rueckzugMinuten: 30,\n', '  rueckzugMinuten: 60,\n')]),  # soll: wer den Eintrag geschrieben hat, eine halbe Stunde lang
  ('VZ004 Die Verfasserin darf es ohne Frist', VR, _OHNE_FRIST),  # soll: wer den Eintrag geschrieben hat, eine halbe Stunde lang
  ('VZ005 Eine Kollegin darf zurückziehen', VR, [(_FRIST, _FRIST.replace('return e.eigen && ', 'return '))]),  # soll: GEGENPROBE: eine Kollegin nie
  ('VZ006 Ein zurückgezogener von gestern bleibt in der Liste der Gruppe', VR, _BLEIBT_IN_DER_LISTE),  # soll: §395 einen zurückgezogenen sieht sie HEUTE noch
  ('VZ007 Beim Zurückziehen wird der Eintrag gelesen, bevor der Dienst geprüft ist', VZR,
   [('  let eigeneGruppe: string | null = null\n', '  const v = await vorfallHolen(k.customerId, params.id)\n  let eigeneGruppe: string | null = null\n'),
    (_EINTRAG_HOLEN, '  if (!v) return nichtDa()')]),  # soll: §395 beim Zurückziehen ebenso
  ('VZ008 Die Begründung wird verlangt, bevor feststeht, ob die Sitzung zurückziehen darf', VZR,
   [('  if (!rueckzugErlaubt({', _GRUND_PRUEFEN + '  if (!rueckzugErlaubt({'),
    ("      403, { grund: 'nicht_mehr' })\n  }\n" + _GRUND_PRUEFEN, "      403, { grund: 'nicht_mehr' })\n  }\n")]),  # soll: §395 beim Zurückziehen ebenso
  ('VZ009 Das Zurückziehen sperrt die Zeile nicht', VD, [('    await eintragSperren(db, e.id)\n', '')]),  # soll: §395 Ergänzen und Zurückziehen sperren die Zeile
  ('VZ010 Das Ergänzen sperrt die Zeile nicht', VD, [('    await eintragSperren(db, e.vorfall.id)\n', '')]),  # soll: §395 Ergänzen und Zurückziehen sperren die Zeile
  ('VZ011 Beim Zurückziehen bleibt der Inhalt stehen', VD, _INHALT_BLEIBT),  # soll: ein Eintrag wird ergänzt, nie überschrieben
  ('VZ012 Beim Zurückziehen kommt ein anderer Inhalt an die Stelle', VD, [(_INHALT_GEHT, "inhaltVerschluesselt: kitaVerschluesseln('{}'), zurueckgezogenAm: new Date(), zurueckgezogenVon: e.von,")]),  # soll: ein Eintrag wird ergänzt, nie überschrieben
]

VZG = [
  ('VZ301 Der Weg zum Zurückziehen fehlt in der Liste des Geräts', GE, [(_ZURUECK, '')]),  # soll: es sind genau sieben
  ('VZ302 Am Gerät gibt es einen Weg zum Löschen', GE, [(_ZURUECK, _ZURUECK + _WEG('DELETE', '/api/kita/vorfaelle/[id]', 'einen Eintrag löschen'))]),  # soll: es sind genau sieben
]

VZA = [
  ('VZ101 In der Antwort gilt jeder Eintrag als der eigene', VO, [('leitung, eigen: eingetragenVonId === userId,', 'leitung, eigen: true,')]),  # soll: In der Antwort steht, wer zurückziehen dürfte
  ('VZ102 Eine Kollegin zieht einen fremden Eintrag zurück', VZR, [('eigen: v.eingetragenVon === k.session.userId,', 'eigen: true,')]),  # soll: Die Kollegin zieht einen fremden Eintrag nicht zurück (403, nicht_mehr)
  ('VZ103 Zurückziehen geht mit einer Begründung aus Leerzeichen', VR, _OHNE_GRUND),  # soll: Ohne Begründung geht es nicht (400, Feld „grund")
  ('VZ104 Die Gruppe nebenan kommt an den Eintrag', VZR, [(_WER_SIEHT, '  } else if (!' + _SICHT + ') {\n')]),  # soll: Die Gruppe nebenan und die Leitung des anderen Hauses finden ihn nicht (404, 404)
  ('VZ105 Die Leitung des anderen Hauses zieht zurück', VZR, [('    if (!k.standortIds.includes(v.locationId)) return nichtDa()\n', '')]),  # soll: Die Gruppe nebenan und die Leitung des anderen Hauses finden ihn nicht (404, 404)
  ('VZ106 Beim Zurückziehen bleibt der Inhalt stehen', VD, _INHALT_BLEIBT),  # soll: Wer ihn geschrieben hat, zieht ihn zurück (200): Der Inhalt ist fort
  ('VZ107 Beim Zurückziehen bleiben die Nachträge stehen', VD, [(_NACHTRAEGE_GEHEN, '    return { ok: true, nachtraegeEntfernt: 0 }\n')]),  # soll: Wer ihn geschrieben hat, zieht ihn zurück (200): Der Inhalt ist fort
  ('VZ108 Die Begründung liegt unverschlüsselt', VD, [('rueckzugGrundVerschluesselt: kitaVerschluesseln(e.grund),', 'rueckzugGrundVerschluesselt: e.grund,')]),  # soll: Dabei steht, wer zurückgezogen hat und wann
  ('VZ109 Das Zurückziehen steht nicht im Änderungsprotokoll', VZR, [(_PROTOKOLL, '')]),  # soll: Das Zurückziehen steht im Änderungsprotokoll
  ('VZ110 Die Begründung steht im Änderungsprotokoll', VZR, [("details: { art: 'zurueckgezogen', nachtraegeEntfernt: r.nachtraegeEntfernt },", "details: { art: 'zurueckgezogen', grund: g.grund, nachtraegeEntfernt: r.nachtraegeEntfernt },")]),  # soll: Das Zurückziehen steht im Änderungsprotokoll
  ('VZ111 Die Begründung fehlt in der Antwort', VD, [('grund: kitaEntschluesseln(z.rueckzugGrundVerschluesselt) }', 'grund: null }')]),  # soll: Die Gruppe sieht ihn heute noch — als zurückgezogen
  ('VZ112 Ein Eintrag lässt sich ein zweites Mal zurückziehen', VD, [("    if (stand.zurueckgezogenAm) return { ok: false, grund: 'schon_zurueckgezogen' }\n", '')]),  # soll: Ein zweites Mal geht es nicht (409, schon_zurueckgezogen)
  ('VZ113 Ein zurückgezogener Eintrag lässt sich ergänzen', VD, [("    if (stand.zurueckgezogenAm) return { ok: false, grund: 'zurueckgezogen' }\n", '')]),  # soll: Ein zurückgezogener Eintrag lässt sich nicht mehr ergänzen (409, zurueckgezogen)
  ('VZ114 Ein zurückgezogener Eintrag gilt als „derselbe"', VD, [(_GLEICHE, 'const schonDa = gleiche.find(g => g.inhaltVerschluesselt === null || kitaEntschluesseln(g.inhaltVerschluesselt) === packung)')]),  # soll: Derselbe Vorfall danach noch einmal eingetragen ist ein NEUER Eintrag (201)
  ('VZ115 Die Verfasserin zieht ohne Frist zurück', VR, _OHNE_FRIST),  # soll: Nach einunddreißig Minuten zieht auch die Verfasserin nicht mehr zurück
  ('VZ116 Die Frist ist eine Viertelstunde', VR, [('  rueckzugMinuten: 30,\n', '  rueckzugMinuten: 15,\n')]),  # soll: GEGENPROBE: Nach neunundzwanzig Minuten geht es noch (200)
  ('VZ117 Ein zurückgezogener von gestern bleibt in der Liste der Gruppe', VR, _BLEIBT_IN_DER_LISTE),  # soll: Die Leitung zieht einen Eintrag von gestern zurück (200)
  ('VZ118 Beim Kind sieht die Leitung den zurückgezogenen nicht mehr', VD, [('where: { customerId, kindId }, orderBy: NEUESTE_ZUERST', 'where: { customerId, kindId, zurueckgezogenAm: null }, orderBy: NEUESTE_ZUERST')]),  # soll: Beim Kind sieht die Leitung ihn weiter
  ('VZ119 Auch ein zurückgezogener Eintrag verhindert das restlose Entfernen', LK, _RESTLOS_ZAEHLT_ALLE),  # soll: dessen einziger Eintrag ZURÜCKGEZOGEN ist, lässt sich entfernen (200)
  ('VZ120 Die Zeile ohne Inhalt bleibt liegen, wenn ihr Kind restlos entfernt wird', LK, [('    await db.kindVorfall.deleteMany({ where: { kindId } })\n', '')]),  # soll: dessen einziger Eintrag ZURÜCKGEZOGEN ist, lässt sich entfernen (200)
  ('VZ121 Die Auskunft nennt die Begründung des Zurückziehens', LK, [(_AUSKUNFT, _AUSKUNFT[:-2] + ', grund: kitaEntschluesseln(z.rueckzugGrundVerschluesselt) }')]),  # soll: In der Auskunft steht von einem zurückgezogenen Eintrag nur
  ('VZ122 Auch ein zurückgezogener Eintrag hält das ehemalige Kind', LK, _HAELT_AUCH),  # soll: Ein ZURÜCKGEZOGENER Eintrag hält kein Kind
  ('VZ123 Die Zeile ohne Inhalt bleibt liegen, wenn der Lauf ihr Kind löscht', LK, [('        await db.kindVorfall.deleteMany({ where: { kindId: kind.id } })\n', '')]),  # soll: Ein ZURÜCKGEZOGENER Eintrag hält kein Kind
]

VZU = [
  ('VZ201 Der Weg zum Festhalten ist am Gerät zu', GE, [(_FESTHALTEN, '')]),  # soll: Am Gerät lässt sich ein Vorfall festhalten (201)
  ('VZ202 Der Weg zum Lesen ist am Gerät zu', GE, [(_LESEN, '')]),  # soll: Was heute im Verbandbuch der Gruppe steht, geht auf (200)
  ('VZ203 Am Gerät gibt es alle Einträge eines Kindes', VO, [(_NUR_LEITUNG, '')]),  # soll: Alle Einträge EINES Kindes gibt es am Gerät nicht (403, nur_leitung)
  ('VZ204 Der Weg zum Nachtragen ist am Gerät zu', GE, [(_ERGAENZEN, '')]),  # soll: Nachtragen (201) und den eben geschriebenen Eintrag zurückziehen (200) gehen am Gerät
  ('VZ205 Der Weg zum Zurückziehen ist am Gerät zu', GE, [(_ZURUECK, '')]),  # soll: Nachtragen (201) und den eben geschriebenen Eintrag zurückziehen (200) gehen am Gerät
]

RUNDEN = {
  'vzm': (['npx', 'vitest', 'run', _TESTS + 'kita-vorfall.test.ts'], VZM, {}, 'modul'),
  'vzg': (['npx', 'vitest', 'run', _TESTS + 'kita-gruppengeraet.test.ts'], VZG, {}, 'modul'),
  'vza': (['node', '--env-file=.env', 'pruefungen/az-kita-vorfall.mjs'], VZA, _SOFORT, 'lauf'),
  'vzu': (['node', '--env-file=.env', 'pruefungen/au-kita-gruppengeraet.mjs'], VZU, _SOFORT, 'lauf'),
}
