'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Gruppenbuch } from './Gruppenbuch'
import { Gescheitert } from './Gescheitert'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'

/**
 * §326 Der Reiter „Gruppenbuch" der Leitung: Haus und Gruppe wählen, dann
 * das Buch dieser Gruppe (`Gruppenbuch`).
 *
 * Die Auswahl kommt ohne ein einziges Kind aus — erst das Buch selbst lädt
 * Namen, und erst das steht im Zugriffsprotokoll.
 */
interface Auswahl {
  heute: string
  standorte: { id: string; name: string }[]
  gruppen: { id: string; name: string; locationId: string }[]
}

export function KitaGruppenbuch() {
  const [a, setA] = useState<Auswahl | null>(null)
  const [fehler, setFehler] = useState('')
  const [versuch, setVersuch] = useState(0)
  const [hausWahl, setHausWahl] = useState<string | null>(null)
  const [gruppeWahl, setGruppeWahl] = useState<string | null>(null)

  const laufend = useRef(0)
  useEffect(() => {
    const nummer = ++laufend.current
    setFehler('')
    fetch('/api/kita/gruppenbuch')
      .then(async r => ({ ok: r.ok, body: await r.json().catch(() => ({})) }))
      .catch(() => ({ ok: false, body: { error: KEINE_VERBINDUNG } }))
      .then(r => {
        if (nummer !== laufend.current) return
        if (!r.ok) { setFehler(fehlertext(r.body, 'Die Gruppen konnten nicht geladen werden.')); return }
        setA(r.body as Auswahl)
      })
  }, [versuch])

  if (fehler) return <Gescheitert name="gruppenbuch-auswahl" text={fehler} nochmal={() => setVersuch(n => n + 1)} />
  if (!a) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500" data-kita="gruppenbuch-auswahl-laedt">
        <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>
      </div>
    )
  }

  // Eine Wahl, die es nicht (mehr) gibt, gilt nicht — dann das erste Haus und dessen erste Gruppe.
  const haus = a.standorte.find(s => s.id === hausWahl)?.id ?? a.standorte[0]?.id ?? null
  const gruppen = a.gruppen.filter(g => g.locationId === haus)
  const gruppe = gruppen.find(g => g.id === gruppeWahl)?.id ?? gruppen[0]?.id ?? null

  return (
    <div className="space-y-3" data-kita="gruppenbuch-reiter">
      <div className="flex flex-wrap gap-3">
        {a.standorte.length > 1 && (
          <label className="block text-sm font-semibold text-navy">Haus
            <select name="buch-haus" value={haus ?? ''} onChange={e => { setHausWahl(e.target.value); setGruppeWahl(null) }}
              className="mt-1.5 block h-11 rounded-xl border border-gray-200 px-3 text-sm text-navy bg-white">
              {a.standorte.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
        )}
        {gruppen.length > 0 && (
          <label className="block text-sm font-semibold text-navy">Gruppe
            <select name="buch-gruppe" value={gruppe ?? ''} onChange={e => setGruppeWahl(e.target.value)}
              className="mt-1.5 block h-11 rounded-xl border border-gray-200 px-3 text-sm text-navy bg-white">
              {gruppen.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </label>
        )}
      </div>

      {gruppe ? (
        // `key`: Eine andere Gruppe beginnt wieder bei heute — nicht an dem Tag, an dem die vorige aufgeschlagen war.
        <Gruppenbuch key={gruppe} unitId={gruppe} />
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500" data-kita="gruppenbuch-ohne-gruppe">
          An diesem Standort gibt es noch keine Gruppen. Gruppen werden als Einheiten in der
          Dienstplanung angelegt — dieselben, in denen die Fachkräfte eingeplant werden.
        </div>
      )}
    </div>
  )
}
