'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/lib/auth-context'
import { Badge } from '@/components/ui/Badge'
import type { WishSubmission } from '@/lib/types'
import { wunschtageText } from '@/lib/wunschtage'

interface EmployeeRequest {
  id: string
  employeeId: string
  locationId: string
  type: string
  status: string
  priority: string
  date?: string
  dateFrom?: string
  dateTo?: string
  shiftId?: string
  reason?: string
  submittedAt: string
  respondedAt?: string
  respondedBy?: string
}

const TYPE_LABELS: Record<string, string> = {
  shift_wish: 'Schichtwunsch',
  day_off_wish: 'Freiwunsch',
  vacation: 'Urlaub',
  absence: 'Abwesenheit',
  overtime_reduce: 'Überstunden abbauen',
  overtime_compensate: 'Minusstunden ausgleichen',
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Ausstehend',
  approved: 'Genehmigt',
  denied: 'Abgelehnt',
}

/** §293 Die Dienstart im Klartext — „early" liest hier niemand. */
const WUNSCHART: Record<string, string> = {
  early: 'Frühdienst',
  late: 'Spätdienst',
  mid: 'Mitteldienst',
  night: 'Nachtdienst',
  frei: 'Freier Tag',
}

const PRIORITY_LABELS: Record<string, string> = {
  urgent: 'Dringend',
  normal: 'Normal',
  low: 'Niedrig',
}

export function Dienstwuensche() {
  const { user } = useAuth()
  const locationId = user?.locationId
  const [requests, setRequests] = useState<EmployeeRequest[]>([])
  /**
   * §293 Die Dienstwünsche selbst — sie liegen in `WishSubmission`.
   *
   * Diese Seite heißt „Dienstwünsche" und zeigte sie nicht. Sie las
   * ausschließlich `EmployeeRequest`: Überstundenabbau, Urlaub,
   * Abwesenheit — und Zeitraum-Wünsche, die dort bis §293 landeten und
   * nirgends sonst. Ein Schichtwunsch für einen EINZELNEN Tag war hier
   * noch nie zu sehen, obwohl der Reiter genau das verspricht.
   */
  const [wuensche, setWuensche] = useState<WishSubmission[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'denied'>('pending')
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const load = useCallback(() => {
    if (!locationId) return
    setLoading(true)
    const params = new URLSearchParams({ locationId })
    if (filter !== 'all') params.set('status', filter)
    Promise.all([
      fetch(`/api/employee-requests?${params}`)
        .then(r => r.json()).then(d => setRequests(d.requests ?? [])).catch(() => {}),
      fetch(`/api/wish-submissions?locationId=${locationId}`)
        .then(r => r.json()).then(d => setWuensche(d.wishes ?? [])).catch(() => {}),
    ]).finally(() => setLoading(false))
  }, [locationId, filter])

  useEffect(() => { load() }, [load])

  /*
   * §293 Gefiltert wird nach der ENTSCHEIDUNG, mit derselben Einteilung wie
   * die Reiter oben: „Ausstehend" heißt unentschieden, nicht „noch in keinem
   * Plan".
   */
  const sichtbareWuensche = wuensche.filter(w => {
    const e = w.entscheidung ?? 'offen'
    if (filter === 'all') return true
    if (filter === 'pending') return e === 'offen'
    if (filter === 'approved') return e === 'genehmigt'
    return e === 'abgelehnt'
  })

  async function wunschBescheiden(id: string, entscheidung: 'genehmigt' | 'abgelehnt') {
    setActionLoading(id)
    try {
      const r = await fetch(`/api/wish-submissions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entscheidung }),
      })
      if (r.ok) {
        setWuensche(liste => liste.map(w => (w.id === id ? { ...w, entscheidung } : w)))
      }
    } catch {
      // Ohne Netz bleibt der Stand stehen — besser als ein Haken ohne Deckung.
    } finally {
      setActionLoading(null)
    }
  }

  async function respond(id: string, status: 'approved' | 'denied') {
    setActionLoading(id)
    try {
      await fetch(`/api/employee-requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      load()
    } catch {
      // ignore
    } finally {
      setActionLoading(null)
    }
  }

  const pendingCount = requests.filter(r => r.status === 'pending').length

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy">Mitarbeiter-Anfragen</h1>
          <p className="text-sm text-gray-500 mt-1">
            Schichtwünsche, Freiwünsche und Sonderanfragen Ihrer Mitarbeiter
          </p>
        </div>
        {pendingCount > 0 && (
          <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-sm font-semibold">
            {pendingCount} ausstehend
          </span>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {(['pending', 'all', 'approved', 'denied'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === f
                ? 'bg-brand text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {f === 'all' ? 'Alle' : f === 'pending' ? 'Ausstehend' : f === 'approved' ? 'Genehmigt' : 'Abgelehnt'}
          </button>
        ))}
      </div>

      {/*
        §293 Die Dienstwünsche stehen oben, die sonstigen Anfragen darunter.
        Oben, weil sie der Grund sind, aus dem jemand diesen Reiter öffnet —
        und weil eine Genehmigung hier bedeutet, dass der Dienstplan um sie
        herum gebaut wird.
      */}
      {!loading && sichtbareWuensche.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-navy">
              Dienstwünsche ({sichtbareWuensche.length})
            </h2>
            <p className="text-xs text-gray-500">Genehmigte werden fest eingeplant</p>
          </div>
          {sichtbareWuensche.map(w => {
            const e = w.entscheidung ?? 'offen'
            return (
              <div key={w.id} className="bg-white rounded-2xl border border-gray-100 p-5 flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-navy">{w.employeeName}</span>
                    <Badge variant={e === 'genehmigt' ? 'success' : e === 'abgelehnt' ? 'danger' : 'warning'}>
                      {e === 'genehmigt' ? 'Genehmigt · fest' : e === 'abgelehnt' ? 'Abgelehnt' : 'Ausstehend'}
                    </Badge>
                    {w.importance !== 'normal' && (
                      <Badge variant={w.importance === 'urgent' ? 'danger' : 'info'}>
                        {w.importance === 'urgent' ? 'Dringend' : 'Wichtig'}
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 mt-1 space-y-0.5">
                    <div>
                      {WUNSCHART[w.preferredShiftType] ?? w.preferredShiftType} · {wunschtageText(w)}
                    </div>
                    {w.reason && <div>Grund: {w.reason}</div>}
                    <div className="text-gray-400">
                      Eingereicht: {new Date(w.submittedAt).toLocaleDateString('de-DE')}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  {e !== 'genehmigt' && (
                    <button
                      onClick={() => wunschBescheiden(w.id, 'genehmigt')}
                      disabled={actionLoading === w.id}
                      className="px-4 py-1.5 bg-green-600 text-white rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-green-700"
                    >
                      Genehmigen
                    </button>
                  )}
                  {e !== 'abgelehnt' && (
                    <button
                      onClick={() => wunschBescheiden(w.id, 'abgelehnt')}
                      disabled={actionLoading === w.id}
                      className="px-4 py-1.5 bg-red-50 text-red-600 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-red-100 border border-red-200"
                    >
                      Ablehnen
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-gray-400 py-8 text-center">Lade Anfragen…</div>
      ) : requests.length === 0 && sichtbareWuensche.length === 0 ? (
        <div className="text-sm text-gray-400 py-8 text-center bg-white rounded-2xl border border-gray-100">
          Keine Anfragen vorhanden.
        </div>
      ) : requests.length === 0 ? null : (
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-navy">Sonstige Anfragen ({requests.length})</h2>
          {requests.map(req => (
            <div key={req.id} className="bg-white rounded-2xl border border-gray-100 p-5 flex items-start gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm text-navy">
                    {TYPE_LABELS[req.type] ?? req.type}
                  </span>
                  <Badge variant={
                    req.status === 'approved' ? 'success'
                    : req.status === 'denied' ? 'danger'
                    : 'warning'
                  }>
                    {STATUS_LABELS[req.status] ?? req.status}
                  </Badge>
                  {req.priority && req.priority !== 'normal' && (
                    <Badge variant={req.priority === 'urgent' ? 'danger' : 'info'}>
                      {PRIORITY_LABELS[req.priority] ?? req.priority}
                    </Badge>
                  )}
                </div>

                <div className="text-xs text-gray-500 mt-1 space-y-0.5">
                  {req.date && <div>Datum: {req.date}</div>}
                  {req.dateFrom && req.dateTo && <div>Zeitraum: {req.dateFrom} – {req.dateTo}</div>}
                  {req.reason && <div>Grund: {req.reason}</div>}
                  <div className="text-gray-400">
                    Eingereicht: {new Date(req.submittedAt).toLocaleDateString('de-DE')}
                    {req.respondedAt && ` · Bearbeitet: ${new Date(req.respondedAt).toLocaleDateString('de-DE')}`}
                  </div>
                </div>
              </div>

              {req.status === 'pending' && (
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    onClick={() => respond(req.id, 'approved')}
                    disabled={actionLoading === req.id}
                    className="px-4 py-1.5 bg-green-600 text-white rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-green-700"
                  >
                    Genehmigen
                  </button>
                  <button
                    onClick={() => respond(req.id, 'denied')}
                    disabled={actionLoading === req.id}
                    className="px-4 py-1.5 bg-red-50 text-red-600 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-red-100 border border-red-200"
                  >
                    Ablehnen
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

