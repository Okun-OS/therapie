-- §325 Die Zahlen des Rueckblicks auf die Besetzung bleiben.
--
-- Der Rueckblick (§324) rechnet aus bestaetigten Aufenthalten und
-- Zeitbuchungen. Beide verschwinden: Zeitbuchungen werden gesperrt, wenn die
-- Daten eines ausgeschiedenen Beschaeftigten geloescht werden — Aufenthalte
-- verlieren nach der Aufbewahrungsfrist ihre Namen. Damit der Nachweis danach
-- nicht andere Zahlen zeigt als vorher, werden sie festgeschrieben: je Haus
-- und Tag eine Zeile, je Gruppe Zahlen, kein Mensch darin.
--
-- Von Hand geschrieben und mehrfach anwendbar (IF NOT EXISTS).

ALTER TABLE "KitaStandort" ADD COLUMN IF NOT EXISTS "besetzungFestBis" TEXT;

CREATE TABLE IF NOT EXISTS "KitaBesetzungstag" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "datum" TEXT NOT NULL,
    "gruppen" JSONB NOT NULL,
    "ohneZuordnung" INTEGER NOT NULL DEFAULT 0,
    "gestempelt" BOOLEAN NOT NULL,
    "regel" JSONB NOT NULL,
    "festgeschriebenAm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KitaBesetzungstag_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "KitaBesetzungstag_customerId_datum_idx" ON "KitaBesetzungstag"("customerId", "datum");

CREATE UNIQUE INDEX IF NOT EXISTS "KitaBesetzungstag_locationId_datum_key" ON "KitaBesetzungstag"("locationId", "datum");
