import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, nurTraeger } from '@/lib/kita/zugang'
import { feldPruefen } from '@/lib/kita/aktenfelder'
import { aktenfelderSperren, inGebrauch } from '@/lib/kita/aktenfelderdaten'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/** Ein fremdes Feld und eines, das es nicht gibt, sehen gleich aus. */
const NICHT_GEFUNDEN = { ok: false as const, text: 'Feld nicht gefunden', status: 404, mehr: {} as Record<string, unknown> }

async function feldHolen(req: NextRequest, id: string) {
  const k = await requireKita(req, ['company'])
  if (k instanceof NextResponse) return k
  const gesperrt = nurTraeger(k)
  if (gesperrt) return gesperrt
  // Ein fremdes Feld und eines, das es nicht gibt, sehen gleich aus.
  const feld = await prisma.kitaAktenfeld.findFirst({ where: { id, customerId: k.customerId } })
  if (!feld) return fehler(NICHT_GEFUNDEN.text, 404)
  return { k, feld }
}

const mensch = (n: number) => (n === 1 ? 'einem Kind' : `${n} Kindern`)

/**
 * §328 Ein freies Feld ändern oder streichen — nur die Träger-Ebene.
 *
 *   PATCH   Name, Sichtbarkeit, Möglichkeiten, Vorschrift — und, solange es
 *           noch keinen Eintrag gibt, auch Art und Grundlage
 *   DELETE  das Feld mit allen Einträgen dazu
 *
 * WAS SICH NICHT MEHR ÄNDERN LÄSST, SOBALD ETWAS EINGETRAGEN IST
 *   – Die ART. Aus „ja" wird kein Datum.
 *   – Ob es eine BESONDERE Angabe ist, und worauf sie beruht. Sonst stünden
 *     Einträge ohne Tag der Einwilligung unter einem Feld, das sie verlangt —
 *     oder umgekehrt Einträge mit einer Einwilligung unter einem Feld, das
 *     vorgibt, auf einem Gesetz zu beruhen.
 *   – Eine Möglichkeit eines Auswahlfelds, die bei einem Kind eingetragen ist.
 * Wer das anders braucht, legt ein neues Feld an und streicht das alte.
 *
 * STREICHEN LÖSCHT
 * Mit dem Feld gehen alle Einträge dazu, sofort. Gibt es welche, verlangt die
 * Schnittstelle eine ausdrückliche Bestätigung und nennt die Zahl.
 *
 * UNTER DER SPERRE
 * „Noch nichts eingetragen" gilt nur für den Augenblick, in dem es gezählt
 * wird. Deshalb zählt, prüft und schreibt beides in EINER Transaktion, unter
 * der Sperre des Trägers (`aktenfelderSperren`) — und liest das Feld darin
 * NOCH EINMAL: Was vor der Sperre gelesen wurde, kann überholt sein (ein
 * anderer hat es eben umbenannt oder gestrichen).
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const z = await feldHolen(req, params.id)
  if (z instanceof NextResponse) return z
  const { k } = z

  const roh = await req.json().catch(() => ({})) as Record<string, unknown>
  const ergebnis = await prisma.$transaction(async db => {
    await aktenfelderSperren(db, k.customerId)
    const feld = await db.kitaAktenfeld.findFirst({ where: { id: z.feld.id, customerId: k.customerId } })
    if (!feld) return NICHT_GEFUNDEN
    const [andere, eintraege] = await Promise.all([
      db.kitaAktenfeld.findMany({ where: { customerId: k.customerId, id: { not: feld.id } }, select: { name: true } }),
      db.kindAktenwert.count({ where: { feldId: feld.id } }),
    ])
    // Was nicht mitkommt, bleibt, wie es ist.
    const gewollt = {
      name: 'name' in roh ? roh.name : feld.name,
      art: 'art' in roh ? roh.art : feld.art,
      auswahl: 'auswahl' in roh ? roh.auswahl : feld.auswahl,
      sichtbarFuer: 'sichtbarFuer' in roh ? roh.sichtbarFuer : feld.sichtbarFuer,
      besonders: 'besonders' in roh ? roh.besonders : feld.besonders,
      grundlage: 'grundlage' in roh ? roh.grundlage : feld.grundlage,
      vorschrift: 'vorschrift' in roh ? roh.vorschrift : feld.vorschrift,
    }
    /*
     * Die Rückfrage „klingt nach Gesundheit" wird EINMAL gestellt. Wer das Feld so angelegt hat, hat sie
     * beantwortet; wer danach nur die Sichtbarkeit ändert, soll sie nicht bei jedem Speichern wieder lesen —
     * eine Frage, die immer kommt, liest niemand mehr. Gefragt wird neu, wenn sich der NAME ändert.
     */
    const schonBeantwortet = !feld.besonders && typeof gewollt.name === 'string'
      && gewollt.name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('de') === feld.name.toLocaleLowerCase('de')
    const p = feldPruefen(gewollt, andere.map(f => f.name), roh.trotzdem === true || schonBeantwortet)
    if (!p.ok) return { ok: false as const, text: p.text, status: p.grund === 'besonders_fragen' ? 409 : 400, mehr: { grund: p.grund } }
    const neu = p.feld

    if (eintraege > 0) {
      if (neu.art !== feld.art) {
        return {
          ok: false as const, status: 409, mehr: { grund: 'hat_eintraege', eintraege },
          text: `Zu diesem Feld ist bei ${mensch(eintraege)} etwas eingetragen — die Art lässt sich nicht mehr ändern. `
            + 'Wer eine andere braucht, legt ein neues Feld an.',
        }
      }
      if (neu.besonders !== feld.besonders || neu.grundlage !== feld.grundlage) {
        return {
          ok: false as const, status: 409, mehr: { grund: 'hat_eintraege', eintraege },
          text: `Zu diesem Feld ist bei ${mensch(eintraege)} etwas eingetragen — ob es eine besondere Angabe ist und worauf `
            + 'sie beruht, lässt sich nicht mehr ändern. Wer das anders braucht, legt ein neues Feld an.',
        }
      }
      const alt = Array.isArray(feld.auswahl) ? feld.auswahl.filter((x): x is string => typeof x === 'string') : []
      const gestrichen = alt.filter(x => !neu.auswahl.includes(x))
      const betroffen = await inGebrauch(k.customerId, feld.id, gestrichen, db)
      if (betroffen > 0) {
        return {
          ok: false as const, status: 409, mehr: { grund: 'in_gebrauch', eintraege: betroffen },
          text: `Eine der gestrichenen Möglichkeiten ist bei ${mensch(betroffen)} eingetragen. Bitte dort zuerst etwas anderes wählen.`,
        }
      }
    }

    await db.kitaAktenfeld.update({ where: { id: feld.id }, data: neu })
    return { ok: true as const, feld, neu, eintraege }
  })
  if (!ergebnis.ok) return fehler(ergebnis.text, ergebnis.status, ergebnis.mehr)
  const { feld, neu, eintraege } = ergebnis

  const geaendert = (['name', 'art', 'sichtbarFuer', 'besonders', 'grundlage', 'vorschrift'] as const).filter(f => neu[f] !== feld[f])
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KitaAktenfeld', entityId: feld.id, customerId: k.customerId,
    details: {
      name: neu.name, geaendert: [...geaendert, ...(JSON.stringify(neu.auswahl) !== JSON.stringify(feld.auswahl) ? ['auswahl'] : [])],
      // Wer ein Feld für die Gruppe öffnet oder schließt, ändert, wer vorhandene Einträge sieht — das steht ausdrücklich da.
      sichtbarFuer: neu.sichtbarFuer !== feld.sichtbarFuer ? { vorher: feld.sichtbarFuer, jetzt: neu.sichtbarFuer, eintraege } : undefined,
    },
  })
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const z = await feldHolen(req, params.id)
  if (z instanceof NextResponse) return z
  const { k } = z

  const roh = await req.json().catch(() => ({})) as Record<string, unknown>
  const ergebnis = await prisma.$transaction(async db => {
    await aktenfelderSperren(db, k.customerId)
    const feld = await db.kitaAktenfeld.findFirst({ where: { id: z.feld.id, customerId: k.customerId } })
    if (!feld) return NICHT_GEFUNDEN
    // Gezählt wird UNTER der Sperre: Ein Eintrag, der eben noch entstand, gehört zu denen, nach denen gefragt wird.
    const eintraege = await db.kindAktenwert.count({ where: { feldId: feld.id } })
    if (eintraege > 0 && roh.bestaetigt !== true) {
      return {
        ok: false as const, status: 409, mehr: { grund: 'hat_eintraege', eintraege },
        text: `Zu „${feld.name}" ist bei ${mensch(eintraege)} etwas eingetragen. Mit dem Feld werden diese Einträge gelöscht — `
          + 'sie lassen sich nicht zurückholen.',
      }
    }
    const geloescht = (await db.kindAktenwert.deleteMany({ where: { feldId: feld.id, customerId: k.customerId } })).count
    await db.kitaAktenfeld.delete({ where: { id: feld.id } })
    return { ok: true as const, feld, geloescht }
  })
  if (!ergebnis.ok) return fehler(ergebnis.text, ergebnis.status, ergebnis.mehr)
  const { feld, geloescht } = ergebnis

  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'delete', entityType: 'KitaAktenfeld', entityId: feld.id, customerId: k.customerId,
    // Der Name des Feldes und die Zahl — kein Eintrag.
    details: { name: feld.name, eintraegeGeloescht: geloescht },
  })
  return NextResponse.json({ ok: true, eintraegeGeloescht: geloescht })
}
