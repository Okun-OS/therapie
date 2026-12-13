'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDialog } from './dialogstapel'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  /**
   * §342 Ein Klick neben den Dialog schließt ihn — außer hier steht `false`.
   *
   * Für eine Maske, in der jemand Zahlen eingegeben hat: Ein Klick daneben (beim Markieren eines Feldes über den
   * Rand hinaus, auf dem Tablett mit dem Handballen) nähme sonst alles Eingegebene mit. Geschlossen wird sie dann
   * mit ihrem Knopf.
   *
   * §355 Für die Taste Escape gilt dasselbe: Wo ein Klick daneben schließt, schließt auch sie — und wo nicht, nicht.
   */
  schliesstAmRand?: boolean
}

export function Modal({ open, onClose, title, children, size = 'md', schliesstAmRand = true }: ModalProps) {
  const [mounted, setMounted] = useState(false)
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => { setMounted(true) }, [])
  useDialog(mounted && open, schliesstAmRand ? onClose : null, dialog)

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
      window.dispatchEvent(new CustomEvent('modal:open'))
    } else {
      document.body.style.overflow = ''
      window.dispatchEvent(new CustomEvent('modal:close'))
    }
    return () => {
      document.body.style.overflow = ''
      window.dispatchEvent(new CustomEvent('modal:close'))
    }
  }, [open])

  if (!mounted || !open) return null

  const sizes = {
    sm: 'max-w-sm',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  }

  return createPortal(
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 9999, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
      onClick={schliesstAmRand ? onClose : undefined}
    >
      {/*
        §293 `role="dialog"` und `aria-modal` — zweierlei Nutzen.
        Vorlesende Hilfsmittel sagen damit „Dialog" an und halten den Leser
        darin, statt ihn durch die Seite dahinter wandern zu lassen. Und eine
        Prüfung kann den Dialog von der Seite dahinter UNTERSCHEIDEN: Ohne
        diesen Anker las die Prüfung zu §293 den ganzen Bildschirm, und zwei
        ihrer Zeilen bestanden auch dann, wenn der Dialog gar nicht da war —
        der Name stand im Plan dahinter, der Dienstname in der Liste.
      */}
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        {...(typeof title === 'string' ? { 'aria-label': title } : {})}
        className={cn(
          'w-full bg-white shadow-2xl animate-slide-up outline-none',
          'rounded-2xl',
          'max-h-[90vh] overflow-y-auto',
          sizes[size]
        )}
        style={{ margin: '0 auto' }}
        onClick={e => e.stopPropagation()}
      >
        {title && (
          // §355 Die Kopfzeile bleibt stehen, wenn die Maske länger ist als das Fenster: Titel und Kreuz sind
          // dann immer zu sehen — vorher rollten beide mit dem Inhalt weg.
          <div className="sticky top-0 z-10 bg-white rounded-t-2xl flex items-center justify-between p-5 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-navy">{title}</h2>
            {/* §342 Der Knopf trug nur ein Zeichen — ein Vorleseprogramm sagte „Schaltfläche" und sonst nichts. */}
            <button onClick={onClose} aria-label="Schließen" className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
              <X size={20} className="text-gray-500" />
            </button>
          </div>
        )}
        <div className="p-5">{children}</div>
      </div>
    </div>,
    document.body
  )
}
