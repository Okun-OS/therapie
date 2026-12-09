'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Blocks, CalendarDays, UserRound, Briefcase } from 'lucide-react'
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
 * Kind, die Termine der Einrichtung (§346) und ihr Konto.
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

  const reiter: { href: string; text: string; icon: typeof Blocks; aktiv: boolean }[] = [
    { href: '/eltern', text: 'Meine Kinder', icon: Blocks, aktiv: pfad === '/eltern' },
    // §346 Was in der Einrichtung ansteht — soweit es die eigenen Kinder betrifft.
    { href: '/eltern/termine', text: 'Termine', icon: CalendarDays, aktiv: pfad.startsWith('/eltern/termine') },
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
        <div className="max-w-xl mx-auto grid grid-cols-3">
          {reiter.map(r => (
            <Link
              key={r.href} href={r.href} aria-current={r.aktiv ? 'page' : undefined}
              className={`h-16 flex flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
                r.aktiv ? 'text-teal-700' : 'text-gray-500'}`}
            >
              <r.icon size={22} strokeWidth={r.aktiv ? 2.4 : 1.8} />
              {r.text}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
