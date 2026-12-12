-- §353 Kita-Edition, Stufe 7, Rest: wer an einem Termin teilnimmt (die AG).
--
-- Zweierlei:
--   1. Am Termin steht, ob er alle betrifft, fuer die er gilt ("alle") — oder
--      nur die Kinder, die auf seiner Liste stehen ("auswahl"). Ausdruecklich,
--      nicht aus "die Liste ist leer" geschlossen: Sonst gaelte eine AG, von
--      deren Liste das letzte Kind genommen wird, ploetzlich dem ganzen Haus.
--   2. Die Liste selbst: eine Zeile je Kind und Termin. Bei einer Serie gilt
--      sie fuer alle ihre Tage.
--
-- Wie bei den anderen Tabellen am Kind: keine Fremdschluessel. Was mit dem
-- Kind, mit dem Termin und mit dem Traeger geht, steht im Loeschkonzept
-- (`src/lib/kita/loeschkonzept.ts`) und wird dort ausdruecklich geloescht.
ALTER TABLE "KitaTermin" ADD COLUMN IF NOT EXISTS "teilnahme" TEXT NOT NULL DEFAULT 'alle';

CREATE TABLE IF NOT EXISTS "KindTerminTeilnahme" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "terminId" TEXT NOT NULL,
    "eingetragenVon" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KindTerminTeilnahme_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "KindTerminTeilnahme_terminId_kindId_key" ON "KindTerminTeilnahme"("terminId", "kindId");
CREATE INDEX IF NOT EXISTS "KindTerminTeilnahme_customerId_idx" ON "KindTerminTeilnahme"("customerId");
CREATE INDEX IF NOT EXISTS "KindTerminTeilnahme_kindId_idx" ON "KindTerminTeilnahme"("kindId");
