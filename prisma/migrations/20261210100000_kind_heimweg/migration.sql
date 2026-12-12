-- §351 Kita-Edition, Stufe 7, Rest: der Heimweg.
--
-- Eine neue Tabelle, sonst nichts: was an einem Wochentag fuer ein Kind fest
-- vereinbart ist ("geht um 15:00 allein", "wird um 12:30 abgeholt"). Eine
-- Zeile je Kind und Wochentag. Die Geburtstage, die mit diesem Schritt in der
-- Tagesliste stehen, brauchen keine Spalte — sie werden aus dem Geburtsdatum
-- gerechnet.
CREATE TABLE IF NOT EXISTS "KindHeimweg" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "wochentag" INTEGER NOT NULL,
    "um" TEXT NOT NULL,
    "art" TEXT NOT NULL,
    "hinweisVerschluesselt" TEXT,
    "eingetragenVon" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KindHeimweg_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "KindHeimweg_kindId_wochentag_key" ON "KindHeimweg"("kindId", "wochentag");
CREATE INDEX IF NOT EXISTS "KindHeimweg_customerId_idx" ON "KindHeimweg"("customerId");
