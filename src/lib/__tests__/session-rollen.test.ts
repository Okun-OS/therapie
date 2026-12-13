/**
 * §297 Wer durch `requireRole` kommt — und wer nicht.
 *
 * Diese Prüfung gibt es, weil sich die Bedeutung von „keine Rollenliste"
 * geändert hat: von „jeder Angemeldete" zu „jeder Beschäftigte". 101
 * Schnittstellen hängen an dieser einen Bedeutung. Wird sie beim nächsten
 * Umbau versehentlich zurückgedreht, öffnen sich alle 101 für Eltern, ohne
 * dass eine einzige davon angefasst wurde — und genau das muss hier rot
 * werden, nicht erst im Betrieb.
 */

import { describe, it, expect } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'
import {
  requireRole, createSessionToken, BESCHAEFTIGTEN_ROLLEN, type SessionRole,
} from '../session'

function anfrage(rolle: string, pfad = '/api/irgendwas'): NextRequest {
  const marke = createSessionToken({
    userId: 'u-1', email: 'pruefung@example.org', role: rolle as SessionRole,
  })
  return new NextRequest(`http://localhost${pfad}`, {
    headers: { cookie: `okun_session=${marke}` },
  })
}

function status(ergebnis: unknown): number | 'durch' {
  return ergebnis instanceof NextResponse ? ergebnis.status : 'durch'
}

describe('requireRole ohne Rollenliste', () => {
  it.each(['employee', 'admin', 'company', 'okun'])(
    'lässt die Beschäftigten-Rolle %s durch — wie bisher', rolle => {
      expect(status(requireRole(anfrage(rolle)))).toBe('durch')
    })

  it('weist ein Elternteil ab', () => {
    /*
     * DER KERN. Vor §297 kam hier „durch" heraus — und damit an 101
     * Schnittstellen, darunter die Stechuhr.
     */
    expect(status(requireRole(anfrage('sorgeberechtigt')))).toBe(403)
  })

  it('weist auch eine Rolle ab, die es noch gar nicht gibt', () => {
    /*
     * Der Grund für die POSITIVLISTE. Stünde in `requireRole` „alle außer
     * Eltern", käme eine künftige Rolle hier durch, und die Lücke von §297
     * wäre mit der nächsten Erweiterung wieder da.
     */
    expect(status(requireRole(anfrage('irgendetwas-neues')))).toBe(403)
  })

  it('eine leere Liste zählt wie keine Liste', () => {
    // `requireRole(req, [])` darf kein Hintereingang sein.
    expect(status(requireRole(anfrage('sorgeberechtigt'), []))).toBe(403)
    expect(status(requireRole(anfrage('employee'), []))).toBe('durch')
  })

  it('ohne Sitzung bleibt es 401 und wird nicht zu 403', () => {
    // Der Unterschied sagt dem Aufrufer, ob er sich anmelden oder
    // aufgeben soll.
    const ohne = new NextRequest('http://localhost/api/irgendwas')
    expect(status(requireRole(ohne))).toBe(401)
  })
})

describe('requireRole mit Rollenliste', () => {
  it('lässt ein Elternteil durch, wenn es ausdrücklich genannt ist', () => {
    // So — und nur so — entsteht eine Schnittstelle für Eltern.
    expect(status(requireRole(anfrage('sorgeberechtigt'), ['sorgeberechtigt'])))
      .toBe('durch')
  })

  it('GEGENPROBE: eine Eltern-Schnittstelle steht Beschäftigten nicht offen', () => {
    // Die Trennung gilt in beide Richtungen. Eine Fachkraft hat im
    // Eltern-Bereich so wenig verloren wie ein Elternteil in der Lohnliste.
    expect(status(requireRole(anfrage('employee'), ['sorgeberechtigt']))).toBe(403)
    expect(status(requireRole(anfrage('admin'), ['sorgeberechtigt']))).toBe(403)
  })

  it('eine ausdrückliche Beschäftigten-Liste gilt unverändert', () => {
    expect(status(requireRole(anfrage('admin'), ['admin', 'okun']))).toBe('durch')
    expect(status(requireRole(anfrage('employee'), ['admin', 'okun']))).toBe(403)
    expect(status(requireRole(anfrage('sorgeberechtigt'), ['admin', 'okun']))).toBe(403)
  })
})

describe('BESCHAEFTIGTEN_ROLLEN', () => {
  it('enthält genau die vier bisherigen Rollen', () => {
    expect([...BESCHAEFTIGTEN_ROLLEN].sort())
      .toEqual(['admin', 'company', 'employee', 'okun'])
  })

  it('enthält die Eltern-Rolle NICHT', () => {
    /*
     * Wer diese Zeile ändern will, will 101 Schnittstellen für Eltern
     * öffnen. Das kann richtig sein — aber dann für jede einzeln, mit einer
     * ausdrücklichen Liste, und nicht hier.
     */
    expect(BESCHAEFTIGTEN_ROLLEN).not.toContain('sorgeberechtigt')
  })
})
