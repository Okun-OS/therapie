'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Lock, RefreshCw, LogIn, LogOut, Phone, AlertTriangle, Check, Undo2,
  CalendarOff, Loader2, DoorOpen, ShieldAlert, Users, X, Clock, Smartphone, Footprints, Cake, CalendarDays, BriefcaseMedical,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { fehlertext } from '@/lib/kita/fehlertext'
import { useKitaAbruf } from '@/lib/kita/abruf'
import { INNEHALTEN_MS, STAND_ABFRAGE_SEKUNDEN, abfragefolge, ruhtNachAbruf } from '@/lib/kita/listenstand'
import {
  heimwegInWorten, heimweglage, heimwegliste, heimwegeZuerst, uhrzeitNach, type Heimwegart,
} from '@/lib/kita/heimweg'
import { geburtstagWann } from '@/lib/kita/geburtstag'
import { tagesteilnahmen, type Tagestermin } from '@/lib/kita/termine'
import { terminzeit } from './Terminliste'
import { Gruppeneinwilligungen } from './Gruppeneinwilligungen'
import { Verbandbuch, Vorfallformular } from './Verbandbuch'
import { ersteHilfeInWorten } from '@/lib/kita/vorfall'

/**
 * §302 Die Tagesliste einer Gruppe — für die Fachkraft am Telefon und für
 * die Leitung am Rechner.
 *
 * EINE Ansicht für beide, weil beide dieselbe Frage stellen: Wer ist da?
 * Der Unterschied liegt allein darin, WELCHE Gruppe sich öffnet — bei der
 * Fachkraft entscheidet das der Dienstplan (keine `unitId`), bei der Leitung
 * wählt sie selbst. Die Schnittstelle prüft beides; diese Datei zeigt nur.
 *
 * WARUM NICHT STÄNDIG NEU GELADEN WIRD
 * Jeder Abruf der Liste steht im Zugriffsprotokoll. Ein Bildschirm, der
 * alle dreißig Sekunden nachlädt, schriebe am Tag tausend Zeilen, in denen
 * der eine Abruf untergeht, auf den es ankäme. Geladen wird beim Öffnen,
 * nach jeder eigenen Buchung, beim Zurückkehren in die App und auf
 * Knopfdruck — und oben steht, von wann der Stand ist.
 *
 * §359 … UND WIE SIE TROTZDEM VON EINER ÄNDERUNG ERFÄHRT
 * Alle halbe Minute fragt die offene Liste, ob sich etwas geändert hat — nach
 * dem STAND, nicht nach der Liste (`lib/kita/listenstand.ts`). Diese Abfrage
 * nennt kein Kind und steht in keinem Protokoll. Erst wenn der Stand ein
 * anderer ist, lädt die Liste neu, und dieser Abruf steht im Protokoll wie
 * jeder andere.
 */

/**
 * §306 `gemeldet`: Die Eltern haben „ist da" getippt, eine Fachkraft hat es
 * noch nicht bestätigt. Das Kind zählt NICHT als da — die Aufsichtspflicht
 * beginnt, wenn jemand aus der Gruppe das Kind gesehen hat.
 */
type Stand = 'da' | 'gemeldet' | 'gegangen' | 'abgemeldet' | 'erwartet'

interface Listenkind {
  id: string
  vorname: string
  nachname: string
  stand: Stand
  vereinbart: boolean
  betreuung: { von: string; bis: string } | null
  aufenthalte: {
    id: string; kommen: string; gehen: string | null; abgeholtVon: string | null
    /** `false`: von den Eltern gemeldet, von niemandem aus der Gruppe bestätigt. */
    bestaetigt: boolean
    /** fachkraft | eltern | tuer — §312 „tuer": am Türschild gemeldet. */
    kommenQuelle?: string
  }[]
  abgemeldet: { id: string; von: string; bis: string; grund: string | null } | null
  hinweis: string | null
  /** §307 Erwartet, nicht abgemeldet, und die Karenz ist um — mit der Antwort der Eltern. */
  nichtErschienen: { seit: string; antwort: 'spaeter' | 'abgemeldet' | null } | null
  /**
   * §310 Eltern haben „ist weg" gemeldet; die Gruppe hat die Abholung noch
   * nicht bestätigt. Das Kind zählt weiter als da.
   */
  abholungGemeldet: { um: string; von: string | null; kontaktId: string | null; darf: boolean } | null
  abholer: { id: string; name: string; verhaeltnis: string | null; sorgeberechtigt: boolean }[]
  /** §351 Für HEUTE fest vereinbart: geht zu dieser Uhrzeit allein oder wird abgeholt. */
  heimweg: { um: string; art: Heimwegart; hinweis: string | null } | null
  /** §351 Hat heute Geburtstag — und wird so alt. */
  geburtstag: { wird: number } | null
  /** §353 Woran das Kind HEUTE teilnimmt — die Termine mit Liste, auf der es steht. */
  termine?: Tagestermin[]
  /** §396 Steht heute etwas im Verbandbuch, oder ist noch offen, dass die Eltern es erfahren? Nur dass — kein Inhalt. */
  ersteHilfe?: { um: string | null; offen: boolean } | null
}

/** §353 Ein Termin von heute an einem Kind, in einer Zeile: „Schach-AG, 14:00–15:00 Uhr, Turnhalle". */
const terminInWorten = (t: Tagestermin) => `${t.titel}, ${terminzeit(t)}${t.ort ? `, ${t.ort}` : ''}`

/** §353 Steht das Kind heute für einen Termin an? Wer abgemeldet oder schon gegangen ist, geht nirgends mehr hin. */
const hatTerminHeute = (k: Listenkind) =>
  (k.termine?.length ?? 0) > 0 && k.stand !== 'abgemeldet' && k.stand !== 'gegangen'

interface Liste {
  gruppe: { id: string; name: string }
  /** §383 `geraet`: am Gruppengerät — die Gruppe hat das Gerät gesagt, nicht der Dienstplan. */
  weg: 'dienst' | 'notausgang' | 'leitung' | 'geraet'
  tag: string
  jetzt: string
  kinder: Listenkind[]
  zahlen: {
    gesamt: number; da: number; gemeldet: number; gegangen: number
    abgemeldet: number; erwartet: number; nichtErschienen: number
    abholungGemeldet: number
  }
  bestaetigt: { uhrzeit: string; anwesend: number } | null
  /** §328 Führt der Träger Felder, die auch die Gruppe sieht? */
  mitAngaben?: boolean
  /** §351 Führt der Träger feste Heimwege? Dann sagt das Blatt auch, wenn für heute KEINER eingetragen ist. */
  mitHeimweg?: boolean
  /** §369 Gibt es ein Thema, zu dem die Gruppe sieht, ob eingewilligt ist? Nur OB — der Stand kommt mit dem Öffnen. */
  mitEinwilligungen?: boolean
  /** §351 Geburtstage dieser Gruppe, heute und in den nächsten Tagen. */
  geburtstage?: { kindId: string; vorname: string; nachname: string; tag: string; wird: number; inTagen: number }[]
  /** §359 Das Siegel über diesen Inhalt — damit fragt die Liste, ob sich etwas geändert hat. */
  stand?: string
}

interface Zu {
  text: string
  grund?: string
  notausgangMoeglich: boolean
}

interface Kontakt {
  id: string; name: string | null; verhaeltnis: string | null; telefon: string | null
  sorgeberechtigt: boolean; notfallkontakt: boolean; darfHeuteAbholen: boolean
}

const datumKurz = (iso: string) => {
  const [j, m, t] = iso.split('-')
  return t && m ? `${t}.${m}.${j}` : iso
}
const tagPlus = (tag: string, n: number) =>
  new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

/** §351 So viele Zeilen zeigt „Wer geht wann", bevor jemand „alle" antippt. */
const HEIMWEGE_ZUERST = 5

/**
 * Die Reihenfolge der Abschnitte — das, was Handeln verlangt, steht oben.
 *
 * Zuoberst, was auf die Fachkraft WARTET: eine Meldung der Eltern, die sie
 * bestätigen muss, und ein Kind, das längst da sein sollte. Beides ist
 * dringender als die Frage, wer noch kommt.
 */
const ABSCHNITTE: {
  kennung: string; titel: string; dringend?: boolean
  passt: (k: Listenkind) => boolean
}[] = [
  { kennung: 'gemeldet', titel: 'Von den Eltern gemeldet', dringend: true,
    passt: k => k.stand === 'gemeldet' },
  // §310 Die Abholung ist gemeldet — das Kind zählt noch als da, bis jemand bestätigt.
  { kennung: 'abholung', titel: 'Abholung gemeldet', dringend: true,
    passt: k => k.stand === 'da' && !!k.abholungGemeldet },
  { kennung: 'nicht-erschienen', titel: 'Nicht erschienen', dringend: true,
    passt: k => k.stand === 'erwartet' && !!k.nichtErschienen },
  { kennung: 'erwartet', titel: 'Noch nicht da',
    passt: k => k.stand === 'erwartet' && k.vereinbart && !k.nichtErschienen },
  { kennung: 'da', titel: 'Da', passt: k => k.stand === 'da' && !k.abholungGemeldet },
  { kennung: 'abgemeldet', titel: 'Abgemeldet', passt: k => k.stand === 'abgemeldet' },
  { kennung: 'gegangen', titel: 'Gegangen', passt: k => k.stand === 'gegangen' },
]

export function Gruppenliste({ unitId, onAenderung }: {
  /** Leitung: die Gruppe. Fachkraft: leer — der Dienstplan bestimmt sie. */
  unitId?: string
  /** Die Übersicht der Leitung zählt mit und will wissen, wenn sich etwas ändert. */
  onAenderung?: () => void
}) {
  // §383 Am Gruppengerät fragt die Liste über das Gerät, überall sonst wie bisher (`lib/kita/abruf.ts`).
  const abruf = useKitaAbruf()
  const [liste, setListe] = useState<Liste | null>(null)
  const [zu, setZu] = useState<Zu | null>(null)
  const [fehler, setFehler] = useState('')
  const [laedt, setLaedt] = useState(true)
  /** Hat die Fachkraft den Notausgang ausdrücklich gewählt? Gilt dann für alles Weitere. */
  const [notausgang, setNotausgang] = useState(false)
  const [gewaehlt, setGewaehlt] = useState<string | null>(null)
  const [arbeitet, setArbeitet] = useState(false)
  const [meldung, setMeldung] = useState('')
  /*
   * §351 DIE UHR ZWISCHEN ZWEI ABRUFEN
   * Die Liste lädt nicht ständig nach (siehe oben). Für „wer geht JETZT"
   * reicht der Stand des letzten Abrufs aber nicht: Die Zeile von 15 Uhr
   * muss um 15 Uhr aufleuchten, auch wenn seit halb drei niemand etwas
   * gebucht hat. Deshalb merkt sich die Liste, WANN sie geladen wurde, und
   * rechnet die vergangene Zeit auf die Uhrzeit des Servers (`uhrzeitNach`)
   * — ohne Abruf, also ohne Zeile im Zugriffsprotokoll. Der Takt unten
   * zeichnet nur neu.
   */
  const [geladenUm, setGeladenUm] = useState(0)
  const [, setTakt] = useState(0)
  const [alleWege, setAlleWege] = useState(false)
  useEffect(() => {
    const takt = setInterval(() => setTakt(n => n + 1), 20000)
    return () => clearInterval(takt)
  }, [])
  const notausgangRef = useRef(false)
  notausgangRef.current = notausgang
  /** §359 Der Stand der Liste auf dem Bildschirm — für die Abfrage unten und für die Frage, ob ein Abruf etwas geändert hat. */
  const standRef = useRef<string | null>(null)
  standRef.current = liste?.stand ?? null
  /*
   * §359 EINEN AUGENBLICK INNEHALTEN
   * Ändert sich die Liste, ohne dass jemand getippt hat, nehmen ihre Knöpfe
   * kurz keinen Tipp an (`INNEHALTEN_MS` erklärt, warum). Das beginnt MIT der
   * neuen Liste, nicht schon, während sie geholt wird: Ein Abruf, der im
   * Funkloch hängt, darf niemanden am Buchen hindern.
   *
   * Dasselbe gilt, wenn sich die Liste von selbst SCHLIESST (ausgestempelt,
   * der Dienst ist zu Ende): Wo eben das erste Kind mit seinem „Kommt" stand,
   * steht dann der Knopf zum Notausgang — und ein Tipp darauf öffnete die
   * Liste wieder und schriebe „Notausgang" ins Zugriffsprotokoll, ohne dass
   * es jemand wollte. In der ersten Fassung ruhten nur die Knöpfe der Liste;
   * gesehen an zwei Bildern nebeneinander, von keiner Prüfung.
   */
  const [haeltInne, setHaeltInne] = useState(false)
  const innehaltenBis = useRef<ReturnType<typeof setTimeout> | null>(null)
  const innehalten = useCallback(() => {
    setHaeltInne(true)
    if (innehaltenBis.current) clearTimeout(innehaltenBis.current)
    innehaltenBis.current = setTimeout(() => setHaeltInne(false), INNEHALTEN_MS)
  }, [])
  useEffect(() => () => { if (innehaltenBis.current) clearTimeout(innehaltenBis.current) }, [])
  /*
   * §359 WELCHE ANTWORT GILT
   * Seit die Liste von selbst nachlädt, können zwei Abrufe zugleich unterwegs
   * sein: der von selbst, und der nach einer Buchung, die im selben Augenblick
   * getippt wurde. Vorher schrieb jede Antwort auf den Bildschirm, in der
   * Reihenfolge ihres Eintreffens. Käme die ÄLTERE zuletzt, stünde die Liste
   * von VOR der Buchung da — „Mia ist noch nicht da", obwohl sie eben
   * eingetragen wurde —, und wer das sieht, bucht noch einmal. Deshalb
   * zählen die Abrufe mit: Eine Antwort, die von einer später gestellten
   * Frage schon überholt ist, wird nicht mehr angewandt.
   */
  const gefragt = useRef(0)
  const angewandt = useRef(0)
  /** §359 Wie viele Abrufe der Liste gerade unterwegs sind. Solange einer läuft, fragt niemand nach dem Stand (unten). */
  const offeneAbrufe = useRef(0)

  /*
   * §383 `vonSelbst`: Niemand hat getippt — die Seite ist nur wieder sichtbar
   * geworden. Am Gruppengerät verlängert so ein Abruf das Entsperren nicht
   * (`lib/kita/abruf.ts`); überall sonst ist er wie jeder andere.
   */
  const laden = useCallback(async (mitNotausgang = notausgangRef.current, vonSelbst = false) => {
    const nummer = ++gefragt.current
    offeneAbrufe.current++
    setLaedt(true)
    setFehler('')
    try {
      const frage = new URLSearchParams()
      if (unitId) frage.set('unitId', unitId)
      if (mitNotausgang) frage.set('notausgang', '1')
      const r = await abruf(`/api/kita/gruppe?${frage}`, undefined, { vonSelbst })
      const d = await r.json().catch(() => ({}))
      if (nummer < angewandt.current) return
      angewandt.current = nummer
      if (r.ok) {
        if (ruhtNachAbruf(vonSelbst, standRef.current, d.stand)) innehalten()
        setListe(d)
        setGeladenUm(Date.now())
        setZu(null)
      } else if (r.status === 403 && d.grund) {
        if (ruhtNachAbruf(vonSelbst, standRef.current, undefined)) innehalten()
        setListe(null)
        setZu({ text: d.error, grund: d.grund, notausgangMoeglich: !!d.notausgangMoeglich })
      } else {
        setListe(null)
        setZu(null)
        setFehler(fehlertext(d, 'Die Liste konnte nicht geladen werden.'))
      }
    } catch {
      if (nummer >= angewandt.current) setFehler('Keine Verbindung. Die Liste konnte nicht geladen werden.')
    } finally {
      offeneAbrufe.current--
      // Das Rädchen steht erst, wenn der JÜNGSTE Abruf zurück ist.
      if (nummer === gefragt.current) setLaedt(false)
    }
  }, [unitId, abruf, innehalten])

  useEffect(() => { void laden() }, [laden])

  // Zurück in der App: Der Stand von vorhin gilt nicht mehr.
  useEffect(() => {
    const sichtbar = () => { if (document.visibilityState === 'visible') void laden(undefined, true) }
    document.addEventListener('visibilitychange', sichtbar)
    return () => document.removeEventListener('visibilitychange', sichtbar)
  }, [laden])

  /*
   * §359 DIE ABFRAGE ZWISCHEN ZWEI ABRUFEN
   * Solange eine Liste dasteht und die Seite zu sehen ist, fragt sie alle
   * halbe Minute nach dem Stand. Was daraus folgt, sagt `abfragefolge` —
   * meistens nichts.
   *
   * WANN NICHT GEFRAGT WIRD
   *   - ohne Liste (geschlossen, noch am Laden): Da gibt es nichts zu
   *     vergleichen. Eine geschlossene Liste öffnet sich nicht von selbst.
   *   - im Hintergrund: Wer zurückkommt, bekommt ohnehin die ganze Liste
   *     (oben, `sichtbar`).
   *   - während eine Buchung unterwegs ist: Sie lädt danach selbst neu.
   *   - während die Liste selbst gerade geholt wird: Ihre Antwort bringt den
   *     Stand mit. Das ist der Augenblick des Aufweckens — der Abruf läuft
   *     an, und der Takt, der im Hintergrund geruht hat, gleich mit. Ginge
   *     die Abfrage dann mit dem ALTEN Stand hinaus, fände sie einen
   *     Unterschied, und die Liste würde ein zweites Mal geholt: eine Zeile
   *     im Protokoll, hinter der nichts Neues steht.
   *
   * WANN EINE ANTWORT VERFÄLLT
   * Wurde inzwischen neu geladen oder gebucht, gehört die Antwort zu einem
   * Stand von vorhin. Sie mit dem von jetzt zu vergleichen, hieße einen
   * Unterschied sehen, den es nicht gibt — und ein Abruf mehr stünde im
   * Protokoll, hinter dem nichts Neues steht.
   *
   * `vonSelbst`: Am Gruppengerät verlängert die Abfrage das Entsperren nicht.
   * Der Server hält das auch ohne dieses Kennzeichen so (`GERAETEWEGE`,
   * `still`); die Seite braucht es trotzdem, damit sie nicht mit einer Frist
   * rechnet, die der Server nicht kennt (`Gruppengeraet.tsx`, `abruf`).
   */
  const arbeitetRef = useRef(false)
  arbeitetRef.current = arbeitet
  // Die Übersicht der Leitung reicht bei jedem Zeichnen eine neue Funktion herein — der Takt soll davon nicht neu anlaufen.
  const onAenderungRef = useRef(onAenderung)
  onAenderungRef.current = onAenderung
  useEffect(() => {
    let abgebaut = false
    let unterwegs = false
    const fragen = async () => {
      const gezeigt = standRef.current
      if (!gezeigt || unterwegs || offeneAbrufe.current > 0 || arbeitetRef.current || document.visibilityState !== 'visible') return
      const nummer = gefragt.current
      unterwegs = true
      try {
        const frage = new URLSearchParams()
        if (unitId) frage.set('unitId', unitId)
        if (notausgangRef.current) frage.set('notausgang', '1')
        const r = await abruf(`/api/kita/gruppe/stand?${frage}`, undefined, { vonSelbst: true })
        const d = await r.json().catch(() => ({})) as { stand?: unknown }
        if (abgebaut || nummer !== gefragt.current || arbeitetRef.current) return
        if (abfragefolge(gezeigt, r.status, d.stand) === 'laden') {
          await laden(undefined, true)
          onAenderungRef.current?.()
        }
      } catch {
        // Ohne Netz bleibt die Liste stehen; die nächste Abfrage versucht es wieder.
      } finally {
        unterwegs = false
      }
    }
    const takt = setInterval(() => void fragen(), STAND_ABFRAGE_SEKUNDEN * 1000)
    return () => { abgebaut = true; clearInterval(takt) }
  }, [abruf, unitId, laden])

  const senden = async (
    pfad: string, methode: 'POST' | 'DELETE', daten?: Record<string, unknown>,
  ): Promise<{ ok: boolean; body: Record<string, unknown> }> => {
    setArbeitet(true)
    setMeldung('')
    try {
      const r = await abruf(pfad, {
        method: methode,
        headers: { 'Content-Type': 'application/json' },
        body: daten ? JSON.stringify({ ...daten, ...(notausgang ? { notausgang: true } : {}) }) : undefined,
      })
      const body = await r.json().catch(() => ({}))
      if (!r.ok) setMeldung(fehlertext(body, 'Das hat nicht geklappt.'))
      await laden()
      onAenderung?.()
      return { ok: r.ok, body }
    } catch {
      setMeldung('Keine Verbindung — nichts wurde gebucht.')
      return { ok: false, body: {} }
    } finally {
      setArbeitet(false)
    }
  }

  // ── Geschlossen ──────────────────────────────────────────────────────────
  if (zu) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" data-kita="zu">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
            <Lock size={18} className="text-gray-500" />
          </div>
          <div>
            <p className="font-bold text-navy">Die Gruppenliste ist geschlossen</p>
            <p className="text-sm text-gray-600 mt-1" data-kita="grund">{zu.text}</p>
          </div>
        </div>

        {zu.grund === 'nicht_eingestempelt' && (
          <a href="/employee/time-tracking"
            className="flex items-center justify-center gap-2 h-12 rounded-xl bg-brand text-navy font-semibold text-sm">
            Zur Stempeluhr
          </a>
        )}

        {zu.notausgangMoeglich && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-2.5">
            <p className="text-xs text-amber-900 flex items-start gap-2">
              <ShieldAlert size={14} className="shrink-0 mt-0.5" />
              <span>
                <strong>Notausgang.</strong> Wenn du im Dienst bist und nicht einstempeln
                konntest, kannst du die Liste trotzdem öffnen. Das wird im Zugriffsprotokoll
                eigens vermerkt.
              </span>
            </p>
            <button
              data-kita="notausgang" disabled={haeltInne}
              onClick={() => { setNotausgang(true); void laden(true) }}
              className="w-full h-11 rounded-xl border border-amber-300 bg-white text-amber-900 font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <DoorOpen size={16} /> Trotzdem öffnen
            </button>
          </div>
        )}

        <button onClick={() => void laden()} className="text-xs text-gray-400 flex items-center gap-1.5 mx-auto">
          <RefreshCw size={12} className={laedt ? 'animate-spin' : ''} /> Erneut prüfen
        </button>
      </div>
    )
  }

  if (!liste) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 text-center text-sm text-gray-500">
        {laedt
          ? <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Liste wird geladen …</span>
          : fehler || 'Keine Liste.'}
      </div>
    )
  }

  const kind = liste.kinder.find(k => k.id === gewaehlt) ?? null
  const ohneTag = liste.kinder.filter(k =>
    k.stand === 'erwartet' && !k.vereinbart && !k.nichtErschienen)
  // Was erst geklärt sein muss, bevor sich durchzählen lässt: gemeldete
  // Ankünfte (ein Kopf mehr im Raum als auf dem Bildschirm) und gemeldete
  // Abholungen (einer weniger).
  const offeneAnkuenfte = liste.zahlen.gemeldet
  // §392 Wartet eine Meldung vom Chip, stimmt „von den Eltern" nicht mehr für alle — dann steht nur „gemeldet" da.
  const vonWem = liste.kinder.some(k => k.stand === 'gemeldet' && k.aufenthalte.find(a => !a.gehen)?.kommenQuelle === 'chip')
    ? '' : 'von den Eltern '
  const offeneAbholungen = liste.zahlen.abholungGemeldet
  const offeneMeldungen = offeneAnkuenfte + offeneAbholungen
  const buche = (kindId: string, aktion: string) =>
    senden('/api/kita/aufenthalt', 'POST', { kindId, aktion })
  // §351 Die Uhrzeit im Betrieb, jetzt: der Stand des Servers plus die Zeit seit dem Abruf.
  const jetzt = uhrzeitNach(liste.jetzt, (Date.now() - geladenUm) / 60000)
  const wege = heimwegliste(liste.kinder, jetzt)
  /*
   * Zuerst nur, was noch aussteht — und davon alles, was JETZT fällig ist,
   * auch wenn es mehr als fünf sind. Ein fälliges Kind hinter „alle zeigen"
   * wäre genau das eine, das vergessen wird.
   */
  const faellige = wege.filter(w => w.lage === 'jetzt')
  const wegeGezeigt = alleWege ? wege : heimwegeZuerst(wege, HEIMWEGE_ZUERST)
  // §353 Wer von dieser Gruppe heute an einem Termin mit Liste teilnimmt — je Termin eine Zeile.
  const teilnahmen = tagesteilnahmen(liste.kinder)
  const kommen = (kindId: string) => buche(kindId, 'kommen')
  const ablehnen = (kindId: string) => buche(kindId, 'ablehnen')

  return (
    <div className="space-y-3" data-kita="liste">
      <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-bold text-navy text-lg truncate" data-kita="gruppenname">{liste.gruppe.name}</p>
            <p className="text-xs text-gray-500">
              {datumKurz(liste.tag)} · Stand {liste.jetzt}
            </p>
          </div>
          <button
            onClick={() => void laden()} aria-label="Liste neu laden"
            className="w-10 h-10 rounded-xl border border-gray-200 flex items-center justify-center text-gray-500"
          >
            <RefreshCw size={16} className={laedt ? 'animate-spin' : ''} />
          </button>
        </div>

        {liste.weg === 'notausgang' && (
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 flex items-start gap-2">
            <ShieldAlert size={14} className="shrink-0 mt-0.5" />
            Geöffnet über den Notausgang, ohne eingestempelt zu sein. Das ist im
            Zugriffsprotokoll vermerkt.
          </p>
        )}

        {(liste.geburtstage?.length ?? 0) > 0 && (
          <p className="text-xs text-teal-900 bg-teal-50 border border-teal-100 rounded-xl px-3 py-2 flex items-start gap-2"
            data-kita="geburtstage">
            <Cake size={14} className="shrink-0 mt-0.5" />
            <span>
              <span className="font-semibold">Geburtstag</span>{' — '}
              {liste.geburtstage!.map(g => `${geburtstagWann(g)}: ${g.vorname} ${g.nachname} (wird ${g.wird})`).join(' · ')}
            </span>
          </p>
        )}

        {/*
          §353 „Wer geht heute wohin": die Termine mit Liste, die heute stattfinden, je mit den Kindern DIESER
          Gruppe. Oben, bei dem, was den Tag betrifft — die Gruppe soll um zwei nicht erst zwölf Zeilen
          durchsehen, um zu wissen, wen sie in die Turnhalle schickt. Wer abgemeldet oder schon gegangen ist,
          steht nicht bei den Namen, aber die Zahl steht dabei (`tagesteilnahmen`).
        */}
        {teilnahmen.length > 0 && (
          <div className="text-xs text-violet-900 bg-violet-50 border border-violet-100 rounded-xl px-3 py-2 flex items-start gap-2"
            data-kita="teilnahmen">
            <CalendarDays size={14} className="shrink-0 mt-0.5" />
            <ul className="min-w-0 space-y-1">
              {teilnahmen.map(t => (
                <li key={t.id} className="break-words" data-teilnahme-termin={t.id}>
                  <span className="font-semibold">{terminInWorten(t)}</span>{' — '}
                  {t.kinder.length > 0
                    ? t.kinder.map(k => `${k.vorname} ${k.nachname}`).join(', ')
                    : 'heute niemand aus dieser Gruppe'}
                  {t.nichtDa > 0 && (
                    <span className="text-violet-700" data-kita="teilnahme-nicht-da">
                      {' '}({t.nichtDa === 1 ? '1 Kind von der Liste ist' : `${t.nichtDa} Kinder von der Liste sind`} heute nicht da)
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            ['da', liste.zahlen.da, 'da', 'text-teal-700 bg-teal-50'],
            ['erwartet', liste.zahlen.erwartet, 'fehlen noch', 'text-navy bg-gray-50'],
            ['abgemeldet', liste.zahlen.abgemeldet, 'abgemeldet', 'text-gray-600 bg-gray-50'],
            ['gegangen', liste.zahlen.gegangen, 'gegangen', 'text-gray-600 bg-gray-50'],
          ].map(([kennung, zahl, text, farbe]) => (
            <div key={kennung} className={`rounded-xl py-2 ${farbe}`}>
              <p className="text-xl font-bold tabular-nums" data-kita={`zahl-${kennung}`}>{zahl}</p>
              <p className="text-[11px]">{text}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="secondary" className="flex-1 h-11" disabled={arbeitet || haeltInne || offeneMeldungen > 0}
            data-kita="bestaetigen"
            onClick={() => senden('/api/kita/gruppe/bestaetigen', 'POST', {
              anwesend: liste.zahlen.da, ...(unitId ? { unitId } : {}),
            })}
          >
            <Check size={16} /> {liste.zahlen.da} {liste.zahlen.da === 1 ? 'Kind' : 'Kinder'} durchgezählt
          </Button>
        </div>
        {offeneMeldungen > 0 && (
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 -mt-1 flex items-start gap-2"
            data-kita="erst-klaeren">
            <Smartphone size={14} className="shrink-0 mt-0.5" />
            <span>
              {[
                offeneAnkuenfte === 1 ? `Ein Kind ist ${vonWem}gemeldet und noch nicht bestätigt.`
                  : offeneAnkuenfte > 1 ? `${offeneAnkuenfte} Kinder sind ${vonWem}gemeldet und noch nicht bestätigt.` : null,
                offeneAbholungen === 1 ? 'Für ein Kind ist die Abholung gemeldet und noch nicht bestätigt.'
                  : offeneAbholungen > 1 ? `Für ${offeneAbholungen} Kinder ist die Abholung gemeldet und noch nicht bestätigt.` : null,
              ].filter(Boolean).join(' ')}
              {' '}Erst klären, dann durchzählen — sonst geht die Zahl nicht auf.
            </span>
          </p>
        )}
        <p className="text-[11px] text-gray-400 -mt-1" data-kita="zuletzt-bestaetigt">
          {liste.bestaetigt
            ? `Zuletzt bestätigt um ${liste.bestaetigt.uhrzeit} mit ${liste.bestaetigt.anwesend} ${liste.bestaetigt.anwesend === 1 ? 'Kind' : 'Kindern'}.`
            : 'Heute noch nicht durchgezählt. Köpfe zählen, mit der Zahl vergleichen, bestätigen.'}
        </p>

        {meldung && !gewaehlt && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="meldung">
            {meldung}
          </p>
        )}
      </div>

      {/* §369 Ein Knopf, kein Abschnitt: Der Stand lädt erst beim Öffnen — und jedes Öffnen steht im Zugriffsprotokoll. */}
      {liste.mitEinwilligungen && <Gruppeneinwilligungen unitId={unitId} weg={liste.weg} />}

      {/*
        §396 Das Verbandbuch — auch ein Knopf: Was festgehalten ist, ist Gesundheit, und es lädt erst beim Öffnen.
        Auf dem Knopf steht nur, bei wie vielen Kindern heute etwas festgehalten ist; das weiß die Liste schon
        (`ersteHilfe` je Kind). Je Gruppe und Weg neu eingehängt, wie die Einwilligungen (§369, §5).
      */}
      <Verbandbuch key={`${unitId ?? ''}:${liste.weg}`} unitId={unitId} notausgang={notausgang} kinder={liste.kinder}
        onAenderung={() => { void laden(); onAenderung?.() }} />

      {liste.kinder.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 text-center text-sm text-gray-500">
          <Users size={22} className="mx-auto text-gray-300 mb-2" />
          Dieser Gruppe ist heute kein Kind zugeordnet.
        </div>
      )}

      {/*
        §351 „Wer geht wann": die festen Heimwege von heute, nach Uhrzeit.
        Fällig ist eine Zeile, sobald ihre Uhrzeit erreicht UND das Kind noch
        da ist — nur dann gibt es etwas zu tun.
      */}
      {wege.length > 0 && (
        <div data-kita="heimwege" data-faellig={faellige.length}>
          <p className={`text-xs font-semibold uppercase tracking-wide px-1 mb-1.5 ${faellige.length > 0 ? 'text-amber-800' : 'text-gray-500'}`}>
            Wer geht wann · {wege.length}
          </p>
          <div className={`bg-white rounded-2xl border divide-y overflow-hidden ${faellige.length > 0 ? 'border-amber-200 divide-amber-100' : 'border-gray-100 divide-gray-100'}`}>
            {wegeGezeigt.map(w => (
              <button key={w.kindId} type="button" data-heimweg={w.kindId} data-lage={w.lage}
                onClick={() => { setMeldung(''); setGewaehlt(w.kindId) }}
                className={`w-full text-left pl-4 pr-3 py-2.5 flex items-start gap-3 ${w.lage === 'jetzt' ? 'bg-amber-50' : ''}`}>
                <span className={`tabular-nums font-bold w-12 shrink-0 ${w.lage === 'weg' ? 'text-gray-400' : 'text-navy'}`}>{w.um}</span>
                {/*
                  „Noch nicht da" und „gegangen" stehen UNTER dem Namen, nicht daneben. Daneben nahmen sie ihm am
                  Telefon den Platz: Der Name brach nach dem Vornamen um, in jeder Zeile. Rechts steht nur das eine
                  Wort, auf das es ankommt — „jetzt".
                */}
                <span className="min-w-0 flex-1">
                  <span className={`block font-semibold ${w.lage === 'weg' ? 'text-gray-400' : 'text-navy'}`}>{w.vorname} {w.nachname}</span>
                  <span className={`block text-xs ${w.lage === 'weg' ? 'text-gray-400' : 'text-gray-600'}`}>
                    {w.art === 'allein' ? 'geht allein' : 'wird abgeholt'}{w.hinweis ? ` · ${w.hinweis}` : ''}
                  </span>
                  {w.lage === 'kommt' && <span className="block text-[11px] text-gray-500">noch nicht da</span>}
                  {w.lage === 'weg' && (
                    <span className="text-[11px] text-gray-400 flex items-center gap-1"><Check size={11} /> gegangen</span>
                  )}
                </span>
                {w.lage === 'jetzt' && (
                  <span className="text-[11px] font-bold text-amber-900 bg-amber-200 rounded-md px-1.5 py-0.5 shrink-0">jetzt</span>
                )}
              </button>
            ))}
            {(alleWege || wegeGezeigt.length < wege.length) && (
              <button type="button" data-kita="heimwege-alle" onClick={() => setAlleWege(x => !x)}
                className="w-full text-center text-xs font-semibold text-gray-600 py-2.5">
                {alleWege ? 'Weniger zeigen' : `Alle ${wege.length} zeigen`}
              </button>
            )}
          </div>
        </div>
      )}

      {ABSCHNITTE.map(a => {
        const kinder = liste.kinder.filter(a.passt)
        if (kinder.length === 0) return null
        return (
          <Abschnitt key={a.kennung} kennung={a.kennung} dringend={a.dringend}
            titel={`${a.kennung === 'gemeldet' ? titelGemeldet(kinder) : a.titel} · ${kinder.length}`}>
            {kinder.map(k => (
              <Zeile
                key={k.id} kind={k} arbeitet={arbeitet || haeltInne} jetzt={jetzt}
                onOeffnen={() => { setMeldung(''); setGewaehlt(k.id) }}
                onKommen={() => kommen(k.id)}
                onAblehnen={() => ablehnen(k.id)}
                onAbgeholt={() => buche(k.id, 'abholung_bestaetigen')}
                onNochDa={() => buche(k.id, 'abholung_ablehnen')}
              />
            ))}
          </Abschnitt>
        )
      })}

      {ohneTag.length > 0 && (
        <Abschnitt kennung="ohne-tag" titel={`Heute kein Betreuungstag · ${ohneTag.length}`}>
          {ohneTag.map(k => (
            <Zeile
              key={k.id} kind={k} arbeitet={arbeitet || haeltInne} jetzt={jetzt}
              onOeffnen={() => { setMeldung(''); setGewaehlt(k.id) }}
              onKommen={() => kommen(k.id)}
              onAblehnen={() => ablehnen(k.id)}
              onAbgeholt={() => buche(k.id, 'abholung_bestaetigen')}
              onNochDa={() => buche(k.id, 'abholung_ablehnen')}
            />
          ))}
        </Abschnitt>
      )}

      <Kindblatt
        kind={kind} tag={liste.tag} leitung={liste.weg === 'leitung'}
        notausgang={notausgang} arbeitet={arbeitet || haeltInne} meldung={meldung} mitAngaben={!!liste?.mitAngaben}
        jetzt={jetzt} mitHeimweg={!!liste?.mitHeimweg}
        onSchliessen={() => { setGewaehlt(null); setMeldung('') }}
        senden={senden}
        neuLaden={async () => { await laden(); onAenderung?.() }}
      />
    </div>
  )
}

/**
 * §392 Die Überschrift über den Meldungen, die auf Bestätigung warten. Sie nennt, WER gemeldet hat — aber nur, wenn
 * es für alle darunter stimmt. In der ersten Fassung stand über zwei Kindern, die sich mit dem Chip gemeldet hatten,
 * „Von den Eltern gemeldet"; gesehen auf einem Bild, nicht in der Prüfung (die suchte den Text klein geschrieben,
 * und die Überschrift steht in Großbuchstaben da).
 */
function titelGemeldet(kinder: Listenkind[]): string {
  const vomChip = kinder.filter(k => k.aufenthalte.find(a => !a.gehen)?.kommenQuelle === 'chip').length
  return vomChip === 0 ? 'Von den Eltern gemeldet' : vomChip === kinder.length ? 'Mit dem Chip gemeldet' : 'Gemeldet'
}

function Abschnitt({ titel, kennung, dringend, children }: {
  titel: string; kennung: string; dringend?: boolean; children: React.ReactNode
}) {
  return (
    <div data-abschnitt={kennung}>
      <p className={`text-xs font-semibold uppercase tracking-wide px-1 mb-1.5 ${dringend ? 'text-amber-800' : 'text-gray-500'}`}>
        {titel}
      </p>
      <div className={`bg-white rounded-2xl border divide-y overflow-hidden ${dringend ? 'border-amber-200 divide-amber-100' : 'border-gray-100 divide-gray-100'}`}>
        {children}
      </div>
    </div>
  )
}

/** Was die Eltern auf „nicht erschienen" geantwortet haben — in den Worten der Gruppe. */
const ELTERNANTWORT: Record<string, string> = {
  spaeter: 'Eltern: kommen später',
  abgemeldet: 'Eltern: heute nicht da',
}

function unterzeile(k: Listenkind): string {
  const offen = k.aufenthalte.find(a => !a.gehen)
  if (k.stand === 'gemeldet' && offen) {
    // §312 Am Schild gemeldet ist ein schwaches Indiz, dass jemand wirklich
    // an der Tür stand — es steht dabei, bestätigen muss die Gruppe trotzdem.
    // §392 Ein Chip meldet wie ein Tipp der Eltern — aber gemeldet hat das Kind selbst.
    const wo = offen.kommenQuelle === 'tuer' ? 'an der Tür' : offen.kommenQuelle === 'chip' ? 'mit dem Chip' : 'von den Eltern'
    // §310 Den ganzen Tag nicht bestätigt, und jetzt ist auch die Abholung
    // gemeldet: Beides steht da — sonst sähe die Zeile aus wie am Morgen.
    return `um ${offen.kommen} ${wo} gemeldet — noch nicht bestätigt`
      + (k.abholungGemeldet ? ` · Abholung um ${k.abholungGemeldet.um} gemeldet` : '')
  }
  if (k.stand === 'da' && k.abholungGemeldet) {
    return `Abholung um ${k.abholungGemeldet.um} gemeldet`
      + (k.abholungGemeldet.von ? ` — von ${k.abholungGemeldet.von}` : '')
  }
  if (k.stand === 'erwartet' && k.nichtErschienen) {
    // Die Antwort der Eltern steht NICHT hier, sondern in einer eigenen
    // Zeile darunter (siehe `Zeile`).
    return `erwartet seit ${k.nichtErschienen.seit}, nicht abgemeldet`
  }
  if (k.stand === 'da' && offen) {
    return `seit ${offen.kommen}${k.betreuung ? ` · vereinbart bis ${k.betreuung.bis}` : ''}`
  }
  if (k.stand === 'gegangen') {
    const letzter = k.aufenthalte[k.aufenthalte.length - 1]
    return `${letzter.kommen}–${letzter.gehen}${letzter.abgeholtVon ? ` · abgeholt von ${letzter.abgeholtVon}` : ''}`
  }
  if (k.stand === 'abgemeldet' && k.abgemeldet) {
    return `bis ${datumKurz(k.abgemeldet.bis)}${k.abgemeldet.grund ? ` · ${k.abgemeldet.grund}` : ''}`
  }
  if (!k.vereinbart) return 'heute nicht vereinbart'
  return k.betreuung ? `vereinbart ${k.betreuung.von}–${k.betreuung.bis}` : 'noch nicht gekommen'
}

/**
 * §310 Wer die Abholung gemeldet hat, darf das Kind nicht (mehr) abholen —
 * widerrufen, nachdem die Meldung abgegeben war. Das steht in Rot da, und
 * „Abgeholt" gibt es dann nicht: An diese Person wird nicht übergeben.
 */
const NICHT_UEBERGEBEN = 'Wer gemeldet hat, darf heute NICHT abholen.'

function Zeile({ kind, arbeitet, jetzt, onOeffnen, onKommen, onAblehnen, onAbgeholt, onNochDa }: {
  kind: Listenkind; arbeitet: boolean
  /** §351 Die Uhrzeit im Betrieb — entscheidet, ob der Heimweg JETZT fällig ist. */
  jetzt: string
  onOeffnen: () => void; onKommen: () => void; onAblehnen: () => void
  onAbgeholt: () => void; onNochDa: () => void
}) {
  const abholung = kind.stand === 'da' && !!kind.abholungGemeldet
  const gesperrt = abholung && !kind.abholungGemeldet!.darf
  // Beide Arten von Meldungen der Eltern haben dieselbe Form: der Name ganz
  // zu lesen, darunter zwei Antworten.
  const gemeldet = kind.stand === 'gemeldet' || abholung
  const antwort = kind.stand === 'erwartet' && kind.nichtErschienen?.antwort
    ? ELTERNANTWORT[kind.nichtErschienen.antwort] : null
  /*
   * §351 Der Heimweg steht an der Zeile, solange er noch bevorsteht. Ist das
   * Kind gegangen oder für heute abgemeldet, gibt es nichts mehr zu tun —
   * die Zeile wäre nur noch Text.
   */
  const lage = kind.heimweg ? heimweglage(kind.heimweg.um, kind.stand, jetzt) : null
  const wegZeigen = !!kind.heimweg && lage !== 'weg' && lage !== 'entfaellt'
  /*
   * §306/§307 Zwei Zeilen, bei denen NICHTS abgeschnitten werden darf.
   *
   * Die erste Fassung behandelte sie wie jede andere: Name und Unterzeile
   * links, einzeilig und bei Platzmangel mit „…" gekürzt; die Knöpfe rechts.
   * Am Telefon hieß das: Neben „Nicht da" und „Ist da" blieb für den Namen
   * so wenig Platz, dass dort „Mia Elternbro…" stand — an der einen Stelle,
   * an der die Fachkraft wissen muss, WELCHES Kind sie bestätigt. Und die
   * Antwort der Eltern hing am Ende der Unterzeile und fiel als Erstes der
   * Kürzung zum Opfer: „erwartet seit 08:15, nicht abgemeldet…" — das
   * „kommen später" dahinter war gar nicht zu lesen.
   *
   * Aufgefallen auf dem Bildschirmfoto, nicht in der Prüfung: Die las den
   * Text der Seite, und der steht auch dann vollständig da, wenn die
   * Darstellung ihn abschneidet. Sie misst das seither.
   *
   * Deshalb: Bei einer Meldung der Eltern stehen die Knöpfe UNTER dem Namen,
   * und die Antwort der Eltern hat eine eigene Zeile.
   */
  const umbrechen = gemeldet || !!kind.nichtErschienen
  return (
    <div className={`pl-4 pr-2 py-2.5 ${gemeldet ? 'space-y-2' : 'flex items-center gap-2'}`}
      data-kind={kind.id} data-stand={kind.stand}
      data-nicht-erschienen={kind.nichtErschienen ? '1' : undefined}>
      <button onClick={onOeffnen} className={`min-w-0 text-left py-1 ${gemeldet ? 'block w-full' : 'flex-1'}`}>
        <p className={`font-semibold text-navy ${umbrechen ? '' : 'truncate'}`} data-kita="kindname">
          {kind.vorname} {kind.nachname}
        </p>
        <p className={`text-xs text-gray-500 ${umbrechen ? '' : 'truncate'}`}>{unterzeile(kind)}</p>
        {wegZeigen && (
          <p className={`text-xs mt-0.5 flex items-center gap-1 ${lage === 'jetzt' ? 'font-semibold text-amber-900' : 'text-gray-600'}`}
            data-kita="heimweg" data-lage={lage ?? undefined}>
            <Footprints size={12} className="shrink-0" />
            <span>{heimwegInWorten(kind.heimweg!)}{lage === 'jetzt' ? ' — jetzt' : ''}</span>
          </p>
        )}
        {/*
          §353 Wohin das Kind heute geht. Die Zeile BRICHT UM, wie der Heimweg darüber — sie wird nicht mit drei
          Punkten abgeschnitten wie Name und Unterzeile. Vorher stand hier `truncate`: Am Telefon wäre aus
          „Schach-AG, 14:00–15:00 Uhr, Turnhalle" ein „Schach-AG, 14:00–15…" geworden, und gerade Zeit und Ort
          sind das, was die Gruppe von dieser Zeile braucht.
        */}
        {hatTerminHeute(kind) && (
          <p className="text-xs text-violet-800 mt-0.5 flex items-start gap-1" data-kita="teilnahme">
            <CalendarDays size={12} className="shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{kind.termine!.map(terminInWorten).join(' · ')}</span>
          </p>
        )}
        {kind.geburtstag && (
          <p className="text-xs font-semibold text-teal-800 mt-0.5 flex items-center gap-1" data-kita="geburtstag">
            <Cake size={12} className="shrink-0" />
            <span>Hat heute Geburtstag — wird {kind.geburtstag.wird}</span>
          </p>
        )}
        {/*
          §396 DASS heute Erste Hilfe geleistet wurde — damit die Kollegin vom Nachmittag es an der Zeile sieht,
          ohne etwas zu öffnen. Was geschah, steht hier nicht; das steht im Verbandbuch, hinter seinem Knopf.
        */}
        {kind.ersteHilfe && (
          <p className={`text-xs mt-0.5 flex items-start gap-1 ${kind.ersteHilfe.offen ? 'font-semibold text-amber-900' : 'text-gray-600'}`}
            data-kita="erste-hilfe" data-offen={kind.ersteHilfe.offen ? '1' : undefined}>
            <BriefcaseMedical size={12} className="shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{ersteHilfeInWorten(kind.ersteHilfe)}</span>
          </p>
        )}
        {antwort && (
          <p className="text-xs font-semibold text-amber-900 mt-0.5" data-kita="elternantwort">{antwort}</p>
        )}
        {gesperrt && (
          <p className="text-xs font-semibold text-red-700 mt-0.5 flex items-start gap-1" data-kita="nicht-uebergeben">
            <AlertTriangle size={12} className="shrink-0 mt-0.5" />
            <span>{NICHT_UEBERGEBEN}</span>
          </p>
        )}
        {kind.hinweis && (
          <p className="text-xs text-amber-800 mt-0.5 flex items-start gap-1">
            <AlertTriangle size={12} className="shrink-0 mt-0.5" />
            <span className="line-clamp-2">{kind.hinweis}</span>
          </p>
        )}
      </button>
      {gesperrt ? (
        // Nur die eine Antwort, die immer stimmt. Holt jemand anderes ab,
        // öffnet ein Tipp auf den Namen das Blatt mit denen, die es dürfen.
        <div className="pr-2">
          <button
            onClick={onNochDa} disabled={arbeitet} data-kita="abholung-ablehnen"
            aria-label={`${kind.vorname} ist noch da`}
            className="w-full h-11 rounded-xl border border-gray-300 bg-white text-gray-700 text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <X size={15} /> Noch da
          </button>
        </div>
      ) : abholung ? (
        /*
         * §310 Dieselben zwei Antworten von der anderen Seite: Das Kind ist
         * übergeben — oder es steht noch im Raum. „Abgeholt" macht aus der
         * Meldung das Gehen, mit deren Uhrzeit und der Person, die gemeldet
         * hat. Holt jemand anderes ab, öffnet ein Tipp auf den Namen das
         * Blatt des Kindes; dort steht, wer abholen darf.
         */
        <div className="grid grid-cols-2 gap-2 pr-2">
          <button
            onClick={onNochDa} disabled={arbeitet} data-kita="abholung-ablehnen"
            aria-label={`${kind.vorname} ist noch da`}
            className="h-11 rounded-xl border border-gray-300 bg-white text-gray-700 text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <X size={15} /> Noch da
          </button>
          <button
            onClick={onAbgeholt} disabled={arbeitet} data-kita="abholung-bestaetigen"
            className="h-11 rounded-xl bg-navy text-white text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <LogOut size={15} /> Abgeholt
          </button>
        </div>
      ) : gemeldet ? (
        /*
         * §306 Zwei Antworten, beide ein Tipp: Das Kind steht vor mir — oder
         * eben nicht. „Ist da" bestätigt die Meldung der Eltern und behält
         * deren Uhrzeit; „Nicht da" nimmt sie weg, und das Kind steht wieder
         * bei denen, die noch erwartet werden.
         */
        <div className="grid grid-cols-2 gap-2 pr-2">
          <button
            onClick={onAblehnen} disabled={arbeitet} data-kita="eltern-ablehnen"
            aria-label={`${kind.vorname} ist nicht da`}
            className="h-11 rounded-xl border border-gray-300 bg-white text-gray-700 text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <X size={15} /> Nicht da
          </button>
          <button
            onClick={onKommen} disabled={arbeitet} data-kita="eltern-bestaetigen"
            className="h-11 rounded-xl bg-brand text-navy text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Check size={15} /> Ist da
          </button>
        </div>
      ) : kind.stand === 'da' ? (
        <button
          onClick={onOeffnen} disabled={arbeitet} data-kita="geht"
          className="h-11 px-3.5 rounded-xl bg-navy text-white text-sm font-semibold flex items-center gap-1.5 shrink-0 disabled:opacity-50"
        >
          <LogOut size={15} /> Geht
        </button>
      ) : (
        <button
          onClick={onKommen} disabled={arbeitet} data-kita="kommt"
          className="h-11 px-3.5 rounded-xl bg-brand text-navy text-sm font-semibold flex items-center gap-1.5 shrink-0 disabled:opacity-50"
        >
          <LogIn size={15} /> Kommt
        </button>
      )}
    </div>
  )
}

/**
 * Das Blatt eines Kindes: alles, was man an der Tür für EIN Kind braucht.
 *
 * Die Telefonnummern stehen nicht in der Liste und werden erst hier geholt,
 * auf ausdrücklichen Knopfdruck — der Abruf wird mit dem Kind festgehalten.
 */
function Kindblatt({ kind, tag, leitung, notausgang, arbeitet, meldung, mitAngaben, jetzt, mitHeimweg, onSchliessen, senden, neuLaden }: {
  kind: Listenkind | null
  tag: string
  leitung: boolean
  notausgang: boolean
  /** §351 Die Uhrzeit im Betrieb. */
  jetzt: string
  /** §351 Der Träger führt feste Heimwege — dann sagt das Blatt auch, wenn für heute keiner eingetragen ist. */
  mitHeimweg: boolean
  /** §328 Der Träger führt Felder, die auch die Gruppe sieht — dann steht es auf dem Knopf. */
  mitAngaben: boolean
  arbeitet: boolean
  meldung: string
  onSchliessen: () => void
  senden: (pfad: string, methode: 'POST' | 'DELETE', daten?: Record<string, unknown>) =>
    Promise<{ ok: boolean; body: Record<string, unknown> }>
  /** Die Liste neu holen, ohne etwas zu buchen — nach einer Berichtigung. */
  neuLaden: () => Promise<void>
}) {
  const abruf = useKitaAbruf()
  const [kontakte, setKontakte] = useState<Kontakt[] | null>(null)
  /** §328 Was der Träger für die Gruppe freigegeben hat — kommt mit den Kontakten. */
  const [angaben, setAngaben] = useState<{ name: string; wert: string }[]>([])
  const [kontaktFehler, setKontaktFehler] = useState('')
  const [abmelden, setAbmelden] = useState(false)
  const [von, setVon] = useState(tag)
  const [bis, setBis] = useState(tag)
  const [grund, setGrund] = useState('')
  const [berichtigen, setBerichtigen] = useState<string | null>(null)
  const [neuKommen, setNeuKommen] = useState('')
  const [neuGehen, setNeuGehen] = useState('')
  const [warum, setWarum] = useState('')
  const [berichtigungFehler, setBerichtigungFehler] = useState('')
  /** §396 Statt des Blatts steht das Formular „Erste Hilfe festhalten" da. */
  const [vorfall, setVorfall] = useState(false)
  const kindId = kind?.id

  useEffect(() => {
    setVorfall(false)
    setKontakte(null); setAngaben([]); setKontaktFehler(''); setAbmelden(false)
    setVon(tag); setBis(tag); setGrund(''); setBerichtigen(null); setBerichtigungFehler('')
  }, [kindId, tag])

  if (!kind) return <Modal open={false} onClose={onSchliessen}>{null}</Modal>

  const offen = kind.aufenthalte.find(a => !a.gehen)
  const buche = async (daten: Record<string, unknown>) => {
    const r = await senden('/api/kita/aufenthalt', 'POST', { kindId: kind.id, ...daten })
    if (r.ok) onSchliessen()
  }
  // §351 Wo das Kind mit seinem Heimweg steht — `null` ohne Heimweg.
  const lage = kind.heimweg ? heimweglage(kind.heimweg.um, kind.stand, jetzt) : null
  const gehtAllein = kind.heimweg?.art === 'allein'

  const kontakteHolen = async () => {
    setKontaktFehler('')
    const r = await abruf(`/api/kita/kinder/${kind.id}/kontakte${notausgang ? '?notausgang=1' : ''}`)
    const d = await r.json().catch(() => ({}))
    if (r.ok) { setKontakte(d.kontakte ?? []); setAngaben(d.angaben ?? []) }
    else setKontaktFehler(fehlertext(d, 'Die Kontakte konnten nicht geladen werden.'))
  }

  const berichtigungSenden = async (aufenthaltId: string, entfernen: boolean) => {
    setBerichtigungFehler('')
    const r = await abruf(`/api/kita/aufenthalt/${aufenthaltId}`, {
      method: entfernen ? 'DELETE' : 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entfernen
        ? { grund: warum }
        : { kommen: neuKommen, gehen: neuGehen || null, grund: warum }),
    })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) { setBerichtigungFehler(fehlertext(d, 'Das hat nicht geklappt.')); return }
    setBerichtigen(null)
    onSchliessen()
    await neuLaden()
  }

  // §396 Das Formular nimmt den Platz des Blatts ein — ein langes Formular unter einem langen Blatt fände niemand.
  if (vorfall) {
    return (
      <Modal open onClose={onSchliessen} title={`Erste Hilfe — ${kind.vorname} ${kind.nachname}`}>
        <Vorfallformular kind={kind} tag={tag} jetzt={jetzt} ruht={arbeitet} senden={senden}
          onFertig={onSchliessen} onAbbrechen={() => setVorfall(false)} />
      </Modal>
    )
  }

  return (
    <Modal open onClose={onSchliessen} title={`${kind.vorname} ${kind.nachname}`}>
      <div className="space-y-4" data-kita="kindblatt">
        {kind.hinweis && (
          <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 flex items-start gap-2">
            <AlertTriangle size={15} className="shrink-0 mt-0.5" /> {kind.hinweis}
          </p>
        )}

        {meldung && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="meldung">
            {meldung}
          </p>
        )}

        {kind.geburtstag && (
          <p className="text-sm text-teal-900 bg-teal-50 border border-teal-100 rounded-xl px-3 py-2.5 flex items-start gap-2"
            data-kita="blatt-geburtstag">
            <Cake size={15} className="shrink-0 mt-0.5" />
            <span>{kind.vorname} hat heute Geburtstag und wird {kind.geburtstag.wird}.</span>
          </p>
        )}

        {/* §353 Woran das Kind heute teilnimmt — solange es dafür noch in Frage kommt (nicht abgemeldet, nicht gegangen). */}
        {hatTerminHeute(kind) && (
          <div className="rounded-xl border border-violet-100 bg-violet-50 text-violet-900 px-3 py-2.5 text-sm flex items-start gap-2"
            data-kita="blatt-teilnahme">
            <CalendarDays size={15} className="shrink-0 mt-0.5" />
            <span>
              <span className="font-semibold">Heute:</span>{' '}
              {kind.termine!.map(terminInWorten).join(' · ')}
            </span>
          </div>
        )}

        {/*
          §351 Was für heute vereinbart ist. Solange es bevorsteht — nach dem
          Gehen steht unter „Heute", was wirklich war.

          Geht das Kind VOR der vereinbarten Zeit, sagt das Blatt es dazu. Es
          hindert niemanden: Ein Kind, das früher losmuss, weil die Mutter
          angerufen hat, wird trotzdem gebucht. Aber wer um halb drei ein
          Kind losschickt, das um drei gehen soll, soll es gelesen haben.
        */}
        {kind.heimweg && lage !== 'weg' && lage !== 'entfaellt' && (
          <div className={`rounded-xl border px-3 py-2.5 text-sm flex items-start gap-2 ${lage === 'jetzt' ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-gray-200 bg-gray-50 text-navy'}`}
            data-kita="blatt-heimweg" data-lage={lage ?? undefined}>
            <Footprints size={15} className="shrink-0 mt-0.5" />
            <span>
              <span className="font-semibold">Vereinbart: {kind.vorname} {heimwegInWorten(kind.heimweg)}.</span>
              {kind.heimweg.hinweis && <span className="block">{kind.heimweg.hinweis}</span>}
              {lage === 'spaeter' && (
                <span className="block font-semibold text-amber-900" data-kita="heimweg-zu-frueh">
                  Es ist erst {jetzt} — vereinbart ist {kind.heimweg.um}.
                </span>
              )}
            </span>
          </div>
        )}

        {kind.stand === 'erwartet' && kind.nichtErschienen && (
          <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 flex items-start gap-2"
            data-kita="nicht-erschienen">
            <Clock size={15} className="shrink-0 mt-0.5" />
            <span>
              Erwartet seit {kind.nichtErschienen.seit}, nicht abgemeldet.
              {kind.nichtErschienen.antwort
                ? ` ${ELTERNANTWORT[kind.nichtErschienen.antwort]}.`
                : ' Von den Eltern liegt noch keine Antwort vor.'}
            </span>
          </p>
        )}

        {/* ── Kommen / Gehen ── */}
        {kind.stand === 'gemeldet' ? (
          <div className="space-y-2" data-kita="elternmeldung">
            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 flex items-start gap-2">
              <Smartphone size={15} className="shrink-0 mt-0.5" />
              <span>
                {offen?.kommenQuelle === 'chip'
                  ? <>{kind.vorname} hat sich um {offen.kommen} mit dem Chip angemeldet.</>
                  : <>Die Eltern haben {kind.vorname} um {offen?.kommen} als angekommen gemeldet.</>}
                {' '}Das zählt erst, wenn es jemand aus der Gruppe bestätigt.
              </span>
            </p>
            <Button className="w-full h-12" disabled={arbeitet} onClick={() => buche({ aktion: 'kommen' })}>
              <Check size={16} /> {kind.vorname} ist da
            </Button>
            <Button variant="ghost" className="w-full h-11 border border-gray-200" disabled={arbeitet}
              onClick={() => buche({ aktion: 'ablehnen' })}>
              <X size={16} /> Nicht da — Meldung zurückweisen
            </Button>
          </div>
        ) : kind.stand === 'da' ? (
          <div className="space-y-2">
            {kind.abholungGemeldet && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-2" data-kita="abholmeldung">
                <p className="text-sm text-amber-900 flex items-start gap-2">
                  <Smartphone size={15} className="shrink-0 mt-0.5" />
                  <span>
                    Um {kind.abholungGemeldet.um} wurde die Abholung gemeldet
                    {kind.abholungGemeldet.von ? ` — von ${kind.abholungGemeldet.von}` : ''}.
                    {kind.abholungGemeldet.darf ? ' Das zählt erst, wenn es jemand aus der Gruppe bestätigt.' : ''}
                  </span>
                </p>
                {!kind.abholungGemeldet.darf && (
                  <p className="text-sm font-semibold text-red-700 flex items-start gap-2" data-kita="nicht-uebergeben">
                    <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                    <span>{NICHT_UEBERGEBEN} Die Berechtigung wurde inzwischen entzogen.</span>
                  </p>
                )}
                <div className={`grid gap-2 ${kind.abholungGemeldet.darf ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  <Button variant="ghost" className="h-11 border border-gray-300 bg-white text-gray-700" disabled={arbeitet}
                    onClick={() => buche({ aktion: 'abholung_ablehnen' })}>
                    <X size={15} /> Noch da
                  </Button>
                  {kind.abholungGemeldet.darf && (
                    <Button variant="secondary" className="h-11" disabled={arbeitet}
                      onClick={() => buche({ aktion: 'abholung_bestaetigen' })}>
                      <LogOut size={15} /> Abgeholt
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-amber-900">
                  Holt jemand anderes ab, wähle die Person unten — die Meldung ist damit erledigt.
                </p>
              </div>
            )}
            {/*
              §351 Ist für heute „geht allein" eingetragen, steht das als ERSTE
              Antwort da, groß und in einem Tipp. Dieselbe Buchung wie der
              gestrichelte Knopf unten (Gehen ohne abholende Person) — nur
              muss sie hier niemand suchen.
            */}
            {gehtAllein && (
              <button
                disabled={arbeitet} data-kita="geht-allein" data-vereinbart="1"
                onClick={() => buche({ aktion: 'gehen' })}
                className="w-full h-12 rounded-xl bg-navy text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Footprints size={16} /> {kind.vorname} geht allein
              </button>
            )}
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              {gehtAllein ? `Oder: Wer holt ${kind.vorname} ab?` : `Wer holt ${kind.vorname} ab?`}
            </p>
            {kind.abholer.length === 0 && (
              <p className="text-sm text-gray-500">
                Für heute ist niemand als abholberechtigt bestätigt.
              </p>
            )}
            {kind.abholer.map(a => (
              <button
                key={a.id} disabled={arbeitet} data-kita="abholer"
                onClick={() => buche({ aktion: 'gehen', abgeholtVonKontaktId: a.id })}
                className="w-full text-left rounded-xl border border-gray-200 px-3.5 py-3 flex items-center gap-3 disabled:opacity-50"
              >
                <LogOut size={16} className="text-navy shrink-0" />
                <span className="min-w-0">
                  <span className="block font-semibold text-navy truncate">{a.name}</span>
                  <span className="block text-xs text-gray-500">
                    {[a.verhaeltnis, a.sorgeberechtigt ? 'sorgeberechtigt' : 'mit Vollmacht'].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </button>
            ))}
            {!gehtAllein && (
              <>
                <button
                  disabled={arbeitet} data-kita="geht-allein"
                  onClick={() => buche({ aktion: 'gehen' })}
                  className="w-full rounded-xl border border-dashed border-gray-300 px-3.5 py-3 text-sm text-gray-600 disabled:opacity-50"
                >
                  Geht allein oder ohne Angabe
                </button>
                {/*
                  §351 Keine Sperre, ein Satz: Buchen lässt es sich trotzdem
                  (das Kind ist dann ja schon unterwegs, und im Protokoll
                  stünde es sonst weiter als „da"). Der Satz steht nur bei
                  Trägern, die feste Heimwege überhaupt führen.
                */}
                {mitHeimweg && (
                  <p className="text-[11px] font-semibold text-amber-900" data-kita="kein-heimweg">
                    Für heute ist nicht eingetragen, dass {kind.vorname} allein gehen darf.
                  </p>
                )}
              </>
            )}
            <p className="text-[11px] text-gray-400">
              Wer hier nicht steht, ist für heute nicht bestätigt. Im Zweifel die Leitung fragen.
            </p>
          </div>
        ) : (
          <Button className="w-full h-12" disabled={arbeitet} onClick={() => buche({ aktion: 'kommen' })}>
            <LogIn size={16} /> {kind.vorname} ist gekommen
          </Button>
        )}

        {/* ── Heute ── */}
        {kind.aufenthalte.length > 0 && (
          <div className="bg-gray-50 rounded-xl p-3 space-y-1.5">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Heute</p>
            {kind.aufenthalte.map(a => (
              <div key={a.id} className="text-sm text-navy">
                <div className="flex items-center gap-2">
                  <span className="tabular-nums">
                    {a.kommen} – {a.gehen ?? (a.bestaetigt ? 'noch da' : 'gemeldet')}
                  </span>
                  {!a.bestaetigt && (
                    <span className="text-amber-800 text-xs">· {a.kommenQuelle === 'chip' ? 'mit dem Chip' : 'von Eltern'}, unbestätigt</span>
                  )}
                  {a.abgeholtVon && <span className="text-gray-500">· {a.abgeholtVon}</span>}
                  {leitung && berichtigen !== a.id && (
                    <button
                      className="ml-auto text-xs text-brand-dark font-semibold underline"
                      onClick={() => {
                        setBerichtigen(a.id); setNeuKommen(a.kommen); setNeuGehen(a.gehen ?? '')
                        setWarum(''); setBerichtigungFehler('')
                      }}
                    >
                      Berichtigen
                    </button>
                  )}
                </div>
                {leitung && berichtigen === a.id && (
                  <div className="mt-2 space-y-2 bg-white rounded-xl border border-gray-200 p-3">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-xs text-gray-500">Gekommen
                        <input type="time" value={neuKommen} onChange={e => setNeuKommen(e.target.value)}
                          className="mt-1 w-full h-10 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
                      </label>
                      <label className="text-xs text-gray-500">Gegangen
                        <input type="time" value={neuGehen} onChange={e => setNeuGehen(e.target.value)}
                          className="mt-1 w-full h-10 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
                      </label>
                    </div>
                    <label className="block text-xs text-gray-500">Warum wird berichtigt?
                      <input value={warum} onChange={e => setWarum(e.target.value)}
                        placeholder="z. B. falsches Kind angetippt"
                        className="mt-1 w-full h-10 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
                    </label>
                    {berichtigungFehler && <p className="text-xs text-red-700">{berichtigungFehler}</p>}
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1" onClick={() => berichtigungSenden(a.id, false)}>Speichern</Button>
                      <Button size="sm" variant="ghost" className="border border-gray-200"
                        onClick={() => berichtigungSenden(a.id, true)}>Entfernen</Button>
                      <Button size="sm" variant="ghost" onClick={() => setBerichtigen(null)}>Abbrechen</Button>
                    </div>
                    <p className="text-[11px] text-gray-400">
                      Die Begründung, der alte und der neue Stand stehen danach im Protokoll.
                    </p>
                  </div>
                )}
              </div>
            ))}
            {/* Eine Meldung der Eltern ist keine eigene Buchung — sie wird oben
                bestätigt oder zurückgewiesen, nicht „zurückgenommen". */}
            {kind.stand !== 'gemeldet' && (
              <button
                disabled={arbeitet} data-kita="zuruecknehmen"
                onClick={() => senden('/api/kita/aufenthalt', 'POST', { kindId: kind.id, aktion: 'zuruecknehmen' })}
                className="text-xs text-gray-500 flex items-center gap-1.5 pt-1 disabled:opacity-50"
              >
                <Undo2 size={12} /> Letzte Buchung zurücknehmen (zehn Minuten lang möglich)
              </button>
            )}
          </div>
        )}

        {/* ── Abmelden ── */}
        {kind.abgemeldet ? (
          <div className="bg-gray-50 rounded-xl p-3 space-y-2">
            <p className="text-sm text-navy flex items-start gap-2">
              <CalendarOff size={15} className="text-gray-400 shrink-0 mt-0.5" />
              <span>
                Abgemeldet {datumKurz(kind.abgemeldet.von)}
                {kind.abgemeldet.bis !== kind.abgemeldet.von && ` bis ${datumKurz(kind.abgemeldet.bis)}`}
                {kind.abgemeldet.grund && <span className="text-gray-500"> · {kind.abgemeldet.grund}</span>}
              </span>
            </p>
            <button
              disabled={arbeitet}
              onClick={() => senden(`/api/kita/abwesenheit/${kind.abgemeldet!.id}${notausgang ? '?notausgang=1' : ''}`, 'DELETE')}
              className="text-xs text-brand-dark font-semibold underline disabled:opacity-50"
            >
              Abmeldung zurücknehmen
            </button>
          </div>
        ) : abmelden ? (
          <div className="rounded-xl border border-gray-200 p-3 space-y-2.5">
            <p className="text-sm font-semibold text-navy">{kind.vorname} abmelden</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-gray-500">Von
                <input type="date" value={von} min={leitung ? undefined : tag}
                  onChange={e => { setVon(e.target.value); if (e.target.value > bis) setBis(e.target.value) }}
                  className="mt-1 w-full h-11 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
              </label>
              <label className="text-xs text-gray-500">Bis einschließlich
                <input type="date" value={bis} min={von} onChange={e => setBis(e.target.value)}
                  className="mt-1 w-full h-11 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
              </label>
            </div>
            <div className="flex gap-2">
              {[['Heute', 0], ['Bis morgen', 1], ['Diese Woche', 4]].map(([text, n]) => (
                <button key={text} onClick={() => { setVon(tag); setBis(tagPlus(tag, n as number)) }}
                  className="text-xs px-2.5 py-1.5 rounded-lg bg-gray-100 text-gray-600">
                  {text}
                </button>
              ))}
            </div>
            <label className="block text-xs text-gray-500">Grund (freiwillig)
              <input value={grund} onChange={e => setGrund(e.target.value)} maxLength={200}
                placeholder="muss nicht ausgefüllt werden"
                className="mt-1 w-full h-11 border border-gray-200 rounded-lg px-2 text-sm text-navy" />
            </label>
            <p className="text-[11px] text-gray-400">
              Die Gruppe muss wissen, dass ein Kind fehlt — nicht, warum. Ein Grund wie
              &bdquo;krank&ldquo; ist ein Gesundheitsdatum; trag ihn nur ein, wenn die Eltern
              ihn ausdrücklich mitteilen wollten.
            </p>
            <div className="flex gap-2">
              <Button className="flex-1" disabled={arbeitet} data-kita="abmelden-senden"
                onClick={async () => {
                  const r = await senden('/api/kita/abwesenheit', 'POST', {
                    kindId: kind.id, von, bis, grund: grund.trim() || null,
                  })
                  if (r.ok) onSchliessen()
                }}>
                Abmelden
              </Button>
              <Button variant="ghost" className="border border-gray-200" onClick={() => setAbmelden(false)}>
                Abbrechen
              </Button>
            </div>
          </div>
        ) : (
          <button
            data-kita="abmelden"
            onClick={() => setAbmelden(true)}
            className="w-full rounded-xl border border-gray-200 px-3.5 py-3 text-sm text-navy font-semibold flex items-center gap-2"
          >
            <CalendarOff size={16} className="text-gray-400" /> Abmelden …
          </button>
        )}

        {/* §396 Erste Hilfe festhalten — für jedes Kind der Liste, in welchem Stand auch immer. */}
        <button
          data-kita="vorfall"
          onClick={() => setVorfall(true)} disabled={arbeitet}
          className="w-full rounded-xl border border-gray-200 px-3.5 py-3 text-sm text-navy font-semibold flex items-center gap-2"
        >
          <BriefcaseMedical size={16} className="text-gray-400" /> Erste Hilfe festhalten …
        </button>

        {/* ── Kontakte ── */}
        {kontakte === null ? (
          <div>
            <button
              data-kita="kontakte"
              onClick={kontakteHolen}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-3 text-sm text-navy font-semibold flex items-center gap-2"
            >
              <Phone size={16} className="text-gray-400" />{' '}
              {mitAngaben ? 'Kontakte und weitere Angaben zeigen' : 'Kontakte und Telefonnummern zeigen'}
            </button>
            <p className="text-[11px] text-gray-400 mt-1.5">
              Der Abruf wird mit diesem Kind im Zugriffsprotokoll festgehalten.
            </p>
            {kontaktFehler && <p className="text-xs text-red-700 mt-1">{kontaktFehler}</p>}
          </div>
        ) : (
          <div className="space-y-1.5" data-kita="kontaktliste">
            {/* §328 Was der Träger für die Gruppe freigegeben hat — Name und Eintrag, mehr nicht. */}
            {angaben.length > 0 && (
              <div className="rounded-xl bg-gray-50 px-3.5 py-2.5 mb-2.5" data-kita="angaben-gruppe">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Weitere Angaben</p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
                  {angaben.map(a => (
                    <div key={a.name} className="contents">
                      <dt className="text-gray-500">{a.name}</dt>
                      <dd className="text-navy font-semibold min-w-0 break-words">{a.wert}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Kontakte</p>
            {kontakte.length === 0 && <p className="text-sm text-gray-500">Keine bestätigten Kontakte.</p>}
            {kontakte.map(c => (
              <div key={c.id} className="rounded-xl border border-gray-200 px-3.5 py-2.5 flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-navy truncate">{c.name}</p>
                  <p className="text-xs text-gray-500">
                    {[
                      c.verhaeltnis,
                      c.sorgeberechtigt ? 'sorgeberechtigt' : null,
                      c.notfallkontakt ? 'Notfallkontakt' : null,
                      c.darfHeuteAbholen ? 'darf heute abholen' : 'darf heute NICHT abholen',
                    ].filter(Boolean).join(' · ')}
                  </p>
                </div>
                {c.telefon && (
                  <a href={`tel:${c.telefon.replace(/[^0-9+]/g, '')}`}
                    className="h-10 px-3 rounded-xl bg-brand text-navy text-sm font-semibold flex items-center gap-1.5 shrink-0">
                    <Phone size={14} /> {c.telefon}
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}
