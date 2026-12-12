# Kinder-Anwesenheit — Konzept

> **Stand 08.12.2026: Die Stufen 1 bis 5 sind gebaut und nachgewiesen.**
> Stufe 1 (§297–§302): der Schalter je Kunde, Kinder und Abholberechtigte,
> die Tagesliste der Fachkraft mit Dienstbindung, Kommen und Gehen, das
> Löschkonzept, die Oberflächen. Stufe 2 (§305–§309, vollständig seit
> §310/§313): der Zugang der Eltern — Einladung, „ist da" UND „ist weg" mit
> Bestätigung durch die Gruppe, Abmelden, „nicht erschienen" je Haus
> eingestellt, Abholpersonen mit Kennwort und Bestätigung durch die
> Einrichtung, die Warteschlange ohne Netz. Stufe 3 (§311–§312): das
> Türschild — ein Schild je Tür als NFC-Adresse und QR-Code, die Seite, die
> beim Öffnen meldet, und das Fenster für „War ein Versehen". Stufe 4
> (§315–§318): die Nachweise — die Belegung eines Jahres je Haus und Gruppe
> (auch als Datei) und die Jahresmeldung nach §47 Abs. 1 SGB VIII, die sich
> festhalten und ausdrucken lässt. Stufe 5, erster Teil (§320–§323): die
> Besetzungsregel je Haus, der Personalbedarf je Gruppe und Tag aus dem, was
> vereinbart ist, und der Dienstplan, der damit rechnet. Stufe 5, zweiter
> Teil (§324/§325): die Besetzung im Rückblick — an welchen Tagen in einer
> Gruppe so viele Kräfte eingestempelt waren, wie die bestätigt anwesenden
> Kinder gebraucht haben —, und ihre Zahlen werden festgeschrieben, bevor
> die Daten dahinter gesperrt oder ausgedünnt werden (§12.1.3). Aus Stufe 5
> offen ist allein die
> Stellenbemessung nach dem Landesschlüssel; sie braucht den heutigen
> Wortlaut (§12.1.2). Was genau es gibt und was offen ist, steht in
> `STAND.md` unter „Kita-Edition"; dieses Dokument bleibt das Konzept
> dahinter.
>
> **Nicht nachgewiesen ist, was nur ein Telefon zeigen kann:** ob beim
> Dranhalten ein neuer Tab entsteht (dann meldet die Seite von selbst) oder
> ein alter wiederverwendet wird (dann zeigt sie den Knopf), und was ein
> Telefon tut, das den Tab aus dem Speicher geworfen hat. Die Seite ist so
> gebaut, dass sie im Zweifel fragt statt meldet — der Versuch am Gerät
> steht in `DEINE-LISTE.md`.
>
> **Dreizehn Stellen sind anders gebaut als hier beschrieben** — jeweils
> bewusst, und hier vermerkt, damit Konzept und Programm nicht still
> auseinanderlaufen:
>
> - **§6.5 / §6.7** sagen, die Fristen gehörten in `dsgvo-katalog.ts`. Sie
>   stehen in einem EIGENEN Löschkonzept (`src/lib/kita/loeschkonzept.ts`):
>   Kinder haben eine andere Rechtsgrundlage, andere Fristen und andere
>   Auskunftsberechtigte als Beschäftigte. Geprüft werden beide Kataloge an
>   einer Stelle gegen das Schema.
> - **§8** nennt eine Anwesenheit je Kind und Tag; gebaut ist eine Zeile je
>   AUFENTHALT — ein Kind, das mittags zum Arzt geht und wiederkommt, hat
>   zwei. Und aus „Sorgeberechtigter" und „Abholberechtigter" ist EIN Kontakt
>   mit drei Schaltern geworden (sorgeberechtigt, abholberechtigt,
>   Notfallkontakt): Die Großmutter mit Vollmacht, die auch im Notfall
>   angerufen wird, wäre sonst zweimal da.
> - **Die Kontakte** gehen 30 Tage nach dem Ende der Betreuung — das Konzept
>   ließ die Frist offen („mit dem Träger zu klären"). Sie ist als Frage an
>   den Träger im Programm vermerkt, nicht als Feststellung.
> - **§5.4** sieht für die Dauervollmacht ein drittes „Siegel" vor (Kennwort
>   bestätigen, dann eine Zeit lang frei). Gebaut ist: Das Kennwort kommt
>   MIT der Eintragung und bestätigt genau diese eine. Ein Zeitfenster wäre
>   die schwächere Sicherung — in den Minuten danach ließen sich auf
>   demselben Telefon beliebig viele weitere Personen eintragen. Mehrere
>   Geschwister gehen trotzdem in einem Schritt.
> - **§5.5** sagt „Meldung an Gruppe und Eltern". Die Gruppe erfährt es
>   immer. Die Nachricht an die ELTERN gibt es, aber jedes Haus schaltet sie
>   selbst ein — von Haus aus ist sie AUS (Art. 25 Abs. 2 DSGVO:
>   datenschutzfreundliche Voreinstellung; und bei getrennt lebenden Eltern
>   erfährt sonst auch der davon, der an dem Morgen nicht gebracht hat). Sie
>   geht per E-Mail; seit §378 kommt ein Hinweis aufs Telefon dazu, ohne
>   Namen (§12.1.15). Bis §375 hingen Hinweise aufs Telefon am Mitarbeiter,
>   nicht am Konto. Die Regel selbst gilt JE HAUS, nicht je Träger.
> - **Eine Meldung der Eltern, die nie bestätigt wird**, kam im Konzept nicht
>   vor. Sie ist keine Anwesenheit: Sie zählt nicht mit, die Gruppe kann
>   nicht durchzählen, solange sie offen ist, und sie wird nach der
>   Protokollfrist (90 Tage) gelöscht statt nach fünf Jahren.
> - **Eltern werden mit „Sie" angesprochen**, die Beschäftigten weiter mit
>   „du". Ob eine Kita ihre Eltern duzt, entscheidet sie, nicht ihre Software.
> - **§4 „Das System … schaltet um"** — gebaut, aber nur in den zwei Lagen,
>   in denen es nichts zu deuten gibt (erwartet → „ist da"; da → „ist weg").
>   In jeder anderen FRAGT die Seite: bei mehreren eigenen Kindern an der
>   Tür, wenn schon eine Meldung wartet, wenn das Kind heute schon gegangen
>   oder abgemeldet ist — und in den ersten zehn Minuten nach dem Kommen.
>   Das Letzte stand nicht im Konzept: Beide Eltern halten ihr Telefon dran,
>   die Fachkraft hat die erste Meldung schon bestätigt, und der zweite Tipp
>   wäre eine Abholung zwanzig Sekunden nach der Ankunft.
> - **§4 „… beim Öffnen"** — die Seite meldet nur, wenn der Aufruf ein
>   frischer Tipp war. Ein neu geladener oder vom Telefon wiederhergestellter
>   Tab, eine Seite im Hintergrund, eine vom Browser vorausgeladene Seite und
>   ein Umweg über die Anmeldung von mehr als zehn Minuten melden nichts. Das
>   Konzept kannte diese Fälle nicht; ohne die Regel meldete der Tab vom
>   Morgen mittags eine Abholung, die niemand abgegeben hat.
> - **§4 „Er sagt, an welcher Tür jemand steht"** — gespeichert wird, DASS
>   an einer Tür gemeldet wurde, nicht an welcher. Für eine Kita mit einem
>   Schild je Gruppenraum trägt die Tür nichts bei, was die Gruppe des Kindes
>   nicht schon sagt. Im Hort (Stufe 9: Kind wechselt zwischen Räumen) wird
>   die Tür zur Information — dann kommt sie dazu.
> - **§4 erwog zwei Aufkleber für den Fall ohne Netz.** Gebaut ist einer:
>   Ohne Netz kennt die Seite den Stand nicht und bietet deshalb BEIDE
>   Meldungen an; getippt wird, was zutrifft, und nachgereicht mit der
>   Uhrzeit des Tippens. Eine Meldung von gestern wird abgewiesen, nicht
>   umgedeutet.
> - **§10 Stufe 4 „Jahresmeldung"** — gebaut ist die ZAHL der belegten Plätze
>   zu einem frei wählbaren Stichtag, mit zwei Aufteilungen zur Einordnung
>   (nach Gruppe, nach Alter in drei festen Stufen). Nicht gebaut ist ein
>   Formular einer Behörde: Welche Stelle was in welcher Form will, ist je
>   Land verschieden und steht als Frage an den ersten Träger in
>   `DEINE-LISTE.md`. Die Aufteilung nach Betreuungsumfang (in Berlin vier
>   Stufen, §12.1.1) kommt mit Stufe 5 — sie braucht dieselbe landesabhängige
>   Einstellung wie der Schlüssel.
> - **„Festhalten" ist unwiderruflich — also nur mit der Zahl vor Augen**
>   (§318, stand im Konzept nicht): Die Seite schickt die Zahl mit, die sie
>   zeigt, und der Server hält nichts fest, wenn er inzwischen anders zählt.
>   Gespeichert wird trotzdem immer SEINE Zählung, nie die mitgeschickte.
> - **§1 und §10 Stufe 5 „der Fachkraft-Kind-Schlüssel wird belegbar … pro
>   Tag, pro Gruppe"** — das hat ZWEI Dinge unter einem Wort geführt, und der
>   Wortlaut des Gesetzes hat es gezeigt (§12.1.2, gelesen am 08.12.2026).
>   Der Personalschlüssel des Landes ist eine STELLENBEMESSUNG über das Jahr,
>   mit allen Ausfallzeiten darin; er sagt nicht, wie viele Erwachsene um zehn
>   Uhr in einem Raum stehen, und er lässt sich nicht „je Tag und Gruppe"
>   belegen. Was der Dienstplan braucht und was sich je Tag belegen lässt, ist
>   die BESETZUNG IM RAUM — die legt der Träger fest. Gebaut ist deshalb eine
>   Besetzungsregel je Haus als Einstellung, OHNE mitgelieferte Zahlen. Die
>   Zahlen des Landes stehen nirgends im Programm.
> - **§6.5 „Zahlen bleiben, Namen gehen"** hat eine Folge, die dort nicht
>   stand: Von einem Tag hinter der Aufbewahrungsfrist bleibt, wie viele
>   Kinder DA waren — nicht, wie viele Plätze belegt waren. Die Kinder, an
>   denen das hinge, gibt es dann nicht mehr. Die Auswertung zeigt für
>   solche Tage „—" und sagt, warum. Was auf Dauer bleibt, sind die
>   festgehaltenen Jahresmeldungen: Sie sind Zahlen.
>
> Alles ab hier ist der Vorschlag zur Besprechung vom 01.12.2026, mit den
> Entscheidungen vom 07.12. Wo ich etwas nachgelesen habe, steht die Quelle
> dabei; wo ich rate, steht, dass ich rate.

---

## 0. Die Kurzfassung

Zwei Dinge an der Ausgangsidee muss ich gerade rücken, bevor wir über den
Rest reden — beide nachgemessen, nicht erinnert:

1. **Wallet + billiger NFC-Aufkleber gibt es nicht.** Das sind zwei
   verschiedene Techniken, die nur gleich klingen. Details in §3.
2. **Das automatische Aufgehen beim Dranhalten verschwindet gerade.** Android
   16 und 17 haben es in zwei Schritten abgeschafft; Apple hatte es nie.
   Details in §4.

Was bleibt, ist trotzdem ein gutes Produkt — nur mit einem anderen Schwerpunkt
als gedacht. Und es gibt einen Grund, warum **genau wir** dieses Modul bauen
sollten und nicht irgendwer: §1.

---

## 0.5 Entscheidungen vom 07.12.2026

| Frage | Entscheidung |
|---|---|
| Erstkunde / Bundesland | **Berlin zuerst**, verkaufen wollen wir überall. Folge: §12.1 |
| Einstempeln ohne Dienst | **Öffnet nichts** — der Dienstplan ist das Tor, nicht die Stechuhr. §5.1.1 |
| Wer die App ablehnt | **Gruppengerät.** Es bestätigt ohnehin nur einer je Gruppe. §5.3 |
| Zugriffsprotokoll | **Ja, auch das Öffnen der Liste** — gegen meinen ersten Rat, überzeugend. §5.1.2 |
| Dauervollmacht | **Eltern tragen ein, die Einrichtung bestätigt.** Passwort allein reicht nicht. §5.4 |
| „Kind nicht erschienen" | **Uhrzeit stellt die Einrichtung ein**, Meldung an Gruppe **und** Eltern. §5.5 |
| Meldung oder Bestätigung | **Die Fachkraft bestätigt.** |
| Womit bestätigt sie | **Mit der App, die sie ohnehin für die Zeiterfassung hat.** Kein Tablet nötig. |
| Was sie dabei sehen darf | **Nichts im Privaten.** Ausgearbeitet in §5.1 — mit einem Einwand. |
| Aufkleber | **Einer pro Tür.** |
| Zugang | **Einer je Erwachsenem**, nicht je Familie. |
| Tablet | **Wahlweise je Einrichtung** — Grundbetrieb ohne, Tablet-Betrieb für die, die wollen. §5.2 |
| Abholberechtigte | **Sofort, Stufe 1.** |
| **Umfang** | **Voller Umfang als „OKUN Workforce — Kita-Edition"**, je Kunde freischaltbar. Alles, was HortPRO kann, außer Portfolio. §10.6 |
| **Hort** | **Wird mitgebaut** — Chip und Lesegerät für Kinder, die allein kommen. §10.6.3 |
| **Hardware** | **Wir stellen sie, zur monatlichen Miete.** §10.6.4 |

---

## 1. Warum das zu OKUN Workforce gehört

Es gibt ein Dutzend Kita-Apps, die Anwesenheit erfassen. Keine davon plant
Dienste. Wir schon — und damit schließt sich ein Kreis, den sonst niemand
schließen kann:

```
Kinder anwesend  →  Fachkraft-Kind-Schlüssel  →  Besetzungsbedarf  →  Dienstplan
```

Im Programm steht das schon fast alles. `PlanningUnit` kennt den Typ
`gruppe`, hat ein Feld `minStaff` und ist genau die Einheit, mit der der
Rechendienst plant. Heute ist `minStaff` eine **feste Zahl, die jemand
geschätzt hat**. Mit diesem Modul wird daraus eine gerechnete:

* Montag sind 9 von 22 Kindern abgemeldet (Ferien) → die Gruppe braucht eine
  Kraft weniger → die kann woanders einspringen, statt dass jemand aus dem
  Frei geholt wird.
* Umgekehrt: Drei Gruppen melden vormittags voll → der Plan weiß vorher, dass
  es eng wird, nicht hinterher.
* Und die Leitung kann **belegen**, dass der Schlüssel eingehalten war —
  rückwirkend, pro Tag, pro Gruppe.

Das ist der eigentliche Wert. Die Anwesenheitserfassung allein ist ein
Nebenprodukt, das viele können.

---

## 2. Was das Gesetz verlangt — und was das für uns bedeutet

Nachgelesen am 01.12.2026 auf `gesetze-im-internet.de`, **§47 SGB VIII**
(„Melde- und Dokumentationspflichten, Aufbewahrung von Unterlagen"), wörtlich:

> **Abs. 1:** „… die **Zahl der belegten Plätze** ist jährlich einmal zu
> melden."

> **Abs. 2:** „Der Träger einer erlaubnispflichtigen Einrichtung hat den
> Grundsätzen einer ordnungsgemäßen Buch- und Aktenführung entsprechend
> Aufzeichnungen über den Betrieb der Einrichtung und deren Ergebnisse
> anzufertigen sowie eine **mindestens fünfjährige Aufbewahrung** der
> einrichtungsbezogenen Aufzeichnungen sicherzustellen. … Die Dokumentations-
> und Aufbewahrungspflicht umfasst auch die Unterlagen zu räumlichen,
> wirtschaftlichen und personellen Voraussetzungen nach §45 Absatz 2 Satz 2
> Nummer 2 **sowie zur Belegung der Einrichtung**."

Drei Folgerungen:

| | |
|---|---|
| **Aufbewahrung** | **Mindestens fünf Jahre**, bundesweit. Keine Schätzung — das steht da. Länderrecht und Zuwendungsbescheide können **länger** verlangen, nie kürzer. |
| **Was aufzubewahren ist** | Unterlagen „zur Belegung der Einrichtung". Das ist die Belegung, nicht zwingend die tagesgenaue Anwesenheit jedes einzelnen Kindes. Ob die verlangt ist, folgt aus Landesrecht und Finanzierungsvereinbarung — **das habe ich nicht geprüft und weiß es nicht.** |
| **Ein fertiges Feature** | „Die Zahl der belegten Plätze ist jährlich einmal zu melden." Das kann das Modul auf Knopfdruck ausgeben. Eine Pflicht, die heute jemand von Hand erfüllt. |

**§45 SGB VIII** habe ich ebenfalls gelesen: Dort steht zu Aufzeichnungen,
Dokumentation oder Anwesenheit **nichts** — die Pflicht sitzt allein in §47.

---

## 3. Wallet und NFC — was es wirklich gibt

Die Idee war: Wallet-Pass aufs Handy, Handy an den Aufkleber, fertig. Das
geht so nicht, und zwar aus einem grundsätzlichen Grund — es sind **zwei
entgegengesetzte Richtungen**:

| | Wer liest wen? | Hardware an der Tür | Geht das? |
|---|---|---|---|
| **Passiver Aufkleber** | Das **Handy liest** den Aufkleber | NTAG213-Sticker, ~0,30 € | **Ja** — aber nur mit der App/dem Browser, nie mit Wallet |
| **Wallet-Pass mit NFC** | Ein **Lesegerät liest** das Handy | Zertifizierter VAS-Leser, der Apple Pay beherrscht | Technisch ja, praktisch nein |

Apples eigene Dokumentation (`developer.apple.com/wallet/loyalty-passes/`,
abgerufen 01.12.2026) beschreibt es durchgehend so, dass **das Lesegerät
aktiv** ist:

> „customers simply hold their iPhone to the NFC reader, waking the device and
> instantly pulling up the relevant pass from Apple Wallet"

> „This experience is enabled by a protocol called Apple Pay Value Added
> Services (VAS), which can be implemented on contactless terminals"

Und für NFC am Pass braucht es eine eigene Freigabe von Apple:

> „you'll need to request an NFC certificate and confirm that the following
> three components are certified…" — nämlich der Pass, **das Lesegerät**
> („must already accept Apple Pay and be certified for VAS") und die
> Kassensoftware.

NFC-Tags kommen in Apples Unterlagen genau einmal vor — als **Verteilweg**
für Pässe, in einer Liste neben E-Mail, SMS und QR-Code:

> „Easily distribute passes using your app, App Clips, SMS, email, near field
> communication (NFC) tags, and QR codes."

**Was das heißt:** Kein Apple-Zertifikat beantragen, keine VAS-Lesegeräte
kaufen (die kosten das Hundertfache der Sticker und müssen Apple Pay können).
Die Idee ist nicht falsch — sie beschreibt nur ein anderes System, nämlich
Zutrittskontrolle, wie bei einem Werksausweis.

**Was Wallet trotzdem könnte** (und das halte ich für ausprobierenswert, aber
ich konnte es **nicht nachlesen** — Apples Feldbeschreibungen laden nur mit
JavaScript und blieben hier leer): Ein Pass mit Ortsbezug kann auf dem
Sperrbildschirm auftauchen, wenn man an der Kita ankommt, und von dort die App
öffnen. Das wäre ein **Abkürzer**, kein Ersatz für den Aufkleber. Bevor wir
das einplanen, müsste jemand mit einem iPhone und einem Apple-Entwicklerkonto
nachsehen; ich kann es von hier nicht.

---

## 4. Der Aufkleber an der Tür — was 2026 wirklich passiert

Hier muss ich die zweite Erwartung dämpfen. Die Android-Dokumentation sagt es
selbst (`developer.android.com/develop/connectivity/nfc/nfc`, abgerufen
01.12.2026):

> „Starting in Android 16, scanning NFC tags that store web links … triggers
> the `ACTION_VIEW` intent instead of the `ACTION_NDEF_DISCOVERED` intent.
> **Beginning with Android 17, scanning such a tag surfaces an „open link"
> notification, requiring explicit user interaction** to trigger the
> `ACTION_VIEW` intent."

Dazu zwei weitere Einschränkungen aus derselben Quelle:

> „the system won't dispatch NFC intents to applications that are in a stopped
> state (e.g. if the application has never been launched by the user…)"

> „Android-powered devices are usually looking for NFC tags **when the screen
> is unlocked**"

Auf dem iPhone war es nie automatisch: Dort erscheint eine Mitteilung, die man
antippen muss. (Das ist allgemein bekannt, aber **ich konnte es bei Apple
nicht nachlesen** — die Core-NFC-Seiten blieben leer. Es gilt hier als
unbestätigt.)

**Die nüchterne Rechnung**, wie viele Handgriffe es wirklich sind:

| Weg | Handgriffe |
|---|---|
| Aufkleber, Android ≤15 | entsperren → dranhalten → **2** |
| Aufkleber, Android 17+ / iPhone | entsperren → dranhalten → Mitteilung antippen → **3** |
| App öffnen und Knopf drücken | entsperren → App antippen → Knopf → **3** |
| QR-Code scannen | entsperren → Kamera → zielen → antippen → **4** |

**Der Aufkleber spart also bald keinen einzigen Handgriff mehr gegenüber
„App auf, Knopf drücken".** Was er weiterhin bringt:

* Er ist ein **Gedächtnisanker**. Ein Ding an der Tür, an das man das Handy
  hält, wird zur Gewohnheit. Ein Knopf in einer App wird vergessen.
* Er sagt, **an welcher Tür** jemand steht. Im Hort, wo das Kind zwischen
  Hausaufgabenraum, Turnhalle und Außengelände wechselt, ist das die ganze
  Information.
* Er ist ein **schwaches** Indiz, dass jemand wirklich da war.

Schwach, weil ein NTAG213 beschreibbar ist: Man kann ihn in zwei Minuten
kopieren. **Der Aufkleber ist Bequemlichkeit, kein Beweis.** Wer ihn als
Beweis verkauft, baut sich eine Lüge ein.

### Mein Vorschlag

**Ein Aufkleber pro Tür, nicht zwei.** Das System weiß, ob das Kind gerade
da ist, und schaltet um. Begründung: Mit zwei Aufklebern gibt es einen
falschen; mit einem gibt es keinen. Die App zeigt groß, was passiert ist
(„Mia ist angemeldet — 7:42"), und bietet zwei Minuten lang „War ein
Versehen".

Ihre Variante mit zwei Aufklebern hat einen echten Vorteil: Sie ist auch dann
eindeutig, wenn das Handy kein Netz hat und die App den Stand nicht kennt.
Das ist eine Abwägung, die wir treffen sollten — ich halte den einen für
besser, aber nicht überwältigend.

**Und: Der Aufkleber darf nie der einzige Weg sein.** Daneben hängt derselbe
Vorgang als QR-Code, und in der App steht derselbe Knopf. Ein Elternteil mit
einem Handy ohne NFC — die gibt es — darf nicht vor der Tür stehen.

---

## 5. Die rechtlich entscheidende Frage: Wer meldet, wer bestätigt?

Das ist die wichtigste Entscheidung im ganzen Konzept, und sie ist keine
technische.

**Die Aufsichtspflicht beginnt nicht, wenn ein Elternteil auf einen Aufkleber
tippt.** Sie beginnt, wenn eine Fachkraft das Kind übernimmt. Ein System, in
dem der Tipp der Eltern „die Anwesenheit" ist, behauptet etwas über die
Aufsicht, was nicht stimmt — und im Streitfall steht die Einrichtung damit
schlechter da als mit einer Liste auf Papier.

**Vorschlag: zwei Ebenen, sauber getrennt.**

| | Wer | Was es ist |
|---|---|---|
| **Meldung** | Eltern (Aufkleber, QR, Knopf) | „Mia ist da" / „Mia ist weg" — eine Mitteilung |
| **Bestätigung** | Erzieher:in | Der Nachweis. Ein Tipp für die ganze Gruppe, einmal am Vormittag. |

Die Gruppenansicht zeigt die Meldungen laufend (das ist der Nutzen für die
Fachkraft: Sie sieht beim Hereinkommen, wer schon da ist). Der **bestätigte**
Stand ist das, was in die Aufbewahrung nach §47 geht, was den Schlüssel
belegt und was in die Jahresmeldung einfließt.

Kosten: **ein Tipp pro Gruppe pro Tag.** Nutzen: Die Zahlen halten einer
Prüfung stand.

### 5.1 Was die Fachkraft auf ihrem privaten Handy sieht

Die Vorgabe: Die Fachkraft bestätigt mit der App, die sie ohnehin für die
Zeiterfassung hat — **kein Tablet muss angeschafft werden**. Und sie soll
auf ihrem privaten Gerät **keine Kinderdaten durchblättern** können, sondern
nur bestätigen, dass ein gemeldetes Kind wirklich angekommen ist.

Der erste Teil ist richtig und macht das Produkt verkäuflich. Beim zweiten
muss ich widersprechen, und zwar aus einem Grund, der schwerer wiegt als
Datensparsamkeit:

**Eine Fachkraft, die nur Pop-ups sieht, kann bei einem Feueralarm nicht
sagen, wer in ihrer Gruppe ist.**

Fünf Lagen, in denen die Liste gebraucht wird und ein Pop-up nicht reicht:

| | |
|---|---|
| **Räumung** | Wer muss draußen stehen? Ohne Liste gibt es keine Antwort. Das ist der Grund, aus dem ich hier nicht nachgebe. |
| **Schlüssel** | Wie viele Kinder sind um 9:30 da? Danach richtet sich, ob eine Kraft gehen kann. |
| **Nicht erschienen** | Ein Kind ist weder da noch abgemeldet. Dem muss jemand nachgehen. |
| **Ohne App gebracht** | Oma bringt Leon. Die Fachkraft muss ihn finden können, um ihn einzutragen. |
| **Abholung** | Wer darf das Kind mitnehmen? |

**Der Vorschlag: nicht das Gerät entscheidet, sondern der Dienst.**

| Zustand | Was auf dem Handy zu sehen ist |
|---|---|
| **Nicht eingestempelt** | Nichts. Das Kinder-Fenster existiert nicht, es gibt keinen Namen zu sehen und nichts auf dem Gerät. |
| **Eingestempelt, einer Gruppe zugeteilt** | Die Liste dieser einen Gruppe, für diesen Tag — solange der Dienst läuft. |
| **Ausgestempelt** | Die Liste wird vom Gerät geräumt. Was bleibt, liegt auf dem Server. |

Das löst beide Sorgen getrennt, die in „privat nichts sehen" zusammenstecken:

* **Unbefugtes Nachsehen** — unmöglich, weil außerhalb des Dienstes nichts da
  ist. Nicht verborgen: nicht abrufbar.
* **Daten auf dem privaten Gerät** — nichts wird über das Dienstende hinaus
  zwischengespeichert. Handy verloren heißt: keine Kinderdaten verloren.

**Und das Schönste daran: Welche Gruppe das ist, sagt der Dienstplan.** Das
System weiß längst, wer heute in welcher Gruppe arbeitet — der Rechendienst
teilt jedem Eintrag seine Einheit zu, Springer eingeschlossen. Wer heute in
Gruppe 3 aushilft, sieht heute Gruppe 3. **Niemand muss eine zweite
Berechtigungsliste pflegen, und sie kann deshalb auch nicht veralten.**

Was trotzdem von der ursprünglichen Idee bleibt: **Die Bestätigung kommt zur
Fachkraft, nicht die Fachkraft zur Bestätigung.** Meldet ein Elternteil ein
Kind, erscheint die Meldung in der laufenden Dienstansicht. Sie muss keine
Liste suchen, um ihre Arbeit zu tun — sie kann sie nur, wenn sie sie braucht.

### 5.1.1 „Und wenn ich mich zu Hause einstempele?"

Die Frage trifft genau die Schwachstelle — und die Antwort steht schon im
Programm. **Einstempeln allein öffnet gar nichts.** Drei Bedingungen, alle
drei:

| | |
|---|---|
| **1. Der Dienstplan weist mich heute dieser Gruppe zu** | Das ist das Tor. |
| **2. Ich bin eingestempelt** | Das ist der Schalter. |
| **3. Es ist innerhalb meiner Dienstzeit** (mit Karenz) | Das ist das Fenster. |

Wer **ohne Dienst** einstempelt, hat keine Gruppe — und sieht deshalb nichts.
Kein Sonderfall, keine zusätzliche Sperre: Es gibt schlicht nichts, was sich
öffnen ließe. Das Programm erlaubt das Einstempeln ohne Dienst ausdrücklich
(§203: „Ohne geplanten Dienst wird gefragt, nicht gesperrt") und fragt nach
einem Grund, den die Leitung sieht. Das bleibt so — es ist richtig, denn
manchmal arbeitet jemand wirklich ungeplant.

**Zwei verschiedene Probleme, die man nicht verwechseln darf:**

* *Zu Hause einstempeln, um Zeit zu schinden* → ein Problem der
  Zeiterfassung. Dafür gibt es §203 und die Rückfrage.
* *Zu Hause einstempeln, um Kinderdaten zu lesen* → ein Problem des
  Datenschutzes. Dafür gibt es die drei Bedingungen oben.

Übrig bleibt ein schmaler Fall: Ich habe heute wirklich Dienst in Gruppe 3
und stempele um 5 Uhr vom Sofa aus ein, um die Liste zu lesen. Den fängt
Bedingung 3 größtenteils ab — und den Rest fängt **das Zugriffsprotokoll**
(§5.1.2). Ortsdaten der Mitarbeiter erheben wir dafür **nicht**: Wo eine
Fachkraft sich gerade aufhält, geht uns nichts an, und eine
Standortüberwachung von Beschäftigten wäre ein ungleich größerer Eingriff als
der Schaden, den sie verhindert.

**Ein Notausgang muss sein.** Wenn das Einstempeln nicht durchgeht, weil an
der Tür kein Netz ist, öffnet der Dienst allein die Liste — und das wird
protokolliert. Eine Fachkraft, die um 6:30 mit zwanzig ankommenden Kindern
vor einer leeren App steht, ist das schlechtere Ergebnis.

### 5.1.2 Das Zugriffsprotokoll

**Entschieden: Auch das Öffnen der Liste wird protokolliert.** Ich hatte
dagegen geraten; der Einwand überzeugt mich — es ist die einzige Stelle, an
der sich ein Missbrauch überhaupt nachweisen ließe, und es schließt genau den
schmalen Fall aus §5.1.1.

Drei Bedingungen, damit daraus keine Mitarbeiterüberwachung wird:

1. **Das Protokoll ist selbst personenbezogene Beschäftigtendatenverarbeitung.**
   Wo es einen Betriebsrat gibt, ist es mitbestimmungspflichtig (§87 Abs. 1
   Nr. 6 BetrVG — eine technische Einrichtung, die zur Überwachung von
   Verhalten und Leistung geeignet ist). **Das gehört in den Vertrag mit dem
   Träger, nicht in eine Fußnote.**
2. **Lesen darf es nicht jeder.** Die Leitung aus gegebenem Anlass und die
   oder der Datenschutzbeauftragte — nicht die Gruppenleitung im Alltag und
   erst recht keine Auswertung „wer schaut wie oft".
3. **Es hat eine eigene, kurze Frist** und einen eigenen Eintrag im
   Löschkonzept. Ein Protokoll ohne Frist ist in drei Jahren das größte
   Datenpaket im Haus.

### 5.2 Zwei Betriebsarten, je Einrichtung wählbar

| | **Grundbetrieb** (Standard) | **Gruppengerät** |
|---|---|---|
| Eltern melden | eigenes Handy: Aufkleber, QR oder Knopf | genauso |
| Fachkraft bestätigt | eigenes Handy, eingestempelt | am Tablet im Gruppenraum, mit PIN |
| Anschaffung | **keine** | ein Tablet je Gruppe |
| Hürde beim Verkauf | keine | Hardware muss erst gekauft werden |

Der Grundbetrieb ist das, womit wir verkaufen: **kein Gerät, keine
Installation, kein Hygienekonzept.** Das Gruppengerät ist eine Einstellung
am Standort für die, die es wollen.

**Zwei Dinge am Tablet, die man vorher wissen muss:**

1. **Ein Tablet ist ein geteiltes Gerät.** Es darf nicht als Person angemeldet
   sein, sonst steht unter jeder Bestätigung derselbe Name, und „wer hat
   bestätigt" ist wertlos. Es meldet sich als **Gerät einer Gruppe** an, und
   wer bestätigt, weist sich mit einer kurzen PIN aus.
2. **Ein Tablet im Flur ist ein Bildschirm, den fremde Eltern lesen können.**
   Eine Liste mit Kindernamen an der Garderobe ist ein Datenleck mit
   Standfuß — das Handy hat dieses Problem nicht. Deshalb: Das Gruppengerät
   steht **im Gruppenraum**, zeigt im Ruhezustand nichts und gibt die Liste
   erst nach PIN frei.

**Was ich nicht bauen würde: einen Eltern-Kiosk an der Tür.** Damit ein
Elternteil dort sein Kind auswählen kann, müsste der Bildschirm Namen
zeigen — und damit sieht sie jeder, der ansteht. Dafür ist das eigene Handy
da.

**Die Eltern-App bleibt in beiden Betriebsarten.** Urlaube, Abmeldungen und
Vollmachten liegen bei den Eltern, nicht am Tablet — das Tablet ersetzt nur
das Handy der Fachkraft.

### 5.3 Wer die App nicht aufs private Handy nehmen will

Das ist kein Randfall und keine Störrigkeit. **Ein Arbeitgeber kann nicht
verlangen, dass jemand sein privates Telefon für die Arbeit hergibt** — wer
das Gerät verlangt, muss es stellen. Eine Lösung, die darauf baut, dass alle
mitmachen, steht auf Sand.

Zwei Dinge entschärfen das, und zusammen reichen sie:

**1. Es müssen gar nicht alle.** Bestätigt wird **je Gruppe**, nicht je
Person. Eine Fachkraft pro Gruppe und Schicht genügt — in einer Gruppe mit
drei Kräften reicht ein Gerät. Das ist ein ganz anderer Satz gegenüber dem
Träger als „jede Erzieherin braucht die App".

**2. Das Gruppengerät ist der Ausweg, nicht nur die Kür.** Darum steht es in
§5.2 als wählbare Betriebsart und nicht als Sonderwunsch: Eine Einrichtung,
in der jemand ablehnt, braucht ein Tablet je Gruppe — und das ist eine
Anschaffung von unter 200 €, keine Infrastruktur.

*Nebenbei, und das ist ein Verkaufsargument:* Dieses Gerät löst dasselbe
Problem auch für die **Zeiterfassung**. Wer heute die App ablehnt, stempelt
gar nicht; mit einem Gruppengerät geht beides. Ein Gerät, zwei gelöste
Probleme.

### 5.4 Dauervollmacht — wie sicher muss das sein?

Das ist die **sicherheitskritischste Stelle des ganzen Moduls.** Überall
sonst geht es um Zahlen; hier geht es darum, wem ein Kind mitgegeben wird.

Die Frage war: Reicht Passwort, vielleicht mit zweitem Faktor? **Nein — und
zwar nicht, weil die Anmeldung zu schwach wäre, sondern weil Anmeldung hier
die falsche Art von Schutz ist.** Wer ein unbeaufsichtigtes, entsperrtes
Handy in die Hand bekommt, ist angemeldet. Ein zweiter Faktor beim Öffnen
(§289) hilft dagegen, aber er ist ein einzelnes Schloss an einer Tür, hinter
der ein Kind steht.

**Vorschlag: dasselbe Zwei-Augen-Prinzip wie bei der Anwesenheit.**

| Schritt | Wer |
|---|---|
| Vollmacht **eintragen** | Sorgeberechtigte:r — mit erneuter Passworteingabe |
| Vollmacht **gültig machen** | Die Einrichtung bestätigt sie |

Der zweite Schritt ist der eigentliche Schutz: **Selbst wer die App
vollständig übernimmt, bekommt kein Kind mit — die Kita gibt niemanden an
jemanden heraus, den sie nicht bestätigt hat.** Das ist ein Schutz, den kein
Passwort der Welt ersetzt, und er kostet die Einrichtung einen Blick auf eine
Meldung.

Dazu vier Dinge, die sich aus der Sache ergeben:

* **Erneute Passworteingabe beim Eintragen.** Dafür gibt es das Muster im
  Programm schon zweimal — das Lohnsiegel (§201) und das Öffnungssiegel
  (§289): ein kurzlebiges, signiertes Siegel nach erneuter Bestätigung. Ein
  drittes derselben Bauart, kein neues Verfahren.
* **Alle Sorgeberechtigten werden benachrichtigt**, wenn eine Vollmacht
  hinzukommt. Bei getrennt lebenden Eltern ist das keine Nebensache, sondern
  der Punkt.
* **Jede Vollmacht hat ein Ende.** Auch die „Dauer"-Vollmacht — das Programm
  hat die Lehre schon an zwei Stellen stehen: „Eine Sperre ohne Ende steht in
  zwei Jahren noch da." Vorschlag: höchstens bis zum Ende des
  Betreuungsjahres, danach bestätigen.
* **Widerruf wirkt sofort.** Das ist der kritische Weg des ganzen Moduls: Ein
  „ab sofort nicht mehr" muss in Sekunden am Gruppengerät sein, nicht beim
  nächsten Abgleich. Dafür die Push-Zustellung, die es schon gibt.

**Was das System nicht leistet:** Es sagt der Fachkraft, **wer** abholen
darf — nicht, **ob der Mensch vor ihr diese Person ist**. Die Identifizierung
an der Tür bleibt analog (nachfragen, Ausweis). Ein Foto der abholenden
Person wäre denkbar, ist aber die Einwilligung eines Dritten und gehört nicht
in Stufe 1.

### 5.5 Wenn ein Kind nicht kommt und nicht abgemeldet ist

**Die Einrichtung stellt die Uhrzeit selbst ein** — jede Kita hat da ihre
eigene Gepflogenheit, und eine fest eingebaute Neun Uhr wäre für den Hort
sinnlos.

Eine Verfeinerung, die ich vorschlagen würde: **Nicht eine Uhrzeit fürs ganze
Haus, sondern die vereinbarte Bringzeit des Kindes plus Karenz.** Ein Kind,
das vertraglich ab 12:00 kommt, darf um 9:00 nicht als vermisst gemeldet
werden. Also: vereinbarter Beginn + eingestellte Karenz; für Kinder ohne
vereinbarte Zeit die Hausuhrzeit als Rückfall.

**Die Meldung geht an beide Seiten** — an die Gruppe **und** an die
Sorgeberechtigten. Die Eltern können aus der Meldung heraus direkt
antworten:

> **Mia ist noch nicht angekommen.**
> [ Wir kommen später ] [ Mia ist heute nicht da ]

Zwei Gedanken zur Formulierung: Die Nachricht muss **ruhig und sachlich**
sein — ein Elternteil, das am Arbeitsplatz eine Alarmmeldung über sein Kind
bekommt, erschrickt. Und sie darf **nicht nach Vorwurf klingen**: Der
häufigste Grund ist, dass jemand das Abmelden vergessen hat.

*Nebenwirkung, die man wissen muss:* Diese Meldung sagt den Eltern, dass ihr
Kind **nicht** da ist. Bei getrennt lebenden Eltern, bei denen einer bringt
und der andere nicht Bescheid weiß, kann das Streit auslösen, der nichts mit
der Kita zu tun hat. Keine Einwendung gegen die Funktion — aber die
Einrichtung sollte sie abschalten können.

---

## 6. Datenschutz — die vier Stellen, an denen es schiefgeht

### 6.1 Kinder sind eine neue Art von Betroffenen

Das System kennt heute Mitarbeiter. Kinder und Sorgeberechtigte sind etwas
anderes: andere Rechtsgrundlage, andere Fristen, andere Auskunftsberechtigte
(das Kind selbst, vertreten durch die Sorgeberechtigten).

**Rechtsgrundlage:** Betreuungsvertrag (Art. 6 Abs. 1 lit. b DSGVO) für die
Betreuung selbst; rechtliche Verpflichtung (lit. c) für die Dokumentation
nach §47 SGB VIII. Beides muss im Verzeichnis stehen.

### 6.2 „Krank" ist ein Gesundheitsdatum

Sobald ein Elternteil „krank" auswählt, ist das Art. 9 DSGVO. Das lässt sich
zum großen Teil **vermeiden, statt es zu rechtfertigen**:

> **Der Standard ist „nicht da". Ein Grund ist freiwillig.**

Die Gruppe muss wissen, dass Mia heute fehlt. Sie muss nicht wissen, warum.
Wer einen Grund angeben will (Ferien, Arzttermin, krank), kann; wer nicht
will, muss nicht, und das Feld steht auch nicht halb aufgeklappt da. Das ist
eine Zeile im Entwurf und erspart die halbe Diskussion mit dem
Datenschutzbeauftragten.

**Ausnahme, die wir brauchen:** Meldepflichtige Krankheiten (§34 IfSG,
Masern, Läuse …). Das ist kein Abwesenheitsgrund, sondern ein eigener
Vorgang mit eigenen Empfängern. **Nicht in Stufe 1.**

### 6.3 Ein Elternteil darf nur das eigene Kind sehen

Das ist das größte Leck-Risiko des ganzen Moduls, und es ist auch das
leichteste, das man versehentlich baut: Eine Gruppenansicht, die „für alle"
funktioniert, zeigt einem Elternteil die Namen aller anderen Kinder — wer
wann gebracht wird, wer oft fehlt, wer um 17:30 noch da ist.

Das muss eine **Gegenprobe in den Nachweisen** werden, keine Absicht im Kopf:
Ein angemeldetes Elternteil fragt die Gruppenansicht ab und bekommt 403.

### 6.4 Der Löschkonzept-Wächter greift hier NICHT

Das Projekt hat eine Prüfung, die jedes neue Datenmodell ins Löschkonzept
zwingt (`dsgvo-katalog.test.ts`). Sie findet Modelle so:

```ts
if (/^\s*employeeId\s/.test(zeile) && !gefunden.includes(aktuell)) …
```

**Sie sucht nach `employeeId`.** Ein Modell mit `kindId` fällt durch — und
damit wäre das ganze neue Modul für Auskunft und Löschung unsichtbar, ohne
dass eine einzige Prüfung rot würde. Genau die Art von Fehler, gegen die
diese Prüfung gebaut wurde.

**Erste Aufgabe vor dem ersten Modell: den Wächter auf `kindId` und
`sorgeberechtigterId` erweitern.** Dann erzwingt er den Rest von selbst.

### 6.5 Aufbewahrung — „dauerhaft speichern" geht so nicht, aber fast

Der Wunsch war, die Anwesenheiten dauerhaft zu behalten. Das geht in dieser
Form nicht. **Art. 5 Abs. 1 lit. e DSGVO**, wörtlich (abgerufen 07.12.2026,
`dsgvo-gesetz.de/art-5-dsgvo/`):

> personenbezogene Daten müssen „in einer Form gespeichert werden, die die
> **Identifizierung** der betroffenen Personen nur so lange ermöglicht, wie es
> für die Zwecke, für die sie verarbeitet werden, erforderlich ist …
> („Speicherbegrenzung")"

Das Entscheidende steht im Wort **Identifizierung**. Begrenzt ist nicht, wie
lange Daten da sein dürfen, sondern wie lange sie einer Person zuzuordnen
sein dürfen. Und derselbe Artikel nennt die Ausnahme gleich mit: länger
speichern ist erlaubt, wenn es „ausschließlich … für statistische Zwecke
gemäß Artikel 89 Absatz 1" geschieht.

**Daraus wird der Vorschlag: Zahlen bleiben, Namen gehen.**

| | Wie lange | Warum |
|---|---|---|
| **Wer wann da war** (mit Namen) | die Frist aus §47 Abs. 2 SGB VIII — **mindestens 5 Jahre**, danach weg | gesetzliche Dokumentationspflicht; länger gibt es keinen Zweck |
| **Wie viele wann da waren** (ohne Namen) | **dauerhaft** | Nach der Anonymisierung sind es keine personenbezogenen Daten mehr. Für Belegungsverläufe, Jahresmeldung und Dienstplanung braucht es ohnehin nur die Zahl. |
| **Abwesenheitsgründe** (freiwillig) | mit dem Betreuungsende weg | kein Dokumentationszweck — und bei „krank" ein Gesundheitsdatum |
| **Stammdaten Kind, Sorgeberechtigte** | Betreuungsende + Frist | mit dem Träger zu klären |

Das ist kein Kompromiss, der etwas wegnimmt: Für alles, wofür man die
Vergangenheit wirklich braucht — „wie voll war der September in den letzten
sechs Jahren" —, reicht die Zahl. Den Namen eines Kindes, das 2031 längst in
der Schule ist, braucht niemand mehr; ihn zu behalten schafft nur Haftung.

Die Fristen gehören in `dsgvo-katalog.ts`, der Rest folgt dann automatisch —
Auskunft, Löschlauf, Verzeichnis, Fristenprüfung sind schon gebaut. Die
Anonymisierung gibt es dort als Behandlung bereits (`anonymisieren`).

**Ausdrücklich nicht in diesem Modul:** Fotos von Kindern. Das ist der Punkt,
an dem Kita-Apps regelmäßig Ärger bekommen, und es hat mit Anwesenheit nichts
zu tun.

### 6.6 Schutz über die Pflicht hinaus — was wirklich wirkt

Die Frage war, wie wir die Daten über das Verlangte hinaus schützen, und ob
wir sie verschlüsselt speichern. **Verschlüsselung ist die bekannteste
Antwort und selten die wirksamste.** Was das Gesetz dazu sagt, ist
bemerkenswert zurückhaltend — Art. 32 Abs. 1 DSGVO, wörtlich (abgerufen
07.12.2026, `dsgvo-gesetz.de/art-32-dsgvo/`):

> „… treffen der Verantwortliche und der Auftragsverarbeiter **geeignete**
> technische und organisatorische Maßnahmen, um ein **dem Risiko
> angemessenes** Schutzniveau zu gewährleisten; diese Maßnahmen schließen
> **gegebenenfalls** unter anderem Folgendes ein: die **Pseudonymisierung und
> Verschlüsselung** personenbezogener Daten; …"

Drei Wörter tragen die ganze Vorschrift: *geeignet*, *angemessen*,
*gegebenenfalls*. Verschlüsselung ist ein **Beispiel**, keine Pflicht — und
sie steht gleichberechtigt neben der Pseudonymisierung. Gefordert ist, dass
die Maßnahme zum Risiko passt. Also muss man erst sagen, **welches Risiko**.

#### Die fünf Wege, auf denen diese Daten wirklich abhandenkommen

| | Weg | Wie wahrscheinlich |
|---|---|---|
| **1** | Jemand mit berechtigtem Zugang sieht nach, was ihn nichts angeht | **Der häufigste Fall, mit Abstand** |
| **2** | Ein Fehler im Programm zeigt Daten dem Falschen (Gruppenliste an ein Elternteil) | hoch, und selbst verschuldet |
| **3** | Eine Sicherungskopie oder ein Datenbankauszug landet, wo er nicht hingehört | selten, dann aber alles auf einmal |
| **4** | Ein Gerät geht verloren | mittel |
| **5** | Einbruch in den laufenden Server | selten |

#### Was wogegen hilft — und was nicht

| Maßnahme | Hilft gegen | Hilft **nicht** gegen |
|---|---|---|
| Festplattenverschlüsselung beim Anbieter | gestohlene Festplatte | **1, 2, 3, 5** — der laufende Server entschlüsselt ja selbst |
| Feldverschlüsselung in der Anwendung | 3, teilweise 5 | 1, 2 |
| **Pseudonymisierung**: Namen hier, Anwesenheiten dort | 3, teilweise 5 | 1, 2 |
| **Zugriff an den Dienst gebunden** (§5.1) | **1** | 3 |
| **Zugriffsprotokoll** (§5.1.2) | 1, im Nachhinein | 2, 3 |
| **Nichts auf dem Gerät** (§5.1) | **4** | 1, 3 |
| **Gegenprobe in den Nachweisen** (§6.3) | **2** | 3 |
| **Frühe Anonymisierung** (§6.5) | alle, mit der Zeit | nichts von heute |

**Daraus die unbequeme Erkenntnis:** Die beiden wirksamsten Maßnahmen in
diesem Modul sind nicht Verschlüsselung, sondern die Bindung des Zugriffs an
den Dienst und die Gegenprobe in den Prüfungen. Beide sind schon
beschlossen. Wer „wir speichern verschlüsselt" sagt und Nummer 1 und 2 offen
lässt, hat das Teure getan und das Wirksame gelassen.

#### Was wir trotzdem verschlüsseln sollten — und was nicht

Die Regel, die ich vorschlage: **Verschlüsseln, was weh tut und nicht
durchsucht werden muss.**

| | Verschlüsseln? | Warum |
|---|---|---|
| **Grund einer Abwesenheit** (Freitext) | **Ja** | Hier steht, wenn überhaupt, ein Gesundheitsdatum. Wird nie durchsucht. Der perfekte Fall. |
| **Abholberechtigte** (Namen Dritter) | **Ja** | Menschen, die nicht einmal Vertragspartner sind. Wird nur je Kind gelesen. |
| **Notizen der Fachkraft**, falls es sie je gibt | **Ja** | Dasselbe. |
| **Name des Kindes** | **Nein** | Die Gruppenliste muss sortieren und suchen. Verschlüsselt wäre das Produkt kaputt — und die Namen stehen ohnehin an der Garderobe. |
| **Anwesenheitszeiten** | **Nein, aber pseudonymisiert** | Eine Tabelle aus Kennung + Uhrzeit ist ohne die Namenstabelle wertlos. Das ist hier mehr wert als Verschlüsselung. |

Das Werkzeug dafür gibt es schon: `geheimnis.ts` aus §292, AES-256-GCM.

#### Zwei Warnungen, die mir wichtiger sind als alles davor

**1. Ein eigener Schlüssel, nicht der von `SESSION_SECRET`.**
`geheimnis.ts` leitet den Schlüssel heute aus `SESSION_SECRET` ab. Für einen
Börsen-Zugangsschlüssel ist das richtig begründet (wer `SESSION_SECRET` hat,
kann ohnehin jede Sitzung fälschen). Für Kinderdaten gilt das nicht: Da wäre
ein einziges Geheimnis der Schlüssel zu allem. **Vorschlag: eine eigene
Umgebungsvariable.** Kostet eine Zeile und trennt zwei Schadensfälle.

**2. Verschlüsselte Daten können unlesbar werden — und hier wäre das ein
Rechtsverstoß.**
In §292 steht der Fall schon im Programm: „Der hinterlegte Schlüssel lässt
sich nicht mehr lesen. Bitte neu eintragen." Bei einem Börsenschlüssel ist
das ärgerlich. Bei einer Anwesenheitsdokumentation, die nach §47 Abs. 2 SGB
VIII **fünf Jahre lesbar bleiben muss**, ist ein verlorener Schlüssel eine
verletzte Aufbewahrungspflicht — und niemand merkt es, bis die Behörde fragt.

**Genau deshalb verschlüsseln wir die Anwesenheiten selbst NICHT.** Sie sind
der Teil mit der gesetzlichen Pflicht und dem geringsten Schadenspotenzial
(eine Uhrzeit ohne Namen sagt nichts). Verschlüsselt wird das Freiwillige und
Empfindliche — da ist Verlust ärgerlich, aber nicht rechtswidrig.

#### Was sonst noch über die Pflicht hinausgeht, ohne weh zu tun

* **Den Grund gar nicht erst erheben** (§6.2). Die wirksamste Verschlüsselung
  ist das Feld, das es nicht gibt.
* **Früher löschen als erlaubt**, wo es keinen Zweck gibt: Gründe mit dem
  Betreuungsende, Protokolle nach Monaten.
* **Die Gegenprobe zur Pflicht machen**: Ein Elternteil fragt die
  Gruppenansicht ab und bekommt 403 — als Prüfung, die bei jedem Lauf mitgeht,
  nicht als Vorsatz.
* **Kein zweiter Weg hinein.** Keine Auswertung „alle Kinder aller
  Einrichtungen" für uns selbst, auch nicht zur Fehlersuche.

### 6.7 Die Prüfliste, an der wir gemessen werden

Es gibt für Berliner Kitas eine eigene Datenschutz-FAQ, die die
Senatsverwaltung für Bildung, Jugend und Familie fördert und die **in
Partnerschaft mit der Berliner Beauftragten für Datenschutz und
Informationsfreiheit** entstanden ist: `datenschutzwegweiser-kita.de`
(abgerufen 07.12.2026).

Das ist kein beliebiger Ratgeber. **Das ist die Liste, mit der eine Berliner
Kita unser Modul prüfen wird**, bevor sie es kauft. Wörtlich, aus
„Datenschutzkonformer Einsatz von digitalen Medien":

> „Vor dem Einsatz sollte geprüft werden, **welche personenbezogenen Daten
> verarbeitet werden, zu welchem Zweck, auf welcher Rechtsgrundlage und wo
> die Daten gespeichert werden.** Besonders wichtig ist es, zu klären, ob
> Daten **außerhalb der EU** übermittelt werden und ob ein
> **Auftragsverarbeitungsvertrag** mit dem Dienstleister nötig ist."

> „Es ist sicherer, Daten innerhalb der EU und in Deutschland zu speichern
> als außerhalb."

> „Der Einsatz digitaler Medien muss zudem **den Eltern transparent** gemacht
> werden."

**Daraus wird eine Lieferung, nicht nur eine Haltung.** Zum Modul gehört ein
**Datenschutz-Datenblatt**, das diese Fragen beantwortet, bevor jemand fragt:
welche Daten, welcher Zweck, welche Rechtsgrundlage, welcher Ort, AV-Vertrag
beiliegend, Elterninformation beiliegend. Eine Kita, die das ihrem
Datenschutzbeauftragten hinlegen kann, entscheidet in einer Woche statt in
drei Monaten. Das Verzeichnis, die TOM und das Löschkonzept gibt es im
Programm schon — das Datenblatt ist deren Auszug für draußen.

**Eine Sache müssen wir dafür klären, und zwar vorher:** *Wo* liegt die
Datenbank? Für die Dateien ist der Rechtsraum „EU" seit §256 ausdrücklich
festgelegt. Für die Datenbank weiß ich es nicht — und nach der Zeile oben ist
das die erste Frage, die gestellt wird. **Das ist eine Aufgabe, kein
Gedanke.**

#### Und die Aufbewahrung, noch einmal — diesmal mit Berliner Quelle

Aus „Wie lange dürfen persönliche Daten der Kinder gespeichert werden?",
wörtlich:

> „Personenbezogene Daten von Kindern in der KiTa **müssen gelöscht werden,
> sobald sie für die Aufgabenerfüllung der KiTa nicht mehr benötigt werden.**
> Falls keine gesetzlichen Vorschriften … eine konkrete Aufbewahrungsdauer
> festlegen, kann die **KiTa-Leitung gemeinsam mit dem Träger** die
> Aufbewahrungsfristen nach dem Grundsatz der Erforderlichkeit festlegen."

Das bestätigt §6.5 — und fügt etwas hinzu, das ich so nicht vorhatte:
**Die Frist ist nicht überall vorgegeben, sondern wird vom Träger
festgelegt.** Also muss das Programm sie **einstellbar** machen, mit unseren
Werten als Vorschlag:

| | Vorschlag | einstellbar? |
|---|---|---|
| Anwesenheit mit Namen | 5 Jahre (§47 Abs. 2 SGB VIII) | **nach oben**, nicht darunter |
| Abwesenheitsgründe | mit Betreuungsende | ja |
| Zugriffsprotokoll | wenige Monate | ja |
| Stammdaten | Betreuungsende + Frist des Trägers | ja |

Eine fest eingebaute Zahl wäre hier genau falsch: Sie wäre für den einen
Träger zu kurz und für den anderen zu lang, und beides ist ein Verstoß.

#### Was es NICHT gibt, und das ist auch eine Auskunft

Gesucht und **nicht gefunden**: eine Orientierungshilfe der
Datenschutzkonferenz zu Kitas (die Liste von 2014 bis 26.11.2026 enthält
keine), irgendetwas beim Bundesbeauftragten (Kitas sind Ländersache), und in
keiner dieser Quellen eine Aussage zur **Anwesenheitsdokumentation**
speziell.

Am nächsten kommt die Berliner Handreichung zu **Lernplattformen in
Schulen** — und ihre Bauanleitung ist auf uns übertragbar: pseudonyme
Zugänge, Zugriff nur auf die Kinder, die man wirklich betreut, ein
Löschkonzept mit automatischer Löschung, und für den Transport ausdrücklich
„ausschließlich verschlüsselte Verbindungen (TLS 1.2 oder neuer)".

**Bemerkenswert daran, und es stützt §6.6:** Für den *Transport* nennt die
Behörde ein konkretes Verfahren. Für die *Speicherung* nennt sie keines —
dort heißt es nur, lokal gespeicherte Daten müssten „durch technische und
organisatorische Maßnahmen vor dem Zugriff durch Dritte geschützt" werden.
Wer meint, „verschlüsselt gespeichert" sei die Erwartung der Aufsicht, findet
das in ihren eigenen Texten nicht wieder. Erwartet wird **Zugriffsschutz** —
und genau den liefert §5.1.

---

## 7. Die Architektur-Entscheidung, die alles andere überragt

Eltern brauchen einen Zugang. Heute kennt das System vier Rollen:

```ts
export type Role = 'employee' | 'admin' | 'company' | 'okun'
```

Und hier wird es gefährlich. Ich habe nachgezählt:

* **213 Schnittstellen** rufen `requireRole` auf.
* **101 davon ohne Rollenliste** — also `requireRole(req)`, was heißt: *jeder
  Angemeldete*.

Eine fünfte Rolle `sorgeberechtigt` naiv hinzuzufügen würde diese **101
Schnittstellen sofort für Eltern öffnen**. Darunter sind `time-tracking/
clock-in` (ein Elternteil stempelt sich als Mitarbeiter ein),
`swap-requests`, `support-tickets`. Niemand würde es merken, weil keine
einzige Zeile Code sich ändert.

### Drei Wege

| | Was | Aufwand | Risiko |
|---|---|---|---|
| **A** | Rolle hinzufügen, alle 101 Stellen auf ausdrückliche Listen umstellen | 101 Änderungen | Hoch — eine vergessene reicht |
| **B** | Rolle hinzufügen **und die Bedeutung von „keine Liste" umdrehen**: ohne Liste heißt künftig „alle **Beschäftigten**-Rollen", nie Eltern. Wer Eltern hereinlassen will, muss es hinschreiben. | **Eine Zeile** in `requireRole` | Niedrig, und zentral prüfbar |
| **C** | Völlig getrennter Zugang (eigene Tabelle, eigener Keks) | Hoch | Niedrig — aber: Eine Erzieherin, deren eigenes Kind in derselben Kita ist, bräuchte zwei Konten. In einer Kita ist das der Normalfall, nicht die Ausnahme. |

**Ich empfehle B.** Es ist dieselbe Lehre wie §112 und §289 in diesem
Projekt: Die Sperre gehört an die eine Stelle, durch die alle müssen, nicht
an 101 Stellen. Und sie ist mit **einer** Prüfung nachweisbar: ein
Eltern-Zugang gegen alle 213 Schnittstellen, Erwartung 403 außer auf der
Handvoll, die ausdrücklich für Eltern da ist.

---

## 8. Datenmodell (Entwurf)

```
Kind                 Name, Geburtsdatum, customerId, Betreuung von/bis
KindGruppe           Kind ↔ PlanningUnit(typ=gruppe), von/bis
                     (Wechsel im Sommer, ohne die Vorgeschichte zu verlieren)
Sorgeberechtigter    Kind ↔ User, Verhältnis, darf-abholen
Abholberechtigter    Name, Verhältnis, gültig bis   ← Oma, Nachbarin, Hort-Bus
Betreuungszeit       vertraglich vereinbarte Stunden je Wochentag
                     (für Belegung, Finanzierung UND Besetzungsbedarf)
Anwesenheit          Kind, Tag, kommen, gehen, quelle(tag|qr|app|fachkraft),
                     bestaetigtVon, bestaetigtAm
Abwesenheit          Kind, von, bis, art(abwesend|…), grund? (freiwillig)
Tuerschild           NFC-/QR-Kennung ↔ PlanningUnit, Zweck
```

Was wir **nicht** neu bauen: die Gruppe. `PlanningUnit` mit `typ: 'gruppe'`
ist sie schon, samt Etage, Kapazität, Mindestbesetzung und Schließzeiten
(`unterwegsVon`/`unterwegsBis` — eine Gruppenfahrt ist auch für die Kinder
eine). Darauf setzen wir auf.

---

## 9. Was im Betrieb wirklich schiefgeht

Die Fälle, an denen solche Systeme scheitern — sie gehören in den Entwurf,
nicht in die Fehlersuche hinterher:

| Fall | Antwort |
|---|---|
| **Eltern vergessen das Abmelden.** Passiert täglich. | Um 20:00 steht sonst halb Köln als anwesend da. → Nach Ende der Betreuungszeit ein Hinweis in der Gruppenansicht; die Fachkraft trägt das Gehen nach. **Nie automatisch abmelden** — eine erfundene Uhrzeit in einem Dokument nach §47 ist schlimmer als eine fehlende. |
| **Beide Eltern melden an.** | Zweimal Kommen ist einmal Kommen. Idempotent, kein Fehler. |
| **Oma bringt das Kind.** | Abholberechtigte mit eigenem, eingeschränktem Zugang — oder die Fachkraft trägt es ein. Nicht: Oma bekommt Mamas Zugang. |
| **Kein Netz an der Tür.** Kita-WLAN ist schlecht. | Die Warteschlange gibt es schon (`warteschlange.ts`, §280). Die Meldung wird lokal angenommen und später nachgereicht — **mit der Uhrzeit des Tippens**, nicht der des Hochladens. |
| **Elternteil meldet vom Sofa aus an.** | Kann man nicht verhindern (der Aufkleber ist kopierbar). Deshalb §5: Die Fachkraft bestätigt. |
| **Kind wechselt im Sommer die Gruppe.** | `KindGruppe` mit von/bis. Die alten Anwesenheiten bleiben bei der alten Gruppe. |
| **Erzieherin ist selbst Mutter in der Kita.** | Ein Konto, zwei Fähigkeiten — siehe §7, Weg B. |

---

## 10. Stufen

Jede Stufe ist für sich nützlich. Keine braucht die nächste, um Sinn zu
ergeben — das ist die Bedingung dafür, dass wir nach jeder aufhören könnten.

**Stufe 1 — Die Liste.**
Kinder, Gruppenzugehörigkeit, Betreuungszeiten, **Abholberechtigte**. Die
Tagesliste der Gruppe auf dem Handy der Fachkraft, an den Dienst gebunden
(§5.1); Kommen und Gehen trägt sie selbst ein.
*Schon ohne alles Weitere ersetzt das die Kladde an der Tür — und die
Abholberechtigten sind das, was eine Kita als Erstes verlangt.*

**Stufe 2 — Die Eltern melden selbst.**
Zugang für Sorgeberechtigte (§7, Weg B), einer je Erwachsenem. Knopf in der
App: „Mia ist da", dazu die Abwesenheitsmeldung (Standard „nicht da", Grund
freiwillig). Bestätigung durch die Fachkraft (§5). Offline-Warteschlange.

**Stufe 3 — Die Tür.**
NFC-Aufkleber und QR-Code je Gruppenraum, `Tuerschild`-Verwaltung,
Rückgängig-Fenster. Hardware: Sticker für ein paar Euro, sonst nichts.

**Stufe 4 — Die Nachweise.**
Belegungsauswertung und die Jahresmeldung nach §47 Abs. 1 SGB VIII.
Aufbewahrung und Löschung nach §47 Abs. 2 im bestehenden Löschkonzept.
*Achtung, siehe §12.1.1: In Berlin ist die Anwesenheit **nicht** die
Grundlage der Finanzierung. Diese Stufe belegt die Dokumentationspflicht und
den Fachkraft-Kind-Schlüssel — nicht die Abrechnung.*

**Stufe 5 — Der Kreis schließt sich.**
Anwesenheit (ist und erwartet) speist `minStaff` der Gruppe. Der Dienstplan
rechnet mit der wirklichen Belegung. Der Fachkraft-Kind-Schlüssel wird
belegbar.
*Das ist der Grund für alles davor.*

**Wallet** steht bewusst in keiner Stufe. Erst muss jemand mit einem iPhone
nachsehen, was ein Pass auf dem Sperrbildschirm heute noch tut (§3).

### 10.4 Die Stufen nach der Entscheidung zur Kita-Edition

Die fünf Stufen oben bleiben der **Kern** — sie führen zum Kreis aus §1 und
sind der Teil, der ohne den Rest schon trägt. Der volle Umfang aus §10.6
kommt danach, und zwar in dieser Reihenfolge:

| | | Warum hier |
|---|---|---|
| **6** | **Kinderakte und Gruppenbuch** | Die Daten liegen nach Stufe 1–3 schon fast alle. Billigster Zuwachs im ganzen Plan. *Das Gruppenbuch ist gebaut (§326, §12.1.4), ebenso die Geschichte der Betreuungszeiten, der Verlauf der Anwesenheit und der Abgleich (§327, §12.1.5) und die freien Felder des Trägers (§328, §12.1.6). Stufe 6 ist damit gebaut.* |
| **7** | **Termine und Abstimmungen** | Setzt auf dem Gruppenbuch auf; Push ist gebaut, der Chat auch. *Die Termine sind gebaut (§346, §12.1.7), die Abstimmungen auch: Regeln, Schnittstellen und Löschkonzept (§348), die Seite der Leitung und die der Eltern (§349) — beides in §12.1.8. Der feste Heimweg („geht allein um 15 Uhr", „Mittagskind") und die Geburtstage sind gebaut (§351, §12.1.9). Wer an einem Termin teilnimmt (die AG), ist gebaut (§353, §12.1.10). Die Nachricht an die Eltern ist gebaut (§354, §12.1.11) — damit ist die Stufe fertig.* |
| **8** | **Elternportal vollständig** — Vollmachten mit digitaler Unterschrift, Status, Termine | Das, was Eltern täglich sehen. Erst wenn darunter alles steht. *Gebaut: Eltern erklären den festen Heimweg mit Unterschrift (§356–§361, §12.1.12), die Einwilligungen (§366–§371, §12.1.13) und die Mitteilungen aufs Telefon — Serverteil, Hinweis zu jedem Anlass, die Seite zum Einschalten (§375, §378, §379; §12.1.14 bis 12.1.16). Stufe 8 ist damit gebaut.* |
| **9** | **Chips und Lesegeräte, Kiosk** | Hardware. Eigener Beschaffungs- und Mietprozess (§10.6.4) — deshalb nicht verschränkt mit der Software davor. *Gebaut: das Gruppengerät mit PIN — der Teil auf dem Server (§382), die Seite des Tablets (§383) und die Seite der Leitung mit der Karte für die eigene PIN (§385), alles §12.1.17; die offene Gruppenliste fragt selbst nach ihrem Stand (§359); welcher Chip zu welchem Kind gehört, steht auf dem Server (§390), ein vorgehaltener Chip meldet dort an (§391), und die Seiten dazu gibt es seit §392 — der Abschnitt in der Kinderakte und das Einlesen am Tablet, für Lesegeräte, die sich wie eine Tastatur melden. Ein echtes Lesegerät hat das Programm noch nicht gesehen; die Lesegeräte als Bestand und der Kiosk stehen aus. **Entschieden am 12.12.2026:** Lesegeräte sind solche, die sich wie eine Tastatur melden (USB oder Bluetooth).* |
| **10** | **Essen-Planer** | Am weitesten weg vom Kern, und der einzige Teil mit einem fremden Empfänger (Caterer). Art. 9 beachten (§10.6.5). **Entschieden am 12.12.2026:** gebaut wird mit den Vorgaben aus §12.1.18 — nur Mittagessen; Frist am Vortag, je Haus einstellbar; Bestellung als Liste und E-Mail; abgemeldet heißt auch vom Essen abgemeldet; Unverträglichkeiten zuletzt und nur mit Einwilligung; die Auswertung zählt die Essen je Tag. |
| **11** | **Dokumentation, Vorfälle, SSO, Gerätebindung** | Der Rest, zum Gleichziehen. **Vorfälle und Erste Hilfe sind fertig** (§12.1.19): der Server (§394, §395), die Seite in der Gruppenliste (§396), die Sicht der Leitung in der Kinderakte (§397) und das Verbandbuch eines Hauses als Blatt zum Ausdrucken (§398). **SSO und Gerätebindung** werden erst gebaut, wenn ein Kunde danach fragt (entschieden am 12.12.2026). |

**Die Edition ist ab Stufe 6 verkaufbar**, vollständig ab Stufe 10. Stufe
1–5 verkauft sich schon vorher — an Träger, deren Problem der Dienstplan
ist (§10.5.4).

**Was sich dadurch NICHT ändert:** Die Reihenfolge innerhalb der ersten fünf
Stufen. Der Kreis aus §1 ist weiterhin das, was uns von einem
Anwesenheitsprodukt unterscheidet — er darf nicht hinter das Gruppenbuch
rutschen, nur weil das Gruppenbuch billiger zu bauen ist.

---

## 10.5 Der Vergleich mit HortPRO

Nachgelesen am 07.12.2026 auf `hortpro.de`. Alles Folgende stammt von dort;
was ich nicht gefunden habe, steht als „nicht erwähnt" da und nicht als
„gibt es nicht" — die Seite wurde erkennbar gerade umgebaut (die Seite
„Über uns" enthält noch Platzhaltertexte).

### Zuerst: Ich lag falsch

Ich hatte angenommen, HortPRO sei ein **Kita-Verwaltungssystem** — Plätze,
Warteliste, Elternbeiträge — und wir wären Ergänzung statt Wettbewerb. Das
stimmt nicht. Die Eigenbeschreibung:

> „HortPRO – das **digitale Anwesenheits- und Gruppenbuch**"
> „Digitale Anwesenheit und Gruppenverwaltung … für Kita, Hort und
> Ganztagesbetreuung."

**Anwesenheit ist deren Kernprodukt, nicht deren Nebenfunktion.** Das hier
geplante Modul trifft sie mitten ins Zentrum. Gleichzeitig fehlt ihnen genau
das, worauf unser Modul aufsetzt: **Dienstplan, Zeiterfassung, Lohn und
Personalakte kommen auf der ganzen Seite nicht vor** — das ist bei ihnen ein
Schwesterprodukt (HarmonyPlan), also ein zweiter Kauf.

Interessanterweise fehlt ihnen auch, was ich ihnen zugeschrieben hatte:
Platzverwaltung, Warteliste, Elternbeiträge, Rechnungen, SEPA — nichts davon
wird erwähnt. CSV-Export „in führende Verwaltungsprogramme" ist deren
Antwort darauf.

### Wo sie besser sind

| | |
|---|---|
| **Es existiert** | Das ist kein Nebensatz, sondern im Augenblick der ganze Unterschied. Sie haben Referenzen in genau diesem Feld, darunter ein Berliner Träger. |
| **Tiefe im Kind-Bereich** | Kinderakte, Gruppenbuch, Termine (Alleingeher, Mittagskinder), Dokumentation mit digitalem Portfolio, Abstimmungen und Umfragen, Essen-Planer. Fast alles davon haben wir in §11 ausdrücklich **nicht** vorgesehen — und eine Kita will es täglich. |
| **Digitale Unterschriften** im Eltern-Portal | An Vollmachten (§5.4) hatte ich das nicht gedacht. |
| **Kiosk für Kinder** | „Autarkes An-, Um- und Abmelden" samt Ampelsystem für die Raumbelegung. Siehe den nächsten Abschnitt — das ist mein blinder Fleck. |
| **Preismodell** | Monatlich **je Kind**, Hardware über den Anbieter beziehbar, Schulung kostenfrei. Niedrige Einstiegshürde. Unser Modell (Einrichtungsgebühr + Betreuung + handprogrammierte Dienstplanlogik) ist schwerer. |
| **Aufbewahrung gelöst** | „Automatisches Anlegen von Gruppenprotokollen (gesetzliche Aufbewahrungspflicht)" — die §47-Frage haben sie abgehakt. |

### Mein blinder Fleck: Im Hort kommen die Kinder allein

Das ganze Konzept bis hierher geht davon aus, **dass ein Elternteil das Kind
bringt und dabei ein Handy hat**. Für eine Krippe stimmt das. Für einen
Hort stimmt es nicht: Da kommt das Kind nach der Schule allein, und es hat
kein Telefon — und soll auch keines brauchen.

HortPRO löst das mit einem **RFID-Chip am Schlüsselbund und einem Lesegerät
an der Tür**. Für dieses Szenario ist das schlicht besser als alles, was in
§4 steht. Unser Aufkleber-Modell hat dort nichts zu suchen.

**Das ist eine echte Lücke im Entwurf**, und sie betrifft die Hälfte der
Zielgruppe aus der ursprünglichen Idee („Kitas oder ein Hort"). Zu
entscheiden: Bauen wir den Hort-Fall mit (Chip + Lesegerät, also doch
Hardware), oder sagen wir ehrlich „wir sind für Kita, nicht für Hort"?

### Wo wir besser wären

| | |
|---|---|
| **Dienstplanung** | Sie haben **keine**. Wir haben einen echten Rechenkern mit Regelpaketen je Kunde. Das ist kein Gradunterschied. |
| **Lohnabrechnung** | Sie haben weder Lohn noch einen Lohn-Export. Wir rechnen im selben System ab. |
| **Zeiterfassung der Beschäftigten** | Nicht vorhanden. |
| **Personalakte, Nachweise & Fristen, BEM, Belehrungen, Zuschläge, Pfändung/bAV/Umlagen** | Nicht vorhanden. |
| **Der Kreis** (§1) | Ihr einziger Satz dazu ist „Optimierung des tatsächlichen Personalbedarfs" — als **Auswertung**, ohne genanntes Verfahren, ohne Schlüsselparameter, ohne Rechtsgrundlage. Wir würden rechnen, nicht auswerten. |
| **App und Offline** | Sie sind **ausdrücklich** eine reine Webanwendung („Warum ist HortPRO eine Webanwendung und keine separate App?") und verlangen „eine stabile Internetverbindung". Wir haben eine echte App und eine Warteschlange, die ohne Netz annimmt. Genau an der Gruppentür um 7:42 ist das der Unterschied. |
| **Eltern melden selbst an** | Bei ihnen melden **die Betreuer** an; Eltern übermitteln nur Abwesenheiten und Vollmachten, das Info-Terminal für Eltern ist reine Anzeige. Unser Modell nimmt der Fachkraft Arbeit ab, ihres nicht. |

### Was ich jemandem raten würde

*Überarbeitet nach dem Einwand in §10.5.1 — ohne das Argument „es gibt es
schon".*

**Einer einzelnen Kita, deren Problem allein die Anwesenheit und das
Gruppenbuch ist: HortPRO.** Sie ist auf keine Dienstplanung angewiesen, die
sich rechnen lässt, zahlt je Kind wenig, und der Rest unseres Systems wäre
für sie Ballast, den sie mitbezahlt.

**Einem Träger mit mehreren Häusern: uns** — und das deutlich. Dort kostet
„je Kind" am meisten, dort ist der Dienstplan am schwersten, dort wird Lohn
extern teuer eingekauft, und dort tritt HortPRO beim Personal gar nicht an.
Er müsste drei Verträge schließen, wo wir einen anbieten.

**Einem Hort: heute HortPRO**, solange der Fall „Kind kommt allein, ohne
Telefon" bei uns nicht gelöst ist. Siehe den blinden Fleck oben.

### 10.5.1 Zwei Punkte, in denen ich mich korrigieren muss

**„Es existiert" war kein zulässiges Argument.** Die Frage lautete
ausdrücklich: rein das Angebot, nicht wer größer oder bekannter ist. Ich habe
trotzdem damit angefangen. Das gehört in eine Kaufentscheidung **von heute**,
nicht in einen Produktvergleich — zurückgenommen.

Was davon bleibt, ist etwas anderes und gehört sauber benannt:
**Betriebsjahre, nicht Firmengröße.** Ein Produkt, das seit Jahren bei
großen Trägern läuft, hat Sonderfälle gefressen, die wir noch nicht kennen —
das Kind, das mittags zum Arzt geht und wiederkommt; zusammengelegte Gruppen
in den Ferien; der Ferienhort mit Anmeldung je Woche. Der einzige Weg, das
aufzuholen, ist ein echter Erstkunde, der uns seine Sonderfälle zeigt.
Deshalb ist der Pilot keine Verkaufsfrage, sondern eine Entwicklungsfrage.

**Das digitale Portfolio streiche ich als deren Vorteil.** Einwand aus der
Praxis: Portfolios werden ohnehin am Rechner geschrieben, dafür braucht
niemand eine Kita-Software. Das überzeugt mich. (Davon unberührt: Das
Berliner **Sprachlerntagebuch** ist eine echte Pflicht — die
Rahmenvereinbarung verpflichtet den Träger, die Lerndokumentation daraus an
die Grundschule weiterzuleiten. Nur folgt daraus nicht, dass es in einer
Software geschehen muss.)

### 10.5.2 Die Anbindung — drei Wege, und nur einer kommt ohne sie aus

| Weg | Braucht HortPRO | Taugt für den täglichen Abgleich |
|---|---|---|
| Der **Kunde exportiert CSV** und lädt es hoch | **Nein** | Nein — jemand müsste jeden Morgen klicken |
| **REST-Schnittstelle** mit Zugangsdaten des Kunden | Wahrscheinlich ja | Ja |
| **Partnerschaft** | Ja | Ja |

Es gibt **keine öffentliche Entwicklerdokumentation** und keine öffentlichen
Nutzungsbedingungen; die „Webschnittstelle (REST-API)" wird als Import-/
Export-Funktion für Kunden genannt, nicht als offene Schnittstelle. Ob ein
Kunde Zugangsdaten bekommt und weitergeben darf, steht nirgends — **das ist
eine Frage an den ersten Interessenten, nicht an HortPRO.**

**Und hier muss ich meine eigene Idee aus der letzten Fassung abschwächen.**
Ich hatte „anschließen statt verdrängen" vorgeschlagen. Dabei hatte ich
übersehen, was auf deren Seite „Über uns" steht: Dasselbe Haus verkauft mit
**HarmonyPlan ein Zeiterfassungs- und Dienstplantool**. Wir sind für sie
also kein Ergänzer, sondern Wettbewerb — und zwar genau dort, wo wir stark
sind. Die Wahrscheinlichkeit, dass sie uns eine Schnittstelle aufmachen, ist
entsprechend gering.

Was bleibt: **der Weg über den Kunden, nicht über den Anbieter.** Der Träger
ist Verantwortlicher, der Anbieter Auftragsverarbeiter — der Träger kommt an
seine Daten. Rechtlich ist das kein technisches Detail: Wir würden damit
Daten über Kinder verarbeiten und bräuchten einen eigenen AV-Vertrag und
einen eigenen Eintrag im Verzeichnis.

### 10.5.3 „Das können wir auch bauen" — stimmt, und genau da ist die Gefahr

Kinderakte, Gruppenbuch, Termine, digitale Unterschriften, Abstimmungen:
alles baubar, nichts davon schwer, die Daten liegen größtenteils schon da.

**Aber wenn wir das alles bauen, bauen wir ein Gruppenbuch.** Dann gilt §1
nicht mehr: Wir wären nicht „der Dienstplan, der weiß, wie viele Kinder da
sind", sondern „ein Kita-System, das auch Dienstpläne kann". Das ist eine
andere Firma, mit anderem Vertrieb und anderem Wettbewerb.

Die Größenordnung: Das Anwesenheitsmodul allein sind die fünf Stufen aus
§10. Kinderakte + Gruppenbuch + Termine + Unterschriften + Abstimmungen +
Elternportal ist **noch einmal ungefähr dasselbe**. Nicht unmöglich — aber
eine Entscheidung, kein Zusatz.

**Vorschlag für die Reihenfolge, mit Halt nach jedem Schritt:**

1. Anwesenheit, Abwesenheit, Abholberechtigte (Stufen 1–3) — **das braucht
   der Dienstplan**
2. Gruppenbuch und Termine — billig, weil die Daten schon liegen
3. Kinderakte — erst wenn ein Kunde sie verlangt
4. Portfolio, Essen, Elternbeiträge — **nie**

### 10.5.4 Der Preis ist unser stärkster Hebel, nicht die Funktionsliste

HortPRO rechnet **monatlich je Kind**, bei 24 Monaten Mindestlaufzeit. Das
skaliert gegen den Kunden: Eine Kita mit 120 Kindern zahlt doppelt so viel
wie eine mit 60, für dieselbe Software. Ein Träger mit acht Häusern zahlt
das Achtfache.

**Wir können etwas, das ein Einzelprodukt-Anbieter nicht kann:
quersubventionieren.** Wir verdienen an der Personalseite — Dienstplan,
Zeiterfassung, Lohn. Das Kindermodul kann im Festpreis mitlaufen und den
Kunden faktisch nichts kosten.

Die Rechnung, die ein Träger aufmacht:

| | heute | mit uns |
|---|---|---|
| Anwesenheit/Gruppenbuch | je Kind und Monat | im Festpreis |
| Dienstplan und Zeiterfassung | zweites Produkt | im Festpreis |
| Lohnabrechnung | Lohnbüro, extern | im Festpreis |

**Das ist kein Funktionsvergleich mehr, sondern eine Rechnung — und die
gewinnen wir, je größer der Träger ist.** Daraus folgt der Zielkunde: nicht
die einzelne Kita mit vierzig Kindern, sondern der **Träger mit mehreren
Häusern, der heute drei Verträge hat**. Genau dort ist auch der Dienstplan am
schwersten und unser Rechenkern am meisten wert.

Schulung kostenfrei können wir ebenfalls — das ist kein Unterschied.

### 10.5.5 Weniger ist ein Argument, wenn man es aushält

Nicht jede Einrichtung will alles digital. Wer Portfolios bewusst auf Papier
führt, kauft kein System, das ihm ein digitales Portfolio verkauft.

**„Wir machen Anwesenheit und Personal. Ihr Portfolio bleibt, wo es ist."**
Das ist ein Satz, der Türen öffnet — aber nur, solange er stimmt. Er ist das
Gegenteil einer Ausrede: Er gilt nur, wenn wir §10.5.3 Punkt 4 wirklich
einhalten.

### 10.5.6 Die strategische Folgerung

**Nicht Feature gegen Feature antreten.** Dort gewinnen wir nicht und müssen
es auch nicht: Unser Modul hat die Aufgabe, den Dienstplan zu füttern. Der
Wettbewerb findet auf der **Rechnung** statt (§10.5.4) und beim **Träger mit
mehreren Häusern**, nicht bei der einzelnen Kita.

---

## 10.6 Entschieden: die Kita-Edition

**Entscheidung vom 07.12.2026.** Mein Einwand aus §10.5.3 ist gehört und
überstimmt — ausdrücklich und mit Begründung. Gebaut wird der volle Umfang,
und zwar als **eigenes Produkt neben dem bestehenden**:

> **OKUN Workforce — Kita-Edition**

Dazu gehört: alles, was HortPRO kann, **außer dem Portfolio**. Plus der
Hort-Fall mit Chips. Plus Hardware zur Miete.

Damit ist §11 unten weitgehend überholt; was dort noch gilt, steht in
§10.6.6.

### 10.6.1 Was „Edition" technisch heißt

Ein Schalter je Kunde, den OKUN umlegt. **Das Muster gibt es im Programm
schon:** `dienstplanungFrei` am Standort, geprüft in `planungsstart.ts`, mit
Übersteuerung für die Rolle `okun`. Dasselbe noch einmal, eine Ebene höher.

**Eine Bedingung, und sie ist nicht verhandelbar:** Der Schalter gehört in
die **Schnittstelle**, nicht ins Menü. Die Lehre steht schon zweimal im
Programm (§112, §289): *„Eine Sperre, die nur die Oberfläche verdeckt, ließe
jede Adresse offen."* Ein Kunde ohne Kita-Edition muss auf jeder Adresse des
Moduls 403 bekommen — nicht nur den Menüpunkt vermissen. Dafür eine Prüfung
mit Gegenprobe, wie bei den Eltern-Zugängen in §7.

### 10.6.2 Der volle Umfang, Punkt für Punkt

Aufgestellt gegen das, was HortPRO auf seiner Seite nennt — damit „alles,
was die können" eine prüfbare Bedeutung hat und keine Stimmung ist.

| Was sie nennen | Bei uns | Anmerkung |
|---|---|---|
| Anwesenheit, Einzel- und Gruppenanmeldung | **ja** | §5 |
| Schnellanmeldung per RFID | **ja** | §10.6.3 — und zusätzlich NFC/QR übers Elternhandy, das haben sie nicht |
| Protokollierte Echtzeiterfassung | **ja** | §5 |
| Abgleich mit der vereinbarten Betreuungszeit, Mehrbetreuung, Vertragsüberschreitung | **ja** | Fällt bei uns fast ab: Die Betreuungszeit steht ohnehin im Modell (§8), und Berlin rechnet in vier Umfängen (§12.1.1) |
| Digitale Kinderakte: Kontakte, Notfallkontakte, Hinweise, freie Felder | **ja** | |
| Abholberechtigungen, Dauer- und Einzelvollmachten | **ja** | §5.4, mit Zwei-Augen-Prinzip — strenger als deren |
| Digitales Gruppenbuch mit Anwesenheitsstatus | **ja** | §5.1 |
| Kommunikation mit allen Eltern einer Gruppe | **ja** | Der Chat ist gebaut; es geht um Empfängerkreise, nicht um ein neues System |
| Termine: Geburtstage, Alleingeher, Mittagskinder, Serientermine, AGs | **ja** | |
| Dokumentation mit Historie, geschützte Einträge, Teamkommentare | **ja** | |
| Vorfälle und Verletzungen dokumentieren | **ja** | Gehört zur Aufsichtspflicht, nicht zum Portfolio |
| **Digitales Portfolio** | **nein** | Einzige Ausnahme. Wird am Rechner geschrieben (§10.5.1) |
| Abstimmungen und Umfragen, verschachtelte Fragen | **ja** | |
| Eltern-Portal: abmelden, Vollmachten, Status, Termine | **ja** | §5 |
| Digitale Unterschriften | **ja** | |
| Essen-Planer: SOLL-IST an den Caterer, bestellen/abbestellen, Gerichte, Allergene, Auswertung | **ja** | **Achtung Art. 9 DSGVO** — siehe §10.6.5 |
| Kiosk für Kinder: autarkes An-, Um- und Abmelden, Raumbelegung, Ampel | **ja** | §10.6.3 |
| Kiosk für Eltern: letzter Aufenthaltsort | **ja**, aber | Deren eigener Hinweis „minimal gehaltene Kinderdaten" ist richtig — ein Bildschirm im Flur bleibt ein Bildschirm im Flur (§5.2) |
| Automatische Gruppenprotokolle für die Aufbewahrungspflicht | **ja** | §47 Abs. 2 SGB VIII, §6.5 |
| Import/Export Excel, REST-Schnittstelle | **ja** | |
| Statistik und Auswertungen | **ja** | |
| Geräte-Authentifizierung, Passwortrichtlinie, SSO, 2FA fürs Elternportal | **teils vorhanden** | 2FA gibt es (§289), Passwortrichtlinie und Gerätebindung sind zu prüfen; SSO ist neu |
| Benachrichtigungssystem | **vorhanden** | Push ist gebaut |

**Und obendrauf, was sie nicht haben:** Dienstplan mit Rechenkern,
Zeiterfassung, Lohnabrechnung, Personalakte, Nachweise und Fristen,
Belehrungen, Bewerbermanagement, Mitarbeiterchat — und der Kreis aus §1.

### 10.6.3 Der Hort: Chip und Lesegerät

Der blinde Fleck aus §10.5 wird geschlossen. Für Kinder, die allein kommen,
ist das Telefon der Eltern der falsche Weg.

**Drei Wege, und alle drei müssen nebeneinander laufen:**

| Weg | Für wen |
|---|---|
| **Chip + Lesegerät** am Gruppenraum | Hortkinder, die allein kommen |
| **Aufkleber/QR + Elternhandy** | Krippe und Kita, wo Eltern bringen |
| **Fachkraft trägt ein** | immer, als Rückfall |

**Was ein Chip datenschutzrechtlich ist:** eine pseudonyme Kennung, die auf
ein bestimmtes Kind zeigt. Daraus folgen drei Pflichten, die in den Entwurf
gehören:

1. **Auf dem Chip steht nichts** außer einer zufälligen Nummer. Kein Name,
   kein Geburtsdatum, keine Gruppe. Wer ihn findet, hält ein Stück Plastik.
2. **Ein verlorener Chip wird sofort gesperrt** und ein neuer ausgegeben —
   dieselbe Dringlichkeit wie der Widerruf einer Vollmacht (§5.4).
3. **Die Zuordnung Chip → Kind liegt bei uns**, nie auf dem Chip, und sie
   gehört ins Löschkonzept wie alles andere.

**Was ein Chip NICHT ist: ein Beweis.** Er kann weitergegeben, verloren oder
getauscht werden. Es bleibt bei §5: Die Fachkraft bestätigt. Ein Kind, das
den Chip eines anderen vorhält, ist nicht dieses Kind — und nur ein Mensch
merkt das.

### 10.6.4 Hardware zur Miete

Chips und Lesegeräte stellen wir, gegen monatliche Miete. Das ist
kaufmännisch attraktiv und ändert etwas Grundsätzliches: **Wir werden damit
vom Softwarehaus zum Vermieter.** Drei Dinge, die daran hängen und die man
vorher wissen sollte:

* **Es ist ein Dauerschuldverhältnis mit eigenen Pflichten** — Mängelhaftung,
  Ersatz bei Defekt, Rückgabe bei Kündigung. Das gehört in einen eigenen
  Vertragsteil, nicht in die AGB der Software.
* **Nachschub ist ein Prozess, kein Vorgang.** Kinder verlieren Chips. Eine
  Einrichtung mit 120 Kindern verliert im Jahr etliche. Wer liefert nach, wie
  schnell, auf wessen Kosten?
* **Die Lesegeräte sind ein Gerätebestand**, der gewartet, getauscht und
  inventarisiert werden will.

Keines davon ist ein Hindernis. Sie gehören nur in die Kalkulation, bevor ein
Preis genannt wird — eine Miete, die den Ersatz nicht einpreist, verliert
nach achtzehn Monaten Geld.

### 10.6.5 Zwei Dinge im vollen Umfang, die Art. 9 berühren

Damit sie nicht unterwegs verloren gehen:

**Allergene im Essen-Planer sind Gesundheitsdaten.** „Mia verträgt keine
Laktose" ist Art. 9 DSGVO, genauso wie eine Krankmeldung. Das ist kein Grund,
es nicht zu bauen — es ist der Grund, es *anders* zu bauen als die übrigen
Felder: eigene Rechtsgrundlage (ausdrückliche Einwilligung der Eltern),
verschlüsselt nach §6.6, und sichtbar nur für die, die das Essen ausgeben.

**Vorfälle und Verletzungen ebenso.** Ein Dokumentationseintrag „Sturz vom
Klettergerüst, Platzwunde" ist ein Gesundheitsdatum. Gleiche Behandlung.

*(Berichtigt beim Bauen, §12.1.19: Gesundheitsdatum, verschlüsselt, nur für
die sichtbar, die es brauchen — ja. Aber die Grundlage ist bei Vorfällen
NICHT die Einwilligung der Eltern, sondern die Pflicht, jede
Erste-Hilfe-Leistung aufzuzeichnen.)*

### 10.6.6 Was weiterhin NICHT gebaut wird

Die Liste aus §11 schrumpft auf zwei Punkte — aber die halten:

* **Digitales Portfolio / Entwicklungsdokumentation.** Ausdrücklich
  entschieden.
* **Elternbeiträge, Rechnungen, SEPA, Mahnwesen.** Hat HortPRO auch nicht,
  und es ist ein eigenes Produkt — Buchhaltung, keine Betreuung.

### 10.6.7 Was das kostet, ehrlich

Damit niemand später überrascht ist: **Das Modul ist jetzt ungefähr so groß
wie alles, was bis heute an Personalfunktionen im Programm steht.** Die fünf
Stufen aus §10 waren die Anwesenheit. Kinderakte, Gruppenbuch, Termine,
Dokumentation, Abstimmungen, Essen-Planer, Kiosk, Chips, Hardwareverwaltung
und das Elternportal sind noch einmal dasselbe.

Das ist kein Einwand mehr — die Entscheidung ist gefallen und sie hat gute
Gründe. Es ist eine Zahl für die Planung: **nicht Wochen, sondern Monate**,
und der Pilot sollte früh dabei sein (§10.5.1: Betriebsjahre holt man nur
mit einem echten Kunden auf).

### 10.6.8 Und dann stimmt der Satz

Mit der Kita-Edition steht gegenüber: Anwesenheit, Gruppenbuch, Kinderakte,
Termine, Dokumentation, Elternportal, Essen, Kiosk, Chips — **und dazu**
Dienstplan mit Rechenkern, Zeiterfassung, Lohnabrechnung, Personalakte,
Nachweise und Fristen, Belehrungen, Recruiting, Mitarbeiterchat.

Das ist dann kein Vergleich mehr zwischen einem Produkt und einem Nebenmodul.
**Das ist ein Haus gegen zwei Produkte und ein Lohnbüro** — und genau so
sollte es auch verkauft werden (§10.5.4).

---

## 11. Was ich nicht bauen würde

> *Überholt durch §10.6. Was davon noch gilt, steht in §10.6.6: Portfolio
> und Elternbeiträge. Der Rest dieses Abschnitts ist der Stand vor der
> Entscheidung vom 07.12.2026 und bleibt nur stehen, damit nachvollziehbar
> ist, wogegen entschieden wurde.*

Damit der Umfang hält: Fotos und Portfolio, Elternbriefe und Aushänge,
Essensbestellung, Abrechnung der Elternbeiträge, Entwicklungsdokumentation.
Jedes davon ist ein eigenes Produkt. Die Anwesenheit ist das, was mit
unserem Dienstplan zusammenhängt — der Rest nicht.

---

## 12. Was noch offen ist

Alle Fragen aus der ersten und zweiten Runde sind beantwortet (§0.5).

### 12.1 Berlin zuerst, aber überall verkaufbar

Das ist eine Bauvorgabe, keine Nebenbemerkung. „Berlin zuerst" und „überall
verkaufen" vertragen sich nur, wenn das Landesrecht **nicht im Programm
steht, sondern in einer Einstellung**.

Drei Größen sind landesabhängig, und alle drei gehören deshalb in eine
Tabelle je Standort statt in den Code:

| | |
|---|---|
| **Fachkraft-Kind-Schlüssel** | je Land, je Altersgruppe verschieden |
| **Betreuungsumfang** | Berlin arbeitet mit dem Kita-Gutschein und festen Umfängen; andere Länder mit Wochenstunden |
| **Aufbewahrung** | §47 SGB VIII gibt fünf Jahre als **Untergrenze**; Landesrecht kann mehr verlangen |

Das ist dieselbe Bauart wie die Regelpakete im Dienstplan (§126): Was je
Kunde verschieden ist, liegt als Paket vor und nicht als `if`. Wer das von
Anfang an so baut, verkauft in Brandenburg ohne Umbau. Wer es nicht tut,
schreibt Berlin ins Programm und merkt es beim zweiten Kunden.

### 12.1.1 Was ich zu Berlin herausgefunden habe

Nachgelesen am 07.12.2026. **VOKitaFöG und KitaFöG selbst waren nicht
erreichbar** (`gesetze.berlin.de` antwortete durchgehend mit HTTP 503). Was
ich bekommen habe, stammt aus den Seiten der Senatsverwaltung und aus der
**RV Tag** — der Rahmenvereinbarung über Finanzierung und
Leistungssicherstellung, Stand Januar 2026.

**Die Betreuungsumfänge** (Kita-Gutschein, berlin.de):

| Täglich | Bezeichnung |
|---|---|
| 4 bis 5 Stunden | Halbtagsförderung |
| über 5 bis 7 Stunden | Teilzeitförderung |
| über 7 bis 9 Stunden | Ganztagsförderung |
| über 9 Stunden | erweiterte Ganztagsförderung |

Berlin arbeitet also mit **vier Stufen**, nicht mit Wochenstunden. Das
`Betreuungszeit`-Modell aus §8 muss beides können — ein weiteres Argument
für §12.1.

**Und jetzt die wichtige Korrektur an meinem eigenen Konzept:**

> **In Berlin hängt das Geld NICHT an der täglichen Anwesenheit.**

Aus der RV Tag, Abs. 9, wörtlich:

> „Vertragsregistrierung; der Vertragsabschluss und der Beginn der Förderung
> sowie das Ende einer vertraglichen Belegung sind gemäß § 8 Absatz 4
> VOKitaFöG unverzüglich unter Verwendung der vergebenen Gutschein-Nummer zu
> melden."

> „Die Meldung der **tatsächlich belegbaren Plätze** einmal jährlich zu einem
> definierten Stichtag … Unter angebotenen Plätzen werden die Plätze
> verstanden, die ein Träger zur Belegung anbietet, **unabhängig davon, ob
> sie zum Stichtag belegt waren oder nicht**."

Gefördert wird also der **registrierte Vertrag**, und die Jahresmeldung
betrifft die **angebotenen** Plätze — nicht, wer an welchem Tag da war.

**Was das für uns heißt, und es ist nicht wenig:** Ich habe in §10 „Stufe 4 —
Die Nachweise" so geschrieben, als sei die Anwesenheit der Finanzierungsbeleg.
In Berlin ist sie das nicht. Der Wert des Moduls liegt dort auf den anderen
drei Beinen, und die tragen:

1. **Die Dokumentationspflicht nach §47 Abs. 2 SGB VIII** — Unterlagen „zur
   Belegung", mindestens fünf Jahre. Die gilt bundesweit und unabhängig vom
   Geld.
2. **Der Fachkraft-Kind-Schlüssel** — der Grund, warum jemand wissen will,
   wie viele Kinder heute da sind.
3. **Der Dienstplan** (§1). Das bleibt der eigentliche Hebel.

Ein Verkaufsgespräch in Berlin darf also **nicht** mit „damit rechnen Sie
richtig ab" anfangen. Es fängt mit „damit planen Sie richtig" an. Gut, das
jetzt zu wissen und nicht beim ersten Termin.

**Nebenfund, der ins Modul gehört:** Die RV Tag begrenzt Schließzeiten auf
„grundsätzlich 27 Öffnungstage (Montag bis Freitag)". Schließzeiten sind der
Fall, in dem *alle* Kinder abwesend sind — und `PlanningUnit` kann so etwas
schon (`unterwegsVon`/`unterwegsBis`, §182). Da muss nichts Neues gebaut
werden.

**Was offen bleibt:** Der Personalschlüssel selbst. Er steht in der
VOKitaFöG, und die war nicht erreichbar. Das ist eine Zahl für Stufe 5, kein
Hindernis für Stufe 1 bis 3.

### 12.1.2 Der Berliner Personalschlüssel im Wortlaut — und was daraus folgt

Nachgelesen am 08.12.2026 für Stufe 5. `gesetze.berlin.de` antwortete wieder
mit HTTP 503; gelesen ist deshalb die **Lesefassung des KitaFöG vom Bezirksamt
Reinickendorf, Stand 13.07.2011**. Sie ist ALT — aber sie zeigt, wie die
Vorschrift gebaut ist. § 11 Abs. 1 Satz 3 und Abs. 2, wörtlich:

> „In den Vorgaben für die Personalausstattung nach Absatz 2 sind alle
> Ausfallzeiten bereits abschließend berücksichtigt."
>
> „(2) Bei der Personalbemessung für das sozialpädagogische Fachpersonal
> sollen folgende Grundsätze gelten:
> 1. 38,5 Wochenarbeitsstunden pädagogischen Fachpersonals sind vorzusehen
>    a) bei Kindern vor Vollendung des zweiten Lebensjahres – für jeweils fünf
>       Kinder bei Ganztagsförderung, – für jeweils sechs Kinder bei
>       Teilzeitförderung, – für jeweils acht Kinder bei Halbtagsförderung;
>    b) bei Kindern nach Vollendung des zweiten und vor Vollendung des dritten
>       Lebensjahres – für jeweils sechs … sieben … neun Kinder …;
>    c) bei Kindern nach Vollendung des dritten Lebensjahres bis zum
>       Schuleintritt – für jeweils neun … 11 … 14 Kinder ….
> 2. Für Kinder, die länger als neun Stunden gefördert werden, sind
>    Personalzuschläge zu gewähren. …
> 4. Für die Leitung der Tageseinrichtung sind zusätzliche Personalzuschläge
>    zu gewähren, die bei 120 Kindern mit 38,5 Wochenarbeitsstunden zu
>    bemessen sind."

**Die Zahlen darin gelten nicht mehr.** Dieselbe Lesefassung nennt für 2010
noch 5,5/6,5/8,5; seither wurde mehrfach verbessert, und die
Senatsverwaltung hat am 04.12.2025 eine zweistufige Verbesserung für die
unter Dreijährigen angekündigt (ab 01.01.2026 und ab August 2026, „im
Ergebnis ein Kind weniger" je Fachkraft). Den heutigen Wortlaut habe ich
NICHT gesehen.

**Was daraus folgt — und das ist eine Korrektur an diesem Konzept:**

1. Der Schlüssel des Landes ist eine **Stellenbemessung**: Wochenstunden
   Fachpersonal je Zahl von Kindern, nach Alter und Betreuungsumfang, mit
   Urlaub, Krankheit und Vorbereitung darin. Er beantwortet „wie viele
   Stellen braucht dieses Haus" — nicht „wie viele Erwachsene stehen um zehn
   Uhr in Gruppe 3". Wer ihn als Besetzung im Raum liest, plant zu knapp: Die
   Ausfallzeiten stecken schon drin.
2. Was der Dienstplan braucht, ist die **Besetzung im Raum**: so viele Kinder
   dieses Alters je anwesender Fachkraft. Das legt der Träger fest; Grenzen
   setzt die Betriebserlaubnis. Nur das lässt sich je Tag und Gruppe rechnen
   und belegen.
3. Deshalb ist die Besetzungsregel eine **Einstellung je Haus ohne
   mitgelieferte Zahlen** (§320). Eine vorbelegte Zahl sähe aus wie Recht und
   wäre eine Schätzung — und die Zahlen des Landes ändern sich, 2026 gleich
   zweimal.
4. **Nicht gebaut** ist die Stellenbemessung selbst („Soll-Stunden nach
   Landesschlüssel gegen Ist-Stunden"). Sie wäre für einen Träger wertvoll,
   braucht aber den heutigen Wortlaut, die Zuschläge und die Regeln dazu, wer
   mit wie vielen Stunden angerechnet wird (Quereinstieg, Teilanrechnung —
   „Fachkräfte in Tageseinrichtungen für Kinder", SenBJF, Stand März 2026).
   Das steht als Frage in `DEINE-LISTE.md`.

### 12.1.3 Der Nachweis im Rückblick — was er belegt, und was nicht

Gebaut am 08.12.2026 als zweiter Teil von Stufe 5 (§324, §325). Die Frage: **An
welchen Tagen waren in einer Gruppe so viele Fachkräfte da, wie die Kinder
gebraucht haben?** Beide Seiten der Antwort sind, was WAR:

| | Woher | Warum nicht anders |
|---|---|---|
| **Kinder** | die BESTÄTIGTEN Aufenthalte, mit Kommen und Gehen | Die vereinbarten Zeiten sagen, wer kommen sollte. Was die Gruppe nicht bestätigt hat, ist keine Anwesenheit (§5). |
| **Fachkräfte** | die STEMPELUHR — wer eingestempelt war, von wann bis wann | Der Dienstplan sagt, wer kommen sollte. Für die Planung im Voraus ist er richtig (Reiter „Personalbedarf"); ein Nachweis darüber, was war, braucht die Zeiterfassung. |
| **Die Gruppe einer Kraft** | der Dienstplan des Tages (die Gruppe am Eintrag), sonst ihre Stammgruppe | Dieselbe Regel wie beim Öffnen der Gruppenliste (§5.1) — und die öffnet sich ohnehin nur eingestempelt. |

**Drei Antworten, nicht zwei.** Ein Tag ist *eingehalten* (zu keiner Zeit
weniger da als gebraucht), *nicht eingehalten* (mit der Uhrzeit, zu der jemand
fehlte) — oder *offen*: Es gibt kein Urteil, weil es nichts zu vergleichen
gibt. Offen ist ein Tag, an dem im ganzen Haus niemand gestempelt hat (Kinder
waren da, also war jemand da — es wurde nur nicht gestempelt), und ein Tag, an
dem für kein Kind der Gruppe eine Gehzeit eingetragen ist (niemand weiß, wann
wie viele da waren). Ein Nachweis darf eher einen Tag offen lassen als eine
Besetzung bescheinigen, die es so vielleicht nicht gab.

**Die Annahmen stehen auf der Seite, als Zahl:**

- Ein Kind ohne Gehzeit zählt bis zum spätesten Gehen der Gruppe an dem Tag.
- Eine Zeitbuchung ohne Ausstempeln zählt bis zum geplanten Dienstende; ohne
  Dienst im Plan gar nicht.
- Eine Zeitbuchung, die sich keiner Gruppe zuordnen lässt (kein Dienst mit
  Gruppe, keine Stammgruppe), zählt nirgends.
- Tage einer Gruppe, die es nicht mehr gibt, und Tage jenseits der
  Aufbewahrungsfrist (dort bleibt nur die Zahl der Kinder) stehen nicht in der
  Liste — sie werden gezählt und genannt, nicht verschwiegen.
- Der laufende Tag ist nicht dabei.

**Die Zahlen bleiben (§325).** Der Rückblick rechnet aus Daten, die nicht
bleiben: Die Zeitbuchungen eines ausgeschiedenen Beschäftigten werden
gesperrt, sobald seine Daten gelöscht werden — sie dürfen dann nur noch für
den Zweck verwendet werden, für den das Gesetz sie verlangt (Art. 18 DSGVO);
die Aufenthalte der Kinder verlieren nach ihrer Frist die Namen (§6.5). Ein
Nachweis, der danach andere Zahlen zeigt als vorher, ist keiner. Und §47
Abs. 2 SGB VIII verlangt „eine mindestens fünfjährige Aufbewahrung der
einrichtungsbezogenen Aufzeichnungen", ausdrücklich „auch die Unterlagen zu
räumlichen, wirtschaftlichen und personellen Voraussetzungen nach § 45
Absatz 2 Satz 2 Nummer 2" (Fassung des KJSG, in Kraft seit 10.06.2021;
gelesen am 08.12.2026 bei dejure.org und sozialgesetzbuch-sgb.de, die
Wort für Wort übereinstimmen — `gesetze-im-internet.de` antwortete mit 503).
Deshalb:

- **Der laufende und der vergangene Monat werden gerechnet** — in ihnen wird
  noch berichtigt (eine vergessene Gehzeit, der Monatsabschluss der Zeiten).
  **Alles davor ist festgeschrieben:** je Haus und Tag eine Zeile, je Gruppe
  ihre Kennung, ihr Name und Zahlen. Kein Kind, keine Fachkraft. Die Grenze
  ist ein Kalendermonat, weil der Rückblick in Monaten gelesen wird — ein
  Monat ist entweder ganz gerechnet oder ganz fest.
- **Wann festgeschrieben wird:** wenn jemand den Rückblick ansieht; im
  täglichen Lauf der Edition, VOR dem Ausdünnen alter Aufenthalte — auch in
  einem Haus, in dem nie jemand hinsieht; und einzelne Tage sofort, bevor die
  Zeitbuchungen eines ausgeschiedenen Beschäftigten gesperrt werden.
- **Wer gesperrt ist, zählt in dem, was noch gerechnet wird, nicht mehr.**
  Seine Tage stehen vorher fest.
- **Was feststeht, wird nie mehr geändert** — auch nicht durch eine spätere
  Berichtigung eines Aufenthalts, und auch nicht, wenn der Träger die Regel
  ändert: Bei jedem festgeschriebenen Tag steht die Regel, mit der gerechnet
  wurde, und die Karte sagt, wenn heute eine andere gilt.
- **Festgeschrieben wird nicht nur das Urteil, sondern auch, woraus es
  folgt:** je Abschnitt des Tages das Alter der Kinder, die da waren (in
  ganzen Jahren), und die Zahl der Kräfte. Ohne Namen, ohne Kennung. Ein
  Urteil ist die Antwort auf eine Regel — stellt der Träger die Regel zuerst
  falsch ein, ließe sich aus einem gespeicherten „eingehalten" nichts mehr
  nachrechnen, und die Aufenthalte und Zeitbuchungen dahinter sind dann
  vielleicht schon gesperrt oder ausgedünnt. Aus dem Profil lässt sich jeder
  festgeschriebene Tag mit jeder Regel neu bewerten. **Gebaut ist die
  Neubewertung noch nicht** — ob sie ein Knopf wird („diesen Monat mit der
  Regel von heute neu bewerten") oder die Regel ein „gilt ab" bekommt, ist
  eine Entscheidung (`DEINE-LISTE.md`); die Daten dafür liegen vom ersten
  festgeschriebenen Tag an vor.
- **Ohne Regel** wird nichts gerechnet und nichts festgeschrieben. Was schon
  feststeht, wird weiter gezeigt: Ein Nachweis verschwindet nicht, weil eine
  Einstellung leer ist.
- **Eine aufgelöste Gruppe** behält ihre festgeschriebenen Tage, unter ihrem
  Namen von damals. Ihre Tage im laufenden und im vergangenen Monat lassen
  sich nicht mehr zuordnen; sie werden gezählt und genannt.

**Was der Nachweis NICHT ist:**

1. **Nicht der Personalschlüssel des Landes.** Gerechnet wird mit der
   Besetzungsregel, die der Träger für das Haus eingestellt hat (§12.1.2).
   Ob sie dem entspricht, was die Betriebserlaubnis verlangt, weiß das
   Programm nicht — und ob die Aufsichtsbehörde gerade DIESE Auswertung als
   Unterlage zu den personellen Voraussetzungen sehen will, auch nicht.
2. **Ohne Geschichte der Regel im Voraus.** Der laufende und der vergangene
   Monat rechnen mit der Regel von HEUTE; festgeschriebene Monate mit der,
   die beim Festschreiben galt. Wer die Regel zum 1. August ändert, sieht den
   Juli noch bis Ende August mit der neuen gerechnet. Ein „gilt ab" an der
   Regel wäre die saubere Lösung — steht als Frage in `DEINE-LISTE.md`.
3. **Ohne Pausen und ohne Wechsel der Gruppe am Tag.** Wer eingestempelt ist,
   zählt als im Raum; wer morgens in der einen und nachmittags in der anderen
   Gruppe war, zählt den ganzen Tag in der Gruppe seines ersten Dienstes.
4. **Gezählt wird, wer gestempelt hat — nicht die Ausbildung.** Wie beim
   Personalbedarf: Sollen Auszubildende nicht mitzählen, braucht es die Regel
   dazu (`DEINE-LISTE.md`).
5. **Kein Urteil über Tage, die nie gerechnet werden konnten.** Ein Haus,
   das erst später eine Regel bekommt, rechnet die Monate davor mit ihr nach
   — soweit die Daten noch vollständig sind. War schon jemand ausgeschieden
   und gesperrt, fehlt er dort.

**Mitbestimmung.** Der Rückblick wertet Zeitbuchungen der Beschäftigten aus —
zu einem anderen Zweck als der Lohnabrechnung. Auf der Seite steht kein Name,
nur Zahlen je Gruppe und Uhrzeit; in einer Gruppe mit einer einzigen Kraft
sagt „niemand eingestempelt" aber sehr wohl etwas über diese eine Person. Wo
es einen Betriebsrat gibt, gehört das in die Vereinbarung zur Zeiterfassung
(§87 Abs. 1 Nr. 6 BetrVG). Im Verzeichnis der Verarbeitungstätigkeiten des
Trägers steht der Zweck dabei.

### 12.1.4 Das Gruppenbuch — was es zeigt, was nicht, und wer was darf

*Gebaut in Stufe 6, erster Teil (§326).*

Bis hierher zeigte jede Seite nur HEUTE. Was gestern in der Gruppe war, stand
in der Datenbank und nirgends auf dem Bildschirm. Das Gruppenbuch ist der Ort
dafür: je Gruppe und Tag, wer da war und von wann bis wann, wer abgemeldet
war, wer fehlte — und was die Gruppe sich zu dem Tag notiert hat. Je Monat
dasselbe als Blatt zum Ausdrucken: die Anwesenheitsliste (in §10.6.2 als
„automatische Gruppenprotokolle für die Aufbewahrungspflicht" geführt).

**Ein Stand je Kind und Tag — und was vor was geht.**

1. Ein Aufenthalt in DIESER Gruppe: *anwesend* (heute, solange offen: *da*);
   an einem vergangenen Tag ohne Gehzeit: *Gehzeit fehlt*. Bestätigtes geht
   vor Gemeldetem.
2. Nur eine Meldung der Eltern, die nie jemand bestätigt hat: *nur gemeldet*
   — keine Anwesenheit (§5), aber sichtbar.
3. An dem Tag in einer ANDEREN Gruppe gebucht: *andere Gruppe*. Das Kind
   gehört nach den heutigen Angaben hierher, der Aufenthalt trägt aber die
   Gruppe des Tages (die Zugehörigkeit ist seither berichtigt worden).
   „Fehlt" wäre gelogen. Es steht dort im Buch, wo es gebucht war.
4. Kein Betreuungstag: leer — auch wenn für den Tag eine Abmeldung
   eingetragen ist.
5. An einem Betreuungstag mit Abmeldung: *abgemeldet*.
6. Sonst an einem Betreuungstag: *nicht da* (heute: *noch nicht da*).

*Berichtigt in §327.* Zuerst ging die Abmeldung VOR der Frage nach dem
Betreuungstag („sie ist eingetragen worden, also steht sie da") — gedacht als
Vorsicht, solange vergangene Tage mit den Zeiten von heute gerechnet wurden.
Es hieß aber auch: Wer zwei Wochen krank gemeldet war, stand im Monatsblatt an
beiden Wochenenden als abgemeldet, und in der Summe standen vierzehn Tage
statt zehn. Von einem Tag, an dem niemand das Kind erwartet, kann man es nicht
abmelden — so führt es auch keine Liste, die von Hand geschrieben wird.

**Ein Betreuungstag** ist ein Tag, an dem das Kind zur Gruppe gehört und
betreut wird, das Haus offen ist (kein gesetzlicher Feiertag im Land des
Standorts, keine Schließzeit) und für den Wochentag eine Betreuungszeit
vereinbart ist — ohne eingetragene Zeiten: Montag bis Freitag. Dieselbe Regel
wie im Personalbedarf (§12.1.2), an einer Stelle gerechnet; ein Test hält
beide gegeneinander.

**Was es NICHT zeigt:** Hinweise zu einem Kind, Abholberechtigte, den Grund
einer Abmeldung. Wer zurückblättert, braucht sie nicht — sie stehen in keiner
Antwort dieser Seiten. Dafür gibt es die Tagesliste und die Kinderakte.

**Tag und Monat aus einer Rechnung.** Die Tagesansicht ist ein Zeitraum von
einem Tag, das Monatsblatt einer von bis zu einunddreißig. Die Zelle eines
Kindes an einem Tag IST der Stand, den der Tag zeigt.

**Wer was darf.**

| | Leitung | Fachkraft |
|---|---|---|
| Aufschlagen | jede Gruppe ihrer Häuser, zurück bis zum Stichtag des Löschkonzepts | die Gruppe ihres heutigen Dienstes, eingestempelt, **14 Tage** zurück — kein Notausgang |
| Monatsblatt | ja | nein |
| Notiz schreiben | laufender und vergangener Monat | für heute |
| Notiz zurückziehen | jede ihres Hauses, mit Grund (Protokoll: Grund, Gruppe, Tag — nicht der Text) | die eigene, zehn Minuten lang, im Dienst |
| Aufenthalt berichtigen, nachtragen, Meldung klären | ja, mit Begründung, **ohne Frist** | nein |

**Berichtigen ohne Frist — eine Korrektur am eigenen Entwurf.** Zuerst war das
Berichtigen auf den laufenden und den vergangenen Monat begrenzt, mit der
Begründung, dass die Besetzung im Rückblick danach feststeht (§12.1.3). Eine
Anwesenheit ist aber ein personenbezogenes Datum des Kindes, und das Recht auf
Berichtigung hat keine Frist (Art. 16 DSGVO — Satz 2: auch die
Vervollständigung). Ein Programm, das nach zwei Monaten keine Berichtigung
mehr zulässt, hindert den Träger daran, dieses Recht zu erfüllen. Deshalb:
berichtigen und nachtragen, solange es den Tag im Buch gibt; und wo die
Besetzung des Tages schon feststeht, sagt das Formular, dass sie sich nicht
mehr mitändert. Die Grenze nach hinten ist der Stichtag des Löschkonzepts:
Davor sind die Aufenthalte zu Zahlen geworden, ein einzelner mit Namen
dazwischen stünde neben einer Zahl, die ihn nicht kennt.

**Ein nachgetragener Aufenthalt** trägt die Quelle `nachtrag` (Kommen und
Gehen), ist bestätigt und liegt in der Gruppe DES TAGES und in deren Haus.
Nur für einen vergangenen Tag, mit Gehzeit, ohne Überschneidung. Für heute
wird gebucht.

**Eine Meldung der Eltern klären.** An einem vergangenen Tag konnte aus einer
unbestätigten Meldung bisher keine Anwesenheit mehr werden. Die Leitung
entscheidet jetzt: *War da — bestätigen* (ausdrücklich, mit Gehzeit und
Grund) oder *War nicht da — Meldung entfernen*. Wer nur eine Uhrzeit
berichtigt, bestätigt damit nichts — sonst würde aus einem Tippfehler eine
Anwesenheit, für die die Einrichtung einsteht.

**Die Notizen.** Zur Gruppe und zum Tag, nicht zu einem Kind. Nur angehängt;
zurückgezogen wird, statt zu ändern — der Text ist danach gelöscht, die Zeile
bleibt. Steht der Nachname eines Kindes der Gruppe im Text, fragt das
Programm nach (es kann nicht wissen, ob „Herr Fischer vom Gesundheitsamt" das
Kind meint) und speichert auf ausdrücklichen Wunsch trotzdem. Verschlüsselt
gespeichert wie die Hinweise (§6.6). Gelöscht mit den Anwesenheiten desselben
Jahres — ganz, denn ein freier Satz lässt sich nicht zu einer Zahl machen.

**Was das Gruppenbuch NICHT ist und nicht weiß:**

1. **Änderungen der Betreuungszeiten aus der Zeit vor §327.** Bis dahin
   überschrieb eine Änderung die Zeiten, und das Buch rechnete jeden
   vergangenen Tag mit denen von heute. Seit §327 haben sie eine Geschichte
   (§12.1.5), und das Buch rechnet mit den Zeiten, die an dem Tag galten. Was
   davor überschrieben wurde, ist weg — für jene Monate rechnet auch das Buch
   mit dem, was seither in der Akte steht. So steht es auf dem Bildschirm und
   auf dem Blatt.
2. **Das Monatsblatt steht nicht fest.** Es zeigt, was im Buch steht, wenn es
   erstellt wird; nach einer Berichtigung zeigt ein neues Blatt den
   berichtigten Stand. Deshalb steht unten, wann es erstellt ist.
3. **Kein Formular einer Behörde, keine Abrechnung.** Ein Zeichen je Tag,
   keine Stunden.
4. **Vornamen prüft die Rückfrage nicht** — Rose, Kai und Ole stehen in zu
   vielen Sätzen, die von keinem Kind handeln.
5. **Vierzehn Tage, zehn Minuten** sind gesetzt, nicht hergeleitet
   (`DEINE-LISTE.md`).

### 12.1.5 Die Kinderakte, zweiter Teil — Zeiten mit Geschichte, der Verlauf, der Abgleich

*Gebaut in Stufe 6, zweiter Teil (§327).*

**Warum die Betreuungszeit eine Geschichte braucht.** `KindBetreuungszeit` ist,
was HEUTE vereinbart ist. Wer die Zeiten änderte, überschrieb sie — und alles,
was über vergangene Tage rechnet, rechnete danach mit den neuen. Für das
Gruppenbuch stand das als Hinweis auf dem Bildschirm; für einen Abgleich
reicht ein Hinweis nicht: „Im März war das Kind an zwölf Tagen länger da als
vereinbart" ist falsch, wenn im März etwas anderes vereinbart war.

**Wie.** Die geltenden Zeiten bleiben, wo sie sind — alles, was HEUTE liest
(Tagesliste, Personalbedarf, „nicht erschienen"), ändert sich nicht. Wird die
Woche geändert, wandert die ALTE Fassung in `KindBetreuungsstand`: „galt bis
einschließlich …". Gelesen wird rückwärts: Für einen Tag gilt die älteste
abgelegte Fassung, die bis zu diesem Tag oder länger galt — gibt es keine, die
von heute.

| Fall | Was geschieht |
|---|---|
| Die Leitung ändert die Woche, ohne einen Tag zu nennen | gilt ab heute; die alte Fassung galt bis gestern |
| … und nennt einen vergangenen Tag | gilt ab diesem Tag; die alte Fassung galt bis zum Tag davor |
| … einen Tag in der Zukunft | abgewiesen: Eine Änderung für später wird eingetragen, wenn sie gilt |
| … einen Tag vor der letzten Änderung (oder an ihr) | abgewiesen, mit dem Tag der letzten Änderung |
| Die Zeiten werden zum ERSTEN Mal eingetragen | gelten seit Beginn der Betreuung, nichts wird abgelegt (beginnt die Betreuung erst noch: ab heute) |
| … zum ersten Mal, mit einem Tag | davor liegt eine LEERE Fassung: „bis dahin war nichts eingetragen" |
| Zweimal am selben Tag geändert (Tippfehler nachgebessert) | die Fassung dazwischen galt keinen Tag: Sie wird ersetzt, nicht abgelegt |
| Dieselben Zeiten noch einmal gespeichert | nichts |

Zwei Fassungen eines Kindes können nicht am selben Tag geendet haben — das
verweigert die Datenbank (eindeutiger Index), und geprüft wird in der
Transaktion hinter einer Sperre je Kind, damit zwei Änderungen im selben
Augenblick nicht beide dieselbe alte Fassung ablegen.

**Keine Änderung für später — warum.** Tagesliste und Personalbedarf lesen
die geltenden Zeiten; eine Fassung, die erst morgen gilt, hätte dort keinen
Platz, ohne dass jede dieser Stellen lernt, nach dem Tag zu fragen. Das ist
gesetzt, nicht hergeleitet (`DEINE-LISTE.md`).

**Der Verlauf eines Kindes** (*Kinder → Akte → Anwesenheit*): ein Monat, Tag
für Tag — was war (derselbe Stand und dasselbe Wort wie im Gruppenbuch, aus
derselben Funktion), von wann bis wann, in welcher Gruppe; daneben, was für
den Tag vereinbart WAR. Ein Stand kommt dazu, den das Buch nicht braucht:
*ohne Gruppe* — das Kind wurde betreut, es war ein Betreuungstag, und es
gehörte zu keiner Gruppe. Es stand in keiner Tagesliste; „nicht da" wäre eine
Aussage über das Kind, es ist aber eine über die Akte. Zugeklappt, bis jemand
es aufschlägt; jeder Abruf steht im Zugriffsprotokoll, je Kind. Kein Hinweis,
kein Kontakt, kein Grund einer Abmeldung in der Antwort.

**Der Abgleich mit der Betreuungszeit — zwei Zahlen, weil es zwei Fragen sind.**

- *Mehr:* Wie viel LÄNGER war das Kind da, als vereinbart ist? Das ist die
  Frage des Vertrags (in Berlin: des Betreuungsumfangs auf dem Gutschein). Wer
  von neun bis drei kommt statt von acht bis zwei, war nicht länger da.
- *Außerhalb:* Wie viele Minuten lagen AUSSERHALB der vereinbarten
  Uhrzeiten? Das ist die Frage des Dienstplans: Dasselbe Kind war eine Stunde
  da, als niemand mit ihm gerechnet hat.

„Länger da als vereinbart" heißt ein Tag erst über **fünfzehn Minuten** — die
Viertelstunde an der Garderobe. An einem Wochentag, für den nichts vereinbart
ist, ist jede Minute mehr. Sind für das Kind gar keine Zeiten eingetragen,
gibt es nichts abzugleichen — das wird gesagt, nicht als null gerechnet.
Gezählt wird nur Bestätigtes mit Kommen und Gehen: Eine Meldung der Eltern,
die niemand bestätigt hat, ist keine Anwesenheit (§5); ein Aufenthalt ohne
Gehzeit zählt als Tag, aber ohne Dauer — er wird ausgewiesen, nicht geschätzt.

**Je Haus und Monat** (*Kinder → „Länger da als vereinbart?"*): die Kinder,
die an mindestens einem Tag über der Toleranz lagen, die meisten Minuten
zuerst; ein Tipp öffnet die Akte in dem Monat. Dazu, was die Liste nicht
wissen kann: für wie viele Kinder keine Zeiten eingetragen sind, an wie
vielen Tagen eine Gehzeit fehlt. Unter den Kindern, nicht unter „Nachweise" —
dort stehen Summen und ausdrücklich kein Kind (§10.6).

**Wer was darf.** Verlauf und Abgleich: nur die Leitung, für ihr Haus; die
Träger-Ebene für jedes. Keine Fachkraft — sie liest im Dienst vierzehn Tage im
Gruppenbuch ihrer Gruppe; ein Monat eines einzelnen Kindes ist eine Unterlage.

**Was geht, wenn es Zeit ist.** Eine frühere Fassung hat einen einzigen Zweck:
über vergangene Tage richtig zu rechnen. Der tägliche Lauf löscht sie, sobald
sie nur noch für Tage bis zum Stichtag galt; geht ein Kind, gehen seine
Fassungen mit. In der Auskunft stehen sie bei den Stammdaten, in Worten.

**Die Auskunft in Worten.** Beim Bauen aufgefallen: In der Auskunft für Eltern
(Art. 15) standen Feldnamen und Werte, wie sie in der Datenbank heißen —
„elternzugang", „abholungGemeldetUm", „Art des Zugriffs: kontakte", über der
Meldung „nicht erschienen" stand „Art des Zugriffs". Und der BROWSER schrieb
die Zeitpunkte, in seiner Sprache und seiner Zeitzone. Jetzt schreibt der
Server Namen und Werte (`auskunftsworte.ts`), mit der Uhr des Betriebs. Die
Arten des Zugriffsprotokolls stehen an einer Stelle, mit den Worten für die
Leitung und für die Eltern (`zugriffsarten.ts`); eine neue Art ohne beide
Texte übersetzt nicht.

**Was das NICHT ist und nicht weiß:**

1. **Keine Abrechnung.** Der Abgleich sagt, wo Akte und Alltag
   auseinanderliegen — nicht, was das kostet, und nicht, ob es zu Recht
   geschah (eine Fachkraft hat das Kind behalten, weil niemand kam).
2. **Änderungen der Zeiten vor §327** sind überschrieben (siehe §12.1.4).
3. **Fünfzehn Minuten** sind gesetzt, nicht hergeleitet; ebenso „Dauer vor
   Zeitfenster" und „keine Änderung für später" (`DEINE-LISTE.md`).
4. **Keine Datei, kein Blatt.** Die Liste des Hauses steht auf dem Bildschirm;
   ob ein Träger sie als Datei braucht, ist eine Frage an den ersten.

### 12.1.6 Die freien Felder des Trägers — wer sie anlegt, wer sie sieht, worauf sie beruhen

*Gebaut in Stufe 6, dritter Teil (§328).*

**Die Frage.** Jeder Träger führt zu einem Kind Angaben, die kein Programm
vorhersieht: ob es schwimmen darf, bei welcher Kasse es versichert ist, ob
Fotos erlaubt sind. Ein freies Feld ist schnell gebaut — und genau deshalb die
Stelle, an der eine Kita-Software zum Sammelbecken für Gesundheitsdaten wird,
ohne dass es je jemand entschieden hat. Deshalb gehört zu jedem Feld, WER es
sieht und WORAUF es beruht; und deshalb legt nicht jeder eines an.

**Wer anlegt.** Die uneingeschränkte Träger-Ebene — nicht die Leitung eines
Hauses, nicht eine Bereichsleitung. Ein Feld gilt für alle Häuser, und mit
jedem Feld entscheidet jemand, welche Angaben über Kinder die Einrichtung
führt. Die Leitung sieht die Liste (unter *Einstellungen*) und füllt die Felder
in der Akte des Kindes. Höchstens fünfundzwanzig: Eine Akte mit hundert freien
Feldern füllt niemand mehr aus.

**Zwei Fragen zu jedem Feld.**

| Frage | Antworten | Was daraus folgt |
|---|---|---|
| Wer sieht es? | nur die Leitung (vorbelegt) · auch die Gruppe im Dienst | Die Fachkraft sieht es beim Kind, hinter demselben Knopf wie die Telefonnummern — der Abruf wird mit dem Kind festgehalten (§5.1.2). In der Gruppenliste steht kein Eintrag; auf dem Knopf steht nur, DASS dahinter mehr liegt als Nummern. Die Gruppe bekommt Name und Eintrag — nicht die Grundlage, nicht den Tag der Einwilligung |
| Ist es eine besonders geschützte Angabe (Art. 9 DSGVO)? | nein (vorbelegt) · ja, sie beruht auf der Einwilligung der Sorgeberechtigten · ja, sie beruht auf einem Gesetz | **Einwilligung:** Zu jedem Eintrag gehört der Tag, an dem sie erteilt wurde. Ohne ihn wird nichts gespeichert — auch nichts anderes aus derselben Eingabe. **Gesetz:** Die Vorschrift steht am Feld (zum Beispiel § 20 Abs. 9 IfSG für den Masernschutz). Ein „berechtigtes Interesse" gibt es hier nicht — Art. 9 kennt es nicht |

**Die Rückfrage.** Klingt der Name eines Feldes nach Gesundheit, Religion oder
Herkunft — dreiundzwanzig Wortstämme, irgendwo im Wort gesucht, weil im
Deutschen das Wort, um das es geht, hinten steht („Lebensmittelallergien",
„Schutzimpfung") — und ist es nicht als besondere Angabe angelegt, fragt das
Programm nach. Beide Antworten stehen da: „Es ist eine" (dann wird nach der
Grundlage gefragt) und „Es ist keine" (dann wird es so angelegt, und im
Protokoll steht, dass die Frage gestellt war). „Krankenkasse" löst nichts
aus: Wer bei jedem zweiten Feld gefragt wird, liest die Frage nicht mehr.
Gestellt wird sie einmal — beim Ändern nur, wenn sich der Name ändert oder
jemand „besonders" abwählt.

**Was feststeht, sobald bei einem Kind etwas eingetragen ist:** die Art; ob es
eine besondere Angabe ist und worauf sie beruht (sonst stünden Einträge ohne
Tag der Einwilligung unter einem Feld, das ihn verlangt); eine Möglichkeit
eines Auswahlfelds, die bei einem Kind eingetragen ist. Name, Sichtbarkeit und
weitere Möglichkeiten lassen sich ändern — die Sichtbarkeit gilt sofort auch
für die vorhandenen Einträge, und das steht im Formular und im Protokoll.
Streichen löscht die Einträge mit, nach einer Frage, die sagt, bei wie vielen
Kindern.

**Zwei im selben Augenblick.** Der Träger richtet die Felder ein, während die
Leitung schon Akten füllt — das ist der Normalfall der ersten Woche, kein
Sonderfall. Anlegen, Ändern, Streichen und das Schreiben der Einträge laufen
deshalb unter EINER Sperre je Träger, und jede Anfrage liest unter ihr noch
einmal, was sie zum Prüfen braucht. Wird ein Feld gestrichen, während ein
Eintrag dazu wartet, wird der Eintrag abgewiesen; entsteht der erste Eintrag,
während die Änderung der Art wartet, bleibt die Art; wird ein Kind restlos
entfernt, während ein Eintrag in seine Akte wartet, entsteht keiner. Ohne die
Sperre bliebe im ersten Fall ein Eintrag ohne Feld liegen — verschlüsselt, in
keiner Akte zu sehen und in keiner Auskunft genannt. (Die erste Fassung hatte
sie nicht.) Die Oberfläche erholt sich davon: Die Akte sagt, dass der Träger
ein Feld gestrichen hat, lädt ihre Felder neu und behält, was in den anderen
getippt war; die Liste des Trägers lädt neu, wenn das Feld, das jemand ändern
oder streichen wollte, schon gestrichen ist.

**Speichern, Löschen, Auskunft.** Die Einträge sind verschlüsselt gespeichert
wie Hinweise und Kontakte (§6.6). Im Protokoll steht, WELCHE Felder geändert
wurden — kein Wert. Sie gehen mit dem ENDE DER BETREUUNG, im selben Schritt
des täglichen Laufs wie der Hinweis für die Gruppe und aus demselben Grund: In
ihnen kann Gesundheitliches stehen. Danach werden keine mehr geführt. In der
Auskunft stehen sie unter dem Namen des Feldes, mit der Grundlage und dem Tag
der Einwilligung. Im Verzeichnis der Verarbeitungstätigkeiten steht die
Rechtsgrundlage als Rahmen — „je Feld vom Träger festzulegen" —, und die
Löschfrist ist als FRAGE an den Träger geführt: Was in den Feldern steht, weiß
nur er.

**Was das NICHT ist und nicht weiß:**

1. **Keine Rechtsprüfung.** Das Programm stellt die Frage. Ob eine
   Einwilligung wirksam ist (freiwillig, informiert, von beiden
   Sorgeberechtigten?) und ob eine Vorschrift trägt, entscheidet der Träger
   mit seinem Datenschutzbeauftragten. Die Wortliste ist eine Erinnerung,
   keine Auskunft: Sie findet „Allergien", nicht „Besonderheiten beim Essen".
2. **Der Tag der Einwilligung ist ein Datum, kein Nachweis.** Das Papier
   liegt beim Träger (die Unterschrift im Elternportal ist Stufe 8).
   Widerrufen die Eltern, leert die Leitung den Eintrag — einen eigenen Weg
   „Widerruf" gibt es nicht.
3. **Nichts für Eltern.** Sie lesen die Angaben in der Auskunft, nicht in
   ihrem Bereich, und füllen nichts selbst aus.
4. **Vier Arten, keine Pflichtfelder, keine Reihenfolge zum Verschieben:**
   Text, Ja/Nein, Datum, Auswahl; die Felder stehen, wie sie angelegt wurden.
5. **Freitext bleibt Freitext.** In ein Textfeld „Besonderheiten" kann jemand
   eine Diagnose schreiben. Dagegen hilft keine Software — nur, dass neben dem
   Feld steht, wer es sieht, und dass der Eintrag mit dem Ende der Betreuung
   geht.

Gesetzt, nicht hergeleitet (`DEINE-LISTE.md`): fünfundzwanzig Felder; nur die
Träger-Ebene; Löschung mit dem Ende der Betreuung; die Gruppe sieht die
Angaben hinter dem Knopf der Kontakte.

### 12.1.7 Die Termine der Einrichtung — was sie sind, wer sie sieht, was nicht hineingehört

Gebaut in §346, als erster Teil von Stufe 7.

**Was ein Termin ist.** Eine Mitteilung der Einrichtung an alle, die er
betrifft: Elternabend, Fest, Ausflug, AG. Er gilt einem Haus oder Gruppen —
nie einem einzelnen Kind. Deshalb steht in der Tabelle keine Kennung eines
Kindes, deshalb ist der Text nicht verschlüsselt, und deshalb darf das Team
ihn ohne Dienstbindung lesen. Der Preis dafür ist eine Regel: **nichts über
ein einzelnes Kind im Text.** Das Programm kann sie nicht durchsetzen; es
fragt nach, wenn im Text der Nachname eines Kindes des Hauses steht.

**Wer was sieht.**

| | sieht | schreibt |
|---|---|---|
| Leitung, Träger | die Termine ihrer Häuser, auch „nur Team" | ja |
| Fachkraft | die Termine ihres Hauses, auch „nur Team" — ohne Dienst, ohne Protokoll | nein |
| Eltern | was ihre Kinder betrifft: das Haus und die Gruppe des Kindes am Tag des Termins | nein |

Für Eltern gilt wie überall (§305): Gefragt wird von den eigenen Kindern
aus. Die Anfrage trägt nichts, womit sich ein Haus oder eine Gruppe
auswählen ließe; Gruppennamen und alles, was nur das Team angeht, verlassen
den Server nicht.

**Serien.** In der Datenbank steht eine Serie als EINE Zeile; ihre Tage
werden beim Lesen gerechnet, für alle drei Sichten aus derselben Regel.
Speicherte man die Tage einzeln, stünde die AG über kurz oder lang bei den
Eltern an einem anderen Tag als im Dienstzimmer. Ein ausgefallener Tag steht
an der Serie und bleibt in der Liste sichtbar — „fällt aus" ist eine
Mitteilung, kein Löschen.

**Die Frist.** 365 Tage nach dem letzten Tag. Das ist gesetzt und aus keinem
Gesetz hergeleitet: lang genug, um im nächsten Jahr nachzusehen, wann das
Sommerfest war; kurz genug, dass keine Sammlung alter Mitteilungen entsteht.

**Was nicht dazugehört — und wohin es gehört.** Wer an einer AG teilnimmt,
wer allein gehen darf, wer zu- oder absagt: Das sind Angaben über ein Kind.
Sie gehören in die Akte (§12.1.6) oder in die Abstimmungen (der zweite Teil
dieser Stufe), mit Löschfrist und Auskunft je Kind — nicht in einen Text,
den alle Eltern der Gruppe lesen. Für die Teilnahme gibt es seit §353 eine
eigene Stelle: die Teilnehmerliste eines Termins (§12.1.10).

**Schließzeiten** stehen mit in der Liste, werden hier aber nicht gepflegt.
Dabei ist aufgefallen, dass sie sich derzeit in keiner Maske eintragen
lassen (§347 in `STAND.md`) — und dass an der Antwort eine Entscheidung
hängt: Ist eine Schließzeit immer Urlaub für das Team?

### 12.1.8 Die Abstimmungen — was sie sind, wem die Antwort gehört, wer sie sieht

Gebaut in §348 (die Regeln, die Schnittstellen und das Löschkonzept) und
§349 (die Seite der Leitung und die der Eltern).

**Was eine Abstimmung ist.** Eine Frage der Einrichtung an die Eltern eines
Hauses oder einzelner Gruppen — „Wer kommt zum Sommerfest?", „Wer backt einen
Kuchen?" — mit einem letzten Tag zum Antworten. Bis zu zehn Fragen, jede zum
Ankreuzen (eine Möglichkeit oder mehrere), auf Wunsch als Pflicht. Eine Frage
kann an einer früheren hängen („Was soll es essen?" nur bei „Ja") — auch an
einer, die selbst eine Folgefrage ist. (Hier stand bis §349 „eine Stufe
tief". Das war falsch beschrieben: Die Regeln haben die Tiefe nie begrenzt,
nur die Richtung — nach vorn, auf eine frühere Frage. Seit §349 ist die
Kette geprüft: Formular und Server rechnen dieselbe Frage als gestellt.)
**Es gibt keinen Freitext.** Was Eltern frei schreiben wollen,
gehört in die Nachricht an die Einrichtung; in einem Textfeld unter „Kommt
Ihr Kind mit?" stünden nach einer Woche Allergien und Familienverhältnisse —
an einer Stelle, an der sie niemand erwartet und die eine eigene Frist hat.

**Wem die Antwort gehört.** Dem Kind, nicht dem Elternteil: je Kind und
Abstimmung EINE Antwort. Zwei Sorgeberechtigte teilen sie sich; es gilt, was
zuletzt gespeichert wurde, und die andere Person sieht, dass schon
geantwortet ist. Die Leitung kann für ein Kind eintragen, was ihr an der Tür
gesagt wurde — auch nach dem letzten Tag; bei den Eltern steht dann, dass die
Einrichtung es eingetragen hat. Anonyme Abstimmungen gibt es damit nicht.

**Wen sie betrifft — der Stichtag.** Solange die Abstimmung läuft, zählt
heute: das Haus des Kindes, seine Gruppe heute, und dass es betreut wird.
Ist sie beendet, zählt ihr letzter Tag. Wechselt ein Kind während der
Abstimmung die Gruppe, betrifft sie es nicht mehr; eine schon gegebene
Antwort bleibt bei der Leitung stehen (als „betrifft das Kind nicht mehr"),
zählt nicht mit und lässt sich von ihr zurücknehmen.

**Wer was sieht.**

| | sieht | schreibt |
|---|---|---|
| Leitung, Träger | die Abstimmungen ihrer Häuser, je Kind die Antwort, die Auszählung — das Öffnen der Antworten steht im Zugriffsprotokoll | anlegen, ändern, löschen; für ein Kind eintragen oder zurücknehmen |
| Fachkraft | nichts | nichts |
| Eltern | die Abstimmungen, die ein eigenes Kind betreffen, und die eigene Antwort — keine Zahlen, keine Antworten anderer | antworten und zurücknehmen, solange die Abstimmung läuft |

Anders als bei den Terminen sieht die Fachkraft hier nichts: In einer Antwort
steht etwas über ein Kind („kommt nicht mit"). Das ist gesetzt, nicht
entschieden — es steht in `DEINE-LISTE.md`.

**Ab der ersten Antwort stehen Fragen und Gruppen fest.** Sonst stünde eine
Antwort unter einer Frage, die so nie gestellt wurde. Titel, Beschreibung und
der letzte Tag bleiben änderbar — auch, um eine beendete Abstimmung noch
einmal zu öffnen.

**Die Frist.** 90 Tage nach dem letzten Tag gehen die Abstimmung und ihre
Antworten. Kürzer als bei den Terminen (365 Tage), weil hier Angaben über
Kinder stehen und die Antwort auf „Wer kommt zum Sommerfest?" im Herbst
niemand mehr braucht. Vorher gehen die Antworten eines Kindes mit dem Kind
(Ende seiner Aufbewahrung, restloses Entfernen) und alle mit dem Träger. In
der Auskunft über ein Kind stehen sie in Worten: wonach gefragt war, was
angekreuzt ist, wer es eingetragen hat (Eltern oder Einrichtung) und wann.

**Wo sie steht (§349).** Bei der Leitung als Reiter „Abstimmungen" gleich
hinter den Terminen: die Liste mit „x von y Kindern beantwortet", die Maske
zum Zusammenstellen der Fragen, und „Antworten ansehen" mit der Auszählung
und einer Zeile je Kind. Dort trägt sie für ein Kind ein und nimmt zurück —
das Zurücknehmen fragt erst nach und sagt bei einer Antwort der Eltern, dass
diese nicht benachrichtigt werden. Die Antworten werden einmal je Öffnen
geladen; was die Leitung danach einträgt, rechnet die Seite selbst nach, mit
derselben Auszählung wie der Server. So steht im Zugriffsprotokoll ein
Eintrag je Öffnen und nicht einer je Handgriff.

Bei den Eltern als vierter Eintrag ihrer Leiste. Je Abstimmung eine Karte,
darin je Kind ein Formular oder die gegebene Antwort in Worten — mit dem
Hinweis, von wem sie stammt (selbst, andere sorgeberechtigte Person,
Einrichtung). Die Folgefrage erscheint erst mit der Antwort, an der sie
hängt. **An dem Eintrag steht ein Punkt, solange eine Abstimmung läuft, zu
der für eines der eigenen Kinder die Antwort fehlt** — das ist alles, was
Eltern auf eine neue Abstimmung hinweist. Ohne Netz wird eine Antwort nicht
gemerkt und nachgereicht (anders als die Meldung an der Tür): Sie gilt den
Fragen, wie sie in dem Augenblick dastehen.

**Was nicht dazugehört.** Eine Nachricht an die Eltern, wenn eine Abstimmung
neu ist; eine Erinnerung vor dem letzten Tag; Ergebnisse für Eltern;
Freitext.

### 12.1.9 Der feste Heimweg und die Geburtstage — was die Gruppe an einem Tag über ein Kind wissen muss

Gebaut in §351, als vierter Teil von Stufe 7.

**Was ein fester Heimweg ist.** Eine Vereinbarung je Kind und Wochentag: An
diesem Tag geht das Kind um diese Uhrzeit allein nach Hause („geht allein um
15 Uhr"), oder es wird um diese Uhrzeit abgeholt (das „Mittagskind") — dazu
auf Wunsch ein kurzer Hinweis für die Gruppe („mit Lena aus der 4b"). Je
Wochentag höchstens eine Zeile. WER abholen darf, steht weiter bei den
Kontakten; der Heimweg sagt nur, WANN und ob ALLEIN.

**Warum „Heimweg" und nicht „Gehzeit".** „Gehzeit" heißt in diesem Konzept
schon die Uhrzeit, zu der ein Kind an einem Tag tatsächlich gegangen ist —
gebucht, im Gruppenbuch, im Abgleich (§12.1.3 bis §12.1.5). Die Vereinbarung
ist etwas anderes: Sie gilt jede Woche und sagt, was sein SOLL. Zwei Dinge
unter einem Wort hätten in der Akte nebeneinandergestanden.

**Wer ihn einträgt.** Die Leitung oder der Träger, in der Akte des Kindes —
nach dem, was die Sorgeberechtigten unterschrieben haben. Nicht die
Fachkraft: Dass ein Kind allein gehen darf, ist eine Erklärung der Eltern,
kein Vermerk aus dem Alltag der Gruppe. Und noch nicht die Eltern selbst —
das Einreichen mit Unterschrift ist Stufe 8. Die Erklärung auf Papier bleibt
beim Träger; das Programm hält fest, wer eingetragen hat und wann.

**Gespeichert wird die ganze Woche.** Die Maske schickt alle Tage auf einmal;
ein Tag ohne Haken gilt nicht mehr. Deshalb steht unter den Zeilen in Worten,
was nach dem Speichern gilt — bevor jemand speichert. Eine Zeile, an der sich
nichts geändert hat, bleibt liegen, mit dem Tag ihrer Eintragung und dem
Namen. Im Änderungsprotokoll steht, WELCHE Tage geändert wurden, nicht, was
dort steht (wie bei den Stammdaten).

**Es gilt, was dasteht.** Der Heimweg hat keine Geschichte und kein Datum
„gültig ab": Eine Änderung für später lässt sich nicht vormerken (wie bei den
Betreuungszeiten, §12.1.5), und was vorher galt, ist nach dem Speichern nicht
mehr da. Ob das reicht, ist eine offene Frage an den Träger (§12.2).

**Er ist kein Riegel.** Der Heimweg sperrt nichts. Ein Kind ohne Eintrag
lässt sich weiter als „allein gegangen" buchen — die Mutter hat morgens
angerufen, der Zettel liegt im Fach —, und ein Kind mit Eintrag weiter einer
abholenden Person übergeben. Ein Programm, das die Fachkraft an der Tür
aufhält, wird umgangen; eines, das sagt, was vereinbart ist, wird gelesen.
Was es tut: Steht für heute „allein" da, ist „… geht allein" auf dem Blatt
des Kindes die erste, große Antwort. Steht es nicht da, bleibt es der kleine
Knopf, und darunter steht: „Für heute ist nicht eingetragen, dass … allein
gehen darf." Diesen Satz gibt es nur bei Trägern, die überhaupt Heimwege
führen — bei den anderen stünde er an jedem Kind und sagte nichts.

**Was die Gruppe sieht.** Nur den Eintrag von HEUTE. Die Woche gehört in die
Akte, und die Akte ist nicht die Liste (§5.1). Über der Liste steht „Wer geht
wann": nach Uhrzeit, zuerst fünf Zeilen, der Rest hinter „Alle … zeigen".
Unter den fünf stehen ALLE, die jetzt fällig sind — auch wenn es mehr sind,
und auch wenn fünf frühere Kinder heute noch gar nicht gekommen sind: Ein
fälliges Kind hinter „alle zeigen" wäre genau das eine, das vergessen wird.
Wer schon gegangen ist, bleibt unter „alle" stehen, als „gegangen" — die
Liste soll zeigen, dass niemand vergessen wurde, nicht nur, wer noch
aussteht. Ein abgemeldetes Kind steht nicht darin. Am Kind selbst steht der
Heimweg, solange es erwartet wird oder da ist.

**„Jetzt" beginnt MIT der Uhrzeit**, nicht fünf Minuten davor: Eine Liste,
die vorher schon ruft, wird nach einer Woche überlesen. Fällig ist nur ein
Kind, das da ist.

**Die Uhr läuft, ohne dass die Liste abgerufen wird.** Jeder Abruf der Liste
steht im Zugriffsprotokoll (§5.1.2). Eine Liste, die alle zwanzig Sekunden
nachfragte, schriebe an einem Nachmittag Hunderte Zeilen — und der eine
Abruf, um den es einmal gehen wird, ginge darin unter. „Jetzt" wird deshalb
im Browser weitergerechnet: der Stand des SERVERS beim letzten Abruf, dazu die
Zeit, die seither vergangen ist. Die Uhr des Geräts braucht dafür weder zu
stimmen noch in der Zeitzone des Betriebs zu stehen. Über Mitternacht hinaus
wird nicht gezählt. Nach jedem Abruf — jede Buchung löst einen aus — gilt
wieder die Uhrzeit des Servers.

**Geburtstage.** Die Gruppe sieht, wer heute und in den nächsten sieben Tagen
Geburtstag hat, und wie alt das Kind WIRD — an der Zeile des Kindes, auf
seinem Blatt und in einer Zeile über der Liste. **Nie das Geburtsdatum:** Es
steht in keiner Antwort an die Gruppe, auch nicht versteckt. Die Leitung
sieht in ihrer Übersicht vierzehn Tage voraus — sie plant, die Gruppe feiert.
Wer am 29. Februar geboren ist, hat in einem Jahr ohne Schalttag am 1. März
Geburtstag, nicht am 28. Februar: So rechnet das Programm überall das Alter
(§12.1.3), und „wird 5" darf nie neben einem Kind stehen, das in den
Auswertungen desselben Tages noch 4 ist. Gesetzt, nicht erfragt — eine
Familie mag am 28. feiern.

**Wer was sieht.**

| | Heimweg | Geburtstage |
|---|---|---|
| Leitung, Träger | die ganze Woche, in der Akte — sie tragen ein | vierzehn Tage voraus, in der Übersicht ihrer Häuser |
| Fachkräfte der Gruppe | den Eintrag von heute, in der Liste | heute und sieben Tage voraus, für die Kinder der Liste — mit dem Alter, ohne Datum |
| Sorgeberechtigte | die Woche ihres Kindes — ändern können sie sie mit einer Erklärung, die die Einrichtung übernimmt (§12.1.12; bis §361 nur lesend) | — |

In der Auskunft nach Art. 15 steht der Heimweg als eigener Abschnitt („Der
feste Heimweg"), in Worten.

**Wann er gelöscht wird.** Mit dem Ende der Betreuung: Der tägliche Lauf
löscht die Einträge am Tag nach dem letzten Betreuungstag — danach schickt
die Gruppe niemanden mehr los —, und ab da nimmt die Schnittstelle für dieses
Kind keinen Heimweg mehr an. Außerdem mit dem Kind (ein irrtümlich
angelegtes, das restlos entfernt wird) und mit dem Träger. Eine
Aufbewahrungspflicht für die Eintragung selbst habe ich nicht gefunden; die
unterschriebene Erklärung liegt beim Träger und folgt dessen Fristen.

**Was nicht dazugehört.**

- **WIE ein Kind gegangen ist, wird nicht festgehalten.** Die Buchung
  „gegangen, ohne abholende Person" unterscheidet nicht zwischen „allein, wie
  vereinbart" und „ohne Angabe". Dafür bräuchte der Aufenthalt ein eigenes
  Feld — offen (§12.2).
- **Kein Hinweis, wenn die Uhrzeit außerhalb der Betreuungszeit liegt.**
  Bewusst: Eine Warnung, die bei jedem Hortkind mit AG anschlägt, wird
  weggeklickt. Gesagt wird nur, wenn ein Eintrag an einem Tag steht, für den
  gar keine Betreuung vereinbart ist.
- **Keine Erinnerung** (Ton, Mitteilung aufs Telefon), wenn ein Heimweg fällig
  wird. Die Zeile leuchtet, wenn jemand auf die Liste sieht.
- Wer an einem Termin teilnimmt (die AG am Dienstag), ist seit §353 gebaut:
  §12.1.10. Die Nachricht an die Eltern seit §354: §12.1.11.

### 12.1.10 Wer an einem Termin teilnimmt — die AG, ihre Liste, und wer sie sieht

Gebaut in §353, als fünfter Teil von Stufe 7.

**Was es ist.** Ein Termin betrifft entweder alle, für die er gilt (das ganze
Haus oder die angekreuzten Gruppen) — so war es bisher —, oder nur
ausgewählte Kinder: die Schach-AG am Dienstag, der Ausflug der
Vorschulkinder. Dann führt er eine Teilnehmerliste. Das steht am Termin
AUSDRÜCKLICH („Wer teilnimmt: alle / nur ausgewählte Kinder") und folgt nicht
daraus, ob eine Liste Zeilen hat: Eine AG, deren Liste gerade leer ist,
betrifft niemanden — nicht plötzlich wieder alle.

**Gruppen und Liste sagen Verschiedenes.** Die Gruppen sagen, für wen der
Termin GEDACHT ist; die Liste sagt, wer TEILNIMMT. Auf die Liste kann jedes
Kind des Hauses — auch eines aus einer Gruppe, die am Termin nicht angekreuzt
ist (die AG der Bären, zu der ein Igel dazukommt). Für Eltern zählt bei einem
Termin mit Liste nur die Liste.

**Die Liste gilt für die ganze Serie.** Eine Zeile je Kind und Termin, nicht
je Tag: Wer in der Schach-AG ist, ist es jeden Dienstag. Fehlt ein Kind an
einem Tag, ist das eine Abmeldung (sie steht in der Tagesliste), keine
Änderung der Liste.

**Wer sie führt, wer sie sieht.**

- **Leitung und Träger** kreuzen an — in einem eigenen Dialog, nicht in der
  Maske des Termins: Die Liste ist eine Angabe über Kinder und hat ihre
  eigene Tür. Das Öffnen steht im Zugriffsprotokoll. Nach dem Anlegen einer
  AG geht der Dialog von selbst auf; sonst stünde sie da, und niemand nähme
  teil.
- **Das Team** liest in der Liste der Termine die ZAHL („3 Kinder nehmen
  teil"), keinen Namen. Die Namen stehen dort, wo die Gruppe sie braucht: in
  der Tagesliste, am Tag selbst, für die eigenen Kinder — „wer geht heute
  wohin" über der Liste, an der Zeile des Kindes und auf seinem Blatt. Wer
  abgemeldet oder schon gegangen ist, steht nicht bei den Namen; die Zahl
  steht dabei. Fällt der Tag aus, steht nichts da.
- **Eltern** sehen den Termin nur, wenn ihr Kind daraufsteht — mit „Mia nimmt
  teil". Keine Zahl, kein anderes Kind.

**Wer daraufgesetzt werden kann.** Ein Kind des Hauses, das an wenigstens
einem Tag betreut wird, an dem der Termin noch stattfindet. Geprüft wird, wer
NEU dazukommt. Wer daraufsteht und es inzwischen nicht mehr könnte (das Haus
gewechselt), bleibt in der Liste sichtbar, mit einem Satz dazu — verschwände
die Zeile einfach, bliebe das Kind für immer auf einer Liste, die niemand
mehr sieht.

**Gespeichert wird die ganze Liste** auf einmal, unter der Sperre des Trägers
(dieselbe wie bei den Abstimmungen und beim täglichen Aufräumen): Zwei, die
gleichzeitig speichern, ergeben EINE der beiden Listen, keine Mischung. Im
Protokoll steht, wie viele dazukamen und heruntergenommen wurden — keine
Namen.

**Zurück auf „alle" löscht die Liste.** Die Maske warnt davor, bevor
gespeichert wird; der Server fragt kein zweites Mal nach (derselbe Maßstab
wie beim Löschen eines Termins). Wird der Termin gelöscht, geht seine Liste
mit — der Dialog sagt es vorher.

**Die Frist.** Gelöscht wird eine Zeile mit dem Ende der Betreuung des Kindes
(täglicher Lauf), mit dem Termin (gelöscht, oder 365 Tage nach seinem letzten
Tag — die Liste VOR dem Termin), mit einem irrtümlich angelegten Kind und mit
dem Träger. In der Auskunft je Kind steht ein Abschnitt „Teilnahme an
Terminen": der Termin, sein erster und letzter Tag, die Wiederholung, und
wann das Kind eingetragen wurde. Rechtsgrundlage ist der Betreuungsvertrag
(Art. 6 Abs. 1 lit. b DSGVO): Die AG ist Teil der Betreuung.

**Was nicht dazugehört.**

- **Keine Anwesenheit IN der AG.** Ob das Kind in der Turnhalle ankam, hält
  niemand fest.
- **Keine Warteliste, keine Höchstzahl, keine Anmeldung durch die Eltern.**
  Wer wissen will, wer in die AG möchte, fragt mit einer Abstimmung
  (§12.1.8) und kreuzt danach an — von Hand.
- **Keine Liste je Tag einer Serie.**
- **Die ganze Liste sieht nur die Leitung** — auch die Fachkraft nicht, die
  die AG leitet. Dafür müsste am Termin stehen, wer ihn leitet (offen,
  `DEINE-LISTE.md`).
- **Die Akte des Kindes zeigt die Listen nicht** (die Auskunft schon).
- Die Nachricht an die Eltern, wenn ihr Kind auf eine Liste gesetzt wird,
  kam mit §354: §12.1.11.

### 12.1.11 Die Nachricht an die Eltern — wann, an wen, und was darin steht

*Gebaut mit §354. Der letzte Teil von Stufe 7.*

**Was es ist.** Legt die Leitung einen Termin oder eine Abstimmung an oder
setzt sie Kinder auf die Liste eines Termins, kann sie den Eltern dazu eine
E-Mail schicken lassen. In jeder der drei Masken steht dafür ein Haken:
„Eltern eine E-Mail schicken".

**Nur auf ausdrücklichen Wunsch — der Haken ist von Haus aus AUS.** Eine
E-Mail lässt sich nicht zurückholen. Wer im August die dreißig Termine des
Jahres einträgt, schickte sonst jeder Familie dreißig Nachrichten, und die
einunddreißigste — die, auf die es ankommt — läse niemand mehr. Deshalb
entscheidet der Mensch, der gerade speichert, und zwar jedes Mal neu: Die
nächste Maske beginnt wieder ohne Haken. Die Schnittstelle verschickt nur bei
`benachrichtigen: true`; fehlt die Angabe, geht nichts hinaus.

**Den Haken gibt es nur, wo er etwas bewirken kann.** Nicht beim Ändern (das
ist kein neuer Termin), nicht bei einem Termin, den die Eltern nicht sehen,
und nicht beim Anlegen eines Termins mit Teilnehmerliste: Auf der Liste steht
dann noch niemand — dort steht stattdessen, dass es die E-Mail in der
Teilnehmerliste gibt. Wer es an der Maske vorbei trotzdem verlangt, bekommt
eine Ablehnung, **bevor** etwas gespeichert ist; stillschweigend niemandem zu
schreiben hieße, dass die Leitung „angelegt" liest und glaubt, die Eltern
wüssten es.

**Wer die Nachricht bekommt.** Genau die Konten, die die Sache nach dem
Anmelden sehen: bestätigte Sorgeberechtigte mit Zugang, deren Kind es
betrifft. Wen ein Termin betrifft, rechnet dieselbe Regel mit denselben
Zeilen wie die Seite der Eltern (das Fenster von 120 Tagen, die Gruppe am
Tag des Termins, die Tage, die ausfallen, die Liste) — eine eigene Rechnung
schriebe über kurz oder lang jemandem von einem Termin, den er dann nicht
findet. Je Konto geht EINE Nachricht hinaus, auch wenn zwei seiner Kinder
betroffen sind. Bei der Teilnehmerliste bekommen sie nur die Eltern der
Kinder, die NEU daraufstehen; wer heruntergenommen wird, bekommt nichts —
dass ein Kind nicht mehr zur AG geht, sagt die Einrichtung besser selbst.

**Was darin steht — der Aushang oder das Kind, nie beides.**

| Anlass | In der Nachricht | Nicht darin |
|---|---|---|
| Neuer Termin | Einrichtung, Titel, Tag, Uhrzeit, Ort | ein Kind, die Beschreibung |
| Neue Abstimmung | Einrichtung, Titel, der letzte Tag zum Antworten | ein Kind, die Fragen |
| Kind auf einer Liste | Einrichtung, Vorname des eigenen Kindes, der nächste Tag | Titel und Ort des Termins |

Titel, Tag und Ort eines Termins liest jede Familie, die es betrifft — das
ist ein Aushang, und er darf in einem Postfach stehen. Steht dagegen ein Kind
in der Nachricht, steht der Termin nicht darin: Eine AG kann
„Sprachförderung" heißen, und Titel und Kind zusammen sagten einem fremden
Postfach, welches Kind gefördert wird. Die drei Funktionen, die den Text
bauen, sind so geschnitten, dass sie das jeweils andere gar nicht
entgegennehmen (`elterntexte.ts`, Regel 4). Die Beschreibung eines Termins
und die Fragen einer Abstimmung stehen in keiner Nachricht; sie stehen hinter
der Anmeldung.

**Was die Leitung danach liest.** Im selben Satz wie „Termin angelegt": wie
viele Konten eine E-Mail bekommen — oder dass niemand eine bekommt, und
warum (unter den Eltern, die es betrifft, hat noch niemand einen Zugang; die
Eltern sehen den Termin zurzeit nicht; es kam kein Kind neu auf die Liste).
Ein Haken, nach dem niemand etwas bekommt, darf nicht aussehen wie einer,
nach dem alle etwas bekommen haben. Nimmt der Versanddienst nicht alle an
oder scheitert der Versand, steht auch das da, als Fehler — gespeichert ist
dann trotzdem. Die Meldung steht zwölf Sekunden statt der üblichen vier.

**Der Versand.** Alle Nachrichten eines Anlasses gehen in einem Aufruf an den
Versanddienst (bis zu hundert je Aufruf), nicht einzeln: Der Dienst lässt nur
wenige Aufrufe je Sekunde zu, und sechzig einzelne nebeneinander bekämen zum
größten Teil „zu viele Anfragen" zur Antwort — die halbe Kita wüsste von
nichts, und im Programm stünde „verschickt". Gezählt wird, was der Dienst
**angenommen** hat; ob eine E-Mail ankommt, erfährt das Programm nicht.

**Was gespeichert wird.** Nichts über die Empfänger. Im Änderungsprotokoll
steht je Versand ein Eintrag (Art `notify`) am Termin, an der Abstimmung oder
an der Liste: wer ihn ausgelöst hat und an wie viele Konten es ging — nie an
welche. Stünden dort die Konten, überlebte im Protokoll, welches Kind auf
einer Liste stand, nachdem die Liste längst gelöscht ist.

**Bewusst NICHT gebaut**

- **Keine Nachricht bei einer Änderung oder Absage.** Wird ein Termin
  verlegt oder fällt ein Tag aus, schreibt das Programm niemandem — das ist
  die Nachricht, die Eltern am ehesten brauchen, und sie steht als Frage in
  `DEINE-LISTE.md`.
- **Nichts aufs Telefon.** Mitteilungen aufs Telefon gibt es bisher nur für
  Beschäftigte; die Anmeldung eines Geräts hängt an der Person im Dienstplan.
  Für Eltern ist der Teil auf dem Server gebaut (§375, §12.1.14); an diese
  Nachricht angeschlossen ist er noch nicht.
- **Kein Abbestellen.** Es ist die Einrichtung, die ihren Eltern schreibt,
  und sie tut es nur auf einen Haken hin. Eine Einstellung je Konto („keine
  E-Mails zu Terminen") gibt es nicht.
- **Keine gesammelte Nachricht** („drei neue Termine") einmal am Tag. Sie
  käme bis zu einen Tag zu spät und bräuchte einen Vermerk je Termin, wem
  schon geschrieben wurde.
- **Kein zweiter Versand.** Wer den Haken beim Anlegen nicht gesetzt hat,
  kann die Nachricht nicht nachholen.

### 12.1.12 Eltern erklären den Heimweg selbst — die Unterschrift, die Übernahme, und die eine Ausnahme

*Gebaut mit §356 (der Serverteil), §357 (die Akte überschreibt nichts, was
sie nicht gesehen hat), §360 (die Seite der Leitung) und §361 (die Seite der
Eltern). Der erste Teil von Stufe 8.*

**Was es ist.** Bisher trägt die Leitung den festen Heimweg in die Akte ein —
nach einem Zettel der Eltern. Jetzt können Sorgeberechtigte die Woche selbst
erklären (an welchem Tag das Kind um wie viel Uhr allein geht oder abgeholt
wird), und die Einrichtung übernimmt die Erklärung oder lehnt sie ab.

**Zwei Tabellen, eine Wahrheit.** Was gilt, steht weiter in `KindHeimweg`:
Daraus liest die Gruppe, und keine Stelle, die liest, hat sich geändert. Was
erklärt wurde, steht in `KindErklaerung` — der Beleg. Eine Erklärung ist nie
selbst der Heimweg; sie wird es erst, wenn jemand in der Einrichtung sie
übernimmt. Ihre Stände: eingereicht, übernommen, abgelehnt, zurückgezogen,
ersetzt.

**Womit unterschrieben wird.** Mit dem eigenen Namen, getippt, und dem
Kennwort, noch einmal. Der Name muss der sein, unter dem die Einrichtung
dieses Konto beim Kind führt (Groß, Klein und Lücken zählen nicht) — die Mutter
kann nicht mit dem Namen des Vaters unterschreiben. Den Satz, unter dem der
Name steht, schreibt der SERVER aus der erklärten Woche, nicht die Seite:
Sonst ließe sich unter einem harmlosen Satz etwas anderes einreichen.
Gespeichert werden der getippte Name, der Satz und die Woche (alle drei
verschlüsselt), das Konto, der Zeitpunkt und die Art der Unterschrift
(`name_kennwort` — damit später eine andere Art dazukommen kann). Das ist
KEINE gezeichnete Unterschrift und keine qualifizierte elektronische Signatur.
Ob es einem Träger genügt, wo Land, Satzung oder Versicherung Schriftform
verlangen, ist nicht geprüft (§12.2, Punkt 6).

**Die Regeln stehen vor dem Kennwort.** Erst wird gefragt, ob das Kind zum
Konto gehört, ob die Woche gültig ist und ob der Name stimmt — dann das
Kennwort. Ein Tippfehler in der Uhrzeit kostet so keinen der zehn Versuche,
nach denen ein Konto für eine Viertelstunde gesperrt ist. Das Kennwort prüft
dieselbe Stelle wie beim Eintragen einer Abholperson (§308): eine Stelle,
eine Zählung.

**Einreichen ist nicht Eintragen — mit EINER Ausnahme.** Eine Erklärung ändert
die Akte nicht. Die Ausnahme geht nur in die sichere Richtung: Steht in der
Akte an einem Tag „geht allein" und erklären die Eltern diesen Tag nicht mehr
als „allein", ist die Zeile mit dem Einreichen weg, und die Gruppe im Dienst
bekommt einen Hinweis aufs Telefon (ist niemand im Dienst, bekommt ihn
niemand — die Liste zeigt das Kind am nächsten Morgen ohne den Vermerk). Der
Grund: Ein Kind, das nicht mehr allein gehen soll, darf nicht deshalb noch
losgeschickt werden, weil die Leitung im Urlaub ist. Alles andere wartet —
eine andere Uhrzeit für „allein", ein „wird abgeholt", das wegfällt, ein
neues „allein". Das steht in dem Satz, den die Eltern unterschreiben.

**Was „sofort" heißt — und was nicht.** Sofort heißt: auf dem Server, und auf
jeder Liste, die von da an geladen wird. Eine Liste, die schon offen auf
einem Bildschirm steht, erfährt es seit §359 von selbst, spätestens eine
halbe Minute später: Sie fragt alle dreißig Sekunden nach ihrem STAND — einem
Siegel über alles, was sie zeigt — und lädt nur dann neu, wenn er ein anderer
ist (§12.1.17, „Die offene Liste fragt nach ihrem Stand"). Die Abfrage nennt
kein Kind und steht nicht im Zugriffsprotokoll; das Neuladen danach steht
darin wie jedes Öffnen. Vorher lud eine offene Liste nie von selbst nach —
jedes Laden steht im Protokoll, und ein Takt füllte es mit Einträgen, die
nichts sagen. Der Hinweis aufs Telefon bleibt: Er erreicht auch, wer die
Liste gerade nicht offen hat, und die Liste fragt nur im Vordergrund.

**Zurückziehen bringt nichts zurück.** Wer eingereicht hat, kann die offene
Erklärung zurückziehen — ohne Kennwort, denn es nimmt nur etwas Eigenes
zurück, das noch nicht gilt. Ein „allein", das mit dem Einreichen entfallen
ist, kommt damit NICHT wieder: Dass ein Kind allein gehen darf, entsteht nur
durch Erklären und Übernehmen, nie durch ein Zurück.

**Wer entscheidet.** Leitung und Träger des Hauses, nicht die Fachkraft.
Übernehmen heißt: Genau die erklärte Woche wird der Heimweg — über dieselbe
Stelle, die auch die Akte schreibt (`heimwegSchreiben`; es gibt nur diese
eine), eingetragen unter dem Konto, das übernimmt. Ablehnen verlangt einen
Satz an die Eltern. Übernommen wird nur, wenn das erklärende Konto in diesem
Augenblick noch als bestätigt sorgeberechtigt in der Akte steht; sonst bleibt
das Ablehnen. Nach dem Ende der Betreuung wird nichts mehr übernommen.

**Eine offene je Kind.** Reicht jemand eine neue ein, ist die offene ersetzt —
auch wenn sie vom anderen Elternteil stammt. Die Einrichtung hat so nie zwei
offene Erklärungen vor sich, die sich widersprechen; dass es zwei gab, steht
im Verlauf.

**Nicht beliebig viele.** Fünf Erklärungen je Kind in 24 Stunden. Die Grenze
gilt NICHT, wenn mit dem Einreichen ein „allein" entfällt: Eine Bremse darf
die sichere Richtung nicht sperren — ein Elternteil könnte sonst die fünf
verbrauchen, damit der andere nichts mehr zurücknehmen kann.

**Wer was erfährt.** Beim Einreichen die anderen Sorgeberechtigten des Kindes
und die Leitung des Hauses, per E-Mail; die Gruppe im Dienst nur, wenn etwas
sofort entfallen ist. Nach der Entscheidung alle Sorgeberechtigten. In keiner
Nachricht steht ein Wochentag, eine Uhrzeit oder der Grund einer Ablehnung
(eine E-Mail liegt in einem fremden Postfach) — nur, dass es etwas zu lesen
gibt, und ob schon etwas gilt. War mit dem Einreichen ein „allein" entfallen,
sagt auch die Ablehnung nicht „es gilt weiter, was bisher galt". Wer
zurückzieht, benachrichtigt niemanden.

**Wer was sieht.** Eltern die Erklärungen zu ihren Kindern, mit dem Vermerk
„von mir" — nie die Kennung eines Kontos. Die Leitung eine Liste der offenen
über ihre Häuser, ohne Inhalt (im Zugriffsprotokoll als „Übersicht"); den
Inhalt nur mit dem Kind (im Zugriffsprotokoll als geöffnete Akte). Im
Protokoll der Änderungen steht, dass erklärt, übernommen oder abgelehnt wurde
und welche Tage sich geändert haben — nie die Woche, nie der Name, nie der
Satz.

**Wie lange es bleibt.** Gesetzt, nicht aus einem Gesetz hergeleitet (§12.2,
Punkt 7). Übernommene Erklärungen bleiben, solange die Stammdaten des Kindes
bleiben — also solange es eine namentliche Anwesenheit gibt, zu der jemand
fragen könnte, ob das Kind an dem Tag allein gehen durfte. Nie Übernommenes
(abgelehnt, zurückgezogen, ersetzt) geht nach der Protokollfrist des Trägers
(90 Tage, wenn nichts anderes eingestellt ist), gerechnet ab dem Tag, an dem
es erledigt war. Offenes geht mit dem Ende der Betreuung. In der Auskunft zu
einem Kind steht jede Erklärung in Worten.

**Die Akte überschreibt nichts, was sie nicht gesehen hat (§357).** Der
Abschnitt „Fester Heimweg" in der Akte speichert die GANZE Woche. Seit ein
„geht allein" mit der Erklärung der Eltern sofort entfällt, kann sich die Akte
ändern, während sie bei der Leitung offen ist — und ein Speichern von der
alten Abschrift aus hätte den zurückgenommenen Tag stillschweigend wieder
eingetragen. Aufgefallen ist das beim Planen der Seiten, nicht in einer
Prüfung.

Deshalb gehört zu jedem Stand des Heimwegs ein Abdruck, die **Fassung**:
sechzehn Zeichen, gerechnet aus Wochentag, Uhrzeit, Art und Hinweis jeder
Zeile (`heimwegfassung.ts`). Die Akte gibt sie beim Lesen mit; wer speichert,
schickt sie zurück; der Server vergleicht unter der Sperre des Trägers und
schreibt nichts, wenn inzwischen etwas anderes dasteht (409). Die Angabe ist
Pflicht — eine Sicherung, die ein Aufrufer weglassen kann, ist keine.

In der Akte steht dann, was jetzt gilt; „Speichern" ist gesperrt, und „Neu
einlesen" holt den Stand. Was die Leitung getippt hatte, bleibt bis dahin
stehen und muss danach noch einmal eingetragen werden. Der Hinweis erscheint
auch, wenn die Akte aus einem anderen Grund nachlädt (etwa nach dem Speichern
der Stammdaten) — also bevor jemand den Heimweg speichert. Der Abschnitt
schickt die Fassung, mit der seine Zeilen GEFÜLLT wurden, nicht die jüngste,
die die Akte nachgeladen hat: Die gehört zu Zeilen, die dort gar nicht stehen.

Was das NICHT ist: kein Zusammenführen (wer zuerst speichert, gewinnt; der
andere liest neu) — und kein Schutz für die anderen Abschnitte der Akte.
Stammdaten, Betreuungszeiten und Gruppe speichern weiter, was auf dem
Bildschirm steht; dort ändert nur die Einrichtung selbst, zwei ihrer Geräte
können einander aber überschreiben (§12.2, Punkt 9).

Zur Übernahme einer Erklärung stand hier bis §360: „Sie braucht die Fassung
nicht: Sie setzt die Woche, die die Eltern erklärt haben, was auch immer
vorher dastand." Das war zu kurz gedacht — es stimmt für die Tabelle und
nicht für die Entscheidung. Siehe den nächsten Absatz.

**Die Seite der Leitung (§360).** Dass etwas wartet, steht in der Übersicht
„Heute": ein Block mit den Kindern, für die eine Erklärung vorliegt — der
Name des Kindes, sonst nichts; wo die Eltern ein „geht allein" zurückgenommen
haben, steht „schon entfallen" dabei. Der Block kommt mit dem, was die
Übersicht ohnehin lädt, und nur für die Häuser, die sie gerade zeigt. Ein
Kind, dessen Betreuung beendet ist, steht dort nicht: Es gäbe nichts zu
entscheiden (der letzte Tag der Betreuung zählt noch). Ein Tipp öffnet die
Akte.

In der Akte steht unter „Fester Heimweg" der Abschnitt „Erklärungen der
Eltern". Die wartende Erklärung zeigt: wer unterschrieben hat (der Name, wie
er getippt wurde, und der, unter dem die Einrichtung den Zugang führt), wann,
den Satz im Wortlaut — und Tag für Tag, **was sich mit der Übernahme in der
Akte ändert**: neu, anders, entfällt, bleibt. Wo das Kind damit NEU allein
gehen dürfte, ist die Zeile hervorgehoben, und vor dem Übernehmen fragt die
Seite nach. Zwei Hinweise stehen nur, wenn sie zutreffen: was mit der
Erklärung schon geschehen ist (ein „geht allein" ist entfallen und bleibt es,
auch bei einer Ablehnung), und dass ein ANDERER Zugang davor etwas anderes
erklärt hat, über das niemand entschieden hat — dann soll die Leitung im
Zweifel mit beiden sprechen. Wer sich selbst berichtigt, löst diesen Hinweis
nicht aus. Ablehnen geht nur mit einem Satz an die Eltern.

**Übernommen wird von dem Stand der Akte aus, neben dem die Erklärung
stand.** Der Vergleich ist das, worauf die Leitung ihre Entscheidung stützt.
Trägt ein zweites Gerät inzwischen einen Tag in die Akte ein, entfiele er mit
der Übernahme — ohne je unter „entfällt" gestanden zu haben. Deshalb schickt
die Seite mit dem Übernehmen die Fassung (§357) der Akte mit, gegen die sie
verglichen hat; der Server vergleicht unter der Sperre und übernimmt nichts,
wenn dort inzwischen etwas anderes steht (409). Die Angabe ist Pflicht (400).
Die Akte lädt dann nach, der Vergleich steht neu da, und die Meldung, warum,
bleibt stehen. Zuerst wird gefragt, ob die Erklärung überhaupt noch wartet:
Über eine entschiedene heißt es „wartet nicht mehr", nicht „bitte noch einmal
ansehen". Ablehnen braucht keine Fassung — es schreibt nichts in die Akte.

Nach der eigenen Übernahme liest der Abschnitt „Fester Heimweg" von selbst
neu ein — aber nur, wenn dort nichts getippt ist; sonst bleibt es bei dem
Hinweis aus §357, und nichts Getipptes verschwindet. Der Kasten mit dem Satz
zum Ablehnen gehört zu EINER Erklärung: Ersetzen die Eltern sie, während die
Leitung tippt, wird abgewiesen, und unter der neuen Erklärung steht ein leeres
Feld — der alte Satz geht nicht mit einem Klick an etwas, das die Leitung
noch nicht gelesen hat; die Meldung darüber sagt dazu, dass darunter die
Erklärung steht, die JETZT wartet. Darunter stehen die früheren Erklärungen, solange sie
aufbewahrt werden: übernommen, abgelehnt (mit dem Satz), zurückgezogen,
ersetzt.

Was die Seite NICHT zeigt: das Konto (an seiner Stelle steht je Zugang eine
laufende Nummer, gezählt von der ältesten Erklärung an) — und nicht, ob die
Akte heute von der zuletzt übernommenen Erklärung abweicht. Das zweite wäre
möglich, ist aber eine andere Frage („wurde die Akte danach von Hand
geändert?") und nicht gebaut. Die Fachkraft sieht von alledem nichts. Im
Zugriffsprotokoll ist der Blick in die Übersicht eine „Übersicht" und das
Öffnen der Akte EIN Eintrag; die Erklärungen darin zählen nicht noch einmal.

**Die Seite der Eltern (§361).** In „Meine Kinder" steht in JEDER Karte der
Abschnitt „Fester Heimweg" — auch bei einem Kind ohne Eintrag (davor stand er
nur da, wenn etwas eingetragen war, mit dem Satz, ändern könne es nur die
Einrichtung). Er zeigt, was in der Einrichtung gilt, oder dass nichts fest
eingetragen ist und das Kind an die übergeben wird, die abholen dürfen. Wartet
eine Erklärung, steht sie in einem eigenen Kasten: wer sie eingereicht hat,
die erklärte Woche, was schon jetzt gilt, auf Wunsch der unterschriebene Satz.
Sonst steht die zuletzt entschiedene da — die Ablehnung mit dem Satz der
Einrichtung — und darunter die früheren. Die Reihenfolge der Schritte war
Absicht: erst die Seite der Leitung, dann die der Eltern. Nichts sollte
eingereicht werden können, was niemand bearbeiten kann.

Erklärt wird in zwei Schritten. Im ersten steht die Woche: Montag bis Freitag
(dazu jeder Tag, der schon eingetragen ist), je Tag ein Haken, die Uhrzeit,
„wird abgeholt" oder „geht allein", ein Hinweis für die Gruppe. Ein neu
angehakter Tag heißt zuerst „wird abgeholt" — der Haken allein erklärt kein
„geht allein". Im zweiten steht der Satz, unter dem der Name stehen wird,
BEVOR er getippt ist; dazu, was sich gegenüber dem ändert, was jetzt gilt, und
was davon sofort gilt. Wer die Woche danach noch ändert, tippt Namen und
Kennwort neu: Sie standen unter einem anderen Satz. Der Satz und die Prüfung
der Woche kommen aus denselben Funktionen wie beim Server; die Seite schreibt
keinen eigenen.

Wovon das Formular ausgeht: von der EIGENEN Erklärung, die noch wartet (sie
wird mit dem Einreichen ersetzt, und das steht da) — sonst von dem, was gilt.
Nie von der Erklärung des anderen Zugangs: Wer unterschreibt, soll nicht mit
zwei Tipps bestätigen, was jemand anderes vorgeschlagen hat.

Was die Seite nach dem Einreichen sagt, kommt aus der ANTWORT des Servers,
nicht aus dem, was das Formular vorher angekündigt hat: Hat die Einrichtung
inzwischen etwas eingetragen, nennt die Bestätigung, was wirklich entfallen
ist. Und „NICHT eingereicht" steht nur da, wo es feststeht (kein Netz, bevor
etwas hinausging). Kommt keine Antwort, sagt die Seite, dass es nicht
feststeht, und woran man es sieht: Nach dem Neuladen wartet die Erklärung in
der Karte — oder nicht.

Zurückziehen kann, wer eingereicht hat, ohne Kennwort. Was mit dem Einreichen
schon entfallen ist, kommt damit nicht zurück; das steht am Knopf (nur dort,
wo etwas entfallen ist) und in der Meldung danach.

Was getippt ist, bleibt: Die Seite lädt neu, wenn die App wieder nach vorn
kommt. Das offene Formular füllt sich dabei nicht neu, und ein misslungenes
Laden räumt es nicht ab; der Vergleich vor der Unterschrift rechnet aber mit
dem neuen Stand der Akte.

**Was nicht gebaut ist.**

- **Dieselbe Sicherung für die anderen Formulare der Elternseite** (abmelden,
  abholen lassen): Dort räumt ein misslungenes Nachladen das Getippte noch ab.
  Steht für die große Durchsicht in `STAND.md`.
- **Ein „gültig ab".** Eine Erklärung gilt, sobald sie übernommen ist.
- **Eine Erklärung für einen einzelnen Tag** („heute ausnahmsweise"). Das ist
  die Meldung der Eltern für den Tag, nicht der feste Heimweg.
- **Eine gezeichnete Unterschrift, ein Ausdruck der Erklärung.**
- **Ein Knopf „sofort alles zurücknehmen" ohne Kennwort.** Die Erklärung mit
  leerer Woche tut dasselbe, mit Unterschrift.
- **Einwilligungen** (Fotos, Ausflüge). Hier stand zuerst: „Sie kommen als
  eigene Art von Erklärung; die Tabelle ist dafür angelegt (`art`)." Gebaut
  sind sie anders — in eigenen Tabellen. Warum, steht in §12.1.13.

### 12.1.13 Einwilligungen — die Einrichtung fragt, die Eltern antworten

*Gebaut mit §366 (der Serverteil), §367 (die Seite der Leitung) und §368 (die
Seite der Eltern). Der zweite Teil von Stufe 8.*

**Was es ist.** Für manches braucht eine Einrichtung die Einwilligung der
Eltern: das Foto im Gruppenraum, die Sonnencreme, den Ausflug in den Wald.
Bisher lag das auf Papier, und wer wissen wollte, ob Mia fotografiert werden
darf, ging zum Ordner. Jetzt legt die Leitung THEMEN an („Fotos im
Gruppenraum", mit dem Text, worin eingewilligt wird), je Haus — und
Sorgeberechtigte antworten im Elternbereich, für jedes ihrer Kinder einzeln.

**Zwei Tabellen — und nicht die der Erklärungen.** In §12.1.12 stand,
Einwilligungen kämen „als eigene Art von Erklärung" in `KindErklaerung`.
Gebaut ist es anders, aus zwei Gründen. Eine Erklärung zum Heimweg WARTET, bis
die Einrichtung sie übernimmt; eine Einwilligung wartet auf niemanden — die
Stände (eingereicht, übernommen, abgelehnt, ersetzt) passen auf keine Antwort.
Und das Löschen der Erklärungen hängt an genau diesen Ständen: Eine
Einwilligung in derselben Tabelle fiele unter eine Frist, die niemand für sie
entschieden hat. Deshalb: `KitaEinwilligungsthema` (wozu die Einrichtung
fragt — eine Einstellung des Hauses, kein Datum eines Kindes) und
`KindEinwilligung` (was für EIN Kind geantwortet wurde — der Nachweis). Zeilen
werden nie geändert. Was gilt, wird bei jedem Lesen aus ihnen gerechnet; es
gibt keine zweite Stelle, an der „eingewilligt" gespeichert wäre und die mit
den Antworten auseinanderlaufen könnte.

**Das Ja ist eine Unterschrift, das Nein nicht.** Eingewilligt wird mit dem
getippten Namen und dem Kennwort, wie beim festen Heimweg; den Satz, unter dem
der Name steht, schreibt der Server — mit dem Titel und dem GANZEN Text des
Themas, damit der Nachweis lesbar bleibt, auch wenn es das Thema nicht mehr
gibt. Nicht einwilligen und widerrufen geht ohne beides und kostet nie einen
Versuch. Art. 7 Abs. 3 DSGVO verlangt, dass der Widerruf so einfach ist wie
die Einwilligung; hier ist er einfacher, und das ist die sichere Richtung.

**Wer einwilligt, sagt, welchen Text er gelesen hat.** Solange niemand
geantwortet hat, darf die Leitung Titel und Text noch ändern. Eine Mutter, die
das Thema schon offen hatte, unterschriebe sonst einen Text, den sie nie
gesehen hat. Deshalb trägt jedes Thema, wie Eltern es lesen, eine FASSUNG (ein
kurzer Fingerabdruck von Titel und Text), und das Ja schickt sie zurück: Steht
inzwischen etwas anderes da, gibt es kein Ja, sondern die Bitte, noch einmal
zu lesen — vor dem Namen und vor dem Kennwort, und unter der Sperre noch
einmal. „Die Gruppe sieht den Stand" geht nicht in die Fassung ein; das Nein
sieht sie nicht an. *Im ersten Entwurf fehlte das — gefunden beim Durchlesen
vor dem Einchecken, kein Test war rot.*

**Was gilt: je Mensch die neueste Antwort — und ein Nein genügt.** Je Kind und
Thema zählt von jedem Menschen, der HEUTE sorgeberechtigt ist, die neueste
Antwort. Eingewilligt ist, wenn mindestens eine:r Ja sagt und niemand Nein.
Sagt die Mutter Ja und der Vater danach Nein, gilt Nein — und es bleibt dabei,
auch wenn die Mutter ihr Ja wiederholt. Im Zweifel gibt es keine Einwilligung.
Wer nicht mehr sorgeberechtigt ist, zählt nicht mehr mit, weder mit dem Ja
noch mit dem Nein; seine Antworten bleiben als Nachweis liegen — und zählen
wieder, wenn die Einrichtung das Sorgerecht wieder einträgt. „Die neueste" ist
die, die der Server zuletzt verarbeitet hat: Der Zeitpunkt entsteht unter der
Sperre und liegt immer nach der letzten Antwort.

**Was das Programm nicht weiß.** Ob es weitere Sorgeberechtigte gibt, die
keinen Zugang haben, und ob für ein Thema BEIDE einwilligen müssen. Es zeigt
der Leitung, wer geantwortet hat, wer nicht, und wer gar keinen Zugang hat;
ob das genügt, entscheidet der Träger. Die Frage steht in `DEINE-LISTE.md`
und in der Fristenprüfung.

**Keine Übernahme, kein Eintrag von Hand.** Die Einrichtung FRAGT — antworten
können nur Eltern. Eine Einwilligung gilt, sobald sie erteilt ist, und endet
mit dem Widerruf. Niemand in der Einrichtung kann ein Ja eintragen: Es gibt
keine Schnittstelle dafür, und die der Eltern weist Leitung und Träger ab.
Ob jemand sorgeberechtigt ist, wird beim Antworten zweimal gelesen — am
Anfang der Anfrage und noch einmal unter der Sperre, unmittelbar vor dem
Schreiben.

**Der Text steht fest, sobald jemand geantwortet hat.** Unter einem geänderten
Text stünde sonst ein altes Ja. Wer etwas anderes fragen will, beendet das
Thema und legt ein neues an; die Eltern werden dann neu gefragt. Ein Thema
ohne Antworten lässt sich ändern und löschen (ein Tippfehler, ein Versehen).
Ändern zwei Leitungen dasselbe Thema im selben Augenblick, dreht keine der
anderen etwas zurück: Was nicht mitgeschickt ist, bleibt, wie es unter der
Sperre dasteht.

**Ein beendetes Thema.** Niemand antwortet mehr (auch kein Nein), und die
Einrichtung stützt sich auf keine Antwort mehr: Für jedes Kind heißt der
Stand „wird nicht mehr gefragt", Zahlen gibt es keine. Die Antworten bleiben —
sie belegen, was galt, solange gefragt wurde. Zurück geht es nicht; derselbe
Titel lässt sich neu anlegen, die alten Antworten gehen nicht mit.

**Grenzen.** Je Haus höchstens 30 offene Themen (jede Frage ist eine Bitte an
alle Eltern), kein zweites offenes mit demselben Titel. Titel bis 80, Text bis
2000 Zeichen. Steht im Titel oder Text der Nachname eines Kindes des Hauses,
fragt das Programm nach, wie bei Terminen — das Thema lesen alle Eltern. Je
Kind und Thema höchstens fünf Ja in 24 Stunden, gleich von wem; das Nein
scheitert an keiner Zählung. Dieselbe Antwort noch einmal schreibt nichts.

**Wer was sieht.** Die Leitung und der Träger (nicht die Fachkraft): die
Themen ihres Hauses mit Zahlen — wie viele Kinder eingewilligt haben, wie
viele nicht, für wie viele niemand geantwortet hat; und je Thema die Kinder
mit Namen, wer was geantwortet hat und wer noch nicht (dieser Abruf steht im
Zugriffsprotokoll, der mit den Zahlen nicht). Eltern: je eigenem Kind die
offenen Themen seines Hauses, was gilt, die eigene Antwort und die der anderen
Sorgeberechtigten — unter dem Namen, unter dem die Einrichtung sie führt,
ohne Konto. Die Gruppe: nur zu Themen, die die Leitung dafür freigibt, und
nur, ob für ein Kind eingewilligt ist — nicht, wer geantwortet hat oder wann
(§369, unten). Bis dahin ließ sich „die Gruppe sieht den Stand" zwar je Thema
speichern, aber eine Ansicht dafür gab es nicht (§367).

**Was im Protokoll steht.** DASS geantwortet wurde und zu welchem Thema —
nicht, was. Die Antwort liegt bei der Einwilligung selbst; Satz und Name
verschlüsselt.

**Wie lange es bleibt.** Gesetzt, nicht aus einem Gesetz hergeleitet: Eine
Antwort geht NUR mit den Stammdaten des Kindes, mit dem restlosen Entfernen
eines irrtümlich angelegten Kindes, und wenn der Träger geht — nie nach
Alter, nie mit dem Ende der Betreuung, nie weil das Thema beendet ist. Der
Grund: Art. 7 Abs. 1 DSGVO verlangt vom Träger den NACHWEIS der Einwilligung,
und gefragt wird danach womöglich erst später. In der Auskunft des Kindes
steht jede Antwort, auch die überholte, in Worten. Die Themen sind
Einstellungen der Einrichtung; sie gehen mit dem Träger. Ob die Frist so
stimmt, steht als Frage in `DEINE-LISTE.md` und in der Fristenprüfung
(„klären").

**Die Seite der Leitung (§367).** Ein eigener Reiter „Einwilligungen", hinter
den Abstimmungen. Die Liste nennt je Thema drei Zahlen (eingewilligt, nicht
eingewilligt, ohne Antwort) — sie zu laden steht nicht im Zugriffsprotokoll.
„Kinder ansehen" schon: Dort steht je Kind, was gilt, wer was geantwortet hat
(ein Nein nach einem Ja heißt „widerrufen"), wer noch nicht geantwortet hat,
wer keinen Zugang für Eltern hat und deshalb hier nicht antworten kann — und
wenn für ein Kind niemand als sorgeberechtigt eingetragen ist, steht genau
das da. Ein Filter blättert in dem, was geladen ist. Eine Antwort eintragen
kann die Leitung nicht; die Seite hat keinen Knopf dafür.

Die Maske zum Ändern schickt nur, was geändert wurde: Bessert eine zweite
Leitung inzwischen den Text, bleibt ihre Besserung, wenn hier nur der Titel
angefasst wird. „Bearbeiten" und „Löschen" gibt es nur, solange niemand
geantwortet hat; kommt die erste Antwort, während die Maske offen ist, hat
der Server das letzte Wort, und sein Satz steht in der Maske. Beenden fragt
vorher und geht nicht zurück.

**Die Seite der Eltern (§368).** Kein eigener Reiter: Die Fragen stehen in der
Karte des Kindes unter „Meine Kinder", unter dem festen Heimweg — geantwortet
wird je Kind, und in der Leiste unten ist bei einem schmalen Telefon kein
Platz für einen fünften Knopf. Worauf noch NIEMAND geantwortet hat, steht in
einem gelben Kasten offen da und oben auf der Seite noch einmal, mit einem
Verweis zum Kind. Alles andere ist zugeklappt („2 Themen mit Antwort —
ansehen oder ändern"): was gilt, die eigene Antwort, die der anderen. Hat die
Mutter geantwortet, steht das Thema also auch beim Vater nicht mehr als
offene Frage da — antworten kann er trotzdem.

Das Fenster zeigt erst den Text der Einrichtung und was gilt; nach
„Einwilligen" den Satz, unter den der Name kommt — BEVOR etwas getippt ist,
aus derselben Funktion wie beim Server. „Nicht einwilligen" und „Einwilligung
widerrufen" zeigen, was festgehalten wird, und brauchen weder Namen noch
Kennwort; einen zweiten Schritt haben sie trotzdem, denn ein Widerruf aus
Versehen lässt sich nur mit einer neuen Unterschrift zurücknehmen. Wer
eingewilligt hat, bekommt genau „widerrufen" angeboten; wer Nein gesagt hat,
genau „einwilligen". Hat jemand anderes Nein gesagt, steht VOR der
Unterschrift da, dass die eigene Einwilligung am Stand nichts ändert — und
die Meldung danach sagt es noch einmal. Was gilt, nimmt die Meldung aus der
Antwort des Servers; die Seite kann es vorher nicht wissen.

*Unterschrieben wird, was gelesen wurde.* Das Fenster hält beim Öffnen fest,
was dasteht — Titel, Text, Fassung —, und zeigt und schickt DAS, auch wenn die
Seite inzwischen neu geladen hat (sie tut es, sobald man in die App
zurückkehrt). Folgte das Fenster dem neuen Stand, tauschte es den Text unter
dem Satz aus, während jemand seinen Namen tippt, und schickte die neue
Fassung gleich mit — der Server vergliche zwei gleiche Fassungen und fände
nichts. Hat die Einrichtung das Thema geändert, sagt das Fenster es, sperrt
die Antwort und bietet den neuen Text an; Name und Kennwort sind dann leer.
Sagt es erst der Server beim Absenden, geschieht dasselbe, und die Seite lädt
von selbst neu. Ist das Thema inzwischen beendet, steht das da, und es bleibt
„Schließen".

Kein Netz: Meldet der Browser es selbst, steht da „NICHT gespeichert". Geht
die Anfrage hinaus und kommt keine Antwort, steht da, dass es NICHT feststeht
— und woran man es sieht. Lassen sich nur die Einwilligungen nicht laden,
steht das bei jedem Kind, nicht „nichts", als fragte die Einrichtung nach
nichts. Ist für den Zugang kein Name eingetragen, lässt sich nicht einwilligen
(das Nein geht), und es steht da, an wen man sich wendet.

**Die Gruppe sieht, ob eingewilligt ist (§369).** Die Leitung gibt ein Thema
für die Gruppe frei — mit einem Haken in der Maske oder mit „Für die Gruppe
freigeben" in der Zeile (das fragt vorher und sagt, was die Gruppe dann
sieht). Zurücknehmen geht jederzeit und ohne Rückfrage. Beides geht auch,
nachdem geantwortet wurde: An der Freigabe hängt kein Ja, sie steht nicht in
der Fassung, und niemand muss neu unterschreiben. An einem beendeten Thema
ändert sich nichts mehr.

Die Fachkraft hat in ihrer Tagesliste dann den Knopf „Einwilligungen".
Dahinter steht je freigegebenem Thema der Text (zugeklappt) und zwei Listen,
„eingewilligt" und „nicht eingewilligt" — mit den Kindern, die heute in ihrer
Gruppe sind. Mehr nicht: nicht, wer geantwortet hat, nicht wann, nicht, ob
widerrufen wurde. „Nicht eingewilligt" heißt auch „noch keine Antwort"; für
die Frage, ob das Kind aufs Foto darf, ist das dasselbe, und es steht so im
Fenster. Die Leitung hat denselben Knopf unter „Heute" in der aufgeklappten
Gruppe.

*Der Zugang ist der der Tagesliste — ohne den Notausgang.* Dienst, Dienstzeit,
eingestempelt. Der Notausgang ist für den Augenblick da, in dem ein Kind an
der Tür steht und die Liste zu ist; ob fotografiert werden darf, ist kein
Notfall. Über den Notausgang steht statt des Knopfes da, warum.

*Der Stand ist der von jetzt.* Die Tagesliste sagt nur, OB es etwas zu sehen
gibt. Den Stand lädt erst das Fenster: bei jedem Öffnen neu, beim Zurückkehren
in die App von selbst, und mit „neu laden". Während geladen wird und nach
jedem Fehler (kein Netz, inzwischen ausgestempelt) steht KEINE Liste da —
lieber keine als eine, in der ein widerrufenes Ja noch steht. Oben steht, von
wann der Stand ist. Der Knopf selbst kommt mit der Tagesliste: Nimmt die
Leitung die Freigabe zurück, steht er noch da, bis die Liste das nächste Mal
lädt — dahinter steht dann „kein Thema freigegeben".

*Jedes Öffnen steht im Zugriffsprotokoll* („Stand der Einwilligungen einer
Gruppe geöffnet"), mit der Gruppe, ohne ein einzelnes Kind. Die Tagesliste zu
laden steht dafür nicht drin, und ein Öffnen, bei dem kein Thema freigegeben
war, auch nicht: Dann stand kein Kind da.

*Die Eltern erfahren es.* Im Fenster zu einem freigegebenen Thema steht: „Die
Fachkräfte der Gruppe sehen, ob für Anna eingewilligt ist — nicht, wer
geantwortet hat." Der Satz kommt aus dem frischen Stand der Seite, nicht aus
dem, was beim Öffnen dastand — er gehört nicht zu dem, was unterschrieben
wird. Im Verzeichnis der Verarbeitungen stehen die Fachkräfte der Gruppe
jetzt als Empfänger, mit genau dieser Einschränkung.

**Die Einwilligungen in der Akte des Kindes (§371).** Die Seite der Leitung
geht vom Thema aus („Kinder ansehen"). Wer vor der Akte sitzt — im
Elterngespräch, bei einer Nachfrage —, fragt andersherum: Wozu ist für DIESES
Kind eingewilligt? Die Akte hat dafür einen Abschnitt, nur zum Lesen. Er kommt
mit der Akte, in derselben Anfrage; das Öffnen steht wie bisher einmal im
Zugriffsprotokoll.

*Was dasteht.* Je Thema des Hauses: der Stand; die Antworten, die zählen (je
sorgeberechtigtem Menschen seine neueste), mit Namen und Zeitpunkt; wer noch
nicht geantwortet hat — und wer es nicht kann, weil er keinen Zugang für
Eltern hat. Darunter, zugeklappt, was davor war: das Ja vor dem Widerruf, die
Antwort von jemandem, der nicht mehr als sorgeberechtigt eingetragen ist.
Welche Antwort zählt, sagt der Server zu jeder einzelnen; die Seite rechnet
nichts nach. Kein Konto und keine Kennung einer Antwort verlässt den Server.

*Wonach nicht mehr gefragt wird.* Ein beendetes Thema steht nur da, wenn es
für dieses Kind eine Antwort dazu gibt — zuletzt, mit „beendet am" und ohne
Stand; die Antworten stehen dann offen da, sie sind, was als Nachweis bleibt
(Art. 7 Abs. 1 DSGVO). Ist die Betreuung beendet, gilt das für jedes Thema;
der letzte Tag zählt noch.

*Kein Knopf.* Niemand in der Einrichtung trägt eine Antwort ein — auch hier
nicht. Der Abschnitt hat nichts zum Antippen außer dem Aufklappen.

*Von wann der Stand ist.* Die Akte lädt, wenn sie geöffnet wird und nachdem
in ihr etwas gespeichert wurde — nicht von selbst. Über den Themen steht
deshalb: „Stand vom … Uhr. Was Eltern danach antworten, steht hier, wenn die
Akte neu geöffnet wird." Die Uhr ist die des Geräts.

**Was nicht gebaut ist.**

- **Eine Mitteilung an die Eltern, wenn ein Thema NACHTRÄGLICH für die Gruppe
  freigegeben wird.** Wer schon geantwortet hat, liest es erst, wenn er das
  Thema wieder öffnet. Die Freigabe ändert nicht, wozu eingewilligt wurde —
  aber wer es sieht.
- **Eine Nachricht an die Eltern**, wenn ein Thema neu ist, und eine
  Erinnerung an die, die nicht geantwortet haben.
- **Die offene Akte lädt nicht von selbst neu** (§373). Widerruft jemand,
  während die Akte offen ist, steht dort bis zum nächsten Öffnen der alte
  Stand — mit seiner Uhrzeit darüber. Die Tagesliste der Gruppe lädt bei der
  Rückkehr in die App; die Akte hat fünf Abschnitte mit Eingabefeldern, die
  ein Nachladen überstehen müssten, und jedes Laden stünde im
  Zugriffsprotokoll — und damit in der Auskunft, in der die Eltern lesen,
  dass und wann die Daten ihres Kindes geöffnet wurden. Nicht entschieden.
- **„Beide müssen einwilligen"** als Einstellung je Thema.
- **Eine Einwilligung vom Papier nachtragen.** Bewusst nicht: Niemand in der
  Einrichtung trägt ein Ja ein.
- **Eine Einwilligung mit Ablaufdatum** oder für einen einzelnen Tag (der
  Ausflug am 14. Mai). Wer das braucht, beendet das Thema danach.
- **Ein beendetes Thema räumt niemand weg.** Ohne Antworten kann die Leitung
  es löschen; mit Antworten bleibt es, bis der Träger geht.

### 12.1.14 Mitteilungen aufs Telefon der Eltern — der Serverteil

Eltern bekommen ihre Nachrichten als E-Mail (§12.1.11). Eine Mitteilung aufs
Telefon ist ein HINWEIS daneben, nie ein Ersatz: Wer sie nicht einschaltet
oder wessen Telefon sie verschluckt, verliert nichts. Gebaut sind der Teil
auf dem Server (§375), der Anschluss der Ereignisse (§378, Abschnitt 12.1.15)
und die Seite, auf der Eltern einschalten (§379, Abschnitt 12.1.16).

**Was gespeichert wird.** Je Gerät eine Zeile (`KitaElterngeraet`): das Konto,
der Träger, die Adresse beim Mitteilungsdienst des Browsers und zwei
Schlüssel, mit denen nur dieses Gerät den Inhalt lesen kann. Keine
Bezeichnung des Geräts, kein Kind. Eine eigene Tabelle neben der der
Beschäftigten (`PushSubscription`), weil die an der Person im Dienstplan
hängt und Eltern dort nicht stehen.

**Wer darf.** Jedes Konto mit Elternrechten (`requireEltern`), für seine
eigenen Geräte: lesen, einschalten, ausschalten, eine Probe schicken. Das
Konto kommt immer aus der Anmeldung. Zurück kommt je Gerät eine Kennung (der
Anfang der SHA-256-Summe der Adresse) und seit wann — die Adresse selbst
verlässt den Server nicht wieder.

**Wohin der Server schickt.** Nur zu den Mitteilungsdiensten, die er kennt
(Google, Mozilla, Apple, Microsoft), nur verschlüsselt, ohne eigenen Port,
ohne Zugangsdaten in der Adresse. Geprüft wird beim Einschalten UND vor jedem
Versand. Ohne diese Liste könnte ein angemeldetes Konto den Server dazu
bringen, beliebige Adressen aufzurufen — auch interne. Die Liste stammt aus
meinem Wissen und ist NICHT an echten Browsern nachgeprüft; ein Browser mit
einem anderen Dienst bekommt einen Satz, der das sagt, und der Name des
Rechners steht im Protokoll des Servers.

**Höchstens fünf Geräte je Konto**, gezählt unter einer Sperre je Konto (zwölf
gleichzeitige Anfragen ergeben fünf Geräte). **Ein Gerät, ein Konto:** Meldet
sich am selben Gerät ein anderes Konto an und schaltet ein, wechselt die
Zeile — was für das erste Konto bestimmt ist, leuchtet nicht beim zweiten
auf.

**Was in einer Mitteilung steht.** Ein Titel, ein Satz, ein Ziel in der App.
Kein Name — sie liegt auf dem Sperrbildschirm. Die Probe („Mitteilungen sind
eingeschaltet") wartet beim Dienst höchstens zwei Minuten auf ein Gerät, das
gerade nicht erreichbar ist; die Hinweise zu den Anlässen stehen in 12.1.15.

**Wann eine Zeile geht.** Sofort beim Ausschalten; sobald der Dienst meldet,
dass es das Gerät nicht mehr gibt (404 oder 410 — bei jedem anderen Fehler
bleibt sie); sofort, wenn am Zugang kein Kind mehr hängt, auch bei einer
Mitarbeiterin, deren Konto bleibt; und mit allen Kinderdaten des Trägers. Der
tägliche Lauf räumt weg, was trotzdem liegen blieb. In der Auskunft zu einem
Kind steht je Gerät seiner Sorgeberechtigten, seit wann es eingeschaltet ist
— sonst nichts.

**Was es NICHT gibt.**

- **Mitteilungen in der verpackten App** (über Firebase). Der Weg ist für
  Beschäftigte gebaut und auf der echten Anlage nicht eingerichtet
  (`/api/health` meldet dort unter `push.geraete` „fehlt").
- **Eine Wahl je Ereignis** („nur die Abholung, keine Termine").
- **Ein Verfallsdatum** für ein Gerät, das lange nicht benutzt wurde.
- **Einen Nachweis, dass eine Mitteilung angekommen ist.** Der Dienst sagt
  nur, dass er sie angenommen hat.

### 12.1.15 Der Hinweis aufs Telefon — bei jedem Anlass, zu dem Eltern eine E-Mail bekommen

Seit §378 geht zu jeder E-Mail, die das Programm Eltern wegen eines Kindes
schreibt, ein Hinweis an die Geräte GENAU derselben Konten. Die E-Mail bleibt,
wie sie war; der Hinweis kommt dazu.

| Anlass | Wann | Auf dem Sperrbildschirm | Antippen führt zu | Hält beim Dienst |
|---|---|---|---|---|
| nicht erschienen | ein Kind ist zur gesetzten Uhrzeit weder da noch abgemeldet, und die Einrichtung hat die Nachricht an Eltern eingeschaltet | „Eine Frage zu heute" | `/eltern` | zwei Stunden, dringend |
| Abholpersonen | eine Eintragung kommt dazu, wird bestätigt, nicht bestätigt oder zurückgenommen | „Abholpersonen" | `/eltern` | einen Tag |
| Heimweg | Eltern erklären den Heimweg neu, oder die Einrichtung entscheidet darüber | „Heimweg" | `/eltern` | einen Tag |
| Termin | ein neuer Termin — nur mit dem Haken der Leitung | „Neuer Termin" | `/eltern/termine` | einen Tag |
| Abstimmung | eine neue Abstimmung — nur mit dem Haken | „Neue Abstimmung" | `/eltern/abstimmungen` | einen Tag |
| Teilnehmerliste | Kinder stehen neu auf der Liste eines Termins — nur mit dem Haken | „Teilnehmerliste" | `/eltern/termine` | einen Tag |

**Ein Weg, eine Liste.** Wer eine E-Mail bekommt, ist an neun Stellen
ausgerechnet (bestätigte Sorgeberechtigte mit Zugang, ohne den, der gerade
selbst gehandelt hat, nur die, deren Kind es betrifft). Der Hinweis hat keine
eigene Liste: `elternversand.ts` nimmt die Konten EINMAL, schreibt jedem und
schickt den Hinweis an dieselben. Ein Wächter am Quelltext hält fest, dass an
den neun Stellen nichts mehr an diesem Weg vorbei an Eltern schreibt.

**Was im Hinweis steht.** Ein Titel und ein Satz, der mit „lesen Sie nach dem
Anmelden" endet. Kein Kind, keine Einrichtung, keine Abholperson, kein Termin
— die Funktionen, die die Texte liefern, nehmen gar keine Angabe entgegen.
„Nicht erschienen" heißt auf dem Sperrbildschirm bewusst nicht so: Dort steht
eine Frage, kein Befund. Wer es anders will, findet die Frage in
`DEINE-LISTE.md`.

**Wie lange und wie dringend.** Die Frage nach einem Kind, das nicht da ist,
gilt heute: Sie wartet beim Dienst höchstens zwei Stunden auf ein Telefon, das
gerade nicht erreichbar ist, und geht als dringend hinaus (das Telefon soll
dafür aufwachen). Alles andere wartet einen Tag und ist nicht dringend.

**Worauf niemand wartet.** Auf den Hinweis. Er geht los, und die Anfrage geht
weiter, sobald die E-Mails übergeben sind. „Nicht erschienen" wird geprüft,
während eine Fachkraft ihre Gruppenliste öffnet — ein Mitteilungsdienst, der
schweigt, hielte sonst ihre Liste auf. Scheitert der Hinweis, geht die E-Mail
trotzdem hinaus, und umgekehrt.

**Was niemand erfährt.** Auf wie vielen Geräten ein Hinweis angekommen ist —
und damit, ob der andere Elternteil Mitteilungen eingeschaltet hat. Die Zahl
steht in keiner Antwort und in keinem Protokoll; die Antworten der
Schnittstellen sind dieselben wie vor §378.

**Was es NICHT gibt.**

- **Einen Hinweis ohne E-Mail** — und keinen zur Einladung (wer sie bekommt,
  hat noch kein Gerät), keinen an die Leitung, keinen an die Gruppe auf diesem
  Weg (die Gruppe hat ihren eigenen).
- **Das Ziel bei offener App.** Ist die App schon offen, holt das Antippen sie
  nur nach vorn; zur genannten Seite führt es nur, wenn sie geschlossen war.
- **Eine Erinnerung,** wenn niemand antwortet.
- **Einen Beleg an einer Schnittstelle, dass ein Hinweis hinausging.** Das
  folgt aus „was niemand erfährt". Geprüft ist der Weg mit Wegen aus Pappe und
  am Quelltext — nicht an einem Telefon.

### 12.1.16 Mitteilungen aufs Telefon — die Seite, auf der Eltern sie einschalten

Seit §379 können Eltern die Mitteilungen selbst einschalten. Vorher gab es
dafür nur die Schnittstelle (12.1.14) — an kein Telefon ging etwas.

**Wo sie steht.** Auf „Meine Kinder", um die Seite herum: oben eine Einladung
(„Soll sich dieses Gerät melden?" — „Einschalten", „Nicht jetzt"), unten die
Karte „Mitteilungen aufs Telefon" mit allem. Nicht unter „Konto": Eine
Mitarbeiterin mit Kind hat dort „Zur Arbeit" stehen und käme nie hin; „Meine
Kinder" sieht jedes Konto mit Elternrechten.

**Fünf Zustände.** Was die Seite zeigt, entscheidet eine Regel (`sicht()` in
`elternmitteilung.ts`) aus zwei Auskünften — der des Servers und der des
Geräts in der Hand:

| Zustand | Wann | Was dasteht |
|---|---|---|
| an | dieses Gerät steht beim Server | „Auf diesem Gerät eingeschaltet seit 11.12.2026." — „Probe schicken", „Ausschalten" |
| nicht eingerichtet | dem Server fehlt das Schlüsselpaar | nichts — es sei denn, ein Gerät steht da: dann die Karte, damit es sich ausschalten lässt |
| kann nicht | der Browser kann es nicht | ein Satz, kein Knopf: auf dem iPhone im Browser der Weg über „Teilen" und „Zum Home-Bildschirm"; in der verpackten App, dass es dort noch nicht geht; sonst, dass dieser Browser es nicht kann |
| gesperrt | Mitteilungen sind dem Browser für diese Seite verboten | wo sich das ändern lässt (in den Einstellungen des Browsers) — kein „Einschalten", es bliebe ohne Wirkung |
| aus | es ginge, eingeschaltet ist es nicht | „Einschalten" — und oben die Einladung |

„An" steht vorn: Ein Gerät, das beim Server steht, muss sich ausschalten
lassen, was immer sonst gilt. Kann der Server gerade nichts verschicken, sagt
die Karte das dazu und bietet keine Probe an.

**Die Einladung** steht nur im Zustand „aus" — bis jemand „Nicht jetzt" tippt
oder die Mitteilungen selbst wieder ausschaltet. Gemerkt wird das im Browser,
je Konto: Am selben Telefon kann sich auch der Vater anmelden. Die Karte
unten bietet „Einschalten" weiter an.

**Einschalten, in dieser Reihenfolge.** (1) Der Browser fragt nach der
Erlaubnis — aus dem Antippen heraus, ohne ein Warten davor; sonst stellen
manche Browser die Frage gar nicht. (2) Der Browser meldet sich beim
Mitteilungsdienst an, mit dem Schlüssel des Servers. Ist er schon angemeldet
(bei einer Mitarbeiterin mit Kind: von den Mitteilungen aus dem Dienst), wird
diese Anmeldung benutzt — ein Browser hat nur eine. Gehört sie zu einem
anderen Schlüssel, meldet die Seite ihn ab und neu an. (3) Der Server trägt
das Gerät ein. Lehnt er ab (schon fünf Geräte, ein Dienst, den er nicht
kennt), steht sein Satz da, und die Seite räumt weg, was sie in Schritt 2
selbst angelegt hat — eine Anmeldung, die schon da war, fasst sie nicht an.

**Ausschalten heißt: beim Server austragen.** Der Browser bleibt beim
Mitteilungsdienst angemeldet; an seiner einen Anmeldung können auch die
Mitteilungen aus dem Dienst hängen, und was beim Server nicht steht, bekommt
ohnehin nichts. **Andere Geräte** desselben Zugangs stehen in der Karte —
ohne Namen (das Programm kennt keinen), mit dem Tag, an dem sie eingeschaltet
wurden — und lassen sich von hier ausschalten. Ein Gerät gehört dem Zugang,
der es zuletzt eingeschaltet hat.

**Die Probe** schickt eine Mitteilung an die eigenen Geräte. Danach steht da,
was der Server weiß — „unterwegs", „an 2 von 3 Geräten unterwegs", „nicht
angenommen" — und wo man nachsieht, wenn sie nicht erscheint: Ob das Telefon
sie zeigt, erfährt niemand.

**Abmelden schaltet das Gerät aus.** Wer sich abmeldet, gibt das Gerät aus
der Hand. Der Browser merkt sich dafür die Kennung seines Geräts (16 Zeichen,
nicht die Adresse) und trägt es vor dem Ende der Sitzung aus — wie seit §139
bei den Mitteilungen an Beschäftigte.

**Ein Service Worker, der noch lädt.** Beim allerersten Besuch ist er an
einem langsamen Netz nach vier Sekunden noch nicht da; bis dahin sagt die
Karte „kann nicht". Sobald er da ist, sieht die Seite von selbst noch einmal
nach.

**Lesen und Handeln überlappen sich nicht.** Solange die Seite den Stand
liest, sind ihre Knöpfe gesperrt, und das Nachsehen nach dem Service Worker
wartet, bis eine laufende Handlung fertig ist. Sonst könnte eine Auskunft,
die vor dem Antippen angefragt war, nach ihm ankommen und überschreiben, was
es eben geändert hat — ein ausgeschaltetes Gerät stünde wieder da, bis jemand
neu lädt. Nicht geschlossen ist der eine Augenblick zwischen „der Service
Worker wird fertig" und „die Knöpfe sind gesperrt".

**Was es NICHT gibt.**

- **Die Gewissheit, dass etwas ankommt.** Siehe „Die Probe".
- **Ein Austragen, wenn die Sitzung von selbst abläuft.** Dann bleibt das
  Gerät eingeschaltet, bis jemand es ausschaltet, sich dort ein anderer
  Zugang einschaltet oder der Dienst es abmeldet. Auch deshalb steht in
  keinem Hinweis ein Name.
- **Eine Warnung nach einem Schlüsselwechsel.** Tauscht der Betreiber das
  Schlüsselpaar des Servers, bekommen eingeschaltete Geräte nichts mehr, und
  die Karte kann sie weiter als „an" zeigen. Die Probe sagt es („nicht
  angenommen — bitte aus- und wieder einschalten"); beim Wiedereinschalten
  meldet die Seite den Browser neu an.
- **Die Mitteilungen in der verpackten App** und **eine Wahl je Anlass** —
  wie in 12.1.14.

**Geprüft** ist die Regel an Tests (jeder Zustand, auch iPhone und App) und
die Seite im Browser, mit nachgestelltem Mitteilungsdienst: In keiner
Umgebung, in der geprüft wird, hat der Server Schlüssel, und die Prüfung
bricht ab, wenn doch. **Nicht geprüft** ist, dass auf einem Telefon etwas
ankommt, ein echtes iPhone und die Frage eines echten Browsers nach der
Erlaubnis.

### 12.1.17 Das Gruppengerät — wie sich ein Tablet ausweist, wer daran bestätigt, und was es darf

**Gebaut sind der Teil auf dem Server (§382), die Seite des Tablets (§383,
unten „Die Seite des Tablets") und die Seite der Leitung mit der Karte für die
eigene PIN (§385, unten „Die Seite der Leitung …").** Damit kann ein Haus ein
Gerät benutzen: anlegen, verbinden, PIN festlegen, entsperren.

§5.2 nennt die zwei Dinge, an denen ein Tablet scheitern kann: Es darf nicht
als Person angemeldet sein, und es darf im Ruhezustand nichts zeigen. Daraus
sind drei Schichten geworden.

**1. Das Tablet weist sich aus — einmal, mit einem Code.** Die Leitung legt
unter „Gruppengeräte" ein Gerät für EINE Gruppe an und bekommt einen Code:
acht Zeichen aus einem Alphabet ohne I, O, 0 und 1, eine Viertelstunde gültig,
einmal einlösbar. Das Tablet löst ihn ein und bekommt ein Geheimnis in einem
Keks, den Skripte nicht lesen und der an keine fremde Seite geht; er hält ein
Jahr und wird bei jedem Entsperren erneuert. In der Datenbank steht vom Code
nur ein Siegel, vom Geheimnis nur ein Abdruck. Ein neuer Code meldet das
bisherige Tablet ab; „ausschalten" auch, und sofort. Wer falsche Codes
probiert, läuft in dieselbe Bremse je Absenderadresse wie bei falschen
Anmeldungen (vierzig in einer Viertelstunde, dann ist auch für den richtigen
Code Pause).

**2. Die Fachkraft weist sich aus — mit ihrer PIN.** Jede Beschäftigte legt
an ihrem EIGENEN Gerät, angemeldet, eine PIN fest: vier bis sechs Ziffern,
nicht lauter gleiche, keine Zahlenreihe. Gespeichert ist ein Siegel, das am
Schlüssel der Kinderdaten hängt (`KITA_SCHLUESSEL`) — eine PIN hat höchstens
eine Million Möglichkeiten, ein einfacher Abdruck wäre aus einer kopierten
Datenbank in Sekunden durchprobiert. Die Kehrseite: **Wechselt der Schlüssel,
gelten alle PINs nicht mehr** (die Kopplung der Tablets bleibt). Fünf falsche
Versuche, und die PIN ruht eine Viertelstunde; fünfzehn in Folge, und sie ist
gelöscht. Gezählt wird unter einer Sperre je Person — zwanzig Versuche im
selben Augenblick sind fünf, nicht zwanzigmal „der erste". Die richtige PIN
setzt die Zählung zurück und SAGT der Fachkraft, wie oft vorher falsch getippt
wurde: Wer langsam rät und unter der Grenze bleibt, fällt so wenigstens der
Person auf, um deren PIN es geht. Wer in der Pause an seinem eigenen Gerät
eine neue PIN festlegt, kommt sofort wieder hinein — die Pause schützt vor
dem Raten am Tablet, nicht vor der Person selbst.

**3. Entsperrt ist das Tablet fünf Minuten nach der letzten Berührung — und
nur für den Browser, der entsperrt hat.** Beim Entsperren bekommt der Browser
eine zweite Marke; an der Zeile steht ihr Abdruck. Ohne sie ist das Gerät zu,
auch mit dem richtigen Gerätekeks. Der Grund: Sonst wäre jede Kopie des
Gerätekekses (ein zweites Tablet, ein Rechner, auf den jemand ihn getragen
hat) in dem Augenblick offen, in dem im Gruppenraum jemand seine PIN tippt.
Entsperrt die Kollegin, ist die Marke der Vorgängerin nichts mehr wert. Ein
Aufruf, den niemand ausgelöst hat (die Seite sieht von selbst nach), kann sich
als „still" kennzeichnen und verlängert dann nichts — sonst bliebe ein Tablet,
das die Liste zeigt, für immer offen. Seit §359 gibt es dazu einen Weg, der
von sich aus still ist: die Abfrage nach dem Stand der Liste. Auf ihm wird nie
verlängert, was immer die Anfrage von sich sagt.

**Wer entsperren darf:** jede aktive Beschäftigte DIESES Hauses mit einer PIN
— nicht nur, wer heute in dieser Gruppe Dienst hat. Das ist eine bewusste
Abweichung vom eigenen Telefon (dort ist der Zugriff an den Dienst gebunden,
§5.1 und §6.6):
**Am Gerät ersetzt der Ort den Dienstplan.** Das Tablet steht im Gruppenraum;
wer davor steht, ist im Raum — die Springerin, die Vertretung aus der
Nachbargruppe, die Leitung, die einspringt. Dafür zeigt das Gerät nie eine
andere Gruppe als seine: Eine mitgeschickte Gruppe und der Notausgang ändern
daran nichts. Wird die Person deaktiviert, während das Gerät mit ihrer PIN
offen steht, ist es beim nächsten Aufruf zu.

**Was ein entsperrtes Gerät darf — sieben Dinge, sonst nichts:** die Liste
seiner Gruppe öffnen, bestätigen, wer da ist, ein Kind als gekommen oder
gegangen eintragen, ein Kind abwesend melden und das zurücknehmen, nachsehen,
wer abholen darf, und nachsehen, wozu eingewilligt ist. Alles andere antwortet
„Das geht am Gruppengerät nicht" — die Akte, das Gruppenbuch, die Korrektur
eines Eintrags, die Verwaltung der Geräte, auch das Ändern der eigenen PIN.
Die Liste steht im Programm an EINER Stelle (`GERAETEWEGE`), und ein Weg der
Leitung ginge auch dann nicht auf, wenn er versehentlich darauf geriete.
Seit §383 steht dort ein achter Eintrag, der nichts öffnet: das Lebenszeichen
der Seite (unten). Seit §359 ein neunter, der auch nichts öffnet: die Abfrage
nach dem Stand der Liste (unten) — zurück kommt ein Siegel, kein Kind.

**Gerät oder Mensch — nie beides.** Die Seite des Tablets schickt bei jedem
Aufruf einen eigenen Kopf mit. Mit ihm zählt NUR das Gerät: Liegt die
Anmeldung der Leitung im selben Browser daneben, hilft sie nicht, und
scheitert das Gerät, gibt es keinen zweiten Versuch mit der Sitzung. Ohne den
Kopf zählt der Gerätekeks nichts. So kann keine fremde Seite ein Tablet etwas
tun lassen (einen eigenen Kopf kann sie nicht mitschicken), und ein Mensch
bekommt am Tablet nie mehr, als das Gerät darf.

**Im Protokoll** steht bei jedem Öffnen der Liste und jedem Blick auf die
Abholpersonen, WER (die Fachkraft, die entsperrt hatte) und AN WELCHEM GERÄT.

**Was gelöscht wird.** Die PIN zählt zu den Daten der Beschäftigten, nicht zu
den Kinderdaten: Sie steht im Verzeichnis und in der Auskunft („seit wann"),
aber nur bei Trägern mit Kita-Edition, und sie geht mit den Daten der Person —
ein Gerät, das mit ihr offen steht, ist dann zu. Der tägliche Lauf löscht PINs,
hinter denen niemand mehr im Haus arbeitet, schaltet Geräte aus, deren Gruppe
es nicht mehr gibt, und entfernt ausgeschaltete Geräte, sobald kein Eintrag im
Zugriffsprotokoll sie mehr nennt (das Protokoll hat seine eigene Frist; läuft
sie für die letzte Zeile ab, geht das Gerät im selben Lauf).

**Grenzen, die dazugehören:**

- **Ein gekoppeltes Tablet nennt auf dem gesperrten Bildschirm Namen:** Vorname
  und ein Buchstabe derer, die im Haus eine PIN haben. Wer das Tablet in die
  Hand nimmt, liest sie. Kinder nennt es gesperrt nicht, auch keine Zahl.
- **Wer eine vierstellige PIN rät,** hat bis zur Löschung fünfzehn Versuche —
  bei 9.976 möglichen etwa 1 zu 665. Die Viertelstunde nach je fünf macht
  daraus eine halbe Stunde Arbeit am Tablet, im Gruppenraum.
- **Die Liste auf dem Tablet ist höchstens eine halbe Minute alt** — solange
  es entsperrt ist und die Seite im Vordergrund steht (§359, unten). Bis §359
  zeigte sie den Stand vom letzten Laden.
- **Höchstens dreißig eingeschaltete Geräte je Haus.**

**Geprüft** sind die Regeln und Siegel an Tests und die Schnittstellen gegen
einen laufenden Server (`au-kita-gruppengeraet`), mit Gegenproben `D001`–`D193`.
**Nicht bewiesen**, nur am Quelltext festgehalten: dass beim Entsperren noch
dasselbe Tablet am Gerät hängt, dass das Verlängern gegen ein gleichzeitiges
Sperren verliert, und dass mit den Daten einer Beschäftigten ihre PIN geht und
in ihrer Auskunft steht.

#### Die Seite des Tablets (§383) — `/geraet`

Eine Adresse, ohne Anmeldung, mit vier Bildschirmen: **koppeln** (ein Feld für
den Code der Leitung), **gesperrt** (die Gruppe und die Namen derer, die
entsperren können — kein Kind, keine Zahl), **offen** (die Liste der Gruppe,
dieselbe wie am Telefon der Fachkraft) und **Störung**.

**Wer entscheidet:** der Server. Die Seite zeigt, was er sagt, und sperrt den
Bildschirm von selbst — eher einen Augenblick zu früh als zu spät.

**Die Seite macht nie von selbst auf.** Vom gesperrten Bildschirm führt nur
eine PIN zur Liste, die in DIESER Seite eingegeben wurde. Eine Ausnahme: Wer
mitten im Arbeiten die Seite neu lädt, soll nicht noch einmal tippen müssen —
die ERSTE Auskunft „das Gerät ist offen" nach dem Laden öffnet die Liste
wieder. Auch das nicht, wenn an diesem Tablet seit der letzten PIN jemand
gesperrt hat: Tippt jemand „Fertig", während das Tablet kein Netz hat, ist der
Bildschirm sofort zu, aber der Server hält das Gerät bis zum Ende seiner Frist
für offen. Der Browser merkt sich deshalb, dass gesperrt wurde (ein „ja" in
seinem Speicher — kein Kind, kein Name), bis wieder jemand eine PIN eingibt;
das Sperren holt die Seite nach, sobald der Server antwortet.

**Fünf Minuten nach der letzten Berührung.** Der Server verlängert mit jeder
Anfrage, die jemand ausgelöst hat. Wer nur liest und blättert, löst keine aus
— dafür schickt die Seite ein Lebenszeichen: höchstens alle dreißig Sekunden,
und nur, wenn seit der letzten Verlängerung jemand den Bildschirm berührt hat.
Gesperrt wird damit nie früher als fünf Minuten und nie später als fünfeinhalb
nach der letzten Berührung. In der letzten halben Minute steht oben „Sperrt in
25 s". Das Lebenszeichen verlängert nur: Es öffnet nichts und schreibt nichts ins
Protokoll; ein abgelaufenes Gerät weckt es nicht.

**Was KEINE Berührung ist** — und deshalb nichts verlängert, weder am Server
noch in der Rechnung der Seite:

- das Aufwecken des Tablets (die Liste lädt dabei neu, aber „still"),
- das Neuladen der Seite (bis zur ersten Berührung danach geht alles still
  hinaus — sonst hielte ein Kiosk-Browser, der die Seite alle paar Minuten von
  selbst neu lädt, das Gerät für immer offen),
- das Nachsehen der Seite selbst (jede Minute auf dem gesperrten Bildschirm,
  alle fünfzehn Sekunden bei einer Störung).

**Die Frist kommt aus der Uhr des Servers.** Die Auskunft und das Lebenszeichen
nennen „bis wann" und „jetzt"; die Seite rechnet mit der Dauer dazwischen, vom
Augenblick ihrer Frage an. Die Uhr eines Tablets kann um Minuten falsch gehen.

**Im Hintergrund** (Bildschirm aus, andere App) läuft der Takt der Seite
langsamer oder gar nicht. Deshalb deckt sie die Liste ab, sobald sie
verschwindet — auch ein offenes Kinderblatt —, und nimmt die Abdeckung erst
weg, wenn feststeht, dass die Zeit nicht um ist.

**Zwei Fenster auf einem Tablet** teilen sich Kekse und Merker. Sperrt eines,
ist das andere beim nächsten Tippen zu. Entsperrt eines, bleibt das andere
gesperrt, bis dort jemand seine PIN eingibt.

**Wenn der Server nicht antwortet:** Ist er einen Augenblick nicht da (eine
neue Fassung läuft an, das WLAN setzt aus), bleiben die Namen stehen, und eine
offene Liste bleibt offen, bis ihre Frist um ist. Eine Störung, die bleibt
(die Kita-Edition ist abgeschaltet), steht mit dem Satz des Servers da. In
beiden Fällen versucht die Seite es von selbst wieder.

**Ein doppelter Tipp ist ein Versuch** — bei einer falschen PIN sonst zwei
gezählte von fünf. Und was die Seite liest, während jemand tippt, gilt nicht
mehr, wenn die Antwort nach dem Tippen ankommt: Sonst könnte die Auskunft von
eben den gesperrten Bildschirm über eine frisch entsperrte Liste legen.

**Was im Browser liegen bleibt:** der Keks des Geräts, die Marke des
Entsperrens und der Merker „hier wurde gesperrt". Keine Antwort der
Kita-Edition: Der Dienst, der die App ohne Netz benutzbar macht, hebt genau
fünf Antworten für Beschäftigte auf und keine der Kinder — ein Wächter hält
das fest. Die Adresse steht in keiner Suchmaschine und gibt sich an keine
andere Seite weiter.

**Geprüft** sind die Regeln der Seite und Wächter über ihren Quelltext
(`kita-geraeteseite.test.ts`), das Lebenszeichen und die Uhrzeit des Servers
an der Schnittstelle (`au-kita-gruppengeraet`) und die Seite selbst in einem
Browser mit Tablet-Maßen (`browser/kita-gruppengeraet`, mit acht Bildern) —
mit Gegenproben `X001`–`X303`. **Nicht bewiesen**, nur am Quelltext
festgehalten: dass eine Antwort nicht mehr gilt, wenn inzwischen getippt
wurde, und dass eine alte Auskunft die Frist nicht zurückstellt — den
Augenblick kann keine Prüfung herstellen. **Nicht geprüft**, weil es nur an
einem Gerät zu sehen ist: ob ein Tablet beim Abdunkeln des Bildschirms der
Seite überhaupt Bescheid gibt, wie die Bildschirmtastatur das Ziffernfeld
verdeckt, was ein Kiosk-Browser tut — und die Seite zusammen mit dem Dienst
im Browser (die Prüfung schaltet ihn ab).

#### Die Seite der Leitung und die Karte für die eigene PIN (§385)

**Wo.** In den Einstellungen der Kita-Edition steht die Karte „Gruppengeräte"
— für die Leitung mit ihrem Haus, für den Träger mit allen Häusern, die er
sieht (dann fragt das Formular zuerst nach dem Haus, und jede Zeile nennt es).
Bei der Fachkraft steht auf „Gruppe" ganz unten eine zugeklappte Zeile „PIN
fürs Gruppengerät" — aber nur, wo in ihrem Haus ein Gerät steht (auch eines,
das noch auf sein Tablet wartet) oder schon eine PIN da ist. Wo es keine
Tablets gibt, liest niemand etwas von PINs.

**Ein Gerät anlegen** heißt: den Gruppenraum wählen, einen Namen tippen oder
den Vorschlag lassen („Tablet" und die Gruppe) und einen Code bekommen.
Abgeschickt wird, was das Formular ZEIGT — auch wo niemand etwas gewählt hat,
und auch, wenn nach der Wahl einer Gruppe das Haus gewechselt wurde.

**Das Blatt mit dem Code.** Der Server nennt den Code nur in dieser einen
Antwort. Die Seite zeigt ihn auf einem Blatt, zusammen mit der Adresse fürs
Tablet (ohne „https://", zum Abtippen) und der Frist, die sie selbst
herunterzählt. Der Code steht nur dort: nicht in der Zeile des Geräts, nicht
in der Adresse der Seite, nicht im Speicher des Browsers — neu geladen ist er
fort, und „Neuer Code" holt einen neuen. Solange das Blatt wartet, sieht die
Seite alle fünf Sekunden nach und zeigt von selbst „verbunden"; danach sieht
sie nicht mehr nach.

**Die Frist hängt nicht an der Uhr des Rechners.** Der Server schickt, bis wann
der Code gilt und wie lange; daraus folgt, wie spät es bei ihm war, als er ihn
ausgab. Von da an zählt die Seite nur die verstrichene Zeit. Sagt der Server
beim Nachsehen „abgelaufen", gilt das.

**„Verbunden" heißt: nach diesem Code.** Ein Gerät, das schon ein Tablet hatte,
steht als verbunden in der Liste, bis der neue Code es abmeldet. Das Blatt
zeigt „verbunden" deshalb nur, wenn sich das Tablet frühestens zu dem
Zeitpunkt verbunden hat, zu dem der Code ausgegeben wurde — beide Zeiten
stammen vom Server.

**Was die Zeile eines Geräts sagt:** verbunden seit wann; zuletzt benutzt wann
(nur wenn das NACH dem Verbinden war — sonst gehörte die Auskunft zu einem
anderen Tablet); „gerade entsperrt"; oder bis wann der Code gilt. Keine
Minuten, die veralten: Die Zeile wird einmal geladen und bleibt stehen. Alle
Uhrzeiten sind die von Berlin, nicht die des Rechners.

**Drei Handlungen mit Rückfrage:** „Neuer Code" für ein VERBUNDENES Gerät (das
Tablet wird abgemeldet), „Ausschalten" (es gibt kein Zurück — wer das Tablet
weiter benutzen will, legt ein neues Gerät an) und „PIN entziehen". Alle drei
gelten dem, was in dem Augenblick am Server steht, nicht dem, was die Zeile
beim Laden zeigte. Das ist die sichere Richtung: Nachher gibt es keine PIN und
kein altes Tablet, und der Schaden ist ein zweites Festlegen oder ein zweiter
Code.

**Wer eine PIN hat,** steht unter den Geräten: der Name, seit wann, und ob sie
gerade ruht. Mehr weiß auch die Leitung nicht. „PIN entziehen" löscht sie; ein
Tablet, das mit ihr offen ist, sperrt sich im selben Augenblick. Aussperren
kann die Leitung damit niemanden: Die Fachkraft kann sofort eine neue PIN
festlegen.

**Die Karte für die eigene PIN:** zweimal tippen, dieselben Regeln wie am
Server (4 bis 6 Ziffern, nicht lauter gleiche, keine Reihe), und was sie nicht
durchlassen, geht nicht hinaus. Die Felder sind KEINE Passwortfelder: Zwei
gleiche Passwortfelder hält ein Browser für „Passwort ändern" und bietet an,
das gespeicherte Passwort der Seite durch die PIN zu ersetzen. Es sind
Textfelder mit Zifferntastatur, die sich der Browser nicht merkt und die
Punkte zeigen. Nach dem Festlegen sind sie leer. Ein Zugang, hinter dem keine
Person im Team steht (eine Leitung, die nur verwaltet), liest dort, warum er
keine PIN festlegen kann.

**Im Zugriffsprotokoll des Trägers** steht an jeder Zeile, die an einem Tablet
entstand, „am Gruppengerät" und dessen Name — auch wenn das Gerät inzwischen
ausgeschaltet ist; gibt es das Gerät nicht mehr, steht das da. Der eigene
Zugang mit Passwort und das Tablet mit vier Ziffern sind zwei Arten von
Nachweis; wer das Protokoll aus einem Anlass liest, muss sie unterscheiden
können. Das Verzeichnis der Kinderdaten nennt das Gerät im Eintrag
„Zugriffsprotokoll".

**Geprüft** sind die Regeln und Wächter über den Quelltext der beiden Karten
(`kita-geraeteverwaltung.test.ts`), die drei erweiterten Antworten an der
Schnittstelle (`au-kita-gruppengeraet`) und der ganze Weg in einem Browser mit
drei Fenstern — Leitung, Fachkraft am Telefon, Tablet
(`browser/kita-geraete-leitung`, mit neun Bildern) — mit Gegenproben
`Y001`–`Y404`. **Nicht bewiesen**, nur am Quelltext festgehalten: dass eine
überholte Antwort nichts mehr setzt, dass nie zwei Handlungen zugleich
hinausgehen, und dass die Karte neu liest, wenn die Leitung nebenan eine PIN
entzieht — den Augenblick kann keine Prüfung herstellen. **Nicht geprüft**,
weil es nur an einem Gerät zu sehen ist: ob ein Passwort-Manager bei den
PIN-Feldern etwas anbietet, ein Browser, der die Punkte nicht kennt, ein
echtes Tablet und ein echtes Telefon.

#### Die offene Liste fragt nach ihrem Stand (§359)

**Was vorher galt:** Eine Gruppenliste lud beim Öffnen, beim Aufwecken des
Telefons, nach einer eigenen Buchung und auf Knopfdruck — nie von selbst. Trug
die Kollegin am anderen Telefon ein Kind ein, meldeten Eltern eine Abholung
oder nahm jemand „geht allein" zurück, stand das auf einem Bildschirm, der
die Liste ununterbrochen zeigt, erst nach dem nächsten Laden. Ein Takt, der
einfach die Liste neu holt, schied aus: Jedes Laden steht im
Zugriffsprotokoll, und es füllte sich mit Zeilen, die nichts sagen.

**Was jetzt gilt:** Die Antwort der Liste trägt einen STAND — ein Siegel mit
dem Schlüssel des Servers über alles, was sie enthält, außer der Uhrzeit des
Abrufs. Eine offene Liste fragt alle dreißig Sekunden nur nach diesem Stand
(`GET /api/kita/gruppe/stand`). Ist er derselbe, geschieht nichts. Ist er ein
anderer, lädt sie neu — das ist ein gewöhnlicher Abruf der Liste und steht im
Zugriffsprotokoll wie jedes Öffnen. Die Abfrage selbst

- nennt kein Kind, keine Zahl und keine Uhrzeit: Zurück kommt das Siegel,
  sonst nichts;
- steht nicht im Zugriffsprotokoll und löst den Lauf „nicht erschienen" nicht
  aus;
- geht durch dieselbe Tür wie die Liste: dieselbe Anmeldung, derselbe Dienst,
  dieselbe Stempeluhr, derselbe Notausgang, am Tablet dasselbe Entsperren.
  Wer die Liste nicht bekäme, bekommt auch ihren Stand nicht.

Das Siegel braucht den Schlüssel des Servers (mit eigenem Zweck, wie die
Siegel der Geräte): Zwei Stände sagen nur, DASS sich etwas geändert hat — und
auch das nur jemandem, der die Liste selbst öffnen dürfte.

**Was den Stand ändert:** alles, was auf der Liste steht — eine Buchung, eine
Abmeldung, ein Hinweis, ein Heimweg, ein Kind mehr oder weniger, und auch,
dass ein Kind in dieser Minute als „nicht erschienen" fällig wird, ohne dass
jemand etwas eingetragen hat. Die Gruppe nebenan ändert ihn nicht. Neue Felder
der Liste gehören von selbst dazu; ausgenommen sind genau zwei Namen (`jetzt`
und `stand`), und nur auf der obersten Ebene.

**Wann die Liste fragt:** nur, solange eine Liste auf dem Bildschirm steht,
die Seite im Vordergrund ist und weder eine Buchung noch ein Abruf der Liste
unterwegs ist. Im Hintergrund ruht der Takt; beim Aufwecken lädt die Liste wie
bisher — und weil dann der Abruf und der liegen gebliebene Takt im selben
Augenblick anlaufen, wartet der Takt: Sonst fände die Abfrage mit dem alten
Stand einen Unterschied, und die Liste würde zweimal geholt. Eine geschlossene
Liste fragt nicht, eine zugeklappte auch nicht. Wer die Liste durch den
Notausgang geöffnet hat, fragt mit ihm — als „gebraucht" vermerkt wird er
dabei nicht noch einmal.

**Ändert sich die Liste von selbst, ruhen ihre Knöpfe einen Augenblick.** Bis
§359 änderte sich eine offene Liste nur in einem Augenblick, den die Person
selbst gewählt hatte. Jetzt kann eine Zeile unter dem Finger rücken, im
offenen Blatt aus „Kommt" ein „Geht" werden, die Zahl auf „durchgezählt"
umspringen. Deshalb nehmen alle Knöpfe, die buchen, sieben Zehntelsekunden
lang keinen Tipp an, sobald eine von selbst geholte Liste eine andere ist als
die, die dastand (das gilt auch beim Aufwecken). Die Pause beginnt MIT der
neuen Liste, nicht schon, während sie geholt wird: Ein Abruf, der im Funkloch
hängt, hindert niemanden am Buchen. Nach einer eigenen Buchung und nach
„Liste neu laden" ruht nichts. Dasselbe gilt, wenn sich die Liste von selbst
SCHLIESST: Wo am Telefon eben das erste Kind mit seinem „Kommt" stand, steht
dann der Knopf zum Notausgang — ein Tipp, der dem Kind galt, öffnete die Liste
wieder und schriebe „Notausgang" ins Zugriffsprotokoll. Auch dieser Knopf ruht
deshalb sieben Zehntelsekunden.

**Wird die Abfrage abgewiesen** (nicht mehr angemeldet, ausgestempelt, Dienst
zu Ende, Tablet gesperrt), lädt die Liste neu und zeigt, was der Server dazu
sagt. Vorher blieb eine offene Liste nach dem Ausstempeln stehen, bis jemand
tippte — jetzt schließt sie sich innerhalb einer halben Minute. **Scheitert
die Abfrage** (kein Netz, ein Fehler des Servers, eine ältere Fassung, die sie
nicht kennt), bleibt die Liste stehen, und der nächste Takt versucht es
wieder.

**Am Tablet** ist der Weg der Abfrage der neunte in `GERAETEWEGE` — und der
einzige, der dort als STILL steht: Auf ihm verlängert der Server das
Entsperren nie, was immer die Anfrage von sich sagt. Die Seite schickt ihn
außerdem als stillen Aufruf hinaus, und das Neuladen nach einer Änderung
auch. Ein Tablet, das die Liste zeigt und fragt, sperrt deshalb weiter nach
fünf Minuten ohne Berührung.

**Bei der Leitung** fragt die aufgeklappte Liste einer Gruppe mit; ändert sich
etwas, zählt auch die Übersicht darüber neu (eine Zeile „Übersicht" im
Protokoll, wie bei jedem Zählen). Die Übersicht allein, ohne aufgeklappte
Liste, fragt nicht.

**Zwei Antworten in verkehrter Reihenfolge.** Seit die Liste von selbst lädt,
können zwei Abrufe zugleich unterwegs sein. Es gilt die Antwort auf die
spätere Frage, auch wenn die ältere zuletzt ankommt.

**Grenzen.**
- **Bis zu einer halben Minute** zeigt eine offene Liste den alten Stand.
- **Im Hintergrund** fragt die Liste nicht. Beim Aufwecken wird geladen.
- **Jedes Neuladen nach einer Änderung steht im Zugriffsprotokoll** — an einem
  lebhaften Morgen so viele Zeilen „Liste", wie sich die Liste vor den Augen
  der Fachkraft geändert hat. Die Abfragen dazwischen stehen nicht darin.
- **Wird der Schlüssel des Servers geändert** (`KITA_SCHLUESSEL`), ändert sich
  jeder Stand einmal: Jede offene Liste lädt einmal neu. Das folgt aus der
  Bauart und ist nicht eigens geprüft.

**Geprüft** sind die Regel und die Wächter über den Quelltext
(`kita-listenstand.test.ts`), die Abfrage an der Schnittstelle
(`aw-kita-listenstand` — derselbe Stand in Liste und Abfrage, was ihn ändert,
kein Protokoll, dieselbe Tür, keine Verlängerung am Gerät, der Sprung der
Minute) und die Seite in einem Browser mit gestellter Uhr an drei Orten —
Telefon, Rechner der Leitung, Tablet (`browser/kita-listenstand`, mit fünf
Bildern) — mit Gegenproben `Z001`–`Z301`. **Nicht bewiesen**, nur am Quelltext
festgehalten: dass eine überholte Antwort der ABFRAGE verfällt, dass während
einer Buchung nicht gefragt wird, dass im offenen Blatt JEDER Knopf ruht (im
Browser gesehen sind die Knöpfe der Zeilen, der zum Durchzählen und im Blatt
der eine zum Kommen) und dass die Abfrage keinen Lauf „nicht erschienen"
auslöst — den Augenblick kann keine Prüfung herstellen, und der Lauf ist von
außen nicht zu sehen. **Nicht
geprüft:** ein echtes Tablet, ein echtes Telefon, ein Browser, der im
Hintergrund die Uhr anhält — und ob sieben Zehntelsekunden für einen Finger,
der schon unterwegs ist, die richtige Dauer sind.

#### Der Chip: welcher zu welchem Kind gehört (§390)

**Was es gibt:** die Zuordnung — und noch nicht das Lesen. Die Leitung (oder
der Träger) weist einem Kind einen Chip zu (`PUT /api/kita/kinder/[id]/chip`),
nimmt ihn weg (`DELETE`), und die Akte nennt, ob ein Kind einen hat. Eine
Seite dafür und das Vorhalten am Tablet der Gruppe sind der nächste Schritt.

**Die Nummer ist der Schlüssel, und sie wird nicht gespeichert.** Wer die
Nummer eines Chips kennt, kann sie auf einen leeren Chip schreiben. In der
Tabelle (`KindChip`) steht deshalb nur ein Siegel, das sich ohne den Schlüssel
des Servers nicht nachrechnen lässt (derselbe abgeleitete Schlüssel wie bei
den PINs der Gruppengeräte, mit eigenem Zweck; der Träger steckt mit drin),
und daneben die letzten vier Zeichen — daran hält die Leitung zwei Chips
auseinander. Die Nummer steht auch in keiner Antwort, nicht in der Akte, nicht
in der Auskunft und nicht im Protokoll der Änderungen; dort steht nur, DASS
zugewiesen, ersetzt oder weggenommen wurde.

**Was eine Nummer ist:** was das Lesegerät liefert — Ziffern, oder Ziffern und
Buchstaben, acht bis zweiunddreißig Zeichen. Trennzeichen und Groß- und
Kleinschreibung zählen nicht: Dieselbe Nummer bleibt dieselbe. Acht
mindestens, weil die letzten vier offen dastehen und der Rest das ist, was
jemand erraten müsste. **Eine Grenze:** Zwei verschiedene Arten von
Lesegeräten können denselben Chip verschieden schreiben (rückwärts, als
Dezimalzahl) — ein Chip muss an derselben Art Gerät zugewiesen werden, an der
er später gelesen wird.

**Ein Chip gehört EINEM Kind, ein Kind hat höchstens EINEN.** Derselbe Chip
wird für ein zweites Kind abgelehnt — im ganzen Träger, und ohne zu sagen, bei
wem er liegt (das andere Kind kann in einem Haus sein, das die Leitung nichts
angeht). Ein neuer Chip ersetzt den alten; der alte ist danach niemandes Chip
mehr. **Ein verlorener Chip wird nicht „gesperrt geführt": Seine Zeile geht**
(§10.6.3, Pflicht 2). Was es nicht mehr gibt, kann niemand mehr vorhalten, und
es bleibt nichts liegen, was später jemand aufräumen müsste.

**Im Löschkonzept** steht der Chip als eigene Datenart: sofort weg, wenn er
weggenommen oder ersetzt wird, spätestens mit dem Ende der Betreuung (der
tägliche Lauf), und mit dem Kind. Nach dem Ende der Betreuung wird keiner mehr
zugewiesen. Die Auskunft nennt ihn — worauf die Nummer endet und seit wann.

**Was ein Chip NICHT ist,** bleibt wie in §10.6.3: kein Beweis. Wenn das Lesen
gebaut ist, meldet ein Chip an — die Fachkraft bestätigt.

**Geprüft** sind die Regel, das Siegel und Wächter am Quelltext (`kita-
chip.test.ts`) und der Server an der Schnittstelle (`ax-kita-chip`), mit
Gegenproben (`I001`–`I127`). **Nicht geprüft:** ein echter Chip an einem
echten Lesegerät — welche Nummern die Geräte wirklich liefern, weiß ich erst,
wenn eines auf dem Tisch liegt.

#### Ein Chip wird am Tablet vorgehalten (§391)

**Was es gibt:** die Schnittstelle, an die das Tablet der Gruppe eine
eingelesene Nummer schickt (`POST /api/geraet/chip`) — noch nicht die Seite,
die einliest. **Ein Chip meldet AN, und er meldet nur:** Angelegt wird, was
auch ein Tipp der Eltern am Türschild anlegt — ein Aufenthalt ohne
Bestätigung, mit der Quelle „chip". In der Liste steht das Kind unter
„gemeldet" und nicht unter „da", bis jemand aus der Gruppe bestätigt oder
zurückweist (§306).

**Nur ein Kind, das erwartet wird.** Ist es schon gemeldet oder da, geschieht
nichts. **Ein Chip meldet nicht ab:** Wer ein Kind gehen lässt, sieht nach, ob
es allein gehen darf und wann — das ist eine Entscheidung der Fachkraft. War
das Kind schon gegangen oder ist es für heute abgemeldet, geschieht ebenfalls
nichts: In diesen Lagen fragt das Türschild nach (§312), und ein Chip kann
nicht gefragt werden — dann sagt es jemand der Gruppe.

**Es geht auch am gesperrten Tablet** — ein Kind, das allein aus der Schule
kommt, steht vor einem Tablet, das niemand entsperrt hat. Deshalb gilt, was
für jede Schnittstelle unter `/api/geraet` gilt: **Keine Antwort nennt ein
Kind.** Nur, ob gemeldet wurde, und wenn nicht, ob schon eine Meldung da ist.
Das Vorhalten verlängert das Entsperren nicht und steht in keinem
Zugriffsprotokoll. **Unbekannt ist unbekannt:** kein solcher Chip, ein Kind
der Gruppe nebenan, eines aus dem anderen Haus, eines, das nicht mehr oder
noch nicht betreut wird — Wort für Wort dieselbe Antwort. Wer einen Chip
gefunden hat und ihn an ein Tablet hält, erfährt nicht einmal, ob er hier
irgendwem gehört.

**Geprüft** an der Regel und am Quelltext (`kita-chip.test.ts`) und an der
Schnittstelle mit einem gekoppelten, nie entsperrten Gerät (`ay-kita-chip-
lesen`), mit Gegenproben (`CL001`–`CL116`). **Nicht geprüft:** ein echtes
Lesegerät, und der Hinweis aufs Telefon der Fachkräfte (die Prüfung hat
keines).

#### Der Chip in der Akte und am Tablet: die Seiten (§392)

**In der Akte** steht ein Abschnitt „Chip": ob das Kind einen hat, worauf
seine Nummer endet und seit wann. Die Leitung tippt die Nummer oder klickt ins
Feld und hält den Chip an ein Lesegerät am Rechner — Enter schickt ab. Ersetzt
wird nur ausdrücklich: „ersetzen" geht nur mit, wenn in der Akte ein Chip
STAND und die Leitung ihn ersetzen wollte. Hat inzwischen jemand anderes dem
Kind einen gegeben, lehnt der Server ab (§390), die Akte lädt nach und zeigt
ihn, und die getippte Nummer bleibt im Feld. „Wegnehmen" fragt nach.

**Am Tablet ist ein Lesegerät eine Tastatur.** Die gängigen Geräte (USB,
Bluetooth) melden sich an jedem Tablet so an, ohne App und ohne Treiber: Sie
„tippen" die Nummer und drücken Enter. Die Seite unterscheidet Gerät und
Mensch an der Geschwindigkeit — mindestens acht Zeichen, höchstens ein
Zwanzigstel einer Sekunde von Taste zu Taste, am Ende Enter. Jede Taste, die
zu einer Nummer gehören könnte, wird so lange zurückgehalten; folgt nichts,
geht sie weiter, als wäre nichts gewesen. Zwei Dinge geschehen dadurch NICHT,
die sonst mit dem ersten Kind geschähen: Die Ziffern landen nicht im PIN-Feld
(und das Enter schickt sie nicht als PIN ab — das wäre ein gezählter
Fehlversuch), und das Vorhalten zählt nicht als Berührung, die das Tablet
offen hält. Eine PIN bleibt eine PIN, auch blitzschnell getippt: Sie hat
höchstens sechs Ziffern, eine Chipnummer mindestens acht.

**Was das Tablet dem Kind sagt** — vier Sekunden lang, groß, unten, und ohne
Namen (es steht auch auf dem gesperrten Bildschirm): „Angemeldet", „Du bist
schon angemeldet", „Bitte sag in der Gruppe Bescheid", „Diesen Chip kennt das
Tablet nicht". **In der Liste** steht das Kind danach als gemeldet — „mit dem
Chip", nicht „von den Eltern": in der Zeile, in der Überschrift darüber, im
Blatt des Kindes und im Gruppenbuch. Am offenen Tablet steht es spätestens
eine halbe Minute später von selbst da (§359).

**Grenzen, die man kennen muss:** Das Lesegerät muss nach der Nummer Enter
senden (die übliche Einstellung) und schneller tippen als ein Zwanzigstel
einer Sekunde je Taste — eines, das langsamer ist, wird nicht erkannt, und
seine Ziffern kämen an wie von Hand getippt. Schreibt jemand am Tablet gerade
in ein Eingabefeld, landet die Nummer in diesem Feld (das kann eine Seite
nicht verhindern); nur das Enter am Ende wird geschluckt, damit kein Formular
abgeht.

**Geprüft** an der Regel und am Quelltext (`kita-chipleser.test.ts`) und im
Browser mit einem nachgestellten Lesegerät — alle Tasten in einem Zug, vier
Tausendstelsekunden auseinander (`browser/kita-chip`, mit sechs Bildern) —,
mit Gegenproben (`CB001`–`CB302`). **Nicht geprüft:** ein echtes Lesegerät. Ob
die Schwelle zu den Geräten passt, die es werden, zeigt erst eines auf dem
Tisch.

### 12.1.18 Stufe 10: Der Essen-Planer — ein Vorschlag, bevor etwas gebaut wird

**Warum hier zuerst ein Vorschlag steht.** Zu jeder Stufe bis hierher gab es
einen Abschnitt in diesem Konzept, bevor gebaut wurde. Zum Essen-Planer gibt
es eine Zeile (§10.6.2: „SOLL-IST an den Caterer, bestellen/abbestellen,
Gerichte, Allergene, Auswertung") und einen Absatz zum Datenschutz (§10.6.5).
Das reicht nicht, um ein Modul mit einem fremden Empfänger und mit
Gesundheitsdaten auf Verdacht zu bauen. Dieser Abschnitt ist ein Vorschlag;
gebaut ist davon nichts.

**Worauf er aufsetzen kann — das gibt es schon:** die Betreuungszeiten je
Wochentag (§12.1.5), die Abmeldungen der Eltern, das Verfahren für
Einwilligungen (§12.1.13: die Einrichtung fragt, die Eltern antworten), die
freien Felder des Trägers mit dem Schutz für Gesundheitsangaben (§12.1.6), die
Mitteilungen aufs Telefon und das Löschkonzept mit seiner
Vollständigkeitsprüfung.

**Fünf Schritte, jeder für sich brauchbar:**

1. **Wer isst mit.** Je Kind und Wochentag: isst mittags mit, ja oder nein.
   Daraus für jeden Tag die Zahl: Kinder mit Essen an diesem Wochentag,
   abzüglich der Abgemeldeten. Die Leitung sieht „morgen essen 37 Kinder".
   Keine Gesundheitsdaten.

2. **Die Bestellung.** Je Haus eine Bestellfrist. Für jeden Tag eine
   Bestellung mit der Zahl der Essen — zum Ansehen, Drucken und als E-Mail an
   eine Adresse des Caterers. Meldet ein Elternteil VOR der Frist ab, sinkt
   die Zahl; danach nicht mehr. Daraus das SOLL und IST: bestellt gegen
   wirklich da. Der Caterer erfährt Zahlen, nie Namen.

3. **Was es gibt.** Der Speiseplan der Woche: je Tag das Gericht, mit den
   Allergenen, die gekennzeichnet werden müssen. Eltern sehen ihn im
   Elternbereich.

4. **Wer was nicht essen darf.** Das ist der Teil mit Art. 9 DSGVO (§10.6.5):
   Unverträglichkeiten je Kind — nur mit ausdrücklicher Einwilligung der
   Eltern über das vorhandene Verfahren, verschlüsselt, sichtbar nur für die,
   die das Essen ausgeben. In der Bestellung stehen sie als Zahl je Kostform,
   ohne Namen. Dazu der Abgleich mit dem Speiseplan: „Heute ist Milch im Essen
   — für zwei Kinder dieser Gruppe nicht."

5. **Die Auswertung.** Je Monat, je Kind: bestellte und gegessene Essen, als
   Liste zum Herunterladen. Keine Abrechnung — Elternbeiträge und Rechnungen
   werden nicht gebaut (§10.6.6).

**Was ich dafür wissen muss, und nicht wissen kann** (die Fragen stehen auch
in `DEINE-LISTE.md`): wie die Einrichtungen, für die das gedacht ist, heute
bestellen (E-Mail, Telefon, ein Portal des Caterers) und ob eine Liste und
eine E-Mail genügen; welche Fristen gelten und ob sie je Haus einstellbar sein
müssen; ob Eltern das Essen selbst ab- und anmelden dürfen; ob es nur ums
Mittagessen geht; ob Unverträglichkeiten überhaupt ins Programm sollen oder
ein Zettel in der Küche bleibt; und ob die Auswertung eine Abrechnung
außerhalb des Programms tragen soll.

**Was ich setzen würde, wenn keine Antwort kommt:** nur Mittagessen; eine
Frist am Vortag, je Haus einstellbar; die Bestellung als Liste und E-Mail;
Eltern melden das Essen mit der Abmeldung des Kindes ab, nicht einzeln; die
Schritte 1 und 2 zuerst, Schritt 4 zuletzt.

**Ungeprüft:** welche Allergene bei loser Ware in der Gemeinschaftsverpflegung
wie zu kennzeichnen sind (aus dem Gedächtnis: die vierzehn Gruppen aus Anhang
II der Verordnung (EU) Nr. 1169/2011) — vor Schritt 3 am Wortlaut nachzulesen.

### 12.1.19 Stufe 11: Vorfälle und Erste Hilfe — was festgehalten wird, wie lange, und wer es liest (§394 bis §398)

**Woher die Pflicht kommt.** Der Fachbereich Erste Hilfe der
Unfallversicherung schreibt (abgerufen am 12.12.2026, `dguv.de/fb-
erstehilfe`): „Jedes Ereignis, bei dem Erste Hilfe geleistet wurde, also auch
der kleinste Unfall, muss aufgezeichnet werden." Und: „In jedem Fall müssen
die Aufzeichnungen mindestens 5 Jahre aufbewahrt werden (§ 24 Abs. 6 DGUV
Vorschrift 1)". Es seien „Daten, die gegen den Zugriff Unbefugter zu sichern
sind", und es sei „auch möglich die Dokumentation unter geeigneten Bedingungen
elektronisch vorzunehmen". Dass das auch für die KINDER einer
Kindertageseinrichtung gilt (sie sind nach § 2 Abs. 1 Nr. 8 SGB VII
versichert), sagt eine Auskunft des Landes Nordrhein-Westfalen (KomNet, Dialog
24285, Stand 13.07.2015) — die habe ich nur in einer Zusammenfassung gelesen,
nicht im Wortlaut.

**Was das für den Entwurf heißt — und wo §10.6.5 nicht ganz stimmte.** Dort
steht, Vorfälle seien zu behandeln wie Unverträglichkeiten: „eigene
Rechtsgrundlage (ausdrückliche Einwilligung der Eltern)". Für Vorfälle passt
das nicht: Die Einrichtung MUSS festhalten, dass und wie sie Erste Hilfe
geleistet hat — ob Eltern einwilligen oder nicht. Die Grundlage ist die
Pflicht, nicht die Einwilligung. Was aus §10.6.5 bleibt: Es sind
Gesundheitsdaten, sie werden verschlüsselt, und es sieht sie nur, wer sie
braucht.

**Ein Eintrag** hält fest: den Tag und die Uhrzeit, den Ort, was geschehen
ist, welche Verletzung zu sehen war (auch „keine sichtbare" ist eine Angabe),
welche Erste Hilfe geleistet wurde, wann und von wem, wer es gesehen hat, ob
eine ärztliche Behandlung nötig war — und ob und wann festgehalten wurde, dass
die Eltern informiert sind. Verschlüsselt ist alles davon außer dem Tag, der
Uhrzeit, wer eingetragen hat und dem Zeitpunkt „Eltern informiert". Die Frage
nach dem Arzt muss ausdrücklich mit Ja oder Nein beantwortet sein; bei Ja
erinnert die Antwort daran, dass eine Unfallanzeige fällig sein kann.

**Der Name des Kindes steht NICHT im Eintrag — stattdessen bleibt das Kind
stehen.** Der erste Entwurf wollte den Namen in den Eintrag schreiben, damit
die Aufzeichnung ihre fünf Jahre für sich lesbar ist. Gebaut ist es
andersherum, nach der Regel, die es schon gab: Die Stammdaten eines Kindes
bleiben, solange etwas Namentliches aufzubewahren ist — und ein Eintrag im
Verbandbuch ist etwas Namentliches. Der tägliche Lauf löscht ein Kind also
erst, wenn auch sein letzter Eintrag gegangen ist (und dann im selben Lauf).
Im Normalfall ändert das nichts: Die Anwesenheit des Tages wird mindestens
genauso lange aufbewahrt.

**Ein Eintrag wird nicht geändert, nur ergänzt.** Ein Verbandbuch radiert
nicht. Was später dazukommt — die Schwellung ist zurückgegangen, die Mutter
hat angerufen —, steht als Nachtrag darunter, mit Namen und Zeit. Dass die
Eltern informiert sind, wird EINMAL festgehalten und dann nicht mehr geändert.
Die Schnittstellen kennen kein Ändern und kein Löschen.

**Die eine Ausnahme: zurückziehen (§395).** Zwei Kinder heißen Mia, und der
Eintrag steht beim falschen. Dann ist er ein falsches Datum über dieses Kind
und muss dort weg — und trotzdem darf aus einem Verbandbuch nichts spurlos
verschwinden. Beim Zurückziehen bleibt deshalb die ZEILE: Tag und Uhrzeit, wer
eingetragen hat, wer zurückgezogen hat, wann und warum (die Begründung
verschlüsselt — sie kann ein anderes Kind nennen). Der INHALT geht, und mit
ihm die Nachträge. Zurückziehen kann, wer den Eintrag geschrieben hat, in der
ersten halben Stunde; danach nur die Leitung, jederzeit. Nie ohne Begründung,
und nur einmal; ergänzen lässt sich ein zurückgezogener Eintrag nicht mehr.
Die Gruppe sieht ihn am selben Tag noch — als zurückgezogen, damit die
Kollegin, die ihn vorhin gelesen hat, weiß, dass er nicht mehr gilt —, an den
Tagen danach nicht mehr. Ein zurückgezogener Eintrag hält kein Kind fest: Er
hindert das „restlose Entfernen" nicht und geht mit dem Kind. In der Auskunft
steht von ihm, DASS es ihn gab und wann er zurückgezogen wurde — nicht, warum.
Jedes Zurückziehen steht im Änderungsprotokoll.

**Zweimal dasselbe ist einmal.** Ein doppelter Tipp oder ein zweiter Versuch
nach einer langsamen Antwort schickt denselben Vorfall noch einmal — in einem
Buch, aus dem sich nichts löschen lässt, stünde er dann fünf Jahre lang
zweimal. Steht für dasselbe Kind, denselben Tag und dieselbe Uhrzeit schon ein
Eintrag mit demselben Inhalt da, ist es dieser.

**Wer schreibt:** wer geholfen hat — die Fachkraft für ein Kind der Gruppe
ihres Dienstes, für heute (auch über den Notausgang: ein Unfall wartet nicht
aufs Einstempeln), und die Leitung, auch für einen vergangenen Tag. **Wer
liest:** die Leitung alles zu einem Kind ihrer Häuser. Die Fachkräfte der
Gruppe sehen in ihrem Dienst die Einträge von HEUTE — die Kollegin vom
Nachmittag muss wissen, dass sich Mia mittags den Kopf gestoßen hat — und, bis
zu sieben Tage zurück, die, bei denen noch nicht festgehalten ist, dass die
Eltern informiert sind. Anderes sehen sie nicht: „gegen den Zugriff
Unbefugter" heißt, dass ein Verbandbuch kein Lesebuch ist. Jeder Abruf steht
im Zugriffsprotokoll.

**Fünf Jahre, dann gelöscht** — mit dem Ablauf des fünften Jahres nach dem
Jahr des Vorfalls (dieselbe Jahresrechnung wie bei der Anwesenheit), vom
täglichen Lauf, auch wenn die Betreuung längst beendet ist. Die fünf Jahre
stehen in der Vorschrift und folgen NICHT der Frist, die der Träger für die
Anwesenheit einstellt. Ein Kind, für das ein Eintrag steht, lässt sich nicht
„restlos entfernen" (der Weg für ein irrtümlich angelegtes Kind); früher gehen
Einträge nur, wenn der Träger alle Kinderdaten entfernen lässt.

**Was dieser Abschnitt NICHT entscheidet:** Ob bei einem Vorfall eine
Unfallanzeige an die Unfallkasse fällig ist (§ 193 SGB VII — nicht
nachgelesen), entscheidet die Leitung; das Programm erinnert nur daran. Welche
Ausnahme des Art. 9 Abs. 2 DSGVO die Verarbeitung trägt, ist eine Frage an den
Träger und seinen Datenschutzbeauftragten (`dsgvo-fristenpruefung.ts`, als „zu
klären" geführt). Und was genau in einem Eintrag stehen MUSS, folgt hier dem
Meldeblock der Unfallversicherung, wie ich ihn kenne — nicht einem
nachgelesenen Wortlaut.

**Was gebaut ist, und was nicht.** Gebaut: die beiden Tabellen (`KindVorfall`,
`KindVorfallNachtrag`), die Regel (`src/lib/kita/vorfall.ts`), Lesen und
Schreiben (`vorfalldaten.ts`), drei Schnittstellen (`/api/kita/vorfaelle` zum
Festhalten und Lesen, `/api/kita/vorfaelle/[id]` zum Ergänzen,
`/api/kita/vorfaelle/[id]/zurueckziehen`), der Eintrag im Löschkonzept mit
Auskunft, Verzeichnis und Fristenprüfung, seit §395 die vier Wege am
Gruppengerät (dort gilt die Gruppe des Geräts, und alle Einträge EINES Kindes
— die Sicht der Leitung — gibt es am Gerät nicht) und seit §396 die Seite in
der Gruppenliste (nächster Absatz), seit §397 der Abschnitt „Erste Hilfe" in
der Kinderakte (übernächster Absatz) und seit §398 das Verbandbuch eines
Hauses als Blatt zum Ausdrucken (der Absatz danach). NICHT gebaut: eine
Mitteilung an die Eltern, Fotos, die Unfallanzeige selbst.

**Die Seite in der Gruppenliste (§396)** — am Telefon der Fachkraft, in der
Übersicht der Leitung und am Tablet der Gruppe derselbe Baustein. *Im Blatt
eines Kindes* steht „Erste Hilfe festhalten": ein Formular, das nichts rät
(beim Arzt ist nichts vorgewählt), den Fehler am Feld zeigt, bevor etwas
hinausgeht, und bei „Arzt: ja" die Erinnerung an die Unfallanzeige stehen
lässt, bis jemand „Verstanden" tippt. *An der Zeile des Kindes* steht danach,
DASS heute Erste Hilfe geleistet wurde, wann, und ob die Eltern es schon
wissen — nicht, was geschah: Die Liste lädt bei jedem Buchen neu und liegt
offen im Gruppenraum. Für diese Zeile liest der Server nur Tag, Uhrzeit und
„Eltern informiert"; der Inhalt bleibt verschlüsselt, wo er ist. *Hinter dem
Knopf „Verbandbuch"* steht der Inhalt, mit Nachtragen, „Die Eltern sind
informiert" und Zurückziehen — er lädt erst beim Öffnen, und jedes Öffnen
steht im Zugriffsprotokoll (dieselbe Überlegung wie bei den Einwilligungen,
§369). Eine zweite offene Liste erfährt von selbst, dass etwas festgehalten
wurde: Der Hinweis gehört zum Stand der Liste (§359).

**In der Kinderakte (§397)** steht für die Leitung ein Abschnitt „Erste Hilfe"
mit zwei Knöpfen. *„Verbandbuch"* öffnet alles zu diesem einen Kind — auch
Älteres, Erledigtes und Zurückgezogenes, die neuesten zuerst — mit Nachtragen,
„Eltern informiert" und Zurückziehen; es lädt erst beim Öffnen, und das Öffnen
steht bei diesem Kind im Zugriffsprotokoll. *„Erste Hilfe nachtragen"* ist
dasselbe Formular wie in der Liste, mit einem Feld für den Tag: Melden die
Eltern eine Woche später, dass der Arm gebrochen war, trägt die Leitung mit
dem Tag des Vorfalls nach. Wechselt der Tag, geht die vorbelegte Uhrzeit — die
jetzige wäre für gestern geraten, nicht gewusst. Dass der Eintrag später kam,
steht von selbst dabei.

**Das Verbandbuch eines Hauses (§398)** ist ein Blatt für sich
(`/verbandbuch/<Haus>/<Jahr>`), wie die Jahresmeldung, und im Reiter
„Nachweise" verlinkt: alle Einträge eines Hauses in einem Jahr, der älteste
zuerst, Zurückgezogenes als Zeile ohne Inhalt. Eine laufende Nummer gibt es
nicht — ein für einen früheren Tag nachgetragener Eintrag schöbe alle Nummern
dahinter weiter, und zwei Ausdrucke desselben Jahres nennten denselben Vorfall
verschieden. Lesen darf es die Leitung dieses Hauses und die Träger-Ebene;
keine Fachkraft und kein Gruppengerät. Zur Wahl stehen das laufende Jahr und
die fünf davor — was älter ist, hat der tägliche Lauf gelöscht. Der Abruf
steht EINMAL im Zugriffsprotokoll, als eigene Art (nicht je Kind, wie bei den
anderen Listen eines Hauses — in der Auskunft eines einzelnen Kindes erscheint
er deshalb nicht), und mit Haus, Jahr und der Zahl der Einträge im
Änderungsprotokoll. *Ein Ausdruck entzieht sich dem Löschkonzept:* Das
Programm löscht nach fünf Jahren, ein Blatt Papier oder eine gesicherte Datei
nicht. Das steht unten auf dem Blatt, weil es dort gelesen wird, wo es gilt.

### 12.2 Offen geblieben

1. **Darf die „Kind nicht erschienen"-Meldung an die Eltern abschaltbar
   sein?** (§5.5) Ich meine ja — wegen der Nebenwirkung bei getrennt
   lebenden Eltern.
2. **Wie lange bleibt das Zugriffsprotokoll?** (§5.1.2) Vorschlag: kurz,
   wenige Monate. Ein Protokoll ohne Frist ist in drei Jahren das größte
   Datenpaket im Haus.
3. **Gibt es einen Betriebsrat beim Erstkunden?** Davon hängt ab, ob das
   Zugriffsprotokoll mitbestimmungspflichtig ist, bevor es eingeschaltet
   werden darf.
4. **Soll festgehalten werden, WIE ein Kind gegangen ist?** (§12.1.9) Heute
   steht bei einem Kind, das ohne abholende Person geht, nur „gegangen" —
   nicht, ob es so vereinbart war. Wer nach einem Vorfall fragt, „durfte das
   Kind an dem Tag allein gehen?", findet die Antwort nur, solange der
   Heimweg noch so dasteht wie damals.
5. **Braucht der feste Heimweg eine Geschichte?** (§12.1.9) Heute gilt, was
   dasteht; was vorher galt, ist nach dem Speichern weg. Die unterschriebene
   Erklärung liegt beim Träger. Reicht das — oder soll das Programm frühere
   Fassungen behalten, und wie lange? *Seit §356 zum Teil beantwortet:* Was
   Eltern im Programm erklärt haben und was die Einrichtung davon übernommen
   hat, bleibt als Erklärung liegen (§12.1.12). Was die Leitung von Hand in
   der Akte ändert, hat weiter keine Geschichte.
6. **Genügt der getippte Name mit Kennwort als Unterschrift?** (§12.1.12)
   Ob ein Träger für „darf allein nach Hause gehen" Papier mit Unterschrift
   braucht — nach Landesrecht, Satzung oder den Bedingungen seiner
   Versicherung —, ist nicht geprüft. Die Erklärung im Programm belegt,
   welches Konto wann was erklärt hat; mehr nicht.
7. **Wie lange bleiben übernommene Erklärungen?** (§12.1.12) Gesetzt ist: so
   lange wie die Stammdaten des Kindes. Kürzer (eine feste Zeit nach dem Ende
   der Betreuung) und länger (bis Ansprüche nach einem Unfall verjährt sind)
   lassen sich beide begründen. Im Fristenverzeichnis steht es als „zu
   klären".
8. **Namen Dritter in den Hinweisen zu einem Tag** („mit der großen
   Schwester"). Sie bleiben so lange wie die Erklärung. Soll das Programm
   vor dem Einreichen darauf hinweisen?
9. **Zwei Geräte der Einrichtung an derselben Akte** (§12.1.12, §362). Beim
   festen Heimweg wird seit §357 abgewiesen, wer von einem überholten Stand
   aus speichert. Stammdaten, Betreuungszeiten und Gruppe haben das nicht:
   Speichern zwei Menschen nacheinander denselben Abschnitt, gilt die zweite
   Eingabe, ohne dass die erste jemand gesehen haben muss. Bisher ändert dort
   niemand außer der Einrichtung selbst, und nichts davon entscheidet, ob ein
   Kind allein gehen darf. Soll dieselbe Sicherung dorthin?

### 12.3 Aufgaben, die vor dem ersten Modell erledigt sein müssen

Keine Entscheidungen mehr, sondern Arbeit:

1. **Den Löschkonzept-Wächter auf `kindId` erweitern** (§6.4). Sonst
   entsteht das ganze Modul außerhalb der Löschung, ohne dass es auffällt.
2. **Klären, in welchem Rechtsraum die Datenbank liegt** (§6.7). Für die
   Dateien steht „EU" seit §256 fest, für die Datenbank weiß ich es nicht —
   und es ist die erste Frage, die ein Kita-Datenschutzbeauftragter stellt.
3. **`requireRole` umdrehen** (§7, Weg B) — mit der Prüfung über alle 213
   Schnittstellen, bevor die erste Eltern-Rolle existiert.
4. **VOKitaFöG nachlesen**, sobald `gesetze.berlin.de` wieder antwortet:
   Personalschlüssel und ob dort eine Anwesenheitsdokumentation je Kind
   verlangt ist (§12.1.1).

---

## 13. Was in diesem Konzept ungeprüft ist

Damit es nicht untergeht:

* **Apple Wallet im Einzelnen.** Die Feldbeschreibungen (`locations`,
  `relevantDate`, `appLaunchURL`) laden nur mit JavaScript und blieben leer.
  Dass ein Pass auf dem Sperrbildschirm erscheint, steht nur in Apples
  Werbetext, nicht in der Referenz.
* **iPhone und NFC im Einzelnen.** Die Core-NFC-Seiten blieben ebenfalls
  leer. Dass man dort eine Mitteilung antippen muss, ist allgemein bekannt,
  aber hier nicht belegt.
* **Ob tagesgenaue Anwesenheit je Kind rechtlich verlangt ist.** §47 verlangt
  Unterlagen „zur Belegung". Ob daraus die Einzelanwesenheit folgt, sagt das
  Bundesrecht nicht.
* **Der Fachkraft-Kind-Schlüssel selbst.** Der ist in jedem Bundesland anders
  gerechnet. Für Stufe 5 ist das die erste Recherche.
