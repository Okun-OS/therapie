'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { FileSignature, RefreshCw } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { useKitaAbruf } from '@/lib/kita/abruf'

/**
 * §369 Wozu für die Kinder der Gruppe eingewilligt ist — ein Knopf in der
 * Tagesliste und das Fenster dahinter.
 *
 * WORUM ES GEHT
 * Die Leitung fragt die Eltern („Fotos im Gruppenraum", §366–§368). Damit
 * die Antwort etwas bewirkt, muss sie dort ankommen, wo fotografiert wird:
 * bei der Gruppe. Bis hierher stand der Stand nur bei der Leitung.
 *
 * §1 JA ODER NEIN — MEHR KOMMT NICHT AN
 * Je Kind und Thema ein einziges Bit, vom Server (`einwilligungenFuerGruppe`).
 * Wer geantwortet hat, wann, und ob jemand ausdrücklich Nein gesagt oder nur
 * noch nicht geantwortet hat, steht hier nicht: Für die Gruppe heißt beides
 * dasselbe. Damit das niemand falsch liest, steht es über der Liste.
 *
 * §2 DER STAND IST VON JETZT — NICHT VON HEUTE MORGEN
 * Ein Widerruf gilt ab dem Augenblick, in dem er gespeichert ist. Das
 * Fenster lädt deshalb bei JEDEM Öffnen neu, hebt nichts auf, wenn es
 * zugeht, sagt, von wann der Stand ist — und lädt von selbst neu, wenn die
 * App wieder in den Vordergrund kommt, während es offen ist: Ein Tablet, das
 * seit dem Frühdienst mit offenem Fenster am Gruppenraum lehnt, zeigte sonst
 * am Nachmittag den Stand vom Morgen. Scheitert das Nachladen, bleibt der
 * alte Stand NICHT stehen: Lieber keine Liste als eine, die überholt sein
 * kann, ohne dass man es ihr ansieht.
 *
 * §3 JEDES ÖFFNEN STEHT IM ZUGRIFFSPROTOKOLL
 * Deshalb ein Knopf und kein Abschnitt, der mit der Liste mitlädt: Die
 * Tagesliste lädt bei jedem Buchen und bei jeder Rückkehr in die App neu.
 * Stünde der Stand darin, hieße eine Zeile im Protokoll nur noch „die Liste
 * war offen" — nicht mehr „jemand hat nachgesehen". Die Kehrseite: Ob es den
 * Knopf gibt, weiß die Liste von ihrem letzten Laden. Nimmt die Leitung die
 * Freigabe inzwischen zurück, öffnet er ein Fenster, das sagt, dass nichts
 * freigegeben ist.
 *
 * §4 ÜBER DEN NOTAUSGANG GIBT ES DAS NICHT
 * Der Server verweigert es (`gruppe/einwilligungen`, §1). Statt eines
 * Knopfes, der dann ablehnt, steht hier der Grund.
 *
 * §5 WECHSELT DER WEG ODER DIE GRUPPE, BLEIBT NICHTS STEHEN
 * Knopf, Fenster und geladener Stand leben in einem eigenen Baustein
 * (`Einwilligungsstand`), eingehängt je Gruppe. Fällt die Liste auf den
 * Notausgang zurück oder zeigt die Leitung eine andere Gruppe, wird er
 * ausgehängt — mit allem, was er geladen hatte. Stünde der Zustand im
 * äußeren Baustein, überlebte ein offenes Fenster mit dem Stand von vorhin
 * den Wechsel hin und zurück.
 */

interface Thema {
  themaId: string
  titel: string
  text: string
  kinder: { kindId: string; vorname: string; nachname: string; eingewilligt: boolean }[]
}

const KEIN_NETZ = 'Kein Netz — der Stand der Einwilligungen lässt sich gerade nicht laden.'
const uhrzeit = (d: Date) => new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' }).format(d)

export function Gruppeneinwilligungen({ unitId, weg }: {
  /** Nur für die Leitung: welche Gruppe. Die Fachkraft bekommt die ihres Dienstes. */
  unitId?: string
  /** Auf welchem Weg die Liste offen ist — über den Notausgang gibt es den Stand nicht (§4). */
  weg: string
}) {
  if (weg === 'notausgang') {
    return (
      <p className="text-xs text-gray-600 bg-white rounded-2xl border border-gray-100 px-4 py-3" data-kita="einwilligungsstand-zu">
        Wozu für die Kinder eingewilligt ist, zeigt die Liste nicht über den Notausgang — erst nach dem Einstempeln.
      </p>
    )
  }
  // §5 Der Zustand lebt im Baustein darunter — je Gruppe neu eingehängt.
  return <Einwilligungsstand key={unitId ?? ''} unitId={unitId} />
}

function Einwilligungsstand({ unitId }: { unitId?: string }) {
  // §383 Am Gruppengerät über das Gerät, sonst wie bisher (`lib/kita/abruf.ts`).
  const abruf = useKitaAbruf()
  const [offen, setOffen] = useState(false)
  const [laedt, setLaedt] = useState(false)
  const [stand, setStand] = useState<{ themen: Thema[]; um: string } | null>(null)
  const [fehler, setFehler] = useState('')
  /** Nur die Antwort auf die LETZTE Anfrage zählt — und keine, wenn das Fenster inzwischen zu ist. */
  const lauf = useRef(0)

  // §383 `vonSelbst`: Die Seite ist nur wieder sichtbar geworden — am Gruppengerät verlängert das nichts (`lib/kita/abruf.ts`).
  const laden = useCallback(async (vonSelbst = false) => {
    const meiner = ++lauf.current
    setLaedt(true); setFehler('')
    // §2 Was dasteht, ist ab jetzt überholt — es verschwindet, bis der neue Stand da ist.
    setStand(null)
    let neu: { themen: Thema[]; um: string } | null = null
    let grund = ''
    try {
      const r = await abruf(
        `/api/kita/gruppe/einwilligungen${unitId ? `?unitId=${encodeURIComponent(unitId)}` : ''}`, undefined, { vonSelbst },
      )
      const d = await r.json().catch(() => ({})) as Record<string, unknown>
      if (r.ok && Array.isArray(d.themen)) neu = { themen: d.themen as Thema[], um: uhrzeit(new Date()) }
      else {
        grund = r.status === 503 && d.error === 'offline'
          ? KEIN_NETZ
          : typeof d.error === 'string' && d.error ? d.error : 'Der Stand der Einwilligungen konnte nicht geladen werden.'
      }
    } catch {
      grund = KEIN_NETZ
    }
    if (meiner !== lauf.current) return
    setStand(neu); setFehler(grund); setLaedt(false)
  }, [unitId, abruf])

  const oeffnen = () => { setOffen(true); void laden() }
  const schliessen = () => { lauf.current++; setOffen(false); setStand(null); setFehler(''); setLaedt(false) }

  // §2 Zurück in der App, während das Fenster offen ist: neu laden.
  useEffect(() => {
    if (!offen) return
    const sichtbar = () => { if (document.visibilityState === 'visible') void laden(true) }
    document.addEventListener('visibilitychange', sichtbar)
    return () => document.removeEventListener('visibilitychange', sichtbar)
  }, [offen, laden])

  return (
    <>
      <button type="button" onClick={oeffnen} data-kita="einwilligungsstand-oeffnen"
        className="w-full min-h-[44px] bg-white rounded-2xl border border-gray-100 px-4 py-2.5 flex items-center gap-2.5 text-left">
        <FileSignature size={17} className="text-teal-700 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-navy">Einwilligungen</span>
          <span className="block text-xs text-gray-600">Wozu die Eltern für welches Kind eingewilligt haben</span>
        </span>
      </button>

      <Modal open={offen} onClose={schliessen} title="Einwilligungen" size="lg">
        <div className="space-y-4" data-kita="einwilligungsstand">
          {laedt && <p className="text-sm text-gray-500" data-kita="einwilligungsstand-laedt">Der Stand wird geladen …</p>}

          {fehler && (
            <div className="space-y-2">
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="einwilligungsstand-fehler" role="alert">
                {fehler}
              </p>
              <Button variant="ghost" className="w-full h-11 border border-gray-200" onClick={() => void laden()}>Noch einmal laden</Button>
            </div>
          )}

          {stand && (
            <>
              <div className="flex items-start gap-3">
                <p className="text-xs text-gray-600 min-w-0 flex-1" data-kita="einwilligungsstand-erklaerung">
                  Stand {stand.um} Uhr. &bdquo;Nicht eingewilligt&ldquo; heißt auch: Es hat noch niemand geantwortet. Ein
                  Widerruf gilt sofort — der Stand wird bei jedem Öffnen neu geladen.
                </p>
                <button type="button" onClick={() => void laden()} aria-label="Stand neu laden" data-kita="einwilligungsstand-neu"
                  className="shrink-0 w-11 h-11 rounded-xl border border-gray-200 flex items-center justify-center text-gray-600">
                  <RefreshCw size={16} />
                </button>
              </div>

              {stand.themen.length === 0 && (
                <p className="text-sm text-gray-600" data-kita="einwilligungsstand-leer">
                  Für diese Gruppe ist im Augenblick kein Thema freigegeben.
                </p>
              )}

              {stand.themen.map(t => {
                const ja = t.kinder.filter(k => k.eingewilligt)
                const nein = t.kinder.filter(k => !k.eingewilligt)
                return (
                  <section key={t.themaId} className="rounded-2xl border border-gray-200 p-3.5 space-y-2.5"
                    data-kita="einwilligungsstand-thema" data-thema={t.themaId}>
                    <h3 className="font-semibold text-navy break-words">{t.titel}</h3>
                    <details className="text-sm">
                      {/* §371 44 Punkte hoch. In §369 stand hier `py-1` — eine Zeile von 24 Punkten, die am
                          Telefon angetippt wird; geprüft war die Höhe nur für „Schließen" und „neu laden". */}
                      <summary className="cursor-pointer text-xs font-semibold text-gray-600 py-3.5">Wozu genau? — den Text lesen</summary>
                      <p className="mt-1 text-sm text-navy whitespace-pre-line break-words rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5"
                        data-kita="einwilligungsstand-text">
                        {t.text}
                      </p>
                    </details>
                    {t.kinder.length === 0
                      ? <p className="text-sm text-gray-600" data-kita="einwilligungsstand-ohne-kinder">Dieser Gruppe ist heute kein Kind zugeordnet.</p>
                      : (
                        <>
                          <div data-kita="einwilligungsstand-ja">
                            <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">Eingewilligt · {ja.length}</p>
                            <p className="text-sm text-navy break-words">
                              {ja.length ? ja.map(k => `${k.vorname} ${k.nachname}`).join(', ') : 'für kein Kind'}
                            </p>
                          </div>
                          <div data-kita="einwilligungsstand-nein">
                            <p className="text-xs font-semibold uppercase tracking-wide text-rose-800">Nicht eingewilligt · {nein.length}</p>
                            <p className="text-sm text-navy break-words">
                              {nein.length ? nein.map(k => `${k.vorname} ${k.nachname}`).join(', ') : 'kein Kind'}
                            </p>
                          </div>
                        </>
                      )}
                  </section>
                )
              })}
            </>
          )}

          <Button variant="ghost" className="w-full h-12 border border-gray-200" onClick={schliessen}>Schließen</Button>
        </div>
      </Modal>
    </>
  )
}
