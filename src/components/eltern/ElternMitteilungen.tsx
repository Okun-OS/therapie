'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bell, BellRing } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/Button'
import { istApp } from '@/lib/nativ'
import { elternGeraetMerken } from '@/lib/eltern-geraet'
import { geraetekennung } from '@/lib/kita/elternpush'
import {
  TEXT_ANDERES_AUS, TEXT_AUSGESCHALTET, TEXT_EINGESCHALTET, TEXT_FEHLER, TEXT_GESPERRT, TEXT_NICHT_EINGERICHTET,
  TEXT_OHNE_ERLAUBNIS, TEXT_WOZU, gleicherSchluessel, iosImBrowser, probeSatz, schluesselBytes, seitSatz, sicht,
  spaeterSchluessel, type Geraetelage, type Geraetzeile, type Serverlage,
} from '@/lib/kita/elternmitteilung'

/**
 * §379 Mitteilungen aufs Telefon — die Seite, auf der Eltern sie einschalten.
 *
 * §1 WO SIE STEHT
 * Auf „Meine Kinder", um die Seite herum: oben eine Einladung, unten die
 * Karte mit allem. Nicht unter „Konto" — eine Mitarbeiterin mit Kind hat dort
 * „Zur Arbeit" stehen und käme nie hin. „Meine Kinder" sieht jedes Konto mit
 * Elternrechten.
 *
 * §2 WAS SIE ZEIGT, ENTSCHEIDET NICHT SIE
 * Sondern `sicht()` in `elternmitteilung.ts`, aus zwei Auskünften: der des
 * Servers (`GET /api/eltern/push`) und der des Geräts in der Hand. Sagt der
 * Server nichts (kein Netz, keine Elternrechte), steht hier nichts — und
 * ohne Schlüssel des Servers und ohne Gerät auch nicht: Die Seite sieht dann
 * aus wie vor §379.
 *
 * §3 EINSCHALTEN, IN DIESER REIHENFOLGE
 *   1. Der Browser fragt nach der Erlaubnis. Das muss aus dem Antippen heraus
 *      geschehen; deshalb steht vor der Frage kein Warten.
 *   2. Der Browser meldet sich beim Mitteilungsdienst an — mit dem Schlüssel
 *      des Servers. Ist er schon angemeldet (bei einer Mitarbeiterin mit Kind:
 *      von den Mitteilungen aus dem Dienst), wird DIESE Anmeldung benutzt; ein
 *      Browser hat nur eine. Gehört sie zu einem anderen Schlüssel, ist sie
 *      seit dem Schlüsselwechsel wertlos: abmelden, neu anmelden.
 *   3. Der Server trägt das Gerät ein. Lehnt er ab (zu viele Geräte, ein
 *      Dienst, den er nicht kennt), räumt die Seite weg, was sie in Schritt 2
 *      selbst angelegt hat — eine Anmeldung, die schon da war, fasst sie nicht
 *      an.
 *
 * §4 AUSSCHALTEN HEISST: BEIM SERVER AUSTRAGEN
 * Der Browser bleibt beim Mitteilungsdienst angemeldet. An seiner einen
 * Anmeldung können auch die Mitteilungen aus dem Dienst hängen, und was beim
 * Server nicht steht, bekommt ohnehin nichts.
 *
 * §5 WAS DIE SEITE NICHT WEISS
 * Ob eine Mitteilung ANKOMMT. Der Server erfährt nur, dass der Dienst sie
 * angenommen hat; ob das Telefon sie zeigt, hängt an seinen Einstellungen.
 * Dafür gibt es die Probe — und den Satz danach, der das sagt.
 *
 * §6 EIN SERVICE WORKER, DER NOCH NICHT SO WEIT IST
 * Beim allerersten Besuch lädt er erst — an einem langsamen Netz länger als
 * die vier Sekunden, die die Seite auf ihn wartet. Bis dahin sagt die Karte
 * „kann nicht"; sobald er da ist, sieht die Seite noch einmal nach. Ohne das
 * stünde der falsche Satz da, bis jemand neu lädt — und die Einladung käme
 * ausgerechnet beim ersten Besuch nie. (So stand es im ersten Entwurf; beim
 * Nachlesen gefunden, nicht durch eine Prüfung.)
 *
 * §7 LESEN UND HANDELN ÜBERLAPPEN SICH NICHT
 * Solange die Seite den Stand liest, sind ihre Knöpfe gesperrt; und das
 * Nachsehen aus §6 wartet, bis eine laufende Handlung fertig ist. Davor
 * konnte eine Auskunft, die VOR dem Antippen angefragt war, NACH ihm
 * ankommen und überschreiben, was das Antippen eben geändert hatte — ein
 * ausgeschaltetes Gerät stünde wieder da, bis jemand neu lädt. Aufgefallen an
 * einer Gegenprobe, die einmal nicht gefunden wurde. Im Entwicklungsmodus
 * liest React beim Einhängen doppelt, und die zweite Auskunft kann nach einem
 * Antippen ankommen — das ist beobachtet: Ohne diese Sperre zählt die
 * Browser-Prüfung über ein Antippen hinweg eine Abfrage mehr. Dass es bei
 * jener Gegenprobe so war, ist damit wahrscheinlich, nicht bewiesen. Nicht
 * geschlossen ist der eine Augenblick zwischen „der Service Worker wird
 * fertig" und „React hat die Knöpfe gesperrt".
 */

type Ort = 'oben' | 'unten'
interface Meldung { text: string; gut: boolean; wo: Ort }

/** So lange wartet die Seite auf den Service Worker: `ready` löst sich NIE auf, wenn keiner angemeldet ist. */
const SW_FRIST_MS = 4000

async function anmeldung(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>(fertig => setTimeout(() => fertig(null), SW_FRIST_MS)),
  ]).catch(() => null)
}

function vomHomeBildschirm(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
    || (window.navigator as unknown as { standalone?: boolean }).standalone === true
}

/**
 * Was das Gerät in der Hand kann und darf — und unter welcher Kennung sein
 * Browser angemeldet ist. `swFehlt`: Der Browser könnte es, nur sein Service
 * Worker ist (noch) nicht da (§6).
 */
async function geraetelage(): Promise<{ lage: Geraetelage; swFehlt: boolean }> {
  const kann = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  const lage: Geraetelage = {
    kann,
    iosImBrowser: iosImBrowser(navigator.userAgent, navigator.platform, navigator.maxTouchPoints, vomHomeBildschirm()),
    inApp: istApp(),
    erlaubnis: kann ? Notification.permission : 'default',
    eigeneKennung: null,
  }
  if (!kann) return { lage, swFehlt: false }
  const reg = await anmeldung()
  if (!reg) return { lage: { ...lage, kann: false }, swFehlt: true }
  const abo = await reg.pushManager.getSubscription().catch(() => null)
  return { lage: { ...lage, eigeneKennung: abo ? await geraetekennung(abo.endpoint) : null }, swFehlt: false }
}

const JSON_KOPF = { 'Content-Type': 'application/json' }

function useMitteilungen() {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [server, setServer] = useState<Serverlage | null>(null)
  const [geraet, setGeraet] = useState<Geraetelage | null>(null)
  // Bis gelesen ist, gilt „Nicht jetzt": Eine Einladung, die aufblitzt und wieder verschwindet, ist schlimmer als keine.
  const [spaeter, setSpaeter] = useState(true)
  const [swFehlt, setSwFehlt] = useState(false)
  const [arbeitet, setArbeitet] = useState(false)
  // §7 Wie viele Abfragen des Stands gerade laufen (im Entwicklungsmodus sind es beim Einhängen zwei).
  const [liest, setLiest] = useState(0)
  const [meldung, setMeldung] = useState<Meldung | null>(null)

  const laden = useCallback(async () => {
    if (!userId) return
    setLiest(n => n + 1)
    try {
      const r = await fetch('/api/eltern/push')
      if (!r.ok) { setServer(null); return }
      const s = await r.json() as Serverlage
      const { lage: g, swFehlt: fehlt } = await geraetelage()
      setServer(s); setGeraet(g); setSwFehlt(fehlt)
      // Für das Abmelden (siehe `eltern-geraet.ts`): auffrischen, solange dieses Gerät beim Server steht.
      if (g.eigeneKennung && s.geraete.some(x => x.kennung === g.eigeneKennung)) elternGeraetMerken(g.eigeneKennung)
    } catch {
      /* Ohne Netz steht hier nichts — lieber nichts als etwas, das nicht stimmt. */
    } finally {
      setLiest(n => n - 1)
    }
  }, [userId])

  useEffect(() => {
    if (!userId) return
    try { setSpaeter(window.localStorage.getItem(spaeterSchluessel(userId)) === '1') } catch { setSpaeter(false) }
    void laden()
  }, [userId, laden])

  // §6 Der Service Worker war noch nicht so weit: nachsehen, sobald er es ist — aber nicht mitten in eine Handlung (§7).
  useEffect(() => {
    if (!swFehlt || arbeitet) return
    let lebt = true
    // `ready` löst sich auf, sobald er da ist — und nie, wenn er nie kommt: Dann bleibt es bei „kann nicht".
    navigator.serviceWorker.ready.then(() => { if (lebt) void laden() }).catch(() => undefined)
    return () => { lebt = false }
  }, [swFehlt, arbeitet, laden])

  const spaeterMerken = useCallback(() => {
    setSpaeter(true)
    if (!userId) return
    try { window.localStorage.setItem(spaeterSchluessel(userId), '1') } catch { /* dann gilt es bis zum nächsten Laden */ }
  }, [userId])

  const einschalten = useCallback(async (wo: Ort) => {
    if (!server?.schluessel || arbeitet) return
    setArbeitet(true); setMeldung(null)
    try {
      // §3, Schritt 1 — die Frage des Browsers, ohne ein Warten davor.
      const erlaubnis = await Notification.requestPermission()
      setGeraet(g => g && { ...g, erlaubnis })
      if (erlaubnis !== 'granted') {
        // „Gesperrt" sagt die Karte unten selbst; oben verschwindet die Einladung — dort braucht es den Satz.
        if (erlaubnis !== 'denied') setMeldung({ text: TEXT_OHNE_ERLAUBNIS, gut: false, wo })
        else if (wo === 'oben') setMeldung({ text: TEXT_GESPERRT, gut: false, wo })
        return
      }
      const reg = await anmeldung()
      if (!reg) { setMeldung({ text: TEXT_FEHLER, gut: false, wo }); return }
      // §3, Schritt 2.
      const soll = schluesselBytes(server.schluessel)
      let abo = await reg.pushManager.getSubscription()
      if (abo && !gleicherSchluessel(abo.options?.applicationServerKey, soll)) { await abo.unsubscribe(); abo = null }
      let neu = false
      if (!abo) {
        abo = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: soll as BufferSource })
        neu = true
      }
      // §3, Schritt 3.
      const r = await fetch('/api/eltern/push', { method: 'POST', headers: JSON_KOPF, body: JSON.stringify(abo.toJSON()) })
      const b = await r.json().catch(() => ({})) as { kennung?: string; geraete?: Geraetzeile[]; error?: string }
      if (!r.ok || !b.kennung || !b.geraete) {
        if (neu) await abo.unsubscribe().catch(() => undefined)
        setMeldung({ text: b.error ?? TEXT_FEHLER, gut: false, wo })
        return
      }
      const kennung = b.kennung, geraete = b.geraete
      elternGeraetMerken(kennung)
      setServer(s => s && { ...s, geraete })
      setGeraet(g => g && { ...g, erlaubnis: 'granted', eigeneKennung: kennung })
      setMeldung({ text: TEXT_EINGESCHALTET, gut: true, wo })
    } catch {
      setMeldung({ text: TEXT_FEHLER, gut: false, wo })
    } finally {
      setArbeitet(false)
    }
  }, [server, arbeitet])

  /** §4 Ein Gerät beim Server austragen — dieses oder ein anderes. Am Browser ändert das nichts. */
  const ausschalten = useCallback(async (kennung: string) => {
    if (arbeitet) return
    setArbeitet(true); setMeldung(null)
    try {
      const r = await fetch('/api/eltern/push', { method: 'DELETE', headers: JSON_KOPF, body: JSON.stringify({ kennung }) })
      const b = await r.json().catch(() => ({})) as { geraete?: Geraetzeile[]; error?: string }
      if (!r.ok || !b.geraete) { setMeldung({ text: b.error ?? TEXT_FEHLER, gut: false, wo: 'unten' }); return }
      const geraete = b.geraete
      const eigenes = geraet?.eigeneKennung === kennung
      setServer(s => s && { ...s, geraete })
      if (eigenes) {
        elternGeraetMerken(null)
        // Wer selbst ausschaltet, will nicht im nächsten Augenblick wieder eingeladen werden.
        spaeterMerken()
      }
      setMeldung({ text: eigenes ? TEXT_AUSGESCHALTET : TEXT_ANDERES_AUS, gut: true, wo: 'unten' })
    } catch {
      setMeldung({ text: TEXT_FEHLER, gut: false, wo: 'unten' })
    } finally {
      setArbeitet(false)
    }
  }, [arbeitet, geraet, spaeterMerken])

  const probe = useCallback(async () => {
    if (arbeitet) return
    setArbeitet(true); setMeldung(null)
    try {
      const r = await fetch('/api/eltern/push/probe', { method: 'POST' })
      const b = await r.json().catch(() => ({})) as { eingerichtet?: boolean; geraete?: number; angenommen?: number; error?: string }
      if (!r.ok || typeof b.geraete !== 'number' || typeof b.angenommen !== 'number') {
        setMeldung({ text: b.error ?? TEXT_FEHLER, gut: false, wo: 'unten' })
        return
      }
      setMeldung({ ...probeSatz({ eingerichtet: b.eingerichtet === true, geraete: b.geraete, angenommen: b.angenommen }), wo: 'unten' })
      // Ein Gerät, das der Dienst nicht mehr kennt, hat der Server bei der Probe ausgetragen — die Liste neu holen.
      await laden()
    } catch {
      setMeldung({ text: TEXT_FEHLER, gut: false, wo: 'unten' })
    } finally {
      setArbeitet(false)
    }
  }, [arbeitet, laden])

  const jetzt = useMemo(() => (server && geraet ? sicht(server, geraet, spaeter) : null), [server, geraet, spaeter])
  // §7 Für die Knöpfe ist „die Seite liest" dasselbe wie „die Seite arbeitet".
  return { sicht: jetzt, arbeitet: arbeitet || liest > 0, meldung, einschalten, ausschalten, probe, spaeterMerken }
}

/** Der zweite Knopf neben dem Hauptknopf: Umriss statt Fläche (wie auf den Karten der Kinder). */
const UMRISS = 'border border-gray-300 bg-white text-navy hover:bg-gray-50'

function Meldungszeile({ meldung }: { meldung: Meldung }) {
  return (
    <p role="status" data-eltern="mitteilungen-meldung" data-gut={meldung.gut ? '1' : '0'}
      className={`text-sm rounded-xl px-3 py-2 border ${meldung.gut
        ? 'text-teal-900 bg-teal-50 border-teal-200' : 'text-red-700 bg-red-50 border-red-200'}`}>
      {meldung.text}
    </p>
  )
}

/** Um „Meine Kinder" herum: oben die Einladung, unten die Karte (§1). */
export function ElternMitteilungen({ children }: { children: React.ReactNode }) {
  const m = useMitteilungen()
  const s = m.sicht

  return (
    <div className="space-y-4">
      {s?.einladung && (
        <section data-eltern="mitteilungen-einladung" className="bg-teal-50 border border-teal-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-start gap-3">
            <BellRing size={20} className="text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-navy">Soll sich dieses Gerät melden?</h2>
              <p className="text-sm text-gray-700">{TEXT_WOZU}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button className="h-11" disabled={m.arbeitet} onClick={() => void m.einschalten('oben')}
              data-eltern="mitteilungen-einschalten-oben">
              Einschalten
            </Button>
            <Button variant="ghost" className={`h-11 ${UMRISS}`} onClick={m.spaeterMerken} data-eltern="mitteilungen-spaeter">
              Nicht jetzt
            </Button>
          </div>
        </section>
      )}
      {m.meldung?.wo === 'oben' && <Meldungszeile meldung={m.meldung} />}

      {children}

      {s?.karte && (
        <section data-eltern="mitteilungen" data-art={s.art} className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3">
          <h2 className="text-sm font-bold text-navy flex items-center gap-2">
            <Bell size={16} className="text-teal-700 shrink-0" aria-hidden="true" />
            Mitteilungen aufs Telefon
          </h2>
          <p className="text-sm text-gray-700" data-eltern="mitteilungen-satz">{s.satz}</p>
          {s.art === 'aus' && <p className="text-xs text-gray-500">{TEXT_WOZU}</p>}
          {s.serverStumm && <p className="text-xs text-amber-800" data-eltern="mitteilungen-stumm">{TEXT_NICHT_EINGERICHTET}</p>}

          {(s.einschaltbar || s.dieses) && (
            <div className="flex flex-wrap gap-2">
              {s.einschaltbar && (
                <Button className="h-11" disabled={m.arbeitet} onClick={() => void m.einschalten('unten')}
                  data-eltern="mitteilungen-einschalten">
                  Einschalten
                </Button>
              )}
              {s.probe && (
                <Button className="h-11" disabled={m.arbeitet} onClick={() => void m.probe()} data-eltern="mitteilungen-probe">
                  Probe schicken
                </Button>
              )}
              {s.dieses && (
                <Button variant="ghost" className={`h-11 ${UMRISS}`} disabled={m.arbeitet}
                  onClick={() => void m.ausschalten(s.dieses!.kennung)} data-eltern="mitteilungen-ausschalten">
                  Ausschalten
                </Button>
              )}
            </div>
          )}

          {s.andere.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                {s.dieses ? 'Außerdem eingeschaltet' : 'Eingeschaltet'}
              </p>
              <ul className="divide-y divide-gray-100" data-eltern="mitteilungen-andere">
                {s.andere.map(g => (
                  <li key={g.kennung} className="py-1.5 flex items-center gap-3">
                    <span className="text-sm text-gray-700 min-w-0 flex-1">{seitSatz('anderes', g.seit)}</span>
                    <button
                      type="button" disabled={m.arbeitet} onClick={() => void m.ausschalten(g.kennung)}
                      className={`h-11 px-3 rounded-xl text-sm font-semibold disabled:opacity-50 ${UMRISS}`}
                    >
                      Ausschalten
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {m.meldung?.wo === 'unten' && <Meldungszeile meldung={m.meldung} />}
        </section>
      )}
    </div>
  )
}
