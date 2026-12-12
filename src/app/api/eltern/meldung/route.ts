import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendPushToEmployee } from '@/lib/push'
import { requireEltern, elternKind } from '@/lib/kita/elternzugang'
import { fachkraefteImDienst } from '@/lib/kita/zugang'
import { jetztImBetrieb, gruppeDesKindes } from '@/lib/kita/kinderdaten'
import { kommenPruefen, nurGemeldet, abholungGemeldet } from '@/lib/kita/tagesliste'
import { meldungAnGruppe, abholungAnGruppe } from '@/lib/kita/elterntexte'
import { istTuerkennung, tippzeit } from '@/lib/kita/tuer'

export const dynamic = 'force-dynamic'

/**
 * §306/§310 Eltern melden: „ist da" und „ist weg".
 *
 *   POST /api/eltern/meldung
 *     { kindId, aktion: 'da' | 'weg' | 'zurueck', tuer?, getipptAm? }
 *
 * §312 `tuer` ist die Kennung des Schilds, an dem getippt wurde. Sie ändert
 * nichts daran, was die Meldung ist — sie vermerkt nur, WO sie entstand
 * („an der Tür gemeldet"). Ein Schild, das nicht zu diesem Kind gehört, wird
 * abgewiesen: Am Schild der Bärengruppe meldet niemand ein Kind der
 * Igelgruppe.
 *
 * §313 `getipptAm` ist der Augenblick des Tippens — für Meldungen, die ohne
 * Netz gemerkt und später nachgereicht werden. Welche Uhrzeit dann gilt und
 * wann eine nachgereichte Meldung abgewiesen wird, steht in `tuer.ts`.
 *
 * WAS EINE MELDUNG IST — UND WAS NICHT
 * Eine Mitteilung der Eltern, kein Nachweis. In beide Richtungen:
 *
 *   „ist da"   legt einen Aufenthalt an, dem die Bestätigung fehlt. In der
 *              Gruppenliste steht das Kind unter „von Eltern gemeldet" und
 *              NICHT unter „da".
 *   „ist weg"  vermerkt am offenen Aufenthalt, dass die Abholung gemeldet
 *              ist. Das Kind steht weiter unter „da" — bis jemand aus der
 *              Gruppe die Abholung bestätigt.
 *
 * Die Aufsichtspflicht beginnt, wenn eine Fachkraft das Kind übernimmt, und
 * sie endet, wenn sie es übergeben hat — nicht, wenn ein Elternteil auf
 * einen Knopf tippt oder ein Telefon an einen Aufkleber hält. Eine Liste,
 * die das verwischt, stünde im Ernstfall schlechter da als ein Zettel.
 *
 * §310 WARUM ES „IST WEG" JETZT GIBT
 * Stufe 2 hatte es ausgeschlossen: „Das Abholen bucht die Fachkraft, weil
 * sie es ist, die das Kind herausgibt und nachsieht, an wen." Der zweite
 * Halbsatz gilt weiter — deshalb BESTÄTIGT sie. Aber das Konzept sieht die
 * Meldung in beide Richtungen vor (§5), und mit EINEM Schild je Tür (§4)
 * geht es nicht ohne: Ein Schild, das nur „ist da" kann, bräuchte ein
 * zweites fürs Gehen — und dann gibt es ein falsches.
 *
 * WER ABHOLT
 * Wer meldet. Vermerkt wird der Kontakt, über den dieses Konto am Kind
 * hängt. Holt in Wahrheit die Großmutter ab und die Mutter tippt vom Büro
 * aus, sieht die Fachkraft an der Tür den Unterschied — sie kann beim
 * Bestätigen eine andere Person wählen.
 *
 * ZURÜCKNEHMEN
 * `zurueck` nimmt die jüngste eigene Meldung zurück, die noch niemand
 * bestätigt hat: zuerst eine gemeldete Abholung, sonst die gemeldete
 * Ankunft. Die Meldung des ANDEREN Elternteils nimmt niemand zurück.
 *
 * DER HINWEIS AN DIE GRUPPE
 * Wartet die erste Meldung einer Gruppe auf Bestätigung, bekommen die
 * Fachkräfte, die dort gerade im Dienst sind, einen Hinweis aufs Telefon —
 * OHNE den Namen des Kindes. Er erscheint auf einem Sperrbildschirm; wer
 * gemeint ist, steht in der Liste, und die öffnet sich nur im Dienst. Weitere
 * Meldungen derselben Art lösen keinen weiteren Hinweis aus, solange schon
 * eine wartet.
 */
export async function POST(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string, status = 400, mehr: object = {}) =>
    NextResponse.json({ error: text, ...mehr }, { status })

  if (b.aktion !== 'da' && b.aktion !== 'weg' && b.aktion !== 'zurueck') {
    return fehler('aktion muss da, weg oder zurueck sein')
  }
  const kind = await elternKind(e, b.kindId)
  if (kind instanceof NextResponse) return kind

  const { tag, uhrzeit: jetzt } = jetztImBetrieb()
  if (kind.betreuungVon > tag) {
    return fehler('Die Betreuung hat noch nicht begonnen.', 409)
  }
  const unitId = await gruppeDesKindes(kind.id, tag)
  if (!unitId) {
    return fehler('Für dieses Kind ist noch keine Gruppe eingetragen. Bitte in '
      + 'der Einrichtung melden.', 409, { grund: 'keine_gruppe' })
  }

  // §313 Die Uhrzeit: die des Tippens, wenn die Meldung nachgereicht wird.
  // 409 und nicht 400, damit die Warteschlange auf dem Telefon sie mit
  // dieser Begründung verwirft, statt sie ewig neu zu schicken.
  const zeit = tippzeit(b.getipptAm)
  if (!zeit.ok) {
    return fehler(zeit.text, 409, { grund: zeit.grund === 'nicht_heute' ? 'zu_spaet' : 'zeit_unlesbar' })
  }
  const uhrzeit = b.aktion === 'zurueck' ? jetzt : zeit.uhrzeit

  // §312 Das Schild — nur, wenn eines genannt ist.
  let anDerTuer = false
  if (b.tuer !== undefined && b.tuer !== null && b.tuer !== '') {
    const schild = istTuerkennung(b.tuer) ? await prisma.kitaTuerschild.findFirst({
      where: { kennung: b.tuer, customerId: e.customerId, aktiv: true },
      select: { locationId: true, unitId: true },
    }) : null
    if (!schild || schild.locationId !== kind.locationId
      || (schild.unitId !== null && schild.unitId !== unitId)) {
      return fehler('Dieses Schild gehört nicht zu diesem Kind.', 404, { code: 'SCHILD_UNGUELTIG' })
    }
    anDerTuer = true
  }
  const nutzer = e.session.userId
  // Der Kontakt, über den dieses Konto am Kind hängt — wer nach eigener Angabe abholt.
  const kontaktId = e.kinder.find(k => k.kindId === kind.id)!.kontaktId

  type Ausgang = {
    status: number; rumpf: Record<string, unknown>
    /** Welche Art von Meldung jetzt als ERSTE ihrer Gruppe wartet. */
    ersteWartende?: 'da' | 'weg'
  }
  const ausgang = await prisma.$transaction(async (db): Promise<Ausgang> => {
    // Dieselbe Sperre wie beim Buchen durch die Fachkraft: Tippen beide
    // Eltern gleichzeitig, entsteht eine Meldung, nicht zwei.
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-aufenthalt:' + kind.id}))`
    const heute = await db.kindAufenthalt.findMany({
      where: { kindId: kind.id, datum: tag }, orderBy: { kommen: 'asc' },
    })
    // Der bestätigte offene Aufenthalt geht vor; sonst die Meldung der Eltern.
    const offen = heute.find(a => !a.gehen && !nurGemeldet(a)) ?? heute.find(a => !a.gehen)

    // ── Zurücknehmen ─────────────────────────────────────────────────────
    if (b.aktion === 'zurueck') {
      const abholung = heute.find(a => abholungGemeldet(a) && a.gehenGemeldetVon === nutzer)
      if (abholung) {
        await db.kindAufenthalt.update({
          where: { id: abholung.id },
          data: { gehenGemeldet: null, gehenGemeldetVon: null, gehenGemeldetKontakt: null },
        })
        return { status: 200, rumpf: { ok: true, zurueckgenommen: 'weg' } }
      }
      const ankunft = heute.find(a => !a.gehen && nurGemeldet(a) && a.kommenVon === nutzer)
      if (ankunft) {
        await db.kindAufenthalt.delete({ where: { id: ankunft.id } })
        return { status: 200, rumpf: { ok: true, zurueckgenommen: 'da' } }
      }
      return {
        status: 409,
        rumpf: { error: 'Es gibt keine eigene Meldung, die sich zurücknehmen ließe.' },
      }
    }

    // ── „Ist weg" ────────────────────────────────────────────────────────
    if (b.aktion === 'weg') {
      if (!offen) {
        return heute.length > 0
          ? { status: 200, rumpf: { ok: true, schonSo: true, text: 'Das Kind ist bereits gegangen.' } }
          : {
            status: 409,
            rumpf: { error: 'Das Kind ist heute nicht als anwesend gemeldet.', grund: 'nicht_da' },
          }
      }
      if (abholungGemeldet(offen)) {
        return {
          status: 200,
          rumpf: { ok: true, schonSo: true, text: 'Die Abholung ist bereits gemeldet.', um: offen.gehenGemeldet },
        }
      }
      // Nur bei einer nachgereichten Meldung möglich: eine Uhrzeit VOR dem
      // Kommen. Abgeholt wird niemand, bevor er da war.
      if (uhrzeit < offen.kommen) {
        return {
          status: 409,
          rumpf: {
            error: `Das Kind ist um ${offen.kommen} gekommen — die Abholung kann nicht davor liegen.`,
            grund: 'zu_frueh',
          },
        }
      }
      const wartendVorher = await db.kindAufenthalt.count({
        where: { unitId, datum: tag, gehen: null, gehenGemeldet: { not: null } },
      })
      await db.kindAufenthalt.update({
        where: { id: offen.id },
        data: { gehenGemeldet: uhrzeit, gehenGemeldetVon: nutzer, gehenGemeldetKontakt: kontaktId },
      })
      return {
        status: 201,
        rumpf: { ok: true, abholungGemeldet: true, um: uhrzeit, nachgereicht: zeit.nachgereicht },
        ersteWartende: wartendVorher === 0 ? 'weg' : undefined,
      }
    }

    // ── „Ist da" ─────────────────────────────────────────────────────────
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
        // „tuer": Die Meldung entstand am Schild. Ein schwaches Indiz, dass
        // jemand wirklich dort stand — kein Beweis; die Gruppe bestätigt.
        kommen: uhrzeit, kommenQuelle: anDerTuer ? 'tuer' : 'eltern', kommenVon: nutzer,
        bestaetigtVon: null, bestaetigtAm: null,
      },
    })
    return {
      status: 201, rumpf: { ok: true, gemeldet: true, um: uhrzeit, nachgereicht: zeit.nachgereicht },
      ersteWartende: wartendVorher === 0 ? 'da' : undefined,
    }
  })

  if (ausgang.ersteWartende) {
    const n = ausgang.ersteWartende === 'da' ? meldungAnGruppe() : abholungAnGruppe()
    void (async () => {
      const imDienst = await fachkraefteImDienst(kind.locationId, unitId)
      await Promise.all(imDienst.map(employeeId => sendPushToEmployee(employeeId, {
        title: n.titel, body: n.text, url: '/employee/gruppe',
      }).catch(() => undefined)))
    })().catch(() => undefined)
  }

  return NextResponse.json(ausgang.rumpf, { status: ausgang.status })
}
