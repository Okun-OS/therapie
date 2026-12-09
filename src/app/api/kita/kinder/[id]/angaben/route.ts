import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, kindHolen, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { wertPruefen } from '@/lib/kita/aktenfelder'
import { aktenfelderSperren, angabenSchreiben, felderVon, type Feldzeile } from '@/lib/kita/aktenfelderdaten'

export const dynamic = 'force-dynamic'

/**
 * §328 Die weiteren Angaben eines Kindes — die Einträge in den freien Feldern
 * des Trägers.
 *
 *   PUT /api/kita/kinder/[id]/angaben   { angaben: [{ feldId, wert, einwilligungAm? }] }
 *
 * Gelesen werden sie mit der Akte (`GET /api/kita/kinder/[id]`). Geschrieben
 * wird nur, was mitkommt: Ein Feld, das in der Anfrage fehlt, bleibt, wie es
 * ist; ein leerer Wert löscht den Eintrag.
 *
 * ALLES ODER NICHTS
 * Ist EINE Angabe ungültig — eine besondere ohne den Tag der Einwilligung —,
 * wird keine gespeichert. Sonst stünde nach einem Fehler die halbe Akte da,
 * und niemand wüsste, welche Hälfte.
 *
 * NACH DEM ENDE DER BETREUUNG
 * werden keine Angaben mehr geführt: Der tägliche Lauf löscht sie dann
 * ohnehin, und was heute eingetragen würde, wäre morgen weg.
 *
 * UNTER DER SPERRE
 * Die Felder werden in derselben Transaktion gelesen, in der geschrieben
 * wird, unter der Sperre des Trägers (`aktenfelderSperren`). Sonst könnte ein
 * Eintrag zu einem Feld entstehen, das der Träger im selben Augenblick
 * streicht — oder dessen Art er eben ändert, weil „noch nichts eingetragen"
 * ist. Auch das KIND wird darin noch einmal gelesen: Wird es eben restlos
 * entfernt (`kindRestlosEntfernen` nimmt dieselbe Sperre), bliebe sonst ein
 * Eintrag ohne Kind liegen.
 */
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const kind = await kindHolen(k, params.id)
  if (kind instanceof NextResponse) return kind

  const { tag: heute } = jetztImBetrieb()
  const roh = await req.json().catch(() => ({})) as Record<string, unknown>
  if (!Array.isArray(roh.angaben)) return NextResponse.json({ error: 'Es fehlen die Angaben.' }, { status: 400 })
  const eintraege = roh.angaben as Record<string, unknown>[]

  const ergebnis = await prisma.$transaction(async db => {
    await aktenfelderSperren(db, k.customerId)
    const jetzt = await db.kind.findUnique({ where: { id: kind.id }, select: { betreuungBis: true } })
    if (!jetzt) return { ok: false as const, status: 404, rumpf: { error: 'Kind nicht gefunden' } }
    if (jetzt.betreuungBis && jetzt.betreuungBis < heute) {
      return {
        ok: false as const, status: 409,
        rumpf: {
          error: 'Die Betreuung dieses Kindes ist beendet. Weitere Angaben werden dann nicht mehr geführt — sie werden mit dem '
            + 'Ende der Betreuung gelöscht.',
          grund: 'betreuung_beendet',
        },
      }
    }
    const felder = await felderVon(k.customerId, db)
    const angaben: { feld: Feldzeile; wert: string | null; einwilligungAm: string | null }[] = []
    const gesehen = new Set<string>()
    for (const eintrag of eintraege) {
      const feld = felder.find(f => f.id === eintrag?.feldId)
      // Ein fremdes Feld und eines, das es nicht gibt, sehen gleich aus.
      if (!feld) return { ok: false as const, status: 400, rumpf: { error: 'Dieses Feld gibt es nicht.', grund: 'kein_feld' } }
      if (gesehen.has(feld.id)) return { ok: false as const, status: 400, rumpf: { error: `„${feld.name}" steht doppelt in der Anfrage.` } }
      gesehen.add(feld.id)
      const p = wertPruefen(feld, eintrag.wert, eintrag.einwilligungAm, heute)
      if (!p.ok) return { ok: false as const, status: 400, rumpf: { error: p.text, grund: p.grund, feldId: feld.id } }
      angaben.push({ feld, wert: p.wert, einwilligungAm: p.einwilligungAm })
    }
    return { ok: true as const, geaendert: await angabenSchreiben(db, { customerId: k.customerId, kindId: kind.id, von: k.session.userId, angaben }) }
  })
  if (!ergebnis.ok) return NextResponse.json(ergebnis.rumpf, { status: ergebnis.status })
  const { geaendert } = ergebnis

  if (geaendert.length > 0) {
    await logAudit({
      userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
      action: 'update', entityType: 'Kind', entityId: kind.id, customerId: k.customerId,
      // Welche Felder, nicht welche Werte — wie bei den Stammdaten.
      details: { angaben: geaendert },
    })
  }
  return NextResponse.json({ ok: true, geaendert: geaendert.length })
}
