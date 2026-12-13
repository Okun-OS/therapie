'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Loader2, AlertTriangle, CalendarDays } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import { dauerText } from '@/lib/kita/betreuungszeit'
import { monatPlus } from '@/lib/kita/gruppenbuch'
import { Gescheitert } from './Gescheitert'

/**
 * §327 Die Anwesenheit eines Kindes in der Kinderakte — ein Monat, Tag für Tag.
 *
 * ZUGEKLAPPT, BIS JEMAND SIE AUFSCHLÄGT
 * Wer die Akte öffnet, um eine Telefonnummer nachzusehen, braucht keinen
 * Monat Anwesenheit — und jeder Abruf steht im Zugriffsprotokoll. Deshalb
 * lädt der Abschnitt erst auf einen Tipp.
 *
 * WAS IN DER LISTE STEHT
 * Jeder Tag, an dem etwas war oder hätte sein sollen: da, abgemeldet,
 * gefehlt, eine Meldung der Eltern ohne Bestätigung, ein Tag ohne Gruppe.
 * Wochenenden, Feiertage, Schließzeiten und nicht vereinbarte Wochentage
 * stehen nicht darin — ein Monat wäre sonst zur Hälfte „kein Betreuungstag".
 * Das steht dabei.
 *
 * DER ABGLEICH
 * Neben jedem Tag, was für ihn vereinbart WAR (nicht: was heute vereinbart
 * ist), und ob das Kind länger da war. Darüber die Summe des Monats.
 */

interface Abgleich {
  da: boolean; anwesend: number; ohneGehzeit: boolean
  vereinbart: { von: string; bis: string; minuten: number } | null
  ohneZeiten: boolean; mehr: number | null; ausserhalb: number | null; ueberschritten: boolean
}
type Stand = 'da' | 'anwesend' | 'ohne_gehzeit' | 'gemeldet' | 'abgemeldet' | 'erwartet' | 'fehlt' | 'frei' | 'ohne_gruppe'
interface Tag {
  tag: string; stand: Stand; ohneBetrieb: string | null; unitId: string | null
  aufenthalte: { id: string; unitId: string; kommen: string; gehen: string | null; bestaetigt: boolean }[]
  abgleich: Abgleich
}
interface Antwort {
  kind: { id: string; betreuungVon: string; betreuungBis: string | null }
  monat: string; heute: string; fruehestens: string; ersterMonat: string; von: string; bis: string
  toleranzMinuten: number
  tage: Tag[]
  summe: {
    tage: number; anwesend: number; vereinbart: number | null; tageUeberschritten: number; mehr: number; ausserhalb: number
    tageOhneGehzeit: number; tageOhneVereinbarung: number; tageOhneZeiten: number
    abgemeldet: number; fehlt: number; nurGemeldet: number; ohneGruppe: number
  }
  gruppen: Record<string, string>
}

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August',
  'September', 'Oktober', 'November', 'Dezember']
const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']
const monatLang = (monat: string) => `${MONATE[Number(monat.slice(5, 7)) - 1]} ${monat.slice(0, 4)}`
const tagKurz = (iso: string) =>
  `${WOCHENTAGE[new Date(`${iso}T12:00:00Z`).getUTCDay()]} ${iso.slice(8, 10)}.${iso.slice(5, 7)}.`
const datumKurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`
const tage = (n: number, einer = 'Tag', mehrere = 'Tagen') => `${n} ${n === 1 ? einer : mehrere}`

/**
 * Was an dem Tag war — in den Worten und Farben des Gruppenbuchs (`Gruppenbuch.tsx`). Wer vom Buch in die
 * Akte wechselt, soll für denselben Tag dasselbe Wort lesen.
 */
const STAND_TEXT: Record<Stand, { text: string; farbe: string }> = {
  da: { text: 'da', farbe: 'text-teal-700' },
  anwesend: { text: 'war da', farbe: 'text-teal-700' },
  ohne_gehzeit: { text: 'Gehzeit fehlt', farbe: 'text-amber-800' },
  gemeldet: { text: 'nur gemeldet', farbe: 'text-amber-800' },
  abgemeldet: { text: 'abgemeldet', farbe: 'text-gray-600' },
  erwartet: { text: 'noch nicht da', farbe: 'text-navy' },
  fehlt: { text: 'nicht da', farbe: 'text-navy' },
  frei: { text: 'kein Betreuungstag', farbe: 'text-gray-400' },
  // Den kennt das Buch nicht: Ein Kind ohne Gruppe steht in keinem.
  ohne_gruppe: { text: 'ohne Gruppe', farbe: 'text-amber-800' },
}

export function Kinderverlauf({ kindId, startMonat }: {
  kindId: string
  /**
   * Die Akte wurde aus dem Abgleich des Hauses geöffnet: Dann ist die
   * Anwesenheit gleich aufgeschlagen, in dem Monat, um den es dort ging —
   * wer auf ein Kind in der Liste tippt, will dessen Tage sehen und nicht
   * erst nach ihnen suchen.
   */
  startMonat?: string | null
}) {
  const [offen, setOffen] = useState(!!startMonat)
  /** Der gewählte Monat — `null`: der laufende. */
  const [wahl, setWahl] = useState<string | null>(startMonat ?? null)
  const [d, setD] = useState<Antwort | null>(null)
  const [fehler, setFehler] = useState('')
  const [versuch, setVersuch] = useState(0)
  const abschnitt = useRef<HTMLElement | null>(null)

  /*
   * Aus dem Abgleich geöffnet, rollt die Akte bis zu diesem Abschnitt — einmal, und erst, wenn der Monat
   * dasteht.
   *
   * Zuerst rollte sie gleich beim Öffnen. Da war der Abschnitt noch zwei Zeilen hoch („wird geladen"), die
   * Akte endete kurz dahinter, und weiter als bis zu ihrem Ende lässt sich nicht rollen: Der Abschnitt blieb
   * in der unteren Hälfte des Fensters stehen, und als die Tage kamen, lagen die meisten unter dem Rand.
   * Gemessen in der Browser-Prüfung (343 Pixel unter dem oberen Rand statt an ihm).
   */
  const nochRollen = useRef(false)

  // Ein anderes Kind: Was aufgeschlagen war, gehörte zum vorigen.
  useEffect(() => {
    setOffen(!!startMonat); setWahl(startMonat ?? null); setD(null); setFehler('')
    nochRollen.current = !!startMonat
  }, [kindId, startMonat])
  useEffect(() => {
    if (!nochRollen.current || !d || d.kind.id !== kindId) return
    nochRollen.current = false
    abschnitt.current?.scrollIntoView({ block: 'start' })
  }, [d, kindId])

  // Die jeweils LETZTE Anfrage zählt (§318).
  const laufend = useRef(0)
  useEffect(() => {
    const nummer = ++laufend.current
    if (!offen) return
    setFehler('')
    fetch(`/api/kita/kinder/${kindId}/verlauf${wahl ? `?monat=${wahl}` : ''}`)
      .then(async r => ({ ok: r.ok, body: await r.json().catch(() => ({})) }))
      .catch(() => ({ ok: false, body: { error: KEINE_VERBINDUNG } as Record<string, unknown> }))
      .then(r => {
        if (nummer !== laufend.current) return
        if (r.ok) setD(r.body as Antwort)
        else setFehler(fehlertext(r.body, 'Die Anwesenheit konnte nicht geladen werden.'))
      })
  }, [kindId, offen, wahl, versuch])

  if (!offen) {
    return (
      <section className="space-y-3" data-kita="verlauf-zu">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Anwesenheit</h3>
        <p className="text-xs text-gray-500">
          Monat für Monat: an welchen Tagen das Kind da war, abgemeldet war oder fehlte — und ob es länger da
          war, als für den Tag vereinbart ist. Das Aufschlagen wird im Zugriffsprotokoll festgehalten.
        </p>
        <Button size="sm" variant="ghost" className="border border-gray-200" onClick={() => setOffen(true)} data-kita="verlauf-aufschlagen">
          <CalendarDays size={15} /> Anwesenheit zeigen
        </Button>
      </section>
    )
  }

  // Gezeigt wird nur, was zur Auswahl gehört (§318).
  const passt = !!d && d.kind.id === kindId && d.monat === (wahl ?? d.heute.slice(0, 7))
  const monat = wahl ?? d?.heute.slice(0, 7) ?? null
  const zurueck = !!d && !!monat && monat > d.ersterMonat
  const vor = !!d && !!monat && monat < d.heute.slice(0, 7)
  const gehe = (n: number) => {
    if (!d || !monat) return
    const ziel = monatPlus(monat, n)
    if (ziel < d.ersterMonat || ziel > d.heute.slice(0, 7)) return
    setWahl(ziel === d.heute.slice(0, 7) ? null : ziel)
  }

  const liste = passt ? d.tage.filter(t => t.stand !== 'frei' || t.aufenthalte.length > 0) : []
  const mehrereGruppen = passt && new Set(d.tage.flatMap(t => [t.unitId, ...t.aufenthalte.map(a => a.unitId)]).filter(Boolean)).size > 1
  const s = passt ? d.summe : null

  return (
    <section className="space-y-3 scroll-mt-4" data-kita="verlauf" data-verlauf-monat={passt ? d.monat : ''} ref={abschnitt}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Anwesenheit</h3>
        <button type="button" className="text-xs font-semibold text-gray-500 underline" onClick={() => setOffen(false)} data-kita="verlauf-zuklappen">
          Zuklappen
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button type="button" aria-label="Monat davor" disabled={!zurueck} onClick={() => gehe(-1)} data-kita="verlauf-zurueck"
          className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-navy disabled:opacity-30">
          <ChevronLeft size={16} />
        </button>
        <p className="flex-1 text-center text-sm font-bold text-navy" data-kita="verlauf-monat">{monat ? monatLang(monat) : ' '}</p>
        <button type="button" aria-label="Monat danach" disabled={!vor} onClick={() => gehe(1)} data-kita="verlauf-vor"
          className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-navy disabled:opacity-30">
          <ChevronRight size={16} />
        </button>
      </div>

      {fehler ? (
        <Gescheitert text={fehler} nochmal={() => setVersuch(n => n + 1)} name="verlauf" />
      ) : !passt || !s ? (
        <p className="text-sm text-gray-500 flex items-center gap-2 py-2" data-kita="verlauf-laedt">
          <Loader2 size={16} className="animate-spin" /> Anwesenheit wird geladen …
        </p>
      ) : (
        <>
          {/* ── Die Summe des Monats ── */}
          <div className="rounded-xl bg-gray-50 px-3.5 py-3 space-y-1.5 text-sm text-navy" data-kita="verlauf-summe">
            <p data-kita="verlauf-zahlen">
              <strong data-kita="verlauf-tage">An {tage(s.tage)} da</strong>
              {s.abgemeldet > 0 && <> · <span data-kita="verlauf-abgemeldet">{tage(s.abgemeldet, 'Tag', 'Tage')} abgemeldet</span></>}
              {s.fehlt > 0 && <> · <span data-kita="verlauf-fehlt">{tage(s.fehlt, 'Tag', 'Tage')} nicht da</span></>}
            </p>
            {s.tage > 0 && (
              <p className="text-xs text-gray-600" data-kita="verlauf-dauer">
                Zusammen {dauerText(s.anwesend)} da
                {s.vereinbart !== null && <> — vereinbart waren an diesen Tagen {dauerText(s.vereinbart)}</>}.
              </p>
            )}
            {s.tageUeberschritten > 0 && (
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5" data-kita="verlauf-mehr">
                <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                <span>
                  An {tage(s.tageUeberschritten)} länger da als vereinbart — zusammen {dauerText(s.mehr)}.
                  Bis {d.toleranzMinuten} Minuten am Tag zählen nicht.
                </span>
              </p>
            )}
            {s.tageOhneGehzeit > 0 && (
              <p className="text-xs text-amber-900" data-kita="verlauf-ohne-gehzeit">
                An {tage(s.tageOhneGehzeit)} fehlt die Gehzeit — die Dauer {s.tageOhneGehzeit === 1 ? 'dieses Tages' : 'dieser Tage'} ist
                nicht mitgezählt. Berichtigen lässt sie sich im Gruppenbuch.
              </p>
            )}
            {s.nurGemeldet > 0 && (
              <p className="text-xs text-amber-900" data-kita="verlauf-nur-gemeldet">
                An {tage(s.nurGemeldet)} steht nur eine Meldung der Eltern, die niemand bestätigt hat — das zählt nicht als
                Anwesenheit. Klären lässt es sich im Gruppenbuch.
              </p>
            )}
            {s.ohneGruppe > 0 && (
              <p className="text-xs text-amber-900" data-kita="verlauf-ohne-gruppe">
                An {tage(s.ohneGruppe, 'Betreuungstag', 'Betreuungstagen')} gehörte das Kind zu keiner Gruppe und stand in keiner
                Tagesliste — niemand konnte es dort anwesend buchen.
              </p>
            )}
            {s.tage > 0 && s.tageOhneZeiten === s.tage && (
              <p className="text-xs text-gray-600" data-kita="verlauf-ohne-zeiten">
                Für diesen Monat sind keine Betreuungszeiten eingetragen — es gibt nichts, womit sich die Anwesenheit abgleichen ließe.
              </p>
            )}
          </div>

          {/* ── Die Tage ── */}
          {liste.length === 0 ? (
            <p className="text-sm text-gray-500" data-kita="verlauf-leer">
              {d.tage.length === 0
                ? 'In diesem Monat wurde das Kind nicht betreut.'
                : 'In diesem Monat steht kein Betreuungstag.'}
            </p>
          ) : (
            <ul className="divide-y divide-gray-100 border-y border-gray-100" data-kita="verlauf-tage">
              {liste.map(t => {
                const a = t.abgleich
                const ohneAbsprache = !a.vereinbart && !a.ohneZeiten && a.da
                const mehr = a.ueberschritten && a.mehr !== null
                const ausserhalb = !mehr && a.ausserhalb !== null && a.ausserhalb > d.toleranzMinuten
                /*
                 * Am Rechner drei Spalten: Tag, was war, was vereinbart war. Am Telefon steht die dritte UNTER der
                 * zweiten. Zuerst standen auch dort drei nebeneinander — für „was war" blieb so wenig Platz, dass
                 * „08:00–14:45" nach dem Strich umbrach (gesehen auf dem Bildschirmfoto der Prüfung).
                 */
                return (
                  <li key={t.tag} data-verlauf-tag={t.tag} data-stand={t.stand}
                    className="py-2 grid grid-cols-[74px_minmax(0,1fr)] sm:grid-cols-[74px_minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 text-sm">
                    <span className="tabular-nums text-gray-600">{tagKurz(t.tag)}</span>
                    <span className="min-w-0">
                      <span className={`font-semibold ${STAND_TEXT[t.stand].farbe}`} data-kita="verlauf-stand">{STAND_TEXT[t.stand].text}</span>
                      {t.aufenthalte.length > 0 && (
                        <span className="text-navy tabular-nums" data-kita="verlauf-zeiten">
                          {' · '}
                          {t.aufenthalte.map((x, i) => (
                            <span key={x.id}>
                              {i > 0 && ', '}
                              <span className="whitespace-nowrap">{x.kommen}–{x.gehen ?? '?'}</span>
                              {!x.bestaetigt && t.stand !== 'gemeldet' && ' (nur gemeldet)'}
                            </span>
                          ))}
                        </span>
                      )}
                      {mehrereGruppen && t.unitId && (
                        <span className="text-gray-500" data-kita="verlauf-gruppe"> · {d.gruppen[t.unitId] ?? 'Gruppe entfernt'}</span>
                      )}
                      {t.ohneBetrieb && <span className="text-gray-500"> · {t.ohneBetrieb}</span>}
                    </span>
                    {(a.vereinbart || ohneAbsprache || mehr || ausserhalb) && (
                      <span className="col-start-2 sm:col-start-3 sm:text-right text-xs text-gray-500 tabular-nums" data-kita="verlauf-rechts">
                        {a.vereinbart && <span className="sm:block whitespace-nowrap" data-kita="verlauf-vereinbart">vereinbart {a.vereinbart.von}–{a.vereinbart.bis}</span>}
                        {ohneAbsprache && <span className="sm:block" data-kita="verlauf-vereinbart">an dem Wochentag nichts vereinbart</span>}
                        {mehr && (
                          <>
                            {' '}
                            <span className="inline-block sm:mt-0.5 px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 font-semibold whitespace-nowrap" data-kita="verlauf-tag-mehr">
                              + {dauerText(a.mehr ?? 0)}
                            </span>
                          </>
                        )}
                        {ausserhalb && (
                          <>
                            {' '}
                            <span className="sm:block whitespace-nowrap" data-kita="verlauf-tag-ausserhalb">{dauerText(a.ausserhalb ?? 0)} außerhalb der Zeit</span>
                          </>
                        )}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          <p className="text-xs text-gray-400" data-kita="verlauf-hinweise">
            {d.von > `${d.monat}-01` && <>Der Verlauf beginnt am {datumKurz(d.von)} — davor sind nur noch die Zahlen des Hauses gespeichert. </>}
            Tage ohne Betreuung (Wochenenden, Feiertage, Schließzeiten, nicht vereinbarte Wochentage) stehen nicht in der Liste.
            Verglichen wird mit den Betreuungszeiten, die an dem Tag galten — soweit ihre Änderung in der Akte eingetragen ist.
            Das ist keine Abrechnung.
          </p>
        </>
      )}
    </section>
  )
}
