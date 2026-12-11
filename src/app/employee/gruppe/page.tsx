'use client'

import { useState } from 'react'
import { Blocks, BookOpen, ChevronRight } from 'lucide-react'
import { Gruppenliste } from '@/components/kita/Gruppenliste'
import { Gruppenbuch } from '@/components/kita/Gruppenbuch'
import { KitaTermine } from '@/components/kita/KitaTermine'
import { KitaPinKarte } from '@/components/kita/KitaPinKarte'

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
 *
 * §326 DAS GRUPPENBUCH DARUNTER
 * Zugeklappt. Es öffnet sich erst, wenn jemand es aufschlägt: Jedes Öffnen
 * steht im Zugriffsprotokoll, und wer nur ein Kind anmelden will, soll dort
 * nicht jedes Mal auch als Leserin des Gruppenbuchs stehen.
 *
 * §346 DIE TERMINE GANZ UNTEN — UND OFFEN
 * Anders als das Gruppenbuch stehen sie gleich da, auch außerhalb des
 * Dienstes: In einem Termin steht nichts über ein Kind, also gibt es nichts
 * zu protokollieren und nichts an den Dienst zu binden. Wann der Elternabend
 * ist, will man am Abend vorher wissen.
 *
 * §385 DIE EIGENE PIN — GANZ UNTEN UND ZUGEKLAPPT
 * Für das Tablet im Gruppenraum. Man legt sie einmal fest und braucht die
 * Karte dann lange nicht; deshalb steht sie unter allem, was täglich gebraucht
 * wird, und nur als eine Zeile. Wo im Haus kein Gruppengerät steht (und keine
 * PIN da ist), steht hier gar nichts — das entscheidet die Karte selbst.
 */
export default function MeineGruppe() {
  const [buch, setBuch] = useState(false)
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

      {buch ? <Gruppenbuch /> : (
        <button type="button" data-kita="buch-aufschlagen" onClick={() => setBuch(true)}
          className="w-full bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-3 text-left">
          <BookOpen size={20} className="text-teal-600 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-navy">Gruppenbuch</span>
            <span className="block text-xs text-gray-500">Eine Notiz zum Tag schreiben — und nachlesen, was in den letzten Tagen war.</span>
          </span>
          <ChevronRight size={18} className="text-gray-400 shrink-0" />
        </button>
      )}

      <KitaTermine kompakt />

      <KitaPinKarte zugeklappt />
    </div>
  )
}
