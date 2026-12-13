import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole, resolveCustomerId } from '@/lib/session'
import { allowedLocationScope, assertEmployeeAccess } from '@/lib/scope'
import { calculatePayroll } from '@/lib/payroll-engine'
import { hinweiseErsetzen, hinweiseLesen, zurPerson, zumBetrieb, istBetriebssache } from '@/lib/lohnhinweise'
import { abrechnungsFelder } from '@/lib/payroll-monat'
import { svTageImMonat } from '@/lib/teilmonat'
import { lohnjahrOderFehler } from '@/lib/lohnjahre'
import { umlageGrundlagen } from '@/lib/umlagen-lauf'
import { bavFuerMonat } from '@/lib/bav-lauf'
import { kaufmaennisch } from '@/lib/runden'
import {
  NICHT_BESCHAEFTIGT, sperrgruende, sperrtext, eingabeVonHand, hinweiseVonHand, meldungenVerteilen,
} from '@/lib/einzelabrechnung'

export const dynamic = 'force-dynamic'

/**
 * §118 Abrechnungen lesen, anlegen und freigeben.
 *
 * Zwei Dinge waren hier falsch und sind behoben:
 *
 * 1. PATCH hat eine Abrechnung allein über ihre Kennung geändert. Wer eine
 *    fremde Kennung kannte, konnte eine fremde Abrechnung freigeben — über
 *    Mandantengrenzen hinweg. Jetzt wird geprüft, wem sie gehört.
 *
 * 2. POST hat den ganzen Anfragekörper in die Datenbank geschrieben, samt
 *    Brutto und Netto. Damit bestimmte der Browser, was ausgezahlt wird.
 *    Jetzt liefert er nur noch die Bemessungsgrundlagen; gerechnet wird hier.
 *
 * §342 Und ein drittes: POST — die einzelne Abrechnung von Hand — rechnete an
 * den Lohn-Stammdaten vorbei. Was daran falsch war und was jetzt gilt, steht
 * in `lib/einzelabrechnung.ts`.
 */

/** Die Abrechnung samt Prüfung, dass der Aufrufer sie überhaupt sehen darf. */
async function abrechnungImZugriff(
  session: Exclude<ReturnType<typeof requireRole>, NextResponse>,
  customerId: string,
  id: string,
) {
  const eintrag = await prisma.payrollEntry.findUnique({ where: { id } })
  // Bewusst dieselbe Antwort für "gibt es nicht" und "gehört jemand anderem":
  // sonst verrät der Unterschied, dass es die Abrechnung gibt.
  if (!eintrag || eintrag.customerId !== customerId) return null
  const scope = await allowedLocationScope(session)
  if (scope.kind !== 'all' && eintrag.locationId && !scope.ids.includes(eintrag.locationId)) {
    return null
  }
  return eintrag
}

export async function GET(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  const customerId = await resolveCustomerId(session)
  if (!customerId) return NextResponse.json({ error: 'customerId fehlt' }, { status: 400 })

  const yearParam = req.nextUrl.searchParams.get('year')
  const monthParam = req.nextUrl.searchParams.get('month')
  const year = yearParam ? parseInt(yearParam) : new Date().getFullYear()
  const month = monthParam ? parseInt(monthParam) : new Date().getMonth() + 1

  // Eine Standortleitung sieht die Abrechnungen ihrer Standorte, nicht alle
  const scope = await allowedLocationScope(session)
  const standortFilter = scope.kind === 'all' ? {} : { locationId: { in: scope.ids } }

  const entries = await prisma.payrollEntry.findMany({
    where: { customerId, year, month, ...standortFilter },
    orderBy: { employeeName: 'asc' },
  })

  /*
   * §338 Mit den Abrechnungen kommen die Hinweise des Monats — was der letzte Lauf zu jeder Person und zum
   * Betrieb zu sagen hatte, und wer nicht abgerechnet wurde. Dieselbe Grenze wie bei den Abrechnungen: Eine
   * Standortleitung sieht die Hinweise zu den Menschen ihrer Standorte.
   */
  const hinweise = await hinweiseLesen(prisma, {
    customerId, year, month,
    standorte: scope.kind === 'all' ? null : scope.ids,
  })

  return NextResponse.json({ entries, hinweise, year, month })
}

export async function POST(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  const customerId = await resolveCustomerId(session)
  if (!customerId) return NextResponse.json({ error: 'customerId fehlt' }, { status: 400 })

  const body = await req.json().catch(() => ({})) as Record<string, unknown>
  const employeeId = typeof body.employeeId === 'string' ? body.employeeId : ''
  const year = Number(body.year)
  const month = Number(body.month)
  /*
   * §342 `vorschau`: rechnen, prüfen, antworten — und nichts schreiben.
   *
   * Die Maske rechnete ihre Vorschau im Browser, mit dem, was eingegeben war, und ohne die Stammdaten; gespeichert
   * wurde dann, was DIESE Stelle rechnete. Zwei Rechnungen, die sich unterscheiden konnten, und die im Browser
   * wusste nichts von einer Pfändung. Jetzt gibt es eine: Die Vorschau ist derselbe Weg bis vor das Speichern.
   */
  const vorschau = body.vorschau === true

  if (!employeeId || !year || !month || month < 1 || month > 12) {
    return NextResponse.json(
      { error: 'employeeId, year und month sind erforderlich' },
      { status: 400 },
    )
  }

  const verweigert = await assertEmployeeAccess(session, employeeId)
  if (verweigert) return verweigert

  const mitarbeiter = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: { id: true, name: true, locationId: true, customerId: true, hasChildren: true },
  })
  if (!mitarbeiter || mitarbeiter.customerId !== customerId) {
    return NextResponse.json({ error: 'Mitarbeiter nicht gefunden' }, { status: 404 })
  }

  // Eine freigegebene Abrechnung wird nicht über diesen Weg überschrieben —
  // dafür gibt es die Aufrollung, die den Unterschied festhält.
  const vorhanden = await prisma.payrollEntry.findUnique({
    where: { employeeId_year_month: { employeeId, year, month } },
    select: { status: true },
  })
  if (vorhanden && vorhanden.status !== 'draft') {
    return NextResponse.json({
      error: 'Diese Abrechnung ist bereits freigegeben und kann nicht überschrieben werden. '
        + 'Für nachträgliche Änderungen die Aufrollung verwenden.',
    }, { status: 409 })
  }

  // Für ein Jahr ohne geprüfte Rechengrößen wird nicht gerechnet — das gehört gesagt, bevor irgendetwas
  // nachgeschlagen wird, das diese Größen braucht.
  let groessen
  try {
    groessen = lohnjahrOderFehler(year)
  } catch (fehler) {
    return NextResponse.json(
      { error: fehler instanceof Error ? fehler.message : 'Berechnung nicht möglich' },
      { status: 400 },
    )
  }

  const profil = await prisma.employeePayrollProfile.findUnique({ where: { employeeId } })

  // §122 Ein- und Austritt: Wer in diesem Monat nicht beschäftigt war, bekommt keine Abrechnung — auch nicht von
  // Hand. Ein Teilmonat kürzt Gehalt und Bemessungsgrenzen, wie im Lohnlauf.
  const teil = svTageImMonat(year, month, profil?.eintrittsdatum, profil?.austrittsdatum)
  if (!teil.beschaeftigt) {
    return NextResponse.json({ error: NICHT_BESCHAEFTIGT }, { status: 409 })
  }

  /*
   * §342 Was nur der Lohnlauf berücksichtigt — gibt es davon etwas, wird hier nicht daran vorbeigerechnet.
   *
   * Jede Abfrage fragt, was der Lauf an seiner Stelle fragt: die Einmalzahlungen des Monats
   * (`monatsGrundlagen`), die Korrekturen mit diesem Ausgleichsmonat (offen UND ausgeglichen — auch die schon
   * ausgeglichene steckt in der Auszahlung), die laufenden Pfändungen (`pfaendungFuerMonat`), die Verträge zur
   * Altersvorsorge (`bavFuerMonat` selbst) und die Kurzarbeit-Zeile des Monats (`kurzarbeitFuerMonat`).
   */
  const [boni, korrekturen, pfaendungen, altersvorsorge, kurzarbeit] = await Promise.all([
    prisma.payrollBonus.findMany({
      where: { customerId, jahr: year, monat: month, employeeId },
      select: { betrag: true },
    }),
    prisma.payrollCorrection.count({
      where: { customerId, employeeId, ausgleichJahr: year, ausgleichMonat: month, status: { in: ['offen', 'ausgeglichen'] } },
    }),
    prisma.pfaendung.count({ where: { employeeId, customerId, aktiv: true, erledigtAm: null } }),
    bavFuerMonat(employeeId, customerId, year, month, groessen),
    prisma.kurzarbeitMonat.findUnique({
      where: { employeeId_jahr_monat: { employeeId, jahr: year, monat: month } },
      select: { customerId: true },
    }),
  ])
  const gruende = sperrgruende({
    einmalzahlung: kaufmaennisch(boni.reduce((s, b) => s + b.betrag, 0)),
    korrekturen,
    pfaendungen,
    altersvorsorge: altersvorsorge.ergebnis !== null,
    kurzarbeit: !!kurzarbeit && kurzarbeit.customerId === customerId,
  })
  if (gruende.length > 0) {
    return NextResponse.json({ error: sperrtext(gruende) }, { status: 409 })
  }

  // §159 Die Umlagen dieses Monats — dieselbe Stelle wie im Lohnlauf.
  const umlagen = await umlageGrundlagen(customerId, year, month)

  // Der Browser liefert nur die Bemessungsgrundlagen. Was daraus wird,
  // entscheidet der Rechenkern — nicht der Absender. Und was der Browser nicht
  // liefert, kommt aus den Lohn-Stammdaten.
  const eingabe = eingabeVonHand(body, profil, {
    jahr: year,
    monat: month,
    svTage: teil.svTage,
    umlagesaetze: umlagen.saetzeFuer(profil?.krankenkasse),
    umlagepflichtigU1: umlagen.u1Pflichtig,
    hatKinderLautAkte: mitarbeiter.hasChildren,
  })

  let r
  try {
    r = calculatePayroll(eingabe)
  } catch (fehler) {
    return NextResponse.json(
      { error: fehler instanceof Error ? fehler.message : 'Berechnung nicht möglich' },
      { status: 400 },
    )
  }

  // Was an dieser Abrechnung steht: zuerst, dass sie von Hand gerechnet ist und wo sie von den Stammdaten
  // abweicht; dann, was der Rechenkern zu ihr meldet. Was er zum Betrieb meldet, steht beim Betrieb.
  const meldungen = meldungenVerteilen(r.warnings, istBetriebssache, !profil?.krankenkasse)
  const hinweise = [
    ...hinweiseVonHand(profil, eingabe, r.surchargesTotal),
    ...meldungen.abrechnung.map(text => ({ art: 'hinweis' as const, text })),
  ]

  if (vorschau) {
    return NextResponse.json({ vorschau: true, ergebnis: r, hinweise, betrieb: meldungen.betrieb })
  }

  const daten = {
    employeeName: mitarbeiter.name,
    locationId: mitarbeiter.locationId,
    customerId,
    status: 'draft',
    hourlyWage: eingabe.hourlyWage ?? null,
    monthlyWage: eingabe.monthlyWage ?? null,
    taxClass: eingabe.taxClass,
    childCount: eingabe.childCount,
    insuranceType: eingabe.insuranceType,
    pkv: eingabe.pkvMonthly ?? null,
    churchTax: eingabe.churchTax,
    bundesland: eingabe.bundesland ?? null,
    /*
     * §342 Die gerechneten Felder — dieselbe Liste wie im Lohnlauf (`abrechnungsFelder`), nicht eine eigene.
     *
     * Hier stand eine eigene, kürzere. Überschrieb dieser Weg einen Entwurf des Lohnlaufs, blieb stehen, was sie
     * nicht nannte: die Beschäftigungsart, die Pauschsteuer, die Umlagen, die SV-Tage, eine Einmalzahlung samt
     * ihrer Steuer — neben einem neuen Brutto. (§334 hatte zwei solche Felder schon einzeln nachgetragen.)
     */
    ...abrechnungsFelder({
      regularHours: eingabe.regularHours,
      overtimeHours: eingabe.overtimeHours,
      // Fortgezahlte Stunden kennt dieser Weg nicht getrennt: Was eingegeben ist, sind die bezahlten Stunden.
      ausfallHours: 0,
      nightHours: eingabe.nightHours,
      sundayHours: eingabe.sundayHours,
      holidayHours: eingabe.holidayHours,
      saturdayHours: eingabe.saturdayHours,
      vacationDays: eingabe.vacationDays,
      sickDays: eingabe.sickDays,
    }, r),
    // Was nur der Lohnlauf kennt. Oben ist geprüft, dass es für diese Person und diesen Monat nichts davon gibt —
    // hier steht es deshalb ausdrücklich auf null, damit von einem Entwurf davor nichts übrig bleibt.
    korrekturNetto: 0,
    pfaendungBetrag: 0,
    bavMinderungSteuer: 0,
    bavMinderungSv: 0,
    bavZuschussAG: 0,
    kugFiktivEntgelt: 0,
    auszahlungsbetrag: r.netto,
    vonHand: true,
  }

  const entry = await prisma.payrollEntry.upsert({
    where: { employeeId_year_month: { employeeId, year, month } },
    create: { employeeId, year, month, ...daten },
    update: daten,
  })

  /*
   * §338 Was zu dieser Abrechnung zu sagen ist, steht danach an ihr — und ersetzt, was ein früherer Lauf zu
   * derselben Person gesagt hat: Die Hinweise gehören zu der Rechnung, die jetzt dasteht.
   *
   * §342 Die Hinweise zum Betrieb: Hier stand `lassen` — zu Recht, solange dieser Weg ohne die Umlagesätze
   * rechnete und der Rechenkern deshalb jedes Mal meldete, sie seien nicht hinterlegt. Jetzt rechnet er mit ihnen,
   * und was er zum Betrieb meldet, stimmt. Es kommt dazu (`ergaenzen`), wie beim Lauf eines Standorts: Entfernt
   * wird nichts, denn über den übrigen Betrieb weiß eine einzelne Abrechnung nichts.
   */
  await hinweiseErsetzen(prisma, {
    customerId, year, month,
    erstelltVon: session.name ?? session.userId,
    personen: [employeeId],
    betrieb: 'ergaenzen',
    zeilen: [
      ...hinweise.map(h => zurPerson(mitarbeiter, h.art, h.text)),
      ...meldungen.betrieb.map(zumBetrieb),
    ],
  })

  return NextResponse.json({ entry, warnings: r.warnings, hinweise, betrieb: meldungen.betrieb })
}

export async function PATCH(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  const customerId = await resolveCustomerId(session)
  if (!customerId) return NextResponse.json({ error: 'customerId fehlt' }, { status: 400 })

  const body = await req.json().catch(() => ({})) as {
    id?: string; status?: string; notes?: string; approvedBy?: string; approvedAt?: string
  }
  if (!body.id) return NextResponse.json({ error: 'id fehlt' }, { status: 400 })

  const eintrag = await abrechnungImZugriff(session, customerId, body.id)
  if (!eintrag) return NextResponse.json({ error: 'Abrechnung nicht gefunden' }, { status: 404 })

  const ERLAUBTE_STATUS = ['draft', 'approved', 'paid']
  if (body.status && !ERLAUBTE_STATUS.includes(body.status)) {
    return NextResponse.json({ error: 'Unbekannter Status' }, { status: 400 })
  }

  const updated = await prisma.payrollEntry.update({
    where: { id: eintrag.id },
    data: {
      ...(body.status ? { status: body.status } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      // Wer freigibt, steht fest — der Absender bestimmt das nicht selbst.
      ...(body.status === 'approved'
        ? { approvedBy: session.name ?? session.userId, approvedAt: new Date().toISOString() }
        : {}),
    },
  })
  return NextResponse.json({ entry: updated })
}
