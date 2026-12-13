-- §338 Was die Vorbereitung eines Monats zu sagen hatte — damit es jemand lesen kann.
--
-- Die Vorbereitung eines Monats gibt Hinweise zurück: je Person, was der Rechenkern meldet (Märzklausel,
-- Mehrfachbeschäftigung, Teilmonat, eine Einmalzahlung über der Jahresgrenze, eine gescheiterte Pfändung …),
-- wer NICHT abgerechnet wurde und warum, und was den Betrieb betrifft. Bisher standen sie nur in der Antwort
-- der Schnittstelle. Die Seite zeigte davon eine kurze Meldung mit der Zusammenfassung; nach dem Neuladen war
-- auch die weg.
--
-- "PayrollHinweis": eine Zeile je Hinweis — zur Person (employeeId) oder zum Betrieb (employeeId leer), für
-- einen Monat. Jeder Lauf ersetzt die Zeilen der Personen, die er gerechnet hat; die einer freigegebenen
-- Abrechnung bleiben stehen, wie die Abrechnung selbst.
--
-- Von Hand geschrieben und mehrfach anwendbar (IF NOT EXISTS). Nur eine neue Tabelle — keine Zeile wird
-- angefasst.

CREATE TABLE IF NOT EXISTS "PayrollHinweis" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "locationId" TEXT,
    "employeeId" TEXT,
    "employeeName" TEXT,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "art" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "erstelltVon" TEXT,
    "erstelltAm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PayrollHinweis_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "PayrollHinweis_customerId_year_month_idx" ON "PayrollHinweis"("customerId", "year", "month");
CREATE INDEX IF NOT EXISTS "PayrollHinweis_employeeId_year_idx" ON "PayrollHinweis"("employeeId", "year");
