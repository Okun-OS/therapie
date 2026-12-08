'use client'

import { Blocks } from 'lucide-react'
import { Gruppenliste } from '@/components/kita/Gruppenliste'

/**
 * §302 „Gruppe" — die Tagesliste der Fachkraft.
 *
 * Welche Gruppe sich hier öffnet, steht nicht auf dieser Seite und in keiner
 * Einstellung: Es ist die Gruppe des heutigen Dienstes. Wer heute in einer
 * anderen Gruppe aushilft, steht im Dienstplan in dieser Gruppe und sieht
 * deshalb heute diese — ohne dass jemand eine Berechtigung umstellen müsste.
 *
 * Außerhalb des Dienstes zeigt die Seite keine Kinder, sondern sagt, warum
 * sie zu ist. Das ist Absicht und kein Fehler: Das private Telefon trägt
 * die Namen der Kinder nur, solange die Fachkraft für sie da ist.
 */
export default function MeineGruppe() {
  return (
    <div className="px-4 pt-4 pb-2 space-y-4 max-w-2xl mx-auto">
      <div>
        <h1 className="text-navy font-bold text-xl flex items-center gap-2">
          <Blocks size={20} className="text-teal-600" /> Gruppe
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Wer da ist, wer fehlt, wer abholen darf — für die Gruppe deines heutigen Dienstes.
        </p>
      </div>
      <Gruppenliste />
    </div>
  )
}
