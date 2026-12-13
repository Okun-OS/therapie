'use client'

import { useCallback, useEffect, useState } from 'react'
import { CalendarDays, Loader2, RefreshCw } from 'lucide-react'
import { fehlertext } from '@/lib/kita/fehlertext'
import { Terminliste, type Terminanzeige } from '@/components/kita/Terminliste'

/**
 * §346 „Termine" im Eltern-Bereich.
 *
 * WAS HIER STEHT
 * Was in der Einrichtung ansteht und die eigenen Kinder betrifft: Termine für
 * das ganze Haus, Termine der Gruppe des Kindes, Schließzeiten. An jeder
 * Zeile steht, für welches Kind — wer zwei Kinder in zwei Gruppen hat, sieht
 * sonst nicht, zu welchem Elternabend er gehen soll.
 *
 * WAS NICHT
 * Termine anderer Gruppen, Termine nur für das Team, die Namen der Gruppen.
 * Das entscheidet nicht diese Datei: Es verlässt den Server nicht. Die
 * Anfrage trägt auch nichts, womit sich ein Haus oder eine Gruppe auswählen
 * ließe.
 *
 * NUR ZUM LESEN. Zu- und Absagen gehören zu den Abstimmungen, nicht hierher.
 */

interface Daten { heute: string; termine: Terminanzeige[] }

export function ElternTermine() {
  const [d, setD] = useState<Daten | null>(null)
  const [fehler, setFehler] = useState('')
  const [laedt, setLaedt] = useState(true)

  const laden = useCallback(async () => {
    setLaedt(true)
    try {
      const r = await fetch('/api/eltern/termine')
      const rumpf = await r.json().catch(() => ({}))
      if (r.ok) { setD(rumpf as Daten); setFehler('') }
      else setFehler(fehlertext(rumpf, 'Die Termine konnten nicht geladen werden.'))
    } catch {
      // Das Kennwort, aus dem `fehlertext` den Satz für „keine Verbindung" macht.
      setFehler(fehlertext({ error: 'offline' }, ''))
    }
    setLaedt(false)
  }, [])
  useEffect(() => { void laden() }, [laden])

  // Zurück in der App oder wieder im Netz: Der Stand von vorhin gilt nicht mehr.
  useEffect(() => {
    const sichtbar = () => { if (document.visibilityState === 'visible') void laden() }
    const wiederDa = () => { void laden() }
    document.addEventListener('visibilitychange', sichtbar)
    window.addEventListener('online', wiederDa)
    return () => {
      document.removeEventListener('visibilitychange', sichtbar)
      window.removeEventListener('online', wiederDa)
    }
  }, [laden])

  return (
    <div className="space-y-4" data-eltern="termine">
      <div>
        <h1 className="text-navy font-bold text-xl flex items-center gap-2">
          <CalendarDays size={20} className="text-teal-600" /> Termine
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Was in den nächsten Monaten ansteht — für Ihr Kind, seine Gruppe und das ganze Haus.
        </p>
      </div>

      {fehler && (
        <div className="bg-white rounded-2xl border border-gray-100 p-4 text-sm text-gray-700 space-y-2" role="alert"
          data-eltern="termine-fehler">
          <p>{fehler}</p>
          <button type="button" onClick={() => void laden()}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700">
            <RefreshCw size={14} /> Noch einmal versuchen
          </button>
        </div>
      )}

      {/* Der Stand von vorhin bleibt nur stehen, solange nichts schiefging — sonst stünde unter der Fehlermeldung eine Liste, die keiner mehr bestätigt. */}
      {!fehler && (
        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          {d
            ? <Terminliste termine={d.termine} heute={d.heute}
                leer="In den nächsten vier Monaten steht nichts an, das Ihr Kind betrifft." />
            : laedt && (
              <span className="inline-flex items-center gap-2 text-sm text-gray-500">
                <Loader2 size={16} className="animate-spin" /> Wird geladen …
              </span>
            )}
        </div>
      )}
    </div>
  )
}
