import {
  type Boerse, type Konto, type Anzeige, type Abfrage,
  kontenAdresse, anzeigenAdresse, kontenLesen, anzeigenLesen,
  naechsteSeite, gesamtzahl, fehlerText, MAX_JE_SEITE,
} from './jobboerse'

/**
 * §292 Der Abruf bei einer Jobbörse — alles, was Netz braucht.
 *
 * Getrennt von `jobboerse.ts`, und zwar mit Absicht: Dort steht, WAS die
 * Antworten bedeuten, und das lässt sich ohne Netz und ohne Schlüssel bis in
 * die Ecken prüfen. Hier steht nur noch, wie man sie holt. Die zweite Datei
 * ist die kleinere, weil die erste die Arbeit macht — so herum ist es
 * richtig.
 *
 * DREI DINGE, DIE HIER ANDERS SIND ALS IM NAIVEN FALL
 *
 *   EINE FRIST. Eine fremde Schnittstelle, die nicht antwortet, darf nicht
 *   unsere Anfrage festhalten. Zwanzig Sekunden je Aufruf.
 *
 *   EINE OBERGRENZE BEIM BLÄTTERN. Die Antwort sagt selbst, wo es
 *   weitergeht. Würden wir ihr blind folgen, genügte ein Anbieter, dessen
 *   „nächste Seite" im Kreis zeigt, um den Dienst zu beschäftigen, bis
 *   nichts mehr geht.
 *
 *   KEIN SCHLÜSSEL IM PROTOKOLL. Was hier schiefgeht, wird mit Namen der
 *   Börse und Fehlercode gemeldet — nie mit dem Bearer-Token.
 */

/** Wie lange auf eine Antwort gewartet wird. */
export const FRIST_MS = 20_000

/**
 * Wie viele Seiten höchstens geholt werden.
 *
 * Bei hundert Anzeigen je Seite sind das zwanzigtausend Anzeigen — weit
 * mehr, als ein Mittelständler je gleichzeitig schaltet. Die Grenze ist
 * nicht für den Normalfall da, sondern für den Fall, dass die Gegenseite
 * im Kreis verweist.
 */
export const MAX_SEITEN = 200

export class BoersenFehler extends Error {
  constructor(public readonly klartext: string, public readonly status: number) {
    super(klartext)
    this.name = 'BoersenFehler'
  }
}

async function holen(adresse: string, schluessel: string, name: string): Promise<unknown> {
  const abbruch = AbortSignal.timeout(FRIST_MS)
  let antwort: Response
  try {
    antwort = await fetch(adresse, {
      headers: {
        Authorization: `Bearer ${schluessel}`,
        Accept: 'application/json',
      },
      signal: abbruch,
      cache: 'no-store',
    })
  } catch {
    /*
     * Hier landen Zeitüberschreitung, Namensauflösung und abgebrochene
     * Verbindungen. Für den Menschen davor ist das dasselbe: Die Börse war
     * nicht erreichbar — und es liegt nicht an seinen Daten.
     */
    throw new BoersenFehler(
      `${name}: Nicht erreichbar. Entweder ist die Börse gerade nicht da, `
      + 'oder sie lässt unseren Server nicht zu.', 0)
  }

  const koerper = await antwort.json().catch(() => ({}))
  if (!antwort.ok) {
    throw new BoersenFehler(fehlerText(antwort.status, koerper, name), antwort.status)
  }
  return koerper
}

/**
 * `GET /accounts` — welche Konten gehören zu diesem Schlüssel?
 *
 * Das ist zugleich die Probe, ob ein Schlüssel überhaupt stimmt: Er wird
 * beim Hinterlegen einmal hier hindurchgeschickt, bevor er gespeichert wird.
 * Einen Schlüssel abzulegen, der nicht funktioniert, und es erst beim
 * nächtlichen Abruf zu merken, wäre eine stille Fehlfunktion.
 */
export async function kontenHolen(b: Boerse, schluessel: string): Promise<Konto[]> {
  return kontenLesen(await holen(kontenAdresse(b), schluessel, b.name))
}

export interface Abrufergebnis {
  anzeigen: Anzeige[]
  /** Was die Börse als Gesamtzahl meldet — für den Abgleich mit dem Geholten. */
  gemeldet: number
  seiten: number
  /** Wurde abgebrochen, weil die Obergrenze erreicht war? */
  abgeschnitten: boolean
}

/**
 * `GET /job-ads-with-tracking` — alle Seiten.
 *
 * Geblättert wird über die Seitenzahl aus `hydra:view`, nicht über die
 * mitgelieferte Adresse (siehe `naechsteSeite`). Doppelte Anzeigen werden
 * unterwegs ausgesiebt: Verschiebt sich zwischen zwei Seiten etwas, käme
 * dieselbe Anzeige sonst zweimal und ihre Zahlen stünden doppelt da.
 */
export async function anzeigenHolen(
  b: Boerse,
  schluessel: string,
  abfrage: Abfrage,
): Promise<Abrufergebnis> {
  const gesehen = new Set<string>()
  const anzeigen: Anzeige[] = []
  let seite: number | null = abfrage.page && abfrage.page > 1 ? abfrage.page : 1
  let gemeldet = 0
  let seiten = 0

  while (seite !== null && seiten < MAX_SEITEN) {
    const adresse = anzeigenAdresse(b, {
      ...abfrage,
      page: seite,
      itemsPerPage: abfrage.itemsPerPage ?? MAX_JE_SEITE,
    })
    const antwort: unknown = await holen(adresse, schluessel, b.name)
    seiten++
    if (seiten === 1) gemeldet = gesamtzahl(antwort)

    const neue = anzeigenLesen(antwort)
    for (const a of neue) {
      if (gesehen.has(a.jobId)) continue
      gesehen.add(a.jobId)
      anzeigen.push(a)
    }

    const weiter: number | null = naechsteSeite(antwort)
    /*
     * Eine „nächste" Seite, die nicht weiter nach vorn zeigt, ist keine.
     * Ohne diese Zeile genügte ein Anbieter, der immer auf dieselbe Seite
     * verweist, um hier eine Endlosschleife zu bauen.
     */
    seite = weiter !== null && weiter > seite ? weiter : null
  }

  return { anzeigen, gemeldet, seiten, abgeschnitten: seite !== null }
}
