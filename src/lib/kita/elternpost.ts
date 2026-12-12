import { prisma } from '../prisma'
import { sendEmail } from '../email'
import { sendPushToEmployee } from '../push'
import { gruppeAm } from './tagesliste'
import { fachkraefteImDienst } from './zugang'
import {
  eintragungAnEltern, eintragungAnLeitung, bestaetigungAnEltern,
  ruecknahmeAnEltern, ruecknahmeAnLeitung, ruecknahmeAnGruppe,
  neuerTerminAnEltern, neueAbstimmungAnEltern, teilnahmeAnEltern, wannInWorten,
  erklaerungAnEltern, erklaerungAnLeitung, heimwegEntfaelltAnGruppe, entscheidungAnEltern,
} from './elterntexte'
import { empfaengerliste, type Empfaenger, type Postergebnis } from './elternnachricht'
import { postAnEltern, sammelpostAnEltern } from './elternversand'
import { terminFuerEltern } from './terminedaten'
import { betrifft } from './abstimmungsdaten'

/**
 * §308 Wer etwas erfährt, wenn sich an den Abholberechtigten eines Kindes
 * etwas ändert.
 *
 * DREI EMPFÄNGER, DREI VERSCHIEDENE NACHRICHTEN
 *
 *   Die anderen Sorgeberechtigten   „Für Mia wurde eine Abholperson
 *                                    eingetragen." Bei getrennt lebenden
 *                                    Eltern ist das keine Nebensache, sondern
 *                                    der Punkt: Niemand soll erst an der Tür
 *                                    erfahren, wer das Kind abholen darf.
 *
 *   Die Leitung                     „Eine Eintragung wartet auf Bestätigung."
 *                                    Ohne Namen — sie öffnet die Akte.
 *
 *   Die Gruppe im Dienst            nur beim Zurücknehmen: „Eine
 *                                    Abholberechtigung gilt nicht mehr."
 *                                    Aufs Telefon, ohne Namen.
 *
 * WAS IN KEINER DIESER NACHRICHTEN STEHT
 * Der Name der Abholperson. Er liegt in der Datenbank verschlüsselt, weil er
 * einem Menschen gehört, der nicht einmal Vertragspartner der Einrichtung
 * ist; eine E-Mail trüge ihn im Klartext durch fremde Postfächer. Wer es ist,
 * steht hinter der Anmeldung. Die Texte selbst stehen in `elterntexte.ts` —
 * dort nimmt keine Funktion diesen Namen auch nur entgegen.
 *
 * WEN DAS PROGRAMM NICHT ERREICHT
 * Sorgeberechtigte ohne Eltern-Zugang. Von ihnen kennt das Programm keine
 * Adresse — es kann ihnen nichts schicken, und es tut auch nicht so. Für sie
 * bleibt, was ohnehin der eigentliche Schutz ist: Die Einrichtung bestätigt
 * jede Eintragung, bevor sie an der Tür etwas gilt.
 */

/** Die Konten der bestätigten Sorgeberechtigten eines Kindes — ohne `ausser`. */
export async function sorgeberechtigteKonten(
  kindId: string, ausser?: string,
): Promise<{ id: string; email: string }[]> {
  const kontakte = await prisma.kindKontakt.findMany({
    where: { kindId, sorgeberechtigt: true, status: 'bestaetigt', userId: { not: null } },
    select: { userId: true },
  })
  const ids = Array.from(new Set(kontakte.map(k => k.userId!))).filter(id => id !== ausser)
  if (ids.length === 0) return []
  return prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, email: true } })
}

/**
 * Die Konten der Leitung eines Standorts.
 *
 * Zuerst die Leitung des Hauses. Nur wenn es dort niemanden gibt, die
 * Träger-Ebene — und von ihr nur, wer diesen Standort überhaupt sehen darf:
 * Eine Bereichsleitung der Pflege bekommt keine Post über die Kita nebenan
 * (dieselbe Einschränkung wie in `requireKita`).
 */
export async function leitungKonten(
  customerId: string, locationId: string,
): Promise<{ email: string; role: string }[]> {
  const haus = await prisma.user.findMany({
    where: { customerId, role: 'admin', locationId }, select: { email: true, role: true },
  })
  if (haus.length > 0) return haus

  const ort = await prisma.location.findUnique({
    where: { id: locationId }, select: { bereichId: true },
  })
  const traeger = await prisma.user.findMany({
    where: { customerId, role: 'company' },
    select: { email: true, role: true, bereichIds: true },
  })
  return traeger
    .filter(u => u.bereichIds.length === 0
      || (!!ort?.bereichId && u.bereichIds.includes(ort.bereichId)))
    .map(u => ({ email: u.email, role: u.role }))
}

/** Wohin der Verweis in der Nachricht an die Leitung führt. */
function leitungsseite(rolle: string): string {
  return rolle === 'company' ? '/company/kita' : '/admin/kita'
}

interface Kindangabe {
  id: string
  vorname: string
  customerId: string
  locationId: string
}

/**
 * Eine Eintragung ist dazugekommen — den anderen Sorgeberechtigten und der
 * Leitung Bescheid geben. Scheitert eine Zustellung, scheitert nicht die
 * Eintragung: Sie steht in der Akte, und dort sieht die Leitung sie auch.
 */
export async function eintragungMelden(
  kind: Kindangabe, vonUserId: string, basis: string,
): Promise<{ eltern: number; leitung: number }> {
  const [eltern, leitung] = await Promise.all([
    sorgeberechtigteKonten(kind.id, vonUserId),
    leitungKonten(kind.customerId, kind.locationId),
  ])
  const anEltern = eintragungAnEltern(kind.vorname)
  const anLeitung = eintragungAnLeitung()
  await Promise.all([
    postAnEltern(eltern, 'abholpersonen', () => ({
      subject: anEltern.titel, text: anEltern.text, options: { ctaUrl: `${basis}/eltern`, ctaLabel: 'Ansehen' },
    })),
    ...leitung.map(k => sendEmail(
      k.email, anLeitung.titel, anLeitung.text,
      { ctaUrl: `${basis}${leitungsseite(k.role)}`, ctaLabel: 'Zur Kinderakte' },
    ).catch(() => undefined)),
  ])
  return { eltern: eltern.length, leitung: leitung.length }
}

/**
 * Die Einrichtung hat eine Eintragung der Eltern bestätigt — sie gilt jetzt.
 * Wer morgens die Großmutter einträgt, will wissen, ob sie nachmittags
 * abholen kann, ohne in der Kita anzurufen.
 */
export async function bestaetigungMelden(kind: Kindangabe, basis: string): Promise<number> {
  const eltern = await sorgeberechtigteKonten(kind.id)
  const n = bestaetigungAnEltern(kind.vorname)
  await postAnEltern(eltern, 'abholpersonen', () => ({
    subject: n.titel, text: n.text, options: { ctaUrl: `${basis}/eltern`, ctaLabel: 'Ansehen' },
  }))
  return eltern.length
}

export interface Ruecknahme {
  /** Wer hat zurückgenommen? */
  durch: 'eltern' | 'einrichtung'
  vonUserId: string
  /**
   * War die Eintragung bestätigt? Nur dann stand sie in einer Gruppenliste,
   * und nur dann muss die Gruppe es JETZT erfahren.
   */
  galtSchon: boolean
  /**
   * Ein SORGEBERECHTIGTER Kontakt. Dann geht keine Post an die anderen
   * Eltern: Wem die Einrichtung das Sorgerecht aus der Akte nimmt, ist eine
   * Sache zwischen ihr und der Familie, mit Unterlagen und einem Gespräch —
   * keine, die ein Programm von sich aus per E-Mail verkündet. Die GRUPPE
   * erfährt es trotzdem sofort; sie muss wissen, wem sie nicht mehr
   * übergibt.
   */
  sorgeberechtigt?: boolean
  basis: string
  tag: string
}

/**
 * Eine Abholberechtigung wurde zurückgenommen — oder eine Eintragung der
 * Eltern von der Einrichtung nicht bestätigt.
 *
 * Der Hinweis an die Gruppe ist der dringendste Weg des ganzen Moduls: „ab
 * sofort nicht mehr" darf nicht bis zum nächsten Öffnen der Liste warten.
 *
 * (Dass niemand mehr an die zurückgenommene Person übergeben KANN, hängt
 * nicht an dieser Nachricht: Die Buchung prüft die Berechtigung im
 * Augenblick des Abholens. Die Nachricht sorgt dafür, dass es die Fachkraft
 * weiß, bevor jemand vor ihr steht.)
 */
export async function ruecknahmeMelden(
  kind: Kindangabe, r: Ruecknahme,
): Promise<{ eltern: number; leitung: number; gruppe: number }> {
  const [eltern, leitung] = await Promise.all([
    r.sorgeberechtigt ? Promise.resolve([]) : sorgeberechtigteKonten(kind.id, r.vonUserId),
    // Die Leitung muss nicht erfahren, was sie selbst getan hat — und auch
    // nicht, dass Eltern etwas zurückgenommen haben, das nie gegolten hat.
    r.durch === 'eltern' && r.galtSchon
      ? leitungKonten(kind.customerId, kind.locationId) : Promise.resolve([]),
  ])

  let gruppe: string[] = []
  if (r.galtSchon) {
    const zugehoerig = await prisma.kindGruppe.findMany({
      where: { kindId: kind.id }, select: { unitId: true, von: true, bis: true },
    })
    const unitId = gruppeAm(zugehoerig, r.tag)
    if (unitId) gruppe = await fachkraefteImDienst(kind.locationId, unitId).catch(() => [])
  }

  const anEltern = ruecknahmeAnEltern(kind.vorname, r.durch, r.galtSchon)
  const anLeitung = ruecknahmeAnLeitung()
  const anGruppe = ruecknahmeAnGruppe()

  await Promise.all([
    ...gruppe.map(employeeId => sendPushToEmployee(employeeId, {
      title: anGruppe.titel, body: anGruppe.text, url: '/employee/gruppe',
    }).catch(() => undefined)),
    postAnEltern(eltern, 'abholpersonen', () => ({
      subject: anEltern.titel, text: anEltern.text, options: { ctaUrl: `${r.basis}/eltern`, ctaLabel: 'Ansehen' },
    })),
    ...leitung.map(k => sendEmail(
      k.email, anLeitung.titel, anLeitung.text,
      { ctaUrl: `${r.basis}${leitungsseite(k.role)}`, ctaLabel: 'Zur Kinderakte' },
    ).catch(() => undefined)),
  ])
  return { eltern: eltern.length, leitung: leitung.length, gruppe: gruppe.length }
}

// ─── §356 Die Erklärung zum Heimweg ─────────────────────────────────────────

/**
 * Eltern haben den Heimweg neu erklärt — den anderen Sorgeberechtigten und
 * der Leitung Bescheid geben. Ist damit ein „geht allein" SOFORT entfallen,
 * erfährt es auch die Gruppe im Dienst, aufs Telefon: Ihre Liste kann seit
 * einer Stunde offen sein, und darin stünde das Kind noch als eines, das
 * gleich allein geht.
 *
 * Scheitert eine Zustellung, scheitert nicht die Erklärung — sie steht in der
 * Datenbank, und die Zeile in `KindHeimweg` ist schon weg.
 */
export async function erklaerungMelden(
  kind: Kindangabe, e: { vonUserId: string; sofort: boolean; basis: string; tag: string },
): Promise<{ eltern: number; leitung: number; gruppe: number }> {
  const [eltern, leitung] = await Promise.all([
    sorgeberechtigteKonten(kind.id, e.vonUserId),
    leitungKonten(kind.customerId, kind.locationId),
  ])
  let gruppe: string[] = []
  if (e.sofort) {
    const zugehoerig = await prisma.kindGruppe.findMany({
      where: { kindId: kind.id }, select: { unitId: true, von: true, bis: true },
    })
    const unitId = gruppeAm(zugehoerig, e.tag)
    if (unitId) gruppe = await fachkraefteImDienst(kind.locationId, unitId).catch(() => [])
  }
  const anEltern = erklaerungAnEltern(kind.vorname, e.sofort)
  const anLeitung = erklaerungAnLeitung(e.sofort)
  const anGruppe = heimwegEntfaelltAnGruppe()
  await Promise.all([
    ...gruppe.map(employeeId => sendPushToEmployee(employeeId, {
      title: anGruppe.titel, body: anGruppe.text, url: '/employee/gruppe',
    }).catch(() => undefined)),
    postAnEltern(eltern, 'heimweg', () => ({
      subject: anEltern.titel, text: anEltern.text, options: { ctaUrl: `${e.basis}/eltern`, ctaLabel: 'Ansehen' },
    })),
    ...leitung.map(k => sendEmail(
      k.email, anLeitung.titel, anLeitung.text,
      { ctaUrl: `${e.basis}${leitungsseite(k.role)}`, ctaLabel: 'Zur Kinderakte' },
    ).catch(() => undefined)),
  ])
  return { eltern: eltern.length, leitung: leitung.length, gruppe: gruppe.length }
}

/**
 * Die Einrichtung hat entschieden — ALLE Sorgeberechtigten mit Zugang
 * erfahren es, nicht nur, wer eingereicht hat: Was für das Kind gilt, geht
 * beide an.
 */
export async function entscheidungMelden(
  kind: Kindangabe, aktion: 'uebernehmen' | 'ablehnen', sofort: boolean, basis: string,
): Promise<number> {
  const eltern = await sorgeberechtigteKonten(kind.id)
  const n = entscheidungAnEltern(kind.vorname, aktion, sofort)
  await postAnEltern(eltern, 'heimweg', () => ({
    subject: n.titel, text: n.text, options: { ctaUrl: `${basis}/eltern`, ctaLabel: 'Ansehen' },
  }))
  return eltern.length
}

// ─── §354 Termine, Abstimmungen, Teilnehmerlisten ───────────────────────────

/*
 * WANN DIESE DREI ÜBERHAUPT LAUFEN
 *
 * Nur, wenn die Leitung beim Speichern den Haken gesetzt hat — nie von
 * selbst. Eine E-Mail lässt sich nicht zurückholen, und wer im August die
 * dreißig Termine des Jahres einträgt, soll damit nicht jeder Familie dreißig
 * Nachrichten schicken. Deshalb entscheidet der Mensch, der gerade speichert,
 * und von Haus aus ist der Haken aus.
 *
 * WER SIE BEKOMMT
 *
 * Dieselben Konten, die die Sache nach dem Anmelden sehen: bestätigte
 * Sorgeberechtigte mit Zugang, deren Kind es betrifft. Wen es betrifft,
 * rechnet dieselbe Regel wie auf der Seite der Eltern — sonst schriebe das
 * Programm jemandem von etwas, das er dann nicht findet.
 *
 * §378 Aufs Telefon geht dasselbe wie bei allem anderen an Eltern: ein
 * Hinweis ohne Namen an die Geräte derselben Konten (`elternversand.ts`).
 * Davor stand hier, aufs Telefon gehe nichts — Mitteilungen gab es bis §375
 * nur für Beschäftigte.
 */

const NIEMAND: Postergebnis = { konten: 0, angenommen: 0 }
const NICHT_SICHTBAR: Postergebnis = { konten: 0, angenommen: 0, grund: 'nicht_sichtbar' }

/**
 * Wie die Einrichtung in der Nachricht heißt — derselbe Name wie in der
 * Einladung zum Zugang (`kontakte/[id]/zugang`), damit Eltern den Absender
 * wiedererkennen.
 */
async function einrichtungsname(customerId: string): Promise<string> {
  return (await prisma.orgSettings.findUnique({
    where: { customerId }, select: { organizationName: true },
  }))?.organizationName
    || (await prisma.customer.findUnique({ where: { id: customerId }, select: { name: true } }))?.name
    || 'Ihre Einrichtung'
}

/** Die Konten zu diesen Kindern — je Konto eine Zeile (siehe `empfaengerliste`). */
async function empfaengerFuer(
  customerId: string, kinder: { id: string; vorname: string }[],
): Promise<Empfaenger[]> {
  if (kinder.length === 0) return []
  const kontakte = await prisma.kindKontakt.findMany({
    where: {
      customerId, kindId: { in: kinder.map(k => k.id) },
      sorgeberechtigt: true, status: 'bestaetigt', userId: { not: null },
    },
    select: { kindId: true, userId: true },
  })
  const ids = Array.from(new Set(kontakte.map(k => k.userId!)))
  if (ids.length === 0) return []
  const konten = await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, email: true } })
  return empfaengerliste(kinder, kontakte, konten)
}

/** Ein neuer Termin: an die Eltern der Kinder, die er betrifft. */
export async function terminMelden(e: {
  customerId: string; terminId: string; heute: string; basis: string
}): Promise<Postergebnis> {
  const sicht = await terminFuerEltern(e.customerId, e.terminId, e.heute)
  if (!sicht) return NICHT_SICHTBAR
  const empfaenger = await empfaengerFuer(e.customerId, sicht.kinder)
  if (empfaenger.length === 0) return NIEMAND
  const n = neuerTerminAnEltern(await einrichtungsname(e.customerId), {
    titel: sicht.zeile.titel, wann: wannInWorten(sicht.zeile), ort: sicht.zeile.ort,
  })
  const angenommen = await sammelpostAnEltern(empfaenger, 'termin', () => ({
    subject: n.titel, text: n.text,
    options: { ctaUrl: `${e.basis}/eltern/termine`, ctaLabel: 'Termine ansehen' },
  }))
  return { konten: empfaenger.length, angenommen }
}

/** Eine neue Abstimmung: an die Eltern der Kinder, die sie betrifft. */
export async function abstimmungMelden(e: {
  customerId: string; abstimmungId: string; heute: string; basis: string
}): Promise<Postergebnis> {
  const a = await prisma.kitaAbstimmung.findFirst({
    where: { id: e.abstimmungId, customerId: e.customerId },
    select: { titel: true, locationId: true, unitIds: true, bisTag: true },
  })
  if (!a || a.bisTag < e.heute) return NIEMAND
  const kinder = await prisma.kind.findMany({
    where: {
      customerId: e.customerId, locationId: a.locationId,
      OR: [{ betreuungBis: null }, { betreuungBis: { gte: e.heute } }],
    },
    select: { id: true, vorname: true, nachname: true, locationId: true, betreuungVon: true, betreuungBis: true },
  })
  const zugehoerig = await prisma.kindGruppe.findMany({
    where: { kindId: { in: kinder.map(k => k.id) } }, select: { kindId: true, unitId: true, von: true, bis: true },
  })
  const empfaenger = await empfaengerFuer(e.customerId, kinder.filter(k => betrifft(a, k, zugehoerig, e.heute)))
  if (empfaenger.length === 0) return NIEMAND
  const n = neueAbstimmungAnEltern(await einrichtungsname(e.customerId), { titel: a.titel, bisTag: a.bisTag })
  const angenommen = await sammelpostAnEltern(empfaenger, 'abstimmung', () => ({
    subject: n.titel, text: n.text,
    options: { ctaUrl: `${e.basis}/eltern/abstimmungen`, ctaLabel: 'Zur Abstimmung' },
  }))
  return { konten: empfaenger.length, angenommen }
}

/**
 * Kinder sind NEU auf der Liste eines Termins: an ihre Eltern — und nur an
 * sie. Wer schon daraufstand, bekommt nichts, und wer heruntergenommen
 * wurde, auch nicht (dass ein Kind NICHT mehr zur AG geht, sagt die
 * Einrichtung besser selbst).
 */
export async function teilnahmeMelden(e: {
  customerId: string; terminId: string; kindIds: string[]; heute: string; basis: string
}): Promise<Postergebnis> {
  if (e.kindIds.length === 0) return NIEMAND
  const sicht = await terminFuerEltern(e.customerId, e.terminId, e.heute, e.kindIds)
  if (!sicht) return NICHT_SICHTBAR
  const empfaenger = await empfaengerFuer(e.customerId, sicht.kinder)
  if (empfaenger.length === 0) return NIEMAND
  const einrichtung = await einrichtungsname(e.customerId)
  const serie = sicht.zeile.wiederholung !== 'keine'
  const angenommen = await sammelpostAnEltern(empfaenger, 'teilnahme', x => {
    // Der früheste Tag unter den EIGENEN Kindern dieses Kontos.
    const tage = sicht.kinder.filter(k => x.kindIds.includes(k.id)).map(k => k.naechsterTag).sort()
    const n = teilnahmeAnEltern(einrichtung, x.vornamen, tage[0], serie)
    return {
      subject: n.titel, text: n.text,
      options: { ctaUrl: `${e.basis}/eltern/termine`, ctaLabel: 'Termine ansehen' },
    }
  })
  return { konten: empfaenger.length, angenommen }
}
