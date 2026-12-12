import { createHash, randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../prisma'
import {
  requireRole, resolveCustomerId, type SessionPayload, type SessionRole,
} from '../session'
import { tagIn } from '../zeitzone'
import { kinderschluesselEingerichtet } from './kinderschluessel'

/**
 * §305 Der Zugang der Eltern — die EINE Stelle, durch die jede Schnittstelle
 * unter `/api/eltern` muss.
 *
 * WER ELTERNFUNKTIONEN HAT
 * Nicht „wer die Rolle `sorgeberechtigt` hat", sondern: wer als
 * Sorgeberechtigte:r an einem Kind eingetragen und von der Einrichtung
 * bestätigt ist. Die Rolle entscheidet nur, ob jemand SONST noch etwas im
 * Programm tut.
 *
 * Das ist der Normalfall einer Kita und kein Sonderfall: Die Erzieherin,
 * deren eigenes Kind dieselbe Einrichtung besucht. Hinge der Eltern-Zugang
 * an der Rolle, bräuchte sie zwei Konten mit zwei Adressen — oder sie
 * verlöre beim Annehmen der Einladung ihr Mitarbeiterkonto (genau das täte
 * die allgemeine Einladung: sie überschreibt das Konto zur selben Adresse).
 *
 * WAS DAS TOR PRÜFT, IN DIESER REIHENFOLGE
 *   1. Angemeldet, und nicht OKUN. OKUN ist nie Elternteil eines Kindes
 *      seiner Kunden — und käme es je vor, dann mit einem eigenen Konto.
 *   2. Der Kunde hat die Kita-Edition, und der Schlüssel ist da — dieselben
 *      beiden Sperren wie auf der Seite der Einrichtung (`zugang.ts`).
 *   3. Es gibt mindestens ein Kind, an dem dieses Konto als BESTÄTIGTE:R
 *      Sorgeberechtigte:r steht und das noch betreut wird.
 *
 * Ein widerrufener Kontakt verliert damit den Zugang im selben Augenblick —
 * ohne dass jemand das Konto anfassen müsste.
 */

/** Wer überhaupt Elternteil sein kann. `okun` steht bewusst nicht darin. */
export const ELTERN_ROLLEN: SessionRole[] = ['sorgeberechtigt', 'employee', 'admin', 'company']

export interface ElternSitzung {
  session: SessionPayload
  customerId: string
  /** Die eigenen Kinder — mit dem Kontakt, über den dieses Konto an ihnen hängt. */
  kinder: { kindId: string; kontaktId: string }[]
}

/**
 * Die Kinder, an denen dieses Konto heute Elternrechte hat.
 *
 * Nur bestätigte Sorgeberechtigte, nur Kinder, deren Betreuung nicht beendet
 * ist. Ein „abholberechtigt" allein gibt keinen Zugang: Die Nachbarin mit
 * Vollmacht holt ab, sie meldet das Kind nicht krank und trägt keine
 * weiteren Abholer ein.
 */
export async function elternKinder(
  userId: string, customerId: string, tag: string = tagIn(new Date()),
): Promise<{ kindId: string; kontaktId: string }[]> {
  const kontakte = await prisma.kindKontakt.findMany({
    where: { userId, customerId, sorgeberechtigt: true, status: 'bestaetigt' },
    select: { id: true, kindId: true },
  })
  if (kontakte.length === 0) return []
  const betreut = await prisma.kind.findMany({
    where: {
      id: { in: kontakte.map(k => k.kindId) }, customerId,
      OR: [{ betreuungBis: null }, { betreuungBis: { gte: tag } }],
    },
    select: { id: true },
  })
  const noch = new Set(betreut.map(k => k.id))
  return kontakte
    .filter(k => noch.has(k.kindId))
    .map(k => ({ kindId: k.kindId, kontaktId: k.id }))
}

export async function requireEltern(req: NextRequest): Promise<ElternSitzung | NextResponse> {
  const session = requireRole(req, ELTERN_ROLLEN)
  if (session instanceof NextResponse) return session

  const customerId = await resolveCustomerId(session)
  if (!customerId) {
    return NextResponse.json(
      { error: 'Dieser Zugang gehört zu keiner Einrichtung.' }, { status: 403 })
  }
  const kunde = await prisma.customer.findUnique({
    where: { id: customerId }, select: { kitaEdition: true },
  })
  if (!kunde?.kitaEdition) {
    return NextResponse.json({
      error: 'Die Kita-Edition ist für diese Einrichtung nicht freigeschaltet.',
      code: 'KEINE_KITA_EDITION',
    }, { status: 403 })
  }
  if (!kinderschluesselEingerichtet()) {
    return NextResponse.json({
      error: 'Die Kita-Edition ist noch nicht fertig eingerichtet. Bitte in der '
        + 'Einrichtung melden.',
      code: 'KITA_SCHLUESSEL_FEHLT',
    }, { status: 503 })
  }

  const kinder = await elternKinder(session.userId, customerId)
  if (kinder.length === 0) {
    return NextResponse.json({
      error: 'Diesem Zugang ist kein Kind zugeordnet. Die Einrichtung kann das '
        + 'in der Kinderakte nachtragen.',
      code: 'KEIN_KIND',
    }, { status: 403 })
  }
  return { session, customerId, kinder }
}

/**
 * Das eigene Kind holen. Ein fremdes Kind und eines, das es nicht gibt,
 * sehen von außen gleich aus (404) — sonst ließe sich aus der Antwort
 * ablesen, welche Kennungen vergeben sind.
 */
export async function elternKind(e: ElternSitzung, kindId: unknown) {
  const nichtDa = NextResponse.json({ error: 'Kind nicht gefunden' }, { status: 404 })
  if (typeof kindId !== 'string' || !e.kinder.some(k => k.kindId === kindId)) return nichtDa
  const kind = await prisma.kind.findFirst({ where: { id: kindId, customerId: e.customerId } })
  return kind ?? nichtDa
}

// ── Die Einladung ──────────────────────────────────────────────────────────

/** Wie lange eine Einladung gilt, in Tagen — wie bei den Beschäftigten. */
export const EINLADUNG_TAGE = 7

/** Der Hash, unter dem ein Einladungs-Schlüssel gespeichert wird. */
export function einladungHash(schluessel: string): string {
  return createHash('sha256').update(`eltern-einladung:${schluessel}`).digest('hex')
}

/**
 * Ein neuer Einladungs-Schlüssel.
 *
 * Der Schlüssel geht in die E-Mail, in der Datenbank steht nur sein Hash.
 * Wer die Datenbank liest — eine Sicherung, ein Protokoll, ein neugieriger
 * Blick —, kann damit keine Einladung annehmen. Die Einladung beweist genau
 * eines: dass, wer sie annimmt, das Postfach lesen kann, an das sie ging.
 */
export function neueEinladung(jetzt: Date = new Date()) {
  const schluessel = randomBytes(32).toString('base64url')
  return {
    schluessel,
    hash: einladungHash(schluessel),
    bis: new Date(jetzt.getTime() + EINLADUNG_TAGE * 86400000),
  }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Eine E-Mail-Adresse in der Form, in der sie gespeichert wird — oder `null`. */
export function emailOderNull(wert: unknown): string | null {
  if (typeof wert !== 'string') return null
  const t = wert.trim().toLowerCase()
  return t.length <= 200 && EMAIL.test(t) ? t : null
}
