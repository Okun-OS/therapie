-- §299/§300 OKUN Workforce — Kita-Edition: Schalter und Datenmodell.
--
-- Kinder sind eine neue Art von Betroffenen. Alles hier hängt an "kindId"
-- statt an "employeeId" und hat ein eigenes Löschkonzept.
--
-- WAS VERSCHLÜSSELT LIEGT UND WAS NICHT
-- Verschlüsselt (Spalten auf "…Verschluesselt"): Hinweise, Gründe einer
-- Abwesenheit, Namen und Telefonnummern von Kontakten — was weh tut und nie
-- durchsucht wird.
-- Unverschlüsselt: der Name des Kindes und die Aufenthalte. Letztere mit
-- Absicht: Sie müssen nach §47 Abs. 2 SGB VIII mindestens fünf Jahre lesbar
-- bleiben, und ein verlorener Schlüssel wäre dort eine verletzte
-- Aufbewahrungspflicht.
--
-- BESTEHENDE DATEN WERDEN NICHT ANGEFASST. Jeder vorhandene Kunde bekommt
-- "kitaEdition" = false und merkt von alledem nichts.
--
-- IF NOT EXISTS überall, damit ein erneuter Lauf nichts umwirft.

-- AlterTable
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "kitaEdition" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "OrgSettings" ADD COLUMN IF NOT EXISTS "kitaAufbewahrungJahre" INTEGER NOT NULL DEFAULT 5,
ADD COLUMN IF NOT EXISTS "kitaProtokollTage" INTEGER NOT NULL DEFAULT 90,
ADD COLUMN IF NOT EXISTS "kitaAufgeraeumtAm" TEXT;

-- CreateTable
CREATE TABLE IF NOT EXISTS "Kind" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "vorname" TEXT NOT NULL,
    "nachname" TEXT NOT NULL,
    "geburtsdatum" TEXT,
    "betreuungVon" TEXT NOT NULL,
    "betreuungBis" TEXT,
    "hinweisVerschluesselt" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Kind_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "KindGruppe" (
    "id" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "von" TEXT NOT NULL,
    "bis" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KindGruppe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "KindBetreuungszeit" (
    "id" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "wochentag" INTEGER NOT NULL,
    "von" TEXT NOT NULL,
    "bis" TEXT NOT NULL,

    CONSTRAINT "KindBetreuungszeit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "KindKontakt" (
    "id" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "nameVerschluesselt" TEXT NOT NULL,
    "verhaeltnisVerschluesselt" TEXT,
    "telefonVerschluesselt" TEXT,
    "sorgeberechtigt" BOOLEAN NOT NULL DEFAULT false,
    "abholberechtigt" BOOLEAN NOT NULL DEFAULT false,
    "notfallkontakt" BOOLEAN NOT NULL DEFAULT false,
    "abholenVon" TEXT,
    "abholenBis" TEXT,
    "status" TEXT NOT NULL DEFAULT 'gemeldet',
    "eingetragenVon" TEXT NOT NULL,
    "bestaetigtVon" TEXT,
    "bestaetigtAm" TIMESTAMP(3),
    "widerrufenVon" TEXT,
    "widerrufenAm" TIMESTAMP(3),
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KindKontakt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "KindAufenthalt" (
    "id" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "datum" TEXT NOT NULL,
    "kommen" TEXT NOT NULL,
    "kommenQuelle" TEXT NOT NULL,
    "kommenVon" TEXT NOT NULL,
    "gehen" TEXT,
    "gehenQuelle" TEXT,
    "gehenVon" TEXT,
    "abgeholtVonKontaktId" TEXT,
    "bestaetigtVon" TEXT,
    "bestaetigtAm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KindAufenthalt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "KindAbwesenheit" (
    "id" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "von" TEXT NOT NULL,
    "bis" TEXT NOT NULL,
    "grundVerschluesselt" TEXT,
    "gemeldetVon" TEXT NOT NULL,
    "gemeldetAm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KindAbwesenheit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "KitaGruppenbestaetigung" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "datum" TEXT NOT NULL,
    "uhrzeit" TEXT NOT NULL,
    "anwesend" INTEGER NOT NULL,
    "bestaetigtVon" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KitaGruppenbestaetigung_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "KitaTagesbelegung" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "datum" TEXT NOT NULL,
    "kinder" INTEGER NOT NULL,
    "minuten" INTEGER NOT NULL,

    CONSTRAINT "KitaTagesbelegung_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "KitaZugriff" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "art" TEXT NOT NULL,
    "unitId" TEXT,
    "kindId" TEXT,
    "am" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KitaZugriff_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Kind_customerId_idx" ON "Kind"("customerId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Kind_locationId_idx" ON "Kind"("locationId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KindGruppe_kindId_idx" ON "KindGruppe"("kindId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KindGruppe_unitId_idx" ON "KindGruppe"("unitId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KindBetreuungszeit_kindId_idx" ON "KindBetreuungszeit"("kindId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "KindBetreuungszeit_kindId_wochentag_key" ON "KindBetreuungszeit"("kindId", "wochentag");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KindKontakt_kindId_idx" ON "KindKontakt"("kindId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KindKontakt_customerId_idx" ON "KindKontakt"("customerId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KindKontakt_userId_idx" ON "KindKontakt"("userId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KindAufenthalt_kindId_datum_idx" ON "KindAufenthalt"("kindId", "datum");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KindAufenthalt_unitId_datum_idx" ON "KindAufenthalt"("unitId", "datum");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KindAufenthalt_customerId_datum_idx" ON "KindAufenthalt"("customerId", "datum");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KindAbwesenheit_kindId_idx" ON "KindAbwesenheit"("kindId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KindAbwesenheit_customerId_idx" ON "KindAbwesenheit"("customerId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KitaGruppenbestaetigung_unitId_datum_idx" ON "KitaGruppenbestaetigung"("unitId", "datum");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KitaGruppenbestaetigung_customerId_datum_idx" ON "KitaGruppenbestaetigung"("customerId", "datum");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KitaTagesbelegung_customerId_datum_idx" ON "KitaTagesbelegung"("customerId", "datum");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "KitaTagesbelegung_unitId_datum_key" ON "KitaTagesbelegung"("unitId", "datum");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KitaZugriff_customerId_am_idx" ON "KitaZugriff"("customerId", "am");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "KitaZugriff_userId_idx" ON "KitaZugriff"("userId");

