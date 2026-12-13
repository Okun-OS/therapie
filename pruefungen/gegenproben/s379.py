# -*- coding: utf-8 -*-
"""§379 Die Gegenproben zur Seite, auf der Eltern die Mitteilungen aufs Telefon einschalten — eingebunden von
`laeufer.py`.

Jede Zeile: (Kennung und was der eingebaute Fehler tut, Datei, Liste von Paaren „alt → neu"). Dahinter steht als
Kommentar ein Stück vom Namen des Tests oder Checks, an dem der Fehler auffallen SOLL — gefunden aus dem falschen
Grund ist nicht gefunden. Die Kennung steht in `STAND.md`; sie bleibt.

Zwei Runden:
  · `emm` an den Regeln und Wächtern (`kita-elternmitteilung.test.ts`) — C01–C70
  · `emb` im Browser (`browser/kita-eltern-mitteilungen`) — C71–C99; braucht den laufenden Server

C77 WURDE IM ERSTEN DURCHGANG NICHT GEFUNDEN — und in zwei Wiederholungen doch. Die Erklärung, die dazu passt: Im
Entwicklungsmodus liest React den Stand beim Einhängen zweimal; kam die zweite Auskunft NACH dem Antippen an, sah
die Seite die Sperre des Browsers auch ohne die Zeile, die C77 herausnimmt. Bewiesen ist das nicht — das Protokoll
des einen Laufs habe ich mit der Wiederholung überschrieben, bevor ich es gelesen hatte. Seitdem sind die Knöpfe
gesperrt, solange die Seite liest (C57, C58, C80, C82), und der Check zu C77 verlangt, dass zwischen dem Antippen und
dem Blick auf die Karte nicht neu gelesen wurde.

Dass eine Auskunft im Entwicklungsmodus nach dem Antippen ankommen KANN, ist seitdem beobachtet: Ohne die Sperre (C80)
zählte dieser Check über das Antippen hinweg eine Abfrage mehr (7 → 8). Dass es beim ersten Durchgang von C77 so war,
ist damit wahrscheinlich, nicht bewiesen.

WAS HIER NICHT STEHT, UND WARUM
  · Dass auf einem Telefon etwas ankommt: In keiner Umgebung, in der diese Runden laufen, hat der Server Schlüssel;
    der Mitteilungsdienst ist im Browser nachgestellt.
  · Das Auffüllen des Schlüssels mit „=" (`schluesselBytes`): `atob` nimmt die Folge auch ohne an — ein Fehler dort
    fiele an keinem Test auf. Es steht da, weil es die übliche Form ist, nicht, weil es bewiesen wäre.
  · Die verpackte App (`TEXT_APP`) und das iPad: nur an den Regeln (C20, C41, C42), nicht im Browser.
"""

EM = 'src/lib/kita/elternmitteilung.ts'
EG = 'src/lib/eltern-geraet.ts'
SE = 'src/components/eltern/ElternMitteilungen.tsx'
PG = 'src/app/eltern/(bereich)/page.tsx'
AC = 'src/lib/auth-context.tsx'

# ── Die Sicht ───────────────────────────────────────────────────────────────
_DIESES = "s.geraete.find(x => x.kennung === g.eigeneKennung) ?? null : null"
_AN_ZUERST = '''  const art: Art = dieses ? 'an'
    : !s.eingerichtet || !s.schluessel ? 'nicht_eingerichtet'
'''
_AN_DANACH = '''  const art: Art = !s.eingerichtet || !s.schluessel ? 'nicht_eingerichtet'
    : dieses ? 'an'
'''
_OHNE_SCHLUESSEL = "    : !s.eingerichtet || !s.schluessel ? 'nicht_eingerichtet'\n"
_KANN_VOR_GESPERRT = '''      : !g.kann ? 'kann_nicht'
        : g.erlaubnis === 'denied' ? 'gesperrt'
'''
_GESPERRT_VOR_KANN = '''      : g.erlaubnis === 'denied' ? 'gesperrt'
        : !g.kann ? 'kann_nicht'
'''
_EINGERICHTET_VOR_KANN = '''    : !s.eingerichtet || !s.schluessel ? 'nicht_eingerichtet'
      : !g.kann ? 'kann_nicht'
'''
_KANN_VOR_EINGERICHTET = '''    : !g.kann ? 'kann_nicht'
      : !s.eingerichtet || !s.schluessel ? 'nicht_eingerichtet'
'''
_EINLADUNG = "    einladung: art === 'aus' && !spaeter,\n"
_KARTE = "    karte: art !== 'nicht_eingerichtet' || s.geraete.length > 0,\n"
_EINSCHALTBAR = "    einschaltbar: art === 'aus',\n"
_PROBE = "    probe: art === 'an' && !stumm,\n"
_STUMM = "    serverStumm: stumm && art === 'an',\n"
_ZONE = "{ timeZone: 'Europe/Berlin', day:"
_GLEICH = "  return a.length === soll.length && a.every((z, i) => z === soll[i])\n"
_LEER_BEI_UNSINN = '''  } catch {
    return new Uint8Array(0)
  }
'''
_WIRFT_BEI_UNSINN = '''  } catch (fehler) {
    throw fehler
  }
'''
_KEINES_SCHLECHT = '''      gut: false,
    }
  }
'''
_KEINES_GUT = '''      gut: true,
    }
  }
'''
_TEILWEISE = "  if (a.angenommen < a.geraete) return { text: `Die Probe ist an ${a.angenommen} von ${a.geraete} Geräten unterwegs.${danach}`, gut: true }\n"
_EINES = "(a.geraete === 1 ? 'Die Probe ist unterwegs.' : `Die Probe ist an ${a.geraete} Geräte unterwegs.`)"

# ── Das Abmelden ────────────────────────────────────────────────────────────
_OHNE_KENNUNG = "  if (!kennung) return\n"
_ABMELDEN_BEIM_DIENST = _OHNE_KENNUNG + "  void navigator.serviceWorker?.ready.then(r => r.pushManager.getSubscription()).then(a => a?.unsubscribe())\n"
_ERST_GERAET = '''    Promise.all([pushAbmelden(), elternGeraetAbmelden()]).finally(() => {
      fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    })
'''
_ERST_SITZUNG = '''    fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    void Promise.all([pushAbmelden(), elternGeraetAbmelden()])
'''

# ── Die Seite ───────────────────────────────────────────────────────────────
_FRAGE = "      const erlaubnis = await Notification.requestPermission()\n"
_SERVER = '''      // §3, Schritt 3.
      const r = await fetch('/api/eltern/push', { method: 'POST', headers: JSON_KOPF, body: JSON.stringify(abo.toJSON()) })
'''
_SERVER_FRUEH = '''      const r = await fetch('/api/eltern/push', { method: 'POST', headers: JSON_KOPF, body: JSON.stringify(abo?.toJSON()) })
      let neu = false
'''
_AUFRAEUMEN = "        if (neu) await abo.unsubscribe().catch(() => undefined)\n"
_EIGENES = '''      if (eigenes) {
        elternGeraetMerken(null)
'''
_EIGENES_ABGEMELDET = '''      if (eigenes) {
        await (await anmeldung())?.pushManager.getSubscription().then(a => a?.unsubscribe())
        elternGeraetMerken(null)
'''
_WURZEL = '''    <div className="space-y-4">
      {s?.einladung && (
'''
_KINDER_MITTE = '''      {children}

      {s?.karte && (
'''
_KARTE_AB = '''      {s?.karte && (
'''
_ENDE = '''        </section>
      )}
    </div>
  )
}
'''
_ENDE_MIT_KINDERN = '''        </section>
      )}
      {children}
    </div>
  )
}
'''
_GEMERKT_UND_LISTE = '''      elternGeraetMerken(kennung)
      setServer(s => s && { ...s, geraete })
'''
_PROBE_ABGELEHNT = '''        setMeldung({ text: b.error ?? TEXT_FEHLER, gut: false, wo: 'unten' })
        return
      }
      setMeldung({ ...probeSatz('''
_PROBE_ABGELEHNT_STUMM = '''        setMeldung({ text: TEXT_FEHLER, gut: false, wo: 'unten' })
        return
      }
      setMeldung({ ...probeSatz('''
_EIN_ABGELEHNT = '''        setMeldung({ text: b.error ?? TEXT_FEHLER, gut: false, wo })
        return
      }
      const kennung = b.kennung'''
_EIN_ABGELEHNT_STUMM = '''        setMeldung({ text: TEXT_FEHLER, gut: false, wo })
        return
      }
      const kennung = b.kennung'''
_LADEN = '''    if (!userId) return
    setLiest(n => n + 1)
    try {
      const r = await fetch('/api/eltern/push')'''
_LADEN_NUR_ELTERN = '''    if (!userId || user?.role !== 'sorgeberechtigt') return
    setLiest(n => n + 1)
    try {
      const r = await fetch('/api/eltern/push')'''
_KNOEPFE = "arbeitet: arbeitet || liest > 0, meldung"

EMM = [
  # Die fünf Zustände
  ('C01 „Dieses Gerät" ist das erste in der Liste des Servers', EM, [(_DIESES, "s.geraete[0] ?? null : null")]),  # soll: Steht nur ein ANDERES Gerät
  ('C02 Die Anmeldung des Browsers genügt: Kennt der Server das Gerät nicht, gilt es trotzdem als „dieses"', EM, [(_DIESES, "s.geraete.find(x => x.kennung === g.eigeneKennung) ?? { kennung: g.eigeneKennung, seit: '' } : null")]),  # soll: Steht nur ein ANDERES Gerät
  ('C03 In der Liste der anderen steht auch dieses Gerät', EM, [("const andere = s.geraete.filter(x => x !== dieses)", "const andere = s.geraete")]),  # soll: in der Liste steht nur das andere
  ('C04 „Nicht eingerichtet" schlägt „an"', EM, [(_AN_ZUERST, _AN_DANACH)]),  # soll: „an" schlägt alles
  ('C05 Ein Server ohne Schlüssel gilt als eingerichtet', EM, [(_OHNE_SCHLUESSEL, "    : !s.eingerichtet ? 'nicht_eingerichtet'\n")]),  # soll: keinen Schlüssel nennt
  ('C06 „Gesperrt" schlägt „kann nicht"', EM, [(_KANN_VOR_GESPERRT, _GESPERRT_VOR_KANN)]),  # soll: „kann nicht" schlägt „gesperrt"
  ('C07 „Kann nicht" schlägt „nicht eingerichtet"', EM, [(_EINGERICHTET_VOR_KANN, _KANN_VOR_EINGERICHTET)]),  # soll: „nicht eingerichtet" schlägt „kann nicht"
  ('C08 Ein gesperrter Browser bekommt „Einschalten"', EM, [(_EINSCHALTBAR, "    einschaltbar: art === 'aus' || art === 'gesperrt',\n")]),  # soll: gesperrt: Der Mensch hat es dem Browser verboten
  ('C09 Ein gesperrter Browser bekommt die Einladung', EM, [(_EINLADUNG, "    einladung: (art === 'aus' || art === 'gesperrt') && !spaeter,\n")]),  # soll: gesperrt: Der Mensch hat es dem Browser verboten
  ('C10 Ein Browser, der es nicht kann, bekommt die Einladung', EM, [(_EINLADUNG, "    einladung: (art === 'aus' || art === 'kann_nicht') && !spaeter,\n")]),  # soll: die Einladung steht nur im Zustand „aus"
  ('C11 „Nicht jetzt" nimmt auch die Karte weg', EM, [(_KARTE, "    karte: (art !== 'nicht_eingerichtet' || s.geraete.length > 0) && !spaeter,\n")]),  # soll: nimmt NUR die Einladung weg
  ('C12 „Nicht jetzt" nimmt die Einladung nicht weg', EM, [(_EINLADUNG, "    einladung: art === 'aus',\n")]),  # soll: nimmt NUR die Einladung weg
  ('C13 Ohne Schlüssel fehlt die Karte, auch wenn ein Gerät dasteht', EM, [(_KARTE, "    karte: art !== 'nicht_eingerichtet',\n")]),  # soll: aber ein Gerät steht da
  ('C14 Die Karte steht immer da', EM, [(_KARTE, "    karte: true,\n")]),  # soll: Es steht NICHTS da
  ('C15 Die Probe wird angeboten, obwohl der Server nichts verschicken kann', EM, [(_PROBE, "    probe: art === 'an',\n")]),  # soll: „an" schlägt alles
  ('C16 Die Probe wird auch im Zustand „aus" angeboten', EM, [(_PROBE, "    probe: !stumm,\n")]),  # soll: aus: Es ginge
  ('C17 „Nichts wird verschickt" steht zweimal da, wenn nur ein anderes Gerät dasteht', EM, [(_STUMM, "    serverStumm: stumm,\n")]),  # soll: der Satz dazu steht EINMAL da
  ('C18 Die Karte sagt nicht dazu, dass nichts verschickt wird', EM, [(_STUMM, "    serverStumm: false,\n")]),  # soll: „an" schlägt alles
  ('C19 Die Karte sagt bei „an" immer, dass nichts verschickt wird', EM, [(_STUMM, "    serverStumm: art === 'an',\n")]),  # soll: Mit Schlüssel ist bei „an" nichts stumm
  ('C20 Auf einem iPhone IN der App steht der Satz vom Home-Bildschirm', EM, [("(g.inApp ? TEXT_APP : g.iosImBrowser ? TEXT_IOS : TEXT_KANN_NICHT)", "(g.iosImBrowser ? TEXT_IOS : g.inApp ? TEXT_APP : TEXT_KANN_NICHT)")]),  # soll: kann nicht: kein „Einschalten"
  ('C21 Im Zustand „gesperrt" steht der Satz von „aus"', EM, [("        : art === 'gesperrt' ? TEXT_GESPERRT\n", "        : art === 'gesperrt' ? TEXT_AUS\n")]),  # soll: gesperrt: Der Mensch hat es dem Browser verboten
  # Seit wann
  ('C22 Der Tag in Weltzeit', EM, [(_ZONE, "{ timeZone: 'UTC', day:")]),  # soll: der Tag im Betrieb, nicht der in Weltzeit
  ('C23 Eine Zone ohne Sommerzeit', EM, [(_ZONE, "{ timeZone: 'Africa/Lagos', day:")]),  # soll: im Sommer sind es zwei Stunden
  ('C24 Ein Zeitpunkt, der sich nicht lesen lässt, wird trotzdem gesetzt', EM, [("  return Number.isNaN(d.getTime()) ? null : TAG.format(d)\n", "  return TAG.format(d)\n")]),  # soll: was sich nicht lesen lässt, ergibt keinen Tag
  ('C25 Beim anderen Gerät fehlt „seit"', EM, [("`Ein anderes Gerät · seit ${tag}`", "`Ein anderes Gerät · ${tag}`")]),  # soll: ein anderes Gerät hat keinen Namen
  ('C26 Bei diesem Gerät fehlt der Tag', EM, [("  if (wer === 'dieses') return tag ? `Auf diesem Gerät eingeschaltet seit ${tag}.` : 'Auf diesem Gerät eingeschaltet.'\n", "  if (wer === 'dieses') return 'Auf diesem Gerät eingeschaltet.'\n")]),  # soll: an: Dieses Gerät steht beim Server
  # Der Schlüssel
  ('C27 „-" im Schlüssel wird nicht übersetzt', EM, [("base64url.replace(/-/g, '+').replace(/_/g, '/')", "base64url.replace(/_/g, '/')")]),  # soll: aus base64url werden Bytes
  ('C29 Ein Schlüssel, der sich nicht lesen lässt, wirft', EM, [(_LEER_BEI_UNSINN, _WIRFT_BEI_UNSINN)]),  # soll: ergibt eine leere Folge
  ('C30 Verglichen wird nur die Länge', EM, [(_GLEICH, "  return a.length === soll.length\n")]),  # soll: ein Byte anders
  ('C31 Verglichen wird nur der gemeinsame Anfang', EM, [(_GLEICH, "  return a.every((z, i) => z === soll[i])\n")]),  # soll: ein Byte anders
  ('C32 Eine Anmeldung, die ihren Schlüssel nicht nennt, gilt als fremd', EM, [("  if (vorhanden == null) return true\n", "  if (vorhanden == null) return false\n")]),  # soll: nennt der Browser den Schlüssel seiner Anmeldung nicht
  # Die Probe
  ('C34 „Keines angenommen" gilt als gut', EM, [(_KEINES_SCHLECHT, _KEINES_GUT)]),  # soll: keines angenommen
  ('C35 „Zwei von drei" steht nicht da', EM, [(_TEILWEISE, "")]),  # soll: drei Geräte, zwei angenommen
  ('C36 Dass der Server nichts verschicken kann, steht nicht da', EM, [("  if (!a.eingerichtet) return { text: TEXT_NICHT_EINGERICHTET, gut: false }\n", "")]),  # soll: der Server kann nichts verschicken
  ('C37 Bei einem Gerät steht die Zahl da', EM, [(_EINES, "(`Die Probe ist an ${a.geraete} Geräte unterwegs.`)")]),  # soll: ein Gerät, angenommen
  ('C38 Ohne Gerät heißt es „nicht angenommen"', EM, [("  if (a.geraete === 0) return { text: 'Es ist kein Gerät eingeschaltet — eine Probe hätte kein Ziel.', gut: false }\n", "")]),  # soll: kein Gerät: Eine Probe hätte kein Ziel
  ('C39 Es fehlt, wo man nachsieht, wenn die Probe nicht erscheint', EM, [("unterwegs.`) + danach, gut: true }", "unterwegs.`), gut: true }")]),  # soll: ein Gerät, angenommen
  # iPhone und iPad
  ('C40 Auch vom Home-Bildschirm gilt das iPhone als „im Browser"', EM, [("  return ios && !vomHomeBildschirm\n", "  return ios\n")]),  # soll: vom Home-Bildschirm geöffnet: nein
  ('C41 Ein iPad wird nicht erkannt', EM, [("/iphone|ipad|ipod/i.test(kennung) || (plattform === 'MacIntel' && beruehrpunkte > 1)", "/iphone|ipad|ipod/i.test(kennung)")]),  # soll: ein iPad gibt sich als Mac aus
  ('C42 Jeder Mac gilt als iPad', EM, [("(plattform === 'MacIntel' && beruehrpunkte > 1)", "plattform === 'MacIntel'")]),  # soll: ein Mac ohne Berührpunkte
  # Die Sätze
  ('C43 Ein „du" in einem Satz', EM, [("export const TEXT_AUS = 'Auf diesem Gerät sind", "export const TEXT_AUS = 'Auf deinem Gerät sind")]),  # soll: aus: kein „du"
  ('C44 Ein Ausrufezeichen in einem Satz', EM, [("export const TEXT_EINGESCHALTET = 'Eingeschaltet. Mit", "export const TEXT_EINGESCHALTET = 'Eingeschaltet! Mit")]),  # soll: eingeschaltet: kein „du"
  ('C45 Der Satz „wozu" sagt nicht, dass kein Name im Hinweis steht', EM, [("mit einem Hinweis ohne Namen. '", "mit einem Hinweis. '")]),  # soll: wozu: Der Satz sagt, dass kein Name
  ('C46 „Kann nicht" sagt nicht, dass die E-Mails bleiben', EM, [("export const TEXT_KANN_NICHT = 'Dieser Browser kann keine Mitteilungen anzeigen. Ihre E-Mails bekommen Sie wie bisher.'", "export const TEXT_KANN_NICHT = 'Dieser Browser kann keine Mitteilungen anzeigen.'")]),  # soll: wer nicht einschalten KANN
  ('C47 „Nicht jetzt" wird je Browser gemerkt, nicht je Konto', EM, [("  return `okun_eltern_mitteilungen_spaeter:${userId}`\n", "  return 'okun_eltern_mitteilungen_spaeter'\n")]),  # soll: wird je Konto gemerkt
  ('C48 Ein Satz ohne Punkt', EM, [("Mitteilungen ausgeschaltet.'\nexport const TEXT_FEHLER", "Mitteilungen ausgeschaltet'\nexport const TEXT_FEHLER")]),  # soll: anderes aus: kein „du"
  # Das Abmelden
  ('C51 „Vergessen" vergisst nicht', EG, [("    else window.localStorage.removeItem(SCHLUESSEL)\n", "")]),  # soll: merken und vergessen
  ('C52 Beim Abmelden fehlt `keepalive`', EG, [("    keepalive: true,\n", "")]),  # soll: mit gemerkter Kennung: EINE Anfrage
  ('C53 Nach dem Abmelden bleibt die Kennung gemerkt', EG, [("  try { window.localStorage.removeItem(SCHLUESSEL) } catch { /* egal */ }\n", "")]),  # soll: danach ist die Kennung vergessen
  ('C54 Auch ohne gemerkte Kennung geht eine Anfrage hinaus', EG, [(_OHNE_KENNUNG, "")]),  # soll: ohne gemerkte Kennung geht keine Anfrage hinaus
  ('C55 Scheitert die Anfrage, wirft das Abmelden', EG, [("  }).catch(() => {})\n}", "  })\n}")]),  # soll: scheitert die Anfrage, wirft das Abmelden nicht
  ('C56 Das Abmelden meldet den Browser beim Mitteilungsdienst ab', EG, [(_OHNE_KENNUNG, _ABMELDEN_BEIM_DIENST)]),  # soll: das Abmelden meldet den Browser beim Mitteilungsdienst nicht ab
  # Die Seite, am Quelltext
  ('C57 Während die Seite liest, bleiben die Knöpfe frei', SE, [(_KNOEPFE, "arbeitet, meldung")]),  # soll: solange die Seite liest, sind ihre Knöpfe gesperrt
  ('C58 Das späte Nachsehen platzt mitten in eine Handlung', SE, [("    if (!swFehlt || arbeitet) return\n", "    if (!swFehlt) return\n")]),  # soll: solange die Seite liest, sind ihre Knöpfe gesperrt
  ('C61 Vor der Frage des Browsers wird gewartet', SE, [(_FRAGE, "      await laden()\n" + _FRAGE)]),  # soll: Vor der Frage des Browsers steht kein Warten
  ('C62 Angemeldet wird mit einem Schlüssel aus dem Bau, nicht mit dem des Servers', SE, [("      const soll = schluesselBytes(server.schluessel)\n", "      const soll = schluesselBytes(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '')\n")]),  # soll: angemeldet wird mit dem Schlüssel des Servers
  ('C63 Der Server erfährt vom Gerät, bevor der Browser beim Dienst angemeldet ist', SE, [(_SERVER, "      // §3, Schritt 3.\n"), ("      let neu = false\n", _SERVER_FRUEH)]),  # soll: erst die Frage, dann die Anmeldung beim Dienst, dann der Server
  ('C64 Lehnt der Server ab, wird auch eine Anmeldung weggeräumt, die schon da war', SE, [(_AUFRAEUMEN, "        await abo.unsubscribe().catch(() => undefined)\n")]),  # soll: wird nur weggeräumt, was die Seite SELBST angelegt hat
  ('C65 „Ausschalten" meldet den Browser beim Mitteilungsdienst ab', SE, [(_EIGENES, _EIGENES_ABGEMELDET)]),  # soll: Ausschalten trägt beim Server aus
  ('C66 Die Seite übergeht „Nicht jetzt"', SE, [("sicht(server, geraet, spaeter)", "sicht(server, geraet, false)")]),  # soll: Die Sicht kommt aus
  ('C67 Die Seite steht nicht um „Meine Kinder"', PG, [("<ElternMitteilungen><MeineKinder /></ElternMitteilungen>", "<MeineKinder />")]),  # soll: sie steht um „Meine Kinder" herum
  ('C68 Beim Abmelden wartet die Sitzung nicht auf das Gerät', AC, [("    Promise.all([pushAbmelden(), elternGeraetAbmelden()]).finally(() => {\n", "    void elternGeraetAbmelden()\n    pushAbmelden().finally(() => {\n")]),  # soll: erst das Gerät, dann die Sitzung
  ('C69 Beim Abmelden bleibt das Gerät der Eltern stehen', AC, [("Promise.all([pushAbmelden(), elternGeraetAbmelden()])", "Promise.all([pushAbmelden()])")]),  # soll: erst das Gerät, dann die Sitzung
  ('C70 Beim Abmelden geht die Sitzung zuerst', AC, [(_ERST_GERAET, _ERST_SITZUNG)]),  # soll: erst das Gerät, dann die Sitzung
]

EMB = [
  ('C71 Ohne Schlüssel des Servers steht die Karte trotzdem da', SE, [(_KARTE_AB, "      {s && (\n")]),  # soll: Ohne Schlüssel des Servers steht
  ('C72 Die Einladung steht unter den Kindern', SE, [(_WURZEL, '''    <div className="space-y-4">
      {children}
      {s?.einladung && (
'''), (_KINDER_MITTE, _KARTE_AB)]),  # soll: Die Einladung steht OBEN
  ('C73 Die Karte steht über den Kindern', SE, [(_KINDER_MITTE, _KARTE_AB), (_ENDE, _ENDE_MIT_KINDERN)]),  # soll: Die Karte steht UNTEN
  ('C74 „Einschalten" auf der Karte ist zu niedrig für einen Finger', SE, [('''                <Button className="h-11" disabled={m.arbeitet} onClick={() => void m.einschalten('unten')}
''', '''                <Button className="h-9" disabled={m.arbeitet} onClick={() => void m.einschalten('unten')}
''')]),  # soll: mindestens 44 hoch
  ('C75 „Nicht jetzt" gilt nur bis zum Neuladen', SE, [("    try { window.localStorage.setItem(spaeterSchluessel(userId), '1') } catch { /* dann gilt es bis zum nächsten Laden */ }\n", "")]),  # soll: auch nach dem Neuladen
  ('C76 „Nicht jetzt" tut nichts', SE, [("onClick={m.spaeterMerken} data-eltern=", "onClick={() => undefined} data-eltern=")]),  # soll: Die Einladung ist weg
  ('C77 Nach einem „Nein" bietet die Karte weiter „Einschalten" an', SE, [("      setGeraet(g => g && { ...g, erlaubnis })\n", "")]),  # soll: und die Karte sagt, wo sich das ändern lässt
  ('C78 Trotz „Nein" meldet die Seite den Browser an', SE, [("      if (erlaubnis !== 'granted') {\n", "      if (erlaubnis === 'default') {\n")]),  # soll: Verweigert der Mensch die Erlaubnis: Der Browser wurde EINMAL gefragt
  ('C79 Angemeldet wird mit einem anderen Schlüssel als dem des Servers', SE, [("applicationServerKey: soll as BufferSource })", "applicationServerKey: schluesselBytes('BAAAA') as BufferSource })")]),  # soll: mit dem Schlüssel des SERVERS
  # C80 fällt im Entwicklungsmodus schon in Abschnitt 4 auf („ohne dass die Seite dafür neu gelesen hätte"), wenn die
  # zweite Auskunft des doppelten Einhängens spät kommt — sonst, und gegen den fertigen Bau immer, in Abschnitt 15.
  ('C80 Während die Seite nachsieht, bleiben die Knöpfe frei', SE, [(_KNOEPFE, "arbeitet, meldung")]),  # soll: während sie nachsah, waren ihre Knöpfe gesperrt
  ('C81 Nach dem Einschalten übernimmt die Seite die Liste des Servers nicht', SE, [(_GEMERKT_UND_LISTE, "      elternGeraetMerken(kennung)\n")]),  # soll: Einschalten: Die Karte sagt
  ('C82 Nach dem Lesen bleiben die Knöpfe gesperrt', SE, [("      setLiest(n => n - 1)\n", "")]),  # soll: sind ihre drei Knöpfe frei zum Antippen
  ('C83 Nach dem Neuladen kennt die Seite die Anmeldung ihres Browsers nicht', SE, [("eigeneKennung: abo ? await geraetekennung(abo.endpoint) : null }, swFehlt: false }", "eigeneKennung: null }, swFehlt: false }")]),  # soll: Nach dem Neuladen erkennt die Seite
  ('C84 „Ausschalten" beim anderen Gerät schaltet dieses aus', SE, [("onClick={() => void m.ausschalten(g.kennung)}", "onClick={() => void m.ausschalten(s.dieses?.kennung ?? g.kennung)}")]),  # soll: Das andere von hier ausschalten
  ('C85 Lehnt der Server die Probe ab, steht sein Satz nicht da', SE, [(_PROBE_ABGELEHNT, _PROBE_ABGELEHNT_STUMM)]),  # soll: SEIN Satz steht da
  ('C86 „Ausschalten" meldet den Browser beim Mitteilungsdienst ab', SE, [(_EIGENES, _EIGENES_ABGEMELDET)]),  # soll: der Browser bleibt beim Dienst ANGEMELDET
  ('C87 Wer selbst ausschaltet, wird gleich wieder eingeladen', SE, [("        spaeterMerken()\n      }\n", "      }\n")]),  # soll: wird nicht gleich wieder eingeladen
  ('C88 Beim Wiedereinschalten meldet die Seite den Browser ein zweites Mal an', SE, [("      if (!abo) {\n        abo = await reg.pushManager.subscribe(", "      if (true) {\n        abo = await reg.pushManager.subscribe(")]),  # soll: Benutzt wurde die Anmeldung, die der Browser schon hatte
  ('C89 Die Bestätigung steht unten, obwohl oben getippt wurde', SE, [("onClick={() => void m.einschalten('oben')}", "onClick={() => void m.einschalten('unten')}")]),  # soll: Über die Einladung eingeschaltet
  ('C90 Ein Schlüsselwechsel des Servers fällt der Seite nicht auf', SE, [("      if (abo && !gleicherSchluessel(abo.options?.applicationServerKey, soll)) { await abo.unsubscribe(); abo = null }\n", "")]),  # soll: Mit einem NEUEN Schlüssel des Servers
  ('C91 Lehnt der Server ab, bleibt die frische Anmeldung beim Dienst stehen', SE, [(_AUFRAEUMEN, "")]),  # soll: ist wieder weg
  ('C92 Lehnt der Server das Einschalten ab, steht sein Satz nicht da', SE, [(_EIN_ABGELEHNT, _EIN_ABGELEHNT_STUMM)]),  # soll: Ein Dienst, den der Server nicht kennt
  ('C93 Beim Abmelden bleibt das Gerät eingeschaltet', AC, [("Promise.all([pushAbmelden(), elternGeraetAbmelden()])", "Promise.all([pushAbmelden()])")]),  # soll: Abmelden: Die Zeile des Geräts ist weg
  ('C94 Beim Einschalten merkt sich der Browser die Kennung nicht', SE, [(_GEMERKT_UND_LISTE, "      setServer(s => s && { ...s, geraete })\n")]),  # soll: Beim Einschalten merkt sich der Browser die Kennung
  ('C95 Beim Laden frischt die Seite die gemerkte Kennung nicht auf', SE, [("      if (g.eigeneKennung && s.geraete.some(x => x.kennung === g.eigeneKennung)) elternGeraetMerken(g.eigeneKennung)\n", "")]),  # soll: merkt die Seite sie sich beim nächsten Laden wieder
  ('C96 Kommt der Service Worker spät, sieht die Seite nicht noch einmal nach', SE, [("{ if (lebt) void laden() }", "{ if (lebt) void 0 }")]),  # soll: Sobald er da ist, sieht die Seite von selbst nach
  ('C97 Ein iPhone im Browser bekommt den Satz für jeden anderen Browser', SE, [("iosImBrowser: iosImBrowser(navigator.userAgent, navigator.platform, navigator.maxTouchPoints, vomHomeBildschirm()),", "iosImBrowser: false,")]),  # soll: Ein iPhone im Browser
  ('C98 Ob der Browser Mitteilungen kann, wird nicht gefragt', SE, [("const kann = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window", "const kann = 'serviceWorker' in navigator")]),  # soll: Ein Browser ohne Mitteilungen
  ('C99 Die Seite gibt es nur für Konten, die nichts als Eltern sind', SE, [(_LADEN, _LADEN_NUR_ELTERN)]),  # soll: Die Leitung, die auch Mutter ist
]

_SOFORT = {'PRUEF_SOFORT_ENDEN': '1'}
RUNDEN = {
  'emm': (['npx', 'vitest', 'run', 'src/lib/__tests__/kita-elternmitteilung.test.ts'], EMM, {}, 'modul'),
  'emb': (['node', '--env-file=.env', 'pruefungen/browser/kita-eltern-mitteilungen.mjs'], EMB, _SOFORT, 'lauf'),
}
