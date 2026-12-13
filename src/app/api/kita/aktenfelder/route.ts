import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, nurTraeger, KITA_LEITUNG } from '@/lib/kita/zugang'
import { AKTENFELDER, feldPruefen } from '@/lib/kita/aktenfelder'
import { aktenfelderSperren, eintraegeJeFeld, felderVon } from '@/lib/kita/aktenfelderdaten'

export const dynamic = 'force-dynamic'

/**
 * §328 Die freien Felder der Kinderakte — die Liste und das Anlegen.
 *
 *   GET   die Felder des Trägers, mit der Zahl der Einträge je Feld
 *   POST  ein Feld anlegen — nur die Träger-Ebene
 *
 * WER SIE ANLEGT
 * Der Träger, nicht die Leitung eines Hauses: Ein Feld gilt für alle Häuser,
 * und mit jedem Feld entscheidet jemand, WELCHE Angaben über Kinder die
 * Einrichtung führt und wer sie sieht. Die Leitung liest die Liste — sie
 * füllt die Felder in der Akte.
 *
 * DIE RÜCKFRAGE
 * Klingt ein Feld nach Gesundheit, Religion oder Herkunft und wird nicht als
 * besondere Angabe angelegt, antwortet die Schnittstelle mit 409 und dem
 * Grund `besonders_fragen`. Mit `trotzdem: true` wird es so angelegt — das
 * Programm kann nicht wissen, ob „Schimpfwort der Woche" eine Impfung meint.
 *
 * UNTER DER SPERRE
 * Gezählt, geprüft und angelegt wird in EINER Transaktion, unter der Sperre
 * des Trägers (`aktenfelderSperren`): Zwei Anfragen im selben Augenblick
 * ergeben nicht das sechsundzwanzigste Feld und nicht denselben Namen
 * zweimal.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const [felder, eintraege] = await Promise.all([felderVon(k.customerId), eintraegeJeFeld(k.customerId)])
  return NextResponse.json({
    felder: felder.map(f => ({ ...f, eintraege: eintraege[f.id] ?? 0 })),
    darfAendern: k.traeger,
    hoechstens: AKTENFELDER.hoechstens,
  })
}

export async function POST(req: NextRequest) {
  const k = await requireKita(req, ['company'])
  if (k instanceof NextResponse) return k
  const gesperrt = nurTraeger(k)
  if (gesperrt) return gesperrt

  const roh = await req.json().catch(() => ({})) as Record<string, unknown>
  const ergebnis = await prisma.$transaction(async db => {
    await aktenfelderSperren(db, k.customerId)
    const vorhandene = await db.kitaAktenfeld.findMany({
      where: { customerId: k.customerId }, select: { name: true, sortOrder: true },
    })
    if (vorhandene.length >= AKTENFELDER.hoechstens) return { art: 'zu_viele' as const }
    const p = feldPruefen(roh, vorhandene.map(f => f.name), roh.trotzdem === true)
    if (!p.ok) return { art: 'abgewiesen' as const, text: p.text, grund: p.grund }
    const feld = await db.kitaAktenfeld.create({
      data: {
        customerId: k.customerId, ...p.feld,
        sortOrder: vorhandene.reduce((m, f) => Math.max(m, f.sortOrder), 0) + 1,
        angelegtVon: k.session.userId,
      },
    })
    return { art: 'angelegt' as const, feld }
  })
  if (ergebnis.art === 'zu_viele') {
    return NextResponse.json({
      error: `Mehr als ${AKTENFELDER.hoechstens} freie Felder führt die Akte nicht. Bitte zuerst eines streichen.`,
      grund: 'zu_viele',
    }, { status: 409 })
  }
  if (ergebnis.art === 'abgewiesen') {
    return NextResponse.json({ error: ergebnis.text, grund: ergebnis.grund }, { status: ergebnis.grund === 'besonders_fragen' ? 409 : 400 })
  }
  const feld = ergebnis.feld
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'create', entityType: 'KitaAktenfeld', entityId: feld.id, customerId: k.customerId,
    details: {
      name: feld.name, art: feld.art, sichtbarFuer: feld.sichtbarFuer, besonders: feld.besonders, grundlage: feld.grundlage,
      // Ob die Rückfrage übergangen wurde — damit sich später sagen lässt, dass sie gestellt war.
      rueckfrageUebergangen: roh.trotzdem === true && !feld.besonders ? true : undefined,
    },
  })
  return NextResponse.json({ ok: true, id: feld.id }, { status: 201 })
}
