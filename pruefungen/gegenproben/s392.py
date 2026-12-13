# -*- coding: utf-8 -*-
r"""§392 Die Gegenproben zum Chip in der Kinderakte und am Tablet der Gruppe (die Seiten) — eingebunden von
`laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Tests oder Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen
Grund ist nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Drei Runden:
  · `cbm` an der Regel des Lesegeräts und an den Wächtern über den Quelltext der Seiten
    (`kita-chipleser.test.ts`) — CB001–CB025
  · `cbb` im Browser (`browser/kita-chip.mjs`), endet am ersten roten Check — CB101–CB125
  · `cbz` im Browser, der GANZE Lauf — CB301, CB302 (siehe unten)

WAS MAN BEIM LESEN WISSEN MUSS
  · Ein Lesegerät wird im Browser nachgestellt: alle Tasten in einem Zug, vier Tausendstelsekunden auseinander.
    Dass die Schwelle genau ein Zwanzigstel einer Sekunde ist, hält der Test an der Regel (CB001, CB002) — im
    Browser zeigt sich nur „schnell" gegen „von Hand".
  · Die beiden Checks am Ende der Browser-Prüfung fassen über den ganzen Lauf zusammen und können nie der ERSTE
    rote sein. Für sie gibt es die Runde `cbz` ohne „endet am ersten roten Check": Dort gilt die Gegenprobe als
    gefunden, wenn der genannte Check UNTER den roten ist — von Hand nachzulesen.
  · „Keine Seite hat einen Fehler geworfen" sieht NICHT jeden Fehler: Auf einer Seite mit gestellter Uhr (das
    Tablet dieser Prüfung) kommt einer, der in einem Zeitgeber geworfen wird, bei der Prüfung nicht an — die
    gestellte Uhr schluckt ihn. Die erste Fassung von CB302 warf so und blieb unbemerkt; nachgemessen mit einer
    leeren Seite (ohne Uhr kommt er an, mit Uhr nicht, eine abgelehnte Zusage in beiden Fällen). CB302 lehnt
    jetzt eine Zusage ab. Was der Check NICHT sieht, steht in `pruefungen/README.md`.

WAS HIER NICHT STEHT, UND WARUM
  · Ein Chip, der vorgehalten wird, während jemand in einem Eingabefeld schreibt: Die Seite schluckt dann nur
    das Enter am Ende. Im Browser ist das nicht hergestellt (das Feld, in dem die Prüfung tippen könnte, schickt
    mit Enter ohnehin nichts ab — der Check könnte nicht rot werden). Es gibt den Wächter (CB019).
  · Das Gruppenbuch („mit dem Chip gemeldet" neben der Uhrzeit): Die Browser-Prüfung öffnet es nicht. Wächter
    (CB024).
  · Dass die Nummer nirgends auf der Seite stehen bleibt: Sie steht in keinem Zustand der Seite, nur in der
    Anfrage. Wächter (CB020); im Browser lesen zwei Checks den Bildschirm nach ihr ab.
  · Ein echtes Lesegerät.
"""

LE = 'src/lib/kita/chipleser.ts'
GG = 'src/components/kita/Gruppengeraet.tsx'
KC = 'src/components/kita/Kinderchip.tsx'
GL = 'src/components/kita/Gruppenliste.tsx'
GB = 'src/components/kita/Gruppenbuch.tsx'

_TESTS = 'src/lib/__tests__/'
_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}

# ── die Regel ───────────────────────────────────────────────────────────────
_PAUSE = 'export const LESER_PAUSE_MS = 50'
_SCHWELLE = "if (taste === 'Enter' && frisch && zeichen(frisch).length >= CHIP_MIN) {"
_FRISCH = 'const frisch = puffer && um - puffer.zuletzt <= LESER_PAUSE_MS ? puffer : null'
_ZEICHEN = "const zeichen = (p: Leserpuffer): string => p.tasten.filter(istLeserzeichen).join('')"
_HALTBAR = "const haltbar = (taste: string): boolean => istLeserzeichen(taste) || taste === 'Shift'"
_ALPHABET = 'export const istLeserzeichen = (taste: string): boolean => /^[0-9A-Za-z]$/.test(taste)'
_ENTER = "return taste === 'Enter' && lesertaste(puffer, taste, um).chip !== null"
_SONST = 'return { weiter: [...abgelaufen, ...(frisch?.tasten ?? [])], puffer: null, chip: null }'

# ── die Seite des Tablets ───────────────────────────────────────────────────
_STILL = "body: JSON.stringify({ nummer }),\n      }, true)"
_ZEIGT = '    setChip(bild)\n'
_VERSCHWINDET = '    chipWeg.current = setTimeout(() => setChip(null), CHIPBILD_MS)\n'
_SICHT = "if (sicht.current !== 'gesperrt' && sicht.current !== 'offen') return"
_NICHTS_ZU_TUN = '      if (!haelt && !puffer) return\n'
_SCHLUCKT = '      if (haelt) { e.preventDefault(); e.stopImmediatePropagation() }\n'
_PAUSE_UM = 'pause = setTimeout(() => { const t = leserpause(puffer); puffer = null; pause = null; weiter(t) }, LESER_PAUSE_MS)'
_IM_FELD = "        if (s.chip) { e.preventDefault(); e.stopImmediatePropagation(); void chipSendenRef.current(s.chip) }\n        return\n"
_FELD = 'const imFeld = ziel instanceof HTMLElement && (ziel.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(ziel.tagName))'

# ── die Akte ────────────────────────────────────────────────────────────────
_ERSETZEN = "const r = await schicke('PUT', { nummer: p.nummer, ...(chip && ersetzt ? { ersetzen: true } : {}) })"
_GEPRUEFT = '    if (!p.ok) { setMeldung(p.text); return }\n'
_NACHLADEN = "      if (r.body.grund === 'hat_schon') await onGespeichert()\n"
_FRAGT = '    if (!window.confirm(`Den Chip von ${vorname} wegnehmen?'

# ── die Texte ───────────────────────────────────────────────────────────────
_ZEILE = "const wo = offen.kommenQuelle === 'tuer' ? 'an der Tür' : offen.kommenQuelle === 'chip' ? 'mit dem Chip' : 'von den Eltern'"
_TITEL = "return vomChip === 0 ? 'Von den Eltern gemeldet' : vomChip === kinder.length ? 'Mit dem Chip gemeldet' : 'Gemeldet'"
_HINWEIS = "    ? '' : 'von den Eltern '\n"
_BLATT = "{offen?.kommenQuelle === 'chip'\n"
_HEUTE = "{a.kommenQuelle === 'chip' ? 'mit dem Chip' : 'von Eltern'}, unbestätigt"
_BUCH = "  else if (a.kommenQuelle === 'chip') z.push('mit dem Chip gemeldet')\n"

_NIE_STILL = [(_STILL, "body: JSON.stringify({ nummer }),\n      }, false)")]
_OHNE_ERSETZEN = [(_ERSETZEN, "const r = await schicke('PUT', { nummer: p.nummer })")]
_IMMER_ERSETZEN = [(_ERSETZEN, "const r = await schicke('PUT', { nummer: p.nummer, ersetzen: true })")]
_ZEILE_ELTERN = [(_ZEILE, "const wo = offen.kommenQuelle === 'tuer' ? 'an der Tür' : 'von den Eltern'")]
_TITEL_ELTERN = [(_TITEL, "return vomChip === 0 || kinder.length > 0 ? 'Von den Eltern gemeldet' : 'Gemeldet'")]
_HINWEIS_ELTERN = [(_HINWEIS, "    ? 'von den Eltern ' : 'von den Eltern '\n")]
_BLATT_ELTERN = [(_BLATT, "{offen?.kommenQuelle === 'nie'\n")]
_HEUTE_ELTERN = [(_HEUTE, "{a.kommenQuelle === 'nie' ? 'mit dem Chip' : 'von Eltern'}, unbestätigt")]
_OHNE_SCHLUCKEN_OFFEN = [(_SCHLUCKT, "      if (haelt && sicht.current === 'gesperrt') { e.preventDefault(); e.stopImmediatePropagation() }\n")]

CBM = [
  # — Mensch oder Lesegerät —
  ('CB001 Die Pause ist eine halbe Sekunde', LE, [(_PAUSE, 'export const LESER_PAUSE_MS = 500')]),  # soll: kommt Enter eine Tausendstelsekunde später
  ('CB002 Die Pause ist kürzer: vierzig Tausendstel', LE, [(_PAUSE, 'export const LESER_PAUSE_MS = 40')]),  # soll: genau an der Pause gilt die Folge noch
  ('CB003 Sieben Zeichen reichen für einen Chip', LE, [(_SCHWELLE, _SCHWELLE.replace('>= CHIP_MIN', '>= 7'))]),  # soll: sieben Zeichen und Enter: kein Chip
  ('CB004 Neun müssen es sein', LE, [(_SCHWELLE, _SCHWELLE.replace('>= CHIP_MIN', '>= 9'))]),  # soll: acht Zeichen Schlag auf Schlag
  ('CB005 Was länger liegt als die Pause, gilt weiter als frisch', LE, [(_FRISCH, 'const frisch = puffer')]),  # soll: kommt Enter eine Tausendstelsekunde später
  ('CB006 Die Umschalttaste zählt als Zeichen', LE, [(_ZEICHEN, "const zeichen = (p: Leserpuffer): string => p.tasten.join('')")]),  # soll: die Umschalttaste wird mitgehalten
  ('CB007 Die Umschalttaste wird nicht gehalten', LE, [(_HALTBAR, 'const haltbar = (taste: string): boolean => istLeserzeichen(taste)')]),  # soll: die Umschalttaste wird mitgehalten
  ('CB008 Buchstaben gehören nicht zur Nummer', LE, [(_ALPHABET, 'export const istLeserzeichen = (taste: string): boolean => /^[0-9]$/.test(taste)')]),  # soll: Buchstaben gehören zur Nummer
  ('CB009 Enter wird immer geschluckt', LE, [(_ENTER, "return taste === 'Enter'")]),  # soll: sieben Zeichen und Enter: kein Chip
  ('CB010 Eine andere Taste verwirft, was gehalten war', LE, [(_SONST, 'return { weiter: abgelaufen, puffer: null, chip: null }')]),  # soll: sieben Zeichen und Enter: kein Chip
  # — was das Tablet dem Kind sagt —
  ('CB011 Wurde nichts gemeldet, heißt es immer „schon"', LE, [("return rumpf.schon === true ? 'schon' : 'bescheid'", "return 'schon'")]),  # soll: nichts gemeldet, und es ist auch keine da
  ('CB012 201 gilt als angemeldet, was immer die Antwort sagt', LE, [('if (status === 201 && rumpf.gemeldet === true)', 'if (status === 201)')]),  # soll: alles andere ist eine Störung
  ('CB013 Ein unbekannter Chip ist eine Störung', LE, [("  if (status === 404) return 'unbekannt'\n", '')]),  # soll: ein Chip, den das Tablet nicht kennt
  ('CB014 Die Meldung steht eine halbe Sekunde', LE, [('export const CHIPBILD_MS = 4000', 'export const CHIPBILD_MS = 500')]),  # soll: die Meldung steht vier Sekunden
  # — die Seite des Tablets, am Quelltext —
  ('CB015 Der Lauscher des Lesegeräts wird nach dem der Berührungen eingehängt', GG,
   [("    window.addEventListener('keydown', taste, true)\n    return () => { window.removeEventListener('keydown', taste, true); if (pause) clearTimeout(pause) }",
     "    window.addEventListener('keydown', taste)\n    return () => { window.removeEventListener('keydown', taste); if (pause) clearTimeout(pause) }")]),  # soll: der Lauscher des Lesegeräts steht vor dem der Berührungen
  ('CB016 Gelesen wird auch beim Koppeln und beim Laden', GG, [('      ' + _SICHT + '\n', '')]),  # soll: gelesen wird nur am gesperrten oder am offenen Tablet
  ('CB017 Was gehalten wird, läuft trotzdem seinen Weg', GG, [(_SCHLUCKT, '')]),  # soll: was gehalten wird, geht nicht weiter
  ('CB018 Auch in einem Eingabefeld wird gehalten', GG, [(_FELD, 'const imFeld = false')]),  # soll: in einem Eingabefeld wird nichts zurückgehalten
  ('CB019 Im Feld läuft auch das Enter eines Chips weiter', GG,
   [(_IM_FELD, "        if (s.chip) void chipSendenRef.current(s.chip)\n        return\n")]),  # soll: in einem Eingabefeld wird nichts zurückgehalten
  ('CB020 Die Nummer bleibt im Zustand der Seite stehen', GG, [(_ZEIGT, '    setChip(bild); setMeldung(nummer)\n')]),  # soll: die Nummer geht still zum Server und bleibt nirgends stehen
  ('CB021 Die Meldung des Chips geht nicht still hinaus', GG, _NIE_STILL),  # soll: die Nummer geht still zum Server und bleibt nirgends stehen
  # — die Akte, am Quelltext —
  ('CB022 Die Akte schickt immer „ersetzen" mit', KC, _IMMER_ERSETZEN),  # soll: ersetzt wird nur, was die Leitung gesehen hat
  ('CB023 Die Eingabetaste schickt ein zweites Mal ab, während das erste läuft', KC,
   [('    if (laeuft.current) return\n    const p = chipnummerPruefen(nummer)\n', '    const p = chipnummerPruefen(nummer)\n')]),  # soll: eine Handlung zur Zeit
  ('CB025 Die Akte schreibt das Datum in der Zeit des Rechners', 'src/lib/kita/chip.ts',
   [("day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin',", "day: '2-digit', month: '2-digit', year: 'numeric',")]),  # soll: die Akte nennt das Datum von Berlin
  # — die Texte, am Quelltext —
  ('CB024 Im Gruppenbuch steht bei einer Meldung vom Chip nichts', GB, [(_BUCH, '')]),  # soll: im Gruppenbuch steht
]

CBB = [
  # — 1. in der Akte: zuweisen —
  ('CB101 Die Akte schickt immer „ersetzen" mit', KC, _IMMER_ERSETZEN),  # soll: Abgeschickt wurde die Nummer, wie der Server sie kennt
  ('CB102 Die Akte schickt, was getippt wurde', KC, [(_ERSETZEN, _ERSETZEN.replace('nummer: p.nummer', 'nummer'))]),  # soll: Abgeschickt wurde die Nummer, wie der Server sie kennt
  ('CB103 Die Akte prüft die Nummer nicht selbst', KC, [(_GEPRUEFT, '')]),  # soll: Sieben Zeichen: Der Satz dazu steht da
  ('CB104 Nach einer Absage ist das Feld leer', KC,
   [("      setMeldung(fehlertext(r.body, 'Der Chip konnte nicht zugewiesen werden.'))\n", "      setMeldung(fehlertext(r.body, 'Der Chip konnte nicht zugewiesen werden.')); setNummer('')\n")]),  # soll: Annis Chip für Bodo
  # — 2. ersetzen und wegnehmen —
  ('CB105 Ersetzt wird ohne „ersetzen"', KC, _OHNE_ERSETZEN),  # soll: Abgeschickt wird die neue Nummer MIT
  ('CB106 „Wegnehmen" fragt nicht nach', KC, [(_FRAGT, '    if (false && !window.confirm(`Den Chip von ${vorname} wegnehmen?')]),  # soll: fragt nach — abgebrochen geht nichts hinaus
  # — 3. inzwischen hat jemand anderes einen Chip zugewiesen —
  ('CB107 Nach „hat_schon" lädt die Akte nicht nach', KC, [(_NACHLADEN, '')]),  # soll: Die Akte zeigt jetzt den Chip, den Cleo inzwischen hat
  ('CB108 Nach „hat_schon" ist die getippte Nummer fort', KC, [(_NACHLADEN, "      if (r.body.grund === 'hat_schon') { setNummer(''); await onGespeichert() }\n")]),  # soll: findet die getippte Nummer noch im Feld
  # — 4. am gesperrten Tablet —
  ('CB109 Ein Chip wird nie erkannt — alles gilt als getippt', LE, [(_SCHWELLE, _SCHWELLE.replace('>= CHIP_MIN', '>= 99'))]),  # soll: Annis Chip am gesperrten Tablet
  ('CB110 Die Meldung des Chips geht nicht still hinaus', GG, _NIE_STILL),  # soll: Annis Chip am gesperrten Tablet
  ('CB111 Das Tablet zeigt nach dem Chip nichts', GG, [(_ZEIGT, '    setChip(null)\n')]),  # soll: Das Tablet sagt
  ('CB112 Die Meldung bleibt stehen', GG, [(_VERSCHWINDET, '')]),  # soll: Nach vier Sekunden ist die Meldung fort
  ('CB113 Wurde nichts gemeldet, heißt es „bitte Bescheid sagen"', LE, [("return rumpf.schon === true ? 'schon' : 'bescheid'", "return 'bescheid'")]),  # soll: Derselbe Chip noch einmal
  ('CB114 Ein unbekannter Chip ist eine Störung', LE, [("  if (status === 404) return 'unbekannt'\n", '')]),  # soll: Ein Chip, den das Tablet nicht kennt
  # — 5. eine PIN bleibt eine PIN —
  ('CB115 Was gehalten wird, läuft trotzdem seinen Weg — die Ziffern eines Chips landen im PIN-Feld', GG, [(_SCHLUCKT, '')]),  # soll: es ging kein Entsperren hinaus
  ('CB116 Von Hand Getipptes kommt nie an', GG, [(_PAUSE_UM, _PAUSE_UM.replace('weiter(t)', 'weiter([])'))]),  # soll: Zwei Ziffern von Hand
  ('CB117 Zwei Zeichen und Enter gelten als Chip', LE, [(_SCHWELLE, _SCHWELLE.replace('>= CHIP_MIN', '>= 2'))]),  # soll: Der Rest der PIN blitzschnell
  # — 6. am offenen Tablet —
  ('CB118 In der Zeile heißt es „von den Eltern"', GL, _ZEILE_ELTERN),  # soll: In der Liste stehen Anni und Bodo als gemeldet
  ('CB119 Die Überschrift nennt die Eltern', GL, _TITEL_ELTERN),  # soll: Über den beiden steht
  ('CB120 Der Hinweis über der Liste nennt die Eltern', GL, _HINWEIS_ELTERN),  # soll: Nirgends auf der Seite heißt es
  ('CB121 Im Blatt heißt es „Die Eltern haben …"', GL, _BLATT_ELTERN),  # soll: In Annis Blatt steht
  ('CB122 Unter „Heute" steht „von Eltern"', GL, _HEUTE_ELTERN),  # soll: Auch unter
  ('CB123 Am offenen Tablet zählt ein Chip als Berührung', GG, _OHNE_SCHLUCKEN_OFFEN),  # soll: Ein Chip ist keine Berührung
  # — 7. die Tastatur gehört weiter den Menschen —
  ('CB124 Enter ohne etwas davor wird geschluckt', GG,
   [(_NICHTS_ZU_TUN, "      if (!haelt && !puffer) { if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation() } return }\n")]),  # soll: Die PIN, Ziffer für Ziffer getippt
  ('CB125 Enter ohne etwas davor verliert, was ein Knopf damit tut', GG,
   [(_NICHTS_ZU_TUN, "      if (!haelt && !puffer) { if (e.key === 'Enter') e.preventDefault(); return }\n")]),  # soll: mit der Eingabetaste gedrückt
]

CBZ = [
  ('CB301 Die Meldung des Chips geht nicht still hinaus', GG, _NIE_STILL),  # soll: Jede Meldung eines Chips ging still hinaus
  ('CB302 Bei einem unbekannten Chip wirft die Seite einen Fehler', GG,
   [(_ZEIGT, "    if (bild === 'unbekannt') void Promise.reject(new Error('unbekannter Chip'))\n    setChip(bild)\n")]),  # soll: Keine Seite hat einen Fehler geworfen
]

RUNDEN = {
  'cbm': (['npx', 'vitest', 'run', _TESTS + 'kita-chipleser.test.ts'], CBM, {}, 'modul'),
  'cbb': (['node', '--env-file=.env', 'pruefungen/browser/kita-chip.mjs'], CBB, _SOFORT, 'lauf'),
  'cbz': (['node', '--env-file=.env', 'pruefungen/browser/kita-chip.mjs'], CBZ, {}, 'lauf'),
}
