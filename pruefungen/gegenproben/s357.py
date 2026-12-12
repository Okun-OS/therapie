# -*- coding: utf-8 -*-
"""§357 Die Gegenproben zur Fassung des Heimwegs — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen Grund ist
nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Vier Runden: `fm` an den Modultests und Wächtern, `fa` und `fp` an den Schnittstellen (`am-kita-heimweg`,
`ap-kita-erklaerung`), `fb` im Browser. Die drei letzten brauchen den laufenden Server.

DERSELBE FEHLER IN MEHREREN RUNDEN
Mit Absicht: Der Wächter liest den Quelltext, die Schnittstelle fragt den Server, der Browser sieht den Bildschirm.
Ein Fehler, den nur der Wächter fängt, wäre einer, den man durch Umformulieren an ihm vorbeibekommt.

WAS HIER NICHT STEHT, UND WARUM
Dass der Vergleich UNTER der Sperre steht und nicht davor, lässt sich nicht mit einem Ersetzen verschieben — `F22`
liest die Fassung stattdessen VOR der Sperre und vergleicht mit diesem alten Wert; das fängt der Check mit den
sechs gleichzeitigen Speichervorgängen. Er hängt an der Gleichzeitigkeit: Kommen die sechs einmal ganz
hintereinander an, bliebe der Fehler in diesem einen Lauf unbemerkt. Die Reihenfolge selbst hält der Wächter fest.

`F14` (die Maske schickt die jüngste Fassung der Akte statt der, mit der sie gefüllt wurde) steht NUR in der Runde
`fm`. Im Browser fällt der Fehler nicht auf, solange der Knopf sperrt: In jedem Augenblick, in dem sich speichern
lässt, sind beide Fassungen gleich. Ein Check, der den Knopf von Hand entsperrte, war rot, ohne dass etwas falsch
war — React verwirft den Klick auf einen Knopf, den es für gesperrt hält. Den zweiten Riegel hält der Wächter.
"""

FA = 'src/lib/kita/heimwegfassung.ts'
ED = 'src/lib/kita/erklaerungsdaten.ts'
RH = 'src/app/api/kita/kinder/[id]/heimweg/route.ts'
RK = 'src/app/api/kita/kinder/[id]/route.ts'
KH = 'src/components/kita/Kinderheimweg.tsx'

_ZEILE = "    .map(z => JSON.stringify([z.wochentag, z.um, z.art, z.hinweis || null]))\n"
_VERLANGT = "  if (!istFassung(roh.fassung)) {"
_VERGLEICH = "    if (gesehen !== await heimwegFassungLesen(db, kind.id)) {"
_NACHLADEN = "      if (r.body.grund === 'inzwischen_geaendert') await onGespeichert()\n"

# Was mehrere Runden brauchen.
_F11 = ('F11 Route: die Fassung wird nicht verlangt', RH, [(_VERLANGT, "  if (false) {")])
_F12 = ('F12 Route: gespeichert wird, ohne die Fassung zu vergleichen', RH, [(_VERGLEICH, "    if (false) {")])
_F13 = ('F13 Akte: die Fassung wird aus den rohen Zeilen gerechnet (Hinweis verschlüsselt)', RK,
        [("    heimwegFassung: heimwegFassung(heimwegzeilen),\n",
          "    heimwegFassung: heimwegFassung(heimweg.map(h => ({ wochentag: h.wochentag, um: h.um, art: h.art, hinweis: h.hinweisVerschluesselt }))),\n")])
_F14 = ('F14 Maske: schickt die jüngste Fassung der Akte statt der, mit der sie gefüllt wurde', KH,
        [("        body: JSON.stringify({ heimweg: woche, fassung: gelesen }),", "        body: JSON.stringify({ heimweg: woche, fassung }),")])
_F15 = ('F15 Maske: merkt nie, dass die Akte anders ist', KH, [("  const veraltet = fassung !== gelesen\n", "  const veraltet = fassung !== fassung\n")])
_F16 = ('F16 Maske: „Speichern" bleibt frei, obwohl die Akte anders ist', KH,
        [('disabled={veraltet} onClick={() => void speichern()} data-kita="heimweg-speichern"', 'onClick={() => void speichern()} data-kita="heimweg-speichern"')])
_F17 = ('F17 Maske: nach der Ablehnung werden die Zeilen von selbst ersetzt — das Getippte ist weg', KH,
        [(_NACHLADEN, "      if (r.body.grund === 'inzwischen_geaendert') { await onGespeichert(); setStand(n => n + 1) }\n")])
_F18 = ('F18 Maske: nach der Ablehnung lädt die Akte nicht nach', KH, [(_NACHLADEN, '')])
_F19 = ('F19 Maske: „Neu einlesen" übernimmt nur die Fassung und lässt die alten Zeilen stehen', KH,
        [("onClick={() => setStand(n => n + 1)}>Neu einlesen", "onClick={() => setGelesen(fassungAktuell.current)}>Neu einlesen")])
_F20 = ('F20 Lesen: die Fassung auf dem Server wird mit dem verschlüsselten Hinweis gerechnet', ED,
        [("    wochentag: z.wochentag, um: z.um, art: z.art, hinweis: kitaEntschluesseln(z.hinweisVerschluesselt),\n  })))\n",
          "    wochentag: z.wochentag, um: z.um, art: z.art, hinweis: z.hinweisVerschluesselt,\n  })))\n")])
_F21 = ('F21 Antwort: nennt die alte Fassung statt der neuen', RH, [("    fassung: heimwegFassung(p.woche),\n", "    fassung: gesehen,\n")])
_F22 = ('F22 Route: die Fassung wird VOR der Sperre gelesen und mit diesem alten Wert verglichen', RH,
        [("  const gesehen = roh.fassung\n", "  const gesehen = roh.fassung\n  const vorab = await heimwegFassungLesen(prisma, kind.id)\n"),
         (_VERGLEICH, "    if (gesehen !== vorab) {")])

FM = [
  ('F01 Fassung: die Reihenfolge der Zeilen zählt', FA, [("    .sort((a, b) => a.wochentag - b.wochentag)\n", '')]),  # soll: gleich, in welcher Reihenfolge die Zeilen kommen
  ('F02 Fassung: sortiert wird das übergebene Feld selbst', FA, [("  const text = [...zeilen]\n", "  const text = (zeilen as Fassungszeile[])\n")]),  # soll: sortiert wird eine Abschrift
  ('F03 Fassung: der Hinweis zählt nicht', FA, [(_ZEILE, "    .map(z => JSON.stringify([z.wochentag, z.um, z.art]))\n")]),  # soll: JEDES Feld zählt
  ('F04 Fassung: die Art zählt nicht', FA, [(_ZEILE, "    .map(z => JSON.stringify([z.wochentag, z.um, z.hinweis || null]))\n")]),  # soll: JEDES Feld zählt
  ('F05 Fassung: die Uhrzeit zählt nicht', FA, [(_ZEILE, "    .map(z => JSON.stringify([z.wochentag, z.art, z.hinweis || null]))\n")]),  # soll: JEDES Feld zählt
  ('F06 Fassung: der Wochentag zählt nicht', FA, [(_ZEILE, "    .map(z => JSON.stringify([z.um, z.art, z.hinweis || null]))\n")]),  # soll: JEDES Feld zählt
  ('F07 Fassung: ein leerer Hinweis ist etwas anderes als keiner', FA, [(_ZEILE, "    .map(z => JSON.stringify([z.wochentag, z.um, z.art, z.hinweis ?? null]))\n")]),  # soll: kein Hinweis ist kein Hinweis
  ('F08 Fassung: die Felder werden nur aneinandergehängt', FA, [(_ZEILE, "    .map(z => [z.wochentag, z.um, z.art, z.hinweis || ''].join('|'))\n")]),  # soll: kann sich nicht als zweite Zeile ausgeben
  ('F09 Fassung: „nichts" und die Woche werden auf sechs Zeichen gekürzt', FA, [(".digest('hex').slice(0, 16)", ".digest('hex').slice(0, 6)")]),  # soll: ist sechzehn Zeichen
  ('F10 istFassung: nimmt auch Großbuchstaben', FA, [("/^[0-9a-f]{16}$/.test(wert)", "/^[0-9a-f]{16}$/i.test(wert)")]),  # soll: istFassung nimmt genau sechzehn kleine Hex-Zeichen
  ('F10b istFassung: nimmt auch längere Zeichenketten', FA, [("/^[0-9a-f]{16}$/.test(wert)", "/^[0-9a-f]{16}/.test(wert)")]),  # soll: istFassung nimmt genau sechzehn kleine Hex-Zeichen
  ('F10c istFassung: nimmt alles, was sich in eine Zeichenkette wandeln lässt', FA, [("  return typeof wert === 'string' && /^[0-9a-f]{16}$/.test(wert)", "  return /^[0-9a-f]{16}$/.test(String(wert))")]),  # soll: istFassung nimmt genau sechzehn kleine Hex-Zeichen
  _F11,  # soll: die Route verlangt die Fassung, bevor sie die Sperre nimmt
  _F12,  # soll: die Route verlangt die Fassung, bevor sie die Sperre nimmt (… vergleicht sie UNTER der Sperre)
  _F13,  # soll: die Akte gibt die Fassung GENAU der Zeilen heraus
  _F14,  # soll: schickt die Fassung, mit der er GEFÜLLT wurde
  _F15,  # soll: sperrt „Speichern", solange Akte und Zeilen auseinanderliegen
  _F16,  # soll: sperrt „Speichern", solange Akte und Zeilen auseinanderliegen
  _F17,  # soll: sperrt „Speichern" … (nach einer Ablehnung bleiben die Zeilen stehen)
  _F18,  # soll: sperrt „Speichern" … (nach einer Ablehnung lädt die Akte nach)
  _F19,  # soll: schickt die Fassung, mit der er GEFÜLLT wurde (setGelesen nur an einer Stelle)
  _F20,  # soll: mit dem ENTSCHLÜSSELTEN Hinweis
  _F21,  # soll: die Route verlangt die Fassung … (die Antwort nennt die neue Fassung)
]

FA_RUNDE = [
  _F11,  # soll: Ohne Fassung und mit einer, die keine ist: 400
  _F12,  # soll: Sechs Speichervorgänge im selben Augenblick — er steht VOR dem eigentlichen Check; ohne Sofort-Ende sind es fünf rote, darunter beide „KERN: … vom alten Stand aus"
  _F13,  # soll: Der Träger speichert Annas Woche neu — der erste Check, der über eine Woche MIT Hinweis hinweg speichert: Die Fassung der Akte passt dann nicht zu der des Servers
  _F20,  # soll: Der Träger speichert Annas Woche neu — derselbe Grund von der anderen Seite
  _F21,  # soll: Mit der Fassung der leeren Akte: 200 — die Antwort nennt die neue
  _F22,  # soll: Sechs Speichervorgänge im selben Augenblick
]

FP = [
  _F12,  # soll: KERN: Die Leitung hatte Annas Akte schon vorher offen
]

FB = [
  _F12,  # soll: KERN: Die Leitung speichert von der alten Abschrift aus
  _F15,  # soll: Darunter steht, was die Akte JETZT hält
  _F16,  # soll: Darunter steht, was die Akte JETZT hält („Speichern" ist gesperrt)
  _F17,  # soll: KERN: Die Leitung speichert von der alten Abschrift aus … und der Grund steht da — mit dem Neufüllen verschwindet zuerst die Meldung (und dann, was eingetippt war)
  _F18,  # soll: Darunter steht, was die Akte JETZT hält
  _F19,  # soll: „Neu einlesen" ersetzt die Zeilen
]

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'fm': (['npx', 'vitest', 'run', 'src/lib/__tests__/kita-heimweg.test.ts'], FM, {}, 'modul'),
  'fa': (['node', '--env-file=.env', 'pruefungen/am-kita-heimweg.mjs'], FA_RUNDE, _SOFORT, 'lauf'),
  'fp': (['node', '--env-file=.env', 'pruefungen/ap-kita-erklaerung.mjs'], FP, _SOFORT, 'lauf'),
  'fb': (['node', '--env-file=.env', 'pruefungen/browser/kita-heimweg.mjs'], FB, _SOFORT, 'lauf'),
}
