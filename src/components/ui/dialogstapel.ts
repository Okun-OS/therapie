'use client'

import { useEffect, useRef } from 'react'

/**
 * §355 Was alle Dialoge gemeinsam haben: die Taste Escape und der Fokus.
 *
 * WAS VORHER WAR
 * Die Masken (`Modal`) und die Nachfrage vor dem Löschen (`ConfirmDialog`)
 * schlossen nur über ihre Knöpfe oder einen Klick daneben. Die Taste Escape
 * tat nichts, und der Fokus blieb auf der Seite DAHINTER: Ein Vorleseprogramm
 * sagte den Dialog nicht an, und wer mit der Tastatur arbeitet, drückte Enter
 * auf dem Knopf, der den Dialog geöffnet hatte.
 *
 * DER OBERSTE, NICHT ALLE
 * Über einer Maske kann eine Nachfrage liegen („Wirklich löschen?"). Escape
 * schließt dann die Nachfrage — und nur sie. Deshalb führen die offenen
 * Dialoge Buch (`stapel`); gehandelt wird nur für den, der zuoberst liegt.
 * Ein Dialog, der sich mit Escape NICHT schließen lässt (`schliessen: null`),
 * liegt trotzdem auf dem Stapel: Sonst schlösse die Taste den darunter.
 */
const stapel: object[] = []

export function useDialog(
  offen: boolean,
  schliessen: (() => void) | null,
  /** Das Element des Dialogs — oder das, was beim Öffnen den Fokus bekommen soll. */
  ziel: React.RefObject<HTMLElement | null>,
) {
  const zu = useRef(schliessen)
  zu.current = schliessen

  useEffect(() => {
    if (!offen) return
    const ich = {}
    stapel.push(ich)
    const taste = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || stapel[stapel.length - 1] !== ich) return
      zu.current?.()
    }
    document.addEventListener('keydown', taste)

    /*
     * Der Fokus geht in den Dialog — außer es steht schon etwas darin (ein
     * Feld mit `autoFocus`). Beim Schließen geht er dorthin zurück, wo er war.
     */
    const vorher = document.activeElement as HTMLElement | null
    const el = ziel.current
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true })

    return () => {
      document.removeEventListener('keydown', taste)
      const i = stapel.indexOf(ich)
      if (i >= 0) stapel.splice(i, 1)
      if (vorher && document.contains(vorher)) vorher.focus({ preventScroll: true })
    }
  }, [offen, ziel])
}
