'use client'

import { EyeOff, MapPin, Repeat, Users } from 'lucide-react'
import { TERMINART_TEXT, WIEDERHOLUNG_TEXT, type Terminart, type Wiederholung } from '@/lib/kita/termine'

/**
 * §346 Die Liste der Termine — EINE Darstellung für Leitung, Team und Eltern.
 *
 * WARUM EINE UND NICHT DREI
 * Derselbe Elternabend steht im Büro, auf dem Telefon der Fachkraft und bei
 * den Eltern. Drei Listen, jede für sich gebaut, zeigen ihn über kurz oder
 * lang auf drei Arten — und die Frage „bei mir steht aber 17 Uhr" ist dann
 * eine über das Programm und nicht über den Termin.
 *
 * WAS SICH UNTERSCHEIDET, kommt mit den Daten: Die Eltern bekommen keine
 * Gruppennamen und kein „nur Team" (beides verlässt für sie den Server nicht),
 * dafür die Vornamen ihrer Kinder. Diese Datei entscheidet darüber nichts —
 * sie zeigt, was da ist.
 */

export interface Terminanzeige {
  id: string
  quelle: 'termin' | 'schliesszeit'
  art: string
  titel: string
  beschreibung: string | null
  ort: string | null
  tag: string
  bisTag: string | null
  von: string | null
  bis: string | null
  wiederholung: string
  faelltAus: boolean
  ganzesHaus: boolean
  /** Nur bei Leitung und Team. */
  fuerEltern?: boolean
  /** Nur bei Leitung und Team: die Gruppen, die es noch gibt. */
  gruppen?: { id: string; name: string }[]
  /** Nur bei den Eltern: die Vornamen der eigenen Kinder, die der Termin betrifft. */
  kinder?: string[]
  /** §353 `auswahl`: Der Termin führt eine Liste — er betrifft nur, wer daraufsteht. */
  teilnahme?: string
  /** §353 Nur bei Leitung und Team: wie viele Kinder auf der Liste stehen. `null` ohne Liste. */
  teilnehmer?: number | null
  /** Der Name des Hauses — gesetzt, wenn die Liste mehrere Häuser zeigt. */
  haus?: string
}

// Gerechnet wird in UTC: Ein Tag ist hier ein Kalendertag und kein Zeitpunkt —
// mit der Zeitzone des Geräts stünde der 1. bei manchem unter dem Vormonat.
const datumVon = (iso: string) => {
  const [j, m, t] = iso.split('-').map(Number)
  return new Date(Date.UTC(j, m - 1, t))
}
const monatVon = (iso: string) =>
  datumVon(iso).toLocaleDateString('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const wochentagVon = (iso: string) =>
  datumVon(iso).toLocaleDateString('de-DE', { weekday: 'short', timeZone: 'UTC' }).replace('.', '')
const kurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`

/** Wann — in Worten. Über mehrere Tage gilt der Beginn am ersten und das Ende am letzten Tag. */
export function terminzeit(t: Pick<Terminanzeige, 'tag' | 'bisTag' | 'von' | 'bis'>): string {
  if (t.bisTag) {
    return `${kurz(t.tag)}${t.von ? `, ${t.von} Uhr` : ''} bis ${kurz(t.bisTag)}${t.bis ? `, ${t.bis} Uhr` : ''}`
  }
  if (t.von && t.bis) return `${t.von}–${t.bis} Uhr`
  if (t.von) return `ab ${t.von} Uhr`
  return 'ganztägig'
}

const ARTFARBE: Record<string, string> = {
  termin: 'bg-gray-100 text-gray-700',
  elternabend: 'bg-teal-50 text-teal-800',
  fest: 'bg-amber-50 text-amber-800',
  ausflug: 'bg-sky-50 text-sky-800',
  ag: 'bg-violet-50 text-violet-800',
  geschlossen: 'bg-rose-50 text-rose-800',
}
const artText = (art: string) =>
  art === 'geschlossen' ? 'Geschlossen' : TERMINART_TEXT[art as Terminart] ?? 'Termin'

const und = (namen: string[]) =>
  namen.length <= 1 ? namen.join('') : `${namen.slice(0, -1).join(', ')} und ${namen[namen.length - 1]}`

/** §353 Wie viele auf der Liste stehen — in Worten. Null ist ein Satz, keine Lücke: Der Termin betrifft dann noch niemanden. */
export const teilnehmerText = (n: number) =>
  n === 0 ? 'noch niemand auf der Liste' : n === 1 ? '1 Kind nimmt teil' : `${n} Kinder nehmen teil`

const marke = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold'

export function Terminliste({ termine, heute, leer, aktionen }: {
  termine: Terminanzeige[]
  heute: string
  /** Der Satz, wenn nichts ansteht. */
  leer: string
  /** Was unter einer Zeile an Knöpfen steht — nur die Leitung gibt hier etwas mit. */
  aktionen?: (t: Terminanzeige) => React.ReactNode
}) {
  if (termine.length === 0) {
    return <p className="text-sm text-gray-500" data-kita="termine-leer">{leer}</p>
  }

  // Nach Monaten gegliedert — die Reihenfolge der Zeilen kommt vom Server.
  const monate: { name: string; zeilen: Terminanzeige[] }[] = []
  for (const t of termine) {
    const name = monatVon(t.tag)
    const letzter = monate[monate.length - 1]
    if (letzter && letzter.name === name) letzter.zeilen.push(t)
    else monate.push({ name, zeilen: [t] })
  }

  return (
    <div className="space-y-4" data-kita="terminliste">
      {monate.map(m => (
        <section key={m.name}>
          <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-1">{m.name}</h3>
          <ul className="divide-y divide-gray-100">
            {m.zeilen.map(t => (
              <li
                key={`${t.id}:${t.tag}`} className="flex gap-3 py-3"
                data-kita="termin" data-termin-id={t.id} data-termin-tag={t.tag}
                data-termin-art={t.art} data-faellt-aus={t.faelltAus ? 'ja' : 'nein'}
              >
                <div className={`w-12 shrink-0 self-start text-center rounded-xl border py-1.5 ${
                  t.tag === heute ? 'bg-teal-50 border-teal-200' : 'bg-gray-50 border-gray-100'}`}>
                  <span className="block text-[11px] font-semibold text-gray-500">{wochentagVon(t.tag)}</span>
                  <span className="block text-lg font-bold text-navy leading-tight">{t.tag.slice(8, 10)}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`font-semibold break-words ${t.faelltAus ? 'line-through text-gray-400' : 'text-navy'}`}
                    data-kita="termin-titel">
                    {t.titel}
                  </p>
                  <p className="text-sm text-gray-600" data-kita="termin-zeit">
                    {terminzeit(t)}
                    {t.ort && (
                      <span className="inline-flex items-center gap-1 ml-2 break-words">
                        <MapPin size={13} className="text-gray-400 shrink-0" />{t.ort}
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-1.5" data-kita="termin-marken">
                    {t.faelltAus && <span className={`${marke} bg-rose-100 text-rose-800`}>fällt aus</span>}
                    <span className={`${marke} ${ARTFARBE[t.art] ?? ARTFARBE.termin}`}>{artText(t.art)}</span>
                    {t.haus && <span className={`${marke} bg-gray-100 text-gray-700`}>{t.haus}</span>}
                    {t.gruppen && (
                      <span className={`${marke} bg-gray-100 text-gray-700`}>
                        {t.ganzesHaus
                          ? 'ganzes Haus'
                          // Eine Gruppe, die es nicht mehr gibt, macht aus dem Termin keinen für das ganze Haus.
                          : t.gruppen.length ? t.gruppen.map(g => g.name).join(', ') : 'Gruppe aufgelöst'}
                      </span>
                    )}
                    {/*
                      §353 Mit Liste heißt es „nimmt teil" statt „für": Bei der AG steht das eigene
                      Kind nicht da, weil seine Gruppe gemeint ist, sondern weil es angemeldet ist.
                    */}
                    {t.kinder && t.kinder.length > 0 && (
                      <span className={`${marke} bg-teal-50 text-teal-800`} data-kita="termin-kinder">
                        {t.teilnahme && t.teilnahme !== 'alle'
                          ? `${und(t.kinder)} ${t.kinder.length === 1 ? 'nimmt' : 'nehmen'} teil`
                          : `für ${und(t.kinder)}`}
                      </span>
                    )}
                    {typeof t.teilnehmer === 'number' && (
                      <span className={`${marke} bg-violet-50 text-violet-800`} data-kita="termin-teilnehmer">
                        <Users size={11} /> {teilnehmerText(t.teilnehmer)}
                      </span>
                    )}
                    {t.fuerEltern === false && (
                      <span className={`${marke} bg-slate-200 text-slate-800`}><EyeOff size={11} /> nur Team</span>
                    )}
                    {t.wiederholung !== 'keine' && (
                      <span className={`${marke} bg-gray-100 text-gray-700`}>
                        <Repeat size={11} /> {WIEDERHOLUNG_TEXT[t.wiederholung as Wiederholung] ?? 'Serie'}
                      </span>
                    )}
                  </div>
                  {t.beschreibung && (
                    <p className="text-sm text-gray-600 mt-1.5 whitespace-pre-line break-words">{t.beschreibung}</p>
                  )}
                  {aktionen && t.quelle === 'termin' && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">{aktionen(t)}</div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
