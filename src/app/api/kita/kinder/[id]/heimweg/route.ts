import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, kindHolen, KITA_LEITUNG } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { aktenfelderSperren } from '@/lib/kita/aktenfelderdaten'
import { heimwegFassungLesen, heimwegSchreiben } from '@/lib/kita/erklaerungsdaten'
import { heimwegPruefen } from '@/lib/kita/heimweg'
import { heimwegFassung, istFassung } from '@/lib/kita/heimwegfassung'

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
  /*
   * §357 Wer speichert, sagt, welchen Stand er gesehen hat (`heimwegfassung.ts`).
   * Die Angabe ist PFLICHT: Eine Sicherung, die ein Aufrufer weglassen kann,
   * ist keine — der nächste Bildschirm, der diese Schnittstelle ruft, hätte
   * sie nicht. Vorher gab es sie nicht, und gespeichert wurde, was kam.
   */
  if (!istFassung(roh.fassung)) {
    return NextResponse.json({
      error: 'Es fehlt die Angabe, von welchem Stand der Akte aus gespeichert wird. Bitte die Seite neu laden und die '
        + 'Änderung noch einmal eintragen.',
      grund: 'fassung_fehlt',
    }, { status: 400 })
  }
  const gesehen = roh.fassung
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

    // §357 Unter der Sperre, nach dem Kind, VOR dem Schreiben: Steht inzwischen
    // etwas anderes da, als der Aufrufer gesehen hat, wird nichts geschrieben.
    //
    // Der Satz sagt zuerst, WAS geschehen ist (nichts gespeichert). Die erste
    // Fassung begann mit dem Warum, in fast denselben Worten wie der Hinweis,
    // den die Akte gleich darunter zeigt — auf dem Bildschirmfoto standen zwei
    // Kästen mit demselben Satz untereinander.
    if (gesehen !== await heimwegFassungLesen(db, kind.id)) {
      return {
        ok: false as const, status: 409,
        rumpf: {
          error: 'Gespeichert ist nichts: In der Akte steht inzwischen ein anderer fester Heimweg als der, von dem '
            + 'aus gespeichert werden sollte. Bitte den Stand neu einlesen und die Änderung dann noch einmal eintragen.',
          grund: 'inzwischen_geaendert',
        },
      }
    }

    // §356 Das Schreiben selbst stand bis hierher an dieser Stelle. Seit die
    // Einrichtung auch eine Erklärung der Eltern übernehmen kann, gibt es
    // einen zweiten Weg dorthin — beide gehen durch `heimwegSchreiben`.
    const { geaendert, entfernt } = await heimwegSchreiben(db, {
      customerId: k.customerId, kindId: kind.id, woche: p.woche, userId: k.session.userId,
    })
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
    // §357 Die Fassung NACH dem Speichern — wer gleich weiterspeichert, braucht sie.
    fassung: heimwegFassung(p.woche),
  })
}
