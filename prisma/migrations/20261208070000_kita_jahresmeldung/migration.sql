-- §316 Kita-Edition, Stufe 4: die festgehaltene Jahresmeldung nach §47 Abs. 1
-- SGB VIII. Nur Zahlen — kein Kind, kein Name.
--
-- Mit IF NOT EXISTS: Die Datei darf zweimal laufen, ohne etwas zu zerstören.

-- CreateTable
CREATE TABLE IF NOT EXISTS "KitaJahresmeldung" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "stichtag" TEXT NOT NULL,
    "belegt" INTEGER NOT NULL,
    "nachGruppe" JSONB NOT NULL,
    "nachAlter" JSONB NOT NULL,
    "erstelltVon" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KitaJahresmeldung_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KitaJahresmeldung_customerId_idx" ON "KitaJahresmeldung"("customerId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "KitaJahresmeldung_locationId_stichtag_key" ON "KitaJahresmeldung"("locationId", "stichtag");
