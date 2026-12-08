'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Loader2, Check, LogIn, LogOut, Undo2, Hourglass, CloudOff, DoorOpen, AlertCircle } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'
import { ElternRahmen } from '@/components/eltern/ElternRahmen'
import { Warteschlange, schlangeGeaendert, SCHLANGE_EREIGNIS } from '@/components/offline/Warteschlange'
import {
  elternMelden, kinderMerken, gemerkteKinder as gemerkteKinderLesen, tuerSchluessel, wartendeMeldungen,
  OHNE_NETZ_HINWEIS, type GemerktesKind,
} from '@/lib/kita/elternmeldung'
import { istFrischerTipp, istFremdeHerkunft, type Seitenaufruf } from '@/lib/kita/tuer'
import { alle, entfernen } from '@/lib/warteschlange'
import { RUECKWEG_SCHLUESSEL, startpfad } from '@/lib/startpfad'

/**
 * §312 Die Tür — die Seite, die sich öffnet, wenn ein Telefon an das Schild
 * gehalten oder der Code daneben gescannt wird.
 *
 * EIN SCHILD, EIN TIPP
 * Die Seite meldet von selbst, sobald sie geladen ist — „ist da", wenn das
 * Kind noch nicht da ist, „ist weg", wenn es da ist. Sie zeigt groß, was sie
 * getan hat, und bietet zwei Minuten lang „War ein Versehen". Mehr Handgriffe
 * braucht es an einer Tür nicht, und mehr hat niemand frei, der ein Kind auf
 * dem Arm trägt.
 *
 * WANN SIE NICHT VON SELBST MELDET, SONDERN FRAGT
 *   • wenn der Aufruf kein frischer Tipp war: ein neu geladener oder vom
 *     Telefon wiederhergestellter Tab, eine vom Browser vorausgeladene Seite,
 *     ein Tab im Hintergrund, ein Umweg über die Anmeldung, der länger als
 *     ein paar Minuten gedauert hat. Die Regel und ihre Gründe stehen in
 *     `istFrischerTipp`. Die erste Fassung meldete bei JEDEM Laden — auch,
 *     wenn mittags nur der Browser den Tab vom Morgen neu aufbaute: eine
 *     Abholmeldung, die niemand abgegeben hat;
 *   • bei mehreren eigenen Kindern an dieser Tür — welches gemeint ist, weiß
 *     nur, wer davorsteht;
 *   • in jeder Lage, in der ein Tipp zweierlei heißen kann (schon gemeldet,
 *     Abholung schon gemeldet, heute schon gegangen, abgemeldet) — die Regel
 *     steht in `tuerschritt`;
 *   • ohne Netz: Dann kennt die Seite den Stand nicht und kann nicht
 *     umschalten. Sie bietet beide Meldungen an und merkt, was getippt wird.
 *
 * WARUM DAS LADEN DER SEITE NICHTS ÄNDERT
 * Die Adresse wird gelesen (`GET`), gemeldet wird mit einer eigenen Anfrage
 * danach. Ein Telefon, das die Adresse nur vorausholt, ein Messenger, der
 * eine Vorschau zeigt, eine Suchmaschine — sie alle lesen und melden nichts.
 *
 * DAS SCHILD BEWEIST NICHTS
 * Es hängt an der Tür und lässt sich abfotografieren. Wer es vom Sofa aus
 * öffnet, meldet wie mit dem Knopf in der App: eine Mitteilung, die die
 * Gruppe erst bestätigen muss.
 */

type Stand = 'da' | 'gemeldet' | 'gegangen' | 'abgemeldet' | 'erwartet'

interface Tuerkind {
  id: string; vorname: string; nachname: string; gruppe: string | null
  stand: Stand
  aufenthalte: { kommen: string; gehen: string | null; bestaetigt: boolean }[]
  /** Die eigene, noch unbestätigte Ankunftsmeldung. */
  gemeldet: boolean
  abholungGemeldet: { um: string; vonMir: boolean } | null
  abgemeldet: { bis: string } | null
  schritt: 'da' | 'weg' | 'fragen'
}
interface Tuerdaten {
  tag: string; jetzt: string
  schild: { bezeichnung: string; gruppe: string | null }
  kinder: Tuerkind[]
  andere: number
}
/** Was gerade geschehen ist — groß angezeigt, mit „War ein Versehen". */
interface Geschehen {
  kindId: string; vorname: string; aktion: 'da' | 'weg'
  um: string
  /** Gemerkt statt gesendet: der Eintrag in der Warteschlange. */
  vorgangId?: string
  /** Bis wann „War ein Versehen" angeboten wird — für eine gesendete Meldung. */
  bis: number
}
type Lage = 'laedt' | 'bereit' | 'anmelden' | 'kein-kind' | 'ungueltig' | 'ohne-netz' | 'fehler'

/** So lange lässt sich ein Tipp an der Tür als Versehen zurücknehmen. */
const VERSEHEN_SEKUNDEN = 120

/**
 * Der Umweg über die Anmeldung: Wann stand jemand an welcher Tür? Im Fenster
 * gemerkt (`sessionStorage`), damit es die Anmeldung übersteht und sonst
 * niemanden erreicht.
 */
const UMWEG_SCHLUESSEL = 'okun_tuer_tipp'

/**
 * Wie kam dieser Seitenaufruf zustande? Gelesen wird EINMAL, beim Aufbau —
 * der gemerkte Umweg wird dabei verbraucht.
 */
function seitenaufruf(kennung: string): Seitenaufruf {
  let art: string | undefined
  try {
    art = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type
  } catch { /* dann eben unbekannt — und unbekannt heißt: nicht frisch */ }

  let umwegMinuten: number | null = null
  try {
    const roh = sessionStorage.getItem(UMWEG_SCHLUESSEL)
    if (roh) {
      sessionStorage.removeItem(UMWEG_SCHLUESSEL)
      const w = JSON.parse(roh) as { kennung?: unknown; um?: unknown }
      // Ein Umweg von einer ANDEREN Tür sagt über diese nichts — auch nicht,
      // dass hier gerade jemand steht.
      umwegMinuten = w.kennung === kennung && typeof w.um === 'number'
        ? (Date.now() - w.um) / 60000 : Infinity
    }
  } catch { umwegMinuten = Infinity }

  const d = document as Document & { prerendering?: boolean; wasDiscarded?: boolean }
  return {
    art,
    sichtbar: d.visibilityState === 'visible',
    vorausgeladen: d.prerendering === true,
    wiederhergestellt: d.wasDiscarded === true,
    umwegMinuten,
    fremdeHerkunft: istFremdeHerkunft(d.referrer, window.location.origin),
  }
}

export default function TuerSeite({ params }: { params: { kennung: string } }) {
  const { user, isLoading, aktualisieren } = useAuth()
  const [lage, setLage] = useState<Lage>('laedt')
  const [daten, setDaten] = useState<Tuerdaten | null>(null)
  const [text, setText] = useState('')
  const [geschehen, setGeschehen] = useState<Geschehen | null>(null)
  const [hinweis, setHinweis] = useState<{ text: string; gut: boolean } | null>(null)
  const [arbeitet, setArbeitet] = useState(false)
  /** Die Kinder vom letzten Besuch — für den Fall ohne Netz. Nur Vorname und Kennung. */
  const [gemerkteKinder, setGemerkteKinder] = useState<GemerktesKind[]>([])
  /** Was noch im Telefon wartet — damit dieselbe Meldung nicht zweimal gemerkt wird. */
  const [wartend, setWartend] = useState<ReturnType<typeof wartendeMeldungen>>([])
  // Die Seite meldet EINMAL von selbst — nicht bei jedem Neuladen der Daten.
  const selbstGemeldet = useRef(false)
  /** War dieser Aufruf ein frischer Tipp? Einmal festgestellt, beim Aufbau. */
  const frisch = useRef<boolean | null>(null)
  // `aktualisieren` ist bei jedem Zeichnen eine neue Funktion — für die
  // Lauscher unten zählt nur die jeweils letzte.
  const kontoNeu = useRef(aktualisieren)
  kontoNeu.current = aktualisieren

  const laden = useCallback(async (): Promise<Tuerdaten | null> => {
    try {
      const r = await fetch(`/api/eltern/tuer/${params.kennung}`)
      const d = await r.json().catch(() => ({}))
      if (r.status === 503 && d.error === 'offline') throw new Error('offline')
      if (r.ok) {
        setDaten(d); setLage('bereit')
        kinderMerken(tuerSchluessel(params.kennung), d.kinder as Tuerkind[])
        return d
      }
      setDaten(null)
      setText(d.error ?? '')
      setLage(r.status === 401 ? 'anmelden'
        : r.status === 404 ? 'ungueltig'
          : r.status === 403 && d.code === 'KEIN_KIND' ? 'kein-kind' : 'fehler')
      return null
    } catch {
      setGemerkteKinder(gemerkteKinderLesen(tuerSchluessel(params.kennung)))
      setDaten(null); setLage('ohne-netz')
      return null
    }
  }, [params.kennung])

  /** Eine Meldung absenden (oder merken) und zeigen, was geschehen ist. */
  const melden = useCallback(async (kind: { id: string; vorname: string }, aktion: 'da' | 'weg') => {
    setArbeitet(true); setHinweis(null)
    const a = await elternMelden({ kindId: kind.id, aktion, tuer: params.kennung })
    setArbeitet(false)
    const bis = Date.now() + VERSEHEN_SEKUNDEN * 1000
    if (a.art === 'gesendet' && a.ok && !a.body.schonSo) {
      setGeschehen({
        kindId: kind.id, vorname: kind.vorname, aktion, bis,
        um: typeof a.body.um === 'string' ? a.body.um : '',
      })
      await laden()
    } else if (a.art === 'gesendet') {
      setHinweis(a.ok
        ? { text: a.body.text ?? 'Das war schon gemeldet.', gut: true }
        : { text: a.body.error ?? 'Das hat nicht geklappt.', gut: false })
      await laden()
    } else if (a.art === 'gemerkt') {
      setWartend(wartendeMeldungen())
      schlangeGeaendert()
      setGeschehen({ kindId: kind.id, vorname: kind.vorname, aktion, um: a.um, vorgangId: a.vorgangId, bis })
    } else {
      setHinweis({
        text: 'Kein Netz — und die Meldung ließ sich auch nicht merken. Bitte sagen Sie in der Gruppe Bescheid.',
        gut: false,
      })
    }
  }, [laden, params.kennung])

  // Laden — und danach EINMAL von selbst melden, wenn es nichts zu deuten gibt.
  useEffect(() => {
    if (isLoading) return
    // Vor dem Laden festgestellt: Danach ist die Seite in jedem Fall sichtbar
    // und sähe aus wie ein Tipp.
    if (frisch.current === null) frisch.current = istFrischerTipp(seitenaufruf(params.kennung))
    let abgebrochen = false
    void (async () => {
      const d = await laden()
      if (abgebrochen || !d || selbstGemeldet.current) return
      selbstGemeldet.current = true
      if (!frisch.current) return
      if (d.kinder.length !== 1) return
      const kind = d.kinder[0]
      if (kind.schritt === 'da' || kind.schritt === 'weg') await melden(kind, kind.schritt)
    })()
    return () => { abgebrochen = true }
  }, [isLoading, laden, melden, params.kennung])

  /*
   * Abgemeldet an der Tür: den Umweg merken — wann er begann und ob der
   * Aufruf ein Tipp war. Nach dem Anmelden entscheidet das, ob die Seite von
   * selbst meldet. Ohne diesen Vermerk sähe die Rückkehr aus der Anmeldung
   * immer aus wie ein frischer Tipp, auch wenn sie Stunden gedauert hat.
   */
  useEffect(() => {
    if (lage !== 'anmelden') return
    try {
      if (sessionStorage.getItem(UMWEG_SCHLUESSEL)) return   // schon gemerkt
      sessionStorage.setItem(UMWEG_SCHLUESSEL,
        JSON.stringify({ kennung: params.kennung, um: frisch.current ? Date.now() : 0 }))
    } catch { /* ohne Speicher gibt es nach dem Anmelden eben die Knöpfe */ }
  }, [lage, params.kennung])

  /*
   * §313 Das Netz ist wieder da, oder die Warteschlange hat etwas übertragen:
   * den Stand neu holen. Ohne das stünde die Seite weiter auf „kein Netz",
   * während die Meldung längst angekommen ist.
   */
  useEffect(() => {
    const wiederDa = () => { void kontoNeu.current(); void laden() }
    const schlange = () => {
      // Was gemerkt war und die Schlange verlassen hat, ist übertragen oder
      // abgewiesen. Welches von beiden, sagt die Leiste der Warteschlange —
      // und der Stand darunter, der jetzt vom Server kommt.
      setGeschehen(g => (g?.vorgangId && !alle().some(v => v.id === g.vorgangId) ? null : g))
      setWartend(wartendeMeldungen())
      void laden()
    }
    window.addEventListener('online', wiederDa)
    window.addEventListener(SCHLANGE_EREIGNIS, schlange)
    return () => {
      window.removeEventListener('online', wiederDa)
      window.removeEventListener(SCHLANGE_EREIGNIS, schlange)
    }
  }, [laden])

  /*
   * Das Fenster für „War ein Versehen": zwei Minuten — dann geht der ganze
   * Kasten, nicht nur der Knopf.
   *
   * Die erste Fassung nahm nach zwei Minuten nur den Knopf weg. Der Kasten
   * blieb stehen, und weil er für dieses Kind die Knöpfe darunter ersetzt,
   * ließ sich die Meldung auf dieser Seite gar nicht mehr zurücknehmen —
   * nach einem Neuladen aber schon. Jetzt steht nach Ablauf wieder das Kind
   * mit seinem Stand da, samt „Meldung zurücknehmen", solange die Gruppe
   * nicht bestätigt hat.
   *
   * Eine GEMERKTE Meldung hat kein Fenster: Was das Telefon noch nicht
   * verlassen hat, lässt sich zurücknehmen, solange es wartet.
   */
  useEffect(() => {
    if (!geschehen || geschehen.vorgangId) return
    const t = setTimeout(
      () => setGeschehen(g => (g === geschehen ? null : g)),
      Math.max(0, geschehen.bis - Date.now()),
    )
    return () => clearTimeout(t)
  }, [geschehen])

  const versehen = async () => {
    if (!geschehen) return
    setArbeitet(true); setHinweis(null)
    if (geschehen.vorgangId) {
      // Noch nicht gesendet: Die Meldung verlässt das Telefon gar nicht erst.
      entfernen(geschehen.vorgangId)
      setWartend(wartendeMeldungen())
      schlangeGeaendert()
      setHinweis({ text: 'Zurückgenommen — es wurde nichts gesendet.', gut: true })
    } else {
      const r = await fetch('/api/eltern/meldung', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kindId: geschehen.kindId, aktion: 'zurueck' }),
      }).catch(() => null)
      const d = await r?.json().catch(() => ({})) ?? {}
      setHinweis(r?.ok
        ? { text: 'Zurückgenommen.', gut: true }
        : { text: d.error ?? 'Das ließ sich nicht mehr zurücknehmen. Bitte sagen Sie in der Gruppe Bescheid.', gut: false })
      // Zuerst weg mit „… ist gemeldet": Stünde es noch da, während der Stand
      // neu geholt wird, zeigte die Seite einen Augenblick lang beides —
      // „Zurückgenommen" und darüber groß die Meldung, die es nicht mehr gibt.
      setGeschehen(null)
      await laden()
    }
    setGeschehen(null)
    setArbeitet(false)
  }

  const zurueck = async (kind: Tuerkind) => {
    setArbeitet(true); setHinweis(null)
    const r = await fetch('/api/eltern/meldung', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kindId: kind.id, aktion: 'zurueck' }),
    }).catch(() => null)
    const d = await r?.json().catch(() => ({})) ?? {}
    setHinweis(r?.ok ? { text: 'Die Meldung ist zurückgenommen.', gut: true }
      : { text: d.error ?? 'Das hat nicht geklappt.', gut: false })
    setArbeitet(false)
    await laden()
  }

  // ── Ohne Anmeldung: ein schlichter Rahmen und der Weg zur Anmeldung ──────
  // Entschieden wird das an der ANTWORT des Servers (401), nicht daran, ob
  // hier ein Konto bekannt ist: Ohne Netz ist keines bekannt, und dann stand
  // an dieser Stelle für einen Augenblick „Bitte zuerst anmelden", bevor die
  // Seite merkte, dass nur das Netz fehlt.
  if (lage === 'anmelden') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-start sm:items-center justify-center px-4 py-10" data-tuer="anmelden">
        <div className="w-full max-w-sm space-y-6 text-center">
          <div className="flex justify-center"><Logo /></div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
            <DoorOpen size={28} className="mx-auto text-teal-600" />
            <p className="font-bold text-navy text-lg">Bitte zuerst anmelden</p>
            <p className="text-sm text-gray-600">
              Danach geht es an dieser Tür weiter.
            </p>
            <a href="/login" data-tuer="zur-anmeldung"
              onClick={() => {
                try { sessionStorage.setItem(RUECKWEG_SCHLUESSEL, `/t/${params.kennung}`) } catch { /* dann eben ohne */ }
              }}
              className="h-12 rounded-xl bg-brand text-navy text-sm font-semibold flex items-center justify-center gap-2">
              <LogIn size={16} /> Zur Anmeldung
            </a>
          </div>
        </div>
      </div>
    )
  }

  const versehenMoeglich = !!geschehen && (!!geschehen.vorgangId || Date.now() < geschehen.bis)

  const inhalt = (
    <div className="space-y-4" data-tuer="seite" data-lage={lage}>
      {lage === 'laedt' && (
        <div className="bg-white rounded-2xl border border-gray-100 p-8 flex justify-center">
          <Loader2 size={24} className="animate-spin text-gray-400" />
        </div>
      )}

      {daten && (
        <p className="text-xs text-gray-500 flex items-center gap-1.5" data-tuer="schild">
          <DoorOpen size={13} /> {daten.schild.bezeichnung}
          {daten.schild.gruppe && daten.schild.gruppe !== daten.schild.bezeichnung ? ` · ${daten.schild.gruppe}` : ''}
        </p>
      )}

      {/* ── Was gerade geschehen ist ── */}
      {geschehen && (
        <div className={`rounded-2xl border p-5 text-center space-y-2 ${geschehen.vorgangId
          ? 'bg-gray-800 border-gray-800 text-white' : 'bg-teal-50 border-teal-200 text-teal-900'}`}
          data-tuer="geschehen" data-aktion={geschehen.aktion} role="status">
          {geschehen.vorgangId ? <CloudOff size={28} className="mx-auto" /> : <Check size={30} className="mx-auto" />}
          {/*
            Gemerkt ist nicht gemeldet. Die erste Fassung schrieb auch ohne
            Netz „… ist gemeldet" über die Uhrzeit — der Satz darunter
            stimmte, die Überschrift nicht, und gelesen wird die Überschrift.
          */}
          <p className="text-2xl font-bold" data-tuer="was">
            {geschehen.vorgangId
              ? (geschehen.aktion === 'da' ? `Gemerkt: ${geschehen.vorname} ist da` : `Gemerkt: ${geschehen.vorname} wird abgeholt`)
              : (geschehen.aktion === 'da' ? `${geschehen.vorname} ist gemeldet` : `Abholung von ${geschehen.vorname} gemeldet`)}
          </p>
          <p className="text-4xl font-bold tabular-nums" data-tuer="uhrzeit">{geschehen.um}</p>
          <p className="text-sm">
            {geschehen.vorgangId
              ? 'Kein Netz — gemerkt. Die Meldung wird gesendet, sobald das Telefon wieder Netz hat.'
              : geschehen.aktion === 'da'
                ? `Die Gruppe bestätigt, dass ${geschehen.vorname} da ist.`
                : 'Die Gruppe bestätigt die Abholung.'}
          </p>
          {versehenMoeglich && (
            <button onClick={versehen} disabled={arbeitet} data-tuer="versehen"
              className={`mt-1 h-11 px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50 ${
                geschehen.vorgangId ? 'bg-white text-gray-900' : 'bg-white border border-teal-300 text-teal-900'}`}>
              <Undo2 size={15} /> War ein Versehen
            </button>
          )}
        </div>
      )}

      {hinweis && (
        <p role="status" data-tuer="hinweis" data-gut={hinweis.gut ? '1' : '0'}
          className={`text-sm rounded-xl px-3 py-2 border ${hinweis.gut
            ? 'text-teal-900 bg-teal-50 border-teal-200' : 'text-red-700 bg-red-50 border-red-200'}`}>
          {hinweis.text}
        </p>
      )}

      {/* ── Die Kinder an dieser Tür ── */}
      {daten && daten.kinder.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-2" data-tuer="kein-kind-hier">
          <p className="font-bold text-navy">An dieser Tür ist keines Ihrer Kinder</p>
          <p className="text-sm text-gray-600">
            Dieses Schild gehört zu &bdquo;{daten.schild.gruppe ?? daten.schild.bezeichnung}&ldquo;. Ihr Kind melden
            Sie am Schild seiner Gruppe — oder unter &bdquo;Meine Kinder&ldquo;.
          </p>
        </div>
      )}
      {daten?.kinder.map(kind => (
        <Kindfeld key={kind.id} kind={kind} arbeitet={arbeitet}
          frisch={geschehen?.kindId === kind.id ? geschehen : null}
          onMelden={aktion => void melden(kind, aktion)} onZurueck={() => void zurueck(kind)} />
      ))}
      {daten && daten.andere > 0 && (
        <p className="text-xs text-gray-500">
          {daten.andere === 1 ? 'Ihr anderes Kind finden' : 'Ihre anderen Kinder finden'} Sie unter &bdquo;Meine Kinder&ldquo;.
        </p>
      )}

      {/* ── Ohne Netz ── */}
      {lage === 'ohne-netz' && (
        <div className="space-y-3" data-tuer="ohne-netz">
          {/* Hell, nicht dunkel: Darüber steht schon die dunkle Leiste der
              Warteschlange („Kein Netz …"). Zwei dunkle Kästen untereinander
              mit fast demselben Satz liest niemand. */}
          <div className="rounded-2xl bg-white border border-gray-200 p-4 flex items-start gap-3" data-tuer="ohne-netz-hinweis">
            <CloudOff size={18} className="shrink-0 mt-0.5 text-gray-600" />
            <p className="text-sm text-gray-700">{OHNE_NETZ_HINWEIS}</p>
          </div>
          {gemerkteKinder.length === 0 && (
            <p className="text-sm text-gray-600 bg-white rounded-2xl border border-gray-100 p-4">
              An dieser Tür war dieses Telefon noch nie mit Netz. Bitte sagen Sie in der Gruppe
              Bescheid.
            </p>
          )}
          {gemerkteKinder.map(kind => (
            <div key={kind.id} className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3" data-tuer-kind={kind.id}>
              <p className="font-bold text-navy text-lg">{kind.vorname}</p>
              <div className="grid grid-cols-2 gap-2">
                {/* Was schon gemerkt ist, lässt sich nicht noch einmal merken. */}
                <Button className="h-12" data-tuer="ist-da" onClick={() => void melden(kind, 'da')}
                  disabled={arbeitet || wartend.some(w => w.kindId === kind.id && w.aktion === 'da')}>
                  <LogIn size={16} /> Ist da
                </Button>
                <Button variant="ghost" className="h-12 border border-gray-300 bg-white text-navy"
                  disabled={arbeitet || wartend.some(w => w.kindId === kind.id && w.aktion === 'weg')}
                  onClick={() => void melden(kind, 'weg')} data-tuer="ist-weg">
                  <LogOut size={16} /> Wird abgeholt
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Schild ungültig, kein Kind, Fehler ── */}
      {(lage === 'ungueltig' || lage === 'kein-kind' || lage === 'fehler') && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3" data-tuer="zu">
          <p className="font-bold text-navy flex items-center gap-2">
            <AlertCircle size={18} className="text-amber-600" />
            {lage === 'ungueltig' ? 'Dieses Schild ist nicht (mehr) gültig'
              : lage === 'kein-kind' ? 'Dieses Schild ist für Eltern' : 'Das hat nicht geklappt'}
          </p>
          <p className="text-sm text-gray-600" data-tuer="grund">
            {lage === 'kein-kind' && user && user.role !== 'sorgeberechtigt'
              ? 'An diesem Zugang hängt kein Kind. Die Liste Ihrer Gruppe finden Sie in der App der Beschäftigten.'
              : text || 'Bitte sagen Sie in der Einrichtung Bescheid.'}
          </p>
          {user && user.role !== 'sorgeberechtigt' && (
            <Link href={user.role === 'employee' ? '/employee/gruppe' : `${startpfad(user.role)}/kita`}
              className="h-11 px-4 rounded-xl border border-gray-200 text-sm font-semibold text-navy inline-flex items-center">
              {user.role === 'employee' ? 'Zur Gruppenliste' : 'Zur Übersicht'}
            </Link>
          )}
        </div>
      )}
    </div>
  )

  // Angemeldet steht die Tür im Rahmen der Eltern — mit dem Weg zu „Meine
  // Kinder" und der Warteschlange. Ohne Netz und ohne Anmeldung (die Seite
  // kam aus dem Zwischenspeicher) genügt ein schlichter Rahmen.
  if (user) return <ElternRahmen>{inhalt}</ElternRahmen>
  /*
   * Die Warteschlange hängt AUCH hier. Ohne Netz kennt die Seite kein Konto
   * und steht in diesem schlichten Rahmen — genau dann wird gemerkt, und
   * genau dann muss jemand nachreichen, sobald das Netz zurück ist. Die
   * erste Fassung hatte die Warteschlange nur im Rahmen der Eltern: Die
   * Seite versprach „wird gesendet, sobald das Telefon wieder Netz hat",
   * und nichts geschah, bis jemand „Meine Kinder" öffnete.
   */
  return (
    <div className="min-h-screen bg-gray-50" data-tuer="schlicht">
      <div className="max-w-xl mx-auto"><Warteschlange anrede="sie" /></div>
      <div className="max-w-xl mx-auto px-4 py-6">{inhalt}</div>
    </div>
  )
}

/** Ein Kind an der Tür: was gilt, und was sich mit einem Tipp sagen lässt. */
function Kindfeld({ kind, arbeitet, frisch, onMelden, onZurueck }: {
  kind: Tuerkind; arbeitet: boolean
  /**
   * Für dieses Kind wurde gerade gemeldet — die Knöpfe stehen dann oben im
   * Ergebnis, und was hier steht, kommt aus der Meldung selbst. Der Stand vom
   * Server trifft einen Augenblick später ein; bis dahin stand hier in der
   * ersten Fassung noch „Ist noch nicht da", direkt unter „… ist gemeldet".
   */
  frisch: Geschehen | null
  onMelden: (aktion: 'da' | 'weg') => void; onZurueck: () => void
}) {
  const offen = kind.aufenthalte.find(a => !a.gehen)
  const letzter = kind.aufenthalte[kind.aufenthalte.length - 1]
  const seit = frisch?.um ? `seit ${frisch.um} ` : ''
  const lage = frisch
    ? (frisch.aktion === 'da'
      ? `${seit ? 'Seit ' + frisch.um : 'Eben'} gemeldet — die Gruppe hat noch nicht bestätigt.`
      : `Die Abholung ist ${seit}gemeldet — die Gruppe hat noch nicht bestätigt.`)
    : kind.stand === 'da' && kind.abholungGemeldet
    ? `Die Abholung ist seit ${kind.abholungGemeldet.um} gemeldet — die Gruppe hat noch nicht bestätigt.`
    : kind.stand === 'da' ? `Ist da — seit ${offen?.kommen ?? ''}.`
      : kind.stand === 'gemeldet' ? `Seit ${offen?.kommen ?? ''} gemeldet — die Gruppe hat noch nicht bestätigt.`
        : kind.stand === 'gegangen' ? `War heute von ${letzter?.kommen} bis ${letzter?.gehen} da.`
          : kind.stand === 'abgemeldet' ? 'Ist für heute abgemeldet.'
            : 'Ist noch nicht da.'
  const UMRISS = 'h-12 border border-gray-300 bg-white text-navy hover:bg-gray-50'

  return (
    <section className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3"
      data-tuer-kind={kind.id} data-stand={kind.stand} data-schritt={kind.schritt}>
      <div>
        <p className="font-bold text-navy text-lg">{kind.vorname} {kind.nachname}</p>
        <p className="text-sm text-gray-600 flex items-start gap-1.5" data-tuer="lage">
          {(frisch || kind.stand === 'gemeldet' || kind.abholungGemeldet) && <Hourglass size={14} className="shrink-0 mt-0.5 text-amber-700" />}
          <span>{lage}</span>
        </p>
      </div>

      {!frisch && (
        <div className="grid grid-cols-1 gap-2">
          {kind.stand === 'erwartet' && (
            <Button className="h-12" disabled={arbeitet} onClick={() => onMelden('da')} data-tuer="ist-da">
              <LogIn size={16} /> {kind.vorname} ist da
            </Button>
          )}
          {kind.stand === 'abgemeldet' && (
            <Button className="h-12" disabled={arbeitet} onClick={() => onMelden('da')} data-tuer="ist-da">
              <LogIn size={16} /> {kind.vorname} ist doch da
            </Button>
          )}
          {kind.stand === 'gegangen' && (
            <Button className="h-12" disabled={arbeitet} onClick={() => onMelden('da')} data-tuer="ist-da">
              <LogIn size={16} /> {kind.vorname} ist wieder da
            </Button>
          )}
          {(kind.stand === 'da' || kind.stand === 'gemeldet') && !kind.abholungGemeldet && (
            <Button variant="ghost" className={UMRISS} disabled={arbeitet} onClick={() => onMelden('weg')} data-tuer="ist-weg">
              <LogOut size={16} /> {kind.vorname} wird abgeholt
            </Button>
          )}
          {((kind.stand === 'gemeldet' && kind.gemeldet) || kind.abholungGemeldet?.vonMir) && (
            <Button variant="ghost" className={UMRISS} disabled={arbeitet} onClick={onZurueck} data-tuer="zurueck">
              <Undo2 size={16} /> Meldung zurücknehmen
            </Button>
          )}
        </div>
      )}
    </section>
  )
}
