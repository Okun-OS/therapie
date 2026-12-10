'use client'

import { useEffect, useRef, useState } from 'react'
import { Footprints } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/lib/toast-context'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import {
  HEIMWEG_HINWEIS_MAX, WOCHENTAG_NAMEN, heimwegwocheInWorten, type Heimwegart,
} from '@/lib/kita/heimweg'

/**
 * §351 Der feste Heimweg in der Kinderakte — je Wochentag eine Zeile.
 *
 * §1 WELCHE TAGE DASTEHEN
 * Die Tage, an denen das Kind betreut wird. Sind keine Betreuungszeiten
 * eingetragen (dann gilt jeder Tag), stehen Montag bis Freitag da. Dazu
 * jeder Tag, für den schon etwas eingetragen ist — auch wenn er kein
 * Betreuungstag (mehr) ist: Was gespeichert ist, muss zu sehen sein, sonst
 * lässt es sich nicht zurücknehmen.
 *
 * §2 EIGENE EINGABEN, WIE JEDER ABSCHNITT DER AKTE
 * Gefüllt wird beim Öffnen und nach dem eigenen Speichern — nicht bei jedem
 * Nachladen der Akte (dieselbe Lehre wie in §302 und §328).
 *
 * §3 GESPEICHERT WIRD DIE GANZE WOCHE
 * Ein Tag ohne Haken gilt nicht mehr. Deshalb steht unter den Zeilen in
 * Worten, was nach dem Speichern gilt — bevor jemand speichert.
 *
 * §4 UHRZEIT UND ART STEHEN ERST MIT DEM HAKEN DA — UND DIE ART AM TELEFON
 * IN EINER EIGENEN ZEILE
 * Die erste Fassung stellte Wochentag, Uhrzeit und Art immer in EINE Zeile,
 * ohne Haken ausgegraut. Am Telefon blieben für die Art gut hundert Pixel:
 * In der Auswahl stand „wird abgel" — abgeschnitten, an der einen Stelle, an
 * der die Leitung lesen muss, WAS sie einträgt. Aufgefallen auf dem
 * Bildschirmfoto, nicht in der Prüfung: Die las den Wert der Auswahl, und
 * der stimmt auch dann, wenn die Darstellung ihn abschneidet. Sie misst das
 * seither (`browser/kita-heimweg.mjs`).
 */

export interface Heimwegzeile { wochentag: number; um: string; art: string; hinweis: string | null }

interface Eingabe { an: boolean; um: string; art: Heimwegart; hinweis: string }

const LEER: Eingabe = { an: false, um: '15:00', art: 'allein', hinweis: '' }
const FELD = 'h-9 px-2 rounded-lg border border-gray-200 text-sm text-navy bg-white'

export function Kinderheimweg({ kindId, vorname, heimweg, betreuungstage, beendet, onGespeichert }: {
  kindId: string
  vorname: string
  heimweg: Heimwegzeile[]
  /** Die Wochentage mit einer vereinbarten Betreuungszeit — leer: Es gilt jeder Tag. */
  betreuungstage: number[]
  /** Die Betreuung ist beendet: Ein Heimweg wird nicht mehr geführt. */
  beendet: boolean
  onGespeichert: () => Promise<void>
}) {
  const { showToast } = useToast()
  const [eingaben, setEingaben] = useState<Record<number, Eingabe>>({})
  const [meldung, setMeldung] = useState('')
  const [sendet, setSendet] = useState(false)
  /** Zählt die eigenen Speichervorgänge: Nur danach (und beim Öffnen) werden die Eingaben neu gefüllt. */
  const [stand, setStand] = useState(0)
  const aktuell = useRef(heimweg)
  aktuell.current = heimweg

  useEffect(() => {
    const e: Record<number, Eingabe> = {}
    for (const h of aktuell.current) {
      e[h.wochentag] = { an: true, um: h.um, art: h.art === 'allein' ? 'allein' : 'abholung', hinweis: h.hinweis ?? '' }
    }
    setEingaben(e)
    setMeldung('')
  }, [kindId, stand])

  const tage = Array.from(new Set([
    ...(betreuungstage.length > 0 ? betreuungstage : [1, 2, 3, 4, 5]),
    ...heimweg.map(h => h.wochentag),
  ])).sort((a, b) => a - b)

  const setze = (w: number, teil: Partial<Eingabe>) =>
    setEingaben(e => ({ ...e, [w]: { ...(e[w] ?? LEER), ...teil } }))

  const woche = tage
    .filter(w => eingaben[w]?.an)
    .map(w => ({ wochentag: w, um: eingaben[w].um, art: eingaben[w].art, hinweis: eingaben[w].hinweis.trim() || null }))

  const speichern = async () => {
    setMeldung(''); setSendet(true)
    let r: { ok: boolean; body: Record<string, unknown> }
    try {
      const antwort = await fetch(`/api/kita/kinder/${kindId}/heimweg`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ heimweg: woche }),
      })
      r = { ok: antwort.ok, body: await antwort.json().catch(() => ({})) as Record<string, unknown> }
    } catch {
      r = { ok: false, body: { error: KEINE_VERBINDUNG } }
    }
    setSendet(false)
    if (!r.ok) { setMeldung(fehlertext(r.body, 'Der Heimweg konnte nicht gespeichert werden.')); return }
    showToast('Heimweg gespeichert', 'success')
    await onGespeichert()
    setStand(n => n + 1)
  }

  return (
    <section className="space-y-3" data-kita="heimweg">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
        <Footprints size={13} /> Fester Heimweg
      </h3>
      <p className="text-xs text-gray-500">
        Geht {vorname} an einem Wochentag zu einer festen Zeit allein nach Hause, oder wird {vorname} zu einer
        festen Zeit abgeholt — zum Beispiel vor dem Mittagsschlaf? Dann steht das an diesem Tag mit der Uhrzeit in
        der Gruppenliste. Eingetragen wird, was die Sorgeberechtigten unterschrieben haben; WER abholen darf, steht
        unten bei den Kontakten.
      </p>

      {beendet ? (
        <p className="text-sm text-gray-600" data-kita="heimweg-beendet">
          Die Betreuung ist beendet — ein Heimweg wird dann nicht mehr geführt.
          {heimweg.length > 0 && ` Was noch dasteht (${heimwegwocheInWorten(heimweg.map(h => ({ ...h, art: h.art === 'allein' ? 'allein' as const : 'abholung' as const })))}), löscht der nächste tägliche Lauf.`}
        </p>
      ) : (
        <>
          <div className="space-y-2">
            {tage.map(w => {
              const name = WOCHENTAG_NAMEN[w - 1]
              const e = eingaben[w] ?? LEER
              const keinTag = betreuungstage.length > 0 && !betreuungstage.includes(w)
              return (
                <div key={w} className="space-y-1.5" data-heimweg-zeile={w}>
                  {/*
                    Der Name des Wochentags hat eine FESTE Breite, wie bei den Betreuungszeiten (§327):
                    „Donnerstag" ist länger als „Montag", und seine Zeile stünde am Telefon sonst versetzt.
                  */}
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <label className="flex items-center gap-2 w-[104px] sm:w-32 shrink-0 min-h-9 text-sm text-navy">
                      <input type="checkbox" checked={e.an} name={`heimweg-an-${w}`}
                        onChange={x => setze(w, { an: x.target.checked })} />
                      {name}
                    </label>
                    {e.an && (
                      <>
                        <input type="time" value={e.um} name={`heimweg-um-${w}`} aria-label={`${name}: Uhrzeit`}
                          onChange={x => setze(w, { um: x.target.value })} className={`${FELD} w-[104px] shrink-0`} />
                        {/* Am Telefon die ganze Breite (und damit eine eigene Zeile), daneben erst ab `sm` — siehe §4. */}
                        <select value={e.art} name={`heimweg-art-${w}`} aria-label={`${name}: allein oder abgeholt`}
                          onChange={x => setze(w, { art: x.target.value === 'allein' ? 'allein' : 'abholung' })}
                          className={`${FELD} w-full sm:w-auto sm:flex-1 min-w-0`}>
                          <option value="allein">geht allein</option>
                          <option value="abholung">wird abgeholt</option>
                        </select>
                      </>
                    )}
                  </div>
                  {e.an && (
                    <input type="text" value={e.hinweis} name={`heimweg-hinweis-${w}`} maxLength={HEIMWEG_HINWEIS_MAX}
                      aria-label={`${name}: Hinweis`} placeholder="Hinweis für die Gruppe (freiwillig)"
                      onChange={x => setze(w, { hinweis: x.target.value })}
                      className={`${FELD} w-full`} />
                  )}
                  {/* Nur solange der Tag angehakt ist: Ohne Haken gibt es nach dem Speichern keinen Eintrag, von dem der Satz spräche. */}
                  {keinTag && e.an && (
                    <p className="text-[11px] text-amber-900" data-kita="heimweg-kein-tag">
                      Für {name} ist keine Betreuung vereinbart — der Eintrag zeigt sich nur, wenn {vorname} an dem Tag trotzdem da ist.
                    </p>
                  )}
                </div>
              )
            })}
          </div>
          <p className="text-xs text-gray-600" data-kita="heimweg-gilt">
            {woche.length > 0
              ? <>Nach dem Speichern gilt: <span className="font-semibold text-navy">{heimwegwocheInWorten(woche)}</span></>
              : 'Nach dem Speichern gilt: kein fester Heimweg. Die Gruppe übergibt wie sonst an die, die abholen dürfen.'}
          </p>
          {meldung && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="heimweg-fehler" role="alert">{meldung}</p>
          )}
          <Button size="sm" loading={sendet} onClick={() => void speichern()} data-kita="heimweg-speichern">Heimweg speichern</Button>
        </>
      )}
    </section>
  )
}
