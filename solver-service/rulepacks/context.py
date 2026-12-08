"""
§99 Planungskontext — die Arbeitsfläche, auf der Regelpakete geschrieben werden.

Der Kontext bündelt Modell, Entscheidungsvariablen und Stammdaten und ergänzt
Helfer für die Zugriffe, bei denen erfahrungsgemäß Fehler passieren:

  * Person nicht gefunden (Tippfehler, Vor-/Nachname vertauscht)
  * Dienst nicht gefunden (Name im Betrieb anders als in der Software)
  * Gruppe leer oder Gruppenplanung gar nicht aktiv

Alle Sucher melden sich LAUT, wenn sie nichts finden: sie werfen einen Fehler
statt still nichts zu tun. Eine Regel, die niemanden trifft, ist der teuerste
Fehler überhaupt — sie sieht aus, als würde sie wirken.

Jede angewandte Regel wird protokolliert. Das Protokoll landet im Plan und
beantwortet die Frage „welche Regeln haben hier eigentlich gegriffen?“.
"""

from __future__ import annotations

from dataclasses import dataclass, field


def bedarf_am(gruppe: dict, tag: str) -> int | None:
    """
    §323 Was diese Gruppe an diesem Tag nach der BELEGUNG braucht.

    Die Kita-Edition rechnet aus Vertraegen, Betreuungszeiten und Abmeldungen,
    wie viele Kinder an einem Tag erwartet werden, und daraus — nach der
    Besetzungsregel des Hauses — wie viele Kraefte die Gruppe braucht. Das
    kommt im Regelmodell als `bedarfJeTag` an: {"2026-03-02": 3, …}.

    `None` heisst: Fuer diesen Tag ist nichts gerechnet. Das ist der
    Normalfall — kein Kita-Kunde, keine Besetzungsregel, in der Gruppe sind
    keine Kinder gefuehrt, oder der Tag ist ein Feiertag. Dann gilt, was
    vorher galt. `0` heisst etwas anderes: An dem Tag wird in der Gruppe
    niemand erwartet.

    Eine Zahl, die keine ist, zaehlt als „nichts gerechnet" — nie als 0. Aus
    einem kaputten Eintrag darf keine unbesetzte Gruppe werden.
    """
    je_tag = gruppe.get("bedarfJeTag")
    if not isinstance(je_tag, dict) or tag not in je_tag:
        return None
    wert = je_tag[tag]
    if isinstance(wert, bool) or not isinstance(wert, (int, float)) or wert != int(wert) or wert < 0:
        return None
    return int(wert)


class RegelFehler(Exception):
    """Ein Regelpaket passt nicht zu den Daten des Standorts."""


@dataclass
class PlanKontext:
    model: object                    # cp_model.CpModel
    X: dict                          # (ei, di, si) -> BoolVar  (Mitarbeiter/Tag/Dienst)
    G: dict                          # (ei, di, gi) -> BoolVar  (Mitarbeiter/Tag/Gruppe)
    employees: list[dict]
    shifts: list[dict]
    gruppen: list[dict]
    etagen: list[dict]
    days: list[str]
    weekdays: list[int]              # 0 = Montag … 6 = Sonntag
    weeks: list[list[int]]           # Tages-Indizes je Kalenderwoche
    protokoll: list[str] = field(default_factory=list)

    # §163 Netto-Arbeitsminuten je Dienst — Anwesenheit minus Pause.
    #
    # Ein Regelpaket, das ueber Arbeitszeit spricht, muss den Unterschied
    # kennen: 06:00–14:30 sind 8:30 Anwesenheit und 8:00 Arbeitszeit. Wer mit
    # der Anwesenheit rechnet, baut jedem Achtstuendler eine halbe Stunde
    # Ueberzeit in die Woche.
    netto_je_dienst: list[int] = field(default_factory=list)

    # §163 Kostenterme, die das Paket zum Ziel des Solvers beisteuert.
    #
    # Bisher konnte ein Regelpaket nur VERBIETEN. Fuer die Haelfte dessen, was
    # ein Betrieb ueber seinen Dienstplan sagt, reicht das nicht: „moeglichst
    # nicht", „fair ueber die Wochen", „nur im Notfall" sind Bewertungen, keine
    # Verbote. Ein Verbot daraus zu machen erzeugt entweder einen unloesbaren
    # Plan oder eine stillschweigend ignorierte Regel.
    kosten: list = field(default_factory=list)

    # §163 Anzeiger, die nach dem Loesen ausgewertet werden.
    #
    # Ob eine weiche Regel wirklich gerissen ist, weiss man erst, wenn der Plan
    # steht. Hier merkt sich das Paket die Variablen, an denen man es ablesen
    # kann — der Solver wertet sie nach dem Loesen aus und schreibt das
    # Ergebnis in den Bericht. Ohne das waere „Regelverletzungen transparent
    # machen" nicht mehr als ein Vorsatz.
    anzeiger: list = field(default_factory=list)

    # §164 Zwischenspeicher fuer geteilte Hilfsvariablen (siehe auf_etage).
    _auf_etage: dict = field(default_factory=dict)

    # §167 Massnahmen, die fuer DIESEN Lauf schon genehmigt sind.
    #
    # Ein Probelauf: Das System hat im ersten Anlauf gemeldet, dass eine
    # Gruppe nicht besetzt werden kann, und rechnet jetzt nach, ob es mit
    # dieser Massnahme aufginge. Erst dann ist der Vorschlag mehr als eine
    # Vermutung.
    massnahmen: list = field(default_factory=list)

    # §164 Angaben, die IMMER in den Bericht gehoeren — nicht nur, wenn etwas
    # schiefging. „Die Leitung hat an allen zehn Tagen Leitungsdienst" ist
    # keine Verletzung, aber es ist genau das, was die Leitung wissen will.
    berichte: list = field(default_factory=list)

    # ── Dimensionen ──────────────────────────────────────────────────────────
    @property
    def n_emp(self) -> int: return len(self.employees)
    @property
    def n_days(self) -> int: return len(self.days)
    @property
    def n_shifts(self) -> int: return len(self.shifts)
    @property
    def n_groups(self) -> int: return len(self.gruppen)

    def notiere(self, text: str) -> None:
        self.protokoll.append(text)

    # ── Bewerten statt verbieten (§163) ──────────────────────────────────────
    def strafe(self, gewicht: int, term) -> None:
        """
        Einen Kostenterm zum Ziel des Solvers beisteuern.

        Je hoeher das Gewicht, desto unwilliger weicht der Plan davon ab. Zur
        Einordnung, was der Solver selbst schon vergibt:

            10 000  eine unbesetzte Pflichtstelle
               500  Arbeit ohne Gruppenzuordnung
               300  Verlassen der Stammgruppe (800 ueber die Etage hinweg)
               200  Abweichung vom bestehenden Plan
                30  eine Minute ueber der Wochensollzeit
                20  eine Minute darunter

        Wer hier 1 000 000 vergibt, hat kein starkes Gewicht gewaehlt, sondern
        ein Verbot gebaut — dann gehoert es auch als Verbot geschrieben.
        """
        if gewicht <= 0:
            return
        self.kosten.append(gewicht * term)

    def melde_immer(self, variable, vorlage: str) -> None:
        """
        Nach dem Loesen berichten, was auch immer herauskam.

        `vorlage` enthaelt `{n}` fuer den Wert der Variablen. Anders als
        `melde_wenn` schweigt das hier nicht, wenn nichts passiert ist — eine
        Null ist hier eine Aussage: „hat an keinem Tag ausgeholfen".
        """
        self.berichte.append({"variable": variable, "vorlage": vorlage})

    def massnahme_aktiv(self, typ: str, ziel: str, tag: str) -> bool:
        """
        §167 Ist diese Massnahme fuer diesen Lauf genehmigt?

        Beim ersten Lauf ist die Liste leer — dann gelten alle Regeln. Meldet
        er eine Luecke, rechnet der Dienst ein zweites Mal, diesmal mit den
        Massnahmen, die zu den gemeldeten Luecken passen. Was dann herauskommt,
        ist kein Vorschlag mehr, sondern ein Plan, den man ansehen kann.
        """
        return any(
            m.get("typ") == typ and m.get("ziel") == ziel and m.get("tag") == tag
            for m in self.massnahmen
        )

    def melde_wenn(self, variable, art: str, text: str, zahlen: dict | None = None,
                   massnahme: dict | None = None) -> None:
        """
        Nach dem Loesen melden, falls diese Variable nicht null ist.

        `art` ist "hart" oder "weich". Der Unterschied gehoert in den Bericht:
        Eine gerissene Fairnessregel ist etwas anderes als eine Gruppe, die
        nicht besetzt werden konnte — und wer beides gleich anzeigt, bringt
        niemanden dazu, das Zweite ernst zu nehmen.

        §164 `zahlen` macht aus einer Meldung eine Rechnung. Der Text enthaelt
        Platzhalter wie `{da}` und `{gebraucht}`, und dazu ein Woerterbuch mit
        Variablen, die der Solver nach dem Loesen ausliest.

        Der Unterschied im Betrieb ist erheblich. „Gruppe 7 unbesetzt" laesst
        eine Leitung raten. „Gruppe 7 unbesetzt — auf der oberen Etage sind 3
        Kraefte da, gebraucht werden 4" sagt ihr, dass genau eine Person fehlt,
        und sie weiss sofort, wen sie anrufen muss.
        """
        if art not in ("hart", "weich"):
            raise RegelFehler(f'Unbekannte Art "{art}" — erlaubt sind "hart" und "weich".')
        self.anzeiger.append({
            "variable": variable, "art": art, "text": text,
            "zahlen": zahlen or {},
            # §167 Was man tun koennte, wenn diese Meldung kommt. Sie haengt am
            # Anzeiger und nicht an einer Textsuche: Wer aus „Gruppe 7 am
            # Freitag unbesetzt" per Mustererkennung eine Massnahme ableitet,
            # hat beim naechsten Umformulieren ein stilles Loch.
            "massnahme": massnahme,
        })

    # ── Zeit ─────────────────────────────────────────────────────────────────
    def netto(self, si: int) -> int:
        """Netto-Arbeitsminuten eines Dienstes (ohne Pause)."""
        if not self.netto_je_dienst:
            raise RegelFehler(
                "Dieser Rechendienst liefert keine Netto-Arbeitszeiten. "
                "Regeln ueber Arbeitsstunden brauchen sie — Version pruefen."
            )
        return self.netto_je_dienst[si]

    def dienste_mit_stunden(self, *stunden: float) -> list[int]:
        """
        Dienste, deren NETTO-Arbeitszeit einer dieser Stundenzahlen entspricht.

        Damit laesst sich ein Tagesmuster ausdruecken, ohne die Dienste beim
        Namen zu nennen: „Marin arbeitet Dienste zu acht Stunden" gilt auch
        dann noch, wenn der Betrieb eine weitere Achtstundenschicht anlegt.
        """
        gesucht = {int(round(st * 60)) for st in stunden}
        treffer = [si for si in range(self.n_shifts) if self.netto(si) in gesucht]
        if not treffer:
            vorhanden = sorted({self.netto(si) / 60 for si in range(self.n_shifts)})
            raise RegelFehler(
                f"Kein Dienst mit {list(stunden)} Arbeitsstunden. "
                f"Vorhanden sind: {vorhanden} Stunden."
            )
        return treffer

    def ist_freitag(self, di: int) -> bool:
        return self.weekdays[di] == 4

    # ── Dienstzeiten ─────────────────────────────────────────────────────────
    @staticmethod
    def _minuten(zeit: str) -> int:
        h, m = zeit.split(":")
        return int(h) * 60 + int(m)

    def dienstende(self, si: int) -> int:
        """Das Ende eines Dienstes in Minuten seit Mitternacht."""
        return self._minuten(self.shifts[si].get("bis", "00:00"))

    def dienstbeginn(self, si: int) -> int:
        return self._minuten(self.shifts[si].get("von", "00:00"))

    def dienste_bis(self, uhrzeit: str) -> list[int]:
        """
        Alle Dienste, die genau zu dieser Uhrzeit enden.

        §164 Fuer die Nachmittagsbesetzung: In einer Kita ist nicht wichtig,
        WIE LANGE jemand da ist, sondern BIS WANN. Morgens passiert wenig,
        nachmittags viel — wer um 14:30 geht, hilft am Nachmittag niemandem,
        auch wenn er acht Stunden gearbeitet hat.
        """
        ziel = self._minuten(uhrzeit)
        return [si for si in range(self.n_shifts) if self.dienstende(si) == ziel]

    def historie(self, ei: int, schluessel: str) -> int:
        """Ein Zaehler aus der Belastungshistorie, 0 wenn er fehlt."""
        h = self.employees[ei].get("belastungsHistorie") or {}
        try:
            return max(0, int(h.get(schluessel, 0) or 0))
        except (TypeError, ValueError):
            return 0

    def abwesend_an(self, ei: int) -> set:
        """Tage, an denen diese Person ohnehin nicht planbar ist."""
        e = self.employees[ei]
        raus = set(e.get("urlaubAn") or []) | set(e.get("nichtVerfuegbarAn") or [])
        for w in e.get("wuensche") or []:
            if w.get("typ") == "wunschfrei" and w.get("datum"):
                raus.add(w["datum"])
        return raus

    def volle_woche(self, ei: int, woche: list[int]) -> bool:
        """Ist diese Person in dieser Woche an keinem Tag abwesend?"""
        raus = self.abwesend_an(ei)
        return not any(self.days[di] in raus for di in woche)

    # ── Personen finden ──────────────────────────────────────────────────────
    def person(self, name: str) -> int:
        """
        Index EINER Person über einen Namensteil. Wirft, wenn niemand oder
        mehrere passen — beides wäre im Dienstplan ein stiller Fehler.
        """
        treffer = self.personen(name)
        if len(treffer) > 1:
            namen = ", ".join(self.employees[i].get("name", "?") for i in treffer)
            raise RegelFehler(f'„{name}“ passt auf mehrere Personen: {namen}. Bitte eindeutiger angeben.')
        return treffer[0]

    def personen(self, *namensteile: str) -> list[int]:
        """Indizes aller Personen, deren Name einen der Teile enthält."""
        gesucht = [t.strip().lower() for t in namensteile if t and t.strip()]
        if not gesucht:
            raise RegelFehler("Kein Name angegeben.")
        treffer = [
            ei for ei, e in enumerate(self.employees)
            if any(t in str(e.get("name", "")).lower() for t in gesucht)
        ]
        if not treffer:
            bekannt = ", ".join(str(e.get("name", "?")) for e in self.employees[:12])
            raise RegelFehler(f'Niemand gefunden für {list(namensteile)}. Vorhanden sind: {bekannt}')
        return treffer

    def person_in_gruppe(self, name: str, gruppe_teil: str) -> int:
        """
        §163 Eine Person ueber Namen UND Stammgruppe finden.

        Zwei Kolleginnen heissen Katrin. Ein Regelwerk, das nur Vornamen
        nennt, ist damit mehrdeutig — und `person()` weigert sich zu Recht,
        eine davon zu raten. Die Stammgruppe entscheidet: Sie steht in den
        Stammdaten, wird dort gepflegt und ist eindeutig.

        Das ist ausdruecklich besser als ein Nachname im Regelpaket: Wer
        heiratet, heisst anders, und dann laeuft die Regel ins Leere.
        """
        gi = self.gruppe(gruppe_teil)
        gruppen_id = self.gruppen[gi].get("id")
        gesucht = name.strip().lower()
        treffer = [
            ei for ei, e in enumerate(self.employees)
            if gesucht in str(e.get("name", "")).lower()
            and e.get("stammEinheitId") == gruppen_id
        ]
        if not treffer:
            in_gruppe = ", ".join(
                str(e.get("name", "?")) for e in self.employees
                if e.get("stammEinheitId") == gruppen_id
            ) or "niemand"
            raise RegelFehler(
                f'Niemand namens „{name}" in Gruppe '
                f'„{self.gruppen[gi].get("name", gruppe_teil)}". Dort stehen: {in_gruppe}'
            )
        if len(treffer) > 1:
            namen = ", ".join(self.employees[i].get("name", "?") for i in treffer)
            raise RegelFehler(
                f'„{name}" passt in dieser Gruppe auf mehrere Personen: {namen}.'
            )
        return treffer[0]

    def person_optional(self, name: str) -> int | None:
        """Wie person(), aber ohne Fehler — für Regeln, die nur manchmal greifen."""
        try:
            return self.person(name)
        except RegelFehler:
            return None

    def mit_rolle(self, *rollen: str) -> list[int]:
        """Personen nach Funktion/Position, z.B. „Leitung“, „Springer“."""
        gesucht = [r.strip().lower() for r in rollen]
        return [
            ei for ei, e in enumerate(self.employees)
            if any(g in f'{e.get("rolle", "")} {e.get("position", "")} {e.get("funktion", "")}'.lower()
                   for g in gesucht)
        ]

    # ── Dienste finden ───────────────────────────────────────────────────────
    def dienste_vom_typ(self, *typen: str) -> list[int]:
        """Indizes aller Dienste eines Typs: frueh, spaet, mittel, nacht."""
        gesucht = {t.strip().lower() for t in typen}
        return [si for si, s in enumerate(self.shifts) if str(s.get("typ", "")).lower() in gesucht]

    def dienst(self, name_teil: str) -> int:
        """Index EINES Dienstes über einen Namensteil."""
        treffer = self.dienste(name_teil)
        if len(treffer) > 1:
            namen = ", ".join(self.shifts[i].get("name", "?") for i in treffer)
            raise RegelFehler(f'„{name_teil}“ passt auf mehrere Dienste: {namen}.')
        return treffer[0]

    def dienste(self, *namensteile: str) -> list[int]:
        gesucht = [t.strip().lower() for t in namensteile if t and t.strip()]
        treffer = [
            si for si, s in enumerate(self.shifts)
            if any(t in str(s.get("name", "")).lower() for t in gesucht)
        ]
        if not treffer:
            bekannt = ", ".join(str(s.get("name", "?")) for s in self.shifts)
            raise RegelFehler(f'Kein Dienst gefunden für {list(namensteile)}. Vorhanden sind: {bekannt}')
        return treffer

    # ── Gruppen und Etagen ───────────────────────────────────────────────────
    @property
    def gruppen_aktiv(self) -> bool:
        return self.n_groups > 0

    def stammkraefte(self, gi: int) -> list[int]:
        """Wer diese Gruppe als Stammgruppe hat."""
        gid = self.gruppen[gi].get("id")
        return [ei for ei, e in enumerate(self.employees)
                if e.get("stammEinheitId") == gid]

    def ist_unterwegs(self, gi: int, tag: str) -> bool:
        """
        §182 Ist diese Gruppe an diesem Tag unterwegs?

        Gruppenfahrt, Projektwoche, Schliesszeit. Dann braucht sie keine
        Mindestbesetzung, und es wird ihr niemand von aussen zugeteilt — ihre
        eigenen Kraefte sind mit unterwegs und arbeiten ganz normal.

        Bis hierher gab es dafuer nur die Massnahme „aufteilen", und die
        entsteht erst, NACHDEM der Rechendienst gemeldet hat, dass er die
        Gruppe nicht besetzen kann. Eine Leitung, die schon weiss, dass Gruppe
        3 naechste Woche auf Fahrt ist, konnte es ihm nicht sagen.

        Immer mit Anfang UND Ende. Ein Zeitraum ohne Ende waere eine
        Schliessung auf unbestimmte Zeit, und in sechs Monaten fragt sich
        jemand, warum diese Gruppe nie besetzt wird.
        """
        von = self.gruppen[gi].get("unterwegsVon")
        bis = self.gruppen[gi].get("unterwegsBis")
        if not von or not bis:
            return False
        return str(von) <= tag <= str(bis)

    def besetzung_am(self, gi: int, tag: str, fest: int) -> tuple[int, bool]:
        """
        §323 Wie viele Kraefte diese Gruppe an diesem Tag braucht — und ob die
        Zahl aus der Belegung kommt.

        `fest` ist die Zahl, die das Paket von sich aus verlangt („jede Gruppe
        eine", „Gruppe 1 immer zwei"). Sie ist eine Entscheidung des Hauses und
        bleibt die UNTERGRENZE, solange Kinder erwartet werden:

            nichts gerechnet            → `fest`, wie bisher
            niemand wird erwartet (0)   → 0: Die Gruppe braucht niemanden
            sonst                       → das Groessere von beidem

        Warum nicht einfach die gerechnete Zahl: „Gruppe 1 nie mit weniger als
        zwei" steht im Paket, weil dort die Juengsten sind — das hebt eine
        Rechnung nicht auf, die an einem ruhigen Tag auf eine Kraft kaeme.
        Nach OBEN gilt die Rechnung dagegen immer; dafuer ist sie da.
        """
        gerechnet = bedarf_am(self.gruppen[gi], tag)
        if gerechnet is None:
            return fest, False
        if gerechnet == 0:
            return 0, True
        return max(fest, gerechnet), True

    def gibt_niemanden_ab(self, gi: int, tag: str) -> bool:
        """
        §166 Ist diese Gruppe an diesem Tag fuer Abgaben gesperrt?

        Eine Kita in der Eingewoehnung gibt niemanden ab — die Kinder sind
        gerade dabei, ein Gesicht zu lernen, und wer es ihnen wegnimmt, faengt
        von vorne an. Das ist keine Planungsgroesse, sondern eine paedagogische
        Entscheidung, und sie steht deshalb in den Stammdaten.

        Die Sperre hat ein Ablaufdatum. Eine ohne waere in zwei Jahren noch da.
        """
        bis = self.gruppen[gi].get("abgabeGesperrtBis")
        if not bis:
            return False
        return tag <= str(bis)

    def auf_etage(self, ei: int, di: int, etage_id: str):
        """
        §164 Hilfsvariable: Steht diese Person an diesem Tag auf dieser Etage?

        Sie wird EINMAL gebaut und dann geteilt. Vorher legte jede Regel, die
        ueber Etagen spricht, ihre eigene an — die Etagenbesetzung und die
        Nachmittagsbesetzung rechneten dasselbe doppelt. Das kostete nicht nur
        Speicher: Der Solver konnte zwischen zwei Variablen, die dasselbe
        bedeuten, nichts folgern, und der schwere Fall brauchte statt Sekunden
        eine halbe Minute.
        """
        schluessel = (ei, di, etage_id)
        if schluessel in self._auf_etage:
            return self._auf_etage[schluessel]
        gis = [gi for gi, g in enumerate(self.gruppen) if g.get("etageId") == etage_id]
        v = self.model.new_bool_var(f"aufet_{ei}_{di}_{etage_id}")
        # Hoechstens eine Gruppe je Person und Tag — die Summe ist also 0 oder 1.
        self.model.add(v == sum(self.G[ei, di, gi] for gi in gis))
        self._auf_etage[schluessel] = v
        return v

    def gruppe(self, name_teil: str) -> int:
        treffer = [
            gi for gi, g in enumerate(self.gruppen)
            if name_teil.strip().lower() in str(g.get("name", "")).lower()
        ]
        if not treffer:
            bekannt = ", ".join(str(g.get("name", "?")) for g in self.gruppen)
            raise RegelFehler(f'Keine Gruppe „{name_teil}“. Vorhanden sind: {bekannt}')
        if len(treffer) > 1:
            raise RegelFehler(f'„{name_teil}“ passt auf mehrere Gruppen.')
        return treffer[0]

    def gruppen_der_etage(self, etage_name_teil: str) -> list[int]:
        et = [
            e for e in self.etagen
            if etage_name_teil.strip().lower() in str(e.get("name", "")).lower()
        ]
        if not et:
            bekannt = ", ".join(str(e.get("name", "?")) for e in self.etagen)
            raise RegelFehler(f'Keine Etage „{etage_name_teil}“. Vorhanden sind: {bekannt}')
        et_id = et[0].get("id")
        return [gi for gi, g in enumerate(self.gruppen) if g.get("etageId") == et_id]

    # ── Tage ─────────────────────────────────────────────────────────────────
    def tage_am_wochentag(self, *wochentage: int) -> list[int]:
        """Tages-Indizes für bestimmte Wochentage (0 = Montag)."""
        gesucht = set(wochentage)
        return [di for di, wt in enumerate(self.weekdays) if wt in gesucht]

    # ── Bausteine für Bedingungen ────────────────────────────────────────────
    def arbeitet(self, ei: int, di: int):
        """Term: Person ei arbeitet an Tag di (0 oder 1)."""
        return sum(self.X[ei, di, si] for si in range(self.n_shifts))

    def arbeitet_typ(self, ei: int, di: int, *typen: str):
        """Term: Person ei hat an Tag di einen Dienst dieser Art."""
        sis = self.dienste_vom_typ(*typen)
        return sum(self.X[ei, di, si] for si in sis)

    def steht_in_gruppe(self, ei: int, di: int, gi: int):
        return self.G[ei, di, gi]
