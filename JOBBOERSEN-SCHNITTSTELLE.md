# Jobbörsen: stellenanzeigen.de, Regio-Jobanzeiger, Yourfirm

§292. Was umgesetzt ist, worauf es beruht, und was offen bleibt.

## Was diese Schnittstelle ist

Sie **liest**. Wörtlich aus der Beschreibung des Anbieters:

> Über diese Schnittstelle können Sie Ihre veröffentlichten Stellenanzeigen
> inklusive Tracking-Daten automatisiert abrufen.

Es gibt genau zwei Wege, beide `GET`:

| Weg | Was er liefert |
|---|---|
| `GET /accounts` | Die Konten, die am API-Schlüssel hängen (`identifier`, `display`) |
| `GET /job-ads-with-tracking` | Die Anzeigen samt Zählern, seitenweise im Hydra-Format |

**Eine Anzeige veröffentlichen kann man darüber nicht.** Das ist keine Lücke
in dieser Umsetzung, sondern der Umfang der Schnittstelle. Geschaltet wird
weiterhin im Kundenportal der jeweiligen Börse. Es steht hier und in der
Oberfläche, damit niemand sucht, wo das Veröffentlichen geblieben ist.

## Der Weg HINAUS: der Stellenfeed

§148/§295. Anzeigen gehen nicht über die Schnittstelle oben hinaus, sondern
über einen **XML-Feed**, den die Börse sich selbst abholt. Das ist der
übliche Weg und der einzige, der ohne Vertrag funktioniert.

```
https://okun-workforce.com/karriere/<adresse-des-betriebs>/stellen.xml
```

Die Adresse steht im Programm unter **Recruiting → Karriereseite**, direkt
unter dem Link zur Seite. Der Börse schickt man genau diese eine Zeile; sie
trägt sie bei sich ein und holt den Feed ab da mehrmals täglich.

**Drei Voraussetzungen, sonst antwortet der Feed mit 404.** Sie gelten alle
schon für die Karriereseite selbst, sind also meist erfüllt:

1. Der Betrieb hat eine Adresse für die Karriereseite vergeben.
2. Die Seite ist eingeschaltet **und** hat ein Impressum (§5 DDG).
3. Mindestens eine Anzeige steht auf „veröffentlicht".

**Was im Feed steht** — Titel, Datum, unsere Stellen-Kennung, Adresse der
Anzeige, Betrieb, Straße, Ort, PLZ, Land, Beschäftigungsart (deutsch **und**
als schema.org-Wert), Gehalt, Wochenstunden, Vertragsart, Beginn und der
Fließtext mit Aufgaben, Profil und Angebot.

**Was bewusst NICHT drinsteht, und warum:**

| | Grund |
|---|---|
| Ansprechpartner, Kontakt-E-Mail | Die Felder gibt es, standen aber nie öffentlich. Sie jetzt an drei fremde Portale zu schicken wäre eine neue Weitergabe personenbezogener Daten, die niemand entschieden hat. Beworben wird über unsere Karriereseite. |
| Ablaufdatum | Es gibt kein Feld „Anzeige läuft bis". Das Ende einer **Befristung** dafür zu nehmen wäre falsch — eine Ausbildung bis 2030 stünde bis 2030 online. Eine geschlossene Anzeige verschwindet statt dessen aus dem Feed; so lesen Börsen einen Feed. |

**Der Kreis schließt sich:** `<referencenumber>` im Feed ist unsere
Stellen-Kennung, und die Tracking-Schnittstelle oben ordnet eine Anzeige über
`externalOrderNr` derselben Stelle zu. Trägt die Börse die Nummer aus dem
Feed dorthin durch, läuft die Zuordnung ohne Handarbeit — veröffentlicht über
den Feed, gemessen über die Schnittstelle.

**Was am Feed nicht geprüft ist:** ob diese drei Börsen ihn in genau dieser
Form annehmen. Das Schema ist das von Indeed, das verbreitetste; Börsen
überlesen, was sie nicht kennen. Welche Abweichung eine von ihnen verlangt,
sagt uns erst ihre Rückmeldung auf den ersten Testfeed — dafür ist er da.

### §296 Vor dem Absenden: „Feed prüfen"

Unter **Recruiting → Karriereseite** steht ein Knopf **„Jetzt prüfen"**. Er
beantwortet die beiden Fragen getrennt, die sonst beide als „nichts
passiert" enden:

| Frage | Antwort |
|---|---|
| Kann der Feed überhaupt abgerufen werden? | Sonst: welche der vier Voraussetzungen fehlt, und was dagegen zu tun ist |
| Lohnt sich, was drinsteht? | Je Anzeige: fehlendes Gehalt, zu kurze Beschreibung, fehlender Ort, überlanger Titel |

Das erste ist ein **Hindernis**, das zweite ein **Rat** — die Trennung ist
der Zweck. Beides in einen Topf zu werfen hieße „3 Probleme" zu melden, wo
zwei davon Geschmacksfragen sind, und beim dritten Mal liest es niemand mehr.

Dazu zeigt er auf Wunsch den erzeugten Feed im Wortlaut („Zeigen, was die
Börse bekommt") und legt ein **fertiges Anschreiben** bei, das die Adresse
enthält und ausdrücklich darum bittet, unsere `<referencenumber>` als externe
Bestellnummer zu übernehmen — daran hängt die automatische Zuordnung der
Tracking-Daten weiter oben.

## Der Schlüssel — was die Spezifikation dazu sagt

Nachgelesen am **29.11.2026**, wörtlich aus der Beschreibung:

```json
"securitySchemes": {
  "bearer": {
    "type": "http",
    "scheme": "bearer",
    "description": "API key obtained from account settings.
                    The API key is used to both authenticate and identify the user."
  }
}
```

Also: **ein einziger Schlüssel, als `Authorization: Bearer <schlüssel>`.** Kein
Benutzername, kein Passwort, kein Token-Endpunkt, kein OAuth. Der Schlüssel
beweist zugleich, WER fragt — deshalb ist er streng genommen auch die
Kontokennung und gehört entsprechend behandelt (bei uns: verschlüsselt, nie
wieder ausgegeben, siehe unten).

**Woher der Schlüssel kommt, sagt die Beschreibung ebenfalls — und es ist
nichts, was sich hier erzeugen ließe:**

> „Ihren persönlichen API-Key finden Sie im Kundenportal und können diesen
> dort direkt kopieren."

Der Ablauf, wieder wörtlich:

> „Die Nutzung erfolgt in zwei einfachen Schritten:
> - Rufen Sie zunächst über den Endpoint „Accounts abrufen" Ihre Account ID ab.
> - Verwenden Sie anschließend diese Account-ID zusammen mit Ihrem API Key, um
>   Ihre Stellenanzeigen und Tracking-Daten abzurufen."

Genau so macht es `jobboerse-abruf.ts`: erst `/accounts`, dann
`/job-ads-with-tracking?accountId=…`. `accountId` ist der **einzige
Pflichtparameter**; `page`, `itemsPerPage` (höchstens 100), `jobTitle`,
`fromDate`, `toDate`, `company`, `location`, `jobId` und `jobIds[]` sind
freiwillige Filter. Wir benutzen `page` und `itemsPerPage` — wer alles holt,
braucht keine Filter.

## Die Zähler

Je Anzeige fünf, unter `trackingDataByPortal.onlyPortal` — mit Leerzeichen im
Namen, so wie der Anbieter sie schreibt:

| Beim Anbieter | Bei uns | Bedeutung |
|---|---|---|
| `Impressions` | Eingeblendet | Die Anzeige war in einer Trefferliste zu sehen |
| `Job View` | Geöffnet | Jemand hat sie angeklickt |
| `Qualified Jobview` | Länger gelesen | Jemand ist dabeigeblieben |
| `Application Action` | Bewerbung begonnen | Der Bewerbungsweg wurde gestartet |
| `Job Apply Completed` | Abgeschickt | Die Bewerbung ging raus |

Daraus rechnet die Oberfläche die **Bewerbungen je hundert Einblendungen**.
Das ist die Zahl, mit der sich zwei Börsen vergleichen lassen.

Gelesen wird über **alle** Schlüssel unter `trackingDataByPortal`, nicht nur
`onlyPortal`. Der Name legt nahe, dass dort später weitere stehen können;
käme eines Tages ein zweites Portal dazu, zählten wir sonst zu wenig — und
niemand merkte es.

## Zwei Fallen in der Antwort

1. **`hydra:member` ist NICHT die Liste der Anzeigen.** Es ist eine Liste von
   Umschlägen; jeder trägt `amountOfJobs`, `amountOfPages` und erst darin
   `data` mit den Anzeigen. Wer sie für die Anzeigenliste hält, bekommt null
   Anzeigen — und hält das für „nichts geschaltet".
2. **Die Zähler heißen mit Leerzeichen.** `'Job View'`, nicht `jobView`. Wer
   das falsch abschreibt, bekommt überall Nullen, und eine Auswertung voller
   Nullen sieht aus wie „die Börse bringt nichts".

Beides steht in `src/lib/__tests__/jobboerse.test.ts` als eigene Prüfung.

## Worauf das beruht — und was ungeprüft ist

Umgesetzt wurde gegen die veröffentlichte OpenAPI-Beschreibung, Fassung
**3.1.0**, Titel **„User Portal"**, Version **1.0.0**. Sie steckt in der
Dokumentationsseite selbst (Stoplight Elements,
`docs.apiDescriptionDocument`).

**Lesbar war von hier aus nur `regio-jobanzeiger.de`.** Die beiden anderen
antworten aus diesem Land nicht — **am 29.11.2026 noch einmal nachgemessen,
unverändert**:

```
$ curl -o /dev/null -w "%{http_code}" https://www.stellenanzeigen.de/kundenportal/api-docs/
403   Unfortunately, our service is not available in your country. :(

$ curl -o /dev/null -w "%{http_code}" https://www.yourfirm.de/kundenportal/api-docs/
403   Unfortunately, our service is not available in your country. :(

$ curl -o /dev/null -w "%{http_code}" https://www.regio-jobanzeiger.de/kundenportal/api-docs/
200   (Stoplight-Seite mit eingebetteter Beschreibung)
```

Es ist eine Sperre nach Herkunftsland, keine Störung: Dieselbe Adresse
antwortet, sobald jemand sie aus Deutschland abruft. Wer dort hineinsehen
kann, braucht dafür nichts weiter als einen Browser in Deutschland.

Daraus folgt, was offen ist:

| | Adresse | Beschreibung gelesen |
|---|---|---|
| Regio-Jobanzeiger | `https://www.regio-jobanzeiger.de/kundenportal/api` | ✅ ja |
| stellenanzeigen.de | `https://www.stellenanzeigen.de/kundenportal/api` | ❌ nach dem Muster gebildet |
| Yourfirm | `https://www.yourfirm.de/kundenportal/api` | ❌ nach dem Muster gebildet |

Dass alle drei dieselbe Schnittstelle sprechen, ist **wahrscheinlich** (gleicher
Pfad der Dokumentation, gleicher `operationId`, und Regio-Jobanzeiger ist aus
Yourfirm hervorgegangen), aber **nicht nachgemessen**. Die Oberfläche sagt das
bei den beiden Börsen ausdrücklich, statt es für geprüft auszugeben.

**Zu klären beim ersten echten Schlüssel:** Ob `stellenanzeigen.de` und
`yourfirm.de` unter derselben Adresse antworten. Wenn nicht, ist es eine Zeile
in `BOERSEN` in `src/lib/jobboerse.ts`.

## Wie es im Programm liegt

| Datei | Wofür |
|---|---|
| `src/lib/jobboerse.ts` | Die Schnittstelle als Bedeutung: Adressen, Antworten lesen, Fehler erklären, Zuordnung zur eigenen Stelle. Kein Netz — vollständig prüfbar. |
| `src/lib/jobboerse-abruf.ts` | Der Abruf: Bearer-Token, Frist, Blättern, Obergrenze. |
| `src/lib/geheimnis.ts` | Der Schlüssel verschlüsselt (AES-256-GCM). |
| `src/app/api/jobboersen/` | Zugänge verwalten, abgleichen, lesen. |
| `src/components/hr/Jobboersen.tsx` | Der vierte Reiter im Recruiting. |

## Entscheidungen, die man später hinterfragen wird

**Der Schlüssel wird vor dem Speichern ausprobiert.** Ein Schlüssel, der nicht
funktioniert, wird gar nicht erst abgelegt — sonst stünde „eingerichtet" da und
erst Tage später fiele auf, dass nie etwas kam. Dieselbe Überlegung wie bei der
Gerätesperre in §288.

**Der Schlüssel kommt nie wieder heraus.** Weder über die Schnittstelle noch in
der Oberfläche. Gezeigt werden die letzten vier Zeichen. Wer ihn nachlesen
will, holt ihn im Kundenportal.

**Abgelegt statt durchgereicht.** Die Börsen rechnen tagesaktuell ab. Eine
Seite, die bei jedem Aufruf drei fremde Schnittstellen fragt, ist langsam — und
bei deren Störung leer, statt den letzten Stand zu zeigen.

**Eine stumme Börse bricht nichts ab.** Jede wird für sich versucht; was
schiefging, steht am Zugang. Drei Börsen, von denen eine streikt, liefern zwei
aktualisierte Ergebnisse und nicht null.

**Zugeordnet wird nur eindeutig.** Erst über die Bestellnummer (wer unsere
Stellen-ID beim Schalten in „externe Bestellnummer" einträgt, bekommt eine
feste Verbindung), sonst über Titel **und** Ort. Bleibt es mehrdeutig, wird
nicht zugeordnet: Eine falsche Zuordnung sieht aus wie eine Antwort.

**Die Umleitung für Prüfungen geht nur auf den eigenen Rechner.**
`JOBBOERSE_BASIS_<BÖRSE>` wird nur übernommen, wenn sie auf `127.0.0.1`, `::1`
oder `localhost` zeigt — damit diese Einstellung einen Zugangsschlüssel
niemals an einen fremden Server schicken kann, gleich wer sie setzt.

## Nachweise

```bash
npx vitest run src/lib/__tests__/jobboerse.test.ts    # 49, ohne Netz
npx vitest run src/lib/__tests__/geheimnis.test.ts    # 14
npx vitest run src/lib/__tests__/stellenfeed.test.ts  # 36, der Feed hinaus
npx vitest run src/lib/__tests__/feedpruefung.test.ts # 28, der Befund davor
node pruefungen/z-jobboersen.mjs                      # 26, gegen eine
                                                      # nachgebaute Börse
node pruefungen/j-recruiting.mjs                      # 96, darin der Feed
                                                      # am laufenden System
```

Die letzte braucht einen Server, der mit

```
JOBBOERSE_BASIS_YOURFIRM=http://127.0.0.1:4599/kundenportal/api
```

gestartet wurde. Ohne das sagt sie es und misst nichts — statt rot zu werden,
als wäre das Programm kaputt.

**Was keine dieser Prüfungen zeigt:** dass die echten Börsen sich so verhalten
wie beschrieben. Die nachgebaute kennt nur, was in der Beschreibung steht. Der
erste Lauf gegen eine echte Börse steht aus und braucht einen Schlüssel.
