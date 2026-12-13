'use client'

import { Fragment, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import Link from 'next/link'
import { Card, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import {
  ChevronLeft, ChevronRight, Download, Plus, Calculator,
  CheckCircle, AlertTriangle, Euro, Users, Upload, RotateCcw, Gift, FileText,
} from 'lucide-react'
import { ElstamImport } from '@/components/payroll/ElstamImport'
import { Aufrollung } from '@/components/payroll/Aufrollung'
import { Einmalzahlungen } from '@/components/payroll/Einmalzahlungen'
import { Laufhinweise } from '@/components/payroll/Laufhinweise'
import { Gescheitert } from '@/components/kita/Gescheitert'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import { gruppieren, HINWEISARTEN, type GespeicherterHinweis } from '@/lib/lohnhinweise'
import { useToast } from '@/lib/toast-context'
import type { PayrollResult } from '@/lib/payroll-engine'

const MONTH_NAMES = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

type TaxClass = 1 | 2 | 3 | 4 | 5 | 6

interface Employee { id: string; name: string; weeklyHours?: number; locationId?: string }
interface PayrollEntryData {
  id?: string
  employeeId: string
  employeeName: string
  year: number
  month: number
  status: string
  hourlyWage?: number
  monthlyWage?: number
  regularHours: number
  overtimeHours: number
  nightHours: number
  sundayHours: number
  holidayHours: number
  saturdayHours: number
  vacationDays: number
  sickDays: number
  taxClass: TaxClass
  childCount: number
  insuranceType: 'GKV' | 'PKV'
  pkv?: number
  churchTax: boolean
  bundesland?: string
  brutto: number
  netto: number
  lohnsteuer: number
  rvAN: number
  kvAN: number
  pvAN: number
  avAN: number
  totalDeductions: number
  totalAgCost: number
  /** Die Rechengrößen, mit denen diese Abrechnung gerechnet wurde — Quelle und Prüfdatum */
  grundlage?: string | null
  /** §342 Aus der Eingabe entstanden („Einzelne Abrechnung von Hand"), nicht aus dem Lohnlauf */
  vonHand?: boolean
}

function fmt(n: number): string {
  return n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'
}

/** §342 Was die Lohn-Stammdaten zu einer Person sagen — soweit die Maske es vorbelegt oder nennt. */
interface StammFuerMaske {
  lohnart?: string | null
  stundenlohn?: number | null
  monatsgehalt?: number | null
  steuerklasse?: number | null
  kinderfreibetraege?: number | null
  versicherungsart?: string | null
  pkvBeitrag?: number | null
  konfession?: string | null
  bundesland?: string | null
  beschaeftigungsart?: string | null
  pauschalsteuer?: boolean | null
}
type Stammlage =
  | { zustand: 'leer' | 'laedt' | 'keine' | 'fehler' }
  | { zustand: 'da'; profil: StammFuerMaske }

interface Formular {
  employeeId: string
  monthlyWage?: number
  hourlyWage?: number
  regularHours: number
  overtimeHours: number
  nightHours: number
  sundayHours: number
  holidayHours: number
  saturdayHours: number
  vacationDays: number
  sickDays: number
  taxClass: TaxClass
  childCount: number
  insuranceType: 'GKV' | 'PKV'
  pkvMonthly?: number
  churchTax: boolean
  bundesland: string
}

/** Was aus den Stammdaten einer Person stammt — beim Wechsel der Person fängt es neu an. */
const OHNE_PERSON = {
  monthlyWage: undefined, hourlyWage: undefined, taxClass: 1 as TaxClass, childCount: 0,
  insuranceType: 'GKV' as const, pkvMonthly: undefined, churchTax: false, bundesland: '',
}

interface Vorschau {
  ergebnis: PayrollResult
  hinweise: { art: string; text: string }[]
  betrieb: string[]
}

const ART_NAMEN: Record<string, string> = {
  regulaer: 'reguläre Beschäftigung',
  minijob: 'Minijob',
  kurzfristig: 'kurzfristige Beschäftigung',
  uebergangsbereich: 'Beschäftigung im Übergangsbereich',
}

/**
 * §342 Die einzelne Abrechnung von Hand.
 *
 * WAS HIER STAND
 * Eine leere Maske: Lohn, Stunden, Steuerklasse, Versicherung — für jede Person von vorn einzutippen, mit
 * „Klasse 1, gesetzlich, keine Kirchensteuer" als Vorgabe. „Berechnen" rief den Rechenkern IM BROWSER auf, nur mit
 * dem Eingetippten; gespeichert wurde, was danach der Server rechnete — mit einem Teil der Stammdaten. Zwei
 * Rechnungen, und keine kannte die Beschäftigungsart: Ein Minijob wurde hier wie dort als Regelfall gerechnet,
 * mit vollen Beiträgen. „Speichern" schloss die Maske, was immer der Server antwortete — auch auf eine Ablehnung.
 *
 * WIE JETZT
 * Wer eine Person wählt, bekommt ihre Lohn-Stammdaten vorbelegt und liest, als was sie beschäftigt ist.
 * „Berechnen" fragt den Server (`vorschau`): dieselbe Rechnung, die „Speichern" danach speichert — samt dem, was
 * der Server ablehnt (eine Pfändung, eine Einmalzahlung, Kurzarbeit …). Wer danach etwas ändert, rechnet neu:
 * Gespeichert wird nur, was als Ergebnis dasteht. Und eine Antwort, die keine Zustimmung ist, bleibt stehen.
 *
 * UND WO SIE STEHT
 * Die Maske war mit `fixed inset-0` in die Seite gebaut. Das Fenster war damit aber nicht ihr Rahmen: Der Inhalt
 * der Seite trägt von seiner Einblend-Animation ein `transform` (`.page-in`, `forwards`), und daran hängt alles,
 * was darin `fixed` ist. Auf einer langen Seite — einem Dezember mit dreißig Abrechnungen — lag die Maske in der
 * Mitte der SEITE, weit unter dem Bildschirm: Nach dem Klick stand die abgedunkelte Seite da und sonst nichts.
 * Und die Leiste am unteren Rand lag über ihrem unteren Teil. Gefunden von der Prüfung im Browser, die „Berechnen"
 * nicht anklicken konnte, und am Bildschirmfoto bestätigt. Die Maske steht jetzt im gemeinsamen Dialog (`Modal`):
 * Er hängt am Fenster, nicht an der Seite, und die Leiste weicht ihm. (Die Ursache trifft jeden Dialog, der wie
 * diese Maske gebaut ist — das ist ein eigener Punkt, §345.)
 */
function EntryModal({
  employees,
  vorhandene,
  year,
  month,
  onGespeichert,
  onClose,
}: {
  employees: Employee[]
  /** Die Abrechnungen, die für diesen Monat schon dastehen — Speichern ersetzt einen Entwurf */
  vorhandene: PayrollEntryData[]
  year: number
  month: number
  onGespeichert: () => void
  onClose: () => void
}) {
  const [form, setForm] = useState<Formular>({
    employeeId: '',
    regularHours: 160, overtimeHours: 0, nightHours: 0, sundayHours: 0, holidayHours: 0, saturdayHours: 0,
    vacationDays: 0, sickDays: 0,
    ...OHNE_PERSON,
  })
  const [wageMode, setWageMode] = useState<'monthly' | 'hourly'>('hourly')
  const [stamm, setStamm] = useState<Stammlage>({ zustand: 'leer' })
  const [vorschau, setVorschau] = useState<Vorschau | null>(null)
  const [meldung, setMeldung] = useState<string | null>(null)
  const [rechnet, setRechnet] = useState(false)
  const [speichert, setSpeichert] = useState(false)
  /** Die letzte Anfrage gewinnt — für die Vorschau und für das Laden der Stammdaten je eine Zählung */
  const anfrage = useRef(0)
  const stammAnfrage = useRef(0)

  /** Ein Ergebnis gilt für die Eingabe, aus der es gerechnet wurde. Ändert sie sich, ist es keines mehr. */
  function verwerfen() {
    anfrage.current++
    setVorschau(null)
    setMeldung(null)
    setRechnet(false)
  }
  function aendern(teil: Partial<Formular>) {
    setForm(f => ({ ...f, ...teil }))
    verwerfen()
  }

  async function personWaehlen(id: string) {
    // Was zur Person davor gehörte, bleibt nicht stehen — sonst rechnete die nächste mit deren Lohn und Klasse.
    aendern({ employeeId: id, ...OHNE_PERSON })
    const nummer = ++stammAnfrage.current
    if (!id) { setStamm({ zustand: 'leer' }); return }
    setStamm({ zustand: 'laedt' })
    try {
      const res = await fetch(`/api/employees/${id}/payroll-profile`)
      const antwort = await res.json().catch(() => ({}))
      if (nummer !== stammAnfrage.current) return
      if (!res.ok) { setStamm({ zustand: 'fehler' }); return }
      const p = (antwort.profil ?? null) as StammFuerMaske | null
      if (!p) { setStamm({ zustand: 'keine' }); return }
      setStamm({ zustand: 'da', profil: p })
      if (p.lohnart === 'monat') setWageMode('monthly')
      if (p.lohnart === 'stunde') setWageMode('hourly')
      aendern({
        monthlyWage: p.lohnart === 'monat' ? (p.monatsgehalt ?? undefined) : undefined,
        hourlyWage: p.lohnart === 'stunde' ? (p.stundenlohn ?? undefined) : undefined,
        taxClass: ([1, 2, 3, 4, 5, 6].includes(Number(p.steuerklasse)) ? Number(p.steuerklasse) : 1) as TaxClass,
        childCount: p.kinderfreibetraege ?? 0,
        insuranceType: p.versicherungsart === 'PKV' ? 'PKV' : 'GKV',
        pkvMonthly: p.pkvBeitrag ?? undefined,
        churchTax: !!p.konfession && p.konfession !== 'keine',
        bundesland: p.bundesland ?? '',
      })
    } catch {
      if (nummer === stammAnfrage.current) setStamm({ zustand: 'fehler' })
    }
  }

  /** Was an den Server geht — für die Vorschau und für das Speichern dasselbe. */
  const werte = () => ({
    employeeId: form.employeeId,
    year,
    month,
    hourlyWage: wageMode === 'hourly' ? form.hourlyWage : undefined,
    monthlyWage: wageMode === 'monthly' ? form.monthlyWage : undefined,
    regularHours: form.regularHours,
    overtimeHours: form.overtimeHours,
    nightHours: form.nightHours,
    sundayHours: form.sundayHours,
    holidayHours: form.holidayHours,
    saturdayHours: form.saturdayHours,
    vacationDays: form.vacationDays,
    sickDays: form.sickDays,
    taxClass: form.taxClass,
    childCount: form.childCount,
    insuranceType: form.insuranceType,
    pkv: form.insuranceType === 'PKV' ? form.pkvMonthly : undefined,
    churchTax: form.churchTax,
    bundesland: form.bundesland,
  })

  async function berechnen() {
    if (!form.employeeId) return
    const nummer = ++anfrage.current
    setRechnet(true)
    setMeldung(null)
    setVorschau(null)
    try {
      const res = await fetch('/api/payroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...werte(), vorschau: true }),
      })
      const antwort = await res.json().catch(() => ({}))
      if (nummer !== anfrage.current) return
      if (!res.ok || !antwort.ergebnis) {
        setMeldung(fehlertext(antwort, 'Die Abrechnung ließ sich nicht rechnen.'))
        return
      }
      setVorschau({
        ergebnis: antwort.ergebnis as PayrollResult,
        hinweise: Array.isArray(antwort.hinweise) ? antwort.hinweise : [],
        betrieb: Array.isArray(antwort.betrieb) ? antwort.betrieb : [],
      })
    } catch {
      if (nummer === anfrage.current) setMeldung(KEINE_VERBINDUNG)
    } finally {
      if (nummer === anfrage.current) setRechnet(false)
    }
  }

  /*
   * Speichern ist keine Vorschau: Was einmal abgeschickt ist, wird nicht mehr verworfen — sonst stünde die
   * Abrechnung da, und die Maske wüsste nichts davon. Solange gespeichert wird, ruht die Maske — an EINER Stelle:
   * das `fieldset` unten sperrt alles darin, auch den Knopf „Speichern". (Hier standen dafür drei Sicherungen: das
   * `fieldset`, ein eigenes `disabled` am Knopf und eine Abfrage in dieser Funktion. Die Gegenprobe, die EINE
   * davon ausbaute, hätte keine Prüfung je gefunden — die beiden anderen fingen es auf.)
   */
  async function speichern() {
    if (!vorschau || !form.employeeId) return
    setSpeichert(true)
    setMeldung(null)
    try {
      const res = await fetch('/api/payroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(werte()),
      })
      const antwort = await res.json().catch(() => ({}))
      if (!res.ok) {
        setVorschau(null)
        setMeldung(fehlertext(antwort, 'Die Abrechnung ließ sich nicht speichern.'))
        return
      }
      onGespeichert()
    } catch {
      setMeldung(KEINE_VERBINDUNG)
    } finally {
      setSpeichert(false)
    }
  }

  const zahlenfeld = (k: 'monthlyWage' | 'hourlyWage' | 'regularHours' | 'overtimeHours' | 'nightHours' | 'sundayHours'
    | 'holidayHours' | 'saturdayHours' | 'vacationDays' | 'sickDays' | 'childCount' | 'pkvMonthly', label: string) => (
    <div>
      <label htmlFor={`hand-${k}`} className="block text-xs font-medium text-gray-700 mb-1">{label}</label>
      <input
        id={`hand-${k}`}
        type="number"
        min={0}
        value={form[k] ?? ''}
        onChange={e => aendern({ [k]: parseFloat(e.target.value) || 0 })}
        className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-400"
      />
    </div>
  )

  const result = vorschau?.ergebnis ?? null
  const schonDa = vorhandene.find(e => e.employeeId === form.employeeId)
  const profil = stamm.zustand === 'da' ? stamm.profil : null
  const vereinbart = profil
    ? (ART_NAMEN[profil.beschaeftigungsart ?? 'regulaer'] ?? profil.beschaeftigungsart ?? '')
      + (profil.beschaeftigungsart === 'minijob' ? (profil.pauschalsteuer ? ' mit 2 % Pauschsteuer' : ' ohne Pauschsteuer') : '')
    : ''

  return (
    <Modal open onClose={onClose} size="lg" schliesstAmRand={false}
      title={`Einzelne Abrechnung von Hand · ${MONTH_NAMES[month - 1]} ${year}`}>
      <div data-lohn="hand-maske">
        <fieldset disabled={speichert} className="space-y-6 min-w-0">
          {/* Employee */}
          <div>
            <label htmlFor="hand-person" className="block text-xs font-medium text-gray-700 mb-1">Mitarbeiter</label>
            <select
              id="hand-person"
              data-lohn="hand-person"
              value={form.employeeId}
              onChange={e => { void personWaehlen(e.target.value) }}
              className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-400"
            >
              <option value="">Mitarbeiter wählen…</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
            {/*
              Was die Stammdaten zu dieser Person sagen — und was nicht. Die Beschäftigungsart fragt die Maske
              nicht; sie gilt trotzdem, und deshalb steht sie hier, bevor jemand rechnet.
            */}
            {stamm.zustand !== 'leer' && (
              <p className="mt-2 text-xs text-gray-700 leading-relaxed" data-lohn="hand-stammdaten" data-zustand={stamm.zustand} aria-live="polite">
                {stamm.zustand === 'laedt' && 'Die Lohn-Stammdaten werden geladen …'}
                {stamm.zustand === 'da' && (
                  <>Aus den Lohn-Stammdaten vorbelegt: Lohn, Steuerklasse, Versicherung, Kirchensteuer und Bundesland.
                    {' '}Vereinbart ist: <strong data-lohn="hand-vereinbart">{vereinbart}</strong> — das gilt auch für diese Abrechnung.</>
                )}
                {stamm.zustand === 'keine' && (
                  <>Für diese Person gibt es keine Lohn-Stammdaten. Gerechnet wird als reguläre Beschäftigung, ohne
                    die Umlagen U1 und U2; Minijob, Befreiungen und die Krankenkasse stehen in den Stammdaten.</>
                )}
                {stamm.zustand === 'fehler' && (
                  <>Die Lohn-Stammdaten ließen sich nicht laden — die Felder unten sind nicht vorbelegt. Wo die
                    Eingabe von den Stammdaten abweicht, steht es im Ergebnis.</>
                )}
              </p>
            )}
          </div>

          {/* Wage */}
          <div>
            <p className="block text-xs font-medium text-gray-700 mb-2">Vergütungsmodell</p>
            <div className="flex gap-2 mb-3">
              <button type="button" aria-pressed={wageMode === 'monthly'} onClick={() => { setWageMode('monthly'); verwerfen() }} className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${wageMode === 'monthly' ? 'bg-navy text-white' : 'border border-gray-200 text-gray-700'}`}>Monatsgehalt</button>
              <button type="button" aria-pressed={wageMode === 'hourly'} onClick={() => { setWageMode('hourly'); verwerfen() }} className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${wageMode === 'hourly' ? 'bg-navy text-white' : 'border border-gray-200 text-gray-700'}`}>Stundenlohn</button>
            </div>
            {wageMode === 'monthly'
              ? zahlenfeld('monthlyWage', 'Monatsgehalt (€)')
              : zahlenfeld('hourlyWage', 'Stundenlohn (€/h)')}
          </div>

          {/* Hours */}
          <div>
            <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3">Stunden</p>
            <div className="grid grid-cols-2 gap-3">
              {zahlenfeld('regularHours', 'Regelarbeitszeit (h)')}
              {zahlenfeld('overtimeHours', 'Überstunden (h)')}
              {zahlenfeld('nightHours', 'Nachtstunden (h)')}
              {zahlenfeld('sundayHours', 'Sonntagsstunden (h)')}
              {zahlenfeld('holidayHours', 'Feiertagsstunden (h)')}
              {zahlenfeld('saturdayHours', 'Samstagsstunden (h)')}
              {zahlenfeld('vacationDays', 'Urlaubstage')}
              {zahlenfeld('sickDays', 'Krankentage')}
            </div>
            {/* Die Maske fragt nach diesen Stunden — und rechnete nie etwas daraus. Das stand nirgends. */}
            <p className="mt-2 text-xs text-gray-700 leading-relaxed" data-lohn="hand-zuschlaege">
              Nacht-, Sonntags-, Feiertags- und Samstagsstunden werden hier nur festgehalten: Zuschläge rechnet
              dieser Weg nicht. Sie entstehen im Lohnlauf („Abrechnung vorbereiten“) aus den erfassten Zeiten.
            </p>
          </div>

          {/* Tax & Insurance */}
          <div>
            <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3">Steuer & Sozialversicherung</p>
            {/* Auf dem schmalen Bildschirm untereinander: „Kirchensteuerpflichtig" stieß in der halben Breite an den Rand. */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="hand-klasse" className="block text-xs font-medium text-gray-700 mb-1">Steuerklasse</label>
                <select
                  id="hand-klasse"
                  data-lohn="hand-klasse"
                  value={form.taxClass}
                  onChange={e => aendern({ taxClass: parseInt(e.target.value) as TaxClass })}
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-400"
                >
                  {[1,2,3,4,5,6].map(k => <option key={k} value={k}>Klasse {k}</option>)}
                </select>
              </div>
              {zahlenfeld('childCount', 'Kinderfreibeträge')}
              <div>
                <label htmlFor="hand-versicherung" className="block text-xs font-medium text-gray-700 mb-1">Krankenversicherung</label>
                <select
                  id="hand-versicherung"
                  value={form.insuranceType}
                  onChange={e => aendern({ insuranceType: e.target.value as 'GKV' | 'PKV' })}
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-400"
                >
                  <option value="GKV">GKV</option>
                  <option value="PKV">PKV</option>
                </select>
              </div>
              {form.insuranceType === 'PKV' && zahlenfeld('pkvMonthly', 'PKV-Prämie (€/Monat)')}
              <div className="flex items-center gap-2 sm:pt-5">
                <input
                  type="checkbox"
                  id="church"
                  checked={form.churchTax}
                  onChange={e => aendern({ churchTax: e.target.checked })}
                  className="rounded"
                />
                <label htmlFor="church" className="text-sm text-gray-700">Kirchensteuerpflichtig</label>
              </div>
              {form.churchTax && (
                <div>
                  <label htmlFor="hand-land" className="block text-xs font-medium text-gray-700 mb-1">Bundesland (für KiSt-Satz)</label>
                  <input
                    id="hand-land"
                    value={form.bundesland}
                    onChange={e => aendern({ bundesland: e.target.value })}
                    placeholder="z.B. BY, BW, NW…"
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-400"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Calculate */}
          <button
            type="button"
            onClick={() => { void berechnen() }}
            disabled={!form.employeeId || rechnet || stamm.zustand === 'laedt'}
            data-lohn="hand-berechnen"
            className="w-full py-3 rounded-xl bg-teal-600 text-white font-semibold flex items-center justify-center gap-2 hover:bg-teal-700 transition-colors disabled:opacity-50"
          >
            <Calculator size={16} /> {rechnet ? 'Wird gerechnet …' : 'Berechnen'}
          </button>

          {/* Eine Ablehnung oder ein Fehler — bleibt stehen, bis sich an der Eingabe etwas ändert. */}
          {meldung && (
            <div role="alert" data-lohn="hand-meldung" className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3">
              <AlertTriangle size={16} className="text-amber-700 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-900 leading-relaxed">{meldung}</p>
            </div>
          )}

          {/* Result */}
          {result && vorschau && (
            <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4 space-y-3" data-lohn="hand-ergebnis">
              <p className="text-xs font-semibold text-teal-900 uppercase tracking-wide">Ergebnis</p>
              {/* Als was gerechnet wurde, steht für sich — nicht vor der langen Zeile mit den Rechengrößen. */}
              <p className="text-sm text-teal-900">
                Abgerechnet als: <strong data-lohn="hand-art">{ART_NAMEN[result.beschaeftigungsart] ?? result.beschaeftigungsart}</strong>
              </p>
              <p className="text-[11px] text-teal-800 leading-relaxed">{result.grundlage}</p>
              {(vorschau.hinweise.length > 0 || vorschau.betrieb.length > 0) && (
                <ul className="space-y-1.5">
                  {vorschau.hinweise.map((h, i) => (
                    <li key={`h${i}`} data-lohn="hand-hinweis" data-art={h.art} className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-2">
                      <AlertTriangle size={14} className="text-amber-700 shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-900 leading-relaxed">
                        {h.art !== 'hinweis' && <span className="font-semibold">{(HINWEISARTEN as Record<string, string>)[h.art] ?? h.art}. </span>}
                        {h.text}
                      </p>
                    </li>
                  ))}
                  {vorschau.betrieb.map((text, i) => (
                    <li key={`b${i}`} data-lohn="hand-hinweis" data-art="betrieb" className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-2">
                      <AlertTriangle size={14} className="text-amber-700 shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-900 leading-relaxed"><span className="font-semibold">{HINWEISARTEN.betrieb}. </span>{text}</p>
                    </li>
                  ))}
                </ul>
              )}
              {/*
                Auf dem schmalen Bildschirm EINE Spalte, und kein Betrag bricht um: In zwei Spalten stand „− 94,50"
                in der einen Zeile und „€" in der nächsten (`betrag`).
              */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                <div className="sm:col-span-2 flex justify-between gap-3 bg-white rounded-xl p-3">
                  <span className="font-semibold text-navy">Brutto</span>
                  <span className="font-bold text-navy whitespace-nowrap" data-lohn="hand-brutto">{fmt(result.brutto)}</span>
                </div>
                <div className="flex justify-between gap-3 bg-white rounded-xl p-3">
                  <span className="text-gray-600">Lohnsteuer</span>
                  <span className="text-red-600 font-medium whitespace-nowrap">− {fmt(result.lohnsteuerMonthly)}</span>
                </div>
                {result.kirchensteuerMonthly > 0 && (
                  <div className="flex justify-between gap-3 bg-white rounded-xl p-3">
                    <span className="text-gray-600">Kirchensteuer</span>
                    <span className="text-red-600 font-medium whitespace-nowrap">− {fmt(result.kirchensteuerMonthly)}</span>
                  </div>
                )}
                {result.soliMonthly > 0 && (
                  <div className="flex justify-between gap-3 bg-white rounded-xl p-3">
                    <span className="text-gray-600">Soli</span>
                    <span className="text-red-600 font-medium whitespace-nowrap">− {fmt(result.soliMonthly)}</span>
                  </div>
                )}
                <div className="flex justify-between gap-3 bg-white rounded-xl p-3">
                  <span className="text-gray-600">RV-AN</span>
                  <span className="text-red-600 font-medium whitespace-nowrap">− {fmt(result.rvAN)}</span>
                </div>
                <div className="flex justify-between gap-3 bg-white rounded-xl p-3">
                  <span className="text-gray-600">KV-AN</span>
                  <span className="text-red-600 font-medium whitespace-nowrap">− {fmt(result.kvAN)}</span>
                </div>
                <div className="flex justify-between gap-3 bg-white rounded-xl p-3">
                  <span className="text-gray-600">PV-AN</span>
                  <span className="text-red-600 font-medium whitespace-nowrap">− {fmt(result.pvAN)}</span>
                </div>
                <div className="flex justify-between gap-3 bg-white rounded-xl p-3">
                  <span className="text-gray-600">AV-AN</span>
                  <span className="text-red-600 font-medium whitespace-nowrap">− {fmt(result.avAN)}</span>
                </div>
                <div className="sm:col-span-2 flex justify-between gap-3 bg-white rounded-xl p-3">
                  <span className="text-gray-600">Abzüge zusammen</span>
                  <span className="text-red-600 font-medium whitespace-nowrap" data-lohn="hand-abzuege">− {fmt(result.totalDeductions)}</span>
                </div>
                <div className="sm:col-span-2 flex justify-between gap-3 bg-teal-100 rounded-xl p-3">
                  <span className="font-bold text-teal-900">Netto</span>
                  <span className="font-bold text-teal-800 text-lg whitespace-nowrap" data-lohn="hand-netto">{fmt(result.netto)}</span>
                </div>
                <div className="sm:col-span-2 flex justify-between gap-3 bg-gray-100 rounded-xl p-3 text-xs">
                  <span className="text-gray-700">AG-Gesamtkosten</span>
                  <span className="font-semibold text-gray-700 whitespace-nowrap">{fmt(result.totalAgCost)}</span>
                </div>
              </div>
              {schonDa && schonDa.status === 'draft' && (
                <p className="text-xs text-teal-900 leading-relaxed" data-lohn="hand-ersetzt">
                  Für diese Person steht in diesem Monat schon ein Entwurf (Brutto {fmt(schonDa.brutto)}, Netto {fmt(schonDa.netto)}
                  {schonDa.vonHand ? ', von Hand gerechnet' : ', aus dem Lohnlauf'}). Speichern ersetzt ihn.
                </p>
              )}
              <button
                type="button"
                onClick={() => { void speichern() }}
                data-lohn="hand-speichern"
                className="w-full py-2.5 rounded-xl bg-navy text-white font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {speichert ? 'Wird gespeichert …' : 'Speichern'}
              </button>
            </div>
          )}

          {/*
            Der Knopf zum Schließen steht oben in der Kopfzeile — und die läuft mit dem Inhalt aus dem Bild. Wer
            unten beim Ergebnis steht, soll nicht erst nach oben rollen müssen, um die Maske zu verlassen. (Ein
            Klick daneben schließt sie nicht: Er nähme mit, was eingegeben ist.)
          */}
          <button
            type="button"
            onClick={onClose}
            data-lohn="hand-abbrechen"
            className="w-full py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            {vorschau ? 'Schließen, ohne zu speichern' : 'Abbrechen'}
          </button>
        </fieldset>
      </div>
    </Modal>
  )
}

export default function PayrollPage() {
  const [year, setYear] = useState(new Date().getFullYear())
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [entries, setEntries] = useState<PayrollEntryData[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(false)
  const [aktion, setAktion] = useState<string | null>(null)
  /*
   * §338 Was die letzte Vorbereitung dieses Monats zu sagen hatte — gelesen mit den Abrechnungen, nicht aus der
   * Antwort auf den Knopf.
   *
   * Hier stand `ohneFreigabe`: die Liste derer, die mangels Monatsabschluss nicht abgerechnet wurden (§136),
   * gefüllt aus der Antwort der Vorbereitung und weg, sobald die Seite neu geladen wurde. Alles andere, was der
   * Lauf meldete, zeigte die Seite gar nicht. Die Hinweise sind jetzt gespeichert und kommen mit jedem Laden.
   */
  const [hinweise, setHinweise] = useState<GespeicherterHinweis[]>([])
  /** Die Abrechnungen, deren Hinweise aufgeklappt sind — nach der Person */
  const [offen, setOffen] = useState<Set<string>>(new Set())
  const [fehler, setFehler] = useState<string | null>(null)
  const laufend = useRef(0)
  /*
   * §338 Der Monat, der GERADE auf der Seite steht — für alles, was nach einem Warten weiterläuft.
   *
   * `load` las Jahr und Monat aus seiner eigenen Umgebung (`useCallback(…, [year, month])`). Wer es NACH einem
   * Warten aufrief, rief das `load` des Augenblicks auf, in dem geklickt worden war: „Abrechnung vorbereiten" im
   * November gedrückt, während des Laufs auf den Dezember geblättert — und nach dem Lauf lud die Seite den
   * NOVEMBER und stellte seine Abrechnungen unter „Dezember 2026", mit „Genehmigen" daneben und den Hinweisen des
   * Novembers im Kasten. „Die letzte Anfrage gewinnt" half dagegen nicht: Es WAR die letzte Anfrage, nur für den
   * falschen Monat. Derselbe Weg nach „Genehmigen", nach einer Abrechnung von Hand und nach jeder der drei Masken.
   *
   * Gefunden am 09.12.2026 beim Durchlesen der Seite vor dem Einchecken — von keiner Prüfung: Die im Browser hielt
   * die Antwort auf das Laden auf, nie die auf den Lauf. Nachgestellt (`browser/lohn-hinweise.mjs`, Abschnitt 5b),
   * und dort war es rot, bevor hier etwas geändert wurde.
   *
   * Jetzt gibt es EIN `load`, und es lädt, was dasteht.
   */
  const gezeigt = useRef({ year, month })
  const [zeigeElstam, setZeigeElstam] = useState(false)
  const [zeigeAufrollung, setZeigeAufrollung] = useState(false)
  const [zeigeEinmal, setZeigeEinmal] = useState(false)
  const { showToast } = useToast()
  const [showModal, setShowModal] = useState(false)

  /*
   * §338 Laden nach den Grundsätzen aus §318 — auf der Seite, auf der es am teuersten wäre, sie zu verletzen.
   *
   * WAS HIER STAND
   *   setLoading(true)
   *   const [eRes, empRes] = await Promise.all([fetch(…), fetch(…)])
   *   setEntries((await eRes.json()).entries ?? [])
   *   setLoading(false)
   *
   * Drei Fehler in fünf Zeilen. (1) Wer schnell von November auf Dezember und zurück blätterte, konnte die
   * Abrechnungen des einen Monats unter der Überschrift des anderen sehen — die Antwort, die zuletzt ankam,
   * gewann, nicht die, die zuletzt gefragt wurde; und der Knopf „Genehmigen" stand daneben. (2) Antwortete der
   * Server mit einem Fehler, stand da „Noch keine Abrechnungen für diesen Monat" — ein Fehler sah aus wie ein
   * leerer Monat, mit dem Knopf „Erste Abrechnung erstellen" darunter. (3) Ohne Netz drehte sich das Rad, bis
   * jemand die Seite neu lud.
   *
   * WIE JETZT
   * Die letzte Anfrage gewinnt (`laufend`); während des Ladens steht nichts vom alten Monat da; ein Fehler sagt,
   * dass er einer ist, und bietet einen zweiten Versuch. Zurückgegeben wird, was geladen wurde — die Vorbereitung
   * klappt danach die Hinweise ihres Laufs auf.
   */
  const load = useCallback(async (): Promise<{ year: number; month: number; entries: PayrollEntryData[]; hinweise: GespeicherterHinweis[] } | null> => {
    const nummer = ++laufend.current
    const zeitraum = gezeigt.current
    setLoading(true)
    setFehler(null)
    setEntries([])
    setHinweise([])
    setOffen(new Set())
    try {
      const [eRes, empRes] = await Promise.all([
        fetch(`/api/payroll?year=${zeitraum.year}&month=${zeitraum.month}`),
        fetch('/api/employees'),
      ])
      const eData = await eRes.json().catch(() => ({}))
      const empData = await empRes.json().catch(() => ({}))
      if (nummer !== laufend.current) return null
      if (!eRes.ok) {
        setFehler(fehlertext(eData, 'Die Abrechnungen dieses Monats ließen sich nicht laden.'))
        return null
      }
      const geladen = { ...zeitraum, entries: (eData.entries ?? []) as PayrollEntryData[], hinweise: (eData.hinweise ?? []) as GespeicherterHinweis[] }
      setEntries(geladen.entries)
      setHinweise(geladen.hinweise)
      setEmployees(empData.employees ?? [])
      return geladen
    } catch {
      if (nummer === laufend.current) setFehler(KEINE_VERBINDUNG)
      return null
    } finally {
      if (nummer === laufend.current) setLoading(false)
    }
  }, [])

  const gruppen = useMemo(() => gruppieren(hinweise, entries.map(e => e.employeeId)), [hinweise, entries])
  const mitHinweis = Object.keys(gruppen.jeAbrechnung)
  const alleOffen = mitHinweis.length > 0 && mitHinweis.every(id => offen.has(id))
  const umschalten = (employeeId: string) => setOffen(vorher => {
    const neu = new Set(vorher)
    if (neu.has(employeeId)) neu.delete(employeeId); else neu.add(employeeId)
    return neu
  })

  // Erst festhalten, welcher Monat dasteht — dann laden. In dieser Reihenfolge, in EINER Wirkung.
  useEffect(() => {
    gezeigt.current = { year, month }
    void load()
  }, [year, month, load])

  async function handleApprove(id: string) {
    await fetch('/api/payroll', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'approved', approvedAt: new Date().toISOString() }),
    })
    load()
  }

  function exportCSV() {
    const header = ['Name', 'Monat', 'Jahr', 'Brutto', 'Netto', 'Lohnsteuer', 'RV-AN', 'KV-AN', 'PV-AN', 'AV-AN', 'AG-Gesamtkosten'].join(';')
    const rows = entries.map(e => [
      e.employeeName, MONTH_NAMES[month - 1], year,
      e.brutto.toFixed(2).replace('.', ','),
      e.netto.toFixed(2).replace('.', ','),
      e.lohnsteuer.toFixed(2).replace('.', ','),
      e.rvAN.toFixed(2).replace('.', ','),
      e.kvAN.toFixed(2).replace('.', ','),
      e.pvAN.toFixed(2).replace('.', ','),
      e.avAN.toFixed(2).replace('.', ','),
      e.totalAgCost.toFixed(2).replace('.', ','),
    ].join(';'))
    const csv = [header, ...rows].join('\r\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `Lohnabrechnung_${year}_${String(month).padStart(2, '0')}.csv`
    a.click()
  }

  // §114 Der frühere DATEV-Export entstand im Browser und enthielt nur Summen —
  // keine Lohnarten, keine Berater- und Mandantennummer, als Personalnummer die
  // interne Kennung. Damit konnte ein Steuerberater nichts anfangen. Jetzt
  // erzeugt der Server die Datei aus den Lohn-Stammdaten.
  async function dateiHolen(art: 'datev' | 'sepa') {
    setAktion(art)
    try {
      const res = await fetch(`/api/payroll/export?art=${art}&year=${year}&month=${month}`)
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        showToast(d.error ?? 'Export fehlgeschlagen', 'error')
        return
      }
      const uebersprungen = Number(res.headers.get('X-Okun-Uebersprungen') ?? 0)
      const blob = await res.blob()
      const name = res.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1]
        ?? `${art}-${year}-${month}`
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = name
      a.click()
      URL.revokeObjectURL(a.href)
      showToast(
        uebersprungen > 0
          ? `${name} erstellt — ${uebersprungen} ohne gültige Bankverbindung übersprungen`
          : `${name} erstellt`,
        uebersprungen > 0 ? 'error' : 'success',
      )
    } catch {
      showToast('Export fehlgeschlagen', 'error')
    } finally { setAktion(null) }
  }

  /*
   * §338 Eine Meldung, die NACH einem Warten erscheint, sagt, für welchen Monat sie gilt.
   *
   * Der Lauf und die Zustellung der Belege dauern; wer inzwischen weiterblättert, liest ihre Meldung unter einem
   * anderen Monat. „2 Abrechnungen berechnet" unter „Dezember 2026" liest sich, als sei der Dezember gerechnet —
   * auch wenn es der November war. Der Monat steht deshalb immer davor: der des Klicks, nicht der, der dasteht.
   */
  const fuerDiesenMonat = (text: string) => `${MONTH_NAMES[month - 1]} ${year}: ${text}`

  // §113 Abrechnungen aus den Lohn-Stammdaten vorbereiten
  async function vorbereiten() {
    setAktion('vorbereiten')
    try {
      const res = await fetch('/api/payroll/vorbereiten', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year, month }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) { showToast(fuerDiesenMonat(d.error ?? 'Vorbereiten fehlgeschlagen'), 'error'); return }
      showToast(
        fuerDiesenMonat(d.hinweis ?? 'vorbereitet'),
        (d.unvollstaendig?.length ?? 0) > 0 || (d.ohneFreigabe?.length ?? 0) > 0
          ? 'error' : 'success',
      )
      // §338 Was dieser Lauf zu den Abrechnungen zu sagen hatte, steht danach aufgeklappt da — wer gerade
      // gerechnet hat, soll es lesen, ohne danach suchen zu müssen. (Beim bloßen Öffnen der Seite bleibt es
      // zugeklappt: Da stehen auch die Hinweise, die jeden Monat dastehen.) Und nur, wenn noch der Monat dasteht,
      // für den gerechnet wurde: Wer inzwischen weitergeblättert hat, sieht einen anderen Monat neu geladen — dessen
      // Hinweise hat dieser Lauf nicht erzeugt.
      const geladen = await load()
      if (geladen && geladen.year === year && geladen.month === month) {
        setOffen(new Set(Object.keys(gruppieren(geladen.hinweise, geladen.entries.map(e => e.employeeId)).jeAbrechnung)))
      }
    } catch { showToast(fuerDiesenMonat('Vorbereiten fehlgeschlagen'), 'error') }
    finally { setAktion(null) }
  }

  // §125 Jahresabschluss: Werte für den Steuerberater und Übersicht für die
  // Mitarbeiter. Die amtliche Bescheinigung übermittelt der Berater — wir
  // liefern ihm die Zahlen und dem Mitarbeiter eine ehrlich benannte Übersicht.
  async function jahreswerteHolen() {
    setAktion('jahreswerte')
    try {
      const res = await fetch(`/api/payroll/jahresabschluss?jahr=${year}&art=steuerberater`)
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        showToast(d.error ?? 'Export fehlgeschlagen', 'error')
        return
      }
      const blob = await res.blob()
      const name = res.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1]
        ?? `Jahreswerte-${year}.csv`
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = name
      a.click()
      URL.revokeObjectURL(a.href)
      showToast(`${name} erstellt`, 'success')
    } catch { showToast('Export fehlgeschlagen', 'error') }
    finally { setAktion(null) }
  }

  async function jahresuebersichten() {
    setAktion('jahresbeleg')
    try {
      const res = await fetch('/api/payroll/jahresabschluss', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jahr: year }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) { showToast(d.error ?? 'Erzeugen fehlgeschlagen', 'error'); return }
      showToast(d.hinweis ?? 'zugestellt', (d.uebersprungen?.length ?? 0) > 0 ? 'error' : 'success')
    } catch { showToast('Erzeugen fehlgeschlagen', 'error') }
    finally { setAktion(null) }
  }

  // §113 Belege erzeugen und den Mitarbeitern zustellen
  async function belegeZustellen() {
    setAktion('belege')
    try {
      const res = await fetch('/api/payroll/beleg', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year, month }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) { showToast(fuerDiesenMonat(d.error ?? 'Erzeugen fehlgeschlagen'), 'error'); return }
      showToast(fuerDiesenMonat(d.hinweis ?? 'zugestellt'), (d.uebersprungen?.length ?? 0) > 0 ? 'error' : 'success')
    } catch { showToast(fuerDiesenMonat('Erzeugen fehlgeschlagen'), 'error') }
    finally { setAktion(null) }
  }

  const totalBrutto = entries.reduce((s, e) => s + e.brutto, 0)
  const totalNetto = entries.reduce((s, e) => s + e.netto, 0)
  const totalAgCost = entries.reduce((s, e) => s + e.totalAgCost, 0)

  return (
    <>
      
      <div className="p-4 sm:p-6 space-y-5" data-lohn="seite">

        {/* Month navigator */}
        <div className="flex items-center justify-between bg-white rounded-2xl border border-gray-100 p-3">
          <button
            onClick={() => { if (month === 1) { setMonth(12); setYear(y => y - 1) } else setMonth(m => m - 1) }}
            className="p-2 rounded-xl hover:bg-gray-100 transition-colors"
            aria-label="Vorheriger Monat"
          >
            <ChevronLeft size={18} className="text-gray-500" />
          </button>
          <span className="text-sm font-semibold text-navy" data-lohn="monat">{MONTH_NAMES[month - 1]} {year}</span>
          <button
            onClick={() => { if (month === 12) { setMonth(1); setYear(y => y + 1) } else setMonth(m => m + 1) }}
            className="p-2 rounded-xl hover:bg-gray-100 transition-colors"
            aria-label="Nächster Monat"
          >
            <ChevronRight size={18} className="text-gray-500" />
          </button>
        </div>

        {/*
          §136 Ein Hinweis, der nur kurz als Meldung aufblitzt, reicht nicht: Es geht darum, dass jemand diesen
          Monat kein Geld bekommt. §338 Und es reicht auch nicht, wenn er nur dasteht, solange die Seite offen
          bleibt — der Kasten liest jetzt, was gespeichert ist, und zeigt ALLES, was der letzte Lauf zu sagen
          hatte: wer keine Abrechnung hat, was den Betrieb betrifft, wie viele Hinweise an den Abrechnungen stehen.

          Dass er beim Laden und nach einem Fehler NICHT dasteht, hängt an einer Stelle: `load` leert die Hinweise,
          bevor es fragt. (Hier stand zusätzlich `!loading && !fehler &&` — zwei Sicherungen für dasselbe. Die
          Gegenprobe, die das Leeren ausbaute, blieb deshalb unentdeckt: Die zweite fing es auf, und niemand hätte
          gemerkt, wenn die erste gefehlt hätte. Dieselbe Leerung hält die Datei-Knöpfe darunter aus dem Bild, und
          DORT gibt es keine zweite.)
        */}
        <Laufhinweise
          gruppen={gruppen}
          alleOffen={alleOffen}
          alleUmschalten={() => setOffen(alleOffen ? new Set() : new Set(mitHinweis))}
        />

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3">
          {/*
            §338 Solange geladen wird oder das Laden gescheitert ist, steht hier ein Strich — nicht „0,00 €". Eine
            Null ist eine Auskunft („in diesem Monat wurde nichts abgerechnet"), und die hat die Seite dann nicht.
            Gesehen am Bildschirmfoto des Fehlerzustands: darüber die Meldung, die Datenbank antworte nicht, und
            daneben drei Summen von null Euro.
          */}
          {[
            { label: 'Gesamt Brutto', value: fmt(totalBrutto), icon: Euro, color: 'text-navy' },
            { label: 'Gesamt Netto', value: fmt(totalNetto), icon: Euro, color: 'text-teal-600' },
            { label: 'AG-Gesamtkosten', value: fmt(totalAgCost), icon: Users, color: 'text-gray-600' },
          ].map(({ label, value, icon: Icon, color }) => (
            <Card key={label}>
              <div className="p-4">
                <Icon size={16} className={`${color} mb-2`} />
                <p className="text-lg font-bold text-navy" data-lohn="summe">{loading || fehler ? '—' : value}</p>
                <p className="text-xs text-gray-500">{label}</p>
              </div>
            </Card>
          ))}
        </div>

        {/* Actions */}
        <div className="flex gap-2 flex-wrap">
          {/*
            §338 Der Lohnlauf des Monats steht IMMER da — und vorn.

            Hier stand „Abrechnung vorbereiten" in der Gruppe, die erst erscheint, wenn es schon eine Abrechnung
            gibt (`entries.length > 0`), zwischen „CSV Export" und „Belege zustellen". In einem neuen Monat — dem
            Augenblick, in dem man ihn braucht — gab es den Knopf nicht: Wer anfing, sah „Noch keine Abrechnungen"
            und „Erste Abrechnung erstellen", und das legt EINE Abrechnung von Hand an. Erst danach erschien der
            Lauf für alle. Aufgefallen am 09.12.2026 an einem Bildschirmfoto der Browser-Prüfung; jede Prüfung
            davor hatte den Lauf an der Schnittstelle gestartet, und dort gibt es ihn immer.
          */}
          <button
            onClick={vorbereiten}
            disabled={!!aktion}
            data-lohn="vorbereiten"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition-colors disabled:opacity-50"
          >
            <Calculator size={16} /> {aktion === 'vorbereiten' ? 'Wird vorbereitet…' : 'Abrechnung vorbereiten'}
          </button>
          <button
            onClick={() => setShowModal(true)}
            data-lohn="von-hand"
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Plus size={16} /> Einzelne Abrechnung von Hand
          </button>
          {entries.length > 0 && (
            <>
              <button onClick={exportCSV} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                <Download size={16} /> CSV Export
              </button>
              <button onClick={belegeZustellen} disabled={!!aktion} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50">
                <Users size={16} /> {aktion === 'belege' ? 'Wird zugestellt…' : 'Belege zustellen'}
              </button>
              <button onClick={() => dateiHolen('sepa')} disabled={!!aktion} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50">
                <Euro size={16} /> {aktion === 'sepa' ? 'Wird erstellt…' : 'SEPA-Datei'}
              </button>
              <button onClick={() => dateiHolen('datev')} disabled={!!aktion} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50">
                <Download size={16} /> {aktion === 'datev' ? 'Wird erstellt…' : 'DATEV-Export'}
              </button>
            </>
          )}
          <button onClick={() => setZeigeElstam(v => !v)} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            <Upload size={16} /> ELStAM einlesen
          </button>
          <button onClick={() => setZeigeAufrollung(v => !v)} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            <RotateCcw size={16} /> Abrechnungen prüfen
          </button>
          <button onClick={() => setZeigeEinmal(v => !v)} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            <Gift size={16} /> Einmalzahlungen
          </button>
          <button onClick={jahreswerteHolen} disabled={!!aktion} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50">
            <FileText size={16} /> {aktion === 'jahreswerte' ? 'Wird erstellt…' : `Jahreswerte ${year}`}
          </button>
          <button onClick={jahresuebersichten} disabled={!!aktion} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50">
            <Users size={16} /> {aktion === 'jahresbeleg' ? 'Wird zugestellt…' : 'Jahresübersichten'}
          </button>
        </div>

        {/* §117 Steuerklasse und Freibeträge kommen vom Finanzamt und ändern
            sich laufend. Ohne Abgleich rechnen wir exakt das Falsche. */}
        {zeigeElstam && <ElstamImport onFertig={load} />}

        {/* §119 Rueckwirkende Aenderungen an freigegebenen Monaten sind der
            Normalfall, nicht der Randfall. Ohne Aufrollung bliebe die
            Abrechnung dauerhaft falsch. */}
        {zeigeAufrollung && <Aufrollung jahr={year} onFertig={load} />}

        {/* §120 Weihnachtsgeld gehoert nicht ins Monatsgehalt — es wird anders
            besteuert und an der anteiligen Jahresgrenze verbeitragt. */}
        {/*
          §338 Die Maske gehört zu IHREM Monat (`key`): Wechselt er, fängt sie neu an.

          Ohne das blieb stehen, was zum Monat davor gehörte. Die Auskunft und die Bestätigung der letzten Eingabe
          standen nach dem Blättern unter dem anderen Monat. Und wer „Erfassen" drückte und blätterte, bevor die
          Antwort da war, bekam danach die LISTE des alten Monats in die Maske des neuen gestellt — mit dem
          Löschknopf daneben (dieselbe Ursache wie bei `load`: Was nach einem Warten weiterläuft, arbeitet mit dem
          Stand des Klicks). Eine Maske je Monat kann nur ihren eigenen Monat laden; was von der alten noch
          eintrifft, trifft niemanden mehr an. Nachgestellt in `browser/lohn-hinweise.mjs`, Abschnitt 8b — rot,
          bevor hier etwas geändert wurde.
        */}
        {zeigeEinmal && (
          <Einmalzahlungen key={`${year}-${month}`} jahr={year} monat={month}
            mitarbeiter={employees.map(e => ({ id: e.id, name: e.name }))}
            onFertig={load} />
        )}

        {/* Table */}
        {loading ? (
          <div className="flex justify-center py-12" data-lohn="laedt">
            <div className="w-8 h-8 border-4 border-gray-200 border-t-teal-500 rounded-full animate-spin" />
          </div>
        ) : fehler ? (
          <Gescheitert text={fehler} nochmal={() => { void load() }} name="abrechnungen" />
        ) : entries.length === 0 ? (
          <Card>
            <div className="p-12 text-center">
              <Euro size={32} className="text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-600" data-lohn="keine-abrechnungen">Noch keine Abrechnungen für diesen Monat</p>
              {/* §338 Der erste Schritt in einem neuen Monat ist der Lauf für alle — nicht eine einzelne Abrechnung von Hand. */}
              <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
                „Abrechnung vorbereiten“ rechnet alle Beschäftigten aus ihren Lohn-Stammdaten und den freigegebenen Zeiten.
              </p>
              <button
                onClick={vorbereiten}
                disabled={!!aktion}
                data-lohn="vorbereiten-leer"
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 disabled:opacity-50"
              >
                <Calculator size={16} /> {aktion === 'vorbereiten' ? 'Wird vorbereitet…' : 'Abrechnung vorbereiten'}
              </button>
            </div>
          </Card>
        ) : (
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">Mitarbeiter</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500">Brutto</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500">Abzüge</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 text-teal-700">Netto</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500">AG-Kosten</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {entries.map(e => {
                    // §338 Die Hinweise zu dieser Abrechnung: eine Marke am Namen, und aufgeklappt eine Zeile darunter.
                    const eigene = gruppen.jeAbrechnung[e.employeeId] ?? []
                    const auf = eigene.length > 0 && offen.has(e.employeeId)
                    return (
                    <Fragment key={e.id ?? e.employeeId}>
                    <tr className="border-b border-gray-50 hover:bg-gray-50 transition-colors" data-lohn="abrechnung">
                      <td className="px-4 py-3 font-medium text-navy">
                        <span data-lohn="name">{e.employeeName}</span>
                        {/* §342 Woher diese Abrechnung stammt, steht an ihr — nicht erst in den aufgeklappten Hinweisen. */}
                        {e.vonHand && (
                          <span data-lohn="marke-von-hand" className="ml-2 inline-flex items-center rounded-full bg-slate-100 text-slate-800 border border-slate-300 px-2 py-0.5 text-xs font-medium">
                            von Hand
                          </span>
                        )}
                        {eigene.length > 0 && (
                          <button
                            type="button"
                            onClick={() => umschalten(e.employeeId)}
                            aria-expanded={auf}
                            data-lohn="hinweise-marke"
                            className="ml-2 inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 text-xs font-medium hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                          >
                            <AlertTriangle size={11} /> {eigene.length} {eigene.length === 1 ? 'Hinweis' : 'Hinweise'}
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-700">{fmt(e.brutto)}</td>
                      {/* §338 Gemessen: Das hellere Rot (red-500) hatte auf Weiß 3,8 : 1 — für eine Zahl, die jemand prüfen soll, zu wenig. */}
                      <td className="px-4 py-3 text-right text-red-600">− {fmt(e.totalDeductions)}</td>
                      <td className="px-4 py-3 text-right font-bold text-teal-700">{fmt(e.netto)}</td>
                      <td className="px-4 py-3 text-right text-gray-500">{fmt(e.totalAgCost)}</td>
                      <td className="px-4 py-3 text-center">
                        {e.status === 'approved'
                          ? <Badge variant="success" className="gap-1"><CheckCircle size={10} />Genehmigt</Badge>
                          : <Badge variant="warning">Entwurf</Badge>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {e.status !== 'approved' && e.id && (
                          <button
                            onClick={() => e.id && handleApprove(e.id)}
                            className="text-xs px-2 py-1 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 transition-colors font-medium"
                          >
                            Genehmigen
                          </button>
                        )}
                      </td>
                    </tr>
                    {auf && (
                      <tr className="border-b border-gray-50 bg-amber-50/50" data-lohn="hinweise-zeile">
                        <td colSpan={7} className="px-4 py-3">
                          <ul className="space-y-1.5">
                            {eigene.map(h => (
                              <li key={h.id} className="text-xs text-gray-800 leading-relaxed">
                                {h.art !== 'hinweis' && (
                                  <span className="font-semibold">{(HINWEISARTEN as Record<string, string>)[h.art] ?? h.art}. </span>
                                )}
                                {h.text}
                              </li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    )}
                    </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/*
          §338 Hier stand fest verdrahtet „Berechnungsgrundlage: §32a EStG, SGB IV (Stand 2025). Bitte Angaben
          jährlich aktualisieren." — im Dezember 2026, unter Abrechnungen, die mit den Größen von 2026 gerechnet
          sind. Womit gerechnet wurde, steht an jeder Abrechnung (Quelle und Prüfdatum); das wird jetzt gezeigt.
        */}
        <p className="text-xs text-gray-500 text-center" data-lohn="grundlage">
          {entries.find(e => e.grundlage)?.grundlage
            ? <>Berechnungsgrundlage dieser Abrechnungen: {entries.find(e => e.grundlage)?.grundlage?.replace(/[.\s]+$/, '')}.</>
            : <>Gerechnet wird mit den Rechengrößen, die für das Abrechnungsjahr hinterlegt und geprüft sind.</>}
          {' '}Für Sonderfälle (Minijob, Kurzarbeit, private Krankenversicherung) empfehlen wir steuerliche Beratung.
        </p>
      </div>

      {/*
        §342 Die Maske gehört zu IHREM Monat (`key`), wie die der Einmalzahlungen: Wechselt er, fängt sie neu an.
        Sie liegt über der Seite, aber sie fängt die Tastatur nicht ein — wer mit der Tabulatortaste hinter sie auf
        „Nächster Monat" gerät, hätte sonst ein Ergebnis für den Dezember vor sich und speicherte es für den Januar.
      */}
      {showModal && (
        <EntryModal
          key={`${year}-${month}`}
          employees={employees}
          vorhandene={entries}
          year={year}
          month={month}
          onGespeichert={() => { setShowModal(false); void load() }}
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  )
}
