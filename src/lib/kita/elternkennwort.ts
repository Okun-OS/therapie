import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../prisma'
import { logAudit } from '../audit'
import { verifyPassword } from '../auth'
import {
  kennungAus, pruefeSperre, zaehleFehlversuch, versucheLoeschen, alteVersucheWegraeumen,
} from '../anmeldeschutz-db'
import type { ElternSitzung } from './elternzugang'

/**
 * §356 Das Kennwort noch einmal — für alles, was Eltern mit ihrem Namen
 * bestätigen.
 *
 * WOHER
 * Der Ablauf stand bis hierher in `POST /api/eltern/kontakte` (§308, die
 * Dauervollmacht). Mit der Erklärung zum Heimweg gibt es eine zweite Stelle,
 * die dasselbe braucht. Zweimal dieselben fünfunddreißig Zeilen hieße: Wer
 * an der einen die Sperre ändert, vergisst die andere — und dann ist die
 * vergessene der Ort, an dem sich das Kennwort ungestört durchprobieren
 * lässt. Deshalb EINE Stelle.
 *
 * WAS SIE TUT, IN DIESER REIHENFOLGE
 *   1. Fehlt das Kennwort, ist das kein Versuch (400).
 *   2. Erst die Sperre, dann der teure Vergleich — wie bei der Anmeldung.
 *      Dieselbe Kennung wie dort: Fehlversuche hier und dort zählen zusammen.
 *   3. Ein falsches Kennwort zählt, steht im Protokoll und endet mit 401.
 *   4. Ein richtiges löscht die Zählung.
 *
 * Zurück kommt `null`, wenn das Kennwort stimmt — sonst die Antwort, mit der
 * die Route endet.
 */
export async function kennwortBestaetigen(
  req: NextRequest, e: ElternSitzung, passwort: unknown,
  wo: { entityType: string; wo: string; bitte: string },
): Promise<NextResponse | null> {
  if (typeof passwort !== 'string' || !passwort) {
    return NextResponse.json({ error: wo.bitte, code: 'KENNWORT_FEHLT' }, { status: 400 })
  }
  const kennung = kennungAus(e.session.email, req.headers)
  const sperre = await pruefeSperre(kennung)
  if (sperre.gesperrt) {
    return NextResponse.json(
      { error: sperre.meldung, gesperrtBis: sperre.bis?.toISOString() },
      {
        status: 429,
        headers: sperre.bis
          ? { 'Retry-After': String(Math.max(1, Math.ceil((sperre.bis.getTime() - Date.now()) / 1000))) }
          : {},
      },
    )
  }
  const konto = await prisma.user.findUnique({
    where: { id: e.session.userId }, select: { passwordHash: true },
  })
  if (!konto || !(await verifyPassword(passwort, konto.passwordHash))) {
    await zaehleFehlversuch(kennung)
    alteVersucheWegraeumen().catch(() => undefined)
    await logAudit({
      userId: e.session.userId, userEmail: e.session.email, userRole: e.session.role,
      action: 'login_failed', entityType: wo.entityType,
      customerId: e.customerId, details: { wo: wo.wo },
    })
    return NextResponse.json({ error: 'Das Kennwort stimmt nicht.', code: 'KENNWORT_FALSCH' }, { status: 401 })
  }
  await versucheLoeschen(kennung)
  return null
}
