import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, kindHolen, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { kitaEntschluesseln, kitaVerschluesselnOderNull } from '@/lib/kita/kinderschluessel'
import { aktenfelderSperren } from '@/lib/kita/aktenfelderdaten'
import { heimwegPruefen } from '@/lib/kita/heimweg'

export const dynamic = 'force-dynamic'

/**
 * §351 Der feste Heimweg eines Kindes.
 *
 *   PUT /api/kita/kinder/[id]/heimweg   { heimweg: [{ wochentag, um, art, hinweis? }] }
 *
 * Gelesen wird er mit der Akte (`GET /api/kita/kinder/[id]`) — ein Abruf,
 * ein Eintrag im Zugriffsprotokoll.
 *
 * §1 DIE GANZE WOCHE AUF EINMAL
 * Was nicht mitkommt, gilt nicht mehr (`heimwegPruefen`). Eine leere Liste
 * nimmt alles zurück.
 *
 * §2 WAS SICH NICHT GEÄNDERT HAT, BLEIBT LIEGEN
 * Jede Zeile trägt, wer sie eingetragen hat und wann. Würde beim Speichern
 * die ganze Woche gelöscht und neu geschrieben, stünde nach einer Änderung
 * am Freitag auch am Montag der Name von heute — und die Auskunft sagte über
 * eine Vereinbarung vom September, sie sei von gestern.
 *
 * §3 UNTER DER SPERRE DES TRÄGERS, UND DAS KIND WIRD DARIN NOCH EINMAL GELESEN
 * Dieselbe Sperre wie bei den weiteren Angaben (§328), aus demselben Grund:
 * `kindRestlosEntfernen` nimmt sie auch. Ohne sie könnte eine Zeile NACH dem
 * Entfernen des Kindes entstehen — sie läge dann ohne Kind da, in keiner
 * Akte und in keiner Auskunft. Dieselbe Sperre stellt auch zwei Fenster
 * hintereinander, die dieselbe Woche speichern.
 *
 * §4 NACH DEM ENDE DER BETREUUNG
 * wird kein Heimweg mehr geführt: Der tägliche Lauf löscht ihn dann, und was
 * heute eingetragen würde, wäre morgen weg.
 */
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const kind = await kindHolen(k, params.id)
  if (kind instanceof NextResponse) return kind

  const roh = await req.json().catch(() => ({})) as Record<string, unknown>
  const p = heimwegPruefen(roh.heimweg)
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
          error: 'Die Betreuung dieses Kindes ist beendet. Ein Heimweg wird dann nicht mehr geführt — er wird mit dem '
            + 'Ende der Betreuung gelöscht.',
          grund: 'betreuung_beendet',
        },
      }
    }

    const bisher = await db.kindHeimweg.findMany({ where: { kindId: kind.id } })
    const geaendert: number[] = []
    const entfernt: number[] = []
    for (const alt of bisher) {
      const neu = p.woche.find(h => h.wochentag === alt.wochentag)
      const gleich = !!neu && neu.um === alt.um && neu.art === alt.art
        && neu.hinweis === kitaEntschluesseln(alt.hinweisVerschluesselt)
      if (gleich) continue
      await db.kindHeimweg.delete({ where: { id: alt.id } })
      if (!neu) entfernt.push(alt.wochentag)
    }
    for (const neu of p.woche) {
      const alt = bisher.find(h => h.wochentag === neu.wochentag)
      const gleich = !!alt && neu.um === alt.um && neu.art === alt.art
        && neu.hinweis === kitaEntschluesseln(alt.hinweisVerschluesselt)
      if (gleich) continue
      await db.kindHeimweg.create({
        data: {
          customerId: k.customerId, kindId: kind.id, wochentag: neu.wochentag, um: neu.um, art: neu.art,
          hinweisVerschluesselt: kitaVerschluesselnOderNull(neu.hinweis),
          eingetragenVon: k.session.userId,
        },
      })
      geaendert.push(neu.wochentag)
    }
    return { ok: true as const, geaendert, entfernt }
  })
  if (!ergebnis.ok) return NextResponse.json(ergebnis.rumpf, { status: ergebnis.status })

  if (ergebnis.geaendert.length + ergebnis.entfernt.length > 0) {
    await logAudit({
      userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
      action: 'update', entityType: 'Kind', entityId: kind.id, customerId: k.customerId,
      // Welche Tage, nicht was dort steht — wie bei den Stammdaten.
      details: { heimweg: { geaendert: ergebnis.geaendert, entfernt: ergebnis.entfernt } },
    })
  }
  return NextResponse.json({
    ok: true, geaendert: ergebnis.geaendert.length + ergebnis.entfernt.length, heimweg: p.woche,
  })
}
