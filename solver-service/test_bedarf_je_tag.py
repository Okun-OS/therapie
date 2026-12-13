"""
§323 Der Bedarf je Tag aus der Belegung.

Die Kita-Edition rechnet, wie viele Kinder an einem Tag in einer Gruppe
erwartet werden, und daraus — nach der Besetzungsregel des Hauses — wie viele
Kraefte die Gruppe braucht. Im Regelmodell kommt das als `bedarfJeTag` an der
Gruppe an. Hier wird geprueft, was der Rechendienst damit tut:

    OHNE das Feld                 nichts aendert sich — das ist der Normalfall
    im Rechendienst selbst        die gerechnete Zahl ERSETZT die feste,
                                  nach oben wie nach unten
    in den Bausteinen der Pakete  die Zahl des Pakets bleibt die UNTERGRENZE,
                                  solange Kinder erwartet werden; wird niemand
                                  erwartet, braucht die Gruppe niemanden

Geprueft wird am GELOESTEN Plan, nicht daran, dass etwas durchlaeuft. Jede
Pruefung baut ihr Modell selbst; nichts wird zwischen Laeufen geteilt (§174).

    python3 -m pytest test_bedarf_je_tag.py -q
"""

from __future__ import annotations

import os
from datetime import date, timedelta
from types import SimpleNamespace

import pytest

from rulepacks import bausteine as b
from rulepacks.context import PlanKontext, bedarf_am
from solver import solve
from test_rulepacks import baue_kontext, loese_mit_ziel

TAGE = [(date(2026, 10, 5) + timedelta(days=i)).isoformat() for i in range(5)]


# ── `bedarf_am`: gerechnet, nicht gerechnet, niemand erwartet ────────────────

def test_ohne_feld_ist_nichts_gerechnet():
    assert bedarf_am({"id": "g1"}, TAGE[0]) is None
    assert bedarf_am({"id": "g1", "bedarfJeTag": None}, TAGE[0]) is None
    assert bedarf_am({"id": "g1", "bedarfJeTag": {}}, TAGE[0]) is None


def test_ein_tag_der_fehlt_ist_nicht_gerechnet():
    gruppe = {"bedarfJeTag": {TAGE[0]: 3}}
    assert bedarf_am(gruppe, TAGE[0]) == 3
    assert bedarf_am(gruppe, TAGE[1]) is None


def test_null_heisst_niemand_wird_erwartet_und_ist_etwas_anderes_als_nichts():
    assert bedarf_am({"bedarfJeTag": {TAGE[0]: 0}}, TAGE[0]) == 0


@pytest.mark.parametrize("wert", ["3", "drei", -1, 2.5, None, True, [3], {"n": 3}])
def test_eine_zahl_die_keine_ist_zaehlt_als_nicht_gerechnet_nie_als_null(wert):
    """Aus einem kaputten Eintrag darf keine unbesetzte Gruppe werden."""
    assert bedarf_am({"bedarfJeTag": {TAGE[0]: wert}}, TAGE[0]) is None


def test_eine_ganze_zahl_mit_komma_null_ist_eine_ganze_zahl():
    """JSON kennt nur „Zahl" — 3.0 kann ankommen und ist drei."""
    assert bedarf_am({"bedarfJeTag": {TAGE[0]: 3.0}}, TAGE[0]) == 3


# ── `besetzung_am`: die Zahl des Pakets als Untergrenze ──────────────────────

def _besetzung(je_tag, fest):
    ctx = SimpleNamespace(gruppen=[{"id": "g1", **({"bedarfJeTag": je_tag} if je_tag is not None else {})}])
    return PlanKontext.besetzung_am(ctx, 0, TAGE[0], fest)


def test_nichts_gerechnet_es_gilt_die_zahl_des_pakets():
    assert _besetzung(None, 2) == (2, False)
    assert _besetzung({TAGE[1]: 5}, 2) == (2, False)   # ein anderer Tag


def test_niemand_erwartet_die_gruppe_braucht_niemanden_auch_nicht_die_untergrenze():
    assert _besetzung({TAGE[0]: 0}, 2) == (0, True)


def test_die_belegung_verlangt_mehr_dann_gilt_sie():
    assert _besetzung({TAGE[0]: 3}, 1) == (3, True)


def test_die_belegung_verlangt_weniger_die_untergrenze_des_pakets_haelt():
    """„Gruppe 1 nie mit weniger als zwei" hebt eine Rechnung nicht auf."""
    assert _besetzung({TAGE[0]: 1}, 2) == (2, True)


# ── Die Bausteine, am geloesten Plan ─────────────────────────────────────────

def kontext(bedarf: dict[str, dict[str, int]] | None = None, **gruppenfelder):
    """
    Fuenf Tage, vier Personen, zwei Gruppen (g1 „Marienkäfer", g2 „Bienen").

    Niemand steht in zwei Gruppen zugleich, und jede Zuteilung kostet einen
    Punkt: So stellt der Plan genau so viele in eine Gruppe, wie verlangt
    sind — nicht mehr. Ohne diesen Gegendruck waere „mindestens drei" auch mit
    vier erfuellt, und die Pruefung saehe den Unterschied nicht.
    """
    ctx = baue_kontext(tage=5)
    for g in ctx.gruppen:
        if bedarf and g["id"] in bedarf:
            g["bedarfJeTag"] = dict(bedarf[g["id"]])
        g.update(gruppenfelder.get(g["id"], {}))
    for ei in range(ctx.n_emp):
        for di in range(ctx.n_days):
            ctx.model.add(sum(ctx.G[ei, di, gi] for gi in range(ctx.n_groups)) <= 1)
            for gi in range(ctx.n_groups):
                ctx.strafe(1, ctx.G[ei, di, gi])
    return ctx


def in_gruppe(solver, ctx, gi: int, di: int) -> int:
    return sum(solver.value(ctx.G[ei, di, gi]) for ei in range(ctx.n_emp))


def gemeldet(solver, ctx) -> list[str]:
    return [a["text"] for a in ctx.anzeiger if solver.value(a["variable"]) > 0]


def test_jede_gruppe_besetzt_ohne_bedarf_wie_bisher():
    ctx = kontext()
    b.jede_gruppe_besetzt(ctx)
    s = loese_mit_ziel(ctx)
    assert [[in_gruppe(s, ctx, gi, di) for di in range(5)] for gi in range(2)] == [[1] * 5, [1] * 5]
    assert gemeldet(s, ctx) == []


def test_jede_gruppe_besetzt_die_belegung_hebt_den_bedarf_an_dem_einen_tag():
    ctx = kontext({"g1": {ctx_tag(2): 3}})
    b.jede_gruppe_besetzt(ctx)
    s = loese_mit_ziel(ctx)
    assert [in_gruppe(s, ctx, 0, di) for di in range(5)] == [1, 1, 3, 1, 1]
    assert [in_gruppe(s, ctx, 1, di) for di in range(5)] == [1] * 5   # die andere Gruppe bleibt, wie sie war
    assert gemeldet(s, ctx) == []
    assert any("aus der Belegung" in zeile for zeile in ctx.protokoll)


def test_jede_gruppe_besetzt_niemand_erwartet_niemand_noetig_und_keine_meldung():
    ctx = kontext({"g2": {ctx_tag(1): 0}})
    b.jede_gruppe_besetzt(ctx)
    s = loese_mit_ziel(ctx)
    assert [in_gruppe(s, ctx, 1, di) for di in range(5)] == [1, 0, 1, 1, 1]
    assert gemeldet(s, ctx) == []
    assert any("erwartet am " + ctx_tag(1) + " kein Kind" in zeile for zeile in ctx.protokoll)


def test_jede_gruppe_besetzt_die_zahl_des_pakets_bleibt_die_untergrenze():
    ctx = kontext({"g1": {ctx_tag(0): 1}})
    b.jede_gruppe_besetzt(ctx, anzahl=2)
    s = loese_mit_ziel(ctx)
    assert in_gruppe(s, ctx, 0, 0) == 2


def test_jede_gruppe_besetzt_meldet_mit_der_zahl_die_gebraucht_wurde():
    """Fuenf verlangt, vier Menschen da: Die Gruppe ist nicht „unbesetzt" — ihr fehlt einer."""
    ctx = kontext({"g1": {ctx_tag(3): 5}, "g2": {ctx_tag(3): 0}})
    b.jede_gruppe_besetzt(ctx)
    s = loese_mit_ziel(ctx)
    assert in_gruppe(s, ctx, 0, 3) == 4
    meldungen = gemeldet(s, ctx)
    assert len(meldungen) == 1
    assert "mit weniger als 5 Kräften besetzt (so viele verlangt die Belegung)" in meldungen[0]
    assert "unbesetzt" not in meldungen[0]


def test_jede_gruppe_besetzt_gegenprobe_ohne_belegung_heisst_es_weiter_unbesetzt():
    ctx = kontext()
    for ei in range(ctx.n_emp):
        ctx.model.add(ctx.G[ei, 3, 0] == 0)   # niemand darf an dem Tag in die Gruppe
    b.jede_gruppe_besetzt(ctx)
    s = loese_mit_ziel(ctx)
    meldungen = gemeldet(s, ctx)
    assert len(meldungen) == 1 and "unbesetzt" in meldungen[0] and "Belegung" not in meldungen[0]


def test_unterwegs_geht_vor_auch_wenn_die_belegung_drei_verlangt():
    """§182 Auf der Gruppenfahrt sind die Kinder da, nur woanders — der Plan des Hauses stellt niemanden hin."""
    ctx = kontext({"g1": {ctx_tag(2): 3}}, g1={"unterwegsVon": ctx_tag(2), "unterwegsBis": ctx_tag(2)})
    b.jede_gruppe_besetzt(ctx)
    s = loese_mit_ziel(ctx)
    assert [in_gruppe(s, ctx, 0, di) for di in range(5)] == [1, 1, 0, 1, 1]
    assert gemeldet(s, ctx) == []


def test_mindestens_in_gruppe_untergrenze_anhebung_und_null():
    ctx = kontext({"g1": {ctx_tag(1): 0, ctx_tag(2): 3, ctx_tag(4): 1}})
    b.mindestens_in_gruppe(ctx, "Marienkäfer", 2)
    s = loese_mit_ziel(ctx)
    #          nichts gerechnet · niemand erwartet · mehr verlangt · nichts gerechnet · weniger verlangt
    assert [in_gruppe(s, ctx, 0, di) for di in range(5)] == [2, 0, 3, 2, 2]
    assert gemeldet(s, ctx) == []


def test_mindestens_in_gruppe_meldet_die_zahl_der_belegung():
    ctx = kontext({"g1": {ctx_tag(0): 5}})
    b.mindestens_in_gruppe(ctx, "Marienkäfer", 2)
    s = loese_mit_ziel(ctx)
    meldungen = gemeldet(s, ctx)
    assert meldungen == [f"Marienkäfer am {ctx_tag(0)} unter der Mindestbesetzung von 5 (nach der Belegung)."]


def test_mindestens_in_gruppe_gegenprobe_ohne_belegung_die_zahl_des_pakets():
    ctx = kontext()
    for ei in range(ctx.n_emp):
        ctx.model.add(ctx.G[ei, 0, 0] == 0)
    b.mindestens_in_gruppe(ctx, "Marienkäfer", 2)
    s = loese_mit_ziel(ctx)
    assert gemeldet(s, ctx) == [f"Marienkäfer am {ctx_tag(0)} unter der Mindestbesetzung von 2."]


def ctx_tag(di: int) -> str:
    """Der Tag mit dieser Nummer im kleinen Kontext (er beginnt am Montag, 7. September 2026)."""
    return (date(2026, 9, 7) + timedelta(days=di)).isoformat()


# ── Der Rechendienst selbst: die gerechnete Zahl ersetzt die feste ───────────

def modell(bedarf: dict[str, dict] | None = None, fest: dict[str, int] | None = None,
           urlaub: dict[str, list[str]] | None = None) -> dict:
    """
    Zwei Gruppen, vier Personen, ein Dienst, eine Woche — ohne Regelpaket.

    Anna und Bea gehoeren zu g1, Carla und Dora zu g2. Alle arbeiten jeden Tag
    (40 Stunden in fuenf Tagen), und wer nicht muss, bleibt in seiner
    Stammgruppe: Ohne Eingriff stehen an jedem Tag zwei in jeder Gruppe.
    """
    bedarf, fest, urlaub = bedarf or {}, fest or {}, urlaub or {}
    return {
        "zeitraum": {"von": TAGE[0], "bis": TAGE[-1], "arbeitstage": list(TAGE)},
        "einheiten": [
            {"id": gid, "name": name, "typ": "gruppe", "mindestbesetzung": fest.get(gid, 1),
             **({"bedarfJeTag": dict(bedarf[gid])} if gid in bedarf else {})}
            for gid, name in (("g1", "Gruppe 1"), ("g2", "Gruppe 2"))
        ],
        "schichten": [
            {"id": "t8", "name": "Tagdienst", "typ": "mittel", "von": "08:00", "bis": "16:30",
             "minBesetzungGesamt": 0, "uebernacht": False, "erforderlicheQualifikationen": []},
        ],
        "harteRegeln": [
            {"typ": "max_wochenstunden", "wert": 40},
            {"typ": "min_ruhezeit", "wert": 11},
            {"typ": "max_folgetage", "wert": 5},
        ],
        "weicheRegeln": [],
        "fairness": {},
        "pausenRegeln": {"thresholdMinutes": 360, "deductionMinutes": 30},
        "mitarbeiter": [
            {
                "id": f"ma-{name.lower()}", "name": name,
                "einheiten": [gruppe], "stammEinheitId": gruppe,
                "wochenstundenSoll": 40, "arbeitstageProWoche": 5,
                "qualifikationen": [], "verfuegbareSchichtTypen": ["mittel"],
                "nichtVerfuegbarAn": [], "urlaubAn": list(urlaub.get(name, [])),
                "wuensche": [], "letzteSchichten": [], "belastungsHistorie": {},
            }
            for name, gruppe in (("Anna", "g1"), ("Bea", "g1"), ("Carla", "g2"), ("Dora", "g2"))
        ],
    }


def rechne(m: dict) -> dict:
    os.environ["SOLVER_MAX_SECONDS"] = "30"
    return solve(m)


def zahl(plan: dict, gruppe: str, tag: str) -> int:
    return sum(1 for e in plan["eintraege"] if e["datum"] == tag and e.get("einheitId") == gruppe)


def test_rechendienst_ohne_bedarf_stehen_zwei_in_jeder_gruppe():
    """Der Ausgangszustand, gegen den die Faelle darunter gemessen werden."""
    plan = rechne(modell())
    assert [zahl(plan, "g1", t) for t in TAGE] == [2] * 5
    assert [zahl(plan, "g2", t) for t in TAGE] == [2] * 5


def test_rechendienst_die_belegung_hebt_den_bedarf_eine_kraft_wechselt_die_gruppe():
    plan = rechne(modell(bedarf={"g1": {TAGE[1]: 3}}))
    assert zahl(plan, "g1", TAGE[1]) == 3
    assert zahl(plan, "g2", TAGE[1]) == 1
    # Die anderen Tage sind nicht gerechnet — dort bleibt alles, wie es war.
    assert [zahl(plan, "g1", t) for t in (TAGE[0], TAGE[2], TAGE[3], TAGE[4])] == [2] * 4


def _mittwoch_ohne_die_eigenen(bedarf=None) -> dict:
    """g1 verlangt fest ZWEI; am Mittwoch sind beide Kraefte von g1 im Urlaub."""
    return rechne(modell(bedarf=bedarf, fest={"g1": 2}, urlaub={"Anna": [TAGE[2]], "Bea": [TAGE[2]]}))


def test_rechendienst_gegenprobe_ohne_belegung_wird_jemand_aus_der_anderen_gruppe_geholt():
    plan = _mittwoch_ohne_die_eigenen()
    assert zahl(plan, "g1", TAGE[2]) == 1   # eine der beiden aus g2 springt ein
    assert zahl(plan, "g2", TAGE[2]) == 1


def test_rechendienst_niemand_erwartet_dann_wird_auch_niemand_geholt():
    """Der Fall aus dem Konzept: Die Kinder sind abgemeldet — die Kraft bleibt, wo sie hingehoert."""
    plan = _mittwoch_ohne_die_eigenen(bedarf={"g1": {TAGE[2]: 0}})
    assert zahl(plan, "g1", TAGE[2]) == 0
    assert zahl(plan, "g2", TAGE[2]) == 2


def test_rechendienst_ein_kaputter_eintrag_zaehlt_nicht_als_null():
    """„zwei" ist keine Zahl: Es gilt die feste Besetzung, die Gruppe bleibt nicht leer."""
    plan = _mittwoch_ohne_die_eigenen(bedarf={"g1": {TAGE[2]: "zwei"}})
    assert zahl(plan, "g1", TAGE[2]) == 1
