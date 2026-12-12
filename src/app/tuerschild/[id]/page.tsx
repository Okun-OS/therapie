'use client'

import { useEffect, useState } from 'react'
import { Printer, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { fehlertext } from '@/lib/kita/fehlertext'

/**
 * §311 Das Blatt zum Ausdrucken: der QR-Code für eine Tür.
 *
 * EINE SEITE FÜR SICH, ohne den Rahmen der Anwendung — sie wird gedruckt und
 * an eine Tür gehängt, und auf dem Ausdruck hat eine Menüleiste nichts zu
 * suchen. Öffnen kann sie nur die Leitung des Hauses; für jeden anderen
 * antwortet die Schnittstelle nicht.
 *
 * WAS AUF DEM BLATT STEHT
 * Der Name der Tür, der Code, ein Satz für die Eltern. Nicht: irgendein
 * Name eines Kindes — die Seite kennt keinen.
 *
 * WAS NICHT GEDRUCKT WIRD
 * Die Hinweise für die Leitung darunter (die Adresse für den NFC-Aufkleber).
 * Sie stehen auf dem Bildschirm und fehlen auf dem Papier.
 *
 * EINE SEITE, NICHT ZWEI
 * Die erste Fassung druckte zwei: das Blatt und dahinter eine leere Seite.
 * Der Rahmen war „mindestens so hoch wie der Bildschirm" — im Druck heißt
 * das „mindestens eine ganze Seite", und mit den Rändern darum ist das mehr
 * als eine. Aufgefallen beim Nachzählen der Seiten im Druckbild, nicht beim
 * Hinsehen: Am Bildschirm sieht man die zweite Seite nicht.
 */
interface Blatt {
  schild: { bezeichnung: string; aktiv: boolean; standort: string | null; gruppe: string | null; adresse: string }
  qr: string
}

export default function TuerschildBlatt({ params }: { params: { id: string } }) {
  const [blatt, setBlatt] = useState<Blatt | null>(null)
  const [fehler, setFehler] = useState('')

  useEffect(() => {
    fetch(`/api/kita/tuerschilder/${params.id}`)
      .then(async r => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(fehlertext(d, 'Das Türschild konnte nicht geladen werden.'))
        setBlatt(d)
      })
      .catch(e => setFehler(e.message))
  }, [params.id])

  if (!blatt) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500 p-6 text-center" data-tuerblatt="leer">
        {fehler || <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Wird geladen …</span>}
      </div>
    )
  }

  const s = blatt.schild
  return (
    <div className="min-h-screen print:min-h-0 bg-gray-100 print:bg-white py-8 print:py-0" data-tuerblatt="seite">
      <div className="max-w-xl mx-auto px-4 print:px-0 space-y-4">
        <div className="flex items-center gap-3 print:hidden">
          <Button onClick={() => window.print()} data-tuerblatt="drucken"><Printer size={16} /> Drucken</Button>
          {!s.aktiv && (
            <p className="text-sm text-red-700">Dieses Schild ist abgeschaltet — sein Code führt zu nichts.</p>
          )}
        </div>

        {/* ── Das Blatt ── */}
        <div className="bg-white rounded-2xl print:rounded-none border border-gray-200 print:border-0 p-10 text-center space-y-6 break-inside-avoid"
          data-tuerblatt="blatt">
          <div>
            {s.standort && <p className="text-sm text-gray-500">{s.standort}</p>}
            <p className="text-4xl font-bold text-navy mt-1" data-tuerblatt="name">{s.bezeichnung}</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={blatt.qr} alt={`QR-Code für ${s.bezeichnung}`} className="mx-auto w-72 h-72" data-tuerblatt="qr" />
          <div className="space-y-2">
            <p className="text-2xl font-bold text-navy">Telefon dranhalten oder Code scannen</p>
            <p className="text-base text-gray-700">
              Ihr Kind ist gemeldet — beim Bringen als &bdquo;da&ldquo;, beim Abholen als &bdquo;weg&ldquo;.
              Die Gruppe bestätigt.
            </p>
          </div>
          <p className="text-sm text-gray-500">
            Kein Telefon zur Hand? Sagen Sie einfach in der Gruppe Bescheid.
          </p>
        </div>

        {/* ── Für die Leitung, nicht für die Tür ── */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-2 print:hidden" data-tuerblatt="anleitung">
          <p className="font-semibold text-navy">Für den NFC-Aufkleber</p>
          <p className="text-sm text-gray-600">
            Dieselbe Adresse gehört auf den Aufkleber neben dem Blatt. Mit einer App zum
            Beschreiben von NFC-Aufklebern als &bdquo;Adresse / URL&ldquo; aufspielen:
          </p>
          <p className="text-xs font-mono bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 break-all" data-tuerblatt="adresse">
            {s.adresse}
          </p>
          <p className="text-xs text-gray-500">
            Jeder Aufkleber des Typs NTAG213 oder größer genügt. Auf neueren Telefonen erscheint
            beim Dranhalten eine Mitteilung, die man antippt — der Code auf dem Blatt geht immer.
          </p>
        </div>
      </div>
    </div>
  )
}
