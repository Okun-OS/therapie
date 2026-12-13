-- §395 Ein Eintrag im Verbandbuch laesst sich zurueckziehen (etwa weil er beim
-- falschen Kind stand): Die Zeile bleibt mit Zeitpunkt, Konto und Begruendung,
-- der Inhalt geht. Deshalb darf der Inhalt jetzt leer sein.
ALTER TABLE "KindVorfall" ALTER COLUMN "inhaltVerschluesselt" DROP NOT NULL;

ALTER TABLE "KindVorfall" ADD COLUMN "zurueckgezogenAm" TIMESTAMP(3),
ADD COLUMN "zurueckgezogenVon" TEXT,
ADD COLUMN "rueckzugGrundVerschluesselt" TEXT;
