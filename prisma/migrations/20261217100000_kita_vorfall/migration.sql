-- §394 Das Verbandbuch der Kita: Vorfaelle, bei denen einem Kind Erste Hilfe
-- geleistet wurde, und was spaeter dazu nachgetragen wird. Der Inhalt liegt
-- verschluesselt; aufbewahrt wird fuenf Jahre ab dem Tag des Vorfalls.
-- Ohne Verknuepfung zum Kind in der Datenbank, wie jede Kinder-Tabelle (das
-- Loeschkonzept nimmt sie mit).
CREATE TABLE "KindVorfall" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "unitId" TEXT,
    "kindId" TEXT NOT NULL,
    "datum" TEXT NOT NULL,
    "um" TEXT NOT NULL,
    "inhaltVerschluesselt" TEXT NOT NULL,
    "eingetragenVon" TEXT NOT NULL,
    "eingetragenAm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "elternInformiertAm" TIMESTAMP(3),
    "elternInformiertVon" TEXT,

    CONSTRAINT "KindVorfall_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "KindVorfallNachtrag" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "vorfallId" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "datum" TEXT NOT NULL,
    "textVerschluesselt" TEXT NOT NULL,
    "verfasstVon" TEXT NOT NULL,
    "verfasstAm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KindVorfallNachtrag_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "KindVorfall_customerId_datum_idx" ON "KindVorfall"("customerId", "datum");

CREATE INDEX "KindVorfall_kindId_idx" ON "KindVorfall"("kindId");

CREATE INDEX "KindVorfall_unitId_datum_idx" ON "KindVorfall"("unitId", "datum");

CREATE INDEX "KindVorfallNachtrag_vorfallId_idx" ON "KindVorfallNachtrag"("vorfallId");

CREATE INDEX "KindVorfallNachtrag_kindId_idx" ON "KindVorfallNachtrag"("kindId");

CREATE INDEX "KindVorfallNachtrag_customerId_datum_idx" ON "KindVorfallNachtrag"("customerId", "datum");
