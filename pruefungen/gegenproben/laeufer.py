#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Gegenproben: eingebaute Fehler, die eine Prüfung finden MUSS.

    python3 pruefungen/gegenproben/laeufer.py muster            jedes Muster trifft genau einmal?
    python3 pruefungen/gegenproben/laeufer.py <runde>           die ganze Runde (vorher einmal unverändert)
    python3 pruefungen/gegenproben/laeufer.py <runde> N44 V01   einzelne Gegenproben

WAS DAS IST
Eine Prüfung, die grün ist, sagt noch nicht, dass sie etwas prüft. Für jede Fähigkeit steht hier deshalb ein
Fehler, wie ihn jemand einbauen könnte — eine Zeile im Quelltext wird ersetzt, die zugehörige Prüfung läuft, die
Zeile wird zurückgestellt. Bleibt die Prüfung grün, hat sie eine Lücke (oder das Programm zwei Sicherungen für
dasselbe); beides ist ein Fund. Die Runden stehen in den Dateien daneben (`s342.py` …), je Schritt eine.

WARUM ES IM REPO LIEGT (§342)
Bis zum 09.12.2026 lag dieser Läufer mit rund 660 Mustern aus zwölf Schritten nur im Arbeitsverzeichnis der
Sitzung. An dem Tag wurde der Container ersetzt, und alles war weg — die Ergebnisse stehen in `STAND.md`, die
Muster selbst ließen sich nicht wiederherstellen. Was man noch einmal braucht, gehört nicht in ein
Arbeitsverzeichnis. Neu angelegt sind die Muster zu §342; frühere kommen wieder dazu, wenn ihr Bereich angefasst
wird.

DREI DINGE, DIE DER LÄUFER GELERNT HAT
1. Ein abgeschossener Lauf lässt seine Veränderung stehen (kein `finally`). Vor jeder Veränderung wird deshalb
   notiert, was gerade geschieht; der nächste Start stellt die Datei aus der Sicherung wieder her.
2. Ein LAUFENDER Lauf ist kein abgeschossener: Die Notiz trägt die Nummer ihres Prozesses. Lebt er, fasst ein
   zweiter Aufruf nichts an — auch `muster` nicht. (Ohne das stellte ein Musterabgleich mitten in einer Runde
   deren eingebauten Fehler zurück, und die Runde prüfte unverändertes Programm.)
3. Gegenproben, die einem Löschbefehl die Bedingung nehmen, löschen wirklich. Sie stehen in `LOESCHT_MEHR` und
   laufen nur gegen eine Wegwerf-Datenbank, deren Name mit `therapie_ci_` beginnt.

Solange eine Runde läuft: keine Änderung an `src/` und an den Prüfungen, und kein zweiter Aufruf dieses Läufers.
Bei jedem „gefunden" den ersten roten Check lesen — gefunden aus dem falschen Grund ist nicht gefunden.
"""
import importlib, json, os, pathlib, shutil, subprocess, sys, tempfile, time

HIER = pathlib.Path(__file__).resolve().parent
WURZEL = pathlib.Path(os.environ.get('GEGENPROBEN_WURZEL', HIER.parent.parent))
ABLAGE = pathlib.Path(os.environ.get('GEGENPROBEN_ABLAGE', pathlib.Path(tempfile.gettempdir()) / 'okun-gegenproben'))
ABLAGE.mkdir(parents=True, exist_ok=True)
MARKE = ABLAGE / 'laeufer-in-arbeit.json'

# Die Runden: Name → (Befehl, Liste, Umgebung, Art). Art „modul": vitest; „lauf": eine Prüfung am laufenden Programm.
RUNDEN = {}
LOESCHT_MEHR = set()
sys.path.insert(0, str(HIER))
for datei in sorted(HIER.glob('s[0-9]*.py')):
    modul = importlib.import_module(datei.stem)
    RUNDEN.update(modul.RUNDEN)
    LOESCHT_MEHR |= set(getattr(modul, 'LOESCHT_MEHR', ()))

def lebt(pid):
    try:
        os.kill(int(pid), 0)
        return True
    except (ProcessLookupError, ValueError, TypeError):
        return False
    except PermissionError:
        return True

def rest_beseitigen():
    if not MARKE.exists():
        return
    m = json.loads(MARKE.read_text())
    if m.get('pid') and int(m['pid']) != os.getpid() and lebt(m['pid']):
        print(f'Es läuft gerade eine Runde (Prozess {m["pid"]}, „{m["name"]}"). Nichts angefasst, nichts geprüft — erst wieder aufrufen, wenn sie fertig ist.', flush=True)
        sys.exit(3)
    pfad, sicherung = pathlib.Path(m['pfad']), pathlib.Path(m['sicherung'])
    if sicherung.exists() and pfad.exists() and pfad.read_text() != sicherung.read_text():
        shutil.copy2(sicherung, pfad)
        print(f'!!! Ein früherer Lauf ist bei „{m["name"]}" abgebrochen worden. {pfad} stand noch verändert da und ist aus der Sicherung wiederhergestellt.', flush=True)
    else:
        print(f'Ein früherer Lauf ist bei „{m["name"]}" abgebrochen worden; {pfad} war schon zurückgestellt.', flush=True)
    MARKE.unlink()

def datenbank():
    env = WURZEL / '.env'
    if env.exists():
        for z in env.read_text().splitlines():
            if z.startswith('DATABASE_URL='):
                return z.split('=', 1)[1].strip().strip('"').rsplit('/', 1)[-1].split('?')[0]
    return ''

def uhr():
    os.environ['TZ'] = 'Europe/Berlin'; time.tzset()
    return time.strftime('%H:%M:%S')

def paare_von(rest):
    return rest[0] if len(rest) == 1 else [(rest[0], rest[1])]

def muster():
    schlecht = gesamt = 0
    for name_r, (_, liste, _, _) in RUNDEN.items():
        kennungen = [n.split()[0] for n, *_ in liste]
        doppelt = sorted({k for k in kennungen if kennungen.count(k) > 1})
        if doppelt:
            schlecht += len(doppelt)
            print(f'{name_r}: Kennung doppelt: {doppelt}')
        for name, datei, *rest in liste:
            quelle = (WURZEL / datei).read_text()
            for alt, neu in paare_von(rest):
                gesamt += 1
                if quelle.count(alt) != 1 or alt == neu:
                    schlecht += 1
                    print(f'{name_r} {name}: {quelle.count(alt)} Treffer{" (alt == neu)" if alt == neu else ""} · {alt[:90]!r}')
    print('Gegenproben: ' + ' · '.join(f'{n} {len(l)}' for n, (_, l, _, _) in RUNDEN.items()))
    print(f'Muster geprüft: {gesamt} · nicht eindeutig: {schlecht}')
    return 1 if schlecht else 0

def main():
    rest_beseitigen()
    if len(sys.argv) < 2 or sys.argv[1] in ('-h', '--help'):
        print(__doc__); print('Runden:', ', '.join(RUNDEN)); return 0
    runde = sys.argv[1]
    if runde == 'muster':
        return muster()
    befehl, M, umgebung, art = RUNDEN[runde]
    nur = sys.argv[2:]
    ziel = ABLAGE / f'runde-{runde}'
    ziel.mkdir(exist_ok=True)

    def lauf(name):
        l = subprocess.run(befehl, cwd=WURZEL, capture_output=True, text=True, timeout=1500, env={**os.environ, **umgebung})
        aus = l.stdout + l.stderr
        (ziel / (name.split()[0] + '.log')).write_text(aus)
        if art == 'modul':
            fehler = [z.strip() for z in aus.splitlines() if z.strip().startswith('×') or ' FAIL ' in z][:3]
        else:
            fehler = [z.strip()[7:].strip() for z in aus.splitlines() if '✗ FAIL' in z]
        return l, aus, fehler

    ergebnis = []
    if not nur:
        l, aus, fehler = lauf(f'{runde.upper()}00 unverändert')
        if fehler or l.returncode != 0:
            print('UNVERÄNDERT schon rot — abgebrochen:', fehler[:3], l.returncode, flush=True)
            return 1
        print(f'{runde} unverändert → grün · {aus.strip().splitlines()[-1][:80]}', flush=True)

    pause = 0 if art == 'modul' else 2
    for name, datei, *rest in M:
        if nur and not any(name.startswith(n) for n in nur):
            continue
        paare = paare_von(rest)
        if name.split()[0] in LOESCHT_MEHR and not datenbank().startswith('therapie_ci_'):
            ergebnis.append((name, 'NICHT GEFAHREN', f'löscht mehr als das Programm — nur gegen eine Wegwerf-Datenbank, nicht gegen „{datenbank()}"'))
            print(f'{uhr()} {name} → NICHT GEFAHREN: löscht mehr als das Programm; die Datenbank heißt „{datenbank()}", nicht therapie_ci_…', flush=True)
            continue
        pfad = WURZEL / datei
        quelle = pfad.read_text()
        treffer = [quelle.count(alt) for alt, _ in paare]
        if any(t != 1 for t in treffer):
            ergebnis.append((name, 'NICHT ANGEWENDET', f'{treffer} Treffer'))
            print(name, '→ NICHT ANGEWENDET', treffer, flush=True)
            continue
        sicherung = ABLAGE / f'sicherung-{runde}.tmp'
        shutil.copy2(pfad, sicherung)
        MARKE.write_text(json.dumps({'name': name, 'pfad': str(pfad), 'sicherung': str(sicherung), 'pid': os.getpid()}, ensure_ascii=False))
        abbruch = False
        try:
            neu = quelle
            for alt, ersatz in paare:
                neu = neu.replace(alt, ersatz)
            pfad.write_text(neu)
            time.sleep(pause)
            l, aus, fehler = lauf(name)
            abbruch = 'Die Prüfung ist abgebrochen' in aus and not fehler
        finally:
            shutil.copy2(sicherung, pfad)
            assert pfad.read_text() == quelle
            MARKE.unlink(missing_ok=True)
        if fehler or abbruch or l.returncode != 0:
            erste = fehler[0] if fehler else ('Abbruch' if abbruch else f'Code {l.returncode}')
            wie = 'NUR DURCH ABBRUCH' if (abbruch and not fehler) else 'gefunden'
            ergebnis.append((name, f'{wie} ({len(fehler)})', erste))
            print(f'{uhr()} {name} → {wie.upper()}, {len(fehler)} rot · {erste[:170]}', flush=True)
        else:
            ergebnis.append((name, 'NICHT GEFUNDEN', ''))
            print(f'{uhr()} {name} → !!! NICHT GEFUNDEN', flush=True)
        time.sleep(pause)

    zusatz = ('-' + '-'.join(nur)) if nur else ''
    (ABLAGE / f'ergebnis-{runde}{zusatz[:40]}.json').write_text(json.dumps(ergebnis, ensure_ascii=False, indent=1))
    nicht = [e for e in ergebnis if not e[1].startswith('gefunden')]
    print(f'\n{len(ergebnis) - len(nicht)}/{len(ergebnis)} gefunden; offen: {[e[0] for e in nicht]}')
    return 0

if __name__ == '__main__':
    sys.exit(main())
