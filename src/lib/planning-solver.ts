import type { PlanningRuleModel, GenerierterPlan } from '@/lib/company-model-types'
import { checkCapabilities } from '@/lib/solver-capabilities'

export async function solvePlan(ruleModel: PlanningRuleModel): Promise<GenerierterPlan> {
  const solverUrl = process.env.SOLVER_SERVICE_URL
  if (!solverUrl) {
    throw new Error(
      'Solver-Service nicht konfiguriert. Bitte SOLVER_SERVICE_URL als Umgebungsvariable setzen ' +
      '(Beispiel: http://localhost:8080 für lokale Entwicklung).',
    )
  }

  // §86: Der Solver läuft als eigener Dienst. Nach einem Deploy, einem Neustart
  // oder aus dem Ruhezustand heraus antwortet das Railway-Gateway kurzzeitig mit
  // 502/503/504, obwohl der Dienst gleich darauf bereit ist. Statt den Nutzer
  // mit "HTTP 502" abzuweisen: aufwärmen und mit Backoff erneut versuchen.
  const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

  const warmUp = async () => {
    try {
      await fetch(`${solverUrl}/health`, { signal: AbortSignal.timeout(5_000) })
    } catch { /* egal — nur ein Weckruf */ }
  }

  const ATTEMPTS = 3
  const RETRY_STATUS = new Set([502, 503, 504])
  let resp: Response | null = null
  let lastProblem = ''

  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      resp = await fetch(`${solverUrl}/solve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ruleModel),
        signal: AbortSignal.timeout(60_000),
      })
    } catch (err) {
      lastProblem = `nicht erreichbar (${err instanceof Error ? err.message : String(err)})`
      resp = null
    }

    if (resp && resp.ok) break

    if (resp && !RETRY_STATUS.has(resp.status)) {
      // Echter Fehler des Solvers (z.B. 400/500) — kein Wiederholen
      let detail = ''
      try { detail = (await resp.json()).detail ?? '' } catch { /* ignore */ }
      throw new Error(`Solver-Service Fehler (HTTP ${resp.status})${detail ? ': ' + detail : ''}`)
    }

    if (resp) lastProblem = `Gateway-Fehler HTTP ${resp.status}`
    if (attempt < ATTEMPTS) {
      console.warn(`[planning-solver] Versuch ${attempt}/${ATTEMPTS} fehlgeschlagen (${lastProblem}) — warte und wecke den Dienst`)
      await warmUp()
      await sleep(attempt * 3_000) // 3s, dann 6s
    }
  }

  if (!resp || !resp.ok) {
    throw new Error(
      `Der Rechendienst für Dienstpläne war nicht erreichbar (${lastProblem}). ` +
      'Er startet nach einer Aktualisierung kurz neu — bitte in etwa einer Minute erneut versuchen. ' +
      'Bleibt es dabei, prüfe in Railway, ob der Dienst "solver" läuft.',
    )
  }

  const plan = await resp.json() as GenerierterPlan

  // Surface INFEASIBLE diagnosis as a structured error
  const infeasibleDecision = plan.decisions?.find(d => d.typ === 'infeasible')
  if (infeasibleDecision) {
    throw new Error(infeasibleDecision.beschreibung)
  }

  // §97: Läuft der Rechendienst in einer älteren Fassung als die App, können
  // individuelle Regeln wirkungslos bleiben, ohne dass irgendwo ein Fehler
  // auftaucht — genau so entstand ein Plan mit drei Spätdiensten trotz aktiver
  // Regel. Der Abgleich hängt sich deshalb als deutlicher Hinweis an den Plan.
  /*
   * §293 Auch genehmigte Dienstwünsche brauchen diesen Abgleich.
   *
   * Vorher stand hier nur `customConstraints`. Ein Rechendienst ohne die
   * Fähigkeit `feste-wuensche` nimmt einen genehmigten Wunsch als Vorliebe
   * unter anderen und übergeht ihn — die Leitung hätte eine Zusage gegeben,
   * die der Plan nicht hält, und nichts würde darauf hinweisen. Das ist
   * derselbe Fehler, den §97 für Regeln abgefangen hat.
   */
  const genehmigteWuensche = ruleModel.mitarbeiter
    .reduce((n, m) => n + (m.wuensche ?? []).filter(w => w.genehmigt).length, 0)

  if ((ruleModel.customConstraints?.length ?? 0) > 0 || genehmigteWuensche > 0) {
    const pruefung = checkCapabilities(await ladeCapabilities(solverUrl))
    if (!pruefung.ok) {
      const teile: string[] = []
      if ((ruleModel.customConstraints?.length ?? 0) > 0) {
        teile.push(`${ruleModel.customConstraints!.length} individuelle Regel(n)`)
      }
      if (genehmigteWuensche > 0) {
        teile.push(`${genehmigteWuensche} genehmigte(r) Dienstwunsch/-wünsche`)
      }
      plan.decisions = [
        {
          typ: 'solver_veraltet',
          beschreibung:
            `Achtung: ${teile.join(' und ')} waren vorgegeben, `
            + `aber sie sind möglicherweise wirkungslos geblieben. ${pruefung.hinweis}`,
        },
        ...(plan.decisions ?? []),
      ]
    }
  }

  /*
   * §293 Wünsche, die in diesem Zeitraum gar nicht planbar sind, gehören in
   * dieselbe Liste wie alles andere, was der Plan zu sagen hat.
   *
   * Vorher landete dieser Fall nur in der Serverausgabe (`console.warn`) —
   * und die liest niemand, der gerade einen Dienstplan erstellt. Ein Wunsch,
   * den der Plan nicht erfüllen KANN, ist eine Auskunft und kein Grund zum
   * Schweigen.
   */
  for (const u of ruleModel.unerfuellbareWuensche ?? []) {
    plan.decisions = [
      ...(plan.decisions ?? []),
      {
        typ: u.genehmigt ? 'genehmigter_wunsch_gebrochen' : 'wunsch_nicht_planbar',
        beschreibung:
          `${u.genehmigt ? 'GENEHMIGTER Dienstwunsch' : 'Dienstwunsch'} von `
          + `${u.mitarbeiter} (${u.datum}, „${u.gewuenscht}") ist in diesem `
          + `Zeitraum nicht planbar: ${u.grund}`,
      },
    ]
  }

  return plan
}

// §97: Version/Fähigkeiten des Rechendienstes abfragen. Antwortet er nicht oder
// ohne Versionsangabe, gilt er als veraltet — dann ist Schweigen das Risiko.
async function ladeCapabilities(solverUrl: string): Promise<{ solverVersion?: number; features?: string[] } | null> {
  for (const pfad of ['/version', '/health']) {
    try {
      const r = await fetch(`${solverUrl}${pfad}`, { signal: AbortSignal.timeout(5_000) })
      if (!r.ok) continue
      const daten = await r.json() as { solverVersion?: number; features?: string[] }
      if (typeof daten?.solverVersion === 'number') return daten
    } catch { /* nächster Pfad */ }
  }
  return null
}
