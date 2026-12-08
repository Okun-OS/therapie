-- §310–§312 Kita-Edition, Stufe 3: die Tür.
--
-- Zwei Dinge, beide nur HINZUGEFÜGT — bestehende Zeilen bleiben, wie sie sind:
--
--   1. „Ist weg" als Meldung der Eltern (§310): drei Felder am Aufenthalt.
--      Solange sie gefüllt sind und `gehen` leer ist, gilt das Kind weiter
--      als da — bis eine Fachkraft die Abholung bestätigt.
--   2. Das Türschild (§311): der NFC-Aufkleber und der QR-Code an einer Tür,
--      mit einer zufälligen Kennung in der Adresse.
--
-- Abgeleitet aus `prisma migrate diff` (enthielt nichts Fremdes) und von
-- Hand mit IF NOT EXISTS versehen, damit ein erneuter Lauf nichts umwirft.

-- AlterTable
ALTER TABLE "KindAufenthalt" ADD COLUMN IF NOT EXISTS "gehenGemeldet" TEXT,
ADD COLUMN IF NOT EXISTS "gehenGemeldetKontakt" TEXT,
ADD COLUMN IF NOT EXISTS "gehenGemeldetVon" TEXT;

-- CreateTable
CREATE TABLE IF NOT EXISTS "KitaTuerschild" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "unitId" TEXT,
    "bezeichnung" TEXT NOT NULL,
    "kennung" TEXT NOT NULL,
    "aktiv" BOOLEAN NOT NULL DEFAULT true,
    "erstelltVon" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KitaTuerschild_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "KitaTuerschild_kennung_key" ON "KitaTuerschild"("kennung");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KitaTuerschild_customerId_idx" ON "KitaTuerschild"("customerId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KitaTuerschild_locationId_idx" ON "KitaTuerschild"("locationId");
