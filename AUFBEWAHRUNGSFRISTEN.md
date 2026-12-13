# Aufbewahrungsfristen im Programm OKUN Workforce

**Blatt zum Gegenlesen und Gegenzeichnen** · erzeugt am 11.12.2026
aus `src/lib/dsgvo-katalog.ts` · 22 Datenarten,
davon 10 mit Aufbewahrungsfrist und 12 ohne.

> Dieses Blatt wird **gerechnet, nicht geschrieben**: `npm run fristen:blatt`
> liest den Katalog, aus dem das Programm tatsächlich löscht. Was hier steht,
> gilt im Programm — und umgekehrt.

---

## Worum gebeten wird

OKUN Systems UG (haftungsbeschränkt) betreibt eine Personalsoftware, die
Dienstplanung, Zeiterfassung und Entgeltabrechnung führt. Beim Ausscheiden
einer beschäftigten Person löscht das Programm nicht alles: Was eine
gesetzliche Aufbewahrungspflicht trifft, wird **gesperrt** (Art. 18 DSGVO) und
nur noch für Prüfungen von Finanzamt, Rentenversicherung und Agentur für
Arbeit verwendet. Erst nach Ablauf der Frist wird es entfernt.

Die Fristen unten sind nach bestem Wissen eingetragen und jeweils mit der
Vorschrift belegt, aus der sie folgen. Geprüft hat sie bisher **niemand mit
Berufshaftpflicht**. Genau darum geht es hier.

**Gebeten wird um eine kurze schriftliche Bestätigung**, dass die Fristen und
die Fundstellen zutreffen — oder, wo nicht, welche Frist richtig wäre und
warum. Ein Satz je Zeile genügt; die rechte Spalte ist dafür da.

**Nicht gebeten wird um** eine Prüfung der Rechenergebnisse. Das ist eine
eigene Anfrage (prüferische Durchsicht einer Entgeltabrechnung) und hat mit
diesem Blatt nichts zu tun.

---

### Block A — Steuer- und Sozialversicherungsrecht

Diese Fristen folgen aus Steuer- und Sozialversicherungsvorschriften. Sie sind der Teil, für den ein **Steuerberater oder ein Lohnbüro** einstehen kann.

| Datenart | Frist nach Austritt | Fundstelle im Gesetz | Trifft zu? |
|---|---|---|---|
| **Lohnabrechnungen** | 6 Jahre | §41 Abs.1 EStG (Lohnkonto), §28f SGB IV (Beitragsunterlagen) | ☐ ja ☐ nein: ______ |
| **Steuer- und Sozialversicherungsdaten** | 6 Jahre | §41 Abs.1 EStG | ☐ ja ☐ nein: ______ |
| **Urlaub und Fehlzeiten** | 6 Jahre | §41 Abs.1 EStG | ☐ ja ☐ nein: ______ |
| **Personalakte** | 10 Jahre | §147 AO, §257 HGB (Buchungsbelege), Nachweispflichten | ☐ ja ☐ nein: ______ |
| **Lohnpfändungen** | 6 Jahre | §41 Abs.1 EStG (Lohnkonto), §840 ZPO (Drittschuldnererklärung) | ☐ ja ☐ nein: ______ |
| **Kurzarbeit** | 6 Jahre | §41 Abs.1 EStG (Lohnkonto), §§108, 320 SGB III, §28f SGB IV | ☐ ja ☐ nein: ______ |
| **Betriebliche Altersvorsorge** | 6 Jahre | §41 Abs.1 EStG (Lohnkonto), §4 LStDV, §28f SGB IV | ☐ ja ☐ nein: ______ |

**Lohnabrechnungen** — Ihre monatlichen Abrechnungen, Einmalzahlungen und Korrekturen — und die Hinweise des Programms dazu.

> Das Lohnkonto muss bis zum Ablauf des sechsten Kalenderjahres nach der letzten Lohnzahlung aufbewahrt werden. Es wird gesperrt und nur noch für Prüfungen von Finanzamt und Rentenversicherung verwendet.

**Steuer- und Sozialversicherungsdaten** — Steuerklasse, Steuer-ID, Krankenkasse, Sozialversicherungsnummer und der Stundensatz, mit dem Ihre Zuschläge gerechnet wurden.

> Diese Angaben gehören zum Lohnkonto und teilen dessen Frist. Bankverbindung und Anschrift werden jedoch sofort entfernt — sie werden nach dem Austritt nicht mehr gebraucht.

**Urlaub und Fehlzeiten** — Urlaubsanträge, Krankmeldungen und sonstige Abwesenheiten.

> Fehlzeiten wirken auf die Lohnabrechnung und teilen deren Frist. Krankheitsdaten sind besonders geschützt und werden ausschließlich gesperrt aufbewahrt, nie ausgewertet.

**Personalakte** — Arbeitsvertrag, Zeugnisse, Bescheinigungen, Lohnbelege, Krankmeldungen.

> Lohnbelege sind Buchungsbelege und zehn Jahre aufzubewahren. Unterlagen ohne Aufbewahrungspflicht — etwa freiwillig eingereichte Nachweise — werden gelöscht.

**Lohnpfändungen** — Ob und für welchen Gläubiger ein Teil Ihres Entgelts einbehalten wurde, und wie viel in welchem Monat.

> Der einbehaltene Betrag gehört zur Entgeltabrechnung und teilt deren Frist. Der Arbeitgeber muss dem Gläubiger außerdem auf Verlangen erklären, was er einbehalten hat (§840 ZPO) — ohne die Aufzeichnung könnte er das nicht. Der Kreis der Mitwissenden ist bewusst klein: Eine Pfändung sagt etwas über Ihre wirtschaftliche Lage, und das geht die Standortleitung nichts an.

**Kurzarbeit** — Für welche Monate Kurzarbeit abgerechnet wurde: Soll- und Iststunden, Soll- und Istentgelt und das ausgezahlte Kurzarbeitergeld.

> Die Agentur für Arbeit prüft die Abrechnungslisten nach — teils Jahre später. Ohne diese Zeilen könnte der Betrieb nicht belegen, wofür er eine Erstattung bekommen hat, und müsste sie zurückzahlen. Das Kurzarbeitergeld steht außerdem in Ihrer Lohnsteuerbescheinigung, weil es dem Progressionsvorbehalt unterliegt. Beides bindet die Angaben an die Frist des Lohnkontos.

**Betriebliche Altersvorsorge** — Ihre Entgeltumwandlung: welcher Anbieter, welcher Durchführungsweg, welcher Monatsbetrag und welcher Zuschuss vereinbart ist.

> Der umgewandelte Betrag hat Ihr Steuer- und Beitragsbrutto verändert und steht deshalb auf jeder Abrechnung. Ohne den Vertrag dahinter ließe sich bei einer Lohnsteuer-Außenprüfung oder einer Betriebsprüfung der Rentenversicherung nicht mehr erklären, warum. Er teilt darum die Frist der Entgeltabrechnung. Die Anwartschaft selbst liegt bei der Versorgungseinrichtung, nicht hier — was hier nach der Frist entfernt wird, ist nur die Abrechnungsgrundlage.

---

### Block B — Datenschutz- und Arbeitsrecht

Diese Fristen folgen **nicht** aus dem Steuerrecht. Für sie steht ein Steuerberater nicht ein — hier gehört die Unterschrift eines **Datenschutzbeauftragten oder eines Fachanwalts** (IT- oder Arbeitsrecht) hin.

| Datenart | Frist nach Austritt | Fundstelle im Gesetz | Trifft zu? |
|---|---|---|---|
| **Arbeitszeiten** | 2 Jahre | §16 Abs.2 ArbZG, §17 MiLoG | ☐ ja ☐ nein: ______ |
| **Bestätigte Belehrungen** | 3 Jahre | Art. 17 Abs. 3 lit. e DSGVO, §195 BGB (Regelverjährung) | ☐ ja ☐ nein: ______ |
| **Zugriffsprotokolle** | 3 Jahre | Art.5 Abs.2 DSGVO (Rechenschaftspflicht) | ☐ ja ☐ nein: ______ |

**Arbeitszeiten** — Ihre Stempelzeiten, Pausen und Monatsabschlüsse.

> Aufzeichnungen über die Arbeitszeit sind zwei Jahre aufzubewahren. Danach werden sie gelöscht.

**Bestätigte Belehrungen** — Welche Unterweisung Sie wann zur Kenntnis genommen haben — mit dem Wortlaut, den Sie damals bestätigt haben. Keine Inhalte über Sie, nur die Tatsache und der Zeitpunkt.

> Diese Bestätigung ist der Nachweis des Betriebs, dass er seiner Unterweisungspflicht nachgekommen ist (§12 ArbSchG, §43 IfSG, DGUV Vorschrift 1). Würde sie mit dem Ausscheiden gelöscht, stünde er ohne Beleg da, wenn später behauptet wird, es sei nie unterwiesen worden. Art. 17 Abs. 3 lit. e DSGVO nimmt die Löschung genau dafür zurück. Sie wird deshalb nicht gelöscht, sondern drei Jahre gesperrt — so lange, wie Ansprüche regelmäßig verjähren — und danach entfernt.

**Zugriffsprotokolle** — Aufzeichnungen darüber, wer wann auf welche Daten zugegriffen hat.

> Die Protokolle weisen nach, dass mit Ihren Daten korrekt umgegangen wurde — einschließlich des Nachweises, was bei einer Löschung entfernt wurde und was bleiben musste. Sie zu löschen würde genau diesen Nachweis zerstören.

---

## Block C — Wo das Programm löscht, statt aufzubewahren

Eine Bestätigung nur der Aufbewahrung wäre die halbe Antwort. Zu früh zu
löschen ist der teurere Fehler: Was weg ist, kann bei einer Prüfung niemand
mehr vorlegen. Darum stehen hier die Datenarten, die beim Ausscheiden
**gelöscht oder anonymisiert** werden — mit der Frage, ob das richtig ist.

| Datenart | Was geschieht | Fundstelle | Richtig so? |
|---|---|---|---|
| **Dienstplaneinträge** | anonymisiert, bleibt ohne Namen | — | ☐ ja ☐ nein: ______ |
| **Punkte und Auszeichnungen** | gelöscht | — | ☐ ja ☐ nein: ______ |
| **Nachrichten und Benachrichtigungen** | gelöscht | — | ☐ ja ☐ nein: ______ |
| **Nachrichten an Kollegen** | gelöscht | — | ☐ ja ☐ nein: ______ |
| **Wünsche und Vorlieben** | gelöscht | — | ☐ ja ☐ nein: ______ |
| **Vertretungsanfragen** | gelöscht | — | ☐ ja ☐ nein: ______ |
| **Zugangsdaten** | gelöscht | — | ☐ ja ☐ nein: ______ |
| **Qualifikationen und Pflichtnachweise** | gelöscht | — | ☐ ja ☐ nein: ______ |
| **Betriebliches Eingliederungsmanagement** | gelöscht | Art.9 DSGVO (Gesundheitsdaten), §167 Abs.2 SGB IX | ☐ ja ☐ nein: ______ |
| **Bewerbungen** | gelöscht | §15 Abs.4 AGG, §61b ArbGG, Art.6 Abs.1 lit.b DSGVO | ☐ ja ☐ nein: ______ |
| **Zugriffe auf Kinderdaten** | anonymisiert, bleibt ohne Namen | — | ☐ ja ☐ nein: ______ |
| **PIN für das Gruppengerät** | gelöscht | — | ☐ ja ☐ nein: ______ |

> Eine Besonderheit, die in der Tabelle nicht sichtbar wird: **Bewerbungen**
> werden nicht beim Austritt, sondern **sechs Monate nach Abschluss des
> Verfahrens** gelöscht — so lange, wie Ansprüche nach §15 Abs. 4 AGG geltend
> gemacht werden können. Auch diese Zahl gehört gegengelesen.

---

## Wie gezählt wird

Alle Fristen laufen **ab dem Ende des Kalenderjahres**, in dem die
Beschäftigung endete — so, wie die steuerlichen Fristen zählen. Wer am
3. Februar ausscheidet, dessen Sechsjahresfrist beginnt am 31. Dezember
desselben Jahres und endet am 31. Dezember sechs Jahre später.

Ist das für eine der Zeilen oben **nicht** die richtige Zählweise, bitte hier
vermerken:

______________________________________________________________________

---

## Bestätigung

Hiermit bestätige ich, die oben aufgeführten Aufbewahrungsfristen und
Fundstellen geprüft zu haben. Abweichungen sind in der jeweiligen Zeile
vermerkt.

| | |
|---|---|
| Name, Berufsbezeichnung | ______________________________________ |
| Kanzlei / Unternehmen | ______________________________________ |
| Geprüfte Fassung dieses Blattes | vom 11.12.2026 |
| Ort, Datum | ______________________________________ |
| Unterschrift | ______________________________________ |

> **Warum das Datum des Blattes mit auf die Unterschrift gehört:** Der Katalog
> wächst mit dem Programm. Eine Bestätigung ohne Fassungsdatum ließe in zwei
> Jahren nicht mehr erkennen, was eigentlich geprüft wurde.

---

*OKUN Systems UG (haftungsbeschränkt) · Potsdamer Platz 1 · 10785 Berlin ·
vertreten durch Felix Okun · kontakt@okun-systems.com ·
Amtsgericht Charlottenburg HRB 292175 B*
