import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { requireKita, kindHolen, KITA_LEITUNG, type KitaSitzung } from '@/lib/kita/zugang'
import { freitext, jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { istUhrzeit } from '@/lib/kita/tagesliste'

export const dynamic = 'force-dynamic'

async function aufenthaltHolen(k: KitaSitzung, id: string) {
  const a = await prisma.kindAufenthalt.findFirst({ where: { id, customerId: k.customerId } })
  const nichtDa = NextResponse.json({ error: 'Eintrag nicht gefunden' }, { status: 404 })
  if (!a) return nichtDa
  const kind = await kindHolen(k, a.kindId)
  return kind instanceof NextResponse ? nichtDa : a
}

/** Ohne Begründung wird nichts berichtigt — sie steht hinterher im Protokoll. */
function begruendung(wert: unknown): string | null {
  const g = freitext(wert, 300)
  return g.ok && g.wert && g.wert.length >= 5 ? g.wert : null
}

/**
 * §301 Einen Aufenthalt berichtigen — nur die Leitung, nur mit Begründung.
 *
 *   PATCH  { kommen?, gehen?, grund, bestaetigen? }
 *                                       Zeiten berichtigen (gehen: null öffnet wieder)
 *   DELETE { grund }                    ein Aufenthalt, den es nie gab
 *
 * §326 EINE MELDUNG DER ELTERN, DIE NIE JEMAND BESTÄTIGT HAT
 * Sie ist keine Anwesenheit (§306) — und an einem vergangenen Tag konnte
 * daraus bisher auch keine mehr werden: Die Fachkraft bestätigt nur heute, und
 * eine Berichtigung änderte die Zeiten, nicht den Stand. Im Gruppenbuch steht
 * so ein Tag jetzt sichtbar da („nur gemeldet"), und die Leitung muss ihn
 * klären können: War das Kind da, bestätigt sie mit `bestaetigen: true` — mit
 * Gehzeit und Begründung, wie jede Berichtigung. War es nicht da, entfernt
 * sie die Meldung (DELETE).
 *
 * Ausdrücklich, nicht stillschweigend: Wer nur eine Uhrzeit berichtigt,
 * bestätigt damit nichts. Sonst würde aus einem Tippfehler in der Kommzeit
 * eine Anwesenheit, für die die Einrichtung einsteht.
 *
 * WARUM DAS NICHT JEDE FACHKRAFT KANN
 * Die Aufenthalte sind die Unterlagen über die Belegung (§47 Abs. 2
 * SGB VIII). Wer sie nachträglich ändert, ändert ein Dokument. Die eigene
 * letzte Buchung nimmt die Fachkraft zehn Minuten lang selbst zurück — alles
 * danach braucht eine zweite Person und einen Grund, und beides steht im
 * Protokoll: was vorher da stand, was jetzt da steht, wer es war, warum.
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const a = await aufenthaltHolen(k, params.id)
  if (a instanceof NextResponse) return a

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string, status = 400) =>
    NextResponse.json({ error: text }, { status })

  const grund = begruendung(b.grund)
  if (!grund) return fehler('Bitte begründen Sie die Berichtigung (mindestens fünf Zeichen).')

  const bestaetigen = b.bestaetigen === true
  if (bestaetigen && a.bestaetigtAm !== null) return fehler('Dieser Aufenthalt ist schon bestätigt.', 409)

  let kommen = a.kommen
  let gehen = a.gehen
  if ('kommen' in b) {
    if (!istUhrzeit(b.kommen)) return fehler('Die Kommzeit ist keine gültige Uhrzeit.')
    kommen = b.kommen
  }
  if ('gehen' in b) {
    if (b.gehen === null || b.gehen === '') gehen = null
    else if (!istUhrzeit(b.gehen)) return fehler('Die Gehzeit ist keine gültige Uhrzeit.')
    else gehen = b.gehen
  }
  if (gehen && gehen < kommen) return fehler('Das Gehen liegt vor dem Kommen.')

  const { tag, uhrzeit: jetzt } = jetztImBetrieb()
  if (a.datum === tag && (kommen > jetzt || (gehen && gehen > jetzt))) {
    return fehler('Die Uhrzeit liegt in der Zukunft.')
  }
  // Ein offener Aufenthalt an einem vergangenen Tag wäre ein Kind, das seit
  // gestern im Haus ist.
  if (!gehen && a.datum < tag) {
    return fehler('Ein Aufenthalt an einem vergangenen Tag braucht eine Gehzeit.')
  }

  // Die anderen Aufenthalte desselben Tages dürfen sich nicht überschneiden,
  // und es darf nur einen offenen geben.
  const andere = await prisma.kindAufenthalt.findMany({
    where: { kindId: a.kindId, datum: a.datum, id: { not: a.id } },
  })
  for (const x of andere) {
    if (!gehen && !x.gehen) return fehler('Es gibt an diesem Tag schon einen offenen Aufenthalt.', 409)
    const endeA = gehen ?? '24:00'
    const endeX = x.gehen ?? '24:00'
    if (kommen < endeX && x.kommen < endeA) {
      return fehler(`Das überschneidet sich mit dem Aufenthalt ${x.kommen}–${x.gehen ?? 'offen'}.`, 409)
    }
  }

  await prisma.kindAufenthalt.update({
    where: { id: a.id },
    data: {
      kommen, gehen,
      // §326 Die Leitung steht dafür ein, dass das Kind da war — der Aufenthalt zählt ab jetzt zur Belegung.
      ...(bestaetigen ? { bestaetigtVon: k.session.userId, bestaetigtAm: new Date() } : {}),
      ...(gehen === null
        ? { gehenQuelle: null, gehenVon: null, abgeholtVonKontaktId: null }
        : a.gehen === null ? { gehenQuelle: 'fachkraft', gehenVon: k.session.userId } : {}),
    },
  })
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'update', entityType: 'KindAufenthalt', entityId: a.id,
    customerId: k.customerId,
    details: {
      kindId: a.kindId, datum: a.datum, grund,
      vorher: { kommen: a.kommen, gehen: a.gehen },
      jetzt: { kommen, gehen },
      ...(bestaetigen ? { bestaetigt: true } : {}),
    },
  })
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k
  const a = await aufenthaltHolen(k, params.id)
  if (a instanceof NextResponse) return a

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const grund = begruendung(b.grund)
  if (!grund) {
    return NextResponse.json({
      error: 'Bitte begründen Sie das Entfernen (mindestens fünf Zeichen).',
    }, { status: 400 })
  }

  await prisma.kindAufenthalt.delete({ where: { id: a.id } })
  await logAudit({
    userId: k.session.userId, userEmail: k.session.email, userRole: k.session.role,
    action: 'delete', entityType: 'KindAufenthalt', entityId: a.id,
    customerId: k.customerId,
    details: {
      kindId: a.kindId, datum: a.datum, grund,
      vorher: { kommen: a.kommen, gehen: a.gehen },
    },
  })
  return NextResponse.json({ ok: true })
}
