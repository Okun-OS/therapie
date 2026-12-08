import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAudit } from '@/lib/audit'
import { verifyPassword } from '@/lib/auth'
import { getAppOrigin } from '@/lib/app-url'
import {
  kennungAus, pruefeSperre, zaehleFehlversuch, versucheLoeschen,
  alteVersucheWegraeumen,
} from '@/lib/anmeldeschutz-db'
import { requireEltern } from '@/lib/kita/elternzugang'
import { kitaVerschluesseln, kitaVerschluesselnOderNull } from '@/lib/kita/kinderschluessel'
import { jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { elternKontaktPruefen, HOECHSTENS_WARTEND } from '@/lib/kita/kontakt'
import { eintragungMelden } from '@/lib/kita/elternpost'

export const dynamic = 'force-dynamic'

/**
 * §308 Eltern tragen eine Abholperson ein — die Dauervollmacht.
 *
 *   POST { kindIds, name, verhaeltnis?, telefon?, abholberechtigt?,
 *          notfallkontakt?, abholenVon?, abholenBis?, passwort }
 *
 * DIE HEIKELSTE STELLE DES MODULS
 * Überall sonst geht es um Zahlen; hier darum, wem ein Kind mitgegeben wird.
 * Deshalb zwei Sicherungen, und die zweite ist die eigentliche:
 *
 *   1. Das Kennwort NOCH EINMAL. Wer ein entsperrtes Telefon in die Hand
 *      bekommt, ist angemeldet — die Anmeldung sagt, dass dieses Gerät
 *      einmal jemandem gehört hat, nicht, wer es gerade hält.
 *
 *   2. Die Eintragung gilt NICHT. Sie entsteht als „gemeldet" und steht in
 *      keiner Gruppenliste, bis die Einrichtung sie bestätigt hat. Selbst
 *      wer die App vollständig übernimmt, bekommt damit kein Kind mit.
 *
 * WARUM DAS KENNWORT MIT DER ANFRAGE KOMMT — UND KEIN SIEGEL
 * Das Konzept sah ein drittes Siegel vor, nach dem Muster der
 * Lohnabrechnung (§201): Kennwort bestätigen, dann eine Viertelstunde frei.
 * Dort ist das richtig, weil nach der Bestätigung MEHRERE Abrufe folgen —
 * drei Monate Abrechnungen hintereinander.
 *
 * Hier folgt genau EINE Handlung. Ein Zeitfenster wäre die schwächere
 * Sicherung: In den Minuten nach der Bestätigung ließen sich auf demselben
 * Telefon beliebig viele weitere Personen eintragen, ohne dass noch einmal
 * jemand gefragt würde. Hängt das Kennwort an der Anfrage, bestätigt es
 * genau diese eine Eintragung und nichts danach. Es ist außerdem weniger
 * Programm: kein Keks, keine Laufzeit, nichts, das beim Abmelden vergessen
 * werden kann.
 *
 * MEHRERE KINDER AUF EINMAL
 * `kindIds` ist eine Liste, weil die Großmutter in aller Regel beide
 * Geschwister abholt. Ein Kennwort, eine Handlung — und je Kind eine eigene
 * Zeile, die die Einrichtung einzeln bestätigt und die sich einzeln
 * zurücknehmen lässt. Ist auch nur eines der Kinder nicht das eigene, wird
 * NICHTS gespeichert.
 */
export async function POST(req: NextRequest) {
  const e = await requireEltern(req)
  if (e instanceof NextResponse) return e

  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const fehler = (text: string, status = 400, mehr: object = {}) =>
    NextResponse.json({ error: text, ...mehr }, { status })

  // ── Welche Kinder ──────────────────────────────────────────────────────
  const roh = Array.isArray(b.kindIds) ? b.kindIds : null
  if (!roh || roh.length === 0) return fehler('Für welches Kind gilt die Eintragung?')
  const kindIds = Array.from(new Set(roh))
  // Ein fremdes Kind und eines, das es nicht gibt, sehen gleich aus.
  if (kindIds.some(id => typeof id !== 'string' || !e.kinder.some(k => k.kindId === id))) {
    return fehler('Kind nicht gefunden', 404)
  }

  // ── Die Eintragung selbst ──────────────────────────────────────────────
  const { tag } = jetztImBetrieb()
  const p = elternKontaktPruefen(b, tag)
  if (!p.ok) return fehler(p.text)

  // ── Das Kennwort ───────────────────────────────────────────────────────
  // Erst jetzt: Eine Eingabe, die ohnehin nicht gespeichert würde, soll
  // keinen Versuch kosten. Was die Prüfung oben verrät, ist nichts
  // Geheimes — es sind die Regeln für eine Vollmacht.
  const passwort = typeof b.passwort === 'string' ? b.passwort : ''
  if (!passwort) {
    return fehler('Bitte bestätigen Sie die Eintragung mit Ihrem Kennwort.', 400, {
      code: 'KENNWORT_FEHLT',
    })
  }

  // Erst die Sperre, dann der teure Vergleich — wie bei der Anmeldung.
  // Dieselbe Kennung wie dort: Fehlversuche hier und dort zählen zusammen,
  // sonst wäre diese Stelle der Ort, an dem sich das Kennwort ungestört
  // durchprobieren ließe.
  const kennung = kennungAus(e.session.email, req.headers)
  const sperre = await pruefeSperre(kennung)
  if (sperre.gesperrt) {
    return NextResponse.json(
      { error: sperre.meldung, gesperrtBis: sperre.bis?.toISOString() },
      {
        status: 429,
        headers: sperre.bis
          ? {
            'Retry-After': String(Math.max(1, Math.ceil(
              (sperre.bis.getTime() - Date.now()) / 1000))),
          }
          : {},
      },
    )
  }
  const konto = await prisma.user.findUnique({
    where: { id: e.session.userId }, select: { passwordHash: true },
  })
  if (!konto || !(await verifyPassword(passwort, konto.passwordHash))) {
    await zaehleFehlversuch(kennung)
    alteVersucheWegraeumen().catch(() => undefined)
    await logAudit({
      userId: e.session.userId, userEmail: e.session.email, userRole: e.session.role,
      action: 'login_failed', entityType: 'KindKontakt',
      customerId: e.customerId, details: { wo: 'Abholperson eintragen' },
    })
    return fehler('Das Kennwort stimmt nicht.', 401, { code: 'KENNWORT_FALSCH' })
  }
  await versucheLoeschen(kennung)

  // ── Nicht beliebig viele ───────────────────────────────────────────────
  const wartend = await prisma.kindKontakt.groupBy({
    by: ['kindId'],
    where: { kindId: { in: kindIds as string[] }, status: 'gemeldet' },
    _count: { _all: true },
  })
  if (wartend.some(w => w._count._all >= HOECHSTENS_WARTEND)) {
    return fehler('Für dieses Kind warten schon viele Eintragungen auf '
      + 'Bestätigung. Bitte sprechen Sie die Einrichtung an.', 409)
  }

  // ── Speichern: je Kind eine Zeile, alle oder keine ─────────────────────
  const kinder = await prisma.kind.findMany({
    where: { id: { in: kindIds as string[] }, customerId: e.customerId },
    select: { id: true, vorname: true, customerId: true, locationId: true },
  })
  const angelegt = await prisma.$transaction(kinder.map(kind => prisma.kindKontakt.create({
    data: {
      kindId: kind.id, customerId: e.customerId,
      nameVerschluesselt: kitaVerschluesseln(p.kontakt.name),
      verhaeltnisVerschluesselt: kitaVerschluesselnOderNull(p.kontakt.verhaeltnis),
      telefonVerschluesselt: kitaVerschluesselnOderNull(p.kontakt.telefon),
      sorgeberechtigt: false,
      abholberechtigt: p.kontakt.abholberechtigt,
      notfallkontakt: p.kontakt.notfallkontakt,
      abholenVon: p.kontakt.abholenVon,
      abholenBis: p.kontakt.abholenBis,
      // NICHT bestätigt. Das ist die Sicherung.
      status: 'gemeldet',
      eingetragenVon: e.session.userId,
    },
    select: { id: true, kindId: true },
  })))

  for (const kontakt of angelegt) {
    await logAudit({
      userId: e.session.userId, userEmail: e.session.email, userRole: e.session.role,
      action: 'create', entityType: 'KindKontakt', entityId: kontakt.id,
      customerId: e.customerId,
      // Kennungen und Schalter — nie Name oder Nummer.
      details: {
        kindId: kontakt.kindId, durch: 'eltern',
        abholberechtigt: p.kontakt.abholberechtigt,
        notfallkontakt: p.kontakt.notfallkontakt,
        abholenBis: p.kontakt.abholenBis,
      },
    })
  }

  const basis = getAppOrigin(req)
  await Promise.all(kinder.map(kind =>
    eintragungMelden(kind, e.session.userId, basis).catch(() => undefined)))

  return NextResponse.json({
    ok: true,
    kontakte: angelegt.map(k => ({ id: k.id, kindId: k.kindId })),
    // Damit niemand an der Tür steht und sich wundert.
    hinweis: 'Eingetragen. Die Abholperson gilt, sobald die Einrichtung sie '
      + 'bestätigt hat.',
  }, { status: 201 })
}
