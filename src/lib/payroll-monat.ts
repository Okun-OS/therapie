/**
 * §115 Die Grundlage einer Monatsabrechnung aus den echten Daten des Monats.
 *
 * Vorher hat "Abrechnung vorbereiten" nur die Stammdaten übertragen — Brutto und
 * Netto blieben null. Damit war die Lohnabrechnung leer, der DATEV-Export ohne
 * Lohnarten und die SEPA-Datei ohne Zahlung.
 *
 * Hier werden deshalb die Zahlen zusammengetragen, die eine Abrechnung braucht:
 * geleistete Stunden aus der Zeiterfassung, Urlaub und Krankheit aus den
 * Abwesenheiten, Zuschläge aus dem Regelwerk des Kunden. Gerechnet wird
 * anschließend in der Lohn-Engine — hier wird nichts geschätzt.
 */

import { prisma } from './prisma'
import { voraussichtlicherJahreslohn, beschaeftigtSeitMonat, bisherJeGrenze } from './einmalbezug'
import { lohnjahr } from './lohnjahre'
import { svTageImMonat } from './teilmonat'
import { calculatePayroll, type PayrollInput, type PayrollResult } from './payroll-engine'
import type { Umlagesaetze } from './umlagen'
import {
  computeWithRules, DEFAULT_SURCHARGE_RULES,
  type ConfiguredSurchargeRule,
} from './surcharge-engine'
import {
  ausfallStundenAmTag, arbeitstageDerFehlzeit, tageVonBis, BEZAHLTE_AUSFALLARTEN,
} from './ausfallstunden'
import { AU_ARTEN } from './bem'
import { getPublicHolidayName } from './holidays'
import { kaufmaennisch } from './runden'
// §329 Die Zuordnung einer Regel zu ihrer Zuschlagsart stand hier; sie steht jetzt bei der Summe, die sie mit der Übersicht teilt.
import { zuschlagsart } from './zuschlagssumme'

export interface MonatsGrundlage {
  regularHours: number
  overtimeHours: number
  /**
   * §227 Stunden aus bezahlten Fehlzeiten, die in `regularHours` mit
   * enthalten sind.
   *
   * Getrennt geführt, weil die Abrechnung auf dem Lohnzettel auseinanderhalten
   * muss, was gearbeitet und was fortgezahlt wurde — und weil sonst niemand
   * nachrechnen kann, wie die Stundenzahl zustande kam.
   */
  ausfallHours: number
  nightHours: number
  saturdayHours: number
  sundayHours: number
  holidayHours: number
  vacationDays: number
  sickDays: number
  nightSurcharge: number
  saturdaySurcharge: number
  sundaySurcharge: number
  holidaySurcharge: number
  overtimeSurcharge: number
  otherSurcharge: number
  /** Stundensatz, mit dem die prozentualen Zuschläge gerechnet wurden. */
  zuschlagsStundenlohn: number | null
  /** §120 Einmalzahlungen dieses Monats und ihr beitragsfreier Anteil */
  sonstigeBezuege: number
  sonstigeBezuegeBeitragsfrei: number
  /** Jahreswerte, die die Steuer auf Einmalzahlungen braucht */
  bisherSteuerBrutto: number
  bisherBeitragspflichtig: number
  /** §334 … je Bemessungsgrenze, und die früheren Monate, für die nur ein Ersatz gerechnet werden konnte */
  bisherBeitragspflichtigRv?: number
  bisherBeitragspflichtigKv?: number
  bisherErsatzMonate?: number[]
  /** §334 Die SV-Tage der früheren Monate je Grenze, und die Monate seit dem Eintritt ohne Abrechnung */
  bisherSvTageRv?: number
  bisherSvTageKv?: number
  bisherFehlendeMonate?: number[]
  bisherigeEinmalzahlungen: number
  eintrittsMonat: number
  /** §122 SV-Tage des Monats — weniger als 30 heißt Teilmonat */
  svTage: number
  /** War der Mitarbeiter in diesem Monat überhaupt beschäftigt? */
  beschaeftigt: boolean
}

const leer = (): MonatsGrundlage => ({
  regularHours: 0, overtimeHours: 0, ausfallHours: 0,
  nightHours: 0, saturdayHours: 0, sundayHours: 0, holidayHours: 0,
  vacationDays: 0, sickDays: 0,
  nightSurcharge: 0, saturdaySurcharge: 0, sundaySurcharge: 0,
  holidaySurcharge: 0, overtimeSurcharge: 0, otherSurcharge: 0,
  zuschlagsStundenlohn: null,
  sonstigeBezuege: 0, sonstigeBezuegeBeitragsfrei: 0,
  bisherSteuerBrutto: 0, bisherBeitragspflichtig: 0,
  bisherigeEinmalzahlungen: 0, eintrittsMonat: 1,
  svTage: 30, beschaeftigt: true,
})

/** Erster und letzter Tag des Monats als YYYY-MM-DD. */
export function monatsGrenzen(year: number, month: number): { von: string; bis: string } {
  const mm = String(month).padStart(2, '0')
  const letzter = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return { von: `${year}-${mm}-01`, bis: `${year}-${mm}-${String(letzter).padStart(2, '0')}` }
}

/**
 * Der Stundensatz für prozentuale Zuschläge.
 *
 * Bei Monatsgehalt gibt es keinen Stundenlohn — §3b EStG rechnet Zuschläge aber
 * auf den Grundlohn je Stunde. Der wird aus Gehalt und Wochenstunden abgeleitet
 * (13 Wochen je Quartal / 3 Monate = 4,3333 Wochen je Monat).
 */
export function zuschlagsStundenlohn(
  lohnart: string | null | undefined,
  stundenlohn: number | null | undefined,
  monatsgehalt: number | null | undefined,
  wochenstunden: number | null | undefined,
): number | null {
  if (lohnart === 'stunde' && stundenlohn) return stundenlohn
  if (monatsgehalt && wochenstunden && wochenstunden > 0) {
    return monatsgehalt / (wochenstunden * (13 / 3))
  }
  return stundenlohn ?? null
}

/** Das aktive Zuschlagsregelwerk des Kunden; ohne eigenes gelten die gesetzlichen Vorgaben. */
export async function zuschlagsregelnLaden(
  customerId: string,
  locationId?: string | null,
): Promise<ConfiguredSurchargeRule[]> {
  const regelwerke = await prisma.surchargeRuleSet.findMany({
    where: { customerId },
    include: { rules: true },
  })
  // Ein Regelwerk für den Standort geht vor, sonst das Regelwerk des Unternehmens
  const passend = regelwerke.find(r => locationId && r.locationId === locationId)
    ?? regelwerke.find(r => !r.locationId)
    ?? regelwerke[0]

  const regeln = (passend?.rules ?? []).filter(r => r.isActive)
  if (regeln.length === 0) return DEFAULT_SURCHARGE_RULES

  return regeln.map(r => ({
    id: r.id, name: r.name, description: r.description ?? undefined, type: r.type,
    timeStart: r.timeStart ?? undefined, timeEnd: r.timeEnd ?? undefined,
    daysOfWeek: r.daysOfWeek, includeHolidays: r.includeHolidays, excludeHolidays: r.excludeHolidays,
    rateType: r.rateType as ConfiguredSurchargeRule['rateType'], rateValue: r.rateValue,
    priority: r.priority, roundingMinutes: r.roundingMinutes,
    maxMinutesPerDay: r.maxMinutesPerDay, isActive: r.isActive, sortOrder: r.sortOrder,
  }))
}

export interface MitarbeiterMonat {
  employeeId: string
  weeklyHours: number
  locationId?: string | null
  bundesland?: string | null
  lohnart?: string | null
  stundenlohn?: number | null
  monatsgehalt?: number | null
  /** Erster Beschäftigungsmonat im Abrechnungsjahr — für die anteilige Jahresgrenze */
  eintrittsMonat?: number
  /** §122 Ein- und Austritt — bestimmen die SV-Tage des Monats */
  eintrittsdatum?: string | null
  austrittsdatum?: string | null
}

/**
 * Stunden, Abwesenheiten und Zuschläge des Monats je Mitarbeiter.
 *
 * Ein Durchlauf für alle Mitarbeiter, damit ein Abrechnungslauf nicht pro Person
 * die Datenbank befragt.
 */
export async function monatsGrundlagen(
  customerId: string,
  year: number,
  month: number,
  mitarbeiter: MitarbeiterMonat[],
): Promise<Map<string, MonatsGrundlage>> {
  const ergebnis = new Map<string, MonatsGrundlage>()
  for (const m of mitarbeiter) ergebnis.set(m.employeeId, leer())
  if (mitarbeiter.length === 0) return ergebnis

  const { von, bis } = monatsGrenzen(year, month)
  const ids = mitarbeiter.map(m => m.employeeId)

  // §120 Einmalzahlungen dieses Monats und die Jahreswerte, die ihre
  // Besteuerung braucht: die Steuer auf eine Einmalzahlung ist der Unterschied
  // zwischen der Jahressteuer mit und ohne sie.
  const [bonusse, frueherImJahr, frueherBonusse] = await Promise.all([
    prisma.payrollBonus.findMany({
      where: { customerId, jahr: year, monat: month, employeeId: { in: mitarbeiter.map(m => m.employeeId) } },
    }),
    prisma.payrollEntry.findMany({
      where: {
        customerId, year, month: { lt: month },
        employeeId: { in: mitarbeiter.map(m => m.employeeId) },
      },
      select: {
        employeeId: true, month: true, steuerBrutto: true, svBrutto: true, sonstigeBezuege: true,
        svTage: true, beitragspflichtigRv: true, beitragspflichtigKv: true, insuranceType: true,
      },
    }),
    prisma.payrollBonus.findMany({
      where: { customerId, jahr: year, monat: { lt: month }, employeeId: { in: mitarbeiter.map(m => m.employeeId) } },
      select: { employeeId: true, monat: true, betrag: true, beitragsfrei: true },
    }),
  ])

  const [zeiten, abwesenheiten, stammdaten, planProfile] = await Promise.all([
    prisma.timeLog.findMany({
      where: { employeeId: { in: ids }, date: { gte: von, lte: bis }, clockOut: { not: null } },
      // §329 Eine feste Reihenfolge: Eine Summe aus Kommazahlen hängt in der letzten Stelle an der Reihenfolge,
      // und ohne diese Zeile bestimmte sie die Datenbank. Die Rundung fängt das jetzt ab — es soll trotzdem
      // nicht vom Zufall abhängen, welche Zahl gerundet wird.
      orderBy: [{ date: 'asc' }, { clockIn: 'asc' }, { id: 'asc' }],
    }),
    prisma.absence.findMany({
      where: { employeeId: { in: ids }, startDate: { lte: bis }, endDate: { gte: von } },
    }),
    /*
     * §227 Arbeitstage und Tagesmuster — für die Entgeltfortzahlung.
     *
     * Ohne diese beiden Felder lässt sich nicht sagen, was ein Krankheitstag
     * gekostet hat: `weeklyHours / 5` stimmt nur für die Fünf-Tage-Woche.
     */
    prisma.employee.findMany({
      where: { id: { in: ids } },
      select: { id: true, workDaysPerWeek: true, fixedOffDays: true },
    }),
    prisma.employeePlanningProfile.findMany({
      where: { employeeId: { in: ids } },
      select: { employeeId: true, planungsStundenSoll: true, tagesmuster: true },
    }),
  ])
  const stammJeId = new Map(stammdaten.map(e => [e.id, e]))
  const profilJeId = new Map(planProfile.map(p => [p.employeeId, p]))

  // Regelwerke je Standort nur einmal laden
  const regelnJeStandort = new Map<string, ConfiguredSurchargeRule[]>()
  for (const m of mitarbeiter) {
    const key = m.locationId ?? ''
    if (!regelnJeStandort.has(key)) {
      regelnJeStandort.set(key, await zuschlagsregelnLaden(customerId, m.locationId))
    }
  }

  const zeitenJeMitarbeiter = new Map<string, typeof zeiten>()
  for (const z of zeiten) {
    const liste = zeitenJeMitarbeiter.get(z.employeeId) ?? []
    liste.push(z)
    zeitenJeMitarbeiter.set(z.employeeId, liste)
  }

  for (const m of mitarbeiter) {
    const g = ergebnis.get(m.employeeId)!

    const eigeneBonusse = bonusse.filter(b => b.employeeId === m.employeeId)
    // §332 Summen von Beträgen — mit der EINEN Rundung (`runden.ts`), wie alles Geld im Lohn.
    g.sonstigeBezuege = kaufmaennisch(eigeneBonusse.reduce((s, b) => s + b.betrag, 0))
    g.sonstigeBezuegeBeitragsfrei = kaufmaennisch(
      eigeneBonusse.filter(b => b.beitragsfrei).reduce((s, b) => s + b.betrag, 0))

    const vormonate = frueherImJahr.filter(e => e.employeeId === m.employeeId)
    g.bisherSteuerBrutto = kaufmaennisch(vormonate.reduce((s, e) => s + e.steuerBrutto, 0))
    // §158 Beitragsfreie Einmalzahlungen — vor allem echte Abfindungen — sind
    // kein Arbeitsentgelt (§14 SGB IV). Sie verbrauchen deshalb nichts von der
    // anteiligen Jahresgrenze. Sie mitzuzählen hieße, eine spätere
    // Einmalzahlung zu niedrig zu verbeitragen.
    const frueherBeitragsfrei = kaufmaennisch(
      frueherBonusse
        .filter(b => b.employeeId === m.employeeId && b.beitragsfrei)
        .reduce((s, b) => s + b.betrag, 0))
    g.bisherBeitragspflichtig = kaufmaennisch(Math.max(0,
      vormonate.reduce((s, e) => s + e.svBrutto + e.sonstigeBezuege, 0)
      - frueherBeitragsfrei))
    /*
     * §334 Dieselbe Frage, je Bemessungsgrenze beantwortet (`bisherJeGrenze`).
     *
     * Die Zeile darüber zählt das ganze SV-Brutto und die ganzen Einmalzahlungen — EINE Zahl für beide Grenzen.
     * Sie bleibt als Rückfall für ein Jahr ohne hinterlegte Grenzen; gerechnet wird mit den beiden darunter.
     */
    /*
     * §334 Der Eintrittsmonat kommt aus dem Eintrittsdatum, wenn der Aufrufer ihn nicht nennt.
     *
     * Hier stand `m.eintrittsMonat ?? 1`. Die Vorbereitung des Monats nennt ihn, die Aufrollung nennt nur das
     * Datum — sie rechnete die Jahresgrenze deshalb immer ab Januar, auch für jemanden, der im Juni anfing, und
     * meldete für dessen Weihnachtsgeld einen Unterschied, den es nicht gab.
     */
    const eintrittsMonat = m.eintrittsMonat ?? beschaeftigtSeitMonat(m.eintrittsdatum, year)
    const groessen = lohnjahr(year)
    if (groessen) {
      const beitragsfreiJeMonat = new Map<number, number>()
      for (const b of frueherBonusse) {
        if (b.employeeId === m.employeeId && b.beitragsfrei) {
          beitragsfreiJeMonat.set(b.monat, (beitragsfreiJeMonat.get(b.monat) ?? 0) + b.betrag)
        }
      }
      const bisher = bisherJeGrenze(
        vormonate.map(e => ({
          monat: e.month, svBrutto: e.svBrutto, sonstigeBezuege: e.sonstigeBezuege, svTage: e.svTage,
          beitragspflichtigRv: e.beitragspflichtigRv, beitragspflichtigKv: e.beitragspflichtigKv,
          versicherung: e.insuranceType,
        })),
        beitragsfreiJeMonat,
        { rvMonat: groessen.bbgRvAvMonat, kvMonat: groessen.bbgKvPvMonat },
        { von: eintrittsMonat, bis: month - 1 },
      )
      g.bisherBeitragspflichtigRv = bisher.rv
      g.bisherBeitragspflichtigKv = bisher.kv
      g.bisherErsatzMonate = bisher.ersatzMonate
      g.bisherSvTageRv = bisher.tageRv
      g.bisherSvTageKv = bisher.tageKv
      g.bisherFehlendeMonate = bisher.fehlendeMonate
    }
    g.bisherigeEinmalzahlungen = kaufmaennisch(
      frueherBonusse.filter(b => b.employeeId === m.employeeId)
        .reduce((s, b) => s + b.betrag, 0))
    g.eintrittsMonat = eintrittsMonat

    // §122 Ein Teilmonat kürzt Gehalt und Bemessungsgrenzen. Wer im Monat gar
    // nicht beschäftigt war, bekommt keine Abrechnung.
    const teil = svTageImMonat(year, month, m.eintrittsdatum, m.austrittsdatum)
    g.svTage = teil.svTage
    g.beschaeftigt = teil.beschaeftigt

    const regeln = regelnJeStandort.get(m.locationId ?? '') ?? DEFAULT_SURCHARGE_RULES

    /*
     * §276 EIN Grundlohn, für die Zahlung und für die Steuerfreiheit.
     *
     * Hier wurde der abgeleitete Stundenlohn auf Cent gerundet in die
     * Grundlage geschrieben — und die Zuschläge darunter mit dem
     * UNGERUNDETEN Wert gezahlt. Beides zusammen ergibt einen Zuschlag, der
     * den §3b-Höchstbetrag um Bruchteile eines Cents übersteigt, weil die
     * Grenze aus dem gerundeten Grundlohn gebildet wird.
     *
     * Gemessen am 01.11.2026: 43,15 Nachtstunden, Grundlohn 21,98 €/h.
     * Gezahlt wurden 237,12 €, steuerfrei blieben 237,11 € — ein Cent
     * steuerpflichtiger Nachtzuschlag. Für ein Lohnbüro ist das eine eigene
     * Lohnart über einen Cent, und auf dem Lohnzettel geht die Rechnung
     * nicht auf: 21,98 × 43,15 × 25 % sind 237,11 und nicht 237,12.
     *
     * Gerundet wird deshalb EINMAL, vor beidem. Der ausgewiesene Grundlohn
     * ist damit auch der, mit dem gerechnet wurde — nachrechenbar von Hand.
     */
    const satzRoh = zuschlagsStundenlohn(m.lohnart, m.stundenlohn, m.monatsgehalt, m.weeklyHours)
    const satz = satzRoh != null ? kaufmaennisch(satzRoh) : null
    g.zuschlagsStundenlohn = satz

    let minuten = 0
    for (const z of zeitenJeMitarbeiter.get(m.employeeId) ?? []) {
      if (!z.clockOut) continue
      const gearbeitet = z.totalMinutes ?? 0
      minuten += gearbeitet

      const treffer = computeWithRules(
        { date: z.date, clockIn: z.clockIn, clockOut: z.clockOut, totalMinutes: gearbeitet },
        regeln, m.bundesland ?? undefined, satz ?? undefined,
      )
      for (const r of treffer.byRule) {
        const regel = regeln.find(x => x.id === r.ruleId)
        const stunden = r.minutes / 60
        switch (zuschlagsart(regel?.type ?? '', r.ruleName)) {
          case 'night': g.nightHours += stunden; g.nightSurcharge += r.euros; break
          case 'saturday': g.saturdayHours += stunden; g.saturdaySurcharge += r.euros; break
          case 'sunday': g.sundayHours += stunden; g.sundaySurcharge += r.euros; break
          case 'holiday': g.holidayHours += stunden; g.holidaySurcharge += r.euros; break
          case 'overtime': g.overtimeSurcharge += r.euros; break
          default: g.otherSurcharge += r.euros
        }
      }
    }

    /*
     * §227 Entgeltfortzahlung: Ein Krankheitstag zählt mit seinen Stunden.
     *
     * WAS VORHER PASSIERTE
     * `regularHours` kam allein aus der gestempelten Zeit. Bei einem
     * Monatsgehalt fiel das nicht auf — da rechnet die Abrechnung mit dem
     * Gehalt. Bei STUNDENLOHN ist `regularPay = stundenlohn × Stunden`, und
     * damit war eine Woche Krankheit eine Woche ohne Geld. Das ist kein
     * Rundungsfehler, sondern ein Verstoß gegen §3 EntgFG.
     *
     * WARUM TAG FÜR TAG UND NICHT ÜBER DIE SUMME
     * Wer sich für den Nachmittag krankmeldet, hat am selben Tag gestempelt.
     * Würde der Tag zusätzlich voll gutgeschrieben, bekäme er ihn doppelt
     * bezahlt. Ein Tag mit gestempelter Zeit wird deshalb übersprungen — die
     * tatsächliche Zeit gewinnt.
     */
    const stamm = stammJeId.get(m.employeeId)
    const profil = profilJeId.get(m.employeeId)
    const ausfallPerson = {
      weeklyHours: m.weeklyHours,
      planungsStundenSoll: profil?.planungsStundenSoll ?? null,
      tagesmuster: profil?.tagesmuster,
      workDaysPerWeek: stamm?.workDaysPerWeek ?? null,
      fixedOffDays: stamm?.fixedOffDays ?? null,
    }
    const gestempelteTage = new Set(
      (zeitenJeMitarbeiter.get(m.employeeId) ?? []).filter(z => z.clockOut).map(z => z.date),
    )
    let ausfallStunden = 0
    for (const a of abwesenheiten.filter(x => x.employeeId === m.employeeId)) {
      if (!BEZAHLTE_AUSFALLARTEN.includes(a.type)) continue
      for (const tag of tageVonBis(
        a.startDate > von ? a.startDate : von,
        a.endDate < bis ? a.endDate : bis,
      )) {
        if (gestempelteTage.has(tag)) continue
        ausfallStunden += ausfallStundenAmTag(ausfallPerson, tag, {
          feiertag: !!getPublicHolidayName(tag, m.bundesland ?? undefined),
        })
      }
    }
    g.ausfallHours = Math.round(ausfallStunden * 100) / 100

    // Sollstunden aus dem Vertrag; alles darüber sind Überstunden.
    const gearbeitet = minuten / 60 + ausfallStunden
    const soll = m.weeklyHours > 0 ? m.weeklyHours * (13 / 3) : gearbeitet
    g.regularHours = Math.round(Math.min(gearbeitet, soll) * 100) / 100
    g.overtimeHours = Math.round(Math.max(0, gearbeitet - soll) * 100) / 100

    for (const feld of [
      'nightHours', 'saturdayHours', 'sundayHours', 'holidayHours',
      'nightSurcharge', 'saturdaySurcharge', 'sundaySurcharge', 'holidaySurcharge',
      'overtimeSurcharge', 'otherSurcharge',
    ] as const) {
      /*
       * §329 Kaufmännisch, mit der EINEN Funktion (`runden.ts`). Hier stand `Math.round(x * 100) / 100` — das
       * rundet einen halben Cent je nach Binärdarstellung auf oder ab, und die Summe eines Monats lag je nach
       * Reihenfolge der Tage einmal knapp darüber und einmal knapp darunter.
       */
      g[feld] = kaufmaennisch(g[feld])
    }
  }

  /*
   * Urlaub und Krankheit: die Arbeitstage, die in diesen Monat fallen.
   *
   * §227 Gezählt gegen die Arbeitstage DIESER Person. Vorher nahm die
   * Zählung Montag bis Freitag für jeden — wer mittwochs fest frei hat,
   * bekam damit einen Krankheitstag angerechnet, den es nicht gab.
   */
  for (const a of abwesenheiten) {
    const g = ergebnis.get(a.employeeId)
    if (!g) continue
    const stamm = stammJeId.get(a.employeeId)
    const profil = profilJeId.get(a.employeeId)
    const tage = arbeitstageDerFehlzeit(
      {
        weeklyHours: mitarbeiter.find(m => m.employeeId === a.employeeId)?.weeklyHours ?? 0,
        planungsStundenSoll: profil?.planungsStundenSoll ?? null,
        tagesmuster: profil?.tagesmuster,
        workDaysPerWeek: stamm?.workDaysPerWeek ?? null,
        fixedOffDays: stamm?.fixedOffDays ?? null,
      },
      a.startDate > von ? a.startDate : von,
      a.endDate < bis ? a.endDate : bis,
    )
    if (a.type === 'urlaub') g.vacationDays += tage
    else if (AU_ARTEN.includes(a.type)) g.sickDays += tage
  }

  return ergebnis
}

export interface AbrechnungsStammdaten {
  lohnart?: string | null
  stundenlohn?: number | null
  monatsgehalt?: number | null
  steuerklasse?: number | null
  kinderfreibetraege?: number | null
  versicherungsart?: string | null
  pkvBeitrag?: number | null
  zusatzbeitrag?: number | null
  konfession?: string | null
  bundesland?: string | null
  /** Hat Kinder — entscheidet über den Zuschlag zur Pflegeversicherung */
  hatKinder?: boolean | null
  /** Kinder unter 25 — ab dem zweiten mindert jedes den Pflegebeitrag */
  kinderUnter25?: number | null
  rentenversicherungspflichtig?: boolean | null
  /** Freibetrag und Hinzurechnungsbetrag laut ELStAM, Monatsbetrag */
  freibetragMonat?: number | null
  hinzurechnungMonat?: number | null
  faktor?: number | null
  /** §121 Vereinbarte Beschäftigungsart: regulaer | minijob | kurzfristig */
  beschaeftigungsart?: string | null
  rvBefreiung?: boolean | null
  pauschalsteuer?: boolean | null
  /** §158 Entgelt aus einer weiteren Beschäftigung bei einem anderen Arbeitgeber */
  weiteresEntgelt?: number | null
  nebenbeschaeftigung?: boolean | null
  /**
   * §134 Seit wann die Person beschäftigt ist. Wird gebraucht, um den
   * voraussichtlichen Jahresarbeitslohn zu schätzen, wenn die Monate davor
   * nicht in diesem System abgerechnet wurden.
   */
  eintrittsdatum?: string | null
}

/** Aus Stammdaten und Monatsgrundlage die fertige Abrechnung rechnen. */
export function abrechnungRechnen(
  stamm: AbrechnungsStammdaten,
  g: MonatsGrundlage,
  jahr: number,
  monat?: number,
  /** §156 Was zur betrieblichen Altersvorsorge umgewandelt wird */
  bav?: { umwandlung: number; minderungSteuer: number; minderungSv: number },
  /** §157 Kurzarbeitergeld und die Beiträge auf das fiktive Entgelt */
  kurzarbeit?: { kug: number; svAgFiktiv: number; istEntgelt?: number | null },
  /** §159 Umlagesätze der Kasse und Teilnahme am U1-Verfahren */
  umlage?: { saetze: Umlagesaetze; pflichtigU1: boolean },
): { eingabe: PayrollInput; ergebnis: PayrollResult } {
  // Der Grundlohn je Stunde ist der Maßstab für die Steuerfreiheit der
  // Zuschläge — beim Monatsgehalt aus Gehalt und Wochenstunden abgeleitet.
  const eingabe: PayrollInput = {
    jahr,
    monat,
    bavUmwandlung: bav?.umwandlung ?? 0,
    bavMinderungSteuer: bav?.minderungSteuer ?? 0,
    bavMinderungSv: bav?.minderungSv ?? 0,
    kug: kurzarbeit?.kug ?? 0,
    kugSvAG: kurzarbeit?.svAgFiktiv ?? 0,
    kurzarbeitIstEntgelt: kurzarbeit?.istEntgelt ?? undefined,
    svTage: g.svTage,
    sonstigeBezuege: g.sonstigeBezuege,
    sonstigeBezuegeBeitragsfrei: g.sonstigeBezuegeBeitragsfrei,
    bisherBeitragspflichtig: g.bisherBeitragspflichtig,
    bisherBeitragspflichtigRv: g.bisherBeitragspflichtigRv,
    bisherBeitragspflichtigKv: g.bisherBeitragspflichtigKv,
    bisherErsatzMonate: g.bisherErsatzMonate,
    bisherSvTageRv: g.bisherSvTageRv,
    bisherSvTageKv: g.bisherSvTageKv,
    bisherFehlendeMonate: g.bisherFehlendeMonate,
    eintrittsMonat: g.eintrittsMonat,
    hourlyWage: stamm.lohnart === 'stunde' ? (stamm.stundenlohn ?? undefined) : undefined,
    monthlyWage: stamm.lohnart === 'monat' ? (stamm.monatsgehalt ?? undefined) : undefined,
    regularHours: g.regularHours,
    overtimeHours: g.overtimeHours,
    nightHours: g.nightHours,
    sundayHours: g.sundayHours,
    holidayHours: g.holidayHours,
    saturdayHours: g.saturdayHours,
    vacationDays: g.vacationDays,
    sickDays: g.sickDays,
    nightSurcharge: g.nightSurcharge,
    sundaySurcharge: g.sundaySurcharge,
    holidaySurcharge: g.holidaySurcharge,
    saturdaySurcharge: g.saturdaySurcharge,
    overtimeSurcharge: g.overtimeSurcharge,
    otherSurcharge: g.otherSurcharge,
    taxClass: (stamm.steuerklasse ?? 1) as PayrollInput['taxClass'],
    childCount: stamm.kinderfreibetraege ?? 0,
    insuranceType: stamm.versicherungsart === 'PKV' ? 'PKV' : 'GKV',
    pkvMonthly: stamm.pkvBeitrag ?? undefined,
    zusatzbeitragPercent: stamm.zusatzbeitrag ?? undefined,
    hasChildren: stamm.hatKinder ?? undefined,
    childrenUnder25: stamm.kinderUnter25 ?? undefined,
    rvExempt: stamm.rentenversicherungspflichtig === false,
    freibetragMonat: stamm.freibetragMonat ?? undefined,
    hinzurechnungMonat: stamm.hinzurechnungMonat ?? undefined,
    faktor: stamm.faktor ?? undefined,
    beschaeftigungsart: stamm.beschaeftigungsart ?? undefined,
    rvBefreiung: stamm.rvBefreiung ?? undefined,
    pauschalsteuer: stamm.pauschalsteuer ?? undefined,
    weiteresEntgelt: stamm.weiteresEntgelt ?? undefined,
    nebenbeschaeftigung: stamm.nebenbeschaeftigung ?? undefined,
    umlagesaetze: umlage?.saetze,
    umlagepflichtigU1: umlage?.pflichtigU1,
    grundlohnHourly: g.zuschlagsStundenlohn ?? undefined,
    jahresArbeitslohn: monat != null
      ? voraussichtlicherJahreslohn({
          bisherSteuerBrutto: g.bisherSteuerBrutto,
          // Der laufende Monat ohne Einmalzahlung ist die Hochrechnungsbasis
          laufendesSteuerBrutto: stamm.lohnart === 'monat'
            ? (stamm.monatsgehalt ?? 0)
            : (stamm.stundenlohn ?? 0) * (g.regularHours + g.overtimeHours),
          monat,
          bisherigeEinmalzahlungen: g.bisherigeEinmalzahlungen,
          seitMonat: beschaeftigtSeitMonat(stamm.eintrittsdatum, jahr),
        })
      : undefined,
    churchTax: !!stamm.konfession && stamm.konfession !== 'keine',
    bundesland: stamm.bundesland ?? undefined,
  }
  return { eingabe, ergebnis: calculatePayroll(eingabe) }
}

/** Die Stunden und Tage einer Abrechnung — aus der Zeiterfassung (Lohnlauf) oder aus der Eingabe (§342). */
export type AbrechnungsStunden = Pick<MonatsGrundlage,
  'regularHours' | 'overtimeHours' | 'ausfallHours' | 'nightHours' | 'sundayHours' | 'holidayHours'
  | 'saturdayHours' | 'vacationDays' | 'sickDays'>

/**
 * Die berechneten Felder, wie sie am PayrollEntry gespeichert werden.
 *
 * §342 EINE Liste für beide Wege zu einer Abrechnung. Die einzelne Abrechnung von Hand führte ihre eigene — mit
 * weniger Feldern: Überschrieb sie einen Entwurf des Lohnlaufs, blieben dessen Beschäftigungsart, Pauschsteuer,
 * Umlagen und Einmalzahlung neben einem neuen Brutto stehen.
 */
export function abrechnungsFelder(g: AbrechnungsStunden, r: PayrollResult) {
  return {
    regularHours: g.regularHours,
    overtimeHours: g.overtimeHours,
    // §227 Der fortgezahlte Teil, getrennt ausgewiesen.
    ausfallHours: g.ausfallHours,
    nightHours: g.nightHours,
    sundayHours: g.sundayHours,
    holidayHours: g.holidayHours,
    saturdayHours: g.saturdayHours,
    vacationDays: Math.round(g.vacationDays),
    sickDays: Math.round(g.sickDays),
    brutto: r.brutto,
    surchargesTotal: r.surchargesTotal,
    bavUmwandlung: r.bavUmwandlung,
    kugBetrag: r.kug,
    kugSvAG: r.kugSvAG,
    umlageU1: r.umlageU1,
    umlageU2: r.umlageU2,
    insolvenzgeldUmlage: r.insolvenzgeldUmlage,
    grundlage: r.grundlage,
    svTage: r.svTage,
    beschaeftigungsart: r.beschaeftigungsart,
    pauschsteuerAG: r.pauschsteuerAG,
    sonstigeBezuege: r.sonstigeBezuege,
    lohnsteuerSonstige: r.lohnsteuerSonstige,
    kirchensteuerSonstige: r.kirchensteuerSonstige,
    soliSonstige: r.soliSonstige,
    svANSonstige: r.svANSonstige,
    svAGSonstige: r.svAGSonstige,
    steuerfreieZuschlaege: r.steuerfreieZuschlaege,
    svfreieZuschlaege: r.svfreieZuschlaege,
    steuerBrutto: r.steuerBrutto,
    svBrutto: r.svBrutto,
    // §334 Was in diesem Monat beitragspflichtig war — für die Jahresgrenze der nächsten Einmalzahlung.
    beitragspflichtigRv: r.beitragspflichtigRv,
    beitragspflichtigKv: r.beitragspflichtigKv,
    lohnsteuer: r.lohnsteuerMonthly,
    kirchensteuer: r.kirchensteuerMonthly,
    soli: r.soliMonthly,
    rvAN: r.rvAN, kvAN: r.kvAN, pvAN: r.pvAN, avAN: r.avAN,
    totalDeductions: r.totalDeductions,
    netto: r.netto,
    rvAG: r.rvAG, kvAG: r.kvAG, pvAG: r.pvAG, avAG: r.avAG,
    totalAgCost: r.totalAgCost,
  }
}
