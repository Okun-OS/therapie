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
antworten aus diesem Land nicht:

```
$ curl https://www.stellenanzeigen.de/kundenportal/api-docs/
Unfortunately, our service is not available in your country. :(
```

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
node pruefungen/z-jobboersen.mjs                      # 26, gegen eine
                                                      # nachgebaute Börse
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
