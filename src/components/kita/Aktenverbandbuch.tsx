'use client'

import { useState } from 'react'
import { BriefcaseMedical } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Verbandbuch, Vorfallformular } from './Verbandbuch'

/**
 * §397 Das Verbandbuch in der Kinderakte — die Sicht der Leitung.
 *
 * WORUM ES GEHT
 * Die Gruppe sieht im Dienst den heutigen Tag und was noch offen ist (§396).
 * Alles andere — der Eintrag von vor drei Wochen, der zurückgezogene, der mit
 * den informierten Eltern — war bis hierher auf keinem Bildschirm zu finden,
 * nur in der Auskunft eines Kindes. Hier steht es: alles zu EINEM Kind, die
 * neuesten zuerst.
 *
 * ZWEI KNÖPFE, KEIN ABSCHNITT, DER MITLÄDT
 * Wie in der Gruppenliste lädt der Inhalt erst beim Öffnen, und jedes Öffnen
 * steht im Zugriffsprotokoll (bei diesem Kind). Wer die Akte wegen einer
 * Telefonnummer öffnet, hat damit nicht ins Verbandbuch gesehen.
 *
 * NACHTRAGEN FÜR EINEN VERGANGENEN TAG
 * Die Eltern melden eine Woche später, dass der Arm gebrochen war, und
 * niemand hatte den Sturz festgehalten: Dann trägt die Leitung nach, mit dem
 * Tag des Vorfalls. Dass der Eintrag später kam, steht von selbst dabei.
 *
 * Derselbe Baustein wie in der Liste (`Verbandbuch.tsx`), mit `kindId` statt
 * der Gruppe. Diese Datei gehört NICHT zu dem, was am Gruppengerät erscheint
 * — deshalb darf sie selbst abschicken.
 */

const jetztInBerlin = () =>
  new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' }).format(new Date())

async function senden(pfad: string, methode: 'POST' | 'DELETE', daten?: Record<string, unknown>) {
  try {
    const r = await fetch(pfad, {
      method: methode, headers: { 'Content-Type': 'application/json' }, body: daten ? JSON.stringify(daten) : undefined,
    })
    return { ok: r.ok, body: await r.json().catch(() => ({})) as Record<string, unknown> }
  } catch {
    return { ok: false, body: { error: 'Keine Verbindung — nichts wurde festgehalten.' } }
  }
}

export function Aktenverbandbuch({ kind, heute }: {
  kind: { id: string; vorname: string; nachname: string }
  /** Der Tag im Betrieb, wie die Akte ihn nennt. */
  heute: string
}) {
  const [nachtragen, setNachtragen] = useState(false)
  const [sendet, setSendet] = useState(false)
  /** Nach dem Nachtragen: Das Fenster dahinter soll beim nächsten Öffnen frisch sein — es lädt ohnehin bei jedem Öffnen. */
  const schicke: typeof senden = async (pfad, methode, daten) => {
    setSendet(true)
    try { return await senden(pfad, methode, daten) } finally { setSendet(false) }
  }

  return (
    <section className="space-y-3" data-kita="akte-verbandbuch">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
        <BriefcaseMedical size={13} /> Erste Hilfe
      </h3>
      {/* Je Kind neu eingehängt: Ein offenes Fenster wandert nicht zur nächsten Akte mit. */}
      <Verbandbuch key={kind.id} kindId={kind.id} notausgang={false} kinder={[]} onAenderung={() => undefined} />
      <button type="button" onClick={() => setNachtragen(true)} data-kita="akte-vorfall"
        className="w-full min-h-[44px] rounded-2xl border border-gray-200 px-4 py-2.5 text-sm text-navy font-semibold flex items-center gap-2 text-left">
        <BriefcaseMedical size={16} className="text-gray-400 shrink-0" /> Erste Hilfe nachtragen …
      </button>

      <Modal open={nachtragen} onClose={() => setNachtragen(false)} title={`Erste Hilfe — ${kind.vorname} ${kind.nachname}`}>
        {nachtragen && (
          <Vorfallformular kind={kind} tag={heute} jetzt={jetztInBerlin()} ruht={sendet} mitTag senden={schicke}
            onFertig={() => setNachtragen(false)} onAbbrechen={() => setNachtragen(false)} />
        )}
      </Modal>
    </section>
  )
}
