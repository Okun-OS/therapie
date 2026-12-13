'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Loader2, Hourglass, ChevronRight as Weiter } from 'lucide-react'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import { dauerText } from '@/lib/kita/betreuungszeit'
import { monatPlus } from '@/lib/kita/gruppenbuch'
import { Gescheitert } from './Gescheitert'

/**
 * §327 Der Abgleich mit den Betreuungszeiten — je Haus und Monat die Kinder,
 * die länger da waren, als in ihrer Akte vereinbart ist.
 *
 * WO ER STEHT, UND WARUM NICHT UNTER „NACHWEISE"
 * Unter den Kindern. Die Nachweise zeigen Summen und ausdrücklich kein Kind
 * (§317); diese Liste nennt Kinder beim Namen, und ein Tipp auf eine Zeile
 * öffnet die Akte in dem Monat, um den es geht.
 *
 * ZUGEKLAPPT, BIS JEMAND IHN AUFSCHLÄGT
 * Jeder Abruf steht im Zugriffsprotokoll. Wer die Kinderliste öffnet, um ein
 * Kind aufzunehmen, schlägt damit nicht den Abgleich des Hauses auf.
 *
 * WAS ER NICHT IST
 * Keine Abrechnung. Er sagt, wo Akte und Alltag auseinanderliegen — und er
 * sagt dazu, was er nicht wissen kann: Kinder ohne eingetragene Zeiten, Tage
 * ohne Gehzeit.
 */

interface Zeile {
  id: string; vorname: string; nachname: string; unitId: string
  abgleich: { tage: number; tageUeberschritten: number; mehr: number; ausserhalb: number; tageOhneGehzeit: number }
}
interface Antwort {
  standorte: { id: string; name: string }[]; locationId: string
  monat: string; heute: string; fruehestens: string; von: string; bis: string
  toleranzMinuten: number
  zeilen: Zeile[]; kinderAnwesend: number; kinderOhneZeiten: number; tageOhneGehzeit: number
  gruppen: Record<string, string>
}

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August',
  'September', 'Oktober', 'November', 'Dezember']
const monatLang = (monat: string) => `${MONATE[Number(monat.slice(5, 7)) - 1]} ${monat.slice(0, 4)}`
const datumKurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`

export function KitaAbgleich({ onKind }: {
  /** Ein Kind aus der Liste: seine Akte öffnen, die Anwesenheit in diesem Monat aufgeschlagen. */
  onKind: (kindId: string, monat: string) => void
}) {
  const [offen, setOffen] = useState(false)
  /** Was GEWÄHLT ist — `null`: das erste Haus, der laufende Monat. Getrennt von dem, was GELADEN ist (`d`). */
  const [wahl, setWahl] = useState<{ ort: string | null; monat: string | null }>({ ort: null, monat: null })
  const [d, setD] = useState<Antwort | null>(null)
  const [fehler, setFehler] = useState('')
  const [versuch, setVersuch] = useState(0)

  // Die jeweils LETZTE Anfrage zählt (§318).
  const laufend = useRef(0)
  useEffect(() => {
    const nummer = ++laufend.current
    if (!offen) return
    setFehler('')
    const frage = new URLSearchParams()
    if (wahl.ort) frage.set('locationId', wahl.ort)
    if (wahl.monat) frage.set('monat', wahl.monat)
    fetch(`/api/kita/abgleich?${frage}`)
      .then(async r => ({ ok: r.ok, body: await r.json().catch(() => ({})) }))
      .catch(() => ({ ok: false, body: { error: KEINE_VERBINDUNG } as Record<string, unknown> }))
      .then(r => {
        if (nummer !== laufend.current) return
        if (r.ok) setD(r.body as Antwort)
        else setFehler(fehlertext(r.body, 'Der Abgleich konnte nicht geladen werden.'))
      })
  }, [offen, wahl, versuch])

  /*
   * Zugeklappt: EINE Zeile, über der Liste der Kinder. Unter der Liste fände sie in einem Haus mit hundert
   * Kindern niemand; als Karte darüber schöbe sie die Liste, um die es auf dieser Seite geht, aus dem Bild.
   */
  if (!offen) {
    return (
      <button type="button" onClick={() => setOffen(true)} data-kita="abgleich-aufschlagen"
        className="w-full bg-white rounded-xl border border-gray-100 px-4 py-2.5 flex items-center gap-3 text-left hover:bg-gray-50">
        <Hourglass size={16} className="text-amber-700 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="font-semibold text-navy text-sm">Länger da als vereinbart?</span>{' '}
          <span className="text-xs text-gray-500">Der Abgleich mit den Betreuungszeiten, je Haus und Monat.</span>
        </span>
        <span className="text-xs font-semibold text-teal-700 shrink-0">Zeigen</span>
      </button>
    )
  }

  // Gezeigt wird nur, was zur Auswahl gehört (§318).
  const passt = !!d && (!wahl.ort || d.locationId === wahl.ort) && d.monat === (wahl.monat ?? d.heute.slice(0, 7))
  const monat = wahl.monat ?? d?.heute.slice(0, 7) ?? null
  const zurueck = !!d && !!monat && monat > d.fruehestens.slice(0, 7)
  const vor = !!d && !!monat && monat < d.heute.slice(0, 7)
  const gehe = (n: number) => {
    if (!d || !monat) return
    const ziel = monatPlus(monat, n)
    if (ziel < d.fruehestens.slice(0, 7) || ziel > d.heute.slice(0, 7)) return
    setWahl(w => ({ ...w, monat: ziel === d.heute.slice(0, 7) ? null : ziel }))
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3" data-kita="abgleich"
      data-abgleich-monat={passt ? d.monat : ''} data-abgleich-haus={passt ? d.locationId : ''}>
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold text-navy">Länger da als vereinbart</p>
        <button type="button" className="text-xs font-semibold text-gray-500 underline" onClick={() => setOffen(false)} data-kita="abgleich-zuklappen">
          Zuklappen
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {d && d.standorte.length > 1 && (
          <select name="abgleich-haus" aria-label="Haus" value={wahl.ort ?? d.locationId}
            onChange={e => setWahl(w => ({ ...w, ort: e.target.value }))}
            className="h-9 px-2 rounded-lg border border-gray-200 text-sm text-navy bg-white">
            {d.standorte.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        )}
        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
          <button type="button" aria-label="Monat davor" disabled={!zurueck} onClick={() => gehe(-1)} data-kita="abgleich-zurueck"
            className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-navy disabled:opacity-30">
            <ChevronLeft size={16} />
          </button>
          <p className="flex-1 text-center text-sm font-bold text-navy" data-kita="abgleich-monat">{monat ? monatLang(monat) : ' '}</p>
          <button type="button" aria-label="Monat danach" disabled={!vor} onClick={() => gehe(1)} data-kita="abgleich-vor"
            className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-navy disabled:opacity-30">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {fehler ? (
        <Gescheitert text={fehler} nochmal={() => setVersuch(n => n + 1)} name="abgleich" />
      ) : !passt ? (
        <p className="text-sm text-gray-500 flex items-center gap-2 py-2" data-kita="abgleich-laedt">
          <Loader2 size={16} className="animate-spin" /> Abgleich wird geladen …
        </p>
      ) : (
        <>
          <p className="text-sm text-navy" data-kita="abgleich-ergebnis">
            {d.kinderAnwesend === 0
              ? 'In diesem Monat ist für dieses Haus keine Anwesenheit gebucht.'
              : d.zeilen.length === 0
                ? `Von ${d.kinderAnwesend} ${d.kinderAnwesend === 1 ? 'Kind' : 'Kindern'}, die in diesem Monat da waren, war keines länger da als vereinbart.`
                : `Von ${d.kinderAnwesend} ${d.kinderAnwesend === 1 ? 'Kind' : 'Kindern'}, die in diesem Monat da waren, `
                  + `${d.zeilen.length === 1 ? 'war eines' : `waren ${d.zeilen.length}`} an mindestens einem Tag länger da als vereinbart.`}
          </p>

          {d.zeilen.length > 0 && (
            <ul className="divide-y divide-gray-100 border-y border-gray-100" data-kita="abgleich-liste">
              {d.zeilen.map(z => (
                <li key={z.id}>
                  <button type="button" onClick={() => onKind(z.id, d.monat)} data-abgleich-kind={z.id}
                    className="w-full py-2.5 flex items-center gap-3 text-left hover:bg-gray-50">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-navy truncate">{z.nachname}, {z.vorname}</span>
                      <span className="block text-xs text-gray-500 truncate">{d.gruppen[z.unitId] ?? 'Gruppe entfernt'}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-sm font-semibold text-amber-900 tabular-nums" data-kita="abgleich-mehr">+ {dauerText(z.abgleich.mehr)}</span>
                      <span className="block text-xs text-gray-500 tabular-nums" data-kita="abgleich-tage">
                        an {z.abgleich.tageUeberschritten} von {z.abgleich.tage} {z.abgleich.tage === 1 ? 'Tag' : 'Tagen'}
                      </span>
                    </span>
                    <Weiter size={16} className="text-gray-300 shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="text-xs text-gray-500 space-y-1" data-kita="abgleich-hinweise">
            {d.kinderOhneZeiten > 0 && (
              <p className="text-amber-900" data-kita="abgleich-ohne-zeiten">
                {d.kinderOhneZeiten === 1
                  ? 'Für ein Kind, das da war, sind keine Betreuungszeiten eingetragen — für dieses Kind gibt es nichts abzugleichen.'
                  : `Für ${d.kinderOhneZeiten} Kinder, die da waren, sind keine Betreuungszeiten eingetragen — für sie gibt es nichts abzugleichen.`}
              </p>
            )}
            {d.tageOhneGehzeit > 0 && (
              <p className="text-amber-900" data-kita="abgleich-ohne-gehzeit">
                {d.tageOhneGehzeit === 1 ? 'An einem Tag fehlt eine Gehzeit' : `An ${d.tageOhneGehzeit} Tagen fehlt eine Gehzeit`} — die
                Dauer ist dort nicht mitgezählt. Berichtigen lässt sie sich im Gruppenbuch.
              </p>
            )}
            <p>
              {d.von > `${d.monat}-01` && <>Der Abgleich beginnt am {datumKurz(d.von)} — davor sind nur noch die Zahlen des Hauses gespeichert. </>}
              Bis {d.toleranzMinuten} Minuten am Tag zählen nicht. Verglichen wird mit den Betreuungszeiten, die an dem Tag
              galten — soweit ihre Änderung in der Akte eingetragen ist. Gezählt wird nur bestätigte Anwesenheit. Das ist keine Abrechnung.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
