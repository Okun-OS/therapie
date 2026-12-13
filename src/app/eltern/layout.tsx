import type { Metadata } from 'next'

/**
 * §305 Der Eltern-Bereich — und die Einladung, die in ihn hineinführt.
 *
 * Zwei Angaben für den Browser, beide wegen der Einladung:
 *
 *   • Kein Verweis nach außen trägt die Adresse dieser Seiten mit sich. In
 *     der Adresse der Einladung steht der Schlüssel; ein Browser gibt beim
 *     Folgen eines Verweises sonst an, von welcher Seite jemand kommt.
 *   • Suchmaschinen nehmen diese Seiten nicht auf.
 */
export const metadata: Metadata = {
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
}

export default function ElternWurzel({ children }: { children: React.ReactNode }) {
  return children
}
