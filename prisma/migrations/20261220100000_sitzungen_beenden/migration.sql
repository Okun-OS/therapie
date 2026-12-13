-- §407 Sitzungen lassen sich beenden.
--
-- Eine Sitzung ist eine unterschriebene Marke im Keks, dreißig Tage gültig. Bis hierher prüfte das Programm
-- Unterschrift und Alter — sonst nichts: Ein gelöschtes Konto, eine abgelöste Leitung, ein zurückgesetztes
-- Passwort beendeten keine Sitzung. Am Konto steht jetzt, ab wann ausgestellte Marken gelten.
--
-- Leer heißt: alle. Für die Konten, die es schon gibt, ändert sich mit dieser Migration nichts — niemand wird
-- abgemeldet.
ALTER TABLE "User" ADD COLUMN "sitzungenAb" TIMESTAMP(3);
