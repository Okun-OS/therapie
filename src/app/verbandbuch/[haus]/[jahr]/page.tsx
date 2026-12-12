'use client'

import { useEffect, useState } from 'react'
import { Printer, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import type { Vorfallinhalt } from '@/lib/kita/vorfall'

/**
 * §398 Das Verbandbuch eines Hauses für ein Jahr — zum Ansehen und Ausdrucken.
 *
 * EINE SEITE FÜR SICH, ohne den Rahmen der Anwendung — wie die Jahresmeldung
 * (§317) und das Monatsblatt des Gruppenbuchs (§326). Öffnen kann sie nur
 * die Leitung des Hauses; für jeden anderen antwortet die Schnittstelle nicht.
 *
 * WOZU
 * In der Gruppe steht, was heute wichtig ist, in der Akte, was zu EINEM Kind
 * festgehalten wurde. Will der Träger oder die Unfallkasse das Buch sehen,
 * braucht es alle Einträge eines Hauses hintereinander — das fehlte.
 *
 * VON VORN NACH HINTEN, der älteste Eintrag zuerst, und OHNE laufende Nummer:
 * Ein Eintrag, den die Leitung für einen früheren Tag nachträgt, schöbe alle
 * Nummern dahinter um eins weiter — zwei Ausdrucke desselben Jahres nennten
 * dann denselben Vorfall verschieden.
 *
 * ZURÜCKGEZOGENES BLEIBT STEHEN, ohne Inhalt: An der Stelle stand etwas, und
 * das Blatt soll nicht so tun, als wäre dort nie etwas gewesen.
 *
 * EIN AUSDRUCK LÖSCHT SICH NICHT VON SELBST. In der Anwendung verschwinden
 * die Einträge nach der Aufbewahrungszeit; ein Blatt Papier nicht. Das steht
 * unten auf dem Blatt, weil es dort gelesen wird, wo es gilt.
 */
interface Eintrag {
  id: string; kind: string; gruppe: string | null; datum: string; um: string
  inhalt: Vorfallinhalt | null
  eingetragenVon: string; eingetragenAm: string; nachgetragen: boolean
  elternInformiert: { am: string; von: string } | null
  zurueckgezogen: { am: string; von: string; grund: string | null } | null
  nachtraege: { id: string; text: string | null; von: string; am: string }[]
}
interface Buch {
  jahr: number; jahre: number[]; erstelltAm: string
  haus: { id: string; name: string }; traeger: string | null
  eintraege: Eintrag[]
}

/*
 * IM DRUCK KLEINER UND ENGER. Am Bildschirm gelesen passt die Schrift der Anwendung; auf Papier brauchten vier
 * Einträge damit zwei Seiten (gemessen am Druckbild, nicht gesehen — am Bildschirm gibt es keine zweite Seite).
 * Ein Jahr eines Hauses sind schnell fünfzig Einträge: Mit 9 Punkt stehen fünf bis sechs auf einer Seite.
 */
const KLEIN = 'text-xs print:text-[10.5px] text-gray-500'

const datumKurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`
const zeitpunkt = (iso: string) => new Date(iso).toLocaleString('de-DE', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin',
})

export default function Hausverbandbuch({ params }: { params: { haus: string; jahr: string } }) {
  const [buch, setBuch] = useState<Buch | null>(null)
  const [fehler, setFehler] = useState('')

  useEffect(() => {
    fetch(`/api/kita/vorfaelle?locationId=${encodeURIComponent(params.haus)}&jahr=${encodeURIComponent(params.jahr)}`)
      .then(async r => ({ ok: r.ok, body: await r.json().catch(() => ({})) }))
      .catch(() => ({ ok: false, body: { error: KEINE_VERBINDUNG } }))
      .then(r => {
        if (!r.ok) { setFehler(fehlertext(r.body, 'Das Verbandbuch konnte nicht geladen werden.')); return }
        setBuch(r.body as Buch)
      })
  }, [params.haus, params.jahr])

  if (!buch) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500 p-6 text-center" data-hausbuch="leer">
        {fehler || <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>}
      </div>
    )
  }

  const zurueckgezogen = buch.eintraege.filter(e => e.zurueckgezogen).length
  const zeile = (name: string, wert: React.ReactNode) => (
    <div key={name} className="grid grid-cols-[10.5rem_1fr] print:grid-cols-[9rem_1fr] gap-x-3">
      <dt className={`${KLEIN} pt-0.5`}>{name}</dt>
      <dd className="min-w-0 break-words whitespace-pre-line">{wert}</dd>
    </div>
  )

  return (
    <>
      <style>{`@page { size: A4 portrait; margin: 14mm; }`}</style>
      {/* `print:min-h-0`: Im Druck hieße „mindestens so hoch wie der Bildschirm" „mindestens eine ganze Seite" —
          und mit den Rändern eine zweite, leere (§311). */}
      <div className="min-h-screen print:min-h-0 bg-gray-100 print:bg-white py-6 print:py-0" data-hausbuch="seite" data-jahr={buch.jahr}>
        {/* `print:space-y-0`: Die Bedienleiste ist im Druck fort, der Abstand zu ihr bliebe sonst als leerer Rand oben stehen. */}
        <div className="max-w-3xl mx-auto px-4 print:px-0 space-y-4 print:space-y-0">
          <div className="print:hidden space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => window.print()} data-hausbuch="drucken"><Printer size={16} /> Drucken oder als PDF sichern</Button>
              <nav className="flex flex-wrap items-center gap-1 ml-1" aria-label="Jahr">
                {buch.jahre.map(j => j === buch.jahr
                  ? <span key={j} className="px-3 h-10 inline-flex items-center rounded-xl bg-navy text-white text-sm font-semibold tabular-nums" aria-current="page">{j}</span>
                  : <a key={j} href={`/verbandbuch/${buch.haus.id}/${j}`} data-hausbuch={`jahr-${j}`}
                      className="px-3 h-10 inline-flex items-center rounded-xl border border-gray-200 bg-white text-sm font-semibold text-navy tabular-nums">{j}</a>)}
              </nav>
            </div>
            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2" data-hausbuch="vertraulich">
              Dieses Blatt enthält Angaben zur Gesundheit von Kindern. Ausgedruckt oder als Datei gesichert gehört es
              unter Verschluss — und dass es geöffnet wurde, steht im Zugriffsprotokoll.
            </p>
          </div>

          <div className="bg-white rounded-2xl print:rounded-none border border-gray-200 print:border-0 p-8 print:p-0 space-y-5 print:space-y-3" data-hausbuch="blatt">
            <div>
              <p className="text-sm print:text-[12px] text-gray-500">{buch.traeger ?? ''}</p>
              <h1 className="text-2xl print:text-xl font-bold text-navy mt-1 print:mt-0">Verbandbuch {buch.jahr}</h1>
              <p className="text-sm print:text-[12px] text-gray-600 mt-1 print:mt-0">Aufzeichnungen über Erste Hilfe nach § 24 Abs. 6 DGUV Vorschrift 1</p>
            </div>

            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 print:gap-y-0.5 text-sm print:text-[12px]">
              <dt className="text-gray-500">Einrichtung</dt>
              <dd className="text-navy font-semibold" data-hausbuch="haus">{buch.haus.name}</dd>
              <dt className="text-gray-500">Einträge</dt>
              <dd className="text-navy font-semibold tabular-nums" data-hausbuch="zahl">
                {buch.eintraege.length}{zurueckgezogen > 0 ? ` — davon ${zurueckgezogen} zurückgezogen` : ''}
              </dd>
            </dl>

            {buch.eintraege.length === 0 && (
              <p className="text-sm text-gray-600 border-t border-gray-300 pt-4" data-hausbuch="nichts">
                Für {buch.jahr} ist in diesem Haus keine Erste Hilfe festgehalten.
              </p>
            )}

            {buch.eintraege.map(e => (
              <section key={e.id} className="break-inside-avoid border-t border-gray-300 pt-3 print:pt-2 space-y-1.5 print:space-y-1 text-sm print:text-[12px] print:leading-snug text-navy"
                data-hausbuch="eintrag" data-eintrag={e.id} data-zurueckgezogen={e.zurueckgezogen ? '1' : undefined}>
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="font-bold tabular-nums" data-hausbuch="wann">{datumKurz(e.datum)}, {e.um} Uhr</span>
                  <span className="font-bold break-words" data-hausbuch="kind">{e.kind}</span>
                  {e.gruppe && <span className="text-gray-600" data-hausbuch="gruppe">{e.gruppe}</span>}
                </p>

                {e.zurueckgezogen ? (
                  <p className="text-gray-700" data-hausbuch="zurueckgezogen">
                    <span className="font-semibold">Zurückgezogen</span> von {e.zurueckgezogen.von}, {zeitpunkt(e.zurueckgezogen.am)} Uhr.
                    Der Inhalt ist gelöscht.
                    {e.zurueckgezogen.grund && <span className="block">Begründung: &bdquo;{e.zurueckgezogen.grund}&ldquo;</span>}
                  </p>
                ) : e.inhalt === null ? (
                  <p data-hausbuch="unlesbar">Der Inhalt dieses Eintrags lässt sich nicht lesen.</p>
                ) : (
                  <dl className="space-y-0.5" data-hausbuch="inhalt">
                    {zeile('Wo', e.inhalt.ort)}
                    {zeile('Was geschah', e.inhalt.hergang)}
                    {zeile('Verletzung', e.inhalt.verletzung)}
                    {zeile('Erste Hilfe', `${e.inhalt.ersteHilfe} (${e.inhalt.hilfeUm} Uhr, ${e.inhalt.ersthelfer})`)}
                    {e.inhalt.zeugen && zeile('Gesehen hat es', e.inhalt.zeugen)}
                    {zeile('Ärztliche Behandlung nötig', e.inhalt.arzt ? 'ja' : 'nein')}
                    {zeile('Eltern informiert', e.elternInformiert
                      ? `ja — festgehalten von ${e.elternInformiert.von}, ${zeitpunkt(e.elternInformiert.am)} Uhr`
                      : 'nicht festgehalten')}
                  </dl>
                )}

                {e.nachtraege.length > 0 && (
                  <ul className="space-y-0.5" data-hausbuch="nachtraege">
                    {e.nachtraege.map(n => (
                      <li key={n.id} className="break-words">
                        <span className={KLEIN}>Nachtrag, {n.von}, {zeitpunkt(n.am)} Uhr:</span> {n.text ?? '(nicht lesbar)'}
                      </li>
                    ))}
                  </ul>
                )}

                <p className={KLEIN} data-hausbuch="eingetragen">
                  Eingetragen von {e.eingetragenVon}, {zeitpunkt(e.eingetragenAm)} Uhr{e.nachgetragen ? ' — nachgetragen' : ''}
                </p>
              </section>
            ))}

            <p className={`${KLEIN} border-t border-gray-300 pt-3 print:pt-2 break-inside-avoid`} data-hausbuch="stand">
              Stand: {zeitpunkt(buch.erstelltAm)} Uhr — was danach nachgetragen oder zurückgezogen wird, zeigt erst ein
              neuer Ausdruck. Vertraulich zu behandeln. In der Anwendung werden diese Aufzeichnungen fünf Jahre aufbewahrt
              und dann gelöscht; ein Ausdruck oder eine gesicherte Datei nicht von selbst.
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
