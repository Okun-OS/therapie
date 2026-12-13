'use client'

import { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import { GruppenImAlltag } from '@/components/schedule/GruppenImAlltag'
import Link from 'next/link'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { FairnessReport } from '@/components/schedule/FairnessReport'
import { SchedulePlanningChat } from '@/components/schedule/SchedulePlanningChat'
import { ScheduleEditChat } from '@/components/schedule/ScheduleEditChat'
import { PlanungslaufPanel } from '@/components/schedule/PlanungslaufPanel'
import type { PlanContext } from '@/components/schedule/PlanungslaufPanel'
import { useAuth } from '@/lib/auth-context'
import { useToast } from '@/lib/toast-context'
import { calculateFairnessData, resolveWishConflict } from '@/lib/fairness'
import { getWeekDays, getWeeksInRange, toDateString, formatDateShort, getDayName, sanitizeAiText } from '@/lib/utils'
import { getPublicHolidayName } from '@/lib/holidays'
import { ausfallStundenAmTag } from '@/lib/ausfallstunden'
import { fehltagAm, fehltagKurz } from '@/lib/fehltag'
import { displayColors, SHIFT_PALETTE } from '@/lib/shift-colors'
import { AusfallDialog, type AusfallDaten } from '@/components/schedule/AusfallDialog'
import { MassnahmenPanel } from '@/components/schedule/MassnahmenPanel'
import type { Employee, Location, ScheduleEntry, Shift, VacationRequest, Absence, WishSubmission, WishEntscheidung, PlanningUnit, TaskBlock } from '@/lib/types'
import { wunschText, wunschSchicht, istWunschFrei } from '@/lib/wunsch-zuordnung'
import { wunschTage, wunschtageText, beruehrtZeitraum } from '@/lib/wunschtage'
import type { ScheduleEditChange } from '@/lib/schedule-edit-draft'
import type { PlanBewertung, PaketVorschlag } from '@/lib/company-model-types'
import {
  ChevronLeft, ChevronRight, Sparkles, Download, Save, Send, Sun, Moon, MoonStar, Briefcase,
  CheckCircle, Loader, AlertTriangle, Info, Scale, CalendarOff, X, CalendarRange, MessageCircle, LayoutGrid, Users, Plus, Trash2,
} from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'
import { dienstStunden } from '@/lib/dienstzeit'
import { dienstSymbol, STANDARD_SYMBOL } from '@/lib/dienstsymbole'

/*
 * §227/§287 Wie eine Abwesenheit in der Zelle heißt, steht jetzt in
 * `fehltag.ts` — zusammen mit der Entscheidung, wann überhaupt eine
 * dasteht. Hier war die Liste nur für die Leitung da; der Mitarbeiter sah
 * in seinem eigenen Plan eine andere.
 */

type PeriodMode = 'week' | 'twoWeeks' | 'month' | 'custom'

const PERIOD_OPTIONS: { key: PeriodMode; label: string }[] = [
  { key: 'week', label: 'Diese Woche' },
  { key: 'twoWeeks', label: 'Zwei Wochen' },
  { key: 'month', label: 'Ganzer Monat' },
  { key: 'custom', label: 'Individuell' },
]

const MONTH_NAMES = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember']
const DOW_TO_KUERZEL: Record<number, string> = { 0: 'So', 1: 'Mo', 2: 'Di', 3: 'Mi', 4: 'Do', 5: 'Fr', 6: 'Sa' }

interface ScheduleAssignment {
  shiftId: string
  startTime?: string
  endTime?: string
  gruppe?: string
  funktion?: string
  isSubstitution?: boolean
  substitutionFor?: string
  taskBlocks?: TaskBlock[]
  // §71: 'Springer' when the solver placed the employee outside their home group
  role?: string
}

interface PlanningRules {
  maxWeeklyHours: number
  restHours: number
  maxConsecutiveDays: number
  fridayLateMax: number
  mondayEarlyMax: number
  fridayEarlyMax: number
  weekendMax: number
  considerWishes: boolean
  balanceHoursAccount: boolean
  breakThresholdMinutes: number
  breakDeductionMinutes: number
}

const DEFAULT_RULES: PlanningRules = {
  maxWeeklyHours: 40,
  restHours: 11,
  maxConsecutiveDays: 5,
  fridayLateMax: 2,
  mondayEarlyMax: 3,
  fridayEarlyMax: 3,
  weekendMax: 2,
  considerWishes: true,
  balanceHoursAccount: true,
  breakThresholdMinutes: 360,
  breakDeductionMinutes: 30,
}

// §266 Die Zuordnung steht jetzt in `dienstsymbole.ts` — hier stand eine von
// vier Abschriften, und drei davon kannten `night` nicht.
const DEFAULT_SHIFT_ICON = STANDARD_SYMBOL

// §266 Dieselbe Rechnung wie überall sonst. Hier stimmte sie schon; falsch
// war sie in den beiden Ansichten des Mitarbeiters.
function calcShiftHours(startTime: string, endTime: string, breakThresholdMinutes = 360, breakDeductionMinutes = 30): number {
  return dienstStunden(startTime, endTime, {
    thresholdMinutes: breakThresholdMinutes,
    deductionMinutes: breakDeductionMinutes,
  })
}
const SOLVER_STEPS = [
  'Lade Mitarbeiter & Schichten...',
  'Baue Regelmodell auf...',
  'Starte CP-SAT Solver...',
  'Optimiere Zuweisung...',
  'Prüfe Constraints & Verletzungen...',
  'Finalisiere Dienstplan...',
]

type Tab = 'plan' | 'fairness' | 'wishes' | 'diagnose'

export default function AdminSchedule() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [EMPLOYEES, setEMPLOYEES] = useState<Employee[]>([])
  const [LOCATIONS, setLOCATIONS] = useState<Location[]>([])
  const locationId = user?.locationId
  const location = LOCATIONS.find(l => l.id === locationId)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [tab, setTab] = useState<Tab>('plan')
  const [aiRunning, setAiRunning] = useState(false)
  const [aiStep, setAiStep] = useState(0)
  const [aiDone, setAiDone] = useState(false)
  const [useFairnessOpt, setUseFairnessAI] = useState(true)
  const [generatedSchedule, setGeneratedSchedule] = useState<Record<string, Record<string, ScheduleAssignment>> | null>(null)
  const [aiReasoning, setAiReasoning] = useState<string | null>(null)
  const [solverDecisions, setAiDecisions] = useState<{ type: string; message: string }[]>([])
  const [aiAssignmentReasons, setAiAssignmentReasons] = useState<Record<string, string>>({})
  const [planSessionId, setPlanSessionId] = useState<string | null>(null)
  const [planBewertung, setPlanBewertung] = useState<PlanBewertung | null>(null)
  // §169 Die Maßnahmen, die der Rechendienst vorschlägt, wenn eine Gruppe
  // nicht besetzbar ist. Sie werden hier entschieden, nicht nur angezeigt.
  const [planVorschlag, setPlanVorschlag] = useState<PaketVorschlag | null>(null)
  const [planAlternativen, setPlanAlternativen] = useState<{ variante: string; week: Record<string, Record<string, ScheduleAssignment>>; bewertung: PlanBewertung }[] | null>(null)
  const [selectedVariante, setSelectedVariante] = useState<string>('ausgewogen')
  const [explainEntry, setExplainEntry] = useState<{ employeeId: string; employeeName: string; shiftName: string; dateStr: string; reason: string | null; gruppe?: string; funktion?: string; isSubstitution?: boolean; substitutionFor?: string; taskBlocks?: TaskBlock[] } | null>(null)
  const [aiWarnings, setAiWarnings] = useState<string[]>([])
  const [fallback, setFallback] = useState<{ date: string; shiftId: string; message: string } | null>(null)
  // §88 Diagnose des Rechendienstes
  const [solverStatus, setSolverStatus] = useState<{ ok: boolean; ziel?: string; hinweis?: string; alternativen?: { url: string; ok: boolean; info: string }[] } | null>(null)
  const [checkingSolver, setCheckingSolver] = useState(false)
  const [fallbackLoading, setFallbackLoading] = useState(false)
  const [fallbackHandled, setFallbackHandled] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [aiErrorCode, setAiErrorCode] = useState<string | null>(null)
  const [surchargeEstimate, setSurchargeEstimate] = useState<{
    employeeId: string
    employeeName: string
    totalMinutes: number
    totalEuros: number
    ruleNames: string[]
  }[] | null>(null)
  const [manualPickerCell, setManualPickerCell] = useState<{ empId: string; dateStr: string } | null>(null)
  // §101 Dienstausfall statt KI-Chat
  const [ausfall, setAusfall] = useState<AusfallDaten | null>(null)
  const [customTimeShiftId, setCustomTimeShiftId] = useState('')
  const [customStartTime, setCustomStartTime] = useState('')
  const [customEndTime, setCustomEndTime] = useState('')
  const [gruppenOpen, setGruppenOpen] = useState(false)
  const [diensteGeladen, setDiensteGeladen] = useState(false)
  const [saved, setSaved] = useState(false)
  const [isDraft, setIsDraft] = useState(false)
  const [facilityDescription, setFacilityDescription] = useState('')
  const [periodNotes, setPeriodNotes] = useState<{ id: string; note: string }[]>([])
  const [quickEventInput, setQuickEventInput] = useState('')
  const [quickEventSaving, setQuickEventSaving] = useState(false)
  const [planningChatOpen, setPlanningChatOpen] = useState(false)
  const [editChatOpen, setEditChatOpen] = useState(false)
  const [showPlanPanel, setShowPlanPanel] = useState(false)
  const [lastUsedKontext, setLastUsedKontext] = useState('')
  const [lastOvertimeDecisions, setLastOvertimeDecisions] = useState<Record<string, 'reduce' | 'normal' | 'compensate'> | null>(null)
  const [planningRules, setPlanningRules] = useState<PlanningRules>(DEFAULT_RULES)
  const [periodMode, setPeriodMode] = useState<PeriodMode>('week')
  const [customRange, setCustomRange] = useState<{ start: string; end: string }>({ start: '', end: '' })
  const [SCHEDULE_ENTRIES, setSCHEDULE_ENTRIES] = useState<ScheduleEntry[]>([])
  const [SHIFTS, setSHIFTS] = useState<Shift[]>([])
  const [VACATION_REQUESTS, setVACATION_REQUESTS] = useState<VacationRequest[]>([])
  const [ABSENCES, setABSENCES] = useState<Absence[]>([])
  /**
   * §227 Stundenzahl und Tagesmuster je Mensch — für die Gutschrift an einem
   * Ausfalltag. Eine Abfrage für den ganzen Standort, nicht eine je Zeile.
   */
  const [planProfile, setPlanProfile] = useState<
    Record<string, { planungsStundenSoll: number | null; tagesmuster: unknown }>>({})
  const [allHistoricalEntries, setAllHistoricalEntries] = useState<ScheduleEntry[]>([])
  const [wishSubmissions, setWishSubmissions] = useState<WishSubmission[]>([])
  // §281 Der Zwischenschritt vor dem Planen: offene Dienstwünsche entscheiden.
  const [wunschFrage, setWunschFrage] = useState<PlanContext | null>(null)
  const [wunschWahl, setWunschWahl] = useState<Record<string, boolean>>({})
  const [wunschSpeichert, setWunschSpeichert] = useState(false)
  const [planningUnits, setPlanningUnits] = useState<PlanningUnit[]>([])
  const [scheduleView, setScheduleView] = useState<'mitarbeiter' | 'einheiten'>('mitarbeiter')
  const [locationArbeitstage, setLocationArbeitstage] = useState<string[]>(['Mo', 'Di', 'Mi', 'Do', 'Fr'])
  const [monthPickerOpen, setMonthPickerOpen] = useState(false)
  const [pickerYear, setPickerYear] = useState(() => new Date().getFullYear())

  useEffect(() => {
    fetch('/api/employees').then(r => r.json()).then(d => setEMPLOYEES(d.employees))
    fetch('/api/locations').then(r => r.json()).then(d => setLOCATIONS(d.locations))
  }, [])

  const loadScheduleEntries = () => {
    fetch(`/api/schedule-entries?locationId=${locationId}`).then(r => r.json()).then(d => setSCHEDULE_ENTRIES(d.entries ?? []))
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!locationId) return
    loadScheduleEntries()
    fetch(`/api/shifts?locationId=${locationId}`).then(r => r.json()).then(d => setSHIFTS(d.shifts ?? []))
      .finally(() => setDiensteGeladen(true))
    fetch(`/api/vacation-requests?locationId=${locationId}`).then(r => r.json()).then(d => setVACATION_REQUESTS(d.requests ?? []))
    fetch(`/api/absences?locationId=${locationId}`).then(r => r.json()).then(d => setABSENCES(d.absences ?? []))
    fetch(`/api/employee-planning-profile?locationId=${locationId}`).then(r => r.json())
      .then(d => setPlanProfile(Object.fromEntries(
        (d.profile_liste ?? []).map((p: { employeeId: string; planungsStundenSoll: number | null; tagesmuster: unknown }) =>
          [p.employeeId, { planungsStundenSoll: p.planungsStundenSoll, tagesmuster: p.tagesmuster }]),
      )))
      .catch(() => undefined)
    /*
     * §293 Hier stand `d.submissions`. Die Schnittstelle liefert `{ wishes }`.
     *
     * EINE ZEILE, und sie hat die ganze Wunschverwaltung der Leitung
     * stillgelegt: `wishSubmissions` war immer leer. Also war der Reiter
     * „Wünsche" immer leer, die Zahl daneben immer 0 — und der
     * Zwischenschritt vor dem Planen aus §281, der ausdrücklich dafür
     * gebaut wurde, dass kein Wunsch übergangen wird, erschien NIE.
     *
     * Dass ein falscher Feldname nichts tut außer einem leeren Array ist das
     * Tückische daran: Es sieht genauso aus wie „es gibt keine Wünsche".
     */
    fetch(`/api/wish-submissions?locationId=${locationId}`).then(r => r.json()).then(d => setWishSubmissions(d.wishes ?? []))
    fetch(`/api/planning-units?locationId=${locationId}`).then(r => r.json()).then(d => setPlanningUnits(d.units ?? []))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationId])

  // getAllEntriesForFairness(locationId) im mock-data kombinierte historische
  // Seed-Einträge mit den aktuellen SCHEDULE_ENTRIES für den Standort. Die
  // API liefert dieselbe Kombination bereits serverseitig (Postgres enthält
  // die historischen Einträge), daher reicht ein einzelner Fetch.
  useEffect(() => {
    if (!locationId) return
    fetch(`/api/schedule-entries?locationId=${locationId}`).then(r => r.json()).then(d => setAllHistoricalEntries(d.entries ?? []))
  }, [locationId])

  useEffect(() => {
    const saved = localStorage.getItem('facilityDescription')
    if (saved) setFacilityDescription(saved)
  }, [])

  useEffect(() => {
    if (!locationId) return
    fetch(`/api/planning-rules?locationId=${locationId}`).then(r => r.json()).then(d => {
      if (!d.rules) return
      const parsed = { ...DEFAULT_RULES, ...d.rules }
      setPlanningRules(parsed)
    })
  }, [locationId])

  useEffect(() => {
    if (!locationId) return
    fetch('/api/location-model').then(r => r.json()).then(d => {
      const arb = d.model?.schichtmodell?.arbeitstage
      if (Array.isArray(arb) && arb.length > 0) setLocationArbeitstage(arb)
    }).catch(() => {})
  }, [locationId])

  const periodWeeks = useMemo<Date[][]>(() => {
    if (periodMode === 'custom') {
      if (!customRange.start || !customRange.end) return [getWeekDays(currentDate)]
      const start = new Date(customRange.start + 'T00:00:00')
      const end = new Date(customRange.end + 'T00:00:00')
      return getWeeksInRange(start, end)
    }
    if (periodMode === 'month') {
      const first = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
      const last = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0)
      return getWeeksInRange(first, last)
    }
    const weeksCount = periodMode === 'twoWeeks' ? 2 : 1
    const baseWeek = getWeekDays(currentDate)
    return Array.from({ length: weeksCount }, (_, w) =>
      baseWeek.map(d => { const nd = new Date(d); nd.setDate(d.getDate() + w * 7); return nd })
    )
  }, [periodMode, currentDate, customRange])

  const weekDays = periodWeeks[0]
  const weekStart = toDateString(periodWeeks[0][0])
  const weekEnd = toDateString(periodWeeks[periodWeeks.length - 1][6])

  // Fix 1a/1b: work-day awareness from location model
  const locationWorkDaySet = useMemo(() => new Set(locationArbeitstage), [locationArbeitstage])
  const isLocationWorkDay = useCallback((date: Date) => locationWorkDaySet.has(DOW_TO_KUERZEL[date.getDay()]), [locationWorkDaySet])

  // For month mode: plan only the exact calendar month, not the full surrounding Mon-Sun weeks
  const monthStart = periodMode === 'month'
    ? toDateString(new Date(currentDate.getFullYear(), currentDate.getMonth(), 1))
    : weekStart
  const monthEnd = periodMode === 'month'
    ? toDateString(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0))
    : weekEnd

  // Solver receives exact month boundaries; other modes use Mon-Sun week boundaries
  const solverFrom = monthStart
  const solverTo = monthEnd

  // Display filter range (existingEntries, editChat period)
  const periodStart = monthStart
  const periodEnd = monthEnd

  // Dates actually available for display/export (location work days within period)
  const periodWeekdayDates = useMemo(
    () => periodWeeks.flatMap(week => week.filter(d => isLocationWorkDay(d) && toDateString(d) >= periodStart && toDateString(d) <= periodEnd).map(toDateString)),
    [periodWeeks, isLocationWorkDay, periodStart, periodEnd]
  )

  const shiftPeriod = (direction: 1 | -1) => {
    const d = new Date(currentDate)
    if (periodMode === 'month') {
      d.setMonth(d.getMonth() + direction)
    } else if (periodMode === 'twoWeeks') {
      d.setDate(d.getDate() + direction * 14)
    } else if (periodMode === 'custom' && customRange.start && customRange.end) {
      const start = new Date(customRange.start + 'T00:00:00')
      const end = new Date(customRange.end + 'T00:00:00')
      const rangeDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1)
      const newStart = new Date(start); newStart.setDate(newStart.getDate() + direction * rangeDays)
      const newEnd = new Date(end); newEnd.setDate(newEnd.getDate() + direction * rangeDays)
      setCustomRange({ start: toDateString(newStart), end: toDateString(newEnd) })
      d.setDate(d.getDate() + direction * rangeDays)
    } else {
      d.setDate(d.getDate() + direction * 7)
    }
    setCurrentDate(d)
    setGeneratedSchedule(null); setAiDone(false); setAiReasoning(null); setAiDecisions([]); setAiWarnings([]); setFallback(null); setFallbackHandled(false); setSaved(false)
  }

  useEffect(() => {
    if (!locationId) return
    Promise.all(
      periodWeeks.map(week =>
        fetch(`/api/scheduling-period-notes?locationId=${locationId}&weekStart=${toDateString(week[0])}`)
          .then(r => r.json())
          .then(json => (json.notes ?? []) as { id: string; note: string }[])
          .catch(() => [])
      )
    ).then(results => setPeriodNotes(results.flat()))
  }, [locationId, periodWeeks])

  /*
   * §202 Dauerhafte Regeln aus den Chats gehen als Wunsch an OKUN.
   *
   * Vorher wurden sie ins alte Standortmodell geschrieben
   * (`location-model/add-rule`) — dessen Regeltexte liest der Rechendienst
   * aber nicht (§75: nur zur Anzeige). Die Leitung bekam „dauerhaft
   * gespeichert" zu lesen, und am nächsten Plan änderte sich nichts. Was
   * dauerhaft gilt, steht im Regelpaket, und das baut OKUN; also muss der
   * Wunsch dort ankommen — als Fund mit Art „Wunsch", den OKUN freigibt.
   */
  async function regelwunschAnOkun(permanentRules: string[]) {
    await fetch('/api/bug-reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        art: 'wunsch',
        bereich: 'dienstplan',
        title: `Dauerhafte Regel für ${location?.name ?? 'den Standort'}`,
        description: 'Aus dem Dienstplan-Chat, für das Regelpaket:\n\n'
          + permanentRules.map(r => `• ${r}`).join('\n'),
      }),
    }).catch(() => {})
  }

  async function savePlanningChatNotes(notes: string[], permanentRules: string[]) {
    for (const note of notes) {
      const res = await fetch('/api/scheduling-period-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationId, weekStart, note }),
      })
      const json = await res.json()
      if (json.note) setPeriodNotes(prev => [...prev, json.note])
    }
    if (permanentRules.length > 0) await regelwunschAnOkun(permanentRules)
    showToast(permanentRules.length > 0
      ? 'Übernommen · die dauerhafte Regel ging als Wunsch an OKUN, fürs Regelpaket'
      : notes.length > 0 ? 'Besonderheiten übernommen' : 'Danke, notiert')
  }

  async function handleApplyScheduleEdits(changes: ScheduleEditChange[], permanentRules: string[]) {
    if (changes.length > 0) {
      // Fix 2: If there's an unsaved generated plan, persist it first so chat
      // changes don't wipe the whole plan when generatedSchedule is cleared.
      if (generatedSchedule && !saved) {
        await handleSaveSchedule()
      }
      await fetch('/api/schedule-entries/apply-edits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationId, changes }),
      })
      const refreshed = await fetch(`/api/schedule-entries?locationId=${locationId}`).then(r => r.json())
      setSCHEDULE_ENTRIES(refreshed.entries ?? [])
      setGeneratedSchedule(null)
    }
    if (permanentRules.length > 0) await regelwunschAnOkun(permanentRules)
    showToast(permanentRules.length > 0
      ? 'Übernommen · die dauerhafte Regel ging als Wunsch an OKUN, fürs Regelpaket'
      : changes.length > 0 ? 'Dienstplan-Änderungen übernommen' : 'Danke, notiert')
  }

  async function handleReplanAfterChat(permanentRules: string[]) {
    // 1. Dauerhafte Regeln gehen als Wunsch an OKUN (§202)
    if (permanentRules.length > 0) await regelwunschAnOkun(permanentRules)
    // 2. Close the chat modal and trigger a full AI replan for the current period
    setEditChatOpen(false)
    await runAI()
  }

  async function addQuickEvent() {
    const text = quickEventInput.trim()
    if (!text || !locationId || !weekStart || quickEventSaving) return
    setQuickEventSaving(true)
    const note = text.startsWith('Ereignis:') || text.startsWith('Aufgabe:') || text.startsWith('Hinweis:')
      ? text
      : `Ereignis: ${text}`
    const res = await fetch('/api/scheduling-period-notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locationId, weekStart, note }),
    })
    const json = await res.json()
    if (json.note) {
      setPeriodNotes(prev => [...prev, json.note])
      setQuickEventInput('')
    }
    setQuickEventSaving(false)
  }

  async function removePeriodNote(id: string) {
    setPeriodNotes(prev => prev.filter(n => n.id !== id))
    await fetch(`/api/scheduling-period-notes?id=${id}`, { method: 'DELETE' })
  }

  const employees = EMPLOYEES.filter(e => e.locationId === locationId && e.role === 'employee')
  const locationShifts = SHIFTS.filter(s => s.locationId === locationId)

  /*
   * §202 Hat der Standort ein Regelpaket, aber noch keine Dienstzeiten, holt
   * die Seite die Einrichtung des Pakets nach — einmal, beim Öffnen. Vorher
   * stand hier „Noch keine Dienstzeiten … Zu den Dienstzeiten" und schickte
   * die Leitung in eine Einrichtung, die sie nicht mehr selbst macht.
   */
  const einrichtungVersucht = useRef(false)
  useEffect(() => {
    if (!locationId || !location?.rulePackId || !diensteGeladen) return
    if (locationShifts.length > 0 || einrichtungVersucht.current) return
    einrichtungVersucht.current = true
    fetch('/api/planning/einrichtung', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locationId }),
    })
      .then(r => r.json())
      .then(d => {
        if (!d.dienstzeiten) return
        fetch(`/api/shifts?locationId=${locationId}`).then(r => r.json()).then(x => setSHIFTS(x.shifts ?? []))
        fetch(`/api/planning-units?locationId=${locationId}`).then(r => r.json()).then(x => setPlanningUnits(x.units ?? []))
      })
      .catch(() => {})
  }, [locationId, location?.rulePackId, diensteGeladen, locationShifts.length])

  const fairnessData = useMemo(
    () => calculateFairnessData(employees, allHistoricalEntries, locationShifts, {
      fridayLateMax: planningRules.fridayLateMax,
      mondayEarlyMax: planningRules.mondayEarlyMax,
      fridayEarlyMax: planningRules.fridayEarlyMax,
      weekendMax: planningRules.weekendMax,
    }),
    [employees, allHistoricalEntries, locationShifts, planningRules.fridayLateMax, planningRules.mondayEarlyMax, planningRules.fridayEarlyMax, planningRules.weekendMax]
  )

  // Resolve wish conflicts for display
  const wishConflicts = useMemo(() => {
    const conflictMap = new Map<string, typeof wishSubmissions>()
    wishSubmissions.forEach(w => {
      const key = `${w.date}::${w.preferredShiftType}`
      if (!conflictMap.has(key)) conflictMap.set(key, [])
      conflictMap.get(key)!.push(w)
    })
    return Array.from(conflictMap.entries())
      .filter(([, ws]) => ws.length > 1)
      .map(([key, ws]) => {
        const resolution = resolveWishConflict(ws, fairnessData)
        return { key, wishes: ws, resolution }
      })
  }, [wishSubmissions, fairnessData])

  const existingEntries = SCHEDULE_ENTRIES.filter(e =>
    e.locationId === locationId && e.date >= periodStart && e.date <= periodEnd
  )
  const editChatEmployees = useMemo(() => employees.map(e => ({ id: e.id, name: e.name, gruppe: e.gruppe, bereich: e.bereich })), [employees])
  const editChatShifts = useMemo(
    () => locationShifts.map(s => ({ id: s.id, name: s.name, type: s.type, startTime: s.startTime, endTime: s.endTime })),
    [locationShifts]
  )
  const editChatEntries = useMemo(() => {
    if (generatedSchedule) {
      const result: { employeeId: string; employeeName: string; date: string; shiftId: string; shiftName: string }[] = []
      for (const [empId, byDate] of Object.entries(generatedSchedule)) {
        const emp = EMPLOYEES.find(e => e.id === empId)
        for (const [date, assignment] of Object.entries(byDate)) {
          const shift = locationShifts.find(s => s.id === assignment.shiftId)
          if (shift) result.push({ employeeId: empId, employeeName: emp?.name ?? '', date, shiftId: assignment.shiftId, shiftName: shift.name })
        }
      }
      return result
    }
    return existingEntries.map(e => {
      const emp = EMPLOYEES.find(emp => emp.id === e.employeeId)
      const shift = locationShifts.find(s => s.id === e.shiftId)
      return { employeeId: e.employeeId, employeeName: emp?.name ?? '', date: e.date, shiftId: e.shiftId, shiftName: shift?.name ?? '' }
    })
  }, [existingEntries, EMPLOYEES, locationShifts, generatedSchedule])
  const approvedVacations = VACATION_REQUESTS
    .filter(v => v.locationId === locationId && v.status === 'approved' && v.startDate <= periodEnd && v.endDate >= periodStart)
    .map(v => ({ employeeId: v.employeeId, employeeName: v.employeeName, startDate: v.startDate, endDate: v.endDate }))

  const reportedAbsences = ABSENCES
    .filter(a => a.locationId === locationId && a.verificationStatus !== 'abgelehnt' && a.startDate <= periodEnd && a.endDate >= periodStart)
    .map(a => ({ employeeId: a.employeeId, employeeName: a.employeeName, startDate: a.startDate, endDate: a.endDate, type: a.type }))

  /**
   * §227 Was an diesem Tag anstelle eines Dienstes steht — und mit wie vielen
   * Stunden.
   *
   * DIE MELDUNG
   * „Dann habe ich mal Juliane krank gemeldet. Da steht auch nicht krank, und
   * dadurch hat sie halt nur 16 von 35 Stunden. Bei ihr steht dann drin frei
   * und nicht krank."
   *
   * Beide Hälften stimmten. Die Fehlzeiten waren geladen (`ABSENCES`), und die
   * eine Zeile, die sie in eine Liste umrechnete, wurde nirgends benutzt — die
   * Zelle fragte nur nach einem Dienst und zeichnete sonst den Knopf zum
   * Zuweisen. Eine krankgemeldete Person sah damit aus wie eine, für die noch
   * niemand geplant hat.
   *
   * Die Stunden kommen aus `ausfallstunden.ts`, derselben Stelle, aus der auch
   * die Lohnabrechnung sie nimmt. Zwei Rechnungen für dieselbe Gutschrift
   * würden irgendwann auseinanderlaufen, und dann stimmt entweder der Plan
   * oder der Lohnzettel.
   */
  const ausfallAmTag = useCallback((empId: string, dateStr: string): {
    art: 'krank' | 'urlaub' | 'abwesend'; text: string; stunden: number
  } | null => {
    const emp = EMPLOYEES.find(e => e.id === empId)
    if (!emp) return null

    const profil = planProfile[empId]
    const person = {
      weeklyHours: emp.weeklyHours,
      planungsStundenSoll: profil?.planungsStundenSoll ?? null,
      tagesmuster: profil?.tagesmuster,
      workDaysPerWeek: emp.workDaysPerWeek,
      fixedOffDays: emp.fixedOffDays,
    }
    const stunden = () => ausfallStundenAmTag(person, dateStr, {
      betriebsTage: locationArbeitstage,
      // Ein Feiertag ist ohnehin bezahlt. Würde er zusätzlich als
      // Krankheitsstunde zählen, stünde die Woche über dem Soll.
      feiertag: !!getPublicHolidayName(dateStr),
    })

    /*
     * §287 Die Entscheidung „ist das ein Fehltag" steht jetzt in
     * `fehltag.ts`. Hier stand eine eigene Fassung — und im eigenen
     * Dienstplan des Mitarbeiters noch eine dritte, die den Urlaub nicht
     * kannte und die Krankmeldung nur an Tagen OHNE Dienst zeigte. Das war
     * der gemeldete Fehler, und es ist nach §266 und §284 das dritte Mal,
     * dass zwei Fassungen derselben Frage auseinandergelaufen sind.
     *
     * Die Stunden bleiben hier: Sie brauchen die Angaben der Person und die
     * Betriebstage des Standorts, und die haben in `fehltag.ts` nichts zu
     * suchen.
     */
    const fehltag = fehltagAm(dateStr, {
      fehlzeiten: ABSENCES.filter(a => a.employeeId === empId),
      urlaube: VACATION_REQUESTS.filter(v => v.employeeId === empId),
    })
    if (!fehltag) return null
    return {
      art: fehltag.art,
      // In einer Zelle der Planungstabelle ist kein Platz für
      // „Krankgemeldet" — dort steht die kurze Form.
      text: fehltagKurz(fehltag),
      stunden: stunden(),
    }
  }, [EMPLOYEES, planProfile, ABSENCES, VACATION_REQUESTS, locationArbeitstage])

  // §60: per-entry wish fulfillment map for schedule grid ✓/✕ indicators
  const wishFulfillmentMap = useMemo(() => {
    if (!generatedSchedule) return {} as Record<string, boolean>
    const map: Record<string, boolean> = {}
    wishSubmissions.forEach(w => {
      const assignment = generatedSchedule[w.employeeId]?.[w.date]
      const key = `${w.employeeId}|${w.date}`
      if (w.preferredShiftType === 'frei') {
        map[key] = !assignment
      } else {
        const shift = assignment ? locationShifts.find(s => s.id === assignment.shiftId) : null
        map[key] = !!shift && shift.type === w.preferredShiftType
      }
    })
    return map
  }, [wishSubmissions, generatedSchedule, locationShifts])

  const getDisplayAssignment = (empId: string, dateStr: string): { shift: Shift; startTime: string; endTime: string; gruppe?: string; funktion?: string; isSubstitution?: boolean; substitutionFor?: string; taskBlocks?: TaskBlock[]; role?: string } | null => {
    if (generatedSchedule) {
      const assignment = generatedSchedule[empId]?.[dateStr]
      if (!assignment) return null
      const shift = locationShifts.find(s => s.id === assignment.shiftId)
      if (!shift) return null
      return { shift, startTime: assignment.startTime ?? shift.startTime, endTime: assignment.endTime ?? shift.endTime, gruppe: assignment.gruppe, funktion: assignment.funktion, isSubstitution: assignment.isSubstitution, substitutionFor: assignment.substitutionFor, taskBlocks: assignment.taskBlocks, role: assignment.role }
    }
    const entry = existingEntries.find(e => e.employeeId === empId && e.date === dateStr)
    if (!entry) return null
    const shift = locationShifts.find(s => s.id === entry.shiftId)
    if (!shift) return null
    return { shift, startTime: entry.startTime ?? shift.startTime, endTime: entry.endTime ?? shift.endTime, gruppe: entry.gruppe, funktion: entry.funktion, isSubstitution: entry.isSubstitution, substitutionFor: entry.substitutionFor, taskBlocks: entry.taskBlocks }
  }

  // §71: resolve unit ids → names + map employees to their Etage for filtering
  const unitNameById = useMemo(() => new Map(planningUnits.map(u => [u.id, u.name])), [planningUnits])
  const etagen = useMemo(() => planningUnits.filter(u => u.type === 'etage'), [planningUnits])
  const [etageFilter, setEtageFilter] = useState('')
  const etageOfEmployee = useMemo(() => {
    const unitByKey = new Map<string, PlanningUnit>()
    planningUnits.forEach(u => { unitByKey.set(u.id, u); unitByKey.set(u.name.toLowerCase(), u) })
    const map = new Map<string, string | null>()
    employees.forEach(e => {
      const unit = e.gruppe ? (unitByKey.get(e.gruppe) ?? unitByKey.get(e.gruppe.toLowerCase())) : undefined
      map.set(e.id, unit?.parentId ?? (unit?.type === 'etage' ? unit.id : null))
    })
    return map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planningUnits, employees])
  // §96: Gruppen etagenweise ordnen. Alphabetisch sortiert lagen Gruppen
  // verschiedener Etagen durcheinander ("Bärenbande, Glühwürmchen, Igel …") —
  // im Plan sieht man dann nicht mehr, wer zusammen auf einer Etage arbeitet.
  // Reihenfolge: Etage (in ihrer angelegten Reihenfolge), darin die Gruppen.
  const gruppenOrdnung = useMemo(() => {
    const unitByKey = new Map<string, PlanningUnit>()
    planningUnits.forEach(u => { unitByKey.set(u.id, u); unitByKey.set(u.name.toLowerCase(), u) })
    const etageRank = new Map<string, number>()
    planningUnits.filter(u => u.type === 'etage').forEach((u, i) => etageRank.set(u.id, i))

    const rang = (groupKey: string): [number, number, string] => {
      if (!groupKey) return [9999, 9999, '']            // "Ohne Bereich" immer zuletzt
      const unit = unitByKey.get(groupKey) ?? unitByKey.get(groupKey.toLowerCase())
      if (!unit) return [9998, 0, groupKey]
      if (unit.type === 'etage') return [etageRank.get(unit.id) ?? 9000, -1, unit.name]
      const et = unit.parentId ? etageRank.get(unit.parentId) : undefined
      // Gruppen ohne Etage hinter allen Etagen, aber vor "Ohne Bereich"
      return [et ?? 9500, 0, unit.name]
    }
    const etageOfKey = (groupKey: string): { id: string; name: string } | null => {
      const unit = groupKey ? (unitByKey.get(groupKey) ?? unitByKey.get(groupKey.toLowerCase())) : undefined
      if (!unit || unit.type === 'etage' || !unit.parentId) return null
      const et = planningUnits.find(u => u.id === unit.parentId)
      return et ? { id: et.id, name: et.name } : null
    }
    return { rang, etageOfKey }
  }, [planningUnits])

  const visibleEmployees = useMemo(
    () => etageFilter ? employees.filter(e => etageOfEmployee.get(e.id) === etageFilter) : employees,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [employees, etageFilter, etageOfEmployee],
  )

  const getDisplayReason = (empId: string, dateStr: string): string | null => {
    if (generatedSchedule) return aiAssignmentReasons[`${empId}|${dateStr}`] ?? null
    const entry = existingEntries.find(e => e.employeeId === empId && e.date === dateStr)
    return entry?.reason ?? null
  }

  const runAI = async (kontextOverride?: string, decisionsOverride?: Record<string, 'reduce' | 'normal' | 'compensate'>) => {
    setAiRunning(true)
    setAiDone(false)
    setAiStep(0)
    setAiError(null)
    setAiErrorCode(null)
    setSurchargeEstimate(null)
    setAiReasoning(null)
    setAiDecisions([])
    setAiAssignmentReasons({})
    setAiWarnings([])
    setFallback(null)
    setFallbackHandled(false)
    setPlanSessionId(null)
    setPlanBewertung(null)
    setPlanVorschlag(null)
    setPlanAlternativen(null)
    setSelectedVariante('ausgewogen')
    const effectiveKontext = kontextOverride !== undefined ? kontextOverride : lastUsedKontext
    const effectiveDecisions = decisionsOverride !== undefined ? decisionsOverride : lastOvertimeDecisions

    // Animate progress steps while waiting for the real API
    let step = 0
    const interval = setInterval(() => {
      step = Math.min(step + 1, SOLVER_STEPS.length - 2) // stop one before last
      setAiStep(step)
    }, 900)

    try {
      const von = solverFrom
      const bis = solverTo

      const newRes = await fetch('/api/ai/solve-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationId,
          von,
          bis,
          kontext: effectiveKontext.trim() || undefined,
          overtimeDecisions: effectiveDecisions ?? undefined,
        }),
      })

      if (!newRes.ok) {
        const errData = await newRes.json().catch(() => ({ error: newRes.statusText }))
        setAiErrorCode(errData.code ?? null)
        throw new Error(errData.error ?? 'API-Fehler')
      }
      const data: Record<string, unknown> = await newRes.json()

      clearInterval(interval)
      setAiStep(SOLVER_STEPS.length - 1)

      const transposed: Record<string, Record<string, ScheduleAssignment>> = {}
      for (const [empId, dates] of Object.entries(data.week as Record<string, Record<string, ScheduleAssignment>> ?? {})) {
        transposed[empId] = dates
      }

      setGeneratedSchedule(transposed)

      // Store session id, bewertung and alternatives
      if (data.sessionId) setPlanSessionId(data.sessionId as string)
      if (data.bewertung) setPlanBewertung(data.bewertung as PlanBewertung)
      setPlanVorschlag((data.vorschlag as PaketVorschlag | null) ?? null)
      if (data.alternativen) {
        setPlanAlternativen(data.alternativen as { variante: string; week: Record<string, Record<string, ScheduleAssignment>>; bewertung: PlanBewertung }[])
      }

      type NewDecision = { typ: string; beschreibung: string; betroffeneMitarbeiter?: string[]; betroffenesDatum?: string }
      type OldDecision = { type: string; message: string; employeeId?: string; date?: string }
      const decisions: OldDecision[] = ((data.decisions ?? []) as NewDecision[]).map(d => ({
        type: d.typ,
        message: d.beschreibung,
        employeeId: d.betroffeneMitarbeiter?.[0],
        date: d.betroffenesDatum,
      }))

      const reasoning = ((data.bewertung as Record<string, unknown>)?.zusammenfassung as string | undefined) ?? null

      setAiReasoning(reasoning ? sanitizeAiText(reasoning) : null)
      setAiDecisions(decisions.map(d => ({ ...d, message: sanitizeAiText(d.message) })))
      const reasonsByEntry: Record<string, string> = {}
      // §39: populate from solver-generated whyAssigned per entry
      Object.entries(data.week as Record<string, Record<string, { whyAssigned?: string }>> ?? {}).forEach(([empId, dateMap]) => {
        Object.entries(dateMap).forEach(([date, entry]) => {
          if (entry.whyAssigned) {
            reasonsByEntry[`${empId}|${date}`] = entry.whyAssigned
          }
        })
      })
      decisions.forEach(d => {
        if (d.type === 'assignment' && d.employeeId && d.date) {
          reasonsByEntry[`${d.employeeId}|${d.date}`] = sanitizeAiText(d.message)
        }
      })
      setAiAssignmentReasons(reasonsByEntry)
      setAiWarnings(((data.warnings ?? []) as string[]).map((w: string) => sanitizeAiText(w)))
      if (data.fallback) {
        const fb = data.fallback as { date: string; shiftId: string; message: string }
        setFallback({ date: fb.date, shiftId: fb.shiftId, message: sanitizeAiText(fb.message) })
      } else {
        setFallback(null)
      }
      setFallbackHandled(false)
      setAiDone(true)

      // Build entries for surcharge estimate
      const empMap = new Map(employees.map(e => [e.id, e.name]))
      const planEntries: { employeeId: string; employeeName: string; date: string; shiftId: string }[] = []
      for (const [empId, days] of Object.entries(transposed)) {
        for (const [date, assignment] of Object.entries(days as Record<string, ScheduleAssignment>)) {
          if (assignment?.shiftId) {
            planEntries.push({
              employeeId: empId,
              employeeName: empMap.get(empId) ?? empId,
              date,
              shiftId: assignment.shiftId,
            })
          }
        }
      }
      if (planEntries.length > 0) {
        fetch('/api/surcharges/estimate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ entries: planEntries }),
        }).then(r => r.json()).then(d => setSurchargeEstimate(d.rows ?? null)).catch(() => {})
      }
    } catch (err: unknown) {
      clearInterval(interval)
      setAiError(err instanceof Error ? err.message : 'Unbekannter Fehler')
      setAiRunning(false)
      setAiStep(0)
    } finally {
      setAiRunning(false)
    }
  }

  function buildKontext(ctx: PlanContext): string {
    const parts: string[] = []
    const empMap = new Map(employees.map(e => [e.id, e]))
    for (const [empId, decision] of Object.entries(ctx.overtimeDecisions)) {
      if (decision === 'normal') continue
      const emp = empMap.get(empId)
      if (!emp) continue
      const bal = emp.hoursBalance ?? 0
      if (decision === 'reduce') {
        parts.push(`${emp.name}: 1 Dienst weniger (${bal >= 0 ? '+' : ''}${bal.toFixed(1)}h Überstunden abbauen)`)
      } else if (decision === 'compensate') {
        parts.push(`${emp.name}: 1 Dienst mehr (${bal.toFixed(1)}h Minusstunden ausgleichen)`)
      }
    }
    if (ctx.sondernotiz.trim()) parts.push(ctx.sondernotiz.trim())
    return parts.join('. ')
  }

  /*
   * §281 Offene Dienstwünsche im geplanten Zeitraum.
   *
   * GEMELDET: „Es wurde mir nicht mal angezeigt, dass da ein Wunschdienst
   * besteht." Es gab einen Reiter mit einer kleinen Zahl — und die sieht
   * niemand, der gerade auf „Plan erstellen" gedrückt hat.
   *
   * Entschieden wird deshalb DORT, wo geplant wird: vorher, in einem
   * Zwischenschritt, mit Namen, Tag und gewünschtem Dienst im Klartext.
   */
  const offeneWuensche = useMemo(
    () => wishSubmissions
      /*
       * §293 Entschieden wird über `entscheidung`, nicht über `status`.
       *
       * Vorher stand hier `w.status === 'pending'`. `status` sagt aber, ob
       * der Wunsch im gespeicherten Plan aufgegangen ist — nach dem ersten
       * Plan steht dort „fulfilled" oder „not_fulfilled", und der Wunsch
       * verschwand damit aus dem Zwischenschritt, ohne je entschieden
       * worden zu sein.
       *
       * Und der Zeitraum wird über die Überlappung geprüft: Ein Wunsch vom
       * 28.11. bis 5.12. gehört in die Planung des Dezembers, auch wenn er
       * im November beginnt. Mit `w.date >= solverFrom` fiel er heraus.
       */
      .filter(w => (w.entscheidung ?? 'offen') === 'offen'
        && beruehrtZeitraum(w, solverFrom, solverTo))
      .sort((a, b) => a.date.localeCompare(b.date) || a.employeeName.localeCompare(b.employeeName, 'de')),
    [wishSubmissions, solverFrom, solverTo],
  )

  function handlePlanConfirm(planCtx: PlanContext) {
    /*
     * Erst fragen, dann rechnen. Wer die Wünsche kennt, kann sie ablehnen —
     * ein abgelehnter Wunsch ist eine Entscheidung, ein übergangener ist ein
     * Versprechen, das niemand eingelöst hat.
     */
    if (offeneWuensche.length > 0) {
      setShowPlanPanel(false)
      setWunschWahl(Object.fromEntries(offeneWuensche.map(w => [w.id, true])))
      setWunschFrage(planCtx)
      return
    }
    planenMit(planCtx)
  }

  function planenMit(planCtx: PlanContext) {
    const k = buildKontext(planCtx)
    setLastUsedKontext(k)
    setLastOvertimeDecisions(planCtx.overtimeDecisions)
    setShowPlanPanel(false)
    runAI(k, planCtx.overtimeDecisions)
  }

  /**
   * Die Entscheidungen festschreiben und dann planen.
   *
   * Festgeschrieben wird in der Wunschliste selbst (`status`), nicht in
   * einem Beiwert für diesen einen Lauf: So steht die Entscheidung auch im
   * nächsten Plan noch da, und der Mitarbeiter sieht sie in seiner App.
   */
  /**
   * §293 Einen einzelnen Wunsch bescheiden, ohne gleich zu planen.
   *
   * Der Zwischenschritt vor dem Planen bleibt der Hauptweg — er sorgt dafür,
   * dass kein Wunsch übergangen wird. Aber wer die Liste durchgeht, soll sie
   * auch abarbeiten können, ohne dafür einen Plan erzeugen zu müssen.
   *
   * Die Oberfläche wird erst nach der Antwort nachgezogen: Ein Haken, der
   * sofort erscheint und nicht gespeichert ist, ist eine Lüge.
   */
  async function wunschBescheiden(id: string, entscheidung: WishEntscheidung) {
    try {
      const r = await fetch(`/api/wish-submissions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entscheidung }),
      })
      if (!r.ok) throw new Error()
      setWishSubmissions(liste => liste.map(w => (w.id === id ? { ...w, entscheidung } : w)))
      showToast(entscheidung === 'genehmigt'
        ? 'Genehmigt — wird fest eingeplant'
        : 'Abgelehnt')
    } catch {
      showToast('Die Entscheidung konnte nicht gespeichert werden', 'error')
    }
  }

  async function wuenscheEntscheidenUndPlanen() {
    const planCtx = wunschFrage
    if (!planCtx) return
    setWunschSpeichert(true)
    try {
      /*
       * §293 Geschrieben wird `entscheidung`, nicht `status`.
       *
       * Vorher ging „approved"/„rejected" in `status` — Werte, die
       * `WishStatus` nicht kennt. Zwei Folgen, beide schlimm:
       *
       *   • Die Mitarbeiter-App suchte zu „approved" ein Symbol in einer
       *     Tabelle mit drei Einträgen, bekam `undefined` und brach die
       *     ganze Wunschliste ab.
       *   • Der Abgleich nach dem Speichern überschrieb denselben Wert mit
       *     „fulfilled". Damit war die Entscheidung weg, und der Planer
       *     fand den Wunsch beim nächsten Lauf nicht mehr.
       */
      await Promise.all(offeneWuensche.map(w =>
        fetch(`/api/wish-submissions/${w.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ entscheidung: wunschWahl[w.id] ? 'genehmigt' : 'abgelehnt' }),
        }).catch(() => null),
      ))
      setWishSubmissions(liste => liste.map(w =>
        w.id in wunschWahl
          ? { ...w, entscheidung: (wunschWahl[w.id] ? 'genehmigt' : 'abgelehnt') as WishEntscheidung }
          : w,
      ))
    } finally {
      setWunschSpeichert(false)
    }
    setWunschFrage(null)
    planenMit(planCtx)
  }

  const handleCreateSubstitution = async () => {
    if (!fallback) return
    const shift = locationShifts.find(s => s.id === fallback.shiftId)
    setFallbackLoading(true)
    try {
      await fetch('/api/substitutions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationId,
          date: fallback.date,
          startTime: shift?.startTime ?? '08:00',
          endTime: shift?.endTime ?? '16:00',
          priority: 'high',
          note: `Unterbesetzung durch genehmigten Urlaub${shift ? ` (${shift.name})` : ''}.`,
          createdBy: user?.name ?? 'Admin',
        }),
      })
      setFallbackHandled(true)
      showToast('Vertretungsanfrage erstellt')
    } catch {
      showToast('Vertretungsanfrage konnte nicht erstellt werden', 'error')
    } finally {
      setFallbackLoading(false)
    }
  }

  const handleSkipSubstitution = () => {
    setFallback(null)
    showToast('Keine Vertretungsanfrage erstellt')
  }

  const unfairCount = fairnessData.filter(d => d.fairnessScore < 60).length
  /*
   * §293 Die Zahl am Reiter zählt die UNENTSCHIEDENEN Wünsche.
   *
   * Vorher zählte sie `status === 'pending'` — also die, über deren Ergebnis
   * im Plan noch nichts bekannt war. Das sind zwei verschiedene Mengen: Ein
   * genehmigter Wunsch, der noch in keinem Plan steht, erschien als offen,
   * und ein abgelehnter mit Planergebnis verschwand.
   */
  const pendingWishes = wishSubmissions.filter(w => (w.entscheidung ?? 'offen') === 'offen').length


  const buildWeekDates = () => {
    const dates: string[] = []
    const [sy, sm, sd] = periodStart.split('-').map(Number)
    const [ey, em, ed] = periodEnd.split('-').map(Number)
    const s = new Date(sy, sm - 1, sd)
    const e = new Date(ey, em - 1, ed)
    for (const d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
      const y = d.getFullYear()
      const mo = String(d.getMonth() + 1).padStart(2, '0')
      const dy = String(d.getDate()).padStart(2, '0')
      dates.push(`${y}-${mo}-${dy}`)
    }
    return dates
  }

  const handleSaveSchedule = async (forcePublish = false) => {
    if (!generatedSchedule) return

    // §69: Block publish when plan has critical violations (unless forced)
    const empfehlung = planBewertung?.freigabeEmpfehlung
    if (empfehlung === 'ueberarbeiten' && !forcePublish) {
      const confirmed = window.confirm(
        'Dieser Dienstplan enthält kritische Verletzungen. Die Freigabe-Empfehlung lautet: Überarbeiten.\n\nTrotzdem veröffentlichen?'
      )
      if (!confirmed) return
      return handleSaveSchedule(true)
    }

    await fetch('/api/schedule-entries/save-week', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locationId,
        weekDates: buildWeekDates(),
        assignments: generatedSchedule,
        reasons: aiAssignmentReasons,
        status: 'confirmed',
      }),
    })
    loadScheduleEntries()
    setSaved(true)
    setIsDraft(false)
    showToast('Dienstplan gespeichert – für alle Mitarbeiter sichtbar')

    try {
      await fetch('/api/schedules/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationName: location?.name ?? 'deinem Standort',
          periodLabel: `${formatDateShort(weekStart)} – ${formatDateShort(weekEnd)}`,
          assignments: generatedSchedule,
          sessionId: planSessionId ?? undefined,
          forcePublish: forcePublish || undefined,
        }),
      })
    } catch {
      // Benachrichtigungen sind ein Zusatznutzen – ein Fehler hier darf das Speichern nicht blockieren.
    }
  }

  const handleSaveDraft = async () => {
    if (!generatedSchedule) return
    await fetch('/api/schedule-entries/save-week', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locationId,
        weekDates: buildWeekDates(),
        assignments: generatedSchedule,
        reasons: aiAssignmentReasons,
        status: 'planned',
      }),
    })
    loadScheduleEntries()
    setSaved(true)
    setIsDraft(true)
    showToast('Entwurf gespeichert – noch nicht veröffentlicht')
  }

  const handleExport = () => {
    const rows = [['Mitarbeiter', 'Datum', 'Wochentag', 'Dienst', 'Start', 'Ende']]
    employees.forEach(emp => {
      periodWeekdayDates.forEach(dateStr => {
        const assignment = getDisplayAssignment(emp.id, dateStr)
        if (!assignment) return
        rows.push([emp.name, dateStr, getDayName(dateStr), assignment.shift.name, assignment.startTime, assignment.endTime])
      })
    })
    const csv = rows.map(r => r.map(c => `"${c.replace(/"/g, '""')}"`).join(';')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dienstplan_${location?.name ?? 'standort'}_${weekStart}.csv`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Export gestartet')
  }

  const handlePrint = () => {
    const printData = {
      locationName: location?.name ?? '',
      periodLabel: periodMode === 'month'
        ? `${MONTH_NAMES[currentDate.getMonth()]} ${currentDate.getFullYear()}`
        : `${formatDateShort(periodStart)} – ${formatDateShort(periodEnd)}`,
      exportedAt: new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      employees: employees.map(e => ({ id: e.id, name: e.name, weeklyHours: e.weeklyHours })),
      shifts: locationShifts.map(s => ({ id: s.id, name: s.name, startTime: s.startTime, endTime: s.endTime })),
      weeks: periodWeeks.map(week => ({
        dates: week
          .filter(d => isLocationWorkDay(d) && toDateString(d) >= periodStart && toDateString(d) <= periodEnd)
          .map(toDateString),
      })).filter(w => w.dates.length > 0),
      assignments: (() => {
        const result: Record<string, Record<string, { shiftName: string; startTime: string; endTime: string }>> = {}
        for (const emp of employees) {
          const empA: Record<string, { shiftName: string; startTime: string; endTime: string }> = {}
          for (const week of periodWeeks) {
            for (const day of week) {
              const ds = toDateString(day)
              if (!isLocationWorkDay(day) || ds < periodStart || ds > periodEnd) continue
              const a = getDisplayAssignment(emp.id, ds)
              if (a) empA[ds] = { shiftName: a.shift.name, startTime: a.startTime, endTime: a.endTime }
            }
          }
          if (Object.keys(empA).length > 0) result[emp.id] = empA
        }
        return result
      })(),
    }
    const fullPrintData = {
      ...printData,
      breakThresholdMinutes: planningRules.breakThresholdMinutes ?? 360,
      breakDeductionMinutes: planningRules.breakDeductionMinutes ?? 30,
    }
    try { localStorage.setItem('schedule-print-v1', JSON.stringify(fullPrintData)) } catch { /* quota */ }
    window.open('/print/schedule', '_blank')
  }

  const handleManualAssign = (empId: string, dateStr: string, shiftId: string, startTime?: string, endTime?: string) => {
    setGeneratedSchedule(prev => {
      const base: Record<string, Record<string, ScheduleAssignment>> = prev
        ? { ...prev }
        : (() => {
            const s: Record<string, Record<string, ScheduleAssignment>> = {}
            for (const e of existingEntries) {
              if (!s[e.employeeId]) s[e.employeeId] = {}
              s[e.employeeId][e.date] = { shiftId: e.shiftId }
            }
            return s
          })()
      const assignment: ScheduleAssignment = {
        shiftId,
        ...(startTime ? { startTime } : {}),
        ...(endTime ? { endTime } : {}),
      }
      return { ...base, [empId]: { ...(base[empId] ?? {}), [dateStr]: assignment } }
    })
    setManualPickerCell(null)
    setCustomTimeShiftId('')
    setCustomStartTime('')
    setCustomEndTime('')
  }

  const handleManualRemove = (empId: string, dateStr: string) => {
    setGeneratedSchedule(prev => {
      if (!prev) return prev
      const empSchedule = { ...(prev[empId] ?? {}) }
      delete empSchedule[dateStr]
      return { ...prev, [empId]: empSchedule }
    })
    setExplainEntry(null)
    setManualPickerCell(null)
  }

  if (!locationId) {
    return (
      <>
        
        <div className="p-4 sm:p-6">
          <EmptyState
            icon={AlertTriangle}
            title="Dein Account ist noch keinem Standort zugeordnet"
            description="Ein OKUN-Administrator muss deinen Account einmalig einem Standort zuordnen, bevor hier ein Dienstplan erstellt werden kann. Bitte wende dich an die OKUN-Plattformverwaltung."
          />
        </div>
      </>
    )
  }

  /*
    §132 Die Dienstplanung ist gesperrt, bis OKUN sie eingerichtet hat.
    
    Die Sperre gab es seit F6 im Rechendienst — im Dienstplan selbst war
    davon nichts zu sehen. Der Kunde landete stattdessen auf einer leeren
    Wochentabelle mit dem Hinweis "noch keine Schichten angelegt" und dachte,
    er müsse selbst etwas einrichten. Genau das soll er nicht: die
    Dienstplanung wird für jeden Betrieb von Hand programmiert.
    
    Gewartet wird auf die Standortliste — solange sie nicht geladen ist, ist
    unbekannt, ob gesperrt ist, und dann wird nichts behauptet.
  */
  if (LOCATIONS.length > 0 && location && location.dienstplanungFrei === false) {
    return (
      <>
        <div className="p-4 sm:p-6 max-w-2xl">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-3">
            <div className="flex items-center gap-2">
              <CalendarOff size={18} className="text-teal-600" />
              <h1 className="text-lg font-bold text-navy">
                Die Dienstplanung wird gerade eingerichtet
              </h1>
            </div>
            <p className="text-sm text-gray-600">
              {location.dienstplanungHinweis
                || 'Die Dienstplanung dieses Standorts wird von OKUN passgenau für Ihren '
                 + 'Betrieb gebaut — mit Ihren Diensten, Ihren Gruppen und Ihren Regeln. '
                 + 'Sobald sie steht, wird sie hier freigeschaltet.'}
            </p>
            <p className="text-xs text-gray-400">
              Alles andere — Zeiterfassung, Urlaub, Abwesenheiten, Lohn, Nachrichten und
              Personalakte — können Sie in der Zwischenzeit ohne Einschränkung nutzen.
            </p>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      
      <div className="p-4 sm:p-6 space-y-4">

        {/* Tab bar */}
        <div className="flex bg-white border border-gray-100 rounded-2xl p-1">
          {([
            { key: 'plan', label: 'Dienstplan', badge: 0 },
            { key: 'fairness', label: 'Fairness', badge: unfairCount },
            { key: 'wishes', label: 'Wünsche', badge: pendingWishes },
            ...(aiError || aiErrorCode ? [{ key: 'diagnose' as const, label: 'Diagnose', badge: 1 }] : []),
          ] as const).map(({ key, label, badge }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all ${tab === key ? 'bg-navy text-white' : key === 'diagnose' ? 'text-red-600 hover:bg-red-50' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              {label}
              {badge > 0 && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${tab === key ? 'bg-brand text-navy' : key === 'diagnose' ? 'bg-red-100 text-red-600' : badge > 2 ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'}`}>
                  {badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── PLAN TAB ─────────────────────────────────────────── */}
        {tab === 'plan' && (
          <>
            {/* Zeitraum-Auswahl */}
            <div className="flex flex-wrap items-center gap-2">
              <CalendarRange size={14} className="text-gray-400" />
              {PERIOD_OPTIONS.map(opt => (
                <button
                  key={opt.key}
                  onClick={() => {
                    setPeriodMode(opt.key)
                    if (opt.key === 'month') { setPickerYear(currentDate.getFullYear()); setMonthPickerOpen(true) }
                    setGeneratedSchedule(null); setAiDone(false); setAiReasoning(null); setAiDecisions([]); setAiWarnings([]); setFallback(null); setFallbackHandled(false); setSaved(false)
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${periodMode === opt.key ? 'bg-navy text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                >
                  {opt.label}
                </button>
              ))}
              {periodMode === 'custom' && (
                <div className="flex items-center gap-2">
                  <Input
                    type="date"
                    value={customRange.start}
                    onChange={e => setCustomRange(r => ({ ...r, start: e.target.value }))}
                  />
                  <span className="text-xs text-gray-400">bis</span>
                  <Input
                    type="date"
                    value={customRange.end}
                    onChange={e => setCustomRange(r => ({ ...r, end: e.target.value }))}
                  />
                </div>
              )}
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center gap-3 justify-between">
              <div className="flex items-center gap-1 relative">
                <button onClick={() => shiftPeriod(-1)} disabled={periodMode === 'custom' && (!customRange.start || !customRange.end)}
                  className="p-2 rounded-xl hover:bg-white border border-gray-200 transition-all disabled:opacity-40">
                  <ChevronLeft size={18} className="text-gray-600" />
                </button>
                {periodMode === 'month' ? (
                  <button
                    onClick={() => { setPickerYear(currentDate.getFullYear()); setMonthPickerOpen(v => !v) }}
                    className="px-4 py-2 text-sm font-semibold text-navy min-w-[200px] text-center hover:bg-white rounded-xl border border-transparent hover:border-gray-200 transition-all"
                  >
                    {MONTH_NAMES[currentDate.getMonth()]} {currentDate.getFullYear()}
                  </button>
                ) : (
                  <span className="px-4 py-2 text-sm font-semibold text-navy min-w-[200px] text-center">
                    {formatDateShort(weekStart)} – {formatDateShort(weekEnd)} {weekDays[0].getFullYear()}
                  </span>
                )}
                <button onClick={() => shiftPeriod(1)} disabled={periodMode === 'custom' && (!customRange.start || !customRange.end)}
                  data-test="woche-vor"
                  className="p-2 rounded-xl hover:bg-white border border-gray-200 transition-all disabled:opacity-40">
                  <ChevronRight size={18} className="text-gray-600" />
                </button>
                {/* Month picker dropdown */}
                {monthPickerOpen && (
                  <div className="absolute top-full left-0 z-50 mt-1 bg-white border border-gray-200 rounded-2xl shadow-xl p-4 min-w-[240px]">
                    <div className="flex items-center justify-between mb-3">
                      <button onClick={() => setPickerYear(y => y - 1)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 font-bold">‹</button>
                      <span className="text-sm font-bold text-navy">{pickerYear}</span>
                      <button onClick={() => setPickerYear(y => y + 1)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 font-bold">›</button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {MONTH_NAMES.map((name, i) => {
                        const isSelected = pickerYear === currentDate.getFullYear() && i === currentDate.getMonth()
                        return (
                          <button
                            key={i}
                            onClick={() => {
                              setCurrentDate(new Date(pickerYear, i, 1))
                              setMonthPickerOpen(false)
                              setGeneratedSchedule(null); setAiDone(false); setAiReasoning(null); setAiDecisions([]); setAiWarnings([]); setFallback(null); setFallbackHandled(false); setSaved(false)
                            }}
                            className={`py-1.5 rounded-xl text-xs font-semibold transition-all ${isSelected ? 'bg-navy text-white' : 'hover:bg-gray-100 text-gray-700'}`}
                          >
                            {name.slice(0, 3)}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                {etagen.length > 0 && (
                  <select
                    value={etageFilter}
                    onChange={e => setEtageFilter(e.target.value)}
                    className="text-xs font-semibold border border-gray-200 rounded-xl px-2.5 py-1.5 bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-brand/20"
                    title="Nach Etage filtern"
                  >
                    <option value="">Alle Etagen</option>
                    {etagen.map(et => (
                      <option key={et.id} value={et.id}>{et.name}</option>
                    ))}
                  </select>
                )}
                {planningUnits.length > 0 && (
                  <div className="flex rounded-xl border border-gray-200 overflow-hidden">
                    <button onClick={() => setScheduleView('mitarbeiter')} className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold transition-all ${scheduleView === 'mitarbeiter' ? 'bg-navy text-white' : 'bg-white text-gray-500 hover:bg-gray-50'}`}>
                      <Users size={12} /> Mitarbeiter
                    </button>
                    <button onClick={() => setScheduleView('einheiten')} className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold transition-all ${scheduleView === 'einheiten' ? 'bg-navy text-white' : 'bg-white text-gray-500 hover:bg-gray-50'}`}>
                      <LayoutGrid size={12} /> Einheiten
                    </button>
                  </div>
                )}
                <Button variant="ghost" size="sm" onClick={() => setGruppenOpen(true)} className="border border-gray-200">Gruppen</Button>
                <Button variant="ghost" size="sm" onClick={handlePrint} className="gap-1 border border-gray-200"><Download size={14} /> PDF Export</Button>
                {(existingEntries.length > 0 || !!generatedSchedule) && (
                  <Button variant="ghost" size="sm" onClick={() => setEditChatOpen(true)} className="gap-1 border border-gray-200">
                    <MessageCircle size={14} /> Dienstplan bearbeiten
                  </Button>
                )}
                {(aiDone || !!generatedSchedule) && (
                  <div className="flex items-center gap-1">
                    {isDraft && (
                      <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 border border-amber-200 rounded-full px-2 py-0.5">Entwurf</span>
                    )}
                    <Button variant="ghost" size="sm" onClick={handleSaveDraft} className="gap-1 border border-gray-200">
                      <Save size={14} /> Entwurf
                    </Button>
                    <Button variant="success" size="sm" onClick={() => handleSaveSchedule()} className="gap-1">
                      <Send size={14} />{saved && !isDraft ? 'Veröffentlicht!' : 'Veröffentlichen'}
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* AI Panel */}
            <div className={`rounded-2xl p-5 border-2 transition-all ${aiDone ? 'bg-green-50 border-green-200' : 'bg-gradient-to-br from-purple-50 to-indigo-50 border-purple-100'}`}>
              {locationShifts.length === 0 ? (
                /*
                  §202 Ohne Dienstzeiten kein Plan — aber der Weg dorthin führt
                  nicht mehr über die Leitung.

                  WAS HIER VORHER STAND
                  „Zu den Dienstzeiten" bzw. „Zum Standort-Onboarding": ein
                  Knopf in eine Einrichtung, die der Kunde seit §202 nicht mehr
                  selbst macht. Die Dienstzeiten kommen mit dem Regelpaket, und
                  die Seite holt sie beim Öffnen nach (oben). Steht dieser
                  Hinweis trotzdem da, hat das Paket keine mitgebracht — oder
                  es gibt noch keins. Beides kann nur OKUN ändern.
                */
                <div data-test="keine-dienstzeiten" className="flex items-center gap-3">
                  <AlertTriangle size={24} className="text-amber-500 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="font-bold text-navy">Für diesen Standort gibt es noch keine Dienstzeiten</p>
                    <p className="text-sm text-gray-600">
                      {location?.rulePackId
                        ? 'Die Dienstzeiten kommen mit dem Regelpaket, das OKUN für euch gebaut hat — in diesem fehlen sie noch. OKUN ergänzt sie; bitte kurz bei uns melden.'
                        : 'Die Dienstplanung für diesen Standort richtet OKUN für euch ein — mit euren Diensten, Gruppen und Regeln. Bitte kurz bei uns melden.'}
                    </p>
                  </div>
                  <Link href="/company/support">
                    <Button size="sm" className="gap-2 bg-purple-600 hover:bg-purple-700 text-white focus:ring-purple-500 whitespace-nowrap">
                      Bei OKUN melden
                    </Button>
                  </Link>
                </div>
              ) : !aiRunning && !aiDone && !aiError ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Sparkles size={18} className="text-purple-600" />
                    <p className="font-bold text-navy">Dienstplan erstellen</p>
                  </div>
                  <div>
                    <Textarea
                      label="Zusätzlicher Hinweis für diesen Plan (optional)"
                      value={facilityDescription}
                      onChange={e => {
                        setFacilityDescription(e.target.value)
                        localStorage.setItem('facilityDescription', e.target.value)
                      }}
                      placeholder="Nur für diese Planung – Dienstzeiten und Regeln deines Standorts stehen im Regelpaket und gelten ohnehin."
                      rows={3}
                      hint="Dienstzeiten, Gruppen und Regeln deines Standorts stehen im Regelpaket, das OKUN für euch gebaut hat — sie gelten in jeder Planung. Hier kannst du ergänzen, was nur für diesen einen Plan gilt."
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-gray-600">
                        Besonderheiten für diesen Zeitraum (optional)
                      </label>
                      <button onClick={() => setPlanningChatOpen(true)} className="text-xs font-semibold text-purple-700 hover:text-purple-900 flex items-center gap-1">
                        <MessageCircle size={12} /> Per KI-Chat erfassen
                      </button>
                    </div>
                    <p className="text-[11px] text-gray-400 mb-1.5">Gilt ausschließlich für {formatDateShort(weekStart)} – {formatDateShort(weekEnd)}, z.B. Ereignisse, zusätzliche Aufgaben oder Mitarbeiterbesonderheiten. Wird nicht in künftige Zeiträume übernommen.</p>
                    {periodNotes.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {periodNotes.map(n => (
                          <span key={n.id} className="inline-flex items-center gap-1 bg-purple-100 text-purple-800 text-xs font-medium px-2.5 py-1 rounded-full">
                            {n.note}
                            <button onClick={() => removePeriodNote(n.id)} className="hover:text-purple-900">
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <input
                        value={quickEventInput}
                        onChange={e => setQuickEventInput(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addQuickEvent() } }}
                        placeholder="Termin hinzufügen, z.B. Team-Meeting Montag 14h…"
                        disabled={quickEventSaving}
                        className="flex-1 text-xs border border-gray-200 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent disabled:opacity-50"
                      />
                      <button
                        onClick={addQuickEvent}
                        disabled={!quickEventInput.trim() || quickEventSaving}
                        className="px-3 py-1.5 text-xs font-semibold bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-40 transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <div
                        onClick={() => setUseFairnessAI(v => !v)}
                        className={`relative w-10 h-5 rounded-full transition-colors ${useFairnessOpt ? 'bg-brand' : 'bg-gray-300'}`}
                      >
                        <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${useFairnessOpt ? 'translate-x-5' : 'translate-x-0.5'}`} />
                      </div>
                      <span className="text-xs font-medium text-gray-600 flex items-center gap-1">
                        <Scale size={12} className="text-purple-500" />
                        Fairness-Engine aktiviert
                      </span>
                    </label>
                    <div className="flex gap-2 sm:ml-auto">
                      <Button onClick={() => setShowPlanPanel(true)} size="sm" className="gap-2 bg-purple-600 hover:bg-purple-700 text-white focus:ring-purple-500 whitespace-nowrap">
                        <Sparkles size={14} />
                        Plan erstellen
                      </Button>
                    </div>
                  </div>
                </div>
              ) : aiRunning ? (
                <div className="text-center py-2">
                  <Loader size={28} className="mx-auto text-purple-600 animate-spin mb-3" />
                  <p className="text-sm font-semibold text-purple-700">{SOLVER_STEPS[Math.min(aiStep, SOLVER_STEPS.length - 1)]}</p>
                  <div className="flex justify-center gap-1 mt-3">
                    {SOLVER_STEPS.map((_, i) => (
                      <div key={i} className={`h-1.5 rounded-full transition-all ${i <= aiStep ? 'w-8 bg-purple-500' : 'w-3 bg-purple-200'}`} />
                    ))}
                  </div>
                </div>
              ) : aiError ? (
                  <div className="flex items-center gap-3">
                    <AlertTriangle size={24} className="text-red-500 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-bold text-red-700">Fehler beim Erstellen</p>
                      <p className="text-sm text-red-600">{aiError}</p>
                      <p className="text-xs text-gray-500 mt-1">Versuche es erneut oder wähle einen kürzeren Zeitraum.</p>
                      {/* §88: Bei Rechendienst-Problemen direkt prüfen können */}
                      {solverStatus && (
                        <div className="mt-2 space-y-1">
                          <p className={`text-xs ${solverStatus.ok ? 'text-green-700' : 'text-red-700'}`}>
                            {solverStatus.ok ? '✓ ' : '✕ '}
                            Rechendienst {solverStatus.ziel ? `(${solverStatus.ziel})` : ''}: {solverStatus.hinweis}
                          </p>
                          {solverStatus.alternativen?.map(a => (
                            <p key={a.url} className={`text-xs ${a.ok ? 'text-green-700 font-semibold' : 'text-gray-500'}`}>
                              {a.ok ? '✓' : '✕'} {a.url} — {a.info}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-1.5 flex-shrink-0">
                      <Button variant="ghost" size="sm" onClick={() => { setAiError(null); setAiErrorCode(null); runAI() }} className="text-gray-500">
                        Erneut
                      </Button>
                      <Button variant="ghost" size="sm" disabled={checkingSolver} onClick={async () => {
                        setCheckingSolver(true)
                        try {
                          const r = await fetch('/api/admin/solver-status').then(x => x.json())
                          setSolverStatus(r)
                        } catch {
                          setSolverStatus({ ok: false, hinweis: 'Prüfung nicht möglich.' })
                        } finally { setCheckingSolver(false) }
                      }} className="text-gray-500 whitespace-nowrap">
                        {checkingSolver ? 'Prüfe…' : 'Rechendienst prüfen'}
                      </Button>
                    </div>
                  </div>
              ) : (
                <div className="space-y-3">
                  {/* Header row */}
                  <div className="flex items-center gap-3">
                    <CheckCircle size={24} className="text-green-600 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-bold text-green-700">Dienstplan erstellt!</p>
                      {planBewertung !== null && (
                        <p className="text-sm text-green-600">
                          Gesamtscore: <span className="font-semibold">{Math.round(planBewertung.gesamtScore ?? 0)}/100</span>
                          {' · '}
                          <span className={`font-semibold ${planBewertung.freigabeEmpfehlung === 'freigeben' ? 'text-green-700' : planBewertung.freigabeEmpfehlung === 'optimieren' ? 'text-amber-700' : 'text-red-700'}`}>
                            {planBewertung.freigabeEmpfehlung === 'freigeben' ? 'Freigabe empfohlen' : planBewertung.freigabeEmpfehlung === 'optimieren' ? 'Optimierung möglich' : 'Überarbeitung erforderlich'}
                          </span>
                        </p>
                      )}
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => { setAiDone(false); setGeneratedSchedule(null); setAiReasoning(null); setAiDecisions([]); setAiWarnings([]); setFallback(null); setFallbackHandled(false); setSaved(false); setPlanBewertung(null); setPlanVorschlag(null); setPlanAlternativen(null); setPlanSessionId(null) }} className="text-gray-500">
                      Zurück
                    </Button>
                  </div>

                  {/* §37: Bewertung 5-category breakdown */}
                  {planBewertung !== null && (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {([
                        { key: 'regelkonformitaet', label: 'Regelkonform.' },
                        { key: 'abdeckung', label: 'Abdeckung' },
                        { key: 'wunscherfuellung', label: 'Wünsche' },
                        { key: 'fairness', label: 'Fairness' },
                        { key: 'qualitaet', label: 'Qualität' },
                      ] as const).map(({ key, label }) => {
                        const score = Math.round(planBewertung.kategorien[key] ?? 0)
                        const color = score >= 80 ? 'text-green-700' : score >= 60 ? 'text-amber-700' : 'text-red-700'
                        return (
                          <div key={key} className="bg-white rounded-xl p-2.5 border border-gray-100">
                            <p className="text-[10px] text-gray-500 font-medium truncate">{label}</p>
                            <p className={`text-lg font-bold ${color}`}>{score}<span className="text-xs text-gray-400">/100</span></p>
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {/* §37b: Violation summary */}
                  {planBewertung !== null && planBewertung.verletzungen.length > 0 && (
                    <div className="space-y-1">
                      {planBewertung.verletzungen
                        .filter(v => v.schwere === 'kritisch' || v.schwere === 'hoch')
                        .slice(0, 3)
                        .map((v, i) => (
                          <div key={i} className={`flex items-start gap-2 text-xs px-2.5 py-1.5 rounded-lg ${v.schwere === 'kritisch' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                            <AlertTriangle size={12} className="flex-shrink-0 mt-0.5" />
                            <span>{v.beschreibung}</span>
                          </div>
                        ))}
                    </div>
                  )}

                  {/* §169 Maßnahmen entscheiden — genehmigen, ablehnen, kommentieren */}
                  {/* §172 Auch ohne neuen Vorschlag: Was für diesen Zeitraum
                      schon entschieden wurde, bleibt sichtbar. Sonst
                      verschwindet die eigene Genehmigung beim nächsten Lauf. */}
                  {locationId && aiDone && (
                    <MassnahmenPanel
                      locationId={locationId}
                      von={solverFrom}
                      bis={solverTo}
                      vorschlaege={planVorschlag?.massnahmen ?? []}
                      loest={planVorschlag?.loest ?? false}
                      nameFuer={id => unitNameById.get(id)}
                    />
                  )}

                  {/* §63: Plan alternatives picker */}
                  {planAlternativen && planAlternativen.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-gray-600 mb-1.5">Plan-Variante wählen:</p>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { key: 'ausgewogen', label: 'Ausgewogen', week: generatedSchedule },
                          ...planAlternativen.map(a => ({ key: a.variante, label: a.variante === 'mitarbeiterfreundlich' ? 'Mitarbeiterfreundlich' : 'Maximal fair', week: a.week, bewertung: a.bewertung })),
                        ].map(opt => (
                          <button
                            key={opt.key}
                            onClick={() => {
                              if (opt.week) {
                                setGeneratedSchedule(opt.week as Record<string, Record<string, ScheduleAssignment>>)
                                setSelectedVariante(opt.key)
                                const alt = planAlternativen.find(a => a.variante === opt.key)
                                if (alt) setPlanBewertung(alt.bewertung)
                              } else {
                                setSelectedVariante('ausgewogen')
                              }
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${selectedVariante === opt.key ? 'bg-navy text-white border-navy' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* §96 Legende: welche Farbe steht für welche Dienstart */}
            {locationShifts.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-2 pl-1">
                {(['early', 'mid', 'late', 'night'] as const)
                  .filter(t => locationShifts.some(s => s.type === t))
                  .map(t => (
                    <span key={t} className="inline-flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded border"
                        style={{ backgroundColor: SHIFT_PALETTE[t].bgColor, borderColor: SHIFT_PALETTE[t].color }}
                      />
                      <span className="text-[11px] text-gray-500">{SHIFT_PALETTE[t].label}</span>
                    </span>
                  ))}
              </div>
            )}

            {/* Schedule Grid */}
            {scheduleView === 'einheiten' && planningUnits.length > 0 ? (
              <div className="space-y-3">
                {periodWeeks.map((week, weekIdx) => (
                  <div key={weekIdx}>
                    {periodWeeks.length > 1 && (
                      <p className="text-xs font-semibold text-gray-400 mb-1.5 pl-1">
                        Woche {weekIdx + 1} · {formatDateShort(toDateString(week[0]))} – {formatDateShort(toDateString(week[6]))}
                      </p>
                    )}
                    <Card padding="none" className="overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[700px]">
                          <thead>
                            <tr className="bg-navy">
                              <th className="text-left p-3 pl-4 text-white text-xs font-semibold w-36">Einheit</th>
                              {week.filter(d => isLocationWorkDay(d) && toDateString(d) >= periodStart && toDateString(d) <= periodEnd).map((day) => {
                                const dateStr = toDateString(day)
                                const isTodayDay = dateStr === toDateString(new Date())
                                const holiday = getPublicHolidayName(dateStr, location?.bundesland)
                                return (
                                  <th key={dateStr} className={`text-center p-3 text-xs font-semibold min-w-[90px] ${holiday ? 'bg-red-900/30' : ''} ${isTodayDay ? 'text-brand' : 'text-white'}`}>
                                    <div className="flex flex-col items-center">
                                      <span>{getDayName(dateStr, true)}</span>
                                      <span className={`text-lg font-bold ${isTodayDay ? 'text-brand' : holiday ? 'text-red-300' : 'text-white'}`}>{day.getDate()}</span>
                                      {holiday && <span className="text-[8px] text-red-300 font-bold uppercase tracking-wide truncate max-w-[80px]">{holiday}</span>}
                                    </div>
                                  </th>
                                )
                              })}
                            </tr>
                          </thead>
                          <tbody>
                            {planningUnits.map((unit, unitIdx) => (
                              <tr key={unit.id} className={unitIdx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                                <td className="p-3 pl-4">
                                  <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-lg bg-navy/10 flex items-center justify-center flex-shrink-0">
                                      <LayoutGrid size={12} className="text-navy" />
                                    </div>
                                    <div>
                                      <p className="text-xs font-semibold text-navy leading-tight">{unit.name}</p>
                                      <p className="text-[10px] text-gray-400">{unit.type}</p>
                                    </div>
                                  </div>
                                </td>
                                {week.filter(d => isLocationWorkDay(d) && toDateString(d) >= periodStart && toDateString(d) <= periodEnd).map((day) => {
                                  const dateStr = toDateString(day)
                                  const assigned = employees.filter(emp => {
                                    const a = getDisplayAssignment(emp.id, dateStr)
                                    return a?.gruppe === unit.name || a?.gruppe === unit.id
                                  })
                                  return (
                                    <td key={dateStr} className="p-1.5 align-top">
                                      {assigned.length === 0 ? (
                                        <div className="flex items-center justify-center h-12 text-xs text-gray-200">—</div>
                                      ) : (
                                        <div className="flex flex-col gap-1">
                                          {assigned.map(emp => {
                                            const a = getDisplayAssignment(emp.id, dateStr)!
                                            const Icon = dienstSymbol(a.shift.type)
                                            return (
                                              <div key={emp.id} className="rounded-lg px-2 py-1 flex flex-col gap-0.5" style={{ backgroundColor: a.shift.bgColor }}>
                                                <div className="flex items-center gap-1.5">
                                                  {a.isSubstitution && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />}
                                                  <Icon size={10} style={{ color: a.shift.color }} />
                                                  <span className="text-[10px] font-semibold truncate" style={{ color: a.shift.color }}>{emp.name.split(' ')[0]}</span>
                                                </div>
                                                {a.funktion && (
                                                  <span className="text-[8px] leading-tight truncate italic" style={{ color: a.shift.color, opacity: 0.65 }}>{a.funktion}</span>
                                                )}
                                              </div>
                                            )
                                          })}
                                        </div>
                                      )}
                                    </td>
                                  )
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </Card>
                  </div>
                ))}
              </div>
            ) : (
            <div className="space-y-3">
              {periodWeeks.map((week, weekIdx) => (
              <div key={weekIdx}>
                {periodWeeks.length > 1 && (
                  <p className="text-xs font-semibold text-gray-400 mb-1.5 pl-1">
                    Woche {weekIdx + 1} · {formatDateShort(toDateString(week[0]))} – {formatDateShort(toDateString(week[6]))}
                  </p>
                )}
                <Card padding="none" className="overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px]">
                      <thead>
                        <tr className="bg-navy">
                          <th className="text-left p-3 pl-4 text-white text-xs font-semibold w-36">Mitarbeiter</th>
                          {week.map((day, i) => {
                            const dateStr = toDateString(day)
                            // Fix 1b: use location-configured work days, not hardcoded i>=5
                            const isNonWorkDay = !isLocationWorkDay(day)
                            const isOutsidePeriod = dateStr < periodStart || dateStr > periodEnd
                            const hideCell = isNonWorkDay || isOutsidePeriod
                            const isTodayDay = dateStr === toDateString(new Date())
                            const isFriday = i === 4
                            const isMonday = i === 0
                            const holiday = !hideCell ? getPublicHolidayName(dateStr, location?.bundesland) : undefined
                            return (
                              <th key={dateStr} className={`text-center p-3 text-xs font-semibold min-w-[90px] ${holiday ? 'bg-red-900/30' : ''} ${hideCell ? 'text-gray-500 bg-navy/5' : isTodayDay ? 'text-brand' : (isFriday || isMonday) ? 'text-yellow-300' : 'text-white'}`}>
                                <div className="flex flex-col items-center">
                                  <span>{getDayName(dateStr, true)}</span>
                                  <span className={`text-lg font-bold ${isTodayDay ? 'text-brand' : hideCell ? 'text-gray-500' : holiday ? 'text-red-300' : 'text-white'}`}>{day.getDate()}</span>
                                  {!hideCell && holiday ? (
                                    <span className="text-[8px] text-red-300 font-bold uppercase tracking-wide truncate max-w-[80px]">{holiday}</span>
                                  ) : !hideCell && (isFriday || isMonday) ? (
                                    <span className="text-[8px] text-yellow-300 font-bold uppercase tracking-wide">
                                      {isFriday ? 'Freitag' : 'Montag'}
                                    </span>
                                  ) : null}
                                </div>
                              </th>
                            )
                          })}
                          <th className="text-center p-3 text-white text-xs font-semibold w-20">Std.</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const groups = new Map<string, Employee[]>()
                          for (const emp of visibleEmployees) {
                            const key = emp.gruppe || ''
                            if (!groups.has(key)) groups.set(key, [])
                            groups.get(key)!.push(emp)
                          }
                          const hasGroups = Array.from(groups.keys()).some(k => k !== '')
                          // §96: erst nach Etage, dann nach Gruppenname — nicht quer alphabetisch
                          const sortedKeys = Array.from(groups.keys()).sort((a, b) => {
                            const [ea, ga, na] = gruppenOrdnung.rang(a)
                            const [eb, gb, nb] = gruppenOrdnung.rang(b)
                            return ea - eb || ga - gb || na.localeCompare(nb, 'de')
                          })
                          let rowIdx = 0
                          let letzteEtageId: string | null | undefined = undefined
                          return sortedKeys.flatMap(groupKey => {
                            const groupEmps = groups.get(groupKey)!
                            const rows = []
                            // §96: Etagen-Überschrift, sobald eine neue Etage beginnt
                            const etage = gruppenOrdnung.etageOfKey(groupKey)
                            if (hasGroups && etage && etage.id !== letzteEtageId) {
                              letzteEtageId = etage.id
                              rows.push(
                                <tr key={`etage-${etage.id}`} className="bg-navy/90">
                                  <td colSpan={week.length + 2} className="px-4 py-1.5">
                                    <span className="text-[10px] font-bold text-white uppercase tracking-widest">
                                      {etage.name}
                                    </span>
                                  </td>
                                </tr>
                              )
                            }
                            if (hasGroups) {
                              rows.push(
                                <tr key={`group-${groupKey}`} className="bg-navy/5 border-t border-gray-100">
                                  <td colSpan={week.length + 2} className="px-4 py-1.5">
                                    <span className="text-[10px] font-bold text-navy/60 uppercase tracking-widest">
                                      {unitNameById.get(groupKey) ?? (groupKey || 'Ohne Bereich')}
                                    </span>
                                  </td>
                                </tr>
                              )
                            }
                            for (const emp of groupEmps) {
                              const empRowIdx = rowIdx++
                              const fd = fairnessData.find(f => f.employeeId === emp.id)
                              const hasIssues = fd && fd.issues.length > 0
                              rows.push(
                                <tr key={emp.id} className={empRowIdx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                                  <td className="p-3 pl-4">
                                    <div className="flex items-center gap-2">
                                      {hasIssues && (
                                        <span
                                          className="flex-shrink-0 cursor-help"
                                          title={`Fairness-Hinweis: ${fd!.issues.join(' · ')}`}
                                        >
                                          <AlertTriangle size={10} className="text-red-400" />
                                        </span>
                                      )}
                                      <div className="w-7 h-7 rounded-lg bg-navy flex items-center justify-center text-brand text-[10px] font-bold flex-shrink-0">
                                        {emp.name.split(' ').map(n => n[0]).join('')}
                                      </div>
                                      <div>
                                        <p className="text-xs font-semibold text-navy leading-tight">{emp.name.split(' ')[0]}</p>
                                        <p
                                          className="text-[10px] text-gray-400 underline decoration-dotted cursor-help"
                                          title={fd ? `Fairness-Punktzahl ${fd.fairnessScore}/100 – misst wie gleichmäßig Früh-, Spät- und Mitteldienste sowie Montag/Freitag-Sonderdienste in den letzten 4 Wochen verteilt wurden. Unter 60 = Handlungsbedarf.` : `Vertraglich ${emp.weeklyHours}h/Woche`}
                                        >
                                          {fd ? `Score ${fd.fairnessScore}` : `${emp.weeklyHours}h`}
                                        </p>
                                      </div>
                                    </div>
                                  </td>
                                  {week.map((day, i) => {
                                    const dateStr = toDateString(day)
                                    const assignment = getDisplayAssignment(emp.id, dateStr)
                                    /*
                                     * §227/§230 Zwei verschiedene Fälle, zwei Darstellungen.
                                     *
                                     * Steht kein Dienst, ist die Zelle die Fehlzeit selbst —
                                     * „Krank" mit den gutgeschriebenen Stunden (§227).
                                     *
                                     * Steht ein Dienst UND eine Fehlzeit, ist das der
                                     * gefährlichere Fall: Im Plan steht jemand, der nicht
                                     * kommt. §230 — eine Krankmeldung nimmt keinen
                                     * veröffentlichten Dienst von selbst aus dem Plan, und
                                     * das soll sie auch nicht. Aber die Leitung muss es
                                     * sehen, sonst hält sie die Schicht für besetzt.
                                     */
                                    const fehlzeitHeute = ausfallAmTag(emp.id, dateStr)
                                    const ausfall = assignment ? null : fehlzeitHeute
                                    const unbesetzt = assignment ? fehlzeitHeute : null
                                    // Fix 1b: hide cells outside location work days or period bounds
                                    const isNonWorkDay2 = !isLocationWorkDay(day)
                                    const isOutsidePeriod2 = dateStr < periodStart || dateStr > periodEnd
                                    const hideCell2 = isNonWorkDay2 || isOutsidePeriod2
                                    const Icon = assignment ? dienstSymbol(assignment.shift.type) : null
                                    // §96: klar unterscheidbare Farben je Dienstart
                                    const farbe = assignment ? displayColors(assignment.shift) : null
                                    return (
                                      <td key={dateStr} className={`p-1.5 text-center ${hideCell2 ? 'bg-gray-50/50' : ''}`}>
                                        {hideCell2 ? (
                                          <div className="flex items-center justify-center h-9"><span className="text-xs text-gray-200">—</span></div>
                                        ) : assignment && Icon ? (
                                          <div
                                            onClick={() => setManualPickerCell({ empId: emp.id, dateStr })}
                                            className="rounded-lg px-2 py-1.5 flex flex-col items-center gap-0.5 cursor-pointer hover:opacity-90 transition-opacity relative"
                                            style={{ backgroundColor: farbe!.bgColor }}
                                            title={[unitNameById.get(assignment.gruppe ?? '') ?? assignment.gruppe, assignment.role === 'Springer' ? 'Springer (außerhalb Stammgruppe)' : null, assignment.funktion, assignment.isSubstitution ? `Vertretung${assignment.substitutionFor ? `: ${assignment.substitutionFor}` : ''}` : null].filter(Boolean).join(' · ') || undefined}
                                          >
                                            {assignment.isSubstitution && (
                                              <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-amber-400" />
                                            )}
                                            {assignment.role === 'Springer' && (
                                              <span className="absolute top-0.5 left-0.5 text-[8px] font-bold leading-none text-purple-600 bg-purple-100 rounded px-0.5" title="Springer: außerhalb der Stammgruppe eingesetzt">S</span>
                                            )}
                                            <Icon size={12} style={{ color: farbe!.color }} />
                                            <span className="text-[10px] font-semibold" style={{ color: farbe!.color }}>{assignment.startTime}–{assignment.endTime}</span>
                                            {unbesetzt && (
                                              <span
                                                data-test="plan-unbesetzt"
                                                data-art={unbesetzt.art}
                                                className="text-[9px] font-bold leading-tight px-1 rounded bg-red-600 text-white"
                                                title={`${unbesetzt.text} — dieser Dienst ist im Plan noch besetzt. `
                                                  + 'Über „fällt aus" eine Vertretung suchen.'}
                                              >
                                                {unbesetzt.text.toUpperCase()} — nicht da
                                              </span>
                                            )}
                                            {assignment.gruppe && (
                                              <span className="text-[9px] leading-tight truncate max-w-full" style={{ color: farbe!.color, opacity: 0.8 }}>{unitNameById.get(assignment.gruppe) ?? assignment.gruppe}</span>
                                            )}
                                            {assignment.funktion && (
                                              <span className="text-[9px] leading-tight truncate max-w-full italic" style={{ color: assignment.shift.color, opacity: 0.6 }}>{assignment.funktion}</span>
                                            )}
                                            {(`${emp.id}|${dateStr}` in wishFulfillmentMap) && (
                                              <span className={`text-[9px] font-bold leading-none ${wishFulfillmentMap[`${emp.id}|${dateStr}`] ? 'text-green-500' : 'text-red-400'}`} title={wishFulfillmentMap[`${emp.id}|${dateStr}`] ? 'Wunsch erfüllt' : 'Wunsch nicht erfüllt'}>
                                                {wishFulfillmentMap[`${emp.id}|${dateStr}`] ? '✓' : '✕'}
                                              </span>
                                            )}
                                          </div>
                                        ) : ausfall ? (
                                          /*
                                           * §227 Eine Fehlzeit ist keine freie Zelle.
                                           *
                                           * Sie bekommt kein Zuweisen-Feld: Wer krank
                                           * ist, soll nicht aus Versehen einen Dienst
                                           * bekommen. Die Stunden stehen daneben, damit
                                           * die Spalte rechts nachvollziehbar bleibt.
                                           */
                                          <div
                                            data-test="plan-ausfall"
                                            data-art={ausfall.art}
                                            data-stunden={ausfall.stunden}
                                            className={`w-full flex flex-col items-center justify-center h-9 rounded-lg border ${
                                              ausfall.art === 'krank'
                                                ? 'bg-red-50 border-red-100'
                                                : ausfall.art === 'urlaub'
                                                  ? 'bg-amber-50 border-amber-100'
                                                  : 'bg-gray-50 border-gray-100'}`}
                                            title={`${ausfall.text} — ${ausfall.stunden.toFixed(1).replace('.', ',')} Std. gutgeschrieben`}
                                          >
                                            <span className={`text-[10px] font-bold leading-none ${
                                              ausfall.art === 'krank'
                                                ? 'text-red-600'
                                                : ausfall.art === 'urlaub'
                                                  ? 'text-amber-700'
                                                  : 'text-gray-500'}`}>
                                              {ausfall.text}
                                            </span>
                                            {ausfall.stunden > 0 && (
                                              <span className="text-[9px] leading-tight text-gray-400">
                                                {ausfall.stunden.toFixed(1).replace('.', ',')} Std.
                                              </span>
                                            )}
                                          </div>
                                        ) : (
                                          <button
                                            onClick={() => setManualPickerCell({ empId: emp.id, dateStr })}
                                            className="w-full flex items-center justify-center h-9 rounded-lg transition-colors hover:bg-gray-50 text-gray-200 hover:text-brand group relative"
                                            title="Schicht manuell zuweisen"
                                          >
                                            <span className="text-xs group-hover:hidden">—</span>
                                            <Plus size={14} className="hidden group-hover:block" />
                                            {wishFulfillmentMap[`${emp.id}|${dateStr}`] === true && (
                                              <span className="absolute top-0.5 right-0.5 text-[9px] font-bold text-green-500" title="Freiwunsch erfüllt">✓</span>
                                            )}
                                          </button>
                                        )}
                                      </td>
                                )
                              })}
                              <td className="p-2 text-center align-middle">
                                {(() => {
                                  const visibleDays = week.filter(d => {
                                    const ds = toDateString(d)
                                    return isLocationWorkDay(d) && ds >= periodStart && ds <= periodEnd
                                  })
                                  /*
                                   * §227 Ein Dienst zählt mit seiner Länge, ein
                                   * Ausfalltag mit den Stunden, die er gekostet hat.
                                   *
                                   * Die Reihenfolge ist wichtig: Stand für den Tag ein
                                   * Dienst, zählt NUR der. Sonst stünde eine
                                   * krankgemeldete Person, deren Dienst noch im Plan
                                   * steht, mit doppelten Stunden da.
                                   */
                                  const ist = visibleDays.reduce((sum, d) => {
                                    const ds = toDateString(d)
                                    const a = getDisplayAssignment(emp.id, ds)
                                    if (a) {
                                      return sum + calcShiftHours(a.startTime, a.endTime, planningRules.breakThresholdMinutes, planningRules.breakDeductionMinutes)
                                    }
                                    return sum + (ausfallAmTag(emp.id, ds)?.stunden ?? 0)
                                  }, 0)
                                  const soll = emp.weeklyHours
                                  const pct = soll > 0 ? ist / soll : 0
                                  return (
                                    <div
                                      data-test="plan-stunden"
                                      data-emp={emp.id}
                                      data-ist={ist.toFixed(1)}
                                      data-soll={soll}
                                      className="text-xs font-mono whitespace-nowrap leading-tight"
                                    >
                                      <span className={pct > 1.05 ? 'text-red-600 font-bold' : pct >= 0.9 ? 'text-green-600' : 'text-blue-500'}>
                                        {ist.toFixed(1)}
                                      </span>
                                      <span className="text-gray-400">/{soll}h</span>
                                    </div>
                                  )
                                })()}
                              </td>
                            </tr>
                          )
                            }
                            return rows
                          })
                        })()}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
              ))}
            </div>
            )}

            {/* AI Reasoning Panel */}
            {aiDone && (aiReasoning || solverDecisions.length > 0 || aiWarnings.length > 0) && (
              <div className="bg-purple-50 border border-purple-100 rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-purple-600" />
                  <p className="text-sm font-bold text-purple-800">Planungsbegründung</p>
                </div>
                {aiReasoning && (
                  <p className="text-sm text-purple-700">{aiReasoning}</p>
                )}
                {solverDecisions.length > 0 && (
                  <div className="space-y-1.5">
                    {solverDecisions.map((d, i) => (
                      <div key={i} className={`flex items-start gap-2 px-3 py-2 rounded-xl text-xs ${d.type === 'conflict' ? 'bg-red-50 text-red-700' : d.type === 'warning' ? 'bg-amber-50 text-amber-700' : 'bg-white text-gray-700'}`}>
                        {d.type === 'conflict' && <AlertTriangle size={12} className="flex-shrink-0 mt-0.5" />}
                        {d.type === 'warning' && <Info size={12} className="flex-shrink-0 mt-0.5" />}
                        {d.type === 'assignment' && <CheckCircle size={12} className="flex-shrink-0 mt-0.5 text-green-600" />}
                        <span>{d.message}</span>
                      </div>
                    ))}
                  </div>
                )}
                {aiWarnings.length > 0 && (
                  <div className="space-y-1">
                    {aiWarnings.map((w, i) => (
                      <p key={i} className="text-xs text-amber-700 flex items-start gap-1.5">
                        <AlertTriangle size={11} className="flex-shrink-0 mt-0.5" /> {w}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {surchargeEstimate && surchargeEstimate.length > 0 && user?.role === 'company' && (
              <div className="mt-3 bg-amber-50 border border-amber-200 rounded-xl p-3">
                <p className="text-xs font-semibold text-amber-700 mb-2">Geschätzte Zuschläge (aus Dienstplan)</p>
                <div className="space-y-1">
                  {surchargeEstimate.map(row => (
                    <div key={row.employeeId} className="flex justify-between text-xs">
                      <span className="text-gray-700">{row.employeeName}</span>
                      <span className="font-mono text-emerald-700">
                        {row.totalEuros > 0
                          ? new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(row.totalEuros)
                          : '–'}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-amber-600 mt-1.5">Schätzung basierend auf geplanten Schichten. Exakte Berechnung nach Zeiterfassung.</p>
              </div>
            )}

            {aiDone && fallback && (
              <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle size={16} className="text-orange-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm font-semibold text-orange-800">{fallback.message}</p>
                </div>
                {fallbackHandled ? (
                  <p className="text-xs text-orange-700 flex items-center gap-1.5">
                    <CheckCircle size={13} />Vertretungsanfrage wurde erstellt.
                  </p>
                ) : (
                  <div className="flex gap-2">
                    <Button size="sm" loading={fallbackLoading} onClick={handleCreateSubstitution} className="gap-1.5 bg-orange-600 hover:bg-orange-700 text-white focus:ring-orange-500">
                      Ja, Vertretungsanfrage erstellen
                    </Button>
                    <Button variant="ghost" size="sm" onClick={handleSkipSubstitution} className="border border-orange-200 text-orange-700 hover:bg-orange-100">
                      Nein, danke
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Shift legend */}
            <div className="flex flex-wrap gap-2">
              {locationShifts.map(shift => {
                const Icon = dienstSymbol(shift.type)
                return (
                  <div key={shift.id} className="flex items-center gap-2 px-3 py-1.5 rounded-xl" style={{ backgroundColor: shift.bgColor }}>
                    <Icon size={13} style={{ color: shift.color }} />
                    <span className="text-xs font-semibold" style={{ color: shift.color }}>{shift.name} {shift.startTime}–{shift.endTime}</span>
                  </div>
                )
              })}
              <div
                className="flex items-center gap-1.5 px-3 py-1.5 bg-yellow-50 rounded-xl cursor-help"
                title="Montag und Freitag gelten als Sondertage: Frühdienst am Montag und Spätdienst am Freitag werden in der Fairness-Engine besonders streng begrenzt, damit niemand diese unpopulären Dienste überdurchschnittlich oft bekommt."
              >
                <div className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
                <span className="text-xs text-yellow-700 font-medium">Gelbe Spalten = Montag/Freitag (Sondertage) – begrenzte Häufigkeit pro Mitarbeiter, siehe Fairness-Tab</span>
              </div>
            </div>
          </>
        )}

        {/* ── FAIRNESS TAB ─────────────────────────────────────── */}
        {tab === 'fairness' && (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex gap-3">
              <Info size={18} className="text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-blue-800">Fairness-Analyse der letzten 4 Wochen</p>
                <p className="text-xs text-blue-700 mt-0.5">
                  Zeigt wie gleichmäßig Früh-, Spät- und Mitteldienste verteilt sind, inkl. Sondertage (Freitag, Montag). Score unter 60 = Handlungsbedarf.
                </p>
              </div>
            </div>
            <FairnessReport data={fairnessData} />
          </div>
        )}

        {/* ── WISHES TAB ───────────────────────────────────────── */}
        {tab === 'wishes' && (
          <div className="space-y-4">
            {wishConflicts.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle size={18} className="text-red-500" />
                  <p className="font-bold text-red-700 text-sm">{wishConflicts.length} Wunsch-Konflikte aufgetreten</p>
                </div>
                <div className="space-y-3">
                  {wishConflicts.map(({ key, wishes, resolution }) => (
                    <div key={key} className="bg-white rounded-xl p-3">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <p className="text-xs font-bold text-navy">
                            {wishes[0].preferredShiftType === 'early' ? 'Frühdienst' : wishes[0].preferredShiftType === 'late' ? 'Spätdienst' : 'Mitteldienst'} am {wishes[0].date}
                          </p>
                          <p className="text-xs text-gray-500">{wishes.length} Personen wollten diesen Dienst</p>
                        </div>
                        <Badge variant="success">Gelöst: {resolution.winnerName.split(' ')[0]}</Badge>
                      </div>
                      {resolution.losers.map(loser => (
                        <div key={loser.id} className="mt-2 p-2 bg-red-50 rounded-lg">
                          <p className="text-xs text-red-700">
                            <span className="font-semibold">{loser.name.split(' ')[0]}</span> nicht erfüllt: {loser.reason}
                          </p>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Card padding="sm">
              <p className="text-sm font-bold text-navy mb-3">Alle Dienstwünsche ({wishSubmissions.length})</p>
              <div className="space-y-2">
                {wishSubmissions.map(w => (
                  <div key={w.id} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50">
                    <div className="w-8 h-8 rounded-full bg-navy flex items-center justify-center text-brand text-xs font-bold flex-shrink-0">
                      {w.employeeName.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-navy">{w.employeeName}</p>
                        {/*
                          §293 Entscheidung UND Ergebnis, getrennt. Vorher
                          stand hier nur das Ergebnis — und weil der
                          Zwischenschritt „approved" in dasselbe Feld
                          schrieb, las die Leitung bei jedem entschiedenen
                          Wunsch „Ausstehend".
                        */}
                        <div className="flex items-center gap-1.5">
                          {(w.entscheidung ?? 'offen') === 'genehmigt' && (
                            <Badge variant="success">Genehmigt · fest</Badge>
                          )}
                          {(w.entscheidung ?? 'offen') === 'abgelehnt' && (
                            <Badge variant="danger">Abgelehnt</Badge>
                          )}
                          {(w.entscheidung ?? 'offen') === 'offen' && (
                            <Badge variant="warning">Offen</Badge>
                          )}
                          {w.entscheidung !== 'abgelehnt' && w.status !== 'pending' && (
                            <Badge variant={w.status === 'fulfilled' ? 'success' : 'danger'}>
                              {w.status === 'fulfilled' ? 'im Plan' : 'nicht im Plan'}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-gray-500">
                        {/* §293 Der Wortlaut aus einer Quelle — „frei" stand
                            hier sonst als „Mitteldienst", und ein Zeitraum
                            als sein erster Tag. */}
                        {wunschText(w.preferredShiftType, locationShifts)} · {wunschtageText(w)}
                        {w.reason && ` · ${w.reason}`}
                      </p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${w.importance === 'urgent' ? 'bg-red-100 text-red-600' : w.importance === 'important' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-500'}`}>
                          {w.importance === 'urgent' ? 'Dringend' : w.importance === 'important' ? 'Wichtig' : 'Normal'}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {new Date(w.submittedAt).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {/*
                          §293 Entscheiden geht auch hier und nicht nur
                          unmittelbar vor dem Planen: Wer die Wünsche
                          durchgeht, soll sie durchgehen können.
                        */}
                        {(w.entscheidung ?? 'offen') !== 'genehmigt' && (
                          <button
                            onClick={() => wunschBescheiden(w.id, 'genehmigt')}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-600 text-white hover:bg-teal-700"
                          >
                            Genehmigen
                          </button>
                        )}
                        {(w.entscheidung ?? 'offen') !== 'abgelehnt' && (
                          <button
                            onClick={() => wunschBescheiden(w.id, 'abgelehnt')}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-gray-300 text-gray-600 hover:bg-gray-100"
                          >
                            Ablehnen
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <div className="bg-purple-50 border border-purple-100 rounded-2xl p-4 flex gap-3">
              <Scale size={18} className="text-purple-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-purple-800">So entscheidet der Planungslauf bei Konflikten</p>
                <ol className="text-xs text-purple-700 mt-1 space-y-1 list-decimal list-inside">
                  <li>Höchste Dringlichkeit gewinnt (Dringend &gt; Wichtig &gt; Normal)</li>
                  <li>Wer diese Schichtart seltener hatte (Fairness-Schuld)</li>
                  <li>Frühere Einreichzeit gewinnt bei Gleichstand</li>
                  <li>Verlierer wird benachrichtigt + Grund mitgeteilt</li>
                </ol>
              </div>
            </div>
          </div>
        )}

        {/* ── §36 DIAGNOSE TAB ─────────────────────────────────── */}
        {tab === 'diagnose' && (
          <div className="space-y-4">
            <Card>
              <div className="flex items-start gap-3">
                <AlertTriangle size={22} className="text-red-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-bold text-red-700 text-base">Planung fehlgeschlagen</p>
                  {aiErrorCode && (
                    <p className="text-xs text-gray-400 font-mono mt-0.5">{aiErrorCode}</p>
                  )}
                  {aiError && (
                    <p className="text-sm text-red-600 mt-2 leading-relaxed">{aiError}</p>
                  )}
                </div>
              </div>
            </Card>

            {/* Mögliche Ursachen */}
            <Card>
              <p className="text-sm font-bold text-navy mb-3">Häufige Ursachen für &quot;Kein gültiger Plan&quot;</p>
              <div className="space-y-2">
                {[
                  { icon: CalendarOff, title: 'Zu viele Abwesenheiten', desc: 'Alle oder fast alle Mitarbeiter haben für denselben Zeitraum Urlaub oder sind abwesend beantragt.' },
                  { icon: Users, title: 'Zu wenige Mitarbeiter', desc: 'Die Mindestbesetzung aller Schichten kann mit den verfügbaren Mitarbeitern nicht erreicht werden.' },
                  { icon: AlertTriangle, title: 'Zu strenge Regeln', desc: 'Die Kombination aus max. Wochenstunden, Ruhezeiten und Folgetage-Limit lässt keine gültige Zuteilung zu.' },
                  { icon: Briefcase, title: 'Keine Schichten konfiguriert', desc: 'Für diesen Standort sind noch keine Dienste eingerichtet. Das Onboarding muss abgeschlossen werden.' },
                ].map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                    <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
                      <Icon size={14} className="text-red-600" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-navy">{title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Lösungsvorschläge */}
            <Card>
              <p className="text-sm font-bold text-navy mb-3">Mögliche Lösungen</p>
              <ol className="text-xs text-gray-600 space-y-2 list-decimal list-inside">
                <li>Urlaubsanträge für den Zeitraum prüfen und ggf. ablehnen oder verschieben</li>
                <li>Planungsregeln (Max. Wochenstunden, Ruhezeit) vorübergehend lockern</li>
                <li>Einen kürzeren Planungszeitraum wählen</li>
                <li>Mindestbesetzung der Schichten reduzieren</li>
                <li>Weitere Mitarbeiter hinzufügen oder deren Verfügbarkeit anpassen</li>
              </ol>
              <div className="mt-4 flex gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  className="border border-gray-200"
                  onClick={() => { setTab('plan'); setAiError(null); setAiErrorCode(null) }}
                >
                  Zurück zum Plan
                </Button>
                <Button
                  size="sm"
                  onClick={() => { setTab('plan'); setAiError(null); setAiErrorCode(null); setShowPlanPanel(true) }}
                >
                  Erneut versuchen
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Planungschat Modal */}
      <SchedulePlanningChat
        key={`${weekStart}_${weekEnd}`}
        open={planningChatOpen}
        onClose={() => setPlanningChatOpen(false)}
        onSave={savePlanningChatNotes}
        locationId={locationId}
        periodLabel={`${formatDateShort(weekStart)} – ${formatDateShort(weekEnd)}`}
      />

      {/* Dienstplan-Editier-Chat Modal */}
      <ScheduleEditChat
        key={`edit_${periodStart}_${periodEnd}`}
        open={editChatOpen}
        onClose={() => setEditChatOpen(false)}
        onApply={handleApplyScheduleEdits}
        onReplan={handleReplanAfterChat}
        locationId={locationId ?? ''}
        periodLabel={periodMode === 'month' ? `${MONTH_NAMES[currentDate.getMonth()]} ${currentDate.getFullYear()}` : `${formatDateShort(periodStart)} – ${formatDateShort(periodEnd)}`}
        periodStart={periodStart}
        periodEnd={periodEnd}
        employees={editChatEmployees}
        shifts={editChatShifts}
        entries={editChatEntries}
      />

      {/*
        §202 Statt „Planungsregeln": Was die Leitung an ihren Gruppen im
        Alltag einstellt. Basiswerte und Mindestbesetzung je Dienst bringt das
        Regelpaket mit; sie hier zu ändern hieße, am Paket vorbeizuplanen.
      */}
      <Modal open={gruppenOpen} onClose={() => setGruppenOpen(false)} title="Gruppen im Alltag" size="md">
        {locationId && <GruppenImAlltag locationId={locationId} />}
      </Modal>

      {/* Explain Assignment Modal */}
      <Modal open={!!explainEntry} onClose={() => setExplainEntry(null)} title="Zuweisung" size="sm">
        {explainEntry && (
          <div className="space-y-3">
            <div className="text-sm text-gray-700">
              <span className="font-semibold">{explainEntry.employeeName}</span> · {explainEntry.shiftName} · {formatDateShort(explainEntry.dateStr)}
            </div>
            {(explainEntry.gruppe || explainEntry.funktion || explainEntry.isSubstitution) && (
              <div className="flex flex-wrap gap-1.5">
                {explainEntry.gruppe && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-navy/10 text-xs font-medium text-navy">{explainEntry.gruppe}</span>
                )}
                {explainEntry.funktion && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-brand/10 text-xs font-medium text-brand">{explainEntry.funktion}</span>
                )}
                {explainEntry.isSubstitution && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-xs font-medium text-amber-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    {explainEntry.substitutionFor ? `Vertretung: ${explainEntry.substitutionFor}` : 'Vertretung'}
                  </span>
                )}
              </div>
            )}
            {explainEntry.taskBlocks && explainEntry.taskBlocks.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-1.5">Aufgabenplan</p>
                <div className="space-y-1">
                  {explainEntry.taskBlocks.map((block, i) => (
                    <div key={i} className="flex items-start gap-2.5 p-2 rounded-lg bg-gray-50 border border-gray-100">
                      <span className="text-xs font-mono text-gray-400 flex-shrink-0">{block.start}–{block.end}</span>
                      <span className="text-xs text-navy">{block.aufgabe}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1">Planungsbegründung</p>
              <p className="text-sm text-gray-600 leading-relaxed">
                {explainEntry.reason ?? 'Für diese Zuweisung liegt keine gespeicherte Planungsbegründung vor (z. B. weil sie manuell erstellt oder bearbeitet wurde).'}
              </p>
            </div>
            {/* §39: show relevant violations for this employee/date from bewertung */}
            {planBewertung !== null && (() => {
              const relevant = planBewertung.verletzungen
                .filter(v => v.betrifft?.includes(explainEntry.employeeId) || v.betrifft?.includes(explainEntry.dateStr))
              if (relevant.length === 0) return null
              return (
                <div>
                  <p className="text-xs font-semibold text-gray-500 mb-1">Hinweise für diese Zuweisung</p>
                  <div className="space-y-1.5">
                    {relevant.map((v, i) => (
                      <div key={i} className={`flex items-start gap-2 text-xs px-2.5 py-1.5 rounded-lg ${v.schwere === 'kritisch' ? 'bg-red-50 text-red-700' : v.schwere === 'hoch' ? 'bg-amber-50 text-amber-700' : 'bg-gray-50 text-gray-600'}`}>
                        <AlertTriangle size={11} className="flex-shrink-0 mt-0.5" />
                        <span>{v.beschreibung}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })()}
            <div className="pt-1 border-t border-gray-100 flex justify-between items-center">
              <button
                onClick={() => setManualPickerCell({ empId: explainEntry.employeeId, dateStr: explainEntry.dateStr })}
                className="text-xs text-brand font-semibold hover:underline"
              >
                Schicht ändern
              </button>
              <button
                onClick={() => handleManualRemove(explainEntry.employeeId, explainEntry.dateStr)}
                className="flex items-center gap-1 text-xs text-red-500 font-semibold hover:text-red-700"
              >
                <Trash2 size={12} /> Entfernen
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Planungslauf Panel Modal */}
      <Modal open={showPlanPanel} onClose={() => setShowPlanPanel(false)} title="Vor dem Planungslauf" size="md">
        {locationId && (
          <PlanungslaufPanel
            locationId={locationId}
            onConfirm={handlePlanConfirm}
            onCancel={() => setShowPlanPanel(false)}
          />
        )}
      </Modal>

      {/*
        §281 Der Zwischenschritt: offene Dienstwünsche entscheiden, bevor
        gerechnet wird. Vorher gab es dafür nur einen Reiter mit einer
        kleinen Zahl — und den sieht niemand, der gerade auf „Plan erstellen"
        gedrückt hat.
      */}
      <Modal
        open={!!wunschFrage}
        onClose={() => setWunschFrage(null)}
        title={offeneWuensche.length === 1 ? 'Ein offener Dienstwunsch' : `${offeneWuensche.length} offene Dienstwünsche`}
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            In diesem Zeitraum liegen Wünsche vor, über die noch niemand
            entschieden hat. Was du hier festlegst, gilt auch für spätere
            Pläne — und der Mitarbeiter sieht es in seiner App.
          </p>
          {/*
            §293 Der entscheidende Satz, und er steht hier, weil er die
            Bedeutung des Knopfes verändert: Berücksichtigen heißt jetzt
            FEST. Vorher war ein genehmigter Wunsch für den Rechendienst
            dasselbe wie ein offener — eine Vorliebe, die gegen Stundenziel
            und Besetzung regelmäßig verlor. Wer das nicht weiß, genehmigt
            zehn Wünsche und wundert sich, dass drei im Plan stehen.
          */}
          <div className="rounded-xl bg-teal-50 border border-teal-200 p-3">
            <p className="text-xs text-teal-900">
              <span className="font-semibold">Berücksichtigte Wünsche werden fest eingeplant.</span>{' '}
              Der Dienstplan wird um sie herum gebaut. Lässt ein Wunsch sich
              trotzdem nicht halten — etwa wegen Ruhezeit oder weil zwei
              Personen denselben Platz wollen —, steht das hinterher in der
              Begründung des Plans.
            </p>
          </div>

          <div className="space-y-2">
            {offeneWuensche.map(w => {
              const passend = istWunschFrei(w.preferredShiftType)
                || !!wunschSchicht(w.preferredShiftType, locationShifts)
              const gewaehlt = wunschWahl[w.id] ?? true
              return (
                <div key={w.id} className="rounded-xl border border-gray-200 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-navy text-sm">{w.employeeName}</p>
                      <p className="text-sm text-gray-600">
                        {/*
                          §293 Der Zeitraum statt nur des ersten Tages. Ein
                          Wunsch über zwei Wochen sah hier aus wie ein
                          einzelner Tag — die Leitung genehmigte also etwas
                          anderes, als sie gelesen hat.
                        */}
                        {wunschtageText(w)} · {wunschText(w.preferredShiftType, locationShifts)}
                        {w.importance !== 'normal' && (
                          <span className="ml-1 text-amber-700 font-semibold">
                            ({w.importance === 'urgent' ? 'dringend' : 'wichtig'})
                          </span>
                        )}
                      </p>
                      {w.reason && <p className="text-xs text-gray-500 mt-0.5">{w.reason}</p>}
                      {/*
                        Ein Wunsch nach einem Dienst, den dieser Standort gar
                        nicht führt, lässt sich nicht erfüllen. Das wird
                        gesagt, statt ihn stumm durchlaufen zu lassen.
                      */}
                      {!passend && (
                        <p className="text-xs text-red-600 mt-1 font-medium">
                          Diesen Dienst gibt es an diesem Standort nicht — er kann nicht vergeben werden.
                        </p>
                      )}
                      {/*
                        §293 Ein Zeitraum kann über den geplanten hinausragen.
                        Dann wird hier entschieden, was in diesen Plan fällt —
                        der Rest gilt für den nächsten. Das muss dastehen,
                        sonst sieht die Entscheidung größer aus, als sie ist.
                      */}
                      {(() => {
                        const ganz = wunschTage(w).length
                        const drin = wunschTage(w, { von: solverFrom, bis: solverTo }).length
                        if (ganz <= drin) return null
                        return (
                          <p className="text-xs text-gray-500 mt-1">
                            {drin} von {ganz} Tagen liegen in diesem Zeitraum.
                            Die Entscheidung gilt für den ganzen Wunsch.
                          </p>
                        )
                      })()}
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        onClick={() => setWunschWahl(v => ({ ...v, [w.id]: true }))}
                        disabled={!passend}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          gewaehlt && passend ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        } ${!passend ? 'opacity-40' : ''}`}
                      >
                        Berücksichtigen
                      </button>
                      <button
                        onClick={() => setWunschWahl(v => ({ ...v, [w.id]: false }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          !gewaehlt || !passend ? 'bg-navy text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        Ablehnen
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="flex gap-2 pt-1">
            <Button variant="ghost" onClick={() => setWunschFrage(null)} className="flex-1">
              Zurück
            </Button>
            <Button
              onClick={wuenscheEntscheidenUndPlanen}
              disabled={wunschSpeichert}
              className="flex-1 gap-2"
            >
              {wunschSpeichert ? <Loader size={14} className="animate-spin" /> : <Sparkles size={14} />}
              Entscheiden und planen
            </Button>
          </div>
        </div>
      </Modal>

      {/* Manual Shift Picker Modal */}
      {/* §101 Dienstausfall */}
      <AusfallDialog
        daten={ausfall}
        kollegen={employees
          .filter(e => e.locationId === locationId)
          .map(e => ({ id: e.id, name: e.name, gruppe: e.gruppe }))}
        onClose={() => setAusfall(null)}
        onErledigt={() => {
          if (!locationId) return
          fetch(`/api/schedule-entries?locationId=${locationId}`)
            .then(r => r.json()).then(d => setSCHEDULE_ENTRIES(d.entries ?? []))
            .catch(() => {})
        }}
      />

      <Modal open={!!manualPickerCell} onClose={() => { setManualPickerCell(null); setCustomTimeShiftId(''); setCustomStartTime(''); setCustomEndTime('') }} title="Schicht bearbeiten" size="sm">
        {manualPickerCell && (() => {
          const pickerEmp = employees.find(e => e.id === manualPickerCell.empId)
          const currentAssignment = getDisplayAssignment(manualPickerCell.empId, manualPickerCell.dateStr)
          const reason = getDisplayReason(manualPickerCell.empId, manualPickerCell.dateStr)
          return (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  <span className="font-semibold">{pickerEmp?.name}</span> · {formatDateShort(manualPickerCell.dateStr)}
                </p>
                {currentAssignment && (
                  <div className="flex items-center gap-3">
                    {/* §101 Ausfall: Dienst raus aus dem Plan UND Kollegen fragen */}
                    <button
                      onClick={() => {
                        if (!locationId) return
                        setAusfall({
                          locationId,
                          date: manualPickerCell.dateStr,
                          startTime: currentAssignment.startTime,
                          endTime: currentAssignment.endTime,
                          shiftId: currentAssignment.shift.id,
                          shiftName: currentAssignment.shift.name,
                          originalEmployeeId: manualPickerCell.empId,
                          originalEmployeeName: pickerEmp?.name,
                        })
                        setManualPickerCell(null)
                      }}
                      className="flex items-center gap-1 text-xs text-amber-600 font-semibold hover:text-amber-700 transition-colors"
                    >
                      <AlertTriangle size={12} /> Fällt aus
                    </button>
                    <button
                      onClick={() => handleManualRemove(manualPickerCell.empId, manualPickerCell.dateStr)}
                      className="flex items-center gap-1 text-xs text-red-500 font-semibold hover:text-red-700 transition-colors"
                    >
                      <X size={12} /> Dienst entfernen
                    </button>
                  </div>
                )}
              </div>

              {locationShifts.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">Keine Schichten für diesen Standort angelegt.</p>
              ) : (
                <div className="space-y-2">
                  {locationShifts.map(shift => {
                    const Icon = dienstSymbol(shift.type)
                    const isActive = currentAssignment?.shift.id === shift.id && !customTimeShiftId
                    return (
                      <button
                        key={shift.id}
                        onClick={() => handleManualAssign(manualPickerCell.empId, manualPickerCell.dateStr, shift.id)}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-left ${isActive ? 'border-navy bg-navy/5' : 'border-gray-100 hover:border-gray-300 hover:bg-gray-50'}`}
                      >
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: shift.bgColor }}>
                          <Icon size={14} style={{ color: shift.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-navy">{shift.name}</p>
                          <p className="text-xs text-gray-500">{shift.startTime} – {shift.endTime}</p>
                        </div>
                        {isActive && <CheckCircle size={14} className="text-navy flex-shrink-0" />}
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Custom time section */}
              <div className="border-t border-gray-100 pt-3">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Individuelle Zeit</p>
                <div className="space-y-2">
                  <select
                    value={customTimeShiftId}
                    onChange={e => {
                      setCustomTimeShiftId(e.target.value)
                      const s = locationShifts.find(s => s.id === e.target.value)
                      if (s) { setCustomStartTime(s.startTime); setCustomEndTime(s.endTime) }
                    }}
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-navy/20"
                  >
                    <option value="">Schichttyp wählen…</option>
                    {locationShifts.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                  {customTimeShiftId && (
                    <div className="flex gap-2 items-center">
                      <input
                        type="time"
                        value={customStartTime}
                        onChange={e => setCustomStartTime(e.target.value)}
                        className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-navy/20"
                      />
                      <span className="text-gray-400 text-xs">–</span>
                      <input
                        type="time"
                        value={customEndTime}
                        onChange={e => setCustomEndTime(e.target.value)}
                        className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-navy/20"
                      />
                      <button
                        disabled={!customStartTime || !customEndTime}
                        onClick={() => handleManualAssign(manualPickerCell.empId, manualPickerCell.dateStr, customTimeShiftId, customStartTime, customEndTime)}
                        className="px-3 py-2 rounded-lg bg-navy text-white text-xs font-semibold disabled:opacity-40 hover:bg-navy/80 transition-colors"
                      >
                        OK
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {reason && (
                <p className="text-xs text-gray-400 bg-gray-50 rounded-lg px-3 py-2 italic">{reason}</p>
              )}
            </div>
          )
        })()}
      </Modal>
    </>
  )
}
