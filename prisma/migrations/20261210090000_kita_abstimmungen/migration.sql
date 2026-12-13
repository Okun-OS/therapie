-- §348 Kita-Edition, Stufe 7, zweiter Teil: die Abstimmungen.
--
-- Zwei neue Tabellen, sonst nichts. Die Abstimmung gilt einem Haus oder
-- einzelnen Gruppen (die Fragen liegen als ein Feld an ihr); die Antworten
-- stehen je Kind in einer eigenen Tabelle — hoechstens eine je Kind und
-- Abstimmung.
CREATE TABLE IF NOT EXISTS "KitaAbstimmung" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "unitIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "titel" TEXT NOT NULL,
    "beschreibung" TEXT,
    "fragen" JSONB NOT NULL,
    "bisTag" TEXT NOT NULL,
    "angelegtVon" TEXT NOT NULL,
    "geaendertVon" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KitaAbstimmung_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "KindAbstimmungsantwort" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "abstimmungId" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "antworten" JSONB NOT NULL,
    "quelle" TEXT NOT NULL,
    "beantwortetVon" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KindAbstimmungsantwort_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "KitaAbstimmung_customerId_bisTag_idx" ON "KitaAbstimmung"("customerId", "bisTag");
CREATE INDEX IF NOT EXISTS "KitaAbstimmung_locationId_bisTag_idx" ON "KitaAbstimmung"("locationId", "bisTag");
CREATE UNIQUE INDEX IF NOT EXISTS "KindAbstimmungsantwort_abstimmungId_kindId_key" ON "KindAbstimmungsantwort"("abstimmungId", "kindId");
CREATE INDEX IF NOT EXISTS "KindAbstimmungsantwort_kindId_idx" ON "KindAbstimmungsantwort"("kindId");
CREATE INDEX IF NOT EXISTS "KindAbstimmungsantwort_customerId_idx" ON "KindAbstimmungsantwort"("customerId");
