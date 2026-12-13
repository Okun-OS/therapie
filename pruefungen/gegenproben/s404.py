# -*- coding: utf-8 -*-
r"""§404 Die Gegenproben zum zweiten Teil des Durchprüfens — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL.

Drei Runden, alle am laufenden Programm, jede endet am ersten roten Check:
  · `pua` (`e-kommunikation.mjs`) — die Anmeldung eines Browsers für Mitteilungen: wer anmelden darf, welche
    Adresse geht, die Höchstzahl, das Aussortieren vor dem Versand. PU01 bis PU04.
  · `sla` (`a8-standort-loeschen.mjs`) — einen Standort löschen: SL01 bis SL04.
  · `mdb` (`browser/kita-heimweg.mjs`) — der Klick auf eine Meldung: MD01.

ZWEI GEGENPROBEN LÖSCHEN MEHR ALS DAS PROGRAMM (`LOESCHT_MEHR`)
`SL01` nimmt dem Löschen eines Standorts die Frage, was an ihm hängt; `SL03` zählt die Kinder zu den
Einstellungen, die mitgehen. Beide löschen dann wirklich — wenn auch nur an den Standorten, die die Prüfung selbst
angelegt hat. Der Läufer fährt sie nur gegen eine Datenbank, die `therapie_ci_…` heißt.

WAS HIER NICHT STEHT, UND WARUM
  · Dass eine unzulässige Adresse nicht AUFGERUFEN wird: In keiner Prüfumgebung ist der Versand eingerichtet, es
    wird dort nie etwas aufgerufen. `PU04` zeigt nur, dass die Zeile beim Versand entfernt wird; die Reihenfolge
    (erst aussortieren, dann aufrufen) hält der Wächter `push-geraete.test.ts`.
  · Die Regel selbst, welche Adresse zulässig ist (`endpunktPruefen`): Ihre Gegenproben stehen bei §375.
  · Die Einteilung jeder einzelnen Tabelle in „geht mit" und „hält auf": `SL03` verschiebt EINE; die Liste als
    Ganzes hält der Wächter `standort-loeschen.test.ts` wörtlich fest.
"""

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
PS = 'src/app/api/push/subscribe/route.ts'
PV = 'src/lib/push.ts'
SL = 'src/lib/standort-loeschen.ts'
EN = 'src/lib/entities.ts'
TC = 'src/lib/toast-context.tsx'

PUA = [
  ('PU01 Wer an die Daten einer Person darf, meldet auch sein Gerät für sie an (so stand es bis §404)', PS,
   [("""  if (!session.employeeId || roh.employeeId !== session.employeeId) {
    return NextResponse.json({ error: 'Ein Gerät lässt sich nur für die eigene Person anmelden.' }, { status: 403 })
  }
  const employeeId = session.employeeId
""", """  if (session.role === 'employee' && roh.employeeId !== session.employeeId) {
    return NextResponse.json({ error: 'Ein Gerät lässt sich nur für die eigene Person anmelden.' }, { status: 403 })
  }
  const employeeId = roh.employeeId
""")]),  # soll: §404 Die LEITUNG kann ihr Gerät NICHT für eine Beschäftigte ihres Standorts anmelden
  ('PU02 Jede Adresse wird angenommen, solange eine dasteht (so stand es bis §404)', PS,
   [("""  const p = aboPruefen(roh.subscription)
""", """  const s404 = roh.subscription as { endpoint: string; keys?: { p256dh: string; auth: string } }
  const p = { ok: true as const, abo: { endpoint: String(s404.endpoint), p256dh: String(s404.keys?.p256dh), auth: String(s404.keys?.auth) } } as ReturnType<typeof aboPruefen>
""")]),  # soll: §404 Zehn Adressen, die kein Browser liefert, werden abgelehnt
  ('PU03 Keine Höchstzahl: Das elfte Gerät kommt dazu', PS,
   [('  if (alle.length > BESCHAEFTIGTE_GERAETE_HOECHSTENS) {', '  if (alle.length > 100000) {')]),  # soll: §404 Nach elf weiteren Geräten stehen bei Anna ZEHN
  ('PU04 Vor dem Versand wird nicht aussortiert: Was in der Tabelle steht, bleibt und gilt', PV,
   [('  const unzulaessig = gespeichert.filter(sub => !endpunktPruefen(sub.endpoint).ok)',
     '  const unzulaessig = gespeichert.filter(() => false)')]),  # soll: §404 Die untergeschobene Zeile … ist beim Versand ENTFERNT worden
]

SLA = [
  ('SL01 Gelöscht wird, auch wenn etwas am Standort hängt (so stand es bis §404)', SL,
   [("    if (haengt.length > 0) return { ok: false, grund: 'haengt', name: standort.name, haengt } as const",
     "    if (haengt.length > 100000) return { ok: false, grund: 'haengt', name: standort.name, haengt } as const")]),  # soll: Hängt EIN Kind am Standort, wird er NICHT gelöscht
  ('SL02 Die Einstellungen gehen nicht mit: Nur die Zeile des Standorts verschwindet', SL,
   [('      const { count } = await tabelle(tx, t).deleteMany({ where: { locationId } })',
     '      const { count } = { count: 0 }')]),  # soll: GEGENPROBE: Ohne das Kind geht derselbe Standort (200) — und der Dienst geht mit ihm
  ('SL03 Die Kinder zählen zu den Einstellungen und gehen mit', SL,
   [("""  'ChatRaum', 'PlanningSession',
]""", """  'ChatRaum', 'PlanningSession', 'Kind',
]""")]),  # soll: Hängt EIN Kind am Standort, wird er NICHT gelöscht
  ('SL04 Die Übersicht des Betreibers liest die gespeicherten Zähler ab (so stand es bis §404)', EN,
   [('  return kundenGezaehlt(rows.map(toCustomer))', '  return rows.map(toCustomer)')]),  # soll: Die Übersicht des Betreibers ZÄHLT
]
LOESCHT_MEHR = {'SL01', 'SL03'}

MDB = [
  ('MD01 Ein Klick auf die Meldung tut nichts (so stand es bis §404)', TC,
   [("""                if (auswahl && !auswahl.isCollapsed && e.currentTarget.contains(auswahl.anchorNode)) return
                removeToast(toast.id)
""", """                if (auswahl && !auswahl.isCollapsed && e.currentTarget.contains(auswahl.anchorNode)) return
""")]),  # soll: §404 Der erste Klick dorthin nimmt die MELDUNG weg
]

RUNDEN = {
  'pua': (['node', '--env-file=.env', 'pruefungen/e-kommunikation.mjs'], PUA, _SOFORT, 'lauf'),
  'sla': (['node', '--env-file=.env', 'pruefungen/a8-standort-loeschen.mjs'], SLA, _SOFORT, 'lauf'),
  'mdb': (['node', '--env-file=.env', 'pruefungen/browser/kita-heimweg.mjs'], MDB, _SOFORT, 'lauf'),
}
