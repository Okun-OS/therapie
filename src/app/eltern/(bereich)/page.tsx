import { MeineKinder } from '@/components/eltern/MeineKinder'
import { ElternMitteilungen } from '@/components/eltern/ElternMitteilungen'

/**
 * §305 „Meine Kinder" — die Startseite des Eltern-Bereichs.
 *
 * §379 Darum herum die Mitteilungen aufs Telefon: oben die Einladung, unten
 * die Karte. Hier und nicht unter „Konto", weil diese Seite jedes Konto mit
 * Elternrechten sieht — auch die Mitarbeiterin mit Kind, bei der statt
 * „Konto" „Zur Arbeit" steht.
 */
export default function ElternSeite() {
  return <ElternMitteilungen><MeineKinder /></ElternMitteilungen>
}
