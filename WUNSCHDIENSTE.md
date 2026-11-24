# Dienstwünsche

§293/§294. Wie ein Dienstwunsch durch das System läuft, was daran kaputt war,
und was bewusst anders entschieden wurde.

## Die Meldung

> „Wunschdienste funktionieren nicht. Wenn ich Zeiträume angebe, werden sie
> nicht angezeigt nach dem Abgeben. Und sie werden beim DP nicht
> berücksichtigt, selbst wenn sie die einzigen Wünsche sind.
>
> Wie wäre es, wenn man vor der Generierung des Dienstplans angezeigt bekommt
> die Wunschdienste und man kann auswählen, ob man die genehmigt oder nicht?
> Diese sind dann schon fest, und dann wird der Rest darum geplant."

Beide Hälften stimmten. Es waren **sechs** Ursachen, nicht eine, und die
letzte ist die unangenehmste: Der Zwischenschritt, den sich der Betrieb hier
wünscht, war **schon gebaut** — und ist nie erschienen.

## Was daran kaputt war

| | Was dastand | Was es bewirkte |
|---|---|---|
| 1 | `setWishSubmissions(d.submissions ?? [])`, geliefert wird `{ wishes }` | Die Wunschliste der Leitung war **immer leer**. Der Reiter „Wünsche" zeigte nichts, die Zahl daneben war 0, und der Zwischenschritt vor dem Planen (§281) erschien **nie**. Ein falscher Feldname sieht aus wie „es gibt keine Wünsche". |
| 2 | Zeitraum-Wünsche gingen nach `/api/employee-requests` | Eine zweite Tabelle, die weder die eigene App noch die Wunschliste noch der Planer liest. Nach dem Abgeben stand „Wunsch gespeichert" — und danach nichts, für immer. |
| 3 | `.filter(r => r.type === 'shift_wish' && r.shiftId)` im Planer | Die App schickte nie eine Dienstkennung. Zeitraum-Wünsche wurden **doppelt** aussortiert: hier und über `status: 'approved'`. |
| 4 | `status` trug zwei Fragen zugleich | Der Zwischenschritt schrieb „approved"/„rejected" in ein Feld, in dem nur `pending`/`fulfilled`/`not_fulfilled` vorgesehen waren. Die App suchte zu „approved" ein Symbol, fand keines und **brach die ganze Wunschliste ab**. Und der Abgleich nach dem Speichern überschrieb die Entscheidung mit „fulfilled", womit der Planer den Wunsch beim nächsten Lauf nicht mehr lud: **Eine Genehmigung hielt genau einen Planungslauf.** |
| 5 | `shifts.find(s => s.id === pref \|\| s.name === pref)` im Abgleich | Derselbe Fehler, den §281 im Planer behoben hat, an einer zweiten Stelle stehen geblieben. `pref` ist eine ART („early"), nie eine Kennung und nie ein Name. Jeder Schichtwunsch wurde nach dem Speichern als **„nicht erfüllt"** markiert — auch der erfüllte. Die Leitung sah im Plan einen Haken, der Mitarbeiter ein rotes Kreuz; beide rechneten verschieden. |
| 6 | Ein genehmigter Wunsch wog so viel wie ein offener | 500 bis 3.000 Punkte gegen 10.000 für eine Unterbesetzung und 1.800 für eine Stunde über Vertrag. Der Rechendienst hat ihn **völlig richtig** übergangen — nach den Gewichten war das das Billigere. Die Genehmigung war eine Geste ohne Wirkung. |

## Wie es jetzt läuft

**Ein Wunsch ist ein Eintrag mit `date` und optional `dateTo`.** Ein Tag ist
der Sonderfall eines Zeitraums, nicht eine eigene Bauart. Welche Tage das
sind, rechnet `src/lib/wunschtage.ts` aus — an einer Stelle, nicht in vier
Ansichten.

**Zwei Fragen, zwei Felder.**

| Feld | Frage | Werte |
|---|---|---|
| `entscheidung` | Was hat die Leitung gesagt? | `offen`, `genehmigt`, `abgelehnt` |
| `status` | Ist er im gespeicherten Plan aufgegangen? | `pending`, `fulfilled`, `not_fulfilled` |

Der Planer liest **nur** `entscheidung`. Damit hält eine Genehmigung, bis
jemand sie zurücknimmt.

**Der Zwischenschritt vor dem Planen.** Wer „Plan erstellen" drückt und
offene Wünsche im Zeitraum hat, entscheidet sie erst — mit Namen, Zeitraum und
Dienst im Klartext. Darin steht ausdrücklich, dass berücksichtigte Wünsche
**fest** eingeplant werden; ohne diesen Satz genehmigt man in der Annahme, es
seien Vorlieben. Entscheiden geht auch außerhalb: im Reiter „Wünsche" und
unter **Urlaub & Wünsche → Dienstwünsche**.

**Genehmigt heißt fest.** Der Rechendienst plant den Rest darum herum.

## Entscheidungen, die man später hinterfragen wird

**Ein sehr großes Gewicht statt eines harten Zwangs.** `X == 1` wäre die
naheliegende Umsetzung von „fest" und hat einen Fehlerfall, der schlimmer ist
als das Problem: Zwei genehmigte Wünsche auf denselben Platz, ein genehmigter
Wunsch, der die Ruhezeit bricht, einer an einem gesperrten Tag — jedes davon
macht das Modell **unlösbar**, und dann kommt **kein Plan** zurück. Nicht
einer mit einem gebrochenen Wunsch, sondern gar keiner, mit „INFEASIBLE" als
ganzer Auskunft.

Mit 1.000.000 Punkten ist der Wunsch praktisch unverrückbar — das
Hundertfache einer Unterbesetzung. Gebrochen wird er nur, wenn es keine
Lösung gibt, die ihn hält, und dann steht in der Begründung des Plans,
welcher es war. **Der Plan kommt immer, und was nicht ging, wird gesagt.**

**Urlaub schlägt den genehmigten Wunsch.** Immer. Zwei Häkchen, die einander
widersprechen, dürfen nicht dazu führen, dass jemand im Urlaub arbeitet. Der
Widerspruch wird gemeldet, statt aufgelöst zu werden.

**Ein Wunsch über einen Zeitraum ist erfüllt, wenn er an JEDEM seiner Tage
erfüllt ist.** Nicht „an mindestens einem": Wer fünf Frühdienste wünscht und
einen bekommt, hat seinen Wunsch nicht erfüllt bekommen.

**Höchstens 92 Tage.** Ein Wunsch über ein Jahr ist kein Wunsch, sondern eine
dauerhafte Vorliebe — und die ist in §236 bewusst entfallen, weil sie die
Verteilung über Monate verschiebt und damit genau die Fairness aushebelt.

**„Kein Frühdienst nach Spätdienst" ist aus der Auswahl entfallen.** Das ist
keine Bitte für einen Tag, sondern eine Regel, und als Wunsch war sie nicht
übersetzbar: Bei einem Einzeltag wurde daraus „Mitteldienst" mit einer Notiz,
bei einem Zeitraum ein Freiwunsch. Beides sagt etwas anderes als das
Angeklickte. Die Sache selbst ist geregelt — die Ruhezeit ist eine harte
Regel der Planung (§4 ArbZG, elf Stunden), und ein Frühdienst nach einem
Spätdienst scheitert daran von sich aus.

**Ein Freiwunsch sperrt den Tag weiterhin hart, auch unentschieden.** Das ist
eine Ungleichheit zum Schichtwunsch, und sie ist bewusst stehen geblieben:
Ein freier Tag ist eine Zusage, die der Rechendienst immer halten kann, ohne
dass das Modell unlösbar wird. Diese Richtung in derselben Änderung zu
schwächen, in der die andere gestärkt wird, wäre eine stille
Verhaltensänderung an einer Stelle, über die niemand geklagt hat.

**Der Rechendienst muss neu ausgerollt werden.** Er meldet jetzt Version 100
und die Fähigkeit `feste-wuensche`; die Anwendung verlangt beides. Läuft er
älter, hängt an jeden Plan mit genehmigten Wünschen ein deutlicher Hinweis —
genau wie bei den individuellen Regeln (§97). Ohne diesen Abgleich hätte die
Leitung eine Zusage gegeben, die der Plan nicht hält, und nichts würde darauf
hinweisen.

## §294 Und der Chat in der Android-App

Gemeldet, nachdem §291 ausgerollt war: „Nur in der Android-App." Im Browser
trat es nicht mehr auf.

**Auslösen konnte ich es hier nicht.** Deshalb ist nicht gegen eine Vermutung
gebaut, sondern gegen die Form, die alle plausiblen Ursachen teilen: Die Höhe
ändert sich **nach** dem Sprung ans Ende.

* `100dvh` steht in der Hülle erst, wenn die Systemleisten gemessen sind.
* Ein `requestAnimationFrame` in der Fortsetzung eines `await` kann laufen,
  **bevor** React die neuen Nachrichten in den Baum geschrieben hat — dann
  springt es ans Ende der alten Liste. Auf einem langsameren Gerät ist das
  Fenster dafür größer.
* Eine Schrift lädt nach, die Tastatur erscheint.

Jetzt wird das Ende für 2,5 Sekunden nach dem Öffnen **gehalten**: Ein Effekt
springt, sobald der Baum steht, und ein Größenbeobachter zieht bei jeder
Höhenänderung nach — auch bei denen, die kein Bild meldet. Wer in dieser Zeit
selbst nach oben wischt, wird nicht zurückgerissen.

**Was die Prüfung dazu zeigt und was nicht.** Nicht, dass dies die Ursache in
der Hülle war. Sie zeigt, dass der Verlauf einer späten Höhenänderung folgt,
**ohne** auf die Scroll-Verankerung des Browsers angewiesen zu sein — Chromium
hält den Schieber von selbst unten, WebKit auf dem iPhone kennt das nicht.
Gegen den alten Stand ist diese Zeile rot (647 px vom Ende), gegen den neuen
grün (10 px).

**Zwei eigene Fehler auf dem Weg dorthin, beide beim Messen aufgefallen:**

1. Der erste Anlauf der Prüfung ließ ein Bild per `style.height` wachsen. Das
   bewirkte nichts — die Höhe des Verlaufs blieb bei 2943 px —, und die
   Prüfung war gegen alt und neu grün. Eine Prüfung, deren Voraussetzung nicht
   eintritt, besteht immer und sagt nichts. Jetzt wird das Wachstum
   **gemessen und als eigene Zeile geprüft**.
2. Der erste Anlauf des Beobachters schaute auf die Kinder des Scrollkastens.
   Der Kasten ist `flex-1` — seine Höhe ändert sich nie —, und ein später
   hinzukommendes Kind war nicht erfasst. Jetzt gibt es eine **Hülle um den
   Inhalt**, und die wächst mit ihm, gleich woraus das Wachstum kommt.

## Nachweise

```bash
npx vitest run src/lib/__tests__/wunschtage.test.ts   # 33, ohne Netz
cd solver-service && python3 -m pytest test_feste_wuensche.py -q   # 8
node pruefungen/f11-wunschdienste.mjs                 # 21, am laufenden System
node pruefungen/browser/wuensche-vor-dem-planen.mjs   # 9, im Browser
node pruefungen/browser/chat-oeffnet-unten.mjs        # 10, im Browser
```

Gegen den jeweils alten Stand gemessen: **7 von 8** im Rechendienst rot,
**7 von 21** am System rot, **6 von 9** im Zwischenschritt rot, **1 von 10**
im Chat rot. Die grün gebliebenen sind die Gegenproben — sie müssen auch
gegen den alten Stand bestehen, sonst wären sie keine.

`f11-wunschdienste.mjs` braucht den laufenden Rechendienst. Fehlt er, laufen
nur die Anzeige- und Entscheidungsprüfungen, und sie sagt das — statt rot zu
werden, als wäre das Programm kaputt.
