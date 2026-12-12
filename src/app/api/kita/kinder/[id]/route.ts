import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import {
  requireKita, kindHolen, zugriffFesthalten, KITA_LEITUNG,
} from '@/lib/kita/zugang'
import {
  kitaEntschluesseln, kitaVerschluesselnOderNull,
} from '@/lib/kita/kinderschluessel'
import { istDatum, freitext, jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { istUhrzeit, gruppeAm, darfAbholen } from '@/lib/kita/tagesliste'
import { kindRestlosEntfernen, tagVor } from '@/lib/kita/loeschkonzept'
import { aenderungPruefen, gleicheZeiten, standardAb, zeitenAus } from '@/lib/kita/betreuungszeit'
import { angabenVon } from '@/lib/kita/aktenfelderdaten'
import { heimwegFassung } from '@/lib/kita/heimwegfassung'
import { chipDesKindes } from '@/lib/kita/chipdaten'
import { erklaerungenFuerLeitung } from '@/lib/kita/erklaerungsdaten'
import { einwilligungenZumKind } from '@/lib/kita/einwilligungsdaten'

export const dynamic = 'force-dynamic'

/**
 * §301 Ein einzelnes Kind — die Kinderakte, soweit Stufe 1 sie kennt.
 *
 *   GET    alles über dieses Kind: Gruppen, Betreuungszeiten, Kontakte, Hinweis
 *   PATCH  Stammdaten, Gruppenwechsel, Betreuungszeiten (`zeiten`, `zeitenAb`)
 *   DELETE nur ein irrtümlich angelegtes Kind (ohne einen einzigen Aufenthalt)
 *
 * Das Öffnen wird je Kind festgehalten: Hier stehen die Namen und Nummern
 * Dritter im Klartext.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const kind = await kindHolen(k, params.id)
  if (kind instanceof NextResponse) return kind

  const { tag } = jetztImBetrieb()
  const [gruppen, zeiten, staende, kontakte, einheiten, aufenthalte, angaben, heimweg, erklaerungen, einwilligungen] = await Promise.all([
    prisma.kindGruppe.findMany({ where: { kindId: kind.id }, orderBy: { von: 'asc' } }),
    prisma.kindBetreuungszeit.findMany({
      where: { kindId: kind.id }, orderBy: { wochentag: 'asc' },
    }),
    // §327 Was früher vereinbart war — die jüngste Fassung zuerst.
    prisma.kindBetreuungsstand.findMany({
      where: { kindId: kind.id }, orderBy: { gueltigBis: 'desc' }, select: { id: true, gueltigBis: true, zeiten: true },
    }),
    prisma.kindKontakt.findMany({ where: { kindId: kind.id }, orderBy: { createdAt: 'asc' } }),
    prisma.planningUnit.findMany({
      where: { locationId: kind.locationId, type: 'gruppe' },
      select: { id: true, name: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    }),
    // §309 Nur BESTÄTIGTE zählen: Eine Meldung der Eltern, die nie jemand
    // bestätigt hat, ist keine Unterlage über die Belegung.
    prisma.kindAufenthalt.count({ where: { kindId: kind.id, bestaetigtAm: { not: null } } }),
    // §328 Die freien Felder des Trägers — alle, mit dem, was für dieses Kind eingetragen ist.
    angabenVon(k.customerId, kind.id),
    // §351 Der feste Heimweg — die ganze Woche.
    prisma.kindHeimweg.findMany({ where: { kindId: kind.id }, orderBy: { wochentag: 'asc' } }),
    // §360 Was die Eltern zum Heimweg erklärt haben — alles, die neueste zuerst.
    erklaerungenFuerLeitung(k.customerId, kind.id),
    // §371 Wozu für dieses Kind eingewilligt ist — je Thema, mit allen Antworten.
    einwilligungenZumKind(kind, tag),
  ])

  // §390 Der Chip — gelesen VOR dem Vermerk im Zugriffsprotokoll, wie alles, was die Akte zeigt.
  const chip = await chipDesKindes(prisma, kind.id)
  await zugriffFesthalten(k, 'kontakte', { kindId: kind.id })

  const heimwegzeilen = heimweg.map(h => ({
    wochentag: h.wochentag, um: h.um, art: h.art, hinweis: kitaEntschluesseln(h.hinweisVerschluesselt),
  }))

  return NextResponse.json({
    heute: tag,
    kind: {
      id: kind.id,
      vorname: kind.vorname,
      nachname: kind.nachname,
      geburtsdatum: kind.geburtsdatum,
      betreuungVon: kind.betreuungVon,
      betreuungBis: kind.betreuungBis,
      locationId: kind.locationId,
      hinweis: kitaEntschluesseln(kind.hinweisVerschluesselt),
      unitId: gruppeAm(gruppen, tag),
      // Entscheidet, ob „Löschen" überhaupt angeboten wird.
      hatAufenthalte: aufenthalte > 0,
    },
    gruppen: einheiten,
    verlauf: gruppen.map(g => ({
      id: g.id, unitId: g.unitId, von: g.von, bis: g.bis,
      name: einheiten.find(e => e.id === g.unitId)?.name ?? 'Gruppe entfernt',
    })),
    zeiten: zeiten.map(z => ({ wochentag: z.wochentag, von: z.von, bis: z.bis })),
    // §327 Seit wann die Zeiten oben gelten (`null`: seit Beginn der Betreuung) — und was davor galt.
    zeitenSeit: staende[0] ? tagNach(staende[0].gueltigBis) : null,
    zeitenFrueher: staende.map(st => ({ id: st.id, gueltigBis: st.gueltigBis, zeiten: zeitenAus(st.zeiten) })),
    angaben,
    // §351 Geschrieben wird er eigens: `PUT /api/kita/kinder/[id]/heimweg`.
    heimweg: heimwegzeilen,
    // §357 Der Fingerabdruck dieser Zeilen: Wer den Heimweg speichert, schickt
    // ihn mit — und der Server lehnt ab, wenn inzwischen etwas anderes dasteht.
    heimwegFassung: heimwegFassung(heimwegzeilen),
    // §390 Ob das Kind einen Chip hat — nie dessen Nummer. Geschrieben wird eigens: `PUT /api/kita/kinder/[id]/chip`.
    chip: chip ? { endung: chip.endung, ausgegebenAm: chip.ausgegebenAm } : null,
    /*
     * §360 Die Erklärungen der Eltern zum Heimweg, mit Inhalt. Sie stehen
     * hier und nicht hinter einer zweiten Anfrage: Wer die Akte öffnet, soll
     * sehen, dass etwas wartet, und das Öffnen steht EINMAL im Protokoll.
     * Dieselben Zeilen gibt `GET /api/kita/erklaerungen?kindId=`.
     */
    erklaerungen,
    /*
     * §371 Die Einwilligungen des Kindes, je Thema: was gilt, woraus, und was
     * davor war. Wie die Erklärungen in DIESER Antwort und nicht hinter einer
     * zweiten Anfrage — das Öffnen der Akte steht einmal im Protokoll, und
     * hier steht nichts, was die Akte nicht ohnehin zeigt (die Namen der
     * Sorgeberechtigten stehen bei den Kontakten).
     */
    einwilligungen,
    kontakte: kontakte.map(c => ({
      id: c.id,
      name: kitaEntschluesseln(c.nameVerschluesselt),
      verhaeltnis: kitaEntschluesseln(c.verhaeltnisVerschluesselt),
      telefon: kitaEntschluesseln(c.telefonVerschluesselt),
      sorgeberechtigt: c.sorgeberechtigt,
      abholberechtigt: c.abholberechtigt,
      notfallkontakt: c.notfallkontakt,
      abholenVon: c.abholenVon,
      abholenBis: c.abholenBis,
      status: c.status,
      darfHeuteAbholen: darfAbholen(c, tag),
      zugang: zugangsstand(c),
    })),
  })
}

const tagNach = (tag: string) =>
  new Date(Date.parse(`${tag}T00:00:00Z`) + 86400000).toISOString().slice(0, 10)

/**
 * §305 Wie es um den Eltern-Zugang eines Kontakts steht.
 *
 *   verknuepft   ein Konto hängt daran
 *   eingeladen   die Einladung ist unterwegs und gilt noch
 *   abgelaufen   sie wurde nicht angenommen — neu einladen
 *   keiner       nie eingeladen (oder wieder entzogen)
 *
 * Die Adresse steht dabei, damit die Leitung einen Tippfehler sieht, bevor
 * sie sich wundert, warum niemand antwortet. Den Verweis aus der Einladung
 * bekommt sie auch hier nicht zu sehen — in der Datenbank steht ohnehin nur
 * sein Hash.
 */
function zugangsstand(c: {
  sorgeberechtigt: boolean; status: string; userId: string | null
  einladungHash: string | null; einladungBis: Date | null; eingeladenAm: Date | null
  emailVerschluesselt: string | null
}) {
  const stand = c.userId ? 'verknuepft'
    : !c.einladungHash ? 'keiner'
      : c.einladungBis && c.einladungBis.getTime() > Date.now() ? 'eingeladen' : 'abgelaufen'
  return {
    stand,
    // Nur bestätigte Sorgeberechtigte können eingeladen werden.
    moeglich: c.sorgeberechtigt && c.status === 'bestaetigt',
    email: kitaEntschluesseln(c.emailVerschluesselt),
    eingeladenAm: c.eingeladenAm,
    gueltigBis: stand === 'eingeladen' ? c.einladungBis : null,
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const kind = await kindHolen(k, params.id)
  if (kind instanceof NextResponse) return kind

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string, status = 400) =>
    NextResponse.json({ error: text }, { status })
  const { tag } = jetztImBetrieb()

  // ── Stammdaten: nur was hier steht, wird geschrieben ───────────────────
  const daten: {
    vorname?: string; nachname?: string; geburtsdatum?: string | null
    betreuungVon?: string; betreuungBis?: string | null
    hinweisVerschluesselt?: string | null
  } = {}

  if ('vorname' in b) {
    const v = freitext(b.vorname, 80)
    if (!v.ok || !v.wert) return fehler('Der Vorname fehlt.')
    daten.vorname = v.wert
  }
  if ('nachname' in b) {
    const v = freitext(b.nachname, 80)
    if (!v.ok || !v.wert) return fehler('Der Nachname fehlt.')
    daten.nachname = v.wert
  }
  if ('geburtsdatum' in b) {
    if (b.geburtsdatum === null || b.geburtsdatum === '') daten.geburtsdatum = null
    else if (!istDatum(b.geburtsdatum)) return fehler('Das Geburtsdatum ist kein gültiges Datum.')
    else if (b.geburtsdatum > tag) return fehler('Das Geburtsdatum liegt in der Zukunft.')
    else daten.geburtsdatum = b.geburtsdatum
  }
  if ('betreuungVon' in b) {
    if (!istDatum(b.betreuungVon)) return fehler('Der Beginn der Betreuung ist kein gültiges Datum.')
    daten.betreuungVon = b.betreuungVon
  }
  if ('betreuungBis' in b) {
    if (b.betreuungBis === null || b.betreuungBis === '') daten.betreuungBis = null
    else if (!istDatum(b.betreuungBis)) return fehler('Das Ende der Betreuung ist kein gültiges Datum.')
    else daten.betreuungBis = b.betreuungBis
  }
  const von = daten.betreuungVon ?? kind.betreuungVon
  const bis = 'betreuungBis' in daten ? daten.betreuungBis : kind.betreuungBis
  if (bis && bis < von) return fehler('Das Ende der Betreuung liegt vor dem Beginn.')

  if ('hinweis' in b) {
    const h = freitext(b.hinweis, 500)
    if (!h.ok) return fehler('Der Hinweis ist zu lang (höchstens 500 Zeichen).')
    daten.hinweisVerschluesselt = kitaVerschluesselnOderNull(h.wert)
  }

  // ── Gruppenwechsel ─────────────────────────────────────────────────────
  let wechsel: { unitId: string; ab: string } | null = null
  if (b.gruppe && typeof b.gruppe === 'object') {
    const g = b.gruppe as Record<string, unknown>
    if (typeof g.unitId !== 'string' || !g.unitId) return fehler('Welche Gruppe?')
    const ab = g.ab === undefined || g.ab === null || g.ab === '' ? tag : g.ab
    if (!istDatum(ab)) return fehler('Der Tag des Wechsels ist kein gültiges Datum.')
    const einheit = await prisma.planningUnit.findFirst({
      where: { id: g.unitId, type: 'gruppe', locationId: kind.locationId },
      select: { id: true },
    })
    if (!einheit) return fehler('Diese Gruppe gibt es an diesem Standort nicht.')
    wechsel = { unitId: einheit.id, ab }
  }

  // ── Betreuungszeiten: die ganze Woche auf einmal ───────────────────────
  let zeiten: { wochentag: number; von: string; bis: string }[] | null = null
  if (Array.isArray(b.zeiten)) {
    zeiten = []
    const gesehen = new Set<number>()
    for (const roh of b.zeiten as Record<string, unknown>[]) {
      const w = Number(roh?.wochentag)
      if (!Number.isInteger(w) || w < 1 || w > 7) return fehler('Der Wochentag ist ungültig.')
      if (gesehen.has(w)) return fehler('Ein Wochentag ist doppelt angegeben.')
      gesehen.add(w)
      if (!istUhrzeit(roh.von) || !istUhrzeit(roh.bis)) {
        return fehler('Eine Betreuungszeit ist keine gültige Uhrzeit.')
      }
      if (roh.bis <= roh.von) return fehler('Eine Betreuungszeit endet vor ihrem Beginn.')
      zeiten.push({ wochentag: w, von: roh.von, bis: roh.bis })
    }
  }

  /*
   * §327 Die Betreuungszeit bekommt eine Geschichte.
   *
   * Bisher überschrieb eine Änderung die Zeiten — und alles, was über
   * vergangene Tage rechnet (das Gruppenbuch, der Abgleich), rechnete danach
   * mit den neuen. Jetzt wird die alte Fassung abgelegt: „galt bis
   * einschließlich dem Tag vor `zeitenAb`". Ohne Angabe gelten die neuen
   * Zeiten ab heute (`standardAb`).
   *
   * GELESEN UND GEPRÜFT WIRD IN DER TRANSAKTION, HINTER EINER SPERRE JE KIND
   * Zwei Änderungen im selben Augenblick (zwei Fenster, ein doppelter Klick)
   * läsen sonst beide dieselbe alte Fassung und legten sie beide ab. Die
   * Sperre stellt sie hintereinander: Die zweite sieht, was die erste
   * geschrieben hat. Wird die Änderung abgewiesen, ist nichts geschrieben —
   * auch die Stammdaten aus derselben Anfrage nicht.
   */
  const abAngegeben = !(b.zeitenAb === undefined || b.zeitenAb === null || b.zeitenAb === '')
  if (zeiten && abAngegeben && !istDatum(b.zeitenAb)) {
    return fehler('Der Tag, ab dem die Zeiten gelten, ist kein gültiges Datum.')
  }
  const neueZeiten = zeiten
  let geschrieben: { anzahl: number; ab: string; frueherBis: string | null } | null = null

  class Abgewiesen extends Error {}
  try {
    await prisma.$transaction(async db => {
      let ablegen: { bis: string; zeiten: { wochentag: number; von: string; bis: string }[] } | null = null
      let schreiben = false
      if (neueZeiten) {
        await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-zeiten:' + kind.id}))`
        const [bisher, letzter] = await Promise.all([
          db.kindBetreuungszeit.findMany({ where: { kindId: kind.id }, select: { wochentag: true, von: true, bis: true } }),
          db.kindBetreuungsstand.findFirst({ where: { kindId: kind.id }, orderBy: { gueltigBis: 'desc' }, select: { gueltigBis: true } }),
        ])
        // Dieselben Zeiten noch einmal gespeichert: Es hat sich nichts geändert, also wird nichts abgelegt.
        if (!gleicheZeiten(bisher, neueZeiten)) {
          const ab = abAngegeben
            ? b.zeitenAb as string
            : standardAb({ heute: tag, betreuungVon: von, erstesMal: bisher.length === 0 && !letzter })
          const p = aenderungPruefen({ ab, heute: tag, betreuungVon: von, letzterStandBis: letzter?.gueltigBis ?? null })
          if (!p.ok) throw new Abgewiesen(p.text)
          if (p.ablegenBis) ablegen = { bis: p.ablegenBis, zeiten: bisher }
          schreiben = true
          geschrieben = { anzahl: neueZeiten.length, ab, frueherBis: p.ablegenBis }
        }
      }

      if (Object.keys(daten).length > 0) {
        await db.kind.update({ where: { id: kind.id }, data: daten })
      }
      if (wechsel) {
        const bisher = await db.kindGruppe.findMany({ where: { kindId: kind.id } })
        const aktuell = bisher
          .filter(z => z.von <= wechsel!.ab && (!z.bis || wechsel!.ab <= z.bis))
          .sort((a, c) => c.von.localeCompare(a.von))[0]
        if (aktuell?.unitId !== wechsel.unitId) {
          /*
           * Die alte Zugehörigkeit endet am Vortag, die neue beginnt am Tag
           * des Wechsels. Die Anwesenheiten des Vorjahres bleiben damit bei
           * der Gruppe, in der sie stattgefunden haben.
           *
           * Begann die alte erst am selben Tag (ein Irrtum beim Anlegen),
           * wird sie ersetzt statt beendet — sonst entstünde eine
           * Zugehörigkeit, die vor ihrem Anfang endet.
           */
          for (const z of bisher.filter(x => x.von >= wechsel!.ab)) {
            await db.kindGruppe.delete({ where: { id: z.id } })
          }
          if (aktuell && aktuell.von < wechsel.ab) {
            await db.kindGruppe.update({
              where: { id: aktuell.id }, data: { bis: tagVor(wechsel.ab, 1) },
            })
          }
          await db.kindGruppe.create({
            data: { kindId: kind.id, unitId: wechsel.unitId, von: wechsel.ab },
          })
        }
      }
      if (neueZeiten && schreiben) {
        if (ablegen) {
          await db.kindBetreuungsstand.create({
            data: {
              kindId: kind.id, customerId: k.customerId, gueltigBis: ablegen.bis,
              zeiten: ablegen.zeiten, abgelegtVon: k.session.userId,
            },
          })
        }
        await db.kindBetreuungszeit.deleteMany({ where: { kindId: kind.id } })
        if (neueZeiten.length > 0) {
          await db.kindBetreuungszeit.createMany({
            data: neueZeiten.map(z => ({ kindId: kind.id, ...z })),
          })
        }
      }
    })
  } catch (e) {
    if (e instanceof Abgewiesen) return fehler(e.message, 409)
    throw e
  }
  // Außerhalb der Transaktion gelesen: TypeScript sieht die Zuweisung im Rückruf nicht.
  const zeitenGeschrieben = geschrieben as { anzahl: number; ab: string; frueherBis: string | null } | null

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'Kind', entityId: kind.id, customerId: k.customerId,
    // Welche Felder, nicht welche Werte — siehe POST /api/kita/kinder.
    details: {
      felder: Object.keys(daten).map(f => f.replace('Verschluesselt', '')),
      gruppenwechsel: wechsel ? { nach: wechsel.unitId, ab: wechsel.ab } : undefined,
      betreuungszeiten: zeitenGeschrieben?.anzahl,
      // §327 Ab wann sie gelten — und bis wann die abgelegte Fassung galt (fehlt: Es wurde keine abgelegt).
      betreuungszeitenAb: zeitenGeschrieben?.ab,
      frueherBis: zeitenGeschrieben?.frueherBis ?? undefined,
    },
  })

  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const kind = await kindHolen(k, params.id)
  if (kind instanceof NextResponse) return kind

  const ergebnis = await kindRestlosEntfernen(kind.id, k.customerId)
  if (!ergebnis.ok) {
    if (ergebnis.grund === 'unbekannt') {
      return NextResponse.json({ error: 'Kind nicht gefunden' }, { status: 404 })
    }
    // §394 Wem Erste Hilfe geleistet wurde, der war da — und die Aufzeichnung darüber bleibt fünf Jahre.
    if (ergebnis.grund === 'hat_vorfaelle') {
      return NextResponse.json({
        error: 'Für dieses Kind ist festgehalten, dass ihm Erste Hilfe geleistet wurde. Diese Aufzeichnung ist '
          + 'fünf Jahre aufzubewahren und lässt sich nicht auf Knopfdruck entfernen. Tragen Sie stattdessen das '
          + 'Ende der Betreuung ein — danach laufen die Löschfristen von selbst.',
        grund: 'hat_vorfaelle',
      }, { status: 409 })
    }
    return NextResponse.json({
      error: 'Dieses Kind war bereits in der Einrichtung. Seine Anwesenheiten '
        + 'gehören zu den Unterlagen über die Belegung und lassen sich nicht '
        + 'auf Knopfdruck entfernen. Tragen Sie stattdessen das Ende der '
        + 'Betreuung ein — danach laufen die Löschfristen von selbst.',
      grund: 'hat_aufenthalte',
    }, { status: 409 })
  }

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'delete', entityType: 'Kind', entityId: kind.id, customerId: k.customerId,
    details: { art: 'irrtuemlich angelegt, ohne Aufenthalt' },
  })
  return NextResponse.json({ ok: true })
}
