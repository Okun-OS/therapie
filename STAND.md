# Stand — wo wir gerade stehen

**Diese Seite ist die Wahrheit.** Nicht das Gespräch, nicht die Erinnerung.
Wer wissen will, wo etwas steht, liest hier — und nur hier.

Zuletzt aktualisiert: **08.12.2026**

> **Regel für Claude:** Diese Datei wird bei **jedem** abgeschlossenen Punkt
> aktualisiert, im selben Commit wie die Arbeit. Nie später, nie gesammelt.
> Wenn diese Datei und die Wirklichkeit auseinandergehen, ist das ein Fehler
> wie jeder andere.

---

## Woran gerade gearbeitet wird

| | |
|---|---|
| **Baustelle** | **Kita-Edition** — die Stufen 1 bis 4 und der erste Teil von Stufe 5 sind fertig (§297–§323); als Nächstes der zweite Teil: der Nachweis der Besetzung im Rückblick |
| **Zuletzt fertig** | §320–§323 **Kita-Edition, Stufe 5, erster Teil — der Personalbedarf und der Dienstplan**: die Besetzungsregel je Haus (eine Einstellung, ohne mitgelieferte Zahlen), der Bedarf je Gruppe und Tag aus dem, was vereinbart ist — mit der Uhrzeit, zu der jemand fehlt —, und der Dienstplan, der damit rechnet: Sind die Kinder einer Gruppe abgemeldet, verlangt er dort niemanden. Dazu eine Korrektur am Konzept: Der Personalschlüssel des Landes ist eine Stellenbemessung über das Jahr, keine Besetzung im Raum. Davor §315–§319 Stufe 4 (die Nachweise), §310–§314 Stufe 3, §305–§309 Stufe 2, §297–§302 Stufe 1 |
| **Nachweisstand** | **2920/2920 in 72 Prüfungen** — hier, frische Datenbank, Produktionsmodus · 2189 Modultests · 237 Tests im Rechendienst (206 unverändert, 31 neu) · Bauen sauber, alle Migrationen auf leerer Datenbank · Browser gegen den fertigen Bau: Kita-Bedarf 41/41, Kita-Nachweise 61/61, Kita-Tür 144/144, Kita-Eltern 88/88, Kita-Edition 47/47, Anmelden 13/13, Dock 8/8, alle Seiten ohne Fehler 60/60 · Gegenprobe: 71 eingebaute Fehler (34 in der Systemprüfung, 3 in der Kette bis in den Dienstplan, 8 im Rechendienst, 26 im Browser), alle gefunden — die erste Runde war allerdings aus dem FALSCHEN Grund rot, weil die Systemprüfung ihren Ausgangszustand nicht vollständig hergestellt hatte; sie ist berichtigt und die Runde wiederholt · der automatische Lauf auf GitHub für `048f2ba`: **2920/2920 in 72 Prüfungen, beide Läufe**, und der eigene Lauf des Rechendienstes: **237 bestanden** · live ausgerollt und nachgesehen: Stand `048f2ba`; die neuen Adressen (`/api/kita/bedarf`, `/api/kita/besetzung`) antworten ohne Anmeldung mit 401; die Migration ist durch (auf Railway startet der Server nur nach gelungenem `prisma migrate deploy`). **Ob der Rechendienst auf Railway schon den neuen Stand hat, lässt sich von hier nicht ablesen** — er wird getrennt ausgerollt; bis dahin übergeht der alte den neuen Bedarf einfach, ohne Fehler · **nicht geprüft:** der HEUTIGE Wortlaut von § 11 KitaFöG (gelesen ist die Fassung von 2011; das Portal des Landes war nicht erreichbar); ein echter Träger mit echten Zahlen; die Karten auf einem echten Telefon (gemessen in Telefonbreite) — und weiter aus den Stufen davor: ein echtes Telefon an einem echten Aufkleber, das Blatt auf einem echten Drucker, die Datei in einem echten Excel |
| **Als Nächstes** | Kita-Edition Stufe 5, zweiter Teil: der Nachweis der Besetzung im Rückblick — an welchen Tagen sie in welcher Gruppe eingehalten war, gegen die Kinder, die wirklich da waren |
| **Danach** | Stufe 6–11 (Gruppenbuch, Termine, Elternportal, Chips und Lesegeräte, Essen-Planer, Vorfälle) — die ganze Folge steht in `KONZEPT-KINDER-ANWESENHEIT.md` §10 |

> **Der Lohn-Block ist vollständig** (§155–§162). Pfändung, betriebliche
> Altersvorsorge, Kurzarbeitergeld, Mehrfachbeschäftigung, Abfindung, die
> Umlagen U1/U2/Insolvenzgeld und die drei Bescheinigungen — mit Masken zum
> Erfassen. Gemeldet wird weiterhin über den Steuerberater, bis zur
> Zertifizierung (Fahrplan Teil 4/5).

> **Verkaufsfertig aus Sicht des Datenschutzes** (§152–§154): Verzeichnis der
> Verarbeitungstätigkeiten (Art. 30), technische und organisatorische
> Maßnahmen (Art. 32), Impressum und Datenschutzerklärung für das Produkt
> selbst, und alle Löschfristen einmal durchgeprüft. Vier Fristen warten noch
> auf die Gegenzeichnung.

Der ausführliche Plan: `FAHRPLAN-KOMPLETTLOESUNG.md`

---

## Alle Baustellen im Überblick

| Bereich | Stand | Nächster Schritt |
|---|---|---|
| **Mitarbeiter & Stammdaten** (A) | ✅ fertig, nachgewiesen | — |
| **Arbeitszeit** (B) | ✅ fertig, nachgewiesen | — |
| **Abwesenheit** (C) | ✅ fertig, nachgewiesen | — |
| **Lohn** (D) | ✅ vollständig (§155–§162) | — |
| **Kommunikation** (E) | ✅ fertig, nachgewiesen | — |
| **Dienstplanung** (F) | ✅ fertig, nachgewiesen | — |
| **Grundlagen & Betrieb** (G) | ✅ fertig, nachgewiesen | Vier Fristen gegenzeichnen lassen (§154) |
| **Personal & Recruiting** (I/J) | ✅ fertig, nachgewiesen | — |
| **Kita-Edition** (K) | 🔨 Stufe 1 bis 4 und der erste Teil von Stufe 5 fertig, nachgewiesen | Stufe 5, zweiter Teil: der Nachweis im Rückblick. Vorher: `KITA_SCHLUESSEL` in Railway setzen; das Türschild an einem Telefon ausprobieren; vier Fragen zur Jahresmeldung und vier Entscheidungen zur Besetzungsregel — alles in `DEINE-LISTE.md` |

✅ fertig · 🔨 in Arbeit · ⚠️ offen

---

## Was wirklich offen ist

Nach Dringlichkeit, nicht nach Bereich.

### Dringend
- [x] ~~**G3 Automatische Prüfung vor dem Ausrollen**~~ ✅ — 670 Nachweise
      liegen jetzt im Repo unter `pruefungen/`, ein Befehl prüft alles
      (`npm run pruefen`), und bei jedem Push läuft es automatisch.
- [x] ~~**Der automatische Lauf war monatelang rot**~~ ✅ §304 — bei jedem
      Push schlugen auf GitHub zehn Prüfungen fehl, weil dem Lauf Node 22,
      zwei der drei Testdaten-Sätze und der Rechendienst fehlten. Niemand hat
      hingesehen, ich auch nicht. Der Ablauf stellt jetzt alles her, was die
      Prüfungen voraussetzen; die Tests des Rechendienstes laufen als eigener
      Lauf, wenn sich dort etwas ändert. **Wichtig zu wissen: Railway rollt
      unabhängig davon aus** — ein roter Lauf hält keine Auslieferung auf.
      **Seit dem 08.12.2026 sind beide Läufe auf GitHub grün** (Hauptlauf
      alle 67 Prüfungen, Rechendienst 206 Tests).
- [x] ~~**Zwei Prüfungen schlugen an, ohne dass am Programm etwas falsch
      war**~~ ✅ §319 — beide am 08.12.2026 im Gesamtlauf zu Stufe 4 der
      Kita-Edition gefunden, beide in Prüfungen, die mit der Kita nichts zu
      tun haben:
  - **`b5-stempelgrund` war JEDEN TAG von 11 bis 15 Uhr rot.** Der Fehler
    stammt von mir: In §235 hatte ich ihr nach einem roten Nachtlauf einen
    festen Bezugszeitpunkt gegeben („der letzte 14-Uhr-Zeitpunkt, der vorbei
    ist") und dazugeschrieben, die Stempeluhr nehme jeden Zeitpunkt an, der
    nicht in der Zukunft liegt. Sie nimmt aber nur an, was höchstens 24
    Stunden zurückliegt. Ein Push in diesen vier Stunden hätte auf GitHub
    einen roten Lauf ergeben; alle bisherigen lagen zufällig außerhalb. Der
    Bezugspunkt wird jetzt für jede Tageszeit nachgerechnet, in der Prüfung
    selbst, mit der Gegenprobe, dass der alte durchfällt. **Nicht gelaufen
    ist sie kurz nach Mitternacht** — dafür steht nur die Rechnung
  - **`j-recruiting` war rot, sobald der Gesamtlauf binnen einer Stunde ein
    zweites Mal gegen denselben Server lief.** Der Eingang für Bewerbungen
    lässt zehn je Stunde und Verbindung zu; die Prüfung schickte acht, alle
    Läufe unter derselben Kennung. Jeder Lauf kommt jetzt von seiner eigenen
    Verbindung. Dabei aufgefallen: Die Sperre selbst hatte keinen Nachweis —
    jetzt hat sie einen (die elfte wird nicht mehr angesehen; von nebenan
    geht es weiter)

### Lohn — der aktuelle Schwerpunkt
- [x] ~~Sonstige Bezüge (Weihnachts-/Urlaubsgeld, Boni)~~ — Teil 1.1 ✅
- [x] ~~Minijob und Übergangsbereich~~ — Teil 1.2 ✅
- [x] ~~Ein-/Austritte im Monat, Teilmonate~~ — Teil 1.3 ✅
- [x] ~~Beleg und DATEV vollständig~~ ✅
- [x] ~~Jahresabschluss und Werte für die Lohnsteuerbescheinigung~~ — Teil 2.2 ✅
- [x] ~~**Kein Lohn ohne freigegebenen Monat**~~ ✅ — die Standortleitung gibt
      den Monat frei, erst dann fließen die Zuschläge aus der Zeiterfassung in
      die Abrechnung. Wer aufgehalten wird, steht mit Namen und Grund da
- [x] ~~**Pfändung**~~ ✅ §155 — §§850 ff. ZPO, Nachtzuschläge unpfändbar,
      Sonntagszuschläge nicht (BAG 10 AZR 859/16), Rangfolge nach Zustellung
- [x] ~~**Betriebliche Altersvorsorge**~~ ✅ §156 — 8 % steuerfrei im JAHR,
      4 % beitragsfrei im MONAT: zwei Grenzen, zwei Zeiträume
- [x] ~~**Kurzarbeitergeld**~~ ✅ §157 — auf der pauschalierten Nettodifferenz,
      fiktives Entgelt, Abrechnungsliste für die Agentur, beide Fristen
- [x] ~~**Mehrfachbeschäftigung und Abfindung**~~ ✅ §158 — geteilte
      Beitragsbemessungsgrenze; Fünftelregelung entfällt seit 2025 im
      Lohnsteuerabzug
- [x] ~~**Umlagen U1, U2 und Insolvenzgeld**~~ ✅ §159 — waren eine Lücke:
      jeder Arbeitgeber zahlt sie, und sie standen nirgends
- [x] ~~**Bescheinigungen**~~ ✅ §160 — Arbeitsbescheinigung, Krankengeld,
      Mutterschaftszuschuss. Übermittelt wird über den Steuerberater
- [x] ~~**Oberflächen** für Pfändung, bAV, Kurzarbeit und Umlagesätze~~ ✅ §162 —
      alle vier auf `/company/lohnverwaltung`. Dabei fand sich ein Fehler, den
      die HTTP-Prüfungen nicht finden konnten: „undefined" als Pfändungsart
- [ ] Beitragsnachweis und DEÜV-Daten — Teil 3 (Meilenstein 2)
- [ ] Alles Weitere: siehe `FAHRPLAN-KOMPLETTLOESUNG.md`

### Kita-Edition — Stufe 1 bis 4 und der erste Teil von Stufe 5 fertig

Die Anwesenheit der Kinder als eigene Edition, je Kunde auf Knopfdruck
freischaltbar. Das Konzept mit allen Entscheidungen: `KONZEPT-KINDER-ANWESENHEIT.md`.

- [x] ~~**Der Schalter**~~ ✅ §299 — OKUN schaltet je Kunde frei (auch gleich
      beim Anlegen). Ohne Edition antwortet jede Adresse unter `/api/kita` mit
      403, nicht bloß ein fehlender Menüpunkt. OKUN selbst kommt an keine
      Kinderdaten — es sieht den Schalter und eine Zahl
- [x] ~~**Eltern kommen nirgends sonst hinein**~~ ✅ §297 — die neue Rolle
      `sorgeberechtigt` wird an allen 370 gesperrten Methoden (229
      Schnittstellen) abgewiesen; vor §297 hätten 50 von 119 Lese-Adressen
      offen gestanden
- [x] ~~**Kinder, Gruppen, Betreuungszeiten, Abholberechtigte**~~ ✅ §300 —
      Namen und Nummern Dritter, Hinweise und Abwesenheitsgründe liegen
      verschlüsselt, mit eigenem Schlüssel
- [x] ~~**Die Tagesliste, an den Dienst gebunden**~~ ✅ §301 — eine Fachkraft
      sieht Kinder nur im geplanten Dienst, in der Dienstzeit und eingestempelt;
      welche Gruppe, sagt der Dienstplan. Notausgang nur beim fehlenden
      Einstempeln, und er steht im Protokoll
- [x] ~~**Kommen, Gehen, Abholen, Abmelden, Durchzählen**~~ ✅ §301 — wer heute
      abholen darf, steht dort, wo „Geht" gedrückt wird; ein widerrufener
      Kontakt holt sofort nicht mehr ab
- [x] ~~**Zahlen bleiben, Namen gehen**~~ ✅ §300 — eigenes Löschkonzept: nach
      der Frist (mindestens fünf Jahre, §47 Abs. 2 SGB VIII) bleibt nur die
      Zahl je Gruppe und Tag. Auskunft je Kind, Zugriffsprotokoll mit kurzer
      Frist, alles im Verarbeitungsverzeichnis des Trägers
- [x] ~~**Oberflächen**~~ ✅ §302 — „Gruppe" für die Fachkraft, „Kinder" für
      Leitung und Träger (Heute, Kinderakte, Datenschutz & Fristen)
- [x] ~~**Stufe 2 — der Zugang der Eltern**~~ ✅ §305–§309, vollständig seit §310 und §313
  - **Einladung** (§305): Die Leitung lädt einen bestätigten Sorgeberechtigten
    aus der Kinderakte ein. In der Datenbank steht nur der Hash des
    Schlüssels, in der E-Mail kein Kind. Gibt es zu der Adresse schon ein
    Konto, wird es NICHT überschrieben, sondern verknüpft — und nur, wenn
    seine Inhaberin angemeldet ist. Die Erzieherin mit eigenem Kind behält ihr
    Konto und findet „Mein Kind" unter „Ich"
  - **Das Tor** (§305): Elternrechte hängen am bestätigten sorgeberechtigten
    Kontakt, nicht an der Rolle. Eltern sehen ihr Kind und kein anderes —
    auch nicht das der Nachbarn in derselben Kita. „Abholberechtigt" allein
    gibt keinen Zugang. Eltern stehen nie im Rahmen der Beschäftigten
  - **Melden und bestätigen** (§306): „Ist da" der Eltern ist keine
    Anwesenheit, bis jemand aus der Gruppe bestätigt. Solange eine Meldung
    offen ist, lässt sich die Gruppe nicht durchzählen. Wird sie nie
    bestätigt, zählt sie nirgends mit und geht nach 90 Tagen
  - **Nicht erschienen** (§307): vereinbarter Beginn des Kindes plus Karenz,
    JE HAUS eingestellt; nur wo heute jemand im Dienstplan steht. Die Gruppe
    erfährt es immer; Eltern antworten mit einem Tipp („kommen später" /
    „heute nicht da"). Die Nachricht an die Eltern schaltet jedes Haus selbst
    ein — von Haus aus ist sie aus
  - **Abholpersonen** (§308): Eltern tragen ein (mit Kennwort, auch für
    Geschwister in einem Schritt), die Einrichtung bestätigt — bis dahin
    steht die Person in keiner Gruppenliste. Zurücknehmen wirkt sofort und
    braucht kein Kennwort. Dabei geschlossen: Die Kennwortänderung im Profil
    prüfte das alte Kennwort ohne Fehlversuchs-Bremse
  - **Löschkonzept** (§309): Ein Eltern-Zugang verschwindet, sobald kein Kind
    mehr daran hängt — sofort beim Entziehen oder Widerrufen, sonst mit den
    Kontakten. Im Protokoll bleibt, was getan wurde, ohne die Adresse. Die
    Auskunft über ein Kind nennt nicht die Adresse des anderen Elternteils,
    und im Eltern-Bereich sieht niemand die Telefonnummer des anderen
- [x] ~~**„Ist weg" als Meldung der Eltern**~~ ✅ §310 — dieselbe Regel wie
      beim Kommen: Eltern melden, die Gruppe bestätigt. Das Kind steht bei der
      Fachkraft weiter unter „da", ganz oben, mit „Abholung gemeldet" und dem
      Namen dessen, der nach eigener Angabe abholt; sie tippt „Abgeholt" oder
      „Noch da". Solange eine Abholung offen ist, wird nicht durchgezählt.
      Bestätigt wird mit der Uhrzeit der Meldung. **Wurde dem, der gemeldet
      hat, inzwischen die Berechtigung entzogen, steht das rot in der Zeile,
      und „Abgeholt" gibt es dann nicht** — übergeben wird nur an jemanden,
      der JETZT abholen darf. (Steht in §5 des Konzepts; in Stufe 2 hatte ich
      es ausgeschlossen, ohne das als Abweichung zu vermerken.)
- [x] ~~**Die Warteschlange ohne Netz**~~ ✅ §313 — stand in §10 unter Stufe 2
      und fehlte, als ich Stufe 2 als fertig gemeldet habe. Jetzt: Was Eltern
      ohne Netz melden, wird auf dem Telefon gemerkt und von selbst
      nachgereicht, mit der Uhrzeit des TIPPENS. Eine Anfrage, die hängt, gilt
      nach acht Sekunden als nicht angekommen. Eine Meldung von gestern wird
      abgewiesen, nicht umgedeutet — und was abgewiesen wurde, steht rot da,
      bis es jemand wegklickt (auch über ein Neuladen hinweg; das galt bisher
      auch für die Stempel der Beschäftigten nicht). „Meine Kinder" und die
      Seite an der Tür behalten ohne Netz ihre Knöpfe; das Telefon merkt sich
      dafür nur die Vornamen und vergisst sie beim Abmelden
- [x] ~~**Stufe 3 — die Tür**~~ ✅ §311–§312
  - **Türschilder** (§311): Die Leitung legt je Tür ein Schild an (Gruppenraum
    oder Eingang), druckt das Blatt mit dem QR-Code und kopiert dieselbe
    Adresse für den NFC-Aufkleber. Abschalten, umbenennen, erneuern — nach dem
    Erneuern führt die alte Adresse zu nichts mehr. Die Kennung steht in
    keinem Protokoll. Wo die Leitung ein Schild anlegt, steht, was es ist:
    Bequemlichkeit, kein Nachweis
  - **Der Tipp** (§312): Die Seite meldet beim Öffnen — „ist da", wenn das
    Kind erwartet wird, „wird abgeholt", wenn es da ist — zeigt groß, was sie
    getan hat, und bietet zwei Minuten „War ein Versehen". Sie meldet NUR nach
    einem frischen Aufruf: nicht beim Neuladen, nicht im Hintergrund, nicht
    vorausgeladen, nicht über einen Verweis auf einer fremden Seite, nicht
    nach einem Umweg über die Anmeldung von mehr als zehn Minuten. Und sie
    FRAGT, wo ein Tipp zweierlei heißen kann: mehrere eigene Kinder an der
    Tür, eine Meldung wartet schon, das Kind ist erst seit Minuten da
  - **Lesen ändert nichts:** Die Adresse zu öffnen ist ein Lesen; gemeldet
    wird mit einer eigenen Anfrage danach. Ein Schild gilt für seine Tür —
    nicht für die Nachbargruppe, das andere Haus, einen anderen Träger
- [x] ~~**Stufe 4 — die Nachweise**~~ ✅ §315–§318
  - **Die Belegung eines Jahres** (§315/§316): je Monat für das Haus und jede
    Gruppe — Öffnungstage, belegte Plätze und anwesende Kinder im Schnitt,
    die Quote daraus, die Betreuungsstunden. „Belegt" folgt dem
    Betreuungsvertrag (erster und letzter Tag zählen, der Gruppenwechsel
    stimmt, ein Kind ohne Gruppe zählt zum Haus); „anwesend" zählt nur, was
    die Gruppe bestätigt hat, und jedes Kind je Tag einmal. Dasselbe
    tageweise als Datei — die Aufzeichnung „zur Belegung der Einrichtung"
    nach §47 Abs. 2 SGB VIII, ohne ein einziges Kind darin
  - **Die Jahresmeldung** (§316/§317): die Zahl der belegten Plätze zu einem
    frei wählbaren Stichtag (§47 Abs. 1), mit Aufteilung nach Gruppe und nach
    Alter. Gezählt werden Verträge, nicht Anwesende. Sie lässt sich
    FESTHALTEN — dann zählt der Server selbst, und was festgehalten ist,
    bleibt: Trägt jemand später ein Kind nach, sagt die Seite „heute gezählt
    wären es fünf", die Meldung von damals bleibt bei vier. Ein Blatt zum
    Ausdrucken, auf dem weder ein Kind steht noch, wer es festgehalten hat
  - **Festgehalten wird nur, was die Leitung vor sich hatte** (§318): Die
    Seite schickt die Zahl mit, die sie zeigt. Zählt der Server inzwischen
    anders — die Seite stand offen, eine Kollegin hat ein Kind nachgetragen —,
    hält er NICHTS fest und sagt die neue Zahl; der Satz bleibt neben ihr
    stehen. Und solange nach einem geänderten Stichtag neu gezählt wird,
    steht weder die alte Zahl da noch der Knopf
  - **Was dasteht, gehört zur Auswahl** (§318): Solange ein anderes Haus oder
    Jahr lädt — und wenn das Laden scheitert —, stehen NICHT die Zahlen von
    vorher unter der neuen Auswahl, sondern „Wird geladen" oder der Grund mit
    einem zweiten Versuch. Das Jahr im Auswahlfeld ist immer das der Tabelle
  - **Hinter der Aufbewahrungsfrist** bleibt je Tag, wie viele Kinder da
    waren — nicht, wie viele Plätze belegt waren. Die Auswertung zeigt dort
    „—" und sagt, warum
  - **Wer es sieht:** die Leitung für ihr Haus, die Träger-Ebene für jedes.
    Eine Fachkraft nicht
  - **Vier eigene Fehler, vor dem Abschluss gefunden und behoben** (§318) —
    beim Vorbereiten der Gegenproben, nicht durch eine Prüfung:
    1. Wer den Stichtag änderte und gleich „Meldung festhalten" drückte, sah
       noch die Zahl des alten Stichtags und hielt die des neuen fest, die
       er nie vor sich hatte — unwiderruflich.
    2. Scheiterte das Laden nach einem Wechsel des Hauses, stand im
       Auswahlfeld das neue Haus und darunter, ohne ein Wort, weiter die
       Tabelle des alten.
    3. Bei einem Haus, das es erst seit diesem Jahr gibt, zeigte das
       Auswahlfeld das laufende Jahr, die Tabelle darunter aber das zuvor
       gewählte ältere.
    4. Ohne Netz stand auf den Seiten der Leitung und der Fachkraft das
       Kennwort „offline" statt eines Satzes — auf ALLEN Kita-Seiten seit
       Stufe 1, nicht nur auf der neuen. Bei den Eltern hatte ich das in
       Stufe 3 behoben und die übrigen Seiten nicht durchgesehen. Jetzt
       schreibt eine Stelle den Text (`fehlertext`), und ein Wächter hält
       die alte Abkürzung aus den Oberflächen der Leitung heraus
- [ ] **Aus Stufe 4 offen — braucht eine Auskunft des ersten Trägers**
      (`DEINE-LISTE.md`): welcher Stichtag gilt, an welche Stelle in welcher
      Form gemeldet wird, welche Altersstufen die Behörde zählt — und ob es
      eine BERICHTIGUNG braucht: Heute gibt es je Haus und Stichtag genau
      eine Meldung, unveränderlich; für eine neue Zahl zum selben Stichtag
      fehlt ein Weg. Gebaut ist
      kein Formular einer Behörde, sondern die Zahl und ein Blatt. Die
      Aufteilung nach Betreuungsumfang (Berlin: vier Stufen) kommt mit
      Stufe 5 — sie braucht dieselbe landesabhängige Einstellung wie der
      Fachkraft-Kind-Schlüssel
- [ ] **Sonst offen aus Stufe 2:** Hinweise aufs TELEFON der Eltern (heute
      E-Mail — braucht Firebase und einen Umbau, die Geräte hängen am
      Mitarbeiter). Geschwister auf einen Schlag einladen (heute je Kind).
      Authenticator und SMS als zweiter Schritt für Eltern (heute nur der
      Code per E-Mail)
- [ ] **Aus Stufe 3 NICHT nachgewiesen — nur ein Telefon kann es zeigen:**
      ob beim Dranhalten ein NEUER Tab entsteht (dann meldet die Seite von
      selbst) oder ein alter wiederverwendet wird (dann zeigt sie den Knopf);
      was ein Telefon tut, das den Tab aus dem Speicher geworfen hat; ob der
      Aufkleber sich mit der kopierten Adresse beschreiben lässt. Die Seite
      ist so gebaut, dass sie im Zweifel fragt statt meldet. Der Versuch
      steht in `DEINE-LISTE.md`
- [ ] **Beim Bauen von Stufe 3 gefunden und NICHT geändert** — beides betrifft
      die App der Beschäftigten und gehört nicht nebenbei angefasst:
  - Die Warteschlange gehört dem GERÄT, nicht dem Konto (§138). Stempelt A
    ohne Netz, meldet sich ab, und B meldet sich auf demselben Tablet an,
    geht A's Stempel unter B's Anmeldung hinaus. Für Eltern-Meldungen ist
    das harmlos (ein fremdes Kind wird abgewiesen, und das steht dann rot
    da); für Stempel auf einem geteilten Gerät ist es das nicht
  - Öffnet jemand die App der Beschäftigten OHNE Netz neu, hält das
    Programm ihn für abgemeldet und zeigt die Anmeldung. Die Warteschlange
    hilft dort nur, solange die App schon offen war. Für den Eltern-Bereich
    ist das mit §313 gelöst
- [ ] **Bewusst so, und zum Wissen:** Ein Verweis auf die Adresse eines
      Schilds in einer Nachricht (Messenger, E-Mail) sieht für die Seite aus
      wie ein Tipp — wer ihn als angemeldeter Elternteil öffnet, meldet. Das
      lässt sich nicht unterscheiden; die Sicherung ist, dass die Gruppe
      bestätigt und die Seite groß zeigt, was sie getan hat. Gespeichert wird
      außerdem, DASS an einer Tür gemeldet wurde, nicht an welcher
- [x] ~~**Stufe 5, erster Teil — der Personalbedarf und der Dienstplan**~~ ✅ §320–§323
  - **Die Besetzungsregel je Haus** (§320): wie viele Kinder welchen Alters
    auf eine Fachkraft IM RAUM kommen, und wie viele mindestens da sind,
    solange ein Kind da ist. Die Träger-Ebene stellt sie, die Standortleitung
    sieht sie. Das Formular gibt KEINE Zahlen vor und rechnet vor dem
    Speichern vor, was die Regel heißt. Ohne Regel rechnet das Programm
    nichts — auch keinen Bedarf von 0
  - **Der Personalbedarf** (§321/§322): je Gruppe und Tag, wie viele Kinder
    erwartet werden — aus Vertrag, Gruppe, Betreuungszeit je Wochentag und
    Abmeldung —, wie viele Fachkräfte das zur stärksten Zeit braucht und wie
    viele im Dienstplan stehen. Wo am Tag genug Menschen eingeteilt sind,
    aber zur falschen Zeit, steht die Uhrzeit da („08:00–10:00: 2 gebraucht,
    1 eingeteilt"). Ein Kind ohne Betreuungszeit zählt den ganzen Tag, eines
    ohne Geburtsdatum nach der strengsten Stufe, eines ohne Gruppe in keinem
    Bedarf — und alle drei Fälle stehen auf der Seite, damit niemand über die
    Zahl rätselt. Kein Kind in irgendeiner Antwort
  - **Der Dienstplan rechnet damit** (§323): Der Bedarf je Gruppe und Tag
    geht ins Regelmodell. Im Rechendienst ERSETZT er die feste
    Mindestbesetzung (nach oben wie nach unten); in den Regelpaketen bleibt
    die Zahl des Pakets die Untergrenze, solange Kinder erwartet werden
    („Gruppe 1 nie mit weniger als zwei"). Wird in einer Gruppe niemand
    erwartet, braucht sie niemanden — das ist der Fall aus dem Konzept: Die
    Kraft kann woanders einspringen, statt dass jemand aus dem Frei geholt
    wird. Nachgewiesen mit dem echten Rechendienst, in der Kita Regenbogen
  - **Eine Korrektur am Konzept** (`KONZEPT-KINDER-ANWESENHEIT.md` §12.1.2):
    Dort stand „der Fachkraft-Kind-Schlüssel wird belegbar, pro Tag, pro
    Gruppe". Der Personalschlüssel des Landes ist aber eine STELLENBEMESSUNG
    über das Jahr (§ 11 Abs. 2 KitaFöG: „38,5 Wochenarbeitsstunden … für
    jeweils fünf Kinder", mit allen Ausfallzeiten darin) — er sagt nicht, wie
    viele Erwachsene um zehn Uhr im Raum stehen. Gebaut ist deshalb die
    Besetzung im Raum als Einstellung; die Zahlen des Landes stehen nirgends
    im Programm. **Gelesen habe ich nur die Fassung von 2011** — das Portal
    des Landes war wieder nicht erreichbar
  - **Fünf eigene Fehler, vor dem Abschluss gefunden und behoben:**
    1. Blättern rechnete von der GELADENEN Woche aus statt von der gewählten:
       Zweimal schnell „weiter" kam eine Woche weit, „weiter, zurück" endete
       eine Woche vor dem Ausgang. Gefunden von der Browser-Prüfung.
    2. Wochen, für die noch niemand geplant hatte, standen komplett in Rot da
       („fehlt 2" in jeder Zeile, darunter jede Stunde des Tages als Lücke).
       Das stimmte und war unbrauchbar. Gesehen auf dem Bildschirmfoto — die
       Prüfung war grün. Jetzt heißt es „noch kein Dienstplan", ohne Rot.
    3. Die Systemprüfung stellte ihren Ausgangszustand nur für ihre eigenen
       Häuser her. Ein eingebauter Fehler der Gegenprobe hinterließ im Haus
       der Standortleitung eine Regel — und von da an war jeder weitere Lauf
       rot, aus dem falschen Grund.
    4. Die Schließzeiten des Hauses (Betriebsferien, Brückentage) kannte die
       Rechnung nicht: Zwischen den Jahren hätte sie für jede Gruppe Kinder
       erwartet und „fehlt" gemeldet, und der Dienstplan hätte für ein
       geschlossenes Haus Besetzung verlangt. Keine Prüfung kannte
       Schließzeiten — aufgefallen ist es beim Durchdenken.
    5. Wer im Urlaub oder krank gemeldet war und noch im Plan stand, zählte
       als „eingeteilt" — bei einer Gruppe stand „reicht", in der am Morgen
       jemand krank geworden war. Jetzt zählt nur, wer nicht abwesend
       gemeldet ist; so rechnet auch der Dienstplan selbst
- [ ] **Stufe 5, zweiter Teil — offen:**
  - **Der Nachweis im Rückblick** (§324): an welchen Tagen die Besetzung in
    welcher Gruppe eingehalten war — gegen die Kinder, die wirklich da waren
    (bestätigt), nicht gegen die erwarteten. Offen ist auch die Frage, was
    dabei als „Fachkraft war da" zählt: der Dienstplan oder die Stempeluhr
  - **Die Stellenbemessung nach dem Landesschlüssel** (Soll-Stunden gegen
    Ist-Stunden). Braucht den heutigen Wortlaut und die Anrechnungsregeln —
    steht als Frage in `DEINE-LISTE.md`
  - **Vier Entscheidungen des Trägers** (`DEINE-LISTE.md`): welche Zahlen in
    die Regel gehören, wer als Fachkraft im Raum zählt, ob die Zahl des
    Regelpakets die Untergrenze bleibt, ob die Stellen gerechnet werden sollen
  - **Bewusst so, und zum Wissen:** Der Bedarf ist je TAG im Dienstplan, nicht
    je Stunde — der Rechendienst weiß, wie viele Menschen eine Gruppe am Tag
    braucht, nicht, wann. Ob sie zur richtigen Zeit da sind, zeigt die Seite
    „Personalbedarf" hinterher. An Feiertagen und in Schließzeiten des Hauses
    wird kein Bedarf gerechnet; dort gilt für den Dienstplan, was vorher galt
  - **Beim Bauen gefunden und NICHT geändert:** Der Rechendienst selbst (ohne
    Regelpaket, oder mit einem Paket, das die Besetzung dem Standort
    überlässt) kennt „unterwegs" nicht — eine Gruppe auf Fahrt bekommt dort
    weiter ihre Mindestbesetzung verlangt. Das war vor Stufe 5 so und ist es
    noch; die Regelpakete der Kitas beachten es (§182). Es gehört in den
    Rechendienst, nicht nebenbei in diese Stufe
- [ ] **Stufe 6–11** — Gruppenbuch, Termine und Abstimmungen, Elternportal
      mit Unterschrift, Chips und Lesegeräte samt Miet-Hardware, Essen-Planer,
      Vorfälle. Reihenfolge und Begründung: Konzept §10.4
- [ ] **Noch nicht in der Oberfläche:** einen Aufenthalt an einem
      *vergangenen* Tag berichtigen (die Schnittstelle kann es, mit
      Begründung; die Seite zeigt nur heute). Gruppen-Tablet mit PIN. Die
      Gruppenliste der Fachkraft geht nicht ohne Netz (Eltern-Meldungen
      schon, seit §313)
- [ ] **Offen und nicht von mir zu beantworten:** die drei Fragen an den
      Träger und die Region der Datenbank — beides in `DEINE-LISTE.md`

### Datenschutz — abgeschlossen
- [x] ~~**Verzeichnis der Verarbeitungstätigkeiten (Art. 30)**~~ ✅ §152 — für
      OKUN als Auftragsverarbeiter und je Kunde als Verantwortlicher
- [x] ~~**Technische und organisatorische Maßnahmen (Art. 32)**~~ ✅ §152 —
      20 Maßnahmen, jede mit Beleg im Code statt mit einer Behauptung
- [x] ~~**Anmeldeschutz**~~ ✅ §152 — Sperre nach Fehlversuchen, je Konto und
      je Adresse, Prüfung VOR dem Passwortvergleich
- [x] ~~**Impressum und Datenschutzerklärung für das Produkt**~~ ✅ §153
- [x] ~~**Löschfristen geprüft**~~ ✅ §154 — jede Frist mit Herleitung und
      Sicherheitsgrad; vier Fragen bleiben für den Steuerberater offen

### Dienstplanung
- [x] ~~**Musterregelpaket**~~ ✅ §161 — womit ein neuer Kunde anfängt, bis
      sein eigenes Paket aus dem Gespräch entsteht
- [x] ~~**Kundenpaket Kita (zwei Etagen, acht Gruppen)**~~ ✅ §163 — Regelpakete
      können jetzt bewerten statt nur zu verbieten. Die Abnahme fand vier
      Fehler, darunter einen, der jeden Plan dieser Kita unbrauchbar machte
- [x] ~~**Kita-Paket, zweite Runde**~~ ✅ §164/§165 — Nachmittagsbesetzung bis
      15:30, keine Dienstenden zwischen 15:30 und 17:00, Springerin nur zur
      Kernzeit, Leitungsstatus im Bericht, Vertretung zuerst auf der Etage
- [x] ~~**Kita-Paket, dritte Runde**~~ ✅ §166/§167 — höchstens eine fremde
      Kraft je Gruppe, jede Gruppe besetzt (mit Rechnung in der Meldung),
      Abgabesperre bei Eingewöhnung, und ein Maßnahmenvorschlag, der vor dem
      Anzeigen nachgerechnet wird
- [x] ~~**Kita-Paket, vierte Runde**~~ ✅ §168 — eine Kraft verlässt ihre
      Stammgruppe nur, wenn dort eine eigene bleibt. „Jede Gruppe ist besetzt"
      reichte nicht: Sie kann von einer Fremden besetzt sein
- [x] ~~**Maßnahmen entscheiden**~~ ✅ §169 — der Vorschlag „Gruppe 7 am
      Donnerstag aufteilen" lässt sich genehmigen, ablehnen und kommentieren.
      Die Entscheidung hängt am Tag, nicht am Rechenlauf: Nach der nächsten
      Krankmeldung wird neu gerechnet, und sie steht noch. Genehmigtes geht in
      die nächste Rechnung ein, Abgelehntes ändert nichts
- [x] ~~**Demo-Mandant für das Kita-Paket**~~ ✅ §171 — `npm run seed:kita`
      legt den Betrieb aus dem Kundenregelwerk als eigenen Mandanten an. Der
      erste Lauf daraus fand drei Fehler, die die Abnahme im Rechendienst
      nicht finden konnte: Die Rolle wurde nie übertragen (jede rollenbasierte
      Regel lief ins Leere), die Leitung stand mit ihren 40 Vertragsstunden an
      jedem Tag in einer Gruppe, und das Planungsprofil stand jeder fremden
      Leitung offen
- [x] ~~**Den Umlagekatalog prüfen**~~ ✅ §176 — alle 79 Stände von 24 Kassen
      gegen die Veröffentlichung der Kasse selbst gehalten, keine einzige
      Abweichung. Zwei Stellen waren knifflig: VIACTIV führt die Sätze auf
      der Webseite noch als Stand 2025, und die Knappschaft nennt im
      Merkblatt keine Erstattungsstufe. Beides über eine zweite Quelle
      geklärt und in der Prüfnotiz festgehalten
- [x] ~~**Umlagekatalog und Erstattungsstufe**~~ ✅ §175 — die Sätze von 24
      Kassen sind hinterlegt, der Betrieb wählt nur noch seine Stufe aus einer
      Liste statt drei Zahlen abzutippen. Dabei kam heraus, dass Kassen ihre
      Sätze unterjährig ändern (2026 gleich drei) — der alte Bau konnte das
      nicht abbilden und hätte ab dem Stichtag jeden Monat falsch gerechnet
- [x] ~~**Die flackernde Abnahme**~~ ✅ §174 — eine Prüfung kippte bei jedem
      dritten Lauf um und sprach dabei von einer Regel. Drei Ursachen, keine
      davon die Regel: Die Prüfung verlangte einen von zwei gleich guten
      Plänen; eine Abgabesperre klebte an der Vorlage und vergiftete jeden
      späteren Lauf; und ein abgebrochener Rechenlauf sah aus wie eine
      verletzte Regel. Alle drei behoben, drei volle Läufe ohne Ausreißer
- [x] ~~**Maßnahmen im echten Browser**~~ ✅ §172 — 22 Prüfungen über den
      ganzen Weg. Sie fanden, dass eine genehmigte Maßnahme beim nächsten
      Rechnen vom Bildschirm verschwand: richtig gerechnet, aber die Leitung
      konnte ihre eigene Entscheidung nicht mehr sehen
- [x] ~~**Rechnen blockiert die Auskunft nicht mehr**~~ ✅ §170 — der
      Rechendienst rechnete bisher in seiner Ereignisschleife und schwieg
      dabei auf `/health` und `/version`. Die App las das als „nicht
      erreichbar" — ausgerechnet während er arbeitete. Aufgefallen in der
      Abnahme, als eine Paketzuordnung mitten in einem laufenden Plan scheiterte

### Sonst offen
- [x] ~~**Der echte Schriftzug im Logo**~~ ✅ §186 — in `public/brand/` lag ein
      ANDERER Schriftzug als der, den das Haus benutzt: dünnere, schmalere
      Buchstaben, rundes O, kein Punkt. Der echte ist deutlich schwerer und
      breiter, das O hat eine abgeschnittene Ecke, darüber sitzt ein türkiser
      Punkt. Zweimal hatte ich gegen die Datei im Programm gemessen statt gegen
      die, die mir geschickt wurde — die Messung war jedes Mal richtig
      gerechnet und auf die falsche Vorlage angewandt. Die Vorlage liegt jetzt
      mit im Haus (`public/brand/quelle/`), und `npm run logo:aufbauen` baut
      die Dateien daraus: freistellen, entrauschen, mit dem sauberen Zeichen
      zusammensetzen. **Folge für die Website:** Der echte Schriftzug ist
      GEZEICHNET, keine Schrift von der Stange. Die Überschriften stehen in
      der nächstgelegenen freien Schrift, und im Code steht ausdrücklich, dass
      sie das ist und nicht die Schrift des Logos. **Welche, hat sich in §188
      geändert** — die Messung dahinter war kaputt, siehe dort
- [x] ~~**Zweites Regelpaket: Wohngruppe mit fünf Bewohnern**~~ ✅ §185 — der
      erste Kunde nach der Kita, und er tickt vollkommen anders. Eine
      Wohngruppe hat keine Gruppen und keine Etagen; es gibt einen Ort, und die
      Frage ist nicht „wer steht wo", sondern „wann sind wie viele da". Dafür
      sechs neue Bausteine, die über die ZEITACHSE rechnen statt über Gruppen:
      durchgehende Besetzung ohne Lücke, Betreuungsschlüssel in einem
      Zeitfenster, Wunschbesetzung an einem Wochentag, ein Stundenband statt
      exakter Wochenstunden. Alle kommen HINZU — kein vorhandener Baustein
      wurde geändert, und die 136 Abnahmen des Kita-Pakets sind unverändert
      grün. Das Paket enthält keinen einzigen Namen; die zehn
      Mitarbeiterprofile entstehen über die Belegschaftsmaske aus §183
      (`npm run kunde:wohngruppe`). Erster gerechneter Plan über zwei Wochen:
      Score 99, Freigabe erteilt, jede Sollzeit auf 0,1 Stunden genau
- [x] ~~**Echte Bildschirmfotos auf der Website**~~ ✅ §184 — Dienstplan,
      Stempeluhr und Lohnabrechnung, und zwar für denselben Menschen im selben
      Monat: Was geplant ist, wird gestempelt, und daraus entsteht die
      Abrechnung — ohne dass jemand eine Stunde überträgt. `npm run
      schaufenster` nimmt sie aus dem laufenden Programm auf, der Lohnlauf
      läuft dabei über dieselben Schnittstellen wie beim Kunden. Dafür gibt es
      einen eigenen Beispielbetrieb (`npm run seed:schaufenster`): Die Vornamen
      im Kita-Demo-Mandanten stammen aus dem Regelwerk eines echten Kunden, und
      „Reha-Zentrum" engt auf eine Branche ein — beides gehört nicht auf eine
      öffentliche Seite. **Dabei gefunden:** Die Fairness-Bewertung rechnete mit
      festen Zielanteilen (40 % Früh, 40 % Spät, 20 % Mitte). In jedem Betrieb
      mit Nachtdienst stand damit neben JEDEM Namen dauerhaft „zu wenige
      Frühschichten" — bei einem Plan, der vollkommen gleichmäßig rotierte.
      Der Zielanteil kommt jetzt aus dem Plan des Standorts
- [x] ~~**„Diese Gruppe ist unterwegs" — vor der Planung sagbar**~~ ✅ §182 —
      bisher gab es dafür nur die Maßnahme „aufteilen", und die entsteht erst,
      NACHDEM der Rechendienst gemeldet hat, dass er die Gruppe nicht besetzen
      kann. Eine Leitung, die die Gruppenfahrt seit sechs Wochen im Kalender
      stehen hat, musste erst einen Fehlschlag abwarten, um ihn zu bestätigen.
      Jetzt steht der Zeitraum an der Gruppe, mit Anfang, Ende und Grund: Sie
      braucht keine Besetzung, es kommt niemand von außen dazu, und ihre
      eigenen Kräfte bleiben bei ihr — eine Fahrt ist Arbeitszeit, keine
      Abwesenheit. **Dabei gefunden:** Die Abgabesperre aus §166 ließ sich
      über die Schnittstelle gar nicht setzen. Die Maske schickte sie, die
      Route reichte sie weiter, und der Schreibhelfer ignorierte sie; beim
      Lesen kam sie ebenfalls nicht zurück. Die Regel war im Rechendienst
      gebaut, geprüft — und unerreichbar
- [x] ~~**Die Belegschaft beim Einrichten anlegen**~~ ✅ §183 — wer ein
      Regelpaket baut, hat die Belegschaft ohnehin vor sich. Sie wird jetzt
      unter dem Regelpaket eingespielt: Name, Stunden, Tage, Gruppe, Funktion,
      Tagesmuster, feste freie Tage, Schichtvorliebe — mehr nicht. Erst
      prüfen, dann anlegen; stimmt eine Zeile nicht, wird keine einzige
      angelegt. Die E-Mail-Adresse trägt der Betrieb selbst nach; bis dahin
      steht eine auf `.invalid`, an die nichts zugestellt werden kann, und die
      Einladung wird mit einem Satz abgelehnt, der sagt was zu tun ist. Ein
      zweiter Durchlauf ändert, statt zu verdoppeln — und lässt eine schon
      eingetragene echte Adresse unangetastet
- [x] ~~**Der Durchstich bis ins Konto der Beschäftigten**~~ ✅ §181 — bis dahin
      hatte im Demo-Betrieb mit Regelpaket nur die Leitung einen Zugang. Der
      Plan war auf ihrem Bildschirm geprüft, nie im Konto der Kraft, für die er
      gerechnet wurde. Jetzt hat jede Kraft ein eigenes Konto, und
      `pruefungen/f7-durchstich.mjs` geht die ganze Kette: planen,
      veröffentlichen, als Beschäftigte ansehen — mit den Gegenproben, dass
      eine Kollegin den Plan nicht sieht und ohne Anmeldung niemand.
      **Der Durchstich hat drei echte Fehler gefunden:**
      (1) Tagesmuster im Regelpaket und Stundenzahl in den Stammdaten konnten
      einander widersprechen — dann kam nicht ein schlechterer Plan heraus,
      sondern gar keiner, für den ganzen Standort, mit einer Meldung die drei
      falsche Ursachen nannte;
      (2) `/api/employee-planning-profile` hatte gar keine Zugriffsprüfung —
      jede angemeldete Person konnte jedes Planungsprofil lesen und
      überschreiben;
      (3) wer acht Wochen krankgeschrieben war, wurde als schwere
      Regelverletzung gemeldet („0 statt 35 Std."), obwohl der Plan stimmte
- [x] ~~**Das Regelpaket kennt keine Namen mehr**~~ ✅ §181 — Tagesmuster,
      feste freie Tage, Rollen und Schichtvorlieben standen als Tabellen mit
      sechzehn Vornamen im Kita-Paket. Das sind Angaben aus Arbeitsverträgen,
      keine Betriebsregeln. Sie stehen jetzt in den Personalakten; das Paket
      beschreibt nur noch das Haus (Etagen öffnen und schließen, Gruppe 1 nie
      unter zwei, wer abgibt lässt jemanden zurück) und überlebt damit jeden
      Personalwechsel. Eine Gegenprobe im Rechendienst schlägt an, sobald
      wieder ein Vorname in den Code wandert. Muster und Stundenzahl werden
      beim Speichern gemeinsam geprüft — in beide Richtungen, denn es gibt
      zwei Türen in denselben Widerspruch
- [x] ~~**Die echte Wortmarke, überall**~~ ✅ §180 — auf dunklem Grund stand
      bisher kein Logo, sondern nachgebauter HTML-Text in Inter: andere
      Schrift, andere Sperrung, andere Strichstärke als im echten Logo. Der
      Grund war real — „OKUN" steht im Logo fast schwarz und wäre auf #0F1112
      unsichtbar. Die Antwort ist jetzt eine Negativfassung, die
      `npm run logo:negativ` aus derselben Datei erzeugt: nur das Dunkel wird
      gegen Weiß getauscht, das Zeichen bleibt Byte für Byte unberührt
      (nachgewiesen in `src/lib/__tests__/marke.test.ts`). Dieselbe Marke steht
      damit in Website, Anmeldung, Erstinstallation und im Kopf jeder E-Mail.
      Dazu die Schrift des Logos — nachgemessen als Gantari 600 — über den
      Überschriften der Website
- [x] ~~**Die Startseite vor der Anmeldung**~~ ✅ §177/§179 — drei Seiten:
      Startseite, „Alles, was Personal ausmacht" mit allen 95 Funktionen,
      und Kontakt mit Formular. Die Texte kommen vom Eigentümer und stehen
      in `src/lib/website-inhalt.ts`, zum Ändern ohne Code. Die
      Positionierung ist bewusst größer als Dienstplanung: ein
      durchgängiges System für Personalarbeit, vom Recruiting bis zum Lohn.
      Offen bleibt: echte Screenshots aus der App — dafür muss der
      Demo-Mandant erst einen veröffentlichten Plan haben
- [x] ~~**Eine herunterladbare Fassung fürs Gerät**~~ ✅ §173 — ein Programm
      mit eigenem Symbol im Startmenü. `npm run desktop:win` baut das
      Installationsprogramm für Windows (ohne Administratorrechte
      installierbar), `npm run desktop:linux` AppImage und .deb. Beides hier
      gebaut und gestartet. **Offen:** die .exe signieren (Zertifikat kaufen),
      das .dmg braucht einen Mac. Ausführlich: `DESKTOP.md`
- [ ] **Mitarbeiter-App in die Stores** — Etappe 1 (Umbau aufs Telefon),
      Etappe 2 (Offline) und Etappe 3 (native Hülle) sind fertig. Offen ist
      nur noch das Einreichen selbst (4 Play Store, 5 App Store), und das
      hängt an Dingen, die OKUN besorgen muss: D-U-N-S-Nummer,
      Entwicklerkonten, Firebase-Projekt, öffentliche Datenschutzerklärung
      und Impressum, eigene Domain, Prüfer-Zugang mit gefüllten Daten.
      **Der Ablaufplan steht in `APP-STORES.md`.**
- [x] ~~**Test- und Fehlererfassung im System, Stufe 1**~~ ✅ — zwei Wege zum
      Melden (Käfer und ausführliches Formular), vier Arten, Ampel für die
      Meldequalität, Freigabe für Verbesserungsvorschläge, Rückfragen
- [x] ~~**Fehlerkreislauf Stufe 2**~~ ✅ — eigener schmaler Zugang, stündlicher
      Zeitplan, Bericht auf der Fundeseite. Der Lauf schreibt Vorschläge und
      Rückfragen, ändert aber noch keinen Code
- [x] ~~**Fehlerkreislauf Stufe 3**~~ ✅ — der Lauf behebt Kleinigkeiten selbst.
      Drei Spuren: reine Anzeige geht direkt raus, alles mit Verhalten wird
      fertig gebaut und wartet auf deine Freigabe, Geld und Recht nur nach
      ausdrücklicher Freigabe. Die Grenze zieht der Server anhand der geänderten
      Dateien, nicht der Lauf. Prüfungen und Tests sind unantastbar
- [x] ~~**E5 Mitarbeiter-Chat**~~ ✅ — jeder schreibt jedem am Standort, die
      Standortleitung eröffnet und verwaltet Gruppen. Mitlesen ist bewusst
      nicht dasselbe wie Verwalten: ein Beitritt der Leitung steht sichtbar im
      Verlauf, und Gespräche zu zweit sind für niemanden sonst einsehbar.
- [x] ~~**F5 Kundenmodul-Mechanik**~~ ✅ — Regelpakete laufen im Rechendienst
- [x] ~~**F6 Freischaltung je Kunde**~~ ✅ — gesperrt, bis OKUN sie einrichtet
- [x] ~~**G1 DSGVO Auskunft und Datenexport**~~ ✅ — jeder holt seine Auskunft
      selbst, als PDF und als Datei zum Mitnehmen (Art.15 und Art.20)
- [x] ~~**G2 DSGVO Löschkonzept**~~ ✅ — Katalog über alle 35 Tabellen, Vorschau
      vor jeder Löschung, Sperre statt Löschung wo das Gesetz es verlangt,
      Löschbericht als Nachweis
- [x] ~~**Krankenschein mit Fehlzeit verknüpfen**~~ ✅ — die Bescheinigung wird
      beim Einreichen der passenden Fehlzeit zugeordnet, Lücken (fehlende
      Folgebescheinigung) werden benannt, und die Frist nach §5 EntgFG ist
      einstellbar. Nebenbei: eine versehentlich erfasste Fehlzeit lässt sich
      jetzt auch entfernen

### Bewusst nicht
- **D7 Meldewesen selbst übermitteln** — erst ab Fahrplan Teil 4/5, mit
  Zertifizierung. Bis dahin über den Steuerberater.

---

## Was auf Daniel wartet

**Die vollständige Liste zum Abhaken steht in `DEINE-LISTE.md`.** Sie ist nach
Reihenfolge sortiert statt nach Bereich: Was oben steht, blockiert das meiste
darunter.

Die neun, die am meisten aufhalten oder eine Entscheidung brauchen:

| | Was | Blockiert |
|---|---|---|
| 🔴 | **D-U-N-S-Nummer beantragen** (kostenlos, 1–2 Wochen) | Apple-Konto → Push aufs iPhone → App Store → das beglaubigte `.dmg` |
| 🔴 | **Domain `okun-workforce.com` mit Railway verbinden** (Anleitung: `DOMAIN.md`) | Impressum, beide Stores, die Seite zum Herunterladen. Im Code ist sie schon eingetragen |
| 🔴 | **Firmenangaben für Impressum und Datenschutz** (Vorlage: `impressum-angaben.md`) | beide Stores und rechtlich jeden echten Kunden — vier Angaben sind Pflicht nach §5 DDG |
| 🟡 | **Entscheiden, was auf die Startseite gehört** | dass ich sie baue: Selbstanmeldung oder Gespräch, Preise, Kontaktweg — Produktentscheidungen, keine Programmierarbeit |
| 🔴 | **Firebase anlegen, `FCM_SERVICE_ACCOUNT` setzen** | jede Benachrichtigung — ohne den Schlüssel verschickt das System nichts |
| 🔴 | **Eine echte ELStAM-Änderungsliste besorgen** | den Import passgenau zu machen — geprüft ist er bisher nur an nachgebauten Dateien |
| 🔴 | **Steuerberater die Rechnung gegenzeichnen lassen** | den ersten echten Kunden |
| 🔴 | **`KITA_SCHLUESSEL` in Railway setzen** (mindestens 32 zufällige Zeichen, sicher aufbewahren, nie wieder ändern) | die Kita-Edition — ohne ihn lässt sie sich für keinen Kunden freischalten |
| 🟡 | **Zwei Entscheidungen zu den Eltern-Zugängen ansehen** (`DEINE-LISTE.md`, Abschnitt 6) | nichts — aber ich habe an zwei Stellen anders gebaut, als du am 07.12. gesagt hast: Die Nachricht „nicht erschienen" an die Eltern ist von Haus aus AUS, und sie kommt per E-Mail statt aufs Telefon |

🔴 dringend · 🟡 bald · 🟢 wenn ein Kunde kommt

Alles Weitere — Konten, Zertifikate, AVVs, Haftpflicht, Store-Einreichung —
steht in `DEINE-LISTE.md`. Der Hintergrund zum Lohnteil: `ABLAUFPLAN.md`

---

## Die Papiere

| Datei | Wofür |
|---|---|
| `STAND.md` | **diese Seite** — wo wir stehen |
| `FEATURES.md` | was fertig ist und wie es nachgewiesen wurde |
| `FAHRPLAN-KOMPLETTLOESUNG.md` | der Weg zur eigenen Lohnabrechnung |
| `ABLAUFPLAN.md` | was Daniel außerhalb des Codes erledigen muss |
| `LOHN-ZERTIFIZIERUNG.md` | Zertifizierung, Kosten, Anfragelisten |
| `PRODUKT-NOTIZEN.md` | Geschäftsmodell und Leitentscheidungen |
| `FEHLERKREISLAUF.md` | Funde erfassen, auswerten, beheben — Stufe 1+2 gebaut |
| `DEINE-LISTE.md` | **was Daniel erledigen muss** — Konten, Unterschriften, Zahlen, nach Reihenfolge |
| `impressum-angaben.md` | Vorlage zum Ausfüllen: die acht Angaben für Impressum und Datenschutzerklärung |
| `recherche-auftrag-umlagen.md` | fertiger Auftragstext, um die U1/U2-Sätze je Kasse zusammensuchen zu lassen |
| `DOMAIN.md` | die Domain mit Railway verbinden — Schritt für Schritt, mit den Einträgen bei Squarespace |
| `DESKTOP.md` | das Programm zum Herunterladen: bauen, einstellen, was offen ist |
| `pruefungen/README.md` | wie die Nachweise laufen und wie man neue schreibt |

---

## So wird gearbeitet

Damit es auch nach einer Pause oder in einer neuen Sitzung gleich läuft:

1. **Besprechen → verstehen → implementieren → testen → abhaken.** Nichts wird
   abgehakt, weil es plausibel aussieht.
2. **Jeder Fund wird sofort erledigt**, auch wenn er nicht zur Aufgabe gehört.
3. **Nichts nur vorbereiten.** Entweder es funktioniert, oder es steht als offen
   in dieser Datei.
4. **Keine Zahl, die sich nicht belegen lässt.** Lieber sagen „das weiß ich
   nicht" als eine plausible Zahl erfinden — besonders bei Geld und Gesetzen.
5. **Jede nicht offensichtliche Entscheidung wird im Code begründet**, mit
   fortlaufender `§`-Nummer. Der Code erklärt das *Warum*, nicht das *Was*.
6. **Nachgewiesen wird am laufenden System**, nicht nur mit Modultests.
   Dazu gehört immer: kann eine fremde Leitung das auch?
7. **Diese Datei wird im selben Commit aktualisiert wie die Arbeit.**
