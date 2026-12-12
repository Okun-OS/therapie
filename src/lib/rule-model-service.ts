import { prisma } from '@/lib/prisma'
import { getLocationModel } from '@/lib/company-model-service'
import { compileRuleSet } from '@/lib/rule-compiler'
import { pruefeTagesmuster } from '@/lib/tagesmuster'
import type { CanonicalRule, CanonicalRuleSet } from '@/lib/rule-dsl'
import type {
  PlanningRuleModel,
  PlanungsMitarbeiter,
  PlanungsWunsch,
  SchichtTyp,
  HarteRegel,
  WeicheRegel,
  PlanungsEinheit,
  SchichtDefinition,
  FairnessKonfig,
  CustomConstraintEntry,
} from '@/lib/company-model-types'
import { letzterDienst } from './belastung'
import { wunschSchicht, istWunschFrei } from './wunsch-zuordnung'
import { wunschTage, wunschtageText } from './wunschtage'
import { bedarfFuerDenDienstplan } from './kita/personalbedarf'

const DAY_NAME_TO_DOW: Record<string, number> = {
  Mo: 1, Di: 2, Mi: 3, Do: 4, Fr: 5, Sa: 6, So: 0,
}

/**
 * §183 Welche Wochentage ein Betriebstyp überhaupt geöffnet hat.
 *
 * Exportiert, weil das Einlesen der Belegschaft dieselbe Antwort braucht:
 * „fünf Arbeitstage, freitags frei" ist in einem Montag-bis-Freitag-Betrieb
 * unmöglich, und das soll beim Eintragen auffallen, nicht beim ersten Plan.
 */
export const BETRIEBSTYP_ARBEITSTAGE: Record<string, string[]> = {
  mon_fri:      ['Mo', 'Di', 'Mi', 'Do', 'Fr'],
  mon_sat:      ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
  '7_tage':     ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
  '24_7':       ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
  schichtbetrieb: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
}

function getWorkdays(von: string, bis: string, arbeitstage: string[]): string[] {
  const dows = new Set(
    arbeitstage.map(d => DAY_NAME_TO_DOW[d]).filter((n): n is number => n !== undefined),
  )
  const days: string[] = []
  // Parse as local midnight to avoid UTC-offset day-of-week mismatch
  const [sy, sm, sd] = von.split('-').map(Number)
  const [ey, em, ed] = bis.split('-').map(Number)
  const start = new Date(sy, sm - 1, sd)
  const end   = new Date(ey, em - 1, ed)
  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (dows.has(d.getDay())) {
      // Emit as YYYY-MM-DD using local date components to stay consistent
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      days.push(`${y}-${m}-${day}`)
    }
  }
  return days
}

// §80: the shift's explicit DB type is the source of truth for the time
// anchor (frueh = start fixed, everything else = end fixed). Guessing from the
// name broke shifts like "Tagdienst 40h (7:00)" — a fixed START that was
// treated as end-anchored. Name parsing stays only as a fallback for legacy
// rows created before the type was set explicitly.
const DB_TYPE_TO_SCHICHT_TYP: Record<string, SchichtTyp> = {
  early: 'frueh',
  late: 'spaet',
  night: 'nacht',
  mid: 'mittel',
}

function toSchichtTyp(schichtName: string): SchichtTyp {
  const n = schichtName.toLowerCase()
  if (n.includes('früh') || n.includes('frueh') || n.includes('morgen')) return 'frueh'
  if (n.includes('spät') || n.includes('spaet') || n.includes('abend')) return 'spaet'
  if (n.includes('nacht')) return 'nacht'
  if (n.includes('bereitschaft') && n.includes('ruf')) return 'rufbereitschaft'
  if (n.includes('bereitschaft')) return 'bereitschaft'
  if (n.includes('sonder')) return 'sonderdienst'
  return 'mittel'
}

export async function buildRuleModel(
  locationId: string,
  customerId: string,
  von: string,
  bis: string,
  sessionId: string,
  kontext?: string,
  vorherigeBewertung?: string,
  overtimeDecisions?: Record<string, 'reduce' | 'normal' | 'compensate'>,
  existingSchedule?: Array<{ mitarbeiterId: string; datum: string; schichtId: string }>,
  frozenDates?: string[],
): Promise<PlanningRuleModel> {
  // Fetch the per-location model to resolve which days to plan.
  // Falls back gracefully to defaults when no LocationModel has been generated yet.
  const locationModel = await getLocationModel(locationId)
  // §126 Das Regelpaket haengt am Standort — von OKUN programmierte
  // Dienstplanlogik, die im Rechendienst liegt und nicht in der Datenbank.
  const standortDaten = await prisma.location.findUnique({
    where: { id: locationId },
    select: { rulePackId: true },
  })
  const betriebsTyp = locationModel?.betriebsTyp ?? 'mon_fri'
  const modelArbeitstage = locationModel?.schichtmodell?.arbeitstage ?? []
  // Explicit arbeitstage array wins; fall back to betriebsTyp-derived days
  const effectiveArbeitstage = modelArbeitstage.length > 0
    ? modelArbeitstage
    : (BETRIEBSTYP_ARBEITSTAGE[betriebsTyp] ?? ['Mo', 'Di', 'Mi', 'Do', 'Fr'])
  const arbeitstage = getWorkdays(von, bis, effectiveArbeitstage)

  const [
    planningRules,
    dbShifts,
    employees,
    vacationRequests,
    absences,
    wishes,
    recentEntries,
    employeeRequests,
    futureRequests,
    activeCustomConstraints,
  ] = await Promise.all([
    prisma.locationPlanningRules.findUnique({ where: { locationId } }),
    prisma.shift.findMany({ where: { locationId } }),
    prisma.employee.findMany({ where: { locationId, active: true } }),
    prisma.vacationRequest.findMany({
      where: {
        locationId,
        status: 'approved',
        OR: arbeitstage.map(d => ({ startDate: { lte: d }, endDate: { gte: d } })),
      },
    }),
    prisma.absence.findMany({
      where: {
        locationId,
        OR: arbeitstage.map(d => ({ startDate: { lte: d }, endDate: { gte: d } })),
      },
    }),
    /*
     * §293 Dienstwünsche, die in den geplanten Zeitraum fallen.
     *
     * HIER STAND: `date: { in: arbeitstage }, status: { in: ['pending',
     * 'approved'] }`. Drei Fehler in zwei Zeilen:
     *
     *   1. `date: { in: arbeitstage }` trifft nur Wünsche, deren ERSTER Tag
     *      ein Planungstag ist. Ein Wunsch vom 1. bis 15. mit Beginn an einem
     *      Sonntag wurde komplett übergangen — und zwar lautlos.
     *   2. `status` trug zugleich das ERGEBNIS im Plan. Sobald ein Plan
     *      gespeichert war, stand dort „fulfilled", und „fulfilled" ist in
     *      dieser Liste nicht enthalten: Eine Genehmigung hielt genau einen
     *      Planungslauf, danach war der Wunsch weg.
     *   3. „approved" hat es in `status` nie gegeben (`WishStatus` kennt es
     *      nicht). Die Zeile las also nach einem Wert, den niemand schreibt.
     *
     * Jetzt entscheidet allein `entscheidung`, und der Zeitraum wird über die
     * Überlappung geprüft: Wunsch beginnt vor dem Ende UND endet nach dem
     * Beginn des geplanten Zeitraums.
     */
    prisma.wishSubmission.findMany({
      where: {
        locationId,
        entscheidung: { not: 'abgelehnt' },
        date: { lte: bis },
        OR: [
          { dateTo: null, date: { gte: von } },
          { dateTo: { gte: von } },
        ],
      },
    }),
    prisma.scheduleEntry.findMany({
      where: {
        locationId,
        date: {
          gte: new Date(new Date(von).getTime() - 35 * 86400000).toISOString().slice(0, 10),
          lt: von,
        },
      },
      orderBy: { date: 'desc' },
    }),
    prisma.employeeRequest.findMany({
      where: {
        locationId,
        status: 'approved',
        type: { in: ['vacation', 'absence', 'day_off_wish', 'shift_wish'] },
        OR: [
          ...arbeitstage.map(d => ({ date: d })),
          ...arbeitstage.map(d => ({ dateFrom: { lte: d }, dateTo: { gte: d } })),
        ],
      },
    }),
    // §15 rolling horizon: load next period's approved absences as future context
    prisma.employeeRequest.findMany({
      where: {
        locationId,
        status: 'approved',
        type: { in: ['vacation', 'absence'] },
        OR: [
          { dateFrom: { gte: bis } },
          { date: { gt: bis } },
        ],
      },
      take: 50,
    }),
    // §70 custom constraints: active only
    prisma.customConstraint.findMany({
      where: { locationId, status: 'active' },
      select: { id: true, name: true, description: true, code: true },
    }),
  ])

  const standort = locationModel

  const planningProfiles = await prisma.employeePlanningProfile.findMany({
    where: { employeeId: { in: employees.map(e => e.id) } },
  })
  const profileByEmp = new Map(planningProfiles.map(p => [p.employeeId, p]))

  // §77: einheiten come EXCLUSIVELY from the Etagen/Gruppen editor (DB) —
  // human-entered structured data. LLM-generated model einheiten are never
  // used for planning (they may contain invented or duplicated units).
  const dbUnits = await prisma.planningUnit.findMany({ where: { locationId }, orderBy: { sortOrder: 'asc' } })
  const einheiten: PlanungsEinheit[] = dbUnits.map(u => ({
    id: u.id,
    name: u.name,
    typ: u.type as PlanungsEinheit['typ'],
    mindestbesetzung: u.minStaff ?? 1,
    erforderlicheQualifikationen: [],
    aufgaben: [],
    etageId: u.parentId ?? undefined,
    // §166 Gibt diese Gruppe jemanden ab? Der Rechendienst braucht es, um
    // eine Gruppe in der Eingewoehnung in Ruhe zu lassen.
    abgabeGesperrtBis: u.abgabeGesperrtBis ?? undefined,
    abgabeGrund: u.abgabeGrund ?? undefined,
    // §182 Ist diese Gruppe in diesem Zeitraum unterwegs? Dann braucht sie
    // keine Mindestbesetzung — und es wird ihr niemand von außen zugeteilt.
    unterwegsVon: u.unterwegsVon ?? undefined,
    unterwegsBis: u.unterwegsBis ?? undefined,
    unterwegsGrund: u.unterwegsGrund ?? undefined,
  }))

  // §323 Der Kreis schließt sich: Wo die Kita-Edition rechnet, wie viele
  // Kinder an einem Tag erwartet werden, bekommt die Gruppe ihren Bedarf je
  // Tag mit — statt nur der festen Zahl, die jemand geschätzt hat. Ohne
  // Edition, ohne Besetzungsregel oder ohne geführte Kinder kommt hier nichts
  // dazu, und das Regelmodell ist dasselbe wie vorher.
  const bedarfJeGruppe = await bedarfFuerDenDienstplan(customerId, locationId, von, bis)
  for (const einheit of einheiten) {
    const jeTag = bedarfJeGruppe.get(einheit.id)
    if (jeTag) einheit.bedarfJeTag = jeTag
  }

  // §169 Genehmigte Maßnahmen für diesen Zeitraum. Sie stehen nicht am
  // Rechenlauf, sondern am Tag: Wird nach einer Krankmeldung neu gerechnet,
  // gilt die Entscheidung von gestern weiter. Nur `genehmigt` wird
  // weitergereicht — offen und abgelehnt ändern an der Rechnung nichts.
  const genehmigteMassnahmen = await prisma.planungsMassnahme.findMany({
    where: { locationId, status: 'genehmigt', tag: { gte: von, lte: bis } },
    select: { typ: true, ziel: true, tag: true },
  })

  // §71 Stammgruppen-Auflösung: Employee.gruppe hält Unit-ID oder -Name
  const gruppenUnits = einheiten.filter(e => e.typ === 'gruppe')
  const unitLookup = new Map<string, string>()
  gruppenUnits.forEach(u => {
    unitLookup.set(u.id, u.id)
    unitLookup.set(u.name.toLowerCase(), u.id)
  })

  /*
   * §281 Wünsche, zu denen es an diesem Standort keinen Dienst gibt.
   *
   * Gesammelt statt verschwiegen. Sie werden unten protokolliert — ein
   * Wunsch, der nicht erfüllt werden KANN, ist eine Auskunft für die
   * Leitung und kein Grund zum Schweigen.
   */
  const unerfuellbar: Array<{
    mitarbeiter: string
    datum: string
    gewuenscht: string
    /** §293 Warum er nicht erfüllbar ist — im Klartext, nicht als Code. */
    grund: string
    /** §293 Ein GENEHMIGTER Wunsch, der nicht geht, ist der schlimmere Fall. */
    genehmigt: boolean
  }> = []

  // §77: schichten come EXCLUSIVELY from the Shift table (human-entered via
  // Editor/Onboarding-Bestätigung). LLM model schichten are never planned.
  const schichten: SchichtDefinition[] = dbShifts.map(s => ({
    id: s.id,               // real DB UUID — frontend uses this
    name: s.name,
    typ: DB_TYPE_TO_SCHICHT_TYP[s.type] ?? toSchichtTyp(s.name),
    von: s.startTime,
    bis: s.endTime,
    uebernacht: s.endTime < s.startTime,
    minBesetzungGesamt: s.minStaff,
    /*
     * §233 Die Tätigkeiten, die dieser Dienst verlangt.
     *
     * Hier stand `[]`. Damit war die Kette stillgelegt: `/admin/tasks` ordnete
     * Tätigkeiten zu, `Employee.allowedTasks` wurde geschrieben, und der
     * Rechendienst bekam nichts — eine Seite zum Zuordnen, eine Anzeige für
     * das Ergebnis, und zwischen beiden keine Leitung.
     */
    aufgaben: s.requiredTasks ?? [],
    erforderlicheQualifikationen: s.requiredQualifications ?? [],
  }))

  // §75: base parameters come EXCLUSIVELY from LocationPlanningRules — the
  // single editable source of truth (synced from onboarding generation,
  // editable via Planungsrichtlinien). Model-JSON rule texts are display-only;
  // everything individual runs through the custom-constraint code pipeline.
  let harteRegeln: HarteRegel[]
  {
    const canonicalFallback: CanonicalRuleSet = {
      locationId,
      rules: [
        {
          id: 'hr-maxwochenstunden',
          type: 'MAX_WEEKLY_HOURS',
          severity: 'HARD',
          description: `Maximal ${planningRules?.maxWeeklyHours ?? 40} Stunden pro Woche`,
          params: { hours: planningRules?.maxWeeklyHours ?? 40 },
          source: 'law',
        } satisfies CanonicalRule,
        {
          id: 'hr-ruhezeit',
          type: 'MIN_REST_PERIOD',
          severity: 'HARD',
          description: `Mindestens ${planningRules?.restHours ?? 11} Stunden Ruhezeit zwischen Diensten`,
          params: { hours: planningRules?.restHours ?? 11 },
          source: 'law',
        } satisfies CanonicalRule,
        {
          id: 'hr-maxfolgetage',
          type: 'MAX_CONSECUTIVE_DAYS',
          severity: 'HARD',
          description: `Maximal ${planningRules?.maxConsecutiveDays ?? 5} aufeinanderfolgende Arbeitstage`,
          params: { hours: planningRules?.maxConsecutiveDays ?? 5 },
          source: 'law',
        } satisfies CanonicalRule,
      ],
    }
    const { hart: compiledHart } = compileRuleSet(canonicalFallback)
    harteRegeln = compiledHart
  }

  const weicheRegeln: WeicheRegel[] = standort?.planungsRegeln.weich ?? [
    {
      id: 'wr-wuensche',
      kategorie: 'wunsch',
      beschreibung: 'Dienstwünsche der Mitarbeiter berücksichtigen',
      gewicht: 0.7,
    },
    {
      id: 'wr-fairness',
      kategorie: 'fairness',
      beschreibung: 'Gleichmäßige Verteilung von Wochenenddiensten',
      gewicht: 0.8,
    },
  ]

  const hasWeekend = effectiveArbeitstage.some(d => d === 'Sa' || d === 'So')
  const baseFairness: FairnessKonfig = standort?.fairnessKonfig ?? {
    wochenendArbeit: false,
    wochenendLimitProMonat: planningRules?.weekendMax ?? 2,
    nachtdienstFair: true,
    schichttypFairness: true,
    belastungsgleichverteilung: true,
  }
  // If arbeitstage includes weekend days, force wochenendArbeit=true so the
  // evaluator doesn't penalise weekend assignments as violations.
  const fairness: FairnessKonfig = hasWeekend
    ? { ...baseFairness, wochenendArbeit: true }
    : baseFairness

  // Build employee data
  const mitarbeiter: PlanungsMitarbeiter[] = employees.map(emp => {
    const empReqs = employeeRequests.filter(r => r.employeeId === emp.id)

    const urlaubAn = [
      ...vacationRequests
        .filter(v => v.employeeId === emp.id)
        .flatMap(v => {
          const days: string[] = []
          const s = new Date(v.startDate)
          const e = new Date(v.endDate)
          for (const d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
            days.push(d.toISOString().slice(0, 10))
          }
          return days
        }),
      // EmployeeRequest vacation also blocks the employee
      ...empReqs
        .filter(r => r.type === 'vacation')
        .flatMap(r => {
          if (r.date) return [r.date]
          if (!r.dateFrom || !r.dateTo) return []
          const days: string[] = []
          const s = new Date(r.dateFrom)
          const e = new Date(r.dateTo)
          for (const d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
            days.push(d.toISOString().slice(0, 10))
          }
          return days
        }),
    ].filter(d => arbeitstage.includes(d))

    // §72 fixed off-days: 'Di' etc. (or numeric day strings) → block those weekdays
    const fixedOffDows = new Set(
      (emp.fixedOffDays ?? [])
        .map(d => DAY_NAME_TO_DOW[d] ?? (Number.isFinite(Number(d)) ? Number(d) : undefined))
        .filter((n): n is number => n !== undefined),
    )
    const fixedOffDates = fixedOffDows.size > 0
      ? arbeitstage.filter(day => {
          const [y, m, dd] = day.split('-').map(Number)
          return fixedOffDows.has(new Date(y, m - 1, dd).getDay())
        })
      : []

    const nichtVerfuegbar = [
      ...fixedOffDates,
      ...absences
        .filter(a => a.employeeId === emp.id)
        .flatMap(a => {
          const days: string[] = []
          const s = new Date(a.startDate)
          const e = new Date(a.endDate)
          for (const d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
            days.push(d.toISOString().slice(0, 10))
          }
          return days
        }),
      // EmployeeRequest absence and approved day-off wishes also block the employee
      ...empReqs
        .filter(r => r.type === 'absence' || r.type === 'day_off_wish')
        .flatMap(r => {
          if (r.date) return [r.date]
          if (!r.dateFrom || !r.dateTo) return []
          const days: string[] = []
          const s = new Date(r.dateFrom)
          const e = new Date(r.dateTo)
          for (const d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
            days.push(d.toISOString().slice(0, 10))
          }
          return days
        }),
    ].filter(d => arbeitstage.includes(d))

    // §20/§21: map importance to prioritaet (critical→1 / high→2 / normal→3)
    const importanceToPrioraet = (imp: string): 1 | 2 | 3 =>
      imp === 'critical' || imp === 'urgent' ? 1 : imp === 'high' || imp === 'important' ? 2 : 3

    const explicitWishes: PlanungsWunsch[] = [
      // WishSubmission single-date wishes
      /*
       * §281 Der Dienstwunsch eines einzelnen Tages.
       *
       * GEMELDET: „Ein einziger Wunsch im ganzen System, also sicher
       * erfüllbar — nicht vergeben, nicht einmal angezeigt."
       *
       * Hier stand ein Abgleich über `s.name` und `s.id`. Die
       * Mitarbeiter-App reicht aber eine ART ein: `early`, `late`, `mid`
       * oder `frei`. Keines davon ist jemals ein Name oder eine Kennung —
       * es blieb nie ein Treffer, und als Dienstkennung wanderte die rohe
       * Zeichenkette `early` weiter. Die kennt der Rechendienst nicht, und
       * der Wunsch verschwand lautlos. Jeder Wunsch, seit es sie gibt.
       *
       * Gesetzt wird jetzt BEIDES: die Kennung des gefundenen Dienstes und
       * seine Art. Wer „Frühdienst" wünscht, meint jeden Frühdienst — und
       * `schichtTyp` ist genau dafür da (§229).
       */
      ...wishes
        .filter(w => w.employeeId === emp.id)
        .flatMap(w => {
          const frei = istWunschFrei(w.preferredShiftType)
          const treffer = wunschSchicht(w.preferredShiftType, schichten)
          const genehmigt = w.entscheidung === 'genehmigt'

          if (!frei && !treffer) {
            // Einen Dienst, den es an diesem Standort nicht gibt, kann der
            // Rechendienst nicht vergeben. Verschluckt wird das nicht: Die
            // Leitung sieht den Wunsch in der Planung und entscheidet.
            unerfuellbar.push({
              mitarbeiter: emp.name, datum: wunschtageText(w),
              gewuenscht: w.preferredShiftType ?? '—',
              grund: 'An diesem Standort gibt es keinen Dienst dieser Art.',
              genehmigt,
            })
            return []
          }

          /*
           * §293 Ein Wunsch gilt für alle seine Tage.
           *
           * Vorher stand hier `datum: w.date` — ein Wunsch war immer genau
           * ein Tag. Zeitraum-Wünsche gab es dadurch nur in einer zweiten,
           * toten Liste.
           *
           * Tage, die in den Zeitraum fallen, aber kein PLANUNGSTAG sind
           * (etwa ein Sonntag in einem Betrieb, der Mo–Fr plant), werden
           * gemeldet und nicht stillschweigend weggelassen: Sonst wünscht
           * sich jemand einen Dienst am Wochenende und erfährt nie, dass
           * dort überhaupt nicht geplant wird.
           */
          const tageImZeitraum = wunschTage(w, { von, bis })
          const planbar = tageImZeitraum.filter(t => arbeitstage.includes(t))
          const uebergangen = tageImZeitraum.filter(t => !arbeitstage.includes(t))
          if (uebergangen.length > 0) {
            unerfuellbar.push({
              mitarbeiter: emp.name,
              datum: uebergangen.length === 1
                ? uebergangen[0]
                : `${uebergangen[0]} … ${uebergangen[uebergangen.length - 1]}`,
              gewuenscht: w.preferredShiftType ?? '—',
              grund: uebergangen.length === 1
                ? 'An diesem Tag wird an diesem Standort nicht geplant.'
                : `An ${uebergangen.length} dieser Tage wird an diesem Standort nicht geplant.`,
              genehmigt,
            })
          }

          return planbar.map(datum => ({
            datum,
            schichtId: treffer?.id ?? '',
            ...(treffer?.typ ? { schichtTyp: treffer.typ } : {}),
            typ: (frei ? 'wunschfrei' : 'wunsch') as 'wunsch' | 'wunschfrei',
            prioritaet: importanceToPrioraet(w.importance),
            eingereichtAm: w.submittedAt,
            /*
             * §293 Genehmigt heißt FEST. Der Rechendienst behandelt einen
             * genehmigten Wunsch nicht mehr als Vorliebe unter anderen,
             * sondern plant den Rest darum herum.
             *
             * Vorher war „genehmigt" für ihn dasselbe wie „offen": eine
             * Vorliebe mit Gewicht 500 bis 3.000 — die gegen eine
             * Unterbesetzung (10.000) oder das Stundenziel regelmäßig
             * verlor. Die Leitung genehmigte also etwas, und der Plan hielt
             * sich nicht daran. Genau das war die Meldung.
             */
            genehmigt,
            wunschId: w.id,
          }))
        }),
      // §19: EmployeeRequest shift_wish with date ranges → expand into per-day wishes
      ...empReqs
        .filter(r => r.type === 'shift_wish' && r.shiftId)
        .flatMap(r => {
          const daysToExpand: string[] = []
          if (r.date) {
            daysToExpand.push(r.date)
          } else if (r.dateFrom && r.dateTo) {
            const s = new Date(r.dateFrom)
            const e = new Date(r.dateTo)
            for (const d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
              daysToExpand.push(d.toISOString().slice(0, 10))
            }
          }
          return daysToExpand
            .filter(d => arbeitstage.includes(d))
            .map(d => ({
              datum: d,
              schichtId: r.shiftId!,
              typ: 'wunsch' as const,
              prioritaet: importanceToPrioraet(r.priority),
            }))
        }),
    ]

    /*
     * §236 Die dauerhafte Dienstvorliebe ist entfallen.
     *
     * Hier wurde sie in einen Wunsch je Planungstag übersetzt (§229 hat sie
     * erst erfüllbar gemacht). Gemeldet: „Ich möchte nicht, dass dann auf
     * einmal jemand dauernd Spätdienste bekommt, obwohl das dann halt nicht
     * mehr mit der Fairness kollidiert. Es gibt ja Regeln."
     *
     * Das ist der Punkt: Ein Wunsch, der an JEDEM Tag gilt, verschiebt die
     * Verteilung über Monate — und genau die soll die Fairness regeln. Ein
     * Wunsch für einen einzelnen Tag bleibt; der konkurriert mit anderen
     * Wünschen desselben Tages.
     */
    const persistentWishes: PlanungsWunsch[] = []

    const empProfile = profileByEmp.get(emp.id)

    const empWishes = [...explicitWishes, ...persistentWishes]

    const empRecent = recentEntries.filter(e => e.employeeId === emp.id)

    const letzteSchichten = empRecent
      .slice(0, 10)
      .map(e => ({ datum: e.date, schichtId: e.shiftId }))

    const nachtSchichten = empRecent.filter(e => {
      const s = schichten.find(sh => sh.id === e.shiftId)
      return s?.typ === 'nacht'
    }).length

    const spaetDienste = empRecent.filter(e => {
      const s = schichten.find(sh => sh.id === e.shiftId)
      return s?.typ === 'spaet'
    }).length

    const wochenendDienste = empRecent.filter(e => {
      const dow = new Date(e.date).getDay()
      return dow === 0 || dow === 6
    }).length

    // §163 Frühdienste und die Freitage eigens gezählt.
    //
    // Der Rechendienst gleicht Dienste INNERHALB des geplanten Zeitraums aus.
    // Über dessen Grenze sieht er nichts: Wer vier Wochen in Folge den
    // Spätdienst hatte, fängt in jeder neuen Planung bei null an. Für die
    // Betroffenen ist das der Unterschied zwischen einem fairen Plan und
    // einem, der sich fair ausrechnet.
    //
    // Der Freitag bekommt einen eigenen Zähler, weil er nicht wie die anderen
    // Tage ist: Ein Freitagsspätdienst kostet das Wochenende seinen Anfang.
    // Wer ihn dreimal hintereinander hatte, hat rechnerisch genauso viele
    // Spätdienste wie alle anderen und trotzdem dreimal kein Wochenende.
    const fruehDienste = empRecent.filter(e => {
      const s = schichten.find(sh => sh.id === e.shiftId)
      return s?.typ === 'frueh'
    }).length

    const anFreitag = (typ: string) => empRecent.filter(e => {
      if (new Date(e.date).getDay() !== 5) return false
      const s = schichten.find(sh => sh.id === e.shiftId)
      return s?.typ === typ
    }).length

    const freitagFrueh = anFreitag('frueh')
    const freitagSpaet = anFreitag('spaet')

    /*
     * §268 Wann zuletzt — nicht nur wie oft.
     *
     * Gewünscht sind zwei Regeln, die nach einem ABSTAND fragen: der
     * Freitagsdienst nicht zweimal in Folge, der Spätdienst möglichst nur
     * einmal in vier Wochen. Beide lassen sich aus einer Anzahl nicht
     * ableiten — vier Spätdienste können fünf Wochen her sein oder von
     * gestern.
     *
     * `recentEntries` liegt absteigend nach Datum vor, der erste Treffer ist
     * also der jüngste. Fehlt einer, bleibt das Feld leer; der Rechendienst
     * liest das als „kommt in den letzten fünf Wochen nicht vor".
     */
    const letzterFreitagFrueh = letzterDienst(empRecent, schichten, 'frueh', true)
    const letzterFreitagSpaet = letzterDienst(empRecent, schichten, 'spaet', true)
    const letzterSpaet = letzterDienst(empRecent, schichten, 'spaet')

    const empEinheiten: string[] = []
    if (emp.gruppe) empEinheiten.push(emp.gruppe)
    if (emp.bereich) empEinheiten.push(emp.bereich)
    if (emp.multiGroupCapable && einheiten.length > 0) {
      einheiten.forEach(e => { if (!empEinheiten.includes(e.id)) empEinheiten.push(e.id) })
    }

    // §200 Hier standen auch Wochenend-Vereinbarung, Planungsnotiz und
    // Kinder-Abholzeiten. Sie gingen nur in diesen Freitext, und den liest der
    // Rechendienst nicht — geplant wurde nie danach. Mit der Maske entfernt.
    // §236 Und die Dienstvorliebe steht jetzt auch nicht mehr darin.
    const profileText = null

    // §171 Planstunden schlagen Vertragsstunden. Leer heißt: es gibt keinen
    // Unterschied. Eine ausdrückliche 0 ist ein gültiger Wert — „diese Person
    // wird nicht verplant" — und darf nicht auf die Vertragsstunden
    // zurückfallen.
    const planStunden = empProfile?.planungsStundenSoll
    const baseWeeklyHours = planStunden === null || planStunden === undefined
      ? (emp.weeklyHours ?? 0)
      : planStunden
    const daysPerWeek = emp.workDaysPerWeek ?? 5
    const dailyHours = daysPerWeek > 0 ? baseWeeklyHours / daysPerWeek : 0
    const overtimeDecision = overtimeDecisions?.[emp.id]
    let wochenstundenSoll = baseWeeklyHours
    if (overtimeDecision === 'reduce') {
      wochenstundenSoll = Math.max(0, baseWeeklyHours - dailyHours)
    } else if (overtimeDecision === 'compensate') {
      wochenstundenSoll = baseWeeklyHours + dailyHours
    }

    const stammEinheitId = emp.gruppe
      ? unitLookup.get(emp.gruppe) ?? unitLookup.get(emp.gruppe.toLowerCase())
      : undefined

    /*
     * §181 Das Tagesmuster aus den Stammdaten.
     *
     * Beim Speichern wird es gegen die Stundenzahl geprüft, es kann hier also
     * nicht mehr danebenliegen. Trotzdem wird noch einmal gelesen statt
     * durchgereicht, und Ungültiges wird WEGGELASSEN statt mitgeschickt: In
     * der Datenbank kann aus einem Import oder einer alten Zeile etwas stehen,
     * das die Prüfung nie gesehen hat. Ein kaputtes Muster darf dann die
     * betroffene Person ungenauer planen — aber nicht den ganzen Standort
     * ohne Dienstplan dastehen lassen.
     */
    const tagesmuster = pruefeTagesmuster(empProfile?.tagesmuster).muster

    return {
      id: emp.id,
      name: emp.name,
      // §171 Ohne diese beiden findet ein Regelpaket weder Leitung noch
      // Springerin. Beide werden mitgeschickt, weil Betriebe sie
      // unterschiedlich pflegen: mal steht die Funktion in `position`,
      // mal in `roleType`.
      position: emp.position || undefined,
      funktion: emp.roleType || undefined,
      einheiten: empEinheiten,
      stammEinheitId,
      verfuegbareSchichtTypen: (emp.workDays?.length ? ['frueh', 'spaet', 'mittel'] : ['frueh', 'spaet', 'nacht', 'mittel']) as SchichtTyp[],
      wochenstundenSoll,
      arbeitstageProWoche: emp.workDaysPerWeek ?? 5,
      ...(tagesmuster ? { tagesmuster } : {}),
      // §236 Hier stand `vorliebe` — die dauerhafte Schichtvorliebe. Sie ist
      // entfallen: Ein Wunsch, der an jedem Tag gilt, verschiebt die
      // Verteilung über Monate, und genau die soll die Fairness regeln.
      qualifikationen: emp.qualifications,
      // §233 Was dieser Mensch übernehmen darf — aus „Aufgaben".
      erlaubteAufgaben: emp.allowedTasks ?? [],
      nichtVerfuegbarAn: nichtVerfuegbar,
      urlaubAn,
      wuensche: empWishes,
      besonderheiten: [emp.fixedLocations ?? null, profileText].filter(Boolean).join('; ') || undefined,
      letzteSchichten,
      belastungsHistorie: {
        nachtSchichten, wochenendDienste, spaetDienste,
        fruehDienste, freitagFrueh, freitagSpaet,
        letzterFreitagFrueh, letzterFreitagSpaet, letzterSpaet,
      },
    }
  })

  // §15 rolling horizon: build future-context hint string for solver
  const futureContextParts: string[] = []
  if (futureRequests && futureRequests.length > 0) {
    const empById = new Map(employees.map(e => [e.id, e.name]))
    for (const r of futureRequests.slice(0, 10)) {
      const empName = empById.get(r.employeeId) ?? r.employeeId
      const from = r.dateFrom ?? r.date ?? '?'
      const to = r.dateTo ?? r.date ?? from
      futureContextParts.push(`${empName} ab ${from}${to !== from ? ` bis ${to}` : ''} ${r.type === 'vacation' ? 'Urlaub' : 'abwesend'}`)
    }
  }
  const rollingHorizon = futureContextParts.length > 0
    ? `Geplante Abwesenheiten nach diesem Zeitraum: ${futureContextParts.join('; ')}.`
    : undefined
  const effectiveKontext = [kontext, rollingHorizon].filter(Boolean).join(' ') || undefined

  const customConstraints: CustomConstraintEntry[] = activeCustomConstraints.map(c => ({
    id: c.id,
    name: c.name,
    description: c.description,
    code: c.code,
  }))

  /*
   * §281 Was nicht erfüllbar war, steht im Protokoll.
   *
   * Nicht im `kontext`: Der geht an den Rechendienst, und ein Wunsch nach
   * einem Dienst, den dieser Standort gar nicht führt, ist für ihn keine
   * Auskunft, sondern Rauschen. Auf dem Bildschirm sieht die Leitung
   * denselben Fall ohnehin — die Oberfläche beurteilt ihn mit derselben
   * Funktion. Hier geht es darum, dass es sich nachher nachlesen lässt.
   */
  if (unerfuellbar.length > 0) {
    console.warn(
      `[Planung ${locationId}] ${unerfuellbar.length} Dienstwunsch/-wünsche nicht `
      + 'planbar: '
      + unerfuellbar.map(u =>
        `${u.mitarbeiter}, ${u.datum} → „${u.gewuenscht}" (${u.grund})`
        + (u.genehmigt ? ' [GENEHMIGT]' : '')).join('; '),
    )
  }

  return {
    sessionId,
    locationId,
    customerId,
    // §126 Das Regelpaket dieses Standorts — von OKUN programmierte
    // Dienstplanlogik, die im Rechendienst liegt und nicht in der Datenbank.
    rulePackId: standortDaten?.rulePackId ?? undefined,
    massnahmen: genehmigteMassnahmen.length > 0 ? genehmigteMassnahmen : undefined,
    zeitraum: { von, bis, arbeitstage },
    einheiten,
    schichten,
    harteRegeln,
    weicheRegeln,
    fairness,
    mitarbeiter,
    kontext: effectiveKontext,
    vorherigeBewertung,
    existingSchedule,
    frozenDates,
    // §293 Nicht nur ins Protokoll, sondern auf den Bildschirm.
    unerfuellbareWuensche: unerfuellbar.length > 0 ? unerfuellbar : undefined,
    customConstraints: customConstraints.length > 0 ? customConstraints : undefined,
    pausenRegeln: {
      thresholdMinutes: planningRules?.breakThresholdMinutes ?? 360,
      deductionMinutes: planningRules?.breakDeductionMinutes ?? 30,
    },
  }
}
