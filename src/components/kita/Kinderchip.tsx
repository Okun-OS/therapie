'use client'

import { useEffect, useRef, useState } from 'react'
import { Tag } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/lib/toast-context'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import { chipInWorten, chipnummerPruefen } from '@/lib/kita/chip'

/** Was die Akte über den Chip eines Kindes weiß — nie die Nummer. */
export interface ChipInAkte { endung: string; ausgegebenAm: string }

const FELD = 'h-10 px-3 rounded-lg border border-gray-200 text-sm text-navy bg-white'

/**
 * §392 Der Chip in der Kinderakte.
 *
 * §1 WAS HIER STEHT, UND WAS NICHT
 * Ob das Kind einen Chip hat, worauf seine Nummer endet und seit wann. Die
 * Nummer selbst steht nirgends — der Server kennt sie nicht (§390). Getippt
 * oder eingelesen wird sie hier nur, um sie abzuschicken; danach ist das
 * Feld leer.
 *
 * §2 MIT EINEM LESEGERÄT AM RECHNER
 * genügt es, ins Feld zu klicken und den Chip vorzuhalten: Das Gerät tippt
 * die Nummer und drückt Enter — und Enter schickt ab.
 *
 * §3 ERSETZT WIRD NUR, WAS DIE LEITUNG GESEHEN HAT
 * Steht in dieser Akte „kein Chip", geht die Nummer OHNE „ersetzen" hinaus.
 * Hat das Kind inzwischen von jemand anderem einen bekommen, lehnt der Server
 * ab (§390) — die Akte lädt nach, der Chip steht da, und die Nummer bleibt im
 * Feld: Jetzt kann die Leitung entscheiden, ob sie ihn ersetzen will.
 *
 * §4 EINE HANDLUNG ZUR ZEIT
 * Auch über die Eingabetaste: Die Knöpfe sind gesperrt, solange etwas läuft
 * — die Taste in einem Feld wäre es nicht (dieselbe Lehre wie bei der Karte
 * für die PIN, §385).
 */
export function Kinderchip({ kindId, vorname, chip, beendet, onGespeichert }: {
  kindId: string
  vorname: string
  chip: ChipInAkte | null
  beendet: boolean
  onGespeichert: () => void | Promise<void>
}) {
  const { showToast } = useToast()
  const [nummer, setNummer] = useState('')
  const [ersetzt, setErsetzt] = useState(false)
  const [sendet, setSendet] = useState(false)
  const [meldung, setMeldung] = useState('')
  const laeuft = useRef(false)

  // Ein anderes Kind: Nichts Getipptes wandert mit.
  useEffect(() => { setNummer(''); setErsetzt(false); setMeldung('') }, [kindId])

  const schicke = async (methode: 'PUT' | 'DELETE', rumpf: Record<string, unknown>) => {
    try {
      const antwort = await fetch(`/api/kita/kinder/${kindId}/chip`, {
        method: methode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rumpf),
      })
      return { ok: antwort.ok, body: await antwort.json().catch(() => ({})) as Record<string, unknown> }
    } catch {
      return { ok: false, body: { error: KEINE_VERBINDUNG } as Record<string, unknown> }
    }
  }

  const zuweisen = async () => {
    if (laeuft.current) return
    const p = chipnummerPruefen(nummer)
    if (!p.ok) { setMeldung(p.text); return }
    laeuft.current = true
    setMeldung(''); setSendet(true)
    // „ersetzen" nur, wenn hier ein Chip STAND und die Leitung ihn ersetzen wollte (§3).
    const r = await schicke('PUT', { nummer: p.nummer, ...(chip && ersetzt ? { ersetzen: true } : {}) })
    laeuft.current = false
    setSendet(false)
    if (!r.ok) {
      setMeldung(fehlertext(r.body, 'Der Chip konnte nicht zugewiesen werden.'))
      if (r.body.grund === 'hat_schon') await onGespeichert()
      return
    }
    setNummer(''); setErsetzt(false)
    showToast(chip ? 'Chip ersetzt' : 'Chip zugewiesen', 'success')
    await onGespeichert()
  }

  const wegnehmen = async () => {
    if (laeuft.current) return
    if (!window.confirm(`Den Chip von ${vorname} wegnehmen? Er meldet danach niemanden mehr an — zum Beispiel, weil er `
      + 'verloren gegangen ist. Ein neuer lässt sich jederzeit zuweisen.')) return
    laeuft.current = true
    setMeldung(''); setSendet(true)
    const r = await schicke('DELETE', {})
    laeuft.current = false
    setSendet(false)
    if (!r.ok) { setMeldung(fehlertext(r.body, 'Der Chip konnte nicht weggenommen werden.')); return }
    setNummer(''); setErsetzt(false)
    showToast('Chip weggenommen', 'success')
    await onGespeichert()
  }

  const feld = (knopf: string) => (
    <form className="flex flex-wrap items-center gap-2" data-kita="chip-form"
      onSubmit={e => { e.preventDefault(); void zuweisen() }}>
      <input type="text" name="chipnummer" value={nummer} onChange={e => setNummer(e.target.value)}
        aria-label="Nummer des Chips" placeholder="Nummer des Chips" autoComplete="off" autoCapitalize="characters"
        spellCheck={false} maxLength={64} className={`${FELD} w-full sm:w-64`} />
      <Button type="submit" size="sm" loading={sendet} disabled={sendet} data-kita="chip-zuweisen">{knopf}</Button>
      {chip && (
        <Button type="button" size="sm" variant="ghost" disabled={sendet} data-kita="chip-abbrechen"
          onClick={() => { setErsetzt(false); setNummer(''); setMeldung('') }}>
          Abbrechen
        </Button>
      )}
    </form>
  )

  return (
    <section className="space-y-3" data-kita="chip">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
        <Tag size={13} /> Chip
      </h3>
      <p className="text-xs text-gray-500">
        Für Kinder, die allein kommen: Hält {vorname} den Chip an das Tablet der Gruppe, steht {vorname} dort als
        &bdquo;gemeldet&ldquo; — da ist {vorname} erst, wenn es jemand aus der Gruppe bestätigt. Auf dem Chip steht nichts über{' '}
        {vorname}, und seine Nummer wird nicht gespeichert: nur, woran sie wiederzuerkennen ist.
      </p>

      {chip ? (
        <div className="space-y-2">
          <p className="text-sm text-navy" data-kita="chip-stand">{chipInWorten(chip)}</p>
          {!ersetzt && (
            <div className="flex flex-wrap gap-2">
              {!beendet && (
                <Button type="button" size="sm" variant="secondary" disabled={sendet} data-kita="chip-ersetzen"
                  onClick={() => { setErsetzt(true); setMeldung('') }}>
                  Durch einen anderen ersetzen
                </Button>
              )}
              <Button type="button" size="sm" variant="ghost" className="border border-gray-200" disabled={sendet}
                data-kita="chip-wegnehmen" onClick={() => void wegnehmen()}>
                Wegnehmen
              </Button>
            </div>
          )}
          {ersetzt && !beendet && (
            <>
              <p className="text-xs text-gray-500">
                Der bisherige Chip meldet danach niemanden mehr an.
              </p>
              {feld('Ersetzen')}
            </>
          )}
        </div>
      ) : beendet ? (
        <p className="text-sm text-gray-600" data-kita="chip-beendet">
          Die Betreuung ist beendet — ein Chip wird dann nicht mehr zugewiesen.
        </p>
      ) : (
        <>
          <p className="text-sm text-gray-600" data-kita="chip-keiner">{vorname} hat keinen Chip.</p>
          {feld('Zuweisen')}
          <p className="text-xs text-gray-400">
            Mit einem Lesegerät am Rechner: ins Feld klicken und den Chip vorhalten.
          </p>
        </>
      )}

      {meldung && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" role="alert" data-kita="chip-meldung">
          {meldung}
        </p>
      )}
    </section>
  )
}
