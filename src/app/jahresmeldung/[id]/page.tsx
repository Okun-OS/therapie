'use client'

import { useEffect, useState } from 'react'
import { Printer, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { fehlertext } from '@/lib/kita/fehlertext'

/**
 * §317 Eine festgehaltene Jahresmeldung zum Ansehen und Ausdrucken.
 *
 * EINE SEITE FÜR SICH, ohne den Rahmen der Anwendung — wie das Blatt eines
 * Türschilds (§311): Sie wird gedruckt oder als PDF abgelegt, und auf dem
 * Papier hat eine Menüleiste nichts zu suchen.
 *
 * WAS SIE ZEIGT
 * Was beim Festhalten gespeichert wurde. Es wird nicht neu gezählt — die
 * Meldung von damals bleibt die von damals.
 *
 * WAS SIE NICHT IST
 * Kein Formular einer Behörde. Welche Stelle die Meldung in welcher Form
 * haben will, ist je Land verschieden; dieses Blatt belegt, welche Zahl die
 * Einrichtung zu welchem Stichtag festgehalten hat.
 */
interface Blatt {
  id: string; stichtag: string; belegt: number; festgehaltenAm: string
  standort: string; traeger: string | null
  nachGruppe: { gruppe: string; belegt: number }[]
  nachAlter: { gruppe: string; text: string; belegt: number }[]
}

const datumKurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`
const zeitpunkt = (iso: string) => new Date(iso).toLocaleString('de-DE', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  timeZone: 'Europe/Berlin',
})

export default function JahresmeldungBlatt({ params }: { params: { id: string } }) {
  const [blatt, setBlatt] = useState<Blatt | null>(null)
  const [fehler, setFehler] = useState('')

  useEffect(() => {
    fetch(`/api/kita/jahresmeldung/${params.id}`)
      .then(async r => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(fehlertext(d, 'Die Meldung konnte nicht geladen werden.'))
        setBlatt(d.meldung)
      })
      .catch(e => setFehler(e.message))
  }, [params.id])

  if (!blatt) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500 p-6 text-center" data-meldeblatt="leer">
        {fehler || <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>}
      </div>
    )
  }

  const Tabelle = ({ titel, zeilen, kennung }: { titel: string; zeilen: (readonly [string, number])[]; kennung: string }) => (
    <div data-meldeblatt={kennung}>
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{titel}</p>
      <table className="w-full text-sm tabular-nums">
        <tbody>
          {zeilen.map(([name, n]) => (
            <tr key={name} className="border-t border-gray-200">
              <td className="py-1.5 pr-3 text-navy">{name}</td>
              <td className="py-1.5 text-right font-semibold">{n}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  return (
    // `print:min-h-0`: Im Druck hieße „mindestens so hoch wie der Bildschirm"
    // „mindestens eine ganze Seite" — und mit den Rändern eine zweite, leere.
    <div className="min-h-screen print:min-h-0 bg-gray-100 print:bg-white py-8 print:py-0" data-meldeblatt="seite">
      <div className="max-w-2xl mx-auto px-4 print:px-0 space-y-4">
        <div className="print:hidden">
          <Button onClick={() => window.print()} data-meldeblatt="drucken"><Printer size={16} /> Drucken oder als PDF sichern</Button>
        </div>

        <div className="bg-white rounded-2xl print:rounded-none border border-gray-200 print:border-0 p-8 space-y-6 break-inside-avoid"
          data-meldeblatt="blatt">
          <div>
            <p className="text-sm text-gray-500">{blatt.traeger ?? ''}</p>
            <h1 className="text-2xl font-bold text-navy mt-1">Meldung der belegten Plätze</h1>
            <p className="text-sm text-gray-600 mt-1">nach §47 Abs. 1 SGB VIII</p>
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
            <dt className="text-gray-500">Einrichtung</dt>
            <dd className="text-navy font-semibold" data-meldeblatt="standort">{blatt.standort}</dd>
            <dt className="text-gray-500">Stichtag</dt>
            <dd className="text-navy font-semibold tabular-nums" data-meldeblatt="stichtag">{datumKurz(blatt.stichtag)}</dd>
          </dl>

          <div className="border-y border-gray-200 py-5">
            <p className="text-sm text-gray-600">Belegte Plätze am Stichtag</p>
            <p className="text-5xl font-bold text-navy tabular-nums" data-meldeblatt="zahl">{blatt.belegt}</p>
            <p className="text-xs text-gray-500 mt-2">
              Gezählt sind die Betreuungsverträge, die am Stichtag liefen.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8">
            <Tabelle titel="nach Gruppe" kennung="gruppen" zeilen={blatt.nachGruppe.map(g => [g.gruppe, g.belegt] as const)} />
            <Tabelle titel="nach Alter am Stichtag" kennung="alter" zeilen={blatt.nachAlter.map(g => [g.text, g.belegt] as const)} />
          </div>

          <p className="text-xs text-gray-500" data-meldeblatt="festgehalten">
            Festgehalten am {zeitpunkt(blatt.festgehaltenAm)} Uhr. Die Zahlen sind seither unverändert —
            dieses Blatt gibt wieder, was an diesem Tag gezählt wurde.
          </p>
        </div>
      </div>
    </div>
  )
}
