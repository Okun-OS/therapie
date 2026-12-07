# Kinder-Anwesenheit — Konzept

> **Nichts davon ist gebaut.** Das hier ist ein Vorschlag zur Besprechung,
> Stand 01.12.2026. Wo ich etwas nachgelesen habe, steht die Quelle dabei;
> wo ich rate, steht, dass ich rate.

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
| Erstkunde / Bundesland | **offen** — siehe §12 |
| Meldung oder Bestätigung | **Die Fachkraft bestätigt.** |
| Womit bestätigt sie | **Mit der App, die sie ohnehin für die Zeiterfassung hat.** Kein Tablet nötig. |
| Was sie dabei sehen darf | **Nichts im Privaten.** Ausgearbeitet in §5.1 — mit einem Einwand. |
| Aufkleber | **Einer pro Tür.** |
| Zugang | **Einer je Erwachsenem**, nicht je Familie. |
| Tablet | **Wahlweise je Einrichtung** — Grundbetrieb ohne, Tablet-Betrieb für die, die wollen. §5.2 |
| Abholberechtigte | **Sofort, Stufe 1.** |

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

Protokolliert werden **Bestätigungen und Korrekturen** mit Person und
Uhrzeit — die braucht der Nachweis ohnehin. Das bloße Öffnen der Liste
protokollieren wir nicht: Der Zugriff ist schon an den Dienst gebunden, und
ein Protokoll, das jeden Blick festhält, erzeugt mehr Daten über die
Fachkraft, als es an Schutz für die Kinder bringt. *Das ist eine Abwägung
und keine Selbstverständlichkeit — sie gehört in die Besprechung.*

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
Jahresmeldung „Zahl der belegten Plätze" nach §47 Abs. 1 auf Knopfdruck.
Belegungsauswertung. Aufbewahrung und Löschung nach §47 Abs. 2 im
bestehenden Löschkonzept.

**Stufe 5 — Der Kreis schließt sich.**
Anwesenheit (ist und erwartet) speist `minStaff` der Gruppe. Der Dienstplan
rechnet mit der wirklichen Belegung. Der Fachkraft-Kind-Schlüssel wird
belegbar.
*Das ist der Grund für alles davor.*

**Wallet** steht bewusst in keiner Stufe. Erst muss jemand mit einem iPhone
nachsehen, was ein Pass auf dem Sperrbildschirm heute noch tut (§3).

---

## 11. Was ich nicht bauen würde

Damit der Umfang hält: Fotos und Portfolio, Elternbriefe und Aushänge,
Essensbestellung, Abrechnung der Elternbeiträge, Entwicklungsdokumentation.
Jedes davon ist ein eigenes Produkt. Die Anwesenheit ist das, was mit
unserem Dienstplan zusammenhängt — der Rest nicht.

---

## 12. Was noch offen ist

Die sechs Fragen aus der ersten Fassung sind beantwortet (§0.5). Übrig
bleiben drei:

1. **Welche Einrichtung ist der Erstkunde, und in welchem Bundesland?**
   *Die einzige Frage, die mich wirklich aufhält.* Die Fünfjahresfrist steht
   im Bundesrecht, alles Weitere ist Landesrecht: ob tagesgenaue Anwesenheit
   je Kind verlangt ist, wie der Fachkraft-Kind-Schlüssel gerechnet wird, ob
   die Betreuungszeit in Stunden oder Blöcken vereinbart wird. Das ist genau
   das, woran Stufe 4 und 5 hängen — und ich kann es nicht raten, weil es
   sechzehn verschiedene Antworten gibt.

2. **Dürfen wir Bestätigungen protokollieren, das Öffnen der Liste aber
   nicht?** (§5.1) Mein Vorschlag, aber eine Abwägung: Mehr Protokoll heißt
   mehr Überwachung der Fachkraft.

3. **Was passiert, wenn ein Kind nicht erscheint und nicht abgemeldet ist?**
   Die Kita muss dem nachgehen — aber ab wann, und meldet das System von
   selbst? Das ist eine pädagogische und keine technische Frage; ich brauche
   dazu die Gepflogenheit der Einrichtung.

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
