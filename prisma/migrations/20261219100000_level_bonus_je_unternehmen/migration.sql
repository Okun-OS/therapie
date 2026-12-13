-- §399 Die Texte zu den Stufen des Workforce-Score gehoeren je Unternehmen.
--
-- Bisher gab es EINE Liste fuer alle (`LevelBonusConfig`), und jede Geschaeftsfuehrung konnte hineinschreiben: Der
-- Text eines Unternehmens stand dann bei den Beschaeftigten aller anderen. Die alte Tabelle bleibt als Vorgabe der
-- Plattform; neu ist die Tabelle je Unternehmen. Es wird nichts umgezogen: Welchem Unternehmen ein bestehender Text
-- gehoert, laesst sich der alten Tabelle nicht ansehen.
CREATE TABLE "KundenLevelBonus" (
    "customerId" TEXT NOT NULL,
    "level" "WorkforceLevel" NOT NULL,
    "bonusText" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KundenLevelBonus_pkey" PRIMARY KEY ("customerId","level")
);
