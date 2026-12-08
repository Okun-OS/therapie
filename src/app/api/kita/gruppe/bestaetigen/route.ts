import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, gruppenzugang, KITA_TEAM } from '@/lib/kita/zugang'
import { tageslisteLaden, jetztImBetrieb } from '@/lib/kita/kinderdaten'

export const dynamic = 'force-dynamic'

/**
 * §301 Die Gruppe durchzählen und bestätigen.
 *
 *   POST /api/kita/gruppe/bestaetigen  { anwesend, unitId?, notausgang? }
 *
 * WAS BESTÄTIGT WIRD
 * Die Fachkraft zählt die Köpfe im Raum und vergleicht sie mit der Zahl auf
 * dem Bildschirm. Stimmt beides, bestätigt sie — vor dem Ausflug, nach dem
 * Garten, bei der Übergabe an den Spätdienst.
 *
 * WARUM DIE ZAHL MITGESCHICKT WIRD
 * Damit bestätigt ist, was sie GESEHEN hat. Hat in der Zwischenzeit eine
 * Kollegin ein Kind abgemeldet, steht auf ihrem Bildschirm noch 14 und in
 * der Datenbank 13. Ohne den Abgleich stünde hinterher „13 bestätigt" in den
 * Unterlagen — eine Zahl, die sie nie gezählt hat. Stattdessen kommt die
 * Liste neu, und sie zählt noch einmal.
 */
export async function POST(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  if (typeof b.anwesend !== 'number' || !Number.isInteger(b.anwesend) || b.anwesend < 0) {
    return NextResponse.json({ error: 'Wie viele Kinder sind da?' }, { status: 400 })
  }

  const z = await gruppenzugang(k, {
    unitId: typeof b.unitId === 'string' ? b.unitId : null,
    notausgang: b.notausgang === true,
  })
  if (!z.offen) return z.antwort

  const { tag, uhrzeit } = jetztImBetrieb()
  const liste = await tageslisteLaden(z.unit.id, tag)
  /*
   * §306 Solange eine Meldung der Eltern offen ist, wird nicht durchgezählt.
   *
   * „Ist da" von zu Hause aus ist noch keine Anwesenheit — das Kind zählt
   * nicht mit. Steht es aber im Raum, zählt die Fachkraft einen Kopf mehr,
   * als auf dem Bildschirm steht, und der Vergleich geht nie auf. Erst
   * klären (bestätigen oder „nicht da"), dann zählen: Sonst bestätigte sie
   * eine Zahl, neben der ein Kind in der Schwebe hängt.
   */
  if (liste.zahlen.gemeldet > 0) {
    return NextResponse.json({
      error: liste.zahlen.gemeldet === 1
        ? 'Ein Kind ist von den Eltern gemeldet und noch nicht bestätigt. '
          + 'Bitte zuerst bestätigen oder „Nicht da" wählen.'
        : `${liste.zahlen.gemeldet} Kinder sind von den Eltern gemeldet und noch `
          + 'nicht bestätigt. Bitte zuerst bestätigen oder „Nicht da" wählen.',
      grund: 'meldungen_offen',
      gemeldet: liste.zahlen.gemeldet,
    }, { status: 409 })
  }
  /*
   * §310 Dasselbe von der anderen Seite: Ist eine ABHOLUNG gemeldet und
   * nicht bestätigt, zählt das Kind noch mit — steht es schon im Mantel vor
   * der Tür, zählt die Fachkraft einen Kopf WENIGER, als auf dem Bildschirm
   * steht. Erst klären (abgeholt oder noch da), dann zählen.
   */
  if (liste.zahlen.abholungGemeldet > 0) {
    return NextResponse.json({
      error: liste.zahlen.abholungGemeldet === 1
        ? 'Für ein Kind ist die Abholung gemeldet und noch nicht bestätigt. '
          + 'Bitte zuerst bestätigen oder „Noch da" wählen.'
        : `Für ${liste.zahlen.abholungGemeldet} Kinder ist die Abholung gemeldet und `
          + 'noch nicht bestätigt. Bitte zuerst bestätigen oder „Noch da" wählen.',
      grund: 'abholungen_offen',
      abholungGemeldet: liste.zahlen.abholungGemeldet,
    }, { status: 409 })
  }
  if (liste.zahlen.da !== b.anwesend) {
    return NextResponse.json({
      error: 'Die Liste hat sich inzwischen geändert. Bitte noch einmal zählen.',
      grund: 'liste_geaendert',
      anwesend: liste.zahlen.da,
    }, { status: 409 })
  }

  await prisma.kitaGruppenbestaetigung.create({
    data: {
      customerId: k.customerId, locationId: z.unit.locationId, unitId: z.unit.id,
      datum: tag, uhrzeit, anwesend: liste.zahlen.da,
      bestaetigtVon: k.session.userId,
    },
  })
  return NextResponse.json({ ok: true, bestaetigt: { uhrzeit, anwesend: liste.zahlen.da } })
}
