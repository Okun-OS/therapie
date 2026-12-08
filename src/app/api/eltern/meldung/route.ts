import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendPushToEmployee } from '@/lib/push'
import { requireEltern, elternKind } from '@/lib/kita/elternzugang'
import { fachkraefteImDienst } from '@/lib/kita/zugang'
import { jetztImBetrieb, gruppeDesKindes } from '@/lib/kita/kinderdaten'
import { kommenPruefen, nurGemeldet } from '@/lib/kita/tagesliste'
import { meldungAnGruppe } from '@/lib/kita/elterntexte'

export const dynamic = 'force-dynamic'

/**
 * §306 Eltern melden: „ist da".
 *
 *   POST /api/eltern/meldung  { kindId, aktion: 'da' | 'zurueck' }
 *
 * WAS EINE MELDUNG IST — UND WAS NICHT
 * Eine Mitteilung der Eltern, kein Nachweis. Sie legt einen Aufenthalt an,
 * dem die Bestätigung fehlt; in der Gruppenliste steht das Kind damit unter
 * „von Eltern gemeldet" und NICHT unter „da". Erst wenn eine Fachkraft
 * bestätigt, zählt es als anwesend. Die Aufsichtspflicht beginnt, wenn eine
 * Fachkraft das Kind übernimmt, nicht wenn ein Elternteil auf einen Knopf
 * tippt — eine Liste, die das verwischt, stünde im Ernstfall schlechter da
 * als ein Zettel.
 *
 * WAS ELTERN NICHT KÖNNEN
 * „Ist gegangen" melden. Das Abholen bucht die Fachkraft, weil sie es ist,
 * die das Kind herausgibt und nachsieht, an wen.
 *
 * DER HINWEIS AN DIE GRUPPE
 * Wartet die erste Meldung einer Gruppe auf Bestätigung, bekommen die
 * Fachkräfte, die dort gerade im Dienst sind, einen Hinweis aufs Telefon —
 * OHNE den Namen des Kindes. Er erscheint auf einem Sperrbildschirm; wer
 * gemeint ist, steht in der Liste, und die öffnet sich nur im Dienst. Weitere
 * Meldungen lösen keinen weiteren Hinweis aus, solange schon eine wartet.
 */
export async function POST(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string, status = 400, mehr: object = {}) =>
    NextResponse.json({ error: text, ...mehr }, { status })

  if (b.aktion !== 'da' && b.aktion !== 'zurueck') {
    return fehler('aktion muss da oder zurueck sein')
  }
  const kind = await elternKind(e, b.kindId)
  if (kind instanceof NextResponse) return kind

  const { tag, uhrzeit } = jetztImBetrieb()
  if (kind.betreuungVon > tag) {
    return fehler('Die Betreuung hat noch nicht begonnen.', 409)
  }
  const unitId = await gruppeDesKindes(kind.id, tag)
  if (!unitId) {
    return fehler('Für dieses Kind ist noch keine Gruppe eingetragen. Bitte in '
      + 'der Einrichtung melden.', 409, { grund: 'keine_gruppe' })
  }
  const nutzer = e.session.userId

  type Ausgang = { status: number; rumpf: Record<string, unknown>; ersteWartende?: boolean }
  const ausgang = await prisma.$transaction(async (db): Promise<Ausgang> => {
    // Dieselbe Sperre wie beim Buchen der Fachkraft: Tippen Mutter und
    // Erzieherin im selben Augenblick, entsteht EIN Aufenthalt.
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-aufenthalt:' + kind.id}))`
    const heute = await db.kindAufenthalt.findMany({
      where: { kindId: kind.id, datum: tag }, orderBy: { kommen: 'asc' },
    })

    if (b.aktion === 'zurueck') {
      const eigene = heute.find(a => !a.gehen && nurGemeldet(a) && a.kommenVon === nutzer)
      if (!eigene) {
        return {
          status: 409,
          rumpf: { error: 'Es gibt keine eigene Meldung, die sich zurücknehmen ließe.' },
        }
      }
      await db.kindAufenthalt.delete({ where: { id: eigene.id } })
      return { status: 200, rumpf: { ok: true, zurueckgenommen: true } }
    }

    const p = kommenPruefen(heute, uhrzeit)
    if (!p.ok) {
      return p.schonSo
        ? { status: 200, rumpf: { ok: true, schonSo: true, text: p.text } }
        : { status: 409, rumpf: { error: p.text } }
    }

    const wartendVorher = await db.kindAufenthalt.count({
      where: { unitId, datum: tag, gehen: null, bestaetigtAm: null },
    })
    await db.kindAufenthalt.create({
      data: {
        kindId: kind.id, customerId: e.customerId, locationId: kind.locationId,
        unitId, datum: tag,
        kommen: uhrzeit, kommenQuelle: 'eltern', kommenVon: nutzer,
        // KEINE Bestätigung: Das ist der Unterschied zwischen Meldung und Nachweis.
        bestaetigtVon: null, bestaetigtAm: null,
      },
    })
    return {
      status: 201, rumpf: { ok: true, gemeldet: true },
      ersteWartende: wartendVorher === 0,
    }
  })

  if (ausgang.ersteWartende) {
    // Nach der Antwort an die Eltern, nicht davor: Niemand wartet an der
    // Garderobe darauf, dass ein fremdes Telefon geklingelt hat.
    void (async () => {
      const imDienst = await fachkraefteImDienst(kind.locationId, unitId)
      const n = meldungAnGruppe()
      await Promise.all(imDienst.map(employeeId => sendPushToEmployee(employeeId, {
        title: n.titel, body: n.text, url: '/employee/gruppe',
      }).catch(() => undefined)))
    })().catch(() => undefined)
  }

  return NextResponse.json(ausgang.rumpf, { status: ausgang.status })
}
