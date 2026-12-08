-- §320 Die Besetzungsregel eines Hauses.
--
-- Wie viele Kinder welchen Alters auf eine Fachkraft im Raum kommen, und wie
-- viele mindestens da sind. Leer heisst: nicht eingestellt — dann rechnet
-- das Programm keinen Bedarf und der Dienstplan bleibt, wie er ist.
--
-- Nur eine Spalte dazu, nichts wird veraendert. `IF NOT EXISTS`, damit die
-- Migration zweimal laufen darf.
ALTER TABLE "KitaStandort" ADD COLUMN IF NOT EXISTS "besetzung" JSONB;
