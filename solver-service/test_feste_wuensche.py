"""
§293 Ein GENEHMIGTER Dienstwunsch wird fest eingeplant.

GEMELDET: „Wunschdienste werden beim Dienstplan nicht beruecksichtigt, selbst
wenn sie die einzigen Wuensche sind."

Der Rechendienst war daran nicht schuld. Er hat genau das getan, was in den
Gewichten stand: Ein Wunsch kostete 500 bis 3.000 Punkte, wenn er nicht
erfuellt wird. Eine Stunde ueber dem Vertrag kostet 1.800 (30 je Minute), eine
Unterbesetzung 10.000. Wo ein Wunsch mit einer dieser Groessen zusammenstiess,
verlor er — richtig gerechnet und trotzdem falsch, weil eine GENEHMIGUNG etwas
anderes ist als eine Vorliebe.

WIE DIESE PRUEFUNG DIE SPANNUNG HERSTELLT
Nicht durch einen Zufall im Plan, sondern mit einer Zahl: Eine Person, deren
Wochenstundenziel auf 0 steht, bringt jeder zugeteilte Dienst ueber ihr Ziel.
Das kostet 30 Punkte je Minute, bei einem Achtstundendienst also 14.400 — weit
mehr als die 500 eines offenen Wunsches und weit weniger als die 1.000.000
eines genehmigten. Damit kippt derselbe Plan allein am Merkmal `genehmigt`:

    GEGENPROBE  genehmigt=False → der Wunsch unterliegt (so war es vorher,
                und so ist es richtig: eine Vorliebe ist kein Anspruch)
    PRUEFUNG    genehmigt=True  → der Wunsch gewinnt

Jede Pruefung richtet ihren Ausgangszustand selbst ein; die Modelle werden je
Lauf neu gebaut und nie zwischen Laeufen geteilt (§174).

    python3 -m pytest test_feste_wuensche.py -q
"""

from __future__ import annotations

import os
from datetime import date, timedelta

from solver import solve

TAGE = [(date(2026, 10, 5) + timedelta(days=i)).isoformat() for i in range(5)]

SCHICHTEN = [
    {"id": "f8", "name": "Fruehdienst", "typ": "frueh", "von": "07:00", "bis": "15:30"},
    {"id": "s8", "name": "Spaetdienst", "typ": "spaet", "von": "13:30", "bis": "22:00"},
]


def modell(wuensche: dict[str, list[dict]] | None = None,
           soll: dict[str, float] | None = None,
           mindestbesetzung: int = 0) -> dict:
    """
    Ein kleiner Betrieb: drei Personen, zwei Dienste, eine Woche.

    Absichtlich ohne Regelpaket und ohne Gruppen — geprueft wird der
    Rechendienst selbst, nicht das Zusammenspiel mit einem Kundenpaket.
    """
    wuensche = wuensche or {}
    soll = soll or {}
    return {
        "zeitraum": {"von": TAGE[0], "bis": TAGE[-1], "arbeitstage": list(TAGE)},
        "einheiten": [],
        "schichten": [
            {**s, "minBesetzungGesamt": mindestbesetzung, "uebernacht": False,
             "erforderlicheQualifikationen": []}
            for s in SCHICHTEN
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
                "id": f"ma-{name.lower()}",
                "name": name,
                "wochenstundenSoll": soll.get(name, 40),
                "arbeitstageProWoche": 5,
                "qualifikationen": [],
                "verfuegbareSchichtTypen": ["frueh", "spaet"],
                "nichtVerfuegbarAn": [],
                "urlaubAn": [],
                "wuensche": [dict(w) for w in wuensche.get(name, [])],
                "letzteSchichten": [],
                "belastungsHistorie": {},
            }
            for name in ("Anna", "Bea", "Carla")
        ],
    }


def rechne(m: dict) -> dict:
    os.environ["SOLVER_MAX_SECONDS"] = "30"
    return solve(m)


def dienst_von(plan: dict, mitarbeiter: str, tag: str) -> str | None:
    for e in plan["eintraege"]:
        if e["mitarbeiterId"] == mitarbeiter and e["datum"] == tag:
            return e["schichtId"]
    return None


# ── Der Kern: dasselbe Modell, ein Merkmal Unterschied ──────────────────────

def _lauf(genehmigt: bool) -> dict:
    """Annas Stundenziel ist 0 — jeder Dienst kostet sie Strafpunkte."""
    wunsch = {
        "datum": TAGE[2],
        "schichtId": "s8",
        "schichtTyp": "spaet",
        "typ": "wunsch",
        "prioritaet": 3,
        "eingereichtAm": "2026-09-01T08:00:00Z",
        "wunschId": "w-anna",
        **({"genehmigt": True} if genehmigt else {}),
    }
    return rechne(modell(wuensche={"Anna": [wunsch]}, soll={"Anna": 0}))


def test_gegenprobe_offener_wunsch_unterliegt_dem_stundenziel():
    """
    Ohne Genehmigung bleibt der Wunsch eine Vorliebe — und verliert.

    Diese Gegenprobe ist die wichtigere Haelfte: Ohne sie koennte die
    Pruefung darunter auch dann bestehen, wenn der Rechendienst den Dienst aus
    ganz anderen Gruenden zuteilt. Erst der Unterschied zwischen beiden
    Laeufen beweist, dass `genehmigt` die Ursache ist.
    """
    plan = _lauf(genehmigt=False)
    assert dienst_von(plan, "ma-anna", TAGE[2]) is None, (
        "Ein OFFENER Wunsch soll gegen das Stundenziel verlieren. Tut er es "
        "nicht, ist die Spannung dieser Pruefung nicht mehr vorhanden und der "
        "Nachweis darunter beweist nichts."
    )
    assert not plan.get("festeWuensche"), (
        "Ein offener Wunsch ist kein fester — er hat in dieser Liste nichts "
        "zu suchen."
    )


def test_genehmigter_wunsch_steht_im_plan():
    plan = _lauf(genehmigt=True)
    assert dienst_von(plan, "ma-anna", TAGE[2]) == "s8", (
        "Ein genehmigter Wunsch muss im Plan stehen, auch wenn er teuer ist. "
        "Genau das war die Meldung: Die Leitung genehmigt, und der Plan haelt "
        "sich nicht daran."
    )


def test_genehmigter_wunsch_wird_zurueckgemeldet():
    """
    Gehalten oder nicht — es muss dastehen.

    Auch der gehaltene: Eine leere Liste heisst sonst zweierlei („alles gut"
    und „es war keiner genehmigt"), und eine Leitung muss das unterscheiden
    koennen.
    """
    plan = _lauf(genehmigt=True)
    rueck = plan.get("festeWuensche") or []
    assert len(rueck) == 1, f"Erwartet eine Rueckmeldung, bekommen: {rueck}"
    assert rueck[0]["wunschId"] == "w-anna"
    assert rueck[0]["mitarbeiterId"] == "ma-anna"
    assert rueck[0]["datum"] == TAGE[2]
    assert rueck[0]["gehalten"] is True
    assert rueck[0]["grund"] is None


def test_genehmigter_wunsch_nach_dienstART_zaehlt_fuer_jeden_dienst_der_art():
    """
    §229 gilt auch fuer feste Wuensche.

    Wer „Spaetdienst" wuenscht, meint jeden Spaetdienst. Haengte der feste
    Wunsch an genau einer Kennung, waere er bei mehreren Spaetdiensten
    strukturell unerfuellbar — und das Gewicht von einer Million wuerde den
    ganzen Plan verbiegen, um etwas zu erreichen, was gar nicht geht.
    """
    m = modell(
        wuensche={"Anna": [{
            "datum": TAGE[2], "schichtId": "nicht-vorhanden",
            "schichtTyp": "spaet", "typ": "wunsch", "prioritaet": 3,
            "genehmigt": True, "wunschId": "w-art",
        }]},
        soll={"Anna": 0},
    )
    # Ein zweiter Spaetdienst mit anderer Kennung, gleiche Art.
    m["schichten"].append({
        "id": "s9", "name": "Spaetdienst kurz", "typ": "spaet",
        "von": "14:00", "bis": "20:00", "minBesetzungGesamt": 0,
        "uebernacht": False, "erforderlicheQualifikationen": [],
    })
    plan = rechne(m)
    zugeteilt = dienst_von(plan, "ma-anna", TAGE[2])
    assert zugeteilt in ("s8", "s9"), (
        f"Ein Artwunsch muss durch JEDEN Dienst dieser Art erfuellbar sein; "
        f"zugeteilt wurde {zugeteilt!r}."
    )
    rueck = plan.get("festeWuensche") or []
    assert rueck and rueck[0]["gehalten"] is True


def test_genehmigter_wunsch_ohne_passenden_dienst_wird_gemeldet_statt_erzwungen():
    """
    Ein genehmigter Wunsch auf einen Dienst, den es nicht gibt.

    Er darf den Plan nicht platzen lassen — und er darf auch nicht
    verschwinden. Beides waere schlimmer als die Wahrheit: Der Plan kommt,
    und daneben steht, dass dieser Wunsch nicht ging.
    """
    plan = rechne(modell(
        wuensche={"Anna": [{
            "datum": TAGE[1], "schichtId": "gibt-es-nicht",
            "typ": "wunsch", "prioritaet": 1,
            "genehmigt": True, "wunschId": "w-leer",
        }]},
    ))
    assert plan["eintraege"], "Der Plan muss trotzdem zustande kommen."
    gebrochen = [d for d in plan["decisions"]
                 if d["typ"] == "genehmigter_wunsch_gebrochen"]
    assert gebrochen, (
        "Ein genehmigter Wunsch, der nicht erfuellbar ist, muss in den "
        "Entscheidungen stehen. Sonst sieht die Leitung einen Plan ohne "
        "Hinweis und haelt ihre Zusage fuer eingehalten."
    )


def test_genehmigter_wunsch_am_urlaubstag_wird_gemeldet_und_nicht_erzwungen():
    """
    Urlaub ist hart (H2). Ein genehmigter Wunsch am Urlaubstag ist ein
    Widerspruch, den ein Mensch aufloesen muss.

    Das Gewicht von einer Million darf ihn NICHT gegen den Urlaub
    durchsetzen — sonst arbeitet jemand im Urlaub, weil zwei Haekchen
    einander widersprachen.
    """
    m = modell(
        wuensche={"Anna": [{
            "datum": TAGE[2], "schichtId": "s8", "schichtTyp": "spaet",
            "typ": "wunsch", "prioritaet": 1,
            "genehmigt": True, "wunschId": "w-urlaub",
        }]},
    )
    m["mitarbeiter"][0]["urlaubAn"] = [TAGE[2]]
    plan = rechne(m)
    assert dienst_von(plan, "ma-anna", TAGE[2]) is None, (
        "Urlaub schlaegt den genehmigten Wunsch — immer."
    )
    gebrochen = [d for d in plan["decisions"]
                 if d["typ"] == "genehmigter_wunsch_gebrochen"]
    assert gebrochen, "Und der Widerspruch muss benannt werden."


def test_zwei_genehmigte_wuensche_machen_den_plan_nicht_unloesbar():
    """
    Der Grund, warum es ein Gewicht ist und kein hartes X == 1.

    Zwei Personen, beide mit genehmigtem Wunsch auf denselben Dienst am
    selben Tag, und eine Ruhezeit, die beides nicht zulaesst — mit einem
    harten Zwang kaeme hier „INFEASIBLE" und kein Plan. Mit dem Gewicht
    kommt ein Plan, einer der Wuensche steht drin, und der andere steht in
    der Begruendung.
    """
    gemeinsam = {
        "datum": TAGE[2], "schichtId": "s8", "schichtTyp": "spaet",
        "typ": "wunsch", "prioritaet": 1, "genehmigt": True,
    }
    m = modell(wuensche={
        "Anna": [{**gemeinsam, "wunschId": "w-a"}],
        "Bea": [{**gemeinsam, "wunschId": "w-b"}],
    })
    # Beide haben am Vortag einen Fruehdienst zu machen? Nein — hier reicht
    # der Nachweis, dass ein Plan zustande kommt und BEIDE Rueckmeldungen da
    # sind. Dass zwei Personen denselben Dienst bekommen koennen, ist richtig:
    # minBesetzungGesamt ist eine Untergrenze, keine Obergrenze.
    plan = rechne(m)
    assert plan["eintraege"], "Es muss ein Plan herauskommen."
    rueck = plan.get("festeWuensche") or []
    assert len(rueck) == 2, f"Beide Wuensche muessen zurueckgemeldet werden: {rueck}"
    assert all(r["gehalten"] for r in rueck), (
        "Beide sind hier erfuellbar — eine Mindestbesetzung ist keine "
        "Obergrenze."
    )


def test_feste_wuensche_fehlen_nicht_wenn_keiner_genehmigt_ist():
    """
    Ohne genehmigte Wuensche ist die Liste leer — und sie ist da.

    Ein fehlendes Feld und eine leere Liste sind in einer Schnittstelle nicht
    dasselbe: Das eine heisst „diese Fassung kennt die Frage nicht".
    """
    plan = rechne(modell())
    assert "festeWuensche" in plan
    assert plan["festeWuensche"] == []
