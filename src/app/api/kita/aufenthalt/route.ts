import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, kindImZugriff, KITA_TEAM } from '@/lib/kita/zugang'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import {
  kommenPruefen, gehenPruefen, darfAbholen, istUhrzeit, nurGemeldet, abholungGemeldet,
} from '@/lib/kita/tagesliste'

export const dynamic = 'force-dynamic'

/** Wie lange die eigene letzte Buchung zurückgenommen werden kann. */
const RUECKNAHME_MINUTEN = 10

/**
 * §301 Kommen und Gehen buchen.
 *
 *   POST /api/kita/aufenthalt
 *     { kindId, aktion: 'kommen' | 'gehen' | 'zuruecknehmen' | 'ablehnen'
 *                     | 'abholung_bestaetigen' | 'abholung_ablehnen',
 *       uhrzeit?, abgeholtVonKontaktId?, notausgang? }
 *
 * §310 EINE VON ELTERN GEMELDETE ABHOLUNG
 * Haben die Eltern „ist weg" gemeldet, steht das Kind weiter unter „da" —
 * mit dem Vermerk, dass die Abholung gemeldet ist. Zwei Antworten:
 *
 *   abholung_bestaetigen   Das Kind ist übergeben. Aus der Meldung wird das
 *                          Gehen, mit der Uhrzeit der Meldung und der
 *                          Person, die gemeldet hat — sofern sie JETZT noch
 *                          abholen darf. Ist sie inzwischen widerrufen, geht
 *                          das nicht durch.
 *   abholung_ablehnen      Das Kind ist noch da. Die Meldung ist weg, sonst
 *                          ändert sich nichts.
 *
 * Holt jemand anderes ab als gemeldet, bucht die Fachkraft wie immer „Geht"
 * und wählt die Person; die Meldung ist damit erledigt.
 *
 * §306 MELDUNGEN DER ELTERN
 * Haben die Eltern „ist da" gemeldet, steht ein Aufenthalt ohne Bestätigung
 * da. Tippt die Fachkraft „Kommt", BESTÄTIGT sie ihn — es entsteht kein
 * zweiter, und die Uhrzeit der Meldung bleibt stehen. Ist das Kind gar nicht
 * da, weist sie die Meldung mit `ablehnen` zurück; dann hat es sie nie
 * gegeben. Bucht sie „Geht" auf einer unbestätigten Meldung, ist damit auch
 * bestätigt: Sie hat das Kind gerade herausgegeben.
 *
 * WER BUCHEN DARF
 * Die Fachkraft für die Kinder der Gruppe ihres Dienstes, im Dienst — durch
 * dieselbe Prüfung wie die Liste (`kindImZugriff`). Die Leitung für jedes
 * Kind ihrer Standorte.
 *
 * ZWEIMAL IST EINMAL
 * Bringt der Vater das Kind und tippen zwei Fachkräfte es an, ist das eine
 * Tatsache, zweimal bemerkt. Die zweite Buchung ist kein Fehler: Sie kommt
 * mit `schonSo` zurück und ändert nichts.
 *
 * DIE UHRZEIT
 * Ohne Angabe gilt jetzt. Eine frühere Zeit ist erlaubt — das Kind stand
 * schon zehn Minuten im Flur, bevor jemand die Hand frei hatte. Eine
 * spätere nicht: Niemand ist um 15:30 gegangen, wenn es 15:10 ist.
 *
 * ZURÜCKNEHMEN
 * Das falsche Kind angetippt — das passiert in der Bringzeit dauernd. Die
 * eigene letzte Buchung lässt sich zehn Minuten lang zurücknehmen. Danach
 * ist sie Teil der Aufzeichnung, und berichtigen kann sie nur die Leitung,
 * mit Begründung (`PATCH /api/kita/aufenthalt/[id]`).
 */
export async function POST(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string, status = 400, mehr: object = {}) =>
    NextResponse.json({ error: text, ...mehr }, { status })

  if (typeof b.kindId !== 'string' || !b.kindId) return fehler('kindId fehlt')
  const AKTIONEN = ['kommen', 'gehen', 'zuruecknehmen', 'ablehnen',
    'abholung_bestaetigen', 'abholung_ablehnen']
  if (typeof b.aktion !== 'string' || !AKTIONEN.includes(b.aktion)) {
    return fehler(`aktion muss eine von diesen sein: ${AKTIONEN.join(', ')}`)
  }

  const { tag, uhrzeit: jetzt } = jetztImBetrieb()
  const z = await kindImZugriff(k, b.kindId, tag, { notausgang: b.notausgang === true })
  if (!z.ok) return z.antwort
  const kind = z.kind

  if (kind.betreuungVon > tag || (kind.betreuungBis && kind.betreuungBis < tag)) {
    return fehler('Dieses Kind wird heute nicht betreut — die Betreuung hat '
      + 'noch nicht begonnen oder ist beendet.', 409)
  }
  if (!z.unitId) {
    return fehler('Dieses Kind ist keiner Gruppe zugeordnet. Die Leitung kann '
      + 'das in der Kinderakte nachtragen.', 409)
  }

  /*
   * Lesen und Schreiben in EINER Transaktion, je Kind gesperrt.
   *
   * Ohne die Sperre lesen zwei Fachkräfte, die im selben Augenblick dasselbe
   * Kind antippen, beide „noch nicht da" — und beide legen einen Aufenthalt
   * an. Das Kind wäre zweimal anwesend, und beim Gehen bliebe einer der
   * beiden offen: ein Kind, das laut Liste noch im Haus ist, obwohl es seit
   * Stunden zu Hause sitzt. „Zweimal ist einmal" muss auch gelten, wenn
   * beide gleichzeitig tippen.
   */
  type Ausgang = { status: number; rumpf: Record<string, unknown> }
  const unitId = z.unitId
  const nutzer = k.session.userId

  const ausgang = await prisma.$transaction(async (db): Promise<Ausgang> => {
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-aufenthalt:' + kind.id}))`
    const heute = await db.kindAufenthalt.findMany({
      where: { kindId: kind.id, datum: tag }, orderBy: { kommen: 'asc' },
    })
    const nein = (text: string, status = 409, mehr: object = {}): Ausgang =>
      ({ status, rumpf: { error: text, ...mehr } })

    // ── §306 Eine Meldung der Eltern zurückweisen ────────────────────────
    const meldung = heute.find(a => !a.gehen && nurGemeldet(a))
    if (b.aktion === 'ablehnen') {
      if (!meldung) return nein('Für dieses Kind wartet keine Meldung der Eltern.')
      await db.kindAufenthalt.delete({ where: { id: meldung.id } })
      return { status: 200, rumpf: { ok: true, abgelehnt: true } }
    }

    // ── §310 Eine gemeldete Abholung bestätigen oder zurückweisen ────────
    const abholung = heute.find(abholungGemeldet)
    if (b.aktion === 'abholung_ablehnen') {
      if (!abholung) return nein('Für dieses Kind ist keine Abholung gemeldet.')
      await db.kindAufenthalt.update({
        where: { id: abholung.id },
        data: { gehenGemeldet: null, gehenGemeldetVon: null, gehenGemeldetKontakt: null },
      })
      return { status: 200, rumpf: { ok: true, abgelehnt: true } }
    }
    if (b.aktion === 'abholung_bestaetigen') {
      if (!abholung) return nein('Für dieses Kind ist keine Abholung gemeldet.')
      /*
       * Wer gemeldet hat, muss JETZT noch abholen dürfen. Zwischen dem Tipp
       * der Eltern und dem der Fachkraft kann ein Widerruf liegen — dann
       * wird nicht stillschweigend an die gemeldete Person übergeben.
       */
      const kontakt = abholung.gehenGemeldetKontakt
        ? await db.kindKontakt.findFirst({
          where: { id: abholung.gehenGemeldetKontakt, kindId: kind.id },
        }) : null
      if (!kontakt || !darfAbholen(kontakt, tag)) {
        return nein('Wer diese Abholung gemeldet hat, darf das Kind heute nicht '
          + '(mehr) abholen. Bitte die Liste neu laden.', 409, { grund: 'nicht_abholberechtigt' })
      }
      await db.kindAufenthalt.update({
        where: { id: abholung.id },
        data: {
          // Die Uhrzeit der Meldung: Um die Zeit stand jemand an der Tür.
          gehen: abholung.gehenGemeldet, gehenQuelle: 'eltern', gehenVon: nutzer,
          abgeholtVonKontaktId: kontakt.id,
          gehenGemeldet: null, gehenGemeldetVon: null, gehenGemeldetKontakt: null,
          // Wer ein Kind herausgibt, hat es gesehen (§306).
          ...(nurGemeldet(abholung) ? { bestaetigtVon: nutzer, bestaetigtAm: new Date() } : {}),
        },
      })
      return {
        status: 200,
        rumpf: {
          ok: true, bestaetigt: true,
          aufenthalt: { id: abholung.id, kommen: abholung.kommen, gehen: abholung.gehenGemeldet },
        },
      }
    }

    // ── Zurücknehmen ─────────────────────────────────────────────────────
    if (b.aktion === 'zuruecknehmen') {
      const letzter = heute[heute.length - 1]
      const frist = Date.now() - RUECKNAHME_MINUTEN * 60_000
      const zuSpaet = nein('Das lässt sich nicht mehr zurücknehmen. Bitte die '
        + 'Leitung, den Eintrag zu berichtigen.', 409, { grund: 'zu_spaet' })
      if (!letzter) return nein('Für heute gibt es nichts zurückzunehmen.')

      if (letzter.gehen) {
        // Das Gehen zurücknehmen: Der Aufenthalt ist wieder offen.
        if (letzter.gehenVon !== nutzer || letzter.updatedAt.getTime() < frist) return zuSpaet
        await db.kindAufenthalt.update({
          where: { id: letzter.id },
          data: { gehen: null, gehenQuelle: null, gehenVon: null, abgeholtVonKontaktId: null },
        })
        return { status: 200, rumpf: { ok: true, zurueckgenommen: 'gehen' } }
      }
      // Das Kommen zurücknehmen: Den Aufenthalt hat es nie gegeben.
      if (letzter.kommenVon !== nutzer || letzter.createdAt.getTime() < frist) return zuSpaet
      await db.kindAufenthalt.delete({ where: { id: letzter.id } })
      return { status: 200, rumpf: { ok: true, zurueckgenommen: 'kommen' } }
    }

    // ── Die Uhrzeit ──────────────────────────────────────────────────────
    let uhrzeit = jetzt
    if (b.uhrzeit !== undefined && b.uhrzeit !== null && b.uhrzeit !== '') {
      if (!istUhrzeit(b.uhrzeit)) return nein('Die Uhrzeit ist keine gültige Zeit.', 400)
      if (b.uhrzeit > jetzt) return nein('Die Uhrzeit liegt in der Zukunft.', 400)
      uhrzeit = b.uhrzeit
    }

    // ── Kommen ───────────────────────────────────────────────────────────
    if (b.aktion === 'kommen') {
      /*
       * §306 Wartet eine Meldung der Eltern, wird SIE bestätigt — kein
       * zweiter Aufenthalt. Die Zeit der Meldung bleibt: Die Eltern haben
       * das Kind um 7:42 gebracht, auch wenn die Fachkraft erst um 7:50 eine
       * Hand frei hatte. Wer bestätigt hat und wann, steht daneben.
       */
      if (meldung && !heute.some(a => !a.gehen && !nurGemeldet(a))) {
        await db.kindAufenthalt.update({
          where: { id: meldung.id },
          data: { bestaetigtVon: nutzer, bestaetigtAm: new Date() },
        })
        return {
          status: 200,
          rumpf: {
            ok: true, bestaetigt: true,
            aufenthalt: { id: meldung.id, kommen: meldung.kommen, gehen: null },
          },
        }
      }
      const p = kommenPruefen(heute, uhrzeit)
      if (!p.ok) {
        return p.schonSo
          ? { status: 200, rumpf: { ok: true, schonSo: true, text: p.text } }
          : nein(p.text)
      }
      const a = await db.kindAufenthalt.create({
        data: {
          kindId: kind.id, customerId: k.customerId, locationId: kind.locationId,
          unitId, datum: tag,
          kommen: uhrzeit, kommenQuelle: 'fachkraft', kommenVon: nutzer,
          // Bucht die Fachkraft selbst, ist es damit bestätigt. Getrennt sind
          // die beiden Felder für das, was Eltern melden (Stufe 2).
          bestaetigtVon: nutzer, bestaetigtAm: new Date(),
        },
      })
      return {
        status: 201,
        rumpf: { ok: true, aufenthalt: { id: a.id, kommen: a.kommen, gehen: null } },
      }
    }

    // ── Gehen ────────────────────────────────────────────────────────────
    const p = gehenPruefen(heute, uhrzeit)
    if (!p.ok) {
      return p.schonSo
        ? { status: 200, rumpf: { ok: true, schonSo: true, text: p.text } }
        : nein(p.text)
    }

    let abgeholtVonKontaktId: string | null = null
    if (typeof b.abgeholtVonKontaktId === 'string' && b.abgeholtVonKontaktId) {
      const kontakt = await db.kindKontakt.findFirst({
        where: { id: b.abgeholtVonKontaktId, kindId: kind.id },
      })
      /*
       * Die zweite Linie hinter der Oberfläche. Die Liste bietet ohnehin nur
       * an, wer heute abholen darf — aber eine Liste, die vor zehn Minuten
       * geladen wurde, kennt den Widerruf von vor fünf Minuten nicht.
       */
      if (!kontakt || !darfAbholen(kontakt, tag)) {
        return nein('Diese Person darf das Kind heute nicht abholen. Bitte '
          + 'die Liste neu laden.', 409, { grund: 'nicht_abholberechtigt' })
      }
      abgeholtVonKontaktId = kontakt.id
    }

    // Der bestätigte offene Aufenthalt geht vor; sonst die Meldung der Eltern.
    const offen = heute.find(a => !a.gehen && !nurGemeldet(a)) ?? heute.find(a => !a.gehen)!
    await db.kindAufenthalt.update({
      where: { id: offen.id },
      data: {
        gehen: uhrzeit, gehenQuelle: 'fachkraft', gehenVon: nutzer, abgeholtVonKontaktId,
        // §310 Bucht die Fachkraft das Gehen selbst, ist eine gemeldete
        // Abholung damit erledigt — sie hat entschieden, wer abgeholt hat.
        gehenGemeldet: null, gehenGemeldetVon: null, gehenGemeldetKontakt: null,
        // §306 Wer ein Kind herausgibt, hat es gesehen. Eine noch unbestätigte
        // Meldung der Eltern ist damit bestätigt.
        ...(nurGemeldet(offen) ? { bestaetigtVon: nutzer, bestaetigtAm: new Date() } : {}),
      },
    })
    return {
      status: 200,
      rumpf: { ok: true, aufenthalt: { id: offen.id, kommen: offen.kommen, gehen: uhrzeit } },
    }
  })

  return NextResponse.json(ausgang.rumpf, { status: ausgang.status })
}
