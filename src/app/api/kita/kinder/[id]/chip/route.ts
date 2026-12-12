import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, kindHolen, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { aktenfelderSperren } from '@/lib/kita/aktenfelderdaten'
import { chipnummerPruefen } from '@/lib/kita/chip'
import { chipEntfernen, chipZuweisen } from '@/lib/kita/chipdaten'

export const dynamic = 'force-dynamic'

/**
 * §390 Der Chip eines Kindes.
 *
 *   PUT    /api/kita/kinder/[id]/chip   { nummer, ersetzen? }   zuweisen — ersetzen nur ausdrücklich
 *   DELETE /api/kita/kinder/[id]/chip                wegnehmen (verloren, zurückgegeben)
 *
 * Gelesen wird er mit der Akte (`GET /api/kita/kinder/[id]`) — ein Abruf,
 * ein Eintrag im Zugriffsprotokoll. Und auch dort steht nie die Nummer: nur,
 * auf welche vier Zeichen sie endet und seit wann das Kind den Chip hat.
 *
 * §1 NUR DIE LEITUNG
 * Wer einen Chip zuweist, legt fest, wer sich als dieses Kind anmelden kann.
 * Das ist dieselbe Hand, die auch die Abholberechtigten einträgt.
 *
 * §2 UNTER DER SPERRE DES TRÄGERS, UND DAS KIND WIRD DARIN NOCH EINMAL GELESEN
 * Dieselbe Sperre wie beim Heimweg (§351) und aus demselben Grund:
 * `kindRestlosEntfernen` nimmt sie auch — ohne sie könnte ein Chip NACH dem
 * Entfernen des Kindes entstehen und läge dann ohne Kind da. Dieselbe Sperre
 * stellt auch zwei Fenster hintereinander, die demselben Kind oder zwei
 * Kindern denselben Chip geben wollen.
 *
 * §3 NACH DEM ENDE DER BETREUUNG
 * wird kein Chip mehr zugewiesen: Der tägliche Lauf nimmt ihn dann weg, und
 * was heute zugewiesen würde, wäre morgen fort. Wegnehmen geht immer.
 *
 * §4 ERSETZT WIRD NUR AUSDRÜCKLICH
 * Hat das Kind schon einen anderen Chip, wird ohne `ersetzen: true` nichts
 * geschrieben (409 „hat_schon") — die Antwort nennt, worauf der vorhandene
 * endet. `chipZuweisen` erklärt, warum.
 *
 * §5 IM PROTOKOLL DER ÄNDERUNGEN STEHT, DASS — NICHT, WELCHER
 * Die Nummer ist der Schlüssel (`KindChip` im Schema). Sie steht weder in
 * der Tabelle noch in einem Protokoll.
 */
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const kind = await kindHolen(k, params.id)
  if (kind instanceof NextResponse) return kind

  const roh = await req.json().catch(() => ({})) as Record<string, unknown>
  const p = chipnummerPruefen(roh.nummer)
  if (!p.ok) return NextResponse.json({ error: p.text }, { status: 400 })
  const { tag: heute } = jetztImBetrieb()

  const ergebnis = await prisma.$transaction(async db => {
    await aktenfelderSperren(db, k.customerId)
    const jetzt = await db.kind.findUnique({ where: { id: kind.id }, select: { betreuungBis: true } })
    if (!jetzt) return { ok: false as const, status: 404, rumpf: { error: 'Kind nicht gefunden' } }
    if (jetzt.betreuungBis && jetzt.betreuungBis < heute) {
      return {
        ok: false as const, status: 409,
        rumpf: {
          error: 'Die Betreuung dieses Kindes ist beendet. Ein Chip wird dann nicht mehr zugewiesen — er wird mit dem '
            + 'Ende der Betreuung entfernt.',
          grund: 'betreuung_beendet',
        },
      }
    }
    const z = await chipZuweisen(db, {
      customerId: k.customerId, kindId: kind.id, nummer: p.nummer, endung: p.endung, userId: k.session.userId,
      ersetzen: roh.ersetzen === true,
    })
    if (!z.ok && z.grund === 'hat_schon') {
      return {
        ok: false as const, status: 409,
        rumpf: {
          error: `Zugewiesen ist nichts: Dieses Kind hat schon einen Chip (seine Nummer endet auf ${z.chip.endung}). `
            + 'Soll der neue ihn ersetzen, bitte ausdrücklich „ersetzen" wählen — der bisherige meldet dann niemanden mehr an.',
          grund: 'hat_schon',
          chip: z.chip,
        },
      }
    }
    if (!z.ok) {
      return {
        ok: false as const, status: 409,
        rumpf: {
          error: 'Dieser Chip gehört schon einem anderen Kind. Zugewiesen ist nichts — bitte den Chip dort zuerst '
            + 'wegnehmen oder einen anderen nehmen.',
          grund: 'vergeben',
        },
      }
    }
    return z
  })
  if (!ergebnis.ok) return NextResponse.json(ergebnis.rumpf, { status: ergebnis.status })

  if (ergebnis.geaendert) {
    await logAudit({
      userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
      action: 'update', entityType: 'Kind', entityId: kind.id, customerId: k.customerId,
      details: { chip: ergebnis.ersetzt ? 'ersetzt' : 'zugewiesen' },
    })
  }
  return NextResponse.json({ ok: true, geaendert: ergebnis.geaendert, chip: ergebnis.chip })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const kind = await kindHolen(k, params.id)
  if (kind instanceof NextResponse) return kind

  const entfernt = await prisma.$transaction(async db => {
    await aktenfelderSperren(db, k.customerId)
    return chipEntfernen(db, kind.id)
  })
  if (entfernt) {
    await logAudit({
      userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
      action: 'update', entityType: 'Kind', entityId: kind.id, customerId: k.customerId,
      details: { chip: 'entfernt' },
    })
  }
  return NextResponse.json({ ok: true, entfernt })
}
