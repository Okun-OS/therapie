-- §412 Eine Datei löschen heißt: die Zeile UND den Inhalt (§411).
--
-- Vermerkt die Schlüssel von Objekten im Speicher, deren Zeile schon gelöscht ist — in derselben Transaktion,
-- in der die Zeile geht. Danach wird das Objekt entfernt und der Vermerk gestrichen. Nur der Schlüssel (eine
-- Zufallsfolge), kein Personenbezug. An bestehenden Daten ändert diese Migration nichts.
CREATE TABLE "ObjektRest" (
    "schluessel" TEXT NOT NULL,
    "zweck" TEXT NOT NULL DEFAULT 'dateien',
    "seit" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "versuche" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ObjektRest_pkey" PRIMARY KEY ("schluessel")
);
