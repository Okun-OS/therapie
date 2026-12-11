'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronRight, KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/lib/toast-context'
import { fehlertext } from '@/lib/kita/fehlertext'
import { PIN_TEXT } from '@/lib/kita/geraet'
import { pinEingabe, pinkarte } from '@/lib/kita/geraeteverwaltung'

/**
 * §385 Die Karte für die eigene PIN fürs Gruppengerät.
 *
 * WARUM ES SIE GIBT
 * Seit §382 kann ein Tablet im Gruppenraum stehen, das sich nur mit der PIN
 * einer Fachkraft öffnet — und seit §383 hat es seine Seite. Festlegen konnte
 * eine PIN bis hierher niemand: Den Weg gab es am Server, eine Oberfläche
 * dazu nicht.
 *
 * WO SIE STEHT
 * Auf „Gruppe" bei der Fachkraft, zugeklappt und ganz unten — man braucht sie
 * einmal und dann lange nicht. Dort gibt es sie nur, wo sie zu etwas führt
 * (`pinkarte`: im Haus steht ein Gerät, oder es ist schon eine PIN da). Auf
 * der Seite der Leitung steht sie immer und offen (`immer`).
 *
 * WAS SIE NICHT KANN
 * Die PIN zeigen. Am Server liegt nur ein Siegel; was hier getippt wird,
 * steht als Punkte da und verlässt die Seite genau einmal. Deshalb zweimal
 * tippen (`pinEingabe`): Ein Vertipper fiele sonst erst am Tablet auf.
 *
 * WARUM DIE FELDER KEINE PASSWORTFELDER SIND
 * Zwei Passwortfelder mit demselben Inhalt hält ein Browser für „Passwort
 * ändern" und bietet an, das gespeicherte Passwort dieser Seite zu ersetzen —
 * durch die PIN. Wer das bestätigt, kommt beim nächsten Anmelden nicht mehr
 * hinein und weiß nicht, warum. Deshalb Textfelder mit Zifferntastatur, die
 * der Browser sich nicht merkt (`autoComplete="off"` — sonst schlüge er die
 * PIN beim nächsten Mal als Eingabe vor), und die Punkte macht das
 * Stylesheet (`-webkit-text-security`). Ein Browser, der das nicht kennt,
 * zeigt die Ziffern beim Tippen; das ist der kleinere Schaden.
 *
 * §385 BEIM LADEN GILT EINE AUSKUNFT
 * Die Lehre aus §383: Beim Entwickeln baut React jede Seite zweimal auf. Ohne
 * Abräumen fragt die Karte zweimal und nimmt beide Antworten — und was die
 * zweite heilt, sieht keine Prüfung, die nur auf das Ende schaut. Deshalb
 * zählt `folge` mit: Eine Antwort gilt nur, wenn seit ihrer Frage nichts
 * Neueres begonnen hat — kein zweiter Aufbau, kein Festlegen, kein Löschen.
 */

interface Pinauskunft {
  moeglich: boolean; gesetzt: boolean; gesetztAm: string | null; pauseBis: string | null
  geraetImHaus: boolean; min: number; max: number
}

async function anfrage(methode: string, daten?: unknown) {
  try {
    const r = await fetch('/api/kita/pin', {
      method: methode, headers: { 'Content-Type': 'application/json' },
      body: daten === undefined ? undefined : JSON.stringify(daten),
    })
    return { ok: r.ok, body: await r.json().catch(() => ({})) as Record<string, any> }
  } catch {
    return { ok: false, body: { error: 'offline' } as Record<string, any> }
  }
}

export function KitaPinKarte({ immer = false, zugeklappt = false, anstoss = 0, onGeaendert }: {
  /** Auf der Seite der Leitung: immer zeigen, auch ohne Gerät im Haus. */
  immer?: boolean
  /** Bei der Fachkraft: erst eine Zeile, die sich aufschlagen lässt. */
  zugeklappt?: boolean
  /** Ändert sich die Zahl, liest die Karte neu — die Leitung hat nebenan eine PIN entzogen, vielleicht die eigene. */
  anstoss?: number
  onGeaendert?: () => void
}) {
  const { showToast } = useToast()
  const [stand, setStand] = useState<Pinauskunft | null>(null)
  const [fehler, setFehler] = useState('')
  const [offen, setOffen] = useState(!zugeklappt)
  const [pin, setPin] = useState('')
  const [wdh, setWdh] = useState('')
  const [meldung, setMeldung] = useState('')
  const [laeuft, setLaeuft] = useState(false)
  const folge = useRef(0)
  const beschaeftigt = useRef(false)

  const lesen = useCallback(async () => {
    const nummer = ++folge.current
    const r = await anfrage('GET')
    if (nummer !== folge.current) return
    if (r.ok) { setStand(r.body as Pinauskunft); setFehler('') }
    else setFehler(fehlertext(r.body, 'Der Stand deiner PIN konnte nicht geladen werden.'))
  }, [])
  const abgebaut = useCallback(() => { folge.current++ }, [])
  useEffect(() => {
    void lesen()
    return abgebaut
  }, [lesen, abgebaut, anstoss])

  // Vor der ersten Auskunft steht nichts da — auch kein „Wird geladen": Bei
  // den meisten, die „Gruppe" öffnen, kommt hier nie etwas (kein Gerät im Haus).
  if (!stand) {
    return immer && fehler
      ? <p className="text-sm text-red-700" data-kita="pin-fehler">{fehler}</p>
      : null
  }
  const karte = pinkarte(stand, immer)
  if (!karte.zeigen) return null

  /**
   * Schreiben: `folge` vor UND nach der Anfrage weiterzählen. Davor, damit
   * eine Auskunft, die schon unterwegs ist, nicht mehr gilt; danach, damit
   * auch eine nicht gilt, die WÄHREND des Schreibens losging und den Stand
   * von vorher trägt. Der neue Stand kommt aus der Antwort auf das Schreiben.
   *
   * Und eines nach dem anderen (`beschaeftigt`): Die Knöpfe sind beim
   * Schreiben gesperrt, die Eingabetaste in einem Feld ist es nicht. Ein
   * „Löschen" und ein „Festlegen" zugleich — und was die Karte danach zeigt,
   * entschiede die Antwort, die zuletzt ankommt, nicht das, was am Server
   * zuletzt geschah. `null`, wenn schon eines unterwegs ist.
   */
  const schreiben = async (methode: 'PUT' | 'DELETE', daten?: unknown) => {
    if (beschaeftigt.current) return null
    beschaeftigt.current = true; setLaeuft(true); folge.current++
    const r = await anfrage(methode, daten)
    folge.current++; beschaeftigt.current = false; setLaeuft(false)
    return r
  }

  const festlegen = async () => {
    const p = pinEingabe(pin, wdh)
    if (!p.ok) { setMeldung(p.fehler); return }
    setMeldung('')
    const r = await schreiben('PUT', { pin: p.pin })
    if (!r) return
    if (!r.ok) { setMeldung(fehlertext(r.body, 'Die PIN konnte nicht festgelegt werden.')); return }
    setPin(''); setWdh('')
    setStand(alt => alt && {
      ...alt, gesetzt: r.body.gesetzt === true, gesetztAm: r.body.gesetztAm ?? null, pauseBis: r.body.pauseBis ?? null,
    })
    showToast('PIN festgelegt — sie gilt sofort', 'success')
    onGeaendert?.()
  }

  const loeschen = async () => {
    if (!window.confirm('Deine PIN löschen? Das Tablet im Gruppenraum kannst du danach nicht mehr entsperren, bis du eine neue festlegst. Ist gerade ein Tablet mit deiner PIN offen, sperrt es sich sofort.')) return
    setMeldung('')
    const r = await schreiben('DELETE')
    if (!r) return
    if (!r.ok) { setMeldung(fehlertext(r.body, 'Die PIN konnte nicht gelöscht werden.')); return }
    setPin(''); setWdh('')
    setStand(alt => alt && { ...alt, gesetzt: false, gesetztAm: null, pauseBis: null })
    showToast('PIN gelöscht', 'success')
    onGeaendert?.()
  }

  if (!offen) {
    return (
      <button type="button" data-kita="pin-aufschlagen" onClick={() => setOffen(true)}
        className="w-full bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-3 text-left">
        <KeyRound size={20} className="text-teal-600 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block font-bold text-navy">PIN fürs Gruppengerät</span>
          <span className="block text-xs text-gray-500" data-kita="pin-kurz">
            {karte.ruht ?? (stand.gesetzt
              ? 'Du hast eine PIN — hier änderst oder löschst du sie.'
              : 'Noch keine PIN — ohne sie kannst du das Tablet im Gruppenraum nicht entsperren.')}
          </span>
        </span>
        <ChevronRight size={18} className="text-gray-400 shrink-0" />
      </button>
    )
  }

  const feld = 'mt-1.5 w-full h-11 rounded-xl border border-gray-200 px-3 text-base tracking-[0.3em] text-navy bg-white [-webkit-text-security:disc]'
  return (
    <div data-kita="pin-karte" data-gesetzt={stand.gesetzt ? '1' : '0'}
      className={immer ? 'rounded-xl border border-gray-200 p-3.5 space-y-3' : 'bg-white rounded-2xl border border-gray-100 p-5 space-y-3'}>
      <div className="flex items-start gap-3">
        <KeyRound size={20} className="text-teal-600 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-navy">{karte.titel}</h3>
          <p className="text-sm text-gray-600 mt-1" data-kita="pin-satz">{karte.satz}</p>
        </div>
      </div>

      {karte.ruht && (
        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2" data-kita="pin-ruht">
          {karte.ruht}
        </p>
      )}

      {stand.moeglich && (
        <form className="space-y-3" noValidate autoComplete="off" onSubmit={e => { e.preventDefault(); void festlegen() }}>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block text-sm font-semibold text-navy" htmlFor="kita-pin-neu">
              {stand.gesetzt ? 'Neue PIN' : 'PIN'}
              <input id="kita-pin-neu" name="pin-neu" type="text" inputMode="numeric" pattern="[0-9]*"
                autoComplete="off" maxLength={stand.max} value={pin} className={feld}
                onChange={e => { setPin(e.target.value); setMeldung('') }} />
            </label>
            <label className="block text-sm font-semibold text-navy" htmlFor="kita-pin-wdh">
              Noch einmal
              <input id="kita-pin-wdh" name="pin-wdh" type="text" inputMode="numeric" pattern="[0-9]*"
                autoComplete="off" maxLength={stand.max} value={wdh} className={feld}
                onChange={e => { setWdh(e.target.value); setMeldung('') }} />
            </label>
          </div>
          <p className="text-xs text-gray-500">
            {PIN_TEXT.laenge} Nicht lauter gleiche Ziffern und keine Reihe wie 1234 — das Tablet steht
            in einem Raum, in dem viele zusehen. Nimm nicht die PIN deiner Bankkarte.
          </p>
          {meldung && <p className="text-sm text-red-700" data-kita="pin-meldung">{meldung}</p>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" type="submit" loading={laeuft} data-kita="pin-festlegen">
              {stand.gesetzt ? 'Neue PIN festlegen' : 'PIN festlegen'}
            </Button>
            {stand.gesetzt && (
              <Button size="sm" type="button" variant="ghost" className="border border-gray-200 text-red-700"
                disabled={laeuft} onClick={() => void loeschen()} data-kita="pin-loeschen">
                PIN löschen
              </Button>
            )}
          </div>
        </form>
      )}
    </div>
  )
}
