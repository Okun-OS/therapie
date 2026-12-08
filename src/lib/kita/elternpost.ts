import { prisma } from '../prisma'
import { sendEmail } from '../email'
import { sendPushToEmployee } from '../push'
import { gruppeAm } from './tagesliste'
import { fachkraefteImDienst } from './zugang'
import {
  eintragungAnEltern, eintragungAnLeitung, bestaetigungAnEltern,
  ruecknahmeAnEltern, ruecknahmeAnLeitung, ruecknahmeAnGruppe,
} from './elterntexte'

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
    ...eltern.map(k => sendEmail(
      k.email, anEltern.titel, anEltern.text,
      { ctaUrl: `${basis}/eltern`, ctaLabel: 'Ansehen' },
    ).catch(() => undefined)),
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
  await Promise.all(eltern.map(k => sendEmail(
    k.email, n.titel, n.text, { ctaUrl: `${basis}/eltern`, ctaLabel: 'Ansehen' },
  ).catch(() => undefined)))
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
    ...eltern.map(k => sendEmail(
      k.email, anEltern.titel, anEltern.text,
      { ctaUrl: `${r.basis}/eltern`, ctaLabel: 'Ansehen' },
    ).catch(() => undefined)),
    ...leitung.map(k => sendEmail(
      k.email, anLeitung.titel, anLeitung.text,
      { ctaUrl: `${r.basis}${leitungsseite(k.role)}`, ctaLabel: 'Zur Kinderakte' },
    ).catch(() => undefined)),
  ])
  return { eltern: eltern.length, leitung: leitung.length, gruppe: gruppe.length }
}
