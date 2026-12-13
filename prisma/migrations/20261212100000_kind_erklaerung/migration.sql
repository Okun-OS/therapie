-- §356 Was Sorgeberechtigte im Elternbereich erklaert haben — zuerst der
-- feste Heimweg. Der Nachweis neben dem, was gilt (`KindHeimweg`).
CREATE TABLE "KindErklaerung" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,
    "art" TEXT NOT NULL,
    "inhaltVerschluesselt" TEXT NOT NULL,
    "wortlautVerschluesselt" TEXT NOT NULL,
    "nameVerschluesselt" TEXT NOT NULL,
    "unterschrift" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'eingereicht',
    "sofortEntfallen" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "entschiedenVon" TEXT,
    "erledigtAm" TIMESTAMP(3),
    "grundVerschluesselt" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KindErklaerung_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "KindErklaerung_kindId_art_status_idx" ON "KindErklaerung"("kindId", "art", "status");
CREATE INDEX "KindErklaerung_customerId_status_idx" ON "KindErklaerung"("customerId", "status");
