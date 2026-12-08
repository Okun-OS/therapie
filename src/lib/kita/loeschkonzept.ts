/**
 * §300 Das Löschkonzept der Kita-Edition: Zahlen bleiben, Namen gehen.
 *
 * WARUM EIN EIGENES UND NICHT DAS DER BESCHÄFTIGTEN
 * `dsgvo-katalog.ts` rechnet ab dem Austritt einer Person und kennt
 * Lohnkonten, Beitragsunterlagen und Arbeitszeitnachweise. Kinder haben
 * nichts davon. Sie haben eine andere Rechtsgrundlage (Betreuungsvertrag;
 * Dokumentationspflicht nach §47 Abs. 2 SGB VIII), andere Fristen und andere
 * Auskunftsberechtigte — das Kind selbst, vertreten durch die
 * Sorgeberechtigten. Beides in einen Katalog zu zwängen hieße, dass die
 * Auskunft eines Mitarbeiters nach Kinderdaten sucht und umgekehrt.
 *
 * DER GRUNDSATZ
 * Der Wunsch war, die Anwesenheiten dauerhaft zu behalten. Das geht mit
 * Namen nicht — Art. 5 Abs. 1 lit. e DSGVO, wörtlich: Daten müssen „in einer
 * Form gespeichert werden, die die IDENTIFIZIERUNG der betroffenen Personen
 * nur so lange ermöglicht, wie es für die Zwecke … erforderlich ist".
 * Begrenzt ist also nicht, wie lange es Daten gibt, sondern wie lange sie
 * jemandem zuzuordnen sind. Daraus:
 *
 *     WER wann da war       → die Frist aus §47 Abs. 2 SGB VIII, dann weg
 *     WIE VIELE da waren    → dauerhaft (`KitaTagesbelegung`)
 *
 * WIE DIE FRIST GEZÄHLT WIRD
 * Je AUFZEICHNUNG, nicht je Kind: Ein Aufenthalt aus dem Jahr J bleibt bis
 * zum Ablauf des Jahres J + Frist. Ein Kind, das sechs Jahre in der
 * Einrichtung ist, verliert also die Namenszuordnung seines ersten Jahres,
 * während es noch betreut wird — das ist gewollt, und es ist genau das, was
 * die Speicherbegrenzung meint. §47 verlangt „mindestens" fünf Jahre; das
 * Kalenderjahresende ist die vorsichtige Lesart dieser Mindestfrist.
 *
 * Die Frist ist je Träger einstellbar, aber nie unter fünf Jahre: Wo kein
 * Gesetz sie setzt, legt sie „die KiTa-Leitung gemeinsam mit dem Träger"
 * fest (Berliner Datenschutzwegweiser für Kitas, abgerufen 07.12.2026).
 */

import type { Prisma } from '@prisma/client'
import { prisma } from '../prisma'
import { getOrgSettings } from '../okun-platform-entities'
import { kitaEntschluesseln } from './kinderschluessel'

/** Die Untergrenze aus §47 Abs. 2 SGB VIII — „mindestens fünfjährige Aufbewahrung". */
export const MINDEST_AUFBEWAHRUNG_JAHRE = 5

/** Wie lange Kontakte nach dem Betreuungsende noch stehen bleiben, in Tagen. */
export const KONTAKT_NACHLAUF_TAGE = 30

export type KinderBehandlung = 'loeschen' | 'anonymisieren'

export interface KinderDatenart {
  id: string
  bezeichnung: string
  /** Was Eltern darunter verstehen — kein Tabellenname. */
  beschreibung: string
  modelle: string[]
  behandlung: KinderBehandlung
  /** Wann es geschieht, im Klartext. */
  wann: string
  grundlage?: string
  begruendung: string
}

export const KINDER_DATENARTEN: KinderDatenart[] = [
  {
    id: 'anwesenheit',
    bezeichnung: 'Anwesenheiten',
    beschreibung: 'Wann Ihr Kind gekommen und gegangen ist, und wer es abgeholt hat.',
    modelle: ['KindAufenthalt'],
    behandlung: 'anonymisieren',
    wann: 'Nach Ablauf der Aufbewahrungsfrist — mindestens fünf Jahre nach '
      + 'Ende des Jahres, aus dem der Eintrag stammt.',
    grundlage: '§47 Abs. 2 SGB VIII (Dokumentation zur Belegung, mindestens fünf Jahre)',
    begruendung:
      'Die Einrichtung muss Unterlagen zur Belegung mindestens fünf Jahre '
      + 'aufbewahren. Danach bleibt nur die Zahl der anwesenden Kinder je '
      + 'Gruppe und Tag — ohne dass sie Ihrem Kind zuzuordnen wäre.',
  },
  {
    id: 'abmeldungen',
    bezeichnung: 'Abmeldungen',
    beschreibung: 'Tage, an denen Ihr Kind abgemeldet war — und der Grund, falls Sie einen genannt haben.',
    modelle: ['KindAbwesenheit'],
    behandlung: 'loeschen',
    wann: 'Der Grund mit dem Ende der Betreuung; die Abmeldung selbst mit '
      + 'den Anwesenheiten desselben Jahres.',
    begruendung:
      'Ein Grund ist freiwillig und oft ein Gesundheitsdatum — für ihn gibt '
      + 'es nach der Betreuung keinen Zweck mehr. Die Abmeldung selbst gehört '
      + 'zum Bild der Belegung und folgt deren Frist.',
  },
  {
    id: 'kontakte',
    bezeichnung: 'Kontakte und Vollmachten',
    beschreibung: 'Sorgeberechtigte, Abholberechtigte und Notfallkontakte mit Namen und Telefonnummern.',
    modelle: ['KindKontakt'],
    behandlung: 'loeschen',
    wann: `${KONTAKT_NACHLAUF_TAGE} Tage nach dem Ende der Betreuung.`,
    begruendung:
      'Nach der Betreuung holt niemand mehr ab und niemand muss mehr '
      + 'angerufen werden. Die Tage Nachlauf fangen ein versehentlich '
      + 'eingetragenes Enddatum auf, bevor Namen und Nummern verloren sind.',
  },
  {
    id: 'stammdaten',
    bezeichnung: 'Stammdaten des Kindes',
    beschreibung: 'Name, Gruppe, vereinbarte Betreuungszeiten und Hinweise für die Gruppe.',
    modelle: ['Kind', 'KindGruppe', 'KindBetreuungszeit'],
    behandlung: 'loeschen',
    wann: 'Die Hinweise mit dem Ende der Betreuung; der Rest, sobald keine '
      + 'namentlichen Anwesenheiten mehr aufzubewahren sind.',
    begruendung:
      'Solange Anwesenheiten mit Namen aufbewahrt werden müssen, muss es den '
      + 'Namen dazu geben. Mit der letzten namentlichen Anwesenheit entfällt '
      + 'auch der Zweck der Stammdaten.',
  },
  {
    id: 'zugriffe',
    bezeichnung: 'Zugriffsprotokoll',
    beschreibung: 'Wer aus der Einrichtung wann die Daten Ihres Kindes geöffnet hat.',
    modelle: ['KitaZugriff'],
    behandlung: 'loeschen',
    wann: 'Nach der eingestellten Protokollfrist (Voreinstellung 90 Tage).',
    begruendung:
      'Das Protokoll dient dazu, einen Missbrauch nachweisen zu können. Es '
      + 'zeichnet zugleich das Verhalten von Beschäftigten auf — deshalb '
      + 'bleibt es nur kurz.',
  },
]

/** Alle Modelle des Kinder-Katalogs — für die Vollständigkeitsprüfung. */
export function kinderModelle(): string[] {
  return Array.from(new Set(KINDER_DATENARTEN.flatMap(d => d.modelle))).sort()
}

/** Die eingestellte Frist, nie unter der gesetzlichen Untergrenze. */
export function aufbewahrungJahre(eingestellt: number | null | undefined): number {
  const n = Number.isFinite(eingestellt) ? Math.floor(eingestellt as number) : 0
  return Math.max(MINDEST_AUFBEWAHRUNG_JAHRE, n)
}

/**
 * Der Stichtag: Aufzeichnungen bis einschließlich dieses Tages dürfen die
 * Namenszuordnung verlieren.
 *
 * Eine Aufzeichnung aus dem Jahr J bleibt bis zum Ablauf von J + Frist. Am
 * 07.12.2026 mit fünf Jahren heißt das: alles bis 31.12.2020 — denn 2020er
 * Einträge waren bis Ende 2025 aufzubewahren, und 2021er sind es noch bis
 * Ende 2026.
 */
export function stichtag(heute: string, jahre: number): string {
  const jahr = Number(heute.slice(0, 4))
  return `${jahr - aufbewahrungJahre(jahre) - 1}-12-31`
}

/** Der Tag `tage` vor `heute`, als „YYYY-MM-DD". */
export function tagVor(heute: string, tage: number): string {
  const [j, m, t] = heute.split('-').map(Number)
  return new Date(Date.UTC(j, m - 1, t) - tage * 86400000).toISOString().slice(0, 10)
}

function minutenZwischen(von: string, bis: string | null): number {
  if (!bis) return 0
  const [a, b] = von.split(':').map(Number)
  const [c, d] = bis.split(':').map(Number)
  return Math.max(0, c * 60 + d - (a * 60 + b))
}

export interface Aufraeumbericht {
  customerId: string
  stichtag: string
  /** Aufenthalte, deren Namenszuordnung entfernt wurde. */
  aufenthalteAnonymisiert: number
  /** Tage × Gruppen, für die eine Belegungszahl geschrieben wurde. */
  belegungstage: number
  abmeldungenGeloescht: number
  gruendeGeloescht: number
  kontakteGeloescht: number
  hinweiseGeloescht: number
  kinderGeloescht: number
  zugriffeGeloescht: number
  bestaetigungenEntkoppelt: number
}

type DB = Prisma.TransactionClient

/**
 * Den Bestand eines Trägers aufräumen. Läuft alles in EINER Transaktion:
 * Entweder steht hinterher die Belegungszahl UND die Namen sind weg, oder
 * beides ist, wie es war. Ein Abbruch dazwischen wäre der schlechteste
 * Zustand — Namen gelöscht und keine Zahl geschrieben.
 */
export async function kitaAufraeumen(
  customerId: string, heute: string,
): Promise<Aufraeumbericht> {
  const einstellung = await prisma.orgSettings.findUnique({
    where: { customerId },
    select: { kitaAufbewahrungJahre: true, kitaProtokollTage: true },
  })
  const grenze = stichtag(heute, einstellung?.kitaAufbewahrungJahre ?? 0)
  const protokollTage = Math.max(1, einstellung?.kitaProtokollTage ?? 90)
  const protokollGrenze = new Date(
    Date.parse(`${heute}T00:00:00Z`) - protokollTage * 86400000)
  const nachlaufGrenze = tagVor(heute, KONTAKT_NACHLAUF_TAGE)

  return prisma.$transaction(async (db: DB) => {
    /*
     * Zwei Läufe zur selben Zeit dürfen sich nicht überholen. Beide fänden
     * dieselben alten Aufenthalte, beide schrieben die Belegungszahl — und
     * weil das Schreiben ADDIERT, stünde sie hinterher doppelt da. Die Namen
     * wären dann schon weg; der Fehler ließe sich nie mehr nachrechnen.
     *
     * Die Sperre gilt je Träger und endet mit der Transaktion. Der zweite
     * Lauf wartet, findet danach nichts Altes mehr vor und schreibt nichts.
     */
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-aufraeumen:' + customerId}))`

    const bericht: Aufraeumbericht = {
      customerId, stichtag: grenze,
      aufenthalteAnonymisiert: 0, belegungstage: 0, abmeldungenGeloescht: 0,
      gruendeGeloescht: 0, kontakteGeloescht: 0, hinweiseGeloescht: 0,
      kinderGeloescht: 0, zugriffeGeloescht: 0, bestaetigungenEntkoppelt: 0,
    }

    // 1 ── Aufenthalte: erst die Zahl schreiben, dann die Zeilen entfernen.
    const alt = await db.kindAufenthalt.findMany({
      where: { customerId, datum: { lte: grenze } },
      select: { kindId: true, locationId: true, unitId: true, datum: true,
        kommen: true, gehen: true },
    })
    const jeTag = new Map<string, {
      locationId: string; unitId: string; datum: string
      kinder: Set<string>; minuten: number
    }>()
    for (const a of alt) {
      const k = `${a.unitId}|${a.datum}`
      const e = jeTag.get(k) ?? {
        locationId: a.locationId, unitId: a.unitId, datum: a.datum,
        kinder: new Set<string>(), minuten: 0,
      }
      e.kinder.add(a.kindId)
      e.minuten += minutenZwischen(a.kommen, a.gehen)
      jeTag.set(k, e)
    }
    for (const e of Array.from(jeTag.values())) {
      /*
       * `upsert`, und beim Aktualisieren wird ADDIERT: Läuft das Aufräumen
       * ein zweites Mal über denselben Tag (weil ein Aufenthalt erst nach
       * dem ersten Lauf dazukam), darf die frühere Zahl nicht überschrieben
       * werden. Die Minuten stimmen dann genau. Die Kinderzahl kann um eins
       * zu hoch sein, wenn dasselbe Kind an dem Tag schon gezählt war — das
       * lässt sich ohne Namen nicht mehr unterscheiden, und dass es sich
       * nicht mehr unterscheiden lässt, ist der Sinn der Sache. Über die
       * Schnittstelle entsteht der Fall nicht: Sie trägt Aufenthalte nur
       * für heute ein.
       */
      await db.kitaTagesbelegung.upsert({
        where: { unitId_datum: { unitId: e.unitId, datum: e.datum } },
        create: {
          customerId, locationId: e.locationId, unitId: e.unitId, datum: e.datum,
          kinder: e.kinder.size, minuten: e.minuten,
        },
        update: {
          kinder: { increment: e.kinder.size }, minuten: { increment: e.minuten },
        },
      })
      bericht.belegungstage++
    }
    bericht.aufenthalteAnonymisiert = (await db.kindAufenthalt.deleteMany({
      where: { customerId, datum: { lte: grenze } },
    })).count

    // 2 ── Abmeldungen desselben Zeitraums.
    bericht.abmeldungenGeloescht = (await db.kindAbwesenheit.deleteMany({
      where: { customerId, bis: { lte: grenze } },
    })).count

    // 3 ── Bestätigungen: Die Zahl bleibt, die Person dahinter geht.
    bericht.bestaetigungenEntkoppelt = (await db.kitaGruppenbestaetigung.updateMany({
      where: { customerId, datum: { lte: grenze }, bestaetigtVon: { not: '' } },
      data: { bestaetigtVon: '' },
    })).count

    // 4 ── Kinder, deren Betreuung geendet hat.
    const beendet = await db.kind.findMany({
      where: { customerId, betreuungBis: { not: null, lt: heute } },
      select: { id: true, betreuungBis: true },
    })
    const beendetIds = beendet.map(k => k.id)
    if (beendetIds.length > 0) {
      bericht.gruendeGeloescht = (await db.kindAbwesenheit.updateMany({
        where: { kindId: { in: beendetIds }, grundVerschluesselt: { not: null } },
        data: { grundVerschluesselt: null },
      })).count
      bericht.hinweiseGeloescht = (await db.kind.updateMany({
        where: { id: { in: beendetIds }, hinweisVerschluesselt: { not: null } },
        data: { hinweisVerschluesselt: null },
      })).count

      const mitNachlauf = beendet
        .filter(k => (k.betreuungBis ?? '') < nachlaufGrenze).map(k => k.id)
      if (mitNachlauf.length > 0) {
        /*
         * Der Verweis „abgeholt von" geht mit dem Kontakt. Bliebe er stehen,
         * zeigte er auf nichts mehr — in der Auskunft stünde eine Kennung,
         * hinter der niemand ist.
         */
        await db.kindAufenthalt.updateMany({
          where: { kindId: { in: mitNachlauf }, abgeholtVonKontaktId: { not: null } },
          data: { abgeholtVonKontaktId: null },
        })
        bericht.kontakteGeloescht = (await db.kindKontakt.deleteMany({
          where: { kindId: { in: mitNachlauf } },
        })).count
      }

      // 5 ── Stammdaten: erst wenn nichts Namentliches mehr aufzubewahren ist.
      for (const kind of beendet) {
        if ((kind.betreuungBis ?? '') >= nachlaufGrenze) continue
        const rest = await db.kindAufenthalt.count({ where: { kindId: kind.id } })
          + await db.kindAbwesenheit.count({ where: { kindId: kind.id } })
        if (rest > 0) continue
        await db.kindGruppe.deleteMany({ where: { kindId: kind.id } })
        await db.kindBetreuungszeit.deleteMany({ where: { kindId: kind.id } })
        await db.kindKontakt.deleteMany({ where: { kindId: kind.id } })
        await db.kitaZugriff.deleteMany({ where: { kindId: kind.id } })
        await db.kind.delete({ where: { id: kind.id } })
        bericht.kinderGeloescht++
      }
    }

    // 6 ── Das Zugriffsprotokoll nach seiner eigenen, kurzen Frist.
    bericht.zugriffeGeloescht = (await db.kitaZugriff.deleteMany({
      where: { customerId, am: { lt: protokollGrenze } },
    })).count

    return bericht
  }, { timeout: 60_000 })
}

/** Läufe, die in diesem Prozess gerade unterwegs sind — je Träger einer. */
const unterwegs = new Set<string>()

/**
 * Einmal am Tag aufräumen, angestoßen vom ersten Aufruf der Leitung.
 *
 * WARUM NICHT ZEITGESTEUERT
 * Das Programm hat keinen Zeitgeber, und einen nur hierfür einzuführen hieße,
 * eine zweite Stelle zu schaffen, die ausfallen kann, ohne dass es jemand
 * merkt. Der Lauf hängt stattdessen am Alltag: Öffnet die Leitung ihre
 * Übersicht, wird aufgeräumt, falls es heute noch nicht geschehen ist. Eine
 * Einrichtung, in der niemand mehr die Übersicht öffnet, verarbeitet auch
 * nichts mehr.
 *
 * Der Tag wird erst NACH einem gelungenen Lauf vermerkt. Ein gescheiterter
 * Lauf wird beim nächsten Aufruf wiederholt — und `kitaAufgeraeumtAm` zeigt
 * der Leitung, seit wann nichts mehr durchgelaufen ist.
 */
export async function taeglichAufraeumen(
  customerId: string, heute: string,
): Promise<Aufraeumbericht | null> {
  if (unterwegs.has(customerId)) return null
  const stand = await prisma.orgSettings.findUnique({
    where: { customerId }, select: { kitaAufgeraeumtAm: true },
  })
  if (stand?.kitaAufgeraeumtAm && stand.kitaAufgeraeumtAm >= heute) return null

  unterwegs.add(customerId)
  try {
    const bericht = await kitaAufraeumen(customerId, heute)
    // `getOrgSettings` legt die Zeile mit den Voreinstellungen an, falls der
    // Träger noch keine hat — ein bloßes `update` liefe sonst ins Leere, und
    // der Lauf gälte morgen wieder als nie geschehen.
    await getOrgSettings(customerId)
    await prisma.orgSettings.update({
      where: { customerId }, data: { kitaAufgeraeumtAm: heute },
    })
    return bericht
  } finally {
    unterwegs.delete(customerId)
  }
}

export type Entfernergebnis =
  | { ok: true }
  | { ok: false; grund: 'unbekannt' | 'hat_aufenthalte' }

/**
 * Ein Kind restlos entfernen — der Weg für einen Irrtum, nicht für das Ende
 * der Betreuung.
 *
 * Nur möglich, solange es KEINEN Aufenthalt gibt. Sobald ein Kind einen Tag
 * da war, gehört dieser Tag zu den Unterlagen über die Belegung (§47 Abs. 2
 * SGB VIII), und die verschwinden nicht auf Knopfdruck. Dann ist der Weg das
 * Betreuungsende, und die Fristen laufen von selbst.
 */
export async function kindRestlosEntfernen(
  kindId: string, customerId: string,
): Promise<Entfernergebnis> {
  return prisma.$transaction(async (db: DB) => {
    const kind = await db.kind.findFirst({
      where: { id: kindId, customerId }, select: { id: true },
    })
    if (!kind) return { ok: false, grund: 'unbekannt' } as const
    const aufenthalte = await db.kindAufenthalt.count({ where: { kindId } })
    if (aufenthalte > 0) return { ok: false, grund: 'hat_aufenthalte' } as const

    await db.kindAbwesenheit.deleteMany({ where: { kindId } })
    await db.kindKontakt.deleteMany({ where: { kindId } })
    await db.kindGruppe.deleteMany({ where: { kindId } })
    await db.kindBetreuungszeit.deleteMany({ where: { kindId } })
    await db.kitaZugriff.deleteMany({ where: { kindId } })
    await db.kind.delete({ where: { id: kindId } })
    return { ok: true } as const
  })
}

/**
 * Was über ein Kind gespeichert ist — vollständig und lesbar (Art. 15 DSGVO).
 *
 * Auskunftsberechtigt ist das Kind, vertreten durch die Sorgeberechtigten.
 * Die Schlüssel dieses Objekts sind die Modelle des Katalogs; dass keines
 * fehlt, hält `kita-loeschkonzept.test.ts` fest.
 *
 * WAS JEDE ZEILE ENTHÄLT — UND WAS NICHT
 * Jeder Leser nennt seine Felder ausdrücklich. Die erste Fassung gab die
 * Zeilen aus der Datenbank fast unverändert heraus, und damit die
 * Konto-Kennungen der Fachkräfte (`kommenVon`, `gehenVon`, `gemeldetVon` …).
 * Das war falsch in beide Richtungen: Für Eltern ist eine solche Kennung
 * unlesbar, und sie ist trotzdem ein Datum über einen Dritten. In der
 * Auskunft steht deshalb, WIE etwas erfasst wurde (durch die Einrichtung,
 * durch Eltern, per Chip) — nicht, von wem. Wer es war, klärt im
 * Verdachtsfall der Träger über das Zugriffsprotokoll.
 *
 * Aus demselben Grund stehen Gruppen und Abholende mit NAMEN da und nicht
 * mit Kennung: Eine Auskunft aus Datenbankspalten erfüllt den Buchstaben und
 * verfehlt den Zweck.
 */
async function gruppenNamen(unitIds: string[]): Promise<Map<string, string>> {
  const ids = Array.from(new Set(unitIds))
  if (ids.length === 0) return new Map()
  const einheiten = await prisma.planningUnit.findMany({
    where: { id: { in: ids } }, select: { id: true, name: true },
  })
  return new Map(einheiten.map(e => [e.id, e.name]))
}

export const AUSKUNFT_LESER: Record<string, (kindId: string) => Promise<unknown[]>> = {
  Kind: async id => {
    const k = await prisma.kind.findUnique({ where: { id } })
    if (!k) return []
    return [{
      vorname: k.vorname, nachname: k.nachname, geburtsdatum: k.geburtsdatum,
      betreuungVon: k.betreuungVon, betreuungBis: k.betreuungBis,
      hinweis: kitaEntschluesseln(k.hinweisVerschluesselt),
      angelegtAm: k.createdAt,
    }]
  },
  KindGruppe: async id => {
    const zeilen = await prisma.kindGruppe.findMany({
      where: { kindId: id }, orderBy: { von: 'asc' },
    })
    const namen = await gruppenNamen(zeilen.map(z => z.unitId))
    return zeilen.map(z => ({
      gruppe: namen.get(z.unitId) ?? 'Gruppe entfernt', von: z.von, bis: z.bis,
    }))
  },
  KindBetreuungszeit: async id => {
    const zeilen = await prisma.kindBetreuungszeit.findMany({
      where: { kindId: id }, orderBy: { wochentag: 'asc' },
    })
    return zeilen.map(z => ({ wochentag: z.wochentag, von: z.von, bis: z.bis }))
  },
  KindKontakt: async id => {
    const zeilen = await prisma.kindKontakt.findMany({
      where: { kindId: id }, orderBy: { createdAt: 'asc' },
    })
    return zeilen.map(z => ({
      name: kitaEntschluesseln(z.nameVerschluesselt),
      verhaeltnis: kitaEntschluesseln(z.verhaeltnisVerschluesselt),
      telefon: kitaEntschluesseln(z.telefonVerschluesselt),
      sorgeberechtigt: z.sorgeberechtigt,
      abholberechtigt: z.abholberechtigt,
      notfallkontakt: z.notfallkontakt,
      abholenVon: z.abholenVon, abholenBis: z.abholenBis,
      status: z.status,
      eingetragenAm: z.createdAt, bestaetigtAm: z.bestaetigtAm, widerrufenAm: z.widerrufenAm,
    }))
  },
  KindAufenthalt: async id => {
    const zeilen = await prisma.kindAufenthalt.findMany({
      where: { kindId: id }, orderBy: [{ datum: 'asc' }, { kommen: 'asc' }],
    })
    const namen = await gruppenNamen(zeilen.map(z => z.unitId))
    const abholer = zeilen.map(z => z.abgeholtVonKontaktId).filter(Boolean) as string[]
    const kontakte = abholer.length ? await prisma.kindKontakt.findMany({
      where: { id: { in: abholer } }, select: { id: true, nameVerschluesselt: true },
    }) : []
    return zeilen.map(z => ({
      datum: z.datum,
      gruppe: namen.get(z.unitId) ?? 'Gruppe entfernt',
      kommen: z.kommen, erfasstDurch: z.kommenQuelle,
      gehen: z.gehen, gehenErfasstDurch: z.gehenQuelle,
      abgeholtVon: z.abgeholtVonKontaktId
        ? kitaEntschluesseln(
          kontakte.find(c => c.id === z.abgeholtVonKontaktId)?.nameVerschluesselt) : null,
    }))
  },
  KindAbwesenheit: async id => {
    const zeilen = await prisma.kindAbwesenheit.findMany({
      where: { kindId: id }, orderBy: { von: 'asc' },
    })
    return zeilen.map(z => ({
      von: z.von, bis: z.bis,
      grund: kitaEntschluesseln(z.grundVerschluesselt),
      gemeldetAm: z.gemeldetAm,
    }))
  },
  /*
   * Das Protokoll gehört in die Auskunft: Wer wann die Daten des Kindes
   * geöffnet hat, ist eine Verarbeitung wie jede andere. Genannt wird die
   * Art und der Zeitpunkt — nicht, WELCHE Fachkraft es war.
   */
  KitaZugriff: id => prisma.kitaZugriff.findMany({
    where: { kindId: id }, select: { art: true, am: true }, orderBy: { am: 'asc' },
  }),
}

export async function kinderAuskunft(kindId: string): Promise<Record<string, unknown[]>> {
  const raus: Record<string, unknown[]> = {}
  for (const modell of kinderModelle()) {
    raus[modell] = await AUSKUNFT_LESER[modell](kindId)
  }
  return raus
}

/** Wie viele Kinder ein Träger gespeichert hat — eine Zahl, kein Name. */
export async function kitaBestand(customerId: string): Promise<{ kinder: number }> {
  return { kinder: await prisma.kind.count({ where: { customerId } }) }
}

/**
 * ALLE Kinderdaten eines Trägers entfernen — das Ende der Verarbeitung.
 *
 * WANN DAS GESCHIEHT
 *   • wenn ein Kunde endgültig gelöscht wird, und
 *   • wenn OKUN es auf Weisung des Trägers auslöst, nachdem die Edition
 *     abgeschaltet wurde.
 *
 * WARUM ES DAS BRAUCHT
 * Die Kinder-Tabellen hängen an der Kennung des Kunden, nicht an einer
 * Verknüpfung der Datenbank. Wird der Kunde gelöscht, bleiben sie liegen —
 * Namen von Kindern, die niemand mehr öffnen und niemand mehr aufräumen
 * kann. Dasselbe gilt für eine abgeschaltete Edition: Der tägliche Lauf
 * ruht, die Daten bleiben. Beides wäre genau der Zustand, den das
 * Löschkonzept verhindern soll.
 *
 * WARUM HIER AUCH DIE AUFBEWAHRUNGSPFLICHTIGEN UNTERLAGEN GEHEN
 * Die Pflicht aus §47 Abs. 2 SGB VIII trifft den TRÄGER, nicht uns. Wir
 * verarbeiten in seinem Auftrag, und nach dessen Ende sind die Daten zu
 * löschen oder zurückzugeben (Art. 28 Abs. 3 lit. g DSGVO). Was der Träger
 * aufbewahren muss, nimmt er vorher mit — deshalb löst diesen Weg nie eine
 * Automatik aus, sondern immer ein Mensch, ausdrücklich.
 *
 * Auch die Belegungszahlen gehen: Sie sind nicht personenbezogen, aber sie
 * sind die Daten des Trägers.
 */
export async function kitaDatenEntfernen(customerId: string): Promise<Record<string, number>> {
  return prisma.$transaction(async (db: DB) => {
    // Dieselbe Sperre wie das Aufräumen: Ein Lauf, der gerade Zahlen
    // schreibt, darf nicht in eine Tabelle schreiben, die daneben geleert wird.
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'kita-aufraeumen:' + customerId}))`
    const ids = (await db.kind.findMany({
      where: { customerId }, select: { id: true },
    })).map(k => k.id)

    const entfernt: Record<string, number> = {}
    entfernt.KindAufenthalt = (await db.kindAufenthalt.deleteMany({ where: { customerId } })).count
    entfernt.KindAbwesenheit = (await db.kindAbwesenheit.deleteMany({ where: { customerId } })).count
    entfernt.KindKontakt = (await db.kindKontakt.deleteMany({ where: { customerId } })).count
    entfernt.KindGruppe = (await db.kindGruppe.deleteMany({ where: { kindId: { in: ids } } })).count
    entfernt.KindBetreuungszeit = (await db.kindBetreuungszeit.deleteMany({
      where: { kindId: { in: ids } },
    })).count
    entfernt.KitaZugriff = (await db.kitaZugriff.deleteMany({ where: { customerId } })).count
    entfernt.KitaGruppenbestaetigung = (await db.kitaGruppenbestaetigung.deleteMany({
      where: { customerId },
    })).count
    entfernt.KitaTagesbelegung = (await db.kitaTagesbelegung.deleteMany({
      where: { customerId },
    })).count
    entfernt.Kind = (await db.kind.deleteMany({ where: { customerId } })).count
    return entfernt
  }, { timeout: 60_000 })
}

/**
 * Welche Modelle das Aufräumen behandelt — für die Vollständigkeitsprüfung.
 * Von Hand gepflegt, neben `kitaAufraeumen`: Ein Modell im Katalog, das hier
 * fehlt, würde nie gelöscht, und die Prüfung macht genau das sichtbar.
 */
export const AUFGERAEUMTE_MODELLE = [
  'Kind', 'KindGruppe', 'KindBetreuungszeit', 'KindKontakt',
  'KindAufenthalt', 'KindAbwesenheit', 'KitaZugriff',
] as const
