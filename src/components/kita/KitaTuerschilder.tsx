'use client'

import { useCallback, useEffect, useState } from 'react'
import { DoorOpen, Loader2, Plus, Printer, Copy, RefreshCw, Power, Check } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/lib/toast-context'
import { fehlertext } from '@/lib/kita/fehlertext'

/**
 * §311 Die Türschilder eines Hauses — anlegen, ausdrucken, erneuern,
 * abschalten.
 *
 * WAS DIE LEITUNG HIER BEKOMMT
 * Für jede Tür eine Adresse. Sie steht als QR-Code auf einem Blatt zum
 * Ausdrucken und gehört — dieselbe Adresse — auf einen NFC-Aufkleber
 * daneben. Aufkleber für ein paar Euro, sonst braucht es nichts.
 *
 * WAS SIE WISSEN MUSS, BEVOR SIE EINES AUFHÄNGT
 * Das Schild ist Bequemlichkeit, kein Nachweis: Es lässt sich
 * abfotografieren, und wer das Foto hat, kann von zu Hause aus melden. Das
 * steht hier ausdrücklich, weil ein Schild an der Tür so aussieht, als
 * bewiese es etwas. Was zählt, ist die Bestätigung durch die Gruppe.
 */

interface Schild {
  id: string; bezeichnung: string; locationId: string; unitId: string | null
  gruppe: string | null; aktiv: boolean; adresse: string
}
interface Daten {
  standorte: { id: string; name: string }[]
  gruppen: { id: string; name: string; locationId: string }[]
  schilder: Schild[]
}

async function anfrage(pfad: string, methode: string, daten?: unknown) {
  try {
    const r = await fetch(pfad, {
      method: methode, headers: { 'Content-Type': 'application/json' },
      body: daten === undefined ? undefined : JSON.stringify(daten),
    })
    return { ok: r.ok, body: await r.json().catch(() => ({})) as Record<string, any> }
  } catch {
    return { ok: false, body: { error: 'Keine Verbindung.' } as Record<string, any> }
  }
}

export function KitaTuerschilder() {
  const { showToast } = useToast()
  const [d, setD] = useState<Daten | null>(null)
  const [fehler, setFehler] = useState('')
  const [neu, setNeu] = useState(false)
  const [ort, setOrt] = useState('')
  const [tuer, setTuer] = useState('')          // '' = Eingang, sonst die Gruppe
  const [name, setName] = useState('')
  const [meldung, setMeldung] = useState('')
  const [kopiert, setKopiert] = useState<string | null>(null)

  const laden = useCallback(async () => {
    const r = await anfrage('/api/kita/tuerschilder', 'GET')
    if (r.ok) {
      setD(r.body as Daten); setFehler('')
      setOrt(alt => alt || (r.body.standorte?.[0]?.id ?? ''))
    } else setFehler(fehlertext(r.body, 'Die Türschilder konnten nicht geladen werden.'))
  }, [])
  useEffect(() => { void laden() }, [laden])

  if (!d) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500">
        {fehler || <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>}
      </div>
    )
  }

  const gruppenHier = d.gruppen.filter(g => g.locationId === ort)
  // Der Vorschlag für den Namen: die Gruppe — oder „Eingang".
  const vorschlag = tuer ? gruppenHier.find(g => g.id === tuer)?.name ?? '' : 'Eingang'
  const ortName = (id: string) => d.standorte.find(s => s.id === id)?.name ?? ''

  const anlegen = async () => {
    setMeldung('')
    const r = await anfrage('/api/kita/tuerschilder', 'POST', {
      locationId: ort, unitId: tuer || null, bezeichnung: name.trim() || vorschlag,
    })
    if (r.ok) {
      setNeu(false); setName(''); setTuer('')
      showToast('Türschild angelegt', 'success'); await laden()
    } else setMeldung(fehlertext(r.body, 'Das Schild konnte nicht angelegt werden.'))
  }
  const aendern = async (id: string, daten: Record<string, unknown>, erfolg: string) => {
    const r = await anfrage(`/api/kita/tuerschilder/${id}`, 'PATCH', daten)
    if (r.ok) { showToast(erfolg, 'success'); await laden() }
    else showToast(fehlertext(r.body, 'Das hat nicht geklappt.'), 'error')
  }
  const kopieren = async (s: Schild) => {
    try {
      await navigator.clipboard.writeText(s.adresse)
      setKopiert(s.id)
      setTimeout(() => setKopiert(k => k === s.id ? null : k), 2500)
    } catch {
      showToast('Die Adresse ließ sich nicht kopieren — sie steht auf dem Blatt zum Ausdrucken.', 'error')
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" data-kita="tuerschilder">
      <div className="flex items-start gap-3">
        <DoorOpen size={20} className="text-teal-600 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <h2 className="font-bold text-navy">Türschilder</h2>
          <p className="text-sm text-gray-600 mt-1">
            Ein Schild je Tür. Eltern halten das Telefon daran oder scannen den Code — und ihr
            Kind ist gemeldet: beim Bringen als &bdquo;da&ldquo;, beim Abholen als &bdquo;weg&ldquo;. Die Gruppe
            bestätigt beides; vorher zählt es nicht.
          </p>
        </div>
      </div>

      <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
        Das Schild ist Bequemlichkeit, kein Nachweis. Es lässt sich abfotografieren, und wer das
        Foto hat, kann von zu Hause aus melden. Deshalb bestätigt die Gruppe jede Meldung — und
        deshalb lässt sich ein Schild erneuern, wenn seine Adresse die Runde gemacht hat.
      </p>

      {d.schilder.length === 0 && !neu && (
        <p className="text-sm text-gray-500">Noch kein Türschild angelegt.</p>
      )}

      <div className="space-y-2">
        {d.schilder.map(s => (
          <div key={s.id} data-tuerschild={s.id} data-aktiv={s.aktiv ? '1' : '0'}
            className={`rounded-xl border px-3.5 py-3 ${s.aktiv ? 'border-gray-200' : 'border-gray-100 bg-gray-50'}`}>
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className={`font-semibold ${s.aktiv ? 'text-navy' : 'text-gray-500'}`}>{s.bezeichnung}</p>
                <p className="text-xs text-gray-500">
                  {[
                    // Nicht „Gruppe …" davor: Heißt die Gruppe „Gruppe 1",
                    // stand hier „Gruppe Gruppe 1".
                    s.gruppe ? `Gruppenraum: ${s.gruppe}` : 'Eingang — alle Gruppen des Hauses',
                    d.standorte.length > 1 ? ortName(s.locationId) : null,
                  ].filter(Boolean).join(' · ')}
                </p>
              </div>
              <span className={`text-[11px] font-semibold px-2 py-1 rounded-lg shrink-0 ${
                s.aktiv ? 'bg-teal-50 text-teal-700' : 'bg-gray-200 text-gray-600'}`}>
                {s.aktiv ? 'in Betrieb' : 'abgeschaltet'}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2.5 text-xs font-semibold">
              {s.aktiv && (
                <>
                  <a href={`/tuerschild/${s.id}`} target="_blank" rel="noreferrer" data-kita="schild-blatt"
                    className="text-brand-dark flex items-center gap-1">
                    <Printer size={12} /> Blatt zum Ausdrucken
                  </a>
                  <button className="text-brand-dark flex items-center gap-1" onClick={() => kopieren(s)} data-kita="schild-kopieren">
                    {kopiert === s.id ? <Check size={12} /> : <Copy size={12} />}
                    {kopiert === s.id ? 'Kopiert' : 'Adresse für den NFC-Aufkleber kopieren'}
                  </button>
                  <button className="text-gray-600 flex items-center gap-1" data-kita="schild-erneuern"
                    onClick={() => {
                      if (window.confirm(`„${s.bezeichnung}" erneuern? Der alte Aufkleber und der alte Ausdruck führen danach zu nichts mehr — beide müssen ersetzt werden.`)) {
                        void aendern(s.id, { erneuern: true }, 'Erneuert — bitte neu ausdrucken und den Aufkleber neu bespielen')
                      }
                    }}>
                    <RefreshCw size={12} /> Erneuern
                  </button>
                </>
              )}
              <button className={`flex items-center gap-1 ${s.aktiv ? 'text-red-700' : 'text-teal-700'}`}
                data-kita="schild-schalten"
                onClick={() => void aendern(s.id, { aktiv: !s.aktiv }, s.aktiv ? 'Abgeschaltet' : 'Wieder in Betrieb')}>
                <Power size={12} /> {s.aktiv ? 'Abschalten' : 'Wieder einschalten'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {neu ? (
        <div className="rounded-xl border border-gray-200 p-3.5 space-y-3" data-kita="schild-neu">
          {d.standorte.length > 1 && (
            <label className="block text-sm font-semibold text-navy">Haus
              <select value={ort} onChange={e => { setOrt(e.target.value); setTuer('') }} name="schild-ort"
                className="mt-1.5 w-full h-11 rounded-xl border border-gray-200 px-3 text-sm font-normal text-navy bg-white">
                {d.standorte.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </label>
          )}
          <label className="block text-sm font-semibold text-navy">Welche Tür?
            <select value={tuer} onChange={e => setTuer(e.target.value)} name="schild-tuer"
              className="mt-1.5 w-full h-11 rounded-xl border border-gray-200 px-3 text-sm font-normal text-navy bg-white">
              <option value="">Der Eingang — für alle Gruppen des Hauses</option>
              {gruppenHier.map(g => <option key={g.id} value={g.id}>Gruppenraum: {g.name}</option>)}
            </select>
          </label>
          <Input label="Was auf dem Schild steht" name="schild-name" value={name} placeholder={vorschlag}
            onChange={e => setName(e.target.value)} maxLength={80}
            hint="Leer gelassen, steht dort der Vorschlag." />
          {meldung && <p className="text-sm text-red-700">{meldung}</p>}
          <div className="flex gap-2">
            <Button size="sm" className="flex-1" onClick={anlegen} data-kita="schild-anlegen">Anlegen</Button>
            <Button size="sm" variant="ghost" className="border border-gray-200" onClick={() => { setNeu(false); setMeldung('') }}>Abbrechen</Button>
          </div>
        </div>
      ) : (
        <Button size="sm" variant="ghost" className="border border-gray-200" onClick={() => setNeu(true)} data-kita="schild-hinzu">
          <Plus size={15} /> Türschild anlegen
        </Button>
      )}
    </div>
  )
}
