-- §305–§307 Kita-Edition, Stufe 2: Eltern-Zugänge.
--
-- Drei Dinge, alle nur HINZUGEFÜGT — bestehende Zeilen bleiben, wie sie sind:
--
--   1. Die Einladung zum Eltern-Zugang steht am Kontakt (§305). Gespeichert
--      wird der Hash des Schlüssels, nie der Schlüssel; die Adresse liegt
--      verschlüsselt.
--   2. Die Einstellungen zu „nicht erschienen" je HAUS (§307), in einer
--      eigenen Tabelle `KitaStandort`. Die Nachricht an die Eltern ist in der
--      Voreinstellung AUS. Ohne Zeile gilt die Voreinstellung.
--   3. Die Meldung „nicht erschienen" je Kind und Tag, höchstens eine.
--
-- Abgeleitet aus `prisma migrate diff` (enthielt nichts Fremdes) und von
-- Hand mit IF NOT EXISTS versehen, damit ein erneuter Lauf nichts umwirft.

-- AlterTable
ALTER TABLE "KindKontakt" ADD COLUMN IF NOT EXISTS "emailVerschluesselt" TEXT,
ADD COLUMN IF NOT EXISTS "einladungHash" TEXT,
ADD COLUMN IF NOT EXISTS "einladungBis" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "eingeladenAm" TIMESTAMP(3);

-- CreateTable
CREATE TABLE IF NOT EXISTS "KitaStandort" (
    "locationId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "nichtErschienenAn" BOOLEAN NOT NULL DEFAULT true,
    "nichtErschienenKarenz" INTEGER NOT NULL DEFAULT 60,
    "nichtErschienenUhr" TEXT NOT NULL DEFAULT '09:30',
    "nichtErschienenEltern" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KitaStandort_pkey" PRIMARY KEY ("locationId")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KitaStandort_customerId_idx" ON "KitaStandort"("customerId");

-- CreateTable
CREATE TABLE IF NOT EXISTS "KindMeldung" (
    "id" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "datum" TEXT NOT NULL,
    "art" TEXT NOT NULL,
    "elternBenachrichtigtAm" TIMESTAMP(3),
    "antwort" TEXT,
    "antwortVon" TEXT,
    "antwortAm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KindMeldung_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KindMeldung_customerId_datum_idx" ON "KindMeldung"("customerId", "datum");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "KindMeldung_kindId_datum_art_key" ON "KindMeldung"("kindId", "datum", "art");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "KindKontakt_einladungHash_key" ON "KindKontakt"("einladungHash");
