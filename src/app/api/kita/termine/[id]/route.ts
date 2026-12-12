import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, KITA_LEITUNG, type KitaSitzung } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { istTag } from '@/lib/kita/auswertung'
import { istSerientag, letzterTagVon } from '@/lib/kita/termine'
import { terminAnnehmen } from '@/lib/kita/terminedaten'
import { abstimmungenSperren } from '@/lib/kita/abstimmungsdaten'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/**
 * Den Termin holen — aber nur, wenn er zu diesem Träger gehört und in einem
 * Haus liegt, das diese Sitzung sehen darf. Fremd und unbekannt sehen von
 * außen gleich aus (404), wie bei den Kindern (`kindHolen`).
 */
async function terminHolen(k: KitaSitzung, id: string) {
  return prisma.kitaTermin.findFirst({
    where: { id, customerId: k.customerId, locationId: { in: k.standortIds } },
  })
}

/**
 * §346 Einen Termin ändern.
 *
 *   PATCH /api/kita/termine/<id>  { titel, datum, … , trotzdem? }      der ganze Termin, neu
 *   PATCH /api/kita/termine/<id>  { ausfall: JJJJ-MM-TT, faelltAus }   EIN Tag einer Serie
 *
 * GEÄNDERT WIRD DER GANZE TERMIN
 * Die Maske schickt alle Angaben, und alle werden geprüft wie beim Anlegen —
 * dieselbe Funktion. Bei einer Serie heißt das: alle ihre Tage. Einen
 * einzelnen Tag anders zu legen gibt es nicht; er fällt aus, und für den
 * Ersatz gibt es einen eigenen Termin. Das ist mit Absicht grob: Eine Serie
 * mit Ausnahmen je Tag ist die Stelle, an der Kalender unlesbar werden.
 *
 * DAS HAUS BLEIBT. Ein Termin zieht nicht um; `locationId` in der Anfrage
 * wird nicht gelesen.
 *
 * EIN TAG FÄLLT AUS
 * Nur ein Tag, an dem die Serie wirklich stattfindet. Er bleibt in der Liste
 * stehen, mit dem Wort dazu — die Eltern sollen lesen, DASS die AG ausfällt,
 * statt sie in der Liste zu vermissen.
 *
 * §353 WEN DER TERMIN BETRIFFT (`teilnahme`)
 * Fehlt die Angabe in der Anfrage, bleibt sie, wie sie am Termin steht. Eine
 * Maske, die das Feld noch nicht kennt (ein Fenster, das seit gestern offen
 * ist), machte sonst aus der AG beim nächsten Speichern einen Termin für
 * alle — und nähme ihre Liste mit.
 * Wird aus einem Termin mit Liste AUSDRÜCKLICH einer für alle, geht die
 * Liste mit: in derselben Transaktion, unter der Sperre, unter der sie auch
 * geschrieben wird (`teilnahmeSetzen`). Bliebe sie liegen, stünden die
 * Kinder auf der Liste eines Termins, der keine mehr führt — in ihrer
 * Auskunft, ohne dass jemand sie je wieder sähe.
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const { id } = params
  const termin = await terminHolen(k, id)
  if (!termin) return fehler('Termin nicht gefunden', 404)
  const b = await req.json().catch(() => ({})) as Record<string, unknown>

  if (b.ausfall !== undefined) {
    if (!istTag(b.ausfall)) return fehler('Der Tag muss die Form JJJJ-MM-TT haben.')
    if (typeof b.faelltAus !== 'boolean') return fehler('Fällt der Tag aus — ja oder nein?')
    if (!istSerientag(termin, b.ausfall)) {
      return fehler('An diesem Tag findet der Termin nicht statt — ausfallen kann nur ein Tag der Serie.')
    }
    const ausfaelle = b.faelltAus
      ? Array.from(new Set([...termin.ausfaelle, b.ausfall])).sort()
      : termin.ausfaelle.filter(t => t !== b.ausfall)
    await prisma.kitaTermin.update({ where: { id }, data: { ausfaelle, geaendertVon: k.session.userId } })
    await logAudit({
      userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
      action: 'update', entityType: 'KitaTermin', entityId: id,
      customerId: k.customerId, details: { ausfall: b.ausfall, faelltAus: b.faelltAus },
    })
    return NextResponse.json({ ok: true, ausfaelle })
  }

  const { tag: heute } = jetztImBetrieb()
  const ohneAngabe = b.teilnahme === undefined || b.teilnahme === null || b.teilnahme === ''
  const roh = ohneAngabe ? { ...b, teilnahme: termin.teilnahme } : b
  const a = await terminAnnehmen({ customerId: k.customerId, locationId: termin.locationId, roh, heute })
  if (!a.ok) return fehler(a.text, a.status, a.mehr)

  // Ausfälle, die nach der Änderung auf keinen Tag der Serie mehr fallen, gehen mit — sie hingen an nichts mehr.
  const regel = { ...a.wert, ausfaelle: [] as string[] }
  const ausfaelle = termin.ausfaelle.filter(t => istSerientag(regel, t))
  const erg = await prisma.$transaction(async db => {
    await abstimmungenSperren(db, k.customerId)
    // Unter der Sperre noch einmal: Der Termin kann inzwischen gelöscht sein.
    if (!await db.kitaTermin.findFirst({ where: { id, customerId: k.customerId }, select: { id: true } })) return null
    const listeGeloescht = a.wert.teilnahme === 'alle'
      ? (await db.kindTerminTeilnahme.deleteMany({ where: { terminId: id } })).count
      : 0
    await db.kitaTermin.update({
      where: { id },
      data: { ...a.wert, ausfaelle, letzterTag: letzterTagVon(a.wert), geaendertVon: k.session.userId },
    })
    return { listeGeloescht }
  })
  if (!erg) return fehler('Termin nicht gefunden', 404)
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KitaTermin', entityId: id,
    customerId: k.customerId,
    details: {
      datum: a.wert.datum, wiederholung: a.wert.wiederholung, teilnahme: a.wert.teilnahme,
      ...(erg.listeGeloescht > 0 ? { listeGeloescht: erg.listeGeloescht } : {}),
    },
  })
  return NextResponse.json({ ok: true, listeGeloescht: erg.listeGeloescht })
}

/**
 * Einen Termin löschen — bei einer Serie alle ihre Tage.
 *
 * Wirklich weg, nicht „abgesagt": Ein Termin ist keine Aufzeichnung, die
 * jemand aufbewahren müsste. Wer den Eltern sagen will, dass etwas NICHT
 * stattfindet, lässt den Tag einer Serie ausfallen oder schreibt es in den
 * Titel.
 *
 * §353 MIT SEINER LISTE. Erst die Zeilen der Kinder, dann der Termin, unter
 * der Sperre: Eine Liste, die in diesem Augenblick gespeichert wird, wartet —
 * und findet danach keinen Termin mehr vor, statt ohne ihn liegen zu bleiben.
 */
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const { id } = params
  const erg = await prisma.$transaction(async db => {
    await abstimmungenSperren(db, k.customerId)
    const termin = await db.kitaTermin.findFirst({
      where: { id, customerId: k.customerId, locationId: { in: k.standortIds } },
      select: { locationId: true, datum: true },
    })
    if (!termin) return null
    const teilnahmen = (await db.kindTerminTeilnahme.deleteMany({ where: { terminId: id } })).count
    await db.kitaTermin.delete({ where: { id } })
    return { ...termin, teilnahmen }
  })
  if (!erg) return fehler('Termin nicht gefunden', 404)
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'delete', entityType: 'KitaTermin', entityId: id,
    customerId: k.customerId, details: { locationId: erg.locationId, datum: erg.datum, teilnahmen: erg.teilnahmen },
  })
  return NextResponse.json({ ok: true, teilnahmen: erg.teilnahmen })
}
