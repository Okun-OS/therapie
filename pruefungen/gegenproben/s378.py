# -*- coding: utf-8 -*-
"""§378 Die Gegenproben zum „Anschluss der Ereignisse" — eingebunden von `laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Tests oder Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen
Grund ist nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Zwei Runden:
  · `evm` an den Tests und Wächtern (`kita-elternversand.test.ts`, `kita-elterntexte.test.ts`) — J01–J53
  · `aov` an der Schnittstelle, die es schon gab (`ao-kita-elternpost`): Sie soll merken, wenn der umgestellte
    Stapelversand nicht mehr zählt, was er zählte — J61, J62; braucht den laufenden Server

WAS HIER NICHT STEHT, UND WARUM
An keiner Schnittstelle lässt sich beobachten, dass ein Hinweis aufs Telefon hinausgeht: Die Zahl der Geräte steht
mit Absicht in keiner Antwort (wer eine Nachricht auslöst, soll nicht erfahren, ob der andere Mitteilungen
eingeschaltet hat), und ohne die Schlüssel des Servers geht in keiner Umgebung, in der diese Runden laufen, etwas
hinaus. Bewiesen ist deshalb an zwei Stellen: am Weg selbst, mit Wegen aus Pappe (J01–J18), und am Quelltext, dass
jede der neun Stellen ihn benutzt (J41–J52). Dazwischen liegt nichts, was ein Test ausführt.

`P23` in `s354.py` hält seit §378 den Stapelversand am neuen Ort fest; es läuft in seiner Runde `epm`.
"""

EV = 'src/lib/kita/elternversand.ts'
EP = 'src/lib/kita/elternpush.ts'
ED = 'src/lib/kita/elternpushdaten.ts'
ET = 'src/lib/kita/elterntexte.ts'
PO = 'src/lib/kita/elternpost.ts'
NL = 'src/lib/kita/nichterschienen-lauf.ts'

# ── Der Weg, jede E-Mail für sich ───────────────────────────────────────────
_LOS_EINZELN = "  hinweisLos(hinweis, konten.map(k => k.id), art)\n"
_MAIL = "    return einzeln(k.email, b.subject, b.text, b.options).catch(() => undefined)\n"
_FANGEN = '''  try {
    void weg(userIds, art).catch(() => 0)
  } catch {
    // Ein Weg, der schon beim Aufruf wirft: Auch das hält keine E-Mail auf.
  }
'''
# J53 gab zuerst das Ergebnis des Hinweises zurück — und wartete damit auch auf ihn. Das waren zwei Fehler in einem,
# und gefunden wurde der andere. Jetzt kommt eine Zahl zurück, ohne dass auf etwas gewartet wird.
_EINZELN_ENDE = _MAIL + "  }))\n}\n"
_EINZELN_GIBT_ZAHL = _MAIL + "  }))\n  return konten.length as unknown as void\n}\n"

# ── Der Weg, als Stapel ─────────────────────────────────────────────────────
_LOS_STAPEL = "  hinweisLos(hinweis, konten.map(k => k.userId), art)\n"
_STAPEL = "  return gesammelt(konten.map(k => ({ to: k.email, ...brief(k) })))\n"
_STAPEL_GIBT_GERAETE = "  await gesammelt(konten.map(k => ({ to: k.email, ...brief(k) })))\n  return hinweis(konten.map(k => k.userId), art)\n"

# ── Die Tabelle der Anlässe ─────────────────────────────────────────────────
_NICHT_DA = "  nicht_erschienen: { nachricht: nichtErschienenAufsTelefon(), url: '/eltern', ttlSekunden: HINWEIS_HEUTE_SEKUNDEN, dringend: true },"
_TERMIN = "  termin: { nachricht: terminAufsTelefon(), url: '/eltern/termine', ttlSekunden: HINWEIS_SONST_SEKUNDEN, dringend: false },"
_HEIMWEG = "  heimweg: { nachricht: heimwegAufsTelefon(), url: '/eltern', ttlSekunden: HINWEIS_SONST_SEKUNDEN, dringend: false },"

# ── Die neun Stellen ────────────────────────────────────────────────────────
_EINTRAGUNG = '''    postAnEltern(eltern, 'abholpersonen', () => ({
      subject: anEltern.titel, text: anEltern.text, options: { ctaUrl: `${basis}/eltern`, ctaLabel: 'Ansehen' },
    })),
'''
_EINTRAGUNG_VORBEI = "    ...eltern.map(k => sendEmail(k.email, anEltern.titel, anEltern.text, { ctaUrl: `${basis}/eltern`, ctaLabel: 'Ansehen' }).catch(() => undefined)),\n"
_RUECKNAHME = '''    postAnEltern(eltern, 'abholpersonen', () => ({
      subject: anEltern.titel, text: anEltern.text, options: { ctaUrl: `${r.basis}/eltern`, ctaLabel: 'Ansehen' },
    })),
'''
_RUECKNAHME_VORBEI = "    ...eltern.map(k => sendEmail(k.email, anEltern.titel, anEltern.text, { ctaUrl: `${r.basis}/eltern`, ctaLabel: 'Ansehen' }).catch(() => undefined)),\n"
_TERMIN_WEG = '''  const angenommen = await sammelpostAnEltern(empfaenger, 'termin', () => ({
    subject: n.titel, text: n.text,
    options: { ctaUrl: `${e.basis}/eltern/termine`, ctaLabel: 'Termine ansehen' },
  }))
'''
_TERMIN_VORBEI = '''  const angenommen = await sendEmails(empfaenger.map(x => ({
    to: x.email, subject: n.titel, text: n.text,
    options: { ctaUrl: `${e.basis}/eltern/termine`, ctaLabel: 'Termine ansehen' },
  })))
'''
_IMPORT_PO = "import { sendEmail } from '../email'\n"
_NICHT_DA_WEG = '''    await postAnEltern(konten, 'nicht_erschienen', () => ({
      subject: nachricht.titel, text: nachricht.text, options: { ctaUrl: `${basis}/eltern`, ctaLabel: 'Antworten' },
    }))
'''
_NICHT_DA_VORBEI = "    await Promise.all(konten.map(konto => sendEmail(konto.email, nachricht.titel, nachricht.text, { ctaUrl: `${basis}/eltern`, ctaLabel: 'Antworten' }).catch(() => undefined)))\n"
_IMPORT_NL = "import { postAnEltern } from './elternversand'\n"

EVM = [
  # Der Weg, jede E-Mail für sich
  ('J01 Der Hinweis geht an niemanden', EV, [(_LOS_EINZELN, "  hinweisLos(hinweis, [], art)\n")]),  # soll: der Hinweis geht EINMAL hinaus — an genau die Konten
  ('J02 Der Hinweis geht nur an das erste Konto', EV, [(_LOS_EINZELN, "  hinweisLos(hinweis, konten.slice(0, 1).map(k => k.id), art)\n")]),  # soll: der Hinweis geht EINMAL hinaus — an genau die Konten
  ('J03 Der Hinweis fällt weg', EV, [(_LOS_EINZELN, "")]),  # soll: der Hinweis geht EINMAL hinaus — an genau die Konten
  ('J04 Der Hinweis geht je Konto einzeln hinaus', EV, [(_LOS_EINZELN, "  for (const k of konten) hinweisLos(hinweis, [k.id], art)\n")]),  # soll: der Hinweis geht EINMAL hinaus — an genau die Konten
  ('J05 Der Hinweis trägt immer denselben Anlass', EV, [(_LOS_EINZELN, "  hinweisLos(hinweis, konten.map(k => k.id), 'abholpersonen')\n")]),  # soll: der Hinweis geht EINMAL hinaus — an genau die Konten
  ('J06 Ohne Konten geht trotzdem ein Hinweis hinaus', EV, [("  if (konten.length === 0) return\n", "")]),  # soll: ohne Konten geschieht nichts — keine E-Mail und auch kein Hinweis
  ('J07 Eine gescheiterte E-Mail hält alles auf', EV, [(_MAIL, "    return einzeln(k.email, b.subject, b.text, b.options)\n")]),  # soll: scheitert EINE E-Mail, geht die andere hinaus
  ('J08 Die Funktion wartet auf den Hinweis', EV, [(_LOS_EINZELN, "  await hinweis(konten.map(k => k.id), art).catch(() => 0)\n")]),  # soll: ein Push-Dienst, der NIE antwortet, hält nichts auf
  ('J09 Den Fehler des Hinweises fängt niemand', EV, [("    void weg(userIds, art).catch(() => 0)\n", "    void weg(userIds, art)\n")]),  # soll: scheitert der Hinweis, fängt der Weg den Fehler SELBST
  ('J10 Ein Weg, der beim Aufruf wirft, reißt die E-Mails mit', EV, [(_FANGEN, "  void weg(userIds, art).catch(() => 0)\n")]),  # soll: wirft der Weg des Hinweises schon beim Aufruf
  ('J11 Jeder bekommt den Brief des ersten Kontos', EV, [("    const b = brief(k)\n" + _MAIL, "    const b = brief(konten[0])\n" + _MAIL)]),  # soll: jedes Konto bekommt SEINE E-Mail
  ('J12 Der Knopf der E-Mail fällt weg', EV, [(_MAIL, "    return einzeln(k.email, b.subject, b.text).catch(() => undefined)\n")]),  # soll: jedes Konto bekommt SEINE E-Mail
  # Der Weg, als Stapel
  ('J13 Stapel: der Hinweis geht an die Adressen statt an die Konten', EV, [(_LOS_STAPEL, "  hinweisLos(hinweis, konten.map(k => k.email), art)\n")]),  # soll: mit ihrer Kennung und nicht mit ihrer Adresse
  ('J14 Stapel: der Hinweis fällt weg', EV, [(_LOS_STAPEL, "")]),  # soll: mit ihrer Kennung und nicht mit ihrer Adresse
  ('J15 Stapel: ohne Konten geht trotzdem etwas hinaus', EV, [("  if (konten.length === 0) return 0\n", "")]),  # soll: ohne Konten: null — und weder Stapel noch Hinweis
  ('J16 Stapel: zurück kommt die Zahl der Geräte', EV, [(_LOS_STAPEL + _STAPEL, _STAPEL_GIBT_GERAETE)]),  # soll: zurück kommt, wie viele E-MAILS der Versanddienst angenommen hat
  ('J17 Stapel: einzelne E-Mails statt des Stapels', EV, [(_STAPEL, "  await Promise.all(konten.map(k => { const b = brief(k); return (mit.einzeln ?? sendEmail)(k.email, b.subject, b.text, b.options) }))\n  return konten.length\n")]),  # soll: EIN Stapel mit einer Zeile je Konto
  ('J18 Stapel: die Funktion wartet auf den Hinweis', EV, [(_LOS_STAPEL, "  await hinweis(konten.map(k => k.userId), art).catch(() => 0)\n")]),  # soll: ein Push-Dienst, der NIE antwortet, hält den Stapel nicht auf
  # Die Tabelle der Anlässe und ihre Texte
  ('J21 Auch ein neuer Termin ist dringend', EP, [(_TERMIN, _TERMIN.replace("dringend: false", "dringend: true"))]),  # soll: dringend ist NUR die Frage nach einem Kind
  ('J22 „Nicht erschienen" ist nicht dringend', EP, [(_NICHT_DA, _NICHT_DA.replace("dringend: true", "dringend: false"))]),  # soll: dringend ist NUR die Frage nach einem Kind
  ('J23 „Nicht erschienen" hält einen Tag', EP, [(_NICHT_DA, _NICHT_DA.replace("HINWEIS_HEUTE_SEKUNDEN", "HINWEIS_SONST_SEKUNDEN"))]),  # soll: sie hält zwei Stunden — alles andere einen Tag
  ('J24 Aus zwei Stunden werden zwanzig', EP, [("export const HINWEIS_HEUTE_SEKUNDEN = 2 * 60 * 60", "export const HINWEIS_HEUTE_SEKUNDEN = 20 * 60 * 60")]),  # soll: sie hält zwei Stunden — alles andere einen Tag
  ('J25 Die Abstimmung führt zu den Terminen', EP, [("url: '/eltern/abstimmungen'", "url: '/eltern/termine'")]),  # soll: das Antippen führt dorthin, wohin auch der Knopf der E-Mail führt
  ('J26 Ein Ziel außerhalb des Bereichs der Eltern', EP, [(_HEIMWEG, _HEIMWEG.replace("url: '/eltern'", "url: '/admin/kita'"))]),  # soll: es sind sechs, und jeder hat Titel, Text und ein Ziel im Bereich der Eltern
  ('J27 Zwei Anlässe teilen sich einen Text', EP, [("  teilnahme: { nachricht: teilnahmeAufsTelefon(),", "  teilnahme: { nachricht: terminAufsTelefon(),")]),  # soll: sechs verschiedene Titel
  ('J28 Auf dem Sperrbildschirm steht, dass ein Kind nicht erschienen ist', ET, [("    titel: 'Eine Frage zu heute',", "    titel: 'Ihr Kind ist nicht erschienen',")]),  # soll: steht NICHT auf dem Sperrbildschirm
  ('J29 Ein Hinweis nimmt einen Vornamen entgegen', ET, [("export function heimwegAufsTelefon(): Nachricht {", "export function heimwegAufsTelefon(vorname?: string): Nachricht {")]),  # soll: nimmt gar keinen Namen entgegen
  ('J30 Ein Hinweis duzt', ET, [("    text: 'Ihre Einrichtung bittet um Ihre Stimme. Worum es geht, lesen Sie nach dem Anmelden.',", "    text: 'Die Einrichtung bittet um deine Stimme. Worum es geht, lesen Sie nach dem Anmelden.',")]),  # soll: Telefon: Abstimmung: kein „du"
  ('J31 Ein Hinweis ruft', ET, [("    text: 'Zum Heimweg gibt es etwas Neues. Was, lesen Sie nach dem Anmelden.',", "    text: 'Zum Heimweg gibt es etwas Neues! Was, lesen Sie nach dem Anmelden.',")]),  # soll: kein Ausrufezeichen
  ('J32 Ein Hinweis sagt nicht, wo das Übrige steht', ET, [("    text: 'Bei den Abholpersonen hat sich etwas geändert. Was, lesen Sie nach dem Anmelden.',", "    text: 'Bei den Abholpersonen hat sich etwas geändert.',")]),  # soll: jeder Hinweis sagt, wo das Übrige steht
  # Der Hinweis zu einem Anlass
  ('J33 Die Haltbarkeit kommt nicht aus der Tabelle', ED, [("{ ttlSekunden: h.ttlSekunden, dringend: h.dringend }, mit)", "{ ttlSekunden: 3600, dringend: h.dringend }, mit)")]),  # soll: nicht_erschienen: Titel, Text und Ziel kommen aus der Tabelle
  ('J34 Die Dringlichkeit kommt nicht aus der Tabelle', ED, [("{ ttlSekunden: h.ttlSekunden, dringend: h.dringend }, mit)", "{ ttlSekunden: h.ttlSekunden, dringend: false }, mit)")]),  # soll: nicht_erschienen: Titel, Text und Ziel kommen aus der Tabelle
  ('J35 Das Ziel kommt nicht aus der Tabelle', ED, [("text: h.nachricht.text, url: h.url },", "text: h.nachricht.text, url: '/eltern' },")]),  # soll: termin: Titel, Text und Ziel kommen aus der Tabelle
  ('J36 Zurück kommt, wie viele der Dienst angenommen hat', ED, [("  return versand.geraete\n", "  return versand.angenommen\n")]),  # soll: die Zahl der GERÄTE, nicht die der angenommenen Hinweise
  ('J37 Der Titel kommt nicht aus der Tabelle', ED, [("{ titel: h.nachricht.titel, text: h.nachricht.text,", "{ titel: 'Eltern-Zugang', text: h.nachricht.text,")]),  # soll: nicht_erschienen: Titel, Text und Ziel kommen aus der Tabelle
  # Die neun Stellen
  ('J41 Die Eintragung schreibt den Eltern am Weg vorbei', PO, [(_EINTRAGUNG, _EINTRAGUNG_VORBEI)]),  # soll: eintragungMelden: genau EIN Aufruf des Wegs
  ('J42 Die Bestätigung trägt den Anlass „heimweg"', PO, [("  await postAnEltern(eltern, 'abholpersonen', () => ({", "  await postAnEltern(eltern, 'heimweg', () => ({")]),  # soll: bestaetigungMelden: genau EIN Aufruf des Wegs
  ('J43 Die Rücknahme schreibt den Eltern am Weg vorbei', PO, [(_RUECKNAHME, _RUECKNAHME_VORBEI)]),  # soll: ruecknahmeMelden: genau EIN Aufruf des Wegs
  ('J44 Die Erklärung ruft den Weg mit einer anderen Liste', PO, [("    postAnEltern(eltern, 'heimweg', () => ({", "    postAnEltern(leitung.map(k => ({ id: k.email, email: k.email })), 'heimweg', () => ({")]),  # soll: erklaerungMelden: genau EIN Aufruf des Wegs
  ('J45 Die Entscheidung trägt den Anlass „abholpersonen"', PO, [("  await postAnEltern(eltern, 'heimweg', () => ({", "  await postAnEltern(eltern, 'abholpersonen', () => ({")]),  # soll: entscheidungMelden: genau EIN Aufruf des Wegs
  ('J46 Der Termin geht am Weg vorbei: Stapel ohne Hinweis', PO, [(_TERMIN_WEG, _TERMIN_VORBEI), (_IMPORT_PO, "import { sendEmail, sendEmails } from '../email'\n")]),  # soll: terminMelden: genau EIN Aufruf des Wegs
  ('J47 Die Abstimmung trägt den Anlass „termin"', PO, [("sammelpostAnEltern(empfaenger, 'abstimmung', ", "sammelpostAnEltern(empfaenger, 'termin', ")]),  # soll: abstimmungMelden: genau EIN Aufruf des Wegs
  ('J48 Die Teilnehmerliste trägt den Anlass „termin"', PO, [("sammelpostAnEltern(empfaenger, 'teilnahme', ", "sammelpostAnEltern(empfaenger, 'termin', ")]),  # soll: teilnahmeMelden: genau EIN Aufruf des Wegs
  ('J49 Ein Versand an Eltern steht neben dem Weg', PO, [("  const n = bestaetigungAnEltern(kind.vorname)\n", "  const n = bestaetigungAnEltern(kind.vorname)\n  await Promise.all(eltern.map(k => sendEmail(k.email, n.titel, n.text).catch(() => undefined)))\n")]),  # soll: an Eltern schreibt in dieser Datei nichts mehr am Weg vorbei
  ('J50 „Nicht erschienen" schreibt den Eltern am Weg vorbei', NL, [(_NICHT_DA_WEG, _NICHT_DA_VORBEI), (_IMPORT_NL, _IMPORT_NL + "import { sendEmail } from '../email'\n")]),  # soll: die Nachricht an Eltern geht über den Weg
  ('J51 „Nicht erschienen" trägt den Anlass „abholpersonen"', NL, [("await postAnEltern(konten, 'nicht_erschienen', ", "await postAnEltern(konten, 'abholpersonen', ")]),  # soll: die Nachricht an Eltern geht über den Weg
  ('J52 Die Nachricht geht hinaus, auch wenn die Einrichtung sie ausgeschaltet hat', NL, [("    if (!regel.elternBenachrichtigen) continue\n", "")]),  # soll: Der Aufruf steht HINTER der Frage danach
  ('J53 Aus dem einzelnen Weg kommt eine Zahl zurück', EV, [(_EINZELN_ENDE, _EINZELN_GIBT_ZAHL)]),  # soll: zurück kommt nichts — auch nicht die Zahl der Geräte
]

AOV = [
  ('J61 Der Stapel geht nicht mehr hinaus', EV, [(_STAPEL, "  return 0\n")]),  # soll: DREI Konten bekommen eine Nachricht
  ('J62 Der Weg zählt die Geräte statt der E-Mails', EV, [(_LOS_STAPEL + _STAPEL, _STAPEL_GIBT_GERAETE)]),  # soll: DREI Konten bekommen eine Nachricht
]

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
_TESTS = 'src/lib/__tests__/'
RUNDEN = {
  'evm': (['npx', 'vitest', 'run', _TESTS + 'kita-elternversand.test.ts', _TESTS + 'kita-elterntexte.test.ts'], EVM, {}, 'modul'),
  'aov': (['node', '--env-file=.env', 'pruefungen/ao-kita-elternpost.mjs'], AOV, _SOFORT, 'lauf'),
}
