import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { kinderDerGruppe } from './kinderdaten'
import { aktenfelderSperren } from './aktenfelderdaten'
import { kitaEntschluesseln, kitaVerschluesseln } from './kinderschluessel'
import { gruppeAm } from './tagesliste'
import { nachnameImText } from './gruppenbuch'
import { nachnamenImHaus } from './terminedaten'
import { UNTERSCHRIFT_NAME_KENNWORT } from './erklaerung'
import { themaFassung } from './einwilligungsfassung'
import {
  EINWILLIGUNG_JA_JE_TAG, EINWILLIGUNG_THEMEN_JE_HAUS, UNTERSCHRIFT_OHNE,
  antwortenImVerlauf, einwilligungWortlaut, einwilligungsstand, neuesteJeKonto, themaPruefen, widerrufe,
  type Antwort, type Stand,
} from './einwilligung'

/**
 * §366 Einwilligungen — lesen und schreiben.
 *
 * ZWEI TABELLEN
 * `KitaEinwilligungsthema`: wozu die Einrichtung fragt, je Haus — eine
 * Einstellung, kein Datum eines Kindes. `KindEinwilligung`: was
 * Sorgeberechtigte für EIN Kind geantwortet haben — der Nachweis. Zeilen
 * werden nie geändert; was gilt, wird bei jedem Lesen aus ihnen gerechnet
 * (`einwilligungsstand`). Es gibt KEINE zweite Stelle, an der „eingewilligt"
 * gespeichert wäre und die mit den Antworten auseinanderlaufen könnte.
 *
 * WARUM NICHT IN `KindErklaerung`
 * Im Konzept (§12.1.12) stand: „Einwilligungen kommen als eigene Art von
 * Erklärung; die Tabelle ist dafür angelegt (`art`)." Gebaut ist es anders,
 * aus zwei Gründen. Eine Erklärung zum Heimweg WARTET, bis die Einrichtung
 * sie übernimmt — eine Einwilligung wartet auf niemanden; die Stände
 * (eingereicht, übernommen, abgelehnt, ersetzt) passen auf keine Antwort.
 * Und das Löschen der Erklärungen hängt an genau diesen Ständen: Eine
 * Einwilligung in derselben Tabelle fiele unter eine Frist, die niemand für
 * sie entschieden hat.
 *
 * ALLES UNTER DER SPERRE DES TRÄGERS
 * Dieselbe wie bei den Feldern der Akte und beim Heimweg. Sie stellt zwei
 * Antworten für dasselbe Kind hintereinander — und sie verhindert, dass ein
 * Thema seinen Text ändert, während jemand darunter unterschreibt (§4).
 */

type DB = Prisma.TransactionClient

export type Schreibfehler = { ok: false; status: number; grund: string; text: string; mehr?: Record<string, unknown> }

const THEMA_FEHLT: Schreibfehler = { ok: false, status: 404, grund: 'nicht_gefunden', text: 'Thema nicht gefunden' }
const THEMA_BEENDET: Schreibfehler = {
  ok: false, status: 409, grund: 'beendet',
  text: 'Zu diesem Thema wird nicht mehr gefragt — es ist beendet.',
}
/** Das Ja kam mit einer Fassung, die nicht mehr dasteht (`einwilligungsfassung.ts`). */
export const TEXT_GEAENDERT: Schreibfehler = {
  ok: false, status: 409, grund: 'text_geaendert',
  text: 'Die Einrichtung hat dieses Thema inzwischen geändert. Bitte lesen Sie es noch einmal — eingewilligt ist noch nicht.',
}

// ── Die Themen der Einrichtung ──────────────────────────────────────────────

export interface Themazeile {
  id: string
  locationId: string
  titel: string
  text: string
  fuerGruppe: boolean
  beendetAm: Date | null
  createdAt: Date
  /** Wie viele Antworten es gibt — ab der ersten steht der Text fest (`einwilligung.ts`, §4). */
  antworten: number
}

/** Die Themen der Häuser: erst die offenen (das älteste zuerst), dann die beendeten (das zuletzt beendete zuerst). */
export async function themenLesen(customerId: string, locationIds: string[]): Promise<Themazeile[]> {
  const themen = await prisma.kitaEinwilligungsthema.findMany({
    where: { customerId, locationId: { in: locationIds } }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })
  const zahl = themen.length
    ? await prisma.kindEinwilligung.groupBy({
      by: ['themaId'], where: { customerId, themaId: { in: themen.map(t => t.id) } }, _count: { _all: true },
    })
    : []
  const zeilen = themen.map(t => ({
    id: t.id, locationId: t.locationId, titel: t.titel, text: t.text, fuerGruppe: t.fuerGruppe,
    beendetAm: t.beendetAm, createdAt: t.createdAt,
    antworten: zahl.find(z => z.themaId === t.id)?._count._all ?? 0,
  }))
  return [
    ...zeilen.filter(z => !z.beendetAm),
    ...zeilen.filter(z => z.beendetAm).sort((a, b) => b.beendetAm!.getTime() - a.beendetAm!.getTime()),
  ]
}

/**
 * Steht im Titel oder im Text der Nachname eines Kindes dieses Hauses? Die
 * Rückfrage wie bei Terminen und Abstimmungen (§346): Das Thema lesen ALLE
 * Eltern des Hauses. `trotzdem: true` speichert dennoch — „Wolf" kann auch
 * der Wolf im Wildpark sein.
 */
async function nameImThema(
  e: { customerId: string; locationId: string; heute: string }, wert: { titel: string; text: string },
): Promise<Schreibfehler | null> {
  const name = nachnameImText(`${wert.titel}\n${wert.text}`, await nachnamenImHaus(e.customerId, e.locationId, e.heute))
  if (!name) return null
  return {
    ok: false, status: 409, grund: 'name_im_text',
    text: `Im Thema steht „${name}“ — so heißt ein Kind dieses Hauses. In ein Thema gehört nichts über ein `
      + 'einzelnes Kind: Es lesen alle Eltern des Hauses. Wenn das Wort hier etwas anderes meint, lässt sich das '
      + 'Thema trotzdem speichern.',
    mehr: { name },
  }
}

const gleicherTitel = (a: string, b: string) => a.toLocaleLowerCase('de-DE') === b.toLocaleLowerCase('de-DE')

/**
 * Ein Thema anlegen. Unter der Sperre: Zwei Leitungen, die gleichzeitig
 * dasselbe anlegen, bekämen sonst zwei Themen mit demselben Titel — und die
 * Eltern zweimal dieselbe Frage.
 */
export async function themaAnlegen(e: {
  customerId: string; locationId: string; userId: string; roh: Record<string, unknown>; heute: string
}): Promise<Schreibfehler | { ok: true; id: string; wert: { titel: string; fuerGruppe: boolean } }> {
  const p = themaPruefen(e.roh)
  if (!p.ok) return { ok: false, status: 400, grund: 'eingabe', text: p.text }
  if (e.roh.trotzdem !== true) {
    const name = await nameImThema(e, p.wert)
    if (name) return name
  }
  return prisma.$transaction(async db => {
    await aktenfelderSperren(db, e.customerId)
    const offen = await db.kitaEinwilligungsthema.findMany({
      where: { customerId: e.customerId, locationId: e.locationId, beendetAm: null }, select: { titel: true },
    })
    if (offen.some(t => gleicherTitel(t.titel, p.wert.titel))) {
      return {
        ok: false as const, status: 409, grund: 'gibt_es_schon',
        text: `Ein Thema „${p.wert.titel}“ gibt es in diesem Haus schon.`,
      }
    }
    if (offen.length >= EINWILLIGUNG_THEMEN_JE_HAUS) {
      return {
        ok: false as const, status: 409, grund: 'zu_viele',
        text: `In diesem Haus sind schon ${EINWILLIGUNG_THEMEN_JE_HAUS} Themen offen. Bitte beenden Sie eines, bevor Sie ein neues anlegen.`,
      }
    }
    const zeile = await db.kitaEinwilligungsthema.create({
      data: {
        customerId: e.customerId, locationId: e.locationId, titel: p.wert.titel, text: p.wert.text,
        fuerGruppe: p.wert.fuerGruppe, angelegtVon: e.userId,
      },
      select: { id: true },
    })
    return { ok: true as const, id: zeile.id, wert: { titel: p.wert.titel, fuerGruppe: p.wert.fuerGruppe } }
  })
}

/**
 * Ein Thema ändern. Titel und Text nur, solange niemand geantwortet hat
 * (§4) — gezählt UNTER der Sperre, unter der auch jede Antwort entsteht:
 * Sonst könnte ein Ja genau zwischen dem Zählen und dem Speichern ankommen
 * und stünde danach unter einem Text, den niemand unterschrieben hat. „Die
 * Gruppe sieht den Stand" lässt sich immer ändern; daran hängt kein Ja.
 *
 * WAS NICHT MITGESCHICKT IST, BLEIBT — GEMESSEN AN DER ZEILE UNTER DER SPERRE
 * Im ersten Entwurf wurde die Eingabe einmal ergänzt, VOR der Sperre, aus der
 * Zeile, die dort gelesen war — und unter der Sperre mit der neu gelesenen
 * verglichen. Speicherten zwei Leitungen fast gleichzeitig (die eine bessert
 * den Titel, die andere hakt nur „die Gruppe sieht den Stand" an), dann
 * brachte die zweite den ALTEN Titel mit, den sie nie geschickt hatte: Er
 * unterschied sich von dem neuen in der Zeile, galt als „geändert" — und die
 * Verbesserung der ersten war wieder weg. Jetzt wird unter der Sperre noch
 * einmal ergänzt, aus dem, was DORT steht. Vor der Sperre bleibt nur, was
 * keine Sperre braucht: das 404, die Prüfung der Eingabe, die Rückfrage zum
 * Namen.
 */
export async function themaAendern(e: {
  customerId: string; standortIds: string[]; id: string; roh: Record<string, unknown>; heute: string
}): Promise<Schreibfehler | { ok: true; geaendert: string[] }> {
  const eingabe = (steht: { titel: string; text: string; fuerGruppe: boolean }) => themaPruefen({
    titel: e.roh.titel ?? steht.titel, text: e.roh.text ?? steht.text, fuerGruppe: e.roh.fuerGruppe ?? steht.fuerGruppe,
  })
  const vorab = await prisma.kitaEinwilligungsthema.findFirst({
    where: { id: e.id, customerId: e.customerId, locationId: { in: e.standortIds } },
  })
  if (!vorab) return THEMA_FEHLT
  const v = eingabe(vorab)
  if (!v.ok) return { ok: false, status: 400, grund: 'eingabe', text: v.text }
  const textNeu = v.wert.titel !== vorab.titel || v.wert.text !== vorab.text
  if (textNeu && e.roh.trotzdem !== true) {
    const name = await nameImThema({ customerId: e.customerId, locationId: vorab.locationId, heute: e.heute }, v.wert)
    if (name) return name
  }
  return prisma.$transaction(async db => {
    await aktenfelderSperren(db, e.customerId)
    const t = await db.kitaEinwilligungsthema.findFirst({
      where: { id: e.id, customerId: e.customerId, locationId: { in: e.standortIds } },
    })
    if (!t) return THEMA_FEHLT
    if (t.beendetAm) return THEMA_BEENDET
    const p = eingabe(t)
    if (!p.ok) return { ok: false as const, status: 400, grund: 'eingabe', text: p.text }
    const geaendert = [
      ...(p.wert.titel !== t.titel ? ['titel'] : []),
      ...(p.wert.text !== t.text ? ['text'] : []),
      ...(p.wert.fuerGruppe !== t.fuerGruppe ? ['fuerGruppe'] : []),
    ]
    if (geaendert.length === 0) return { ok: true as const, geaendert }
    if (geaendert.includes('titel') || geaendert.includes('text')) {
      const antworten = await db.kindEinwilligung.count({ where: { themaId: t.id } })
      if (antworten > 0) {
        return {
          ok: false as const, status: 409, grund: 'hat_antworten',
          text: 'Auf dieses Thema haben Eltern schon geantwortet — Titel und Text stehen damit fest. Wenn Sie etwas '
            + 'anderes fragen wollen: Beenden Sie das Thema und legen Sie ein neues an; die Eltern werden dann neu gefragt.',
        }
      }
      if (geaendert.includes('titel')) {
        const andere = await db.kitaEinwilligungsthema.findMany({
          where: { customerId: e.customerId, locationId: t.locationId, beendetAm: null, id: { not: t.id } },
          select: { titel: true },
        })
        if (andere.some(x => gleicherTitel(x.titel, p.wert.titel))) {
          return {
            ok: false as const, status: 409, grund: 'gibt_es_schon',
            text: `Ein Thema „${p.wert.titel}“ gibt es in diesem Haus schon.`,
          }
        }
      }
    }
    await db.kitaEinwilligungsthema.update({
      where: { id: t.id }, data: { titel: p.wert.titel, text: p.wert.text, fuerGruppe: p.wert.fuerGruppe },
    })
    return { ok: true as const, geaendert }
  })
}

/**
 * Ein Thema beenden (§5): Niemand antwortet mehr, und nichts gilt mehr als
 * eingewilligt. Die Antworten bleiben — sie belegen, was galt, solange
 * gefragt wurde. Zurück geht es nicht: Wer wieder fragen will, legt neu an.
 */
export async function themaBeenden(e: {
  customerId: string; standortIds: string[]; id: string; userId: string
}): Promise<Schreibfehler | { ok: true; antworten: number; locationId: string }> {
  return prisma.$transaction(async db => {
    await aktenfelderSperren(db, e.customerId)
    const t = await db.kitaEinwilligungsthema.findFirst({
      where: { id: e.id, customerId: e.customerId, locationId: { in: e.standortIds } },
    })
    if (!t) return THEMA_FEHLT
    if (t.beendetAm) return THEMA_BEENDET
    await db.kitaEinwilligungsthema.update({
      where: { id: t.id }, data: { beendetAm: new Date(), beendetVon: e.userId },
    })
    return {
      ok: true as const, locationId: t.locationId,
      antworten: await db.kindEinwilligung.count({ where: { themaId: t.id } }),
    }
  })
}

/**
 * Ein Thema löschen — nur, solange NIEMAND geantwortet hat (ein Tippfehler,
 * ein Versehen). Mit Antworten wird beendet, nicht gelöscht: Die Antworten
 * sind Nachweise der Eltern und folgen ihrer eigenen Frist.
 */
export async function themaLoeschen(e: {
  customerId: string; standortIds: string[]; id: string
}): Promise<Schreibfehler | { ok: true; locationId: string }> {
  return prisma.$transaction(async db => {
    await aktenfelderSperren(db, e.customerId)
    const t = await db.kitaEinwilligungsthema.findFirst({
      where: { id: e.id, customerId: e.customerId, locationId: { in: e.standortIds } },
    })
    if (!t) return THEMA_FEHLT
    if (await db.kindEinwilligung.count({ where: { themaId: t.id } }) > 0) {
      return {
        ok: false as const, status: 409, grund: 'hat_antworten',
        text: 'Auf dieses Thema haben Eltern schon geantwortet — es lässt sich beenden, aber nicht löschen. Die '
          + 'Antworten bleiben als Nachweis.',
      }
    }
    await db.kitaEinwilligungsthema.delete({ where: { id: t.id } })
    return { ok: true as const, locationId: t.locationId }
  })
}

// ── Wer heute sorgeberechtigt ist ───────────────────────────────────────────

interface Sorge { kindId: string; userId: string | null; name: string | null }

/**
 * Die bestätigten Sorgeberechtigten der Kinder — mit und ohne Zugang. Nur
 * ihre Antworten zählen (`einwilligung.ts`, §2); wer keinen Zugang hat, kann
 * nicht antworten und steht in der Liste der Leitung als „ohne Zugang".
 */
async function sorgeberechtigte(db: DB | typeof prisma, customerId: string, kindIds: string[]): Promise<Sorge[]> {
  if (kindIds.length === 0) return []
  const kontakte = await db.kindKontakt.findMany({
    where: { customerId, kindId: { in: kindIds }, sorgeberechtigt: true, status: 'bestaetigt' },
    select: { kindId: true, userId: true, nameVerschluesselt: true }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })
  return kontakte.map(k => ({ kindId: k.kindId, userId: k.userId, name: kitaEntschluesseln(k.nameVerschluesselt) }))
}

const kontenVon = (sorge: Sorge[], kindId: string) =>
  sorge.filter(s => s.kindId === kindId && s.userId).map(s => s.userId as string)

// ── Antworten ───────────────────────────────────────────────────────────────

/**
 * Sorgeberechtigte antworten für ein Kind auf ein Thema.
 *
 * In EINER Transaktion, unter der Sperre:
 *   1. Das Kind wird gelesen (nach dem Ende der Betreuung: 409).
 *   2. Wer antwortet, muss JETZT sorgeberechtigt sein.
 *   3. Das Thema muss zum Haus des Kindes gehören und offen sein.
 *   4. Beim Ja: Es lautet noch so, wie es gelesen wurde (die Fassung).
 *   5. Dieselbe Antwort noch einmal schreibt nichts (`unveraendert`).
 *   6. Nicht mehr als `EINWILLIGUNG_JA_JE_TAG` Ja für dieses Kind und Thema
 *      in 24 Stunden. Das Nein scheitert an keiner Zählung.
 *   7. Die Antwort entsteht — mit dem Satz, den der Server schreibt, aus dem
 *      Thema, wie es IN DIESEM AUGENBLICK lautet.
 *   8. Was jetzt gilt, wird aus allen Antworten gerechnet und mitgegeben.
 *
 * ZU 2 — DAS SORGERECHT WIRD HIER NOCH EINMAL GELESEN
 * Der Aufrufer hat es am ANFANG der Anfrage geprüft; dazwischen liegt beim Ja
 * das Prüfen des Kennworts, und das dauert. Nimmt die Einrichtung in dieser
 * Zeit das Sorgerecht aus der Akte, entstünde sonst noch eine Antwort „als
 * Sorgeberechtigte:r" von jemandem, der es in diesem Augenblick nicht mehr
 * ist. Sie zählte nicht (§2) — läge aber als Nachweis in der Akte des Kindes.
 * Die Antwort ist dieselbe wie einen Augenblick später: Das Kind gibt es für
 * dieses Konto nicht. Ganz geschlossen ist die Lücke damit nicht: Das
 * Sorgerecht wird ohne diese Sperre geändert; aus einer Sekunde ist der
 * Abstand zwischen zwei Abfragen geworden. Im ersten Entwurf fehlte die Zeile.
 *
 * ZU 4 — SIEHE `einwilligungsfassung.ts`. Ohne Fassung gibt es kein Ja: Was
 * fehlt, ist nie gleich dem, was dasteht.
 *
 * DER ZEITPUNKT ENTSTEHT UNTER DER SPERRE — und liegt immer NACH der letzten
 * Antwort zu diesem Kind und Thema. „Die neueste Antwort" (`einwilligung.ts`,
 * §2) ist damit die, die der Server zuletzt verarbeitet hat. Im ersten
 * Entwurf wurde die Uhr VOR der Transaktion gelesen: Schickte jemand aus zwei
 * Fenstern fast gleichzeitig ein Ja und einen Widerruf, und kam das Ja zuerst
 * an die Sperre, dann schrieb der Widerruf danach — aber mit der früheren
 * Uhrzeit. Er hätte als „widerrufen" im Wortlaut gestanden und trotzdem als
 * die ÄLTERE Antwort gegolten: eingewilligt, obwohl zuletzt widerrufen wurde.
 *
 * Der Aufrufer hat beim Ja Namen und Kennwort geprüft; hier steht nur, was
 * die Datenbank braucht.
 */
export async function einwilligungAntworten(e: {
  customerId: string; kindId: string; userId: string; themaId: string; antwort: Antwort
  /** Beim Ja der getippte Name; beim Nein der, unter dem die Einrichtung das Konto führt. */
  name: string; heute: string
  /** Beim Ja: die Fassung des Themas, die gelesen wurde. Beim Nein wird sie nicht angesehen. */
  fassung?: string
}): Promise<Schreibfehler | {
  ok: true; id: string | null; unveraendert: boolean; widerruf: boolean; stand: Stand
  thema: { id: string; titel: string; locationId: string }; kind: { id: string; vorname: string }
}> {
  return prisma.$transaction(async db => {
    await aktenfelderSperren(db, e.customerId)
    const kind = await db.kind.findFirst({
      where: { id: e.kindId, customerId: e.customerId },
      select: { id: true, vorname: true, locationId: true, betreuungBis: true },
    })
    if (!kind) return { ok: false as const, status: 404, grund: 'nicht_gefunden', text: 'Kind nicht gefunden' }
    if (kind.betreuungBis && kind.betreuungBis < e.heute) {
      return {
        ok: false as const, status: 409, grund: 'betreuung_beendet',
        text: 'Die Betreuung dieses Kindes ist beendet. Einwilligungen werden dann nicht mehr geführt.',
      }
    }
    // Ein Kind, für das dieses Konto nicht (mehr) sorgeberechtigt ist, sieht aus wie keines.
    const konten = kontenVon(await sorgeberechtigte(db, e.customerId, [kind.id]), kind.id)
    if (!konten.includes(e.userId)) return { ok: false as const, status: 404, grund: 'nicht_gefunden', text: 'Kind nicht gefunden' }
    // Ein Thema eines anderen Hauses und eines, das es nicht gibt, sehen gleich aus.
    const thema = await db.kitaEinwilligungsthema.findFirst({
      where: { id: e.themaId, customerId: e.customerId, locationId: kind.locationId },
    })
    if (!thema) return THEMA_FEHLT
    if (thema.beendetAm) return THEMA_BEENDET
    if (e.antwort === 'ja' && themaFassung(thema) !== e.fassung) return TEXT_GEAENDERT

    const bisher = await db.kindEinwilligung.findMany({
      where: { kindId: kind.id, themaId: thema.id }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { id: true, userId: true, antwort: true, createdAt: true },
    })
    const zeilen = bisher.map(b => ({ userId: b.userId, antwort: b.antwort as Antwort, am: b.createdAt }))
    // Unter der Sperre gelesen, und mindestens eine Millisekunde nach der letzten Antwort (siehe oben).
    const letzte = bisher.length > 0 ? bisher[bisher.length - 1].createdAt.getTime() : 0
    const jetzt = new Date(Math.max(Date.now(), letzte + 1))
    const meine = neuesteJeKonto(zeilen).find(z => z.userId === e.userId) ?? null
    const kopf = { thema: { id: thema.id, titel: thema.titel, locationId: thema.locationId }, kind: { id: kind.id, vorname: kind.vorname } }

    if (meine?.antwort === e.antwort) {
      return { ok: true as const, id: null, unveraendert: true, widerruf: false, stand: einwilligungsstand(zeilen, konten), ...kopf }
    }
    if (e.antwort === 'ja') {
      const seit = new Date(jetzt.getTime() - 24 * 3600 * 1000)
      const heuteSchon = bisher.filter(b => b.antwort === 'ja' && b.createdAt > seit).length
      if (heuteSchon >= EINWILLIGUNG_JA_JE_TAG) {
        return {
          ok: false as const, status: 429, grund: 'zu_viele',
          text: 'Zu diesem Thema ist für dieses Kind heute schon mehrmals eingewilligt und widerrufen worden. '
            + 'Bitte sprechen Sie die Einrichtung an.',
        }
      }
    }
    const widerruf = e.antwort === 'nein' && meine?.antwort === 'ja'
    const zeile = await db.kindEinwilligung.create({
      data: {
        customerId: e.customerId, kindId: kind.id, themaId: thema.id, userId: e.userId, antwort: e.antwort,
        wortlautVerschluesselt: kitaVerschluesseln(einwilligungWortlaut(kind.vorname, thema, e.antwort, widerruf)),
        nameVerschluesselt: kitaVerschluesseln(e.name),
        unterschrift: e.antwort === 'ja' ? UNTERSCHRIFT_NAME_KENNWORT : UNTERSCHRIFT_OHNE,
        createdAt: jetzt,
      },
      select: { id: true },
    })
    const stand = einwilligungsstand([...zeilen, { userId: e.userId, antwort: e.antwort, am: jetzt }], konten)
    return { ok: true as const, id: zeile.id, unveraendert: false, widerruf, stand, ...kopf }
  })
}

// ── Lesen: für die Eltern ───────────────────────────────────────────────────

export interface EinwilligungFuerEltern {
  themaId: string
  titel: string
  text: string
  /** Der Fingerabdruck von Titel und Text — wer einwilligt, schickt ihn zurück (`einwilligungsfassung.ts`). */
  fassung: string
  /** §369 Sehen die Fachkräfte der Gruppe, ob für das Kind eingewilligt ist? Die Eltern sollen es wissen. */
  fuerGruppe: boolean
  /** Was gilt — aus den Antworten ALLER Sorgeberechtigten (`einwilligung.ts`, §2). */
  stand: Stand
  /** Die eigene neueste Antwort. */
  meine: { antwort: Antwort; am: Date } | null
  /** Die neuesten Antworten der anderen Sorgeberechtigten — damit zu sehen ist, warum etwas nicht gilt. */
  andere: { name: string | null; antwort: Antwort; am: Date }[]
}

export interface EinwilligungenFuerEltern {
  kindId: string
  vorname: string
  /** Der Name, mit dem zu unterschreiben ist. */
  meinName: string | null
  themen: EinwilligungFuerEltern[]
}

/**
 * Was Eltern sehen: je eigenem Kind die OFFENEN Themen seines Hauses, mit
 * dem Stand, der eigenen Antwort und den Antworten der anderen
 * Sorgeberechtigten. Ein beendetes Thema steht nicht mehr da — danach wird
 * nicht mehr gefragt; was dazu geantwortet wurde, steht in der Auskunft.
 */
export async function einwilligungenFuerEltern(e: {
  customerId: string; userId: string; kinder: { kindId: string; kontaktId: string }[]
}): Promise<EinwilligungenFuerEltern[]> {
  const ids = e.kinder.map(k => k.kindId)
  const kinder = await prisma.kind.findMany({
    where: { id: { in: ids }, customerId: e.customerId },
    select: { id: true, vorname: true, locationId: true }, orderBy: [{ vorname: 'asc' }, { id: 'asc' }],
  })
  const [themen, antworten, sorge, eigene] = await Promise.all([
    prisma.kitaEinwilligungsthema.findMany({
      where: { customerId: e.customerId, locationId: { in: kinder.map(k => k.locationId) }, beendetAm: null },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    }),
    prisma.kindEinwilligung.findMany({
      where: { customerId: e.customerId, kindId: { in: ids } }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { kindId: true, themaId: true, userId: true, antwort: true, createdAt: true },
    }),
    sorgeberechtigte(prisma, e.customerId, ids),
    prisma.kindKontakt.findMany({
      where: { id: { in: e.kinder.map(k => k.kontaktId) } }, select: { id: true, nameVerschluesselt: true },
    }),
  ])
  return kinder.map(kind => {
    const kontaktId = e.kinder.find(k => k.kindId === kind.id)?.kontaktId
    const konten = kontenVon(sorge, kind.id)
    return {
      kindId: kind.id, vorname: kind.vorname,
      meinName: kitaEntschluesseln(eigene.find(k => k.id === kontaktId)?.nameVerschluesselt),
      themen: themen.filter(t => t.locationId === kind.locationId).map(t => {
        const zeilen = antworten.filter(a => a.kindId === kind.id && a.themaId === t.id)
          .map(a => ({ userId: a.userId, antwort: a.antwort as Antwort, am: a.createdAt }))
        const neueste = neuesteJeKonto(zeilen).filter(z => konten.includes(z.userId))
        const meine = neueste.find(z => z.userId === e.userId) ?? null
        return {
          themaId: t.id, titel: t.titel, text: t.text, fassung: themaFassung(t), fuerGruppe: t.fuerGruppe,
          stand: einwilligungsstand(zeilen, konten),
          meine: meine ? { antwort: meine.antwort, am: meine.am } : null,
          // Das Konto der anderen geht die Seite nichts an — nur der Name, unter dem die Einrichtung sie führt.
          andere: neueste.filter(z => z.userId !== e.userId).map(z => ({
            name: sorge.find(s => s.kindId === kind.id && s.userId === z.userId)?.name ?? null,
            antwort: z.antwort, am: z.am,
          })),
        }
      }),
    }
  })
}

// ── Lesen: für die Gruppe ───────────────────────────────────────────────────

export interface EinwilligungFuerGruppe {
  themaId: string
  titel: string
  /** Der Text, wie ihn die Eltern gelesen haben — damit die Gruppe weiß, WOZU eingewilligt ist („nur im Gruppenraum"). */
  text: string
  /** Die Kinder, die heute in dieser Gruppe sind — je Kind nur, OB eingewilligt ist. */
  kinder: { kindId: string; vorname: string; nachname: string; eingewilligt: boolean }[]
}

/**
 * §369 Was die Gruppe sieht: je Thema, das die Leitung dafür freigegeben hat
 * („die Gruppe sieht den Stand"), ob für ein Kind eingewilligt ist.
 *
 * NUR JA ODER NEIN
 * Die Fachkraft muss wissen, ob sie Mia fotografieren darf. Wer geantwortet
 * hat, wann, und ob jemand ausdrücklich Nein gesagt oder bloß noch nicht
 * geantwortet hat, braucht sie dafür nicht — in beiden Fällen darf sie
 * nicht. Das alles steht bei der Leitung (`kinderZumThema`); hierher kommt
 * davon ein einziges Bit je Kind und Thema. Kein Name von Eltern, kein
 * Datum, kein „widerrufen".
 *
 * Nur OFFENE Themen des Hauses dieser Gruppe (ein beendetes gilt für kein
 * Kind mehr als eingewilligt), und nur die Kinder, die HEUTE in dieser Gruppe
 * sind — `kinderDerGruppe`, dieselbe Regel wie die Tagesliste.
 */
export async function einwilligungenFuerGruppe(e: {
  customerId: string; locationId: string; unitId: string; heute: string
}): Promise<EinwilligungFuerGruppe[]> {
  const themen = await prisma.kitaEinwilligungsthema.findMany({
    where: { customerId: e.customerId, locationId: e.locationId, beendetAm: null, fuerGruppe: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true, titel: true, text: true },
  })
  if (themen.length === 0) return []
  // Die Gruppe hat der Aufrufer geprüft; der Träger wird hier trotzdem noch einmal verlangt.
  const kinder = (await kinderDerGruppe(e.unitId, e.heute)).filter(k => k.customerId === e.customerId)
  const ids = kinder.map(k => k.id)
  const [antworten, sorge] = await Promise.all([
    ids.length
      ? prisma.kindEinwilligung.findMany({
        where: { customerId: e.customerId, themaId: { in: themen.map(t => t.id) }, kindId: { in: ids } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { kindId: true, themaId: true, userId: true, antwort: true, createdAt: true },
      })
      : [],
    sorgeberechtigte(prisma, e.customerId, ids),
  ])
  return themen.map(t => ({
    themaId: t.id, titel: t.titel, text: t.text,
    kinder: kinder.map(k => ({
      kindId: k.id, vorname: k.vorname, nachname: k.nachname,
      eingewilligt: einwilligungsstand(
        antworten.filter(a => a.kindId === k.id && a.themaId === t.id)
          .map(a => ({ userId: a.userId, antwort: a.antwort as Antwort, am: a.createdAt })),
        kontenVon(sorge, k.id),
      ) === 'ja',
    })),
  }))
}

/** §369 Gibt es in diesem Haus ein offenes Thema, dessen Stand die Gruppe sieht? Nur OB — für den Knopf in der Liste. */
export async function gruppeSiehtEinwilligungen(customerId: string, locationId: string): Promise<boolean> {
  return await prisma.kitaEinwilligungsthema.count({ where: { customerId, locationId, beendetAm: null, fuerGruppe: true } }) > 0
}

// ── Lesen: für die Leitung ──────────────────────────────────────────────────

export interface KindZumThema {
  kindId: string
  vorname: string
  nachname: string
  gruppe: string | null
  stand: Stand
  /** Je Mensch, der heute sorgeberechtigt ist, die neueste Antwort. */
  antworten: { name: string | null; antwort: Antwort; widerruf: boolean; am: Date }[]
  /** Sorgeberechtigte ohne Antwort — mit Zugang (könnten antworten) und ohne (können es hier nicht). */
  ohneAntwort: { name: string | null; zugang: boolean }[]
}

/**
 * Die Kinder eines Hauses zu EINEM Thema: was gilt, wer was geantwortet hat,
 * wer noch nicht. Nur Kinder, deren Betreuung nicht beendet ist (der letzte
 * Tag zählt noch) — für die anderen wird nichts mehr geführt.
 */
export async function kinderZumThema(
  thema: { id: string; customerId: string; locationId: string }, heute: string,
): Promise<KindZumThema[]> {
  const kinder = await prisma.kind.findMany({
    where: {
      customerId: thema.customerId, locationId: thema.locationId,
      OR: [{ betreuungBis: null }, { betreuungBis: { gte: heute } }],
    },
    select: { id: true, vorname: true, nachname: true },
    orderBy: [{ nachname: 'asc' }, { vorname: 'asc' }, { id: 'asc' }],
  })
  const ids = kinder.map(k => k.id)
  const [zugehoerig, antworten, sorge] = await Promise.all([
    ids.length
      ? prisma.kindGruppe.findMany({ where: { kindId: { in: ids } }, select: { kindId: true, unitId: true, von: true, bis: true } })
      : [],
    prisma.kindEinwilligung.findMany({
      where: { customerId: thema.customerId, themaId: thema.id, kindId: { in: ids } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { id: true, kindId: true, userId: true, antwort: true, createdAt: true, nameVerschluesselt: true },
    }),
    sorgeberechtigte(prisma, thema.customerId, ids),
  ])
  const gruppenIds = Array.from(new Set(zugehoerig.map(g => g.unitId)))
  const einheiten = gruppenIds.length
    ? await prisma.planningUnit.findMany({ where: { id: { in: gruppenIds } }, select: { id: true, name: true } })
    : []

  return kinder.map(k => {
    const eigene = antworten.filter(a => a.kindId === k.id)
    const zeilen = eigene.map(a => ({ id: a.id, userId: a.userId, antwort: a.antwort as Antwort, am: a.createdAt }))
    const konten = kontenVon(sorge, k.id)
    const widerrufen = widerrufe(zeilen)
    const neueste = neuesteJeKonto(zeilen).filter(z => konten.includes(z.userId))
    const unitId = gruppeAm(zugehoerig.filter(g => g.kindId === k.id), heute)
    return {
      kindId: k.id, vorname: k.vorname, nachname: k.nachname,
      gruppe: einheiten.find(e => e.id === unitId)?.name ?? null,
      stand: einwilligungsstand(zeilen, konten),
      antworten: neueste.map(z => ({
        // Der Name, wie er zur Antwort gelegt wurde — beim Ja der getippte.
        name: kitaEntschluesseln(eigene.find(a => a.id === z.id)?.nameVerschluesselt),
        antwort: z.antwort, widerruf: widerrufen.has(z.id), am: z.am,
      })),
      ohneAntwort: sorge.filter(s => s.kindId === k.id && !(s.userId && neueste.some(z => z.userId === s.userId)))
        .map(s => ({ name: s.name, zugang: s.userId !== null })),
    }
  })
}

// ── Lesen: für die Akte eines Kindes ────────────────────────────────────────

export interface EinwilligungInAkte {
  themaId: string
  titel: string
  text: string
  fuerGruppe: boolean
  /** Seit wann gefragt wird. */
  seit: Date
  beendetAm: Date | null
  /**
   * Was für das Kind gilt — `null`, wenn dazu nichts mehr geführt wird: Das
   * Thema ist beendet, oder die Betreuung des Kindes ist es.
   */
  stand: Stand | null
  /** ALLE Antworten zu diesem Kind und Thema, die älteste zuerst — siehe `antwortenImVerlauf`. */
  antworten: { name: string | null; antwort: Antwort; widerruf: boolean; zaehlt: boolean; am: Date }[]
  /** Nur solange geführt wird: Sorgeberechtigte ohne Antwort — mit Zugang (könnten antworten) und ohne. */
  ohneAntwort: { name: string | null; zugang: boolean }[]
}

/**
 * §371 Die Einwilligungen EINES Kindes — für seine Akte.
 *
 * WELCHE THEMEN
 * Die offenen Themen seines Hauses (auch die ohne Antwort: Dort steht, wer
 * noch antworten könnte) — und von allem, wonach nicht mehr gefragt wird, nur
 * das, wozu es für dieses Kind eine Antwort gibt. Ein beendetes Thema ohne
 * Antwort sagt über das Kind nichts. Ist die BETREUUNG beendet (der letzte
 * Tag zählt noch), wird für das Kind nichts mehr geführt — wie in
 * `kinderZumThema`: Dann stehen nur noch die Antworten da, kein Stand.
 * Die Themen kommen nach dem Haus, in dem das Kind IST. Ein Kind wechselt in
 * diesem Programm das Haus nicht (keine Schnittstelle bietet es an); käme das
 * je dazu, stünden die Antworten aus dem alten Haus nur noch in der Auskunft.
 *
 * WARUM ALLE ANTWORTEN, AUCH DIE ÜBERHOLTEN
 * Der Träger muss nachweisen können, dass eingewilligt war (Art. 7 Abs. 1
 * DSGVO) — auch für die Zeit vor einem Widerruf. Bis §371 standen sie nur in
 * der Auskunft.
 *
 * WAS NICHT IN DER ANTWORT STEHT
 * Kein Konto. Wer geantwortet hat, steht als der Name da, der zur Antwort
 * gelegt wurde (beim Ja der getippte) — wie in der Ansicht je Thema.
 */
export async function einwilligungenZumKind(
  kind: { id: string; customerId: string; locationId: string; betreuungBis: string | null }, heute: string,
): Promise<EinwilligungInAkte[]> {
  const [themen, antworten, sorge] = await Promise.all([
    prisma.kitaEinwilligungsthema.findMany({
      where: { customerId: kind.customerId, locationId: kind.locationId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { id: true, titel: true, text: true, fuerGruppe: true, beendetAm: true, createdAt: true },
    }),
    prisma.kindEinwilligung.findMany({
      where: { customerId: kind.customerId, kindId: kind.id },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { id: true, themaId: true, userId: true, antwort: true, createdAt: true, nameVerschluesselt: true },
    }),
    sorgeberechtigte(prisma, kind.customerId, [kind.id]),
  ])
  const konten = kontenVon(sorge, kind.id)
  const betreut = !kind.betreuungBis || kind.betreuungBis >= heute

  const zeilen = themen.map(t => {
    const eigene = antworten.filter(a => a.themaId === t.id)
    const gefuehrt = betreut && !t.beendetAm
    const verlauf = antwortenImVerlauf(
      eigene.map(a => ({ id: a.id, userId: a.userId, antwort: a.antwort as Antwort, am: a.createdAt })), konten, gefuehrt)
    return {
      gefuehrt,
      zeile: {
        themaId: t.id, titel: t.titel, text: t.text, fuerGruppe: t.fuerGruppe, seit: t.createdAt, beendetAm: t.beendetAm,
        stand: gefuehrt ? einwilligungsstand(verlauf, konten) : null,
        antworten: verlauf.map(v => ({
          name: kitaEntschluesseln(eigene.find(a => a.id === v.id)?.nameVerschluesselt),
          antwort: v.antwort, widerruf: v.widerruf, zaehlt: v.zaehlt, am: v.am,
        })),
        ohneAntwort: gefuehrt
          ? sorge.filter(s => !(s.userId && verlauf.some(v => v.zaehlt && v.userId === s.userId)))
            .map(s => ({ name: s.name, zugang: s.userId !== null }))
          : [],
      },
    }
  }).filter(z => z.gefuehrt || z.zeile.antworten.length > 0)
  // Erst, wonach gefragt wird; dann, was war — jeweils in der Reihenfolge, in der gefragt wurde.
  return [...zeilen.filter(z => z.gefuehrt), ...zeilen.filter(z => !z.gefuehrt)].map(z => z.zeile)
}

/**
 * Je OFFENEM Thema, wie viele Kinder des Hauses eingewilligt haben, wie viele
 * nicht, und für wie viele niemand geantwortet hat — für die Liste der
 * Themen. Zahlen, keine Namen: Dieser Abruf steht deshalb nicht im
 * Zugriffsprotokoll; der mit den Namen (`kinderZumThema`) schon.
 *
 * In einem Zug gelesen statt je Thema: Ein Haus mit zwanzig Themen fragte
 * sonst hundertmal an, nur um seine Liste zu zeigen.
 */
export async function zahlenJeThema(
  customerId: string, themen: readonly { id: string; locationId: string; beendetAm: Date | null }[], heute: string,
): Promise<Map<string, { ja: number; nein: number; offen: number }>> {
  const offen = themen.filter(t => !t.beendetAm)
  const zahlen = new Map<string, { ja: number; nein: number; offen: number }>()
  if (offen.length === 0) return zahlen
  const kinder = await prisma.kind.findMany({
    where: {
      customerId, locationId: { in: Array.from(new Set(offen.map(t => t.locationId))) },
      OR: [{ betreuungBis: null }, { betreuungBis: { gte: heute } }],
    },
    select: { id: true, locationId: true },
  })
  const ids = kinder.map(k => k.id)
  const [antworten, sorge] = await Promise.all([
    prisma.kindEinwilligung.findMany({
      where: { customerId, themaId: { in: offen.map(t => t.id) }, kindId: { in: ids } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { kindId: true, themaId: true, userId: true, antwort: true, createdAt: true },
    }),
    sorgeberechtigte(prisma, customerId, ids),
  ])
  for (const t of offen) {
    zahlen.set(t.id, staendeZaehlen(kinder.filter(k => k.locationId === t.locationId).map(k => ({
      stand: einwilligungsstand(
        antworten.filter(a => a.kindId === k.id && a.themaId === t.id)
          .map(a => ({ userId: a.userId, antwort: a.antwort as Antwort, am: a.createdAt })),
        kontenVon(sorge, k.id),
      ),
    }))))
  }
  return zahlen
}

/** Wie viele Kinder je Stand — für die Liste der Themen. */
export function staendeZaehlen(kinder: readonly { stand: Stand }[]): { ja: number; nein: number; offen: number } {
  return {
    ja: kinder.filter(k => k.stand === 'ja').length,
    nein: kinder.filter(k => k.stand === 'nein').length,
    offen: kinder.filter(k => k.stand === 'offen').length,
  }
}
