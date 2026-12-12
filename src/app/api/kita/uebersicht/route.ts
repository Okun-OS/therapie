import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireKita, zugriffFesthalten, KITA_LEITUNG } from '@/lib/kita/zugang'
import { tageslisteLaden, jetztImBetrieb } from '@/lib/kita/kinderdaten'
import { gruppeAm } from '@/lib/kita/tagesliste'
import { geburtstageAb } from '@/lib/kita/geburtstag'
import { taeglichAufraeumen } from '@/lib/kita/loeschkonzept'
import { nichtErschienenPruefen, fehlendFuerListe } from '@/lib/kita/nichterschienen-lauf'
import { getAppOrigin } from '@/lib/app-url'
import { offeneErklaerungen } from '@/lib/kita/erklaerungsdaten'

export const dynamic = 'force-dynamic'

/** §351 So weit sieht die Leitung bei den Geburtstagen voraus. */
const GEBURTSTAGE_LEITUNG_TAGE = 14

/**
 * §301 „Heute" — die Übersicht der Leitung über alle Gruppen.
 *
 *   GET /api/kita/uebersicht?locationId=
 *
 * Die Leitung ist nicht an einen Dienst gebunden: Sie trägt die Aufsicht
 * über das ganze Haus und sitzt am Rechner im Büro, nicht mit dem privaten
 * Telefon auf dem Sofa. Festgehalten wird der Abruf trotzdem.
 *
 * Die Antwort nennt je Gruppe Zahlen — keine Namen. Namen stehen hier nur
 * dort, wo die Leitung an EINEM BESTIMMTEN Kind etwas tun muss: bei den
 * Kindern ohne Gruppe, weil genau die sonst nirgends auftauchen, und (§308)
 * bei den Kindern, für die eine Eintragung der Eltern auf Bestätigung
 * wartet. Dazu (§351) die Geburtstage der nächsten vierzehn Tage: Name, Tag
 * und Alter — das Geburtsdatum selbst steht nur in der Akte.
 *
 * WARTENDE EINTRAGUNGEN
 * Tragen Eltern eine Abholperson ein, gilt sie erst nach der Bestätigung
 * durch die Einrichtung. Wer morgens die Großmutter einträgt, rechnet damit,
 * dass sie nachmittags abholen darf — die Bestätigung darf also nicht davon
 * abhängen, dass die Leitung zufällig die richtige Akte öffnet. Genannt
 * werden das Kind und die Anzahl, nicht die eingetragene Person: Die steht
 * in der Akte, und deren Öffnen wird je Kind festgehalten.
 *
 * WARTENDE ERKLÄRUNGEN (§360)
 * Dasselbe gilt für eine Erklärung der Eltern zum Heimweg: Sie gilt erst,
 * wenn die Einrichtung sie übernommen hat, und die Eltern warten darauf.
 * Genannt werden das Kind, der Zeitpunkt und ob mit dem Einreichen schon ein
 * „geht allein" entfallen ist — nicht, was erklärt wurde, und nicht von wem.
 * Anders als bei den Eintragungen zählt hier JEDES Kind der Häuser, auch
 * eines, dessen Betreuung erst beginnt: Gefragt wird von den Erklärungen
 * aus, nicht von den Kindern von heute.
 *
 * KINDER OHNE GRUPPE
 * Stehen ausdrücklich da. Ein Kind ohne Gruppe erscheint in keiner
 * Tagesliste — niemand vermisst es, wenn es fehlt, und niemand kann es
 * anmelden, wenn es kommt. Das ist ein Zustand, den die Leitung sehen muss,
 * nicht einer, der still bleibt.
 *
 * DAS AUFRÄUMEN
 * Hängt an diesem Aufruf: Öffnet die Leitung ihre Übersicht, werden einmal
 * am Tag die abgelaufenen Fristen geräumt (`kita/loeschkonzept.ts`). Der
 * Lauf wartet nicht auf die Antwort und darf sie nicht umwerfen.
 */
export async function GET(req: NextRequest) {
  const k = await requireKita(req, KITA_LEITUNG)
  if (k instanceof NextResponse) return k

  const locationId = new URL(req.url).searchParams.get('locationId')
  if (locationId && !k.standortIds.includes(locationId)) {
    return NextResponse.json({ error: 'Keine Berechtigung für diesen Standort' }, { status: 403 })
  }
  const standorte = locationId ? [locationId] : k.standortIds
  const { tag, uhrzeit } = jetztImBetrieb()

  const [orte, einheiten, kinder, einstellung] = await Promise.all([
    prisma.location.findMany({
      where: { id: { in: k.standortIds } },
      select: { id: true, name: true }, orderBy: { name: 'asc' },
    }),
    prisma.planningUnit.findMany({
      where: { locationId: { in: standorte }, type: 'gruppe' },
      select: { id: true, name: true, locationId: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    }),
    prisma.kind.findMany({
      where: {
        customerId: k.customerId, locationId: { in: standorte },
        betreuungVon: { lte: tag },
        OR: [{ betreuungBis: null }, { betreuungBis: { gte: tag } }],
      },
      select: { id: true, vorname: true, nachname: true, locationId: true, geburtsdatum: true },
      orderBy: [{ nachname: 'asc' }, { vorname: 'asc' }],
    }),
    prisma.orgSettings.findUnique({
      where: { customerId: k.customerId }, select: { kitaAufgeraeumtAm: true },
    }),
  ])

  /*
   * Je Gruppe die ZAHLEN, nicht die Kinder. Die erste Fassung gab hier die
   * vollständigen Listen aller Gruppen auf einmal heraus — jedes Kind des
   * Hauses mit Hinweis und Abholberechtigten in einer Antwort, obwohl die
   * Übersicht nur zählt. Wer eine Gruppe öffnet, holt deren Liste eigens
   * (`/api/kita/gruppe?unitId=`), und dieser Abruf steht mit der Gruppe im
   * Protokoll.
   */
  /*
   * §307 Hier wird OHNE den Zwei-Minuten-Takt nachgesehen. Der Takt schützt
   * die Gruppenliste und die App der Eltern, die in der Bringzeit ständig
   * jemand öffnet. Die Übersicht öffnet die Leitung ein paar Mal am Tag —
   * und sie soll dann den Stand von JETZT sehen, nicht den von vor
   * anderthalb Minuten: Auf dieser Seite steht, wie viele Kinder nicht
   * erschienen sind.
   */
  await nichtErschienenPruefen(k.customerId, getAppOrigin(req), new Date(), { ohneTakt: true }).catch(fehler => {
    console.error('[kita] „Nicht erschienen" konnte nicht geprüft werden:', fehler)
  })
  const gruppen = []
  for (const e of einheiten) {
    const liste = await tageslisteLaden(
      e.id, tag, await fehlendFuerListe(k.customerId, e.locationId))
    gruppen.push({ ...e, zahlen: liste.zahlen, bestaetigt: liste.bestaetigt })
  }

  const zugehoerig = kinder.length ? await prisma.kindGruppe.findMany({
    where: { kindId: { in: kinder.map(x => x.id) } },
    select: { kindId: true, unitId: true, von: true, bis: true },
  }) : []
  const bekannt = new Set(einheiten.map(e => e.id))
  const ohneGruppe = kinder.filter(x => {
    const g = gruppeAm(zugehoerig.filter(z => z.kindId === x.id), tag)
    // Auch eine Gruppe, die es nicht mehr gibt, ist keine Gruppe.
    return !g || !bekannt.has(g)
    /*
     * §351 Ausdrücklich nur diese Felder. Seit das Geburtsdatum oben
     * mitgelesen wird (für die Geburtstage), gäbe ein durchgereichter
     * Datensatz es hier mit heraus — an einer Stelle, die nur einen Namen
     * zum Antippen braucht.
     */
  }).map(x => ({ id: x.id, vorname: x.vorname, nachname: x.nachname, locationId: x.locationId }))

  const wartend = kinder.length ? await prisma.kindKontakt.groupBy({
    by: ['kindId'],
    where: { customerId: k.customerId, status: 'gemeldet', kindId: { in: kinder.map(x => x.id) } },
    _count: { _all: true },
  }) : []
  const offeneEintragungen = kinder
    .map(x => ({
      id: x.id, vorname: x.vorname, nachname: x.nachname,
      anzahl: wartend.find(w => w.kindId === x.id)?._count._all ?? 0,
    }))
    .filter(x => x.anzahl > 0)

  // §360 Erklärungen der Eltern, die auf eine Entscheidung warten (siehe Kopf).
  const offeneErkl = await offeneErklaerungen(k.customerId, standorte, tag)
  await zugriffFesthalten(k, 'uebersicht')

  void taeglichAufraeumen(k.customerId, tag).catch(fehler => {
    console.error('[kita] Der tägliche Aufräumlauf ist gescheitert:', fehler)
  })

  const summe = {
    gesamt: 0, da: 0, gemeldet: 0, gegangen: 0, abgemeldet: 0, erwartet: 0, nichtErschienen: 0,
    abholungGemeldet: 0,
  }
  for (const g of gruppen) {
    summe.gesamt += g.zahlen.gesamt
    summe.da += g.zahlen.da
    summe.gemeldet += g.zahlen.gemeldet
    summe.gegangen += g.zahlen.gegangen
    summe.abgemeldet += g.zahlen.abgemeldet
    summe.erwartet += g.zahlen.erwartet
    summe.nichtErschienen += g.zahlen.nichtErschienen
    summe.abholungGemeldet += g.zahlen.abholungGemeldet
  }

  return NextResponse.json({
    tag, jetzt: uhrzeit,
    standorte: orte,
    gruppen,
    summe,
    ohneGruppe,
    offeneEintragungen,
    offeneErklaerungen: offeneErkl,
    /*
     * §351 Wer in den nächsten vierzehn Tagen Geburtstag hat — Tag und
     * Alter, nicht das Geburtsdatum. Nur für die Leitung (diese Übersicht
     * ist ihre); in den Terminen und vor anderen Eltern steht davon nichts.
     */
    geburtstage: geburtstageAb(kinder, tag, GEBURTSTAGE_LEITUNG_TAGE),
    // Wann zuletzt aufgeräumt wurde — leer oder alt ist ein Befund.
    aufgeraeumtAm: einstellung?.kitaAufgeraeumtAm ?? null,
  })
}
