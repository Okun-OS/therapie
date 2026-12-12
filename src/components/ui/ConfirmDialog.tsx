'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle } from 'lucide-react'
import { useDialog } from './dialogstapel'

interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Löschen',
  cancelLabel = 'Abbrechen',
  danger = true,
}: ConfirmDialogProps) {
  const [mounted, setMounted] = useState(false)
  const abbrechen = useRef<HTMLButtonElement>(null)
  const kennung = useId()

  useEffect(() => { setMounted(true) }, [])
  // §355 Escape heißt „Abbrechen", und der Fokus steht beim Öffnen auf „Abbrechen": Wer ohne hinzusehen Enter
  // drückt, löscht nichts.
  useDialog(mounted && open, onClose, abbrechen)

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  if (!mounted || !open) return null

  return createPortal(
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 9999, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
      onClick={onClose}
    >
      {/*
        §355 `role="alertdialog"` und `aria-modal` — wie bei den Masken (§293). Vorher trug die Nachfrage keines
        von beiden: Ein Vorleseprogramm las „Termin löschen?" als Text irgendwo auf der Seite, und eine Prüfung
        im Browser, die den Dialog suchte, fand keinen. „alert", weil sie eine Antwort verlangt, bevor es
        weitergeht.
      */}
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${kennung}-titel`}
        aria-describedby={`${kennung}-text`}
        style={{ width: '100%', maxWidth: '24rem', backgroundColor: '#fff', borderRadius: '1rem', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6">
          {danger && (
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-50 mx-auto mb-4">
              <AlertTriangle size={24} className="text-red-500" />
            </div>
          )}
          <h2 id={`${kennung}-titel`} className="text-lg font-semibold text-navy text-center mb-2">{title}</h2>
          <p id={`${kennung}-text`} className="text-sm text-gray-500 text-center mb-6">{message}</p>
          <div className="flex gap-3">
            <button
              ref={abbrechen}
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              {cancelLabel}
            </button>
            <button
              onClick={() => { onConfirm(); onClose() }}
              className={
                danger
                  ? 'flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-white bg-red-500 hover:bg-red-600 transition-colors'
                  : 'flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-white bg-navy hover:bg-navy/90 transition-colors'
              }
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
