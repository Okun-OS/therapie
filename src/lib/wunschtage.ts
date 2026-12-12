/**
 * §293 Welche TAGE meint ein Dienstwunsch?
 *
 * GEMELDET: „Wunschdienste funktionieren nicht. Wenn ich Zeiträume angebe,
 * werden sie nach dem Abgeben nicht angezeigt. Und sie werden beim
 * Dienstplan nicht berücksichtigt, selbst wenn sie die einzigen Wünsche
 * sind."
 *
 * DIE URSACHE WAR EINE GABELUNG
 * Ein Wunsch für EINEN Tag ging in die Liste `WishSubmission`. Ein Wunsch
 * für einen ZEITRAUM ging in eine völlig andere Liste (`EmployeeRequest`) —
 * und von dort aus nirgendwohin:
 *
 *   • Die eigene App las nur `WishSubmission`. Der Zeitraum-Wunsch war nach
 *     dem Abgeben unsichtbar, für immer.
 *   • Die Wunschliste der Leitung und der Zwischenschritt vor dem Planen
 *     lasen nur `WishSubmission`. Auch dort kam er nie an.
 *   • Der Planer las Zeitraum-Wünsche nur mit `status: 'approved'` UND nur
 *     mit gesetzter Dienstkennung (`r.shiftId`). Die App schickte nie eine
 *     Dienstkennung. Zwei Siebe hintereinander, durch die nichts passte.
 *
 * Zwei Listen für dieselbe Sache sind der Fehler, nicht die Siebe. Ein Wunsch
 * ist jetzt EIN Eintrag mit `date` und optional `dateTo` — ein Tag ist der
 * Sonderfall eines Zeitraums, nicht eine eigene Bauart. Diese Datei rechnet
 * aus, welche Tage das sind.
 *
 * WARUM DAS HIER STEHT
 * Weil Datumsrechnung die Stelle ist, an der still etwas danebengeht, und
 * weil dieselbe Antwort an vier Stellen gebraucht wird: in der Anzeige des
 * Mitarbeiters, in der Wunschliste der Leitung, im Zwischenschritt vor dem
 * Planen und im Planer selbst. Vier eigene Fassungen wären vier Urteile über
 * denselben Wunsch, und eines davon würde abweichen.
 */

import { alsDatum, alsIso, WOCHENTAGE_KURZ, wochentagMontagNull } from './zeitraum'

/**
 * Die Obergrenze eines Wunsch-Zeitraums in Tagen.
 *
 * Nicht aus Sparsamkeit: Ein Wunsch über ein Jahr ist kein Wunsch, sondern
 * eine dauerhafte Vorliebe — und die ist in §236 bewusst entfallen, weil sie
 * die Verteilung über Monate verschiebt und genau damit die Fairness
 * aushebelt. 92 Tage sind ein Quartal: länger plant niemand im Voraus.
 */
export const HOECHSTE_WUNSCHTAGE = 92

/** Das Mindeste, was ein Wunsch an Zeitangabe trägt. */
export interface Wunschspanne {
  /** Der erste Tag — bei einem Tageswunsch der einzige. */
  date: string
  /** Der letzte Tag, oder `null`/fehlend für einen einzelnen Tag. */
  dateTo?: string | null
}

/** Trägt dieser Wunsch einen echten Zeitraum, also mehr als einen Tag? */
export function istZeitraum(w: Wunschspanne): boolean {
  const bis = (w.dateTo ?? '').slice(0, 10)
  return !!bis && bis > (w.date ?? '').slice(0, 10)
}

/**
 * Alle Tage, die ein Wunsch abdeckt — aufsteigend, ohne Doppelte.
 *
 * `grenze` schneidet auf einen Zeitraum zu (den geplanten etwa). Ohne
 * `grenze` kommt der ganze Wunsch zurück.
 *
 * Ein unlesbares oder umgekehrtes Datum ergibt eine LEERE Liste und keinen
 * Fehler: Ein Wunsch, der den Dienstplan platzen lässt, ist schlimmer als
 * einer, der nicht gilt. Dass er leer ist, sieht der Aufrufer — und genau
 * darum gibt diese Funktion eine Liste zurück und nicht einen Tag.
 */
export function wunschTage(
  w: Wunschspanne,
  grenze?: { von?: string | null; bis?: string | null },
): string[] {
  const von = alsDatum(w.date)
  if (!von) return []

  const bisRoh = istZeitraum(w) ? alsDatum(w.dateTo!) : von
  if (!bisRoh) return []

  /*
   * Die Obergrenze wird HIER gekappt und nicht beim Speichern allein: Ein
   * Eintrag, der vor dieser Fassung entstanden ist, kann länger sein, und
   * eine Schleife über zehn Jahre hält den Server auf.
   */
  const spanneTage = Math.floor((bisRoh.getTime() - von.getTime()) / 86400000) + 1
  const bis = spanneTage > HOECHSTE_WUNSCHTAGE
    ? new Date(von.getTime() + (HOECHSTE_WUNSCHTAGE - 1) * 86400000)
    : bisRoh

  const untergrenze = alsDatum(grenze?.von ?? null)
  const obergrenze = alsDatum(grenze?.bis ?? null)

  const tage: string[] = []
  for (const d = new Date(von); d <= bis; d.setUTCDate(d.getUTCDate() + 1)) {
    if (untergrenze && d < untergrenze) continue
    if (obergrenze && d > obergrenze) continue
    tage.push(alsIso(d))
  }
  return tage
}

/** Fällt mindestens ein Tag des Wunsches in diesen Zeitraum? */
export function beruehrtZeitraum(w: Wunschspanne, von: string, bis: string): boolean {
  return wunschTage(w, { von, bis }).length > 0
}

/** „01.12." — für die Zeile, in der ein Mensch den Wunsch wiedererkennt. */
function tagKurz(iso: string): string {
  const d = alsDatum(iso)
  if (!d) return iso
  return `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.`
}

/**
 * Der Wortlaut der Zeitangabe — ein Tag mit Wochentag, ein Zeitraum mit Anzahl.
 *
 * Der Wochentag steht beim Einzeltag dabei, weil er die Frage beantwortet,
 * die sich sonst jeder selbst beantworten muss: Ist das ein Wochenende?
 * Beim Zeitraum steht stattdessen die Anzahl der Tage — sie sagt, wie groß
 * die Zusage ist, die hier gerade genehmigt werden soll.
 */
export function wunschtageText(w: Wunschspanne): string {
  const d = alsDatum(w.date)
  if (!d) return w.date ?? '—'
  if (!istZeitraum(w)) {
    return `${WOCHENTAGE_KURZ[wochentagMontagNull(d)]}, ${tagKurz(w.date)}`
  }
  const anzahl = wunschTage(w).length
  return `${tagKurz(w.date)} – ${tagKurz(w.dateTo!)} (${anzahl} Tage)`
}

/**
 * Prüft eine neue Zeitangabe, bevor sie gespeichert wird.
 *
 * Gibt den Grund im Klartext zurück oder `null`, wenn sie in Ordnung ist.
 * Der Klartext ist der Zweck: „ungültig" lässt den Mitarbeiter raten.
 */
export function wunschspanneFehler(date: string, dateTo?: string | null): string | null {
  const von = alsDatum(date)
  if (!von) return 'Der erste Tag ist kein gültiges Datum.'
  const bis = (dateTo ?? '').slice(0, 10)
  if (!bis) return null
  const bisDatum = alsDatum(bis)
  if (!bisDatum) return 'Der letzte Tag ist kein gültiges Datum.'
  if (bisDatum < von) return 'Der letzte Tag liegt vor dem ersten.'
  const tage = Math.floor((bisDatum.getTime() - von.getTime()) / 86400000) + 1
  if (tage > HOECHSTE_WUNSCHTAGE) {
    return `Ein Wunsch umfasst höchstens ${HOECHSTE_WUNSCHTAGE} Tage.`
      + ' Für längere Zeiträume bitte mehrere Wünsche eintragen.'
  }
  return null
}
