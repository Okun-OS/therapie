import type { Metadata } from 'next'

/**
 * §398 Das Verbandbuch eines Hauses zum Ausdrucken — für Leitung und Träger.
 * Ohne Anmeldung zeigt die Seite nichts; die Angaben hier halten auch ihre
 * Adresse aus Suchmaschinen heraus.
 */
export const metadata: Metadata = {
  title: 'Verbandbuch',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
}

export default function VerbandbuchWurzel({ children }: { children: React.ReactNode }) {
  return children
}
