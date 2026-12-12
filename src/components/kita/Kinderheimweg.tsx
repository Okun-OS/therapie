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
 *
 * §5 GESPEICHERT WIRD VON DEM STAND AUS, DER EINGELESEN WURDE (§357)
 * Die Zeilen hier sind eine Abschrift der Akte vom Augenblick des Öffnens.
 * Seit Eltern ein „geht allein" selbst zurücknehmen können (§356), kann die
 * Akte sich darunter ändern — und weil die GANZE Woche gespeichert wird,
 * trüge ein Speichern von der alten Abschrift aus den zurückgenommenen Tag
 * wieder ein. Deshalb merkt sich der Abschnitt die Fassung, MIT DER ER
 * GEFÜLLT WURDE (nicht die jüngste, die die Akte nachgeladen hat — die gehört
 * zu Zeilen, die hier gar nicht stehen), und schickt sie mit. Der Server
 * lehnt ab, wenn inzwischen etwas anderes dasteht. Lädt die Akte aus einem
 * anderen Grund nach und bringt eine andere Fassung mit, steht das hier,
 * bevor jemand speichert: mit dem Knopf „Neu einlesen".
 *
 * §6 NACH EINER ÜBERNOMMENEN ERKLÄRUNG LIEST DER ABSCHNITT VON SELBST NEU EIN —
 * WENN NICHTS GETIPPT IST (§360)
 * Übernimmt die Leitung im Abschnitt darunter eine Erklärung der Eltern, hat
 * SIE den Heimweg geändert, und der Hinweis aus §5 („ist geändert worden …
 * zum Beispiel durch eine Erklärung der Eltern") erzählte ihr, was sie gerade
 * selbst getan hat — mit einem gesperrten Speichern-Knopf dazu. Die Akte
 * zählt deshalb `einlesen` hoch, und der Abschnitt füllt sich neu. Aber nur,
 * solange hier niemand etwas geändert hat: Was getippt wurde, verschwindet
 * nicht von selbst (§2) — dann bleibt es beim Hinweis und beim Knopf.
 */

export interface Heimwegzeile { wochentag: number; um: string; art: string; hinweis: string | null }

interface Eingabe { an: boolean; um: string; art: Heimwegart; hinweis: string }

const LEER: Eingabe = { an: false, um: '15:00', art: 'allein', hinweis: '' }
const FELD = 'h-9 px-2 rounded-lg border border-gray-200 text-sm text-navy bg-white'

export function Kinderheimweg({ kindId, vorname, heimweg, fassung, einlesen = 0, betreuungstage, beendet, onGespeichert }: {
  kindId: string
  vorname: string
  heimweg: Heimwegzeile[]
  /** §357 Der Fingerabdruck von `heimweg`, wie die Akte ihn zuletzt geladen hat. */
  fassung: string
  /** §360 Zählt, wie oft die Akte den Heimweg SELBST geändert hat (eine übernommene Erklärung) — siehe §6. */
  einlesen?: number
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
  const fassungAktuell = useRef(fassung)
  fassungAktuell.current = fassung
  /** §357 Die Fassung, mit der die Zeilen GEFÜLLT wurden — von ihr aus wird gespeichert (§5). */
  const [gelesen, setGelesen] = useState(fassung)
  /** §360 Hat hier jemand etwas geändert, seit die Zeilen gefüllt wurden? */
  const beruehrt = useRef(false)
  const eingelesen = useRef(einlesen)

  useEffect(() => {
    // §360 Der Anstoß kam von der Akte (§6), nicht vom eigenen Speichern oder vom
    // Knopf: Dann wird nur neu gefüllt, wenn dabei nichts Getipptes verloren geht.
    if (eingelesen.current !== einlesen) {
      eingelesen.current = einlesen
      if (beruehrt.current) return
    }
    beruehrt.current = false
    const e: Record<number, Eingabe> = {}
    for (const h of aktuell.current) {
      e[h.wochentag] = { an: true, um: h.um, art: h.art === 'allein' ? 'allein' : 'abholung', hinweis: h.hinweis ?? '' }
    }
    setEingaben(e)
    setGelesen(fassungAktuell.current)
    setMeldung('')
  }, [kindId, stand, einlesen])

  /** §357 Die Akte hat inzwischen einen anderen Heimweg geladen, als hier in den Zeilen steht. */
  const veraltet = fassung !== gelesen

  const tage = Array.from(new Set([
    ...(betreuungstage.length > 0 ? betreuungstage : [1, 2, 3, 4, 5]),
    ...heimweg.map(h => h.wochentag),
  ])).sort((a, b) => a - b)

  const setze = (w: number, teil: Partial<Eingabe>) => {
    beruehrt.current = true
    setEingaben(e => ({ ...e, [w]: { ...(e[w] ?? LEER), ...teil } }))
  }

  const woche = tage
    .filter(w => eingaben[w]?.an)
    .map(w => ({ wochentag: w, um: eingaben[w].um, art: eingaben[w].art, hinweis: eingaben[w].hinweis.trim() || null }))

  const speichern = async () => {
    setMeldung(''); setSendet(true)
    let r: { ok: boolean; body: Record<string, unknown> }
    try {
      const antwort = await fetch(`/api/kita/kinder/${kindId}/heimweg`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ heimweg: woche, fassung: gelesen }),
      })
      r = { ok: antwort.ok, body: await antwort.json().catch(() => ({})) as Record<string, unknown> }
    } catch {
      r = { ok: false, body: { error: KEINE_VERBINDUNG } }
    }
    setSendet(false)
    if (!r.ok) {
      setMeldung(fehlertext(r.body, 'Der Heimweg konnte nicht gespeichert werden.'))
      // §357 Abgelehnt, weil die Akte inzwischen anders aussieht: Die Akte lädt
      // nach, damit der neue Stand hier ankommt — die Zeilen bleiben, wie sie
      // sind, bis jemand „Neu einlesen" wählt. Was getippt wurde, verschwindet
      // nicht von selbst.
      if (r.body.grund === 'inzwischen_geaendert') await onGespeichert()
      return
    }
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
          {veraltet && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 space-y-2" data-kita="heimweg-veraltet" role="status">
              <p className="text-sm text-amber-900">
                <strong>Der feste Heimweg in der Akte ist geändert worden, seit diese Zeilen eingelesen wurden</strong>{' '}
                — zum Beispiel durch eine Erklärung der Eltern oder von einem anderen Gerät aus. In der Akte steht
                jetzt: <span className="font-semibold">{heimweg.length > 0
                  ? heimwegwocheInWorten(heimweg.map(h => ({ ...h, art: h.art === 'allein' ? 'allein' as const : 'abholung' as const })))
                  : 'kein fester Heimweg'}</span>.
              </p>
              <p className="text-xs text-amber-900">
                Speichern geht erst wieder vom neuen Stand aus. &bdquo;Neu einlesen&ldquo; ersetzt die Zeilen oben durch das, was
                in der Akte steht — was du hier geändert hast, trägst du danach noch einmal ein.
              </p>
              <Button size="sm" variant="ghost" className="border border-amber-300 bg-white" data-kita="heimweg-neu-einlesen"
                onClick={() => setStand(n => n + 1)}>Neu einlesen</Button>
            </div>
          )}
          <Button size="sm" loading={sendet} disabled={veraltet} onClick={() => void speichern()} data-kita="heimweg-speichern">Heimweg speichern</Button>
        </>
      )}
    </section>
  )
}
