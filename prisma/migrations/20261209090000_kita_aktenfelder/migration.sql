-- §328 Die freien Felder des Traegers in der Kinderakte.
--
-- "KitaAktenfeld": ein Feld, das ein Traeger fuer die Akten seiner Kinder
-- anlegt — mit der Angabe, wer es sieht, und (bei besonderen Angaben nach
-- Art. 9 DSGVO) worauf es beruht.
-- "KindAktenwert": der Eintrag eines Kindes dazu, verschluesselt; bei einer
-- Angabe, die auf der Einwilligung beruht, mit deren Tag.
--
-- Von Hand geschrieben und mehrfach anwendbar (IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS "KitaAktenfeld" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "art" TEXT NOT NULL,
    "auswahl" JSONB NOT NULL DEFAULT '[]',
    "sichtbarFuer" TEXT NOT NULL,
    "besonders" BOOLEAN NOT NULL DEFAULT false,
    "grundlage" TEXT,
    "vorschrift" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "angelegtVon" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KitaAktenfeld_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "KindAktenwert" (
    "id" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "feldId" TEXT NOT NULL,
    "wertVerschluesselt" TEXT NOT NULL,
    "einwilligungAm" TEXT,
    "eingetragenVon" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KindAktenwert_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "KitaAktenfeld_customerId_idx" ON "KitaAktenfeld"("customerId");

-- Einen Namen gibt es je Traeger einmal.
CREATE UNIQUE INDEX IF NOT EXISTS "KitaAktenfeld_customerId_name_key" ON "KitaAktenfeld"("customerId", "name");

CREATE INDEX IF NOT EXISTS "KindAktenwert_customerId_idx" ON "KindAktenwert"("customerId");

CREATE INDEX IF NOT EXISTS "KindAktenwert_feldId_idx" ON "KindAktenwert"("feldId");

-- Je Kind und Feld ein Eintrag.
CREATE UNIQUE INDEX IF NOT EXISTS "KindAktenwert_kindId_feldId_key" ON "KindAktenwert"("kindId", "feldId");
