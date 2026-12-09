'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AlertTriangle, Building2, UserX } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { HINWEISARTEN, VERWAIST, type Hinweisgruppen } from '@/lib/lohnhinweise'

/**
 * §338 Was die letzte Vorbereitung des Monats zu sagen hatte — bleibend, über
 * den Abrechnungen.
 *
 * WAS HIER STAND
 * Ein Kasten für die Personen „ohne Freigabe" (§136), gefüllt aus der Antwort
 * auf den Knopf „Abrechnung vorbereiten" und nur so lange da, wie die Seite
 * offen blieb. Alles andere, was der Lauf meldete, kam als kurze Meldung am
 * Rand vorbei — oder gar nicht: Die Hinweise je Person zeigte die Seite nie.
 *
 * WIE JETZT
 * Der Kasten liest, was gespeichert ist (`PayrollHinweis`), und steht deshalb
 * auch nach dem Neuladen da — für jeden, der die Abrechnungen dieses Monats
 * sehen darf, nicht nur für den, der den Knopf gedrückt hat. Drei Dinge:
 * wer KEINE Abrechnung hat, geordnet nach dem Grund; was den Betrieb
 * betrifft; und wie viele Hinweise an den Abrechnungen selbst stehen (die
 * klappen an ihrer Zeile auf).
 */

/** Die Überschrift über einem Grund — die Worte der Hinweisarten, und eines für Hinweise ohne Zeile. */
const GRUND: Record<string, string> = {
  ...HINWEISARTEN,
  [VERWAIST]: 'Hinweise zu einer Abrechnung, die in dieser Liste nicht steht',
}

/** Wann der jüngste Hinweis entstand — in der Zeit dessen, der davorsitzt. */
function standText(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function Laufhinweise({ gruppen, alleOffen, alleUmschalten }: {
  gruppen: Hinweisgruppen
  /** Sind alle Zeilen mit Hinweisen aufgeklappt? */
  alleOffen: boolean
  alleUmschalten: () => void
}) {
  /*
   * Der Weg zum Monatsabschluss führt nur für die Standortleitung irgendwohin: Die Zeiterfassung liegt unter
   * `/admin`, und dessen Rahmen lässt nur ihre Rolle zu. Diese Seite gibt es aber zweimal — unter `/admin/payroll`
   * und, für die Unternehmensebene, unter `/company/payroll` (§131). Der alte Kasten zeigte den Verweis beiden;
   * die Geschäftsführung landete damit wortlos wieder auf ihrer Übersicht. Gesehen am Bildschirmfoto.
   */
  const pfad = usePathname()
  const istStandortleitung = !!pfad && pfad.startsWith('/admin')

  if (gruppen.anzahl === 0) return null

  const anAbrechnungen = Object.values(gruppen.jeAbrechnung).reduce((s, l) => s + l.length, 0)
  const abrechnungenMitHinweis = Object.keys(gruppen.jeAbrechnung).length
  const ohne = gruppen.personenOhneAbrechnung

  return (
    <Card>
      <div className="p-4 space-y-4" data-lohn="hinweise">
        <div className="flex items-start gap-2">
          <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
          <div>
            {/*
              §342 Hier stand „Aus der letzten Vorbereitung dieses Monats". Seit die einzelne Abrechnung von Hand
              ihre Hinweise hat, stimmte das nicht mehr: In einem Monat, in dem noch niemand „Abrechnung
              vorbereiten" gedrückt hat, stand der Satz über den Hinweisen einer Abrechnung von Hand. Gesehen am
              Bildschirmfoto. Woher ein Hinweis stammt, sagt er selbst (und die Marke „von Hand" an der Zeile).
            */}
            <p className="text-sm font-semibold text-navy" data-lohn="hinweise-kopf">
              Zu den Abrechnungen dieses Monats: {gruppen.anzahl} {gruppen.anzahl === 1 ? 'Hinweis' : 'Hinweise'}
            </p>
            {gruppen.stand && (
              <p className="text-xs text-gray-600 mt-0.5">Stand {standText(gruppen.stand)} Uhr</p>
            )}
          </div>
        </div>

        {gruppen.ohneAbrechnung.length > 0 && (
          <section className="space-y-3" data-lohn="hinweise-ohne-abrechnung">
            {ohne > 0 && (
              <h3 className="text-xs font-semibold text-navy flex items-center gap-1.5">
                <UserX size={14} className="text-amber-700" />
                {ohne} {ohne === 1 ? 'Person hat in diesem Monat keine Abrechnung' : 'Personen haben in diesem Monat keine Abrechnung'}
              </h3>
            )}
            {gruppen.ohneAbrechnung.map(grund => (
              <div key={grund.art} className="space-y-1.5" data-lohn="hinweise-grund" data-art={grund.art}>
                <p className="text-xs font-semibold text-gray-800">
                  {GRUND[grund.art] ?? grund.art} ({grund.personen.length})
                </p>
                {grund.art === 'ohneFreigabe' && (
                  <p className="text-xs text-gray-600">
                    Aus den erfassten Zeiten entstehen Zuschläge, und die sind Geld. Solange
                    der Monatsabschluss offen ist, können sich die Zeiten noch ändern — dann
                    stünde auf dem Beleg eine Zahl, die morgen nicht mehr stimmt.{' '}
                    {istStandortleitung ? (
                      <Link href="/admin/time-tracking" className="font-semibold text-navy underline underline-offset-2" data-lohn="hinweise-zum-abschluss">
                        Zum Monatsabschluss in der Zeiterfassung
                      </Link>
                    ) : (
                      <span className="font-semibold text-navy" data-lohn="hinweise-wer-freigibt">
                        Den Monat gibt die Standortleitung in ihrer Zeiterfassung frei.
                      </span>
                    )}
                  </p>
                )}
                <ul className="divide-y divide-gray-100 border-l-2 border-amber-200 pl-3">
                  {grund.personen.map(p => (
                    <li key={p.employeeId} className="py-1.5" data-lohn="hinweise-person">
                      <p className="text-sm font-semibold text-navy" data-lohn="hinweise-name">{p.name}</p>
                      {p.hinweise.map(h => (
                        <p key={h.id} className="text-xs text-gray-700 leading-relaxed" data-lohn="hinweise-text">{h.text}</p>
                      ))}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}

        {gruppen.betrieb.length > 0 && (
          <section className="space-y-1.5" data-lohn="hinweise-betrieb">
            <h3 className="text-xs font-semibold text-navy flex items-center gap-1.5">
              <Building2 size={14} className="text-amber-700" /> Zum Betrieb
            </h3>
            <ul className="space-y-1">
              {gruppen.betrieb.map(h => (
                <li key={h.id} className="text-xs text-gray-700 leading-relaxed">{h.text}</li>
              ))}
            </ul>
          </section>
        )}

        {anAbrechnungen > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2" data-lohn="hinweise-an-abrechnungen">
            <p className="text-xs text-gray-700">
              {anAbrechnungen} {anAbrechnungen === 1 ? 'Hinweis steht' : 'Hinweise stehen'} an{' '}
              {abrechnungenMitHinweis} {abrechnungenMitHinweis === 1 ? 'Abrechnung' : 'Abrechnungen'} —
              an der Zeile aufklappen.
            </p>
            <button
              type="button"
              onClick={alleUmschalten}
              aria-pressed={alleOffen}
              data-lohn="hinweise-alle"
              className="text-xs px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              {alleOffen ? 'Alle zuklappen' : 'Alle aufklappen'}
            </button>
          </div>
        )}
      </div>
    </Card>
  )
}
