-- §366 Einwilligungen: wozu die Einrichtung fragt (je Haus) und was
-- Sorgeberechtigte fuer ein Kind geantwortet haben — der Nachweis.
CREATE TABLE "KitaEinwilligungsthema" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "titel" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "fuerGruppe" BOOLEAN NOT NULL DEFAULT false,
    "beendetAm" TIMESTAMP(3),
    "beendetVon" TEXT,
    "angelegtVon" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KitaEinwilligungsthema_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "KitaEinwilligungsthema_customerId_locationId_idx" ON "KitaEinwilligungsthema"("customerId", "locationId");

CREATE TABLE "KindEinwilligung" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "themaId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "antwort" TEXT NOT NULL,
    "wortlautVerschluesselt" TEXT NOT NULL,
    "nameVerschluesselt" TEXT NOT NULL,
    "unterschrift" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KindEinwilligung_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "KindEinwilligung_kindId_themaId_createdAt_idx" ON "KindEinwilligung"("kindId", "themaId", "createdAt");
CREATE INDEX "KindEinwilligung_customerId_themaId_idx" ON "KindEinwilligung"("customerId", "themaId");
