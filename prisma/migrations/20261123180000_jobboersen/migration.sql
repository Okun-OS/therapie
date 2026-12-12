-- §292 Jobbörsen: Zugang je Unternehmen und Börse, dazu die abgerufenen
-- Anzeigen samt Tracking-Zählern.
--
-- `IF NOT EXISTS`, aus demselben Grund wie in §289: `prisma migrate dev`
-- nimmt beim Erzeugen gern fremde Drift mit auf. Hier stehen nur die beiden
-- neuen Tabellen, und sie vertragen einen zweiten Lauf.

CREATE TABLE IF NOT EXISTS "JobboersenZugang" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "boerse" TEXT NOT NULL,
    "schluessel" TEXT NOT NULL,
    "schluesselEnde" TEXT NOT NULL DEFAULT '…',
    "accountId" TEXT,
    "accountName" TEXT,
    "aktiv" BOOLEAN NOT NULL DEFAULT true,
    "zuletztGeholt" TIMESTAMP(3),
    "letzterFehler" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "JobboersenZugang_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "JobboersenZugang_customerId_boerse_key"
    ON "JobboersenZugang"("customerId", "boerse");
CREATE INDEX IF NOT EXISTS "JobboersenZugang_customerId_idx"
    ON "JobboersenZugang"("customerId");

CREATE TABLE IF NOT EXISTS "JobboersenAnzeige" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "boerse" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "externalOrderNr" TEXT,
    "titel" TEXT NOT NULL,
    "firma" TEXT NOT NULL,
    "ort" TEXT NOT NULL,
    "laufzeitVon" TEXT,
    "laufzeitBis" TEXT,
    "link" TEXT,
    "hatZusatz" BOOLEAN NOT NULL DEFAULT false,
    "eingeblendet" INTEGER NOT NULL DEFAULT 0,
    "geoeffnet" INTEGER NOT NULL DEFAULT 0,
    "gelesen" INTEGER NOT NULL DEFAULT 0,
    "begonnen" INTEGER NOT NULL DEFAULT 0,
    "abgeschickt" INTEGER NOT NULL DEFAULT 0,
    "stelleId" TEXT,
    "geholtAm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "JobboersenAnzeige_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "JobboersenAnzeige_customerId_boerse_jobId_key"
    ON "JobboersenAnzeige"("customerId", "boerse", "jobId");
CREATE INDEX IF NOT EXISTS "JobboersenAnzeige_customerId_boerse_idx"
    ON "JobboersenAnzeige"("customerId", "boerse");
CREATE INDEX IF NOT EXISTS "JobboersenAnzeige_stelleId_idx"
    ON "JobboersenAnzeige"("stelleId");
