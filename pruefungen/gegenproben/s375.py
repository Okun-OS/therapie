# -*- coding: utf-8 -*-
"""§375 Die Gegenproben zu „Mitteilungen aufs Telefon der Eltern — der Serverteil" — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen Grund ist
nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Drei Runden:
  · `etm` an den Tests und Wächtern (`kita-elternpush.test.ts`) — K01–K60
  · `etk` am Netz darunter, das es schon gab (Löschkonzept, Auskunft, Verzeichnis, Fristen, Texte an Eltern):
    Es soll eine neue Tabelle mit Kinderdaten von selbst bemerken — K81–K89
  · `at`  an der Schnittstelle (`at-kita-eltern-push`) — K101–K176; braucht den laufenden Server
Derselbe Fehler hat in zwei Runden zwei Kennungen (wie in `s367.py` bis `s371.py`).

NEUN FEHLER (ZWÖLF KENNUNGEN) STEHEN IN `LOESCHT_MEHR` — sie nehmen einem Löschbefehl eine Bedingung weg oder
geben dem Programm ein Löschen, das es nicht hat. Sie laufen nur gegen eine Wegwerf-Datenbank (`therapie_ci_…`),
auch die fünf aus `etm`: Dort fasst zwar kein Test die Datenbank an, aber der veränderte Quelltext läge während
der Runde unter einem laufenden Server.
  · K34         jeder Fehler beim Versand trägt das Gerät aus
  · K44         das Ausschalten löscht ohne das Konto am Befehl (allein folgenlos: Die Kennungen sind die eigenen)
  · K51 / K161  die Geräte gehen, obwohl am Zugang noch ein Kind hängt
  · K53 / K165  der Tageslauf löscht jedes Gerät des Trägers
  · K54 / K166  der Tageslauf löscht über den Träger hinaus
  · K152        das Ausschalten liest UND löscht ohne das Konto — „alle" träfe jedes Gerät in der Tabelle
  · K154        „alle" gilt schon bei irgendeinem Wert
  · K155        „alle" gilt schon ohne Angabe
  · K170        eine Probe ohne Schlüssel räumt die Geräte weg

WAS DOPPELT GESICHERT IST
  Das Ausschalten sucht die Geräte des Kontos und nennt das Konto am Löschen noch einmal. Jeder der beiden
  Eingriffe allein ändert an der Schnittstelle nichts (K44 und K45 stehen deshalb nur in `etm`, am Wächter);
  erst beide zusammen löschen fremde Geräte (K152).

VIER VORHERSAGEN WAREN FALSCH — gefunden war es jedes Mal, aber an einem anderen Check als gedacht
  · K36 (ein Gerät, das scheitert, hält die anderen auf): zuerst rot ist der Test zu 404/410, der davor steht —
    auch dort scheitert ein Gerät. Der gemeinte Test ist ebenfalls rot (der dritte).
  · K41 (eine abgewiesene Probe verlängert die Wartezeit): zuerst rot ist „eine Probe je Konto und Abstand" —
    dort folgt auf eine abgewiesene Probe eine nach dem Abstand. Der gemeinte Test ist der zweite rote.
  · K84 (der Tageslauf fasst die Geräte nicht an): Den Befehl im Quelltext sucht nicht der Test, den ich
    genannt hatte, sondern sein Nachbar („und der Lauf fasst jedes genannte Modell wirklich an").
  · K110 (das Konto kommt aus der Anfrage): zuerst rot war „In der Liste steht je Gerät …" — das Gerät stand
    beim falschen Konto und fehlte deshalb in der Liste. Der Check, der die Ursache nennt, stand dahinter;
    seitdem steht er davor, und die Runde ist für K110 bis K115 wiederholt.

WAS NUR IN `etm` STEHT, UND WARUM
  · Alles am Versand selbst (K25–K38): An der Schnittstelle geht nie etwas hinaus — die Prüfung darf keinen
    Push-Dienst anrufen, und in keiner meiner Umgebungen hat der Server einen Schlüssel. Bewiesen ist der Versand
    an einem Lager und einem Versand aus Pappe.
  · K57 (der Tageslauf nimmt die Verknüpfungen aller Träger): Ein Gerät bei Träger A, dessen Konto nur bei
    Träger B an einem Kind hängt, lässt sich über die Schnittstelle nicht herstellen.
  · K59 (die Zahl im Bericht hat keinen Namen in der Oberfläche): Das ist eine Seite, keine Schnittstelle.
"""

EP = 'src/lib/kita/elternpush.ts'
ED = 'src/lib/kita/elternpushdaten.ts'
RO = 'src/app/api/eltern/push/route.ts'
RP = 'src/app/api/eltern/push/probe/route.ts'
LK = 'src/lib/kita/loeschkonzept.ts'
EZ = 'src/lib/kita/elternzugang.ts'
KF = 'src/components/kita/KitaFristen.tsx'
KT = 'src/app/api/kita/kontakte/[id]/route.ts'
ET = 'src/lib/kita/elterntexte.ts'
AW = 'src/lib/kita/auskunftsworte.ts'
FP = 'src/lib/dsgvo-fristenpruefung.ts'
VZ = 'src/lib/dsgvo-verzeichnis.ts'

# ── Wohin der Server schickt (`endpunktPruefen`) ──
_JEDER_RECHNER = [("  return bekannt ? { ok: true, endpoint: wert, host } : { ok: false, host }", "  return { ok: true, endpoint: wert, host }")]
_ENDE_OHNE_PUNKT = [("(d.mitUnterdomains && host.endsWith('.' + d.host))", "(d.mitUnterdomains && host.endsWith(d.host))")]
_UEBERALL_UNTERHALB = [("(d.mitUnterdomains && host.endsWith('.' + d.host))", "(host.endsWith('.' + d.host))")]
_OHNE_HTTPS = [("u.protocol !== 'https:' || u.username", "u.username")]
_MIT_PORT = [(" || u.port !== ''", "")]
_MIT_BENUTZER = [("u.username !== '' || u.password !== '' || ", "")]
_OHNE_GRUNDFORM = [(" || u.href !== wert", "")]
_UEBERLANG = [(" || wert.length > ENDPUNKT_MAX", "")]
_FAENGT_SO_AN = [("host === d.host || (d.mit", "host.startsWith(d.host) || (d.mit")]
_HOERT_SO_AUF = [("host === d.host || (d.mit", "host.endsWith(d.host) || (d.mit")]
_UNLESBAR_GEHT = [("  try { u = new URL(wert) } catch { return { ok: false, host: null } }",
                   "  try { u = new URL(wert) } catch { return { ok: true, endpoint: wert as string, host: '' } }")]

# ── Was der Browser schickt (`aboPruefen`) ──
_FORM = "  if (!P256DH.test(p256dh) || !AUTH.test(auth)) return ungueltig\n"
_SCHLUESSEL_UNGEPRUEFT = [(_FORM, "")]
_P256DH_UNGEPRUEFT = [("!P256DH.test(p256dh) || ", "")]
_AUTH_UNGEPRUEFT = [(" || !AUTH.test(auth)", "")]
_OHNE_B = [("const P256DH = /^B[A-Za-z0-9_-]{86}$/", "const P256DH = /^[A-Za-z0-9_-]{87}$/")]
_AUTH_ALLES = [("const AUTH = /^[A-Za-z0-9_-]{22}$/", "const AUTH = /^.{22}$/")]
_MIT_FUELLUNG = [("s.replace(/=+$/, '')", "s")]
_FERTIG = "  return { ok: true, abo: { endpoint: e.endpoint, p256dh, auth } }"
_ERST_DER_DIENST = [(_FORM, ""), (_FERTIG, _FORM + _FERTIG)]
_KEIN_TEXT = [("  if (typeof k.p256dh !== 'string' || typeof k.auth !== 'string') return ungueltig\n", "")]
_OHNE_KEYS = [("  if (typeof r.endpoint !== 'string' || !r.keys || typeof r.keys !== 'object') return ungueltig",
               "  if (typeof r.endpoint !== 'string') return ungueltig")]
_ADRESSE_KEIN_TEXT = [("  if (typeof r.endpoint !== 'string' || !r.keys || typeof r.keys !== 'object') return ungueltig",
                       "  if (!r.keys || typeof r.keys !== 'object') return ungueltig")]
_OHNE_RUMPF = [("  if (!roh || typeof roh !== 'object') return ungueltig\n", "")]
_KENNUNG_KURZ = [(".slice(0, 8), b =>", ".slice(0, 4), b =>")]
_KENNUNG_GROSS = [("export const GERAETEKENNUNG = /^[0-9a-f]{16}$/", "export const GERAETEKENNUNG = /^[0-9a-f]{16}$/i")]

# ── Der Versand (`sendeAnEltern`) ──
_OHNE_KEY = "    if (!schluessel) return { geraete: zeilen.length, angenommen: 0 }\n"
_DOPPELT = [("    const konten = Array.from(new Set(userIds))", "    const konten = Array.from(userIds)")]
_LEER_SUCHT = [("    if (konten.length === 0) return { geraete: 0, angenommen: 0 }\n", "")]
_OHNE_SCHLUESSEL_SENDEN = [(_OHNE_KEY, "")]
_OHNE_TTL = [("      TTL: opts.ttlSekunden, urgency:", "      urgency:")]
_NIE_DRINGEND = [("urgency: opts.dringend ? 'high' : 'normal',", "urgency: 'normal',")]
_OHNE_FRIST = [("      timeout: SENDE_FRIST_MS, vapidDetails: schluessel,", "      vapidDetails: schluessel,")]
_ANDERE_NAMEN = [("JSON.stringify({ title: m.titel, body: m.text, url: m.url })", "JSON.stringify({ titel: m.titel, text: m.text, url: m.url })")]
_OHNE_NACHPRUEFEN = [("      if (!endpunktPruefen(z.endpoint).ok) return false\n", "")]
_AUSTRAGEN = "        if (status === 404 || status === 410) await lager.entfernen(z.id).catch(() => undefined)\n"
_NIE_AUSTRAGEN = [(_AUSTRAGEN, "")]
_IMMER_AUSTRAGEN = [("if (status === 404 || status === 410) await lager", "if (status !== -1) await lager")]
_AUCH_3XX = [(" && antwort.statusCode < 300", "")]
_EINER_HAELT_AUF = [(".catch(() => undefined)\n        return false", ".catch(() => undefined)\n        throw err")]
_SCHEITERT = [("  } catch {\n    return { geraete: 0, angenommen: 0 }\n  }", "  } catch (err) {\n    throw err\n  }")]
_AUSTRAGEN_SCHEITERT = [("await lager.entfernen(z.id).catch(() => undefined)", "await lager.entfernen(z.id)")]
_EIN_TEIL_GENUEGT = [("  if (!publicKey || !privateKey) return null", "  if (!publicKey && !privateKey) return null")]
_BREMSE = "  if (zuletzt !== undefined && jetzt - zuletzt < PROBE_ABSTAND_MS) return false\n"
_OHNE_BREMSE = [(_BREMSE, "")]
_BREMSE_VERLAENGERT = [(_BREMSE, "  if (zuletzt !== undefined && jetzt - zuletzt < PROBE_ABSTAND_MS) { letzteProbe.set(userId, jetzt); return false }\n")]
_BREMSE_FUER_ALLE = [("  const zuletzt = letzteProbe.get(userId)", "  const zuletzt = letzteProbe.get('alle')"),
                     ("  letzteProbe.set(userId, jetzt)\n  return true", "  letzteProbe.set('alle', jetzt)\n  return true")]
_ALLE_GERAETE = [("    where: { userId: { in: userIds } }, select: { id: true, endpoint: true, p256dh: true, auth: true },",
                  "    where: {}, select: { id: true, endpoint: true, p256dh: true, auth: true },")]
_ZAEHLT_ANGENOMMEN = [(_OHNE_KEY, "    if (!schluessel) return { geraete: zeilen.length, angenommen: zeilen.length }\n")]
_PROBE_RAEUMT = [(_OHNE_KEY, "    if (!schluessel) {\n      for (const z of zeilen) await lager.entfernen(z.id)\n      return { geraete: zeilen.length, angenommen: 0 }\n    }\n")]

# ── Die Geräte eines Kontos (`geraeteVon`, `geraetEinschalten`, `geraetAusschalten`) ──
_LISTE_MIT_ADRESSE = [("({ kennung: await geraetekennung(z.endpoint), seit: z.createdAt })",
                       "({ kennung: await geraetekennung(z.endpoint), seit: z.createdAt, endpoint: z.endpoint })")]
_LISTE_UMGEDREHT = [("    where: { userId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],\n    select: { endpoint: true, createdAt: true },",
                     "    where: { userId }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],\n    select: { endpoint: true, createdAt: true },")]
_LOESCHT_OHNE_KONTO = [("deleteMany({ where: { userId, id: { in: ids } } })", "deleteMany({ where: { id: { in: ids } } })")]
_LIEST_ALLE = [("findMany({ where: { userId }, select: { id: true, endpoint: true } })", "findMany({ select: { id: true, endpoint: true } })")]
_SPERRE = "    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-elterngeraet:' + konto.userId}))`\n"
_ZAEHLEN = "    const schon = await db.kitaElterngeraet.count({ where: { userId: konto.userId } })\n"
_OHNE_SPERRE = [(_SPERRE, "")]
_SPERRE_NACH_DEM_ZAEHLEN = [(_SPERRE, ""), (_ZAEHLEN, _ZAEHLEN + _SPERRE)]
_GRENZE = "    if (schon >= ELTERN_GERAETE_HOECHSTENS) return { ok: false as const, code: 'zu_viele' as const }\n"
_OHNE_GRENZE = [(_GRENZE, "")]
_EINES_MEHR = [("    if (schon >= ELTERN_GERAETE_HOECHSTENS) return", "    if (schon > ELTERN_GERAETE_HOECHSTENS) return")]
_SUCHEN = "    const da = await db.kitaElterngeraet.findUnique({ where: { endpoint: abo.endpoint }, select: { id: true, userId: true } })\n"
_GRENZE_ZUERST = [(_SUCHEN, "    if (await db.kitaElterngeraet.count({ where: { userId: konto.userId } }) >= ELTERN_GERAETE_HOECHSTENS) return { ok: false as const, code: 'zu_viele' as const }\n" + _SUCHEN)]
_GRENZE_NUR_NEUE = [("    if (schon >= ELTERN_GERAETE_HOECHSTENS) return", "    if (!da && schon >= ELTERN_GERAETE_HOECHSTENS) return")]
_NIE_DASSELBE = [("    if (da?.userId === konto.userId) {", "    if (da === undefined) {")]
_ALTE_SCHLUESSEL = [("        where: { id: da.id }, data: { customerId: konto.customerId, p256dh: abo.p256dh, auth: abo.auth },",
                     "        where: { id: da.id }, data: { customerId: konto.customerId },")]
_WECHSEL = "        data: { userId: konto.userId, customerId: konto.customerId, p256dh: abo.p256dh, auth: abo.auth, createdAt: new Date() },"
_WECHSEL_ALTE_SCHLUESSEL = [(_WECHSEL, "        data: { userId: konto.userId, customerId: konto.customerId, createdAt: new Date() },")]
_WECHSEL_ALTES_DATUM = [(_WECHSEL, "        data: { userId: konto.userId, customerId: konto.customerId, p256dh: abo.p256dh, auth: abo.auth },")]
_WECHSEL_OHNE_SPUR = [("    return { ok: true as const, neu: true }\n  })", "    return { ok: true as const, neu: !da }\n  })")]

# ── Die Schnittstellen ──
_WACHE = "  const e = await requireEltern(req)\n  if (e instanceof NextResponse) return e\n"
_EINFUHR = "import { requireEltern } from '@/lib/kita/elternzugang'"
_EINFUHR_ROLLE = "import { requireEltern, ELTERN_ROLLEN } from '@/lib/kita/elternzugang'\nimport { requireRole } from '@/lib/session'"
def _ohne_anmeldung(kopf):
    """Die Schranke fällt ganz: Wer abgewiesen würde, gilt als Konto „niemand"."""
    return [(kopf + _WACHE, kopf + "  const e0 = await requireEltern(req)\n  const e = e0 instanceof NextResponse\n"
             "    ? { session: { userId: 'niemand', email: 'niemand', role: 'sorgeberechtigt' }, customerId: 'niemand' } : e0\n")]
def _nur_angemeldet(kopf):
    """Statt „hängt an einem Kind in Betreuung" nur noch „ist angemeldet und hat eine der Rollen"."""
    return [(_EINFUHR, _EINFUHR_ROLLE),
            (kopf + _WACHE, kopf + "  const s = requireRole(req, ELTERN_ROLLEN)\n  if (s instanceof NextResponse) return s\n"
             "  const e = { session: s, customerId: s.customerId ?? '' }\n")]
_LESEN = "export async function GET(req: NextRequest) {\n"
_EINSCHALTEN = "export async function POST(req: NextRequest) {\n"
_AUSSCHALTEN = "export async function DELETE(req: NextRequest) {\n"
_OHNE_EDITION = [("  if (!kunde?.kitaEdition) {\n    return NextResponse.json({\n      error: 'Die Kita-Edition ist für diese Einrichtung nicht freigeschaltet.',",
                  "  if (!kunde) {\n    return NextResponse.json({\n      error: 'Die Kita-Edition ist für diese Einrichtung nicht freigeschaltet.',")]
_NICHT_ZUERST = [("  const e = await requireEltern(req)\n", "  await req.text().catch(() => '')\n  const e = await requireEltern(req)\n")]
_ROH = ("  const p = aboPruefen(await req.json().catch(() => null))", "  const roh = await req.json().catch(() => null) as { userId?: string; customerId?: string } | null\n  const p = aboPruefen(roh)")
_AUFRUF = "geraetEinschalten({ userId: e.session.userId, customerId: e.customerId }, p.abo)"
_KONTO_AUS_ANFRAGE = [_ROH, (_AUFRUF, "geraetEinschalten({ userId: roh?.userId ?? e.session.userId, customerId: e.customerId }, p.abo)")]
_TRAEGER_AUS_ANFRAGE = [_ROH, (_AUFRUF, "geraetEinschalten({ userId: e.session.userId, customerId: roh?.customerId ?? e.customerId }, p.abo)")]
_ANTWORT_MIT_ADRESSE = [("    ok: true, kennung: await geraetekennung(p.abo.endpoint), geraete:", "    ok: true, ...p.abo, kennung: await geraetekennung(p.abo.endpoint), geraete:")]
_KENNUNG_IST_ADRESSE = [("    ok: true, kennung: await geraetekennung(p.abo.endpoint), geraete:", "    ok: true, kennung: p.abo.endpoint.slice(-16), geraete:")]
_IMMER_SPUR = [("  if (r.neu) {\n", "  if (r.ok) {\n")]
_NIE_SPUR = [("  if (r.neu) {\n", "  if (r.neu && !r.ok) {\n")]
_KENNUNG_UNGEPRUEFT = [("typeof b?.kennung === 'string' && GERAETEKENNUNG.test(b.kennung) ? { kennung: b.kennung }",
                        "typeof b?.kennung === 'string' ? { kennung: b.kennung }")]
_ALLE_BEI_JEDEM_WERT = [("  const was = b?.alle === true ? { alle: true as const }", "  const was = b?.alle ? { alle: true as const }")]
_ALLE_OHNE_ANGABE = [("  const was = b?.alle === true ? { alle: true as const }", "  const was = b?.alle !== false && typeof b?.kennung !== 'string' ? { alle: true as const }")]
_SPUR_AUCH_BEI_NULL = [("  if (entfernt > 0) {\n", "  if (entfernt >= 0) {\n")]
_AUS_OHNE_SPUR = [("  if (entfernt > 0) {\n", "  if (entfernt < 0) {\n")]
_SPUR_OHNE_ZAHL = [("      details: { was: 'Mitteilungen ausgeschaltet', geraete: entfernt },", "      details: { was: 'Mitteilungen ausgeschaltet' },")]
_PROBE_ANTWORT = "  return NextResponse.json({ ok: true, eingerichtet: serverschluessel() !== null, ...versand })"
_PROBE_MIT_KONTO = [(_PROBE_ANTWORT, "  return NextResponse.json({ ok: true, eingerichtet: serverschluessel() !== null, ...versand, konto: e.session.userId })")]
_IMMER_EINGERICHTET = [(_PROBE_ANTWORT, "  return NextResponse.json({ ok: true, eingerichtet: true, ...versand })")]

# ── Wenn der Zugang fällt, der Tageslauf, die Auskunft (`loeschkonzept.ts`) ──
_MIT_DEM_KIND = "  if (noch === 0) await prisma.kitaElterngeraet.deleteMany({ where: { userId } })\n"
_ROLLE = "  if (!konto || konto.role !== 'sorgeberechtigt') return false\n"
_NUR_REINE_ELTERN = [(_MIT_DEM_KIND, ""), (_ROLLE, _ROLLE + _MIT_DEM_KIND)]
_AUCH_MIT_KIND = [(_MIT_DEM_KIND, "  await prisma.kitaElterngeraet.deleteMany({ where: { userId } })\n")]
_GERAETE_BLEIBEN = [(_MIT_DEM_KIND, "")]
_WIDERRUF_LOEST_NICHT = [("    const kontoEntfernt = await elternzugangLoesen(kontakt.id)\n    await spur({ aktion: 'widerrufen', kontoEntfernt })",
                          "    const kontoEntfernt = false\n    await spur({ aktion: 'widerrufen', kontoEntfernt })")]
_LAUF = "      where: { customerId, userId: { notIn: vorhanden } },"
_LAUF_ALLE = [(_LAUF, "      where: { customerId },")]
_LAUF_UEBER_TRAEGER = [(_LAUF, "      where: { userId: { notIn: vorhanden } },")]
_LAUF_OHNE_VORHANDEN = [(_LAUF, "      where: { customerId, userId: { notIn: verknuepft } },")]
_LAUF_NICHTS = [(_LAUF, "      where: { customerId, userId: { in: [] } },")]
_LAUF_ALLE_VERKNUEPFUNGEN = [("      where: { customerId, userId: { not: null } }, select: { userId: true }, distinct: ['userId'],",
                              "      where: { userId: { not: null } }, select: { userId: true }, distinct: ['userId'],")]
_LAUF_ZAHL = [("    bericht.geraeteGeloescht = (await db.kitaElterngeraet.deleteMany({", "    bericht.geraeteGeloescht = 1 + (await db.kitaElterngeraet.deleteMany({")]
_LESER = "      where: { userId: { in: konten } }, select: { createdAt: true }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],"
_LESER_ENDE = "    return geraete.map(g => ({ eingeschaltetAm: g.createdAt }))"
_AUSKUNFT_MIT_ADRESSE = [(_LESER, "      where: { userId: { in: konten } }, select: { createdAt: true, endpoint: true }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],"),
                         (_LESER_ENDE, "    return geraete.map(g => ({ eingeschaltetAm: g.createdAt, endpoint: g.endpoint }))")]
_AUSKUNFT_ALLE = [(_LESER, "      select: { createdAt: true }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],")]
_AUSKUNFT_NUR_EINES = [(_LESER, "      where: { userId: konten[0] }, select: { createdAt: true }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],")]
_AUSKUNFT_UMGEDREHT = [(_LESER, "      where: { userId: { in: konten } }, select: { createdAt: true }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],")]
_OHNE_NAMEN_IM_BERICHT = [("  geraeteGeloescht: 'Geräte für Mitteilungen entfernt, deren Zugang an keinem Kind mehr hing',\n", "")]
_FELD_OHNE_NAMEN = [("  eingeschaltetAm: 'Eingeschaltet am',\n", "")]
_PROBE_TEXT = "    text: 'So meldet sich der Eltern-Zugang auf diesem Gerät. Worum es geht, lesen Sie nach dem Anmelden.',"
_PROBE_ZU_LANG = [(_PROBE_TEXT, "    text: 'So meldet sich der Eltern-Zugang auf diesem Gerät. Worum es geht, lesen Sie nach dem Anmelden — im Eltern-Zugang Ihrer Einrichtung, dort bei den Nachrichten.',")]
_PROBE_DUZT = [(_PROBE_TEXT, "    text: 'So meldet sich der Eltern-Zugang auf diesem Gerät. Worum es geht, liest du nach dem Anmelden.',")]
_PROBE_MIT_NAMEN = [("export function probeAufsTelefon(): Nachricht {", "export function probeAufsTelefon(vorname: string): Nachricht {")]

ETM = [
  ('K01 Jeder Rechner gilt als Push-Dienst', EP, _JEDER_RECHNER),  # soll: sein Name geht, ein Name, der nur so anfängt
  ('K02 Unterhalb eines Dienstes: das Ende des Namens genügt, ohne den Punkt davor', EP, _ENDE_OHNE_PUNKT),  # soll: sein Name geht, ein Name, der nur so anfängt
  ('K03 Rechner unterhalb des Namens gelten bei jedem Dienst', EP, _UEBERALL_UNTERHALB),  # soll: UNTERHALB des Namens geht nur dort
  ('K04 Auch ohne Verschlüsselung', EP, _OHNE_HTTPS),  # soll: nur https, kein eigener Port
  ('K05 Auch mit eigenem Port', EP, _MIT_PORT),  # soll: nur https, kein eigener Port
  ('K06 Auch mit Zugangsdaten in der Adresse', EP, _MIT_BENUTZER),  # soll: nur https, kein eigener Port
  ('K07 Die Adresse muss nicht in ihrer Grundform dastehen', EP, _OHNE_GRUNDFORM),  # soll: muss in ihrer Grundform dastehen
  ('K08 Auch eine überlange Adresse', EP, _UEBERLANG),  # soll: ein leerer und ein überlanger sind keine Adresse
  ('K09 Ein Name, der nur so anfängt', EP, _FAENGT_SO_AN),  # soll: sein Name geht, ein Name, der nur so anfängt
  ('K10 Ein Name, der nur so aufhört', EP, _HOERT_SO_AUF),  # soll: sein Name geht, ein Name, der nur so anfängt
  ('K11 Was sich nicht als Adresse lesen lässt, geht durch', EP, _UNLESBAR_GEHT),  # soll: ein leerer und ein überlanger sind keine Adresse
  ('K12 Die Form der Schlüssel wird nicht geprüft', EP, _SCHLUESSEL_UNGEPRUEFT),  # soll: unvollständig: kein Rumpf
  ('K13 Der Schlüssel des Geräts wird nicht geprüft', EP, _P256DH_UNGEPRUEFT),  # soll: unvollständig: kein Rumpf
  ('K14 Das Geheimnis wird nicht geprüft', EP, _AUTH_UNGEPRUEFT),  # soll: unvollständig: kein Rumpf
  ('K15 Der Schlüssel muss nicht mit B beginnen', EP, _OHNE_B),  # soll: unvollständig: kein Rumpf
  ('K16 Im Geheimnis sind alle Zeichen erlaubt', EP, _AUTH_ALLES),  # soll: unvollständig: kein Rumpf
  ('K17 Füllzeichen werden nicht abgenommen', EP, _MIT_FUELLUNG),  # soll: Füllzeichen am Ende der Schlüssel werden abgenommen
  ('K18 Erst der Dienst, dann die Form', EP, _ERST_DER_DIENST),  # soll: erst die Form, dann der Dienst
  ('K19 Die Kennung ist nur halb so lang', EP, _KENNUNG_KURZ),  # soll: der Anfang der SHA-256-Summe der Adresse: 16 Zeichen
  ('K20 Eine Kennung darf auch großgeschrieben sein', EP, _KENNUNG_GROSS),  # soll: was eine Kennung ist und was nicht
  ('K21 Schlüssel, die kein Text sind, werden nicht abgewiesen', EP, _KEIN_TEXT),  # soll: unvollständig: kein Rumpf
  ('K22 Fehlende Schlüssel werden nicht abgewiesen', EP, _OHNE_KEYS),  # soll: unvollständig: kein Rumpf
  ('K23 Eine Adresse, die kein Text ist, gilt als fremder Dienst', EP, _ADRESSE_KEIN_TEXT),  # soll: unvollständig: kein Rumpf
  ('K24 Ein fehlender Rumpf wird nicht abgewiesen', EP, _OHNE_RUMPF),  # soll: unvollständig: kein Rumpf
  ('K25 Ein doppelt genanntes Konto bekommt die Mitteilung doppelt', ED, _DOPPELT),  # soll: ein Konto, das zweimal genannt ist, bekommt die Mitteilung einmal
  ('K26 Auch für niemanden wird nachgesehen', ED, _LEER_SUCHT),  # soll: niemand genannt: Es wird nicht einmal nachgesehen
  ('K27 Ohne den Schlüssel des Servers wird trotzdem geschickt', ED, _OHNE_SCHLUESSEL_SENDEN),  # soll: ohne den Schlüssel des Servers geht nichts hinaus
  ('K28 Die Aufbewahrung beim Dienst wird nicht genannt', ED, _OHNE_TTL),  # soll: die Aufbewahrung beim Dienst ist die genannte
  ('K29 Nichts ist je dringend', ED, _NIE_DRINGEND),  # soll: dringend heißt „high"
  ('K30 Der Server wartet ohne Frist auf den Dienst', ED, _OHNE_FRIST),  # soll: gibt dem Versand eine Frist von fünf Sekunden mit
  ('K31 Der Inhalt geht unter anderen Namen hinaus', ED, _ANDERE_NAMEN),  # soll: der Inhalt ist genau Titel, Text und Ziel
  ('K32 Vor dem Versand wird die Adresse nicht noch einmal geprüft', ED, _OHNE_NACHPRUEFEN),  # soll: eine Adresse aufrufen, die nicht zu einem bekannten Dienst gehört
  ('K33 Ein Gerät, das es nicht mehr gibt, bleibt eingetragen', ED, _NIE_AUSTRAGEN),  # soll: (404, 410), wird ausgetragen
  ('K34 Jeder Fehler beim Versand trägt das Gerät aus', ED, _IMMER_AUSTRAGEN),  # soll: bei jedem ANDEREN Fehler bleibt das Gerät
  ('K35 Auch eine Umleitung zählt als angenommen', ED, _AUCH_3XX),  # soll: angenommen ist, was der Dienst mit 2xx beantwortet
  ('K36 Ein Gerät, das scheitert, hält die anderen auf', ED, _EINER_HAELT_AUF),  # soll: (404, 410), wird ausgetragen
  ('K37 Der Versand kann scheitern', ED, _SCHEITERT),  # soll: scheitern: weder am Lager noch am Austragen
  ('K38 Scheitert das Austragen, scheitert der Versand', ED, _AUSTRAGEN_SCHEITERT),  # soll: scheitern: weder am Lager noch am Austragen
  ('K39 Ein Teil des Schlüssels genügt', ED, _EIN_TEIL_GENUEGT),  # soll: der Schlüssel ist da, wenn BEIDE Teile gesetzt sind
  ('K40 Die Probe hat keine Bremse', ED, _OHNE_BREMSE),  # soll: eine Probe je Konto und Abstand
  ('K41 Eine abgewiesene Probe verlängert die Wartezeit', ED, _BREMSE_VERLAENGERT),  # soll: eine Probe je Konto und Abstand
  ('K42 Die Bremse gilt für alle Konten zusammen', ED, _BREMSE_FUER_ALLE),  # soll: eine Probe je Konto und Abstand
  ('K43 Die Liste der Geräte nennt die Adresse', ED, _LISTE_MIT_ADRESSE),  # soll: die Liste der Geräte nennt Kennung und Datum
  ('K44 Das Ausschalten löscht ohne das Konto am Befehl', ED, _LOESCHT_OHNE_KONTO),  # soll: ausgeschaltet werden nur EIGENE Geräte
  ('K45 Das Ausschalten liest die Geräte aller Konten', ED, _LIEST_ALLE),  # soll: ausgeschaltet werden nur EIGENE Geräte
  ('K46 Die Höchstzahl wird ohne Sperre gezählt', ED, _OHNE_SPERRE),  # soll: die Höchstzahl wird hinter der Sperre des Kontos gezählt
  ('K47 Die Sperre kommt erst nach dem Zählen', ED, _SPERRE_NACH_DEM_ZAEHLEN),  # soll: die Höchstzahl wird hinter der Sperre des Kontos gezählt
  ('K48 Die Probe fragt nicht zuerst nach den Elternrechten', RP, _NICHT_ZUERST),  # soll: jede Schnittstelle fragt zuerst, ob das Konto Elternrechte hat
  ('K49 Das Konto kommt aus der Anfrage', RO, _KONTO_AUS_ANFRAGE),  # soll: das Konto kommt aus der Anmeldung
  ('K50 Die Geräte gehen nur bei reinen Eltern-Konten', LK, _NUR_REINE_ELTERN),  # soll: mit dem letzten Kind gehen die Geräte
  ('K51 Die Geräte gehen, obwohl noch ein Kind am Zugang hängt', LK, _AUCH_MIT_KIND),  # soll: mit dem letzten Kind gehen die Geräte
  ('K52 Die Geräte bleiben, wenn der Zugang fällt', LK, _GERAETE_BLEIBEN),  # soll: mit dem letzten Kind gehen die Geräte
  ('K53 Der Tageslauf löscht jedes Gerät des Trägers', LK, _LAUF_ALLE),  # soll: der Tageslauf lässt die Geräte der Konten stehen
  ('K54 Der Tageslauf löscht über den Träger hinaus', LK, _LAUF_UEBER_TRAEGER),  # soll: der Tageslauf lässt die Geräte der Konten stehen
  ('K55 Der Tageslauf fragt nicht, ob es das Konto noch gibt', LK, _LAUF_OHNE_VORHANDEN),  # soll: der Tageslauf lässt die Geräte der Konten stehen
  ('K56 Der Tageslauf löscht kein Gerät', LK, _LAUF_NICHTS),  # soll: der Tageslauf lässt die Geräte der Konten stehen
  ('K57 Der Tageslauf nimmt die Verknüpfungen aller Träger', LK, _LAUF_ALLE_VERKNUEPFUNGEN),  # soll: der Tageslauf lässt die Geräte der Konten stehen
  ('K58 Die Auskunft nennt die Adresse des Geräts', LK, _AUSKUNFT_MIT_ADRESSE),  # soll: die Auskunft zu einem Kind nennt das Datum eines Geräts
  ('K59 Die Zahl im Bericht des Tageslaufs hat keinen Namen', KF, _OHNE_NAMEN_IM_BERICHT),  # soll: die Bedienoberfläche der Leitung nennt die Zahl
  ('K60 Der Text der Probe ist zu lang für einen Sperrbildschirm', ET, _PROBE_ZU_LANG),  # soll: der Text der Probe passt auf einen Sperrbildschirm
]

ETK = [
  ('K81 Die Geräte stehen nicht in der Liste der aufgeräumten Modelle', LK, [("  'KitaElterngeraet',\n  'KindEinwilligung',", "  'KindEinwilligung',")]),  # soll: jedes Modell des Katalogs wird vom Aufräumen behandelt
  ('K82 Für die Geräte gibt es keinen Leser der Auskunft', LK, [("  KitaElterngeraet: async id => {", "  KitaElterngeraetX: async id => {")]),  # soll: jedes Modell des Katalogs hat einen Leser für die Auskunft
  ('K83 Geht ein Träger, bleiben die Geräte liegen', LK, [("    entfernt.KitaElterngeraet = (await db.kitaElterngeraet.deleteMany({ where: { customerId } })).count\n", "")]),  # soll: löscht jedes davon
  ('K84 Der Tageslauf fasst die Geräte nicht an', LK, [("    bericht.geraeteGeloescht = (await db.kitaElterngeraet.deleteMany({", "    bericht.geraeteGeloescht = (await db.kitaElterngeraet.findMany({")]),  # soll: und der Lauf fasst jedes genannte Modell wirklich an
  ('K85 Für die Geräte ist keine Frist geprüft', FP, [("    id: 'kind_geraete',", "    id: 'kind_geraeteX',")]),  # soll: lässt keine Datenart der Kinder ungeprüft
  ('K86 Die Geräte haben im Verzeichnis keinen Zweck', VZ, [("  geraete: {\n    zweck:", "  geraeteX: {\n    zweck:")]),  # soll: gibt jeder Tätigkeit Zweck und Rechtsgrundlage
  ('K87 Das Feld der Auskunft hat keinen Namen', AW, _FELD_OHNE_NAMEN),  # soll: jedes Feld jedes Abschnitts hat einen Namen
  ('K88 Der Text der Probe duzt', ET, _PROBE_DUZT),  # soll: Probe aufs Telefon: kein „du", kein „ihr"
  ('K89 Die Probe nimmt einen Namen entgegen', ET, _PROBE_MIT_NAMEN),  # soll: was aufs Telefon oder an die Leitung geht, nimmt gar keinen Namen entgegen
]

AT = [
  ('K101 Lesen ohne Anmeldung', RO, _ohne_anmeldung(_LESEN)),  # soll: Lesen: ohne Anmeldung 401
  ('K102 Einschalten ohne Anmeldung', RO, _ohne_anmeldung(_EINSCHALTEN)),  # soll: Einschalten: ohne Anmeldung 401
  ('K103 Ausschalten ohne Anmeldung', RO, _ohne_anmeldung(_AUSSCHALTEN)),  # soll: Ausschalten: ohne Anmeldung 401
  ('K104 Probe ohne Anmeldung', RP, _ohne_anmeldung(_EINSCHALTEN)),  # soll: Probe: ohne Anmeldung 401
  ('K105 Lesen: Anmelden genügt', RO, _nur_angemeldet(_LESEN)),  # soll: Lesen: die Leitung bekommt 403
  ('K106 Einschalten: Anmelden genügt', RO, _nur_angemeldet(_EINSCHALTEN)),  # soll: Einschalten: die Leitung bekommt 403
  ('K107 Ausschalten: Anmelden genügt', RO, _nur_angemeldet(_AUSSCHALTEN)),  # soll: Ausschalten: die Leitung bekommt 403
  ('K108 Probe: Anmelden genügt', RP, _nur_angemeldet(_EINSCHALTEN)),  # soll: Probe: die Leitung bekommt 403
  ('K109 Die Schranke der Eltern fragt nicht nach der Edition', EZ, _OHNE_EDITION),  # soll: Lesen: ohne Kita-Edition bekommt auch eine Mutter 403
  ('K110 Das Konto kommt aus der Anfrage', RO, _KONTO_AUS_ANFRAGE),  # soll: Die Zeile gehört dem Konto der SITZUNG
  ('K111 Der Träger kommt aus der Anfrage', RO, _TRAEGER_AUS_ANFRAGE),  # soll: Die Zeile gehört dem Konto der SITZUNG
  ('K112 Die Antwort trägt Adresse und Schlüssel', RO, _ANTWORT_MIT_ADRESSE),  # soll: Einschalten antwortet mit der Kennung des Geräts und der Liste
  ('K113 Die Kennung ist das Ende der Adresse', RO, _KENNUNG_IST_ADRESSE),  # soll: Die Kennung ist die, die sich aus der Adresse errechnet
  ('K114 Die Kennung ist nur halb so lang', EP, _KENNUNG_KURZ),  # soll: Die Kennung ist die, die sich aus der Adresse errechnet
  ('K115 Die Liste der Geräte nennt die Adresse', ED, _LISTE_MIT_ADRESSE),  # soll: In der Liste steht je Gerät die Kennung und seit wann
  ('K116 Das Einschalten steht nicht im Protokoll', RO, _NIE_SPUR),  # soll: Das Einschalten steht EINMAL im Protokoll
  ('K117 Dasselbe Gerät gilt jedes Mal als neu', ED, _NIE_DASSELBE),  # soll: Dasselbe Gerät noch einmal
  ('K118 Jedes Einschalten steht im Protokoll, auch das wiederholte', RO, _IMMER_SPUR),  # soll: … und keine zweite Zeile im Protokoll
  ('K119 Erneuerte Schlüssel werden nicht übernommen', ED, _ALTE_SCHLUESSEL),  # soll: Erneuert der Browser seine Schlüssel, gelten die neuen
  ('K120 Die Liste steht verkehrt herum', ED, _LISTE_UMGEDREHT),  # soll: Ein zweites Gerät steht hinter dem ersten
  ('K121 Ein fehlender Rumpf wird nicht abgewiesen', EP, _OHNE_RUMPF),  # soll: Unvollständig — gar nichts
  ('K122 Eine Adresse, die kein Text ist, gilt als fremder Dienst', EP, _ADRESSE_KEIN_TEXT),  # soll: Unvollständig — eine Adresse, die kein Text ist
  ('K123 Fehlende Schlüssel werden nicht abgewiesen', EP, _OHNE_KEYS),  # soll: Unvollständig — keine Schlüssel
  ('K124 Schlüssel, die kein Text sind, werden nicht abgewiesen', EP, _KEIN_TEXT),  # soll: Unvollständig — ein Schlüssel fehlt
  ('K125 Der Schlüssel des Geräts wird nicht geprüft', EP, _P256DH_UNGEPRUEFT),  # soll: Unvollständig — ein zu kurzer Schlüssel
  ('K126 Der Schlüssel muss nicht mit B beginnen', EP, _OHNE_B),  # soll: Unvollständig — ein Schlüssel, der kein Punkt der Kurve sein kann
  ('K127 Das Geheimnis wird nicht geprüft', EP, _AUTH_UNGEPRUEFT),  # soll: Unvollständig — ein zu kurzes Geheimnis
  ('K128 Im Geheimnis sind alle Zeichen erlaubt', EP, _AUTH_ALLES),  # soll: Unvollständig — ein Geheimnis mit fremden Zeichen
  ('K129 Jeder Rechner gilt als Push-Dienst', EP, _JEDER_RECHNER),  # soll: Kein bekannter Dienst — ein unbekannter Dienst
  ('K130 Auch ohne Verschlüsselung', EP, _OHNE_HTTPS),  # soll: Kein bekannter Dienst — ohne Verschlüsselung
  ('K131 Ein Name, der nur so anfängt', EP, _FAENGT_SO_AN),  # soll: Kein bekannter Dienst — ein Name, der nur so anfängt
  ('K132 Ein Name, der nur so aufhört', EP, _HOERT_SO_AUF),  # soll: Kein bekannter Dienst — ein Name, der nur so aufhört: 400
  ('K133 Rechner unterhalb des Namens gelten bei jedem Dienst', EP, _UEBERALL_UNTERHALB),  # soll: Kein bekannter Dienst — eine Unterdomäne, wo keine vorgesehen ist
  ('K134 Unterhalb eines Dienstes: das Ende des Namens genügt, ohne den Punkt davor', EP, _ENDE_OHNE_PUNKT),  # soll: Kein bekannter Dienst — ein Name, der nur so aufhört (Apple)
  ('K135 Auch mit Zugangsdaten in der Adresse', EP, _MIT_BENUTZER),  # soll: Kein bekannter Dienst — mit Benutzer davor
  ('K136 Auch mit eigenem Port', EP, _MIT_PORT),  # soll: Kein bekannter Dienst — mit eigenem Port
  ('K137 Die Adresse muss nicht in ihrer Grundform dastehen', EP, _OHNE_GRUNDFORM),  # soll: Kein bekannter Dienst — großgeschrieben
  ('K138 Auch eine überlange Adresse', EP, _UEBERLANG),  # soll: Kein bekannter Dienst — länger als erlaubt
  ('K139 Was sich nicht als Adresse lesen lässt, geht durch', EP, _UNLESBAR_GEHT),  # soll: Kein bekannter Dienst — keine Adresse
  ('K140 Es gibt keine Höchstzahl', ED, _OHNE_GRENZE),  # soll: Ein sechstes wird abgelehnt
  ('K141 Die Höchstzahl ist eines mehr', ED, _EINES_MEHR),  # soll: Ein sechstes wird abgelehnt
  ('K142 An der Höchstzahl darf auch ein bekanntes Gerät nichts mehr', ED, _GRENZE_ZUERST),  # soll: Ein Gerät, das schon dabei ist, darf seine Schlüssel auch dann erneuern
  ('K143 Das Ausschalten steht nicht im Protokoll', RO, _AUS_OHNE_SPUR),  # soll: … und das steht im Protokoll
  ('K144 Die Höchstzahl wird ohne Sperre gezählt', ED, _OHNE_SPERRE),  # soll: Zwölf Geräte im selben Augenblick
  ('K145 Beim Wechsel bleiben die Schlüssel des alten Kontos', ED, _WECHSEL_ALTE_SCHLUESSEL),  # soll: Schaltet ein anderes Konto dasselbe Gerät ein, wechselt die Zeile
  ('K146 Beim Wechsel bleibt das alte Datum', ED, _WECHSEL_ALTES_DATUM),  # soll: … für das neue Konto ist es seit JETZT eingeschaltet
  ('K147 Der Wechsel steht nicht im Protokoll', ED, _WECHSEL_OHNE_SPUR),  # soll: … und das steht beim neuen Konto im Protokoll
  ('K148 Die Höchstzahl gilt nur für neue Geräte, nicht für übernommene', ED, _GRENZE_NUR_NEUE),  # soll: Wer schon fünf Geräte hat, übernimmt auch so keines
  ('K149 Jede Angabe gilt als Kennung', RO, _KENNUNG_UNGEPRUEFT),  # soll: Ausschalten mit einer Kennung, die keine ist
  ('K150 Eine Kennung darf auch großgeschrieben sein', EP, _KENNUNG_GROSS),  # soll: Ausschalten mit einer großgeschriebenen Kennung
  ('K151 Auch wo nichts ausgeschaltet wurde, steht es im Protokoll', RO, _SPUR_AUCH_BEI_NULL),  # soll: Wo nichts ausgeschaltet wurde, steht auch nichts im Protokoll
  ('K152 Das Ausschalten liest und löscht ohne das Konto', ED, _LIEST_ALLE + _LOESCHT_OHNE_KONTO),  # soll: „Alle ausschalten" nimmt dem Vater alle fünf
  ('K153 Im Protokoll fehlt die Zahl', RO, _SPUR_OHNE_ZAHL),  # soll: … und das steht im Protokoll, mit der Zahl
  ('K154 „alle" gilt bei jedem Wert', RO, _ALLE_BEI_JEDEM_WERT),  # soll: Ausschalten mit „alle" als Wort
  ('K155 „alle" gilt schon ohne Angabe', RO, _ALLE_OHNE_ANGABE),  # soll: Ausschalten ohne Angabe
  ('K156 Die Probe nennt das Konto', RP, _PROBE_MIT_KONTO),  # soll: Die Probe antwortet mit vier Angaben
  ('K157 Die Probe zählt die Geräte aller Konten', ED, _ALLE_GERAETE),  # soll: Sie zählt die Geräte des EIGENEN Kontos
  ('K158 Ohne Schlüssel gilt jedes Gerät als angenommen', ED, _ZAEHLT_ANGENOMMEN),  # soll: Angenommen hat keines
  ('K159 Die Probe sagt immer „eingerichtet"', RP, _IMMER_EINGERICHTET),  # soll: „eingerichtet" sagt, ob der Server Schlüssel hat
  ('K160 Die Probe hat keine Bremse', ED, _OHNE_BREMSE),  # soll: Gleich noch einmal: 429
  ('K161 Die Geräte gehen, obwohl noch ein Kind am Zugang hängt', LK, _AUCH_MIT_KIND),  # soll: Der Vater verliert den Zugang zu EINEM seiner zwei Kinder
  ('K162 Die Geräte bleiben, wenn der Zugang fällt', LK, _GERAETE_BLEIBEN),  # soll: Mit dem zweiten Kind geht das Gerät sofort
  ('K163 Die Geräte gehen nur bei reinen Eltern-Konten', LK, _NUR_REINE_ELTERN),  # soll: Auch das Gerät der Mitarbeiterin geht
  ('K164 Der Widerruf eines Kontakts löst den Zugang nicht', KT, _WIDERRUF_LOEST_NICHT),  # soll: Auch wenn die Leitung den Kontakt widerruft, gehen die Geräte mit
  ('K165 Der Tageslauf löscht jedes Gerät des Trägers', LK, _LAUF_ALLE),  # soll: Der Lauf lässt das Gerät der Mutter stehen
  ('K166 Der Tageslauf löscht über den Träger hinaus', LK, _LAUF_UEBER_TRAEGER),  # soll: Beim anderen Träger rührt der Lauf nichts an
  ('K167 Der Tageslauf löscht kein Gerät', LK, _LAUF_NICHTS),  # soll: Der Lauf entfernt die Geräte, an deren Zugang kein Kind hängt
  ('K168 Der Tageslauf fragt nicht, ob es das Konto noch gibt', LK, _LAUF_OHNE_VORHANDEN),  # soll: … und das eines Kontos, das es nicht mehr gibt
  ('K169 Der Bericht des Tageslaufs zählt falsch', LK, _LAUF_ZAHL),  # soll: Im Bericht steht die Zahl: vier
  ('K170 Eine Probe ohne Schlüssel räumt die Geräte weg', ED, _PROBE_RAEUMT),  # soll: Die Geräte stehen danach noch da
  ('K171 Die Bremse der Probe gilt für alle Konten zusammen', ED, _BREMSE_FUER_ALLE),  # soll: Ein anderes Konto darf im selben Augenblick
  ('K172 Die Auskunft nennt die Adresse des Geräts', LK, _AUSKUNFT_MIT_ADRESSE),  # soll: Je Gerät steht EINE Angabe da
  ('K173 Die Auskunft nennt die Geräte aller Konten', LK, _AUSKUNFT_ALLE),  # soll: Die Auskunft für Anna nennt die Geräte BEIDER Eltern
  ('K174 Die Auskunft nennt nur die Geräte eines Elternteils', LK, _AUSKUNFT_NUR_EINES),  # soll: Die Auskunft für Anna nennt die Geräte BEIDER Eltern
  ('K175 Das Feld der Auskunft hat keinen Namen', AW, _FELD_OHNE_NAMEN),  # soll: Je Gerät steht EINE Angabe da
  ('K176 Die Auskunft steht verkehrt herum', LK, _AUSKUNFT_UMGEDREHT),  # soll: … in Worten und in der Zeit des Betriebs, das ältere zuerst
]

LOESCHT_MEHR = {'K34', 'K44', 'K51', 'K53', 'K54', 'K152', 'K154', 'K155', 'K161', 'K165', 'K166', 'K170'}

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
_TESTS = 'src/lib/__tests__/'
RUNDEN = {
  'etm': (['npx', 'vitest', 'run', _TESTS + 'kita-elternpush.test.ts'], ETM, {}, 'modul'),
  'etk': (['npx', 'vitest', 'run', _TESTS + 'kita-loeschkonzept.test.ts', _TESTS + 'kita-elterntexte.test.ts', _TESTS + 'kita-auskunftsworte.test.ts',
           _TESTS + 'dsgvo-fristenpruefung.test.ts', _TESTS + 'dsgvo-verzeichnis.test.ts'], ETK, {}, 'modul'),
  'at': (['node', '--env-file=.env', 'pruefungen/at-kita-eltern-push.mjs'], AT, _SOFORT, 'lauf'),
}
