import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../prisma'
import type { SessionRole } from '../session'
import { kinderschluesselEingerichtet } from './kinderschluessel'
import {
  GERAET_CODES, GERAET_KEKS, GERAET_KEKS_TAGE, GERAET_KOPF, GERAET_OFFEN_KEKS, GERAET_STILL,
  geraetewegOffen, geraetewegStill,
} from './geraet'
import {
  entsperrenVerlaengern, geraetAusKeks, offenFuer, personAmGeraet, sperren, type Geraetezeile,
} from './geraetedaten'
import type { KitaSitzung } from './zugang'

/**
 * §382 Der Zugang eines Gruppengeräts.
 *
 * ZWEI TÜREN
 *
 *   `requireGeraet`     für die eigenen Schnittstellen des Geräts unter
 *                       `/api/geraet`: Wer bin ich, entsperren, sperren. Sie
 *                       gehen auch am GESPERRTEN Gerät — sonst ließe es sich
 *                       nie entsperren. Kinder nennt keine von ihnen.
 *   `geraetesitzung`    für die Kinderdaten unter `/api/kita`. Sie wird von
 *                       `requireKita` gerufen und von niemandem sonst: Es
 *                       bleibt bei der EINEN Stelle, durch die jede
 *                       Schnittstelle der Kita-Edition muss (§299).
 *
 * WAS EINE GERÄTESITZUNG IST
 * Für alles, was danach kommt, sieht sie aus wie die Sitzung der Fachkraft,
 * die entsperrt hat — mit ihrem Konto im Protokoll und an jeder Bestätigung.
 * Drei Dinge sind anders, und alle drei machen sie ENGER:
 *
 *   • die Rolle ist immer „Fachkraft", auch wenn die Leitung entsperrt hat
 *   • der Standort ist der des Geräts und kein anderer
 *   • die Gruppe sagt das Gerät (`gruppenzugang`), nicht der Dienstplan und
 *     nicht die Anfrage
 */

const keksEinstellungen = (sekunden: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
  maxAge: sekunden,
})

/** Den Keks des Geräts setzen — beim Koppeln, und bei jedem Entsperren neu, damit er nicht mitten im Jahr abläuft. */
export function geraetekeksSetzen(res: NextResponse, geheimnis: string): void {
  res.cookies.set(GERAET_KEKS, geheimnis, keksEinstellungen(GERAET_KEKS_TAGE * 86400))
}

/**
 * Die Marke des Entsperrens in den Browser legen, der die PIN geschickt hat.
 * Zwölf Stunden sind nur die äußerste Grenze — wie lange das Gerät offen
 * ist, entscheidet der Server an seiner Zeile (`ENTSPERRT_MINUTEN`).
 */
export function geraetemarkeSetzen(res: NextResponse, marke: string): void {
  res.cookies.set(GERAET_OFFEN_KEKS, marke, keksEinstellungen(12 * 3600))
}

export function geraetemarkeLoeschen(res: NextResponse): void {
  res.cookies.set(GERAET_OFFEN_KEKS, '', keksEinstellungen(0))
}

/** Ist das Gerät für den Browser offen, der hier fragt? */
export const offenFuerAnfrage = (req: NextRequest, geraet: Geraetezeile, jetzt: Date): boolean =>
  offenFuer(geraet, req.cookies.get(GERAET_OFFEN_KEKS)?.value, jetzt)

const nein = (status: number, error: string, code: string, mehr: Record<string, unknown> = {}) =>
  NextResponse.json({ error, code, ...mehr }, { status })

export const GERAET_TEXT = {
  unbekannt: 'Dieses Gerät ist nicht (mehr) gekoppelt. Die Leitung kann es mit einem neuen Code wieder verbinden.',
  gesperrt: 'Das Gerät ist gesperrt. Bitte mit der PIN entsperren.',
  wegZu: 'Das geht am Gruppengerät nicht. Bitte melde dich dafür an deinem eigenen Gerät an.',
} as const

/**
 * Welches Gerät fragt hier? Geprüft wird in dieser Reihenfolge — dieselben
 * Schritte 3 und 4 wie in `requireKita`, damit ein Gerät nie mehr erreicht
 * als ein Mensch:
 *
 *   1. Der Kopf. Ohne ihn ist das kein Aufruf der Geräteseite.
 *   2. Der Keks. Unbekannt, fremd und ausgeschaltet sehen gleich aus (401).
 *   3. Die Edition des Trägers.
 *   4. Der Schlüssel für die Kinderdaten.
 */
export async function requireGeraet(req: NextRequest): Promise<{ geraet: Geraetezeile } | NextResponse> {
  if (req.headers.get(GERAET_KOPF) === null) {
    return nein(401, GERAET_TEXT.unbekannt, GERAET_CODES.unbekannt)
  }
  const geraet = await geraetAusKeks(req.cookies.get(GERAET_KEKS)?.value)
  if (!geraet) return nein(401, GERAET_TEXT.unbekannt, GERAET_CODES.unbekannt)

  const kunde = await prisma.customer.findUnique({
    where: { id: geraet.customerId }, select: { kitaEdition: true },
  })
  if (!kunde?.kitaEdition) {
    return nein(403, 'Die Kita-Edition ist für dieses Unternehmen nicht freigeschaltet.', 'KEINE_KITA_EDITION')
  }
  if (!kinderschluesselEingerichtet()) {
    return nein(503, 'Die Kita-Edition ist noch nicht fertig eingerichtet: Der Schlüssel für die '
      + 'Kinderdaten fehlt. Bitte bei OKUN melden.', 'KITA_SCHLUESSEL_FEHLT')
  }
  return { geraet }
}

/**
 * Die Sitzung eines entsperrten Geräts — oder die Antwort, mit der es
 * abgewiesen wird.
 *
 * DIE REIHENFOLGE NACH `requireGeraet`
 *
 *   5. Der Weg. Was nicht in `GERAETEWEGE` steht, ist zu (403) — auch am
 *      entsperrten Gerät, und bevor irgendetwas über den Zustand verraten
 *      wird. Dazu die Rollen der Schnittstelle: Eine, die nur die Leitung
 *      kennt, kennt kein Gerät.
 *   6. Entsperrt — und zwar für DIESEN Browser (`offenFuer`)? Sonst 423; die
 *      Seite zeigt daraufhin den gesperrten Bildschirm.
 *   7. Die Person dahinter, in DIESEM Augenblick: noch aktiv, noch in diesem
 *      Haus, noch mit Konto. Wer mittags das Haus wechselt oder geht, hält
 *      nicht bis zum Ablauf ein Gerät offen.
 *   8. Verlängern — außer bei einem Aufruf, den niemand ausgelöst hat. Das
 *      sagt die Anfrage selbst (`GERAET_STILL`) oder, seit §359, der Weg:
 *      Einer, der in `GERAETEWEGE` als `still` steht, verlängert nie, was
 *      immer die Anfrage von sich behauptet. Auf die Seite allein ist da
 *      kein Verlass — ein vergessenes Kennzeichen an der Abfrage, die alle
 *      halbe Minute hinausgeht, hielte jedes Tablet offen, solange die Liste
 *      daliegt, und niemand sähe es, bis eines offen im Flur liegt.
 */
export async function geraetesitzung(
  req: NextRequest, rollen: SessionRole[],
): Promise<KitaSitzung | NextResponse> {
  const g = await requireGeraet(req)
  if (g instanceof NextResponse) return g
  const { geraet } = g
  const jetzt = new Date()

  if (!geraetewegOffen(req.method, req.nextUrl.pathname) || !rollen.includes('employee')) {
    return nein(403, GERAET_TEXT.wegZu, GERAET_CODES.wegZu)
  }
  if (!offenFuerAnfrage(req, geraet, jetzt)) return nein(423, GERAET_TEXT.gesperrt, GERAET_CODES.gesperrt)

  const person = await personAmGeraet(prisma, geraet, geraet.entsperrtVon!)
  if (!person) {
    await sperren(geraet.id)
    return nein(423, GERAET_TEXT.gesperrt, GERAET_CODES.gesperrt)
  }

  const still = req.headers.get(GERAET_KOPF) === GERAET_STILL || geraetewegStill(req.method, req.nextUrl.pathname)
  if (!still && !(await entsperrenVerlaengern(geraet, jetzt))) {
    return nein(423, GERAET_TEXT.gesperrt, GERAET_CODES.gesperrt)
  }

  return {
    session: {
      userId: person.userId, email: person.email, name: person.name,
      role: 'employee', employeeId: person.id,
      locationId: geraet.locationId, customerId: geraet.customerId,
      iat: jetzt.getTime(),
    },
    customerId: geraet.customerId,
    standortIds: [geraet.locationId],
    traeger: false,
    geraet: { id: geraet.id, unitId: geraet.unitId, locationId: geraet.locationId },
  }
}
