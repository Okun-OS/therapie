'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { CloudOff, RefreshCw, AlertTriangle, Check } from 'lucide-react'
import {
  alle, entfernen, aktualisieren, beurteilen, schlangenText, verworfene, verworfenMerken,
  verworfenErledigt, type Vorgang, type Verworfen,
} from '@/lib/warteschlange'

/**
 * §138 Der Treiber, der die Warteschlange leert — und die Leiste, die zeigt,
 * was noch wartet.
 *
 * WARUM KEIN HINTERGRUND-DIENST
 * Der übliche Weg wäre „Background Sync" im Service Worker. Den gibt es auf
 * iPhones nicht, und genau dorthin soll die App. Also wird nachgereicht, wenn
 * die App offen ist: beim Start, sobald das Netz zurückkommt, und alle halbe
 * Minute. Das genügt — der Weg aus dem Keller nach oben dauert länger.
 *
 * DIE SCHLANGE HÄLT AN, WENN ETWAS HAKT
 * Nachgereicht wird strikt der Reihe nach, und beim ersten Vorgang, der nicht
 * durchgeht, ist Schluss für diesen Durchlauf. Sonst käme „gehen" vor „kommen"
 * an, der Server lehnte es zu Recht ab, und die Zeit wäre trotzdem verloren.
 *
 * WAS VERWORFEN WIRD, WIRD GESAGT
 * Bei etwas, das über Lohn entscheidet, ist „ist wohl nicht durchgegangen"
 * keine zulässige Antwort. Jeder verworfene Vorgang bleibt als Meldung stehen,
 * bis jemand sie wegklickt.
 *
 * §313 AUCH ÜBER DIESES BAUTEIL HINAUS
 * Die Leiste kann vom Bildschirm verschwinden und neu entstehen — beim
 * Wechsel zwischen zwei Bereichen, beim Neuladen, an der Tür beim
 * Wiederkommen des Netzes. Zwei Dinge dürfen daran nicht hängen:
 *
 *   • Die Hinweise auf Verworfenes. Sie liegen deshalb im Speicher des
 *     Browsers (`verworfene`), nicht im Zustand dieses Bauteils.
 *   • „Nur ein Durchlauf gleichzeitig". Der Riegel dafür gilt deshalb für
 *     die ganze Seite, nicht je Leiste — sonst schickten zwei Leisten, die
 *     sich gerade ablösen, denselben Vorgang beide.
 */

/** Ereignis, mit dem andere Teile der App auf Änderungen reagieren. */
export const SCHLANGE_EREIGNIS = 'okun:warteschlange'

export function schlangeGeaendert() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SCHLANGE_EREIGNIS))
  }
}

/** Läuft gerade ein Durchlauf — in irgendeiner Leiste dieser Seite? */
let durchlaufLaeuft = false

/**
 * So lange darf ein einzelner Vorgang unterwegs sein. Ohne Grenze hielte eine
 * Anfrage, die im Funkloch hängt, den Riegel oben fest — und damit jede
 * weitere Übertragung, bis der Browser von selbst aufgibt (das dauert
 * Minuten). Danach gilt sie als nicht angekommen und wird wiederholt.
 */
const FRIST_JE_VORGANG_MS = 20000

export function Warteschlange({ anrede = 'du' }: {
  /**
   * §313 Im Eltern-Bereich spricht die Einrichtung mit Eltern — mit „Sie".
   * Überall sonst duzt das Programm die Beschäftigten.
   */
  anrede?: 'du' | 'sie'
} = {}) {
  const [wartend, setWartend] = useState<Vorgang[]>([])
  const [online, setOnline] = useState(true)
  const [uebertraegt, setUebertraegt] = useState(false)
  const [verworfen, setVerworfen] = useState<Verworfen[]>([])
  const [gerade, setGerade] = useState(0)
  // Steht dieses Bauteil noch auf dem Bildschirm? Ein Durchlauf, der es
  // überlebt, schreibt nicht mehr in seinen Zustand.
  const steht = useRef(true)
  useEffect(() => { steht.current = true; return () => { steht.current = false } }, [])

  const lesen = useCallback(() => { setWartend(alle()); setVerworfen(verworfene()) }, [])

  const senden = useCallback(async () => {
    // Nur ein Durchlauf gleichzeitig — sonst schickt jeder Takt dasselbe
    // noch einmal und der Server bekommt Stempel doppelt.
    if (durchlaufLaeuft) return
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return

    const schlange = alle()
    if (schlange.length === 0) return

    durchlaufLaeuft = true
    setUebertraegt(true)
    let erledigt = 0
    let abgewiesen = 0

    try {
      for (const vorgang of schlange) {
        let status: number | null = null
        let fehlertext: string | undefined
        const abbruch = new AbortController()
        const frist = setTimeout(() => abbruch.abort(), FRIST_JE_VORGANG_MS)
        try {
          const r = await fetch(vorgang.pfad, {
            method: vorgang.methode,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(vorgang.daten),
            signal: abbruch.signal,
          })
          status = r.status
          if (!r.ok) {
            const d = await r.json().catch(() => ({}))
            fehlertext = d.error
          }
        } catch {
          status = null
        } finally {
          clearTimeout(frist)
        }

        const urteil = beurteilen(status, fehlertext, vorgang.versuche)

        if (urteil.ausgang === 'erledigt') {
          entfernen(vorgang.id)
          erledigt++
          continue
        }
        if (urteil.ausgang === 'verworfen') {
          entfernen(vorgang.id)
          verworfenMerken(vorgang.id, urteil.text ?? 'Nicht übernommen.')
          abgewiesen++
          continue
        }
        // Wiederholen: Zähler hoch und ABBRECHEN — die Reihenfolge muss halten.
        aktualisieren(vorgang.id, {
          versuche: vorgang.versuche + 1,
          letzterFehler: fehlertext ?? 'keine Verbindung',
        })
        break
      }
    } finally {
      // Der Riegel fällt in JEDEM Fall — bliebe er nach einem Fehler oben
      // liegen, würde bis zum nächsten Neuladen nichts mehr übertragen.
      durchlaufLaeuft = false
    }

    if (steht.current) {
      setUebertraegt(false)
      setGerade(g => g + erledigt)
      lesen()
    }
    // Auch wenn nur etwas VERWORFEN wurde: Wer zuhört (die Seite an der Tür,
    // „Meine Kinder", eine Leiste, die diese gerade ablöst), soll es erfahren.
    if (erledigt > 0 || abgewiesen > 0) schlangeGeaendert()
  }, [lesen])

  useEffect(() => {
    lesen()
    senden()

    const wiederDa = () => { setOnline(true); senden() }
    const weg = () => setOnline(false)
    window.addEventListener('online', wiederDa)
    window.addEventListener('offline', weg)
    window.addEventListener(SCHLANGE_EREIGNIS, lesen)
    setOnline(navigator.onLine !== false)

    const takt = setInterval(senden, 30000)
    return () => {
      window.removeEventListener('online', wiederDa)
      window.removeEventListener('offline', weg)
      window.removeEventListener(SCHLANGE_EREIGNIS, lesen)
      clearInterval(takt)
    }
  }, [lesen, senden])

  // Die Meldung über Erfolg verschwindet von selbst — die über Verworfenes nicht.
  useEffect(() => {
    if (gerade === 0) return
    const t = setTimeout(() => setGerade(0), 4000)
    return () => clearTimeout(t)
  }, [gerade])

  if (wartend.length === 0 && verworfen.length === 0 && online && gerade === 0) return null

  return (
    <div className="px-4 pt-3 space-y-2">
      {!online && (
        <div className="flex items-center gap-2.5 rounded-2xl bg-gray-800 text-white px-4 py-3">
          <CloudOff size={17} className="shrink-0" />
          <p className="text-xs flex-1">
            {anrede === 'sie'
              ? 'Kein Netz. Was Sie jetzt melden, wird gemerkt und später übertragen — mit der Uhrzeit von jetzt.'
              : 'Kein Netz. Was du jetzt tust, wird gemerkt und später übertragen — mit der Uhrzeit von jetzt.'}
          </p>
        </div>
      )}

      {wartend.length > 0 && (
        <div className="flex items-center gap-2.5 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3">
          <RefreshCw size={16} className={`text-amber-600 shrink-0 ${
            uebertraegt ? 'animate-spin' : ''}`} />
          <p className="text-xs text-amber-900 flex-1">{schlangenText(wartend)}</p>
          {online && !uebertraegt && (
            <button onClick={senden} className="text-xs font-semibold text-amber-900 shrink-0">
              Jetzt
            </button>
          )}
        </div>
      )}

      {gerade > 0 && wartend.length === 0 && (
        <div className="flex items-center gap-2.5 rounded-2xl bg-green-50 border border-green-200 px-4 py-3">
          <Check size={16} className="text-green-600 shrink-0" />
          <p className="text-xs text-green-900">
            {gerade === 1 ? 'Eintrag übertragen.' : `${gerade} Einträge übertragen.`}
          </p>
        </div>
      )}

      {verworfen.map(v => (
        <div key={v.id}
          className="flex items-start gap-2.5 rounded-2xl bg-red-50 border border-red-200 px-4 py-3">
          <AlertTriangle size={16} className="text-red-600 shrink-0 mt-0.5" />
          <p className="text-xs text-red-900 flex-1">{v.text}</p>
          <button
            onClick={() => { verworfenErledigt(v.id); setVerworfen(verworfene()) }}
            className="text-xs font-semibold text-red-900 shrink-0"
          >
            OK
          </button>
        </div>
      ))}
    </div>
  )
}
