-- §326 Das Gruppenbuch: Notizen zu einem Tag in einer Gruppe.
--
-- Eine Zeile je Notiz, an Gruppe und Tag — nicht an einem Kind. Der Text liegt
-- verschluesselt und wird leer, wenn die Notiz zurueckgezogen wird; die Zeile
-- bleibt dann stehen. Nach der Frist der Anwesenheiten geht die Notiz ganz.
--
-- Von Hand geschrieben und mehrfach anwendbar (IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS "KitaGruppenbuchnotiz" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "datum" TEXT NOT NULL,
    "textVerschluesselt" TEXT,
    "verfasstVon" TEXT NOT NULL,
    "verfasstAm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "zurueckgezogenVon" TEXT,
    "zurueckgezogenAm" TIMESTAMP(3),

    CONSTRAINT "KitaGruppenbuchnotiz_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "KitaGruppenbuchnotiz_unitId_datum_idx" ON "KitaGruppenbuchnotiz"("unitId", "datum");

CREATE INDEX IF NOT EXISTS "KitaGruppenbuchnotiz_customerId_datum_idx" ON "KitaGruppenbuchnotiz"("customerId", "datum");
