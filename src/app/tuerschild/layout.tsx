import type { Metadata } from 'next'

/**
 * §311 Das Druckblatt eines Türschilds — für die Leitung.
 *
 * Auf dem Blatt steht die Adresse des Schilds, als Text und als Code. Die
 * Seite selbst zeigt ohne Anmeldung nichts; die beiden Angaben hier sorgen
 * dafür, dass auch ihre Adresse nirgends auftaucht, wo sie nicht hingehört.
 */
export const metadata: Metadata = {
  title: 'Türschild',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
}

export default function TuerschildWurzel({ children }: { children: React.ReactNode }) {
  return children
}
