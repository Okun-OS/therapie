'use client'

import { useState } from 'react'
import { AlertTriangle, Check, FileSignature, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/lib/toast-context'
import { fehlertext, KEINE_VERBINDUNG } from '@/lib/kita/fehlertext'
import { WOCHENTAG_NAMEN, heimwegInWorten, type Heimweg } from '@/lib/kita/heimweg'
import {
  ERKLAERUNG_GRUND_MAX, aendertEtwas, andereErklaerungDavor, erklaerungInWorten, grundPruefen, heimwegAenderungen,
  statusInWorten, type ErklaerungFuerLeitung, type Heimwegaenderung,
} from '@/lib/kita/erklaerung'
import type { Heimwegzeile } from './Kinderheimweg'

/**
 * §360 Die Erklärungen der Eltern zum festen Heimweg — in der Akte des Kindes.
 *
 * §1 WAS HIER STEHT
 * Eltern erklären den festen Heimweg selbst (§356); in der Akte gilt die
 * Erklärung erst, wenn die Einrichtung sie übernimmt. Bis hierher gab es
 * dafür nur die Schnittstelle: Eine Erklärung konnte warten, und niemand in
 * der Einrichtung sah sie. Dieser Abschnitt zeigt die wartende mit allem, was
 * die Leitung zum Entscheiden braucht, und darunter die früheren.
 *
 * §2 NEBEN DER ERKLÄRUNG STEHT, WAS SICH DAMIT ÄNDERT
 * Übernehmen setzt die erklärte Woche an die Stelle dessen, was in der Akte
 * steht. Die Erklärung allein zeigt nur das Neue — was ENTFÄLLT, sieht man
 * erst im Vergleich. Der steht deshalb Tag für Tag da (`heimwegAenderungen`),
 * und die eine Richtung, die niemand überlesen darf, ist hervorgehoben: ein
 * Tag, an dem das Kind mit der Übernahme allein gehen darf und es bisher
 * nicht durfte. Vor dem Klick fragt die Seite dann noch einmal nach.
 *
 * §3 ENTSCHIEDEN WIRD VON DEM STAND AUS, DER HIER STEHT
 * Der Vergleich wird gegen die Akte gerechnet, wie sie zuletzt geladen wurde;
 * dieselbe Akte liefert die Fassung, die beim Übernehmen mitgeht. Steht
 * inzwischen etwas anderes in der Akte, weist der Server ab
 * (`erklaerungEntscheiden`), die Akte lädt nach, und der Vergleich steht neu
 * da. Anders als beim Heimweg darüber gibt es hier keine Abschrift, die
 * veralten könnte: Vergleich und Fassung kommen aus demselben Ladevorgang.
 *
 * §4 DIE MELDUNG GEHÖRT ZUM ABSCHNITT, NICHT ZUR ERKLÄRUNG
 * Wartet die Erklärung nicht mehr (zurückgezogen, ersetzt, von einem anderen
 * Gerät entschieden), lädt die Akte nach — und der Kasten, in dem gerade
 * geklickt wurde, ist dann weg oder zeigt eine andere Erklärung. Stünde die
 * Meldung in ihm, verschwände sie mit ihm, und niemand erführe, warum. Steht
 * danach eine ANDERE Erklärung im Kasten, sagt die Meldung das dazu — sonst
 * läse man „diese Erklärung wartet nicht mehr" über einer, die wartet.
 *
 * §5 ABGELEHNT WIRD MIT EINEM SATZ
 * Ohne ihn erführen die Eltern nur, DASS. Der Satz gehört zu der Erklärung,
 * unter der er getippt wurde: Der Kasten ist an ihre Kennung gebunden, und
 * mit einer anderen Erklärung beginnt er leer.
 */

const zeitpunkt = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin',
})
const wann = (iso: string | null) => (iso ? zeitpunkt.format(new Date(iso)).replace(',', ' um') : '')
const tagname = (w: number) => WOCHENTAG_NAMEN[w - 1] ?? `Tag ${w}`
const tageInWorten = (tage: number[]) => {
  const namen = tage.map(tagname)
  return namen.length <= 1 ? namen.join('') : `${namen.slice(0, -1).join(', ')} und ${namen[namen.length - 1]}`
}
const akteAlsWoche = (heimweg: Heimwegzeile[]): Heimweg[] =>
  heimweg.map(h => ({ ...h, art: h.art === 'allein' ? 'allein' as const : 'abholung' as const }))

export function Kindererklaerungen({ vorname, erklaerungen, heimweg, fassung, beendet, onEntschieden }: {
  vorname: string
  /** Wie die Akte sie liefert: die neueste zuerst. */
  erklaerungen: ErklaerungFuerLeitung[]
  /** Der feste Heimweg, wie er JETZT in der Akte steht — dagegen wird verglichen. */
  heimweg: Heimwegzeile[]
  /** Der Abdruck von `heimweg` — er geht beim Übernehmen mit (§3). */
  fassung: string
  /** Die Betreuung ist beendet: Entschieden wird dann nichts mehr. */
  beendet: boolean
  /** Die Akte lädt nach. `true`: Der Heimweg in der Akte hat sich mit der Entscheidung geändert. */
  onEntschieden: (heimwegGeaendert: boolean) => Promise<void>
}) {
  const { showToast } = useToast()
  const [meldung, setMeldung] = useState('')
  /** Die Kennung der Erklärung, über die gerade NICHT entschieden werden konnte — zu ihr gehört `meldung` (§4). */
  const [meldungZu, setMeldungZu] = useState('')
  const [sendet, setSendet] = useState<'' | 'uebernehmen' | 'ablehnen'>('')

  const offen = erklaerungen.find(e => e.status === 'eingereicht') ?? null
  const frueher = erklaerungen.filter(e => e !== offen)

  const entscheiden = async (aktion: 'uebernehmen' | 'ablehnen', grund?: string) => {
    if (!offen) return
    setMeldung(''); setMeldungZu(''); setSendet(aktion)
    let r: { ok: boolean; body: Record<string, unknown> }
    try {
      const antwort = await fetch(`/api/kita/erklaerungen/${offen.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(aktion === 'uebernehmen' ? { aktion, fassung } : { aktion, grund }),
      })
      r = { ok: antwort.ok, body: await antwort.json().catch(() => ({})) as Record<string, unknown> }
    } catch {
      r = { ok: false, body: { error: KEINE_VERBINDUNG } }
    }
    setSendet('')
    if (!r.ok) {
      setMeldung(fehlertext(r.body, 'Die Entscheidung konnte nicht gespeichert werden.'))
      setMeldungZu(offen.id)
      // Abgewiesen, weil hier nicht mehr steht, was gilt: Die Akte lädt nach,
      // damit der neue Stand zu sehen ist — die Meldung bleibt stehen (§4).
      if (r.body.grund === 'nicht_mehr_offen' || r.body.grund === 'inzwischen_geaendert') await onEntschieden(false)
      return
    }
    const eltern = Number((r.body.benachrichtigt as { eltern?: number } | undefined)?.eltern ?? 0)
    showToast(
      (aktion === 'uebernehmen' ? 'Erklärung übernommen' : 'Erklärung abgelehnt')
        + (eltern > 0 ? ' — die Eltern sind benachrichtigt' : ''),
      'success',
    )
    await onEntschieden(aktion === 'uebernehmen')
  }

  return (
    <section className="space-y-3" data-kita="erklaerungen">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
        <FileSignature size={13} /> Erklärungen der Eltern zum Heimweg
      </h3>
      <p className="text-xs text-gray-500">
        Sorgeberechtigte können den festen Heimweg in ihrem Elternzugang selbst erklären, unterschrieben mit Name und
        Kennwort. In der Akte gilt das erst, wenn du es übernimmst. Nur wenn sie ein &bdquo;geht allein&ldquo;
        zurücknehmen, gilt das sofort.
      </p>

      {meldung && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2" data-kita="erklaerung-fehler" role="alert">
          {meldung}
          {/*
            Abgewiesen wurde die Entscheidung über EINE Erklärung; nach dem Nachladen kann darunter eine
            ANDERE stehen (die Eltern haben inzwischen ersetzt). Vorher stand dann nur der Satz des Servers
            da — „Diese Erklärung wartet nicht mehr …" — direkt über dem Kasten „Eine Erklärung wartet auf
            deine Entscheidung": Gelesen hieß das, die Erklärung DARUNTER warte nicht mehr. Gesehen auf dem
            Bild der Prüfung, bei lauter grünen Checks. Das Leerzeichen steht als Zeichen da, nicht als
            Abstand im Stil — wie in der Übersicht.
          */}
          {offen && meldungZu && offen.id !== meldungZu && (
            <>{' '}<span className="font-semibold" data-kita="erklaerung-fehler-andere">Darunter steht die Erklärung, die JETZT wartet — lies sie, bevor du entscheidest.</span></>
          )}
        </p>
      )}

      {offen ? (
        <Wartende key={offen.id} vorname={vorname} offen={offen} heimweg={heimweg} beendet={beendet} sendet={sendet}
          davor={andereErklaerungDavor(erklaerungen)} onEntscheiden={entscheiden} />
      ) : (
        <p className="text-sm text-gray-600" data-kita="erklaerung-keine">
          {frueher.length > 0 ? 'Zurzeit wartet keine Erklärung.' : `Für ${vorname} liegt keine Erklärung vor.`}
        </p>
      )}

      {frueher.length > 0 && (
        <details className="text-sm" data-kita="erklaerung-verlauf">
          <summary className="text-xs font-semibold text-gray-600 cursor-pointer">
            {frueher.length === 1 ? 'Eine frühere Erklärung' : `${frueher.length} frühere Erklärungen`}
          </summary>
          <ul className="mt-2 space-y-2">
            {frueher.map(e => (
              <li key={e.id} className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2" data-erklaerung={e.id} data-status={e.status}>
                <p className="text-xs text-gray-500">
                  {wann(e.eingereichtAm)} · {e.name ?? 'Name nicht lesbar'}
                </p>
                <p className="text-sm text-navy break-words">{erklaerungInWorten(e.woche)}</p>
                <p className="text-xs text-gray-600">
                  {statusInWorten(e.status)}{e.erledigtAm ? ` (${wann(e.erledigtAm)})` : ''}
                  {e.sofortEntfallen.length > 0 && ` · „geht allein" sofort entfallen: ${tageInWorten(e.sofortEntfallen)}`}
                </p>
                {e.grund && <p className="text-xs text-gray-600 break-words">Euer Satz dazu: {e.grund}</p>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

/** Die eine Erklärung, die wartet — an ihre Kennung gebunden (§5). */
function Wartende({ vorname, offen, heimweg, beendet, sendet, davor, onEntscheiden }: {
  vorname: string
  offen: ErklaerungFuerLeitung
  heimweg: Heimwegzeile[]
  beendet: boolean
  sendet: '' | 'uebernehmen' | 'ablehnen'
  davor: ErklaerungFuerLeitung | null
  onEntscheiden: (aktion: 'uebernehmen' | 'ablehnen', grund?: string) => Promise<void>
}) {
  const [lehntAb, setLehntAb] = useState(false)
  const [grund, setGrund] = useState('')
  const [grundFehler, setGrundFehler] = useState('')

  const aenderungen = offen.woche ? heimwegAenderungen(akteAlsWoche(heimweg), offen.woche) : []
  const neuAllein = aenderungen.filter(a => a.neuAllein)

  const uebernehmen = () => {
    if (neuAllein.length > 0) {
      const tage = neuAllein.map(a => `${tagname(a.wochentag)} um ${a.nachher?.um}`).join(', ')
      if (!window.confirm(`Mit der Übernahme darf ${vorname} allein nach Hause gehen: ${tage}. Übernehmen?`)) return
    }
    void onEntscheiden('uebernehmen')
  }
  const ablehnen = () => {
    const g = grundPruefen(grund)
    if (!g.ok) {
      // Der Text der Regel spricht die Eltern-Seite mit „Sie" an; hier steht „du" wie in der ganzen Akte.
      setGrundFehler(grund.trim() ? g.text : 'Bitte schreib den Eltern in einem Satz, warum du nicht übernimmst.')
      return
    }
    setGrundFehler('')
    void onEntscheiden('ablehnen', g.grund)
  }

  return (
    <div className="rounded-xl border border-teal-200 bg-teal-50/60 px-3.5 py-3 space-y-3" data-kita="erklaerung-wartet" data-erklaerung={offen.id}>
      <div>
        <p className="text-sm font-semibold text-teal-900">Eine Erklärung wartet auf deine Entscheidung</p>
        <p className="text-xs text-teal-900 mt-0.5 break-words" data-kita="erklaerung-von">
          Eingereicht am {wann(offen.eingereichtAm)}, unterschrieben mit Name und Kennwort
          als <span className="font-semibold">&bdquo;{offen.name ?? 'Name nicht lesbar'}&ldquo;</span>
          {offen.gefuehrtAls
            ? <> — in der Akte geführt als <span className="font-semibold">{offen.gefuehrtAls}</span>.</>
            : <> — zu diesem Elternzugang steht bei {vorname} kein Kontakt mehr in der Akte.</>}
        </p>
      </div>

      <blockquote className="text-sm text-navy bg-white border border-teal-100 rounded-lg px-3 py-2 break-words" data-kita="erklaerung-wortlaut">
        {offen.wortlaut ?? 'Der Wortlaut dieser Erklärung lässt sich nicht lesen.'}
      </blockquote>

      {offen.sofortEntfallen.length > 0 && (
        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2" data-kita="erklaerung-sofort">
          <strong>Schon geschehen:</strong> Mit dieser Erklärung ist das &bdquo;geht allein&ldquo;
          am {tageInWorten(offen.sofortEntfallen)} entfallen. Das gilt bereits und bleibt so, auch wenn du ablehnst.
        </p>
      )}

      {davor && (
        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 break-words" data-kita="erklaerung-zwei">
          <strong>Zwei Zugänge, zwei Erklärungen:</strong> Davor
          hat {davor.gefuehrtAls ?? davor.name ?? 'ein anderer Elternzugang'} am {wann(davor.eingereichtAm)} etwas
          anderes erklärt ({erklaerungInWorten(davor.woche)}). Darüber ist nicht entschieden worden — diese Erklärung
          hat sie ersetzt. Sprich im Zweifel mit beiden, bevor du übernimmst.
        </p>
      )}

      {offen.woche === null ? (
        <p className="text-sm text-red-700" data-kita="erklaerung-unlesbar">
          Der Inhalt dieser Erklärung lässt sich nicht lesen. Übernehmen geht damit nicht — lehne sie ab und bitte die
          Eltern, neu einzureichen.
        </p>
      ) : (
        <div data-kita="erklaerung-aenderungen">
          <p className="text-xs font-semibold text-teal-900">Wenn du übernimmst, ändert sich in der Akte:</p>
          {aendertEtwas(aenderungen) ? (
            <ul className="mt-1.5 space-y-1.5">
              {aenderungen.map(a => <Aenderungszeile key={a.wochentag} a={a} />)}
            </ul>
          ) : (
            <p className="text-sm text-navy mt-1" data-kita="erklaerung-nichts-neu">
              Nichts — in der Akte steht schon genau diese Woche
              {aenderungen.length === 0 ? ' (kein fester Heimweg)' : ''}. Mit der Übernahme ist die Erklärung der
              Nachweis dafür.
            </p>
          )}
        </div>
      )}

      {beendet ? (
        <p className="text-sm text-gray-600" data-kita="erklaerung-beendet">
          Die Betreuung ist beendet — entschieden wird über diese Erklärung nicht mehr. Der nächste tägliche Lauf
          löscht sie.
        </p>
      ) : lehntAb ? (
        <div className="space-y-2" data-kita="erklaerung-ablehnen-form">
          <label className="block text-xs font-semibold text-teal-900" htmlFor={`erklaerung-grund-${offen.id}`}>
            Ein Satz an die Eltern: Warum übernimmst du die Erklärung nicht?
          </label>
          <textarea id={`erklaerung-grund-${offen.id}`} name="erklaerung-grund" value={grund} rows={2}
            maxLength={ERKLAERUNG_GRUND_MAX}
            // Mit dem ersten Zeichen ist die Meldung „es fehlt ein Satz" überholt. Vorher blieb sie stehen,
            // bis wieder geschickt wurde — rot unter einem Feld, in dem der Satz längst stand (gesehen auf
            // dem Bildschirmfoto der Prüfung, nicht in ihrem Ergebnis).
            onChange={x => { setGrund(x.target.value); setGrundFehler('') }}
            placeholder="Zum Beispiel: Bitte sprecht uns vorher an — dienstags ist die AG."
            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm text-navy bg-white" />
          <p className="text-[11px] text-teal-900">
            Die Sorgeberechtigten lesen den Satz in ihrem Zugang. In der Akte ändert sich mit dem Ablehnen nichts.
          </p>
          {grundFehler && <p className="text-xs text-red-700" data-kita="erklaerung-grund-fehler" role="alert">{grundFehler}</p>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" loading={sendet === 'ablehnen'} disabled={sendet !== ''} onClick={ablehnen} data-kita="erklaerung-ablehnen-senden">
              <X size={14} /> Ablehnen und Eltern benachrichtigen
            </Button>
            <Button size="sm" variant="ghost" className="border border-gray-200 bg-white" disabled={sendet !== ''}
              onClick={() => { setLehntAb(false); setGrundFehler('') }} data-kita="erklaerung-ablehnen-zurueck">
              Doch nicht
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {offen.woche !== null && (
            <Button size="sm" loading={sendet === 'uebernehmen'} disabled={sendet !== ''} onClick={uebernehmen} data-kita="erklaerung-uebernehmen">
              <Check size={14} /> Übernehmen
            </Button>
          )}
          <Button size="sm" variant="ghost" className="border border-gray-200 bg-white" disabled={sendet !== ''}
            onClick={() => setLehntAb(true)} data-kita="erklaerung-ablehnen">
            <X size={14} /> Ablehnen …
          </Button>
        </div>
      )}
    </div>
  )
}

/** Ein Wochentag im Vergleich: was in der Akte steht, was erklärt ist. */
function Aenderungszeile({ a }: { a: Heimwegaenderung }) {
  const hinweis = (h: Heimweg | null) => (h?.hinweis ? `„${h.hinweis}"` : 'keiner')
  return (
    <li className="text-sm text-navy break-words" data-aenderung={a.wochentag} data-was={a.was}>
      <span className="font-semibold">{tagname(a.wochentag)}</span>{' — '}
      {a.was === 'neu' && a.nachher && <>neu: {heimwegInWorten(a.nachher)}</>}
      {a.was === 'entfaellt' && a.vorher && <>entfällt (bisher: {heimwegInWorten(a.vorher)})</>}
      {a.was === 'bleibt' && a.nachher && <span className="text-gray-600">bleibt: {heimwegInWorten(a.nachher)}</span>}
      {a.was === 'anders' && a.vorher && a.nachher && (a.nurHinweis
        ? <>bleibt bei &bdquo;{heimwegInWorten(a.nachher)}&ldquo;, nur der Hinweis ändert sich: bisher {hinweis(a.vorher)}, künftig {hinweis(a.nachher)}</>
        : <>statt &bdquo;{heimwegInWorten(a.vorher)}&ldquo; künftig: {heimwegInWorten(a.nachher)}</>)}
      {a.neuAllein && (
        <span className="ml-1.5 inline-flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 align-middle" data-kita="erklaerung-neu-allein">
          <AlertTriangle size={11} /> darf damit allein gehen
        </span>
      )}
      {a.nachher?.hinweis && !a.nurHinweis && (
        <span className="block text-xs text-gray-600">Hinweis für die Gruppe: &bdquo;{a.nachher.hinweis}&ldquo;</span>
      )}
    </li>
  )
}
