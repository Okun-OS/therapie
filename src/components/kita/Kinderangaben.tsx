'use client'

import { useEffect, useRef, useState } from 'react'
import { Users, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/lib/toast-context'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'

/**
 * §328 Die weiteren Angaben in der Kinderakte — die freien Felder des
 * Trägers, für EIN Kind ausgefüllt.
 *
 * WAS NEBEN JEDEM FELD STEHT
 * Wer es sieht (die Gruppe im Dienst — oder niemand außer der Leitung), und
 * bei einer besonders geschützten Angabe, worauf sie beruht. Beruht sie auf
 * der Einwilligung, steht daneben das Feld für deren Tag: Ohne ihn speichert
 * der Server nichts, und das soll niemand erst an einer Fehlermeldung merken.
 *
 * EIGENE EINGABEN, WIE JEDER ABSCHNITT DER AKTE
 * Gefüllt wird beim Öffnen und nach dem eigenen Speichern — nicht bei jedem
 * Nachladen der Akte. Wer hier etwas getippt hat und weiter unten erst einen
 * Kontakt einträgt, findet es danach noch vor (dieselbe Lehre wie in §302).
 */

export interface Angabe {
  id: string; name: string; art: 'text' | 'ja_nein' | 'datum' | 'auswahl'; auswahl: string[]
  sichtbarFuer: 'leitung' | 'gruppe'; besonders: boolean
  grundlage: 'einwilligung' | 'gesetz' | null; vorschrift: string | null
  wert: string | null; einwilligungAm: string | null
}

const FELD = 'w-full h-[42px] px-3 rounded-xl border border-gray-200 text-sm text-navy bg-white disabled:opacity-60'
const FELD_WEG = 'Eines der Felder gibt es nicht mehr — der Träger hat es inzwischen gestrichen. Die Felder sind neu geladen; bitte noch einmal speichern.'
const datumKurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`

export function Kinderangaben({ kindId, angaben, heute, beendet, onGespeichert }: {
  kindId: string
  angaben: Angabe[]
  heute: string
  /** Die Betreuung ist beendet: Weitere Angaben werden nicht mehr geführt. */
  beendet: boolean
  /** Die Akte neu laden — damit „eingetragen" in der Liste der Felder und hier dasselbe sagen. */
  onGespeichert: () => Promise<void>
}) {
  const { showToast } = useToast()
  const [werte, setWerte] = useState<Record<string, { wert: string; einwilligungAm: string }>>({})
  const [meldung, setMeldung] = useState<{ text: string; feldId: string | null } | null>(null)
  const [sendet, setSendet] = useState(false)
  /** Zählt die eigenen Speichervorgänge: Nur danach (und beim Öffnen) werden die Eingaben neu gefüllt. */
  const [stand, setStand] = useState(0)
  const aktuell = useRef(angaben)
  aktuell.current = angaben

  useEffect(() => {
    setWerte(Object.fromEntries(aktuell.current.map(a => [a.id, { wert: a.wert ?? '', einwilligungAm: a.einwilligungAm ?? '' }])))
    setMeldung(null)
  }, [kindId, stand])

  if (angaben.length === 0) return null

  const setze = (id: string, teil: Partial<{ wert: string; einwilligungAm: string }>) =>
    setWerte(w => ({ ...w, [id]: { wert: w[id]?.wert ?? '', einwilligungAm: w[id]?.einwilligungAm ?? '', ...teil } }))

  const speichern = async () => {
    setMeldung(null); setSendet(true)
    let r: { ok: boolean; body: Record<string, unknown> }
    try {
      const antwort = await fetch(`/api/kita/kinder/${kindId}/angaben`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          angaben: angaben.map(a => ({
            feldId: a.id, wert: werte[a.id]?.wert ?? '',
            ...(a.besonders && a.grundlage === 'einwilligung' ? { einwilligungAm: werte[a.id]?.einwilligungAm || null } : {}),
          })),
        }),
      })
      r = { ok: antwort.ok, body: await antwort.json().catch(() => ({})) as Record<string, unknown> }
    } catch {
      r = { ok: false, body: { error: KEINE_VERBINDUNG } }
    }
    setSendet(false)
    if (!r.ok) {
      /*
       * Ein Feld gibt es nicht mehr: Der Träger hat es gestrichen, während diese Akte offen war. Der Satz des
       * Servers allein („Dieses Feld gibt es nicht") ließe die Leitung vor einem Formular zurück, in dem das Feld
       * noch steht — und jeder weitere Versuch scheiterte genauso. Also die Akte neu laden: Das Feld verschwindet,
       * und was in den ANDEREN Feldern getippt ist, bleibt stehen (gefüllt wird nur nach dem eigenen Speichern).
       */
      if (r.body.grund === 'kein_feld') {
        await onGespeichert()
        setMeldung({ text: FELD_WEG, feldId: null })
        return
      }
      setMeldung({ text: fehlertext(r.body, 'Die Angaben konnten nicht gespeichert werden.'), feldId: typeof r.body.feldId === 'string' ? r.body.feldId : null })
      return
    }
    showToast('Angaben gespeichert', 'success')
    await onGespeichert()
    setStand(n => n + 1)
  }

  return (
    <section className="space-y-3" data-kita="angaben">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Weitere Angaben</h3>
      <p className="text-xs text-gray-500">
        Felder, die der Träger angelegt hat. Verschlüsselt gespeichert und mit dem Ende der Betreuung gelöscht.
        Wo nichts dabeisteht, sieht nur die Leitung den Eintrag.
      </p>

      {beendet ? (
        <div className="space-y-1.5" data-kita="angaben-beendet">
          <p className="text-sm text-gray-600">
            Die Betreuung ist beendet — weitere Angaben werden dann nicht mehr geführt. Was noch dasteht, löscht der nächste tägliche Lauf.
          </p>
          <ul className="text-sm text-navy space-y-0.5">
            {angaben.filter(a => a.wert).map(a => (
              <li key={a.id}><span className="text-gray-500">{a.name}:</span> {a.art === 'datum' && a.wert ? datumKurz(a.wert) : a.wert}</li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <div className="space-y-3.5">
            {angaben.map(a => {
              const w = werte[a.id] ?? { wert: '', einwilligungAm: '' }
              const mitEinwilligung = a.besonders && a.grundlage === 'einwilligung'
              const falsch = meldung?.feldId === a.id
              return (
                <div key={a.id} data-angabe={a.id} className={falsch ? 'rounded-xl ring-2 ring-red-200 p-2 -m-2' : ''}>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-1.5">
                    <label htmlFor={`angabe-${a.id}`} className="text-sm font-semibold text-navy">{a.name}</label>
                    {a.sichtbarFuer === 'gruppe' && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold bg-teal-50 text-teal-800" data-kita="angabe-gruppe">
                        <Users size={11} /> sieht auch die Gruppe
                      </span>
                    )}
                    {a.besonders && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-900" data-kita="angabe-besonders">
                        <ShieldAlert size={11} /> besonders geschützt{a.grundlage === 'gesetz' && a.vorschrift ? ` — ${a.vorschrift}` : ''}
                      </span>
                    )}
                  </div>
                  <div className={mitEinwilligung ? 'grid sm:grid-cols-[1fr_210px] gap-2 items-start' : ''}>
                    {a.art === 'ja_nein' ? (
                      <select id={`angabe-${a.id}`} name={`angabe-${a.id}`} value={w.wert} onChange={e => setze(a.id, { wert: e.target.value })} className={FELD}>
                        <option value="">nicht eingetragen</option>
                        <option value="ja">ja</option>
                        <option value="nein">nein</option>
                      </select>
                    ) : a.art === 'auswahl' ? (
                      <select id={`angabe-${a.id}`} name={`angabe-${a.id}`} value={w.wert} onChange={e => setze(a.id, { wert: e.target.value })} className={FELD}>
                        <option value="">nicht eingetragen</option>
                        {a.auswahl.map(x => <option key={x} value={x}>{x}</option>)}
                      </select>
                    ) : (
                      <input id={`angabe-${a.id}`} name={`angabe-${a.id}`} type={a.art === 'datum' ? 'date' : 'text'} value={w.wert}
                        maxLength={a.art === 'text' ? 200 : undefined}
                        onChange={e => setze(a.id, { wert: e.target.value })} className={FELD} />
                    )}
                    {mitEinwilligung && (
                      <label className="block">
                        <input type="date" name={`einwilligung-${a.id}`} value={w.einwilligungAm} max={heute} aria-label={`Einwilligung zu „${a.name}" erteilt am`}
                          onChange={e => setze(a.id, { einwilligungAm: e.target.value })} className={FELD} />
                        <span className="block text-[11px] text-gray-500 mt-1">Einwilligung der Sorgeberechtigten erteilt am</span>
                      </label>
                    )}
                  </div>
                  {mitEinwilligung && w.wert && !w.einwilligungAm && (
                    <p className="text-xs text-amber-900 mt-1" data-kita="angabe-einwilligung-fehlt">
                      Ohne den Tag der Einwilligung wird diese Angabe nicht gespeichert.
                    </p>
                  )}
                </div>
              )
            })}
          </div>
          {meldung && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="angaben-fehler" role="alert">{meldung.text}</p>
          )}
          <Button size="sm" loading={sendet} onClick={() => void speichern()} data-kita="angaben-speichern">Angaben speichern</Button>
        </>
      )}
    </section>
  )
}
