'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Users, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/lib/toast-context'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import { besetzungsregelPruefen, fachkraefteFuer, type Besetzungsregel } from '@/lib/kita/bedarf'

/**
 * §320 Die Besetzungsregel eines Hauses — ansehen und (die Träger-Ebene) einstellen.
 *
 * KEINE VOREINGESTELLTEN ZAHLEN
 * Das Formular beginnt mit EINER Altersgrenze (drei Jahre) und leeren
 * Feldern. Eine vorbelegte Zahl sähe aus wie eine Vorschrift und wäre eine
 * Schätzung: Der Personalschlüssel des Landes ist eine Stellenbemessung über
 * das Jahr, keine Besetzung im Raum — und der Satz dazu steht unter dem
 * Formular, nicht in einer Fußnote.
 *
 * DAS BEISPIEL RECHNET MIT
 * Unter den Feldern steht, was die Regel für zwölf Kinder der jüngsten und
 * zwanzig der ältesten Stufe ergibt. Aus „5" und „10" wird so eine Aussage,
 * die sich nachprüfen lässt, bevor jemand speichert.
 */

interface Antwort {
  darfAendern: boolean
  grenzen: { stufen: number; alter: { von: number; bis: number }; kinder: { von: number; bis: number }; mindestens: { von: number; bis: number } }
  haeuser: { locationId: string; name: string; regel: Besetzungsregel | null }[]
}
interface Formular { stufen: { alter: string; kinder: string }[]; letzte: string; mindestens: string }

const LEER: Formular = { stufen: [{ alter: '3', kinder: '' }], letzte: '', mindestens: '1' }
const zahl = (text: string) => (text.trim() === '' ? Number.NaN : Number(text.trim().replace(',', '.')))
const deutsch = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 })

const alsFormular = (r: Besetzungsregel): Formular => ({
  stufen: r.stufen.slice(0, -1).map(s => ({ alter: String(s.bisUnterJahre), kinder: deutsch(s.kinderJeFachkraft) })),
  letzte: deutsch(r.stufen[r.stufen.length - 1].kinderJeFachkraft),
  mindestens: String(r.mindestens),
})
const alsRegel = (f: Formular) => ({
  stufen: [
    ...f.stufen.map(s => ({ bisUnterJahre: zahl(s.alter), kinderJeFachkraft: zahl(s.kinder) })),
    { bisUnterJahre: null, kinderJeFachkraft: zahl(f.letzte) },
  ],
  mindestens: zahl(f.mindestens),
})

/** Die Regel in einem Satz je Stufe — für die Ansicht und für andere Seiten. */
export function regelInWorten(r: Besetzungsregel): string[] {
  const zeilen = r.stufen.map((s, i) => {
    const wer = s.bisUnterJahre === null
      ? (i === 0 ? 'Alle Kinder' : `Kinder ab ${r.stufen[i - 1].bisUnterJahre} Jahren`)
      : (i === 0 ? `Kinder unter ${s.bisUnterJahre} Jahren` : `Kinder von ${r.stufen[i - 1].bisUnterJahre} bis unter ${s.bisUnterJahre} Jahren`)
    return `${wer}: ${deutsch(s.kinderJeFachkraft)} je Fachkraft`
  })
  zeilen.push(`Mindestens ${r.mindestens} ${r.mindestens === 1 ? 'Fachkraft' : 'Fachkräfte'}, solange ein Kind in der Gruppe ist`)
  return zeilen
}

export function KitaBesetzung({ haus }: { haus: string }) {
  const { showToast } = useToast()
  const [d, setD] = useState<Antwort | null>(null)
  const [fehler, setFehler] = useState('')
  const [f, setF] = useState<Formular | null>(null)
  const [meldung, setMeldung] = useState('')
  const [speichert, setSpeichert] = useState(false)

  const laden = useCallback(async () => {
    try {
      const r = await fetch('/api/kita/besetzung')
      const body = await r.json().catch(() => ({}))
      if (r.ok) { setD(body as Antwort); setFehler('') }
      else setFehler(fehlertext(body, 'Die Besetzungsregel konnte nicht geladen werden.'))
    } catch {
      setFehler(KEINE_VERBINDUNG)
    }
  }, [])
  useEffect(() => { void laden() }, [laden])
  // Wechselt das Haus, setzt der Aufrufer diese Komponente neu auf (`key`):
  // Ein angefangenes Formular des vorigen Hauses gibt es dann nicht mehr.

  if (!d) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500" data-kita="besetzung-leer">
        {fehler || <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>}
      </div>
    )
  }
  const eintrag = d.haeuser.find(h => h.locationId === haus) ?? d.haeuser[0]
  if (!eintrag) return null
  const regel = eintrag.regel
  const g = d.grenzen

  const speichern = async (wert: unknown) => {
    setSpeichert(true); setMeldung('')
    try {
      const r = await fetch('/api/kita/besetzung', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationId: eintrag.locationId, regel: wert }),
      })
      const body = await r.json().catch(() => ({}))
      if (r.ok) {
        showToast(wert === null ? 'Besetzungsregel zurückgenommen' : 'Besetzungsregel gespeichert', 'success')
        setF(null)
        await laden()
      } else setMeldung(fehlertext(body, 'Die Besetzungsregel konnte nicht gespeichert werden.'))
    } catch {
      setMeldung(KEINE_VERBINDUNG)
    }
    setSpeichert(false)
  }

  // Was das Formular im Augenblick ergäbe — für das Beispiel und für den Knopf.
  const geprueft = f ? besetzungsregelPruefen(alsRegel(f)) : null
  const FELD = 'h-11 w-20 rounded-xl border border-gray-200 px-3 text-sm text-navy bg-white text-right tabular-nums'

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" data-kita="besetzung" data-haus={eintrag.locationId}>
      <div className="flex items-start gap-3">
        <Users size={20} className="text-teal-600 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <h2 className="font-bold text-navy">Besetzung in der Gruppe</h2>
          <p className="text-sm text-gray-600 mt-1">
            Wie viele Kinder auf eine Fachkraft im Raum kommen. Daraus rechnet das Programm, was jede
            Gruppe an jedem Tag braucht — und der Dienstplan plant damit statt mit einer festen Zahl.
          </p>
        </div>
      </div>

      {!f && (regel ? (
        <ul className="text-sm text-navy space-y-1" data-kita="besetzung-regel">
          {regelInWorten(regel).map(zeile => <li key={zeile}>{zeile}</li>)}
        </ul>
      ) : (
        <p className="text-sm text-gray-600 rounded-xl bg-gray-50 border border-gray-200 px-4 py-3" data-kita="besetzung-keine">
          Für dieses Haus ist keine Regel eingestellt. Solange das so ist, rechnet das Programm keinen
          Bedarf, und der Dienstplan bleibt bei seinen festen Zahlen.
        </p>
      ))}

      {!f && d.darfAendern && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setF(regel ? alsFormular(regel) : LEER)} data-kita="besetzung-bearbeiten">
            {regel ? 'Regel ändern' : 'Regel einstellen'}
          </Button>
          {regel && (
            <Button variant="ghost" disabled={speichert} onClick={() => speichern(null)} data-kita="besetzung-zuruecknehmen">
              Regel zurücknehmen
            </Button>
          )}
        </div>
      )}
      {!f && !d.darfAendern && (
        <p className="text-xs text-gray-500" data-kita="besetzung-nur-traeger">
          Die Regel stellt die Träger-Ebene ein — aus ihr werden Dienste.
        </p>
      )}

      {f && (
        <div className="space-y-3" data-kita="besetzung-formular">
          {f.stufen.map((s, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2 text-sm text-navy" data-stufe={i}>
              <span>Kinder unter</span>
              <input value={s.alter} name={`stufe-alter-${i}`} inputMode="numeric" aria-label={`Altersgrenze der Stufe ${i + 1}`}
                className={FELD} onChange={e => setF(x => x && ({ ...x, stufen: x.stufen.map((y, j) => (j === i ? { ...y, alter: e.target.value } : y)) }))} />
              <span>Jahren:</span>
              <input value={s.kinder} name={`stufe-kinder-${i}`} inputMode="decimal" aria-label={`Kinder je Fachkraft in Stufe ${i + 1}`}
                className={FELD} onChange={e => setF(x => x && ({ ...x, stufen: x.stufen.map((y, j) => (j === i ? { ...y, kinder: e.target.value } : y)) }))} />
              <span>je Fachkraft</span>
              <button type="button" aria-label={`Stufe ${i + 1} entfernen`} data-kita="stufe-entfernen"
                className="ml-auto h-9 w-9 inline-flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
                onClick={() => setF(x => x && ({ ...x, stufen: x.stufen.filter((_, j) => j !== i) }))}>
                <X size={16} />
              </button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2 text-sm text-navy">
            <span>{f.stufen.length === 0 ? 'Alle Kinder:' : 'Alle älteren Kinder:'}</span>
            <input value={f.letzte} name="stufe-kinder-letzte" inputMode="decimal" aria-label="Kinder je Fachkraft für alle älteren Kinder"
              className={FELD} onChange={e => setF(x => x && ({ ...x, letzte: e.target.value }))} />
            <span>je Fachkraft</span>
          </div>
          {f.stufen.length < g.stufen - 1 && (
            <button type="button" data-kita="stufe-dazu"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-dark"
              onClick={() => setF(x => x && ({ ...x, stufen: [...x.stufen, { alter: '', kinder: '' }] }))}>
              <Plus size={15} /> Altersstufe dazu
            </button>
          )}
          <div className="flex flex-wrap items-center gap-2 text-sm text-navy pt-1">
            <span>Mindestens</span>
            <input value={f.mindestens} name="besetzung-mindestens" inputMode="numeric" aria-label="Mindestens anwesende Fachkräfte"
              className={FELD} onChange={e => setF(x => x && ({ ...x, mindestens: e.target.value }))} />
            <span>{zahl(f.mindestens) > 1 ? 'Fachkräfte' : 'Fachkraft'}, solange ein Kind in der Gruppe ist</span>
          </div>

          <p className="text-xs text-gray-600" data-kita="besetzung-beispiel">
            {geprueft?.ok
              ? `Beispiel: Zwölf Kinder der jüngsten Stufe brauchen ${fachkraefteFuer(geprueft.regel, Array(12).fill(0))}, zwanzig der ältesten ${fachkraefteFuer(geprueft.regel, Array(20).fill(14))} Fachkräfte — gerechnet wird je Gruppe, und es wird aufgerundet.`
              : geprueft?.text ?? ''}
          </p>
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Das ist nicht der Personalschlüssel des Landes. Der bemisst Stellen über das Jahr — mit
            Urlaub, Krankheit und Vorbereitung darin — und sagt nicht, wie viele Erwachsene zu einer
            Uhrzeit im Raum stehen. Hier steht, was der Träger für sein Haus festlegt; Grenzen setzt
            die Betriebserlaubnis.
          </p>

          {meldung && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="besetzung-meldung">{meldung}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => speichern(alsRegel(f))} disabled={speichert || !geprueft?.ok} data-kita="besetzung-speichern">
              {speichert ? 'Wird gespeichert …' : 'Speichern'}
            </Button>
            <Button variant="ghost" disabled={speichert} onClick={() => { setF(null); setMeldung('') }} data-kita="besetzung-abbrechen">
              Abbrechen
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
