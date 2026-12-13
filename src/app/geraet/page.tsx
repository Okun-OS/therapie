import type { Metadata } from 'next'
import { Gruppengeraet } from '@/components/kita/Gruppengeraet'

/**
 * §383 Die Seite, die ein Tablet zum Gruppengerät macht — und es danach ist.
 *
 * Ohne Anmeldung, und das ist der Sinn (§382): Das Tablet trägt nie die
 * Sitzung eines Menschen. Was es ausweist, ist der Keks, den es beim Koppeln
 * bekommt; was es öffnet, ist die PIN einer Fachkraft. Ohne beides zeigt die
 * Seite ein Feld für den Code und sonst nichts.
 *
 * Die Adresse soll in keiner Suchmaschine stehen und an keine fremde Seite
 * weitergegeben werden.
 */
export const metadata: Metadata = {
  title: 'Gruppengerät',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
}

export default function GeraetSeite() {
  return <Gruppengeraet />
}
