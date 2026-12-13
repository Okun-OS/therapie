'use client'

import { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle2, XCircle, Info, X } from 'lucide-react'

type ToastType = 'success' | 'error' | 'info'

interface Toast {
  id: number
  message: string
  type: ToastType
}

interface ToastContextValue {
  /**
   * §354 `dauerMs`: wie lange die Meldung steht. Von Haus aus vier Sekunden —
   * genug für „Gespeichert", zu kurz für einen Satz, auf den es ankommt
   * („Die E-Mail an die Eltern ist NICHT hinausgegangen"). Wer so einen Satz
   * zeigt, gibt die Zeit mit.
   */
  showToast: (message: string, type?: ToastType, dauerMs?: number) => void
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined)

const ICONS: Record<ToastType, typeof CheckCircle2> = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
}

const STYLES: Record<ToastType, string> = {
  success: 'bg-green-50 border-green-200 text-green-800',
  error: 'bg-red-50 border-red-200 text-red-800',
  info: 'bg-blue-50 border-blue-200 text-blue-800',
}

const ICON_COLOR: Record<ToastType, string> = {
  success: 'text-green-600',
  error: 'text-red-600',
  info: 'text-blue-600',
}

let nextId = 1

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const showToast = useCallback((message: string, type: ToastType = 'success', dauerMs: number = 4000) => {
    const id = nextId++
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => removeToast(id), dauerMs)
  }, [removeToast])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/*
        §354 Zwei Fehler standen hier, beide im ganzen Programm, beide gefunden von
        `pruefungen/browser/kita-elternpost.mjs`, als der Satz zur E-Mail dazukam:
        (1) Die Meldung stand nicht oben rechts, sondern am ENDE der Seite, und ihr Kreuz ließ sich nicht
            anklicken. Die Klassen dafür (`top-4`, `pointer-events-auto`) standen zwar hier — aber Tailwind las
            `src/lib` nicht, sie kamen nie im Stylesheet an. Behoben in `tailwind.config.ts`.
        (2) Auf dem Telefon von Rand zu Rand (links 16, rechts 16), ab 640 Punkten rechts oben. Vorher stand hier
            für jede Breite „rechts 16, volle Breite, höchstens 384": Auf einem Telefon mit 390 Punkten begann die
            Meldung damit 10 Punkte LINKS vom Bildschirm — Rand und Rundung fehlten.
      */}
      {/*
        §355 `z-[10050]`: über den Masken (9999) und der Bildansicht (10000). Hier stand 9999 — dieselbe Höhe wie
        die Masken, und weil eine Maske später ins Dokument kommt, lag sie DARÜBER: Nach „Übernehmen" in der Akte
        war von „Erklärung übernommen" nur der Rand neben dem Dialog zu lesen (gesehen am Bild zu §360).
      */}
      <div className="fixed top-4 right-4 left-4 sm:left-auto z-[10050] flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none">
        {toasts.map(toast => {
          const Icon = ICONS[toast.type]
          return (
            <div
              key={toast.id}
              // §338 Ein Name, an dem eine Prüfung im Browser die Meldung findet — sie steht nur vier Sekunden da.
              data-meldung={toast.type}
              // §355 Ein Vorleseprogramm sagt die Meldung an: einen Fehler sofort, alles andere, wenn es so weit ist.
              role={toast.type === 'error' ? 'alert' : 'status'}
              /*
               * §404 Ein Klick irgendwo auf die Meldung nimmt sie weg — nicht nur einer auf ihr kleines Kreuz.
               *
               * Seit §399 liegen die Meldungen ÜBER den Masken (vorher darunter, und nicht zu lesen). Damit
               * können sie etwas zudecken, das jemand gerade braucht: Stehen zwei untereinander, liegt die
               * zweite über dem Kreuz einer hohen Maske; am Telefon reicht dafür eine längere. Wer dorthin
               * tippte, traf die Meldung, und nichts geschah, bis sie nach vier Sekunden von selbst ging
               * (§403 — gefunden von `kita-heimweg.mjs` in der Kette zu §399, die genau so die Akte nicht
               * schließen konnte). Jetzt geht die Meldung mit dem ersten Tipp, und der zweite trifft, was
               * darunter liegt.
               *
               * Die Ausnahme: Wer in der Meldung Text MARKIERT hat — um einen Fehler abzuschreiben —, behält
               * sie; das Loslassen der Maus ist auch ein Klick.
               */
              onClick={e => {
                const auswahl = window.getSelection()
                if (auswahl && !auswahl.isCollapsed && e.currentTarget.contains(auswahl.anchorNode)) return
                removeToast(toast.id)
              }}
              className={`pointer-events-auto flex items-start gap-2 rounded-xl border px-4 py-3 shadow-lg animate-slide-up cursor-pointer ${STYLES[toast.type]}`}
            >
              <Icon size={18} className={`flex-shrink-0 mt-0.5 ${ICON_COLOR[toast.type]}`} />
              <p className="text-sm font-medium flex-1">{toast.message}</p>
              <button onClick={() => removeToast(toast.id)} aria-label="Meldung schließen" className="flex-shrink-0 opacity-60 hover:opacity-100">
                <X size={14} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within a ToastProvider')
  return ctx
}
