import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole, resolveCustomerId } from '@/lib/session'
import { allowedLocationScope } from '@/lib/scope'
import { monatsGrundlagen, abrechnungRechnen, abrechnungsFelder } from '@/lib/payroll-monat'
import { pfaendungFuerMonat } from '@/lib/pfaendung-lauf'
import { bavFuerMonat } from '@/lib/bav-lauf'
import { kurzarbeitFuerMonat, kurzarbeitFestschreiben } from '@/lib/kurzarbeit-lauf'
import { hinweise as abfindungHinweise } from '@/lib/abfindung'
import {
  betriebsgroesse, saetzeFuerMonat,
  type Umlagesaetze, type Katalogeintrag, type Kassenwahl,
} from '@/lib/umlagen'
import { elstamStandBewerten } from '@/lib/elstam'
import { korrekturText } from '@/lib/aufrollung'
import { freigabelagen } from '@/lib/monatsfreigabe'
import { lohnjahrOderFehler } from '@/lib/lohnjahre'
import { hinweiseErsetzen, zurPerson, zumBetrieb, istBetriebssache, mitBetrag, type Hinweiszeile } from '@/lib/lohnhinweise'

/** Erster Beschaeftigungsmonat im Abrechnungsjahr — 1, wenn schon vorher dabei. */
function eintrittsMonatImJahr(eintritt: string | null | undefined, jahr: number): number {
  if (!eintritt || !/^\d{4}-\d{2}/.test(eintritt)) return 1
  const [j, m] = eintritt.split('-').map(Number)
  if (j < jahr) return 1
  if (j > jahr) return 12
  return Math.min(12, Math.max(1, m))
}

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

export const dynamic = 'force-dynamic'

// §102 POST /api/payroll/vorbereiten  { year, month, locationId? }
//
// Erzeugt Abrechnungsentwürfe aus den Lohn-Stammdaten der Mitarbeiter.
// Ohne das müsste jemand Steuerklasse, Versicherung und Lohn bei jeder
// Abrechnung neu eintippen — genau der Grund, warum die Stammdaten am
// Mitarbeiter hängen und nicht am einzelnen Abrechnungslauf.
//
// §115 Vorbereiten heißt auch rechnen: Stunden aus der Zeiterfassung,
// Abwesenheiten und Zuschläge fließen ein, Brutto und Netto stehen danach am
// Entwurf. Eine Abrechnung ohne Beträge ist keine Abrechnung.
export async function POST(req: NextRequest) {
  const session = requireRole(req, ['admin', 'company', 'okun'])
  if (session instanceof NextResponse) return session

  const customerId = await resolveCustomerId(session)
  if (!customerId) return NextResponse.json({ error: 'Kunde nicht gefunden' }, { status: 404 })

  const { year, month, locationId } = await req.json().catch(() => ({})) as {
    year?: number; month?: number; locationId?: string
  }
  if (!year || !month) {
    return NextResponse.json({ error: 'Jahr und Monat sind erforderlich' }, { status: 400 })
  }

  const scope = await allowedLocationScope(session)
  const standortFilter = locationId
    ? (scope.kind === 'all' || scope.ids.includes(locationId)
        ? { locationId }
        : null)
    : (scope.kind === 'all' ? {} : { locationId: { in: scope.ids } })
  if (standortFilter === null) {
    return NextResponse.json({ error: 'Keine Berechtigung für diesen Standort' }, { status: 403 })
  }

  const mitarbeiter = await prisma.employee.findMany({
    where: { customerId, active: true, ...standortFilter },
    select: { id: true, name: true, locationId: true, weeklyHours: true, hasChildren: true },
  })
  const profile = await prisma.employeePayrollProfile.findMany({
    where: { employeeId: { in: mitarbeiter.map(m => m.id) } },
  })
  const profilVon = new Map(profile.map(p => [p.employeeId, p]))

  // §159 Die Umlagen. Zwei Dinge werden einmal fuer den ganzen Lauf bestimmt:
  // die Saetze je Krankenkasse (sie stehen in deren Satzung) und die
  // Betriebsgroesse (sie entscheidet ueber die Teilnahme am U1-Verfahren).
  //
  // Gezaehlt wird ueber ALLE aktiven Beschaeftigten des Unternehmens, nicht
  // nur ueber die des abgerechneten Standorts: §3 AAG stellt auf den
  // Arbeitgeber ab, nicht auf den Betriebsteil.
  const alleFuerGroesse = await prisma.employee.findMany({
    where: { customerId, active: true },
    select: { weeklyHours: true },
  })
  const groesse = betriebsgroesse(
    alleFuerGroesse.map(e => ({ wochenstunden: e.weeklyHours ?? 0 })))

  // §175 Die Umlagesätze DIESES Abrechnungsmonats.
  //
  // Vorher stand hier „der eine Satz je Kasse". Das ging so lange gut, wie
  // keine Kasse ihre Sätze unterjährig ändert — allein 2026 tun das drei:
  // die DAK zum 1. September (U1 von 3,90 auf 1,80 % bei 80 % Erstattung),
  // die IKK classic zum 1. August, die AOK Sachsen-Anhalt die U2 zum 1. Juli.
  // Eine Augustabrechnung mit dem Januarsatz wäre falsch, ohne dass etwas
  // fehlt oder warnt.
  const [kassenwahlen, katalogRoh] = await Promise.all([
    prisma.krankenkassensatz.findMany({ where: { customerId } }),
    prisma.umlageKatalog.findMany(),
  ])
  const wahlListe: Kassenwahl[] = kassenwahlen.map(w => ({
    kasse: w.kasse, u1Erstattung: w.u1Erstattung, u1Satz: w.u1Satz,
    u2Satz: w.u2Satz, gueltigAb: w.gueltigAb,
  }))
  const katalogListe: Katalogeintrag[] = katalogRoh.map(k => ({
    kasse: k.kasse, u1Erstattung: k.u1Erstattung, u1Satz: k.u1Satz,
    u2Satz: k.u2Satz, gueltigAb: k.gueltigAb, geprueft: k.geprueft,
  }))
  const umlageFuer = (kasse?: string | null): Umlagesaetze => {
    if (!kasse) return { u1: null, u2: null, u1Erstattung: null }
    return saetzeFuerMonat(kasse, wahlListe, katalogListe, year, month)
  }

  // Stunden, Abwesenheiten und Zuschläge des Monats — ein Durchlauf für alle
  const grundlagen = await monatsGrundlagen(customerId, year, month, mitarbeiter.map(m => {
    const p = profilVon.get(m.id)
    return {
      employeeId: m.id, weeklyHours: m.weeklyHours, locationId: m.locationId,
      bundesland: p?.bundesland, lohnart: p?.lohnart,
      stundenlohn: p?.stundenlohn, monatsgehalt: p?.monatsgehalt,
      // §120 Wer erst im Laufe des Jahres eingetreten ist, hat eine kleinere
      // anteilige Jahresgrenze fuer Einmalzahlungen.
      eintrittsMonat: eintrittsMonatImJahr(p?.eintrittsdatum, year),
      eintrittsdatum: p?.eintrittsdatum, austrittsdatum: p?.austrittsdatum,
    }
  }))

  // §119 Offene Korrekturen aus aufgerollten Monaten, die in diesem Monat
  // ausgeglichen werden. Sie kommen zum Netto hinzu — ausgezahlt wird der
  // auszahlungsbetrag, nicht das Netto des Monats.
  // Auch die bereits ausgeglichenen zaehlen mit: sonst loescht der zweite Lauf
  // eines Monats die Korrektur wieder aus der Abrechnung, und das Geld
  // verschwaende zwischen zwei Klicks. Nur verworfene bleiben draussen.
  const offeneKorrekturen = await prisma.payrollCorrection.findMany({
    where: {
      customerId, ausgleichJahr: year, ausgleichMonat: month,
      status: { in: ['offen', 'ausgeglichen'] },
      employeeId: { in: mitarbeiter.map(m => m.id) },
    },
  })
  const korrekturenJeMitarbeiter = new Map<string, typeof offeneKorrekturen>()
  for (const k of offeneKorrekturen) {
    korrekturenJeMitarbeiter.set(k.employeeId, [...(korrekturenJeMitarbeiter.get(k.employeeId) ?? []), k])
  }

  const angelegt: string[] = []
  const unvollstaendig: { name: string; fehlt: string[] }[] = []
  const gesperrt: string[] = []
  const hinweise: { name: string; text: string }[] = []
  // §117 Veraltete Steuermerkmale sind der teuerste stille Fehler in der
  // Abrechnung — deshalb werden sie eigens gemeldet und nicht unter die
  // uebrigen Hinweise gemischt.
  const veralteteMerkmale: { name: string; text: string }[] = []
  const ausgeglichen: { name: string; text: string; betrag: number }[] = []
  const verschoben: { name: string; text: string }[] = []
  const nichtBeschaeftigt: string[] = []
  const teilmonate: { name: string; svTage: number }[] = []
  const ohneFreigabe: { name: string; text: string; grund: string }[] = []

  /*
   * §338 Was dieser Lauf zu sagen hat, als Zeilen zum SPEICHERN — neben den Listen der Antwort, nicht statt ihrer.
   *
   * Die Listen oben gehen in die Antwort. Die Seite zeigte davon eine kurze Meldung; die Hinweise je Person zeigte
   * sie nie, und nach dem Neuladen war alles weg. Jetzt wird jeder Hinweis auch als Zeile festgehalten
   * (`lohnhinweise.ts`), und die Seite liest die Zeilen mit den Abrechnungen des Monats.
   *
   * `sage` ist der EINE Weg, zu einer Person etwas auszusprechen: in die Antwort und in die Zeilen. Ein Wächter
   * in den Modultests hält fest, dass in dieser Datei kein `hinweise.push(` daneben steht — sonst gäbe es wieder
   * einen Hinweis, den die Schnittstelle kennt und der Bildschirm nicht.
   */
  const zeilen: Hinweiszeile[] = []
  const gesperrtIds = new Set<string>()
  const sage = (m: { id: string; name: string; locationId: string | null }, text: string) => {
    hinweise.push({ name: m.name, text })
    zeilen.push(zurPerson(m, 'hinweis', text))
  }

  /*
   * §136 Das Abrechnungsjahr wird VOR der Schleife geprueft.
   *
   * Bis hierher fiel der Fehler erst auf, wenn die erste Person gerechnet
   * wurde. Seit die Freigabe des Monats vorgeschaltet ist, kann es passieren,
   * dass gar niemand gerechnet wird — dann waere ein Jahr ohne hinterlegte
   * Rechengroessen stillschweigend durchgegangen, mit der Meldung "0
   * abgerechnet". Das Jahr ist eine Eigenschaft des Laufs, nicht einer Person,
   * und gehoert deshalb an den Anfang.
   */
  try {
    lohnjahrOderFehler(year)
  } catch (fehler) {
    return NextResponse.json(
      { error: fehler instanceof Error ? fehler.message : 'Abrechnungsjahr nicht moeglich' },
      { status: 400 },
    )
  }

  /*
   * §136 Kein Lohn ohne freigegebenen Monat.
   *
   * Weil Zeiterfassung und Lohn bei uns zusammenhaengen, muss niemand mehr
   * "fuenf Stunden nachts, zehn am Sonntag" eintippen — das System rechnet die
   * Zuschlaege selbst aus der gestempelten Zeit. Genau deshalb darf nicht
   * abgerechnet werden, solange die Zeiten noch wackeln: Eine Schicht, die
   * abends nachgetragen wird, waere sonst ein Zuschlag, der NACH der Abrechnung
   * entsteht — und auf dem Beleg staende eine Zahl, die morgen nicht mehr
   * stimmt.
   *
   * Die Standortleitung schliesst den Monat ab und gibt ihn frei; mit der
   * Freigabe sind die Zeiten gesperrt. Darauf ruht die Abrechnung.
   */
  const freigaben = await freigabelagen(
    mitarbeiter.map(m => ({
      employeeId: m.id, lohnart: profilVon.get(m.id)?.lohnart,
    })),
    year, month,
  )

  // §158 Die Abfindungen dieses Monats — einmal geladen für alle.
  // §159 Hinweise, die den Betrieb betreffen und nicht die einzelne Person (`istBetriebssache`).
  const betriebshinweise = new Set<string>()

  const abfindungen = await prisma.payrollBonus.findMany({
    where: {
      customerId, jahr: year, monat: month, art: 'abfindung',
      employeeId: { in: mitarbeiter.map(m => m.id) },
    },
    select: { employeeId: true, betrag: true, beitragsfrei: true },
  })

  for (const m of mitarbeiter) {
    const p = profilVon.get(m.id)

    // Ohne diese Angaben ist keine Abrechnung möglich — das soll auffallen,
    // bevor jemand ein falsches Ergebnis in der Hand hält.
    const fehlt: string[] = []
    if (!p) fehlt.push('Lohn-Stammdaten fehlen vollständig')
    else {
      if (!p.steuerklasse) fehlt.push('Steuerklasse')
      if (!p.versicherungsart) fehlt.push('Versicherungsart')
      if (!p.lohnart) fehlt.push('Lohnart')
      if (p.lohnart === 'stunde' && !p.stundenlohn) fehlt.push('Stundenlohn')
      if (p.lohnart === 'monat' && !p.monatsgehalt) fehlt.push('Monatsgehalt')
      if (!p.bundesland) fehlt.push('Bundesland')
    }
    if (fehlt.length > 0) {
      unvollstaendig.push({ name: m.name, fehlt })
      zeilen.push(zurPerson(m, 'unvollstaendig', `Es fehlt: ${fehlt.join(', ')}.`))
      continue
    }

    // Eine bereits freigegebene Abrechnung wird nicht neu gerechnet — sonst
    // ändert sich still, was jemand geprüft und unterschrieben hat.
    const vorhanden = await prisma.payrollEntry.findUnique({
      where: { employeeId_year_month: { employeeId: m.id, year, month } },
      select: { id: true, status: true },
    })
    if (vorhanden && vorhanden.status !== 'draft') {
      gesperrt.push(m.name)
      // §338 Die Hinweise einer freigegebenen Abrechnung bleiben stehen, wie die Abrechnung selbst.
      gesperrtIds.add(m.id)
      // §119 Eine offene Korrektur darf hier nicht liegenbleiben. Der Monat ist
      // schon freigegeben, also kann das Geld hier nicht mehr fliessen — sie
      // wandert in den naechsten Monat, statt still zu verschwinden.
      const haengende = (korrekturenJeMitarbeiter.get(m.id) ?? [])
        .filter(x => x.status === 'offen')
      for (const k of haengende) {
        const naechster = month === 12
          ? { jahr: year + 1, monat: 1 }
          : { jahr: year, monat: month + 1 }
        await prisma.payrollCorrection.update({
          where: { id: k.id },
          data: { ausgleichJahr: naechster.jahr, ausgleichMonat: naechster.monat },
        })
        const text = `${korrekturText(k.jahr, k.monat, k.differenzNetto)} — `
          + `${MONATE[month - 1]} ist bereits freigegeben, Ausgleich jetzt in `
          + `${MONATE[naechster.monat - 1]} ${naechster.jahr}`
        verschoben.push({ name: m.name, text })
        zeilen.push(zurPerson(m, 'verschoben', text))
      }
      continue
    }

    const stand = elstamStandBewerten(p!.elstamStand, year, month)
    if (!stand.aktuell && stand.hinweis) {
      veralteteMerkmale.push({ name: m.name, text: stand.hinweis })
      zeilen.push(zurPerson(m, 'veraltet', stand.hinweis))
    }

    const grundlage = grundlagen.get(m.id)!

    // §122 Wer in diesem Monat gar nicht beschaeftigt war, bekommt keine
    // Abrechnung — weder vor dem Eintritt noch nach dem Austritt.
    if (!grundlage.beschaeftigt) {
      nichtBeschaeftigt.push(m.name)
      zeilen.push(zurPerson(m, 'nichtBeschaeftigt', 'Vor dem Eintritt oder nach dem Austritt — für diesen Monat gibt es keine Abrechnung.'))
      continue
    }

    // §136 Erst nach der Freigabe des Monats durch die Standortleitung.
    const freigabe = freigaben.get(m.id)
    if (freigabe && !freigabe.frei) {
      ohneFreigabe.push({ name: m.name, text: freigabe.text, grund: freigabe.grund })
      zeilen.push(zurPerson(m, 'ohneFreigabe', freigabe.text))
      continue
    }
    // Fuer die Pflegeversicherung zaehlt, ob jemand Kinder hat — die Angabe am
    // Lohnprofil geht vor, sonst das Merkmal am Mitarbeiter.
    // §156 Was zur betrieblichen Altersvorsorge umgewandelt wird. Es mindert
    // Steuer- und Beitragsbemessung UNTERSCHIEDLICH — deshalb muss es vor der
    // Berechnung feststehen und nicht danach abgezogen werden.
    const bav = await bavFuerMonat(
      m.id, customerId, year, month, lohnjahrOderFehler(year),
    ).catch(() => null)
    if (bav) {
      for (const h of bav.hinweise) sage(m, h)
    }

    // §157 Kurzarbeitergeld. Es geht weder ins Steuer- noch ins Beitragsbrutto,
    // deshalb steht es neben der Rechnung und nicht in ihr — aber die Beiträge
    // auf das fiktive Entgelt gehören in die Arbeitgeberkosten.
    const kurzarbeit = await kurzarbeitFuerMonat(
      m.id, customerId, year, month, lohnjahrOderFehler(year),
      { ...p!, hatKinder: p!.hatKinder ?? m.hasChildren },
    ).catch(fehler => {
      // Eine fehlerhafte Kurzarbeit-Zeile darf den Lohnlauf nicht kippen.
      sage(m, 'Das Kurzarbeitergeld konnte nicht gerechnet werden: '
        + (fehler instanceof Error ? fehler.message : String(fehler)))
      return null
    })
    if (kurzarbeit) {
      for (const h of kurzarbeit.hinweise) sage(m, h)
    }

    let ergebnis
    try {
      ergebnis = abrechnungRechnen(
        { ...p!, hatKinder: p!.hatKinder ?? m.hasChildren },
        grundlage,
        year,
        month,
        bav ?? undefined,
        kurzarbeit ?? undefined,
        {
          saetze: umlageFuer(p!.krankenkasse),
          pflichtigU1: groesse.u1Pflichtig,
        },
      ).ergebnis
    } catch (fehler) {
      // Ein unbekanntes Abrechnungsjahr ist kein Serverfehler, sondern eine
      // Sache, die jemand entscheiden muss.
      return NextResponse.json(
        { error: fehler instanceof Error ? fehler.message : 'Berechnung nicht moeglich' },
        { status: 400 },
      )
    }
    for (const w of ergebnis.warnings) {
      // §159 Fehlende Umlagesätze sind eine Sache des Unternehmens, nicht
      // einer Person. Einmal gesagt reicht — sonst steht derselbe Satz
      // hundertmal in der Liste und niemand liest sie mehr.
      if (istBetriebssache(w)) betriebshinweise.add(w)
      else sage(m, w)
    }

    // §158 Abfindungen dieses Monats. Der Hinweis auf die entfallene
    // Fünftelregelung gehört in jeden Lauf, nicht nur ins Anlegen — die
    // Abrechnung sieht oft jemand anders als die Vereinbarung.
    for (const ab of abfindungen.filter(x => x.employeeId === m.id)) {
      for (const t of abfindungHinweise(year, ab.betrag, ab.beitragsfrei)) {
        sage(m, t)
      }
    }
    if (ergebnis.svTage < 30) teilmonate.push({ name: m.name, svTage: ergebnis.svTage })

    const stammFelder = {
      employeeName: m.name, locationId: m.locationId, customerId,
      hourlyWage: p!.stundenlohn ?? null,
      monthlyWage: p!.monatsgehalt ?? null,
      taxClass: p!.steuerklasse ?? 1,
      childCount: p!.kinderfreibetraege ?? 0,
      insuranceType: p!.versicherungsart ?? 'GKV',
      pkv: p!.pkvBeitrag ?? null,
      churchTax: !!p!.konfession && p!.konfession !== 'keine',
      bundesland: p!.bundesland,
    }
    const gerechnet = abrechnungsFelder(grundlage, ergebnis)

    const korrekturen = korrekturenJeMitarbeiter.get(m.id) ?? []
    const korrekturNetto = Math.round(
      korrekturen.reduce((s, k) => s + k.differenzNetto, 0) * 100) / 100
    for (const k of korrekturen.filter(x => x.status === 'offen')) {
      ausgeglichen.push({
        name: m.name,
        text: korrekturText(k.jahr, k.monat, k.differenzNetto),
        betrag: k.differenzNetto,
      })
    }
    // §338 An der Abrechnung steht JEDE Korrektur, die in ihr steckt — auch die, die ein früherer Lauf dieses
    // Monats schon ausgeglichen hat. Die Antwort nennt nur die neu ausgeglichenen; gespeichert würde beim zweiten
    // Lauf sonst nichts mehr, und der Hinweis verschwände, während das Geld in der Abrechnung bleibt.
    // Mit dem Betrag: Die Antwort trägt ihn in einem eigenen Feld, der Text allein („Nachzahlung aus Oktober")
    // sagte nicht, um wie viel es geht.
    for (const k of korrekturen) {
      zeilen.push(zurPerson(m, 'ausgeglichen', mitBetrag(korrekturText(k.jahr, k.monat, k.differenzNetto), k.differenzNetto)))
    }

    // §155 Lohnpfändung. Sie mindert den AUSZAHLUNGSBETRAG, nicht das Netto:
    // Steuerlich und sozialversicherungsrechtlich ist das Geld verdient, es
    // geht nur an jemand anderen. Gerechnet wird auf dem Netto nach Korrektur,
    // denn das ist der Betrag, der tatsächlich zur Auszahlung anstünde.
    const nettoNachKorrektur = Math.round(
      (gerechnet.netto + korrekturNetto) * 100) / 100
    // §157 Kurzarbeitergeld tritt an die Stelle des ausgefallenen Entgelts und
    // ist deshalb pfändbar wie Arbeitseinkommen (§850 Abs. 4 ZPO). Es gehört in
    // die Bemessung — sonst bliebe bei Kurzarbeit zu wenig einbehalten, und
    // dafür haftet der Arbeitgeber dem Gläubiger persönlich (§840 ZPO).
    const pfaendungsNetto = Math.round(
      (nettoNachKorrektur + (kurzarbeit?.kug ?? 0)) * 100) / 100
    const pfaendung = await pfaendungFuerMonat(
      m.id, customerId, year, month,
      {
        netto: pfaendungsNetto,
        nachtzuschlag: grundlage.nightSurcharge,
        sonntagszuschlag: grundlage.sundaySurcharge,
        feiertagszuschlag: grundlage.holidaySurcharge,
        samstagszuschlag: grundlage.saturdaySurcharge,
        mehrarbeitszuschlag: grundlage.overtimeSurcharge,
        // §850a Nr. 1: die Vergütung der Mehrarbeit, nicht ihr Zuschlag —
        // der steht eine Zeile darüber.
        mehrarbeitsverguetung:
          (p!.stundenlohn ?? 0) * (grundlage.overtimeHours ?? 0),
      },
    ).catch(fehler => ({
      // Eine Pfändung darf den ganzen Lohnlauf nicht kippen. Sie wird gemeldet
      // und nichts einbehalten — zu wenig einzubehalten lässt sich nachholen,
      // zu viel nicht.
      einbehalten: 0, ergebnis: null, hinweise: [],
      fehler: fehler instanceof Error ? fehler.message : String(fehler),
    }))

    if (pfaendung.fehler) {
      sage(m, `Pfändung: ${pfaendung.fehler}`)
    }
    /*
     * §338 Was die Pfändung zu sagen hat — wie gerechnet wurde, wer wie viel bekommt, wer NICHT bedient werden
     * konnte und warum.
     *
     * `pfaendungFuerMonat` liefert das als „Klartext für den Beleg und die Oberfläche". Hier wurde nur ihr Betrag
     * genommen; die Texte gingen nirgends hin, nicht einmal in die Antwort. Ein Gläubiger, der leer ausging,
     * stand damit an keiner Stelle.
     */
    for (const h of pfaendung.hinweise) sage(m, `Pfändung: ${h}`)

    // §157 Das Kurzarbeitergeld kommt zur Auszahlung hinzu: Der Betrieb zahlt
    // es aus und holt es sich von der Agentur zurück.
    const auszahlungsbetrag = Math.round(
      (nettoNachKorrektur + (kurzarbeit?.kug ?? 0) - pfaendung.einbehalten)
      * 100) / 100

    const kugFelder = {
      kugFiktivEntgelt: kurzarbeit?.fiktivEntgelt ?? 0,
    }

    const eintrag = await prisma.payrollEntry.upsert({
      where: { employeeId_year_month: { employeeId: m.id, year, month } },
      create: {
        employeeId: m.id, year, month, status: 'draft', ...stammFelder, ...gerechnet,
        korrekturNetto, pfaendungBetrag: pfaendung.einbehalten, auszahlungsbetrag,
        bavMinderungSteuer: bav?.minderungSteuer ?? 0,
        bavMinderungSv: bav?.minderungSv ?? 0,
        bavZuschussAG: bav?.zuschussAG ?? 0,
        ...kugFelder,
      },
      update: {
        ...stammFelder, ...gerechnet,
        korrekturNetto, pfaendungBetrag: pfaendung.einbehalten, auszahlungsbetrag,
        bavMinderungSteuer: bav?.minderungSteuer ?? 0,
        bavMinderungSv: bav?.minderungSv ?? 0,
        bavZuschussAG: bav?.zuschussAG ?? 0,
        ...kugFelder,
      },
    })

    // Das Ergebnis der Kurzarbeit wird erst festgeschrieben, wenn die
    // Abrechnung steht — sonst zeigte die Abrechnungsliste für die Agentur
    // Zahlen, die auf keinem Beleg stehen.
    if (kurzarbeit?.monatId) {
      await kurzarbeitFestschreiben(kurzarbeit.monatId, kurzarbeit)
    }

    // Erst wenn die Korrektur wirklich an einer Abrechnung haengt, gilt sie als
    // ausgeglichen. Sonst waere sie verbucht, ohne dass jemand Geld bekommt.
    for (const k of korrekturen.filter(x => x.status === 'offen')) {
      await prisma.payrollCorrection.update({
        where: { id: k.id },
        data: { status: 'ausgeglichen', ausgeglichenIn: eintrag.id },
      })
    }
    angelegt.push(m.name)
  }

  const teile: string[] = []
  if (angelegt.length > 0) teile.push(`${angelegt.length} Abrechnungen berechnet`)
  if (gesperrt.length > 0) teile.push(`${gesperrt.length} bereits freigegeben und unverändert`)
  if (unvollstaendig.length > 0) teile.push(`${unvollstaendig.length} ohne vollständige Lohn-Stammdaten`)
  if (veralteteMerkmale.length > 0) {
    teile.push(`${veralteteMerkmale.length} mit veraltetem ELStAM-Stand`)
  }
  if (nichtBeschaeftigt.length > 0) {
    teile.push(`${nichtBeschaeftigt.length} in diesem Monat nicht beschäftigt`)
  }
  if (ohneFreigabe.length > 0) {
    // §136 Ganz vorn in der Meldung: Das ist kein Randfall, sondern der Grund,
    // warum jemand kein Geld bekommt.
    teile.unshift(`${ohneFreigabe.length} ohne freigegebenen Monatsabschluss`)
  }
  if (teilmonate.length > 0) {
    teile.push(`${teilmonate.length} Teilmonate`)
  }
  if (verschoben.length > 0) {
    teile.push(`${verschoben.length} Korrekturen in den Folgemonat verschoben`)
  }
  if (ausgeglichen.length > 0) {
    const summe = ausgeglichen.reduce((s, x) => s + x.betrag, 0)
    teile.push(`${ausgeglichen.length} Korrekturen ausgeglichen `
      + `(${summe >= 0 ? '+' : ''}${summe.toFixed(2)} EUR)`)
  }

  for (const t of Array.from(betriebshinweise)) {
    hinweise.push({ name: "Unternehmen", text: t })
    zeilen.push(zumBetrieb(t))
  }
  // §338 Die Zusammenfassung zählte die Hinweise nicht — wer sie las, erfuhr nicht einmal, DASS es welche gibt.
  if (hinweise.length > 0) {
    teile.push(`${hinweise.length} ${hinweise.length === 1 ? 'Hinweis' : 'Hinweise'} — sie stehen bei den Abrechnungen`)
  }

  /*
   * §338 Speichern, was der Lauf zu sagen hatte.
   *
   * Ersetzt werden die Zeilen aller, die der Lauf angefasst hat — auch derer, zu denen er nichts mehr zu sagen
   * hat: Ein Hinweis, dessen Grund behoben ist, muss verschwinden. Wer eine freigegebene Abrechnung hat, behält
   * seine Zeilen (dazu kommt höchstens eine verschobene Korrektur); wer zu einem anderen Standort gehört, wurde
   * gar nicht geladen.
   *
   * Die Hinweise zum BETRIEB ersetzt nur ein Lauf über den ganzen Betrieb. Rechnet eine Standortleitung — oder die
   * Unternehmensebene für EINEN Standort —, kommen ihre dazu, und die aus den anderen Häusern bleiben stehen.
   */
  const ganzerBetrieb = !locationId && (scope.kind === 'all' || session.role === 'company')
  const hinweiseGespeichert = await hinweiseErsetzen(prisma, {
    customerId, year, month,
    erstelltVon: session.name ?? session.userId,
    personen: mitarbeiter.filter(m => !gesperrtIds.has(m.id)).map(m => m.id),
    betrieb: ganzerBetrieb ? 'ersetzen' : 'ergaenzen',
    zeilen,
  })

  return NextResponse.json({
    angelegt: angelegt.length,
    gesperrt,
    unvollstaendig,
    veralteteMerkmale,
    nichtBeschaeftigt,
    ohneFreigabe,
    teilmonate,
    ausgeglichen,
    verschoben,
    hinweise,
    // §338 Wie viele Hinweise zu diesem Lauf jetzt bei den Abrechnungen des Monats stehen.
    hinweiseGespeichert,
    hinweis: teile.length > 0 ? teile.join(' · ') + '.' : 'Keine Mitarbeiter zum Abrechnen gefunden.',
  })
}
