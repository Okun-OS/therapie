'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Loader2, RefreshCw, Check, Clock, CalendarOff, Undo2, UserPlus, Phone,
  ShieldCheck, Hourglass, X, LogIn, LogOut, Smartphone, CloudOff,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/lib/auth-context'
import { startpfad } from '@/lib/startpfad'
import {
  elternMelden, kinderMerken, gemerkteKinder, wartendeMeldungen, KINDER_SCHLUESSEL,
  OHNE_NETZ_HINWEIS, type GemerktesKind,
} from '@/lib/kita/elternmeldung'
import { entfernen } from '@/lib/warteschlange'
import { schlangeGeaendert, SCHLANGE_EREIGNIS } from '@/components/offline/Warteschlange'
import type { HeimwegFuerEltern } from '@/lib/kita/erklaerung'
import { Heimwegblock, Erklaerformular } from './ElternHeimweg'
import { Einwilligungsblock, Einwilligungsformular, type EinwilligungenKind } from './ElternEinwilligung'

/**
 * §305–§308 „Meine Kinder" — was Eltern sehen und tun.
 *
 * VIER DINGE, MEHR NICHT
 *   1. sehen, ob das Kind da ist,
 *   2. die Ankunft melden (die Gruppe bestätigt sie),
 *   3. abmelden — heute oder für mehrere Tage,
 *   4. festlegen, wer abholen darf (die Einrichtung bestätigt es).
 *
 * WAS HIER „SIE" HEISST
 * Das Programm duzt die Beschäftigten. Hier spricht die Einrichtung mit
 * Eltern — und ob eine Kita ihre Eltern duzt, entscheidet sie, nicht ihre
 * Software.
 *
 * WARUM NICHT STÄNDIG NEU GELADEN WIRD
 * Geladen wird beim Öffnen, nach jeder eigenen Handlung, beim Zurückkehren
 * in die App und auf Knopfdruck; oben steht, von wann der Stand ist. Eine
 * Seite, die im Hintergrund weiterfragt, zeigt irgendwann einen Stand, von
 * dem niemand weiß, wie alt er ist.
 */

type Stand = 'da' | 'gemeldet' | 'gegangen' | 'abgemeldet' | 'erwartet'

interface Abwesenheit { id: string; von: string; bis: string; grund: string | null }

interface Kontakt {
  id: string; name: string | null; verhaeltnis: string | null; telefon: string | null
  sorgeberechtigt: boolean; abholberechtigt: boolean; notfallkontakt: boolean
  abholenVon: string | null; abholenBis: string | null
  status: 'gemeldet' | 'bestaetigt'; darfHeuteAbholen: boolean
  vonMir: boolean; ichSelbst: boolean
}

interface Kind {
  id: string; vorname: string; nachname: string; gruppe: string | null
  heute: {
    stand: Stand
    betreuung: { von: string; bis: string } | null
    aufenthalte: { kommen: string; gehen: string | null; bestaetigt: boolean }[]
    /** Die EIGENE, noch unbestätigte Meldung — sie lässt sich zurücknehmen. */
    gemeldet: boolean
    /** §310 Die Abholung ist gemeldet, die Gruppe hat noch nicht bestätigt. */
    abholungGemeldet: { um: string; vonMir: boolean } | null
    abgemeldet: Abwesenheit | null
    nichtErschienen: { antwort: 'spaeter' | 'abgemeldet' | null } | null
  }
  abwesenheiten: Abwesenheit[]
  /** §351 Was die Einrichtung als festen Heimweg führt — nur zum Lesen. */
  heimweg?: { wochentag: number; um: string; art: string; hinweis: string | null }[]
  kontakte: Kontakt[]
}

interface Daten { tag: string; jetzt: string; kinder: Kind[] }

const datumKurz = (iso: string | null) => {
  if (!iso) return ''
  const [j, m, t] = iso.split('-')
  return t && m ? `${t}.${m}.${j}` : iso
}
const tagPlus = (tag: string, n: number) =>
  new Date(Date.parse(`${tag}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const zeitraum = (a: { von: string; bis: string }) =>
  a.von === a.bis ? `am ${datumKurz(a.von)}` : `${datumKurz(a.von)} bis ${datumKurz(a.bis)}`

async function anfrage(pfad: string, methode: string, daten?: unknown) {
  try {
    const r = await fetch(pfad, {
      method: methode,
      headers: { 'Content-Type': 'application/json' },
      body: daten === undefined ? undefined : JSON.stringify(daten),
    })
    return {
      ok: r.ok, status: r.status,
      body: await r.json().catch(() => ({})) as Record<string, any>,
    }
  } catch {
    return { ok: false, status: 0, body: { error: 'Keine Verbindung. Bitte noch einmal versuchen.' } }
  }
}

/** Kam auf diese Anfrage keine Antwort, weil kein Netz da ist? */
const keinNetz = (r: { status: number; body: Record<string, any> }) =>
  r.status === 0 || (r.status === 503 && r.body.error === 'offline')

export function MeineKinder() {
  const { user, logout, aktualisieren } = useAuth()
  const [daten, setDaten] = useState<Daten | null>(null)
  /**
   * §313 Der Stand lässt sich gerade nicht abrufen. Dann zeigt die Seite
   * nicht den Stand von vorhin (der kann von gestern sein), sondern bietet
   * je Kind beide Meldungen an und merkt, was getippt wird.
   */
  const [ohneNetz, setOhneNetz] = useState(false)
  /** Die Kinder vom letzten Besuch mit Netz — nur Kennung und Vorname. */
  const [gemerkt, setGemerkt] = useState<GemerktesKind[]>([])
  /** Was noch im Telefon wartet. */
  const [wartend, setWartend] = useState<ReturnType<typeof wartendeMeldungen>>([])
  /** Warum der Bereich nichts zeigt: kein Kind zugeordnet, Edition aus, Fehler. */
  const [zu, setZu] = useState<{ text: string; code?: string } | null>(null)
  const [laedt, setLaedt] = useState(true)
  const [arbeitet, setArbeitet] = useState(false)
  const [meldung, setMeldung] = useState<{ text: string; gut: boolean } | null>(null)
  const [abmeldenFuer, setAbmeldenFuer] = useState<string | null>(null)
  const [abholerFuer, setAbholerFuer] = useState<string | null>(null)
  /**
   * §361 Der feste Heimweg mit den Erklärungen dazu, je Kind — aus einer
   * eigenen Anfrage. `null`: Sie ließ sich nicht laden; dann steht beim Kind
   * nur, was gilt (aus der Kinderliste), und erklären lässt sich nichts.
   */
  const [heimwege, setHeimwege] = useState<HeimwegFuerEltern[] | null>(null)
  const [erklaerenFuer, setErklaerenFuer] = useState<string | null>(null)
  /*
   * §361 Ist das Formular der Erklärung offen? Dann räumt ein MISSLUNGENES
   * Nachladen die Seite nicht ab. Die Seite lädt neu, sobald man in die App
   * zurückkehrt — und ohne Netz zeigte sie dann die Ansicht „kein Netz", in
   * der es das Formular nicht gibt: Die Woche, der Name und das Kennwort
   * wären weg, weil jemand kurz auf eine andere App gesehen hat. Beim
   * Schließen wird neu geladen; dann gilt wieder, was die Antwort sagt.
   *
   * „Offen" heißt: Es STEHT da — nicht nur: Jemand hat es geöffnet. Die erste
   * Fassung las hier `erklaerenFuer !== null`. Verschwand das Kind mit einem
   * GELUNGENEN Nachladen aus der Antwort (die Betreuung ist beendet, der
   * Zugang entzogen), ging das Formular zu, der Zeiger blieb aber gesetzt:
   * Jedes spätere misslungene Laden wäre ohne Folgen geblieben, und käme das
   * Kind zurück, ginge das Formular von selbst wieder auf — leer, mitten in
   * etwas anderem. Gefunden beim Durchlesen vor dem Einchecken.
   */
  const erklaerenStand = erklaerenFuer ? heimwege?.find(x => x.kindId === erklaerenFuer) ?? null : null
  /**
   * §368 Die Einwilligungen, je Kind — aus einer dritten Anfrage. `null`: Sie
   * ließ sich nicht laden; dann steht beim Kind genau das, und antworten
   * lässt sich nichts.
   */
  const [einwilligungen, setEinwilligungen] = useState<EinwilligungenKind[] | null>(null)
  const [einwilligenFuer, setEinwilligenFuer] = useState<{ kindId: string; themaId: string } | null>(null)
  const einwilligenStand = einwilligenFuer ? einwilligungen?.find(x => x.kindId === einwilligenFuer.kindId) ?? null : null
  const formOffen = useRef(false)
  // §368 Für das Fenster der Einwilligung gilt dasselbe wie für das der Erklärung: Name und Kennwort stehen darin.
  formOffen.current = erklaerenStand !== null || einwilligenStand !== null
  // Hat das Formular sein Kind verloren, ist es ZU — nicht bloß unsichtbar.
  useEffect(() => {
    if (erklaerenFuer !== null && erklaerenStand === null) setErklaerenFuer(null)
  }, [erklaerenFuer, erklaerenStand])
  useEffect(() => {
    if (einwilligenFuer !== null && einwilligenStand === null) setEinwilligenFuer(null)
  }, [einwilligenFuer, einwilligenStand])

  const laden = useCallback(async () => {
    setLaedt(true)
    const [r, h, w] = await Promise.all([
      anfrage('/api/eltern/kinder', 'GET'), anfrage('/api/eltern/heimweg', 'GET'), anfrage('/api/eltern/einwilligungen', 'GET'),
    ])
    if (!r.ok && formOffen.current) { setLaedt(false); return }
    if (r.ok) {
      setDaten(r.body as Daten); setZu(null); setOhneNetz(false)
      // Kommt nur die zweite Antwort nicht, bleibt bei offenem Formular der Stand von vorhin: Mit `null`
      // verlöre das Formular sein Kind und ginge zu — mit allem, was darin getippt ist.
      if (h.ok && Array.isArray(h.body.kinder)) setHeimwege(h.body.kinder as HeimwegFuerEltern[])
      else if (!formOffen.current) setHeimwege(null)
      // §368 Ebenso die dritte: Mit `null` verlöre das Fenster der Einwilligung sein Kind.
      if (w.ok && Array.isArray(w.body.kinder)) setEinwilligungen(w.body.kinder as EinwilligungenKind[])
      else if (!formOffen.current) setEinwilligungen(null)
      kinderMerken(KINDER_SCHLUESSEL, (r.body as Daten).kinder)
    } else if (keinNetz(r)) {
      /*
       * Kein Netz ist kein „nicht erreichbar". Die erste Fassung warf hier
       * die Daten weg und zeigte eine Fehlerseite — mit dem Wort „offline"
       * als Begründung und ohne einen einzigen Knopf. Gemerkt werden konnte
       * damit nur, wem das Netz in genau der Sekunde zwischen Laden und
       * Tippen abhandenkam; schon der Blick aufs Telefon in der Garderobe
       * lud die Seite neu und räumte die Knöpfe ab.
       */
      setOhneNetz(true); setZu(null)
      setGemerkt(gemerkteKinder(KINDER_SCHLUESSEL))
    } else {
      setDaten(null); setOhneNetz(false)
      setZu({ text: r.body.error ?? 'Die Seite konnte nicht geladen werden.', code: r.body.code })
    }
    setWartend(wartendeMeldungen())
    setLaedt(false)
  }, [])
  useEffect(() => { void laden() }, [laden])

  // `aktualisieren` ist bei jedem Zeichnen eine neue Funktion — für den
  // Lauscher zählt nur die jeweils letzte.
  const kontoNeu = useRef(aktualisieren)
  kontoNeu.current = aktualisieren
  /*
   * §313 Das Netz ist wieder da, oder die Warteschlange hat etwas übertragen
   * (oder verworfen): den Stand neu holen. Ohne das stünde die Seite weiter
   * auf „kein Netz", während die Meldung längst angekommen ist.
   */
  useEffect(() => {
    const wiederDa = () => { void kontoNeu.current(); void laden() }
    const schlange = () => { void laden() }
    window.addEventListener('online', wiederDa)
    window.addEventListener(SCHLANGE_EREIGNIS, schlange)
    return () => {
      window.removeEventListener('online', wiederDa)
      window.removeEventListener(SCHLANGE_EREIGNIS, schlange)
    }
  }, [laden])

  // Zurück in der App: Der Stand von vorhin gilt nicht mehr.
  useEffect(() => {
    const sichtbar = () => { if (document.visibilityState === 'visible') void laden() }
    document.addEventListener('visibilitychange', sichtbar)
    return () => document.removeEventListener('visibilitychange', sichtbar)
  }, [laden])

  /** Eine Handlung ausführen, die Antwort zeigen, die Seite neu holen. */
  const tun = async (
    pfad: string, methode: string, body: unknown, gut: string,
  ): Promise<boolean> => {
    setArbeitet(true); setMeldung(null)
    const r = await anfrage(pfad, methode, body)
    setArbeitet(false)
    setMeldung(r.ok
      ? { text: r.body.text ?? gut, gut: true }
      : { text: r.body.error ?? 'Das hat nicht geklappt.', gut: false })
    await laden()
    return r.ok
  }

  /**
   * §313 „Ist da" und „ist weg" — mit Netz sofort, ohne Netz gemerkt.
   *
   * Eigener Weg neben `tun`: Nur diese beiden Meldungen bleiben ohne
   * Rückfrage gültig (die Gruppe bestätigt sie ohnehin). Eine Abholperson
   * oder eine Abmeldung für nächste Woche wird NICHT gemerkt — dort soll,
   * wer tippt, sofort wissen, ob es angekommen ist.
   */
  const melden = async (kindId: string, aktion: 'da' | 'weg', gut: string) => {
    setArbeitet(true); setMeldung(null)
    const a = await elternMelden({ kindId, aktion })
    setArbeitet(false)
    if (a.art === 'gesendet') {
      setMeldung(a.ok
        ? { text: a.body.text ?? gut, gut: true }
        : { text: a.body.error ?? 'Das hat nicht geklappt.', gut: false })
      await laden()
    } else if (a.art === 'gemerkt') {
      // Ab jetzt gilt: kein Netz. Die Ansicht wechselt, und dort steht bei
      // dem Kind, was gemerkt ist — mit Uhrzeit und „Doch nicht".
      setOhneNetz(true)
      setGemerkt(gemerkteKinder(KINDER_SCHLUESSEL))
      setWartend(wartendeMeldungen())
      schlangeGeaendert()
    } else {
      setMeldung({
        text: 'Kein Netz — und die Meldung ließ sich auch nicht merken. Bitte sagen Sie in der Gruppe Bescheid.',
        gut: false,
      })
    }
  }

  if (ohneNetz) {
    // Die Kinder: aus dem letzten Stand, wenn die Seite ihn noch hat — sonst
    // aus dem, was das Telefon sich gemerkt hat.
    const kinder: GemerktesKind[] = daten
      ? daten.kinder.map(k => ({ id: k.id, vorname: k.vorname })) : gemerkt
    return (
      <div className="space-y-4" data-eltern="ohne-netz">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-navy min-w-0 flex-1">
            {kinder.length === 1 ? 'Mein Kind' : 'Meine Kinder'}
          </h1>
          <button
            onClick={() => void laden()} aria-label="Erneut versuchen"
            className="w-10 h-10 rounded-xl border border-gray-200 bg-white flex items-center justify-center text-gray-500"
          >
            <RefreshCw size={16} className={laedt ? 'animate-spin' : ''} />
          </button>
        </div>
        <div className="rounded-2xl bg-white border border-gray-200 p-4 flex items-start gap-3" data-eltern="ohne-netz-hinweis">
          <CloudOff size={18} className="shrink-0 mt-0.5 text-gray-600" />
          <p className="text-sm text-gray-700">{OHNE_NETZ_HINWEIS}</p>
        </div>

        {meldung && (
          <p role="status" data-eltern="meldung" data-gut={meldung.gut ? '1' : '0'}
            className={`text-sm rounded-xl px-3 py-2 border ${meldung.gut
              ? 'text-teal-900 bg-teal-50 border-teal-200' : 'text-red-700 bg-red-50 border-red-200'}`}>
            {meldung.text}
          </p>
        )}

        {kinder.length === 0 && (
          <p className="text-sm text-gray-600 bg-white rounded-2xl border border-gray-100 p-4" data-eltern="ohne-netz-leer">
            Dieses Telefon war hier noch nie mit Netz — es kennt Ihre Kinder noch nicht. Bitte
            sagen Sie in der Gruppe Bescheid.
          </p>
        )}
        {kinder.map(kind => {
          const offen = wartend.filter(w => w.kindId === kind.id)
          return (
            <section key={kind.id} className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3"
              data-eltern-kind={kind.id}>
              <p className="font-bold text-navy text-lg">{kind.vorname}</p>
              {offen.map(w => (
                <div key={w.vorgangId} className="rounded-xl bg-gray-800 text-white px-3.5 py-3 space-y-1.5" data-eltern="gemerkt">
                  <p className="text-sm font-semibold flex items-center gap-2">
                    <CloudOff size={15} className="shrink-0" />
                    Gemerkt um {w.um}: {w.aktion === 'da' ? 'ist da' : 'wird abgeholt'}
                  </p>
                  <p className="text-xs text-gray-200">
                    Wird gesendet, sobald das Telefon wieder Netz hat. Die Gruppe bestätigt dann.
                  </p>
                  <button data-eltern="gemerkt-zurueck"
                    onClick={() => { entfernen(w.vorgangId); setWartend(wartendeMeldungen()); schlangeGeaendert() }}
                    className="text-xs font-semibold underline underline-offset-2 flex items-center gap-1.5">
                    <Undo2 size={13} /> Doch nicht — nicht senden
                  </button>
                </div>
              ))}
              <div className="grid grid-cols-2 gap-2">
                <Button className="h-12" disabled={arbeitet || offen.some(w => w.aktion === 'da')}
                  data-eltern="ist-da"
                  onClick={() => melden(kind.id, 'da', `Gemeldet. Die Gruppe bestätigt, dass ${kind.vorname} da ist.`)}>
                  <LogIn size={16} /> Ist da
                </Button>
                <Button variant="ghost" className={UMRISSKNOPF} disabled={arbeitet || offen.some(w => w.aktion === 'weg')}
                  data-eltern="ist-weg"
                  onClick={() => melden(kind.id, 'weg', `Gemeldet. Die Gruppe bestätigt, dass ${kind.vorname} abgeholt ist.`)}>
                  <LogOut size={16} /> Wird abgeholt
                </Button>
              </div>
            </section>
          )
        })}
        <p className="text-xs text-gray-500">
          Abmelden für einen Tag und Abholpersonen eintragen geht erst wieder mit Netz — dort
          soll sofort feststehen, ob es angekommen ist.
        </p>
      </div>
    )
  }

  if (!daten) {
    if (laedt) {
      return (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500 flex items-center gap-2">
          <Loader2 size={16} className="animate-spin" /> Wird geladen …
        </div>
      )
    }
    const imDienst = !!user && user.role !== 'sorgeberechtigt'
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4" data-eltern="zu">
        <p className="font-bold text-navy">
          {zu?.code === 'KEIN_KIND' ? 'Hier ist gerade kein Kind zugeordnet' : 'Der Eltern-Bereich ist nicht erreichbar'}
        </p>
        <p className="text-sm text-gray-600" data-eltern="zu-grund">{zu?.text}</p>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => void laden()}>
            <RefreshCw size={15} /> Erneut versuchen
          </Button>
          {imDienst
            ? <a href={startpfad(user!.role)} className="h-10 px-4 rounded-xl border border-gray-200 text-sm font-semibold text-navy flex items-center">Zur Arbeit</a>
            : <Button variant="ghost" className="border border-gray-200" onClick={logout}>Abmelden</Button>}
        </div>
      </div>
    )
  }

  /**
   * §361 Das Formular der Erklärung schließen. Der Zeiger wird SOFORT gesetzt, nicht erst beim nächsten
   * Zeichnen: Direkt danach wird neu geladen, und dieses Laden soll wieder gelten wie jedes andere.
   */
  const erklaerungZu = () => { formOffen.current = false; setErklaerenFuer(null) }
  /** §368 Dasselbe für das Fenster der Einwilligung. */
  const einwilligungZu = () => { formOffen.current = false; setEinwilligenFuer(null) }
  /** §368 Worauf noch NIEMAND geantwortet hat — je Kind; steht oben auf der Seite, mit einem Sprung zum Kind. */
  const fragen = (einwilligungen ?? [])
    .map(k => ({ kindId: k.kindId, vorname: k.vorname, anzahl: k.themen.filter(t => t.stand === 'offen').length }))
    .filter(k => k.anzahl > 0 && daten.kinder.some(x => x.id === k.kindId))
  const kindAbmelden = daten.kinder.find(k => k.id === abmeldenFuer) ?? null
  const kindAbholer = daten.kinder.find(k => k.id === abholerFuer) ?? null

  return (
    <div className="space-y-4" data-eltern="kinder">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-navy">
            {daten.kinder.length === 1 ? 'Mein Kind' : 'Meine Kinder'}
          </h1>
          <p className="text-xs text-gray-500">{datumKurz(daten.tag)} · Stand {daten.jetzt}</p>
        </div>
        <button
          onClick={() => void laden()} aria-label="Neu laden"
          className="w-10 h-10 rounded-xl border border-gray-200 bg-white flex items-center justify-center text-gray-500"
        >
          <RefreshCw size={16} className={laedt ? 'animate-spin' : ''} />
        </button>
      </div>

      {meldung && (
        <p role="status" data-eltern="meldung" data-gut={meldung.gut ? '1' : '0'}
          className={`text-sm rounded-xl px-3 py-2 border ${meldung.gut
            ? 'text-teal-900 bg-teal-50 border-teal-200' : 'text-red-700 bg-red-50 border-red-200'}`}>
          {meldung.text}
        </p>
      )}

      {fragen.length > 0 && (
        <p className="text-sm rounded-xl px-3 py-2 border text-amber-900 bg-amber-50 border-amber-200" data-eltern="einwilligungen-hinweis">
          Die Einrichtung fragt nach Ihrer Einwilligung:{' '}
          {fragen.map((f, i) => (
            <span key={f.kindId}>
              {i > 0 && ', '}
              <a href={`#einwilligungen-${f.kindId}`} className="font-semibold underline">
                für {f.vorname} ({f.anzahl === 1 ? 'ein Thema' : `${f.anzahl} Themen`})
              </a>
            </span>
          ))}
        </p>
      )}

      {daten.kinder.map(kind => (
        <Kindkarte
          key={kind.id} kind={kind} arbeitet={arbeitet} tun={tun} melden={melden}
          stand={heimwege?.find(x => x.kindId === kind.id) ?? null}
          einwilligung={einwilligungen
            ? einwilligungen.find(x => x.kindId === kind.id) ?? { kindId: kind.id, vorname: kind.vorname, meinName: null, themen: [] }
            : null}
          onEinwilligung={themaId => { setMeldung(null); setEinwilligenFuer({ kindId: kind.id, themaId }) }}
          onErklaeren={() => { setMeldung(null); setErklaerenFuer(kind.id) }}
          onAbmelden={() => { setMeldung(null); setAbmeldenFuer(kind.id) }}
          onAbholer={() => { setMeldung(null); setAbholerFuer(kind.id) }}
        />
      ))}

      <Abmeldeformular
        kind={kindAbmelden} tag={daten.tag}
        onSchliessen={() => setAbmeldenFuer(null)}
        onFertig={async text => { setAbmeldenFuer(null); setMeldung({ text, gut: true }); await laden() }}
      />
      <Abholformular
        kind={kindAbholer} alle={daten.kinder} tag={daten.tag}
        onSchliessen={() => setAbholerFuer(null)}
        onFertig={async text => { setAbholerFuer(null); setMeldung({ text, gut: true }); await laden() }}
      />
      {/* §361 Schließen lädt neu: Solange das Formular offen war, blieb ein misslungenes Nachladen ohne Folgen (siehe `formOffen`). */}
      <Erklaerformular
        stand={erklaerenStand}
        onSchliessen={() => { erklaerungZu(); void laden() }}
        onFertig={async text => { erklaerungZu(); setMeldung({ text, gut: true }); await laden() }}
      />
      {/* §368 Je Öffnen neu eingehängt (der Schlüssel): Was das Fenster beim Öffnen festhält, steht vom ersten Bild an da. */}
      {einwilligenFuer && einwilligenStand && (
        <Einwilligungsformular
          key={`${einwilligenFuer.kindId}:${einwilligenFuer.themaId}`}
          kind={einwilligenStand} themaId={einwilligenFuer.themaId}
          onSchliessen={() => { einwilligungZu(); void laden() }}
          onFertig={async text => { einwilligungZu(); setMeldung({ text, gut: true }); await laden() }}
          onNeuLaden={laden}
        />
      )}
    </div>
  )
}

// ── Ein Kind ────────────────────────────────────────────────────────────────

/** Der zweite Knopf neben dem Hauptknopf: Umriss statt Fläche. */
const UMRISSKNOPF = 'h-12 border border-gray-300 bg-white text-navy hover:bg-gray-50'
/** Die Antworten in der gelben Frage: weiß, mit dunkler Schrift. */
const ANTWORTKNOPF = 'h-11 border border-amber-300 bg-white text-amber-900 hover:bg-amber-100'

/** Der eine Satz, der sagt, wie es um das Kind heute steht. */
function standtext(k: Kind): { text: string; farbe: string; icon: typeof Check } {
  const h = k.heute
  const offen = h.aufenthalte.find(a => !a.gehen)
  if (h.stand === 'da' && h.abholungGemeldet) {
    return {
      text: `Abholung um ${h.abholungGemeldet.um} gemeldet — die Gruppe bestätigt noch`,
      farbe: 'bg-amber-50 text-amber-900', icon: Hourglass,
    }
  }
  if (h.stand === 'da') {
    return { text: `Ist da — seit ${offen?.kommen ?? ''}`, farbe: 'bg-teal-50 text-teal-800', icon: Check }
  }
  if (h.stand === 'gemeldet') {
    return {
      text: `Um ${offen?.kommen ?? ''} gemeldet — die Gruppe bestätigt noch`,
      farbe: 'bg-amber-50 text-amber-900', icon: Hourglass,
    }
  }
  if (h.stand === 'gegangen') {
    const letzter = h.aufenthalte[h.aufenthalte.length - 1]
    return { text: `War da von ${letzter.kommen} bis ${letzter.gehen}`, farbe: 'bg-gray-100 text-gray-700', icon: Check }
  }
  if (h.stand === 'abgemeldet' && h.abgemeldet) {
    return {
      // Eine Abmeldung für einen einzigen Tag, die heute gilt, IST heute.
      text: h.abgemeldet.von === h.abgemeldet.bis
        ? 'Heute abgemeldet' : `Abgemeldet bis ${datumKurz(h.abgemeldet.bis)}`,
      farbe: 'bg-gray-100 text-gray-700', icon: CalendarOff,
    }
  }
  return { text: 'Noch nicht da', farbe: 'bg-gray-100 text-navy', icon: Clock }
}

function Kindkarte({ kind, stand, einwilligung, arbeitet, tun, melden, onAbmelden, onAbholer, onErklaeren, onEinwilligung }: {
  kind: Kind; arbeitet: boolean
  /** §361 Der feste Heimweg mit den Erklärungen — `null`: nicht geladen. */
  stand: HeimwegFuerEltern | null
  /** §368 Die Themen, zu denen die Einrichtung fragt — `null`: nicht geladen. */
  einwilligung: EinwilligungenKind | null
  onEinwilligung: (themaId: string) => void
  tun: (pfad: string, methode: string, body: unknown, gut: string) => Promise<boolean>
  melden: (kindId: string, aktion: 'da' | 'weg', gut: string) => Promise<void>
  onAbmelden: () => void; onAbholer: () => void; onErklaeren: () => void
}) {
  const h = kind.heute
  const s = standtext(kind)
  const kuenftig = kind.abwesenheiten.filter(a => !(h.abgemeldet && a.id === h.abgemeldet.id))

  return (
    <section className="bg-white rounded-2xl border border-gray-100 overflow-hidden"
      data-eltern-kind={kind.id} data-stand={h.stand}>
      <div className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-bold text-navy text-lg truncate">{kind.vorname} {kind.nachname}</h2>
            <p className="text-xs text-gray-500">
              {[kind.gruppe, h.betreuung ? `heute vereinbart ${h.betreuung.von}–${h.betreuung.bis}` : null]
                .filter(Boolean).join(' · ') || 'Noch keiner Gruppe zugeordnet'}
            </p>
          </div>
        </div>

        <p className={`rounded-xl px-3 py-2.5 text-sm font-semibold flex items-center gap-2 ${s.farbe}`}
          data-eltern="stand">
          <s.icon size={16} className="shrink-0" /> {s.text}
        </p>

        {/* ── §307 Die Frage der Einrichtung ── */}
        {h.stand === 'erwartet' && h.nichtErschienen && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-2.5" data-eltern="nicht-erschienen">
            {h.nichtErschienen.antwort === 'spaeter' ? (
              <p className="text-sm text-amber-900">
                Sie haben geantwortet: <strong>Wir kommen später.</strong> Die Gruppe weiß Bescheid.
              </p>
            ) : (
              <>
                <p className="text-sm text-amber-900">
                  {kind.vorname} ist heute noch nicht in der Gruppe angekommen und nicht
                  abgemeldet. Kommen Sie später, oder bleibt {kind.vorname} heute zu Hause?
                </p>
                {/*
                  Mit eigenen Farben und NICHT als „secondary" mit weißem
                  Grund: Jene Art ist dunkel mit weißer Schrift — auf Weiß
                  gestellt, standen hier zwei leere weiße Flächen. Die
                  Prüfung im Browser hat die Knöpfe gezählt und war grün;
                  gesehen hat es erst das Bildschirmfoto. Sie misst seither
                  den Kontrast jedes Knopfs im Eltern-Bereich.
                */}
                {/* Am Telefon untereinander: Nebeneinander brach „Wir kommen
                    später" in zwei Zeilen um. */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Button variant="ghost" className={ANTWORTKNOPF} disabled={arbeitet}
                    data-eltern="antwort-spaeter"
                    onClick={() => tun('/api/eltern/antwort', 'POST',
                      { kindId: kind.id, antwort: 'spaeter' }, 'Danke — die Gruppe weiß Bescheid.')}>
                    Wir kommen später
                  </Button>
                  <Button variant="ghost" className={ANTWORTKNOPF} disabled={arbeitet}
                    data-eltern="antwort-abgemeldet"
                    onClick={() => tun('/api/eltern/antwort', 'POST',
                      { kindId: kind.id, antwort: 'abgemeldet' }, `${kind.vorname} ist für heute abgemeldet.`)}>
                    Heute nicht da
                  </Button>
                </div>
              </>
            )}
          </div>
        )}

        {/* ── Was sich jetzt tun lässt ── */}
        {h.stand === 'erwartet' && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Button className="h-12" disabled={arbeitet} data-eltern="ist-da"
                onClick={() => melden(kind.id, 'da', `Gemeldet. Die Gruppe bestätigt, dass ${kind.vorname} da ist.`)}>
                <LogIn size={16} /> Ist da
              </Button>
              <Button variant="ghost" className={UMRISSKNOPF} disabled={arbeitet} data-eltern="abmelden"
                onClick={onAbmelden}>
                <CalendarOff size={16} /> Abmelden
              </Button>
            </div>
            <p className="text-[11px] text-gray-400">
              &bdquo;Ist da&ldquo; gilt, sobald jemand aus der Gruppe es bestätigt hat — die
              Aufsicht beginnt, wenn die Gruppe {kind.vorname} gesehen hat.
            </p>
          </div>
        )}
        {/* §310 Ist das Kind da, lässt sich die Abholung melden — auch ohne
            Schild an der Tür. Die Gruppe bestätigt sie. */}
        {h.stand === 'da' && !h.abholungGemeldet && (
          <div className="space-y-2">
            <Button variant="ghost" className={`w-full ${UMRISSKNOPF}`} disabled={arbeitet} data-eltern="ist-weg"
              onClick={() => melden(kind.id, 'weg', `Gemeldet. Die Gruppe bestätigt, dass ${kind.vorname} abgeholt ist.`)}>
              <LogOut size={16} /> Wird jetzt abgeholt
            </Button>
          </div>
        )}
        {h.stand === 'da' && h.abholungGemeldet?.vonMir && (
          <button disabled={arbeitet} data-eltern="abholung-zurueck"
            onClick={() => tun('/api/eltern/meldung', 'POST',
              { kindId: kind.id, aktion: 'zurueck' }, 'Die Meldung ist zurückgenommen.')}
            className="text-sm text-gray-600 font-semibold flex items-center gap-1.5 disabled:opacity-50">
            <Undo2 size={14} /> Meldung zurücknehmen — {kind.vorname} bleibt noch
          </button>
        )}
        {h.stand === 'gemeldet' && h.gemeldet && (
          <button disabled={arbeitet} data-eltern="meldung-zurueck"
            onClick={() => tun('/api/eltern/meldung', 'POST',
              { kindId: kind.id, aktion: 'zurueck' }, 'Die Meldung ist zurückgenommen.')}
            className="text-sm text-gray-600 font-semibold flex items-center gap-1.5 disabled:opacity-50">
            <Undo2 size={14} /> Meldung zurücknehmen
          </button>
        )}
        {h.stand === 'abgemeldet' && h.abgemeldet && (
          <button disabled={arbeitet} data-eltern="abmeldung-zurueck"
            onClick={() => tun(`/api/eltern/abwesenheit/${h.abgemeldet!.id}`, 'DELETE', undefined,
              'Die Abmeldung ist zurückgenommen.')}
            className="text-sm text-gray-600 font-semibold flex items-center gap-1.5 disabled:opacity-50">
            <Undo2 size={14} /> Abmeldung zurücknehmen — {kind.vorname} kommt doch
          </button>
        )}
        {(h.stand === 'da' || h.stand === 'gegangen' || h.stand === 'gemeldet') && (
          <button disabled={arbeitet} data-eltern="abmelden" onClick={onAbmelden}
            className="text-sm text-gray-600 font-semibold flex items-center gap-1.5 disabled:opacity-50">
            <CalendarOff size={14} /> Für kommende Tage abmelden
          </button>
        )}
      </div>

      {/* ── Kommende Abmeldungen ── */}
      {kuenftig.length > 0 && (
        <div className="border-t border-gray-100 px-4 py-3 space-y-1.5" data-eltern="abmeldungen">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Abgemeldet</p>
          {kuenftig.map(a => (
            <div key={a.id} className="flex items-center gap-2 text-sm text-navy">
              <span className="min-w-0 flex-1">
                {zeitraum(a)}{a.grund && <span className="text-gray-500"> · {a.grund}</span>}
              </span>
              <button disabled={arbeitet} aria-label={`Abmeldung ${zeitraum(a)} zurücknehmen`}
                onClick={() => tun(`/api/eltern/abwesenheit/${a.id}`, 'DELETE', undefined,
                  'Die Abmeldung ist zurückgenommen.')}
                className="text-xs text-gray-500 font-semibold underline disabled:opacity-50">
                zurücknehmen
              </button>
            </div>
          ))}
        </div>
      )}

      {/*
        §351/§361 Der feste Heimweg — was in der Einrichtung gilt, und was die
        Eltern dazu erklärt haben. Dass sie ihn SEHEN, ist der Sinn (§351):
        Steht hier noch „Montag allein" und stimmt das nicht mehr, soll das
        nicht erst auffallen, wenn das Kind vor der Tür steht.

        Bis §361 stand hier nur die Liste, mit dem Satz „ändern kann es nur
        die Einrichtung" — und für ein Kind OHNE festen Heimweg stand der
        Abschnitt gar nicht da. Seit die Eltern erklären können (§356), wäre
        beides falsch: Auch wer noch nichts vereinbart hat, soll es können.
      */}
      <Heimwegblock vorname={kind.vorname} stand={stand} ohneStand={kind.heimweg ?? []} arbeitet={arbeitet}
        onErklaeren={onErklaeren}
        onZurueckziehen={e => void tun(`/api/eltern/heimweg/${e.id}`, 'PATCH', { aktion: 'zurueckziehen' },
          'Die Erklärung ist zurückgezogen. Es gilt weiter, was eingetragen ist.'
            + (e.sofortEntfallen.length > 0 ? ' Was mit dem Einreichen schon entfallen ist, bleibt entfallen.' : ''))} />

      {/* §368 Wozu die Einrichtung die Einwilligung braucht — gleich unter dem Heimweg: Beides ist, was Eltern ERKLÄREN. */}
      <Einwilligungsblock kind={einwilligung} arbeitet={arbeitet} onOeffnen={onEinwilligung} />

      {/* ── Wer abholen darf ── */}
      <div className="border-t border-gray-100 px-4 py-3 space-y-2" data-eltern="kontakte">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Wer {kind.vorname} abholen darf
        </p>
        {kind.kontakte.map(c => (
          /*
           * Der Name und „Zurücknehmen" in EINER Zeile, alles Weitere
           * darunter in voller Breite. Vorher stand der Knopf neben dem
           * ganzen Block — auf einem Telefon blieb dem Text daneben so wenig
           * Platz, dass „Großmutter" allein in die nächste Zeile rutschte und
           * ein Datum mitten im Zeitraum umbrach.
           */
          <div key={c.id} data-eltern-kontakt={c.id} data-status={c.status}>
            <div className="flex items-baseline gap-3">
              <p className="min-w-0 flex-1 text-sm font-semibold text-navy truncate">{c.name}</p>
              {!c.sorgeberechtigt && (
                <button disabled={arbeitet} data-eltern="kontakt-zurueck"
                  onClick={() => {
                    const frage = c.status === 'bestaetigt'
                      ? `${c.name} darf ${kind.vorname} dann ab sofort nicht mehr abholen. Zurücknehmen?`
                      : `Die Eintragung „${c.name}" zurücknehmen?`
                    if (window.confirm(frage)) {
                      void tun(`/api/eltern/kontakte/${c.id}`, 'PATCH', { aktion: 'widerrufen' },
                        c.status === 'bestaetigt'
                          ? `${c.name} darf ab sofort nicht mehr abholen. Die Gruppe ist benachrichtigt.`
                          : 'Die Eintragung ist zurückgenommen.')
                    }
                  }}
                  className="text-xs text-red-700 font-semibold flex items-center gap-1 shrink-0 disabled:opacity-50">
                  <X size={12} /> Zurücknehmen
                </button>
              )}
            </div>
            <p className="text-xs text-gray-500">
              {[
                c.ichSelbst ? 'das sind Sie' : c.verhaeltnis,
                c.sorgeberechtigt ? 'sorgeberechtigt' : null,
                c.abholberechtigt && !c.sorgeberechtigt
                  // Geschützte Leerzeichen: Der Zeitraum bricht nicht mitten im Datum um.
                  ? `darf abholen ${datumKurz(c.abholenVon)}\u00a0–\u00a0${datumKurz(c.abholenBis)}` : null,
                c.notfallkontakt ? 'Notfallkontakt' : null,
              ].filter(Boolean).join(' · ')}
              {c.telefon && (
                <span className="whitespace-nowrap"> · <Phone size={10} className="inline -mt-0.5" /> {c.telefon}</span>
              )}
            </p>
            {c.status === 'gemeldet' && (
              <p className="text-xs text-amber-800 mt-0.5 flex items-start gap-1.5" data-eltern="wartet">
                <Hourglass size={12} className="shrink-0 mt-0.5" />
                <span>wartet auf die Bestätigung der Einrichtung — gilt noch nicht</span>
              </p>
            )}
            {c.status === 'bestaetigt' && !c.sorgeberechtigt && c.abholberechtigt && (
              <p className={`text-xs mt-0.5 flex items-start gap-1.5 ${c.darfHeuteAbholen ? 'text-teal-700' : 'text-gray-500'}`}>
                <ShieldCheck size={12} className="shrink-0 mt-0.5" />
                <span>
                  {c.darfHeuteAbholen ? 'von der Einrichtung bestätigt — darf heute abholen'
                    : 'von der Einrichtung bestätigt — heute außerhalb des Zeitraums'}
                </span>
              </p>
            )}
          </div>
        ))}
        <button data-eltern="abholer-hinzu" onClick={onAbholer}
          className="w-full h-11 rounded-xl border border-dashed border-gray-300 text-sm font-semibold text-navy flex items-center justify-center gap-2">
          <UserPlus size={16} /> Abholperson eintragen
        </button>
      </div>
    </section>
  )
}

// ── Abmelden ────────────────────────────────────────────────────────────────

function Abmeldeformular({ kind, tag, onSchliessen, onFertig }: {
  kind: Kind | null; tag: string
  onSchliessen: () => void; onFertig: (text: string) => Promise<void>
}) {
  const [von, setVon] = useState(tag)
  const [bis, setBis] = useState(tag)
  const [grund, setGrund] = useState('')
  const [fehler, setFehler] = useState('')
  const [sendet, setSendet] = useState(false)
  const kindId = kind?.id

  // Für jedes Kind frisch: Was für das eine getippt wurde, gilt nicht fürs andere.
  useEffect(() => { setVon(tag); setBis(tag); setGrund(''); setFehler('') }, [kindId, tag])

  if (!kind) return <Modal open={false} onClose={onSchliessen}>{null}</Modal>

  const senden = async () => {
    setFehler(''); setSendet(true)
    const r = await anfrage('/api/eltern/abwesenheit', 'POST', {
      kindId: kind.id, von, bis, grund: grund.trim() || null,
    })
    setSendet(false)
    if (!r.ok) { setFehler(r.body.error ?? 'Die Abmeldung konnte nicht gespeichert werden.'); return }
    await onFertig(`${kind.vorname} ist ${von === bis ? `am ${datumKurz(von)}` : `vom ${datumKurz(von)} bis ${datumKurz(bis)}`} abgemeldet.`)
  }

  // Tage bis zum nächsten Freitag (0 = Sonntag … 6 = Samstag). Ist heute
  // Freitag, wäre „bis Freitag" dasselbe wie „heute" — dann steht es nicht da.
  const bisFreitag = (5 - new Date(`${tag}T12:00:00Z`).getUTCDay() + 7) % 7
  const kurzwahl: [string, number, number][] = [
    ['Heute', 0, 0], ['Morgen', 1, 1], ['Heute und morgen', 0, 1],
    ...(bisFreitag > 1 ? [['Bis Freitag', 0, bisFreitag] as [string, number, number]] : []),
  ]

  return (
    <Modal open onClose={onSchliessen} title={`${kind.vorname} abmelden`}>
      <div className="space-y-3.5" data-eltern="abmeldeformular">
        <div className="flex flex-wrap gap-2">
          {kurzwahl.map(([text, a, b]) => (
            <button key={text} type="button"
              onClick={() => { setVon(tagPlus(tag, a)); setBis(tagPlus(tag, b)) }}
              className="text-xs font-semibold px-3 py-2 rounded-lg bg-gray-100 text-navy">
              {text}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Von" type="date" name="abmelden-von" value={von} min={tag}
            onChange={e => { setVon(e.target.value); if (e.target.value > bis) setBis(e.target.value) }} />
          <Input label="Bis einschließlich" type="date" name="abmelden-bis" value={bis} min={von}
            onChange={e => setBis(e.target.value)} />
        </div>
        <Input label="Grund (freiwillig)" name="abmelden-grund" value={grund} maxLength={200}
          onChange={e => setGrund(e.target.value)} placeholder="muss nicht ausgefüllt werden"
          hint="Die Gruppe muss wissen, dass Ihr Kind fehlt — nicht, warum. Was Sie hier eintragen, sehen die Fachkräfte der Gruppe und die Leitung." />
        {fehler && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{fehler}</p>}
        <div className="flex gap-2">
          <Button className="flex-1 h-12" disabled={sendet} onClick={senden} data-eltern="abmelden-senden">
            {sendet ? 'Wird gespeichert …' : 'Abmelden'}
          </Button>
          <Button variant="ghost" className="h-12 border border-gray-200" onClick={onSchliessen}>Abbrechen</Button>
        </div>
      </div>
    </Modal>
  )
}

// ── Eine Abholperson eintragen ──────────────────────────────────────────────

/** Ein halbes Jahr als Vorschlag: lang genug für ein Kita-Halbjahr, weit unter dem Höchstmaß. */
const leeresAbholformular = (tag: string) => ({
  name: '', verhaeltnis: '', telefon: '', abholberechtigt: true, notfallkontakt: false,
  abholenVon: tag, abholenBis: tagPlus(tag, 180), passwort: '',
})

function Abholformular({ kind, alle, tag, onSchliessen, onFertig }: {
  kind: Kind | null; alle: Kind[]; tag: string
  onSchliessen: () => void; onFertig: (text: string) => Promise<void>
}) {
  const [f, setF] = useState(() => leeresAbholformular(tag))
  const [fuer, setFuer] = useState<string[]>([])
  const [fehler, setFehler] = useState('')
  const [sendet, setSendet] = useState(false)
  const kindId = kind?.id

  // Bei jedem Öffnen leer — vor allem das Kennwort bleibt nicht stehen.
  useEffect(() => {
    setF(leeresAbholformular(tag))
    setFuer(kindId ? [kindId] : [])
    setFehler('')
  }, [kindId, tag])

  if (!kind) return <Modal open={false} onClose={onSchliessen}>{null}</Modal>

  const senden = async () => {
    setFehler('')
    if (fuer.length === 0) { setFehler('Für welches Kind gilt die Eintragung?'); return }
    setSendet(true)
    const r = await anfrage('/api/eltern/kontakte', 'POST', {
      kindIds: fuer,
      name: f.name, verhaeltnis: f.verhaeltnis || null, telefon: f.telefon || null,
      abholberechtigt: f.abholberechtigt, notfallkontakt: f.notfallkontakt,
      ...(f.abholberechtigt ? { abholenVon: f.abholenVon, abholenBis: f.abholenBis } : {}),
      passwort: f.passwort,
    })
    setSendet(false)
    if (!r.ok) {
      // Ein falsches Kennwort bleibt nicht im Feld stehen.
      if (r.status === 401) setF(x => ({ ...x, passwort: '' }))
      setFehler(r.body.error ?? 'Die Eintragung konnte nicht gespeichert werden.')
      return
    }
    await onFertig(r.body.hinweis ?? 'Eingetragen.')
  }

  return (
    <Modal open onClose={onSchliessen} title="Abholperson eintragen">
      <div className="space-y-3.5" data-eltern="abholformular">
        <p className="text-sm text-gray-600 bg-gray-50 rounded-xl px-3 py-2.5 flex items-start gap-2">
          <ShieldCheck size={16} className="text-teal-600 shrink-0 mt-0.5" />
          <span>
            Die Abholperson gilt erst, wenn die Einrichtung sie bestätigt hat. Weitere
            Sorgeberechtigte mit einem Zugang werden benachrichtigt.
          </span>
        </p>

        <Input label="Vor- und Nachname" name="abholer-name" value={f.name} autoComplete="off"
          onChange={e => setF(x => ({ ...x, name: e.target.value }))} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Verhältnis zum Kind" name="abholer-verhaeltnis" value={f.verhaeltnis}
            placeholder="Großmutter, Nachbar …" autoComplete="off"
            onChange={e => setF(x => ({ ...x, verhaeltnis: e.target.value }))} />
          <Input label="Telefon" name="abholer-telefon" type="tel" value={f.telefon} autoComplete="off"
            onChange={e => setF(x => ({ ...x, telefon: e.target.value }))} />
        </div>

        <div className="space-y-2">
          <label className="flex items-start gap-2.5 text-sm text-navy">
            <input type="checkbox" className="mt-1" name="abholer-abholberechtigt" checked={f.abholberechtigt}
              onChange={e => setF(x => ({ ...x, abholberechtigt: e.target.checked }))} />
            <span><strong>Darf abholen</strong><span className="text-gray-500"> — im Zeitraum unten</span></span>
          </label>
          <label className="flex items-start gap-2.5 text-sm text-navy">
            <input type="checkbox" className="mt-1" name="abholer-notfallkontakt" checked={f.notfallkontakt}
              onChange={e => setF(x => ({ ...x, notfallkontakt: e.target.checked }))} />
            <span><strong>Notfallkontakt</strong><span className="text-gray-500"> — wird angerufen, wenn etwas ist; braucht eine Telefonnummer</span></span>
          </label>
        </div>

        {f.abholberechtigt && (
          <div className="grid grid-cols-2 gap-3">
            <Input label="Gilt ab" type="date" name="abholer-von" value={f.abholenVon}
              onChange={e => setF(x => ({ ...x, abholenVon: e.target.value }))} />
            <Input label="bis einschließlich" type="date" name="abholer-bis" value={f.abholenBis} min={tag}
              onChange={e => setF(x => ({ ...x, abholenBis: e.target.value }))}
              hint="Höchstens ein Jahr. Danach tragen Sie sie neu ein." />
          </div>
        )}

        {alle.length > 1 && (
          <div className="space-y-1.5" data-eltern="abholer-fuer">
            <p className="text-sm font-semibold text-navy">Gilt für</p>
            {alle.map(k => (
              <label key={k.id} className="flex items-center gap-2.5 text-sm text-navy">
                <input type="checkbox" name={`abholer-fuer-${k.id}`} checked={fuer.includes(k.id)}
                  onChange={e => setFuer(x => e.target.checked ? [...x, k.id] : x.filter(id => id !== k.id))} />
                {k.vorname} {k.nachname}
              </label>
            ))}
          </div>
        )}

        <div className="rounded-xl border border-gray-200 p-3.5 space-y-2">
          <Input label="Ihr Kennwort" type="password" name="abholer-passwort" value={f.passwort}
            autoComplete="current-password"
            onChange={e => setF(x => ({ ...x, passwort: e.target.value }))} />
          <p className="text-xs text-gray-500 flex items-start gap-1.5">
            <Smartphone size={12} className="shrink-0 mt-0.5" />
            Noch einmal das Kennwort, mit dem Sie sich anmelden — damit niemand mit Ihrem
            entsperrten Telefon eine Abholperson einträgt.
          </p>
        </div>

        {fehler && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-eltern="abholer-fehler">
            {fehler}
          </p>
        )}
        <div className="flex gap-2">
          <Button className="flex-1 h-12" disabled={sendet || !f.name.trim() || !f.passwort}
            onClick={senden} data-eltern="abholer-senden">
            {sendet ? 'Wird gespeichert …' : 'Eintragen'}
          </Button>
          <Button variant="ghost" className="h-12 border border-gray-200" onClick={onSchliessen}>Abbrechen</Button>
        </div>
      </div>
    </Modal>
  )
}
