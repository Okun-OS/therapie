import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, kindHolen, KITA_LEITUNG, type KitaSitzung } from '@/lib/kita/zugang'
import {
  kitaEntschluesseln, kitaVerschluesseln, kitaVerschluesselnOderNull,
} from '@/lib/kita/kinderschluessel'
import { kontaktPruefen } from '@/lib/kita/kontakt'

export const dynamic = 'force-dynamic'

/**
 * Den Kontakt holen — über sein Kind. Ein Kontakt hat keinen eigenen
 * Standort; ob diese Sitzung ihn sehen darf, entscheidet das Kind, zu dem er
 * gehört. Fremd und unbekannt sehen gleich aus (404).
 */
async function kontaktHolen(k: KitaSitzung, id: string) {
  const kontakt = await prisma.kindKontakt.findFirst({
    where: { id, customerId: k.customerId },
  })
  if (!kontakt) return NextResponse.json({ error: 'Kontakt nicht gefunden' }, { status: 404 })
  const kind = await kindHolen(k, kontakt.kindId)
  if (kind instanceof NextResponse) {
    return NextResponse.json({ error: 'Kontakt nicht gefunden' }, { status: 404 })
  }
  return kontakt
}

/**
 * §301 Einen Kontakt ändern, bestätigen oder widerrufen.
 *
 *   PATCH { aktion: 'bestaetigen' }   gemeldet → bestätigt
 *   PATCH { aktion: 'widerrufen' }    sofort wirksam, bleibt als Zeile stehen
 *   PATCH { name, telefon, … }        Angaben berichtigen
 *   DELETE                            nur, wenn niemand je damit abgeholt hat
 *
 * WARUM WIDERRUFEN NICHT LÖSCHEN IST
 * Hat die Großmutter im Oktober abgeholt und wird im November widerrufen,
 * muss der Oktober weiter stimmen. Die Zeile bleibt, der Zustand wechselt —
 * und `darfAbholen` zählt ab dem Augenblick nur noch Bestätigte.
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const kontakt = await kontaktHolen(k, params.id)
  if (kontakt instanceof NextResponse) return kontakt

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string, status = 400) =>
    NextResponse.json({ error: text }, { status })
  const spur = (details: object) => logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KindKontakt', entityId: kontakt.id,
    customerId: k.customerId, details: { kindId: kontakt.kindId, ...details },
  })

  if (b.aktion === 'widerrufen') {
    if (kontakt.status === 'widerrufen') return NextResponse.json({ ok: true, schonSo: true })
    await prisma.kindKontakt.update({
      where: { id: kontakt.id },
      data: { status: 'widerrufen', widerrufenVon: k.session.userId, widerrufenAm: new Date() },
    })
    await spur({ aktion: 'widerrufen' })
    return NextResponse.json({ ok: true })
  }

  if (b.aktion === 'bestaetigen') {
    if (kontakt.status === 'bestaetigt') return NextResponse.json({ ok: true, schonSo: true })
    if (kontakt.status !== 'gemeldet') {
      return fehler('Ein widerrufener Kontakt wird nicht wieder bestätigt — '
        + 'bitte neu eintragen.', 409)
    }
    // Noch einmal durch dieselbe Prüfung: Zwischen Meldung und Bestätigung
    // kann die Vollmacht abgelaufen oder unvollständig gewesen sein.
    const p = kontaktPruefen({
      name: kitaEntschluesseln(kontakt.nameVerschluesselt),
      verhaeltnis: kitaEntschluesseln(kontakt.verhaeltnisVerschluesselt),
      telefon: kitaEntschluesseln(kontakt.telefonVerschluesselt),
      sorgeberechtigt: kontakt.sorgeberechtigt,
      abholberechtigt: kontakt.abholberechtigt,
      notfallkontakt: kontakt.notfallkontakt,
      abholenVon: kontakt.abholenVon,
      abholenBis: kontakt.abholenBis,
    })
    if (!p.ok) return fehler(p.text, 409)
    await prisma.kindKontakt.update({
      where: { id: kontakt.id },
      data: { status: 'bestaetigt', bestaetigtVon: k.session.userId, bestaetigtAm: new Date() },
    })
    await spur({ aktion: 'bestaetigt' })
    return NextResponse.json({ ok: true })
  }

  if (b.aktion !== undefined) return fehler('Unbekannte Aktion.')

  if (kontakt.status === 'widerrufen') {
    return fehler('Ein widerrufener Kontakt lässt sich nicht mehr ändern.', 409)
  }

  // Berichtigen: Was nicht mitgeschickt wird, bleibt, wie es ist — geprüft
  // wird aber immer der GANZE Kontakt, nie nur das geänderte Feld. Sonst
  // ließe sich eine Vollmacht in zwei Schritten ohne Ende bauen.
  const p = kontaktPruefen({
    name: 'name' in b ? b.name : kitaEntschluesseln(kontakt.nameVerschluesselt),
    verhaeltnis: 'verhaeltnis' in b
      ? b.verhaeltnis : kitaEntschluesseln(kontakt.verhaeltnisVerschluesselt),
    telefon: 'telefon' in b ? b.telefon : kitaEntschluesseln(kontakt.telefonVerschluesselt),
    sorgeberechtigt: 'sorgeberechtigt' in b ? b.sorgeberechtigt : kontakt.sorgeberechtigt,
    abholberechtigt: 'abholberechtigt' in b ? b.abholberechtigt : kontakt.abholberechtigt,
    notfallkontakt: 'notfallkontakt' in b ? b.notfallkontakt : kontakt.notfallkontakt,
    abholenVon: 'abholenVon' in b ? b.abholenVon : kontakt.abholenVon,
    abholenBis: 'abholenBis' in b ? b.abholenBis : kontakt.abholenBis,
  })
  if (!p.ok) return fehler(p.text)

  await prisma.kindKontakt.update({
    where: { id: kontakt.id },
    data: {
      nameVerschluesselt: kitaVerschluesseln(p.kontakt.name),
      verhaeltnisVerschluesselt: kitaVerschluesselnOderNull(p.kontakt.verhaeltnis),
      telefonVerschluesselt: kitaVerschluesselnOderNull(p.kontakt.telefon),
      sorgeberechtigt: p.kontakt.sorgeberechtigt,
      abholberechtigt: p.kontakt.abholberechtigt,
      notfallkontakt: p.kontakt.notfallkontakt,
      abholenVon: p.kontakt.abholenVon,
      abholenBis: p.kontakt.abholenBis,
    },
  })
  await spur({
    aktion: 'berichtigt',
    felder: Object.keys(b).filter(f => [
      'name', 'verhaeltnis', 'telefon', 'sorgeberechtigt', 'abholberechtigt',
      'notfallkontakt', 'abholenVon', 'abholenBis',
    ].includes(f)),
  })
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const kontakt = await kontaktHolen(k, params.id)
  if (kontakt instanceof NextResponse) return kontakt

  const abgeholt = await prisma.kindAufenthalt.count({
    where: { abgeholtVonKontaktId: kontakt.id },
  })
  if (abgeholt > 0) {
    return NextResponse.json({
      error: 'Dieser Kontakt hat das Kind bereits abgeholt. Damit die '
        + 'Aufzeichnung stimmt, lässt er sich nur widerrufen, nicht löschen.',
      grund: 'hat_abgeholt',
    }, { status: 409 })
  }

  await prisma.kindKontakt.delete({ where: { id: kontakt.id } })
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'delete', entityType: 'KindKontakt', entityId: kontakt.id,
    customerId: k.customerId, details: { kindId: kontakt.kindId },
  })
  return NextResponse.json({ ok: true })
}
