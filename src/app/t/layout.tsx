import type { Metadata } from 'next'

/**
 * §312 Die Seite an der Tür.
 *
 * Dieselben zwei Angaben wie beim Eltern-Bereich, und aus demselben Grund:
 * In der Adresse steht die Kennung des Schilds.
 *
 *   • Kein Verweis nach außen trägt die Adresse mit sich.
 *   • Suchmaschinen nehmen die Seite nicht auf. Ein Schild hängt öffentlich
 *     an einer Tür, und seine Adresse beweist nichts — in einer Trefferliste
 *     hat sie trotzdem nichts verloren.
 */
export const metadata: Metadata = {
  title: 'An der Tür',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
}

export default function TuerWurzel({ children }: { children: React.ReactNode }) {
  return children
}
