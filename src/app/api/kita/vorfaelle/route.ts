import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, gruppenzugang, kindHolen, kindImZugriff, zugriffFesthalten, KITA_TEAM } from '@/lib/kita/zugang'
import { jetztImBetrieb, istDatum } from '@/lib/kita/kinderdaten'
import { buchjahre, rueckzugErlaubt, tagErlaubt, vorfallPruefen, UNFALLANZEIGE_HINWEIS } from '@/lib/kita/vorfall'
import {
  vorfallAnlegen, vorfaelleDerGruppe, vorfaelleDesHauses, vorfaelleDesKindes, type Vorfallzeile,
} from '@/lib/kita/vorfalldaten'

export const dynamic = 'force-dynamic'

const fehler = (text: string, status = 400, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error: text, ...mehr }, { status })

/**
 * Was eine Antwort von einem Eintrag zeigt: alles außer dem Konto, das eingetragen hat — und dazu, ob DIESE
 * Sitzung ihn zurückziehen dürfte (§395). Das Konto dient nur dieser Frage; heraus geht der Name.
 */
function fuerAntwort<T extends Vorfallzeile>(eintraege: T[], leitung: boolean, userId: string) {
  const jetzt = new Date()
  return eintraege.map(({ eingetragenVonId, ...e }) => ({
    ...e,
    zurueckziehbar: !e.zurueckgezogen && rueckzugErlaubt({
      leitung, eigen: eingetragenVonId === userId, eingetragenAm: new Date(e.eingetragenAm), jetzt,
    }),
  }))
}

/**
 * §394 Das Verbandbuch lesen.
 *
 *   GET /api/kita/vorfaelle?kindId=…                 alle Einträge zu einem Kind — nur die Leitung
 *   GET /api/kita/vorfaelle?locationId=…[&jahr=JJJJ] das Verbandbuch eines Hauses für ein Jahr — nur die Leitung (§398)
 *   GET /api/kita/vorfaelle?unitId=…[&notausgang=1]  was die Gruppe im Dienst sieht
 *
 * WER WAS SIEHT
 * Ein Verbandbuch ist kein Lesebuch („gegen den Zugriff Unbefugter zu
 * sichern"). Die Gruppe sieht im Dienst den heutigen Tag — die Kollegin vom
 * Nachmittag muss wissen, dass sich ein Kind mittags den Kopf gestoßen hat —
 * und, bis zu sieben Tage zurück, was noch offen ist: Einträge, bei denen
 * nicht festgehalten ist, dass die Eltern informiert sind. Welche Gruppe das
 * ist, sagt der Dienstplan (`gruppenzugang`), nicht die Anfrage.
 *
 * Die Leitung sieht über `unitId` dasselbe wie die Gruppe, und über `kindId`
 * alles zu einem Kind ihrer Häuser.
 *
 * Fragt eine Fachkraft mit `kindId`, kommt 403 — OHNE dass nach dem Kind
 * gesehen wird: Sonst ließe sich an der Antwort ablesen, welche Kennungen es
 * gibt.
 *
 * §398 DAS BUCH EINES HAUSES
 * Mit `locationId` kommt alles, was in einem Haus in einem Jahr festgehalten
 * wurde — von vorn nach hinten, auch das Zurückgezogene (ohne Inhalt): zum
 * Ansehen und Ausdrucken, wenn der Unfallversicherungsträger oder der Träger
 * das Buch sehen will. Die Leitung für ihr Haus, die Träger-Ebene für jedes;
 * eine Fachkraft nicht (403, wieder ohne dass nach dem Haus gesehen wird),
 * und damit auch kein Gruppengerät. Ein fremdes Haus und eines, das es nicht
 * gibt, sehen gleich aus (404).
 *
 * Im Zugriffsprotokoll steht dieser Abruf als eigene Art (`verbandbuch`) und
 * EINMAL — wie die anderen Listen eines Hauses, nicht je Kind. Welches Haus
 * und welches Jahr es war und wie viele Einträge, steht im Änderungsprotokoll:
 * Ein ganzes Jahr dieser Aufzeichnungen geht selten aus dem Haus, und wenn,
 * soll sich sagen lassen, wer es wann geholt hat.
 *
 * Jeder Abruf steht im Zugriffsprotokoll; einer über den Notausgang auch als
 * solcher.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k
  const p = new URL(req.url).searchParams
  const { tag: heute } = jetztImBetrieb()
  const leitung = k.session.role !== 'employee'

  const kindId = p.get('kindId')
  if (kindId) {
    if (!leitung) {
      return fehler('Alle Einträge zu einem Kind sieht die Leitung. Im Dienst steht hier, was heute für die Gruppe wichtig ist.',
        403, { grund: 'nur_leitung' })
    }
    const kind = await kindHolen(k, kindId)
    if (kind instanceof NextResponse) return kind
    const eintraege = await vorfaelleDesKindes(k.customerId, kind.id)
    await zugriffFesthalten(k, 'vorfaelle', { kindId: kind.id })
    return NextResponse.json({
      heute, leitung, kind: { id: kind.id, name: `${kind.vorname} ${kind.nachname}` },
      eintraege: fuerAntwort(eintraege, leitung, k.session.userId),
    })
  }

  const locationId = p.get('locationId')
  if (locationId) {
    if (!leitung) {
      return fehler('Das Verbandbuch eines Hauses sieht die Leitung. Im Dienst steht hier, was heute für die Gruppe wichtig ist.',
        403, { grund: 'nur_leitung' })
    }
    const ort = k.standortIds.includes(locationId)
      ? await prisma.location.findUnique({ where: { id: locationId }, select: { id: true, name: true } })
      : null
    // Ein fremdes Haus und eines, das es nicht gibt, sehen gleich aus.
    if (!ort) return fehler('Standort nicht gefunden', 404)

    const jahre = buchjahre(heute)
    const roh = p.get('jahr') ?? String(jahre[0])
    if (!/^\d{4}$/.test(roh) || !jahre.includes(Number(roh))) {
      return fehler(`Ein Verbandbuch gibt es für die Jahre ${jahre[jahre.length - 1]} bis ${jahre[0]} — `
        + 'ältere Aufzeichnungen über Erste Hilfe sind nach fünf Jahren gelöscht.', 400, { grund: 'jahr', jahre })
    }
    const jahr = Number(roh)
    const [eintraege, kunde] = await Promise.all([
      vorfaelleDesHauses(k.customerId, ort.id, jahr),
      prisma.customer.findUnique({ where: { id: k.customerId }, select: { name: true } }),
    ])
    await zugriffFesthalten(k, 'verbandbuch')
    await logAudit({
      userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
      action: 'export', entityType: 'KitaVerbandbuch', entityId: ort.id, customerId: k.customerId,
      details: { jahr, eintraege: eintraege.length },
    })
    return NextResponse.json({
      heute, leitung, jahr, jahre, haus: { id: ort.id, name: ort.name }, traeger: kunde?.name ?? null,
      erstelltAm: new Date().toISOString(),
      eintraege: fuerAntwort(eintraege, leitung, k.session.userId),
    })
  }

  const z = await gruppenzugang(k, {
    unitId: p.get('unitId'), notausgang: p.get('notausgang') === '1', was: 'Das Verbandbuch der Gruppe',
  })
  if (!z.offen) return z.antwort
  const eintraege = await vorfaelleDerGruppe(k.customerId, z.unit.id, heute)
  if (z.weg === 'notausgang') await zugriffFesthalten(k, 'notausgang', { unitId: z.unit.id })
  await zugriffFesthalten(k, 'vorfaelle', { unitId: z.unit.id })
  return NextResponse.json({
    heute, leitung, gruppe: { id: z.unit.id, name: z.unit.name },
    eintraege: fuerAntwort(eintraege, leitung, k.session.userId),
  })
}

/**
 * §394 Einen Vorfall festhalten.
 *
 *   POST /api/kita/vorfaelle
 *     { kindId, tag?, um?, ort, hergang, verletzung, ersteHilfe, hilfeUm?,
 *       ersthelfer, zeugen?, arzt, elternInformiert?, notausgang? }
 *
 * WER FÜR WELCHEN TAG
 * Wer geholfen hat: die Fachkraft für ein Kind, das heute zur Gruppe ihres
 * Dienstes gehört (`kindImZugriff` — dieselbe Bindung wie beim Buchen, auch
 * über den Notausgang), und für HEUTE. Für einen vergangenen Tag trägt die
 * Leitung nach (`tagErlaubt`).
 *
 * WAS NICHT GEHT
 * Ändern und löschen. Ein Eintrag wird ergänzt (`…/vorfaelle/[id]`), nie
 * überschrieben — deshalb gibt es hier kein PUT und kein DELETE. Steht er
 * beim falschen Kind, wird er zurückgezogen (`…/[id]/zurueckziehen`, §395)
 * und beim richtigen neu geschrieben.
 *
 * War eine ärztliche Behandlung nötig, sagt die Antwort dazu, dass eine
 * Unfallanzeige fällig sein kann. Ob sie es ist, entscheidet die Leitung.
 *
 * ZWEIMAL GESCHICKT
 * Derselbe Vorfall noch einmal (dasselbe Kind, derselbe Tag, dieselbe Uhrzeit,
 * derselbe Inhalt) legt keinen zweiten Eintrag an: Die Antwort ist dann 200
 * mit der Kennung des ersten und `schonDa: true`. Wer die Uhrzeit weglässt,
 * bekommt die jetzige — und damit eine Minute später einen zweiten Eintrag;
 * die Seite schickt sie deshalb immer mit.
 */
export async function POST(req: NextRequest) {
  const k = await requireKita(req, KITA_TEAM)
  if (k instanceof NextResponse) return k
  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  if (typeof b.kindId !== 'string' || !b.kindId) return fehler('Welches Kind? (kindId fehlt)')

  const jetzt = jetztImBetrieb()
  const leitung = k.session.role !== 'employee'
  const tag = b.tag === undefined || b.tag === null || b.tag === '' ? jetzt.tag : b.tag
  if (!istDatum(tag)) return fehler('Der Tag muss die Form JJJJ-MM-TT haben.')
  const t = tagErlaubt(tag, jetzt.tag, leitung)
  if (!t.ok) return fehler(t.text, t.status, { grund: t.grund })

  const z = await kindImZugriff(k, b.kindId, tag, { notausgang: b.notausgang === true })
  if (!z.ok) return z.antwort

  const p = vorfallPruefen(b, tag, jetzt)
  if (!p.ok) return fehler(p.text, 400, { feld: p.feld })

  const ergebnis = await vorfallAnlegen({
    customerId: k.customerId, kindId: z.kind.id, unitId: z.unitId, datum: tag, um: p.um,
    inhalt: p.inhalt, eingetragenVon: k.session.userId, elternInformiert: p.elternInformiert,
  })
  if (!ergebnis.ok) {
    if (ergebnis.grund === 'kind_weg') return fehler('Kind nicht gefunden', 404)
    return fehler('An diesem Tag wurde das Kind hier nicht betreut.', 409, { grund: 'nicht_betreut' })
  }
  return NextResponse.json({
    id: ergebnis.id,
    ...(ergebnis.schonDa ? { schonDa: true } : {}),
    ...(p.inhalt.arzt ? { hinweis: UNFALLANZEIGE_HINWEIS } : {}),
  }, { status: ergebnis.schonDa ? 200 : 201 })
}
