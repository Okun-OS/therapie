'use client'
import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/lib/toast-context'
import { fehlertext } from '@/lib/kita/fehlertext'
import { postAus, postInWorten, POST_MELDUNG_MS } from '@/lib/kita/elternnachricht'
import { ElternpostHaken } from './ElternpostHaken'

/**
 * §353 Die Teilnehmerliste eines Termins — der Dialog der Leitung.
 *
 * WAS HIER GESCHIEHT
 * Alle Kinder des Hauses, die an dem Termin teilnehmen können, nach Gruppen;
 * an jedem ein Haken. Gespeichert wird die GANZE Liste auf einmal, wie die
 * Woche beim Heimweg (§351): Wer zwölf Kinder ankreuzt, will nicht zwölfmal
 * speichern — und eine halb gespeicherte Liste, weil beim siebten Kind das
 * Netz weg war, wäre schlimmer als gar keine.
 *
 * WAS NICHT
 * Kein Suchfeld, kein „alle der Gruppe". Eine AG hat zehn, zwölf Kinder; die
 * Gruppen als Überschriften reichen, um sie zu finden. Und „alle der Gruppe"
 * wäre der Knopf, mit dem aus der Liste wieder ein Termin für die ganze
 * Gruppe wird — dafür gibt es am Termin „Alle, für die der Termin gilt".
 *
 * EIN KIND, DAS NICHT MEHR TEILNEHMEN KANN, bleibt stehen, mit dem Satz dazu
 * (`kannNicht`): Die Leitung nimmt es herunter. Verschwände die Zeile, bliebe
 * das Kind auf einer Liste, die niemand mehr sieht.
 */

interface Zeile {
  kindId: string
  vorname: string
  nachname: string
  gruppe: string | null
  dabei: boolean
  kannNicht: boolean
}

interface Daten {
  /** §354 `fuerEltern`: Nur dann gibt es den Haken für die E-Mail. */
  termin: { id: string; titel: string; fuerEltern?: boolean }
  kinder: Zeile[]
}

const OHNE_GRUPPE = 'Ohne Gruppe'

export function Teilnehmerliste({ terminId, onSchliessen, onGespeichert }: {
  /** Der Termin, dessen Liste offen ist — `null` schließt den Dialog. */
  terminId: string | null
  onSchliessen: () => void
  onGespeichert: () => void
}) {
  const { showToast } = useToast()
  const [d, setD] = useState<Daten | null>(null)
  const [gewaehlt, setGewaehlt] = useState<string[]>([])
  const [fehler, setFehler] = useState('')
  const [sendet, setSendet] = useState(false)
  // §354 Der Haken „Eltern eine E-Mail schicken" — bei jedem Öffnen wieder aus.
  const [benachrichtigen, setBenachrichtigen] = useState(false)

  const laden = useCallback(async (id: string) => {
    setD(null); setFehler(''); setBenachrichtigen(false)
    try {
      const r = await fetch(`/api/kita/termine/${id}/teilnahme`)
      const rumpf = await r.json().catch(() => ({}))
      if (!r.ok) { setFehler(fehlertext(rumpf, 'Die Liste konnte nicht geladen werden.')); return }
      const daten = rumpf as Daten
      setD(daten)
      setGewaehlt(daten.kinder.filter(k => k.dabei).map(k => k.kindId))
    } catch {
      setFehler(fehlertext({ error: 'offline' }, ''))
    }
  }, [])

  useEffect(() => { if (terminId) void laden(terminId) }, [terminId, laden])

  const speichern = async () => {
    if (!terminId) return
    setSendet(true); setFehler('')
    try {
      const r = await fetch(`/api/kita/termine/${terminId}/teilnahme`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kindIds: gewaehlt, ...(benachrichtigen && d?.termin.fuerEltern ? { benachrichtigen: true } : {}),
        }),
      })
      const rumpf = await r.json().catch(() => ({}))
      if (!r.ok) { setFehler(fehlertext(rumpf, 'Die Liste konnte nicht gespeichert werden.')); return }
      // §354 Was aus der E-Mail geworden ist, steht im selben Satz — auch, wenn niemand eine bekam.
      const post = postInWorten(postAus(rumpf.nachricht), typeof rumpf.dazu === 'number' ? rumpf.dazu : undefined)
      showToast(`Teilnehmerliste gespeichert${post.text ? `. ${post.text}` : ''}`, post.gut ? 'success' : 'error', post.text ? POST_MELDUNG_MS : undefined)
      onGespeichert()
    } catch {
      setFehler(fehlertext({ error: 'offline' }, ''))
    } finally {
      setSendet(false)
    }
  }

  // Nach Gruppen gegliedert — in der Reihenfolge der Namen; wer in keiner Gruppe ist, steht am Ende.
  const gruppen: { name: string; kinder: Zeile[] }[] = []
  for (const k of d?.kinder ?? []) {
    const name = k.gruppe ?? OHNE_GRUPPE
    const g = gruppen.find(x => x.name === name)
    if (g) g.kinder.push(k)
    else gruppen.push({ name, kinder: [k] })
  }
  gruppen.sort((a, b) => (a.name === OHNE_GRUPPE ? 1 : 0) - (b.name === OHNE_GRUPPE ? 1 : 0)
    || a.name.localeCompare(b.name, 'de'))

  return (
    <Modal open={!!terminId} onClose={onSchliessen} size="lg" schliesstAmRand={false} title="Teilnehmerliste">
      <div className="space-y-4" data-kita="teilnehmerliste">
        {!d && !fehler && (
          <span className="inline-flex items-center gap-2 text-sm text-gray-500">
            <Loader2 size={16} className="animate-spin" /> Wird geladen …
          </span>
        )}
        {d && (
          <>
            <div>
              <p className="font-semibold text-navy break-words" data-kita="teilnehmerliste-titel">{d.termin.titel}</p>
              <p className="text-sm text-gray-600" data-kita="teilnehmerliste-zahl">
                {gewaehlt.length === 0
                  ? 'Noch niemand angekreuzt — der Termin betrifft dann kein Kind.'
                  : gewaehlt.length === 1 ? '1 Kind angekreuzt' : `${gewaehlt.length} Kinder angekreuzt`}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Eltern sehen den Termin nur, wenn ihr Kind hier angekreuzt ist. In der Tagesliste der Gruppe steht
                an dem Tag, wer hingeht.
              </p>
            </div>
            {d.kinder.length === 0 && (
              <p className="text-sm text-gray-600" data-kita="teilnehmerliste-leer">
                In diesem Haus wird an den Tagen des Termins kein Kind betreut.
              </p>
            )}
            <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
              {gruppen.map(g => (
                <fieldset key={g.name}>
                  <legend className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-1">{g.name}</legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                    {g.kinder.map(k => (
                      <label key={k.kindId} className="flex items-start gap-2 text-sm text-gray-800 py-1"
                        data-kita="teilnahme-kind" data-kind={k.kindId}>
                        <input
                          type="checkbox" id={`teilnahme-${k.kindId}`}
                          className="h-4 w-4 mt-0.5 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                          checked={gewaehlt.includes(k.kindId)}
                          onChange={e => setGewaehlt(alt => (e.target.checked
                            ? [...alt, k.kindId] : alt.filter(id => id !== k.kindId)))}
                        />
                        <span className="min-w-0">
                          <span className="break-words">{k.vorname} {k.nachname}</span>
                          {k.kannNicht && (
                            <span className="block text-xs text-amber-900" data-kita="teilnahme-kann-nicht">
                              Steht auf der Liste, wird an den kommenden Tagen des Termins aber nicht mehr in
                              diesem Haus betreut.
                            </span>
                          )}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          </>
        )}
        {d?.termin.fuerEltern && (
          <ElternpostHaken id="teilnahme-benachrichtigen" checked={benachrichtigen} onChange={setBenachrichtigen}
            titel="Eltern der neu eingetragenen Kinder eine E-Mail schicken">
            Darin steht der Vorname des Kindes und der nächste Tag — nicht, welcher Termin es ist. Wer schon auf der
            Liste stand, bekommt nichts.
          </ElternpostHaken>
        )}
        {fehler && <p className="text-sm text-red-700" role="alert" data-kita="teilnehmerliste-fehler">{fehler}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onSchliessen}>{d ? 'Abbrechen' : 'Schließen'}</Button>
          {d && (
            <Button type="button" loading={sendet} data-kita="teilnehmerliste-speichern" onClick={() => void speichern()}>
              Liste speichern
            </Button>
          )}
        </div>
      </div>
    </Modal>
  )
}
