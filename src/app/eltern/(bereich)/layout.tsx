'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { ElternRahmen } from '@/components/eltern/ElternRahmen'

/**
 * §305 Der Eltern-Bereich: `/eltern`, `/eltern/termine` (§346), `/eltern/abstimmungen` (§349) und `/eltern/konto`.
 *
 * WAS HIER GEPRÜFT WIRD — UND WAS NICHT
 * Nur, ob jemand angemeldet ist. Ob dieses Konto Elternrechte hat, entscheidet
 * NICHT diese Datei: Das hängt an einem bestätigten Kontakt in der Kinderakte
 * und kann sich ändern, während die Seite offen ist — die Einrichtung
 * entzieht den Zugang, oder eine Erzieherin nimmt gerade die Einladung für
 * ihr eigenes Kind an. Was der Browser über das Konto weiß, ist eine Kopie
 * vom letzten Laden. Die Seite fragt deshalb die Schnittstelle und zeigt,
 * was die antwortet; eine Weiche hier wäre eine zweite Wahrheit, die der
 * ersten hinterherläuft.
 *
 * Die Einladung (`/eltern/einladung/…`) liegt bewusst AUSSERHALB dieser
 * Gruppe: Wer eingeladen wird, hat noch kein Konto.
 *
 * §313 OHNE NETZ
 * Dann bleibt die Frage „wer ist angemeldet?" ohne Antwort. Die erste
 * Fassung schickte in dem Fall zur Anmeldung — die ohne Netz niemanden
 * anmeldet. Wer ohne Netz in der Garderobe die App öffnete, stand damit vor
 * einer Sackgasse, und die Warteschlange dahinter hat nie jemand erreicht.
 * Jetzt bleibt die Seite stehen: „Meine Kinder" zeigt, was das Telefon noch
 * weiß (die Vornamen), und merkt die Meldung. Verraten wird dabei nichts —
 * vom Server kommt ohne Netz ohnehin nichts.
 */
export default function ElternLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, ohneNetz } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !user && !ohneNetz) router.replace('/login')
  }, [user, isLoading, ohneNetz, router])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-navy border-t-brand rounded-full animate-spin" />
      </div>
    )
  }
  if (!user && !ohneNetz) return null

  return <ElternRahmen>{children}</ElternRahmen>
}
