import { prisma } from '@/lib/prisma'
import { notifyEmployee } from '@/lib/notify'
import { wunschSchicht, istWunschFrei } from '@/lib/wunsch-zuordnung'
import { wunschTage } from '@/lib/wunschtage'

// §73: after a schedule is saved, resolve every wish for the saved week:
// - mark each wish 'fulfilled' / 'not_fulfilled' based on the saved plan
// - detect "Doppelungen" (≥2 employees wished the same shift on the same day,
//   not all got it): losers get conflictInfo + an in-app/push notification
//   naming the colleague who won (first come, first served), so they can
//   contact them or request a shift swap. Winners get no message.
// conflictInfo acts as dedup marker so re-saving the week does not re-notify.
export async function processWishConflicts(
  locationId: string,
  weekDates: string[],
  assignments: Record<string, Record<string, { shiftId?: string } | null | undefined>>,
): Promise<void> {
  const vonTag = weekDates.reduce((a, b) => (a < b ? a : b))
  const bisTag = weekDates.reduce((a, b) => (a > b ? a : b))

  const [wishes, shifts, employees] = await Promise.all([
    /*
     * §293 Hier stand `date: { in: weekDates }, status: { notIn: ['rejected'] }`.
     *
     * Zwei Fehler: Ein Wunsch über einen Zeitraum wurde nur gefunden, wenn
     * sein ERSTER Tag in der gespeicherten Woche lag. Und `status` trägt nie
     * den Wert „rejected" (`WishStatus` kennt ihn nicht) — das Sieb war also
     * wirkungslos, und abgelehnte Wünsche wurden mitbewertet.
     */
    prisma.wishSubmission.findMany({
      where: {
        locationId,
        entscheidung: { not: 'abgelehnt' },
        date: { lte: bisTag },
        OR: [
          { dateTo: null, date: { gte: vonTag } },
          { dateTo: { gte: vonTag } },
        ],
      },
    }),
    prisma.shift.findMany({ where: { locationId } }),
    prisma.employee.findMany({ where: { locationId }, select: { id: true, name: true } }),
  ])
  if (wishes.length === 0) return

  const nameById = new Map(employees.map(e => [e.id, e.name]))
  /*
   * §293 Den gewünschten Dienst finden — mit DERSELBEN Funktion wie der
   * Planer und die Oberfläche.
   *
   * HIER STAND: `shifts.find(s => s.id === pref || s.name.toLowerCase() ===
   * pref.toLowerCase())`. Das ist genau der Fehler, den §281 im Planer
   * behoben hat, nur an einer zweiten Stelle stehen geblieben: Die App
   * reicht eine ART ein („early"), und die ist nie eine Kennung und nie ein
   * Name. `target` blieb also immer leer, `fulfilled` damit immer falsch —
   * und JEDER Schichtwunsch wurde nach dem Speichern als „nicht erfüllt"
   * markiert, auch der, den der Plan erfüllt hat.
   *
   * Das erklärt die zweite Hälfte der Meldung: Die Leitung sah im Plan einen
   * Haken, der Mitarbeiter in seiner App ein rotes Kreuz. Beide hatten
   * recht — sie rechneten verschieden.
   */
  const resolveShift = (pref: string) => wunschSchicht(pref, shifts)

  // 1) Mark fulfilled / not_fulfilled for every wish of the saved week
  for (const w of wishes) {
    /*
     * §293 Ein Wunsch über einen Zeitraum ist erfüllt, wenn er an JEDEM
     * seiner Tage in der gespeicherten Woche erfüllt ist.
     *
     * Nicht „an mindestens einem": Wer fünf Frühdienste wünscht und einen
     * bekommt, hat seinen Wunsch nicht erfüllt bekommen. Die mildere Lesart
     * wäre bequemer und würde das Gegenteil von dem anzeigen, was der
     * Mitarbeiter erlebt.
     */
    const tage = wunschTage(w, { von: vonTag, bis: bisTag })
      .filter(t => weekDates.includes(t))
    if (tage.length === 0) continue

    const target = istWunschFrei(w.preferredShiftType)
      ? null
      : resolveShift(w.preferredShiftType)

    const fulfilled = tage.every(tag => {
      const assigned = assignments[w.employeeId]?.[tag]?.shiftId
      if (istWunschFrei(w.preferredShiftType)) return !assigned
      return !!target && assigned === target.id
    })

    const newStatus = fulfilled ? 'fulfilled' : 'not_fulfilled'
    if (w.status !== newStatus) {
      await prisma.wishSubmission.update({ where: { id: w.id }, data: { status: newStatus } }).catch(() => {})
    }
  }

  /*
   * 2) Doppelungen: derselbe Tag, derselbe Zieldienst, nur Schichtwünsche.
   *
   * §293 Gruppiert wird über ALLE Tage des Wunsches. Vorher stand hier
   * `w.date` — bei einem Zeitraum also nur dessen erster Tag, und zwei
   * Zeiträume, die sich in der Mitte überschneiden, galten als
   * konfliktfrei.
   */
  const groups = new Map<string, typeof wishes>()
  for (const w of wishes) {
    if (istWunschFrei(w.preferredShiftType)) continue
    const shift = resolveShift(w.preferredShiftType)
    if (!shift) continue
    for (const tag of wunschTage(w, { von: vonTag, bis: bisTag })) {
      if (!weekDates.includes(tag)) continue
      const key = `${tag}|${shift.id}`
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key)!.push(w)
    }
  }

  for (const [key, group] of Array.from(groups.entries())) {
    if (group.length < 2) continue
    const [date, shiftId] = key.split('|')
    const shiftName = shifts.find(s => s.id === shiftId)?.name ?? shiftId

    const fulfilled = group.filter(w => assignments[w.employeeId]?.[date]?.shiftId === shiftId)
    const losers = group.filter(w => assignments[w.employeeId]?.[date]?.shiftId !== shiftId)
    if (fulfilled.length === 0 || losers.length === 0) continue

    // Winner named in the message: earliest fulfilled submission
    const winner = [...fulfilled].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))[0]
    const winnerName = nameById.get(winner.employeeId) ?? winner.employeeName

    for (const loser of losers) {
      const existing = loser.conflictInfo as { winnerId?: string; date?: string } | null
      const alreadyNotified = existing?.winnerId === winner.employeeId && existing?.date === date
      await prisma.wishSubmission.update({
        where: { id: loser.id },
        data: {
          conflictInfo: {
            conflictedWith: [winnerName],
            reason: `${shiftName} am ${date}: ${winnerName} hatte den gleichen Wunsch früher eingereicht.`,
            winnerId: winner.employeeId,
            date,
            shiftId,
            shiftName,
            notifiedAt: new Date().toISOString(),
          },
        },
      }).catch(() => {})

      if (!alreadyNotified) {
        await notifyEmployee(loser.employeeId, {
          type: 'wish_conflict',
          title: 'Dienstwunsch nicht berücksichtigt',
          body: `Dein Wunsch (${shiftName} am ${date}) konnte wegen Doppelung nicht berücksichtigt werden — ${winnerName} hatte ihn früher eingereicht. Du kannst ${winnerName} kontaktieren oder einen Schichttausch anfragen.`,
          requestId: loser.id,
          url: '/employee/schedule?tab=wishes',
        }).catch(() => {})
      }
    }
  }
}
