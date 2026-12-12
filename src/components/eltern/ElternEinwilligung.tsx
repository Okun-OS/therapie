'use client'

import { useState } from 'react'
import { AlertTriangle, FileSignature } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ERKLAERUNG_NAME_MAX } from '@/lib/kita/erklaerung'
import {
  einwilligungInWorten, einwilligungWortlaut, gespeichertInWorten, standInWorten,
  type Antwort, type Stand,
} from '@/lib/kita/einwilligung'

/**
 * §368 Die Einwilligungen im Elternbereich — lesen, einwilligen, nicht
 * einwilligen, widerrufen.
 *
 * WORUM ES GEHT
 * Seit §366 kann die Einrichtung fragen („Fotos im Gruppenraum"), seit §367
 * hat die Leitung ihre Seite dazu. Antworten konnte bis hierher niemand: Ein
 * Ja gibt es nur von einem Menschen, der sorgeberechtigt ist — und dessen
 * Seite ist diese.
 *
 * §1 WO ES STEHT
 * In der Karte des Kindes, unter dem festen Heimweg — nicht hinter einem
 * fünften Knopf in der Leiste unten: Dort ist bei 320 Pixeln kein Platz mehr,
 * und geantwortet wird je Kind. Worauf noch NIEMAND geantwortet hat, steht
 * offen da und oben auf der Seite noch einmal; alles andere ist zugeklappt.
 * Diese Seite ist zuerst die, auf der Eltern morgens ihr Kind melden.
 *
 * §2 UNTERSCHRIEBEN WIRD, WAS GELESEN WURDE
 * Das Fenster hält beim Öffnen fest, was dasteht: Titel, Text und die Fassung
 * dazu (`einwilligungsfassung.ts`). Gezeigt und geschickt wird DAS — nicht,
 * was die Seite inzwischen nachgeladen hat. Die Seite lädt neu, sobald man
 * in die App zurückkehrt; folgte das Fenster dem neuen Stand, tauschte es den
 * Text unter dem Satz aus, während jemand seinen Namen tippt, und schickte
 * die neue Fassung mit: eine Unterschrift unter einen Text, den niemand
 * gelesen hat — genau das, was die Fassung verhindern soll. Der Server
 * vergliche dann zwei gleiche Fassungen und fände nichts.
 *
 * Steht nach dem Nachladen ein anderer Text da (oder sagt es der Server beim
 * Absenden), dann sagt das Fenster das, sperrt die Antwort und bietet den
 * neuen Text an. Erst wer ihn aufruft, bekommt ihn zu sehen — mit leerem
 * Namen und leerem Kennwort: Beide standen unter einem anderen Satz.
 *
 * §3 DER SATZ KOMMT AUS DERSELBEN FUNKTION WIE BEIM SERVER
 * `einwilligungWortlaut` — beim Ja steht er da, BEVOR der Name getippt ist;
 * beim Nein und beim Widerruf steht da, was festgehalten wird.
 *
 * §4 DAS NEIN BRAUCHT WEDER NAMEN NOCH KENNWORT
 * Wie beim Server (`einwilligung.ts`, §1): Wer nicht einwilligt oder
 * widerruft, soll an keinem vergessenen Kennwort scheitern. Trotzdem ein
 * zweiter Schritt — ein Widerruf, der aus Versehen getippt ist, lässt sich
 * nur mit einer neuen Unterschrift zurücknehmen.
 *
 * §5 WAS GILT, SAGT DER SERVER
 * Nach dem Antworten steht da, was für das Kind jetzt gilt — aus der Antwort
 * des Servers (`gespeichertInWorten`). Die Seite kann es vorher nicht wissen:
 * Ein Nein eines anderen Sorgeberechtigten genügt (`einwilligung.ts`, §2).
 * Dass es so ist, steht aber schon VOR der Unterschrift da, wenn es die
 * Seite beim Laden gesehen hat.
 *
 * §6 KEINE ANTWORT IST NICHT „NICHT GESPEICHERT"
 * Wie beim Heimweg (§361, §6): Bricht die Verbindung nach dem Absenden ab,
 * kann die Antwort angekommen sein. „NICHT gespeichert" steht nur da, wo es
 * feststeht.
 */

export interface ThemaFuerEltern {
  themaId: string
  titel: string
  text: string
  /** Die Fassung von Titel und Text — sie geht mit dem Ja zurück (§2). */
  fassung: string
  /** §369 Sehen die Fachkräfte der Gruppe, ob für das Kind eingewilligt ist? */
  fuerGruppe?: boolean
  /** Was für das Kind gilt, aus den Antworten ALLER Sorgeberechtigten. */
  stand: Stand
  meine: { antwort: Antwort; am: string } | null
  andere: { name: string | null; antwort: Antwort; am: string }[]
}
export interface EinwilligungenKind {
  kindId: string
  vorname: string
  /** Der Name, mit dem zu unterschreiben ist — `null`: Für den Zugang ist keiner eingetragen. */
  meinName: string | null
  themen: ThemaFuerEltern[]
}

const tagformat = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin',
})
/** Mit Jahr: Eine Einwilligung gilt über Jahre. */
const tag = (iso: string) => tagformat.format(new Date(iso))

const STAND_FARBE: Record<Stand, string> = {
  ja: 'bg-teal-50 text-teal-800',
  nein: 'bg-rose-50 text-rose-800',
  offen: 'bg-amber-50 text-amber-900',
}

/** Die eigene Antwort als Satz. Ein Widerruf heißt hier wie ein Nein: Beides ist, was JETZT gilt. */
const meineInWorten = (t: ThemaFuerEltern) =>
  !t.meine
    ? 'Sie haben noch nicht geantwortet.'
    : t.meine.antwort === 'ja'
      ? `Sie haben am ${tag(t.meine.am)} eingewilligt.`
      : `Sie willigen nicht ein — Ihre Antwort vom ${tag(t.meine.am)}.`

function Andere({ thema }: { thema: ThemaFuerEltern }) {
  return (
    <>
      {thema.andere.map((a, i) => (
        <p key={i} className="text-xs text-gray-600" data-eltern="einwilligung-andere">
          {a.name ?? 'Ein weiterer Zugang'}: {einwilligungInWorten(a.antwort)} · {tag(a.am)}
        </p>
      ))}
    </>
  )
}

// ── Der Abschnitt in der Karte des Kindes ───────────────────────────────────

export function Einwilligungsblock({ kind, arbeitet, onOeffnen }: {
  /** `null`: Die Einwilligungen ließen sich nicht laden. */
  kind: EinwilligungenKind | null
  arbeitet: boolean
  onOeffnen: (themaId: string) => void
}) {
  if (!kind) {
    // Nicht „nichts": Sonst sähe es aus, als fragte die Einrichtung nach nichts.
    return (
      <div className="border-t border-gray-100 px-4 py-3 space-y-1.5" data-eltern="einwilligungen">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Einwilligungen</p>
        <p className="text-xs text-gray-500" data-eltern="einwilligungen-ohne-stand">
          Ob die Einrichtung nach einer Einwilligung fragt, ließ sich gerade nicht laden — bitte laden Sie die Seite neu.
        </p>
      </div>
    )
  }
  // Eine Einrichtung, die nichts fragt: Dann steht hier nichts.
  if (kind.themen.length === 0) return null

  const offen = kind.themen.filter(t => t.stand === 'offen')
  const beantwortet = kind.themen.filter(t => t.stand !== 'offen')

  return (
    <div className="border-t border-gray-100 px-4 py-3 space-y-2.5 scroll-mt-20" data-eltern="einwilligungen"
      id={`einwilligungen-${kind.kindId}`}>
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Einwilligungen</p>

      {offen.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-2" data-eltern="einwilligungen-offen">
          <p className="text-sm font-semibold text-amber-900 flex items-start gap-2">
            <FileSignature size={15} className="shrink-0 mt-0.5" />
            <span>
              {offen.length === 1
                ? `Die Einrichtung fragt nach Ihrer Einwilligung für ${kind.vorname}:`
                : `Die Einrichtung fragt nach Ihrer Einwilligung für ${kind.vorname} — ${offen.length} Themen:`}
            </span>
          </p>
          <ul className="space-y-1.5">
            {offen.map(t => (
              <li key={t.themaId}>
                <button type="button" disabled={arbeitet} onClick={() => onOeffnen(t.themaId)}
                  data-eltern="einwilligung-oeffnen" data-thema={t.themaId}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-amber-300 bg-white text-left disabled:opacity-60">
                  <span className="block text-sm font-semibold text-amber-900 break-words">{t.titel}</span>
                  <span className="block text-xs text-amber-900">Lesen und antworten</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {beantwortet.length > 0 && (
        <details className="text-sm" data-eltern="einwilligungen-beantwortet">
          <summary className="cursor-pointer text-xs font-semibold text-gray-600 py-1">
            {beantwortet.length === 1 ? 'Ein Thema mit Antwort' : `${beantwortet.length} Themen mit Antwort`} — ansehen oder ändern
          </summary>
          <ul className="mt-1 divide-y divide-gray-100">
            {beantwortet.map(t => (
              <li key={t.themaId} className="py-2 space-y-0.5" data-eltern="einwilligung-zeile" data-thema={t.themaId} data-stand={t.stand}>
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <p className="font-semibold text-navy min-w-0 break-words">{t.titel}</p>
                  <span className={`text-xs font-semibold rounded-full px-2 py-0.5 ${STAND_FARBE[t.stand]}`} data-eltern="einwilligung-stand">
                    {standInWorten(t.stand)}
                  </span>
                </div>
                <p className="text-xs text-gray-600" data-eltern="einwilligung-meine">{meineInWorten(t)}</p>
                <Andere thema={t} />
                <button type="button" disabled={arbeitet} onClick={() => onOeffnen(t.themaId)}
                  data-eltern="einwilligung-oeffnen" data-thema={t.themaId}
                  className="min-h-[44px] text-sm font-semibold text-teal-700 disabled:opacity-60">
                  Ansehen oder ändern
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

// ── Das Fenster ─────────────────────────────────────────────────────────────

const KEIN_NETZ = 'Kein Netz — Ihre Antwort ist NICHT gespeichert. Bitte versuchen Sie es noch einmal, sobald Sie wieder Netz haben.'
const GEAENDERT = 'Die Einrichtung hat dieses Thema inzwischen geändert. Bitte lesen Sie es noch einmal — eingewilligt ist noch nicht.'

async function antworten(daten: unknown): Promise<{ ok: boolean; status: number; body: Record<string, any> }> {
  try {
    const r = await fetch('/api/eltern/einwilligungen', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten),
    })
    return { ok: r.ok, status: r.status, body: await r.json().catch(() => ({})) as Record<string, any> }
  } catch {
    return { ok: false, status: 0, body: {} }
  }
}

/**
 * Das Fenster zu EINEM Thema für EIN Kind. Es wird je Öffnen neu eingehängt
 * (der Aufrufer gibt ihm einen Schlüssel aus Kind und Thema) — was es beim
 * Öffnen festhält, steht deshalb vom ersten Bild an da, nicht erst nach
 * einem Effekt.
 */
export function Einwilligungsformular({ kind, themaId, onSchliessen, onFertig, onNeuLaden }: {
  kind: EinwilligungenKind
  themaId: string
  onSchliessen: () => void
  onFertig: (text: string) => Promise<void>
  /** Die Seite neu laden — wenn der Server sagt, dass sich das Thema geändert hat oder beendet ist. */
  onNeuLaden: () => Promise<void>
}) {
  /** Wie die Seite das Thema JETZT kennt — nach jedem Nachladen neu. */
  const frisch = kind.themen.find(t => t.themaId === themaId) ?? null
  /** §2 Was GELESEN wird: Titel, Text und Fassung, wie sie beim Öffnen dastanden. */
  const [gelesen, setGelesen] = useState(() => (frisch ? { titel: frisch.titel, text: frisch.text, fassung: frisch.fassung } : null))
  const [schritt, setSchritt] = useState<1 | 2>(1)
  const [wahl, setWahl] = useState<Antwort>('ja')
  const [name, setName] = useState('')
  const [passwort, setPasswort] = useState('')
  const [fehler, setFehler] = useState('')
  const [sendet, setSendet] = useState(false)
  /** Der Server hat beim Absenden gesagt: Der Text ist ein anderer. */
  const [geaendertGemeldet, setGeaendertGemeldet] = useState(false)
  /** Der neue Text ist aufgerufen — das steht dann über ihm. */
  const [neuGezeigt, setNeuGezeigt] = useState(false)
  /** Der Server hat gesagt: Dazu wird nicht mehr gefragt. */
  const [vorbei, setVorbei] = useState('')

  const { vorname } = kind
  const schliessen = () => { if (!sendet) onSchliessen() }

  // Das Thema steht nicht mehr in dem, was die Seite geladen hat: beendet oder gelöscht.
  if (!gelesen || !frisch || vorbei) {
    return (
      <Modal open onClose={schliessen} title={gelesen?.titel ?? 'Einwilligung'}>
        <div className="space-y-3.5" data-eltern="einwilligungsformular" data-schritt="vorbei">
          <p className="text-sm text-gray-700" data-eltern="einwilligung-vorbei">
            {vorbei || 'Zu diesem Thema fragt die Einrichtung nicht mehr.'}
          </p>
          <Button variant="ghost" className="w-full h-12 border border-gray-200" onClick={schliessen}>Schließen</Button>
        </div>
      </Modal>
    )
  }

  const neuerTextDa = frisch.fassung !== gelesen.fassung
  const veraltet = geaendertGemeldet || neuerTextDa
  const davorJa = frisch.meine?.antwort === 'ja'
  const neinVonAnderen = frisch.andere.filter(a => a.antwort === 'nein')

  const neuenTextZeigen = () => {
    setGelesen({ titel: frisch.titel, text: frisch.text, fassung: frisch.fassung })
    setGeaendertGemeldet(false); setNeuGezeigt(true)
    // Name und Kennwort standen unter einem anderen Satz.
    setSchritt(1); setName(''); setPasswort(''); setFehler('')
  }
  const waehlen = (a: Antwort) => { setWahl(a); setFehler(''); setName(''); setPasswort(''); setSchritt(2) }

  const senden = async () => {
    // Meldet der Browser selbst „kein Netz", geht nichts hinaus — dann lässt sich genau das sagen (§6).
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setFehler(KEIN_NETZ); return }
    setFehler(''); setSendet(true)
    const r = await antworten(wahl === 'ja'
      // §2 Die Fassung dessen, was HIER steht — nicht die, die die Seite inzwischen nachgeladen hat.
      ? { kindId: kind.kindId, themaId, antwort: 'ja', fassung: gelesen.fassung, name, passwort }
      : { kindId: kind.kindId, themaId, antwort: 'nein' })
    setSendet(false)
    if (r.ok) { await onFertig(gespeichertInWorten(vorname, gelesen.titel, wahl, r.body)); return }
    // Ein falsches Kennwort bleibt nicht im Feld stehen.
    if (r.status === 401) setPasswort('')
    if (r.status === 409 && r.body.grund === 'text_geaendert') {
      // Name und Kennwort standen unter einem Satz, den es so nicht mehr gibt.
      setGeaendertGemeldet(true); setSchritt(1); setName(''); setPasswort('')
      void onNeuLaden()
      return
    }
    if ((r.status === 409 && r.body.grund === 'beendet') || (r.status === 404 && r.body.grund === 'nicht_gefunden')) {
      setVorbei(typeof r.body.error === 'string' && r.body.grund === 'beendet' ? r.body.error : 'Zu diesem Thema fragt die Einrichtung nicht mehr.')
      void onNeuLaden()
      return
    }
    setFehler(
      r.status === 503 && r.body.error === 'offline'
        ? KEIN_NETZ
        : r.status === 0
          // §6 Die Anfrage ging hinaus, die Antwort kam nicht.
          ? 'Keine Antwort — ob Ihre Antwort angekommen ist, steht nicht fest. Schließen Sie dieses Fenster und laden '
            + 'Sie die Seite neu: Steht dort Ihre Antwort, ist sie angekommen.'
          : typeof r.body.error === 'string' && r.body.error ? r.body.error : 'Ihre Antwort konnte nicht gespeichert werden.',
    )
  }

  const fehlerzeile = fehler && (
    <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-eltern="einwilligung-fehler" role="alert">
      {fehler}
    </p>
  )

  // §2 Der Text ist ein anderer als der, der hier steht: erst lesen, dann antworten.
  if (veraltet) {
    return (
      <Modal open onClose={schliessen} schliesstAmRand={false} title={gelesen.titel}>
        <div className="space-y-3.5" data-eltern="einwilligungsformular" data-schritt="geaendert">
          <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 flex items-start gap-2"
            data-eltern="einwilligung-geaendert" role="alert">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <span>{GEAENDERT}</span>
          </p>
          {neuerTextDa
            ? (
              <Button className="w-full h-12" onClick={neuenTextZeigen} data-eltern="einwilligung-neuer-text">
                Neuen Text anzeigen
              </Button>
            )
            : (
              <>
                <p className="text-sm text-gray-700" data-eltern="einwilligung-neuer-text-fehlt">
                  Der neue Text ist noch nicht geladen.
                </p>
                <Button className="w-full h-12" onClick={() => void onNeuLaden()} data-eltern="einwilligung-neu-laden">
                  Noch einmal laden
                </Button>
              </>
            )}
          <Button variant="ghost" className="w-full h-12 border border-gray-200" onClick={schliessen}>Schließen</Button>
        </div>
      </Modal>
    )
  }

  if (schritt === 1) {
    return (
      <Modal open onClose={schliessen} title={gelesen.titel}>
        <div className="space-y-3.5" data-eltern="einwilligungsformular" data-schritt="1">
          {neuGezeigt && (
            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5" data-eltern="einwilligung-neu-gezeigt">
              Das ist der neue Text der Einrichtung.
            </p>
          )}
          <div className="space-y-1">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Die Einrichtung fragt für {vorname}</p>
            <p className="text-sm text-navy leading-relaxed whitespace-pre-line break-words rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-3"
              data-eltern="einwilligung-text">
              {gelesen.text}
            </p>
          </div>

          <div className="space-y-0.5" data-eltern="einwilligung-gilt">
            <p className="text-sm text-navy">
              Für {vorname} gilt im Augenblick:{' '}
              <span className={`text-xs font-semibold rounded-full px-2 py-0.5 ${STAND_FARBE[frisch.stand]}`} data-eltern="einwilligung-stand">
                {standInWorten(frisch.stand)}
              </span>
            </p>
            <p className="text-xs text-gray-600" data-eltern="einwilligung-meine">{meineInWorten(frisch)}</p>
            <Andere thema={frisch} />
          </div>
          <p className="text-xs text-gray-600">
            Es genügt, wenn eine Person einwilligt, die sorgeberechtigt ist. Willigt eine nicht ein, gilt für {vorname}{' '}
            &bdquo;nicht eingewilligt&ldquo; — auch wenn eine andere eingewilligt hat. Die Einwilligung ist freiwillig; Sie
            können sie jederzeit widerrufen.
          </p>
          {/*
            §369 Wer es sieht. Aus dem Stand von JETZT, nicht aus dem beim Öffnen Festgehaltenen: Die Freigabe gehört
            nicht zu dem Text, unter den der Name kommt, und die Einrichtung kann sie jederzeit ändern — deshalb
            steht hier auch nur, was gerade gilt, und kein Versprechen für später.
          */}
          {frisch.fuerGruppe && (
            <p className="text-xs text-gray-600" data-eltern="einwilligung-gruppe">
              Die Fachkräfte der Gruppe sehen, ob für {vorname} eingewilligt ist — nicht, wer geantwortet hat.
            </p>
          )}

          {davorJa
            ? (
              <Button variant="ghost" className="w-full h-12 border border-rose-300 bg-white text-rose-800 hover:bg-rose-50"
                onClick={() => waehlen('nein')} data-eltern="einwilligung-widerrufen">
                Einwilligung widerrufen
              </Button>
            )
            : (
              <div className="space-y-2">
                <Button className="w-full h-12" onClick={() => waehlen('ja')} data-eltern="einwilligung-ja">
                  <FileSignature size={16} className="mr-2" /> Einwilligen
                </Button>
                {/* Wer schon Nein gesagt hat, bekommt das Nein nicht noch einmal angeboten — es änderte nichts. */}
                {!frisch.meine && (
                  <Button variant="ghost" className="w-full h-12 border border-gray-300 bg-white text-navy hover:bg-gray-50"
                    onClick={() => waehlen('nein')} data-eltern="einwilligung-nein">
                    Nicht einwilligen
                  </Button>
                )}
              </div>
            )}
          <Button variant="ghost" className="w-full h-12 border border-gray-200" onClick={schliessen}>Schließen</Button>
        </div>
      </Modal>
    )
  }

  const zurueck = (
    <div className="flex gap-2">
      {/* Zurück leert Namen und Kennwort: Sie gehören zu dem Schritt, der verlassen wird. */}
      <Button variant="ghost" className="flex-1 h-12 border border-gray-200" disabled={sendet} data-eltern="einwilligung-zurueck"
        onClick={() => { setSchritt(1); setName(''); setPasswort(''); setFehler('') }}>
        Zurück
      </Button>
      <Button variant="ghost" className="h-12 border border-gray-200" disabled={sendet} onClick={schliessen}>Abbrechen</Button>
    </div>
  )

  if (wahl === 'nein') {
    return (
      <Modal open onClose={schliessen} schliesstAmRand={false} title={davorJa ? 'Einwilligung widerrufen' : 'Nicht einwilligen'}>
        <div className="space-y-3.5" data-eltern="einwilligungsformular" data-schritt="2" data-wahl="nein">
          <div className="rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-3 space-y-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Das wird festgehalten</p>
            <p className="text-sm text-navy leading-relaxed whitespace-pre-line break-words" data-eltern="einwilligung-wortlaut">
              {einwilligungWortlaut(vorname, gelesen, 'nein', davorJa)}
            </p>
          </div>
          <p className="text-xs text-gray-600" data-eltern="einwilligung-nein-hinweis">
            Dafür brauchen Sie weder Ihren Namen noch Ihr Kennwort. Für {vorname} gilt dann &bdquo;nicht eingewilligt&ldquo; —
            auch wenn jemand anderes, der sorgeberechtigt ist, eingewilligt hat. Einwilligen können Sie später wieder.
          </p>
          {fehlerzeile}
          <Button className="w-full h-12" disabled={sendet} onClick={() => void senden()} data-eltern="einwilligung-senden">
            {sendet ? 'Wird gespeichert …' : davorJa ? 'Einwilligung widerrufen' : 'Nicht einwilligen'}
          </Button>
          {zurueck}
        </div>
      </Modal>
    )
  }

  return (
    <Modal open onClose={schliessen} schliesstAmRand={false} title="Einwilligen">
      <div className="space-y-3.5" data-eltern="einwilligungsformular" data-schritt="2" data-wahl="ja">
        <div className="rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-3 space-y-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Unter diesen Satz setzen Sie Ihren Namen</p>
          <p className="text-sm text-navy leading-relaxed whitespace-pre-line break-words" data-eltern="einwilligung-wortlaut">
            {einwilligungWortlaut(vorname, gelesen, 'ja')}
          </p>
        </div>

        {neinVonAnderen.length > 0 && (
          <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5" data-eltern="einwilligung-nein-anderer">
            {neinVonAnderen.map(a => a.name ?? 'Ein weiterer Zugang').join(' und ')}{' '}
            {neinVonAnderen.length === 1 ? 'hat' : 'haben'} nicht eingewilligt. Solange das so ist, gilt für {vorname}{' '}
            &bdquo;nicht eingewilligt&ldquo; — auch mit Ihrer Einwilligung.
          </p>
        )}

        {kind.meinName
          ? (
            <div className="rounded-xl border border-gray-200 p-3.5 space-y-2.5">
              {/* `!text-base`: Unter 16 Pixeln zoomt ein iPhone beim Antippen in das Feld hinein (§361). */}
              <Input label="Ihr Name" name="einwilligung-name" value={name} autoComplete="off" maxLength={ERKLAERUNG_NAME_MAX}
                className="!text-base" hint={`So, wie die Einrichtung ihn führt: ${kind.meinName}`}
                onChange={e => setName(e.target.value)} />
              <Input label="Ihr Kennwort" type="password" name="einwilligung-passwort" value={passwort} className="!text-base"
                autoComplete="current-password" onChange={e => setPasswort(e.target.value)} />
              <p className="text-xs text-gray-500">
                Ihr Name und das Kennwort, mit dem Sie sich anmelden, sind Ihre Unterschrift unter dem Satz oben.
              </p>
            </div>
          )
          : (
            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5" data-eltern="einwilligung-kein-name">
              Für diesen Zugang ist kein Name eingetragen — damit lässt sich nicht unterschreiben. Bitte sprechen Sie
              die Einrichtung an.
            </p>
          )}

        {fehlerzeile}
        <Button className="w-full h-12" disabled={sendet || !kind.meinName || !name.trim() || !passwort}
          onClick={() => void senden()} data-eltern="einwilligung-senden">
          {sendet ? 'Wird gespeichert …' : 'Einwilligung erteilen'}
        </Button>
        {zurueck}
      </div>
    </Modal>
  )
}
