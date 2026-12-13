# -*- coding: utf-8 -*-
r"""§398 Die Gegenproben zum Verbandbuch eines Hauses — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL.

Zwei Runden, mit Absicht klein — nur zu der Frage, WER das Buch lesen darf und WAS darin steht:
  · `hba` am Server (`az-kita-vorfall.mjs`), endet am ersten roten Check — HB001–HB005
  · `hbu` am Gruppengerät (`au-kita-gruppengeraet.mjs`), ebenso — HB101

WAS HIER FEHLT, UND WARUM
Das Blatt selbst (Schrift, Umbruch, was im Druck fehlt) hat keine Gegenprobe: Ein Fehler dort ist zu sehen und tut
niemandem weh. Dass das Buch den Inhalt eines zurückgezogenen Eintrags nicht zeigt und das Konto nicht nennt, liegt
an Stellen, die es mit den anderen Sichten teilt — die Gegenproben dazu stehen in §394 und §395.
"""

VO = 'src/app/api/kita/vorfaelle/route.ts'
VD = 'src/lib/kita/vorfalldaten.ts'
_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}

_ABSAGE = """    if (!leitung) {
      return fehler('Das Verbandbuch eines Hauses sieht die Leitung. Im Dienst steht hier, was heute für die Gruppe wichtig ist.',
        403, { grund: 'nur_leitung' })
    }
"""
_HAUS_UND_JAHR = "where: { customerId, locationId, datum: { gte: `${jahr}-01-01`, lte: `${jahr}-12-31` } },"

HBA = [
  ('HB001 Die Fachkraft bekommt das Buch ihres Hauses', VO, [(_ABSAGE, '')]),  # soll: Die Fachkraft bekommt das Buch nicht (403, nur_leitung)
  ('HB002 Die Leitung liest das Buch eines fremden Hauses', VO, [('const ort = k.standortIds.includes(locationId)', 'const ort = locationId.length > 0')]),  # soll: Die Leitung des Hauses nebenan auch nicht
  ('HB003 Im Buch stehen die Einträge aller Häuser des Trägers', VD, [(_HAUS_UND_JAHR, "where: { customerId, datum: { gte: `${jahr}-01-01`, lte: `${jahr}-12-31` } },")]),  # soll: Die Leitung bekommt das Buch ihres Hauses für ein Jahr
  ('HB004 Im Buch stehen alle Jahre', VD, [(_HAUS_UND_JAHR, 'where: { customerId, locationId },')]),  # soll: Die Leitung bekommt das Buch ihres Hauses für ein Jahr
  ('HB005 Der Abruf des Buchs steht nicht im Zugriffsprotokoll', VO, [("    await zugriffFesthalten(k, 'verbandbuch')\n", '')]),  # soll: Der Abruf steht EINMAL im Zugriffsprotokoll
]

HBU = [
  ('HB101 Am Gruppengerät gibt es das Buch des Hauses', VO, [(_ABSAGE, '')]),  # soll: §398 Das Verbandbuch des ganzen Hauses auch nicht (403, nur_leitung)
]

RUNDEN = {
  'hba': (['node', '--env-file=.env', 'pruefungen/az-kita-vorfall.mjs'], HBA, _SOFORT, 'lauf'),
  'hbu': (['node', '--env-file=.env', 'pruefungen/au-kita-gruppengeraet.mjs'], HBU, _SOFORT, 'lauf'),
}
