-- §346 Kita-Edition, Stufe 7, erster Teil: die Termine der Einrichtung.
--
-- Eine neue Tabelle, sonst nichts. Eine Zeile je Termin, auch bei einer Serie:
-- Die einzelnen Tage werden beim Lesen gerechnet. Kein Bezug auf ein Kind —
-- ein Termin gilt einem Haus oder einzelnen Gruppen.
CREATE TABLE IF NOT EXISTS "KitaTermin" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "unitIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "art" TEXT NOT NULL DEFAULT 'termin',
    "titel" TEXT NOT NULL,
    "beschreibung" TEXT,
    "ort" TEXT,
    "datum" TEXT NOT NULL,
    "bisDatum" TEXT,
    "von" TEXT,
    "bis" TEXT,
    "wiederholung" TEXT NOT NULL DEFAULT 'keine',
    "serieBis" TEXT,
    "ausfaelle" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "fuerEltern" BOOLEAN NOT NULL DEFAULT true,
    "letzterTag" TEXT NOT NULL,
    "angelegtVon" TEXT NOT NULL,
    "geaendertVon" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KitaTermin_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "KitaTermin_customerId_letzterTag_idx" ON "KitaTermin"("customerId", "letzterTag");
CREATE INDEX IF NOT EXISTS "KitaTermin_locationId_datum_idx" ON "KitaTermin"("locationId", "datum");
