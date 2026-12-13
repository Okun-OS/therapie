-- §390 Der Chip eines Kindes: welche Chipnummer zu welchem Kind gehoert.
-- Abgelegt ist nie die Nummer, nur ihr Siegel und die letzten vier Zeichen.
-- Hoechstens eine Zeile je Kind; ohne Verknuepfung zum Kind in der Datenbank,
-- wie jede Kinder-Tabelle (das Loeschkonzept nimmt sie mit).
CREATE TABLE "KindChip" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "siegel" TEXT NOT NULL,
    "endung" TEXT NOT NULL,
    "ausgegebenAm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ausgegebenVon" TEXT NOT NULL,

    CONSTRAINT "KindChip_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "KindChip_kindId_key" ON "KindChip"("kindId");

CREATE UNIQUE INDEX "KindChip_customerId_siegel_key" ON "KindChip"("customerId", "siegel");

CREATE INDEX "KindChip_customerId_idx" ON "KindChip"("customerId");
