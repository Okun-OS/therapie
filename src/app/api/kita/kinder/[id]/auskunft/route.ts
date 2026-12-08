import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import {
  requireKita, kindHolen, zugriffFesthalten, KITA_LEITUNG,
} from '@/lib/kita/zugang'
import {
  kinderAuskunft, KINDER_DATENARTEN, aufbewahrungJahre, stichtag,
} from '@/lib/kita/loeschkonzept'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { inWorten, zeitpunkt } from '@/lib/kita/auskunftsworte'

export const dynamic = 'force-dynamic'

/**
 * §300 Auskunft über ein Kind (Art. 15 DSGVO).
 *
 *   GET /api/kita/kinder/[id]/auskunft
 *
 * Auskunftsberechtigt ist das Kind, vertreten durch die Sorgeberechtigten.
 * Die Leitung erzeugt die Auskunft und händigt sie aus — bis Eltern eigene
 * Zugänge haben (Stufe 2), ist das der Weg.
 *
 * Abgearbeitet wird der Katalog (`kita/loeschkonzept.ts`), nicht eine Liste
 * von Tabellen an dieser Stelle. Kommt ein Modell mit `kindId` dazu und
 * fehlt im Katalog, schlägt der Test an — und was im Katalog steht, steht
 * damit auch hier.
 *
 * WAS NICHT DRINSTEHT
 * Welche Fachkraft die Daten geöffnet hat. Die Auskunft nennt, DASS und
 * WANN — der Name wäre eine Auskunft über einen Dritten. Im Verdachtsfall
 * klärt das der Träger über das Zugriffsprotokoll.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const kind = await kindHolen(k, params.id)
  if (kind instanceof NextResponse) return kind

  const daten = await kinderAuskunft(kind.id)
  const e = await prisma.orgSettings.findUnique({
    where: { customerId: k.customerId },
    select: { kitaAufbewahrungJahre: true, organizationName: true },
  })
  const jahre = aufbewahrungJahre(e?.kitaAufbewahrungJahre)
  const { tag } = jetztImBetrieb()

  await zugriffFesthalten(k, 'auskunft', { kindId: kind.id })
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'export', entityType: 'KindAuskunft', entityId: kind.id,
    customerId: k.customerId,
  })

  /*
   * §309 Nur Datenarten, die Daten DES KINDES sind. Der Eltern-Zugang steht
   * im Katalog (damit seine Löschung beschrieben ist), hat aber keine Zeilen
   * am Kind — er ist das Konto eines Erwachsenen. Stünde er hier, hieße es
   * unter „dazu ist nichts gespeichert": Eltern-Zugänge. Das wäre für jede
   * Mutter mit Zugang schlicht falsch.
   */
  const bloecke = KINDER_DATENARTEN.filter(art => art.modelle.length > 0).map(art => {
    const zeilen = art.modelle.flatMap(m => daten[m] ?? [])
    return {
      id: art.id,
      bezeichnung: art.bezeichnung,
      beschreibung: art.beschreibung,
      anzahl: zeilen.length,
      daten: zeilen,
      // §327 Dasselbe in Worten — das ist, was auf dem Blatt steht.
      zeilen: zeilen.map(z => inWorten(art.id, z as Record<string, unknown>)),
      wann: art.wann,
      grundlage: art.grundlage ?? null,
    }
  })

  return NextResponse.json({
    erstelltAm: new Date().toISOString(),
    // §327 Derselbe Zeitpunkt in Worten und in der Uhr des Betriebs — das steht über dem Blatt.
    erstellt: zeitpunkt(new Date()),
    einrichtung: e?.organizationName ?? null,
    kind: { vorname: kind.vorname, nachname: kind.nachname },
    aufbewahrungJahre: jahre,
    // Anwesenheiten bis zu diesem Tag sind schon ohne Namen — sie stehen
    // deshalb nicht mehr in dieser Auskunft, und das gehört dazugesagt.
    ohneNamenBis: stichtag(tag, jahre),
    bloecke: bloecke.filter(b => b.anzahl > 0),
    ohneDaten: bloecke.filter(b => b.anzahl === 0).map(b => b.bezeichnung),
    hinweise: [
      'Diese Auskunft nennt alle Daten, die diese Einrichtung in OKUN Workforce '
      + 'über Ihr Kind gespeichert hat.',
      'Wer aus der Einrichtung die Daten geöffnet hat, ist mit Art und '
      + 'Zeitpunkt aufgeführt, nicht mit Namen.',
      `Anwesenheiten, die älter sind als die Aufbewahrungsfrist (${jahre} Jahre `
      + 'nach Ende des jeweiligen Jahres), sind anonymisiert und lassen sich '
      + 'Ihrem Kind nicht mehr zuordnen.',
      'Haben Sie einen Eltern-Zugang, gehört er nicht zu dieser Auskunft über '
      + 'Ihr Kind: Was zu Ihrem eigenen Zugang gespeichert ist — Name und '
      + 'E-Mail-Adresse —, sehen Sie in der App unter „Konto". Bei den Kontakten '
      + 'steht nur, OB jemand einen Zugang hat, nicht unter welcher Adresse.',
    ],
  })
}
