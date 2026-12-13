import { prisma } from './prisma'

/*
 * §354 `notify`: Das Programm hat auf Wunsch eines Menschen etwas verschickt
 * (die E-Mail an die Eltern zu einem Termin, einer Abstimmung, einer Liste).
 * Ein eigenes Wort, weil dabei nichts geändert wird — unter `update` läse
 * sich der Eintrag, als hätte jemand am Termin etwas umgestellt. In den
 * Einzelheiten steht, an wie viele Konten es ging, nie an welche.
 */
export type AuditAction = 'create' | 'update' | 'delete' | 'login_failed' | 'export' | 'legal_contract' | 'notify'

interface AuditParams {
  userId: string
  userEmail: string
  userRole: string
  action: AuditAction
  entityType: string
  entityId?: string
  customerId?: string
  details?: object
}

export async function logAudit(params: AuditParams): Promise<void> {
  try {
    await prisma.auditLog.create({ data: params })
  } catch (err) {
    console.error('audit log write failed:', err)
  }
}
