-- §334 Was in einem Monat BEITRAGSPFLICHTIG war — je Bemessungsgrenze.
--
-- Für eine Einmalzahlung zählt, wie viel Entgelt im laufenden Jahr schon beitragspflichtig war
-- (§23a Abs. 3 SGB IV): je Grenze das gekappte laufende Entgelt und der beitragspflichtige Teil früherer
-- Einmalzahlungen. Gespeichert waren bisher nur das ganze SV-Brutto und die ganze Einmalzahlung; daraus
-- zählte das Programm zu viel als „schon verbeitragt" und ließ Teile einer Einmalzahlung zu Unrecht frei.
--
-- Zwei neue Spalten, beide leer für alles, was schon da ist: Für ältere Abrechnungen rechnet das Programm
-- einen Ersatz (das laufende Entgelt an der Monatsgrenze gekappt, die Einmalzahlung ganz) und sagt es.
-- Nur ADD COLUMN — keine Zeile wird angefasst.
ALTER TABLE "PayrollEntry"
  ADD COLUMN "beitragspflichtigRv" DOUBLE PRECISION,
  ADD COLUMN "beitragspflichtigKv" DOUBLE PRECISION;
