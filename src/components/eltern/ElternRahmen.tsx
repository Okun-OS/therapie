'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Blocks, CalendarDays, ListChecks, UserRound, Briefcase } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { Logo } from '@/components/ui/Logo'
import { AppRahmen } from '@/components/app/AppRahmen'
import { Warteschlange } from '@/components/offline/Warteschlange'
import { startpfad } from '@/lib/startpfad'

/**
 * §305 Der Rahmen des Eltern-Bereichs.
 *
 * WARUM EIN EIGENER UND NICHT DER DER BESCHÄFTIGTEN
 * Der Rahmen der Beschäftigten bringt mit, was zur Arbeit gehört: die Leiste
 * mit Dienstplan und Stempeluhr, die Glocke, den Chat, die Einführungstour,
 * den Hilfeknopf. Nichts davon ist für Eltern gedacht, und fast alles davon
 * fragt Schnittstellen, die ihnen zu Recht verschlossen sind. Eltern
 * bekommen deshalb einen Rahmen, in dem nur steht, was sie brauchen: ihr
 * Kind, die Termine der Einrichtung (§346), ihre Abstimmungen (§349) und ihr
 * Konto.
 *
 * §349 DER PUNKT AN „ABSTIMMUNGEN"
 * Eine Abstimmung, von der niemand erfährt, beantwortet niemand — und eine
 * Benachrichtigung gibt es für sie (noch) nicht. Deshalb steht an dem
 * Eintrag ein Punkt, solange eine läuft, zu der für eines der eigenen Kinder
 * die Antwort fehlt. Gefragt wird dafür dieselbe Schnittstelle wie auf der
 * Seite selbst; sie gibt nur her, was die eigenen Kinder betrifft. Geht die
 * Frage schief (kein Netz, kein Elternzugang), steht kein Punkt da — er ist
 * ein Hinweis, keine Auskunft.
 *
 * FÜR DIE ERZIEHERIN, DIE AUCH MUTTER IST
 * Derselbe Rahmen — mit Absicht. Wer hier ist, ist als Elternteil hier und
 * nicht im Dienst; das soll man dem Bildschirm ansehen. Statt „Konto" steht
 * bei ihr „Zur Arbeit": Ihr Konto ist das der Beschäftigten, und das
 * verwaltet sie dort.
 *
 * `AppRahmen` hängt auch hier: Wer die Bestätigung mit dem zweiten Faktor
 * beim Öffnen eingeschaltet hat (§289), bekommt sie in jedem Bereich
 * gestellt — gesperrt wird am Server, und ohne die Abfrage stünde man vor
 * einer Seite, die nur noch Fehler zeigt.
 */
export function ElternRahmen({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const pfad = usePathname()
  const imDienst = !!user && user.role !== 'sorgeberechtigt'
  const angemeldet = !!user

  const [offen, setOffen] = useState(0)
  useEffect(() => {
    if (!angemeldet) { setOffen(0); return }
    let gilt = true
    const fragen = async () => {
      try {
        const r = await fetch('/api/eltern/abstimmungen')
        if (!r.ok) { if (gilt) setOffen(0); return }
        const b = await r.json() as { abstimmungen?: { offen: boolean; kinder: { antwort: unknown }[] }[] }
        if (gilt) setOffen((b.abstimmungen ?? []).filter(a => a.offen && a.kinder.some(k => !k.antwort)).length)
      } catch { /* ohne Netz bleibt stehen, was vorhin galt */ }
    }
    void fragen()
    // Die Seite der Abstimmungen meldet, wenn dort geantwortet wurde — sonst stünde der Punkt bis zum nächsten Seitenwechsel.
    window.addEventListener('eltern:abstimmungen', fragen)
    return () => { gilt = false; window.removeEventListener('eltern:abstimmungen', fragen) }
    // `pfad`: bei jedem Seitenwechsel im Bereich neu — die andere sorgeberechtigte Person kann inzwischen geantwortet haben.
  }, [angemeldet, pfad])

  const reiter: { href: string; text: string; icon: typeof Blocks; aktiv: boolean; offen?: number }[] = [
    { href: '/eltern', text: 'Meine Kinder', icon: Blocks, aktiv: pfad === '/eltern' },
    // §346 Was in der Einrichtung ansteht — soweit es die eigenen Kinder betrifft.
    { href: '/eltern/termine', text: 'Termine', icon: CalendarDays, aktiv: pfad.startsWith('/eltern/termine') },
    // §349 Was die Einrichtung fragt — zum Ankreuzen.
    { href: '/eltern/abstimmungen', text: 'Abstimmungen', icon: ListChecks, aktiv: pfad.startsWith('/eltern/abstimmungen'), offen },
    imDienst
      ? { href: startpfad(user!.role), text: 'Zur Arbeit', icon: Briefcase, aktiv: false }
      // Aktiv NUR auf der Kontoseite. Hier stand „alles außer /eltern" — an
      // der Tür (`/t/…`), die denselben Rahmen trägt, leuchtete damit „Konto".
      : { href: '/eltern/konto', text: 'Konto', icon: UserRound, aktiv: pfad.startsWith('/eltern/konto') },
  ]

  return (
    <div className="min-h-screen bg-gray-50" data-eltern="rahmen">
      <AppRahmen />

      <header
        className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-gray-100"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center gap-3">
          <Logo variant="icon" iconSize={30} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-navy truncate" data-eltern="einrichtung">
              {user?.customerName ?? 'Meine Kinder'}
            </p>
            <p className="text-[11px] text-gray-500 -mt-0.5">Eltern-Zugang</p>
          </div>
        </div>
      </header>

      {/*
        §313 Die Warteschlange. Kein Netz an der Tür ist in einer Kita der
        Normalfall: Was Eltern dann melden, wird auf dem Telefon gemerkt und
        nachgereicht — und hier steht, dass etwas wartet, auf jeder Seite des
        Bereichs. Eine Meldung, die still im Telefon liegt, wäre schlimmer
        als eine Fehlermeldung.
      */}
      <div className="max-w-xl mx-auto"><Warteschlange anrede="sie" /></div>

      <main
        className="max-w-xl mx-auto px-4 py-5"
        style={{ paddingBottom: 'calc(96px + env(safe-area-inset-bottom, 0px))' }}
      >
        {children}
      </main>

      <nav
        aria-label="Eltern-Bereich"
        className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-gray-200"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="max-w-xl mx-auto grid grid-cols-4">
          {reiter.map(r => (
            <Link
              key={r.href} href={r.href} aria-current={r.aktiv ? 'page' : undefined}
              // Der Punkt ist nur zu sehen; wer die Seite vorgelesen bekommt, hört es am Namen des Eintrags.
              aria-label={r.offen ? `${r.text} — ${r.offen === 1 ? 'eine wartet' : `${r.offen} warten`} auf Ihre Antwort` : undefined}
              // Vier Einträge auf einem schmalen Telefon: 11 Pixel und enger gesetzt, damit „Abstimmungen" in seine
              // Spalte passt. Mit 11 Pixeln allein ragte das Wort auf 320 Pixeln Breite um einen Pixel hinaus (gemessen).
              className={`h-16 min-w-0 flex flex-col items-center justify-center gap-0.5 text-[11px] tracking-tight min-[400px]:text-xs min-[400px]:tracking-normal font-semibold ${
                r.aktiv ? 'text-teal-700' : 'text-gray-500'}`}
            >
              <span className="relative">
                <r.icon size={22} strokeWidth={r.aktiv ? 2.4 : 1.8} />
                {!!r.offen && (
                  <span aria-hidden="true" data-eltern="abstimmungen-punkt"
                    className="absolute -top-0.5 -right-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
                )}
              </span>
              {r.text}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
