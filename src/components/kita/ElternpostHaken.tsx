import type { ReactNode } from 'react'

/**
 * §354 Der Haken „Eltern eine E-Mail schicken" — derselbe in drei Masken
 * (neuer Termin, neue Abstimmung, Teilnehmerliste).
 *
 * VON HAUS AUS AUS, und der Satz darunter sagt, warum man es sich überlegt:
 * Eine E-Mail lässt sich nicht zurückholen. Wer die Termine eines ganzen
 * Jahres hintereinander einträgt, schickt sonst jeder Familie dreißig
 * Nachrichten.
 *
 * `children` sagt, WAS in der Nachricht steht — an jeder der drei Stellen
 * etwas anderes, und die Leitung soll es wissen, bevor sie den Haken setzt.
 */
export function ElternpostHaken({ id, checked, onChange, titel = 'Eltern eine E-Mail schicken', children }: {
  id: string
  checked: boolean
  onChange: (an: boolean) => void
  titel?: string
  children: ReactNode
}) {
  return (
    <label className="flex items-start gap-2 text-sm text-gray-800" data-kita="elternpost">
      <input
        type="checkbox" id={id}
        className="h-4 w-4 mt-0.5 shrink-0 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
        checked={checked} onChange={e => onChange(e.target.checked)}
      />
      <span className="min-w-0">
        <span className="font-semibold text-navy">{titel}</span>
        <span className="block text-xs text-gray-500">
          {children} Eine E-Mail lässt sich nicht zurückholen.
        </span>
      </span>
    </label>
  )
}
