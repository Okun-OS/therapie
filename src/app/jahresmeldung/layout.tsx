import type { Metadata } from 'next'

/**
 * §317 Die Druckansicht einer festgehaltenen Jahresmeldung — für Leitung und
 * Träger. Ohne Anmeldung zeigt die Seite nichts; die Angaben hier halten
 * auch ihre Adresse aus Suchmaschinen heraus.
 */
export const metadata: Metadata = {
  title: 'Jahresmeldung',
  robots: { index: false, follow: false },
}

export default function JahresmeldungWurzel({ children }: { children: React.ReactNode }) {
  return children
}
