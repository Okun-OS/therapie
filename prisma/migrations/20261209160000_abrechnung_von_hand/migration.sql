-- §342 Eine Abrechnung sagt, ob sie von Hand gerechnet ist.
--
-- Neben dem Lohnlauf („Abrechnung vorbereiten") gibt es die einzelne Abrechnung von Hand: aus eingegebenen
-- Stunden und Beträgen, nicht aus der Zeiterfassung. Woher eine Abrechnung stammt, stand bisher nirgends —
-- der Lohnlauf rechnete einen solchen Entwurf kommentarlos neu, und wer freigab, sah beiden dieselbe Zeile an.
--
-- "vonHand": wahr, wenn die Abrechnung über die Eingabe entstanden ist. Der Lohnlauf setzt es zurück, sobald
-- er die Abrechnung neu rechnet.
--
-- Für alles, was schon da ist, gilt „falsch" — auch für Abrechnungen, die früher von Hand entstanden sind:
-- Das lässt sich an den gespeicherten Zahlen nicht mehr erkennen, und geraten wird es nicht.
--
-- Von Hand geschrieben und mehrfach anwendbar (IF NOT EXISTS). Eine neue Spalte mit festem Vorgabewert —
-- keine Zeile wird neu geschrieben.
ALTER TABLE "PayrollEntry"
  ADD COLUMN IF NOT EXISTS "vonHand" BOOLEAN NOT NULL DEFAULT false;
