# -*- coding: utf-8 -*-
r"""§397 Die Gegenproben zum Verbandbuch in der Kinderakte (die Sicht der Leitung) — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL.

Eine Runde, mit Absicht klein:
  · `vab` im Browser (`browser/kita-verbandbuch.mjs`), endet am ersten roten Check — VA001–VA003

WARUM NUR DREI
Wer alles zu einem Kind lesen darf (nur die Leitung, nur ihre Häuser), und wer für welchen Tag festhält, entscheidet
der Server; die Gegenproben dazu stehen in §394 (`VF110`, `VF114`, `VF120`). Die Seite fügt drei Dinge hinzu, und zu
jedem steht hier eine: Sie fragt nach dem KIND, sie schickt den TAG mit, und sie rät keine Uhrzeit.
"""

VB = 'src/components/kita/Verbandbuch.tsx'
_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}

VAB = [
  ('VA001 In der Akte fragt das Fenster nicht nach dem Kind', VB, [("      if (kindId) frage.set('kindId', kindId)\n", "      if (kindId && unitId) frage.set('kindId', kindId)\n")]),  # soll: Sie öffnet das Verbandbuch des Kindes (200)
  ('VA002 Mit dem Tag bleibt die vorbelegte Uhrzeit stehen', VB, [("onChange={e => { setWann(e.target.value); if (e.target.value !== tag) setUm('') }}", 'onChange={e => { setWann(e.target.value) }}')]),  # soll: Mit dem Tag geht die vorbelegte Uhrzeit
  ('VA003 Das Formular schickt den Tag nicht mit', VB, [('      ...(mitTag ? { tag: wann } : {}),\n', '')]),  # soll: Die Leitung trägt für gestern nach (201)
]

RUNDEN = {
  'vab': (['node', '--env-file=.env', 'pruefungen/browser/kita-verbandbuch.mjs'], VAB, _SOFORT, 'lauf'),
}
