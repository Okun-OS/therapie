-- §375 Mitteilungen aufs Telefon der Eltern: je Geraet (Browser) die Adresse
-- beim Push-Dienst und das Konto, das sie dort eingeschaltet hat.
CREATE TABLE "KitaElterngeraet" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KitaElterngeraet_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "KitaElterngeraet_endpoint_key" ON "KitaElterngeraet"("endpoint");

CREATE INDEX "KitaElterngeraet_userId_idx" ON "KitaElterngeraet"("userId");

CREATE INDEX "KitaElterngeraet_customerId_idx" ON "KitaElterngeraet"("customerId");
