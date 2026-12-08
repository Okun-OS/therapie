import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { getOrgSettings } from '@/lib/okun-platform-entities'
import { requireKita, nurTraeger, KITA_LEITUNG } from '@/lib/kita/zugang'
import {
  MINDEST_AUFBEWAHRUNG_JAHRE, KONTAKT_NACHLAUF_TAGE, aufbewahrungJahre,
  stichtag, KINDER_DATENARTEN,
} from '@/lib/kita/loeschkonzept'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'

export const dynamic = 'force-dynamic'

const HOECHSTE_AUFBEWAHRUNG_JAHRE = 30
const PROTOKOLL_TAGE = { von: 30, bis: 365 }

/**
 * §300 Die Fristen der Kita-Edition, je Träger.
 *
 *   GET    die Leitung liest, was gilt — samt Löschkonzept im Klartext
 *   PATCH  nur die Träger-Ebene ändert  { aufbewahrungJahre?, protokollTage? }
 *
 * WARUM EINE EIGENE SCHNITTSTELLE
 * `PATCH /api/org-settings` hat eine Liste erlaubter Felder (§148), und
 * diese beiden stehen bewusst nicht darauf: Sie haben Grenzen, die dort
 * niemand prüft. Die Aufbewahrung darf nach oben, nie unter fünf Jahre
 * (§47 Abs. 2 SGB VIII); das Protokoll darf nicht so kurz sein, dass es
 * nichts mehr nachweist, und nicht so lang, dass es zum Verhaltensprofil
 * wird.
 *
 * WARUM NUR DER TRÄGER
 * „Die KiTa-Leitung gemeinsam mit dem Träger" legt die Fristen fest
 * (Berliner Datenschutzwegweiser für Kitas). Im Programm heißt das: Die
 * Standortleitung sieht sie, die Träger-Ebene stellt sie — und jede
 * Änderung steht im Protokoll.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const e = await prisma.orgSettings.findUnique({
    where: { customerId: k.customerId },
    select: { kitaAufbewahrungJahre: true, kitaProtokollTage: true, kitaAufgeraeumtAm: true },
  })
  const jahre = aufbewahrungJahre(e?.kitaAufbewahrungJahre)
  const { tag } = jetztImBetrieb()

  return NextResponse.json({
    aufbewahrungJahre: jahre,
    protokollTage: e?.kitaProtokollTage ?? 90,
    aufgeraeumtAm: e?.kitaAufgeraeumtAm ?? null,
    // Bis zu welchem Tag Anwesenheiten heute schon ohne Namen sind.
    stichtag: stichtag(tag, jahre),
    grenzen: {
      aufbewahrungJahre: { von: MINDEST_AUFBEWAHRUNG_JAHRE, bis: HOECHSTE_AUFBEWAHRUNG_JAHRE },
      protokollTage: PROTOKOLL_TAGE,
    },
    kontaktNachlaufTage: KONTAKT_NACHLAUF_TAGE,
    darfAendern: k.traeger,
    loeschkonzept: KINDER_DATENARTEN.map(d => ({
      id: d.id, bezeichnung: d.bezeichnung, beschreibung: d.beschreibung,
      behandlung: d.behandlung, wann: d.wann, grundlage: d.grundlage ?? null,
      begruendung: d.begruendung,
    })),
  })
}

export async function PATCH(req: NextRequest) {
  const k = await requireKita(req, ['company'])
  if (k instanceof NextResponse) return k
  const gesperrt = nurTraeger(k)
  if (gesperrt) return gesperrt

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string) => NextResponse.json({ error: text }, { status: 400 })
  const daten: { kitaAufbewahrungJahre?: number; kitaProtokollTage?: number } = {}

  if ('aufbewahrungJahre' in b) {
    const n = b.aufbewahrungJahre
    if (typeof n !== 'number' || !Number.isInteger(n)) {
      return fehler('Die Aufbewahrung wird in ganzen Jahren angegeben.')
    }
    if (n < MINDEST_AUFBEWAHRUNG_JAHRE) {
      // ABGEWIESEN, nicht still auf fünf gesetzt: Wer hier 3 einträgt, soll
      // erfahren, dass das nicht geht — und warum.
      return fehler('Die Unterlagen zur Belegung müssen mindestens fünf Jahre '
        + 'aufbewahrt werden (§47 Abs. 2 SGB VIII). Kürzer lässt sich die '
        + 'Frist nicht stellen.')
    }
    if (n > HOECHSTE_AUFBEWAHRUNG_JAHRE) {
      return fehler(`Mehr als ${HOECHSTE_AUFBEWAHRUNG_JAHRE} Jahre lassen sich nicht einstellen.`)
    }
    daten.kitaAufbewahrungJahre = n
  }
  if ('protokollTage' in b) {
    const n = b.protokollTage
    if (typeof n !== 'number' || !Number.isInteger(n)
      || n < PROTOKOLL_TAGE.von || n > PROTOKOLL_TAGE.bis) {
      return fehler(`Das Zugriffsprotokoll bleibt zwischen ${PROTOKOLL_TAGE.von} `
        + `und ${PROTOKOLL_TAGE.bis} Tagen.`)
    }
    daten.kitaProtokollTage = n
  }
  if (Object.keys(daten).length === 0) return fehler('Nichts zu ändern.')

  await getOrgSettings(k.customerId)   // legt die Zeile an, falls sie fehlt
  const vorher = await prisma.orgSettings.findUnique({
    where: { customerId: k.customerId },
    select: { kitaAufbewahrungJahre: true, kitaProtokollTage: true },
  })
  await prisma.orgSettings.update({ where: { customerId: k.customerId }, data: daten })

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KitaFristen', entityId: k.customerId,
    customerId: k.customerId,
    details: { vorher, jetzt: daten },
  })
  return NextResponse.json({ ok: true })
}
