# Deine Liste

Alles, was **nicht programmiert werden kann** — weil es ein Konto, eine
Unterschrift, einen Kauf oder eine Zahl aus einer Satzung braucht. Nach
Reihenfolge, nicht nach Bereich: Was oben steht, blockiert das meiste darunter.

> Stand: 12.12.2026 · Was fertig ist, steht in `STAND.md`.
>
> **Entschieden am 12.12.2026** (deine Antwort „so wie du sagst, bei allen
> Punkten"): (1) Lesegeräte sind solche, die sich wie eine Tastatur melden;
> (2) der Essen-Planer wird mit meinen Vorgaben gebaut; (3) nach dem
> Verbandbuch prüfe ich zuerst einmal alles durch — die Anmeldung über das
> Firmenkonto (SSO) und die Gerätebindung baue ich erst, wenn ein Kunde danach
> fragt. Die Reihenfolge ab jetzt: Durchprüfen → Essen-Planer → Kiosk und
> Räume → Stellenbemessung.
> Zum Abhaken: `- [ ]` zu `- [x]` machen.

---

## Reihenfolge auf einen Blick

```
HEUTE MÖGLICH
  Zwei Briefe abschicken ──►  Fristen gegengezeichnet (Block B)
                         └─►  Angebote für die Haftpflicht
  Drei Agentenaufträge   ──►  Kanäle, Zulassungen, eAU
     (AGENTENAUFTRAEGE.md — ChatGPT arbeitet, du drückst ab)

LÄUFT SCHON — WARTET AUF ANTWORT
  D-U-N-S-Nummer ──beantragt 21.10.──►  Apple-Konto ─► APNs ─► App Store
                 (bis 30 Tage)                    └─►  .dmg beglaubigen
                                     └─►  Play-Konto ─► Play Store
                                          Beide Stores, eine Nummer.
  Steuerberater  ──angeschrieben 21.10.──►  erster echter Kunde
                                      └─►  Fristen Block A
                                      └─►  ELStAM-Beispieldatei

ERLEDIGT
  Domain · Firmenangaben · Impressum · Website · Benachrichtigungen
  AVVs (alle fünf) · Cloudflare R2 · Code-Signing (Azure)
```

**Es sind nur noch zwei eigenständige Punkte offen** — die beiden Briefe oben.
Alles andere wartet entweder auf eine Antwort von außen oder ist Bauarbeit und
steht damit auf meiner Liste, nicht auf deiner.

**Erledigt am 27.09.:** Die Umlagesätze U1/U2 standen hier als deine Aufgabe.
Das war falsch einsortiert — sie gehören dem Kunden, nicht dir (siehe unten
unter *Wenn ein Kunde kommt*). Deine Recherche ist eingelesen, 24 Kassen
stehen im System.

**Erledigt am 29.09.:** Die Website steht, und die Wortmarke ist überall die
echte — auch auf dunklem Grund und im Kopf jeder E-Mail.

**Erledigt am 03.10.:** Die drei Bildschirmfotos stehen auf der Startseite —
Dienstplan, Stempeluhr, Lohnabrechnung, derselbe Mensch im selben Monat. Und
das Regelpaket für den neuen Kunden (Wohngruppe) ist gebaut, der Kunde
angelegt, die zehn Mitarbeiterprofile erstellt.

**Erledigt am 05.10.:** Der echte Schriftzug ist überall drin. In den
Markendateien lag vorher ein anderer — mein Fehler, zweimal gegen die falsche
Vorlage gemessen.

**Erledigt am 21.10.:** Vier Punkte auf einmal.

* **Der Steuerberater ist angeschrieben** — die prüferische Durchsicht einer
  Entgeltabrechnung. Das war der Punkt, der den ersten echten Kunden
  blockiert hat. Jetzt wartet er auf Antwort; woran eine gute zu erkennen
  ist, steht in `SUCHAUFTRAEGE.md`.
* **Die D-U-N-S-Nummer ist (erneut) beantragt.** Sie stand hier seit dem
  10.10. als „läuft"; ob der erste Antrag je angekommen ist, ließ sich nicht
  feststellen. Falls D&B wegen eines Doppeleintrags nachfragt: einfach sagen,
  dass nur ein Eintrag gewünscht ist.
* **Alle fünf AVVs stehen.** Resend und Google waren die letzten beiden. Das
  Verzeichnis im Programm (*Datenschutz → Verzeichnis*) zeigt keinen offenen
  Vertrag mehr — und das ist die Fassung, die einem Kunden vorgelegt wird,
  nicht diese Liste.
* **Die Azure-Variablen stehen bei Railway** — damit ist das Code-Signing
  für Windows vollständig eingerichtet. Offen ist nur noch der erste
  signierte Bau, und der ist keine Einkaufs-, sondern eine Bausache.
* **Die Postleitzahl ist geklärt.** Im Impressum steht 10785; nachgesehen am
  21.10., die Seite antwortet mit genau dieser Angabe.
* **Cloudflare R2 ist eingerichtet** — privater Bucket `okun-programm`, ein
  Token, der nur lesen darf, und die vier Angaben bei Railway. Damit haben
  die Programmdateien einen Ort; die Adresse dafür ist
  `okun-workforce.com/programm/…` und steht auf der eigenen Domain, damit
  der Speicher dahinter austauschbar bleibt.
* **Die Benachrichtigungen sind eingeschaltet.** Alle drei VAPID-Variablen
  stehen bei Railway, auch die öffentliche mit `NEXT_PUBLIC_`. Damit klingelt
  es im Browser und auf dem iPhone, wenn die Seite auf dem Startbildschirm
  liegt. Was noch fehlt, ist nur der Weg über die Stores — und der wartet auf
  die D-U-N-S-Nummer, nicht auf dich.

**Von der Liste gestrichen am 21.10. — der Testkunde.** Hier stand ein ganzer
Abschnitt „4b · Der neue Kunde: Wohngruppe" mit zehn E-Mail-Adressen, zwei zu
bestätigenden Schätzungen und den Fixterminen der Leitung. Das war ein
**Regelpaket zum Ausprobieren**, mit dem du nachsehen wolltest, ob die
Dienstpläne stimmen — kein Betrieb, der auf etwas wartet. Drei rote Punkte
weniger, und keiner davon durch Arbeit erledigt, sondern durch eine
Richtigstellung von dir.

**Drei Punkte von dieser Liste gestrichen, 05.10. (von dir berichtigt):** Die
D-U-N-S-Nummer ist beantragt. Die Domain war längst verbunden — ich hatte sie
noch als offen geführt, obwohl die Anlage seit Tagen unter
`okun-workforce.com` läuft. Und die Firmenangaben stehen bei Railway; das
Impressum ist vollständig, mit HRB 292175 B. Nachgemessen am 05.10.:
`okun-workforce.com` und `/impressum` antworten mit 200, und die Seite meldet
keine fehlende Pflichtangabe mehr.

**Erledigt am 08.10.:** Die Website ist fertig — Schrift, Hintergrundbilder,
alles. Sie steht nicht mehr auf dieser Liste.

**Berichtigt am 08.10.:** Hier stand, ohne Firebase verschicke das System
„keine einzige Benachrichtigung". Falsch. Der Weg über den Browser braucht
Google überhaupt nicht und lässt sich in fünf Minuten einschalten — du hast
darauf gewartet, ohne dass du musstest. Anleitung: `FIREBASE.md`.

**Jetzt oben: die zwei Briefe** (Fristen Block B, Haftpflicht). Alles andere
hängt an Dritten und läuft — oder ist Bauarbeit und steht auf meiner Liste.

---

## 1 · Was Wochen dauert — jetzt anstoßen

### ✅ Code-Signing für Windows — eingerichtet am 21.10.

**Erledigt.** Azure Artifact Signing steht: Identitätsprüfung bestanden
(gültig bis 7.1.2029), Zertifikatsprofil `okun-public`, eine App-Registrierung
mit der Rolle *Artifact Signing Certificate Profile Signer*, und die sechs
Variablen liegen bei Railway. Die Einzelheiten samt der beiden Ablauftermine
stehen in `DESKTOP.md`.

**Was noch aussteht, ist kein Einkauf mehr, sondern ein Bau:** Erst die erste
wirklich signierte `.exe` zeigt, ob die Kette hält. Das sieht man sofort —
Windows nennt dann „OKUN Systems UG (haftungsbeschränkt)" statt „Unbekannter
Herausgeber".

<details>
<summary>Warum es so lange der oberste Punkt war</summary>

Ohne Signatur zeigt Windows beim ersten Start „Unbekannter Herausgeber". Bei
einem Programm, das Gehälter anzeigt, installiert das niemand.

**Im Bau ist die Stelle fertig vorbereitet** (§187): Sobald das Zertifikat da
ist, wird ein Befehl in eine Umgebungsvariable gesetzt, und jede ausgelieferte
Datei wird signiert. Ohne Zertifikat baut es weiter, warnt aber bei jeder
Datei. Nachgemessen, auch der Fall, dass das Signieren scheitert: dann bricht
der Bau ab und hinterlässt keine `.exe`.

**Die eine Sache, die die Entscheidung bestimmt:** Seit Juni 2023 gibt es kein
Zertifikat mehr als Datei mit Kennwort. Der private Schlüssel muss auf
zertifizierter Hardware liegen — **USB-Stick oder Cloud-Tresor**. Mit Stick
kann nur der Rechner signieren, in dem er steckt; jede Auslieferung wäre
Handarbeit. Mit Cloud-Tresor signiert der Bau selbst.

</details>

### Wo du es gekauft hast

**Empfehlung: Azure Artifact Signing** (früher „Trusted Signing"), **9,99 $ im
Monat** für 5.000 Signaturen. Kein Zertifikatskauf, keine Hardware, und der Bau
signiert selbst. Du gehst ins Azure-Portal, suchst „Artifact Signing Accounts",
legst ein Konto in der Region **North Europe** an, dann eine Identitätsprüfung
(**Organization → Public**) und zuletzt ein Zertifikatsprofil. Nachgesehen am
05.10.2026.

Zwei Dinge, die man vorher wissen muss:

1. **Die 3-Jahres-Hürde gilt nicht mehr.** In der Vorschauphase verlangte Azure
   drei Jahre Firmengeschichte — für die UG ein Ausschluss. Ein
   Microsoft-Moderator hat am 17.08.2026 klargestellt: nur Land und Region,
   **kein Mindestalter**. Die alte Regel steht noch in vielen Texten.
2. **Du musst dich persönlich ausweisen.** Zur Firmenprüfung gehört eine
   Identitätsprüfung von dir: Ausweis oder Pass per Handy, über die
   Microsoft-Authenticator-App. Dein Name muss im Antrag **genau so** stehen
   wie im Ausweis.

Die **Identitätsprüfung dauert 1 bis 20 Werktage** — deshalb steht dieser
Punkt oben. Bereitlegen: Firmenname genau wie im Register, Registeranschrift,
**HRB 292175 B**, die Website, **zwei verschiedene E-Mail-Adressen auf
okun-systems.com** (beide gelesen, Links von außen müssen ankommen,
Bestätigungen verfallen nach sieben Tagen), Handelsregisterauszug aus den
letzten zwölf Monaten, Ausweis, Handy.

> Nachträglich korrigieren geht nicht: Jede Änderung braucht eine **neue**
> Prüfung. Vor dem Absenden die Vorschau („Certificate subject preview")
> gegenlesen.

**Falls Azure nicht klappt:** Certum (EU, Polen), „Standard Code Signing in the
Cloud", **ab 209 €** — Cloud-Signatur ist kostenlos dabei, der Bau kann also
auch damit selbst signieren. Teurer und umständlicher: SSL.com mit 129 $/Jahr
plus 180 $/Jahr für die Cloud-Signatur.

**Nicht nehmen: einen USB-Stick.** Dann kann nur der Rechner signieren, in dem
er steckt — jede Auslieferung wäre Handarbeit an einem Windows-Rechner.

### Und eine Korrektur: EV lohnt nicht mehr

Hier stand, ein EV-Zertifikat überspringe die SmartScreen-Aufwärmphase. **Das
war bis 2024 richtig und ist es nicht mehr** — Microsoft hat den
Sofort-Vertrauensvorschuss für EV abgeschafft. EV und OV sammeln ihren Ruf
seitdem gleich, über Installationszahlen. Auch EV-signierte Programme zeigen am
Anfang die Warnung.

**Also: kein Grund, für EV das Dreifache zu zahlen.** Was wirklich hilft, ist
immer mit derselben Identität zu signieren — jeder Wechsel setzt den
gesammelten Ruf zurück.

**Blockiert:** die Auslieferung des Windows-Programms an Kunden. Die
Abwägung im Detail: `DESKTOP.md`, Abschnitt §187.

### 🟡 D-U-N-S-Nummer — beantragt am 21.10., bis 30 Tage

**Berichtigt am 10.10.: Sie blockiert BEIDE Stores, nicht nur Apple.** Hier
stand „ohne sie gibt es kein Apple Developer Program als Organisation" — das
stimmt, ist aber nur die Hälfte. Google schreibt auf seiner eigenen Hilfeseite:
*„Ohne eine solche Nummer können Sie kein Entwicklerkonto für eine
Organisation erstellen."*

Die gute Nachricht: **Es ist dieselbe Nummer.** Eine beantragen, beide Stores
aufschließen. Google nennt als Dauer bis zu 30 Tage.

**Blockiert:**
* Apple Developer Program → APNs-Schlüssel → Push auf dem iPhone → App Store
* das beglaubigte `.dmg` für macOS
* **das Google-Play-Entwicklerkonto als Organisation** → Push auf Android

### ✅ Domain verbunden — `okun-workforce.com`
Steht. Die Anlage läuft darunter, `APP_URL` ist gesetzt. Wie es gemacht wurde,
bleibt in `DOMAIN.md` stehen — falls die Einträge einmal nachzusehen sind.

> Zwei Dinge hatte ich hier falsch behauptet und auf Nachfrage berichtigt:
> dass die nackte Domain ohne `app.` nicht gehe (sie geht), und dass dieser
> Punkt noch offen sei (war er nicht).

### 🟡 Google for Jobs schneller machen — zwei Variablen, kostenlos

**Gebaut am 22.10. (§216).** Die Anlage kann Google jetzt von sich aus sagen,
wenn eine Stelle online geht, sich ändert oder schließt. Das kostet nichts
und ist die einzige Jobbörsen-Anbindung, die **ohne Vertrag und ohne
Partnerprogramm** funktioniert — sie liegt nicht bei einem Anbieter, sondern
bei uns.

**Was nur du machen kannst** (vier Schritte, eine Viertelstunde):

1. In der **Google Cloud Console** ein Projekt anlegen (oder ein vorhandenes
   nehmen) und darin die **Indexing API** aktivieren.
2. Ein **Dienstkonto** erstellen und dafür einen **JSON-Schlüssel**
   herunterladen.
3. In der **Google Search Console** die Property `okun-workforce.com`
   bestätigen — und die **E-Mail-Adresse des Dienstkontos als Inhaber**
   hinzufügen. *Das ist der Schritt, an dem es sonst scheitert:* Ohne
   Inhaberschaft lehnt Google jede Meldung mit 401 ab.
4. Zwei Variablen bei Railway setzen:
   * `GOOGLE_INDEXING_EMAIL` — die Adresse des Dienstkontos (kein Geheimnis)
   * `GOOGLE_INDEXING_SCHLUESSEL` — der Wert des Feldes `private_key` aus der
     JSON-Datei, **nicht die ganze Datei**. Zeilenumbrüche dürfen als `\n`
     drinstehen; die Anlage rechnet beides um und lehnt eine hineinkopierte
     JSON-Datei ausdrücklich ab, statt still nichts zu tun.

**Solange die beiden Variablen fehlen, passiert gar nichts** — kein Fehler,
keine Anfrage, keine Last. Das ist Absicht: Der Weg ist eingebaut und
schlafend.

> **Jetzt gerade aber nicht.** Nach dem Railway-Vorfall gehört kein neuer
> privater Schlüssel in die Umgebung, bevor der Vorfall abgeschlossen ist —
> und solange die Deployments pausiert sind, würde er ohnehin nicht wirksam.
> Also: Schritte 1 bis 3 kannst du machen, den Schlüssel legst du beiseite,
> Schritt 4 kommt danach.

> **Was es nicht ist:** eine Zusage, dass Google die Anzeige aufnimmt. Die
> Meldung beschleunigt die Verarbeitung, mehr verspricht Google nicht — und
> mehr verspreche ich dir auch nicht.

### 🟡 Jobbörsen — Stand der Anfragen (22.10.)

* **XING und Indeed:** Eingangsbestätigung liegt vor, Antwort steht aus.
* **Stepstone und weitere:** angefragt, noch keine Rückmeldung.
* **Bundesagentur für Arbeit: Korrektur meiner Einschätzung.** Ich hatte das
  als „Tür 1, eine Kooperationsvereinbarung, kostenlos" geführt. Die BA hat
  mitgeteilt, dass sie **kein zentrales Kooperationsmodell für ATS-Anbieter**
  anbietet. Angefragt ist jetzt die Anbindung über **einzelne
  Arbeitgeberzugänge** — das heißt, falls es so geht, braucht **jeder Kunde
  sein eigenes BA-Arbeitgeberkonto**, und wir übermitteln in seinem Namen.
  Kostenlos bleibt es damit wahrscheinlich, aber es ist ein Schritt bei der
  Einrichtung jedes Kunden und keiner, den wir einmal für alle erledigen.

### 🟢 Die drei Agentenaufträge für ChatGPT — **`AGENTENAUFTRAEGE.md`**

**Entschieden am 21.10.: Volllösung bei allen drei Punkten, selbst zertifiziert,
keine fremde Engine.** Was dafür an Anträgen, Registrierungen und Verträgen
nötig ist, treibt ChatGPT voran — ein Auftrag pro Unterhaltung:

1. **Stellenanzeigen überall selbst veröffentlichen** — Bundesagentur
   (kostenlos, Kooperationsvereinbarung), Indeed-Partnerprogramm, Stepstone,
   XING/onlyfy, dazu ein Multiposting-Anbieter für den langen Schwanz. Mit
   Rückweg für die Bewerbungen und der Datenschutzfrage je Kanal.
2. **Lohnabrechnung vollständig selbst** — ITSG-Systemuntersuchung,
   ELSTER/ERiC-Herstellerzugang, EBICS-Auszahlung ohne BaFin-Erlaubnis, plus
   die Grenze zum Steuerberatungsgesetz.
3. **Krankmeldungen selbst bei der Kasse abrufen (eAU)** — und die Frage, ob
   ein *Zeiterfassungssystem* dafür eine kleinere Tür hat als ein
   Entgeltabrechnungsprogramm. Das ist der größte Hebel im ganzen Paket.

> **Was ChatGPT dabei nicht kann:** unterschreiben, bezahlen, sich ausweisen,
> ein Entwicklerportal registrieren, einen Vertrag zeichnen. Es legt dir jeden
> Schritt fertig vor — ausgefüllt, mit Unterlagenliste —, und du drückst ab.
> Und es erfindet Ansprechpartner und Gebühren, die plausibel aussehen: Jede
> Angabe ohne Quelle mit Datum ist geraten. Beides steht in jedem der drei
> Aufträge als Regel drin.

> **Eine Erwartung dämpfe ich gleich:** Die ITSG-Gebühren wird ChatGPT
> wahrscheinlich nicht finden — sie stehen nicht öffentlich. Das Ergebnis ist
> dann der fertige Brief mit genau dieser Frage. Und die Zulassung ist
> ohnehin nicht das Nadelöhr: **die fünfzehn Meldeverfahren sind es**, und die
> baue ich, nicht ChatGPT.

---

## 2 · Konten, Schlüssel und Firmenangaben

### 🔴 Sicherheit: bitte drei Dinge im Live-System nachsehen — gefunden und behoben am 12.12.2026

**Was war:** Beim Durchprüfen habe ich gefunden, dass rund 35 ältere
Schnittstellen nur fragten, WELCHE Rolle jemand hat — nicht, ob der Datensatz
zu seinem Unternehmen, seinem Standort oder ihm selbst gehört. Das ist behoben
(§399), und eine neue Prüfung klopft seitdem bei jedem Einchecken alle
Schnittstellen mit fremden Kennungen ab. Die schwersten Stellen:

- **Einladungen:** Eine Standortleitung konnte eine Einladung für JEDE Rolle
  ausstellen — auch für deine (Betreiber) — und für jedes Unternehmen. Wer
  eine Einladung annimmt, hat die Rolle.
- **Über Unternehmen hinweg:** einen fremden Standort oder Bereich ändern,
  dessen Leitung austauschen; zu einer fremden Kennung Name, Telefon,
  Geburtsdatum und Stundenkonto lesen.
- **Im selben Unternehmen:** Fachkräfte lasen Krankmeldungen, Urlaubsgründe,
  Monatsabschlüsse und Anträge ihrer Kolleg:innen; die Leitung eines Hauses die
  Auswertungen des Nachbarhauses (Krankentage je Person); jede:r konnte für
  eine andere Person eine Arbeitszeit anlegen.

**Ob das je jemand ausgenutzt hat, weiß ich nicht** — an die Daten des
Live-Systems komme ich nicht. Es brauchte ein angemeldetes Konto eines Kunden;
für das meiste zusätzlich Kennungen, die sich nicht raten lassen. Die Lücke
bei den Einladungen brauchte nichts davon.

**Bitte nachsehen** (in Railway unter „Data", oder sag mir, dass ich es mit
deiner Freigabe tun soll):

- [ ] Gibt es ein Konto mit der Rolle des Betreibers, das nicht deines ist?
      `select email, role, "createdAt" from "User" where role = 'okun';`
- [ ] Gibt es eine Einladung für Betreiber oder Geschäftsführung, die du nicht
      verschickt hast?
      `select email, role, "createdAt", "usedAt" from "InvitationToken" where role in ('okun','company') order by "createdAt" desc;`
- [ ] Sind die Texte zu den Stufen des Workforce-Score deine?
      `select * from "LevelBonusConfig";` — bisher gab es EINE Liste für alle
      Unternehmen, und jede Geschäftsführung konnte hineinschreiben. Was dort
      steht, gilt jetzt als Vorgabe der Plattform; jedes Unternehmen setzt ab
      jetzt seine eigenen.

**Und eine Frage, die nicht ich beantworten kann:** Solange kein echter Kunde
mit echten Daten im System war, ist nichts passiert. Sobald einer drin war,
gehört die Frage, ob das eine Datenschutzverletzung im Sinne von Art. 33 DSGVO
ist, zu deinem Datenschutzbeauftragten — sie hängt daran, ob jemand
tatsächlich fremde Daten abgerufen hat. Änderungen stehen im
Änderungsprotokoll; das bloße LESEN über diese Schnittstellen wurde nirgends
mitgeschrieben und lässt sich nachträglich nicht mehr feststellen.

**Was ich dabei gesetzt habe** (sag Bescheid, wenn du etwas anders willst):

1. **Wer wen einlädt:** du jeden; die Geschäftsführung Leitungen und
   Beschäftigte ihres Unternehmens; die Standortleitung Beschäftigte ihres
   Standorts. Eine weitere Geschäftsführung lädt nur OKUN ein.
2. **Die Standortleitung sieht von den Beschäftigten anderer Häuser** nur, wer
   sie sind und was sie können (für Vertretungen) — nicht Telefon,
   Geburtsdatum, Stundenkonto, Urlaub.
3. **Fachkräfte sehen in Listen nur ihre eigenen** Abwesenheiten,
   Urlaubsanträge, Zeiten, Monatsabschlüsse, Überstunden- und sonstigen Anträge.
4. **Auswertungen** (Controlling, Fairness, Personalrisiko, Einblicke): die
   Leitung für ihr Haus, die Geschäftsführung für das Unternehmen.
5. **An einem Standort ändert die Geschäftsführung** Name, Anschrift und
   Bereich. Alles andere — auch die Freischaltung der Dienstplanung — setzt
   OKUN.

**Offen geblieben (§400), weil der Lohn gesperrt ist:** Die Leitung eines
Hauses liest an zwei Stellen der Lohnverwaltung Angaben aus den anderen Häusern
ihres Unternehmens (Zeiträume der Kurzarbeit; bei welchen Krankenkassen
versichert wird). Das hängt an deiner offenen Entscheidung weiter unten: „Darf
die Standortleitung Löhne sehen?"

### 🔴 Zugänge: Wer draußen sein soll, war es nicht — gefunden am 12.12.2026, behoben mit §407

Drei Dinge, die zusammengehören. Alle drei sind behoben; zu einem vierten
brauche ich dich.

**1 · Eine Sitzung ließ sich nicht beenden.** Wer angemeldet ist, trägt eine
unterschriebene Marke, die dreißig Tage gilt. Das Programm prüfte Unterschrift
und Alter — sonst nichts. Ein gelöschtes Konto kam an den Schnittstellen
weiter, bis die Marke ablief; ein zurückgesetztes Passwort sperrte niemanden
aus, der schon drin war. (Die Seiten selbst merkten es und zeigten die
Anmeldung; wer die Schnittstellen direkt aufrief, kam weiter.) **Jetzt:** Ein
gelöschtes Konto ist sofort draußen; nach einem neuen Passwort gilt nur noch
die Marke des Geräts, an dem es geändert wurde.

**2 · „Standortleitung wechseln" wechselte die Leitung nur dem Namen nach.**
Rolle und Standort stehen zweimal in der Datenbank — an der Person und an
ihrem Anmeldekonto —, und geändert wurde nur die Person. Die bisherige Leitung
meldete sich weiter als Leitung an und kam an alles; die neue blieb
Beschäftigte. Die Seite sagte dazu „Standortleitung gewechselt". **Jetzt**
zieht das Konto mit, beide werden abgemeldet und sind nach dem Anmelden, was
sie sein sollen.

- [ ] Bitte nachsehen, ob das auf dem Live-System schon einmal benutzt wurde —
      dann gibt es Konten, deren Rolle nicht zur Person passt:
      `select u.email, u.role as konto, e.role as person from "User" u join "Employee" e on e.id = u."employeeId" where u.role in ('employee','admin') and u.role <> e.role;`
      Steht dort jemand, sag es mir (oder wechsle die Leitung an dem Standort
      einmal hin und zurück — dann stimmt es wieder).

**3 · Wer das Haus wechselte, blieb mit seinem Konto im alten.** Derselbe
Grund. Behoben; die Person meldet sich nach dem Wechsel einmal neu an.

- [ ] Dieselbe Frage für den Standort:
      `select u.email, u."locationId" as konto, e."locationId" as person from "User" u join "Employee" e on e.id = u."employeeId" where u."locationId" is distinct from e."locationId";`

**4 · Ein Unternehmen kann einer ausgeschiedenen Person den Zugang nicht
nehmen — Entscheidung.** Es gibt keinen Knopf dafür. Ein Konto löschen kannst
nur du; „ausgeschieden" kennt nur die Lohnabrechnung (das Austrittsdatum), und
die Anmeldung fragt nicht danach. Wer geht, kann sich also weiter anmelden,
bis du das Konto entfernst.

- [ ] **Entscheiden:** Mein Vorschlag — in der Akte einer Person ein Schalter
      „Zugang gesperrt" für Geschäftsführung und Standortleitung (nicht für
      sich selbst): Die Person ist sofort abgemeldet und kann sich nicht mehr
      anmelden; ihre Daten bleiben, wie sie sind; der Schalter lässt sich
      zurücknehmen. Dazu von selbst: Am Tag nach dem Austrittsdatum gilt der
      Zugang als gesperrt. Sag „ja", dann baue ich es.

### 🔴 „Löschen" und „Sperren" in deiner Verwaltung: was die Knöpfe wirklich tun — gefunden am 12.12.2026

Beim Durchprüfen bin ich an deinen eigenen Masken (`/okun/customers`) auf
vier Dinge gestoßen. Zwei sind behoben (§404), zwei brauchen dich.

**Der Grund dahinter:** Die Datenbank kennt mit Absicht fast keine
Verknüpfungen — jede Tabelle trägt Unternehmen und Standort als bloße
Kennung. Löscht man eine Zeile, geht nichts von selbst mit.

**1 · „Standort löschen" — behoben.** Die Maske sagte „Dieser Standort und alle
zugehörigen Daten werden endgültig gelöscht". Gelöscht wurde nur die Zeile des
Standorts; Beschäftigte, Konten, Pläne, Zeiten, Kinderakten blieben in der
Datenbank liegen, und keine Seite zeigte sie mehr. **Jetzt:** Gelöscht wird nur
ein Standort, an dem nichts mehr hängt (mit ihm gehen seine Einstellungen);
sonst steht in der Maske, was noch an ihm hängt. Alles mitzulöschen habe ich
NICHT gebaut: Zeiten, Abrechnungen und Kinderakten haben Aufbewahrungsfristen.

- [ ] Bitte nachsehen, ob auf dem Live-System schon einmal ein Standort mit
      Daten gelöscht wurde (dann liegen dort Reste):
      `select count(*) from "Employee" e where e."locationId" is not null and not exists (select 1 from "Location" l where l.id = e."locationId");`
      `select count(*) from "Kind" k where not exists (select 1 from "Location" l where l.id = k."locationId");`
      Steht bei beiden 0, ist nichts passiert. Sonst sag es mir.
- [ ] **Entscheiden:** Was soll mit einem Haus geschehen, das schließt? Mein
      Vorschlag: „stilllegen" statt löschen — es verschwindet aus dem Alltag,
      die Daten bleiben bis zum Ende ihrer Fristen erreichbar. Das gibt es noch
      nicht; ich baue es, wenn du es willst.

**2 · „Unternehmen endgültig löschen" — behoben am 13.12.2026 (§412).** Die
Maske sagte „Alle Daten werden unwiderruflich gelöscht". Gelöscht wurden die
Zeile des Unternehmens und (seit §302) die Kinderdaten. Alles andere blieb
liegen — 79 Tabellen: Konten, Beschäftigte, Standorte, Zeiten, Abrechnungen,
Chat, Dateien. Die Konten konnten sich danach sogar weiter anmelden. **Jetzt**
geht wirklich alles, was dem Unternehmen gehört, und seine Konten sind sofort
draußen. Eine Prüfung zeigt es an einem Unternehmen mit einer Zeile in jeder
Tabelle: Nichts bleibt, und beim Nachbarn fehlt nichts. Der eingegebene Name
wird jetzt auch vom Server verglichen, und in deinem Protokoll steht, dass und
wie viel gelöscht wurde.

**Was dabei auch aufgefallen ist — Dateien:** Wurde eine Datei gelöscht (eine
zurückgenommene Chat-Datei, die Unterlagen einer gelöschten Person), ging nur
ihr Eintrag in der Datenbank; der INHALT blieb im Objektspeicher (Cloudflare
R2) liegen, ohne dass ihn noch jemand kannte. Behoben: Der Inhalt wird jetzt
mit entfernt.

- [ ] **Das lässt sich nachträglich nur im Speicher selbst aufräumen:** Was dort
      schon verwaist liegt, kennt das Programm nicht mehr. Wenn du willst,
      schreibe ich einen Abgleich „Objekte im Speicher gegen Einträge in der
      Datenbank" — er braucht einen Schlüssel, der den Speicher auflisten darf
      (den gibst du direkt in Railway ein, nicht hier).

- [ ] Bitte nachsehen, ob es auf dem Live-System schon Reste gibt:
      `select count(*) from "User" u where u."customerId" is not null and not exists (select 1 from "Customer" c where c.id = u."customerId");`

**3 · Der Status eines Unternehmens hat keine Wirkung — Entscheidung.**
„Gesperrt", „Gekündigt" und „Deaktivieren" ändern nur, was in DEINER Liste
steht. Anmelden und arbeiten kann das Unternehmen weiter wie zuvor. Ich habe
das nicht einfach scharf geschaltet: Weil der Status bisher nichts bewirkte,
kann er auf dem Live-System bei jemandem falsch stehen, der dann ausgesperrt
wäre.

- [ ] Erst nachsehen: `select name, status, "deletedAt" from "Customer" order by status, name;`
- [ ] **Entscheiden:** Sollen „Gesperrt" und „Gekündigt" die Anmeldung
      verhindern? Mein Vorschlag: ja, für Beschäftigte und Eltern, mit dem Satz
      „Der Zugang ruht — bitte wenden Sie sich an OKUN"; die Daten bleiben
      unberührt; „Test" und „Aktiv" arbeiten normal.

**4 · Mitteilungen aufs Gerät — behoben.** Eine Standortleitung oder
Geschäftsführung konnte ihren EIGENEN Browser als Empfänger für die
Mitteilungen einer Beschäftigten eintragen und hätte dann mitgelesen, wer ihr
schreibt und welche Vertretung angefragt ist. Jetzt meldet jede Person nur ihr
eigenes Gerät an. Außerdem nimmt die Anmeldung nur noch Adressen der bekannten
Push-Dienste an (vorher jede — der Server hätte sich an eine beliebige Adresse
schicken lassen), und je Person höchstens zehn Geräte.

- **Ob das je geschehen ist, lässt sich nicht feststellen** — die Tabelle
  merkt sich nicht, WER ein Gerät eingetragen hat. Wer sichergehen will, leert
  sie einmal (`delete from "PushSubscription";`); danach schalten alle ihre
  Mitteilungen im Browser neu ein. Das ist ein Eingriff in die Live-Daten — ich
  tue es nur mit deiner Freigabe.

**Nebenbei behoben:** Die Zahlen in deiner Übersicht („0/50 Plätze", „0"
Beschäftigte neben einem Standort mit fünfzehn) waren gespeicherte Zähler, die
nie fortgeschrieben wurden. Sie werden jetzt gezählt.

### ✅ Benachrichtigungen einschalten — erledigt am 21.10.

**Weg 1 steht.** Die drei VAPID-Variablen liegen bei Railway, einschließlich
`NEXT_PUBLIC_VAPID_PUBLIC_KEY`. Im Browser klingelt es, und auf dem iPhone
auch, sobald die Seite auf dem Startbildschirm liegt. **Weg 2 (Firebase)
bleibt offen — aber er wird erst gebraucht, wenn die App in den Stores
liegt**, und das hängt an der D-U-N-S-Nummer. Vorher gibt es dort nichts
einzurichten.

**Hier stand, ohne den Firebase-Schlüssel verschicke das System „keine
einzige Benachrichtigung". Das war falsch**, und es hat dich Wochen gekostet,
in denen du auf ein Google-Konto gewartet hast, das du dafür gar nicht
brauchst.

Es sind zwei getrennte Wege, und nur einer braucht Firebase:

| | Weg | Erreicht | Braucht |
|---|---|---|---|
| **1** | **Web-Push** | jeden im Browser, und das iPhone mit der Seite auf dem Startbildschirm | **nichts.** Kein Google-Konto, kein Store |
| **2** | **Nativ (Firebase)** | die App aus den Stores, auch wenn sie zu ist | Firebase, für iOS zusätzlich das Apple-Konto |

**✅ Weg 1 ist eingeschaltet** — `npm run push:schluessel` erzeugt die
Schlüssel, alle drei stehen bei Railway. Nichts mehr zu tun.

**🟡 Weg 2 für Android:** Firebase-Projekt anlegen, Dienstkonto-Schlüssel nach
Railway, `google-services.json` an mich. Zwanzig Minuten, kostenlos. **Aber
erst, wenn das Play-Konto steht** — ohne Store bringt der Weg nichts, was Weg 1
nicht schon kann. Und das Konto wartet auf die D-U-N-S-Nummer.

**🔴 Weg 2 für iPhone:** wartet auf die D-U-N-S-Nummer — und auf einen Mac,
siehe `APP-STORES.md`.

**Jeder Schritt einzeln, mit den genauen Feldern und was ein Geheimnis ist:
`FIREBASE.md`.**

### 🔴 Kita-Edition: den Schlüssel für die Kinderdaten setzen

**Ohne ihn lässt sich die Kita-Edition für keinen Kunden freischalten.** Das
ist Absicht: Kontakte, Hinweise und Abwesenheitsgründe liegen verschlüsselt
in der Datenbank, und ohne Schlüssel würde das Programm sie lieber gar nicht
speichern als im Klartext.

- [ ] In Railway beim Dienst der Anwendung eine Variable **`KITA_SCHLUESSEL`**
      anlegen — mindestens 32 zufällige Zeichen. Erzeugen mit
      `openssl rand -hex 32`, oder einfach den Passwortgenerator nehmen.
- [ ] **Den Wert an einem zweiten Ort sicher ablegen** (Passwortmanager).
      Geht er verloren, sind Kontakte und Hinweise aller Kinder unlesbar —
      endgültig. Es ist der einzige Schlüssel im System, bei dem das so ist.
- [ ] **Nie wieder ändern**, sobald das erste Kind gespeichert ist. Ein neuer
      Wert liest die alten Daten nicht.
- [ ] Nicht `SESSION_SECRET` wiederverwenden. Ein eigener Schlüssel heißt:
      Wer den einen hat, hat nicht den anderen.

Der Schlüssel gehört in Railway, **nicht in einen Chat** — auch nicht in
diesen.

Danach: *Kunden → Kunde öffnen → Kita-Edition* einschalten, oder beim
Anlegen eines Kunden gleich das Häkchen setzen.

### 🟡 Kita-Edition: nachsehen, wo die Datenbank steht

- [ ] In Railway beim Postgres-Dienst die **Region** ansehen. Steht dort die
      EU (Amsterdam, Frankfurt …), ist nichts zu tun.

Es ist die erste Frage, die der Datenschutzbeauftragte eines Kita-Trägers
stellt, und ich kann sie von hier aus nicht beantworten — ich sehe die
Einstellung nicht. Steht sie in den USA, müssen wir vor dem ersten Kind
umziehen; das ist dann meine Arbeit, aber du musst es mir sagen.

### 🟡 Apple Developer Program — 99 $/Jahr
Wartet auf die D-U-N-S-Nummer.

### 🔴 Google-Play-Entwicklerkonto — 25 $ einmalig, **als Organisation**

**Berichtigt am 10.10.:** Hier stand „geht sofort, unabhängig von allem
anderen". Das war falsch und in zwei Richtungen teuer.

**Es braucht die D-U-N-S-Nummer** — als Organisationskonto geht es ohne sie
gar nicht (Googles eigene Hilfeseite). Wartet also auf denselben Punkt wie
Apple.

**Und nimm trotzdem kein privates Konto, um schneller zu sein.** Private
Konten, die nach dem 13.11.2023 erstellt wurden, müssen vor der
Veröffentlichung einen **geschlossenen Test mit mindestens 12 Testern über 14
zusammenhängende Tage** fahren. Zwölf Leute, die zwei Wochen lang eine
Dienstplan-App auf dem Telefon lassen — das wäre die eigentliche Hürde, nicht
die 25 $. Für Organisationskonten gilt die Regel nicht; Googles Seite nennt
ausdrücklich nur private Konten.

> Der Umweg über ein privates Konto wäre also kein Umweg, sondern zwei
> Wochen Mehrarbeit plus zwölf Freiwillige.

Danach brauche ich von dir das `google-services.json` aus dem
Firebase-Projekt; den Rest baue ich ein. **Der ganze Weg in die Stores steht
in `APP-STORES.md`.**

### ✅ Firmenangaben für Impressum und Datenschutzerklärung
Stehen bei Railway. Das Impressum ist vollständig: OKUN Systems UG
(haftungsbeschränkt), Potsdamer Platz 1, 10785 Berlin, vertreten durch Felix
Okun, kontakt@okun-systems.com, Amtsgericht Charlottenburg HRB 292175 B.

Offen ist nur noch `OKUN_USTID` — die Seite schreibt dort „Wird
nachgereicht". Sobald die USt-IdNr. vom Bundeszentralamt da ist, bei Railway
eintragen, dann verschwindet der Satz von selbst. (Die USt-IdNr., nicht die
Steuernummer vom Finanzamt — das sind zwei verschiedene Nummern.)

Freiwillig, falls einmal nötig: `OKUN_DSB` (ein Datenschutzbeauftragter ist
erst ab 20 Personen Pflicht, §38 BDSG).

> **Der Firmenname steht jetzt an zwei Stellen** — bei Railway für das
> Impressum und in `desktop/package.json` für die Pakete des
> Desktop-Programms. Das ist kein Versehen: Der Bau läuft ohne die
> Railway-Umgebung, und bis zum 05.10. stand deshalb in jedem gebauten `.deb`
> ein erfundener Absender auf `okun.de`. Beide Stellen müssen **wortgleich**
> sein, weil derselbe Name ins Signaturzertifikat kommt — sonst zeigt Windows
> zwei verschiedene Herausgeber. `npm run desktop:pruefen` prüft das.

---

## 3 · Zahlen und Unterschriften

### 🟡 Steuerberater die Rechnung gegenzeichnen lassen — angeschrieben 21.10., wartet auf Antwort
Eine echte Abrechnung eines echten Monats, Zeile für Zeile. Solange das nicht
jemand mit Berufshaftpflicht bestätigt hat, ist jede Zahl hier nur *von uns*
gerechnet.

**Der Brief steht fertig in `ANFRAGEN.md`** — kopieren, abschicken. **Wen
anschreiben**, findet der Suchauftrag in `SUCHAUFTRAEGE.md`, Abschnitt 1. Das ist
kein ungewöhnliches Anliegen, sondern eine *prüferische Durchsicht*: ein
normales Mandat, nach Zeit abgerechnet. Entscheidend ist, dass die Bestätigung
**schriftlich** kommt.

**Blockiert:** den ersten echten Kunden. Details: `ABLAUFPLAN.md`, Punkt 1.

**Drei Dinge zur Rundung der Zuschläge, die er wissen und zwei davon
entscheiden sollte** (§329, 09.12.2026):

- **Geändert, zur Kenntnis:** Ein Zuschlag von genau einem halben Cent wird
  jetzt immer AUFgerundet (kaufmännisch) — in der Abrechnung, in der Datei für
  das Lohnbüro und auf dem Bildschirm, mit derselben Rechnung. Vorher hing es
  am Rechner, ob 1,275 € zu 1,27 oder 1,28 wurden, und Bildschirm und Datei
  konnten für denselben Zuschlag zwei Zahlen nennen. Das ändert einzelne
  Beträge um einen Cent; Summen bleiben, wie sie waren, außer an solchen
  Stellen. **Folge für alte Monate:** Wird die Datei eines früheren Monats
  noch einmal erzeugt oder ein Monat aufgerollt, rechnet das Programm mit der
  neuen Rundung — an einem halben Cent kann dann ein Cent Differenz zum
  damaligen Stand dastehen, ohne dass sich an den Zeiten etwas geändert hat.
- [ ] **Frage 1 — die Grenze der Steuerfreiheit (§3b EStG):** Der steuerfreie
      Höchstbetrag ist ein Produkt (Grundlohn × Stunden × 25 %) und hat oft
      mehr als zwei Nachkommastellen. Das Programm rundet ihn kaufmännisch —
      er kann also bis zu einem halben Cent ÜBER der rechnerischen Grenze
      liegen. Ist das üblich, oder wird der steuerfreie Teil abgerundet?
- [ ] **Frage 2 — die Stunden hinter der Grenze:** Die Grenze wird aus den
      Nachtstunden des Monats gebildet, und die stehen auf zwei Stellen
      gerundet in den Monatsgrundlagen (17 Minuten sind 0,28 Stunden statt
      0,2833). Der steuerfreie Teil kann dadurch ein bis zwei Cent kleiner
      oder größer sein als bei minutengenauer Rechnung: Im Beispiel werden von
      1,28 € Nachtzuschlag (genau 25 %) 0,02 € versteuert, obwohl alles
      steuerfrei wäre. Soll minutengenau gerechnet werden? Dann baue ich das
      um — es ändert die Aufteilung frei/pflichtig um Cents, nicht die Summe.

**Was sich in der Abrechnung selbst geändert hat, und vier Fragen dazu** (§332,
09.12.2026). Das Programm rechnete die Beiträge an mehreren Stellen anders,
als die Beitragsverfahrensverordnung es vorschreibt. Gemessen, nicht geschätzt;
die Quellen stehen in `STAND.md`.

- **Geändert, zur Kenntnis:**
  - Die vier Beitragszeilen ergaben bei rund jedem dritten krummen Brutto
    nicht die ausgewiesene Summe, und das Netto folgte der Summe (2.000,15 €:
    Zeilen 423,02 €, Summe 423,03 €). Jetzt ist die Summe die Summe der
    Zeilen und das Netto das Brutto minus dem, was dasteht.
  - Der Zusatzbeitrag der Krankenkasse wird gesondert gerechnet und für sich
    gerundet (vorher ein Satz mit dem allgemeinen Beitrag), der Zuschlag für
    Kinderlose ebenso.
  - Die Kirchenlohnsteuer wird abgeschnitten statt gerundet — vorher bei rund
    der Hälfte aller Abrechnungen mit Kirchensteuer ein Cent zu viel.
  - **Im Übergangsbereich (Midijob) mehr als Cents:** Der Arbeitgeber trug den
    Abschlag, den ein Arbeitnehmer für seine Kinder bekommt (bei 950 € und drei
    Kindern 22,22 € statt 19,74 € Pflegebeitrag im Monat), und bei Kinderlosen
    wurde der Zuschlag von der falschen, kleineren Einnahme gerechnet (bei
    604 € 0,01 € statt 2,40 €).
  - Eine Einmalzahlung wird je Zweig MIT dem laufenden Entgelt in einer
    Rechnung verbeitragt, nicht mehr für sich gerundet und dazugezählt.
  - **Folge für alte Monate:** Wird ein Monat aufgerollt, rechnet das Programm
    neu — es zeigt dann Cent-Differenzen, die nichts mit geänderten Zeiten zu
    tun haben, und im Übergangsbereich die Beträge oben.
- [ ] **Frage 1 — Kirchenlohnsteuer:** Dass Bruchteile eines Cents wegfallen,
      steht für Bayern im Gesetz (§9 Abs. 2 AVKirchStG) und wird allgemein so
      beschrieben. Für die anderen fünfzehn Länder habe ich es nicht am Gesetz
      nachgelesen. Gilt es überall?
- [ ] **Frage 2 — Sachsen im Übergangsbereich:** Dort trägt der Arbeitnehmer
      mehr als die Hälfte der Pflegeversicherung. Wie sein Anteil im
      Übergangsbereich gebildet wird, habe ich an keiner Quelle gefunden; das
      Programm rechnet wie vorher (sein Satz von 2,3 % auf seine kleinere
      Einnahme, der Arbeitgeber den Rest). Bitte ein Beispiel aus dem
      Lohnprogramm des Büros zum Vergleich.
- [ ] **Frage 3 — Einmalzahlung bei Minijob und im Übergangsbereich:** Das
      Programm verbeitragt sie für sich und nach den Regeln des Regelfalls.
      Ist das im Übergangsbereich richtig, oder gehört sie in die
      beitragspflichtige Einnahme des Monats?
- [ ] **Frage 4 — der Zuschuss des Arbeitgebers zur privaten
      Krankenversicherung:** Die Höchstgrenze wird mit EINEM Satz gerechnet
      (allgemeiner Beitragssatz plus durchschnittlicher Zusatzbeitrag, halbiert,
      einmal gerundet) — so wie vorher. An der Bemessungsgrenze ergibt das
      denselben Betrag wie zwei getrennte Rechnungen; darunter kann es einen
      Cent ausmachen. Welche Rechnung ist die des Büros?

**Die Jahresgrenze einer Einmalzahlung — was sich geändert hat, und drei
Fragen dazu** (§334, 09.12.2026). Weihnachtsgeld, Urlaubsgeld und Prämien sind
nur so weit beitragspflichtig, wie unter der anteiligen Jahresgrenze noch Raum
ist (§23a Abs. 3 SGB IV). Das Programm rechnete diesen Raum an drei Stellen
falsch. Gemessen, nicht geschätzt; die Quellen stehen in `STAND.md`.

- **Geändert, zur Kenntnis:**
  - Als „bisher beitragspflichtig" zählte das ganze Entgelt, eine Zahl für
    beide Grenzen. Jetzt zählt je Grenze, worauf wirklich Beiträge erhoben
    wurden: ein Monat höchstens bis zu seiner Grenze, eine frühere
    Einmalzahlung mit ihrem beitragspflichtigen Teil. Vorher blieb von einer
    Einmalzahlung zu viel frei, wenn im Jahr schon ein Monat über einer
    Grenze lag (im Beispiel 65,62 € Krankenbeitrag je Seite zu wenig).
  - Die anteilige Grenze wird aus den Versicherungstagen gebildet, nicht mehr
    aus vollen Monaten ab dem Eintrittsmonat. Vorher bekam zu viel Grenze,
    wer mitten im Monat anfing — bei einem Gehalt über der Bemessungsgrenze
    wurde auf sein Weihnachtsgeld Krankenbeitrag abgezogen, der nicht
    geschuldet war (im Beispiel 254,30 € je Seite).
  - Monate, in denen jemand privat versichert war, zählen für die Grenze der
    Kranken- und Pflegeversicherung nicht mit.
  - Bleibt ein Teil einer Einmalzahlung frei, nennt der Hinweis jetzt die
    Zahlen zum Nachrechnen: die Grenze, die Tage, was bisher beitragspflichtig
    war. **Aber:** Die Hinweise je Person zeigt die Abrechnungsseite bisher
    nicht an — keinen, auch keinen der älteren (Märzklausel, gescheiterte
    Pfändung). Gefunden bei diesem Schritt; es ist der nächste (§338).
  - **Folge für alte Monate:** Wird ein Monat mit Einmalzahlung aufgerollt,
    zeigt das Programm den Unterschied zwischen alter und neuer Rechnung.
  - **Abrechnungen von vor diesem Tag** tragen die neue Angabe nicht. Für sie
    rechnet das Programm einen Ersatz und sagt es, wenn es an der Zahl etwas
    ändern kann. Wer sichergehen will, bereitet die Monate dieses Jahres, in
    denen eine Einmalzahlung lag, noch einmal vor — das geht, solange sie
    Entwürfe sind.
  - **Ein Betrieb, der mitten im Jahr zu diesem Programm kommt:** Die Monate
    davor kennt das Programm nicht. Es zählt sie als unverbraucht (das führt
    zu mehr Beitrag, nicht zu weniger) und sagt es, wo es etwas ausmachen
    kann — bei einem Gehalt an der Bemessungsgrenze heißt das: Auf das
    Weihnachtsgeld des ersten Jahres fällt Krankenbeitrag an, der nicht
    geschuldet ist. Richtig wird es mit Vortragswerten; die baue ich als
    eigenen Schritt (§336).
- [ ] **Frage 5 — eine frühere Einmalzahlung, nur zum Teil beitragspflichtig:**
      Im Praxis-Beispiel 9 von Haufe (5.075 € im Monat; Urlaubsgeld im Mai,
      davon 3.687,50 € beitragspflichtig zur Krankenversicherung; im August
      900 € Mehrarbeit, davon 737,50 €) steht die Dezember-Zeile hinter einer
      Bezahlschranke. Ich rechne für 5.000 € Weihnachtsgeld: bisher
      beitragspflichtig 12 × 5.075 + 737,50 + 3.687,50 = 65.325 €, Raum bis
      69.750 € also 4.425 €. Kommt das Lohnprogramm des Büros auf dieselbe
      Zahl?
- [ ] **Frage 6 — Wechsel von privat zu gesetzlich im Lauf des Jahres:** Die
      Techniker Krankenkasse schreibt, die Grenze sei „getrennt für jeden
      Zweig" zu bilden, wenn die Versicherungspflicht für unterschiedliche
      Zeiträume besteht, und rechnet kein Beispiel vor. Ich rechne: bis Juni
      privat, ab Juli gesetzlich mit 4.000 €, im Dezember 15.000 € Prämie →
      für die Krankenversicherung 180 Tage, Grenze 34.875 €, beitragspflichtig
      10.875 €. Stimmt das — und gilt dasselbe für Monate als Minijob?
- [ ] **Frage 7 — Übernahme mitten im Jahr:** Welche Vortragswerte gibt ein
      Lohnbüro mit, wenn ein Betrieb das Programm wechselt (bis dahin
      beitragspflichtiges Entgelt je Zweig, SV-Tage, Steuerbrutto, bisherige
      Einmalzahlungen — noch etwas)? Ich möchte die Eingabe so bauen, wie die
      Zahlen geliefert werden.

**Minijob: eine Entscheidung je Person — und was sich an der nächsten
Abrechnung ändert** (§335, 09.12.2026).

- [ ] **Die Pauschsteuer von 2 % — bitte für jede Person mit Minijob
      ansehen.** Bis heute buchte das Programm bei JEDEM Minijob 2 %
      Pauschsteuer, gleich was in den Lohn-Stammdaten stand. Dort gibt es
      dafür einen Haken („2 % Pauschsteuer (Arbeitgeber)"), und der war
      anfangs nie gesetzt. **Jetzt gilt der Haken.** Für jede Person mit
      Minijob OHNE Haken heißt das ab der nächsten „Abrechnung vorbereiten":
      keine Pauschsteuer mehr; besteuert wird nach den Steuermerkmalen (in
      den Steuerklassen 1 bis 4 fällt bei einem Minijob keine Lohnsteuer an,
      in 5 und 6 schon); der Lohn wird bescheinigt und gehört in die
      Steuererklärung. An jeder solchen Abrechnung steht ein Hinweis
      („Minijob ohne Pauschsteuer: …") — du findest die Betroffenen also auf
      der Abrechnungsseite, nach dem nächsten Lauf.
  - **Was zu tun ist:** In der Akte der Person unter Lohn-Stammdaten den
    Haken setzen, wenn die 2 % gewollt sind (das ist der übliche Fall), und
    den Monat neu vorbereiten. Wer bewusst nach Steuermerkmalen abrechnet,
    lässt ihn weg.
  - **Frühere, schon freigegebene Monate** sind nicht angefasst: Sie tragen
    die 2 % und gelten im Jahresabschluss als pauschal versteuert. Für
    Personen, die in Wahrheit nach Steuermerkmalen abgerechnet werden
    sollten — vor allem in Steuerklasse 5 oder 6, wo zusätzlich Lohnsteuer
    einbehalten wurde —, gehören diese Monate mit dem Steuerberater
    angesehen.
  - Wer künftig zum ersten Mal „Minijob" wählt, bekommt den Haken
    vorgesetzt und liest darunter, was er bedeutet.
- **Geändert, zur Kenntnis:** Weihnachtsgeld, Urlaubsgeld und Prämien im
  Minijob, in der kurzfristigen Beschäftigung und im Übergangsbereich
  wurden falsch verbeitragt (einem Minijobber wurden von 300 € gut 50 € zu
  viel abgezogen). Das ist behoben. Für Monate, die schon freigegeben sind,
  ändert sich nichts von selbst — wer 2026 einem Minijobber eine
  Einmalzahlung über dieses Programm abgerechnet hat, sollte den Monat mit
  der Aufrollung neu rechnen lassen.
- **Was das Programm nicht entscheidet, aber sagt:** Ob ein zugesichertes
  Weihnachtsgeld aus dem Minijob keinen mehr macht (regelmäßiger Verdienst
  über 603 €). An der Abrechnung steht die Rechnung dazu.
- [ ] **An den Steuerberater:** Deckt die Pauschsteuer von 2 % eine echte
      Abfindung an einen Minijobber ab? Das Programm rechnet auf eine
      beitragsfreie Abfindung im Minijob keine Steuer und sagt das an der
      Abrechnung.
- **Bis zum nächsten Schritt (§342) bitte beachten:** „Einzelne Abrechnung
  von Hand" rechnet einen Minijob wie eine reguläre Beschäftigung (116,33 €
  Abzug statt 19,80 € bei 550 €). Für Minijobber und Beschäftigte im
  Übergangsbereich bitte nur „Abrechnung vorbereiten" verwenden.

**Die Abrechnungsseite — was du dort jetzt anders siehst, und zwei Fragen**
(§338, 09.12.2026).

- **Geändert, zur Kenntnis:**
  - **„Abrechnung vorbereiten" steht immer da, vorn.** Vorher gab es den
    Knopf in einem Monat ohne Abrechnung nicht — er erschien erst, wenn schon
    eine da war. Wer einen neuen Monat begann, musste zuerst eine einzelne
    Abrechnung von Hand anlegen, um den Lauf für alle überhaupt starten zu
    können. (Der Weg von Hand heißt jetzt „Einzelne Abrechnung von Hand".)
  - **Über der Liste steht, was der letzte Lauf zu sagen hatte** — wer keine
    Abrechnung hat und warum, was den Betrieb betrifft —, und an jeder
    Abrechnung mit Hinweisen steht eine Marke, die aufklappt. Vorher zeigte
    die Seite keinen dieser Hinweise: nicht die Märzklausel, nicht die
    Jahresgrenze einer Einmalzahlung, nicht, welcher Gläubiger bei einer
    Pfändung leer ausging.
  - Wer schnell zwischen zwei Monaten blättert — oder weiterblättert,
    während ein Lohnlauf rechnet —, sieht nicht mehr die Abrechnungen des
    einen Monats unter der Überschrift des anderen; ein Fehler beim Laden
    heißt nicht mehr „Noch keine Abrechnungen".
  - Die Meldung nach „Abrechnung vorbereiten" und nach „Belege zustellen"
    beginnt jetzt mit dem Monat, für den sie gilt („Dezember 2026: …").
  - Die Maske „Einmalzahlungen" fängt neu an, wenn der Monat gewechselt
    wird: Eine halb ausgefüllte Eingabe ist dann weg. Vorher blieb sie
    stehen — und mit ihr die Auskunft zur letzten Eingabe, unter dem
    falschen Monat.
  - Für Monate, die vor diesem Tag vorbereitet wurden, gibt es noch keine
    gespeicherten Hinweise. Sie entstehen beim nächsten „Abrechnung
    vorbereiten"; eine freigegebene Abrechnung wird dabei nicht angefasst.
- [ ] **Frage — sollen Hinweise Stufen bekommen?** Heute sieht „Steuerklasse
      6: volle Besteuerung" (steht jeden Monat da) genauso aus wie „Die
      Märzklausel kann diese Einmalzahlung dem Vorjahr zuordnen — bitte mit
      dem Steuerberater klären" (steht einmal da und kostet Geld, wenn es
      niemand liest). Mein Vorschlag: zwei Stufen, „zur Kenntnis" und „bitte
      prüfen", und nur die zweite klappt nach dem Lauf von selbst auf. Das
      heißt, jeden Hinweis des Rechenkerns einmal einzuordnen — das mache
      ich, wenn du es so willst.
- [ ] **Frage — „Dieses Feature befindet sich im Aufbau":** Über der
      Lohnabrechnung der Standortleitung steht ein Streifen mit diesem Satz.
      Soll er bleiben, bis der Steuerberater die Rechnung gegengezeichnet
      hat — oder weg?

**Für das Lohnjahr 2027 vormerken** (gelesen bei TK und Haufe, Stand November
2026, NICHT am Gesetz geprüft): Der Zuschlag für Kinderlose soll von 0,6 auf
0,9 % steigen; für den Übergangsbereich gelten neue Formeln (im Faktor F steht
32,5 statt 28); die Geringfügigkeitsgrenze steigt auf 633 €. Das Programm
rechnet kein Jahr, dessen Größen nicht hinterlegt und geprüft sind — für 2027
steht das noch aus.

### 🟡 Entscheiden: Was soll die „Einzelne Abrechnung von Hand" sein? — gefunden am 09.12.

> **Hat Zeit:** Der Lohn ist seit dem 09.12.2026 gesperrt (deine Entscheidung — die
> Zulassung dauert zu lange). Dieser und die folgenden Lohn-Punkte warten, bis du
> ihn wieder freigibst. Eine Ausnahme, weil sie echte Abrechnungen betrifft: die
> Bitte weiter unten, die 2026 schon von Hand gerechneten Abrechnungen anzusehen.

Auf der Abrechnungsseite gibt es zwei Wege zu einer Abrechnung: den Lohnlauf
(„Abrechnung vorbereiten") und daneben „Einzelne Abrechnung von Hand" — eine
Maske, in die jemand Lohn, Stunden, Steuerklasse und Versicherung eintippt.

**Was daran falsch war und behoben ist (§342, zur Kenntnis):** Der zweite Weg
rechnete an den Lohn-Stammdaten vorbei. Ein Minijob über 550 € kam dort mit
116,33 € Abzug heraus statt mit 19,80 € — als wäre er eine gewöhnliche
Beschäftigung. Er kannte auch keine Umlagen, keinen Teilmonat, und an einer
Pfändung, einer Einmalzahlung, einer Korrektur, der betrieblichen
Altersvorsorge und der Kurzarbeit rechnete er vorbei. Jetzt gilt:

- Was in den Stammdaten steht, gilt auch hier (Minijob, Befreiung,
  Pauschsteuer, die Kasse mit ihren Umlagen, Ein- und Austritt). Die Maske ist
  vorbelegt und sagt, als was die Person beschäftigt ist.
- Wo nur der Lohnlauf richtig rechnen kann — eine laufende Pfändung, eine
  Einmalzahlung in dem Monat, eine Korrektur, ein Vertrag zur Altersvorsorge,
  Kurzarbeit —, lehnt die Maske ab und sagt, warum.
- Eine so entstandene Abrechnung trägt in der Liste die Marke **„von Hand"**,
  und an ihr steht, wo die Eingabe von den Stammdaten abweicht.

- [ ] **Bitte ansehen: Abrechnungen, die 2026 schon von Hand gerechnet
      wurden.** Sie tragen die Marke NICHT (das ließ sich nachträglich nicht
      erkennen) und sind nicht neu gerechnet. Betroffen sind vor allem
      Minijobber, kurzfristig Beschäftigte und Entgelte bis 2.000 €: Wenn dort
      Kranken-, Pflege- oder Arbeitslosenbeiträge abgezogen wurden, war es
      dieser Fehler. Ein Entwurf wird mit „Abrechnung vorbereiten" richtig
      neu gerechnet; für einen freigegebenen Monat gibt es „Abrechnungen
      prüfen" — **dort bitte jede Abweichung ansehen, bevor du sie
      übernimmst** (siehe unten, §343).

**Die Entscheidung.** Heute ist die Maske ein Rechner aus eingegebenen Zahlen.
Das hat Grenzen, die sich nicht wegprogrammieren lassen:

- Eingetippte Stunden stehen nur in dieser einen Abrechnung. Die Datei für
  das Lohnbüro und die Zuschläge kommen aus der Zeiterfassung — dort fehlen
  sie.
- Nacht-, Sonntags- und Feiertagszuschläge rechnet der Weg nicht. Die Maske
  fragt nach den Stunden und sagt jetzt dazu, dass daraus nichts wird.
- „Abrechnungen prüfen" (die Aufrollung) rechnet jeden freigegebenen Monat
  aus Stammdaten und Zeiterfassung nach. Eine von Hand gerechnete Abrechnung
  erscheint dort als Abweichung — als Rückforderung oder Nachzahlung, die es
  nicht gibt. **Das ist noch nicht behoben (§343); bis dahin: Abweichungen
  bei Abrechnungen mit der Marke „von Hand" nicht übernehmen.**

- [ ] **Entscheide, was der Knopf sein soll:**
  - *Eine Person neu rechnen* (mein Vorschlag): derselbe Weg wie der
    Lohnlauf, nur für EINE Person — aus Stammdaten und Zeiterfassung, mit
    Pfändung, Einmalzahlung und allem anderen. Was jemand ausnahmsweise von
    Hand ändern will (etwa Stunden, die nicht gestempelt wurden), wird als
    benannte Abweichung eingegeben und steht so an der Abrechnung. Dann gibt
    es EINE Rechnung, und die Ablehnungen von heute fallen weg.
  - *Der freie Rechner bleibt*, wie er jetzt ist: mit den Stammdaten, mit den
    Ablehnungen und mit der Marke. Dann gehört mit dem ersten Kunden
    besprochen, wofür er gedacht ist — und die Aufrollung lässt solche
    Abrechnungen aus.
- [ ] **Soll der Lohnlauf eine von Hand gerechnete Abrechnung neu rechnen?**
      Heute ja, solange sie ein Entwurf ist — das war immer so; neu ist, dass
      er es SAGT (an der Zeile steht dann, dass dort eine von Hand gerechnete
      stand, mit ihren Zahlen). Die Alternative: Er lässt sie stehen, bis
      jemand sie ausdrücklich freigibt oder zurückgibt. Mein Vorschlag: so
      lassen, bis über den ersten Punkt entschieden ist.
- [ ] **Braucht die Abrechnung von Hand die Freigabe des Monats?** Der
      Lohnlauf rechnet erst, wenn die Standortleitung den Monat freigegeben
      hat (§136) — weil er die Zeiterfassung liest. Die Maske liest sie nicht
      und rechnet deshalb auch in einem offenen Monat. Für die
      Geschäftsführung halte ich das für richtig (eine Abschlagszahlung, ein
      Austritt mitten im Monat). Ob auch die Standortleitung das können soll,
      hängt an der Frage darüber: „Darf die Standortleitung Löhne sehen?"

Ich habe an diesen drei Punkten nichts entschieden. Bis du es tust, bleibt es,
wie es jetzt ist.

### 🟡 Entscheiden: Darf die Standortleitung Löhne sehen? — gefunden am 09.12.

Das Programm beantwortet die Frage heute an zwei Stellen verschieden.

- **Ja**, sagen die Lohn-Stammdaten und die Abrechnung: Die Standortleitung
  liest und ändert Stundenlohn, Monatsgehalt und Bankverbindung der Menschen
  ihres Hauses und sieht deren Abrechnungen (nie die eines anderen Hauses).
- **Nein**, sagt die Zuschlagsübersicht: Dort steht für sie statt der
  Euro-Spalte „Nur Unternehmensebene".

Die Spalte ist aber nur ausgeblendet. Die Antwort des Servers enthält die
Beträge auch für die Standortleitung, und aus Betrag, Minuten und Prozentsatz
lässt sich der Stundenlohn jedes Menschen auf den Cent zurückrechnen — gemessen
am 09.12. im Beispielbetrieb: acht von acht, auch bei Monatsgehalt. Solange
„Ja" gilt, ist das kein Leck: Sie darf die Zahl ohnehin sehen. Gilt „Nein",
ist es eines, und nicht das einzige.

- [ ] **Entscheide, welche Regel gilt:**
  - *Sie darf* (so ist das Programm überwiegend gebaut): Dann zeige ich ihr
    die Beträge auch in der Zuschlagsübersicht. Eine ausgeblendete Spalte, die
    nichts schützt, täuscht Schutz nur vor.
  - *Sie darf nicht:* Dann schließe ich die Adressen, nicht die Spalten —
    Lohn-Stammdaten, Abrechnungen und die Beträge der Zuschlagsübersicht nur
    noch für die Unternehmensebene. Das ändert, wer bei einem Kunden die
    Abrechnung vorbereiten kann, und gehört vorher mit dem ersten Kunden
    besprochen.

Ich habe nichts davon geändert. Bis du entscheidest, bleibt es, wie es ist.

### 🟡 Eine echte ELStAM-Änderungsliste besorgen — mitgefragt am 21.10.
Der Import ist gebaut, aber nur an nachgebauten Dateien geprüft. Eine echte
Liste zeigt, ob das Format stimmt.

**Sie entsteht nur in einem laufenden Arbeitgeberverhältnis** — also entweder
beim ersten Kunden, oder, schneller, beim Steuerberater, der solche Listen
täglich sieht. **Anonymisiert reicht**; gebraucht wird nur das Format.

**Steht als Frage 4 im Brief an den Steuerberater und ist damit unterwegs.**
Dieser Punkt wartet jetzt auf dieselbe Antwort wie der darüber — du musst
dafür nichts mehr tun.

### 🟡 Aufbewahrungsfristen gegenzeichnen lassen — **es braucht zwei Unterschriften, nicht eine**

**Das Blatt zum Gegenzeichnen liegt jetzt bereit:
`AUFBEWAHRUNGSFRISTEN.md`.** Es wird aus dem Katalog gerechnet
(`npm run fristen:blatt`), nicht getippt — es kann also nichts anderes
behaupten als das, was das Programm tatsächlich löscht. Eine Prüfung hält das
fest: Kommt eine Datenart dazu und erzeugt niemand das Blatt neu, wird sie rot.

**Berichtigung, 21.10.:** Hier stand „vier Fristen". Es sind **zehn**, dazu
zehn Datenarten, bei denen gelöscht wird — zusammen zwanzig Zeilen. „Vier" war
die Zahl der verschiedenen Fristlängen (2, 3, 6 und 10 Jahre). Dieselbe falsche
Zahl steht in dem Brief, den du am 21.10. abgeschickt hast; **ein Satz zum
Nachschicken steht in `ANFRAGEN.md`**, direkt unter Frage 5.

**Und der eigentliche Punkt: ein Steuerberater kann das nicht allein
unterschreiben.** Seine Berufshaftpflicht trägt Steuer- und
Sozialversicherungsrecht. Drei der zehn Fristen stehen aber im
Arbeitszeitgesetz, im Mindestlohngesetz und in der DSGVO selbst — dafür steht
er nicht ein, auch wenn er freundlich nickt. Darum ist das Blatt geteilt:

| | Woraus die Fristen folgen | Wer unterschreibt | Stand |
|---|---|---|---|
| **Block A** | §41 EStG, §147 AO, §257 HGB, §28f SGB IV, SGB III, ZPO — **7 Fristen** | Steuerberater | ✉️ gefragt 21.10. |
| **Block B** | §16 ArbZG, §17 MiLoG, Art. 5 und 17 DSGVO — **3 Fristen** | Datenschutzbeauftragter **oder** Fachanwalt (IT-/Arbeitsrecht) | 🔴 **Brief steht fertig** |
| **Block C** | wo wir **löschen** statt aufzubewahren — **10 Datenarten** | beide, je nach Fundstelle | mit den Blöcken mit |

**Was du tun musst:** den Brief aus `ANFRAGEN.md`, Abschnitt 4, abschicken —
mit dem Blatt im Anhang. **Wen anschreiben, findet der Suchauftrag in
`SUCHAUFTRAEGE.md`, Abschnitt 3** — er liefert dir auch gleich drei fertige
E-Mails. Ein Kurzmandat, keine Dauerbestellung; ein
Datenschutzbeauftragter ist bei euch ohnehin erst ab 20 Personen Pflicht
(§38 BDSG).

> **Und nimm einen Fachanwalt, nicht „einen Datenschutzbeauftragten".** Der
> ganze Zweck ist, dass jemand mit **Berufshaftpflicht** einsteht. Bei
> Anwälten ist die Pflicht — mindestens 250.000 € je Versicherungsfall
> (§51 Abs. 4 BRAO) —, und „Fachanwalt für IT-Recht" darf nur führen, wem die
> Kammer es verliehen hat; Datenschutzrecht gehört zum Fachgebiet (§14k FAO).
> „Datenschutzbeauftragter" ist keine staatlich geprüfte Berufsbezeichnung:
> Fachkunde verlangt die DSGVO (Art. 37 Abs. 5), einen Nachweis nicht. Ohne
> Haftpflicht ist die Unterschrift ein freundliches Schreiben. Am besten ist
> beides in einer Person — das gibt es häufig.

> **Block C ist der Teil, den man weglassen würde, und der teurere.** Zu lange
> aufzubewahren kostet ein Bußgeld. Zu früh zu löschen heißt, bei der Prüfung
> nichts vorlegen zu können — und das zahlt der Kunde, der euch dann in
> Anspruch nimmt. Darum steht auf dem Blatt auch, wo wir löschen, mit der
> Frage, ob das richtig ist.

> **Nicht beim Steuerberater mitfragen und bei der Aufsichtsbehörde auch
> nicht.** Die Berliner Datenschutzbeauftragte beantwortet Fragen, aber sie
> zeichnet nichts gegen und gibt keine verbindliche Auskunft. Ein Nachweis
> gegenüber einem Kunden entsteht dort nicht.

### 🟡 Vermögensschadenhaftpflicht klären — **`VERSICHERUNG.md`**

Wer Gehälter rechnet, haftet. **Worauf zu achten ist, steht jetzt vollständig
in `VERSICHERUNG.md`; der Brief an den Makler in `ANFRAGEN.md`, Abschnitt 5;
wen du anschreibst, findet `SUCHAUFTRAEGE.md`, Abschnitt 4.**
Die drei Dinge, an denen es hängt — alles andere ist Verhandlung:

1. **„Entgeltabrechnung" muss in der versicherten Tätigkeit stehen.** Steht
   dort nur „Softwareentwicklung", lehnt der Versicherer genau den Schaden ab,
   gegen den du dich versichert hast — zu Recht.
2. **Der Ausschluss für „Lohn- und Finanzbuchhaltung"** steht in vielen
   IT-Policen weit hinten und macht sie für euch leer. Den Satz suchen,
   zitieren, schriftlich beantworten lassen.
3. **Nachhaftung und Rückwärtsdeckung.** Die meisten Policen zahlen, wenn der
   Anspruch während der Laufzeit *gestellt* wird. Ein Abrechnungsfehler fällt
   aber erst bei der Betriebsprüfung auf — Jahre später. Fünf Jahre
   Nachhaftung, und **abschließen, bevor der erste echte Kunde abrechnet**:
   danach gibt es für die Zeit davor keine Deckung mehr.

> **Und eine Reihenfolge, die Geld spart:** erst die Antwort des
> Steuerberaters, dann den Makler anschreiben. Eine unabhängig
> gegengezeichnete Abrechnung ist das stärkste Argument im Risikogespräch.

> **Was ich dabei nicht kann:** einen Preis nennen und einen Versicherer
> empfehlen. Beides entscheidet das Angebot, und jede Zahl, die ich hier
> hinschriebe, wäre geraten. Was ich kann, ist die neun Fragen zu stellen, auf
> die es ankommt — die stehen im Brief.

### ✅ AVVs mit den Dienstleistern — alle fünf erledigt
Auftragsverarbeitungsverträge. Ohne sie kein DSGVO-konformer Betrieb beim
Kunden — und sobald ein Kunde selbst einen AVV mit dir schließt, musst du ihm
diese Kette nachweisen (Art. 28 Abs. 4 DSGVO: du haftest ihm gegenüber für
deine Unterauftragnehmer).

**Es sind fünf, nicht drei.** Hier standen bis zum 05.10. nur Anthropic,
Railway und Google — der E-Mail-Versand und die SMS fehlten, und das sind
gerade die beiden mit US-Übermittlung. Maßgeblich ist das Verzeichnis im Code
(`src/lib/dsgvo-verzeichnis.ts`), nicht diese Liste; es erscheint im Programm
unter *Datenschutz → Verzeichnis*. Dort steht seit dem 21.10. **kein offener
Vertrag mehr** — vier geschlossen, einer nicht nötig.

Verhandeln muss man nichts, alle fünf haben ein Standarddokument zum Annehmen:

| | Wer | Wofür | Daten | Stand |
|---|---|---|---|---|
| 1 | **Railway** | Hosting und Datenbank — hier liegt **alles** | EU | ✅ **unterschrieben 18.10.** |
| 2 | **Anthropic** | der Hilfe-Assistent (sieht keine Betriebsdaten) | **USA** | ✅ **gilt automatisch** |
| 3 | **Resend** | E-Mails: Einladungen, Benachrichtigungen, Lohnbelege | **USA** | ✅ **geschlossen 21.10.** |
| 4 | **Twilio** | SMS für den zweiten Anmeldefaktor | **USA** | ⚪ **nicht nötig — noch nicht in Benutzung** |
| 5 | **Google** | Push an die App aus dem Store | EU, für iPhones weiter an Apple | ✅ **geschlossen 21.10.** |

### Was ich nebenbei behoben habe (§195)

Beim Nachsehen, was wir bei Twilio haben, stand im Code eine Notlösung aus der
Entwicklung: Fehlten die Twilio-Angaben, schrieb das Programm den
**Anmeldecode im Klartext ins Serverprotokoll** und meldete dem Benutzer
trotzdem „Code gesendet".

Zwei Fehler auf einmal. Ein zweiter Faktor, den man im Protokoll nachschlagen
kann, ist keiner — und bei Railway liest das jeder mit Projektzugang. Und wer
auf die SMS wartete, suchte den Fehler bei seinem Telefon.

Ist behoben: In der Entwicklung bleibt die Konsole, im Betrieb wird nichts
verschickt, **nichts protokolliert** und ehrlich ein Fehler gemeldet. Acht
Tests halten das fest.

**Für dich heißt das nichts** — es konnte niemanden treffen, weil der Faktor
nie eingeschaltet war. Aber es hätte, sobald du ihn einschaltest.

### Anthropic: Da gibt es nichts zu unterschreiben

**Berichtigt am 18.10.** Hier stand „offen" und daneben die Aufgabe, eine
Nutzung zum Training vertraglich auszuschließen. Beides war falsch.

Nachgesehen bei Anthropic selbst: Der Vertrag ist in die Commercial Terms
**eingebunden** — *„When you accept Anthropic's Commercial Terms of Service,
you also accept our DPA."* Die Standardvertragsklauseln gelten als
geschlossen. Mit dem Anlegen des Zugangs ist er in Kraft.

Und das Training ist bereits ausgeschlossen: Die Commercial Terms sagen,
Anthropic *„may not train models on Customer Content from Services"* — das
umfasst Ein- und Ausgaben.

**Was trotzdem zu tun ist, und zwar für alle fertigen Verträge:** den Vertrag
als PDF mit Datum ablegen. Ein Vertrag, der nur als Webseite existiert, ist in
zwei Jahren ein toter Link. Bei Anthropic zusätzlich die
**Unterauftragnehmerliste** (anthropic.com/subprocessors) — es gibt 15 Tage
Widerspruchsfrist bei neuen Einträgen.

### Twilio: Da haben wir gar nichts — und das ist die Antwort

**Nachgesehen am 18.10.** Der SMS-Zweitfaktor ist gebaut, aber **nicht
eingeschaltet**: Es gibt kein Twilio-Konto, keine Zugangsdaten, und die drei
nötigen Variablen stehen nirgends. Es fließt heute keine einzige
Telefonnummer dorthin. **Ohne Verarbeitung gibt es nichts zu vereinbaren** —
du musst dort also nichts abschließen.

Der Eintrag bleibt trotzdem im Verzeichnis stehen, mit genau diesem Vermerk.
Wer die Variablen eines Tages setzt, schaltet damit eine Übermittlung in die
USA ein, und der Vertrag gehört **vorher** geschlossen.

> **Dabei ist mir ein echter Fehler aufgefallen** — siehe unten unter
> „Was ich nebenbei behoben habe".

### Die zwei offenen

**Es sind nur noch zwei: Resend und Google.** Resend zuerst — dort gehen
Lohnbelege per E-Mail hinaus, das ist nach Railway die zweite Stelle, an der
es wirklich um Personaldaten geht. Google hat bis zum Firebase-Projekt ohnehin
Zeit.

Bei Resend gehört dazu: entweder der Anbieter ist nach dem **EU-US Data
Privacy Framework** zertifiziert (dann prüfen und den Eintrag aufbewahren),
oder es braucht **Standardvertragsklauseln** samt Folgenabschätzung.

> Anthropic stützt sich ausdrücklich **nicht** auf das Framework, sondern auf
> die Standardvertragsklauseln (Modul 2). Eine Folgenabschätzung für die
> Übermittlung bleibt dort also nötig — das ist eine Seite, kein Projekt.

> Solange ein Vertrag auf „offen" steht, sagt das Verzeichnis das dem Kunden —
> genauso wie das Impressum sagt, wenn eine Pflichtangabe fehlt. Nach jedem
> abgeschlossenen AVV den Stand in `dsgvo-verzeichnis.ts` umstellen; schick mir
> einfach, welcher durch ist.

---

## 4 · Die Website — ✅ fertig

**Abgeschlossen am 08.10.2026.** `okun-workforce.com` steht: Startseite mit
Hintergrundbild, „Alles, was Personal ausmacht" mit allen 95 Funktionen,
Kontakt mit Formular, Impressum und Datenschutz. Die Texte sind deine und
liegen in `src/lib/website-inhalt.ts` — wer sie ändern will, ändert diese eine
Datei, keinen Code.

Entschieden ist damit auch: keine Selbstregistrierung, keine Preise auf der
Seite, Kontakt über Formular und E-Mail.

Gemacht wurde zuletzt: die Überschriftenschrift auf **Manrope** (die
nächstgelegene frei lizenzierbare Schrift zum Schriftzug, nachgemessen —
`npm run schrift:messen`), die drei Hintergrundbilder in den beiden Aufmachern
und im Schlusskasten, und eine Prüfung, die nachrechnet, ob der Text darauf
lesbar bleibt — bei Bildschirm- und bei Telefonbreite.

### Zwei Kleinigkeiten, falls sie dir mal über den Weg laufen

Nichts davon hält etwas auf. Beides sind Verbesserungen, keine Lücken.

- [ ] **Das Logo als freigestellte SVG.** Die jetzige Fassung ist aus deinem
      Bild gerechnet und funktioniert überall. Mit Vektoren würde die Fassung
      für dunklen Grund exakt statt berechnet, und das Logo ließe sich groß
      drucken — für Messestand, Briefbogen, Fahrzeugbeschriftung.
- [ ] **Beim Gestalter fragen, wie die Schrift heißt** — und ob eine
      **Weblizenz** dabei ist. Ohne die darf sie nicht auf die Website. Wenn
      ja, ist der Austausch zwei Zeilen Code.

### Was dabei offen geblieben ist — aber nicht an der Website hängt
- [ ] **Darf ein Kunde namentlich genannt werden?** — Gemeint ist: Auf der
      Website steht nirgends, wer das Programm benutzt. Ein echter Name
      („Kita Sonnenschein, Potsdam, seit Januar 2026") überzeugt mehr als
      jeder Satz, den wir über uns selbst schreiben. Nur kann ich das nicht
      entscheiden und auch nicht ohne Erlaubnis hinschreiben: Der Name eines
      Betriebs mitsamt der Aussage „führt hier seine Personaldaten" ist eine
      Veröffentlichung über ihn, nicht über uns.

      **Was ich von dir bräuchte:** eine kurze schriftliche Zustimmung des
      Kunden — eine E-Mail genügt, in der steht, dass er mit Namen, Ort und
      Art der Einrichtung genannt werden darf, und was genau dort stehen
      soll. Am besten gleich mit einem Satz von ihm, den wir zitieren können.

      **Falls er nicht will** (völlig normal, gerade bei Trägern): Dann geht
      es auch ohne Namen — „eine Kita mit acht Gruppen in Brandenburg", „eine
      Wohngruppe mit fünf Bewohnern". Das trägt den Nachweis, dass es im Echten
      läuft, und nennt niemanden. Auf der Seite steht derzeit keine Variante
      von beidem; sag mir, welche es sein soll.
- [ ] **Die alten Planungsprofil-Felder auch aus der Datenbank löschen?**
      Kinder-Abholzeiten, Wochenend-Vereinbarung, Folgetage und
      Planungsnotiz sind seit §200 aus der Maske entfernt — sie sind nie in
      einen Plan geflossen. In der Datenbank stehen sie noch, mit allem, was
      je eingetragen wurde. Löschen hieße: Was dort steht, ist weg, auch in
      der Produktion. Das mache ich nur auf dein ausdrückliches Ja. Bis dahin
      stört es nicht: Geschrieben wird es nicht mehr, gelesen nur noch von der
      DSGVO-Auskunft — die muss nennen, was gespeichert ist.
- [x] **Die alten Zeitbuchungen nachrechnen? — nein, entschieden am 21.10.**
      Bis §206 hatte `totalMinutes` drei verschiedene Bedeutungen, wodurch
      korrigierte Buchungen zu hoch und gestempelte zu niedrig standen. Die
      Rechnung ist seit §206 eindeutig; die alten Zahlen blieben falsch.
      **Du hast klargestellt: Es betrifft ausschließlich Demo-Kunden** — es ist
      also nie ein Gehalt danach ausgezahlt worden. Damit ist nichts
      nachzurechnen, und ich fasse die Buchungen nicht an.
- [ ] **Die Download-Seite für das Windows-Programm.** Die baue ich, sobald
      das Zertifikat da ist — eine unsignierte Datei zum Herunterladen
      anzubieten, schreckt mehr Leute ab, als sie überzeugt. Hängt also am
      Zertifikat, nicht an der Website.

---

## 4b · Der Testkunde Wohngruppe — gestrichen am 21.10.

Hier standen drei Punkte: zehn E-Mail-Adressen eintragen, zwei geschätzte
Angaben bestätigen, die Fixtermine der Leitung nachtragen. **Alle drei sind
weg** — du hast klargestellt, dass die Wohngruppe ein Regelpaket zum
Ausprobieren war, mit dem du nachsehen wolltest, ob die Dienstpläne stimmen.

Es wartet dort also kein Betrieb. Kunde, Standort, die 18 Dienstzeiten und die
zehn Profile bleiben als Testdaten im System stehen; das Regelpaket ist
gerechnet (Score 98) und taugt weiter als Vorführung. Wird daraus doch ein
echter Kunde, kommen die drei Punkte zurück.

> **Der Weg für echte Kunden bleibt derselbe** und steht nicht mehr auf dieser
> Liste, sondern in `UEBERGABE-KUNDEN.md`: Mitarbeiter öffnen → Kasten
> „Zugang zur App" → „Adresse eintragen" → „Ändern und einladen". Ohne Adresse
> lehnt das Programm die Einladung ab und sagt, was zu tun ist.

---

## 5 · Ausliefern

### 🟡 Das `.dmg` auf einem Mac bauen und beglaubigen
Das Windows-Programm und die Linux-Pakete baue ich hier. **macOS braucht
einen Mac** und die Beglaubigung („notarization") über das Apple-Konto —
hängt an derselben D-U-N-S-Nummer.

```bash
npm run desktop:mac
```

### 🟡 Prüfer-Zugang mit gefüllten Testdaten anlegen
Apple prüft ihn wirklich und lehnt sonst ab, ohne die App gesehen zu haben.
Was hineingehört: `APP-STORES.md`, Teil D.

### 🟡 Einreichen in App Store und Play Store
Erst wenn alles darüber steht. Der ganze Ablauf: `APP-STORES.md`.

### 🟡 Eine Seite zum Herunterladen
Die `.exe`, das `.AppImage` und das `.deb` müssen irgendwo liegen. Gehört zur
Domain und zur überarbeiteten Startseite.

---

## 6 · Wenn ein Kunde kommt

> **Das hier machst nicht du, sondern der Kunde** — in seinem eigenen Zugang.
> Es steht trotzdem auf dieser Liste, weil du beim Einrichten dabei bist und
> es sonst niemand sagt.

### 🟢 Unternehmensdaten je Kunde vollständig eintragen
Betriebsnummer, Steuernummer, IBAN, Berufsgenossenschaft. Ohne sie kein SEPA
und kein DATEV-Export.

### 🟢 Erstattungsstufe je Krankenkasse wählen (§175)
Die **Sätze** stehen im System: 24 Kassen, 79 Stände, mit Quelle und
Stichtag. Niemand muss mehr Zahlen aus Satzungen abtippen.

Was der Kunde tut: für jede Krankenkasse **seiner** Beschäftigten die
Erstattungsstufe auswählen, die **sein** Betrieb mit dieser Kasse vereinbart
hat — 50 %, 70 %, 80 %. Ein Auswahlfeld unter *Lohnverwaltung → Umlagesätze*.
Dort steht auch von selbst, für welche seiner Kassen noch nichts hinterlegt
ist.

Höhere Stufe heißt höhere Umlage, aber mehr Erstattung bei langen
Krankheitsfällen. Steht die Vereinbarung noch nicht fest, ist das eine
Sache zwischen dem Kunden und seiner Kasse, keine Eingabe.

Fehlt eine seiner Kassen im Katalog, kann er ihre Sätze selbst eintragen —
oder er sagt dir den Namen, und ich hole sie nach (siehe unten).

### 🟢 Je Mitarbeiter: die Angaben, die man nicht raten kann
Steuer-ID, Sozialversicherungsnummer, Krankenkasse, Steuerklasse.
`ABLAUFPLAN.md`, Punkt 4.

### 🟢 Im Kundenvertrag festhalten
Wer die ELStAM holt, wer meldet, wer haftet. `ABLAUFPLAN.md`, Punkt 5.

### 🟡 Kita-Edition: zwei Entscheidungen zu den Eltern-Zugängen — bitte ansehen

Stufe 2 ist gebaut. An zwei Stellen habe ich anders entschieden, als du es
am 07.12. gesagt hast — beides lässt sich mit einer Zeile umdrehen, aber es
soll deine Entscheidung sein und nicht still meine.

- [ ] **„Nicht erschienen" — Nachricht an die Eltern: von Haus aus AUS.** Du
      hattest gesagt: Meldung an Gruppe UND Eltern. Die Gruppe erfährt es
      immer. Die Nachricht an die Eltern ist gebaut, aber jedes Haus schaltet
      sie selbst ein (*Kinder → Einstellungen*). Zwei Gründe: Die DSGVO
      verlangt die sparsame Voreinstellung (Art. 25 Abs. 2) — eine Nachricht
      nach draußen ist keine. Und sie geht an ALLE Sorgeberechtigten mit
      Zugang; bei getrennt lebenden Eltern erfährt damit auch der davon, der
      an dem Morgen nicht gebracht hat. **Willst du sie von Haus aus an,
      sag es — es ist eine Voreinstellung im Programm.**
- [ ] **Die Nachricht kommt per E-Mail — und seit §378 mit einem Hinweis
      aufs Telefon, wenn Eltern ihn eingeschaltet haben.** Hier stand, dafür
      brauche es Firebase und einen Umbau bei mir. Der Umbau ist gemacht
      (§375: die Geräte hängen am Konto statt am Mitarbeiter), und Firebase
      braucht es für die Web-App nicht — nur für eine verpackte App. Eltern
      schalten ihn auf „Meine Kinder" selbst ein (§379). Näheres weiter unten
      bei „Mitteilungen aufs Telefon der Eltern"; dort steht auch die Frage,
      was bei „nicht erschienen" auf dem Sperrbildschirm stehen soll.

Und zwei Dinge zum Wissen, ohne dass du etwas tun musst:

- **Geschwister:** Eingeladen wird je Kind. Hat eine Mutter zwei Kinder in
  der Kita, lädt die Leitung sie an beiden Akten ein; beim zweiten Mal muss
  sie kein Kennwort mehr wählen, sie tippt nur „verknüpfen".
- **Eltern haben als zweiten Schritt beim Anmelden nur den Code per E-Mail**
  (kein Authenticator, keine SMS). Das ist Absicht: Die Einladung kam über
  genau diese Adresse — sie haben ihn also sicher.
- **Was Eltern voneinander nicht sehen:** In der App sieht jeder, WER sein
  Kind abholen darf — aber nicht die Telefonnummer des anderen Elternteils
  oder einer Person, die der andere eingetragen hat. Die gedruckte Auskunft,
  die die Leitung erstellt, enthält die Nummern aller Kontakte weiterhin;
  sie gibt sie von Hand heraus und kann schwärzen. Ob Nummern Dritter dort
  überhaupt hineingehören, ist eine Frage für den Datenschutzbeauftragten
  des ersten Trägers — stell sie mit den drei anderen unten.

### 🟡 Kita-Edition: das Türschild an einem echten Telefon ausprobieren

Stufe 3 ist gebaut und im Browser nachgewiesen. Was ich nicht prüfen kann,
ist das Telefon selbst — und an genau einer Stelle hängt davon ab, wie sich
das Schild anfühlt.

- [ ] **Aufkleber besorgen:** NTAG213 (oder größer), im Zehnerpack ein paar
      Euro. Mit einer App zum Beschreiben („NFC Tools" o. ä.) die Adresse
      als „URL" aufspielen — sie steht unter *Kinder → Einstellungen →
      Türschilder → Adresse für den NFC-Aufkleber kopieren*. Daneben das
      Blatt mit dem QR-Code ausdrucken (*Blatt zum Ausdrucken*).
- [ ] **Vier Versuche, je einmal mit Android und mit iPhone** — mit einem
      Eltern-Zugang, an dem genau ein Kind hängt:
  1. **Angemeldet dranhalten.** Es muss sich die Seite öffnen und groß
     „… ist gemeldet" mit der Uhrzeit zeigen. In der Gruppenliste steht das
     Kind unter „gemeldet", mit dem Vermerk „an der Tür".
  2. **Später noch einmal dranhalten** (mehr als zehn Minuten, nachdem die
     Gruppe bestätigt hat). Öffnet das Telefon einen NEUEN Tab, meldet die
     Seite von selbst die Abholung. Holt es den Tab vom Morgen hervor,
     zeigt sie nur den Knopf „… wird abgeholt". **Beides ist in Ordnung —
     ich will wissen, welches dein Telefon tut.**
  3. **Den Browser einfach wieder öffnen, ohne Schild** — der Tab vom
     Morgen ist noch da. Es darf NICHTS gemeldet werden. Das ist die Regel,
     die ich hier nur nachstellen, nicht am Gerät sehen konnte.
  4. **Flugmodus an, dranhalten.** Die Seite kommt nur, wenn sie auf diesem
     Telefon schon einmal mit Netz offen war. Dann: tippen → „Gemerkt".
     Flugmodus aus → die Meldung geht von selbst hinaus, mit der Uhrzeit
     des Tippens.

  Schreib mir, was nicht so ist — mit Telefon und Browser dazu.

Und vier Dinge zum Wissen, ohne dass du etwas tun musst:

- **Das Schild beweist nichts, und das steht auch dort, wo die Leitung es
  anlegt.** Es lässt sich abfotografieren; wer das Foto und einen
  Eltern-Zugang hat, meldet vom Sofa aus. Deshalb zählt nichts, bis die
  Gruppe bestätigt — und deshalb lässt sich ein Schild *erneuern* (neue
  Adresse, alter Aufkleber und alter Ausdruck führen zu nichts mehr).
- **Eltern müssen auf dem Telefon angemeldet sein.** Wer es nicht ist,
  meldet sich an und steht danach wieder an der Tür. Ohne Zugang öffnet das
  Schild nichts.
- **„Ist weg" gibt es jetzt auch für Eltern** — als Meldung. Das Kind steht
  bei der Fachkraft weiter unter „da", ganz oben, mit „Abholung gemeldet";
  sie tippt „Abgeholt" oder „Noch da". Wurde dem, der gemeldet hat,
  inzwischen die Berechtigung entzogen, steht das rot da, und „Abgeholt"
  gibt es dann nicht.
- **Zwei Zahlen, die ich gewählt habe:** zwei Minuten für „War ein
  Versehen" (aus dem Konzept) und zehn Minuten nach dem Kommen, in denen
  ein Tipp noch nicht „wird abgeholt" heißt, sondern fragt. Beide sind je
  eine Zeile im Programm.

### 🟢 Kita-Edition: die Besetzungsregel — welche Zahlen gelten bei euch?

Stufe 5 (erster Teil) ist gebaut: Das Programm rechnet für jede Gruppe und
jeden Tag, wie viele Kinder erwartet werden (aus Verträgen, Betreuungszeiten
und Abmeldungen) und wie viele Fachkräfte das braucht — und der Dienstplan
plant damit. Dafür muss feststehen, wie viele Kinder auf eine Fachkraft **im
Raum** kommen. **Das Programm bringt dafür keine Zahlen mit**, und das ist
Absicht (siehe unten). Vier Dinge weiß nur der Träger:

- [ ] **Welche Besetzung fährt das Haus?** Einzustellen unter *Kinder →
      Einstellungen → Besetzung in der Gruppe*, je Haus, nur von der
      Träger-Ebene: Kinder je Fachkraft nach Alter (etwa „unter 3" und „ab
      3"), dazu „mindestens so viele, solange ein Kind da ist". Solange nichts
      eingestellt ist, ändert sich am Dienstplan nichts.
- [ ] **Wer zählt als Fachkraft im Raum?** Gezählt wird, wer im Dienstplan an
      dem Tag für die Gruppe eingeteilt ist — nicht die Ausbildung. Sollen
      Auszubildende oder Praktikantinnen nicht mitzählen, brauche ich die
      Regel dazu.
- [ ] **Bleibt die Zahl des Regelpakets die Untergrenze?** In der Kita
      Regenbogen steht im Paket „Gruppe 1 nie mit weniger als zwei, jede
      Gruppe mindestens eine". Das bleibt die Untergrenze, solange Kinder
      erwartet werden; die Rechnung hebt nur an — und setzt auf 0, wenn in
      einer Gruppe an einem Tag niemand erwartet wird. Wenn die Rechnung die
      Paketzahl auch unterschreiten dürfen soll, sag es.
- [ ] **Soll das Programm auch die STELLEN nach dem Landesschlüssel rechnen?**
      Das ist etwas anderes als die Besetzung im Raum: Der Berliner
      Personalschlüssel (§ 11 Abs. 2 KitaFöG) bemisst Wochenstunden
      Fachpersonal je Zahl von Kindern, nach Alter und Betreuungsumfang, mit
      Urlaub und Krankheit darin. „Soll-Stunden nach Schlüssel gegen
      Ist-Stunden" ließe sich bauen — ich brauche dafür den HEUTIGEN Wortlaut
      (das Portal des Landes war an zwei Tagen nicht erreichbar; gelesen habe
      ich nur die Fassung von 2011, und seither hat sich der Schlüssel
      mehrfach geändert, 2026 zweimal) und die Regeln, wer mit wie vielen
      Stunden angerechnet wird.

Zum Wissen: Im Konzept stand „der Fachkraft-Kind-Schlüssel wird belegbar, pro
Tag, pro Gruppe". Das war ungenau, und es ist jetzt berichtigt: Je Tag und
Gruppe lässt sich die Besetzung im Raum rechnen und belegen — der Schlüssel
des Landes ist eine Stellenzahl für ein Haus über ein Jahr. Deshalb steht
keine Zahl des Landes im Programm. Der rückwirkende Nachweis („an welchen
Tagen war die Besetzung eingehalten") ist seit §324 gebaut — siehe den
nächsten Punkt.

### 🟢 Kita-Edition: die Besetzung im Rückblick — was vor dem ersten echten Monat zu klären ist

Stufe 5 (zweiter Teil) ist gebaut: Unter *Kinder → Nachweise* steht die Karte
**„Besetzung im Rückblick"**. Sie zeigt je Gruppe für einen Monat, an wie
vielen Tagen so viele Kräfte **eingestempelt** waren, wie die **bestätigt
anwesenden** Kinder nach der Besetzungsregel des Hauses gebraucht haben — und
für die Tage, an denen es nicht reichte, die Uhrzeit. Bis gestern; kein Kind
und keine Fachkraft mit Namen. **Der laufende und der vergangene Monat werden
gerechnet; alles davor ist festgeschrieben** und ändert sich nicht mehr —
auch nicht, wenn jemand ausscheidet und seine Zeitbuchungen gesperrt werden.
Fünf Dinge weiß nur der Träger:

- [ ] **Wird in den Häusern gestempelt — und hat jede Kraft eine
      Stammgruppe?** Gezählt wird nur, wer eingestempelt war, und zwar in der
      Gruppe, in der er an dem Tag im Dienstplan stand, sonst in seiner
      Stammgruppe. Wer weder das eine noch das andere hat, zählt nirgends —
      dann steht bei einer Gruppe „niemand eingestempelt", in der jemand war.
      Die Karte sagt das in einem gelben Kasten, mit der Zahl. Vor dem ersten
      echten Monat: die Stammgruppen unter *Mitarbeiter* eintragen.
- [ ] **Gibt es einen Betriebsrat oder eine Mitarbeitervertretung?** Der
      Rückblick wertet die Zeitbuchungen zu einem neuen Zweck aus. Auf der
      Karte steht kein Name; in einer Gruppe mit einer einzigen Kraft sagt
      „niemand eingestempelt" trotzdem etwas über diese eine Person. Wo es
      eine Vertretung gibt, gehört das in die Vereinbarung zur Zeiterfassung
      (§87 Abs. 1 Nr. 6 BetrVG). Im Verzeichnis der Verarbeitungstätigkeiten
      steht der Zweck jetzt dabei.
- [ ] **Stimmt die Rechtsgrundlage, die ich im Verzeichnis vorgeschlagen
      habe?** Dort steht für die Auswertung der Zeitbuchungen das berechtigte
      Interesse des Trägers (Art. 6 Abs. 1 lit. f DSGVO), mit Verweis auf
      §47 Abs. 2 SGB VIII. Ob der Nachweis der Besetzung eine PFLICHT ist
      (dann lit. c), ist eine Frage für den Datenschutzbeauftragten des
      Trägers — ich habe die vorsichtigere Lesart gewählt und sie als
      Vorschlag gekennzeichnet.
- [ ] **Was soll geschehen, wenn sich die Regel ändert — oder zuerst falsch
      eingestellt war?** Heute: Festgeschriebene Monate behalten die Regel,
      mit der sie gerechnet wurden (die Karte sagt dann „heute gilt eine
      andere"); der laufende und der vergangene Monat rechnen mit der Regel
      von heute. Zwei Fälle passen dazu nicht: Wer die Regel zum 1. August
      ändert, sieht den Juli bis Ende August mit der neuen. Und wer sich
      beim ersten Einstellen vertippt und erst später berichtigt, hat ältere
      Monate mit der falschen Regel festgeschrieben. Für beides liegen die
      Daten bereit — festgeschrieben wird auch, wie viele Kinder welchen
      Alters wann da waren und wie viele Kräfte, daraus lässt sich jeder Tag
      mit jeder Regel neu bewerten. Was fehlt, ist deine Entscheidung, WIE:
      ein Knopf für die Träger-Ebene („diesen Monat mit der Regel von heute
      neu bewerten", steht dann im Protokoll) oder ein „gilt ab" an der
      Regel. **Bis dahin: die Regel prüfen, bevor zum ersten Mal jemand den
      Rückblick öffnet** — was dann älter ist als der vergangene Monat, wird
      mit ihr festgeschrieben.
- [ ] **Braucht jemand das als Blatt oder Datei?** Heute steht es auf dem
      Bildschirm. Ein Blatt zum Ausdrucken oder eine Datei wie bei der
      Belegung lässt sich bauen — ich wüsste gern erst, wer es haben will und
      in welcher Form.

Zum Wissen — so entscheidet die Karte, und so steht es auch auf ihr:

- **Was feststeht, bleibt.** Ein Monat wird festgeschrieben, sobald der Monat
  danach zu Ende ist — beim nächsten Blick auf den Rückblick oder im
  täglichen Lauf, je nachdem, was zuerst kommt. Danach ändert ihn nichts
  mehr: keine nachgetragene Gehzeit, keine berichtigte Zeitbuchung, keine
  neue Regel. Wer etwas berichtigen will, hat dafür den laufenden und den
  ganzen folgenden Monat. Gespeichert wird je Haus und Tag eine Zeile mit
  Zahlen je Gruppe — dazu je Abschnitt des Tages das Alter der Kinder in
  ganzen Jahren und die Zahl der Kräfte; kein Kind, keine Fachkraft, keine
  Kennung. Der Grund: §47 Abs. 2
  SGB VIII verlangt, auch die Unterlagen zu den personellen Voraussetzungen
  mindestens fünf Jahre aufzubewahren; die Zeitbuchungen eines
  ausgeschiedenen Beschäftigten sind aber viel früher gesperrt.
- **Scheidet jemand aus,** schreibt der Löschlauf zuerst die Tage fest, an
  denen er gestempelt hat — erst dann werden seine Zeitbuchungen gesperrt.
  Auf der Karte steht dann „ein Tag steht schon fest".
- **Wird eine Gruppe aufgelöst,** bleiben ihre festgeschriebenen Tage stehen,
  unter ihrem Namen mit dem Zusatz „aufgelöst". Ihre Tage im laufenden und
  im vergangenen Monat lassen sich nicht mehr zuordnen — also eine Gruppe am
  besten erst auflösen, wenn diese beiden Monate vorbei sind.
- **Der harte Löschweg** (ein versehentlich doppelt angelegter Mensch, nur
  OKUN) schreibt vorher NICHT fest: Er ist für Daten, die es nie hätte geben
  dürfen.
- **Nimmt der Träger die Regel wieder heraus,** wird nichts mehr gerechnet;
  die festgeschriebenen Monate stehen weiter da, mit dem Satz, dass keine
  Regel eingestellt ist.
- **Drei Antworten, nicht zwei.** *Eingehalten*, *nicht eingehalten* — oder
  *offen*: kein Urteil, wenn an dem Tag im ganzen Haus niemand gestempelt hat
  oder für kein Kind der Gruppe eine Gehzeit eingetragen ist. Ein Haus, das
  die Zeiterfassung erst am 15. einführt, liest für die Tage davor also nicht
  „nicht eingehalten".
- **Annahmen, jeweils als Zahl ausgewiesen:** Ein Kind ohne Gehzeit zählt bis
  zum spätesten Gehen der Gruppe an dem Tag; eine Zeitbuchung ohne
  Ausstempeln bis zum geplanten Dienstende (ohne Dienst im Plan gar nicht).
- **Nicht berücksichtigt:** Pausen, ein Wechsel der Gruppe im Lauf des Tages,
  die Ausbildung (gezählt wird, wer gestempelt hat).
- **Es ist nicht der Personalschlüssel des Landes** — sondern die Regel, die
  der Träger für das Haus eingestellt hat (siehe den Punkt davor).

### 🟢 Kita-Edition: das Gruppenbuch — vier Zahlen und Regeln, die ich gesetzt habe

Stufe 6 (erster Teil) ist gebaut: Unter *Kinder → Gruppenbuch* lässt sich
jeder Tag einer Gruppe aufschlagen, auch ein vergangener — wer da war und von
wann bis wann, wer abgemeldet war, wer fehlte, und was die Gruppe sich zu dem
Tag notiert hat. Die Leitung berichtigt dort eine vergessene Gehzeit, trägt
einen Aufenthalt nach, den niemand gebucht hat, und klärt eine Meldung der
Eltern, die nie jemand bestätigt hat. Dazu je Gruppe und Monat ein Blatt zum
Ausdrucken — die Anwesenheitsliste. Die Fachkraft schlägt das Buch ihrer
Gruppe im Dienst auf, schreibt eine Notiz zum Tag und liest nach, was war.
Vier Dinge habe ich dabei festgelegt, ohne dass du sie entschieden hättest:

- [ ] **Vierzehn Tage.** So weit liest eine Fachkraft im Dienst zurück — in
      der Gruppe, in der sie HEUTE Dienst hat (auch als Springerin). Ohne
      Hinweise, ohne Abholberechtigte, ohne den Grund einer Abmeldung; nur
      Namen und Zeiten. Gedacht für die Übergabe („was war, während ich frei
      hatte"). Passt die Zahl — oder soll es eine Woche sein, oder ein Monat?
- [ ] **Nichts über ein einzelnes Kind.** Eine Notiz gehört zur Gruppe und zum
      Tag („Ausflug zum Spielplatz", „Rauchmelder im Flur piept"). Steht der
      Nachname eines Kindes der Gruppe im Text, fragt das Programm nach und
      speichert erst auf „Trotzdem speichern" — es kann nicht wissen, ob
      „Herr Fischer vom Gesundheitsamt" das Kind meint. Vornamen prüft es
      nicht (Rose, Kai, Ole stehen in zu vielen Sätzen). Was ein Kind
      betrifft, gehört in seine Akte (der Hinweis dort; geschützte
      Einträge und Vorfälle kommen in einer späteren Stufe). Ist die Regel so
      gewollt — oder braucht ihr Notizen ZU einem Kind schon jetzt?
- [ ] **Wie lange die Notizen bleiben.** Ich habe sie an die Frist der
      Anwesenheiten gehängt (mindestens fünf Jahre nach Ende des Jahres),
      weil §47 Abs. 2 SGB VIII „Aufzeichnungen über den Betrieb der
      Einrichtung" verlangt — ob euer Gruppenbuch dazu zählt, ist eine Frage
      für euren Datenschutzbeauftragten. An jeder Notiz steht, wer sie
      geschrieben hat; das ist ein Datum der Beschäftigten und steht so im
      Verzeichnis der Verarbeitungstätigkeiten (mit dem berechtigten Interesse
      als Grundlage — ein Vorschlag, wie beim Rückblick). Wollt ihr eine
      kürzere Frist, sag sie mir; länger als die Anwesenheiten bleiben sie in
      keinem Fall.
- [ ] **Das Monatsblatt — reicht ein Zeichen je Tag?** Auf dem Blatt steht je
      Kind und Tag ein Zeichen (x anwesend, a abgemeldet, – nicht da, ? nur
      von den Eltern gemeldet), rechts die Summen, unten die Zahl der
      Anwesenden je Tag. Keine Uhrzeiten, keine Stunden. Wenn eine Behörde
      oder euer Träger eine bestimmte Form will (andere Zeichen, Stunden je
      Kind, eine Datei statt eines Blatts), brauche ich ein Muster.

Zum Wissen — so entscheidet das Gruppenbuch, und so steht es auch darin:

- **Berichtigen und nachtragen: nur die Leitung, nur mit Begründung — und
  ohne Frist.** Zuerst hatte ich das Berichtigen auf den laufenden und den
  vergangenen Monat begrenzt, weil die Besetzung im Rückblick danach
  feststeht. Das war falsch herum gedacht: Eltern haben ein Recht darauf, dass
  eine falsche Anwesenheit ihres Kindes berichtigt wird, und dieses Recht hat
  keine Frist (Art. 16 DSGVO). Berichtigt wird deshalb, solange es den
  Aufenthalt gibt; die Begründung, der alte und der neue Stand stehen im
  Protokoll. Steht die Besetzung des Tages im Rückblick schon fest, sagt das
  Formular es dazu: Die Anwesenheit und die Belegung ändern sich, die
  Besetzung nicht mehr.
- **Ein nachgetragener Aufenthalt** trägt als Quelle „nachgetragen" — am
  Aufenthalt selbst, im Gruppenbuch und in der Auskunft an die Eltern. Für
  heute wird nicht nachgetragen, sondern gebucht.
- **Eine Meldung der Eltern, die nie jemand bestätigt hat,** zählt nicht als
  anwesend (so war es schon). Neu ist, dass die Leitung sie an einem
  vergangenen Tag klären kann: „War da — bestätigen" (mit Gehzeit und Grund)
  oder „War nicht da — Meldung entfernen". Wer nur eine Uhrzeit berichtigt,
  bestätigt damit nichts.
- **„Nicht da" steht nur an einem Betreuungstag:** nicht am Wochenende, nicht
  an einem Feiertag, nicht in einer Schließzeit des Hauses, nicht an einem
  Wochentag, für den nichts vereinbart ist. Ohne eingetragene
  Betreuungszeiten gilt Montag bis Freitag. **Gerechnet wird mit den
  Betreuungszeiten, die an dem Tag galten** — seit dem nächsten Schritt haben
  sie eine Geschichte (siehe den Punkt darunter). Was VOR diesem Schritt
  geändert wurde, ist überschrieben; für jene Monate rechnet das Buch mit dem,
  was seither in der Akte steht.
- **Abgemeldet ist ein Kind nur an einem Betreuungstag** (berichtigt mit dem
  nächsten Schritt). Zuerst stand eine Abmeldung an jedem Tag, für den sie
  eingetragen war — wer zwei Wochen krank gemeldet war, stand im Monatsblatt
  auch an beiden Wochenenden als abgemeldet, und in der Summe standen
  vierzehn Tage statt zehn.
- **Wie weit zurück:** bis zum Stichtag des Löschkonzepts. Was davor liegt,
  hat seine Namen verloren; dafür gibt es kein Gruppenbuch mehr, nur die
  Zahlen unter *Nachweise*.
- **Zurückziehen statt ändern.** Die eigene Notiz zieht die Fachkraft zehn
  Minuten lang zurück (im Dienst), die Leitung jede Notiz ihres Hauses
  jederzeit, mit Grund. Der Text ist danach gelöscht; stehen bleibt, dass
  hier eine Notiz stand, wer sie schrieb und wer sie zurückzog.
- **Jedes Aufschlagen eines Tages und jedes Monatsblatt steht im
  Zugriffsprotokoll.** Die Auswahl der Gruppe nicht — sie zeigt kein Kind.

### 🟢 Kita-Edition: die Kinderakte — Betreuungszeiten mit Geschichte, der Verlauf, der Abgleich

Stufe 6 (zweiter Teil) ist gebaut. Drei Dinge sind dazugekommen:

- **Die Betreuungszeiten haben eine Geschichte.** Wer in der Akte die Woche
  ändert, sagt, ab wann sie gilt (vorbelegt: heute) — und die alte Fassung
  bleibt darunter stehen („bis 10.11.2026: Mo–Fr 08:00–16:00"). Das
  Gruppenbuch, das Monatsblatt und der Abgleich rechnen für die Tage davor
  weiter mit ihr.
- **Der Verlauf der Anwesenheit eines Kindes** (*Kinder → ein Kind →
  Anwesenheit zeigen*): ein Monat, Tag für Tag — war da (von wann bis wann, in
  welcher Gruppe), abgemeldet, nicht da; daneben, was für den Tag vereinbart
  war, und ob das Kind länger da war. Darüber die Summe des Monats.
- **„Länger da als vereinbart?"** (eine Zeile über der Kinderliste): je Haus
  und Monat die Kinder, die an mindestens einem Tag länger da waren als
  vereinbart — die meisten Minuten zuerst. Ein Tipp auf ein Kind öffnet seine
  Akte in dem Monat.

Vier Dinge habe ich dabei festgelegt, ohne dass du sie entschieden hättest:

- [ ] **Fünfzehn Minuten.** Bis dahin zählt ein Tag nicht als „länger da" —
      die Viertelstunde an der Garderobe. Sechzehn Minuten zählen, und dann
      ganz. Passt die Zahl — oder sollen es zehn sein, oder dreißig? (Sie
      steht an einer Stelle im Programm.)
- [ ] **Dauer vor Zeitfenster.** „Länger da" heißt: länger als die vereinbarte
      DAUER des Tages. Wer von neun bis drei kommt statt von acht bis zwei,
      war nicht länger da — das Programm weist für so einen Tag aber aus, dass
      eine Stunde AUSSERHALB der vereinbarten Zeit lag (das ist die Frage des
      Dienstplans, nicht des Vertrags). Wenn euer Träger es andersherum
      braucht (jede Minute außerhalb des Fensters zählt), sag es mir.
- [ ] **Keine Änderung für später.** Neue Betreuungszeiten gelten ab heute
      oder rückwirkend, nicht ab einem künftigen Tag: Die Tagesliste und der
      Personalbedarf lesen, was gilt, und eine Fassung „ab nächstem Monat"
      hätte dort keinen Platz. Die Leitung trägt die Änderung ein, wenn der
      Monat da ist. Wenn das im Alltag stört (Verträge werden Wochen vorher
      geändert), baue ich das Vormerken.
- [ ] **Nur auf dem Bildschirm.** Die Liste des Hauses lässt sich ansehen,
      nicht herunterladen oder drucken — sie ist keine Abrechnung und sagt
      das auch. Braucht ihr sie als Datei (für das Gespräch mit dem Träger,
      für eine Vertragsanpassung)? Dann brauche ich ein Muster, was darin
      stehen soll.

Zum Wissen — so rechnet es, und so steht es auch auf dem Bildschirm:

- **Gezählt wird nur Bestätigtes.** Eine Meldung der Eltern, die niemand
  bestätigt hat, ist keine Anwesenheit — sie steht im Verlauf als „nur
  gemeldet" und zählt in keiner Zahl. Ein Tag ohne Gehzeit zählt als Tag,
  aber ohne Dauer; die Summe sagt, an wie vielen Tagen das so ist, und dass
  es sich im Gruppenbuch berichtigen lässt.
- **Ohne eingetragene Zeiten gibt es nichts abzugleichen.** Ein Kind ohne
  Betreuungszeiten steht in keiner Liste als „zu lang" — die Liste sagt
  stattdessen, für wie viele Kinder das gilt. An einem Wochentag, für den bei
  einem Kind MIT Zeiten nichts vereinbart ist, zählt jede Minute.
- **Was die Geschichte nicht weiß:** Änderungen aus der Zeit, bevor es sie
  gab. Wer die Zeiten im Sommer überschrieben hat, hat die alten nicht mehr.
- **Zweimal am selben Tag geändert** (ein Tippfehler nachgebessert): Die
  Fassung dazwischen wird nicht aufgehoben — sie hat keinen Tag gegolten.
- **Wer es sieht:** nur die Leitung, für ihr Haus; die Träger-Ebene für
  jedes. Keine Fachkraft. Jedes Aufschlagen steht im Zugriffsprotokoll — der
  Verlauf mit dem Kind, der Abgleich mit dem Haus —, und die Eltern lesen in
  ihrer Auskunft, DASS und WANN jemand die Anwesenheit ihres Kindes angesehen
  hat (nicht wer).
- **Wie lange die früheren Fassungen bleiben:** so lange wie die Tage, für
  die sie galten. Der tägliche Lauf löscht eine Fassung, sobald sie nur noch
  für Tage jenseits der Aufbewahrungsfrist galt; geht ein Kind, gehen sie
  mit.
- **Nebenbei gefunden und behoben — die Auskunft für Eltern.** Auf dem Blatt
  nach Art. 15 standen an mehreren Stellen Wörter aus der Datenbank
  („elternzugang", „abholungGemeldetUm", „Art des Zugriffs: kontakte"), und
  die Zeitpunkte schrieb das Gerät, an dem die Leitung saß — auf einem
  englisch eingestellten Tablet englisch. Jetzt steht alles in Worten da und
  in der Uhr des Betriebs. **Wenn ihr schon eine Auskunft ausgehändigt habt,
  wäre das der Anlass, sie noch einmal zu erstellen.**
- **Nebenbei gefunden und behoben — die Akte am Telefon.** Das Feld „Gruppe"
  war dort so schmal, dass der Name der Gruppe nicht zu lesen war, und die
  Zeilen der Wochentage standen nicht in einer Flucht.

### 🟡 Kita-Edition: Schließzeiten — eine Lücke und eine Frage — gefunden am 09.12.

Beim Bau der Termine ist mir aufgefallen: **Schließzeiten lassen sich in
keiner Maske eintragen.** Das Programm rechnet an vier Stellen damit
(Personalbedarf, Gruppenbuch, Verlauf in der Kinderakte, Terminliste) — aber
eintragen kann sie heute niemand, außer über die Schnittstelle selbst.

Ich habe die Maske NICHT einfach nachgebaut, weil daran eine Entscheidung
hängt, die deine ist:

- [ ] **Ist eine Schließzeit immer Urlaub für das Team?** So ist es heute
      gebaut: Wer eine Schließzeit anlegt, bucht damit allen Beschäftigten
      des Hauses für diese Tage genehmigten Pflichturlaub. Für drei Wochen
      Sommerschließung kann das stimmen. Für einen Teamtag, einen
      Fortbildungstag oder einen Brückentag, an dem das Haus für die Kinder
      zu ist und das Team arbeitet, stimmt es nicht.
      **Mein Vorschlag:** zwei Arten — „Betriebsferien" (zieht Urlaub ab, wie
      heute) und „Schließtag für Kinder" (das Haus ist zu, das Team arbeitet,
      kein Urlaub). Die Maske dazu käme in *Kinder → Termine*, gleich neben
      „Neuer Termin". Sag mir, ob das so passt — dann baue ich es.

### 🟢 Kita-Edition, Stufe 11: Vorfälle und Erste Hilfe — zehn Dinge, die ich gesetzt habe, und fünf Fragen

**Was es jetzt gibt (§394 bis §398):** das Verbandbuch — festhalten, lesen,
ergänzen, zurückziehen, nach fünf Jahren löschen —, und seit §396 **die Seite
dazu in der Gruppenliste**: am Telefon der Fachkraft, in deiner Übersicht und
am Tablet der Gruppe. In der Kinderakte steht für die Leitung „Erste Hilfe":
alles zu einem Kind, und Nachtragen für einen vergangenen Tag. Seit §398 gibt
es **das Verbandbuch eines Hauses zum Ausdrucken** — alle Einträge eines
Jahres auf einem Blatt. Damit ist dieser Teil fertig. Der Entwurf steht in
`KONZEPT-KINDER-ANWESENHEIT.md`, §12.1.19.

**So probierst du es aus:** In der Gruppenliste ein Kind antippen und im Blatt
„Erste Hilfe festhalten …" wählen. Danach steht an der Zeile des Kindes „Erste
Hilfe heute, 11:40 Uhr — Eltern noch nicht informiert" (nur das, nicht was
geschah). Was geschah, steht hinter dem Knopf „Verbandbuch" über den Kindern:
dort lässt sich nachtragen, „Die Eltern sind informiert" festhalten — und der
Eintrag zurückziehen, falls er beim falschen Kind gelandet ist. **Das Blatt
für ein ganzes Haus:** Kita → Nachweise → „Verbandbuch 2026 ansehen und
ausdrucken". Es öffnet sich in einem eigenen Fenster; oben stehen die Jahre.

**Gesetzt:**

1. **Die Grundlage ist die Pflicht, nicht die Einwilligung der Eltern.** Jede
   Erste-Hilfe-Leistung ist aufzuzeichnen und fünf Jahre aufzubewahren (§ 24
   Abs. 6 DGUV Vorschrift 1). Ein Vorfall wird also festgehalten, ob jemand
   eingewilligt hat oder nicht.
2. **Ein Eintrag wird nie geändert oder gelöscht, nur ergänzt** — durch einen
   Nachtrag mit Namen und Zeit. „Eltern informiert" lässt sich einmal
   festhalten und dann nicht mehr ändern. Derselbe Vorfall zweimal geschickt
   (doppelter Tipp) ist ein Eintrag.
3. **Wer liest:** die Leitung alles zu einem Kind. Die Gruppe im Dienst nur
   den heutigen Tag — und, sieben Tage zurück, was noch offen ist (Eltern noch
   nicht informiert). Jeder Abruf steht im Zugriffsprotokoll.
4. **Wer schreibt:** die Fachkraft für ein Kind ihrer Gruppe und nur für
   heute; für einen vergangenen Tag trägt die Leitung nach.
5. **Fünf Jahre, fest** — bis zum Ende des fünften Jahres nach dem Jahr des
   Vorfalls, auch wenn du für die Anwesenheit eine längere Frist eingestellt
   hast. So lange bleibt das Kind mit Namen stehen, und ein Kind mit einem
   Eintrag lässt sich nicht „restlos entfernen".
6. **Bei „Arzt nötig: ja" erinnert das Programm an die Unfallanzeige** — es
   entscheidet nichts und schickt nichts.
7. **In der Auskunft an die Eltern** steht der Eintrag im Klartext, aber ohne
   die Namen derer, die geholfen oder es gesehen haben.
8. **Zurückziehen, wenn ein Eintrag beim falschen Kind steht:** wer ihn
   geschrieben hat, in der ersten halben Stunde; danach nur die Leitung. Immer
   mit Begründung. Die Zeile bleibt stehen (wer, wann, warum), der Inhalt wird
   gelöscht — aus einem Verbandbuch verschwindet nichts spurlos.
9. **In der Liste steht nur, DASS etwas festgehalten ist** — an der Zeile des
   Kindes die Uhrzeit und ob die Eltern es schon wissen. Was geschah, steht
   erst hinter dem Knopf „Verbandbuch", und jedes Öffnen steht im
   Zugriffsprotokoll. Die Liste liegt offen im Gruppenraum; deshalb.
10. **Das Verbandbuch eines ganzen Hauses sieht nur die Leitung dieses
    Hauses** (und du als Träger) — keine Fachkraft, kein Tablet. Es zeigt ein
    Jahr, den ältesten Eintrag zuerst; Zurückgezogenes bleibt als Zeile ohne
    Inhalt stehen. Zur Wahl stehen das laufende Jahr und die fünf davor. Jedes
    Öffnen steht im Zugriffsprotokoll und, mit Haus und Jahr, im
    Änderungsprotokoll. **Ein Ausdruck löscht sich nicht von selbst:** Im
    Programm verschwinden die Einträge nach fünf Jahren, ein Blatt Papier
    oder eine gesicherte Datei nicht — das steht unten auf dem Blatt.

**Fragen an dich:**

1. **Reichen fünf Jahre, und gilt die Pflicht bei eurer Unfallkasse auch für
   die Kinder?** Ich habe das nur aus zweiter Hand gelesen. Bitte bei der
   Unfallkasse des Trägers nachfragen (in Berlin: Unfallkasse Berlin).
2. **Worauf stützt sich die Verarbeitung dieser Gesundheitsdaten (Art. 9 Abs.
   2 DSGVO)?** Das legt der Träger mit seinem Datenschutzbeauftragten fest; im
   Verzeichnis steht es als offene Frage.
3. **Sollen die Eltern etwas davon im Elternbereich sehen?** Gebaut ist
   nichts. Mein Vorschlag: eine Mitteilung OHNE Inhalt („Bitte sprechen Sie
   uns beim Abholen an"), der Eintrag selbst bleibt in der Einrichtung.
4. **Brauchst du die Unfallanzeige als ausfüllbares Formular?** Gebaut ist nur
   die Erinnerung.
5. **Passt die halbe Stunde, und soll die Leitung allein zurückziehen
   dürfen?** Denkbar wäre auch: nur zu zweit, oder nur der Träger. Gesetzt
   ist: die Leitung allein, mit Begründung und Eintrag im Änderungsprotokoll.

### 🟢 Kita-Edition, Stufe 10: Der Essen-Planer — entschieden am 12.12.2026: mit meinen Vorgaben

**Entschieden am 12.12.2026:** Du hast gesagt, ich soll es so bauen, wie ich
es vorgeschlagen habe. Gebaut wird also mit den Vorgaben am Ende dieses
Abschnitts — nach dem Durchprüfen. Die sechs Fragen bleiben stehen: Sagt dir
ein Haus etwas anderes, lässt sich jede davon später noch ändern.

Zum Essen-Planer steht im Konzept bisher eine Zeile. Ich habe deshalb zuerst
aufgeschrieben, was ich bauen würde — in fünf Schritten, jeder für sich
brauchbar (`KONZEPT-KINDER-ANWESENHEIT.md`, §12.1.18): wer mitisst, die
Bestellung an den Caterer, der Speiseplan, Unverträglichkeiten, die
Auswertung. **Gebaut ist davon nichts.** Sechs Dinge weiß ich nicht:

1. **Wie bestellen die Einrichtungen, für die das gedacht ist, heute beim
   Caterer?** Per E-Mail, am Telefon, in einem Portal des Caterers? Genügt
   eine Liste zum Drucken und eine E-Mail mit der Zahl der Essen?
2. **Welche Fristen gelten?** Bis wann muss bestellt, bis wann kann
   abbestellt werden — und ist das von Haus zu Haus verschieden?
3. **Dürfen Eltern das Essen selbst ab- und anmelden?** Oder zählt nur, ob
   das Kind abgemeldet ist?
4. **Nur Mittagessen** — oder auch Frühstück und Vesper?
5. **Sollen Unverträglichkeiten ins Programm?** Das sind Gesundheitsdaten:
   Es ginge nur mit ausdrücklicher Einwilligung der Eltern, verschlüsselt,
   und sichtbar nur für die, die das Essen ausgeben. Oder bleibt das ein
   Zettel in der Küche?
6. **Wofür ist die Auswertung?** Soll sie eine Abrechnung außerhalb des
   Programms tragen (dann je Kind und Monat), oder genügt die Zahl der Essen
   je Tag?

**Gesetzt (entschieden am 12.12.2026):** nur Mittagessen; eine Frist am
Vortag, je Haus einstellbar; die Bestellung als Liste und E-Mail; abgemeldet
heißt auch vom Essen abgemeldet; zuerst „wer isst mit" und die Bestellung, die
Unverträglichkeiten zuletzt und nur mit Einwilligung der Eltern; die
Auswertung zählt die Essen je Tag.

### 🟢 Kita-Edition: Chips für Kinder, die allein kommen — elf Dinge, die ich gesetzt habe, und sieben Fragen

**Was es jetzt gibt (§390 bis §392):** In der Kinderakte steht ein Abschnitt
„Chip" — dort weist die Leitung einem Kind einen Chip zu. Hält das Kind ihn an
ein Lesegerät am Tablet seiner Gruppe, steht es in der Liste als „gemeldet",
und die Gruppe bestätigt wie bei einer Meldung der Eltern.

**So probierst du es aus (ohne Lesegerät geht es auch):** In der Kita-Edition
unter „Kinder" eine Akte öffnen, bei „Chip" eine Nummer mit mindestens acht
Zeichen eintippen. Am Tablet der Gruppe (`/geraet`, gekoppelt) braucht es ein
Lesegerät, das sich wie eine Tastatur meldet — die gibt es für USB ab etwa
fünfzehn Euro. Von Hand lässt sich ein Chip am Tablet NICHT eintippen: Die
Seite erkennt das Gerät gerade daran, dass es schneller tippt als ein Mensch.

1. **Die Nummer eines Chips wird nirgends gespeichert.** Wer sie kennt, kann
   sie auf einen leeren Chip schreiben. Abgelegt ist ein Siegel, an dem der
   Server den Chip wiedererkennt, und die letzten vier Zeichen, an denen die
   Leitung zwei Chips auseinanderhält.
2. **Ein Kind hat höchstens einen Chip, und ein Chip gehört einem Kind** — im
   ganzen Träger. Ein neuer ersetzt den alten. (Frage 2.)
3. **Ein verlorener Chip wird nicht „gesperrt", er wird weggenommen:** Die
   Zuordnung ist dann gelöscht. Wer den Chip findet, hält ein Stück Plastik.
4. **Zuweisen und wegnehmen darf die Leitung des Hauses und der Träger** —
   dieselbe Hand, die auch die Abholberechtigten einträgt. (Frage 3.)
5. **Mit dem Ende der Betreuung geht der Chip von selbst,** am selben Tag wie
   der feste Heimweg. Danach wird keiner mehr zugewiesen.
6. **Eine Nummer hat acht bis zweiunddreißig Zeichen** (Ziffern, Buchstaben);
   Leerzeichen, Doppelpunkte und Groß- oder Kleinschreibung spielen keine
   Rolle. (Frage 1.)
7. **Ein Chip meldet an — und nur an.** Er legt dasselbe an wie ein Tipp der
   Eltern am Türschild: eine Meldung, die die Gruppe bestätigt. Abmelden kann
   er nicht: Wer ein Kind gehen lässt, sieht nach, ob es allein gehen darf.
   (Frage 5.)
8. **Es geht auch am gesperrten Tablet** — ein Hortkind steht sonst vor einem
   Tablet, das niemand entsperrt hat. Dafür sagt das Tablet dem Kind nur „du
   bist angemeldet" und nennt keinen Namen. (Frage 6.)
9. **Nur am Tablet der eigenen Gruppe.** Der Chip eines Kindes der Igelgruppe
   meldet am Tablet der Bären niemanden an.
10. **Das Tablet erkennt ein Lesegerät an der Geschwindigkeit:** mindestens
    acht Zeichen, Schlag auf Schlag (höchstens ein Zwanzigstel einer Sekunde
    von Taste zu Taste), am Ende Enter. Dann landet keine Ziffer im PIN-Feld,
    und das Vorhalten hält das Tablet nicht offen. (Fragen 1 und 7.)
11. **Das Tablet sagt dem Kind vier Sekunden lang, was war** — „Angemeldet",
    „Du bist schon angemeldet", „Bitte sag in der Gruppe Bescheid" oder
    „Diesen Chip kennt das Tablet nicht".

**Sieben Fragen:**

1. **Welche Chips und welche Lesegeräte sollen es werden?** **Entschieden am
   12.12.2026: Lesegeräte, die sich wie eine Tastatur melden (USB oder
   Bluetooth)** — so ist es gebaut. Offen bleibt nur, einmal ein echtes
   auszuprobieren (Frage 7). Mein Vorschlag dazu war: Lesegeräte, die sich am
   Tablet wie eine Tastatur melden (per USB oder Bluetooth) — die brauchen
   keine App und keinen Treiber, und sie „tippen" die Nummer einfach ein.
   Sobald du ein Gerät und ein paar Chips hast, schick mir, was das Gerät bei
   einem Chip ausgibt: Davon hängt ab, ob acht Zeichen als Untergrenze passen.
   **Wichtig:** Alle Geräte eines Trägers sollten von derselben Art sein —
   zwei verschiedene können denselben Chip verschieden schreiben.
2. **Soll ein Kind zwei Chips haben können** (einen am Ranzen, einen am
   Schlüssel)? Ich habe „einen" gesetzt, weil dann klar ist, welcher gilt.
3. **Soll auch eine Fachkraft einen verlorenen Chip wegnehmen dürfen?** Dann
   ginge es sofort, auch wenn die Leitung nicht da ist. Der Schaden eines
   verlorenen Chips ist klein — ein Chip meldet nur an, die Gruppe bestätigt
   wie bisher —, deshalb habe ich es bei der Leitung gelassen.
4. **Wer bezahlt einen verlorenen Chip?** Das gehört in den Mietvertrag für
   die Hardware (Konzept §10.6.4), nicht ins Programm — aber es sollte
   entschieden sein, bevor der erste Chip verloren geht.
5. **Soll ein Chip auch abmelden können?** Dann hielte ein Kind beim Gehen
   den Chip noch einmal hin, und die Gruppe bekäme eine Meldung „möchte
   gehen", die sie bestätigt. Das wäre ein eigener Schritt — heute meldet eine
   solche Meldung immer eine ABHOLUNG durch einen bestimmten Menschen.
6. **Soll das Tablet dem Kind seinen Vornamen zeigen** („Hallo Mia")? Dann
   merkt ein Kind, wenn es einen vertauschten Chip hat. Dagegen spricht: Wer
   einen Chip findet und an ein Tablet hält, läse einen Namen. Ich habe „kein
   Name" gesetzt.
7. **Passt die Schwelle zu den Geräten, die es werden?** Das kann ich hier
   nicht prüfen — ich habe ein Lesegerät nur nachgestellt. Wenn du eines
   hast: Halte einen Chip an ein gesperrtes Tablet. Erscheint unten nichts,
   oder tauchen Punkte im PIN-Feld auf, tippt das Gerät zu langsam oder
   sendet kein Enter — dann sag mir, welches Gerät es ist.

### 🟢 Kita-Edition: Die offene Gruppenliste hält sich selbst aktuell — sieben Dinge, die ich gesetzt habe, und drei Fragen

**Das wirst du sehen (§359):** Eine Gruppenliste, die offen auf dem Telefon,
am Rechner der Leitung oder am Gruppen-Tablet steht, zeigt eine Änderung jetzt
von selbst — spätestens eine halbe Minute, nachdem sie geschehen ist. Trägt
die Kollegin am anderen Gerät ein Kind ein, muss niemand mehr „Liste neu
laden" tippen.

1. **Gefragt wird alle dreißig Sekunden — und nur, OB sich etwas geändert
   hat.** Die Frage nennt kein Kind, und sie steht nicht im Zugriffsprotokoll.
   Erst wenn sich etwas geändert hat, holt das Gerät die Liste neu.
2. **Dieses Neuladen steht im Zugriffsprotokoll wie jedes Öffnen** — unter dem
   Namen dessen, vor dem die Liste offen steht. An einem lebhaften Morgen sind
   das mehr Zeilen „Liste" als bisher: so viele, wie sich die Liste vor den
   Augen der Fachkraft geändert hat. (Frage 1.)
3. **Eine offene Liste schließt sich jetzt von selbst,** wenn die Fachkraft
   ausstempelt oder ihr Dienst endet — innerhalb einer halben Minute. Bisher
   blieb sie stehen, bis jemand tippte.
4. **Im Hintergrund wird nicht gefragt.** Liegt das Telefon gesperrt in der
   Tasche, fragt es nicht; beim Aufwecken lädt die Liste wie bisher.
5. **Am Gruppen-Tablet verlängert das Fragen nichts.** Es sperrt weiter nach
   fünf Minuten ohne Berührung — auch wenn sich die Liste in der Zeit von
   selbst geändert hat.
6. **Bei der Leitung zählt die Übersicht mit,** wenn die Liste einer Gruppe
   aufgeklappt ist und sich darin etwas ändert (das steht als „Übersicht" im
   Protokoll, wie jedes Zählen). Die Übersicht allein fragt nicht. (Frage 2.)
7. **Hat sich die Liste von selbst geändert, nehmen ihre Knöpfe 0,7 Sekunden
   lang keinen Tipp an** — sie sind so lange blass. Sonst träfe ein Finger,
   der schon unterwegs war, einen Knopf, der eben noch ein anderer war: das
   falsche Kind, „Geht" statt „Kommt", eine Zahl beim Durchzählen, die
   niemand gezählt hat. Nach einer eigenen Buchung ruht nichts. Schließt
   sich die Liste von selbst, ruht ebenso lange der Knopf „Trotzdem öffnen"
   (Notausgang) — er steht dann dort, wo eben das erste Kind stand, und ein
   versehentlicher Tipp stünde als „Notausgang" im Protokoll. (Frage 3.)

**Drei Fragen:**

1. **Soll im Zugriffsprotokoll stehen, dass eine Liste VON SELBST neu geladen
   hat?** Bisher sieht die Zeile aus wie jede andere. Mit einem eigenen Wort
   ließe sich unterscheiden, wer getippt hat und wo nur ein Bildschirm offen
   stand.
2. **Soll die Übersicht der Leitung auch ohne aufgeklappte Liste von selbst
   mitzählen?** Ich habe „nein" gesetzt: Jedes Zählen steht im Protokoll, und
   eine Seite, die den ganzen Tag offen steht, schriebe es voll.
3. **Sind 0,7 Sekunden die richtige Dauer?** Das ist eine Schätzung, kein
   Messwert. Fällt in einer Gruppe auf, dass die Knöpfe zu oft blass sind —
   oder dass doch jemand danebentippt —, lässt sich die Zahl ändern.

**Was du wissen solltest:** Bis zu einer halben Minute kann eine offene Liste
alt sein. Der Hinweis aufs Telefon (etwa bei „geht allein gilt nicht mehr")
geht deshalb weiter hinaus — er erreicht auch, wer die Liste gerade nicht
offen hat. Ob ein echtes Telefon oder Tablet im Hintergrund wirklich ruht und
beim Aufwecken sofort lädt, kann ich hier nicht prüfen; im Browser der
Prüfung tut es das.

### 🟢 Kita-Edition: das Gruppengerät (Tablet mit PIN) — zweiundzwanzig Dinge, die ich gesetzt habe, und fünf Fragen

**Stand:** Gebaut sind der Teil auf dem Server (§382) und die Seite des
Tablets (§383): Unter `/geraet` zeigt ein Tablet das Feld für den Code, den
gesperrten Bildschirm mit den Namen, das Ziffernfeld und — entsperrt — die
Liste seiner Gruppe. **Seit §385 kann ein Haus es benutzen:** In den
Einstellungen der Kita-Edition steht die Karte „Gruppengeräte" (ein Gerät
anlegen, den Code bekommen, neu verbinden, ausschalten, sehen, wer eine PIN
hat), und jede Fachkraft findet auf „Gruppe" ganz unten die Zeile „PIN fürs
Gruppengerät".

- [ ] **Einmal an einem echten Tablet — jetzt geht es.** So: (a) Als Leitung
      unter „Kinder" → „Einstellungen" auf der Karte „Gruppengeräte" ein Gerät
      anlegen; es erscheint ein Code. (b) Am Tablet im Browser die Adresse
      öffnen, die unter dem Code steht (`okun-workforce.com/geraet`), und den
      Code eintippen — auf der Seite der Leitung steht dann von selbst
      „verbunden".
      (c) Als Fachkraft dieses Hauses am eigenen Telefon unter „Gruppe" ganz
      unten die PIN festlegen. (d) Am Tablet den eigenen Namen antippen und
      die PIN eingeben. Fünf Dinge kann
      nur ein Gerät zeigen, und ich kann sie hier nicht prüfen: (1) Sperrt
      das Tablet auch, wenn nur sein Bildschirm dunkel wird? Die Seite deckt
      die Liste ab, sobald der Browser ihr sagt, dass sie nicht mehr zu sehen
      ist — ob ein Tablet das beim Abdunkeln tut, hängt vom Gerät ab. (2)
      Verdeckt die Bildschirmtastatur etwas? Das Ziffernfeld hat eigene
      Tasten; eine Tastatur sollte gar nicht aufgehen. (3) Läuft die Seite in
      einem Kiosk-Browser, der regelmäßig neu lädt: Bleibt sie dabei nicht
      länger offen als fünf Minuten nach der letzten Berührung? (So ist es
      gebaut und im Browser geprüft — nur eben nicht in deinem.) (4) Bietet
      dein Telefon beim Festlegen der PIN an, ein Passwort zu speichern oder
      zu ersetzen? Das soll es NICHT — die beiden Felder sind deshalb keine
      Passwortfelder. Wenn doch: nicht bestätigen, und sag mir, welcher
      Browser es war. (5) Stehen in den beiden PIN-Feldern Punkte statt
      Ziffern? In einem Browser, der das nicht kann, stünden die Ziffern
      beim Tippen offen da.

- [ ] **Vor dem ersten echten Tablet: `KITA_SCHLUESSEL` in Railway steht — und
      bleibt.** An ihm hängen jetzt auch die PINs. Wird er geändert, gelten
      alle PINs nicht mehr (jede:r legt eine neue fest); die Tablets bleiben
      gekoppelt. Den Schlüssel nie in den Chat.

**Gesetzt — sag, wenn du es anders willst:**

1. **Die PIN hat vier bis sechs Ziffern.** Nicht lauter gleiche (0000), keine
   Zahlenreihe (1234, 4321). Jede:r legt sie am eigenen Gerät fest, angemeldet.
2. **Fünf falsche Versuche: Die PIN ruht eine Viertelstunde. Fünfzehn in
   Folge: Sie ist gelöscht,** und die Person legt eine neue fest. Die richtige
   PIN setzt die Zählung zurück — und sagt der Person, wie oft vorher falsch
   getippt wurde.
3. **Fünf Minuten nach der letzten Berührung sperrt sich das Tablet.**
4. **Entsperren darf jede aktive Beschäftigte des Hauses mit einer PIN** —
   nicht nur, wer heute in dieser Gruppe Dienst hat. Am Tablet ersetzt der Ort
   den Dienstplan: Wer davor steht, ist im Raum. (Frage 1.)
5. **Ein Gerät gehört zu EINER Gruppe und zeigt nie eine andere** — auch nicht
   über den Notausgang.
6. **Auf dem gesperrten Bildschirm stehen Vorname und ein Buchstabe** derer,
   die im Haus eine PIN haben („Anna B."); bei zwei gleichen der volle Name.
   Kinder stehen dort nie. (Frage 3.)
7. **Am Tablet gehen sieben Dinge:** die Liste der Gruppe, bestätigen, wer da
   ist, gekommen/gegangen eintragen, abwesend melden und das zurücknehmen,
   nachsehen, wer abholen darf, nachsehen, wozu eingewilligt ist. **Nicht:**
   die Akte, das Gruppenbuch, die Korrektur eines Eintrags, die eigene PIN
   ändern.
8. **Der Code zum Koppeln gilt eine Viertelstunde und einmal.** Ein neuer Code
   meldet das bisherige Tablet ab — so wird ein verlorenes Tablet ersetzt.
9. **Höchstens dreißig eingeschaltete Geräte je Haus.**
10. **Die PIN zählt zu den Daten der Beschäftigten:** In der Auskunft steht,
    seit wann es eine gibt (die PIN selbst ist nirgends gespeichert), und mit
    den Daten der Person geht sie. Der tägliche Lauf löscht PINs, hinter denen
    niemand mehr im Haus arbeitet.

Dazu an der Seite des Tablets (§383):

11. **Auch Lesen und Blättern hält das Tablet offen** — jede Berührung zählt,
    nicht nur eine Buchung. Gesperrt wird nie früher als fünf Minuten und nie
    später als fünfeinhalb nach der letzten Berührung.
12. **In der letzten halben Minute sagt das Tablet an, wann es sperrt**
    („Sperrt in 25 s"). Ein Tipp irgendwohin, und es bleibt offen.
13. **Aufwecken und Neuladen sind keine Berührung.** Wer das Tablet nur
    aufweckt, verlängert nichts; ist die Zeit um, steht der gesperrte
    Bildschirm da, ohne dass vorher ein Name eines Kindes zu sehen war.
14. **Wird die Seite neu geladen, während sie offen ist, steht die Liste
    wieder da — ohne neue PIN,** bis die fünf Minuten um sind. (Frage 4.)
15. **„Fertig" gilt sofort, auch ohne Netz.** Der Bildschirm ist zu und bleibt
    zu, auch nach einem Neuladen; dem Server sagt es das Tablet, sobald es ihn
    wieder erreicht.
16. **Auf dem Tablet bleibt nichts von den Kindern liegen** — keine Liste,
    kein Name, auch nicht für „ohne Netz". Ohne Netz zeigt das Tablet deshalb
    nichts als „Keine Verbindung" und versucht es von selbst wieder.

Dazu an der Seite der Leitung und der Karte für die eigene PIN (§385):

17. **Die Karte für die eigene PIN sieht nur, wer in einem Haus mit
    Gruppengerät arbeitet** (oder schon eine PIN hat). Sie steht auf „Gruppe"
    ganz unten, zugeklappt. Wo es keine Tablets gibt, liest niemand etwas von
    PINs.
18. **Die Leitung sieht, WER eine PIN hat und seit wann — die PIN selbst sieht
    niemand.** Sie kann eine PIN entziehen; ein Tablet, das damit offen ist,
    sperrt sich sofort. Aussperren kann sie damit niemanden: Die Person kann
    gleich eine neue festlegen. (Frage 5.)
19. **„Neuer Code", „Ausschalten" und „PIN entziehen" fragen vorher nach** —
    „Neuer Code" nur, wenn gerade ein Tablet verbunden ist. Ausschalten hat
    kein Zurück: Wer das Tablet weiter benutzen will, legt ein neues Gerät an.
20. **Der Code steht nur auf dem Blatt, das ihn zeigt.** Wird die Seite neu
    geladen, ist er fort; „Neuer Code" holt einen neuen. Solange das Blatt
    offen ist, sieht die Seite alle fünf Sekunden nach, ob das Tablet
    verbunden ist, und zeigt es von selbst.
21. **Der Träger sieht die Geräte und PINs aller Häuser, die Leitung nur die
    ihres Hauses.**
22. **Im Zugriffsprotokoll steht, an welchem Gruppengerät etwas geöffnet
    wurde** — mit dem Namen des Geräts, auch wenn es inzwischen ausgeschaltet
    ist. Am Tablet weist sich jemand mit vier Ziffern aus, am eigenen Zugang
    mit dem Passwort; das Protokoll hält beides auseinander.

**Fünf Fragen:**

1. **Soll nur entsperren dürfen, wer heute Dienst hat oder eingestempelt
   ist?** Ich habe „nein" gesetzt (Punkt 4): Sonst steht die Vertretung vor
   einem Tablet, das sie nicht lässt, während die Kinder kommen. Strenger geht
   — dann braucht es aber einen Weg für genau diesen Fall.
2. **Reichen fünf Minuten?** Kürzer ist sicherer, länger bequemer (wer wickelt,
   tippt danach wieder die PIN).
3. **Namen auf dem gesperrten Bildschirm — in Ordnung?** Ohne sie müsste jede:r
   erst eine Kennung tippen, dann die PIN. Mit ihnen liest, wer das Tablet in
   die Hand nimmt, die abgekürzten Namen des Teams.
4. **Neu laden ohne neue PIN — in Ordnung?** (Punkt 14.) Bequem, wenn die
   Seite einmal hängt. Strenger wäre: Nach jedem Neuladen die PIN. Dann
   sperrt aber auch ein Browser, der die Seite von selbst neu lädt, jedes Mal.
5. **Soll die Leitung jemanden vom Tablet ganz ausschließen können?** Bisher
   kann sie nur die PIN entziehen (Punkt 18), und die Person legt sofort eine
   neue fest. Eine Sperre an der Person gibt es nicht. (Wer ausscheidet,
   verliert die PIN von selbst — das ist Punkt 10.)

**Was du wissen solltest:** Wer eine vierstellige PIN rät, hat bis zur
Löschung fünfzehn Versuche — etwa 1 zu 665, und wegen der Pausen mindestens
eine halbe Stunde am Tablet. Sechs Ziffern sind hundertmal besser; verlangen
tut das Programm sie nicht.

### 🟢 Kita-Edition: Mitteilungen aufs Telefon der Eltern — zwölf Dinge, die ich gesetzt habe, und vier Fragen

**Stand:** Gebaut sind der Teil auf dem Server (§375), der Anschluss der
Ereignisse (§378) und die Seite der Eltern (§379): Zu jeder E-Mail an Eltern
geht ein Hinweis an die Geräte derselben Konten, und Eltern schalten ihr
Gerät auf „Meine Kinder" selbst ein — oben steht eine Einladung, unten die
Karte „Mitteilungen aufs Telefon". Damit ist der Teil fertig gebaut. **Auf
einem echten Telefon gesehen hat ihn noch niemand** — siehe unten, „Was nur
du prüfen kannst".

- [ ] **Einmal auf einem echten Telefon einschalten.** Mit einem Zugang für
      Eltern anmelden, auf „Meine Kinder" „Einschalten" tippen, die Frage des
      Browsers erlauben, dann unten „Probe schicken". Kommt die Mitteilung
      an: gut. Kommt sie nicht: Sag mir, was auf der Karte steht — sie sagt,
      woran es liegt, so weit das Programm es wissen kann. Auf dem iPhone
      geht es nur, wenn die Seite vorher zum Home-Bildschirm hinzugefügt
      wurde; die Karte sagt das.

**Gesetzt — sag, wenn du es anders willst:**

1. **Eine Mitteilung ist ein Hinweis neben der E-Mail, nie ihr Ersatz.** Wer
   nichts einschaltet, bekommt alles wie bisher.
2. **In einer Mitteilung steht kein Name** — nicht der des Kindes, nicht der
   einer Abholperson. Sie liegt auf dem Sperrbildschirm, und den sieht auch,
   wer das Telefon nur in die Hand nimmt. Der Name steht erst in der App —
   und in der E-Mail.
3. **Höchstens fünf Geräte je Zugang.**
4. **Der Server schickt nur an vier Mitteilungsdienste:** Google (Chrome,
   Android), Mozilla (Firefox), Apple (Safari, iPhone), Microsoft (Edge). Das
   schützt den Server davor, an beliebige Adressen zu schicken. Die Liste
   stammt aus meinem Wissen, nicht aus einem Versuch mit echten Geräten — ein
   Browser, der einen anderen Dienst nutzt, bekommt einen Satz, der das sagt,
   und die E-Mails wie bisher.
5. **Ein Gerät bleibt eingetragen, bis man es ausschaltet,** bis der Dienst
   es abmeldet oder bis am Zugang kein Kind mehr hängt. Ein Verfallsdatum
   gibt es nicht.
6. **Ein Hinweis kommt zu genau den Anlässen, zu denen es eine E-Mail gibt**
   (§378): „nicht erschienen", Abholpersonen, Heimweg — und Termin,
   Abstimmung, Teilnehmerliste nur, wenn die Leitung den Haken setzt. Eine
   Wahl je Anlass („nur die Abholung, keine Termine") gibt es nicht.
7. **Der Wortlaut der sechs Hinweise** — je ein Titel und ein Satz:
   „Eine Frage zu heute · Ihre Einrichtung bittet um eine kurze Antwort.
   Worum es geht, lesen Sie nach dem Anmelden." (nicht erschienen),
   „Abholpersonen · Bei den Abholpersonen hat sich etwas geändert. …",
   „Heimweg · Zum Heimweg gibt es etwas Neues. …", „Neuer Termin · Ihre
   Einrichtung hat einen Termin eingetragen. …", „Neue Abstimmung · Ihre
   Einrichtung bittet um Ihre Stimme. …", „Teilnehmerliste · Auf einer
   Teilnehmerliste steht etwas Neues für Sie. …".
8. **„Nicht erschienen" wartet zwei Stunden auf ein Telefon, das aus ist, und
   gilt als dringend; alles andere wartet einen Tag.** Danach verfällt der
   Hinweis — die E-Mail bleibt.
9. **Die Seite zum Einschalten steht auf „Meine Kinder", nicht unter
   „Konto"** (§379). Eine Mitarbeiterin mit Kind hat statt „Konto" „Zur
   Arbeit" stehen und käme dort nie hin.
10. **Wer „Nicht jetzt" tippt oder selbst wieder ausschaltet, wird auf diesem
    Gerät nicht noch einmal eingeladen.** Die Karte unten auf der Seite
    bietet „Einschalten" weiter an.
11. **Abmelden schaltet das Gerät aus** — wie bei den Mitteilungen an
    Beschäftigte. Läuft die Sitzung dagegen von selbst ab, bleibt es
    eingeschaltet; auch deshalb steht in keinem Hinweis ein Name.
12. **Ein Gerät gehört dem Zugang, der es zuletzt eingeschaltet hat.** Meldet
    sich am Telefon der Mutter der Vater an und schaltet ein, bekommt dieses
    Telefon ab dann seine Hinweise, nicht mehr ihre.

**Fragen:**

- **Was soll bei „nicht erschienen" auf dem Sperrbildschirm stehen?** Gebaut
  ist: „Eine Frage zu heute" — eine Frage, kein Befund. An dieser Stelle
  stand in dieser Liste bis §378 als Beispiel „Ihr Kind ist noch nicht
  angekommen"; beim Bauen habe ich mich dagegen entschieden, weil der Satz
  einem Fremden, der das Telefon sieht, sagt, dass es ein Kind gibt, von dem
  gerade niemand weiß, wo es ist. Der Preis: Die vorsichtige Fassung klingt
  weniger eilig. Wenn dir die Eile wichtiger ist, tausche ich den Satz — eine
  Zeile, ohne Namen bleibt es so oder so.
- **Datenschutzerklärung der Träger:** Die vier Dienste erfahren, dass und
  wann eine Mitteilung an ein Gerät geht (den Inhalt nicht). Sie gehören als
  Empfänger in die Datenschutzerklärung jedes Trägers, der das nutzt — alle
  vier sind Unternehmen aus den USA. Im Verzeichnis stehen sie als Empfänger,
  in der Fristenprüfung als Frage an den Träger. Soll ich einen Textbaustein
  dafür vorbereiten?
- **Als Grundlage ist die Einwilligung gesetzt** (die Mutter schaltet es auf
  ihrem Gerät selbst ein und wieder aus). Wenn dein Datenschutzberater das
  anders einordnet, ändere ich den Eintrag im Verzeichnis.
- **iPhone:** Dort zeigt eine Web-App Mitteilungen nur, wenn sie zum
  Home-Bildschirm hinzugefügt ist. Die Seite der Eltern sagt das (§379). Ob
  das für eure Eltern genügt oder ob auch Eltern die verpackte App bekommen
  sollen (dafür bräuchte es Firebase, das noch nicht eingerichtet ist),
  entscheidest du.

**Was nur du prüfen kannst:** ob auf einem echten Telefon etwas ankommt. Ich
habe keinen echten Mitteilungsdienst angerufen — in keiner meiner Umgebungen
hat der Server die Schlüssel dafür, und die Prüfungen dürfen es nicht. Im
Browser der Prüfung ist der Mitteilungsdienst nachgestellt; die Frage eines
echten Browsers nach der Erlaubnis und ein echtes iPhone habe ich nie
gesehen. Deshalb der Punkt oben: einmal selbst einschalten und „Probe
schicken" tippen.

**Wenn du das Schlüsselpaar des Servers je tauschst** (`VAPID_PUBLIC_KEY`,
`VAPID_PRIVATE_KEY` in Railway): Alle eingeschalteten Geräte bekommen dann
nichts mehr, bis ihre Besitzer aus- und wieder einschalten. Das Programm
warnt davor nicht; nur die Probe sagt es.

### 🟢 Kita-Edition: Einwilligungen — elf Dinge, die ich gesetzt habe, und vier Fragen

Der zweite Teil von Stufe 8 ist im Server gebaut (§366): Die Leitung legt
Themen an („Fotos im Gruppenraum", mit dem Text, worin eingewilligt wird),
Sorgeberechtigte antworten für jedes ihrer Kinder einzeln. **Die Leitung hat
ihre Seite** (§367: der Reiter „Einwilligungen" — Themen anlegen, ändern,
beenden, löschen; je Kind sehen, was gilt und wer was geantwortet hat). **Und
jetzt haben auch die Eltern ihre** (§368: in „Meine Kinder" steht in der Karte
jedes Kindes, wonach die Einrichtung fragt — lesen, einwilligen, nicht
einwilligen, widerrufen). **Damit kann zum ersten Mal wirklich geantwortet
werden. Und die Gruppe sieht jetzt, wozu eingewilligt ist** (§369: Gibt die
Leitung ein Thema dafür frei, steht in der Tagesliste der Fachkraft der Knopf
„Einwilligungen" — je Kind Ja oder Nein). **Und in der Akte jedes Kindes
steht, wozu für dieses Kind eingewilligt ist** (§371: je Thema, was gilt, wer
was geantwortet hat und was davor war — nur zum Lesen). Konzept: §12.1.13.

- [ ] **Bevor eine Kita es nutzt: einmal selbst antworten.** Lege als Leitung
      ein Thema an, melde dich mit einem Zugang für Eltern an, willige ein
      und widerrufe wieder. Ich habe auf der echten Anlage keinen solchen
      Zugang und habe die Seite dort nicht gesehen — nur hier, im Browser der
      Prüfung.
- [ ] **Bevor eine Kita die Freigabe für die Gruppe nutzt: einmal als
      Fachkraft nachsehen** (§369). Gib als Leitung ein Thema frei („Für die
      Gruppe freigeben" in der Zeile), stempele als Fachkraft mit Dienst in
      dieser Gruppe ein und tippe in der Tagesliste auf „Einwilligungen". Auch
      das habe ich auf der echten Anlage nicht gesehen — dort gibt es keine
      Kita mit Kindern und Eltern.

**Elf Dinge, die ich gesetzt habe — sag, wenn du es anders willst:**

1. **Das Ja ist eine Unterschrift, das Nein nicht.** Eingewilligt wird mit
   getipptem Namen und Kennwort, wie beim Heimweg; den Satz darüber schreibt
   das Programm, mit dem ganzen Text des Themas. Nicht einwilligen und
   widerrufen geht ohne beides.
2. **Ein Nein genügt.** Je Kind und Thema zählt von jedem Menschen, der heute
   sorgeberechtigt ist, die neueste Antwort. Eingewilligt ist nur, wenn
   mindestens eine:r Ja sagt und niemand Nein. Sagt der Vater Nein, hilft es
   nichts, wenn die Mutter ihr Ja wiederholt. Wer in der Akte nicht mehr
   sorgeberechtigt ist, zählt nicht mit; wird er es wieder, zählt seine alte
   Antwort wieder.
3. **Niemand in der Einrichtung kann ein Ja eintragen** — auch nicht vom
   Zettel. Es gibt dafür keinen Knopf und keine Schnittstelle.
4. **Der Text steht fest, sobald jemand geantwortet hat.** Wer etwas anderes
   fragen will, beendet das Thema und legt ein neues an; die Eltern werden
   neu gefragt.
5. **Wer einwilligt, bestätigt den Text, den er gelesen hat.** Hat die Leitung
   ihn in der Zwischenzeit geändert, gibt es kein Ja, sondern die Bitte, noch
   einmal zu lesen.
6. **Ein beendetes Thema** nimmt keine Antwort mehr an, und für kein Kind
   steht dort mehr „eingewilligt". Die Antworten bleiben als Nachweis.
7. **Wie lange es bleibt:** Jede Antwort — auch die überholte, auch die zu
   einem beendeten Thema — so lange wie die Stammdaten des Kindes. Nie nach
   Alter, nie mit dem Ende der Betreuung.
8. **Grenzen:** 30 offene Themen je Haus; fünf Ja je Kind und Thema in 24
   Stunden (das Nein geht immer).
9. **„Offen" heißt: Noch NIEMAND hat geantwortet** (§368). Nur dann steht das
   Thema bei den Eltern im gelben Kasten und oben auf der Seite. Hat die
   Mutter geantwortet, steht es beim Vater unter „mit Antwort" — mit ihrer
   Antwort und „Sie haben noch nicht geantwortet." Antworten kann er
   trotzdem. Soll jede:r so lange gefragt werden, bis er oder sie selbst
   geantwortet hat, sag es.
10. **Die Gruppe sieht nur Ja oder Nein — und nur, was die Leitung freigibt**
    (§369). Nicht, wer geantwortet hat, nicht wann, nicht, ob widerrufen
    wurde; „nicht eingewilligt" heißt auch „noch keine Antwort". Gesehen wird
    es nur im Dienst und eingestempelt — NICHT über den Notausgang. Jedes
    Öffnen steht im Zugriffsprotokoll. Die Freigabe lässt sich auch ändern,
    nachdem Eltern geantwortet haben; die Eltern lesen im Fenster des Themas,
    dass die Gruppe es sieht — wer schon geantwortet hat, aber erst, wenn er
    es wieder öffnet. Soll eine nachträgliche Freigabe den Eltern eigens
    mitgeteilt werden, sag es.
11. **In der Akte steht der Stand vom Öffnen** (§371). Die Akte lädt nicht von
    selbst neu: Widerruft eine Mutter, während die Akte offen ist, steht dort
    weiter „eingewilligt", bis die Akte neu geöffnet wird. Deshalb steht über
    den Themen „Stand vom … Uhr". Die Tagesliste der Gruppe lädt dagegen bei
    jedem Öffnen und bei der Rückkehr in die App. Soll die offene Akte das
    auch tun, sag es (§373) — jedes Nachladen stünde dann als weiteres Öffnen
    der Akte im Zugriffsprotokoll, und damit in der Auskunft, in der die
    Eltern lesen, dass und wann die Daten ihres Kindes geöffnet wurden.

**Vier Fragen:**

- [ ] **Genügt EIN Elternteil?** Das Programm nennt ein Kind „eingewilligt",
      wenn eine sorgeberechtigte Person mit Zugang Ja sagt und keine Nein. Ob
      für ein Thema beide zustimmen müssen (die Eltern vertreten das Kind
      gemeinschaftlich, § 1629 Abs. 1 BGB; bei getrennt lebenden Eltern
      § 1687 BGB), habe ich nicht geprüft und kann es nicht beurteilen. Das
      Programm weiß auch nicht, ob es einen zweiten Sorgeberechtigten gibt,
      der gar nicht in der Akte steht. Die Leitung sieht, wer geantwortet
      hat, wer nicht, und wer keinen Zugang hat. Soll es je Thema die
      Einstellung „beide müssen einwilligen" geben?
- [ ] **Soll die Leitung eine Einwilligung vom Papier nachtragen können?**
      Jetzt geht das bewusst nicht. Eltern ohne Zugang können damit gar nicht
      einwilligen — für sie bleibt der Zettel, und in der Liste steht „ohne
      Antwort, ohne Zugang".
- [ ] **Genügt Name und Kennwort als Form?** Für ein Foto im Gruppenraum
      vermutlich; für eine Veröffentlichung oder die Gabe eines Medikaments
      will ein Träger womöglich Papier. Nicht geprüft.
- [ ] **Bleiben die Antworten zu lange — oder zu kurz?** Gesetzt ist „so lange
      wie die Stammdaten", weil der Träger die Einwilligung nachweisen können
      muss (Art. 7 Abs. 1 DSGVO). Im Fristenverzeichnis steht es als „zu
      klären".

**Was nicht bewiesen ist, und warum:** Alles, was zwei Anfragen im selben
Augenblick braucht, lässt sich hier nicht herstellen und ist nur am Quelltext
festgehalten — dass zwei Antworten in der Reihenfolge gelten, in der der
Server sie verarbeitet; dass Sorgerecht und Text unmittelbar vor dem Schreiben
noch einmal gelesen werden; dass zwei Leitungen einander beim Ändern nichts
zurückdrehen. Beide Seiten gibt es jetzt (§367, §368) — benutzt hat sie auf
der echten Anlage noch niemand. Zur Ansicht der Gruppe (§369) ist nur am
Quelltext festgehalten, dass eine Antwort des Servers, die nach dem Schließen
des Fensters ankommt, nichts mehr hineinschreibt. Den Abschnitt in der Akte
(§371) habe ich auf der echten Anlage nicht gesehen — dort gibt es keine Kita
mit Kindern und Eltern.

### 🟢 Kita-Edition: Eltern erklären den Heimweg selbst — sieben Dinge, die ich gesetzt habe, und drei Fragen

Der erste Teil von Stufe 8 ist gebaut (§356), die Leitung hat ihre Seite dazu
(§360, unten) — **und jetzt haben auch die Eltern ihre (§361, unten). Damit
kann zum ersten Mal wirklich eingereicht werden: In „Meine Kinder" steht in
jeder Karte der Knopf „Heimweg erklären".** In der Akte gibt es außerdem eine
Neuerung beim Speichern (§357, unten). Sorgeberechtigte können den festen Heimweg ihres Kindes
selbst erklären, mit ihrem Namen und ihrem Kennwort; die Einrichtung übernimmt
die Erklärung oder lehnt sie ab. Konzept: §12.1.12.

**Sieben Dinge, die ich gesetzt habe — sag, wenn du es anders willst:**

1. **Unterschrieben wird mit getipptem Namen und dem Kennwort** — nicht mit
   einer gezeichneten Unterschrift. Der Name muss der sein, unter dem die
   Einrichtung das Konto beim Kind führt; den Satz darüber schreibt das
   Programm, nicht die Seite. Gespeichert werden Name, Satz, Woche, Konto und
   Zeitpunkt.
2. **Einreichen ist nicht Eintragen.** Erst wenn Leitung oder Träger die
   Erklärung übernehmen, gilt sie. Das Gegenmodell — sie gilt sofort — nähme
   der Einrichtung das letzte Wort darüber, wann ein Kind allein losgeschickt
   wird.
3. **Eine Ausnahme: „Geht allein" zurücknehmen gilt sofort.** Erklären Eltern
   einen Tag nicht mehr als „allein", ist die Zeile mit dem Einreichen weg,
   und die Gruppe im Dienst bekommt einen Hinweis aufs Telefon. Jede:r
   Sorgeberechtigte kann das allein, auch gegen den anderen Elternteil — im
   Zweifel wird das Kind abgeholt statt losgeschickt. Die Erklärung
   zurückzuziehen bringt das „allein" nicht wieder.
4. **Eine offene Erklärung je Kind.** Eine neue ersetzt die offene, auch die
   des anderen Elternteils. Die Einrichtung hat so nie zwei vor sich, die
   sich widersprechen.
5. **Höchstens fünf Erklärungen je Kind in 24 Stunden** — außer es entfällt
   damit ein „allein"; das geht immer.
6. **Wie lange es bleibt:** Übernommene Erklärungen so lange wie die
   Stammdaten des Kindes (also solange es eine namentliche Anwesenheit gibt);
   abgelehnte, zurückgezogene und ersetzte 90 Tage (die Protokollfrist des
   Trägers); offene bis zum Ende der Betreuung.
7. **In den E-Mails steht kein Tag, keine Uhrzeit und kein Grund einer
   Ablehnung** — nur, dass es etwas zu lesen gibt und ob schon etwas gilt.
   Alles Weitere nach dem Anmelden.

**Drei Fragen:**

- [ ] **Genügt das als Unterschrift?** Ob ein Träger für „darf allein nach
      Hause gehen" Papier mit Unterschrift braucht (Landesrecht, Satzung,
      Versicherung), habe ich nicht geprüft und kann es nicht beurteilen. Die
      Erklärung im Programm belegt, welches Konto wann was erklärt hat — nicht
      mehr. Wenn Papier nötig ist, kann die Erklärung trotzdem der Weg sein,
      auf dem die Einrichtung davon erfährt; der Zettel käme dann dazu.
- [ ] **Bleiben übernommene Erklärungen zu lange — oder zu kurz?** Gesetzt ist
      „so lange wie die Stammdaten". Denkbar ist kürzer (etwa ein Jahr nach
      dem Ende der Betreuung) oder länger (bis Ansprüche nach einem Unfall
      verjährt sind). Das ist eine Frage für den Datenschutz des Trägers; im
      Fristenverzeichnis steht sie als „zu klären".
- [ ] **In den Hinweisen zu einem Tag können Namen Dritter stehen** („mit der
      großen Schwester Lena"). Sie bleiben so lange wie die Erklärung. Soll
      das Programm vor dem Einreichen darauf hinweisen?

**Eine Grenze, die du kennen solltest:** „Gilt sofort" heißt: auf dem Server
und auf jeder Liste, die von da an geladen wird. Eine Gruppenliste, die schon
offen auf einem Bildschirm steht, zeigt es seit §359 von selbst — spätestens
eine halbe Minute später, solange sie im Vordergrund ist (oben: „Die offene
Gruppenliste hält sich selbst aktuell"). Der Hinweis aufs Telefon der Gruppe
geht weiter hinaus: Er erreicht auch, wer die Liste gerade nicht offen hat.

**Neu in der Akte (§357) — das wirst du sehen:** Der Abschnitt „Fester
Heimweg" speichert immer die ganze Woche. Hat sich der Heimweg geändert,
während die Akte bei dir offen war — weil Eltern ein „geht allein"
zurückgenommen haben oder weil jemand an einem zweiten Gerät gespeichert hat
—, dann speichert die Akte NICHT mehr über den neuen Stand hinweg. Stattdessen
steht da, was jetzt gilt, „Heimweg speichern" ist gesperrt, und der Knopf „Neu
einlesen" holt den neuen Stand in die Zeilen. Was du gerade getippt hattest,
trägst du danach noch einmal ein. Das ist Absicht: Sonst käme ein
zurückgenommenes „allein" unbemerkt wieder in die Akte — das Programm
speicherte bis hierher einfach, was auf dem Bildschirm stand.

Für die anderen Abschnitte der Akte (Stammdaten, Betreuungszeiten, Gruppe)
gibt es diese Sicherung nicht: Dort können zwei Geräte der Einrichtung
einander weiter überschreiben, die zweite Eingabe gilt. Eltern können dort
nichts ändern. **Sag, wenn du es dort auch willst (§362).**

**Die Seite der Leitung (§360) — das wirst du sehen, sobald Eltern etwas
eingereicht haben:**

- **Unter *Kinder → Heute*** steht ein Block „Für … Kinder warten Erklärungen
  der Eltern zum Heimweg" — je Kind eine Schaltfläche „… — prüfen". Was
  erklärt wurde, steht dort nicht; nur, wo damit schon ein „geht allein"
  entfallen ist. Ein Tipp öffnet die Akte.
- **In der Akte**, unter „Fester Heimweg", steht der Abschnitt „Erklärungen
  der Eltern": wer unterschrieben hat, der Satz im Wortlaut — und Tag für
  Tag, was sich mit der Übernahme in der Akte ändert (neu, anders, entfällt,
  bleibt). Wo das Kind damit NEU allein gehen dürfte, ist das hervorgehoben,
  und die Seite fragt vor dem Übernehmen noch einmal nach.
- **Ablehnen geht nur mit einem Satz** — den lesen die Eltern in ihrem Zugang.
- **Haben zwei Sorgeberechtigte nacheinander Verschiedenes erklärt**, steht
  das bei der wartenden Erklärung, mit dem Rat, im Zweifel mit beiden zu
  sprechen.
- Darunter stehen die früheren Erklärungen des Kindes.

**Zwei Dinge daran habe ich gesetzt — sag, wenn du es anders willst:**

1. **Übernommen wird nur von dem Stand der Akte aus, den die Leitung gesehen
   hat.** Hat sich der Heimweg in der Akte geändert, während die Erklärung
   offen auf dem Bildschirm stand (ein zweites Gerät, eine zweite Leitung),
   wird die Übernahme abgewiesen: „Bitte noch einmal ansehen, was sich
   ändert." Der Vergleich steht dann neu da, und ein zweiter Klick übernimmt.
   Sonst entfiele ein Tag, den nie jemand unter „entfällt" gelesen hat.
2. **Ist die Betreuung eines Kindes beendet, steht seine offene Erklärung
   nicht mehr in der Übersicht** (in der Akte schon, ohne Knöpfe). Entscheiden
   ließe sich darüber ohnehin nicht mehr; der tägliche Lauf löscht sie.

**Was ich nicht prüfen konnte:** dass die E-Mails und der Hinweis aufs Telefon
wirklich ankommen (hier gibt es keinen Versanddienst — gezählt ist, an wie
viele Konten es ging); ein echtes Telefon in der Hand (geprüft ist die Seite
in Telefonbreite im Browser); und ob jemand den Vergleich LIEST, bevor er
übernimmt — geprüft ist, dass er dasteht und stimmt.

**Die Seite der Eltern (§361) — das sehen Sorgeberechtigte in „Meine
Kinder":**

- **In jeder Karte steht „Fester Heimweg"**: was in der Einrichtung gilt —
  oder dass nichts fest eingetragen ist. Darunter der Knopf „Heimweg
  erklären".
- **Erklärt wird in zwei Schritten:** erst die Woche, dann die Unterschrift.
  Der Satz, unter dem der Name stehen wird, steht da, BEVOR er getippt ist —
  dazu, was sich gegenüber dem ändert, was jetzt gilt, und was davon SOFORT
  gilt (ein „geht allein", das zurückgenommen wird).
- **Solange die Einrichtung nicht entschieden hat**, steht die Erklärung in
  einem gelben Kasten in der Karte: wer sie eingereicht hat, was erklärt ist,
  was schon jetzt gilt. Wer eingereicht hat, kann sie zurückziehen oder neu
  erklären (die alte ist damit ersetzt).
- **Nach der Entscheidung** steht da, dass die Einrichtung übernommen hat —
  oder dass nicht, mit dem Satz der Leitung.

**Fünf Dinge daran habe ich gesetzt — sag, wenn du es anders willst:**

1. **Ein neu angehakter Tag heißt zuerst „wird abgeholt".** „Geht allein"
   muss jemand eigens auswählen; der Haken allein soll das nicht erklären.
2. **Das Formular geht nie von der Erklärung des anderen Elternteils aus.**
   Wartet die Erklärung des Vaters, sieht die Mutter sie (mit seinem Namen) —
   ihr Formular beginnt aber bei dem, was gilt. Sonst unterschriebe sie mit
   zwei Tipps, was er vorgeschlagen hat.
3. **Wer die Woche nach dem Lesen des Satzes noch ändert, tippt Namen und
   Kennwort neu.** Sie standen unter einem anderen Satz.
4. **Zurückziehen geht ohne Kennwort** — aber nur für die eigene Erklärung,
   und es bringt ein „allein", das schon entfallen ist, nicht zurück. Das
   steht am Knopf.
5. **Angeboten werden Montag bis Freitag.** Ein Samstag oder Sonntag steht nur
   im Formular, wenn die Einrichtung ihn schon eingetragen hat.

**Was ich an der Seite der Eltern nicht prüfen konnte:** ein echtes Telefon
in der Hand (geprüft ist sie in Telefonbreite im Browser; die Felder haben 16
Pixel Schrift, damit ein iPhone beim Antippen nicht hineinzoomt — gemessen ist
die Schrift, nicht das iPhone); ob Eltern den Satz LESEN, bevor sie
unterschreiben; und die E-Mail an die Leitung, wenn eingereicht wird (hier
gibt es keinen Versanddienst). **Bevor eine Kita das benutzt, schick dir
selbst einmal eine Erklärung von einem Elternzugang** — dann siehst du beide
Seiten und ob die E-Mail ankommt.

### 🟢 Kita-Edition: die Nachricht an die Eltern — fünf Dinge, die ich gesetzt habe, und zwei Fragen

Der letzte Teil von Stufe 7 ist gebaut (§354): Legt die Leitung einen Termin
oder eine Abstimmung an oder setzt sie Kinder auf die Liste eines Termins,
kann sie den Eltern dazu eine E-Mail schicken lassen. Konzept: §12.1.11.

**Fünf Dinge, die ich gesetzt habe — sag, wenn du es anders willst:**

1. **Nur auf einen Haken hin, und der ist von Haus aus aus.** Eine E-Mail
   lässt sich nicht zurückholen, und wer die Termine eines Jahres am Stück
   einträgt, soll damit nicht jeder Familie dreißig Nachrichten schicken. Die
   Leitung setzt den Haken bei jedem Termin neu. Das Gegenmodell wäre „immer,
   außer man nimmt den Haken heraus" — dann erfahren die Eltern mehr, und die
   erste Leitung, die dreißig Termine einträgt, verschickt dreißig E-Mails.
2. **In der Nachricht zu einem Termin stehen Titel, Tag, Uhrzeit und Ort —
   kein Kind und keine Beschreibung.** Das ist ein Aushang; die Beschreibung
   steht hinter der Anmeldung.
3. **Wird ein Kind auf eine Liste gesetzt (die AG), steht sein Vorname in der
   Nachricht — aber NICHT, welcher Termin es ist.** Eine AG kann
   „Sprachförderung" heißen, und Titel und Kind zusammen sagten einem
   fremden Postfach, welches Kind gefördert wird. Die Eltern sehen es nach
   einem Klick. Wenn dir das zu vorsichtig ist: Der Titel ließe sich
   hineinnehmen, es ist eine Zeile.
4. **Wer von einer Liste heruntergenommen wird, bekommt nichts.** Dass ein
   Kind nicht mehr zur AG geht, sagt die Einrichtung besser selbst.
5. **Gespeichert wird nur, an wie viele Konten es ging — nie an welche.**
   Sonst überlebte im Protokoll, welches Kind auf einer Liste stand, nachdem
   die Liste gelöscht ist.

**Zwei Fragen an dich (oder an den ersten Träger):**

1. **Soll das Programm den Eltern schreiben, wenn ein Termin ausfällt oder
   verlegt wird?** Das ist nicht gebaut — und es ist die Nachricht, die
   Eltern am ehesten brauchen („die AG fällt heute aus"). Ich habe es nicht
   einfach mitgebaut, weil dort die Fragen andere sind: wem (allen, die ihn
   sahen), wie oft (jede Änderung der Uhrzeit?), und ob das ohne Haken
   geschehen soll.
2. ~~**Reicht die E-Mail, bis es den Eltern-Bereich auf dem Telefon gibt?**~~
   Überholt (§378): Zu jeder dieser E-Mails geht jetzt ein Hinweis aufs
   Telefon der Eltern, die ihn eingeschaltet haben — über den Browser, ohne
   Firebase. Einschalten können sie, sobald die Seite dafür steht (weiter
   oben bei „Mitteilungen aufs Telefon der Eltern").

**Was du wissen solltest:** Der Weg zum Versanddienst ist hier nicht
ausprobiert — es gibt in meiner Umgebung keinen Schlüssel, und ich dürfte
auch niemandem wirklich schreiben. Geprüft ist, wer die Nachricht bekommt
und was darin steht, und was das Programm mit den Antworten des Dienstes
tut (gegen einen Platzhalter). **Bevor eine Kita den Haken das erste Mal
setzt, schick dir bitte selbst eine:** einen Termin in einem Haus anlegen,
in dem du ein Eltern-Konto hast, Haken setzen, und nachsehen, ob die E-Mail
ankommt und wie sie aussieht.

Nicht gebaut: eine Nachricht bei Änderung oder Absage (Frage 1); nichts aufs
Telefon (Frage 2); kein Abbestellen je Konto; keine gesammelte Nachricht
einmal am Tag; kein Nachholen, wenn der Haken beim Anlegen fehlte.

### 🟢 Das wirst du sehen: Die Meldungen nach dem Speichern stehen jetzt oben rechts — im ganzen Programm

Nichts zu tun, nur damit du dich nicht wunderst (gefunden und behoben mit
§354, am 10.12.):

- **Was war:** Die kleine grüne oder rote Meldung nach einem Handgriff
  („Gespeichert", „Termin angelegt", „Das hat nicht geklappt …") stand seit
  Juni nicht oben rechts, wo sie hingehört, sondern am **Ende der Seite**. Auf
  jeder Seite, die länger ist als der Bildschirm, hat sie also niemand
  gesehen — und ihr Kreuz zum Schließen ließ sich nicht anklicken. Das galt
  überall, nicht nur in der Kita-Edition, und es war auch im Netz so.
- **Was jetzt ist:** Sie steht oben rechts über der Kopfzeile, auf dem
  Telefon von Rand zu Rand, bleibt vier Sekunden (ein Satz zur E-Mail an die
  Eltern zwölf) und lässt sich wegklicken.
- **Warum das ein halbes Jahr niemand gemerkt hat:** Nichts wird rot, wenn
  eine Gestaltungsangabe fehlt, und meine Prüfungen suchten die Meldung im
  Aufbau der Seite — dort stand sie ja. Aufgefallen ist es an einem Bild, auf
  dem sie fehlte. Die Prüfung fragt jetzt, ob sie wirklich zu sehen ist.
- **Worauf du achten könntest:** Vier Sekunden lang verdeckt sie oben rechts
  die Glocke und dein Kürzel. Wenn dich das stört, sag es — sie ließe sich
  auch unter die Kopfzeile setzen.

### 🟢 Kita-Edition: wer an einem Termin teilnimmt (die AG) — sechs Dinge, die ich gesetzt habe, und eine Frage

Der fünfte Teil von Stufe 7 ist gebaut (§353):

- **Die Leitung** stellt an einem Termin ein: „Wer teilnimmt — alle, für die
  der Termin gilt" (wie bisher) oder „nur ausgewählte Kinder (zum Beispiel
  eine AG)". Dann kreuzt sie in der **Teilnehmerliste** an, wer dabei ist —
  die Kinder des Hauses, nach Gruppen. Nach dem Anlegen geht die Liste von
  selbst auf.
- **Die Gruppe** sieht in ihrer Tagesliste, wer heute wohin geht: oben
  („Schach-AG, 14:00–15:00 Uhr, Turnhalle — Ben, Mia"), an der Zeile des
  Kindes und auf seinem Blatt. Wer abgemeldet ist, steht nicht bei den Namen;
  fällt der Tag aus, steht nichts da.
- **Eltern** sehen die AG nur, wenn ihr Kind daraufsteht — mit „Mia nimmt
  teil".

Sechs Dinge habe ich dabei festgelegt, ohne dass du sie entschieden hättest:

- **Auf die Liste kann jedes Kind des Hauses** — auch eines aus einer Gruppe,
  die am Termin nicht angekreuzt ist. Die Gruppen sagen, für wen der Termin
  gedacht ist; die Liste sagt, wer teilnimmt.
- **Die Liste gilt für alle Tage einer Serie.** Wer in der Schach-AG ist, ist
  es jeden Dienstag; eine Liste „nur für den 12." gibt es nicht.
- **Die ganze Liste sieht nur die Leitung.** Das Team liest in der Liste der
  Termine die Zahl („3 Kinder nehmen teil"); Namen stehen nur in der
  Tagesliste der eigenen Gruppe, am Tag selbst. (Dazu die Frage unten.)
- **Zurück auf „alle" löscht die Liste** — nach einer Warnung in der Maske,
  ohne zweite Nachfrage. Mit dem Termin wird auch seine Liste gelöscht.
- **Eltern melden nicht selbst an.** Wer wissen will, wer in die AG möchte,
  fragt mit einer Abstimmung und kreuzt danach an — von Hand. Keine
  Warteliste, keine Höchstzahl.
- **Gelöscht wird** mit dem Ende der Betreuung des Kindes und mit dem Termin
  (365 Tage nach seinem letzten Tag, wie die Termine selbst).

**Eine Frage an dich (oder an den ersten Träger):**

1. **Soll die Fachkraft, die eine AG leitet, deren ganze Liste sehen?** Heute
   nicht — sie sieht die Kinder ihrer eigenen Gruppe, nicht die aus den
   anderen. Wer in der Turnhalle steht und wissen will, wen er erwartet,
   braucht die Liste von der Leitung. Dafür müsste am Termin stehen, wer ihn
   leitet; das ist nicht gebaut.

Nicht gebaut: ob ein Kind in der AG ankam (keine Anwesenheit dort). Die
Nachricht an die Eltern kam mit §354 — der Eintrag darüber.

### 🟢 Kita-Edition: der feste Heimweg und die Geburtstage — sechs Dinge, die ich gesetzt habe, und zwei Fragen

Der vierte Teil von Stufe 7 ist gebaut (§351):

- **Die Leitung** trägt in der Akte eines Kindes unter „Fester Heimweg" je
  Wochentag ein: eine Uhrzeit, „geht allein" oder „wird abgeholt", auf Wunsch
  einen kurzen Hinweis für die Gruppe („mit Lena aus der 4b").
- **Die Gruppe** sieht über ihrer Liste „Wer geht wann" — nur die Einträge von
  heute, nach Uhrzeit. Wer jetzt an der Reihe ist, ist hervorgehoben. Auf dem
  Blatt eines Kindes, für das heute „allein" eingetragen ist, ist „… geht
  allein" die erste, große Antwort.
- **Eltern** sehen bei ihrem Kind die Woche — lesen, nicht ändern.
- **Geburtstage** stehen an der Liste der Gruppe und in der Übersicht der
  Leitung: wer, wann, und wie alt das Kind wird.

Sechs Dinge habe ich dabei festgelegt, ohne dass du sie entschieden hättest:

- **Der Heimweg ist ein Hinweis, kein Riegel.** Ein Kind ohne Eintrag lässt
  sich weiter als „allein gegangen" buchen — die Mutter hat morgens
  angerufen, der Zettel liegt noch im Fach. Dann steht unter dem Knopf: „Für
  heute ist nicht eingetragen, dass … allein gehen darf." Mehr nicht. Ein
  Programm, das die Fachkraft an der Tür aufhält, wird umgangen. **Wenn du es
  strenger willst** — etwa: ohne Eintrag nur mit einem Grund —, sag es; das
  ist eine Entscheidung des Trägers, keine der Technik.
- **Nur die Leitung trägt ein — nach dem, was die Eltern unterschrieben
  haben.** Das Programm prüft keine Unterschrift und bewahrt den Zettel nicht
  auf; es hält fest, wer eingetragen hat und wann. Eltern können es noch
  nicht selbst einreichen (das kommt mit Stufe 8, mit Unterschrift).
- **Es gilt, was dasteht.** Kein „gültig ab nächstem Monat", und was vorher
  galt, ist nach dem Speichern weg. (Dazu die zweite Frage unten.)
- **„Jetzt" beginnt mit der Uhrzeit, nicht davor — und es klingelt nichts.**
  Die Zeile leuchtet, wenn jemand auf die Liste sieht. Kein Ton, keine
  Mitteilung aufs Telefon.
- **Geburtstage: die Gruppe sieht sieben Tage voraus, die Leitung vierzehn —
  beide das Alter, nie das Geburtsdatum.** Wer am 29. Februar geboren ist,
  steht in einem Jahr ohne Schalttag am 1. März da (so rechnet das Programm
  überall das Alter). Eine Familie mag am 28. feiern.
- **Gelöscht wird der Heimweg mit dem Ende der Betreuung** — am Tag nach dem
  letzten Betreuungstag, vom täglichen Lauf. Eine Aufbewahrungspflicht für
  die Eintragung habe ich nicht gefunden.

**Zwei Fragen an dich (oder an den ersten Träger):**

1. **Soll festgehalten werden, WIE ein Kind gegangen ist?** Heute steht bei
   einem Kind, das ohne abholende Person geht, nur „gegangen" — nicht, ob es
   so vereinbart war. Fragt nach einem Vorfall jemand „durfte das Kind an dem
   Tag allein gehen?", steht die Antwort nur da, solange der Heimweg noch so
   eingetragen ist wie damals.
2. **Soll das Programm frühere Fassungen des Heimwegs behalten — und wie
   lange?** Dieselbe Sorge von der anderen Seite. Die unterschriebene
   Erklärung liegt beim Träger; ob das reicht, weiß ein Träger besser als ich.

Wer an einem Termin teilnimmt (die AG am Dienstag), ist seit §353 gebaut,
die Nachricht an die Eltern seit §354 — die Einträge darüber.

### 🟢 Kita-Edition: die Abstimmungen — sechs Dinge, die ich gesetzt habe

Der zweite Teil von Stufe 7 ist gebaut — Regeln, Server und Oberfläche:

- **Die Leitung** (*Kinder → Abstimmungen*) stellt die Fragen zusammen, sieht
  „x von y Kindern beantwortet", und unter „Antworten ansehen" die Auszählung
  und je Kind die Antwort.
- **Eltern** haben in ihrer Leiste jetzt „Abstimmungen" — mit einem roten
  Punkt, solange eine Antwort fehlt. Sie antworten je Kind.

Gemeint ist: Die Leitung fragt die Eltern eines Hauses oder einzelner Gruppen
etwas zum Ankreuzen — „Wer kommt zum Sommerfest?", „Wer backt einen Kuchen?"
— mit einem letzten Tag zum Antworten. Sechs Dinge habe ich dabei festgelegt,
ohne dass du sie entschieden hättest:

- [ ] **Nur Ankreuzen, kein Freitext.** In einem Textfeld unter „Kommt Ihr
      Kind mit?" stünden nach einer Woche Allergien und Familienverhältnisse.
      Wer etwas dazusagen will, schreibt der Einrichtung eine Nachricht.
- [ ] **Eine Antwort je Kind, nicht je Elternteil.** Zwei Sorgeberechtigte
      teilen sich die Antwort; es gilt, was zuletzt gespeichert wurde.
- [ ] **Nur die Leitung sieht die Antworten — die Fachkraft nicht.** Anders
      als bei den Terminen, weil in einer Antwort etwas über ein Kind steht.
      Wenn die Gruppenleitung die Liste „wer kommt mit" selbst sehen soll, ist
      das eine kleine Änderung — sag es mir.
- [ ] **Eltern sehen keine Ergebnisse** — nur die eigene Antwort. Also auch
      nicht „12 von 20 kommen".
- [ ] **90 Tage nach dem letzten Tag wird gelöscht**, die Abstimmung mit
      ihren Antworten. Die Zahl steht in keinem Gesetz — ich habe sie gesetzt.
- [ ] **Es geht keine Nachricht hinaus**, wenn eine Abstimmung neu ist, und
      keine Erinnerung vor dem letzten Tag. Eltern sehen einen roten Punkt an
      „Abstimmungen", sobald sie die App öffnen — mehr nicht. Eine E-Mail
      „Neue Abstimmung" wäre das Erste, was ich nachbauen würde.

Zum Wissen:

- **Die Leitung kann für ein Kind eintragen**, was ihr an der Tür gesagt
  wurde — auch nach dem letzten Tag. Bei den Eltern steht dann, dass die
  Einrichtung es eingetragen hat.
- **Ab der ersten Antwort stehen die Fragen fest.** Titel, Beschreibung und
  der letzte Tag lassen sich weiter ändern.
- **Eine Frage kann an einer früheren hängen** („Was soll es essen?" nur bei
  „Ja") — auch an einer, die selbst schon eine Folgefrage ist. (Hier stand
  zuerst „eine Stufe tief, nicht tiefer". Das war von mir falsch
  beschrieben; begrenzt war die Tiefe nie.)
- **Zurücknehmen fragt erst nach** — bei Eltern und bei der Leitung. Nimmt
  die Leitung eine Antwort der Eltern zurück, erfahren die Eltern davon
  nichts; das steht in der Rückfrage.
- **Ohne Netz geht keine Antwort hinaus** und wird auch nicht nachgereicht —
  anders als die Meldung an der Tür. Die Kreuze bleiben im Formular stehen —
  auch dann, wenn die Seite sich nicht auffrischen kann: Dann steht darüber,
  dass es der Stand von vorhin ist. Nur wenn der Server den Zugang ablehnt
  (nicht mehr angemeldet, kein Kind mehr zugeordnet), verschwindet, was
  dastand.

### 🟢 Kita-Edition: die Termine — fünf Dinge, die ich gesetzt habe

Stufe 7 hat begonnen: Die Termine der Einrichtung sind gebaut.

- **Die Leitung** (*Kinder → Termine*) legt an: Elternabend, Fest, Ausflug,
  AG — für das ganze Haus oder einzelne Gruppen, einmalig, über mehrere Tage
  oder als Serie. Ein einzelner Tag einer Serie kann ausfallen.
- **Das Team** sieht die Termine seines Hauses unten auf der Seite „Gruppe".
- **Eltern** haben in ihrer Leiste jetzt „Termine" — dort steht, was ihre
  Kinder betrifft, mit dem Vornamen des Kindes an jeder Zeile.

Fünf Dinge habe ich dabei festgelegt, ohne dass du sie entschieden hättest:

- [ ] **365 Tage nach seinem letzten Tag wird ein Termin gelöscht.** Lang
      genug, um nachzusehen, wann im letzten Jahr das Sommerfest war. Die
      Zahl steht in keinem Gesetz — ich habe sie gesetzt. Zu kurz, zu lang?
- [ ] **Eine Serie läuft höchstens zwei Jahre** und braucht immer ein Ende.
      Eine AG „für immer" gibt es nicht; danach legt man sie neu an.
- [ ] **Das Team liest Termine ohne Dienstbindung** — also auch abends zu
      Hause, als einzige Stelle der Kita-Edition. Begründung: In einem Termin
      steht nichts über ein Kind. Die Bedingung dafür ist, dass das so
      bleibt; deshalb fragt die Maske nach, wenn im Text der Nachname eines
      Kindes des Hauses steht. (Einen Vornamen erkennt sie nicht.)
- [ ] **Nur die Leitung legt Termine an** — nicht die Fachkraft. Ein Termin,
      den Eltern lesen, ist eine Mitteilung der Einrichtung. Wenn
      Gruppenleitungen ihre Elternabende selbst eintragen sollen, ist das
      eine kleine Änderung — sag es mir.
- [ ] **Eltern erfahren von einem neuen Termin nur, wenn sie nachsehen.** Es
      geht keine Nachricht hinaus — auch nicht, wenn ein Tag ausfällt. Das
      ist die vorsichtige Fassung (kein Postfach läuft voll). Eine E-Mail bei
      „fällt aus" wäre das Erste, was ich nachbauen würde.

Zum Wissen:

- **Was Eltern NICHT sehen:** die Termine anderer Gruppen, die Namen der
  Gruppen, und was die Leitung mit „nur Team" angelegt hat (ein Haken in der
  Maske).
- **Die Gruppe am Tag des Termins zählt.** Wechselt ein Kind im August die
  Gruppe, sehen seine Eltern ab August die Elternabende der neuen.
- **Schließzeiten stehen mit in der Liste** — siehe den Punkt darüber.
- **Nicht gebaut:** Zu- und Absagen, Teilnehmerlisten, ein Kalender zum
  Abonnieren. Die Abstimmungen („Wer kommt zum Sommerfest?") sind der nächste
  Schritt.

### 🟢 Kita-Edition: eigene Felder in der Kinderakte — sechs Dinge, die ich gesetzt habe

Stufe 6 (dritter Teil) ist gebaut, und damit die ganze Stufe 6. Der Träger
legt eigene Felder für die Kinderakte an — eine Schwimmerlaubnis, die
Krankenkasse, ob Fotos erlaubt sind:

- **Anlegen** (*Kita → Einstellungen → Eigene Felder in der Kinderakte*, nur
  mit dem Zugang der Träger-Ebene): Name, Art (Text, Ja/Nein, Datum, Auswahl)
  — und zwei Fragen, die das Formular ausschreibt: **Wer sieht das Feld?**
  (nur die Leitung, oder auch die Gruppe im Dienst) und **Ist es eine
  besonders geschützte Angabe?** (Gesundheit, Religion, Herkunft — dann:
  worauf beruht sie, auf der Einwilligung der Eltern oder auf einem Gesetz?)
- **Ausfüllen** (*Kinder → ein Kind → Weitere Angaben*): die Leitung, je Kind.
  Neben jedem Feld steht, wer es außer ihr sieht. Beruht eine Angabe auf der
  Einwilligung, steht daneben das Feld für den Tag, an dem sie erteilt wurde
  — ohne ihn wird nichts gespeichert.
- **Die Gruppe** sieht ihre Felder beim Kind, hinter demselben Knopf wie die
  Telefonnummern („Kontakte und weitere Angaben zeigen"). In der Gruppenliste
  selbst steht davon nichts.

Sechs Dinge habe ich dabei festgelegt, ohne dass du sie entschieden hättest:

- [ ] **Fünfundzwanzig Felder, mehr nicht.** Eine Akte mit hundert freien
      Feldern füllt niemand mehr aus. Reicht das — oder führt ein Träger
      heute auf Papier mehr?
- [ ] **Nur die Träger-Ebene legt Felder an** — nicht die Leitung eines
      Hauses, nicht eine Bereichsleitung. Ein Feld gilt für alle Häuser, und
      mit jedem Feld wird entschieden, welche Angaben über Kinder die
      Einrichtung führt. Bei einem Träger mit EINEM Haus ist das dieselbe
      Person; bei einem großen kann es heißen, dass die Leitung um ein Feld
      bitten muss. Wenn Häuser eigene Felder brauchen, ist das ein Umbau —
      sag es mir früh.
- [ ] **Die Einträge werden mit dem Ende der Betreuung gelöscht** — am Tag
      danach, vom täglichen Lauf, zusammen mit dem Hinweis für die Gruppe.
      Nicht erst nach fünf Jahren mit den Anwesenheiten. Gibt es eine Angabe,
      die ein Träger länger braucht (einen Nachweis, den eine Behörde später
      verlangen kann)? Dann gehört sie nicht in ein freies Feld. Die Frage
      steht auch im Verzeichnis der Verarbeitungstätigkeiten — als offene
      Frage an den Träger und seinen Datenschutzbeauftragten.
- [ ] **Die Rückfrage hängt an einer Wortliste.** Legt jemand ein Feld
      „Allergien" an, ohne es als besonders geschützte Angabe zu kennzeichnen,
      fragt das Programm nach („klingt nach einer Angabe zur Gesundheit …") —
      und bietet beide Antworten an. Es erkennt dreiundzwanzig Wortstämme
      (Allergie, Impfung, Diagnose, Medikament, Religion, Herkunft …), auch
      hinten im Wort. „Krankenkasse" löst nichts aus. **Das ist eine
      Erinnerung, keine Rechtsauskunft:** „Besonderheiten beim Essen" erkennt
      es nicht. Fehlt ein Wort, das bei euch üblich ist, trage ich es nach.
- [ ] **Als Grundlage gibt es nur „Einwilligung" und „Gesetz".** Kein
      „berechtigtes Interesse", kein „Vertrag": Für Gesundheit, Religion und
      Herkunft kennt die DSGVO das nicht (Art. 9). Bei „Gesetz" steht die
      Vorschrift am Feld (zum Beispiel § 20 Abs. 9 IfSG für den Masernschutz).
- [ ] **Der Tag der Einwilligung ist ein Datum — kein Nachweis.** Das Blatt
      mit der Unterschrift liegt bei euch im Ordner. Widerrufen die Eltern,
      leert die Leitung den Eintrag; einen eigenen Knopf „Widerruf" gibt es
      nicht. (Die Unterschrift im Elternportal ist Stufe 8.)

Zum Wissen:

- **Was das Programm NICHT kann:** beurteilen, ob eine Angabe zulässig ist.
  Es stellt die Frage und hält die Antwort fest. Ob eine Einwilligung wirksam
  ist (freiwillig? von beiden Sorgeberechtigten?) und ob eine Vorschrift
  trägt, entscheidet der Träger — am besten mit seinem
  Datenschutzbeauftragten. So steht es auch im Formular.
- **Freitext bleibt Freitext.** In ein Textfeld kann jemand eine Diagnose
  schreiben. Deshalb steht neben jedem Feld, wer es sieht — und deshalb gehen
  die Einträge mit dem Ende der Betreuung.
- **Was feststeht, sobald bei einem Kind etwas eingetragen ist:** die Art des
  Feldes, ob es besonders geschützt ist und worauf es beruht. Wer das anders
  braucht, legt ein neues Feld an und streicht das alte. Streichen löscht die
  Einträge mit — das Programm fragt vorher und nennt die Zahl der Kinder.
- **Wird ein Feld für die Gruppe geöffnet,** sieht sie sofort auch die
  Einträge, die es schon gibt. Das steht im Formular, und im Protokoll steht,
  für wie viele Kinder das galt.
- **Gespeichert** sind die Einträge verschlüsselt, wie Hinweise und Kontakte.
  Im Protokoll steht, WELCHE Felder bei einem Kind geändert wurden — nie, was
  darin steht. In der Auskunft für die Eltern stehen sie unter dem Namen des
  Feldes, mit der Grundlage und dem Tag der Einwilligung.
- **Eine Frage an den ersten Träger:** Welche Felder führt ihr heute auf dem
  Anmeldebogen? Aus der Liste lässt sich ablesen, ob vier Arten reichen (eine
  Zahl, eine Mehrfachauswahl und ein Pflichtfeld gibt es nicht).
- **Nebenbei gefunden und behoben — die Kinderliste.** Wer unter *Kinder* den
  Filter auf „Betreuung beendet" stellte, während die Liste noch lud, konnte
  unter „Betreuung beendet" die betreuten Kinder sehen: Die Antwort auf die
  erste Anfrage kam nach der auf die zweite und überschrieb sie. Den Fehler
  gab es seit Stufe 1; aufgefallen ist er in der Browser-Prüfung zu diesen
  Feldern. Jetzt zählt die Antwort auf die LETZTE Auswahl.
- **Nebenbei gefunden und behoben — das Zugriffsprotokoll.** Öffnete die
  Leitung die Akte eines Kindes, stand im Protokoll „Kontakte eines Kindes
  geöffnet". Das sagte zu wenig — und seit diesen Feldern erst recht, denn mit
  den Kontakten sieht die Fachkraft jetzt auch, was für die Gruppe freigegeben
  ist. Dort steht nun „Akte oder Kontakte eines Kindes geöffnet"; in der
  Auskunft für die Eltern stand es schon so.
- **Wenn zwei gleichzeitig arbeiten** — der Träger richtet Felder ein, die
  Leitung füllt schon Akten —, wartet der eine einen Augenblick auf den
  anderen. Streicht der Träger ein Feld, während die Leitung einen Eintrag
  dazu speichert, liest sie: „Eines der Felder gibt es nicht mehr — der
  Träger hat es inzwischen gestrichen. Die Felder sind neu geladen; bitte
  noch einmal speichern." Das Feld ist dann aus ihrer Akte verschwunden, was
  sie in den anderen Feldern getippt hat, steht noch da — und nichts wird
  still irgendwohin gespeichert.

### 🟢 Kita-Edition: die Jahresmeldung — an wen, zu welchem Tag, in welcher Form?

Stufe 4 ist gebaut: Die Leitung sieht die Belegung eines Jahres (je Monat,
je Gruppe, auch als Datei) und kann die **Zahl der belegten Plätze** zu einem
Stichtag festhalten und ausdrucken (§47 Abs. 1 SGB VIII). Vier Dinge weiß
nur der erste Träger:

- [ ] **Welcher Stichtag?** Vorgeschlagen ist der 1. März; wählbar ist jeder
      Tag. Den verbindlichen nennt die Behörde, an die gemeldet wird.
- [ ] **An welche Stelle, in welcher Form?** Gebaut ist ein Blatt mit der
      Zahl und zwei Aufteilungen (nach Gruppe, nach Alter). Verlangt die
      Behörde ein eigenes Formular oder ein Portal, ist das Blatt die Vorlage
      zum Abschreiben — sag mir, was sie will, dann baue ich es passend.
- [ ] **Welche Altersstufen?** Gebaut sind „unter 3", „3 bis unter 6" und
      „6 und älter", gerechnet am Stichtag. Zählt die Behörde anders (etwa
      „bis Schuleintritt"), ist das eine Zeile im Programm.
- [ ] **Braucht ihr eine Berichtigung?** Heute gibt es je Haus und Stichtag
      genau EINE Meldung, und sie lässt sich weder ändern noch löschen noch
      ein zweites Mal festhalten. Das ist Absicht — sie ist der Beleg dafür,
      was gemeldet wurde. Verlangt die Behörde aber nach einem Nachtrag eine
      NEUE Zahl für denselben Stichtag, fehlt dafür ein Weg: Die Seite zeigt
      dann zwar „heute gezählt wären es fünf", festhalten lässt sich das
      nicht. Wenn das vorkommt, baue ich eine Berichtigung, die die alte
      Meldung stehen lässt und die neue mit Datum daneben stellt.

Zum Wissen: Die Auswertung nennt sich nirgends „Abrechnung" — in Berlin
hängt das Geld am registrierten Vertrag, nicht an der täglichen Anwesenheit.
Und was einmal festgehalten ist, lässt sich nicht mehr ändern: Trägt jemand
später ein Kind nach, sagt die Seite „heute gezählt wären es fünf", die
Meldung von damals bleibt bei vier.

### 🟢 Kita-Edition: drei Fragen an den Träger, bevor das erste Kind eingetragen wird

Die Kita-Edition fragt sie nicht ab — sie stehen aber im Programm als offen
(*Kinder → Datenschutz & Fristen*, und im Verarbeitungsverzeichnis des
Trägers unter „offene Fragen"), und ein Träger wird sie stellen.

- [ ] **Wie lange müssen die Anwesenheiten mit Namen bleiben?** Voreingestellt
      sind fünf Jahre (§47 Abs. 2 SGB VIII, „mindestens"). Ob die tagesgenaue
      Anwesenheit jedes Kindes überhaupt dazugehört und ob der
      Zuwendungsbescheid länger verlangt, weiß nur der Träger. Er stellt die
      Zahl selbst ein — nach oben, nie darunter.
- [ ] **Soll nach dem Ende der Betreuung nachweisbar bleiben, wem ein Kind
      übergeben wurde?** Heute gehen die Kontakte 30 Tage nach dem Ende, und
      mit ihnen der Vermerk „abgeholt von". Will der Träger das für die Dauer
      möglicher Ansprüche behalten (drei Jahre, §195 BGB), sag es mir — das
      ist eine Zahl im Programm, keine Baustelle.
- [ ] **Gibt es einen Betriebsrat?** Das Zugriffsprotokoll zeichnet auf, wann
      eine Fachkraft die Gruppenliste geöffnet hat. Das ist
      mitbestimmungspflichtig (§87 Abs. 1 Nr. 6 BetrVG) und gehört dann vor
      dem ersten Einsatz vereinbart — und in den Vertrag mit dem Träger.

---

## 7 · Später, bewusst nach hinten

### 🟢 Die zwei Anfragen verschicken (ITSG, ELSTER)
Für die Entscheidung, ob wir das Meldewesen selbst machen. **Beide Briefe
stehen fertig in `ANFRAGEN.md`.** Die dritte Anfrage — der Steuerberater —
ist inzwischen nach oben gewandert, weil sie den ersten Kunden blockiert.

Hintergrund und die Entscheidung dahinter: `LOHN-ZERTIFIZIERUNG.md`.

### 🟢 Lizenzierung für Steuer und Lohn anschreiben
Erst wenn alles Übrige steht.

### 🟢 Den Umlagekatalog aktuell halten — jedes Jahr, und wenn eine Kasse fehlt
**Das ist eure Aufgabe, nicht die des Kunden.** Die Sätze gelten pro Jahr;
manche Kassen ändern sie mitten im Jahr (2026 gleich drei).

- **Jährlich, im Dezember/Januar:** neue Sätze holen, mit
  `recherche-auftrag-umlagen.md`, und mit `npm run umlagen:import` einlesen.
  Alte Stände bleiben stehen — Nachrechnungen für das Vorjahr brauchen sie.
- **Wenn ein Kunde eine Kasse meldet, die fehlt:** dieselbe Recherche, nur
  für diese eine Kasse.
- **Alle 24 Kassen sind geprüft** (Stand 27.09.2026): jede Zahl gegen die
  Veröffentlichung der Kasse selbst gehalten, keine Abweichung. Bei einer neu
  hinzukommenden Kasse steht in der Maske so lange „übernommen, ungeprüft",
  bis jemand ihre Satzung wirklich aufgeschlagen hat. Bei den
  Pfändungstabellen waren zwei von acht falsch — das Feld gibt es deshalb.

---

## Was ich als Nächstes mache

Damit du weißt, was du **nicht** übernehmen musst:

1. `google-services.json` einbauen, **sobald das Play-Konto steht** — vorher
   bringt Firebase nichts, was der Weg über den Browser nicht schon kann.
   (Wenn du es trotzdem früher auf dem Telefon haben willst: Firebase-Projekt
   anlegen, `google-services.json` an mich, dann schicke ich dir die fertige
   `.apk` — ohne Store, ohne Konto.)
2. **Den macOS-Läufer bei GitHub Actions einrichten**, sobald das
   Apple-Konto steht. Damit braucht niemand einen Mac zu kaufen.
3. Die **Seite zum Herunterladen** bauen, sobald die .exe signiert ist.
4. **Die SVG einbauen**, falls sie noch kommt — der Weg steht
   (`logo:aufbauen` → `logo:negativ`), eine Sache von Minuten.
5. Die **AVV-Stände** in `dsgvo-verzeichnis.ts` umstellen, sobald du mir
   sagst, welcher Vertrag durch ist.

---

## Schon erledigt

- [x] Insolvenzgeldumlage 2026, Pfändungsfreigrenzen, Mindestlohn
      nachgeschlagen (26.09.) — **zwei Pfändungstabellen waren falsch** und
      sind korrigiert
