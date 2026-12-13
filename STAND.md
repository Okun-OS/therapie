# Stand — wo wir gerade stehen

**Diese Seite ist die Wahrheit.** Nicht das Gespräch, nicht die Erinnerung.
Wer wissen will, wo etwas steht, liest hier — und nur hier.

Zuletzt aktualisiert: **13.12.2026**

> **Regel für Claude:** Diese Datei wird bei **jedem** abgeschlossenen Punkt
> aktualisiert, im selben Commit wie die Arbeit. Nie später, nie gesammelt.
> Wenn diese Datei und die Wirklichkeit auseinandergehen, ist das ein Fehler
> wie jeder andere.

---

## Woran gerade gearbeitet wird

| | |
|---|---|
| **Baustelle** | **Kita-Edition** — die Stufen 1 bis 7 sind fertig (§297–§328, §346–§354): Tagesliste, Eltern-Zugang, Tür, Nachweise, Personalbedarf und Rückblick, Gruppenbuch und Kinderakte mit Verlauf, Abgleich und eigenen Feldern des Trägers; aus Stufe 7 die Termine der Einrichtung (§346), die Abstimmungen (§348 der Serverteil, §349 die Seite der Leitung und die der Eltern), der feste Heimweg mit den Geburtstagen (§351), die Teilnehmerliste eines Termins — die AG (§353) — und die Nachricht an die Eltern (§354). Aus Stufe 5 offen ist allein die Stellenbemessung nach dem Landesschlüssel (sie wartet auf den heutigen Wortlaut). **Stufe 8 ist gebaut:** Eltern erklären den festen Heimweg selbst, und die Einrichtung übernimmt oder lehnt ab — der Serverteil steht (§356), die Akte überschreibt beim Heimweg nichts mehr, was sie nicht gesehen hat (§357), die Leitung hat ihre Seite dazu (§360) und die Eltern ihre (§361) — damit kann zum ersten Mal wirklich eingereicht werden; die Einwilligungen stehen im Server (§366), die Leitung hat ihre Seite dazu (§367) und die Eltern ihre (§368) — damit kann zum ersten Mal wirklich eingewilligt werden; und die Gruppe sieht, wozu eingewilligt ist, wenn die Leitung es freigibt (§369); in der Akte jedes Kindes steht, wozu für dieses Kind eingewilligt ist (§371); für die Mitteilungen aufs Telefon der Eltern stehen der Teil auf dem Server (§375), der Hinweis zu jedem Anlass (§378) und die Seite, auf der Eltern sie einschalten (§379). **Entschieden am 11.12.2026** (die Antwort des Betreibers auf die Frage nach §379): **Stufe 9–11 werden jetzt gebaut**, danach die Stellenbemessung und §330, dann das Durchprüfen. **Stufe 9 läuft:** Das Gruppengerät — ein Tablet für EINE Gruppe, das eine Fachkraft mit ihrer PIN entsperrt — steht auf dem Server (§382), hat seine Seite (`/geraet`, §383), die Seite der Leitung und die Karte für die eigene PIN (§385). **Seit §359 hält sich eine offene Gruppenliste selbst aktuell:** Sie fragt alle halbe Minute, ob sich etwas geändert hat — am Telefon der Fachkraft, am Rechner der Leitung und am Tablet —, ohne ein Kind zu nennen und ohne Zeile im Zugriffsprotokoll. An einem echten Tablet und einem echten Telefon hat das noch niemand ausprobiert (`DEINE-LISTE.md` sagt, wie). **Chips für Kinder, die allein kommen (§390 bis §392):** Die Leitung weist in der Kinderakte einen Chip zu; hält das Kind ihn an ein Lesegerät am Tablet seiner Gruppe, steht es in der Liste als „gemeldet", und die Gruppe bestätigt. Gebaut für Lesegeräte, die sich wie eine Tastatur melden — **ein echtes hat das Programm noch nicht gesehen** (`DEINE-LISTE.md`, Frage 7). Offen aus Stufe 9: der Kiosk und die Lesegeräte als Bestand — **entschieden am 12.12.2026:** Lesegeräte sind solche, die sich wie eine Tastatur melden (USB oder Bluetooth); gebaut wird das nach dem Durchprüfen. **Stufe 10 (Essen-Planer):** Dazu steht ein Vorschlag in fünf Schritten im Konzept (§12.1.18), mit sechs Fragen an dich in `DEINE-LISTE.md` — **entschieden am 12.12.2026:** Es wird mit meinen Vorgaben gebaut (nur Mittagessen; Frist am Vortag, je Haus einstellbar; Bestellung als Liste und E-Mail; abgemeldet heißt auch vom Essen abgemeldet; Unverträglichkeiten zuletzt und nur mit Einwilligung; die Auswertung zählt die Essen je Tag). Gebaut ist davon noch nichts; es kommt nach dem Durchprüfen. **Stufe 11 hat begonnen, mit den Vorfällen und der Ersten Hilfe (dem Verbandbuch):** Seit §394 bis §396 gibt es das Verbandbuch in der Gruppenliste — am Telefon der Fachkraft, in der Übersicht der Leitung und am Tablet der Gruppe: Im Blatt des Kindes wird festgehalten, an seiner Zeile steht, DASS heute Erste Hilfe geleistet wurde, und hinter dem Knopf „Verbandbuch" steht, was geschah, mit Nachtragen, „Eltern informiert" und Zurückziehen. Seit §397 sieht die Leitung in der Kinderakte alles zu einem Kind und trägt dort für einen vergangenen Tag nach. Seit §398 gibt es das Verbandbuch eines Hauses für ein Jahr als Blatt zum Ausdrucken (Reiter „Nachweise") — **damit sind Vorfälle und Erste Hilfe fertig.** SSO und Gerätebindung aus Stufe 11 baue ich erst, wenn ein Kunde danach fragt (entschieden am 12.12.2026). **Das Durchprüfen läuft** (entschieden am 12.12.2026: direkt nach dem Verbandbuch). **Sein erster Teil (§399) hat etwas Ernstes gefunden:** Rund 35 ältere Schnittstellen prüften nur die ROLLE — nicht, ob der Datensatz zum eigenen Unternehmen, Standort oder zur eigenen Person gehört. Behoben; seitdem klopft `pruefungen/a7-mandantentrennung.mjs` bei jedem Einchecken alle Schnittstellen mit fremden Kennungen ab. **Vom Betreiber dazu: drei Dinge im Live-System nachsehen (`DEINE-LISTE.md`, ganz oben in Abschnitt 2).** **Der zweite Teil (§404) hat in der Verwaltung des Betreibers weitergesucht:** „Standort löschen" nahm nur die Zeile des Standorts weg und ließ alles liegen, was an ihm hing (jetzt: nur noch, wenn nichts mehr hängt — sonst steht in der Maske, was); eine Leitung konnte ihr eigenes Gerät als Empfänger für die Mitteilungen einer Beschäftigten eintragen (geschlossen). **Der dritte Teil (§407) betrifft die Zugänge:** Eine Sitzung ließ sich nicht beenden — ein gelöschtes Konto kam an den Schnittstellen bis zu dreißig Tage weiter, ein zurückgesetztes Passwort sperrte niemanden aus; und „Standortleitung wechseln" änderte nur die Person, nicht ihr Anmeldekonto: Die bisherige Leitung blieb Leitung, die neue wurde keine. Beides behoben. **Der vierte Teil (§412): Löschen heißt löschen.** „Unternehmen endgültig löschen" ließ 79 Tabellen liegen und die Konten angemeldet; gelöschte Dateien blieben mit ihrem Inhalt im Objektspeicher. Beides behoben. **Offen, beides Entscheidungen des Betreibers:** Der Status eines Unternehmens sperrt niemanden aus (§406), und ein Unternehmen kann einer ausgeschiedenen Person den Zugang nicht selbst nehmen (§408). **Alles steht in `DEINE-LISTE.md`, Abschnitt 2.** Danach geht das Durchprüfen weiter, dann der Essen-Planer, der Rest von Stufe 9 und die Stellenbemessung. **Seit dem 12.12.2026 arbeite ich sparsamer** (Wunsch des Betreibers): Gegenproben nur noch, wo ein Fehler wehtut; ältere Runden laufen nicht mehr nach jeder Änderung neu; kurze Einträge hier. **Der Lohn ist seit dem 09.12.2026 gesperrt** (Entscheidung des Betreibers, siehe „Als Nächstes") |
| **Zuletzt fertig** | §412 **Durchprüfen, vierter Teil — Löschen heißt löschen.** (1) **„Unternehmen endgültig löschen" (§405)** entfernte die Kinderdaten und die Zeile des Unternehmens; die Maske sagte „Alle Daten werden unwiderruflich gelöscht". 79 Tabellen tragen das Unternehmen als bloße Kennung, weitere hängen nur an Standort, Person oder Konto: Konten, Beschäftigte, Standorte, Zeiten, Abrechnungen, Chat und Dateien blieben stehen, und die Konten konnten sich weiter anmelden. Jetzt geht alles, was zum Unternehmen gehört — die Liste der Tabellen kommt aus dem Bauplan der Datenbank, eine neue Tabelle muss eingeteilt sein —, und seine Konten sind sofort draußen (§407). Der eingegebene Name wird auch vom Server verglichen; im Protokoll des Betreibers steht, dass und wie viel gelöscht wurde. (2) **Dateien (§411):** Wo die Zeile einer Datei gelöscht wurde (eine zurückgenommene Chat-Datei, die Unterlagen einer gelöschten Person), blieb ihr Inhalt im Objektspeicher liegen. Jetzt wird der Schlüssel in derselben Transaktion vorgemerkt und das Objekt danach entfernt; was sich nicht entfernen lässt, bleibt vorgemerkt. Eine Migration (`ObjektRest`) |
| **Nachweisstand** | **5054/5054 in 100 Prüfungen** — hier, frische Datenbank, Produktionsmodus (Check für Check wie bei §407; dazu die neue `a90-unternehmen-loeschen` mit 18). **Modultests: 3868 in 132 Dateien.** **Browser, gegen den fertigen Bau der frischen Kopie: 59 Prüfungen, 2596 Checks, 58 im ersten Durchgang grün; `kita-eltern-erklaerung` 71 von 72 — der Wackler aus §377 b, jetzt an der PRÜFUNG behoben und danach dreimal hintereinander 72 von 72 gegen denselben Bau (unten erklärt)** (am 13.12., die Systemprüfungen 01:50 bis 01:55, die Browser-Prüfungen 01:56 bis 02:30, die Wiederholungen bis 02:38 Uhr). **Gegenproben: 8 von 8 gefunden** (`pruefungen/gegenproben/s412.py`, Runde `ula`; 2407 Muster, keines mehrdeutig). Drei davon löschen mehr als das Programm und liefen deshalb in einer Kopie gegen eine Wegwerf-Datenbank — darunter die, auf die es ankommt: Ohne die Einschränkung auf das EINE Unternehmen wird jede Tabelle für alle geleert, und die Prüfung merkt es am Nachbarn (`UL03`). **Eine Berichtigung, auch zu §404:** Ruft man den Läufer mit einzelnen Kennungen auf, fährt er die Prüfung vorher NICHT unverändert. Die Gegenproben in der Kopie (hier `UL03` bis `UL05`, bei §404 `SL01` und `SL03`) hatten also keinen eigenen grünen Lauf davor — bei §404 stand „jede Runde mit grünem unveränderten Lauf davor", das stimmte für diese zwei nicht. Den unveränderten Lauf gegen eine frische Datenbank liefert jeweils die Kette. **NICHT geprüft:** dass ein Objekt wirklich aus dem Speicher verschwindet — in keiner Prüfumgebung gibt es einen Objektspeicher; gezeigt ist der Vermerk, und dass er VOR dem Löschen der Zeile entsteht (an einer Attrappe). Ein Unternehmen mit sehr vielen Zeilen oder Dateien (geprüft ist eine Zeile je Tabelle; Objekte gehen in Runden zu je 500). Ob die Einteilung jeder Tabelle die richtige ist — sie ist eine Setzung mit Gründen in `src/lib/unternehmen-loeschen.ts`. Was im Objektspeicher von FRÜHER verwaist liegt, kennt das Programm nicht (§413). **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`5caf733`):** GitHub: beide Läufe grün — 132 Dateien mit 3868 Modultests, 5054/5054 Checks in 100 Prüfungen. Live: `okun-workforce.com` meldet seit 02:48 Uhr den Stand `5caf733`; die Anmeldung antwortet (die neue Tabelle ist also angelegt). **Nicht geprüft:** das Löschen eines Unternehmens und das Entfernen eines Objekts am Live-System selbst — das eine löst nur der Betreiber aus, für das andere bräuchte es eine echte Datei dort. · **Davor (§407):** **5036/5036 in 99 Prüfungen** — hier, frische Datenbank, Produktionsmodus (Check für Check wie bei §404; dazu die neue `a9-sitzungen` mit 23). **Modultests: 3853 in 131 Dateien.** **Browser, gegen den fertigen Bau der frischen Kopie: 59 Prüfungen, 2596 Checks, alle 59 im ersten Durchgang grün — im ZWEITEN Anlauf der Kette; der erste fand einen Fehler von mir im Browser-Bündel (unten unter „Eigene Fehler")** (am 13.12., die Systemprüfungen 00:42 bis 00:48, die Browser-Prüfungen 00:49 bis 01:24, in zwei Stücken gegen denselben Bau Uhr). **Gegenproben: 12 von 12 gefunden** (`pruefungen/gegenproben/s407.py`, Runde `sza`: jede Zeile, die entscheidet, ob jemand drinbleibt oder draußen ist; 2398 Muster, keines mehrdeutig), mit grünem unveränderten Lauf davor. Der Haken am Klienten der Datenbank wird einmal angemeldet und sieht bei jedem Aufruf nach, was er tun soll — sonst hätte eine Gegenprobe an ihm bis zum Neustart die alte Fassung geprüft. Die älteren Runden liefen nicht noch einmal (sparsamer Modus). **NICHT geprüft:** die ersten Augenblicke nach dem Start des Servers (jede Marke gilt, bis die Tabelle geladen ist — sonst wäre nach jedem Ausrollen jede:r abgemeldet); mehrere Server nebeneinander (ein zweiter erfährt eine Änderung spätestens nach einer Minute; live läuft einer); eine Änderung an einem Konto an Prisma vorbei (die sieht der Haken nicht — im Programm gibt es keine, ein Wächter hält das fest). **Ob auf dem Live-System je eine Leitung gewechselt wurde** — dann passen dort Konto und Person nicht zusammen; zwei Abfragen dazu stehen in `DEINE-LISTE.md`. **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`f3a1e02`):** GitHub: beide Läufe grün — 131 Dateien mit 3853 Modultests, 5036/5036 Checks in 99 Prüfungen. Live: `okun-workforce.com` meldet seit 01:35 Uhr den Stand `f3a1e02`; die Anmeldung antwortet (eine falsche wird mit 401 abgewiesen — die neue Spalte am Konto ist also angelegt), die Abfragen ohne Anmeldung 401. **Nicht geprüft:** eine echte Anmeldung am Live-System — dafür habe ich kein Konto dort. · **Davor (§404):** **5012/5012 in 98 Prüfungen** — hier, frische Datenbank, Produktionsmodus (Check für Check wie bei §399; dazu die neue `a8-standort-loeschen` mit 22 und neun mehr in `e-kommunikation`). **Modultests: 3833 in 130 Dateien.** **Browser, gegen den fertigen Bau der frischen Kopie: 59 Prüfungen, 2596 Checks, alle 59 im ersten Durchgang grün** (die Systemprüfungen 22:54 bis 23:00, die Browser-Prüfungen 23:01 bis 23:36 — in ZWEI Stücken gegen denselben Bau und dieselbe Datenbank, dazwischen wurde der Server neu gestartet; alles vor Mitternacht, `kita-heimweg` um 23:14 Uhr) — `kita-heimweg` jetzt 65 Checks; das Bild der Maske „Standort löschen" mit der Liste angesehen. **Gegenproben: 9 von 9 gefunden** (`pruefungen/gegenproben/s404.py`: `pua` an der Anmeldung eines Geräts, `sla` am Löschen eines Standorts, `mdb` an der Meldung im Browser; 2385 Muster, keines mehrdeutig), jede Runde mit grünem unveränderten Lauf davor. Zwei davon (`SL01`, `SL03`) nehmen dem Löschen eines Standorts eine Bedingung; sie liefen deshalb in einer Kopie mit eigener Wegwerf-Datenbank und einem Entwicklungsserver dort (wie das geht, steht jetzt in `pruefungen/README.md`). Die älteren Runden liefen nicht noch einmal (sparsamer Modus). **NICHT geprüft:** dass eine unzulässige Adresse wirklich nicht AUFGERUFEN wird — in keiner Prüfumgebung ist der Versand eingerichtet, dort wird nie etwas aufgerufen; gezeigt ist, dass die Zeile beim Versand entfernt wird, und die Reihenfolge (erst aussortieren, dann aufrufen) hält ein Wächter am Quelltext. Der Augenblick zwischen Zählen und Löschen eines Standorts. Ob auf dem Live-System je ein Standort mit Daten gelöscht oder ein fremdes Gerät eingetragen wurde (Abfragen dazu in `DEINE-LISTE.md`; das zweite lässt sich nicht feststellen). Ob die Einteilung der 59 Tabellen in „geht mit" (18) und „hält auf" (41) für jede die richtige ist — sie ist eine Setzung, mit Begründung in `src/lib/standort-loeschen.ts`. **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`2090354`):** GitHub: beide Läufe grün — 130 Dateien mit 3833 Modultests, 5012/5012 Checks in 98 Prüfungen. Live: `okun-workforce.com` meldet seit 23:41 Uhr den Stand `2090354`; Anmeldeseite 200, die Abfrage eines Standorts ohne Anmeldung 401. · **Davor (§399):** **4982/4982 in 97 Prüfungen** — hier, frische Datenbank, Produktionsmodus (Check für Check wie bei §398; dazu die neue `a7-mandantentrennung` mit 25; `a-mitarbeiter` erwartet an einer Stelle jetzt 404 statt 403). **Modultests: 3814 in 128 Dateien.** **Browser, gegen den fertigen Bau der frischen Kopie: jetzt ALLE 59 Prüfungen (bisher 32), 2593 Checks, 57 Prüfungen im ersten Durchgang grün, zwei nach einer Korrektur an der PRÜFUNG gegen denselben Bau (`kita-heimweg` 60 von 62, danach 62 von 62; `alle-seiten-ohne-fehler` 94 von 95, danach 95 von 95 — beides unten erklärt)** (21:42 bis 22:18, die beiden Wiederholungen bis 22:23 Uhr). **Gegenproben: 39 von 39 gefunden** (`pruefungen/gegenproben/s399.py`, acht Runden `hm1` bis `hm8`: je Schnittstelle die EINE Bedingung weg, die seit §399 fragt, ob die Sitzung an den Datensatz darf; 2376 Muster, keines mehrdeutig), jede Runde mit grünem unveränderten Lauf davor. **Drei eigene Fehler dabei:** `HM033` wurde zuerst NICHT gefunden — das Abklopfen kommt an der Schnittstelle „Beschäftigte anlegen" nicht durch; eine gezielte Prüfung dazu, danach gefunden. `HM029` bis `HM031` waren falsch gebaut (sie nahmen die Bedingung gar nicht weg und wurden zu Recht nicht gefunden) — neu gebaut, gefunden. Und eine Gegenprobe hinterließ in der Datenbank einen Rest, an dem die nächste Runde schon unverändert rot wurde; die Prüfung räumt ihn jetzt weg. Die älteren Runden liefen nicht noch einmal (sparsamer Modus). **NICHT geprüft, und das ist das Wichtigste an diesem Eintrag:** ob die Lücken im Live-System je ausgenutzt wurden — an dessen Daten komme ich nicht (drei Abfragen dazu stehen in `DEINE-LISTE.md`). Die neue Prüfung findet, was sich mit geratenen Feldern auslösen lässt; dass eine Schnittstelle dicht ist, die eine Anfrage schon an ihrer Form abweist, beweist sie nicht. Kita-Edition, Elternbereich, Gruppengerät und die Anmeldung selbst prüft sie nicht (eigene Prüfungen). Ein echtes Telefon für die Leiste: nein — gemessen am nachgestellten. **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`c318e1c`):** GitHub: beide Läufe grün — 128 Dateien mit 3814 Modultests, 4982/4982 Checks in 97 Prüfungen. Live: `okun-workforce.com` meldet seit 22:29 Uhr den Stand `c318e1c`; Anmeldeseite 200, die Abfragen ohne Anmeldung 401 (Einladungen, Standort). **Was damit NICHT gesagt ist:** ob dort vorher jemand die Lücken genutzt hat — siehe `DEINE-LISTE.md`. · **Davor (§398):** **4957/4957 in 96 Prüfungen** — hier, frische Datenbank, Produktionsmodus (Check für Check wie bei §397; dazu neun neue in `az-kita-vorfall` und einer in `au-kita-gruppengeraet`). **Modultests: 3803 in 127 Dateien.** **Browser, gegen den fertigen Bau der frischen Kopie: 32 Prüfungen, 2145 Checks, 31 im ersten Durchgang grün; `kita-rueckblick` 54 von 55 — ihr Check nannte die Karten unter den Nachweisen wörtlich, und dort steht jetzt eine mehr; die Erwartung berichtigt (nur die Prüfung), danach 55 von 55 gegen denselben Bau** (18:12 bis 18:40 Uhr) — `kita-verbandbuch` jetzt 57 Checks; das Bild des Blatts und das Druckbild (als PDF) angesehen. **Gegenproben: 6 von 6 gefunden, jede an der gewollten Stelle** (`pruefungen/gegenproben/s398.py`: `HB001`–`HB005` am Server, `HB101` am Gruppengerät; 2337 Muster, keines mehrdeutig), mit grünem unveränderten Lauf davor. **Mit Absicht nur sechs** — zu der Frage, WER das Buch lesen darf und WAS darin steht; das Blatt selbst hat keine. **Die älteren Runden liefen nicht noch einmal** (sparsamer Modus): Ihre Muster treffen die geänderten Dateien weiter eindeutig, gefahren wurden sie gegen diesen Stand nicht. **NICHT geprüft:** ein echter Drucker (gemessen ist das Druckbild des Browsers); ein Jahr mit sehr vielen Einträgen (geprüft sind vier und neunzehn); die Rechtslage über das Gelesene hinaus (wie bei §394). **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`41b9e10`):** GitHub: beide Läufe grün — 127 Dateien mit 3803 Modultests, 4957/4957 Checks in 96 Prüfungen. Live: `okun-workforce.com` meldet den Stand `41b9e10`; das Blatt `/verbandbuch/…` antwortet (200, ohne Anmeldung zeigt es nichts), die Abfrage dahinter 401. · **Davor (§397):** **4947/4947 in 96 Prüfungen** — hier, frische Datenbank, Produktionsmodus (Check für Check wie bei §396). **Modultests: 3798 in 127 Dateien.** **Browser, gegen den fertigen Bau der frischen Kopie: 32 Prüfungen, 2138 Checks, alle im ersten Durchgang grün** (15:56 bis 16:22 Uhr) — `kita-verbandbuch` jetzt 50 Checks in drei Fenstern und sieben Bildern; das neue Bild angesehen. **Gegenproben: 3 von 3 gefunden, jede an der gewollten Stelle** (`pruefungen/gegenproben/s397.py`, `VA001`–`VA003`, im Browser; 2331 Muster, keines mehrdeutig), mit grünem unveränderten Lauf davor. **Mit Absicht nur drei, und die älteren Runden liefen NICHT noch einmal** (sparsamer Modus, siehe „Baustelle"): Wer lesen und festhalten darf, entscheidet der Server, und dessen Gegenproben stehen in §394; ihre Muster treffen den geänderten Baustein weiter eindeutig, gefahren wurden sie gegen diesen Stand nicht. **NICHT geprüft:** ein echtes Gerät; die Rechtslage über das Gelesene hinaus (wie bei §394). **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`8f85a6d`):** GitHub: beide Läufe grün — Modultests 3798 in 127 Dateien, `npm run pruefen` 4947/4947 in 96 Prüfungen. Live: `/api/health` nennt den Stand `8f85a6d` · **Davor (§396):** **4947/4947 in 96 Prüfungen** — hier, frische Datenbank, Produktionsmodus (`az-kita-vorfall.mjs` 97 statt 89 Checks; die anderen 95 Check für Check wie bei §395). **Modultests: 3797 in 127 Dateien** (`kita-vorfall.test.ts` jetzt 56 Tests; je ein neuer Wächter in `kita-listenstand` und `kita-geraeteseite`). **Browser, gegen den fertigen Bau der frischen Kopie: 32 Prüfungen, 2131 Checks, alle im ersten Durchgang grün** (15:06 bis 15:32 Uhr) — neu: `kita-verbandbuch` mit 43 Checks in zwei Fenstern (Telefon mit gestellter Uhr, Tablet) und sechs Bildern, alle angesehen. Vor dem Gesamtlauf liefen acht andere Browser-Prüfungen, die die Gruppenliste zeigen, einzeln gegen die Änderung (`kita-listenstand`, `kita-gruppengeraet`, `kita-gruppe-einwilligungen`, `kita-chip`, `kita-tuer`, `kita-heimweg`, `kita-teilnahme`, `kita-edition`): alle grün; zwei ihrer Bilder angesehen (die Liste trägt jetzt den Knopf „Verbandbuch"). **Gegenproben: 47 von 47 gefunden, jede an der gewollten Stelle** (`pruefungen/gegenproben/s396.py`, `VS001`–`VS301`; 2328 Muster, keines mehrdeutig): `vsm` 10 an der Regel und den Wächtern, `vsl` 1 und `vsg` 2 an den älteren Wächtern, `vsa` 6 an der Schnittstelle, `vsb` 27 im Browser, `vsz` 1 im ganzen Lauf des Browsers (dort zählt, dass der genannte Check UNTER den roten ist — von Hand nachgelesen). Alle sechs Runden mit grünem unveränderten Lauf davor. **Die Runde im Browser brach beim ersten Anlauf ab, zu Recht:** Ihr unveränderter Lauf war rot — fünf Checks lasen sofort nach einem Tipp, bevor die Seite neu gezeichnet hatte (unten). Nach der Berichtigung drei unveränderte Läufe grün, dann beide Browser-Runden neu. Die Runden von §394 (`vfm` 33, `az` 52 von 54) und §395 (`vzm` 12, `vzg` 2, `vza` 23) liefen gegen den neuen Stand noch einmal: alle wieder gefunden, an der gewollten Stelle; `vzu` (am Gruppengerät) nicht — weder die Prüfung noch die Dateien, in die sie Fehler einbaut, haben sich geändert. **Nur am Quelltext gehalten:** dass im Fenster eine Handlung zur Zeit läuft; dass der Server für die Zeile des Kindes den Inhalt nicht liest. **Eigene Fehler, gefunden und behoben** (unten bei §396): eine Fehlermeldung blieb im Formular stehen, nachdem die Eingabe berichtigt war, und nach der Begründung eines Zurückziehens stand ein doppelter Punkt — beides auf den Bildern gesehen, nicht in der Prüfung; ein Check prüfte nichts (eine Schleife mit „await" darin); fünf Checks lasen, bevor die Seite neu gezeichnet hatte (einmal rot im unveränderten Lauf vor einer Runde); zwei ältere Wächter schlugen an, zu Recht, und sind nachgezogen statt gelockert. **NICHT geprüft, und hier nicht prüfbar:** ein echtes Telefon, ein echtes Tablet; die Rechtslage über das Gelesene hinaus (wie bei §394). **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`aa182fe`):** GitHub: beide Läufe grün — Modultests 3797 in 127 Dateien, `npm run pruefen` 4947/4947 in 96 Prüfungen. Live: `/api/health` nennt den Stand `aa182fe` · **Davor (§395):** **4939/4939 in 96 Prüfungen** — hier, frische Datenbank, Produktionsmodus (`az-kita-vorfall.mjs` 89 statt 71 Checks, `au-kita-gruppengeraet.mjs` 219 statt 213; die anderen 94 Check für Check wie bei §394). **Modultests: 3782 in 127 Dateien** (`kita-vorfall.test.ts` jetzt 45 Tests). **Browser, gegen den fertigen Bau der frischen Kopie: 31 Prüfungen, 2088 Checks, alle im ersten Durchgang grün** (08:09 bis 08:34 Uhr) — unverändert, auch dieser Schritt hat keine Seite. **Gegenproben: 42 von 42 gefunden, jede an der gewollten Stelle** (`pruefungen/gegenproben/s395.py`, `VZ001`–`VZ302`; 2280 Muster, keines mehrdeutig): `vzm` 12 an der Regel und den Wächtern, `vzg` 2 an der Liste der Gerätewege, `vza` 23 an der Schnittstelle, `vzu` 5 am Gruppengerät. Alle vier Runden mit grünem unveränderten Lauf davor (45 Tests; 89 und 219 Checks). Die beiden Runden von §394 (`vfm` 33, `az` 52 von 54 — die zwei, die mehr löschen, weiter nicht gefahren) sind gegen den neuen Stand noch einmal gelaufen: alle wieder gefunden, an der gewollten Stelle. Danach kam noch EIN Satz im Katalog dazu (was von einem zurückgezogenen Eintrag bleibt) — nur Text, keine Regel; Modultests, `az` und der Musterabgleich liefen danach noch einmal, die Runden nicht. **Nur am Quelltext gehalten:** dass Ergänzen und Zurückziehen die Zeile des Eintrags sperren und DARUNTER nachsehen, ob er zurückgezogen ist — ob ein Nachtrag und ein Zurückziehen ohne die Sperre zusammenstoßen, hängt am Augenblick. **Eigene Fehler, gefunden und behoben** (unten bei §395): zuerst wurde an zwei Stellen nachgesehen, ob ein Eintrag zurückgezogen ist — doppelt gesichert, eine Gegenprobe mit einem Fehler hätte es nie gefunden; eine Prüfung erwartete am Gerät 403, wo es 405 gibt; acht Gegenproben aus §394 trafen nicht mehr (der Musterabgleich hat es gemeldet); ein Satz im Katalog sagte, von einem zurückgezogenen Eintrag bleibe „nur", wann — dabei bleibt auch die Begründung. **NICHT geprüft:** dieselben Dinge wie bei §394 — die Rechtslage über das Gelesene hinaus; und ein echtes Tablet. **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`81677bd`):** GitHub: beide Läufe grün — Modultests 3782 in 127 Dateien, `npm run pruefen` 4939/4939 in 96 Prüfungen. Live: `/api/health` nennt den Stand `81677bd`; `/api/kita/vorfaelle/[id]/zurueckziehen` antwortet ohne Anmeldung mit 401 (die Migration ist eingespielt, der Server läuft) · **Davor (§394):** **4915/4915 in 96 Prüfungen** — hier, frische Datenbank, Produktionsmodus (neu: `az-kita-vorfall.mjs` mit 71 Checks; die anderen 95 Check für Check wie bei §392). **Modultests: 3775 in 127 Dateien** (neu: `kita-vorfall.test.ts` mit 38 Tests — die Regel und Wächter am Quelltext). **Browser, gegen den fertigen Bau der frischen Kopie: 31 Prüfungen, 2088 Checks, alle im ersten Durchgang grün** (07:05 bis 07:30 Uhr) — unverändert, dieser Schritt hat keine Seite. **Gegenproben: 85 von 85 gefahrenen gefunden, jede an der gewollten Stelle** (`pruefungen/gegenproben/s394.py`, `VF001`–`VF154`; 2236 Muster, keines mehrdeutig): `vfm` 33 an der Regel und den Wächtern, `az` 52 von 54 (zwei nicht gefahren, siehe gleich) an der Schnittstelle. Beide Runden mit grünem unveränderten Lauf davor (38 Tests, 71 Checks). `VF024` fiel in ihrer ersten Fassung am falschen Test auf; die zweite ist allein nachgefahren und gefunden — ohne eigenen unveränderten Lauf davor, die Testdatei war seit dem der Runde unverändert. **Nicht gefahren, weil sie mehr löschen als das Programm:** `VF150` (die Stammdaten warten nicht auf die Einträge) und `VF151` (das restlose Entfernen zählt sie nicht) — sie laufen nur gegen eine Wegwerf-Datenbank; an der Regel hält beides ein Wächter (`VF029`, `VF025`, beide gefunden). **Nur am Quelltext gehalten:** dass unter den Sperren nachgesehen wird, ob derselbe Vorfall schon dasteht (zwei Anfragen im selben Augenblick stoßen nicht jedes Mal zusammen); dass „alle Kinderdaten entfernen" die Einträge mitnimmt. **Eigene Fehler, gefunden und behoben** (unten bei §394): ein doppelter Tipp hätte zwei gleiche Einträge angelegt — in einem Buch, aus dem sich nichts löschen lässt (beim Gegenlesen vor den Gegenproben gemerkt); dabei wäre ein nachgereichtes „Eltern informiert" still verloren gegangen (an der Systemprüfung aufgefallen); ein Check hing am Augenblick; drei ältere Gegenproben trafen nach meiner Änderung nicht mehr (der Musterabgleich hat es gemeldet); eine Gegenprobe fiel am falschen Test auf. **NICHT geprüft, und hier nicht prüfbar:** die Rechtslage über das Gelesene hinaus — dass die Pflicht auch für Kita-Kinder gilt, ist aus einer Zusammenfassung gelesen; was in einem Eintrag stehen MUSS, folgt dem Meldeblock aus dem Gedächtnis; § 193 SGB VII (Unfallanzeige) ist nicht nachgelesen. **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`c978950`):** GitHub: beide Läufe grün — Modultests 3775 in 127 Dateien, `npm run pruefen` 4915/4915 in 96 Prüfungen. Live: `/api/health` nennt den Stand `c978950`; `/api/kita/vorfaelle` und `/api/kita/vorfaelle/[id]` antworten ohne Anmeldung mit 401 (die Migration ist also eingespielt, der Server läuft). Der Stand davor (`16ced64`, nur Dokumente): beide Läufe grün · **Davor (§392):** **4844/4844 in 95 Prüfungen** — hier, frische Datenbank, Produktionsmodus (keine neue Prüfung an der Schnittstelle — alle 95 Check für Check wie bei §391). **Modultests: 3737 in 126 Dateien** (neu: `kita-chipleser.test.ts` mit 29 Tests — die Regel „Mensch oder Lesegerät", was das Tablet sagt, und Wächter am Quelltext der beiden Seiten; `kita-fehlertext` zählt die neue Karte mit, 42 statt 41; die übrigen wie bei §391). `tsc` ohne Fehler, `lint` mit der einen bekannten Warnung (`employee/krank/page.tsx`). **Browser, gegen den fertigen Bau der frischen Kopie: 31 Prüfungen, 2088 Checks, alle im ersten Durchgang grün** (05:36 bis 06:01 Uhr) — neu: `kita-chip` mit 50 Checks in zwei Fenstern (Leitung am Rechner, Tablet) und sechs Bildern, alle angesehen; ein Lesegerät wird nachgestellt (alle Tasten in einem Zug, vier Tausendstelsekunden auseinander). Die übrigen 30 Check für Check wie bei §391. Vor dem frischen Lauf liefen die sechs Prüfungen, die Tablet-Seite, Liste und Akte sonst festhalten (`kita-gruppengeraet`, `kita-listenstand`, `kita-tuer`, `kita-gruppenbuch`, `kita-geraete-leitung`, `kita-heimweg`), einzeln gegen die Änderung: alle grün. **Gegenproben: 52 von 52 gefunden, jede an der gewollten Stelle** (`pruefungen/gegenproben/s392.py`, `CB001`–`CB302`; 2146 Muster, keines mehrdeutig): `cbm` 25 an der Regel und den Wächtern, `cbb` 25 im Browser, `cbz` 2 im ganzen Lauf des Browsers (dort zählt, dass der genannte Check UNTER den roten ist — von Hand nachgelesen). Alle Runden mit grünem unveränderten Lauf davor. `CB302` blieb in ihrer ersten Fassung unbemerkt und ist in der zweiten gefunden (unten); `CB015` fiel zuerst an der ganzen Testdatei auf statt an ihrem Test — die Runde `cbm` lief danach noch einmal ganz. **Nur am Quelltext gehalten, im Browser NICHT bewiesen:** dass in einem Eingabefeld nichts zurückgehalten und nur das Enter eines Chips geschluckt wird (das Feld, in dem die Prüfung tippen könnte, schickt mit Enter ohnehin nichts ab); dass die Schwelle genau ein Zwanzigstel einer Sekunde ist (im Browser zeigt sich nur „schnell" gegen „von Hand"); der Satz im Gruppenbuch. **Eigene Fehler, gefunden und behoben** (unten bei §392): **Zwei Stellen nannten eine Meldung vom Chip weiter „von den Eltern"** — die Überschrift in der Liste und eine Zeile im Kinderblatt —, und die Prüfung war grün: Sie suchte den Text klein geschrieben, die Überschrift steht in Großbuchstaben da. Gesehen auf den Bildern. Eine Gegenprobe fiel an der ganzen Testdatei auf statt an ihrem Test; eine blieb in ihrer ersten Fassung unbemerkt, weil die gestellte Uhr des Browsers Fehler aus Zeitgebern schluckt (§393). **NICHT geprüft, und hier nicht prüfbar:** ein echtes Lesegerät (USB, Bluetooth), ein iPad; ob die gängigen Geräte schneller tippen als die Schwelle und Enter senden; ein Chip, während am Tablet jemand in einem Feld schreibt. **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`f5fdb96`):** beide Läufe auf GitHub grün — 4844/4844 in 95 Prüfungen und 3737 Modultests in 126 Dateien, aus den Protokollen gelesen; live meldet `/api/health` den Stand `f5fdb96`, `/geraet` antwortet mit 200. Mehr ist live NICHT geprüft: Dort ist kein Chip zugewiesen und keiner vorgehalten worden · **Davor (§391):** **4844/4844 in 95 Prüfungen** — hier, frische Datenbank, Produktionsmodus (neu: `ay-kita-chip-lesen.mjs` mit 38 Checks; `a6-elternzugang` nennt die neue Schnittstelle; die anderen 93 Prüfungen Check für Check wie bei §390). **Modultests: 3707 in 125 Dateien** (`kita-chip.test.ts` von 28 auf 39 Tests — die Regel und Wächter am Quelltext der neuen Schnittstelle; die übrigen wie bei §390). **Der Gesamtlauf der Prüfungen lief zweimal:** Beim ersten war `a6-elternzugang` rot (4843 von 4844) — die neue Schnittstelle stand nicht in der Liste der Schnittstellen ohne Rollenprüfung, mit Begründung. Nachgetragen; auf einer weiteren frischen Kopie dann 4844 von 4844. `tsc` ohne Fehler, `lint` mit der einen bekannten Warnung (`employee/krank/page.tsx`). **Browser, gegen den fertigen Bau der frischen Kopie: 30 Prüfungen, 2038 Checks, alle im ersten Durchgang grün, Check für Check wie bei §390** (04:03 bis 04:28 Uhr) — keine neue: Eine Seite gibt es zu den Chips noch nicht. Sie liefen gegen den ersten der beiden Baue; zwischen beiden liegt nur die eine Zeile in der Liste jener Prüfung, am Programm nichts. **Gegenproben: 27 von 27 gefunden, jede an der gewollten Stelle** (`pruefungen/gegenproben/s391.py`, `CL001`–`CL116`; 2094 Muster, keines mehrdeutig): `clm` 11 an Regel und Wächtern, `ay` 16 an der Schnittstelle. **Nur am Quelltext gehalten** (je ein Wächter mit Gegenprobe): die Sperre gegen zwei Meldungen im selben Augenblick (ob zwei Anfragen ohne sie zusammenstoßen, hängt am Zufall — dieselbe Lehre wie bei §390); dass ein Chip aus dem anderen Haus nicht gilt (an der Schnittstelle doppelt gesichert: Haus UND Gruppe). **Eigene Fehler, gefunden und behoben** (unten bei §391): Die neue Prüfung stolperte beim ersten Lauf über einen Chip ohne Kind, den eine Gegenprobe zu §390 in der Entwicklungsdatenbank hinterlassen hatte. Die erste Fassung der Antwort verriet mehr, als das Kind wissen muss. Die neue Schnittstelle fehlte in der Liste der Schnittstellen ohne Rollenprüfung — gemerkt erst im frischen Gesamtlauf. **NICHT geprüft, und hier nicht prüfbar:** ein echtes Lesegerät an einem echten Tablet; der Hinweis aufs Telefon der Fachkräfte (die Prüfung hat keines — der Weg ist derselbe wie bei den Meldungen der Eltern). **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`6afd652`):** beide Läufe auf GitHub grün — 4844/4844 in 95 Prüfungen und 3707 Modultests in 125 Dateien, aus den Protokollen gelesen; live meldet `/api/health` den Stand `6afd652`. Von außen, ohne Gerät: `POST /api/geraet/chip` antwortet mit 401. Mehr ist live NICHT geprüft: Dort ist kein Chip vorgehalten worden · **Davor (§390):** **4806/4806 in 94 Prüfungen** — hier, frische Datenbank, Produktionsmodus (neu: `ax-kita-chip.mjs` mit 47 Checks; die anderen 93 Prüfungen Check für Check wie bei §359). **Modultests: 3696 in 125 Dateien** (neu: `kita-chip.test.ts` mit 28 Tests; die übrigen 3668 wie bei §359 — zwei ältere Tests nennen jetzt auch den Chip). `tsc` ohne Fehler, `lint` mit der einen bekannten Warnung (`employee/krank/page.tsx`). **Browser, gegen den fertigen Bau der frischen Kopie: 30 Prüfungen, 2038 Checks, alle im ersten Durchgang grün, Check für Check wie bei §359** (03:08 bis 03:33 Uhr) — keine neue: Zu den Chips gibt es noch keine Seite. **Gegenproben: 50 von 50 gefunden, jede an der gewollten Stelle** (`pruefungen/gegenproben/s390.py`, `I001`–`I129`; 2067 Muster, keines mehrdeutig): `chm` 22 an Regel, Siegel und Wächtern, `ax` 28 an der Schnittstelle — eine je Fähigkeit, an der Stelle, an der sie am billigsten ist. **Eine Gegenprobe habe ich herausgenommen** (`I110`, zugewiesen ohne die Sperre des Trägers): Ob zwei Anfragen zugleich wirklich zusammenstoßen, hängt am Augenblick — in einem Durchgang fiel sie auf (der Server antwortete der zweiten mit 500), im nächsten nicht. Die Sperre hält ein Wächter am Quelltext (`I021`); der Check „zwei Fenster zugleich" zeigt nur, dass MIT ihr eine Absage herauskommt und kein Fehler. **Eigene Fehler, gefunden und behoben** (unten bei §390): Ein vorhandener Chip wäre stillschweigend überschrieben worden — gefunden beim Wiederlesen, von keiner Prüfung. Drei ältere Gegenproben-Muster trafen nach meinen Einfügungen nichts mehr. **NICHT geprüft, und hier nicht prüfbar:** ein echter Chip an einem echten Lesegerät — welche Nummern die Geräte wirklich liefern, zeigt erst eines auf dem Tisch. Dass ein Siegel ohne den Schlüssel nicht nachzurechnen ist, folgt aus der Bauart (ein Test zeigt nur, dass es kein bloßer Abdruck ist). **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`4831afc`):** beide Läufe auf GitHub grün — 4806/4806 in 94 Prüfungen und 3696 Modultests in 125 Dateien, aus den Protokollen gelesen; live meldet `/api/health` den Stand `4831afc` (die Migration ist dort also gelaufen). Von außen, ohne Anmeldung: `PUT /api/kita/kinder/…/chip` antwortet mit 401. Mehr ist live NICHT geprüft: Dort ist kein Chip zugewiesen worden · **Davor (§359):** **4759/4759 in 93 Prüfungen** — hier, frische Datenbank, Produktionsmodus (neu: `aw-kita-listenstand.mjs` mit 58 Checks — sie wartet einmal über einen Minutenwechsel und dauert deshalb bis zu einer Minute länger als die anderen; die anderen 92 Prüfungen Check für Check wie bei §385). **Modultests: 3668 in 124 Dateien** (neu: `kita-listenstand.test.ts` mit 47 Tests — die Regel und Wächter am Quelltext der beiden Schnittstellen und der Liste; die übrigen 3621 wie bei §385 — drei ältere Tests stehen jetzt auf dem neuen Platz des Quelltexts, keiner kam dazu, keiner fiel weg). `tsc` ohne Fehler, `lint` mit der einen bekannten Warnung (`employee/krank/page.tsx`). **Browser, gegen den fertigen Bau der frischen Kopie: 30 Prüfungen, 2038 Checks, alle im ersten Durchgang grün** (02:00 bis 02:25 Uhr) — neu: `kita-listenstand` mit 82 Checks in drei Fenstern (Fachkraft am Telefon, Leitung am Rechner, Tablet) und fünf Bildern, alle angesehen (zwei zeigen die Knöpfe blass — mitten in ihrer Pause); die Uhr der Seite wird dafür gestellt. Die übrigen 29 Browser-Prüfungen Check für Check wie bei §385 (`kita-gruppengeraet` weiter 99 — einer ihrer Checks kennt jetzt den dritten stillen Weg und heißt danach); der fertige Bau brauchte keinen zweiten Anlauf. Vor dem frischen Lauf liefen gegen den Entwicklungsserver einzeln die Prüfungen, die die geänderte Liste sonst festhalten (`aa`, `ac`, `au`; im Browser `kita-gruppengeraet`, `kita-edition`, `kita-gruppe-einwilligungen`): Zwei waren zuerst nicht grün — eine zu Recht (die stillen Wege, unten), eine aus einem Grund, der mit §359 nichts zu tun hat (§389). **Gegenproben: 132 von 132 gefunden, jede an der gewollten Stelle** (`pruefungen/gegenproben/s359.py`, `Z001`–`Z301`; 2015 Muster, keines mehrdeutig): `lsm` 69 von 69 an der Regel und den Wächtern, `lsa` 21 von 21 an der Schnittstelle, `lsb` 41 von 41 im Browser, `lsz` 1 von 1 im ganzen Lauf des Browsers (dort zählt, dass der genannte Check UNTER den roten ist — von Hand nachgelesen). Alle vier Runden liefen zuletzt gegen genau den Stand, der eingecheckt ist, jede mit einem grünen unveränderten Lauf davor. `lsm` und `lsb` liefen nach zwei späten Korrekturen noch einmal ganz (unten); in einem früheren Durchgang von `lsb` fiel eine Gegenprobe an einem anderen Check auf als vermerkt (`Z229` — der Vermerk ist berichtigt), und ein Durchgang brach ab, weil schon der unveränderte Lauf rot war (der Check am Tablet, unten). **Dazu eine Gegenprobe von Hand, mit zwei Eingriffen:** Die Abfrage am Tablet ist doppelt gesichert (die Seite schickt sie still, und ihr Weg ist auf dem Server still) — erst wenn BEIDES fehlt, wird „Fünf Minuten ohne Berührung: Das Tablet sperrt" rot. So gelaufen und gefunden: 74 von 82, der Check unter den acht roten. **Nur am Quelltext gehalten, im Browser NICHT bewiesen** (je ein Wächter und die Gegenprobe am Wächter): dass eine überholte Antwort der ABFRAGE verfällt und dass während einer Buchung nicht gefragt wird — den Augenblick kann keine Prüfung herstellen; dass im offenen Blatt JEDER Knopf ruht (mitgeschrieben sind die Knöpfe der Zeilen, der zum Durchzählen und im Blatt der eine zum Kommen); dass die Abfrage keinen Lauf „nicht erschienen" auslöst (der Lauf ist von außen nicht zu sehen); dass der Takt genau dreißig Sekunden ist — eine gestellte Uhr zeigt nur einen zu langsamen, die Zahl hält der Test an der Regel. **Eigene Fehler, gefunden und behoben** (einzeln unten bei §359): **Beim Aufwecken wäre die Liste zweimal geholt worden** — der Abruf des Aufweckens und der überfällige Takt laufen im selben Augenblick an, die Frage ging mit dem ALTEN Stand hinaus, fand einen Unterschied und holte die Liste ein zweites Mal (eine zweite Zeile im Zugriffsprotokoll, hinter der nichts Neues stand). **Eine Liste, die sich von selbst ändert, kann sich unter einem Finger ändern** — daher die Pause der Knöpfe. Beides gefunden beim Wiederlesen der eigenen Änderung, von keiner Prüfung. **Die Pause galt zuerst nicht für die Liste, die sich von selbst SCHLIESST:** Wo eben „Kommt" stand, steht dann der Notausgang — gesehen an zwei Bildern nebeneinander, als die Runden schon liefen; sie liefen danach noch einmal. **Beide neuen Prüfungen hingen an der Tageszeit**, und ein Kommentar behauptete das Gegenteil (ein Kind ohne vereinbarte Zeiten wird um 09:30 fällig — der Stand hätte sich mitten in der Prüfung von selbst geändert). **Der Entwicklungsserver starb mitten in einer Runde** an seiner Frist; vierzehn Gegenproben galten als „gefunden" nur durch den Abbruch und liefen noch einmal. Eine Gegenprobe tat zuerst das Gegenteil dessen, was ihr Name sagte (`Z069`). Fünf ältere Muster und drei ältere Tests hielten Quelltext an seinem ALTEN Platz fest. **Ein Check am Tablet hing an der Antwortzeit des Servers** (er zählte Abfragen über mehrere Zeitsprünge, ohne auf die Antworten zu warten) — der unveränderte Lauf vor einer Runde war deshalb einmal rot. **Gesehen und NICHT geändert** (§388 und §389, unten): Am Telefon liegt der schwebende Hilfe-Knopf über einem Teil des Knopfs der Zeile, die gerade an seiner Stelle steht; die Kopfzeile der App nennt das Datum des Geräts, die Liste das des Hauses; `ac-kita-tuer.mjs` wartet den täglichen Lauf nicht ab. **NICHT geprüft, und hier nicht prüfbar:** ein echtes Tablet und ein echtes Telefon; ein Browser, der im Hintergrund die Uhr anhält; ob sieben Zehntelsekunden für einen Finger, der schon unterwegs ist, die richtige Dauer sind; dass sich mit einem neuen `KITA_SCHLUESSEL` jeder Stand einmal ändert (folgt aus der Bauart). Der Nachtrag zu §385 (`bd94f01`) lief auf GitHub in beiden Läufen grün (4701/4701 in 92 Prüfungen, 3621 Modultests in 123 Dateien) und war live. **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`e3978bd`):** beide Läufe auf GitHub grün — 4759/4759 in 93 Prüfungen und 3668 Modultests in 124 Dateien, aus den Protokollen gelesen; live meldet `/api/health` den Stand `e3978bd`. Von außen, ohne Anmeldung: `/api/kita/gruppe/stand` und `/api/kita/gruppe` antworten mit 401, `/geraet` mit 200. Mehr ist live NICHT geprüft: Eine offene Gruppenliste ist dort in keinem Browser geöffnet worden · **Davor (§385):** **4701/4701 in 92 Prüfungen** — hier, frische Datenbank, Produktionsmodus (keine neue Prüfung an der Schnittstelle; `au-kita-gruppengeraet.mjs` ist von 199 auf 213 Checks gewachsen — die Häuser in der Antwort für die Leitung, „ein Gerät im Haus" in der Auskunft über die eigene PIN und das Gerät im Zugriffsprotokoll; die übrigen 91 Prüfungen haben dieselben Zahlen wie bei §383, je Prüfung verglichen). **Modultests: 3621 in 123 Dateien** (neu: `kita-geraeteverwaltung.test.ts` mit 73 Tests — die Regeln der beiden Karten und Wächter an ihrem Quelltext; zwei weitere kommen vom Wächter aus §318, der jede Karte der Kita-Edition einzeln prüft — auch die beiden neuen schreiben Fehler über `fehlertext()`). `tsc` ohne Fehler, `lint` mit der einen bekannten Warnung (`employee/krank/page.tsx`). **Browser, gegen den fertigen Bau der frischen Kopie: 29 Prüfungen, 1956 Checks, alle im ersten Durchgang grün** (22:12 bis 22:37 Uhr) — neu: `kita-geraete-leitung` mit 99 Checks in drei Fenstern (Leitung am Rechner, Fachkraft am Telefon, Tablet) und neun Bildern, alle angesehen. Die Fenster stehen in einer Zeitzone, in der gerade ein anderer Tag ist als in Berlin. Der Bau brauchte keinen zweiten Anlauf; die übrigen 28 Browser-Prüfungen haben dieselben Zahlen wie bei §383. **Gegenproben: 166 von 166 gefunden** (`pruefungen/gegenproben/s385.py`, `Y001`–`Y404`; 1871 Muster, keines mehrdeutig): `gvm` 78 von 78 an den Regeln und Wächtern, `aug` 15 von 15 an der Schnittstelle, `glb` 69 von 69 im Browser, `glz` 4 von 4 im ganzen Lauf des Browsers (dort zählt, dass der genannte Check UNTER den roten ist — von Hand nachgelesen). Die 162 aus `gvm`, `aug` und `glb` fielen jede an dem Test oder Check auf, den ihre Zeile vorhersagt. `gvm` lief nach dem Umstellen der Tests noch einmal ganz (77 von 77); `Y132` kam danach dazu und lief einzeln, die Testdatei unmittelbar davor unverändert grün. `aug` lief, bevor die Browser-Prüfung auf die fremde Zeitzone umgestellt wurde — das betrifft die Prüfung an der Schnittstelle nicht. `glb` und `glz` liefen gegen den Entwicklungsserver, mit dem Stand, der eingecheckt ist (bis auf den Test zu `Y132`). **Zwei Gegenproben blieben im ersten Durchgang unbemerkt (75 von 77):** `Y010` und `Y011`, „Uhrzeit" und „Datum in der Zeit des Rechners statt der von Berlin". Der Läufer der Gegenproben stellt seine Kinder auf Berliner Zeit — dort IST die Zeit des Rechners die von Berlin. Im Kopf der Testdatei stand, die Tests liefen in Weltzeit und merkten es; das war falsch. Jetzt stellen zwei Tests die Zeitzone selbst um (auf drei, die nicht Berlin sind), und die Fenster der Browser-Prüfung stehen in einer fremden (`Y310`, `Y371`). **Nur am Quelltext gehalten, im Browser NICHT bewiesen** (je ein Wächter und die Gegenprobe am Wächter): dass eine überholte Antwort nichts mehr setzt (`folge`); dass nie zwei Handlungen zugleich hinausgehen (`beschaeftigt` — im Browser nur zusammen mit dem zweiten Schutz zu zeigen: `Y339` hat zwei Eingriffe); dass die Karte für die eigene PIN neu liest, wenn die Leitung nebenan eine PIN entzieht (`anstoss`). Den Augenblick kann keine Prüfung herstellen. Ebenso ohne eigene Gegenprobe im Browser: „Unter dem frischen Code steht ‚wartet', nicht ‚verbunden'" — rot würde der Check nur, wenn eine alte Auskunft nach dem neuen Code ankäme UND das Blatt ihr glaubte; beides halten Tests und Wächter einzeln. **Eigene Fehler, gefunden und behoben** (einzeln unten bei §385): **Die Karte für die eigene PIN ließ zwei Schreibvorgänge zugleich hinaus** — die Knöpfe waren gesperrt, solange einer lief, die Eingabetaste nicht; gefunden beim Wiederlesen der Schreibwege, kein Test fragte danach. Die erste Fassung hatte Passwortfelder. Die erste Fassung verglich mit der Uhr des Rechners. **Die Browser-Prüfung stellte den Fall nicht her, nach dem ihr Check hieß** („abgeschickt wird, was die Felder zeigen" — mit lauter Feldern, die niemand angefasst hatte). Die zwei Gegenproben zur Zeitzone (oben). Ein geänderter Satz im Verzeichnis der Kinderdaten ohne Test. In `pruefungen/README.md` stand schon, die Fenster stünden in fremder Zeitzone, bevor die Prüfung es tat. **Gesehen und NICHT geändert** (§386 und §387, unten): Vier ältere Karten der Kita-Edition — darunter das Zugriffsprotokoll — zeigen Zeitpunkte in der Zeit des Rechners, nicht in der von Berlin; zwei ältere Testdateien stellen die Zeitzone nach dem Umstellen nicht sauber zurück. **NICHT geprüft, und hier nicht prüfbar:** ein echtes Tablet und ein echtes Telefon; ob ein Passwort-Manager bei den PIN-Feldern etwas anbietet (dafür sind sie keine Passwortfelder — dass ein bestimmter Manager deshalb schweigt, zeigt kein Fenster ohne Manager); ein Browser, der die Punkte nicht kennt (`-webkit-text-security`) — dort stünden die Ziffern lesbar im Feld. **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`6b89d29`):** beide Läufe auf GitHub grün — 4701/4701 in 92 Prüfungen und 3621 Modultests in 123 Dateien, aus den Protokollen gelesen; live meldet `/api/health` den Stand `6b89d29`. Von außen, ohne Anmeldung: `/api/kita/geraete`, `/api/kita/pin` und `/api/kita/zugriffe` antworten mit 401, `/geraet` mit 200. Mehr ist live NICHT geprüft: Die beiden Karten sind dort in keinem Browser geöffnet worden — das ginge nur mit einer Anmeldung an der Produktion —, und ob dort schon jemand ein Gerät angelegt hat, weiß ich nicht. Nachgeholt: Die beiden Läufe des Nachtrags zu §383 (`75cce86`) waren ebenfalls grün · **Davor (§383):** **4687/4687 in 92 Prüfungen** — hier, frische Datenbank, Produktionsmodus (keine neue Prüfung an der Schnittstelle; `au-kita-gruppengeraet.mjs` ist von 187 auf 199 Checks gewachsen — das Lebenszeichen und die Uhrzeit des Servers in der Auskunft; die anderen 91 Prüfungen haben dieselbe Zahl wie beim Stand davor — je Prüfung verglichen) · 3546 Modultests (122 Dateien; neu: `kita-geraeteseite.test.ts` mit 85 Tests — die Regeln der Seite ohne Browser: was auf eine Auskunft des Servers folgt, wann ein Lebenszeichen fällig ist, wann die Ansage beginnt, was „still" hinausgeht; dazu Wächter am Quelltext für das, was sich im Browser nicht herstellen lässt) · tsc und lint ohne Fehler · **Browser, gegen den fertigen Bau der frischen Kopie: 28 Prüfungen, 1857 Checks, alle im ersten Durchgang grün** (19:12 bis 19:36 Uhr) — neu: `kita-gruppengeraet` mit 99 Checks, in einem eigenen Haus, mit den Maßen eines Tablets und einer Uhr, die sich vorstellen lässt; ihre acht Bilder habe ich angesehen. Gegen einen fertigen Bau lief die neue Prüfung dabei zum ersten Mal (vorher nur am Entwicklungsserver); das Gerüst der Seite lief beim ersten Laden an. **Gegenproben: 171 von 171 gefunden — im Browser erst im zweiten Anlauf.** `gsm` 95 von 95 an den Regeln und Wächtern: 93 gleich an der vorhergesagten Stelle; `X061` und `X063` fielen an einem anderen Wächter auf, weil der seinen Ausschnitt an Stellen festmachte, die andere Tests festhalten — entkoppelt, die sieben Gegenproben ringsum wiederholt, alle an ihrer Stelle; am Ende lief die Runde noch einmal ganz, mit der letzten Fassung der Seite: 95 von 95 an ihrer Stelle. `ggw` 2 von 2 (der achte Weg des Geräts) und `aul` 9 von 9 an der Schnittstelle, alle an der vorhergesagten Stelle — diese beiden liefen vor der letzten Änderung an der Seite und sind danach nicht wiederholt; sie gelten dem Server, an dem sich seither nichts geändert hat. `ggb` im Browser: 62 von 62, alle an der vorhergesagten Stelle — aber erst im zweiten Anlauf (der nächste Absatz). `ggz` 3 von 3 — das sind die drei Zusammenfassungen am Ende der Browser-Prüfung (jede Anfrage trug den Kopf des Geräts; „still" ging keine Buchung hinaus; kein Weg war dem Gerät verwehrt). Sie können nie der ERSTE rote Check sein; ihre Gegenproben laufen deshalb im ganzen Durchgang, und „gefunden" heißt dort: Der gemeinte Check ist UNTER den roten — je Gegenprobe von Hand im Protokoll nachgesehen, das vergleicht kein Werkzeug. Drei Gegenproben haben ZWEI Eingriffe, weil zwei Sicherungen hintereinander stehen und eine allein nichts zeigt (`X220`, `X224`, `X251`). Vor jeder Runde lief die Prüfung unverändert (grün), danach der Musterabgleich (1702 Muster, alle eindeutig). **Drei Gegenproben blieben in der ersten Browser-Runde unbemerkt (59 von 62).** `X234` (nach „Fertig" ohne Netz öffnet ein Neuladen die Liste) und `X250` (nach einem Neuladen rechnet die Seite mit vollen fünf Minuten): Der Entwicklungsserver baut jede Seite zur Probe zweimal auf; die Seite fragte dort zweimal nach dem Stand, und die zweite Antwort stellte richtig, was die erste falsch machte — bei `X234` nach einem Augenblick, in dem die Liste offen war. Der fertige Bau baut einmal auf (dort hätte sich der Fehler gezeigt — so gerechnet, nicht ausprobiert), aber die Gegenproben laufen am Entwicklungsserver. Geändert: Die Seite räumt beim Abbauen ab, sodass beim Laden überall EINE Auskunft gilt (ein Wächter und `X095`), und der Check fragt jetzt, ob seit dem Neuladen irgendetwas von der Liste geholt wurde, nicht nur, welcher Bildschirm am Ende dasteht. `X239` (ein Lebenszeichen jede Sekunde statt alle dreißig): Der Check „kein weiteres in derselben halben Minute" sah nur 0,6 Sekunden hin; er stellt die Uhr jetzt zwanzig Sekunden vor. Danach lief die ganze Runde noch einmal, mit der geänderten Seite. **Nur am Quelltext gehalten, im Browser NICHT bewiesen** (je ein Wächter, und die Gegenprobe am Wächter): dass eine Antwort des Servers nicht mehr gilt, wenn inzwischen jemand getippt hat, und dass eine alte Auskunft die Frist nicht zurückstellt (`X081` bis `X087`); dass das Lebenszeichen einem Gerät, das in genau diesem Augenblick gesperrt wird, 423 sagt und nicht „ok" (`X074`) — den Augenblick kann keine Prüfung herstellen. Ebenso nur ein Wächter: dass der Dienst, der die App ohne Netz benutzbar macht, keine Antwort der Kita-Edition aufhebt (`X075` bis `X077`); die Browser-Prüfung schaltet diesen Dienst ab. **Eigene Fehler, gefunden und behoben** (einzeln unten bei §383): **Das Neuladen der Seite hätte verlängert** — die Liste ging danach zu Recht wieder auf, aber ihr erstes Laden zählte als Berührung; ein Kiosk-Browser, der die Seite alle paar Minuten von selbst neu lädt, hätte das Gerät für immer offen gehalten. Gefunden beim Wiederlesen vor dem Einchecken, nicht von einer Prüfung. Die erste Fassung der Seite hatte zehn Fehler im Entwurf (unter anderem: Das bloße Aufwecken des Tablets hätte verlängert; eine Auskunft von eben hätte den gesperrten Bildschirm über eine frisch entsperrte Liste legen können; ein doppelter Tipp wären zwei gezählte Fehlversuche gewesen) — gefunden beim Lesen vor dem ersten Test, die Seite neu geschrieben. Zwei vorhandene Wächter und ein Muster hielten Code an seiner alten Stelle fest, und ich hatte die ganze Modulsuite nach dem Umbau der Liste nicht gleich laufen lassen. In der Browser-Prüfung: ein Ausdruck, der dreißig Sekunden auf etwas wartete, das nicht da sein sollte, während die vorgestellte Uhr weiterlief (zweimal rot); ein Helfer, der die erste Antwort auf einem Weg nahm und einmal die einer früheren Anfrage erwischte (einmal rot nach dreimal grün) — beides gelesen, nicht wiederholt. **Die erste Browser-Runde der Gegenproben brach ab, bevor sie begann:** Die unveränderte Prüfung war am ersten Check rot. Ein frisch gestarteter Entwicklungsserver zeigt die erste Seite, die ein Browser lädt, gelegentlich so, dass ihr Gerüst nie anläuft (hier: vier von acht ersten Aufrufen; alle Dateien geladen, kein Fehler in der Konsole, keine Anfrage offen). Meine erste Erklärung — der Entwicklungsserver stand auf den Dateien eines fertigen Baus — war falsch: Es geschah auch auf einem leeren Stand. Die Prüfung lädt jetzt bis zu dreimal, solange das Gerüst nicht angelaufen ist, und sagt es dann. NICHT geklärt ist die Ursache; ich habe es auch nicht ohne die vorgestellte Uhr versucht. **NICHT geprüft, und hier nicht prüfbar:** ein echtes Tablet — ob es der Seite überhaupt Bescheid gibt, wenn der Bildschirm dunkel wird (davon hängt ab, ob die Abdeckung greift, bevor jemand hinsieht), wie die Bildschirmtastatur das Ziffernfeld verdeckt, was ein Kiosk-Browser tut; die Seite zusammen mit dem Dienst im Browser; ob fünf Minuten und dreißig Sekunden im Gruppenraum passen. Und: Niemand außer den Prüfungen hat die Seite bisher benutzt — es gibt noch keinen Weg, ohne die Schnittstelle an einen Code zu kommen (§385). **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`6c6057b`):** beide Läufe auf GitHub grün — 4687/4687 in 92 Prüfungen und 3546 Modultests in 122 Dateien, aus den Protokollen gelesen; live meldet `/api/health` den Stand `6c6057b`. Von außen, ohne Anmeldung: `/geraet` antwortet mit 200 und trägt „noindex, nofollow" und „no-referrer"; das Lebenszeichen ohne alles 401, mit dem Kopf der Geräteseite, aber ohne Keks ebenfalls 401 (`GERAET_UNBEKANNT`), die Auskunft `/api/geraet` genauso. Mehr ist live NICHT geprüft: Die Seite ist dort in keinem Browser geöffnet worden, und ein Gerät hat dort niemand angelegt — das geht erst mit der Seite der Leitung (§385) · **Davor (§382):** **4675/4675 in 92 Prüfungen** — hier, frische Datenbank, Produktionsmodus (neu: `au-kita-gruppengeraet.mjs` mit 187 Checks; die anderen 91 Prüfungen haben dieselbe Zahl wie vorher — je Prüfung verglichen mit dem Lauf auf GitHub zum Stand davor) · 3460 Modultests (121 Dateien; neu: `kita-gruppengeraet.test.ts` mit 62 Tests — der Code, die PIN, die Zählung der Fehlversuche, die fünf Minuten, die sieben Wege, die Namen auf dem gesperrten Bildschirm, und Wächter am Quelltext für das, was sich an der Schnittstelle nicht einzeln zeigen lässt) · **Browser, gegen den fertigen Bau der frischen Kopie: 27 Prüfungen, 1758 Checks, alle im ersten Durchgang grün** (14:47 bis 15:10 Uhr) — keine neue: §382 hat keine Seite. **Gegenproben: 189 von 189 gefunden** — `ggm` 96 von 96 an Tests und Wächtern, alle an der vorhergesagten Stelle; `au` 93 von 93 an der Schnittstelle, 92 gleich an der vorhergesagten Stelle und eine erst nach einer Berichtigung der Prüfung: `D164` („die richtige PIN setzt die Zählung nicht zurück") fiel an dem Check auf, der fragt, WER entsperrt hat — er fragte nebenbei auch nach der Zahl. Herausgelöst in einen eigenen Check, wiederholt, dort gefunden. Vier Gegenproben haben ZWEI Eingriffe, weil dort zwei Sicherungen hintereinander stehen und eine allein nichts zeigt (`D145`, `D153`, `D171`, `D174`). Sechs nehmen einem Löschbefehl eine Bedingung weg (`D091`, `D092`, `D187` bis `D190`); sie laufen nicht gegen `therapie_dev`, sondern nur gegen die Wegwerf-Datenbank der frischen Kopie — alle sechs gefunden, an der vorhergesagten Stelle. Vor jeder Runde lief die Prüfung unverändert (grün), danach der Musterabgleich (1527 Muster, alle eindeutig). **Nur am Quelltext gehalten, an der Schnittstelle NICHT bewiesen** (je ein Wächter, und die Gegenprobe am Wächter): dass beim Entsperren noch DASSELBE Tablet am Gerät hängt (`D072`) und das Gerät noch eingeschaltet ist (`D073`); dass sich an ein ausgeschaltetes Gerät nicht koppeln lässt (`D068`); dass das Verlängern nichts wieder öffnet, was inzwischen jemand anders entsperrt hat (`D075`), und allein auch nichts Abgelaufenes (`D076`) — dafür bräuchte es zwei Anfragen im selben Augenblick; dass die Auskunft einer Beschäftigten von der PIN nur zeigt, DASS es sie gibt (`D087`), und dass mit dem Löschen ihrer Daten auch ein Gerät schließt, das mit ihrer PIN offen steht (`D088`). **Eigene Fehler, gefunden und behoben** (einzeln unten bei §382): Das Entsperren stand zuerst nur an der Zeile des Geräts — jeder Browser mit dem Keks des Geräts wäre offen gewesen, nicht nur der, der die PIN geschickt hat; Tests rechneten mit den Zahlen des Programms statt mit ausgeschriebenen (eine geänderte Zahl wäre grün geblieben); drei Fähigkeiten hatten keinen Check, ein zweiter Riegel keinen Wächter; Checks standen in der falschen Reihenfolge oder hießen „(Ausgangslage)", obwohl sie etwas behaupten. **Die erste Gesamtprüfung war rot (4594 von 4645), ohne dass am Programm etwas war:** Der Rechendienst lief nach einem Neustart des Containers nicht, und die Kette setzte ihn voraus; sie startet ihn jetzt selbst und lief danach ganz neu. **NICHT geprüft, und hier nicht prüfbar:** alles, was ein Mensch sieht — es gibt noch keine Seite; ein echtes Tablet; ob fünf Minuten im Gruppenraum passen. Dazu: Die Bremse vor dem Koppeln ist eine Bremse, keine harte Grenze (gleichzeitige Anfragen können sie überschreiten); und wird die Prüfung hart abgebrochen, können Fehlversuche ihrer Absenderadresse liegen bleiben (ihr nächster Lauf bekäme dann bis zu einer Viertelstunde lang 429). **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`d2061d6`):** beide Läufe auf GitHub grün — 4675/4675 in 92 Prüfungen und 3460 Modultests in 121 Dateien, aus den Protokollen gelesen; live meldet `/api/health` den Stand `d2061d6` (die Migration ist also gelaufen und der Server gestartet), und ohne Anmeldung antworten die neuen Wege, wie sie sollen: `POST /api/geraet/koppeln` ohne den Kopf der Geräteseite 400, `GET /api/geraet` ohne ihn 401, `/api/kita/geraete` und `/api/kita/pin` 401. Mehr ist live NICHT geprüft — dort hat niemand ein Gerät angelegt, und ohne die Seite der Leitung (§385) wird es auch niemand tun · **Davor (§379):** **4488/4488 in 91 Prüfungen** — hier, frische Datenbank, Produktionsmodus (keine neue Prüfung an der Schnittstelle: §379 hat keine neue Schnittstelle, die Wege sind die aus §375) · 3398 Modultests (120 Dateien; neu: `kita-elternmitteilung.test.ts` mit 68 Tests — die Regel mit ihren fünf Zuständen, die Sätze, der Schlüssel, das Merken und Austragen des Geräts beim Abmelden, und Wächter am Quelltext der Seite) · **Browser, gegen den fertigen Bau der frischen Kopie: 27 Prüfungen, 1758 Checks, alle im ersten Durchgang grün** (03:36 bis 03:59 Uhr). Neu: `kita-eltern-mitteilungen` mit 50 Checks und neun Bildern; angesehen sind alle neun aus dem fertigen Bau in Übersichten zu je drei, vier davon vorher einzeln im Entwicklungsmodus. **Der Mitteilungsdienst ist darin NACHGESTELLT** (die Erlaubnis und die Frage danach, die Anmeldung beim Dienst, zwei Felder in der Auskunft des Servers, eine Probe-Antwort, ein später Service Worker, eine späte Auskunft); die Zeilen in der Tabelle und die Sätze des Servers sind echt. Die Prüfung bricht als Erstes ab, wenn der Server Schlüssel für Mitteilungen hat — sie kann keinen echten Dienst erreichen. **Gegenproben: 93 von 93 gefunden** — `emm` 64 von 64 an Tests und Wächtern, alle an der vorhergesagten Stelle; `emb` 29 von 29 im Browser, davon 27 gleich an der vorhergesagten Stelle und zwei erst nach einer Berichtigung der Prüfung: `C96` fiel an der Folge auf statt an der Ursache (zwei Checks standen in der falschen Reihenfolge — umgestellt), `C80` an dem Check, der zählt, ob über ein Antippen hinweg neu gelesen wurde. Beide wiederholt, beide an der vorhergesagten Stelle. **Eine wurde zuerst NICHT gefunden** (`C77`, „nach einem Nein bietet die Karte weiter Einschalten an"): im ersten Durchgang der Browser-Runde 26 von 27; allein wiederholt gefunden, mit ihrer Vorgängerin wiederholt wieder gefunden. Das Protokoll des einen Laufs habe ich mit der Wiederholung überschrieben, bevor ich es gelesen hatte — **warum sie einmal durchging, ist deshalb NICHT bewiesen.** Die Erklärung, die passt: Im Entwicklungsmodus liest React den Stand beim Einhängen zweimal, und die zweite Auskunft kam nach dem Antippen an; die Seite zeigte die Sperre dann auch ohne die Zeile, die die Gegenprobe herausnimmt. Dass das geschehen KANN, ist seitdem beobachtet — ohne die Sperre der Knöpfe (`C80`) zählte der Check über das Antippen hinweg eine Abfrage mehr (8 statt 7). Dass es beim ersten Durchgang von `C77` so war, ist damit wahrscheinlich, nicht bewiesen. Daraus sind drei Dinge geworden: Die Knöpfe der Seite sind gesperrt, solange sie liest (im fertigen Programm betrifft das den späten Service Worker — dort konnte eine alte Auskunft überschreiben, was ein Antippen eben geändert hatte); der Check zählt die Abfragen vor und nach dem Antippen; vier Gegenproben dazu (`C57`, `C58`, `C80`, `C82`). Danach liefen beide Runden noch einmal ganz — das sind die Zahlen oben. **Die Reihenfolge, ehrlich:** erst das Programm, dann die Tests. Zwei Fehler der Seite hat keine Prüfung gefunden, sondern das Nachlesen: der späte Service Worker (beim ersten Besuch an einem langsamen Netz hätte die Karte „kann nicht" gesagt, bis jemand neu lädt, und die Einladung wäre ausgerechnet dann nie erschienen) und das Überlappen von Lesen und Antippen (über `C77`). **Eigene Fehler, gefunden und behoben** (einzeln unten bei §379): „tsc sauber" stimmte nicht — die Testdatei war nach dem letzten Lauf entstanden, und hinter einer Pipe zeigt `$?` den Ausgang von `tail`; sechs Tests hielten mehr fest, als ihr Name sagt; ein Abschnitt der Browser-Prüfung war nur grün, weil ein früherer etwas hinterlassen hatte; die Browser-Prüfung selbst hatte beim ersten Lauf zwei Mängel (42 von 44). **NICHT geprüft, und hier nicht prüfbar:** dass auf einem Telefon etwas ankommt — in keiner meiner Umgebungen hat der Server Schlüssel; ein echtes iPhone; die Frage eines echten Browsers nach der Erlaubnis; die verpackte App (nur an der Regel). Dazu der eine Augenblick, den die Sperre der Knöpfe offen lässt (zwischen „der Service Worker wird fertig" und „die Knöpfe sind gesperrt"). **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`4ec8b9e`):** GitHub, beide Läufe von `pruefen` grün — je 4488/4488 in 91 Prüfungen und 3398 Modultests in 120 Dateien. Live: `/api/health` meldet den Stand `4ec8b9e`, „ok" und für Mitteilungen im Browser „eingerichtet" (der Server dort hat also Schlüssel); `/eltern` antwortet, `/api/eltern/push` und `/api/eltern/push/probe` antworten ohne Anmeldung mit 401. **Angemeldet habe ich mich live nicht** — ob die Karte dort erscheint und ob auf einem Telefon etwas ankommt, zeigt nur der eine Versuch des Betreibers (`DEINE-LISTE.md`) · **Davor (§378):** **4488/4488 in 91 Prüfungen** — hier, frische Datenbank, Produktionsmodus (keine neue Prüfung an der Schnittstelle: Was §378 tut, lässt sich dort nicht beobachten, siehe „NICHT geprüft") · 3330 Modultests (119 Dateien; neu: `kita-elternversand.test.ts` mit 45 Tests — der Weg mit Wegen aus Pappe, die Tabelle der sechs Anlässe, der Hinweis zu einem Anlass an einem Lager aus Pappe, dreizehn Wächter am Quelltext; dazu sechs Einträge in den Tests der Texte an Eltern). **Browser, gegen den fertigen Bau der frischen Kopie: 26 Prüfungen, 1708 Checks, alle im ersten Durchgang grün** (00:52 bis 01:14 Uhr, nach Mitternacht begonnen — die Regel aus §375). Keine neue Browser-Prüfung: §378 hat keine Seite. **Gegenproben: 50 von 50 gefunden, alle an der vorhergesagten Stelle** — `evm` 48/48 an Tests und Wächtern, `aov` 2/2 an der Schnittstelle der Termine (sie merkt, wenn der umgestellte Stapelversand nicht mehr zählt, was er zählte). Dazu `P23` aus §354, dessen Muster mit dem Stapelversand umgezogen ist: gefunden am Wächter von damals. **Eine Gegenprobe musste ich neu fassen** (`J53`, „der Weg gibt eine Zahl zurück"): Sie fiel zuerst an einem Test auf, dessen Name von etwas anderem handelt — vier Tests prüften nebenbei den Rückgabewert —, und sie baute zwei Fehler auf einmal ein (sie wartete auch auf den Hinweis). Die vier Tests sind auf das beschränkt, was ihr Name sagt, die Gegenprobe auf einen Fehler; `J07` bis `J10` und `J53` danach wiederholt. **Die Reihenfolge, ehrlich:** erst das Programm, dann die Tests. Der Fehler mit der größten Folge (die erste Fassung WARTETE auf den Hinweis) ist von keinem Test gefunden worden, sondern beim Durchlesen vor dem Einchecken; erst danach gab es die drei Tests dazu (der Weg hängt, scheitert, wirft). **Eigene Fehler, gefunden und behoben** (einzeln unten bei §378): der Hinweis hielt die Anfrage auf; ein alter Wächter und ein altes Muster hielten den Stapelversand am alten Ort fest (gefunden vom ganzen Testlauf und von `laeufer.py muster`, nicht von mir); ein Helfer der Wächter fand generische Funktionen nicht; eine Lücke im Test („Geräte" gegen „angenommen"), gefunden beim Planen der Gegenproben; `J53`; in `DEINE-LISTE.md` stand unter „gesetzt" ein anderer Wortlaut, als gebaut ist; drei Stellen in den Unterlagen sagten noch, Eltern bekämen nichts aufs Telefon. **NICHT geprüft, und hier nicht prüfbar:** dass zu einem Ereignis an irgendeiner Schnittstelle ein Hinweis hinausgeht — die Zahl der Geräte steht mit Absicht in keiner Antwort, und ohne die Schlüssel des Servers geht in keiner meiner Umgebungen etwas hinaus. Bewiesen ist an zwei Stellen: am Weg selbst mit Wegen aus Pappe, und am Quelltext, dass jede der neun Stellen ihn benutzt. **Dazwischen führt kein Test eine echte Anfrage bis zum Versand aus.** Ebenso wenig geprüft: dass etwas auf einem Telefon ankommt und wie es dort aussieht (bei zwei fehlenden Geschwistern gehen zwei gleichlautende Hinweise hinaus); ob „dringend" ein Telefon wirklich weckt; was mit einem Hinweis geschieht, der unterwegs ist, während die Anlage neu startet (er geht verloren — die E-Mail nicht, auf sie wird gewartet). **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Schieben (`0f2954d`):** GitHub, beide Läufe grün — 119 Testdateien, 3330 Tests, 4488/4488 Checks in 91 Prüfungen. Die Anlage meldet den Stand `0f2954d`; `/api/eltern/kinder`, `/api/kita/gruppe`, `/api/kita/uebersicht` (die drei, die den Lauf „nicht erschienen" anstoßen) und `/api/eltern/push` antworten ohne Anmeldung mit 401. Mehr ist an der Anlage nicht geprüft: Angemeldet habe ich mich dort nicht, und ob ein Hinweis hinausgeht, ließe sich auch angemeldet an keiner Antwort sehen · **Davor (§375):** **4488/4488 in 91 Prüfungen** — hier, frische Datenbank, Produktionsmodus (neu: `at-kita-eltern-push` mit 134 Checks) · 3279 Modultests (118 Dateien; neu: `kita-elternpush.test.ts` mit 47 Tests — die Regeln für Adresse und Schlüssel, der Versand an einem Lager und einem Versand aus Pappe, zehn Wächter am Quelltext; dazu je ein Eintrag in den Tests der Texte an Eltern und der Feldnamen der Auskunft) · `tsc` und `next lint` sauber (die eine bekannte Warnung in `employee/krank/page.tsx`) · **Browser, gegen den fertigen Bau der frischen Kopie: 26 Prüfungen, 1708 Checks — 23 im ersten Durchgang grün (1506 Checks), drei erst in der Wiederholung.** Der Durchgang lief über Mitternacht (23:43 bis 00:05). `kita-teilnahme` (00:00, zehn rot — am Tageswechsel standen vier statt fünf Tage der AG da) fällt unter die Regel „Läufe um Mitternacht werden wiederholt". `kita-heimweg` (23:55, abgebrochen) verträgt den späten Abend nicht: Bens Heimweg „in dreißig Minuten" wird bei 23:59 gekappt und fällt hinter die Hortkinder aus den ersten fünf Zeilen — aus dem Quelltext der Prüfung gelesen und an der Abbruchstelle bestätigt (gewartet wurde auf Bens Zeile). `kita-eltern-erklaerung` (23:56, einer von 72 rot) hängt nicht an der Uhr: Die Seite der Eltern holt ihren Stand mit drei Anfragen und setzt ihn erst, wenn alle drei da sind; die Prüfung wartet auf EINE davon und eine halbe Sekunde, und das Formular füllt sich beim Öffnen. Das Bild passt dazu (der Hinweis auf die wartende Erklärung stand da, die Zeilen kamen aus der Akte) — **nachgestellt habe ich es nicht.** Alle drei um 00:07 gegen denselben Bau wiederholt: 62/62, 72/72, 68/68. Die beiden Schwächen der Prüfungen stehen als §377 unten, behoben sind sie nicht. Keine neue Browser-Prüfung: §375 hat keine Seite. **Gegenproben: 145 von 145 gefunden** — `etm` 60/60 an Tests und Wächtern, `etk` 9/9 am Netz, das es schon gab (Löschkonzept, Auskunft, Verzeichnis, Fristen, Texte an Eltern), `at` 76/76 an der Schnittstelle. Die zwölf, die mehr löschen als das Programm (`LOESCHT_MEHR`), liefen nur in der frischen Kopie gegen deren Wegwerf-Datenbank — alle zwölf an der vorhergesagten Stelle; `K30` lief dort nach dem Umbenennen seines Tests noch einmal. **Vier Vorhersagen waren falsch** — gefunden jedes Mal, aber an einem anderen Check als gedacht (`K36`, `K41`, `K84`, `K110`). Bei `K110` (das Konto kommt aus der Anfrage) nannte der erste rote Check die Folge statt der Ursache; der Check auf die Zeile in der Tabelle steht jetzt davor, und die Runde ist für `K110` bis `K115` wiederholt. **Die Reihenfolge, ehrlich:** erst das Programm, dann Tests und Prüfungen. Die Schnittstellenprüfung war beim ersten Lauf grün — das hieß noch nichts; dass sie greift, zeigen erst die Gegenproben. Der Fehler mit der größten Folge (die Höchstzahl wurde ohne Sperre gezählt) ist nicht von einem Test gefunden worden, sondern beim Durchlesen vor dem Einchecken; erst danach gab es den Check mit zwölf gleichzeitigen Anfragen. **Eigene Fehler, gefunden und behoben** (einzeln unten bei §375): die Tabelle hieß zuerst so, dass das Sicherheitsnetz sie nicht sah; die Höchstzahl ohne Sperre; ein Umbenennen, das auf halbem Weg stehen blieb und die alte Tabelle in der Entwicklungsdatenbank neu anlegte; Verzeichnis, Fristenprüfung und Feldname der Auskunft vergessen (gefunden vom ganzen Testlauf, nicht von mir); zwei alte Gegenproben-Muster gebrochen; falsche Sätze in einem Kommentar und in der Prüf-Anleitung; **und eine falsche Angabe in meiner eigenen Übergabe: Die Entwicklungsumgebung hat KEINE Schlüssel für Mitteilungen** (die Zeilen stehen leer in `.env`). **NICHT geprüft, und hier nicht prüfbar:** dass irgendetwas auf einem Telefon ankommt — kein echter Mitteilungsdienst wurde angerufen, in keiner meiner Umgebungen hat der Server Schlüssel, und „eingerichtet: ja" ist deshalb an keiner Schnittstelle je vorgekommen (nur am Test der Funktion); ob die Adressen echter Browser zu den vier Namen der Liste passen — die Liste stammt aus meinem Wissen; iPhone; die echte Anlage (dort HAT der Server Schlüssel — `/api/health` meldet `push.browser` „eingerichtet" —, aber es gibt keine Kita mit Eltern und kein Gerät); der Versand an viele Geräte auf einmal; die Frist des Versands an einem Dienst, der wirklich schweigt (der Test hält fest, dass sie dem Versand mitgegeben wird — nicht, was das Paket `web-push` daraus macht; das habe ich nur in dessen Quelltext gelesen); die Bremse der Probe über mehrere Serverprozesse (sie liegt im Speicher EINES Prozesses). **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Hochladen (`3d3977f`):** GitHub — beide Läufe `pruefen` grün: 118 Testdateien, 3279 Tests, 4488/4488 Checks in 91 Prüfungen. Die Anlage meldet unter `/api/health` den Stand `3d3977f`; die Migration ist dort also durchgelaufen (der Start hängt an ihr), und `GET /api/eltern/push` sowie `POST /api/eltern/push/probe` antworten ohne Anmeldung mit 401. Mehr ist an der Anlage nicht geprüft: Es gibt dort keinen Eltern-Zugang und kein Gerät · **Davor (§371):** **4354/4354 in 90 Prüfungen** — hier, frische Datenbank, Produktionsmodus (neu: `as-kita-einwilligung-akte` mit 53 Checks) · 3231 Modultests (117 Dateien; neu in `kita-einwilligung.test.ts`: acht Tests der Regel `antwortenImVerlauf` — einer davon geht alle 1.554 Folgen aus bis zu vier Antworten mit fünf Besetzungen des Sorgerechts durch, 7.770 Fälle — und neun Wächter im Abschnitt „§371") · tsc 0 · Lint: nur die bekannte Warnung in `employee/krank/page.tsx` · **Browser, gegen den fertigen Bau der frischen Kopie: alle 26 Prüfungen grün, 1708 Checks, kein roter** (neu: `kita-akte-einwilligungen` mit 39 Checks; `kita-gruppe-einwilligungen` hat einen mehr, 73 — die Höhe der Zeile zum Aufklappen). Die vier Bilder der neuen Prüfung angesehen, im Entwicklungslauf und aus dem fertigen Bau: der Abschnitt mit aufgeklapptem Text und Verlauf, das beendete Thema, die beendete Betreuung, das Telefon mit dem umbrechenden Wort. **Gegenproben: 71 von 71 gefunden, jede an der Stelle, an der sie auffallen soll** — `eam` 25/25 an Tests und Wächtern, `as` 19/19 an der Schnittstelle, `eab` 26/26 im Browser, `egh` 1/1 am Fenster der Gruppe. `H75` (ein langes Wort im Titel bricht nicht um) blieb im ersten Lauf GRÜN: Die Prüfung maß nur Kästen, nicht Schrift, die aus ihrem Kasten läuft — das Loch war in der Prüfung, ist geschlossen, danach gefunden. `H76` gab es einen Lauf lang; es war falsch vorhergesagt (der Fall kommt im Ablauf der Browser-Prüfung nicht vor) und ist mit Begründung herausgenommen, nicht umgedeutet. Nur am Quelltext: `H07`, `H17`, `H24` (warum, steht im Kopf von `s371.py`). **Die Reihenfolge, ehrlich:** erst das Programm, dann Tests und Prüfungen. Die Schnittstellenprüfung (53/53) und die Browser-Prüfung (39/39) waren beim ersten Lauf grün — das hieß noch nichts; erst die Gegenproben haben gezeigt, dass sie greifen, und an einer Stelle, dass sie es nicht tat. Beim Schreiben der Browser-Prüfung ist der falsche Satz im Kopf des Bausteins aufgefallen (unten); daraus kam die Zeile „Stand vom …" nachträglich ins Programm, mit Wächter, Check und zwei Gegenproben. Vor den Runden drei Stellen umgestellt, damit jeder Test und Check nur festhält, was sein Name sagt. Nach der letzten Änderung am Programm (ein Kommentar) noch einmal: Muster, tsc, Lint, alle Modultests, dann erst die frische Kopie · **Eigene Fehler, gefunden und behoben** (einzeln unten bei §371): im Kopf des neuen Bausteins behauptet, die Akte lade bei der Rückkehr in die App neu — angenommen, nicht nachgesehen, zum dritten Mal; **aus §369 und seit `e51b939` auf der echten Anlage:** die 24 Punkte hohe Zeile zum Aufklappen im Fenster der Gruppe; die Messung der neuen Browser-Prüfung (Kästen statt Schrift); die falsche Vorhersage zu `H76`; in drei Texten stand, die Eltern läsen das Zugriffsprotokoll selbst (sie lesen es in der Auskunft) — beim Nachsehen vor dem Einchecken gefunden. Nach der frischen Kopie sind nur noch Texte geändert (diese Datei, Konzept, `DEINE-LISTE.md`, eine Zeile im Kopf von `s371.py`) · **NICHT geprüft, und hier nicht prüfbar:** der Abschnitt auf der echten Anlage (dort gibt es keine Kita mit Kindern und Eltern); ein echtes Telefon (nur das 390 Pixel breite Fenster des Prüf-Browsers); Bedienung allein mit der Tastatur und mit einem Vorleseprogramm; die Uhr des Geräts (die Zeile „Stand vom …" zeigt, was das Gerät für die Zeit hält); dass ein Kind das Haus nicht wechselt (keine Schnittstelle bietet es an — die Themen kommen nach dem Haus, in dem das Kind ist). **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Hochladen (`242269d`):** GitHub — beide Läufe `pruefen` grün: 117 Testdateien, 3231 Modultests, 4354/4354 Checks in 90 Prüfungen (die Browser-Prüfungen laufen dort nicht). Die Anlage meldet unter `/api/health` den Stand `242269d`; `/api/kita/kinder/…` antwortet ohne Anmeldung mit 401 — die Schnittstelle gab es schon, das sagt über das neue Feld nichts. **Den Abschnitt selbst habe ich auf der Anlage NICHT gesehen** — dort gibt es keine Kita mit Kindern und Eltern · **Davor (§369):** **4301/4301 in 89 Prüfungen** — hier, frische Datenbank, Produktionsmodus (neu: `ar-kita-einwilligung-gruppe` mit 67 Checks) · 3213 Modultests (117 Dateien; neu in `kita-einwilligung.test.ts`: neun Wächter im Abschnitt „§369" und drei an der Seite der Leitung — zwei davon ersetzen den Wächter aus §367, der den Haken VERBOT, solange er nichts bewirkte —, einer in `dsgvo-verzeichnis.test.ts`) · `tsc` und `lint` sauber (die eine bekannte Warnung in `employee/krank/page.tsx`) · 119 Migrationen (keine neue) · **Browser, gegen den fertigen Bau der frischen Kopie: alle 25 Prüfungen grün, 1668 Checks, kein roter** (neu: `kita-gruppe-einwilligungen` mit 72 Checks; `kita-einwilligungen` umgedreht — der Haken steht jetzt in der Maske, jede offene Zeile hat einen Handgriff mehr). Die zwölf Bilder der neuen Prüfung angesehen: die Maske mit Haken und Erklärung, die Rückfrage „Für die Gruppe freigeben?" mit dunkelblauem Knopf, die Liste über den Notausgang mit dem Hinweis statt des Knopfes, die Tagesliste mit dem Knopf, das Fenster (Uhrzeit, Thema, aufgeklappter Text, zwei Listen), das Fenster nach dem Ausstempeln und ohne Netz (der Satz, „Noch einmal laden", keine Liste), das Fenster der Leitung unter „Heute", das Formular der Eltern mit dem Satz zur Gruppe, Liste und Maske der Leitung am Telefon · **Gegenproben: 85 von 85 gefunden, jede an der Stelle, an der sie auffallen soll** — `egm` 36/36 an den Wächtern, `ar` 19/19 an der Schnittstelle, `egb` 30/30 im Browser; dazu aus §367 `S07`, `S08`, `S27`, `S28` wiederholt (zwei Muster waren durch den neuen Handgriff nicht mehr eindeutig und sind verlängert; zwei Gegenproben, die den Haken HINEINSETZTEN, sind umgedreht) · **Die Reihenfolge, ehrlich:** `egm` beim ersten Lauf 35 von 36: `G16` (nach einem Fehler bleibt stehen, was da war) wurde NICHT gefunden — der Wächter hielt nur den Befehl fest, und ein davorgesetztes `if (neu)` enthielt ihn weiter. Wächter um den Zeilenanfang ergänzt, unverändert grün, `G16` gefunden. `ar` beim ersten Lauf 19/19. `egb` beim ersten Lauf 30/30, aber `G99` am FALSCHEN Check: Der Satz für die Eltern „aus dem beim Öffnen Festgehaltenen" stand NIE da, weil das Fenster die Freigabe gar nicht festhält — das war derselbe Fehler wie `G70`, nicht der gemeinte. Neu gebaut mit zwei Eingriffen (das Fenster hält die Freigabe fest UND der Satz kommt von dort): gefunden an dem Check, der dafür da ist („… steht der Satz da, sobald die Seite neu geladen hat"). Jede Runde begann mit einem unveränderten Lauf, der grün war · **Eigene Fehler, gefunden und behoben** (einzeln unten bei §369): in der Schnittstellenprüfung die Antworten falsch gezählt (fünf statt sieben — der Check war rot, das Programm hatte recht); in der Browserprüfung die Anfragen am Browser statt an der Seite gezählt (wo der Offline-Helfer läuft, sieht der Browser jede zweimal — vier Checks rot, im Protokoll stand richtig EINE Zeile) und 44 Pixel für Handgriffe verlangt, die seit §367 Textverweise von 20 sind; ein Kommentar behauptete, die Tagesliste lade alle paar Sekunden neu (tut sie nicht); das Fenster hielt seinen Zustand in dem Baustein, der zwischen „Notausgang" und „offen" umschaltet (ein offenes Fenster hätte einen Wechsel überleben können — der Zustand lebt jetzt eine Ebene tiefer, je Gruppe neu); die Rückfrage war rot wie beim Löschen · **NICHT geprüft, und hier nicht prüfbar:** die Ansicht auf der echten Anlage (dort gibt es keine Kita mit Kindern, Eltern und Dienst — steht als Punkt in `DEINE-LISTE.md`); ein echtes Telefon (nur das 390 Pixel breite Fenster des Prüf-Browsers); Bedienung allein mit der Tastatur und mit einem Vorleseprogramm; eine Antwort des Servers, die NACH dem Schließen des Fensters ankommt (nur Wächter, `G15`); die zweite Sicherung auf den Träger beim Lesen (nur Wächter, `G13`); das Fenster ohne Schlüssel je Gruppe (nur Wächter, `G21`); das Zeitfenster des Dienstes für DIESE Schnittstelle (dieselbe Funktion wie bei der Tagesliste, dort bewiesen in `aa-kita-edition`) · **Die Browser-Prüfungen laufen nicht auf GitHub** — dort laufen `npm run pruefen` und die Modultests · **Nachtrag nach dem Hochladen (`e51b939`):** GitHub — beide Läufe `pruefen` grün: 117 Testdateien, 3213 Modultests, 4301/4301 Checks in 89 Prüfungen (die Browser-Prüfungen laufen dort nicht). Die Anlage meldet unter `/api/health` den Stand `e51b939`; `/api/kita/gruppe/einwilligungen` antwortet ohne Anmeldung mit 401. **Die Ansicht der Gruppe selbst habe ich auf der Anlage NICHT gesehen** — dort gibt es keine Kita mit Kindern, Eltern und Dienst (Punkt in `DEINE-LISTE.md`) · **Davor (§368):** **4234/4234 in 88 Prüfungen** — hier, frische Datenbank, Produktionsmodus (unverändert: §368 hat keine neue Schnittstelle) · 3200 Modultests (117 Dateien; 12 neu in `kita-einwilligung.test.ts`: die Meldung nach dem Antworten, und Wächter am Quelltext des Fensters — es schickt die Fassung dessen, was dasteht, zeigt Titel und Text vom Öffnen, schickt beim Nein weder Namen noch Kennwort, spricht nur mit der Schnittstelle der Eltern und schließt nicht, während gesendet wird) · `tsc` sauber, Lint nur die bekannte Warnung in `employee/krank/page.tsx` · **Browser, gegen den fertigen Bau der frischen Kopie: alle 24 Prüfungen grün, 1596 Checks, kein roter** (neu: `kita-eltern-einwilligungen` mit 99 Checks). Die fünf Bilder der neuen Prüfung angesehen (Entwicklungsserver); zwei davon — die Unterschrift und die ganze Seite am Telefon — auch aus dem Bau der frischen Kopie, sie sehen gleich aus · Die vier Nachbarprüfungen, die „Meine Kinder" festhalten (`kita-eltern`, `kita-eltern-erklaerung`, `kita-heimweg`, `kita-tuer`), nach der Änderung grün · **Gegenproben: 49 von 49 gefunden, jede an der Stelle, an der sie auffallen soll** — `eem` 14/14 an Modultests und Wächtern, `eeb` 35/35 im Browser; dazu `E24` aus §361, dessen Muster nachgezogen werden musste, wieder gefunden · **Die Reihenfolge, ehrlich:** `eem` beim ersten Lauf 14/14. `eeb` beim ersten Lauf 34 von 35: `R34` (ein gescheitertes Nachladen räumt die Einwilligungen ab, auch bei offenem Fenster) wurde NICHT gefunden — der Fall „nur diese eine Anfrage scheitert, während das Fenster offen ist" kam in der Prüfung nicht vor; ergänzt (zwei Checks), danach gefunden. `R53`, die einzige Gegenprobe, die erst HINTER der Ergänzung auffällt, danach noch einmal gefahren: gefunden, an derselben Stelle · **Eigene Fehler, gefunden und behoben** (einzeln unten bei §368): die Prüfung maß das Fenster, während es einblendete (zwei Checks rot, die Seite hatte recht); drei Checks „kostet keinen Fehlversuch", die so nicht rot werden konnten; eine Zeile geändert, auf die eine Gegenprobe aus §361 zeigt, ohne gleich nachzusehen; der Fall zu `R34` fehlte · **NICHT geprüft, und hier nicht prüfbar:** die Seite auf der echten Anlage (dort habe ich keinen Zugang für Eltern — steht als Punkt in `DEINE-LISTE.md`); ein echtes Telefon (nur das 390 Pixel breite Fenster des Prüf-Browsers); Bedienung allein mit der Tastatur oder mit Vorlesehilfe; zwei Sorgeberechtigte im SELBEN Augenblick (das hält seit §366 nur der Quelltext fest); ob die Sätze rechtlich genügen · **Nachtrag nach dem Hochladen (`158def2`):** GitHub — beide Läufe `pruefen` grün: 117 Testdateien, 3200 Modultests, 4234/4234 Checks in 88 Prüfungen (die Browser-Prüfungen laufen dort nicht). Die Anlage meldet unter `/api/health` den Stand `158def2`; `/api/eltern/einwilligungen` und `/api/kita/einwilligungen` antworten ohne Anmeldung mit 401. **Die Seite der Eltern selbst habe ich auf der Anlage NICHT gesehen** — dort habe ich keinen Zugang für Eltern (Punkt in `DEINE-LISTE.md`) · **Davor (§367):** **4234/4234 in 88 Prüfungen** — hier, frische Datenbank, Produktionsmodus (unverändert: §367 hat keine neue Schnittstelle) · 3188 Modultests (117 Dateien; 7 neu in `kita-einwilligung.test.ts`: die Anrede in den Sätzen an die Leitung, und Wächter am Quelltext der Seite — sie schickt nur Geändertes, spricht nur mit den Schnittstellen der Leitung, bietet keinen Haken an, zeigt „Bearbeiten/Beenden/Löschen" nur unter ihrer Bedingung; ein Wächter in `kita-abstimmung.test.ts` enger gefasst) · Typprüfung sauber · Lint nur die bekannte Warnung in `employee/krank/page.tsx` · `laeufer.py muster`: 804 Muster, keines mehrdeutig · **Browser, gegen den fertigen Bau der frischen Kopie: alle 23 Prüfungen grün, 1497 Checks, kein roter** (neu: `kita-einwilligungen` mit 86 Checks; in `kita-termine` und `kita-abstimmungen` je ein Check enger gefasst, beide dort wieder grün). Die sieben Bilder der neuen Prüfung angesehen, aus dem Bau der frischen Kopie — zwei der behobenen Fehler waren zuvor NUR auf den Bildern zu sehen, bei grüner Prüfung · **Gegenproben: 51 von 51 gefunden, jede an der Stelle, an der sie auffallen soll** — `esm` 15/15 an Modultests und Wächtern, `esb` 36/36 im Browser; eine davon (`S55`, Löschen ohne Rückfrage) gegen die Wegwerf-Datenbank der frischen Kopie, weil sie dem Programm ein Löschen gibt, das es nicht hat · **Die Reihenfolge, ehrlich:** `esm` beim ersten Lauf 15/15. `esb` beim ersten Lauf 34 von 36: `S36` (der Filter lädt bei jedem Klick neu) wurde NICHT gefunden — der Check zählte die Zeilen im Zugriffsprotokoll, bevor die falschen Anfragen angekommen waren; er wartet jetzt, danach gefunden. `S55` lief in der Entwicklungs-Datenbank nicht („NICHT GEFAHREN", so soll es sein) und erst in der Kopie. Die neue Prüfung selbst war beim ersten Lauf 78 von 81 — alle drei roten waren Fehler der Prüfung · **Eigene Fehler, gefunden und behoben** (einzeln unten bei §367): vier Sätze in der falschen Anrede; zwei Fehler der Seite, die nur auf den Bildern zu sehen waren (am Telefon der Satz in einer Spalte von drei Wörtern; beim beendeten Thema „kann hier nicht antworten"); drei Prüfungen, die mehr festhielten, als ihr Name sagt; ein Prüf-Haus, das im Alphabet so stand, dass ein Fehler nicht aufgefallen wäre; das Werkzeug zum Vergleich von Fundstelle und Soll · **NICHT geprüft, und hier nicht prüfbar:** zwei Leitungen im SELBEN Augenblick (hergestellt ist nur das Nacheinander: die zweite ändert zwischen Öffnen und Speichern der ersten); ein echtes Telefon (nur das 390 Pixel breite Fenster des Prüf-Browsers); Bedienung allein mit der Tastatur oder mit Vorlesehilfe; ob die Sätze einer Leitung genügen und ob die Form der Einwilligung rechtlich trägt (Fragen in `DEINE-LISTE.md`); die Seite im Betrieb — dort gibt es kein Prüfkonto einer Leitung; der Kopf der Karten „Termine" und „Abstimmungen" am Telefon, der gleich gebaut ist wie der hier behobene (§370). Die Browser-Prüfungen laufen nur hier, nicht auf GitHub · **Nachtrag nach dem Einchecken (`54ff838`):** GitHub, beide Läufe grün — 117 Dateien, 3188 Modultests, 4234/4234 Checks in 88 Prüfungen. Im Betrieb läuft `54ff838` (`/api/health`); die beiden Schnittstellen der Einwilligungen antworten ohne Anmeldung mit 401. Die Seite selbst ist im Betrieb NICHT angesehen — dort gibt es kein Prüfkonto einer Leitung · **Davor (§366):** **4234/4234 in 88 Prüfungen** — hier, frische Datenbank, Produktionsmodus (neu: `aq-kita-einwilligung` mit 116 Checks) · 3180 Modultests (117 Dateien; 60 neu in `kita-einwilligung.test.ts`: die Regeln ohne Datenbank, und Wächter am Quelltext für das, was sich nur dort festhalten lässt) · Typprüfung sauber, Lint ohne neuen Befund (die eine bekannte Warnung in `employee/krank/page.tsx`) · Bauen sauber, alle 119 Migrationen auf leerer Datenbank · **Browser, gegen den fertigen Bau der frischen Kopie: alle 22 Prüfungen grün, 1411 Checks, kein roter** (unverändert — §366 hat keine Seite; gefahren, weil geteilte Stellen angefasst sind: Löschkonzept, Auskunft, die Seite der Fristen; angesehen sind aus `kita-edition` die Bilder der Fristenseite und der Auskunft — der neue Eintrag „Einwilligungen" steht an beiden Stellen) · **Gegenproben: 154 von 154 gefunden, jede an der Stelle, an der sie auffallen soll** — `ewm` 60/60 an Modultests und Wächtern, `aq` 94/94 an den Schnittstellen; drei davon (`Q71`, `Q72`, `Q77`) gegen die Wegwerf-Datenbank der frischen Kopie, weil sie dem Programm einen Löschbefehl geben, den es nicht hat. `laeufer.py muster`: alle 753 Muster treffen genau eine Stelle. **Die Reihenfolge, ehrlich:** Beide Runden liefen zuerst gegen den ersten Entwurf (`ewm` 49/49; `aq` 85 von 89 — `Q06` NICHT gefunden, weil der Check „81 Zeichen" 82 schickte; korrigiert, dann gefunden). Danach, beim Durchlesen vor dem Einchecken, drei Lücken im eigenen Quelltext (unten), Code und Prüfungen geändert, und BEIDE Runden ganz neu gefahren: `ewm` 60/60, `aq` 91 von 91 fahrbaren — eine davon (`Q79`) an einem anderen Check als gewollt, weil der neue Block die Auskunft zu früh las. Block umgestellt; danach sind `Q79` und die fünf Muster zur Fassung noch einmal gefahren (sechs von sechs an der gewollten Stelle), NICHT die ganze Runde: Der Block steht jetzt hinter einem Abschnitt, der nur liest, und jedes andere Muster endet vorher oder lief schon vorher an ihm vorbei. Nach dem frischen Bau kam noch EIN Kommentar dazu (drei Zeilen im Kopf von `einwilligung.ts`: der Verweis auf die Fassung) — danach Typprüfung, alle Modultests und `muster` noch einmal, der Bau und die Schnittstellen-Prüfungen nicht. **Eigene Fehler, gefunden und behoben** (einzeln unten bei §366): drei Lücken, die kein Test gezeigt hat — Eltern hätten unter einem Text unterschreiben können, den die Leitung zwischen Lesen und Ja geändert hat; zwei Leitungen hätten einander beim Ändern etwas zurückdrehen können; das Sorgerecht wurde nur am Anfang der Anfrage geprüft. Dazu: die Uhr einer Antwort wurde VOR der Sperre gelesen (ein Widerruf hätte als die ältere Antwort gelten können); ein Funktionsname doppelt vergeben; sechs rote Checks im ersten Lauf der neuen Prüfung, alle Fehler der Prüfung; „81 Zeichen" waren 82; fünf ältere Muster trafen nach meinen Änderungen nicht mehr (von `laeufer.py muster` gemeldet). **NICHT geprüft, und hier nicht prüfbar:** alles, was zwei Anfragen im selben Augenblick braucht — dass zwei Antworten in der Reihenfolge gelten, in der der Server sie verarbeitet; dass Sorgerecht und Fassung UNTER der Sperre noch einmal gelesen werden; dass zwei Leitungen einander nichts zurückdrehen (alle nur als Wächter am Quelltext). Die Lücke beim Sorgerecht ist kleiner geworden, nicht zu: Es wird ohne diese Sperre geändert. Dass Eltern je Kind nur die Themen SEINES Hauses sehen (niemand in der Prüfung hat Kinder in zwei Häusern; nur am Quelltext). Die Antwort „Betreuung beendet" beim Antworten (Eltern eines solchen Kindes kommen nicht bis dorthin). Und gesehen hat das Ganze noch niemand — es gibt keine Seite. Ob EIN Elternteil genügt, ob Name und Kennwort als Form genügen und wie lange die Antworten bleiben müssen, kann ich nicht beurteilen: vier Fragen in `DEINE-LISTE.md`, in der Fristenprüfung steht „klären" · **nach dem Hochladen von §366 (`6dd4e11`), nachgetragen:** GitHub — **beide Läufe grün**: 117 Testdateien, 3180 Tests, 4234/4234 in 88 Prüfungen (dieselben Zahlen wie hier); live meldet `/api/health` den Stand `6dd4e11`, und `/api/kita/einwilligungen` wie `/api/eltern/einwilligungen` antworten ohne Anmeldung mit 401 (es gibt sie dort also). Mehr lässt sich von außen nicht zeigen: Eine Seite dazu gibt es noch nicht · **Davor (§361):** **4118/4118 in 87 Prüfungen** — hier, frische Datenbank, Produktionsmodus (unverändert: §361 ist eine Seite, ihre Prüfung läuft im Browser) · 3120 Modultests (116 Dateien; 28 mehr, alle in `kita-erklaerung.test.ts`: wovon das Formular ausgeht, der Vergleich vor der Unterschrift, die Sätze der Seite, elf Wächter am Quelltext der Seite) · Typprüfung sauber, Lint ohne neuen Befund (die eine bekannte Warnung in `employee/krank/page.tsx`) · Bauen sauber, alle 118 Migrationen auf leerer Datenbank (§361 bringt keine) · **Browser, gegen den fertigen Bau der frischen Kopie: alle 22 Prüfungen grün, 1411 Checks, kein roter** (neu: `kita-eltern-erklaerung` mit 72; in `kita-heimweg` zwei Checks umgeschrieben — sie hielten den alten Satz „ändern kann es nur die Einrichtung" fest). Alle acht Bilder der neuen Prüfung sind angesehen, aus dem frischen Bau; drei Formulierungen sind an den Bildern geändert worden, als die Checks schon grün waren (unten) · **Gegenproben: 52 von 52 gefunden, jede an der Stelle, an der sie auffallen soll** — `elm` 25/25 an Modultests und Wächtern, `elb` 27/27 im Browser; dazu `hwb B08` neu (das Muster ist mit dem Abschnitt in die neue Datei gezogen). `laeufer.py muster`: alle 597 Muster treffen genau eine Stelle. Fünf Fehler stehen NUR in `elm`, mit Grund in `s361.py`: ohne geführten Namen einreichen (so einen Zugang stellt die Browser-Prüfung nicht her), und vier zur Sicherung des offenen Formulars, die sich im Browser nicht gezielt auslösen lassen. **Die Reihenfolge, ehrlich:** `elb` und `hwb B08` liefen VOR der letzten Änderung an `MeineKinder.tsx` (unten, Fehler 6 — drei Zeilen); danach liefen die ganze Suite, `elm` vollständig, die neue Browser-Prüfung unverändert, der frische Bau mit allem — und aus `elb` noch einmal die zwei Gegenproben, die denselben Zeiger berühren (`E21`, `E38`: gefunden) · **Eigene Fehler, gefunden und behoben** (einzeln unten bei §361): Namen- und Kennwortfeld mit 14 Pixeln Schrift (ein iPhone zoomt beim Antippen hinein); ohne Netz hieß es im Entwicklungsmodus „steht nicht fest", obwohl nichts hinausgegangen war; das Schließen des Formulars und ein Nachladen, bei dem nur die zweite Anfrage scheitert, hätten das offene Formular abräumen können; drei schiefe Formulierungen, gesehen auf den Bildern; in der neuen Prüfung ein Maß mitten im Einblenden; und „Formular offen" hieß zuerst „jemand hat es geöffnet" statt „es steht da" — gefunden beim Durchlesen vor dem Einchecken, als die Runden schon durch waren · **NICHT geprüft, und hier nicht prüfbar:** ein echtes Telefon (geprüft ist Telefonbreite im Browser; dass ein iPhone ab 16 Pixeln nicht hineinzoomt, ist die bekannte Regel — gemessen ist die Schriftgröße); ob Eltern den Satz LESEN, bevor sie unterschreiben; dass die E-Mail an die Leitung ankommt (gezählt sind Konten); der Zweig „der Service Worker schickt die Anfrage nicht hinaus" (503) — die Browser-Prüfung kommt ohne Netz nicht bis dorthin, weil die Seite vorher fragt, ob der Browser „kein Netz" meldet; er ist nur am Quelltext festgehalten; dass ein Kind aus der Antwort verschwindet, WÄHREND sein Formular offen ist (Betreuung beendet, Zugang entzogen) — ebenfalls nur am Quelltext; die Benutzung durch Menschen. Gesehen und NICHT geändert (unten, §363 bis §365): Das Abmelde- und das Abholformular derselben Seite verlieren Getipptes, wenn das Nachladen scheitert, und haben Felder mit 14 Pixeln; im unterschriebenen Satz steht nach „allein ein gerades Anführungszeichen; die Erfolgsmeldung steht oben auf der Seite und kann bei einer unteren Karte außerhalb des Bildschirms liegen · **nach dem Hochladen von §361 (`1d099c9`), nachgetragen:** GitHub — **beide Läufe grün**: 116 Testdateien, 3120 Tests, 4118/4118 in 87 Prüfungen (dieselben Zahlen wie hier); live meldet `/api/health` den Stand `1d099c9`. Mehr lässt sich von außen nicht zeigen: Die Seite der Eltern steht hinter einer Anmeldung, und einen Elternzugang im Netz habe ich nicht — dort ANGESEHEN ist sie also nicht, nur hier im fertigen Bau · **Davor (§360):** **4118/4118 in 87 Prüfungen** — hier, frische Datenbank, Produktionsmodus (21 neue in `ap-kita-erklaerung.mjs`) · 3092 Modultests (116 Dateien; 30 mehr, alle in `kita-erklaerung.test.ts`: die Regeln des Vergleichs, „hat ein anderer Zugang davor etwas anderes erklärt", Wächter für Server und Seite) · Typprüfung sauber, Lint ohne neuen Befund (die eine bekannte Warnung in `employee/krank/page.tsx`) · Bauen sauber, alle 118 Migrationen auf leerer Datenbank (§360 bringt keine) · **Browser, gegen den fertigen Bau der frischen Kopie: alle 21 Prüfungen grün, 1339 Checks, kein roter** (neu: `kita-erklaerung` mit 66). Alle zehn Bilder der neuen Prüfung sind angesehen — zweimal stand, bei lauter grünen Checks, etwas Falsches darauf: eine rote Meldung unter einem ausgefüllten Feld, und „Diese Erklärung wartet nicht mehr …" direkt über „Eine Erklärung wartet" (die Meldung meinte die ersetzte, der Kasten zeigte die neue). Beides behoben, zu beidem fragt jetzt ein Check. Der zweite Fund kam erst am Bild des frischen Baus; danach ist alles noch einmal gelaufen — die Zahlen hier sind die des zweiten Durchgangs · **Gegenproben: 81 von 81 gefunden, jede an der Stelle, an der sie auffallen soll** — `lm` 37/37 an Modultests und Wächtern, `la` 15/15 an der Schnittstelle, `lb` 29/29 im Browser (27 im ersten Durchgang; nach der Ergänzung der Meldung die zwei neuen und die vier älteren, die denselben Bereich berühren). Im ersten Lauf von `lm` blieb eine unbemerkt (`L21`, der Block der Übersicht hinter `false &&`): Der Wächter las nur, dass der Block im Quelltext STEHT; er hält jetzt auch die Bedingung fest, danach gefunden — im Browser war sie es von Anfang an. Weil `ap-kita-erklaerung`, die Modultests und der Abschnitt „Fester Heimweg" umgebaut sind, sind die älteren Runden neu gefahren: `erm` 49/49, `ap` 48/48 (45 gegen die Entwicklungsdatenbank; die drei, die dem täglichen Lauf eine Bedingung nehmen, nur gegen die Wegwerf-Datenbank `therapie_ci_probe`), `fm` 23/23, `fp` 1/1, `fb` 6/6. NICHT neu gefahren: `fa` (6 Muster an `am-kita-heimweg`) — Prüfung und geprüfter Code sind unverändert; `laeufer.py muster` bestätigt, dass alle 545 Muster genau eine Stelle treffen · **Eigene Fehler, gefunden und behoben** (einzeln unten bei §360): der Satz aus §357, die Übernahme brauche keine Fassung; die Übersicht nannte in der ersten Fassung auch Kinder mit beendeter Betreuung; ein Wächter, der nach dem Umbau nichts mehr bewachte, und drei Muster aus §356, die nichts mehr trafen; ein fehlendes Leerzeichen, eine stehen gebliebene rote Meldung und eine Meldung, die über der falschen Erklärung stand; ein Tippfehler und verzählte Titel in der neuen Prüfung · **NICHT geprüft, und hier nicht prüfbar:** ein echtes Telefon (geprüft ist Telefonbreite im Browser); ob jemand den Vergleich LIEST, bevor er übernimmt; dass „geführt als" vom Kontakt an DIESEM Kind kommt und nicht von einem an einem Geschwister (nur ein Wächter — welche von zwei Zeilen die Datenbank zuerst liefert, ist nicht festgelegt); dass E-Mails ankommen (gezählt sind Konten); die Benutzung durch Menschen. Gesehen und NICHT geändert: Die Erfolgsmeldung liegt hinter dem offenen Dialog der Akte und wird von ihm beschnitten (§355) · **nach dem Hochladen von §360 (`6fd0a7a`), nachgetragen:** GitHub — **beide Läufe grün**: 116 Testdateien, 3092 Tests, 4118/4118 in 87 Prüfungen (dieselben Zahlen wie hier); live meldet `/api/health` den Stand `6fd0a7a`. Dass dort die Seite der Leitung steht, ist am Stand abgelesen, nicht an einer Entscheidung: übernommen oder abgelehnt worden ist im Netz NICHTS — keine Prüfdaten in der echten Datenbank · **Davor (§357):** **4097/4097 in 87 Prüfungen** — hier, frische Datenbank, Produktionsmodus (neun neue in `am-kita-heimweg.mjs`, zwei in `ap-kita-erklaerung.mjs`) · 3062 Modultests (116 Dateien; zwölf neue in `kita-heimweg.test.ts`) · Typprüfung sauber, Lint ohne neuen Befund (die eine bekannte Warnung in `employee/krank/page.tsx`) · Bauen sauber, alle 118 Migrationen auf leerer Datenbank (§357 bringt keine) · **Browser, gegen den fertigen Bau der frischen Kopie: alle 20 Prüfungen grün, 1273 Checks, kein roter** (acht neue in `kita-heimweg`: Akte offen, Heimweg ändert sich im Hintergrund, Speichern abgewiesen, „Neu einlesen"). Das Bild des Hinweises in der Akte ist angesehen — auf dem ersten standen zwei Kästen mit fast demselben Satz untereinander; die Meldung des Servers ist daraufhin geändert · **Gegenproben: 36 von 36 gefunden, jede an der Stelle, an der sie auffallen soll** — `fm` 23/23 an Modultests und Wächtern, `fa` 6/6 und `fp` 1/1 an den Schnittstellen, `fb` 6/6 im Browser. Bei einer (`F12`, ohne Vergleich) schlägt an der Schnittstelle zuerst der Check zur Gleichzeitigkeit an; von Hand ohne Sofort-Ende gefahren sind es fünf rote, darunter beide „vom alten Stand aus". Weil `am-kita-heimweg` und die Browserprüfung umgebaut sind, sind ihre älteren Runden neu gefahren: `hw` 16/16, `am` 15/15, `hwb` 11/11. NICHT neu gefahren: `erm` und `ap` (97 Muster, zuletzt bei §356) — ihre Checks sind unverändert; `laeufer.py muster` bestätigt, dass alle 462 Muster noch genau eine Stelle treffen · **Eigene Fehler, gefunden und behoben** (einzeln unten bei §357): die Lücke selbst — seit §356 im Programm; die Prüfung aus §356 endete mit Code 0 trotz rotem Check und räumte keine Erklärungen ohne Kind weg; ein Anführungszeichen im neuen Hinweistext, an dem der Bau gescheitert wäre (gefunden vom Lint, nicht vom Entwicklungsserver); ein Browser-Check, der rot war, ohne dass etwas falsch war, und mit dem ich eine Runde Gegenproben gestartet hatte, ohne ihn einzeln gefahren zu haben · **NICHT geprüft, und hier nicht prüfbar:** dass der Abschnitt hinter dem gesperrten Knopf die Fassung schickt, mit der er gefüllt wurde (im Browser nicht auslösbar — React verwirft den Klick auf einen gesperrten Knopf; das hält nur ein Wächter am Quelltext); dass der Vergleich AUSSERHALB der Sperre tatsächlich eine Lücke ließe (der Check mit sechs gleichzeitigen Speichervorgängen fängt den eingebauten Fehler, hängt aber an der Gleichzeitigkeit); ein echtes Telefon; die Benutzung durch Menschen · **nach dem Hochladen von §357 (`bdb3014`), nachgetragen:** GitHub — **beide Läufe grün**: 116 Testdateien, 3062 Tests, 4097/4097 in 87 Prüfungen (dieselben Zahlen wie hier); live meldet `/api/health` den Stand `bdb3014`. Dass dort die Fassung gilt, ist am Stand abgelesen, nicht an einem Speichervorgang: gespeichert worden ist im Netz NICHTS — keine Prüfdaten in der echten Datenbank · **Davor (§356):** **4086/4086 in 87 Prüfungen** — hier, frische Datenbank, Produktionsmodus (105 neue in `ap-kita-erklaerung.mjs`) · 3050 Modultests (116 Dateien; 53 neue in `kita-erklaerung.test.ts`) · Typprüfung sauber, Lint ohne neuen Befund (die eine bekannte Warnung in `employee/krank/page.tsx`) · Bauen sauber, alle 118 Migrationen auf leerer Datenbank (§356 bringt eine: die Tabelle `KindErklaerung`) · **Browser, gegen den fertigen Bau der frischen Kopie: alle 20 Prüfungen grün, 1265 Checks, kein roter** — dieselben Zahlen wie bei §354, denn §356 hat keine Seite. Kita-Eltern 88/88 und Kita-Heimweg 54/54 halten die beiden Schnittstellen fest, deren Inneres umgezogen ist (das Kennwort der Eltern, das Schreiben des Heimwegs); ihre Bilder sind angesehen · **Gegenproben: 97 von 97 gefunden, jede an der Stelle, an der sie auffallen soll** — `erm` 49/49 an Modultests und Wächtern, `ap` 48/48 an den Schnittstellen (45 gegen die Entwicklungsdatenbank; die drei, die dem täglichen Lauf eine Bedingung nehmen, nur gegen die Wegwerf-Datenbank `therapie_ci_probe`). Weil der Schreibweg des Heimwegs umgezogen ist, sind die beiden älteren Runden dazu neu gefahren: `hw` 16/16, `am` 15/15 — drei ihrer Muster zeigten nach dem Umzug ins Leere und sind nachgezogen · **Eigene Fehler, gefunden und behoben** (einzeln unten bei §356): Die Tagesgrenze hätte die sichere Richtung sperren können; übernommen worden wäre auch die Erklärung eines Kontos, das inzwischen nicht mehr als sorgeberechtigt eingetragen ist; die Nachricht nach einer Ablehnung behauptete „es gilt weiter, was bisher galt", auch wenn schon etwas entfallen war; „die Regeln stehen vor dem Kennwort" war in der Prüfung nicht bewiesen; und die Prüfung ließ Fehlversuche je Absenderadresse liegen — beim vierzigsten Lauf der Gegenproben war die Adresse gesperrt, fünf Ergebnisse waren unbrauchbar und sind neu gefahren · **NICHT geprüft, und hier nicht prüfbar:** dass E-Mails und der Hinweis aufs Telefon wirklich ankommen und an welche Adresse (kein Versanddienst — gezählt sind Konten, die Texte prüfen Modultests); die Antwort „Betreuung beendet" beim EINREICHEN (Eltern kommen nach dem Ende der Betreuung nicht bis dorthin; die Zeile hält nur den Augenblick um Mitternacht); ob die Form der Unterschrift und die Fristen einem Träger rechtlich genügen (von mir gesetzt); ein echtes Telefon; die Benutzung durch Menschen — es gibt noch keine Seite · **nach dem Hochladen von §356 (`6f93c3e`), nachgetragen:** GitHub — **beide Läufe grün**: 116 Testdateien, 3050 Tests, 4086/4086 in 87 Prüfungen (dieselben Zahlen wie hier); live meldet `/api/health` den Stand `6f93c3e`, und die neuen Schnittstellen antworten dort ohne Anmeldung mit 401 (eine, die es nicht gibt, mit 404). Dass die neue Tabelle im Netz angelegt ist, folgt daraus, dass der Server gestartet ist — die Migration läuft davor. Eingereicht worden ist im Netz NICHTS: keine Prüfdaten in der echten Datenbank · **Davor (§354):** **3981/3981 in 86 Prüfungen** — hier, frische Datenbank, Produktionsmodus (65 neue in `ao-kita-elternpost.mjs`) · 2997 Modultests (115 Dateien; 41 neue in `kita-elternnachricht.test.ts`, 10 in `email-stapel.test.ts`, 4 in `tailwind-inhalt.test.ts`, und einer in `kita-fehlertext.test.ts` — der Wächter hat das neue Bauteil `ElternpostHaken.tsx` von selbst aufgenommen) · Typprüfung sauber, Lint ohne neuen Befund (die eine bekannte Warnung in `employee/krank/page.tsx`) · Bauen sauber, alle 117 Migrationen auf leerer Datenbank (§354 bringt keine neue) · **Browser, gegen den fertigen Bau der frischen Kopie: alle 20 Prüfungen grün, 1265 Checks, kein roter** — Lohn von Hand 40/40, Lohn-Hinweise 50/50, Zuschlagsübersicht 34/34, Kita-Aktenfelder 77/77, Kita-Kinderakte 82/82, Kita-Gruppenbuch 125/125, Kita-Rückblick 55/55, Kita-Nachweise 61/61, Kita-Bedarf 41/41, Kita-Edition 47/47, Kita-Eltern 88/88, Kita-Tür 144/144, Kita-Termine 54/54, Kita-Abstimmungen 118/118, Kita-Heimweg 54/54, Kita-Teilnahme 68/68, **Kita-Elternpost 46/46 (neu)**, Anmelden 13/13, Dock 8/8, alle Seiten 60/60. Das ist zugleich der Nachweis für die verlegte Meldung: Sie steht jetzt auf jeder Seite oben rechts, und keine der 20 Prüfungen ist daran rot geworden. Die Kopie ist der Stand, der eingecheckt wird — danach sind nur noch ein Modultest (der geschärfte Wächter zu P24, siehe gleich), drei Kommentare im Quelltext (zwei verwaiste entfernt, einer zurück an seine Funktion — keine Zeile Programm), `pruefungen/README.md`, `DEINE-LISTE.md` und diese Datei geschrieben worden; Modultests (2997 grün), Typprüfung und Musterabgleich liefen danach noch einmal ganz · **Gegenprobe zu §354:** 68 eingebaute Fehler in drei Runden (`pruefungen/gegenproben/s354.py`) — an den Modultests und Wächtern 25 (`epm`), an den Schnittstellen 21 (`ao`), im Browser 22 (`epb`). **67 beim ersten Lauf gefunden, jeder an dem Check, der dafür gedacht ist** (bei jedem den ersten roten gelesen). Einer blieb grün: P24 (die Seite der Eltern rechnet mit einer eigenen Zahl statt mit dem gemeinsamen Fenster von 120 Tagen) — der Wächter fragte nur, ob der Name der Zahl in der Datei VORKOMMT, und das tut er schon in der Zeile, die ihn einführt. Geschärft (gefragt wird der Aufruf selbst), danach gefunden. Vor jeder Runde lief die Prüfung unverändert (grün); nach den Runden der Musterabgleich: 324 Muster, jedes trifft genau eine Stelle — kein eingebauter Fehler ist stehen geblieben. Die Runden `ao` und `epb` liefen gegen einen zweiten Entwicklungsserver (Port 3100, die Entwicklungsdatenbank) NEBEN dem Lauf der Kopie (Port 3000, eigene Datenbank) — das ist neu, und beide Läufe sind dabei grün geblieben · **Im Netz nachgesehen, VOR dem Hochladen:** Im ausgelieferten Stylesheet von `okun-workforce.com` fehlten `.top-4` und `.pointer-events-auto` (0 Treffer; `.right-4` und `.animate-slide-up` je einer) — der Fehler mit der Meldung bestand also dort, nicht nur hier · **nach dem Hochladen von §354 (`023bfd8`), nachgetragen:** der automatische Lauf auf GitHub — **beide Läufe grün**, 115 Testdateien, 2997 Modultests, 3981/3981 in 86 Prüfungen (dieselben Zahlen wie hier). **Im Netz:** `okun-workforce.com/api/health` meldet `stand: 023bfd8`; das ausgelieferte Stylesheet (`d53d882684a47705.css` — derselbe Name wie im Bau der frischen Kopie) enthält jetzt `.top-4`, `.pointer-events-auto`, `sm:left-auto` und `sm:max-w-sm` (je ein Treffer; vor dem Hochladen fehlten die ersten beiden, die anderen gab es noch nicht); `POST /api/kita/termine` ohne Anmeldung antwortet 401. **Im Netz NICHT gesehen:** eine Meldung auf dem Bildschirm (dort melde ich mich nicht an) und eine E-Mail an Eltern — dass die Meldung dort jetzt oben rechts steht, folgt aus dem Stylesheet und aus den Browser-Prüfungen gegen denselben Bau, gesehen habe ich es dort nicht · **nicht geprüft (§354):** (1) der Weg zum Versanddienst — ohne Schlüssel schreibt das Programm E-Mails hier nur ins Protokoll des Servers; die Form der Antwort des Stapelversands ist der Beschreibung der Bibliothek entnommen und gegen einen Platzhalter getestet, es gab keinen echten Aufruf. (2) Ob eine E-Mail ankommt und wie sie im Postfach aussieht. (3) Was die drei Routen tun, wenn der Versand selbst scheitert — am laufenden Programm nicht auszulösen; der Satz „… ist NICHT hinausgegangen" ist an den Bausteinen getestet. (4) Text und Adressen der E-Mails sind an den Bausteinen getestet und EINMAL von Hand im Protokoll des Servers nachgelesen; die Prüfung an den Schnittstellen sieht nur die ZAHL der Konten. (5) Ein echtes Telefon — gemessen ist ein Fenster von 390 Punkten. (6) Kein Mensch hat es benutzt. (7) Die verlegte Meldung ist auf den Seiten nachgewiesen, die die Browser-Prüfungen besuchen; ob sie irgendwo etwas verdeckt, das man in ihren vier Sekunden braucht, hat keine Prüfung gefragt (oben rechts liegen die Glocke und das Kürzel) · **Davor (§353):** **3916/3916 in 85 Prüfungen** — hier, frische Datenbank, Produktionsmodus (57 neue in `an-kita-teilnahme.mjs`) · 2941 Modultests (112 Dateien; 30 neue in `kita-teilnahme.test.ts` und einer in `kita-fehlertext.test.ts` — der Wächter erzeugt je Oberfläche mit Abruf einen Test, die neue `Teilnehmerliste.tsx` ist von selbst dazugekommen) · Typprüfung sauber, Lint ohne neuen Befund (die eine bekannte Warnung in `employee/krank/page.tsx`) · Bauen sauber, alle 117 Migrationen auf leerer Datenbank · **Browser, gegen den fertigen Bau der frischen Kopie: alle 19 Prüfungen grün, 1219 Checks, kein roter** — Lohn von Hand 40/40, Lohn-Hinweise 50/50, Zuschlagsübersicht 34/34, Kita-Aktenfelder 77/77, Kita-Kinderakte 82/82, Kita-Gruppenbuch 125/125, Kita-Rückblick 55/55, Kita-Nachweise 61/61, Kita-Bedarf 41/41, Kita-Edition 47/47, Kita-Eltern 88/88, Kita-Tür 144/144, Kita-Termine 54/54, Kita-Abstimmungen 118/118, Kita-Heimweg 54/54, **Kita-Teilnahme 68/68 (neu)**, Anmelden 13/13, Dock 8/8, alle Seiten 60/60. Die Kopie ist der Stand, der eingecheckt wird — danach ist nur noch diese Datei geschrieben worden · **Gegenprobe zu §353:** 56 eingebaute Fehler (17 an Modultests und Wächtern, 22 an den Schnittstellen in `an`, 17 im Browser) — auf dem Endstand alle gefunden, jeder am passenden Check. In der ersten Runde blieb einer grün (N20: eine unverändert gespeicherte Liste stand als Änderung im Protokoll, und nichts prüfte es) — ein Check ist ergänzt, die Probe wiederholt und gefunden. Vor und nach jeder Runde lief die Prüfung unverändert und war grün; die Dateien waren danach unverändert. Die Muster liegen im Repo (`pruefungen/gegenproben/s353.py`) · **Nachbarn auf dem Entwicklungsserver:** alle 14 Kita-Prüfungen an den Schnittstellen und die sechs Browser-Prüfungen, die dieselben Oberflächen festhalten (Termine, Heimweg, Eltern, Abstimmungen, Gruppenbuch, Kinderakte) — grün bis auf `ak-kita-termine`, die die Feldliste für Eltern festhält und mit dem neuen Feld `teilnahme` rot war, wie sie soll; nachgetragen, danach 117/117 · der automatische Lauf auf GitHub für den Stand davor (`3918fb4`, der Nachtrag zu §351): **beide Läufe grün** — 111 Testdateien, 2910 Tests, 3859/3859 in 84 Prüfungen · **nach dem Hochladen von §353 (`57fb99f`), nachgetragen:** GitHub — **beide Läufe grün**: 112 Testdateien, 2941 Tests, 3916/3916 in 85 Prüfungen (dieselben Zahlen wie hier); live meldet `/api/health` den Stand `57fb99f`, und die neue Schnittstelle `/api/kita/termine/…/teilnahme` antwortet ohne Anmeldung mit 401 — vor dem Aufspielen mit 404, es gab sie nicht. Dass die Migration 117 dort gelaufen ist, ist geschlossen, nicht gesehen: Der Dienst startet erst nach `prisma migrate deploy` · **nicht geprüft (§353):** kein Mensch hat eine Liste angekreuzt oder ein Kind in die Turnhalle geschickt — alles hat ein Browser unter einem Programm getan; ein echtes Telefon (gemessen in 390 Punkten Breite); die Tagesliste über den DIENST einer Fachkraft (geöffnet als Leitung — dieselbe Darstellung); ein Haus mit hundert Kindern in der Liste; dass sich ohne die Sperre tatsächlich eine gemischte Liste herstellen ließe (dass sie genommen wird, hält ein Wächter am Quelltext fest); das Entfernen eines ganzen Trägers mit Listen (ebenso nur am Quelltext); was mit den Listen geschieht, wenn ein Standort gelöscht wird (§350) · **Davor (§351):** **3859/3859 in 84 Prüfungen** — hier, frische Datenbank, Produktionsmodus (48 neue in `am-kita-heimweg.mjs`) · 2910 Modultests (111 Dateien; 36 neue in `kita-heimweg.test.ts` — davor 2874: einer mehr, als unten zu §349 steht, er kam mit der Nachbesserung `10eda41` dazu) · Bauen sauber, alle 116 Migrationen auf leerer Datenbank · **Browser, gegen den fertigen Bau der frischen Kopie: alle 18 Prüfungen grün, 1150 Checks, kein roter** — Lohn von Hand 40/40, Lohn-Hinweise 50/50, Zuschlagsübersicht 34/34, Kita-Aktenfelder 77/77, Kita-Kinderakte 82/82, Kita-Gruppenbuch 125/125, Kita-Rückblick 55/55, Kita-Nachweise 61/61, Kita-Bedarf 41/41, Kita-Edition 47/47, Kita-Eltern 88/88, Kita-Tür 144/144, Kita-Termine 54/54, Kita-Abstimmungen 118/118, **Kita-Heimweg 53/53 (neu)**, Anmelden 13/13, Dock 8/8, alle Seiten 60/60 · **Nach diesem Lauf ist noch eine Zeile der Akte geändert worden** (eigener Fehler 9 im Eintrag: ein Satz blieb stehen, nachdem der Haken weg war) — dazu ein Check mehr in der Browser-Prüfung. Die Kopie ist danach NEU gebaut (leere Datenbank, 116 Migrationen), und dort sind die zwei Prüfungen der Akte wiederholt: **Kita-Heimweg 54/54, Kita-Kinderakte 82/82** — beide auf einer Datenbank, auf der an dem Tag noch nicht aufgeräumt war; Modultests, Typprüfung und Lint liefen auf dem Endstand. Die 3859 an den Schnittstellen und die übrigen 16 Browser-Prüfungen liefen auf dem Stand DAVOR — der Unterschied ist eine Bedingung in der Maske der Akte · **Gegenprobe zu §351:** 42 eingebaute Fehler (16 an Modultests und Wächtern, 15 an den Schnittstellen in `am`, 11 im Browser) — auf dem Endstand alle gefunden, jeder am passenden Check. In der ersten Runde sagten 15 davon nichts: Eine Probe hinterließ eine Heimweg-Zeile ohne Kind, und jede weitere war an der Ausgangslage rot statt an ihrer Stelle (eigener Fehler 8 im Eintrag) — beide Prüfungen räumen das jetzt beim Start weg, die 16 betroffenen sind wiederholt. Vor und nach jeder Gruppe lief die Prüfung unverändert und war grün; die Dateien waren nach jeder Runde unverändert. Die Muster liegen im Repo (`pruefungen/gegenproben/s351.py`) · der automatische Lauf auf GitHub für den Stand davor (`ab86268`, die Berichtigung der Browser-Prüfungen): **beide Läufe grün** — 110 Testdateien bestanden, 3811/3811 in 83 Prüfungen; **live ausgerollt** (`/api/health` nennt `ab86268`) · **der automatische Lauf auf GitHub für §351 (`34a091a`): beide Läufe grün** — 111 Testdateien bestanden, 3859/3859 in 84 Prüfungen · **live ausgerollt:** `/api/health` nennt `34a091a` (die Migration 116 läuft dort vor dem Start des Servers), und die neue Schnittstelle des Heimwegs lehnt einen Aufruf ohne Anmeldung ab (401) — mehr ist live nicht angefasst: Es sind echte Daten, und die Seiten gibt es nur nach Anmeldung · **nicht geprüft (§351):** kein Mensch hat einen Heimweg eingetragen oder an der Liste jemanden losgeschickt — alles hat ein Browser unter einem Programm getan; ein echtes Telefon (gemessen in 390 Punkten Breite) und ein Vorleseprogramm; **die Liste über den Dienst einer Fachkraft** — beide Prüfungen öffnen sie als Leitung (dass die Fachkraft nicht eintragen darf und die Übersicht nicht bekommt, ist geprüft); die Uhr an einem echten Nachmittag — geprüft ist eine um 31 Minuten vorgestellte Uhr des Browsers, nicht ein Tablet, das schläft und aufwacht, nicht eine Geräteuhr, die zwischen zwei Abrufen verstellt wird (dann stimmt „jetzt" bis zum nächsten Abruf nicht), und nicht der Wechsel über Mitternacht im Browser (die Regel dazu steht in den Modultests); mehr als fünf fällige Kinder im Browser (die Regel halten drei Modultests; im Browser ist das fällige Kind immer auch das früheste); viele Kinder (die Prüfung hat fünfzehn, acht davon mit Heimweg); dass sich OHNE die Sperre tatsächlich eine halbe Woche herstellen ließe — geprüft ist, dass sechs gleichzeitige Speichervorgänge alle durchgehen und eine ganze Woche bleibt, und am Quelltext, dass die Sperre genommen wird; das Entfernen eines ganzen Trägers (die neue Tabelle steht in der Liste, ein Wächter hält es fest — ausgeführt ist es nicht) und die Löschung im Block je Kind nach Ablauf der Fristen (dorthin kommt kein Heimweg mehr, er ist dann längst gelöscht — gelesen, nicht hergestellt); der 29. Februar nur in den Modultests; die Rechtsgrundlage im Verzeichnis ist ein Vorschlag und die Frist „mit dem Ende der Betreuung" GESETZT — kein Jurist oder Datenschutzbeauftragter hat sie gelesen, die Fristenprüfung führt den Eintrag unter „klären"; dass in „Wer geht wann" am Telefon kein Name mehr umbricht, ist auf einem Bild gesehen, nicht gemessen · **Davor, zu §349:** **3811/3811 in 83 Prüfungen** — hier, frische Datenbank, Produktionsmodus (die Zahl ist dieselbe wie zu §348: §349 bringt keine neue Schnittstellen-Prüfung, die Oberfläche prüft der Browser) · 2873 Modultests (110 Dateien; 14 neue in `kita-abstimmung.test.ts`, zwei kommen von dem Wächter, der jede Datei der Leitung einzeln zählt) · Bauen sauber, alle 115 Migrationen auf leerer Datenbank · **Browser, gegen den fertigen Bau der frischen Kopie auf dem Stand `54e42d2`: alle 17 Prüfungen grün, 1094 Checks, kein roter** — Lohn von Hand 40/40, Lohn-Hinweise 50/50, Zuschlagsübersicht 34/34, Kita-Aktenfelder 77/77, Kita-Kinderakte 82/82, Kita-Gruppenbuch 125/125, Kita-Rückblick 55/55, Kita-Nachweise 61/61, Kita-Bedarf 41/41, Kita-Edition 47/47, Kita-Eltern 88/88, Kita-Tür 144/144, Kita-Termine 54/54, **Kita-Abstimmungen 115/115 (neu)**, Anmelden 13/13, Dock 8/8, alle Seiten 60/60 · **Seit der Nachbesserung zu §349 (eigener Fehler 9 im Eintrag) hat die Browser-Prüfung der Abstimmungen 118 Checks: 118/118 gegen den Entwicklungsserver und 118/118 gegen den fertigen Bau einer frischen Kopie (Stand `10eda41`).** Der erste Lauf dort brach ab — nicht an der Nachbesserung, sondern weil die Prüfung auf einer ganz frischen Datenbank ihr eigenes Elternkonto verlor (eigener Fehler 10); nachgestellt (zwei von zwei Läufen), berichtigt, und unter derselben Bedingung grün: Abstimmungen 118/118, Termine 54/54, Tür 144/144. Die übrigen 14 Browser-Prüfungen sind seit `54e42d2` unverändert und dafür nicht wiederholt · **Gegenprobe zu §349:** an Modultests und Wächtern 16 eingebaute Fehler (14, dazu 2 zur Nachbesserung) — alle gefunden, jeder am passenden Test. **Im Browser 22** (17 nach dem Einchecken von `54e42d2`, 5 zur Nachbesserung) **— alle gefunden.** Von den ersten 17 fielen drei an einem anderen Check auf als erwartet. Zwei davon, weil der eingebaute Fehler zwei Dinge traf und das frühere im Ablauf zuerst rot wurde; dafür sind drei genauer gezielte nachgeschoben, jeder fiel am gemeinten Check auf. Der dritte an einem Check, der mit dem eingebauten Fehler nichts zu tun hatte: Er war in einem von zehn Läufen rot — und dahinter stand ein echter Fehler der Seite (eigener Fehler 9). Wiederholt fiel auch dieser am gemeinten Check auf. Die Dateien waren nach jeder Runde unverändert · Gegenprobe zu §348: 33 eingebaute Fehler (31 an Schnittstellen und Regeln in `al`, 2 an den Modultests) — auf dem Endstand alle gefunden, jeder am passenden Check. In der ersten Runde blieb einer unentdeckt (die Zahl „beantwortet" in der LISTE der Leitung zählte auch, wen die Abstimmung nicht mehr betrifft — nur die Auszählung war geprüft) und zwei fielen am falschen Check auf; die Prüfung ist an allen drei Stellen nachgezogen, die drei sind wiederholt. Die beiden an den Modultests liefen zuerst auf einer ROTEN Grundlinie (eigener Fehler 6) und sind auf grüner wiederholt · Gegenprobe zu §346: 31 eingebaute Fehler (22 an Schnittstelle und Regeln in `ak`, 9 im Browser) — alle gefunden, jeder am passenden Check; dazu sechs an den Wächtern am Quelltext der Oberflächen, ebenfalls alle gefunden · Gegenprobe zu §342: 142 neue eingebaute Fehler (53 an den Modultests und Wächtern der Einzelabrechnung, 4 an denen der Hinweise, 44 an der Schnittstelle in `d29`, 40 im Browser, 1 in `d27`) und 7 aus früheren Schritten, deren Stelle sich geändert hat — alle gefunden. In der ersten Runde blieben zwei unentdeckt (der Absender bestimmt die Beschäftigungsart; beim Speichern ruht die Maske nicht) und eine fiel am falschen Check auf (die Maske außerhalb des Bildschirms): Jede zeigte eine Lücke in einer Prüfung, eine dazu drei Sicherungen für dasselbe im Programm — alle geschlossen (eigener Fehler 9 im Eintrag). Auf dem Endstand gelaufen sind die Modultests (57), die Runde im Browser (40), die sieben früheren und aus `d29` die unentdeckte und vier weitere; die ganze Runde `d29` lief davor (43 von 44 gefunden) — an Schnittstelle und Rechnung hat sich danach nichts geändert, nur der eine Check. Weil die Hinweise, die Abrechnungsseite und der Lohnlauf angefasst wurden, sind dazu die Runden von §338 und §335 noch einmal ganz gelaufen (48 an den Modultests der Hinweise, 21 in `d27`, 38 im Browser) — alle gefunden; **deren Muster sind mit dem Container verloren gegangen** (eigener Fehler 11), die zu §342 liegen jetzt im Repo (`pruefungen/gegenproben/`) · Gegenprobe zu §335: 48 eingebaute Fehler (30 an den Modultests, 13 am laufenden Programm, 5 im Browser), alle gefunden; weil der Rechenkern umgebaut wurde, sind dazu die 128 Gegenproben der Schritte §332 und §334 noch einmal ganz gelaufen — alle gefunden · Gegenprobe zu §338: 98 eingebaute Fehler (45 an den Modultests und Wächtern, 20 an der Schnittstelle, 33 im Browser) — im letzten Lauf alle gefunden; davor blieben drei unentdeckt (eine an der Schnittstelle, zwei im Browser) — jede zeigte eine Lücke, in einer Prüfung oder im Programm, und jede ist geschlossen (eigene Fehler 3 und 9 im Eintrag); zwei Fehler der Seite fand KEINE Prüfung und keine Gegenprobe, sondern das Durchlesen vor dem Einchecken (eigene Fehler 10 und 11) · Gegenprobe zu §334: 83 eingebaute Fehler (57 am Rechenkern und an der Jahresgrenze in den Modultests, 5 an der Kennung der Funde, 21 am laufenden Programm) — im Lauf alle gefunden; sechs Lücken in den eigenen Prüfungen waren beim Entwerfen der Gegenproben aufgefallen und vorher geschlossen (fünf in den Modultests, eine am laufenden Programm) · Gegenprobe zu §332: 50 eingebaute Fehler (36 am Rechenkern und an der Abrechnung in den Modultests, 14 am laufenden Programm), auf dem endgültigen Stand alle gefunden — in der ersten Runde blieb einer unentdeckt (die Rente im Übergangsbereich für beide Seiten aus der kleinen Einnahme: den Anteil des Arbeitgebers hielt kein Modultest fest); die Lücke ist geschlossen, der Fall und drei gleichartige sind wiederholt · die Gegenproben zu §329 (38), zum Nachzug (23) und zu §328 (303) stehen in deren Einträgen · der Rechendienst ist unverändert (237 Tests bestanden, zuletzt gelaufen zu §329) · der automatische Lauf auf GitHub für §349 (`54e42d2`): **beide Läufe grün** — 110 Testdateien bestanden, 3811/3811 in 83 Prüfungen · **live ausgerollt:** `/api/health` nennt `54e42d2`; mehr ist live nicht angefasst (es sind echte Daten, und die Seiten der Abstimmungen gibt es nur nach Anmeldung) · für die Nachbesserung (`10eda41`): **beide Läufe auf GitHub grün** — 110 Testdateien bestanden, 3811/3811 in 83 Prüfungen; **live ausgerollt** (`/api/health` nennt `10eda41`) · **nicht geprüft (§349):** kein Mensch hat eine Abstimmung angelegt oder beantwortet — alles hat ein Browser unter einem Programm getan; ein echtes Telefon (gemessen in 390 und 320 Pixeln Breite); ein Vorleseprogramm (der Name des Eintrags mit „… warten auf Ihre Antwort" ist gesetzt und gelesen, nicht gehört); im Browser NICHT hergestellt: dass eine Abstimmung endet oder gelöscht wird, WÄHREND Eltern das Formular offen haben (die Schnittstelle antwortet dann 409 oder 404 — in `al` geprüft; dass die Seite danach neu lädt und die Meldung zeigt, ist am Quelltext gelesen); dass die Seite nach einem ECHTEN Funkloch von selbst auffrischt, hängt am „online" des Browsers — geprüft ist, was sie tut, wenn es gemeldet wird, nicht ob ein Telefon es meldet; die Fachkraft hat keine Seite dazu — dass sie nichts sieht, ist an der Schnittstelle geprüft (403), nicht im Browser; der Punkt in der Leiste fragt die Schnittstelle bei JEDEM Seitenwechsel im Eltern-Bereich — wie das unter Last läuft, ist nicht gemessen; viele Abstimmungen oder viele Kinder auf dem Bildschirm (die Prüfung hat vier Kinder und nie mehr als eine Handvoll Abstimmungen); die Maske mit zehn Fragen zu je zehn Möglichkeiten; der Abschnitt der Browser-Prüfung zum Träger setzt voraus, dass der Beispiel-Träger außer dem Haus der Prüfung noch ein weiteres hat (so ist es in den Beispieldaten — ohne es wäre er rot, nicht still grün) · **nicht geprüft (§348):** kein Mensch hat eine Abstimmung angelegt oder beantwortet — es gibt noch keine Oberfläche, alles lief über die Schnittstellen; ein echter Träger — ob 90 Tage Aufbewahrung, „nur die Leitung sieht die Antworten", „keine Ergebnisse für Eltern" und „kein Freitext" passen, ist GESETZT, nicht hergeleitet (`DEINE-LISTE.md`); die Rechtsgrundlage im Verzeichnis ist ein Vorschlag, kein Jurist oder Datenschutzbeauftragter hat sie gelesen; an der Sperre ist gemessen, dass Antwort, Eintrag der Leitung und Ändern auf sie WARTEN — nicht das Löschen und nicht der tägliche Lauf (dort am Quelltext gelesen), und nicht, dass sich ohne sie tatsächlich eine falsch geprüfte Antwort herstellen ließe; ein Träger mit sehr vielen Kindern (die Liste der Leitung liest alle Kinder ihrer Häuser, auch frühere, um zu zählen, wen eine Abstimmung betrifft — wie das mit Tausenden läuft, ist nicht gemessen); der Eintrag „Antworten einer Abstimmung geöffnet" im Zugriffsprotokoll trägt kein Kind und keine Gruppe — in der Sicht je Kind erscheint er nicht, nur in der nach Zeitraum; die Nachfrage beim Nachnamen erkennt nur Nachnamen von Kindern, die heute im Haus betreut werden, und keinen Vornamen; §350 ist am Quelltext gelesen, nicht hergestellt · **nicht geprüft (§346):** ein echtes Telefon (gemessen in Telefonbreite); ein echter Träger mit echten Terminen — ob 365 Tage Aufbewahrung, zwei Jahre für eine Serie und „das Team liest ohne Dienstbindung" passen, ist GESETZT, nicht hergeleitet (`DEINE-LISTE.md`); die Rechtsgrundlagen im Verzeichnis sind Vorschläge, kein Jurist oder Datenschutzbeauftragter hat sie gelesen; die Seite der Eltern OHNE Netz (sie zeigt dann einen Satz und einen Knopf zum Wiederholen — gelesen am Quelltext, nicht im Browser hergestellt); ein Träger mit sehr vielen Terminen (eine Abfrage umfasst höchstens 400 Tage, eine wöchentliche Serie ergibt darin höchstens 58 Zeilen — wie die Liste mit Hunderten Zeilen läuft, ist nicht gemessen); die Nachfrage beim Nachnamen erkennt nur Nachnamen von Kindern, die heute im Haus betreut werden, und keinen Vornamen · **zum Gesamtlauf (§342):** in einem Zug liefen hier 3509/3509 — `h2` und `h3` ließen dabei 54 Checks aus, weil dem neuen Container der Schlüssel `FUNDE_TOKEN` fehlte (sie sagen es, die Summe sieht trotzdem grün aus; aufgefallen am Vergleich mit dem letzten Lauf auf GitHub); beide sind mit dem Schlüssel einzeln nachgeholt (18/18 und 40/40), das ergibt die 3563 · **nicht geprüft (§342):** an keiner echten Abrechnung eines Lohnbüros — die Zahlen sind die Sätze des Gesetzes, und verglichen wird von Hand gegen den Lohnlauf, Spalte für Spalte; dieser Vergleich nur für Monatsgehälter (für einen Stundenlohn bräuchte der Lauf gestempelte Zeiten und die Freigabe des Monats — dort halten nur die Modultests fest, dass die Eingabe richtig gebaut wird); eine U1 über null nur im Browser (der eigene Betrieb jener Prüfung nimmt teil; der der Beispieldaten ist je nach Datenbank zu groß, `d29` liest es und bildet die Erwartung daraus); **Abrechnungen, die vor diesem Stand von Hand gerechnet wurden, tragen das Merkmal nicht und sind nicht neu gerechnet** (`DEINE-LISTE.md`); die Aufrollung liest das Merkmal noch nicht (§343); ein Entwurf, den der Lauf überspringt, behält das Merkmal, verliert aber seine Hinweise (§344); eine Zahlung NACH dem Austritt lehnt der Weg jetzt ab (vorher rechnete er sie wie einen vollen Monat) — einen Weg dafür gibt es nicht; die Freigabe des Monats (§136) gilt für diesen Weg weiterhin nicht (`DEINE-LISTE.md`); die übrigen Dialoge, die wie die alte Maske in der Seite stehen (§345); im gemeinsamen Dialog weder die Taste Escape noch ein Fang für die Tabulatortaste; `api/payroll/calculate` — ein freier Rechner ohne Aufrufer im Programm — nicht angefasst; der seltene rote Lauf der Browser-Prüfung „Lohn-Hinweise" ist nicht erklärt (Verdacht im Eintrag); auf keinem echten Gerät angesehen · **nicht geprüft (§335):** an keiner echten Abrechnung eines Lohnbüros — die Zahlen stammen aus den Sätzen des Gesetzes, dem durchgerechneten Beispiel 7 der TK für 2026, der Tabelle der Deutschen Rentenversicherung für 2026 und den Regeln des Gemeinsamen Rundschreibens vom 20.12.2022, dessen eigene Beispiele mit den Werten von 2023 rechnen (hier auf 2026 übertragen, nicht dort abgedruckt); dass die Einmalzahlung in der kurzfristigen Beschäftigung beitragsfrei ist, folgt aus deren Versicherungsfreiheit — eine Quelle eigens dazu ist nicht gelesen; ob die Pauschsteuer von 2 % eine beitragsfreie Abfindung an einen Minijobber abdeckt, ist NICHT entschieden (das Programm rechnet darauf keine Steuer und sagt es); was ein Minijob- oder Übergangsbereichs-Monat für die Jahresgrenze einer SPÄTEREN Einmalzahlung bedeutet — festgehalten wird weiter das tatsächliche Entgelt, im Übergangsbereich wäre es die reduzierte Einnahme (§341); die Umlagen im Monat der Einmalzahlung (§339) und Monate unter der Grenze, Teilmonate, die Einordnung nach dem regelmäßigen Entgelt (§341) — nicht angefasst; Mehrfachbeschäftigung im Übergangsbereich zusammen mit einer Einmalzahlung; schon FREIGEGEBENE Abrechnungen von Minijobbern ohne Haken tragen weiter 2 % Pauschsteuer und gelten im Jahresabschluss als pauschal versteuert — sie sind nicht angefasst (`DEINE-LISTE.md`); die Maske der Stammdaten ist im Browser unter `/company/employees` geöffnet worden, nicht unter `/admin/employees` (dieselbe Maske); der neue Abschnitt der Browser-Prüfung war in zwei der ersten zehn Läufe auf dem Entwicklungsserver rot — einmal, weil der Server die gerade geänderte Maske mitten im Lauf neu lud, einmal, weil sich der Dialog der zweiten Person nicht öffnete; die Ursache des zweiten ist nicht sicher bestimmt, der Helfer wartet seither auf die fertig geladene Liste und meldet einen gescheiterten Klick (danach elf Läufe ohne diesen Fehler, sechs davon in der Runde der Gegenproben); die einzelne Abrechnung von Hand rechnet einen Minijob weiter als Regelfall (§342, gemessen) · **nicht geprüft (§338):** ein Mensch aus einem Lohnbüro an der Seite — ob die Ordnung, die Worte und „zugeklappt beim Öffnen, aufgeklappt nach dem Lauf" taugen; ein Betrieb mit vielen Beschäftigten und vielen Hinweisen (geprüft sind fünf Personen); ein Telefon oder Tablet (gemessen in 1280 Punkten Breite); Hinweise haben keine Stufen — „Steuerklasse 6" und „Minijob mit Pauschsteuer", die jeden Monat dastehen, sehen aus wie eine Warnung, die einmal kommt; für Monate, die VOR diesem Schritt vorbereitet wurden, gibt es keine gespeicherten Hinweise — sie entstehen beim nächsten Vorbereiten, eine freigegebene Abrechnung wird aber nicht neu vorbereitet und bleibt ohne; der Beleg (PDF) zeigt die Hinweise nicht; die Texte der Pfändung hat vor diesem Schritt nie jemand auf einem Bildschirm gelesen — ob sie für sich verständlich sind, ist nicht geprüft; die Lohnverwaltung mit ihren vier Masken (Altersvorsorge, Kurzarbeit, Pfändungen, Umlagesätze) und die Maske der Einmalzahlungen jenseits der Auskunft — nicht angefasst (§333); die neue Tabelle im Löschlauf an echtem Bestand (eingetragen in Katalog, Löschung und Auskunft, die Wächter sind grün); „Stand … Uhr" steht in der Zeit des Browsers; dass die Seite nach einem Warten den Monat lädt, der dasteht, ist im Browser am LOHNLAUF und am Erfassen einer Einmalzahlung geprüft — „Genehmigen", die Abrechnung von Hand, „Belege zustellen" und die Masken ELStAM und „Abrechnungen prüfen" laden über dieselbe Funktion neu, sind aber nicht einzeln mit aufgehaltener Antwort geprüft; zwei Läufe desselben Monats ZUR SELBEN ZEIT: fünfmal gemessen (zwei und drei zugleich, je 130 Zeilen), keine doppelte Zeile — ausgeschlossen ist es nicht (zwei Vorgänge, die beide löschen und anlegen, können sich überschneiden; die Folge wäre ein doppelt gezeigter Hinweis bis zum nächsten Lauf); bekannt und nicht geändert: Die Meldung nach dem Lauf zählt als „Hinweise" die an den Abrechnungen und die zum Betrieb, der Kasten auch die Personen ohne Abrechnung — zwei Zahlen unter demselben Wort; die Maske der Einmalzahlungen lädt ihre Liste weiter ohne Fehlerzustand (§333); weiße Schrift auf der hellen Markenfarbe steht noch an 20 Stellen in 11 Dateien (gemessen 2,1 : 1, §333); zwei Fragen an dich (`DEINE-LISTE.md`) · **nicht geprüft (§334):** ein Abgleich mit dem Lohnprogramm eines Steuerberaters — die Beispiele stammen von TK, Haufe und lohn-info, und wo die Quelle keine Zahl druckt (der Dezember bei Haufe, der Wechsel von privat zu gesetzlich, der Eintritt mitten im Monat, der Wiedereintritt), ist es MEINE Rechnung nach ihrem Wortlaut; Versicherungstage kennt das Programm nur aus Ein- und Austritt — Krankengeld, Elternzeit und unbezahlter Urlaub über einen Monat kürzen sie noch nicht, die Grenze ist für solche Jahre weiter zu hoch (das Jahr aus dem Beispiel der TK rechnen die Modultests mit vorgegebenen Tagen, das laufende Programm kann so einen Monat nicht herstellen); Minijob und kurzfristige Beschäftigung in der Jahresgrenze, und die Einmalzahlung im Minijob überhaupt (§335); ein Jahr, in dem jemand zur Rente versicherungspflichtig und zur Arbeitslosenversicherung frei war — beide teilen sich im Programm eine Grenze und eine Zeit; ob im Übergangsbereich das tatsächliche Entgelt oder die geminderte Einnahme als „bisher beitragspflichtig" zählt (gespeichert wird das tatsächliche); eine Einmalzahlung in einem Monat ohne laufendes Entgelt; die Märzklausel und die Mehrfachbeschäftigung (beide weiter nur gemeldet); eine Aufrollung über diesen Schritt hinweg an einem echten Fall — sie zeigt für Monate mit Einmalzahlung jetzt den Unterschied zur alten Rechnung, und sie schreibt die gespeicherte Angabe des aufgerollten Monats nicht fort; ob es in Produktion ältere Abrechnungen mit einer nur teilweise beitragspflichtigen Einmalzahlung gibt (dort habe ich nicht nachgesehen); die Hinweise auf dem Bildschirm — es gibt sie dort nicht: Die Abrechnungsseite zeigt von der Vorbereitung eines Monats nur die Zusammenfassung und die Liste „ohne Freigabe", die Hinweise je Person liest bisher niemand (§338); die Schwelle des Hinweises auf Monate ohne Abrechnung deckt eine frühere Einmalzahlung in so einem Monat nicht ab; drei Fragen an den Steuerberater (`DEINE-LISTE.md`) · **nicht geprüft (§332):** Sachsen im Übergangsbereich; die Kirchenlohnsteuer außerhalb Bayerns am Gesetz; eine Einmalzahlung im Minijob und im Übergangsbereich; ein Abgleich mit dem Lohnprogramm eines Steuerberaters — alle Beispiele stammen aus veröffentlichten Quellen; der Beleg als PDF; vier Fragen an den Steuerberater (`DEINE-LISTE.md`) — **und bekannt, nicht nachgezogen:** die älteren Lohn-Prüfungen vergleichen mit zwei Cent Toleranz (60 Stellen, dazu 90 in den Modultests) · **nicht geprüft (Nachzug):** ein echtes Telefon oder Tablet (gemessen in 1280 Punkten Breite); eine wirklich langsame Leitung (hergestellt ist die Reihenfolge der Antworten, nicht ihre Dauer); ein Betrieb mit vielen Häusern; ob andere ältere Seiten dieselben Fehler haben (§333, grob gezählt, nicht gelesen); der zweite Fall von „ohne Netz" auf den Seiten der Kita-Edition — **und eine Frage an dich:** ob die Standortleitung Löhne sehen darf (`DEINE-LISTE.md`) · **nicht geprüft (§329):** die Zahl im Browser selbst — geprüft sind die Antwort der Schnittstelle, die schreibenden Funktionen und am Quelltext, dass die Seite genau diese benutzt (der Nachzug holt das nach); ein Mensch, der an zwei Standorten arbeitet (§331); eine Aufrollung über den Wechsel der Rundung hinweg; zwei Fragen an den Steuerberater (`DEINE-LISTE.md`) — **und gemessen, aber nicht behoben:** die Abrechnung selbst rundet weiter mit der alten Zeile, und ihre Beitragszeilen ergeben bei rund jedem dritten krummen Brutto nicht die Summe (§332) — und weiter aus Stufe 6, dritter Teil: ein echter Träger, der echte Felder anlegt (ob vier Arten und fünfundzwanzig Felder reichen); ob eine Grundlage TRÄGT — das Programm fragt danach und hält die Antwort fest, es beurteilt sie nicht, und kein Jurist oder Datenschutzbeauftragter hat die Texte der Rückfrage, des Formulars und des Verzeichnisses gelesen; die Wortliste hinter der Rückfrage (dreiundzwanzig Stämme) ist eine Erinnerung, keine Rechtsauskunft — „Besonderheiten beim Essen" erkennt sie nicht; die Karte der Felder und die Akte auf einem echten Telefon (gemessen in Telefonbreite); die Sperre unter Last — geprüft ist, DASS gewartet und danach neu gelesen wird, nicht, wie lange fünfzig Leitungen gleichzeitig warten; sechs Dinge, die ich gesetzt habe (`DEINE-LISTE.md`) — und weiter aus Stufe 6, zweiter Teil: ein echter Träger mit echten Betreuungszeiten und einer echten Änderung mitten im Jahr; die Akte auf einem echten Telefon (gemessen in Telefonbreite); ob fünfzehn Minuten, „Dauer vor Zeitfenster" und „keine Änderung für später" passen (gesetzt, nicht hergeleitet — `DEINE-LISTE.md`); die Worte der Auskunft hat kein Elternteil gelesen; was vor diesem Schritt an Betreuungszeiten überschrieben wurde, ist nicht wiederherzustellen — für jene Monate rechnen Buch und Abgleich mit dem, was seither in der Akte steht; ein Monat mit Zeitumstellung am Tag der Auskunft (die Uhr des Betriebs ist an vier Zeitpunkten nachgerechnet, nicht an jedem) — und weiter aus Stufe 6, erster Teil: ein echter Träger mit echten Gruppen; das Gruppenbuch auf einem echten Telefon; das Monatsblatt auf einem echten Drucker; ob vierzehn Tage, zehn Minuten und die Frist der Notizen passen; die Rechtsgrundlagen im Verzeichnis (Vorschläge); dass Berichtigen keine Frist haben darf, ist MEINE Lesart von Art. 16 DSGVO, kein Rechtsrat — und aus den Stufen davor: ein echter Träger mit echten Stempelzeiten; ein erster Festschreiblauf über Jahre an Bestand; der Erste eines Monats am Ersten selbst; der HEUTIGE Wortlaut von § 11 KitaFöG; ein echtes Telefon an einem echten Aufkleber; die Jahresmeldung auf einem echten Drucker; die Datei in einem echten Excel |
| **Als Nächstes** | **Entscheidung des Betreibers vom 09.12.2026 — sie gilt, bis er sie ändert:** (1) **Der Lohn ist gesperrt.** Die Zulassung dauert zu lange; das Thema kommt später. Mit §342 ist der letzte Schritt dort eingecheckt, weil er fertig war. An den offenen Lohn-Funden (§343, §344, §339, §340, §341, §336, §337) wird NICHT gearbeitet, auch nicht nebenbei — sie stehen unten beim Lohn, damit sie nicht verloren gehen. (2) **Zuerst wird die Kita-Edition fertig:** Stufe 7 ist seit §354 fertig (Termine §346, Abstimmungen §348 und §349, fester Heimweg und Geburtstage §351, Teilnehmerliste §353, Nachricht an die Eltern §354); **Stufe 8 ist gebaut** — der Serverteil der Erklärung zum Heimweg steht (§356), die Akte ist gegen das Überschreiben gesichert (§357), die Leitung hat ihre Seite dazu (§360) und die Eltern ihre (§361), die Einwilligungen stehen im Server (§366), die Leitung hat ihre Seite dazu (§367) und die Eltern ihre (§368), die Gruppe sieht, ob eingewilligt ist (§369), in der Akte des Kindes steht, wozu für es eingewilligt ist (§371), für die Mitteilungen aufs Telefon der Eltern stehen der Teil auf dem Server (§375), der Hinweis zu jedem Anlass (§378) und die Seite, auf der Eltern sie einschalten (§379). **Entschieden am 11.12.2026:** Auf die Frage nach §379 — Stufe 9–11 jetzt bauen oder erst alles durchprüfen — hat der Betreiber geantwortet: **Stufe 9–11 bauen.** (Meine Empfehlung war das Durchprüfen zuerst; sie gilt damit nicht.) Die Reihenfolge: **Stufe 9** — das Gruppengerät mit PIN, auf dem Server seit §382, die Seite des Tablets seit §383, die Seite der Leitung und die Karte für die eigene PIN seit §385 (seitdem kann ein Haus ein Gerät einrichten und benutzen), die offene Gruppenliste fragt seit §359 selbst nach ihrem Stand, die Chips für Kinder, die allein kommen, stehen seit §390 bis §392 — zuweisen in der Akte, vorhalten am Tablet, bestätigen in der Liste; offen sind Räume und Kiosk. **Stufe 10** — der Essen-Planer. **Stufe 11** — Dokumentation, Vorfälle, SSO, Gerätebindung: Vorfälle und Erste Hilfe sind fertig (§394 bis §398, zuletzt das Verbandbuch eines Hauses als Blatt zum Ausdrucken). **Entschieden am 12.12.2026** (der Betreiber zu meinen drei offenen Fragen: „so wie du sagst, bei allen Punkten"): (a) **Lesegeräte** sind solche, die sich wie eine Tastatur melden (USB oder Bluetooth) — so ist es gebaut; (b) **der Essen-Planer** wird mit meinen Vorgaben gebaut — nur Mittagessen; Frist am Vortag, je Haus einstellbar; Bestellung als Liste und E-Mail; abgemeldet heißt auch vom Essen abgemeldet; Unverträglichkeiten zuletzt und nur mit Einwilligung; die Auswertung zählt die Essen je Tag; (c) **nach dem Verbandbuch kommt direkt das Durchprüfen** — SSO und Gerätebindung erst, wenn ein Kunde danach fragt. **Die Reihenfolge ab hier:** Durchprüfen → Essen-Planer → Rest von Stufe 9 (Kiosk, Räume) → Stellenbemessung nach dem Landesschlüssel und §330 (keine Zeile ohne Kind, wenn ein Kind restlos entfernt wird, während jemand etwas dazu speichert). **Aus demselben Gespräch, zur Arbeitsweise:** sparsamer — Gegenproben nur, wo ein Fehler wehtut (wer Daten von Kindern lesen, schreiben, löschen darf); ältere Runden nicht nach jeder Änderung neu; EINE Kette je Schritt; kurze Einträge. (3) **Jetzt: einmal alles durchprüfen** — ob alles tut, was es soll, und wo Fehler sind. **Der erste Teil ist eingecheckt (§399):** die Mandantentrennung über alle Schnittstellen, die Leiste am Telefon, die Dialoge (§345, §355 a und d), die Zeitzone (§386, §387), der Wächter des Fristenblatts (§384), die Lint-Warnung, und die Kette fährt jetzt alle Browser-Prüfungen. **Neu dazu aus §399:** §400 (Lohn, gesperrt: Die Leitung eines Hauses liest in der Lohnverwaltung die Kurzarbeit-Zeiträume und die Krankenkassen der anderen Häuser ihres Unternehmens; zwei Lohn-Schnittstellen antworten auf eine unsinnige Anfrage mit 500 statt 400), §401 (35 Schnittstellen geben bei einem Serverfehler den Text der Ausnahme an den Aufrufer — eine ist behoben), §402 (eine Geschäftsführung, die auf Bereiche eingeschränkt ist, gilt außerhalb der Kita-Edition weiter für ALLE Standorte ihres Unternehmens), §403 (seit die Meldungen über den Masken liegen, kann eine das Kreuz einer Maske zudecken — gefunden von der Kette zu §399). **Der zweite Teil ist eingecheckt (§404):** §403 (die Meldung über dem Kreuz), §350 (Standort löschen), §376 (die Push-Adresse) — und ein Fund daneben: Eine Leitung konnte ihr Gerät für eine Beschäftigte anmelden. **Neu dazu aus §404:** §405 („Unternehmen endgültig löschen" löscht nur die Zeile des Unternehmens und die Kinderdaten; 79 Tabellen bleiben liegen, die Konten können sich weiter anmelden — die Maske sagt „Alle Daten werden unwiderruflich gelöscht") und §406 (der Status eines Unternehmens — Gesperrt, Gekündigt, Deaktiviert — hat auf den Zugang keine Wirkung; das scharf zu schalten, ist eine Entscheidung des Betreibers, weil der Status auf dem Live-System falsch stehen kann). **Der dritte Teil ist eingecheckt (§407):** Sitzungen lassen sich beenden, und das Konto folgt der Person (§409). **Neu dazu aus §407:** §408 (ein Unternehmen kann einer ausgeschiedenen Person den Zugang nicht selbst nehmen — es gibt keinen Schalter dafür, und die Anmeldung fragt weder nach „aktiv" noch nach dem Austritt; Vorschlag in `DEINE-LISTE.md`, wartet auf ein Ja) und §411 (wird die Zeile einer Datei gelöscht — eine Chat-Datei, die Unterlagen einer gelöschten Person —, bleibt ihr Inhalt im Objektspeicher liegen; `objektWegraeumen` ruft dort niemand auf). **Der vierte Teil ist eingecheckt (§412):** §405 (ein Unternehmen endgültig löschen — mit allem) und §411 (Dateien mit ihrem Inhalt). **Neu dazu aus §412:** §413 (was im Objektspeicher von früher verwaist liegt, kennt das Programm nicht mehr; ein Abgleich braucht einen Schlüssel, der den Speicher auflisten darf — Frage in `DEINE-LISTE.md`). **Als Nächstes im Durchprüfen:** §401 und §402, dann die Kleinigkeiten an den Seiten (§380, §363, §372, §370, §388, §364, §365), die Prüfungen selbst (§352, §389, §377, §358, §393) und §333 ohne den Lohn. Aus §385 (beide erledigt mit §399): §386 (vier ältere Karten der Kita-Edition, darunter das Zugriffsprotokoll, zeigen Zeitpunkte in der Zeit des Rechners statt der von Berlin) und §387 (zwei ältere Testdateien stellen die Zeitzone nach dem Umstellen nicht sauber zurück). Neu dazu aus §382: §384 (das Blatt der Aufbewahrungsfristen war seit §338 in einer Beschreibung veraltet, und sein Wächter vergleicht die Beschreibungen nicht). Neu dazu aus §379: §380 (der Hinweis zum Installieren duzt auch im Elternbereich und liegt auf dem iPhone über dem unteren Teil der Seite) und §381 (nach einem Wechsel des Schlüsselpaars zeigt die Karte ein Gerät weiter als „an"). Neu dazu aus §356: §358 (ob noch andere Prüfungen Fehlversuche je Absenderadresse liegen lassen) — §359 aus derselben Reihe ist erledigt (die offene Gruppenliste fragt jetzt selbst nach ihrem Stand). Neu dazu aus §392: §393 (der Check „Keine Seite hat einen Fehler geworfen" sieht auf einer Seite mit gestellter Uhr keinen Fehler, der in einem Zeitgeber geworfen wird — er zeigt weniger, als sein Name sagt). Neu dazu aus §359: §388 (am Telefon liegt der schwebende Hilfe-Knopf über einem Teil des Knopfs der Zeile, die an seiner Stelle steht; die Kopfzeile der App nennt das Datum des Geräts, die Liste das des Hauses) und §389 (`ac-kita-tuer.mjs` wartet den täglichen Lauf nicht ab und bricht ab, wenn er mitten in sie fällt). Neu dazu aus §357: §362 (Stammdaten, Betreuungszeiten und Gruppe speichern in der Akte weiter, was auf dem Bildschirm steht — zwei Geräte der Einrichtung können einander überschreiben). Neu dazu aus §361: §363 (das Abmelde- und das Abholformular der Elternseite verlieren Getipptes, wenn das Nachladen scheitert, und haben Felder mit 14 Pixeln Schrift), §364 (gerade neben typografischen Anführungszeichen, auch im unterschriebenen Satz) und §365 (die Erfolgsmeldung der Elternseite kann außerhalb des Bildschirms stehen; die Nummern der Zugänge auf der Seite der Leitung können sich verschieben). Dazu gehören §345 (Dialoge, die in der Seite stehen, öffnen auf langen Seiten außerhalb des Bildschirms — gemessen an einer Maske, betroffen ist jeder Dialog dieser Bauart) und §333 (ältere Seiten nach den Grundsätzen aus §318: Zeiterfassung, Auswertungen, Lohnverwaltung; weiße Schrift auf der hellen Markenfarbe an 20 Stellen) und §355 (die Nachfrage vor dem Löschen ist kein Dialog für Vorleseprogramme; Masken schließen nicht mit der Taste Escape; in langen Masken stehen die Knöpfe unter dem sichtbaren Teil). (4) **Später:** die eAU und die Zuschlagsengine (dazu gehört §331 — Bildschirm und Abrechnung wählen das Regelwerk verschieden, wenn jemand in zwei Häusern oder Bundesländern arbeitet). **Zur Arbeitsweise, aus demselben Gespräch:** kleinere Schritte, früher einchecken, weniger Aufwand je Schritt — §342 hat zwei Tage gedauert und lag stundenlang uneingecheckt in einem Container, der dann ersetzt wurde (eigene Fehler 11 und 13 im Eintrag zu §342) |
| **Danach** | Stufe 8–11 (Elternportal mit Unterschrift, Chips und Lesegeräte, Essen-Planer, Vorfälle) — die ganze Folge steht in `KONZEPT-KINDER-ANWESENHEIT.md` §10. Dann das Durchprüfen, später eAU und Zuschlagsengine (siehe „Als Nächstes") |

> **Der Lohn-Block ist vollständig** (§155–§162). Pfändung, betriebliche
> Altersvorsorge, Kurzarbeitergeld, Mehrfachbeschäftigung, Abfindung, die
> Umlagen U1/U2/Insolvenzgeld und die drei Bescheinigungen — mit Masken zum
> Erfassen. Gemeldet wird weiterhin über den Steuerberater, bis zur
> Zertifizierung (Fahrplan Teil 4/5). **Vollständig heißt: im Umfang.** Am
> 09.12.2026 sind in der Beitragsrechnung Fehler gemessen und behoben worden,
> die seit Monaten dastanden (§332) — bis hin zu einem falsch verteilten
> Pflegebeitrag im Übergangsbereich. Belegt ist die neue Rechnung an
> veröffentlichten Beispielen, an keiner echten Abrechnung eines Lohnbüros.
> Am selben Tag ist die Jahresgrenze einer Einmalzahlung richtiggestellt
> worden (§334) — bisher Beitragspflichtiges je Grenze, die Grenze aus
> Versicherungstagen, je Zweig getrennt. Und was die Abrechnung je Person
> zu sagen hat, steht seither auf der Seite (§338) — vorher zeigte sie
> keinen dieser Hinweise, und in einem Monat ohne Abrechnung fehlte ihr der
> Knopf, mit dem der Lohnlauf beginnt. Am selben Tag ist die Einmalzahlung
> im Minijob, in der kurzfristigen Beschäftigung und im Übergangsbereich
> richtiggestellt worden (§335) — und die Pauschsteuer des Minijobs, die das
> Programm auch ohne den Haken in den Stammdaten buchte. Und die einzelne
> Abrechnung von Hand rechnet seither mit den Stammdaten (§342) — vorher
> wurden einem Minijobber dort 116,33 € statt 19,80 € abgezogen. **Offen
> sind zwei Funde aus diesem Schritt, gelesen und noch nicht gemessen:** Die
> Aufrollung meldet für eine von Hand gerechnete Abrechnung eine Abweichung,
> die es nicht gibt, und rechnet vermutlich ohne Altersvorsorge und
> Kurzarbeit nach (§343); ein Entwurf, den der Lauf nicht neu rechnet,
> bleibt stehen und lässt sich genehmigen (§344). Dazu fünf, die am
> Quelltext oder an der Quelle gelesen und noch nicht gemessen sind:
> Die Insolvenzgeldumlage fehlt auf Einmalzahlungen (§339), die
> Mindestbemessung der Rente im Minijob unter 175 € (§340), die Einordnung
> in den Übergangsbereich ohne Vorausschau (§341), Bildschirm und Abrechnung
> wählen das Zuschlagsregelwerk verschieden (§331), und die
> Arbeitsbescheinigung nennt das Entgelt ungekappt (§337). Dazu fehlen
> Vortragswerte für einen Wechsel mitten im Jahr (§336). Alles steht unten
> beim Lohn — **und bleibt dort liegen: Der Lohn ist seit dem 09.12.2026
> gesperrt (Entscheidung des Betreibers), an diesen Funden wird nicht
> gearbeitet, bis er ihn freigibt.** **Minijob und Übergangsbereich sind damit nicht fertig: Monate
> unter der Grenze, Teilmonate und die Einordnung nach dem regelmäßigen
> Entgelt stehen aus. Wer solche Beschäftigten abrechnet, lässt die
> Abrechnung bis dahin gegenrechnen — und übernimmt aus „Abrechnungen
> prüfen" keine Abweichung ungesehen.**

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
| **Lohn** (D) | ⏸ **gesperrt seit 09.12.2026** (Entscheidung des Betreibers) — vollständig im Umfang (§155–§162); sieben gelesene Fehler offen, keiner gemessen, dazu eine Lücke | Keiner, solange gesperrt. Liegen bleibt: §343 die Aufrollung vergleicht, was nicht vergleichbar ist; §344 ein Entwurf, den der Lauf nicht rechnet, bleibt stehen; §339 Insolvenzgeldumlage auf Einmalzahlungen; §340 Minijob unter 175 €; §341 Übergangsbereich ohne Vorausschau; §331 Regelwerk des Arbeitsorts; §337 Arbeitsbescheinigung ungekappt; §336 Vortragswerte. Die Beitragsrechnung ist seit §332 nach der Verordnung gebaut, die Jahresgrenze der Einmalzahlung seit §334 — beides an veröffentlichten Beispielen belegt, an keiner echten Abrechnung |
| **Kommunikation** (E) | ✅ fertig, nachgewiesen | — |
| **Dienstplanung** (F) | ✅ fertig, nachgewiesen | — |
| **Grundlagen & Betrieb** (G) | ⚠️ ein Fehler in den Oberflächen offen | **§345 Dialoge, die in der Seite stehen, öffnen auf langen Seiten außerhalb des Bildschirms** — beim Durchprüfen nach der Kita-Edition. Vier Fristen gegenzeichnen lassen (§154) |
| **Personal & Recruiting** (I/J) | ✅ fertig, nachgewiesen | — |
| **Kita-Edition** (K) | 🔨 Stufe 1 bis 7 fertig (Stufe 7: Termine §346, Abstimmungen §348/§349, fester Heimweg mit Geburtstagen §351, Teilnehmerliste §353, Nachricht an die Eltern §354) — nachgewiesen; **Stufe 8 gebaut:** Eltern erklären den Heimweg selbst, der Serverteil (§356); die Akte überschreibt dabei nichts, was sie nicht gesehen hat (§357); die Seite der Leitung dazu (§360) und die der Eltern (§361); Einwilligungen: der Serverteil (§366), die Seite der Leitung (§367), die der Eltern (§368), die Ansicht der Gruppe (§369) und der Abschnitt in der Akte des Kindes (§371); Mitteilungen aufs Telefon der Eltern: der Serverteil (§375), der Hinweis zu jedem Anlass (§378) und die Seite, auf der Eltern sie einschalten (§379) | Stufe 9 läuft (entschieden am 11.12.2026: Stufe 9–11 werden gebaut): das Gruppengerät mit PIN steht auf dem Server (§382), hat seine Seite (`/geraet`, §383) und lässt sich seit §385 ohne die Schnittstelle einrichten — die Leitung legt es in den Einstellungen an, jede Fachkraft legt ihre PIN auf „Gruppe" fest. Seit §359 hält sich eine offene Gruppenliste selbst aktuell: Sie fragt alle halbe Minute nach ihrem Stand, ohne Zeile im Zugriffsprotokoll. Seit §390 bis §392 gibt es Chips für Kinder, die allein kommen: zuweisen in der Akte, vorhalten am Tablet der Gruppe, bestätigen in der Liste. Seit §394 bis §398 das Verbandbuch (Vorfälle und Erste Hilfe) — in der Gruppenliste, in der Kinderakte und als Blatt eines Hauses zum Ausdrucken. Als Nächstes das Durchprüfen, dann der Essen-Planer, dann Lesegeräte als Bestand und Kiosk (entschieden am 12.12.2026). Von dir dazu: ein Lesegerät ausprobieren (`DEINE-LISTE.md`, Frage 7). Von dir dazu: das Gruppengerät einmal an einem echten Tablet ausprobieren (`DEINE-LISTE.md` sagt, wie). Von dir: einmal mit einem Elternkonto auf einem echten Telefon einschalten und „Probe schicken" tippen. Offen dazu: Schließzeiten lassen sich in keiner Maske eintragen (§347); ein gelöschter Standort lässt die Daten seiner Kinder liegen (§350). Vorher: `KITA_SCHLUESSEL` in Railway setzen; das Türschild an einem Telefon ausprobieren; vier Fragen zur Jahresmeldung, vier Entscheidungen zur Besetzungsregel, fünf Dinge zum Rückblick auf die Besetzung, vier zum Gruppenbuch, vier zur Kinderakte, sechs zu den eigenen Feldern, fünf zu den Terminen, sechs zu den Abstimmungen, sechs zum festen Heimweg und zwei Fragen dazu, sechs zur Teilnehmerliste und eine Frage dazu, fünf zur Nachricht an die Eltern und zwei Fragen dazu, sieben zur Erklärung der Eltern und drei Fragen dazu, zwei zur Seite der Leitung, fünf zur Seite der Eltern, acht Setzungen und vier Fragen zu den Einwilligungen, zwölf Setzungen und vier Fragen zu den Mitteilungen aufs Telefon, zweiundzwanzig Setzungen und fünf Fragen zum Gruppengerät, sieben Setzungen und drei Fragen zur offenen Gruppenliste, elf Setzungen und sieben Fragen zu den Chips, zehn Setzungen und fünf Fragen zu Vorfällen und Erster Hilfe — alles in `DEINE-LISTE.md` |

✅ fertig · 🔨 in Arbeit · ⚠️ offen · ⏸ gesperrt

---

## Was wirklich offen ist

Nach Dringlichkeit, nicht nach Bereich.

### Dringend
- [x] ✅ **Erledigt mit §399** (die Einblendung lässt kein `transform` mehr zurück;
      gemessen auf jeder Seite und mit einem festen Kasten 2500 Punkte weit
      unten) — ~~Dialoge, die direkt in der Seite stehen, öffnen auf langen Seiten
      außerhalb des Bildschirms~~ (§345) — **eingeplant beim Durchprüfen nach
      der Kita-Edition** (Reihenfolge des Betreibers vom 09.12.2026). Gefunden am 09.12.2026 von der
      Browser-Prüfung zu §342 und am Bildschirmfoto bestätigt — **gemessen an
      EINER Maske; die übrigen sind am Quelltext gezählt, nicht angesehen.**
      Die Einblend-Animation des Seiteninhalts (`.page-in` in `globals.css`,
      seit dem 13.07.2026) endet auf `transform: translateY(0)` und behält es
      (`forwards`). Ein `transform` macht den Inhalt zum Bezugsrahmen für
      alles, was darin `position: fixed` ist: Ein Dialog mit `fixed inset-0`
      spannt sich über die ganze SEITE statt über das Fenster. Auf einer
      kurzen Seite merkt man nichts; auf einer langen liegt er in der Mitte
      der Seite — nach dem Klick steht die abgedunkelte Seite da und sonst
      nichts —, und die Leiste am unteren Rand liegt über seinem unteren
      Teil. Betroffen ist jeder Dialog, der so gebaut ist (16 Dateien nutzen
      `fixed inset-0`; `Modal`, `ConfirmDialog` und `Bildschau` gehen über
      ein Portal und sind es nicht), darunter die Akte in der
      Mitarbeiterliste. Die Maske der Einzelabrechnung ist mit §342
      umgestellt. Zu tun: die Animation so, dass nichts zurückbleibt; JEDE
      Stelle mit `fixed` durchsehen, die bisher unbemerkt an der Seite hing
      und danach am Fenster hängt; eine Prüfung im Browser auf einer Seite,
      die länger ist als zwei Fenster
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

### Lohn — gesperrt seit dem 09.12.2026

> **Entscheidung des Betreibers:** Am Lohn wird nicht weitergearbeitet, bis er
> es freigibt — die Zulassung dauert zu lange. Was unten offen steht, bleibt
> stehen, damit es nicht verloren geht; es ist KEINE Liste dessen, was als
> Nächstes kommt. Die Reihenfolge steht oben unter „Als Nächstes".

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
- [x] ~~**Zwei Rundungen für denselben Zuschlag**~~ ✅ §329 — ein Zuschlag,
      der auf einem halben Cent liegt, stand je nach Ort mit zwei
      verschiedenen Beträgen da. Jetzt rundet EINE Funktion, für jeden
      Zuschlagsbetrag. (Die Abrechnung selbst — Beiträge, Summen, Netto —
      rundet weiter mit ihrer eigenen Zeile: der nächste Punkt, §332)
  - **Was war:** Die Monatsgrundlagen der Abrechnung und die Datei für das
    Lohnbüro rundeten mit `Math.round(n × 100) / 100`. Das rundet nicht den
    Betrag, sondern die Binärzahl, als die der Rechner ihn ablegt: 1,275 €
    (17 Minuten Nacht zu 18 € die Stunde, 25 %) liegen dort knapp unter dem
    halben Cent und wurden 1,27 €. Der Bildschirm rundete kaufmännisch:
    1,28 €. Von den 10 000 Beträgen unter 100 €, die auf einem halben Cent
    enden, rundete die alte Zeile 572 ab. Dazu hing das Ergebnis an der
    Reihenfolge: Drei Nachtdienste zu je 2,825 € sind, in der einen
    Reihenfolge summiert, 8,475000000000001 € und in der anderen
    8,474999999999998 € — 8,48 oder 8,47 €, je nachdem, wie die Datenbank
    die Tage lieferte (eine Sortierung stand nicht da)
  - **Was jetzt gilt:** `kaufmaennisch()` in `src/lib/runden.ts` — ein
    Betrag, der bis auf ein Zehnmillionstel Cent auf einem halben Cent liegt,
    IST der halbe Cent und wird von der Null weg gerundet. Die Toleranz
    fängt nur, was der Rechner an einem exakten halben Cent verfälscht: Ein
    Zuschlag ist Minuten × Stundenlohn in Cent × Prozent ÷ 600 000 und
    liegt, wenn nicht genau auf dem halben Cent, mindestens ein
    Sechstausendstel Cent daneben. Durch diese Funktion gehen jetzt die
    Zuschlagsbeträge und der Stundenlohn der Monatsgrundlagen, die
    Übergabedatei, die Aufteilung in steuerfrei und steuerpflichtig, die
    Zuschlagsübersicht auf dem Bildschirm und ihre Datei. Die Tage eines
    Monats werden in fester Reihenfolge gelesen
  - **Dabei gefunden und behoben — zwei Fehler, die es auch ohne halben
    Cent gab:**
    - Die Zuschlagsübersicht zählte die ungerundeten Beträge aller Regeln
      zusammen und rundete einmal; die Abrechnung rundet je Zuschlagsart und
      zählt dann zusammen. Nacht 2,58333 € und eine eigene Zulage 5,33333 €
      standen auf dem Bildschirm als 7,92 € und in der Datei als 2,58 + 5,33
      = 7,91 € — ein Cent für denselben Menschen im selben Monat, sobald
      zwei Arten zusammenkamen. Die Summe kommt jetzt von der Schnittstelle,
      gebildet wie in der Abrechnung (`zuschlagssumme.ts`); die Seite zählt
      nicht mehr selbst
    - Steuerfrei und steuerpflichtig wurden jede für sich gerundet. Liegt
      die Grenze der Steuerfreiheit auf einem halben Cent, liegen beide
      Hälften darauf — und ergaben zusammen einen Cent MEHR als den
      gezahlten Zuschlag. Mit der alten Rundung ging es meist auf, weil sie
      die eine Hälfte zufällig auf- und die andere abrundete. Jetzt wird der
      steuerfreie Teil einmal gerundet und der Rest abgezogen; die Summe
      „steuerfrei" ist die Summe der drei Zeilen, die dastehen
  - **Was sich für das Lohnbüro ändert:** einzelne Beträge um einen Cent,
    und nur in diesen Fällen. Die Datei eines früheren Monats, heute noch
    einmal erzeugt, und eine Aufrollung rechnen mit der neuen Rundung — an
    einem halben Cent kann dort ein Cent Differenz zum damaligen Stand
    stehen, ohne dass sich an den Zeiten etwas geändert hat. Steht mit zwei
    Fragen an den Steuerberater in `DEINE-LISTE.md`
  - **Nachweis:** 2509 Modultests, davon 32 neue: `runden.test.ts` zählt alle 10 000 halben Cents unter 100 € durch und rechnet 42 000 Produkte in ganzen Zahlen gegen; `zuschlagssumme.test.ts` (Zuordnung der Regeln, Summe der gerundeten Zeilen, Wächter für Seite und Rechenwege); vier Eigenschaften der Aufteilung steuerfrei/pflichtig über jeden Grundlohn mal jede Viertelstunde; zwei zum Rauschen einer Summe · `v-lohnuebergabe` am laufenden Programm 52/52 (vorher 41) mit eigenem Haus: ein halber Cent aus drei Tagen in verdrehter Reihenfolge (8,475 → 8,48 €), einer, den die alte Zeile abrundete (1,275 → 1,28 €), zwei Zuschlagsarten (2,58 + 5,33 = 7,91 €, nicht 7,92 €) — je in der Datei und in der Antwort der Übersicht · Gesamtlauf 3391/3391 in 76 Prüfungen, frische Datenbank, Produktionsmodus; zwölf Browser-Prüfungen gegen denselben Bau grün · 38 Gegenproben, alle gefunden (27 in den Modultests, 10 am laufenden Programm, eine aus §328 wiederholt) · GitHub für `b6bb109`: beide Läufe 3391/3391, 2509 Modultests · live: Stand `b6bb109`
  - **Vier eigene Fehler in diesem Schritt:**
    1. **Ein falsches Beispiel.** Ich hatte als Beleg geschrieben, 2,675 €
       würden von der alten Zeile abgerundet. Sie werden es nicht — der
       Rechner legt gerade diese Zahl günstig ab. Aufgefallen ist es, als der
       Test alle 10 000 halben Cents durchzählte, statt meinem Beispiel zu
       glauben. Dort stehen jetzt gezählte Zahlen (572 von 10 000; 1,005,
       1,015, 0,145 und 1,275 gehören dazu)
    2. **Ein Test, der nur aus Zufall bestand.** „Frei und pflichtig ergeben
       den gezahlten Betrag" hing an EINEM Beispiel und ging dort mit der
       alten Rundung auf. Mit der richtigen Rundung fiel er um — und zeigte
       den zweiten Fehler oben. Er läuft jetzt über jeden Grundlohn mal jede
       Viertelstunde, gegen die Rechnung in ganzen Zahlen
    3. **Eine Prüfung, die an den Daten des Tages hing.** `v-lohnuebergabe`
       sah den halben Cent nur an Tagen, an denen die Beispieldaten ihn
       zufällig ergaben (sie wandern mit dem Kalender). Sie legt jetzt ein
       eigenes Haus mit eigenem Regelwerk und drei eigenen Beschäftigten an;
       jede Zahl steht von Hand vorgerechnet im Kopf der Prüfung
    4. **Ein Satz, der mehr behauptete, als gebaut war.** Im Kopf von
       `runden.ts` stand „für jeden Betrag, der auf einer Abrechnung steht".
       Geschrieben, bevor ich nachgesehen hatte, wie die Abrechnung selbst
       rundet. Nachgemessen: mit der alten Zeile (§332). Der Satz nennt jetzt,
       wer die Funktion benutzt und wer noch nicht
  - **Beim Nachsehen gefunden — behoben im Nachzug (der nächste Eintrag):**
    Die Seite der Zuschlagsübersicht hielt „die letzte Anfrage gewinnt" nicht
    ein und ließ nach einer gescheiterten Anfrage die Zeilen des vorigen
    Monats stehen
  - **Nicht geprüft:** ~~die Zahl im Browser selbst~~ (nachgeholt im
    Nachzug); ein Mensch, der an zwei
    Standorten arbeitet (das Haus der Prüfung hat eigene Beschäftigte an
    EINEM Standort — siehe §331); eine Aufrollung über den Wechsel der
    Rundung hinweg (oben beschrieben, nicht nachgestellt); die beiden Fragen
    an den Steuerberater: Der steuerfreie Höchstbetrag wird kaufmännisch
    gerundet (kann einen halben Cent über der rechnerischen Grenze liegen),
    und er wird aus Stunden gebildet, die auf zwei Stellen gerundet sind
    (von 1,28 € Nachtzuschlag zu genau 25 % werden 0,02 € versteuert)
- [x] ~~**Die Zuschlagsübersicht im Browser**~~ ✅ §329 (Nachzug) — §329
      hatte „der Bildschirm nennt denselben Cent" an der Schnittstelle und am
      Quelltext belegt. Jetzt liest eine Prüfung die Zahl im Browser. Beim
      ersten Öffnen standen drei Fehler der Seite da, alle älter als §329 —
      behoben:
  - **Die letzte Anfrage gewinnt.** Wer zweimal schnell den Monat wechselte,
    bekam zwei Antworten, und die Tabelle zeigte die, die zuletzt ankam: die
    Zeilen des einen Monats unter der Überschrift des anderen. Der Knopf
    „Übersicht" schrieb sie so in eine Datei, die den Namen des anderen
    Monats trug
  - **Zum neuen Monat gehört nichts vom alten.** Die Zeilen — und mit ihnen
    die Knöpfe für beide Dateien — und die Hinweise zur Übergabe blieben
    stehen, bis die Antwort kam. Jetzt steht bis dahin nichts da
  - **Ein Fehler sieht aus wie ein Fehler.** Ohne Netz blieben die Zeilen des
    vorigen Monats stehen; bei einem Fehler des Servers hieß es „für diesen
    Monat gibt es keine Zeiterfassungsdaten". Jetzt stehen der Grund da und
    ein zweiter Versuch. Und kommt die Prüfung, ob der Übergabe ans Lohnbüro
    etwas fehlt, nicht zustande, sagt die Seite das — vorher hieß „nicht
    erreichbar" dasselbe wie „nichts zu bemängeln"
  - **Die Fußzeile.** Unter einer Spalte stand die gerundete Summe der
    UNGERUNDETEN Beträge, darüber stehen gerundete Zellen: 8,48 + 1,28 + 1,28
    + 2,58 + 2,83 € standen über 16,43 €. Jetzt 16,45 € — die Summe dessen,
    was darüber steht
  - **Dieselbe feste Reihenfolge wie in der Abrechnung** beim Lesen der
    Zeiten; die Übersicht sortierte nur nach dem Datum
  - **Was bleibt, wie es ist — und warum:** Hat EIN Mensch zwei Regeln
    derselben Art (zweimal 2,825 €), stehen in seinen Zellen 2,83 € und
    2,83 €, und seine Summe ist 5,65 € — je Zuschlagsart gerundet, wie in der
    Abrechnung und in der Datei für das Lohnbüro. Die Spaltensummen ergeben
    dann einen Cent mehr als die Gesamtsumme rechts. Die Zellen sind je
    Regel, die Abrechnung kennt nur die Art; die Prüfung hält den Fall mit
    Zahlen fest, damit ihn niemand „repariert", indem er die Summe aus den
    Zellen bildet
  - **Gesehen und NICHT geändert — eine Frage an dich** (`DEINE-LISTE.md`,
    „Darf die Standortleitung Löhne sehen?"): Die Seite blendet die Beträge
    für die Standortleitung aus („Nur Unternehmensebene"); die Antwort des
    Servers enthält sie trotzdem, und aus Betrag, Minuten und Prozentsatz
    lässt sich der Stundenlohn jedes Menschen zurückrechnen (gemessen im
    Beispielbetrieb: acht von acht). Ich hielt das zuerst für ein Leck und
    wollte es schließen — und habe dann nachgesehen, was diese Rolle sonst
    darf: Sie liest und ändert die Lohn-Stammdaten ihres Hauses und sieht
    dessen Abrechnungen. Das Programm gibt also zwei Antworten auf dieselbe
    Frage. Welche gilt, entscheide nicht ich; geschlossen ist nichts
  - **Nachweis:** 2510 Modultests (einer neu: die Übersicht liest in derselben festen Reihenfolge wie die Abrechnung) · die neue Browser-Prüfung `browser/zuschlagsuebersicht.mjs` 34/34 gegen den fertigen Bau, mit eigenem Betrieb: Tabelle, Fußzeile und die Datei „Übersicht" nennen 8,48 · 1,28 · 1,28 · 7,91 · 5,65 €, unter den Spalten 16,45 · 5,33 · 2,83 €, gesamt 24,60 € — und die alte Rechnung der Seite ergäbe an denselben Daten 7,92, 16,43 und 24,59 € (als Gegenprobe im Lauf); die zurückgehaltene ANTWORT; ohne Netz in beiden Fällen; die Bildschirmfotos angesehen · Gesamtlauf 3391/3391 in 76 Prüfungen, frische Datenbank, Produktionsmodus; dreizehn Browser-Prüfungen gegen denselben Bau grün · 23 Gegenproben, auf dem endgültigen Stand alle gefunden (22 am Browser, eine am Modultest) · GitHub für `e7f6832`: beide Läufe 3391/3391, 2510 Modultests · live: Stand `e7f6832`
  - **Vier eigene Fehler:**
    1. **„Auf dem Bildschirm" behauptet, ohne die Seite zu öffnen.** §329
       stützte sich auf die Schnittstelle und einen Wächter am Quelltext. Der
       sagt, dass eine Zeile dasteht — nicht, was die Seite daraus macht,
       wenn zwei Antworten in der falschen Reihenfolge kommen. Die drei
       Fehler oben konnte keiner dieser Belege sehen
    2. **Ein Fall, der eine Gegenprobe nichts gefragt hätte.** In meinem
       ersten Aufbau war die Summe der Spalten gleich der Summe der Summen
       (beide 18,95 €) — ob die Gesamtsumme aus den einen oder den anderen
       gebildet wird, hätte niemand gemerkt. Aufgefallen beim Aufschreiben
       der Gegenproben, vor dem Lauf; seither gibt es den Menschen mit zwei
       Regeln einer Art
    3. **Zwei Gegenproben blieben in der ersten Runde unentdeckt.** Der Zweig
       für „die Anfrage selbst scheitert" war ausgebaut, einmal für die
       Zeilen, einmal für die Prüfung der Übergabe — und die Prüfung blieb
       grün. Sie hatte den Fall nie hergestellt: Ohne Netz antwortet im
       Browser der eingebaute Dienst an Stelle des Servers (503 mit dem
       Kennwort `offline`), die Anfrage der Seite scheitert gar nicht. Jetzt
       gibt es ein zweites Fenster, in dem dieser Dienst nicht anläuft
    4. **Seit dem 01.11.2026 stand in der Prüfung `v` der Satz „ausgerechnet
       dieser Rolle sind die Beträge vorbehalten" — und daneben ein Check,
       der nur fragt, OB die Standortleitung eine Antwort bekommt, nicht, was
       darin steht.** Ich hatte die Absicht aufgeschrieben und die Adresse
       nie daraufhin angesehen. Daraus ist die Frage oben geworden
  - **Nicht geprüft:** ein echtes Telefon oder Tablet (gemessen ist die
    Seite in 1280 Punkten Breite; die Tabelle ist breit); eine wirklich
    langsame Leitung — hergestellt ist die REIHENFOLGE der Antworten, nicht
    ihre Dauer; ein Betrieb mit vielen Häusern und Hunderten von Zeilen; ob
    andere Seiten des Lohns dieselben drei Fehler haben (nicht durchgesehen —
    diese Seite ist älter als die Grundsätze aus §318, andere auch)
- [x] ~~**Die Abrechnung geht nicht auf**~~ ✅ §332 — die Beiträge werden
      jetzt so gerechnet, wie die Beitragsverfahrensverordnung es vorschreibt,
      und die Zeilen einer Abrechnung ergeben ihre Summe. Unterwegs fand sich
      im Übergangsbereich ein Fehler, der über Cents hinausgeht
  - **Was war — gemessen an der echten Rechenmaschine, nicht geschätzt:**
    - **Die Zeilen ergaben nicht die Summe.** Jeder Zweig (Renten-, Kranken-,
      Pflege-, Arbeitslosenversicherung) war für sich gerundet ausgewiesen,
      die Summe der Abzüge aber die gerundete Summe der UNGERUNDETEN Zweige,
      und das Netto rechnete mit ihr. Bei 2.000,15 € brutto: 186,01 + 175,01
      + 36,00 + 26,00 = 423,02 € — ausgewiesen 423,03 €, das Netto 1.486,04
      statt 1.486,05 €. Von 57 143 Bruttobeträgen zwischen 1.500 und 5.500 €
      (jeder siebte Cent) in 34,8 %, in 0,3 bis 0,6 % um zwei Cent
    - **Am halben Cent falsch gerundet:** 2.755,00 € × 9,3 % = 256,215 €
      wurden 256,21 statt 256,22 € Rentenbeitrag. Dieselbe Zeile stand in
      dreizehn weiteren Lohn-Modulen und zwei Schnittstellen; in sieben davon
      mit dem Zusatz `+ Number.EPSILON`, der genau das verhindern sollte und
      es oberhalb von rund 2 € nicht tut
    - **Der Zusatzbeitrag der Krankenkasse in EINEM Satz mit dem allgemeinen
      Beitrag.** Er ist gesondert zu berechnen, für sich zu runden und im
      Beitragsnachweis gesondert auszuweisen: 2.345,67 € ergeben 171,23 +
      34,01 = 205,24 €, das Programm rechnete 205,25 €. Ebenso der Zuschlag
      für Kinderlose (56,29 statt 56,30 €)
    - **Im Übergangsbereich trug der Arbeitgeber den Abschlag des
      Arbeitnehmers — und sparte dessen Zuschlag.** Sein Anteil ist
      „Gesamtbeitrag minus Arbeitnehmeranteil", gemeint ist der RECHNERISCHE
      Anteil vor Abschlag und Zuschlag; das Programm zog den schon
      veränderten ab. Bei 950 € Entgelt und drei Kindern: 22,22 € statt
      19,74 € Pflegebeitrag des Arbeitgebers im Monat. Der Zuschlag für
      Kinderlose wurde von der kleinen Einnahme des Arbeitnehmers gerechnet
      statt von der beitragspflichtigen: bei 604 € 0,01 € statt 2,40 € — der
      Kasse fehlte der Zuschlag fast ganz. Und der Gesamtbeitrag jedes
      Zweigs wurde mit dem vollen Satz einmal gerundet statt mit dem halben
      und dann verdoppelt
    - **Die Kirchenlohnsteuer gerundet statt abgeschnitten** — bei 706 von
      1 460 durchgerechneten Abrechnungen mit Kirchensteuer ein Cent zu viel
    - **Eine Einmalzahlung für sich verbeitragt und gerundet**, der laufende
      Lohn für sich, beides addiert: 3.000,11 € Gehalt und 1.000,16 € Prämie
      ergaben 372,02 € Rentenbeitrag, 9,3 % von 4.000,27 € sind 372,03 €. Und
      wer nur über seine Kinderfreibeträge als Elternteil erkennbar war,
      zahlte auf die Einmalzahlung den Zuschlag für Kinderlose, auf den
      laufenden Lohn nicht
    - **Das Brutto eines Stundenlöhners ging ungerundet in die Beiträge**
      (13,90 € × 151,67 Stunden = 2.108,213 €)
  - **Die Regeln und woher sie stammen** (alle am 09.12.2026 gelesen):
    Beitragsverfahrensverordnung §1 Abs. 2 — „Die Rechengänge werden ohne
    Rundung der einzelnen Zwischenergebnisse durchgeführt", das Ergebnis auf
    zwei Dezimalstellen, kaufmännisch; §2 Abs. 1 — der HALBE Beitragssatz auf
    das Entgelt, das GERUNDETE Ergebnis verdoppelt; tragen beide nicht je die
    Hälfte, die Summe der getrennt berechneten gerundeten Anteile; §2 Abs. 2
    — der Übergangsbereich (gesetze-im-internet.de). Die Grundsätzlichen
    Hinweise des GKV-Spitzenverbands vom 28.03.2024, Abschnitt 3.3, mit dem
    amtlichen Beispiel zum Abschlag im Übergangsbereich. Barmer
    (Sozialversicherungslexikon „Beitragsberechnung" und „Zusatzbeitragssatz")
    und Haufe zum gesondert zu berechnenden Zusatzbeitrag, mit Beispielen.
    Für die Kirchenlohnsteuer §9 Abs. 2 der bayerischen Ausführungsverordnung
    („bleiben Bruchteile von Cent unberücksichtigt")
  - **Was jetzt gilt:** Ein Rechenkern (`src/lib/beitragsrechnung.ts`), reine
    Rechnung, für den Regelfall, die Einmalzahlung und den Übergangsbereich.
    Jeder Teil des Bruttos ist ein Betrag in Cent, bevor darauf gerechnet
    wird; je Zweig EINE Rechnung nach §2 der Verordnung; die Summe der Abzüge
    ist die Summe der Zeilen; das Netto ist das Brutto minus dem, was
    dasteht; nichts wird später noch einmal gerundet. Alles Geld im Lohn geht
    durch die eine Rundung aus §329 (`runden.ts`); ein Wächter hält fest,
    dass unter `src/lib` und `src/app/api/payroll` keine zweite steht —
    erlaubt bleiben fünf Stellen, die Stunden runden, jede mit ihrem Grund
  - **Für das Lohnbüro:** steht mit vier Fragen in `DEINE-LISTE.md`. Eine
    Aufrollung alter Monate zeigt jetzt Differenzen, die nichts mit
    geänderten Zeiten zu tun haben — Cents im Regelfall, im Übergangsbereich
    mit Zuschlag oder Abschlag die Beträge oben
  - **Nachweis:** 2555 Modultests, davon 45 neue: `beitragsrechnung.test.ts` (15 — der Rechenkern an den veröffentlichten Beispielen von Barmer, Haufe und GKV-Spitzenverband, jede alte Rechnung als Zahl daneben, 133 334 Entgelte gegen die Rechnung in ganzen Zahlen) und `abrechnung-geht-auf.test.ts` (30 — für 3 × 57 143 Bruttobeträge ergeben die Zeilen die Summe und das Netto das Brutto minus dem, was dasteht; die Beispiele durch die ganze Abrechnung; Einmalzahlung, Kirchenlohnsteuer, Sachsen, Minijob; der Wächter gegen eine zweite Geldrundung) · die neue Prüfung `d25-abrechnung-geht-auf` am laufenden Programm 25/25, durch die ganze Kette (Stammdaten → Abrechnung → gespeicherter Eintrag), auf den Cent · Gesamtlauf 3416/3416 in 77 Prüfungen, frische Datenbank, Produktionsmodus; dreizehn Browser-Prüfungen gegen denselben Bau grün · 50 Gegenproben, auf dem endgültigen Stand alle gefunden (36 in den Modultests, 14 am laufenden Programm) · GitHub für `a176e15`: beide Läufe 3416/3416, 2555 Modultests · live: Stand `a176e15` · **berichtigt im Nachtrag:** in der Zeile „Nachweisstand" standen 2554 Modultests — verzählt; es sind 2555, hier wie auf GitHub, und der Bau, an dem geprüft wurde, ist Datei für Datei der Stand von `a176e15`
  - **Sieben eigene Fehler:**
    1. **Neunzehn Lohn-Prüfungen liefen vor und nach dem Umbau unverändert
       grün.** Sie rechnen mit glatten Gehältern und vergleichen mit zwei
       Cent Toleranz — beides von mir. Eine Prüfung, die einen Cent nicht
       sieht, prüft keine Abrechnung
    2. **Die Tests des Übergangsbereichs prüften Eigenschaften, keine
       Beträge** („der Arbeitgeber trägt an der Untergrenze alles", „es
       steigt durchgehend an"). Die stimmen auch, wenn der Arbeitgeber den
       Abschlag mitzahlt. Seit §121 stand der Fehler da; ein einziges
       veröffentlichtes Beispiel hätte ihn gezeigt
    3. **Drei Beispiele aus dem Kopf, drei falsch.** In den neuen Tests
       standen 8,475 € und 1.666,665 € als Fälle, die die alte Zeile
       abrundet — sie rundet beide richtig. Dasselbe war in §329 mit 2,675 €
       passiert. Die Beispiele sind jetzt vom Rechner gesucht
    4. **Der neue Wächter schlug auf meine eigenen Kommentare an** — in jedem
       umgestellten Modul steht die alte Zeile als das, was vorher da war. Er
       sieht jetzt nur den Code an und hat eine Gegenprobe dafür
    5. **Die Fallunterscheidung der Pflegeversicherung stand dreimal da und
       nicht dreimal gleich** (laufend, Einmalzahlung, Übergangsbereich).
       Jetzt eine Stelle (`pflegesaetze`)
    6. **Eine Gegenprobe blieb in der ersten Runde unentdeckt.** Die Rente im
       Übergangsbereich für beide Seiten aus der kleinen Einnahme gerechnet —
       und kein Modultest merkte es: Die neuen Tests hielten für diesen Fall
       die Beträge des Arbeitnehmers fest und beim Arbeitgeber nur die
       Kranken- und Pflegeversicherung. Jetzt stehen alle vier Zweige für
       beide Seiten da, von Hand nachgerechnet
    7. **Die Nummer der neuen Prüfung gab es schon.** Ich hatte sie `d24`
       genannt, weil ich nur nach `.mjs` gesehen hatte; `d24-entgeltfortzahlung`
       ist eine `.mts`. Aufgefallen in der Liste des Gesamtlaufs; umbenannt in
       `d25` und der Lauf wiederholt
  - **Nicht geprüft:** Sachsen im Übergangsbereich — gerechnet wie vorher,
    an keiner Quelle gefunden; die Kirchenlohnsteuer außerhalb Bayerns am
    Gesetz (das Abschneiden ist dort die durchweg beschriebene Praxis, nicht
    nachgelesen); eine Einmalzahlung im Minijob und im Übergangsbereich
    (wird wie vorher für sich und nach den Regeln des Regelfalls
    verbeitragt); die Höchstgrenze für den Zuschuss zur privaten
    Krankenversicherung (ein Satz, wie vorher); die Lohnsteuer selbst (sie
    kommt aus dem amtlichen Ablaufplan und ist hier nicht angefasst); ein
    Abgleich mit dem Lohnprogramm eines Steuerberaters — alle Beispiele
    stammen aus veröffentlichten Quellen, keines aus einer echten
    Abrechnung; der Beleg als PDF (er druckt die gespeicherten Beträge;
    nachgerechnet ist der gespeicherte Eintrag, nicht das Blatt)
  - **Bekannt und NICHT nachgezogen:** 60 Vergleiche mit Toleranz in den
    älteren Lohn-Prüfungen (`d-lohn` bis `d24`, `v`) und 90 `toBeCloseTo` in
    den älteren Lohn-Modultests. Die neuen Prüfungen vergleichen auf den
    Cent; die alten sehen einen Cent weiterhin nicht
  - **Für später:** Der Rechenkern liefert den Zusatzbeitrag als eigene
    Zahl, die Abrechnung reicht ihn noch nicht durch — der Beitragsnachweis
    (Fahrplan Teil 3) braucht ihn. Und für das Lohnjahr 2027 stehen
    Änderungen an, die bei TK und Haufe beschrieben und nicht am Gesetz
    geprüft sind: Zuschlag für Kinderlose 0,9 %, neue Formeln für den
    Übergangsbereich, Geringfügigkeitsgrenze 633 €
- [x] **Die Jahresgrenze einer Einmalzahlung** (§334, 09.12.2026) —
      gemessen beim Abschluss von §332, älter als dieser Schritt (seit §120).
      Eine Einmalzahlung ist beitragspflichtig, „soweit das bisher gezahlte
      beitragspflichtige Arbeitsentgelt die anteilige
      Beitragsbemessungsgrenze nicht erreicht" (§23a Abs. 3 SGB IV). Drei
      Dinge stecken in dem Satz, und in jedem lag das Programm daneben
  - **Was gemessen wurde (1) — bisher beitragspflichtig:** Das Programm
    zählte das ganze Entgelt, auch den Teil über der Monatsgrenze, und eine
    Zahl für beide Grenzen. Elf Monate zu 5.000 €, im Dezember 7.000 € Gehalt
    und 8.500 € Prämie: beitragspflichtig waren bis dahin 55.000 € +
    5.812,50 €, es bleibt Raum für 8.937,50 € — die Prämie ist ganz
    beitragspflichtig, 1.252,34 € Krankenbeitrag je Seite. Das Programm
    rechnete mit 7.000 € für den Dezember, ließ 750 € der Prämie frei und kam
    auf 1.186,72 € — 65,62 € zu wenig je Seite, dazu 13,50 € Pflege —, und es
    meldete dabei, die Prämie liege über der Jahresgrenze. Derselbe Fehler
    bei FRÜHEREN Einmalzahlungen: Sie zählten mit ihrem ganzen Betrag statt
    mit ihrem beitragspflichtigen Teil. Im Beispiel von Haufe (5.075 € im
    Monat, Urlaubsgeld im Mai nur zu 3.687,50 € beitragspflichtig, im August
    900 € Mehrarbeit über der Grenze, 5.000 € Weihnachtsgeld im Dezember)
    sind 4.425 € des Weihnachtsgelds beitragspflichtig — das Programm kam auf
    2.875 €
  - **(2) — die anteilige Grenze:** Sie wird aus den SV-Tagen gebildet, an
    denen eine versicherungspflichtige Beschäftigung bestand (Jahresgrenze ×
    Tage ÷ 360). Das Programm zählte volle Monate ab dem Eintrittsmonat.
    Eintritt am 16. März, 6.500 € im Monat, 6.500 € Weihnachtsgeld: 285 Tage,
    Grenze der Krankenversicherung 55.218,75 €, ausgeschöpft — auf das
    Weihnachtsgeld fällt kein Krankenbeitrag an. Das Programm bildete
    58.125 € (zehn volle Monate), ließ 2.906,25 € beitragspflichtig und zog
    254,30 € Krankenbeitrag je Seite ab, die nicht geschuldet sind. Dazu ein
    Widerspruch im Programm selbst: Wer im März ging und im September
    wiederkam, bekam die Grenze erst ab September, das Entgelt aber ab Januar
    gezählt — vom Weihnachtsgeld blieb dann zu viel frei
  - **(3) — je Zweig getrennt:** Besteht die Versicherungspflicht in den
    Zweigen für unterschiedliche Zeiträume, wird die Grenze für jeden Zweig
    getrennt gebildet. Das Programm kannte eine Zeit für alle. Januar bis
    Juni privat versichert, ab Juli gesetzlich (Teilzeit, 4.000 €), im
    Dezember 15.000 € Prämie: Für die Krankenversicherung zählen 180 Tage,
    Grenze 34.875 €, beitragspflichtig sind 10.875 € — das Programm kam auf
    7.350 €
  - **Die Quellen:** §23a Abs. 3 SGB IV. Techniker Krankenkasse,
    Beratungsblatt „Beiträge aus Einmalzahlungen" (Stand 06/2026): die
    Rechenweise in Tagen (Abschnitt 5), der Satz „getrennt für jeden Zweig",
    und Beispiel 5 — ein Jahr mit einem Teilmonat (16 SV-Tage im März) und
    zwei Einmalzahlungen, mit Grenze, beitragspflichtigem Entgelt und
    Unterschiedsbetrag für April und November und dem Entgelt der
    Jahresmeldung. Haufe („Sozialversicherungsbeiträge aus Weihnachtsgeld
    berechnen", 25.11.2026; „Praxis-Beispiele: Einmalzahlungen", 9) und
    lohn-info.de („Einmalige Zuwendungen", 2026). **Was davon MEINE Rechnung
    ist:** die Dezember-Zeile im Beispiel 9 von Haufe (sie steht hinter einer
    Bezahlschranke; Urlaubsgeld und August stehen gedruckt da), der Wechsel
    von privat zu gesetzlich (die TK nennt den Satz und rechnet kein Beispiel
    vor), der Eintritt mitten im Monat mit einem Entgelt über der Grenze, der
    Wiedereintritt
  - **Was jetzt gilt:** Jede Abrechnung speichert, was in ihrem Monat
    beitragspflichtig war — je Grenze: das laufende Entgelt bis zur Grenze des
    Monats plus der beitragspflichtige Teil einer Einmalzahlung (zwei neue
    Spalten, Migration `20261209120000_lohn_beitragspflichtig`; für einen
    privat versicherten Monat steht zur Krankenversicherung null). Die nächste
    Einmalzahlung des Jahres zählt diese Angaben zusammen und bildet ihre
    Grenze aus den gespeicherten SV-Tagen aller Abrechnungen des Jahres —
    auch derer aus einer früheren Beschäftigung beim selben Betrieb; privat
    versicherte Monate zählen für die Krankenversicherung nicht
    (`bisherJeGrenze`, `jahresgrenzeNachTagen`, `zaehltZurKrankenversicherung`
    in `src/lib/einmalbezug.ts`). Der Rechenkern meldet die Grenze, den Raum
    und den beitragspflichtigen Teil je Zweig (`einmalzahlungJahresgrenze`),
    und bleibt ein Teil frei, stehen diese Zahlen im Hinweis: „Kranken- und
    Pflegeversicherung: Jahresgrenze 55.218,75 € (285 SV-Tage), davon bisher
    beitragspflichtig 55.218,75 € — beitragspflichtig sind 0,00 € von
    6.500,00 €."
  - **Was das Programm NICHT weiß, und wie es damit umgeht:**
    *Ältere Abrechnungen* tragen die Angabe nicht. Für sie wird ein Ersatz
    gerechnet: das laufende Entgelt an der Grenze des Monats gekappt (sicher
    richtig), eine Einmalzahlung GANZ gezählt, abzüglich dessen, was davon
    beitragsfrei war. War sie nur zum Teil beitragspflichtig, ist das zu viel
    gezählt. *Monate ohne Abrechnung* — ein Betrieb, der im Lauf des Jahres
    zu diesem Programm wechselt — werden mit 30 Tagen und ohne Entgelt
    gezählt: Das ist die Annahme, die zu MEHR Beitrag führt; zu viel
    Abgeführtes lässt sich erstatten, zu wenig Abgeführtes trägt nach drei
    Monaten der Betrieb allein (§28g SGB IV). Eine Zahl für diese Monate wird
    nicht erfunden. Beides MELDET der Rechenkern, mit den Monaten — aber nur,
    wo es an der heutigen Zahl etwas ändern kann: den Ersatz, wenn die
    heutige Einmalzahlung nicht ohnehin ganz beitragspflichtig ist; die
    fehlenden Monate, wenn der Raum auch dann nicht reichte, wenn jeder von
    ihnen seine Grenze ganz verbraucht hätte. An den Zahlen für solche Jahre
    hat sich nichts geändert — neu ist, dass es gemeldet wird. Richtig wird es
    mit Vortragswerten (§336). **Gemeldet heißt bisher: in der Antwort der
    Schnittstelle.** Die Abrechnungsseite zeigt die Hinweise je Person nicht
    an — keinen, auch keinen der älteren (§338)
  - **Drei Dinge, die beim Nachlesen dazukamen und mit behoben sind:**
    Die Aufrollung bekam den Eintrittsmonat nie genannt und zählte die
    Jahresgrenze deshalb immer ab Januar — für jemanden, der im Juni anfing,
    eine andere als die Abrechnung selbst; der Eintrittsmonat kommt jetzt aus
    dem Eintrittsdatum. Der zweite Weg, eine Abrechnung zu speichern (eine
    einzelne von Hand neu rechnen), schreibt die beiden Angaben mit. Und der
    Hinweis „teilweise beitragsfrei" stand auch bei privat Versicherten da,
    wenn nur unter der Grenze der Krankenversicherung kein Raum war — die sie
    nicht betrifft
  - **Für das Lohnbüro:** steht mit drei Fragen in `DEINE-LISTE.md`. Wer
    einen Monat mit Einmalzahlung aufrollt, bekommt jetzt den Unterschied
    zwischen alter und neuer Rechnung als Abweichung genannt
  - **Nachweis:** 2608 Modultests, davon 53 neue:
    `einmalzahlung-jahresgrenze.test.ts` (51 — die Beispiele von TK, Haufe und
    lohn-info; das Jahr aus dem Beispiel der TK Monat für Monat durch den
    Rechenkern, mit Grenze, Unterschiedsbetrag und dem Entgelt der
    Jahresmeldung auf den Cent; jede alte Rechnung als Zahl daneben) und zwei
    zur Kennung der Funde · die neue Prüfung `d26-einmalzahlung-jahresgrenze`
    am laufenden Programm 33/33, durch die ganze Kette (Stammdaten →
    Vormonate in der Datenbank → Abrechnung → gespeicherter Eintrag →
    Aufrollung), auf den Cent · Gesamtlauf 3449/3449 in 78
    Prüfungen, frische Datenbank, Produktionsmodus; dreizehn
    Browser-Prüfungen gegen denselben Bau grün · 83 Gegenproben
    (57 in den Modultests, 5 an der Kennung,
    21 am laufenden Programm): im Lauf alle gefunden; sechs Lücken in den eigenen Prüfungen waren beim Entwerfen der Gegenproben aufgefallen und vorher geschlossen (fünf in den Modultests, eine am laufenden Programm) · GitHub für `41d1edc`:
    beide Läufe 3449/3449, 2608 Modultests · live: Stand `41d1edc`
  - **Geprüft wird die ungekappte Zahl.** Der beitragspflichtige Teil ist
    „die Einmalzahlung, höchstens der Raum" — an ihm allein sieht man nicht,
    ob die Grenze stimmt: Im Beispiel der TK ist das Urlaubsgeld in jeder
    Rechnung ganz beitragspflichtig. Die Tests vergleichen deshalb die Grenze
    und den Unterschiedsbetrag selbst (8.170,83 € statt 10.883,33 €)
  - **Eigene Fehler in diesem Schritt:**
    1. **Die erste Fassung hätte einen Fall schlechter gemacht, als er war.**
       Sie speicherte für einen privat versicherten Monat zur
       Krankenversicherung null — richtig —, ließ die Jahresgrenze aber weiter
       alle Monate zählen. Wer im Lauf des Jahres versicherungspflichtig
       wird, hätte die Grenze des ganzen Jahres bekommen und nichts davon
       verbraucht: mehr zu viel Beitrag als vorher zu wenig. Aufgefallen
       beim Gegenlesen der eigenen Änderung gegen den ganzen Rechenkern,
       bevor die Gegenproben liefen; daraus sind die Teile (2) und (3)
       entstanden. Hätte ich den Satz des Gesetzes zuerst ganz gelesen statt
       den Fund, mit dem der Schritt begann, wäre es ein Entwurf gewesen und
       kein Umbau
    2. **„Das Programm sagt es" geschrieben, bevor ich nachgesehen hatte,
       wo.** Die Hinweise stehen in der Antwort der Schnittstelle. Die Seite
       zeigt sie nicht — keinen der Hinweise je Person, seit es sie gibt
       (§338). Die Prüfung `d26` liest die Antwort der Schnittstelle und war
       grün. Geprüft war, dass etwas gemeldet wird, nicht, dass es jemand
       lesen kann
    3. **Der zweite Speicherweg war vergessen.** Eine einzelne Abrechnung von
       Hand neu rechnen schreibt dieselbe Zeile wie die Vorbereitung des
       Monats — ohne die neuen Angaben. Die der alten Rechnung wären neben
       dem neuen Brutto stehen geblieben. Gefunden, als ich alle Stellen
       suchte, die eine Abrechnung schreiben; das gehört VOR eine neue
       Spalte, nicht danach
    4. **Ein Hinweis, der immer dasteht.** Die erste Fassung meldete den
       Ersatz bei jeder Einmalzahlung, sobald im Jahr eine ältere
       Abrechnung mit Einmalzahlung lag — auch wenn die heutige ohnehin ganz
       beitragspflichtig war und nichts fehlen konnte
    5. **Sechs Lücken in den eigenen Prüfungen fielen erst beim Entwerfen der
       Gegenproben auf**, nicht beim Schreiben der Prüfungen: ein negativer
       Raum zur Rente, die Rückgabe bei privat Versicherten ohne Tage, das
       ungekappte Entgelt zur Rente durch den Rechenkern, der LAUFENDE Monat
       als Teilmonat, die gespeicherte Angabe über beiden Grenzen — und am
       laufenden Programm die beitragsfreie Abfindung eines Vormonats. Alle
       vor dem Lauf geschlossen; im Lauf selbst blieb dann keine Gegenprobe
       unentdeckt
    6. **In der Zeile „Nachweisstand" standen nach §332 2554 Modultests** —
       verzählt, es waren 2555. Im Nachtrag zu §332 berichtigt
    7. **Ein eigener Test war seit Monaten in rund einem von 90 Läufen ohne
       Grund rot** (die Kennung eines Fundes, vier Zufallszeichen). Am
       09.12.2026 zum ersten Mal gesehen — mitten in diesem Schritt, mit dem
       er nichts zu tun hat — und behoben. Meine erste Schätzung der
       Häufigkeit (einer von 85) stand schon im Kommentar, bevor ich sie
       nachgestellt hatte (217 von 20.000)
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben, Abschnitt
    „nicht geprüft (§334)"
- [x] **Die Hinweise der Abrechnung stehen da — und der Lohnlauf lässt sich
      in einem leeren Monat starten** (§338, 09.12.2026) — gefunden bei §334,
      als ich nachsah, WO dessen neue Hinweise landen
  - **Was gefunden wurde:** Die Vorbereitung eines Monats gibt je Person
    Hinweise zurück — alles, was der Rechenkern meldet (die Märzklausel
    „bitte mit dem Steuerberater klären", die Mehrfachbeschäftigung, den
    Teilmonat, die Kurzarbeit, eine Einmalzahlung über der Jahresgrenze),
    dazu Hinweise zur betrieblichen Altersvorsorge und zur Abfindung, wer
    NICHT abgerechnet wurde und warum, und was den Betrieb betrifft. Die
    Seite zeigte nach dem Vorbereiten eine kurze Meldung mit der
    Zusammenfassung und, solange sie offen blieb, die Liste „ohne Freigabe"
    (§136). Die Hinweise je Person zeigte sie nie, und die Zusammenfassung
    zählte sie nicht. Im Quelltext stand „sie wird gemeldet" — gemeldet wurde
    an niemanden. Und zwei Dinge gingen nicht einmal in die Antwort: die
    Texte der Pfändung (wie gerechnet wurde, an wen wie viel geht, welcher
    Gläubiger leer ausging — im Quelltext „Klartext für den Beleg und die
    Oberfläche"), und beim Erfassen einer Abfindung las die Maske nur die
    Bestätigung, nicht die Auskunft, die dort „die wichtigste VOR der
    Abrechnung" heißt
  - **Was jetzt gilt:** Ein Hinweis ist eine gespeicherte Zeile (Tabelle
    `PayrollHinweis`, Migration `20261209140000_lohn_hinweise`): zur Person
    oder zum Betrieb, für einen Monat. In der Vorbereitung gibt es EINEN Weg,
    zu einer Person etwas auszusprechen (`sage` — in die Antwort und in die
    Zeilen); jede Liste der Antwort hat ihre gespeicherte Zeile. Ein Lauf
    ERSETZT die Zeilen aller, die er angefasst hat — ein Hinweis, dessen
    Grund behoben ist, verschwindet; die einer freigegebenen Abrechnung
    bleiben stehen wie die Abrechnung selbst. Der zweite Weg, eine Abrechnung
    zu speichern (eine einzelne von Hand), ersetzt die Hinweise dieser Person
    und lässt die zum Betrieb stehen. Die Hinweise zum Betrieb ERSETZT nur
    ein Lauf über den ganzen Betrieb; rechnet ein einzelner Standort, kommen
    seine dazu, und die aus den anderen Häusern bleiben stehen (ein Hinweis
    wie „der Umlagesatz der Kasse X ist nicht hinterlegt" stammt von den
    Menschen, die bei X versichert sind). Die Abrechnungen eines Monats kommen
    mit ihren Hinweisen (`GET /api/payroll`), mit derselben Grenze: Eine
    Standortleitung sieht die Hinweise zu den Menschen ihrer Standorte; die
    zum Betrieb sieht, wer Abrechnungen sehen darf. Die Tabelle steht im
    Löschkonzept, im Katalog und in der Auskunft beim Lohnkonto und teilt
    dessen Frist (`src/lib/lohnhinweise.ts`)
  - **Auf der Seite:** Über der Liste steht ein Kasten, der bleibt — auch
    nach dem Neuladen, für jeden, der die Abrechnungen sehen darf: wer keine
    Abrechnung hat, geordnet nach dem GRUND (nicht freigegeben — mit der
    Erklärung und, für die Standortleitung, dem Weg zum Monatsabschluss;
    Stammdaten unvollständig, mit dem, was fehlt; nicht beschäftigt), was den
    Betrieb betrifft, und wie viele Hinweise an den Abrechnungen stehen. An
    jeder Abrechnung mit Hinweisen steht eine Marke mit ihrer Zahl; ein Klick
    klappt sie auf. Nach einem Lauf stehen seine Hinweise aufgeklappt da,
    beim bloßen Öffnen zugeklappt
  - **Was die Prüfung im Browser fand — und keine an der Schnittstelle
    finden konnte:** In einem Monat ohne Abrechnung gab es den Knopf
    „Abrechnung vorbereiten" nicht. Er stand in der Gruppe, die erst
    erscheint, wenn es schon eine Abrechnung gibt, zwischen „CSV Export" und
    „Belege zustellen". Wer einen neuen Monat begann, sah „Noch keine
    Abrechnungen" und „Erste Abrechnung erstellen" — das legt EINE Abrechnung
    von Hand an; erst danach erschien der Lauf für alle. Jede Prüfung davor
    hatte den Lauf an der Schnittstelle gestartet, und dort gibt es ihn
    immer. Aufgefallen am ersten Bildschirmfoto: Die Prüfung fand den Knopf
    nicht, den sie drücken sollte. Er steht jetzt immer da, vorn, und im
    leeren Monat noch einmal dort, wo sonst die Abrechnungen stehen; der Weg
    von Hand heißt „Einzelne Abrechnung von Hand"
  - **Dazu auf derselben Seite (die Grundsätze aus §318 — sie ist damit die
    erste der älteren Seiten aus §333):** Die letzte Anfrage gewinnt — vorher
    konnten nach schnellem Blättern die Abrechnungen des einen Monats unter
    der Überschrift des anderen stehen, mit dem Knopf „Genehmigen" daneben.
    Und geladen wird der Monat, der DASTEHT: Wer „Abrechnung vorbereiten"
    drückte und während des Laufs weiterblätterte, bekam danach die
    Abrechnungen des alten Monats unter die Überschrift des neuen — es war
    die letzte Anfrage, nur für den falschen Monat (eigener Fehler 10).
    Die Maske der Einmalzahlungen gehört zu IHREM Monat: Vorher blieben
    Auskunft und Bestätigung der letzten Eingabe beim Blättern stehen, und
    wer „Erfassen" drückte und blätterte, bevor die Antwort da war, bekam
    die Liste des alten Monats in die Maske des neuen — mit dem Löschknopf
    daneben (eigener Fehler 11). Die Meldung nach dem Lauf und nach dem
    Zustellen der Belege beginnt mit ihrem Monat („November 2026: 2
    Abrechnungen berechnet …") — wer inzwischen weitergeblättert hat, liest
    sie sonst, als gelte sie dem Monat, der dasteht.
    Während des Ladens steht nichts vom alten Monat da — auch nicht die
    Knöpfe „CSV Export", „SEPA-Datei", „DATEV-Export" und „Belege zustellen",
    die mit den geladenen Abrechnungen etwas TUN. Ein Fehler sieht aus
    wie ein Fehler — vorher hieß es „Noch keine Abrechnungen für diesen
    Monat", und ohne Netz drehte sich das Rad für immer. Statt „0,00 €"
    steht beim Laden und nach einem Fehler ein Strich. Unter der Liste stand
    fest verdrahtet „Berechnungsgrundlage … (Stand 2025)" — jetzt steht dort,
    womit die Abrechnungen dieses Monats gerechnet sind. Der Verweis „Zum
    Monatsabschluss" führte die Geschäftsführung nach `/admin` und damit
    wortlos zurück auf ihre Übersicht; sie bekommt jetzt gesagt, wer
    freigibt. Die Monatsknöpfe haben Namen für Vorlesegeräte
  - **Gemessen, nicht angenommen — die Lesbarkeit:** Auf der ganzen Seite,
    jedes Element mit eigenem Text. Drei Stellen fielen durch und sind
    geändert: der Knopf „Erfassen" (weiß auf der hellen Markenfarbe,
    2,1 : 1), die Spalte der Abzüge (3,8 : 1), die Marke „beitragsfrei"
    (2,5 : 1). Weiße Schrift auf der hellen Markenfarbe steht noch an 20
    Stellen in 11 Dateien — nicht angefasst, weil nicht angesehen (§333)
  - **Nachweis:** 2653 Modultests, davon 45 neue
    (`lohnhinweise.test.ts` — was gespeichert wird, was ein Lauf ersetzt und
    was er stehen lässt, wer was sieht, wie die Seite ordnet; und Wächter am
    Quelltext: kein Hinweis nur in der Antwort, der Lauf-Knopf nicht in der
    Gruppe, die erst mit Abrechnungen erscheint, `load` lädt den Monat, der
    dasteht, die Maske der Einmalzahlungen gehört zu ihrem Monat, die Meldung
    nennt ihren) · die neue Prüfung
    `d27-lohn-hinweise` an der Schnittstelle 30/30 · die neue Prüfung im
    Browser `browser/lohn-hinweise.mjs` 46/46 — ein eigener Betrieb, der
    Lauf aus dem LEEREN Monat gestartet, beide Rollen, die Antwort auf das
    Laden, die auf den Lauf UND die auf das Erfassen einer Einmalzahlung
    aufgehalten, die Bildschirmfotos angesehen ·
    Gesamtlauf 3479/3479 in 79 Prüfungen, frische
    Datenbank, Produktionsmodus; vierzehn Browser-Prüfungen gegen denselben
    Bau grün · 98 Gegenproben (45 an Modultests und Wächtern,
    20 an der Schnittstelle, 33 im Browser):
    im letzten Lauf alle gefunden; davor blieben drei unentdeckt (eine an
    der Schnittstelle, zwei im Browser) — jede zeigte eine Lücke, in einer
    Prüfung oder im Programm, und jede ist geschlossen (eigene Fehler 3
    und 9 im Eintrag); zwei Fehler der Seite fand KEINE Prüfung und keine
    Gegenprobe, sondern das Durchlesen vor dem Einchecken (eigene Fehler
    10 und 11) · GitHub und live: Zeile „Nachweisstand" oben
  - **Eigene Fehler in diesem Schritt:**
    1. **Jeder Lauf ersetzte die Hinweise zum Betrieb — auch der eines
       einzelnen Standorts.** Der Lauf eines Hauses hätte entfernt, was aus
       den anderen stammte. Ein Entwurfsfehler, aufgefallen erst beim
       Schreiben dieser Dokumentation — nachdem die erste Runde Gegenproben
       schon gelaufen war. Seither drei Weisen (ersetzen, ergänzen, lassen);
       die Runden an den Modultests und an der Schnittstelle sind wiederholt
    2. **Die Prüfung im Browser wartete eine feste Zeit statt auf das Ende
       des Ladens.** Auf dem warmen Server grün; in der Runde der
       Gegenproben, wo der Server nach jeder Veränderung neu übersetzt, war
       schon der UNVERÄNDERTE Lauf rot, und die Runde brach ab, bevor sie
       begann. Die Seite sagt jetzt, dass sie lädt (`data-lohn="laedt"`), und
       die Prüfung wartet darauf
    3. **Eine Gegenprobe blieb in der ersten Runde unentdeckt:** „ein Lauf
       entfernt die Hinweise ALLER Monate des Jahres". `d27` legte in keinem
       anderen Monat einen Hinweis an — es gab nichts, was hätte verschwinden
       können. Geschlossen: ein Hinweis im November, der nach allen Läufen
       des Dezembers noch dieselbe Zeile sein muss
    4. **„Auf der ganzen Seite gemessen" hieß der Check zur Lesbarkeit** —
       gemessen wurden Knöpfe, Verweise und Absätze, nicht die Zellen der
       Tabelle. Als jedes Element gemessen wurde, fiel die Spalte der Abzüge
       durch
    5. **Drei Dinge, die erst das Bildschirmfoto zeigte, alle an dem, was ich
       gerade gebaut hatte:** Die Erklärung zur Freigabe stand über ALLEN
       Personen ohne Abrechnung, auch über den ausgetretenen (seither nach
       dem Grund geordnet). Im Fehlerzustand standen drei Summen von
       „0,00 €" neben der Meldung, die Datenbank antworte nicht. Und der
       Verweis zum Monatsabschluss war aus dem alten Kasten übernommen, ohne
       nachzusehen, wohin er die Geschäftsführung führt
    6. **Die Prüfung ging als Geschäftsführung nach `/admin/payroll`** — dort
       landet die Unternehmensebene wortlos auf ihrer Übersicht (es steht bei
       §131 im Quelltext). 22 von 27 Checks rot, keiner am Programm
    7. **`unroute` mit einer neuen Funktion statt derselben** — die
       abgefangene Adresse blieb gesperrt, ein Check war rot, an dem das
       Programm nichts falsch gemacht hatte
    8. **Ein Einbauskript brach ab, die Befehle dahinter liefen weiter**, und
       die Ausgabe „34/34" stammte vom alten Stand. In derselben Ausgabe
       aufgefallen; seither hängt, was auf einen Einbau folgt, an dessen
       Erfolg
    9. **Zwei Gegenproben im Browser blieben in der zweiten Runde
       unentdeckt** — „beim Laden bleiben die Abrechnungen des alten Monats
       im Zustand stehen" und „… bleibt der Kasten stehen". Die erste zeigte
       eine Lücke der PRÜFUNG: Tabelle und Kasten sind beim Laden
       ausgeblendet, aber „CSV Export", „SEPA-Datei", „DATEV-Export" und
       „Belege zustellen" hängen nur daran, dass Abrechnungen geladen sind —
       und nach diesen Knöpfen sah die Prüfung nicht. Stünden die
       Abrechnungen des alten Monats noch im Zustand, schriebe „CSV Export"
       sie unter dem Namen des neuen Monats in eine Datei. Die zweite zeigte
       eine doppelte Sicherung im PROGRAMM: Der Kasten war zusätzlich an
       „lädt nicht und kein Fehler" gebunden — das Leeren der Hinweise hätte
       fehlen können, und niemand hätte es gemerkt. Geschlossen: Die Prüfung
       liest die vier Knöpfe (leerer Monat: keiner; nach dem Lauf: vier; beim
       Laden und nach einem Fehler: keiner), die zweite Sicherung ist
       entfernt, zwei Gegenproben für die Knöpfe sind dazugekommen; die Runde
       im Browser ist danach ein drittes Mal ganz gelaufen
    10. **„Die letzte Anfrage gewinnt" stimmte — und reichte nicht.** `load`
       las Jahr und Monat aus der Umgebung des Augenblicks, in dem geklickt
       wurde. Wer „Abrechnung vorbereiten" drückte und während des Laufs
       weiterblätterte, bekam danach die Abrechnungen des ALTEN Monats unter
       die Überschrift des neuen, mit „Genehmigen" daneben und den Hinweisen
       des alten Monats im Kasten. Derselbe Weg nach „Genehmigen", nach einer
       Abrechnung von Hand und nach den drei Masken. Der Fehler stand schon
       vor diesem Schritt in der Seite — aber dieser Schritt hatte behauptet,
       ihn behoben zu haben, und so stand es schon in dieser Datei: alle
       Checks grün, alle 83 Gegenproben gefunden, der Gesamtnachweis lief.
       Gefunden hat ihn KEINE Prüfung, sondern das Durchlesen der eigenen
       Änderung vor dem Einchecken: Die Prüfung im Browser hielt die Antwort
       auf das LADEN auf, nie die auf den LAUF. Den Bau angehalten, den Fall
       nachgestellt (rot: unter „Dezember 2026" die Abrechnungen des
       Novembers), dann geändert — es gibt EIN `load`, und es lädt den Monat,
       der dasteht; aufgeklappt wird nach einem Lauf nur, wenn noch sein
       Monat dasteht. Vier Checks, zwei Wächter und sechs Gegenproben dazu
    11. **Dieselbe Ursache ein zweites Mal — in der Maske daneben, an der
       ich in diesem Schritt gebaut hatte.** Nach Fehler 10 dieselbe Frage
       an die Maske der Einmalzahlungen gestellt (was läuft nach einem
       Warten weiter, und was bleibt stehen?): Die Auskunft zur Abfindung,
       die dieser Schritt dort eingebaut hat, blieb beim Blättern unter dem
       nächsten Monat stehen. Und wer „Erfassen" drückte und blätterte,
       bevor die Antwort da war, bekam die Einmalzahlungen des alten Monats
       in die Liste des neuen gestellt, mit dem Löschknopf daneben. Beides
       nachgestellt (rot), dann geändert: Die Maske gehört zu ihrem Monat
       und fängt mit ihm neu an. Die Runde, die gerade lief, ist dafür
       angehalten worden — der Läufer hat die eingebaute Veränderung beim
       nächsten Start selbst zurückgestellt, wie er soll
    12. **Der Betrag einer Korrektur ohne Tausenderpunkt** — „+1234,56 €
       netto" statt „+1.234,56 €", weil ich `toFixed(2)` schrieb und den
       Punkt gegen ein Komma tauschte. `d27` rechnet mit 12,34 €, und dort
       sieht man es nicht. Jetzt eine eigene Funktion (`mitBetrag`), an
       1.234,50 € und an einer Rückforderung von 2.050 € geprüft. Alle drei
       Runden der Gegenproben sind nach den Fehlern 10 bis 12 noch einmal
       ganz gelaufen
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben, Abschnitt
    „nicht geprüft (§338)"
- [x] **Die Einmalzahlung im Minijob, in der kurzfristigen Beschäftigung und
      im Übergangsbereich — und die Pauschsteuer, die immer gebucht wurde**
      (§335, 09.12.2026) — gelesen bei §334, gemessen, dann behoben
  - **Was gemessen wurde** (Rechenkern, 2026, gesetzlich versichert, ein
    Kind, Zusatzbeitrag 2,9 %): Für diese drei Arten hatte das laufende
    Entgelt seine eigene Rechnung; eine Einmalzahlung lief DANEBEN durch die
    des Regelfalls, und beides wurde addiert.
    **Minijob, 550 € + 300 € Weihnachtsgeld:** dem Arbeitnehmer 83,25 €
    abgezogen statt 30,60 € — **52,65 € zu viel**; mit Befreiung von der
    Rentenpflicht trotzdem 27,90 € Rente auf das Weihnachtsgeld; beim
    Arbeitgeber der halbe Regelbeitrag statt der Pauschalen (Rente 110,40 €
    statt 127,50 €, Kranken 97,75 € statt 110,50 €), dazu 9,30 € Pflege und
    Arbeitslosen, die es im Minijob nicht gibt.
    **Kurzfristig, 1.500 € + 400 € Prämie:** je 84,60 € Beiträge — in einer
    Beschäftigung, die versicherungsfrei ist; der Satz „beitragsfrei in
    allen Zweigen" stand daneben.
    **Übergangsbereich, 1.200 € + 600 €:** die Formel auf 1.200 € und daneben
    der Regelbeitrag auf 600 € — Arbeitnehmer 307,66 € statt 362,45 €,
    Arbeitgeber 404,36 € statt 386,61 €, zusammen 37,04 € zu wenig.
    **Übergangsbereich, 1.500 € + 1.000 € (Monat über 2.000 €):** 483,11 €
    und 543,51 € statt je 528,75 €.
    Kein Test prüfte eine Einmalzahlung in einer dieser Arten: Als der
    Rechenkern geändert wurde, fielen genau drei Tests, und alle drei
    betrafen die Pauschsteuer
  - **Was jetzt gilt:** Im Monat einer Einmalzahlung gibt es EINE Rechnung —
    nach der Art, die gilt, auf laufendes Entgelt und Einmalzahlung zusammen.
    Minijob: die Pauschalen des Arbeitgebers, der Eigenanteil zur Rente (bei
    Befreiung keiner) und die Pauschsteuer aus dem ganzen Betrag.
    Kurzfristig: beitragsfrei, auch die Einmalzahlung. Übergangsbereich: die
    Formel auf beides zusammen; hebt die Einmalzahlung den Monat über
    2.000 €, gelten für diesen Monat die allgemeinen Regeln auf das
    tatsächliche Entgelt, samt Jahresgrenze. Was auf die Einmalzahlung
    entfällt, wird als Unterschied zum Monat ohne sie ausgewiesen
    (`payroll-engine.ts`, `beschaeftigungsart.ts`)
  - **Dabei gefunden — die Pauschsteuer des Minijobs wurde IMMER gebucht:**
    Die Lohn-Stammdaten haben dafür einen Haken („2 % Pauschsteuer"), und der
    ist anfangs nicht gesetzt. Ohne ihn wurde nach den Steuermerkmalen
    besteuert — und trotzdem standen 2 % Pauschsteuer bei den Kosten des
    Arbeitgebers. Gemessen: 550 €, Steuerklasse 6, ohne Haken — 61,91 €
    Lohnsteuer einbehalten UND 11,00 € Pauschsteuer gebucht. Die Folgen
    hingen an diesem Betrag: Der Beleg sagte dem Beschäftigten „dieser
    Verdienst gehört nicht in Ihre Steuererklärung", und der Jahresabschluss
    ließ den Monat aus der Lohnsteuerbescheinigung. Jetzt gilt der Haken:
    Ohne ihn gibt es keine Pauschsteuer, der Beleg behauptet nichts anderes,
    der Lohn wird bescheinigt — und an jeder solchen Abrechnung steht, was
    daraus folgt und wo man es ändert. In der Maske der Stammdaten steht
    unter dem Haken, was mit ihm und was ohne ihn geschieht; wer zum ersten
    Mal „Minijob" wählt, bekommt ihn vorgesetzt (der übliche Fall), wer
    schon ohne gespeichert hat, behält es. **Für bestehende Minijobber ohne
    Haken ändert sich damit die nächste Abrechnung** — die Entscheidung je
    Person steht in `DEINE-LISTE.md`
  - **Was das Programm dazu sagt, statt es zu entscheiden:** Ob eine
    Einmalzahlung aus dem Minijob keinen mehr macht (oder aus dem
    Übergangsbereich hinausführt), hängt daran, ob sie jedes Jahr zu
    erwarten ist — das weiß nur, wer sie zahlt. An der Abrechnung steht die
    Rechnung dazu: „(12 × 600,00 € + 600,00 €) ÷ 12 = 650,00 € — ÜBER der
    Geringfügigkeitsgrenze von 603 €. Dann ist die Beschäftigung von Beginn
    an KEIN Minijob" (das Beispiel 1 der Minijob-Zentrale), und was gilt,
    wenn die Zahlung nicht vorhersehbar war. Im Monat über der Obergrenze
    steht, dass die allgemeinen Regeln gelten — und nicht mehr daneben, der
    Arbeitnehmeranteil sei vermindert. Beträge in diesen Hinweisen stehen
    jetzt in deutscher Schreibweise („1.083,25 €", vorher „1083.25 €")
  - **Die Quellen:** Minijob-Zentrale, „Weihnachtsgeld im Minijob: Was gilt
    für Einmalzahlungen?" (gleiche Abgaben wie für den laufenden Verdienst;
    Beispiele 1 und 2 zum regelmäßigen Verdienst) · Gemeinsames Rundschreiben
    von GKV-Spitzenverband, Deutscher Rentenversicherung Bund und
    Bundesagentur für Arbeit vom 20.12.2022 zum Übergangsbereich (Ziffern
    4.2.1.2, 4.3.3.3, Beispiele 26 und 27) · Deutsche Rentenversicherung,
    Lexikon „Übergangsbereich" (die Tabelle der beitragspflichtigen
    Einnahmen für 2026) · TK-Beratungsblatt „Beschäftigungen im
    Übergangs-/Midijobbereich" (2026), Beispiel 7: 1.000 € mit allen
    Beiträgen je Zweig — das Programm trifft es für 700 € + 300 € auf den
    Cent
  - **Nachweis:** 2689 Modultests, davon 36 neue
    (`einmalzahlung-sonderformen.test.ts`) · die neue Prüfung
    `d28-einmalzahlung-sonderformen` am laufenden Programm 24/24 — acht
    Abschnitte, darunter der Beleg (als PDF gelesen) und der Jahresabschluss
    mit und ohne Pauschsteuer · die Browser-Prüfung `browser/lohn-hinweise.mjs`
    50/50 mit dem neuen Abschnitt zur Maske der Stammdaten · Gesamtlauf
    3503/3503 in 80 Prüfungen, frische Datenbank,
    Produktionsmodus; vierzehn Browser-Prüfungen gegen denselben Bau grün ·
    48 Gegenproben (30 an den Modultests, 13 am
    laufenden Programm, 5 im Browser), alle gefunden — die
    erste davon baut den alten Stand wieder ein; dazu die 128
    Gegenproben aus §332 und §334 noch einmal ganz, weil der Rechenkern
    umgebaut wurde · GitHub und live: Zeile „Nachweisstand" oben
  - **Eigene Fehler in diesem Schritt:**
    1. **Zwei Sätze, die einander widersprachen, standen an derselben
       Abrechnung:** „Für diesen Monat gelten die allgemeinen Regeln" und
       daneben der alte „Der Arbeitnehmeranteil ist deshalb vermindert".
       Gesehen in der Ausgabe der neuen Prüfung, nicht vorher bedacht; der
       alte Satz entfällt in so einem Monat
    2. **Die Browser-Prüfung las den Text der Erklärung, nicht ob sie
       dasteht.** `innerText` liest auch, was nicht dargestellt wird.
       Aufgefallen beim Entwerfen der Gegenprobe („die Erklärung steht im
       Quelltext, aber nicht auf dem Bildschirm"), bevor die Runde lief
    3. **Ein Klick ging ins Leere, und der Helfer verschluckte es.** In
       einem der ersten zehn Läufe öffnete sich der Dialog der zweiten
       Person nicht; der Check danach war rot und sagte nicht, warum. Die
       Ursache ist nicht sicher bestimmt. Der Helfer wartet jetzt, bis die
       Liste fertig geladen ist, und gibt zurück, was geschah
    4. **Die neue Prüfung hätte bei Erfolg „gescheitert" gemeldet** (der
       Rückgabewert stand verkehrt herum) und räumte Belege über ein Modell
       weg, das es nicht gibt. Beides vor dem ersten Lauf am Vorbild der
       Nachbarprüfung gemerkt
    5. **Im Läufer der Gegenproben stand ein Name vor seiner Definition**,
       und sieben Muster früherer Schritte passten nach dem Umbau nicht
       mehr. Das zweite ist der Zweck des Musterabgleichs; die sieben sind
       der neuen Stelle angeglichen und danach gelaufen
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben, Abschnitt
    „nicht geprüft (§335)"
- [x] **Die einzelne Abrechnung von Hand rechnet mit den Stammdaten — und
      lehnt ab, was nur der Lohnlauf rechnen kann** (§342, 09.12.2026) —
      gefunden beim Durchlesen von §335, gemessen, dann behoben
  - **Was gemessen wurde:** Zu einer Abrechnung führen zwei Wege — der
    Lohnlauf („Abrechnung vorbereiten") und die einzelne Abrechnung von Hand
    (`POST /api/payroll`). Der zweite baute seine Eingabe selbst und nahm aus
    den Lohn-Stammdaten sieben Felder; die Beschäftigungsart war nicht
    darunter. **Stammdaten „Minijob, 550 €, Pauschsteuer": von Hand 116,33 €
    Abzug** (Rente 51,15 €, Kranken 48,13 €, Pflege 9,90 €, Arbeitslosen
    7,15 €), netto 433,67 € — **im Lohnlauf dieselbe Person 19,80 €**, netto
    530,20 €. Daneben stand „… ist aber als reguläre Beschäftigung geführt.
    Bitte prüfen, ob ein Minijob vorliegt" — obwohl es in den Stammdaten
    steht. Und es war nicht nur die Art: kein Abrechnungsmonat, keine
    Umlagesätze (U1, U2 und Insolvenzgeld als 0,00 € gespeichert), kein
    Teilmonat, eine weitere Beschäftigung unbekannt; ein leeres Bundesland —
    die Maske schickte es immer mit — verdrängte das der Stammdaten, sodass
    eine Person aus Sachsen ihre Pflegeversicherung wie überall sonst
    rechnete; an einer Pfändung, einer Einmalzahlung, einer Korrektur aus
    einem aufgerollten Monat, der betrieblichen Altersvorsorge und der
    Kurzarbeit rechnete der Weg vorbei. Gespeichert wurde eine eigene,
    kürzere Liste von Feldern: Überschrieb er einen Entwurf des Laufs,
    blieben dessen Beschäftigungsart, Pauschsteuer, Umlagen, Einmalzahlung
    und Korrektur neben einem neuen Brutto stehen. **Die Maske** war leer —
    alles für jede Person von vorn einzutippen, mit „Klasse 1, gesetzlich,
    ohne Kirchensteuer" als Vorgabe —, „Berechnen" rechnete IM BROWSER und
    nur mit dem Eingetippten, gespeichert wurde, was danach der Server
    rechnete, und „Speichern" schloss die Maske, was immer der Server
    antwortete. Jede Prüfung zum Minijob hatte den Lauf geprüft
  - **Was jetzt gilt:** Der Weg bleibt eine Abrechnung aus EINGEGEBENEN
    Stunden und Beträgen. Aber: (1) Was eingegeben ist, gilt; was die Maske
    leer lässt oder gar nicht fragt, kommt aus den Stammdaten — eine Stelle
    baut die Eingabe (`einzelabrechnung.ts`), dazu der Monat, der Teilmonat
    und die Umlagen der Kasse aus derselben Stelle wie im Lauf
    (`umlagen-lauf.ts`). **Gemessen danach: 19,80 € und 530,20 €, und in
    JEDER gespeicherten Spalte dasselbe wie im Lauf** — für den Minijob, den
    Übergangsbereich, den Regelfall (Sachsen, Kirchensteuer) und den
    Teilmonat. (2) Gibt es für die Person in dem Monat eine Einmalzahlung,
    eine Korrektur (auch eine schon ausgeglichene), eine laufende Pfändung,
    einen Vertrag zur Altersvorsorge oder Kurzarbeit — oder ist sie in dem
    Monat nicht beschäftigt —, **lehnt der Weg ab und sagt, warum**; schon
    die Vorschau. (3) Gespeichert wird die Liste des Lohnlaufs
    (`abrechnungsFelder`), und was nur der Lauf kennt, steht ausdrücklich auf
    null: Kein Feld eines Entwurfs davor bleibt stehen. (4) Die Abrechnung
    trägt ein Merkmal **„von Hand"** (`PayrollEntry.vonHand`, Migration
    `20261209160000`); in der Liste steht es als Marke an der Zeile, und an
    der Abrechnung steht als erster Hinweis, woher die Zahlen stammen, dass
    dieser Weg keine Zuschläge rechnet — und wo die Eingabe von den
    Stammdaten abweicht („Steuerklasse 1 statt 3 · Monatsgehalt 3.400,00 €
    statt 3.000,00 €"). (5) Der Lohnlauf rechnet einen solchen Entwurf
    weiterhin neu — **und sagt es jetzt**, mit den Zahlen, die dort standen
    (vorher kommentarlos). (6) **Die Maske:** Wer eine Person wählt, bekommt
    ihre Stammdaten vorbelegt und liest, als was sie beschäftigt ist;
    „Berechnen" fragt den Server (`vorschau`) — dieselbe Rechnung, die
    „Speichern" speichert; wer danach etwas ändert, hat kein Ergebnis mehr;
    eine Ablehnung oder ein Fehler beim Speichern bleibt stehen; zu den
    Zuschlagsstunden steht, dass daraus nichts gerechnet wird. (7) Was der
    Rechenkern zum Betrieb meldet (ein fehlender Umlagesatz), kommt zu den
    Hinweisen des Betriebs dazu, ohne etwas zu entfernen; die Art `lassen`
    in `lohnhinweise.ts`, die es verwarf, gibt es nicht mehr
  - **Was die Prüfung im Browser dabei fand** (und keine andere finden
    konnte): **Die Maske lag auf einer langen Seite AUSSERHALB des
    Bildschirms.** Der erste Klick auf „Berechnen" scheiterte — die Leiste am
    unteren Rand lag darüber —, und am Bildschirmfoto stand nach „Einzelne
    Abrechnung von Hand" nur die abgedunkelte Seite da: Die Maske lag 1.400
    Pixel tiefer. Die Ursache ist nicht diese Maske, sondern die
    Einblend-Animation der Seite vom 13.07.2026 (`.page-in`, `forwards`):
    Sie hinterlässt am Inhalt der Seite ein `transform`, und daran hängt
    alles, was darin `position: fixed` ist — auf einer kurzen Seite merkt
    man es nicht. **Diese Maske** steht jetzt im gemeinsamen Dialog (`Modal`,
    hängt am Fenster); **alle anderen Dialoge, die wie sie gebaut waren, sind
    NICHT angefasst — das ist §345, offen (eingeplant beim Durchprüfen nach
    der Kita-Edition).** Am schmalen Bildschirm
    brachen außerdem die Beträge des Ergebnisses mitten in der Zahl um
    („− 94,50" / „€"), und „Kirchensteuerpflichtig" stieß an den Rand —
    gesehen am Foto, von keiner Messung gemeldet; beides behoben und jetzt
    gemessen. Und über der Liste stand „Aus der letzten Vorbereitung dieses
    Monats: 2 Hinweise" in einem Monat, in dem niemand vorbereitet hatte —
    jetzt „Zu den Abrechnungen dieses Monats"
  - **Nachweis:** Modultests `einzelabrechnung.test.ts` (42: die Sperrgründe, die Eingabe — der Minijob
    mit 19,80 € gegen die 116,33 € von vorher —, jede Abweichung, die Sätze an
    der Abrechnung, und Wächter am Quelltext: EINE Liste der Spalten für beide
    Wege, jede Spalte der Abrechnung genannt, abgelehnt wird vor dem Rechnen);
    `d29` an der Schnittstelle (59 Checks: von Hand wie im Lauf in jeder Spalte
    — die Spalten aus dem Datenmodell gelesen —, jede der sechs Ablehnungen
    ohne etwas zu schreiben und mit dem Beleg, dass der Lauf sie
    berücksichtigt, kein Feld bleibt stehen, die Vorschau schreibt nichts,
    Teilmonat, der Lauf sagt es, Hinweise zum Betrieb);
    `browser/lohn-von-hand.mjs` (40 Checks, eigener Betrieb); `d26`, `d27` und
    `d9` angepasst (wo eine Einmalzahlung erfasst ist, wird jetzt zuerst die
    Ablehnung geprüft). Die Zahlen des Gesamtlaufs und der Gegenproben stehen
    in der Zeile „Nachweisstand" oben
  - **Eigene Fehler in diesem Schritt:**
    1. **Die neue Prüfung an der Schnittstelle erwartete eine U1 von 2,4 %**
       und war in vier Checks rot — das Programm hatte recht: Der Betrieb der
       Entwicklungsdatenbank ist für die U1 zu groß (§3 AAG), und in BEIDEN
       Wegen standen 0,00 €. Die Prüfung liest jetzt, ob der Betrieb
       teilnimmt, und bildet die Zahl daraus; dass die Sätze der Kasse
       ankommen, zeigt die U2
    2. **Dieselbe Prüfung nahm 2.000 € als Regelfall** — das ist noch
       Übergangsbereich (bis 2.000 €). Jetzt 2.500 €
    3. **Zwei ihrer Sätze hingen am Zufall der Datenbank:** „Nichts ist
       entfernt" prüfte nichts, wenn zum Betrieb nichts dastand, und „ohne
       Kasse kommt beim Betrieb nichts dazu" bestand auch dann, wenn der
       namenlose Satz schon aus einem anderen Lauf dastand. Beim Entwerfen
       der Gegenproben gemerkt: Die Prüfung legt jetzt selbst eine Zeile hin
       und liest, was der Weg MELDET
    4. **Die Maske war wieder mit `fixed inset-0` in die Seite gebaut**, wie
       die alte — und lag damit außerhalb des Bildschirms. Ich hatte sie auf
       keiner langen Seite angesehen; gefunden hat es die Prüfung (oben)
    5. **Vier Dinge, die erst das Bildschirmfoto zeigte:** die umbrechenden
       Beträge, die Beschriftung am Rand, „Abgerechnet als" vor einer langen
       Zeile mit Rechengrößen versteckt, die Überschrift des Kastens. Die
       erste Messung der Umbrüche sah nichts: Sie fragte das Element nach
       seinen Flächen — ein Betrag in einer Flex-Zeile ist EIN Kasten, auch
       wenn sein Text darin umbricht. Gemessen werden jetzt die Zeilen des
       Textes
    6. **Die Prüfung „Der Browser kann Brutto und Netto nicht bestimmen"
       stand in `d9`, an Anna im Vormonat** — und wäre dort jetzt an ihrem
       eigenen Rest gescheitert (Korrekturen früherer Läufe, die der Weg zu
       Recht als Sperre liest). Sie steht jetzt in `d29`, an einer eigenen
       Person, und prüft mehr (Auszahlung, Freigabe, Merkmal)
    7. **Zwei Flüchtigkeiten ohne Folgen:** ein Einspielskript mit einem
       Anführungszeichen im Text (brach beim Lesen ab, nichts war
       geschrieben) und ein doppelt vergebener Name in der Prüfung
       (`node --check` vor dem ersten Lauf)
    8. **Der rote Lauf der Browser-Prüfung „Lohn-Hinweise" aus §335 kam
       einmal wieder** (der Klick auf die zweite Person ging ins Leere).
       Sechs Läufe hintereinander ohne Änderung am Quelltext waren grün; mein
       Verdacht — der Entwicklungsserver übersetzt die Seite nach einer
       Quelltextänderung neu und braucht dafür länger als die Wartezeit —
       ist damit vereinbar, aber NICHT belegt. Der Helfer nennt jetzt, was in
       dem Augenblick dasteht (Pfad, Treffer, was über der Zeile liegt)
    9. **Zwei Gegenproben blieben unentdeckt, eine fiel am falschen Check
       auf.** „Der Absender bestimmt die Beschäftigungsart": Die Prüfung
       schickte „Minijob" zu 3.400 € — das wird ohnehin als Regelfall
       gerechnet, der Satz prüfte nichts (jetzt „kurzfristig", das bei jedem
       Betrag gilt). „Beim Speichern ruht die Maske": prüfte nichts; dabei
       fielen drei Sicherungen für dasselbe auf (das `fieldset`, ein eigenes
       `disabled` am Knopf, eine Abfrage in der Funktion) — jetzt ist es
       EINE, und sie ist geprüft. „Die Maske steht wieder in der Seite":
       Die Messung „steht im Fenster" rief vorher `scrollIntoView` auf und
       rollte damit die SEITE — eine Maske 1.400 Pixel unter dem Bildschirm
       hätte sie nicht gesehen; gemessen wird jetzt, bevor irgendetwas rollt
    10. **Ich habe den Musterabgleich des Läufers aufgerufen, während eine
        Runde lief.** Sein Sicherheitsnetz hielt die Notiz der Runde für
        den Rest eines abgeschossenen Laufs und stellte deren eingebauten
        Fehler zurück. Das Ergebnis dieser einen Gegenprobe (HB01) zählte
        nicht; sie ist wiederholt. Die Notiz trägt jetzt die Nummer ihres
        Prozesses — lebt er, fasst ein zweiter Aufruf nichts an
    11. **Der Container wurde ersetzt, und nichts von diesem Schritt war
        eingecheckt.** Die Arbeit von etwa sechs Stunden war von der Platte
        weg — das Programm, die Prüfungen, die Migration — und mit ihr der
        Läufer der Gegenproben samt rund 660 Mustern aus zwölf früheren
        Schritten, der immer nur im Arbeitsverzeichnis gelegen hatte.
        Wiederhergestellt ist dieser Schritt aus dem Protokoll der Sitzung:
        jede Einspielung in ihrer Reihenfolge noch einmal abgespielt, jede
        hat ihre Ankerstellen gefunden, danach dieselben 2.733 Modultests
        grün und alle Muster der Gegenproben an ihrer Stelle. **Die
        früheren Muster sind verloren** (ihre Ergebnisse stehen in den
        Einträgen der Schritte). Der Läufer und die Muster zu §342 liegen
        jetzt im Repo (`pruefungen/gegenproben/`). Die Lehre: Zwischen zwei
        Einchecken liegt künftig keine Arbeit von Stunden mehr, und was man
        noch einmal braucht, liegt nicht im Arbeitsverzeichnis
    12. **`d9` war allein auf einer frischen Datenbank rot** — sie verließ
        sich darauf, dass `d-lohn` vorher die Bankverbindung des Betriebs
        hinterlegt hatte. Aufgefallen erst im neuen Container; sie tut es
        jetzt selbst
    13. **Zwei Tage an einem Schritt, in einem Bereich, den der Betreiber
        zurückgestellt hatte.** Nach „Weiter" habe ich die offenen
        Lohn-Funde in meiner eigenen Reihenfolge abgearbeitet, mit Runden
        von Gegenproben über Stunden — der Betreiber hatte den Lohn da
        schon zurückgestellt (die Zulassung dauert zu lange). In dieser
        Datei stand das nicht, und ich habe vor einem Schritt dieser Größe
        nicht gefragt. Seit dem 09.12.2026 steht die Entscheidung oben
        unter „Als Nächstes". §342 ist auf seinen Wunsch noch eingecheckt
        worden, weil er fertig war; danach wird am Lohn nichts angefasst
  - **NICHT geprüft, NICHT gebaut:** steht in der Zeile „Nachweisstand" oben,
    Abschnitt „nicht geprüft (§342)"
- [ ] **Die Aufrollung vergleicht, was nicht vergleichbar ist** (§343).
      Gefunden am 09.12.2026 beim Lesen für §342, **der erste Teil am
      Quelltext gelesen, der zweite ein Verdacht — nichts gemessen.**
      „Abrechnungen prüfen" rechnet jede freigegebene Abrechnung des Jahres
      aus Stammdaten und Zeiterfassung neu und meldet den Unterschied als
      Abweichung; wer sie übernimmt, legt eine Korrektur an, die der nächste
      Lauf auszahlt oder einbehält. (a) Eine **von Hand gerechnete**
      Abrechnung — eingegebene Stunden, vielleicht gar keine gestempelten —
      erscheint so als Rückforderung oder Nachzahlung, die es nicht gibt.
      Seit §342 trägt sie ein Merkmal; die Aufrollung liest es noch nicht.
      (b) **Verdacht:** Die Aufrollung ruft die Rechnung ohne betriebliche
      Altersvorsorge, ohne Kurzarbeit und ohne Umlagen auf — eine
      freigegebene Abrechnung mit Entgeltumwandlung müsste eine
      Scheinabweichung zeigen. Erst messen (Lauf, freigeben, Vorschau der
      Aufrollung), dann bauen. Bis dahin: Abweichungen ansehen, bevor man sie
      übernimmt
- [ ] **Ein Entwurf, den der Lauf nicht neu rechnet, bleibt stehen** (§344).
      Gefunden am 09.12.2026 beim Entwurf von §342, **am Quelltext gelesen,
      nicht gemessen.** Überspringt „Abrechnung vorbereiten" eine Person —
      der Monat ist nicht (mehr) freigegeben, die Stammdaten sind
      unvollständig —, bleibt ein Entwurf aus einem früheren Lauf oder von
      Hand unverändert in der Liste. (a) Seine Hinweise ersetzt der Lauf
      trotzdem durch den Grund, aus dem er nicht gerechnet hat: Die Person
      steht dann unter „nicht abgerechnet" UND als Zeile in der Liste, und
      was an der stehen gebliebenen Abrechnung stand (etwa die Abweichung
      von den Stammdaten), ist weg. (b) Der Entwurf lässt sich genehmigen —
      die Freigabe des Monats (§136) wird beim Genehmigen nicht geprüft.
      Nimmt die Standortleitung ihre Freigabe zurück, um Zeiten zu
      berichtigen, steht der alte Entwurf mit „Genehmigen" daneben. Erst
      messen, dann entscheiden
- [ ] **Die Insolvenzgeldumlage fehlt auf Einmalzahlungen** (§339). Gelesen
      am 09.12.2026 beim Vorbereiten von §335, **an der Quelle bestätigt,
      noch nicht gemessen.** `umlagen.ts` rechnet U1, U2 und die
      Insolvenzgeldumlage auf das laufende Entgelt. Für U1 und U2 ist das
      richtig (§ 7 Absatz 2 AAG: ohne einmalig gezahltes Arbeitsentgelt).
      Die Insolvenzgeldumlage bemisst sich nach dem Entgelt, nach dem die
      Rentenbeiträge bemessen werden (§ 358 Absatz 2 SGB III) — „sowohl aus
      dem laufenden als auch dem einmalig gezahlten Arbeitsentgelt"
      (Rundschreiben vom 20.12.2022, Ziffer 4.3.9; Beispiel 28: regulär
      beschäftigt, 1.900 € + 1.000 €, Umlage aus 2.900 €). Betrifft jede
      Beschäftigungsart: 0,15 % von 3.000 € Weihnachtsgeld sind 4,50 € je
      Person. Im Übergangsbereich gilt als umlagepflichtig die reduzierte
      Einnahme (Beispiel 26)
- [ ] **Minijob unter 175 € im Monat** (§340). Gelesen am 09.12.2026,
      **weder an der Quelle geprüft noch gemessen.** Der Eigenanteil zur
      Rentenversicherung wird als 3,6 % des Entgelts gerechnet. Nach meiner
      Erinnerung gilt eine Mindestbemessung von 175 € (§ 163 Absatz 8
      SGB VI): mindestens 18,6 % von 175 € = 32,55 € zusammen; der
      Arbeitgeber zahlt 15 % vom tatsächlichen Entgelt, der Arbeitnehmer den
      Rest — bei 100 € Verdienst 17,55 € statt 3,60 €. Die Zahl 175 kommt im
      Quelltext nicht vor. Erst die Quelle (Minijob-Zentrale), dann messen
- [ ] **Übergangsbereich ohne Vorausschau** (§341). Gelesen am 09.12.2026 an
      den Quellen zu §335, **nicht gemessen.** (a) Ob jemand im
      Übergangsbereich liegt, entscheidet das REGELMÄSSIGE Monatsentgelt:
      das geschätzte Jahresentgelt einschließlich der Einmalzahlungen, die
      mit hinreichender Sicherheit mindestens einmal im Jahr zu erwarten
      sind, geteilt durch 12 (Rundschreiben 4.2.1.2; TK, Beispiel 1: 1.900 €
      + 2.200 € Weihnachtsgeld = 2.083,33 € — KEIN Übergangsbereich). Das
      Programm nimmt das Monatsgehalt und bei Stundenlohn das Entgelt des
      jeweiligen Monats — ein Stundenlöhner wechselt so von Monat zu Monat
      die Art. Dafür braucht es eine Angabe je Person. (b) In einem Monat
      UNTER der Grenze gilt „tatsächliches Entgelt × Faktor F", und der
      Arbeitgeber trägt den Beitrag allein (Rundschreiben 4.3.3.2; TK,
      Beispiel 6: 510 € × 0,6619 = 337,57 €). (c) Im Teilmonat wird auf den
      vollen Monat hochgerechnet, die Formel angewandt und das Ergebnis
      nach Kalendertagen gekürzt (Rundschreiben 4.3.2.5, Beispiele 6 bis
      7b). Für den Minijob dasselbe mit der Jahresgrenze von 7.236 €
      (Minijob-Zentrale: 600 € im Monat + 600 € zugesichertes Weihnachtsgeld
      ist von Beginn an KEIN Minijob)
- [ ] **Vortragswerte für einen Wechsel mitten im Jahr** (§336). Ein Betrieb,
      der im Lauf des Jahres zu diesem Programm kommt, hat für die Monate
      davor hier keine Abrechnungen. Für die Steuer rechnet §134 hoch; für
      die Jahresgrenze der Sozialversicherung zählt §334 solche Monate als
      unverbraucht und sagt es, wo es etwas ausmachen kann — bei einem
      Entgelt an der Bemessungsgrenze heißt das: Auf das Weihnachtsgeld des
      ersten Jahres fällt Krankenbeitrag an, der nicht geschuldet ist
      (gemessen in `d26`, Fall F: 1.033,59 € statt 508,59 € je Seite). Jedes
      Lohnprogramm kennt dafür Vortragswerte: je Person und Jahr das bis zum
      Wechsel beitragspflichtige Entgelt je Grenze, die SV-Tage, das
      Steuerbrutto, die bisherigen Einmalzahlungen. Zu bauen: Modell,
      Eingabe in den Lohn-Stammdaten, Einbau in die Monatsgrundlagen (der
      Vortrag ersetzt die fehlenden Monate), Löschfrist, Prüfung mit
      Gegenprobe
- [ ] **Die Arbeitsbescheinigung nennt das Entgelt ungekappt** (§337).
      Gelesen am 09.12.2026 bei §334 (`src/lib/bescheinigungen.ts`), **nicht
      nachgestellt.** Die Arbeitsbescheinigung nach §312 SGB III zählt als
      Entgelt der letzten zwölf Monate das ganze SV-Brutto und die ganzen
      Einmalzahlungen. Bescheinigt wird das BEITRAGSPFLICHTIGE Entgelt —
      höchstens bis zur Bemessungsgrenze, Einmalzahlungen mit ihrem
      beitragspflichtigen Teil. Wer über 8.450 € im Monat verdient, bekommt
      zu viel bescheinigt. Ähnlich beim Krankengeld: Dort zählen die
      Einmalzahlungen, die der Beitragsberechnung zugrunde lagen (§47 Abs. 2
      Satz 6 SGB V); das Programm nimmt die ganzen — das Ergebnis ist am Ende
      an der Grenze gedeckelt und deshalb selten falsch. Seit §334 trägt jede
      Abrechnung genau die Zahlen, die hier gebraucht werden. Erst an der
      Quelle nachlesen, messen, dann bauen
- [ ] **Bildschirm und Abrechnung wählen das Regelwerk verschieden** (§331).
      Gefunden beim Lesen für §329. Die Zuschlagsübersicht rechnet jeden
      Dienst mit dem Regelwerk und dem Bundesland des Standorts, an dem
      gestempelt wurde. Die Monatsgrundlagen der Abrechnung rechnen ALLE
      Dienste eines Menschen mit dem Regelwerk seines Stammstandorts und dem
      Bundesland aus seinen Stammdaten. Wer in zwei Häusern mit
      verschiedenen Regelwerken arbeitet — oder in zwei Bundesländern, wo
      nicht dieselben Tage Feiertag sind —, bekommt auf dem Bildschirm einen
      anderen Zuschlag genannt als in der Abrechnung und der Datei für das
      Lohnbüro: nicht um Cents, sondern um ganze Zuschläge. Dazu kennt nur
      die Übersicht den am Regelwerk hinterlegten Stundenlohn (für einen
      Menschen oder als Vorgabe); die Abrechnung nimmt den Grundlohn aus den
      Stammdaten. Die Prüfung `v` sieht beides nicht: Die Beispieldaten
      haben ein Regelwerk, und ihr eigenes Haus hat eigene Beschäftigte.
      **Nicht nachgestellt** — gelesen am Code, an beiden Stellen. Zu
      klären, welche Regel gilt (nach meinem Verständnis der Arbeitsort —
      keine Rechtsauskunft), dann beide Wege auf dieselbe Rechnung
- [ ] Beitragsnachweis und DEÜV-Daten — Teil 3 (Meilenstein 2)
- [ ] Alles Weitere: siehe `FAHRPLAN-KOMPLETTLOESUNG.md`

### Kita-Edition — Stufe 1 bis 7 fertig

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
- [x] ~~**Stufe 5, zweiter Teil — die Besetzung im Rückblick, und ihre Zahlen bleiben**~~ ✅ §324–§325
  - **Die Frage:** An welchen Tagen waren in einer Gruppe so viele Fachkräfte
    da, wie die Kinder gebraucht haben? Unter *Kinder → Nachweise* steht dafür
    die Karte „Besetzung im Rückblick": je Gruppe für einen Monat die Tage,
    an denen Kinder da waren — eingehalten, nicht eingehalten, offen —, und
    für jeden Tag, an dem es nicht reichte, die Uhrzeit („12:00–16:00: 1
    gebraucht, niemand da"). Bis gestern; der laufende Tag ist nicht fertig
  - **Beides ist, was WAR.** Die Kinder: die BESTÄTIGTEN Aufenthalte mit
    Kommen und Gehen (wer mittags geht und wiederkommt, ist ein Kind; in der
    Lücke ist es nicht da). Die Kräfte: die STEMPELUHR, nicht der Dienstplan —
    der sagt, wer kommen sollte, und steht unter „Personalbedarf". In welcher
    Gruppe jemand war, sagt der Dienst des Tages (die Gruppe am Eintrag),
    sonst die Stammgruppe: dieselbe Regel wie beim Öffnen der Gruppenliste
  - **Drei Antworten, nicht zwei.** Kein Urteil gibt es für einen Tag, an dem
    im ganzen Haus niemand gestempelt hat (Kinder waren da, also war jemand
    da — es wurde nur nicht gestempelt), und für einen, an dem für kein Kind
    der Gruppe eine Gehzeit eingetragen ist. Solche Tage stehen unter „offen",
    mit dem Grund — nicht unter „nicht eingehalten"
  - **Die Annahmen stehen als Zahl auf der Karte:** Ein Kind ohne Gehzeit
    zählt bis zum spätesten Gehen der Gruppe; eine Zeitbuchung ohne
    Ausstempeln bis zum geplanten Dienstende (die Zeit am Eintrag vor der der
    Schicht), ohne Dienst im Plan gar nicht. Zeitbuchungen, die sich keiner
    Gruppe zuordnen lassen, zählen nirgends — das steht in einem gelben Kasten
    ÜBER der Tabelle, mit der Zahl und dem Weg, es zu beheben
  - **Was sich nicht mehr rechnen lässt, wird genannt statt weggelassen:**
    Tage einer Gruppe, die es nicht mehr gibt, und Tage jenseits der
    Aufbewahrungsfrist (dort bleibt nur die Zahl der Kinder)
  - **Die Zahlen bleiben** (§325): Der laufende und der vergangene Monat
    werden GERECHNET — in ihnen wird noch berichtigt. Alles davor ist
    FESTGESCHRIEBEN: je Haus und Tag eine Zeile, je Gruppe Zahlen, kein
    Mensch darin. Was feststeht, ändert nichts mehr — keine nachgetragene
    Gehzeit, keine gelöschte Zeitbuchung, keine neue Regel. Auf der Karte
    steht bei jedem Monat, welches von beiden gilt. Der Grund sind zwei
    Dinge, die ich beim ersten Entwurf übersehen hatte: Scheidet jemand aus
    und werden seine Daten gelöscht, sind seine Zeitbuchungen GESPERRT
    (Art. 18 DSGVO) — der Rückblick darf sie dann nicht mehr lesen, und jeder
    Tag, an dem dieser Mensch allein in der Gruppe war, stünde rückwirkend als
    „niemand da" im Nachweis. Und §47 Abs. 2 SGB VIII verlangt, auch die
    Unterlagen zu den personellen Voraussetzungen mindestens fünf Jahre
    aufzubewahren (nachgelesen am 08.12.2026, zwei übereinstimmende Quellen;
    die amtliche Seite war nicht erreichbar)
  - **Wann festgeschrieben wird** (§325): wenn jemand den Rückblick ansieht;
    im täglichen Lauf der Edition, VOR dem Ausdünnen alter Aufenthalte — auch
    in einem Haus, in dem nie jemand hinsieht; und einzelne Tage sofort, bevor
    der Löschlauf die Zeitbuchungen eines ausgeschiedenen Beschäftigten
    sperrt. Wer gesperrt ist, zählt in dem, was noch gerechnet wird, nicht
    mehr
  - **Regelwechsel und aufgelöste Gruppen** (§325): Ein festgeschriebener
    Monat behält die Regel, mit der er gerechnet wurde, und die Karte sagt,
    wenn heute eine andere gilt. Eine aufgelöste Gruppe behält ihre
    festgeschriebenen Tage, unter ihrem Namen von damals. Nimmt der Träger
    die Regel ganz heraus, wird nichts mehr gerechnet — was feststeht, steht
    weiter da
  - **Festgeschrieben wird auch, woraus das Urteil folgt** (§325): je
    Abschnitt des Tages das Alter der anwesenden Kinder in ganzen Jahren und
    die Zahl der Kräfte, ohne Namen. Daraus lässt sich jeder festgeschriebene
    Tag mit JEDER Regel neu bewerten — die Systemprüfung rechnet es mit ihrer
    eigenen Rechnung nach. Die Neubewertung selbst ist NICHT gebaut: ob Knopf
    oder „gilt ab", ist eine Entscheidung (`DEINE-LISTE.md`). Gespeichert
    wird das Profil vom ersten Tag an, weil es sich später nicht mehr
    gewinnen ließe
  - **Kein Name.** Weder ein Kind noch eine Fachkraft — Zahlen je Gruppe und
    Uhrzeit, auch in dem, was festgeschrieben wird. Wer es sieht: die Leitung
    für ihr Haus, die Träger-Ebene für jedes; eine Fachkraft nicht. Im
    Verzeichnis der Verarbeitungstätigkeiten steht der neue Zweck bei der
    Zeiterfassung — mit einer Rechtsgrundlage, die ein VORSCHLAG ist
  - **Was der Rückblick NICHT ist:** nicht der Personalschlüssel des Landes,
    sondern die Regel des Trägers (das steht bei der Regel in den
    Einstellungen); der laufende und der vergangene Monat rechnen mit der
    Regel von HEUTE; ohne Pausen und ohne Wechsel der Gruppe im Lauf des
    Tages; gezählt wird, wer gestempelt hat, nicht die Ausbildung (diese drei
    stehen auf der Karte selbst)
  - **Eigene Fehler, vor dem Abschluss gefunden und behoben:**
    1. Bei zwei Diensten am selben Tag gewann der LETZTE, in keiner
       festgelegten Reihenfolge — beim Öffnen der Gruppenliste gilt der
       erste. Jemand hätte die Liste der einen Gruppe geöffnet und wäre im
       Rückblick in der anderen gezählt worden. Gefunden beim Gegenlesen.
    2. Ein Tag, an dem für kein Kind eine Gehzeit eingetragen war, hieß
       „eingehalten", sobald irgendwann am Tag genug Kräfte gestempelt
       hatten — eine Kraft von 8 bis 10 hätte einen Tag bescheinigt, an dem
       die Kinder bis 16 Uhr da waren.
    3. „Kein Urteil" galt zuerst nur für einen Monat GANZ ohne Zeitbuchungen.
       Ein Haus, das die Zeiterfassung am 15. einführt, hätte für die Tage
       davor „nicht eingehalten — niemand eingestempelt" gelesen.
    4. Tage einer gelöschten Gruppe fielen wortlos heraus; für einen Monat
       jenseits der Aufbewahrungsfrist hätte die Karte „an keinem Tag ein
       Kind bestätigt" gesagt — das wäre falsch gewesen.
    5. Die Liste „Nicht eingehalten" endete nach zwölf Tagen mit „… und 7
       weitere Tage" — und die sieben waren nirgends zu sehen. Jetzt klappt
       sie auf.
    6. Die neue Karte trug dasselbe Merkmal wie die Monatszeilen der
       Belegungstabelle darüber; die bestehende Browser-Prüfung der Nachweise
       wurde dadurch an drei Stellen rot. Gefunden von ihr.
    7. Am Telefon brach die Uhrzeit mitten in „08:00–15:00" um, und auf der
       Karte stand „1-mal" — beides gesehen auf dem Bildschirmfoto, die
       Prüfung war grün.
    8. **Der schwerste:** Der erste Entwurf rechnete jeden Monat immer neu
       aus den Rohdaten. Er las damit die GESPERRTEN Zeitbuchungen
       ausgeschiedener Beschäftigter mit — und hätte, sobald man das
       abstellt, alte Monate rückwirkend rot gefärbt. Gefunden beim
       Nachsehen, wann Zeitbuchungen gelöscht werden; keine Prüfung kannte
       den Löschlauf. Daraus ist §325 geworden.
    9. In den Prüfungen selbst: Der erste Entwurf der Systemprüfung
       widersprach sich (eine Zeitbuchung im „Haus ohne Zeitbuchungen"); die
       Browser-Prüfung hätte von Januar bis April nicht funktioniert (die
       Monate lagen dann in zwei Jahren); „kein künftiger Monat in der
       Auswahl" ließ sich im Dezember gar nicht prüfen (jetzt eine eigene,
       getestete Funktion); „bis zum spätesten Gehen" war nur mit EINEM Gehen
       geprüft — die Gegenprobe „frühestes statt spätestes" blieb grün, bis
       ein Test und ein Tag der Systemprüfung dazukamen.
    10. **Eine Prüfung hat der nächsten eine Falle gestellt.** Die neue
       Systemprüfung stellte am Ende den Vermerk „der tägliche Lauf war heute
       da" zurück — der Ordnung halber. Damit war der Lauf für die nächste
       Prüfung wieder fällig, lief dort im Hintergrund mitten in die
       Einrichtung und räumte ein Kind weg, dessen Aufenthalt gerade angelegt
       wurde. Die Prüfung der Nachweise (Stufe 4) fiel mit 29 roten Checks
       durch, und ein verwaister Aufenthalt machte jeden weiteren Lauf rot.
       Das Programm war dabei in Ordnung — der Lauf räumt ein Kind nur weg,
       wenn nichts Namentliches mehr an ihm hängt. Jetzt stellt keine Prüfung
       den Vermerk zurück; wer alte Kinder anlegt, wartet vorher, bis der
       Lauf des Tages durch ist; und die Prüfung der Nachweise räumt auch
       über Haus und Gruppe auf, nicht nur über das Kind
- [ ] **Aus Stufe 5 offen:**
  - **Die Stellenbemessung nach dem Landesschlüssel** (Soll-Stunden gegen
    Ist-Stunden). Braucht den heutigen Wortlaut und die Anrechnungsregeln —
    steht als Frage in `DEINE-LISTE.md`
  - **Vier Entscheidungen des Trägers zur Besetzungsregel** (`DEINE-LISTE.md`):
    welche Zahlen in die Regel gehören, wer als Fachkraft im Raum zählt, ob
    die Zahl des Regelpakets die Untergrenze bleibt, ob die Stellen gerechnet
    werden sollen
  - **Fünf Dinge zum Rückblick** (`DEINE-LISTE.md`): ob in den Häusern
    gestempelt wird und jede Kraft eine Stammgruppe hat; ob es eine
    Mitarbeitervertretung gibt (die Auswertung der Zeitbuchungen ist ein
    neuer Zweck); ob die vorgeschlagene Rechtsgrundlage im Verzeichnis
    stimmt; was bei einer geänderten oder zuerst falsch eingestellten Regel
    geschehen soll (Knopf „neu bewerten" oder „gilt ab" — bis dahin: die
    Regel prüfen, BEVOR zum ersten Mal jemand den Rückblick öffnet); ob
    jemand den Rückblick als Blatt oder Datei braucht
  - **Zum Rückblick bewusst so, und zum Wissen:** Was festgeschrieben ist,
    ändert auch eine spätere BERICHTIGUNG eines Aufenthalts nicht mehr — wie
    bei der Jahresmeldung. Der harte Löschweg (`restlosEntfernen`, nur OKUN)
    schreibt vorher nicht fest; er ist für Daten, die es nie hätte geben
    dürfen. Eine Gruppe, die im laufenden oder vergangenen Monat aufgelöst
    wird, verliert die Zuordnung ihrer Tage in diesen beiden Monaten (sie
    werden gezählt und genannt). Und die Adresse des Rückblicks SCHREIBT:
    Der erste Aufruf nach einem Monatswechsel schreibt den Monat fest, der
    aus dem Fenster gefallen ist
  - **Bewusst so, und zum Wissen:** Der Bedarf ist je TAG im Dienstplan, nicht
    je Stunde — der Rechendienst weiß, wie viele Menschen eine Gruppe am Tag
    braucht, nicht, wann. Ob sie zur richtigen Zeit da sind, zeigt die Seite
    „Personalbedarf" im Voraus und der Rückblick hinterher. An Feiertagen und
    in Schließzeiten des Hauses wird kein Bedarf gerechnet; dort gilt für den
    Dienstplan, was vorher galt
  - **Beim Bauen gefunden und NICHT geändert:** Der Rechendienst selbst (ohne
    Regelpaket, oder mit einem Paket, das die Besetzung dem Standort
    überlässt) kennt „unterwegs" nicht — eine Gruppe auf Fahrt bekommt dort
    weiter ihre Mindestbesetzung verlangt. Das war vor Stufe 5 so und ist es
    noch; die Regelpakete der Kitas beachten es (§182). Es gehört in den
    Rechendienst, nicht nebenbei in diese Stufe
- [x] ~~**Stufe 6, erster Teil — das Gruppenbuch**~~ ✅ §326
  - **Die Frage:** Was war gestern in der Gruppe — und letzten Monat? Bis
    hierher zeigte jede Seite nur HEUTE. Unter *Kinder → Gruppenbuch* lässt
    sich jetzt jeder Tag einer Gruppe aufschlagen: wer da war und von wann
    bis wann, wer abgemeldet war, wer fehlte, wann zuletzt durchgezählt
    wurde — und was die Gruppe sich zu dem Tag notiert hat. Je Gruppe und
    Monat dasselbe als **Blatt zum Ausdrucken**: die Anwesenheitsliste, ein
    Zeichen je Kind und Tag, mit Summen und Legende, im Querformat auf einer
    Seite
  - **Ein Stand je Kind und Tag, aus dem, was war.** Anwesend (auch zweimal
    am Tag), Gehzeit fehlt, nur von den Eltern gemeldet (zählt nicht),
    abgemeldet, nicht da. „Nicht da" steht nur an einem **Betreuungstag** —
    nicht am Wochenende, nicht an einem Feiertag, nicht in einer Schließzeit
    des Hauses, nicht an einem Wochentag ohne vereinbarte Zeit, nicht vor
    Beginn der Betreuung. Wer an dem Tag in einer anderen Gruppe gebucht war,
    fehlt hier nicht und steht dort im Buch. Tagesansicht und Monatsblatt
    kommen aus EINER Rechnung
  - **Was es nicht zeigt:** Hinweise zu einem Kind, Abholberechtigte, den
    Grund einer Abmeldung. Wer zurückblättert, braucht sie nicht — sie stehen
    in keiner Antwort dieser Seiten
  - **Die Leitung** schlägt jede Gruppe ihres Hauses auf, zurück bis zum
    Stichtag des Löschkonzepts (davor gibt es nur noch Zahlen, und das Buch
    sagt das, statt jedes Kind als fehlend zu führen). Sie **berichtigt** eine
    Gehzeit, **trägt** einen Aufenthalt **nach**, den niemand gebucht hat
    (Quelle „nachgetragen", auch in der Auskunft an die Eltern), und **klärt**
    eine Meldung der Eltern, die nie jemand bestätigt hat: war da —
    bestätigen, oder war nicht da — entfernen. Alles mit Begründung, alles im
    Protokoll, und **ohne Frist** (Art. 16 DSGVO). Steht die Besetzung des
    Tages im Rückblick schon fest, sagt das Formular, dass sie sich nicht mehr
    mitändert
  - **Die Fachkraft** schlägt das Buch der Gruppe ihres heutigen Dienstes auf
    — eingestempelt, ohne Notausgang, **vierzehn Tage** zurück. Auf ihrer Seite
    „Gruppe" steht es zugeklappt unter der Tagesliste; geladen (und
    protokolliert) wird erst, wenn sie es aufschlägt
  - **Notizen zum Tag:** zur Gruppe, nicht zu einem Kind. Die Gruppe schreibt
    für heute, die Leitung trägt im laufenden und im vergangenen Monat nach.
    Steht der Nachname eines Kindes der Gruppe im Text, fragt das Programm
    nach und speichert erst auf „Trotzdem speichern". Zurückziehen statt
    ändern: die eigene zehn Minuten lang (im Dienst), die Leitung jederzeit
    mit Grund — der Text ist danach gelöscht, die Zeile bleibt. Verschlüsselt
    gespeichert; gelöscht mit den Anwesenheiten desselben Jahres
  - **Im Verzeichnis und im Löschkonzept** steht das Gruppenbuch als eigene
    Zeile — mit den Beschäftigten als Betroffenen, weil an jeder Notiz ein
    Name steht. Die Rechtsgrundlage ist ein Vorschlag
  - **Nebenbei an einer Stelle zusammengeführt:** wann ein Haus nicht offen
    ist (Feiertag, Schließzeit) — der Personalbedarf und das Gruppenbuch
    rechnen es jetzt mit derselben Funktion
  - **Nachgewiesen:** `pruefungen/ah-kita-gruppenbuch.mjs` (169 Checks, in
    eigenen Häusern, mit einer eigenen Rechnung für jede Zelle des
    Monatsblatts), die Browser-Prüfung `browser/kita-gruppenbuch.mjs` (125
    Checks am Rechner und in Telefonbreite, mit Druckbild), 77 neue
    Modultests. Gegenprobe: 192 eingebaute Fehler (82 in der Systemprüfung,
    49 in den Modultests, 61 im Browser) — auf dem endgültigen Stand alle
    gefunden; unterwegs haben sie vier Lücken in den Prüfungen gezeigt
  - **Eigene Fehler in diesem Schritt — und wie sie aufgefallen sind:**
    1. **Das Berichtigen hatte zuerst eine Frist.** Ich hatte es auf den
       laufenden und den vergangenen Monat begrenzt, weil die Besetzung im
       Rückblick danach feststeht. Eine Anwesenheit ist aber ein Datum des
       Kindes, und das Recht auf Berichtigung hat keine Frist (Art. 16 DSGVO).
       Das Programm hätte den Träger nach zwei Monaten daran gehindert, es zu
       erfüllen. Aufgefallen beim Durchdenken, bevor die Oberfläche stand
    2. **Jedes Kind ohne eingetragene Betreuungszeit hätte an jedem Samstag
       und Sonntag „gefehlt"** — und an jedem Feiertag und in jeder
       Schließzeit. Die erste Fassung nahm die Regel der Tagesliste (ohne
       Zeiten gilt jeder Tag); die stimmt für eine Liste, die nur an offenen
       Tagen jemand aufschlägt, und nicht für ein Monatsblatt. Jetzt gilt die
       Regel des Personalbedarfs, und ein Test hält beide gegeneinander
    3. **Wer an dem Tag in einer anderen Gruppe gebucht war, hätte hier
       „gefehlt".** Die erste Fassung las nur die Aufenthalte der eigenen
       Gruppe
    4. **Tage jenseits der Aufbewahrungsfrist ließen sich aufschlagen** — und
       hätten jedes Kind als fehlend gezeigt, weil die Aufenthalte dort schon
       zu Zahlen geworden sind
    5. **Die Browser-Prüfung war beim ersten Lauf grün, und auf den Bildern
       standen sechs Dinge, die nicht stimmten.** Unter „Das Gruppenbuch ist
       geschlossen" stand „Die GruppenLISTE öffnet sich nur im Dienst" (die
       Prüfung hatte nur nach der Überschrift gefragt). Über der Liste stand
       „Beides lässt sich unten berichtigen", auch wenn nur eines offen war.
       Für eine nie bestätigte Meldung der Eltern stimmte der Satz gar nicht:
       „Berichtigen" änderte ihre Uhrzeit, bestätigt war sie danach so wenig
       wie vorher — daraus ist „Klären" entstanden. Auf dem Monatsblatt nahm
       die Namensspalte drei Viertel der Breite. „Aufenthalt nachtragen" stand
       in jeder Zeile so laut wie „Berichtigen". Und der Knopf „Entfernen"
       sagte nicht, was er entfernt
    6. **Das Zurückziehen der eigenen Notiz war nicht an den Dienst
       gebunden** — die eine Stelle im Gruppenbuch, an der „nur im Dienst"
       nicht galt. Geöffnet hat das nichts (die eigene Notiz, zehn Minuten);
       gefunden beim Durchlesen, nicht in einer Prüfung
    7. **In den Prüfungen selbst:** Die Systemprüfung war beim ersten Lauf an
       acht Stellen rot — aus einer einzigen Ursache in ihrer eigenen
       Einrichtung (ein Abholberechtigter ohne Enddatum der Vollmacht), und
       weil drei Aufrufe mit „und" verkettet waren, stand nicht da, welcher
       gescheitert war. Zwei Checks wären am Monatsletzten und in den ersten
       Tagen eines Monats rot geworden, ohne dass am Programm etwas falsch
       wäre. Eine der eingebauten Gegenproben war so gebaut, dass sie
       nichts änderte. Und die Gegenproben haben vier Lücken gezeigt: Ob eine
       Fachkraft die Notiz einer Kollegin in DERSELBEN Gruppe zurückziehen
       kann, war nirgends geprüft (nur über Gruppengrenzen, und dort weist
       schon die Dienstbindung ab); „kein Nachtragen für die Fachkraft" war
       nur für heute geprüft, wo es niemandem angeboten wird; „der Hinweis
       fehlt, wenn die Besetzung nicht feststeht" bei geschlossenem Formular,
       wo er immer fehlt; und fehlte der Reiter ganz, brach die
       Browser-Prüfung ab, statt durchzufallen
    8. **Ein voller Monat mit 26 Kindern brauchte im Druck zwei Seiten** —
       die zweite für die letzten drei Kinder und die Legende. Gemessen im
       Druckbild, nachdem ich die Prüfung um eine volle Gruppe ergänzt
       hatte; am Bildschirm gibt es keine zweite Seite
    9. **Der Wächter für die geprüften Fristen schlug erst im Gesamtlauf der
       Modultests an:** Die neue Datenart „Notizen im Gruppenbuch" stand im
       Katalog, aber ohne hergeleitete Frist. Ich hatte bis dahin nur die
       Tests der Dateien laufen lassen, die ich angefasst hatte
- [x] ~~**Stufe 6, zweiter Teil — die Kinderakte: Zeiten mit Geschichte, der Verlauf, der Abgleich**~~ ✅ §327
  - **Die Frage:** Wie oft war dieses Kind im Oktober da — und war es länger
    da, als vereinbart ist? Das Gruppenbuch (§326) beantwortet das für eine
    Gruppe und einen Tag. Vom Kind aus gab es keinen Ort dafür, und einen
    Abgleich mit der Betreuungszeit konnte es nicht geben, solange eine
    Änderung der Zeiten die alten überschrieb
  - **Die Betreuungszeiten haben eine Geschichte.** Wer in der Akte die Woche
    ändert, sagt, ab wann sie gilt (vorbelegt: heute; rückwirkend geht, für
    später nicht). Die alte Fassung bleibt in der Akte: „galt bis zum Tag
    davor". Das erste Eintragen gilt seit Beginn der Betreuung. Wer am selben
    Tag einen Tippfehler nachbessert, ersetzt die Fassung von eben — sie galt
    keinen Tag. Zwei Fassungen eines Kindes können nicht am selben Tag
    geendet haben; das verweigert auch die Datenbank
  - **Das Gruppenbuch und das Monatsblatt rechnen jetzt mit den Zeiten, die
    an dem Tag galten** — nicht mehr mit denen von heute. Was vor diesem
    Schritt überschrieben wurde, ist weg; das steht dabei
  - **Der Verlauf eines Kindes** (*Kinder → ein Kind → „Anwesenheit
    zeigen"*): ein Monat, Tag für Tag — derselbe Stand und dasselbe Wort wie
    im Gruppenbuch (aus derselben Funktion), von wann bis wann, in welcher
    Gruppe (auch über einen Gruppenwechsel hinweg); daneben, was für den Tag
    vereinbart WAR, und ob das Kind länger da war. Darüber die Summe des
    Monats. Ein Kind ohne Gruppe „fehlt" nicht — es stand in keiner Liste, und
    das steht da. Zugeklappt, bis jemand es aufschlägt; kein Hinweis, kein
    Kontakt, kein Grund einer Abmeldung in der Antwort
  - **Der Abgleich** — zwei Zahlen, weil es zwei Fragen sind: *mehr* (länger
    als die vereinbarte Dauer — die Frage des Vertrags) und *außerhalb* (vor
    oder nach den vereinbarten Uhrzeiten — die Frage des Dienstplans). Wer von
    neun bis drei kommt statt von acht bis zwei, war nicht länger da, aber
    eine Stunde außerhalb. Bis **fünfzehn Minuten** am Tag zählt nichts.
    Gezählt wird nur Bestätigtes; ohne eingetragene Zeiten gibt es nichts
    abzugleichen, und das wird gesagt, nicht als null gerechnet
  - **Je Haus und Monat** (*Kinder → „Länger da als vereinbart?"*, eine Zeile
    über der Liste): die Kinder, die an mindestens einem Tag über der Toleranz
    lagen, die meisten Minuten zuerst. Ein Tipp öffnet die Akte in dem Monat,
    die Anwesenheit aufgeschlagen. Darunter, was die Liste nicht wissen kann:
    Kinder ohne Zeiten, Tage ohne Gehzeit — und dass sie keine Abrechnung ist
  - **Wer es sieht:** nur die Leitung, für ihr Haus; die Träger-Ebene für
    jedes. Keine Fachkraft. Jeder Abruf steht im Zugriffsprotokoll
  - **Was geht, wenn es Zeit ist:** Der tägliche Lauf löscht eine frühere
    Fassung, sobald sie nur noch für Tage jenseits der Aufbewahrungsfrist
    galt; geht ein Kind, gehen seine Fassungen mit
  - **Die Auskunft für Eltern steht jetzt in Worten da** — Namen und Werte
    schreibt der Server, mit der Uhr des Betriebs. Die Arten des
    Zugriffsprotokolls stehen an EINER Stelle, mit den Worten für die Leitung
    und für die Eltern; eine neue Art ohne beide Texte übersetzt nicht
  - **Nebenbei behoben, weil es auf den Bildern zu sehen war:** In der Akte
    am Telefon war das Feld „Gruppe" so schmal, dass der Name der Gruppe nicht
    zu lesen war, und die Zeilen der Wochentage standen nicht in einer Flucht
    (beides seit Stufe 1)
  - **Nachgewiesen:** `pruefungen/ai-kita-kinderakte.mjs` (104 Checks, in
    eigenen Häusern, im vergangenen Monat, mit einer eigenen Rechnung für
    jeden Tag und jede Minute), die Browser-Prüfung
    `browser/kita-kinderakte.mjs` (82 Checks am Rechner, in Telefonbreite und
    auf einem englisch eingestellten Gerät in New York), 114 neue Modultests.
    Gegenprobe: 201 eingebaute Fehler (57 in der Systemprüfung, 88 in den
    Modultests, 56 im Browser) — auf dem endgültigen Stand alle gefunden;
    unterwegs haben sie zwei Lücken in den Prüfungen gezeigt
  - **Eigene Fehler in diesem Schritt — und wie sie aufgefallen sind:**
    1. **Eine Fassung, die keinen einzigen Tag galt, wäre abgelegt worden.**
       Wer am selben Tag die Zeiten ändert und einen Tippfehler nachbessert,
       hätte zwei frühere Fassungen mit demselben „galt bis" in der Akte
       gehabt — und welche von beiden für die Monate davor zählt, hätte an der
       Reihenfolge gehangen, in der die Datenbank sie liefert. Ein eigener
       Test hatte das Falsche sogar festgeschrieben. Aufgefallen beim
       Wiederlesen, vor dem ersten Commit; jetzt verweigert es zusätzlich die
       Datenbank, und gelesen und geprüft wird hinter einer Sperre je Kind
    2. **Für ein Kind, dessen Betreuung erst beginnt, hätten sich gar keine
       Zeiten eintragen lassen.** Das erste Eintragen sollte „seit Beginn der
       Betreuung" gelten — der lag in der Zukunft, und für die Zukunft weist
       das Programm Änderungen ab. Aufgefallen beim Wiederlesen
    3. **Zwei Wochen abgemeldet zählten als vierzehn Tage** — ein Fehler aus
       §326, den erst der Verlauf sichtbar machte, weil er die Summe in Worten
       hinschrieb. Im Gruppenbuch ging die Abmeldung VOR der Frage, ob das
       Kind an dem Tag überhaupt erwartet wurde; im Monatsblatt stand sie
       deshalb auch an beiden Wochenenden. Berichtigt im Buch, auf dem Blatt
       und im Konzept; ein Test hält die Akte und das Buch jetzt Tag für Tag
       gegeneinander
    4. **Die Auskunft für Eltern sprach an einem Dutzend Stellen die Sprache
       der Datenbank** („elternzugang", „abholungGemeldetUm", „Art des
       Zugriffs: kontakte"; über der Meldung „nicht erschienen" stand „Art des
       Zugriffs") — und es wurde mit jeder Stufe mehr, weil die Liste der
       Worte im Bildschirm stand und beim Bauen eines neuen Feldes niemand an
       sie dachte. Dazu schrieb der Browser die Zeitpunkte, in seiner Sprache
       und Zeitzone. Aufgefallen, als mit dem Verlauf ein weiteres Kennwort
       dazukam. Die Worte schreibt jetzt der Server; die Systemprüfung hält
       die Liste der Felder fest und verlangt für jedes einen Namen
    5. **Die Akte rollte beim Öffnen aus dem Abgleich nur halb bis zur
       Anwesenheit** — sie rollte, bevor der Monat geladen war, und weiter als
       bis zu ihrem Ende lässt sich nicht rollen. Meine Prüfung ließ „in der
       oberen Hälfte" gelten und war grün; aufgefallen an der Zahl, die sie
       dazu ausgab (343 Pixel)
    6. **Drei Dinge standen auf den Bildern vom Telefon, die keine Messung
       fand,** weil nichts hinausragte — es sah nur falsch aus: Eine Uhrzeit
       brach nach dem Strich um, die Wochentage standen nicht in einer Flucht,
       im Feld „Gruppe" war nur der Pfeil zu sehen. Für jedes gibt es jetzt
       eine Messung
    7. **In den Prüfungen selbst:** Die Aufräumlisten von fünfzehn
       bestehenden Prüfungen kannten das neue Modell nicht und hätten
       Fassungen ohne Kind zurückgelassen (vor dem ersten Lauf bemerkt). In
       der neuen Systemprüfung standen zwei eigene falsche Erwartungen (ein
       Kind ohne Zeiten übersehen; ein Neujahrstag, dessen Wochentag am Jahr
       hängt). Die Browser-Prüfung fing Anfragen zuerst so ab, dass der Dienst
       im Browser daran vorbeikam; ihre erste Messung für „umbrochen" zählte
       Rechtecke statt Zeilen und hielt jede Uhrzeit für umbrochen. Die
       Gegenproben haben zwei Lücken gezeigt: Ob ein ABGEWIESENER Abruf im
       Zugriffsprotokoll landet, war nur für 401, 403 und 404 geprüft — die
       weist schon das Tor ab; und das Kind der Browser-Prüfung hatte keinen
       Kontakt, ein namenloses Feld der Kontakte konnte auf dem Blatt also gar
       nicht auffallen. Eine Gegenprobe (die Wochentage am Telefon) habe ich
       zweimal so gebaut, dass sie den alten Fehler nicht wiederherstellte
    8. **Ein eigener Test hing an der Stelle im Quelltext** (die Gegenprobe
       zum Löschschritt der Notizen) und schlug an, als ein neuer Löschschritt
       davor dazukam — zu Recht. Er sucht jetzt die Zeile, nicht die Stelle
- [x] ~~**Stufe 6, dritter Teil — die freien Felder des Trägers in der Kinderakte**~~ ✅ §328
  - **Die Frage:** Jeder Träger führt zu einem Kind Angaben, die kein
    Programm vorhersieht — ob es schwimmen darf, bei welcher Kasse es
    versichert ist, ob Fotos erlaubt sind. Ein freies Feld ist schnell gebaut,
    und genau deshalb die Stelle, an der eine Kita-Software Gesundheitsdaten
    sammelt, ohne dass es je jemand entschieden hat. Deshalb gehört zu jedem
    Feld, WER es sieht und WORAUF es beruht
  - **Der Träger legt die Felder an** (*Kita → Einstellungen → Eigene Felder
    in der Kinderakte*) — nur die uneingeschränkte Träger-Ebene, nicht die
    Leitung eines Hauses, keine Bereichsleitung: Ein Feld gilt für alle
    Häuser. Vier Arten (Text, Ja/Nein, Datum, Auswahl), höchstens
    fünfundzwanzig. Die Leitung sieht die Liste und liest dort, wer Felder
    anlegt
  - **Zwei Fragen zu jedem Feld, ausgeschrieben:** *Wer sieht es?* — nur die
    Leitung (vorbelegt) oder auch die Gruppe im Dienst. *Ist es eine besonders
    geschützte Angabe?* (Gesundheit, Religion, Herkunft — Art. 9 DSGVO) —
    dann: Worauf beruht sie? Auf der Einwilligung der Sorgeberechtigten (dann
    gehört zu jedem Eintrag der Tag, an dem sie erteilt wurde) oder auf einem
    Gesetz (dann steht die Vorschrift am Feld). Ein „berechtigtes Interesse"
    gibt es hier nicht
  - **Die Rückfrage:** Klingt ein Feld nach Gesundheit, Religion oder
    Herkunft — dreiundzwanzig Wortstämme, auch hinten im Wort
    („Lebensmittelallergien") — und ist es nicht als besondere Angabe
    angelegt, fragt das Programm nach und bietet BEIDE Antworten an. „Es ist
    keine" legt es so an; im Protokoll steht, dass die Frage gestellt war.
    „Krankenkasse" fragt nicht. Gestellt wird sie einmal — wieder nur, wenn
    sich der Name ändert oder jemand „besonders" abwählt
  - **Die Leitung füllt die Akte** (*Kinder → ein Kind → Weitere Angaben*):
    Neben jedem Feld steht, wer es außer ihr sieht und worauf es beruht.
    Beruht eine Angabe auf der Einwilligung, steht daneben das Feld für deren
    Tag — ohne ihn wird NICHTS gespeichert, auch nichts anderes aus derselben
    Eingabe; das Feld, an dem es liegt, ist hervorgehoben. Verschlüsselt
    gespeichert; im Protokoll steht, WELCHE Felder geändert wurden, kein Wert
  - **Die Gruppe im Dienst** sieht ihre Felder beim Kind, hinter demselben
    Knopf wie die Telefonnummern — er heißt dann „Kontakte und weitere
    Angaben zeigen", und der Abruf wird mit dem Kind festgehalten. Sie
    bekommt Name und Eintrag; nicht die Grundlage, nicht den Tag der
    Einwilligung. In der Gruppenliste steht kein Eintrag
  - **Was feststeht, sobald bei einem Kind etwas eingetragen ist:** die Art,
    ob es eine besondere Angabe ist und worauf sie beruht, und eine
    eingetragene Möglichkeit eines Auswahlfelds. Wird ein Feld für die Gruppe
    geöffnet, gilt das sofort auch für die vorhandenen Einträge — das steht
    im Formular und, mit der Zahl, im Protokoll. Streichen löscht die
    Einträge mit, nach einer Frage mit der Zahl der Kinder
  - **Löschen, Auskunft, Verzeichnis:** Die Einträge gehen mit dem ENDE DER
    BETREUUNG (der tägliche Lauf, im selben Schritt wie der Hinweis für die
    Gruppe) — danach werden keine mehr geführt. In der Auskunft stehen sie
    unter dem Namen des Feldes, mit Grundlage und Tag der Einwilligung. Im
    Verzeichnis steht die Rechtsgrundlage als Rahmen („je Feld vom Träger
    festzulegen"), und die Frist ist als offene FRAGE an den Träger geführt:
    Was in den Feldern steht, weiß nur er
  - **Eine Sperre je Träger** für alles, was Felder anlegt, ändert, streicht
    — und für das Schreiben der Einträge. Unter ihr liest jede Anfrage noch
    einmal, was sie prüft: Wird ein Feld gestrichen, während ein Eintrag dazu
    wartet, wird der Eintrag abgewiesen; entsteht der erste Eintrag, während
    die Änderung der Art wartet, bleibt die Art; wird ein Kind restlos
    entfernt, während ein Eintrag in seine Akte wartet, entsteht keiner. Die
    Oberfläche erholt sich davon — die Akte sagt, dass der Träger ein Feld
    gestrichen hat, lädt neu und behält das Getippte (siehe „Meine eigenen
    Fehler", Nr. 1 und 10)
  - **Nebenbei gefunden und behoben:**
    - **Die Kinderliste zeigte unter „Betreuung beendet" die betreuten
      Kinder**, wenn der Filter umgestellt wurde, während die erste Liste noch
      lud und deren Antwort zuletzt kam. Den Fehler gab es seit Stufe 1;
      aufgefallen ist er, weil die Browser-Prüfung an der Stelle nicht
      wartete. Jetzt zählt die Antwort auf die letzte Auswahl
    - **Das Zugriffsprotokoll untertrieb:** Für die Leitung stand „Kontakte
      eines Kindes geöffnet", auch wenn die ganze Akte geöffnet wurde. Jetzt
      „Akte oder Kontakte eines Kindes geöffnet" — den Eltern stand es in
      der Auskunft schon so
    - **Ein Cent zwischen Bildschirm und Datei — in der Zuschlagsübersicht
      des Lohns, nicht in der Kita.** Der Gesamtlauf war an einer fremden
      Stelle rot: Die Testdaten ergaben am 09.12.2026 zum ersten Mal einen
      Nachtzuschlag von genau einem halben Cent (8,475 €). Bildschirm und
      Übergabedatei nannten beide 8,48 € — die Prüfung verglich aber
      ungerundet mit einer Schwelle von genau 0,005 und schlug an (in der
      anderen Richtung hätte sie geschwiegen). Sie vergleicht jetzt, was
      dasteht. Daneben ein echter Fehler: Die CSV-Datei derselben Seite
      rundete mit `toFixed` die Binärzahl und hätte 8,47 geschrieben — jetzt
      rundet sie wie der Bildschirm
    - **Der Bericht des täglichen Laufs** zeigt je Zahl eine Zeile — aber nur
      für Zahlen, die in einer zweiten Liste von Hand beschriftet sind. Fehlt
      dort eine, löscht der Lauf, und niemand liest es. Seit Stufe 2 wurde
      jede neue Zahl in beide Listen getragen, ohne dass etwas die beiden
      verband; jetzt tut das ein Test
    - **Dass beim Entfernen der Kinderdaten eines Trägers auch die Tabellen
      der Stufen 5 und 6 gehen** — und NUR seine —, prüfte seit §325 nichts
      mehr am laufenden Programm (nur ein Wächter über dem Quelltext). Die
      Prüfung `aa` hinterlegt jetzt je eine Zeile bei zwei Trägern
  - **Meine eigenen Fehler dabei:**
    1. **Die erste Fassung hatte keine Sperre.** Jede Schnittstelle las,
       prüfte und schrieb für sich. Strich der Träger ein Feld im selben
       Augenblick, in dem die Leitung einen Eintrag dazu speicherte, blieb der
       Eintrag ohne Feld liegen — verschlüsselt, in keiner Akte zu sehen und in
       keiner Auskunft genannt; änderte er die Art („noch nichts
       eingetragen"), während der erste Eintrag entstand, stand danach „ja"
       unter einem Datum. Aufgefallen ist es mir nicht in einer Prüfung,
       sondern beim Aufschreiben dessen, was NICHT geprüft ist — als alle
       Gegenproben schon grün waren. Jetzt: eine Sperre je Träger, unter der
       jede Anfrage noch einmal liest, was sie zum Prüfen braucht; siebzehn
       Checks, die die Sperre selbst halten, und fünfzehn Gegenproben dazu
    2. **Gegenproben, die MEHR löschen als das Programm, gegen die
       Entwicklungsdatenbank gefahren — zum zweiten Mal, einen Tag nach der
       eigenen Warnung.** Fünf der Art „wird ein Träger entfernt, gehen die
       Einträge ALLER Träger" haben dort drei Tabellen geleert (frühere
       Betreuungszeiten, Notizen im Gruppenbuch, festgeschriebene Tage).
       Verloren ging nur, was Prüfungen und der tägliche Lauf in der lokalen
       Datenbank hinterlassen hatten — keine gemeinsamen, keine echten Daten.
       Aber eine Warnung im Handbuch schützt nicht, wenn man sie beim Schreiben
       der Liste nicht vor Augen hat: Der Läufer weigert sich jetzt, solche
       Gegenproben gegen eine Datenbank zu fahren, die nicht `therapie_ci_…`
       heißt (`pruefungen/README.md`)
    3. **Dass beim Entfernen eines Trägers die Tabellen der Stufen 5 und 6
       mitgehen, prüfte seit §325 nichts am laufenden Programm** — für fünf
       Tabellen aus drei Schritten hatte ich Abschnitt 14 der Prüfung `aa`
       nicht mehr ergänzt und mich auf den Wächter über dem Quelltext
       verlassen. Der sagt, DASS eine Zeile dasteht, nicht, bei wem sie löscht
    4. **Die Wortliste suchte zuerst nur am Wortanfang** und fand weder
       „Lebensmittelallergien" noch „Vorerkrankungen"; die zweite Fassung
       fragte dann bei „Krankenkasse" nach (der Stamm „krank"), dem häufigsten
       freien Feld überhaupt. Und geprüft waren zuerst sieben der
       dreiundzwanzig Stämme — „Herkunft" hätte jemand streichen können
    5. **Die Rückfrage kam beim Ändern bei jedem Speichern wieder**, auch wenn
       nur die Sichtbarkeit geändert wurde. Eine Frage, die immer kommt, liest
       niemand mehr — sie wird jetzt einmal gestellt
    6. **Zwei Dinge erst auf den Bildschirmfotos gesehen:** Neben der
       Rückfrage standen drei Knöpfe, von denen einer dieselbe Frage noch
       einmal stellte; und in der Akte stand an Feldern ohne Zusatz nicht, wer
       sie sieht
    7. **Lücken in den Prüfungen, die erst die Gegenproben zeigten:** In den
       Modultests vier (siehe 4; dazu: „leer heißt, der Eintrag geht" nur für
       Text geprüft; die Frist nicht als offene Frage festgehalten; die
       Beschriftungen im Bericht des täglichen Laufs an nichts gebunden). In
       der Systemprüfung elf, die ich beim Gegenlesen fand, bevor die Runde
       lief (was beim Ändern nicht mitkommt; „besonders" abwählen; der letzte
       Tag der Betreuung; nur der Tag der Einwilligung berichtigt; eine
       Möglichkeit, die in einem ANDEREN Feld eingetragen ist …), und drei
       danach: Es gab kein Feld der Art „Datum" mit einem Eintrag — bei der
       Gruppe, in der Auskunft und auf dem Blatt eines Kindes mit beendeter
       Betreuung hätte „2027-01-18" stehen können; und fehlten die Angaben in
       der Antwort ganz, STÜRZTE die Prüfung ab, statt rot zu werden. Im
       Browser dasselbe an zwei Stellen (fehlte im Formular die Frage nach der
       Grundlage, wartete die Prüfung auf den Knopf und warf) — und achtzehn
       Dinge, die die erste Browser-Prüfung gar nicht fragte: die ANDERE
       Antwort auf die Rückfrage, das Ändern eines Auswahlfelds, die Grenze
       von fünfundzwanzig, was das Formular nach dem Speichern zeigt, der
       letzte Tag der Betreuung, ohne Netz gespeichert …
    8. **Zwei Gegenproben, die nichts fragten, und drei, die aus dem falschen
       Grund rot wurden.** „Die Leitung eines Hauses legt ein Feld an" öffnete
       eines von zwei Schlössern (Rolle und `nurTraeger`) und blieb zu Recht
       grün — gefragt wird jetzt mit beiden offen. Und „das neue Feld steht
       vor den alten" setzte eine Zahl, die nicht in die Spalte passt: Das
       Anlegen scheiterte, sechzehn Checks wurden rot, die Runde zählte
       „gefunden" — ohne dass die Prüfung je gezeigt hätte, dass sie die
       Reihenfolge bemerkt. Nach dem Umbau auf die Sperre traf es zwei
       weitere. Seither lese ich bei jedem Fund den ersten roten Check
    9. **Die Liste der Felder hielt sich nicht an „die letzte Anfrage
       zählt"** — dieselbe Sorte Fehler, die ich in DIESEM Schritt in der
       Kinderliste gefunden und behoben hatte; in der neuen Karte hatte ich
       sie wieder gebaut. Wer ein Feld anlegte und gleich darauf ein anderes
       strich, konnte das gestrichene wieder in der Liste sehen, wenn die
       erste Antwort zuletzt kam. Aufgefallen, weil eine verspätete Antwort
       eine Prüfung überholte
   10. **Die Oberfläche blieb stehen, wenn ein anderer schneller war.** War
       ein Feld gestrichen, während die Akte offen stand, sagte das Speichern
       nur „Dieses Feld gibt es nicht" — und das Feld stand weiter im
       Formular, jeder Versuch scheiterte gleich. Jetzt lädt die Akte ihre
       Felder neu und sagt, was geschehen ist; die Liste des Trägers ebenso
   11. **Das Zugriffsprotokoll untertrieb** — für die Leitung stand „Kontakte
       eines Kindes geöffnet", auch wenn die ganze Akte geöffnet wurde (das
       war schon vor diesem Schritt so) und, neu, wenn die Fachkraft mit den
       Kontakten die freigegebenen Angaben sah. Jetzt: „Akte oder Kontakte"
   12. **Die erste Fassung der Browser-Prüfung prüfte in das Laden hinein**
       (sie wartete auf die Karte, nicht auf die geladene Liste) und fand vier
       Mal „keine Felder". Dabei fiel der Fehler der Kinderliste auf — durch
       ein Versehen der Prüfung, nicht durch Absicht; jetzt ist es Absicht
   13. **Eine Prüfung mit einer Schwelle am Rundungsrand** — die zur
       Lohnübergabe, von mir in §276 geschrieben: „gleich, wenn der Abstand
       unter einem halben Cent liegt", zwischen einer gerundeten und einer
       ungerundeten Zahl. An genau der Stelle, um die es geht (ein halber
       Cent), prüfte sie das Falsche, in beide Richtungen. Fünf Wochen
       fiel es nicht auf, weil die Testdaten keinen solchen Betrag ergaben
  - **Damals bekannt und nicht behoben — seit §329 behoben:** In der
    Lohnrechnung runden zwei Stellen verschieden. Die Monatsgrundlagen und
    die Übergabedatei runden mit `Math.round(n × 100) / 100`, der Bildschirm
    kaufmännisch. An einem exakten halben Cent können beide um einen Cent
    auseinanderliegen (1,005 € wird 1,00 in der Datei und 1,01 € auf dem
    Bildschirm), und das Ergebnis hängt an der Reihenfolge, in der die Tage
    summiert werden. Heute nannten beide denselben Betrag; die Prüfung meldet
    den anderen Fall jetzt als das, was er ist. Zu tun ist EINE Rundung für
    Abrechnung, Datei und Anzeige — das ändert Beträge um höchstens einen
    Cent und gehört nicht in einen Kita-Commit
  - **Bekannt und NICHT behoben** — es betrifft jede Tabelle seit Stufe 1,
    nicht nur diese: Wird ein irrtümlich angelegtes Kind restlos entfernt,
    während im selben Augenblick jemand einen Kontakt, eine Abmeldung oder
    eine Gruppe dazu speichert, kann eine Zeile ohne Kind liegen bleiben. Für
    die Einträge der freien Felder ist das mit der Sperre ausgeschlossen (und
    geprüft); für die anderen Tabellen steht es als eigener Punkt unten
- [x] ~~**Lohn: zwei Rundungen für denselben Zuschlag**~~ ✅ §329 — erledigt;
      der Eintrag steht beim Lohn (oben, „Lohn — der aktuelle Schwerpunkt").
      Beim Abschluss sind zwei weitere Funde in der Lohnrechnung dazugekommen
      (§331, §332) — sie stehen dort als offen
- [ ] **Eine Zeile ohne Kind — wenn ein Kind restlos entfernt wird, während
      jemand etwas dazu speichert** (§330). `kindRestlosEntfernen` löscht, was zu dem
      Kind gehört, und dann das Kind. Speichert im selben Augenblick jemand
      einen Kontakt, eine Abmeldung oder eine Gruppenzuordnung dazu, kann die
      Zeile NACH dem Löschen entstehen und bleibt dann ohne Kind liegen — in
      keiner Akte, in keiner Auskunft, vom täglichen Lauf nicht erfasst (sie
      ginge erst, wenn der Träger geht). Selten (zwei Menschen, derselbe
      Augenblick, ein irrtümlich angelegtes Kind), aber es wären Namen und
      Nummern Dritter. Für die Einträge der eigenen Felder ist es seit §328
      ausgeschlossen, für die Antworten auf Einwilligungen seit §366 (sie
      entstehen unter derselben Sperre, unter der das Kind entfernt wird —
      am Quelltext gelesen, nicht hergestellt). Für die übrigen Tabellen fehlt es seit Stufe 1; zwei
      Wege: dieselbe Sperre je Kind in jedem Schreibweg — oder der tägliche
      Lauf räumt Zeilen ohne Kind ab. Aufgefallen beim Bau der Sperre in §328.
      Für die Erklärungen der Eltern (§356) ist es ebenfalls ausgeschlossen:
      Alle drei Schreibwege nehmen dieselbe Sperre wie das Entfernen und lesen
      das Kind darin noch einmal (ein Wächter hält es fest)
- [x] ~~**Stufe 7, erster Teil — die Termine der Einrichtung**~~ ✅ §346
  - **Die Frage:** Wann ist der Elternabend, wann fällt die Turn-AG aus, wann
    ist das Haus zu? Bisher stand das auf einem Zettel an der Tür und in einer
    Nachricht, die ein Elternteil gerade nicht gelesen hat
  - **Ein Termin** hat einen Titel, eine Art (Termin, Elternabend, Fest,
    Ausflug, AG), einen Tag — oder mehrere, höchstens 42, für die Ferienfahrt
    —, auf Wunsch Beginn und Ende, einen Ort und eine Beschreibung. Er gilt dem
    ganzen Haus oder einzelnen Gruppen. Er kann sich wiederholen (jede Woche,
    alle zwei Wochen, jeden Monat, jedes Jahr) — immer mit einem Ende,
    spätestens nach zwei Jahren. Ein einzelner Tag einer Serie kann ausfallen;
    er bleibt dann als ausgefallen stehen, statt zu verschwinden
  - **Die Leitung** pflegt die Termine ihres Hauses unter *Kinder → Termine*,
    der Träger die aller Häuser (mit dem Haus an jeder Zeile). Anlegen,
    ändern, einen Tag ausfallen lassen, löschen — alles steht im
    Änderungsprotokoll. Das Haus eines Termins ändert sich nicht
  - **Das Team** liest die Termine seines Hauses auf der Seite „Gruppe" — auch
    außerhalb des Dienstes und ohne Eintrag im Zugriffsprotokoll. Das ist die
    eine Stelle der Edition ohne Dienstbindung, und sie ist Absicht: In einem
    Termin steht nichts über ein Kind, und wann der Elternabend ist, muss man
    am Abend vorher wissen
  - **Eltern** finden „Termine" in ihrer Leiste. Sie sehen, was ihre eigenen
    Kinder betrifft: das ganze Haus und die Gruppe, in der das Kind AM TAG des
    Termins ist (wechselt es im August, gilt ihm ab August der Elternabend der
    neuen Gruppe); nichts nach dem Ende der Betreuung; nichts, was die Leitung
    nur für das Team angelegt hat. An jeder Zeile steht, für welches Kind.
    Gruppennamen verlassen für Eltern den Server nicht, und ihre Anfrage trägt
    nichts, womit sich ein Haus oder eine Gruppe auswählen ließe
  - **Schließzeiten** stehen mit in der Liste — aus der Tabelle, mit der auch
    der Personalbedarf rechnet, und nur zum Lesen
  - **Kein Kind im Text.** Ein Termin gilt einem Haus oder Gruppen; wer an
    einer AG teilnimmt, gehört in die Akte des Kindes. Steht im Titel, im Ort
    oder in der Beschreibung der Nachname eines Kindes des Hauses, fragt die
    Maske nach — dieselbe Regel wie im Gruppenbuch (§326), und sie wiegt hier
    schwerer: Diesen Text lesen die Eltern
  - **Löschkonzept:** Ein Termin wird 365 Tage nach seinem letzten Tag vom
    täglichen Lauf gelöscht, eine Serie 365 Tage nach ihrem letzten
    Vorkommen. Was heute Nacht schon wieder gelöscht würde, wird gar nicht
    erst angenommen. Die neue Datenart steht im Katalog, im Verzeichnis der
    Verarbeitungstätigkeiten und in der Prüfung der Fristen — die Frist ist
    GESETZT, nicht aus einem Gesetz hergeleitet
  - **Technisch:** EINE Zeile je Termin, auch für eine Serie — die Tage
    rechnet `vorkommen` beim Lesen, für Leitung, Team und Eltern aus derselben
    Regel; EINE Stelle nimmt Eingaben an (`terminAnnehmen`), für Anlegen und
    Ändern; EINE Darstellung der Liste für alle drei (`Terminliste`).
    Migration `20261209220000_kita_termine`
  - **Nachweis:** `ak-kita-termine.mjs` (117 Checks — wer schreibt; was
    angenommen wird, jede Regel mit ihrer Grenze; wer was sieht; Serien;
    Ändern und Löschen; kein Kind im Text; die Frist) · im Browser
    `browser/kita-termine.mjs` (54/54 — die Maske der Leitung
    am Rechner und am Telefon, die Serie, die Rückfrage, der Träger mit
    mehreren Häusern, die Fachkraft am Telefon, die Eltern am Telefon) ·
    Modultests `kita-termine.test.ts` (39) · Gegenprobe:
    31 eingebaute Fehler — alle gefunden, jeder am passenden Check; dazu sechs an den Wächtern am Quelltext der Oberflächen, ebenfalls alle gefunden
  - **Eigene Fehler in diesem Schritt:**
    1. **`termine.ts` holte sich eine Hilfsfunktion aus `kinderdaten.ts`** —
       und damit die Datenbank in eine Datei, die auch der Browser lädt. Die
       Maske hätte sich nicht bauen lassen. Bemerkt beim Schreiben der Maske,
       vor dem ersten Bau; jetzt kommt `istTag` aus `auswertung.ts`
    2. **Die Adressteile der neuen Routen standen zuerst in der Schreibweise
       einer neueren Fassung des Gerüsts** (als Versprechen). Hier gilt die
       alte; die Typprüfung hat es gemeldet
    3. **Nach dem Eintrag im Löschkatalog waren drei Wächter rot** — im
       Verzeichnis der Verarbeitungstätigkeiten und in der Prüfung der
       Fristen fehlte die neue Datenart. Gefunden hat es erst der Lauf ALLER
       Modultests, nicht der der neuen Datei
    4. **Der Zeile der Liste fehlte der erste Tag des Termins.** Die Maske
       zum Ändern hätte sich mit dem Tag der angeklickten Zeile gefüllt —
       und beim Speichern den Anfang einer Serie dorthin verschoben. Bemerkt
       beim Schreiben der Maske; jetzt trägt die Zeile `datum`, der Browser
       prüft es an der dritten Zeile einer Serie, ein Wächter hält es fest
    5. **Die neue Prüfung endete zuerst ohne Rückgabewert** — ein roter Check
       hätte den Gesamtlauf grün gelassen. Bemerkt beim Vergleich mit den
       Nachbarprüfungen, vor dem ersten Gesamtlauf
    6. **Die Prüfung war beim ersten Lauf grün (115/115) und hatte zwei
       Lücken**, die erst beim Ausdenken der Gegenproben auffielen: kein
       Elternteil mit Kindern in ZWEI Häusern (die Regel „jedes Kind nur an
       den Terminen seines Hauses" war ungeprüft) und kein fremder Kunde beim
       täglichen Lauf. Beides nachgezogen (117), beides hat danach einen
       eingebauten Fehler gefunden
    7. **Auf einem Bild schien die Seite durch die Maske am Telefon.** Das
       war das Bild (eine Aufnahme der ganzen Seite mit einer Fläche, die am
       Fenster hängt), nicht die Maske — aber gesehen ist nicht gemessen:
       Jetzt misst die Prüfung, dass die Maske deckend ist
    8. **Die erste Messung der Leiste der Eltern („alle Einträge gleich
       hoch") hätte eine zweite Reihe nicht bemerkt.** Jetzt: eine Reihe,
       gleiche Höhe, gleiche Breite — und der eingebaute Fehler dazu wird
       gefunden
    9. **Der Block mit den sechs Wächtern an den Oberflächen lud zuerst gar
       nicht** — er benutzte eine Hilfsfunktion, die nur im Block darüber
       gilt. Der erste Lauf der Datei hat es gezeigt
    10. **Ein neuer Reiter — und eine ältere Prüfung verglich die ganze
       Leiste.** `browser/kita-gruppenbuch.mjs` prüft „Gruppenbuch gleich nach
       Heute", verglich aber bis „Kinder"; mit den Terminen dazwischen wurde
       der Check rot (124/125). Gefunden hat es erst der Lauf auf der frischen
       Kopie — nach der Änderung an der Leiste hatte ich die anderen
       Kita-Prüfungen im Browser nicht laufen lassen. Der Check vergleicht
       jetzt, was sein Name sagt; auf dem fertigen Bau 125/125
  - **Dabei gefunden, NICHT behoben:** Schließzeiten lassen sich in keiner
    Maske eintragen (§347, unten)
  - **NICHT gebaut:** die Abstimmungen (der zweite Teil von Stufe 7); eine
    Nachricht an die Eltern, wenn ein Termin neu ist oder ausfällt; Zu- und
    Absagen; Teilnehmerlisten; ein Kalender zum Abonnieren
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ~~**Stufe 7, zweiter Teil — die Abstimmungen: Regeln, Schnittstellen, Löschkonzept**~~ ✅ §348
  - **Die Frage:** Wer kommt zum Sommerfest, wer backt einen Kuchen, wer fährt
    mit in den Tierpark? Bisher ein Zettel an der Garderobe, auf dem die Hälfte
    fehlt
  - **Noch ohne Oberfläche.** Dieser Schritt ist der Teil, den niemand sieht:
    die Regeln, fünf Schnittstellen, zwei Tabellen, das Löschkonzept. Die
    Maske der Leitung und die Seite der Eltern sind §349 (unten). Geteilt, damit
    nicht wieder Tage uneingecheckt liegen
  - **Eine Abstimmung** hat einen Titel, auf Wunsch eine Beschreibung, einen
    letzten Tag zum Antworten (höchstens ein Jahr voraus) und eine bis zehn
    Fragen. Jede Frage ist zum Ankreuzen — eine Möglichkeit oder mehrere, zwei
    bis zehn Möglichkeiten, auf Wunsch Pflicht. Eine Frage kann an einer
    FRÜHEREN hängen („Was soll es essen?" nur bei „Ja") — auch an einer, die
    selbst eine Folgefrage ist. (Hier stand „eine Stufe tief" — falsch
    beschrieben, berichtigt mit §349.)
    **Kein Freitext**: In einem Textfeld stünden nach einer Woche Allergien
    und Familienverhältnisse. Sie gilt dem ganzen Haus oder einzelnen Gruppen
  - **Die Antwort gehört dem Kind, nicht dem Elternteil:** je Kind und
    Abstimmung EINE Zeile. Zwei Sorgeberechtigte teilen sie sich; es gilt, was
    zuletzt gespeichert wurde, und die andere Person sieht „von einer anderen
    Person beantwortet", ohne zu erfahren, von wem. Die Leitung kann für ein
    Kind eintragen, was ihr an der Tür gesagt wurde — auch nach dem letzten
    Tag; bei den Eltern steht dann „von der Einrichtung eingetragen". Was zu
    einer nicht gestellten Folgefrage mitkommt, wird nicht gespeichert
  - **Wen eine Abstimmung betrifft**, entscheidet EINE Stelle (`betrifft`):
    das Haus des Kindes, seine Gruppe und dass es betreut wird — am Stichtag.
    Der ist heute, solange die Abstimmung läuft, und danach ihr letzter Tag.
    Wechselt ein Kind währenddessen die Gruppe, betrifft sie es nicht mehr;
    seine frühere Antwort bleibt bei der Leitung stehen (als „betrifft das
    Kind nicht mehr"), zählt nirgends mit, und die Leitung kann sie
    zurücknehmen
  - **Nur die Leitung sieht Abstimmungen und Antworten** — die Fachkraft
    bekommt 403, anders als bei den Terminen: In einer Antwort steht etwas
    über ein Kind. Die Liste (nur Zahlen) steht nicht im Zugriffsprotokoll,
    das Öffnen der Antworten schon (neue Art „abstimmung"). Im
    Änderungsprotokoll steht, dass und für welches Kind die Leitung etwas
    eingetragen hat — nicht, was
  - **Eltern** sehen die Abstimmungen, die ein eigenes Kind betreffen, mit dem
    Vornamen des Kindes und der eigenen Antwort — keine Gruppe, kein Haus,
    keine Zahlen, keine Antworten anderer. Sie antworten und nehmen zurück,
    solange die Abstimmung läuft; danach 409 mit dem Hinweis auf die
    Einrichtung. Gefragt wird wie überall von den eigenen Kindern aus
  - **Ab der ersten Antwort stehen Fragen und Gruppen fest** (409 mit dem
    Grund „hat_antworten") — sonst stünde eine Antwort unter einer Frage, die
    so nie gestellt wurde. Titel, Beschreibung und der letzte Tag bleiben
    änderbar, auch um eine beendete Abstimmung wieder zu öffnen. Das Haus
    ändert sich nie. Löschen nimmt die Antworten mit
  - **Kein Kind im Text:** Steht in Titel, Beschreibung, einer Frage oder
    einer Möglichkeit der Nachname eines Kindes des Hauses, kommt 409 mit dem
    Namen; mit „trotzdem" wird gespeichert
  - **Die Frist:** 90 Tage nach dem letzten Tag löscht der tägliche Lauf die
    Abstimmung mit ihren Antworten (gesetzt, nicht hergeleitet — kürzer als
    bei den Terminen, weil hier Angaben über Kinder stehen). Vorher gehen die
    Antworten eines Kindes mit ihm (am Ende seiner Aufbewahrung und beim
    restlosen Entfernen), alle mit dem Träger. In der Auskunft über ein Kind
    stehen sie in Worten: der Titel, jede Frage mit dem Angekreuzten, wer es
    eingetragen hat (Eltern oder die Einrichtung) und wann — kein Konto
  - **Eine Sperre je Träger** (`kita-abstimmungen`) um jedes Schreiben: Eine
    Antwort wird an den Fragen geprüft, die in diesem Augenblick gelten, und
    entsteht nicht mehr, nachdem Abstimmung oder Kind gegangen sind
  - **Nachweis:** `al-kita-abstimmungen.mjs` (131 Checks, eigene Häuser,
    Gruppen, Kinder und Konten), 83 Modultests in `kita-abstimmung.test.ts`
    (Regeln, Auszählung, Stichtag, Wächter am Quelltext der Schnittstellen
    und des Löschkonzepts); 33 eingebaute Fehler, alle gefunden. Auf einer
    frischen Kopie mit leerer Datenbank: 115 Migrationen, Bauen sauber,
    3811/3811 in 83 Prüfungen im Produktionsmodus. **Danach wurde der
    Container neu gestartet** — die Browser-Prüfungen der bisherigen Seiten
    hatten gerade begonnen. Die Arbeit lag noch da; eingecheckt ist sofort,
    die Browser-Prüfungen sind danach gelaufen (Nachtrag)
  - **Eigene Fehler:**
    1. **Ab der ersten Antwort ließ sich an einer Abstimmung nichts mehr
       ändern — auch nicht der Titel.** Ob die Fragen dieselben geblieben
       sind, verglich ich über `JSON.stringify`; die eine Fassung kommt aus
       der Eingabe, die andere aus der Datenbank, und die gibt die Felder
       eines gespeicherten Objekts in ihrer eigenen Reihenfolge zurück. Die
       Zeichenketten waren nie gleich. **Der Modultest dazu war grün** — er
       verglich zwei Fassungen, die beide aus der Eingabe kamen. Gefunden
       hat es der erste Lauf der Systemprüfung. Jetzt Feld für Feld, mit
       einem Modultest, der die Felder umstellt
    2. **Dieselbe Annahme stand elfmal in der Prüfung selbst** (gespeicherte
       Fragen und Antworten über `JSON.stringify` verglichen): rot, obwohl
       richtig gespeichert war. Sie vergleicht jetzt ohne Rücksicht auf die
       Reihenfolge der Felder
    3. **Eine falsche Erwartung:** Ich prüfte, dass Eltern die beendete
       Abstimmung noch für ein Kind sehen, dessen Betreuung gestern endete.
       Sie sehen zu diesem Kind nichts mehr — ihr Zugang endet mit der
       Betreuung, wie überall. Die Regel vom Stichtag ist jetzt dort
       geprüft, wo sie gilt: bei der Leitung
    4. **Eine Antwort, die zu sehen, aber nicht wegzubekommen war.** Betraf
       eine Abstimmung ein Kind nicht mehr, bekam auch die Leitung beim
       Zurücknehmen „betrifft das Kind nicht" — die Zeile stand in ihrer
       Liste, hielt die Fragen fest und ging nur mit der ganzen Abstimmung.
       Gefunden beim Gegenlesen vor den Gegenproben, nicht von einer
       Prüfung. Die Leitung kann jetzt zurücknehmen, was dasteht (Eltern und
       das Nachbarhaus nicht; wo nichts dasteht, bleibt es bei 400)
    5. **Mein erster Check dazu hätte den Grund nicht bewiesen:** „Solange
       diese Antwort dastand, waren die Fragen fest" — an einer Abstimmung,
       zu der es noch eine zweite Antwort gab. Vor dem ersten Lauf bemerkt;
       jetzt an einer Abstimmung, zu der es NUR diese Antwort gibt
    6. **Ein Wächter war rot, die ganze Runde der Gegenproben lang.** Nach
       der Änderung aus 4 ließ ich Systemprüfung und Typprüfung laufen, nicht
       die Modultests — ein Wächter, der den Quelltext dieser Funktion
       festhält, passte nicht mehr. Mein Lauf der Gegenproben zeigte von den
       Modultests nur die ERSTE rote Zeile; die schon rote blieb darunter
       verborgen. Aufgefallen beim Gesamtlauf der Modultests vor der
       frischen Kopie. Der Lauf verlangt jetzt eine grüne Grundlinie und
       zeigt alle roten Zeilen; die beiden Gegenproben sind wiederholt
    7. **Gegenproben, erste Runde: einer nicht gefunden, zwei am falschen
       Check.** Nicht gefunden: die Zahl „beantwortet" in der LISTE zählte
       im eingebauten Fehler auch, wen es nicht mehr betrifft (geprüft war
       nur die Auszählung). Am falschen Check: „der Stichtag ist immer
       heute" fiel an Karls Gruppenwechsel auf statt am Check zum Stichtag;
       der Fehler aus 1 fiel am Check der Sperre auf, weil der beim Ändern
       eine Abstimmung MIT Antworten nahm. Alle drei nachgezogen und
       wiederholt
    8. **Der erste Lauf der Prüfung ging gegen den falschen Server.** Vom
       letzten Lauf auf der frischen Kopie lief noch deren Server auf Port
       3000 (mein `pkill` traf den Prozessnamen nicht); der
       Entwicklungsserver wich still auf 3001 aus, und die Prüfung meldete
       sich an der Datenbank der Kopie an — 401. Seither: Prozess über seine
       Nummer beenden und nachsehen, dass der Port frei ist
    9. **Zwei Fehler in den neuen Modultests**, beim ersten Lauf: Die Tests
       an den Grenzen änderten die Frage, an der die Folgefrage hängt (und
       wurden zu Recht abgelehnt); eine Liste verbotener Wörter traf den
       Namen eines Feldes
    10. **In `pruefungen/README.md` fehlte `ak` seit §346 in der Zeile
       „braucht `seed:kita`".** Mit diesem Schritt nachgetragen
  - **Dabei gefunden, NICHT behoben:** Ein gelöschter Standort lässt die
    Daten seiner Kinder liegen (§350, unten)
  - **NICHT gebaut:** die Oberfläche (sie kam mit §349); Freitext; eine Nachricht an die
    Eltern bei einer neuen Abstimmung oder vor dem letzten Tag; Ergebnisse
    für Eltern; anonyme Abstimmungen
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ~~**Stufe 7, dritter Teil — die Abstimmungen: die Seite der Leitung und die der Eltern**~~ ✅ §349
  - **Die Frage:** §348 hat die Regeln und den Server gebaut — zu sehen war davon nichts
  - **Die Leitung** hat unter *Kinder* einen Reiter „Abstimmungen", gleich hinter
    den Terminen. Die Liste zeigt je Abstimmung, für wen sie gilt, bis wann
    sie läuft und „x von y Kindern beantwortet". Die Maske stellt die Fragen
    zusammen: Eine Frage mit „Ja" und „Nein" steht schon da; Möglichkeiten und
    Fragen lassen sich dazu- und wegnehmen, „eine Antwort" oder „mehrere",
    Pflicht oder freiwillig, und ab der zweiten Frage „nur bei … auf Frage n".
    Liegt eine Antwort vor, sind Fragen und Gruppen gesperrt, und es steht da,
    warum
  - **„Antworten ansehen"** zeigt die Auszählung (Zahl und Balken je
    Möglichkeit; bei einer Folgefrage, bei wie vielen sie gestellt war) und je
    Kind eine Zeile: Gruppe, Antwort in Worten, von wem sie stammt. Dort trägt
    die Leitung für ein Kind ein — mit demselben Formular wie die Eltern — und
    nimmt zurück
  - **EIN Eintrag im Zugriffsprotokoll je Öffnen.** Die Antworten werden
    einmal geladen; was die Leitung danach einträgt, rechnet die Seite selbst
    nach, mit derselben Auszählung wie der Server. Zehn Zettel von der Tür
    wären sonst elf Zeilen im Protokoll. Im Browser gemessen
  - **Eltern** haben in ihrer Leiste einen vierten Eintrag, „Abstimmungen". Je
    Abstimmung eine Karte, darin je Kind ein Formular oder die Antwort in
    Worten, mit ihrer Herkunft („Ihre Antwort", „von einer anderen
    sorgeberechtigten Person", „von der Einrichtung für Sie eingetragen"). Die
    Folgefrage erscheint erst mit der Antwort, an der sie hängt. Nach dem
    letzten Tag: kein Formular, kein Knopf, und der Hinweis, in der
    Einrichtung Bescheid zu sagen
  - **Der Punkt an „Abstimmungen":** Solange eine läuft, zu der für eines der
    eigenen Kinder die Antwort fehlt, steht an dem Eintrag ein roter Punkt
    (für Vorlesende: „2 warten auf Ihre Antwort"). Das ist alles, was Eltern
    auf eine neue Abstimmung hinweist — eine Nachricht geht weiterhin nicht
    hinaus. Er geht aus, sobald die letzte Antwort gegeben ist, ohne
    Seitenwechsel
  - **Formular und Server rechnen dasselbe.** Welche Frage gestellt ist,
    steht an EINER Stelle (`gestellteFragen` in den Regeln); das Formular
    zeigt danach an und sendet nur, was zu einer gestellten Frage angekreuzt
    ist. Geprüft an einer Kette aus drei Fragen: alle 54 Kombinationen von
    Kreuzen — was das Formular sendet, nimmt der Server an, und was er
    speichert, ist genau das Gesendete
  - **Zurücknehmen fragt erst nach** — in der Zeile, nicht in einem zweiten
    Dialog. Bei einer Antwort der Eltern steht in der Rückfrage der Leitung,
    dass sie nicht benachrichtigt werden
  - **Eine Abstimmung für eine Gruppe, die es nicht mehr gibt:** Liste und
    Maske sagen es. Wer nur den Titel berichtigt, macht daraus nicht
    stillschweigend eine für das ganze Haus — die Maske schickt die Zuordnung
    zurück, wie sie war; entfernen lässt sie sich mit einem eigenen Knopf
  - **Der Träger mit mehreren Häusern** wählt das Haus über der Liste und in
    der Maske; wechselt er es in der Maske, wandert ein Kreuz an einer Gruppe
    nicht mit
  - **Ohne Netz** wird eine Antwort NICHT gemerkt und nachgereicht (anders als
    die Meldung an der Tür, §313): Sie gilt den Fragen, wie sie in dem
    Augenblick dastehen. Es steht da, dass es nicht ging; die Kreuze bleiben
    — auch wenn die Seite sich danach nicht auffrischen kann: Dann steht über
    den Karten, dass es der Stand von vorhin ist (Nachbesserung, eigener
    Fehler 9). Nur wenn der Server den Zugang ablehnt, verschwindet, was
    dastand
  - **Geändert an Bestehendem:** Die Leiste der Eltern hat vier statt drei
    Einträge (unter 400 Pixeln Breite mit kleinerer, engerer Schrift); bei der
    Leitung steht ein neunter Reiter. Die Browser-Prüfung der Termine und ihr
    Wächter hielten die alte Zahl fest und sind nachgezogen
  - **Was ich dabei falsch gemacht habe — zehn Dinge:**
    1. **„Eine Folgefrage eine Stufe tief" war falsch beschrieben** — hier, im
       Konzept, in `DEINE-LISTE.md` und im Text des Commits zu §348. Die
       Regeln haben die Tiefe nie begrenzt, nur die Richtung (eine FRÜHERE
       Frage). Aufgefallen, als das Formular eine Kette richtig ein- und
       ausblenden musste. An den drei Stellen berichtigt, die Kette ist jetzt
       geprüft; der Text des Commits lässt sich nicht mehr ändern
    2. **„Abstimmungen" ragte auf einem 320 Pixel schmalen Telefon um einen
       Pixel aus seiner Spalte.** Gefunden von der Messung der neuen
       Browser-Prüfung in ihrem ersten Lauf. Die Schrift der Leiste ist unter
       400 Pixeln jetzt 11 Pixel groß und enger gesetzt
    3. **Eine Fehlermeldung blieb in der Maske stehen, nachdem die Eingabe
       berichtigt war** — unter einem richtigen Titel stand weiter, er sei zu
       kurz. Gesehen auf einem Bild der Browser-Prüfung, nicht von einem Check
       gefunden. Behoben; ein Check hält es jetzt fest
    4. **Zurücknehmen war ein einziger Klick** — auch für die Leitung an einer
       Antwort der Eltern, die davon nichts erfahren. Bemerkt beim Gegenlesen
       vor dem Einchecken. Jetzt mit Rückfrage, an beiden Stellen
    5. **Zwei Fragen mit demselben Text hätten in der Anzeige der Antwort
       denselben Schlüssel bekommen.** Bemerkt beim Gegenlesen; die Anzeige
       zählt jetzt nach der Stelle
    6. **Ein Wächter zählte nur EINE Schreibweise.** „Die Antworten werden
       einmal je Öffnen geladen" prüfte ich an der Zeile mit `a.id` — ein
       zweites Laden mit `detail.abstimmung.id` hätte er übersehen. Bemerkt
       beim Aufschreiben der Gegenprobe dazu; er zählt jetzt jedes Lesen einer
       einzelnen Abstimmung
    7. **Ein Check las zu früh:** Der Punkt in der Leiste kommt mit einer
       eigenen Anfrage, einen Augenblick nach den Karten — in einem von vier
       Läufen war der Check rot. Er wartet jetzt auf den Punkt
    8. **Mein Abschnitt zum Träger ging zuerst an die falsche Adresse**
       (`/admin/kita` statt `/company/kita`): sechs rote Checks im ersten
       Lauf — und einer, der grün blieb, obwohl die Seite nicht die erwartete
       war („… stehen nicht mehr da" stimmt auf jeder Seite). Er ist die
       Gegenprobe zu einem Check, der dort rot war
    9. **Scheiterte das Auffrischen, verschwand bei den Eltern das Formular
       samt Kreuzen hinter der Fehlermeldung** — bis „Noch einmal versuchen"
       durchging. Verloren war nichts, aber „die Kreuze bleiben" stimmte
       gerade dann nicht, wenn das Netz wackelt. **Eingecheckt mit `54e42d2`,
       gefunden erst danach:** In der Runde der Gegenproben war ein Check
       rot, der mit dem eingebauten Fehler nichts zu tun hatte („wieder im
       Netz — das Kreuz steht immer noch da"), in einem von zehn Läufen. Er
       hing an einer festen Wartezeit und damit am Zufall — und hat nur
       deshalb etwas gefunden. Jetzt bleibt stehen, was dastand; nur eine
       Ablehnung des Servers (nicht angemeldet, kein Zugang) räumt es weg.
       Die Prüfung stellt beide Fälle her, statt zu warten. **Und dabei gleich
       der nächste:** Mein erster Versuch, den Fall herzustellen, war selbst
       dreimal rot, ohne dass an der Seite etwas falsch war — ich wollte die
       Anfrage abfangen, sie läuft aber über den Service Worker, an dem das
       Abfangen vorbeigeht. Jetzt bleibt das Netz aus und der Seite wird
       „wieder da" gemeldet; die Ablehnung kommt echt vom Server
   10. **Die Browser-Prüfung verlor auf einer ganz frischen Datenbank ihr
       eigenes Elternkonto.** Sie legte die Konten der Eltern an, BEVOR sie
       die Übersicht aufrief — und dieser Aufruf stößt einmal am Tag das
       Aufräumen an, das jedes Elternkonto ohne Kind entfernt. Auf der
       frischen Kopie nahm es den Vater mit, seine Anmeldung scheiterte
       dreimal, die Prüfung brach ab. Am Programm ist daran nichts falsch: Ein
       solches Konto entsteht sonst nur zusammen mit seiner Verknüpfung.
       Aufgefallen erst, als die Prüfung ALLEIN gegen eine frische Kopie lief
       — im großen Lauf davor war an dem Tag schon aufgeräumt. Drei ältere
       Prüfungen warten genau deshalb auf das Aufräumen; hier hatte ich es
       vergessen, und bei den Terminen (§346) und der Tür (§313) fehlte es
       ebenso. An allen dreien nachgezogen: erst abwarten, dann die Konten
  - **NICHT gebaut:** eine Nachricht bei einer neuen Abstimmung oder vor dem
    letzten Tag; Ergebnisse für Eltern; Freitext; Antworten ohne Netz; die
    Fachkraft sieht weiterhin nichts
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ~~**Stufe 7, vierter Teil — der feste Heimweg und die Geburtstage**~~ ✅ §351
  - **Die Frage:** Was muss die Gruppe an einem Tag über ein Kind wissen, das
    nicht in der Tagesliste steht? Zwei Dinge aus dem Vergleich mit HortPRO:
    wann ein Kind allein geht oder früher abgeholt wird („Alleingeher",
    „Mittagskind"), und wer Geburtstag hat
  - **Der feste Heimweg** ist eine Vereinbarung je Kind und Wochentag: eine
    Uhrzeit, „geht allein" oder „wird abgeholt", auf Wunsch ein Hinweis für
    die Gruppe (höchstens 120 Zeichen, verschlüsselt — darin stehen Namen
    Dritter). Neue Tabelle `KindHeimweg` (Migration 116). Er heißt nicht
    „Gehzeit": Das Wort ist für die gebuchte Uhrzeit vergeben (Gruppenbuch,
    Abgleich)
  - **Die Leitung trägt ein**, in der Akte unter „Fester Heimweg": Die Zeilen
    sind die Betreuungstage des Kindes; Uhrzeit, Art und Hinweis erscheinen
    mit dem Haken; darunter steht in Worten, was nach dem Speichern gilt.
    Gespeichert wird die ganze Woche — was nicht mitkommt, gilt nicht mehr;
    was sich nicht geändert hat, bleibt dieselbe Zeile, mit dem Tag ihrer
    Eintragung. Im Protokoll stehen die geänderten Tage, nicht die Werte.
    Fachkraft und Eltern dürfen es nicht (403); nach dem Ende der Betreuung
    nimmt die Schnittstelle nichts mehr an (409)
  - **Die Gruppe sieht nur den Eintrag von heute:** über der Liste „Wer geht
    wann" (nach Uhrzeit; zuerst fünf Zeilen, darunter ALLE fälligen — auch
    wenn es mehr sind und auch wenn fünf frühere Kinder noch gar nicht da
    sind), an der Zeile des Kindes und auf seinem Blatt. Bei „allein" für
    heute ist „… geht allein" die erste, große Antwort; sonst bleibt der
    kleine Knopf, mit dem Satz, dass es für heute nicht eingetragen ist —
    nur bei Trägern, die überhaupt Heimwege führen
  - **Kein Riegel:** Auch ohne Eintrag lässt sich ein Kind als allein
    gegangen buchen, und mit Eintrag einer abholenden Person übergeben.
    Gesetzt, nicht erfragt (`DEINE-LISTE.md`)
  - **Die Uhr läuft, ohne dass die Liste abgerufen wird.** Jeder Abruf steht
    im Zugriffsprotokoll; eine Liste, die alle zwanzig Sekunden fragt,
    schriebe an einem Nachmittag Hunderte Zeilen. „Jetzt" rechnet deshalb der
    Browser vom Stand des Servers aus weiter (die Uhr des Geräts braucht
    nicht zu stimmen). Im Browser gemessen: die Uhr 31 Minuten vor — ein Kind
    wird fällig, im Protokoll steht keine Zeile mehr; ein späteres Kind
    bleibt „später". Nach jedem Abruf gilt wieder die Uhrzeit des Servers
  - **Geburtstage:** Die Gruppe sieht heute und sieben Tage voraus (über der
    Liste, an der Zeile, auf dem Blatt), die Leitung in ihrer Übersicht
    vierzehn — „wird 5", nie das Geburtsdatum; es steht in keiner Antwort an
    die Gruppe. Wer am 29. Februar geboren ist, steht ohne Schalttag am
    1. März da — so rechnet das Programm überall das Alter
  - **Eltern** sehen bei ihrem Kind die Woche, in Worten, nur lesend — mit
    dem Satz, dass nur die Einrichtung es ändern kann
  - **Datenschutz:** im Löschkonzept (gelöscht mit dem Ende der Betreuung —
    der tägliche Lauf meldet „Feste Heimwege gelöscht" —, mit dem Kind und
    mit dem Träger), in der Auskunft (Abschnitt „Der feste Heimweg", in
    Worten), im Verzeichnis (Zweck, Empfänger; die Rechtsgrundlage ist ein
    Vorschlag) und in der Fristenprüfung (Stand „klären": Eine
    Aufbewahrungspflicht für die Eintragung habe ich nicht gefunden; offen
    ist, ob frühere Fassungen bleiben sollen)
  - **Geändert an Bestehendem:** Die Übersicht der Leitung liest das
    Geburtsdatum mit und gibt bei den Kindern ohne Gruppe deshalb
    ausdrücklich nur vier Felder heraus (Fehler 1); die Tagesliste trägt je
    Kind `heimweg` und `geburtstag`, die Antwort der Gruppenliste
    `mitHeimweg`; die Akte liefert die Woche mit; die Seite der Eltern auch
  - **Was ich dabei falsch gemacht habe — neun Dinge:**
    1. **Die Übersicht der Leitung hätte das Geburtsdatum herausgegeben.**
       Für die Geburtstage liest sie es jetzt mit — und reichte die Kinder
       ohne Gruppe als ganzen Datensatz durch. Bemerkt beim Gegenlesen („wer
       bekommt diese Zeilen?"), bevor etwas lief. Jetzt vier Felder,
       ausdrücklich; ein Wächter am Quelltext und ein Check an der
       Schnittstelle halten es fest
    2. **Fünf Wächter des Datenschutzes waren rot, bevor ich nachgetragen
       hatte:** Die neue Tabelle stand nicht im Katalog der Kinder-Modelle
       und hatte weder eine geprüfte Frist noch einen Eintrag im Verzeichnis.
       Dafür sind sie da. Nachgetragen, bevor etwas eingecheckt war
    3. **Zwei falsche Erwartungen in den eigenen Prüfungen** — beide im
       ersten Lauf rot, beide Male hatte das Programm recht. „Kommen"
       antwortet 201, nicht 200. Und nach einer Buchung lädt die Liste neu:
       Dann gilt wieder die Uhrzeit des Servers, und das Kind, das nur durch
       die vorgestellte Uhr fällig war, ist es nicht mehr. Das zweite ist
       jetzt ein eigener Check
    4. **Am Telefon stand in der Akte „wird abgel".** Wochentag, Uhrzeit und
       Auswahl standen in einer Zeile; für die Auswahl blieben gut hundert
       Pixel. Gesehen auf dem Bild, nicht in der Prüfung: Die las den WERT
       der Auswahl, und der stimmt auch abgeschnitten. Jetzt hat die Auswahl
       am Telefon ihre eigene Zeile, und die Prüfung misst die Breite des
       Wortes gegen den Platz
    5. **Auf dem nächsten Bild war der Platzhalter des Hinweises mitten im
       Wort zu Ende.** Gekürzt, und ebenso gemessen
    6. **In „Wer geht wann" brach am Telefon jeder Name nach dem Vornamen
       um**, weil „noch nicht da" und „gegangen" neben ihm standen. Sie
       stehen jetzt darunter. Gesehen auf dem Bild; eine Messung dazu gibt
       es nicht
    7. **„Alle fälligen stehen immer da" hatte keinen Test, der es hielt.**
       Die Regel stand in der Gruppenliste selbst, prüfbar nur im Browser —
       und dort ist das fällige Kind immer auch das früheste: Ein schlichtes
       „die ersten fünf" wäre grün geblieben. Aufgefallen beim Entwerfen der
       Gegenproben. Die Regel steht jetzt bei den übrigen (`heimwegeZuerst`),
       mit drei Tests
    8. **Die Runde der Gegenproben hat sich selbst vergiftet.** Eine Probe
       lässt das Programm beim restlosen Entfernen eines Kindes den Heimweg
       vergessen. Die Prüfung fand das — aber die Zeile ohne Kind blieb
       liegen: Das Aufräumen der Prüfung sucht nach den Kindern der eigenen
       Häuser, und dieses Kind gab es nicht mehr. Die fünfzehn Proben danach
       waren alle an der Ausgangslage rot — „gefunden", aus dem falschen
       Grund. Aufgefallen am ersten roten Check, den ich bei jedem „gefunden"
       lese. Beide Prüfungen räumen solche Zeilen jetzt beim START weg und
       sagen es (nicht am Ende — dort soll der Endzustand sie sehen); der
       Läufer fährt je Gruppe eine Grundlinie und hält an, wenn die
       Ausgangslage rot ist. Die sechzehn sind wiederholt
    9. **Ein Satz der Akte blieb stehen, nachdem der Haken weg war.** Steht
       ein Eintrag an einem Tag ohne Betreuung, sagt die Maske: „… der
       Eintrag zeigt sich nur, wenn das Kind an dem Tag trotzdem da ist."
       Der Satz stand auch noch da, wenn der Tag abgehakt war — über einen
       Eintrag, den es nach dem Speichern nicht mehr gibt. Bemerkt beim
       Gegenlesen vor dem Einchecken, als der Gesamtlauf auf der Kopie schon
       lief. Behoben, ein Check und eine Gegenprobe dazu; die Kopie danach
       neu gebaut und die zwei Browser-Prüfungen der Akte dort wiederholt —
       der Gesamtlauf an den Schnittstellen lief auf dem Stand davor (siehe
       „Nachweisstand")
  - **NICHT gebaut:** wer an einem Termin teilnimmt (§353) und eine Nachricht
    an die Eltern (§354); das Einreichen durch die Eltern mit Unterschrift
    (gebaut mit §356, der Serverteil); eine Geschichte des Heimwegs und ein „gültig ab"; WIE ein Kind
    gegangen ist (die Buchung unterscheidet „allein, wie vereinbart" nicht
    von „ohne Angabe"); ein Hinweis, wenn die Uhrzeit außerhalb der
    Betreuungszeit liegt (bewusst — er schlüge bei jedem Hortkind mit AG
    an); eine Erinnerung mit Ton oder Mitteilung; Geburtstage für Eltern
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ~~**Stufe 7, fünfter Teil — wer an einem Termin teilnimmt (die AG)**~~ ✅ §353
  - **Die Frage:** Ein Termin galt bisher immer allen, für die er gedacht ist
    — dem Haus oder den angekreuzten Gruppen. Die Schach-AG am Dienstag
    betrifft aber sieben Kinder aus drei Gruppen: Wer steht darauf, wer sieht
    das, und wohin schickt die Gruppe wen?
  - **Am Termin steht ausdrücklich, wen er betrifft:** „alle" (wie bisher)
    oder „nur ausgewählte Kinder" — dann führt er eine Teilnehmerliste
    (`KitaTermin.teilnahme`, Tabelle `KindTerminTeilnahme`, Migration 117).
    Nicht aus der Liste abgeleitet: Eine AG mit leerer Liste betrifft
    niemanden, nicht plötzlich wieder alle
  - **Die Liste** führt die Leitung (oder der Träger) in einem eigenen
    Dialog: die Kinder des Hauses nach Gruppen, gespeichert als Ganzes unter
    der Sperre des Trägers (dieselbe wie beim täglichen Aufräumen); geprüft
    wird, wer neu dazukommt. Sie gilt für die ganze Serie. Das Öffnen steht
    im Zugriffsprotokoll (neue Art `teilnahme`), im Änderungsprotokoll stehen
    Zahlen, keine Namen
  - **Wer was sieht:** die Leitung die Liste; das Team in der Liste der
    Termine nur die Zahl; die Gruppe in ihrer Tagesliste die eigenen Kinder,
    die HEUTE hingehen (oben, an der Zeile, auf dem Blatt — ohne Abgemeldete,
    ohne ausgefallene Tage); Eltern den Termin nur, wenn ihr Kind
    daraufsteht („Mia nimmt teil"), ohne Zahl und ohne andere Kinder
  - **Löschen:** mit dem Ende der Betreuung (täglicher Lauf), mit dem Termin
    (gelöscht, oder 365 Tage nach seinem letzten Tag — die Liste VOR dem
    Termin), bei „zurück auf alle" (die Maske warnt vorher), mit einem
    irrtümlich angelegten Kind, mit dem Träger. Katalog, Verzeichnis,
    Fristenprüfung und Auskunft („Teilnahme an Terminen", in Worten) sind
    nachgezogen — die fünf Wächter waren vorher rot, wie sie sollen
  - **Eigene Fehler — alle vor dem Einchecken bemerkt:**
    1. Die erste Regel „wer auf die Liste kann" hätte ein Kind zugelassen,
       das erst NACH dem letzten Tag eines vergangenen Termins in die
       Betreuung kam. Bemerkt beim Schreiben der Modultests
    2. Die Zeile „wohin das Kind heute geht" war einzeilig mit drei Punkten:
       Am Telefon wären Uhrzeit und Ort abgeschnitten worden. Bemerkt beim
       Schreiben der Messung; sie bricht jetzt um, und eine Gegenprobe (B10)
       hält es fest
    3. Die Browser-Prüfung war im ersten Lauf an fünf Stellen rot — jedes Mal
       ihr eigener Fehler: zu früh gelesen (die Marke stand schon da, mit dem
       alten Text), der Dialog zum Löschen trägt kein `role="dialog"` (§355),
       und in der Übersicht ist immer nur EINE Gruppe aufgeklappt
    4. `ak-kita-termine` hält fest, welche Felder Eltern bekommen. Mit dem
       neuen Feld `teilnahme` war sie im Nachbarlauf rot — vorher hatte ich
       sie nicht laufen lassen. Die Feldliste ist nachgetragen; die ZAHL der
       Teilnehmer steht bewusst nicht darin
    5. Die Gegenprobe N20 blieb grün: Dass eine unverändert gespeicherte
       Liste NICHT als Änderung im Protokoll steht, prüfte nichts. Ein Check
       ist ergänzt (57 statt 56), die Probe danach gefunden
    6. Ein Check der Browser-Prüfung hieß „(Ausgangslage)", prüfte aber die
       Sache selbst — zwei Gegenproben fielen genau dort auf. Umbenannt
  - **NICHT gebaut:** Anwesenheit IN der AG; Warteliste, Höchstzahl,
    Anmeldung durch die Eltern; eine Liste je Tag einer Serie; die ganze
    Liste für die Fachkraft, die die AG leitet (Frage in `DEINE-LISTE.md`);
    die Listen in der Akte des Kindes (die Auskunft zeigt sie); eine
    Nachricht an die Eltern (§354)
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ~~**Stufe 7, Rest — die Nachricht an die Eltern**~~ ✅ §354
  - **Die Frage:** Ein neuer Termin steht im Programm — und die Eltern
    erfahren es nur, wenn sie von sich aus nachsehen. Wer sagt es ihnen,
    wem genau, und was darf in einer E-Mail stehen, die in ein fremdes
    Postfach geht?
  - **Ein Haken, von Haus aus AUS:** „Eltern eine E-Mail schicken" — an der
    Maske für einen neuen Termin, an der für eine neue Abstimmung und im
    Dialog der Teilnehmerliste („Eltern der neu eingetragenen Kinder …").
    Ohne ihn geht nichts hinaus; die Schnittstelle verschickt nur auf
    ausdrückliches `benachrichtigen: true`. Beim ÄNDERN gibt es ihn nicht.
    Ein gemeinsames Bauteil (`ElternpostHaken.tsx`), darunter steht jeweils,
    was in der Nachricht steht — und dass sie sich nicht zurückholen lässt
  - **Wer eine bekommt:** jedes Eltern-Konto, dessen Kind es betrifft —
    bestätigte Sorgeberechtigte mit Zugang, das Kind noch in Betreuung,
    derselbe Träger. Gerechnet mit denselben Zeilen wie die Seite der Eltern
    (`terminFuerEltern`): dasselbe Fenster von 120 Tagen (jetzt EINE Zahl,
    `TERMIN_VORAUS_TAGE` — vorher stand sie zweimal im Quelltext), die Gruppe
    am Tag des Termins, ausgefallene Tage, die Teilnehmerliste. Was Eltern
    nicht sehen, wird ihnen nicht angekündigt. Ein Konto bekommt EINE
    Nachricht, auch mit zwei Kindern. An der Liste: nur die Konten der NEU
    eingetragenen Kinder; wer heruntergenommen wird, bekommt nichts
  - **Was darin steht** (Regel 4 in `elterntexte.ts`): entweder der Aushang
    (Titel, Tag, Uhrzeit, Ort — bei der Abstimmung Titel und Frist) ODER das
    Kind (Vorname und der nächste Tag, ohne Titel und Ort) — nie beides in
    einer E-Mail. Keine Beschreibung, keine Fragen
  - **Was die Leitung danach liest:** im selben Satz wie „Termin angelegt",
    was daraus wurde: „3 Eltern-Konten bekommen eine E-Mail"; „Niemand
    bekommt eine E-Mail: …" mit dem Grund (niemand hat einen Zugang — die
    Eltern sehen den Termin nicht — kein Kind ist neu auf der Liste); „nur 9
    von 12 angenommen"; „… ist NICHT hinausgegangen" (rot). Der Satz steht
    zwölf Sekunden statt vier
  - **Widersprüche** lehnt die Schnittstelle ab, BEVOR sie speichert: ein
    Haken, der kein Ja/Nein ist; Haken und „nur fürs Team"; Haken und
    Teilnehmerliste beim Anlegen (die Liste ist da noch leer — die Nachricht
    kommt vom Dialog der Liste)
  - **Versand** in Stapeln zu höchstens 100 (`sendEmails`); gezählt wird,
    was der Dienst angenommen hat; ein Fehler dort macht das Gespeicherte
    nicht rückgängig. **Im Protokoll** je Versand ein Eintrag `notify` mit
    zwei Zahlen — keine Adresse, kein Kind (sonst überlebte dort, wer auf
    einer Liste stand, nachdem die Liste gelöscht ist). Keine neue Tabelle,
    keine Migration
  - **DER FUND DABEI — im ganzen Programm, seit Juni 2026:** Die Meldung
    nach dem Speichern („Gespeichert", „Termin angelegt", „Das hat nicht
    geklappt …") stand nicht oben rechts, sondern am ENDE der Seite — auf
    jeder Seite, die länger ist als das Fenster, unter dem sichtbaren
    Bereich —, und ihr Kreuz ließ sich nicht anklicken. Ursache: Die Meldung
    liegt in `src/lib`, und Tailwind las diesen Ordner nicht; zwei ihrer
    Klassen (`top-4`, `pointer-events-auto`) kamen nie im Stylesheet an. Im
    Netz nachgesehen: Im ausgelieferten Stylesheet fehlten beide. Behoben
    mit einer Zeile in `tailwind.config.ts`; dazu steht die Meldung auf dem
    Telefon jetzt von Rand zu Rand (vorher begann sie 10 Punkte links vom
    Bildschirm). Ein Wächter (`tailwind-inhalt.test.ts`) hält fest, dass
    jede Datei mit Klassen in einem Ordner liegt, den Tailwind liest. **Das
    ändert, was man auf JEDER Seite sieht** — deshalb liefen alle 20
    Browser-Prüfungen noch einmal gegen den fertigen Bau
  - **Eigene Fehler — alle vor dem Einchecken bemerkt:**
    1. **Die Messung „die Meldung steht ganz im Fenster" fragte nach links,
       rechts und oben — nicht nach unten.** Die Meldung stand 900 Punkte
       unter dem Fenster, und der Check war in zwei Läufen grün. Gemerkt
       habe ich es erst, als ich die Bilder der Prüfung ansah: Die Meldung
       fehlte darauf. Die Messung fragt jetzt nach allen vier Seiten und
       danach, ob an der Stelle wirklich die Meldung obenauf liegt; die
       Lage (16 Punkte von oben und rechts) und das Kreuz sind eigene
       Checks, mit Gegenproben (B19, B21, B22)
    2. **Mein erster Griff an die Meldung war selbst wirkungslos.** Für das
       Telefon hatte ich drei Klassen dazugeschrieben (`sm:left-auto` …) —
       sie kamen aus demselben Grund nie im Stylesheet an; am Rechner wäre
       die Meldung damit 1248 Punkte breit gewesen. Nicht bemerkt, weil ich
       nur am Telefon und nur die Breite gemessen hatte
    3. **Die Modultests liefen nach der neuen Funktion `terminFuerEltern`
       nicht ganz**, nur die zwei neuen Dateien. Ein Wächter aus §353 war
       seitdem rot: Er las den Abschnitt „von `elterntermine` bis
       `nachnamenImHaus`", und die neue Funktion steht dazwischen. Aufgefallen
       beim Gesamtlauf vor der Kopie. Der Abschnitt endet jetzt an der
       nächsten Funktion, und der Wächter hält zusätzlich fest, dass nur der
       Versand die neue Funktion aufruft
    4. **Gegenprobe P24 blieb grün** — der Wächter „dasselbe Fenster" fragte
       nur nach dem Namen der Zahl in der Datei. Geschärft (siehe
       „Nachweisstand")
    5. **Die Browser-Prüfung schloss Dialoge mit der Taste Escape** — die
       Masken schließen damit aber nicht (festgehalten bei §355). Die Maske
       blieb offen, die folgenden Checks maßen den falschen Dialog, einer war
       sogar grün. Jetzt über „Abbrechen", und der Check verlangt genau
       einen Dialog
    6. **Der Haken lief zuerst über dieselbe Funktion wie die Textfelder** —
       die nimmt eine Rückfrage („Steht da der Nachname eines Kindes?")
       zurück. Wer nach der Rückfrage den Haken setzte, hätte sie nie
       beantwortet. Bemerkt beim Lesen der Maske; je ein Check und eine
       Gegenprobe (B10, B11)
    7. **Im ersten Entwurf standen die Empfänger im Protokoll** — damit
       hätte dort überlebt, welches Kind auf einer Liste stand. Jetzt nur
       Zahlen; ein Check und zwei Gegenproben (A08, A16)
    8. **Die Prüfung an den Schnittstellen brach im ersten Lauf ab** — an
       ihrem eigenen Aufbau (Kontakte brauchen den verschlüsselten Namen;
       sie entstehen jetzt über die Schnittstelle)
  - **NICHT gebaut:** eine Nachricht, wenn ein Termin geändert wird oder
    ausfällt (Frage in `DEINE-LISTE.md`); etwas aufs Telefon (Mitteilungen
    gibt es nur für Beschäftigte — für Eltern mit Stufe 8); Abbestellen je
    Konto; eine gesammelte Nachricht einmal am Tag; Nachholen, wenn der
    Haken beim Anlegen fehlte
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ~~**Stufe 8, erster Teil — Eltern erklären den festen Heimweg selbst (der Serverteil)**~~ ✅ §356
  - **Die Frage:** Den festen Heimweg trägt bisher die Leitung ein, nach einem
    Zettel der Eltern. Wie erklären ihn Eltern selbst — so, dass belegt ist,
    wer was erklärt hat, und ohne dass ein Konto allein darüber bestimmt,
    wann ein Kind allein losgeschickt wird?
  - **Zwei Tabellen, eine Wahrheit:** Was gilt, steht weiter in `KindHeimweg`
    (daraus liest die Gruppe; keine lesende Stelle ist geändert). Was erklärt
    wurde, steht in der neuen Tabelle `KindErklaerung` — der Beleg, mit den
    Ständen eingereicht, übernommen, abgelehnt, zurückgezogen, ersetzt
  - **Die Unterschrift:** der eigene Name, getippt (er muss der sein, unter
    dem die Einrichtung das Konto beim Kind führt — Groß, Klein und Lücken
    zählen nicht), und das Kennwort. Den Satz, unter dem der Name steht,
    schreibt der Server aus der erklärten Woche. Name, Satz und Woche liegen
    verschlüsselt. Die Regeln (eigenes Kind, gültige Woche, richtiger Name)
    stehen VOR dem Kennwort: Ein Tippfehler kostet keinen Versuch
  - **Einreichen ist nicht Eintragen:** Leitung oder Träger des Hauses
    übernehmen (genau die erklärte Woche, eingetragen unter ihrem Konto) oder
    lehnen mit einem Satz ab — nicht die Fachkraft, nicht ein anderes Haus.
    Übernommen wird nur, wenn das erklärende Konto dann noch als bestätigt
    sorgeberechtigt in der Akte steht; nach dem Ende der Betreuung gar nicht
  - **Die eine Ausnahme:** Ein „geht allein", das nicht mehr erklärt wird, ist
    mit dem Einreichen weg; die Gruppe im Dienst bekommt einen Hinweis aufs
    Telefon. Eine andere Uhrzeit, ein „wird abgeholt", das wegfällt, ein neues
    „allein": Das wartet. Zurückziehen (nur die eigene, offene, ohne
    Kennwort) bringt das Entfallene nicht zurück
  - **Eine offene je Kind, fünf am Tag:** Eine neue ersetzt die offene, auch
    die des anderen Elternteils. Die Grenze von fünf je Kind in 24 Stunden
    gilt nicht, wenn damit ein „allein" entfällt
  - **Nachrichten:** beim Einreichen an die anderen Sorgeberechtigten und die
    Leitung des Hauses, nach der Entscheidung an alle Sorgeberechtigten —
    ohne Tag, Uhrzeit oder Grund einer Ablehnung. Wer zurückzieht,
    benachrichtigt niemanden
  - **Aufbewahrung** (gesetzt, im Fristenverzeichnis „zu klären"):
    Übernommenes mit den Stammdaten des Kindes; abgelehnt, zurückgezogen,
    ersetzt nach der Protokollfrist (90 Tage) ab dem Tag der Erledigung;
    Offenes mit dem Ende der Betreuung. Im Löschkonzept, im Verzeichnis der
    Verarbeitungen, auf der Seite „Fristen" und in der Auskunft eingetragen
  - **Zusammengeführt:** Den Heimweg schreibt EINE Stelle (`heimwegSchreiben`
    — für die Akte der Leitung und die übernommene Erklärung); das Kennwort
    der Eltern prüft EINE Stelle (`kennwortBestaetigen` — für die Abholperson
    aus §308 und die Erklärung). Beide vorher dort, wo sie gebraucht wurden;
    das Verhalten der zwei alten Schnittstellen ist unverändert (ihre
    Prüfungen und Gegenproben sind neu gefahren)
  - **Neu:** Migration `20261212100000_kind_erklaerung`; Schnittstellen
    `GET`/`POST /api/eltern/heimweg`, `PATCH /api/eltern/heimweg/[id]`,
    `GET /api/kita/erklaerungen`, `PATCH /api/kita/erklaerungen/[id]`
  - **Geprüft:** 105 Checks an den Schnittstellen (`ap-kita-erklaerung.mjs`),
    53 Modultests (`kita-erklaerung.test.ts`), 97 Gegenproben (`s356.py`:
    `erm` 49, `ap` 48) — alle gefunden, jede an ihrer Stelle
  - **Eigene Fehler, offen benannt:**
    1. **Die Tagesgrenze hätte die sichere Richtung sperren können:** Ein
       Elternteil verbraucht die fünf, der andere kann ein „allein" nicht
       mehr zurücknehmen. Gefunden beim Wiederlesen („wer ruft das, und
       WANN?"), nicht von einer Prüfung. Jetzt zählt die Grenze nur, wenn
       nichts entfällt — mit eigenem Check und zwei Gegenproben
    2. **Übernommen worden wäre auch die Erklärung eines Kontos, das
       inzwischen nicht mehr als sorgeberechtigt eingetragen ist.** Jetzt
       409; ablehnen bleibt möglich
    3. **Die Nachricht nach einer Ablehnung sagte „es gilt weiter, was bisher
       galt"** — auch wenn mit dem Einreichen schon ein „allein" entfallen
       war. Sie sagt jetzt, was entfallen bleibt
    4. **„Die Regeln stehen vor dem Kennwort" war nicht bewiesen:** Alle
       fehlerhaften Anfragen der Prüfung trugen das richtige Kennwort.
       Aufgefallen beim Entwerfen der Gegenproben; jetzt ein Check mit
       FALSCHEM Kennwort (400 statt 401, kein Versuch gezählt)
    5. **Für die Nachricht an die Leitung („schon entfallen") gab es keinen
       Test** — die Gegenprobe dazu hätte nichts gehabt, woran sie auffällt.
       Nachgezogen
    6. **Vier Checks der ersten Fassung waren rot, obwohl das Programm
       stimmte:** zwei verglichen Einzelheiten des Protokolls als Text (die
       Datenbank ordnet die Schlüssel selbst), zwei sortierten nach einer
       Spalte, die die Prüfung selbst umschreibt
    7. **Behauptungen, die von der Uhrzeit des Laufs abhingen** („in der
       Zeile steht nirgends 15:00" — ein Zeitstempel kann es enthalten), vor
       dem ersten Lauf bemerkt und ersetzt
    8. **Der Name der Datenart sprach die Eltern an** („Ihre Erklärungen …"),
       obwohl ihn auch die Leitung liest
    9. **Die Prüfung ließ Fehlversuche je Absenderadresse liegen.** Beim
       vierzigsten Lauf der Gegenproben in einer Viertelstunde war die
       Adresse gesperrt: eine Gegenprobe „gefunden" an einer Stelle, die mit
       ihrem Fehler nichts zu tun hatte, vier „nur durch Abbruch". Die ältere
       Eltern-Prüfung kannte die Lehre; sie war nicht mitgekommen. Behoben,
       die fünf neu gefahren
    10. **Drei Muster der Heimweg-Runde zeigten nach dem Umzug ins Leere**
        (gemeldet von `laeufer.py muster`). Nachgezogen; `hw` und `am` ganz
        neu gefahren, 16/16 und 15/15
    11. **Zweimal falsch auf das Ende einer Runde gewartet** (einmal neun
        Minuten auf eine Runde von achtzig Sekunden) — steht mit der Lehre in
        `pruefungen/README.md`
  - **NICHT gebaut:** die Seiten (jetzt §360 und §361 — hier stand zuerst
    §357); ein „gültig ab"; eine Erklärung für
    einen einzelnen Tag; eine gezeichnete Unterschrift, ein Ausdruck;
    Einwilligungen (die Tabelle ist dafür angelegt); die Abfrage, mit der
    eine offene Liste von einer Änderung erfährt (§359)
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ~~**Stufe 8 — die Akte überschreibt beim festen Heimweg nichts, was sie nicht gesehen hat**~~ ✅ §357
  - **Die Frage:** Die Akte speichert beim festen Heimweg die GANZE Woche.
    Seit §356 nimmt die Erklärung der Eltern ein „geht allein" sofort
    zurück. Was geschieht, wenn die Akte bei der Leitung schon offen war?
  - **Was vorher geschah:** Sie speicherte, was auf ihrem Bildschirm stand —
    der zurückgenommene Tag war wieder eingetragen, ohne Fehler und ohne
    Meldung. Gefunden beim Planen der Seiten mit der Frage „wer ruft das,
    und WANN?", nicht von einer Prüfung: Keine schob zwei Schritte
    ineinander. Im Programm seit §356 (`6f93c3e`); im Netz gibt es noch
    keine Seite, über die Eltern erklären können — auslösbar war es dort nur
    über die Schnittstelle direkt
  - **Die Fassung** (`heimwegfassung.ts`): sechzehn Zeichen über Wochentag,
    Uhrzeit, Art und Hinweis jeder Zeile, gleich in welcher Reihenfolge;
    auch „nichts" hat eine. Kein Geheimnis, keine Unterschrift — nur die
    Aussage „das habe ich gesehen"
  - **Der Server:** Die Akte gibt die Fassung GENAU der Zeilen heraus, die
    sie zeigt. Das Speichern verlangt sie (ohne: 400 — eine Sicherung, die
    ein Aufrufer weglassen kann, ist keine) und vergleicht unter der Sperre
    des Trägers, nach dem Kind, vor dem Schreiben. Steht etwas anderes da:
    409, nichts geschrieben, nichts protokolliert. Die Antwort nennt die
    neue Fassung
  - **Die Akte:** Der Abschnitt merkt sich die Fassung, mit der seine Zeilen
    GEFÜLLT wurden, und schickt diese — nicht die jüngste, die die Akte
    nachgeladen hat. Bringt die Akte eine andere herein (nach einer
    Ablehnung, oder weil sie aus anderem Grund nachgeladen hat), steht da,
    was jetzt gilt; „Speichern" ist gesperrt; „Neu einlesen" füllt die
    Zeilen neu. Was getippt war, bleibt bis dahin stehen
  - **Schärfer geworden:** Von sechs Speichervorgängen im selben Augenblick
    vom selben Stand aus geht genau EINER durch (vorher: alle, und am Ende
    stand eine ganze Woche da)
  - **Die Übernahme einer Erklärung braucht die Fassung nicht:** Sie setzt
    die Woche, die die Eltern erklärt haben, was auch immer vorher dastand
    — **das war falsch gedacht und ist seit §360 anders** (dort, Fehler 1)
  - **Eigene Fehler, gefunden und behoben:**
    1. **Die Lücke selbst.** §356 hat das sofortige Zurücknehmen gebaut,
       ohne zu fragen, wer sonst noch die ganze Woche schreibt
    2. **`ap-kita-erklaerung` endete mit Code 0, auch wenn ein Check rot
       war** (seit §356). Der Gesamtlauf liest zusätzlich die Zahlen (§303)
       und der Läufer der Gegenproben die roten Zeilen — beide hätten es
       gemerkt, ein einzelner Lauf nicht. Gegenprobe: Mit dem roten
       Endzustand endet sie jetzt mit 1
    3. **Dieselbe Prüfung räumte beim Start keine Erklärungen ohne Kind
       weg.** Nach den Gegenproben, die das Löschen verstümmeln, lagen drei
       in der Entwicklungsdatenbank; der nächste unveränderte Lauf war am
       Endzustand rot. Die Lehre stand seit §351 in `am-kita-heimweg` und im
       README — nicht übernommen, zum zweiten Mal bei dieser Datei (nach den
       Fehlversuchen je Absenderadresse)
    4. **Ein Anführungszeichen im neuen Hinweistext**, an dem der Bau
       gescheitert wäre. Entwicklungsserver und Browserprüfung liefen damit
       grün; gefunden hat es der Lint vor der frischen Kopie
    5. **Ein Browser-Check, der rot war, ohne dass etwas falsch war:** Er
       entsperrte den gesperrten Knopf von Hand und drückte ihn — React
       verwirft diesen Klick. Ich hatte die Runde `fb` gestartet, ohne ihn
       einzeln gefahren zu haben; der Läufer brach an seiner unveränderten
       Ausgangslage ab. Der Check ist wieder draußen, in der Prüfung steht,
       warum; was er zeigen sollte, hält ein Wächter am Quelltext
    6. **Die erste Meldung des Servers sagte fast wörtlich dasselbe wie der
       Hinweis darunter** — gesehen auf dem Bildschirmfoto, nicht in der
       Prüfung. Sie sagt jetzt zuerst, was geschehen ist: nichts gespeichert
  - **NICHT gebaut:** dieselbe Sicherung für Stammdaten, Betreuungszeiten und
    Gruppe (§362); ein Zusammenführen zweier Eingaben (wer zuerst speichert,
    gewinnt; der andere liest neu)
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ~~**Stufe 8 — die Seite der Leitung zur Erklärung der Eltern**~~ ✅ §360
  - **Die Frage:** Seit §356 können Eltern den festen Heimweg erklären, und
    die Einrichtung entscheidet. Dafür gab es nur die Schnittstelle: Eine
    Erklärung konnte warten, und niemand in der Einrichtung sah sie. Diese
    Seite kommt VOR der der Eltern (§361): Es soll nichts eingereicht
    werden können, was die Leitung nicht bearbeiten kann
  - **Die Übersicht „Heute":** ein Block mit den Kindern, für die eine
    Erklärung wartet — der Name, sonst nichts; „schon entfallen", wo die
    Eltern ein „geht allein" zurückgenommen haben. Er kommt mit der
    Antwort, die die Übersicht ohnehin lädt (`offeneErklaerungen`, dieselbe
    Funktion wie die Liste), für die Häuser, die sie gerade zeigt; die
    älteste zuerst. Kein Kind, dessen Betreuung beendet ist (der letzte
    Tag zählt noch — in der Übersicht wie beim Entscheiden)
  - **Die Akte:** der Abschnitt „Erklärungen der Eltern" unter „Fester
    Heimweg" (`Kindererklaerungen.tsx`). Die Akte bringt die Erklärungen
    mit (`erklaerungenFuerLeitung`) — kein zweiter Abruf, EIN Eintrag im
    Zugriffsprotokoll; statt des Kontos eine Nummer je Zugang. Zu sehen:
    wer unterschrieben hat (getippt und geführt), der Satz im Wortlaut,
    und Tag für Tag, was sich mit der Übernahme ändert
    (`heimwegAenderungen`: neu, anders, entfällt, bleibt) — hervorgehoben,
    wo das Kind NEU allein gehen dürfte, mit Rückfrage vor dem Übernehmen
  - **Übernommen wird von dem Stand der Akte aus, neben dem die Erklärung
    stand.** `PATCH … { aktion: 'uebernehmen', fassung }` — ohne Fassung
    400. Der Server vergleicht unter der Sperre: nach „wartet sie noch?",
    „Betreuung beendet?", „noch berechtigt?", „lesbar?" und VOR dem
    Schreiben; steht in der Akte inzwischen etwas anderes: 409, nichts
    übernommen. Die Akte lädt nach, der Vergleich steht neu da, die
    Meldung bleibt stehen. Ablehnen braucht keine Fassung — es schreibt
    nichts in die Akte
  - **Zwei Zugänge:** Hat ein ANDERER Zugang davor etwas Abweichendes
    erklärt, über das niemand entschieden hat (`andereErklaerungDavor` —
    die Kette der ersetzten Erklärungen direkt davor), steht es bei der
    wartenden, mit dem Rat, im Zweifel mit beiden zu sprechen. Eine eigene
    Berichtigung löst das nicht aus; eine unlesbare gilt im Zweifel als
    abweichend
  - **Ablehnen:** nur mit einem Satz. Der Kasten ist an die Kennung der
    Erklärung gebunden: Ersetzen die Eltern sie, während die Leitung
    tippt, wird abgewiesen, und unter der neuen steht ein leeres Feld —
    der alte Satz geht nicht mit einem Klick an etwas Ungelesenes
  - **Der Abschnitt „Fester Heimweg" darüber** liest nach der eigenen
    Übernahme von selbst neu ein — nur, wenn dort nichts getippt ist;
    sonst bleibt es bei dem Hinweis aus §357, und nichts Getipptes
    verschwindet
  - **Eigene Fehler, gefunden und behoben:**
    1. **„Die Übernahme braucht die Fassung nicht"** — so stand es seit
       §357 im Konzept, hier und im Quelltext. Für die Tabelle stimmt es,
       für die Entscheidung nicht: Die Leitung entscheidet anhand des
       Vergleichs, und der kann überholt sein. Aufgefallen, als der
       Vergleich neben der Erklärung stand. Im Netz nicht auslösbar
       gewesen — dort kann noch niemand etwas einreichen
    2. **Die Übersicht nannte in der ersten Fassung auch Kinder, deren
       Betreuung beendet ist** — als „wartet", mit einer Schaltfläche,
       hinter der sich nichts entscheiden lässt. Vor dem Einchecken
       geändert; drei Checks an der Schnittstelle, einer im Browser und
       die Gegenproben `L03` und `L04` halten es fest
    3. **Ein Wächter, der nichts mehr bewachte:** Der Wächter zum
       Neufüllen des Heimwegs schnitt den Quelltext bis zu einer Zeile
       aus, die ich mit §360 geändert habe; `indexOf` lieferte −1, der
       Ausschnitt reichte bis ans Dateiende, der Test blieb grün. Gemerkt
       beim Durchsehen der Wächter nach dem Umbau, nicht an einem roten
       Test. Jetzt prüft er zuerst, dass er die Stelle gefunden hat
    4. **Drei Muster aus `s356.py` trafen nichts mehr** (`M41`, `A17`,
       `A20`): Ihre Zeilen waren aus der Route nach `erklaerungsdaten.ts`
       gezogen. `laeufer.py muster` hat es gemeldet; nachgezogen, neu
       gefahren, gefunden
    5. **Ein Wächter in `kita-erklaerung.test.ts` suchte den alten Aufruf**
       von `offeneErklaerungen` (seit dem Filter mit drei Angaben) — er
       wäre rot gewesen; nachgezogen, bevor die Suite lief
    6. **Kein Leerzeichen vor „· schon entfallen"** in der Übersicht: Der
       Abstand kam nur aus dem Stil; vorgelesen oder kopiert hieß es
       „prüfen· schon entfallen". Gefunden vom ersten Lauf der neuen
       Browser-Prüfung
    7. **Die rote Meldung „Bitte schreib den Eltern …" blieb unter dem
       ausgefüllten Feld stehen** — gesehen auf dem Bild, bei lauter
       grünen Checks. Sie verschwindet jetzt mit dem ersten Zeichen; ein
       Check fragt danach
    8. **In der neuen Browser-Prüfung:** ein Tippfehler, an dem der erste
       Lauf abbrach, und zwei Titel, die die Entscheidungen falsch zählten
    9. **Die Gegenprobe `L21` blieb im ersten Lauf der Runde `lm`
       unbemerkt:** Der Wächter las nur, dass der Block der Übersicht im
       Quelltext steht, nicht seine Bedingung. Ergänzt, danach gefunden
    10. **„Diese Erklärung wartet nicht mehr …" stand direkt über „Eine
       Erklärung wartet auf deine Entscheidung"** — wenn die Eltern ersetzt
       hatten, während die Leitung entschied: Die Meldung meinte die alte,
       der Kasten zeigte die neue. Gesehen auf dem Bild aus dem frischen
       Bau, als schon alles grün war. Die Meldung sagt jetzt dazu, dass
       darunter die Erklärung steht, die JETZT wartet (nur in diesem Fall);
       danach sind Bau, Gesamtlauf und alle Browser-Prüfungen noch einmal
       gelaufen
  - **NICHT gebaut:** die Seite der Eltern (§361); die Zeile „die Akte
    weicht von der zuletzt übernommenen Erklärung ab" (eine andere Frage —
    wurde danach von Hand geändert? —, überlegt und gelassen)
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [ ] **Sieben Dinge zur Erklärung der Eltern, die ich gesetzt habe — und
      drei Fragen** (`DEINE-LISTE.md`): Name und Kennwort als Unterschrift;
      Einreichen ist nicht Eintragen; „geht allein" zurücknehmen gilt sofort,
      auch gegen den anderen Elternteil; eine offene je Kind; fünf am Tag;
      die drei Fristen; keine Einzelheiten in der E-Mail. Fragen: Genügt das
      als Unterschrift? Bleiben übernommene Erklärungen zu lange oder zu
      kurz? Soll vor Namen Dritter in den Hinweisen gewarnt werden?
- [ ] **Zwei Dinge zur Seite der Leitung, die ich gesetzt habe**
      (`DEINE-LISTE.md`, §360): Übernommen wird nur von dem Stand der Akte
      aus, den die Leitung gesehen hat (sonst abgewiesen: noch einmal
      ansehen, dann erneut entscheiden); nach dem Ende der Betreuung steht
      eine offene Erklärung nicht mehr in der Übersicht
- [x] ~~**Stufe 8 — die Seite der Eltern zur Erklärung**~~ ✅ §361
  - **Die Frage:** Seit §356 können Eltern den festen Heimweg erklären —
    über die Schnittstelle. Zu sehen war für sie nichts: In „Meine Kinder"
    stand die Woche nur, wenn etwas eingetragen war, mit dem Satz, ändern
    könne es nur die Einrichtung. Seit §360 kann die Leitung entscheiden;
    jetzt kann eingereicht werden
  - **Der Abschnitt „Fester Heimweg"** steht in JEDER Karte
    (`ElternHeimweg.tsx`, `Heimwegblock`): was gilt — oder dass nichts fest
    eingetragen ist und das Kind an die übergeben wird, die abholen dürfen;
    eine wartende Erklärung in einem eigenen Kasten (wer, die erklärte
    Woche, was schon jetzt gilt, der unterschriebene Satz zum Aufklappen);
    sonst die zuletzt entschiedene, die Ablehnung mit dem Satz der
    Einrichtung; darunter die früheren. Die Seite lädt dafür
    `GET /api/eltern/heimweg` zusammen mit den Kindern; fehlt nur diese
    Antwort, steht aus der Kinderliste da, was eingetragen ist — ohne
    Knöpfe, mit der Bitte, neu zu laden
  - **Erklären in zwei Schritten** (`Erklaerformular`): erst die Woche
    (Montag bis Freitag und jeder Tag, der schon eingetragen ist; ein neu
    angehakter Tag heißt zuerst „wird abgeholt"), dann die Unterschrift.
    Der Satz kommt aus `heimwegWortlaut`, die Prüfung aus `heimwegPruefen`
    — dieselben Funktionen wie beim Server; er steht da, bevor der Name
    getippt ist. Daneben der Vergleich mit dem, was jetzt gilt
    (`aenderungenFuerEltern`), und was davon sofort gilt
    (`sofortEntfallend`, die Regel des Servers). „Woche ändern" leert
    Namen und Kennwort
  - **Wovon das Formular ausgeht** (`erklaerungAusgang`): von der EIGENEN
    wartenden Erklärung, wenn sie sich lesen lässt — sonst von der Akte.
    Nie von der Erklärung des anderen Zugangs
  - **Was die Seite danach sagt, kommt aus der Antwort**
    (`eingereichtInWorten`): was der Server als sofort entfallen meldet
    und ob etwas ersetzt wurde — nicht, was das Formular angekündigt hat.
    Aus einer Antwort, die sich nicht lesen lässt, wird kein Tag
  - **„NICHT eingereicht" nur, wo es feststeht:** wenn der Browser „kein
    Netz" meldet, bevor etwas hinausgeht, oder der Service Worker die
    Anfrage nicht hinausschickt. Bleibt die Antwort sonst aus: „Keine
    Antwort — ob die Erklärung angekommen ist, steht nicht fest", mit dem
    Weg, es nachzusehen
  - **Das offene Formular gehört nicht dem Nachladen:** Es füllt sich nur
    beim Öffnen; ein misslungenes Laden setzt die Ansicht „kein Netz"
    erst, wenn das Formular zu ist (`formOffen` in `MeineKinder.tsx`). Der
    Vergleich vor der Unterschrift rechnet dagegen mit dem neuen Stand
  - **Zurückziehen:** nur an der eigenen Erklärung, ohne Kennwort. Dass
    ein entfallenes „allein" damit nicht zurückkommt, steht am Knopf (nur
    dort, wo etwas entfallen ist) und in der Meldung danach
  - **Eigene Fehler, gefunden und behoben:**
    1. **Namen- und Kennwortfeld hatten 14 Pixel Schrift** (der gemeinsame
       Baustein für Eingaben). Darunter zoomt ein iPhone beim Antippen in
       die Seite — in dem Augenblick, in dem jemand unterschreibt.
       Gefunden vom ersten Lauf der neuen Browser-Prüfung (66 von 69);
       jetzt 16 Pixel, die Gegenprobe `E45` hält es fest
    2. **Ohne Netz hieß es „steht nicht fest"**, wenn kein Service Worker
       antwortete (im Entwicklungsmodus) — obwohl nichts hinausgegangen
       war. Die Seite fragt jetzt vor dem Absenden, ob der Browser „kein
       Netz" meldet. Der umgekehrte Fall (angekommen, Antwort verloren)
       hat einen eigenen Check bekommen, der in der Datenbank nachsieht
    3. **Das offene Formular hätte abgeräumt werden können** — zweimal,
       beides gefunden an der Frage „wer ruft das auf, und WANN?", nicht
       an einem Test: Der Zeiger „Formular offen" wurde erst beim nächsten
       Zeichnen zurückgesetzt, nicht beim Schließen; und scheiterte beim
       Nachladen nur die zweite der beiden Anfragen, verlor das Formular
       sein Kind und ging stillschweigend zu. Beides geändert; die
       Gegenproben `E21` bis `E23` halten es fest (`E22` und `E23` nur am
       Quelltext — im Browser nicht gezielt auslösbar)
    4. **Drei Formulierungen, gesehen auf den Bildern bei grünen Checks:**
       „Alles andere gilt erst, wenn die Einrichtung sie übernommen hat"
       (worauf sich „sie" bezog, stand nicht da); im Kasten der wartenden
       Erklärung stand „Alles andere gilt …", auch wenn gar nichts
       entfallen war; der Knopf „Zurück — Woche ändern" brach am Telefon
       in zwei Zeilen um. Dazu, vom ersten Lauf der Prüfung gefunden:
       Unter der Überschrift in Großbuchstaben begann „ändert sich nichts"
       klein — jetzt ein eigener Satz
    5. **In der neuen Browser-Prüfung:** Das Fenster am Rechner wurde
       mitten im Einblenden gemessen (rot, ohne dass etwas falsch war);
       sie wartet jetzt, bis es steht. Beim Schreiben zwei Fehlgriffe im
       Werkzeug, bei denen nichts geschrieben wurde
    6. **„Formular offen" hieß „jemand hat es geöffnet"** — nicht „es
       steht da". Verschwand das Kind mit einem GELUNGENEN Nachladen aus
       der Antwort (Betreuung beendet, Zugang entzogen), ging das Formular
       zu, der Zeiger blieb gesetzt: Spätere misslungene Ladeversuche
       wären ohne Folgen geblieben, und käme das Kind zurück, ginge das
       Formular von selbst wieder auf. Gefunden beim Durchlesen vor dem
       Einchecken, als Gegenproben und der erste frische Bau schon liefen;
       den Lauf abgebrochen, geändert (der Zeiger folgt dem, was
       gezeichnet wird; ohne Kind wird das Öffnen zurückgenommen), ein
       Wächter und die Gegenproben `E24` und `E25` dazu, danach alles
       noch einmal gefahren. Im Browser NICHT hergestellt
  - **NICHT gebaut:** die Sicherung des offenen Formulars für die anderen
    Formulare der Elternseite (§363); ein Entwurf, der das Schließen der
    App überlebt; Samstag und Sonntag zum Anhaken, wenn die Einrichtung
    sie nicht schon führt
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [ ] **Fünf Dinge zur Seite der Eltern, die ich gesetzt habe**
      (`DEINE-LISTE.md`, §361): Ein neu angehakter Tag heißt zuerst „wird
      abgeholt"; das Formular geht nie von der Erklärung des anderen
      Elternteils aus; wer die Woche nach dem Lesen des Satzes ändert,
      tippt Namen und Kennwort neu; zurückziehen geht ohne Kennwort;
      angeboten werden Montag bis Freitag
- [ ] **§363 Die anderen Formulare der Elternseite verlieren, was getippt
      ist** — gesehen bei §361, nicht geändert. Abmelden und „abholen
      lassen" in „Meine Kinder": Scheitert das Nachladen (die App kommt
      ohne Netz nach vorn), steht die Ansicht „kein Netz" an der Stelle der
      Karten, und das offene Formular ist mit ihnen weg. Für das Formular
      der Erklärung ist das seit §361 ausgeschlossen (`formOffen`); die
      beiden anderen haben dieselbe Bauart ohne die Sicherung. Dazu: Ihre
      Felder nutzen den gemeinsamen Baustein mit 14 Pixeln Schrift — ein
      iPhone zoomt beim Antippen hinein. Für den großen Durchgang; dort
      auch entscheiden, ob der Baustein überall auf 16 Pixel geht
- [ ] **§364 Gerade Anführungszeichen neben typografischen** — gesehen bei
      §361, nicht geändert. Im Satz, den Eltern unterschreiben, steht
      „allein mit einem geraden Schlusszeichen (`"`), daneben auf der Seite
      typografische. Die Sätze aus dem Programmtext schließen überall so;
      der unterschriebene Satz ist gespeichert, wie er dastand — wer das
      ändert, ändert nur künftige Sätze. Für den großen Durchgang
- [ ] **§365 Zwei Kleinigkeiten an den Seiten zur Erklärung** — gesehen bei
      §361, nicht geändert. (a) Die Erfolgsmeldung der Elternseite steht
      oben auf der Seite; wer in einer unteren Karte einreicht, sieht sie
      womöglich nicht, ohne zu rollen (die Karte selbst zeigt den Stand).
      (b) Auf der Seite der Leitung (§360) steht statt des Kontos eine
      laufende Nummer je Zugang, gezählt von der ältesten Erklärung an:
      Löscht der tägliche Lauf alte Erklärungen, können sich die Nummern
      verschieben. Für den großen Durchgang
- [x] ~~**Stufe 8 — Einwilligungen, der Serverteil**~~ ✅ §366
  - **Die Frage:** Für Fotos, Sonnencreme, Ausflüge braucht eine Einrichtung
    die Einwilligung der Eltern. Bisher lag das auf Papier. Im Konzept
    (§12.1.12) stand, Einwilligungen kämen als eigene Art in die Tabelle der
    Erklärungen
  - **Gebaut ist es in zwei eigenen Tabellen** (`KitaEinwilligungsthema`,
    `KindEinwilligung`; Migration `20261213100000_kind_einwilligung`): Eine
    Erklärung zum Heimweg wartet auf die Einrichtung, eine Einwilligung auf
    niemanden — und in der Tabelle der Erklärungen fiele sie unter eine
    Löschfrist, die niemand für sie entschieden hat. Zeilen werden nie
    geändert; was gilt, wird bei jedem Lesen aus ihnen gerechnet
  - **Die Regeln** (`einwilligung.ts`, ohne Datenbank): Das Ja ist eine
    Unterschrift, das Nein nicht (§1). Je Mensch, der HEUTE sorgeberechtigt
    ist, die neueste Antwort — und ein Nein genügt, auch gegen ein neueres Ja
    der anderen (§2). Keine Übernahme, niemand in der Einrichtung trägt ein
    Ja ein (§3). Titel und Text stehen fest, sobald jemand geantwortet hat
    (§4). Ein beendetes Thema nimmt nichts mehr an und nennt für kein Kind
    mehr „eingewilligt" (§5)
  - **Die Datenschicht** (`einwilligungsdaten.ts`): alles Schreiben unter der
    Sperre des Trägers (dieselbe wie bei den Feldern der Akte und beim
    Heimweg). Je Haus höchstens 30 offene Themen, kein zweites offenes mit
    demselben Titel; je Kind und Thema höchstens fünf Ja in 24 Stunden, das
    Nein scheitert an keiner Zählung; dieselbe Antwort noch einmal schreibt
    nichts
  - **Drei Schnittstellen:** `GET/POST /api/kita/einwilligungen` (die Themen,
    mit Zahlen je Stand — keine Namen, deshalb ohne Zugriffsprotokoll),
    `GET/PATCH/DELETE /api/kita/einwilligungen/<id>` (die Kinder zu einem
    Thema, mit Namen — steht im Zugriffsprotokoll, Art „einwilligung";
    ändern, beenden, löschen), beide nur Leitung und Träger; und
    `GET/POST /api/eltern/einwilligungen`. Dort stehen die Regeln vor dem
    Kennwort: Ein Thema, das es nicht gibt oder das beendet ist, eine
    überholte Fassung und ein falscher Name kosten keinen Versuch. Im
    Protokoll steht, DASS geantwortet wurde und wozu — nicht, was
  - **Löschen und Auskunft:** ein neuer Eintrag im Katalog der Kinderdaten
    („Einwilligungen"); Antworten gehen an genau drei Stellen (täglicher Lauf
    mit den Stammdaten, restloses Entfernen eines Kindes, der Träger geht) —
    nie nach Alter, nie mit dem Ende der Betreuung, nie weil das Thema
    beendet ist. In der Auskunft jede Antwort in Worten, auch die überholte;
    „widerrufen" je Thema gerechnet. Fristenprüfung („klären", vier Fragen)
    und Verzeichnis der Verarbeitungen sind nachgezogen. Die Themen sind
    Einstellungen der Einrichtung: in keiner Auskunft, sie gehen mit dem
    Träger
  - **Eigene Fehler, gefunden und behoben:**
    1. **Eltern hätten unter einem Text unterschreiben können, den sie nie
       gesehen haben.** Solange niemand geantwortet hat, darf die Leitung
       den Text ändern — und das Ja nannte nur das Thema; den Satz schrieb
       der Server aus dem Text, wie er in DIESEM Augenblick lautete.
       Gefunden beim Durchlesen vor dem Einchecken („wer ruft das auf, und
       WANN?"), als Modultests, Schnittstellen-Prüfung und beide Runden
       Gegenproben grün waren. Jetzt trägt jedes Thema, wie Eltern es lesen,
       eine Fassung (`einwilligungsfassung.ts`), das Ja schickt sie zurück,
       und der Server vergleicht — vor dem Kennwort und noch einmal unter
       der Sperre. Sechs neue Checks, neun Modultests, die Gegenproben
       `W51`–`W59` und `Q91`–`Q95`
    2. **Zwei Leitungen hätten einander beim Ändern eines Themas etwas
       zurückdrehen können.** Was nicht mitgeschickt war, wurde VOR der
       Sperre aus der dort gelesenen Zeile ergänzt: Wer nur „die Gruppe
       sieht den Stand" anhakte, brachte den alten Titel mit — und nahm der
       anderen ihre Verbesserung. Gefunden an derselben Frage. Jetzt wird
       unter der Sperre aus dem ergänzt, was DORT steht. Im Betrieb nicht
       herstellbar (zwei Anfragen im selben Augenblick): Wächter und
       Gegenprobe `W61`
    3. **Das Sorgerecht wurde nur am Anfang der Anfrage geprüft.** Dazwischen
       liegt beim Ja das Prüfen des Kennworts. Jetzt wird es unter der
       Sperre noch einmal gelesen (Wächter, Gegenprobe `W60`). Ganz zu ist
       die Lücke nicht: Das Sorgerecht wird ohne diese Sperre geändert
    4. **Die Uhr einer Antwort wurde VOR der Sperre gelesen.** Aus zwei
       Fenstern fast gleichzeitig ein Ja und ein Widerruf: Kam das Ja zuerst
       an die Sperre, schrieb der Widerruf danach — mit der früheren
       Uhrzeit. Er hätte „widerrufen" geheißen und trotzdem als die ÄLTERE
       Antwort gegolten. Gefunden beim Lesen, bevor die Prüfung geschrieben
       war. Jetzt entsteht der Zeitpunkt unter der Sperre und liegt immer
       nach der letzten Antwort (Wächter, `W27`, `W31`)
    5. **Ein Funktionsname doppelt:** `antwortInWorten` gab es schon bei den
       Abstimmungen, und das Löschkonzept bindet beide ein. Von der
       Typprüfung gemeldet; die neue heißt `einwilligungInWorten`
    6. **Drei Wächter des Datenschutzes waren rot**, nachdem der Eintrag im
       Katalog stand (Fristenprüfung, Verzeichnis, Liste der Modelle) — so
       sollen sie; ich hatte sie nicht vorher bedacht. Nachgezogen
    7. **Erster Lauf der neuen Prüfung: 100 von 106, alle sechs roten Fehler
       der PRÜFUNG.** Ein Vergleich über die Reihenfolge der Schlüssel einer
       JSON-Spalte; eine Bedingung, die den absichtlich gespeicherten
       Nachnamen traf; und vier an einer Stelle, an der das Programm zu
       Recht noch einmal nachfragt (der Name steht noch im Text)
    8. **„Ein Titel mit 81 Zeichen" hatte 82.** Der Check war grün; die
       Gegenprobe `Q06` (81 Zeichen gehen) wurde NICHT gefunden — erst sie
       hat es gezeigt. Nachgezählt, korrigiert, gefunden
    9. **Fünf ältere Muster trafen nicht mehr** — eines aus §356 (`erm M50`),
       weil der neue Eintrag in einer Liste auf seiner Zeile stand, vier aus
       dieser Runde nach dem Umbau für Punkt 1 und 2. Jedes Mal von
       `laeufer.py muster` gemeldet, nachgezogen
    10. **Der neue Block der Prüfung las die Auskunft vor dem Abschnitt zur
        Auskunft** — die Gegenprobe `Q79` fiel deshalb an ihm auf statt
        dort. Block umgestellt, sechs Gegenproben noch einmal gefahren
  - **Die Lehre daraus** steht in `pruefungen/README.md` („Vor dem
    Einchecken wird gelesen, nicht nur gefahren") — mit den drei Fragen, die
    die Lücken gefunden haben
  - **NICHT gebaut:** die beiden Seiten (§367, §368); die Ansicht der Gruppe
    („die Gruppe sieht den Stand" wird gespeichert, aber nirgends gezeigt);
    eine Nachricht an die Eltern bei einem neuen Thema; der Verlauf in der
    Akte; „beide müssen einwilligen"; eine Einwilligung vom Papier; ein
    Ablaufdatum
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ~~**Stufe 8 — Einwilligungen, die Seite der Leitung**~~ ✅ §367
  - **Was es gibt:** im Bereich der Leitung und des Trägers ein Reiter
    „Einwilligungen", hinter den Abstimmungen
    (`src/components/kita/KitaEinwilligungen.tsx`). Die Liste: je Thema
    Titel, „wird gefragt seit …" oder „beendet am …", der Anfang des Textes
    und drei Zahlen (eingewilligt · nicht eingewilligt · ohne Antwort). Die
    Maske zum Anlegen und Ändern: Titel und Text, mit dem Hinweis, dass
    beides nach der ersten Antwort feststeht. „Kinder ansehen": der ganze
    Text, wie ihn die Eltern lesen, und je Kind, was gilt, wer was wann
    geantwortet hat („widerrufen" eigens), wer noch nicht — und wer gar
    nicht antworten KANN (kein Zugang für Eltern; niemand als
    sorgeberechtigt eingetragen); darüber ein Filter nach Stand. Beenden
    fragt vorher und sagt, dass es nicht zurückgeht; Löschen gibt es nur
    ohne Antworten
  - **Was die Seite bewusst nicht kann:** eine Antwort eintragen. Ein Ja
    gibt es nur von einem Menschen, der sorgeberechtigt ist (§366) — die
    Ansicht der Kinder hat außer dem Filter und „Schließen" keinen Knopf,
    und die Seite spricht mit keiner Schnittstelle der Eltern (Wächter)
  - **Die Maske schickt nur, was geändert wurde.** Unverändert gespeichert
    geht gar nichts an den Server. Bessert eine zweite Leitung den Text,
    während hier die Maske offen ist, und wird hier nur der Titel geändert,
    bleibt ihre Besserung (im Browser hergestellt, nacheinander; geschickt
    wird genau ein Feld)
  - **Die Liste zählt, die Kinder öffnet man:** Die Liste zu laden steht
    nicht im Zugriffsprotokoll, „Kinder ansehen" einmal je Öffnen — der
    Filter lädt nichts nach
  - **Eine veraltete Liste:** Kommt eine Antwort, während die Maske offen
    ist oder „Löschen" noch dasteht, sagt die Seite den Satz des Servers,
    und die Liste lädt neu; was getippt wurde, bleibt in der Maske
  - **Nichts Neues im Server** außer dem Wortlaut von vier Sätzen (Punkt 1
    unten): keine Tabelle, keine Schnittstelle, keine Migration
  - **Eigene Fehler, gefunden und behoben:**
    1. **Vier Sätze des Servers aus §366 standen in der Du-Form** („Bitte
       gib dem Thema einen Titel", „Bitte beende eines, bevor du ein neues
       anlegst" …) — die Leitung liest überall „Sie". Aufgefallen erst, als
       die Seite dazu entstand: Vorher hatte die Sätze kein Mensch gesehen,
       und keine Prüfung las sie im Wortlaut. Jetzt zwei Modultests (auch:
       in beiden Dateien steht kein „du/dir/dein"), Checks im Browser und
       die Gegenproben `S09`–`S11`, `S15`, `S29`, `S30`
    2. **Am Telefon stand der Satz über der Liste in einer Spalte von drei
       Wörtern neben dem Knopf „Neues Thema"** — zwanzig Zeilen hoch. Die
       Prüfung war grün („nicht breiter als der Bildschirm"); gesehen erst
       auf dem Bild. Der Kopf bricht jetzt um, und ein Check misst die
       Breite des Satzes (`S51`)
    3. **Bei einem BEENDETEN Thema stand je Kind noch „kann hier nicht
       antworten" und „es kann niemand antworten"** — das gilt dann für
       alle und sagte nichts. Auch nur auf dem Bild gesehen, bei grüner
       Prüfung. Jetzt steht es nur bei offenen Themen; beim beendeten
       „Keine Antwort, solange gefragt wurde." (`S39`)
    4. **Drei Prüfungen hielten mehr fest, als ihr Name sagt:** Ein Wächter
       und zwei Browser-Checks prüften bei „der Reiter steht hinter …"
       gleich mit, dass danach die Kinder kommen. Der Wächter wurde im
       ganzen Lauf der Modultests rot; die beiden anderen habe ich danach
       gesucht und gefunden, bevor sie rot wurden. Alle drei halten jetzt
       fest, was ihr Name sagt
    5. **Erster Lauf der neuen Prüfung: 78 von 81, alle drei roten Fehler
       der PRÜFUNG** — ein gerades statt des typografischen
       Anführungszeichens; und ein Fall („der Text steht fest") mit dem
       Thema, das für die Rückfrage angelegt war (der Nachname eines Kindes
       im Titel): Der Server fragte zu Recht wieder nach
    6. **Das Haus der Prüfung hieß zuerst „Browserhaus"** und stand damit
       im Alphabet VOR dem Haus des Trägers — „ein neues Thema nimmt das
       erste Haus der Liste statt des gewählten" wäre so nie aufgefallen.
       Es heißt jetzt „Waldhaus", und im anderen Haus steht ein Thema, das
       unter dem Filter fehlen muss (`S49`, `S50`)
    7. **Die Gegenprobe `S36` (der Filter lädt bei jedem Klick neu) wurde
       zuerst NICHT gefunden:** Der Check zählte die Zeilen im
       Zugriffsprotokoll sofort nach den Klicks — die falschen Anfragen
       waren noch unterwegs. Er wartet jetzt zwei Sekunden; danach gefunden
    8. **Das Werkzeug, das Fundstelle und Soll vergleicht, ordnete das Soll
       falsch zu**, wenn es auf derselben Zeile stand wie die Kennung („6
       richtig, 9 woanders", obwohl alle 15 stimmten). Berichtigt
  - **Die Lehren** stehen in `pruefungen/README.md`: Ein Check hält fest,
    was sein Name sagt; erst warten, dann zählen; ein Prüfgegenstand mit
    einer Besonderheit taugt nicht für den nächsten Fall
  - **NICHT gebaut:** der Haken „die Gruppe sieht den Stand" — der Server
    kann ihn speichern, aber die Ansicht für die Fachkräfte gibt es noch
    nicht, und ein Haken, der nichts bewirkt, verspräche etwas Falsches
    (§369, mit dem Abschnitt in der Akte des Kindes); die Seite der Eltern
    (§368) — **bis dahin kann die Leitung fragen, aber niemand antworten**
  - **Gesehen, nicht geändert:** (a) Der Server stellt die Rückfrage zum
    Namen, BEVOR er prüft, ob schon jemand geantwortet hat — wer „Trotzdem
    speichern" drückt, kann danach erfahren, dass der Text feststeht.
    (b) Drei Dinge, die die Seiten zu Terminen, Abstimmungen und
    Einwilligungen gleich haben: §370
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ~~**Stufe 8 — Einwilligungen, die Seite der Eltern**~~ ✅ §368
  - **Was es gibt:** kein eigener Reiter — in „Meine Kinder" steht in der
    Karte jedes Kindes ein Abschnitt „Einwilligungen", unter dem festen
    Heimweg (`src/components/eltern/ElternEinwilligung.tsx`, eingehängt in
    `MeineKinder.tsx`). Worauf noch NIEMAND geantwortet hat, steht in einem
    gelben Kasten und oben auf der Seite noch einmal, mit einem Sprung zum
    Kind; alles andere zugeklappt („2 Themen mit Antwort — ansehen oder
    ändern"), mit dem, was gilt, der eigenen Antwort und der der anderen.
    Fragt die Einrichtung nach nichts, steht nichts da
  - **Das Fenster:** erst der Text der Einrichtung und was gilt; nach
    „Einwilligen" der Satz, unter den der Name kommt — BEVOR etwas getippt
    ist, aus derselben Funktion wie beim Server. „Nicht einwilligen" und
    „Einwilligung widerrufen" zeigen, was festgehalten wird, und brauchen
    weder Namen noch Kennwort (hinaus geht keins von beiden). Wer
    eingewilligt hat, bekommt genau „widerrufen" angeboten; wer Nein gesagt
    hat, genau „einwilligen"
  - **Unterschrieben wird, was gelesen wurde.** Die Seite lädt neu, sobald
    man in die App zurückkehrt. Folgte das Fenster dem neuen Stand, tauschte
    es den Text unter dem Satz aus, während jemand seinen Namen tippt, und
    schickte die neue Fassung gleich mit — der Server vergliche zwei gleiche
    Fassungen und fände nichts. Deshalb hält das Fenster beim Öffnen Titel,
    Text und Fassung fest und zeigt und schickt DAS. Steht nach dem
    Nachladen ein anderer Text da, sperrt es die Antwort und bietet den
    neuen an (Name und Kennwort leer); sagt es erst der Server (409),
    geschieht dasselbe, und die Seite lädt von selbst. Ein inzwischen
    beendetes Thema lässt nur „Schließen"
  - **Was gilt, sagt der Server:** Die Meldung nach dem Antworten kommt aus
    seiner Antwort (`gespeichertInWorten`) — bei einem Ja gegen ein anderes
    Nein heißt sie „gespeichert — gilt trotzdem als nicht eingewilligt". Und
    das steht schon VOR der Unterschrift da, wenn die Seite das Nein des
    anderen beim Laden gesehen hat
  - **Wenn etwas nicht geht:** Kein Netz (der Browser meldet es selbst):
    „NICHT gespeichert". Die Anfrage geht hinaus, die Antwort bleibt aus:
    „steht nicht fest", und woran man es sieht. Lassen sich nur die
    Einwilligungen nicht laden: Das steht bei jedem Kind — und ein offenes
    Fenster bleibt stehen. Kein Name am Zugang: einwilligen geht nicht (das
    Nein schon), und es steht da, an wen man sich wendet
  - **Eigene Fehler, gefunden und behoben:** (1) Die Prüfung maß die Lage
    des Fensters im Augenblick des Öffnens, während es einblendete — zwei
    Checks rot, an der Seite war nichts falsch. Die Nachbarprüfung wartete
    aus genau dem Grund schon; ihren Helfer hatte ich übernommen, ihr
    Warten nicht. Es steht jetzt im Helfer. (2) Drei Checks „kostet keinen
    Fehlversuch" konnten so nicht rot werden: nirgends war gezeigt, dass
    der Zähler an dieser Stelle überhaupt steigt. Jetzt zählt das falsche
    Kennwort nachweislich (1), und wo eine Regel VOR dem Kennwort greifen
    soll, geht ein FALSCHES Kennwort mit — mit dem richtigen sähe man der
    Antwort die Reihenfolge nicht an. (3) Die Zeile „das Fenster ist offen"
    bekam ein zweites Glied; die Gegenprobe `E24` (§361) zeigte auf die
    alte Zeile und fand sie nicht mehr. Bemerkt erst beim Prüfen der neuen
    Muster, nicht nach der Änderung — Muster nachgezogen, `E24` wieder
    gefunden. (4) Der Browser-Fall zu `R34` fehlte: „ohne Netz" lässt alle
    drei Anfragen scheitern, und dann hört die Seite schon früher auf. Dass
    NUR die Anfrage zu den Einwilligungen scheitert, während ein Fenster
    offen ist, kam nicht vor — ergänzt
  - **Was daraus in `pruefungen/README.md` steht:** ein Protokoll von
    gestern sagt auch „FERTIG"; „kostet keinen Fehlversuch" braucht einen
    Fall, in dem der Zähler steigt; ein Fenster, das einblendet, wird
    gemessen, wenn es steht; wer eine Zeile ändert, auf die ein Muster
    zeigt, bricht die Gegenprobe; was doppelt gesichert ist, braucht eine
    Gegenprobe mit zwei Eingriffen
  - **Gesetzt, und als Frage in `DEINE-LISTE.md`:** „Offen" heißt, dass noch
    NIEMAND geantwortet hat. Hat die Mutter geantwortet, steht das Thema
    beim Vater nicht mehr im gelben Kasten, sondern unter „mit Antwort" —
    antworten kann er trotzdem
  - **NICHT gebaut:** eine Nachricht an die Eltern, wenn ein Thema neu ist,
    und eine Erinnerung an die, die nicht geantwortet haben; die Ansicht
    der Gruppe und der Abschnitt in der Akte (§369)
  - **Gesehen, nicht geändert:** (a) Meldet der Server „Text geändert" und
    bringt das Nachladen danach wieder DENSELBEN Text (die Einrichtung hat
    hin und zurück geändert), bleibt das Fenster bei „Der neue Text ist
    noch nicht geladen" stehen; heraus führt Schließen und neu Öffnen.
    (b) Die Eingabetaste in den Feldern sendet nicht — wie im Fenster zum
    Heimweg. (c) Name und Kennwort werden an drei Stellen geleert; jede
    für sich wäre entbehrlich, zusammen sind sie gewollt (Kopf von
    `s368.py`)
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ~~**Stufe 8 — Einwilligungen, die Gruppe sieht, ob eingewilligt ist**~~ ✅ §369
  - **Was es gibt:** Die Leitung gibt ein Thema für die Gruppe frei — mit
    einem Haken in der Maske (er beginnt ungesetzt) oder mit „Für die
    Gruppe freigeben" in der Zeile; das fragt vorher und sagt, was die
    Gruppe dann sieht. „Der Gruppe nicht mehr zeigen" fragt nicht. Beides
    geht auch nach der ersten Antwort (an der Freigabe hängt kein Ja, sie
    steht nicht in der Fassung), an einem beendeten Thema nicht mehr
    (`KitaEinwilligungen.tsx`; der Server konnte das seit §366)
  - **Was die Gruppe sieht:** in der Tagesliste den Knopf „Einwilligungen"
    (`Gruppeneinwilligungen.tsx`, eingehängt in `Gruppenliste.tsx` — bei
    der Fachkraft unter „Gruppe", bei der Leitung unter „Heute" in der
    aufgeklappten Gruppe). Dahinter je freigegebenem Thema der Text
    (zugeklappt) und zwei Listen: „eingewilligt" und „nicht eingewilligt",
    mit den Kindern, die HEUTE in der Gruppe sind. Nicht, wer geantwortet
    hat, nicht wann, nicht, ob widerrufen wurde; „nicht eingewilligt" heißt
    auch „noch keine Antwort", und das steht im Fenster
  - **Die Schnittstelle:** `GET /api/kita/gruppe/einwilligungen` — derselbe
    Zugang wie zur Tagesliste (`gruppenzugang`: Dienst, Dienstzeit,
    eingestempelt; die Leitung nennt die Gruppe), aber OHNE den Notausgang:
    Der ist für das Kind an der Tür da, nicht für die Frage, ob fotografiert
    werden darf. Über den Notausgang steht statt des Knopfes da, warum.
    Gelesen werden nur offene, freigegebene Themen des Hauses; der Stand
    kommt aus der einen Regel (`einwilligungsstand`, mit denen, die heute
    sorgeberechtigt eingetragen sind)
  - **Der Stand ist der von jetzt:** Die Tagesliste sagt nur, OB es etwas
    zu sehen gibt (`mitEinwilligungen`). Den Stand lädt erst das Fenster —
    bei jedem Öffnen neu, beim Zurückkehren in die App von selbst, und mit
    „neu laden". Was dasteht, verschwindet, BEVOR neu geladen wird; nach
    einem Fehler (kein Netz, inzwischen ausgestempelt) steht keine Liste da,
    sondern der Satz. Oben steht die Uhrzeit des Stands
  - **Im Zugriffsprotokoll** steht jedes Öffnen und jedes Nachladen als
    eigene Zeile („Stand der Einwilligungen einer Gruppe geöffnet"), mit der
    Gruppe, ohne ein einzelnes Kind. Die Tagesliste zu laden steht dafür
    nicht drin; ein Öffnen, bei dem kein Thema freigegeben war, auch nicht
    (dann stand kein Kind da); eine Ablehnung auch nicht
  - **Die Eltern erfahren es:** Im Fenster zu einem freigegebenen Thema
    steht „Die Fachkräfte der Gruppe sehen, ob für … eingewilligt ist —
    nicht, wer geantwortet hat." — aus dem frischen Stand der Seite, nicht
    aus dem, was beim Öffnen dastand (es gehört nicht zum Unterschriebenen).
    Im Verzeichnis der Verarbeitungen stehen die Fachkräfte als dritter
    Empfänger, mit der Einschränkung
  - **Umgedreht aus §367:** Der Wächter und der Browser-Check, die den Haken
    VERBOTEN (er hätte nichts bewirkt), verlangen ihn jetzt; die
    Gegenproben `S08` und `S28`, die ihn hineinsetzten, setzen ihn jetzt
    VOR (ein neues Thema beginnt mit gesetztem Haken); die Muster von `S07`
    und `S27` sind verlängert (der neue Handgriff steht unter derselben
    Bedingung wie „Beenden"). In jeder Datei steht, was vorher dastand
  - **Eigene Fehler, gefunden und behoben:** (1) Die Schnittstellenprüfung
    erwartete fünf Antworten, wo sieben stehen — verzählt; der Check war
    rot, das Programm richtig. (2) Die Browserprüfung zählte die Anfragen
    nach dem Stand am Browser: Wo der Offline-Helfer läuft, sieht der jede
    zweimal (die der Seite und seine Weitergabe). Vier Checks rot; im
    Zugriffsprotokoll stand richtig EINE Zeile je Öffnen. Gezählt werden
    jetzt die Anfragen der Seite. (3) Dieselbe Prüfung verlangte 44 Pixel
    für die Handgriffe in der Zeile der Leitung — das sind seit §367
    Textverweise von 20 Pixeln. Die Behauptung war falsch, nicht die Seite
    anders als vorher; siehe §372. (4) Im Kopf des neuen Bausteins stand,
    die Tagesliste werde „alle paar Sekunden aufgefrischt". Sie lädt beim
    Einhängen, nach jeder Buchung und beim Zurückkehren in die App.
    Berichtigt — und die Fälle der Prüfung folgen dem, was wirklich
    geschieht (der Knopf verschwindet erst mit dem nächsten Laden der
    Liste). (5) Das Fenster hielt seinen Zustand in dem Baustein, der
    zwischen „Notausgang" und „offen" umschaltet: Ein offenes Fenster mit
    altem Stand hätte einen Wechsel überleben können. Der Zustand lebt
    jetzt eine Ebene tiefer und wird je Gruppe neu eingehängt. Beim
    Durchlesen gefunden, nicht hergestellt. (6) Die Rückfrage
    „Freigeben?" war rot wie beim Löschen (die Voreinstellung des
    Bausteins); jetzt dunkelblau. (7) Der Wächter zu „nach einem Fehler
    wird gesetzt, was kam — nämlich nichts" hielt nur den Befehl fest; die
    Gegenprobe `G16` setzte eine Bedingung davor und blieb unbemerkt.
    Jetzt gehört der Zeilenanfang zum Muster
  - **Was daraus in `pruefungen/README.md` steht:** wo der Offline-Helfer
    läuft, sieht der Browser jede Anfrage zweimal; ein Wächter hält die
    Zeile fest, nicht nur den Befehl; was ein anderer Baustein tut, wird
    nachgesehen, bevor es dasteht
  - **Gesetzt, und in `DEINE-LISTE.md`:** nur Ja oder Nein für die Gruppe;
    kein Notausgang; die Freigabe lässt sich auch nach Antworten ändern;
    wer schon geantwortet hat, liest von einer späteren Freigabe erst, wenn
    er das Thema wieder öffnet
  - **NICHT gebaut:** der Abschnitt in der Akte des Kindes (§371,
    herausgelöst — die Ansicht der Gruppe war für sich ein ganzer Schritt);
    eine Mitteilung an die Eltern bei einer nachträglichen Freigabe
  - **Gesehen, nicht geändert:** (a) Die Handgriffe in der Zeile eines
    Themas sind am Telefon 20 Pixel hoch (§372). (b) Die Rückfrage nennt
    den Titel, den die Leitung gesehen hat; hat eine zweite Leitung ihn
    inzwischen geändert (das geht nur vor der ersten Antwort), gilt die
    Freigabe trotzdem dem Thema. (c) Der Knopf in der Tagesliste weiß von
    der Freigabe nur vom letzten Laden der Liste: Nimmt die Leitung sie
    zurück, steht er noch da, und dahinter „kein Thema freigegeben"
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ~~**Durchprüfen, vierter Teil — Löschen heißt löschen: ein Unternehmen mit allem, Dateien mit ihrem Inhalt**~~ ✅ §412
  - **§405 Ein Unternehmen endgültig löschen**
    (`src/lib/unternehmen-loeschen.ts`): Die Liste der Tabellen kommt zur
    Laufzeit aus dem Bauplan. Zum Unternehmen gehört, was eine von vier
    Kennungen trägt (Unternehmen, Standort, Person, Konto) und auf DIESES
    Unternehmen, einen seiner Standorte, eine seiner Personen oder eines
    seiner Konten zeigt; was per Verknüpfung daran hängt, geht mit; fünf
    Tabellen hängen über eine andere Kennung (das Kind, die Bewerbung, die
    Adresse eines Kontos) und haben eine eigene Zeile; elf gehören keinem
    Unternehmen und stehen mit ihrem Grund in einer Liste. Eine Tabelle, die
    in keine Gruppe fällt, lässt den Modultest rot werden. Die Kinderdaten
    gehen weiter zuerst (§302), die Zeile des Unternehmens zuletzt — bricht
    der Lauf ab, räumt derselbe Knopf den Rest weg
  - **Die Sicherungen:** ohne Kennung des Unternehmens geschieht nichts;
    keine Tabelle wird ohne Bedingung geleert (eine leere Liste ist keine
    Bedingung — bei Prisma hieße sie „alles"); ein Konto des Betreibers geht
    nie, auch wenn es am Unternehmen hängt — es wird nur gelöst. **Was mit
    Absicht bleibt:** das Protokoll des Betreibers; dort steht die Löschung,
    und frühere Einträge nennen Namen
  - **Die Prüfung `a90-unternehmen-loeschen.mjs` (18 Checks):** OPFER und
    NACHBAR, je eine Zeile in jeder der 118 Tabellen, die zu einem
    Unternehmen gehören können. Nach dem Löschen: Keine Zeile gehört dem
    Opfer mehr, und kein Textfeld irgendeiner Tabelle zeigt mehr auf eine
    seiner Kennungen; beim Nachbarn steht jede Zeile Wort für Wort; in jeder
    Tabelle fehlen genau so viele Zeilen, wie dem Opfer gehörten; seine
    Konten sind draußen. Am Ende geht auch der Nachbar so
  - **§411 Dateien** (`src/lib/dateien-loeschen.ts`): `objektWegraeumen`
    rief nur auf, wer ein gescheitertes Hochladen aufräumte. In zwei
    Schritten: Der Schlüssel des Objekts wird in `ObjektRest` vermerkt und
    die Zeile gelöscht (in einer Transaktion, wenn es eine gibt); danach
    wird das Objekt entfernt und der Vermerk gestrichen. Zeigt inzwischen
    wieder eine Zeile auf den Schlüssel, bleibt das Objekt. Zeilen von
    Dateien löscht im ganzen Programm nur noch diese eine Funktion (Wächter)
  - **Eigene Fehler:** Die erste Fassung der Prüfung zählte das Konto des
    Betreibers, das sie mit Absicht ans Opfer gehängt hatte, als „Rest" —
    drei rote Zeilen. Daran fiel auf, dass das Konto danach auf ein
    Unternehmen zeigte, das es nicht mehr gibt; es wird jetzt gelöst. Und
    die Berichtigung zu den Gegenproben in der Kopie steht oben in der Zeile
    „Nachweisstand". **Und §377 b ist damit erledigt:**
    `kita-eltern-erklaerung` wurde in der Kette rot („Der Freitag ist
    angehakt"). Ich hielt es zuerst für den bekannten Wackler allein (die
    Prüfung wartete auf eine von drei Antworten der Seite), behob das — und
    sie blieb rot. Erst eine Fassung, die an der Stelle ausgab, was sie las,
    zeigte die zweite Hälfte: Das Formular steht nach dem Öffnen für ein
    Bild im Ausgangszustand und füllt sich dann. Die Prüfung wartet jetzt
    auf alle drei Antworten UND einen Augenblick nach dem Öffnen; dieselbe
    erste Hälfte ist in `kita-eltern-einwilligungen` nachgezogen
- [ ] **§413 Was im Objektspeicher von früher verwaist liegt, kennt das Programm
      nicht mehr** — Folge von §411. Seit §412 wird der Inhalt einer Datei mit
      ihr gelöscht; was davor nur als Zeile gelöscht wurde, liegt weiter im
      Speicher, ohne Eintrag, der auf es zeigt. Finden lässt es sich nur über
      eine Liste der Objekte im Speicher, abgeglichen mit `StoredFile` — der
      Schlüssel, mit dem das Programm arbeitet, darf Objekte holen, ablegen und
      löschen, aber nicht auflisten (nachzusehen). Frage an den Betreiber in
      `DEINE-LISTE.md`. Dazu: Ein Vermerk in `ObjektRest`, der sich nicht
      abarbeiten ließ, kommt erst beim NÄCHSTEN Löschen irgendeiner Datei
      wieder dran — einen eigenen täglichen Lauf gibt es nicht
- [x] ~~**Durchprüfen, dritter Teil — Sitzungen lassen sich beenden, und das Konto folgt der Person**~~ ✅ §407
  - **Wie es gefunden wurde:** beim Lesen für §405 — was geschieht mit den
    offenen Sitzungen eines Unternehmens, das gelöscht wird? Nichts:
    `verifySessionToken` prüfte Unterschrift und Alter. `requireRole` läuft
    an jeder Schnittstelle und soll keine Datenbank fragen (§289); deshalb
    konnte nichts eine Sitzung beenden
  - **Die Sitzungen:** Am Konto steht `sitzungenAb`. Ein Haken am Klienten
    der Datenbank (`prisma.ts`) setzt es, wenn ein Schreiben Passwort,
    Rolle, Person, Standort, Unternehmen oder Bereiche eines Kontos ändert —
    an einer Stelle, damit es keine Schnittstelle vergessen kann —, und lädt
    nach jedem Schreiben an einem Konto eine Tabelle im Arbeitsspeicher neu
    (sofort, nach einer und nach fünf Sekunden, und sonst jede Minute).
    `verifySessionToken` fragt diese Tabelle: Ein Konto, das es nicht mehr
    gibt, hat keine gültige Marke; eine Marke von vor dem Zeitpunkt gilt
    nicht mehr. Nach einem neuen Passwort bekommt das Gerät, an dem es
    geändert wurde, eine neue Marke
  - **Drei Fälle, in denen die Tabelle nicht entscheiden kann — und was dann
    gilt:** noch nichts geladen (die Marke gilt; sonst wäre nach jedem
    Ausrollen jede:r abgemeldet); das Konto fehlt, die Marke ist aber jünger
    als die Tabelle (sie gilt, es wird neu geladen); das Laden scheitert
    (die alte Tabelle gilt weiter)
  - **§409 Das Konto folgt der Person:** `reassignLocationAdmin` und
    `updateEmployee` änderten nur `Employee`. Entschieden wird aber überall
    nach `User` — aus ihm entsteht die Sitzung. `kontoNachziehen` zieht
    Rolle, Standort und Unternehmen am Konto nach (und an einer noch nicht
    angenommenen Einladung), aber nur, wenn sich der Wert wirklich geändert
    hat: Die Masken schicken den Standort immer mit, und sonst wäre eine
    Person nach jeder Korrektur ihrer Telefonnummer abgemeldet. Leitung
    eines Standorts wird nur noch, wer dort arbeitet; die Seite sagte
    „Standortleitung gewechselt", ohne die Antwort anzusehen
  - **Die Prüfung `a9-sitzungen.mjs` (23 Checks):** ein eigenes Unternehmen,
    zwei Häuser, zwölf Konten. Jedes meldet sich an, dann geschieht etwas
    über dieselben Schnittstellen wie in den Masken, und die ALTE Marke wird
    noch einmal vorgezeigt — gelöscht, neues Passwort, zurückgesetztes
    Passwort, Leitung gewechselt, Haus gewechselt, auf einen Bereich
    begrenzt, an der Schnittstelle vorbei gelöscht. Dazwischen die
    Gegenproben: Wer nichts getan hat, bleibt die ganze Zeit drin
  - **Eigene Fehler:** Die erste Fassung von `updateEmployee` zog das Konto
    bei JEDEM Speichern nach, in dem der Standort vorkam — die Masken
    schicken ihn immer mit; bemerkt beim Schreiben, bevor es lief, und als
    Gegenprobe festgehalten (`SZ08`). Die Prüfung rief das Profil zuerst mit
    der falschen Methode auf (405): fünf rote Zeilen, die nichts über das
    Programm sagten. Und der Haken war zuerst so angemeldet, dass eine
    Gegenprobe an ihm ohne Neustart die alte Fassung geprüft hätte. **Der
    schwerste, gefunden erst von der Kette:** Der Haken in `prisma.ts`
    fasste den Klienten der Datenbank schon beim LADEN der Datei an — und
    die Datei landet über `entities.ts` auch im Browser, wo der Klient eine
    Attrappe ist, die bei jedem Zugriff wirft. Im ersten Anlauf waren 5033
    von 5035 Systemprüfungen und alle Modultests grün, aber auf jeder Seite,
    die das Bündel lädt, stand eine Ausnahme in der Konsole; sechs
    Browser-Prüfungen meldeten es. Jetzt läuft der Haken nur auf dem Server,
    ein Wächter hält es fest. Die zwei roten Systemprüfungen desselben
    Anlaufs (`a7`, `ab-kita-eltern`) hielten an einer Sitzung fest, die
    jetzt zu Recht endet — beide melden das Konto danach neu an
- [ ] **§408 Ein Unternehmen kann einer ausgeschiedenen Person den Zugang nicht
      selbst nehmen** — gefunden mit §407 und NICHT behoben. Es gibt keinen
      Schalter „Zugang gesperrt"; ein Konto löschen kann nur der Betreiber
      (`DELETE /api/users/[id]`, `DELETE /api/employees/[id]`); die Anmeldung
      fragt weder nach `Employee.active` noch nach dem Austrittsdatum (das
      kennt nur die Lohnabrechnung). Wer geht, kann sich weiter anmelden, bis
      der Betreiber das Konto entfernt. Vorschlag in `DEINE-LISTE.md`
      (Schalter in der Akte, dazu von selbst ab dem Tag nach dem Austritt);
      wartet auf ein Ja. Seit §407 ließe sich eine solche Sperre auch sofort
      durchsetzen
- [x] ✅ **Erledigt mit §412** (der Schlüssel wird vorgemerkt, das Objekt danach
      entfernt) — **§411 Wird die Zeile einer Datei gelöscht, bleibt ihr Inhalt im
      Objektspeicher** — gefunden beim Lesen für §405 und NICHT behoben. Mit
      dem Treiber `r2` (so läuft es live) liegt der Inhalt im Speicher von
      Cloudflare; `objektWegraeumen` wird nur nach einem gescheiterten
      Hochladen und beim Umzug des Speichers aufgerufen. Wo Zeilen von
      `StoredFile` gelöscht werden — eine zurückgenommene Chat-Datei
      (`chat/[id]/route.ts`), die Unterlagen einer gelöschten Person
      (`dsgvo-loeschung.ts`: „Hart löschen, nicht nur markieren") —, bleibt
      das Objekt liegen, und niemand kommt mehr an es heran. **Nächster
      Schritt, zusammen mit §405**
- [x] ~~**Durchprüfen, zweiter Teil — was „Löschen" beim Betreiber wirklich tat, und wer ein Gerät für Mitteilungen anmelden darf**~~ ✅ §404
  - **§350 Standort löschen:** `DELETE /api/locations/[id]` (nur der
    Betreiber) rief `prisma.location.delete` — und das Schema ist mit
    Absicht fast ohne Verknüpfungen gebaut (zwölf im ganzen Schema, alle an
    Untertabellen). 59 Tabellen tragen den Standort als bloße Kennung; ihre
    Zeilen blieben stehen, und keine Seite zeigte sie mehr. Notiert war es
    bei §350 nur für die Tabellen der Kita-Edition; betroffen waren alle.
    Jetzt in `src/lib/standort-loeschen.ts`: Die Liste der Tabellen kommt
    zur Laufzeit aus dem Bauplan der Datenbank (jede mit `locationId`); 18
    gelten als Einstellungen und gehen mit (`GEHT_MIT`), jede andere hält
    das Löschen auf — auch eine, die morgen dazukommt. Zählen und Löschen in
    einer Transaktion. Die Antwort (409) nennt je Tabelle, was hängt; die
    Maske zeigt die Liste und verspricht nichts mehr, was nicht geschieht
  - **Warum nicht „alles mitlöschen", wie die Maske es versprach:** Zeiten,
    Abrechnungen und Kinderakten haben Aufbewahrungsfristen. Was mit einem
    Haus geschieht, das schließt, ist eine Frage an den Betreiber
    (`DEINE-LISTE.md`: stilllegen statt löschen?)
  - **Die Prüfung `a8-standort-loeschen.mjs` (22 Checks):** ein eigenes
    Unternehmen mit fünf Standorten. An zweien legt sie in JEDER der 59
    Tabellen eine Zeile an (aus dem Bauplan, nicht aus einer Liste in der
    Prüfung), dazu fünf Zeilen, die per Verknüpfung an einer Einstellung
    hängen. Abgelehnt wird mit GENAU den 41 Tabellen, die aufhalten sollen;
    ohne sie gelöscht, und in keiner Tabelle bleibt etwas zurück; am
    Nachbarstandort steht danach jede Zeile noch
  - **§376 und ein Fund daneben — die Anmeldung eines Browsers für
    Mitteilungen:** (a) NEU GEFUNDEN: Seit §111 entschied
    `assertEmployeeAccess`, wer für eine Person ein Gerät anmelden darf. Das
    hält Beschäftigte von den Kolleg:innen fern — eine Leitung oder
    Geschäftsführung darf aber an die Daten ihrer Leute und konnte damit ihr
    EIGENES Gerät als Empfänger für deren Mitteilungen eintragen. Jetzt
    kommt die Person aus der Sitzung, wie bei der Anmeldung für die App
    (§139). Die Mandantenprüfung aus §399 konnte das nicht finden: Die
    Leitung des eigenen Hauses ist dort keine Angreiferin. (b) Die Adresse:
    nur https, kein Port, keine Zugangsdaten, nur die Rechner der
    Browser-Hersteller — dieselbe Funktion wie für die Geräte der Eltern
    (§375). (c) Höchstens zehn Geräte je Person, das älteste macht Platz.
    (d) Vor jedem Versand wird jede Adresse noch einmal geprüft; was nicht
    besteht, wird entfernt und nicht angerufen — so sind auch die Zeilen von
    vor §404 erfasst. (e) Die Seite sagte „aktiviert", ohne die Antwort des
    Servers anzusehen
  - **§403 Die Meldung über dem Kreuz:** Ein Klick irgendwo auf die Meldung
    nimmt sie weg; wer in ihr Text markiert hat, behält sie. Festgehalten in
    `kita-heimweg.mjs` an der Stelle, an der es aufgefallen war: zwei
    Meldungen, die zweite über dem Kreuz der Akte — der erste Klick auf die
    Stelle nimmt die Meldung, der zweite schließt die Akte
  - **Die Zahlen in der Übersicht des Betreibers:**
    `Location.employeeCount`, `Customer.seatsUsed` und
    `Customer.locationsCount` werden beim Anlegen auf 0 gesetzt und danach
    von niemandem mehr geändert — „0/50 Plätze" bei fünfzehn Beschäftigten,
    „0" neben dem Knopf „Standort löschen". Aufgefallen am Bild der Maske.
    Sie werden jetzt gezählt (aktive Beschäftigte, vorhandene Standorte)
  - **Eigene Fehler:** In den Kommentaren stand zuerst „sechzig Tabellen" —
    mein Sieb hatte `Customer.locationsCount` mitgezählt; es sind 59. Die
    Prüfung `e-kommunikation` meldete ihr Gerät bis hierher mit einer
    erfundenen Adresse und zwei erfundenen Wörtern als Schlüssel an und ließ
    es in der Tabelle stehen — sie hat damit seit §111 bestätigt, dass die
    Schnittstelle alles annimmt. Und zwei Dinge aus der Kette zu §399, die
    dort schon stehen: die Meldung über dem Kreuz (jetzt behoben) und der
    Fehlalarm an der Datenschutzerklärung
- [x] ✅ **Erledigt mit §412** (alles, was zum Unternehmen gehört, geht; die Liste
      der Tabellen kommt aus dem Bauplan der Datenbank) —
      **§405 „Unternehmen endgültig löschen" lässt fast alles liegen** — gefunden
      beim Lesen für §350 und NICHT behoben. `DELETE /api/customers/[id]` mit
      `mode: 'hard'` entfernt die Kinderdaten (§302), die Texte zu den Stufen
      (§399) und die Zeile des Unternehmens. 79 Tabellen tragen das
      Unternehmen als bloße Kennung, dazu alle, die nur an Standort oder
      Person hängen: Konten, Beschäftigte, Standorte, Zeiten, Abrechnungen,
      Chat, Dateien bleiben stehen, und die Konten können sich weiter
      anmelden. Die Maske sagt „Alle Daten werden unwiderruflich gelöscht".
      Für einen Kunden, der geht, ist das Löschen Pflicht (Art. 28 Abs. 3
      lit. g DSGVO). **Nächster Schritt des Durchprüfens** — mit einem
      Unternehmen, das in jeder Tabelle eine Zeile hat, als Nachweis, dass
      nichts liegen bleibt und beim Nachbarn nichts fehlt
- [ ] **§406 Der Status eines Unternehmens hat keine Wirkung auf den Zugang** —
      gefunden mit §405 und NICHT behoben. „Gesperrt", „Gekündigt" und
      „Deaktivieren" (das setzt `status: 'cancelled'` und `deletedAt`) ändern
      nur die Liste des Betreibers; weder die Anmeldung noch eine Sitzung
      fragt danach. Scharf geschaltet ist es mit Absicht nicht: Weil der
      Status bisher nichts bewirkte, kann er auf dem Live-System falsch
      stehen, und dann wäre jemand ausgesperrt. Entscheidung des Betreibers
      (`DEINE-LISTE.md`, Abschnitt 2)
- [x] ~~**Durchprüfen, erster Teil — die Mandantentrennung, und vier Funde an gemeinsamen Bausteinen**~~ ✅ §399
  - **Wie es gefunden wurde:** Für §350 las ich `DELETE /api/locations/[id]`
    — und darüber stand `PATCH`, das nur die Rolle prüfte und den ganzen
    Rumpf der Anfrage an die Datenbank weiterreichte. Ein Sieb über alle 312
    Schnittstellen nannte fünfzig Verdächtige; statt sie einzeln zu lesen,
    habe ich die Prüfung `pruefungen/a7-mandantentrennung.mjs` gebaut. Sie
    fand mehr als das Lesen
  - **Über Unternehmen hinweg (alle geschlossen):** Einladungen — jede
    Leitung jede Rolle, auch die des Betreibers, und in jedes Unternehmen;
    fremde Einladungen erneut verschicken und zurückziehen. Standort lesen
    und ändern (mit allen Feldern: Unternehmen, Freischaltung der
    Dienstplanung), die Leitung tauschen; Bereich umbenennen und löschen.
    Eine Person lesen, ihr Bild und ihr Planungsprofil setzen; alle Profile
    aller Unternehmen lesen. Für jede Person eine Arbeitszeit anlegen, eine
    Monatsfreigabe setzen; alle Freigaben aller Unternehmen lesen. Notizen
    zum Planungszeitraum lesen, anlegen, löschen. Die Rangliste eines
    Standorts. Die Vertretungsanfragen ALLER Unternehmen (als Leitung ohne
    Standort in der Anfrage). Jede Zuschlagsregel löschen. Jeder Person eine
    Mitteilung in die Glocke stellen (Frühwarnung, „Kollegin kontaktieren").
    Eine Stellenanzeige an einen fremden Standort hängen. Die Texte zu den
    Stufen des Workforce-Score: EINE Liste für alle Unternehmen, in die jede
    Geschäftsführung schrieb — jetzt je Unternehmen (`KundenLevelBonus`)
  - **Im selben Unternehmen (alle geschlossen):** Fachkräfte lasen in Listen
    die Abwesenheiten (mit Vermerk), Urlaubsanträge (mit Grund), Zeiten,
    Monatsabschlüsse, Überstunden- und sonstigen Anträge aller Kolleg:innen
    ihres Standorts, stellten Anträge in fremdem Namen und löschten fremde.
    Die Leitung eines Hauses las die Auswertungen des Nachbarhauses
    (Krankentage und Belastung je Person) und die des ganzen Unternehmens,
    änderte Akten und entschied Anträge dort, legte dort Beschäftigte an,
    und bekam in der Liste der Beschäftigten alle Häuser vollständig
    (Telefon, Geburtsdatum, Konten). Sie sah auch die offene Einladung an
    eine neue Geschäftsführung — samt dem Link, mit dem man sie annimmt
  - **Womit geschlossen:** vier gemeinsame Fragen in `src/lib/scope.ts` —
    `assertLocationAccess`, `assertCustomerAccess`,
    `assertInvitationAccess`, `auswertungsStandort` — neben
    `assertEmployeeAccess` (§109). Fremd und unbekannt sehen gleich aus
    (404). An Standort und Person gelten Listen der Felder, die
    Geschäftsführung und Leitung ändern dürfen; Unternehmen und Rolle setzt
    nur OKUN
  - **Die Prüfung:** ein OPFER (ein Unternehmen, zwei Häuser, in 73 Tabellen
    eine Zeile mit einem Kennwort in jedem Text — 25 von Hand, 48 aus dem
    Bauplan der Datenbank) und ein ANGREIFER. Sie liest aus dem Quelltext,
    welche Schnittstellen es gibt und welche Felder jede nimmt, und ruft
    jede mit jeder Methode auf — als fremde Geschäftsführung, Leitung,
    Fachkraft, als Leitung des Nachbarhauses und als Kollegin. Leseleck: ein
    Kennwort in einer Antwort. Schreibleck: Die DATENBANK sieht danach
    anders aus (verglichen unmittelbar vor und nach jedem Angreifer). Rund
    14.000 Anfragen, drei Minuten. Was mit Absicht geht, steht mit Grund in
    ihrer Liste `ERLAUBT`
  - **Eigene Fehler an der Prüfung, vier:** (a) Die erste Fassung verglich
    mit einem Stand von früher und schrieb fünf Änderungen dem Falschen zu
    (was die Leitung des Nachbarhauses zu Recht anlegte, sah aus wie das
    Werk des fremden Unternehmens). (b) Sie fragte Listen nur „mit Person" —
    drei Lecks „nur mit Standort" zeigten sich erst im zweiten Lauf. (c) Das
    Opfer hatte zuerst in 25 Tabellen eine Zeile; die Lücke bei den
    Vertretungsanfragen zeigte sich erst mit 72. (d) Gegen den
    Entwicklungsserver brauchte ein Lauf vierzig Minuten; gegen einen
    frischen Bau drei
  - **Die untere Leiste am Telefon (echter Fehler):** Eingeklappt ließ sie
    sich nicht zurückholen. Ein Tipp schickt dem Browser auch ein
    „mousemove" hinterher; die Hilfe „Leiste kommt, wenn die Maus an den
    Rand fährt" blendete sie ein, der Klick klappte sie gleich wieder zu.
    Jetzt fragt sie, WAS sich bewegt hat (`pointermove`). Gefunden von
    `leiste-mit-dem-finger.mjs` — die seit Wochen nicht mitlief. Seit wann
    es so war, weiß ich nicht; die Meldung vom ersten Lauf auf einem echten
    Telefon („relativ schwer zu öffnen", §278) passt dazu
  - **26 ältere Browser-Prüfungen liefen nicht mit; vier waren rot:** eine
    zu Recht (die Leiste), zwei verlangten einen alten Stand (`schaufenster`
    das Bild der Lohnabrechnung, das es seit §274 nicht mehr gibt;
    `einrichtung-kommt-mit-dem-paket` den Knopf „KI-Dienstplan erstellen",
    der seit §237 anders heißt), eine war an eine Novemberwoche gebunden
    (`krank-schlaegt-dienst` — sie rechnet jetzt mit der laufenden Woche und
    legt zurück, was dort im Plan stand). **Die Kette fährt jetzt alle.**
    Der Rundgang `alle-seiten-ohne-fehler` kannte 14 Seiten nicht, die seit
    Oktober dazukamen; er liest die Liste jetzt gegen den Quelltext und
    misst auf jeder Seite, dass kein `transform` zurückbleibt
  - **§345 erledigt:** Die Einblendung der Seite endete auf `translateY(0)`
    und hielt es fest — ein `transform`, das nichts verschiebt, aber jeden
    Dialog mit `fixed inset-0` an die SEITE band statt ans Fenster. Sie
    endet jetzt ohne. **§355 zum Teil:** (a) Masken schließen mit Escape (wo
    ein Klick daneben schließt), der Fokus geht in die Maske und danach
    zurück; die Löschfrage ist ein `alertdialog` mit Fokus auf „Abbrechen";
    (d) Meldungen liegen über den Masken und werden angesagt; (b) die
    Kopfzeile einer langen Maske bleibt stehen — die Knöpfe unten nicht, das
    bleibt offen; (c) bewusst nicht geändert
  - **§386, §387, §384, die Lint-Warnung:** Fünf Karten (eine davon im
    Elternbereich) zeigen Zeitpunkte in der Zeit von Berlin. Zwei
    Testdateien löschen die Zeitzone, wenn es vorher keine gab. Der Wächter
    des Fristenblatts vergleicht auch Beschreibung und Begründung. Die
    Warnung in `employee/krank/page.tsx` war ein kleiner echter Fehler: Die
    betriebliche Regel zur Krankschreibung fehlte in den Abhängigkeiten des
    Absendens
  - **Was die Kette fand — zwei rote Browser-Prüfungen, beide von mir:** (a)
    Seit die Meldungen über den Masken liegen, deckt die zweite von zwei
    Meldungen das Kreuz der Akte zu; `kita-heimweg` klickte auf die Stelle,
    traf die Meldung, die Akte blieb offen (60 von 62). Die Prüfung schließt
    jetzt erst die Meldungen — und der Fund am PROGRAMM steht unten als
    §403, er ist der nächste Schritt. (b) `alle-seiten-ohne-fehler` hielt
    einen Satz der Datenschutzerklärung („Bei fehlgeschlagenen Anmeldungen
    …") für eine Panne (94 von 95): Die Seiten ohne Anmeldung kamen mit §399
    in seine Liste, und ich hatte ihn danach nicht noch einmal allein laufen
    lassen. Beide nach der Korrektur gegen DENSELBEN Bau grün; am Programm
    ist dafür nichts geändert
  - **Bekannt und NICHT behoben:** §400 — in der Lohnverwaltung (gesperrt)
    liest die Leitung eines Hauses die Kurzarbeit-Zeiträume und die
    Krankenkassen der anderen Häuser ihres Unternehmens; es hängt an der
    offenen Frage, ob die Standortleitung Löhne sehen darf. §401 — 35
    Schnittstellen geben bei einem Serverfehler den Text der Ausnahme
    zurück. §402 — eine auf Bereiche eingeschränkte Geschäftsführung gilt
    außerhalb der Kita-Edition für alle Standorte. Und ein Kommentar in
    `admin/payroll/page.tsx` beschreibt die alte Einblendung (Lohn gesperrt,
    nicht angefasst)
  - **Gesetzt, und in `DEINE-LISTE.md` (Abschnitt 2, oben):** wer wen
    einlädt; was die Leitung von Beschäftigten anderer Häuser sieht; dass
    Fachkräfte in Listen nur Eigenes sehen; die Auswertungen je Haus; welche
    Felder am Standort die Geschäftsführung ändert
- [ ] **§400 Lohnverwaltung: die Leitung eines Hauses liest Angaben der anderen
      Häuser** — gefunden von `a7-mandantentrennung.mjs` und NICHT behoben (der
      Lohn ist gesperrt). `GET /api/payroll/kurzarbeit` nennt ihr die
      Zeiträume der Kurzarbeit aller Standorte ihres Unternehmens, `GET
      /api/payroll/umlagen` die Krankenkassen, bei denen deren Beschäftigte
      versichert sind. Über Unternehmen hinweg sind beide dicht. Hängt an der
      Frage in `DEINE-LISTE.md`: „Darf die Standortleitung Löhne sehen?". Dazu:
      `POST /api/payroll/calculate` und `GET /api/payroll/kurzarbeit` antworten
      auf eine Anfrage ohne brauchbare Angaben mit 500 statt 400
- [ ] **§401 35 Schnittstellen geben den Text einer Ausnahme an den Aufrufer** —
      `error: err.message` in der Antwort auf einen Serverfehler. Bei einer
      Angabe, die die Datenbank nicht versteht, steht dann ein halber
      Bildschirm aus ihrem Innern in der Antwort (Tabellen, Felder, Werte).
      Behoben an `POST /api/employees`; die übrigen stehen aus. Gehört zum
      Durchprüfen
- [ ] **§402 Eine auf Bereiche eingeschränkte Geschäftsführung gilt außerhalb der
      Kita-Edition für alle Standorte** — `allowedLocationScope` kennt die
      Einschränkung nicht (für die Kita-Edition zieht `requireKita` sie nach,
      §302). Die neuen Fragen aus §399 (`assertLocationAccess` und die anderen)
      bauen darauf und erben es. Gehört zum Durchprüfen
- [x] ✅ **Erledigt mit §404** (ein Klick irgendwo auf die Meldung nimmt sie weg) —
      **§403 Eine Meldung kann das Kreuz einer Maske zudecken** — Folge von §399
      (vorher lagen die Meldungen UNTER den Masken und waren nicht zu lesen).
      Stehen zwei Meldungen untereinander, liegt die zweite über dem Kreuz
      einer hohen Maske; am Telefon reicht dafür eine längere. Bis sie von
      selbst geht (vier Sekunden) oder jemand ihr eigenes kleines Kreuz
      trifft, lässt sich die Maske nicht schließen. Gefunden von
      `kita-heimweg.mjs` in der Kette zu §399. Vorgesehen: Ein Klick irgendwo
      auf die Meldung nimmt sie weg. **Nächster Schritt des Durchprüfens**
- [x] ~~**Stufe 11 — Vorfälle und Erste Hilfe: das Verbandbuch eines Hauses**~~ ✅ §398
  - **Was es gibt:** das Blatt `src/app/verbandbuch/[haus]/[jahr]/page.tsx`
    (eine Seite für sich, wie die Jahresmeldung), der Verweis im Reiter
    „Nachweise" (`KitaNachweise.tsx`), ein dritter Zweig in `GET
    /api/kita/vorfaelle` (`?locationId=…&jahr=…`) und `vorfaelleDesHauses`
    dahinter. Zur Wahl stehen das laufende Jahr und die fünf davor
    (`buchjahre`) — was älter ist, ist gelöscht. Keine Migration
  - **Wer es liest:** die Leitung des Hauses und die Träger-Ebene. Eine
    Fachkraft bekommt 403, ohne dass nach dem Haus gesehen wird — und damit
    auch jedes Gruppengerät; ein fremdes Haus sieht aus wie keines (404)
  - **Im Protokoll:** eine eigene Art `verbandbuch`, EINMAL je Abruf — nicht
    je Kind, wie bei den anderen Listen eines Hauses. In der Auskunft eines
    einzelnen Kindes erscheint der Abruf deshalb nicht. Haus, Jahr und Zahl
    der Einträge stehen im Änderungsprotokoll
  - **Eigener Fehler 1, am Druckbild gemerkt:** In der ersten Fassung
    brauchten vier Einträge zwei Seiten. Am Bildschirm war das nicht zu
    sehen — dort gibt es keine zweite Seite; gezeigt hat es die Seitenzahl
    des PDF. Im Druck steht das Blatt jetzt in 9 Punkt mit engeren Abständen
    (fünf bis sechs Einträge je Seite), und die Prüfung legt das PDF neben
    die Bilder
  - **Eigener Fehler 2, in der Prüfung:** Sie tippte auf den Reiter
    „Nachweise", während die Akte von eben noch darüber lag, und brach ab.
    Sie lädt die Seite jetzt vorher neu
  - **Eigener Fehler 3, eine eigene Regel nicht befolgt:** Ich habe den
    Reiter „Nachweise" geändert und vor der Kette nicht die beiden
    Browser-Prüfungen gefahren, die ihn festhalten. `kita-rueckblick` wurde
    in der Kette rot (54 von 55): Ihr Check nennt die Karten unter den
    Nachweisen wörtlich, und dort steht jetzt eine mehr. Am Programm war
    nichts; die Erwartung ist berichtigt, danach 55 von 55 gegen denselben
    Bau
  - **Gesetzt, und in `DEINE-LISTE.md`:** Punkt 10 bei „Vorfälle und Erste
    Hilfe" — darunter: Ein Ausdruck löscht sich nicht von selbst (das
    Programm löscht nach fünf Jahren, das Papier nicht); es steht unten auf
    dem Blatt
  - **Dazu festgehalten (kein Code):** die drei Entscheidungen des
    Betreibers vom 12.12.2026 — in „Als Nächstes", in `DEINE-LISTE.md` und
    im Konzept (Tabelle der Stufen)
  - **NICHT gebaut:** eine Datei zum Herunterladen (CSV) — das Blatt lässt
    sich als PDF sichern; eine Mitteilung an die Eltern; Fotos; die
    Unfallanzeige selbst. SSO und Gerätebindung: erst, wenn ein Kunde danach
    fragt
- [x] ~~**Stufe 11 — Vorfälle und Erste Hilfe: die Sicht der Leitung in der Kinderakte**~~ ✅ §397
  - **Was es gibt:** `src/components/kita/Aktenverbandbuch.tsx`, eingehängt
    in die Akte (`Kinderverwaltung.tsx`); der Baustein der Liste
    (`Verbandbuch.tsx`) kann jetzt auch „alles zu einem Kind" (`kindId`),
    das Formular auch einen vergangenen Tag (`mitTag`). Zeitpunkte stehen
    überall mit Jahr da — in der Akte liegen Einträge von vor Jahren
  - **Kleinigkeit, mit berichtigt:** In `DEINE-LISTE.md` stand über den
    sieben Fragen zu den Chips „Sechs Fragen"
  - **NICHT gebaut:** das Verbandbuch eines Hauses als Liste und Ausdruck
- [x] ~~**Stufe 11 — Vorfälle und Erste Hilfe: die Seite in der Gruppenliste**~~ ✅ §396
  - **Was es gibt:** ein neuer Baustein
    (`src/components/kita/Verbandbuch.tsx`: das Formular und das Fenster),
    eingehängt in die Gruppenliste (`Gruppenliste.tsx`: der Knopf im Blatt,
    der Hinweis an der Zeile, der Knopf „Verbandbuch"); in der Liste des
    Servers je Kind ein Feld `ersteHilfe` (`kinderdaten.ts`, Regel in
    `vorfall.ts`). Keine neue Schnittstelle, keine Migration
  - **Die Liste weiß nur, DASS:** Für die Zeile des Kindes liest der Server
    Tag, Uhrzeit und „Eltern informiert" — den Inhalt nicht. Der Hinweis
    gehört zum Stand der Liste (§359): Eine zweite offene Liste lädt von
    selbst nach, wenn irgendwo etwas festgehalten wird. Nach dem Verbandbuch
    fragt die Liste nie selbst
  - **Das Formular prüft mit derselben Regel wie der Server**
    (`vorfallPruefen`), bevor etwas hinausgeht; die Uhrzeit ist vorbelegt,
    der Arzt nicht. Der Knopf „Festhalten" ruht, solange die Liste ruht —
    auch in der kurzen Pause nach einer Änderung von selbst (§359)
  - **Eigene Fehler.** (1) **Eine Fehlermeldung blieb stehen, nachdem die
    Eingabe längst berichtigt war** — „Bitte angeben, ob eine ärztliche
    Behandlung nötig war" rot unter den Knöpfen, während „Nein" schon
    gewählt war. **Gesehen auf dem Bild, nicht in der Prüfung;** jetzt geht
    die Meldung mit der ersten Änderung, und ein Check hält es. (2) **Ein
    doppelter Punkt** nach der Begründung eines Zurückziehens („…
    eingetragen.“. Der Inhalt …") — ebenfalls auf dem Bild gesehen; die
    Begründung steht jetzt in ihrer eigenen Zeile. (3) **Ein Check prüfte
    nichts:** eine Schleife mit „await" darin ist immer wahr. Beim
    Gegenlesen gemerkt; jetzt wird der Text einmal geholt und Wort für Wort
    verglichen. (4) **Zwei ältere Wächter schlugen an, zu Recht:** Der eine
    kennt jeden Baustein, der am Gruppengerät erscheint, und kannte den
    neuen nicht; der andere wacht darüber, dass jeder buchende Knopf die
    Pause der Liste mitmacht — das Formular bekam sie unter einem Namen, den
    er für die rohe Angabe halten musste. Beide sind nachgezogen (mit je
    einer Gegenprobe), statt sie zu lockern. (5) **Zwei Erwartungen der
    Prüfung stimmten nicht** (das schließende Anführungszeichen der Seite
    ist ein anderes Zeichen als das der Tastatur). (6) **Ein Check hielt
    nicht, was sein Name sagte** („was in der Gruppe nebenan festgehalten
    ist, steht nicht in dieser Liste" — das Kind stand dort ohnehin nicht);
    er ist gestrichen. (7) **Fünf Checks der neuen Browser-Prüfung lasen
    sofort nach einem Tipp** — bevor die Seite neu gezeichnet hatte. Vier
    Läufe waren grün; der fünfte, der unveränderte Lauf vor der Runde `vsb`,
    war rot, und die Runde brach ab. Nicht wiederholt, bis es grün war: Die
    Prüfung wartet an diesen Stellen jetzt, bis dasteht, was sie lesen will
  - **Gesetzt, und in `DEINE-LISTE.md`:** ein neuntes Ding (in der Liste
    steht nur, DASS) — und wie du es ausprobierst
  - **NICHT gebaut:** die Sicht der Leitung (Abschnitt in der Kinderakte,
    Verbandbuch eines Hauses, Ausdruck); eine Mitteilung an die Eltern;
    Fotos; die Unfallanzeige selbst
  - **Gesehen, nicht geändert:** §388 (c), unten
- [x] ~~**Stufe 11 — Vorfälle und Erste Hilfe: zurückziehen, und die Wege am Gruppengerät**~~ ✅ §395
  - **Was es gibt:** die Schnittstelle
    `/api/kita/vorfaelle/[id]/zurueckziehen`, drei Spalten am Eintrag
    (Migration `20261218100000_kita_vorfall_rueckzug`), die Regel dazu in
    `vorfall.ts` (`rueckzugErlaubt`, `rueckzugPruefen`), und vier neue
    Einträge in der Liste der Wege des Gruppengeräts (`geraet.ts`). In den
    Antworten steht jetzt je Eintrag, ob diese Sitzung ihn zurückziehen
    dürfte
  - **Ergänzen und Zurückziehen sperren die Zeile des Eintrags** und sehen
    darunter nach, ob er zurückgezogen ist — an EINER Stelle. Ein Nachtrag
    kann so nicht in dem Augenblick entstehen, in dem der Eintrag
    zurückgezogen wird (und bliebe dann mit seinem Text unter einem Eintrag
    liegen, dessen Inhalt gerade gehen musste)
  - **Löschkonzept:** Ein zurückgezogener Eintrag hält kein Kind fest —
    weder beim restlosen Entfernen noch im täglichen Lauf — und geht mit dem
    Kind. Sonst bleibt er wie jeder Eintrag bis zum Ablauf der fünf Jahre:
    als Spur, dass hier etwas stand
  - **Eigene Fehler.** (1) **Zuerst sah die Schnittstelle zweimal nach, ob
    ein Eintrag zurückgezogen ist** — einmal vor dem Schreiben, einmal
    darunter. Das war doppelt gesichert, und eine Gegenprobe mit einem
    einzigen Fehler hätte es nie gefunden. Der Blick davor ist weg; es gilt
    der unter der Sperre. (2) **Eine Prüfung erwartete am Gerät „Weg zu"
    (403), wo es 405 gibt:** Ein Löschen existiert an der Adresse gar nicht.
    Die Prüfung ist berichtigt. (3) **Acht Gegenproben aus §394 trafen nach
    der Änderung nicht mehr** (der Musterabgleich hat es gemeldet); ihre
    Muster sind nachgezogen, und beide Runden von §394 sind gegen den neuen
    Stand noch einmal gelaufen. (4) **Ein Satz im Katalog stimmte nicht:**
    Von einem zurückgezogenen Eintrag bleibe „nur", wann er geschrieben und
    zurückgezogen wurde — dabei bleibt auch die Begründung. Beim Gegenlesen
    der Texte vor dem Gesamtlauf gemerkt; der Satz sagt es jetzt, und auch,
    warum die Auskunft sie nicht nennt
  - **Gesetzt, und in `DEINE-LISTE.md`:** ein achtes Ding (wer zurückziehen
    darf, und was bleibt) und eine fünfte Frage (passt die halbe Stunde;
    soll die Leitung allein zurückziehen dürfen)
  - **NICHT gebaut:** die Seiten; das Verbandbuch eines Hauses als Liste und
    Ausdruck; eine Mitteilung an die Eltern; Fotos; die Unfallanzeige selbst
- [x] ~~**Stufe 11 — Vorfälle und Erste Hilfe: der Server**~~ ✅ §394
  - **Was es gibt:** zwei Tabellen (`KindVorfall`, `KindVorfallNachtrag`,
    Migration `20261217100000_kita_vorfall`), die Regel
    (`src/lib/kita/vorfall.ts`), Lesen und Schreiben (`vorfalldaten.ts`),
    zwei Schnittstellen (`/api/kita/vorfaelle`, `/api/kita/vorfaelle/[id]`),
    der Eintrag im Löschkonzept mit Auskunft, Verzeichnis (Art. 30),
    Fristenprüfung und Zugriffsprotokoll. Der Entwurf steht im Konzept,
    §12.1.19
  - **Anders als zuerst entworfen:** Der Name des Kindes steht NICHT im
    Eintrag. Stattdessen gilt die Regel, die es schon gab — die Stammdaten
    bleiben, solange etwas Namentliches aufzubewahren ist —, jetzt auch für
    das Verbandbuch. Die Sätze dazu im Katalog (Stammdaten, Erklärungen,
    Einwilligungen) sind angepasst
  - **Zwei Sperren beim Festhalten:** die des täglichen Laufs und die der
    Aktenfelder, in dieser Reihenfolge; darunter wird das Kind noch einmal
    gelesen. Ein Eintrag kann so nicht in dem Augenblick entstehen, in dem
    sein Kind gelöscht wird
  - **Die Frage an den Träger** steht in der Fristenprüfung als „zu klären":
    ob die Pflicht bei seiner Unfallkasse auch für die Kinder gilt, ob fünf
    Jahre reichen, und welche Ausnahme des Art. 9 Abs. 2 DSGVO die
    Verarbeitung trägt
  - **Eigene Fehler.** (1) **Ein doppelter Tipp hätte zwei gleiche Einträge
    angelegt** — in einem Buch, aus dem sich nichts löschen lässt. Beim
    Gegenlesen vor den Gegenproben gemerkt; jetzt ist derselbe Vorfall
    zweimal geschickt EIN Eintrag. (2) **Dabei wäre ein nachgereichtes
    „Eltern informiert" still verloren gegangen** — aufgefallen an der
    Systemprüfung, die zwei Einträge anlegen wollte und einen bekam. Es wird
    jetzt am vorhandenen Eintrag festgehalten. (3) **Ein Check hing am
    Augenblick:** „zwei halten es gleichzeitig fest" lief an einem Eintrag
    von gestern — wer verlor, sah ihn danach nicht mehr und bekam 404 statt
    409. Jetzt an einem von heute. (4) **Drei ältere Gegenproben trafen
    nicht mehr** (`M50`, `W43`, `K81`), weil die neue Zeile in der Liste der
    aufgeräumten Tabellen an ihrer Stelle stand — der Musterabgleich hat es
    gemeldet, die Zeile steht jetzt woanders. (5) **Eine Gegenprobe fiel am
    falschen Test auf** (`VF024`): Sie nahm das Nachsehen ganz weg und damit
    auch eine der gezählten Stellen. Jetzt verschiebt sie es vor die Sperren
    und fällt am Wächter der Reihenfolge auf
  - **Gesetzt, und in `DEINE-LISTE.md`:** sieben Dinge und vier Fragen
  - **NICHT gebaut:** die Seiten; das Gruppengerät (seine Wege sind für
    diese Schnittstellen zu); das Zurückziehen eines Eintrags; das
    Verbandbuch eines Hauses als Liste und Ausdruck; eine Mitteilung an die
    Eltern; Fotos; die Unfallanzeige selbst
- [x] ~~**Stufe 9 — der Chip in der Kinderakte und am Tablet: die Seiten**~~ ✅ §392
  - **Was es gibt:** der Abschnitt „Chip" in der Kinderakte
    (`src/components/kita/Kinderchip.tsx`), das Einlesen auf der Seite des
    Tablets (`Gruppengeraet.tsx`), die Regel dazu für sich
    (`src/lib/kita/chipleser.ts`) und die Texte in Liste und Gruppenbuch.
    Keine neue Schnittstelle, keine Migration
  - **In der Akte:** tippen oder einlesen, Enter schickt ab. „ersetzen" geht
    nur mit, wenn in der Akte ein Chip STAND und die Leitung ihn ersetzen
    wollte; hat inzwischen jemand anderes einen zugewiesen, zeigt die Akte
    ihn, und die getippte Nummer bleibt im Feld. „Wegnehmen" fragt nach.
    Eine Handlung zur Zeit, auch über die Eingabetaste. Die Nummer steht
    nach dem Abschicken nirgends
  - **Am Tablet ist ein Lesegerät eine Tastatur.** Erkannt wird es an der
    Geschwindigkeit: mindestens acht Zeichen, höchstens ein Zwanzigstel
    einer Sekunde von Taste zu Taste, am Ende Enter. Jede Taste, die zu
    einer Nummer gehören könnte, wird so lange zurückgehalten und geht
    weiter, wenn nichts folgt. Der Lauscher steht VOR dem der Berührungen
    und dem der PIN; die beiden sind unverändert. Eine PIN hat höchstens
    sechs Ziffern — auch blitzschnell getippt ist sie kein Chip. Enter, vor
    dem nichts gehalten wird, wird nicht angefasst: Ein Knopf, mit der
    Tastatur gedrückt, bleibt ein Knopf
  - **Was das Tablet sagt, und was die Liste sagt:** vier Sekunden eine
    Meldung unten, ohne Namen, auch gesperrt. In der Liste „mit dem Chip
    gemeldet" — in der Zeile, in der Überschrift (nur wenn es für alle
    darunter stimmt, sonst „Gemeldet"), im Blatt des Kindes, unter „Heute"
    und im Gruppenbuch
  - **Geprüft:** 29 Tests (`kita-chipleser.test.ts`), 50 Checks im Browser
    (`browser/kita-chip`, zwei Fenster, sechs Bilder), Gegenproben in
    `s392.py`. Die sechs anderen Browser-Prüfungen, die Tablet-Seite, Liste
    und Akte festhalten, liefen vorher einzeln gegen die Änderung: alle
    grün. Die Zahlen stehen in der Zeile „Nachweisstand" oben
  - **Eigene Fehler.** (1) **Zwei Stellen nannten eine Meldung vom Chip
    weiter „von den Eltern":** die Überschrift über den wartenden Meldungen
    („Von den Eltern gemeldet · 2") und die Zeile unter „Heute" im Blatt
    („von Eltern, unbestätigt"). Die Browser-Prüfung war beim ersten Lauf
    grün, 47 von 47 — sie suchte „von den Eltern gemeldet" klein geschrieben
    im sichtbaren Text, und die Überschrift wird in Großbuchstaben gezeigt.
    **Gesehen auf den Bildern, nicht in der Prüfung.** Beide Stellen sind
    berichtigt; die Prüfung liest jetzt den Text der Seite statt des Bildes
    und den Wortlaut der Überschrift selbst. (2) **Eine Gegenprobe fiel an
    der ganzen Testdatei auf statt an ihrem Test** (`CB015`): Ein Wächter
    schnitt seinen Quelltext schon beim Laden der Datei aus; fehlte die
    Marke, brach die Datei ab. Jetzt schneidet er im Test. (3) Ein
    Anführungszeichen im Text einer Seite (der Lint hat es gemeldet). (4)
    **Vor dem Schreiben verworfen:** Die erste Fassung der Regel hätte jedes
    Enter zurückgehalten — wer das Tablet mit einer Tastatur bedient, hätte
    keinen Knopf mehr drücken können. Geschluckt wird Enter jetzt nur am
    Ende eines Chips. (5) **Eine Gegenprobe blieb in ihrer ersten Fassung
    unbemerkt** (`CB302`): Sie warf ihren Fehler in einem Zeitgeber, und auf
    einer Seite mit gestellter Uhr kommt der bei der Prüfung nicht an —
    nachgemessen an einer leeren Seite. Der Check „Keine Seite hat einen
    Fehler geworfen" zeigt also weniger, als sein Name sagt (§393, unten);
    die Gegenprobe lehnt jetzt eine Zusage ab und fällt auf. (6) **Der Satz
    in der Akte hatte zuerst keinen Test** — und sein Datum muss das von
    Berlin sein, wo auch immer der Rechner steht. Vor dem Gesamtlauf
    gemerkt; jetzt ein Test, der die Zeitzone selbst umstellt, mit `CB025`
  - **Gesetzt, und in `DEINE-LISTE.md`:** zwei weitere Dinge (10 und 11:
    woran das Tablet ein Lesegerät erkennt; was es dem Kind sagt) und eine
    siebte Frage: ob die Schwelle zu den Geräten passt — mit der Bitte,
    eines auszuprobieren
  - **NICHT gebaut:** abmelden per Chip; der Vorname auf dem Tablet; ein
    Chip, der am Tablet von Hand eingetippt wird (die Seite erkennt das
    Gerät gerade an der Geschwindigkeit); Kiosk, Räume, Lesegeräte als
    Bestand
  - **Gesehen, nicht geändert:** §393 (unten)
  - **NICHT geprüft:** ein echtes Lesegerät; ein iPad; ein Chip, während am
    Tablet jemand in einem Feld schreibt (nur ein Wächter)
- [ ] **§393 „Keine Seite hat einen Fehler geworfen" sieht nicht jeden
      Fehler** — gesehen bei §392 und NICHT geändert. Viele
      Browser-Prüfungen enden mit diesem Check (`pageerror`). Auf einer
      Seite, deren Uhr gestellt ist (`clock.install` — das tun fünf
      Prüfungen: `kita-chip`, `kita-geraete-leitung`, `kita-gruppengeraet`,
      `kita-heimweg`, `kita-listenstand`), kommt ein Fehler nicht an, der in
      einem Zeitgeber geworfen wird: Die gestellte Uhr führt den Zeitgeber
      selbst aus und reicht ihn nicht weiter. Nachgemessen an einer leeren
      Seite (ohne Uhr kommt er an, mit Uhr nicht; eine abgelehnte Zusage in
      beiden Fällen). Zu klären: ob die Seiten ihre Fehler selbst
      mitschreiben sollen, damit die Prüfung sie abliest. Gehört zum
      Durchprüfen
- [x] ~~**Stufe 9 — ein Chip wird am Tablet vorgehalten: der Server**~~ ✅ §391
  - **Was es gibt:** `POST /api/geraet/chip`
    (`src/app/api/geraet/chip/route.ts`), die Regel `chipMeldetAn`
    (`src/lib/kita/chip.ts`) und `kindZumChip` (`chipdaten.ts`). **Die Seite
    des Tablets, die einliest, gibt es noch nicht** — und den Abschnitt in
    der Kinderakte auch nicht. Keine Migration: Die Quelle „chip" war im
    Aufenthalt von Anfang an vorgesehen
  - **Ein Chip meldet an, und er meldet nur.** Angelegt wird ein Aufenthalt
    ohne Bestätigung, Quelle „chip", gemeldet vom Gerät (kein Konto eines
    Menschen) — dieselbe Art Meldung wie ein Tipp der Eltern (§306), mit
    derselben Bestätigung und demselben Hinweis aufs Telefon der Fachkräfte
    im Dienst. Gemeldet wird nur ein Kind, das erwartet wird. Schon gemeldet
    oder da: nichts, die Antwort sagt „schon". Schon gegangen oder für heute
    abgemeldet: nichts — dort fragt das Türschild nach (§312), und ein Chip
    kann nicht gefragt werden. **Ein Chip meldet nie ab**
  - **Am gesperrten Tablet, und deshalb ohne Namen.** Es genügt das Gerät
    (`requireGeraet`). Keine Antwort nennt ein Kind — nur, ob gemeldet
    wurde, und wenn nicht, ob schon eine Meldung da ist. Das Vorhalten
    verlängert das Entsperren nicht und steht in keinem Zugriffsprotokoll.
    Unbekannt, Gruppe nebenan, anderes Haus, nicht mehr oder noch nicht
    betreut: Wort für Wort dieselbe Antwort (404)
  - **Geprüft:** 11 neue Tests (`kita-chip.test.ts`, jetzt 39), 38 Checks an
    der Schnittstelle mit einem gekoppelten, nie entsperrten Gerät
    (`ay-kita-chip-lesen`), 27 Gegenproben (`s391.py`), alle gefunden
  - **Eigene Fehler.** (1) **Die neue Prüfung stolperte über einen Chip ohne
    Kind:** Eine Gegenprobe zu §390 (das Kind geht, sein Chip bleibt liegen)
    hatte in der Entwicklungsdatenbank eine solche Zeile hinterlassen, und
    beim Einrichten hieß es „dieser Chip gehört schon einem anderen Kind".
    `ax-kita-chip` räumt solche Zeilen beim Start weg — die neue Prüfung tat
    es nicht; jetzt auch sie. (2) **Die erste Fassung der Antwort verriet
    mehr als nötig:** Sie nannte die Lage des Kindes (abgemeldet, schon
    gegangen). Vor dem ersten Test auf „schon / nicht schon" verkürzt. (3)
    **Ich wollte dem Kind zuerst seinen Vornamen zeigen** („Hallo Mia"). Die
    Regel der Geräte-Schnittstellen — keine nennt ein Kind, weil sie am
    gesperrten Tablet gehen — steht seit §382 im Quelltext; ich habe sie
    erst beim Lesen wiedergefunden. Jetzt Frage 6 in `DEINE-LISTE.md`. (4)
    Zwei unsaubere Checks in der ersten Fassung der Prüfung (ein
    verschachteltes Zählen im Zugriffsprotokoll, ein Tippfehler in einem
    Vergleich) — vor dem ersten Lauf bereinigt. (5) **Die neue Schnittstelle
    stand nicht in der Liste der Schnittstellen ohne Rollenprüfung**
    (`a6-elternzugang.mjs` verlangt für jede eine Begründung). Der frische
    Gesamtlauf war deshalb zuerst rot — die Prüfung tat, wofür sie da ist,
    und ich hätte sie laufen lassen sollen, BEVOR der Gesamtlauf begann: Wer
    eine Schnittstelle anlegt, lässt `a6` laufen. Nachgetragen; die
    Prüfungen liefen danach auf einer weiteren frischen Kopie noch einmal
    ganz
  - **Gesetzt, und in `DEINE-LISTE.md`:** drei weitere Dinge (7 bis 9:
    meldet nur an; geht am gesperrten Tablet, ohne Namen; nur am Tablet der
    eigenen Gruppe) und zwei weitere Fragen (soll ein Chip auch abmelden
    können; soll das Tablet den Vornamen zeigen)
  - **NICHT gebaut:** die Seite des Tablets, die einliest; der Abschnitt in
    der Kinderakte; abmelden per Chip; eine Bremse gegen das Durchprobieren
    von Nummern (die Schnittstelle verlangt ein gekoppeltes Gerät, und eine
    Nummer hat mindestens acht Zeichen)
  - **NICHT geprüft:** ein echtes Lesegerät; der Hinweis aufs Telefon; im
    Browser nichts (es gibt keine Seite)
- [x] ~~**Stufe 9 — der Chip eines Kindes: die Zuordnung auf dem Server**~~ ✅ §390
  - **Was es gibt:** die Regel für sich (`src/lib/kita/chip.ts` — was eine
    Nummer ist), das Siegel und das Zuweisen (`src/lib/kita/chipdaten.ts`),
    die Schnittstelle (`PUT` und `DELETE /api/kita/kinder/[id]/chip`) und
    die Tabelle `KindChip` (Migration `20261216100000_kita_chip`). Die Akte
    (`GET /api/kita/kinder/[id]`) nennt, ob ein Kind einen Chip hat. **Eine
    Seite gibt es noch nicht**, und gelesen wird noch kein Chip
  - **Die Nummer ist der Schlüssel, und sie wird nicht gespeichert.**
    Abgelegt ist ein Siegel (mit einem eigenen, aus `KITA_SCHLUESSEL`
    abgeleiteten Schlüssel; der Träger steckt mit drin) und die letzten vier
    Zeichen. Die Nummer steht auch in keiner Antwort, nicht in der Akte,
    nicht in der Auskunft und nicht im Protokoll der Änderungen — dort steht
    nur, DASS zugewiesen, ersetzt oder weggenommen wurde
  - **Die Regeln:** acht bis zweiunddreißig Zeichen aus Ziffern und
    Buchstaben, Trennzeichen und Groß- und Kleinschreibung zählen nicht. Ein
    Chip gehört EINEM Kind im ganzen Träger (die Absage sagt nicht, bei wem
    er liegt), ein Kind hat höchstens einen. Ersetzt wird nur ausdrücklich.
    Ein verlorener Chip wird nicht „gesperrt geführt" — seine Zeile geht.
    Zuweisen und wegnehmen darf die Leitung des Hauses und der Träger; nach
    dem Ende der Betreuung wird keiner mehr zugewiesen
  - **Im Löschkonzept** eine eigene Datenart: sofort weg mit dem Wegnehmen
    oder Ersetzen, spätestens mit dem Ende der Betreuung (täglicher Lauf)
    und mit dem Kind; dazu der Eintrag im Verzeichnis nach Art. 30, die
    geprüfte Frist und der Abschnitt in der Auskunft. Fünf
    Vollständigkeits-Tests waren rot, bis der Chip in der Fristenprüfung und
    im Verzeichnis stand und die Katalogprobe ihn kannte — dafür sind sie da
  - **Geprüft:** 28 Tests (`kita-chip.test.ts`), 47 Checks an der
    Schnittstelle (`ax-kita-chip`), 50 Gegenproben (`s390.py`), alle
    gefunden. Die Zahlen stehen in der Zeile „Nachweisstand" oben
  - **Eigene Fehler.** (1) **Ein vorhandener Chip wäre stillschweigend
    überschrieben worden.** Wer zuweist, hat eine Akte vor sich, in der
    „kein Chip" stand; hat inzwischen jemand anderes dem Kind einen gegeben,
    hätte das Zuweisen ihn weggenommen, ohne dass es jemand wollte. Gefunden
    beim Wiederlesen mit der Frage „Was hat die Person gesehen, als sie das
    abschickte?", von keiner Prüfung — die Runden waren da schon gelaufen
    und liefen danach noch einmal. Jetzt 409 „hat_schon", ersetzt wird nur
    mit `ersetzen`. (2) **Drei ältere Gegenproben-Muster trafen nichts
    mehr** (`A10`, `H16`, `H45`): Ich hatte zwei neue Zeilen zwischen zwei
    gesetzt, die ein Muster zusammen festhält. `laeufer.py muster` meldete
    es, bevor eine Runde lief; die Zeilen stehen jetzt daneben. (3) **Eine
    Gegenprobe fiel nur manchmal auf** (`I110`, oben) — ich habe sie
    herausgenommen, statt sie so lange laufen zu lassen, bis sie auffällt.
    (4) In der ersten Fassung der Tests stand ein weiterer Fall vor dem
    engeren (die erste Nummer hatte führende Nullen und eine geprüfte
    Endung); vor der ersten Runde umgestellt
  - **Gesetzt, und in `DEINE-LISTE.md`:** sechs Dinge und vier Fragen — vor
    allem: welche Chips und welche Lesegeräte es werden sollen. Davon hängt
    der nächste Schritt ab
  - **NICHT gebaut:** die Seite in der Kinderakte; das Lesen eines Chips am
    Tablet; mehrere Chips je Kind; Lesegeräte als Bestand, Kiosk
  - **NICHT geprüft:** ein echter Chip an einem echten Lesegerät; im Browser
    nichts (es gibt keine Seite)
- [x] ~~**Stufe 9 — die offene Gruppenliste fragt selbst nach ihrem Stand**~~ ✅ §359
  - **Was es gibt:** die Regel für sich, ohne Server und ohne Browser
    (`src/lib/kita/listenstand.ts` — was zum Stand gehört, was aus einer
    Antwort der Abfrage folgt, wann die Knöpfe ruhen), der Inhalt der Liste
    an EINER Stelle (`src/lib/kita/listeninhalt.ts`) und die Abfrage `GET
    /api/kita/gruppe/stand`. Die Liste (`GET /api/kita/gruppe`) trägt ihren
    `stand` jetzt mit. Die Seite ist `src/components/kita/Gruppenliste.tsx`
    — dieselbe am Telefon der Fachkraft, am Rechner der Leitung und am
    Tablet. Für das Gruppengerät steht der Weg der Abfrage als neunter in
    `GERAETEWEGE` (`src/lib/kita/geraet.ts`), als einziger mit dem
    Kennzeichen „still". Keine Migration
  - **Der Stand** ist ein Siegel über alles, was die Antwort der Liste
    enthält — außer der Uhrzeit des Abrufs und dem Siegel selbst: 32
    Zeichen, gerechnet mit einem eigenen Schlüssel aus `KITA_SCHLUESSEL`.
    Was die Liste zeigt, ändert ihn (eine Buchung, ein Heimweg, ein Hinweis,
    eine Abmeldung, ein neues Kind, ein Kind, das als „nicht erschienen"
    fällig wird); die Gruppe nebenan ändert ihn nicht. Liste und Abfrage
    bauen den Inhalt an derselben Stelle — sie können nicht
    auseinanderlaufen. Ein Siegel mit Schlüssel und keine bloße Prüfsumme:
    An einer Prüfsumme ließe sich von außen durchprobieren, ob ein
    bestimmtes Kind da ist
  - **Die Abfrage hält nichts fest und stößt nichts an:** keine Zeile im
    Zugriffsprotokoll — sie zeigt niemandem ein Kind —, kein Lauf „nicht
    erschienen" (den stößt weiter nur die Liste an). Sie geht durch dieselbe
    Tür wie die Liste und antwortet mit denselben Absagen: Anmeldung, Haus,
    Dienst, eingestempelt oder Notausgang, am Gerät entsperrt. Mit dem
    Notausgang gefragt, gilt er nicht als „gebraucht"; das schreibt erst die
    Liste
  - **Die Seite fragt alle dreißig Sekunden** — nur, wenn eine Liste
    dasteht, die Seite im Vordergrund ist, keine Buchung läuft und kein
    Abruf der Liste unterwegs ist. Ist der Stand ein anderer, holt sie die
    Liste. Wird die Frage abgewiesen (401, 403, 423), holt sie die Liste
    auch — und zeigt dann, was der Server dazu sagt (ausgestempelt: die
    Liste ist geschlossen, mit dem Grund), und fragt nicht weiter. Jede
    andere Störung (kein Netz, 500, 404) lässt die Liste stehen. Treffen
    zwei Antworten in verkehrter Reihenfolge ein, überschreibt die ältere
    die jüngere nicht. Eine Liste, die durch den Notausgang geöffnet wurde,
    fragt MIT ihm — sonst lüde sie alle halbe Minute neu, und jedes Mal
    stünde eine Zeile „Notausgang" mehr im Protokoll
  - **Am Gruppen-Tablet** verlängert die Frage das Entsperren nie — doppelt
    gesichert: Die Seite schickt sie still hinaus, und ihr Weg ist auf dem
    Server still, was immer die Anfrage von sich sagt. Ein Tablet, das
    niemand berührt, sperrt nach fünf Minuten. **Am Rechner der Leitung**
    zählt die Übersicht über der Liste mit, wenn die Liste von selbst neu
    geladen hat — nicht bei jeder Frage; zugeklappt fragt die Liste nicht
  - **Die Knöpfe ruhen einen Augenblick.** Hat ein Abruf von selbst eine
    ANDERE Liste gebracht, nehmen die Knöpfe, die buchen, sieben
    Zehntelsekunden lang keinen Tipp an — in den Zeilen, im offenen Blatt
    des Kindes, beim Durchzählen. Eine Zeile kann gewandert sein, im Blatt
    aus „Kommt" ein „Geht" geworden, die Zahl auf „durchgezählt" eine
    andere. Die Pause beginnt MIT der neuen Liste, nicht schon, während sie
    geholt wird: Ein Abruf, der in einem Funkloch hängt, sperrte sonst alles
    Buchen. Nach einem Abruf, den jemand selbst ausgelöst hat, ruht nichts.
    Schließt sich die Liste von selbst, ruht ebenso der Knopf zum
    Notausgang: Er steht dann, wo eben das erste Kind stand, und ein Tipp
    darauf öffnete die Liste wieder und schriebe „Notausgang" ins
    Zugriffsprotokoll
  - **Geprüft:** 47 Tests an der Regel und Wächter am Quelltext
    (`kita-listenstand.test.ts`); 58 Checks an der Schnittstelle
    (`aw-kita-listenstand`, in zwei eigenen Häusern, über einen
    Minutenwechsel hinweg); 82 Checks im Browser mit gestellter Uhr
    (`browser/kita-listenstand`: Telefon, Rechner der Leitung, Tablet; fünf
    Bilder). Gegenproben in `pruefungen/gegenproben/s359.py`
    (`Z001`–`Z301`), alle gefunden; die Zahlen und was nur ein Wächter hält,
    stehen in der Zeile „Nachweisstand" oben
  - **Eigene Fehler.** (1) **Beim Aufwecken wäre die Liste zweimal geholt
    worden.** Wacht das Telefon auf, lädt die Seite die Liste — und im
    selben Augenblick läuft der überfällige Takt an. Die Frage ging mit dem
    ALTEN Stand hinaus, fand einen Unterschied und holte die Liste ein
    zweites Mal: eine zweite Zeile im Zugriffsprotokoll, hinter der nichts
    Neues stand. Gefunden beim Wiederlesen der eigenen Änderung vor dem
    Einchecken, von keiner Prüfung. Jetzt wird nicht gefragt, solange ein
    Abruf der Liste unterwegs ist; im Browser hergestellt (Abschnitt 4b),
    mit Gegenproben an den Wächtern (`Z067`–`Z069`) und im Browser (`Z232`,
    `Z233`, `Z238`). (2) **Eine Liste, die sich von selbst ändert, kann sich
    unter einem Finger ändern** — vorher änderte sie sich nur, wenn jemand
    etwas getan hatte. Ebenfalls beim Wiederlesen gefunden; daher die Pause
    der Knöpfe. Die erste Idee — sperren, solange der Abruf läuft — habe ich
    verworfen, bevor sie geschrieben war: Ein hängender Abruf hätte das
    Buchen gesperrt. **Und die Pause hatte eine Lücke:** Sie galt für die
    Liste, die sich ändert, nicht für die, die sich von selbst SCHLIESST
    (ausgestempelt) — dort steht der Knopf zum Notausgang, wo eben das erste
    Kind mit seinem „Kommt" stand. Gesehen, als die Bilder
    `1-telefon-von-selbst` und `3-telefon-geschlossen` nebeneinander lagen,
    von keiner Prüfung; da liefen die Runden schon, und sie liefen danach
    alle noch einmal. (3) **Beide neuen Prüfungen hingen an der Tageszeit,
    und ein Kommentar behauptete das Gegenteil.** Ein Kind ohne vereinbarte
    Zeiten gilt ab der Uhrzeit des Hauses (09:30) als „nicht erschienen" —
    um 09:29 gestartet, hätte sich der Stand mitten in der Prüfung von
    selbst geändert. Gesehen auf einem Bild („NICHT ERSCHIENEN · 4"), nicht
    an einem roten Check. Die Prüfungen stellen die Regel jetzt selbst, und
    die an der Schnittstelle ZEIGT den Fall (zweites Haus, fällig zur
    nächsten Minute). (4) **Der Entwicklungsserver starb mitten in der Runde
    `lsa`** an der Frist seiner Hintergrundaufgabe. Der Läufer meldete „7/21
    gefunden" und für vierzehn `NUR DURCH ABBRUCH`; die vierzehn liefen
    gegen einen neuen Server noch einmal. (5) **`Z069` tat zuerst das
    Gegenteil dessen, was sein Name sagte** (heruntergezählt nur beim
    Scheitern statt nur bei einer Antwort) — vor dem ersten Lauf gemerkt;
    der Fall ist jetzt auch im Browser hergestellt. (6) **Fünf ältere Muster
    und drei ältere Tests hielten Quelltext an seinem ALTEN Platz fest**,
    nachdem der Inhalt der Liste nach `listeninhalt.ts` gezogen war
    (`laeufer.py muster`: „nicht eindeutig: 5"; drei rote Tests) — auf den
    neuen Platz gestellt. (7) **Fälle, die die Browser-Prüfung nicht
    hergestellt hatte:** eine Liste, die durch den Notausgang geöffnet ist
    (ohne ihn in der Frage wäre jede abgewiesen worden); eine zugeklappte
    Liste; die Übersicht, die nicht bei jeder Frage neu zählt; die Pause im
    offenen Blatt und am Knopf zum Durchzählen (zuerst nur von einem Wächter
    gehalten). Alle ergänzt. (8) Erste Fassung der Browser-Prüfung:
    Buchungen mit geratenen Feldnamen direkt in die Tabelle, Abschnitte, die
    von den Buchungen früherer lebten, eine verzählte Erwartung am Tablet,
    ein Check, der aus dem richtigen Grund nie rot werden konnte. Erste
    Fassung der Prüfung an der Schnittstelle: ein erfundener Filter beim
    Aufräumen, ein Füll-Check. (9) Kleineres: zwei Tests, bei denen der
    weitere Fall vor dem engeren stand; ein Wächter, der Quelltext
    ausschnitt, ohne zu prüfen, dass seine Marke da ist; ein Wächter und ein
    Check, die mehr festhielten, als ihr Name sagte; in der ersten Fassung
    der Regel zwei Zweige, die kein Test erreichen konnte; zwei Zeilen eines
    Wächters („angehalten wird an genau einer Stelle") hatten keine
    Gegenprobe — jetzt ein eigener Wächter mit zweien (`Z079`, `Z080`);
    `Z229` fiel nach dem Einbau der Pause an einem früheren Check auf als
    vermerkt — der Vermerk ist berichtigt, und den Check am Tablet hält eine
    eigene Gegenprobe (`Z243`); eine neue Konstante in der Datei der
    Gegenproben trug den Namen einer vorhandenen (`laeufer.py muster`
    meldete zwei Muster ohne Treffer, bevor eine Runde lief). (10) **Ein
    Check am Tablet hing an der Antwortzeit des Servers.** Er zählte die
    Abfragen über elf Zeitsprünge („mindestens sechs") und wartete nach
    einem Sprung nicht auf die Antwort; war eine Abfrage beim nächsten Takt
    noch unterwegs, fiel der Takt aus. Der unveränderte Lauf vor einer Runde
    war deshalb einmal rot (5 Abfragen), die Runde brach ab — und ich
    wartete zehn Minuten auf ihre Schlusszeile, die nie kam. Der Check
    wartet jetzt nach jedem Sprung auf seine Abfrage und prüft, was sein
    Name sagt: In JEDER halben Minute bis zum Sperren wurde gefragt (7 von
    7). (11) **Eine ältere Browser-Prüfung hielt fest, welche Anfragen ein
    Tablet still hinausschickt — und kannte die neue nicht**
    (`browser/kita-gruppengeraet`, §383: „Still gingen nur Auskünfte über
    das Gerät und das Neuladen der Liste hinaus"). Mit der Frage nach dem
    Stand war sie rot (98 von 99), sobald sie lange genug lief, dass die
    Liste einmal fragte. Gefunden, weil ich die Prüfungen, die die geänderte
    Liste sonst festhalten, VOR dem frischen Gesamtlauf einzeln laufen ließ;
    die Prüfung kennt jetzt drei stille Wege und heißt danach
  - **Gesetzt, und in `DEINE-LISTE.md`:** sieben Dinge (darunter: eine halbe
    Minute; die Frage steht nicht im Zugriffsprotokoll, der Abruf danach
    schon; sieben Zehntelsekunden Pause) und drei Fragen — ob ein Abruf von
    selbst im Zugriffsprotokoll anders heißen soll als einer, den ein Mensch
    ausgelöst hat; ob die Übersicht der Leitung auch ohne offene Liste
    mitzählen soll; ob die Pause die richtige Länge hat
  - **Gesehen, nicht geändert:** §388 und §389 (unten). Und: Eine
    geschlossene Liste fragt nicht weiter — wer an einem anderen Gerät
    einstempelt, tippt „Erneut prüfen" oder weckt das Telefon auf
  - **NICHT gebaut:** die Chips, die Lesegeräte, der Kiosk; ein Weg, auf dem
    der Server sich von selbst meldet (die Seite fragt, alle halbe Minute —
    eine Änderung steht also bis zu einer halben Minute später da)
  - **NICHT geprüft:** ein echtes Tablet und ein echtes Telefon; ein
    Browser, der im Hintergrund die Uhr anhält; ob sieben Zehntelsekunden
    die richtige Dauer sind; was nur ein Wächter hält (Zeile
    „Nachweisstand")
- [ ] **§388 Zwei Kleinigkeiten an der Gruppenliste am Telefon** — gesehen
      auf den Bildern zu §359 und NICHT geändert. (a) Der schwebende
      Hilfe-Knopf („?") liegt über einem Teil des Knopfs der Zeile, die
      gerade an seiner Stelle steht (im Bild `1-telefon-von-selbst` über
      „Kommt" in der vierten Zeile). Die Liste lässt sich darunter
      wegschieben; wer es nicht tut, trifft den halben Knopf. (b) Die
      Kopfzeile der App nennt das Datum des GERÄTS, die Liste das des
      HAUSES: In einem Lauf kurz nach Mitternacht, dessen Fenster in
      Weltzeit stand, stand oben „Fr., 11. Dez." und in der Liste
      „12.12.2026". Auf einem Telefon in Deutschland ist das dasselbe.
      Verwandt mit §386. (c) Dazu aus §396: Der eingeklappte Griff der
      unteren Leiste liegt am Telefon über dem unteren Rand eines offenen
      Fensters (Bilder `1-formular` und `5-zurueckgezogen` von
      `kita-verbandbuch`). Der Inhalt lässt sich darunter wegschieben; wer
      es nicht tut, liest die letzte Zeile nicht. Gehört zum Durchprüfen
- [ ] **§389 `ac-kita-tuer.mjs` wartet den täglichen Lauf nicht ab** —
      gesehen bei §359 und NICHT geändert. Die Prüfung legt ihre
      Elternkonten direkt in der Tabelle an und verknüpft sie erst danach
      mit den Kindern. Läuft dazwischen das tägliche Aufräumen des Trägers,
      räumt es die noch unverknüpften Konten als „verwaist" weg, und die
      Prüfung bricht beim Anmelden ab (401). So geschehen, als ich sie
      einzeln direkt nach `aa-kita-edition` startete — die setzt den Vermerk
      „heute aufgeräumt" zurück. Im Gesamtlauf steht `ab-kita-eltern`
      dazwischen, und der Lauf ist durch, bevor `ac` beginnt; ein zweiter
      Einzellauf war grün (138 von 138). Die jüngeren Prüfungen warten den
      Lauf ab (`tageslaufAbwarten`). Gehört zum Durchprüfen
- [x] ~~**Stufe 9 — die Seite der Leitung für die Gruppengeräte und die Karte für die eigene PIN**~~ ✅ §385
  - **Was es gibt:** die Karte „Gruppengeräte" in den Einstellungen der
    Kita-Edition (`src/components/kita/KitaGruppengeraete.tsx`, eingehängt
    in `KitaEinstellungen.tsx`), die Karte für die eigene PIN
    (`src/components/kita/KitaPinKarte.tsx` — bei der Fachkraft auf „Gruppe"
    ganz unten und zugeklappt, in der Karte der Leitung aufgeklappt) und
    ihre Regeln für sich, ohne Browser
    (`src/lib/kita/geraeteverwaltung.ts`). Drei Antworten der Schnittstelle
    sagen mehr: `GET /api/kita/geraete` nennt die Häuser der Sitzung
    (`standorte`), `GET /api/kita/pin` sagt, ob im eigenen Haus ein Gerät
    steht (`geraetImHaus`), `GET /api/kita/zugriffe` nennt in jeder Zeile,
    die an einem Tablet entstand, das Gerät beim Namen (`geraet`). Das
    Zugriffsprotokoll des Trägers (`KitaFristen.tsx`) zeigt es an, das
    Verzeichnis der Kinderdaten (`loeschkonzept.ts`) nennt es. Keine
    Migration
  - **Ein Gerät anlegen:** den Gruppenraum wählen (wer mehrere Häuser sieht,
    zuerst das Haus), einen Namen tippen oder den Vorschlag lassen („Tablet"
    und die Gruppe). Abgeschickt wird, was das Formular ZEIGT — auch wo
    niemand etwas gewählt hat, und auch, wenn nach der Wahl einer Gruppe das
    Haus gewechselt wurde (hinter dem Feld steht dann noch die alte Wahl)
  - **Das Blatt mit dem Code:** Der Server nennt den Code in einer einzigen
    Antwort. Die Seite zeigt ihn auf einem Blatt, mit der Frist und der
    Adresse fürs Tablet (ohne „https://", zum Abtippen). Er steht nur dort —
    nicht in der Zeile des Geräts, nicht in der Adresse der Seite, nicht im
    Speicher des Browsers; neu geladen ist er fort, und „Neuer Code" holt
    einen neuen. Solange das Blatt wartet, sieht die Seite alle fünf
    Sekunden nach und zeigt von selbst „verbunden"; danach sieht sie nicht
    mehr nach
  - **Keine Zeit hängt an der Uhr des Rechners.** Die Frist zählt das Blatt
    selbst herunter: Der Server schickt, bis wann der Code gilt und wie
    lange — daraus folgt, wie spät es bei ihm war, und von da an zählt die
    Seite nur die verstrichene Zeit. „Verbunden" zeigt das Blatt nur, wenn
    sich das Tablet frühestens zu dem Zeitpunkt verbunden hat, zu dem DIESER
    Code ausgegeben wurde: Ein Gerät, das schon ein Tablet hatte, steht in
    der Liste als verbunden, bis der neue Code es abmeldet. Ob eine PIN
    ruht, sagt der Server. Die Zeile eines Geräts nennt eine Uhrzeit, keine
    Minuten, die veralten. Datum und Uhrzeit sind die von Berlin
  - **Drei Handlungen mit Rückfrage:** „Neuer Code" für ein verbundenes
    Gerät (das Tablet wird abgemeldet), „Ausschalten" (kein Zurück — wer das
    Tablet weiter benutzen will, legt ein neues Gerät an), „PIN entziehen".
    Abgebrochen geht nichts hinaus. Alle drei gelten dem, was in dem
    Augenblick am Server steht, nicht dem, was die Zeile beim Laden zeigte —
    das ist die sichere Richtung: Nachher gibt es keine PIN und kein altes
    Tablet, und der Schaden ist ein zweites Festlegen oder ein zweiter Code.
    Solange eine Handlung läuft, geht keine zweite hinaus
  - **Wer eine PIN hat,** steht unter den Geräten: der Name, seit wann, und
    ob sie gerade ruht. Mehr weiß auch die Leitung nicht. „PIN entziehen"
    löscht sie; ein Tablet, das mit ihr offen ist, ist danach zu. Aussperren
    kann die Leitung damit niemanden — die Fachkraft kann sofort eine neue
    festlegen (Frage 5 in `DEINE-LISTE.md`). Der Träger sieht Geräte und
    PINs aller Häuser seiner Sitzung, die Leitung die ihres Hauses
  - **Die Karte für die eigene PIN:** zweimal tippen; dieselben Regeln wie
    am Server (4 bis 6 Ziffern, nicht lauter gleiche, keine Reihe), und was
    sie nicht durchlassen, geht nicht hinaus — ein leeres Feld und zwei
    verschiedene Eingaben haben je ihren eigenen Satz. Die Felder sind KEINE
    Passwortfelder: Zwei gleiche Passwortfelder hält ein Browser für
    „Passwort ändern" und bietet an, das gespeicherte Passwort des Zugangs
    durch die PIN zu ersetzen. Es sind Textfelder mit Zifferntastatur, die
    sich der Browser nicht merkt und die Punkte zeigen; nach dem Festlegen
    sind sie leer. Bei der Fachkraft steht die Zeile nur, wo in ihrem Haus
    ein Gerät steht (auch eines, das noch auf sein Tablet wartet) oder schon
    eine PIN da ist. Ein Zugang, hinter dem keine Person im Team steht,
    liest, warum er keine PIN festlegen kann
  - **Geprüft:** 73 Tests an den Regeln und Wächter am Quelltext der beiden
    Karten (`kita-geraeteverwaltung.test.ts`); vierzehn neue Checks an der
    Schnittstelle (`au-kita-gruppengeraet`); 99 Checks im Browser
    (`browser/kita-geraete-leitung`: drei Fenster, elf Abschnitte und eine
    Zusammenfassung über den ganzen Lauf, neun Bilder) — in Fenstern, die in
    einer fremden Zeitzone stehen. 166 Gegenproben
    (`pruefungen/gegenproben/s385.py`, `Y001`–`Y404`), alle gefunden; die
    Zahlen und was nur ein Wächter hält, stehen in der Zeile „Nachweisstand"
    oben
  - **Eigene Fehler.** (1) **Die Karte für die eigene PIN ließ zwei
    Schreibvorgänge zugleich hinaus.** Die Knöpfe sind gesperrt, solange
    einer läuft — die Eingabetaste in einem Feld war es nicht. Wer während
    eines laufenden Löschens eine neue PIN abschickte, las danach, was die
    zuletzt eintreffende Antwort sagte, nicht, was am Server stand. Gefunden
    beim Wiederlesen der Schreibwege vor dem Einchecken; kein Test fragte
    danach. Jetzt geht kein zweiter hinaus, solange einer läuft
    (`beschaeftigt`), mit einem Wächter (`Y129`). Im Browser zeigt sich der
    Fehler erst, wenn auch der Browser selbst nicht mehr nur einmal
    abschickt — `Y339` hat deshalb zwei Eingriffe. (2) **Die erste Fassung
    hatte Passwortfelder.** Zwei gleiche Passwortfelder sind für einen
    Browser „Passwort ändern". Gemerkt vor dem ersten Test; jetzt Textfelder
    (oben), von einem Wächter gehalten. Was ein echter Passwort-Manager tut,
    kann ich hier nicht sehen. (3) **Die erste Fassung verglich mit der Uhr
    des Rechners:** ob eine PIN ruht, und „noch N Minuten" in den Zeilen der
    Geräte. Jetzt sagt der Server, ob sie ruht; die Zeilen nennen eine
    Uhrzeit; nur das Blatt zählt, und zwar mit der Uhr des Servers. (4) Der
    Knopf zum Festlegen war gesperrt, solange ein Feld leer war — niemand
    hätte erfahren, warum nichts geht. Jetzt ein eigener Satz. (5) Nach dem
    eigenen Ausschalten hätte das Blatt dem, der es gerade getan hat,
    „inzwischen ausgeschaltet" gemeldet; es schließt sich jetzt. (6) Zeile
    und Blatt trugen dasselbe Merkmal wie die Seite des Tablets
    (`data-geraet`) — umbenannt. (7) **Aus den Bildern:** Die Adresse fürs
    Tablet brach am Telefon mitten in der Zahl um („localhost:30 /
    00/geraet"); sie hat jetzt ihre eigene Zeile. (8) **Browser-Prüfung,
    erster Lauf 94 von 97:** Die drei roten Checks waren falsche Erwartungen
    der Prüfung — ein Entwicklungsserver baut jede Seite zweimal auf, die
    Liste am Tablet wurde zweimal geholt, im Zugriffsprotokoll standen zwei
    richtige Zeilen, wo der Check „genau eine" verlangte. Verglichen wird
    jetzt mit der Tabelle. (9) Die Bilder der ganzen Seite waren bis zu 8864
    Pixel hoch und zeigten nichts; jetzt die Karte. (10) **Die Prüfung
    stellte den Fall nicht her, nach dem ihr Check hieß:** „Abgeschickt
    wird, was die Felder zeigen" prüfte nur Felder, die niemand angefasst
    hatte — ein Fehler, der die Wahl von vorhin abschickt statt der
    gezeigten, wäre nicht aufgefallen. Gesehen beim Schreiben der Gegenprobe
    `Y363`, bevor sie lief. Die Prüfung wählt jetzt erst eine Gruppe und
    wechselt dann das Haus. (11) **Zwei Gegenproben blieben unbemerkt (75
    von 77):** `Y010` und `Y011`, Uhrzeit und Datum in der Zeit des
    Rechners. Der Läufer steht auf Berliner Zeit; im Kopf der Testdatei
    hatte ich behauptet, die Tests liefen in Weltzeit. Zwei Tests stellen
    die Zeitzone jetzt selbst um. Deren erste Fassung mischte Datum und
    Uhrzeit — die Gegenprobe zum Datum fiel am Test der Uhrzeit auf;
    getrennt. (12) Danach fiel `Y060` (die Zeile nennt nicht, seit wann) am
    neuen Datumstest auf statt an ihrem eigenen: Der neue Abschnitt stand
    VOR den engeren Tests. Er steht jetzt dahinter; die ganze Runde lief
    noch einmal. (13) **In `pruefungen/README.md` stand schon, die Fenster
    der Browser-Prüfung stünden in der Zeitzone von New York — die Prüfung
    tat es noch nicht.** Vor dem Einchecken gemerkt. Und New York hätte das
    Datum nur sechs Stunden am Tag gezeigt: Die Prüfung wählt jetzt eine
    Zone, in der gerade ein anderer Tag ist, und hält das als Ausgangslage
    fest (`Y310`, `Y371`). (14) Der Satz im Verzeichnis der Kinderdaten war
    geändert, aber von keinem Test gehalten — gemerkt beim Schreiben dieses
    Eintrags; jetzt ein Test und `Y132`. (15) Kleineres: Ein Wächter hielt
    unter einem Namen, der es nicht sagte, auch fest, dass die Karte nach
    dem Entziehen neu liest — eigener Test. Kein Test rechnete mit einer
    anderen Frist als einer Viertelstunde — zwei Tests (`Y041`, `Y053`). Ein
    Check an der Schnittstelle zählte „genau ein Gerät", hieß aber „im Haus
    steht ein Gerät". Ein Testname war als Fundstelle einer Gegenprobe nicht
    eindeutig. Im Kopf der Browser-Prüfung stand eine falsche
    Abschnittsnummer
  - **Gesetzt, und in `DEINE-LISTE.md`:** sechs weitere Dinge (17 bis 22:
    wer die Karte für die eigene PIN sieht; was die Leitung über PINs
    erfährt und dass „entziehen" niemanden aussperrt; die drei Rückfragen;
    der Code nur auf dem Blatt; Träger alle Häuser, Leitung ihres; das Gerät
    im Zugriffsprotokoll) und eine fünfte Frage: ob die Leitung jemanden
    ganz vom Tablet ausschließen können soll
  - **Gesehen, nicht geändert:** §386 und §387 (unten)
  - **NICHT gebaut:** die Abfrage aus §359; Chips, Lesegeräte, Kiosk; ein
    Umzug eines Geräts in eine andere Gruppe (ausschalten und neu anlegen);
    ein Weg, jemanden ganz vom Tablet auszuschließen
  - **NICHT geprüft:** ein echtes Tablet und ein echtes Telefon; ob ein
    Passwort-Manager bei den PIN-Feldern etwas anbietet; ein Browser, der
    die Punkte nicht kennt; die drei Augenblicke, die nur ein Wächter hält
    (Zeile „Nachweisstand")
- [x] ✅ **Erledigt mit §399** (fünf Karten, eine davon im Elternbereich, zeigen
      die Zeit von Berlin) — **§386 Vier ältere Karten der Kita-Edition zeigen Zeitpunkte in der
      Zeit des Rechners** — gesehen bei §385 und NICHT geändert. Die beiden
      Karten aus §385 und das Gruppenbuch schreiben Datum und Uhrzeit
      ausdrücklich in der Zeit von Berlin; `Kindereinwilligungen.tsx`,
      `KitaEinwilligungen.tsx`, `KitaAbstimmungen.tsx` und das
      Zugriffsprotokoll in `KitaFristen.tsx` formatieren ohne Zeitzone. Auf
      einem Rechner in Deutschland ist das dasselbe. Zu sehen war es im Bild
      `8-protokoll` der Browser-Prüfung aus §385, deren Fenster in der Zeit
      von Kiritimati standen: In einem Lauf am 11.12.2026 stand im Protokoll
      „12.12.26, 09:54", wo es in Berlin der 11.12., 20:54 Uhr war — und die
      Karte der Geräte daneben zeigte die Berliner Zeit. Zu klären: ob jede
      Anzeige die Zeit von Berlin (oder die der Einrichtung) zeigen soll;
      dann mit einer Prüfung in fremder Zeitzone. Nicht durchgesehen: alles
      außerhalb von `src/components/kita/`. Gehört zum Durchprüfen
- [x] ✅ **Erledigt mit §399** — **§387 Zwei ältere Testdateien stellen die Zeitzone nicht sauber
      zurück** — gesehen bei §385 und NICHT geändert. `zeitraum.test.ts` und
      `belastung.test.ts` stellen `process.env.TZ` für einen Test um und
      schreiben danach den alten Wert zurück — auch wenn es keinen gab. Dann
      steht dort das Wort „undefined", und Node rechnet für den Rest der
      Datei in Weltzeit (nachgemessen). Auf den Rechnern, auf denen die
      Tests heute laufen, ist das ohnehin die Zeit des Rechners; auf einem
      Rechner in Berlin liefen die Tests danach in einer anderen Zeitzone
      als davor. `kita-elternnachricht.test.ts` und der neue Abschnitt in
      `kita-geraeteverwaltung.test.ts` löschen den Wert in diesem Fall.
      Gehört zum Durchprüfen
- [x] ~~**Stufe 9 — die Seite des Gruppengeräts (`/geraet`)**~~ ✅ §383
  - **Was es gibt:** die Adresse `/geraet` (`src/app/geraet/page.tsx`, ohne
    Anmeldung, in keiner Suchmaschine), die Seite selbst
    (`src/components/kita/Gruppengeraet.tsx`), ihre Regeln für sich und ohne
    Browser (`src/lib/kita/geraeteseite.ts`), den gemeinsamen Abruf, über
    den die Liste am Gerät ihre Anfragen schickt (`src/lib/kita/abruf.ts`),
    und einen achten Weg des Geräts: `POST /api/kita/gruppe/lebenszeichen`.
    Die Auskunft `GET /api/geraet` nennt jetzt auch die Uhrzeit des Servers
    (`jetzt`). Die Liste der Gruppe und das Blatt der Einwilligungen laden
    beim Aufwecken „von selbst" — am Telefon der Fachkraft ändert das
    nichts, am Gerät verlängert es nichts. Keine Migration
  - **Vier Bildschirme:** koppeln (der Code der Leitung), gesperrt (die
    Gruppe und die abgekürzten Namen derer, die entsperren können; nach dem
    Antippen eines Namens das Ziffernfeld), offen (die Liste, oben wer
    entsperrt hat und „Fertig"), Störung (der Satz des Servers und „Noch
    einmal versuchen"). Wer entsperrt, sieht einmal, wie oft seit dem
    letzten Mal unter seinem Namen falsch getippt wurde
  - **Die Seite macht nie von selbst auf.** Zur Liste führt eine PIN, die in
    dieser Seite eingegeben wurde — und die ERSTE Auskunft „offen" nach dem
    Laden der Seite, damit niemand nach einem Neuladen noch einmal tippen
    muss. Auch die nicht, wenn an diesem Tablet seit der letzten PIN jemand
    gesperrt hat: Der Browser merkt sich das (ein „ja" in seinem Speicher,
    kein Kind, kein Name), bis wieder jemand eine PIN eingibt. „Fertig" ohne
    Netz schließt den Bildschirm sofort; das Sperren am Server holt die
    Seite nach, sobald er antwortet
  - **Fünf Minuten nach der letzten Berührung.** Der Server verlängert mit
    jeder Anfrage, die jemand ausgelöst hat. Für alle, die nur lesen,
    schickt die Seite ein Lebenszeichen: höchstens alle dreißig Sekunden,
    und nur, wenn seit der letzten Verlängerung jemand den Bildschirm
    berührt hat. Gesperrt wird damit nie früher als fünf und nie später als
    fünfeinhalb Minuten nach der letzten Berührung. In der letzten halben
    Minute steht oben „Sperrt in … s". Das Lebenszeichen verlängert nur: Es
    öffnet nichts, schreibt nichts ins Protokoll und weckt kein abgelaufenes
    Gerät
  - **Keine Berührung** — und deshalb „still", ohne zu verlängern: das
    Aufwecken des Tablets, das Neuladen der Seite (bis zur ersten Berührung
    danach), das Nachsehen der Seite selbst (jede Minute auf dem gesperrten
    Bildschirm, alle fünfzehn Sekunden bei einer Störung). Als Berührung
    zählen Finger, Taste, Rad und ein ausgelöster Knopf
  - **Die Frist kommt aus der Uhr des Servers:** Auskunft und Lebenszeichen
    nennen „bis wann" und „jetzt"; die Seite rechnet mit der Dauer
    dazwischen, vom Augenblick ihrer Frage an. **Im Hintergrund** deckt sie
    die Liste ab (auch ein offenes Kinderblatt) und nimmt die Abdeckung erst
    weg, wenn feststeht, dass die Zeit nicht um ist. **Zwei Fenster auf
    einem Tablet:** Sperrt eines, ist das andere beim nächsten Tippen zu;
    entsperrt eines, bleibt das andere gesperrt, bis dort jemand seine PIN
    eingibt
  - **Wenn der Server nicht antwortet:** Bei einem Aussetzer (5xx, kein
    Netz) bleiben die Namen stehen, und eine offene Liste bleibt offen, bis
    ihre Frist um ist; eine Störung, die bleibt (die Kita-Edition ist
    abgeschaltet), steht mit dem Satz des Servers da. In beiden Fällen sieht
    die Seite von selbst wieder nach. Ein ausgeschaltetes Gerät landet beim
    Feld für den Code, mit dem Satz, dass dieses Tablet ein Gruppengerät war
  - **Geprüft:** 85 Tests an den Regeln und Wächter am Quelltext
    (`kita-geraeteseite.test.ts`); zwölf neue Checks an der Schnittstelle
    (`au-kita-gruppengeraet`: das Lebenszeichen und die Uhrzeit des
    Servers); 99 Checks im Browser (`browser/kita-gruppengeraet`, elf
    Abschnitte, acht Bilder) — die Zeit wird dort vorgestellt, nicht
    abgewartet, und drei Checks am Ende fassen zusammen, was über den ganzen
    Lauf galt. 171 Gegenproben (`pruefungen/gegenproben/s383.py`,
    `X001`–`X303`), alle gefunden; die Zahlen und was nur ein Wächter hält,
    stehen in der Zeile „Nachweisstand" oben
  - **Eigene Fehler.** (1) **Das Neuladen verlängerte.** Nach einem Neuladen
    ging die Liste wieder auf (so gewollt), aber ihr erstes Laden ging als
    Berührung hinaus und stellte die fünf Minuten am Server neu. Ein
    Kiosk-Browser, der die Seite von selbst neu lädt, oder ein Tab, den das
    Tablet beim Aufwachen neu lädt, hätte das Gerät offen gehalten, ohne
    dass jemand davorsteht. Gefunden beim Wiederlesen der Seite vor dem
    Einchecken — keiner der Browser-Checks, die es da gab, fragte danach.
    Jetzt geht alles „still" hinaus, bis nach dem Öffnen jemand tippt
    (`stilleAnfrage`); mit Tests, einem Wächter, drei Checks im Browser und
    Gegenproben (`X229`, `X230`). (2) **Die erste Fassung der Seite hatte
    zehn Fehler im Entwurf**, gefunden beim Lesen vor dem ersten Test; die
    Seite ist danach neu geschrieben: Das Aufwecken des Tablets ging als
    Berührung hinaus; nach „Fertig" ohne Netz hätte ein Neuladen die Liste
    wieder geöffnet; eine Auskunft, die WÄHREND des Entsperrens unterwegs
    war, konnte den gesperrten Bildschirm über die frisch entsperrte Liste
    legen; ein doppelter Tipp auf „Entsperren" waren zwei Anfragen, bei
    einer falschen PIN also zwei gezählte Versuche; ein Aussetzer des
    Servers ersetzte den gesperrten Bildschirm durch eine Störung, die ohne
    Berührung nie wieder wegging; eine späte Antwort konnte die Frist
    zurückstellen; nach dem Koppeln blieb bei einer gescheiterten Auskunft
    ein leeres Feld für den Code stehen; gesperrt werden konnte doppelt;
    beim Aufwachen nach Ablauf konnten die Namen der Kinder kurz
    aufscheinen, und ein offenes Kinderblatt war nicht abgedeckt; das
    Mausrad zählte nicht als Berührung. (3) **Zwei vorhandene Wächter und
    ein Muster hielten Code an seiner alten Stelle fest**
    (`kita-einwilligung.test.ts`, `s369.py`): Nach dem Umbau der Liste auf
    den gemeinsamen Abruf hatte ich die ganze Modulsuite nicht gleich laufen
    lassen; als sie lief, waren zwei Tests rot und zwei Gegenproben ohne
    Treffer. Angepasst an den neuen Code. (4) Das Schreibwerkzeug hatte die
    neu geschriebene Seite einmal nicht gespeichert, und mein `tsc` danach
    prüfte die alte Datei — gemerkt, noch einmal geschrieben, noch einmal
    geprüft. (5) **Falsch vorhergesagt:** Das Lebenszeichen mit GET sollte
    am Gerät 403 geben; es gibt 405, weil die Datei des Wegs kein GET hat
    und das Gerüst antwortet, bevor eigener Code läuft. Gelesen, nicht
    wiederholt; der Check heißt jetzt so. (6) **Zweimal geraten statt
    nachgesehen:** Für den Kontakt eines Kindes im Aufbau der
    Browser-Prüfung habe ich zweimal Felder erfunden (zweimal 400); danach
    in einer vorhandenen Prüfung nachgesehen. (7) Ein Check wartete in
    seinem Detail-Text dreißig Sekunden auf etwas, das nicht da sein sollte,
    während die vorgestellte Uhr weiterlief — die zwei Checks danach waren
    rot. Für „steht nicht da" wird jetzt gezählt, nicht gewartet. (8) Der
    Helfer, der auf die Antwort eines Wegs wartet, nahm die ERSTE auf diesem
    Weg und erwischte einmal die einer Anfrage aus dem Abschnitt davor (rot
    nach dreimal grün). Er wartet jetzt erst, bis keine Anfrage mehr
    unterwegs ist. (9) Ein neuer Wächter machte seinen Ausschnitt an Stellen
    fest, die andere Tests festhalten; zwei Gegenproben fielen deshalb an
    ihm auf statt an ihrem Test (`X061`, `X063`). Entkoppelt. (10) In der
    Datei der Gegenproben stand zuerst ein doppelter Eingriff, der keiner
    sein musste (`X218`), und im Kopf eine falsche Liste der doppelten —
    berichtigt vor der Runde. (11) **Die Ausgangslage der ersten
    Browser-Runde war rot**; der Läufer brach ab, wie er soll. Meine erste
    Erklärung (Entwicklungsserver auf den Dateien eines fertigen Baus) war
    falsch. Es ist der erste Aufruf einer Seite an einem frisch gestarteten
    Entwicklungsserver: In vier von acht Versuchen lief das Gerüst der Seite
    nie an. Die Prüfung lädt jetzt bis zu dreimal und sagt es; die Ursache
    kenne ich nicht. (12) **Drei Gegenproben blieben in der ersten
    Browser-Runde unbemerkt** (59 von 62). Zwei, weil der Entwicklungsserver
    jede Seite zur Probe zweimal aufbaut: Die Seite fragte dabei zweimal
    nach dem Stand und wandte beide Antworten an; die zweite stellte
    richtig, was die erste falsch machte. So blieb unbemerkt, dass nach
    „Fertig" ohne Netz ein Neuladen die Liste öffnet (`X234` — für einen
    Augenblick, dann war sie wieder zu) und dass die Seite nach einem
    Neuladen mit vollen fünf Minuten rechnet (`X250`). Die Seite räumt jetzt
    beim Abbauen ab: Beim Laden gilt EINE Auskunft, am Entwicklungsserver
    wie im fertigen Bau (ein Wächter, `X095`). Und der Check fragt, ob seit
    dem Neuladen irgendetwas von der Liste geholt wurde, nicht nur, welcher
    Bildschirm am Ende dasteht. Die Lehre stand schon in
    `pruefungen/README.md` (§379: Eine zweite Auskunft heilt den Fehler,
    bevor der Check hinsieht) — ich habe sie beim Schreiben dieser Prüfung
    nicht angewandt. Die dritte (`X239`, ein Lebenszeichen jede Sekunde
    statt alle dreißig): Der Check „kein weiteres in derselben halben
    Minute" wartete 0,6 Sekunden; er stellt die Uhr jetzt zwanzig Sekunden
    vor, bevor er zählt. Danach lief die ganze Runde noch einmal, mit der
    geänderten Seite
  - **Gesetzt, und in `DEINE-LISTE.md`:** sechs weitere Dinge (unter
    anderem: Auch Lesen und Blättern hält das Tablet offen; in der letzten
    halben Minute sagt es an, wann es sperrt; ein Neuladen öffnet die Liste
    ohne neue PIN, solange niemand gesperrt hat) und eine vierte Frage (ob
    das Neuladen ohne neue PIN so bleiben soll)
  - **NICHT gebaut:** die Seite der Leitung für die Geräte und die Karte für
    die eigene PIN (§385) — bis dahin kommt niemand ohne die Schnittstelle
    an einen Code; die Abfrage aus §359; Chips, Lesegeräte, Kiosk
  - **NICHT geprüft:** ein echtes Tablet (gibt es der Seite Bescheid, wenn
    der Bildschirm dunkel wird? wie liegt die Bildschirmtastatur über dem
    Ziffernfeld? was tut ein Kiosk-Browser?); die Seite zusammen mit dem
    Dienst im Browser; die zwei Augenblicke, die nur ein Wächter hält (Zeile
    „Nachweisstand")
- [x] ~~**Stufe 9 — das Gruppengerät: der Teil auf dem Server**~~ ✅ §382
  - **Was es gibt:** zwei Tabellen und eine Spalte (`KitaGeraet`, `KitaPin`,
    `KitaZugriff.geraetId`). Die Regeln stehen für sich in
    `src/lib/kita/geraet.ts` (ohne Datenbank), die Siegel und Abdrücke in
    `geraetesiegel.ts`, die Datenbank in `geraetedaten.ts`, die zwei Türen
    in `geraetezugang.ts`. Für die Leitung: `/api/kita/geraete` (Liste,
    anlegen, ausschalten, neuer Code). Für alle im Team: `/api/kita/pin`
    (die eigene PIN festlegen und entfernen; die Leitung kann die einer
    anderen Person entziehen, sehen kann sie keine). Für das Tablet:
    `/api/geraet` (wer bin ich, koppeln, entsperren, sperren)
  - **Koppeln:** Der Code hat acht Zeichen aus einem Alphabet ohne 0, O, 1
    und I, gilt 15 Minuten und einmal — das Einlösen ist EIN Befehl an die
    Datenbank, zwei Tablets mit demselben Code bekommen nicht beide ein
    Gerät. Ein neuer Code meldet das bisherige Tablet ab. Vor dem Koppeln
    steht eine Bremse je Verbindung (dieselbe Tabelle wie bei der
    Anmeldung). Höchstens 30 eingeschaltete Geräte je Haus, gezählt unter
    einer Sperre
  - **Die PIN:** vier bis sechs Ziffern, nicht lauter gleiche, keine Reihe
    auf- oder abwärts. Gespeichert ist ein Siegel, das an der Person und an
    `KITA_SCHLUESSEL` hängt. Fünf falsche: 15 Minuten Pause (auch die
    richtige wird dann nicht geprüft); zehn: wieder; fünfzehn in Folge: Die
    PIN ist gelöscht. Wer nicht in dieses Haus gehört, nicht mehr aktiv ist
    oder keine PIN hat, bekommt „falsch", ohne dass gezählt wird — an einem
    Gerät in Haus A lässt sich die PIN einer Kollegin aus Haus B nicht in
    die Pause tippen. Eine neue PIN am eigenen Zugang räumt Pause und Zahl
    weg
  - **Entsperrt** ist ein Gerät für den EINEN Browser, der die PIN
    geschickt hat (eine zweite Marke im Keks, in der Datenbank nur ihr
    Abdruck), fünf Minuten nach der letzten Berührung. Ein Aufruf, den
    niemand ausgelöst hat (Kopf `x-kita-geraet: still`), verlängert nicht.
    Bei jedem Aufruf wird neu gefragt, ob die Person noch aktiv ist und
    noch in dieses Haus gehört — sonst schließt das Gerät sofort
  - **Gerät und Mensch schließen einander aus:** Trägt eine Anfrage den
    Kopf der Geräteseite, entscheidet allein das Gerät — scheitert es, gibt
    es keinen zweiten Versuch mit einer Sitzung daneben (`requireKita`, die
    erste Zeile). Am Gerät gehen sieben Wege (`GERAETEWEGE`); die Gruppe
    sagt das Gerät, nicht der Dienstplan und nicht die Anfrage
  - **Datenschutz:** Die PIN steht als eigene Datenart im Katalog der
    Beschäftigten (`kita_pin`, nur mit Kita-Edition), im Verzeichnis, in
    der Fristenprüfung und auf dem Blatt der Aufbewahrungsfristen; in der
    Auskunft steht, DASS es sie gibt und seit wann; mit dem Löschen einer
    Person geht sie, und ein Gerät, das mit ihr offen steht, schließt. Der
    Tageslauf löscht PINs ohne aktive Person, schaltet Geräte ohne Gruppe
    aus und löscht ausgeschaltete Geräte, sobald keine Zeile des
    Zugriffsprotokolls sie mehr nennt
  - **Eigene Fehler, gefunden und behoben:** (1) **Das Entsperren stand
    zuerst nur an der Zeile des Geräts.** Jeder Browser, der den Keks des
    Geräts trägt, wäre damit offen gewesen — nicht nur der, der die PIN
    geschickt hat. Gefunden beim Nachlesen, vor jeder Prüfung; jetzt die
    Marke und ihre Checks (ohne Marke, mit einer erfundenen, mit der der
    Vorgängerin, mit der vom alten Tablet). (2) Die PIN stand zuerst im
    allgemeinen Eintrag „Zugang" des Katalogs — der gilt für jeden Kunden,
    auch ohne Kita-Edition. Jetzt ein eigener Eintrag, der nur mit der
    Edition erscheint.
    (3) Eine Spalte „angelegt von" am Gerät, die nur wiederholte, was im
    Protokoll steht — entfernt, bevor sie eingecheckt war. (4) **Tests
    rechneten mit den Zahlen des Programms:** „der fünfte Fehlversuch:
    15 Minuten Pause" stand mit `PIN_VERSUCHE` und `PIN_PAUSE_MINUTEN` da —
    eine geänderte Zahl wäre grün geblieben. Jetzt steht die Zahl
    ausgeschrieben, wo der Name sie nennt. Gefunden beim Planen der
    Gegenproben. (5) Der allgemeine Test der PIN enthielt die Fälle seiner
    eigenen Gegenprobe (Fast-Reihen wie 1235) und stand vor ihr. (6) Zwei
    Wächter hielten mehr fest, als ihr Name sagte; einer fehlte ganz (ein
    ausgeschaltetes Gerät weist sich nicht mehr aus, auch wenn sein Abdruck
    stehen bliebe — der zweite Riegel). (7) Zwei Checks hießen
    „(Ausgangslage)", obwohl sie etwas behaupten. (8) Dreimal stand die
    Folge vor der Ursache oder der weitere Check vor dem engeren (die Namen
    auf dem gesperrten Bildschirm, die Zahlen des Tageslaufs, die Grenze je
    Haus). (9) **Drei Fähigkeiten hatten keinen Check:** Eine neue PIN räumt
    die Pause weg; ausgeschaltete Geräte zählen nicht zur Grenze; der
    Tageslauf kürzt das Protokoll und löscht im selben Lauf das Gerät — die
    Prüfung hatte die Zeilen dafür selbst gelöscht, statt sie altern zu
    lassen. (10) `D164` fiel am falschen Check auf (er fragte zweierlei) —
    geteilt. (11) Im neuen Abschnitt des Konzepts stand ein falscher
    Verweis (§6.3 statt §5.1 und §6.6); gefunden beim Nachsuchen vor dem
    Einchecken. (12) Kleineres: ein Check falsch gezählt, eine Rechnung in
    einem Kommentar falsch, einmal nach einem Feld sortiert, das die
    Tabelle nicht hat (`createdAt` statt `am`), in der Kopfzeile der
    Gegenproben „fünf" statt vier; und ich hatte mir notiert,
    `aa-kita-edition` sei mit den neuen Wegen gewachsen — sie hatte schon
    vorher 191 Checks (gemerkt beim Vergleich je Prüfung mit dem Lauf auf
    GitHub, bevor es irgendwo stand). (13) **Die erste Gesamtprüfung
    dieses Schritts war rot, ohne dass am Programm etwas war:** 4594 von
    4645, neun Prüfungen rund um den Dienstplan. Der Rechendienst lief nach
    einem Neustart des Containers nicht mehr, und meine Kette setzte ihn
    voraus, statt ihn zu starten. Gelesen, nicht wiederholt (der erste rote
    Check hieß „der Rechendienst läuft"); die Kette startet ihn jetzt
    selbst, aus der Kopie, und fängt ohne ihn nicht an. Danach lief sie
    ganz neu, mit neuer Kopie und leerer Datenbank — das sind die Zahlen
    oben
  - **Gesetzt, und in `DEINE-LISTE.md`:** zehn Dinge (unter anderem: ein
    Gerät gehört EINER Gruppe; entsperren kann jede:r aus dem Haus mit PIN;
    fünf Minuten; die Namen auf dem gesperrten Bildschirm sind abgekürzt)
    und drei Fragen dazu
  - **NICHT gebaut:** jede Seite — die des Tablets kam mit §383, die der
    Leitung und die eigene PIN sind §385 (zuerst stand hier für alle drei
    §383); die Abfrage aus §359; Chips, Lesegeräte, Kiosk; ein
    Gerät für mehrere Gruppen; ein Umzug eines Geräts in eine andere Gruppe
    (ausschalten und neu anlegen). Und ein Satz: Im Verzeichnis der
    Kinderdaten steht beim Zugriffsprotokoll „wer aus der Einrichtung wann"
    — dass seit §382 auch das Gerät dabeisteht, sagt er noch nicht. Eine
    solche Zeile entsteht erst, wenn jemand ein Gerät koppelt; der Satz
    kommt mit §385 (zuerst stand hier §383 — er gehört zur Seite der
    Leitung), zusammen mit der Anzeige im Protokoll der Leitung
  - **Gesehen, nicht geändert:** §384 (unten)
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ✅ **Erledigt mit §399** (er vergleicht jetzt Beschreibung und Begründung
      jeder Datenart) — **§384 Der Wächter des Blatts der Aufbewahrungsfristen vergleicht die
      Beschreibungen nicht** — gesehen beim Bau von §382 und NICHT geändert.
      Das Blatt (`AUFBEWAHRUNGSFRISTEN.md`) wird erzeugt (`npm run
      fristen:blatt`); `fristen-blatt.test.ts` hält fest, dass jede Datenart
      mit Frist und Fundstelle darauf steht und die Zahlen im Kopf stimmen.
      Den Satz, der eine Datenart beschreibt, vergleicht er nicht: Seit §338
      hieß es im Katalog bei den Lohnabrechnungen „… — und die Hinweise des
      Programms dazu", auf dem Blatt nicht. Mit §382 ist das Blatt neu
      erzeugt (für die PIN) und damit wieder gleich. Zu klären: ob der
      Wächter das ganze Blatt gegen eine frische Erzeugung halten soll
      (bis auf das Datum). Gehört zum Durchprüfen
- [x] ~~**Stufe 8 — die Seite, auf der Eltern die Mitteilungen aufs Telefon einschalten**~~ ✅ §379
  - **Was es gibt:** auf „Meine Kinder" (`src/app/eltern/(bereich)/page.tsx`)
    um die Seite herum `ElternMitteilungen`: oben die Einladung, unten die
    Karte. Nicht unter „Konto" — eine Mitarbeiterin mit Kind hat dort „Zur
    Arbeit" stehen. Die Regel steht für sich in
    `src/lib/kita/elternmitteilung.ts` (`sicht()`: fünf Zustände aus der
    Auskunft des Servers und der des Geräts; die Sätze; der Satz nach der
    Probe); die Seite entscheidet nichts davon selbst
  - **Einschalten:** die Frage des Browsers als Erstes, ohne ein Warten
    davor; die Anmeldung beim Mitteilungsdienst mit dem Schlüssel des
    Servers — eine Anmeldung, die schon da ist, wird benutzt, eine zu einem
    anderen Schlüssel ersetzt; dann der Server. Lehnt er ab (schon fünf
    Geräte, ein Dienst, den er nicht kennt), steht sein Satz da, und eine
    Anmeldung, die die Seite eben selbst angelegt hat, nimmt sie zurück
  - **Ausschalten:** nur beim Server. Der Browser bleibt beim Dienst
    angemeldet. Andere Geräte desselben Zugangs stehen mit dem Tag da, an
    dem sie eingeschaltet wurden, und lassen sich von hier ausschalten
  - **Die Probe:** Der Satz danach sagt, was der Server weiß (unterwegs, an
    2 von 3 Geräten unterwegs, nicht angenommen), und wo man nachsieht, wenn
    sie nicht erscheint
  - **Abmelden:** `src/lib/eltern-geraet.ts` merkt sich im Browser die
    Kennung des Geräts (16 Zeichen, nicht die Adresse) und trägt es beim
    Abmelden aus, bevor die Sitzung endet (`auth-context.tsx`)
  - **Der späte Service Worker:** Ist er nach vier Sekunden noch nicht da,
    sagt die Karte „kann nicht" und sieht von selbst nach, sobald er da ist
  - **Lesen und Antippen überlappen sich nicht:** Solange die Seite den
    Stand liest, sind ihre Knöpfe gesperrt, und das Nachsehen wartet auf
    eine laufende Handlung
  - **Eigene Fehler, gefunden und behoben:** (1) **Der späte Service
    Worker.** Im ersten Entwurf wartete die Seite vier Sekunden auf ihn und
    blieb dann bei „kann nicht", bis jemand neu lädt — beim allerersten
    Besuch an einem langsamen Netz, also genau dann, wenn die Einladung
    erscheinen soll. Keine Prüfung fand das (ihr Browser ist nach dem
    Anmelden längst so weit); gefunden beim Nachlesen. Jetzt Abschnitt 15
    der Browser-Prüfung und `C96`. (2) **Lesen und Antippen konnten sich
    überlappen.** Eine Auskunft, die vor dem Antippen angefragt war, konnte
    nach ihm ankommen und überschreiben, was es geändert hatte. Aufgefallen
    über `C77`, die im ersten Durchgang nicht gefunden wurde. Jetzt die
    Sperre der Knöpfe, ein Wächter, zwei Checks und `C57`, `C58`, `C80`,
    `C82`. (3) **Das Protokoll von `C77` habe ich überschrieben, bevor ich
    es gelesen hatte** — ich habe wiederholt statt nachgesehen. Warum sie
    einmal durchging, ist deshalb nur eine Erklärung, kein Befund. (4)
    **„tsc sauber" stimmte nicht.** Die Testdatei entstand nach dem letzten
    Lauf, und `npx tsc --noEmit | tail; echo $?` zeigt den Ausgang von
    `tail`. Der echte Fehler: ein regulärer Ausdruck mit dem Schalter `u`,
    den das Ziel des Projekts nicht kennt. (5) Sechs Tests hielten mehr
    fest, als ihr Name sagt; einer prüfte „wirft nicht" wieder über den
    Rückgabewert (die Lehre aus §378, wiederholt). Gefunden beim Planen der
    Gegenproben, vor der Runde. (6) Ein Test enthielt den Fall seiner
    eigenen Gegenprobe und stand vor ihr. (7) **Ein Abschnitt der
    Browser-Prüfung war aus dem falschen Grund grün:** „Wer selbst
    ausschaltet, wird nicht gleich wieder eingeladen" bestand, weil ein
    früherer Abschnitt „Nicht jetzt" hinterlassen hatte. Gefunden beim
    Schreiben von `C87`. (8) In Abschnitt 4 stand die Folge vor der Ursache,
    und ein Check, an dem eine Gegenprobe gefunden werden soll, hieß
    „(Ausgangslage)". (9) Die Browser-Prüfung selbst, erster Lauf 42 von
    44: Sie verlangte, die Seite lese GENAU einmal (im Entwicklungsmodus
    sind es mehr, und ihr Name sagte es nicht), und ihr Hilfsskript griff
    im leeren Startdokument ungeschützt auf den Speicher des Browsers zu.
    (10) **Dieselbe Lehre wie in (8), im selben Schritt noch einmal:** In
    Abschnitt 15 stand „während sie nachsieht, sind die Knöpfe gesperrt"
    vor „sie sieht von selbst nach" — `C96` fiel deshalb an der Folge auf.
    Gefunden vom Vergleich „wo gefunden, wo vorhergesagt", umgestellt
  - **Gesetzt, und in `DEINE-LISTE.md`:** die Seite steht auf „Meine
    Kinder", nicht unter „Konto"; nach „Nicht jetzt" und nach dem eigenen
    Ausschalten kommt die Einladung nicht wieder; Abmelden schaltet das
    Gerät aus, eine abgelaufene Sitzung nicht; ein Gerät gehört dem Zugang,
    der es zuletzt eingeschaltet hat
  - **NICHT gebaut:** die Gewissheit, dass etwas ankommt; ein Austragen,
    wenn die Sitzung von selbst abläuft; eine Warnung nach einem Wechsel
    des Schlüsselpaars (§381, unten); Mitteilungen in der verpackten App;
    eine Wahl je Anlass. Nicht geschlossen: der eine Augenblick zwischen
    „der Service Worker wird fertig" und „die Knöpfe sind gesperrt"
  - **Gesehen, nicht geändert:** §380 und §381 (unten)
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [ ] **§380 Der Hinweis zum Installieren duzt auch im Elternbereich und liegt
      auf dem iPhone über dem unteren Teil der Seite** — gesehen beim Bau
      von §379 (auf dem Bild der Browser-Prüfung für das iPhone) und NICHT
      geändert. `PwaInstallPrompt.tsx` hängt in `src/app/layout.tsx` und
      erscheint damit auf jeder Seite, auch im Elternbereich. Dort heißt es
      sonst „Sie"; der Hinweis sagt „Tippe auf „Teilen" und dann „Zum
      Home-Bildschirm"". Er steht fest über dem unteren Rand, bis man ihn
      schließt — auf „Meine Kinder" über der Karte der Mitteilungen, die
      auf dem iPhone im Browser genau diesen Weg erklärt. Zu klären: ein
      eigener Wortlaut für Eltern (oder dort gar kein Hinweis, weil die
      Karte ihn gibt). Gehört zum Durchprüfen
- [ ] **§381 Nach einem Wechsel des Schlüsselpaars zeigt die Karte ein Gerät
      weiter als „an"** — gesehen beim Bau von §379 und NICHT geändert.
      Tauscht der Betreiber `VAPID_PUBLIC_KEY` und `VAPID_PRIVATE_KEY`,
      gelten die alten Anmeldungen der Browser nicht mehr. Der Server trägt
      ein Gerät aber nur aus, wenn der Mitteilungsdienst 404 oder 410 sagt
      (`elternpushdaten.ts`); was der Dienst nach einem Schlüsselwechsel
      antwortet, ließ sich hier nicht prüfen. Bleibt die Zeile, sagt die
      Karte weiter „eingeschaltet seit …". Es sagt dann nur die Probe
      („nicht angenommen — bitte aus- und wieder einschalten"); beim
      Wiedereinschalten meldet die Seite den Browser neu an (das ist
      geprüft). Zu klären: ob die Seite es selbst merken soll — sie kennt
      den Schlüssel des Servers und den ihrer Anmeldung. Für den Betreiber
      steht es in `DEINE-LISTE.md`
- [x] ~~**Stufe 8 — der Hinweis aufs Telefon der Eltern, bei jedem Anlass, zu dem sie eine E-Mail bekommen**~~ ✅ §378
  - **Was es gibt:** Zu jeder E-Mail, die das Programm Eltern wegen eines
    Kindes schreibt, geht ein Hinweis an die Geräte genau derselben Konten.
    Neun Stellen: Abholpersonen (`eintragungMelden`, `bestaetigungMelden`,
    `ruecknahmeMelden`), Heimweg (`erklaerungMelden`, `entscheidungMelden`),
    Termin, Abstimmung, Teilnehmerliste (`terminMelden`, `abstimmungMelden`,
    `teilnahmeMelden` — nur mit dem Haken der Leitung) und der Lauf „nicht
    erschienen" (nur, wenn die Einrichtung die Nachricht an Eltern
    eingeschaltet hat). Die Einladung zum Zugang bekommt keinen: Wer sie
    bekommt, hat noch kein Gerät
  - **Ein Weg, eine Liste:** `src/lib/kita/elternversand.ts` mit
    `postAnEltern` (jede E-Mail für sich) und `sammelpostAnEltern` (ein
    Stapel). Beide nehmen die Konten EINMAL und schicken E-Mail und Hinweis
    an dieselben. Dreizehn Wächter am Quelltext halten fest, dass jede der
    neun Stellen den Weg genau einmal ruft, mit der Liste, die sie
    ausgerechnet hat, und mit ihrem Anlass — und dass in `elternpost.ts`
    kein Versand an Eltern mehr daneben steht
  - **Was im Hinweis steht:** sechs Texte in `elterntexte.ts`, jeder ein
    Titel und ein Satz, der mit „lesen Sie nach dem Anmelden" endet. Keine
    der sechs Funktionen nimmt eine Angabe entgegen — kein Kind, keine
    Einrichtung, keine Abholperson, kein Termin. Ziel, Haltbarkeit und
    Dringlichkeit stehen in EINER Tabelle (`HINWEISE` in `elternpush.ts`):
    „nicht erschienen" zwei Stunden und dringend, alles andere einen Tag;
    das Antippen führt dorthin, wohin der Knopf der E-Mail führt
  - **Worauf niemand wartet:** auf den Hinweis. Er geht los, die Funktion
    kehrt zurück, sobald die E-Mails übergeben sind; seinen Fehler fängt der
    Weg selbst. Das verlässt sich auf einen Server, der nach der Antwort
    weiterläuft (`next start`)
  - **Was niemand erfährt:** die Zahl der Geräte. Sie steht in keinem
    Ergebnis des Wegs, in keiner Antwort, in keinem Protokoll
  - **Eigene Fehler, gefunden und behoben:** (1) **Die erste Fassung wartete
    auf den Hinweis.** Im Lauf „nicht erschienen", der mitläuft, während
    eine Fachkraft ihre Gruppenliste öffnet, hätte ein schweigender
    Mitteilungsdienst je fehlendem Kind fünf Sekunden oder mehr gekostet.
    Gefunden beim Durchlesen vor dem Einchecken („Wer ruft das auf, und
    WANN?"), von keinem Test; jetzt drei Tests (der Weg hängt, scheitert,
    wirft schon beim Aufruf) und die Gegenproben `J08` bis `J10`, `J18`.
    (2) Der erste Entwurf wollte die Zahl der Geräte in die Antworten und
    ins Protokoll schreiben. Verworfen vor dem Bauen: Die Leitung oder der
    andere Elternteil hätte daran gesehen, wer Mitteilungen eingeschaltet
    hat. (3) Ein Wächter aus §354 und das Muster `P23` hielten den
    Stapelversand an seinem alten Ort fest. Gefunden vom ganzen Testlauf
    (ein roter Test) und von `laeufer.py muster` (ein Muster ohne Stelle),
    nicht von mir; beide ziehen mit, `P23` ist wiederholt. (4) Der Helfer
    der neuen Wächter suchte `name(` und fand die generischen Funktionen
    des Wegs nicht (`name<`). (5) Eine Lücke im Test: Hätte der Hinweis die
    Zahl der ANGENOMMENEN statt die der Geräte zurückgegeben, wäre es nicht
    aufgefallen — in jedem Test nahm der Dienst alles an. Gefunden beim
    Planen der Gegenproben; jetzt ein Test mit einem abgelehnten Gerät und
    `J36`. (6) `J53` fiel am falschen Test auf: Vier Tests, deren Name
    „nichts wird geworfen" sagt, prüften nebenbei, was zurückkommt. Und die
    Gegenprobe selbst baute zwei Fehler ein. Tests und Gegenprobe
    geschärft, fünf Gegenproben wiederholt. (7) **In `DEINE-LISTE.md` stand
    unter „gesetzt" als Beispiel „Ihr Kind ist noch nicht angekommen" —
    gebaut ist „Eine Frage zu heute".** Die Liste sagt jetzt, was gebaut
    ist, nennt den Grund und den Preis und fragt. (8) Drei Stellen in den
    Unterlagen sagten noch, Eltern bekämen nichts aufs Telefon oder es
    brauche dafür Firebase (zweimal `DEINE-LISTE.md`, einmal das Konzept).
    Gefunden mit einer Suche vor dem Einchecken, berichtigt
  - **Gesetzt, und in `DEINE-LISTE.md`:** ein Hinweis zu genau den Anlässen
    der E-Mails; der Wortlaut der sechs Hinweise; zwei Stunden und dringend
    für „nicht erschienen", sonst ein Tag. Dazu eine Frage: was bei „nicht
    erschienen" auf dem Sperrbildschirm stehen soll
  - **NICHT gebaut:** die Seite, auf der Eltern einschalten — bis dahin war
    kein Gerät eingetragen, und kein Hinweis erreichte ein Telefon (gebaut
    mit §379, Eintrag darüber); eine Wahl
    je Anlass; eine Erinnerung, wenn niemand antwortet; das Ziel bei offener
    App (ist sie schon offen, holt das Antippen sie nur nach vorn)
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ~~**Stufe 8 — Mitteilungen aufs Telefon der Eltern, der Teil auf dem Server**~~ ✅ §375
  - **Was es gibt:** vier Wege für jedes Konto mit Elternrechten
    (`requireEltern`), immer für die EIGENEN Geräte — lesen (`GET
    /api/eltern/push`: ob der Server Schlüssel hat, sein öffentlicher
    Schlüssel, die Höchstzahl, die Geräte), einschalten (`POST`),
    ausschalten (`DELETE`, ein Gerät oder alle) und eine Probe (`POST
    /api/eltern/push/probe`, höchstens alle zwanzig Sekunden). Die Regeln
    stehen in `src/lib/kita/elternpush.ts`, Tabelle und Versand in
    `elternpushdaten.ts`. Das Konto kommt immer aus der Anmeldung; ein
    mitgeschicktes zählt nicht
  - **Was gespeichert wird:** je Gerät eine Zeile in `KitaElterngeraet` —
    Konto, Träger, die Adresse beim Mitteilungsdienst des Browsers, zwei
    Schlüssel. Keine Bezeichnung, kein Kind. Zurück kommt je Gerät eine
    Kennung (der Anfang der SHA-256-Summe der Adresse) und seit wann; die
    Adresse verlässt den Server nicht wieder
  - **Wohin der Server schickt:** nur zu Google, Mozilla, Apple und Microsoft
    (`PUSH_DIENSTE`), nur über https, ohne eigenen Port, ohne Zugangsdaten,
    und nur an eine Adresse in ihrer Grundform. Geprüft beim Einschalten UND
    vor jedem Versand. Eine Adresse bei einem anderen Rechner bekommt einen
    eigenen Satz („… Ihre E-Mails bekommen Sie wie bisher"), und der Name des
    Rechners steht im Protokoll des Servers — so fällt auf, wenn die Liste
    einen echten Browser aussperrt
  - **Höchstens fünf, und ein Gerät gehört einem Konto:** gezählt wird unter
    einer Sperre je Konto. Schaltet am selben Gerät ein anderes Konto ein,
    wechselt die Zeile — mit neuen Schlüsseln und dem Datum von heute
  - **Der Versand** (`sendeAnEltern`) scheitert nie nach außen, schickt an
    jedes Gerät der genannten Konten zugleich, wartet auf keinen Dienst
    länger als fünf Sekunden Schweigen, nennt dem Dienst die Haltbarkeit ausdrücklich
    (die Probe: zwei Minuten) und trägt ein Gerät aus, wenn der Dienst 404
    oder 410 meldet — bei jedem anderen Fehler bleibt es. Ohne die Schlüssel
    des Servers geht nichts hinaus; die Geräte werden trotzdem gezählt
  - **Wann eine Zeile geht:** beim Ausschalten; nach 404/410; sofort, wenn am
    Zugang kein Kind mehr hängt (`elternkontoAufraeumen` — bei JEDEM Konto,
    auch bei einer Mitarbeiterin, deren Konto bleibt); wenn ein Träger geht
    (`kitaDatenEntfernen`). Der tägliche Lauf entfernt Geräte, deren Konto es
    nicht mehr gibt oder an keinem Kind des Trägers mehr hängt, und nennt die
    Zahl in seinem Bericht („Geräte für Mitteilungen entfernt, …")
  - **In den Unterlagen zum Datenschutz:** eine neue Datenart „Geräte für
    Mitteilungen" im Löschkonzept; in der Auskunft zu einem Kind je Gerät
    seiner Sorgeberechtigten „Eingeschaltet am", sonst nichts; im Verzeichnis
    mit den vier Diensten als Empfänger und der Einwilligung als Grundlage;
    in der Fristenprüfung als „klären", mit drei Fragen an den Träger
  - **Eigene Fehler, gefunden und behoben:** (1) Die Tabelle hieß zuerst
    `ElternPush`. Der Test, der das Schema nach Tabellen mit Kinderdaten
    durchsucht, sucht nach dem Namen (`Kind…`, `Kita…`) und blieb grün —
    obwohl die Tabelle weder beim Entfernen eines Trägers noch in der
    Auskunft noch im täglichen Lauf vorkam. Umbenannt; danach verlangte er
    alle drei. (2) Das Umbenennen blieb beim ersten Versuch auf halbem Weg
    stehen (`git mv -k` tut bei einem Ordner, den git noch nicht kennt,
    stillschweigend nichts), und `prisma migrate deploy` legte die alte
    Tabelle in der Entwicklungsdatenbank neu an. Dort von Hand entfernt
    (Tabelle und Zeile der Migration — nur `therapie_dev`), dann richtig
    umbenannt; Schema und Migrationen stimmen überein. (3) **Die Höchstzahl
    wurde ohne Sperre gezählt:** Zwei Anfragen desselben Kontos im selben
    Augenblick hätten beide „vier" gelesen und beide eingetragen. Gefunden
    beim Durchlesen, nicht von einem Test; jetzt eine Sperre je Konto vor dem
    Zählen, ein Wächter, ein Check mit zwölf gleichzeitigen Anfragen und die
    Gegenproben `K46`, `K47`, `K144`. (4) Verzeichnis, Fristenprüfung und der
    Feldname in der Auskunft fehlten für die neue Datenart — gefunden vom
    ganzen Testlauf (vier rote Tests in zwei Dateien, an die ich nicht
    gedacht hatte), nicht von mir. (5) Zwei Gegenproben-Muster aus §356 und
    §366 hielten das Ende einer Liste fest, an das ich angefügt hatte;
    `laeufer.py muster` hat es gemeldet, der neue Eintrag steht jetzt davor.
    (6) Ein Kommentar behauptete, ohne Schlüssel des Servers lasse sich kein
    Gerät eintragen — die Schnittstelle nimmt es an, nur kommt kein Browser
    so weit. (7) Der Text der Probe stand in der Liste der Texte, die „ein
    Kind" sagen müssen; er sagt es zu Recht nicht. (8) **In meiner eigenen
    Übergabe stand, die Entwicklungsumgebung habe Schlüssel für
    Mitteilungen. Sie hat die Zeilen, leer.** Aufgefallen, als die Prüfung
    „eingerichtet: nein" zurückbekam. Folge: Der Zweig „eingerichtet" ist an
    keiner Schnittstelle geprüft. (9) In der Prüfung hieß ein Check
    „(Ausgangslage)", der eine Behauptung war; ein anderer nannte die Folge
    eines Fehlers vor seiner Ursache (`K110`). Beide umgestellt. (10) In der
    Prüf-Anleitung stand, vier Testdateien durchsuchten das Schema — es ist
    eine; vor dem Einchecken nachgesehen und berichtigt. (11) Am Kommentar
    zur Frist des Versands und im Namen ihres Tests stand, der Server warte
    auf keinen Dienst länger als fünf Sekunden. Die Frist gilt für das
    Schweigen der Verbindung, nicht für die ganze Anfrage (nachgesehen im
    Paket `web-push`); Kommentar und Name sagen jetzt, was gilt — geändert
    NACH dem Bau der frischen Kopie, am Programm selbst nichts
  - **Gesetzt, und in `DEINE-LISTE.md`:** eine Mitteilung ist ein Hinweis
    neben der E-Mail, kein Ersatz; in keiner steht ein Name; höchstens fünf
    Geräte; die vier Dienste; kein Verfallsdatum; die Einwilligung als
    Grundlage. Dazu drei Fragen (Datenschutzerklärung der Träger, Grundlage,
    iPhone)
  - **NICHT gebaut:** die Seite, auf der Eltern einschalten, ausschalten und
    die Probe schicken — bis dahin trug niemand ein Gerät ein, außer über
    die Schnittstelle direkt (gebaut mit §379); der Anschluss der Ereignisse (keine einzige
    Nachricht an Eltern ging bis dahin aufs Telefon — gebaut mit §378,
    Eintrag darüber); Mitteilungen in der
    verpackten App; eine Wahl je Ereignis
  - **Gesehen, nicht geändert:** die Anmeldung eines Geräts für Beschäftigte
    prüft die Adresse nicht (§376, unten)
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [x] ✅ **Erledigt mit §404** (dieselbe Regel wie für die Geräte der Eltern, beim
      Eintragen und vor jedem Versand; höchstens zehn Geräte je Person; was
      schon dastand, wird beim nächsten Versand geprüft und sonst entfernt) —
      **§376 Die Anmeldung eines Geräts für BESCHÄFTIGTE prüft die Adresse
      nicht** — gesehen beim Bau von §375 und NICHT geändert. `POST
      /api/push/subscribe` nimmt jede Adresse an, solange sie da ist; beim
      nächsten Versand an diese Person ruft der Server sie auf
      (`sendPushToEmployee`). Ein angemeldetes Konto kann den Server damit
      eine Adresse seiner Wahl aufrufen lassen, auch eine interne — den
      Inhalt bestimmt es nicht (er ist verschlüsselt), Ziel und Zeitpunkt
      schon. Eine Höchstzahl je Person gibt es dort auch nicht. Die Regel
      aus §375 (`endpunktPruefen`) ließe sich wiederverwenden; zu klären
      ist vorher, was mit Zeilen geschieht, die schon dastehen, und die
      Prüfung `e-kommunikation` trägt Adressen unter `example.invalid` ein,
      die dann abgewiesen würden. Gehört in die Durchsicht nach der Kita
- [ ] **Zum Teil erledigt mit §412:** (b) ist behoben — `kita-eltern-erklaerung` wartet
      jetzt auf alle drei Antworten der Seite UND einen Augenblick nach dem
      Öffnen des Formulars (es füllt sich in einem zweiten Schritt); dasselbe
      Warten auf die Antworten ist in `kita-eltern-einwilligungen` nachgezogen.
      **Offen bleibt (a)**, `kita-heimweg` nach etwa 23:20 Uhr. Der
      ursprüngliche Eintrag: **§377 Zwei Browser-Prüfungen werden rot, ohne dass am Programm etwas
      fehlt** — aufgefallen in der Schlussprüfung von §375, die über
      Mitternacht lief; NICHT behoben. (a) `kita-heimweg` legt Bens Heimweg
      auf „jetzt plus dreißig Minuten, höchstens 23:59". Ab etwa 23:20
      sortiert er hinter die vier Hortkinder (23:50 bis 23:53) und steht
      nicht mehr unter den ersten fünf Zeilen, auf die die Prüfung dann
      wartet. Sie sollte das selbst sagen (eine Ausgangslage „es ist früh
      genug am Tag"), statt mit einer Zeitüberschreitung abzubrechen.
      (b) `kita-eltern-erklaerung`: `neuLaden` wartet auf die Antwort von
      `/api/eltern/heimweg` und dann eine halbe Sekunde. Die Seite setzt
      ihren Stand aber erst, wenn auch `/api/eltern/kinder` und
      `/api/eltern/einwilligungen` geantwortet haben. Dauert eine davon
      länger, öffnet die Prüfung das Formular auf dem alten Stand. Zu
      prüfen ist dabei auch, ob die anderen Eltern-Prüfungen dasselbe
      Warten benutzen. Bisher einmal aufgetreten, in dieser
      Schlussprüfung; die Ursache ist aus dem Quelltext gelesen, nicht
      nachgestellt
- [x] ~~**Stufe 8 — Einwilligungen, der Abschnitt in der Akte des Kindes**~~ ✅ §371
  - **Was es gibt:** In der Akte jedes Kindes der Abschnitt „Einwilligungen"
    (`Kindereinwilligungen.tsx`, eingehängt in `Kinderverwaltung.tsx` nach
    den Erklärungen zum Heimweg) — nur zum Lesen. Je Thema des Hauses: der
    Stand; die Antworten, die zählen, mit Namen und Zeitpunkt; wer noch
    nicht geantwortet hat und wer es ohne Zugang nicht kann. Darunter,
    zugeklappt, was davor war: das Ja vor dem Widerruf, die Antwort von
    jemandem, der nicht mehr als sorgeberechtigt eingetragen ist. Der Text
    des Themas lässt sich aufklappen, mit seinen Absätzen
  - **Woher es kommt:** mit der Akte, in EINER Anfrage (`GET
    /api/kita/kinder/[id]`, neues Feld `einwilligungen`; Datenschicht
    `einwilligungenZumKind`). Das Öffnen steht wie bisher einmal im
    Zugriffsprotokoll. Keine neue Schnittstelle, keine Tabelle, keine
    Migration. Kein Konto und keine Kennung einer Antwort verlässt den
    Server; wer geantwortet hat, steht als der Name da, der zur Antwort
    gelegt wurde
  - **Welche Antwort zählt, sagt der Server** (`antwortenImVerlauf` in
    `einwilligung.ts`): die neueste je Konto, das HEUTE als sorgeberechtigt
    eingetragen ist, solange noch geführt wird. Aus genau diesen ergibt
    sich der Stand — die Akte zeigt, was gilt UND woraus. Die Seite rechnet
    nichts nach
  - **Wonach nicht mehr gefragt wird:** Ein beendetes Thema steht nur da,
    wenn es für dieses Kind eine Antwort dazu gibt — zuletzt, mit „beendet
    am", ohne Stand, die Antworten offen (sie sind, was als Nachweis
    bleibt). Ist die Betreuung beendet, gilt das für jedes Thema; der
    letzte Tag zählt noch
  - **Kein Knopf:** Der Abschnitt hat nichts zum Antippen außer dem
    Aufklappen; die Zeilen dafür sind 44 Punkte hoch
  - **Von wann der Stand ist:** Über den Themen steht „Stand vom … Uhr. Was
    Eltern danach antworten, steht hier, wenn die Akte neu geöffnet wird."
    Die Akte lädt beim Öffnen und nach dem Speichern, nicht von selbst
    (§373). Die Uhr ist die des Geräts
  - **Eigene Fehler, gefunden und behoben:** (1) Im Kopf des neuen
    Bausteins stand, die Akte lade bei der Rückkehr in die App neu. Das war
    angenommen, nicht nachgesehen — zum dritten Mal (README, „nachsehen,
    bevor es dasteht"). Aufgefallen beim Schreiben der Browser-Prüfung, vor
    dem Einchecken; daraus sind die Zeile „Stand vom …" und §373 geworden.
    (2) **Aus §369, seit `e51b939` auf der echten Anlage:** Die Zeile „Wozu
    genau? — den Text lesen" im Fenster der Gruppe war 24 Punkte hoch;
    gemessen hatte die Prüfung nur die beiden Knöpfe. Jetzt 44, gemessen
    (`kita-gruppe-einwilligungen`, 73 Checks), mit Gegenprobe (`H90`). (3)
    Die neue Browser-Prüfung maß bei „nichts ragt über den Rand" nur
    Kästen; ein Wort, das nicht umbricht, läuft aus seinem Kasten heraus,
    und der bleibt schmal. Gefunden von der Gegenprobe `H75`, die grün
    blieb. (4) `H76` war falsch vorhergesagt — der Fall kommt im Ablauf der
    Browser-Prüfung nicht vor; mit Begründung herausgenommen. (5) In drei
    Texten (Konzept, `DEINE-LISTE.md`, §373 hier) stand, das
    Zugriffsprotokoll läsen die Eltern. Sie lesen es nicht selbst: Es geht
    in die Auskunft ein, mit Art und Zeitpunkt, ohne Namen. Dieselbe Sorte
    Fehler wie (1), gefunden beim Nachsehen vor dem Einchecken
  - **Gesetzt, und in `DEINE-LISTE.md`:** In der Akte steht der Stand vom
    Öffnen, mit seiner Uhrzeit — kein Nachladen von selbst
  - **Gesehen, nicht geändert:** zwei Dinge auf den Bildern der Prüfung
    (§374)
  - **NICHT geprüft:** steht in der Zeile „Nachweisstand" oben
- [ ] **§373 Die offene Akte lädt nicht von selbst neu** — sie lädt beim
      Öffnen und nachdem in ihr etwas gespeichert wurde. Widerruft eine
      Mutter, während die Akte offen ist, steht dort bis zum nächsten
      Öffnen „eingewilligt" (mit „Stand vom … Uhr" darüber, §371); dasselbe
      gilt für alles andere in der Akte, was Eltern von ihrer Seite aus
      ändern (eine Erklärung zum Heimweg, eine eingetragene Abholperson,
      §308) — und für „Kinder ansehen" auf der Seite der Einwilligungen.
      Am Quelltext nachgesehen: Unter den Bausteinen der Kita laden bei der
      Rückkehr in die App nur die Tagesliste der Gruppe und ihr Fenster
      „Einwilligungen" neu (`Gruppenliste.tsx`, `Gruppeneinwilligungen.tsx`)
      — keiner der Leitung. Für die Akte NICHT gebaut, weil es zwei
      Dinge zu entscheiden gibt: Jedes Laden der Akte steht im
      Zugriffsprotokoll — und damit in der Auskunft, in der die Eltern
      lesen, dass und wann die Daten ihres Kindes geöffnet wurden (nicht,
      von wem); und die Akte
      hat fünf Abschnitte mit Eingabefeldern, bei denen einzeln nachzusehen
      ist, ob ein Nachladen mitten im Tippen etwas verwirft. Frage an den
      Betreiber steht in `DEINE-LISTE.md` (Einwilligungen, Punkt 11)
- [ ] **§374 Zwei Dinge, gesehen auf den Bildern zu §371 und NICHT
      geändert** — (a) Die Akte duzt die Leitung („… wenn du es
      übernimmst" — laut Kommentar in `Kindererklaerungen.tsx` „wie in der
      ganzen Akte"); die Seite „Einwilligungen" siezt sie (§367, dort mit
      einem Test festgehalten). Der neue Abschnitt redet niemanden an.
      Welche Anrede für die Leitung gelten soll, ist **nicht entschieden**
      — es betrifft mehr Seiten als diese zwei. (b) In der Akte eines
      Kindes, dessen Betreuung beendet ist, steht am Kontakt weiter „darf
      heute abholen". Ob das irgendwo etwas bewirkt, ist **nicht
      nachgesehen**
- [ ] **§370 Drei Dinge, die die Seiten der Leitung zu Terminen,
      Abstimmungen und Einwilligungen gleich haben** — gesehen beim
      Durchlesen von §367 und NICHT geändert: Es betrifft alle drei, zwei
      davon sind seit Wochen im Betrieb, und es gehört in einem Zug
      behoben und geprüft. (a) „Abbrechen" bleibt bedienbar, während das
      Speichern unterwegs ist. Wer dann abbricht, sieht die Maske zugehen —
      gespeichert wird trotzdem (Meldung und Liste sagen es gleich
      danach); und wer in dem Augenblick eine neue Maske öffnet, dem
      schließt die Antwort der ersten sie wieder. Am Quelltext gelesen,
      nicht hergestellt. (b) Der Träger filtert auf ein Haus und wählt in
      der Maske ein anderes: Die Meldung sagt „angelegt", die gefilterte
      Liste zeigt es nicht. Bei den Einwilligungen am Quelltext gelesen;
      bei den beiden anderen nicht nachgesehen, ob die Maske das Haus
      wählen lässt. (c) Am Telefon stand bei den Einwilligungen der Satz
      über der Liste in einer Spalte von drei Wörtern neben dem Knopf
      (dort behoben, §367); bei Terminen und Abstimmungen ist der Kopf
      gleich gebaut — **dort nicht nachgesehen**
- [ ] **§372 Die Handgriffe in der Zeile eines Themas sind Textverweise von
      20 Pixeln Höhe** — „Kinder ansehen", „Bearbeiten", „Für die Gruppe
      freigeben", „Beenden", „Löschen" auf der Seite der Leitung zu den
      Einwilligungen (seit §367; §369 hat einen dazugestellt). Am Telefon
      liegt das unter den 44 Pixeln, die sonst gelten. Gesehen beim Bau von
      §369 und NICHT geändert: Es betrifft die ganze Zeile, und bei Terminen
      und Abstimmungen ist **nicht nachgesehen**, ob es dort gleich ist
- [ ] **Acht Dinge zu den Einwilligungen, die ich gesetzt habe, und vier
      Fragen** (`DEINE-LISTE.md`, §366): Das Ja mit Unterschrift, das Nein
      ohne; ein Nein genügt; niemand in der Einrichtung trägt ein Ja ein;
      der Text steht nach der ersten Antwort fest; wer einwilligt, bestätigt
      den gelesenen Text; das beendete Thema; die Frist (mit den Stammdaten);
      die Grenzen. Die Fragen: Genügt EIN Elternteil? Soll die Leitung vom
      Papier nachtragen können? Genügt die Form? Bleiben die Antworten zu
      lange?
- [ ] **§362 Die anderen Abschnitte der Akte speichern weiter, was auf dem
      Bildschirm steht.** Beim festen Heimweg wird seit §357 abgewiesen, wer
      von einem überholten Stand aus speichert. Stammdaten, Betreuungszeiten
      und Gruppe haben das nicht: Speichern zwei Geräte der Einrichtung
      nacheinander denselben Abschnitt, gilt die zweite Eingabe. Eltern
      können dort nichts ändern, und nichts davon entscheidet, ob ein Kind
      allein gehen darf — deshalb nicht mit §357 gebaut. Frage an den
      Betreiber in `DEINE-LISTE.md`; sonst für den großen Durchgang
- [ ] **§358 Lassen noch andere Prüfungen Fehlversuche liegen?** Nicht
      untersucht. Eine grobe Suche nennt fünf Prüfungen, die mit einem
      falschen Kennwort arbeiten und die Tabelle der Fehlversuche nie
      anfassen (`a6-elternzugang`, `g2-dsgvo-dokumente`, `l-zweiter-faktor`,
      `m-lohnsiegel`, `y-oeffnung-mit-zweitem-faktor`) — ob sie wirklich
      Zeilen hinterlassen, ist offen. Im Gesamtlauf fällt es nicht auf (er
      ist grün); eine Runde Gegenproben mit vierzig Läufen in einer
      Viertelstunde liefe in dieselbe Sperre wie bei §356. Für den großen
      Durchgang nach der Kita-Edition
- [x] ~~**§359 Eine offene Gruppenliste erfährt eine Änderung erst beim
      nächsten Laden.**~~ ✅ Erledigt am 12.12.2026 — der Eintrag steht oben
      bei Stufe 9 („die offene Gruppenliste fragt selbst nach ihrem Stand")
- [ ] **Fünf Dinge zur Nachricht an die Eltern, die ich gesetzt habe — und
      zwei Fragen** (`DEINE-LISTE.md`): nur auf einen Haken hin, der von Haus
      aus aus ist; zum Termin stehen Titel, Tag, Uhrzeit und Ort darin, kein
      Kind; zur Liste der Vorname, aber nicht, welcher Termin; wer
      heruntergenommen wird, bekommt nichts; gespeichert wird nur die Zahl
      der Konten. Die Fragen: Soll das Programm schreiben, wenn ein Termin
      ausfällt oder verlegt wird? Reicht die E-Mail, bis es den Bereich der
      Eltern auf dem Telefon gibt? Und eine Bitte: vor dem ersten Einsatz
      sich selbst eine E-Mail schicken — der Weg zum Versanddienst ist hier
      nicht ausprobiert
- [ ] **Sechs Dinge zur Teilnehmerliste, die ich gesetzt habe — und eine
      Frage** (`DEINE-LISTE.md`): jedes Kind des Hauses kann darauf, nicht
      nur die Gruppen des Termins; sie gilt für die ganze Serie; die ganze
      Liste sieht nur die Leitung; zurück auf „alle" löscht sie nach einer
      Warnung, ohne zweite Nachfrage; Eltern melden nicht selbst an; gelöscht
      mit dem Ende der Betreuung und mit dem Termin. Die Frage: Soll die
      Fachkraft, die eine AG leitet, deren ganze Liste sehen?
- [ ] **Zum Teil erledigt mit §399:** Die Nachfrage ist jetzt ein Dialog
      (`alertdialog`), Masken schließen mit Escape (a), Meldungen liegen über
      den Masken (d), die Kopfzeile einer langen Maske bleibt stehen. **Offen
      bleiben:** die Knöpfe am Ende einer langen Maske (b) und die
      Erfolgsmeldung, die neben einer Fehlermeldung stehen bleibt (c).
      Der ursprüngliche Eintrag: **Die Nachfrage vor dem Löschen ist für Vorleseprogramme kein Dialog**
      (§355) — das Bauteil hinter jeder Löschfrage im Programm („Termin
      löschen?", „Kind entfernen?" …) trägt weder `role="dialog"` noch
      `aria-modal`, anders als die Masken (§293). Aufgefallen, weil die
      Browser-Prüfung zu §353 es als Dialog suchte und nicht fand. Nicht
      geändert: Es sitzt unter jeder Löschfrage, und eine Änderung daran
      gehört mit allen Seiten geprüft — für den großen Durchgang nach der
      Kita-Edition. **Dazu, gesehen bei §354 und ebenfalls nicht geändert:**
      (a) Die Masken (`Modal`) schließen nicht mit der Taste Escape — nur
      über das Kreuz, „Abbrechen" oder einen Klick daneben. (b) In einer
      langen Maske stehen die Knöpfe unter dem sichtbaren Teil der Maske;
      man erreicht sie durch Rollen IN der Maske. **Das habe ich mit §354
      verschlechtert:** Der neue Haken macht die Maske „Neuer Termin" rund
      60 Punkte höher, und in einem Fenster von 900 Punkten Höhe stehen
      „Abbrechen" und „Termin anlegen" jetzt darunter (gesehen am Bild der
      Prüfung; ob sie vorher ganz zu sehen waren, habe ich nicht gemessen —
      dem Bild nach knapp). In kleineren Fenstern musste man schon vorher
      rollen. Richtig wäre eine Knopfleiste, die in jeder Maske stehen
      bleibt — das gehört an das gemeinsame Bauteil und damit in den
      Durchgang. **Dazu, gesehen bei §357 und ebenfalls nicht geändert:**
      (c) Eine Erfolgsmeldung („Heimweg gespeichert") bleibt ein paar
      Sekunden oben rechts stehen — auch dann noch, wenn das NÄCHSTE
      Speichern gerade abgewiesen wurde. Auf dem Bild der Prüfung stehen
      „gespeichert" und „Gespeichert ist nichts" zugleich da (die Prüfung
      speichert zweimal binnen Sekunden; ein Mensch selten). Richtig wäre:
      Eine Fehlermeldung desselben Abschnitts nimmt die Erfolgsmeldung weg.
      **Dazu, gesehen bei §360 und ebenfalls nicht geändert:** (d) Die
      Erfolgsmeldung oben rechts liegt HINTER einer offenen Maske und wird
      von ihr beschnitten: Nach „Übernehmen" in der Akte ist von „Erklärung
      übernommen — die Eltern sind benachrichtigt" nur der Rand neben dem
      Dialog zu lesen (Bild der Prüfung). Dass die Entscheidung angekommen
      ist, sieht man trotzdem — der Kasten verschwindet, die Erklärung steht
      im Verlauf. Richtig wäre: Meldungen liegen über den Masken
- [ ] **Sechs Dinge zum festen Heimweg, die ich gesetzt habe — und zwei
      Fragen** (`DEINE-LISTE.md`): ein Hinweis, kein Riegel; nur die Leitung
      trägt ein; es gilt, was dasteht (keine Geschichte, kein „gültig ab");
      „jetzt" beginnt mit der Uhrzeit, und es klingelt nichts; Geburtstage
      sieben und vierzehn Tage voraus, mit Alter und ohne Datum, der
      29. Februar am 1. März; gelöscht mit dem Ende der Betreuung. Die
      Fragen: Soll festgehalten werden, WIE ein Kind gegangen ist? Soll das
      Programm frühere Fassungen des Heimwegs behalten?
- [ ] **Stufe 9 bis 11** — entschieden am 11.12.2026: Sie werden jetzt
      gebaut. Stufe 9 läuft: das Gruppengerät mit PIN steht auf dem Server
      (§382), hat seine Seite (§383) und die Seite der Leitung mit der Karte
      für die eigene PIN (§385); die offene Gruppenliste fragt selbst nach
      ihrem Stand (§359); welcher Chip zu welchem Kind gehört, steht auf dem
      Server (§390), ein vorgehaltener Chip meldet dort an (§391), und die
      Seiten dazu gibt es — Akte und Tablet (§392, Eintrag oben). Offen
      daraus die Lesegeräte samt Miet-Hardware und der Kiosk. Dann Stufe 10
      (Essen-Planer) und Stufe 11 (Dokumentation, Vorfälle, SSO,
      Gerätebindung). Reihenfolge und Begründung: Konzept §10.4
- [ ] **Neun Schnittstellen-Prüfungen legen ein Elternkonto an, ohne vorher
      das tägliche Aufräumen abzuwarten** (§352) — `a6`, `aa`, `ab`, `ac`,
      `ad`, `ae`, `ag` (zwei davon warten, aber erst NACH dem Anlegen) und,
      beim Bau von §351 nachgesehen, auch `ak` und `al` (beide warten erst
      nach dem Anlegen; `am` wartet vorher). Im
      Gesamtlauf fällt es nicht auf: Dort ist an dem Tag schon aufgeräumt,
      bevor sie an der Reihe sind — auf GitHub seit jeher grün. ALLEIN gegen
      eine frische Datenbank könnte jede ihr Konto verlieren, wie es der
      Browser-Prüfung der Abstimmungen geschehen ist (§349, eigener
      Fehler 10). Das verletzt die Regel „jede Prüfung stellt ihren eigenen
      Ausgangszustand her". Für den großen Durchgang nach der Kita-Edition:
      an allen neun nachziehen, und einen Wächter dazu, der es für jede
      neue Prüfung festhält
- [x] ✅ **Erledigt mit §404** (gelöscht wird nur noch ein Standort, an dem nichts
      mehr hängt; betroffen waren nicht nur die Tabellen der Edition, sondern
      alle 59 mit einer Standort-Kennung) — **Wird ein Standort gelöscht, bleiben die Daten seiner Kinder liegen —
      und keine Seite zeigt sie mehr** (§350). `DELETE /api/locations/[id]`
      (nur der Betreiber) löscht das Haus, ohne nach Kindern, Terminen,
      Abstimmungen oder Themen der Einwilligungen (§366) zu fragen. Die Tabellen der Kita-Edition tragen das Haus
      als bloße Kennung: Ihre Zeilen bleiben stehen, gehören weiter dem
      Träger, laufen weiter in ihre Fristen und gehen mit dem Träger — aber
      jede Seite fragt nach den Häusern der Sitzung und zeigt sie nicht mehr,
      auch nicht für Auskunft oder Entfernen. Gefunden beim Gegenlesen der
      Abstimmungen („was geschieht mit einer Abstimmung, wenn ihr Haus
      verschwindet?"); betroffen ist die Edition seit Stufe 1. **Am Quelltext
      gelesen, nicht hergestellt.** Nicht behoben, weil es alle Tabellen der
      Edition betrifft; es gehört in den Durchgang nach der Kita.
      Naheliegend: Das Löschen eines Hauses ablehnen, solange Kinder daran
      hängen
- [ ] **Sechs Dinge zu den Abstimmungen, die ich gesetzt habe**
      (`DEINE-LISTE.md`): nur Ankreuzen, kein Freitext; eine Antwort je Kind;
      nur die Leitung sieht die Antworten; Eltern sehen keine Ergebnisse; 90
      Tage Aufbewahrung; keine Nachricht bei einer neuen Abstimmung
- [ ] **Schließzeiten lassen sich in keiner Maske eintragen** (§347). Die
      Schnittstelle gibt es (`/api/closure-periods`), und es rechnen damit:
      der Personalbedarf, das Gruppenbuch, der Verlauf in der Kinderakte und
      seit §346 die Terminliste. Aber keine Seite ruft sie auf — eine
      Schließzeit kann heute nur über die Schnittstelle selbst entstehen.
      Gefunden beim Bau der Terminliste, als ich für den Hinweis „Schließzeiten
      trägt man unter … ein" die Stelle suchte und keine fand. **Nicht einfach
      nachgebaut, weil daran eine Entscheidung hängt:** Die Schnittstelle bucht
      jede Schließzeit allen Beschäftigten des Hauses als genehmigten
      Pflichturlaub. Für die Sommerschließung kann das stimmen; für einen
      Teamtag oder einen Brückentag, an dem das Haus für Kinder zu ist und
      das Team arbeitet, stimmt es nicht. Frage in `DEINE-LISTE.md`
- [ ] **Fünf Dinge zu den Terminen, die ich gesetzt habe** (`DEINE-LISTE.md`):
      365 Tage Aufbewahrung; eine Serie läuft höchstens zwei Jahre; das Team
      liest Termine ohne Dienstbindung; nur die Leitung legt an; Eltern
      erfahren von einem neuen Termin nur, wenn sie nachsehen
- [ ] **Sechs Dinge zu den eigenen Feldern, die ich gesetzt habe**
      (`DEINE-LISTE.md`): höchstens fünfundzwanzig; nur die Träger-Ebene legt
      sie an; die Einträge gehen mit dem Ende der Betreuung; die Rückfrage
      hängt an einer Wortliste; als Grundlage gibt es nur „Einwilligung" und
      „Gesetz"; der Tag der Einwilligung ist ein Datum, kein Nachweis
- [ ] **Vier Dinge zur Kinderakte, die ich gesetzt habe** (`DEINE-LISTE.md`):
      fünfzehn Minuten Toleranz; „länger da" heißt länger als die vereinbarte
      DAUER (außerhalb der Uhrzeiten wird eigens ausgewiesen); neue
      Betreuungszeiten gelten ab heute oder rückwirkend, nicht für später; die
      Liste des Hauses gibt es nur auf dem Bildschirm
- [ ] **Vier Dinge zum Gruppenbuch, die ich gesetzt habe** (`DEINE-LISTE.md`):
      vierzehn Tage für die Fachkraft; „nichts über ein einzelnes Kind" mit
      Rückfrage beim Nachnamen; die Notizen bleiben so lange wie die
      Anwesenheiten; ein Zeichen je Tag auf dem Monatsblatt
- [ ] **Noch nicht in der Oberfläche:** Die Gruppenliste der Fachkraft
      geht nicht ohne Netz (Eltern-Meldungen schon, seit §313). Ein
      Gruppengerät anlegen und die eigene PIN festlegen geht seit §385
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
- [ ] **Ältere Seiten halten die Grundsätze aus §318 nicht ein — nicht
      durchgesehen** (§333). Die Zuschlagsübersicht zeigte nach einem
      schnellen Monatswechsel die Zeilen des falschen Monats und nach einem
      Fehler „keine Daten" (behoben im Nachzug zu §329). Sie ist älter als die
      Grundsätze — andere Seiten auch. Grob gezählt am 09.12.2026, mit einem
      Suchmuster und NICHT gelesen: 120 Seiten und Bausteine laden in einem
      Effekt, 17 davon haben irgendeine Marke gegen verspätete Antworten.
      Ohne Marke und mit Monats- oder Zeitraumwahl sind es rund zwei Dutzend
      Seiten, darunter die Abrechnungen eines Monats (`/admin/payroll`, mit
      Freigabe), die Zeiterfassung und die Auswertungen. Ob ein schneller
      Wechsel dort wirklich zwei Antworten erzeugt, weiß ich je Seite erst
      nach dem Lesen. Zuerst die Abrechnung: Dort wären die Zeilen des
      falschen Monats am teuersten
- [ ] **„Ohne Netz" ist in den Browser-Prüfungen der Kita-Edition nur zur
      Hälfte geprüft.** Im Browser gibt es zwei Fälle: Der eingebaute Dienst
      fängt die gescheiterte Anfrage ab und antwortet mit 503 und dem Kennwort
      `offline` — oder es gibt ihn nicht (erster Besuch, privates Fenster),
      und die Anfrage der Seite scheitert selbst. Sechs Browser-Prüfungen
      (Aktenfelder, Bedarf, Gruppenbuch, Kinderakte, Nachweise, Rückblick)
      stellen den ersten Fall her, keine den zweiten. Ob jede dieser Seiten
      den zweiten richtig beantwortet, ist damit ungeprüft. Gezählt, nicht
      gelesen: Zehn Bausteine der Kita setzen für diesen Fall den Satz „Keine
      Verbindung"; sechs weitere, die ebenfalls laden, benutzen ihn nicht
      (Gruppenliste, Kinderverwaltung, Einstellungen, Fristen, Leitung,
      Türschilder) — ob sie den Fall anders beantworten oder gar nicht, weiß
      ich erst nach dem Lesen. Aufgefallen am 09.12.2026 an zwei unentdeckten
      Gegenproben (Nachzug zu §329); die Vorlage für den zweiten Fall steht
      in `browser/zuschlagsuebersicht.mjs`, Abschnitt 8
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
