'use client'

import { antwortInWorten, gestellteFragen, type Antwort, type Frage } from '@/lib/kita/abstimmung'

/**
 * §349 Die Fragen einer Abstimmung zum Ankreuzen — EIN Formular für Eltern und
 * für die Leitung, die für ein Kind einträgt.
 *
 * WARUM EINES
 * Dieselbe Frage muss an beiden Stellen gleich aussehen und sich gleich
 * verhalten: Welche Folgefrage erscheint, rechnet `gestellteFragen` — dieselbe
 * Regel, nach der der Server die Antwort prüft. Stünde die Rechnung zweimal
 * da, gäbe es über kurz oder lang eine Pflichtfrage, die an einer der beiden
 * Stellen niemand zu sehen bekommt.
 *
 * WAS DIESE DATEI NICHT TUT: speichern. Sie zeigt an und meldet, was
 * angekreuzt ist; wohin es geht, entscheidet, wer sie einbaut.
 */

export function Antwortfelder({ fragen, antwort, onChange, name, gesperrt = false }: {
  fragen: Frage[]
  /** Alles, was angekreuzt ist — auch bei Fragen, die gerade nicht gestellt sind. */
  antwort: Antwort
  onChange: (antwort: Antwort) => void
  /** Eindeutig je Formular auf der Seite: Daraus werden die Namen und Kennungen der Felder. */
  name: string
  gesperrt?: boolean
}) {
  const { fragen: gestellt } = gestellteFragen(fragen, antwort)

  const setze = (f: Frage, optionId: string, an: boolean) => {
    const bisher = antwort[f.id] ?? []
    const jetzt = f.art === 'eine'
      ? (an ? [optionId] : [])
      : an ? [...bisher.filter(x => x !== optionId), optionId] : bisher.filter(x => x !== optionId)
    onChange({ ...antwort, [f.id]: jetzt })
  }

  return (
    <div className="space-y-4" data-abstimmung="felder">
      {gestellt.map(f => {
        const gewaehlt = antwort[f.id] ?? []
        return (
          <fieldset key={f.id} data-abstimmung="frage" data-frage={f.id}>
            <legend className="text-sm font-semibold text-navy">
              {f.text}
              <span className="font-normal text-gray-500">
                {f.pflicht ? '' : ' (freiwillig)'}{f.art === 'mehrere' ? ' — mehrere möglich' : ''}
              </span>
            </legend>
            <div className="mt-1">
              {f.optionen.map(o => (
                // 44 Pixel hoch: Das ist die Fläche für einen Daumen, nicht nur das Kästchen.
                <label key={o.id} htmlFor={`${name}-${f.id}-${o.id}`}
                  className="flex items-center gap-3 min-h-[44px] text-[15px] text-gray-800 cursor-pointer">
                  <input
                    type={f.art === 'eine' ? 'radio' : 'checkbox'}
                    id={`${name}-${f.id}-${o.id}`} name={`${name}-${f.id}`} value={o.id}
                    className={`h-5 w-5 shrink-0 border-gray-300 text-teal-600 focus:ring-teal-500 ${f.art === 'eine' ? '' : 'rounded'}`}
                    checked={gewaehlt.includes(o.id)} disabled={gesperrt}
                    onChange={e => setze(f, o.id, e.target.checked)}
                  />
                  <span className="min-w-0 break-words">{o.text}</span>
                </label>
              ))}
            </div>
            {/* Ein Kreis lässt sich nicht wieder leer tippen — bei einer freiwilligen Frage muss das trotzdem gehen. */}
            {f.art === 'eine' && !f.pflicht && gewaehlt.length > 0 && !gesperrt && (
              <button type="button" className="text-xs font-semibold text-gray-500 underline mt-1"
                data-abstimmung="auswahl-aufheben" onClick={() => onChange({ ...antwort, [f.id]: [] })}>
                Auswahl aufheben
              </button>
            )}
          </fieldset>
        )
      })}
    </div>
  )
}

/** Eine gespeicherte Antwort in Worten — je beantworteter Frage ihr Text und das Angekreuzte. */
export function AntwortInWorten({ fragen, antwort, leer = 'Noch keine Antwort' }: {
  fragen: Frage[]; antwort: Antwort | null; leer?: string
}) {
  const worte = antwort ? antwortInWorten(fragen, antwort) : []
  if (worte.length === 0) return <p className="text-sm text-gray-500" data-abstimmung="worte">{leer}</p>
  return (
    <ul className="text-sm text-gray-800 space-y-0.5" data-abstimmung="worte">
      {/* Nach der Stelle, nicht nach dem Text: Zwei Fragen dürfen gleich lauten. */}
      {worte.map((w, i) => (
        <li key={i}>
          <span className="text-gray-500">{w.frage}</span>{' '}
          <span className="font-semibold text-navy">{w.antworten.join(', ')}</span>
        </li>
      ))}
    </ul>
  )
}

/** Der Tag in Worten — „Fr., 18.12.2026". Gerechnet in UTC: Ein Tag ist ein Tag, keine Uhrzeit. */
export function tagInWorten(iso: string): string {
  const [j, m, t] = iso.split('-').map(Number)
  return new Date(Date.UTC(j, m - 1, t)).toLocaleDateString('de-DE', {
    weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC',
  })
}
