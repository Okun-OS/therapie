-- §382 Das Gruppengeraet: ein Tablet, das sich als Geraet einer Gruppe
-- anmeldet, und die PIN, mit der sich eine Fachkraft daran ausweist.
CREATE TABLE "KitaGeraet" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "bezeichnung" TEXT NOT NULL,
    "geheimnisHash" TEXT,
    "codeHash" TEXT,
    "codeBis" TIMESTAMP(3),
    "gekoppeltAm" TIMESTAMP(3),
    "entsperrtVon" TEXT,
    "entsperrtBis" TIMESTAMP(3),
    "entsperrtHash" TEXT,
    "zuletztAm" TIMESTAMP(3),
    "aktiv" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KitaGeraet_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "KitaGeraet_geheimnisHash_key" ON "KitaGeraet"("geheimnisHash");

CREATE UNIQUE INDEX "KitaGeraet_codeHash_key" ON "KitaGeraet"("codeHash");

CREATE INDEX "KitaGeraet_customerId_idx" ON "KitaGeraet"("customerId");

CREATE INDEX "KitaGeraet_locationId_idx" ON "KitaGeraet"("locationId");

CREATE TABLE "KitaPin" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "pinHash" TEXT NOT NULL,
    "fehlversuche" INTEGER NOT NULL DEFAULT 0,
    "gesperrtBis" TIMESTAMP(3),
    "gesetztAm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KitaPin_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "KitaPin_employeeId_key" ON "KitaPin"("employeeId");

CREATE INDEX "KitaPin_customerId_idx" ON "KitaPin"("customerId");

-- An welchem Gruppengeraet ein Zugriff geschah (leer: am eigenen Geraet).
ALTER TABLE "KitaZugriff" ADD COLUMN "geraetId" TEXT;
