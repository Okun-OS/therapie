'use client'

import { useEffect, useState } from 'react'
import { Printer, Loader2, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import { monatPlus, type Buchstand } from '@/lib/kita/gruppenbuch'
import { monatsende } from '@/lib/kita/bedarf'

/**
 * §326 Das Monatsblatt einer Gruppe — die Anwesenheitsliste zum Ansehen und
 * Ausdrucken.
 *
 * EINE SEITE FÜR SICH, ohne den Rahmen der Anwendung — wie die Jahresmeldung
 * (§317) und das Türschild (§311): Sie wird gedruckt oder als PDF abgelegt.
 * Öffnen kann sie nur die Leitung des Hauses; für jeden anderen antwortet die
 * Schnittstelle nicht.
 *
 * WAS SIE ZEIGT
 * Kinder mal Tage, aus derselben Rechnung wie die Tagesansicht des
 * Gruppenbuchs. Ein Zeichen je Tag, die Legende darunter.
 *
 * WAS SIE NICHT IST
 * Kein Formular einer Behörde und keine Abrechnung. Und kein Dokument, das
 * feststeht: Wird ein Aufenthalt berichtigt, zeigt das Blatt beim nächsten
 * Öffnen den berichtigten Stand — deshalb steht unten, wann es erstellt ist.
 *
 * DIE NOTIZEN WERDEN NICHT MITGEDRUCKT, außer jemand hakt es an. Eine
 * Anwesenheitsliste geht eher einmal aus dem Haus als das, was sich die
 * Gruppe zum Tag notiert hat.
 */
interface Blatt {
  gruppe: { id: string; name: string }
  standort: string; traeger: string | null
  monat: string; heute: string; fruehestens: string
  von: string; bis: string; erstelltAm: string
  tage: { tag: string; ohneBetrieb: string | null; anwesend: number }[]
  kinder: {
    id: string; vorname: string; nachname: string
    zellen: Record<string, Buchstand>
    anwesend: number; abgemeldet: number; fehlt: number
  }[]
  notizen: { id: string; tag: string; text: string; verfasser: string; nachgetragen: boolean }[]
}

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
const TAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']
const wochentag = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay()
const datumKurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`
const monatLang = (monat: string) => `${MONATE[Number(monat.slice(5)) - 1]} ${monat.slice(0, 4)}`
const zeitpunkt = (iso: string) => new Date(iso).toLocaleString('de-DE', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin',
})

/**
 * Das Zeichen je Stand — Buchstaben und Striche, keine Farben: Das Blatt muss
 * auch schwarz-weiß gedruckt lesbar sein.
 */
const ZEICHEN: Record<Buchstand, { zeichen: string; farbe: string }> = {
  da: { zeichen: 'x', farbe: 'text-teal-700' },
  anwesend: { zeichen: 'x', farbe: 'text-teal-700' },
  ohne_gehzeit: { zeichen: 'x*', farbe: 'text-amber-700' },
  gemeldet: { zeichen: '?', farbe: 'text-amber-700' },
  woanders: { zeichen: '→', farbe: 'text-gray-500' },
  abgemeldet: { zeichen: 'a', farbe: 'text-gray-500' },
  erwartet: { zeichen: '·', farbe: 'text-gray-400' },
  fehlt: { zeichen: '–', farbe: 'text-navy font-bold' },
  frei: { zeichen: '', farbe: '' },
}
const LEGENDE: [string, string][] = [
  ['x', 'anwesend'],
  ['x*', 'anwesend, die Gehzeit ist nicht eingetragen'],
  ['a', 'abgemeldet'],
  ['–', 'nicht da und nicht abgemeldet, an einem Betreuungstag'],
  ['?', 'von den Eltern gemeldet, von der Gruppe nie bestätigt — zählt nicht als anwesend'],
  ['→', 'an dem Tag in einer anderen Gruppe gebucht'],
  ['·', 'heute, noch nicht da'],
  ['leer', 'kein Betreuungstag, oder an dem Tag nicht in dieser Gruppe'],
]

export default function Monatsblatt({ params }: { params: { unitId: string; monat: string } }) {
  const [blatt, setBlatt] = useState<Blatt | null>(null)
  const [fehler, setFehler] = useState('')
  const [mitNotizen, setMitNotizen] = useState(false)

  useEffect(() => {
    fetch(`/api/kita/gruppenbuch/monat?unitId=${encodeURIComponent(params.unitId)}&monat=${encodeURIComponent(params.monat)}`)
      .then(async r => ({ ok: r.ok, body: await r.json().catch(() => ({})) }))
      .catch(() => ({ ok: false, body: { error: KEINE_VERBINDUNG } }))
      .then(r => {
        if (!r.ok) { setFehler(fehlertext(r.body, 'Das Monatsblatt konnte nicht geladen werden.')); return }
        setBlatt(r.body as Blatt)
      })
  }, [params.unitId, params.monat])

  if (!blatt) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500 p-6 text-center" data-buchblatt="leer">
        {fehler || <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>}
      </div>
    )
  }

  const davor = monatPlus(blatt.monat, -1)
  const danach = monatPlus(blatt.monat, 1)
  const zurueck = monatsende(davor) >= blatt.fruehestens
  const vor = danach <= blatt.heute.slice(0, 7)
  const zu = (t: Blatt['tage'][number]) => !!t.ohneBetrieb || wochentag(t.tag) === 0 || wochentag(t.tag) === 6
  const zuTage = blatt.tage.filter(t => t.ohneBetrieb)
  const knopf = 'w-10 h-10 rounded-xl border border-gray-200 bg-white flex items-center justify-center text-navy'

  return (
    <>
      {/*
        Im Druck engere Zeilen und Abstände: Ein voller Monat mit 26 Kindern — so viele, wie in eine Gruppe
        passen — brauchte zuerst zwei Seiten, die zweite für die letzten drei Kinder und die Legende. Gemessen
        im Druckbild, nicht gesehen: Am Bildschirm gibt es keine zweite Seite.
      */}
      <style>{`
        @page { size: A4 landscape; margin: 10mm; }
        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          [data-buchblatt="tabelle"] th, [data-buchblatt="tabelle"] td { padding-top: 1.5px; padding-bottom: 1.5px; }
          [data-buchblatt="blatt"] > * + * { margin-top: 6px !important; }
        }
      `}</style>
      {/* `print:min-h-0`: Im Druck hieße „mindestens so hoch wie der Bildschirm" „mindestens eine ganze Seite" —
          und mit den Rändern eine zweite, leere (§311). */}
      <div className="min-h-screen print:min-h-0 bg-gray-100 print:bg-white py-6 print:py-0" data-buchblatt="seite" data-monat={blatt.monat}>
        <div className="max-w-[1200px] mx-auto px-4 print:px-0 space-y-4">
          <div className="print:hidden flex flex-wrap items-center gap-2">
            {zurueck
              ? <a href={`/gruppenbuch/${blatt.gruppe.id}/${davor}`} aria-label="Einen Monat zurück" data-buchblatt="monat-zurueck" className={knopf}><ChevronLeft size={18} /></a>
              : <span className={`${knopf} opacity-40`} aria-hidden="true"><ChevronLeft size={18} /></span>}
            {vor
              ? <a href={`/gruppenbuch/${blatt.gruppe.id}/${danach}`} aria-label="Einen Monat weiter" data-buchblatt="monat-vor" className={knopf}><ChevronRight size={18} /></a>
              : <span className={`${knopf} opacity-40`} aria-hidden="true"><ChevronRight size={18} /></span>}
            <Button onClick={() => window.print()} data-buchblatt="drucken"><Printer size={16} /> Drucken oder als PDF sichern</Button>
            {blatt.notizen.length > 0 && (
              <label className="text-sm text-navy inline-flex items-center gap-2 ml-1">
                <input type="checkbox" name="notizen-drucken" checked={mitNotizen} onChange={e => setMitNotizen(e.target.checked)}
                  className="w-4 h-4 accent-teal-600" />
                Notizen mitdrucken
              </label>
            )}
          </div>

          <div className="bg-white rounded-2xl print:rounded-none border border-gray-200 print:border-0 p-5 print:p-0 space-y-4" data-buchblatt="blatt">
            <div className="flex flex-wrap items-end gap-x-8 gap-y-1">
              <div>
                <p className="text-xs text-gray-500">{[blatt.traeger, blatt.standort].filter(Boolean).join(' · ')}</p>
                <h1 className="text-xl font-bold text-navy" data-buchblatt="titel">
                  Gruppenbuch {blatt.gruppe.name} — {monatLang(blatt.monat)}
                </h1>
              </div>
              <p className="text-xs text-gray-500 pb-1" data-buchblatt="zeitraum">
                {/* Reicht das Blatt nicht über den ganzen Monat, steht es da — sonst sähe der Rest aus wie „niemand da". */}
                {blatt.bis < monatsende(blatt.monat) && `Der Monat läuft noch: Das Blatt reicht bis zum ${datumKurz(blatt.bis)}. `}
                {blatt.von > `${blatt.monat}-01` && `Das Blatt beginnt am ${datumKurz(blatt.von)} — davor sind nach Ablauf der Aufbewahrungsfrist nur noch Zahlen gespeichert.`}
              </p>
            </div>

            {blatt.kinder.length === 0 ? (
              <p className="text-sm text-gray-600" data-buchblatt="ohne-kinder">In diesem Monat stand kein Kind im Buch dieser Gruppe.</p>
            ) : (
              <div className="overflow-x-auto print:overflow-visible">
                {/*
                  Feste Spalten: der Name links, die drei Summen rechts, und die Tage teilen sich den Rest zu
                  gleichen Teilen. Zuerst nahm sich die Namensspalte, was übrig war — im laufenden Monat mit
                  acht Tagen war sie drei Viertel des Blatts breit, und die Tage klebten als schmaler Streifen
                  am rechten Rand. Gesehen auf dem Bildschirmfoto.

                  Die Mindestbreite richtet sich nach der Zahl der Tage: Am Telefon lässt sich ein voller Monat
                  in seinem Rahmen schieben, und ein Monat mit acht Tagen ist nicht breiter, als er sein muss.
                  Im Druck gilt sie nicht — dort gibt das Blatt die Breite vor.
                */}
                <table className="w-full print:!min-w-0 table-fixed border-collapse text-[11px] print:text-[9px] tabular-nums" data-buchblatt="tabelle"
                  style={{ minWidth: 270 + blatt.tage.length * 26 }}>
                  <colgroup>
                    <col className="w-[132px] sm:w-[210px] print:w-[50mm]" />
                    {blatt.tage.map(t => <col key={t.tag} />)}
                    <col className="w-[40px] print:w-[9mm]" />
                    <col className="w-[40px] print:w-[9mm]" />
                    <col className="w-[58px] print:w-[13mm]" />
                  </colgroup>
                  <thead>
                    <tr>
                      <th className="text-left font-semibold text-gray-500 border border-gray-200 px-1.5 py-1 sticky left-0 bg-white print:static">Kind</th>
                      {blatt.tage.map(t => (
                        <th key={t.tag} title={t.ohneBetrieb ?? undefined} data-tag={t.tag} data-zu={zu(t) ? '1' : '0'}
                          className={`font-semibold border border-gray-200 px-0 py-1 ${zu(t) ? 'bg-gray-100 text-gray-400' : 'text-gray-600'}`}>
                          <span className="block leading-tight">{TAGE[wochentag(t.tag)]}</span>
                          <span className="block leading-tight">{Number(t.tag.slice(8))}</span>
                        </th>
                      ))}
                      <th className="font-semibold text-gray-500 border border-gray-200 px-1 py-1" title="Tage anwesend">da</th>
                      <th className="font-semibold text-gray-500 border border-gray-200 px-1 py-1" title="Tage abgemeldet">abg.</th>
                      <th className="font-semibold text-gray-500 border border-gray-200 px-1 py-1" title="Betreuungstage, an denen das Kind weder da noch abgemeldet war">nicht da</th>
                    </tr>
                  </thead>
                  <tbody>
                    {blatt.kinder.map(k => (
                      <tr key={k.id} data-kind={k.id}>
                        <td className="text-left text-navy border border-gray-200 px-1.5 py-1 break-words sticky left-0 bg-white print:static">
                          {k.vorname} {k.nachname}
                        </td>
                        {blatt.tage.map(t => {
                          const stand = k.zellen[t.tag]
                          const z = stand ? ZEICHEN[stand] : null
                          return (
                            <td key={t.tag} data-tag={t.tag} data-stand={stand ?? ''}
                              className={`text-center border border-gray-200 px-0 py-1 ${zu(t) ? 'bg-gray-100' : ''} ${z?.farbe ?? ''}`}>
                              {z?.zeichen ?? ''}
                            </td>
                          )
                        })}
                        <td className="text-center border border-gray-200 px-1 py-1 font-semibold text-navy" data-feld="anwesend">{k.anwesend}</td>
                        <td className="text-center border border-gray-200 px-1 py-1 text-gray-600" data-feld="abgemeldet">{k.abgemeldet}</td>
                        <td className="text-center border border-gray-200 px-1 py-1 text-gray-600" data-feld="fehlt">{k.fehlt}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr data-buchblatt="summe">
                      <td className="text-left font-semibold text-gray-500 border border-gray-200 px-1.5 py-1 sticky left-0 bg-white print:static">anwesend</td>
                      {blatt.tage.map(t => (
                        <td key={t.tag} data-tag={t.tag}
                          className={`text-center border border-gray-200 px-0 py-1 font-semibold text-navy ${zu(t) ? 'bg-gray-100' : ''}`}>
                          {t.anwesend > 0 ? t.anwesend : ''}
                        </td>
                      ))}
                      <td className="border border-gray-200" colSpan={3} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            <div className="text-[11px] print:text-[8.5px] text-gray-600 space-y-1" data-buchblatt="legende">
              <p className="flex flex-wrap gap-x-4 gap-y-0.5">
                {LEGENDE.map(([zeichen, text]) => (
                  <span key={zeichen}><strong className="text-navy">{zeichen}</strong> {text}</span>
                ))}
              </p>
              {zuTage.length > 0 && (
                <p data-buchblatt="ohne-betrieb">
                  Nicht offen: {zuTage.map(t => `${Number(t.tag.slice(8))}.${Number(t.tag.slice(5, 7))}. ${t.ohneBetrieb}`).join(' · ')}.
                </p>
              )}
              <p>
                Ob ein Tag ein Betreuungstag war, richtet sich nach den Betreuungszeiten, die an dem Tag galten (soweit
                ihre Änderung in der Kinderakte eingetragen ist) — ohne eingetragene Zeiten gilt Montag bis Freitag.
              </p>
            </div>

            {blatt.notizen.length > 0 && (
              <div className={mitNotizen ? '' : 'print:hidden'} data-buchblatt="notizen" data-mitdrucken={mitNotizen ? '1' : '0'}>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Notizen der Gruppe</p>
                <ul className="text-sm print:text-[10px] divide-y divide-gray-100">
                  {blatt.notizen.map(n => (
                    <li key={n.id} className="py-1.5 flex gap-3 break-inside-avoid" data-tag={n.tag}>
                      <span className="shrink-0 w-14 text-gray-500 tabular-nums">{n.tag.slice(8)}.{n.tag.slice(5, 7)}.</span>
                      <span className="min-w-0">
                        <span className="text-navy whitespace-pre-wrap break-words">{n.text}</span>
                        <span className="text-gray-400"> — {n.verfasser}{n.nachgetragen ? ', nachgetragen' : ''}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-[11px] print:text-[8.5px] text-gray-500" data-buchblatt="erstellt">
              Erstellt am {zeitpunkt(blatt.erstelltAm)} Uhr aus dem Gruppenbuch. Wird ein Aufenthalt später berichtigt,
              zeigt ein neu erstelltes Blatt den berichtigten Stand.
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
