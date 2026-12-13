# Nachweise am laufenden System

Diese Prüfungen sprechen mit dem laufenden System über dieselben Schnittstellen
wie der Browser — echte Anmeldung, echte Datenbank, mehrere Mandanten.

**Sie sind keine Modultests.** Die stehen in `src/lib/__tests__/` und prüfen
Rechenwege. Hier wird geprüft, ob das Zusammenspiel stimmt: ob eine fremde
Leitung an fremde Daten kommt, ob ein freigegebener Monat wirklich gesperrt ist,
ob die SEPA-Datei den Betrag überweist, der auf dem Beleg steht.

## Warum es diesen Ordner gibt

Bis zum 10.09.2026 lagen über 280 dieser Prüfungen nur im Arbeitsverzeichnis
einer Sitzung. Der wurde einmal komplett gelöscht — und damit war der einzige
Beweis weg, dass die Lohnabrechnung stimmt. Für ein Programm, das Gehälter
rechnet und bei jedem Push automatisch ausgerollt wird, ist das untragbar.

## Ausführen

```bash
npm run dev          # in einem anderen Fenster
npm run pruefen      # alles
npm run pruefen -- d # nur die Lohn-Prüfungen
npm run pruefen -- d9 d10   # einzelne
npm run pruefen:alles       # Modultests und Nachweise zusammen
```

Voraussetzungen: Datenbank läuft, `npm run seed` ist gelaufen, `npm run dev`
läuft. Fehlt eine davon, sagt der Läufer das im Klartext, statt mit
unverständlichen Fehlern abzubrechen.

**Gegenproben** (§342): Ob eine Prüfung findet, was sie finden soll, zeigt
`python3 pruefungen/gegenproben/laeufer.py <runde>` — er baut je Gegenprobe
einen Fehler in den Quelltext, lässt die zugehörige Prüfung laufen und stellt
die Zeile zurück. Die Runden stehen in `pruefungen/gegenproben/` (bisher
`s342.py`: `ea`, `lh`, `d26`, `d27`, `d29`, `lvh`, `lhb` — `s351.py`:
`hw`, `am`, `hwb` — `s353.py`: `tn`, `an`, `tnb` — `s354.py`: `epm`,
`ao`, `epb` — `s356.py`: `erm`, `ap` — `s357.py`: `fm`, `fa`, `fp`,
`fb` — `s360.py`: `lm`, `la`, `lb` — `s361.py`: `elm`, `elb` —
`s366.py`: `ewm`, `aq` — `s367.py`: `esm`, `esb` — `s368.py`: `eem`,
`eeb` — `s369.py`: `egm`, `ar`, `egb` — `s371.py`: `eam`, `as`,
`eab`, `egh` — `s375.py`: `etm`, `etk`, `at` — `s378.py`: `evm`,
`aov` — `s379.py`: `emm`, `emb` — `s382.py`: `ggm`, `au` — `s383.py`:
`gsm`, `ggw`, `aul`, `ggb`, `ggz` — `s385.py`: `gvm`, `aug`, `glb`,
`glz` — `s359.py`: `lsm`, `lsa`, `lsb`, `lsz` — `s390.py`: `chm`, `ax` —
`s391.py`: `clm`, `ay` — `s392.py`: `cbm`, `cbb`, `cbz` —
`s394.py`: `vfm`, `az` — `s395.py`: `vzm`, `vzg`, `vza`, `vzu` — und
`s396.py`: `vsm`, `vsl`, `vsg`, `vsa`, `vsb`, `vsz` — `s397.py`: `vab` —
`s398.py`: `hba`, `hbu` — `s399.py`: `hm1` bis `hm8` — `s404.py`: `pua`,
`sla`, `mdb` — `s407.py`: `sza` — und `s412.py`: `ula`);
`laeufer.py muster`
prüft, ob jedes Muster noch genau eine Stelle trifft. Die Runden an der
Schnittstelle und im Browser brauchen den Entwicklungsserver (`npm run dev`)
— frisch gestartet zeigt er die ERSTE Seite, die ein Browser abruft,
gelegentlich so, dass sie nie loslegt (§383: vier von acht Versuchen; der
unveränderte Lauf vor jeder Runde fängt das ab) —,
weil der Quelltext sich während des Laufs ändert. Solange eine Runde läuft:
nichts an `src/` und an den Prüfungen ändern, und den Läufer nicht ein zweites
Mal aufrufen.

**Damit ALLE Prüfungen laufen, braucht es mehr als das** (§304). Hier stand
nur der Absatz oben — und genau so war auch der automatische Lauf auf GitHub
eingerichtet: Er lud einen der drei Testdaten-Sätze, startete keinen
Rechendienst, und zehn Prüfungen schlugen bei jedem Push fehl, monatelang.

```bash
npm run seed && npm run seed:kita && npm run seed:schaufenster   # alle drei
(cd solver-service && python main.py)                            # der Rechendienst, Port 8080
JOBBOERSE_BASIS_YOURFIRM=http://127.0.0.1:4599/kundenportal/api npm run dev
```

| Fehlt | Dann scheitern |
|---|---|
| `seed:kita` (Kita Regenbogen) | `aa`, `ab`, `ac`, `ad`, `ae`, `af`, `ag`, `ah`, `ai`, `aj`, `ak`, `al`, `f7`, `f8`, `f9` — schon an der Anmeldung |
| `seed:schaufenster` (Beispielbetrieb) | `v`, `y`, `z` |
| der Rechendienst | `af`, `f`, `f5`, `f10`, `p` (`f11` lässt dann die Planungs-Checks aus und sagt das) |
| `JOBBOERSE_BASIS_YOURFIRM` am Server | `z` |
| Node 22 | `w` — das Werkzeug für die App-Hülle verlangt es |
| `KITA_SCHLUESSEL` am Server, **nur im Produktionsmodus** (`npm start`) | `aa`, `ab`, `ac`, `ad`, `ae`, `af`, `ag`, `ah`, `ai`, `aj`, `ak`, `al`, `am`, `an`, `ao` — in der Entwicklung gibt es einen Ersatzschlüssel |
| `FUNDE_TOKEN` am Server UND im Prüflauf | niemand — aber `h2` und `h3` lassen dann 54 Checks aus. Sie sagen es; die Summe des Laufs ist trotzdem „alles bestanden" |

**Die Summe lesen, nicht nur die Farbe.** Ein Lauf, in dem Prüfungen Teile
auslassen, ist grün und trotzdem unvollständig. Vollständig sind es derzeit
5054 Checks in 100 Prüfungen — gegen eine frische Datenbank, so wie auf
GitHub. Auf einer Entwicklungsdatenbank, die schon länger lebt, kann es
einer mehr sein (`d21` hat einen Zweig, der an der Größe des Testbetriebs
hängt). Steht deutlich weniger da, fehlt eine Voraussetzung aus dieser
Tabelle.

So abgelesen am Lauf vom 08.12.2026, Prüfung für Prüfung — nicht geschätzt.
Der Ablauf auf GitHub (`.github/workflows/pruefen.yml`) stellt all das her.
Ändert sich hier eine Voraussetzung, gehört sie dort eingetragen — sonst ist
der Lauf wieder rot, und ein Lauf, der immer rot ist, sagt nichts.

Ein Nachweis braucht einen Schlüssel: `h2-fundelauf.mjs` prüft den Zugang des
stündlichen Laufs. Ohne `FUNDE_TOKEN` prüft er nur, dass ohne Schlüssel nichts
geht, und sagt, dass der Rest ausgelassen wurde. Vollständig läuft er so — mit
**demselben Wert, den auch das System kennt**:

```bash
FUNDE_TOKEN=<Wert aus der Umgebung des Systems> npm run pruefen
```

> **Der Schlüssel muss auch dem laufenden System bekannt sein, nicht nur dem
> Prüflauf.** Eine `.env` reicht dafür nicht immer — je nachdem, wie der Server
> gestartet wurde, sieht er sie nicht. Sicher ist:
>
> ```bash
> FUNDE_TOKEN=<derselbe Wert> npm run dev
> ```
>
> Woran man es merkt: `h2` und `h3` melden 401 („Kein gültiger Schlüssel"),
> obwohl der Wert in der `.env` steht. Das hat schon einmal eine halbe Stunde
> gekostet.

Gegen eine andere Adresse prüfen:

```bash
PRUEF_BASIS=https://beispiel.example npm run pruefen
```

> **Niemals gegen ein System mit echten Kundendaten laufen lassen.** Die
> Prüfungen legen an, ändern und löschen — sie sind für Testdaten gebaut.

## Was wo geprüft wird

| Datei | Bereich |
|---|---|
| `a-mitarbeiter.mjs` | Stammdaten, Rollen, Einladungen, Kollegensicht |
| `a6-elternzugang.mjs` | §297 Ein Eltern-Zugang gegen JEDE Schnittstelle und jede Methode: 403 überall, wo `requireRole` steht. Die Liste entsteht aus dem Dateibaum — eine neue Route wird beim nächsten Lauf mitgeprüft, und eine neue Route ohne Sperre braucht einen begründeten Eintrag. Seit §305: Der Zugang dieser Prüfung hat KEIN Kind, für ihn ist deshalb auch `/api/eltern` zu; was Eltern außerhalb ihres Bereichs erreichen dürfen, steht je Methode mit Grund in `FUER_ELTERN` (zwei Einträge), und die Prüfung verlangt, dass es wirklich offen ist |
| `a7-mandantentrennung.mjs` | §399 **Mandantentrennung über ALLE Schnittstellen** (25 Checks, rund 14.000 Anfragen, drei Minuten). Legt ein OPFER an (ein Unternehmen, zwei Häuser, und in 73 Tabellen eine Zeile — 25 von Hand, die übrigen aus dem Bauplan der Datenbank, mit einem Kennwort in jedem Text) und einen ANGREIFER (ein zweites Unternehmen). Liest aus dem Quelltext, welche Schnittstellen es gibt und welche Felder jede nimmt, und ruft jede mit jeder Methode auf — als fremde Geschäftsführung, fremde Leitung, fremde Fachkraft, als Leitung des NACHBARHAUSES und als Kollegin im selben Haus —, überall mit den Kennungen des Opfers. Ein Leseleck: ein Kennwort des Opfers in einer Antwort. Ein Schreibleck: Nach den Aufrufen sieht in der DATENBANK eine Zeile des Opfers anders aus, fehlt, oder es gibt eine neue, die auf es zeigt (verglichen wird unmittelbar vor und nach jedem Angreifer). Dazu gezielt, was das Abklopfen nicht sehen kann: wer welche Rolle einladen darf, welche Felder an Standort und Person nur OKUN setzt, die Texte zu den Stufen je Unternehmen, die Auswertungen je Haus. Was mit Absicht geht, steht mit Grund in der Liste `ERLAUBT` und in der Ausgabe; zwei Stellen der Lohnverwaltung stehen dort als bekannt und nicht behoben (§400, Lohn gesperrt). NICHT hier: Kita-Edition, Elternbereich, Gruppengerät (eigene Prüfungen), die Anmeldung selbst. **Was sie nicht beweist:** dass eine Schnittstelle dicht ist, die eine Anfrage schon an ihrer Form abweist — die Felder sind aus dem Quelltext geraten. Zum Nachsehen: `MT_NUR='^bereiche' node --env-file=.env pruefungen/a7-mandantentrennung.mjs`. Gegenproben: `s399.py`, Runden `hm1` bis `hm8` (`HM001`–`HM045`). |
| `a8-standort-loeschen.mjs` | §404 (§350) **Einen Standort löschen — nur, wenn nichts mehr an ihm hängt** (22 Checks). Ein eigenes Unternehmen mit fünf Standorten. An zweien legt die Prüfung in JEDER Tabelle, die einen Standort trägt, eine Zeile an — die Liste (59) kommt aus dem Bauplan der Datenbank, nicht aus der Prüfung; dazu fünf Zeilen, die per Verknüpfung an einer Einstellung hängen. Gezeigt wird: ohne Anmeldung 401, Geschäftsführung und Leitung 403; ein leerer Standort geht (mit Zeile im Protokoll des Betreibers); mit EINEM Kind oder EINER Beschäftigten 409, genannt mit Zahl, und nichts ist gelöscht — auch die Einstellung nicht, die sonst mitginge; mit einer Zeile in jeder Tabelle nennt die Absage GENAU die 41 Tabellen, die aufhalten sollen; ohne sie gehen GENAU die 18 mit, und in keiner Tabelle bleibt etwas zurück (auch nicht Nachrichten eines Chatraums oder Regeln eines Regelsatzes); der Nachbarstandort behält jede Zeile. Dazu zwei Checks, dass die Übersicht des Betreibers ZÄHLT (Plätze, Standorte, Beschäftigte je Standort) — in der Tabelle stehen dafür mit Absicht falsche Zähler. Die Zeilen tragen erfundene Werte und stehen Sekunden da; aufgeräumt wird auch nach einem Abbruch. **Prüft nicht**, ob die Einteilung „geht mit / hält auf" je Tabelle die richtige ist (eine Setzung, `src/lib/standort-loeschen.ts`), und nicht den Augenblick zwischen Zählen und Löschen |
| `a9-sitzungen.mjs` | §407 **Sitzungen lassen sich beenden — und das Konto folgt der Person** (23 Checks). Ein eigenes Unternehmen mit zwei Häusern und eigenen Konten; jedes meldet sich an, dann geschieht etwas über dieselben Schnittstellen wie in den Masken, und die ALTE Marke wird noch einmal vorgezeigt: Der Betreiber löscht das Konto (401, auch an `/api/auth/me`); ein neues Passwort (das andere Gerät ist draußen, dieses bekommt eine neue Marke und bleibt; das alte Passwort geht nicht mehr); ein zurückgesetztes Passwort (in einer Transaktion); die Geschäftsführung wechselt die Leitung (beide Marken enden — und neu angemeldet IST die bisherige Leitung Beschäftigte und die neue Leitung, bis §407 blieben beide Konten, wie sie waren; die offene Einladung einer Ernannten lautet auf Leitung; aus einem anderen Haus: 400); eine Person wechselt das Haus (ihr Konto steht danach im neuen); eine Geschäftsführung wird auf einen Bereich begrenzt; ein Konto wird an der Schnittstelle vorbei gelöscht (draußen nach dem nächsten Neuladen der Tabelle). **Gegenproben im selben Lauf:** Das Konto, an dem nichts geschah, bleibt die ganze Zeit drin — auch wenn seine Person mit unverändertem Standort gespeichert wird; ein neuer Name beendet nichts. **Prüft nicht** die ersten Augenblicke nach dem Start des Servers (jede Marke gilt, bis die Tabelle geladen ist) und mehrere Server nebeneinander (dazu `sitzungen.test.ts`) |
| `a90-unternehmen-loeschen.mjs` | §412 (§405, §411) **Ein Unternehmen endgültig löschen — mit allem; und Dateien mit ihrem Inhalt** (18 Checks). Zwei eigene Unternehmen, OPFER und NACHBAR. Für jedes legt die Prüfung in JEDER Tabelle des Bauplans, die zu einem Unternehmen gehören kann (118 — die Liste kommt aus dem Bauplan der Datenbank), eine Zeile an: was eine der vier Kennungen trägt (Unternehmen, Standort, Person, Konto), was per Verknüpfung daran hängt, und was über eine andere Kennung hängt (das Kind, die Bewerbung, die Adresse eines Kontos). Dann löscht der Betreiber das Opfer über die Schnittstelle der Maske. **Bleibt etwas?** Keine Zeile gehört ihm mehr, und kein Textfeld irgendeiner Tabelle zeigt mehr auf eine seiner Kennungen. **Fehlt etwas?** Beim Nachbarn steht jede Zeile Wort für Wort, und in jeder Tabelle fehlen GENAU so viele Zeilen, wie dem Opfer gehörten. **Kommt noch wer?** Seine Konten melden sich nicht mehr an, eine offene Sitzung gilt nicht mehr. **Die Dateien:** Zeilen weg, der Schlüssel des Objekts im Speicher vorgemerkt. Dazu: Die Geschäftsführung löscht ihr Unternehmen nicht (403); mit falschem Namen 400 und nichts gelöscht; ein Konto des Betreibers, das am Opfer hing, bleibt; im Protokoll des Betreibers steht die Löschung; ein zweites Mal 404. Am Ende wird auch der Nachbar so gelöscht. **Prüft nicht**, dass ein Objekt wirklich aus dem Speicher verschwindet (in keiner Prüfumgebung gibt es einen), und nicht, ob die Einteilung jeder Tabelle die richtige ist (`unternehmen-loeschen.test.ts` hält nur fest, dass keine uneingeteilt ist) |
| `aa-kita-edition.mjs` | §299–§302 Die Kita-Edition, Stufe 1: der Schalter je Kunde, 403 an JEDER Schnittstelle ohne Edition, die Dienstbindung der Fachkraft (kein Dienst, nicht eingestempelt, außerhalb der Dienstzeit, fremde Gruppe, Notausgang), fremder Träger, Kommen/Gehen mit Abholberechtigten, das Löschkonzept (Zahlen bleiben, Namen gehen), Auskunft, Zugriffsprotokoll und das Ende (abschalten, entfernen, Kunde löschen). Legt Fachkräfte, Dienste und Kinder selbst an und rechnet die Dienstzeiten relativ zur Uhr des Servers — läuft deshalb zu jeder Tageszeit. Braucht `npm run seed:kita` (die Kita Regenbogen). Die beiden Sperren gegen gleichzeitiges Buchen und Aufräumen prüft sie, indem sie die Sperre selbst hält. Seit §309 auch: Was nie bestätigt wurde, zählt nicht in die dauerhafte Zahl; Meldungen „nicht erschienen", Hausregeln und reine Eltern-Zugänge gehen beim Entfernen mit — das Konto einer Leitung, die zugleich Mutter ist, bleibt. Seit §311: Auch die Türschilder des Trägers gehen mit, die des anderen bleiben. Seit §328: ebenso, was die Stufen 5 und 6 hinterlassen — ein festgeschriebener Tag, eine Notiz im Gruppenbuch, eine frühere Betreuungszeit, ein eigenes Feld des Trägers und ein Eintrag darin; je eine Zeile bei beiden Trägern, die des einen geht, die des anderen bleibt (bis dahin hielt das nur ein Wächter über dem Quelltext fest) |
| `ab-kita-eltern.mjs` | §305–§309 Die Kita-Edition, Stufe 2 — der Zugang der Eltern. Die Einladung (nur für bestätigte Sorgeberechtigte; in der Datenbank steht ein Hash; abgelaufen, widerrufen, fremder Träger; ein bestehendes Konto wird nie überschrieben und nur verknüpft, wenn seine Inhaberin angemeldet ist). Das Tor (das eigene Kind und kein anderes — auch nicht das der Nachbarn in derselben Kita; „abholberechtigt" allein gibt keinen Zugang). Melden und Bestätigen („ist da" zählt erst nach der Bestätigung durch die Gruppe; solange eine Meldung offen ist, wird nicht durchgezählt). Abmelden. „Nicht erschienen" (je Haus eingestellt; nur wo heute jemand im Dienstplan steht; die Antwort der Eltern; die Nachricht an die Eltern nur, wenn das Haus sie einschaltet). Abholpersonen (Kennwort mit der Eintragung, gilt erst nach Bestätigung durch die Einrichtung, Zurücknehmen wirkt sofort; Fehlversuche zählen mit denen im Profil zusammen). Was geschieht, wenn ein Zugang seine Grundlage verliert (das Konto geht, im Protokoll bleibt die Handlung ohne die Adresse). Was Eltern voneinander NICHT sehen (die Telefonnummer des anderen Elternteils). Legt ein zweites Haus eigens an und stellt dessen Regel so, dass sie zu jeder Tageszeit greift. **Gegenprobe am 08.12.2026: 34 eingebaute Fehler, alle gefunden** — plus 8 in `aa`. Braucht `npm run seed:kita` |
| `ac-kita-tuer.mjs` | §310–§313 Die Kita-Edition, Stufe 3 — die Tür. Die Türschilder (nur die Leitung, nur für ihr Haus; die Kennung steht in keiner Antwort und in keinem Protokoll; abschalten, umbenennen, erneuern — die alte Adresse öffnet dann nichts mehr und sieht aus wie eine, die es nie gab; der QR-Code enthält genau die Adresse). Die Adresse lesen (ohne Anmeldung nichts; nur die eigenen Kinder, die an DIESE Tür gehören; LESEN meldet nichts — fünfzehnmal gelesen, kein Aufenthalt). Am Schild melden (eine Meldung wie jede andere: unbestätigt; nicht am Schild der Nachbargruppe, des anderen Hauses, des anderen Trägers). Die Bedenkzeit (in den ersten zehn Minuten nach dem Kommen heißt ein Tipp nicht „wird abgeholt"). „Wird abgeholt" als Meldung der Eltern (das Kind bleibt DA, bis die Gruppe bestätigt; Durchzählen ist so lange zu; „Noch da" und „Abgeholt"; bestätigt wird mit der Uhrzeit der Meldung; wurde dem Meldenden inzwischen die Berechtigung entzogen, geht „Abgeholt" nicht durch). Die Uhrzeit des Tippens (nachgereicht gilt sie; aus der Zukunft gilt jetzt; von gestern wird abgewiesen, nicht umgedeutet; eine Abholung vor dem Kommen gibt es nicht). Auskunft, Protokoll und der Schalter. Wartet in der Viertelstunde um Mitternacht, statt etwas auszulassen. **Gegenprobe am 08.12.2026: 40 eingebaute Fehler, alle gefunden.** Braucht `npm run seed:kita` |
| `ad-kita-nachweise.mjs` | §315–§318 Die Kita-Edition, Stufe 4 — die Nachweise. In einem EIGENEN Haus mit eigenen Gruppen und von Hand vorgerechneten Zahlen (im Kopf der Prüfung steht bei jedem Aufenthalt, was er beiträgt): „belegt" folgt dem Betreuungsvertrag — erster und letzter Tag, Gruppenwechsel, das Kind ohne Gruppe; „anwesend" zählt nur Bestätigtes und jedes Kind je Tag einmal; ein Aufenthalt ohne Gehzeit zählt ohne Stunden und wird ausgewiesen; gemittelt wird über Öffnungstage. Tage hinter der Aufbewahrungsfrist: nur noch die Zahl, „belegt" ist dann unbekannt (leer, nicht 0). Die Datei (CSV): dieselben Zahlen tageweise, ohne ein Kind; ein Gruppenname, der wie eine Formel beginnt, kommt als Text an. Die Jahresmeldung nach §47 Abs. 1 SGB VIII: Verträge am Stichtag, nicht Anwesende; der Server zählt selbst (eine mitgeschickte Zahl kommt nirgends an); je Haus und Stichtag genau eine, auch bei zwei gleichzeitigen Versuchen; was festgehalten ist, bleibt — auch wenn danach ein Kind nachgetragen oder eine Gruppe umbenannt wird. Wer mit einer ANDEREN Zahl festhalten will, als der Server inzwischen zählt, hält nichts fest (409 mit der neuen Zahl) — mit derselben schon. Die Jahre zur Auswahl gehören zum Haus, und das gezeigte ist immer darunter. Niemand sieht die Zahlen eines Hauses, das nicht seines ist. Rechnet im VERGANGENEN Jahr und läuft deshalb an jedem Tag gleich. Braucht `npm run seed:kita` |
| `ae-kita-bedarf.mjs` | §320–§322 Die Kita-Edition, Stufe 5 — Besetzungsregel und Personalbedarf. In einem EIGENEN Haus mit eigenen Gruppen, Kindern, Schichten und Kräften, mit von Hand vorgerechneten Zahlen für jede Gruppe und jeden Tag einer Woche: Der Bedarf folgt dem, was VEREINBART ist — Vertrag (erster und letzter Tag), Gruppe (auch am Tag des Wechsels), Betreuungszeit je Wochentag, Abmeldung — und dem Alter des Kindes an diesem Tag. Ein Kind ohne Betreuungszeit zählt montags bis freitags den ganzen Tag, eines ohne Geburtsdatum nach der strengsten Stufe, eines ohne Gruppe in keinem Bedarf (und wird gezählt). Der Tag in Abschnitten gleicher Belegung. „Eingeteilt" kommt aus dem Dienstplan: die Gruppe am Eintrag vor der Stammgruppe, die Zeit am Eintrag vor der Schicht, zwei Einträge eines Menschen sind einer, ein abgesagter zählt nicht, ein anderes Haus auch nicht, und wer im genehmigten Urlaub oder krank gemeldet ist, zählt nicht, auch wenn sein Dienst im Plan steht (ein nur beantragter Urlaub ändert nichts) — und wo am Tag genug Menschen stehen, aber zur falschen Zeit, steht die Lücke mit Uhrzeit da. Die Regel stellt nur die Träger-Ebene, nur als Tabelle, aus der sich rechnen lässt; ohne Regel gibt es KEINEN Bedarf (auch keinen von 0). Feiertag, Schließzeit des Hauses (nicht die eines anderen), Gruppe unterwegs, „mindestens". Rechnet in der ersten Woche nach dieser ohne Feiertag (eigene Feiertagsrechnung) und läuft deshalb an jedem Tag gleich. Braucht `npm run seed:kita` |
| `af-kita-dienstplan.mjs` | §323 Der Dienstplan rechnet mit der Belegung — die ganze Kette mit dem echten Rechendienst, in der Kita Regenbogen: eigene Kinder und Abmeldungen → Bedarf je Gruppe und Tag → Regelmodell (`bedarfJeTag`, aus dem gespeicherten Lauf gelesen und Zahl für Zahl verglichen) → Regelpaket → Plan und Bericht. Neun Kinder brauchen drei, am Tag mit fünf Abmeldungen eine; sind alle abgemeldet, braucht die Gruppe niemanden (0 ist nicht „nichts gerechnet"). Gruppen ohne Kinder behalten, was das Paket verlangt. Gegenproben: derselbe Lauf OHNE Regel und derselbe OHNE Edition — dann kommt nichts an. Am Plan wird nur geprüft, was nicht von der Laune des Lösers abhängt: Er stellt drei hin, oder er meldet mit der Zahl, dass er es nicht kann. Braucht den Rechendienst und `npm run seed:kita` |
| `ag-kita-rueckblick.mjs` | §324/§325 Die Kita-Edition, Stufe 5 — die Besetzung im Rückblick, und dass ihre Zahlen bleiben. In EIGENEN Häusern mit von Hand vorgerechneten Tagen (im Kopf steht bei jedem, wer da war und was das ergibt): Gerechnet wird aus dem, was WAR — bestätigte Aufenthalte (wer mittags geht und wiederkommt, ist ein Kind; Unbestätigtes zählt nicht; ohne Gehzeit zählt ein Kind bis zum SPÄTESTEN Gehen des Tages) gegen die Stempeluhr (nicht den Dienstplan): die Gruppe aus dem ERSTEN Dienst des Tages, sonst die Stammgruppe; ein abgesagter Dienst und ein anderes Haus zählen nicht; ohne Ausstempeln zählt jemand bis zum geplanten Ende (die Zeit am Eintrag vor der der Schicht), ohne Plan gar nicht. Drei Antworten: eingehalten, nicht (mit Uhrzeit) — und KEIN Urteil für einen Tag, an dem im Haus niemand gestempelt hat oder für kein Kind eine Gehzeit eingetragen ist. Was sich nicht rechnen lässt, steht als Zahl dabei. Bis gestern, nie heute. **Und §325:** Der vergangene Monat wird gerechnet und folgt den Daten; der davor steht FEST — danach eine Zeitbuchung gelöscht, eine nachgetragen, ein Aufenthalt entfernt, ein Tag angelegt, die Regel geändert: Die Antwort ist Zeichen für Zeichen dieselbe (bei geänderter Regel steht dabei, dass eine andere gilt). Wer gesperrt ist, zählt nicht mehr; deshalb schreibt der WIRKLICHE Löschlauf (ein Mensch scheidet aus, `POST /api/dsgvo/loeschung`) seine Tage vorher fest — genau seine, nicht die dazwischen, und nichts hinter der Grenze. Der tägliche Lauf schreibt fest, BEVOR er ausdünnt: Ein sieben Jahre alter Tag bleibt im Rückblick, obwohl es seinen Aufenthalt nicht mehr gibt. Eine aufgelöste Gruppe behält ihre festgeschriebenen Tage unter ihrem Namen; ohne Regel wird nichts gerechnet, aber gezeigt, was feststeht. Festgeschrieben ist auch das PROFIL des Tages (je Abschnitt das Alter der Kinder in Jahren und die Zahl der Kräfte) — die Prüfung rechnet daraus mit eigener Rechnung nach: mit der Regel von damals kommt heraus, was dasteht, mit einer anderen etwas anderes. In keiner Antwort und in keiner festgeschriebenen Zeile steht ein Mensch. Rechnet im vergangenen Monat und in dem davor und läuft deshalb an jedem Tag gleich. Braucht `npm run seed:kita` |
| `ah-kita-gruppenbuch.mjs` | §326 Die Kita-Edition, Stufe 6 — das Gruppenbuch. In EIGENEN Häusern, an den fünf jüngsten Werktagen vor heute (welche das sind, fragt die Prüfung beim Server ab, bevor sie etwas anlegt) und mit einer eigenen Rechnung, was für jedes Kind an jedem Tag dastehen muss: Je Kind EIN Stand — anwesend (auch zweimal am Tag), anwesend ohne Gehzeit, nur von den Eltern gemeldet, abgemeldet, nicht da. „Nicht da" nur an einem Betreuungstag: nicht am Wochenende, nicht an Neujahr, nicht in einer Schließzeit des Hauses (im zweiten Haus schon), nicht an einem Wochentag ohne vereinbarte Zeit, nicht vor Beginn der Betreuung; eine verdrehte Betreuungszeit zählt nicht. Wer an dem Tag in einer ANDEREN Gruppe gebucht war, fehlt hier nicht und steht dort im Buch; wer die Gruppe gewechselt hat, steht bis zum letzten Tag in der alten. Heute heißt es „noch nicht da", und die Zahl der Anwesenden ist die der Tagesliste. **Kein Hinweis, kein Kontakt, keine Nummer, kein Grund einer Abmeldung** in irgendeiner Antwort (die Akte zeigt sie — sie sind also da). **Wer was darf:** die Leitung ihr Haus (nicht das zweite des Trägers), zurück bis zum Stichtag des Löschkonzepts — davor 409 mit Grund, und mit sieben statt fünf Jahren Frist zwei Jahre weiter; die Fachkraft die Gruppe ihres Dienstes, eingestempelt, vierzehn Tage (der fünfzehnte: 403), OHNE Notausgang, ohne Monatsblatt, und der Satz dazu spricht vom Gruppenbuch, nicht von der Gruppenliste. **Notizen:** verschlüsselt gespeichert; die Gruppe für heute, die Leitung im laufenden und im vergangenen Monat (der Letzte des Monats davor: 409); drei bis tausend Zeichen; der Nachname eines Kindes DIESER Gruppe im Text wird nachgefragt (auch klein geschrieben, auch „Yıldız"), „trotzdem" speichert; ein Wort, das den Namen nur enthält, und der Name aus der Nachbargruppe lösen nichts aus. Zurückziehen: die eigene zehn Minuten lang (nach elf nicht, nach neun schon), nur im Dienst und in der Gruppe des Dienstes; die Leitung mit Grund, ohne ihn nicht — im Protokoll stehen Grund, Gruppe und Tag, der Text nicht; der Text ist danach WIRKLICH weg, die Zeile bleibt. **Berichtigen ohne Frist:** Ein fünf Jahre alter Aufenthalt bekommt seine Gehzeit; das Buch sagt, wenn die Besetzung des Tages schon feststeht. Eine nie bestätigte Meldung der Eltern: Wer nur die Uhrzeit berichtigt, bestätigt NICHTS; bestätigt wird ausdrücklich, mit Gehzeit und Grund, einmal — oder die Meldung wird entfernt. **Nachtragen:** nur die Leitung, nur für einen vergangenen Tag, mit Gehzeit und Grund, ohne Überschneidung (genau in die Lücke passt einer), in der Gruppe DES TAGES (liegt sie in einem anderen Haus: nur die Träger-Ebene); Quelle „nachtrag", auch in der Auskunft an die Eltern; zwei gleiche Nachträge im selben Augenblick ergeben einen. **Das Monatsblatt:** JEDE Zelle ist, was die eigene Rechnung der Prüfung ergibt, die Summen je Kind und je Tag auch; es ist derselbe Stand, den der Tag zeigt. Der tägliche Lauf löscht die Notiz vom Stichtag und lässt die vom Tag danach. Ein gelöschtes Konto heißt „nicht mehr im Haus". Braucht `npm run seed:kita` |
| `ai-kita-kinderakte.mjs` | §327 Die Kita-Edition, Stufe 6 — die Kinderakte, zweiter Teil. In EIGENEN Häusern, im VERGANGENEN Monat (er ist abgeschlossen; welche seiner Tage zu sind, fragt die Prüfung beim Server ab, bevor sie etwas anlegt — und legt selbst eine Schließzeit an, damit „an einem geschlossenen Tag fehlt niemand" nicht am Kalender hängt). **Die Betreuungszeit hat eine Geschichte:** Wer die Woche ändert, sagt, ab wann — die alte Fassung liegt danach in der Akte („galt bis zum Tag davor", mit genau den alten Zeiten, dem Träger und dem Konto); ohne Datum gilt die Änderung ab heute, das ERSTE Eintragen seit Beginn der Betreuung (auch für ein Kind, dessen Betreuung erst beginnt), das erste Eintragen MIT Datum legt eine leere Fassung ab. Dieselben Zeiten noch einmal: nichts. Abgewiesen wird ein Tag in der Zukunft, ein Tag vor der letzten Änderung, ein Datum, das keines ist — und dann ist NICHTS aus der Anfrage geschrieben, auch der Hinweis und der Vorname nicht. Eine zweite Änderung zum selben Tag ersetzt, statt abzulegen; zwei Änderungen im selben Augenblick ergeben EINE Fassung. **Der Verlauf eines Kindes:** für jeden Tag des Monats der Stand, den eine eigene Regel der Prüfung ergibt; derselbe Aufenthalt ist vor der Änderung im Rahmen und danach drei Stunden zu lang, ein Freitag davor ein versäumter Tag und danach keiner; Minuten da, mehr und außerhalb zählt die Prüfung Minute für Minute nach; die Summe des Monats aus der eigenen Rechnung; die Gruppe des Tages über einen Gruppenwechsel hinweg; ohne Gruppe heißt nicht „nicht da"; eine Fassung, die bis zum ERSTEN des Monats galt, gilt für den Ersten. **Kein Hinweis, kein Kontakt, kein Grund einer Abmeldung** in der Antwort. **Akte und Gruppenbuch sagen dasselbe:** jede Zelle des Monatsblatts beider Gruppen ist der Stand aus der Akte; vierzehn Tage am Stück abgemeldet sind so viele Tage, wie das Haus offen war — in der Akte und auf dem Blatt. **Der Abgleich des Hauses:** nur wer über der Toleranz lag (fünfzehn Minuten nicht, sechzehn schon), die meisten Minuten zuerst, bei gleich vielen nach dem Namen; die Zahlen einer Zeile sind die der Akte; Kinder ohne Zeiten und Tage ohne Gehzeit werden genannt; kein Kind aus dem anderen Haus; ohne die abgelegte Fassung käme mehr heraus (Gegenprobe). **Wer was darf:** nur die Leitung für ihr Haus, die Träger-Ebene für jedes — keine Fachkraft, keine Eltern, kein fremder Träger; jeder Abruf im Zugriffsprotokoll, ein abgewiesener nicht. Zurück bis zum Stichtag, davor 409. **Was geht:** Der tägliche Lauf löscht die Fassung, die nur bis zum Stichtag galt (genau eine), und die eines Kindes, das geht — und nur die. **Die Auskunft in Worten:** für ein Kind mit Zeilen in allen sechs Abschnitten liefert sie GENAU die festgehaltenen Felder; kein Name sieht aus wie ein Feld der Datenbank, kein Wert ist ein Kennwort, Zeitpunkte stehen in der Uhr des Betriebs (mit einem anderen Werkzeug nachgerechnet). Endzustand: Edition aus, nichts dieser Prüfung da |
| `aj-kita-aktenfelder.mjs` | §328 Die Kita-Edition, Stufe 6 — die freien Felder des Trägers in der Kinderakte. In EIGENEN Häusern, mit eigenen Kindern und Konten; die Felder der Prüfung tragen „(aj)" im Namen. **Wer Felder anlegt:** nur die uneingeschränkte Träger-Ebene — nicht die Leitung eines Hauses, keine Bereichsleitung (403, `NUR_TRAEGER`), keine Fachkraft, keine Eltern; ein fremder Träger sieht keines. **Was das Programm dazu verlangt:** Name (je Träger einmal, gleich wie geschrieben), Art, wer es sieht; ein Auswahlfeld zwei bis zwölf verschiedene Möglichkeiten; höchstens fünfundzwanzig Felder. **Die Rückfrage:** Klingt ein Feld nach Gesundheit, Religion oder Herkunft — auch mit dem Wort hinten („Lebensmittelallergien") oder groß geschrieben — und ist es nicht als besondere Angabe angelegt, kommt 409 mit dem Grund; mit „trotzdem" wird es so angelegt, und im Protokoll steht, dass die Frage übergangen wurde (bei einem Feld, das ALS besonders angelegt ist, steht es nicht). „Krankenkasse" fragt nicht. Eine besondere Angabe braucht die Einwilligung oder ein Gesetz mit Vorschrift — „berechtigtes Interesse" gibt es nicht. **Ausfüllen:** die Leitung für ihr Haus, die Träger-Ebene für jedes; verschlüsselt (in der Datenbank steht weder „AOK" noch „Bus"); im Protokoll, WELCHE Felder — kein Wert; dasselbe noch einmal gespeichert ändert nichts, nur der Tag der Einwilligung berichtigt schon. Eine besondere Angabe ohne den Tag der Einwilligung: 400 mit dem Feld — und NICHTS aus der Anfrage ist gespeichert. Ein Feld eines fremden Trägers gibt es für die Akte nicht. Nach dem Ende der Betreuung 409, am letzten Tag geht es noch. **Was die Gruppe sieht:** im Dienst, beim Kind, mit den Kontakten — nur freigegebene Felder mit Eintrag, nur Name und Eintrag (ein Datum als Tag), weder Grundlage noch Tag der Einwilligung; in der Gruppenliste kein einziger Eintrag, nur DASS es welche gibt. **Ändern und Streichen:** Was nicht mitkommt, bleibt; die Art, „besonders" und die Grundlage stehen fest, sobald etwas eingetragen ist (409 mit der Zahl), ebenso eine eingetragene Möglichkeit — eine, die nur in einem ANDEREN Feld eingetragen ist, nicht; wer „besonders" abwählt oder den Namen ändert, wird wieder gefragt, wer nur die Sichtbarkeit ändert, nicht; im Protokoll steht, was geändert wurde und für wie viele Einträge eine neue Sichtbarkeit gilt. Streichen mit Einträgen nur mit dem ausdrücklichen „wahr". **Zwei im selben Augenblick:** Anlegen, Ändern, Streichen und Eintragen WARTEN, solange ein anderer an den Feldern dieses Trägers arbeitet (die Prüfung hält die Sperre selbst; Lesen wartet nicht, ein anderer Träger auch nicht) — und sehen danach neu hin: Wird ein Feld gestrichen, während ein Eintrag dazu wartet, wird er abgewiesen und es bleibt keiner ohne Feld liegen; entsteht der erste Eintrag, während die Änderung der Art oder das Streichen wartet, bleibt die Art und es wird nachgefragt; derselbe Name im selben Augenblick gibt einen Satz statt eines Fehlers; wird ein Kind entfernt oder endet seine Betreuung, während ein Eintrag wartet, entsteht keiner. **Was geht:** die Einträge mit dem Ende der Betreuung (der tägliche Lauf, genau diese) und mit einem irrtümlich angelegten Kind. **Die Auskunft:** die Angaben unter dem Namen des Feldes, mit Grundlage und Tag der Einwilligung, in Worten. Endzustand: nichts davon da. Braucht `npm run seed:kita` |
| `ak-kita-termine.mjs` | §346 Die Kita-Edition, Stufe 7 (erster Teil) — die Termine der Einrichtung. In EIGENEN Häusern, mit eigenen Gruppen, Kindern und Konten (eine Leitung je Haus, eine Fachkraft OHNE Dienst, vier Elternkonten — eines ohne Kind, eines mit einem Kind in JEDEM Haus). **Wer schreibt:** die Leitung für ihr Haus; die Fachkraft und Eltern bekommen 403, die Leitung des Nachbarhauses und der fremde Träger 404 (ein fremdes Haus sieht aus wie eines, das es nicht gibt) — beim Anlegen, Ändern, Ausfallen-Lassen und Löschen. **Was angenommen wird:** 22 Ablehnungen mit je einer Regel (Titel, Tag, mehrere Tage, Uhrzeiten, Art, Serie, Gruppen eines anderen Hauses, älter als ein Jahr), danach steht nichts in der Datenbank; dazu die Grenze jeder Regel als Gegenprobe (120 Zeichen, 42 Tage, zwei Jahre, 365 Tage zurück). **Wer was sieht:** Verglichen werden MENGEN von Kennungen, nicht „mindestens einer". Leitung und Fachkraft GENAU die Termine ihres Hauses samt „nur Team" und Schließzeit — die Fachkraft ohne Dienst und ohne Eintrag im Zugriffsprotokoll; Eltern GENAU, was ihre Kinder betrifft: die Gruppe AM TAG des Termins (ein Kind wechselt am Tag +21), nichts nach dem Ende der Betreuung, jedes Kind nur an den Terminen SEINES Hauses; die Antwort an die Eltern trägt genau vierzehn Felder — keine Gruppe, kein Haus —, und Haus, Gruppe oder Kind in der Anfrage ändern sie nicht. Eine aufgelöste Gruppe macht aus ihrem Termin keinen für das ganze Haus. Edition aus: 403. **Serien:** die Tage jeder Woche und jeder zweiten Woche; am 31. jeden Monats der Monatsletzte — und danach wieder der 31.; ein Tag fällt aus (bleibt stehen, auch bei den Eltern) und findet wieder statt; nur ein Tag der Serie kann ausfallen; rückt die Serie, geht ein Ausfall mit, der auf keinen ihrer Tage mehr fällt. **Kein Kind im Text:** der Nachname eines Kindes des Hauses in Titel, Ort oder Beschreibung ergibt 409, mit „trotzdem" 201; „Kleine Feier" und der Nachname aus dem anderen Haus fragen nicht. **Die Frist:** Der tägliche Lauf löscht den Termin von vor 366 Tagen und meldet genau einen; der von 365 bleibt, eine Serie zählt nach ihrem letzten Tag, der ebenso alte Termin eines ANDEREN Kunden bleibt. Endzustand: Edition aus, nichts davon da |
| `al-kita-abstimmungen.mjs` | §348 Die Kita-Edition, Stufe 7 (zweiter Teil) — die Abstimmungen, der Serverteil. In EIGENEN Häusern, mit eigenen Gruppen, Kindern und Konten (eine Leitung je Haus, eine Fachkraft, fünf Elternkonten — eines ohne Kind, eines mit einem Kind in JEDEM Haus, zwei für dasselbe Kind). **Wer fragt:** die Leitung für ihr Haus; Fachkraft und Eltern bekommen 403, die Leitung des Nachbarhauses und der fremde Träger 404, ohne Anmeldung 401 — beim Lesen, Anlegen, Öffnen der Antworten, Ändern, Eintragen und Löschen. Die Fachkraft sieht auch die Liste nicht (anders als bei den Terminen). **Was angenommen wird:** 15 Eingaben mit je EINEM Fehler (400 mit einem Satz, nichts gespeichert), die Grenzen als Gegenprobe (heute, 365 Tage, 120 Zeichen, zehn Fragen). Gespeicherte Fragen und Antworten werden verglichen, ohne dass die Reihenfolge der Felder zählt — die Datenbank gibt sie in ihrer eigenen zurück. **Wen sie betrifft:** verglichen werden MENGEN von Kennungen. Eltern sehen GENAU die Abstimmungen, die ein eigenes Kind betreffen (Haus, Gruppe, Betreuung), jedes Kind nur an denen SEINES Hauses; die Antwort an sie trägt genau sieben Felder und je Kind fünf — keine Gruppe, kein Haus, keine Zahl —, und Haus, Gruppe oder Kind in der Anfrage ändern sie nicht. **Eltern antworten:** eine Antwort je Kind; die zweite sorgeberechtigte Person sieht sie („von einer anderen Person", ohne Namen) und kann sie ersetzen; neun Versuche, für jemand anderen oder am falschen Ort zu antworten (404, 403, 401), neun Antworten, die keine sind (400); was zu einer nicht gestellten Folgefrage mitkommt, fällt weg; nach dem letzten Tag 409. Zehn Antworten im selben Augenblick ergeben EINE Zeile — und die Prüfung hält die Sperre selbst und misst, dass Antwort, Eintrag der Leitung und Ändern auf sie WARTEN. **Die Leitung:** je betroffenem Kind eine Zeile mit Gruppe und Antwort; die Auszählung (eine Folgefrage zählt nur, wem sie gestellt war); GENAU ein Eintrag im Zugriffsprotokoll je Öffnen, keiner für die Liste; sie trägt ein — auch nach dem letzten Tag — und nimmt zurück; im Änderungsprotokoll steht, dass und für welches Kind, nicht was. **Der Stichtag:** Ein Kind wechselt die Gruppe, bei einem endet die Betreuung — die laufende Abstimmung betrifft es nicht mehr, die beendete weiter. Seine frühere Antwort bleibt bei der Leitung stehen, zählt weder in der Auszählung noch in der Liste, und lässt sich von der Leitung zurücknehmen (von den Eltern und vom Nachbarhaus nicht; wo nichts dasteht, bleibt es bei 400). **Ändern:** ohne Antworten alles außer dem Haus; mit Antworten nur Titel, Beschreibung und letzter Tag (409 mit „hat_antworten" für Fragen und Gruppen); eine beendete lässt sich berichtigen und wieder öffnen; eine aufgelöste Gruppe macht aus ihrer Abstimmung keine für das ganze Haus; Löschen nimmt die Antworten mit. **Kein Kind im Text:** der Nachname eines Kindes des Hauses in Titel, Beschreibung, Frage oder Möglichkeit ergibt 409, mit „trotzdem" 201. Edition aus: 403 an sechs Stellen. **Auskunft und Entfernen:** die Antworten in Worten in der Auskunft über das Kind; sie gehen mit ihm — restlos entfernt und im täglichen Lauf am Ende seiner Aufbewahrung. **Die Frist:** Der tägliche Lauf löscht die Abstimmung von vor 91 Tagen mit ihren Antworten und meldet genau das; die von 90 Tagen bleibt, die ebenso alte eines ANDEREN Kunden bleibt. Endzustand: Edition aus, nichts davon da |
| `am-kita-heimweg.mjs` | §351 Die Kita-Edition, Stufe 7 (vierter Teil) — der feste Heimweg und die Geburtstage, der Serverteil (57 Checks; neun davon aus §357). In EIGENEN Häusern (zwei), mit eigenen Gruppen, zwölf Kindern und Konten (eine Leitung je Haus, eine Fachkraft, zwei Elternkonten — angelegt NACH dem täglichen Aufräumen). **Wer einträgt:** die Leitung für ihr Haus und der Träger; Fachkraft und Eltern bekommen 403, die Leitung des Nachbarhauses und der fremde Träger 404, ohne Anmeldung 401. **Was angenommen wird:** eine Woche auf einmal — abgelehnt mit dem Tag im Satz, was keine Woche ist (ein Wochentag, den es nicht gibt, ein doppelter Tag, eine Uhrzeit, die keine ist, eine unbekannte Art, 121 Zeichen Hinweis); als Gegenprobe gehen genau 120 Zeichen. **Die ganze Woche:** Ein Tag, der nicht mitkommt, gilt nicht mehr; was sich nicht geändert hat, bleibt DIESELBE Zeile (Tag der Eintragung, Name); dieselbe Woche noch einmal ändert nichts und steht nicht im Protokoll; im Protokoll stehen die Tage, nicht die Werte; der Hinweis liegt verschlüsselt. **Sechs Speichervorgänge im selben Augenblick** mit zwei verschiedenen Wochen: kein 500, und am Ende steht EINE der beiden Wochen ganz da. **Die Liste der Gruppe** nennt nur den Eintrag von HEUTE (als Menge geprüft: genau diese Kinder) und `mitHeimweg` erst, wenn der Träger einen führt; Geburtstage sieben Tage voraus (der achte nicht, die andere Gruppe nicht) — und in der ganzen Antwort kein Geburtsdatum. **Kein Riegel:** Ein Kind ohne Eintrag lässt sich als allein gegangen buchen wie eines mit. **Die Übersicht der Leitung:** vierzehn Tage (der fünfzehnte nicht), in der Reihenfolge der Tage, je Haus; die Kinder ohne Gruppe mit GENAU vier Feldern — seit die Übersicht das Geburtsdatum mitliest, gäbe ein durchgereichter Datensatz es heraus (beim Gegenlesen bemerkt, bevor etwas eingecheckt war); die Fachkraft bekommt die Übersicht nicht. **Akte, Eltern, Auskunft:** die Woche in der Akte; Eltern sehen GENAU ihr Kind; die Auskunft hat einen Abschnitt „Der feste Heimweg" mit GENAU fünf Feldern, in Worten. **Löschen:** nach dem Ende der Betreuung 409; der tägliche Lauf löscht den Heimweg eines beendeten Kindes und meldet genau diesen einen, die der betreuten Kinder bleiben; mit einem irrtümlich angelegten Kind geht er mit; die leere Woche nimmt alles zurück. **Edition aus:** alles 403, nichts verändert. **Beim Start** räumt die Prüfung Heimweg-Zeilen OHNE Kind weg und sagt es — nur dort, nicht am Ende: Sie blieben sonst nach einem roten Lauf liegen und machten jeden weiteren an der Ausgangslage rot (so geschehen in der Runde der Gegenproben). **Was sie nicht prüft:** dass sich ohne die Sperre tatsächlich eine halbe Woche herstellen ließe (dass sie genommen wird, hält ein Wächter am Quelltext fest); das Entfernen eines ganzen Trägers. **§357 — gespeichert wird von dem Stand aus, den man gesehen hat:** Die Akte nennt die Fassung des Heimwegs (sechzehn Zeichen); ohne sie oder mit etwas, das keine ist: 400; von der Fassung der leeren Akte aus: 200, und die Antwort nennt die neue; wer danach noch von der alten aus speichert — eine Woche oder die LEERE Woche —, wird abgewiesen (409), geschrieben und protokolliert ist nichts; von der neuen aus geht es; ein geänderter HINWEIS ist eine andere Fassung; dieselbe Woche in anderer Reihenfolge und mit Leerzeichen am Rand ändert nichts und behält ihre Fassung. Der Check zur Gleichzeitigkeit ist dabei schärfer geworden: Von sechs Speichervorgängen im selben Augenblick vom SELBEN Stand aus geht genau EINER durch, fünf werden abgewiesen (vorher: alle gehen durch, am Ende steht eine ganze Woche). Gegenproben: `gegenproben/s351.py`, Runde `am`, und `gegenproben/s357.py`, Runde `fa` |
| `an-kita-teilnahme.mjs` | §353 Die Kita-Edition, Stufe 7 (fünfter Teil) — wer an einem Termin teilnimmt (die AG), der Serverteil (57 Checks). In EIGENEN Häusern (zwei), mit eigenen Gruppen, Kindern und Konten (eine Leitung je Haus, eine Fachkraft, zwei Elternkonten — angelegt NACH dem täglichen Aufräumen), dazu ein Kind eines fremden Trägers. **Wer die Liste führt:** Leitung und Träger; Fachkraft und Eltern 403, ohne Anmeldung 401, Nachbarhaus, fremder Träger und Unbekanntes 404 — nichts geschrieben, nichts herausgegeben, und keiner der Versuche steht als Öffnen im Protokoll. Das Öffnen der Leitung steht genau einmal im Zugriffsprotokoll. Ein Termin für alle führt keine Liste (409, lesen wie setzen). **Die Liste setzen:** die ganze auf einmal; dieselbe Liste noch einmal ändert keine Zeile (dieselben Zeilen, derselbe Tag der Eintragung) und steht nicht als Änderung im Protokoll (nachgezogen mit der Gegenprobe N20); wer heruntergenommen wird, geht — die Zeilen der anderen gehören weiter dem, der sie eingetragen hat. Abgewiesen: das Kind des Nachbarhauses und das des fremden Trägers (beide 404, dieselbe Antwort, kein Name), ein Kind ohne Betreuung an einem Tag des Termins (400, mit dem Namen), Unsinn (400). **Zwei Fenster zugleich:** beide 200, und auf der Liste steht EINE der beiden, keine Mischung. Im Protokoll der Änderungen stehen Zahlen, keine Namen. **Die Liste der Termine** nennt Leitung und Fachkraft dieselbe ZAHL — und in keiner Antwort ein Kind. **Eltern** sehen GENAU, was ihr Kind betrifft: die AG, auf deren Liste es steht (auch die für eine andere Gruppe gedachte), nicht die fürs ganze Haus, auf der es nicht steht, nie den Termin „nur Team"; keine Zahl, kein anderes Kind; von der Liste genommen, ist der Termin weg. **Die Tagesliste der Gruppe:** an den Kindern der Liste der Termin von HEUTE (Titel, Uhrzeit, Ort) — nicht der in drei Tagen, nicht der für alle, nicht der ausgefallene Tag; das abgemeldete Kind behält die Angabe (die Oberfläche zählt es, statt es zu nennen). **Der Termin ändert sich:** Eine Änderung ohne das Feld lässt die Liste stehen; ausdrücklich „alle" löscht GENAU diese Liste; eine AG mit leerer Liste betrifft niemanden; mit dem Termin geht seine Liste. **Auskunft und Löschen:** ein Abschnitt „Teilnahme an Terminen" mit GENAU fünf Feldern, in Worten; der tägliche Lauf nimmt ein Kind nach dem Ende der Betreuung von der Liste und meldet genau diese Zeile; ein restlos entferntes Kind nimmt seine Zeile mit; ein Termin jenseits der Frist geht MIT seiner Liste, die laufende AG bleibt. **Edition aus:** 403, nichts verändert. **Beim Start** räumt die Prüfung Zeilen OHNE Kind oder OHNE Termin weg und sagt es — nur dort, nicht am Ende (wie `am-kita-heimweg.mjs`). **Was sie nicht prüft:** dass sich ohne die Sperre tatsächlich eine gemischte Liste herstellen ließe (dass sie genommen wird, hält ein Wächter am Quelltext fest); das Entfernen eines ganzen Trägers (ebenso ein Wächter). Gegenproben: `gegenproben/s353.py`, Runde `an` |
| `ao-kita-elternpost.mjs` | §354 Die Kita-Edition, Stufe 7 (Rest) — die Nachricht an die Eltern, der Serverteil (65 Checks). In EIGENEN Häusern (zwei), mit eigenen Gruppen, neun Kindern und acht Eltern-Konten — je Bedingung eines, an dem sie hängt: bestätigt und sorgeberechtigt (drei), **kein Zugang**, **Kontakt unbestätigt**, **darf nur abholen**, **Betreuung beendet**, **anderes Haus**, **anderer Träger**. **Ohne den Haken** geht nichts hinaus (weggelassen und ausdrücklich `false`), und im Protokoll steht kein Versand. **Ein Haken, der keiner ist** (`"ja"`, `1`, `null`, eine Liste): 400, und es ist nichts entstanden. **Widersprüche** lehnt die Schnittstelle ab, bevor sie speichert: Haken und „nur fürs Team", Haken und Teilnehmerliste beim Anlegen. **Wer eine bekommt:** für das ganze Haus drei Konten (ein Konto mit zwei Kindern EINE Nachricht), und JEDE Ausschlussbedingung einzeln umgestellt und zurückgestellt — die Zahl geht um genau eins hinauf und wieder hinunter. **Je Gruppe** die Konten dieser Gruppe; **die Gruppe AM TAG des Termins** zählt (ein Kind, das morgen wechselt). **Was die Eltern nicht sehen, wird nicht angekündigt:** der letzte Tag des Fensters (120 Tage) ja, einen Tag weiter niemand — mit dem Grund `nicht_sichtbar`; eine Serie, die schon läuft, ja; ein Termin von gestern nein. **Abstimmung:** ganzes Haus, eine Gruppe, mit und ohne Haken. **Teilnehmerliste:** geschrieben wird nur den Konten der NEU eingetragenen Kinder — dieselbe Liste noch einmal: niemand, und kein zweiter Eintrag im Protokoll; ein Kind herunterzunehmen schreibt niemandem; **fällt der einzige Tag aus, niemand** (Gegenprobe: findet er wieder statt, ein Konto); eine AG „nur fürs Team" mit Haken: 400, und die Liste bleibt leer. **Im Protokoll** je Versand ein Eintrag `notify` mit genau zwei Zahlen — keine Adresse, kein Kind. **Wer nicht darf, verschickt nichts:** Fachkraft 403, die Leitung des anderen Hauses 404, Edition aus 403. Endzustand: nichts bleibt zurück. **Was sie NICHT sieht:** den Text und die Adressen der E-Mails (das halten die Modultests an den Bausteinen fest; hier steht nur die ZAHL der Konten) und den Weg zum Versanddienst — ohne Schlüssel schreibt das Programm die E-Mail nur ins Protokoll des Servers |
| `ap-kita-erklaerung.mjs` | §356 Die Kita-Edition, Stufe 8 (erster Teil) — Eltern erklären den festen Heimweg selbst, der Serverteil (128 Checks; zwei davon aus §357, 21 aus §360). In EIGENEN Häusern (zwei), mit eigenen Gruppen, einer Fachkraft IM DIENST (eigene Schicht, Planeintrag, offene Stempelung), neun Kindern (eines bei einem fremden Träger) und sieben Eltern-Konten — angelegt NACH dem täglichen Aufräumen. **Die Regeln stehen vor dem Kennwort:** eine kaputte Woche und ein fremder Name antworten 400 — auch mit FALSCHEM Kennwort, und kein Versuch ist gezählt; erst wenn alles andere stimmt, kostet ein falsches Kennwort einen Versuch (401), und das richtige löscht die Zählung. **Unterschrieben wird mit dem EIGENEN Namen:** die Mutter mit dem Namen des Vaters wird abgewiesen; Groß, Klein und Lücken zählen nicht. **Einreichen ist nicht Eintragen:** nach dem 201 ist die Tabelle, aus der die Gruppe liest, leer; Name, Satz und Woche liegen verschlüsselt; der Satz, unter dem der Name steht, kommt vom Server. **Die Einrichtung entscheidet:** die Leitung des Hauses übernimmt (genau die erklärte Woche, eingetragen unter IHREM Konto) oder lehnt mit einem Satz ab — nicht die Fachkraft (403), nicht die Leitung des anderen Hauses (404), kein zweites Mal (409). **Die sichere Richtung wartet nicht:** ein „geht allein", das nicht mehr erklärt wird, ist mit dem Einreichen weg, und die Gruppe im Dienst bekommt einen Hinweis; Gegenprobe: eine andere Uhrzeit und ein „wird abgeholt", das wegfällt, warten. Zurückziehen bringt das Entfallene nicht zurück. **Eine offene je Kind:** die zweite ersetzt die erste; zurückziehen kann nur, wer eingereicht hat (403 für den anderen Elternteil, 404 für eine andere Familie). **Nicht beliebig viele:** fünf je Kind und Tag, die sechste 429 — aber NICHT, wenn damit ein „allein" entfällt. **Wer erklärt hat, muss es beim Übernehmen noch dürfen:** ohne Sorgerecht in der Akte oder unbestätigt 409; ablehnen geht weiter. **In der Auskunft** des Kindes ein Abschnitt in Worten, GENAU diese Felder, keine Kennung eines Kontos. **Was geht, wenn es Zeit ist:** nie Übernommenes nach der Protokollfrist (seit 91 Tagen erledigt geht, seit 89 bleibt), Offenes mit dem Ende der Betreuung, Übernommenes erst mit den Stammdaten — jedes mit der Gegenprobe, dass das andere bleibt. NICHT bewiesen: an welche Adresse eine Nachricht geht und was darin steht (gezählt werden Konten; die Texte prüft `kita-erklaerung.test.ts`), und die Antwort „Betreuung beendet" beim EINREICHEN — Eltern eines Kindes, dessen Betreuung beendet ist, kommen nicht bis dorthin. **§357:** Hatte die Leitung die Akte offen, BEVOR ein Elternteil ein „allein" zurückgenommen hat, und speichert von dort aus (mit dem Tag in ihren Zeilen), wird sie abgewiesen (409), der Tag kommt nicht zurück; neu gelesen geht es. **Beim Start** räumt die Prüfung Erklärungen OHNE Kind weg und sagt es (die Gegenproben, die das Löschen verstümmeln, hinterlassen sie; der nächste unveränderte Lauf war sonst am Endzustand rot) — und sie endet seit §357 mit Fehlercode, wenn ein Check rot ist (vorher mit 0; der Gesamtlauf las zusätzlich die Zahlen und hätte es gemerkt, ein einzelner Lauf nicht). **§360 — was die Seite der Leitung liest:** Die ÜBERSICHT nennt, für wen etwas wartet — GENAU diese Felder, kein Inhalt, kein Name, kein Konto; je Haus (der Träger alle, nach einem Haus gefragt nur dessen; Haus zwei und ein fremder Träger nichts), die älteste zuerst, mit „schon entfallen" — und kein Kind, dessen Betreuung beendet ist (der LETZTE Tag zählt noch, in der Übersicht wie beim Entscheiden). Die AKTE bringt die Erklärungen mit: Feld für Feld dasselbe wie die Abfrage mit dem Kind, EIN Eintrag im Zugriffsprotokoll, statt des Kontos eine Nummer je Zugang (gezählt von der ältesten Erklärung her), jede unter dem Namen, unter dem die Einrichtung DIESEN Zugang führt. **Übernommen wird von dem Stand der Akte aus, der daneben stand:** ohne Fassung 400; mit der Fassung von vor einer Änderung 409, und der Tag des anderen Geräts bleibt; neu gelesen geht es, und alle drei Änderungen standen im Vergleich; über eine schon ENTSCHIEDENE heißt es auch mit alter Fassung „nicht mehr offen". Jede Übernahme in dieser Prüfung liest seither erst die Akte und schickt deren Fassung mit — wie die Seite. NICHT bewiesen: dass „geführt als" vom Kontakt an DIESEM Kind kommt und nicht von einem an einem Geschwister (welche von zwei Zeilen die Datenbank zuerst liefert, ist nicht festgelegt; das hält ein Wächter). Gegenproben: `gegenproben/s356.py`, Runden `erm` und `ap`, `gegenproben/s357.py`, Runde `fp`, und `gegenproben/s360.py`, Runde `la` |
| `aq-kita-einwilligung.mjs` | §366 Die Kita-Edition, Stufe 8 (zweiter Teil) — Einwilligungen, der Serverteil (116 Checks). In EIGENEN Häusern (zwei), mit eigenen Gruppen, je einer Leitung, einer Fachkraft, zehn Kindern (eines bei einem fremden Träger) und sieben Eltern-Konten — angelegt NACH dem täglichen Aufräumen. **Themen:** Die Leitung legt für IHR Haus an (nicht die Fachkraft, nicht Eltern, nicht für das andere Haus); der Titel eine Zeile bis 80 Zeichen (81 nicht — nachgezählt), der Text bis 2000; kein zweites offenes mit demselben Titel (Groß und Klein zählen nicht), höchstens 30 offene je Haus; ein Nachname eines Kindes im Text fragt nach. **Das Ja ist eine Unterschrift:** Die Regeln stehen vor dem Kennwort — ohne Namen, fremder Name, unbekanntes Thema, Thema des anderen Hauses, fremdes Kind: alles mit FALSCHEM Kennwort, kein Versuch gezählt; erst wenn alles stimmt, kostet das falsche Kennwort einen (401). Satz und Name liegen verschlüsselt. **Wer einwilligt, sagt, welchen Text er gelesen hat:** ohne Fassung 400, mit einer, die nicht dasteht, 409 — vor dem Kennwort. Die Mutter, die das Thema gelesen hat, BEVOR die Leitung den Text änderte, bekommt auch mit richtigem Namen und Kennwort kein Ja; neu gelesen geht es, und im Satz steht der neue Text. „Die Gruppe sieht den Stand" ändert die Fassung nicht; das Nein sieht sie nicht an. **Ein Nein genügt:** Das Nein des Vaters (ohne Namen, ohne Kennwort) hebt das Ja der Mutter auf, auch wenn sie es wiederholt und auch wenn ihr Ja das NEUERE ist; erst SEIN Ja ändert es. Der Widerruf geht mit falschem Namen und Kennwort im Gepäck — beides wird nicht angesehen. Fünf Ja je Kind und Thema in 24 Stunden, gleich von wem; das Nein scheitert an keiner Zählung. **Niemand in der Einrichtung antwortet für ein Kind:** Leitung und Träger 403. **Was die Leitung sieht:** Zahlen in der Liste (ohne Zugriffsprotokoll), Namen im Thema (mit); wer geantwortet hat, wer nicht, wer keinen Zugang hat; wer nicht mehr sorgeberechtigt ist, zählt nicht und kann nicht antworten — ist er es wieder, zählt seine Antwort wieder. **Ändern, beenden, löschen:** Mit Antworten stehen Titel und Text fest (409), „die Gruppe sieht den Stand" nicht; ohne Antworten lässt sich ändern und löschen. Ein beendetes Thema nimmt nichts mehr an (auch kein Nein; kein Versuch gezählt), nennt für kein Kind mehr „eingewilligt" und steht bei Eltern nicht mehr; derselbe Titel lässt sich neu anlegen, die alten Antworten gehen nicht mit. **In der Auskunft** des Kindes jede Antwort in Worten, auch die überholte — GENAU diese Felder, „widerrufen" je Thema gerechnet, keine Kennung eines Kontos. **Was geht, wenn es Zeit ist — und was NICHT:** 400 Tage alte Antworten bleiben; mit dem Ende der Betreuung bleiben sie; erst mit den Stammdaten gehen sie (und mit dem restlosen Entfernen eines Kindes, und mit dem Träger: Antworten UND Themen) — jedes mit der Gegenprobe, dass das andere bleibt. NICHT bewiesen (nur am Quelltext, `kita-einwilligung.test.ts`): alles, was Gleichzeitigkeit braucht — dass zwei Antworten in der Reihenfolge gelten, in der der Server sie verarbeitet; dass Sorgerecht und Fassung UNTER der Sperre noch einmal gelesen werden; dass zwei Leitungen einander beim Ändern nichts zurückdrehen. Und: dass Eltern je Kind nur die Themen SEINES Hauses sehen (niemand hier hat Kinder in zwei Häusern). Gegenproben: `gegenproben/s366.py`, Runden `ewm` und `aq` — drei davon (`Q71`, `Q72`, `Q77`) geben dem Programm einen Löschbefehl, den es nicht hat, und laufen nur gegen eine Wegwerf-Datenbank |
| `ar-kita-einwilligung-gruppe.mjs` | §369 Die Kita-Edition, Stufe 8 (dritter Teil) — die Gruppe sieht, ob eingewilligt ist: die Schnittstelle (67 Checks). In EIGENEN Häusern (zwei), mit drei Gruppen, zwei Leitungen, einer Fachkraft mit eigenem Dienst und Stempel, sieben Kindern (eines mit beendeter Betreuung, eines in der anderen Gruppe, eines im anderen Haus) und drei Elternkonten. **Ohne Freigabe** sagt die Tagesliste „nichts zu sehen", die Schnittstelle nennt kein Thema — obwohl es eines mit einem Ja gibt —, und im Zugriffsprotokoll steht nichts. **Freigegeben:** nur offene, freigegebene Themen des Hauses in der Reihenfolge des Anlegens; je Thema die Kinder, die HEUTE in der Gruppe sind; je Kind genau EIN Ja oder Nein (die Felder der Antwort sind abgezählt); jedes Öffnen mit Inhalt steht einmal im Protokoll, mit der Gruppe, ohne Kind — die Tagesliste zu laden nicht. **Die Fachkraft:** ohne Dienst und ohne Stempel zu, mit dem Satz, der sagt, WAS zu ist; der Notausgang öffnet in demselben Augenblick die Tagesliste (Ausgangslage), den Stand aber nicht; eingestempelt dasselbe wie die Leitung, für die Gruppe ihres Dienstes — eine andere kann sie nicht verlangen. **Der Stand folgt den Antworten:** ein Nein genügt, ein Widerruf gilt sofort, je Thema einzeln; acht Vergleiche mit der Ansicht der Leitung; die Antwort nennt weder Eltern noch Konten, kein Datum und kein „widerrufen"; wer nicht mehr sorgeberechtigt eingetragen ist, zählt nicht mehr (wieder eingetragen: wieder). **Zurücknehmen, beenden, später freigeben:** die Freigabe lässt sich auch nach Antworten ändern (geändert ist nur dieses Feld, die sieben Antworten bleiben), an einem beendeten Thema nicht mehr (409); ein Öffnen ohne Inhalt steht nicht im Protokoll, das nächste mit Inhalt wieder; ein Ja aus der Zeit vor der Freigabe ist danach zu sehen; Eltern lesen in ihrer Schnittstelle, ob die Gruppe es sieht. **Häuser, Träger, Rollen:** fremdes Haus und fremder Träger sehen aus wie eine Gruppe, die es nicht gibt (404), die Leitung ohne Gruppe 400, Eltern und ohne Anmeldung nichts — und keine Ablehnung steht im Protokoll. Gegenproben: `s369.py`, Runde `ar` (19) |
| `as-kita-einwilligung-akte.mjs` | §371 Die Kita-Edition, Stufe 8 (vierter Teil) — die Einwilligungen in der Akte des Kindes: das Feld `einwilligungen` von `GET /api/kita/kinder/[id]` (53 Checks). In EIGENEN Häusern (zwei), mit zwei Leitungen, einer Fachkraft, drei Elternzugängen und sechs Kindern. Je Thema der Stand, ALLE Antworten (die älteste zuerst) mit der Marke, ob sie zählt und ob sie ein Widerruf war, und wer noch nicht geantwortet hat — mit und ohne Zugang; die Felder werden abgezählt, kein Konto und keine Kennung einer Antwort verlässt den Server. Derselbe Stand wie in der Liste der Leitung. Wer nicht mehr sorgeberechtigt eingetragen ist: Die Antwort bleibt, zählt nicht — und zählt wieder, sobald er wieder eingetragen ist. Ein beendetes Thema nur, wo es eine Antwort gibt, zuletzt und ohne Stand; nach dem Ende der Betreuung gilt das für jedes Thema (der letzte Tag zählt noch). Häuser und Träger getrennt; Fachkräfte und Eltern bekommen die Akte nicht. Das Öffnen steht weiter EINMAL im Zugriffsprotokoll. **Nicht bewiesen:** wie der Abschnitt aussieht (das zeigt `browser/kita-akte-einwilligungen`); dass ein Kind das Haus nicht wechselt (keine Schnittstelle bietet es an). Schaltet die Edition der beiden Kita-Kunden — nie gleichzeitig mit einer anderen Kita-Prüfung gegen dieselbe Datenbank |
| `at-kita-eltern-push.mjs` | §375 Die Kita-Edition, Stufe 8 — Mitteilungen aufs Telefon der Eltern, der Serverteil: `GET/POST/DELETE /api/eltern/push` und die Probe `POST /api/eltern/push/probe` (134 Checks). In einem EIGENEN Haus mit einer Gruppe, fünf Kindern, einer Leitung, einer Fachkraft, einer Mitarbeiterin, die auch Mutter ist, und vier Eltern-Konten: wer darf (401, 403 ohne Kind, 403 ohne Edition — für alle vier Wege); was beim Lesen ankommt; Einschalten (die Zeile gehört dem Konto der Sitzung, zurück kommt die Kennung und nie die Adresse, dasselbe Gerät ist kein zweites, erneuerte Schlüssel gelten, alle vier Dienste); was nicht angenommen wird (acht unvollständige Anmeldungen, sechzehn Adressen, die zu keinem bekannten Dienst gehören — auch interne); höchstens fünf, auch bei zwölf Anfragen im selben Augenblick; ein Gerät, ein Konto; Ausschalten nur eigener Geräte; die Probe; der Abschnitt in der Auskunft des Kindes; das sofortige Aufräumen, wenn der Zugang fällt (auch bei der Mitarbeiterin, deren Konto bleibt), und der tägliche Lauf als Netz darunter, nur beim eigenen Träger. **Die Prüfung ruft nie einen Push-Dienst an:** Vor der Probe löscht sie jede Zeile mit der Adresse eines echten Dienstes; die Probe läuft nur für Konten, deren Geräte von Hand eine Adresse unter `example.invalid` bekommen haben. NICHT hier: der Versand selbst (Inhalt, Haltbarkeit, 404/410 — `kita-elternpush.test.ts`, an einem Lager und einem Versand aus Pappe); ein Server MIT Schlüssel (in keiner meiner Umgebungen ist einer gesetzt); ein echter Dienst, ein echter Browser, ein echtes Telefon. Schaltet die Edition der beiden Kita-Kunden — nie gleichzeitig mit einer anderen Kita-Prüfung gegen dieselbe Datenbank |
| `au-kita-gruppengeraet.mjs` | §382 Die Kita-Edition, Stufe 9 — das Gruppengerät, der Teil auf dem Server: `/api/kita/geraete` (anlegen, neuer Code, ausschalten), `/api/kita/pin`, `/api/geraet` (Auskunft, koppeln, entsperren, sperren) und die sieben Wege, die ein entsperrtes Gerät unter `/api/kita` gehen darf (220 Checks; vierzehn davon aus §385: die Häuser in der Antwort für die Leitung, „ein Gerät im Haus" in der Auskunft über die eigene PIN — nur für das EIGENE Haus, auch für ein Gerät, das noch wartet, nicht für ein ausgeschaltetes — und das Gerät im Zugriffsprotokoll des Trägers: beim Namen, nie mit seiner Kennung, und „ein Gruppengerät, das es nicht mehr gibt", wo es fort ist; zwölf aus §383: die Uhrzeit des Servers in der Auskunft und das Lebenszeichen der Seite — es verlängert, sagt „bis wann" und „jetzt" und sonst nichts, steht nicht im Protokoll, verlängert still geschickt nicht, geht nicht ohne die Marke, nicht mit GET, nicht mit der eigenen Anmeldung, und weckt ein abgelaufenes Gerät nicht). In ZWEI EIGENEN Häusern mit drei Gruppen, vier Beschäftigten, zwei Leitungen und drei Kindern: wer ein Gerät anlegen darf und was die Leitung davon sieht (nie Code, Abdruck oder Siegel); das Koppeln (ohne den Kopf der Geräteseite nicht, falscher Code, einmal, mit Frist, zwei Tablets im selben Augenblick — genau eines gewinnt); das gesperrte Gerät (Kopf ohne Keks, Keks ohne Kopf, die Anmeldung der Leitung DANEBEN hilft nicht); die PIN (was nicht angenommen wird, Siegel statt PIN, dieselbe PIN — anderes Siegel); wer auf dem gesperrten Bildschirm steht und wer entsperren darf (nicht das Nachbarhaus, nicht die Ausgeschiedene — beide ohne Zählung); die sieben Wege für die Gruppe des GERÄTS, das Kind der Gruppe nebenan, acht Dinge, die nicht gehen, und das Protokoll mit Person und Gerät; die Marke (derselbe Gerätekeks ohne sie: zu); still nachsehen verlängert nicht, ablaufen, sperren, übernehmen, deaktivieren, PIN entziehen; falsche Versuche (fünf → Pause, in der Pause zählt nichts, nach der Pause der sechste, der fünfzehnte löscht, zwanzig im selben Augenblick → genau vier „falsch"); neuer Code, ausschalten, höchstens dreißig je Haus (zwei im selben Augenblick, ein ausgeschaltetes zählt nicht, gezählt wird je Haus); die Bremse beim Koppeln; ohne Edition nichts; der tägliche Lauf (was geht, was bleibt, und das Gerät im selben Lauf wie die letzte Zeile des Protokolls). **Vier Lehren:** (1) Ein Check prüft, was sein NAME sagt: Die Zählung der Fehlversuche stand als Nebenbedingung in „An der Zeile steht, wer entsperrt hat" — und die Gegenprobe `D164` wurde dort rot statt an ihrer Stelle. (2) Der engere Check steht vorn, auch bei Zahlen: „Der Lauf zählt …" stand vor „Geblieben sind …", und ein Lauf, der zu viel löscht, wäre an der Zahl aufgefallen statt an dem Satz, der es nennt; ebenso „gezählt wird je Haus" vor den zwei gleichzeitigen. (3) Was der Lauf selbst tun soll, darf die Prüfung ihm nicht abnehmen: Die letzten Zeilen des Protokolls werden ALT gemacht, nicht gelöscht — sonst fiele nicht auf, wenn der Lauf erst nach den Geräten fragt und dann das Protokoll kürzt (`D193`). (4) Bricht jemand die Prüfung hart ab (kein Wurf, sondern `kill`), können bis zu vierzig Fehlversuche dieser Verbindung liegen bleiben; dann antwortet schon der erste Check mit 429 — eine Viertelstunde warten oder die Zeilen der Art `adresse` in `Anmeldeversuch` löschen. Gegenproben: `s382.py`, Runde `au` (`D101`–`D193`), davon vier mit ZWEI Eingriffen und vier nur gegen die Wegwerf-Datenbank; zum Lebenszeichen `s383.py`, Runde `aul` (`X101`–`X109`). **Eine Lehre aus §383:** Wie ein Weg auf eine Methode antwortet, die seine Datei nicht kennt, entscheidet das Gerüst (405), bevor eine Zeile von uns läuft — vorhergesagt hatte ich 403 vom Gerät. Nachsehen, was wirklich antwortet, bevor der Check es festschreibt. **Seit §395 dazu:** die vier Wege des Verbandbuchs am entsperrten Gerät — festhalten (bei der Gruppe des GERÄTS; eingetragen hat, wer entsperrt hat), lesen (mit dem Gerät im Zugriffsprotokoll), nachtragen, zurückziehen; für das Kind der Gruppe nebenan nicht, alle Einträge eines Kindes nicht, und ein Löschen gibt es auch dort nicht. **Seit §398 dazu:** Das Verbandbuch des ganzen Hauses gibt es am Gerät nicht. |
| `aw-kita-listenstand.mjs` | §359 Die Kita-Edition — der Stand der Gruppenliste, der Teil auf dem Server (58 Checks), in ZWEI EIGENEN Häusern: Die Liste trägt ein Siegel über alles, was sie zeigt (`stand`, 32 Zeichen), und `/api/kita/gruppe/stand` nennt dasselbe — und sonst nichts: kein Kind, keine Zahl, keine Uhrzeit. **Was den Stand ändert:** eine Buchung, ein Heimweg (und sein Ende), ein Hinweis am Kind, eine Abmeldung, ein neues Kind — in DIESER Gruppe; die Gruppe nebenan hat ihren eigenen. **Was ihn nicht ändert:** noch einmal fragen, noch einmal laden, die Uhrzeit des Abrufs. Dafür wartet die Prüfung, bis zwischen zwei Abrufen die Minute umgesprungen ist — **sie dauert deshalb bis zu einer Minute länger als die anderen** —, und zeigt im selben Augenblick das Gegenstück: Ein Kind, das über dieser Minute fällig wird („nicht erschienen"), ändert den Stand seines Hauses, ohne dass jemand etwas eingetragen hat. **Die Abfrage hält nichts fest:** fünfmal gefragt, keine Zeile im Zugriffsprotokoll; die Liste selbst steht weiter mit jedem Abruf darin. **Dieselbe Tür wie die Liste**, Absage für Absage: ohne Anmeldung 401, ohne Gruppe 400, anderes Haus 404, kein Dienst und nicht eingestempelt 403 mit dem Grund; mit dem Notausgang antwortet sie — und „gebraucht" ist er damit nicht (kein Eintrag „Notausgang"; den schreibt erst die Liste). Eine mitgeschickte fremde Gruppe zählt für die Fachkraft nicht. **Am Gruppengerät:** gesperrt 423, entsperrt derselbe Stand wie die Liste des Geräts; die Abfrage verlängert das Entsperren NIE — auch nicht, wenn die Anfrage nicht von sich sagt, sie sei still (der Weg selbst ist es) —, schreibt nichts ins Protokoll und macht ein abgelaufenes Gerät nicht wieder auf; die Liste, von einem Menschen geholt, stellt wieder auf fünf Minuten. Ohne Edition ist die Abfrage zu wie die Liste. Die Regel „nicht erschienen" stellt die Prüfung in ihren Häusern selbst (aus im einen, an im anderen) — sonst hinge ihr Ergebnis an der Tageszeit |
| `ax-kita-chip.mjs` | §390 Die Kita-Edition, Stufe 9 — der Chip eines Kindes, die Zuordnung auf dem Server (47 Checks), in ZWEI EIGENEN Häusern mit fünf Kindern: **Zuweisen** — die Leitung gibt einem Kind einen Chip; abgelegt ist ein Siegel (64 Zeichen) und die letzten vier Zeichen, und **die Nummer steht nirgends**: nicht in der Tabelle (deren Spalten die Prüfung abzählt), nicht in der Antwort, nicht in der Akte, nicht im Protokoll der Änderungen. Dieselbe Nummer, anders geschrieben, ist dieselbe (200, nichts geändert, das Datum der Ausgabe bleibt). **Ein Chip gehört EINEM Kind:** für ein zweites Kind 409 „vergeben", auch im anderen Haus desselben Trägers, und die Absage sagt nicht, wem er gehört; zwei Fenster zugleich bekommen ihn nicht beide (200 und 409, kein Fehler). **Ersetzt wird nur ausdrücklich:** ohne `ersetzen` 409 „hat_schon" mit der Endung des vorhandenen, mit `ersetzen` eine Zeile mit neuem Siegel — und der alte Chip ist wieder frei. Was keine Nummer ist (fehlt, leer, sieben Zeichen, dreiunddreißig, ein Sonderzeichen, eine Zahl): 400, nichts geschrieben. **Wer darf:** ohne Anmeldung 401, Fachkraft 403, Leitung des anderen Hauses 404, der Träger in jedem Haus. **Wegnehmen** löscht die Zeile (ein zweites Mal: nichts entfernt, kein weiterer Vermerk). **Die Auskunft** nennt den Chip in Worten — worauf die Nummer endet und seit wann —, bei einem Kind ohne Chip steht er unter „dazu ist nichts gespeichert". **Was geht, wenn es Zeit ist:** Nach dem Ende der Betreuung wird nicht mehr zugewiesen (409), der tägliche Lauf nimmt den Chip weg und meldet genau diesen einen, und mit einem entfernten Kind geht auch sein Chip. Ohne Edition 403. Chips ohne Kind räumt die Prüfung nur beim START weg — am Ende soll der Endzustand eine solche Zeile sehen |
| `ay-kita-chip-lesen.mjs` | §391 Die Kita-Edition, Stufe 9 — ein Chip wird am Tablet der Gruppe vorgehalten, der Server (38 Checks), in ZWEI EIGENEN Häusern mit acht Kindern, jedes mit Chip (zugewiesen über die Schnittstelle, wie die Leitung es tut), und EINEM gekoppelten Tablet, das nie entsperrt wird: **Ein Chip meldet an** — am gesperrten Tablet entsteht EIN Aufenthalt ohne Bestätigung, mit der Quelle „chip", gemeldet vom Gerät; in der Liste steht das Kind unter „gemeldet", gezählt wird es nicht. **Die Antwort** hat genau ihre Felder und nennt kein Kind; am Gerät ist danach nichts verlängert und nichts vermerkt, und im Zugriffsprotokoll steht nichts (Gegenprobe: die Liste der Leitung steht darin). **Die Gruppe bestätigt** (derselbe Aufenthalt, mit der Uhrzeit und der Quelle des Chips) **oder weist zurück** (die Meldung ist fort, der Chip meldet wieder an). **Nur ein Kind, das erwartet wird:** schon gemeldet oder da → 200 „schon", nichts Neues, kein Gehen, keine gemeldete Abholung — ein Chip meldet nie ab; schon gegangen oder für heute abgemeldet → 200, nicht „schon", kein Aufenthalt. **Unbekannt ist unbekannt:** kein solcher Chip, ein Kind der Gruppe nebenan, eines aus dem anderen Haus, eines, dessen Betreuung gestern endete oder morgen beginnt — Wort für Wort dieselbe Antwort (404), nichts geschrieben; was keine Nummer ist, bekommt 400; derselbe Chip, anders geschrieben, ist derselbe. Zweimal im selben Augenblick: EINE Meldung. **Ohne das Gerät geht nichts:** ohne Keks 401, ohne den Kopf der Geräteseite 401, die angemeldete Leitung 401, ohne Edition 403. Chips ohne Kind räumt die Prüfung beim START weg — sie ist selbst über einen gestolpert, den eine Gegenprobe zu §390 hinterlassen hatte |
| `az-kita-vorfall.mjs` | §394 Die Kita-Edition, Stufe 11 — Vorfälle und Erste Hilfe, das Verbandbuch auf dem Server (106 Checks), in ZWEI EIGENEN Häusern: wer festhält (die Fachkraft für ein Kind ihrer Gruppe und für heute, auch über den Notausgang; die Leitung auch für einen vergangenen Tag — niemand für morgen und niemand für einen Tag, den der nächste Lauf schon löschen würde), dass der Inhalt verschlüsselt liegt, dass derselbe Vorfall zweimal geschickt EIN Eintrag ist (auch im selben Augenblick) und ein nachgereichtes „Eltern informiert" dabei nicht verloren geht; wer liest (die Gruppe heute und, sieben Tage zurück, was noch offen ist; die Leitung alles zu einem Kind; jeder Abruf im Zugriffsprotokoll, der über den Notausgang auch als solcher); dass ein Eintrag ergänzt und nie geändert wird (Nachtrag mit dem Tag des VORFALLS, „Eltern informiert" einmal, kein PUT, kein DELETE); **das Zurückziehen (§395):** die Verfasserin in der ersten halben Stunde, die Leitung jederzeit, die Kollegin nie; nie ohne Begründung und nur einmal; die Zeile bleibt (wer, wann, warum — die Begründung verschlüsselt, das Zurückziehen im Änderungsprotokoll), der Inhalt und die Nachträge gehen; ergänzen lässt sich danach nichts mehr, und derselbe Vorfall noch einmal ist ein NEUER Eintrag; **die Liste der Gruppe (§396):** Am Kind steht, DASS heute etwas festgehalten ist, wann, und ob noch offen ist, dass die Eltern es erfahren — kein Inhalt, keine Kennung eines Eintrags —, und der Stand der Liste ändert sich mit (festhalten, „Eltern informiert", zurückziehen; ein offener von gestern steht ohne Uhrzeit da); dass das Festhalten auf die Sperre des täglichen Laufs und auf die der Aktenfelder WARTET; dass ein Kind mit einem Eintrag sich nicht restlos entfernen lässt — mit einem zurückgezogenen schon; dass die Auskunft den Eintrag im Klartext nennt, ohne die Namen von Ersthelfer und Zeugen; und der tägliche Lauf: fünf Jahre mit EIGENER Grenze (der Träger hat hier zehn Jahre eingestellt), das Kind bleibt stehen, solange ein Eintrag aufzubewahren ist (ein zurückgezogener hält es nicht), und geht mit dem letzten im selben Lauf. **Seit §398 dazu:** das Verbandbuch eines Hauses — genau die Einträge dieses Hauses und Jahres, der älteste zuerst, das Zurückgezogene ohne Inhalt; nur für die Leitung DIESES Hauses (die Fachkraft bekommt 403, ohne dass nach dem Haus gesehen wird; ein fremdes Haus sieht aus wie keines, 404); das laufende Jahr und die fünf davor; der Abruf steht einmal im Zugriffsprotokoll und mit Haus, Jahr und Zahl im Änderungsprotokoll. NICHT hier: die Seiten (`browser/kita-verbandbuch.mjs`), das Gruppengerät (`au-kita-gruppengeraet.mjs`, Abschnitt 6) und „alle Kinderdaten entfernen" (Wächter am Quelltext). |
| `b-zeit.mjs` | Zeiterfassung, Überstunden, Monatsabschluss |
| `b2-stempeluhr.mjs` | Stempeln: Reihenfolge, Zeitpunkt vom Gerät, für wen |
| `b3-warteschlange.mjs` | Nachgereicht aus dem Funkloch: Kette, Wiederholung, Anträge |
| `b4-app.mjs` | Native Hülle: Gerät für Push, Löschantrag, wer was sehen darf |
| `b5-stempelgrund.mjs` | Einstempeln ohne Dienst oder zur falschen Zeit (Rückfrage mit Grund), die Nachfrage beim Gehen, Überstunden, die Pause genau einmal abgezogen. Rechnet seinen Bezugszeitpunkt für JEDE Tageszeit nach (§319) — er lag vorher täglich von 11 bis 15 Uhr mehr als 24 Stunden zurück, und die Prüfung schlug dann falsch an |
| `c-abwesenheit.mjs` | Urlaub, Krankheit, Schließzeiten |
| `c2-krankenschein.mjs` | Krankenschein und Fehlzeit, Fristen, Lücken |
| `d-lohn.mjs` | Beleg, Zustellung, DATEV, SEPA |
| `d8-elstam.mjs` | ELStAM-Stand, Warnung, Import der Änderungsliste |
| `d9-aufrollung.mjs` | Rückwirkende Änderungen, Korrekturen, `/api/payroll` |
| `d10-einmalzahlung.mjs` | Weihnachtsgeld, Prämie, Abfindung |
| `d11-minijob.mjs` | Minijob, kurzfristig, Übergangsbereich |
| `d12-lohnrechnung.mts` | Lohnberechnung gegen echte Zeiterfassung |
| `d13-teilmonat.mjs` | Ein- und Austritte innerhalb des Monats |
| `d14-beleg-vollstaendig.mjs` | Beleg mit Minijob, Teilmonat, Arbeitgeberanteilen |
| `d15-jahresabschluss.mjs` | Jahreswerte, Übersicht für den Mitarbeiter |
| `d16-monatsfreigabe.mjs` | Kein Lohn ohne freigegebenen Monat, Monatsgrenze |
| `d17-pfaendung.mjs` | Lohnpfändung: Freigrenzen, Rangfolge, Nachweis |
| `d18-bav.mjs` | Betriebliche Altersvorsorge: 8 % Steuer im Jahr, 4 % Beiträge im Monat |
| `d19-kurzarbeit.mjs` | Kurzarbeitergeld: Nettodifferenz, fiktives Entgelt, Abrechnungsliste |
| `d20-mehrfach-abfindung.mjs` | Zwei Arbeitgeber: geteilte Grenze · Abfindung ohne Fünftelregelung |
| `d21-umlagen.mjs` | U1, U2 und Insolvenzgeld: Katalog und Erstattungsstufe, Stichtagswechsel, Betriebsgröße, Arbeitgeberkosten |
| `d22-bescheinigungen.mjs` | Arbeitsbescheinigung, Krankengeld, Mutterschaftszuschuss |
| `../solver-service/test_kita_zwei_etagen.py` | **Im Rechendienst** — Abnahme des Kita-Regelpakets am wirklich gelösten Plan: leerer Lauf, schwerer Lauf, Notlauf (`python3 -m pytest test_kita_zwei_etagen.py -q`) |
| `d25-abrechnung-geht-auf.mjs` | §332 Die Abrechnung geht auf — am laufenden Programm und AUF DEN CENT (die Lohn-Prüfungen davor vergleichen mit zwei Cent Toleranz). Eine eigene Person, deren Stammdaten jeder Fall selbst setzt: die vier Beitragszeilen ergeben die Summe, das Netto ist Brutto minus dem, was dasteht (2.000,15 € → 423,02 €, nicht 423,03 €); das Beispiel der Barmer (2.500 €, Zusatzbeitrag für sich: 182,50 + 41,13 €); der Zuschlag für Kinderlose gesondert (56,29 €, nicht 56,30 €); der halbe Cent (256,215 → 256,22 €); Übergangsbereich nach den Beispielen von Haufe (1.400 €: 99,26 / 129,10 €; 604 € kinderlos: 2,70 €) und nach den Hinweisen des GKV-Spitzenverbands (der Abschlag für Kinder kürzt nur den Arbeitnehmer: 950 € mit einem und mit drei Kindern, der Arbeitgeber beide Male 19,74 €); die Kirchenlohnsteuer abgeschnitten; eine Prämie in EINER Rechnung mit dem Gehalt (372,03 €, nicht 372,02 €). Jede alte Rechnung steht als Zahl daneben. Die Zahlen gelten für das Lohnjahr 2026 — die Prüfung sagt es als Erstes, wenn das Jahr ein anderes ist |
| `d26-einmalzahlung-jahresgrenze.mjs` | §334 Die anteilige Jahresgrenze einer Einmalzahlung — am laufenden Programm, auf den Cent, fest für Dezember 2026 (34 Checks). Eine eigene Person; ihre früheren Monate legt die Prüfung selbst in die Datenbank — mit und ohne die gespeicherte Angabe, mit Teilmonat, mit privat versicherten Monaten, mit Lücken. **A** Ein Monat über der Grenze zählt nur bis zur Grenze (1.252,34 € statt 1.186,72 €). **B** Eine frühere Einmalzahlung zählt mit ihrem beitragspflichtigen Teil (Haufe, Praxis-Beispiel 9: 4.425 € statt 2.875 €). **C** Ältere Abrechnungen ohne die Angabe: der Ersatz, mit Hinweis und Monat; eine beitragsfreie Abfindung zählt nicht mit. **D** Die Grenze aus SV-Tagen (Eintritt am 16. März: 285 Tage, kein Krankenbeitrag auf das Weihnachtsgeld — 508,59 € statt 762,89 €). **E** Je Zweig getrennt (bis Juni privat versichert: von 15.000 € Prämie sind 10.875 € beitragspflichtig). **F** Monate ohne Abrechnung: Der Hinweis steht, wo es etwas ausmachen kann, und nicht, wo nicht — und die Gegenprobe zeigt, was er wert ist (mit den fehlenden Monaten 508,59 € statt 1.033,59 €). **G** Der zweite Weg, eine Abrechnung zu speichern: lehnt ab, solange die Prämie erfasst ist (§342), und schreibt ohne sie die Angaben mit — von der Prämie des Entwurfs davor bleibt nichts. **H** Die Aufrollung rechnet dieselbe Grenze wie die Abrechnung. Jede alte Rechnung steht als Zahl daneben. Die Zahlen gelten für das Lohnjahr 2026 |
| `d27-lohn-hinweise.mjs` | §338 Die Hinweise der Abrechnung werden gespeichert — an der Schnittstelle, fest für Dezember 2026 (31 Checks). Eigene Personen an einem EIGENEN Standort (damit es eine Leitung gibt, die sie nicht sehen darf). **A** Was der Lauf meldet, steht danach bei den Abrechnungen: zur Person (die Jahresgrenze einer Einmalzahlung, mit ihren Zahlen), zu einer Person ohne Abrechnung („es fehlt …"), zum Betrieb (der fehlende Umlagesatz) — und nur in ihrem Monat. **B** Ein zweiter Lauf ersetzt, er häuft nicht an (dieselben Texte, neue Zeilen). **C** Die Leitung eines anderen Standorts sieht die Hinweise zur Person nicht, die zum Betrieb schon; Beschäftigte sehen keine. **D** Ein Hinweis, dessen Grund behoben ist, verschwindet mit dem nächsten Lauf — nicht vorher. **E** Die Hinweise einer freigegebenen Abrechnung bleiben DIESELBEN Zeilen. **F** Der Einzelweg: lehnt ab, solange das Weihnachtsgeld erfasst ist — die Hinweise des Laufs bleiben dieselben Zeilen (§342); ohne es ersetzt er die Hinweise der Person (darunter „von Hand gerechnet" und die Abweichung von den Stammdaten) und entfernt und verdoppelt beim Betrieb nichts. **G** Eine Korrektur steht auch nach dem zweiten Lauf noch da, mit ihrem Betrag (die Antwort nennt sie nur beim ersten). **H** Die Texte der Pfändung kommen an — sie gingen vorher nirgends hin |
| `d28-einmalzahlung-sonderformen.mjs` | §335 Eine Einmalzahlung im Minijob, in der kurzfristigen Beschäftigung und im Übergangsbereich — am laufenden Programm, fest für Dezember 2026 (24 Checks). Eine eigene Person, deren Stammdaten die Prüfung von Abschnitt zu Abschnitt umstellt. **A** Minijob 550 € + 300 €: die Sätze des Gesetzes auf den GANZEN Betrag (30,60 € Eigenanteil, 127,50 € und 110,50 € Pauschalen, 17,00 € Pauschsteuer) — vorher 83,25 € Abzug. **B** Mit Befreiung kein Abzug. **C** Minijob-Zentrale, Beispiel 1 (600 € + 600 €): gerechnet als Minijob, gesagt wird „650,00 € — über der Grenze". **D** Minijob OHNE Pauschsteuer: keine Pauschsteuer, Lohnsteuer nach den Steuermerkmalen, der Beleg (als PDF gelesen) behauptet nichts anderes, der Jahresabschluss bescheinigt den Lohn — vorher wurde beides zugleich gebucht. **E** Kurzfristig: beitragsfrei, auch die Prämie. **F** Übergangsbereich 700 € + 300 €: auf den Cent das durchgerechnete Beispiel 7 der TK für 1.000 €. **G** Über der Obergrenze (1.900 € + 300 €): Beiträge aus dem tatsächlichen Entgelt. **H** Gegenprobe: der Regelfall, unverändert |
| `d29-einzelabrechnung.mjs` | §342 Die einzelne Abrechnung von Hand — am laufenden Programm, fest für Dezember 2026 (59 Checks). Zwei eigene Personen (eine ohne Lohn-Stammdaten) und eine eigene Krankenkasse mit eigenen Umlagesätzen. **A** Minijob: von Hand wie im Lauf — 19,80 € Abzug (vorher 116,33 €) —, und in JEDER gespeicherten Spalte dasselbe; die Spalten liest die Prüfung aus dem Datenmodell. **B** Übergangsbereich und Regelfall (Sachsen, Kirchensteuer, das leere Bundesland der Maske). **C** Was eingegeben ist, gilt, und steht als Abweichung an der Abrechnung. **D** Sechs Lagen, die nur der Lauf rechnen kann (Einmalzahlung, Korrektur — auch die ausgeglichene —, Pfändung, Altersvorsorge, Kurzarbeit, nicht beschäftigt) und die freigegebene Abrechnung: abgelehnt mit dem Grund, schon die Vorschau, nichts geschrieben; der Lauf berücksichtigt jede wirklich; ist sie entfernt, rechnet der Weg wieder. **E** Kein Feld des Entwurfs davor bleibt stehen — auf BEIDEN Wegen (jede Spalte trägt vorher einen Wert, den keine Rechnung ergibt). **F** Die Vorschau schreibt nichts und zeigt Zahlen und Hinweise, die danach gespeichert werden. **G** Teilmonat. **H** Der Lauf rechnet einen von Hand gerechneten Entwurf neu und sagt es, einmal. **I** Hinweise zum Betrieb: ergänzt, nicht verdoppelt, nichts entfernt; ohne Kasse an der Person geht nichts an den Betrieb. **J** Ohne Lohn-Stammdaten. **K** Rechte — und der Absender bestimmt weder Brutto und Netto noch Auszahlung, Freigabe, Beschäftigungsart oder das Merkmal (stand bis §342 in `d9`). Die U1 hängt an der Größe des Betriebs: Die Prüfung liest, ob er teilnimmt |
| `browser/lohn-hinweise.mjs` | **Nicht im Gesamtlauf** — §338 die Abrechnungsseite im Browser, mit einem EIGENEN Betrieb (50 Checks). Der Lauf wird aus dem LEEREN Monat gestartet, mit dem Knopf, der dort steht (den gab es vorher nicht — das fand der erste Lauf dieser Prüfung). Danach: der Kasten über der Liste (wer keine Abrechnung hat, nach dem Grund; was den Betrieb betrifft), die Marke an der Abrechnung, die aufgeklappten Hinweise; nach dem Neuladen steht alles noch da; ein zweiter Lauf häuft nicht an, ein behobener Hinweis verschwindet. Die letzte Anfrage gewinnt (die Antwort für den November wird aufgehalten, bis der Dezember dasteht); während des Ladens steht nichts vom alten Monat da; ein Fehler sieht aus wie ein Fehler — auch das Kennwort `offline` und, in einem Fenster ohne den Dienst, die gescheiterte Anfrage selbst. Die vier Knöpfe, die mit den geladenen Abrechnungen etwas tun („CSV Export", „Belege zustellen", „SEPA-Datei", „DATEV-Export"), stehen nur da, wenn Abrechnungen DIESES Monats geladen sind — nicht im leeren Monat, nicht beim Laden, nicht nach einem Fehler. Und die Antwort auf den LAUF wird aufgehalten, während jemand weiterblättert: Danach lädt die Seite den Monat, der dasteht, nicht den des Klicks (Abschnitt 5b — er war rot, bevor das Programm geändert wurde), klappt dessen Hinweise nicht auf, und die Meldung sagt, für welchen Monat gerechnet wurde. Die Maske der Einmalzahlungen gehört zu ihrem Monat (Abschnitt 8b, ebenfalls erst rot): Auskunft und Bestätigung bleiben beim Blättern nicht stehen, und eine Eingabe, deren Antwort erst nach dem Blättern kommt, stellt nicht die Liste des alten Monats in die Maske des neuen. Dieselbe Seite für die Standortleitung (`/admin/payroll`), mit dem Verweis zum Monatsabschluss, den die Geschäftsführung nicht bekommt. Die Auskunft beim Erfassen einer Abfindung. Gemessen wird die Lesbarkeit JEDES Elements mit eigenem Text. §335 Dazu die Maske der Lohn-Stammdaten (`/company/employees`): Der Haken „2 % Pauschsteuer" erklärt sich — ohne ihn wird nach den Steuermerkmalen besteuert, mit ihm trägt der Arbeitgeber pauschal; wer zum ersten Mal „Minijob" wählt, bekommt ihn vorgesetzt, wer schon ohne gespeichert hat, nicht. Gespeichert wird dabei nichts. `node --env-file=.env pruefungen/browser/lohn-hinweise.mjs`, Bilder mit `KITA_BILDER=<Ordner>` |
| `browser/lohn-von-hand.mjs` | **Nicht im Gesamtlauf** — §342 die Maske „Einzelne Abrechnung von Hand" im Browser, mit einem EIGENEN Betrieb (40 Checks). Die Maske steht IM Fenster, auch auf einer Seite, die länger ist als drei Fenster (gemessen, bevor irgendetwas rollt — der erste Lauf konnte „Berechnen" nicht anklicken, weil die Maske unter dem Bildschirm lag); vorbelegt aus den Stammdaten, mit der vereinbarten Beschäftigungsart; das Ergebnis kommt vom Server (Minijob: 19,80 € Abzug, 530,20 € netto, 731,45 € beim Arbeitgeber mit den Umlagen der Kasse); wer etwas ändert, hat kein Ergebnis mehr, und eine aufgehaltene Antwort kommt nicht mehr auf den Bildschirm; wer die Person wechselt, fängt neu an, und späte Stammdaten schreiben nichts hinein; eine Pfändung: abgelehnt, mit dem Grund, ohne „Speichern"; scheitert das Speichern, bleibt die Maske offen und sagt es; solange gespeichert wird, ruht sie, und ein zweiter Klick schickt nichts noch einmal; gespeichert trägt die Zeile „von Hand", und der Satz dazu steht als erster unter ihren Hinweisen; der Lohnlauf danach sagt, dass dort eine von Hand gerechnete stand; hinter der offenen Maske den Monat gewechselt: Sie fängt neu an; ein Klick daneben schließt sie nicht, der Knopf am Ende schon; in Telefonbreite bricht kein Betrag um, und jede Beschriftung hält Abstand zum Rand |
| `browser/lohnverwaltung.mjs` | **Nicht im Gesamtlauf** — die Masken im echten Browser. Braucht Playwright: `node pruefungen/browser/lohnverwaltung.mjs` |
| `browser/massnahmen.mjs` | **Nicht im Gesamtlauf** — Maßnahmen im echten Dienstplan entscheiden. Braucht Playwright, den Rechendienst und `npm run seed:kita` |
| `desktop/huelle.mjs` | **Nicht im Gesamtlauf** — das Programm für den Rechner: welche Anlage, welche Adressen draußen bleiben, was die Seite darf. Braucht Electron und einen Bildschirm: `npm run desktop:pruefen` |
| `e-kommunikation.mjs` | Benachrichtigungen, Einspringen, Push (42 Checks). **Seit §404** an der Anmeldung eines Browsers für Mitteilungen: Nur die eigene Person — auch die LEITUNG und die Geschäftsführung melden kein Gerät für eine Beschäftigte an (das ging bis §404); zehn Adressen, die kein Browser liefert (ohne https, der eigene Rechner, ein eigener Port, Zugangsdaten, ein unbekannter oder nur ähnlich heißender Dienst), werden abgelehnt und nicht eingetragen; Schlüssel in falscher Form ebenso; höchstens zehn Geräte je Person; und eine Zeile, die an der Schnittstelle vorbei in die Tabelle kam, ist nach dem nächsten Versand entfernt. Die Geräte der Prüfung sehen jetzt aus wie aus einem Browser (bis §404: eine erfundene Adresse und zwei erfundene Wörter — die Schnittstelle nahm es an) und werden am Ende entfernt. **Prüft nicht**, dass eine unzulässige Adresse nicht AUFGERUFEN wird: Ohne die Schlüssel des Versands ruft der Server in keiner Prüfumgebung etwas auf (dazu der Wächter `push-geraete.test.ts`) |
| `e5-chat.mjs` | Nachrichten, Gruppen, wer nicht mitlesen darf |
| `f-dienstplan.mjs` | Rechenkern, Dienstwünsche, Schichttausch |
| `f5-regelpakete.mjs` | Regelpakete je Kunde, Freischaltung der Dienstplanung |
| `f6-massnahmen.mjs` | Maßnahmen entscheiden: genehmigen, ablehnen, kommentieren — und wer nicht darf |
| `f11-wunschdienste.mjs` | §293 Dienstwünsche über einen Zeitraum: abgeben, sehen, entscheiden — und ein genehmigter Wunsch steht im erzeugten Plan. Braucht den Rechendienst; ohne ihn laufen nur die Anzeige- und Entscheidungsprüfungen und sie sagt das |
| `../solver-service/test_feste_wuensche.py` | **Im Rechendienst** — §293 ein genehmigter Wunsch wird fest eingeplant, mit der Gegenprobe am selben Modell (`python3 -m pytest test_feste_wuensche.py -q`) |
| `browser/wuensche-vor-dem-planen.mjs` | **Nicht im Gesamtlauf** — §293 der Zwischenschritt vor dem Planungslauf erscheint wirklich, mit Gegenprobe ohne offenen Wunsch. Braucht Playwright |
| `browser/kita-edition.mjs` | **Nicht im Gesamtlauf** — §302 die Oberflächen der Kita-Edition: Menüpunkt nur mit Edition, die geschlossene Gruppenliste nennt den Grund und kein Kind, Telefonnummern erst nach Knopfdruck am einzelnen Kind, Abholen, Kinderakte, Fristen, Zugriffsprotokoll, der Schalter bei OKUN. Braucht Playwright; mit `KITA_BILDER=<Ordner>` legt sie Bildschirmfotos ab |
| `browser/kita-eltern.mjs` | **Nicht im Gesamtlauf** — §305–§308 der Eltern-Bereich in Telefonbreite und was die Einrichtung davon sieht: die Einladung bis zum eigenen Kind (ohne dass die Seite vorher ein Kind nennt), Eltern nie im Rahmen der Beschäftigten (auch nicht über eine von Hand eingetippte Adresse), „Ist da" → gemeldet → von der Fachkraft bestätigt, Abmelden, Abholperson mit Kennwort und Bestätigung durch die Leitung, „nicht erschienen" mit Antwort, das Konto, die Erzieherin mit eigenem Kind. **Misst, statt nur zu lesen:** den Kontrast jedes Knopfs, ob Text abgeschnitten ist, ob eine Beschriftung umbricht — jeweils mit einer Gegenprobe, dass die Messung anschlägt. Der Anlass: Die erste Fassung war grün, und auf den Bildschirmfotos standen vier Fehler (zwei Knöpfe weiß auf weiß, ein abgeschnittener Kindername, eine abgeschnittene Antwort der Eltern, ein umbrechender Knopf). Braucht Playwright; mit `KITA_BILDER=<Ordner>` legt sie Bildschirmfotos ab |
| `browser/kita-tuer.mjs` | **Nicht im Gesamtlauf** — §310–§313 die Tür im Browser, in Telefonbreite: Die Seite meldet beim Öffnen — einmal, und nur nach einem frischen Aufruf. Neu geladen, im Hintergrund, vorausgeladen, vom Telefon aus dem Speicher zurückgeholt oder nach einem Umweg über die Anmeldung von mehr als zehn Minuten meldet sie NICHTS (jeweils mit dem Blick in die Datenbank). „War ein Versehen" und sein Fenster von genau zwei Minuten. Zwei Kinder an einer Tür, die falsche Tür, ein abgeschaltetes Schild. **Ohne Netz:** Die Seite kommt aus dem Zwischenspeicher, merkt die Meldung, reicht sie von selbst nach — mit der Uhrzeit des Tippens; Abgewiesenes steht rot da und übersteht ein Neuladen; eine Anfrage, die hängt, gilt nach acht Sekunden als nicht angekommen. Auch „Meine Kinder" behält ohne Netz seine Knöpfe und schickt niemanden zur Anmeldung; beim Abmelden vergisst das Telefon die Kinder. Bei der Fachkraft: „Abholung gemeldet" ganz oben, und wenn der Meldende nicht mehr abholen darf, steht das rot da und „Abgeholt" fehlt. Das Druckblatt passt auf EINE Seite, und was nur die Leitung angeht, wird nicht mitgedruckt. Braucht Playwright und den Dienst-Arbeiter (läuft gegen `npm run dev` und gegen den Bau); mit `KITA_BILDER=<Ordner>` legt sie Bildschirmfotos ab, mit `PRUEF_SOFORT_ENDEN=1` hört sie beim ersten roten Check auf (für Gegenproben). Am Ende rechnet sie ab, ob in irgendeinem ihrer Fenster das Programm der Seite mit einer Ausnahme abgebrochen ist oder die Schnittstelle mit 5xx geantwortet hat. **Gegenprobe am 08.12.2026: 34 eingebaute Fehler, alle gefunden** |
| `browser/kita-nachweise.mjs` | **Nicht im Gesamtlauf** — §317/§318 der Reiter „Nachweise" und das Blatt der Jahresmeldung: die Monatstabelle mit Komma statt Punkt und „—" statt 0, wo etwas nicht zu ermitteln ist — mit dem Satz daneben, warum; das laufende Jahr endet heute; die Datei wird wirklich heruntergeladen; Vorschau, Festhalten und der Hinweis, wenn sich die Akten danach ändern („heute gezählt wären es 5 — die festgehaltene Meldung bleibt"); das Blatt passt auf eine Seite und nennt weder ein Kind noch, wer es festgehalten hat. Am Telefon passt die Tabelle ganz auf den Bildschirm. Und: Wer schnell erst das Haus, dann das Jahr wechselt, sieht am Ende das gewählte Haus im gewählten Jahr — auch wenn die erste Antwort zuletzt eintrifft. **Was dasteht, gehört zur Auswahl:** Solange ein anderes Haus lädt und wenn das Laden scheitert, stehen weder die Tabelle noch die Jahresmeldung des alten da — sondern „Wird geladen" oder der Grund als Satz (nie das Kennwort „offline") mit einem zweiten Versuch; nach einem geänderten Stichtag steht die alte Zahl nicht mehr da und kein Knopf, sie festzuhalten; und zeigt die Seite 3, während inzwischen 4 gezählt würden, hält „Meldung festhalten" nichts fest und sagt es. Der Browser läuft mit deutscher Umgebung (das Datumsfeld zeigt 01.03.2025). Braucht Playwright; `KITA_BILDER=<Ordner>` für Bildschirmfotos |
| `browser/kita-bedarf.mjs` | **Nicht im Gesamtlauf** — §320–§322 die Besetzungsregel und der Reiter „Personalbedarf": Ohne Regel steht kein Bedarf da, sondern der Weg zur Einstellung; das Formular gibt KEINE Zahlen vor, rechnet vor dem Speichern vor, was die Regel heißt, versteht ein Komma und sperrt den Knopf, solange etwas nicht stimmt; darunter steht, dass das nicht der Personalschlüssel des Landes ist. Die Woche als Tageskarten: Kinder, Bedarf, Plan — „reicht", „zeitweise" (mit der Uhrzeit, zu der jemand fehlt), „fehlt N" (steht niemand in der Gruppe: ein Satz statt einer Liste von Uhrzeiten) und, für Tage ohne Dienstplan, „noch kein Dienstplan" ohne ein Wort in Rot. Blättern geht von der gewählten Woche aus, auch bei schnellen Klicks; solange geladen wird und wenn das Laden scheitert, stehen nicht die Karten von vorher da. Die Standortleitung sieht die Regel und stellt sie nicht. Am Telefon passt die Karte ganz auf den Bildschirm. Braucht Playwright; `KITA_BILDER=<Ordner>` für Bildschirmfotos |
| `browser/kita-rueckblick.mjs` | **Nicht im Gesamtlauf** — §324/§325 die Karte „Besetzung im Rückblick" unter den Nachweisen: je Gruppe Tage, eingehalten, nicht, offen (die Spalte nur, wenn es sie braucht); darunter jeder Tag, an dem es nicht reichte, mit Wochentag, Gruppe und Uhrzeit — bei mehr als zwölf klappt die Liste auf, statt abzubrechen; die Annahmen als Zahl; was sich nicht zuordnen ließ, in einem gelben Kasten ÜBER der Tabelle. Ohne Regel, ohne ein bestätigtes Kind, ohne Zeitbuchungen: jeweils ein Satz statt einer Tabelle voller Nullen oder Rot. Bei jedem Monat steht, ob er GERECHNET oder FESTGESCHRIEBEN ist; ein festgeschriebener sagt, wenn heute eine andere Regel gilt; eine aufgelöste Gruppe heißt wie damals, mit dem Zusatz „aufgelöst"; ohne Regel bleibt ein festgeschriebener Monat stehen, mit dem Satz, dass keine eingestellt ist; scheidet jemand aus (wirklicher Löschlauf), steht da, dass ein Tag schon feststeht. Was dasteht, gehört zum gewählten Monat — auch wenn die Antwort spät, in falscher Reihenfolge oder gar nicht kommt; nach einem Wechsel des Jahres steht ein Monat DIESES Jahres da. Am Telefon passt die Tabelle mit fünf Spalten ganz auf den Bildschirm, und keine Uhrzeit bricht mitten im „08:00–15:00" um. Kein Kind, keine Fachkraft auf der Karte. Läuft an jedem Tag gleich (Monate in zwei Jahren wechselt sie selbst). Braucht Playwright; `KITA_BILDER=<Ordner>` für Bildschirmfotos |
| `browser/kita-gruppenbuch.mjs` | **Nicht im Gesamtlauf** — §326 das Gruppenbuch im Browser: der Reiter der Leitung (gleich nach „Heute"; geladen wird erst, wenn ihn jemand öffnet), ein vergangener Tag mit Datum in Worten, drei Zahlen und je Kind einem Schild mit einem Wort; was offen ist, in einem gelben Kasten ÜBER der Liste — je Sache ein Satz, und in ihm, was sich damit tun lässt (nicht „beides", wo es eines ist). Berichtigen, Nachtragen und „Klären" stehen am Aufenthalt und am Kind; ohne Begründung, ohne Gehzeit bleibt das Formular offen und sagt, was fehlt; steht die Besetzung des Tages fest, sagt das Formular, was die Änderung noch ändert. Notizen: der Zeilenumbruch bleibt; die Rückfrage zum Nachnamen steht im Feld, verschwindet mit dem nächsten Tastendruck und lässt sich übergehen; zurückgezogen steht da, von wem — der Text nirgends mehr. Was dasteht, gehört zum gewählten Tag und zur gewählten Gruppe — auch wenn die Antwort spät, in falscher Reihenfolge oder gar nicht kommt; ein Datum außerhalb nimmt das Feld nicht an; schließt sich das Buch, während es offen ist, geht der geladene Tag mit. **Das Monatsblatt:** ohne Rahmen der Anwendung, ein Zeichen je Tag mit Legende, Summen rechts und unten (jede Spalte nachgezählt), Wochenenden grau, die Spalten im Gleichgewicht; im Druck EINE Seite im Querformat, ohne Knöpfe und ohne Notizen — mit Haken mit ihnen. Am Telefon: nichts hängt aus dem Bild, ein langer Name bricht um, jede Zeitspanne steht in einer Zeile, das Blatt lässt sich in seinem Rahmen schieben. Die Fachkraft: das Buch zugeklappt unter der Tagesliste (ungeöffnet keine Anfrage), vierzehn Tage, kein Berichtigen; ohne Dienst zu — und der Satz spricht vom Gruppenbuch. Die Träger-Ebene wählt zuerst das Haus. Braucht Playwright; `KITA_BILDER=<Ordner>` für Bildschirmfotos |
| `browser/kita-kinderakte.mjs` | **Nicht im Gesamtlauf** — §327 die Kinderakte im Browser. **Der Abgleich** steht als EINE Zeile über der Kinderliste und lädt nichts, bevor ihn jemand aufschlägt; aufgeschlagen: der Monat beim Namen, ein Satz („drei von vier Kindern"), die Liste mit Gruppe, der Zeit darüber in Stunden und Minuten und „an 3 von 7 Tagen"; darunter, was die Liste nicht wissen kann, und dass sie keine Abrechnung ist. Verspätet, überholt oder gescheitert geladen steht nie der Monat von vorher unter dem neuen Namen — und der Grund als Satz, nicht als „offline". **Ein Tipp auf ein Kind** öffnet die Akte, die Anwesenheit aufgeschlagen in dem Monat und oben im Bild. **Der Verlauf:** die Summe in den Worten des Gruppenbuchs; je Tag Datum, „war da", Zeiten, Gruppe — und daneben, was vereinbart WAR; drei Stunden darüber sind hervorgehoben, zehn Minuten nicht; „außerhalb der Zeit" ohne Hervorhebung; ein Freitag ohne Vereinbarung; Wochenenden stehen nicht in der Liste. Aus der Kinderliste geöffnet ist der Abschnitt ZU. **Die Betreuungszeiten:** seit wann sie gelten, was früher vereinbart war; „gelten ab" vorbelegt mit heute, kein Tag in der Zukunft; ein Tag vor der letzten Änderung wird mit einem Satz abgewiesen und die Eingabe bleibt stehen; danach steht die Fassung von eben bei den früheren, mit Zeitraum. Für ein Kind ohne Zeiten gibt es das Feld nicht. **Die Auskunft:** kein Feldname und kein Wert aus der Datenbank; auf einem englisch eingestellten Gerät in New York dasselbe Blatt mit derselben Uhrzeit. **Am Telefon:** nichts ragt hinaus, ein langer Name wird gekürzt, keine Uhrzeit bricht um, die Wochentage stehen in einer Flucht, das Feld „Gruppe" zeigt den Namen. Die Träger-Ebene wählt das Haus; im Zugriffsprotokoll steht beides in Worten. Mit `KITA_BILDER=<Ordner>` Bildschirmfotos |
| `browser/kita-aktenfelder.mjs` | **Nicht im Gesamtlauf** — §328 die eigenen Felder der Kinderakte im Browser. **Bevor es Felder gibt:** Am Knopf beim Kind steht „Kontakte und Telefonnummern", die Akte hat keinen Abschnitt, und die Leitung liest, WER Felder anlegt. **Der Träger legt an:** Das Formular stellt beide Fragen mit ihren Folgen; vorbelegt ist die vorsichtige Antwort. Die Rückfrage bietet BEIDE Antworten an und ersetzt solange den Knopf zum Speichern; ein geänderter Name nimmt sie weg, und sie kommt für den neuen wieder; „Es ist eine" setzt den Haken und fragt nach der Grundlage, „Es ist keine" legt an. Ohne Vorschrift bleibt das Formular offen und sagt, was fehlt. **Die Leitung füllt die Akte:** alle Felder in der Reihenfolge des Anlegens; neben jedem, wer es sieht und worauf es beruht; je Art das passende Eingabefeld; das Feld für den Tag der Einwilligung nur dort, wo es gebraucht wird, und der Hinweis erst, wenn etwas eingetragen ist. Ohne den Tag: abgewiesen, das Feld hervorgehoben, NICHTS gespeichert; ohne Netz: ein Satz statt „offline". Nach dem Speichern steht im Formular, was gespeichert IST (der Text ohne seine Leerzeichen); eine halb getippte Angabe übersteht das Speichern der Stammdaten. Nach dem Ende der Betreuung kein Formular, am letzten Tag schon. **Die Kinderliste:** Wird der Filter umgestellt, während die erste Liste lädt, und kommt deren Antwort zuletzt, steht trotzdem die gewählte da. **Die Fachkraft am Telefon:** Am Knopf steht, dass mehr dahinter liegt als Nummern; danach die Angaben für die Gruppe — und keine andere, weder Grundlage noch Tag. **Ändern und Streichen:** Das Formular zeigt, was gespeichert ist (die Möglichkeiten eine je Zeile, Grundlage und Vorschrift), sperrt, was feststeht, und sagt warum; Streichen fragt mit der Zahl der Kinder; bei fünfundzwanzig Feldern steht statt „Feld anlegen", warum (bei vierundzwanzig nicht). Scheitert das Laden, steht der Grund da, mit einem zweiten Versuch. **Wenn ein anderer schneller war:** Streicht der Träger ein Feld, während die Akte offen ist, sagt die Akte beim Speichern, was geschehen ist, das Feld ist verschwunden, das Getippte der anderen Felder steht noch da, und der zweite Versuch gelingt; ist ein Feld schon gestrichen, das jemand in der Liste ändern oder streichen will, schließt sich das Formular, die Liste lädt neu und eine Meldung sagt warum. Und die letzte Anfrage zählt auch in der Liste der Felder: angelegt und gleich darauf gestrichen, die Antwort auf die erste Abfrage kommt zuletzt — es steht da, was gilt. **Am Telefon:** nichts ragt hinaus, die Knöpfe stehen UNTER dem Feld, der Tag der Einwilligung UNTER dem Eintrag. Mit `KITA_BILDER=<Ordner>` Bildschirmfotos |
| `browser/kita-termine.mjs` | **Nicht im Gesamtlauf** — §346 die Termine im Browser. **Die Leitung:** Der Reiter steht hinter dem Gruppenbuch — danach die Abstimmungen (§349), dann die Kinder; die Maske öffnet ganz im Fenster und ist deckend (gemessen — auf einem Bild schien die Seite durch); eine Eingabe, die nicht geht, bleibt mit ihrem Grund und allem Eingegebenen stehen; der Termin steht danach mit Zeit, Ort, Art und Gruppe in der Liste. Der Nachname eines Kindes: Die Maske fragt nach, eine Änderung am Text nimmt die Frage zurück, „Trotzdem speichern" speichert. Die Serie steht mit fünf Tagen da; „Dieser Tag fällt aus" streicht genau diesen durch (gemessen am Schriftbild); **„Bearbeiten" an der dritten Zeile zeigt den ERSTEN Tag der Serie** — nicht den angeklickten. „Nur Team" steht an der Zeile; „Löschen" fragt nach, „Abbrechen" lässt stehen. Beim Träger: die Auswahl des Hauses, das Haus an jeder Zeile, und die neue Maske fragt nach dem Haus. Am Telefon passt die Maske. **Die Fachkraft** (Telefon, nicht im Dienst): die nächsten fünf Termine und ein Knopf für alle, kein einziger Knopf zum Ändern. **Die Eltern** (Telefon): vier Dinge in der Leiste (seit §349 mit „Abstimmungen"), in EINER Reihe; „Termine" zeigt, was das Kind betrifft, mit „für Mia", ohne Gruppennamen und ohne den Termin nur für das Team; der ausgefallene Tag steht durchgestrichen; die Leiste verdeckt die letzte Zeile nicht |
| `browser/kita-abstimmungen.mjs` | **Nicht im Gesamtlauf** — §349 die Abstimmungen im Browser (118 Checks), in einem EIGENEN Haus mit drei Gruppen, vier Kindern, einer Leitung, einer Mutter (zwei Kinder) und einem Vater (eines davon). **Die Leitung baut zusammen:** Der Reiter steht gleich hinter den Terminen; die Maske öffnet ganz im Fenster und ist deckend; eine Frage mit „Ja"/„Nein" steht schon da; eine zweite Frage mit drei Möglichkeiten, mehreren Kreuzen, freiwillig und „nur bei ‚Ja' auf Frage 1" — und in der Datenbank steht genau das. Ein zu kurzer Titel bleibt mit seinem Grund in der Maske, und die Meldung verschwindet mit der Berichtigung (sie blieb zuerst stehen — gesehen auf dem Bild dieser Prüfung). **Der Nachname eines Kindes** im Text: Die Maske fragt nach, jede Änderung nimmt die Rückfrage zurück, „Trotzdem speichern" legt an. **Die Mutter am Telefon:** vier Einträge in der Leiste, an „Abstimmungen" ein Punkt mit „2 warten auf Ihre Antwort" für Vorlesende; je Abstimmung eine Karte, je Kind ein Formular; die Abstimmung der Bärengruppe fragt nur für das Kind in dieser Gruppe; keine Gruppennamen, keine anderen Kinder, keine Zahlen. Die Folgefrage erscheint mit „Ja" und verschwindet mit „Nein"; jede Zeile zum Ankreuzen ist 44 Pixel hoch (gemessen). Senden ohne Kreuz nennt die Pflichtfrage — am richtigen Kind. Gesendet steht die Antwort in Worten da, in der Datenbank ohne das wieder Abgewählte. **Auf 320 Pixeln Breite** passt „Abstimmungen" in seine Spalte (gemessen — mit 11 Pixeln Schrift allein ragte es um einen Pixel hinaus). **Der Vater** sieht die Antwort als die „einer anderen sorgeberechtigten Person", ändert sie (es bleibt EINE je Kind, die Folgeantwort fällt mit „Nein" weg), „Abbrechen" lässt alles stehen, „Zurücknehmen" fragt erst nach; das andere Kind der Mutter sieht er nicht. **Die Leitung sieht die Antworten:** Zahl, Auszählung (auch die Balken sind gemessen), je Kind Gruppe und Antwort, die Quelle; sie trägt ein, nimmt zurück (mit Rückfrage: bei einer Antwort der Eltern steht da, dass sie nicht benachrichtigt werden) — und im Zugriffsprotokoll steht dafür EIN Eintrag je Öffnen, keiner je Handgriff. **Mit Antworten** sind Fragen und Gruppen in der Maske gesperrt, der Titel lässt sich trotzdem ändern (die Stelle, an der in §348 der Vergleich der Fragen jede Änderung abgelehnt hatte). **Nach dem letzten Tag** steht bei den Eltern „Beendet", kein Formular, kein Knopf; die Leitung trägt noch ein, und bei den Eltern steht das als Eintrag der Einrichtung. **Ohne Netz** bleibt das Kreuz im Formular und es steht da, dass es nicht ging. **Meldet der Browser „wieder im Netz" und das Auffrischen scheitert trotzdem** (hergestellt: Das Netz bleibt aus, der Seite wird „online" gemeldet), bleibt das Formular mit dem Kreuz stehen, darüber „Stand von vorhin" — es verschwand zuerst hinter der Fehlermeldung, gefunden an einem Check, der in einem von zehn Läufen rot war; geht das Auffrischen durch, ist die Meldung weg. Dann geht die Antwort durch — und mit der letzten fehlenden geht der Punkt in der Leiste aus, ohne Seitenwechsel. **Lehnt der Server das Auffrischen ab** (hergestellt: dem Kunden wird die Edition für einen Augenblick genommen), verschwindet der Stand von vorhin; „Noch einmal versuchen" bringt die Karten zurück. (Abfangen lässt sich die Anfrage in dieser Prüfung nicht: Sie läuft über den Service Worker, an dem `route` vorbeigeht.) **Löschen** nennt die Zahl der Antworten, die mitgehen. **Eine aufgelöste Gruppe:** Liste und Maske sagen es; wer nur den Titel berichtigt, macht daraus NICHT stillschweigend eine Abstimmung für das ganze Haus; mit Absicht entfernt, gilt sie für alle. **Der Träger mit mehreren Häusern** wählt das Haus über der Liste und in der Maske; wechselt er es in der Maske, stehen die Gruppen des neuen Hauses da, und ein Kreuz an einer Gruppe wandert nicht mit; beim Ändern steht das Haus als Text da. Dazu: die Leitung am Telefon (Liste, Antworten, Maske im Fenster), kein Fehler im Browser, keine Beanstandung von React. `KITA_BILDER=<Ordner>` schreibt acht Bilder. |
| `browser/kita-heimweg.mjs` | **Nicht im Gesamtlauf** — §351 der feste Heimweg und die Geburtstage im Browser (65 Checks; acht davon aus §357, drei aus §404: zwei Meldungen stehen über der Akte, die zweite über ihrem Kreuz — der erste Klick auf die Stelle nimmt die Meldung weg, der zweite schließt die Akte), in einem EIGENEN Haus mit einer Gruppe, fünfzehn Kindern, einer Leitung und einer Mutter. **Ohne einen Heimweg beim Träger** steht weder „Wer geht wann" da noch der Satz über einen fehlenden Eintrag. **Die Akte:** Die Zeilen sind die Betreuungstage des Kindes (ohne Betreuungszeiten Montag bis Freitag); Uhrzeit, Art und Hinweis stehen erst mit dem Haken da; darunter steht in Worten, was nach dem Speichern gilt; ohne Uhrzeit bleibt der Grund stehen und die Eingaben auch; ein Eintrag an einem Tag ohne Betreuung behält seine Zeile, mit dem Satz dazu — der Satz geht mit dem Haken (er blieb zuerst stehen); nach dem Ende der Betreuung gibt es kein Formular. **„Wer geht wann":** zuerst fünf, „Alle 8 zeigen" und „Weniger zeigen"; die fällige Zeile ist hervorgehoben; ein Hinweis mit 120 Zeichen steht umbrochen da, nicht abgeschnitten. **Die Uhr:** Die Prüfung stellt die Uhr des Browsers 31 Minuten vor — ein Kind wird fällig, OHNE dass die Liste abgerufen wird (gezählt am Zugriffsprotokoll), ein späteres nicht; nach dem nächsten Abruf gilt wieder die Uhrzeit des Servers. **Das Blatt:** Bei „allein" für heute ist „… geht allein" die erste Antwort; bei „wird abgeholt" bleibt der kleine Knopf mit dem Satz darunter; „Es ist erst … — vereinbart ist …"; der Satz ist keine Sperre. **Geburtstage** über der Liste, an der Zeile, auf dem Blatt und in der Übersicht der Leitung (vierzehn Tage, der fünfzehnte nicht) — und nirgends auf der Seite ein Geburtsdatum. **Am Telefon (390 Punkte):** nichts ist breiter als der Bildschirm, die Akte steht ganz im Fenster — und GEMESSEN ist, dass in jeder Auswahl das gewählte Wort und im Hinweisfeld der Platzhalter ganz zu lesen sind. Die erste Fassung schnitt „wird abgeholt" ab; gesehen auf dem Bild, nicht in der Prüfung — die las den Wert, und der stimmt auch abgeschnitten. **Eltern:** die Woche in Worten, nichts zum Antippen; ohne Heimweg kein Abschnitt. Am Ende: Keine Seite hat einen Fehler geworfen, React hat nichts beanstandet. **Was sie nicht prüft:** die Liste über den Dienst einer Fachkraft (sie öffnet sie als Leitung); dass von mehr als fünf fälligen Kindern alle dastehen (das halten die Modultests fest — im Browser ist das fällige Kind immer auch das früheste); ein echtes Telefon. **§357 — die Akte ändert sich, während sie offen ist:** Im Hintergrund wird das „geht allein" zurückgenommen (so, wie es die Erklärung der Eltern tut); die Leitung speichert von ihrer alten Abschrift aus — abgewiesen, der Tag steht NICHT wieder in der Akte; darunter steht, was die Akte jetzt hält, „Speichern" ist gesperrt, das Getippte steht noch; „Neu einlesen" ersetzt die Zeilen, danach geht das Speichern. Und: Lädt die Akte aus einem ANDEREN Grund nach (Stammdaten gespeichert), steht der Hinweis da, bevor jemand den Heimweg speichert, und die Zeilen sind nicht stillschweigend ersetzt. NICHT gezeigt: dass der Abschnitt hinter dem gesperrten Knopf die Fassung schickt, mit der er gefüllt wurde (React verwirft den Klick auf einen gesperrten Knopf; das hält der Wächter). Gegenproben: `gegenproben/s351.py`, Runde `hwb`, und `gegenproben/s357.py`, Runde `fb` |
| `browser/kita-erklaerung.mjs` | **Nicht im Gesamtlauf** — §360 die Seite der Leitung zur Erklärung der Eltern im Browser (66 Checks), in einem EIGENEN Haus mit einer Gruppe, zehn Kindern, einer Leitung, einer Mutter und einem Vater; die Eltern erklären über ihre Schnittstelle (ihre eigene Seite prüft `browser/kita-eltern-erklaerung`, §361). **Die Übersicht** nennt GENAU die Kinder, über deren Erklärung zu entscheiden ist — die älteste zuerst, mit „· schon entfallen" (und dem Leerzeichen davor), ohne Inhalt; nicht das Kind ohne Erklärung, nicht das mit beendeter Betreuung. **Die Akte** zeigt, wer unterschrieben hat (getippt und geführt), den Satz WÖRTLICH wie im Zugang der Mutter, und Tag für Tag, was sich ändert: anders, bleibt, entfällt, neu — „darf damit allein gehen" nur dort, wo es zutrifft. **Übernehmen** fragt nach, wo ein Kind neu allein ginge („Abbrechen" schickt nichts), schickt die Fassung mit, und danach liest der Abschnitt „Fester Heimweg" von selbst neu ein — außer dort ist getippt: Dann bleibt das Getippte stehen, mit dem Hinweis aus §357. **Ablehnen** geht nicht ohne Satz; die rote Meldung verschwindet mit dem Tippen; „Doch nicht" verwirft den Satz nicht; die Mutter liest ihn ohne die Leerzeichen am Rand. **Zwei Zugänge:** Hat der andere Elternteil davor etwas anderes erklärt, steht es da — nicht, wenn sich derselbe Zugang berichtigt. **Wenn sich inzwischen etwas geändert hat:** Ein zweites Gerät trägt einen Tag ein → 409, der Tag bleibt, der Vergleich steht NEU da, die Meldung bleibt; vom neuen Stand aus geht es. Die Mutter zieht zurück → der Kasten verschwindet, die Meldung bleibt. Die Mutter ERSETZT ihre Erklärung, während die Leitung den Satz zum Ablehnen tippt → unter der neuen steht ein leeres Feld, nicht der alte Satz, und die Meldung sagt dazu, dass darunter die Erklärung steht, die JETZT wartet (nur dann — nicht, wenn dieselbe weiter wartet oder keine mehr). **Am Telefon** (390 Punkte): nichts über den Rand, der lange Hinweis ganz, die Knöpfe hoch genug. Zehn Bilder. NICHT gezeigt: ein echtes Telefon; dass die Erfolgsmeldung HINTER dem Dialog liegt und von ihm beschnitten wird (gesehen auf den Bildern, steht unter §355). Gegenproben: `gegenproben/s360.py`, Runde `lb` |
| `browser/kita-eltern-erklaerung.mjs` | **Nicht im Gesamtlauf** — §361 die Seite der Eltern zur Erklärung des Heimwegs im Browser (72 Checks), in einem EIGENEN Haus mit einer Gruppe, fünf Kindern, einer Leitung, einer Mutter und einem Vater; am Telefon (390 Punkte), zuletzt am Rechner. **Was die Mutter findet:** In JEDER Karte steht der Abschnitt „Fester Heimweg" — was gilt (oder dass kein fester Heimweg eingetragen ist und das Kind an die übergeben wird, die abholen dürfen), die zuletzt entschiedene Erklärung (die Ablehnung mit dem Satz der Einrichtung), der Knopf „Heimweg erklären"; der alte Satz „ändern kann es nur die Einrichtung" steht nirgends mehr. **Erklären in zwei Schritten:** erst die Woche (ein angehakter Tag heißt zuerst „wird abgeholt", nicht „geht allein"; ohne gültige Uhrzeit ist „Weiter" gesperrt), dann die Unterschrift — der Satz steht da, Wort für Wort, BEVOR ein Name getippt ist, und die Woche lässt sich dort nicht mehr ändern. Ein fremder Name → abgewiesen, ohne Fehlversuch fürs Kennwort; ein falsches Kennwort → abgewiesen, das Feld ist danach LEER; „Woche ändern" leert Namen und Kennwort (sie standen unter dem Satz von vorhin). Der Satz, der bei der Erklärung liegt, ist Wort für Wort der von vor der Unterschrift. **Was sofort gilt:** Nimmt die Mutter ein „allein" zurück, steht das vor der Unterschrift am Tag und als Satz, in der Bestätigung und im Kasten der wartenden Erklärung; in der Datenbank ist der Tag sofort weg, der Rest wartet. Zurückziehen (ohne Kennwort) bringt ihn nicht zurück, und das steht da — nur dort, wo etwas entfallen ist. **Berichtigen:** Das Formular geht von der EIGENEN wartenden Erklärung aus und sagt, dass sie ersetzt wird; es wartet immer genau eine. **Zwei Zugänge:** Der Vater sieht die Erklärung der Mutter mit ihrem Namen und ohne den Knopf zum Zurückziehen; sein Formular geht von der AKTE aus, nicht von ihrer Erklärung; mit ihrem Namen kann er nicht unterschreiben. **Die Leitung entscheidet:** übernommen → oben steht die neue Woche; abgelehnt → der Satz der Einrichtung steht da. **Was getippt ist, bleibt:** beim Nachladen im Hintergrund; ohne Netz (das Formular bleibt offen, „Kein Netz — die Erklärung ist NICHT eingereicht", nichts ist gespeichert); und ändert die Einrichtung inzwischen die Akte, rechnet der Vergleich mit dem NEUEN Stand — die Bestätigung nennt, was der SERVER als entfallen meldet, auch wenn das Formular nichts davon wusste. **Kommt die Anfrage an, die Antwort aber nicht**, steht NICHT da, es sei nichts eingereicht — sondern, dass es nicht feststeht und woran man es sieht; nach dem Schließen zeigt die Seite die wartende Erklärung. Am Schluss: die Liste dessen, was von beiden Seiten wirklich hinausging, das Protokoll, und kein Fehlversuch bleibt liegen. Acht Bilder. NICHT gezeigt: ein echtes Telefon (dass ein iPhone bei 16 Pixeln nicht hineinzoomt, ist die bekannte Regel — gemessen ist die Schriftgröße); dass von den zwei Anfragen des Nachladens nur die zweite scheitert, und dass ein Kind aus der Antwort verschwindet, während sein Formular offen ist (beides halten Wächter am Quelltext). Gegenproben: `gegenproben/s361.py`, Runde `elb` |
| `browser/kita-einwilligungen.mjs` | **Nicht im Gesamtlauf** — §367 die Seite der Leitung zu den Einwilligungen im Browser (86 Checks), in einem EIGENEN Haus mit zwei Gruppen, drei Kindern, einer Leitung, einer Fachkraft, einer Mutter und einem Vater; die Eltern antworten über ihre Schnittstelle (ihre Seite gibt es noch nicht). **Der Reiter** steht hinter den Abstimmungen; die leere Liste sagt, wozu es Themen gibt und dass hier niemand für die Eltern antworten kann. **Anlegen:** die Maske im Fenster, zwei Felder und ein Haken („Die Gruppe sieht, ob eingewilligt ist" — seit §369, er beginnt ungesetzt; bis dahin stand hier „kein Haken, der noch nichts bewirkte"); ein Titel, den es schon gibt, und einer nur aus Leerzeichen bleiben mit dem Grund in der Maske (in der Sie-Form); steht ein Nachname im Thema, fragt sie nach. **Ändern:** unverändert gespeichert geht nichts an den Server; bessert eine zweite Leitung inzwischen den Text, bleibt ihre Besserung, wenn hier nur der Titel geändert wird (geschickt wird genau ein Feld). **Je Kind:** ein Nein genügt, ein Nein nach einem Ja heißt „widerrufen", wer keinen Zugang hat und für wen niemand sorgeberechtigt ist, steht da; der Filter zählt und lädt nicht nach; „Kinder ansehen" steht einmal im Zugriffsprotokoll, die Liste gar nicht; außer Filter und „Schließen" hat die Ansicht keinen Knopf. **Veraltete Liste:** kommt eine Antwort, während die Maske offen ist oder „Löschen" noch dasteht, steht der Satz des Servers da, und die Liste lädt neu. **Beenden** fragt vorher (Abbrechen ändert nichts); danach „beendet am", keine Zahlen, je Kind „beendet" — und nicht mehr, wer noch antworten könnte. **Löschen** nur ohne Antworten. **Der Träger** wählt das Haus (mit einem Thema im anderen Haus als Gegenprobe); ein neues Thema bringt das GEWÄHLTE Haus mit, nicht das erste der Liste. **Die Fachkraft** kommt nicht heran (403), und auf ihrer Seite steht davon nichts. **Am Telefon:** nicht breiter als der Bildschirm, der Satz oben hat seine Zeile für sich, die Ansicht der Kinder steht im Fenster. Gegenproben in `s367.py`: `esm` 15 (Modultests und Wächter), `esb` 36 (im Browser) |
| `browser/kita-eltern-einwilligungen.mjs` | **Nicht im Gesamtlauf** — §368 die Seite der Eltern zu den Einwilligungen im Browser (99 Checks), in einem EIGENEN Haus mit einer Gruppe, drei Kindern (Anna mit Mutter und Vater, Ben und Dora nur mit der Mutter — bei Dora ist ihr Name am Zugang nicht lesbar), einer Leitung, einer Mutter und einem Vater. **Wonach gefragt wird:** ohne Themen steht bei keinem Kind etwas; mit Themen der gelbe Kasten in der Karte des Kindes (nach dem festen Heimweg, vor „Wer abholen darf"), oben der Hinweis mit Verweis je Kind, der zum Abschnitt springt. **Einwilligen:** erst der Text, dann der Satz — BEVOR etwas getippt ist; ohne Namen oder Kennwort lässt sich nichts absenden; „Zurück" leert beide; ein fremder Name ist 400 mit dem Satz des Servers und kostet keinen Fehlversuch, ein falsches Kennwort ist 401, leert das Kennwortfeld und ZÄHLT als Fehlversuch (das ist der Gegenbeweis für jedes „kostet keinen"); danach genau EIN Ja in der Datenbank, die Leitung sieht es, mitgegangen ist die Fassung. **Nicht einwilligen und widerrufen** ohne Namen und Kennwort, hinaus geht weder das eine noch das andere; der Widerruf heißt Widerruf. **Ein Nein genügt:** das Nein des Vaters steht VOR der Unterschrift der Mutter da, und die Meldung danach sagt „trotzdem nicht eingewilligt"; der Vater sieht nur Anna, bei ihm ist nichts offen, antworten kann er trotzdem. **Unterschrieben wird, was gelesen wurde:** ändert die Leitung den Text und lädt die Seite neu, tauscht das Fenster den Text NICHT unter dem Namen aus, sondern sperrt die Antwort und bietet den neuen Text an (Name und Kennwort leer); ohne Nachladen sagt es der Server — 409 auch mit falschem Kennwort, also vor der Kennwortprüfung und ohne Fehlversuch —, und die Seite lädt von selbst; ein inzwischen beendetes Thema lässt nur „Schließen". **Ohne Namen am Zugang** kein Feld, das Nein geht. **Kein Netz:** das Fenster übersteht ein gescheitertes Nachladen, „NICHT gespeichert" steht nur da, wo es feststeht. **Am Telefon:** Breite, 44 Pixel, Kontrast, Lage des Fensters (gemessen, WENN ES STEHT — es blendet ein), 16 Pixel in den Feldern. **Ein Funkloch im falschen Augenblick** (zweite Sitzung ohne Offline-Helfer): „Wird gespeichert …" mit gesperrten Knöpfen und einem Kreuz, das nicht schließt; die Antwort, die ankommt, deren Bestätigung aber nicht, heißt „steht nicht fest" und steht nach dem Neuladen da; lassen sich nur die Einwilligungen nicht laden, steht das bei jedem Kind — und geschieht das, während ein Fenster offen ist, bleibt es stehen, mit dem getippten Namen. Braucht den laufenden Server. Gegenproben: `s368.py`, Runden `eem` (14) und `eeb` (35). |
| `browser/kita-gruppe-einwilligungen.mjs` | **Nicht im Gesamtlauf** — §369 „Die Gruppe sieht, ob eingewilligt ist" im Browser (73 Checks; seit §371 misst sie auch die Zeile zum Aufklappen des Textes — sie war in §369 24 Punkte hoch, gemessen waren nur die beiden Knöpfe), in einem EIGENEN Haus mit zwei Gruppen, drei Kindern, einer Leitung, einer Fachkraft mit Dienst, einer Mutter und einem Vater. **Die Leitung:** der Haken in der Maske beginnt ungesetzt und geht beim Anlegen mit; wird nur er geändert, geht genau dieses eine Feld hinaus; in der Zeile fragt „Für die Gruppe freigeben" vorher (der Knopf ist nicht rot, „Abbrechen" tut nichts), „Der Gruppe nicht mehr zeigen" fragt nicht; beides geht auch nach der ersten Antwort; ist das Thema inzwischen beendet, steht der Satz des Servers da, und die Liste lädt neu. **Die Fachkraft am Telefon:** über den Notausgang steht statt des Knopfes, warum es den Stand so nicht gibt (keine Anfrage, keine Protokollzeile); eingestempelt der Knopf (44 Pixel) — die Tagesliste zu laden lädt den Stand NICHT mit; das Fenster nennt die Uhrzeit des Stands, genau das freigegebene Thema, „eingewilligt" und „nicht eingewilligt" mit den Kindern der Gruppe, den Text zugeklappt, und weder Mutter noch Vater; jedes Öffnen und jedes Nachladen ist genau EINE Anfrage und eine Zeile im Zugriffsprotokoll. **Der Stand ist der von jetzt:** ein Nein bei geschlossenem Fenster steht beim nächsten Öffnen da, „neu laden" im Fenster zeigt die neue Antwort, zurück in der App lädt das offene Fenster von selbst; nimmt die Leitung die Freigabe zurück, steht „kein Thema freigegeben" da (nicht im Protokoll), und der Knopf verschwindet mit dem nächsten Laden der Liste; stempelt die Fachkraft aus, steht der Satz des Servers da — und NICHT mehr die Liste von eben. **Kein Netz** (zweite Sitzung ohne Offline-Helfer): „Kein Netz …" und keine überholte Liste; während geladen wird, steht kein Kind da. **Die Leitung unter „Heute":** derselbe Knopf in der aufgeklappten Gruppe, je Gruppe ihr Stand, ihr Öffnen im Protokoll. **Die Eltern:** der Satz „Die Fachkräfte der Gruppe sehen, ob … — nicht, wer geantwortet hat" steht bei einem freigegebenen Thema im Fenster, bei einem anderen nicht, und nach einer Freigabe bei offenem Fenster, sobald die Seite neu geladen hat. **Gezählt werden die Anfragen der SEITE:** Wo der Offline-Helfer läuft, sieht der Browser jede zweimal (die der Seite und seine Weitergabe). Braucht den laufenden Server. Gegenproben: `s369.py`, Runden `egm` (36, Wächter) und `egb` (30) |
| `browser/kita-akte-einwilligungen.mjs` | **Nicht im Gesamtlauf** — §371 „Die Einwilligungen in der Akte des Kindes" im Browser (39 Checks), in einem EIGENEN Haus mit einer Gruppe, fünf Kindern, einer Leitung, einer Mutter und einem Vater. Der Abschnitt steht in der Akte nach den Erklärungen zum Heimweg; je Thema, was gilt und woraus — die Antworten, die zählen, offen, die früheren zugeklappt; der Text mit seinen Absätzen; wer nicht geantwortet hat und wer es ohne Zugang nicht kann; ein beendetes Thema zuletzt, mit „beendet am" und offen stehender Antwort; nach dem Ende der Betreuung nur der Nachweis. Der Abschnitt hat NICHTS zum Antippen außer dem Aufklappen und schickt keine eigene Anfrage. Er sagt, von wann sein Stand ist: Die Prüfung stellt die Uhr des Browsers zehn Minuten vor, damit eine Zeile vom ersten Öffnen nicht aussieht wie eine von jetzt. Am Telefon: nichts ragt über den Rand (gemessen werden Kästen UND Schrift), jede Zeile zum Aufklappen ist 44 Punkte hoch. Vier Bilder. **Nicht prüfbar:** ein echtes Telefon, Tastatur und Vorleseprogramm. **Hält als Ausgangslage fest, was nicht gebaut ist:** Die offene Akte lädt nicht von selbst neu (§373). Gegenproben: `s371.py`, Runde `eab` |
| `browser/kita-eltern-mitteilungen.mjs` | **Nicht im Gesamtlauf** — §379 „Die Seite, auf der Eltern die Mitteilungen aufs Telefon einschalten" im Browser (50 Checks), in einem EIGENEN Haus mit zwei Kindern, einer Mutter und einer Leitung, die auch Mutter ist. **Der Mitteilungsdienst ist im Browser NACHGESTELLT** — die Erlaubnis und die Frage danach, die Anmeldung beim Dienst, in der Antwort von `GET /api/eltern/push` die zwei Felder „eingerichtet" und „Schlüssel", eine Probe-Antwort, ein Service Worker, der sich Zeit lässt, und eine Auskunft des Servers, die sich Zeit lässt; alles andere ist echt, auch die Zeilen in der Tabelle und die Sätze des Servers. Die Prüfung bricht als Erstes ab, wenn der Server Schlüssel für Mitteilungen hat: So kann sie nie einen echten Dienst erreichen. Ohne Schlüssel steht nichts da; mit Schlüssel oben die Einladung, unten die Karte; „Nicht jetzt"; die verweigerte Erlaubnis; Einschalten mit dem Schlüssel des SERVERS und genau einer Zeile; Wiedererkennen nach dem Neuladen; ein anderes Gerät in der Liste und von hier ausgeschaltet; die Probe mit dem Satz des Servers; Ausschalten ohne Abmelden beim Dienst; Wiedereinschalten mit der Anmeldung, die schon da war; der Schlüsselwechsel; die Ablehnung des Servers (unbekannter Dienst, schon fünf Geräte); Abmelden schaltet das Gerät aus; die Mitarbeiterin mit Kind; ein Browser, der es nicht kann, und ein iPhone im Browser; der späte Service Worker — und dass die Knöpfe gesperrt sind, solange die Seite den Stand liest. Am Telefon (390 und 320 breit): nichts ragt hinaus (Kästen UND Schrift), jeder Knopf 44 hoch. Neun Bilder. **Nicht prüfbar:** dass auf einem Telefon etwas ankommt, ein echtes iPhone, die Frage eines echten Browsers nach der Erlaubnis. Gegenproben: `s379.py`, Runde `emb` |
| `browser/kita-gruppengeraet.mjs` | **Nicht im Gesamtlauf** — §383 die Seite des Gruppengeräts (`/geraet`) im Browser (99 Checks), mit Tablet-Maßen (820 × 1180) und in einem EIGENEN Haus mit zwei Gruppen, zwei Fachkräften mit PIN, einer Leitung und drei Kindern. **Die Uhr der Seite wird gestellt** (`page.clock`): Fünf Minuten vergehen in einem Sprung; die Uhr des Servers läuft dabei normal weiter — wo es auf seine Frist ankommt, stellt die Prüfung sie in der Tabelle. **Der Dienst im Browser ist abgeschaltet** (`serviceWorkers: 'block'`); dass er keine Antwort der Kita-Edition aufhebt, hält ein Wächter in `kita-geraeteseite.test.ts` fest. Koppeln (das Feld für den Code, der halbe und der falsche Code, der Keks: für Skripte unlesbar, nur für diese Seite); die Namen und die PIN (Ziffern am Bildschirm und über die Tastatur, die falsche PIN mit dem Satz des Servers, zweimal im selben Augenblick getippt = EINE Anfrage und EIN gezählter Versuch, der Hinweis auf falsche Versuche); die Liste am Gerät (nur die eigene Gruppe, das Protokoll mit Person und Gerät, eine Buchung unter dem Namen der Fachkraft); „Fertig" (von Hand, und neu laden, während offen ist: Die Liste steht wieder da — aber „still", nichts ist verlängert, erst die erste Berührung zählt wieder); „Fertig" ohne Netz (sofort zu, der Merker im Browser, die Auskunft „offen" öffnet nicht, auch nach einem Neuladen nicht, das Sperren wird nachgeholt); fünf Minuten nach der letzten Berührung (kein Lebenszeichen ohne Berührung, eines je halbe Minute, die Ansage in der letzten halben Minute, von selbst gesperrt — und dem Server gesagt); Aufwecken ist keine Berührung (die Abdeckung, auch über einem offenen Kinderblatt; die Liste lädt still; die Seite rechnet danach mit der Frist des Servers, aufgeweckt wie neu geladen); zwei Fenster auf einem Tablet; die PIN ruht; der Server antwortet nicht (503 lässt die Namen stehen, 403 zeigt den Satz, ohne Netz „Keine Verbindung", von selbst wieder nach einer Viertelminute); die Leitung schaltet das Gerät aus. Am Ende, über den ganzen Lauf: Jede Anfrage trug den Kopf des Geräts, „still" ging nie eine Buchung hinaus, kein Weg war verwehrt, kein Fehler der Seite. Acht Bilder. **Sieben Lehren:** (1) Eine Einzelheit, die WARTET, kostet Zeit: `text()` wartet bis zu einer halben Minute auf sein Element — steht das in der Einzelheit eines Checks, der gerade prüft, dass es NICHT da ist, läuft die Uhr der Seite so lange weiter, und die Checks danach werden rot. Für „nicht da" zählen (`anzahl`), nicht lesen. (2) `antwortAuf` nimmt die erste Antwort auf einem Weg. Lief dort noch eine Anfrage von vorher (die Seite sieht nach manchem Schritt von selbst nach), gehört die Antwort nicht zu dem, was der Check auslöst — ein Check war so nach drei grünen Läufen einmal rot. Der Helfer wartet deshalb erst, bis keine Anfrage mehr unterwegs ist. (3) Ein Helfer lebt nicht von einer Fähigkeit, die eine Gegenprobe wegnimmt: `sperrbild()` lud neu und tippte dann blind „Fertig" — ohne „Neuladen öffnet wieder" wäre die Prüfung abgebrochen statt an dem Check rot zu werden, der es nennt. (4) Checks, die über den ganzen Lauf zusammenfassen, werden nie als erste rot; ihre Gegenproben laufen in einer eigenen Runde OHNE „endet am ersten roten Check" (`ggz`), und gefunden heißt dort: Der genannte Check ist unter den roten. (5) Wie die Kontakte eines Kindes angelegt werden, stand in einer anderen Prüfung — zweimal geraten statt nachgesehen, zweimal zwei rote Checks. (6) Wer nur ansieht, was am Ende dasteht, übersieht, was dazwischen zu sehen war. Im Entwicklungsmodus baut React jede Seite zur Probe zweimal auf; die Seite fragte dabei zweimal nach dem Stand, und die zweite Antwort stellte richtig, was die erste falsch machte. Zwei Gegenproben zum ersten Lesen nach dem Laden blieben so unbemerkt: `X234` (nach „Fertig" ohne Netz öffnet ein Neuladen die Liste — für einen Augenblick, dann schloss die zweite Antwort sie wieder) und `X250` (nach einem Neuladen rechnet die Seite mit vollen fünf Minuten — die zweite Antwort setzte die Frist richtig). Zweierlei geändert: Die Seite räumt beim Abbauen ab, sodass beim Laden EINE Auskunft gilt, im Entwicklungsmodus wie im fertigen Bau (Wächter und `X095`); und der Check fragt, ob seit dem Neuladen IRGENDETWAS von der Liste geholt wurde, nicht nur, welcher Bildschirm dasteht. Die Lehre stand in dieser Datei schon (§379, weiter unten) — beim Schreiben dieser Prüfung nicht angewandt. (7) „Kein weiteres in derselben halben Minute" muss die halbe Minute auch vergehen lassen: Der Check wartete 0,6 Sekunden; mit einem Abstand von EINER Sekunde statt dreißig stimmten alle Zahlen trotzdem (`X239`). Er stellt die Uhr jetzt zwanzig Sekunden vor, bevor er zählt. **Nicht prüfbar:** ein echtes Tablet (ob es beim Abdunkeln des Bildschirms der Seite Bescheid gibt, die Bildschirmtastatur, ein Kiosk-Browser) und die Seite zusammen mit dem Dienst im Browser. Gegenproben: `s383.py`, Runden `ggb` (`X201`–`X262`, davon drei mit ZWEI Eingriffen) und `ggz` (`X301`–`X303`). |
| `browser/kita-geraete-leitung.mjs` | **Nicht im Gesamtlauf** — §385 die Gruppengeräte auf der Seite der Leitung und die Karte für die eigene PIN im Browser (99 Checks), mit DREI Fenstern — Leitung am Rechner, Fachkraft am Telefon (390 × 844), Tablet (820 × 1180) — in ZWEI EIGENEN Häusern mit drei Gruppen, zwei Fachkräften, einer Leitung, einem Zugang des Trägers und einem Kind. Ohne Gerät (nichts von PINs, auch bei der Fachkraft nicht); ein Gerät anlegen (abgeschickt wird, was das Formular zeigt; das Blatt mit Code, Frist und Adresse; der Code steht nur dort, neu geladen ist er fort); das Tablet verbindet sich (die Seite sieht in elf Sekunden zweimal nach, das Blatt zeigt von selbst „verbunden", danach sieht sie nicht mehr nach); die Fachkraft legt ihre PIN fest (die Zeile ganz unten; Felder mit Zifferntastatur und Punkten, die KEINE Passwortfelder sind; was die Regeln nicht durchlassen, geht nicht hinaus; die Eingabetaste = EINE Anfrage; danach sind die Felder leer, und in der Tabelle steht ein Siegel); mit dieser PIN geht das Tablet auf, und die Leitung liest „gerade entsperrt", sobald sie auf die Seite zurückkommt; PIN entziehen und die eigene löschen (jeweils mit Rückfrage — abgebrochen geht nichts hinaus); ein neuer Code für ein verbundenes Gerät, ein Code, der am Server abläuft, der Knopf auf dem Blatt; ausschalten; zwei Häuser mit dem Zugang des Trägers (erst eine Gruppe wählen, dann das Haus wechseln — abgeschickt wird die Gruppe, die das Feld ZEIGT); das Zugriffsprotokoll nennt das Gerät; das Blatt zählt die Frist selbst mit (die Uhr des Browsers läuft vor, die des Servers nicht). Am Ende, über den ganzen Lauf: kein Fehler der Seiten, kein Weg des Tablets von den Seiten der Leitung und der Fachkraft, nichts ragt über den Rand, kein Fehlversuch. Neun Bilder. **Die Fenster stehen in einer fremden Zeitzone — einer, in der gerade ein anderer TAG ist als in Berlin** (Kiritimati, wo schon morgen ist, oder Pago Pago, wo noch gestern ist; die Prüfung wählt beim Start, was passt, und hält als Ausgangslage fest, dass es stimmt): Was die beiden Karten als Uhrzeit oder Datum zeigen, soll die Zeit von Berlin sein, nicht die des Rechners — das zeigt sich nur auf einem Rechner, der woanders steht. Mit einer festen Zone wie New York wäre die Uhrzeit immer eine andere, das Datum aber nur sechs Stunden am Tag. **Fünf Lehren:** (1) Gegen einen Entwicklungsserver wird eine Liste, die beim Aufbau der Seite lädt, zweimal geholt — und was der Server dabei aufschreibt (hier: eine Zeile im Zugriffsprotokoll), steht zweimal da. Erste Fassung: „genau eine Zeile" — rot, mit zwei richtigen Zeilen. Verglichen wird mit der Tabelle, nicht mit einer Zahl im Kopf. (2) Ein Bild der ganzen Seite ist bei einer langen Einstellungsseite 9000 Pixel hoch und zeigt nichts: Die Bilder zeigen die Karte (`bild(datei, auswahl)`). (3) Der Fall, um den es geht, muss HERGESTELLT werden: „Abgeschickt wird, was die Felder zeigen" prüfte zuerst nur Felder, die niemand angefasst hatte. Ein Fehler, der die Wahl von vorhin abschickt statt der gezeigten, wäre daran nicht aufgefallen (beim Schreiben der Gegenprobe `Y363` gesehen, bevor sie lief). Jetzt wählt die Prüfung erst eine Gruppe und wechselt dann das Haus. (4) Der Läufer der Gegenproben steht auf Berliner Zeit und gibt sie an Tests, Prüfungen und den Browser weiter: „Uhrzeit des Rechners statt der von Berlin" fiel im ersten Durchgang an keinem Test auf (`Y010`, `Y011`). Wer eine Zeitzone festhalten will, stellt sie selbst um — der Test mit `process.env.TZ`, die Browser-Prüfung mit `timezoneId`. (5) Jeder Handgriff an der Seite (`click`, `fill`, `selectOption`, `press`) trägt `.catch(() => {})`: Fehlt das Element, soll der Check danach rot werden, nicht die Prüfung abbrechen — sonst endet eine Gegenprobe mit einem Absturz statt an dem Check, der den Fehler nennt. |
| `browser/kita-listenstand.mjs` | **Nicht im Gesamtlauf** — §359 die offene Gruppenliste, die von selbst erfährt, dass sich etwas geändert hat, im Browser (82 Checks), mit DREI Fenstern — Fachkraft am Telefon (390 × 844), Leitung am Rechner, Tablet (820 × 1180) — in einem EIGENEN Haus mit einer Gruppe und fünf Kindern. **Die Uhr der Seite wird gestellt** (`clock.fastForward`): Niemand wartet eine halbe Minute. **Am Telefon:** Alle halbe Minute geht EINE Abfrage nach dem Stand hinaus und kein Abruf der Liste; im Zugriffsprotokoll steht davon nichts. Bucht jemand anderes, steht es eine halbe Minute später da, ohne dass jemand tippt — und DIESER Abruf steht im Protokoll. **Die Knöpfe ruhen:** Mit der neuen Liste nehmen sie gut eine halbe Sekunde lang keinen Tipp an (mitgeschrieben in der Seite, an den Zeilen, am Knopf zum Durchzählen und im offenen Blatt) — und vorher, solange die Liste geholt wurde, waren sie frei. Ein offenes Kinderblatt bleibt stehen, mit dem, was getippt war. **Im Hintergrund** wird nicht gefragt; zurück im Vordergrund lädt die Liste wie bisher. Wacht das Telefon auf, während der Takt anläuft, wird die Liste EIN Mal geholt, nicht zweimal. **Eine Störung der Abfrage** (500, 404, kein Netz) wirft die Liste nicht hinaus, und nach einem gescheiterten Abruf der Liste fragt sie weiter. **Zwei Antworten in verkehrter Reihenfolge:** Kommt die ältere zuletzt, überschreibt sie die jüngere nicht. **Ausgestempelt** schließt sich die Liste von selbst und fragt dann nicht weiter; der Knopf zum Notausgang, der dann dort steht, wo eben das erste Kind stand, ruht denselben Augenblick. **Durch den Notausgang geöffnet**, fragt sie MIT ihm — sonst lüde sie alle halbe Minute neu, und jedes Mal stünde eine Zeile „Notausgang" mehr im Protokoll. **Am Rechner der Leitung** zählt die Übersicht über der Liste mit — bei einer Änderung, nicht bei jeder Abfrage; zugeklappt fragt die Liste nicht weiter. **Am Gruppen-Tablet** geht die Abfrage still hinaus: Nach fünf Minuten ohne Berührung sperrt das Tablet, obwohl die Liste die ganze Zeit gefragt hat. Die Regel „nicht erschienen" ist im Haus dieser Prüfung AUS — sonst zählte sie um die Uhrzeit des Hauses herum einen Abruf mehr, als sie ausgelöst hat |
| `browser/kita-chip.mjs` | **Nicht im Gesamtlauf** — §392 der Chip in der Kinderakte und am Tablet der Gruppe im Browser (50 Checks), mit ZWEI Fenstern — Leitung am Rechner, Tablet (820 × 1180) — in einem EIGENEN Haus mit einer Gruppe und drei Kindern. **Ein Lesegerät wird nachgestellt:** alle Tasten in EINEM Zug, vier Tausendstelsekunden auseinander, am Ende Enter; ein Mensch tippt mit 120. **In der Akte:** ins Feld geklickt, die Nummer „eingelesen", Enter schickt ab — abgeschickt wird die Nummer, wie der Server sie kennt, und NICHT „ersetzen", wenn in der Akte kein Chip stand; danach steht da, worauf sie endet und seit wann (Datum von Berlin), und die Nummer selbst nirgends. Sieben Zeichen: der Satz dazu, hinaus geht nichts. Der Chip eines anderen Kindes: die Absage des Servers, die Nummer bleibt im Feld. „Ersetzen" schickt „ersetzen" mit; „Wegnehmen" fragt nach (abgebrochen geht nichts hinaus). **Inzwischen hat jemand anderes einen Chip zugewiesen:** 409 „hat_schon", überschrieben ist nichts, die Akte zeigt den Chip — und wer jetzt „ersetzen" wählt, findet seine Nummer noch im Feld. **Am gesperrten Tablet:** Der Chip geht still an den Server, das Tablet sagt „Angemeldet" und bleibt gesperrt; kein Name, keine Nummer auf dem Bildschirm; nach vier Sekunden ist die Meldung fort; derselbe Chip noch einmal: „schon angemeldet"; ein unbekannter: das Tablet sagt es. **Ein Chip ist keine PIN:** vorgehalten, während das PIN-Feld offen ist — keine Ziffer im Feld, kein Entsperren, kein Fehlversuch. **Eine PIN ist kein Chip:** zwei Ziffern von Hand stehen im Feld, der Rest blitzschnell mit Enter entsperrt. **Am offenen Tablet:** in der Zeile „mit dem Chip gemeldet", darüber „Mit dem Chip gemeldet · 2", im Blatt „hat sich … mit dem Chip angemeldet" und unter „Heute" „mit dem Chip, unbestätigt" — nirgends „Eltern" (gelesen am Text der Seite, nicht am Bild: die Überschrift steht in Großbuchstaben da); die Fachkraft bestätigt. Ein Chip am offenen Tablet steht eine halbe Minute später von selbst in der Liste. **Ein Chip ist keine Berührung:** Alle halbe Minute wird einer vorgehalten, niemand tippt — das Tablet sperrt trotzdem. **Die Tastatur gehört weiter den Menschen:** die PIN Ziffer für Ziffer mit Enter, und „Fertig" mit der Eingabetaste gedrückt |
| `browser/kita-verbandbuch.mjs` | **Nicht im Gesamtlauf** — §396 bis §398 Vorfälle und Erste Hilfe im Browser (57 Checks), mit DREI Fenstern — das Telefon der Fachkraft (390 × 844, mit gestellter Uhr), das Tablet der Gruppe (820 × 1180), der Rechner der Leitung — in einem EIGENEN Haus: die Liste, bevor etwas festgehalten ist (der Knopf „Verbandbuch" sagt es; die Liste selbst fragt nie nach dem Verbandbuch; jedes Öffnen eine Zeile im Zugriffsprotokoll); das Formular im Blatt des Kindes (die Uhrzeit vorbelegt, beim Arzt NICHTS vorgewählt; leer oder ohne Arzt abgeschickt steht der Fehler am Feld, und es geht nichts hinaus; die Meldung geht, sobald die Eingabe geändert ist; abgeschickt wird, was im Formular stand, und nichts dazu; bei „Arzt: ja" bleibt die Erinnerung an die Unfallanzeige stehen, bis jemand „Verstanden" tippt); der Hinweis an der Zeile des Kindes (dass, wann, ob offen — nicht, was geschah) und die Zahl auf dem Knopf; das Fenster „Verbandbuch" (der Inhalt Wort für Wort, nachtragen, „Die Eltern sind informiert", zurückziehen nur mit Begründung — der zurückgezogene Eintrag ohne Inhalt und ohne Knöpfe; die Liste stimmt danach); am Tablet die Kollegin (über das Gerät: lesen, nachtragen, festhalten — aber kein Knopf zum Zurückziehen); und dass eine zweite offene Liste nach einer halben Minute von selbst zeigt, was am Tablet festgehalten wurde, ohne nach dem Verbandbuch zu fragen; **in der Kinderakte (§397)** die Leitung: der Abschnitt „Erste Hilfe" (die Akte selbst fragt nicht nach dem Verbandbuch), alles zu einem Kind (gefragt wird nach dem KIND, und so steht es im Zugriffsprotokoll), der Knopf zum Zurückziehen auch am fremden Eintrag, und das Nachtragen für gestern (das Feld für den Tag, die Uhrzeit geht mit dem Tag, abgeschickt wird der Tag — der Eintrag steht als nachgetragen da). Dazu: nichts ragt aus der Breite des Telefons, und was angetippt wird, ist mindestens 44 Punkte hoch. **Das Verbandbuch eines Hauses (§398):** bei den Nachweisen steht nur der Verweis (der Reiter selbst holt das Buch nicht, und im Protokoll steht bis zum Öffnen nichts); das Blatt zeigt genau die Einträge des Hauses in dem Jahr, den ältesten zuerst, den zurückgezogenen ohne Inhalt; im Druck fehlen Knopf, Jahre und der Hinweis für den Bildschirm, und vier Einträge passen auf EINE Seite A4; ein Jahr, aus dem nichts mehr aufbewahrt wird, zeigt den Satz des Servers. Acht Bilder und das Druckbild als PDF (`KITA_BILDER=…`) — das PDF, weil nur es zeigt, wo die Seite umbricht. NICHT hier: wer was darf (`az-kita-vorfall.mjs`), ein echtes Telefon oder Tablet, ein echter Drucker. |
| `browser/dialoge.mjs` | §345/§355 Dialoge am laufenden Programm (9 Checks), ohne eigenen Zustand: Am Inhalt der Seite bleibt nach dem Einblenden kein `transform` zurück, und ein fester Kasten im Inhalt deckt genau das FENSTER — auch 2500 Punkte weit unten auf einer langen Seite (bis §399 hing jeder solche Dialog an der Seite statt am Fenster); eine Maske geht als Dialog auf, der Fokus liegt in ihr, Escape schließt sie, der Fokus geht zurück auf den Knopf. Ein Bild. NICHT hier: die Nachfrage vor dem Löschen (am Quelltext: `dialoge.test.ts`). |
| `browser/kita-teilnahme.mjs` | **Nicht im Gesamtlauf** — §353 die Teilnehmerliste eines Termins im Browser (68 Checks), in einem EIGENEN Haus mit zwei Gruppen, fünf Kindern, einer Leitung, einer Fachkraft und einer Mutter. **Die Maske** fragt „Wer teilnimmt" (vorbelegt „alle") und sagt bei „nur ausgewählte Kinder", dass die Kinder NACH dem Speichern angekreuzt werden. **Nach dem Anlegen geht die Teilnehmerliste von selbst auf:** die Kinder des Hauses nach Gruppen (genau diese fünf), keines angekreuzt; angekreuzt ist noch nichts gespeichert; „Liste speichern" schreibt genau die Angekreuzten; „Abbrechen" speichert NICHTS (Gegenprobe: abgewählt UND gespeichert). An jedem Tag der Serie steht die Zahl und der Knopf „Teilnehmerliste", am Fest für alle keins von beiden. **Zurück auf „alle":** Die Maske warnt, bevor gespeichert ist, mit der Zahl der Kinder; zurückgestellt ist die Warnung weg; gespeichert ist die Liste gelöscht — und nur diese. **Löschen:** Der Dialog sagt, dass die Liste mitgeht — am Termin für alle nicht. **Die Tagesliste der Gruppe:** oben „wer geht heute wohin" mit Zeit, Ort und den Namen der Kinder DIESER Gruppe; das abgemeldete Kind steht nicht bei den Namen, die Zahl steht dabei; dasselbe an der Zeile des Kindes und auf seinem Blatt — beim Kind ohne Liste nichts, in der anderen Gruppe kein Block; fällt der Tag aus, steht nichts da (Gegenprobe: findet er doch statt). **Am Telefon (390 Punkte):** GEMESSEN ist, dass Block und Zeilen nicht abgeschnitten sind — die Zeile am Kind war zuerst einzeilig mit drei Punkten, gesehen beim Schreiben der Prüfung; die Teilnehmerliste steht ganz im Bildschirm. **Die Fachkraft** liest die Zahl — kein Knopf, auf der ganzen Seite kein Name eines Kindes. **Eltern:** „Mia nimmt teil" an allen fünf Tagen, am Fest „für Mia"; keine Zahl, kein anderes Kind; von der Liste genommen, ist die AG verschwunden. Am Ende: Keine Seite hat einen Fehler geworfen. **Was sie nicht prüft:** die Tagesliste über den Dienst einer Fachkraft (sie öffnet sie als Leitung); ein Haus mit hundert Kindern; ein echtes Telefon. Gegenproben: `gegenproben/s353.py`, Runde `tnb` |
| `browser/kita-elternpost.mjs` | **Nicht im Gesamtlauf** — §354 die Nachricht an die Eltern im Browser (46 Checks), in einem EIGENEN Haus mit zwei Gruppen, fünf Kindern, einer Leitung und einer Mutter. **Der Haken** „Eltern eine E-Mail schicken" steht an der Maske für einen neuen Termin, ist AUS, und darunter steht, was in der Nachricht steht und dass sie sich nicht zurückholen lässt; ohne „Eltern sehen diesen Termin" gibt es ihn nicht, bei „Nur ausgewählte Kinder" steht stattdessen der Hinweis auf die Teilnehmerliste, beim ÄNDERN gibt es ihn nicht. **Speichern:** ohne Haken trägt die Anfrage nichts, und die Meldung heißt nur „Termin angelegt"; mit Haken sagt sie im selben Satz, was daraus wurde (ein Konto / niemand hat einen Zugang), und im Protokoll steht der Versand. Haken gesetzt und danach „Eltern sehen …" herausgenommen: Die Anfrage trägt ihn nicht. **Die Meldung selbst:** Sie steht OBEN RECHTS im Fenster (16 Punkte vom Rand, höchstens 384 breit), nichts liegt darüber, nichts ist abgeschnitten; die mit dem Satz zur E-Mail steht nach fünf Sekunden noch (die gewöhnliche ist dann weg), und ihr Kreuz schließt sie. **Der Haken nimmt eine Rückfrage zum Namen nicht zurück** (ein anderes Feld schon). **Abstimmung** und **Teilnehmerliste** ebenso — dort „kein Kind neu auf die Liste gekommen" statt „niemand hat einen Zugang", der Haken ist beim nächsten Öffnen wieder aus, und eine AG, die die Eltern nicht sehen, bietet ihn nicht an. **Auf dem Telefon** (390 Punkte): Haken und Text nebeneinander, nichts läuft hinaus, die Meldung von Rand zu Rand. Ihr Aufbau (Haus, Kinder, Konten, Anmelden) ist aus `kita-teilnahme.mjs` übernommen. **Was sie NICHT sieht:** die E-Mail selbst, einen gescheiterten Versand (er lässt sich am laufenden Programm nicht auslösen — den Satz dazu halten die Modultests fest) und ein echtes Telefon |
| `browser/zuschlagsuebersicht.mjs` | **Nicht im Gesamtlauf** — §329 die Zuschlagsübersicht im Browser, mit einem EIGENEN Betrieb (die Seite zeigt der Geschäftsführung alle Häuser; im Beispielbetrieb hinge die Fußzeile an den Daten des Tages). **Was dasteht:** der halbe Cent aus drei Tagen (8,48 €), einer, den die alte Rundung abrundete (1,28 €), zwei Zuschlagsarten (2,58 + 5,33 = 7,91 €, nicht 7,92) und zwei Regeln EINER Art (Zellen 2,83 € und 2,83 €, Summe 5,65 € wie in der Abrechnung) — in der Tabelle, in der Fußzeile (jede Spaltensumme ist die Summe der Zellen darüber, die Gesamtsumme die Summe der Summen rechts) und in der Datei „Übersicht". **Die letzte Anfrage gewinnt:** zweimal schnell den Monat gewechselt, die Antwort auf den ersten Wechsel kommt zuletzt — es steht da, was zur Überschrift gehört; solange eine Antwort aussteht, steht vom alten Monat nichts da, auch kein Knopf für eine Datei. **Ein Fehler sieht aus wie ein Fehler:** ohne Netz, bei einem Fehler des Servers, beim Kennwort `offline` und bei einer Wartungsseite steht der Grund da und ein zweiter Versuch — nicht die Zeilen des Monats davor und nicht „keine Zeiterfassungsdaten". Kommt die Prüfung der Übergabe nicht zustande, sagt die Seite das. Am Ende steht in KEINER Tabelle mehr etwas von dem Betrieb (gefragt wird jede Tabelle mit einer Spalte `customerId`). Mit `KITA_BILDER=<Ordner>` Bildschirmfotos |
| `g1-dsgvo.mjs` | Auskunft, Löschkonzept, Sperre statt Löschung |
| `g2-dsgvo-dokumente.mjs` | Anmeldeschutz, Verarbeitungsverzeichnis, Maßnahmen |
| `h-funde.mjs` | Funde melden, bewerten, freigeben, nachfragen |
| `h2-fundelauf.mjs` | Der Zugang für den stündlichen Lauf und seine Grenzen |
| `h3-behebung.mjs` | Was der Lauf selbst beheben darf — und was nie |
| `h4-rueckmeldung.mjs` | Der Kanal zu OKUN und was der Melder zu hören bekommt |
| `i-nachweise.mjs` | Pflichtnachweise und Vertragsfristen: Katalog, Sichtbarkeit, Ablauf |
| `i2-bem.mjs` | Eingliederungsmanagement: Schwelle, Verfahren, wer es nicht sehen darf |
| `i3-anforderung.mjs` | Nachweise anfordern: einreichen, nachfragen, abnehmen |
| `i4-belehrung.mjs` | Belehrungen: verteilen, bestätigen, was der Beleg trägt |
| `j-recruiting.mjs` | Stellen, Karriereseite, Bewerber — und die Tür ohne Anmeldung. Dazu die Sperre gegen eine Flut: zehn Bewerbungen je Stunde und Verbindung, die elfte wird nicht mehr angesehen. Jeder Lauf kommt von seiner eigenen Verbindung (§319) — sonst war der zweite Gesamtlauf binnen einer Stunde rot |
| `k-website.mjs` | Die öffentliche Website: Startseite, Funktionen, Kontaktformular — und was ohne Anmeldung hereinkommt |

## Eine neue Prüfung schreiben

```js
import { pruefer, login, hole, sende, zuruecksetzen, pruefMonate } from './helfer.mjs'

const { check, bilanz } = pruefer()
const gf = await login('gf@rheinblick-reha.de')

// Ausgangszustand herstellen — sonst besteht die Prüfung nur einzeln
await zuruecksetzen(gf, pruefMonate(jahr, monat))

check('Was geprüft wird, in einem Satz', bedingung, 'Zusatzinfo bei Fehlschlag')

process.exit(bilanz() ? 1 : 0)
```

**Drei Regeln, die aus Fehlern entstanden sind:**

1. **Jede Prüfung stellt ihren Ausgangszustand selbst her.** Beim ersten Lauf
   aller Nachweise hintereinander sind drei von zwölf fehlgeschlagen — nicht
   weil das Programm falsch war, sondern weil sie sich gegenseitig Zustand
   hinterlassen haben. Eine Prüfung, die nur einzeln besteht, ist kein
   Sicherheitsnetz.

2. **Nichts wird gezählt, was gedeckelt sein kann.** Eine Prüfung verglich die
   Zahl der Nachrichten im Postfach vorher und nachher — das Postfach zeigt aber
   nur die letzten 30. Verglichen wird jetzt die neueste Kennung.

3. **Zu jeder Fähigkeit gehört die Gegenprobe.** Wer etwas darf, ist die Hälfte.
   Die andere Hälfte ist: kann eine fremde Leitung das auch? Kann ein
   Mitarbeiter das für einen Kollegen?

**Und eine vierte, die den Läufer betrifft (§303):** Die letzte Zeile oben —
`process.exit(bilanz() ? 1 : 0)` — ist keine Förmlichkeit. Sieben Prüfungen
endeten mit einem bloßen `bilanz()`. Der Läufer las damals nur den
Fehlercode, und so stand eine von ihnen zwei Monate lang mit „✓ 9/11" im
Gesamtlauf, darunter „keine Prüfung fehlgeschlagen". Der Läufer wertet
seither zusätzlich die Bilanz selbst: Wer weniger Checks besteht, als er hat,
ist durchgefallen, gleich mit welchem Code er endet.

Dieselbe Prüfung zeigt auch, was Regel 1 nicht ausdrücklich sagt: **Der
Kalender ist auch ein Zustand.** Sie hing daran, dass im laufenden Monat
schon gestempelt worden war, und schlug in den ersten Tagen jedes Monats
fehl. Was eine Prüfung vom Datum oder von der Uhrzeit braucht, stellt sie
selbst her (eine Buchung anlegen) oder rechnet es relativ zu „jetzt"
(`aa-kita-edition` legt seine Dienste um die Uhr des Servers herum an).

**Zwei Nachträge dazu (§319), beide am 08.12.2026 im selben Gesamtlauf
gefunden — und beide Male war am Programm nichts falsch:**

- **„Relativ zu jetzt" muss für JEDE Tageszeit stimmen, nicht für die, zu der
  es auffiel.** `b5-stempelgrund` hatte nach einem roten Nachtlauf einen
  festen Bezugspunkt bekommen: „der letzte 14-Uhr-Zeitpunkt, der vorbei ist".
  Das heilte die Nacht und machte den Mittag kaputt — die Stempeluhr nimmt
  nur Zeitpunkte an, die höchstens 24 Stunden zurückliegen, und „gestern
  14 Uhr minus drei Stunden" ist ab 11 Uhr älter. Die Prüfung schlug jeden
  Tag von 11 bis 15 Uhr an. Wer einen Zeitpunkt wählt, rechnet die
  Bedingungen für den ganzen Tag durch — als Check in der Prüfung selbst,
  mit der Gegenprobe, dass die alte Wahl durchfällt.
- **Auch der Server von eben ist ein Zustand.** `j-recruiting` schickte acht
  Bewerbungen ohne Absender; der Eingang lässt zehn je Stunde und Verbindung
  zu und zählt im Speicher des Servers. Der zweite Gesamtlauf binnen einer
  Stunde war rot. Auf GitHub ist der Server für jeden Lauf neu — deshalb
  fiel es dort nie auf. Eine Prüfung, die nur beim ERSTEN Mal besteht, ist
  so wenig ein Sicherheitsnetz wie eine, die nur allein besteht.

**Ein dritter Nachtrag (§325), wieder ohne Fehler am Programm:**

- **Der Endzustand einer Prüfung ist der Ausgangszustand der nächsten — auch
  ein Vermerk.** `ag-kita-rueckblick` stößt den täglichen Lauf der
  Kita-Edition an und stellte am Ende, der Ordnung halber, den Vermerk „der
  Lauf war heute da" zurück. Damit war der Lauf für die NÄCHSTE Prüfung
  wieder fällig. Er hängt am ersten Aufruf der Übersicht und läuft im
  Hintergrund: In `ad-kita-nachweise` kam er mitten in die Einrichtung, fand
  ein Kind, dessen Betreuung geendet hatte und an dem noch kein Aufenthalt
  hing, und räumte es weg — der Aufenthalt, der gleich darauf angelegt wurde,
  gehörte zu niemandem mehr und überstand jedes Aufräumen, das über das Kind
  sucht. 29 rote Checks, und danach jeder Lauf rot. Daraus drei Dinge:
  „Aufräumen" heißt nicht „zurückstellen" — ein Endzustand darf dem Nachfolger
  keine Arbeit hinterlassen, die im Hintergrund losläuft. Wer Daten anlegt,
  die ein Hintergrundlauf anfassen würde, wartet vorher, bis der Lauf durch
  ist (`tageslaufAbwarten` in `helfer.mjs`). **Das gilt auch für
  Elternkonten** — der Lauf entfernt jedes, an dem kein Kind hängt: Die
  Browser-Prüfung der Abstimmungen legte ihre Konten VOR dem ersten Aufruf
  der Übersicht an und verlor auf einer frischen Datenbank den Vater (§349,
  nachgezogen dort, bei den Terminen und an der Tür; sieben
  Schnittstellen-Prüfungen stehen noch aus, §352). Und aufgeräumt wird auch über
  das Haus und die Gruppe, nicht nur über das Kind — sonst bleibt liegen, was
  sein Kind verloren hat.

**Und eine fünfte, für die Prüfungen im Browser (§305–§308):** Was auf der
Seite STEHT, ist nicht, was man SIEHT. Die erste Fassung von
`browser/kita-eltern.mjs` war grün — sie las den Text der Seite und zählte
Elemente. Auf den Bildschirmfotos standen vier Fehler: zwei Knöpfe in Weiß
auf Weiß, der Name eines Kindes mit „…" abgeschnitten (an der Stelle, an der
die Fachkraft bestätigt, welches Kind vor ihr steht), die Antwort der Eltern
abgeschnitten, ein Knopf, dessen Beschriftung umbrach. Text steht auch dann
im Dokument, wenn die Darstellung ihn nicht zeigt. Deshalb:

- **Die Bildschirmfotos ansehen**, bevor eine Oberfläche als fertig gilt
  (`KITA_BILDER=<Ordner>`). Das ersetzt keine Prüfung — aber die Prüfung
  ersetzt es auch nicht.
- **Messen, was sich messen lässt**: den Kontrast von Schrift und Grund
  (`unlesbar`), ob ein Element breiter ist als sein Platz (`abgeschnitten`),
  in wie vielen Zeilen eine Beschriftung steht (`zeilen`). Und zu jeder
  Messung die Gegenprobe, dass sie anschlägt — eine Messung, die nie etwas
  findet, sieht genauso aus wie eine Seite ohne Fehler.

**Noch einmal dieselbe Lehre, beim Gruppenbuch (§326):** Die erste Fassung von
`browser/kita-gruppenbuch.mjs` war beim ERSTEN Lauf grün, 95 von 95 — und auf
den Bildschirmfotos standen sechs Dinge, die nicht stimmten. Drei davon waren
Fehler am Programm: Unter „Das Gruppenbuch ist geschlossen" stand „Die
Gruppenliste öffnet sich nur im Dienst" (die Prüfung hatte nur nach der
Überschrift gefragt); über der Liste stand „Beides lässt sich unten
berichtigen", auch wenn nur EINES offen war; und für eine nie bestätigte
Meldung der Eltern stimmte der Satz gar nicht — „Berichtigen" änderte ihre
Uhrzeit, bestätigt war sie danach so wenig wie vorher. Eine Prüfung findet,
wonach sie fragt. Ein grüner erster Lauf ist deshalb kein Ergebnis, sondern
der Anlass hinzusehen — und wer nach einem Text fragt, fragt nach dem GANZEN
Satz, nicht nach dem Wort, an dem man ihn wiedererkennt.

**Und bei der Kinderakte (§327) — drei Dinge, die keine Messung fand, weil
nichts hinausragte:** `browser/kita-kinderakte.mjs` maß am Telefon, ob etwas
über den Rand steht. Das tat nichts — und auf dem Bildschirmfoto brach eine
Uhrzeit nach dem Strich um, standen die Wochentage nicht in einer Flucht und
war im Feld „Gruppe" nur noch der Pfeil zu sehen. „Passt auf den Bildschirm"
und „sieht richtig aus" sind zwei Fragen; für die zweite hilft nur hinsehen,
und danach für jedes Gefundene eine eigene Messung (bricht ein Text um: liegen
seine Stücke auf verschiedenen HÖHEN — nicht: aus wie vielen Stücken besteht
er; die erste Fassung zählte die Stücke und hielt jede Uhrzeit für umbrochen).
Dieselbe Prüfung ließ für „die Akte ist bis zur Anwesenheit gerollt" die
obere HÄLFTE des Fensters gelten und war grün; die Zahl daneben (343 Pixel)
sagte, dass die Seite nur halb gerollt war. Eine Schwelle, die man nicht
begründen kann, ist keine.

**Eine Gegenprobe muss den alten Fehler wiederherstellen — ganz (§327).** Die
Wochentage am Telefon standen aus DREI Gründen schief (der Name durfte
schrumpfen, die Uhrzeiten waren starr, der Abstand war breit). Die Gegenprobe
nahm erst einen zurück, dann zwei — beide Male stand trotzdem alles in einer
Flucht, und „nicht gefunden" sah aus wie eine Lücke in der Prüfung. Bevor man
einer Prüfung eine Lücke bescheinigt, rechnet man nach, ob der eingebaute
Fehler überhaupt einer ist.

**Eine sechste, aus der Tür (§312):** Ein Werkzeug, das die Prüfung
bequemer macht, kann das Programm verändern, das geprüft wird. Um das
Zwei-Minuten-Fenster nicht abwarten zu müssen, lag die gestellte Uhr des
Prüfwerkzeugs nahe. Sie ersetzt aber auch `performance` — und daran liest die
Seite an der Tür ab, ob ein Aufruf ein frischer Tipp war. Mit gestellter Uhr
meldete die Seite gar nicht mehr; die Prüfung hätte ein anderes Programm
geprüft als das, was Eltern benutzen. Stattdessen laufen jetzt nur die LANGEN
Fristen der Seite schneller, und die Prüfung schreibt mit, welche Frist die
Seite gestellt hat (`SCHNELLE_FRISTEN` in `browser/kita-tuer.mjs`).

Und dieselbe Lehre wie in §305–§308, noch einmal bestätigt: Die erste grüne
Fassung dieser Prüfung hatte sechs Dinge übersehen, die auf den
Bildschirmfotos standen — unten leuchtete an der Tür „Konto" als aktiver
Reiter; ohne Netz stand groß „Mia ist gemeldet", obwohl nur gemerkt war;
unter „Ben ist gemeldet" stand einen Augenblick lang „Ist noch nicht da";
zwei dunkle Kästen sagten untereinander fast dasselbe; in der Liste der
Leitung stand „Gruppe Gruppe 1"; und das Druckblatt hatte eine leere zweite
Seite. Für jedes gibt es jetzt einen Check.

**Eine siebte, ebenfalls aus der Tür:** Gegen den fertigen Bau prüfen, nicht
nur gegen `npm run dev`. Die Browser-Prüfung der Tür war im Entwicklungsmodus
grün und fand gegen den Bau einen Fehler, der dort unsichtbar bleibt: Kam das
Netz zurück, galt für einen Augenblick „Netz da, aber noch niemand
angemeldet" — und der Eltern-Bereich schickte genau dann zur Anmeldung. Im
Entwicklungsmodus sind die Bilder langsamer, der Augenblick fiel nie in eines.
Und wer dabei Server und Prüfung aus zwei Verzeichnissen startet: Prüfungen,
die eine Datei des Servers verändern (`anmelden-und-auffrischen` schreibt in
`public/sw.js`), müssen aus dem Verzeichnis laufen, aus dem der Server liest —
sonst ändern sie die falsche Datei und melden einen Fehler, den es nicht gibt.

**Und eine Warnung zu Gegenproben mit eingebauten Fehlern:** Ein Fehler, der
MEHR löscht als das Programm (statt weniger zu prüfen), löscht es wirklich.
Die Gegenprobe „beim Entfernen gehen ALLE Konten" hat am 08.12.2026 in der
Entwicklungsdatenbank das Testkonto der Leitung von Kita Sonnenschein
gelöscht; die nächsten drei Gegenproben scheiterten daran, nicht an ihrem
eigenen Fehler, und mussten wiederholt werden (`npm run seed` stellt das
Konto wieder her). Solche Gegenproben gehören gegen eine Wegwerf-Datenbank.

**Einen Tag später noch einmal — trotz dieser Warnung (§328).** Fünf
Gegenproben der Art „wird ein Träger entfernt, gehen die Einträge ALLER
Träger" liefen am 09.12.2026 wieder gegen die Entwicklungsdatenbank und haben
dort drei Tabellen ganz geleert (frühere Betreuungszeiten, Notizen im
Gruppenbuch, festgeschriebene Tage). Verloren ging nur, was Prüfungen und der
tägliche Lauf dort hinterlassen hatten — aber eine Warnung, die man beim
Schreiben der Liste nicht vor Augen hat, schützt nicht. Deshalb jetzt als
Handgriff, nicht als Vorsatz: Wer einem Löschbefehl die Bedingung NIMMT
(`deleteMany({})`, ein `where` ohne den Träger), markiert die Gegenprobe, und
der Läufer weigert sich, sie gegen eine Datenbank zu fahren, die nicht
`therapie_ci_…` heißt.

**Zwei Schlösser an einer Tür (§328).** „Nur die Träger-Ebene legt Felder an"
steht im Programm zweimal: in der Rolle, die das Tor verlangt, und in
`nurTraeger`. Die Gegenprobe, die EINES der beiden öffnet, bleibt grün — zu
Recht, die Leitung eines Hauses kommt weiterhin nicht durch. Das ist weder
eine Lücke der Prüfung noch ein Fund; es ist eine Gegenprobe, die nichts
fragt. Gefragt wird mit BEIDEN offen (und die fällt auf). Wer „nicht gefunden"
liest, sieht zuerst nach, ob hinter der geöffneten Tür noch eine steht. (Mit
der Sperre kam dasselbe noch einmal: Ein Feld wird vor der Sperre gesucht und
unter ihr wieder — „das Feld eines fremden Trägers lässt sich ändern" muss
alle drei Stellen öffnen.)

**Eine Prüfung soll durchfallen, nicht umfallen (§328).** Fehlten in der
Antwort der Akte die Angaben ganz, endete `aj` mit einem Absturz
(`….angaben.filter` an nichts) — rot, aber ohne zu sagen, WAS nicht stimmt, und
ohne die Checks danach. Was eine Prüfung aus einer Antwort liest, liest sie
so, dass ein fehlendes Stück ein roter Check wird. Im Browser dasselbe: Fehlte
im Formular die Frage nach der Grundlage, wartete die Prüfung dreißig Sekunden
auf den Knopf und warf dann. Jeder Handgriff an der Seite trägt dort jetzt
`.catch(() => {})`, und die Wartezeit ist kürzer — was fehlt, sagt der Check
danach.

**Was die Prüfung nicht anlegt, kann sie nicht prüfen (§328).** In `aj` und
in der Browser-Prüfung gab es zuerst kein Feld der Art „Datum" mit einem
Eintrag. Dass die Gruppe, die Auskunft und das Blatt eines Kindes mit
beendeter Betreuung „2027-01-18" zeigten statt „18.01.2027", wäre an drei
Stellen nicht aufgefallen — die Checks daneben waren grün, weil sie nach
Texten fragten. Vier Arten von Feldern heißt: vier Arten in der Prüfung.

**Ein Wächter über dem Quelltext sagt, DASS eine Zeile dasteht — nicht, was
sie tut (§328).** Seit §325 kamen fünf Tabellen dazu, die beim Entfernen der
Kinderdaten eines Trägers mitgehen müssen. Ein Modultest hielt fest, dass das
Entfernen jede davon nennt. Dass es beim RICHTIGEN Träger löscht und beim
anderen nichts, prüfte niemand: Abschnitt 14 von `aa` hinterlegte dafür seit
Stufe 4 nichts mehr. Jetzt liegt je eine Zeile bei beiden Trägern.

**Die ANTWORT aufhalten, nicht die Anfrage (§328).** Wer prüft, ob eine
verspätete Antwort eine neuere überschreibt, hält die Antwort auf — die
Anfrage muss sofort beim Server ankommen, damit er mit dem ALTEN Stand
antwortet. Die erste Fassung der Prüfung zur Liste der Felder hielt die
Anfrage auf; der Server sah sie erst nach der Änderung und antwortete mit dem
neuen Stand. Die Prüfung wäre grün gewesen, mit und ohne den Fehler. (Bei der
Kinderliste genügt das Aufhalten der Anfrage — dort hängt die Antwort am
Filter, nicht an der Zeit. Den Unterschied muss man sich jedes Mal neu
überlegen.)

**Hinter dem Rücken der Seite etwas ändern: erst, wenn im Netz Ruhe ist
(§328).** Die Prüfung strich ein Feld in der Datenbank und tippte dann auf
seine Zeile, um zu sehen, was die Seite mit einem Feld macht, das es nicht
mehr gibt. Zweimal rot — und am Programm lag es nicht: Eine Abfrage war noch
unterwegs (im Entwicklungsmodus lädt eine Seite beim Öffnen zweimal), brachte
die Liste von selbst auf den neuen Stand, und die Zeile war weg, bevor die
Prüfung tippte. Erst nachgesehen, dann geändert: Ein kleines Skript, das die
Antworten mitschreibt, zeigte es in einer Minute. Und der Blick dorthin fand
einen echten Fehler daneben — siehe „die letzte Anfrage zählt" im Stand.

**Rot aus dem falschen Grund ist nicht „gefunden" (§328).** Die Gegenprobe
„das neue Feld steht vor den alten" setzte den Platz des Feldes auf eine Zahl,
die nicht in die Spalte passt. Das Anlegen scheiterte mit einem Fehler des
Servers, sechzehn Checks wurden rot — und die Runde zählte „gefunden". Gefragt
war aber, ob die Prüfung die REIHENFOLGE bemerkt; das hatte sie nie gezeigt.
Wer eine Runde liest, liest bei jedem Fund auch den ersten roten Check: Passt
er zu dem Fehler, der eingebaut wurde? (Nach dem Umbau auf die Sperre traf
es zwei weitere: Sie griffen auf einen Namen zu, den es außerhalb der
Transaktion nicht mehr gab — Fehler des Servers, „gefunden". Erst das Lesen
der ersten roten Checks zeigte es.)

**Für Gegenproben: `PRUEF_SOFORT_ENDEN=1`.** Die Browser-Prüfungen der
Kita-Edition enden damit beim ersten roten Check; seit §328 gilt das auch für
jede Prüfung, die `pruefer()` aus `helfer.mjs` nimmt. Eine Gegenprobe fragt
nur, OB der eingebaute Fehler auffällt — hundert volle Läufe dauern sonst über
eine Stunde. Im gewöhnlichen Lauf bleibt der Schalter aus: Dort will man ALLE
roten Checks sehen, nicht den ersten.

**Eine Schwelle am Rundungsrand prüft an der Stelle das Falsche, um die es
geht (§328).** `v-lohnuebergabe.mjs` verglich seit §276 die gerundete Zahl der
Übergabedatei mit der UNGERUNDETEN Summe der Schnittstelle und ließ einen
halben Cent Abstand zu („< 0,005 ist gleich"). An einem Betrag von genau
einem halben Cent liegen die beiden aber immer 0,005 auseinander — die
Prüfung meldete am 09.12.2026 eine Abweichung, wo Bildschirm und Datei beide
8,48 € nannten. Und in der anderen Richtung hätte sie geschwiegen: Datei
8,47, Bildschirm 8,48 € sind ungerundet 0,00499… Abstand. Verglichen wird
jetzt, was DASTEHT (dieselbe Formel wie der Bildschirm, auf den Cent). Dass
es fünf Wochen lang nicht auffiel, lag an den Testdaten: Sie verschieben sich
jeden Tag um eine Minute — eine Prüfung, die an den Daten des Tages hängt,
ist an manchen Tagen eine andere Prüfung. Der Blick dorthin fand einen
echten Fehler daneben: Die CSV-Datei der Zuschlagsübersicht hätte für
denselben Betrag 8,47 geschrieben.

**Und was daraus folgte (§329): Der Fall, um den es geht, steht fest.** `v`
legt seither ein eigenes Haus an — eigenes Regelwerk ohne Feiertagsregel (kein
Kalender redet mit), drei eigene Beschäftigte, jede Zahl im Kopf der Prüfung
von Hand vorgerechnet: ein halber Cent aus drei Tagen (8,475 → 8,48), ein
halber Cent, den die alte Rundung ABrundete (1,275 → 1,28; mit dem Rechner
gesucht, weil man ihn der Zahl nicht ansieht), und zwei Zuschlagsarten, deren
gerundete Zeilen 7,91 ergeben, die gerundete Summe aber 7,92. Die Daten des
Beispielbetriebs prüft sie weiter mit — als Stichprobe, nicht als Beweis.
Beim Umbau fiel ein bestehender Test an: „frei und pflichtig ergeben den
gezahlten Betrag" ging mit der alten Rundung nur deshalb auf, weil sie die
eine Hälfte zufällig auf- und die andere abrundete. Ein Test, der an EINEM
Beispiel hängt, prüft das Beispiel. Dort steht jetzt jeder Grundlohn mal jede
Viertelstunde — elftausend Fälle, gegen die Rechnung in ganzen Zahlen.

**Eine Abrechnung mit zwei Cent Toleranz zu prüfen, prüft keine Abrechnung (§332).**
Neunzehn Lohn-Prüfungen liefen vor und nach §332 unverändert grün — über Beiträge,
die sich geändert haben. Zwei Gründe, und beide stammen von mir: Sie rechnen mit
glatten Gehältern (3.400 €; dort geht jede Rundung auf), und sie vergleichen mit
`Math.abs(ist - soll) < 0.02`. Ein Cent Abweichung liegt darunter. Die Tests des
Übergangsbereichs prüften dazu Eigenschaften („der Arbeitgeber trägt an der
Untergrenze alles", „es steigt durchgehend an") — die stimmen auch, wenn der
Arbeitgeber den Abschlag des Arbeitnehmers mitzahlt. Was eine Abrechnung richtig
macht, ist der Betrag, und den hält nur ein Beispiel fest, das NICHT aus dem
Programm stammt. `d25` und die beiden neuen Modultests vergleichen auf den Cent
und nennen zu jeder Zahl die Quelle. Die 60 Vergleiche mit Toleranz in den älteren
Lohn-Prüfungen und die 90 `toBeCloseTo` in den älteren Modultests sind NICHT
nachgezogen; es steht in `STAND.md` als offen.

**Welcher halbe Cent kippt, sieht man der Zahl nicht an — also sucht ihn der
Rechner (§329, §332).** Dreimal habe ich ein Beispiel aus dem Kopf hingeschrieben
(2,675 €, 8,475 €, 1.666,665 €), und dreimal rundet die alte Zeile gerade diese
Zahl richtig: Der Rechner legt sie zufällig günstig ab. Die Beispiele in den
Tests sind seither gesucht (ein Durchlauf über alle Beträge, gegen die Rechnung
in ganzen Zahlen), und die Fundstelle steht im Test.

**Am Quelltext geprüft ist nicht am Bildschirm geprüft (§329, Nachzug).** §329
hatte „der Bildschirm nennt denselben Cent" an drei Stellen belegt: an der
Antwort der Schnittstelle, an der Funktion, die den Betrag schreibt, und am
Quelltext der Seite (sie benutzt genau diese beiden). Im Browser geöffnet hatte
die Seite niemand. Beim Schreiben der Prüfung dafür standen drei Fehler da, die
keiner dieser Belege sehen konnte, alle älter als der Schritt: Wer zweimal
schnell den Monat wechselte, konnte die Zeilen des einen Monats unter der
Überschrift des anderen sehen und so in die Datei schreiben; ohne Netz blieben
die Zeilen von vorher stehen; und die Summen unter den Spalten waren nicht die
Summen der Zellen darüber. Ein Wächter am Quelltext sagt, dass eine Zeile
dasteht — nicht, was die Seite daraus macht, wenn zwei Antworten in der
falschen Reihenfolge kommen. Seither: Was „auf dem Bildschirm" behauptet,
wird im Browser gelesen.

**„Ohne Netz" sind im Browser zwei Fälle, und `route.abort()` stellt nur einen
her.** Bricht eine Prüfung eine Anfrage ab, erlebt das nicht die Seite, sondern
der Dienst im Browser (`public/sw.js`): Er fängt die gescheiterte Anfrage ab
und antwortet der Seite mit 503 und dem Kennwort `offline`. Der Zweig der
Seite für „die Anfrage selbst scheitert" läuft dabei nie. Zwei Gegenproben,
die genau diesen Zweig ausbauten, blieben deshalb unentdeckt — die Prüfung
war grün, weil sie den Fall nicht herstellte. Wo es ihn gibt (erster Besuch,
privates Fenster, Browser ohne den Dienst), prüft ihn ein zweites Fenster mit
`serviceWorkers: 'block'`; und die Prüfung sieht nach, dass im einen Fenster
ein Dienst läuft und im anderen keiner (`browser/zuschlagsuebersicht.mjs`,
Abschnitt 8). Die sechs Browser-Prüfungen der Kita-Edition, die „ohne Netz"
prüfen, antworten dafür selbst mit 503 und `offline` — das ist der erste Fall.
Den zweiten stellt keine von ihnen her. Nicht nachgezogen; es steht in
`STAND.md` als offen.

**Ein abgeschossener Gegenproben-Lauf lässt seinen Fehler im Quelltext stehen.**
Der Läufer stellt eine veränderte Datei im `finally` zurück — ein Prozess, der
abgeschossen wird, erreicht kein `finally`. Am 09.12.2026 startete der
Container mitten in einer Runde neu; in `src/lib/runden.ts` stand danach der
eingebaute Fehler (halbe Cents werden abgerundet), im Arbeitsstand, ohne dass
etwas darauf hinwies. Aufgefallen ist es, weil die Datei sonst unverändert war
und deshalb im Status auftauchte; in einer Datei mit eigenen offenen
Änderungen wäre es eine Zeile unter vielen gewesen. Seither schreibt der
Läufer VOR jeder Veränderung auf, was er tut, und stellt beim nächsten Start
als Erstes zurück, was ein abgebrochener Lauf stehen ließ (mit einer Probe
belegt). Und die Regel dazu: Nach jedem Neustart zuerst `git status` und der
Aufruf `muster` — jedes Muster muss genau einmal vorkommen; fehlt eines, steht
noch eine Gegenprobe im Quelltext.

**Läufe um Mitternacht werden wiederholt.** Eine Gegenproben-Runde, die über
den Tageswechsel läuft, trifft mit einzelnen Läufen den Augenblick, in dem
„heute" für Server und Prüfung nicht dasselbe ist. Der Läufer schreibt die
Uhrzeit an jede Zeile; was zwischen 23:58 und 00:04 lief, läuft noch einmal.

**Der Läufer steht auf Berliner Zeit — und seine Kinder auch (§385).** Er
stellt `TZ=Europe/Berlin` und gibt es an alles weiter, was er startet: an die
Modultests, an die Prüfungen und an den Browser, den eine Prüfung öffnet. Ein
eingebauter Fehler „Zeit des Rechners statt der von Berlin" ist dort keiner —
die Zeit des Rechners IST die von Berlin. Zwei solche Gegenproben blieben bei
§385 unbemerkt (`Y010`, `Y011`), obwohl dieselben Tests in Weltzeit rot
geworden wären. Was eine Zeitzone festhalten soll, stellt sie deshalb selbst
um: ein Test über `process.env.TZ` (und stellt sie danach zurück — gab es
vorher keine, mit `delete`), eine Browser-Prüfung über `timezoneId` ihrer
Fenster. Für ein DATUM reicht irgendeine fremde Zone nicht: Sie muss eine
sein, in der gerade ein anderer Tag ist (`browser/kita-geraete-leitung.mjs`
wählt beim Start zwischen Kiritimati und Pago Pago).

**Eine gestellte Uhr springt — sie läuft nicht (§359).** `clock.fastForward`
löst einen fälligen Takt genau EINMAL aus, wie oft er in der übersprungenen
Spanne auch fällig gewesen wäre. Ein zu SCHNELLER Takt (alle drei Sekunden
statt alle dreißig) ist im Browser deshalb nicht zu sehen — nur ein zu
langsamer. Die Zahl selbst hält der Test an der Regel; dass die Seite die Zahl
der Regel nimmt, ein Wächter. Daneben läuft die Zeit der Seite echt weiter: Ein
Check zählt, was in einer Spanne hinausging (den Unterschied zu vorher), und
nie, dass „nach 29 Sekunden noch nichts" war. Und was kürzer dauert, als die
Prüfung zum Hinsehen braucht — eine Pause von sieben Zehntelsekunden —, wird IN
der Seite mitgeschrieben (`MutationObserver`, mit der Zeit der Seite) und
danach gelesen (`browser/kita-listenstand.mjs`). Und wer mehrere Sprünge
hintereinander macht, wartet nach jedem auf die Abfrage, die er ausgelöst hat:
Ein Takt, der die vorige Abfrage noch unterwegs findet, fällt aus. Ein Check am
Tablet zählte „mindestens sechs Abfragen in elf Sprüngen" und ging nach einer
Fünftelsekunde weiter — antwortete der Server einmal langsamer, waren es fünf,
und der unveränderte Lauf war rot, ohne dass etwas falsch war.

**Was auf dem Bildschirm groß geschrieben steht, steht im Text anders da
(§392).** `innerText` liefert, was das Bild zeigt — eine Überschrift mit `text-
transform: uppercase` also in Großbuchstaben. Ein Check, der im sichtbaren Text
nach „von den Eltern gemeldet" sucht, findet „VON DEN ELTERN GEMELDET" nicht
und ist grün, während genau diese Überschrift über zwei Kindern steht, die sich
mit dem Chip gemeldet haben. Gesehen auf dem Bild, nicht in der Prüfung. Wer
wissen will, ob ein Wort NICHT dasteht, liest `textContent` und vergleicht
klein geschrieben — und prüft die Überschrift selbst auf ihren Wortlaut.

**Eine gestellte Uhr schluckt Fehler aus Zeitgebern (§392).** Viele Browser-
Prüfungen enden mit „Keine Seite hat einen Fehler geworfen" (`pageerror`). Auf
einer Seite, deren Uhr gestellt ist (`clock.install`), kommt dort ein Fehler
NICHT an, der in einem `setTimeout` oder `setInterval` geworfen wird — die
gestellte Uhr führt den Zeitgeber selbst aus und reicht den Fehler nicht
weiter. Nachgemessen an einer leeren Seite: ohne Uhr kommt er an, mit Uhr
nicht; eine abgelehnte Zusage kommt in beiden Fällen an. Eine Gegenprobe, die
in einem Zeitgeber warf, blieb deshalb unbemerkt (`CB302`, erste Fassung). Der
Check zeigt also weniger, als sein Name sagt: Fehler in Ereignissen und in
Zusagen ja, Fehler in Zeitgebern auf Seiten mit gestellter Uhr nein. Wer dort
etwas im Zeitgeber tut, das scheitern kann, braucht einen eigenen Check dafür.

**Was an der Tageszeit hängt, stellt die Prüfung selbst (§359).** Ein Kind ohne
vereinbarte Zeiten gilt ab der Uhrzeit des Hauses als „nicht erschienen" (von
Haus aus 09:30), wenn die Regel im Haus an ist. Damit ändert sich die
Gruppenliste von selbst — und eine Prüfung, die zählt, wie oft die Liste geholt
wurde oder was in ihr steht, hätte um diese Uhrzeit herum ein anderes Ergebnis
als sonst. Die beiden Prüfungen zu §359 stellen die Regel in ihren Häusern
deshalb ausdrücklich: aus, wo sie stören würde, und an — auf die nächste Minute
—, wo sie gezeigt werden soll.

**Stirbt der Server mitten in einer Runde, zählt ihr Rest nicht (§359).** Der
Entwicklungsserver lief als Hintergrundaufgabe mit einer Frist von dreißig
Minuten, und die lief mitten in der Runde `lsa` ab. Der Läufer meldete „7/21
gefunden" und für die übrigen vierzehn `NUR DURCH ABBRUCH` — rot wird jede
Prüfung, wenn niemand antwortet; über den eingebauten Fehler sagt das nichts.
Die vierzehn liefen noch einmal, gegen einen neuen Server. Seither: vor einer
langen Runde den Server frisch starten, mit einer Frist, die für die Runde
reicht — und nach der Runde nach `NUR DURCH ABBRUCH` suchen, nicht nur die
Schlusszeile lesen.

**Geprüft wird die Zahl VOR der Kappung (§334).** Regel 2 — nichts zählen, was
gedeckelt sein kann — gilt auch für Geld. Der beitragspflichtige Teil einer
Einmalzahlung ist „die Einmalzahlung, höchstens der Raum unter der
Jahresgrenze". Im veröffentlichten Beispiel der Techniker Krankenkasse ist
das Urlaubsgeld ganz beitragspflichtig — mit der richtigen Grenze (20.537,50 €
aus 106 Tagen) genauso wie mit der falschen (23.250 € aus vier vollen
Monaten). Ein Test, der nur den Beitrag vergleicht, besteht mit beiden. Die
Tests vergleichen deshalb die Grenze und den Unterschiedsbetrag selbst
(8.170,83 € statt 10.883,33 €); der Rechenkern gibt sie dafür heraus. Wo eine
Zahl durch ein `Math.min` geht, gehört die Zahl davor in den Vergleich.

**Ein Test, der eine Wahrscheinlichkeit prüft, ist ab und zu rot (§334).**
„Vergibt keine zwei gleichen" verglich 200 Kennungen, deren letzte vier
Zeichen Zufall waren. Zwei aus derselben Millisekunde treffen sich bei 1,7
Millionen Möglichkeiten selten — bei 200 auf einmal aber in einem von rund 90
Läufen (nachgestellt: 217 von 20.000; meine Schätzung davor lag bei einem von
85). Der Test stand seit Monaten im Lauf, hier und zweimal je Push auf
GitHub, und war am 09.12.2026 zum ersten Mal rot — mitten in einem Schritt,
der mit ihm nichts zu tun hatte. Zwei Dinge daraus: Ein Test behauptet nur,
was das Programm ZUSICHERT — hier sichert es jetzt zu (zwei der vier Zeichen
zählen hoch), und der Test prüft einen ganzen Umlauf. Und ein roter Test, der
„nichts mit meiner Änderung zu tun hat", wird gelesen, nicht wiederholt, bis
er grün ist.

**Eine Prüfung, die die Antwort der Schnittstelle liest, prüft nicht, ob sie
jemand lesen kann (§334, §338).** `d26` prüfte, dass die Abrechnung einen
Hinweis ausgibt — „das Programm SAGT es" —, las ihn in der Antwort der
Schnittstelle und war grün. Auf der Seite stand er nicht: Sie zeigte keinen
der Hinweise je Person, seit es sie gibt. Wo eine Prüfung „sagt", „zeigt"
oder „meldet" schreibt, steht dabei, WEM — der Schnittstelle oder einem
Menschen —, und für den Menschen gibt es eine Prüfung im Browser.

**Wer den Knopf nicht drückt, weiß nicht, ob es ihn gibt (§338).** Neunzehn
Lohn-Prüfungen starten den Lauf eines Monats — alle mit einem Aufruf der
Schnittstelle. Auf der Seite gab es den Knopf dafür in einem Monat ohne
Abrechnung nicht: Er stand in einer Gruppe, die erst erscheint, wenn es
schon eine gibt. Gefunden hat es der erste Lauf von
`browser/lohn-hinweise.mjs`, und zwar daran, dass er SCHEITERTE: Die Prüfung
fand den Knopf nicht, den sie drücken sollte, und das Bildschirmfoto zeigte,
warum. Eine Fähigkeit ist erst geprüft, wenn sie einmal auf dem Weg
ausgelöst wurde, den ein Mensch nimmt — und zwar aus dem Zustand, in dem er
anfängt (ein leerer Monat), nicht aus einem, den die Prüfung sich vorher
über die Schnittstelle hergerichtet hat.

**„Die ganze Seite" heißt: jedes Element (§338).** Die Messung der
Lesbarkeit ging über Knöpfe, Verweise und Absätze und hieß im Check „auf der
ganzen Seite". Die Zahlen der Tabelle stehen in Zellen. Als jedes Element mit
eigenem Text gemessen wurde, fiel die Spalte der Abzüge durch (3,8 : 1) —
die Zahl, um die es auf dieser Seite geht. Regel 2, noch einmal: Ein Check
behauptet, was er misst, nicht mehr.

**`unroute` braucht dieselbe Funktion (§338).** Eine abgefangene Adresse wird
im Browser nur wieder frei, wenn `unroute` genau die Funktion bekommt, mit
der sie abgefangen wurde. Eine neue, die dasselbe tut
(`url => monat(url) === 10`), lässt die alte stehen — ohne Fehler. In
`browser/lohn-hinweise.mjs` blieb so der Oktober gesperrt, und ein Check war
rot, an dem das Programm nichts falsch gemacht hatte. Die Funktionen haben
dort jetzt Namen.

**Warten, bis geladen ist — nicht eine feste Zeit (§338).** `waitForLoadState`
kehrt sofort zurück, sobald eine Seite EINMAL geladen war; wer danach „400
Millisekunden Ruhe" wartet, wartet 400 Millisekunden. Auf einem warmen Server
reicht das. In einer Runde Gegenproben übersetzt der Server nach jeder
Veränderung neu — der unveränderte Lauf von `browser/lohn-hinweise.mjs` las
die Seite, bevor der Monat da war, und die Runde brach ab, bevor sie begann.
Eine Seite, die lädt, sagt es (`data-lohn="laedt"`), und die Prüfung wartet,
bis sie es nicht mehr sagt. Das ist dieselbe Lehre wie bei den Antworten, die
man aufhält: Geprüft wird ein Zustand, nicht eine Dauer.

**Was am Modultest gefunden wird, ist am laufenden Programm noch nicht
gefunden (§338).** Dieselbe Veränderung — „ein Lauf entfernt die Hinweise
aller Monate" — fiel im Modultest auf (er vergleicht die Bedingung des
Löschens) und in `d27` nicht: Dort gab es in keinem anderen Monat einen
Hinweis, der hätte verschwinden können. Eine Gegenprobe gehört in jede
Prüfung, die die Fähigkeit behauptet, und jede braucht dafür ihren eigenen
Fall.

**Ein Einbauskript, das abbricht, hat NICHTS geändert — und die Prüfung danach
prüft den alten Stand (§338).** Ein Skript ersetzte in drei Dateien Text und
brach an der ersten ab (eine Stelle kam zweimal vor). Die Befehle dahinter
liefen weiter: Typprüfung grün, Browser-Prüfung „34/34" — vom Stand DAVOR.
Aufgefallen ist es an der einen Zeile, die das Skript selbst ausgab. Seither:
Bricht ein Einbau ab, läuft dahinter nichts (`&&`, nicht `;`), und die Zahl
der Checks nach einem Einbau, der Checks hinzufügt, muss größer sein als
vorher.

**Eine Gegenprobe, die nicht gefunden wird, zeigt eine Lücke — in der Prüfung
ODER im Programm (§338).** Zwei Veränderungen an der Abrechnungsseite blieben
unentdeckt: „beim Laden bleiben die Abrechnungen des alten Monats im Zustand
stehen" und „… bleibt der Kasten stehen". Bei der ersten lag es an der
Prüfung: Sie sah nach Tabelle, Kasten und Summen — nicht nach den Knöpfen,
die aus den geladenen Abrechnungen eine Datei schreiben, und die hängen NUR
am Zustand. Bei der zweiten lag es am Programm: Der Kasten war doppelt
gesichert (der geleerte Zustand UND „lädt nicht"), und von zwei Sicherungen
für dasselbe lässt sich keine einzeln prüfen — fehlt die eine, fängt die
andere es auf, bis jemand auch sie ändert. Die Antwort war in keinem der
beiden Fälle, die Gegenprobe als „gleichwertig" zu streichen: Die Prüfung
liest jetzt die Knöpfe, und die zweite Sicherung ist entfernt, damit die
erste prüfbar ist.

**Alle Checks grün, alle Gegenproben gefunden — und der Fehler war noch da
(§338).** Die Abrechnungsseite lud nach einem Lohnlauf den Monat, in dem der
Knopf gedrückt worden war, nicht den, der inzwischen dastand: Wer während
des Laufs weiterblätterte, sah die Abrechnungen des alten Monats unter der
Überschrift des neuen, mit „Genehmigen" daneben. Die Prüfung im Browser
prüfte „die letzte Anfrage gewinnt" und war grün — zu Recht: Es WAR die
letzte Anfrage, nur für den falschen Monat. Sie hielt die Antwort auf das
Laden auf, nie die auf den Lauf. 83 Gegenproben waren gefunden, und keine
konnte zeigen, was fehlte: Eine Gegenprobe prüft, ob ein Check hält, was ER
behauptet — nicht, ob die Checks zusammen alles behaupten. Gefunden hat es
das Durchlesen der eigenen Änderung vor dem Einchecken, mit einer Frage an
jede Funktion, die den Zustand der Seite setzt: Wer ruft sie auf, und WANN —
sofort, oder nach einem Warten? Was nach einem `await` weiterläuft, arbeitet
mit dem Stand des Klicks. Für jede solche Stelle gehört die Antwort einmal
aufgehalten und in der Zwischenzeit getan, was ein Mensch tun kann:
weiterblättern. Dieselbe Frage, an die Maske daneben gestellt, fand dort
sofort dasselbe noch einmal — die Einmalzahlungen des alten Monats in der
Liste des neuen, mit dem Löschknopf daneben. Ein Fund dieser Art ist selten
allein: Wer ihn hat, sucht mit derselben Frage weiter, bevor er die Prüfung
dafür schreibt.

**Zwei grüne Hälften sind keine geprüfte Kombination (§335).** Der Minijob war
geprüft, die Einmalzahlung war geprüft — eine Einmalzahlung IM Minijob prüfte
kein Test und keine Prüfung. Dort lief sie durch die Rechnung des
Regelfalls: Von 300 € Weihnachtsgeld wurden einem Minijobber 52,65 € zu viel
abgezogen. Als der Rechenkern geändert wurde, fielen genau drei Tests, und
alle drei betrafen etwas anderes (die Pauschsteuer). Wo eine Rechnung von
ZWEI Dingen abhängt — der Art der Beschäftigung und der Art der Zahlung —,
braucht jede Paarung ihren eigenen Fall; die Tabelle dafür ist kurz, und sie
aufzuschreiben hätte genügt, um die leeren Felder zu sehen.

**Wer nach dem zweiten Aufrufer sucht, findet ihn (§335).** Der Lohnlauf
rechnete den Minijob richtig. Die Frage „wer ruft den Rechenkern sonst noch
auf?" führte zur einzelnen Abrechnung von Hand — und die baut ihre Eingabe
selbst, ohne die Beschäftigungsart der Stammdaten: 116,33 € Abzug statt
19,80 €. Jede Prüfung zum Minijob hatte den Lauf geprüft. Eine Rechnung mit
zwei Eingängen ist erst geprüft, wenn beide dieselbe Zahl liefern.

**Ein Helfer, der einen Fehler verschluckt, macht den Check danach stumm
(§335).** `await zeile.click().catch(() => {})` — der Klick ging ins Leere,
der Dialog öffnete sich nicht, und rot wurde erst der Check drei Zeilen
später, mit der Auskunft „Haken null". Ein Helfer darf einen gescheiterten
Schritt überleben, aber er gibt zurück, was geschah, und der Check druckt es
mit aus. Dasselbe gilt für das Lesen: `innerText` liest auch Text, der nicht
dargestellt wird — ob etwas DASTEHT, sagt `isVisible`.

**Zwei Wege zum selben Ergebnis vergleicht man Spalte für Spalte — und die
Liste der Spalten liest man aus dem Datenmodell (§342).** Die einzelne
Abrechnung von Hand führte ihre eigene Liste dessen, was sie aus den
Stammdaten nimmt, und ihre eigene dessen, was sie speichert; beide waren
kürzer als die des Lohnlaufs, und an beiden hing ein Fehler (der Minijob als
Regelfall; Felder des Entwurfs davor, die stehen blieben). Eine Prüfung, die
dafür wieder eine Liste von Hand führt, erbt das Problem. `d29` liest die
Spalten der Abrechnung aus dem Datenmodell (`Prisma.dmmf`), rechnet dieselbe
Person auf beiden Wegen und nennt jede Spalte, die sich unterscheidet; und
für „kein Feld bleibt stehen" trägt jede Spalte vorher einen Wert, den keine
Rechnung ergibt. Eine neue Spalte ist damit geprüft, ohne dass jemand an die
Prüfung denkt.

**Was in der Datenbank steht, ist nicht der Ausgangszustand der Prüfung
(§342).** Dreimal in einem Schritt: `d29` erwartete eine U1 von 2,4 % und war
rot, weil der Betrieb der Entwicklungsdatenbank dafür zu groß ist — das
Programm hatte recht, auf beiden Wegen. „Nichts ist entfernt" bestand, wenn
nichts dastand, das entfernt werden konnte. Und eine Prüfung in `d9` hing an
einer Abrechnung von Hand für eine Person der Beispieldaten — bis der Weg
ablehnte, weil frühere Läufe derselben Prüfung dort Korrekturen hinterlassen
hatten. Was eine Prüfung voraussetzt, legt sie selbst hin (eine eigene
Person, eine eigene Zeile zum Betrieb); was sie nicht bestimmen kann (die
Größe des Betriebs), liest sie und bildet die Erwartung daraus; und was ein
Weg MELDET, liest sie aus seiner Antwort, nicht aus dem, was am Ende zufällig
dasteht.

**Eine Prüfung im Browser findet auch, wonach niemand gesucht hat — wenn man
ihren ersten Fehler liest (§342).** Der erste Lauf von
`browser/lohn-von-hand.mjs` brach beim ersten Klick ab: „Berechnen" war
verdeckt. Das sah aus wie ein Fehler der Prüfung (ein Element im Weg) und
war einer des Programms: Die Maske lag auf einer langen Seite 1.400 Pixel
unter dem Bildschirm, weil eine Animation vom Juli jeden Dialog, der in der
Seite steht, an die Seite bindet statt an das Fenster. Ein Bildschirmfoto in
dem Augenblick hat es gezeigt — die abgedunkelte Seite und sonst nichts. Wer
in so einem Fall den Klick erzwingt (`force`) oder das Element ins Bild
rollt, macht die Prüfung grün und lässt den Fehler stehen. Jede eigene
Prüfung im Browser arbeitet auf einer kurzen Seite (ein eigener Betrieb mit
vier Personen); was von der LÄNGE der Seite abhängt, braucht eine lange
Seite, und sei sie für den Augenblick künstlich verlängert.

**„Läuft nicht über" heißt nicht „steht lesbar da" (§342).** Auf dem schmalen
Bildschirm brachen die Beträge der Vorschau mitten in der Zahl um („− 94,50"
in der einen Zeile, „€" in der nächsten), und eine Beschriftung stieß an den
Rand. Gemessen war, dass nichts über die Breite hinausragt — und das stimmte.
Gesehen hat es das Bildschirmfoto. Die erste Messung dafür sah wieder nichts:
Sie fragte das Element nach seinen Flächen, und ein Betrag in einer
Flex-Zeile ist EIN Kasten, auch wenn sein Text darin umbricht. Gemessen
werden die Zeilen des Textes (`Range.getClientRects`) und der Abstand jeder
Beschriftung zum Rand — beide erst, nachdem sie am alten Zustand rot waren.

**Was man noch einmal braucht, liegt nicht im Arbeitsverzeichnis (§342).** Der
Läufer der Gegenproben — das Werkzeug, das eine Zeile im Quelltext ersetzt,
die Prüfung laufen lässt und die Zeile zurückstellt — lag seit §328 mit rund
660 Mustern aus zwölf Schritten nur im Arbeitsverzeichnis der Sitzung. Am
09.12.2026 wurde der Container ersetzt, mitten in §342: Weg war die
uneingecheckte Arbeit von sechs Stunden (aus dem Protokoll der Sitzung wieder
abgespielt) und der Läufer samt allen Mustern (nicht wiederherzustellen; ihre
Ergebnisse stehen in `STAND.md`, die Muster selbst nirgends). Er liegt jetzt
hier: `pruefungen/gegenproben/laeufer.py`, die Muster je Schritt in einer
Datei daneben (`s342.py`, `s351.py`, `s353.py`, `s354.py`, `s356.py`, `s357.py`, `s360.py`, `s361.py`, `s366.py`). Frühere Muster kommen wieder dazu, wenn ihr
Bereich angefasst wird. Und zwischen zwei Einchecken liegt keine Arbeit von
Stunden mehr: Ein Schritt, der so groß ist, wird geteilt.

**Solange eine Runde läuft, ruft niemand den Läufer ein zweites Mal auf — auch
nicht für den Musterabgleich (§342).** Der Läufer notiert vor jeder
Veränderung, was er gerade tut, damit ein abgeschossener Lauf seinen
eingebauten Fehler nicht stehen lässt: Der nächste Start stellt die Datei
zurück. Ein zweiter Aufruf WÄHREND einer Runde hielt deren Notiz für so einen
Rest und stellte die Datei zurück — mitten in der Gegenprobe. Die Notiz trägt
jetzt die Nummer ihres Prozesses; lebt er, endet der zweite Aufruf mit einer
Meldung und fasst nichts an.


**„Im Fenster" hat vier Seiten — und ein Bild zeigt, wonach eine Messung nicht fragt (§354).**
Die Meldung nach dem Speichern stand seit Juni 2026 im ganzen Programm am ENDE
der Seite statt oben rechts, auf langen Seiten also unter dem sichtbaren
Bereich. Die Browser-Prüfungen fanden sie trotzdem jedes Mal: Sie suchen sie im
Seitenaufbau, und dort stand sie. Auch die neue Messung „steht ganz im Fenster"
war grün — sie fragte nach links, rechts und oben, nicht nach unten; die Meldung
stand 900 Punkte unter dem Fenster. Aufgefallen ist es erst am Bild: Die
Prüfung meldete die Meldung, auf dem Bild fehlte sie. Seither fragt die Messung
nach allen vier Seiten UND danach, ob an der Stelle wirklich die Meldung
obenauf liegt (`elementFromPoint`). Und Bilder einer Prüfung werden angesehen,
auch wenn alles grün ist — ein Bild fragt nach allem zugleich.

**Eine Klasse, die es im Stylesheet nicht gibt, macht nichts rot (§354).** Die
Ursache dahinter: Tailwind schreibt nur Klassen ins Stylesheet, die es in den
Ordnern aus `content` findet, und `src/lib` — dort liegt die Meldung — stand
nicht darin. `top-4` und `pointer-events-auto` standen im Quelltext und kamen
nie an. Kein Übersetzer, kein Test und kein Lint merkt das. Jetzt liest
Tailwind `src/lib`, und `tailwind-inhalt.test.ts` hält fest, dass jede Datei
mit `className=` in einem Ordner liegt, den Tailwind liest. Der
Entwicklungsserver liest `tailwind.config.ts` übrigens nur beim Start: Nach
einer Änderung daran neu starten, sonst misst man den alten Stand.

**Ein Wächter am Quelltext prüft die STELLE, nicht das Vorkommen (§354).** Zwei
Wächter hatten dieselbe Schwäche in zwei Richtungen. Der eine fragte, ob der
Name der gemeinsamen Zahl in der Datei vorkommt — das tut er schon in der
Zeile, die ihn einführt; eine feste Zahl an der Stelle, an der gerechnet wird,
blieb grün (Gegenprobe P24). Der andere las einen Abschnitt „von Funktion A bis
Funktion C" — und wurde rot, als eine Funktion B dazwischengeschrieben wurde,
die mit seiner Frage nichts zu tun hat. Ein Abschnitt endet an der NÄCHSTEN
Funktion, und gefragt wird nach dem Aufruf selbst.

**Zwei Läufe nebeneinander: `PRUEF_BASIS` (§354).** Der Gesamtlauf in der
frischen Kopie belegt Port 3000; eine Runde Gegenproben braucht den
Entwicklungsserver. Beides geht zugleich, wenn der Entwicklungsserver auf einem
anderen Port läuft (`npx next dev -p 3100`) und die Runde ihn über
`PRUEF_BASIS=http://localhost:3100` anspricht — die Kopie hat ihre eigene
Datenbank, die beiden kommen sich nicht in die Quere. Nicht zwei Läufe gegen
DIESELBE Datenbank: Die Kita-Prüfungen teilen sich einen Träger.

**Fehlversuche zählen je Konto UND je Absenderadresse — eine Prüfung räumt
beide weg (§356).** `ap-kita-erklaerung` erzeugt absichtlich einen
Kennwort-Fehlversuch und räumte nur die Zeile des Kontos weg. Ein einzelner
Lauf merkt das nicht. Die Gegenproben fahren die Prüfung aber fünfzigmal
hintereinander — und beim vierzigsten Lauf in einer Viertelstunde war die
ADRESSE gesperrt: Jede Anmeldung antwortete 429, vier Gegenproben endeten „nur
durch Abbruch", eine wurde an einer Stelle rot, die mit ihrem Fehler nichts zu
tun hatte. `ab-kita-eltern` kannte die Lehre schon; in die neue Prüfung war sie
nicht mitgekommen. Jetzt: zu Beginn die Tabelle leeren, am Ende alles seit dem
eigenen Start löschen, und der Endzustand fragt nach beidem. Ob noch andere
Prüfungen Fehlversuche liegen lassen, ist nicht untersucht (§358).

**Wer „die Regeln stehen vor dem Kennwort" beweisen will, schickt das FALSCHE
Kennwort mit (§356).** Alle fehlerhaften Anfragen der ersten Fassung trugen das
richtige Kennwort — sie bewiesen, dass die Regel greift, aber nicht, dass sie
VOR dem Kennwort greift. Eine Reihenfolge beweist nur eine Anfrage, bei der
beide Stufen ablehnen würden: Die Antwort verrät, welche zuerst gefragt hat
(400 statt 401), und die Zählung der Fehlversuche bleibt leer.

**Eine JSON-Spalte gibt ihre Schlüssel in eigener Reihenfolge zurück (§356).**
Zwei Checks verglichen die Einzelheiten eines Protokolleintrags als Text
(`JSON.stringify`) — und waren rot, obwohl alles stimmte: PostgreSQL sortiert
die Schlüssel von `jsonb` selbst. Verglichen wird seither ohne Rücksicht auf
die Reihenfolge. Ebenso wenig sortiert eine Prüfung nach einer Spalte, die sie
selbst umschreibt (`createdAt`, um Fristen zu prüfen) — sie nennt die Zeilen
bei ihrer Kennung.

**Eine Grenze bekommt ihre Probe aus der Richtung, die offen bleiben muss
(§356).** „Höchstens fünf Erklärungen je Kind und Tag" war gebaut und geprüft —
und hätte einem Elternteil verwehrt, ein „geht allein" zurückzunehmen, wenn der
andere die fünf schon verbraucht hatte. Gefunden beim Wiederlesen mit der Frage
„wer ruft das, und WANN?", nicht von einer Prüfung. Zu jeder Bremse gehört
seither ein Check, der sie von der Seite anfährt, auf der sie nicht greifen
darf.

**Auf das Ende eines Laufs wartet man an seiner Schlusszeile (§356).** Zweimal
falsch gewartet: `pgrep -f "laeufer.py erm"` findet auch die Shell, die
gerade danach sucht — die Runde war nach achtzig Sekunden fertig, gewartet
wurde neun Minuten. Und ein Muster, das auf `ABBRUCH` hört, schlägt schon bei
der Zeile „NUR DURCH ABBRUCH" einer einzelnen Gegenprobe an, lange vor dem
Ende. Die Schlusszeile des Läufers heißt „… gefunden; offen: […]". Sie
kommt NICHT, wenn schon der unveränderte Lauf rot ist: Dann bricht der Läufer
sofort ab, und in seiner ersten Zeile steht „UNVERÄNDERT schon rot —
abgebrochen". Bei §359 habe ich zehn Minuten auf eine Schlusszeile gewartet,
die nie kam. Wer wartet, wartet auf die Schlusszeile ODER auf das Ende des
Läufers.

**Wer das GANZE speichert, sagt, von welchem Stand aus (§357).** Der Abschnitt
„Fester Heimweg" der Akte schickt die ganze Woche. Solange nur die Leitung
dort schrieb, war das eine Frage zwischen zwei Geräten; seit ein „geht allein"
mit der Erklärung der Eltern sofort entfällt, hätte ein Speichern von einer
älteren Abschrift aus den zurückgenommenen Tag wieder eingetragen — ohne
Fehler, ohne Meldung, und jede Prüfung war grün, weil keine zwei Schritte
ineinanderschob. Gefunden beim Planen der Seiten mit der Frage „wer ruft das,
und WANN?". Eine Prüfung zu einer Schnittstelle, die ein Ganzes ersetzt,
braucht seither den Check „jemand hat dazwischen geschrieben" — mit der
Gegenprobe, dass es vom neuen Stand aus geht.

**Eine Prüfung endet mit Fehlercode — und beim Anlegen einer neuen werden die
Lehren ihrer Nachbarn durchgegangen (§357).** `ap-kita-erklaerung` endete mit
`bilanz()` und also mit 0, auch bei einem roten Check; und sie räumte beim
Start keine Zeilen ohne Kind weg. Beides stand als Lehre längst hier und war
in `am-kita-heimweg` gebaut (§303, §351) — nur nicht in die neue Datei
übernommen, so wie davor schon das Aufräumen der Fehlversuche je Adresse.
Aufgefallen, als ein unveränderter Lauf nach einer Runde Gegenproben am
Endzustand rot war und die Shell trotzdem „0" meldete.

**Vor einer Runde Gegenproben läuft die geänderte Prüfung einmal unverändert
— und ein Check, der einen Riegel von Hand öffnet, zeigt zuerst, dass der
Riegel so aufgeht (§357).** Ein neuer Browser-Check sollte beweisen, dass der
Abschnitt auch hinter dem gesperrten Knopf vom richtigen Stand aus speichert:
Er entsperrte den Knopf im Dokument und drückte ihn. Er war rot, ohne dass
etwas falsch war — React verwirft den Klick auf einen Knopf, den es selbst für
gesperrt hält; die Anfrage ging nie hinaus. Gemerkt hat es erst der Läufer an
seiner unveränderten Ausgangslage, weil der Check vor dem Start der Runde
nicht einzeln gefahren war. Der Check ist wieder draußen; was er zeigen
sollte, hält ein Wächter am Quelltext, und in der Prüfung steht, warum.

**Ein Wächter, der einen Ausschnitt liest, prüft zuerst, dass er die Stelle
gefunden hat — und nach dem Umziehen von Code läuft `laeufer.py muster`
(§360).** Der Wächter „der Abschnitt füllt sich nicht stillschweigend neu"
schnitt den Quelltext bis zu `}, [kindId, stand])` aus. Mit §360 bekam diese
Zeile einen dritten Eintrag; `indexOf` lieferte −1, der Ausschnitt reichte bis
fast ans Ende der Datei, und der Wächter bestand weiter — ohne noch zu wachen.
Gemerkt beim Durchsehen der Wächter nach dem Umbau, nicht an einem roten Test.
Seither steht vor dem Ausschneiden `expect(stelle).toBeGreaterThan(0)`. Aus
demselben Umbau: Drei Muster aus `s356.py` trafen nichts mehr, weil ihre Zeilen
aus der Route in `erklaerungsdaten.ts` gezogen waren; aufgefallen wäre es
erst beim nächsten Lauf dieser Runden. `laeufer.py muster` sagt es in zwei
Sekunden.

**Die Bilder noch einmal (§360):** Alle Checks der neuen Browser-Prüfung
waren grün, und auf dem Bild stand unter dem ausgefüllten Feld noch rot
„Bitte schreib den Eltern …" — die Meldung von dem Klick davor. Kein Check
fragte danach, weil niemand daran gedacht hatte. Jetzt fragt einer. Und auf
einem Bild aus dem frischen Bau stand „Diese Erklärung wartet nicht mehr …"
direkt über dem Kasten „Eine Erklärung wartet auf deine Entscheidung" — jeder
Satz für sich richtig (der erste meinte die ersetzte, der zweite die neue),
zusammen gelesen falsch. Die Meldung sagt jetzt dazu, dass darunter die
Erklärung steht, die JETZT wartet.

**Ein Maß, das das Gerät betrifft, gehört in die Prüfung — und gemessen wird
erst, wenn die Seite steht (§361).** Der erste Lauf der neuen Browser-Prüfung
war dreimal rot, und zweimal hatte er recht: Namen- und Kennwortfeld hatten 14
Pixel Schrift (der gemeinsame Baustein für Eingaben), und darunter zoomt ein
iPhone beim Antippen in die Seite hinein — genau in dem Augenblick, in dem
jemand unterschreibt. Der Check dafür stand schon da, weil er beim Schreiben
der Prüfung mitgeschrieben war, nicht weil der Fehler bekannt gewesen wäre.
Das dritte Rot war die Prüfung selbst: Sie maß das Fenster am Rechner mitten
im Einblenden. Seither wartet sie, bis es steht.

**„Keine Antwort" ist nicht „nicht eingereicht" (§361).** Bleibt die Antwort
auf eine Unterschrift aus, gibt es zwei Fälle, und sie bedeuten für Eltern
Verschiedenes: Die Anfrage ging nie hinaus — oder sie kam an, und nur die
Antwort ging verloren. Im zweiten ist unterschrieben. Die Seite sagt deshalb
„NICHT eingereicht" nur dort, wo es feststeht (der Browser meldet „kein Netz",
bevor etwas hinausgeht, oder der Service Worker hat die Anfrage nicht
hinausgeschickt), und sonst, dass es nicht feststeht und woran man es sieht.
Der erste Entwurf war in der anderen Richtung ungenau: Ohne Service Worker
hieß es auch ohne Netz „steht nicht fest", obwohl nichts hinausgegangen war —
gesehen am Lauf der Prüfung gegen den Entwicklungsserver. Der Check für den
zweiten Fall lässt die Anfrage zum Server durch und kappt die Verbindung erst
danach (`route.fetch()`, dann `route.abort('connectionreset')`, in einem
Fenster ohne Service Worker — an ihm ginge das Abfangen vorbei) und sieht in
der Datenbank nach, dass die Erklärung DA ist, während die Seite sagt, es
stehe nicht fest.

**Ein Formular, das offen ist, gehört nicht dem Nachladen (§361).** Die Seite
lädt neu, wenn die App wieder nach vorn kommt. Zweierlei wäre dabei
schiefgegangen: Das Formular hätte sich mit dem neuen Stand neu gefüllt (weg
ist, was getippt war), und ein misslungenes Laden hätte die Ansicht „kein
Netz" an die Stelle der Karten gesetzt — und das Formular mit ihnen
abgeräumt. Beides ist jetzt ausgeschlossen und geprüft; für das Abmelde- und
das Abholformular derselben Seite gilt es noch NICHT (steht in `STAND.md`
für die große Durchsicht).

**Vor dem Einchecken wird gelesen, nicht nur gefahren (§366).** Bei den
Einwilligungen waren Modultests, Schnittstellen-Prüfung und zwei Runden
Gegenproben grün — und beim Durchlesen des eigenen Quelltexts fanden sich
noch drei Lücken: Eltern hätten unter einem Text unterschreiben können, den
die Leitung zwischen Lesen und Ja geändert hat; zwei Leitungen hätten einander
beim Ändern eines Themas etwas zurückdrehen können; und das Sorgerecht wurde
nur am Anfang der Anfrage geprüft, nicht unmittelbar vor dem Schreiben. Keine
davon KANN eine Prüfung finden, die ihre Anfragen nacheinander schickt und
dabei immer den frischen Stand mitbringt. Drei Fragen haben sie gefunden, und
sie gehören zu jedem Schreibweg:

- **Was hat der Mensch GESEHEN, als er das abschickte — und steht es noch
  da?** Wer etwas bestätigt (unterschreibt, übernimmt, freigibt), schickt mit,
  was er gelesen hat; der Server vergleicht.
- **Was habe ich VOR der Sperre gelesen und benutze es danach noch?** Unter
  der Sperre wird neu gelesen und nur damit gerechnet.
- **Wer hat das geprüft, und wie lange ist das her?** Zwischen der Prüfung am
  Anfang der Anfrage und dem Schreiben kann eine Sekunde liegen (das Prüfen
  eines Kennworts dauert).

Was sich davon an der Schnittstelle nicht herstellen lässt, bekommt einen
Wächter am Quelltext und steht in der Prüfung unter „nicht bewiesen".

**Zählen, was der Name eines Checks behauptet (§366).** „Ein Titel mit 81
Zeichen geht nicht" hatte einen Titel mit 82 — der Check war grün, und die
Gegenprobe „81 Zeichen gehen" wurde NICHT gefunden. Erst sie hat es gezeigt.
Wer eine Grenze prüft, rechnet die Länge im Check aus und schreibt sie nicht
aus dem Kopf hin.

**Was aus einer JSON-Spalte kommt, hat die Reihenfolge der Datenbank (§366).**
`{ locationId, titel }` kam als `{ titel, locationId }` zurück, und der
Vergleich über `JSON.stringify` war rot, ohne dass etwas falsch war. Verglichen
wird mit sortierten Schlüsseln (`gleichOhneReihenfolge` in
`aq-kita-einwilligung.mjs`).

**Ein neues Wort auf einer Zeile, auf die ein altes Muster zeigt (§366).** Der
neue Eintrag in einer Liste stand zuerst auf derselben Zeile wie ihr letzter —
und ein Muster aus §356, das genau diese Zeile ersetzt, traf nicht mehr.
`laeufer.py muster` hat es gemeldet; es läuft nach JEDER Änderung an einer
Datei, auf die Muster zeigen, nicht erst vor der Runde.

**Ein Check hält fest, was sein Name sagt — nicht, was daneben steht (§367).**
Ein Wächter und zwei Browser-Checks prüften bei „der Reiter steht hinter …"
gleich mit, was DANACH kommt („dann die Kinder"). Mit dem neuen Reiter der
Einwilligungen wurde der Wächter rot, und die beiden Browser-Checks wären es
geworden — ohne dass sich an Terminen oder Abstimmungen etwas geändert hatte.
Der Wächter fiel in der ganzen Modulsuite auf; die beiden anderen nur, weil
danach gesucht wurde, wer die Reiterleiste noch festhält. Deshalb: nach einer
Änderung an einer geteilten Stelle die Prüfungen suchen, die sie festhalten —
und einen Vergleich nie breiter fassen als seinen Namen.

**Erst warten, dann zählen (§367).** Ein Check, der zählt, was eine Seite
NICHT hätte auslösen dürfen (hier: Zeilen im Zugriffsprotokoll), muss dem
Server Zeit lassen. Sofort gezählt, war die falsche Anfrage noch unterwegs —
die Gegenprobe `S36` (der Filter lädt bei jedem Klick neu) wurde nicht
gefunden.

**Ein Prüfgegenstand mit einer Besonderheit taugt nicht für den nächsten Fall
(§367).** Das Thema mit dem Nachnamen eines Kindes im Titel war für die
Rückfrage angelegt. Als es später für „der Text steht fest" herhalten sollte,
kam wieder die Rückfrage — der Check war rot, die Seite hatte recht.

**Ein Protokoll von gestern sagt auch „FERTIG" (§367).** Das Protokoll des
Prüflaufs in der frischen Kopie lag vom vorigen Lauf noch da, als die neue
Kette erst baute. Wer am Ende einer Datei „FERTIG" liest, sieht vorher nach,
von wann sie ist und wie viele Zeilen sie hat.

**„Kostet keinen Fehlversuch" braucht einen Fall, in dem der Zähler steigt
(§368).** Ein Check „Zähler === 0" besteht auch dann, wenn an der falschen
Stelle gezählt wird. Deshalb steht in derselben Prüfung der Gegenbeweis: Ein
falsches Kennwort zählt — der Zähler steht danach auf 1. (Eine gelungene
Unterschrift räumt ihn wieder ab; wer danach „0" prüft, prüft von dort aus.)
Und wer zeigen will, dass eine Regel VOR dem Kennwort greift, schickt ein
FALSCHES Kennwort mit: Mit dem richtigen sähe man der Antwort nicht an, in
welcher Reihenfolge geprüft wurde.

**Ein Fenster, das einblendet, wird gemessen, wenn es steht (§368).** Die
Lage des Fensters maß die neue Prüfung im Augenblick des Öffnens — „nicht
deckend", zwei Checks rot, an der Seite war nichts falsch. Die Nachbarprüfung
wartete aus genau diesem Grund schon; übernommen hatte ich ihren Helfer, aber
nicht ihr Warten. Jetzt steht das Warten IM Helfer (`lageWennSteht`).

**Wer eine Zeile ändert, auf die ein Muster zeigt, bricht die Gegenprobe
(§368).** Die Zeile zu „das Fenster ist offen" bekam ein zweites Glied; die
Gegenprobe `E24` aus §361 fand ihre Stelle nicht mehr. Aufgefallen ist es
erst, als `laeufer.py muster` für die neuen Muster lief — nicht nach der
Änderung selbst, wie es die Regel verlangt.

**Was doppelt gesichert ist, braucht eine Gegenprobe mit zwei Eingriffen
(§368).** Name und Kennwort werden an drei Stellen geleert; nimmt man eine
heraus, fängt die nächste es auf. Eine Gegenprobe mit einem Eingriff wäre
„nicht gefunden", ohne dass etwas fehlte — `R27` und `R28` nehmen deshalb je
beide Stellen eines Wegs heraus, und im Kopf von `s368.py` steht, warum.

**Wo der Offline-Helfer läuft, sieht der Browser jede Anfrage zweimal
(§369).** Die neue Prüfung zählte die Anfragen nach dem Stand am Browser
(nicht an der Seite) — vier Checks rot, „zwei statt einer". Die Seite fragte
einmal; die zweite war die Weitergabe des Offline-Helfers. Im Zugriffsprotokoll
stand richtig EINE Zeile. Wer Anfragen einer Seite zählt, nimmt nur die, die
nicht vom Offline-Helfer kommen (`!anfrage.serviceWorker()`).

**Ein Wächter hält die Zeile fest, nicht nur den Befehl (§369).** „Nach einem
Fehler wird gesetzt, was kam — nämlich nichts" stand als Befehl im Wächter.
Die Gegenprobe `G16` setzte ein `if (neu)` davor: Der Befehl stand weiter da,
der Wächter blieb grün. Jetzt gehört der Zeilenanfang zum Muster. Wo ein
Wächter sagen soll, dass etwas OHNE Bedingung geschieht, muss er sehen können,
was davorsteht.

**Was ein anderer Baustein tut, wird nachgesehen, bevor es dasteht (§369).**
Zweimal habe ich es behauptet statt nachgesehen: im Kommentar („die Tagesliste
wird alle paar Sekunden aufgefrischt" — sie lädt beim Einhängen, nach jeder
Buchung und beim Zurückkehren in die App) und in der Prüfung („die Handgriffe
in der Zeile der Leitung sind 44 Pixel hoch" — es sind seit §367 Textverweise
von 20). Der Kommentar hätte die nächste Entscheidung falsch begründet; der
Check war rot, ohne dass an der Seite etwas anders war als vorher.

**Zum dritten Mal: nachsehen, bevor es dasteht (§371).** Im Kopf des neuen
Abschnitts stand, die Akte lade neu, wenn man in die App zurückkehrt. Sie lädt
beim Öffnen und nach dem Speichern — so, wie behauptet, lädt die Tagesliste
der Gruppe. Aufgefallen ist es erst, als die Browser-Prüfung genau das
herstellen sollte. Daraus ist die Zeile „Stand vom …" geworden und der offene
Punkt §373. Die Regel steht seit §369 hier; gehalten hat sie erst die
Prüfung, nicht das Durchlesen. Und gleich noch einmal, in den TEXTEN zu
derselben Arbeit: „das Zugriffsprotokoll, das die Eltern lesen" — sie lesen
es nicht selbst, es geht in die Auskunft ein. Gefunden, weil vor dem
Einchecken jede Behauptung über einen anderen Teil des Programms einzeln mit
einer Suche belegt wurde (vier stimmten, eine nicht). Das gehört zum
Einchecken: nicht nur die Änderung am Programm lesen, auch die Sätze darüber.

**„Nichts ragt über den Rand" misst Kästen UND Schrift (§371).** Die
Gegenprobe `H75` nahm dem Titel das Umbrechen: Das Wort von 41 Zeichen stand
quer über dem Rand der Karte, und die Prüfung blieb grün. Sie hatte nur
gemessen, ob ein KASTEN über den Abschnitt hinausgeht — der Kasten blieb
schmal (`min-w-0`), die Schrift lief aus ihm heraus. Jetzt zählt auch
`scrollWidth > clientWidth`. Wo ein langes Wort die Gefahr ist, gehört ein
langes Wort in die Prüfung UND die Messung an die Schrift.

**Eine Uhrzeit mit Minuten beweist nichts, wenn beide Zeitpunkte in derselben
Minute liegen (§371).** „Stand vom 21:29 Uhr" beim ersten und beim zweiten
Öffnen: Eine Zeile, die nie neu gesetzt wird, sähe genauso aus. Die Prüfung
stellt die Uhr des Browsers vor dem zweiten Öffnen zehn Minuten vor
(`page.clock.setFixedTime`) — dann steht die neue Zeit da oder nicht.

**Vor der Vorhersage nachsehen, ob der Fall im Ablauf überhaupt vorkommt
(§371).** `H76` („zählt auch von Konten, die nicht sorgeberechtigt sind")
sollte im Browser bei dem Kind auffallen, für das niemand eingetragen ist.
Für dieses Kind hat aber auch niemand geantwortet — es gab nichts, was
fälschlich zählen konnte. NICHT GEFUNDEN, und zu Recht; bewiesen ist die
Regel am Test und an der Schnittstelle. Die Gegenprobe ist mit ihrer
Begründung aus der Runde genommen, nicht umgedeutet.

**Eine neue Tabelle mit Kinderdaten heißt `Kind…` oder `Kita…` (§375).** Die
Tabelle für die Geräte der Eltern hieß zuerst `ElternPush`. Der Test, der das
Schema nach Tabellen mit Kinderdaten durchsucht (`kita-loeschkonzept.test.ts`),
blieb grün — obwohl die Tabelle nirgends eingetragen war: nicht beim Entfernen
aller Daten eines Trägers, nicht in der Auskunft, nicht im täglichen Lauf. Er
sucht nach dem Namen. Nach dem Umbenennen verlangte er eines nach dem
anderen. Ein Netz, das am Namen hängt, fängt nur, was richtig heißt.

**Nach JEDER Änderung an `src/` die ganze Reihe — sie hat es wieder gezeigt
(§375).** Die Tests zum neuen Teil waren grün, die Dateien daneben, die ich
für betroffen hielt, auch. Der ganze Lauf fand vier rote Tests in zwei Dateien, an die ich nicht
gedacht hatte (Verzeichnis und Fristenprüfung verlangen für jede Datenart der
Kinder einen Eintrag), und `laeufer.py muster` zwei Muster aus §356 und §366,
die das Ende einer Liste festhalten, an das ich angefügt hatte.

**Eine Höchstzahl gilt erst, wenn unter einer Sperre gezählt wird (§375).**
„Höchstens fünf Geräte" war zuerst: zählen, dann eintragen — in einer
Transaktion, aber ohne Sperre. Zwölf Anfragen im selben Augenblick hätten alle
„null" gelesen. Gefunden beim Durchlesen mit der Frage „Was habe ich VOR der
Sperre gelesen?" — es gab keine. Die Prüfung schickt jetzt zwölf zugleich und
erwartet fünf; die Gegenprobe `K144` nimmt die Sperre weg.

**Was eine Prüfung nie auslösen darf, räumt sie selbst aus dem Weg — auch für
den Fall eines eingebauten Fehlers (§375).** Keine Prüfung darf einen
Push-Dienst anrufen. Dass der Server an eine Adresse unter `example.invalid`
nicht schickt, genügt dafür nicht: Eine Gegenprobe kann genau diese Regel
wegnehmen oder die Probe an fremde Geräte lassen (`K157`). Bevor die Prüfung
eine Probe auslöst, löscht sie deshalb jede Zeile mit der Adresse eines echten
Dienstes und stellt fest, dass keine mehr da ist.

**Ein Check, an dem eine Gegenprobe auffallen soll, heißt nicht
„(Ausgangslage)" (§375).** „Der Lauf lässt das Gerät der Mutter stehen" stand
zuerst als Ausgangslage vor dem eigentlichen Abschnitt — dabei ist es die
Behauptung, an der `K165` auffällt. Eine rote Ausgangslage heißt „die Prüfung
konnte nicht anfangen", nicht „gefunden".

**Der Check, der die URSACHE nennt, steht vor denen, die ihre Folgen zeigen
(§375).** `K110` (das Konto kommt aus der Anfrage) fiel zuerst an „In der
Liste steht je Gerät …" auf: Das Gerät stand beim falschen Konto und fehlte
deshalb in der Liste. Richtig gefunden, aber die erste rote Zeile sagte nicht,
was falsch war. Der Check auf die Zeile in der Tabelle steht jetzt davor.

**Die Schlussprüfung läuft nicht über Mitternacht (§375).** Ihre
Browser-Prüfungen brauchten rund zwanzig Minuten; seit §399 fährt sie ALLE 59
(vorher 32 — die 26 älteren liefen wochenlang nicht mit, vier waren rot, und
niemand sah es) und braucht dafür rund 36 Minuten. Am 10.12.2026 liefen sie von
23:43 bis 00:05, und drei wurden rot, ohne dass am Programm etwas fehlte:
`kita-teilnahme` am Tageswechsel selbst (vier statt fünf Tage der AG),
`kita-heimweg` schon um 23:55 — Bens Heimweg „in dreißig Minuten" wird bei
23:59 gekappt und fällt ab etwa 23:20 aus den ersten fünf Zeilen —, und
`kita-eltern-erklaerung`, die gar nicht an der Uhr hängt (ihr `neuLaden`
wartet auf eine von drei Antworten; §377 in `STAND.md`). Was so rot wird,
läuft nach 00:04 noch einmal gegen DENSELBEN Bau, und im Stand steht, dass es
eine Wiederholung war und warum. Eine rote Prüfung wird nicht wiederholt, bis
sie grün ist: erst die erste rote Zeile lesen, dann sagen können, warum.

**`force: true` klickt auf die STELLE, nicht auf den Knopf (§399).** Liegt
etwas darüber, trifft der Klick das — und nichts meldet es. Seit §399 liegen
die Meldungen über den Masken; stehen zwei untereinander, deckt die zweite das
Kreuz der Akte zu. `kita-heimweg` schloss die Akte mit `force` und wurde rot,
zwei Zeilen NACH der Ursache: Die Akte war noch offen, gelesen wurde der alte
Stand. Wer mit `force` schließt, räumt vorher weg, was darüber liegen kann
(`meldungenZu` dort). Und der Fund dahinter gehört dem Programm, nicht der
Prüfung (§403 in `STAND.md`): Auch ein Mensch trifft dann die Meldung.

**Was für den Server geschrieben ist, kann im Browser landen — und das sehen
nur die Browser-Prüfungen (§407).** `prisma.ts` wird über `entities.ts` auch
in Bündel für den Browser gezogen. Dort ist der Klient der Datenbank eine
Attrappe, die bei jedem Zugriff wirft; solange niemand sie anfasst, fällt es
nicht auf. Der neue Haken fasste sie beim Laden an: 5033 von 5035
Systemprüfungen grün, alle Modultests grün — und auf jeder Seite, die das
Bündel lädt, eine Ausnahme in der Konsole. Sechs Browser-Prüfungen meldeten
es mit ihrem Check „keine Seite hat einen Fehler geworfen". Was beim LADEN
einer Datei geschieht, die auch der Browser bekommt, steht hinter `typeof
window === 'undefined'`.

**Eine Sitzung endet, wenn sich das Konto ändert — auch in einer Prüfung
(§407).** Nach einem neuen Kennwort, einer neuen Rolle, einem anderen Standort
gilt die Marke von vorher nicht mehr (401). Eine Prüfung, die danach mit
derselben Marke weiterfragt, wird rot, ohne dass etwas falsch ist — so in der
Kette zu §407 `a7` (die Kraft war umgezogen) und `ab-kita-eltern` (der Vater
hatte sein Kennwort geändert). Wer in einer Prüfung ein Konto ändert, meldet es
danach neu an; und wo es um die Sitzung selbst geht, zeigt sie die ALTE Marke
mit Absicht noch einmal vor (`a9-sitzungen.mjs`).

**Was einmal angemeldet wird, prüft eine Gegenprobe nur, wenn es bei jedem
Aufruf nachsieht (§407).** Der Haken am Klienten der Datenbank (`prisma.ts`)
wird einmal angemeldet, und in der Entwicklung überlebt der Klient jedes
Neuladen der Datei. Eine Gegenprobe am Haken hätte bis zum Neustart die ALTE
Fassung geprüft — unverändertes Programm, „nicht gefunden" oder, schlimmer,
gefunden aus einem anderen Grund. Angemeldet ist deshalb nur ein Verweis, der
bei jedem Aufruf die jüngste Fassung holt. Vor einer Runde an einem solchen
Haken: den Server einmal neu starten, wenn er älter ist als der Haken.

**Eine Prüfung, die mit erfundenen Werten durchkommt, bestätigt, dass die
Schnittstelle alles annimmt (§404).** `e-kommunikation` meldete ihr Gerät seit
§111 mit `https://push.example.invalid/…` und zwei Wörtern als Schlüssel an —
grün, und genau das war die Lücke (§376). Wo eine Prüfung etwas einträgt, das
von außen kommt, trägt sie es so ein, wie es von außen käme; und sie versucht
auch das, was NICHT gehen darf.

**Gegenproben aus `LOESCHT_MEHR` laufen in einer Kopie (§404).** Der Läufer
fährt sie nur gegen `therapie_ci_…`. So geht es: die Kopie mit frischer
Datenbank anlegen (`kopie-ohne-bau.sh` im Arbeitsordner der Sitzung — wie
Teil 1 der Kette, ohne das Bauen), IN der Kopie `npm run dev` starten und den
Läufer mit `GEGENPROBEN_WURZEL=<Kopie>` aufrufen: Er verändert dann die Dateien
der Kopie, und ihr Server lädt sie neu. Der eigene Baum bleibt unberührt.

**Eine Prüfung, die erweitert wurde, läuft einmal allein, bevor die Kette
startet (§399).** `alle-seiten-ohne-fehler` bekam die Seiten ohne Anmeldung
dazu und meldete in der Kette die Datenschutzerklärung: Sie SPRICHT über
fehlgeschlagene Anmeldungen. Das hätte ein Lauf von vier Minuten gezeigt.

**Ein Test prüft nur, was sein Name sagt — auch nebenbei nichts anderes
(§378).** Vier Tests zum Weg an Eltern hießen „nichts wird geworfen" und
schrieben `await expect(…).resolves.toBeUndefined()`. Damit prüfte jeder von
ihnen auch, WAS zurückkommt, und die Gegenprobe „der Weg gibt eine Zahl
zurück" (`J53`) fiel am ersten von ihnen auf statt an dem Test, der davon
handelt. Für „wirft nicht" genügt `await …`.

**Eine Gegenprobe baut EINEN Fehler ein (§378).** `J53` gab zuerst das
Ergebnis des Hinweises zurück — und wartete damit auch auf ihn. Das waren zwei
Fehler in einem, und gefunden wurde der andere. Vor einer Runde bei jedem
Muster fragen: Ändert es noch etwas außer dem, was sein Name sagt?

**Was nur ein Hinweis ist, hält die Anfrage nicht auf (§378).** Die erste
Fassung des Wegs wartete auf den Hinweis aufs Telefon; im Lauf „nicht
erschienen" hätte ein schweigender Mitteilungsdienst die Gruppenliste einer
Fachkraft aufgehalten. Kein Test hat das gefunden — es stand beim Durchlesen
da, bei der Frage „Wer ruft das auf, und WANN?". Bei jedem neuen `await`:
Wer wartet darauf, und was hat es mit seiner Anfrage zu tun? Was losgeschickt
statt abgewartet wird, braucht drei Tests: Der Weg hängt, er scheitert, er
wirft schon beim Aufruf.

**Wer Code umzieht, lässt sofort die Wächter und die Muster laufen (§378).**
Ein Wächter aus §354 und ein Muster (`P23`) hielten den Stapelversand an
seinem ALTEN Ort fest; beide wurden erst rot, als die ganze Suite und
`laeufer.py muster` liefen. Und ein Helfer, der eine Funktion im Quelltext
sucht, muss auch die generische finden (`name<` statt nur `name(`).

**`tsc` hinter einer Röhre meldet immer „0" (§379).** `npx tsc --noEmit | tail
-3; echo $?` gibt den Ausgang von `tail` aus. So stand „tsc sauber" da, während
eine neue Testdatei einen Schalter für reguläre Ausdrücke benutzte (`u`), den
es für ES5 nicht gibt. `tsc` ohne Röhre aufrufen und SEINEN Ausgang lesen —
und nach der LETZTEN neuen Datei, nicht davor.

**Ein Abschnitt darf nicht von dem leben, was ein früherer hinterlassen hat
(§379).** „Wer selbst ausschaltet, wird nicht wieder eingeladen" war grün,
weil fünf Abschnitte davor schon „Nicht jetzt" getippt war: Die Einladung
wäre so oder so nicht wiedergekommen. Gefunden beim Schreiben der Gegenprobe
(`C87`), an der Frage „Woran fiele das auf?" — bevor sie lief. Wer einen Check
schreibt, der sagt „X geschieht NICHT", stellt davor her, dass X geschähe.

**Von zwei Tests, die denselben Fall enthalten, steht der engere vorn
(§379).** „Ein zweites Abmelden fragt nicht noch einmal" enthält in seinem
zweiten Aufruf den Fall „ohne gemerkte Kennung". Stand er vor dessen eigener
Gegenprobe, wäre jeder Fehler dort zuerst bei ihm aufgefallen — unter dem
falschen Namen.

**Die Prüfung findet vor, was beim ZWEITEN Besuch da ist (§379).** Im Browser
der Prüfung ist der Service Worker nach dem Anmelden längst bereit. Beim
ersten Besuch an einem langsamen Netz ist er es nicht: Die Karte der
Mitteilungen hätte „kann nicht" gesagt, bis jemand neu lädt, und die
Einladung wäre ausgerechnet beim ersten Besuch nie erschienen. Keine Prüfung
hat das gefunden; es stand beim Nachlesen da, an der Frage „Was findet ein
Mensch vor, der zum ersten Mal kommt?". Seitdem stellt die Prüfung einen
späten Service Worker nach (`C96`).

**Eine nicht gefundene Gegenprobe erst LESEN, dann wiederholen (§379).** Der
Läufer legt die Ausgabe jeder Gegenprobe unter
`/tmp/okun-gegenproben/runde-<runde>/<Kennung>.log` ab — und überschreibt sie
beim nächsten Lauf derselben Kennung. `C77` wurde im ersten Durchgang nicht
gefunden; ich habe sie wiederholt, bevor ich das Protokoll gelesen hatte, und
sie wurde gefunden. Warum sie einmal durchging, lässt sich seitdem nur noch
vermuten. Also: die Datei zuerst wegkopieren.

**Ein Check, der nach einem Antippen auf die Seite sieht, hält fest, dass sie
dazwischen nicht neu gelesen hat (§379).** Liest die Seite nach dem Antippen
den Stand neu, zeigt sie das Richtige auch dann, wenn das Antippen selbst
nichts getan hat — der Fehler, den der Check finden soll, ist geheilt, bevor
er hinsieht. Im Entwicklungsmodus liest React beim Einhängen doppelt; eine
zweite Auskunft, die spät ankommt, genügt dafür (beobachtet an `C80`: Ohne
die Sperre der Knöpfe stieg die Zahl der Abfragen über das Antippen hinweg
von 7 auf 8). Der Check zu `C77` zählt
deshalb die Abfragen vor dem Antippen und danach, und die Hilfsfunktion, die
eine Seite öffnet, wartet, bis keine Abfrage mehr läuft.

**Nach `prisma generate` hält der laufende Entwicklungsserver den ALTEN Client
(§382).** Eine neue Tabelle gibt es für ihn dann nicht — die Prüfung meldet
Fehler, die es im Programm nicht gibt. Nach jeder Migration: den
Entwicklungsserver neu starten, dann erst prüfen.

**Eine neue Datenart der Beschäftigten braucht vier Stellen (§382).** Der
Katalog (`dsgvo-katalog.ts`), die Herleitung der Frist
(`dsgvo-fristenpruefung.ts`), das Verzeichnis (`dsgvo-verzeichnis.ts`) und das
Blatt (`npm run fristen:blatt`). Und: Ein Text, der die Kita-Edition nennt,
gehört in einen Eintrag mit `edition: 'kita'` — die PIN stand zuerst im
allgemeinen Eintrag „Zugang", und damit stand „Kita-Edition" im Verzeichnis
jedes Kunden. Gefunden hat es der Wächter „ohne Edition steht keine
Verarbeitung von Kinderdaten drin".

**Ein Test, der mit den Konstanten des Programms rechnet, prüft die Konstante
nicht (§382).** „Der fünfte: Die PIN ruht eine Viertelstunde" verglich mit
`PIN_PAUSE_MINUTEN` — aus der Viertelstunde eine Minute zu machen, hätte ihn
grün gelassen. Wo der Name eine Zahl nennt, steht sie im Test ausgeschrieben
(`D015`–`D017`).

**Was doppelt gesichert ist, braucht an der Schnittstelle ZWEI Eingriffe — und
ein Eintrag der Musterdatei hat EINE Datei (§382).** Ein ausgeschaltetes Gerät
verliert seinen Abdruck UND wird beim Ausweisen nach „eingeschaltet" gefragt;
fehlt nur eines, merkt die Schnittstelle nichts. Dafür gibt es Gegenproben mit
zwei Paaren in derselben Datei (`D153`, `D171`, `D174`); liegen die beiden
Stellen in verschiedenen Dateien, wird der zweite Eingriff in der ersten
nachgebaut (`D145`). Die einzelnen Eingriffe fallen an den Wächtern auf.
