import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, zugriffFesthalten, KITA_LEITUNG, type KitaSitzung } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { TEILNAHME_HOECHSTENS, teilnahmeLesen, teilnahmeSetzen } from '@/lib/kita/teilnahmedaten'
import { teilnahmeMelden } from '@/lib/kita/elternpost'
import type { Postergebnis } from '@/lib/kita/elternnachricht'
import { getAppOrigin } from '@/lib/app-url'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/** Wie bei den Terminen selbst: fremd und unbekannt sehen von außen gleich aus (404). */
const wo = (k: KitaSitzung, id: string) => ({ id, customerId: k.customerId, locationId: { in: k.standortIds } })

const KEINE_LISTE = 'Dieser Termin führt keine Liste: Er betrifft alle, für die er gilt. Wer ihn nur für '
  + 'ausgewählte Kinder will, stellt das am Termin um.'

/**
 * §353 Wer an einem Termin teilnimmt — die Liste der AG.
 *
 *   GET /api/kita/termine/<id>/teilnahme
 *   PUT /api/kita/termine/<id>/teilnahme  { kindIds: [...] }
 *
 * NUR DIE LEITUNG, lesen wie schreiben. Die Fachkraft sieht in der Tagesliste
 * ihrer Gruppe, welches ihrer Kinder heute wohin geht — die ganze Liste eines
 * Termins, quer durch die Gruppen des Hauses, ist keine Liste für unterwegs.
 *
 * DAS LESEN STEHT IM ZUGRIFFSPROTOKOLL (Art „teilnahme"): Die Antwort ist
 * eine Liste mit den Namen der Kinder des Hauses, wie die Antworten einer
 * Abstimmung. Ein Eintrag je Öffnen, nicht einer je Kind.
 *
 * NUR FÜR TERMINE MIT LISTE (409 `keine_liste`). Bei einem Termin für alle
 * gäbe diese Tür sonst die Namen aller Kinder des Hauses heraus, ohne dass es
 * etwas anzukreuzen gäbe.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const termin = await prisma.kitaTermin.findFirst({ where: wo(k, params.id) })
  if (!termin) return fehler('Termin nicht gefunden', 404)
  if (termin.teilnahme !== 'auswahl') return fehler(KEINE_LISTE, 409, { grund: 'keine_liste' })

  const { tag: heute } = jetztImBetrieb()
  const kinder = await teilnahmeLesen(termin, heute)
  await zugriffFesthalten(k, 'teilnahme')
  return NextResponse.json({
    heute,
    termin: {
      id: termin.id, locationId: termin.locationId, art: termin.art, titel: termin.titel,
      datum: termin.datum, letzterTag: termin.letzterTag, wiederholung: termin.wiederholung,
      von: termin.von, bis: termin.bis,
      // §354 Ob die Eltern den Termin sehen — nur dann bietet der Dialog die E-Mail an.
      fuerEltern: termin.fuerEltern,
    },
    kinder,
    dabei: kinder.filter(z => z.dabei).length,
  })
}

/**
 * Die Liste setzen — die GANZE, wie die Maske sie schickt. Wer nicht mehr
 * darin steht, ist heruntergenommen; eine leere Liste ist eine leere Liste
 * (der Termin betrifft dann niemanden, nicht alle).
 *
 * Geprüft und geschrieben wird in `teilnahmeSetzen`, in einer Transaktion
 * unter der Sperre des Trägers. Im Protokoll stehen Zahlen, keine Namen.
 */
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const b = await req.json().catch(() => ({})) as Record<string, unknown>

  const roh = b.kindIds
  if (!Array.isArray(roh) || !roh.every(x => typeof x === 'string' && x.length > 0 && x.length <= 64)) {
    return fehler('Die Liste ist keine Liste von Kennungen.')
  }
  const kindIds = Array.from(new Set(roh as string[]))
  if (kindIds.length > TEILNAHME_HOECHSTENS) {
    return fehler(`Auf eine Liste passen höchstens ${TEILNAHME_HOECHSTENS} Kinder.`)
  }

  /*
   * §354 Der Haken „Eltern eine E-Mail schicken" — geprüft, bevor die Liste
   * geschrieben wird. Einen Termin, den die Eltern nicht sehen, kann ihnen
   * niemand ankündigen („sehen Sie unter Termine" zeigte ins Leere).
   */
  if (b.benachrichtigen !== undefined && typeof b.benachrichtigen !== 'boolean') {
    return fehler('„Eltern eine E-Mail schicken" ist ja oder nein.')
  }
  if (b.benachrichtigen === true) {
    const sichtbar = await prisma.kitaTermin.findFirst({ where: wo(k, params.id), select: { fuerEltern: true } })
    if (sichtbar && !sichtbar.fuerEltern) {
      return fehler('Diesen Termin sehen die Eltern nicht — dann kann ihnen auch niemand davon schreiben. '
        + 'Entweder am Termin „Eltern sehen diesen Termin" setzen oder ohne E-Mail speichern.')
    }
  }
  const { tag: heute } = jetztImBetrieb()
  const erg = await teilnahmeSetzen({
    customerId: k.customerId, standortIds: k.standortIds, terminId: params.id, kindIds,
    userId: k.session.userId, heute,
  })
  if (!erg.ok) return fehler(erg.text, erg.status, erg.mehr)

  if (erg.dazu > 0 || erg.weg > 0) {
    await logAudit({
      userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
      action: 'update', entityType: 'KindTerminTeilnahme', entityId: params.id,
      customerId: k.customerId, details: { dazu: erg.dazu, weg: erg.weg, jetzt: erg.jetzt },
    })
  }
  // §354 An die Eltern der Kinder, die NEU daraufstehen. Kam niemand dazu, bekommt niemand etwas.
  let nachricht: Postergebnis | undefined
  if (b.benachrichtigen === true) {
    nachricht = await teilnahmeMelden({
      customerId: k.customerId, terminId: params.id, kindIds: erg.dazuIds, heute, basis: getAppOrigin(req),
    }).catch(() => ({ konten: 0, angenommen: 0, gescheitert: true }))
    if (erg.dazuIds.length > 0) {
      await logAudit({
        userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
        action: 'notify', entityType: 'KindTerminTeilnahme', entityId: params.id,
        customerId: k.customerId, details: { ...nachricht },
      })
    }
  }
  return NextResponse.json({ ok: true, dazu: erg.dazu, weg: erg.weg, dabei: erg.jetzt, ...(nachricht ? { nachricht } : {}) })
}
