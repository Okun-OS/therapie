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
import { istUhrzeit } from '@/lib/kita/tagesliste'
import { KARENZ_GRENZEN } from '@/lib/kita/nichterschienen'
import { regelnDerStandorte } from '@/lib/kita/nichterschienen-lauf'

export const dynamic = 'force-dynamic'

const HOECHSTE_AUFBEWAHRUNG_JAHRE = 30
const PROTOKOLL_TAGE = { von: 30, bis: 365 }

/**
 * §300 Die Fristen der Kita-Edition, je Träger.
 *
 *   GET    die Leitung liest, was gilt — samt Löschkonzept im Klartext
 *   PATCH  { aufbewahrungJahre?, protokollTage? }   nur die Träger-Ebene
 *          { nichtErschienen: { locationId, an?, karenzMinuten?, hausUhrzeit?,
 *            elternBenachrichtigen? } }             die Leitung, je Haus
 *
 * §307 ZWEI SORTEN VON EINSTELLUNGEN, ZWEI BERECHTIGUNGEN, ZWEI REICHWEITEN
 * Die Fristen sind eine Entscheidung des Trägers mit rechtlichem Gewicht —
 * sie gelten für alle seine Häuser. Ab wann ein Kind als nicht erschienen
 * gilt, ist eine Gepflogenheit des Hauses — „jede Kita hat da ihre eigene" —,
 * und die stellt die Leitung selbst ein: FÜR IHR HAUS. Die erste Fassung
 * speicherte diese Regel beim Träger und ließ sie trotzdem jede
 * Standortleitung ändern; die Leitung des einen Hauses hätte damit die
 * Regel aller anderen verstellt.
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
    // §307 Je Haus eine Regel — für jedes, das diese Sitzung sehen darf.
    nichtErschienen: await (async () => {
      const [orte, regeln] = await Promise.all([
        prisma.location.findMany({
          where: { id: { in: k.standortIds } },
          select: { id: true, name: true }, orderBy: { name: 'asc' },
        }),
        regelnDerStandorte(k.standortIds),
      ])
      return orte.map(o => ({ locationId: o.id, name: o.name, ...regeln.get(o.id)! }))
    })(),
    karenzGrenzen: KARENZ_GRENZEN,
    loeschkonzept: KINDER_DATENARTEN.map(d => ({
      id: d.id, bezeichnung: d.bezeichnung, beschreibung: d.beschreibung,
      behandlung: d.behandlung, wann: d.wann, grundlage: d.grundlage ?? null,
      begruendung: d.begruendung,
    })),
  })
}

export async function PATCH(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string) => NextResponse.json({ error: text }, { status: 400 })

  // Die Fristen bleiben der uneingeschränkten Träger-Ebene vorbehalten —
  // geprüft, BEVOR irgendetwas ausgewertet wird.
  if ('aufbewahrungJahre' in b || 'protokollTage' in b) {
    const gesperrt = nurTraeger(k)
    if (gesperrt) return gesperrt
  }

  const daten: { kitaAufbewahrungJahre?: number; kitaProtokollTage?: number } = {}

  // ── §307 Die Regel eines Hauses ────────────────────────────────────────
  const haus: {
    nichtErschienenAn?: boolean; nichtErschienenKarenz?: number
    nichtErschienenUhr?: string; nichtErschienenEltern?: boolean
  } = {}
  let hausId: string | null = null
  if (b.nichtErschienen !== undefined) {
    if (!b.nichtErschienen || typeof b.nichtErschienen !== 'object') {
      return fehler('Die Angaben zu „nicht erschienen" fehlen.')
    }
    const n = b.nichtErschienen as Record<string, unknown>
    // Welches Haus — und nur eines, das diese Sitzung sehen darf. Ein
    // fremdes und eines, das es nicht gibt, sehen gleich aus.
    if (typeof n.locationId !== 'string' || !k.standortIds.includes(n.locationId)) {
      return NextResponse.json({ error: 'Standort nicht gefunden' }, { status: 404 })
    }
    hausId = n.locationId
    for (const [feld, spalte] of [
      ['an', 'nichtErschienenAn'], ['elternBenachrichtigen', 'nichtErschienenEltern'],
    ] as const) {
      if (feld in n) {
        // Streng: „false" als Zeichenkette wäre wahr.
        if (typeof n[feld] !== 'boolean') return fehler(`${feld} muss ja oder nein sein.`)
        haus[spalte] = n[feld] as boolean
      }
    }
    if ('karenzMinuten' in n) {
      const m = n.karenzMinuten
      if (typeof m !== 'number' || !Number.isInteger(m)
        || m < KARENZ_GRENZEN.von || m > KARENZ_GRENZEN.bis) {
        return fehler(`Die Karenz liegt zwischen ${KARENZ_GRENZEN.von} und `
          + `${KARENZ_GRENZEN.bis} Minuten.`)
      }
      haus.nichtErschienenKarenz = m
    }
    if ('hausUhrzeit' in n) {
      if (!istUhrzeit(n.hausUhrzeit)) return fehler('Die Hausuhrzeit ist keine gültige Uhrzeit.')
      haus.nichtErschienenUhr = n.hausUhrzeit
    }
    if (Object.keys(haus).length === 0) return fehler('Nichts zu ändern.')
  }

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
  if (Object.keys(daten).length === 0 && !hausId) return fehler('Nichts zu ändern.')

  if (Object.keys(daten).length > 0) {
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
  }

  if (hausId) {
    const vorher = (await regelnDerStandorte([hausId])).get(hausId)
    await prisma.kitaStandort.upsert({
      where: { locationId: hausId },
      create: { locationId: hausId, customerId: k.customerId, ...haus },
      update: haus,
    })
    await logAudit({
      userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
      action: 'update', entityType: 'KitaStandort', entityId: hausId,
      customerId: k.customerId,
      details: { vorher, jetzt: haus },
    })
  }
  return NextResponse.json({ ok: true })
}
