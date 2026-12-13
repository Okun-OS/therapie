-- §327 Die Betreuungszeit bekommt eine Geschichte.
--
-- Eine Zeile je FRUEHERER Fassung der Betreuungszeiten eines Kindes: was bis
-- einschliesslich eines Tages galt. Die geltenden Zeiten bleiben in
-- "KindBetreuungszeit". Gelesen wird von hier, wo ueber vergangene Tage
-- gerechnet wird (Gruppenbuch, Abgleich mit der Betreuungszeit).
--
-- Von Hand geschrieben und mehrfach anwendbar (IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS "KindBetreuungsstand" (
    "id" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "gueltigBis" TEXT NOT NULL,
    "zeiten" JSONB NOT NULL,
    "abgelegtVon" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KindBetreuungsstand_pkey" PRIMARY KEY ("id")
);

-- Eindeutig: Zwei Fassungen koennen nicht am selben Tag geendet haben. Laegen
-- zwei da, haette die Rechnung fuer die Tage davor zwischen ihnen zu waehlen.
CREATE UNIQUE INDEX IF NOT EXISTS "KindBetreuungsstand_kindId_gueltigBis_key" ON "KindBetreuungsstand"("kindId", "gueltigBis");

CREATE INDEX IF NOT EXISTS "KindBetreuungsstand_customerId_idx" ON "KindBetreuungsstand"("customerId");
